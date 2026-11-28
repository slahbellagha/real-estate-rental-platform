import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onSessionExpired, sessionStore } from '../api/client.js';
import { authApi } from '../api/endpoints.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(() => sessionStore.get());

  // Sign out locally when the API reports the session as expired.
  useEffect(() => onSessionExpired(() => setSession(null)), []);

  // Keep every open tab in sync when the user signs in or out elsewhere.
  useEffect(() => {
    const handleStorage = (event) => {
      if (event.key === sessionStore.key) setSession(sessionStore.get());
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  const login = useCallback(async (credentials) => {
    const { user, session: tokens } = await authApi.login(credentials);
    const nextSession = { user, ...tokens };
    sessionStore.set(nextSession);
    setSession(nextSession);
    return user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authApi.logout();
    } catch {
      // Best effort — the local session is cleared regardless.
    }
    sessionStore.clear();
    setSession(null);
  }, []);

  const value = useMemo(
    () => ({ user: session?.user ?? null, login, logout, register: authApi.register }),
    [session, login, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>.');
  return context;
}
