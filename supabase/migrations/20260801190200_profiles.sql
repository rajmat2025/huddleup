-- Profiles: the application-visible identity for an authenticated person.
--
-- Email address is deliberately NOT stored here. It already exists on
-- auth.users, and a second copy would be a second place to leak it, a second
-- thing to keep in sync, and a column that circle-mates could eventually read.
-- Anything needing the email reads auth.users from a privileged context.

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null
    constraint profiles_display_name_length
      check (char_length(btrim(display_name)) between 1 and 80),
  avatar_path text
    constraint profiles_avatar_path_length check (char_length(avatar_path) <= 512),
  timezone text not null default 'UTC'
    constraint profiles_timezone_length check (char_length(timezone) between 1 and 64),
  locale text not null default 'en'
    constraint profiles_locale_length check (char_length(locale) between 2 and 16),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Application identity for an authenticated user. One row per auth.users row, created by trigger.';
comment on column public.profiles.avatar_path is
  'Storage object path, not a URL. Avatars live in a private bucket and are served through short-lived signed URLs.';
comment on column public.profiles.timezone is
  'IANA timezone used to render UTC timestamps. Storage remains UTC everywhere.';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function internal.set_updated_at();

create trigger profiles_protect_immutable_columns
  before update on public.profiles
  for each row
  execute function internal.reject_immutable_column_change('id', 'created_at');

-- ---------------------------------------------------------------------------
-- Provisioning
--
-- Creating the profile in a trigger rather than from the client guarantees that
-- every authenticated user has exactly one profile, and that its id matches the
-- auth user. A client-side insert could be skipped, duplicated, or aimed at
-- someone else's id.
-- ---------------------------------------------------------------------------

create or replace function internal.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    -- Never derived from the email address: the local part is often a real name
    -- or employer, and display_name becomes visible to other circle members.
    coalesce(
      nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
      'New member'
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

comment on function internal.handle_new_user() is
  'AFTER INSERT trigger on auth.users. Creates the matching profile row.';

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function internal.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
--
-- Phase 01 grants a user access to their own profile only. Reading a
-- circle-mate's profile requires the membership table, which arrives in
-- Phase 02; that policy is added there rather than left permissive here.
-- ---------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.profiles force row level security;

-- No INSERT policy: provisioning is the trigger's job. No DELETE policy:
-- removing a profile is part of account deletion, a privileged flow.
create policy profiles_select_own
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

create policy profiles_update_own
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

revoke all on public.profiles from anon, authenticated;
grant select, update on public.profiles to authenticated;
