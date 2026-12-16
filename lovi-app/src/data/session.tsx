import { useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { errorCode } from '../lib/errors';
import { dayKey, localTimezone } from '../lib/time';
import { api, demoControls } from './api';
import type { AppContext, ConnectionStatus, RealtimeEvent } from './types';

export interface Session {
  status: 'loading' | 'signedOut' | 'ready' | 'error';
  uid: string | null;
  ctx: AppContext | null;
  error: unknown;
  connection: ConnectionStatus;
  today: string;
  tz: string;
  retry: () => void;
}

const SessionCtx = createContext<Session | null>(null);

/** Qué consultas hay que volver a pedir según la tabla que avisó del cambio. */
export function invalidateFor(qc: QueryClient, e: RealtimeEvent) {
  const inv = (...keys: string[]) => keys.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
  switch (e.table) {
    case 'mood_entries':
      return inv('moods', 'stats');
    case 'mood_gestures':
      return inv('gestures', 'notices');
    case 'anger_alerts':
      return inv('alerts', 'notices');
    case 'notes':
      return inv('notes');
    case 'memories':
      return inv('memories', 'stats');
    case 'activities':
      return inv('daily', 'activities', 'activity', 'stats');
    case 'topic_prefs':
      return inv('topicPrefs', 'daily');
    case 'spaces':
      return inv('ctx', 'stats', 'distance', 'notes');
    case 'space_members':
      // Vínculo, desvínculo o pensamiento: el contexto manda y todo lo demás se recalcula.
      return qc.invalidateQueries();
    case 'notifications':
      inv('notices');
      if (e.kind === 'activity_answer' || e.kind === 'activity_revealed') inv('daily', 'activities', 'activity', 'stats');
      else if (e.kind === 'gesture') inv('gestures');
      else if (e.kind?.startsWith('alert')) inv('alerts');
      else if (e.kind === 'partner_joined' || e.kind === 'unlinked') qc.invalidateQueries();
      else inv('notes', 'memories');
      return;
  }
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const qc = useQueryClient();
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const [connection, setConnection] = useState<ConnectionStatus>('connecting');
  const lastConn = useRef<ConnectionStatus>('connecting');

  useEffect(() => {
    let alive = true;
    api()
      .currentUserId()
      .then((u) => alive && setUid(u))
      .catch(() => alive && setUid(null));
    const off = api().onAuthChange((u) => {
      setUid((prev) => {
        if (prev !== u) qc.clear();
        return u;
      });
    });
    return () => {
      alive = false;
      off();
    };
  }, [qc]);

  const ctxQ = useQuery({
    queryKey: ['ctx', uid],
    queryFn: () => api().ensureAccount(localTimezone()),
    enabled: !!uid,
    staleTime: 60_000,
  });

  const ctx = ctxQ.data ?? null;
  const tz = ctx?.space.timezone ?? localTimezone();
  const [today, setToday] = useState(() => dayKey(new Date(), tz));

  // Cambio de día (medianoche en la zona de la pareja) y vuelta a la app.
  useEffect(() => {
    const check = () => {
      const k = dayKey(new Date(), tz);
      setToday((prev) => {
        if (prev !== k) {
          ['moods', 'gestures', 'daily', 'stats', 'alerts'].forEach((key) => qc.invalidateQueries({ queryKey: [key] }));
        }
        return k;
      });
    };
    check();
    const t = window.setInterval(check, 20_000);
    const onVis = () => {
      if (document.visibilityState === 'visible') check();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [tz, qc]);

  // Tiempo real: los eventos no traen contenido, solo indican qué volver a pedir.
  const spaceId = ctx?.space.id;
  useEffect(() => {
    if (!spaceId || !uid) return;
    const off = api().subscribe(
      { spaceId, userId: uid },
      (e) => invalidateFor(qc, e),
      (s) => {
        const prev = lastConn.current;
        lastConn.current = s;
        setConnection(s);
        if (s === 'online' && prev === 'offline') qc.invalidateQueries(); // resincroniza tras reconectar
      },
    );
    return off;
  }, [spaceId, uid, qc]);

  // Al recuperar la conexión (real o simulada en la demo) se vuelve a pedir todo, también el contexto.
  useEffect(() => {
    const on = () => {
      if (demoControls()?.isOffline()) return;
      void qc.invalidateQueries();
    };
    window.addEventListener('online', on);
    window.addEventListener('lovi-demo-offline', on);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('lovi-demo-offline', on);
    };
  }, [qc]);

  const retry = useCallback(() => void ctxQ.refetch(), [ctxQ]);

  const value = useMemo<Session>(() => {
    let status: Session['status'] = 'loading';
    if (uid === null) status = 'signedOut';
    else if (uid && ctx) status = 'ready';
    else if (uid && ctxQ.isError) status = errorCode(ctxQ.error) === 'not_authenticated' ? 'signedOut' : 'error';
    return { status, uid: uid ?? null, ctx, error: ctxQ.error, connection, today, tz, retry };
  }, [uid, ctx, ctxQ.isError, ctxQ.error, connection, today, tz, retry]);

  return <SessionCtx.Provider value={value}>{children}</SessionCtx.Provider>;
}

export function useSession() {
  const s = useContext(SessionCtx);
  if (!s) throw new Error('Falta SessionProvider');
  return s;
}

/** Contexto listo (solo dentro de rutas protegidas). */
export function useCtx() {
  const s = useSession();
  if (!s.ctx) throw new Error('Contexto no disponible');
  return { ...s.ctx, today: s.today, tz: s.tz, connection: s.connection };
}
