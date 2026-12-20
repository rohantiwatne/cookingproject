revoke all privileges on table public.catalogue_meals from public, anon, authenticated;
revoke all privileges on table public.catalogue_subcategories from public, anon, authenticated;
revoke all privileges on table public.catalogue_dishes from public, anon, authenticated;
revoke all privileges on table public.catalogue_meal_dishes from public, anon, authenticated;
revoke all privileges on table public.catalogue_extras from public, anon, authenticated;

grant select on public.catalogue_meals to anon, authenticated;
grant select on public.catalogue_subcategories to anon, authenticated;
grant select on public.catalogue_dishes to anon, authenticated;
grant select on public.catalogue_meal_dishes to anon, authenticated;
grant select on public.catalogue_extras to anon, authenticated;

revoke all on function public.sync_food_catalogue(jsonb) from public, anon, authenticated;
grant execute on function public.sync_food_catalogue(jsonb) to service_role;
