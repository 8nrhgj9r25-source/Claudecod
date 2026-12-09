// Rinde — sound effects, synthesised live with the Web Audio API (no audio files to download).
// Every sound is short and soft. They respect, in this order:
//   · the "Sonidos" switch in Ajustes (meta.settings.sound)
//   · the device: on iPhone the session is "ambient", so the silent switch mutes them
//   · browser autoplay rules: nothing plays until the person has touched the screen once; before that
//     the animations simply run in silence (no queued burst when audio unlocks)
import { meta } from './store.js';

let ctx = null, master = null, comp = null, noiseBuf = null;
let enabledOverride = null;

export function soundOn() {
  if (enabledOverride != null) return enabledOverride;
  try { return meta().settings.sound !== false; } catch (_) { return true; }
}
/** Tests and the onboarding preview can force sound on or off without touching the saved setting. */
export function overrideSound(v) { enabledOverride = v; }

function ac() {
  if (ctx) return ctx;
  const C = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
  if (!C) return null;
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch (_) { /* older Safari */ }
  try { ctx = new C({ latencyHint: 'interactive' }); } catch (_) { return null; }
  comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.003; comp.release.value = 0.2;
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(comp); comp.connect(ctx.destination);
  return ctx;
}
/** Resume audio after a gesture. Safe to call often. */
export function unlockAudio() {
  if (!soundOn()) return;
  const c = ac();
  if (c && c.state !== 'running') { try { c.resume(); } catch (_) {} }
}
if (typeof window !== 'undefined') {
  const u = () => unlockAudio();
  window.addEventListener('pointerdown', u, { capture: true, passive: true });
  window.addEventListener('keydown', u, { capture: true, passive: true });
  // back from the background: iOS suspends the context
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && ctx.state === 'suspended' && navigator.userActivation && navigator.userActivation.hasBeenActive) unlockAudio(); });
}
export const audioReady = () => !!(ctx && ctx.state === 'running');

// ------------------------------------------------------------------ building blocks
function noise() {
  if (noiseBuf) return noiseBuf;
  const len = ctx.sampleRate * 1.5;
  noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  let seed = 22222;
  for (let i = 0; i < len; i++) { seed = (seed * 16807) % 2147483647; d[i] = (seed / 2147483647) * 2 - 1; }
  return noiseBuf;
}
function env(g, t, a, peak, d, end = 0.0001) {
  g.gain.cancelScheduledValues(t);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(peak, t + a);
  g.gain.exponentialRampToValueAtTime(end, t + a + d);
}
function tone(t, { type = 'sine', f0, f1, dur = 0.2, a = 0.005, peak = 0.3, curve = 'exp', out = master, detune = 0, vib = 0, vibRate = 7 }) {
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.detune.value = detune;
  o.frequency.setValueAtTime(f0, t);
  if (f1) { if (curve === 'lin') o.frequency.linearRampToValueAtTime(f1, t + dur); else o.frequency.exponentialRampToValueAtTime(f1, t + dur); }
  if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vibRate; lg.gain.value = vib; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + 0.05); }
  env(g, t, a, peak, dur);
  o.connect(g); g.connect(out);
  o.start(t); o.stop(t + a + dur + 0.05);
  return o;
}
function burst(t, { dur = 0.1, a = 0.002, peak = 0.3, type = 'bandpass', f = 2000, f1, q = 1, out = master, rate = 1 }) {
  const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise(); s.playbackRate.value = rate;
  fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
  if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, a, peak, dur);
  s.connect(fl); fl.connect(g); g.connect(out);
  const off = Math.random() * 0.8;
  s.start(t, off, a + dur + 0.05);
}
const rnd = (a, b) => a + Math.random() * (b - a);

// ------------------------------------------------------------------ the companions' little voices
// Not words: short sung syllables with a pitch contour that matches each personality.
const VOICE = {
  copito: { type: 'triangle', base: 520, notes: [[1, 1.5, 0.09], [1.35, 1.9, 0.11]], gap: 0.05, peak: 0.22, q: 3, formant: 1400 },      // two happy yips
  pocholo: { type: 'sawtooth', base: 150, notes: [[1.1, 0.95, 0.2], [1.05, 1.3, 0.22]], gap: 0.06, peak: 0.16, q: 5, formant: 520 },     // low "mm-hm!"
  robin: { type: 'square', base: 700, notes: [[1, 1.2, 0.05], [1.15, 1, 0.05], [1.05, 1.3, 0.05], [1.2, 1.5, 0.07]], gap: 0.02, peak: 0.08, q: 4, formant: 1800 }, // cheeky chitter
  chapi: { type: 'sine', base: 300, notes: [[1, 1.12, 0.26], [1.08, 0.94, 0.32]], gap: 0.06, peak: 0.24, q: 2, formant: 900 },            // calm hum
  chipas: { type: 'triangle', base: 880, notes: [[1, 1.3, 0.06], [1.2, 1.5, 0.06], [1.4, 1.8, 0.08]], gap: 0.03, peak: 0.2, q: 3, formant: 2200 }, // squeaky giggle
  pingu: { type: 'square', base: 430, notes: [[1, 0.8, 0.08], [1.25, 1.6, 0.11]], gap: 0.05, peak: 0.09, q: 6, formant: 1100 },          // chirpy honk
};
function voice(t, kind = 'copito', { mood = 'happy', pitch = 1 } = {}) {
  const V = VOICE[kind] || VOICE.copito;
  const shift = mood === 'sad' || mood === 'worried' ? 0.82 : mood === 'surprised' ? 1.22 : mood === 'joy' || mood === 'cheer' ? 1.1 : 1;
  const fl = ctx.createBiquadFilter(); fl.type = 'bandpass'; fl.frequency.value = V.formant; fl.Q.value = V.q * 0.4;
  const out = ctx.createGain(); out.gain.value = 1; fl.connect(out); out.connect(master);
  const dry = ctx.createGain(); dry.gain.value = 0.55; dry.connect(master);
  let at = t;
  const notes = mood === 'sad' || mood === 'worried' ? V.notes.slice(0, 1).map(([a, b, d]) => [a, b * 0.86, d * 1.6]) : V.notes;
  for (const [a, b, d] of notes) {
    const f0 = V.base * a * shift * pitch, f1 = V.base * b * shift * pitch;
    const o = tone(at, { type: V.type, f0, f1, dur: d, a: 0.012, peak: V.peak, out: fl, vib: kind === 'chapi' || kind === 'pocholo' ? 4 : 0, vibRate: 6 });
    tone(at, { type: 'sine', f0: f0 * 2, f1: f1 * 2, dur: d * 0.8, a: 0.01, peak: V.peak * 0.25, out: dry });
    void o; at += d + V.gap;
  }
  return at - t;
}

// ------------------------------------------------------------------ effects
const SFX = {
  // a springy jump; pitch follows the size of the jump
  boing(t, { pitch = 1 } = {}) {
    tone(t, { type: 'sine', f0: 180 * pitch, f1: 520 * pitch, dur: 0.16, a: 0.004, peak: 0.32 });
    tone(t + 0.01, { type: 'triangle', f0: 360 * pitch, f1: 900 * pitch, dur: 0.12, a: 0.004, peak: 0.08 });
  },
  // soft landing on a letter / the floor
  land(t, { pitch = 1, heavy = 0 } = {}) {
    tone(t, { type: 'sine', f0: 170 * pitch, f1: 70 * pitch, dur: 0.11 + heavy * 0.08, a: 0.002, peak: 0.34 + heavy * 0.1 });
    burst(t, { dur: 0.06, peak: 0.07, type: 'lowpass', f: 900 });
  },
  pop(t, { pitch = 1 } = {}) { tone(t, { type: 'sine', f0: 520 * pitch, f1: 1250 * pitch, dur: 0.07, a: 0.002, peak: 0.26 }); },
  tick(t) { tone(t, { type: 'triangle', f0: 1800, f1: 1500, dur: 0.03, a: 0.001, peak: 0.07 }); },
  select(t) { tone(t, { type: 'sine', f0: 660, dur: 0.09, a: 0.004, peak: 0.18 }); tone(t + 0.07, { type: 'sine', f0: 990, dur: 0.14, a: 0.004, peak: 0.16 }); },
  whoosh(t, { dur = 0.38, up = true } = {}) { burst(t, { dur, a: dur * 0.45, peak: 0.16, type: 'bandpass', f: up ? 380 : 2200, f1: up ? 2400 : 380, q: 1.4 }); },
  // metal clank when a companion lands inside the cart
  clank(t) {
    [[523, 0.28], [1306, 0.14], [2114, 0.09], [3180, 0.05]].forEach(([f, p], i) => tone(t, { type: i ? 'sine' : 'triangle', f0: f, f1: f * 0.985, dur: 0.32 - i * 0.05, a: 0.001, peak: p }));
    burst(t, { dur: 0.05, peak: 0.18, type: 'highpass', f: 2500 });
    SFX.land(t, { pitch: 0.8, heavy: 1 });
  },
  // the cart rolling: soft clicks from the wheels
  rattle(t, { dur = 1, rate = 13 } = {}) {
    const n = Math.round(dur * rate);
    for (let i = 0; i < n; i++) burst(t + i / rate + rnd(0, 0.02), { dur: 0.025, peak: rnd(0.03, 0.06), type: 'bandpass', f: rnd(1800, 3200), q: 3 });
    tone(t, { type: 'sine', f0: 62, f1: 58, dur, a: 0.08, peak: 0.05 });
  },
  steps(t, { dur = 1, rate = 7 } = {}) {
    const n = Math.round(dur * rate);
    for (let i = 0; i < n; i++) { tone(t + i / rate, { type: 'sine', f0: 140, f1: 80, dur: 0.06, a: 0.002, peak: 0.12 }); burst(t + i / rate, { dur: 0.03, peak: 0.03, type: 'lowpass', f: 700 }); }
  },
  // glass: a dull knock, a bright crack and a ring
  crack(t, { power = 1 } = {}) {
    tone(t, { type: 'sine', f0: 140, f1: 90, dur: 0.12, a: 0.002, peak: 0.3 });
    burst(t, { dur: 0.09 + power * 0.05, a: 0.001, peak: 0.32 * power, type: 'highpass', f: 3200, q: 0.7 });
    for (let i = 0; i < 3 + power * 3; i++) burst(t + rnd(0.005, 0.09 * power), { dur: 0.015, peak: rnd(0.08, 0.2), type: 'bandpass', f: rnd(3500, 7500), q: 6 });
    tone(t + 0.01, { type: 'sine', f0: rnd(2300, 2700), dur: 0.5, a: 0.002, peak: 0.07 * power });
    tone(t + 0.01, { type: 'sine', f0: rnd(3600, 4100), dur: 0.35, a: 0.002, peak: 0.05 * power });
  },
  // the big one: a burst of glass and dozens of tinkling pieces falling
  shatter(t) {
    tone(t, { type: 'sine', f0: 110, f1: 45, dur: 0.35, a: 0.002, peak: 0.45 });
    burst(t, { dur: 0.5, a: 0.002, peak: 0.42, type: 'highpass', f: 1800, q: 0.5 });
    burst(t, { dur: 0.9, a: 0.01, peak: 0.16, type: 'bandpass', f: 5200, f1: 3000, q: 0.8 });
    for (let i = 0; i < 46; i++) {
      const at = t + 0.04 + Math.pow(Math.random(), 1.7) * 1.25;
      const f = rnd(2600, 7800);
      tone(at, { type: 'sine', f0: f, f1: f * rnd(0.97, 1.01), dur: rnd(0.05, 0.22), a: 0.001, peak: rnd(0.025, 0.08) });
      if (i % 3 === 0) burst(at, { dur: 0.02, peak: rnd(0.04, 0.1), type: 'bandpass', f: rnd(4000, 9000), q: 5 });
    }
  },
  // automatic doors sliding open
  doors(t) { burst(t, { dur: 0.6, a: 0.15, peak: 0.09, type: 'bandpass', f: 500, f1: 1600, q: 0.9 }); tone(t, { type: 'sine', f0: 880, dur: 0.18, a: 0.005, peak: 0.07 }); tone(t + 0.16, { type: 'sine', f0: 1175, dur: 0.3, a: 0.005, peak: 0.07 }); },
  // a small reward: the phrase of the day, a choice saved
  chime(t) { [[1318, 0], [1976, 0.09], [2637, 0.18]].forEach(([f, d]) => { tone(t + d, { type: 'sine', f0: f, dur: 0.6, a: 0.004, peak: 0.1 }); tone(t + d, { type: 'sine', f0: f * 2.01, dur: 0.25, a: 0.004, peak: 0.025 }); }); },
  sparkle(t) { for (let i = 0; i < 5; i++) tone(t + i * 0.05, { type: 'sine', f0: 1500 + i * 320 + rnd(-40, 40), dur: 0.16, a: 0.003, peak: 0.07 }); },
  swoosh(t) { SFX.whoosh(t, { dur: 0.3 }); },
  bump(t) { tone(t, { type: 'sine', f0: 120, f1: 60, dur: 0.15, a: 0.002, peak: 0.38 }); burst(t, { dur: 0.08, peak: 0.1, type: 'lowpass', f: 600 }); },
  dizzy(t) { for (let i = 0; i < 4; i++) tone(t + i * 0.1, { type: 'sine', f0: 1600 - i * 120, f1: 1700 - i * 120, dur: 0.09, a: 0.004, peak: 0.05 }); },
};

/**
 * play('boing', { pitch, delay }) · play('voice', { kind, mood }) — returns nothing, never throws.
 * delay is in seconds from now.
 */
export function play(name, opts = {}) {
  if (!soundOn()) return;
  const c = ac();
  if (!c || c.state !== 'running') return;
  try {
    const t = c.currentTime + 0.01 + (opts.delay || 0);
    if (name === 'voice') voice(t, opts.kind, opts);
    else if (SFX[name]) SFX[name](t, opts);
  } catch (e) { /* a sound must never break the app */ }
}
export const SOUND_NAMES = Object.keys(SFX).concat('voice');
