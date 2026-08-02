import { formatCompletedBy } from '@huddleup/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import {
  AppButton,
  EmptyState,
  ErrorState,
  Field,
  LoadingState,
  Screen,
  ScreenScroll,
  SectionCard,
} from '@/components/ui';
import { Ionicons } from '@expo/vector-icons';
import { friendlyQueryMessage } from '@/lib/errors';
import {
  countPendingMutations,
  enqueueOfflineMutation,
  replayOfflineMutations,
} from '@/lib/offline-queue';
import {
  createListItem,
  getListWithItems,
  ListsApiError,
  setShoppingNow,
  toggleListItem,
} from '@/lib/lists-api';
import { getSupabaseClient } from '@/lib/supabase';
import { colors, sharedStyles } from '@/lib/theme';

export default function ListDetailScreen() {
  const params = useLocalSearchParams<{ id?: string; listId?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';
  const listId = typeof params.listId === 'string' ? params.listId : '';
  const queryClient = useQueryClient();

  const [newItemTitle, setNewItemTitle] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingSync, setPendingSync] = useState(0);

  useEffect(() => {
    void (async () => {
      await replayOfflineMutations(circleId);
      setPendingSync(await countPendingMutations(circleId));
    })();
  }, [circleId]);

  const listQuery = useQuery({
    queryKey: ['list', listId],
    enabled: Boolean(listId),
    queryFn: () => getListWithItems(getSupabaseClient(), listId),
  });

  const invalidateList = async () => {
    await queryClient.invalidateQueries({ queryKey: ['list', listId] });
    await queryClient.invalidateQueries({ queryKey: ['circle-lists', circleId] });
    await queryClient.invalidateQueries({ queryKey: ['shopping-now', circleId] });
  };

  const addItemMutation = useMutation({
    mutationFn: async () =>
      createListItem(getSupabaseClient(), {
        listId,
        title: newItemTitle.trim(),
      }),
    onSuccess: async () => {
      setNewItemTitle('');
      setActionError(null);
      await invalidateList();
    },
    onError: async (error) => {
      const isNetwork =
        error instanceof ListsApiError &&
        (error.code === 'query_failed' || error.message.toLowerCase().includes('connection'));

      if (isNetwork && circleId && newItemTitle.trim().length > 0) {
        await enqueueOfflineMutation({
          id: crypto.randomUUID(),
          circleId,
          kind: 'create_list_item',
          payload: { listId, title: newItemTitle.trim() },
        });
        setPendingSync(await countPendingMutations(circleId));
        setNewItemTitle('');
        return;
      }

      setActionError(
        error instanceof ListsApiError
          ? error.message
          : 'Could not add that item. Please try again.',
      );
    },
  });

  const toggleMutation = useMutation({
    mutationFn: async (input: { itemId: string; completed: boolean; expectedVersion: number }) =>
      toggleListItem(getSupabaseClient(), input),
    onMutate: async (input) => {
      setActionError(null);
      await queryClient.cancelQueries({ queryKey: ['list', listId] });
      const previous = queryClient.getQueryData(['list', listId]);
      queryClient.setQueryData(['list', listId], (current: typeof listQuery.data) => {
        if (!current) {
          return current;
        }
        return {
          ...current,
          items: current.items.map((entry) =>
            entry.item.id === input.itemId
              ? {
                  ...entry,
                  item: {
                    ...entry.item,
                    completed_at: input.completed ? new Date().toISOString() : null,
                    version: entry.item.version + 1,
                  },
                }
              : entry,
          ),
        };
      });
      return { previous };
    },
    onError: async (error, input, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['list', listId], context.previous);
      }

      const isNetwork =
        error instanceof ListsApiError &&
        (error.code === 'query_failed' || error.message.toLowerCase().includes('connection'));

      if (isNetwork && circleId) {
        await enqueueOfflineMutation({
          id: crypto.randomUUID(),
          circleId,
          kind: 'toggle_list_item',
          payload: {
            itemId: input.itemId,
            completed: input.completed,
            expectedVersion: input.expectedVersion,
          },
        });
        setPendingSync(await countPendingMutations(circleId));
        return;
      }

      if (error instanceof ListsApiError && error.code === 'version_conflict') {
        setActionError('Someone else changed this list. Refreshing…');
        await invalidateList();
        return;
      }

      setActionError(
        error instanceof ListsApiError
          ? error.message
          : 'Could not update that item. Please try again.',
      );
    },
    onSuccess: async () => {
      await invalidateList();
    },
  });

  const shoppingNowMutation = useMutation({
    mutationFn: async (active: boolean) => setShoppingNow(getSupabaseClient(), listId, active),
    onSuccess: async () => {
      setActionError(null);
      await invalidateList();
    },
    onError: (error) => {
      setActionError(
        error instanceof ListsApiError
          ? error.message
          : 'Could not update shopping mode. Please try again.',
      );
    },
  });

  if (!circleId || !listId) {
    return (
      <Screen>
        <ErrorState message="That list link is not valid." />
      </Screen>
    );
  }

  if (listQuery.isPending) {
    return (
      <Screen>
        <LoadingState label="Opening list…" />
      </Screen>
    );
  }

  if (listQuery.isError) {
    return (
      <Screen>
        <ErrorState
          message={friendlyQueryMessage(listQuery.error)}
          onRetry={() => {
            void listQuery.refetch();
          }}
        />
      </Screen>
    );
  }

  const details = listQuery.data;
  if (!details) {
    return (
      <Screen>
        <ErrorState message="This list was not found or you do not have access." />
      </Screen>
    );
  }

  const { list, items } = details;
  const openItems = items.filter((entry) => entry.item.completed_at === null);
  const doneItems = items.filter((entry) => entry.item.completed_at !== null);

  return (
    <Screen>
      <Stack.Screen options={{ title: list.name }} />
      <ScreenScroll>
        {list.shopping_now_active ? (
          <View style={[sharedStyles.panel, { borderColor: colors.activeBadge, borderWidth: 2 }]}>
            <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700' }}>
              SHOPPING NOW
            </Text>
            <Text style={sharedStyles.hint}>This list is highlighted on Today.</Text>
          </View>
        ) : null}

        {pendingSync > 0 ? (
          <Text style={sharedStyles.hint}>
            {pendingSync} change{pendingSync === 1 ? '' : 's'} waiting to sync.
          </Text>
        ) : null}

        {actionError ? <Text style={sharedStyles.errorText}>{actionError}</Text> : null}

        <SectionCard title="Add item">
          <Field
            label="Item"
            value={newItemTitle}
            onChangeText={setNewItemTitle}
            placeholder="Milk"
          />
          <AppButton
            label="Add to list"
            icon="add-outline"
            loading={addItemMutation.isPending}
            onPress={() => {
              if (newItemTitle.trim().length > 0) {
                addItemMutation.mutate();
              }
            }}
          />
        </SectionCard>

        <AppButton
          label={list.shopping_now_active ? 'Stop shopping now' : 'Start shopping now'}
          icon="cart-outline"
          variant={list.shopping_now_active ? 'secondary' : 'primary'}
          loading={shoppingNowMutation.isPending}
          onPress={() => {
            shoppingNowMutation.mutate(!list.shopping_now_active);
          }}
        />

        <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>To get</Text>
        {openItems.length === 0 ? (
          <EmptyState title="All done" message="Every item on this list is checked off." />
        ) : (
          openItems.map(({ item }) => (
            <Pressable
              key={item.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: false }}
              onPress={() => {
                toggleMutation.mutate({
                  itemId: item.id,
                  completed: true,
                  expectedVersion: item.version,
                });
              }}
              style={({ pressed }) => [sharedStyles.panel, pressed ? { opacity: 0.85 } : null]}
            >
              <View style={sharedStyles.row}>
                <Ionicons name="square-outline" size={22} color={colors.accent} />
                <Text style={{ color: colors.text, fontSize: 16, flex: 1 }}>{item.title}</Text>
              </View>
              {item.quantity ? (
                <Text style={sharedStyles.hint}>
                  {item.quantity}
                  {item.unit ? ` ${item.unit}` : ''}
                </Text>
              ) : null}
            </Pressable>
          ))
        )}

        {doneItems.length > 0 ? (
          <>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>Done</Text>
            {doneItems.map(({ item, completedByDisplayName }) => {
              const checkedLabel = formatCompletedBy(completedByDisplayName, item.completed_at);
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: true }}
                  onPress={() => {
                    toggleMutation.mutate({
                      itemId: item.id,
                      completed: false,
                      expectedVersion: item.version,
                    });
                  }}
                  style={({ pressed }) => [sharedStyles.panel, pressed ? { opacity: 0.85 } : null]}
                >
                  <View style={sharedStyles.row}>
                    <Ionicons name="checkbox" size={22} color={colors.textMuted} />
                    <Text
                      style={{
                        color: colors.textMuted,
                        fontSize: 16,
                        flex: 1,
                        textDecorationLine: 'line-through',
                      }}
                    >
                      {item.title}
                    </Text>
                  </View>
                  {checkedLabel ? <Text style={sharedStyles.hint}>{checkedLabel}</Text> : null}
                </Pressable>
              );
            })}
          </>
        ) : null}

        <AppButton
          label="Back to lists"
          variant="secondary"
          onPress={() => {
            router.back();
          }}
        />
      </ScreenScroll>
    </Screen>
  );
}
