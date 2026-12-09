// Rinde — create an account / sign in with a one-time code by phone or e-mail.
// The fields, validation, sending state, code screen, resend countdown and error messages are real.
// The code itself is sent by a provider (js/core/auth.js); while none is connected the screen says so
// plainly and offers to continue without an account. Nothing is faked.
import { html, useState, useEffect, useRef } from '../h.js';
import { Icon, LiveMascot, chosenKind } from '../kit.js';
import { setMeta } from '../../core/store.js';
import { play } from '../../core/sound.js';
import { authAvailable, requestCode, verifyCode, phoneError, emailError, fullPhone, DIAL_CODES, AUTH_ERRORS, digitsOnly } from '../../core/auth.js';
import { MASCOTS, g } from '../../mascot/art.js';

const mask = (channel, to) => (channel === 'phone' ? to.replace(/^(\+\d{1,4})(\d*)(\d{3})$/, (_, a, b, c) => `${a} ${'•'.repeat(Math.max(0, b.length))} ${c}`) : to.replace(/^(.)(.*)(@.*)$/, (_, a, b, c) => a + '•'.repeat(Math.min(6, b.length)) + c));

export function Account({ mode = 'register', onDone, onSkip, onBack }) {
  const kind = chosenKind();
  const [channel, setChannel] = useState('phone');
  const [dial, setDial] = useState('+34');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [touched, setTouched] = useState(false);
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState(null);
  const [code, setCode] = useState(null);
  const fieldErr = channel === 'phone' ? phoneError(dial, phone) : emailError(email);
  const show = touched && fieldErr;
  const send = async (e) => {
    e && e.preventDefault();
    setTouched(true); setErr(null);
    if (fieldErr) { play('bump'); return; }
    setSending(true);
    const to = channel === 'phone' ? fullPhone(dial, phone) : email.trim().toLowerCase();
    const r = await requestCode({ channel, to });
    setSending(false);
    if (r.ok) { play('select'); setCode({ channel, to, resendIn: r.resendIn || 30 }); }
    else { play('bump'); setErr(r.error || 'network'); }
  };
  if (code) return html`<${CodeScreen} ...${code} onBack=${() => setCode(null)} onVerified=${(user) => { setMeta({ account: { id: user && user.id, channel: code.channel, to: mask(code.channel, code.to), since: Date.now() } }); onDone(); }} />`;
  const name = kind ? MASCOTS[kind].name : null;
  const login = mode === 'login';
  return html`<div class="ac-screen">
    <div class="pk-top">${onBack ? html`<button class="icon-btn flat" aria-label="Atrás" onClick=${onBack}><${Icon} n="back" /></button>` : html`<span style="width:40px"></span>`}<span></span></div>
    <div class="ac-talk">${kind ? html`<${LiveMascot} kind=${kind} size=${78} expr="happy" />` : null}
      <div class="ac-bubble">${login ? 'Entra con tu teléfono o tu correo y te enviaremos un código.' : `${name ? 'Con una cuenta podrás entrar con tu teléfono o tu correo.' : ''} Te enviaremos un código para confirmarlo.`}</div></div>
    <h1 class="ac-title">${login ? 'Inicia sesión' : 'Crea tu cuenta'}</h1>
    <div class="seg ac-seg" role="tablist">
      <button role="tab" aria-selected=${channel === 'phone'} class=${channel === 'phone' ? 'on' : ''} onClick=${() => { setChannel('phone'); setTouched(false); setErr(null); }}>Teléfono</button>
      <button role="tab" aria-selected=${channel === 'email'} class=${channel === 'email' ? 'on' : ''} onClick=${() => { setChannel('email'); setTouched(false); setErr(null); }}>Correo</button>
    </div>
    <form class="ac-form" onSubmit=${send} noValidate>
      ${channel === 'phone' ? html`<label class="field"><span>Número de móvil</span>
          <div class=${'ac-phone' + (show ? ' bad' : '')}>
            <select class="select ac-dial" aria-label="Prefijo" value=${dial} onChange=${(e) => setDial(e.currentTarget.value)}>${DIAL_CODES.map(([c, n]) => html`<option value=${c}>${c} ${n}</option>`)}</select>
            <input class="input" id="ac-phone" type="tel" inputmode="tel" autocomplete="tel-national" placeholder=${dial === '+34' ? '612 345 678' : 'Número'} value=${phone} aria-invalid=${!!show} onInput=${(e) => { setPhone(e.currentTarget.value); setErr(null); }} onBlur=${() => phone && setTouched(true)} />
          </div></label>`
        : html`<label class="field"><span>Correo electrónico</span>
          <input class=${'input' + (show ? ' bad' : '')} id="ac-email" type="email" inputmode="email" autocomplete="email" placeholder="nombre@correo.com" value=${email} aria-invalid=${!!show} onInput=${(e) => { setEmail(e.currentTarget.value); setErr(null); }} onBlur=${() => email && setTouched(true)} /></label>`}
      ${show ? html`<p class="ac-err" role="alert"><${Icon} n="alert" s=${16} />${fieldErr}</p>` : !fieldErr && touched ? html`<p class="ac-ok"><${Icon} n="check" s=${16} w=${2.6} />${channel === 'phone' ? 'Número válido' : 'Correo válido'}</p>` : null}
      ${err ? html`<div class=${'ac-alert' + (err === 'not_configured' ? ' info' : '')} role="alert"><${Icon} n=${err === 'not_configured' ? 'info' : 'alert'} s=${18} /><span>${AUTH_ERRORS[err] || AUTH_ERRORS.network}</span></div>` : null}
      <button class="btn block big" type="submit" disabled=${sending}>${sending ? 'Enviando…' : 'Enviar código'}</button>
    </form>
    <button class="btn ghost block big ac-skip" onClick=${() => { play('tick'); onSkip(); }}>Continuar sin cuenta</button>
    <p class="legal">${authAvailable() ? 'Solo usaremos tu teléfono o tu correo para enviarte el código de acceso.' : 'Sin cuenta, todo se guarda solo en este dispositivo. Podrás crearla más adelante desde Ajustes.'}</p>
  </div>`;
}

function CodeScreen({ channel, to, resendIn = 30, onBack, onVerified }) {
  const [v, setV] = useState('');
  const [left, setLeft] = useState(resendIn);
  const [state, setState] = useState('idle');
  const [err, setErr] = useState(null);
  const [tries, setTries] = useState(null);
  const input = useRef();
  useEffect(() => { const t = setInterval(() => setLeft((x) => Math.max(0, x - 1)), 1000); return () => clearInterval(t); }, []);
  useEffect(() => { setTimeout(() => input.current && input.current.focus(), 250); }, []);
  const check = async (c) => {
    setState('checking'); setErr(null);
    const r = await verifyCode({ channel, to, code: c });
    if (r.ok) { setState('ok'); play('chime'); setTimeout(() => onVerified(r.user), 500); return; }
    setState('idle'); play('bump'); setErr(r.error || 'invalid_code'); setTries(r.attemptsLeft != null ? r.attemptsLeft : null); setV('');
  };
  const onInput = (e) => { const d = digitsOnly(e.currentTarget.value).slice(0, 6); setV(d); setErr(null); if (d.length === 6) check(d); };
  const resend = async () => { if (left) return; setErr(null); const r = await requestCode({ channel, to }); if (r.ok) { setLeft(r.resendIn || 30); play('select'); } else setErr(r.error || 'network'); };
  return html`<div class="ac-screen">
    <div class="pk-top"><button class="icon-btn flat" aria-label="Atrás" onClick=${onBack}><${Icon} n="back" /></button><span></span></div>
    <h1 class="ac-title">Escribe el código</h1>
    <p class="lead">Te lo hemos enviado ${channel === 'phone' ? 'por SMS al' : 'al correo'} <b>${mask(channel, to)}</b>.</p>
    <label class=${'otp' + (err ? ' bad' : '') + (state === 'ok' ? ' ok' : '')} onClick=${() => input.current && input.current.focus()}>
      <input ref=${input} class="otp-input" id="otp" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="6" value=${v} aria-label="Código de 6 cifras" onInput=${onInput} disabled=${state !== 'idle'} />
      ${Array.from({ length: 6 }, (_, i) => html`<span class=${'otp-box' + (i === v.length && state === 'idle' ? ' cur' : '')}>${v[i] || ''}</span>`)}
    </label>
    ${state === 'checking' ? html`<p class="muted" style="text-align:center">Comprobando…</p>` : null}
    ${err ? html`<p class="ac-err" role="alert"><${Icon} n="alert" s=${16} />${AUTH_ERRORS[err] || AUTH_ERRORS.network}${err === 'invalid_code' && tries != null ? ` Te quedan ${tries} ${tries === 1 ? 'intento' : 'intentos'}.` : ''}</p>` : null}
    <button class="link ac-resend" disabled=${left > 0} onClick=${resend}>${left > 0 ? `Reenviar código en ${left} s` : 'Reenviar código'}</button>
    <button class="link" onClick=${onBack}>${channel === 'phone' ? 'Cambiar el número' : 'Cambiar el correo'}</button>
  </div>`;
}
export { CodeScreen };
