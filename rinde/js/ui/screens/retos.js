// Rinde — RETOS: optional challenges, leaves, levels and the companion's little space.
import { html, useState, cx } from '../h.js';
import { Page, Screen, Em, EmTile, Icon, Tag, SecH, Sheet, Actions, Mascot, LiveMascot, Ring, Meter, Notice, Confirm, chosenKind } from '../kit.js';
import { ChallengeCard, ChallengeArt, RecipeCard } from '../cards.js';
import { push, openSheet, closeSheet, toast, back } from '../nav.js';
import { S, meta, setMascot, setGame, all } from '../../core/store.js';
import { money, relDays } from '../../core/util.js';
import { CHALLENGES, CH, challengeState, progressOf, startChallenge, pauseChallenge, resumeChallenge, abandonChallenge, activeChallenges, daysLeftOf, levelInfo, gameOn, WEARABLES, DECOR, isUnlocked, completedChallengeIds, recentEvents, EVENT_LABEL } from '../../domain/game.js';
import { MASCOTS, stageFor } from '../../mascot/art.js';
import { say } from '../../mascot/voice.js';
import { Rama } from '../botanica.js';
import { homeArt, markFailed } from '../../mascot/assets.js';
import { collections } from '../../domain/kitchen.js';

// the companion's garden: a calm tea sky, sun, a cloud, two hills with sprouts, and a branch in each lower corner
const HILLS = `<svg viewBox="0 0 350 118" preserveAspectRatio="none" aria-hidden="true"><path d="M0 82C60 64 120 62 190 74S300 88 350 68V118H0z" fill="var(--hill-1)"/><path d="M0 100C70 88 160 86 230 96S320 104 350 96V118H0z" fill="var(--hill-2)"/></svg>`;
const SPROUT = (h) => `<svg viewBox="-8 -14 16 16" aria-hidden="true"><ellipse cx="0" cy="1" rx="6" ry="2" fill="var(--hill-2)"/><path d="M0 0v-${h}" stroke="#2A7F51" stroke-width="1.6" stroke-linecap="round"/><path d="M0-${h - 1}c-1-3.5-4-4.5-6.5-3.8 1 3 3.6 4.3 6.5 3.8z" fill="#2A7F51"/><path d="M0-${h - 1}c1-3.5 4-4.5 6.5-3.8-1 3-3.6 4.3-6.5 3.8z" fill="#3E9A66"/></svg>`;

const isDark = () => { const t = document.documentElement.getAttribute('data-theme'); return t === 'dark' || (t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches); };

export function Scene({ small, onTap, expr, say: line }) {
  const m = meta().mascot;
  const k = chosenKind() || 'copito';
  const lv = levelInfo().level;
  const done = completedChallengeIds();
  const decor = (DECOR[k] || []).filter((d) => isUnlocked(d, lv, done) && !(m.hiddenDecor || []).includes(d.id));
  const [homeBad, setHomeBad] = useState(false);
  // the felt home of each companion (Pingu's igloo at night in dark mode); the drawn garden is the fallback
  const home = !homeBad && homeArt(k, isDark());
  return html`<div class=${'scene st-' + MASCOTS[k].stage + (small ? ' small' : '') + (home ? ' has-home' : '')}>
    ${home ? html`<img class="sc-home" src=${home.src} srcset=${`${home.small} 540w, ${home.src} 1080w`} sizes="(max-width: 600px) 100vw, 600px" alt="" aria-hidden="true" decoding="async" onError=${() => { markFailed(home.src); setHomeBad(true); }} />` : html`
    <span class="sun" aria-hidden="true"></span><span class="cloud" aria-hidden="true"></span>
    <div class="hills" dangerouslySetInnerHTML=${{ __html: HILLS }}></div>
    <div class="sprouts" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: [7, 9, 6].map(SPROUT).join('') }}></div>
    <${Rama} kind="fresas" className="sc-bl" /><${Rama} kind="zanahorias" mirror className="sc-br" />`}
    ${small ? null : decor.map((d) => html`<${Em} n=${d.emoji} s=${0} className="deco" style=${`left:${d.x}%;top:${d.y}%;width:${d.s}%;height:auto;aspect-ratio:1`} />`)}
    ${line ? html`<p class="sc-say">${line}</p>` : null}
    ${small ? html`<${Mascot} expr=${expr || 'happy'} pose="idle" />` : html`<${LiveMascot} expr=${expr || 'happy'} pose="wave" onTap=${onTap} className="sc-pet" />`}
  </div>`;
}

const FLAME = html`<svg class="title-flame" width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21c3.9 0 6.5-2.6 6.5-6.3 0-3.2-2.2-5.4-3.6-7.6-.6 1.8-1.6 2.8-2.9 3.3C12.6 7.4 11.4 5 9.3 3c.2 3.3-3.8 5.9-3.8 11.7C5.5 18.4 8.1 21 12 21z" fill="#F59A2B"/><path d="M12 20.5c-1.8 0-3-1.2-3-2.9 0-1.8 1.4-2.7 2.3-4.4.5 1.2 1.3 1.6 2.1 2.4.9.8 1.6 1.4 1.6 2.4 0 1.5-1.2 2.5-3 2.5z" fill="#FFF9C8"/></svg>`;
export const LEAF = html`<svg class="leaf-ic" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20C4 11 10 4 21 3 20 13 14 19 4 20z" fill="var(--hoja)"/><path d="M4.5 19.5L13 11" stroke="var(--lemon)" stroke-width="1.8" stroke-linecap="round"/></svg>`;
const SAY_RETOS = { copito: '¡A por el siguiente reto!', pocholo: 'Paso a paso, y con buen apetito.', robin: 'Cada reto, un tesoro más.', chapi: 'Sin prisa, pero sin pausa.', chipas: '¡Retos! ¡Mi juego favorito!', pingu: 'Siguiente reto, según lo previsto.' };

export function SpaceScreen() {
  const m = meta().mascot;
  const k = chosenKind();
  const [tab, setTab] = useState('wear');
  const [line, setLine] = useState(null);
  if (!k) return html`<${Screen} title="Tu rincón"><div class="empty"><h3>Sin compañero</h3><p>Puedes elegir uno en Ajustes cuando quieras.</p><button class="btn" onClick=${() => push('settings')}>Ir a Ajustes</button></div></${Screen}>`;
  const li = levelInfo();
  const done = completedChallengeIds();
  const tap = () => { const s = say('tap', { seed: Date.now() }); setLine(s); };
  const toggleWear = (id) => setMascot({ wear: (m.wear || []).includes(id) ? m.wear.filter((x) => x !== id) : [...(m.wear || []), id] });
  const toggleDecor = (id) => setMascot({ hiddenDecor: (m.hiddenDecor || []).includes(id) ? m.hiddenDecor.filter((x) => x !== id) : [...(m.hiddenDecor || []), id] });
  return html`<${Screen} title=${MASCOTS[k].space}>
    <${Scene} onTap=${tap} expr=${line ? line.expr : 'happy'} />
    ${line ? html`<div class="pad mt-s"><div class="bubble" style="border-radius:20px">${line.text}</div></div>` : html`<p class="faint" style="text-align:center;font-size:13px;margin-top:8px">Toca a ${MASCOTS[k].name} para charlar un poco</p>`}
    ${gameOn() ? html`<div class="pad mt-m"><div class="card row-flex" style="gap:14px"><${Ring} pct=${li.progress} size=${56}>${li.level}</${Ring}>
      <div style="flex:1"><b>Nivel ${li.level}</b><div class="muted" style="font-size:13.5px">${li.pts} hojas · ${li.toNext ? `${li.toNext} para el siguiente nivel` : 'nivel máximo'}</div></div><span class="leaves">${LEAF}${li.pts}</span></div></div>` : null}
    <div style="margin:18px 0 12px"><div class="seg"><button class=${tab === 'wear' ? 'on' : ''} onClick=${() => setTab('wear')}>Accesorios</button><button class=${tab === 'decor' ? 'on' : ''} onClick=${() => setTab('decor')}>Decoración</button></div></div>
    ${tab === 'wear' ? html`<div class="pad"><div class="wear-grid">${WEARABLES.map((w) => {
      const ok = isUnlocked(w, li.level, done);
      const on = (m.wear || []).includes(w.id);
      return html`<button class=${'wear-item' + (on ? ' on' : '') + (ok ? '' : ' lock')} onClick=${() => ok ? toggleWear(w.id) : toast(w.level ? `Se desbloquea en el nivel ${w.level}` : `Se desbloquea con el reto «${CH[w.challenge].name}»`)}>
        <${Mascot} wear=${[w.id]} expr="happy" still />${w.name}${ok ? null : html`<span class="lk"><${Icon} n="lock" s=${15} /></span>`}
        <span class="faint" style="font-size:11px">${ok ? (on ? 'Puesto' : 'Disponible') : w.level ? `Nivel ${w.level}` : 'Reto'}</span></button>`;
    })}</div></div>` : html`<div class="pad"><div class="wear-grid">${(DECOR[k] || []).map((d) => {
      const ok = isUnlocked(d, li.level, done);
      const hidden = (m.hiddenDecor || []).includes(d.id);
      return html`<button class=${'wear-item' + (ok && !hidden ? ' on' : '') + (ok ? '' : ' lock')} onClick=${() => ok ? toggleDecor(d.id) : toast(d.level ? `Se desbloquea en el nivel ${d.level}` : `Se desbloquea con el reto «${CH[d.challenge].name}»`)}>
        <${Em} n=${d.emoji} s=${58} />${d.name}${ok ? null : html`<span class="lk"><${Icon} n="lock" s=${15} /></span>`}<span class="faint" style="font-size:11px">${ok ? (hidden ? 'Guardado' : 'En tu rincón') : d.level ? `Nivel ${d.level}` : 'Reto'}</span></button>`;
    })}</div></div>`}
    <p class="foot-note">Las hojas se ganan cocinando, aprovechando, planificando y organizando. Nunca por gastar más, y nunca se pierden.</p>
  </${Screen}>`;
}

export function ChallengeScreen({ id }) {
  const def = CH[id];
  const s = challengeState(id);
  const pr = progressOf(def, s && (s.status === 'active' || s.status === 'paused') ? s : null);
  const active = s && (s.status === 'active' || s.status === 'paused');
  const col = def.related ? collections().find((c) => c.id === def.related) : null;
  const reward = [...WEARABLES, ...Object.values(DECOR).flat()].find((x) => x.challenge === id);
  return html`<${Screen} title="" bar=${active ? html`${s.status === 'paused' ? html`<button class="btn" onClick=${() => { resumeChallenge(id); toast('Reto reanudado'); }}>Reanudar</button>` : html`<button class="btn ghost" onClick=${() => { pauseChallenge(id); toast('Reto en pausa: sin prisa'); }}>Pausar</button>`}
      <button class="btn ghost" onClick=${() => openSheet(Confirm, { title: '¿Dejar el reto?', text: 'No pasa nada: no pierdes hojas ni progreso general. Puedes empezarlo otra vez cuando quieras.', confirm: 'Dejar reto', onConfirm: () => { abandonChallenge(id); back(); } })}>Dejar</button>`
    : html`<button class="btn" onClick=${() => { startChallenge(id); toast(`¡Empieza «${def.name}»!`); }}>${s && (s.status === 'completed' || s.status === 'ended') ? 'Empezar otra vez' : 'Empezar reto'}</button>`}>
    <div class=${'pad'}><div class=${'card tint-' + def.tint} style="padding:22px 18px"><${ChallengeArt} emoji=${def.emoji} size=${1.4} />
      <h1 style="font-size:27px;margin-top:14px;line-height:1.1">${def.name}</h1><p class="muted" style="margin-top:6px;font-size:15.5px">${def.desc}</p>
      <div class="ch-objective"><${Icon} n="flameFill" s=${18} /><span><b>Objetivo:</b> ${def.goalText.toLowerCase()} en ${def.days} días</span></div>
      <div class="tags mt-m"><${Tag}>${def.days} días</${Tag}>${gameOn() ? html`<${Tag} kind="sand"><${Em} n="hoja" s=${15} />${def.pts} hojas</${Tag}>` : null}${reward ? html`<${Tag} kind="sage">Desbloquea: ${reward.name.toLowerCase()}</${Tag}>` : null}</div></div></div>
    ${active ? html`<div class="pad mt-m"><div class="card row-flex" style="gap:16px"><${Ring} pct=${pr.pct} size=${64}>${def.budget ? '' : `${pr.value}/${pr.goal}`}</${Ring}>
      <div style="flex:1"><b>${s.status === 'paused' ? 'En pausa' : `Quedan ${daysLeftOf(s)} días`}</b><p class="muted" style="font-size:14px">${def.budget ? (pr.limit ? `Llevas ${money(pr.spent)} de ${money(pr.limit)} esta semana.` : 'Fija un presupuesto mensual para seguir este reto.') : `${pr.value} de ${pr.goal} ${def.unit}.`}</p></div></div>
      ${def.steps ? html`<div class="group mt-m">${def.steps.map(([t, label], i) => html`<div class="li"><span class=${'check' + (pr.steps && pr.steps[i] ? ' on' : '')}><${Icon} n="check" s=${17} w=${3} /></span><div class="li-main li-title">${label}</div></div>`)}</div>` : null}</div>`
      : s && s.status === 'completed' ? html`<div class="pad mt-m"><${Notice} kind="sage" icon="check">Completado ${s.completions > 1 ? `${s.completions} veces` : ''} · ${relDays(new Date(s.completedAt).toISOString().slice(0, 10))}</${Notice}></div>`
      : s && s.status === 'ended' ? html`<div class="pad mt-m"><${Notice} icon="info">La última vez llegaste a ${s.lastResult ? `${s.lastResult.value} de ${s.lastResult.goal}` : 'parte del camino'}. ¡Buen intento! Puedes volver a probar cuando quieras.</${Notice}></div>` : null}
    ${def.tip ? html`<div class="pad mt-m"><div class="tipbox"><${Em} n="bombilla" s=${38} /><p style="font-size:14.5px">${def.tip}</p></div></div>` : null}
    ${col && col.list.length ? html`<div class="mt-l"><${SecH} title="Ideas para conseguirlo" /><div class="hscroll">${col.list.slice(0, 8).map((r) => html`<${RecipeCard} r=${r} />`)}</div></div>` : null}
    <p class="foot-note">Sin castigos: si no lo terminas, no pasa nada.</p>
  </${Screen}>`;
}

/** One medal per challenge: the ones you finished in colour (first), the rest waiting in grey */
function Badges() {
  const done = completedChallengeIds();
  const list = [...CHALLENGES].sort((a, b) => (done.has(b.id) ? 1 : 0) - (done.has(a.id) ? 1 : 0));
  return html`<section class="mt-l" aria-label="Tus insignias"><${SecH} title="Tus insignias" sub=${done.size ? `${done.size} de ${CHALLENGES.length} conseguidas` : 'Termina un reto y ganarás la primera'} />
    <div class="hscroll medals">${list.map((d, i) => { const on = done.has(d.id); return html`<button class=${cx('medal press', on && 'on')} style=${`--d:${i * 45}ms`} onClick=${() => push('challenge', { id: d.id })} aria-label=${`${d.name}: ${on ? 'conseguida' : 'por conseguir'}`}>
      <span class=${'medal-disc tint-' + d.tint}><${Em} n=${d.emoji[0]} s=${30} />${on ? html`<span class="medal-ok"><${Icon} n="check" s=${12} w=${3} /></span>` : null}</span><span class="medal-name">${d.name}</span></button>`; })}</div></section>`;
}

export function RetosTab() {
  const m = meta();
  const on = gameOn();
  const li = levelInfo();
  const act = activeChallenges();
  const evs = recentEvents(6);
  const k = m.mascot.kind;
  if (!on) return html`<${Page} id="tab-retos" title="Retos"><div class="empty"><${Em} n="trofeo" s=${80} /><h3>Retos desactivados</h3><p>Los retos y las hojas son opcionales. Puedes activarlos cuando te apetezca.</p><button class="btn" onClick=${() => setGame({ enabled: true })}>Activar retos</button></div></${Page}>`;
  return html`<${Page} id="tab-retos" title=${html`Retos${FLAME}`} compact="Retos" sub="Pequeños desafíos para cocinar, ahorrar y aprovechar. Sin presión." right=${html`<span class="leaves" aria-label=${`${li.pts} hojas`}>${LEAF}${li.pts.toLocaleString('es-ES')}<small>hojas</small></span>`}>
    ${k ? html`<div class="pad mt-s"><button class="habitat press" onClick=${() => push('space')} aria-label=${`${MASCOTS[k].space}: nivel ${li.level}`}>
      <${Scene} small say=${SAY_RETOS[k]} />
      <div class="hab-body"><div class="hab-row"><div style="flex:1;min-width:0"><h2>${MASCOTS[k].space}</h2><p>${li.toNext ? `${li.toNext} hojas para el nivel ${li.level + 1}` : 'Nivel máximo'}</p></div><span class="lvl-pill">Nivel ${li.level}</span></div>
        <${Meter} pct=${li.progress} /></div></button></div>`
      : html`<div class="pad mt-s"><div class="card row-flex"><${Em} n="hoja" s=${40} /><div style="flex:1"><b>Nivel ${li.level}</b><div class="muted" style="font-size:13.5px">${li.pts} hojas</div></div></div></div>`}
    ${act.length ? html`<div class="mt-m stack pad">${act.map(({ def, s, pr }) => html`<button class="card press ch-now" onClick=${() => push('challenge', { id: def.id })}>
      <div class="ch-now-row"><span class=${'ch-now-ic tint-' + def.tint}><${Em} n=${def.emoji[0]} s=${32} /></span><div style="flex:1;min-width:0"><div class="ch-now-top"><span class="eyebrow">${s.status === 'paused' ? 'Reto en pausa' : 'Reto en curso'}</span>${gameOn() ? html`<span class="ch-pts">${LEAF}+${def.pts} hojas</span>` : null}</div>
        <h3>${def.name}</h3><p>${def.goalText}</p></div></div>
      <div class="ch-now-row"><div style="flex:1"><${Meter} pct=${pr.pct} thin /></div><span class="ch-now-txt">${def.budget ? '' : `${pr.value} de ${pr.goal} · `}${s.status === 'paused' ? 'en pausa' : `quedan ${daysLeftOf(s)} días`}</span></div></button>`)}</div>` : null}
    <${Badges} />
    <div class="mt-l"><${SecH} title=${act.length ? 'Más retos' : 'Elige un reto'} sub=${act.length ? 'Puedes llevar varios a la vez' : `${CHALLENGES.length} retos · si no lo terminas, no pasa nada`} />
      <div class="cgrid">${CHALLENGES.filter((d) => !act.some((a) => a.def.id === d.id)).map((d) => html`<${ChallengeCard} def=${d} state=${challengeState(d.id)} onOpen=${() => push('challenge', { id: d.id })} />`)}</div></div>
    ${evs.length ? html`<div class="mt-l"><${SecH} title="Últimas hojas" /><div class="group" style="margin:0 var(--gutter)">${evs.map((e) => html`<div class="li"><${EmTile} n=${e.type === 'challenge' ? 'trofeo' : e.type === 'cook' ? 'olla' : e.type === 'use-soon' ? 'reciclar' : e.type === 'purchase' ? 'ticket' : e.type === 'plan' || e.type === 'meal-done' ? 'calendario' : 'hoja'} s=${22} />
      <div class="li-main"><div class="li-title" style="font-size:14.5px">${EVENT_LABEL[e.type] || 'Acción'}${e.info && e.info.name ? `: ${e.info.name}` : ''}</div><div class="li-sub">${relDays(e.date)}</div></div><span class="tag sand">+${e.pts}</span></div>`)}</div></div>` : null}
    <p class="foot-note">Puedes desactivar los retos y las hojas en Ajustes.</p>
  </${Page}>`;
}
