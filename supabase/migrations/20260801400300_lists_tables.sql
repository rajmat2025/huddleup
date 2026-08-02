-- Shared lists and items (shopping, packing, checklists).

create table public.lists (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete restrict,

  name text not null
    constraint lists_name_length check (char_length(btrim(name)) between 1 and 80),
  list_type public.list_type not null default 'shopping',

  visibility public.content_visibility not null default 'circle',
  pinned boolean not null default false,

  shopping_now_active boolean not null default false,
  shopping_now_started_at timestamptz,
  shopping_now_started_by uuid references auth.users (id) on delete set null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint lists_shopping_now_metadata check (
    (shopping_now_active = false and shopping_now_started_at is null and shopping_now_started_by is null)
    or (shopping_now_active = true and shopping_now_started_at is not null)
  )
);

comment on table public.lists is
  'Circle-owned shared lists. Shopping-now mode highlights an active trip on Today.';

create index lists_circle_pinned_idx
  on public.lists (circle_id, pinned desc, updated_at desc);

create trigger lists_set_updated_at
  before update on public.lists
  for each row
  execute function internal.set_updated_at();

create trigger lists_protect_immutable_columns
  before update on public.lists
  for each row
  execute function internal.reject_immutable_column_change(
    'id', 'circle_id', 'created_by', 'created_at'
  );

-- ---------------------------------------------------------------------------
-- Items
-- ---------------------------------------------------------------------------

create table public.list_items (
  id uuid primary key default gen_random_uuid(),
  circle_id uuid not null references public.circles (id) on delete cascade,
  list_id uuid not null references public.lists (id) on delete cascade,

  title text not null
    constraint list_items_title_length check (char_length(btrim(title)) between 1 and 200),
  quantity numeric(10, 2)
    constraint list_items_quantity_positive check (quantity is null or quantity > 0),
  unit text
    constraint list_items_unit_length check (unit is null or char_length(unit) <= 32),
  category text
    constraint list_items_category_length check (category is null or char_length(category) <= 64),
  note text
    constraint list_items_note_length check (note is null or char_length(note) <= 500),

  priority public.task_priority,
  sort_order integer not null default 0,
  assignee_member_id uuid,

  due_at timestamptz,
  completed_at timestamptz,
  completed_by uuid references auth.users (id) on delete set null,

  version integer not null default 1
    constraint list_items_version_positive check (version >= 1),

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint list_items_assignee_in_circle
    foreign key (assignee_member_id, circle_id)
    references public.circle_members (id, circle_id)
    on delete set null
);

comment on table public.list_items is
  'Rows on a shared list. Completion is idempotent for offline replay.';

create index list_items_list_sort_idx
  on public.list_items (list_id, sort_order, created_at);

create index list_items_list_open_idx
  on public.list_items (list_id)
  where completed_at is null;

create trigger list_items_set_updated_at
  before update on public.list_items
  for each row
  execute function internal.set_updated_at();

create trigger list_items_protect_immutable_columns
  before update on public.list_items
  for each row
  execute function internal.reject_immutable_column_change(
    'id', 'circle_id', 'list_id', 'created_at'
  );
