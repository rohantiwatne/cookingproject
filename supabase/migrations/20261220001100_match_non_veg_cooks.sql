create or replace function public.create_customer_booking_with_menu_and_party_size(
  p_address_id uuid,
  p_schedule_type text,
  p_service_date date,
  p_subscription_start_date date,
  p_weekdays smallint[],
  p_start_time time,
  p_assignment_mode text,
  p_cook_id uuid,
  p_selected_dish_ids uuid[],
  p_selected_extra_ids uuid[],
  p_party_size smallint
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  duration_minutes integer;
  calculated_end_time time;
  created_booking_id uuid;
  selected_items_snapshot jsonb;
  requires_non_veg boolean;
  effective_assignment_mode text := p_assignment_mode;
  effective_cook_id uuid := p_cook_id;
begin
  if p_party_size is null or p_party_size not between 1 and 8 then
    raise exception 'Choose a party size between 1 and 8';
  end if;
  duration_minutes := case
    when p_party_size between 1 and 2 then 60
    when p_party_size between 3 and 4 then 90
    when p_party_size between 5 and 6 then 120
    else 150
  end;
  calculated_end_time := p_start_time + make_interval(mins => duration_minutes);
  if p_start_time is null or calculated_end_time <= p_start_time then
    raise exception 'Booking duration cannot pass midnight';
  end if;

  if p_selected_dish_ids is null or p_selected_extra_ids is null then
    raise exception 'Menu selections must be arrays';
  end if;
  if cardinality(p_selected_dish_ids) <> (
      select count(distinct selected.item_id)::integer
      from unnest(p_selected_dish_ids) as selected(item_id)
    )
    or cardinality(p_selected_extra_ids) <> (
      select count(distinct selected.item_id)::integer
      from unnest(p_selected_extra_ids) as selected(item_id)
    )
  then
    raise exception 'Menu selections cannot contain duplicates';
  end if;

  select
    coalesce(
      jsonb_agg(selection.item order by selection.item_name, selection.item_kind),
      '[]'::jsonb
    ),
    coalesce(
      bool_or(selection.dietary_type = 'non_vegetarian'),
      false
    )
  into selected_items_snapshot, requires_non_veg
  from (
    select
      dish.name as item_name,
      'dish'::text as item_kind,
      dish.dietary_type,
      jsonb_build_object(
        'kind', 'dish', 'id', dish.id, 'name', dish.name,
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
      null::text as dietary_type,
      jsonb_build_object(
        'kind', 'extra', 'id', extra.id, 'name', extra.name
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

  if requires_non_veg then
    if p_assignment_mode = 'choose' and not exists (
      select 1
      from public.cook_profiles as cook
      where cook.id = p_cook_id
        and cook.is_active
        and cook.can_cook_non_veg
    ) then
      raise exception 'The selected cook cannot prepare non-vegetarian dishes';
    end if;

    if p_assignment_mode = 'auto' then
      select available.id
      into effective_cook_id
      from public.find_available_cooks_internal(
        p_address_id, null, p_schedule_type, p_service_date,
        p_subscription_start_date, p_weekdays, p_start_time,
        calculated_end_time, null
      ) as available
      join public.cook_profiles as cook on cook.id = available.id
      where cook.can_cook_non_veg
      order by (
        select count(*)
        from public.customer_bookings as existing
        where existing.cook_id = cook.id
          and existing.status = 'confirmed'
      ), cook.id
      for update of cook
      limit 1;

      if effective_cook_id is null then
        raise exception 'No non-vegetarian cook is available for the selected time';
      end if;
      effective_assignment_mode := 'choose';
    end if;
  end if;

  created_booking_id := public.create_customer_booking_with_subscription_start(
    p_address_id, null, p_schedule_type, p_service_date,
    p_subscription_start_date, p_weekdays, p_start_time,
    calculated_end_time, effective_assignment_mode, effective_cook_id
  );

  update public.customer_bookings
  set
    party_size = p_party_size,
    selected_items = selected_items_snapshot,
    assignment_mode = p_assignment_mode
  where id = created_booking_id;

  return created_booking_id;
end;
$$;

revoke all on function public.create_customer_booking_with_menu_and_party_size(
  uuid, text, date, date, smallint[], time, text, uuid, uuid[], uuid[], smallint
) from public, anon;
grant execute on function public.create_customer_booking_with_menu_and_party_size(
  uuid, text, date, date, smallint[], time, text, uuid, uuid[], uuid[], smallint
) to authenticated;
