import type { ReactNode } from 'react';
import { Navigate } from 'react-router';
import type { UserKind } from '../api/generated';
import { useAuth } from './AuthProvider';

/** Shows its children only to a logged-in user of this kind (or one of these kinds); others go to the home screen. */
export function RequireAuth({ kind, children }: { kind: UserKind | readonly UserKind[]; children: ReactNode }) {
  const { user } = useAuth();
  const kinds: readonly UserKind[] = typeof kind === 'string' ? [kind] : kind;
  if (!user || !kinds.includes(user.kind)) return <Navigate to="/" replace />;
  return <>{children}</>;
}
