import { router } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from '@/lib/auth-context';

export function useSignOut(): { signOut: () => void; signingOut: boolean } {
  const auth = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const signOut = useCallback(() => {
    setSigningOut(true);
    void auth
      .signOut()
      .then(() => {
        router.replace('/(auth)/sign-in');
      })
      .finally(() => {
        setSigningOut(false);
      });
  }, [auth]);

  return { signOut, signingOut };
}
