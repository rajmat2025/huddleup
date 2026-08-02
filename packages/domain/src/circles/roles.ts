export const CIRCLE_ROLES = ['owner', 'admin', 'adult', 'teen', 'child', 'guest'] as const;
export type CircleRole = (typeof CIRCLE_ROLES)[number];

export const INVITABLE_ROLES = ['admin', 'adult', 'teen', 'guest'] as const;
export type InvitableRole = (typeof INVITABLE_ROLES)[number];

export const CONTENT_VISIBILITIES = [
  'circle',
  'adults',
  'selected_members',
  'creator_only',
] as const;
export type ContentVisibility = (typeof CONTENT_VISIBILITIES)[number];

export function isAdminRole(role: CircleRole): boolean {
  return role === 'owner' || role === 'admin';
}

export function isAdultRole(role: CircleRole): boolean {
  return role === 'owner' || role === 'admin' || role === 'adult';
}

/** Roles included by the product meaning of `circle` visibility. Guests are excluded. */
export function isNonGuestRole(role: CircleRole): boolean {
  return role !== 'guest';
}

export function canManageMembers(role: CircleRole): boolean {
  return isAdminRole(role);
}

export function roleLabel(role: CircleRole): string {
  switch (role) {
    case 'owner':
      return 'Owner';
    case 'admin':
      return 'Administrator';
    case 'adult':
      return 'Adult';
    case 'teen':
      return 'Teen';
    case 'child':
      return 'Child';
    case 'guest':
      return 'Guest';
  }
}

/** Short labels for compact role pickers so text is never clipped on small screens. */
export function roleChipLabel(role: CircleRole): string {
  switch (role) {
    case 'owner':
      return 'Owner';
    case 'admin':
      return 'Admin';
    case 'adult':
      return 'Adult';
    case 'teen':
      return 'Teen';
    case 'child':
      return 'Child';
    case 'guest':
      return 'Guest';
  }
}
