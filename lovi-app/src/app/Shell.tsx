import { useEffect, type ReactNode } from 'react';
import { Navigate, Outlet, ScrollRestoration, useLocation, useRouteError } from 'react-router';
import { Brand } from '../components/Brand';
import { IconCloudOff } from '../components/Icons';
import { ErrorBox, Toasts } from '../components/ui';
import { api } from '../data/api';
import { useSession } from '../data/session';
import { installKeyboardInset } from '../lib/viewport';
import { NavBar } from './NavBar';

// Adónde volver tras entrar (también si el enlace mágico abre otra pestaña). Caduca en 1 h.
const PENDING_KEY = 'lovi-after-login';

export function rememberAfterLogin(path: string) {
  if (!path.startsWith('/') || path.startsWith('//')) return;
  localStorage.setItem(PENDING_KEY, JSON.stringify({ path, exp: Date.now() + 3600e3 }));
}
export function takeAfterLogin(): string | null {
  try {
    const v = JSON.parse(localStorage.getItem(PENDING_KEY) ?? 'null') as { path: string; exp: number } | null;
    localStorage.removeItem(PENDING_KEY);
    return v && v.exp > Date.now() && v.path.startsWith('/') && !v.path.startsWith('//') ? v.path : null;
  } catch {
    return null;
  }
}

function ConnectionBanner() {
  const s = useSession();
  if (s.status !== 'ready' || s.connection !== 'offline') return null;
  return (
    <div className="offline-pill" role="status">
      <IconCloudOff size={16} /> Sin conexión · lo que veas puede no estar al día
    </div>
  );
}

function DemoFlag() {
  if (api().mode !== 'demo') return null;
  return <div className="demo-flag">Demo</div>;
}

export function Root() {
  useEffect(() => installKeyboardInset(), []);
  return (
    <div className="app">
      <DemoFlag />
      <ConnectionBanner />
      <Outlet />
      <Toasts />
      <ScrollRestoration getKey={(loc) => loc.pathname} />
    </div>
  );
}

export function Splash() {
  return (
    <div className="splash" aria-busy="true" aria-label="Cargando lovi">
      <div className="glow" />
      <Brand height={46} />
    </div>
  );
}

export function SessionError() {
  const s = useSession();
  return (
    <main className="screen full" style={{ paddingTop: 80 }}>
      <div className="glow" />
      <div className="empty">
        <Brand height={36} />
        <h3>No podemos abrir lovi ahora</h3>
        <p>Comprueba tu conexión. Tus borradores siguen guardados en este móvil.</p>
      </div>
      <ErrorBox error={s.error} onRetry={s.retry} />
    </main>
  );
}

/** Rutas con sesión: si no la hay, se recuerda adónde iba la persona y se muestra la bienvenida. */
export function RequireAuth() {
  const s = useSession();
  const loc = useLocation();
  if (s.status === 'loading') return <Splash />;
  if (s.status === 'signedOut') {
    if (loc.pathname !== '/hoy' && loc.pathname !== '/') rememberAfterLogin(loc.pathname + loc.search + loc.hash);
    return <Navigate to="/bienvenida" replace />;
  }
  if (s.status === 'error') return <SessionError />;
  return <Outlet />;
}

/** Hasta completar el alta (nombre y avatar) no se entra en las pestañas. */
export function RequireOnboarded() {
  const s = useSession();
  if (!s.ctx?.me.onboardedAt) return <Navigate to={s.ctx?.me.displayName ? '/alta/avatar' : '/alta/nombre'} replace />;
  return <Outlet />;
}

export function PublicOnly({ children }: { children: ReactNode }) {
  const s = useSession();
  if (s.status === 'loading') return <Splash />;
  if (s.status === 'ready') {
    const next = takeAfterLogin();
    return <Navigate to={next ?? '/hoy'} replace />;
  }
  return <>{children}</>;
}

export function TabsLayout() {
  return (
    <>
      <Outlet />
      <NavBar />
    </>
  );
}

export function RouteError() {
  const err = useRouteError() as { status?: number } | undefined;
  return (
    <div className="app">
      <main className="screen full" style={{ paddingTop: 80 }}>
        <div className="glow" />
        <div className="empty">
          <Brand height={36} />
          <h3>{err?.status === 404 ? 'Esta página no existe' : 'Algo no ha ido bien'}</h3>
          <p>{err?.status === 404 ? 'Puede que el enlace esté incompleto.' : 'Recarga la página. Si se repite, vuelve a Hoy.'}</p>
          <a className="btn btn-primary" href={`${import.meta.env.BASE_URL}hoy`}>
            Ir a Hoy
          </a>
        </div>
      </main>
    </div>
  );
}
