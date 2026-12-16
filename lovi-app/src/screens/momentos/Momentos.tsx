// Momentos: «Nuestro diario» (recuerdos y días especiales) e «Historial lovi» (todos los estados).
import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { Avatar } from '../../components/Avatar';
import { Face } from '../../components/Faces';
import { DiaryFan, MemoryArt, SpecialDayArt } from '../../components/Illustrations';
import { IconMap, IconPin, IconPlus, IconStar } from '../../components/Icons';
import { ErrorBox, Loading, PushLink, Segmented, Sheet, usePushNavigate } from '../../components/ui';
import { useFileUrl, useGestures, useMemories, useMoods } from '../../data/hooks';
import { useCtx } from '../../data/session';
import type { Memory, MoodEntry } from '../../data/types';
import { levelName, needInfo } from '../../lib/copy';
import { dayKey, dayLabel, shortDate, timeHM } from '../../lib/time';
import worldNames from './countryNames';

function MomentsHeader({ onAdd }: { onAdd: () => void }) {
  const loc = useLocation();
  const navigate = useNavigate();
  const tab = loc.pathname.startsWith('/momentos/historial') ? 'historial' : 'diario';
  return (
    <>
      <div className="row" style={{ justifyContent: 'space-between', minHeight: 48 }}>
        <h1 className="h1">Momentos</h1>
        {tab === 'diario' && (
          <div className="row" style={{ gap: 8 }}>
            <PushLink to="/momentos/mapa" className="circle-btn" aria-label="Mapa de recuerdos">
              <IconMap size={20} />
            </PushLink>
            <button type="button" className="circle-btn add-btn" aria-label="Añadir recuerdo o día especial" onClick={onAdd}>
              <IconPlus />
            </button>
          </div>
        )}
      </div>
      <Segmented
        label="Vista de Momentos"
        value={tab}
        options={[
          { id: 'diario', label: 'Nuestro diario' },
          { id: 'historial', label: 'Historial lovi' },
        ]}
        onChange={(v) => navigate(v === 'diario' ? '/momentos' : '/momentos/historial', { replace: true })}
      />
    </>
  );
}

function MemoryThumb({ m }: { m: Memory }) {
  const url = useFileUrl(m.photoPath);
  if (!m.photoPath) {
    return (
      <span className={`memory-thumb placeholder ${m.kind}`} aria-hidden="true">
        {m.kind === 'especial' ? <IconStar size={26} filled /> : <IconPin size={26} />}
      </span>
    );
  }
  return url.data ? <img className="memory-thumb" src={url.data} alt="" loading="lazy" /> : <span className="memory-thumb skeleton" aria-hidden="true" />;
}

const monthFmt = new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric', timeZone: 'UTC' });

export function Diary() {
  const memories = useMemories();
  const go = usePushNavigate();
  const [sheet, setSheet] = useState(false);
  const list = memories.data ?? [];
  const groups = useMemo(() => {
    const g = new Map<string, Memory[]>();
    for (const m of list) {
      const k = m.happenedOn.slice(0, 7);
      g.set(k, [...(g.get(k) ?? []), m]);
    }
    return [...g.entries()];
  }, [list]);
  const places = list.filter((m) => m.place?.lat != null);
  const countries = new Set(list.map((m) => m.place?.countryCode).filter(Boolean));

  return (
    <main className="screen momentos">
      <div className="glow" />
      <MomentsHeader onAdd={() => setSheet(true)} />
      {memories.isLoading ? (
        <div style={{ marginTop: 18 }}>
          <Loading />
        </div>
      ) : memories.isError ? (
        <div style={{ marginTop: 18 }}>
          <ErrorBox error={memories.error} onRetry={() => memories.refetch()} />
        </div>
      ) : list.length === 0 ? (
        <div className="empty diary-empty">
          <DiaryFan open={!sheet} />
          <h3>Vuestro diario está vacío</h3>
          <p>Guardad recuerdos y días especiales con foto, fecha y, si queréis, el lugar.</p>
          <button type="button" className="btn btn-primary" onClick={() => setSheet(true)}>
            <IconPlus size={18} /> Añadir el primero
          </button>
        </div>
      ) : (
        <>
          <PushLink to="/momentos/mapa" className="card map-entry tone-menta">
            <span className="icon-bubble" style={{ background: 'rgba(31,107,74,.12)', color: 'var(--mint-ink)' }}>
              <IconMap size={20} />
            </span>
            <span style={{ flex: 1 }}>
              <strong>Mapa de recuerdos</strong>
              <span className="small muted" style={{ display: 'block' }}>
                {places.length} {places.length === 1 ? 'lugar' : 'lugares'} · {countries.size} {countries.size === 1 ? 'país' : 'países'} visitados
              </span>
            </span>
          </PushLink>
          {groups.map(([month, items]) => (
            <section key={month} className="section" style={{ marginTop: 20 }}>
              <h2 className="eyebrow muted" style={{ margin: '0 0 10px' }}>
                {monthFmt.format(new Date(month + '-15T12:00:00Z'))}
              </h2>
              <div className="stack" style={{ gap: 10 }}>
                {items.map((m) => (
                  <PushLink key={m.id} to={`/momentos/recuerdo/${m.id}`} className="card memory-card">
                    <MemoryThumb m={m} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      {m.kind === 'especial' && <span className="badge-special">Día especial</span>}
                      <strong className="memory-title">{m.title}</strong>
                      <span className="tiny muted" style={{ display: 'block' }}>
                        {shortDate(m.happenedOn)}
                        {m.happenedTime && ` · ${m.happenedTime}`}
                        {m.place?.name && ` · ${m.place.name}`}
                        {m.place?.countryCode && !m.place.name && ` · ${worldNames[m.place.countryCode] ?? m.place.countryCode}`}
                      </span>
                    </span>
                  </PushLink>
                ))}
              </div>
            </section>
          ))}
        </>
      )}
      {/* Como en la referencia: dos opciones grandes, una al lado de la otra. */}
      <Sheet open={sheet} onClose={() => setSheet(false)} title="Añadir a vuestro diario">
        <div className="create-grid">
          <button
            type="button"
            className="create-tile"
            onClick={() => {
              setSheet(false);
              go('/momentos/recuerdo/nuevo?tipo=recuerdo');
            }}
          >
            <MemoryArt />
            <strong>Recuerdo</strong>
            <span className="tiny muted">Una foto, un plan, un lugar</span>
          </button>
          <button
            type="button"
            className="create-tile"
            onClick={() => {
              setSheet(false);
              go('/momentos/recuerdo/nuevo?tipo=especial');
            }}
          >
            <SpecialDayArt />
            <strong>Día especial</strong>
            <span className="tiny muted">Aniversarios y primeras veces</span>
          </button>
        </div>
      </Sheet>
    </main>
  );
}

export function History() {
  const { me, partner, tz, today } = useCtx();
  const moods = useMoods();
  const gestures = useGestures();
  const days = useMemo(() => {
    const g = new Map<string, MoodEntry[]>();
    for (const m of moods.data ?? []) {
      const k = dayKey(m.createdAt, tz);
      g.set(k, [...(g.get(k) ?? []), m]);
    }
    return [...g.entries()];
  }, [moods.data, tz]);
  const who = (id: string) => (id === me.id ? me : id === partner?.id ? partner : null);

  return (
    <main className="screen momentos">
      <div className="glow" />
      <MomentsHeader onAdd={() => {}} />
      {moods.isLoading ? (
        <div style={{ marginTop: 18 }}>
          <Loading />
        </div>
      ) : moods.isError ? (
        <div style={{ marginTop: 18 }}>
          <ErrorBox error={moods.error} onRetry={() => moods.refetch()} />
        </div>
      ) : days.length === 0 ? (
        <div className="empty">
          <Face level={3} size={64} />
          <h3>Aún no hay estados</h3>
          <p>Cuando compartáis cómo os sentís, aparecerá aquí, día a día.</p>
          <PushLink to="/hoy" className="btn btn-primary">
            Compartir cómo me siento
          </PushLink>
        </div>
      ) : (
        <div className="history">
          {days.map(([day, entries]) => (
            <section key={day} className="history-day">
              <h2 className="history-date">{dayLabel(day, today)}</h2>
              <ol className="list history-list">
                {entries.map((m) => {
                  const p = who(m.authorId);
                  const reply = (gestures.data ?? []).find((g) => g.moodId === m.id);
                  return (
                    <li key={m.id} className="list-item history-item">
                      {p ? <Avatar profile={p} size={34} /> : <span style={{ width: 34 }} />}
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: 'block', fontWeight: 800 }}>
                          {m.authorId === me.id ? 'Tú' : p?.displayName ?? 'Antigua pareja'} · {levelName(m.level)}
                        </span>
                        <span className="tiny muted">
                          {timeHM(m.createdAt, tz)}
                          {m.need && ` · Le vendría bien ${needInfo(m.need).want}`}
                          {reply && ` · ${reply.fromUser === me.id ? 'Respondiste' : `${who(reply.fromUser)?.displayName ?? 'Respondió'} respondió`}: «${needInfo(reply.kind).gesture}»`}
                        </span>
                      </span>
                      <Face level={m.level} size={34} title={levelName(m.level)} />
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
          <p className="tiny muted center">Se muestran los últimos 60 días. Las alertas de enfado no forman parte del historial.</p>
        </div>
      )}
    </main>
  );
}
