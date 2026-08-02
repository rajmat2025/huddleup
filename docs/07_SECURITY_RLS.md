# Security and Row Level Security

## Authorization sequence

1. Authenticate.
2. Confirm active Circle membership.
3. Confirm role permits the action.
4. Confirm resource visibility.
5. Confirm resource ACL for selected-member data.
6. For mutations, protect Circle, owner, creator, and audit fields.
7. For media, validate storage path against the authorized resource.

## Recommended SQL helpers

- `is_active_circle_member(circle_id, user_id)`
- `circle_role(circle_id, user_id)`
- `can_read_resource(...)`
- `can_admin_circle(circle_id, user_id)`

Security-definer helpers require:

- fixed `search_path`,
- qualified table names,
- narrow execute grants,
- privilege-escalation tests.

## Threat cases

- spoofed Circle ID,
- self-promotion to owner,
- cross-Circle record enumeration,
- replayed invitation,
- removed member using cached access,
- guessed album/media ID,
- child reading adult-only card,
- unselected member reading selected content,
- notification deep link after access revocation,
- RAG retrieving semantically similar unauthorized data.
