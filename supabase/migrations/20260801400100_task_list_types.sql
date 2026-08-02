-- Enumerated types for tasks, chores, and shared lists.

create type public.task_status as enum (
  'open',
  'in_progress',
  'completed',
  'skipped',
  'cancelled'
);

comment on type public.task_status is
  'Task lifecycle. Completed and skipped are terminal for the current occurrence.';

create type public.task_priority as enum (
  'low',
  'normal',
  'high'
);

comment on type public.task_priority is
  'Relative urgency for Today sorting and list item emphasis.';

create type public.list_type as enum (
  'shopping',
  'grocery',
  'packing',
  'school',
  'maintenance',
  'gift',
  'checklist'
);

comment on type public.list_type is
  'One list engine covers shopping, packing, and generic checklists (D-007).';
