-- Privileged Circle operations.
--
-- These live in the database rather than in Edge Function TypeScript so that
-- the invariants they enforce hold for every caller, present and future. An
-- Edge Function validates its input, applies rate limits, and then calls one of
-- these; it never writes to circle_members or circle_invitations directly.
--
-- Each function raises a stable SQLSTATE in the 'HU' class so the Edge Function
-- layer can map failures to stable error codes without string matching:
--
--   HU001  caller is not an administrator of the Circle
--   HU002  invitation not found
--   HU003  invitation expired
--   HU004  invitation already accepted
--   HU005  invitation revoked
--   HU006  invitation is addressed to a different account
--   HU007  Circle member limit reached
--   HU008  the owner cannot be removed or demoted this way
--   HU009  a member cannot change their own role
--   HU010  the target is not a member of this Circle

-- ---------------------------------------------------------------------------
-- create_circle
-- ---------------------------------------------------------------------------

create or replace function internal.create_circle(
  p_name text,
  p_owner_user_id uuid,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_circle_id uuid;
begin
  insert into public.circles (name, created_by)
  values (btrim(p_name), p_owner_user_id)
  returning id into v_circle_id;

  -- The Circle and its owner are created in one statement pair inside one
  -- transaction, so a Circle with no owner cannot exist even momentarily.
  insert into public.circle_members (circle_id, user_id, role, status)
  values (v_circle_id, p_owner_user_id, 'owner', 'active');

  perform internal.write_audit_log(
    p_action => 'circle.created',
    p_resource_type => 'circle',
    p_resource_id => v_circle_id,
    p_circle_id => v_circle_id,
    p_actor_user_id => p_owner_user_id,
    p_request_id => p_request_id
  );

  return v_circle_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- create_invitation
--
-- The caller supplies the digest, never the token. Generating the token in the
-- Edge Function and hashing it before it reaches the database means the
-- plaintext never appears in a query log or a statement trace.
-- ---------------------------------------------------------------------------

create or replace function internal.create_invitation(
  p_circle_id uuid,
  p_actor_user_id uuid,
  p_role public.circle_role,
  p_token_hash bytea,
  p_expires_at timestamptz,
  p_invited_email text default null,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation_id uuid;
  v_committed_seats integer;
  v_member_limit integer;
begin
  if not internal.can_admin_circle(p_circle_id, p_actor_user_id) then
    raise exception 'Only a Circle administrator may invite members'
      using errcode = 'HU001';
  end if;

  -- Pending invitations count against the limit alongside active members.
  -- Counting only current members would let an administrator issue unlimited
  -- invitations that all become valid at once.
  select c.member_limit into v_member_limit
  from public.circles c
  where c.id = p_circle_id
  for update;

  select
    (
      select count(*)
      from public.circle_members m
      where m.circle_id = p_circle_id and m.status = 'active'
    )
    + (
      select count(*)
      from public.circle_invitations i
      where i.circle_id = p_circle_id
        and i.status = 'pending'
        and i.expires_at > now()
    )
  into v_committed_seats;

  if v_committed_seats >= v_member_limit then
    raise exception 'This Circle has reached its member limit'
      using errcode = 'HU007';
  end if;

  insert into public.circle_invitations (
    circle_id, token_hash, invited_email, role, invited_by, expires_at
  )
  values (
    p_circle_id,
    p_token_hash,
    nullif(btrim(coalesce(p_invited_email, '')), '')::extensions.citext,
    p_role,
    p_actor_user_id,
    p_expires_at
  )
  returning id into v_invitation_id;

  perform internal.write_audit_log(
    p_action => 'invitation.created',
    p_resource_type => 'circle_invitation',
    p_resource_id => v_invitation_id,
    p_circle_id => p_circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id,
    -- The granted role is recorded; the token and the recipient address are not.
    p_metadata => jsonb_build_object('granted_role', p_role)
  );

  return v_invitation_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- accept_invitation
-- ---------------------------------------------------------------------------

create or replace function internal.accept_invitation(
  p_token_hash bytea,
  p_user_id uuid,
  p_user_email text,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_invitation public.circle_invitations;
  v_member_id uuid;
  v_active_members integer;
begin
  -- FOR UPDATE serialises concurrent acceptances of the same token, which is
  -- what makes single-use enforcement real rather than best-effort.
  select * into v_invitation
  from public.circle_invitations
  where token_hash = p_token_hash
  for update;

  if not found then
    raise exception 'Invitation not found' using errcode = 'HU002';
  end if;

  if v_invitation.status = 'revoked' then
    raise exception 'This invitation was revoked' using errcode = 'HU005';
  end if;

  if v_invitation.status = 'accepted' then
    raise exception 'This invitation has already been used' using errcode = 'HU004';
  end if;

  if v_invitation.expires_at <= now() then
    raise exception 'This invitation has expired' using errcode = 'HU003';
  end if;

  if v_invitation.invited_email is not null
     and v_invitation.invited_email is distinct from p_user_email::extensions.citext then
    raise exception 'This invitation is addressed to a different account'
      using errcode = 'HU006';
  end if;

  -- Idempotent: an existing membership is reactivated rather than duplicated,
  -- so a retried request cannot create a second row or fail confusingly.
  select id into v_member_id
  from public.circle_members
  where circle_id = v_invitation.circle_id
    and user_id = p_user_id;

  if v_member_id is null then
    select count(*) into v_active_members
    from public.circle_members m
    where m.circle_id = v_invitation.circle_id and m.status = 'active';

    if v_active_members >= (
      select member_limit from public.circles where id = v_invitation.circle_id
    ) then
      raise exception 'This Circle has reached its member limit' using errcode = 'HU007';
    end if;

    insert into public.circle_members (circle_id, user_id, role, status, invited_by)
    values (
      v_invitation.circle_id,
      p_user_id,
      v_invitation.role,
      'active',
      v_invitation.invited_by
    )
    returning id into v_member_id;
  else
    -- A previously removed member who is re-invited regains access with the
    -- role the new invitation grants, not the role they used to hold.
    update public.circle_members
      set status = 'active',
          role = v_invitation.role
      where id = v_member_id;
  end if;

  update public.circle_invitations
    set status = 'accepted',
        accepted_at = now(),
        accepted_by = p_user_id
    where id = v_invitation.id;

  perform internal.write_audit_log(
    p_action => 'invitation.accepted',
    p_resource_type => 'circle_member',
    p_resource_id => v_member_id,
    p_circle_id => v_invitation.circle_id,
    p_actor_user_id => p_user_id,
    p_request_id => p_request_id,
    p_metadata => jsonb_build_object('granted_role', v_invitation.role)
  );

  return v_member_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- revoke_invitation
-- ---------------------------------------------------------------------------

create or replace function internal.revoke_invitation(
  p_invitation_id uuid,
  p_actor_user_id uuid,
  p_request_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_circle_id uuid;
  v_status public.invitation_status;
begin
  select circle_id, status into v_circle_id, v_status
  from public.circle_invitations
  where id = p_invitation_id
  for update;

  if not found then
    raise exception 'Invitation not found' using errcode = 'HU002';
  end if;

  if not internal.can_admin_circle(v_circle_id, p_actor_user_id) then
    raise exception 'Only a Circle administrator may revoke an invitation'
      using errcode = 'HU001';
  end if;

  if v_status = 'accepted' then
    raise exception 'This invitation has already been used' using errcode = 'HU004';
  end if;

  update public.circle_invitations
    set status = 'revoked',
        revoked_at = now(),
        revoked_by = p_actor_user_id
    where id = p_invitation_id
      and status = 'pending';

  perform internal.write_audit_log(
    p_action => 'invitation.revoked',
    p_resource_type => 'circle_invitation',
    p_resource_id => p_invitation_id,
    p_circle_id => v_circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- change_member_role
-- ---------------------------------------------------------------------------

create or replace function internal.change_member_role(
  p_member_id uuid,
  p_new_role public.circle_role,
  p_actor_user_id uuid,
  p_request_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.circle_members;
begin
  select * into v_member
  from public.circle_members
  where id = p_member_id
  for update;

  if not found then
    raise exception 'That person is not a member of this Circle' using errcode = 'HU010';
  end if;

  if not internal.can_admin_circle(v_member.circle_id, p_actor_user_id) then
    raise exception 'Only a Circle administrator may change roles' using errcode = 'HU001';
  end if;

  -- Blocks the direct route to self-promotion. An administrator who could edit
  -- their own row could make themselves owner; ownership transfer is a separate,
  -- deliberate flow.
  if v_member.user_id = p_actor_user_id then
    raise exception 'A member cannot change their own role' using errcode = 'HU009';
  end if;

  if v_member.role = 'owner' then
    raise exception 'The Circle owner''s role cannot be changed here' using errcode = 'HU008';
  end if;

  if p_new_role = 'owner' then
    raise exception 'Ownership is transferred through a dedicated flow' using errcode = 'HU008';
  end if;

  update public.circle_members
    set role = p_new_role
    where id = p_member_id;

  perform internal.write_audit_log(
    p_action => 'circle.member_role_changed',
    p_resource_type => 'circle_member',
    p_resource_id => p_member_id,
    p_circle_id => v_member.circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id,
    p_metadata => jsonb_build_object('from_role', v_member.role, 'to_role', p_new_role)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- remove_circle_member
--
-- Sets status rather than deleting the row, so authorship of existing content
-- survives and a re-invitation can restore the same membership. Every policy
-- tests status = 'active', so access ends the instant this commits.
-- ---------------------------------------------------------------------------

create or replace function internal.remove_circle_member(
  p_member_id uuid,
  p_actor_user_id uuid,
  p_request_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member public.circle_members;
begin
  select * into v_member
  from public.circle_members
  where id = p_member_id
  for update;

  if not found then
    raise exception 'That person is not a member of this Circle' using errcode = 'HU010';
  end if;

  if not internal.can_admin_circle(v_member.circle_id, p_actor_user_id) then
    raise exception 'Only a Circle administrator may remove members' using errcode = 'HU001';
  end if;

  if v_member.role = 'owner' then
    raise exception 'The Circle owner cannot be removed' using errcode = 'HU008';
  end if;

  update public.circle_members
    set status = 'removed'
    where id = p_member_id;

  -- Outstanding invitations addressed to the removed person are cancelled, so a
  -- link sent before removal cannot be used to walk straight back in.
  update public.circle_invitations i
    set status = 'revoked',
        revoked_at = now(),
        revoked_by = p_actor_user_id
    where i.circle_id = v_member.circle_id
      and i.status = 'pending'
      and i.invited_email is not null
      and i.invited_email = (
        select u.email::extensions.citext from auth.users u where u.id = v_member.user_id
      );

  perform internal.write_audit_log(
    p_action => 'circle.member_removed',
    p_resource_type => 'circle_member',
    p_resource_id => p_member_id,
    p_circle_id => v_member.circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id,
    p_metadata => jsonb_build_object('removed_role', v_member.role)
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants
--
-- service_role only. These functions decide who may see a family's data, and a
-- client that could call them directly would be able to skip the rate limiting
-- and input validation the Edge Function layer applies.
-- ---------------------------------------------------------------------------

revoke all on function internal.create_circle(text, uuid, uuid) from public;
revoke all on function internal.create_invitation(uuid, uuid, public.circle_role, bytea, timestamptz, text, uuid) from public;
revoke all on function internal.accept_invitation(bytea, uuid, text, uuid) from public;
revoke all on function internal.revoke_invitation(uuid, uuid, uuid) from public;
revoke all on function internal.change_member_role(uuid, public.circle_role, uuid, uuid) from public;
revoke all on function internal.remove_circle_member(uuid, uuid, uuid) from public;

grant execute on function internal.create_circle(text, uuid, uuid) to service_role;
grant execute on function internal.create_invitation(uuid, uuid, public.circle_role, bytea, timestamptz, text, uuid) to service_role;
grant execute on function internal.accept_invitation(bytea, uuid, text, uuid) to service_role;
grant execute on function internal.revoke_invitation(uuid, uuid, uuid) to service_role;
grant execute on function internal.change_member_role(uuid, public.circle_role, uuid, uuid) to service_role;
grant execute on function internal.remove_circle_member(uuid, uuid, uuid) to service_role;
