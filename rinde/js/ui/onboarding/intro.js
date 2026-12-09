// Rinde — first two screens of the welcome.
//  1 · Three companions hop over the letters of «Rinde»: each landing squashes the letter, with a boing on
//      take-off and a thud on landing (pitched per companion). Tap to skip after a moment.
//  2 · «Tu día a día más fácil»: choose a companion or sign in, with the terms underneath.
import { html, useState, useEffect, useRef } from '../h.js';
import { Mascot, LiveMascot } from '../kit.js';
import { arcJump, react, wait, nextFrame, relRect, reducedMotion, afterSplash } from '../motion.js';
import { play, unlockAudio, audioReady, soundOn } from '../../core/sound.js';
import { setSettings } from '../../core/store.js';
import { cartBack, cartFront } from '../../mascot/cart.js';

export const TRIO = ['copito', 'chapi', 'pingu'];
const PITCH = { copito: 1.18, chapi: 0.84, pingu: 1 };
const WORD = ['R', 'i', 'n', 'd', 'e'];
// which letters each companion visits (the first leads, the others follow) and when it starts (in hops)
const ROUTES = [[0, 1, 2, 3, 4], [0, 1, 2], [0]];
const START = [0, 2, 4];

export const SoundIcon = ({ on }) => html`<svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" fill="currentColor" stroke="none"/>${on ? html`<path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.6 7.6 0 0 1 0 11"/>` : html`<path d="M16 9.5l5 5M21 9.5l-5 5"/>`}</svg>`;

/** Small speaker button: turns sound on (and unlocks audio, which needs a tap) or off. */
export function SoundToggle({ className = '' }) {
  const [on, setOn] = useState(soundOn() && audioReady());
  const toggle = (e) => {
    e.stopPropagation();
    if (on) { setSettings({ sound: false }); setOn(false); return; }
    setSettings({ sound: true }); unlockAudio();
    setTimeout(() => { setOn(audioReady()); play('pop'); }, 60);
  };
  return html`<button class=${'snd-btn ' + className} aria-label=${on ? 'Silenciar sonidos' : 'Activar sonidos'} aria-pressed=${on} onClick=${toggle}><${SoundIcon} on=${on} /></button>`;
}

/** Where the feet of a companion of size s must go to stand on a letter */
function glyphTop(el, letter, fontPx) {
  const r = el.getBoundingClientRect();
  try {
    const c = document.createElement('canvas').getContext('2d');
    const fam = getComputedStyle(el).fontFamily;
    c.font = `800 ${fontPx}px ${fam}`;
    const m = c.measureText(letter), mm = c.measureText('Hg');
    const A = mm.fontBoundingBoxAscent || fontPx * 0.92, D = mm.fontBoundingBoxDescent || fontPx * 0.24;
    const lh = parseFloat(getComputedStyle(el).lineHeight) || fontPx;
    const base = r.top + (lh - (A + D)) / 2 + A;
    return base - (m.actualBoundingBoxAscent || fontPx * 0.7);
  } catch (_) { return r.top + r.height * 0.18; }
}

export function WelcomeLetters({ onDone }) {
  const stage = useRef(), word = useRef();
  const pets = [useRef(), useRef(), useRef()];
  const [expr, setExpr] = useState(['happy', 'happy', 'happy']);
  const [ready, setReady] = useState(false);
  const alive = useRef(true), done = useRef(false), born = useRef(Date.now());
  const finish = () => { if (done.current) return; done.current = true; onDone && onDone(); };
  useEffect(() => {
    alive.current = true;
    run();
    return () => { alive.current = false; };
  }, []);
  async function run() {
    try { await Promise.race([document.fonts && document.fonts.load('800 80px Gabarito'), wait(900)]); } catch (_) {}
    await afterSplash();
    born.current = Date.now();
    await nextFrame();
    const box = stage.current; if (!box || !alive.current) return;
    const letters = [...word.current.querySelectorAll('.wl')];
    const fontPx = parseFloat(getComputedStyle(word.current).fontSize);
    const S = pets[0].current.offsetWidth;
    const bx = box.getBoundingClientRect();
    const spots = letters.map((el, i) => { const r = relRect(el, box); return { x: r.cx - S / 2, y: glyphTop(el, WORD[i], fontPx) - bx.top - S * 0.95 }; });
    const floorY = relRect(word.current, box).y + relRect(word.current, box).h - S * 0.92;
    const startPos = { x: -S * 1.15, y: floorY };
    pets.forEach((p) => { p.current.style.transform = `translate(${startPos.x}px, ${startPos.y}px)`; });
    setReady(true);
    const still = reducedMotion();
    // the letters drop in, each with a little pop
    letters.forEach((el, i) => {
      if (!still) el.animate([{ transform: 'translateY(-140%) scale(.6)', opacity: 0 }, { transform: 'translateY(8%) scale(1.08,.9)', opacity: 1, offset: 0.72 }, { transform: 'none', opacity: 1 }], { duration: 520, delay: i * 95, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
      setTimeout(() => alive.current && play('pop', { pitch: 0.8 + i * 0.13 }), still ? 0 : i * 95 + 330);
    });
    if (still) {
      // reduced motion: the three simply appear on their letters, no jumps
      ROUTES.forEach((rt, i) => { const s = spots[rt[rt.length - 1]]; pets[i].current.style.transform = `translate(${s.x}px, ${s.y}px)`; });
      setExpr(['joy', 'joy', 'joy']); play('chime', { delay: 0.3 });
      await wait(2200); if (alive.current) finish(); return;
    }
    await wait(5 * 95 + 420);
    const HOP = 300, PRE = 90, POST = 150, STEP = HOP + PRE + POST;
    const hopTo = async (i, from, to, letterIdx) => {
      const el = pets[i].current;
      const k = TRIO[i];
      await arcJump(el, {
        from, dx: to.x - from.x, dy: to.y - from.y, height: Math.max(36, S * 0.42), duration: HOP, fill: 'forwards',
        onTakeoff: () => alive.current && play('boing', { pitch: PITCH[k] }),
        onLand: () => { if (!alive.current) return; play('land', { pitch: PITCH[k] }); react(letters[letterIdx], 'squish'); },
      });
      el.style.transform = `translate(${to.x}px, ${to.y}px)`;
      el.getAnimations().forEach((a) => a.cancel());
    };
    await Promise.all(ROUTES.map(async (route, i) => {
      await wait(START[i] * STEP);
      let cur = startPos;
      for (const li of route) { if (!alive.current) return; await hopTo(i, cur, spots[li], li); cur = spots[li]; }
    }));
    if (!alive.current) return;
    // all together: a celebration jump, the word waves, a sparkle and their three little voices
    setExpr(['celebrate', 'celebrate', 'celebrate']);
    play('sparkle');
    TRIO.forEach((k, i) => setTimeout(() => alive.current && play('voice', { kind: k, mood: 'joy' }), 120 + i * 260));
    pets.forEach((p) => react(p.current.firstElementChild, 'jump'));
    letters.forEach((el, i) => setTimeout(() => el.animate([{ transform: 'none' }, { transform: 'translateY(-14%)' }, { transform: 'none' }], { duration: 380, easing: 'ease-in-out' }), 200 + i * 70));
    await wait(1500);
    if (!alive.current) return;
    // exit: everybody jumps up out of the picture, the letters tip over
    play('whoosh');
    pets.forEach((p, i) => p.current.animate([{ transform: p.current.style.transform }, { transform: p.current.style.transform + ` translateY(-${bx.height}px) rotate(${(i - 1) * 25}deg)` }], { duration: 520, delay: i * 60, easing: 'cubic-bezier(.5,0,.8,.4)', fill: 'forwards' }));
    letters.forEach((el, i) => el.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(60%) rotate(${(i % 2 ? 1 : -1) * 14}deg)`, opacity: 0 }], { duration: 420, delay: 80 + i * 40, easing: 'ease-in', fill: 'forwards' }));
    await wait(520);
    finish();
  }
  const skip = () => { if (Date.now() - born.current > 1200) finish(); };
  return html`<div class="wl-screen" onClick=${skip}>
    <${SoundToggle} className="wl-snd" />
    <div class="wl-stage" ref=${stage}>
      <div class="wl-word" ref=${word} aria-label="Rinde">${WORD.map((c) => html`<span class="wl" aria-hidden="true">${c}</span>`)}</div>
      ${TRIO.map((k, i) => html`<div class=${'wl-pet' + (ready ? ' on' : '')} ref=${pets[i]}><div class="wl-in"><${Mascot} kind=${k} expr=${expr[i]} pose=${expr[i] === 'celebrate' ? 'cheer' : 'idle'} /></div></div>`)}
    </div>
    <p class="wl-sub">Tu compra, tu menú y tus recetas,<br/>con un compañero que te echa una mano.</p>
  </div>`;
}

/** The three companions sitting together in the cart */
export function TrioCart({ size = 260 }) {
  return html`<div class="trio-cart" style=${`width:${size}px`}>
    <div class="cart-layer" dangerouslySetInnerHTML=${{ __html: cartBack({ uid: 'tcb' }) }}></div>
    ${TRIO.map((k, i) => html`<${LiveMascot} kind=${k} className=${'tc-pet tc-' + i} expr=${i === 1 ? 'joy' : 'happy'} pose=${i === 1 ? 'cheer' : 'wave'} every=${[5000 + i * 1300, 9000 + i * 1500]} label=${`Saludar`} />`)}
    <div class="cart-layer front" dangerouslySetInnerHTML=${{ __html: cartFront({ uid: 'tcf' }) }}></div>
  </div>`;
}

export function Access({ onPick, onLogin, terms, privacy }) {
  return html`<div class="acc-screen">
    <${SoundToggle} className="wl-snd" />
    <div class="acc-art"><${TrioCart} size=${Math.min(300, Math.round(innerWidth * 0.74))} /></div>
    <div class="acc-copy">
      <p class="acc-brand">Rinde</p>
      <h1>Tu día a día<br/>más fácil</h1>
      <p class="lead">Compra, despensa, menú y recetas con un compañero que te echa una mano cada día.</p>
    </div>
    <div class="acc-actions">
      <button class="btn block big" onClick=${() => { play('select'); onPick(); }}>Escoger compañero</button>
      <button class="btn ghost block big" onClick=${() => { play('tick'); onLogin(); }}>Iniciar sesión</button>
      <p class="legal">Al continuar aceptas los <a href=${terms} target="_blank" rel="noopener">Términos de uso</a> y la <a href=${privacy} target="_blank" rel="noopener">Política de privacidad</a>. Tus datos se guardan en tu dispositivo.</p>
    </div>
  </div>`;
}
