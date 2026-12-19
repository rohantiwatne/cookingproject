create table public.customer_addresses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  label text not null check (char_length(btrim(label)) between 1 and 40),
  address_line_1 text not null check (char_length(btrim(address_line_1)) between 3 and 200),
  address_line_2 text check (address_line_2 is null or char_length(btrim(address_line_2)) <= 200),
  landmark text check (landmark is null or char_length(btrim(landmark)) <= 100),
  city text not null check (char_length(btrim(city)) between 2 and 100),
  state text not null check (char_length(btrim(state)) between 2 and 100),
  postal_code text not null check (postal_code ~ '^[0-9]{6}$'),
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);

create index customer_addresses_user_created_idx
  on public.customer_addresses (user_id, created_at desc);

create unique index customer_addresses_one_default_per_user
  on public.customer_addresses (user_id)
  where is_default;

alter table public.customer_addresses enable row level security;

grant select, delete on public.customer_addresses to authenticated;
grant insert (label, address_line_1, address_line_2, landmark, city, state, postal_code)
  on public.customer_addresses to authenticated;
grant update (label, address_line_1, address_line_2, landmark, city, state, postal_code, is_default)
  on public.customer_addresses to authenticated;

create policy "Customers can view their own addresses"
  on public.customer_addresses for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Customers can create their own addresses"
  on public.customer_addresses for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Customers can update their own addresses"
  on public.customer_addresses for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Customers can delete their own addresses"
  on public.customer_addresses for delete
  to authenticated
  using ((select auth.uid()) = user_id);

create function public.set_default_customer_address(address_id uuid)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;

  if not exists (
    select 1
    from public.customer_addresses
    where id = address_id and user_id = current_user_id
  ) then
    raise exception 'Customer address not found';
  end if;

  update public.customer_addresses
  set is_default = false
  where user_id = current_user_id and is_default;

  update public.customer_addresses
  set is_default = true
  where id = address_id and user_id = current_user_id;
end;
$$;

revoke all on function public.set_default_customer_address(uuid) from public;
grant execute on function public.set_default_customer_address(uuid) to authenticated;
