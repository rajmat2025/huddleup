import { z } from 'npm:zod@4.4.3';

import { callRpc, serveAuthed } from '../_shared/handler.ts';

const bodySchema = z.object({
  circleId: z.string().uuid(),
  title: z.string().trim().min(1).max(120),
  description: z.string().trim().max(4000).optional(),
  dueAt: z.string().datetime({ offset: true }).optional(),
  priority: z.enum(['low', 'normal', 'high']).default('normal'),
  visibility: z.enum(['circle', 'adults', 'selected_members', 'creator_only']).default('circle'),
  assigneeMemberIds: z.array(z.string().uuid()).max(50).optional(),
  visibilityMemberIds: z.array(z.string().uuid()).max(50).optional(),
  recurrenceRule: z.string().trim().max(512).optional(),
  rotationMemberIds: z.array(z.string().uuid()).max(50).optional(),
});

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);

  const taskId = await callRpc<string>(context, 'create_task', {
    p_circle_id: input.circleId,
    p_actor_user_id: context.userId,
    p_title: input.title,
    p_description: input.description ?? null,
    p_due_at: input.dueAt ?? null,
    p_priority: input.priority,
    p_visibility: input.visibility,
    p_assignee_member_ids: input.assigneeMemberIds ?? [],
    p_visibility_member_ids: input.visibilityMemberIds ?? [],
    p_recurrence_rule: input.recurrenceRule ?? null,
    p_rotation_member_ids: input.rotationMemberIds ?? [],
    p_request_id: context.requestId,
  });

  return { taskId };
});
