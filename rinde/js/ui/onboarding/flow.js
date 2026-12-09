// Rinde — the welcome from start to finish (first install only) and the short entrance on later opens.
//   welcome (letters) → access → pick (cart) → account (optional) → glass doors (smash) → interview (9)
//   → plan ready → [your previous purchases, owner's web build only] → plans → Mi mes
// The step is saved, so closing the app halfway resumes where it was left.
import { html, useState, useEffect, useRef } from '../h.js';
import { meta, setMeta, setMascot } from '../../core/store.js';
import { Icon, Em } from '../kit.js';
import { money, today, daysBetween } from '../../core/util.js';
import { play } from '../../core/sound.js';
import { reducedMotion } from '../motion.js';
import { say } from '../../mascot/voice.js';
import { isCompanion } from '../../mascot/art.js';
import { companionReacts } from '../../mascot/react.js';
import { hasSeed, importSeed, seedSummary } from '../../domain/purchases.js';
import { WelcomeLetters, Access } from './intro.js';
import { CompanionPick } from './pick.js';
import { Account } from './account.js';
import { GlassDoors } from './doors.js';
import { Interview, PlanReady, PlanChoice } from './interview.js';

const BASE = 'https://8nrhgj9r25-source.github.io/Claudecod/rinde/';
export const TERMS_URL = BASE + 'terminos.html';
export const PRIVACY_URL = BASE + 'privacidad.html';
const ENTERED = 'rinde.entered';
const markEntered = () => { try { sessionStorage.setItem(ENTERED, '1'); } catch (_) {} };
export const enteredThisSession = () => { try { return sessionStorage.getItem(ENTERED) === '1'; } catch (_) { return true; } };

const STEPS = ['welcome', 'access', 'login', 'pick', 'account', 'doors', 'interview', 'plan', 'seed', 'pay'];

export function Onboarding() {
  const m = meta();
  const saved = m.onboarding && m.onboarding.step;
  const start = STEPS.includes(saved) ? (saved === 'doors' || saved === 'login' ? 'pick' : saved) : 'welcome';
  const [cur, setCur] = useState(start);
  const [prev, setPrev] = useState(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);
  const go = (s) => {
    if (s === cur) return;
    clearTimeout(timer.current);
    setPrev(cur); setCur(s);
    setMeta({ onboarding: { ...meta().onboarding, step: s } });
    timer.current = setTimeout(() => setPrev(null), 560);
  };
  const kindOk = () => isCompanion(meta().mascot.kind);
  const finish = () => {
    setMeta({ onboarded: true, onboarding: { ...meta().onboarding, step: 'done', at: Date.now() } });
    markEntered();
    setTimeout(() => companionReacts('hello', {}, { force: true, ms: 6500 }), 900);
  };
  const view = (s) => {
    switch (s) {
      case 'welcome': return html`<${WelcomeLetters} onDone=${() => go('access')} />`;
      case 'access': return html`<${Access} terms=${TERMS_URL} privacy=${PRIVACY_URL} onPick=${() => go('pick')} onLogin=${() => go('login')} />`;
      case 'login': return html`<${Account} mode="login" onBack=${() => go('access')} onSkip=${() => go(kindOk() ? 'doors' : 'pick')} onDone=${() => go(kindOk() ? 'doors' : 'pick')} />`;
      case 'pick': return html`<${CompanionPick} initial=${kindOk() ? meta().mascot.kind : null} onBack=${() => go('access')}
        onDone=${(k) => { setMascot({ kind: k, repick: false, legacyKind: undefined }); play('select'); go(meta().account ? 'doors' : 'account'); }} />`;
      case 'account': return html`<${Account} mode="register" onBack=${() => go('pick')} onSkip=${() => go('doors')} onDone=${() => go('doors')} />`;
      case 'doors': return html`<${GlassDoors} kind=${meta().mascot.kind} mode="smash" onDone=${() => go('interview')} />`;
      case 'interview': return html`<${Interview} onDone=${() => go('plan')} />`;
      case 'plan': return html`<${PlanReady} onDone=${() => go(hasSeed() && !meta().seedImported ? 'seed' : 'pay')} />`;
      case 'seed': return html`<${SeedStep} onDone=${() => go('pay')} />`;
      case 'pay': return html`<${PlanChoice} onDone=${finish} />`;
    }
    return null;
  };
  return html`<div class="ob" role="dialog" aria-modal="true" aria-label="Bienvenida a Rinde">
    ${prev ? html`<div class=${'ob-step out from-' + prev} key=${prev} aria-hidden="true">${view(prev)}</div>` : null}
    <div class=${'ob-step ' + (prev ? 'in ' : '') + 'is-' + cur} key=${cur}>${view(cur)}</div>
  </div>`;
}

/** Owner's web build only: bring the purchases of the previous app (the App Store build ships no seed) */
function SeedStep({ onDone }) {
  const [on, setOn] = useState(true);
  const s = seedSummary();
  return html`<div class="pay-screen">
    <h1 class="ac-title">Tus compras</h1>
    <p class="lead">Tu app anterior, Compra mensual, tenía tus pedidos de Dia. Puedo traerlos para empezar con tu historial real.</p>
    <button class=${'pick' + (on ? ' on' : '')} style="padding:16px" aria-pressed=${on} onClick=${() => setOn(!on)}>
      <${Em} n="ticket" s=${46} />
      <div style="flex:1;text-align:left"><b>Traer mis compras de Dia</b><div class="muted" style="font-size:13.5px;margin-top:2px">${s.tickets} compras · ${s.lines} productos · ${money(s.total)}</div></div>
      <span class=${'check' + (on ? ' on' : '')}><${Icon} n="check" s=${17} w=${3} /></span></button>
    <p class="faint" style="font-size:13px">Con ellas verás tu gasto mes a mes, cómo cambian los precios de lo que repites y qué puede quedar en tu despensa.</p>
    <div class="iv-foot"><button class="btn block big" onClick=${() => { if (on && !meta().seedImported) importSeed(); onDone(); }}>Continuar</button></div>
  </div>`;
}

/**
 * Later opens: the companion comes in through the shop's automatic doors and says hello (≈3 s), once per
 * session. Tap to skip. Not shown when the companion is hidden or animations are off and there's nothing to say.
 */
export function Entrance({ onDone }) {
  const m = meta();
  const kind = m.mascot.kind;
  const away = m.prevOpen ? daysBetween(m.prevOpen, today()) : 0;
  const [line] = useState(() => (m.mascot.messages === false ? null : say(away >= 3 ? 'back' : 'open', { days: away }).text));
  useEffect(() => { if (away >= 3) setMeta({ reacted: { ...(meta().reacted || {}), back: today(), open: today() } }); else setMeta({ reacted: { ...(meta().reacted || {}), open: today() } }); }, []);
  const done = () => { markEntered(); onDone && onDone(); };
  return html`<div class="ob entrance"><div class="ob-step is-doors"><${GlassDoors} kind=${kind} mode="enter" line=${line} onDone=${done} /></div></div>`;
}
/** Should the entrance play now? (onboarded, companion chosen and visible, not yet this session) */
export function wantsEntrance() {
  const m = meta();
  return !!(m.onboarded && isCompanion(m.mascot.kind) && m.mascot.visible !== false && !m.mascot.repick && !enteredThisSession());
}

/** People who had one of the first three companions choose again among the six (once). */
export function Repick({ onDone }) {
  return html`<div class="ob" role="dialog" aria-modal="true" aria-label="Elige compañero"><div class="ob-step in is-pick">
    <${CompanionPick} title="Tenemos compañeros nuevos" sub="Ahora son seis. Elige quién te acompaña a partir de hoy." cta=${(M) => `Seguir con ${M.name}`}
      onDone=${(k) => { setMascot({ kind: k, repick: false, legacyKind: undefined }); play('select'); markEntered(); onDone && onDone(k); }} />
  </div></div>`;
}
