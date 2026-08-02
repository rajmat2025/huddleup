import { roleLabel } from '@huddleup/domain';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Pressable, ScrollView, Text, View } from 'react-native';

import { AppButton, EmptyState, ErrorState, LoadingState, Screen } from '@/components/ui';
import { useActiveCircleStore } from '@/lib/active-circle-store';
import { useAuth } from '@/lib/auth-context';
import { listMyCircles } from '@/lib/circles-api';
import { friendlyQueryMessage } from '@/lib/errors';
import { getSupabaseClient } from '@/lib/supabase';
import { colors, sharedStyles, spacing } from '@/lib/theme';

export default function HomeScreen() {
  const auth = useAuth();
  const activeCircleId = useActiveCircleStore((state) => state.activeCircleId);
  const setActiveCircleId = useActiveCircleStore((state) => state.setActiveCircleId);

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
        <LoadingState label="Loading your Circles…" />
      </Screen>
    );
  }

  if (circlesQuery.isError) {
    return (
      <Screen>
        <ErrorState
          message={friendlyQueryMessage(circlesQuery.error)}
          onRetry={() => void circlesQuery.refetch()}
        />
      </Screen>
    );
  }

  const circles = circlesQuery.data;

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.md }}>
        <Text style={sharedStyles.subtitle}>
          Signed in as {auth.profile?.display_name ?? 'family member'}
        </Text>

        {circles.length === 0 ? (
          <EmptyState
            title="No Circles yet"
            message="Create a Family Circle to start sharing calendars, lists, and memories."
          />
        ) : (
          circles.map((item) => {
            const isActive = activeCircleId === item.circle.id;
            return (
              <Pressable
                key={item.circle.id}
                accessibilityRole="button"
                accessibilityLabel={`${item.circle.name}, ${roleLabel(item.role)}${
                  isActive ? ', active Circle' : ''
                }`}
                onPress={() => {
                  setActiveCircleId(item.circle.id);
                  router.push(`/(app)/circle/${item.circle.id}`);
                }}
                style={({ pressed }) => [
                  sharedStyles.panel,
                  isActive ? { borderColor: colors.activeBadge, borderWidth: 1 } : null,
                  pressed ? { opacity: 0.85 } : null,
                ]}
              >
                <View style={sharedStyles.row}>
                  <Text style={{ color: colors.text, fontSize: 18, fontWeight: '600', flex: 1 }}>
                    {item.circle.name}
                  </Text>
                  {isActive ? (
                    <Text style={{ color: colors.success, fontSize: 12, fontWeight: '700' }}>
                      ACTIVE
                    </Text>
                  ) : null}
                </View>
                <Text style={sharedStyles.hint}>Your role: {roleLabel(item.role)}</Text>
              </Pressable>
            );
          })
        )}

        <AppButton
          label="Create a Circle"
          onPress={() => {
            router.push('/(app)/create-circle');
          }}
        />
        <AppButton
          label="Accept an invitation"
          onPress={() => {
            router.push('/(app)/accept-invite');
          }}
          variant="secondary"
        />
        <AppButton
          label="Edit your name"
          onPress={() => {
            router.push('/(app)/profile');
          }}
          variant="secondary"
        />
        <AppButton
          label="Sign out"
          onPress={() => {
            void auth.signOut().then(() => {
              router.replace('/(auth)/sign-in');
            });
          }}
          variant="danger"
        />
      </ScrollView>
    </Screen>
  );
}
