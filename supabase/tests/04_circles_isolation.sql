begin;

create extension if not exists pgtap;
\ir helpers/fixtures.psql

select plan(19);

select set_config('tests.owner_a', tests_create_user('Owner A')::text, true);
select set_config('tests.adult_a', tests_create_user('Adult A')::text, true);
select set_config('tests.owner_b', tests_create_user('Owner B')::text, true);
select set_config('tests.outsider', tests_create_user('Outsider')::text, true);

select set_config(
  'tests.circle_a',
  tests_create_circle(current_setting('tests.owner_a')::uuid, 'Household A')::text,
  true
);
select set_config(
  'tests.circle_b',
  tests_create_circle(current_setting('tests.owner_b')::uuid, 'Household B')::text,
  true
);

select set_config(
  'tests.adult_a_member',
  tests_add_member(
    current_setting('tests.circle_a')::uuid,
    current_setting('tests.adult_a')::uuid,
    'adult'
  )::text,
  true
);

-- ---------------------------------------------------------------------------
-- Cross-Circle denial
-- ---------------------------------------------------------------------------

select tests_authenticate_as(current_setting('tests.owner_a')::uuid);

select is(
  (select count(*) from public.circles where id = current_setting('tests.circle_b')::uuid),
  0::bigint,
  'an owner of Circle A cannot see Circle B'
);

select is(
  (select count(*) from public.circle_members where circle_id = current_setting('tests.circle_b')::uuid),
  0::bigint,
  'an owner of Circle A cannot enumerate Circle B membership'
);

select is(
  (
    select count(*)
    from public.profiles
    where id = current_setting('tests.owner_b')::uuid
  ),
  0::bigint,
  'circle-mate profile visibility does not cross Circles'
);

-- Spoofed Circle ID cannot create a membership row from the client.
select throws_ok(
  format(
    'insert into public.circle_members (circle_id, user_id, role) values (%L, %L, %L)',
    current_setting('tests.circle_b'),
    current_setting('tests.owner_a'),
    'admin'
  ),
  '42501',
  null,
  'a client cannot insert a membership into a spoofed Circle'
);

select throws_ok(
  format(
    'insert into public.circles (name, created_by) values (%L, %L)',
    'Forged',
    current_setting('tests.owner_a')
  ),
  '42501',
  null,
  'a client cannot insert a Circle row directly'
);

-- ---------------------------------------------------------------------------
-- Self-promotion and owner protection
-- ---------------------------------------------------------------------------

select tests_deauthenticate();

select throws_ok(
  format(
    $$select internal.change_member_role(%L::uuid, 'owner'::public.circle_role, %L::uuid)$$,
    current_setting('tests.adult_a_member'),
    current_setting('tests.adult_a')
  ),
  'HU001',
  null,
  'an adult cannot promote themselves; only administrators may change roles'
);

select throws_ok(
  format(
    $$select internal.change_member_role(
      (select id from public.circle_members
       where circle_id = %L::uuid and user_id = %L::uuid),
      'adult'::public.circle_role,
      %L::uuid
    )$$,
    current_setting('tests.circle_a'),
    current_setting('tests.owner_a'),
    current_setting('tests.owner_a')
  ),
  'HU009',
  null,
  'a member cannot change their own role'
);

select set_config(
  'tests.admin_a',
  tests_create_user('Admin A')::text,
  true
);
select set_config(
  'tests.admin_a_member',
  tests_add_member(
    current_setting('tests.circle_a')::uuid,
    current_setting('tests.admin_a')::uuid,
    'admin'
  )::text,
  true
);

select throws_ok(
  format(
    $$select internal.change_member_role(
      (select id from public.circle_members
       where circle_id = %L::uuid and user_id = %L::uuid),
      'adult'::public.circle_role,
      %L::uuid
    )$$,
    current_setting('tests.circle_a'),
    current_setting('tests.owner_a'),
    current_setting('tests.admin_a')
  ),
  'HU008',
  null,
  'an administrator cannot demote the owner'
);

select throws_ok(
  format(
    $$select internal.remove_circle_member(
      (select id from public.circle_members
       where circle_id = %L::uuid and user_id = %L::uuid),
      %L::uuid
    )$$,
    current_setting('tests.circle_a'),
    current_setting('tests.owner_a'),
    current_setting('tests.admin_a')
  ),
  'HU008',
  null,
  'an administrator cannot remove the owner'
);

select throws_ok(
  format(
    $$select internal.change_member_role(%L::uuid, 'owner'::public.circle_role, %L::uuid)$$,
    current_setting('tests.adult_a_member'),
    current_setting('tests.admin_a')
  ),
  'HU008',
  null,
  'ownership cannot be granted through the role-change path'
);

-- ---------------------------------------------------------------------------
-- Immediate access loss after removal
-- ---------------------------------------------------------------------------

select internal.remove_circle_member(
  current_setting('tests.adult_a_member')::uuid,
  current_setting('tests.owner_a')::uuid
);

select tests_authenticate_as(current_setting('tests.adult_a')::uuid);

select is(
  (select count(*) from public.circles where id = current_setting('tests.circle_a')::uuid),
  0::bigint,
  'a removed member immediately loses Circle visibility'
);

select is(
  (select count(*) from public.circle_members where circle_id = current_setting('tests.circle_a')::uuid),
  0::bigint,
  'a removed member cannot enumerate remaining membership'
);

select is(
  (
    select count(*)
    from public.profiles
    where id = current_setting('tests.owner_a')::uuid
  ),
  0::bigint,
  'a removed member loses circle-mate profile visibility immediately'
);

-- ---------------------------------------------------------------------------
-- Guest directory isolation
-- ---------------------------------------------------------------------------

select tests_deauthenticate();

select set_config('tests.guest_a', tests_create_user('Guest A')::text, true);
select set_config(
  'tests.guest_a_member',
  tests_add_member(
    current_setting('tests.circle_a')::uuid,
    current_setting('tests.guest_a')::uuid,
    'guest'
  )::text,
  true
);

select tests_authenticate_as(current_setting('tests.guest_a')::uuid);

select is(
  (select count(*) from public.circle_members where circle_id = current_setting('tests.circle_a')::uuid),
  1::bigint,
  'a guest sees only their own membership row, not the family directory'
);

select is(
  (
    select count(*)
    from public.profiles
    where id = current_setting('tests.owner_a')::uuid
  ),
  0::bigint,
  'a guest cannot read other members'' profiles'
);

-- ---------------------------------------------------------------------------
-- ACL cannot target a non-member / cross-Circle member
-- ---------------------------------------------------------------------------

select tests_deauthenticate();

select throws_ok(
  format(
    $$insert into public.resource_access (
      circle_id, resource_type, resource_id, member_id
    ) values (
      %L::uuid, 'event'::public.access_resource_type, gen_random_uuid(),
      (select id from public.circle_members
       where circle_id = %L::uuid and user_id = %L::uuid)
    )$$,
    current_setting('tests.circle_a'),
    current_setting('tests.circle_b'),
    current_setting('tests.owner_b')
  ),
  '23503',
  null,
  'an ACL grant cannot name a member of a different Circle'
);

select lives_ok(
  format(
    $$insert into public.resource_access (
      circle_id, resource_type, resource_id, member_id
    ) values (
      %L::uuid, 'event'::public.access_resource_type, gen_random_uuid(),
      %L::uuid
    )$$,
    current_setting('tests.circle_a'),
    current_setting('tests.guest_a_member')
  ),
  'an ACL grant can name a member of the same Circle'
);

select is(
  internal.can_read_resource(
    current_setting('tests.circle_a')::uuid,
    'event'::public.access_resource_type,
    (select resource_id from public.resource_access where member_id = current_setting('tests.guest_a_member')::uuid limit 1),
    'circle'::public.content_visibility,
    current_setting('tests.owner_a')::uuid,
    current_setting('tests.guest_a')::uuid
  ),
  true,
  'a guest can read circle-visibility content when explicitly granted'
);

select is(
  internal.can_read_resource(
    current_setting('tests.circle_a')::uuid,
    'event'::public.access_resource_type,
    gen_random_uuid(),
    'circle'::public.content_visibility,
    current_setting('tests.owner_a')::uuid,
    current_setting('tests.guest_a')::uuid
  ),
  false,
  'a guest cannot read circle-visibility content without an explicit grant'
);

select * from finish();
rollback;
