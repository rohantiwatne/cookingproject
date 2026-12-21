create table public.platform_settings (
  key text primary key,
  numeric_value numeric not null,
  description text not null,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users (id) on delete set null,
  check (
    key <> 'cook_payout_percentage'
      or numeric_value between 0 and 100
  )
);

insert into public.platform_settings (key, numeric_value, description)
values (
  'cook_payout_percentage',
  65,
  'Percentage of each completed visit price paid to the assigned cook'
);

alter table public.platform_settings enable row level security;
grant select on public.platform_settings to authenticated;
grant select, insert, update on public.platform_settings to service_role;

create function public.update_cook_payout_percentage(
  p_percentage numeric,
  p_updated_by uuid
)
returns numeric
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_percentage is null or p_percentage not between 0 and 100 then
    raise exception 'Payout percentage must be between 0 and 100';
  end if;

  insert into public.platform_settings (
    key,
    numeric_value,
    description,
    updated_by
  )
  values (
    'cook_payout_percentage',
    p_percentage,
    'Percentage of each completed visit price paid to the assigned cook',
    p_updated_by
  )
  on conflict (key) do update
  set numeric_value = excluded.numeric_value,
      updated_at = now(),
      updated_by = excluded.updated_by;

  return p_percentage;
end;
$$;

revoke all on function public.update_cook_payout_percentage(numeric, uuid)
  from public, anon, authenticated;
grant execute on function public.update_cook_payout_percentage(numeric, uuid)
  to service_role;
