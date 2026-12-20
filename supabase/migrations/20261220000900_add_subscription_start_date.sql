alter table public.customer_bookings
  add column subscription_start_date date;

update public.customer_bookings
set subscription_start_date = (created_at at time zone 'Asia/Kolkata')::date
where schedule_type = 'recurring'
  and subscription_start_date is null;

alter table public.customer_bookings
  add constraint customer_bookings_subscription_start_date_check
  check (
    schedule_type = 'recurring'
      or subscription_start_date is null
  );

create index customer_bookings_recurring_start_idx
  on public.customer_bookings (subscription_start_date, weekdays)
  where schedule_type = 'recurring' and status = 'confirmed';

create function public.find_available_cooks_internal(
  p_address_id uuid,
  p_cuisine text,
  p_schedule_type text,
  p_service_date date,
  p_subscription_start_date date,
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
    'North Indian', 'South Indian', 'Maharashtrian', 'Gujarati',
    'Punjabi', 'Bengali', 'Other'
  ) then
    raise exception 'Cuisine is not supported';
  end if;
  if p_start_time is null or p_end_time is null or p_start_time >= p_end_time then
    raise exception 'Invalid service time';
  end if;

  if p_schedule_type = 'one_time' then
    if p_service_date is null
      or p_service_date <= (now() at time zone 'Asia/Kolkata')::date
      or p_subscription_start_date is not null
      or p_weekdays is not null
    then
      raise exception 'Choose a future date for a one-time booking';
    end if;
    requested_weekdays := array[extract(isodow from p_service_date)::smallint];
  elsif p_schedule_type = 'recurring' then
    if p_service_date is not null
      or p_subscription_start_date is null
      or p_subscription_start_date < (now() at time zone 'Asia/Kolkata')::date
      or p_weekdays is null
      or cardinality(p_weekdays) = 0
      or not (p_weekdays <@ array[1, 2, 3, 4, 5, 6, 7]::smallint[])
      or cardinality(p_weekdays) <> (
        select count(distinct weekday)::integer
        from unnest(p_weekdays) as weekday
      )
    then
      raise exception 'Choose a valid recurring start date and weekdays';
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
    and (p_cuisine is null or cook.supported_cuisines @> array[p_cuisine])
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
          when p_schedule_type = 'one_time' and booking.schedule_type = 'one_time'
            then booking.service_date = p_service_date
          when p_schedule_type = 'one_time'
            then booking.subscription_start_date <= p_service_date
              and extract(isodow from p_service_date)::smallint = any(booking.weekdays)
          when booking.schedule_type = 'one_time'
            then booking.service_date >= p_subscription_start_date
              and extract(isodow from booking.service_date)::smallint = any(p_weekdays)
          else booking.weekdays && p_weekdays
        end
    )
  order by cook.display_name, cook.id;
end;
$$;

revoke all on function public.find_available_cooks_internal(
  uuid, text, text, date, date, smallint[], time, time, uuid
) from public, anon, authenticated;

create function public.find_available_cooks(
  p_address_id uuid,
  p_cuisine text,
  p_schedule_type text,
  p_service_date date,
  p_subscription_start_date date,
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
    p_subscription_start_date,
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
  p_subscription_start_date date,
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
    p_subscription_start_date,
    p_weekdays,
    p_start_time,
    p_end_time,
    p_booking_id
  );
end;
$$;

create function public.create_customer_booking_with_subscription_start(
  p_address_id uuid,
  p_cuisine text,
  p_schedule_type text,
  p_service_date date,
  p_subscription_start_date date,
  p_weekdays smallint[],
  p_start_time time,
  p_end_time time,
  p_assignment_mode text,
  p_cook_id uuid
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  candidate_cook_id uuid;
  candidate_cook_name text;
  created_booking_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;
  if p_assignment_mode is null
    or p_assignment_mode not in ('choose', 'auto')
    or (p_assignment_mode = 'choose' and p_cook_id is null)
    or (p_assignment_mode = 'auto' and p_cook_id is not null)
  then
    raise exception 'Choose one cook assignment option';
  end if;

  if p_assignment_mode = 'choose' then
    perform 1
    from public.cook_profiles
    where id = p_cook_id
    for update;

    if not exists (
      select 1
      from public.find_available_cooks_internal(
        p_address_id, p_cuisine, p_schedule_type, p_service_date,
        p_subscription_start_date, p_weekdays, p_start_time, p_end_time, null
      )
      where id = p_cook_id
    ) then
      raise exception 'The selected cook is no longer available';
    end if;
    candidate_cook_id := p_cook_id;
  else
    for candidate_cook_id in
      select cook.id
      from public.cook_profiles as cook
      join public.find_available_cooks_internal(
        p_address_id, p_cuisine, p_schedule_type, p_service_date,
        p_subscription_start_date, p_weekdays, p_start_time, p_end_time, null
      ) as available on available.id = cook.id
      order by (
        select count(*)
        from public.customer_bookings as existing
        where existing.cook_id = cook.id and existing.status = 'confirmed'
      ), cook.id
      for update of cook
    loop
      if exists (
        select 1
        from public.find_available_cooks_internal(
          p_address_id, p_cuisine, p_schedule_type, p_service_date,
          p_subscription_start_date, p_weekdays, p_start_time, p_end_time, null
        )
        where id = candidate_cook_id
      ) then
        exit;
      end if;
      candidate_cook_id := null;
    end loop;

    if candidate_cook_id is null then
      raise exception 'No cook is available for the selected address and timing';
    end if;
  end if;

  select display_name
  into candidate_cook_name
  from public.cook_profiles
  where id = candidate_cook_id;

  insert into public.customer_bookings (
    customer_id, address_id, cook_id, cook_name, cuisine,
    schedule_type, service_date, subscription_start_date, weekdays,
    start_time, end_time, assignment_mode
  )
  values (
    auth.uid(), p_address_id, candidate_cook_id, candidate_cook_name, p_cuisine,
    p_schedule_type, p_service_date, p_subscription_start_date, p_weekdays,
    p_start_time, p_end_time, p_assignment_mode
  )
  returning id into created_booking_id;

  return created_booking_id;
end;
$$;

drop function public.create_customer_booking_with_menu_and_party_size(
  uuid, text, date, smallint[], time, text, uuid, uuid[], uuid[], smallint
);

create function public.create_customer_booking_with_menu_and_party_size(
  p_address_id uuid,
  p_schedule_type text,
  p_service_date date,
  p_subscription_start_date date,
  p_weekdays smallint[],
  p_start_time time,
  p_assignment_mode text,
  p_cook_id uuid,
  p_selected_dish_ids uuid[],
  p_selected_extra_ids uuid[],
  p_party_size smallint
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  duration_minutes integer;
  calculated_end_time time;
  created_booking_id uuid;
  selected_items_snapshot jsonb;
begin
  if p_party_size is null or p_party_size not between 1 and 8 then
    raise exception 'Choose a party size between 1 and 8';
  end if;
  duration_minutes := case
    when p_party_size between 1 and 2 then 60
    when p_party_size between 3 and 4 then 90
    when p_party_size between 5 and 6 then 120
    else 150
  end;
  calculated_end_time := p_start_time + make_interval(mins => duration_minutes);
  if p_start_time is null or calculated_end_time <= p_start_time then
    raise exception 'Booking duration cannot pass midnight';
  end if;

  if p_selected_dish_ids is null or p_selected_extra_ids is null then
    raise exception 'Menu selections must be arrays';
  end if;
  if cardinality(p_selected_dish_ids) <> (
      select count(distinct selected.item_id)::integer
      from unnest(p_selected_dish_ids) as selected(item_id)
    )
    or cardinality(p_selected_extra_ids) <> (
      select count(distinct selected.item_id)::integer
      from unnest(p_selected_extra_ids) as selected(item_id)
    )
  then
    raise exception 'Menu selections cannot contain duplicates';
  end if;

  select coalesce(
    jsonb_agg(selection.item order by selection.item_name, selection.item_kind),
    '[]'::jsonb
  )
  into selected_items_snapshot
  from (
    select
      dish.name as item_name,
      'dish'::text as item_kind,
      jsonb_build_object(
        'kind', 'dish', 'id', dish.id, 'name', dish.name,
        'dietaryType', dish.dietary_type
      ) as item
    from public.catalogue_dishes as dish
    where dish.id = any(p_selected_dish_ids)
      and dish.is_active
      and exists (
        select 1
        from public.catalogue_meal_dishes as mapping
        join public.catalogue_subcategories as subcategory
          on subcategory.id = mapping.subcategory_id
        join public.catalogue_meals as meal
          on meal.id = subcategory.meal_id
        where mapping.dish_id = dish.id
          and mapping.is_active
          and subcategory.is_active
          and meal.is_active
      )
    union all
    select
      extra.name as item_name,
      'extra'::text as item_kind,
      jsonb_build_object('kind', 'extra', 'id', extra.id, 'name', extra.name) as item
    from public.catalogue_extras as extra
    join public.catalogue_meals as meal on meal.id = extra.meal_id
    where extra.id = any(p_selected_extra_ids)
      and extra.is_active
      and meal.is_active
  ) as selection;

  if jsonb_array_length(selected_items_snapshot)
    <> cardinality(p_selected_dish_ids) + cardinality(p_selected_extra_ids)
  then
    raise exception 'Some selected menu items are no longer available';
  end if;

  created_booking_id := public.create_customer_booking_with_subscription_start(
    p_address_id, null, p_schedule_type, p_service_date,
    p_subscription_start_date, p_weekdays, p_start_time,
    calculated_end_time, p_assignment_mode, p_cook_id
  );

  update public.customer_bookings
  set party_size = p_party_size, selected_items = selected_items_snapshot
  where id = created_booking_id;

  return created_booking_id;
end;
$$;

create function public.create_customer_booking_with_menu_and_party_size(
  p_address_id uuid,
  p_schedule_type text,
  p_service_date date,
  p_weekdays smallint[],
  p_start_time time,
  p_assignment_mode text,
  p_cook_id uuid,
  p_selected_dish_ids uuid[],
  p_selected_extra_ids uuid[],
  p_party_size smallint
)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select public.create_customer_booking_with_menu_and_party_size(
    p_address_id,
    p_schedule_type,
    p_service_date,
    case
      when p_schedule_type = 'recurring'
        then (now() at time zone 'Asia/Kolkata')::date
      else null
    end,
    p_weekdays,
    p_start_time,
    p_assignment_mode,
    p_cook_id,
    p_selected_dish_ids,
    p_selected_extra_ids,
    p_party_size
  );
$$;

create function public.customer_booking_change_window_open(
  p_schedule_type text,
  p_service_date date,
  p_subscription_start_date date,
  p_weekdays smallint[],
  p_start_time time
)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  checked_at timestamptz := clock_timestamp();
  local_today date := (checked_at at time zone 'Asia/Kolkata')::date;
  first_search_date date;
  recurring_end_time time;
  next_visit_start timestamptz;
begin
  if p_schedule_type = 'one_time' and p_service_date is not null then
    next_visit_start :=
      (p_service_date + p_start_time) at time zone 'Asia/Kolkata';
  elsif p_schedule_type = 'recurring'
    and p_subscription_start_date is not null
    and p_weekdays is not null
    and cardinality(p_weekdays) > 0
  then
    first_search_date := greatest(local_today, p_subscription_start_date);
    select max(booking.end_time)
    into recurring_end_time
    from public.customer_bookings as booking
    where booking.customer_id = auth.uid()
      and booking.status = 'confirmed'
      and booking.schedule_type = 'recurring'
      and booking.subscription_start_date = p_subscription_start_date
      and booking.weekdays = p_weekdays
      and booking.start_time = p_start_time;

    select min(
      ((first_search_date + offsets.day_offset + p_start_time) at time zone 'Asia/Kolkata')
    )
    into next_visit_start
    from generate_series(0, 7) as offsets(day_offset)
    where extract(
        isodow from first_search_date + offsets.day_offset
      )::smallint = any(p_weekdays)
      and (
        (
          (first_search_date + offsets.day_offset + p_start_time)
            at time zone 'Asia/Kolkata'
        ) >= checked_at
        or (
          first_search_date = local_today
          and offsets.day_offset = 0
          and recurring_end_time is not null
          and (local_today + recurring_end_time) at time zone 'Asia/Kolkata' > checked_at
        )
      );
  end if;

  return next_visit_start is not null
    and next_visit_start >= checked_at + interval '2 hours';
end;
$$;

create or replace function public.cancel_customer_booking(p_booking_id uuid)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  booking public.customer_bookings%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select *
  into booking
  from public.customer_bookings
  where id = p_booking_id
    and customer_id = auth.uid()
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
    booking.subscription_start_date,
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
  p_subscription_start_date date,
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
  booking public.customer_bookings%rowtype;
  duration_minutes integer;
  calculated_end_time time;
  candidate_cook_id uuid;
  candidate_cook_name text;
  stored_assignment_mode text;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  select *
  into booking
  from public.customer_bookings
  where id = p_booking_id
    and customer_id = auth.uid()
  for update;

  if not found or booking.status <> 'confirmed' then
    raise exception 'Booking not found or no longer active';
  end if;
  if not public.customer_booking_change_window_open(
    booking.schedule_type, booking.service_date,
    booking.subscription_start_date, booking.weekdays, booking.start_time
  ) then
    raise exception 'Changes are only allowed until 2 hours before the next visit';
  end if;
  if p_schedule_type is distinct from booking.schedule_type then
    raise exception 'Keep the existing booking type when rescheduling';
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
  elsif p_assignment_mode = 'choose' then
    candidate_cook_id := p_cook_id;
    stored_assignment_mode := 'choose';
  else
    stored_assignment_mode := 'auto';
  end if;

  if p_assignment_mode in ('keep', 'choose') then
    perform 1
    from public.cook_profiles
    where id = candidate_cook_id
    for update;
    if not exists (
      select 1
      from public.find_available_cooks_internal(
        booking.address_id, null, p_schedule_type, p_service_date,
        p_subscription_start_date, p_weekdays, p_start_time,
        calculated_end_time, p_booking_id
      )
      where id = candidate_cook_id
    ) then
      raise exception 'The selected cook is no longer available';
    end if;
  else
    candidate_cook_id := null;
    for candidate_cook_id in
      select cook.id
      from public.cook_profiles as cook
      join public.find_available_cooks_internal(
        booking.address_id, null, p_schedule_type, p_service_date,
        p_subscription_start_date, p_weekdays, p_start_time,
        calculated_end_time, p_booking_id
      ) as available on available.id = cook.id
      order by (
        select count(*)
        from public.customer_bookings as existing
        where existing.cook_id = cook.id
          and existing.status = 'confirmed'
          and existing.id <> p_booking_id
      ), cook.id
      for update of cook
    loop
      exit;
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
    service_date = p_service_date,
    subscription_start_date = p_subscription_start_date,
    weekdays = p_weekdays,
    start_time = p_start_time,
    end_time = calculated_end_time,
    assignment_mode = stored_assignment_mode
  where id = booking.id;

  return booking.id;
end;
$$;

revoke all on function public.find_available_cooks(
  uuid, text, text, date, date, smallint[], time, time
) from public, anon;
grant execute on function public.find_available_cooks(
  uuid, text, text, date, date, smallint[], time, time
) to authenticated;

revoke all on function public.find_available_cooks_for_reschedule(
  uuid, uuid, text, text, date, date, smallint[], time, time
) from public, anon;
grant execute on function public.find_available_cooks_for_reschedule(
  uuid, uuid, text, text, date, date, smallint[], time, time
) to authenticated;

revoke all on function public.create_customer_booking_with_subscription_start(
  uuid, text, text, date, date, smallint[], time, time, text, uuid
) from public, anon, authenticated;

revoke all on function public.create_customer_booking_with_menu_and_party_size(
  uuid, text, date, date, smallint[], time, text, uuid, uuid[], uuid[], smallint
) from public, anon;
grant execute on function public.create_customer_booking_with_menu_and_party_size(
  uuid, text, date, date, smallint[], time, text, uuid, uuid[], uuid[], smallint
) to authenticated;

revoke all on function public.create_customer_booking_with_menu_and_party_size(
  uuid, text, date, smallint[], time, text, uuid, uuid[], uuid[], smallint
) from public, anon;
grant execute on function public.create_customer_booking_with_menu_and_party_size(
  uuid, text, date, smallint[], time, text, uuid, uuid[], uuid[], smallint
) to authenticated;

revoke all on function public.customer_booking_change_window_open(
  text, date, date, smallint[], time
) from public, anon, authenticated;

revoke all on function public.cancel_customer_booking(uuid) from public, anon;
grant execute on function public.cancel_customer_booking(uuid) to authenticated;

revoke all on function public.reschedule_customer_booking(
  uuid, text, date, date, smallint[], time, text, uuid
) from public, anon;
grant execute on function public.reschedule_customer_booking(
  uuid, text, date, date, smallint[], time, text, uuid
) to authenticated;
