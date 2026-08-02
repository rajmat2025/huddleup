import { visibilityLabel } from '@huddleup/domain';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';

import {
  DateTimeField,
  defaultEventStartEnd,
  ensureEndAfterStart,
} from '@/components/datetime-field';
import {
  AppButton,
  ErrorState,
  Field,
  HelpText,
  Screen,
  ScreenScroll,
  SectionCard,
} from '@/components/ui';
import { useAuth } from '@/lib/auth-context';
import { createEvent, EventsApiError } from '@/lib/events-api';
import { getSupabaseClient } from '@/lib/supabase';
import { sharedStyles, spacing } from '@/lib/theme';

function defaultTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

export default function CreateEventScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';
  const auth = useAuth();
  const queryClient = useQueryClient();
  const defaults = useMemo(() => defaultEventStartEnd(), []);

  const [eventType, setEventType] = useState<'event' | 'appointment'>('event');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startsAt, setStartsAt] = useState(defaults.start);
  const [endsAt, setEndsAt] = useState(defaults.end);
  const [visibility, setVisibility] = useState<'circle' | 'adults' | 'creator_only'>('circle');
  const [providerName, setProviderName] = useState('');
  const [preparationNotes, setPreparationNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleStartChange = (nextStart: Date) => {
    setStartsAt(nextStart);
    setEndsAt((currentEnd) => ensureEndAfterStart(nextStart, currentEnd));
  };

  const createMutation = useMutation({
    mutationFn: async () => {
      const trimmedDescription = description.trim();
      const trimmedLocation = location.trim();
      const trimmedProvider = providerName.trim();
      const trimmedPreparation = preparationNotes.trim();
      const safeEnd = ensureEndAfterStart(startsAt, endsAt);

      return createEvent(getSupabaseClient(), {
        circleId,
        eventType,
        title,
        startsAt: startsAt.toISOString(),
        endsAt: safeEnd.toISOString(),
        timezone: defaultTimezone(),
        visibility,
        reminderOffsetsMinutes: [60],
        ...(trimmedDescription.length > 0 ? { description: trimmedDescription } : {}),
        ...(trimmedLocation.length > 0 ? { location: trimmedLocation } : {}),
        ...(eventType === 'appointment' && trimmedProvider.length > 0
          ? { providerName: trimmedProvider }
          : {}),
        ...(eventType === 'appointment' && trimmedPreparation.length > 0
          ? { preparationNotes: trimmedPreparation }
          : {}),
      });
    },
    onSuccess: async (eventId) => {
      setErrorMessage(null);
      await queryClient.invalidateQueries({ queryKey: ['today-events', circleId] });
      await queryClient.invalidateQueries({ queryKey: ['calendar-events', circleId] });
      await queryClient.invalidateQueries({ queryKey: ['next-event', circleId] });
      router.replace(`/(app)/circle/${circleId}/event/${eventId}`);
    },
    onError: (error) => {
      setErrorMessage(
        error instanceof EventsApiError
          ? error.message
          : 'Could not create that event. Please try again.',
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
      <Stack.Screen options={{ title: 'New event' }} />
      <ScreenScroll>
        <HelpText>
          Events show on Today and the calendar for everyone who can see them. Appointments add
          preparation and transport notes.
        </HelpText>

        <SectionCard title="Type">
          <View style={{ flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm }}>
            <AppButton
              label="Event"
              variant={eventType === 'event' ? 'primary' : 'secondary'}
              onPress={() => {
                setEventType('event');
              }}
            />
            <AppButton
              label="Appointment"
              variant={eventType === 'appointment' ? 'primary' : 'secondary'}
              onPress={() => {
                setEventType('appointment');
              }}
            />
          </View>
        </SectionCard>

        <Field label="Title" value={title} onChangeText={setTitle} placeholder="School pickup" />
        <Field
          label="Description (optional)"
          value={description}
          onChangeText={setDescription}
          multiline
        />
        <Field
          label="Location (optional)"
          value={location}
          onChangeText={setLocation}
          placeholder="123 Main St"
        />

        <DateTimeField label="Starts" value={startsAt} onChange={handleStartChange} />
        <DateTimeField
          label="Ends"
          value={endsAt}
          minimumDate={startsAt}
          onChange={(nextEnd) => {
            setEndsAt(ensureEndAfterStart(startsAt, nextEnd));
          }}
        />

        <SectionCard title="Who can see this">
          <View style={{ gap: spacing.sm, marginTop: spacing.sm }}>
            {(['circle', 'adults', 'creator_only'] as const).map((option) => (
              <AppButton
                key={option}
                label={visibilityLabel(option)}
                variant={visibility === option ? 'primary' : 'secondary'}
                onPress={() => {
                  setVisibility(option);
                }}
              />
            ))}
          </View>
        </SectionCard>

        {eventType === 'appointment' ? (
          <>
            <Field
              label="Provider or place"
              value={providerName}
              onChangeText={setProviderName}
              placeholder="Dr. Smith"
            />
            <Field
              label="Preparation notes"
              value={preparationNotes}
              onChangeText={setPreparationNotes}
              multiline
              placeholder="Bring insurance card"
            />
          </>
        ) : null}

        {errorMessage ? <Text style={sharedStyles.errorText}>{errorMessage}</Text> : null}

        <AppButton
          label="Save"
          icon="checkmark-circle-outline"
          loading={createMutation.isPending}
          disabled={title.trim().length === 0 || !auth.session}
          onPress={() => {
            createMutation.mutate();
          }}
        />
        <AppButton
          label="Cancel"
          variant="secondary"
          onPress={() => {
            router.back();
          }}
        />
      </ScreenScroll>
    </Screen>
  );
}
