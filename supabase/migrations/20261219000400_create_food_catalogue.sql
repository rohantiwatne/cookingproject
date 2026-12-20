create table public.catalogue_meals (
  id text primary key check (id in ('breakfast', 'lunch', 'dinner', 'high_tea')),
  name text not null unique,
  sort_order smallint not null unique check (sort_order between 1 and 4),
  is_active boolean not null default false
);

create table public.catalogue_subcategories (
  id uuid primary key default gen_random_uuid(),
  meal_id text not null references public.catalogue_meals (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 100),
  sort_order smallint not null check (sort_order > 0),
  is_active boolean not null default false,
  unique (meal_id, name)
);

create table public.catalogue_dishes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 1 and 150),
  normalized_name text generated always as (lower(btrim(name))) stored unique,
  dietary_type text not null check (
    dietary_type in ('vegetarian', 'egg', 'non_vegetarian')
  ),
  is_active boolean not null default false
);

create table public.catalogue_meal_dishes (
  subcategory_id uuid not null references public.catalogue_subcategories (id) on delete cascade,
  dish_id uuid not null references public.catalogue_dishes (id) on delete restrict,
  is_active boolean not null default false,
  primary key (subcategory_id, dish_id)
);

create table public.catalogue_extras (
  id uuid primary key default gen_random_uuid(),
  meal_id text not null references public.catalogue_meals (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 150),
  normalized_name text generated always as (lower(btrim(name))) stored,
  is_active boolean not null default false,
  unique (meal_id, normalized_name)
);

create index catalogue_subcategories_meal_order_idx
  on public.catalogue_subcategories (meal_id, sort_order);
create index catalogue_meal_dishes_dish_idx
  on public.catalogue_meal_dishes (dish_id);
create index catalogue_extras_meal_idx
  on public.catalogue_extras (meal_id);

alter table public.catalogue_meals enable row level security;
alter table public.catalogue_subcategories enable row level security;
alter table public.catalogue_dishes enable row level security;
alter table public.catalogue_meal_dishes enable row level security;
alter table public.catalogue_extras enable row level security;

grant select on public.catalogue_meals to anon, authenticated;
grant select on public.catalogue_subcategories to anon, authenticated;
grant select on public.catalogue_dishes to anon, authenticated;
grant select on public.catalogue_meal_dishes to anon, authenticated;
grant select on public.catalogue_extras to anon, authenticated;
grant select, insert, update, delete on public.catalogue_meals to service_role;
grant select, insert, update, delete on public.catalogue_subcategories to service_role;
grant select, insert, update, delete on public.catalogue_dishes to service_role;
grant select, insert, update, delete on public.catalogue_meal_dishes to service_role;
grant select, insert, update, delete on public.catalogue_extras to service_role;

create policy "Anyone can view active catalogue meals"
  on public.catalogue_meals for select
  to anon, authenticated
  using (is_active);

create policy "Anyone can view active catalogue subcategories"
  on public.catalogue_subcategories for select
  to anon, authenticated
  using (
    is_active
    and exists (
      select 1
      from public.catalogue_meals as meal
      where meal.id = meal_id and meal.is_active
    )
  );

create policy "Anyone can view active catalogue dishes"
  on public.catalogue_dishes for select
  to anon, authenticated
  using (is_active);

create policy "Anyone can view active meal dish mappings"
  on public.catalogue_meal_dishes for select
  to anon, authenticated
  using (
    is_active
    and exists (
      select 1
      from public.catalogue_subcategories as subcategory
      join public.catalogue_meals as meal on meal.id = subcategory.meal_id
      join public.catalogue_dishes as dish on dish.id = dish_id
      where subcategory.id = subcategory_id
        and subcategory.is_active
        and meal.is_active
        and dish.is_active
    )
  );

create policy "Anyone can view active catalogue extras"
  on public.catalogue_extras for select
  to anon, authenticated
  using (
    is_active
    and exists (
      select 1
      from public.catalogue_meals as meal
      where meal.id = meal_id and meal.is_active
    )
  );

create function public.sync_food_catalogue(p_catalogue jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  meal_record record;
  subcategory_record record;
  dish_record record;
  extra_record record;
  subcategory_id uuid;
  dish_id uuid;
  expected_dietary_types text[] := array[
    'egg',
    'non_vegetarian',
    'vegetarian'
  ];
begin
  if jsonb_typeof(p_catalogue) is distinct from 'object'
    or jsonb_typeof(p_catalogue -> 'meals') is distinct from 'array'
    or jsonb_array_length(p_catalogue -> 'meals') <> 4
  then
    raise exception 'Invalid food catalogue document';
  end if;

  if (
    select array_agg(dietary_type order by dietary_type)
    from jsonb_array_elements_text(p_catalogue -> 'dietary_types') as dietary_type
  ) is distinct from expected_dietary_types then
    raise exception 'Catalogue dietary types do not match the supported set';
  end if;

  if (
    select count(distinct meal.value ->> 'id')
    from jsonb_array_elements(p_catalogue -> 'meals') as meal(value)
  ) <> 4 then
    raise exception 'Catalogue must define each meal exactly once';
  end if;

  update public.catalogue_meals set is_active = false;
  update public.catalogue_subcategories set is_active = false;
  update public.catalogue_dishes set is_active = false;
  update public.catalogue_meal_dishes set is_active = false;
  update public.catalogue_extras set is_active = false;

  for meal_record in
    select value, ordinality::smallint as sort_order
    from jsonb_array_elements(p_catalogue -> 'meals') with ordinality
  loop
    insert into public.catalogue_meals (id, name, sort_order, is_active)
    values (
      meal_record.value ->> 'id',
      meal_record.value ->> 'name',
      meal_record.sort_order,
      true
    )
    on conflict (id) do update
      set name = excluded.name,
          sort_order = excluded.sort_order,
          is_active = true;

    if jsonb_typeof(meal_record.value -> 'subcategories') is distinct from 'array'
      or jsonb_typeof(meal_record.value -> 'accompaniments_and_beverages') is distinct from 'array'
    then
      raise exception 'Meal is missing subcategories or optional extras';
    end if;

    for subcategory_record in
      select value, ordinality::smallint as sort_order
      from jsonb_array_elements(meal_record.value -> 'subcategories') with ordinality
    loop
      insert into public.catalogue_subcategories (
        meal_id,
        name,
        sort_order,
        is_active
      )
      values (
        meal_record.value ->> 'id',
        subcategory_record.value ->> 'name',
        subcategory_record.sort_order,
        true
      )
      on conflict (meal_id, name) do update
        set sort_order = excluded.sort_order,
            is_active = true
      returning id into subcategory_id;

      if jsonb_typeof(subcategory_record.value -> 'items') is distinct from 'array' then
        raise exception 'Catalogue subcategory items must be an array';
      end if;

      for dish_record in
        select value
        from jsonb_array_elements(subcategory_record.value -> 'items')
      loop
        if dish_record.value ->> 'item_type' is distinct from 'dish' then
          raise exception 'Main catalogue items must be classified as dishes';
        end if;

        dish_id := null;
        insert into public.catalogue_dishes (name, dietary_type, is_active)
        values (
          dish_record.value ->> 'name',
          dish_record.value ->> 'dietary_type',
          true
        )
        on conflict (normalized_name) do update
          set name = excluded.name,
              is_active = true
          where public.catalogue_dishes.dietary_type = excluded.dietary_type
        returning id into dish_id;

        if dish_id is null then
          raise exception 'A canonical dish has inconsistent dietary classifications';
        end if;

        insert into public.catalogue_meal_dishes (
          subcategory_id,
          dish_id,
          is_active
        )
        values (subcategory_id, dish_id, true)
        on conflict (subcategory_id, dish_id) do update
          set is_active = true;
      end loop;
    end loop;

    for extra_record in
      select value
      from jsonb_array_elements_text(
        meal_record.value -> 'accompaniments_and_beverages'
      )
    loop
      insert into public.catalogue_extras (meal_id, name, is_active)
      values (meal_record.value ->> 'id', extra_record.value, true)
      on conflict (meal_id, normalized_name) do update
        set name = excluded.name,
            is_active = true;
    end loop;
  end loop;
end;
$$;

revoke all on function public.sync_food_catalogue(jsonb) from public, anon, authenticated;
grant execute on function public.sync_food_catalogue(jsonb) to service_role;
