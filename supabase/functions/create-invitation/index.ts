import { z } from 'npm:zod@4.4.3';

import { generateInvitationToken, hashInvitationToken, toByteaHex } from '../_shared/crypto.ts';
import { invitationRoleLabel, sendInvitationEmail } from '../_shared/invitation-mail.ts';
import { callRpc, serveAuthed } from '../_shared/handler.ts';

const invitableRoles = z.enum(['admin', 'adult', 'teen', 'guest']);

const bodySchema = z.object({
  circleId: z.string().uuid(),
  role: invitableRoles,
  invitedEmail: z.string().email().optional(),
  expiresInDays: z.number().int().min(1).max(30).default(7),
});

serveAuthed(async (context, body) => {
  const input = bodySchema.parse(body);
  const token = generateInvitationToken();
  const tokenHash = toByteaHex(await hashInvitationToken(token));
  const expiresAt = new Date(Date.now() + input.expiresInDays * 24 * 60 * 60 * 1000).toISOString();
  const invitedEmail = input.invitedEmail?.trim().toLowerCase() ?? null;

  const invitationId = await callRpc<string>(context, 'create_invitation', {
    p_circle_id: input.circleId,
    p_actor_user_id: context.userId,
    p_role: input.role,
    p_token_hash: tokenHash,
    p_expires_at: expiresAt,
    p_invited_email: invitedEmail,
    p_request_id: context.requestId,
  });

  let emailSent = false;

  if (invitedEmail) {
    const [{ data: circle, error: circleError }, { data: profile, error: profileError }] =
      await Promise.all([
        context.adminClient.from('circles').select('name').eq('id', input.circleId).single(),
        context.adminClient
          .from('profiles')
          .select('display_name')
          .eq('id', context.userId)
          .single(),
      ]);

    if (circleError || profileError || !circle) {
      console.error(
        JSON.stringify({
          requestId: context.requestId,
          kind: 'invitation_email_context_failed',
        }),
      );
    } else {
      const inviterName = profile?.display_name?.trim() || 'A family member';
      const mailResult = await sendInvitationEmail({
        circleName: circle.name,
        inviterName,
        roleLabel: invitationRoleLabel(input.role),
        recipientEmail: invitedEmail,
        token,
        expiresAt,
        deepLink: `huddleup://invite/${token}`,
      });
      emailSent = mailResult.sent;

      if (!mailResult.sent) {
        console.error(
          JSON.stringify({
            requestId: context.requestId,
            kind: 'invitation_email_not_sent',
          }),
        );
      }
    }
  }

  // Token is returned once. It is never persisted in plaintext.
  return {
    invitationId,
    token,
    expiresAt,
    emailSent,
    invitedEmail,
    // Deep-link form for development builds / Android. Expo Go uses the
    // typeable token on the accept screen instead.
    deepLink: `huddleup://invite/${token}`,
  };
});
