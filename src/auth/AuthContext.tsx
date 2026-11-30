import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { apiRequest, onUnauthorized } from '../api/client';
import type { LoginResponse, User } from '../api/types';
import { SESSION_STORAGE_KEY, clearSession, readSession, writeSession, type Session } from './session';

interface AuthContextValue {
  user: User | null;
  /** Set when the session ended without the user signing out (expired/revoked). */
  sessionEndedReason: string | null;
  login: (username: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(() => readSession());
  const [sessionEndedReason, setSessionEndedReason] = useState<string | null>(null);

  // Any 401 on an authenticated request ends the session everywhere in the app.
  useEffect(
    () =>
      onUnauthorized(() => {
        setSession(null);
        setSessionEndedReason('Your session has ended. Please sign in again.');
        queryClient.clear();
      }),
    [queryClient],
  );

  // Keep tabs in sync: signing in/out in one tab applies to the others.
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== SESSION_STORAGE_KEY) return;
      const next = readSession();
      setSession(next);
      if (!next) queryClient.clear();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [queryClient]);

  // Refresh the stored profile once on start-up so role changes take effect.
  const [initialToken] = useState(() => readSession()?.token);
  useEffect(() => {
    if (!initialToken) return;
    const controller = new AbortController();
    apiRequest<User>('/api/auth/me/', { signal: controller.signal })
      .then((user) => {
        setSession((current) => {
          if (!current) return current;
          const next = { ...current, user };
          writeSession(next);
          return next;
        });
      })
      .catch(() => {
        // 401 is handled by onUnauthorized; network errors keep the cached profile.
      });
    return () => controller.abort();
  }, [initialToken]);

  const login = useCallback(
    async (username: string, password: string) => {
      const response = await apiRequest<LoginResponse>('/api/auth/login/', {
        method: 'POST',
        body: { username, password },
        auth: false,
      });
      const next: Session = { token: response.token, expiresAt: response.expires_at, user: response.user };
      queryClient.clear();
      writeSession(next);
      setSession(next);
      setSessionEndedReason(null);
      return response.user;
    },
    [queryClient],
  );

  const logout = useCallback(async () => {
    try {
      await apiRequest<void>('/api/auth/logout/', { method: 'POST' });
    } catch {
      // Even if the server is unreachable the local session is discarded.
    }
    clearSession();
    setSession(null);
    setSessionEndedReason(null);
    queryClient.clear();
  }, [queryClient]);

  const value = useMemo<AuthContextValue>(
    () => ({ user: session?.user ?? null, sessionEndedReason, login, logout }),
    [session, sessionEndedReason, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
