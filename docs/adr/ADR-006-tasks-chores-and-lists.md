# ADR-006: Tasks, chores, and shared lists

## Status

Accepted — Phase 04 (`phase/04-tasks-lists`)

## Context

HuddleUp needs Circle-owned tasks/chores and shared lists (shopping, checklists)
with the same visibility model as events, idempotent completion for offline replay,
and a shopping-now highlight on Today.

## Decision

1. **Tables:** `tasks`, `task_assignees`, `task_activity`, `lists`, `list_items`.
   All carry `circle_id`. Chores use `recurrence_rule` and `rotation_member_ids`
   with a simple rotation index; full RRULE engine is deferred.

2. **Reads:** RLS SELECT policies call `internal.can_read_resource` with
   `access_resource_type` of `task` or `list`. Child rows inherit parent access.

3. **Writes:** No client INSERT/UPDATE/DELETE on task/list tables. Edge Functions
   call privileged RPCs: `create_task`, `complete_task`, `create_list`,
   `create_list_item`, `toggle_list_item`, `set_shopping_now`.

4. **Completion:** Task and list-item completion are idempotent. List toggles
   accept an optional `expected_version`; stale versions raise `HU019`.

5. **Shopping now:** At most one list per Circle may be active; starting a new
   session clears the previous one.

6. **Offline MVP:** Mobile queues simple task completion and list-item mutations
   in Expo SQLite; replay drops entries that fail authorization.

7. **Error codes:** Postgres `HU016`–`HU022` map to stable API codes for not
   found, version conflict, terminal task, and invalid assignee.

## Consequences

- Today shows due tasks and the active shopping list alongside events.
- Task rotation preserves append-only `task_activity` history.
- Text edits and recurrence changes remain online-only in this phase.

## Authorization impact

- Teens and guests are excluded from `adults` visibility on tasks and lists.
- Cross-Circle enumeration remains blocked by membership checks inside
  `can_read_resource`.
