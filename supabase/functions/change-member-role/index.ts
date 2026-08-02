import { z } from 'npm:zod@4.4.3';

import { callRpc, serveAuthed } from '../_shared/handler.ts';

const bodySchema = z.object({
  memberId: z.string().uuid(),
  role: z.enum(['admin', 'adult', 'teen', 'guest']),
});

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);

  await callRpc<null>(context, 'change_member_role', {
    p_member_id: input.memberId,
    p_new_role: input.role,
    p_actor_user_id: context.userId,
    p_request_id: context.requestId,
  });

  return { memberId: input.memberId, role: input.role };
});
