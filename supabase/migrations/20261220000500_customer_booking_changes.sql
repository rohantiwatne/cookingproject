create function public.find_available_cooks_internal(
  p_address_id uuid,
  p_cuisine text,
  p_schedule_type text,
  p_service_date date,
  p_weekdays smallint[],
  p_start_time time,
  p_end_time time,
  p_exclude_booking_id uuid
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

  if p_cuisine is not null and p_cuisine not in (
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

  if p_exclude_booking_id is not null and not exists (
    select 1
    from public.customer_bookings as booking
    where booking.id = p_exclude_booking_id
      and booking.customer_id = current_user_id
      and booking.status = 'confirmed'
  ) then
    raise exception 'Booking not found or no longer active';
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
      and (
        p_cuisine is null
        or cook.supported_cuisines @> array[p_cuisine]
      )
      and cook.service_postal_codes @> array[requested_postal_code]
      and cook.available_weekdays @> requested_weekdays
      and cook.available_from <= p_start_time
      and cook.available_to >= p_end_time
      and not exists (
        select 1
        from public.customer_bookings as booking
        where booking.cook_id = cook.id
          and booking.status = 'confirmed'
          and booking.id is distinct from p_exclude_booking_id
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

revoke all on function public.find_available_cooks_internal(
  uuid,
  text,
  text,
  date,
  smallint[],
  time,
  time,
  uuid
) from public, anon, authenticated;

create or replace function public.find_available_cooks(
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
language sql
security definer
set search_path = ''
as $$
  select *
  from public.find_available_cooks_internal(
    p_address_id,
    p_cuisine,
    p_schedule_type,
    p_service_date,
    p_weekdays,
    p_start_time,
    p_end_time,
    null
  );
$$;

create function public.find_available_cooks_for_reschedule(
  p_booking_id uuid,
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
  booking_address_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select booking.address_id
  into booking_address_id
  from public.customer_bookings as booking
  where booking.id = p_booking_id
    and booking.customer_id = auth.uid()
    and booking.status = 'confirmed';

  if not found or booking_address_id is distinct from p_address_id then
    raise exception 'Booking not found or no longer active';
  end if;

  return query
    select *
    from public.find_available_cooks_internal(
      p_address_id,
      p_cuisine,
      p_schedule_type,
      p_service_date,
      p_weekdays,
      p_start_time,
      p_end_time,
      p_booking_id
    );
end;
$$;

create function public.customer_booking_change_window_open(
  p_schedule_type text,
  p_service_date date,
  p_weekdays smallint[],
  p_start_time time
)
returns boolean
language plpgsql
stable
set search_path = ''
as $$
declare
  local_today date := (now() at time zone 'Asia/Kolkata')::date;
  next_visit_start timestamptz;
begin
  if p_schedule_type = 'one_time' and p_service_date is not null then
    next_visit_start :=
      (p_service_date + p_start_time) at time zone 'Asia/Kolkata';
  elsif p_schedule_type = 'recurring'
    and p_weekdays is not null
    and cardinality(p_weekdays) > 0
  then
    select min(
      ((local_today + day_offset + p_start_time) at time zone 'Asia/Kolkata')
    )
    into next_visit_start
    from generate_series(0, 7) as offsets(day_offset)
    where extract(isodow from local_today + offsets.day_offset)::smallint = any(p_weekdays)
      and (
        (
          local_today + offsets.day_offset + p_start_time
        ) at time zone 'Asia/Kolkata'
      ) >= now();
  end if;

  return next_visit_start is not null
    and next_visit_start >= now() + interval '2 hours';
end;
$$;

revoke all on function public.customer_booking_change_window_open(
  text,
  date,
  smallint[],
  time
) from public, anon, authenticated;

create function public.cancel_customer_booking(p_booking_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  booking public.customer_bookings%rowtype;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  select *
  into booking
  from public.customer_bookings
  where id = p_booking_id
    and customer_id = current_user_id
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;
  if booking.status <> 'confirmed' then
    raise exception 'Booking is no longer confirmed';
  end if;
  if not public.customer_booking_change_window_open(
    booking.schedule_type,
    booking.service_date,
    booking.weekdays,
    booking.start_time
  ) then
    raise exception 'Changes are only allowed until 2 hours before the next visit';
  end if;

  update public.customer_bookings
  set status = 'cancelled'
  where id = booking.id;

  return booking.id;
end;
$$;

create function public.reschedule_customer_booking(
  p_booking_id uuid,
  p_schedule_type text,
  p_service_date date,
  p_weekdays smallint[],
  p_start_time time,
  p_assignment_mode text,
  p_cook_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  booking public.customer_bookings%rowtype;
  duration_minutes integer;
  calculated_end_time time;
  candidate_cook_id uuid;
  candidate_cook_name text;
  stored_assignment_mode text;
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  select *
  into booking
  from public.customer_bookings
  where id = p_booking_id
    and customer_id = current_user_id
  for update;

  if not found then
    raise exception 'Booking not found';
  end if;
  if booking.status <> 'confirmed' then
    raise exception 'Booking is no longer confirmed';
  end if;
  if not public.customer_booking_change_window_open(
    booking.schedule_type,
    booking.service_date,
    booking.weekdays,
    booking.start_time
  ) then
    raise exception 'Changes are only allowed until 2 hours before the next visit';
  end if;
  if p_schedule_type is distinct from booking.schedule_type then
    raise exception 'Keep the existing booking type when rescheduling';
  end if;
  if p_start_time is null then
    raise exception 'Choose a valid start time';
  end if;

  duration_minutes := case
    when booking.party_size between 1 and 2 then 60
    when booking.party_size between 3 and 4 then 90
    when booking.party_size between 5 and 6 then 120
    when booking.party_size between 7 and 8 then 150
    else ceil(extract(epoch from (booking.end_time - booking.start_time)) / 60)::integer
  end;
  calculated_end_time := p_start_time + make_interval(mins => duration_minutes);

  if duration_minutes <= 0 or calculated_end_time <= p_start_time then
    raise exception 'Booking duration cannot pass midnight';
  end if;

  if p_assignment_mode is null
    or p_assignment_mode not in ('keep', 'choose', 'auto')
    or (p_assignment_mode = 'choose' and p_cook_id is null)
    or (p_assignment_mode <> 'choose' and p_cook_id is not null)
  then
    raise exception 'Choose how the cook should be assigned';
  end if;

  if p_assignment_mode = 'keep' then
    candidate_cook_id := booking.cook_id;
    stored_assignment_mode := booking.assignment_mode;
    perform 1
    from public.cook_profiles
    where id = candidate_cook_id
    for update;

    if not found or not exists (
      select 1
      from public.find_available_cooks_internal(
        booking.address_id,
        null,
        p_schedule_type,
        p_service_date,
        p_weekdays,
        p_start_time,
        calculated_end_time,
        p_booking_id
      ) as available
      where available.id = candidate_cook_id
    ) then
      raise exception 'The current cook is no longer available for that time';
    end if;
  elsif p_assignment_mode = 'choose' then
    candidate_cook_id := p_cook_id;
    stored_assignment_mode := 'choose';
    perform 1
    from public.cook_profiles
    where id = candidate_cook_id
    for update;

    if not found or not exists (
      select 1
      from public.find_available_cooks_internal(
        booking.address_id,
        null,
        p_schedule_type,
        p_service_date,
        p_weekdays,
        p_start_time,
        calculated_end_time,
        p_booking_id
      ) as available
      where available.id = candidate_cook_id
    ) then
      raise exception 'The selected cook is no longer available';
    end if;
  else
    candidate_cook_id := null;
    stored_assignment_mode := 'auto';

    for candidate_cook_id in
      select available.id
      from public.cook_profiles as cook
      join public.find_available_cooks_internal(
        booking.address_id,
        null,
        p_schedule_type,
        p_service_date,
        p_weekdays,
        p_start_time,
        calculated_end_time,
        p_booking_id
      ) as available on available.id = cook.id
      order by (
        select count(*)
        from public.customer_bookings as existing_booking
        where existing_booking.cook_id = cook.id
          and existing_booking.status = 'confirmed'
          and existing_booking.id <> p_booking_id
      ), cook.id
      for update of cook
    loop
      if exists (
        select 1
        from public.find_available_cooks_internal(
          booking.address_id,
          null,
          p_schedule_type,
          p_service_date,
          p_weekdays,
          p_start_time,
          calculated_end_time,
          p_booking_id
        ) as available
        where available.id = candidate_cook_id
      ) then
        exit;
      end if;
      candidate_cook_id := null;
    end loop;

    if candidate_cook_id is null then
      raise exception 'No cook is available for the selected time';
    end if;
  end if;

  select display_name
  into candidate_cook_name
  from public.cook_profiles
  where id = candidate_cook_id;

  update public.customer_bookings
  set
    cook_id = candidate_cook_id,
    cook_name = candidate_cook_name,
    schedule_type = p_schedule_type,
    service_date = p_service_date,
    weekdays = p_weekdays,
    start_time = p_start_time,
    end_time = calculated_end_time,
    assignment_mode = stored_assignment_mode
  where id = booking.id;

  return booking.id;
end;
$$;

revoke all on function public.find_available_cooks_for_reschedule(
  uuid,
  uuid,
  text,
  text,
  date,
  smallint[],
  time,
  time
) from public, anon;
grant execute on function public.find_available_cooks_for_reschedule(
  uuid,
  uuid,
  text,
  text,
  date,
  smallint[],
  time,
  time
) to authenticated;

revoke all on function public.cancel_customer_booking(uuid) from public, anon;
grant execute on function public.cancel_customer_booking(uuid) to authenticated;

revoke all on function public.reschedule_customer_booking(
  uuid,
  text,
  date,
  smallint[],
  time,
  text,
  uuid
) from public, anon;
grant execute on function public.reschedule_customer_booking(
  uuid,
  text,
  date,
  smallint[],
  time,
  text,
  uuid
) to authenticated;
