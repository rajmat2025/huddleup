import { eventTypeLabel, visibilityLabel } from '@huddleup/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';

import { DateTimeField, ensureEndAfterStart } from '@/components/datetime-field';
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
import { useAuth } from '@/lib/auth-context';
import { EventsApiError, getEventWithDetails, updateEvent } from '@/lib/events-api';
import { friendlyQueryMessage } from '@/lib/errors';
import { getSupabaseClient } from '@/lib/supabase';
import { sharedStyles, spacing } from '@/lib/theme';

const EDITABLE_VISIBILITIES = ['circle', 'adults', 'creator_only'] as const;
type EditableVisibility = (typeof EDITABLE_VISIBILITIES)[number];

function defaultTimezone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
}

function parseEventDate(iso: string): Date {
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
}

function toEditableVisibility(value: string): EditableVisibility {
  if (value === 'adults' || value === 'creator_only') {
    return value;
  }
  return 'circle';
}

export default function EditEventScreen() {
  const params = useLocalSearchParams<{ id?: string; eventId?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';
  const eventId = typeof params.eventId === 'string' ? params.eventId : '';
  const auth = useAuth();
  const queryClient = useQueryClient();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [startsAt, setStartsAt] = useState(() => new Date());
  const [endsAt, setEndsAt] = useState(() => new Date());
  const [visibility, setVisibility] = useState<EditableVisibility>('circle');
  const [providerName, setProviderName] = useState('');
  const [preparationNotes, setPreparationNotes] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [formReady, setFormReady] = useState(false);

  const eventQuery = useQuery({
    queryKey: ['event', eventId],
    enabled: Boolean(eventId),
    queryFn: () => getEventWithDetails(getSupabaseClient(), eventId),
  });

  useEffect(() => {
    const details = eventQuery.data;
    if (!details || formReady) {
      return;
    }

    const { event, appointment } = details;
    setTitle(event.title);
    setDescription(event.description ?? '');
    setLocation(event.location ?? '');
    setStartsAt(parseEventDate(event.starts_at));
    setEndsAt(parseEventDate(event.ends_at));
    setVisibility(toEditableVisibility(event.visibility));
    setProviderName(appointment?.provider_name ?? '');
    setPreparationNotes(appointment?.preparation_notes ?? '');
    setFormReady(true);
  }, [eventQuery.data, formReady]);

  const handleStartChange = (nextStart: Date) => {
    setStartsAt(nextStart);
    setEndsAt((currentEnd) => ensureEndAfterStart(nextStart, currentEnd));
  };

  const updateMutation = useMutation({
    mutationFn: async () => {
      const trimmedDescription = description.trim();
      const trimmedLocation = location.trim();
      const trimmedProvider = providerName.trim();
      const trimmedPreparation = preparationNotes.trim();
      const safeEnd = ensureEndAfterStart(startsAt, endsAt);
      const isAppointment = eventQuery.data?.event.event_type === 'appointment';

      await updateEvent(getSupabaseClient(), {
        eventId,
        title: title.trim(),
        description: trimmedDescription.length > 0 ? trimmedDescription : '',
        startsAt: startsAt.toISOString(),
        endsAt: safeEnd.toISOString(),
        timezone: defaultTimezone(),
        location: trimmedLocation.length > 0 ? trimmedLocation : '',
        visibility,
        ...(isAppointment && trimmedProvider.length > 0 ? { providerName: trimmedProvider } : {}),
        ...(isAppointment && trimmedPreparation.length > 0
          ? { preparationNotes: trimmedPreparation }
          : {}),
      });
    },
    onSuccess: async () => {
      setErrorMessage(null);
      await queryClient.invalidateQueries({ queryKey: ['event', eventId] });
      await queryClient.invalidateQueries({ queryKey: ['today-events', circleId] });
      await queryClient.invalidateQueries({ queryKey: ['calendar-events', circleId] });
      await queryClient.invalidateQueries({ queryKey: ['next-event', circleId] });
      router.replace(`/(app)/circle/${circleId}/event/${eventId}`);
    },
    onError: (error) => {
      setErrorMessage(
        error instanceof EventsApiError
          ? error.message
          : 'Could not save those changes. Please try again.',
      );
    },
  });

  if (!circleId || !eventId) {
    return (
      <Screen>
        <ErrorState message="That event link is not valid." />
      </Screen>
    );
  }

  if (eventQuery.isPending || !formReady) {
    return (
      <Screen>
        <LoadingState label="Loading event…" />
      </Screen>
    );
  }

  if (eventQuery.isError) {
    return (
      <Screen>
        <ErrorState
          message={friendlyQueryMessage(eventQuery.error)}
          onRetry={() => void eventQuery.refetch()}
        />
      </Screen>
    );
  }

  const details = eventQuery.data;
  if (!details || details.event.status === 'cancelled') {
    return (
      <Screen>
        <ErrorState message="This event can no longer be edited." />
        <AppButton
          label="Back to event"
          variant="secondary"
          onPress={() => {
            router.back();
          }}
        />
      </Screen>
    );
  }

  const { event } = details;
  const isAppointment = event.event_type === 'appointment';

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Edit event' }} />
      <ScreenScroll>
        <HelpText>
          {`${eventTypeLabel(event.event_type)} · changes sync to Today and the calendar for everyone who can see this.`}
        </HelpText>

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
            {EDITABLE_VISIBILITIES.map((option) => (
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

        {isAppointment ? (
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
          label="Save changes"
          icon="checkmark-circle-outline"
          loading={updateMutation.isPending}
          disabled={title.trim().length === 0 || !auth.session}
          onPress={() => {
            updateMutation.mutate();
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
