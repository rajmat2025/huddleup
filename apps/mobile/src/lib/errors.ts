import type { FunctionResult } from '@huddleup/api-client';

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.';

/** Prefer Edge Function error messages; never surface raw provider strings. */
export function messageFromFunctionResult(result: FunctionResult<unknown>): string {
  if (result.ok) {
    return FALLBACK_MESSAGE;
  }

  const message = result.error.message.trim();
  return message.length > 0 ? message : FALLBACK_MESSAGE;
}

export function friendlyAuthMessage(
  error: { message?: string | undefined; code?: string | undefined } | null | undefined,
): string {
  if (!error) {
    return FALLBACK_MESSAGE;
  }

  const code = error.code ?? '';
  const raw = (error.message ?? '').toLowerCase();

  if (code === 'otp_expired' || raw.includes('expired')) {
    return 'That code has expired. Request a new one and try again.';
  }

  if (code === 'invalid_credentials' || raw.includes('invalid') || raw.includes('token')) {
    return 'That code did not match. Check the email and try again.';
  }

  if (raw.includes('rate limit') || raw.includes('too many')) {
    return 'Too many attempts. Please wait a moment and try again.';
  }

  if (raw.includes('network') || raw.includes('fetch')) {
    return 'We could not reach HuddleUp. Check your connection and try again.';
  }

  return FALLBACK_MESSAGE;
}

export function friendlyQueryMessage(error: unknown): string {
  if (
    error &&
    typeof error === 'object' &&
    'message' in error &&
    typeof error.message === 'string'
  ) {
    const message = (error as { message: string }).message.toLowerCase();
    const code =
      'code' in error && typeof (error as { code: unknown }).code === 'string'
        ? (error as { code: string }).code
        : '';

    if (code === 'PGRST116' || message.includes('0 rows')) {
      return 'Your account profile was not found. Sign out, sign in again, and retry.';
    }
    if (message.includes('permission') || message.includes('row-level security')) {
      return 'You do not have permission to view this.';
    }
    if (
      message.includes('network') ||
      message.includes('fetch') ||
      message.includes('failed to fetch')
    ) {
      return 'We could not reach HuddleUp. Check your connection and try again.';
    }
    if (message.includes('jwt') || code === 'PGRST301' || message.includes('jwserror')) {
      return 'Your session expired. Sign out and sign in again.';
    }
    if (message.includes('invalid time value')) {
      return 'We could not load events for today. Pull to refresh or try again.';
    }
    if (message.includes('edge function') || message.includes('failed to send')) {
      return 'We could not reach HuddleUp. Check your connection and try again.';
    }
  }

  return FALLBACK_MESSAGE;
}
