create or replace function public.customer_booking_change_window_open(
  p_schedule_type text,
  p_service_date date,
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
  recurring_end_time time;
  next_visit_start timestamptz;
begin
  if p_schedule_type = 'one_time' and p_service_date is not null then
    next_visit_start :=
      (p_service_date + p_start_time) at time zone 'Asia/Kolkata';
  elsif p_schedule_type = 'recurring'
    and p_weekdays is not null
    and cardinality(p_weekdays) > 0
  then
    select max(booking.end_time)
    into recurring_end_time
    from public.customer_bookings as booking
    where booking.customer_id = auth.uid()
      and booking.status = 'confirmed'
      and booking.schedule_type = 'recurring'
      and booking.weekdays = p_weekdays
      and booking.start_time = p_start_time;

    select min(
      ((local_today + offsets.day_offset + p_start_time) at time zone 'Asia/Kolkata')
    )
    into next_visit_start
    from generate_series(0, 7) as offsets(day_offset)
    where extract(
        isodow from local_today + offsets.day_offset
      )::smallint = any(p_weekdays)
      and (
        (
          (
            local_today + offsets.day_offset + p_start_time
          ) at time zone 'Asia/Kolkata'
        ) >= checked_at
        or (
          offsets.day_offset = 0
          and recurring_end_time is not null
          and (local_today + recurring_end_time) at time zone 'Asia/Kolkata' > checked_at
        )
      );
  end if;

  return next_visit_start is not null
    and next_visit_start >= checked_at + interval '2 hours';
end;
$$;
