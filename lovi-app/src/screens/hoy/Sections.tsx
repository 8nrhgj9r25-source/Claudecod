// Secciones de Hoy tras el estado: actividades del día, notas compartidas, recomendaciones,
// widgets configurables y estadísticas con números reales.
import { useEffect, useMemo, useState } from 'react';
import { Avatar } from '../../components/Avatar';
import { FormatArt, NotesArt } from '../../components/Illustrations';
import { IconCheck, IconChevron, IconPlus } from '../../components/Icons';
import { ErrorBox, PushLink, Skeleton } from '../../components/ui';
import { useDaily, useDistance, useMemories, useNotes, useSettings, useStats, useTopicPrefs } from '../../data/hooks';
import { useCtx } from '../../data/session';
import type { ActivityView, Note, WidgetId } from '../../data/types';
import { formatInfo } from '../../lib/copy';
import { docText, docTitle } from '../../lib/notes';
import { daysBetween, durationParts, longDate } from '../../lib/time';

export function activityState(a: ActivityView) {
  if (a.revealed) return { label: 'Ver respuestas', tone: 'done' as const };
  if (a.mine?.status === 'answered') return { label: 'Esperando', tone: 'wait' as const };
  if (a.partnerAnswered) return { label: 'Tu turno', tone: 'turn' as const };
  if (a.mine?.status === 'skipped') return { label: 'Saltada', tone: 'skip' as const };
  return { label: formatInfo(a.prompt.format).action, tone: 'new' as const };
}

export function Participants({ a }: { a: ActivityView }) {
  const { me, partner } = useCtx();
  const mineDone = a.mine?.status === 'answered';
  return (
    <span className="participants" aria-label={`${mineDone ? 'Has respondido' : 'No has respondido'}${partner ? `; ${partner.displayName} ${a.partnerAnswered ? 'ha respondido' : 'no ha respondido'}` : ''}`}>
      <span className={`pa${mineDone ? ' done' : ''}`}>
        <Avatar profile={me} size={26} />
        {mineDone && <IconCheck size={12} />}
      </span>
      {partner && (
        <span className={`pa${a.partnerAnswered ? ' done' : ''}`}>
          <Avatar profile={partner} size={26} />
          {a.partnerAnswered && <IconCheck size={12} />}
        </span>
      )}
    </span>
  );
}

export function ActivityCard({ a, compact }: { a: ActivityView; compact?: boolean }) {
  const f = formatInfo(a.prompt.format);
  const st = activityState(a);
  return (
    <PushLink to={`/actividad/${a.id}`} className={`card activity-card ${f.tone}${compact ? ' compact' : ''}`}>
      <div className="activity-main">
        <span className="eyebrow ink">{f.name}</span>
        <p className="activity-text">{a.prompt.text}</p>
        <div className="row" style={{ marginTop: 'auto', gap: 8 }}>
          <Participants a={a} />
          <span className={`pill-action state-${st.tone}`}>{st.label}</span>
        </div>
      </div>
      <span className="activity-art">
        <FormatArt format={a.prompt.format} size={compact ? 56 : 72} />
      </span>
    </PushLink>
  );
}

export function DailySection() {
  const daily = useDaily();
  return (
    <section className="section" aria-labelledby="sec-daily">
      <div className="section-head">
        <h2 id="sec-daily" className="h2">
          Para hoy
        </h2>
        <PushLink to="/jugar" className="more">
          Ver todo
        </PushLink>
      </div>
      {daily.isLoading ? (
        <div className="stack">
          <Skeleton h={140} />
          <Skeleton h={140} />
        </div>
      ) : daily.isError ? (
        <ErrorBox error={daily.error} onRetry={() => daily.refetch()} />
      ) : (daily.data ?? []).length ? (
        <div className="stack">
          {daily.data!.map((a) => (
            <ActivityCard key={a.id} a={a} />
          ))}
        </div>
      ) : (
        <p className="muted small">Habéis completado todo el catálogo disponible con vuestros temas. Activad más temas en Perfil.</p>
      )}
    </section>
  );
}

export function NoteCard({ n, i }: { n: Note; i: number }) {
  const { me, partner } = useCtx();
  const author = n.authorId === me.id ? 'Tú' : partner?.displayName ?? 'Tu pareja';
  return (
    <PushLink to={`/notas/${n.id}`} className={`note-card tone-${n.color}`} style={{ ['--tilt' as string]: `${[-4, 3, -2, 4, -3][i % 5]}deg`, zIndex: 10 - i }}>
      <span className="note-title">{docTitle(n.doc) || 'Nota sin título'}</span>
      <span className="note-body">{docText(n.doc).split('\n').slice(1).join(' ')}</span>
      <span className="note-author">{author}</span>
    </PushLink>
  );
}

export function NotesSection() {
  const notes = useNotes();
  const list = notes.data ?? [];
  return (
    <section className="section" aria-labelledby="sec-notes">
      <div className="section-head">
        <h2 id="sec-notes" className="h2">
          Notas compartidas
        </h2>
        <PushLink to="/notas/nueva" className="pill-action create-pill" aria-label="Crear una nota">
          <IconPlus size={16} /> Crear
        </PushLink>
      </div>
      {notes.isLoading ? (
        <Skeleton h={150} />
      ) : notes.isError ? (
        <ErrorBox error={notes.error} onRetry={() => notes.refetch()} />
      ) : list.length ? (
        <div className="notes-stack" role="list">
          {list.slice(0, 6).map((n, i) => (
            <div role="listitem" key={n.id}>
              <NoteCard n={n} i={i} />
            </div>
          ))}
        </div>
      ) : (
        <div className="card row" style={{ gap: 14 }}>
          <NotesArt size={96} />
          <div>
            <p style={{ margin: 0, fontWeight: 800 }}>Dejaos notas</p>
            <p className="small muted" style={{ margin: '2px 0 8px' }}>
              Listas, planes o un «te quiero» con formato. Las veréis los dos.
            </p>
            <PushLink to="/notas/nueva" className="pill-action" style={{ color: 'var(--brand)' }}>
              Crear nota
            </PushLink>
          </div>
        </div>
      )}
    </section>
  );
}

// ───────── Recomendaciones (solo acciones que existen en la app) ─────────
export function Recommendations() {
  const { partner, space } = useCtx();
  const daily = useDaily();
  const memories = useMemories();
  const prefs = useTopicPrefs();
  const settings = useSettings();
  const recs = useMemo(() => {
    const out: { id: string; title: string; text: string; to: string; tone: string }[] = [];
    if (!partner) out.push({ id: 'inv', title: 'Invita a tu pareja', text: 'Con un enlace o un código de 8 cifras.', to: '/perfil/invitar', tone: 'tone-rosa' });
    const conv = daily.data?.find((a) => a.slot === 'conversacion');
    if (conv && conv.mine?.status !== 'answered')
      out.push({ id: 'conv', title: 'La pregunta de hoy', text: conv.prompt.text, to: `/actividad/${conv.id}`, tone: 'tone-melocoton' });
    if (memories.data && memories.data.length === 0)
      out.push({ id: 'mem', title: 'Vuestro primer recuerdo', text: 'Guardad una foto, un lugar y lo que sentisteis.', to: '/momentos/recuerdo/nuevo?tipo=recuerdo', tone: 'tone-lavanda' });
    if (!space.relationshipStart) out.push({ id: 'start', title: '¿Desde cuándo?', text: 'Añade la fecha en la que empezasteis.', to: '/perfil/relacion', tone: 'tone-menta' });
    if (!space.nextMeetingAt) out.push({ id: 'meet', title: 'Próximo encuentro', text: 'Poned fecha a vuestro próximo plan juntos.', to: '/perfil/relacion', tone: 'tone-limon' });
    if (partner && settings.data && !settings.data.shareCity)
      out.push({ id: 'city', title: 'Distancia aproximada', text: 'Si los dos compartís ciudad, veréis los km entre vosotros.', to: '/perfil/privacidad', tone: 'tone-menta' });
    if (prefs.data && Object.values(prefs.data.mine).filter(Boolean).length < 8)
      out.push({ id: 'topics', title: 'Más temas', text: 'Elegid juntos de qué os apetece hablar.', to: '/perfil/temas', tone: 'tone-lavanda' });
    out.push({ id: 'note', title: 'Una nota para mañana', text: 'Déjale algo bonito para cuando despierte.', to: '/notas/nueva', tone: 'tone-rosa' });
    return out.slice(0, 5);
  }, [partner, space.relationshipStart, space.nextMeetingAt, daily.data, memories.data, prefs.data, settings.data]);

  return (
    <section className="section" aria-labelledby="sec-recs">
      <div className="section-head">
        <h2 id="sec-recs" className="h2">
          Recomendaciones
        </h2>
      </div>
      <div className="carousel" role="list">
        {recs.map((r) => (
          <PushLink key={r.id} to={r.to} className={`card rec-card ${r.tone}`} role="listitem">
            <span className="eyebrow ink">{r.title}</span>
            <span className="rec-text">{r.text}</span>
            <span className="rec-go ink" aria-hidden="true">
              <IconChevron size={18} />
            </span>
          </PushLink>
        ))}
      </div>
    </section>
  );
}

// ───────── Widgets dentro de la web ─────────
function Countdown({ iso }: { iso: string }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return <span className="widget-value">¡Hoy os veis!</span>;
  const p = durationParts(ms);
  return (
    <span className="widget-value">
      {p.d > 0 && (
        <>
          {p.d}
          <small>d</small>{' '}
        </>
      )}
      {p.h}
      <small>h</small> {p.m}
      <small>min</small>
    </span>
  );
}

function Widget({ id }: { id: WidgetId }) {
  const { space, today, partner } = useCtx();
  const notes = useNotes();
  const distance = useDistance();
  if (id === 'tiempo') {
    return (
      <div className="card widget tone-rosa">
        <span className="eyebrow ink">Tiempo juntos</span>
        {space.relationshipStart ? (
          <>
            <span className="widget-value">
              {daysBetween(space.relationshipStart, today).toLocaleString('es-ES')} <small>días</small>
            </span>
            <span className="tiny muted">desde el {longDate(space.relationshipStart)}</span>
          </>
        ) : (
          <PushLink to="/perfil/relacion" className="widget-empty">
            Añade cuándo empezasteis
          </PushLink>
        )}
      </div>
    );
  }
  if (id === 'encuentro') {
    const future = space.nextMeetingAt && new Date(space.nextMeetingAt).getTime() > Date.now() - 12 * 3600e3;
    return (
      <div className="card widget tone-lavanda">
        <span className="eyebrow ink">Hasta que nos veamos</span>
        {future ? (
          <Countdown iso={space.nextMeetingAt!} />
        ) : (
          <PushLink to="/perfil/relacion" className="widget-empty">
            Elegid la fecha del próximo encuentro
          </PushLink>
        )}
      </div>
    );
  }
  if (id === 'distancia') {
    const d = distance.data;
    return (
      <div className="card widget tone-menta">
        <span className="eyebrow ink">Distancia</span>
        {d?.state === 'ok' ? (
          <span className="widget-value">
            {d.km === 0 ? 'Muy cerca' : `≈ ${d.km.toLocaleString('es-ES')}`} {d.km > 0 && <small>km</small>}
          </span>
        ) : (
          <PushLink to="/perfil/privacidad" className="widget-empty">
            {d?.state === 'partner_off' ? `${partner?.displayName ?? 'Tu pareja'} no comparte su ciudad` : 'Comparte tu ciudad (opcional)'}
          </PushLink>
        )}
      </div>
    );
  }
  const featured = notes.data?.find((n) => n.id === space.featuredNoteId);
  return (
    <div className={`card widget wide tone-${featured?.color ?? 'melocoton'}`}>
      <span className="eyebrow ink">Nota destacada</span>
      {featured ? (
        <PushLink to={`/notas/${featured.id}`} className="featured-note">
          <strong>{docTitle(featured.doc)}</strong>
          <span className="small muted">{docText(featured.doc).split('\n').slice(1, 3).join(' · ')}</span>
        </PushLink>
      ) : (
        <span className="widget-empty static">Abre una nota y pulsa «Destacar en Hoy».</span>
      )}
    </div>
  );
}

export function WidgetsSection() {
  const settings = useSettings();
  const widgets = settings.data?.widgets ?? [];
  if (settings.isLoading) return null;
  return (
    <section className="section" aria-labelledby="sec-widgets">
      <div className="section-head">
        <h2 id="sec-widgets" className="h2">
          Widgets
        </h2>
        <PushLink to="/perfil/widgets" className="more">
          Editar
        </PushLink>
      </div>
      {widgets.length ? (
        <div className="widgets-grid">
          {widgets.map((w) => (
            <Widget key={w} id={w} />
          ))}
        </div>
      ) : (
        <p className="small muted">No tienes widgets activos. Puedes elegirlos en Perfil.</p>
      )}
    </section>
  );
}

export function StatsSection() {
  const stats = useStats();
  const s = stats.data;
  const tiles: { label: string; value: number | null; hint: string; to?: string }[] = s
    ? [
        { label: 'Días juntos', value: s.daysTogether, hint: 'Añade la fecha de inicio', to: '/perfil/relacion' },
        { label: 'Actividades completadas', value: s.activitiesCompleted, hint: 'Respondedlas los dos', to: '/jugar' },
        { label: 'Recuerdos', value: s.memories, hint: 'Guarda el primero', to: '/momentos/recuerdo/nuevo?tipo=recuerdo' },
        { label: 'Países', value: s.countries, hint: 'Añade lugares a tus recuerdos', to: '/momentos' },
        { label: 'Días especiales', value: s.specialDays, hint: 'Marca un día especial', to: '/momentos/recuerdo/nuevo?tipo=especial' },
      ]
    : [];
  return (
    <section className="section" aria-labelledby="sec-stats">
      <div className="section-head">
        <h2 id="sec-stats" className="h2">
          Vuestros números
        </h2>
      </div>
      {stats.isLoading ? (
        <Skeleton h={150} />
      ) : stats.isError ? (
        <ErrorBox error={stats.error} onRetry={() => stats.refetch()} />
      ) : (
        <div className="stats-grid">
          {tiles.map((t) => (
            <div key={t.label} className="stat">
              <span className="stat-value">{t.value == null ? '—' : t.value.toLocaleString('es-ES')}</span>
              <span className="stat-label">{t.label}</span>
              {(t.value == null || t.value === 0) && t.to && (
                <PushLink to={t.to} className="stat-hint">
                  {t.hint}
                </PushLink>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
