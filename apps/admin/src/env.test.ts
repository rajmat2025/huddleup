import { afterEach, describe, expect, it, vi } from 'vitest';

const validEnv = {
  NEXT_PUBLIC_HUDDLEUP_ENV: 'local',
  NEXT_PUBLIC_SUPABASE_URL: 'http://127.0.0.1:54321',
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_example',
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe('admin environment loading', () => {
  it('loads a valid configuration', async () => {
    for (const [key, value] of Object.entries(validEnv)) {
      vi.stubEnv(key, value);
    }

    const { adminEnv } = await import('./env');

    expect(adminEnv.NEXT_PUBLIC_SUPABASE_URL).toBe('http://127.0.0.1:54321');
  });

  it('fails loudly at import time when the Supabase URL is missing', async () => {
    vi.stubEnv('NEXT_PUBLIC_HUDDLEUP_ENV', 'local');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', '');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_example');

    await expect(import('./env')).rejects.toThrow(/NEXT_PUBLIC_SUPABASE_URL/);
  });

  it('fails loudly when the publishable key is missing', async () => {
    vi.stubEnv('NEXT_PUBLIC_HUDDLEUP_ENV', 'local');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_URL', 'http://127.0.0.1:54321');
    vi.stubEnv('NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY', '');

    await expect(import('./env')).rejects.toThrow(/NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY/);
  });
});
