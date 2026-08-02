import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import { Platform, View, type ViewProps } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { enableScreens } from 'react-native-screens';
import 'react-native-url-polyfill/auto';

import { ErrorBoundary } from '@/components/error-boundary';
import { AuthProvider } from '@/lib/auth-context';
import { createQueryClient } from '@/lib/query-client';
import { colors } from '@/lib/theme';

if (Platform.OS !== 'web') {
  enableScreens();
}

function RootWrapper({ children, style }: ViewProps) {
  if (Platform.OS === 'web') {
    return <View style={style}>{children}</View>;
  }

  return <GestureHandlerRootView style={style}>{children}</GestureHandlerRootView>;
}

export default function RootLayout() {
  const [queryClient] = useState(() => createQueryClient());

  return (
    <RootWrapper style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ErrorBoundary>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: colors.background },
                }}
              />
              <StatusBar style="dark" />
            </AuthProvider>
          </QueryClientProvider>
        </ErrorBoundary>
      </SafeAreaProvider>
    </RootWrapper>
  );
}
