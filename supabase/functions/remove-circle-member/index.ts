import { z } from 'npm:zod@4.4.3';

import { callRpc, serveAuthed } from '../_shared/handler.ts';

const bodySchema = z.object({
  memberId: z.string().uuid(),
});

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);

  await callRpc<null>(context, 'remove_circle_member', {
    p_member_id: input.memberId,
    p_actor_user_id: context.userId,
    p_request_id: context.requestId,
  });

  return { memberId: input.memberId };
});
