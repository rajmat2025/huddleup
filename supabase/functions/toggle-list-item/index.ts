import { z } from 'npm:zod@4.4.3';

import { callRpc, serveAuthed } from '../_shared/handler.ts';

const bodySchema = z.object({
  itemId: z.string().uuid(),
  completed: z.boolean(),
  expectedVersion: z.number().int().min(1).optional(),
});

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);

  const updated = await callRpc<boolean>(context, 'toggle_list_item', {
    p_item_id: input.itemId,
    p_actor_user_id: context.userId,
    p_completed: input.completed,
    p_expected_version: input.expectedVersion ?? null,
    p_request_id: context.requestId,
  });

  return { updated };
});
