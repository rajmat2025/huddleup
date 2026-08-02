-- Privileged task and list operations.
--
-- Additional stable SQLSTATEs:
--   HU016  task not found
--   HU017  list not found
--   HU018  list item not found
--   HU019  optimistic version conflict
--   HU020  task is in a terminal state
--   HU022  assignee outside Circle

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------

create or replace function internal.can_manage_task(
  p_task_id uuid,
  p_actor_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.tasks t
    where t.id = p_task_id
      and internal.is_active_circle_member(t.circle_id, p_actor_user_id)
      and (
        t.created_by = p_actor_user_id
        or internal.can_admin_circle(t.circle_id, p_actor_user_id)
      )
  );
$$;

create or replace function internal.can_manage_list(
  p_list_id uuid,
  p_actor_user_id uuid
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.lists l
    where l.id = p_list_id
      and internal.is_active_circle_member(l.circle_id, p_actor_user_id)
      and (
        l.created_by = p_actor_user_id
        or internal.can_admin_circle(l.circle_id, p_actor_user_id)
      )
  );
$$;

create or replace function internal.sync_task_resource_access(
  p_task_id uuid,
  p_circle_id uuid,
  p_visibility public.content_visibility,
  p_member_ids uuid[],
  p_granted_by uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member_id uuid;
begin
  delete from public.resource_access
  where resource_type = 'task'
    and resource_id = p_task_id;

  if p_visibility <> 'selected_members' then
    return;
  end if;

  if p_member_ids is null or array_length(p_member_ids, 1) is null then
    raise exception 'Selected-member visibility requires at least one grant'
      using errcode = 'HU015';
  end if;

  foreach v_member_id in array p_member_ids
  loop
    if not internal.member_belongs_to_circle(v_member_id, p_circle_id) then
      raise exception 'A visibility grant targets a member outside this Circle'
        using errcode = 'HU015';
    end if;

    insert into public.resource_access (
      circle_id, resource_type, resource_id, member_id, granted_by
    )
    values (
      p_circle_id, 'task', p_task_id, v_member_id, p_granted_by
    );
  end loop;
end;
$$;

create or replace function internal.sync_list_resource_access(
  p_list_id uuid,
  p_circle_id uuid,
  p_visibility public.content_visibility,
  p_member_ids uuid[],
  p_granted_by uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_member_id uuid;
begin
  delete from public.resource_access
  where resource_type = 'list'
    and resource_id = p_list_id;

  if p_visibility <> 'selected_members' then
    return;
  end if;

  if p_member_ids is null or array_length(p_member_ids, 1) is null then
    raise exception 'Selected-member visibility requires at least one grant'
      using errcode = 'HU015';
  end if;

  foreach v_member_id in array p_member_ids
  loop
    if not internal.member_belongs_to_circle(v_member_id, p_circle_id) then
      raise exception 'A visibility grant targets a member outside this Circle'
        using errcode = 'HU015';
    end if;

    insert into public.resource_access (
      circle_id, resource_type, resource_id, member_id, granted_by
    )
    values (
      p_circle_id, 'list', p_list_id, v_member_id, p_granted_by
    );
  end loop;
end;
$$;

-- ---------------------------------------------------------------------------
-- create_task
-- ---------------------------------------------------------------------------

create or replace function internal.create_task(
  p_circle_id uuid,
  p_actor_user_id uuid,
  p_title text,
  p_description text default null,
  p_due_at timestamptz default null,
  p_priority public.task_priority default 'normal',
  p_visibility public.content_visibility default 'circle',
  p_assignee_member_ids uuid[] default '{}',
  p_visibility_member_ids uuid[] default '{}',
  p_recurrence_rule text default null,
  p_rotation_member_ids uuid[] default '{}',
  p_request_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task_id uuid;
  v_member_id uuid;
begin
  if not internal.is_active_circle_member(p_circle_id, p_actor_user_id) then
    raise exception 'You must be an active member of this Circle'
      using errcode = 'HU001';
  end if;

  insert into public.tasks (
    circle_id,
    created_by,
    title,
    description,
    due_at,
    priority,
    visibility,
    recurrence_rule,
    rotation_member_ids
  )
  values (
    p_circle_id,
    p_actor_user_id,
    btrim(p_title),
    nullif(btrim(p_description), ''),
    p_due_at,
    coalesce(p_priority, 'normal'),
    p_visibility,
    nullif(btrim(p_recurrence_rule), ''),
    coalesce(p_rotation_member_ids, '{}')
  )
  returning id into v_task_id;

  perform internal.sync_task_resource_access(
    v_task_id,
    p_circle_id,
    p_visibility,
    p_visibility_member_ids,
    p_actor_user_id
  );

  if p_assignee_member_ids is not null then
    foreach v_member_id in array p_assignee_member_ids
    loop
      if not internal.member_belongs_to_circle(v_member_id, p_circle_id) then
        raise exception 'An assignee is not an active member of this Circle'
          using errcode = 'HU022';
      end if;

      insert into public.task_assignees (circle_id, task_id, member_id, assigned_by)
      values (p_circle_id, v_task_id, v_member_id, p_actor_user_id)
      on conflict (task_id, member_id) do nothing;
    end loop;
  end if;

  if coalesce(array_length(p_rotation_member_ids, 1), 0) > 0 then
    v_member_id := p_rotation_member_ids[1];
    if internal.member_belongs_to_circle(v_member_id, p_circle_id) then
      insert into public.task_assignees (circle_id, task_id, member_id, assigned_by)
      values (p_circle_id, v_task_id, v_member_id, p_actor_user_id)
      on conflict (task_id, member_id) do nothing;
    end if;
  end if;

  insert into public.task_activity (circle_id, task_id, actor_user_id, action)
  values (p_circle_id, v_task_id, p_actor_user_id, 'task.created');

  perform internal.write_audit_log(
    p_action => 'task.created',
    p_resource_type => 'task',
    p_resource_id => v_task_id,
    p_circle_id => p_circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id
  );

  return v_task_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- complete_task (idempotent; supports chore rotation)
-- ---------------------------------------------------------------------------

create or replace function internal.complete_task(
  p_task_id uuid,
  p_actor_user_id uuid,
  p_request_id uuid default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_task public.tasks%rowtype;
  v_rotation_length integer;
  v_next_index integer;
  v_next_member uuid;
begin
  select * into v_task
  from public.tasks t
  where t.id = p_task_id
  for update;

  if not found then
    raise exception 'Task not found' using errcode = 'HU016';
  end if;

  if not internal.is_active_circle_member(v_task.circle_id, p_actor_user_id) then
    raise exception 'You must be an active member of this Circle'
      using errcode = 'HU001';
  end if;

  if not internal.can_read_resource(
    v_task.circle_id,
    'task'::public.access_resource_type,
    v_task.id,
    v_task.visibility,
    v_task.created_by,
    p_actor_user_id
  ) then
    raise exception 'You do not have permission to complete this task'
      using errcode = 'HU001';
  end if;

  if v_task.status in ('completed', 'skipped', 'cancelled') then
    return false;
  end if;

  update public.tasks
  set
    status = 'completed',
    completed_at = now(),
    completed_by = p_actor_user_id,
    version = version + 1
  where id = p_task_id;

  insert into public.task_activity (
    circle_id,
    task_id,
    actor_user_id,
    action,
    metadata
  )
  values (
    v_task.circle_id,
    p_task_id,
    p_actor_user_id,
    'task.completed',
    jsonb_build_object('rotation_index', v_task.rotation_index)
  );

  v_rotation_length := coalesce(array_length(v_task.rotation_member_ids, 1), 0);

  if v_rotation_length > 0 and v_task.recurrence_rule is not null then
    v_next_index := (v_task.rotation_index + 1) % v_rotation_length;
    v_next_member := v_task.rotation_member_ids[v_next_index + 1];

    update public.tasks
    set
      status = 'open',
      completed_at = null,
      completed_by = null,
      rotation_index = v_next_index,
      version = version + 1
    where id = p_task_id;

    delete from public.task_assignees where task_id = p_task_id;

    if v_next_member is not null
      and internal.member_belongs_to_circle(v_next_member, v_task.circle_id) then
      insert into public.task_assignees (circle_id, task_id, member_id, assigned_by)
      values (v_task.circle_id, p_task_id, v_next_member, p_actor_user_id);
    end if;

    insert into public.task_activity (
      circle_id,
      task_id,
      actor_user_id,
      action,
      metadata
    )
    values (
      v_task.circle_id,
      p_task_id,
      p_actor_user_id,
      'task.rotated',
      jsonb_build_object(
        'from_index', v_task.rotation_index,
        'to_index', v_next_index,
        'next_member_id', v_next_member
      )
    );
  end if;

  perform internal.write_audit_log(
    p_action => 'task.completed',
    p_resource_type => 'task',
    p_resource_id => p_task_id,
    p_circle_id => v_task.circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id
  );

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- create_list
-- ---------------------------------------------------------------------------

create or replace function internal.create_list(
  p_circle_id uuid,
  p_actor_user_id uuid,
  p_name text,
  p_list_type public.list_type default 'shopping',
  p_visibility public.content_visibility default 'circle',
  p_visibility_member_ids uuid[] default '{}',
  p_pinned boolean default false,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_list_id uuid;
begin
  if not internal.is_active_circle_member(p_circle_id, p_actor_user_id) then
    raise exception 'You must be an active member of this Circle'
      using errcode = 'HU001';
  end if;

  insert into public.lists (
    circle_id,
    created_by,
    name,
    list_type,
    visibility,
    pinned
  )
  values (
    p_circle_id,
    p_actor_user_id,
    btrim(p_name),
    coalesce(p_list_type, 'shopping'),
    p_visibility,
    coalesce(p_pinned, false)
  )
  returning id into v_list_id;

  perform internal.sync_list_resource_access(
    v_list_id,
    p_circle_id,
    p_visibility,
    p_visibility_member_ids,
    p_actor_user_id
  );

  perform internal.write_audit_log(
    p_action => 'list.created',
    p_resource_type => 'list',
    p_resource_id => v_list_id,
    p_circle_id => p_circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id
  );

  return v_list_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- create_list_item
-- ---------------------------------------------------------------------------

create or replace function internal.create_list_item(
  p_list_id uuid,
  p_actor_user_id uuid,
  p_title text,
  p_quantity numeric default null,
  p_unit text default null,
  p_category text default null,
  p_note text default null,
  p_priority public.task_priority default null,
  p_assignee_member_id uuid default null,
  p_request_id uuid default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_list public.lists%rowtype;
  v_item_id uuid;
  v_sort integer;
begin
  select * into v_list
  from public.lists l
  where l.id = p_list_id;

  if not found then
    raise exception 'List not found' using errcode = 'HU017';
  end if;

  if not internal.is_active_circle_member(v_list.circle_id, p_actor_user_id) then
    raise exception 'You must be an active member of this Circle'
      using errcode = 'HU001';
  end if;

  if p_assignee_member_id is not null
    and not internal.member_belongs_to_circle(p_assignee_member_id, v_list.circle_id) then
    raise exception 'An assignee is not an active member of this Circle'
      using errcode = 'HU022';
  end if;

  select coalesce(max(li.sort_order), 0) + 1 into v_sort
  from public.list_items li
  where li.list_id = p_list_id;

  insert into public.list_items (
    circle_id,
    list_id,
    title,
    quantity,
    unit,
    category,
    note,
    priority,
    sort_order,
    assignee_member_id
  )
  values (
    v_list.circle_id,
    p_list_id,
    btrim(p_title),
    p_quantity,
    nullif(btrim(p_unit), ''),
    nullif(btrim(p_category), ''),
    nullif(btrim(p_note), ''),
    p_priority,
    v_sort,
    p_assignee_member_id
  )
  returning id into v_item_id;

  perform internal.write_audit_log(
    p_action => 'list.item_created',
    p_resource_type => 'list_item',
    p_resource_id => v_item_id,
    p_circle_id => v_list.circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id
  );

  return v_item_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- toggle_list_item (idempotent complete / uncomplete)
-- ---------------------------------------------------------------------------

create or replace function internal.toggle_list_item(
  p_item_id uuid,
  p_actor_user_id uuid,
  p_completed boolean,
  p_expected_version integer default null,
  p_request_id uuid default null
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item public.list_items%rowtype;
  v_list public.lists%rowtype;
begin
  select * into v_item
  from public.list_items li
  where li.id = p_item_id
  for update;

  if not found then
    raise exception 'List item not found' using errcode = 'HU018';
  end if;

  select * into v_list from public.lists l where l.id = v_item.list_id;

  if not internal.is_active_circle_member(v_list.circle_id, p_actor_user_id) then
    raise exception 'You must be an active member of this Circle'
      using errcode = 'HU001';
  end if;

  if p_expected_version is not null and v_item.version <> p_expected_version then
    raise exception 'This item changed on the server. Refresh and try again.'
      using errcode = 'HU019';
  end if;

  if p_completed and v_item.completed_at is not null then
    return false;
  end if;

  if not p_completed and v_item.completed_at is null then
    return false;
  end if;

  update public.list_items
  set
    completed_at = case when p_completed then now() else null end,
    completed_by = case when p_completed then p_actor_user_id else null end,
    version = version + 1
  where id = p_item_id;

  perform internal.write_audit_log(
    p_action => case when p_completed then 'list.item_completed' else 'list.item_reopened' end,
    p_resource_type => 'list_item',
    p_resource_id => p_item_id,
    p_circle_id => v_list.circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id
  );

  return true;
end;
$$;

-- ---------------------------------------------------------------------------
-- set_shopping_now
-- ---------------------------------------------------------------------------

create or replace function internal.set_shopping_now(
  p_list_id uuid,
  p_actor_user_id uuid,
  p_active boolean,
  p_request_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_list public.lists%rowtype;
begin
  select * into v_list
  from public.lists l
  where l.id = p_list_id
  for update;

  if not found then
    raise exception 'List not found' using errcode = 'HU017';
  end if;

  if not internal.is_active_circle_member(v_list.circle_id, p_actor_user_id) then
    raise exception 'You must be an active member of this Circle'
      using errcode = 'HU001';
  end if;

  if p_active then
    update public.lists
    set
      shopping_now_active = false,
      shopping_now_started_at = null,
      shopping_now_started_by = null
    where circle_id = v_list.circle_id
      and shopping_now_active = true
      and id <> p_list_id;

    update public.lists
    set
      shopping_now_active = true,
      shopping_now_started_at = now(),
      shopping_now_started_by = p_actor_user_id
    where id = p_list_id;
  else
    update public.lists
    set
      shopping_now_active = false,
      shopping_now_started_at = null,
      shopping_now_started_by = null
    where id = p_list_id;
  end if;

  perform internal.write_audit_log(
    p_action => case when p_active then 'list.shopping_now_started' else 'list.shopping_now_stopped' end,
    p_resource_type => 'list',
    p_resource_id => p_list_id,
    p_circle_id => v_list.circle_id,
    p_actor_user_id => p_actor_user_id,
    p_request_id => p_request_id
  );
end;
$$;

grant execute on function internal.can_manage_task(uuid, uuid) to authenticated;
grant execute on function internal.can_manage_list(uuid, uuid) to authenticated;
grant execute on function internal.create_task(uuid, uuid, text, text, timestamptz, public.task_priority, public.content_visibility, uuid[], uuid[], text, uuid[], uuid) to service_role;
grant execute on function internal.complete_task(uuid, uuid, uuid) to service_role;
grant execute on function internal.create_list(uuid, uuid, text, public.list_type, public.content_visibility, uuid[], boolean, uuid) to service_role;
grant execute on function internal.create_list_item(uuid, uuid, text, numeric, text, text, text, public.task_priority, uuid, uuid) to service_role;
grant execute on function internal.toggle_list_item(uuid, uuid, boolean, integer, uuid) to service_role;
grant execute on function internal.set_shopping_now(uuid, uuid, boolean, uuid) to service_role;
