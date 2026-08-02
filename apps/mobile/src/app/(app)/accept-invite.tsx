import { zodResolver } from '@hookform/resolvers/zod';
import { acceptInvitationRequestSchema } from '@huddleup/validation';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text } from 'react-native';
import type { z } from 'zod';

import { AppButton, Field, Screen, StepList } from '@/components/ui';
import { useAuth } from '@/lib/auth-context';
import { acceptInvitation, CirclesApiError } from '@/lib/circles-api';
import { getSupabaseClient } from '@/lib/supabase';
import { sharedStyles } from '@/lib/theme';

type FormValues = z.infer<typeof acceptInvitationRequestSchema>;

export default function AcceptInviteScreen() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(acceptInvitationRequestSchema),
    defaultValues: { token: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setSuccess(null);
    try {
      await acceptInvitation(getSupabaseClient(), values.token.trim());
      await queryClient.invalidateQueries({ queryKey: ['my-circles', auth.userId] });
      setSuccess('You joined the Circle. Opening your Circles…');
      router.replace('/(app)/home');
    } catch (error) {
      setFormError(
        error instanceof CirclesApiError
          ? error.message
          : 'Could not accept that invitation. Please try again.',
      );
    }
  });

  return (
    <Screen style={sharedStyles.content}>
      <Text accessibilityRole="header" style={sharedStyles.title}>
        Accept an invitation
      </Text>
      <Text style={sharedStyles.subtitle}>
        Paste the invitation code a family member shared with you. They should have sent it by text
        or another message — HuddleUp does not email invitation codes yet.
      </Text>

      <StepList
        steps={[
          {
            title: 'Sign in first',
            body: 'Use the same email your family expects, especially if they locked the invite to one address.',
          },
          {
            title: 'Paste the code below',
            body: 'Codes are one-time use and expire after a few days.',
          },
        ]}
      />

      <Controller
        control={control}
        name="token"
        render={({ field: { onChange, onBlur, value } }) => (
          <Field
            label="Invitation code"
            autoCapitalize="none"
            autoCorrect={false}
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            placeholder="Paste invitation code"
            error={errors.token?.message}
          />
        )}
      />

      {formError ? <Text style={sharedStyles.errorText}>{formError}</Text> : null}
      {success ? <Text style={sharedStyles.hint}>{success}</Text> : null}

      <AppButton label="Join Circle" onPress={() => void onSubmit()} loading={isSubmitting} />
    </Screen>
  );
}
