import { zodResolver } from '@hookform/resolvers/zod';
import { profileUpdateSchema } from '@huddleup/validation';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Text } from 'react-native';
import type { z } from 'zod';

import { AppButton, Field, HelpText, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth-context';
import { isProfileComplete } from '@/lib/profile';
import { sharedStyles } from '@/lib/theme';
import { useSignOut } from '@/lib/use-sign-out';

type FormValues = z.input<typeof profileUpdateSchema>;

export default function ProfileScreen() {
  const auth = useAuth();
  const { signOut, signingOut } = useSignOut();
  const [formError, setFormError] = useState<string | null>(null);
  const completing = !isProfileComplete(auth.profile);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues, unknown, z.output<typeof profileUpdateSchema>>({
    resolver: zodResolver(profileUpdateSchema),
    defaultValues: {
      displayName: auth.profile && isProfileComplete(auth.profile) ? auth.profile.display_name : '',
      timezone: auth.profile?.timezone ?? 'UTC',
    },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const parsed = profileUpdateSchema.parse(values);
    const result = await auth.saveProfile({
      displayName: parsed.displayName,
      timezone: parsed.timezone,
    });
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    router.replace('/');
  });

  return (
    <Screen style={sharedStyles.content}>
      <Text accessibilityRole="header" style={sharedStyles.title}>
        {completing ? 'What should we call you?' : 'Your name'}
      </Text>
      <Text style={sharedStyles.subtitle}>
        Family members see this name in your Circles. Choose something everyone will recognize.
      </Text>

      <Controller
        control={control}
        name="displayName"
        render={({ field: { onChange, onBlur, value } }) => (
          <Field
            label="Display name"
            autoCapitalize="words"
            onBlur={onBlur}
            onChangeText={onChange}
            value={value}
            placeholder="Alex"
            error={errors.displayName?.message}
          />
        )}
      />

      {formError ? <Text style={sharedStyles.errorText}>{formError}</Text> : null}

      {completing && formError ? (
        <HelpText>
          If you recently reset the local database, sign out and sign in again with a fresh email
          code, then set your name.
        </HelpText>
      ) : null}

      <AppButton
        label={completing ? 'Continue' : 'Save'}
        onPress={() => void onSubmit()}
        loading={isSubmitting}
      />

      {completing ? (
        <AppButton
          label="Sign out and use a fresh code"
          variant="secondary"
          onPress={signOut}
          loading={signingOut}
        />
      ) : null}
    </Screen>
  );
}
