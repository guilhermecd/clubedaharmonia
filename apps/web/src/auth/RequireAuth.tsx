import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import type { UserKind } from '../api/generated';
import { useAuth } from './AuthProvider';

/** Shows its children only to a logged-in user of this kind; others go to the home screen. */
export function RequireAuth({ kind, children }: { kind: UserKind; children: ReactNode }) {
  const { user } = useAuth();
  if (!user || user.kind !== kind) return <Navigate to="/" replace />;
  return <>{children}</>;
}
