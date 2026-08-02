import { zodResolver } from '@hookform/resolvers/zod';
import { createCircleRequestSchema } from '@huddleup/validation';
import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text } from 'react-native';
import type { z } from 'zod';

import { AppButton, Field, Screen } from '@/components/ui';
import { useActiveCircleStore } from '@/lib/active-circle-store';
import { useAuth } from '@/lib/auth-context';
import { CirclesApiError, createCircle } from '@/lib/circles-api';
import { getSupabaseClient } from '@/lib/supabase';
import { sharedStyles } from '@/lib/theme';

type FormValues = z.infer<typeof createCircleRequestSchema>;

export default function CreateCircleScreen() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const setActiveCircleId = useActiveCircleStore((state) => state.setActiveCircleId);
  const [formError, setFormError] = useState<string | null>(null);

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

  return (
    <Screen style={sharedStyles.content}>
      <Text accessibilityRole="header" style={sharedStyles.title}>
        Create a Family Circle
      </Text>
      <Text style={sharedStyles.subtitle}>
        A Circle is your private family group. You will be the owner and can invite others next.
      </Text>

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

      <AppButton label="Create Circle" onPress={() => void onSubmit()} loading={isSubmitting} />
      <AppButton
        label="I have an invitation instead"
        onPress={() => {
          router.push('/(app)/accept-invite');
        }}
        variant="secondary"
      />
    </Screen>
  );
}
