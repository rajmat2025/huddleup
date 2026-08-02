import { listTypeLabel } from '@huddleup/domain';
import { useQuery } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import {
  AppButton,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  ScreenScroll,
} from '@/components/ui';
import { Ionicons } from '@expo/vector-icons';
import { friendlyQueryMessage } from '@/lib/errors';
import { listCircleLists } from '@/lib/lists-api';
import { getSupabaseClient } from '@/lib/supabase';
import { colors, sharedStyles, spacing } from '@/lib/theme';

export default function ListsScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';

  const listsQuery = useQuery({
    queryKey: ['circle-lists', circleId],
    enabled: Boolean(circleId),
    queryFn: () => listCircleLists(getSupabaseClient(), circleId),
  });

  if (!circleId) {
    return (
      <Screen>
        <ErrorState message="That Circle link is not valid." />
      </Screen>
    );
  }

  if (listsQuery.isPending) {
    return (
      <Screen>
        <LoadingState label="Loading lists…" />
      </Screen>
    );
  }

  if (listsQuery.isError) {
    return (
      <Screen>
        <ErrorState
          message={friendlyQueryMessage(listsQuery.error)}
          onRetry={() => {
            void listsQuery.refetch();
          }}
        />
      </Screen>
    );
  }

  const lists = listsQuery.data;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Lists' }} />
      <ScreenScroll>
        {lists.length === 0 ? (
          <EmptyState title="No lists yet" message="Create a shopping or checklist list." />
        ) : (
          lists.map((list) => (
            <Pressable
              key={list.id}
              accessibilityRole="button"
              onPress={() => {
                router.push(`/(app)/circle/${circleId}/lists/${list.id}`);
              }}
              style={({ pressed }) => [sharedStyles.panel, pressed ? { opacity: 0.85 } : null]}
            >
              <View style={sharedStyles.row}>
                <Ionicons
                  name={list.shopping_now_active ? 'cart' : 'list-outline'}
                  size={20}
                  color={list.shopping_now_active ? colors.activeBadge : colors.accent}
                />
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600', flex: 1 }}>
                  {list.name}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </View>
              <Text style={sharedStyles.hint}>
                {listTypeLabel(list.list_type)}
                {list.shopping_now_active ? ' · Shopping now' : ''}
                {list.pinned ? ' · Pinned' : ''}
              </Text>
            </Pressable>
          ))
        )}

        <View style={{ gap: spacing.sm }}>
          <AppButton
            label="New list"
            icon="add-circle-outline"
            onPress={() => {
              router.push(`/(app)/circle/${circleId}/lists/create`);
            }}
          />
          <AppButton
            label="Back to Today"
            icon="today-outline"
            variant="secondary"
            onPress={() => {
              router.push(`/(app)/circle/${circleId}/today`);
            }}
          />
        </View>
      </ScreenScroll>
    </Screen>
  );
}
