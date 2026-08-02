import { z } from 'npm:zod@4.4.3';

import { callRpc, serveAuthed } from '../_shared/handler.ts';

const bodySchema = z.object({
  listId: z.string().uuid(),
  title: z.string().trim().min(1).max(200),
  quantity: z.number().positive().max(999999).optional(),
  unit: z.string().trim().max(32).optional(),
  category: z.string().trim().max(64).optional(),
  note: z.string().trim().max(500).optional(),
  priority: z.enum(['low', 'normal', 'high']).optional(),
  assigneeMemberId: z.string().uuid().optional(),
});

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);

  const itemId = await callRpc<string>(context, 'create_list_item', {
    p_list_id: input.listId,
    p_actor_user_id: context.userId,
    p_title: input.title,
    p_quantity: input.quantity ?? null,
    p_unit: input.unit ?? null,
    p_category: input.category ?? null,
    p_note: input.note ?? null,
    p_priority: input.priority ?? null,
    p_assignee_member_id: input.assigneeMemberId ?? null,
    p_request_id: context.requestId,
  });

  return { itemId };
});
