import { formatEventTimeRange } from '@huddleup/domain';
import { useQuery } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { Pressable, Text } from 'react-native';

import {
  AppButton,
  EmptyState,
  ErrorState,
  LoadingState,
  Screen,
  ScreenScroll,
} from '@/components/ui';
import { Ionicons } from '@expo/vector-icons';
import { listUpcomingEvents } from '@/lib/events-api';
import { friendlyQueryMessage } from '@/lib/errors';
import { getSupabaseClient } from '@/lib/supabase';
import { colors, sharedStyles } from '@/lib/theme';

export default function CalendarScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const circleId = typeof params.id === 'string' ? params.id : '';

  const eventsQuery = useQuery({
    queryKey: ['calendar-events', circleId],
    enabled: Boolean(circleId),
    queryFn: () => listUpcomingEvents(getSupabaseClient(), circleId),
  });

  if (!circleId) {
    return (
      <Screen>
        <ErrorState message="That Circle link is not valid." />
      </Screen>
    );
  }

  if (eventsQuery.isPending) {
    return (
      <Screen>
        <LoadingState label="Loading calendar…" />
      </Screen>
    );
  }

  if (eventsQuery.isError) {
    return (
      <Screen>
        <ErrorState
          message={friendlyQueryMessage(eventsQuery.error)}
          onRetry={() => void eventsQuery.refetch()}
        />
      </Screen>
    );
  }

  const events = eventsQuery.data;

  return (
    <Screen>
      <Stack.Screen options={{ title: 'Calendar' }} />
      <ScreenScroll>
        <Text style={sharedStyles.subtitle}>Upcoming (next 14 days)</Text>

        {events.length === 0 ? (
          <EmptyState
            title="No upcoming events"
            message="Plan something together — add an event or appointment."
          />
        ) : (
          events.map((event) => (
            <Pressable
              key={event.id}
              accessibilityRole="button"
              onPress={() => {
                router.push(`/(app)/circle/${circleId}/event/${event.id}`);
              }}
              style={({ pressed }) => [sharedStyles.panel, pressed ? { opacity: 0.85 } : null]}
            >
              <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>
                {event.title}
              </Text>
              <Text style={sharedStyles.hint}>
                {formatEventTimeRange(
                  event.starts_at,
                  event.ends_at,
                  event.all_day,
                  event.timezone,
                )}
              </Text>
              {event.location ? (
                <Text style={sharedStyles.hint}>
                  <Ionicons name="location-outline" size={14} color={colors.textMuted} />{' '}
                  {event.location}
                </Text>
              ) : null}
            </Pressable>
          ))
        )}

        <AppButton
          label="Add event or appointment"
          icon="add-circle-outline"
          onPress={() => {
            router.push(`/(app)/circle/${circleId}/event/create`);
          }}
        />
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
