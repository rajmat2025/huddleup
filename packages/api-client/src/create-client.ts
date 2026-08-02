import type { Database } from '@huddleup/types';
import { createClient } from '@supabase/supabase-js';

/**
 * Minimal persistence contract for the auth session. React Native supplies a
 * SecureStore-backed implementation; the browser relies on the library default.
 */
export interface SessionStorage {
  getItem: (key: string) => Promise<string | null> | string | null;
  setItem: (key: string, value: string) => Promise<void> | void;
  removeItem: (key: string) => Promise<void> | void;
}

export interface SupabaseClientOptions {
  readonly url: string;
  /** Publishable (or legacy anon) key only. A secret key must never reach this factory. */
  readonly publishableKey: string;
  readonly storage?: SessionStorage | undefined;
  /**
   * React Native has no URL-based auth callback in this product: sign-in uses
   * six-digit email codes, so session detection from a URL must stay off.
   */
  readonly detectSessionInUrl?: boolean | undefined;
}

export function createSupabaseClient(options: SupabaseClientOptions) {
  if (
    options.publishableKey.startsWith('sb_secret_') ||
    options.publishableKey.includes('service_role')
  ) {
    throw new Error(
      'A secret or service-role key was passed to the shared Supabase client factory. ' +
        'Privileged keys are permitted only in server-only modules.',
    );
  }

  return createClient<Database>(options.url, options.publishableKey, {
    auth: {
      ...(options.storage ? { storage: options.storage } : {}),
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: options.detectSessionInUrl ?? false,
    },
  });
}

export type HuddleUpSupabaseClient = ReturnType<typeof createSupabaseClient>;
