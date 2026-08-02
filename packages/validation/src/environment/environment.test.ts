import { describe, expect, it } from 'vitest';

import { adminEnvSchema } from './admin';
import { mobileEnvSchema } from './mobile';
import { EnvironmentError, parseEnvironment } from './parse';

const publishableKey = 'sb_publishable_example';

describe('mobile environment', () => {
  it('allows a blank Supabase URL locally so the LAN host can be derived', () => {
    const env = parseEnvironment('mobile', mobileEnvSchema, {
      EXPO_PUBLIC_HUDDLEUP_ENV: 'local',
      EXPO_PUBLIC_SUPABASE_URL: '',
      EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
    });

    expect(env.EXPO_PUBLIC_SUPABASE_LOCAL_PORT).toBe(54321);
  });

  it('requires an explicit URL outside local development', () => {
    expect(() =>
      parseEnvironment('mobile', mobileEnvSchema, {
        EXPO_PUBLIC_HUDDLEUP_ENV: 'staging',
        EXPO_PUBLIC_SUPABASE_URL: '',
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
      }),
    ).toThrow(EnvironmentError);
  });

  it('rejects a plaintext URL outside local development', () => {
    expect(() =>
      parseEnvironment('mobile', mobileEnvSchema, {
        EXPO_PUBLIC_HUDDLEUP_ENV: 'production',
        EXPO_PUBLIC_SUPABASE_URL: 'http://example.supabase.co',
        EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
      }),
    ).toThrow(/must use https/);
  });

  it('names the missing variable when the publishable key is absent', () => {
    try {
      parseEnvironment('mobile', mobileEnvSchema, { EXPO_PUBLIC_HUDDLEUP_ENV: 'local' });
      expect.unreachable('expected an EnvironmentError');
    } catch (error) {
      expect(error).toBeInstanceOf(EnvironmentError);
      expect((error as EnvironmentError).issues.join('\n')).toContain(
        'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY',
      );
    }
  });
});

describe('admin environment', () => {
  it('accepts a local configuration', () => {
    const env = parseEnvironment('admin', adminEnvSchema, {
      NEXT_PUBLIC_HUDDLEUP_ENV: 'local',
      NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
    });

    expect(env.NEXT_PUBLIC_HUDDLEUP_ENV).toBe('local');
  });

  it('rejects a plaintext URL in production', () => {
    expect(() =>
      parseEnvironment('admin', adminEnvSchema, {
        NEXT_PUBLIC_HUDDLEUP_ENV: 'production',
        NEXT_PUBLIC_SUPABASE_URL: 'http://admin.example.com',
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
      }),
    ).toThrow(/must use https/);
  });

  it('never exposes a secret key through the shared schema', () => {
    const env = parseEnvironment('admin', adminEnvSchema, {
      NEXT_PUBLIC_HUDDLEUP_ENV: 'local',
      NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: publishableKey,
      SUPABASE_SECRET_KEY: 'sb_secret_should_be_dropped',
    });

    expect(Object.keys(env)).not.toContain('SUPABASE_SECRET_KEY');
  });
});
