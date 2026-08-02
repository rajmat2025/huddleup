import { visibilityLabel } from '@huddleup/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import { DateTimeField } from '@/components/datetime-field';
import { MemberMultiPicker } from '@/components/member-multi-picker';
import {
  AppButton,
  ErrorState,
  Field,
  HelpText,
  LoadingState,
  Screen,
  ScreenScroll,
  SectionCard,
} from '@/components/ui';
import { listCircleMembers } from '@/lib/circles-api';
import { createTask, TasksApiError } from '@/lib/tasks-api';
import { getSupabaseClient } from '@/lib/supabase';
import { sharedStyles, spacing } from '@/lib/theme';

export default function CreateTaskScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [hasDueDate, setHasDueDate] = useState(false);
  const [dueAt, setDueAt] = useState(() => {
    const next = new Date();
    next.setDate(next.getDate() + 1);
    next.setHours(17, 0, 0, 0);
    return next;
  });
  const [priority, setPriority] = useState<'low' | 'normal' | 'high'>('normal');
  const [visibility, setVisibility] = useState<'circle' | 'adults' | 'creator_only'>('circle');
  const [assigneeMemberIds, setAssigneeMemberIds] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const membersQuery = useQuery({
    queryKey: ['circle-members', circleId],
    enabled: Boolean(circleId),
    queryFn: () => listCircleMembers(getSupabaseClient(), circleId),
  });

  const assigneeOptions = useMemo(
    () =>
      (membersQuery.data ?? []).map(({ member, displayName }) => ({
        memberId: member.id,
        label: displayName,
        hint: member.managed_display_name ? 'Managed profile' : null,
      })),
    [membersQuery.data],
  );

  const createMutation = useMutation({
    mutationFn: async () =>
      createTask(getSupabaseClient(), {
        circleId,
        title,
        priority,
        visibility,
        ...(description.trim().length > 0 ? { description: description.trim() } : {}),
        ...(hasDueDate ? { dueAt: dueAt.toISOString() } : {}),
        ...(assigneeMemberIds.length > 0 ? { assigneeMemberIds } : {}),
      }),
    onSuccess: async (taskId) => {
      setErrorMessage(null);
      await queryClient.invalidateQueries({ queryKey: ['open-tasks', circleId] });
      await queryClient.invalidateQueries({ queryKey: ['due-tasks', circleId] });
      router.replace(`/(app)/circle/${circleId}/tasks/${taskId}`);
    },
    onError: (error) => {
      setErrorMessage(
        error instanceof TasksApiError
          ? error.message
          : 'Could not create that task. Please try again.',
      );
    },
  });

  if (!circleId) {
    return (
      <Screen>
        <ErrorState message="That Circle link is not valid." />
      </Screen>
    );
  }

  if (membersQuery.isPending) {
    return (
      <Screen>
        <LoadingState label="Loading members…" />
      </Screen>
    );
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: 'New task' }} />
      <ScreenScroll>
        <SectionCard title="Details">
          <Field
            label="Title"
            value={title}
            onChangeText={setTitle}
            placeholder="Take out recycling"
          />
          <Field
            label="Description"
            value={description}
            onChangeText={setDescription}
            placeholder="Optional notes"
            multiline
          />
          {hasDueDate ? (
            <DateTimeField label="Due" value={dueAt} onChange={setDueAt} minimumDate={new Date()} />
          ) : null}
          <AppButton
            label={hasDueDate ? 'Remove due date' : 'Add due date'}
            variant="secondary"
            onPress={() => {
              setHasDueDate((current) => !current);
            }}
          />
        </SectionCard>

        <SectionCard title="Priority">
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {(['low', 'normal', 'high'] as const).map((level) => (
              <AppButton
                key={level}
                label={level}
                variant={priority === level ? 'primary' : 'secondary'}
                onPress={() => {
                  setPriority(level);
                }}
              />
            ))}
          </View>
        </SectionCard>

        <SectionCard title="Assign to">
          <MemberMultiPicker
            options={assigneeOptions}
            selectedMemberIds={assigneeMemberIds}
            onChange={setAssigneeMemberIds}
          />
          <HelpText>
            Optional. Pick one or more Circle members responsible for this task or chore.
          </HelpText>
        </SectionCard>

        <SectionCard title="Who can see this">
          <View style={{ gap: spacing.sm }}>
            {(['circle', 'adults', 'creator_only'] as const).map((level) => (
              <AppButton
                key={level}
                label={visibilityLabel(level)}
                variant={visibility === level ? 'primary' : 'secondary'}
                onPress={() => {
                  setVisibility(level);
                }}
              />
            ))}
          </View>
          <HelpText>Teens and guests only see tasks shared at their level.</HelpText>
        </SectionCard>

        {errorMessage ? <Text style={sharedStyles.errorText}>{errorMessage}</Text> : null}

        <AppButton
          label="Create task"
          icon="checkmark-circle-outline"
          loading={createMutation.isPending}
          onPress={() => {
            createMutation.mutate();
          }}
        />
      </ScreenScroll>
    </Screen>
  );
}
