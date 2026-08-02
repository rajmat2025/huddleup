import { createSupabaseClient, type HuddleUpSupabaseClient } from '@huddleup/api-client';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { loadMobileConfig } from '@/lib/config';

const webStorage = {
  getItem: (key: string): string | null => {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    return localStorage.getItem(key);
  },
  setItem: (key: string, value: string): void => {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(key, value);
    }
  },
  removeItem: (key: string): void => {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(key);
    }
  },
};

/** Persist the auth session in SecureStore on native; localStorage on web. */
export const sessionStorage =
  Platform.OS === 'web'
    ? webStorage
    : {
        getItem: (key: string) => SecureStore.getItemAsync(key),
        setItem: (key: string, value: string) => SecureStore.setItemAsync(key, value),
        removeItem: (key: string) => SecureStore.deleteItemAsync(key),
      };

let client: HuddleUpSupabaseClient | null = null;

export function getSupabaseClient(): HuddleUpSupabaseClient {
  if (client) {
    return client;
  }

  const config = loadMobileConfig();
  if (!config.ok) {
    throw new Error('Mobile configuration is incomplete.');
  }

  client = createSupabaseClient({
    url: config.value.supabaseUrl,
    publishableKey: config.value.publishableKey,
    storage: sessionStorage,
    detectSessionInUrl: false,
  });

  return client;
}

export function resetSupabaseClientForTests(): void {
  client = null;
}
