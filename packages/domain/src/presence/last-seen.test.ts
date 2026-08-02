import { describe, expect, it } from 'vitest';

import { formatCompletedBy, formatMemberPresence, isMemberOnline } from './last-seen';

describe('isMemberOnline', () => {
  it('returns true within the online window', () => {
    const now = new Date('2026-08-02T17:00:00.000Z');
    const lastSeen = '2026-08-02T16:57:00.000Z';
    expect(isMemberOnline(lastSeen, now)).toBe(true);
  });

  it('returns false after the online window', () => {
    const now = new Date('2026-08-02T17:00:00.000Z');
    const lastSeen = '2026-08-02T16:50:00.000Z';
    expect(isMemberOnline(lastSeen, now)).toBe(false);
  });
});

describe('formatMemberPresence', () => {
  it('labels active members as online', () => {
    const now = new Date('2026-08-02T17:00:00.000Z');
    expect(formatMemberPresence('2026-08-02T16:58:00.000Z', now)).toBe('Online');
  });

  it('formats recent last seen minutes', () => {
    const now = new Date('2026-08-02T17:00:00.000Z');
    expect(formatMemberPresence('2026-08-02T16:45:00.000Z', now)).toBe('Last seen 15m ago');
  });
});

describe('formatCompletedBy', () => {
  it('includes name and time when available', () => {
    const label = formatCompletedBy('Alex', '2026-08-02T16:30:00.000Z');
    expect(label).toContain('Checked by Alex');
  });

  it('returns null when item is not completed', () => {
    expect(formatCompletedBy('Alex', null)).toBeNull();
  });
});
