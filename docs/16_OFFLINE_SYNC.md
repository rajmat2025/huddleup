# Offline and Synchronization

## MVP target

- previously loaded content remains readable,
- simple shopping and task mutations can queue,
- pending changes are visible,
- synchronization resumes automatically,
- conflicts are surfaced.

PostgreSQL remains authoritative. Local SQLite is a bounded cache and mutation queue.

## Conflict policy

- list completion: idempotent/latest valid mutation,
- task completion: idempotent,
- text edit: version check and manual reconciliation,
- calendar edit: version check,
- membership/permission: online only,
- AI search: online only,
- media: resumable/pending upload.

Clear cached Circle data after sign-out or access revocation.
