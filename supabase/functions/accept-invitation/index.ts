import { z } from 'npm:zod@4.4.3';

import { hashInvitationToken, toByteaHex } from '../_shared/crypto.ts';
import { callRpc, serveAuthed } from '../_shared/handler.ts';

const bodySchema = z.object({
  token: z.string().min(16).max(128),
});

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);
  const tokenHash = toByteaHex(await hashInvitationToken(input.token));

  const memberId = await callRpc<string>(context, 'accept_invitation', {
    p_token_hash: tokenHash,
    p_user_id: context.userId,
    p_user_email: context.email,
    p_request_id: context.requestId,
  });

  return { memberId };
});
