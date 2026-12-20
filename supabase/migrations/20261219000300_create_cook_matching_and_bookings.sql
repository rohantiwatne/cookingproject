create table public.cook_profiles (
  id uuid primary key default gen_random_uuid(),
  display_name text not null check (char_length(btrim(display_name)) between 2 and 100),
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
  service_postal_codes text[] not null check (cardinality(service_postal_codes) > 0),
  available_weekdays smallint[] not null check (
    cardinality(available_weekdays) > 0
    and available_weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]
  ),
  available_from time not null,
  available_to time not null,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  check (available_from < available_to)
);

create table public.customer_bookings (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  address_id uuid not null references public.customer_addresses (id) on delete restrict,
  cook_id uuid not null references public.cook_profiles (id) on delete restrict,
  cook_name text not null,
  cuisine text not null check (
    cuisine = any(array[
      'North Indian',
      'South Indian',
      'Maharashtrian',
      'Gujarati',
      'Punjabi',
      'Bengali',
      'Other'
    ]::text[])
  ),
  schedule_type text not null check (schedule_type in ('one_time', 'recurring')),
  service_date date,
  weekdays smallint[],
  start_time time not null,
  end_time time not null,
  assignment_mode text not null check (assignment_mode in ('choose', 'auto')),
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  created_at timestamptz not null default now(),
  check (start_time < end_time),
  check (
    (schedule_type = 'one_time' and service_date is not null and weekdays is null)
    or (
      schedule_type = 'recurring'
      and service_date is null
      and weekdays is not null
      and cardinality(weekdays) between 1 and 7
      and weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[]
    )
  )
);

create index customer_bookings_customer_created_idx
  on public.customer_bookings (customer_id, created_at desc);
create index customer_bookings_cook_status_idx
  on public.customer_bookings (cook_id, status);

alter table public.cook_profiles enable row level security;
alter table public.customer_bookings enable row level security;

grant select on public.cook_profiles to authenticated;
grant select on public.customer_bookings to authenticated;

create policy "Customers can view active cook profiles"
  on public.cook_profiles for select
  to authenticated
  using (is_active);

create policy "Customers can view their own bookings"
  on public.customer_bookings for select
  to authenticated
  using ((select auth.uid()) = customer_id);

create function public.find_available_cooks(
  p_address_id uuid,
  p_cuisine text,
  p_schedule_type text,
  p_service_date date,
  p_weekdays smallint[],
  p_start_time time,
  p_end_time time
)
returns table (
  id uuid,
  display_name text,
  supported_cuisines text[],
  service_postal_codes text[],
  available_weekdays smallint[],
  available_from time,
  available_to time
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  requested_postal_code text;
  requested_weekdays smallint[];
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_cuisine is null or p_cuisine not in (
    'North Indian',
    'South Indian',
    'Maharashtrian',
    'Gujarati',
    'Punjabi',
    'Bengali',
    'Other'
  ) then
    raise exception 'Cuisine is not supported';
  end if;

  if p_start_time is null or p_end_time is null or p_start_time >= p_end_time then
    raise exception 'Invalid service time';
  end if;

  if p_schedule_type = 'one_time' then
    if p_service_date is null
      or p_service_date <= (now() at time zone 'Asia/Kolkata')::date
      or p_weekdays is not null
    then
      raise exception 'Choose a future date for a one-time booking';
    end if;
    requested_weekdays := array[extract(isodow from p_service_date)::smallint];
  elsif p_schedule_type = 'recurring' then
    if p_service_date is not null
      or p_weekdays is null
      or cardinality(p_weekdays) = 0
      or not (p_weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[])
      or cardinality(p_weekdays) <> (
        select count(distinct weekday)::integer from unnest(p_weekdays) as weekday
      )
    then
      raise exception 'Choose valid recurring weekdays';
    end if;
    requested_weekdays := p_weekdays;
  else
    raise exception 'Choose a valid schedule type';
  end if;

  select address.postal_code
  into requested_postal_code
  from public.customer_addresses as address
  where address.id = p_address_id
    and address.user_id = current_user_id;

  if requested_postal_code is null then
    raise exception 'Customer address not found';
  end if;

  return query
    select
      cook.id,
      cook.display_name,
      cook.supported_cuisines,
      cook.service_postal_codes,
      cook.available_weekdays,
      cook.available_from,
      cook.available_to
    from public.cook_profiles as cook
    where cook.is_active
      and cook.supported_cuisines @> array[p_cuisine]
      and cook.service_postal_codes @> array[requested_postal_code]
      and cook.available_weekdays @> requested_weekdays
      and cook.available_from <= p_start_time
      and cook.available_to >= p_end_time
      and not exists (
        select 1
        from public.customer_bookings as booking
        where booking.cook_id = cook.id
          and booking.status = 'confirmed'
          and booking.start_time < p_end_time
          and booking.end_time > p_start_time
          and case
            when booking.schedule_type = 'one_time'
              then extract(isodow from booking.service_date)::smallint = any(requested_weekdays)
            else booking.weekdays && requested_weekdays
          end
      )
    order by cook.display_name, cook.id;
end;
$$;

create function public.create_customer_booking(
  p_address_id uuid,
  p_cuisine text,
  p_schedule_type text,
  p_service_date date,
  p_weekdays smallint[],
  p_start_time time,
  p_end_time time,
  p_assignment_mode text,
  p_cook_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  candidate_cook_id uuid;
  candidate_cook_name text;
  created_booking_id uuid;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_assignment_mode is null or p_assignment_mode not in ('choose', 'auto') then
    raise exception 'Choose a valid assignment option';
  end if;

  if (p_assignment_mode = 'choose' and p_cook_id is null)
    or (p_assignment_mode = 'auto' and p_cook_id is not null)
  then
    raise exception 'Choose one cook assignment option';
  end if;

  if p_assignment_mode = 'choose' then
    perform 1
    from public.cook_profiles as cook
    where cook.id = p_cook_id
    for update;

    if exists (
      select 1
      from public.find_available_cooks(
        p_address_id,
        p_cuisine,
        p_schedule_type,
        p_service_date,
        p_weekdays,
        p_start_time,
        p_end_time
      ) as available
      where available.id = p_cook_id
    ) then
      candidate_cook_id := p_cook_id;
    else
      raise exception 'The selected cook is no longer available';
    end if;
  else
    for candidate_cook_id in
      select cook.id
      from public.cook_profiles as cook
      where cook.id in (
        select available.id
        from public.find_available_cooks(
          p_address_id,
          p_cuisine,
          p_schedule_type,
          p_service_date,
          p_weekdays,
          p_start_time,
          p_end_time
        ) as available
      )
      order by (
        select count(*)
        from public.customer_bookings as booking
        where booking.cook_id = cook.id
          and booking.status = 'confirmed'
      ), cook.id
      for update of cook
    loop
      if exists (
        select 1
        from public.find_available_cooks(
          p_address_id,
          p_cuisine,
          p_schedule_type,
          p_service_date,
          p_weekdays,
          p_start_time,
          p_end_time
        ) as available
        where available.id = candidate_cook_id
      ) then
        exit;
      end if;
      candidate_cook_id := null;
    end loop;

    if candidate_cook_id is null then
      raise exception 'No cook is available for the selected cuisine, address, and timing';
    end if;
  end if;

  select cook.display_name
  into candidate_cook_name
  from public.cook_profiles as cook
  where cook.id = candidate_cook_id;

  insert into public.customer_bookings (
    customer_id,
    address_id,
    cook_id,
    cook_name,
    cuisine,
    schedule_type,
    service_date,
    weekdays,
    start_time,
    end_time,
    assignment_mode
  )
  values (
    current_user_id,
    p_address_id,
    candidate_cook_id,
    candidate_cook_name,
    p_cuisine,
    p_schedule_type,
    p_service_date,
    p_weekdays,
    p_start_time,
    p_end_time,
    p_assignment_mode
  )
  returning id into created_booking_id;

  return created_booking_id;
end;
$$;

revoke all on function public.find_available_cooks(uuid, text, text, date, smallint[], time, time) from public, anon;
revoke all on function public.create_customer_booking(uuid, text, text, date, smallint[], time, time, text, uuid) from public, anon;
grant execute on function public.find_available_cooks(uuid, text, text, date, smallint[], time, time) to authenticated;
grant execute on function public.create_customer_booking(uuid, text, text, date, smallint[], time, time, text, uuid) to authenticated;
