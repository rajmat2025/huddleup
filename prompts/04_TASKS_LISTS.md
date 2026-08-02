# Phase 04 — Tasks, Chores, and Lists

## Read

- `docs/11_TASKS_LISTS.md`
- `docs/16_OFFLINE_SYNC.md`

## Objective

Implement unified tasks/chores and lists/shopping with realtime collaboration
and bounded offline mutation support.

## Implement

- tasks and assignees
- recurrence/rotation
- task history
- lists and list items
- RLS and indexes
- task/chore UI
- list browser
- shopping-now mode
- optimistic updates with rollback
- offline queue for simple item/task mutations

## Tests

- hidden task denial
- rotation history preservation
- idempotent completion
- concurrent list changes
- offline replay reauthorization
- cross-Circle realtime isolation
