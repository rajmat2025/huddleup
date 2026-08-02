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
        getItem: async (key: string): Promise<string | null> => {
          try {
            return await SecureStore.getItemAsync(key);
          } catch {
            return null;
          }
        },
        setItem: async (key: string, value: string): Promise<void> => {
          try {
            await SecureStore.setItemAsync(key, value);
          } catch {
            // Ignore persistence failures; the session still works until the app closes.
          }
        },
        removeItem: async (key: string): Promise<void> => {
          try {
            await SecureStore.deleteItemAsync(key);
          } catch {
            // Ignore delete failures during sign-out cleanup.
          }
        },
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
