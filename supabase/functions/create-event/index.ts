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
  followUpAt: z.string().datetime({ offset: true }).optional(),
});

const bodySchema = z
  .object({
    circleId: z.string().uuid(),
    eventType: z.enum(['event', 'appointment']).default('event'),
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(4000).optional(),
    startsAt: z.string().datetime({ offset: true }),
    endsAt: z.string().datetime({ offset: true }),
    allDay: z.boolean().optional(),
    timezone: z.string().trim().min(1).max(64),
    location: z.string().trim().max(500).optional(),
    visibility: z.enum(['circle', 'adults', 'selected_members', 'creator_only']).default('circle'),
    participantMemberIds: z.array(z.string().uuid()).max(50).optional(),
    visibilityMemberIds: z.array(z.string().uuid()).max(50).optional(),
    reminderOffsetsMinutes: z.array(z.number().int().min(0).max(10080)).max(10).optional(),
  })
  .merge(appointmentFieldsSchema);

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);

  const eventId = await callRpc<string>(context, 'create_event', {
    p_circle_id: input.circleId,
    p_actor_user_id: context.userId,
    p_event_type: input.eventType,
    p_title: input.title,
    p_description: input.description ?? null,
    p_starts_at: input.startsAt,
    p_ends_at: input.endsAt,
    p_all_day: input.allDay ?? false,
    p_timezone: input.timezone,
    p_location: input.location ?? null,
    p_visibility: input.visibility,
    p_participant_member_ids: input.participantMemberIds ?? [],
    p_visibility_member_ids: input.visibilityMemberIds ?? [],
    p_reminder_offsets_minutes: input.reminderOffsetsMinutes ?? [],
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

  return { eventId };
});
