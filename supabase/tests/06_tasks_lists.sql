begin;

create extension if not exists pgtap;
\ir helpers/fixtures.psql
\ir helpers/tasks_lists.psql

select plan(9);

select set_config('tests.owner', tests_create_user('Owner')::text, true);
select set_config('tests.adult', tests_create_user('Adult')::text, true);
select set_config('tests.teen', tests_create_user('Teen')::text, true);
select set_config('tests.outsider', tests_create_user('Outsider')::text, true);

select set_config(
  'tests.circle',
  tests_create_circle(current_setting('tests.owner')::uuid, 'Tasks Circle')::text,
  true
);

select set_config(
  'tests.adult_member',
  tests_add_member(
    current_setting('tests.circle')::uuid,
    current_setting('tests.adult')::uuid,
    'adult'
  )::text,
  true
);
select set_config(
  'tests.teen_member',
  tests_add_member(
    current_setting('tests.circle')::uuid,
    current_setting('tests.teen')::uuid,
    'teen'
  )::text,
  true
);

-- Adults-only task (hidden from teen)
select set_config(
  'tests.adults_task',
  tests_create_task(
    current_setting('tests.circle')::uuid,
    current_setting('tests.owner')::uuid,
    'Adults chore',
    'adults'
  )::text,
  true
);

-- Circle-wide task
select set_config(
  'tests.circle_task',
  tests_create_task(
    current_setting('tests.circle')::uuid,
    current_setting('tests.owner')::uuid,
    'Family task',
    'circle'
  )::text,
  true
);

-- Rotation chore
select set_config(
  'tests.chore',
  internal.create_task(
    current_setting('tests.circle')::uuid,
    current_setting('tests.owner')::uuid,
    'Rotate dishes',
    null,
    null,
    'normal',
    'circle',
    '{}',
    '{}',
    'weekly',
    array[
      current_setting('tests.adult_member')::uuid,
      current_setting('tests.teen_member')::uuid
    ]
  )::text,
  true
);

-- Shared list
select set_config(
  'tests.list',
  tests_create_list(
    current_setting('tests.circle')::uuid,
    current_setting('tests.owner')::uuid,
    'Groceries',
    'circle'
  )::text,
  true
);

select set_config(
  'tests.list_item',
  tests_create_list_item(
    current_setting('tests.list')::uuid,
    current_setting('tests.owner')::uuid,
    'Milk'
  )::text,
  true
);

-- ---------------------------------------------------------------------------
-- Hidden task denial
-- ---------------------------------------------------------------------------

select tests_authenticate_as(current_setting('tests.teen')::uuid);

select is(
  (select count(*)::integer from public.tasks where id = current_setting('tests.adults_task')::uuid),
  0,
  'teen cannot read adults-only task'
);

select tests_deauthenticate();

-- ---------------------------------------------------------------------------
-- Idempotent completion
-- ---------------------------------------------------------------------------

select tests_authenticate_as(current_setting('tests.adult')::uuid);

select ok(
  internal.complete_task(current_setting('tests.circle_task')::uuid, current_setting('tests.adult')::uuid),
  'member completes circle task'
);

select ok(
  not internal.complete_task(
    current_setting('tests.circle_task')::uuid,
    current_setting('tests.adult')::uuid
  ),
  'second completion is idempotent'
);

select tests_deauthenticate();

-- ---------------------------------------------------------------------------
-- Rotation history preservation
-- ---------------------------------------------------------------------------

select tests_authenticate_as(current_setting('tests.owner')::uuid);

select ok(
  internal.complete_task(current_setting('tests.chore')::uuid, current_setting('tests.owner')::uuid),
  'complete rotating chore'
);

select ok(
  exists (
    select 1
    from public.task_activity
    where task_id = current_setting('tests.chore')::uuid
      and action = 'task.rotated'
  ),
  'rotation writes history'
);

select cmp_ok(
  (select count(*)::integer from public.task_activity where task_id = current_setting('tests.chore')::uuid),
  '>=',
  2,
  'completion and rotation both recorded'
);

select tests_deauthenticate();

-- ---------------------------------------------------------------------------
-- Concurrent list changes / version conflict
-- ---------------------------------------------------------------------------

select tests_authenticate_as(current_setting('tests.adult')::uuid);

select ok(
  internal.toggle_list_item(
    current_setting('tests.list_item')::uuid,
    current_setting('tests.adult')::uuid,
    true,
    1
  ),
  'first toggle succeeds with expected version'
);

select throws_ok(
  $$ select internal.toggle_list_item(
       current_setting('tests.list_item')::uuid,
       current_setting('tests.adult')::uuid,
       false,
       1
     ) $$,
  'HU019',
  'This item changed on the server. Refresh and try again.',
  'stale version rejected on concurrent toggle'
);

select tests_deauthenticate();

-- ---------------------------------------------------------------------------
-- Cross-Circle isolation
-- ---------------------------------------------------------------------------

select set_config(
  'tests.other_circle',
  tests_create_circle(current_setting('tests.outsider')::uuid, 'Other Circle')::text,
  true
);

select set_config(
  'tests.other_list',
  tests_create_list(
    current_setting('tests.other_circle')::uuid,
    current_setting('tests.outsider')::uuid,
    'Private list',
    'circle'
  )::text,
  true
);

select tests_authenticate_as(current_setting('tests.owner')::uuid);

select is(
  (select count(*)::integer from public.lists where id = current_setting('tests.other_list')::uuid),
  0,
  'member cannot read list from another Circle'
);

select tests_deauthenticate();

select * from finish();
rollback;
