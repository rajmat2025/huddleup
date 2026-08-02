import {
  invokeFunction,
  type FunctionResult,
  type HuddleUpSupabaseClient,
} from '@huddleup/api-client';
import type { ContentVisibility, EventType, RsvpStatus } from '@huddleup/domain';
import type { AppointmentDetailsRow, EventParticipantRow, EventRow } from '@huddleup/types';
import {
  cancelEventRequestSchema,
  createEventRequestSchema,
  respondToEventRequestSchema,
  updateEventRequestSchema,
} from '@huddleup/validation';

import { friendlyQueryMessage, messageFromFunctionResult } from '@/lib/errors';

export class EventsApiError extends Error {
  readonly code: string;

  constructor(code: string, message: string) {
    super(message);
    this.name = 'EventsApiError';
    this.code = code;
  }
}

function unwrapFunctionResult<T>(result: FunctionResult<T>): T {
  if (!result.ok) {
    throw new EventsApiError(result.error.code, messageFromFunctionResult(result));
  }
  return result.data;
}

function throwQueryError(error: { message: string; code?: string }): never {
  throw new EventsApiError(error.code ?? 'query_failed', friendlyQueryMessage(error));
}

export interface EventWithDetails {
  readonly event: EventRow;
  readonly appointment: AppointmentDetailsRow | null;
  readonly participants: readonly EventParticipantRow[];
}

export interface CreateEventInput {
  readonly circleId: string;
  readonly eventType?: EventType;
  readonly title: string;
  readonly description?: string;
  readonly startsAt: string;
  readonly endsAt: string;
  readonly allDay?: boolean;
  readonly timezone: string;
  readonly location?: string;
  readonly visibility?: ContentVisibility;
  readonly participantMemberIds?: readonly string[];
  readonly visibilityMemberIds?: readonly string[];
  readonly reminderOffsetsMinutes?: readonly number[];
  readonly providerName?: string;
  readonly contactPhone?: string;
  readonly contactAddress?: string;
  readonly confirmationNumber?: string;
  readonly preparationNotes?: string;
  readonly documentsToBring?: string;
  readonly transportNotes?: string;
  readonly followUpAt?: string;
}

export async function createEvent(
  client: HuddleUpSupabaseClient,
  input: CreateEventInput,
): Promise<string> {
  const parsed = createEventRequestSchema.parse(input);
  const result = await invokeFunction<{ eventId: string }>(client, 'create-event', parsed);
  const data = unwrapFunctionResult(result);
  return data.eventId;
}

export async function updateEvent(
  client: HuddleUpSupabaseClient,
  input: {
    readonly eventId: string;
    readonly title?: string;
    readonly description?: string | null;
    readonly startsAt?: string;
    readonly endsAt?: string;
    readonly allDay?: boolean;
    readonly timezone?: string;
    readonly location?: string | null;
    readonly visibility?: ContentVisibility;
    readonly visibilityMemberIds?: readonly string[];
    readonly providerName?: string;
    readonly contactPhone?: string;
    readonly contactAddress?: string;
    readonly confirmationNumber?: string;
    readonly preparationNotes?: string;
    readonly documentsToBring?: string;
    readonly transportNotes?: string;
    readonly followUpAt?: string;
  },
): Promise<void> {
  const parsed = updateEventRequestSchema.parse(input);
  const result = await invokeFunction<{ updated: boolean }>(client, 'update-event', parsed);
  unwrapFunctionResult(result);
}

export async function cancelEvent(client: HuddleUpSupabaseClient, eventId: string): Promise<void> {
  const parsed = cancelEventRequestSchema.parse({ eventId });
  const result = await invokeFunction<{ cancelled: boolean }>(client, 'cancel-event', parsed);
  unwrapFunctionResult(result);
}

export async function respondToEvent(
  client: HuddleUpSupabaseClient,
  eventId: string,
  rsvpStatus: RsvpStatus,
): Promise<void> {
  const parsed = respondToEventRequestSchema.parse({ eventId, rsvpStatus });
  const result = await invokeFunction<{ updated: boolean }>(client, 'respond-to-event', parsed);
  unwrapFunctionResult(result);
}

export async function listUpcomingEvents(
  client: HuddleUpSupabaseClient,
  circleId: string,
  options?: {
    readonly from?: string;
    readonly to?: string;
    readonly limit?: number;
  },
): Promise<EventRow[]> {
  const from = options?.from ?? new Date().toISOString();
  const to = options?.to ?? new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await client
    .from('events')
    .select('*')
    .eq('circle_id', circleId)
    .eq('status', 'scheduled')
    .gte('starts_at', from)
    .lte('starts_at', to)
    .order('starts_at', { ascending: true })
    .limit(options?.limit ?? 50);

  if (error) {
    throwQueryError(error);
  }

  return data;
}

export async function getEventWithDetails(
  client: HuddleUpSupabaseClient,
  eventId: string,
): Promise<EventWithDetails | null> {
  const { data: event, error: eventError } = await client
    .from('events')
    .select('*')
    .eq('id', eventId)
    .maybeSingle();

  if (eventError) {
    throwQueryError(eventError);
  }

  if (!event) {
    return null;
  }

  const [
    { data: appointment, error: appointmentError },
    { data: participants, error: participantsError },
  ] = await Promise.all([
    client.from('appointment_details').select('*').eq('event_id', eventId).maybeSingle(),
    client.from('event_participants').select('*').eq('event_id', eventId),
  ]);

  if (appointmentError) {
    throwQueryError(appointmentError);
  }
  if (participantsError) {
    throwQueryError(participantsError);
  }

  return {
    event,
    appointment: appointment,
    participants: participants,
  };
}

export async function listTodayEvents(
  client: HuddleUpSupabaseClient,
  circleId: string,
  timezone: string,
): Promise<EventRow[]> {
  const now = new Date();
  const startOfDay = startOfLocalDay(now, timezone);
  const endOfDay = endOfLocalDay(startOfDay);

  const { data, error } = await client
    .from('events')
    .select('*')
    .eq('circle_id', circleId)
    .eq('status', 'scheduled')
    .gte('starts_at', startOfDay.toISOString())
    .lte('starts_at', endOfDay.toISOString())
    .order('starts_at', { ascending: true });

  if (error) {
    throwQueryError(error);
  }

  return data;
}

function startOfLocalDay(reference: Date, timezone: string): Date {
  const deviceTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  if (timezone === deviceTimezone || timezone.length === 0) {
    const start = new Date(reference);
    start.setHours(0, 0, 0, 0);
    return start;
  }

  const localized = new Date(reference.toLocaleString('en-US', { timeZone: timezone }));
  if (Number.isNaN(localized.getTime())) {
    const fallback = new Date(reference);
    fallback.setHours(0, 0, 0, 0);
    return fallback;
  }

  localized.setHours(0, 0, 0, 0);
  return localized;
}

function endOfLocalDay(startOfDay: Date): Date {
  const end = new Date(startOfDay);
  end.setHours(23, 59, 59, 999);
  return end;
}

export async function getNextEvent(
  client: HuddleUpSupabaseClient,
  circleId: string,
): Promise<EventRow | null> {
  const { data, error } = await client
    .from('events')
    .select('*')
    .eq('circle_id', circleId)
    .eq('status', 'scheduled')
    .gte('starts_at', new Date().toISOString())
    .order('starts_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) {
    throwQueryError(error);
  }

  return data;
}
