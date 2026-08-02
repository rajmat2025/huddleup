import { describe, expect, it, vi } from 'vitest';

import { invokeFunction } from './functions';

describe('invokeFunction', () => {
  it('parses typed error bodies without relying on instanceof Response', async () => {
    const errorBody = {
      ok: false as const,
      error: { code: 'unauthenticated', message: 'Sign in to continue.' },
      requestId: 'req-1',
    };

    const client = {
      functions: {
        invoke: vi.fn(() =>
          Promise.resolve({
            data: null,
            error: {
              name: 'FunctionsHttpError',
              message: 'Edge Function returned a non-2xx status code',
              context: {
                json: () => Promise.resolve(errorBody),
              },
            },
          }),
        ),
      },
    };

    const result = await invokeFunction(client as never, 'create-circle', { name: 'Test' });

    expect(result).toEqual(errorBody);
  });

  it('maps transport failures to a network error', async () => {
    const client = {
      functions: {
        invoke: vi.fn(() =>
          Promise.resolve({
            data: null,
            error: {
              name: 'FunctionsFetchError',
              message: 'Failed to send a request to the Edge Function',
            },
          }),
        ),
      },
    };

    const result = await invokeFunction(client as never, 'create-circle', { name: 'Test' });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('network_error');
    }
  });
});
