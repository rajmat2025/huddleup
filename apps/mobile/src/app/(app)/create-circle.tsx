import { zodResolver } from '@hookform/resolvers/zod';
import { createCircleRequestSchema } from '@huddleup/validation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text } from 'react-native';
import type { z } from 'zod';

import { AccountBanner, AppButton, Field, HelpText, Screen, ScreenScroll } from '@/components/ui';
import { accountEmailLabel, hasLikelyEmailTypo } from '@/lib/account';
import { useActiveCircleStore } from '@/lib/active-circle-store';
import { useAuth } from '@/lib/auth-context';
import { CirclesApiError, createCircle, listMyCircles } from '@/lib/circles-api';
import { getSupabaseClient } from '@/lib/supabase';
import { sharedStyles } from '@/lib/theme';
import { useSignOut } from '@/lib/use-sign-out';

type FormValues = z.infer<typeof createCircleRequestSchema>;

export default function CreateCircleScreen() {
  const auth = useAuth();
  const { signOut, signingOut } = useSignOut();
  const queryClient = useQueryClient();
  const setActiveCircleId = useActiveCircleStore((state) => state.setActiveCircleId);
  const [formError, setFormError] = useState<string | null>(null);
  const signedInEmail = accountEmailLabel(auth.session?.user.email);

  const circlesQuery = useQuery({
    queryKey: ['my-circles', auth.userId],
    enabled: Boolean(auth.userId),
    queryFn: async () => {
      if (!auth.userId) {
        return [];
      }
      return listMyCircles(getSupabaseClient(), auth.userId);
    },
  });

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(createCircleRequestSchema),
    defaultValues: { name: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      const result = await createCircle(getSupabaseClient(), values.name);
      setActiveCircleId(result.circleId);
      await queryClient.invalidateQueries({ queryKey: ['my-circles', auth.userId] });
      router.replace(`/(app)/circle/${result.circleId}`);
    } catch (error) {
      setFormError(
        error instanceof CirclesApiError
          ? error.message
          : 'Could not create that Circle. Please try again.',
      );
    }
  });

  const hasExistingCircles = (circlesQuery.data?.length ?? 0) > 0;

  return (
    <Screen>
      <AccountBanner email={signedInEmail} onSignOut={signOut} signingOut={signingOut} />
      <ScreenScroll>
        {hasLikelyEmailTypo(signedInEmail) ? (
          <HelpText>
            Your email looks misspelled. Sign out (top right) and sign in with the correct address
            to find an existing Circle.
          </HelpText>
        ) : null}

        <Text accessibilityRole="header" style={sharedStyles.title}>
          Create a Family Circle
        </Text>
        <Text style={sharedStyles.subtitle}>
          A Circle is your private family group. You will be the owner and can invite others next.
        </Text>

        {hasExistingCircles ? (
          <AppButton
            label="Back to your Circles"
            icon="people-outline"
            onPress={() => {
              router.replace('/(app)/home');
            }}
            variant="secondary"
          />
        ) : null}

        <Controller
          control={control}
          name="name"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              label="Circle name"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              placeholder="The Garcias"
              error={errors.name?.message}
            />
          )}
        />

        {formError ? <Text style={sharedStyles.errorText}>{formError}</Text> : null}

        <AppButton
          label="Create Circle"
          icon="add-circle-outline"
          onPress={() => void onSubmit()}
          loading={isSubmitting}
        />
        <AppButton
          label="I have an invitation instead"
          icon="ticket-outline"
          onPress={() => {
            router.push('/(app)/accept-invite');
          }}
          variant="secondary"
        />
      </ScreenScroll>
    </Screen>
  );
}
