import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2.111.0';

export interface AuthedContext {
  readonly userId: string;
  readonly email: string;
  readonly userClient: SupabaseClient;
  readonly adminClient: SupabaseClient;
  readonly requestId: string;
}

function requireEnv(name: string): string {
  const value = Deno.env.get(name);
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

/** Session-aware client for verifying the caller. Uses the request JWT. */
export function createUserClient(authHeader: string): SupabaseClient {
  return createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_ANON_KEY'), {
    global: { headers: { Authorization: authHeader } },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}

/**
 * Secret-key client for privileged RPCs. Bypasses RLS. Used only after the
 * caller has been authenticated; authorization is re-checked inside SQL.
 */
export function createAdminClient(): SupabaseClient {
  return createClient(requireEnv('SUPABASE_URL'), requireEnv('SUPABASE_SERVICE_ROLE_KEY'), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
