// Una pregunta o juego. Las respuestas son privadas hasta que los dos responden (lo impone el
// servidor); «Saltar» no revela nada y se puede retomar. Tras revelarse, se pueden volver a ver.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { topicName } from '../../catalog/catalog';
import { Avatar } from '../../components/Avatar';
import { FormatArt, TipsArt } from '../../components/Illustrations';
import { IconCamera, IconCheck, IconImage, IconLock } from '../../components/Icons';
import { Dialog, ErrorBox, Loading, TopBar, toast, useLeaveGuard } from '../../components/ui';
import { api } from '../../data/api';
import { useActivity, useFileUrl } from '../../data/hooks';
import { useCtx } from '../../data/session';
import type { ActivityView, Answer, Profile } from '../../data/types';
import { formatInfo } from '../../lib/copy';
import { errorCode, errorMessage } from '../../lib/errors';
import { sanitizeImage } from '../../lib/images';
import { drafts } from '../../lib/misc';
import { DrawingCanvas, exportDrawing, type Stroke } from './DrawingCanvas';

type Draft = { text?: string; choice?: string | null; note?: string; strokes?: Stroke[] };

function choiceLabel(a: ActivityView, ans: Answer, author: Profile, me: Profile, partner: Profile | null) {
  const f = a.prompt.format;
  if (f === 'quien') {
    const picked = ans.choice === 'yo' ? author : author.id === me.id ? partner : me;
    return picked?.displayName ?? 'Tu pareja';
  }
  if (f === 'esto') return ans.choice === 'a' ? a.prompt.optionA : a.prompt.optionB;
  if (f === 'nunca') return ans.choice === 'si' ? 'Yo sí' : 'Yo nunca';
  return null;
}

function AnswerImage({ path, alt }: { path: string; alt: string }) {
  const url = useFileUrl(path);
  if (url.isError) return <div className="answer-img missing">No se pudo cargar la imagen</div>;
  return url.data ? <img className="answer-img" src={url.data} alt={alt} /> : <div className="answer-img skeleton" aria-hidden="true" />;
}

function AnswerView({ a, ans, author }: { a: ActivityView; ans: Answer; author: Profile }) {
  const { me, partner } = useCtx();
  const label = choiceLabel(a, ans, author, me, partner);
  const mine = author.id === me.id;
  return (
    <div className={`answer ${mine ? 'mine' : 'theirs'}`}>
      <div className="row" style={{ gap: 8 }}>
        <Avatar profile={author} size={30} />
        <strong>{mine ? 'Tú' : author.displayName}</strong>
      </div>
      {label && (
        <p className="answer-choice">
          {a.prompt.format !== 'nunca' && <span className="choice-caption">{mine ? 'Tu elección' : `Elección de ${author.displayName}`}</span>}
          {label}
        </p>
      )}
      {ans.textValue && <p className="answer-text">{ans.textValue}</p>}
      {ans.filePath && <AnswerImage path={ans.filePath} alt={a.prompt.format === 'dibujo' ? `Dibujo de ${mine ? 'ti' : author.displayName}` : `Foto de ${mine ? 'ti' : author.displayName}`} />}
      {ans.note && <p className="answer-note">«{ans.note}»</p>}
    </div>
  );
}

function Reveal({ a }: { a: ActivityView }) {
  const { me, partner } = useCtx();
  if (!a.mine || !a.partner || !partner) return null;
  const same = ['quien', 'esto', 'nunca'].includes(a.prompt.format) && (a.prompt.format === 'quien' ? choiceLabel(a, a.mine, me, me, partner) === choiceLabel(a, a.partner, partner, me, partner) : a.mine.choice === a.partner.choice);
  return (
    <section className="reveal" aria-label="Vuestras respuestas">
      {['quien', 'esto', 'nunca'].includes(a.prompt.format) && <p className="reveal-match">{same ? '¡Coincidís!' : 'Habéis elegido distinto'}</p>}
      <div className="answers">
        <AnswerView a={a} ans={a.mine} author={me} />
        <AnswerView a={a} ans={a.partner} author={partner} />
      </div>
    </section>
  );
}

export default function Actividad() {
  const { id } = useParams();
  const { me, partner } = useCtx();
  const q = useActivity(id);
  const qc = useQueryClient();
  const a = q.data;
  const draftKey = `${me.id}:act:${id}`;
  const [draft, setDraftState] = useState<Draft>(() => drafts.get<Draft>(draftKey) ?? {});
  const [editing, setEditing] = useState(false);
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [tips, setTips] = useState(!me.tipsSeenAt);
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);

  const setDraft = (d: Draft) => {
    setDraftState(d);
    if (d.strokes?.length || d.text || d.choice || d.note) drafts.set(draftKey, d);
    else drafts.clear(draftKey);
  };

  useEffect(
    () => () => {
      if (photo) URL.revokeObjectURL(photo.url);
    },
    [photo],
  );

  const refresh = async () => {
    await Promise.all(['activity', 'activities', 'daily', 'notices', 'stats'].map((k) => qc.invalidateQueries({ queryKey: [k] })));
  };

  const submit = useMutation({
    mutationFn: async (status: 'answered' | 'skipped') => {
      if (!a) throw new Error('not_found');
      let filePath: string | null = null;
      if (status === 'answered' && a.prompt.format === 'dibujo') {
        const png = await exportDrawing(draft.strokes ?? []);
        filePath = await api().uploadAnswerFile(a, png, 'png');
      }
      if (status === 'answered' && a.prompt.format === 'foto') {
        if (!photo) throw new Error('missing_file');
        filePath = await api().uploadAnswerFile(a, photo.blob, 'jpg');
      }
      return api().submitAnswer({
        activityId: a.id,
        status,
        text: draft.text ?? null,
        choice: draft.choice ?? null,
        filePath,
        note: draft.note ?? null,
      });
    },
    onSuccess: async (view, status) => {
      guard.allowLeave();
      drafts.clear(draftKey);
      setDraftState({});
      setPhoto(null);
      setEditing(false);
      qc.setQueryData(['activity', id], view);
      await refresh();
      if (status === 'skipped') toast('Pregunta saltada. Puedes retomarla cuando quieras.');
      else if (view.revealed) toast('¡Ya podéis ver vuestras respuestas!', 'ok');
      else toast('Respuesta guardada', 'ok');
    },
    onError: (e) => {
      if (errorCode(e) === 'locked') refresh();
    },
  });

  const tipsSeen = useMutation({
    mutationFn: () => api().markTipsSeen(),
    onSettled: () => qc.invalidateQueries({ queryKey: ['ctx'] }),
  });

  const answering = !!a && !a.revealed && (a.mine?.status !== 'answered' || editing);
  const dirtyDrawing = answering && a?.prompt.format === 'dibujo' && !!draft.strokes?.length && !submit.isSuccess;
  const guard = useLeaveGuard(!!dirtyDrawing, {
    title: '¿Salir sin enviar el dibujo?',
    body: 'Se perderá lo que has dibujado.',
    confirm: 'Salir',
    cancel: 'Seguir dibujando',
  });

  if (q.isLoading) {
    return (
      <main className="screen full">
        <TopBar back="/jugar" />
        <Loading />
      </main>
    );
  }
  if (q.isError || !a) {
    return (
      <main className="screen full">
        <TopBar back="/jugar" />
        {errorCode(q.error) === 'not_found' ? (
          <div className="empty">
            <IconLock size={32} />
            <h3>Ya no está disponible</h3>
            <p>Esta actividad pertenece a un espacio al que ya no tienes acceso.</p>
          </div>
        ) : (
          <ErrorBox error={q.error} onRetry={() => q.refetch()} />
        )}
      </main>
    );
  }

  const f = formatInfo(a.prompt.format);
  const canSend =
    a.prompt.format === 'conversacion'
      ? !!draft.text?.trim()
      : a.prompt.format === 'foto'
        ? !!photo
        : a.prompt.format === 'dibujo'
          ? !!draft.strokes?.length
          : !!draft.choice;

  const options: { id: string; label: string; avatar?: Profile | null }[] =
    a.prompt.format === 'quien'
      ? [
          { id: 'yo', label: 'Yo', avatar: me },
          { id: 'pareja', label: partner?.displayName ?? 'Mi pareja', avatar: partner },
        ]
      : a.prompt.format === 'esto'
        ? [
            { id: 'a', label: a.prompt.optionA ?? 'Esto' },
            { id: 'b', label: a.prompt.optionB ?? 'Aquello' },
          ]
        : a.prompt.format === 'nunca'
          ? [
              { id: 'si', label: 'Yo sí' },
              { id: 'no', label: 'Yo nunca' },
            ]
          : [];

  const onPhoto = async (file: File | undefined) => {
    if (!file) return;
    try {
      const blob = await sanitizeImage(file, { maxSide: 1600 });
      setPhoto({ blob, url: URL.createObjectURL(blob) });
    } catch (e) {
      toast(errorMessage(e), 'error');
    }
  };

  const isDrawing = answering && a.prompt.format === 'dibujo';

  return (
    <main className={`screen full actividad${isDrawing ? ' drawing' : ''}`}>
      <div className="glow" />
      <TopBar
        back="/jugar"
        title={f.name}
        right={
          answering && a.mine?.status !== 'answered' ? (
            <button type="button" className="btn btn-ghost btn-small" disabled={submit.isPending} onClick={() => submit.mutate('skipped')}>
              Saltar
            </button>
          ) : undefined
        }
      />

      <div className={`card activity-hero ${f.tone}`}>
        <div style={{ flex: 1 }}>
          <span className="eyebrow ink">{topicName(a.prompt.topic)}</span>
          <h1 className="activity-q">{a.prompt.text}</h1>
        </div>
        {!isDrawing && <FormatArt format={a.prompt.format} size={64} />}
      </div>

      {!a.revealed && partner && (
        <p className="small muted status-line">
          {a.partnerAnswered
            ? a.mine?.status === 'answered'
              ? null
              : `${partner.displayName} ya ha respondido. Responde para ver su respuesta.`
            : a.mine?.status === 'answered'
              ? `Esperando a ${partner.displayName}. Veréis las dos respuestas cuando responda.`
              : `${partner.displayName} no verá tu respuesta hasta que responda la suya.`}
        </p>
      )}
      {!partner && !a.revealed && <p className="small muted status-line">Cuando tu pareja se una, veréis las respuestas de los dos.</p>}

      {a.revealed && <Reveal a={a} />}

      {!a.revealed && a.mine?.status === 'answered' && !editing && (
        <section className="stack" style={{ marginTop: 12 }}>
          <div className="saved-pill">
            <IconCheck size={16} /> Tu respuesta está guardada
          </div>
          <AnswerView a={a} ans={a.mine} author={me} />
          {a.prompt.format !== 'dibujo' && a.prompt.format !== 'foto' && (
            <button
              type="button"
              className="btn btn-soft"
              onClick={() => {
                setDraft({ text: a.mine?.textValue ?? '', choice: a.mine?.choice ?? null, note: a.mine?.note ?? '' });
                setEditing(true);
              }}
            >
              Cambiar mi respuesta
            </button>
          )}
        </section>
      )}

      {!a.revealed && a.mine?.status === 'skipped' && !editing && (
        <div className="info-note" style={{ marginTop: 12 }}>
          Has saltado esta pregunta. Puedes responderla cuando quieras.
        </div>
      )}

      {answering && (
        <section className="answer-form" style={{ marginTop: 14 }}>
          {a.prompt.format === 'conversacion' && (
            <textarea
              className="textarea"
              rows={5}
              maxLength={2000}
              value={draft.text ?? ''}
              placeholder="Escribe tu respuesta…"
              aria-label="Tu respuesta"
              onChange={(e) => setDraft({ ...draft, text: e.target.value })}
            />
          )}

          {options.length > 0 && (
            <div className={`options ${a.prompt.format}`} role="radiogroup" aria-label="Elige una opción">
              {options.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={draft.choice === o.id}
                  aria-label={o.label}
                  className={`option-card${draft.choice === o.id ? ' on' : ''}`}
                  onClick={() => setDraft({ ...draft, choice: o.id })}
                >
                  {o.avatar !== undefined && (o.avatar ? <Avatar profile={o.avatar} size={64} /> : <span className="option-blank" aria-hidden="true" />)}
                  <span>{o.label}</span>
                </button>
              ))}
            </div>
          )}

          {a.prompt.format === 'foto' && (
            <div className="stack">
              {photo ? (
                <img className="answer-img" src={photo.url} alt="Tu foto, sin enviar" />
              ) : (
                <div className="photo-pick">
                  <button type="button" className="btn btn-primary" onClick={() => camRef.current?.click()}>
                    <IconCamera size={18} /> Hacer foto
                  </button>
                  <button type="button" className="btn btn-soft" onClick={() => galRef.current?.click()}>
                    <IconImage size={18} /> Elegir de la galería
                  </button>
                </div>
              )}
              {photo && (
                <button type="button" className="btn btn-ghost btn-small" onClick={() => setPhoto(null)}>
                  Cambiar foto
                </button>
              )}
              <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => (onPhoto(e.target.files?.[0]), (e.target.value = ''))} />
              <input ref={galRef} type="file" accept="image/*" hidden onChange={(e) => (onPhoto(e.target.files?.[0]), (e.target.value = ''))} />
              <input className="input" maxLength={280} value={draft.note ?? ''} placeholder="Añade una nota (opcional)" aria-label="Nota opcional" onChange={(e) => setDraft({ ...draft, note: e.target.value })} />
              <p className="tiny muted" style={{ margin: 0 }}>
                Antes de subirla quitamos los datos de ubicación de la foto.
              </p>
            </div>
          )}

          {a.prompt.format === 'dibujo' && (
            <DrawingCanvas
              strokes={draft.strokes ?? []}
              onStrokes={(s) => setDraft({ ...draft, strokes: s })}
              note={draft.note ?? ''}
              onNote={(n) => setDraft({ ...draft, note: n })}
              onSend={() => submit.mutate('answered')}
              sending={submit.isPending}
            />
          )}

          {submit.isError && (
            <div className="error-box" role="alert">
              <span style={{ flex: 1 }}>{errorMessage(submit.error)}</span>
              {errorCode(submit.error) !== 'locked' && (
                <button type="button" className="btn btn-soft btn-small" onClick={() => submit.mutate('answered')}>
                  Reintentar
                </button>
              )}
            </div>
          )}

          {a.prompt.format !== 'dibujo' && (
            <div className="cta-dock row" style={{ gap: 8 }}>
              {editing && (
                <button type="button" className="btn btn-ghost" onClick={() => setEditing(false)}>
                  Cancelar
                </button>
              )}
              <button type="button" className="btn btn-primary btn-block" disabled={!canSend || submit.isPending} onClick={() => submit.mutate('answered')}>
                {submit.isPending ? 'Enviando…' : 'Enviar'}
              </button>
            </div>
          )}
        </section>
      )}

      {guard.dialog}

      <Dialog
        open={tips && answering}
        art={<TipsArt size={150} />}
        title="Puedes saltar cualquier pregunta"
        confirmLabel="Entendido"
        hideCancel
        onConfirm={() => {
          setTips(false);
          tipsSeen.mutate();
        }}
        onCancel={() => {
          setTips(false);
          tipsSeen.mutate();
        }}
      >
        <p style={{ margin: 0 }}>Si una pregunta no os apetece, pulsa «Saltar». Tu respuesta es privada hasta que respondáis los dos.</p>
      </Dialog>
    </main>
  );
}
