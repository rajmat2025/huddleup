begin;

create extension if not exists pgtap;
\ir helpers/fixtures.psql

select plan(13);

select set_config('tests.owner', tests_create_user('Invite Owner')::text, true);
select set_config('tests.invitee', tests_create_user('Invitee')::text, true);
select set_config('tests.other', tests_create_user('Other Person')::text, true);
select set_config(
  'tests.circle',
  tests_create_circle(current_setting('tests.owner')::uuid, 'Invite Circle')::text,
  true
);

select set_config('tests.token', 'test-invite-token-aaaaaaaaaaaaaaaa', true);
select set_config(
  'tests.invitation',
  internal.create_invitation(
    current_setting('tests.circle')::uuid,
    current_setting('tests.owner')::uuid,
    'adult'::public.circle_role,
    tests_token_hash(current_setting('tests.token')),
    now() + interval '7 days',
    (select email from auth.users where id = current_setting('tests.invitee')::uuid)
  )::text,
  true
);

-- Pending invitation grants no Circle data before acceptance.
select tests_authenticate_as(current_setting('tests.invitee')::uuid);

select is(
  (select count(*) from public.circles where id = current_setting('tests.circle')::uuid),
  0::bigint,
  'a pending invitee cannot see the Circle before acceptance'
);

select tests_deauthenticate();

-- Email-bound invitation rejects a different account.
select throws_ok(
  format(
    $$select internal.accept_invitation(
      tests_token_hash(%L),
      %L::uuid,
      (select email from auth.users where id = %L::uuid)
    )$$,
    current_setting('tests.token'),
    current_setting('tests.other'),
    current_setting('tests.other')
  ),
  'HU006',
  null,
  'an invitation addressed to one email cannot be accepted by another account'
);

-- Happy path acceptance.
select set_config(
  'tests.member',
  internal.accept_invitation(
    tests_token_hash(current_setting('tests.token')),
    current_setting('tests.invitee')::uuid,
    (select email from auth.users where id = current_setting('tests.invitee')::uuid)
  )::text,
  true
);

select is(
  (
    select status
    from public.circle_members
    where id = current_setting('tests.member')::uuid
  ),
  'active'::public.circle_member_status,
  'accepting an invitation creates an active membership'
);

select is(
  (
    select status
    from public.circle_invitations
    where id = current_setting('tests.invitation')::uuid
  ),
  'accepted'::public.invitation_status,
  'acceptance marks the invitation as accepted'
);

-- Replay after acceptance.
select throws_ok(
  format(
    $$select internal.accept_invitation(
      tests_token_hash(%L),
      %L::uuid,
      (select email from auth.users where id = %L::uuid)
    )$$,
    current_setting('tests.token'),
    current_setting('tests.invitee'),
    current_setting('tests.invitee')
  ),
  'HU004',
  null,
  'an already-accepted invitation cannot be replayed'
);

-- Expiry.
select set_config('tests.expired_token', 'test-invite-token-expiredbbbbbbbbbb', true);
select set_config(
  'tests.expired_invitation',
  internal.create_invitation(
    current_setting('tests.circle')::uuid,
    current_setting('tests.owner')::uuid,
    'teen'::public.circle_role,
    tests_token_hash(current_setting('tests.expired_token')),
    now() - interval '1 minute',
    null
  )::text,
  true
);

select throws_ok(
  format(
    $$select internal.accept_invitation(
      tests_token_hash(%L),
      %L::uuid,
      (select email from auth.users where id = %L::uuid)
    )$$,
    current_setting('tests.expired_token'),
    current_setting('tests.other'),
    current_setting('tests.other')
  ),
  'HU003',
  null,
  'an expired invitation cannot be accepted'
);

-- Revocation.
select set_config('tests.revoked_token', 'test-invite-token-revokedcccccccccc', true);
select set_config(
  'tests.revoked_invitation',
  internal.create_invitation(
    current_setting('tests.circle')::uuid,
    current_setting('tests.owner')::uuid,
    'guest'::public.circle_role,
    tests_token_hash(current_setting('tests.revoked_token')),
    now() + interval '7 days',
    null
  )::text,
  true
);

select internal.revoke_invitation(
  current_setting('tests.revoked_invitation')::uuid,
  current_setting('tests.owner')::uuid
);

select throws_ok(
  format(
    $$select internal.accept_invitation(
      tests_token_hash(%L),
      %L::uuid,
      (select email from auth.users where id = %L::uuid)
    )$$,
    current_setting('tests.revoked_token'),
    current_setting('tests.other'),
    current_setting('tests.other')
  ),
  'HU005',
  null,
  'a revoked invitation cannot be accepted'
);

-- Unknown token.
select throws_ok(
  format(
    $$select internal.accept_invitation(
      tests_token_hash(%L),
      %L::uuid,
      (select email from auth.users where id = %L::uuid)
    )$$,
    'completely-unknown-token-zzzzzzzz',
    current_setting('tests.other'),
    current_setting('tests.other')
  ),
  'HU002',
  null,
  'an unknown invitation token is rejected'
);

-- Non-admin cannot create invitations.
select throws_ok(
  format(
    $$select internal.create_invitation(
      %L::uuid,
      %L::uuid,
      'adult'::public.circle_role,
      tests_token_hash('not-an-admin-token-dddddddd'),
      now() + interval '7 days',
      null
    )$$,
    current_setting('tests.circle'),
    current_setting('tests.invitee')
  ),
  'HU001',
  null,
  'a non-administrator cannot create invitations'
);

-- Token digest never leaves through the authenticated select grant.
select tests_authenticate_as(current_setting('tests.owner')::uuid);

select throws_ok(
  'select token_hash from public.circle_invitations limit 1',
  '42501',
  null,
  'authenticated clients cannot select invitation token digests'
);

-- Managed child creation.
select tests_deauthenticate();

select set_config(
  'tests.child',
  internal.create_managed_child(
    current_setting('tests.circle')::uuid,
    current_setting('tests.owner')::uuid,
    'Maya'
  )::text,
  true
);

select is(
  (
    select role
    from public.circle_members
    where id = current_setting('tests.child')::uuid
  ),
  'child'::public.circle_role,
  'a managed child profile is created with the child role'
);

select is(
  (
    select user_id
    from public.circle_members
    where id = current_setting('tests.child')::uuid
  ),
  null::uuid,
  'a managed child profile has no login (null user_id)'
);

-- Invitation role constraint: cannot invite as owner or child.
select throws_ok(
  format(
    $$insert into public.circle_invitations (
      circle_id, token_hash, role, invited_by, expires_at
    ) values (
      %L::uuid, tests_token_hash('bad-owner-role-token-eeeeeeee'),
      'owner'::public.circle_role, %L::uuid, now() + interval '1 day'
    )$$,
    current_setting('tests.circle'),
    current_setting('tests.owner')
  ),
  '23514',
  null,
  'ownership cannot be granted by invitation'
);

select * from finish();
rollback;
