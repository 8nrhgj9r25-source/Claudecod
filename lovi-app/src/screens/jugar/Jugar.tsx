// Jugar: búsqueda, filtros, carrusel de categorías, las dos propuestas del día, pendientes y temas
// con progreso real del catálogo (sin rachas, rankings ni porcentajes de amor).
import { useMutation } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { useParams } from 'react-router';
import { PROMPTS, TOPICS, norm, topicName } from '../../catalog/catalog';
import { FormatArt } from '../../components/Illustrations';
import { IconChevron, IconClose, IconLock, IconSearch } from '../../components/Icons';
import { ErrorBox, Loading, PushLink, Skeleton, TopBar, usePushNavigate } from '../../components/ui';
import { api } from '../../data/api';
import { useActivities, useDaily, useInvalidate, useTopicPrefs } from '../../data/hooks';
import { useCtx } from '../../data/session';
import type { ActivityView, Format, Prompt } from '../../data/types';
import { FORMATS, formatInfo } from '../../lib/copy';
import { errorMessage } from '../../lib/errors';
import { ActivityCard, activityState } from '../hoy/Sections';

type Filter = 'turno' | 'respondidos' | 'completados';

/** Temas activos para los dos (o para mí si aún no hay pareja). */
function useActiveTopics() {
  const prefs = useTopicPrefs();
  return useMemo(() => {
    if (!prefs.data) return null;
    const { mine, partner } = prefs.data;
    return new Set(TOPICS.filter((t) => mine[t.id] && (!partner || partner[t.id])).map((t) => t.id));
  }, [prefs.data]);
}

function useByPrompt() {
  const acts = useActivities();
  const map = useMemo(() => new Map((acts.data ?? []).map((a) => [a.prompt.id, a])), [acts.data]);
  return { acts, map };
}

/** Abre la actividad de una pregunta (la crea la primera vez; la comparten los dos). */
function useOpenPrompt() {
  const go = usePushNavigate();
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (promptId: string) => api().startActivity(promptId),
    onSuccess: (id) => {
      invalidate('activities');
      go(`/actividad/${id}`);
    },
  });
}

function PromptRow({ p, act, onOpen, busy }: { p: Prompt; act?: ActivityView; onOpen: (p: Prompt) => void; busy: boolean }) {
  const f = formatInfo(p.format);
  const st = act ? activityState(act) : null;
  const content = (
    <>
      <span className={`prompt-dot ${f.tone}`} aria-hidden="true">
        <FormatArt format={p.format} size={34} />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span className="tiny muted" style={{ display: 'block', fontWeight: 800 }}>
          {f.name} · {topicName(p.topic)}
        </span>
        <span className="prompt-text">{p.text}</span>
      </span>
      {st ? <span className={`pill-action state-${st.tone}`}>{st.label}</span> : <IconChevron size={18} />}
    </>
  );
  const label = `${p.text} (${f.name}${st ? `, ${st.label}` : ''})`;
  return act ? (
    <PushLink to={`/actividad/${act.id}`} className="list-item prompt-row" aria-label={label}>
      {content}
    </PushLink>
  ) : (
    <button type="button" className="list-item prompt-row" aria-label={label} onClick={() => onOpen(p)} disabled={busy}>
      {content}
    </button>
  );
}

function matchesFilter(a: ActivityView, f: Filter) {
  if (f === 'completados') return a.revealed;
  if (f === 'respondidos') return !a.revealed && a.mine?.status === 'answered';
  return !a.revealed && a.mine?.status !== 'answered';
}

export default function Jugar() {
  const { partner } = useCtx();
  const daily = useDaily();
  const topics = useActiveTopics();
  const { acts, map } = useByPrompt();
  const open = useOpenPrompt();
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter | null>(null);

  const available = useMemo(() => (topics ? PROMPTS.filter((p) => topics.has(p.topic)) : []), [topics]);
  const dailyIds = new Set((daily.data ?? []).map((a) => a.id));
  const pending = (acts.data ?? []).filter((a) => !dailyIds.has(a.id) && !a.revealed && (a.partnerAnswered || a.day) && a.mine?.status !== 'answered');

  const results = useMemo(() => {
    const nq = norm(q);
    let list = available;
    if (nq) list = list.filter((p) => norm(p.text + ' ' + formatInfo(p.format).name + ' ' + topicName(p.topic)).includes(nq));
    if (filter) list = list.filter((p) => map.has(p.id) && matchesFilter(map.get(p.id)!, filter));
    return list;
  }, [q, filter, available, map]);

  const searching = !!q.trim() || !!filter;

  return (
    <main className="screen jugar">
      <div className="glow" />
      <h1 className="h1" style={{ minHeight: 48, display: 'flex', alignItems: 'center' }}>
        Preguntas y juegos
      </h1>
      <label className="search">
        <IconSearch size={18} />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar preguntas"
          aria-label="Buscar preguntas y juegos"
          enterKeyHint="search"
        />
        {q && (
          <button type="button" className="search-clear" aria-label="Borrar búsqueda" onClick={() => setQ('')}>
            <IconClose size={16} />
          </button>
        )}
      </label>
      <div className="chips-row" role="group" aria-label="Filtrar">
        {(
          [
            ['turno', 'Tu turno'],
            ['respondidos', 'Respondidos'],
            ['completados', 'Completados'],
          ] as [Filter, string][]
        ).map(([id, label]) => (
          <button key={id} type="button" className="chip" aria-pressed={filter === id} onClick={() => setFilter(filter === id ? null : id)}>
            {label}
          </button>
        ))}
      </div>

      {open.isError && (
        <p className="error-box" role="alert">
          {errorMessage(open.error)}
        </p>
      )}

      {!topics || acts.isLoading ? (
        <div style={{ marginTop: 16 }}>
          <Loading />
        </div>
      ) : acts.isError ? (
        <ErrorBox error={acts.error} onRetry={() => acts.refetch()} />
      ) : searching ? (
        <section className="section" aria-live="polite">
          <p className="small muted" style={{ margin: '0 0 8px' }}>
            {results.length === 0 ? 'No hay nada con ese filtro todavía.' : `${results.length} ${results.length === 1 ? 'resultado' : 'resultados'}`}
          </p>
          <div className="list">
            {results.map((p) => (
              <PromptRow key={p.id} p={p} act={map.get(p.id)} onOpen={(x) => open.mutate(x.id)} busy={open.isPending} />
            ))}
          </div>
        </section>
      ) : (
        <>
          <h2 className="h2" style={{ margin: '18px 0 0' }}>
            Categorías
          </h2>
          <div className="cat-carousel" role="list" aria-label="Categorías" style={{ marginTop: 2 }}>
            {FORMATS.map((f, i) => {
              const n = available.filter((p) => p.format === f.id).length;
              return (
                <PushLink
                  key={f.id}
                  to={`/jugar/formato/${f.id}`}
                  role="listitem"
                  className={`cat-card ${f.tone}`}
                  style={{ ['--tilt' as string]: `${[-3, 2, -2, 3, -1, 2][i]}deg` }}
                >
                  <FormatArt format={f.id} size={76} />
                  <span className="cat-name">{f.name}</span>
                  <span className="tiny ink" style={{ fontWeight: 800 }}>
                    {n} {n === 1 ? 'propuesta' : 'propuestas'}
                  </span>
                </PushLink>
              );
            })}
          </div>

          <section className="section" aria-labelledby="j-today">
            <div className="section-head">
              <h2 id="j-today" className="h2">
                Para hoy
              </h2>
            </div>
            {daily.isLoading ? (
              <Skeleton h={140} />
            ) : daily.isError ? (
              <ErrorBox error={daily.error} onRetry={() => daily.refetch()} />
            ) : (
              <div className="stack">
                {(daily.data ?? []).map((a) => (
                  <ActivityCard key={a.id} a={a} />
                ))}
                {!partner && <p className="tiny muted">Puedes responder ya. Cuando tu pareja se una, veréis las respuestas de los dos.</p>}
              </div>
            )}
          </section>

          {pending.length > 0 && (
            <section className="section" aria-labelledby="j-pending">
              <div className="section-head">
                <h2 id="j-pending" className="h2">
                  Pendientes
                </h2>
              </div>
              <div className="stack">
                {pending.slice(0, 6).map((a) => (
                  <ActivityCard key={a.id} a={a} compact />
                ))}
              </div>
            </section>
          )}

          <section className="section" aria-labelledby="j-topics">
            <div className="section-head">
              <h2 id="j-topics" className="h2">
                Temas
              </h2>
              <PushLink to="/perfil/temas" className="more">
                Elegir temas
              </PushLink>
            </div>
            <div className="list">
              {TOPICS.filter((t) => topics.has(t.id)).map((t) => {
                const ps = PROMPTS.filter((p) => p.topic === t.id);
                const done = ps.filter((p) => map.get(p.id)?.revealed).length;
                return (
                  <PushLink key={t.id} to={`/jugar/tema/${t.id}`} className="list-item topic-row">
                    <span className="icon-bubble" aria-hidden="true">
                      {t.sensitive ? <IconLock size={18} /> : <span style={{ fontWeight: 900 }}>{t.name[0]}</span>}
                    </span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontWeight: 800 }}>{t.name}</span>
                      <span className="progress" aria-hidden="true">
                        <span style={{ width: `${(done / Math.max(1, ps.length)) * 100}%` }} />
                      </span>
                      <span className="tiny muted">
                        {done} de {ps.length} completadas
                      </span>
                    </span>
                    <IconChevron size={18} />
                  </PushLink>
                );
              })}
            </div>
            {TOPICS.some((t) => !topics.has(t.id)) && (
              <p className="tiny muted" style={{ marginTop: 10 }}>
                Hay temas sin activar por alguno de los dos. Los temas sensibles necesitan el sí de ambos; se cambian en Perfil.
              </p>
            )}
          </section>
        </>
      )}
    </main>
  );
}

function PromptList({ prompts, emptyText }: { prompts: Prompt[]; emptyText: string }) {
  const { map, acts } = useByPrompt();
  const open = useOpenPrompt();
  if (acts.isLoading) return <Loading />;
  if (acts.isError) return <ErrorBox error={acts.error} onRetry={() => acts.refetch()} />;
  return (
    <>
      {open.isError && (
        <p className="error-box" role="alert">
          {errorMessage(open.error)}
        </p>
      )}
      {prompts.length === 0 ? (
        <div className="empty">
          <p>{emptyText}</p>
          <PushLink to="/perfil/temas" className="btn btn-soft">
            Elegir temas
          </PushLink>
        </div>
      ) : (
        <div className="list">
          {prompts.map((p) => (
            <PromptRow key={p.id} p={p} act={map.get(p.id)} onOpen={(x) => open.mutate(x.id)} busy={open.isPending} />
          ))}
        </div>
      )}
    </>
  );
}

export function FormatScreen() {
  const { format } = useParams();
  const topics = useActiveTopics();
  const f = FORMATS.find((x) => x.id === format);
  if (!f) {
    return (
      <main className="screen">
        <TopBar back="/jugar" title="Jugar" />
        <div className="empty">
          <p>Esta categoría no existe.</p>
        </div>
      </main>
    );
  }
  const prompts = topics ? PROMPTS.filter((p) => p.format === (f.id as Format) && topics.has(p.topic)) : [];
  return (
    <main className="screen">
      <div className="glow" />
      <TopBar back="/jugar" title={f.name} />
      <div className={`card format-hero ${f.tone}`}>
        <FormatArt format={f.id} size={84} />
        <p className="ink" style={{ margin: 0, fontWeight: 800 }}>
          {f.blurb}
        </p>
      </div>
      <div style={{ marginTop: 14 }}>
        {topics ? <PromptList prompts={prompts} emptyText="No hay propuestas de esta categoría en vuestros temas activos." /> : <Loading />}
      </div>
    </main>
  );
}

export function TopicScreen() {
  const { topic } = useParams();
  const topics = useActiveTopics();
  const t = TOPICS.find((x) => x.id === topic);
  const { map } = useByPrompt();
  if (!t) {
    return (
      <main className="screen">
        <TopBar back="/jugar" title="Jugar" />
        <div className="empty">
          <p>Este tema no existe.</p>
        </div>
      </main>
    );
  }
  const active = topics?.has(t.id);
  const prompts = PROMPTS.filter((p) => p.topic === t.id);
  const done = prompts.filter((p) => map.get(p.id)?.revealed).length;
  return (
    <main className="screen">
      <div className="glow" />
      <TopBar back="/jugar" title={t.name} />
      {!topics ? (
        <Loading />
      ) : !active ? (
        <div className="empty">
          <IconLock size={32} />
          <p>Este tema no está activo para los dos. {t.sensitive ? 'Es un tema sensible: necesita el sí de ambos.' : ''}</p>
          <PushLink to="/perfil/temas" className="btn btn-soft">
            Revisar temas
          </PushLink>
        </div>
      ) : (
        <>
          <div className="card" style={{ marginBottom: 14 }}>
            <span className="eyebrow">Progreso del tema</span>
            <span className="progress big" aria-hidden="true">
              <span style={{ width: `${(done / Math.max(1, prompts.length)) * 100}%` }} />
            </span>
            <span className="small muted">
              {done} de {prompts.length} completadas por los dos
            </span>
          </div>
          <PromptList prompts={prompts} emptyText="Este tema aún no tiene propuestas." />
        </>
      )}
    </main>
  );
}
