import { describe, expect, it } from 'vitest';

import { isAdminRole, isAdultRole, isNonGuestRole, roleLabel } from './roles';

describe('circle roles', () => {
  it('treats owner and admin as administrators', () => {
    expect(isAdminRole('owner')).toBe(true);
    expect(isAdminRole('admin')).toBe(true);
    expect(isAdminRole('adult')).toBe(false);
  });

  it('excludes guests from circle visibility', () => {
    expect(isNonGuestRole('teen')).toBe(true);
    expect(isNonGuestRole('guest')).toBe(false);
  });

  it('treats owner, admin, and adult as adult roles', () => {
    expect(isAdultRole('adult')).toBe(true);
    expect(isAdultRole('teen')).toBe(false);
  });

  it('returns plain-language labels', () => {
    expect(roleLabel('guest')).toBe('Guest');
  });
});
