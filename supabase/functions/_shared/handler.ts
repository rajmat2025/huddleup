import { z } from 'npm:zod@4.4.3';

import { corsHeaders, jsonResponse } from './cors.ts';
import { AppError, mapDatabaseError } from './errors.ts';
import { createAdminClient, createUserClient, type AuthedContext } from './supabase.ts';

type Handler = (context: AuthedContext, body: unknown) => Promise<unknown>;

export function serveAuthed(handler: Handler): void {
  Deno.serve(async (request) => {
    if (request.method === 'OPTIONS') {
      return new Response('ok', { headers: corsHeaders });
    }

    const requestId = request.headers.get('x-request-id') ?? crypto.randomUUID();

    try {
      if (request.method !== 'POST') {
        throw new AppError('validation_failed', 'Only POST is supported.', 405);
      }

      const authHeader = request.headers.get('Authorization');
      if (!authHeader?.startsWith('Bearer ')) {
        throw new AppError('unauthenticated', 'Sign in to continue.', 401);
      }

      const userClient = createUserClient(authHeader);
      const {
        data: { user },
        error: userError,
      } = await userClient.auth.getUser();

      if (userError || !user) {
        throw new AppError('unauthenticated', 'Sign in to continue.', 401);
      }

      if (!user.email) {
        throw new AppError(
          'validation_failed',
          'Your account needs an email address before continuing.',
          400,
        );
      }

      let body: unknown = {};
      const text = await request.text();
      if (text.length > 0) {
        try {
          body = JSON.parse(text);
        } catch {
          throw new AppError('validation_failed', 'Request body must be JSON.', 400);
        }
      }

      const result = await handler(
        {
          userId: user.id,
          email: user.email,
          userClient,
          adminClient: createAdminClient(),
          requestId,
        },
        body,
      );

      return jsonResponse({ ok: true, data: result, requestId }, 200, requestId);
    } catch (error) {
      if (error instanceof AppError) {
        return jsonResponse(
          { ok: false, error: { code: error.code, message: error.message }, requestId },
          error.status,
          requestId,
        );
      }

      if (error instanceof z.ZodError) {
        return jsonResponse(
          {
            ok: false,
            error: {
              code: 'validation_failed',
              message: 'Some of the information you entered is not valid.',
            },
            requestId,
          },
          400,
          requestId,
        );
      }

      const mapped = mapDatabaseError(
        typeof error === 'object' && error !== null
          ? (error as { code?: string; message?: string })
          : {},
      );

      // Prefer Postgres SQLSTATE when the Supabase client surfaces it.
      const code =
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        typeof (error as { code: unknown }).code === 'string'
          ? (error as { code: string }).code
          : undefined;

      if (code?.startsWith('HU')) {
        const hu = mapDatabaseError({ code });
        return jsonResponse(
          { ok: false, error: { code: hu.code, message: hu.message }, requestId },
          hu.status,
          requestId,
        );
      }

      console.error(JSON.stringify({ requestId, kind: 'unhandled', code }));
      return jsonResponse(
        {
          ok: false,
          error: { code: mapped.code, message: mapped.message },
          requestId,
        },
        mapped.status,
        requestId,
      );
    }
  });
}

export async function callRpc<T>(
  context: AuthedContext,
  fn: string,
  args: Record<string, unknown>,
): Promise<T> {
  const { data, error } = await context.adminClient.rpc(fn, args);

  if (error) {
    const huCode =
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      typeof (error as { code: unknown }).code === 'string'
        ? (error as { code: string }).code
        : undefined;

    if (huCode?.startsWith('HU')) {
      throw mapDatabaseError({ code: huCode, message: error.message });
    }

    // PostgREST sometimes puts the SQLSTATE in details/hint/message.
    const match = /HU\d{3}/.exec(error.message ?? '');
    if (match) {
      throw mapDatabaseError({ code: match[0], message: error.message });
    }

    console.error(
      JSON.stringify({
        requestId: context.requestId,
        kind: 'rpc_error',
        fn,
        // Never log args: they may contain emails or digests.
      }),
    );
    throw mapDatabaseError(error);
  }

  return data as T;
}
