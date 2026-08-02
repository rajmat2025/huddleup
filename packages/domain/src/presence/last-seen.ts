const ONLINE_WINDOW_MS = 5 * 60 * 1000;

export function isMemberOnline(
  lastSeenAt: string | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!lastSeenAt) {
    return false;
  }

  const seen = new Date(lastSeenAt);
  if (Number.isNaN(seen.getTime())) {
    return false;
  }

  return now.getTime() - seen.getTime() <= ONLINE_WINDOW_MS;
}

export function formatMemberPresence(
  lastSeenAt: string | null | undefined,
  now: Date = new Date(),
): string {
  if (!lastSeenAt) {
    return 'Last seen unknown';
  }

  if (isMemberOnline(lastSeenAt, now)) {
    return 'Online';
  }

  const seen = new Date(lastSeenAt);
  if (Number.isNaN(seen.getTime())) {
    return 'Last seen unknown';
  }

  const diffMs = now.getTime() - seen.getTime();
  const diffMinutes = Math.floor(diffMs / 60_000);

  if (diffMinutes < 60) {
    return diffMinutes <= 1 ? 'Last seen just now' : `Last seen ${String(diffMinutes)}m ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `Last seen ${String(diffHours)}h ago`;
  }

  return `Last seen ${seen.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })}`;
}

export function formatCompletedBy(
  displayName: string | null | undefined,
  completedAt: string | null | undefined,
): string | null {
  if (!completedAt) {
    return null;
  }

  const when = new Date(completedAt);
  if (Number.isNaN(when.getTime())) {
    return displayName ? `Checked by ${displayName}` : null;
  }

  const timeLabel = when.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });

  if (displayName && displayName.trim().length > 0) {
    return `Checked by ${displayName.trim()} · ${timeLabel}`;
  }

  return `Checked · ${timeLabel}`;
}
