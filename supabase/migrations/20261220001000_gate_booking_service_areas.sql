alter table public.cook_applications
  add column can_cook_non_veg boolean not null default false;

alter table public.cook_profiles
  add column can_cook_non_veg boolean not null default false;

create function public.is_booking_service_area_ready(p_postal_code text)
returns boolean
language sql
stable
set search_path = ''
as $$
  select
    count(*) > 10
    and count(*) filter (where cook.can_cook_non_veg) >= 3
  from public.cook_profiles as cook
  where cook.is_active
    and cook.service_postal_codes @> array[p_postal_code]::text[];
$$;

revoke all on function public.is_booking_service_area_ready(text)
  from public, anon;
grant execute on function public.is_booking_service_area_ready(text)
  to authenticated, service_role;

create function public.apply_cook_non_veg_capability()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.can_cook_non_veg := coalesce(
    (
      select application.can_cook_non_veg
      from public.cook_applications as application
      where application.user_id = new.id
    ),
    new.can_cook_non_veg
  );

  return new;
end;
$$;

revoke all on function public.apply_cook_non_veg_capability()
  from public, anon, authenticated;

create trigger on_cook_profile_created_non_veg_capability
  before insert on public.cook_profiles
  for each row execute function public.apply_cook_non_veg_capability();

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
      phone_verified_at,
      supported_cuisines,
      service_postal_codes,
      available_weekdays,
      available_from,
      available_to,
      experience_years,
      bio,
      can_cook_non_veg
    )
    values (
      new.id,
      btrim(new.raw_user_meta_data ->> 'full_name'),
      lower(btrim(new.email)),
      new.email_confirmed_at,
      btrim(new.raw_user_meta_data ->> 'phone'),
      new.phone_confirmed_at,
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
      nullif(btrim(new.raw_user_meta_data ->> 'bio'), ''),
      coalesce(
        (new.raw_user_meta_data ->> 'can_cook_non_veg')::boolean,
        false
      )
    );
  end if;

  return new;
end;
$$;

revoke all on function public.handle_new_cook_application()
  from public, anon, authenticated;

create or replace function public.find_available_cooks_internal(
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

  if not public.is_booking_service_area_ready(requested_postal_code) then
    raise exception 'This PIN code is not enabled for bookings yet';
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

revoke all on function public.find_available_cooks(
  uuid, text, text, date, smallint[], time, time
) from public, anon, authenticated;

revoke all on function public.find_available_cooks_for_reschedule(
  uuid, uuid, text, text, date, smallint[], time, time
) from public, anon, authenticated;

revoke all on function public.create_customer_booking(
  uuid, text, text, date, smallint[], time, time, text, uuid
) from public, anon, authenticated;

revoke all on function public.create_customer_booking_with_menu(
  uuid, text, text, date, smallint[], time, time, text, uuid, uuid[], uuid[]
) from public, anon, authenticated;

revoke all on function public.reschedule_customer_booking(
  uuid, text, date, smallint[], time, text, uuid
) from public, anon, authenticated;
