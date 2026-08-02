-- Local development seed.
--
-- Synthetic data only. Never copy production rows, real names, real email
-- addresses, or real family content into this file: it is committed to the
-- repository and applied on every `supabase db reset`.
--
-- Addresses use the reserved `.test` top-level domain, which can never be
-- registered, so a stray email can never be delivered to a real person.
--
-- Sign in locally by requesting a six-digit code for one of these addresses and
-- reading it from Mailpit at http://localhost:54324.

do $$
declare
  seeded_users constant jsonb := jsonb_build_array(
    jsonb_build_object('email', 'ada@example.test',   'display_name', 'Ada'),
    jsonb_build_object('email', 'blake@example.test', 'display_name', 'Blake'),
    jsonb_build_object('email', 'cleo@example.test',  'display_name', 'Cleo'),
    jsonb_build_object('email', 'dev@example.test',   'display_name', 'Dev Tester')
  );
  seeded_user jsonb;
begin
  for seeded_user in select * from jsonb_array_elements(seeded_users)
  loop
    -- The profile row is created by the on_auth_user_created trigger, which is
    -- deliberately exercised here rather than bypassed.
    insert into auth.users (
      id,
      instance_id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at
    )
    values (
      gen_random_uuid(),
      '00000000-0000-0000-0000-000000000000',
      'authenticated',
      'authenticated',
      seeded_user ->> 'email',
      '',
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      jsonb_build_object('display_name', seeded_user ->> 'display_name'),
      now(),
      now()
    )
    on conflict (id) do nothing;
  end loop;
end;
$$;
