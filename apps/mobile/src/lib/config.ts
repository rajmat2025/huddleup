import { resolveSupabaseUrl } from '@huddleup/api-client';
import { failure, success, type Result } from '@huddleup/types';
import { EnvironmentError, mobileEnvSchema, parseEnvironment } from '@huddleup/validation';
import Constants from 'expo-constants';

export interface MobileConfig {
  readonly environment: string;
  readonly supabaseUrl: string;
  readonly publishableKey: string;
}

/** React Native types `process` loosely, so each value is narrowed on read. */
function asOptionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/**
 * Expo inlines `process.env.EXPO_PUBLIC_*` at build time by rewriting the literal
 * member expression, so each variable must be referenced statically here rather
 * than looked up through a variable or a loop.
 */
function readRawEnvironment(): Record<string, string | undefined> {
  return {
    EXPO_PUBLIC_HUDDLEUP_ENV: asOptionalString(process.env.EXPO_PUBLIC_HUDDLEUP_ENV),
    EXPO_PUBLIC_SUPABASE_URL: asOptionalString(process.env.EXPO_PUBLIC_SUPABASE_URL),
    EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: asOptionalString(
      process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
    EXPO_PUBLIC_SUPABASE_LOCAL_PORT: asOptionalString(process.env.EXPO_PUBLIC_SUPABASE_LOCAL_PORT),
  };
}

/**
 * Returns configuration as a value rather than throwing at import time, so a
 * misconfigured checkout shows an actionable screen instead of a blank crash.
 */
export function loadMobileConfig(): Result<MobileConfig, readonly string[]> {
  try {
    const env = parseEnvironment('mobile', mobileEnvSchema, readRawEnvironment());

    const supabaseUrl = resolveSupabaseUrl({
      env: env.EXPO_PUBLIC_HUDDLEUP_ENV,
      configuredUrl: env.EXPO_PUBLIC_SUPABASE_URL,
      metroHostUri: Constants.expoConfig?.hostUri,
      localPort: env.EXPO_PUBLIC_SUPABASE_LOCAL_PORT,
    });

    return success({
      environment: env.EXPO_PUBLIC_HUDDLEUP_ENV,
      supabaseUrl,
      publishableKey: env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    });
  } catch (error) {
    if (error instanceof EnvironmentError) {
      return failure(error.issues);
    }

    return failure([error instanceof Error ? error.message : 'Unknown configuration failure']);
  }
}
