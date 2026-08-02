import { eventTypeLabel, formatDueDate, formatEventTimeRange } from '@huddleup/domain';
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
import { getNextEvent, listTodayEvents } from '@/lib/events-api';
import { friendlyQueryMessage } from '@/lib/errors';
import { getActiveShoppingList } from '@/lib/lists-api';
import { listDueTasks } from '@/lib/tasks-api';
import { getSupabaseClient } from '@/lib/supabase';
import { colors, sharedStyles, spacing } from '@/lib/theme';

function defaultTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export default function TodayScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';
  const timezone = defaultTimezone();

  const todayQuery = useQuery({
    queryKey: ['today-events', circleId],
    enabled: Boolean(circleId),
    queryFn: () => listTodayEvents(getSupabaseClient(), circleId, timezone),
  });

  const nextQuery = useQuery({
    queryKey: ['next-event', circleId],
    enabled: Boolean(circleId),
    queryFn: () => getNextEvent(getSupabaseClient(), circleId),
  });

  const dueTasksQuery = useQuery({
    queryKey: ['due-tasks', circleId],
    enabled: Boolean(circleId),
    queryFn: () => listDueTasks(getSupabaseClient(), circleId, timezone),
  });

  const shoppingNowQuery = useQuery({
    queryKey: ['shopping-now', circleId],
    enabled: Boolean(circleId),
    queryFn: () => getActiveShoppingList(getSupabaseClient(), circleId),
  });

  if (!circleId) {
    return (
      <Screen>
        <ErrorState message="That Circle link is not valid." />
      </Screen>
    );
  }

  if (
    todayQuery.isPending ||
    nextQuery.isPending ||
    dueTasksQuery.isPending ||
    shoppingNowQuery.isPending
  ) {
    return (
      <Screen>
        <LoadingState label="Loading Today…" />
      </Screen>
    );
  }

  if (
    todayQuery.isError ||
    nextQuery.isError ||
    dueTasksQuery.isError ||
    shoppingNowQuery.isError
  ) {
    return (
      <Screen>
        <ErrorState
          message={friendlyQueryMessage(
            todayQuery.error ?? nextQuery.error ?? dueTasksQuery.error ?? shoppingNowQuery.error,
          )}
          onRetry={() => {
            void todayQuery.refetch();
            void nextQuery.refetch();
            void dueTasksQuery.refetch();
            void shoppingNowQuery.refetch();
          }}
        />
      </Screen>
    );
  }

  const todayEvents = todayQuery.data;
  const nextEvent = nextQuery.data;
  const dueTasks = dueTasksQuery.data;
  const shoppingNow = shoppingNowQuery.data;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Today' }} />
      <ScreenScroll>
        {nextEvent ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              router.push(`/(app)/circle/${circleId}/event/${nextEvent.id}`);
            }}
            style={({ pressed }) => [
              sharedStyles.panel,
              { borderColor: colors.activeBadge, borderWidth: 2 },
              pressed ? { opacity: 0.85 } : null,
            ]}
          >
            <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700' }}>
              NEXT UP
            </Text>
            <Text style={{ color: colors.text, fontSize: 20, fontWeight: '700' }}>
              {nextEvent.title}
            </Text>
            <Text style={sharedStyles.hint}>
              {formatEventTimeRange(
                nextEvent.starts_at,
                nextEvent.ends_at,
                nextEvent.all_day,
                nextEvent.timezone,
              )}
            </Text>
            <Text style={sharedStyles.hint}>{eventTypeLabel(nextEvent.event_type)}</Text>
          </Pressable>
        ) : (
          <EmptyState
            title="Nothing scheduled yet"
            message="Create an event or appointment to see it here."
          />
        )}

        {shoppingNow ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              router.push(`/(app)/circle/${circleId}/lists/${shoppingNow.id}`);
            }}
            style={({ pressed }) => [
              sharedStyles.panel,
              { borderColor: colors.activeBadge, borderWidth: 2 },
              pressed ? { opacity: 0.85 } : null,
            ]}
          >
            <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700' }}>
              SHOPPING NOW
            </Text>
            <Text style={{ color: colors.text, fontSize: 18, fontWeight: '700' }}>
              {shoppingNow.name}
            </Text>
            <Text style={sharedStyles.hint}>Tap to open the active list.</Text>
          </Pressable>
        ) : null}

        {dueTasks.length > 0 ? (
          <>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>Due today</Text>
            {dueTasks.map((task) => (
              <Pressable
                key={task.id}
                accessibilityRole="button"
                onPress={() => {
                  router.push(`/(app)/circle/${circleId}/tasks/${task.id}`);
                }}
                style={({ pressed }) => [sharedStyles.panel, pressed ? { opacity: 0.85 } : null]}
              >
                <View style={sharedStyles.row}>
                  <Ionicons name="checkbox-outline" size={20} color={colors.accent} />
                  <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600', flex: 1 }}>
                    {task.title}
                  </Text>
                  <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
                </View>
                <Text style={sharedStyles.hint}>{formatDueDate(task.due_at, timezone)}</Text>
              </Pressable>
            ))}
          </>
        ) : null}

        <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>Today</Text>

        {todayEvents.length === 0 ? (
          <EmptyState title="Clear calendar today" message="Enjoy the free time together." />
        ) : (
          todayEvents.map((event) => (
            <Pressable
              key={event.id}
              accessibilityRole="button"
              onPress={() => {
                router.push(`/(app)/circle/${circleId}/event/${event.id}`);
              }}
              style={({ pressed }) => [sharedStyles.panel, pressed ? { opacity: 0.85 } : null]}
            >
              <View style={sharedStyles.row}>
                <Ionicons name="calendar-outline" size={20} color={colors.accent} />
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600', flex: 1 }}>
                  {event.title}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </View>
              <Text style={sharedStyles.hint}>
                {formatEventTimeRange(
                  event.starts_at,
                  event.ends_at,
                  event.all_day,
                  event.timezone,
                )}
              </Text>
            </Pressable>
          ))
        )}

        <View style={{ gap: spacing.sm }}>
          <AppButton
            label="Add event or appointment"
            icon="add-circle-outline"
            onPress={() => {
              router.push(`/(app)/circle/${circleId}/event/create`);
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
          <AppButton
            label="Open calendar"
            icon="calendar-outline"
            variant="secondary"
            onPress={() => {
              router.push(`/(app)/circle/${circleId}/calendar`);
            }}
          />
          <AppButton
            label="Circle settings"
            icon="people-outline"
            variant="secondary"
            onPress={() => {
              router.push(`/(app)/circle/${circleId}`);
            }}
          />
        </View>
      </ScreenScroll>
    </Screen>
  );
}
