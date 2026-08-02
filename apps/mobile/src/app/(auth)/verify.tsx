import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { KeyboardAvoidingView, Platform, Text } from 'react-native';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';

import { AppButton, Field, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth-context';
import { sharedStyles } from '@/lib/theme';

const tokenOnlySchema = z.object({
  token: z.string().regex(/^\d{6}$/, 'Enter the six-digit code from your email.'),
});

type FormValues = z.infer<typeof tokenOnlySchema>;

export default function VerifyScreen() {
  const { verifyOtp, signInWithOtp } = useAuth();
  const params = useLocalSearchParams<{ email?: string }>();
  const email = useMemo(() => {
    const value = params.email;
    return typeof value === 'string' ? value.trim().toLowerCase() : '';
  }, [params.email]);
  const [formError, setFormError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(tokenOnlySchema),
    defaultValues: { token: '' },
  });

  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    setInfo(null);

    if (!email) {
      setFormError('Missing email. Go back and request a new code.');
      return;
    }

    const result = await verifyOtp(email, values.token);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    router.replace('/');
  });

  const onResend = async () => {
    setFormError(null);
    setInfo(null);

    if (!email) {
      setFormError('Missing email. Go back and request a new code.');
      return;
    }

    const result = await signInWithOtp(email);
    if (!result.ok) {
      setFormError(result.message);
      return;
    }
    setInfo('A new code is on the way. Locally, check Mailpit at http://127.0.0.1:54324.');
  };

  return (
    <Screen>
      <KeyboardAvoidingView
        style={sharedStyles.centered}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Text accessibilityRole="header" style={sharedStyles.title}>
          Enter your code
        </Text>
        <Text style={sharedStyles.subtitle}>
          We sent a six-digit code to {email || 'your email'}. On a local machine, open Mailpit to
          read it.
        </Text>

        <Controller
          control={control}
          name="token"
          render={({ field: { onChange, onBlur, value } }) => (
            <Field
              label="Six-digit code"
              autoCapitalize="none"
              autoComplete="one-time-code"
              keyboardType="number-pad"
              maxLength={6}
              onBlur={onBlur}
              onChangeText={onChange}
              value={value}
              placeholder="123456"
              error={errors.token?.message}
            />
          )}
        />

        {formError ? <Text style={sharedStyles.errorText}>{formError}</Text> : null}
        {info ? <Text style={sharedStyles.hint}>{info}</Text> : null}

        <AppButton
          label="Verify and continue"
          onPress={() => void onSubmit()}
          loading={isSubmitting}
        />
        <AppButton label="Send a new code" onPress={() => void onResend()} variant="secondary" />
        <AppButton
          label="Use a different email"
          onPress={() => {
            router.replace('/(auth)/sign-in');
          }}
          variant="secondary"
        />
      </KeyboardAvoidingView>
    </Screen>
  );
}
