import { visibilityLabel } from '@huddleup/domain';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import {
  AppButton,
  ErrorState,
  Field,
  HelpText,
  Screen,
  ScreenScroll,
  SectionCard,
} from '@/components/ui';
import { createList, ListsApiError } from '@/lib/lists-api';
import { getSupabaseClient } from '@/lib/supabase';
import { sharedStyles, spacing } from '@/lib/theme';

export default function CreateListScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [listType, setListType] = useState<
    'shopping' | 'grocery' | 'packing' | 'school' | 'maintenance' | 'gift' | 'checklist'
  >('shopping');
  const [visibility, setVisibility] = useState<'circle' | 'adults' | 'creator_only'>('circle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: async () =>
      createList(getSupabaseClient(), {
        circleId,
        name,
        listType,
        visibility,
      }),
    onSuccess: async (listId) => {
      setErrorMessage(null);
      await queryClient.invalidateQueries({ queryKey: ['circle-lists', circleId] });
      router.replace(`/(app)/circle/${circleId}/lists/${listId}`);
    },
    onError: (error) => {
      setErrorMessage(
        error instanceof ListsApiError
          ? error.message
          : 'Could not create that list. Please try again.',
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

  return (
    <Screen>
      <Stack.Screen options={{ title: 'New list' }} />
      <ScreenScroll>
        <SectionCard title="Details">
          <Field label="Name" value={name} onChangeText={setName} placeholder="Groceries" />
        </SectionCard>

        <SectionCard title="Type">
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
            {(
              [
                'shopping',
                'grocery',
                'packing',
                'school',
                'maintenance',
                'gift',
                'checklist',
              ] as const
            ).map((type) => (
              <AppButton
                key={type}
                label={type}
                variant={listType === type ? 'primary' : 'secondary'}
                onPress={() => {
                  setListType(type);
                }}
              />
            ))}
          </View>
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
          <HelpText>Lists follow the same visibility rules as events and tasks.</HelpText>
        </SectionCard>

        {errorMessage ? <Text style={sharedStyles.errorText}>{errorMessage}</Text> : null}

        <AppButton
          label="Create list"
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
