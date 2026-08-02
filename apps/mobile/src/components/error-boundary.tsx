import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Text, View } from 'react-native';

import { sharedStyles } from '@/lib/theme';

interface ErrorBoundaryProps {
  readonly children: ReactNode;
}

interface ErrorBoundaryState {
  readonly error: Error | null;
}

/** Surfaces uncaught render errors instead of a silent native exit in Expo Go. */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('HuddleUp render error:', error, info.componentStack);
  }

  override render(): ReactNode {
    if (this.state.error) {
      return (
        <View style={[sharedStyles.screen, sharedStyles.centered]}>
          <Text accessibilityRole="header" style={sharedStyles.title}>
            Something went wrong
          </Text>
          <Text style={sharedStyles.errorText}>{this.state.error.message}</Text>
          <Text style={sharedStyles.hint}>
            Shake the device and choose Reload, or restart Metro with pnpm mobile -- --clear.
          </Text>
        </View>
      );
    }

    return this.props.children;
  }
}
