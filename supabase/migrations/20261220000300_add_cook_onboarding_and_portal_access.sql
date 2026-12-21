create function public.is_valid_cook_postal_codes(codes text[])
returns boolean
language sql
immutable
strict
set search_path = ''
as $$
  select cardinality(codes) > 0
    and not exists (
      select 1
      from unnest(codes) as code
      where code !~ '^[0-9]{6}$'
    );
$$;

revoke all on function public.is_valid_cook_postal_codes(text[]) from public, anon, authenticated;
grant execute on function public.is_valid_cook_postal_codes(text[]) to service_role;

create table public.cook_applications (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 100),
  email text not null check (char_length(email) between 3 and 254),
  phone text not null check (phone ~ '^\+?[1-9][0-9]{6,14}$'),
  supported_cuisines text[] not null check (
    cardinality(supported_cuisines) > 0
    and supported_cuisines <@ array[
      'North Indian',
      'South Indian',
      'Maharashtrian',
      'Gujarati',
      'Punjabi',
      'Bengali',
      'Other'
    ]::text[]
  ),
  service_postal_codes text[] not null check (
    public.is_valid_cook_postal_codes(service_postal_codes)
  ),
  available_weekdays smallint[] not null check (
    cardinality(available_weekdays) between 1 and 7
    and available_weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]
  ),
  available_from time not null,
  available_to time not null,
  experience_years smallint check (experience_years between 0 and 60),
  bio text check (bio is null or char_length(btrim(bio)) <= 1000),
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'rejected')),
  rejection_reason text check (
    rejection_reason is null or char_length(btrim(rejection_reason)) <= 500
  ),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users (id) on delete set null,
  check (available_from < available_to),
  check (
    (status = 'pending' and reviewed_at is null)
    or (status in ('approved', 'rejected') and reviewed_at is not null)
  ),
  check (status <> 'approved' or rejection_reason is null)
);

create index cook_applications_status_created_idx
  on public.cook_applications (status, created_at);

alter table public.cook_applications enable row level security;

grant select on public.cook_applications to authenticated;
grant select on public.cook_applications to service_role;

create policy "Cooks can view their own application"
  on public.cook_applications for select
  to authenticated
  using ((select auth.uid()) = user_id);

create function public.handle_new_cook_application()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data ->> 'account_type' = 'cook' then
    insert into public.cook_applications (
      user_id,
      full_name,
      email,
      phone,
      supported_cuisines,
      service_postal_codes,
      available_weekdays,
      available_from,
      available_to,
      experience_years,
      bio
    )
    values (
      new.id,
      btrim(new.raw_user_meta_data ->> 'full_name'),
      lower(btrim(new.email)),
      btrim(new.raw_user_meta_data ->> 'phone'),
      array(
        select jsonb_array_elements_text(
          new.raw_user_meta_data -> 'supported_cuisines'
        )
      ),
      array(
        select jsonb_array_elements_text(
          new.raw_user_meta_data -> 'service_postal_codes'
        )
      ),
      array(
        select jsonb_array_elements_text(
          new.raw_user_meta_data -> 'available_weekdays'
        )::smallint
      ),
      (new.raw_user_meta_data ->> 'available_from')::time,
      (new.raw_user_meta_data ->> 'available_to')::time,
      nullif(new.raw_user_meta_data ->> 'experience_years', '')::smallint,
      nullif(btrim(new.raw_user_meta_data ->> 'bio'), '')
    );
  end if;

  return new;
end;
$$;

revoke all on function public.handle_new_cook_application() from public, anon, authenticated;

create trigger on_auth_user_created_cook_application
  after insert on auth.users
  for each row execute function public.handle_new_cook_application();

create function public.review_cook_application(
  p_user_id uuid,
  p_decision text,
  p_reviewer_id uuid,
  p_rejection_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  application public.cook_applications%rowtype;
begin
  if p_decision is null or p_decision not in ('approve', 'reject') then
    raise exception 'Unsupported cook application decision';
  end if;

  if p_decision = 'reject'
    and p_rejection_reason is not null
    and char_length(btrim(p_rejection_reason)) > 500
  then
    raise exception 'Rejection reason must be 500 characters or fewer';
  end if;

  select *
    into application
    from public.cook_applications
    where user_id = p_user_id
    for update;

  if not found or application.status <> 'pending' then
    raise exception 'Pending cook application not found';
  end if;

  if p_decision = 'approve' then
    insert into public.cook_profiles (
      id,
      display_name,
      supported_cuisines,
      service_postal_codes,
      available_weekdays,
      available_from,
      available_to,
      is_active
    )
    values (
      application.user_id,
      application.full_name,
      application.supported_cuisines,
      application.service_postal_codes,
      application.available_weekdays,
      application.available_from,
      application.available_to,
      true
    );

    update public.cook_applications
      set status = 'approved',
          rejection_reason = null,
          reviewed_at = now(),
          reviewed_by = p_reviewer_id
      where user_id = p_user_id;
  else
    update public.cook_applications
      set status = 'rejected',
          rejection_reason = nullif(btrim(p_rejection_reason), ''),
          reviewed_at = now(),
          reviewed_by = p_reviewer_id
      where user_id = p_user_id;
  end if;
end;
$$;

revoke all on function public.review_cook_application(uuid, text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.review_cook_application(uuid, text, uuid, text)
  to service_role;

create policy "Cooks can view their active profile"
  on public.cook_profiles for select
  to authenticated
  using ((select auth.uid()) = id and is_active);

create policy "Assigned cooks can view their confirmed bookings"
  on public.customer_bookings for select
  to authenticated
  using ((select auth.uid()) = cook_id and status = 'confirmed');

create policy "Assigned cooks can view booking addresses"
  on public.customer_addresses for select
  to authenticated
  using (
    exists (
      select 1
      from public.customer_bookings as booking
      where booking.address_id = customer_addresses.id
        and booking.cook_id = (select auth.uid())
        and booking.status = 'confirmed'
    )
  );
