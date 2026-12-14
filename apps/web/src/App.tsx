import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { RouterProvider } from 'react-router';
import { ApiError } from './api/http';
import { AuthProvider } from './auth/AuthProvider';
import { createRouter } from './router';
import { SoundNoticeProvider } from './settings/SoundNoticeProvider';
import { settings } from './settings/settings';

/** Providers shared by the app and the tests: server data (TanStack Query) and login. */
export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        // a 4xx answer (not found, not allowed...) will not change on retry; network and server errors get one more try
        defaultOptions: {
          queries: { retry: (failures, error) => !(error instanceof ApiError && error.status < 500) && failures < 1 },
        },
      }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <SoundNoticeProvider>{children}</SoundNoticeProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}

export function App() {
  const [router] = useState(createRouter);
  useEffect(() => settings.connect(), []);
  return (
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>
  );
}
