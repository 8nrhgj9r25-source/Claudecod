// Rinde — RETOS: optional challenges, leaves, levels and the companion's little space.
import { html, useState } from '../h.js';
import { Page, Screen, Em, EmTile, Icon, Tag, SecH, Sheet, Actions, Mascot, Ring, Meter, Notice, Confirm } from '../kit.js';
import { ChallengeCard, ChallengeArt, RecipeCard } from '../cards.js';
import { push, openSheet, closeSheet, toast, back } from '../nav.js';
import { S, meta, setMascot, setGame, all } from '../../core/store.js';
import { money, relDays } from '../../core/util.js';
import { CHALLENGES, CH, challengeState, progressOf, startChallenge, pauseChallenge, resumeChallenge, abandonChallenge, activeChallenges, daysLeftOf, levelInfo, gameOn, WEARABLES, DECOR, isUnlocked, completedChallengeIds, recentEvents, EVENT_LABEL } from '../../domain/game.js';
import { MASCOTS, stageFor } from '../../mascot/art.js';
import { say } from '../../mascot/voice.js';
import { collections } from '../../domain/kitchen.js';

const SKY = {
  brote: ['linear-gradient(180deg,#DDF4E6 0%,#FFFBE0 72%)', '#B4E39A', '#8FCB72'],
  mochi: ['linear-gradient(180deg,#FFF1DC 0%,#FFFBEA 70%)', '#F3DDBA', '#E5C796'],
  oli: ['linear-gradient(180deg,#FFE5D2 0%,#FFF7DD 72%)', '#C6EED6', '#A6DDBB'],
};

export function Scene({ small, onTap, expr }) {
  const m = meta().mascot;
  const k = m.kind || 'brote';
  const lv = levelInfo().level;
  const done = completedChallengeIds();
  const decor = (DECOR[k] || []).filter((d) => isUnlocked(d, lv, done) && !(m.hiddenDecor || []).includes(d.id));
  const [sky, g1, g2] = SKY[k];
  return html`<div class=${'scene' + (small ? ' small' : '')}>
    <div class="sky" style=${`background:${sky}`}></div>
    ${k === 'mochi' ? html`<div style="position:absolute;left:8%;right:8%;top:30%;height:6px;border-radius:9px;background:#D9BE9C;opacity:.7"></div><div style="position:absolute;left:62%;top:8%;width:26%;height:22%;border-radius:12px;background:#fff;opacity:.55;box-shadow:inset 0 0 0 6px #EBD9C2"></div>` : null}
    ${k === 'oli' ? html`<div style="position:absolute;left:-10%;top:-30%;width:70%;height:80%;border-radius:50%;background:radial-gradient(circle,#FFF6E4 0%,transparent 70%)"></div>` : null}
    ${k === 'brote' ? html`<div style="position:absolute;right:10%;top:8%;width:18%;aspect-ratio:1;border-radius:50%;background:radial-gradient(circle,#FFF4CF,#F7DE9A 60%,transparent 62%)"></div>` : null}
    <div class="ground" style=${`background:linear-gradient(180deg,${g1},${g2})`}></div>
    ${decor.map((d) => html`<${Em} n=${d.emoji} s=${0} className="deco" style=${`left:${d.x}%;top:${d.y}%;width:${d.s}%;height:auto;aspect-ratio:1`} />`)}
    <${Mascot} expr=${expr || 'happy'} pose=${small ? 'idle' : 'wave'} onClick=${onTap} />
  </div>`;
}

export function SpaceScreen() {
  const m = meta().mascot;
  const k = m.kind;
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
      <div style="flex:1"><b>Nivel ${li.level}</b><div class="muted" style="font-size:13.5px">${li.pts} hojas · ${li.toNext ? `${li.toNext} para el siguiente nivel` : 'nivel máximo'}</div></div><span class="leaves"><${Em} n="hoja" s=${22} />${li.pts}</span></div></div>` : null}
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

export function RetosTab() {
  const m = meta();
  const on = gameOn();
  const li = levelInfo();
  const act = activeChallenges();
  const evs = recentEvents(6);
  const k = m.mascot.kind;
  if (!on) return html`<${Page} id="tab-retos" title="Retos"><div class="empty"><${Em} n="trofeo" s=${80} /><h3>Retos desactivados</h3><p>Los retos y las hojas son opcionales. Puedes activarlos cuando te apetezca.</p><button class="btn" onClick=${() => setGame({ enabled: true })}>Activar retos</button></div></${Page}>`;
  return html`<${Page} id="tab-retos" title=${html`Retos <${Em} n="fuego" s=${34} className="title-em" />`} compact="Retos" sub="Pequeños desafíos para cocinar, ahorrar y aprovechar. Sin presión." right=${html`<span class="leaves" aria-label=${`${li.pts} hojas`}><${Em} n="hoja" s=${22} />${li.pts}</span>`}>
    ${k ? html`<div class="pad mt-s"><button class="card press" style="width:100%;text-align:left;padding:10px" onClick=${() => push('space')}>
      <${Scene} small />
      <div class="row-flex" style="padding:12px 6px 4px;gap:12px"><div style="flex:1"><b style="font-size:17px">${MASCOTS[k].space}</b><div class="muted" style="font-size:13.5px">Nivel ${li.level} · ${li.toNext} hojas para el siguiente</div>
        <div class="mt-s"><${Meter} pct=${li.progress} thin /></div></div><${Icon} n="right" className="chev" /></div></button></div>`
      : html`<div class="pad mt-s"><div class="card row-flex"><${Em} n="hoja" s=${40} /><div style="flex:1"><b>Nivel ${li.level}</b><div class="muted" style="font-size:13.5px">${li.pts} hojas</div></div></div></div>`}
    ${act.length ? html`<div class="mt-l"><${SecH} title="En curso" /><div class="stack pad">${act.map(({ def, s, pr }) => html`<button class=${'card press row-flex tint-' + def.tint} style="width:100%;text-align:left;gap:14px" onClick=${() => push('challenge', { id: def.id })}>
      <${Ring} pct=${pr.pct} size=${56}>${def.budget ? '' : `${pr.value}/${pr.goal}`}</${Ring}><div style="flex:1"><b style="font-size:16px">${def.name}</b><div class="muted" style="font-size:13.5px">${def.goalText} · ${s.status === 'paused' ? 'en pausa' : `quedan ${daysLeftOf(s)} días`}</div></div><${Icon} n="right" className="chev" /></button>`)}</div></div>` : null}
    <div class="mt-l"><${SecH} title=${act.length ? 'Más retos' : 'Elige un reto'} sub=${act.length ? 'Puedes llevar varios a la vez' : `${CHALLENGES.length} retos · si no lo terminas, no pasa nada`} />
      <div class="cgrid">${CHALLENGES.filter((d) => !act.some((a) => a.def.id === d.id)).map((d) => html`<${ChallengeCard} def=${d} state=${challengeState(d.id)} onOpen=${() => push('challenge', { id: d.id })} />`)}</div></div>
    ${evs.length ? html`<div class="mt-l"><${SecH} title="Últimas hojas" /><div class="group" style="margin:0 var(--gutter)">${evs.map((e) => html`<div class="li"><${EmTile} n=${e.type === 'challenge' ? 'trofeo' : e.type === 'cook' ? 'olla' : e.type === 'use-soon' ? 'reciclar' : e.type === 'purchase' ? 'ticket' : e.type === 'plan' || e.type === 'meal-done' ? 'calendario' : 'hoja'} s=${22} />
      <div class="li-main"><div class="li-title" style="font-size:14.5px">${EVENT_LABEL[e.type] || 'Acción'}${e.info && e.info.name ? `: ${e.info.name}` : ''}</div><div class="li-sub">${relDays(e.date)}</div></div><span class="tag sand">+${e.pts}</span></div>`)}</div></div>` : null}
    <p class="foot-note">Puedes desactivar los retos y las hojas en Ajustes.</p>
  </${Page}>`;
}
