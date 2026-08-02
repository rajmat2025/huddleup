import { z } from 'zod';

import { isoDateTimeSchema, uuidSchema } from './primitives';

export const eventTypeSchema = z.enum(['event', 'appointment']);
export const eventVisibilitySchema = z.enum([
  'circle',
  'adults',
  'selected_members',
  'creator_only',
]);
export const rsvpStatusSchema = z.enum(['pending', 'accepted', 'declined', 'tentative']);

const appointmentFieldsSchema = z.object({
  providerName: z.string().trim().max(120).optional(),
  contactPhone: z.string().trim().max(40).optional(),
  contactAddress: z.string().trim().max(500).optional(),
  confirmationNumber: z.string().trim().max(80).optional(),
  preparationNotes: z.string().trim().max(2000).optional(),
  documentsToBring: z.string().trim().max(2000).optional(),
  transportNotes: z.string().trim().max(2000).optional(),
  followUpAt: isoDateTimeSchema.optional(),
});

export const createEventRequestSchema = z
  .object({
    circleId: uuidSchema,
    eventType: eventTypeSchema.default('event'),
    title: z.string().trim().min(1).max(120),
    description: z.string().trim().max(4000).optional(),
    startsAt: isoDateTimeSchema,
    endsAt: isoDateTimeSchema,
    allDay: z.boolean().optional(),
    timezone: z.string().trim().min(1).max(64),
    location: z.string().trim().max(500).optional(),
    visibility: eventVisibilitySchema.default('circle'),
    participantMemberIds: z.array(uuidSchema).max(50).optional(),
    visibilityMemberIds: z.array(uuidSchema).max(50).optional(),
    reminderOffsetsMinutes: z.array(z.number().int().min(0).max(10080)).max(10).optional(),
  })
  .extend(appointmentFieldsSchema.shape);

export const updateEventRequestSchema = z
  .object({
    eventId: uuidSchema,
    title: z.string().trim().min(1).max(120).optional(),
    description: z.string().trim().max(4000).nullable().optional(),
    startsAt: isoDateTimeSchema.optional(),
    endsAt: isoDateTimeSchema.optional(),
    allDay: z.boolean().optional(),
    timezone: z.string().trim().min(1).max(64).optional(),
    location: z.string().trim().max(500).nullable().optional(),
    visibility: eventVisibilitySchema.optional(),
    visibilityMemberIds: z.array(uuidSchema).max(50).optional(),
  })
  .extend(appointmentFieldsSchema.partial().shape);

export const cancelEventRequestSchema = z.object({
  eventId: uuidSchema,
});

export const respondToEventRequestSchema = z.object({
  eventId: uuidSchema,
  rsvpStatus: rsvpStatusSchema,
});
