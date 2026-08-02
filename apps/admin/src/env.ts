import { adminEnvSchema, parseEnvironment } from '@huddleup/validation';

/**
 * Public configuration only. Values here are inlined into the browser bundle.
 */
export const adminEnv = parseEnvironment('admin', adminEnvSchema, {
  NEXT_PUBLIC_HUDDLEUP_ENV: process.env.NEXT_PUBLIC_HUDDLEUP_ENV,
  NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
});
