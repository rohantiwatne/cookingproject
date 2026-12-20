alter table public.customer_bookings
  add column selected_items jsonb not null default '[]'::jsonb
  check (jsonb_typeof(selected_items) = 'array');

create function public.create_customer_booking_with_menu(
  p_address_id uuid,
  p_cuisine text,
  p_schedule_type text,
  p_service_date date,
  p_weekdays smallint[],
  p_start_time time,
  p_end_time time,
  p_assignment_mode text,
  p_cook_id uuid,
  p_selected_dish_ids uuid[],
  p_selected_extra_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_items_snapshot jsonb;
  created_booking_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Authentication required';
  end if;

  if p_selected_dish_ids is null or p_selected_extra_ids is null then
    raise exception 'Menu selections must be arrays';
  end if;

  if exists (
    select 1
    from unnest(p_selected_dish_ids || p_selected_extra_ids) as selected(item_id)
    where selected.item_id is null
  ) then
    raise exception 'Menu selections cannot contain empty IDs';
  end if;

  if cardinality(p_selected_dish_ids) <> (
    select count(distinct selected.item_id)::integer
    from unnest(p_selected_dish_ids) as selected(item_id)
  ) or cardinality(p_selected_extra_ids) <> (
    select count(distinct selected.item_id)::integer
    from unnest(p_selected_extra_ids) as selected(item_id)
  ) then
    raise exception 'Menu selections cannot contain duplicates';
  end if;

  select coalesce(
    jsonb_agg(selection.item order by selection.item_name, selection.item_kind),
    '[]'::jsonb
  )
  into selected_items_snapshot
  from (
    select
      dish.name as item_name,
      'dish'::text as item_kind,
      jsonb_build_object(
        'kind', 'dish',
        'id', dish.id,
        'name', dish.name,
        'dietaryType', dish.dietary_type
      ) as item
    from public.catalogue_dishes as dish
    where dish.id = any(p_selected_dish_ids)
      and dish.is_active
      and exists (
        select 1
        from public.catalogue_meal_dishes as mapping
        join public.catalogue_subcategories as subcategory
          on subcategory.id = mapping.subcategory_id
        join public.catalogue_meals as meal
          on meal.id = subcategory.meal_id
        where mapping.dish_id = dish.id
          and mapping.is_active
          and subcategory.is_active
          and meal.is_active
      )

    union all

    select
      extra.name as item_name,
      'extra'::text as item_kind,
      jsonb_build_object(
        'kind', 'extra',
        'id', extra.id,
        'name', extra.name
      ) as item
    from public.catalogue_extras as extra
    join public.catalogue_meals as meal on meal.id = extra.meal_id
    where extra.id = any(p_selected_extra_ids)
      and extra.is_active
      and meal.is_active
  ) as selection;

  if jsonb_array_length(selected_items_snapshot)
    <> cardinality(p_selected_dish_ids) + cardinality(p_selected_extra_ids)
  then
    raise exception 'Some selected menu items are no longer available';
  end if;

  created_booking_id := public.create_customer_booking(
    p_address_id,
    p_cuisine,
    p_schedule_type,
    p_service_date,
    p_weekdays,
    p_start_time,
    p_end_time,
    p_assignment_mode,
    p_cook_id
  );

  update public.customer_bookings
  set selected_items = selected_items_snapshot
  where id = created_booking_id;

  return created_booking_id;
end;
$$;

revoke all on function public.create_customer_booking_with_menu(
  uuid,
  text,
  text,
  date,
  smallint[],
  time,
  time,
  text,
  uuid,
  uuid[],
  uuid[]
) from public, anon;

grant execute on function public.create_customer_booking_with_menu(
  uuid,
  text,
  text,
  date,
  smallint[],
  time,
  time,
  text,
  uuid,
  uuid[],
  uuid[]
) to authenticated;
