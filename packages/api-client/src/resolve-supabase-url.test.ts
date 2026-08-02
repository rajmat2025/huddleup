import { describe, expect, it } from 'vitest';

import { resolveSupabaseUrl, SupabaseUrlResolutionError } from './resolve-supabase-url';

describe('resolveSupabaseUrl', () => {
  it('derives the LAN host from the Metro bundler address so a phone can connect', () => {
    expect(
      resolveSupabaseUrl({ env: 'local', metroHostUri: '192.168.1.20:8081', localPort: 54321 }),
    ).toBe('http://192.168.1.20:54321');
  });

  it('falls back to loopback when no bundler address is available', () => {
    expect(resolveSupabaseUrl({ env: 'local', localPort: 54321 })).toBe('http://127.0.0.1:54321');
  });

  it('handles a bundler address that includes a scheme and path', () => {
    expect(
      resolveSupabaseUrl({
        env: 'local',
        metroHostUri: 'exp://192.168.1.20:8081/--/invite',
        localPort: 54321,
      }),
    ).toBe('http://192.168.1.20:54321');
  });

  it('handles a bracketed IPv6 bundler address', () => {
    expect(resolveSupabaseUrl({ env: 'local', metroHostUri: '[::1]:8081', localPort: 54321 })).toBe(
      'http://[::1]:54321',
    );
  });

  it('prefers an explicit override and strips trailing slashes', () => {
    expect(
      resolveSupabaseUrl({
        env: 'local',
        configuredUrl: 'https://example.supabase.co/',
        metroHostUri: '192.168.1.20:8081',
        localPort: 54321,
      }),
    ).toBe('https://example.supabase.co');
  });

  it('refuses to guess a host outside local development', () => {
    expect(() =>
      resolveSupabaseUrl({
        env: 'production',
        metroHostUri: '192.168.1.20:8081',
        localPort: 54321,
      }),
    ).toThrow(SupabaseUrlResolutionError);
  });
});
