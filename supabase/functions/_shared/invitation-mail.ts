export interface InvitationEmailContent {
  readonly subject: string;
  readonly text: string;
  readonly html: string;
}

export interface InvitationEmailInput {
  readonly circleName: string;
  readonly inviterName: string;
  readonly roleLabel: string;
  readonly recipientEmail: string;
  readonly token: string;
  readonly expiresAt: string;
  readonly deepLink: string;
}

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrator',
  adult: 'Adult',
  teen: 'Teen',
  guest: 'Guest',
};

export function invitationRoleLabel(role: string): string {
  return ROLE_LABELS[role] ?? role;
}

export function buildInvitationEmailContent(input: InvitationEmailInput): InvitationEmailContent {
  const expiresLabel = new Date(input.expiresAt).toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const subject = `You're invited to ${input.circleName} on HuddleUp`;

  const text = [
    `${input.inviterName} invited you to join "${input.circleName}" on HuddleUp as ${input.roleLabel}.`,
    '',
    'Your invitation code:',
    input.token,
    '',
    'How to join:',
    '1. Open the HuddleUp app and sign in with this email address',
    '2. Tap Accept invitation',
    '3. Paste the code above',
    '',
    `This code expires ${expiresLabel}.`,
    `Deep link (development builds): ${input.deepLink}`,
    '',
    'If you were not expecting this invitation, you can ignore this email.',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
  <body style="font-family:Segoe UI,Helvetica,Arial,sans-serif;line-height:1.5;color:#134E4A;background:#F0FDF9;padding:24px">
    <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #CCFBF1;border-radius:12px;padding:24px">
      <p style="margin:0 0 8px;font-size:14px;color:#5F8A85">HuddleUp invitation</p>
      <h1 style="margin:0 0 12px;font-size:22px">${input.inviterName} invited you to ${input.circleName}</h1>
      <p style="margin:0 0 16px">You were invited as <strong>${input.roleLabel}</strong>. Sign in with <strong>${input.recipientEmail}</strong>, open <em>Accept invitation</em>, and paste this code:</p>
      <p style="margin:0 0 16px;font-size:24px;font-weight:700;letter-spacing:2px">${input.token}</p>
      <p style="margin:0 0 8px;color:#5F8A85">Expires ${expiresLabel}</p>
      <p style="margin:16px 0 0;font-size:13px;color:#5F8A85">If you were not expecting this invitation, you can ignore this email.</p>
    </div>
  </body>
</html>`;

  return { subject, text, html };
}

export interface SendInvitationEmailResult {
  readonly sent: boolean;
  readonly provider?: 'mailpit' | 'resend';
}

function inviteFromParts(): { name: string; email: string } {
  const raw = Deno.env.get('HUDDLEUP_INVITE_FROM_EMAIL') ?? 'HuddleUp <invites@huddleup.local>';
  const match = /^(.+?)\s*<([^>]+)>$/.exec(raw);
  if (match) {
    return { name: match[1].trim(), email: match[2].trim() };
  }
  return { name: 'HuddleUp', email: raw };
}

function mailpitBaseUrl(): string | null {
  const configured = Deno.env.get('MAILPIT_URL')?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }

  if (Deno.env.get('HUDDLEUP_ENV') === 'local') {
    return 'http://host.docker.internal:54324';
  }

  return null;
}

async function sendViaMailpit(content: InvitationEmailContent, to: string): Promise<boolean> {
  const baseUrl = mailpitBaseUrl();
  if (!baseUrl) {
    return false;
  }

  const from = inviteFromParts();

  const response = await fetch(`${baseUrl}/api/v1/send`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      From: { Email: from.email, Name: from.name },
      To: [{ Email: to }],
      Subject: content.subject,
      Text: content.text,
      HTML: content.html,
    }),
  });

  return response.ok;
}

async function sendViaResend(content: InvitationEmailContent, to: string): Promise<boolean> {
  const apiKey = Deno.env.get('RESEND_API_KEY')?.trim();
  if (!apiKey) {
    return false;
  }

  const from = inviteFromParts();

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `${from.name} <${from.email}>`,
      to: [to],
      subject: content.subject,
      text: content.text,
      html: content.html,
    }),
  });

  return response.ok;
}

/** Sends the one-time invitation code. Never logs the token or recipient address. */
export async function sendInvitationEmail(
  input: InvitationEmailInput,
): Promise<SendInvitationEmailResult> {
  const content = buildInvitationEmailContent(input);

  if (await sendViaMailpit(content, input.recipientEmail)) {
    return { sent: true, provider: 'mailpit' };
  }

  if (await sendViaResend(content, input.recipientEmail)) {
    return { sent: true, provider: 'resend' };
  }

  return { sent: false };
}
