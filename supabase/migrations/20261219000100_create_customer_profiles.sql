create table public.customer_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 100),
  created_at timestamptz not null default now()
);

alter table public.customer_profiles enable row level security;

grant select on public.customer_profiles to authenticated;
grant update (full_name) on public.customer_profiles to authenticated;

create policy "Customers can view their own profile"
  on public.customer_profiles for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Customers can update their own profile"
  on public.customer_profiles for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create function public.handle_new_customer_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.raw_user_meta_data ->> 'account_type' = 'customer' then
    insert into public.customer_profiles (user_id, full_name)
    values (
      new.id,
      coalesce(nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''), 'Customer')
    );
  end if;

  return new;
end;
$$;

revoke all on function public.handle_new_customer_profile() from public;

create trigger on_auth_user_created_customer_profile
  after insert on auth.users
  for each row execute function public.handle_new_customer_profile();
