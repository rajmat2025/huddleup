import { z } from 'zod';

import { emailSchema, uuidSchema } from './primitives';

/** Reject common domain typos such as `.comr` or `.comm`. */
export const signInEmailSchema = emailSchema.refine((email) => {
  return !/\.(com|net|org)[a-z]{1,3}$/i.test(email) || /\.(com|net|org)$/i.test(email);
}, 'Check your email — did you mean .com, .net, or .org?');

export const circleNameSchema = z.string().trim().min(1).max(80);

export const invitableRoleSchema = z.enum(['admin', 'adult', 'teen', 'guest']);

export const createCircleRequestSchema = z.object({
  name: circleNameSchema,
});

export const createInvitationRequestSchema = z.object({
  circleId: uuidSchema,
  role: invitableRoleSchema,
  invitedEmail: emailSchema.optional(),
  expiresInDays: z.number().int().min(1).max(30).default(7),
});

export const acceptInvitationRequestSchema = z.object({
  token: z.string().min(16).max(128),
});

export const changeMemberRoleRequestSchema = z.object({
  memberId: uuidSchema,
  role: invitableRoleSchema,
});

export const removeMemberRequestSchema = z.object({
  memberId: uuidSchema,
});

export const createManagedChildRequestSchema = z.object({
  circleId: uuidSchema,
  displayName: z.string().trim().min(1).max(80),
});

export const emailOtpSchema = z.object({
  email: signInEmailSchema,
});

export const verifyOtpSchema = z.object({
  email: signInEmailSchema,
  token: z.string().regex(/^\d{6}$/, 'Enter the six-digit code from your email.'),
});

export const profileUpdateSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
  timezone: z.string().min(1).max(64).default('UTC'),
});
