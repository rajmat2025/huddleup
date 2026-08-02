import { describe, expect, it } from 'vitest';

import { createSupabaseClient } from './create-client';

describe('createSupabaseClient', () => {
  it('creates a client from a publishable key', () => {
    const client = createSupabaseClient({
      url: 'http://127.0.0.1:54321',
      publishableKey: 'sb_publishable_example',
    });

    expect(client.auth).toBeDefined();
  });

  it('refuses a secret key', () => {
    expect(() =>
      createSupabaseClient({
        url: 'http://127.0.0.1:54321',
        publishableKey: 'sb_secret_example',
      }),
    ).toThrow(/secret or service-role key/);
  });

  it('refuses a legacy service-role key', () => {
    expect(() =>
      createSupabaseClient({
        url: 'http://127.0.0.1:54321',
        publishableKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.service_role.signature',
      }),
    ).toThrow(/secret or service-role key/);
  });
});
