import { describe, expect, it } from 'vitest';

import { InvalidTimestampError, nowUtc, parseUtc, toUtcIsoString } from './utc';

describe('parseUtc', () => {
  it('accepts a UTC timestamp', () => {
    expect(parseUtc('2026-08-01T18:30:00Z').toISOString()).toBe('2026-08-01T18:30:00.000Z');
  });

  it('normalises an offset timestamp to UTC', () => {
    expect(parseUtc('2026-08-01T14:30:00-04:00').toISOString()).toBe('2026-08-01T18:30:00.000Z');
  });

  it('rejects a timestamp with no offset, which would be ambiguous across timezones', () => {
    expect(() => parseUtc('2026-08-01T18:30:00')).toThrow(InvalidTimestampError);
  });

  it('rejects a date-only value', () => {
    expect(() => parseUtc('2026-08-01')).toThrow(InvalidTimestampError);
  });

  it('rejects a syntactically valid but impossible timestamp', () => {
    expect(() => parseUtc('2026-13-45T99:99:99Z')).toThrow(InvalidTimestampError);
  });
});

describe('toUtcIsoString', () => {
  it('serialises to UTC regardless of the host timezone', () => {
    expect(toUtcIsoString(new Date(Date.UTC(2026, 7, 1, 18, 30)))).toBe('2026-08-01T18:30:00.000Z');
  });

  it('rejects an invalid Date rather than emitting "Invalid Date"', () => {
    expect(() => toUtcIsoString(new Date('nonsense'))).toThrow(InvalidTimestampError);
  });
});

describe('nowUtc', () => {
  it('produces a value that round-trips through parseUtc', () => {
    expect(() => parseUtc(nowUtc())).not.toThrow();
  });
});
