export class InvalidTimestampError extends Error {
  constructor(received: string) {
    super(`Expected an ISO 8601 timestamp with an explicit offset, received: ${received}`);
    this.name = 'InvalidTimestampError';
  }
}

const ISO_WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;

/**
 * Timestamps are persisted in UTC and crossed over API boundaries as ISO 8601.
 * A string without an offset is ambiguous across the timezones a distributed
 * family spans, so it is rejected rather than assumed to be local time.
 */
export function parseUtc(value: string): Date {
  if (!ISO_WITH_OFFSET.test(value)) {
    throw new InvalidTimestampError(value);
  }

  const parsed = new Date(value);

  if (Number.isNaN(parsed.getTime())) {
    throw new InvalidTimestampError(value);
  }

  return parsed;
}

export function toUtcIsoString(value: Date): string {
  if (Number.isNaN(value.getTime())) {
    throw new InvalidTimestampError('Invalid Date');
  }

  return value.toISOString();
}

export function nowUtc(): string {
  return new Date().toISOString();
}
