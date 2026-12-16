// Invitar a la pareja (enlace de un solo uso 24 h + código de 8 cifras 1 h) y unirse a su espacio.
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { AvatarArt } from '../../components/Avatar';
import { HeartsArt, MailboxArt } from '../../components/Illustrations';
import { IconCheck, IconCopy, IconShare } from '../../components/Icons';
import { Dialog, ErrorBox, toast } from '../../components/ui';
import { api } from '../../data/api';
import { useMemories, useMoods, useNotes } from '../../data/hooks';
import { useCtx } from '../../data/session';
import type { InviteCreated, InvitePreview } from '../../data/types';
import { siteUrl } from '../../lib/env';
import { errorCode, errorMessage } from '../../lib/errors';
import { durationParts } from '../../lib/time';

// La invitación pendiente sobrevive a que el enlace mágico se abra en otra pestaña (caduca en 1 h).
const PENDING_INVITE = 'lovi-pending-invite';
export const pendingInvite = {
  set(token: string) {
    localStorage.setItem(PENDING_INVITE, JSON.stringify({ token, exp: Date.now() + 3600e3 }));
  },
  get(): string | null {
    try {
      const v = JSON.parse(localStorage.getItem(PENDING_INVITE) ?? 'null') as { token: string; exp: number } | null;
      if (!v || v.exp < Date.now()) {
        localStorage.removeItem(PENDING_INVITE);
        return null;
      }
      return v.token;
    } catch {
      return null;
    }
  },
  clear() {
    localStorage.removeItem(PENDING_INVITE);
  },
};

function fmtCode(c: string) {
  return `${c.slice(0, 4)} ${c.slice(4)}`;
}

function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), ms);
    return () => window.clearInterval(t);
  }, [ms]);
  return now;
}

function Remaining({ iso }: { iso: string }) {
  const now = useNow(1000);
  const ms = new Date(iso).getTime() - now;
  if (ms <= 0) return <>caducado</>;
  const p = durationParts(ms);
  return <>{p.h > 0 ? `${p.h} h ${p.m} min` : `${p.m} min ${String(p.s).padStart(2, '0')} s`}</>;
}

/** Qué verá la pareja al unirse: se avisa antes de invitar. */
function SharedHistoryNote() {
  const { me } = useCtx();
  const moods = useMoods();
  const notes = useNotes();
  const memories = useMemories();
  const own = (moods.data ?? []).filter((m) => m.authorId === me.id).length;
  const n = (notes.data ?? []).length;
  const r = (memories.data ?? []).length;
  if (!own && !n && !r) {
    return <p className="small muted">Vuestro espacio empezará vacío: todo lo que compartáis a partir de ahora lo veréis los dos.</p>;
  }
  return (
    <p className="small info-note">
      Al unirse, tu pareja verá lo que ya guardaste en este espacio: {own} {own === 1 ? 'estado' : 'estados'}, {n} {n === 1 ? 'nota' : 'notas'} y {r}{' '}
      {r === 1 ? 'recuerdo' : 'recuerdos'}.
    </p>
  );
}

export function InvitePanel({ onContinue }: { onContinue?: () => void }) {
  const { partner } = useCtx();
  const qc = useQueryClient();
  const [inv, setInv] = useState<InviteCreated | null>(null);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const link = inv ? `${siteUrl()}/unirme#t=${inv.token}` : '';
  const now = useNow(5000);

  const create = useMutation({ mutationFn: () => api().createInvite(), onSuccess: setInv });
  const revoke = useMutation({
    mutationFn: () => api().revokeInvite(inv!.inviteId),
    onSuccess: () => {
      setInv(null);
      setConfirmRevoke(false);
      toast('Invitación anulada', 'ok');
      qc.invalidateQueries({ queryKey: ['invites'] });
    },
  });

  if (partner) {
    return (
      <div className="empty rise">
        <HeartsArt size={130} />
        <h3>¡Pareja conectada!</h3>
        <p>Ya compartís espacio con {partner.displayName}.</p>
        {onContinue && (
          <button type="button" className="btn btn-primary" onClick={onContinue}>
            Continuar
          </button>
        )}
      </div>
    );
  }

  const share = async () => {
    const text = `Únete a nuestro espacio en lovi. Enlace (24 h): ${link} · Código (1 h): ${inv!.code}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'lovi', text: 'Únete a nuestro espacio en lovi', url: link });
        return;
      } catch (e) {
        if ((e as DOMException).name === 'AbortError') return;
      }
    }
    // Sin HTTPS el portapapeles no existe: no se puede dar por copiado.
    try {
      await navigator.clipboard.writeText(text);
      toast('Invitación copiada', 'ok');
    } catch {
      toast('No se ha podido copiar. Selecciona el código y cópialo a mano.', 'error');
    }
  };

  const copy = async (what: 'link' | 'code') => {
    try {
      await navigator.clipboard.writeText(what === 'link' ? link : inv!.code);
      toast(what === 'link' ? 'Enlace copiado' : 'Código copiado', 'ok');
    } catch {
      toast('No se ha podido copiar. Selecciónalo y cópialo a mano.', 'error');
    }
  };

  const codeExpired = inv && new Date(inv.codeExpiresAt).getTime() <= now;

  return (
    <div className="stack invite-panel">
      {!inv ? (
        <>
          <div className="center rise">
            <MailboxArt size={180} />
          </div>
          <SharedHistoryNote />
          {create.isError && <ErrorBox error={create.error} />}
          <button type="button" className="btn btn-primary btn-block" disabled={create.isPending} onClick={() => create.mutate()}>
            {create.isPending ? 'Creando…' : 'Crear invitación'}
          </button>
        </>
      ) : (
        <>
          <div className="code-card rise" aria-live="polite">
            <span className="eyebrow">Código de 8 cifras</span>
            <span className="big-code" aria-label={`Código ${inv.code.split('').join(' ')}`}>
              {codeExpired ? '—— ——' : fmtCode(inv.code)}
            </span>
            <span className="tiny muted">{codeExpired ? 'El código ha caducado; el enlace sigue valiendo.' : <>Caduca en <Remaining iso={inv.codeExpiresAt} /></>}</span>
            {!codeExpired && (
              <button type="button" className="btn btn-soft btn-small" onClick={() => void copy('code')}>
                <IconCopy size={16} /> Copiar código
              </button>
            )}
          </div>
          <div className="code-card alt rise d1">
            <span className="eyebrow">Enlace de un solo uso</span>
            <span className="link-preview">{link.replace(/^https?:\/\//, '').slice(0, 34)}…</span>
            <span className="tiny muted">
              Válido <Remaining iso={inv.linkExpiresAt} />
            </span>
            <div className="row" style={{ justifyContent: 'center' }}>
              <button type="button" className="btn btn-soft btn-small" onClick={() => void copy('link')}>
                <IconCopy size={16} /> Copiar enlace
              </button>
            </div>
          </div>
          <button type="button" className="btn btn-primary btn-block" onClick={() => void share()}>
            <IconShare size={18} /> Compartir invitación
          </button>
          <p className="small muted center waiting">
            <span className="dot-pulse" aria-hidden="true" /> Esperando a que tu pareja se una…
          </p>
          <button type="button" className="btn btn-ghost" onClick={() => setConfirmRevoke(true)}>
            Anular invitación
          </button>
          <Dialog
            open={confirmRevoke}
            title="¿Anular la invitación?"
            confirmLabel="Anular"
            danger
            busy={revoke.isPending}
            onConfirm={() => revoke.mutate()}
            onCancel={() => setConfirmRevoke(false)}
          >
            El enlace y el código dejarán de funcionar al momento.
          </Dialog>
        </>
      )}
    </div>
  );
}

export function JoinPanel({ token: initialToken, onDone }: { token?: string | null; onDone: () => void }) {
  const qc = useQueryClient();
  const [code, setCode] = useState('');
  const [token, setToken] = useState<string | null>(initialToken ?? null);
  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [archive, setArchive] = useState(false);
  const input = useMemo(() => (token ? { token } : { code }), [token, code]);

  const check = useMutation({ mutationFn: () => api().previewInvite(input), onSuccess: setPreview });
  const accept = useMutation({
    mutationFn: () => api().acceptInvite({ ...input, archiveOwn: archive }),
    onSuccess: async () => {
      pendingInvite.clear();
      await qc.invalidateQueries();
      toast('¡Pareja conectada!', 'ok');
      onDone();
    },
  });

  useEffect(() => {
    if (initialToken) check.mutate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialToken]);

  const fail = check.error ?? accept.error;

  if (preview) {
    const needsChoice = preview.ownDataCount > 0;
    return (
      <div className="stack join-preview rise">
        <div className="center">
          <AvatarArt seed={preview.inviter.avatarSeed} size={110} />
        </div>
        <h2 className="h2 center">{preview.inviter.displayName || 'Tu pareja'} te invita a su espacio</h2>
        <p className="small muted center" style={{ margin: 0 }}>
          Veréis vuestros estados, notas, recuerdos y respuestas compartidas.
        </p>
        {needsChoice && (
          <div className="card stack" style={{ gap: 8 }}>
            <p className="small" style={{ margin: 0 }}>
              Ya tienes {preview.ownDataCount} {preview.ownDataCount === 1 ? 'cosa guardada' : 'cosas guardadas'} en tu espacio individual. No se mezclarán:
              se archivarán y solo tú podrás verlas en Perfil → Privacidad.
            </p>
            <label className="check-row">
              <input type="checkbox" checked={archive} onChange={(e) => setArchive(e.target.checked)} />
              <span>Archivar mis datos individuales y unirme</span>
            </label>
          </div>
        )}
        {fail && <ErrorBox error={fail} />}
        <button type="button" className="btn btn-primary btn-block" disabled={accept.isPending || (needsChoice && !archive)} onClick={() => accept.mutate()}>
          {accept.isPending ? 'Uniéndote…' : `Unirme a ${preview.inviter.displayName || 'su espacio'}`}
        </button>
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => {
            setPreview(null);
            setToken(null);
            pendingInvite.clear();
            accept.reset();
          }}
        >
          Cancelar
        </button>
      </div>
    );
  }

  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        check.mutate();
      }}
    >
      <label htmlFor="join-code" className="small" style={{ fontWeight: 800 }}>
        Escribe el código de 8 cifras que te ha dado tu pareja
      </label>
      <input
        id="join-code"
        className="input code-input"
        inputMode="numeric"
        autoComplete="off"
        aria-describedby="join-code-hint"
        maxLength={9}
        value={code.length > 4 ? `${code.slice(0, 4)} ${code.slice(4)}` : code}
        onChange={(e) => {
          setToken(null);
          setCode(e.target.value.replace(/\D/g, '').slice(0, 8));
        }}
        placeholder="0000 0000"
      />
      <p id="join-code-hint" className="tiny muted" style={{ margin: 0 }}>
        Si te ha llegado un enlace, ábrelo directamente en este móvil.
      </p>
      {fail && (
        <div className="error-box" role="alert">
          {errorCode(fail) === 'already_linked' ? 'Ya tienes pareja vinculada. Para unirte a otro espacio, desvincúlate primero en Perfil.' : errorMessage(fail)}
        </div>
      )}
      <button className="btn btn-primary btn-block" disabled={check.isPending || (!token && code.length !== 8)}>
        {check.isPending ? 'Comprobando…' : (
          <>
            <IconCheck size={18} /> Comprobar
          </>
        )}
      </button>
    </form>
  );
}
