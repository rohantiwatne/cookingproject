-- Development-only examples for local database and API smoke tests.
-- is_active remains false until the RasoiGo team confirms service availability.
insert into public.service_areas (name, city, state, postal_codes, is_active)
values
  ('Pune Central sample', 'Pune', 'Maharashtra', array['411001', '411004'], false),
  ('Pune East sample', 'Pune', 'Maharashtra', array['411014', '411015'], false)
on conflict (name) do nothing;
