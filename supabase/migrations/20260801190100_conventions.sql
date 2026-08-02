-- Shared conventions applied by every later table.

-- ---------------------------------------------------------------------------
-- updated_at maintenance
--
-- Set by the database rather than trusted from the client. A client that could
-- choose its own updated_at could hide a modification from sync and audit.
-- ---------------------------------------------------------------------------

create or replace function internal.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  -- clock_timestamp() rather than now(): now() returns transaction start time,
  -- so two updates inside one transaction would record an identical updated_at
  -- and change-tracking could miss the second one.
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

comment on function internal.set_updated_at() is
  'BEFORE UPDATE trigger. Forces updated_at to server time, ignoring any client-supplied value.';

-- ---------------------------------------------------------------------------
-- Immutable column protection
--
-- Guards identity and provenance columns that must never change after insert:
-- primary keys, circle_id, created_at, and creator references. Reassigning
-- circle_id would move a record across tenancy boundaries.
-- ---------------------------------------------------------------------------

create or replace function internal.reject_immutable_column_change()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  column_name text;
  old_value text;
  new_value text;
begin
  foreach column_name in array tg_argv
  loop
    execute format('select ($1).%I::text', column_name) into old_value using old;
    execute format('select ($1).%I::text', column_name) into new_value using new;

    if old_value is distinct from new_value then
      raise exception 'Column %.% is immutable', tg_table_name, column_name
        using errcode = 'restrict_violation';
    end if;
  end loop;

  return new;
end;
$$;

comment on function internal.reject_immutable_column_change() is
  'BEFORE UPDATE trigger. Pass column names as trigger arguments; any change raises restrict_violation.';
