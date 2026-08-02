import { z } from 'npm:zod@4.4.3';

import { callRpc, serveAuthed } from '../_shared/handler.ts';

const bodySchema = z.object({
  listId: z.string().uuid(),
  active: z.boolean(),
});

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);

  await callRpc<null>(context, 'set_shopping_now', {
    p_list_id: input.listId,
    p_actor_user_id: context.userId,
    p_active: input.active,
    p_request_id: context.requestId,
  });

  return { active: input.active };
});
