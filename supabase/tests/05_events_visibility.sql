begin;

create extension if not exists pgtap;
\ir helpers/fixtures.psql
\ir helpers/events.psql

select plan(12);

select set_config('tests.owner', tests_create_user('Owner')::text, true);
select set_config('tests.adult', tests_create_user('Adult')::text, true);
select set_config('tests.teen', tests_create_user('Teen')::text, true);
select set_config('tests.guest', tests_create_user('Guest')::text, true);
select set_config('tests.outsider', tests_create_user('Outsider')::text, true);

select set_config(
  'tests.circle',
  tests_create_circle(current_setting('tests.owner')::uuid, 'Calendar Circle')::text,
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
select set_config(
  'tests.guest_member',
  tests_add_member(
    current_setting('tests.circle')::uuid,
    current_setting('tests.guest')::uuid,
    'guest'
  )::text,
  true
);

-- Adults-only event
select set_config(
  'tests.adults_event',
  tests_create_event(
    current_setting('tests.circle')::uuid,
    current_setting('tests.owner')::uuid,
    'Adults dinner',
    'adults'
  )::text,
  true
);

-- Circle-wide event
select set_config(
  'tests.circle_event',
  tests_create_event(
    current_setting('tests.circle')::uuid,
    current_setting('tests.owner')::uuid,
    'Family picnic',
    'circle'
  )::text,
  true
);

-- Creator-only event
select set_config(
  'tests.private_event',
  tests_create_event(
    current_setting('tests.circle')::uuid,
    current_setting('tests.owner')::uuid,
    'Private note',
    'creator_only'
  )::text,
  true
);

-- ---------------------------------------------------------------------------
-- Visibility
-- ---------------------------------------------------------------------------

select tests_authenticate_as(current_setting('tests.adult')::uuid);

select is(
  (
    select count(*)
    from public.events
    where id = current_setting('tests.adults_event')::uuid
  ),
  1::bigint,
  'an adult can read an adults-only event'
);

select tests_authenticate_as(current_setting('tests.teen')::uuid);

select is(
  (
    select count(*)
    from public.events
    where id = current_setting('tests.adults_event')::uuid
  ),
  0::bigint,
  'a teen cannot read an adults-only event'
);

select tests_authenticate_as(current_setting('tests.guest')::uuid);

select is(
  (
    select count(*)
    from public.events
    where id = current_setting('tests.circle_event')::uuid
  ),
  0::bigint,
  'a guest cannot read circle-wide events without an explicit grant'
);

select tests_authenticate_as(current_setting('tests.teen')::uuid);

select is(
  (
    select count(*)
    from public.events
    where id = current_setting('tests.circle_event')::uuid
  ),
  1::bigint,
  'a teen can read circle-wide events'
);

select tests_authenticate_as(current_setting('tests.adult')::uuid);

select is(
  (
    select count(*)
    from public.events
    where id = current_setting('tests.private_event')::uuid
  ),
  0::bigint,
  'non-creators cannot read creator-only events'
);

select tests_authenticate_as(current_setting('tests.owner')::uuid);

select is(
  (
    select count(*)
    from public.events
    where id = current_setting('tests.private_event')::uuid
  ),
  1::bigint,
  'the creator can read creator-only events'
);

-- ---------------------------------------------------------------------------
-- Cross-Circle isolation
-- ---------------------------------------------------------------------------

select tests_authenticate_as(current_setting('tests.outsider')::uuid);

select is(
  (select count(*) from public.events where circle_id = current_setting('tests.circle')::uuid),
  0::bigint,
  'an outsider cannot enumerate another Circle''s events'
);

-- ---------------------------------------------------------------------------
-- Direct client writes are blocked
-- ---------------------------------------------------------------------------

select throws_ok(
  format(
    'insert into public.events (circle_id, created_by, title, starts_at, ends_at, timezone) values (%L, %L, %L, now(), now() + interval ''1 hour'', %L)',
    current_setting('tests.circle'),
    current_setting('tests.owner'),
    'Forged event',
    'UTC'
  ),
  '42501',
  null,
  'a client cannot insert events directly'
);

-- ---------------------------------------------------------------------------
-- RSVP
-- ---------------------------------------------------------------------------

select tests_deauthenticate();

select set_config(
  'tests.rsvp_event',
  tests_create_event(
    current_setting('tests.circle')::uuid,
    current_setting('tests.owner')::uuid,
    'RSVP test',
    'circle'
  )::text,
  true
);

select internal.respond_to_event(
  current_setting('tests.rsvp_event')::uuid,
  current_setting('tests.teen')::uuid,
  'tentative'
);

select tests_authenticate_as(current_setting('tests.teen')::uuid);

select is(
  (
    select ep.rsvp_status::text
    from public.event_participants ep
    join public.circle_members m on m.id = ep.member_id
    where ep.event_id = current_setting('tests.rsvp_event')::uuid
      and m.user_id = current_setting('tests.teen')::uuid
  ),
  'tentative',
  'a Circle member can RSVP to a circle-wide event without a pre-inserted participant row'
);

select tests_deauthenticate();

select set_config(
  'tests.self_rsvp_event',
  tests_create_event(
    current_setting('tests.circle')::uuid,
    current_setting('tests.owner')::uuid,
    'Self RSVP',
    'circle'
  )::text,
  true
);

select tests_remove_event_participant(
  current_setting('tests.self_rsvp_event')::uuid,
  current_setting('tests.teen')::uuid
);

select internal.respond_to_event(
  current_setting('tests.self_rsvp_event')::uuid,
  current_setting('tests.teen')::uuid,
  'accepted'
);

select tests_authenticate_as(current_setting('tests.teen')::uuid);

select is(
  (
    select ep.rsvp_status::text
    from public.event_participants ep
    join public.circle_members m on m.id = ep.member_id
    where ep.event_id = current_setting('tests.self_rsvp_event')::uuid
      and m.user_id = current_setting('tests.teen')::uuid
  ),
  'accepted',
  'a reader can self-enroll as a participant on first RSVP'
);

select set_config(
  'tests.rsvp_event_explicit',
  tests_create_event(
    current_setting('tests.circle')::uuid,
    current_setting('tests.owner')::uuid,
    'RSVP explicit',
    'circle'
  )::text,
  true
);

select tests_deauthenticate();

select internal.respond_to_event(
  current_setting('tests.rsvp_event_explicit')::uuid,
  current_setting('tests.adult')::uuid,
  'accepted'
);

select tests_authenticate_as(current_setting('tests.adult')::uuid);

select is(
  (
    select ep.rsvp_status::text
    from public.event_participants ep
    join public.circle_members m on m.id = ep.member_id
    where ep.event_id = current_setting('tests.rsvp_event_explicit')::uuid
      and m.user_id = current_setting('tests.adult')::uuid
  ),
  'accepted',
  'a participant RSVP update is visible through RLS'
);

-- ---------------------------------------------------------------------------
-- Cancel
-- ---------------------------------------------------------------------------

select tests_deauthenticate();

select internal.cancel_event(
  current_setting('tests.circle_event')::uuid,
  current_setting('tests.owner')::uuid
);

select tests_authenticate_as(current_setting('tests.teen')::uuid);

select is(
  (
    select status::text
    from public.events
    where id = current_setting('tests.circle_event')::uuid
  ),
  'cancelled',
  'cancelled events remain readable with cancelled status'
);

select * from finish();
rollback;
