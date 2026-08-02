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

interface JsonResponseLike {
  readonly json: () => Promise<unknown>;
}

function isJsonResponseLike(value: unknown): value is JsonResponseLike {
  if (typeof value !== 'object' || value === null || !('json' in value)) {
    return false;
  }

  return typeof value.json === 'function';
}

async function parseFunctionResultFromErrorContext<T>(
  context: unknown,
): Promise<FunctionResult<T> | null> {
  if (!isJsonResponseLike(context)) {
    return null;
  }

  try {
    const parsed: unknown = await context.json();
    if (isFunctionResult<T>(parsed)) {
      return parsed;
    }
  } catch {
    // fall through
  }

  return null;
}

function networkFunctionError(): FunctionErrorBody {
  return {
    ok: false,
    error: {
      code: 'network_error',
      message: 'We could not reach HuddleUp. Check your connection and try again.',
    },
    requestId: crypto.randomUUID(),
  };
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
    // Do not use `instanceof Response` — React Native's fetch Response lives in a
    // different realm and the check fails even when `.json()` is available.
    const invokeError = response.error as { message?: string; context?: unknown };
    const parsedFromContext = await parseFunctionResultFromErrorContext<T>(invokeError.context);
    if (parsedFromContext) {
      return parsedFromContext;
    }

    const message = (invokeError.message ?? '').toLowerCase();
    if (
      message.includes('fetch') ||
      message.includes('network') ||
      message.includes('failed to send')
    ) {
      return networkFunctionError();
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
