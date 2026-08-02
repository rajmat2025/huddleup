-- Thin public wrappers around internal Circle operations.
--
-- PostgREST only exposes the `public` schema. Edge Functions therefore cannot
-- call `internal.*` through the Data API even with the secret key. These
-- wrappers exist solely so the privileged path can invoke the real logic via
-- RPC; they add no authorization of their own, and EXECUTE is granted only to
-- service_role.

create or replace function public.create_circle(
  p_name text,
  p_owner_user_id uuid,
  p_request_id uuid default null
)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select internal.create_circle(p_name, p_owner_user_id, p_request_id);
$$;

create or replace function public.create_invitation(
  p_circle_id uuid,
  p_actor_user_id uuid,
  p_role public.circle_role,
  p_token_hash bytea,
  p_expires_at timestamptz,
  p_invited_email text default null,
  p_request_id uuid default null
)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select internal.create_invitation(
    p_circle_id,
    p_actor_user_id,
    p_role,
    p_token_hash,
    p_expires_at,
    p_invited_email,
    p_request_id
  );
$$;

create or replace function public.accept_invitation(
  p_token_hash bytea,
  p_user_id uuid,
  p_user_email text,
  p_request_id uuid default null
)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select internal.accept_invitation(p_token_hash, p_user_id, p_user_email, p_request_id);
$$;

create or replace function public.revoke_invitation(
  p_invitation_id uuid,
  p_actor_user_id uuid,
  p_request_id uuid default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  select internal.revoke_invitation(p_invitation_id, p_actor_user_id, p_request_id);
$$;

create or replace function public.change_member_role(
  p_member_id uuid,
  p_new_role public.circle_role,
  p_actor_user_id uuid,
  p_request_id uuid default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  select internal.change_member_role(p_member_id, p_new_role, p_actor_user_id, p_request_id);
$$;

create or replace function public.remove_circle_member(
  p_member_id uuid,
  p_actor_user_id uuid,
  p_request_id uuid default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  select internal.remove_circle_member(p_member_id, p_actor_user_id, p_request_id);
$$;

-- Managed child profiles have no login. Creating one is an admin action that
-- must stay on the privileged path for the same reason membership writes do.
create or replace function internal.create_managed_child(
  p_circle_id uuid,
  p_actor_user_id uuid,
  p_display_name text,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member_id uuid;
  v_active_members integer;
  v_member_limit integer;
begin
  if not internal.can_admin_circle(p_circle_id, p_actor_user_id) then
    raise exception 'Only a Circle administrator may create a managed child profile'
      using errcode = 'HU001';
  end if;

  select c.member_limit into v_member_limit
  from public.circles c
  where c.id = p_circle_id
  for update;

  select count(*) into v_active_members
  from public.circle_members m
  where m.circle_id = p_circle_id and m.status = 'active';

  if v_active_members >= v_member_limit then
    raise exception 'This Circle has reached its member limit' using errcode = 'HU007';
  end if;

  insert into public.circle_members (
    circle_id, user_id, managed_display_name, role, status, invited_by
  )
  values (
    p_circle_id,
    null,
    btrim(p_display_name),
    'child',
    'active',
    p_actor_user_id
  )
  returning id into v_member_id;

  perform internal.write_audit_log(
    p_action => 'circle.managed_child_created',
    p_resource_type => 'circle_member',
    p_resource_id => v_member_id,
    p_circle_id => p_circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id
  );

  return v_member_id;
end;
$$;

create or replace function public.create_managed_child(
  p_circle_id uuid,
  p_actor_user_id uuid,
  p_display_name text,
  p_request_id uuid default null
)
returns uuid
language sql
security definer
set search_path = ''
as $$
  select internal.create_managed_child(
    p_circle_id,
    p_actor_user_id,
    p_display_name,
    p_request_id
  );
$$;

revoke all on function public.create_circle(text, uuid, uuid) from public;
revoke all on function public.create_invitation(uuid, uuid, public.circle_role, bytea, timestamptz, text, uuid) from public;
revoke all on function public.accept_invitation(bytea, uuid, text, uuid) from public;
revoke all on function public.revoke_invitation(uuid, uuid, uuid) from public;
revoke all on function public.change_member_role(uuid, public.circle_role, uuid, uuid) from public;
revoke all on function public.remove_circle_member(uuid, uuid, uuid) from public;
revoke all on function public.create_managed_child(uuid, uuid, text, uuid) from public;
revoke all on function internal.create_managed_child(uuid, uuid, text, uuid) from public;

grant execute on function public.create_circle(text, uuid, uuid) to service_role;
grant execute on function public.create_invitation(uuid, uuid, public.circle_role, bytea, timestamptz, text, uuid) to service_role;
grant execute on function public.accept_invitation(bytea, uuid, text, uuid) to service_role;
grant execute on function public.revoke_invitation(uuid, uuid, uuid) to service_role;
grant execute on function public.change_member_role(uuid, public.circle_role, uuid, uuid) to service_role;
grant execute on function public.remove_circle_member(uuid, uuid, uuid) to service_role;
grant execute on function public.create_managed_child(uuid, uuid, text, uuid) to service_role;
grant execute on function internal.create_managed_child(uuid, uuid, text, uuid) to service_role;
