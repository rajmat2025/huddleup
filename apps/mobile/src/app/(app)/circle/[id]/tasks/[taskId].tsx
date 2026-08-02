import { formatDueDate, isTaskOpen, taskPriorityLabel, taskStatusLabel } from '@huddleup/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import {
  AppButton,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  ScreenScroll,
  SectionCard,
} from '@/components/ui';
import { friendlyQueryMessage } from '@/lib/errors';
import { listCircleMembers } from '@/lib/circles-api';
import {
  countPendingMutations,
  enqueueOfflineMutation,
  replayOfflineMutations,
} from '@/lib/offline-queue';
import { completeTask, getTaskWithDetails, TasksApiError } from '@/lib/tasks-api';
import { getSupabaseClient } from '@/lib/supabase';
import { colors, sharedStyles, spacing } from '@/lib/theme';

function defaultTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export default function TaskDetailScreen() {
  const params = useLocalSearchParams<{ id?: string; taskId?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';
  const taskId = typeof params.taskId === 'string' ? params.taskId : '';
  const queryClient = useQueryClient();
  const timezone = defaultTimezone();
  const [actionError, setActionError] = useState<string | null>(null);
  const [pendingSync, setPendingSync] = useState(0);

  useEffect(() => {
    void (async () => {
      await replayOfflineMutations(circleId);
      setPendingSync(await countPendingMutations(circleId));
    })();
  }, [circleId]);

  const taskQuery = useQuery({
    queryKey: ['task', taskId],
    enabled: Boolean(taskId),
    queryFn: () => getTaskWithDetails(getSupabaseClient(), taskId),
  });

  const membersQuery = useQuery({
    queryKey: ['circle-members', circleId],
    enabled: Boolean(circleId),
    queryFn: () => listCircleMembers(getSupabaseClient(), circleId),
  });

  const completeMutation = useMutation({
    mutationFn: async () => completeTask(getSupabaseClient(), taskId),
    onMutate: async () => {
      setActionError(null);
      await queryClient.cancelQueries({ queryKey: ['task', taskId] });
      const previous = queryClient.getQueryData(['task', taskId]);
      queryClient.setQueryData(['task', taskId], (current: typeof taskQuery.data) => {
        if (!current) {
          return current;
        }
        return {
          ...current,
          task: {
            ...current.task,
            status: 'completed' as const,
            completed_at: new Date().toISOString(),
          },
        };
      });
      return { previous };
    },
    onError: async (error, _vars, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['task', taskId], context.previous);
      }

      const isNetwork =
        error instanceof TasksApiError &&
        (error.code === 'query_failed' || error.message.toLowerCase().includes('connection'));

      if (isNetwork && circleId) {
        await enqueueOfflineMutation({
          id: crypto.randomUUID(),
          circleId,
          kind: 'complete_task',
          payload: { taskId },
        });
        setPendingSync(await countPendingMutations(circleId));
        return;
      }

      setActionError(
        error instanceof TasksApiError
          ? error.message
          : 'Could not complete that task. Please try again.',
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['task', taskId] });
      await queryClient.invalidateQueries({ queryKey: ['open-tasks', circleId] });
      await queryClient.invalidateQueries({ queryKey: ['due-tasks', circleId] });
    },
  });

  if (!circleId || !taskId) {
    return (
      <Screen>
        <ErrorState message="That task link is not valid." />
      </Screen>
    );
  }

  if (taskQuery.isPending) {
    return (
      <Screen>
        <LoadingState label="Opening task…" />
      </Screen>
    );
  }

  if (taskQuery.isError) {
    return (
      <Screen>
        <ErrorState
          message={friendlyQueryMessage(taskQuery.error)}
          onRetry={() => {
            void taskQuery.refetch();
          }}
        />
      </Screen>
    );
  }

  const details = taskQuery.data;
  if (!details) {
    return (
      <Screen>
        <ErrorState message="This task was not found or you do not have access." />
      </Screen>
    );
  }

  const { task, activity, assignees } = details;
  const canComplete = isTaskOpen(task.status);
  const assigneeNames = assignees
    .map((row) => membersQuery.data?.find(({ member }) => member.id === row.member_id)?.displayName)
    .filter((name): name is string => typeof name === 'string' && name.length > 0);

  return (
    <Screen>
      <Stack.Screen options={{ title: task.title }} />
      <ScreenScroll>
        <View style={sharedStyles.panel}>
          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700' }}>
            {taskStatusLabel(task.status).toUpperCase()}
          </Text>
          <Text style={{ color: colors.text, fontSize: 22, fontWeight: '700' }}>{task.title}</Text>
          {task.description ? <Text style={sharedStyles.hint}>{task.description}</Text> : null}
          <Text style={sharedStyles.hint}>
            {formatDueDate(task.due_at, timezone)} · {taskPriorityLabel(task.priority)}
          </Text>
          {assigneeNames.length > 0 ? (
            <Text style={sharedStyles.hint}>Assigned to {assigneeNames.join(', ')}</Text>
          ) : null}
        </View>

        {pendingSync > 0 ? (
          <Text style={sharedStyles.hint}>
            {pendingSync} change{pendingSync === 1 ? '' : 's'} waiting to sync.
          </Text>
        ) : null}

        {actionError ? <Text style={sharedStyles.errorText}>{actionError}</Text> : null}

        {canComplete ? (
          <AppButton
            label="Mark complete"
            icon="checkmark-circle-outline"
            loading={completeMutation.isPending}
            onPress={() => {
              completeMutation.mutate();
            }}
          />
        ) : null}

        <SectionCard title="History">
          {activity.length === 0 ? (
            <EmptyState title="No history yet" message="Completions and rotations appear here." />
          ) : (
            <View style={{ gap: spacing.sm }}>
              {activity.map((entry) => (
                <View key={entry.id} style={sharedStyles.panel}>
                  <Text style={{ color: colors.text, fontWeight: '600' }}>{entry.action}</Text>
                  <Text style={sharedStyles.hint}>
                    {new Date(entry.created_at).toLocaleString()}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </SectionCard>

        <AppButton
          label="Back to tasks"
          variant="secondary"
          onPress={() => {
            router.back();
          }}
        />
      </ScreenScroll>
    </Screen>
  );
}
