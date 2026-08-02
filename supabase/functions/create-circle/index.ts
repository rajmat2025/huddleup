import { z } from 'npm:zod@4.4.3';

import { callRpc, serveAuthed } from '../_shared/handler.ts';

const bodySchema = z.object({
  name: z.string().trim().min(1).max(80),
});

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);

  const circleId = await callRpc<string>(context, 'create_circle', {
    p_name: input.name,
    p_owner_user_id: context.userId,
    p_request_id: context.requestId,
  });

  return { circleId };
});
