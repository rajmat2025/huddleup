-- Row Level Security for tasks and lists.
-- Reads use internal.can_read_resource; writes go through Edge Functions.

-- ---------------------------------------------------------------------------
-- tasks
-- ---------------------------------------------------------------------------

alter table public.tasks enable row level security;
alter table public.tasks force row level security;

revoke all on public.tasks from anon, authenticated;
grant select on public.tasks to authenticated;

create policy tasks_select_for_authorized_members
  on public.tasks
  for select
  to authenticated
  using (
    internal.can_read_resource(
      circle_id,
      'task'::public.access_resource_type,
      id,
      visibility,
      created_by,
      (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- task_assignees
-- ---------------------------------------------------------------------------

alter table public.task_assignees enable row level security;
alter table public.task_assignees force row level security;

revoke all on public.task_assignees from anon, authenticated;
grant select on public.task_assignees to authenticated;

create policy task_assignees_select_for_task_readers
  on public.task_assignees
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.tasks t
      where t.id = task_id
        and internal.can_read_resource(
          t.circle_id,
          'task'::public.access_resource_type,
          t.id,
          t.visibility,
          t.created_by,
          (select auth.uid())
        )
    )
  );

-- ---------------------------------------------------------------------------
-- task_activity
-- ---------------------------------------------------------------------------

alter table public.task_activity enable row level security;
alter table public.task_activity force row level security;

revoke all on public.task_activity from anon, authenticated;
grant select on public.task_activity to authenticated;

create policy task_activity_select_for_task_readers
  on public.task_activity
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.tasks t
      where t.id = task_id
        and internal.can_read_resource(
          t.circle_id,
          'task'::public.access_resource_type,
          t.id,
          t.visibility,
          t.created_by,
          (select auth.uid())
        )
    )
  );

-- ---------------------------------------------------------------------------
-- lists
-- ---------------------------------------------------------------------------

alter table public.lists enable row level security;
alter table public.lists force row level security;

revoke all on public.lists from anon, authenticated;
grant select on public.lists to authenticated;

create policy lists_select_for_authorized_members
  on public.lists
  for select
  to authenticated
  using (
    internal.can_read_resource(
      circle_id,
      'list'::public.access_resource_type,
      id,
      visibility,
      created_by,
      (select auth.uid())
    )
  );

-- ---------------------------------------------------------------------------
-- list_items
-- ---------------------------------------------------------------------------

alter table public.list_items enable row level security;
alter table public.list_items force row level security;

revoke all on public.list_items from anon, authenticated;
grant select on public.list_items to authenticated;

create policy list_items_select_for_list_readers
  on public.list_items
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.lists l
      where l.id = list_id
        and internal.can_read_resource(
          l.circle_id,
          'list'::public.access_resource_type,
          l.id,
          l.visibility,
          l.created_by,
          (select auth.uid())
        )
    )
  );
