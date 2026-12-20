begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(11);

select public.sync_food_catalogue(
  $catalogue$
  {
    "catalogue_name": "RasoiGo catalogue test fixture",
    "version": "test",
    "dietary_types": ["vegetarian", "egg", "non_vegetarian"],
    "meals": [
      {
        "id": "breakfast",
        "name": "Breakfast",
        "subcategories": [
          {
            "name": "Quick & healthy",
            "items": [
              {
                "name": "Shared Dish",
                "dietary_type": "vegetarian",
                "item_type": "dish"
              },
              {
                "name": "Egg Toast",
                "dietary_type": "egg",
                "item_type": "dish"
              }
            ]
          }
        ],
        "accompaniments_and_beverages": ["Test Tea"]
      },
      {
        "id": "lunch",
        "name": "Lunch",
        "subcategories": [
          {
            "name": "Shared Category",
            "items": [
              {
                "name": "Shared Dish",
                "dietary_type": "vegetarian",
                "item_type": "dish"
              }
            ]
          }
        ],
        "accompaniments_and_beverages": []
      },
      {
        "id": "dinner",
        "name": "Dinner",
        "subcategories": [],
        "accompaniments_and_beverages": []
      },
      {
        "id": "high_tea",
        "name": "High Tea",
        "subcategories": [],
        "accompaniments_and_beverages": []
      }
    ]
  }
  $catalogue$::jsonb
);
select public.sync_food_catalogue(
  $catalogue$
  {
    "catalogue_name": "RasoiGo catalogue test fixture",
    "version": "test",
    "dietary_types": ["vegetarian", "egg", "non_vegetarian"],
    "meals": [
      {
        "id": "breakfast",
        "name": "Breakfast",
        "subcategories": [
          {
            "name": "Quick & healthy",
            "items": [
              {
                "name": "Shared Dish",
                "dietary_type": "vegetarian",
                "item_type": "dish"
              },
              {
                "name": "Egg Toast",
                "dietary_type": "egg",
                "item_type": "dish"
              }
            ]
          }
        ],
        "accompaniments_and_beverages": ["Test Tea"]
      },
      {
        "id": "lunch",
        "name": "Lunch",
        "subcategories": [
          {
            "name": "Shared Category",
            "items": [
              {
                "name": "Shared Dish",
                "dietary_type": "vegetarian",
                "item_type": "dish"
              }
            ]
          }
        ],
        "accompaniments_and_beverages": []
      },
      {
        "id": "dinner",
        "name": "Dinner",
        "subcategories": [],
        "accompaniments_and_beverages": []
      },
      {
        "id": "high_tea",
        "name": "High Tea",
        "subcategories": [],
        "accompaniments_and_beverages": []
      }
    ]
  }
  $catalogue$::jsonb
);

select is(
  (select count(*) from public.catalogue_meals where is_active),
  4::bigint,
  'seed sync creates four active meals'
);
select is(
  (select count(*) from public.catalogue_dishes where is_active),
  2::bigint,
  'repeated seed sync keeps one canonical row per dish'
);
select is(
  (select count(*) from public.catalogue_meal_dishes where is_active),
  3::bigint,
  'repeated seed sync keeps each meal mapping once'
);
select is(
  (
    select count(*)
    from public.catalogue_meal_dishes as mapping
    join public.catalogue_dishes as dish on dish.id = mapping.dish_id
    where dish.normalized_name = 'shared dish' and mapping.is_active
  ),
  2::bigint,
  'a canonical dish can link to multiple meal categories'
);
select is(
  (
    select dietary_type
    from public.catalogue_dishes
    where normalized_name = 'egg toast'
  ),
  'egg'::text,
  'egg dishes remain a separate dietary type'
);
select is(
  (
    select count(*)
    from public.catalogue_dishes
    where normalized_name = 'egg toast' and dietary_type = 'vegetarian'
  ),
  0::bigint,
  'egg dishes are never classified as vegetarian'
);
select is(
  (select count(*) from public.catalogue_extras where is_active),
  1::bigint,
  'optional accompaniments and beverages are separate from dishes'
);
select ok(
  not has_table_privilege('authenticated', 'public.catalogue_dishes', 'INSERT'),
  'authenticated users cannot modify catalogue records'
);
select ok(
  has_table_privilege('service_role', 'public.catalogue_dishes', 'INSERT'),
  'the trusted service role can manage catalogue records'
);
select ok(
  not has_function_privilege(
    'authenticated',
    'public.sync_food_catalogue(jsonb)',
    'EXECUTE'
  ),
  'authenticated users cannot run the catalogue sync function'
);

update public.catalogue_meals set is_active = false where id = 'lunch';
set local role anon;
select is(
  (select count(*) from public.catalogue_meals),
  3::bigint,
  'anonymous readers only see active meals'
);
reset role;

select * from finish();
rollback;
