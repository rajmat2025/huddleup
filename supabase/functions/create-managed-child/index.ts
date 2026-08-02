import { z } from 'npm:zod@4.4.3';

import { callRpc, serveAuthed } from '../_shared/handler.ts';

const bodySchema = z.object({
  circleId: z.string().uuid(),
  displayName: z.string().trim().min(1).max(80),
});

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);

  const memberId = await callRpc<string>(context, 'create_managed_child', {
    p_circle_id: input.circleId,
    p_actor_user_id: context.userId,
    p_display_name: input.displayName,
    p_request_id: context.requestId,
  });

  return { memberId };
});
