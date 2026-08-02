begin;

create extension if not exists pgtap;
\ir helpers/fixtures.psql

select plan(10);

select set_config('tests.user_a', tests_create_user('Ada')::text, true);
select set_config(
  'tests.audit_before',
  (select count(*) from public.audit_log)::text,
  true
);

select internal.write_audit_log(
  p_action => 'circle.member_removed',
  p_resource_type => 'circle_member',
  p_resource_id => gen_random_uuid(),
  p_actor_user_id => current_setting('tests.user_a')::uuid,
  p_metadata => '{"removed_role":"adult"}'::jsonb
);

select is(
  (select count(*) from public.audit_log),
  (current_setting('tests.audit_before')::bigint + 1),
  'the writer function records an entry'
);

-- ---------------------------------------------------------------------------
-- Shape constraints
-- ---------------------------------------------------------------------------

select throws_ok(
  $$select internal.write_audit_log('MemberRemoved', 'circle_member')$$,
  '23514',
  null,
  'action must be a namespaced lower-case verb'
);

select throws_ok(
  $$select internal.write_audit_log('circle.member_removed', 'Circle Member')$$,
  '23514',
  null,
  'resource_type must be a lower-case identifier'
);

select throws_ok(
  format(
    $$select internal.write_audit_log('circle.note', 'circle', null, null, null, null, %L::jsonb)$$,
    jsonb_build_object('leaked', repeat('x', 5000))
  ),
  '23514',
  null,
  'oversized metadata is rejected, blocking an attempt to store record content'
);

select throws_ok(
  $$select internal.write_audit_log('circle.note', 'circle', null, null, null, null, '"a string"'::jsonb)$$,
  '23514',
  null,
  'metadata must be a JSON object'
);

-- ---------------------------------------------------------------------------
-- Append-only
-- ---------------------------------------------------------------------------

select throws_ok(
  $$update public.audit_log set action = 'circle.tampered'$$,
  '23001',
  null,
  'existing entries cannot be edited, even by the owner role'
);

select throws_ok(
  $$delete from public.audit_log$$,
  '23001',
  null,
  'entries cannot be deleted, even by the owner role'
);

-- ---------------------------------------------------------------------------
-- Client access
-- ---------------------------------------------------------------------------

select tests_authenticate_as(current_setting('tests.user_a')::uuid);

select throws_ok(
  $$select count(*) from public.audit_log$$,
  '42501',
  null,
  'an authenticated client cannot read the audit trail'
);

select throws_ok(
  $$insert into public.audit_log (action, resource_type) values ('circle.forged', 'circle')$$,
  '42501',
  null,
  'an authenticated client cannot write to the audit trail directly'
);

select throws_ok(
  $$select internal.write_audit_log('circle.forged', 'circle')$$,
  '42501',
  null,
  'an authenticated client cannot reach the writer function either'
);

select * from finish();

rollback;
