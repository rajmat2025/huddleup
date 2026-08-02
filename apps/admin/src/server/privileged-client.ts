import 'server-only';

import { createClient } from '@supabase/supabase-js';

/**
 * Proof that a request has already been authenticated, authorised against the
 * staff role table, and given an audit reason. There is deliberately no
 * constructor for this type yet: staff identity arrives in Phase 10, and until
 * then no call site can obtain one, so the privileged client is unreachable
 * rather than guarded by a check that always passes.
 */
export interface VerifiedStaffContext {
  readonly staffUserId: string;
  readonly reason: string;
  readonly requestId: string;
  readonly verifiedAt: string;
}

function readSecretKey(): string {
  const key = process.env.SUPABASE_SECRET_KEY;

  if (key == null || key.trim() === '') {
    throw new Error(
      'SUPABASE_SECRET_KEY is not configured. Privileged administrative operations are unavailable.',
    );
  }

  return key;
}

/**
 * Bypasses Row Level Security completely.
 *
 * Ordinary admin-portal reads and writes must NOT use this client. They use the
 * signed-in administrator's JWT so the database remains the authority. This
 * client exists only for operations that genuinely cannot be expressed under
 * RLS, and every use must be recorded in the audit log by the caller.
 */
export function createPrivilegedClient(context: VerifiedStaffContext) {
  if (context.reason.trim().length === 0) {
    throw new Error('A privileged Supabase client requires a non-empty audit reason.');
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (url == null || url.trim() === '') {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL is not configured.');
  }

  return createClient(url, readSecretKey(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        'x-huddleup-staff-user': context.staffUserId,
        'x-huddleup-request-id': context.requestId,
      },
    },
  });
}
