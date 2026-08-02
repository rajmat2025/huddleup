import { useEffect } from 'react';
import { AppState, type AppStateStatus } from 'react-native';

import { touchLastSeen } from '@/lib/circles-api';
import { getSupabaseClient } from '@/lib/supabase';

const HEARTBEAT_MS = 2 * 60 * 1000;

export function usePresenceHeartbeat(userId: string | null | undefined): void {
  useEffect(() => {
    if (!userId) {
      return;
    }

    let intervalId: ReturnType<typeof setInterval> | null = null;

    const ping = () => {
      void touchLastSeen(getSupabaseClient(), userId);
    };

    const start = () => {
      ping();
      if (intervalId) {
        clearInterval(intervalId);
      }
      intervalId = setInterval(ping, HEARTBEAT_MS);
    };

    const stop = () => {
      if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
      }
    };

    const handleAppState = (state: AppStateStatus) => {
      if (state === 'active') {
        start();
      } else {
        stop();
      }
    };

    if (AppState.currentState === 'active') {
      start();
    }

    const subscription = AppState.addEventListener('change', handleAppState);

    return () => {
      subscription.remove();
      stop();
    };
  }, [userId]);
}
