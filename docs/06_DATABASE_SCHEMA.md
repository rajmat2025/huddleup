# Database Schema Blueprint

Implement incrementally through migrations.

## Identity and tenancy

- `profiles`
- `circles`
- `circle_members`
- `circle_invitations`
- `resource_access`

Every Circle-owned table includes `circle_id uuid not null`.

## Calendar

- `events`
- `event_participants`
- `event_reminders`
- `appointment_details`

Core event fields:

- creator,
- event type,
- title/description,
- start/end,
- all-day,
- timezone,
- location,
- visibility,
- recurrence,
- status,
- timestamps.

## Tasks and lists

- `tasks`
- `task_assignees`
- `task_activity`
- `lists`
- `list_items`

## Family Board

- `posts`
- `comments`
- `reactions`
- `polls`
- `poll_options`
- `poll_votes`

## Media

- `albums`
- `media_assets`
- optional later `media_people_tags`

## Knowledge and AI

- `knowledge_cards`
- `knowledge_attachments`
- `knowledge_chunks`
- `ai_usage`

Knowledge chunks include:

- Circle,
- source type and ID,
- content,
- full-text vector,
- embedding,
- model/version,
- visibility,
- content hash,
- indexed timestamp.

## Notifications and governance

- `notifications`
- `notification_preferences`
- `device_push_tokens`
- `audit_log`
- `activity_log`
- `subscriptions`
- `circle_usage`

## Indexing

Index:

- all Circle IDs,
- membership lookup,
- Circle + date/status,
- due/reminder timestamps,
- visibility/creator,
- dedupe keys,
- full-text vectors,
- vector index when dataset size justifies it,
- unique storage paths.
