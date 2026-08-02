import {
  ActivityIndicator,
  Pressable,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewProps,
} from 'react-native';

import { colors, sharedStyles } from '@/lib/theme';

export function Screen({ children, style, ...rest }: ViewProps) {
  return (
    <View style={[sharedStyles.screen, style]} {...rest}>
      {children}
    </View>
  );
}

export function LoadingState({ label = 'Loading…' }: { readonly label?: string }) {
  return (
    <View style={sharedStyles.centered} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator color={colors.accent} size="large" />
      <Text style={sharedStyles.subtitle}>{label}</Text>
    </View>
  );
}

export function EmptyState({
  title,
  message,
}: {
  readonly title: string;
  readonly message: string;
}) {
  return (
    <View style={sharedStyles.panel} accessibilityRole="text">
      <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>{title}</Text>
      <Text style={sharedStyles.hint}>{message}</Text>
    </View>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  readonly message: string;
  readonly onRetry?: () => void;
}) {
  return (
    <View style={[sharedStyles.panel, { backgroundColor: colors.surfaceDanger }]}>
      <Text style={sharedStyles.errorText}>{message}</Text>
      {onRetry ? <AppButton label="Try again" onPress={onRetry} variant="secondary" /> : null}
    </View>
  );
}

export function Field({
  label,
  error,
  ...inputProps
}: TextInputProps & { readonly label: string; readonly error?: string | undefined }) {
  return (
    <View>
      <Text style={sharedStyles.label} accessibilityRole="text">
        {label}
      </Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textMuted}
        style={sharedStyles.input}
        {...inputProps}
      />
      {error ? <Text style={sharedStyles.errorText}>{error}</Text> : null}
    </View>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'danger';

export function AppButton({
  label,
  onPress,
  disabled,
  loading,
  variant = 'primary',
}: {
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly variant?: ButtonVariant;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled === true || loading === true}
      onPress={onPress}
      style={({ pressed }) => [
        sharedStyles.button,
        variant === 'secondary' ? sharedStyles.buttonSecondary : null,
        variant === 'danger' ? sharedStyles.buttonDanger : null,
        pressed ? sharedStyles.buttonPressed : null,
        disabled === true || loading === true ? sharedStyles.buttonDisabled : null,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.text} />
      ) : (
        <Text style={sharedStyles.buttonText}>{label}</Text>
      )}
    </Pressable>
  );
}
