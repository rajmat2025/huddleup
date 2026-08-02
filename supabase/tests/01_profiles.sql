begin;

create extension if not exists pgtap;
\ir helpers/fixtures.psql

select plan(14);

-- ---------------------------------------------------------------------------
-- Provisioning
-- ---------------------------------------------------------------------------

select set_config('tests.user_a', tests_create_user('Ada')::text, true);
select set_config('tests.user_b', tests_create_user('Blake')::text, true);
select set_config('tests.user_c', tests_create_user()::text, true);

select is(
  (select count(*) from public.profiles where id = current_setting('tests.user_a')::uuid),
  1::bigint,
  'creating an auth user provisions exactly one profile'
);

select is(
  (select display_name from public.profiles where id = current_setting('tests.user_a')::uuid),
  'Ada',
  'display_name is taken from the sign-up metadata'
);

select is(
  (select display_name from public.profiles where id = current_setting('tests.user_c')::uuid),
  'New member',
  'a user with no metadata gets a neutral placeholder, not their email local part'
);

select is(
  (select timezone from public.profiles where id = current_setting('tests.user_a')::uuid),
  'UTC',
  'profiles default to UTC'
);

-- ---------------------------------------------------------------------------
-- Read isolation
-- ---------------------------------------------------------------------------

select tests_authenticate_as(current_setting('tests.user_a')::uuid);

select is(
  (select count(*) from public.profiles),
  1::bigint,
  'an authenticated user sees only their own profile row'
);

select is(
  (select count(*) from public.profiles where id = current_setting('tests.user_b')::uuid),
  0::bigint,
  'asking for another user''s profile by id returns nothing'
);

-- ---------------------------------------------------------------------------
-- Write isolation
-- ---------------------------------------------------------------------------

update public.profiles
  set display_name = 'Ada Lovelace'
  where id = current_setting('tests.user_a')::uuid;

select is(
  (select display_name from public.profiles where id = current_setting('tests.user_a')::uuid),
  'Ada Lovelace',
  'a user can rename their own profile'
);

with attempted as (
  update public.profiles
    set display_name = 'Hijacked'
    where id = current_setting('tests.user_b')::uuid
    returning 1
)
select is(
  (select count(*) from attempted),
  0::bigint,
  'updating another user''s profile matches no rows'
);

select throws_ok(
  format(
    'insert into public.profiles (id, display_name) values (%L, %L)',
    current_setting('tests.user_b')::uuid,
    'Forged'
  ),
  '42501',
  null,
  'a client cannot insert a profile; provisioning is the trigger''s job'
);

select throws_ok(
  format('delete from public.profiles where id = %L', current_setting('tests.user_a')::uuid),
  '42501',
  null,
  'a client cannot delete a profile; that belongs to account deletion'
);

-- ---------------------------------------------------------------------------
-- Immutable provenance
-- ---------------------------------------------------------------------------

select throws_ok(
  format(
    'update public.profiles set created_at = now() - interval ''1 year'' where id = %L',
    current_setting('tests.user_a')::uuid
  ),
  '23001',
  null,
  'created_at cannot be rewritten'
);

select throws_ok(
  format(
    'update public.profiles set id = gen_random_uuid() where id = %L',
    current_setting('tests.user_a')::uuid
  ),
  '23001',
  null,
  'a profile cannot be reassigned to a different identity'
);

-- ---------------------------------------------------------------------------
-- Server-controlled timestamps and constraints
-- ---------------------------------------------------------------------------

update public.profiles
  set display_name = 'Ada B. Lovelace',
      updated_at = timestamptz '2000-01-01 00:00:00Z'
  where id = current_setting('tests.user_a')::uuid;

select ok(
  (
    select updated_at > timestamptz '2020-01-01 00:00:00Z'
    from public.profiles
    where id = current_setting('tests.user_a')::uuid
  ),
  'updated_at is set by the server and ignores a client-supplied value'
);

select throws_ok(
  format('update public.profiles set display_name = ''   '' where id = %L', current_setting('tests.user_a')::uuid),
  '23514',
  null,
  'a blank display name is rejected'
);

select * from finish();

rollback;
