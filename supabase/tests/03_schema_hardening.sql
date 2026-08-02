begin;

create extension if not exists pgtap;
\ir helpers/fixtures.psql

select plan(8);

-- ---------------------------------------------------------------------------
-- Row Level Security must be on for every table in the Data API schema.
--
-- This is the check that catches the most dangerous kind of mistake: a table
-- added in a later phase with policies forgotten. It is written as a whole-schema
-- assertion so it starts failing the moment such a table appears.
-- ---------------------------------------------------------------------------

select is(
  (
    select coalesce(string_agg(c.relname, ', ' order by c.relname), '')
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and not c.relrowsecurity
  ),
  '',
  'every table in the public schema has row level security enabled'
);

select is(
  (
    select coalesce(string_agg(c.relname, ', ' order by c.relname), '')
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relkind = 'r'
      and c.relrowsecurity
      and not c.relforcerowsecurity
  ),
  '',
  'row level security is forced, so it applies to table owners too'
);

-- ---------------------------------------------------------------------------
-- Security-definer functions need a pinned search_path, otherwise a caller can
-- prepend a schema of their own and have the elevated function execute their
-- code instead of ours.
-- ---------------------------------------------------------------------------

select is(
  (
    select coalesce(string_agg(p.proname, ', ' order by p.proname), '')
    from pg_proc p
    join pg_namespace n on n.oid = p.pronamespace
    where n.nspname in ('public', 'internal')
      and p.prosecdef
      and (p.proconfig is null or not exists (
        select 1 from unnest(p.proconfig) as config
        where config like 'search\_path=%'
      ))
  ),
  '',
  'every security-definer function pins its search_path'
);

-- ---------------------------------------------------------------------------
-- The private schema must not be reachable through the Data API, and its
-- functions must not be executable by clients unless explicitly granted.
-- ---------------------------------------------------------------------------

select ok(
  has_schema_privilege('authenticated', 'internal', 'USAGE'),
  'authenticated has USAGE on internal so RLS policies can call helpers'
);

select ok(
  not has_function_privilege(
    'authenticated',
    'internal.write_audit_log(text, text, uuid, uuid, uuid, uuid, jsonb)',
    'EXECUTE'
  ),
  'authenticated cannot execute the audit writer'
);

select ok(
  has_function_privilege(
    'service_role',
    'internal.write_audit_log(text, text, uuid, uuid, uuid, uuid, jsonb)',
    'EXECUTE'
  ),
  'service_role can execute the audit writer'
);

-- ---------------------------------------------------------------------------
-- The anonymous role is used before sign-in. It should reach nothing.
-- ---------------------------------------------------------------------------

select ok(
  not has_table_privilege('anon', 'public.profiles', 'SELECT'),
  'the anonymous role cannot read profiles'
);

select ok(
  not has_table_privilege('anon', 'public.audit_log', 'SELECT'),
  'the anonymous role cannot read the audit trail'
);

select * from finish();

rollback;
