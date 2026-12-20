alter table public.customer_bookings
  add column party_size smallint
  check (party_size is null or party_size between 1 and 8);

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
language plpgsql
security definer
set search_path = ''
as $$
declare
  duration_minutes integer;
  calculated_end_time time;
  created_booking_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_party_size is null or p_party_size not between 1 and 8 then
    raise exception 'Choose a party size between 1 and 8';
  end if;

  if p_start_time is null then
    raise exception 'Invalid service time';
  end if;

  duration_minutes := case
    when p_party_size between 1 and 2 then 60
    when p_party_size between 3 and 4 then 90
    when p_party_size between 5 and 6 then 120
    else 150
  end;
  calculated_end_time := p_start_time + make_interval(mins => duration_minutes);

  if calculated_end_time <= p_start_time then
    raise exception 'Booking duration cannot pass midnight';
  end if;

  created_booking_id := public.create_customer_booking_with_menu(
    p_address_id,
    null,
    p_schedule_type,
    p_service_date,
    p_weekdays,
    p_start_time,
    calculated_end_time,
    p_assignment_mode,
    p_cook_id,
    p_selected_dish_ids,
    p_selected_extra_ids
  );

  update public.customer_bookings
  set party_size = p_party_size
  where id = created_booking_id;

  return created_booking_id;
end;
$$;

revoke all on function public.create_customer_booking_with_menu_and_party_size(
  uuid,
  text,
  date,
  smallint[],
  time,
  text,
  uuid,
  uuid[],
  uuid[],
  smallint
) from public, anon;

grant execute on function public.create_customer_booking_with_menu_and_party_size(
  uuid,
  text,
  date,
  smallint[],
  time,
  text,
  uuid,
  uuid[],
  uuid[],
  smallint
) to authenticated;
