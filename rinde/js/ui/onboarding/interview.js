// Rinde — the welcome interview. The chosen companion asks each question in its own voice, reacts to the
// answers and keeps everything in the profile as it goes (closing the app resumes on the same question).
// Every answer is used later: budget → monthly analysis; cuisines, diet, foods to avoid, time and people →
// recipes, servings, menus and the shopping list; stores → purchases and price comparisons.
import { html, useState, useEffect, useRef } from '../h.js';
import { Icon, Em, LiveMascot, StoreBadge, chosenKind } from '../kit.js';
import { meta, setMeta, setProfile } from '../../core/store.js';
import { parseAmount, money, today } from '../../core/util.js';
import { play } from '../../core/sound.js';
import { react, wait } from '../motion.js';
import { ask, answerLine, listJoin, u } from '../../mascot/voice.js';
import { MASCOTS, g } from '../../mascot/art.js';
import { CUISINES, CUISINE, searchCuisines, flagSrc, countryOf } from '../../data/cuisines.js';
import { GENDERS, BUDGET_QUICK, STORE_OPTIONS, DIET_OPTIONS, AVOID_OPTIONS, TIME_OPTIONS, GOAL_OPTIONS, labelOf, legacyDiet } from '../../data/profile-options.js';
import { storeColor } from '../../data/catalog.js';
import { allRecipes, fitsProfile, imgOf } from '../../domain/kitchen.js';
import { listProducts, purchase, restorePurchases, paymentsAvailable, FREE_FEATURES } from '../../core/payments.js';

export const QS = ['name', 'budget', 'cuisines', 'people', 'stores', 'diet', 'avoid', 'time', 'goals'];
const toggle = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
// when the budget was first set: a month is only celebrated as "within budget" if the budget existed then
const setBudget = (b) => setProfile(b && !meta().profile.budgetAt ? { budget: b, budgetAt: today() } : { budget: b });
const dishOf = (code) => { const r = allRecipes().find((x) => countryOf(x) === code); return r ? (r.short || r.name) : null; };

export function Interview({ onDone, onBack }) {
  const kind = chosenKind() || 'copito';
  const m = meta();
  const [i, setI] = useState(Math.max(0, Math.min(QS.length - 1, (m.onboarding && m.onboarding.q) || 0)));
  const [line, setLine] = useState(null);
  const [busy, setBusy] = useState(false);
  const pet = useRef(), lineTimer = useRef(0), body = useRef();
  const q = QS[i];
  const p = meta().profile;
  const goQ = (n) => { setI(n); setMeta({ onboarding: { ...meta().onboarding, step: 'interview', q: n } }); if (body.current) body.current.scrollTop = 0; };
  const hop = () => { const el = pet.current && pet.current.querySelector('.lm-in'); el && react(el, 'hop'); };
  const flash = (text, ms = 1700) => { clearTimeout(lineTimer.current); setLine(text); play('voice', { kind, mood: 'joy' }); hop(); lineTimer.current = setTimeout(() => setLine(null), ms); };
  useEffect(() => () => clearTimeout(lineTimer.current), []);
  const valueFor = (qq) => { const pp = meta().profile; return qq === 'name' ? pp.name : qq === 'budget' ? pp.budget : qq === 'cuisines' ? (pp.cuisines || []).map((c) => CUISINE[c] && CUISINE[c].name).filter(Boolean) : qq === 'people' ? pp.people : qq === 'stores' ? (pp.stores || []).map((s) => labelOf(STORE_OPTIONS, s)) : null; };
  const next = async () => {
    if (busy) return;
    const r = answerLine(q, valueFor(q), kind);
    if (r) { setBusy(true); clearTimeout(lineTimer.current); setLine(r); play('voice', { kind, mood: 'joy' }); hop(); await wait(1150); setLine(null); setBusy(false); }
    else play('tick');
    if (i < QS.length - 1) goQ(i + 1); else onDone();
  };
  const prev = () => { play('tick'); if (i > 0) goQ(i - 1); else onBack && onBack(); };
  const Q = { name: NameQ, budget: BudgetQ, cuisines: CuisinesQ, people: PeopleQ, stores: StoresQ, diet: DietQ, avoid: AvoidQ, time: TimeQ, goals: GoalsQ }[q];
  return html`<div class="iv-screen">
    <div class="iv-top">
      ${i > 0 || onBack ? html`<button class="icon-btn flat" aria-label="Atrás" onClick=${prev}><${Icon} n="back" /></button>` : html`<span class="iv-sp"></span>`}
      <div class="iv-prog" role="progressbar" aria-valuemin="1" aria-valuemax=${QS.length} aria-valuenow=${i + 1} aria-label=${`Pregunta ${i + 1} de ${QS.length}`}>${QS.map((_, n) => html`<i class=${n < i ? 'done' : n === i ? 'on' : ''}></i>`)}</div>
      <span class="iv-count">${i + 1}/${QS.length}</span>
    </div>
    <div class="iv-talk" ref=${pet}>
      <${LiveMascot} kind=${kind} size=${86} expr=${line ? 'joy' : q === 'avoid' ? 'curious' : 'happy'} pose=${line ? 'cheer' : 'idle'} />
      <div class="iv-bubble" key=${line || q} aria-live="polite">${line || ask(q, kind)}</div>
    </div>
    <div class="iv-body" ref=${body} key=${q}><${Q} p=${p} kind=${kind} flash=${flash} /></div>
    <div class="iv-foot">
      <button class="btn block big" disabled=${busy} onClick=${next}>${i < QS.length - 1 ? 'Siguiente' : 'Terminar'}</button>
    </div>
  </div>`;
}

// ------------------------------------------------------------------ the nine questions
function NameQ({ p }) {
  const [v, setV] = useState(p.name || '');
  // inside Claude, suggest the first name of the signed-in person (saved only if they keep it)
  useEffect(() => {
    if (p.name) return;
    const c = window.claude;
    if (!c || typeof c.use !== 'function') return;
    let alive = true;
    Promise.race([c.use('user'), new Promise((r) => setTimeout(() => r(null), 6000))])
      .then((u) => (u && typeof u.me === 'function' ? u.me() : null))
      .then((me) => { const first = me && me.name ? String(me.name).trim().split(/\s+/)[0] : ''; if (alive && first) setV((x) => x || first.slice(0, 30)); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  return html`<div class="iv-q">
    <label class="field"><span>Tu nombre</span>
      <input class="input big" id="iv-name" autocomplete="given-name" maxlength="30" placeholder="Escribe tu nombre" value=${v}
        onInput=${(e) => setV(e.currentTarget.value)} onBlur=${() => setProfile({ name: v.trim().slice(0, 30) })} onChange=${() => setProfile({ name: v.trim().slice(0, 30) })} /></label>
    <p class="iv-label">¿Cómo prefieres que te tratemos?</p>
    <div class="iv-pills">${GENDERS.map(([k, l]) => html`<button class=${'pill' + (p.gender === k ? ' on' : '')} aria-pressed=${p.gender === k} onClick=${() => { play('tick'); setProfile({ name: v.trim().slice(0, 30), gender: k }); }}>${l}</button>`)}</div>
    <p class="iv-note">Solo lo usamos para hablarte bien. Se guarda en tu dispositivo.</p>
  </div>`;
}
function BudgetQ({ p }) {
  const [v, setV] = useState(p.budget && !BUDGET_QUICK.includes(p.budget) ? String(p.budget).replace('.', ',') : '');
  const n = p.budget;
  return html`<div class="iv-q">
    <div class="iv-grid2">${BUDGET_QUICK.map((x) => html`<button class=${'iv-big' + (n === x ? ' on' : '')} aria-pressed=${n === x} onClick=${() => { play('tick'); setV(''); setBudget(x); }}><b>${x} €</b><small>al mes</small></button>`)}</div>
    <label class="field mt-m"><span>Otra cantidad</span>
      <div class="iv-money"><input class="input big" id="iv-budget" inputmode="decimal" placeholder="Por ejemplo, 180" value=${v}
        onInput=${(e) => { const s = e.currentTarget.value; setV(s); const a = parseAmount(s); if (a && a > 0 && a < 100000) setBudget(Math.round(a * 100) / 100); }} /><span>€ al mes</span></div></label>
    <p class="iv-note">${n ? `Unos ${money(n / 4.345)} a la semana · ${money(n / 30.4)} al día. Podrás cambiarlo cuando quieras.` : 'Con esta cifra te diré cada día cómo vas. Podrás cambiarla cuando quieras.'}</p>
    ${n ? html`<button class="link" onClick=${() => { setV(''); setProfile({ budget: null }); }}>Prefiero no ponerme presupuesto</button>` : null}
  </div>`;
}
function CuisinesQ({ p, flash }) {
  const [q, setQ] = useState('');
  const sel = p.cuisines || [];
  const list = searchCuisines(q);
  const pick = (c) => {
    const on = !sel.includes(c.code);
    setProfile({ cuisines: toggle(sel, c.code) });
    play(on ? 'pop' : 'tick', { pitch: on ? 1.1 : 1 });
    if (on) { const d = dishOf(c.code); flash(d ? `¡${c.name}! ${d}, por ejemplo.` : `¡${c.name}!`); }
  };
  return html`<div class="iv-q">
    <div class="search iv-search"><${Icon} n="search" s=${20} /><input class="input" id="iv-cuisine" type="search" placeholder="Busca un país" value=${q} onInput=${(e) => setQ(e.currentTarget.value)} />
      ${q ? html`<button class="icon-btn flat clear" aria-label="Borrar búsqueda" onClick=${() => setQ('')}><${Icon} n="x" s=${18} /></button>` : null}</div>
    <p class="iv-label">${sel.length ? `${sel.length} ${sel.length === 1 ? 'elegida' : 'elegidas'}: ${listJoin(sel.map((c) => CUISINE[c] && CUISINE[c].name))}` : 'Elige todas las que quieras'}</p>
    <div class="flags">${list.map((c) => { const on = sel.includes(c.code); return html`<button class=${'flag-chip' + (on ? ' on' : '')} aria-pressed=${on} onClick=${() => pick(c)}>
      <img src=${flagSrc(c.code)} alt="" width="30" height="22" loading="lazy" decoding="async" /><span>${c.name}</span>${on ? html`<${Icon} n="check" s=${15} w=${3} />` : null}</button>`; })}
      ${!list.length ? html`<p class="muted">No encuentro ese país. Prueba con otro nombre.</p>` : null}</div>
  </div>`;
}
function PeopleQ({ p }) {
  const n = p.people || 1;
  const set = (v) => { play(v > n ? 'pop' : 'tick', { pitch: 0.9 + v * 0.05 }); setProfile({ people: v }); };
  return html`<div class="iv-q iv-center">
    <div class="iv-counter">
      <button class="iv-round" aria-label="Una persona menos" disabled=${n <= 1} onClick=${() => set(Math.max(1, n - 1))}><${Icon} n="minus" s=${26} /></button>
      <div class="iv-num" key=${n}><b>${n}</b><span>${n === 1 ? 'persona' : 'personas'}</span></div>
      <button class="iv-round" aria-label="Una persona más" disabled=${n >= 12} onClick=${() => set(Math.min(12, n + 1))}><${Icon} n="plus" s=${26} /></button>
    </div>
    <div class="iv-people" aria-hidden="true">${Array.from({ length: Math.min(n, 12) }, (_, k) => html`<span class="iv-person" style=${`animation-delay:${k * 30}ms`}><${Icon} n="user" s=${20} /></span>`)}</div>
    <p class="iv-note">Ajustaré las raciones de las recetas y las cantidades de la lista.</p>
  </div>`;
}
function StoresQ({ p }) {
  const sel = p.stores || [];
  const [adding, setAdding] = useState(false);
  const [v, setV] = useState('');
  const custom = sel.filter((s) => !STORE_OPTIONS.some(([k]) => k === s));
  const add = () => { const s = v.trim().slice(0, 30); if (s && !sel.includes(s)) setProfile({ stores: [...sel, s] }); setV(''); setAdding(false); play('pop'); };
  return html`<div class="iv-q">
    <p class="iv-label">Marca todos los que uses</p>
    <div class="chips wrap iv-chips">${[...STORE_OPTIONS, ...custom.map((c) => [c, c])].map(([k, l]) => { const on = sel.includes(k); return html`<button class=${'chip store-chip' + (on ? ' on' : '')} aria-pressed=${on} onClick=${() => { play('tick'); setProfile({ stores: toggle(sel, k) }); }}>
      <${StoreBadge} name=${l} color=${storeColor(k)} />${l}</button>`; })}
      ${adding ? null : html`<button class="chip add" onClick=${() => setAdding(true)}><${Icon} n="plus" s=${16} />Añadir otro</button>`}</div>
    ${adding ? html`<div class="iv-add"><input class="input" id="iv-store" placeholder="Nombre del supermercado" maxlength="30" value=${v} onInput=${(e) => setV(e.currentTarget.value)} onKeyDown=${(e) => { if (e.key === 'Enter') add(); }} autofocus /><button class="btn" disabled=${!v.trim()} onClick=${add}>Añadir</button></div>` : null}
  </div>`;
}
function DietQ({ p }) {
  const sel = p.diets || [];
  const [other, setOther] = useState(p.dietOther || '');
  const set = (k) => { play('tick'); let d = toggle(sel, k); if (k === 'vegano' && d.includes('vegano') && !d.includes('vegetariano')) d = [...d, 'vegetariano']; setProfile({ diets: d, diet: legacyDiet(d) }); };
  return html`<div class="iv-q">
    <div class="chips wrap iv-chips">${DIET_OPTIONS.map(([k, l]) => { const on = sel.includes(k); return html`<button class=${'chip' + (on ? ' on' : '')} aria-pressed=${on} onClick=${() => set(k)}>${on ? html`<${Icon} n="check" s=${15} w=${3} />` : null}${l}</button>`; })}</div>
    ${sel.includes('otras') ? html`<label class="field mt-m"><span>¿Cuál?</span><input class="input" id="iv-diet" maxlength="60" placeholder="Por ejemplo, sin frutos secos" value=${other} onInput=${(e) => setOther(e.currentTarget.value)} onBlur=${() => setProfile({ dietOther: other.trim() })} /></label>` : null}
    <button class=${'link mt-s' + (sel.length ? '' : ' on')} onClick=${() => setProfile({ diets: [], diet: 'omnivora' })}>${sel.length ? 'Ninguna en especial' : 'Ahora mismo: ninguna en especial'}</button>
    <p class="iv-note">Las recetas que no encajen no te las propondré.</p>
  </div>`;
}
function AvoidQ({ p }) {
  const sel = p.dislikes || [];
  const custom = p.avoidCustom || [];
  const [v, setV] = useState('');
  const add = () => { const s = v.trim().toLowerCase().slice(0, 30); if (s && !custom.includes(s)) setProfile({ avoidCustom: [...custom, s] }); setV(''); play('pop'); };
  return html`<div class="iv-q">
    <div class="chips wrap iv-chips">${AVOID_OPTIONS.map(([k, l]) => { const on = sel.includes(k); return html`<button class=${'chip' + (on ? ' on no' : '')} aria-pressed=${on} onClick=${() => { play('tick'); setProfile({ dislikes: toggle(sel, k) }); }}>${on ? html`<${Icon} n="x" s=${15} w=${3} />` : null}${l}</button>`; })}
      ${custom.map((c) => html`<button class="chip on no" aria-label=${`Quitar ${c}`} onClick=${() => setProfile({ avoidCustom: custom.filter((x) => x !== c) })}><${Icon} n="x" s=${15} w=${3} />${c}</button>`)}</div>
    <div class="iv-add mt-m"><input class="input" id="iv-avoid" placeholder="Añadir otro alimento" maxlength="30" value=${v} onInput=${(e) => setV(e.currentTarget.value)} onKeyDown=${(e) => { if (e.key === 'Enter') add(); }} /><button class="btn soft" disabled=${!v.trim()} onClick=${add}>Añadir</button></div>
    <p class="iv-note">No aparecerán en las recetas que te recomiende.</p>
  </div>`;
}
function TimeQ({ p }) {
  return html`<div class="iv-q"><div class="stack" style="gap:10px">${TIME_OPTIONS.map(([k, l, d, em]) => { const on = p.cookTime === k; return html`<button class=${'iv-opt' + (on ? ' on' : '')} aria-pressed=${on} onClick=${() => { play('tick'); setProfile({ cookTime: k }); }}>
    <${Em} n=${em} s=${38} /><span><b>${l}</b><small>${d}</small></span>${on ? html`<span class="check on"><${Icon} n="check" s=${17} w=${3} /></span>` : html`<span class="check"></span>`}</button>`; })}</div></div>`;
}
function GoalsQ({ p }) {
  const sel = p.goals || [];
  return html`<div class="iv-q"><div class="stack" style="gap:10px">${GOAL_OPTIONS.map(([k, l, em]) => { const on = sel.includes(k); return html`<button class=${'iv-opt' + (on ? ' on' : '')} aria-pressed=${on} onClick=${() => { play('tick'); setProfile({ goals: toggle(sel, k) }); }}>
    <${Em} n=${em} s=${34} /><span><b>${l}</b></span>${on ? html`<span class="check on"><${Icon} n="check" s=${17} w=${3} /></span>` : html`<span class="check"></span>`}</button>`; })}</div></div>`;
}

// the same questions, reused in Ajustes to change an answer later
export const QUESTIONS = {
  name: ['Tu nombre', NameQ], budget: ['Presupuesto mensual', BudgetQ], cuisines: ['Tus cocinas favoritas', CuisinesQ],
  people: ['Personas en casa', PeopleQ], stores: ['Dónde compras', StoresQ], diet: ['Tu alimentación', DietQ],
  avoid: ['Alimentos que evitas', AvoidQ], time: ['Tiempo para cocinar', TimeQ], goals: ['Tus objetivos', GoalsQ],
};
export function QuestionBody({ q }) {
  const [, Q] = QUESTIONS[q];
  const kind = chosenKind() || 'copito';
  return html`<div class="iv-sheet"><${Q} p=${meta().profile} kind=${kind} flash=${() => {}} /></div>`;
}

// ------------------------------------------------------------------ "your plan is ready"
function planLines(p) {
  const L = [];
  L.push(['users', `Raciones para ${p.people} ${p.people === 1 ? 'persona' : 'personas'}`]);
  if (p.budget) L.push(['euro', `Presupuesto de ${money(p.budget)} al mes`]);
  L.push(['chef', (p.cuisines || []).length ? `Recetas de ${listJoin(p.cuisines.map((c) => CUISINE[c] && CUISINE[c].name))}` : 'Recetas de todas partes']);
  if ((p.diets || []).filter((d) => d !== 'otras').length) L.push(['leaf', listJoin(p.diets.filter((d) => d !== 'otras').map((d) => labelOf(DIET_OPTIONS, d)))]);
  const av = [...(p.dislikes || []).map((d) => labelOf(AVOID_OPTIONS, d).toLowerCase()), ...(p.avoidCustom || [])];
  if (av.length) L.push(['x', `Sin ${listJoin(av)}`]);
  L.push(['clock', labelOf(TIME_OPTIONS, p.cookTime)]);
  return L;
}
export function PlanReady({ onDone }) {
  const kind = chosenKind() || 'copito';
  const p = meta().profile;
  const lines = planLines(p);
  const [n, setN] = useState(0);
  useEffect(() => {
    let k = 0;
    const t = setInterval(() => { k++; setN(k); play('pop', { pitch: 0.9 + k * 0.08 }); if (k >= lines.length) { clearInterval(t); setTimeout(() => setN(99), 650); } }, 430);
    return () => clearInterval(t);
  }, []);
  const ready = n === 99;
  useEffect(() => { if (ready) { play('chime'); play('voice', { kind, mood: 'joy', delay: 0.2 }); } }, [ready]);
  const fit = allRecipes().filter((r) => fitsProfile(r, p));
  const mine = (p.cuisines || []).length ? fit.filter((r) => p.cuisines.includes(countryOf(r))) : [];
  const show = [...mine, ...fit.filter((r) => !mine.includes(r))].filter((r) => imgOf(r)).slice(0, 3);
  const name = (p.name || '').trim();
  return html`<div class="pl-screen">
    <div class="pl-talk"><${LiveMascot} kind=${kind} size=${104} expr=${ready ? 'celebrate' : 'think'} pose=${ready ? 'cheer' : 'think'} /></div>
    <h1 class="pl-title">${ready ? `${name ? name + ', tu' : 'Tu'} plan está listo` : 'Preparando tu plan…'}</h1>
    <ul class="pl-list">${lines.map(([ic, t], k) => html`<li class=${k < n ? 'on' : ''}><span class="pl-ic"><${Icon} n=${k < n ? 'check' : ic} s=${17} w=${k < n ? 3 : 2} /></span>${t}</li>`)}</ul>
    ${ready ? html`<div class="pl-recipes">
      <p><b>${fit.length} recetas</b> encajan contigo${mine.length ? html`, <b>${mine.length}</b> de tus cocinas` : ''}.</p>
      <div class="pl-thumbs">${show.map((r) => html`<img src=${imgOf(r, 's')} alt=${r.short || r.name} width="96" height="72" />`)}</div>
    </div>` : null}
    <div class="iv-foot"><button class="btn block big" disabled=${!ready} onClick=${() => { play('select'); onDone(); }}>Continuar</button></div>
  </div>`;
}

// ------------------------------------------------------------------ plans (no charges: free today)
export function PlanChoice({ onDone, onBack }) {
  const kind = chosenKind() || 'copito';
  const [prods, setProds] = useState(null);
  const [sel, setSel] = useState('free');
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => { listProducts().then(setProds); }, []);
  const go = async () => {
    if (sel === 'free') { setMeta({ plan: 'free' }); onDone(); return; }
    setBusy(true); setMsg(null);
    const r = await purchase(sel);
    setBusy(false);
    if (r.ok) { setMeta({ plan: r.plan || sel }); play('chime'); onDone(); }
    else if (r.error !== 'cancelled') setMsg('No se ha podido completar la compra. No se ha cobrado nada.');
  };
  const restore = async () => { setBusy(true); const r = await restorePurchases(); setBusy(false); if (r.ok) { setMeta({ plan: r.plan }); onDone(); } else setMsg('No hay compras que restaurar en esta cuenta.'); };
  const later = !!onBack; // opened from Ajustes, not in the welcome
  return html`<div class=${'pay-screen' + (later ? ' later' : '')}>
    ${later ? html`<div class="pk-top"><button class="icon-btn flat" aria-label="Atrás" onClick=${onBack}><${Icon} n="back" /></button><span></span></div>` : null}
    <div class="ac-talk"><${LiveMascot} kind=${kind} size=${78} expr="happy" /><div class="ac-bubble">${later ? 'Aquí ves tu plan y lo que incluye.' : 'Último paso: elige cómo quieres usar Rinde.'}</div></div>
    <h1 class="ac-title">${later ? 'Tu plan' : 'Elige tu plan'}</h1>
    <button class=${'plan-card' + (sel === 'free' ? ' on' : '')} aria-pressed=${sel === 'free'} onClick=${() => setSel('free')}>
      <div class="plan-h"><b>Rinde Gratis</b><span class="plan-price">0 €</span></div>
      <ul>${FREE_FEATURES.map((f) => html`<li><${Icon} n="check" s=${16} w=${2.6} />${f}</li>`)}</ul>
    </button>
    ${prods && prods.length ? prods.map((x) => html`<button class=${'plan-card' + (sel === x.id ? ' on' : '')} aria-pressed=${sel === x.id} onClick=${() => setSel(x.id)}>
        <div class="plan-h"><b>${x.title}</b><span class="plan-price">${x.price}${x.period ? html`<small> / ${x.period}</small>` : ''}</span></div>${x.description ? html`<p>${x.description}</p>` : null}</button>`)
      : html`<div class="plan-card soon" aria-disabled="true"><div class="plan-h"><b>Rinde Plus</b><span class="tag">Próximamente</span></div><p>Estamos preparando un plan con funciones extra. Cuando esté disponible lo verás aquí, con su precio, antes de decidir nada.</p></div>`}
    ${msg ? html`<p class="ac-err" role="alert"><${Icon} n="alert" s=${16} />${msg}</p>` : null}
    <div class="iv-foot">
      <button class="btn block big" disabled=${busy} onClick=${go}>${sel === 'free' ? (later ? 'Seguir con Rinde Gratis' : 'Empezar gratis') : busy ? 'Procesando…' : 'Continuar con el pago'}</button>
      ${paymentsAvailable() ? html`<button class="link" onClick=${restore}>Restaurar compras</button>` : null}
      <p class="legal">${paymentsAvailable() ? 'El pago lo gestiona Apple con tu cuenta del App Store. Puedes cancelar cuando quieras desde Ajustes del iPhone.' : 'No se realiza ningún cargo. Todas las funciones de Rinde son gratuitas en esta versión.'}</p>
    </div>
  </div>`;
}
