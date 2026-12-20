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

revoke all on function public.apply_cook_public_profile()
  from public, anon, authenticated;
