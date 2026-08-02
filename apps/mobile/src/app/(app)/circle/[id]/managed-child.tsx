import { zodResolver } from '@hookform/resolvers/zod';
import { createManagedChildRequestSchema } from '@huddleup/validation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text, View } from 'react-native';
import { type z } from 'zod';

import { AppButton, Field, Screen } from '@/components/ui';
import { useActiveCircleStore } from '@/lib/active-circle-store';
import { CirclesApiError, createManagedChild, getCircle } from '@/lib/circles-api';
import { getSupabaseClient } from '@/lib/supabase';
import { colors, sharedStyles, spacing } from '@/lib/theme';

const formSchema = createManagedChildRequestSchema.omit({ circleId: true });
type FormValues = z.infer<typeof formSchema>;

export default function ManagedChildScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';
  const queryClient = useQueryClient();
  const setActiveCircleId = useActiveCircleStore((state) => state.setActiveCircleId);
  const [formError, setFormError] = useState<string | null>(null);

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
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { displayName: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await createManagedChild(getSupabaseClient(), circleId, values.displayName);
      await queryClient.invalidateQueries({ queryKey: ['circle-members', circleId] });
      router.back();
    } catch (error) {
      setFormError(
        error instanceof CirclesApiError
          ? error.message
          : 'Could not add that child profile. Please try again.',
      );
    }
  });

  const circleName = circleQuery.data?.name ?? 'Circle';

  return (
    <Screen>
      <Stack.Screen options={{ title: `Add child · ${circleName}` }} />
      <View style={{ padding: spacing.xl, gap: spacing.md, flex: 1 }}>
        <View style={sharedStyles.panel}>
          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700' }}>
            ACTIVE CIRCLE
          </Text>
          <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>{circleName}</Text>
        </View>

        <Text style={sharedStyles.subtitle}>
          Add a child who does not need their own login. They can be assigned chores and appear in
          the family list.
        </Text>

        <Controller
          control={control}
          name="displayName"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              label="Child's name"
              autoCapitalize="words"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              placeholder="Sam"
              error={errors.displayName?.message}
            />
          )}
        />

        {formError ? <Text style={sharedStyles.errorText}>{formError}</Text> : null}

        <AppButton
          label="Add child profile"
          onPress={() => void onSubmit()}
          loading={isSubmitting}
        />
      </View>
    </Screen>
  );
}
