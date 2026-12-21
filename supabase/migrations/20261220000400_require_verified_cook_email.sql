alter table public.cook_applications
  add column email_verified_at timestamptz;

update public.cook_applications as application
set email_verified_at = auth_user.email_confirmed_at
from auth.users as auth_user
where auth_user.id = application.user_id;

create or replace function public.handle_new_cook_application()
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
      email_verified_at,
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
      new.email_confirmed_at,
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

create function public.sync_cook_application_email_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.cook_applications
    set email = lower(btrim(new.email)),
        email_verified_at = new.email_confirmed_at
    where user_id = new.id;

  return new;
end;
$$;

revoke all on function public.sync_cook_application_email_verification()
  from public, anon, authenticated;

create trigger on_auth_user_email_update_cook_application
  after update of email, email_confirmed_at on auth.users
  for each row
  when (
    new.email is distinct from old.email
    or new.email_confirmed_at is distinct from old.email_confirmed_at
  )
  execute function public.sync_cook_application_email_verification();

create or replace function public.review_cook_application(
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
    if application.email_verified_at is null then
      raise exception 'Cook email must be confirmed before approval';
    end if;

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
