import { Slot } from 'expo-router';
import { View } from 'react-native';

import { colors } from '@/lib/theme';

/** Auth screens share one stack from the root layout; avoid a nested navigator on web. */
export default function AuthLayout() {
  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <Slot />
    </View>
  );
}
