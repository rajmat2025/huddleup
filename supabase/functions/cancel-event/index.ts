import { z } from 'npm:zod@4.4.3';

import { callRpc, serveAuthed } from '../_shared/handler.ts';

const bodySchema = z.object({
  eventId: z.string().uuid(),
});

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);

  await callRpc(context, 'cancel_event', {
    p_event_id: input.eventId,
    p_actor_user_id: context.userId,
    p_request_id: context.requestId,
  });

  return { cancelled: true };
});
