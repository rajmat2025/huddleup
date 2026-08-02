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

export type ProfileRow = Tables['profiles']['Row'];
export type ProfileUpdate = Tables['profiles']['Update'];

export type AuditLogRow = Tables['audit_log']['Row'];
