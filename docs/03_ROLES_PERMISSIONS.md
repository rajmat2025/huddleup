# Roles and Permissions

## Roles

### Owner

- exactly one active owner,
- subscription management,
- ownership transfer,
- Circle export and deletion,
- all administrative actions.

### Administrator

- invite/remove members,
- manage non-owner roles,
- edit Circle settings,
- moderate shared content.

### Adult member

- create ordinary shared content,
- manage own content,
- complete assignments,
- access adult content.

### Teen/child member

- restricted content creation,
- no member, billing, export, or sensitive-card administration.

### Guest relative/caregiver

- access only explicitly shared content,
- no broad Circle visibility by default.

## Visibility

- `circle`
- `adults`
- `selected_members`
- `creator_only`

Selected-member access uses explicit ACL rows.

## Security rules

- Database policy is authoritative.
- Role and ownership changes use protected server functions.
- Invitation state alone grants no data access.
- Removed/suspended members immediately lose access.
- A member cannot grant access beyond their own authority.
