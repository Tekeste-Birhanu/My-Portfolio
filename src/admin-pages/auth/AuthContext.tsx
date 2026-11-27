import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { supabase } from '../../lib/supabase.ts';
import { adminQueryClient } from '../shared/query-client.ts';

type AuthStatus = 'checking' | 'signed_out' | 'admin' | 'error';
type AuthIssue = 'email_unverified' | 'not_admin' | null;
type SupabaseClient = NonNullable<typeof supabase>;
interface AdminAuthValue {
  status: AuthStatus;
  user: User | null;
  issue: AuthIssue;
  recoverySession: boolean;
  signInWithPassword: (email: string, password: string) => Promise<Awaited<ReturnType<SupabaseClient['auth']['signInWithPassword']>> | { error: Error }>;
  signInWithGoogle: () => Promise<Awaited<ReturnType<SupabaseClient['auth']['signInWithOAuth']>> | { error: Error }>;
  sendPasswordReset: (email: string) => Promise<Awaited<ReturnType<SupabaseClient['auth']['resetPasswordForEmail']>> | { error: Error }>;
  updatePassword: (password: string) => Promise<Awaited<ReturnType<SupabaseClient['auth']['updateUser']>> | { error: Error }>;
  signOut: () => Promise<Awaited<ReturnType<SupabaseClient['auth']['signOut']>> | { error: null }>;
  refresh: () => Promise<void> | undefined;
}
const AdminAuthContext = createContext<AdminAuthValue | null>(null);
const INACTIVITY_TIMEOUT_MS = 10 * 60 * 1000;
const LAST_ACTIVITY_KEY = 'portfolio-admin-last-activity';
const AUTH_REDIRECT_ORIGIN = new URL(
  import.meta.env.VITE_SITE_URL || window.location.origin,
  window.location.origin,
).origin;

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('checking');
  const [user, setUser] = useState<User | null>(null);
  const [issue, setIssue] = useState<AuthIssue>(null);
  const [recoverySession, setRecoverySession] = useState(false);
  const generation = useRef(0);
  const verifiedAdminUserId = useRef<string | null>(null);
  const refreshCheckGeneration = useRef(0);

  const verifySession = useCallback(async (session: Session | null) => {
    const client = supabase;
    if (!client) {
      setStatus('error');
      return;
    }
    const requestId = ++generation.current;
    refreshCheckGeneration.current += 1;
    verifiedAdminUserId.current = null;
    if (!session) {
      setUser(null);
      setStatus('signed_out');
      return;
    }
    try {
      const lastActivity = Number(window.sessionStorage.getItem(LAST_ACTIVITY_KEY));
      if (lastActivity > 0 && Date.now() - lastActivity >= INACTIVITY_TIMEOUT_MS) {
        window.sessionStorage.removeItem(LAST_ACTIVITY_KEY);
        setUser(null);
        setStatus('signed_out');
        await client.auth.signOut({ scope: 'local' });
        return;
      }
    } catch {
      // Continue with normal authorization if browser storage is unavailable.
    }
    setUser(session.user);
    setStatus('checking');
    if (!session.user.email_confirmed_at) {
      setIssue('email_unverified');
      setUser(null);
      setStatus('signed_out');
      await client.auth.signOut({ scope: 'local' });
      return;
    }
    const { data, error } = await client.rpc('is_designated_admin');
    if (requestId !== generation.current) return;
    if (error) {
      setStatus('error');
      return;
    }
    if (!data) {
      setIssue('not_admin');
      setUser(null);
      setStatus('signed_out');
      await client.auth.signOut({ scope: 'local' });
      return;
    }
    setIssue(null);
    verifiedAdminUserId.current = session.user.id;
    setStatus('admin');
  }, []);

  useEffect(() => {
    if (!supabase) {
      setStatus('error');
      return undefined;
    }

    let mounted = true;
    const client = supabase;
    const timers = new Set<number>();
    const scheduleVerification = (session: Session | null) => {
      refreshCheckGeneration.current += 1;
      verifiedAdminUserId.current = null;
      if (!session) {
        generation.current += 1;
        setUser(null);
        setStatus('signed_out');
        return;
      }
      setUser(session.user);
      setStatus('checking');
      const timer = window.setTimeout(() => {
        timers.delete(timer);
        if (mounted) void verifySession(session);
      }, 0);
      timers.add(timer);
    };
    const { data: { subscription } } = client.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY') setRecoverySession(true);
      else if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') setRecoverySession(false);

      if (session?.user?.id === verifiedAdminUserId.current) {
        const userId = session.user.id;
        const checkId = ++refreshCheckGeneration.current;
        const timer = window.setTimeout(() => {
          timers.delete(timer);
          if (!mounted || verifiedAdminUserId.current !== userId) return;
          void Promise.resolve(client.rpc('is_designated_admin')).then(({ data, error }) => {
            if (
              !mounted ||
              checkId !== refreshCheckGeneration.current ||
              verifiedAdminUserId.current !== userId ||
              error ||
              data
            )
              return;

            verifiedAdminUserId.current = null;
            setIssue('not_admin');
            setUser(null);
            setStatus('signed_out');
            void client.auth.signOut({ scope: 'local' });
          }).catch(() => {
            // Keep the verified UI mounted; protected data remains enforced by RLS.
          });
        }, 0);
        timers.add(timer);
        return;
      }

      scheduleVerification(session);
    });
    client.auth.getSession()
      .then(({ data, error }) => {
        if (!mounted) return;
        if (error) setStatus('error');
        else scheduleVerification(data.session);
      })
      .catch(() => { if (mounted) setStatus('error'); });

    return () => {
      mounted = false;
      timers.forEach((timer) => window.clearTimeout(timer));
      subscription.unsubscribe();
    };
  }, [verifySession]);

  const signInWithPassword = useCallback(async (email: string, password: string) => {
    setIssue(null);
    setRecoverySession(false);
    if (!supabase) return { error: new Error('Supabase is not configured.') };
    return supabase.auth.signInWithPassword({ email, password });
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setIssue(null);
    setRecoverySession(false);
    if (!supabase) return { error: new Error('Supabase is not configured.') };
    return supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${AUTH_REDIRECT_ORIGIN}/admin/callback` },
    });
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!supabase) return { error: new Error('Supabase is not configured.') };
    return supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${AUTH_REDIRECT_ORIGIN}/admin/reset-password`,
    });
  }, []);

  const updatePassword = useCallback(async (password: string) => {
    if (!supabase) return { error: new Error('Supabase is not configured.') };
    return supabase.auth.updateUser({ password });
  }, []);

  const signOut = useCallback(async () => {
    setIssue(null);
    setRecoverySession(false);
    adminQueryClient.clear();
    try {
      window.sessionStorage.removeItem(LAST_ACTIVITY_KEY);
    } catch {
      // Sign-out still proceeds if browser storage is unavailable.
    }
    if (supabase) return supabase.auth.signOut({ scope: 'local' });
    return { error: null };
  }, []);

  useEffect(() => {
    if (status !== 'admin' || !supabase) return undefined;

    const readLastActivity = () => {
      try {
        const stored = Number(window.sessionStorage.getItem(LAST_ACTIVITY_KEY));
        return Number.isFinite(stored) && stored > 0 ? stored : Date.now();
      } catch {
        return Date.now();
      }
    };

    let timer: number | undefined;
    let lastActivity = readLastActivity();
    let lastStoredActivity = 0;
    const saveActivity = (timestamp: number) => {
      lastActivity = timestamp;
      if (timestamp - lastStoredActivity < 5000) return;
      lastStoredActivity = timestamp;
      try {
        window.sessionStorage.setItem(LAST_ACTIVITY_KEY, String(timestamp));
      } catch {
        // The in-memory timer still protects this tab if storage is unavailable.
      }
    };
    const hasExpired = () => Date.now() - lastActivity >= INACTIVITY_TIMEOUT_MS;
    const checkInactivity = () => {
      if (hasExpired()) {
        void signOut();
        return;
      }
      timer = window.setTimeout(checkInactivity, INACTIVITY_TIMEOUT_MS - (Date.now() - lastActivity));
    };
    const handleActivity = () => {
      if (hasExpired()) {
        void signOut();
        return;
      }
      saveActivity(Date.now());
      if (timer !== undefined) window.clearTimeout(timer);
      checkInactivity();
    };
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (timer !== undefined) window.clearTimeout(timer);
        checkInactivity();
      }
    };

    saveActivity(lastActivity);
    checkInactivity();
    const activityEvents = ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchstart'];
    activityEvents.forEach((eventName) => window.addEventListener(eventName, handleActivity, { passive: true }));
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      if (timer !== undefined) window.clearTimeout(timer);
      activityEvents.forEach((eventName) => window.removeEventListener(eventName, handleActivity));
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [status, signOut]);

  const value = useMemo(() => ({
    status,
    user,
    issue,
    recoverySession,
    signInWithPassword,
    signInWithGoogle,
    sendPasswordReset,
    updatePassword,
    signOut,
    refresh: () => supabase?.auth.getSession().then(({ data }) => verifySession(data.session)),
  }), [status, user, issue, recoverySession, signInWithPassword, signInWithGoogle, sendPasswordReset, updatePassword, signOut, verifySession]);

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>;
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext);
  if (!context) throw new Error('useAdminAuth must be used inside AdminAuthProvider.');
  return context;
}
