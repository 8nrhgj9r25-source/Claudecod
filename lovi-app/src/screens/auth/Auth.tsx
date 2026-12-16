// Bienvenida ilustrada, acceso por enlace mágico (o código del correo) y vuelta del enlace.
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { AvatarArt } from '../../components/Avatar';
import { Brand } from '../../components/Brand';
import { WelcomeArt } from '../../components/Illustrations';
import { ErrorBox, PushLink, TopBar } from '../../components/ui';
import { api, demoControls } from '../../data/api';
import { useSession } from '../../data/session';
import { siteUrl } from '../../lib/env';
import { errorMessage } from '../../lib/errors';
import { takeAfterLogin } from '../../app/Shell';

function DemoPeople() {
  const a = demoControls();
  if (!a) return null;
  const people = a.demoPeople().filter((p) => p.name !== 'Sin nombre');
  return (
    <div className="card demo-card">
      <p className="eyebrow" style={{ color: 'var(--brand)' }}>
        Modo demo
      </p>
      <p className="small muted" style={{ margin: '4px 0 10px' }}>
        Datos ficticios guardados solo en este navegador. Abre otra pestaña para ser la otra persona.
      </p>
      <div className="row" style={{ flexWrap: 'wrap' }}>
        {people.map((p) => (
          <button key={p.id} type="button" className="chip" onClick={() => void a.signInAs(p.id)}>
            <AvatarArt seed={p.seed} size={26} /> Entrar como {p.name}
          </button>
        ))}
      </div>
    </div>
  );
}

export function Welcome() {
  return (
    <main className="screen full welcome">
      <div className="glow" />
      <div className="welcome-top rise">
        <Brand height={40} />
      </div>
      <div className="welcome-art rise d1">
        <WelcomeArt size={280} />
      </div>
      <h1 className="h1 rise d2" style={{ textAlign: 'center' }}>
        ¿Cuánto cariño sientes
        <br />
        ahora mismo?
      </h1>
      <p className="muted rise d3" style={{ textAlign: 'center', margin: '10px auto 0', maxWidth: '32ch' }}>
        Comparte cómo estás en dos toques, mira cómo está tu pareja y cuidad lo vuestro cada día.
      </p>
      <div className="cta-dock rise d4">
        <PushLink to="/acceso" className="btn btn-primary btn-block">
          ¡Empecemos!
        </PushLink>
        {/* El acceso es el mismo enlace por correo para cuentas nuevas y existentes. */}
        <PushLink to="/acceso" className="btn btn-ghost btn-block">
          Ya tengo una cuenta
        </PushLink>
        <DemoPeople />
      </div>
    </main>
  );
}

export function Access() {
  const isDemo = api().mode === 'demo';
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<unknown>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = window.setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => window.clearTimeout(t);
  }, [cooldown]);

  const send = async () => {
    setBusy(true);
    setErr(null);
    try {
      await api().sendMagicLink(email, `${siteUrl()}/auth/callback`);
      if (!isDemo) {
        setSentTo(email.trim().toLowerCase());
        setCooldown(60);
      }
    } catch (e) {
      setErr(e);
    } finally {
      setBusy(false);
    }
  };

  const verify = async () => {
    setBusy(true);
    setErr(null);
    try {
      await api().verifyEmailCode(sentTo!, code);
    } catch (e) {
      setErr(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="screen full onb">
      <div className="glow" />
      <TopBar back="/bienvenida" />
      {!sentTo ? (
        <form
          className="stack"
          onSubmit={(e) => {
            e.preventDefault();
            void send();
          }}
        >
          <h1 className="h1">Entra con tu correo</h1>
          <p className="muted" style={{ margin: 0 }}>
            {isDemo
              ? 'En el modo demo no se envía ningún correo: entras al momento con una cuenta ficticia.'
              : 'Te enviaremos un enlace para entrar. Sin contraseñas.'}
          </p>
          <div className="field">
            <label htmlFor="email">Correo electrónico</label>
            <input
              id="email"
              className="input"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              required
            />
          </div>
          {!!err && <div className="error-box" role="alert">{errorMessage(err)}</div>}
          <div className="cta-dock">
            <button className="btn btn-primary btn-block" disabled={busy || !/\S+@\S+\.\S+/.test(email)}>
              {busy ? 'Enviando…' : isDemo ? 'Entrar' : 'Enviarme el enlace'}
            </button>
          </div>
          {isDemo && <DemoPeople />}
        </form>
      ) : (
        <div className="stack">
          <h1 className="h1">Revisa tu correo</h1>
          <p className="muted" style={{ margin: 0 }}>
            Hemos enviado un enlace a <strong>{sentTo}</strong>. Ábrelo en este mismo móvil para entrar.
          </p>
          <form
            className="card stack"
            onSubmit={(e) => {
              e.preventDefault();
              void verify();
            }}
          >
            <label htmlFor="otp" className="small" style={{ fontWeight: 800 }}>
              ¿El enlace se abre en otro navegador? Escribe el código del correo
            </label>
            <input
              id="otp"
              className="input code-input"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9]*"
              maxLength={8}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              placeholder="000000"
            />
            <button className="btn btn-soft" disabled={busy || code.length < 6}>
              {busy ? 'Comprobando…' : 'Entrar con el código'}
            </button>
          </form>
          {!!err && <div className="error-box" role="alert">{errorMessage(err)}</div>}
          <button type="button" className="btn btn-ghost" disabled={cooldown > 0 || busy} onClick={() => void send()}>
            {cooldown > 0 ? `Reenviar en ${cooldown} s` : 'Reenviar el correo'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setSentTo(null)}>
            Usar otro correo
          </button>
        </div>
      )}
    </main>
  );
}

/** Destino del enlace mágico: Supabase canjea el código PKCE y abre la sesión. */
export function AuthCallback() {
  const s = useSession();
  const navigate = useNavigate();
  const [timedOut, setTimedOut] = useState(false);
  const params = new URLSearchParams(window.location.search + window.location.hash.replace(/^#/, '&'));
  const urlError = params.get('error_description') || params.get('error');

  useEffect(() => {
    if (s.status === 'ready') navigate(takeAfterLogin() ?? '/hoy', { replace: true });
  }, [s.status, navigate]);

  useEffect(() => {
    const t = window.setTimeout(() => setTimedOut(true), 12000);
    return () => window.clearTimeout(t);
  }, []);

  if (urlError || (timedOut && s.status !== 'ready')) {
    return (
      <main className="screen full" style={{ paddingTop: 70 }}>
        <div className="glow" />
        <div className="empty">
          <Brand height={36} />
          <h3>El enlace no ha funcionado</h3>
          <p>Puede haber caducado o haberse abierto en otro navegador. Pide uno nuevo o usa el código del correo.</p>
          <PushLink className="btn btn-primary" to="/acceso">
            Volver a intentarlo
          </PushLink>
        </div>
      </main>
    );
  }
  if (s.status === 'error') return <ErrorBox error={s.error} onRetry={s.retry} />;
  return (
    <main className="splash" aria-busy="true">
      <div className="glow" />
      <Brand height={40} />
      <p className="muted small">Entrando…</p>
    </main>
  );
}
