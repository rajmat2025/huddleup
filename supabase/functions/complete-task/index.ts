import { z } from 'npm:zod@4.4.3';

import { callRpc, serveAuthed } from '../_shared/handler.ts';

const bodySchema = z.object({
  taskId: z.string().uuid(),
});

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);

  const completed = await callRpc<boolean>(context, 'complete_task', {
    p_task_id: input.taskId,
    p_actor_user_id: context.userId,
    p_request_id: context.requestId,
  });

  return { completed };
});
