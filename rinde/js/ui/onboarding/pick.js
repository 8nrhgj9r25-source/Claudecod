// Rinde — choosing a companion: the cart in the middle and the six companions around it, each idling in
// its own way. Tap one to meet it; choose it and it jumps along a real arc into the cart (behind the front
// panel, so it really ends up inside), with a clank, a sparkle and a funny line. Choose another and the
// first one hops back out to its place.
import { html, useState, useEffect, useRef } from '../h.js';
import { LiveMascot, Icon } from '../kit.js';
import { arcJump, react, wait, relRect, reducedMotion } from '../motion.js';
import { play } from '../../core/sound.js';
import { MASCOTS, MASCOT_ORDER, g } from '../../mascot/art.js';
import { cartBack, cartFront } from '../../mascot/cart.js';
import { say } from '../../mascot/voice.js';
import { SoundToggle } from './intro.js';

// centre of each companion, as a fraction of the stage (width, height); the cart sits in the middle
const SPOT = { copito: [0.2, 0.14], pocholo: [0.8, 0.14], robin: [0.13, 0.49], chapi: [0.87, 0.49], chipas: [0.21, 0.85], pingu: [0.79, 0.85] };
const PITCH = { copito: 1.18, pocholo: 0.72, robin: 1.05, chapi: 0.84, chipas: 1.3, pingu: 1 };

export function CompanionPick({ initial = null, onDone, onBack, title = 'Elige a tu compañero', sub = 'Toca a uno para conocerlo. Te acompañará cada día.', cta }) {
  const stage = useRef(), cart = useRef(), cb = useRef(), cf = useRef();
  const layers = () => [cb.current, cf.current].filter(Boolean);
  const refs = { copito: useRef(), pocholo: useRef(), robin: useRef(), chapi: useRef(), chipas: useRef(), pingu: useRef() };
  const [focus, setFocus] = useState(initial);
  const [inCart, setInCart] = useState(null);
  const [busy, setBusy] = useState(false);
  const [line, setLine] = useState(null);
  const [mood, setMood] = useState({});
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    // everybody pops in around the cart
    if (!reducedMotion()) {
      // the two halves of the cart are separate layers (back, companions, front) so a companion can sit inside
      layers().forEach((el) => el.animate([{ transform: 'translateY(-40px) scale(.9)', opacity: 0 }, { transform: 'translateY(4px) scale(1.03,.96)', opacity: 1, offset: 0.7 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' }));
      MASCOT_ORDER.forEach((k, i) => {
        const el = refs[k].current; if (!el) return;
        el.animate([{ transform: 'scale(0)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: 0.65 }, { transform: 'scale(1)', opacity: 1 }], { duration: 460, delay: 280 + i * 110, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
        setTimeout(() => alive.current && play('pop', { pitch: 0.8 + i * 0.1 }), 300 + i * 110);
      });
    }
    if (initial) setTimeout(() => alive.current && jumpIn(initial, true), 1100);
    return () => { alive.current = false; };
  }, []);

  // where a companion must land to sit inside the cart
  function cartTarget(el) {
    const b = stage.current, c = relRect(cart.current, b), p = relRect(el, b);
    const S = p.w;
    // top of the cart's front rim (y 74 of 190): the companion sits with its belly and feet behind the panel
    const rimY = c.y + c.h * (74 / 190);
    return { x: c.cx - S / 2, y: rimY - S * 0.74 };
  }
  async function jumpIn(k, quiet) {
    const el = refs[k].current; if (!el) return;
    const p = relRect(el, stage.current);
    const t = cartTarget(el);
    const dx = t.x - p.x, dy = t.y - p.y;
    el.classList.add('flying');
    if (reducedMotion()) { el.style.transform = `translate(${dx}px, ${dy}px)`; }
    else {
      const D = 560;
      // on the way down it passes behind the front panel of the cart
      const behind = setTimeout(() => el.classList.add('dropping'), 110 + D * 0.72);
      await arcJump(el, {
        dx, dy, height: stage.current.clientWidth * 0.22, duration: D, spin: dx > 0 ? 360 : -360,
        onTakeoff: () => play('boing', { pitch: PITCH[k] }),
        onLand: () => { play('clank'); layers().forEach((c) => react(c, 'squish')); },
      });
      clearTimeout(behind);
      el.style.transform = `translate(${dx}px, ${dy}px)`;
      el.getAnimations().forEach((a) => a.cancel());
    }
    el.classList.remove('flying', 'dropping'); el.classList.add('in-cart');
    if (!alive.current) return;
    setInCart(k);
    setMood({ [k]: 'cheer', ...Object.fromEntries(MASCOT_ORDER.filter((x) => x !== k).map((x) => [x, 'surprised'])) });
    if (!quiet) {
      play('sparkle', { delay: 0.1 });
      play('voice', { kind: k, mood: 'joy', delay: 0.25 });
      setLine({ k, text: say('pick', { kind: k, seed: Date.now() }).text });
    }
    setTimeout(() => alive.current && setMood((m) => ({ ...Object.fromEntries(MASCOT_ORDER.map((x) => [x, x === k ? 'joy' : 'happy'])) })), 1400);
  }
  async function jumpOut(k) {
    const el = refs[k].current; if (!el) return;
    const m = (el.style.transform || '').match(/translate\(([-\d.]+)px, ([-\d.]+)px\)/);
    const from = m ? { x: +m[1], y: +m[2] } : { x: 0, y: 0 };
    if (!reducedMotion()) {
      const D = 460;
      // climbs out over the front panel before it comes to the front
      const out = setTimeout(() => { el.classList.remove('in-cart'); el.classList.add('flying'); }, 110 + D * 0.3);
      await arcJump(el, { from, dx: -from.x, dy: -from.y, height: stage.current.clientWidth * 0.16, duration: D, onTakeoff: () => play('boing', { pitch: PITCH[k] * 0.9 }), onLand: () => play('land', { pitch: PITCH[k] }) });
      clearTimeout(out);
      el.getAnimations().forEach((a) => a.cancel());
    }
    el.style.transform = '';
    el.classList.remove('flying', 'in-cart');
  }
  async function choose(k) {
    if (busy || inCart === k) return;
    setBusy(true); setLine(null);
    const prev = inCart;
    if (prev) { setInCart(null); const out = jumpOut(prev); await wait(180); await Promise.all([out, jumpIn(k)]); }
    else await jumpIn(k);
    setBusy(false);
  }
  const tapPet = (k) => {
    if (busy) return;
    if (inCart === k) { setLine({ k, text: say('tap', { kind: k, seed: Date.now() }).text }); return; }
    if (focus === k) { choose(k); return; }
    setFocus(k); setLine(null);
  };
  const M = focus && MASCOTS[focus];
  const chosen = inCart && inCart === focus;
  return html`<div class="pk-screen">
    <div class="pk-top">${onBack ? html`<button class="icon-btn flat" aria-label="Atrás" onClick=${onBack}><${Icon} n="back" /></button>` : html`<span style="width:40px"></span>`}<${SoundToggle} /></div>
    <div class="pk-head"><h1>${title}</h1><p>${sub}</p></div>
    <div class="pk-stage" ref=${stage}>
      <div class="pk-cart" ref=${cart} aria-hidden="true"></div>
      <div class="cart-layer pk-cl back" ref=${cb} dangerouslySetInnerHTML=${{ __html: cartBack({ uid: 'pkb' }) }}></div>
      <div class="cart-layer pk-cl front" ref=${cf} dangerouslySetInnerHTML=${{ __html: cartFront({ uid: 'pkf' }) }}></div>
      ${MASCOT_ORDER.map((k) => html`<div class=${'pk-pet' + (focus === k ? ' focus' : '') + (inCart === k ? ' in-cart' : '')} ref=${refs[k]} style=${`--x:${SPOT[k][0] * 100}%;--y:${SPOT[k][1] * 100}%`}>
        <${LiveMascot} kind=${k} expr=${mood[k] || (focus === k ? 'joy' : 'happy')} pose=${mood[k] === 'cheer' ? 'cheer' : focus === k && inCart !== k ? 'wave' : 'idle'} every=${[7000, 15000]} label=${`${MASCOTS[k].name}, ${MASCOTS[k].animal}`} onTap=${() => tapPet(k)} />
        <span class="pk-name">${MASCOTS[k].name}</span>
      </div>`)}
      ${line ? html`<div class="pk-say" key=${line.text} role="status">${line.text}</div>` : null}
    </div>
    <div class="pk-card">${M ? html`<div class="pk-info" key=${focus} style=${`--tint:${M.tint};--col:${M.color}`}>
        <div class="pk-title"><h2>${M.name}</h2><span class="pk-animal">${M.article}</span></div>
        <div class="traits">${M.traits.map((t) => html`<span class="tag">${t}</span>`)}</div>
        <p>${M.tagline}. ${M.personality}</p>
      </div>` : html`<p class="pk-hint">Toca a un compañero para conocerlo</p>`}
      <button class="btn block big" disabled=${!focus || busy} onClick=${() => (chosen ? onDone(focus) : choose(focus))}>${!focus ? 'Elige a uno' : chosen ? cta ? cta(M, focus) : `Continuar con ${M.name}` : `${g(focus, 'Elegir a', 'Elegir a')} ${M.name}`}</button>
    </div>
  </div>`;
}
