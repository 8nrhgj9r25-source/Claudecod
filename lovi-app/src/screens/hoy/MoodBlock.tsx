// Bloque principal de Hoy: estado de la pareja, alertas de enfado, medidor y envío en dos pasos.
import { useMutation } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { AngerFace, Face, PendingFace } from '../../components/Faces';
import { IconCheck, IconRetry } from '../../components/Icons';
import { MoodMeter } from '../../components/MoodMeter';
import { ErrorBox, PushLink, Sheet, toast } from '../../components/ui';
import { api } from '../../data/api';
import { useAlerts, useGestures, useInvalidate, useMoods } from '../../data/hooks';
import { useCtx } from '../../data/session';
import type { AlertNeed, AngerAlert, Level, MoodEntry, Need } from '../../data/types';
import { ALERT_NEEDS, alertInfo, levelName, NEEDS, needInfo } from '../../lib/copy';
import { errorMessage, isNetworkError } from '../../lib/errors';
import { drafts, uuid } from '../../lib/misc';
import { dayKey, timeHM } from '../../lib/time';

type Draft = { level: Level; need: Need | null; clientId: string; day: string };

function useTodayLatest() {
  const { me, partner, today, tz } = useCtx();
  const moods = useMoods();
  return useMemo(() => {
    const todays = (moods.data ?? []).filter((m) => dayKey(m.createdAt, tz) === today);
    const mine = todays.find((m) => m.authorId === me.id) ?? null;
    const theirs = partner ? todays.find((m) => m.authorId === partner.id) ?? null : null;
    return { mine, theirs, loading: moods.isLoading, error: moods.error, refetch: moods.refetch };
  }, [moods.data, moods.isLoading, moods.error, moods.refetch, me.id, partner, today, tz]);
}

// ───────── Estado de la pareja ─────────
export function PartnerStatus() {
  const { me, partner, tz } = useCtx();
  const { mine, theirs, loading, error, refetch } = useTodayLatest();
  const gestures = useGestures();
  const invalidate = useInvalidate();

  const sent = theirs ? (gestures.data ?? []).find((g) => g.moodId === theirs.id && g.fromUser === me.id) : undefined;
  const received = mine && partner ? (gestures.data ?? []).find((g) => g.moodId === mine.id && g.fromUser === partner.id) : undefined;

  const send = useMutation({
    mutationFn: (moodId: string) => api().sendGesture(moodId),
    onSuccess: () => invalidate('gestures', 'notices'),
  });

  if (!partner) {
    return (
      <section className="card partner-card solo" aria-label="Tu pareja">
        <PendingFace size={52} />
        <div>
          <h2 className="h2" style={{ fontSize: 17 }}>
            Aquí verás cómo se siente tu pareja
          </h2>
          <p className="small muted" style={{ margin: '4px 0 8px' }}>
            Puedes registrar tus estados desde ya. Cuando os vinculéis, lo verá en vuestro historial.
          </p>
          <PushLink to="/perfil/invitar" className="pill-action" style={{ color: 'var(--brand)' }}>
            Invitar a mi pareja
          </PushLink>
        </div>
      </section>
    );
  }

  if (loading) return <div className="card partner-card skeleton" style={{ height: 112 }} aria-busy="true" />;
  if (error) return <ErrorBox error={error} onRetry={() => refetch()} />;

  return (
    <section className="card partner-card" aria-label={`Cómo se siente ${partner.displayName}`} aria-live="polite">
      {theirs ? (
        <>
          <span className="partner-face pop-in" key={theirs.id}>
            <Face level={theirs.level} size={56} />
          </span>
          <div className="partner-text">
            <h2 className="h2">
              {partner.displayName} se siente {levelName(theirs.level)}
            </h2>
            <p className="small muted" style={{ margin: '2px 0 0' }}>
              Hoy a las {timeHM(theirs.createdAt, tz)}
              {theirs.need && <> · Le vendría bien {needInfo(theirs.need).want}</>}
            </p>
            {theirs.need &&
              (sent ? (
                <p className="gesture-done">
                  <IconCheck size={16} /> {needInfo(theirs.need).sent}
                </p>
              ) : (
                <button type="button" className="gesture-btn" disabled={send.isPending} onClick={() => send.mutate(theirs.id)}>
                  {send.isPending ? 'Enviando…' : needInfo(theirs.need).gesture}
                </button>
              ))}
            {send.isError && (
              <p className="tiny" role="alert" style={{ color: '#8e1c2f', margin: '6px 0 0' }}>
                {errorMessage(send.error)}
              </p>
            )}
          </div>
        </>
      ) : (
        <>
          <PendingFace size={56} />
          <div className="partner-text">
            <h2 className="h2" style={{ fontSize: 17 }}>
              {partner.displayName} aún no ha compartido cómo se siente hoy
            </h2>
          </div>
        </>
      )}
      <div className="own-line">
        {mine ? (
          <>
            <Face level={mine.level} size={20} />
            <span>
              Tú: {levelName(mine.level)} · {timeHM(mine.createdAt, tz)}
              {received && <strong className="received"> · {needInfo(received.kind).received(partner.displayName)} ❤️</strong>}
            </span>
          </>
        ) : (
          <span>Tú aún no has compartido cómo te sientes hoy</span>
        )}
      </div>
    </section>
  );
}

// ───────── Alertas de enfado activas ─────────
export function AlertCards() {
  const { me, partner, tz } = useCtx();
  const alerts = useAlerts();
  const invalidate = useInvalidate();
  const ack = useMutation({ mutationFn: (id: string) => api().ackAlert(id), onSuccess: () => invalidate('alerts', 'notices') });
  const resolve = useMutation({
    mutationFn: (id: string) => api().resolveAlert(id),
    onSuccess: () => {
      toast('Alerta cerrada', 'ok');
      invalidate('alerts', 'notices');
    },
  });
  const list = alerts.data ?? [];
  if (!list.length) return null;
  const sorted = [...list].sort((a, b) => (a.authorId === me.id ? 1 : 0) - (b.authorId === me.id ? 1 : 0));
  return (
    <div className="stack" style={{ gap: 10, marginTop: 12 }}>
      {sorted.map((a: AngerAlert) =>
        a.authorId === me.id ? (
          <section key={a.id} className="card alert-card mine" aria-label="Tu alerta de enfado">
            <AngerFace size={40} />
            <div style={{ flex: 1 }}>
              <p className="alert-title">
                Has avisado de que estás de enfado {alertInfo(a.need).tail.replace('y necesita', 'y necesitas').replace('y quiere', 'y quieres')}
              </p>
              <p className="tiny muted" style={{ margin: '2px 0 0' }}>
                Desde las {timeHM(a.createdAt, tz)} ·{' '}
                {a.acknowledgedAt ? <strong style={{ color: 'var(--brand)' }}>{partner?.displayName ?? 'Tu pareja'} te ha leído ❤️</strong> : 'Aún no lo ha leído'}
              </p>
            </div>
            <button type="button" className="btn btn-soft btn-small" disabled={resolve.isPending} onClick={() => resolve.mutate(a.id)}>
              Ya se me pasó
            </button>
          </section>
        ) : (
          <section key={a.id} className="card alert-card" aria-label={`Alerta de ${partner?.displayName ?? 'tu pareja'}`} role="status">
            <AngerFace size={40} />
            <div style={{ flex: 1 }}>
              <p className="alert-title">
                {partner?.displayName ?? 'Tu pareja'} está de enfado {alertInfo(a.need).tail}
              </p>
              <p className="tiny muted" style={{ margin: '2px 0 0' }}>
                Desde las {timeHM(a.createdAt, tz)}
              </p>
            </div>
            {a.acknowledgedAt ? (
              <span className="gesture-done small">
                <IconCheck size={16} /> Leído
              </span>
            ) : (
              <button type="button" className="btn btn-primary btn-small" disabled={ack.isPending} onClick={() => ack.mutate(a.id)}>
                Te he leído ❤️
              </button>
            )}
          </section>
        ),
      )}
      {(ack.isError || resolve.isError) && <ErrorBox error={ack.error ?? resolve.error} compact />}
    </div>
  );
}

// ───────── Medidor + compartir en dos pasos ─────────
export function ShareMood() {
  const { partner, today, tz, me } = useCtx();
  const { mine } = useTodayLatest();
  const invalidate = useInvalidate();
  const key = `${me.id}:mood`;
  const [draft, setDraftState] = useState<Draft | null>(() => {
    const d = drafts.get<Draft>(key);
    return d && d.day === today ? d : null;
  });
  const [justShared, setJustShared] = useState<MoodEntry | null>(null);

  const setDraft = (d: Draft | null) => {
    setDraftState(d);
    if (d) drafts.set(key, d);
    else drafts.clear(key);
  };

  useEffect(() => {
    if (draft && draft.day !== today) setDraft(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [today]);

  const share = useMutation({
    mutationFn: (d: Draft) => api().shareMood({ level: d.level, need: d.need, clientId: d.clientId }),
    onSuccess: (row) => {
      setDraft(null);
      setJustShared(row);
      toast(partner ? 'Compartido' : 'Guardado en tu historial', 'ok');
      invalidate('moods', 'stats');
      window.setTimeout(() => setJustShared(null), 4000);
    },
  });

  const value = draft?.level ?? mine?.level ?? null;

  return (
    <section className="mood-block" aria-labelledby="mood-q">
      <h2 id="mood-q" className="mood-question">
        ¿Cuánto cariño sientes ahora mismo?
      </h2>
      <MoodMeter
        value={value}
        confirmed={!draft && !!mine}
        disabled={share.isPending}
        onChange={(level) => setDraft({ level, need: draft?.need ?? null, clientId: draft?.clientId ?? uuid(), day: today })}
      />

      {draft ? (
        <div className="share-panel rise" aria-live="polite">
          <p className="need-q">Ahora me vendría bien…</p>
          <div className="need-chips" role="group" aria-label="Ahora me vendría bien (opcional)">
            {NEEDS.map((n) => (
              <button
                key={n.id}
                type="button"
                className="chip"
                aria-pressed={draft.need === n.id}
                disabled={share.isPending}
                onClick={() => setDraft({ ...draft, need: draft.need === n.id ? null : n.id })}
              >
                {n.label}
              </button>
            ))}
          </div>
          {!partner && (
            <p className="tiny muted" style={{ margin: '10px 2px 0' }}>
              Aún no tienes pareja vinculada: se guarda en tu historial y lo verá cuando os vinculéis.
            </p>
          )}
          {share.isError && (
            <div className="error-box" role="alert" style={{ marginTop: 10 }}>
              <span style={{ flex: 1 }}>{isNetworkError(share.error) ? 'No se ha podido enviar. Tu estado sigue aquí.' : errorMessage(share.error)}</span>
            </div>
          )}
          <div className="share-actions">
            <button type="button" className="btn btn-ghost" disabled={share.isPending} onClick={() => setDraft(null)}>
              Cancelar
            </button>
            <button type="button" className="btn btn-primary" disabled={share.isPending} onClick={() => share.mutate(draft)}>
              {share.isPending ? (partner ? 'Compartiendo…' : 'Guardando…') : share.isError ? (
                <>
                  <IconRetry size={18} /> Reintentar
                </>
              ) : partner ? (
                'Compartir'
              ) : (
                'Guardar'
              )}
            </button>
          </div>
        </div>
      ) : (
        <p className="meter-status small" aria-live="polite">
          {justShared ? (
            <>
              <IconCheck size={16} /> {partner ? 'Compartido' : 'Guardado'} a las {timeHM(justShared.createdAt, tz)}
            </>
          ) : mine ? (
            `Compartiste «${levelName(mine.level)}» a las ${timeHM(mine.createdAt, tz)}. Toca otra cara si cambia.`
          ) : (
            'Toca una cara o desliza. No se comparte hasta que lo confirmes.'
          )}
        </p>
      )}
    </section>
  );
}

// ───────── «Estoy de enfado» ─────────
export function AngerButton() {
  const { me, partner } = useCtx();
  const alerts = useAlerts();
  const invalidate = useInvalidate();
  const [open, setOpen] = useState(false);
  const [need, setNeed] = useState<AlertNeed | null>(null);
  const [clientId, setClientId] = useState(uuid);
  const active = (alerts.data ?? []).find((a) => a.authorId === me.id);

  const raise = useMutation({
    mutationFn: () => api().raiseAlert({ need: need!, clientId }),
    onSuccess: () => {
      setOpen(false);
      setNeed(null);
      setClientId(uuid());
      toast(`Hemos avisado a ${partner?.displayName ?? 'tu pareja'}`, 'ok');
      invalidate('alerts', 'notices');
    },
  });

  return (
    <>
      <button type="button" className="anger-btn" onClick={() => setOpen(true)} disabled={!!active} aria-describedby={active ? 'anger-active' : undefined}>
        <AngerFace size={30} />
        <span>Estoy de enfado</span>
      </button>
      {active && (
        <span id="anger-active" className="sr-only">
          Ya tienes una alerta activa
        </span>
      )}
      <Sheet open={open} onClose={() => setOpen(false)} title="¿Qué necesitas ahora?">
        <p className="small muted" style={{ marginTop: 0 }}>
          {partner
            ? `Avisaremos a ${partner.displayName} dentro de lovi. No cambia tu estado de cariño y solo tú puedes cerrarlo.`
            : 'Cuando vincules a tu pareja podrás avisarle desde aquí.'}
        </p>
        <div className="stack" role="radiogroup" aria-label="¿Qué necesitas ahora?" style={{ gap: 8 }}>
          {ALERT_NEEDS.map((n) => (
            <button
              key={n.id}
              type="button"
              role="radio"
              aria-checked={need === n.id}
              className={`option-row${need === n.id ? ' on' : ''}`}
              onClick={() => setNeed(n.id)}
              disabled={!partner}
            >
              <span className="radio-dot" aria-hidden="true" />
              {n.label}
            </button>
          ))}
        </div>
        {raise.isError && <div style={{ marginTop: 10 }}><ErrorBox error={raise.error} compact /></div>}
        <div className="stack" style={{ marginTop: 16, gap: 6 }}>
          <button type="button" className="btn btn-primary btn-block" disabled={!partner || !need || raise.isPending} onClick={() => raise.mutate()}>
            {raise.isPending ? 'Avisando…' : raise.isError ? 'Reintentar' : 'Avisar a mi pareja'}
          </button>
          <button type="button" className="btn btn-ghost btn-block" onClick={() => setOpen(false)}>
            Cancelar
          </button>
        </div>
      </Sheet>
    </>
  );
}
