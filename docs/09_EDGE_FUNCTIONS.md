# Edge Function Contracts

Use RLS-protected direct CRUD for ordinary operations. Use Edge Functions for
privileged or multi-step workflows.

## Initial functions

- `create-circle`
- `create-invitation`
- `accept-invitation`
- `change-member-role`
- `remove-circle-member`
- `create-event`
- `update-event`
- `cancel-event`
- `respond-to-event`
- `create-task`
- `complete-task`
- `create-list`
- `create-list-item`
- `toggle-list-item`
- `set-shopping-now`
- `prepare-media-upload`
- `finalize-media-upload`
- `send-notification`
- `generate-digest`
- `index-knowledge`
- `ask-huddleup`
- `export-circle`
- `request-circle-deletion`
- `request-account-deletion`
- `billing-webhook`

## Contract rules

- Zod-validate requests and model output.
- Return stable typed error codes.
- Add request IDs.
- Do not return raw provider/database errors.
- Add idempotency to retryable workflows.
- Rate-limit sensitive functions.
- Log safe metadata only.
