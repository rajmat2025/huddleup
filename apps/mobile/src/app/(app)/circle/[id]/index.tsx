import {
  canManageMembers,
  formatMemberPresence,
  isMemberOnline,
  roleLabel,
  type InvitableRole,
} from '@huddleup/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, Text, View } from 'react-native';

import {
  AppButton,
  EmptyState,
  ErrorState,
  LoadingState,
  RolePicker,
  Screen,
} from '@/components/ui';
import { useActiveCircleStore } from '@/lib/active-circle-store';
import { useAuth } from '@/lib/auth-context';
import {
  changeMemberRole,
  CirclesApiError,
  getCircle,
  getMyMembership,
  listCircleMembers,
  removeCircleMember,
} from '@/lib/circles-api';
import { friendlyQueryMessage } from '@/lib/errors';
import { getSupabaseClient } from '@/lib/supabase';
import { colors, sharedStyles, spacing } from '@/lib/theme';

export default function CircleDetailScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';
  const auth = useAuth();
  const queryClient = useQueryClient();
  const setActiveCircleId = useActiveCircleStore((state) => state.setActiveCircleId);
  const [actionError, setActionError] = useState<string | null>(null);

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

  const membershipQuery = useQuery({
    queryKey: ['my-membership', circleId, auth.userId],
    enabled: Boolean(circleId && auth.userId),
    queryFn: async () => {
      if (!auth.userId) {
        return null;
      }
      return getMyMembership(getSupabaseClient(), circleId, auth.userId);
    },
  });

  const membersQuery = useQuery({
    queryKey: ['circle-members', circleId],
    enabled: Boolean(circleId),
    queryFn: () => listCircleMembers(getSupabaseClient(), circleId),
    refetchInterval: 60_000,
  });

  const invalidateMembers = async () => {
    await queryClient.invalidateQueries({ queryKey: ['circle-members', circleId] });
    await queryClient.invalidateQueries({ queryKey: ['my-circles', auth.userId] });
  };

  const roleMutation = useMutation({
    mutationFn: async (input: { memberId: string; role: InvitableRole }) =>
      changeMemberRole(getSupabaseClient(), input.memberId, input.role),
    onSuccess: async () => {
      setActionError(null);
      await invalidateMembers();
    },
    onError: (error) => {
      setActionError(
        error instanceof CirclesApiError
          ? error.message
          : 'Could not update that role. Please try again.',
      );
    },
  });

  const removeMutation = useMutation({
    mutationFn: async (memberId: string) => removeCircleMember(getSupabaseClient(), memberId),
    onSuccess: async () => {
      setActionError(null);
      await invalidateMembers();
    },
    onError: (error) => {
      setActionError(
        error instanceof CirclesApiError
          ? error.message
          : 'Could not remove that person. Please try again.',
      );
    },
  });

  const myRole = membershipQuery.data?.role;
  const canManage = myRole ? canManageMembers(myRole) : false;
  const circleName = circleQuery.data?.name ?? 'Circle';

  const permissionDenied = useMemo(() => {
    if (circleQuery.isSuccess && circleQuery.data === null) {
      return true;
    }
    if (membershipQuery.isSuccess && membershipQuery.data === null && circleQuery.data === null) {
      return true;
    }
    return false;
  }, [circleQuery.data, circleQuery.isSuccess, membershipQuery.data, membershipQuery.isSuccess]);

  if (!circleId) {
    return (
      <Screen>
        <ErrorState message="That Circle link is not valid." />
      </Screen>
    );
  }

  if (circleQuery.isPending || membershipQuery.isPending || membersQuery.isPending) {
    return (
      <Screen>
        <LoadingState label="Opening Circle…" />
      </Screen>
    );
  }

  if (permissionDenied) {
    return (
      <Screen>
        <ErrorState
          message="You do not have access to this Circle. It may have been removed, or your invitation may no longer be valid."
          onRetry={() => {
            router.replace('/(app)/home');
          }}
        />
      </Screen>
    );
  }

  if (circleQuery.isError || membersQuery.isError) {
    return (
      <Screen>
        <ErrorState
          message={friendlyQueryMessage(circleQuery.error ?? membersQuery.error)}
          onRetry={() => {
            void circleQuery.refetch();
            void membersQuery.refetch();
          }}
        />
      </Screen>
    );
  }

  const members = membersQuery.data;

  return (
    <Screen>
      <Stack.Screen options={{ title: circleName }} />
      <ScrollView contentContainerStyle={{ padding: spacing.xl, gap: spacing.md }}>
        <View style={sharedStyles.panel}>
          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700' }}>
            ACTIVE CIRCLE
          </Text>
          <Text
            accessibilityRole="header"
            style={{ color: colors.text, fontSize: 22, fontWeight: '700' }}
          >
            {circleName}
          </Text>
          {myRole ? <Text style={sharedStyles.hint}>Your role: {roleLabel(myRole)}</Text> : null}
        </View>

        {actionError ? <Text style={sharedStyles.errorText}>{actionError}</Text> : null}

        <View style={{ gap: spacing.sm }}>
          <AppButton
            label="Open Today"
            icon="today-outline"
            onPress={() => {
              router.push(`/(app)/circle/${circleId}/today`);
            }}
          />
          <AppButton
            label="Open calendar"
            icon="calendar-outline"
            variant="secondary"
            onPress={() => {
              router.push(`/(app)/circle/${circleId}/calendar`);
            }}
          />
          <AppButton
            label="Tasks & chores"
            icon="checkbox-outline"
            variant="secondary"
            onPress={() => {
              router.push(`/(app)/circle/${circleId}/tasks`);
            }}
          />
          <AppButton
            label="Lists"
            icon="list-outline"
            variant="secondary"
            onPress={() => {
              router.push(`/(app)/circle/${circleId}/lists`);
            }}
          />
        </View>

        {canManage ? (
          <View style={{ gap: spacing.sm }}>
            <AppButton
              label="Invite someone"
              icon="person-add-outline"
              onPress={() => {
                router.push(`/(app)/circle/${circleId}/invite`);
              }}
            />
            <AppButton
              label="Add a managed child"
              icon="happy-outline"
              onPress={() => {
                router.push(`/(app)/circle/${circleId}/managed-child`);
              }}
              variant="secondary"
            />
          </View>
        ) : null}

        <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>Members</Text>

        {members.length === 0 ? (
          <EmptyState
            title="No members to show"
            message={
              myRole === 'guest'
                ? 'As a guest you can see your own membership only.'
                : 'This Circle has no active members yet.'
            }
          />
        ) : (
          members.map(({ member, displayName, profile }) => {
            const isSelf = member.user_id !== null && member.user_id === auth.userId;
            const isOwner = member.role === 'owner';
            const canEdit = canManage && !isSelf && !isOwner && member.role !== 'child';
            const online = profile ? isMemberOnline(profile.last_seen_at) : false;
            const presenceLabel =
              member.user_id && profile
                ? formatMemberPresence(profile.last_seen_at)
                : member.managed_display_name
                  ? 'Managed profile — no app'
                  : null;

            return (
              <View key={member.id} style={sharedStyles.panel}>
                <View style={sharedStyles.row}>
                  {member.user_id ? (
                    <View
                      style={{
                        width: 10,
                        height: 10,
                        borderRadius: 5,
                        backgroundColor: online ? colors.activeBadge : colors.textMuted,
                        opacity: online ? 1 : 0.45,
                      }}
                    />
                  ) : null}
                  <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600', flex: 1 }}>
                    {displayName}
                    {isSelf ? ' (you)' : ''}
                  </Text>
                </View>
                <Text style={sharedStyles.hint}>{roleLabel(member.role)}</Text>
                {presenceLabel ? <Text style={sharedStyles.hint}>{presenceLabel}</Text> : null}

                {canEdit ? (
                  <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
                    <RolePicker
                      label="Change role"
                      value={member.role as InvitableRole}
                      onChange={(role) => {
                        roleMutation.mutate({ memberId: member.id, role });
                      }}
                    />
                    <AppButton
                      label="Remove from Circle"
                      variant="danger"
                      icon="person-remove-outline"
                      onPress={() => {
                        Alert.alert(
                          'Remove from Circle?',
                          `${displayName} will lose access immediately.`,
                          [
                            { text: 'Cancel', style: 'cancel' },
                            {
                              text: 'Remove',
                              style: 'destructive',
                              onPress: () => {
                                removeMutation.mutate(member.id);
                              },
                            },
                          ],
                        );
                      }}
                    />
                  </View>
                ) : null}
              </View>
            );
          })
        )}

        <AppButton
          label="Back to your Circles"
          onPress={() => {
            router.replace('/(app)/home');
          }}
          variant="secondary"
        />
      </ScrollView>
    </Screen>
  );
}
