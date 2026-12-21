begin;

create extension if not exists pgtap with schema extensions;
set local search_path = public, extensions;
select plan(18);

insert into auth.users (id, email, raw_user_meta_data, email_confirmed_at)
values
  (
    'f5000000-0000-4000-8000-000000000001',
    'onboarding-cook@example.test',
    '{
      "account_type":"cook",
      "full_name":"Onboarding Test Cook",
      "phone":"+919876543210",
      "supported_cuisines":["North Indian","Gujarati"],
      "service_postal_codes":["411001"],
      "available_weekdays":[1,2,3,4,5,6,7],
      "available_from":"08:00",
      "available_to":"20:00",
      "experience_years":4,
      "bio":"Test application"
    }'::jsonb,
    now()
  ),
  (
    'f5000000-0000-4000-8000-000000000002',
    'rejected-cook@example.test',
    '{
      "account_type":"cook",
      "full_name":"Rejected Test Cook",
      "phone":"+919876543211",
      "supported_cuisines":["South Indian"],
      "service_postal_codes":["411002"],
      "available_weekdays":[1,3,5],
      "available_from":"09:00",
      "available_to":"18:00"
    }'::jsonb,
    now()
  ),
  (
    'f5000000-0000-4000-8000-000000000007',
    'unverified-cook@example.test',
    '{
      "account_type":"cook",
      "full_name":"Unverified Test Cook",
      "phone":"+919876543212",
      "supported_cuisines":["Punjabi"],
      "service_postal_codes":["411003"],
      "available_weekdays":[2,4,6],
      "available_from":"09:00",
      "available_to":"18:00"
    }'::jsonb,
    null
  ),
  (
    'f5000000-0000-4000-8000-000000000003',
    'admin-reviewer@example.test',
    '{}'::jsonb,
    now()
  ),
  (
    'f5000000-0000-4000-8000-000000000004',
    'onboarding-customer@example.test',
    '{"account_type":"customer","full_name":"Test Customer"}'::jsonb,
    now()
  );

insert into auth.users (id, phone, raw_user_meta_data)
values (
  'f5000000-0000-4000-8000-000000000008',
  '+919876543213',
  '{
    "account_type":"cook",
    "full_name":"Phone Verified Test Cook",
    "phone":"+919876543213",
    "supported_cuisines":["Maharashtrian"],
    "service_postal_codes":["411004"],
    "available_weekdays":[1,2,3,4,5],
    "available_from":"08:00",
    "available_to":"17:00"
  }'::jsonb
);

update auth.users
set phone_confirmed_at = now()
where id = 'f5000000-0000-4000-8000-000000000008';

select is(
  (select count(*)::integer from public.cook_applications where status = 'pending'),
  4,
  'Cook registration creates pending applications'
);

select is(
  (
    select email is null and phone_verified_at is not null
    from public.cook_applications
    where user_id = 'f5000000-0000-4000-8000-000000000008'
  ),
  true,
  'Phone OTP registration stores a verified phone without requiring email'
);

select is(
  (
    select count(*)::integer
    from public.cook_profiles
    where id in (
      'f5000000-0000-4000-8000-000000000001',
      'f5000000-0000-4000-8000-000000000002',
      'f5000000-0000-4000-8000-000000000007',
      'f5000000-0000-4000-8000-000000000008'
    )
  ),
  0,
  'Pending applications do not create active cook profiles'
);

select ok(
  not has_function_privilege(
    'authenticated',
    'public.review_cook_application(uuid,text,uuid,text)',
    'EXECUTE'
  ),
  'Authenticated users cannot approve applications'
);

select ok(
  has_function_privilege(
    'service_role',
    'public.review_cook_application(uuid,text,uuid,text)',
    'EXECUTE'
  ),
  'The review function is available to the server role'
);

set local role service_role;
select public.review_cook_application(
  'f5000000-0000-4000-8000-000000000001',
  'approve',
  'f5000000-0000-4000-8000-000000000003',
  null
);
select public.review_cook_application(
  'f5000000-0000-4000-8000-000000000002',
  'reject',
  'f5000000-0000-4000-8000-000000000003',
  'Please provide more availability details.'
);
select public.review_cook_application(
  'f5000000-0000-4000-8000-000000000008',
  'approve',
  'f5000000-0000-4000-8000-000000000003',
  null
);
select throws_ok(
  $$select public.review_cook_application(
    'f5000000-0000-4000-8000-000000000007',
    'approve',
    'f5000000-0000-4000-8000-000000000003',
    null
  )$$,
  'P0001',
  'Cook email or phone must be confirmed before approval',
  'Unverified cooks cannot be approved'
);
reset role;

select is(
  (
    select status
    from public.cook_applications
    where user_id = 'f5000000-0000-4000-8000-000000000001'
  ),
  'approved',
  'Admin approval updates the application'
);

select is(
  (
    select status
    from public.cook_applications
    where user_id = 'f5000000-0000-4000-8000-000000000008'
  ),
  'approved',
  'A phone-verified cook can be approved without an email address'
);

select is(
  (
    select display_name
    from public.cook_profiles
    where id = 'f5000000-0000-4000-8000-000000000008'
      and is_active
  ),
  'Phone Verified Test Cook',
  'Phone-verified approval activates the cook profile'
);

select is(
  (
    select display_name
    from public.cook_profiles
    where id = 'f5000000-0000-4000-8000-000000000001'
      and is_active
  ),
  'Onboarding Test Cook',
  'Approval creates an active profile from submitted details'
);

select ok(
  (
    select experience_years = 4
      and bio = 'Test application'
      and not can_cook_non_veg
    from public.cook_profiles
    where id = 'f5000000-0000-4000-8000-000000000001'
  ),
  'Approval copies safe public profile details from the application'
);

select is(
  (
    select status
    from public.cook_applications
    where user_id = 'f5000000-0000-4000-8000-000000000002'
  ),
  'rejected',
  'Admin rejection updates the application'
);

select is(
  (
    select count(*)::integer
    from public.cook_profiles
    where id = 'f5000000-0000-4000-8000-000000000002'
  ),
  0,
  'Rejected applications do not create cook profiles'
);

insert into public.customer_addresses (
  id,
  user_id,
  label,
  address_line_1,
  city,
  state,
  postal_code
)
values (
  'f5000000-0000-4000-8000-000000000005',
  'f5000000-0000-4000-8000-000000000004',
  'Home',
  '5 Test Street',
  'Pune',
  'Maharashtra',
  '411001'
);

insert into public.customer_bookings (
  id,
  customer_id,
  address_id,
  cook_id,
  cook_name,
  cuisine,
  schedule_type,
  service_date,
  start_time,
  end_time,
  assignment_mode
)
values (
  'f5000000-0000-4000-8000-000000000006',
  'f5000000-0000-4000-8000-000000000004',
  'f5000000-0000-4000-8000-000000000005',
  'f5000000-0000-4000-8000-000000000001',
  'Onboarding Test Cook',
  null,
  'one_time',
  current_date + 14,
  '09:00',
  '10:30',
  'auto'
);

select set_config(
  'request.jwt.claim.sub',
  'f5000000-0000-4000-8000-000000000001',
  true
);
select set_config(
  'request.jwt.claim.role',
  'authenticated',
  true
);
select set_config(
  'request.jwt.claims',
  '{"sub":"f5000000-0000-4000-8000-000000000001","role":"authenticated"}',
  true
);
set local role authenticated;

select is(
  (select count(*)::integer from public.customer_bookings),
  1,
  'Approved cooks can read their own confirmed bookings'
);

select is(
  (select count(*)::integer from public.customer_addresses),
  1,
  'Approved cooks can read addresses attached to their bookings'
);

select is(
  (
    select count(*)::integer
    from public.cook_applications
    where user_id = 'f5000000-0000-4000-8000-000000000002'
  ),
  0,
  'Cooks cannot read another applicant''s private details'
);

reset role;
select set_config(
  'request.jwt.claim.sub',
  'f5000000-0000-4000-8000-000000000004',
  true
);
select set_config('request.jwt.claim.role', 'authenticated', true);
select set_config(
  'request.jwt.claims',
  '{"sub":"f5000000-0000-4000-8000-000000000004","role":"authenticated"}',
  true
);
set local role authenticated;

select is(
  (
    select count(*)::integer
    from public.cook_profiles
    where id = 'f5000000-0000-4000-8000-000000000001'
      and is_active
      and service_postal_codes @> array['411001']
  ),
  1,
  'A customer can see an approved cook serving the selected postal code'
);

select is(
  (
    select count(*)::integer
    from public.cook_profiles
    where id = 'f5000000-0000-4000-8000-000000000001'
      and is_active
      and service_postal_codes @> array['411999']
  ),
  0,
  'A customer location filter excludes cooks outside the selected postal code'
);

select * from finish();
rollback;
