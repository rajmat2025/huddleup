import type { ProfileRow } from '@huddleup/types';
import { emailOtpSchema, verifyOtpSchema } from '@huddleup/validation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { useActiveCircleStore } from '@/lib/active-circle-store';
import { fetchProfile, updateProfile } from '@/lib/circles-api';
import { loadMobileConfig } from '@/lib/config';
import { friendlyAuthMessage } from '@/lib/errors';
import { getSupabaseClient } from '@/lib/supabase';

type Session = NonNullable<
  Awaited<ReturnType<ReturnType<typeof getSupabaseClient>['auth']['getSession']>>['data']['session']
>;

interface AuthContextValue {
  readonly ready: boolean;
  readonly configOk: boolean;
  readonly configIssues: readonly string[];
  readonly session: Session | null;
  readonly profile: ProfileRow | null;
  readonly userId: string | null;
  readonly signInWithOtp: (email: string) => Promise<{ ok: true } | { ok: false; message: string }>;
  readonly verifyOtp: (
    email: string,
    token: string,
  ) => Promise<{ ok: true } | { ok: false; message: string }>;
  readonly signOut: () => Promise<void>;
  readonly refreshProfile: () => Promise<ProfileRow | null>;
  readonly saveProfile: (input: {
    displayName: string;
    timezone?: string;
  }) => Promise<{ ok: true; profile: ProfileRow } | { ok: false; message: string }>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { readonly children: ReactNode }) {
  const config = loadMobileConfig();
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const setActiveCircleId = useActiveCircleStore((state) => state.setActiveCircleId);

  const refreshProfile = useCallback(async (): Promise<ProfileRow | null> => {
    if (!config.ok) {
      setProfile(null);
      return null;
    }

    const client = getSupabaseClient();
    const {
      data: { session: current },
    } = await client.auth.getSession();

    if (!current?.user) {
      setProfile(null);
      return null;
    }

    const next = await fetchProfile(client, current.user.id);
    setProfile(next);
    return next;
  }, [config.ok]);

  useEffect(() => {
    if (!config.ok) {
      setReady(true);
      return;
    }

    const client = getSupabaseClient();
    // Method access avoids CFA treating a closed-over boolean as constant across awaits.
    const lifecycle = {
      cancelled: false,
      isActive(): boolean {
        return !this.cancelled;
      },
    };

    void (async () => {
      try {
        const {
          data: { session: initial },
        } = await client.auth.getSession();
        if (!lifecycle.isActive()) {
          return;
        }

        if (!initial?.user) {
          setSession(null);
          setProfile(null);
          return;
        }

        const {
          data: { user: validatedUser },
          error: userError,
        } = await client.auth.getUser();

        if (!lifecycle.isActive()) {
          return;
        }

        if (userError || !validatedUser) {
          // A stored session can outlive `db:reset`. Clear it so the person can
          // sign in again instead of hitting opaque Circle or profile errors.
          await client.auth.signOut();
          setSession(null);
          setProfile(null);
          setActiveCircleId(null);
          return;
        }

        setSession(initial);
        const next = await fetchProfile(client, validatedUser.id);
        if (lifecycle.isActive()) {
          setProfile(next);
        }
      } catch (error) {
        console.error('Auth startup failed:', error);
      } finally {
        if (lifecycle.isActive()) {
          setReady(true);
        }
      }
    })();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      if (!nextSession?.user) {
        setProfile(null);
        setActiveCircleId(null);
        return;
      }

      void client.auth.getUser().then(async ({ data: { user: validatedUser }, error }) => {
        if (!lifecycle.isActive()) {
          return;
        }
        if (error || !validatedUser) {
          await client.auth.signOut();
          setSession(null);
          setProfile(null);
          setActiveCircleId(null);
          return;
        }
        const next = await fetchProfile(client, validatedUser.id);
        if (lifecycle.isActive()) {
          setProfile(next);
        }
      });
    });

    return () => {
      lifecycle.cancelled = true;
      subscription.unsubscribe();
    };
  }, [config.ok, setActiveCircleId]);

  const signInWithOtp = useCallback(
    async (email: string): Promise<{ ok: true } | { ok: false; message: string }> => {
      if (!config.ok) {
        return { ok: false, message: 'App configuration is incomplete.' };
      }

      const parsed = emailOtpSchema.safeParse({ email });
      if (!parsed.success) {
        return { ok: false, message: 'Enter a valid email address.' };
      }

      const client = getSupabaseClient();
      const { error } = await client.auth.signInWithOtp({
        email: parsed.data.email,
        options: {
          shouldCreateUser: true,
        },
      });

      if (error) {
        return { ok: false, message: friendlyAuthMessage(error) };
      }

      return { ok: true };
    },
    [config.ok],
  );

  const verifyOtp = useCallback(
    async (
      email: string,
      token: string,
    ): Promise<{ ok: true } | { ok: false; message: string }> => {
      if (!config.ok) {
        return { ok: false, message: 'App configuration is incomplete.' };
      }

      const parsed = verifyOtpSchema.safeParse({ email, token });
      if (!parsed.success) {
        return {
          ok: false,
          message: parsed.error.issues[0]?.message ?? 'Enter the six-digit code from your email.',
        };
      }

      const client = getSupabaseClient();
      const { error } = await client.auth.verifyOtp({
        email: parsed.data.email,
        token: parsed.data.token,
        type: 'email',
      });

      if (error) {
        return { ok: false, message: friendlyAuthMessage(error) };
      }

      await refreshProfile();
      return { ok: true };
    },
    [config.ok, refreshProfile],
  );

  const signOut = useCallback(async () => {
    if (!config.ok) {
      setSession(null);
      setProfile(null);
      setActiveCircleId(null);
      return;
    }

    const client = getSupabaseClient();
    await client.auth.signOut();
    setSession(null);
    setProfile(null);
    setActiveCircleId(null);
  }, [config.ok, setActiveCircleId]);

  const saveProfile = useCallback(
    async (input: {
      displayName: string;
      timezone?: string;
    }): Promise<{ ok: true; profile: ProfileRow } | { ok: false; message: string }> => {
      if (!config.ok || !session?.user) {
        return { ok: false, message: 'Sign in to update your profile.' };
      }

      try {
        const client = getSupabaseClient();
        const next =
          input.timezone === undefined
            ? await updateProfile(client, session.user.id, { displayName: input.displayName })
            : await updateProfile(client, session.user.id, {
                displayName: input.displayName,
                timezone: input.timezone,
              });
        setProfile(next);
        return { ok: true, profile: next };
      } catch (error) {
        return {
          ok: false,
          message: error instanceof Error ? error.message : 'Could not save your profile.',
        };
      }
    },
    [config.ok, session?.user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      ready,
      configOk: config.ok,
      configIssues: config.ok ? [] : config.error,
      session,
      profile,
      userId: session?.user.id ?? null,
      signInWithOtp,
      verifyOtp,
      signOut,
      refreshProfile,
      saveProfile,
    }),
    [
      ready,
      config,
      session,
      profile,
      signInWithOtp,
      verifyOtp,
      signOut,
      refreshProfile,
      saveProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) {
    throw new Error('useAuth must be used within AuthProvider.');
  }
  return value;
}
