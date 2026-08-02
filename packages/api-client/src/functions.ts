import type { HuddleUpSupabaseClient } from './create-client';

export interface FunctionErrorBody {
  readonly ok: false;
  readonly error: {
    readonly code: string;
    readonly message: string;
  };
  readonly requestId: string;
}

export interface FunctionSuccessBody<T> {
  readonly ok: true;
  readonly data: T;
  readonly requestId: string;
}

export type FunctionResult<T> = FunctionSuccessBody<T> | FunctionErrorBody;

function isFunctionResult<T>(value: unknown): value is FunctionResult<T> {
  if (typeof value !== 'object' || value === null || !('ok' in value)) {
    return false;
  }

  return typeof value.ok === 'boolean';
}

/**
 * Invokes a privileged Edge Function with the caller's session JWT.
 * Never sends a secret key from the client.
 */
export async function invokeFunction<T>(
  client: HuddleUpSupabaseClient,
  name: string,
  body: unknown,
): Promise<FunctionResult<T>> {
  const payload =
    typeof body === 'object' && body !== null ? (body as Record<string, unknown>) : {};

  const response = await client.functions.invoke(name, {
    body: payload,
  });

  if (response.error) {
    // Supabase wraps non-2xx responses; try to surface the typed body when present.
    const context = (response.error as { context?: Response }).context;
    if (context instanceof Response) {
      try {
        const parsed: unknown = await context.json();
        if (isFunctionResult<T>(parsed)) {
          return parsed;
        }
      } catch {
        // fall through
      }
    }

    return {
      ok: false,
      error: {
        code: 'internal_error',
        message: 'Something went wrong. Please try again.',
      },
      requestId: crypto.randomUUID(),
    };
  }

  if (!isFunctionResult<T>(response.data)) {
    return {
      ok: false,
      error: {
        code: 'internal_error',
        message: 'Unexpected response from the server.',
      },
      requestId: crypto.randomUUID(),
    };
  }

  return response.data;
}
