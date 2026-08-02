import { HUDDLEUP_ENVIRONMENTS } from '@huddleup/types';
import { z } from 'zod';

/**
 * A physical device cannot reach `localhost`, so in local development the app
 * derives the Supabase host from the Metro bundler address and the URL may be
 * blank. Staging and production must name an explicit HTTPS project URL.
 */
export const mobileEnvSchema = z
  .object({
    EXPO_PUBLIC_HUDDLEUP_ENV: z.enum(HUDDLEUP_ENVIRONMENTS).default('local'),
    EXPO_PUBLIC_SUPABASE_URL: z.url().optional().or(z.literal('')),
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: z
      .string()
      .min(1, 'required: the Supabase publishable key (local stacks print this as "anon key")'),
    EXPO_PUBLIC_SUPABASE_LOCAL_PORT: z.coerce.number().int().positive().default(54321),
  })
  .superRefine((env, ctx) => {
    if (env.EXPO_PUBLIC_HUDDLEUP_ENV === 'local') {
      return;
    }

    const url = env.EXPO_PUBLIC_SUPABASE_URL;

    if (url == null || url === '') {
      ctx.addIssue({
        code: 'custom',
        path: ['EXPO_PUBLIC_SUPABASE_URL'],
        message: 'required outside local development; LAN host derivation is local-only',
      });
      return;
    }

    if (!url.startsWith('https://')) {
      ctx.addIssue({
        code: 'custom',
        path: ['EXPO_PUBLIC_SUPABASE_URL'],
        message: 'must use https outside local development',
      });
    }
  });

export type MobileEnv = z.infer<typeof mobileEnvSchema>;
