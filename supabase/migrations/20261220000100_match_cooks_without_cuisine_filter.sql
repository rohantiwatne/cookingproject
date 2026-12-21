alter table public.customer_bookings
  alter column cuisine drop not null;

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
