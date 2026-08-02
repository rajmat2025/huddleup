import type { ProfileRow } from '@huddleup/types';

const PLACEHOLDER_NAMES = new Set(['new member', '']);

/** True when the person has chosen a real display name (not the signup placeholder). */
export function isProfileComplete(profile: ProfileRow | null | undefined): boolean {
  if (!profile) {
    return false;
  }

  const normalized = profile.display_name.trim().toLowerCase();
  return !PLACEHOLDER_NAMES.has(normalized);
}
