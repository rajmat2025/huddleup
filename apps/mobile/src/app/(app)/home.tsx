import { roleLabel } from '@huddleup/domain';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import {
  AccountBanner,
  AppButton,
  EmptyState,
  ErrorState,
  HelpText,
  LoadingState,
  Screen,
  ScreenScroll,
} from '@/components/ui';
import { Ionicons } from '@expo/vector-icons';
import { accountEmailLabel, hasLikelyEmailTypo } from '@/lib/account';
import { useActiveCircleStore } from '@/lib/active-circle-store';
import { useAuth } from '@/lib/auth-context';
import { listMyCircles } from '@/lib/circles-api';
import { friendlyQueryMessage } from '@/lib/errors';
import { getSupabaseClient } from '@/lib/supabase';
import { colors, sharedStyles } from '@/lib/theme';
import { useSignOut } from '@/lib/use-sign-out';

export default function HomeScreen() {
  const auth = useAuth();
  const { signOut, signingOut } = useSignOut();
  const activeCircleId = useActiveCircleStore((state) => state.activeCircleId);
  const setActiveCircleId = useActiveCircleStore((state) => state.setActiveCircleId);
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

  if (circlesQuery.isPending) {
    return (
      <Screen>
        <AccountBanner email={signedInEmail} onSignOut={signOut} signingOut={signingOut} />
        <LoadingState label="Loading your Circles…" />
      </Screen>
    );
  }

  if (circlesQuery.isError) {
    return (
      <Screen>
        <AccountBanner email={signedInEmail} onSignOut={signOut} signingOut={signingOut} />
        <ErrorState
          message={friendlyQueryMessage(circlesQuery.error)}
          onRetry={() => void circlesQuery.refetch()}
        />
        <HelpText>
          If you recently reset the local database, sign out (top right) and sign in again with a
          fresh email code.
        </HelpText>
      </Screen>
    );
  }

  const circles = circlesQuery.data;
  const emailLooksWrong = hasLikelyEmailTypo(signedInEmail);

  return (
    <Screen>
      <AccountBanner email={signedInEmail} onSignOut={signOut} signingOut={signingOut} />
      <ScreenScroll>
        <Text style={sharedStyles.subtitle}>Your Family Circles</Text>

        {emailLooksWrong ? (
          <View
            style={[
              sharedStyles.panel,
              { borderColor: colors.danger, backgroundColor: colors.surfaceDanger },
            ]}
          >
            <Text style={{ color: colors.danger, fontWeight: '700' }}>
              Check your email address
            </Text>
            <HelpText>
              {`${signedInEmail} looks like a typo (for example .comr instead of .com). Sign out and sign in again with the correct email to see your Circle.`}
            </HelpText>
          </View>
        ) : null}

        {circles.length === 0 ? (
          <>
            <EmptyState
              title="No Circles for this account"
              message="Create a Family Circle, or join one with a code from someone who invited you."
            />
            <AppButton
              label="Create a Circle"
              icon="add-circle-outline"
              onPress={() => {
                router.push('/(app)/create-circle');
              }}
            />
            <AppButton
              label="I have an invitation code"
              icon="ticket-outline"
              onPress={() => {
                router.push('/(app)/accept-invite');
              }}
              variant="secondary"
            />
          </>
        ) : (
          <>
            {circles.map((item) => {
              const isActive = activeCircleId === item.circle.id;
              return (
                <Pressable
                  key={item.circle.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Open ${item.circle.name}, ${roleLabel(item.role)}${
                    isActive ? ', active Circle' : ''
                  }`}
                  onPress={() => {
                    setActiveCircleId(item.circle.id);
                    router.push(`/(app)/circle/${item.circle.id}/today`);
                  }}
                  style={({ pressed }) => [
                    sharedStyles.panel,
                    isActive ? { borderColor: colors.activeBadge, borderWidth: 2 } : null,
                    pressed ? { opacity: 0.85 } : null,
                  ]}
                >
                  <View style={sharedStyles.row}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1 }}>
                      <Ionicons name="people-outline" size={22} color={colors.accent} />
                      <Text
                        style={{
                          color: colors.text,
                          fontSize: 18,
                          fontWeight: '600',
                          flexShrink: 1,
                        }}
                      >
                        {item.circle.name}
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={20} color={colors.textMuted} />
                  </View>
                  <Text style={sharedStyles.hint}>
                    Your role: {roleLabel(item.role)} · Tap to open
                  </Text>
                </Pressable>
              );
            })}

            <AppButton
              label="Create another Circle"
              icon="add-circle-outline"
              onPress={() => {
                router.push('/(app)/create-circle');
              }}
              variant="secondary"
            />

            <Pressable
              accessibilityRole="link"
              accessibilityLabel="Join another Circle with an invitation code"
              onPress={() => {
                router.push('/(app)/accept-invite');
              }}
              style={{ alignSelf: 'center', paddingVertical: 8 }}
            >
              <Text
                style={{
                  color: colors.accent,
                  fontSize: 14,
                  fontWeight: '600',
                  textAlign: 'center',
                }}
              >
                Join another Circle with a code
              </Text>
            </Pressable>
          </>
        )}

        <AppButton
          label="Edit your name"
          icon="create-outline"
          onPress={() => {
            router.push('/(app)/profile');
          }}
          variant="secondary"
        />
      </ScreenScroll>
    </Screen>
  );
}
