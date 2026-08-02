import { zodResolver } from '@hookform/resolvers/zod';
import { emailOtpSchema } from '@huddleup/validation';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Text } from 'react-native';
import type { z } from 'zod';

import { AppButton, BrandMark, Field, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth-context';
import { sharedStyles } from '@/lib/theme';

type FormValues = z.infer<typeof emailOtpSchema>;

export default function SignInScreen() {
  const { signInWithOtp } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(emailOtpSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    const result = await signInWithOtp(values.email);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }

    router.push({
      pathname: '/(auth)/verify',
      params: { email: values.email.trim().toLowerCase() },
    });
  });

  return (
    <Screen>
      <KeyboardAvoidingView
        style={sharedStyles.centered}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <BrandMark subtitle="Private family operating system" />

        <Text style={sharedStyles.subtitle}>
          Sign in with your email. We will send a six-digit code — no passwords, no magic links.
        </Text>

        <Controller
          control={control}
          name="email"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              label="Email"
              autoCapitalize="none"
              autoComplete="email"
              autoCorrect={false}
              keyboardType="email-address"
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              placeholder="you@example.com"
              error={errors.email?.message}
            />
          )}
        />

        {formError ? <Text style={sharedStyles.errorText}>{formError}</Text> : null}

        <AppButton
          label="Send code"
          icon="mail-outline"
          onPress={() => void onSubmit()}
          loading={isSubmitting}
        />

        <Text style={sharedStyles.hint}>
          After you sign in you can create a Circle or accept an invitation with a code from a
          family member.
        </Text>
      </KeyboardAvoidingView>
    </Screen>
  );
}
