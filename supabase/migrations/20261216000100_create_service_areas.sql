create table public.service_areas (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 2 and 80),
  city text not null check (char_length(city) between 2 and 80),
  state text not null check (char_length(state) between 2 and 80),
  postal_codes text[] not null default '{}',
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.service_areas enable row level security;

grant select on public.service_areas to anon, authenticated;
create policy "Anyone can view active service areas"
  on public.service_areas for select
  to anon, authenticated
  using (is_active = true);
