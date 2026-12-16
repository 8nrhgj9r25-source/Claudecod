// Cabecera de Hoy: logo, los dos avatares unidos por un arco discontinuo con un corazón en el centro.
// Tocar tu avatar permite publicar o quitar un pensamiento breve.
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Avatar, SilhouetteAvatar } from '../../components/Avatar';
import { Brand } from '../../components/Brand';
import { IconHeart, IconPlus } from '../../components/Icons';
import { PushLink, Sheet, toast } from '../../components/ui';
import { api } from '../../data/api';
import { useDistance, useInvalidate } from '../../data/hooks';
import { useCtx } from '../../data/session';
import { errorMessage } from '../../lib/errors';

function Bubble({ text, side }: { text: string; side: 'left' | 'right' }) {
  return (
    <div className={`thought ${side}`} title={text}>
      {text}
    </div>
  );
}

export function CoupleHeader() {
  const { me, partner } = useCtx();
  const distance = useDistance();
  const invalidate = useInvalidate();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');

  const save = useMutation({
    mutationFn: (text: string | null) => api().setThought(text),
    onSuccess: (_r, text) => {
      setOpen(false);
      toast(text ? 'Pensamiento publicado' : 'Pensamiento quitado', 'ok');
      invalidate('ctx');
    },
  });

  const km = distance.data?.state === 'ok' ? distance.data.km : null;

  return (
    <header className="couple-header">
      <div className="brand-row">
        <Brand height={30} />
      </div>
      <div className="couple">
        <div className="person">
          {me.thought && <Bubble text={me.thought} side="left" />}
          <button
            type="button"
            className="avatar-btn"
            aria-label={me.thought ? `Tu pensamiento: ${me.thought}. Cambiar o quitar` : '¿En qué piensas? Publicar un pensamiento'}
            onClick={() => {
              setDraft(me.thought ?? '');
              setOpen(true);
            }}
          >
            <Avatar profile={me} size={76} />
            {!me.thought && (
              <span className="avatar-plus" aria-hidden="true">
                <IconPlus size={14} />
              </span>
            )}
          </button>
          <span className="person-name">{me.displayName || 'Tú'}</span>
        </div>

        <div className="arc" aria-hidden={km == null}>
          <svg viewBox="0 0 120 44" preserveAspectRatio="none" aria-hidden="true">
            <path d="M4 40C24 6 96 6 116 40" fill="none" stroke="rgba(173,20,87,.55)" strokeWidth="2" strokeDasharray="4 5" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
          <span className="arc-heart">
            <IconHeart size={16} filled />
          </span>
          {km != null && <span className="arc-km">{km === 0 ? 'Muy cerca' : `≈ ${km.toLocaleString('es-ES')} km`}</span>}
        </div>

        <div className="person">
          {partner ? (
            <>
              {partner.thought && <Bubble text={partner.thought} side="right" />}
              <div className="avatar-btn" role="img" aria-label={partner.thought ? `${partner.displayName} piensa: ${partner.thought}` : partner.displayName}>
                <Avatar profile={partner} size={76} />
              </div>
              <span className="person-name">{partner.displayName}</span>
            </>
          ) : (
            <>
              <PushLink to="/perfil/invitar" className="avatar-btn" aria-label="Invitar a mi pareja">
                <SilhouetteAvatar size={76} />
              </PushLink>
              <PushLink to="/perfil/invitar" className="invite-link">
                Invitar a mi pareja
              </PushLink>
            </>
          )}
        </div>
      </div>

      <Sheet open={open} onClose={() => setOpen(false)} title="¿En qué piensas?">
        <p className="muted small" style={{ marginTop: 0 }}>
          {partner ? `Lo verá ${partner.displayName} junto a tu foto hasta que lo quites.` : 'Lo verá tu pareja cuando os vinculéis.'}
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            save.mutate(draft.trim() || null);
          }}
          className="stack"
        >
          <input
            className="input"
            value={draft}
            maxLength={80}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Pensando en el finde…"
            aria-label="Tu pensamiento"
            data-autofocus
            enterKeyHint="send"
          />
          <div className="tiny muted" style={{ textAlign: 'right' }}>
            {[...draft].length}/80
          </div>
          {save.isError && <div className="error-box">{errorMessage(save.error)}</div>}
          <button className="btn btn-primary btn-block" disabled={!draft.trim() || save.isPending}>
            {save.isPending ? 'Publicando…' : 'Publicar'}
          </button>
          {me.thought && (
            <button type="button" className="btn btn-ghost btn-block" disabled={save.isPending} onClick={() => save.mutate(null)}>
              Quitar pensamiento
            </button>
          )}
        </form>
      </Sheet>
    </header>
  );
}
