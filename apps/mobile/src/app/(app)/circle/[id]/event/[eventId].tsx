import {
  eventTypeLabel,
  formatEventTimeRange,
  isAdminRole,
  rsvpLabel,
  visibilityLabel,
  type RsvpStatus,
} from '@huddleup/domain';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Text, View } from 'react-native';

import {
  AppButton,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  ScreenScroll,
  SectionCard,
} from '@/components/ui';
import { useAuth } from '@/lib/auth-context';
import { cancelEvent, EventsApiError, getEventWithDetails, respondToEvent } from '@/lib/events-api';
import { getMyMembership } from '@/lib/circles-api';
import { friendlyQueryMessage } from '@/lib/errors';
import { getSupabaseClient } from '@/lib/supabase';
import { colors, sharedStyles, spacing } from '@/lib/theme';

export default function EventDetailScreen() {
  const params = useLocalSearchParams<{ id?: string; eventId?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';
  const eventId = typeof params.eventId === 'string' ? params.eventId : '';
  const auth = useAuth();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState<string | null>(null);

  const eventQuery = useQuery({
    queryKey: ['event', eventId],
    enabled: Boolean(eventId),
    queryFn: () => getEventWithDetails(getSupabaseClient(), eventId),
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

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ['event', eventId] });
    await queryClient.invalidateQueries({ queryKey: ['today-events', circleId] });
    await queryClient.invalidateQueries({ queryKey: ['calendar-events', circleId] });
    await queryClient.invalidateQueries({ queryKey: ['next-event', circleId] });
  };

  const rsvpMutation = useMutation({
    mutationFn: async (status: RsvpStatus) => respondToEvent(getSupabaseClient(), eventId, status),
    onSuccess: async () => {
      setActionError(null);
      await invalidate();
    },
    onError: (error) => {
      setActionError(
        error instanceof EventsApiError ? error.message : 'Could not update your response.',
      );
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async () => cancelEvent(getSupabaseClient(), eventId),
    onSuccess: async () => {
      setActionError(null);
      await invalidate();
      router.replace(`/(app)/circle/${circleId}/today`);
    },
    onError: (error) => {
      setActionError(
        error instanceof EventsApiError ? error.message : 'Could not cancel this event.',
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

  if (eventQuery.isPending) {
    return (
      <Screen>
        <LoadingState label="Opening event…" />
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
  if (!details) {
    return (
      <Screen>
        <EmptyState
          title="Event not found"
          message="It may have been removed or you may not have permission to view it."
        />
        <AppButton
          label="Back to Today"
          variant="secondary"
          onPress={() => {
            router.replace(`/(app)/circle/${circleId}/today`);
          }}
        />
      </Screen>
    );
  }

  const { event, appointment, participants } = details;
  const isCreator = event.created_by === auth.userId;
  const isCircleAdmin = membershipQuery.data?.role ? isAdminRole(membershipQuery.data.role) : false;
  const canManage = event.status === 'scheduled' && (isCreator || isCircleAdmin);

  return (
    <Screen>
      <Stack.Screen options={{ title: event.title }} />
      <ScreenScroll>
        <View style={sharedStyles.panel}>
          <Text style={{ color: colors.textMuted, fontSize: 12, fontWeight: '700' }}>
            {event.status === 'cancelled'
              ? 'CANCELLED'
              : eventTypeLabel(event.event_type).toUpperCase()}
          </Text>
          <Text
            accessibilityRole="header"
            style={{ color: colors.text, fontSize: 22, fontWeight: '700' }}
          >
            {event.title}
          </Text>
          <Text style={sharedStyles.hint}>
            {formatEventTimeRange(event.starts_at, event.ends_at, event.all_day, event.timezone)}
          </Text>
          {event.location ? <Text style={sharedStyles.hint}>{event.location}</Text> : null}
          <Text style={sharedStyles.hint}>Visibility: {visibilityLabel(event.visibility)}</Text>
        </View>

        {event.description ? (
          <SectionCard title="Details">
            <Text style={sharedStyles.hint}>{event.description}</Text>
          </SectionCard>
        ) : null}

        {appointment ? (
          <SectionCard title="Appointment">
            {appointment.provider_name ? (
              <Text style={sharedStyles.hint}>Provider: {appointment.provider_name}</Text>
            ) : null}
            {appointment.preparation_notes ? (
              <Text style={sharedStyles.hint}>Prepare: {appointment.preparation_notes}</Text>
            ) : null}
            {appointment.transport_notes ? (
              <Text style={sharedStyles.hint}>Transport: {appointment.transport_notes}</Text>
            ) : null}
          </SectionCard>
        ) : null}

        {participants.length > 0 ? (
          <SectionCard title="Participants">
            <View style={{ gap: spacing.xs, marginTop: spacing.sm }}>
              {participants.map((participant) => (
                <Text key={participant.id} style={sharedStyles.hint}>
                  RSVP: {rsvpLabel(participant.rsvp_status)}
                </Text>
              ))}
            </View>
          </SectionCard>
        ) : null}

        {actionError ? <Text style={sharedStyles.errorText}>{actionError}</Text> : null}

        {event.status === 'scheduled' ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={{ color: colors.text, fontWeight: '600' }}>Your response</Text>
            {(['accepted', 'tentative', 'declined'] as const).map((status) => (
              <AppButton
                key={status}
                label={rsvpLabel(status)}
                variant="secondary"
                loading={rsvpMutation.isPending}
                onPress={() => {
                  rsvpMutation.mutate(status);
                }}
              />
            ))}
          </View>
        ) : null}

        {canManage ? (
          <>
            <AppButton
              label="Edit event"
              icon="create-outline"
              onPress={() => {
                router.push(`/(app)/circle/${circleId}/event/${eventId}/edit`);
              }}
            />
            <AppButton
              label="Cancel event"
              variant="danger"
              icon="close-circle-outline"
              loading={cancelMutation.isPending}
              onPress={() => {
                Alert.alert('Cancel this event?', 'Everyone will see it as cancelled.', [
                  { text: 'Keep event', style: 'cancel' },
                  {
                    text: 'Cancel event',
                    style: 'destructive',
                    onPress: () => {
                      cancelMutation.mutate();
                    },
                  },
                ]);
              }}
            />
          </>
        ) : null}

        <AppButton
          label="Back to Today"
          variant="secondary"
          onPress={() => {
            router.replace(`/(app)/circle/${circleId}/today`);
          }}
        />
      </ScreenScroll>
    </Screen>
  );
}
