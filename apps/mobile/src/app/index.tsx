import { useQuery } from '@tanstack/react-query';
import { Redirect } from 'expo-router';
import { Text, View } from 'react-native';

import { EmptyState, LoadingState, Screen } from '@/components/ui';
import { useAuth } from '@/lib/auth-context';
import { listMyCircles } from '@/lib/circles-api';
import { isProfileComplete } from '@/lib/profile';
import { getSupabaseClient } from '@/lib/supabase';
import { colors, sharedStyles } from '@/lib/theme';

export default function IndexGate() {
  const auth = useAuth();

  const circlesQuery = useQuery({
    queryKey: ['my-circles', auth.userId],
    enabled:
      auth.ready && auth.configOk && Boolean(auth.session) && isProfileComplete(auth.profile),
    queryFn: async () => {
      if (!auth.userId) {
        return [];
      }
      return listMyCircles(getSupabaseClient(), auth.userId);
    },
  });

  if (!auth.ready) {
    return (
      <Screen>
        <LoadingState label="Starting HuddleUp…" />
      </Screen>
    );
  }

  if (!auth.configOk) {
    return (
      <Screen>
        <View style={sharedStyles.centered}>
          <Text accessibilityRole="header" style={sharedStyles.title}>
            HuddleUp
          </Text>
          <Text style={sharedStyles.subtitle}>Private family operating system</Text>
          <View style={[sharedStyles.panel, { backgroundColor: colors.surfaceDanger }]}>
            <Text style={{ color: colors.text, fontSize: 16, fontWeight: '600' }}>
              Configuration incomplete
            </Text>
            {auth.configIssues.map((issue) => (
              <Text key={issue} style={sharedStyles.hint}>
                {issue}
              </Text>
            ))}
            <Text style={sharedStyles.hint}>
              From the repository root, with Docker running:{'\n'}
              {'\n'}pnpm db:start{'\n'}pnpm env:local{'\n'}pnpm mobile -- --clear{'\n'}
              {'\n'}
              Expo reads apps/mobile/.env.local (not the root .env.local). After env:local, restart
              Metro so the publishable key is picked up.
            </Text>
          </View>
        </View>
      </Screen>
    );
  }

  if (!auth.session) {
    return <Redirect href="/(auth)/sign-in" />;
  }

  if (!isProfileComplete(auth.profile)) {
    return <Redirect href="/(app)/profile" />;
  }

  if (circlesQuery.isPending) {
    return (
      <Screen>
        <LoadingState label="Looking up your Circles…" />
      </Screen>
    );
  }

  if (circlesQuery.isError) {
    return (
      <Screen>
        <View style={sharedStyles.centered}>
          <EmptyState
            title="Could not load your Circles"
            message="Check your connection and open the app again."
          />
        </View>
      </Screen>
    );
  }

  // Always land on Home when signed in. Home lists existing Circles, or offers create / accept
  // / sign-out — never trap the user on the create screen after they already have a Circle.
  return <Redirect href="/(app)/home" />;
}
