alter table public.cook_profiles
  add column experience_years smallint
    check (experience_years is null or experience_years between 0 and 60),
  add column bio text
    check (bio is null or char_length(btrim(bio)) <= 1000);

update public.cook_profiles as profile
set
  experience_years = application.experience_years,
  bio = application.bio
from public.cook_applications as application
where application.user_id = profile.id;

create or replace function public.apply_cook_public_profile()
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
    new.can_cook_non_veg,
    false
  );
  new.experience_years := coalesce(
    (
      select application.experience_years
      from public.cook_applications as application
      where application.user_id = new.id
    ),
    new.experience_years
  );
  new.bio := coalesce(
    (
      select application.bio
      from public.cook_applications as application
      where application.user_id = new.id
    ),
    new.bio
  );

  return new;
end;
$$;

drop trigger if exists on_cook_profile_created_non_veg_capability
  on public.cook_profiles;
drop function if exists public.apply_cook_non_veg_capability();

create trigger on_cook_profile_created_public_profile
  before insert on public.cook_profiles
  for each row execute function public.apply_cook_public_profile();

revoke all on function public.apply_cook_public_profile()
  from public, anon, authenticated;

create function public.get_customer_cook_profiles(p_cook_ids uuid[])
returns table (
  id uuid,
  display_name text,
  supported_cuisines text[],
  service_postal_codes text[],
  available_weekdays smallint[],
  available_from time,
  available_to time,
  can_cook_non_veg boolean,
  experience_years smallint,
  bio text,
  completed_visits bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  return query
  select
    cook.id,
    cook.display_name,
    cook.supported_cuisines,
    cook.service_postal_codes,
    cook.available_weekdays,
    cook.available_from,
    cook.available_to,
    cook.can_cook_non_veg,
    cook.experience_years,
    cook.bio,
    count(booking.id) filter (
      where booking.status = 'confirmed'
        and booking.schedule_type = 'one_time'
        and (booking.service_date + booking.end_time)
          at time zone 'Asia/Kolkata' < now()
    ) as completed_visits
  from public.cook_profiles as cook
  left join public.customer_bookings as booking
    on booking.cook_id = cook.id
  where cook.is_active
    and cook.id = any(coalesce(p_cook_ids, array[]::uuid[]))
  group by cook.id
  order by cook.display_name, cook.id;
end;
$$;

revoke all on function public.get_customer_cook_profiles(uuid[])
  from public, anon;
grant execute on function public.get_customer_cook_profiles(uuid[])
  to authenticated;
