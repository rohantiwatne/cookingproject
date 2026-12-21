create or replace function public.sync_food_catalogue(p_catalogue jsonb)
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
  v_subcategory_id uuid;
  v_dish_id uuid;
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
      returning id into v_subcategory_id;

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

        v_dish_id := null;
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
        returning id into v_dish_id;

        if v_dish_id is null then
          raise exception 'A canonical dish has inconsistent dietary classifications';
        end if;

        insert into public.catalogue_meal_dishes (
          subcategory_id,
          dish_id,
          is_active
        )
        values (v_subcategory_id, v_dish_id, true)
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
