import { zodResolver } from '@hookform/resolvers/zod';
import { INVITABLE_ROLES, roleLabel, type InvitableRole } from '@huddleup/domain';
import { createInvitationRequestSchema } from '@huddleup/validation';
import { useQuery } from '@tanstack/react-query';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, ScrollView, Share, Text, View } from 'react-native';
import { z } from 'zod';

import { AppButton, Field, Screen } from '@/components/ui';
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

export default function InviteScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';
  const setActiveCircleId = useActiveCircleStore((state) => state.setActiveCircleId);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdToken, setCreatedToken] = useState<string | null>(null);
  const [deepLink, setDeepLink] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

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

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setCreatedToken(null);
    try {
      const email = values.invitedEmail?.trim();
      const result = await createInvitation(getSupabaseClient(), {
        circleId,
        role: values.role,
        expiresInDays: values.expiresInDays ?? 7,
        ...(email ? { invitedEmail: email } : {}),
      });
      setCreatedToken(result.token);
      setDeepLink(result.deepLink);
      setExpiresAt(result.expiresAt);
    } catch (error) {
      setFormError(
        error instanceof CirclesApiError
          ? error.message
          : 'Could not create that invitation. Please try again.',
      );
    }
  });

  const circleName = circleQuery.data?.name ?? 'Circle';

  return (
    <Screen>
      <Stack.Screen options={{ title: `Invite · ${circleName}` }} />
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.md }}>
        <View style={sharedStyles.panel}>
          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700' }}>
            ACTIVE CIRCLE
          </Text>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>{circleName}</Text>
        </View>

        <Text style={sharedStyles.subtitle}>
          Create a one-time invitation. The code is shown only once — copy it now and share it
          privately.
        </Text>

        <Text style={sharedStyles.label}>Role for the invitee</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
          {INVITABLE_ROLES.map((role: InvitableRole) => (
            <Pressable
              key={role}
              accessibilityRole="button"
              accessibilityLabel={`Invite as ${roleLabel(role)}`}
              accessibilityState={{ selected: selectedRole === role }}
              onPress={() => {
                setValue('role', role);
              }}
              style={{
                backgroundColor: selectedRole === role ? colors.activeBadge : colors.surfaceMuted,
                borderRadius: 8,
                paddingHorizontal: 12,
                paddingVertical: 8,
              }}
            >
              <Text style={{ color: colors.text }}>{roleLabel(role)}</Text>
            </Pressable>
          ))}
        </View>

        <Controller
          control={control}
          name="invitedEmail"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              label="Optional email lock"
              autoCapitalize="none"
              keyboardType="email-address"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value ?? ''}
              placeholder="Optional — only this address can accept"
              error={errors.invitedEmail?.message}
            />
          )}
        />

        {formError ? <Text style={sharedStyles.errorText}>{formError}</Text> : null}

        <AppButton
          label="Create invitation"
          onPress={() => void onSubmit()}
          loading={isSubmitting}
          disabled={Boolean(createdToken)}
        />

        {createdToken ? (
          <View style={sharedStyles.panel}>
            <Text style={{ color: colors.success, fontWeight: '700' }}>
              Invitation ready — copy it now
            </Text>
            <Text selectable style={{ color: colors.text, fontSize: 16 }}>
              {createdToken}
            </Text>
            {expiresAt ? (
              <Text style={sharedStyles.hint}>Expires {new Date(expiresAt).toLocaleString()}</Text>
            ) : null}
            <Text style={sharedStyles.hint}>
              Local development: invitation emails appear in Mailpit at http://127.0.0.1:54324.
              Recipients can paste this code on Accept invitation after signing in.
            </Text>
            <AppButton
              label="Share code"
              onPress={() => {
                void Share.share({
                  message: [
                    `Join our HuddleUp Circle${circleName ? ` “${circleName}”` : ''}.`,
                    `Invitation code: ${createdToken}`,
                    deepLink ? `Link: ${deepLink}` : '',
                  ]
                    .filter(Boolean)
                    .join('\n'),
                });
              }}
            />
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
