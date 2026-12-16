// Avisos: alertas activas, actividades en las que te toca y la lista de avisos dentro de la app
// (sin notificaciones insistentes). Tocar un aviso lo marca como leído y abre su contenido.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';
import { Avatar } from '../../components/Avatar';
import { BellArt } from '../../components/Illustrations';
import { IconChevron } from '../../components/Icons';
import { ErrorBox, Loading, usePushNavigate } from '../../components/ui';
import { api } from '../../data/api';
import { useActivities, useNotices } from '../../data/hooks';
import { useCtx } from '../../data/session';
import type { Notice } from '../../data/types';
import { NOTICE_TEXT } from '../../lib/copy';
import { dayKey, dayLabel, timeHM } from '../../lib/time';
import { AlertCards } from '../hoy/MoodBlock';
import { ActivityCard } from '../hoy/Sections';

function target(n: Notice): string | null {
  switch (n.kind) {
    case 'note':
      return n.refId ? `/notas/${n.refId}` : '/hoy';
    case 'memory':
      return n.refId ? `/momentos/recuerdo/${n.refId}` : '/momentos';
    case 'activity_answer':
    case 'activity_revealed':
      return n.refId ? `/actividad/${n.refId}` : '/jugar';
    case 'unlinked':
      return '/perfil';
    default:
      return '/hoy';
  }
}

export default function Avisos() {
  const { me, partner, tz, today } = useCtx();
  const notices = useNotices();
  const acts = useActivities();
  const qc = useQueryClient();
  const go = usePushNavigate();
  const mark = useMutation({
    mutationFn: (ids: string[]) => api().markNoticesRead(ids),
    onSettled: () => qc.invalidateQueries({ queryKey: ['notices'] }),
  });

  const list = notices.data ?? [];
  const unread = list.filter((n) => !n.readAt && !n.invalidAt);
  const myTurn = (acts.data ?? []).filter((a) => !a.revealed && a.partnerAnswered && a.mine?.status !== 'answered');
  const groups = useMemo(() => {
    const g = new Map<string, Notice[]>();
    for (const n of list) {
      const k = dayKey(n.createdAt, tz);
      g.set(k, [...(g.get(k) ?? []), n]);
    }
    return [...g.entries()];
  }, [list, tz]);

  const actorName = (id: string | null) => (id === me.id ? 'Tú' : id && id === partner?.id ? partner.displayName : 'Tu pareja');
  const actor = (id: string | null) => (id === me.id ? me : id && id === partner?.id ? partner : null);

  return (
    <main className="screen avisos">
      <div className="glow" />
      <div className="row" style={{ justifyContent: 'space-between', minHeight: 48 }}>
        <h1 className="h1">Avisos</h1>
        {unread.length > 0 && (
          <button type="button" className="btn btn-ghost btn-small" disabled={mark.isPending} onClick={() => mark.mutate(unread.map((n) => n.id))}>
            Marcar todo como leído
          </button>
        )}
      </div>

      <AlertCards />

      {myTurn.length > 0 && (
        <section className="section" aria-labelledby="av-turn" style={{ marginTop: 14 }}>
          <div className="section-head">
            <h2 id="av-turn" className="h2">
              Tu turno
            </h2>
          </div>
          <div className="stack">
            {myTurn.slice(0, 3).map((a) => (
              <ActivityCard key={a.id} a={a} compact />
            ))}
          </div>
        </section>
      )}

      {notices.isLoading ? (
        <div style={{ marginTop: 16 }}>
          <Loading />
        </div>
      ) : notices.isError ? (
        <ErrorBox error={notices.error} onRetry={() => notices.refetch()} />
      ) : list.length === 0 ? (
        <div className="empty">
          <BellArt size={130} />
          <h3>Todo tranquilo por aquí</h3>
          <p>Aquí verás los gestos, notas, recuerdos y respuestas de tu pareja. Solo dentro de la app, sin insistir.</p>
        </div>
      ) : (
        groups.map(([day, items]) => (
          <section key={day} className="section" style={{ marginTop: 16 }}>
            <h2 className="history-date">{dayLabel(day, today)}</h2>
            <ul className="list notice-list">
              {items.map((n) => {
                const who = actor(n.actorId);
                const text = NOTICE_TEXT[n.kind](actorName(n.actorId), n.data ?? {});
                const isUnread = !n.readAt && !n.invalidAt;
                return (
                  <li key={n.id}>
                    <button
                      type="button"
                      className={`list-item notice${isUnread ? ' unread' : ''}${n.invalidAt ? ' invalid' : ''}`}
                      disabled={!!n.invalidAt}
                      aria-label={`${isUnread ? 'Sin leer. ' : ''}${text}${n.invalidAt ? '. Ya no está disponible' : ''}`}
                      onClick={() => {
                        if (isUnread) mark.mutate([n.id]);
                        const to = target(n);
                        if (to) go(to);
                      }}
                    >
                      {who ? <Avatar profile={who} size={38} /> : <span className="icon-bubble" />}
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span className="notice-text">{text}</span>
                        <span className="tiny muted">{n.invalidAt ? 'Ya no está disponible' : timeHM(n.createdAt, tz)}</span>
                      </span>
                      {isUnread ? <span className="unread-dot" aria-hidden="true" /> : !n.invalidAt && <IconChevron size={16} />}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </main>
  );
}
