import { HUDDLEUP_ENVIRONMENTS } from '@huddleup/types';
import { z } from 'zod';

/**
 * `SUPABASE_SECRET_KEY` is deliberately absent from this schema. It is read only
 * by server-only modules under apps/admin/src/server, which validate it
 * separately, so it can never be pulled into a browser bundle through the shared
 * client configuration.
 */
export const adminEnvSchema = z
  .object({
    NEXT_PUBLIC_HUDDLEUP_ENV: z.enum(HUDDLEUP_ENVIRONMENTS).default('local'),
    NEXT_PUBLIC_SUPABASE_URL: z.url(),
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
      .string()
      .min(1, 'required: the Supabase publishable key (local stacks print this as "anon key")'),
  })
  .superRefine((env, ctx) => {
    if (env.NEXT_PUBLIC_HUDDLEUP_ENV === 'local') {
      return;
    }

    if (!env.NEXT_PUBLIC_SUPABASE_URL.startsWith('https://')) {
      ctx.addIssue({
        code: 'custom',
        path: ['NEXT_PUBLIC_SUPABASE_URL'],
        message: 'must use https outside local development',
      });
    }
  });

export type AdminEnv = z.infer<typeof adminEnvSchema>;
