-- Public wrappers for task and list Edge Functions.

create or replace function public.create_task(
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
language sql
security definer
set search_path = ''
as $$
  select internal.create_task(
    p_circle_id,
    p_actor_user_id,
    p_title,
    p_description,
    p_due_at,
    p_priority,
    p_visibility,
    p_assignee_member_ids,
    p_visibility_member_ids,
    p_recurrence_rule,
    p_rotation_member_ids,
    p_request_id
  );
$$;

create or replace function public.complete_task(
  p_task_id uuid,
  p_actor_user_id uuid,
  p_request_id uuid default null
)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select internal.complete_task(p_task_id, p_actor_user_id, p_request_id);
$$;

create or replace function public.create_list(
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
language sql
security definer
set search_path = ''
as $$
  select internal.create_list(
    p_circle_id,
    p_actor_user_id,
    p_name,
    p_list_type,
    p_visibility,
    p_visibility_member_ids,
    p_pinned,
    p_request_id
  );
$$;

create or replace function public.create_list_item(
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
language sql
security definer
set search_path = ''
as $$
  select internal.create_list_item(
    p_list_id,
    p_actor_user_id,
    p_title,
    p_quantity,
    p_unit,
    p_category,
    p_note,
    p_priority,
    p_assignee_member_id,
    p_request_id
  );
$$;

create or replace function public.toggle_list_item(
  p_item_id uuid,
  p_actor_user_id uuid,
  p_completed boolean,
  p_expected_version integer default null,
  p_request_id uuid default null
)
returns boolean
language sql
security definer
set search_path = ''
as $$
  select internal.toggle_list_item(
    p_item_id,
    p_actor_user_id,
    p_completed,
    p_expected_version,
    p_request_id
  );
$$;

create or replace function public.set_shopping_now(
  p_list_id uuid,
  p_actor_user_id uuid,
  p_active boolean,
  p_request_id uuid default null
)
returns void
language sql
security definer
set search_path = ''
as $$
  select internal.set_shopping_now(p_list_id, p_actor_user_id, p_active, p_request_id);
$$;

revoke all on function public.create_task(uuid, uuid, text, text, timestamptz, public.task_priority, public.content_visibility, uuid[], uuid[], text, uuid[], uuid) from public;
revoke all on function public.complete_task(uuid, uuid, uuid) from public;
revoke all on function public.create_list(uuid, uuid, text, public.list_type, public.content_visibility, uuid[], boolean, uuid) from public;
revoke all on function public.create_list_item(uuid, uuid, text, numeric, text, text, text, public.task_priority, uuid, uuid) from public;
revoke all on function public.toggle_list_item(uuid, uuid, boolean, integer, uuid) from public;
revoke all on function public.set_shopping_now(uuid, uuid, boolean, uuid) from public;

grant execute on function public.create_task(uuid, uuid, text, text, timestamptz, public.task_priority, public.content_visibility, uuid[], uuid[], text, uuid[], uuid) to service_role;
grant execute on function public.complete_task(uuid, uuid, uuid) to service_role;
grant execute on function public.create_list(uuid, uuid, text, public.list_type, public.content_visibility, uuid[], boolean, uuid) to service_role;
grant execute on function public.create_list_item(uuid, uuid, text, numeric, text, text, text, public.task_priority, uuid, uuid) to service_role;
grant execute on function public.toggle_list_item(uuid, uuid, boolean, integer, uuid) to service_role;
grant execute on function public.set_shopping_now(uuid, uuid, boolean, uuid) to service_role;
