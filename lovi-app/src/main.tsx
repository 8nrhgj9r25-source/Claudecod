import './styles/global.css';
import './styles/app.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router';
import { setApi, type LoviApi } from './data/api';
import { SessionProvider } from './data/session';
import { env, isDemoMode } from './lib/env';
import { isNetworkError } from './lib/errors';
import { installPopDirection } from './lib/viewport';

// Solo se descarga la capa de datos que se usa: Supabase con credenciales, o la demo aislada sin ellas.
async function loadApi(): Promise<LoviApi> {
  if (isDemoMode) {
    const { DemoApi } = await import('./data/demo/DemoApi');
    return new DemoApi();
  }
  const { SupabaseApi } = await import('./data/supabase/SupabaseApi');
  return new SupabaseApi(env.supabaseUrl!, env.supabaseKey!);
}

async function start() {
  installPopDirection();
  setApi(await loadApi());
  const { router, prefetchScreens } = await import('./app/router');
  if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(prefetchScreens, { timeout: 3000 });
  else setTimeout(prefetchScreens, 1500);

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: (count, err) => isNetworkError(err) && count < 2,
        staleTime: 15_000,
        refetchOnWindowFocus: true,
      },
      mutations: { retry: false },
    },
  });

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <SessionProvider>
          <RouterProvider router={router} />
        </SessionProvider>
      </QueryClientProvider>
    </StrictMode>,
  );
}

void start();
