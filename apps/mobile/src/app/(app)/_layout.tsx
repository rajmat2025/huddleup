import { Redirect, Stack } from 'expo-router';

import { LoadingState, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth-context';
import { usePresenceHeartbeat } from '@/lib/use-presence-heartbeat';
import { colors } from '@/lib/theme';

export default function AppLayout() {
  const auth = useAuth();
  usePresenceHeartbeat(auth.userId);

  if (!auth.ready) {
    return (
      <Screen>
        <LoadingState label="Starting HuddleUp…" />
      </Screen>
    );
  }

  if (!auth.configOk || !auth.session) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.header },
        headerTintColor: colors.accent,
        headerTitleStyle: { color: colors.text, fontWeight: '600' },
        headerShadowVisible: true,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Screen name="home" options={{ title: 'Your Circles' }} />
      <Stack.Screen name="profile" options={{ title: 'Your name' }} />
      <Stack.Screen name="create-circle" options={{ title: 'Create a Circle' }} />
      <Stack.Screen name="accept-invite" options={{ title: 'Accept invitation' }} />
      <Stack.Screen name="circle/[id]/today" options={{ title: 'Today' }} />
      <Stack.Screen name="circle/[id]/calendar" options={{ title: 'Calendar' }} />
      <Stack.Screen name="circle/[id]/index" options={{ title: 'Circle' }} />
      <Stack.Screen name="circle/[id]/invite" options={{ title: 'Invite someone' }} />
      <Stack.Screen name="circle/[id]/managed-child" options={{ title: 'Add a child' }} />
      <Stack.Screen name="circle/[id]/event/create" options={{ title: 'New event' }} />
      <Stack.Screen name="circle/[id]/event/[eventId]" options={{ title: 'Event' }} />
      <Stack.Screen name="circle/[id]/event/[eventId]/edit" options={{ title: 'Edit event' }} />
    </Stack>
  );
}
