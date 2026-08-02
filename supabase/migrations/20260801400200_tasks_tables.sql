-- Tasks, assignees, and completion history.

create table public.tasks (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete restrict,

  title text not null
    constraint tasks_title_length check (char_length(btrim(title)) between 1 and 120),
  description text
    constraint tasks_description_length check (description is null or char_length(description) <= 4000),

  status public.task_status not null default 'open',
  priority public.task_priority not null default 'normal',
  due_at timestamptz,

  visibility public.content_visibility not null default 'circle',

  -- Chore foundation: full recurrence engine arrives later.
  recurrence_rule text
    constraint tasks_recurrence_rule_length check (recurrence_rule is null or char_length(recurrence_rule) <= 512),

  -- Ordered member IDs for chore rotation. rotation_index points at the current assignee slot.
  rotation_member_ids uuid[] not null default '{}',
  rotation_index integer not null default 0
    constraint tasks_rotation_index_nonnegative check (rotation_index >= 0),

  version integer not null default 1
    constraint tasks_version_positive check (version >= 1),

  completed_at timestamptz,
  completed_by uuid references auth.users (id) on delete set null,
  skipped_at timestamptz,
  skipped_by uuid references auth.users (id) on delete set null,
  cancelled_at timestamptz,
  cancelled_by uuid references auth.users (id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint tasks_terminal_metadata check (
    (status = 'open' and completed_at is null and skipped_at is null and cancelled_at is null)
    or (status = 'in_progress' and completed_at is null and skipped_at is null and cancelled_at is null)
    or (status = 'completed' and completed_at is not null)
    or (status = 'skipped' and skipped_at is not null)
    or (status = 'cancelled' and cancelled_at is not null)
  )
);

comment on table public.tasks is
  'Circle-owned tasks and recurring chores. Chores set recurrence_rule and optional rotation_member_ids.';

create index tasks_circle_due_status_idx
  on public.tasks (circle_id, due_at, status)
  where status in ('open', 'in_progress');

create index tasks_circle_status_idx
  on public.tasks (circle_id, status);

create trigger tasks_set_updated_at
  before update on public.tasks
  for each row
  execute function internal.set_updated_at();

create trigger tasks_protect_immutable_columns
  before update on public.tasks
  for each row
  execute function internal.reject_immutable_column_change(
    'id', 'circle_id', 'created_by', 'created_at'
  );

-- ---------------------------------------------------------------------------
-- Assignees
-- ---------------------------------------------------------------------------

create table public.task_assignees (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  member_id uuid not null,

  assigned_at timestamptz not null default now(),
  assigned_by uuid references auth.users (id) on delete set null,

  constraint task_assignees_member_in_circle
    foreign key (member_id, circle_id)
    references public.circle_members (id, circle_id)
    on delete cascade,

  constraint task_assignees_unique_member unique (task_id, member_id)
);

comment on table public.task_assignees is
  'Who is responsible for a task. Managed children are referenced by member_id.';

create index task_assignees_task_idx on public.task_assignees (task_id);
create index task_assignees_member_idx on public.task_assignees (member_id);

-- ---------------------------------------------------------------------------
-- Activity / completion history
-- ---------------------------------------------------------------------------

create table public.task_activity (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  task_id uuid not null references public.tasks (id) on delete cascade,
  actor_user_id uuid references auth.users (id) on delete set null,

  action text not null
    constraint task_activity_action_format check (action ~ '^task\.[a-z_]+$'),

  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

comment on table public.task_activity is
  'Append-only task history including completions and rotation steps.';

create index task_activity_task_created_idx
  on public.task_activity (task_id, created_at);
