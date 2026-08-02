import { Ionicons } from '@expo/vector-icons';
import { INVITABLE_ROLES, roleChipLabel, roleLabel, type InvitableRole } from '@huddleup/domain';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewProps,
} from 'react-native';
import type { ReactNode } from 'react';

import { colors, sharedStyles, spacing } from '@/lib/theme';

import brandLogo from '../../assets/images/huddleup.png';

const ROLE_ICONS: Record<InvitableRole, keyof typeof Ionicons.glyphMap> = {
  admin: 'shield-checkmark-outline',
  adult: 'person-outline',
  teen: 'school-outline',
  guest: 'eye-outline',
};

export function Screen({ children, style, ...rest }: ViewProps) {
  return (
    <View style={[sharedStyles.screen, style]} {...rest}>
      {children}
    </View>
  );
}

/** Sticky account strip — email plus sign-out stay visible without scrolling. */
export function AccountBanner({
  email,
  onSignOut,
  signingOut = false,
}: {
  readonly email: string;
  readonly onSignOut: () => void;
  readonly signingOut?: boolean;
}) {
  return (
    <View style={sharedStyles.accountBanner}>
      <View style={{ flex: 1, paddingRight: spacing.sm }}>
        <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '600' }}>
          Signed in as
        </Text>
        <Text
          selectable
          style={{ color: colors.text, fontSize: 15, fontWeight: '600' }}
          numberOfLines={2}
        >
          {email}
        </Text>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Sign out"
        disabled={signingOut}
        onPress={onSignOut}
        style={({ pressed }) => [
          sharedStyles.accountSignOut,
          pressed ? { opacity: 0.85 } : null,
          signingOut ? { opacity: 0.5 } : null,
        ]}
      >
        <Ionicons name="log-out-outline" size={16} color={colors.accent} />
        <Text style={{ color: colors.accent, fontSize: 14, fontWeight: '700' }}>Sign out</Text>
      </Pressable>
    </View>
  );
}

export function ScreenScroll({
  children,
  contentContainerStyle,
}: {
  readonly children: ReactNode;
  readonly contentContainerStyle?: ViewProps['style'];
}) {
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={[
        { padding: spacing.xl, gap: spacing.md, paddingBottom: spacing.xxl },
        contentContainerStyle,
      ]}
    >
      {children}
    </ScrollView>
  );
}

export function BrandMark({
  subtitle,
  size = 72,
}: {
  readonly subtitle?: string;
  readonly size?: number;
}) {
  return (
    <View style={{ alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm }}>
      <Image
        accessibilityIgnoresInvertColors
        source={brandLogo}
        style={{ width: size, height: size, borderRadius: size / 4 }}
      />
      <Text accessibilityRole="header" style={sharedStyles.title}>
        HuddleUp
      </Text>
      {subtitle ? (
        <Text style={[sharedStyles.subtitle, { textAlign: 'center' }]}>{subtitle}</Text>
      ) : null}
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
    <View
      style={[
        sharedStyles.panel,
        { backgroundColor: colors.surfaceDanger, borderColor: '#FECACA' },
      ]}
    >
      <Text style={sharedStyles.errorText}>{message}</Text>
      {onRetry ? <AppButton label="Try again" onPress={onRetry} variant="secondary" /> : null}
    </View>
  );
}

export function HelpText({ children }: { readonly children: string }) {
  return <Text style={sharedStyles.hint}>{children}</Text>;
}

export function StepList({
  steps,
}: {
  readonly steps: readonly { readonly title: string; readonly body: string }[];
}) {
  return (
    <View style={sharedStyles.stepList}>
      {steps.map((step, index) => (
        <View key={step.title} style={sharedStyles.stepRow}>
          <View style={sharedStyles.stepNumber}>
            <Text style={sharedStyles.stepNumberText}>{index + 1}</Text>
          </View>
          <View style={sharedStyles.stepBody}>
            <Text style={sharedStyles.stepTitle}>{step.title}</Text>
            <Text style={sharedStyles.hint}>{step.body}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export function SectionCard({
  title,
  children,
}: {
  readonly title: string;
  readonly children: ReactNode;
}) {
  return (
    <View style={sharedStyles.panel}>
      <Text style={{ color: colors.text, fontSize: 16, fontWeight: '700' }}>{title}</Text>
      {children}
    </View>
  );
}

export function Field({
  label,
  error,
  hint,
  ...inputProps
}: TextInputProps & {
  readonly label: string;
  readonly error?: string | undefined;
  readonly hint?: string | undefined;
}) {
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
      {hint ? <Text style={[sharedStyles.hint, { marginTop: spacing.xs }]}>{hint}</Text> : null}
      {error ? <Text style={sharedStyles.errorText}>{error}</Text> : null}
    </View>
  );
}

export function RolePicker({
  value,
  onChange,
  label = 'Role',
}: {
  readonly value: InvitableRole;
  readonly onChange: (role: InvitableRole) => void;
  readonly label?: string;
}) {
  return (
    <View>
      <Text style={sharedStyles.label}>{label}</Text>
      <View style={sharedStyles.roleGrid}>
        {INVITABLE_ROLES.map((role) => {
          const selected = value === role;
          return (
            <Pressable
              key={role}
              accessibilityRole="button"
              accessibilityLabel={roleLabel(role)}
              accessibilityState={{ selected }}
              onPress={() => {
                onChange(role);
              }}
              style={[sharedStyles.roleChip, selected ? sharedStyles.roleChipSelected : null]}
            >
              <Ionicons
                name={ROLE_ICONS[role]}
                size={20}
                color={selected ? colors.accent : colors.textMuted}
              />
              <Text style={sharedStyles.roleChipText}>{roleChipLabel(role)}</Text>
            </Pressable>
          );
        })}
      </View>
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
  icon,
}: {
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly loading?: boolean;
  readonly variant?: ButtonVariant;
  readonly icon?: keyof typeof Ionicons.glyphMap;
}) {
  const isPrimary = variant === 'primary';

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
        pressed && isPrimary ? sharedStyles.buttonPressed : null,
        pressed && variant === 'secondary' ? { backgroundColor: colors.surfaceMuted } : null,
        pressed && variant === 'danger' ? { opacity: 0.92 } : null,
        disabled === true || loading === true ? sharedStyles.buttonDisabled : null,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? '#FFFFFF' : colors.accent} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          {icon ? (
            <Ionicons
              name={icon}
              size={18}
              color={isPrimary ? '#FFFFFF' : variant === 'danger' ? colors.danger : colors.accent}
            />
          ) : null}
          <Text
            style={
              isPrimary
                ? sharedStyles.buttonText
                : variant === 'danger'
                  ? { ...sharedStyles.buttonTextSecondary, color: colors.danger }
                  : sharedStyles.buttonTextSecondary
            }
            numberOfLines={2}
          >
            {label}
          </Text>
        </View>
      )}
    </Pressable>
  );
}
