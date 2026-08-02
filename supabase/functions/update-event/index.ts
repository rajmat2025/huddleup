import { z } from 'npm:zod@4.4.3';

import { callRpc, serveAuthed } from '../_shared/handler.ts';

const appointmentFieldsSchema = z.object({
  providerName: z.string().trim().max(120).optional(),
  contactPhone: z.string().trim().max(40).optional(),
  contactAddress: z.string().trim().max(500).optional(),
  confirmationNumber: z.string().trim().max(80).optional(),
  preparationNotes: z.string().trim().max(2000).optional(),
  documentsToBring: z.string().trim().max(2000).optional(),
  transportNotes: z.string().trim().max(2000).optional(),
  followUpAt: z.string().datetime({ offset: true }).nullable().optional(),
});

const bodySchema = z
  .object({
    eventId: z.string().uuid(),
    title: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(4000).nullable().optional(),
    startsAt: z.string().datetime({ offset: true }).optional(),
    endsAt: z.string().datetime({ offset: true }).optional(),
    allDay: z.boolean().optional(),
    timezone: z.string().trim().min(1).max(64).optional(),
    location: z.string().trim().max(500).nullable().optional(),
    visibility: z.enum(['circle', 'adults', 'selected_members', 'creator_only']).optional(),
    visibilityMemberIds: z.array(z.string().uuid()).max(50).optional(),
  })
  .merge(appointmentFieldsSchema);

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);

  await callRpc(context, 'update_event', {
    p_event_id: input.eventId,
    p_actor_user_id: context.userId,
    p_title: input.title ?? null,
    p_description: input.description ?? null,
    p_starts_at: input.startsAt ?? null,
    p_ends_at: input.endsAt ?? null,
    p_all_day: input.allDay ?? null,
    p_timezone: input.timezone ?? null,
    p_location: input.location ?? null,
    p_visibility: input.visibility ?? null,
    p_visibility_member_ids: input.visibilityMemberIds ?? null,
    p_provider_name: input.providerName ?? null,
    p_contact_phone: input.contactPhone ?? null,
    p_contact_address: input.contactAddress ?? null,
    p_confirmation_number: input.confirmationNumber ?? null,
    p_preparation_notes: input.preparationNotes ?? null,
    p_documents_to_bring: input.documentsToBring ?? null,
    p_transport_notes: input.transportNotes ?? null,
    p_follow_up_at: input.followUpAt ?? null,
    p_request_id: context.requestId,
  });

  return { updated: true };
});
