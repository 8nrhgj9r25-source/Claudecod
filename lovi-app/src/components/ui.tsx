// Piezas de interfaz comunes: hojas inferiores, diálogos, barra superior, avisos y estados.
import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type PointerEvent as RPointerEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { Link, useBlocker, useNavigate, type LinkProps } from 'react-router';
import { errorMessage, isNetworkError } from '../lib/errors';
import { canGoBack, setNavDir } from '../lib/viewport';
import { IconBack, IconCheck, IconCloudOff, IconRetry } from './Icons';

// ───────── Enlaces que empujan una pantalla (transición lateral como en la referencia) ─────────
export function PushLink({ onClick, ...props }: LinkProps) {
  return (
    <Link
      {...props}
      viewTransition
      onClick={(e) => {
        setNavDir('push');
        onClick?.(e);
      }}
    />
  );
}

export function usePushNavigate() {
  const navigate = useNavigate();
  return useCallback(
    (to: string, opts: { replace?: boolean } = {}) => {
      setNavDir('push');
      navigate(to, { viewTransition: true, ...opts });
    },
    [navigate],
  );
}

export function useBack(fallback: string) {
  const navigate = useNavigate();
  return useCallback(() => {
    setNavDir('pop');
    if (canGoBack()) navigate(-1);
    else navigate(fallback, { replace: true, viewTransition: true });
  }, [navigate, fallback]);
}

export function TopBar({ title, back, right, onBack }: { title?: ReactNode; back?: string; right?: ReactNode; onBack?: () => void }) {
  const goBack = useBack(back ?? '/hoy');
  return (
    <div className="topbar">
      {back || onBack ? (
        <button type="button" className="circle-btn" aria-label="Volver" onClick={onBack ?? goBack}>
          <IconBack />
        </button>
      ) : (
        <span style={{ width: 44 }} />
      )}
      <div className="title">{title}</div>
      {right ?? <span style={{ width: 44 }} />}
    </div>
  );
}

// ───────── Foco dentro de capas modales ─────────
function useFocusTrap(ref: React.RefObject<HTMLElement | null>, active: boolean, onEscape: () => void) {
  useEffect(() => {
    if (!active) return;
    const prev = document.activeElement as HTMLElement | null;
    const el = ref.current;
    const focusables = () =>
      el ? [...el.querySelectorAll<HTMLElement>('button:not([disabled]), [href], input:not([disabled]), textarea, select, [tabindex]:not([tabindex="-1"])')] : [];
    const first = el?.querySelector<HTMLElement>('[data-autofocus]') ?? focusables()[0];
    first?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onEscape();
      } else if (e.key === 'Tab') {
        const f = focusables();
        if (!f.length) return;
        const i = f.indexOf(document.activeElement as HTMLElement);
        if (e.shiftKey && i <= 0) {
          e.preventDefault();
          f[f.length - 1].focus();
        } else if (!e.shiftKey && i === f.length - 1) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => {
      document.removeEventListener('keydown', onKey, true);
      prev?.focus?.({ preventScroll: true });
    };
  }, [active, ref, onEscape]);
}

// ───────── Hoja inferior (se cierra arrastrando hacia abajo, tocando fuera o con Escape) ─────────
export function Sheet({
  open,
  onClose,
  title,
  children,
  labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  children: ReactNode;
  labelledBy?: string;
}) {
  const [closing, setClosing] = useState(false);
  const [drag, setDrag] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const start = useRef<{ y: number; t: number } | null>(null);
  const titleId = useId();

  const close = useCallback(() => {
    setClosing(true);
    window.setTimeout(() => {
      setClosing(false);
      setDrag(0);
      onClose();
    }, 200);
  }, [onClose]);

  useFocusTrap(ref, open, close);

  useEffect(() => {
    if (!open) return;
    document.documentElement.classList.add('modal-open');
    return () => document.documentElement.classList.remove('modal-open');
  }, [open]);

  if (!open) return null;

  const onDown = (e: RPointerEvent) => {
    const target = e.target as HTMLElement;
    if (target.closest('input, textarea, select, [contenteditable="true"]')) return;
    if ((ref.current?.scrollTop ?? 0) > 0) return;
    start.current = { y: e.clientY, t: performance.now() };
  };
  const onMove = (e: RPointerEvent) => {
    if (!start.current) return;
    const dy = e.clientY - start.current.y;
    if (dy > 4) setDrag(dy);
  };
  const onUp = (e: RPointerEvent) => {
    if (!start.current) return;
    const dy = e.clientY - start.current.y;
    const v = dy / Math.max(1, performance.now() - start.current.t);
    start.current = null;
    if (dy > 90 || (dy > 30 && v > 0.6)) close();
    else setDrag(0);
  };

  return createPortal(
    <>
      <div className={`backdrop${closing ? ' closing' : ''}`} onClick={close} />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy ?? (title ? titleId : undefined)}
        className={`sheet${closing ? ' closing' : ''}`}
        style={drag ? { transform: `translate(-50%, ${drag}px)`, transition: 'none' } : undefined}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          start.current = null;
          setDrag(0);
        }}
      >
        <div className="grab" aria-hidden="true" />
        {title && (
          <h2 id={titleId} className="h2">
            {title}
          </h2>
        )}
        {children}
      </div>
    </>,
    document.body,
  );
}

// ───────── Diálogo de confirmación ─────────
export function Dialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancelar',
  danger,
  busy,
  hideCancel,
  art,
  onConfirm,
  onCancel,
}: {
  open: boolean;
  title: ReactNode;
  children?: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  danger?: boolean;
  busy?: boolean;
  hideCancel?: boolean;
  art?: ReactNode;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const id = useId();
  useFocusTrap(ref, open, onCancel);
  if (!open) return null;
  return createPortal(
    <>
      <div className="backdrop dialog-backdrop" onClick={onCancel} />
      <div ref={ref} className="dialog" role="alertdialog" aria-modal="true" aria-labelledby={id}>
        {art && <div className="dialog-art">{art}</div>}
        <h2 id={id}>{title}</h2>
        {children && <div className="dialog-body">{children}</div>}
        <div className="actions">
          <button type="button" className={`btn btn-block ${danger ? 'btn-danger' : 'btn-primary'}`} onClick={onConfirm} disabled={busy} data-autofocus={hideCancel || undefined}>
            {confirmLabel}
          </button>
          {!hideCancel && (
            <button type="button" className="btn btn-ghost btn-block" onClick={onCancel} data-autofocus>
              {cancelLabel}
            </button>
          )}
        </div>
      </div>
    </>,
    document.body,
  );
}

// ───────── Confirmar salida con cambios sin enviar (botón atrás, gesto o enlace) ─────────
export function useLeaveGuard(when: boolean, text: { title: string; body: string; confirm: string; cancel: string }) {
  const allowed = useRef(false);
  const blocker = useBlocker(({ currentLocation, nextLocation }) => when && !allowed.current && currentLocation.pathname !== nextLocation.pathname);
  useEffect(() => {
    if (!when) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [when]);
  const dialog = (
    <Dialog
      open={blocker.state === 'blocked'}
      title={text.title}
      confirmLabel={text.confirm}
      cancelLabel={text.cancel}
      danger
      onConfirm={() => {
        allowed.current = true;
        blocker.proceed?.();
      }}
      onCancel={() => blocker.reset?.()}
    >
      <p style={{ margin: 0 }}>{text.body}</p>
    </Dialog>
  );
  return { dialog, allowLeave: () => (allowed.current = true) };
}

// ───────── Avisos breves (toasts) ─────────
type Toast = { id: number; text: string; tone: 'ok' | 'info' | 'error' };
let toasts: Toast[] = [];
const toastSubs = new Set<() => void>();
let toastSeq = 0;

export function toast(text: string, tone: Toast['tone'] = 'info') {
  const t = { id: ++toastSeq, text, tone };
  toasts = [...toasts.slice(-1), t];
  toastSubs.forEach((s) => s());
  window.setTimeout(() => {
    toasts = toasts.filter((x) => x.id !== t.id);
    toastSubs.forEach((s) => s());
  }, 2600);
}

export function Toasts() {
  const list = useSyncExternalStore(
    (cb) => {
      toastSubs.add(cb);
      return () => toastSubs.delete(cb);
    },
    () => toasts,
  );
  const last = list[list.length - 1];
  return (
    <div aria-live="polite" role="status" className="toast-host">
      {last && (
        <div key={last.id} className={`banner ${last.tone === 'ok' ? 'ok' : ''} ${last.tone === 'error' ? 'err' : ''}`}>
          {last.tone === 'ok' && <IconCheck size={18} />}
          {last.text}
        </div>
      )}
    </div>
  );
}

// ───────── Estados de carga, vacío y error ─────────
export function ErrorBox({ error, onRetry, compact }: { error: unknown; onRetry?: () => void; compact?: boolean }) {
  const offline = isNetworkError(error);
  return (
    <div className="error-box" role="alert" style={compact ? { padding: '10px 12px' } : undefined}>
      {offline ? <IconCloudOff size={20} /> : null}
      <span style={{ flex: 1 }}>{offline ? 'Sin conexión. Lo intentamos de nuevo cuando vuelvas a tener red.' : errorMessage(error)}</span>
      {onRetry && (
        <button type="button" className="btn btn-soft btn-small" onClick={onRetry}>
          <IconRetry size={16} /> Reintentar
        </button>
      )}
    </div>
  );
}

export function Skeleton({ h = 72, r, style }: { h?: number; r?: number; style?: React.CSSProperties }) {
  return <div className="skeleton" style={{ height: h, borderRadius: r, ...style }} aria-hidden="true" />;
}

export function Loading({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="stack" aria-busy="true" aria-label={label}>
      <Skeleton h={88} />
      <Skeleton h={120} />
      <Skeleton h={88} />
    </div>
  );
}

export function Switch({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className="switch" disabled={disabled} onClick={() => onChange(!checked)} />
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { id: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  const idx = Math.max(0, options.findIndex((o) => o.id === value));
  return (
    <div className="segmented" role="tablist" aria-label={label} style={{ ['--n' as string]: options.length }}>
      <span className="seg-indicator" style={{ transform: `translateX(${idx * 100}%)` }} aria-hidden="true" />
      {options.map((o) => (
        <button key={o.id} type="button" role="tab" aria-selected={o.id === value} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
