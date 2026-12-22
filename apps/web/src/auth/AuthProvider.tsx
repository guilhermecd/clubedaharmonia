import { useQueryClient } from '@tanstack/react-query';
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { AuthResponseDto, UserDto } from '../api/generated';
import { pendingAnswers } from '../hooks/pending-answers';
import { type Session, session } from './session';

interface AuthContextValue {
  user: UserDto | null;
  signIn: (response: AuthResponseDto) => void;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Shares the logged-in user with the whole app. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [current, setCurrent] = useState<Session | null>(() => session.get());

  useEffect(() => session.subscribe(setCurrent), []);

  const signIn = useCallback((response: AuthResponseDto) => {
    // a shared device: answers left unsent by someone else are never sent for this user
    pendingAnswers.clearAll(response.user.id);
    session.set({ accessToken: response.accessToken, user: response.user });
  }, []);

  const signOut = useCallback(() => {
    pendingAnswers.clearAll();
    session.clear();
    queryClient.clear();
  }, [queryClient]);

  const value = useMemo(() => ({ user: current?.user ?? null, signIn, signOut }), [current, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>');
  return context;
}
