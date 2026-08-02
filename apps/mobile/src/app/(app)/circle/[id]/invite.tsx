import { zodResolver } from '@hookform/resolvers/zod';
import type { InvitableRole } from '@huddleup/domain';
import { createInvitationRequestSchema } from '@huddleup/validation';
import { useQuery } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ScrollView, Share, Text, View } from 'react-native';
import { z } from 'zod';

import { AppButton, Field, RolePicker, Screen, SectionCard, StepList } from '@/components/ui';
import { useActiveCircleStore } from '@/lib/active-circle-store';
import { CirclesApiError, createInvitation, getCircle } from '@/lib/circles-api';
import { getSupabaseClient } from '@/lib/supabase';
import { colors, sharedStyles, spacing } from '@/lib/theme';

const formSchema = z.object({
  role: createInvitationRequestSchema.shape.role,
  invitedEmail: z.union([z.email(), z.literal('')]).optional(),
  expiresInDays: z.number().int().min(1).max(30).default(7),
});

type FormValues = z.input<typeof formSchema>;

const INVITEE_STEPS = [
  {
    title: 'Sign in to HuddleUp',
    body: 'Use the same email address this invitation was sent to.',
  },
  {
    title: 'Tap Accept invitation',
    body: 'From the home screen or the link in your message.',
  },
  {
    title: 'Paste the invitation code',
    body: 'They are added to your Circle immediately if the code is still valid.',
  },
] as const;

export default function InviteScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';
  const setActiveCircleId = useActiveCircleStore((state) => state.setActiveCircleId);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [deepLink, setDeepLink] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [lockedEmail, setLockedEmail] = useState<string | null>(null);
  const [emailSent, setEmailSent] = useState(false);

  useEffect(() => {
    if (circleId) {
      setActiveCircleId(circleId);
    }
  }, [circleId, setActiveCircleId]);

  const circleQuery = useQuery({
    queryKey: ['circle', circleId],
    enabled: Boolean(circleId),
    queryFn: () => getCircle(getSupabaseClient(), circleId),
  });

  const {
    control,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      role: 'adult',
      invitedEmail: '',
      expiresInDays: 7,
    },
  });

  const selectedRole = watch('role');
  const invitedEmailDraft = watch('invitedEmail')?.trim() ?? '';

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setCreatedToken(null);
    setEmailSent(false);
    setLockedEmail(null);
    try {
      const email = values.invitedEmail?.trim().toLowerCase();
      const result = await createInvitation(getSupabaseClient(), {
        circleId,
        role: values.role,
        expiresInDays: values.expiresInDays ?? 7,
        ...(email ? { invitedEmail: email } : {}),
      });
      setCreatedToken(result.token);
      setDeepLink(result.deepLink);
      setExpiresAt(result.expiresAt);
      setLockedEmail(result.invitedEmail ?? email ?? null);
      setEmailSent(result.emailSent);
    } catch (error) {
      setFormError(
        error instanceof CirclesApiError
          ? error.message
          : 'Could not create that invitation. Please try again.',
      );
    }
  });

  const circleName = circleQuery.data?.name ?? 'Circle';

  const shareMessage = [
    `You're invited to our HuddleUp Circle${circleName ? ` "${circleName}"` : ''}.`,
    '',
    'How to join:',
    '1. Open HuddleUp and sign in with your email',
    '2. Tap Accept invitation',
    `3. Paste this code: ${createdToken ?? ''}`,
    lockedEmail ? `(You must sign in as ${lockedEmail}.)` : '',
    deepLink ? `\nLink: ${deepLink}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return (
    <Screen>
      <Stack.Screen options={{ title: `Invite · ${circleName}` }} />
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.lg }}>
        <View style={sharedStyles.panel}>
          <Text
            style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700', letterSpacing: 0.5 }}
          >
            ACTIVE CIRCLE
          </Text>
          <Text style={{ color: colors.text, fontSize: 20, fontWeight: '700' }}>{circleName}</Text>
        </View>

        <SectionCard title="How invitations work">
          <StepList
            steps={[
              {
                title: 'Choose their role and email',
                body: 'Enter their address to email the code automatically. Leave email blank to share the code yourself.',
              },
              {
                title: 'Create the invitation',
                body: 'The one-time code is shown here as a backup — copy it before leaving this screen.',
              },
              {
                title: 'They join in the app',
                body: 'They sign in, tap Accept invitation, and paste the code from the email or your message.',
              },
            ]}
          />
        </SectionCard>

        <RolePicker
          label="What role should they have?"
          value={selectedRole}
          onChange={(role: InvitableRole) => {
            setValue('role', role);
          }}
        />

        <SectionCard title="Send invitation by email">
          <Controller
            control={control}
            name="invitedEmail"
            render={({ field: { onChange, onBlur, value } }) => (
              <Field
                label="Their email address"
                autoCapitalize="none"
                autoComplete="email"
                keyboardType="email-address"
                onBlur={onBlur}
                onChangeText={onChange}
                value={value ?? ''}
                placeholder="family@example.com"
                hint={
                  invitedEmailDraft
                    ? `HuddleUp will email the invitation code to ${invitedEmailDraft}. They must sign in with that same address.`
                    : 'Optional. Without an email, create the code and share it yourself by text or in person.'
                }
                error={errors.invitedEmail?.message}
              />
            )}
          />
        </SectionCard>

        {formError ? <Text style={sharedStyles.errorText}>{formError}</Text> : null}

        <AppButton
          label={invitedEmailDraft ? 'Create and email invitation' : 'Create invitation code'}
          icon="ticket-outline"
          onPress={() => void onSubmit()}
          loading={isSubmitting}
          disabled={Boolean(createdToken)}
        />

        {createdToken ? (
          <View
            style={[
              sharedStyles.panel,
              { borderColor: colors.accent, backgroundColor: colors.accentSoft },
            ]}
          >
            <Text style={{ color: colors.success, fontWeight: '700' }}>Invitation created</Text>
            {lockedEmail && emailSent ? (
              <Text style={sharedStyles.hint}>
                Email sent to {lockedEmail}. They can also use the code below if the message is
                delayed.
              </Text>
            ) : null}
            {lockedEmail && !emailSent ? (
              <Text style={[sharedStyles.hint, { color: colors.danger }]}>
                Could not send email to {lockedEmail}. Share the code below manually. Locally, check
                that Edge Functions are running with supabase/functions/.env.local.
              </Text>
            ) : null}
            {!lockedEmail ? (
              <Text style={sharedStyles.hint}>
                Share this code privately — anyone with it can join once.
              </Text>
            ) : null}
            <Text
              selectable
              style={{ color: colors.text, fontSize: 22, fontWeight: '700', letterSpacing: 2 }}
            >
              {createdToken}
            </Text>
            {expiresAt ? (
              <Text style={sharedStyles.hint}>Expires {new Date(expiresAt).toLocaleString()}</Text>
            ) : null}

            <Text
              style={{ color: colors.text, fontSize: 15, fontWeight: '600', marginTop: spacing.sm }}
            >
              What they do next:
            </Text>
            <StepList steps={INVITEE_STEPS} />

            <AppButton
              label="Share code and instructions"
              icon="share-outline"
              onPress={() => {
                void Share.share({ message: shareMessage });
              }}
            />
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
