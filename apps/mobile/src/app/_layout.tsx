import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useState } from 'react';
import 'react-native-url-polyfill/auto';

import { AuthProvider } from '@/lib/auth-context';
import { createQueryClient } from '@/lib/query-client';
import { colors } from '@/lib/theme';

export default function RootLayout() {
  const [queryClient] = useState(() => createQueryClient());

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
          }}
        />
        <StatusBar style="light" />
      </AuthProvider>
    </QueryClientProvider>
  );
}
