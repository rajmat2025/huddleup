import type { Database } from './database.generated';

/**
 * Convenience aliases over the generated schema. Import these rather than
 * reaching into `Database['public']['Tables'][...]` at every call site, so a
 * schema change surfaces in one place.
 *
 * `database.generated.ts` is produced by `pnpm db:types` and must never be
 * edited by hand.
 */
type Tables = Database['public']['Tables'];
type Enums = Database['public']['Enums'];

export type ProfileRow = Tables['profiles']['Row'];
export type ProfileUpdate = Tables['profiles']['Update'];

export type CircleRow = Tables['circles']['Row'];
export type CircleMemberRow = Tables['circle_members']['Row'];
export type CircleInvitationRow = Tables['circle_invitations']['Row'];
export type ResourceAccessRow = Tables['resource_access']['Row'];

export type AuditLogRow = Tables['audit_log']['Row'];

export type CircleRole = Enums['circle_role'];
export type CircleMemberStatus = Enums['circle_member_status'];
export type InvitationStatus = Enums['invitation_status'];
export type ContentVisibility = Enums['content_visibility'];
