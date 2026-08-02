import { formatDueDate, isTaskOpen, taskPriorityLabel } from '@huddleup/domain';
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
import { listOpenTasks } from '@/lib/tasks-api';
import { getSupabaseClient } from '@/lib/supabase';
import { colors, sharedStyles, spacing } from '@/lib/theme';

function defaultTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export default function TasksScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';
  const timezone = defaultTimezone();

  const tasksQuery = useQuery({
    queryKey: ['open-tasks', circleId],
    enabled: Boolean(circleId),
    queryFn: () => listOpenTasks(getSupabaseClient(), circleId),
  });

  if (!circleId) {
    return (
      <Screen>
        <ErrorState message="That Circle link is not valid." />
      </Screen>
    );
  }

  if (tasksQuery.isPending) {
    return (
      <Screen>
        <LoadingState label="Loading tasks…" />
      </Screen>
    );
  }

  if (tasksQuery.isError) {
    return (
      <Screen>
        <ErrorState
          message={friendlyQueryMessage(tasksQuery.error)}
          onRetry={() => {
            void tasksQuery.refetch();
          }}
        />
      </Screen>
    );
  }

  const tasks = tasksQuery.data;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Tasks & chores' }} />
      <ScreenScroll>
        {tasks.length === 0 ? (
          <EmptyState title="Nothing on the list" message="Add a task or chore for your Circle." />
        ) : (
          tasks.map((task) => (
            <Pressable
              key={task.id}
              accessibilityRole="button"
              onPress={() => {
                router.push(`/(app)/circle/${circleId}/tasks/${task.id}`);
              }}
              style={({ pressed }) => [sharedStyles.panel, pressed ? { opacity: 0.85 } : null]}
            >
              <View style={sharedStyles.row}>
                <Ionicons
                  name={isTaskOpen(task.status) ? 'checkbox-outline' : 'checkmark-circle'}
                  size={20}
                  color={colors.accent}
                />
                <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600', flex: 1 }}>
                  {task.title}
                </Text>
                <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
              </View>
              <Text style={sharedStyles.hint}>
                {formatDueDate(task.due_at, timezone)} · {taskPriorityLabel(task.priority)}
              </Text>
            </Pressable>
          ))
        )}

        <View style={{ gap: spacing.sm }}>
          <AppButton
            label="Add task or chore"
            icon="add-circle-outline"
            onPress={() => {
              router.push(`/(app)/circle/${circleId}/tasks/create`);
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
