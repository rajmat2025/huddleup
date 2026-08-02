# Testing Strategy

## Unit tests

- recurrence
- role transitions
- visibility
- chore rotation
- list ordering
- notification preference resolution
- RAG result merging
- quota calculations
- schemas

## Integration tests

- database constraints
- RLS
- helper functions
- invitations
- revocation
- ACL
- storage policies
- search authorization
- Edge Function auth/idempotency/provider failure

## End-to-end critical flows

1. Create account and Circle.
2. Invite and accept member.
3. Create event and appointment.
4. Assign and complete chore.
5. Collaborate on shopping list.
6. Post announcement and poll.
7. Upload private photo.
8. Create Knowledge Card.
9. Ask HuddleUp and open source.
10. Remove member and verify denial.
11. Request export/deletion.

Security tests are release blockers.
