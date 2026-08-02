import { z } from 'npm:zod@4.4.3';

import { callRpc, serveAuthed } from '../_shared/handler.ts';

const bodySchema = z.object({
  circleId: z.string().uuid(),
  name: z.string().trim().min(1).max(80),
  listType: z
    .enum(['shopping', 'grocery', 'packing', 'school', 'maintenance', 'gift', 'checklist'])
    .default('shopping'),
  visibility: z.enum(['circle', 'adults', 'selected_members', 'creator_only']).default('circle'),
  visibilityMemberIds: z.array(z.string().uuid()).max(50).optional(),
  pinned: z.boolean().optional(),
});

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);

  const listId = await callRpc<string>(context, 'create_list', {
    p_circle_id: input.circleId,
    p_actor_user_id: context.userId,
    p_name: input.name,
    p_list_type: input.listType,
    p_visibility: input.visibility,
    p_visibility_member_ids: input.visibilityMemberIds ?? [],
    p_pinned: input.pinned ?? false,
    p_request_id: context.requestId,
  });

  return { listId };
});
