export const EVENT_TYPES = ['event', 'appointment'] as const;
export type EventType = (typeof EVENT_TYPES)[number];

export const EVENT_STATUSES = ['scheduled', 'cancelled'] as const;
export type EventStatus = (typeof EVENT_STATUSES)[number];

export const RSVP_STATUSES = ['pending', 'accepted', 'declined', 'tentative'] as const;
export type RsvpStatus = (typeof RSVP_STATUSES)[number];

export function eventTypeLabel(type: EventType): string {
  switch (type) {
    case 'event':
      return 'Event';
    case 'appointment':
      return 'Appointment';
  }
}

export function visibilityLabel(visibility: string): string {
  switch (visibility) {
    case 'circle':
      return 'Everyone in the Circle';
    case 'adults':
      return 'Adults only';
    case 'selected_members':
      return 'Selected members';
    case 'creator_only':
      return 'Only me';
    default:
      return visibility;
  }
}

export function rsvpLabel(status: RsvpStatus): string {
  switch (status) {
    case 'pending':
      return 'No response';
    case 'accepted':
      return 'Going';
    case 'declined':
      return 'Not going';
    case 'tentative':
      return 'Maybe';
  }
}

export function formatEventTimeRange(
  startsAt: string,
  endsAt: string,
  allDay: boolean,
  timezone: string,
): string {
  const start = new Date(startsAt);
  const end = new Date(endsAt);

  if (allDay) {
    return start.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      timeZone: timezone,
    });
  }

  const sameDay = start.toDateString() === end.toDateString();
  const datePart = start.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    timeZone: timezone,
  });
  const startTime = start.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timezone,
  });
  const endTime = end.toLocaleTimeString(undefined, {
    hour: 'numeric',
    minute: '2-digit',
    timeZone: timezone,
  });

  if (sameDay) {
    return `${datePart} · ${startTime} – ${endTime}`;
  }

  return `${datePart} ${startTime} – ${end.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    timeZone: timezone,
  })} ${endTime}`;
}
