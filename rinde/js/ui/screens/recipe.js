// Rinde — recipe detail, cooking mode, "I cooked it", add-to-menu, collections.
import { html, useState, useEffect, useRef } from '../h.js';
import { Screen, Head, Img, Em, EmTile, Icon, Tag, SecH, Sheet, Notice, Stepper, Mascot, Ring, Actions, chosenKind } from '../kit.js';
import { RecipeCard, typeEmoji } from '../cards.js';
import { push, back, openSheet, closeSheet, toast, celebrate, go, replaceTop, nav } from '../nav.js';
import { S, meta } from '../../core/store.js';
import { money, today, addDays, weekday, dateMed, cap, uid, fromISO, startOfWeek, weekDays } from '../../core/util.js';
import { getRecipe, analyze, tagsFor, imgOf, totalTime, recipeState, similar, collections, mainCollections, recipesWith, search, isVeggie, byCountry } from '../../domain/kitchen.js';
import { DIFF_LABEL, TYPE_LABEL, MEAL_LABEL } from '../../data/recipes.js';
import { countryOf, CUISINE, flagSrc } from '../../data/cuisines.js';
import { ING } from '../../data/catalog.js';
import { qtyLabel } from '../../domain/units.js';
import { addRecipeMissing } from '../../domain/list.js';
import { companionReacts } from '../../mascot/react.js';
import { pantryRows } from '../../domain/pantry.js';
import { SLOT_LABEL, MAIN_SLOTS, entries } from '../../domain/planner.js';
import { toggleFav, markSeen, cooked, planRecipe } from '../../actions.js';
import { say, mascotOn } from '../../mascot/voice.js';
import { shareText } from '../../core/platform.js';
import { Rama } from '../botanica.js';
import { listReady } from '../../actions.js';

const STATUS_ICON = { have: 'check', alt: 'swap', missing: 'plus', staple: 'check', optional: 'minus' };

export function PlanRecipeSheet({ id, servings }) {
  const r = getRecipe(id);
  // the three main meals, the ones this recipe suits first; snack when it works as a merienda
  const slots = [...MAIN_SLOTS.filter((s) => r.meals.includes(s)), ...MAIN_SLOTS.filter((s) => !r.meals.includes(s)), ...(r.meals.includes('merienda') ? ['snack'] : [])];
  const [slot, setSlot] = useState(slots[0] || 'comida');
  const days = Array.from({ length: 10 }, (_, i) => addDays(today(), i));
  const [day, setDay] = useState(today());
  const add = () => { planRecipe(day, slot, id, servings); closeSheet(); toast(`Añadida a ${SLOT_LABEL[slot].toLowerCase()} del ${weekday(day)} ${fromISO(day).getDate()}`, { action: 'Ver menú', onAction: () => go('menu'), ok: true }); };
  return html`<${Sheet} title="Añadir al menú" foot=${html`<button class="btn" onClick=${add}>Añadir</button>`}>
    <p class="muted" style="font-size:14px;margin-bottom:10px">${r.short || r.name}</p>
    <div class="chips wrap" style="padding:0">${days.map((d, i) => html`<button class=${'chip' + (d === day ? ' on' : '')} onClick=${() => setDay(d)}>${i === 0 ? 'Hoy' : i === 1 ? 'Mañana' : cap(weekday(d, 'short')) + ' ' + fromISO(d).getDate()}</button>`)}</div>
    <p style="font-weight:650;margin:16px 0 8px">Comida del día</p>
    <div class="chips wrap" style="padding:0">${(slots.length ? slots : ['comida', 'cena']).map((s) => html`<button class=${'chip' + (s === slot ? ' on' : '')} onClick=${() => setSlot(s)}>${SLOT_LABEL[s]}${entries(day, s).length ? ` (${entries(day, s).length})` : ''}</button>`)}</div>
  </${Sheet}>`;
}

function CookedSheet({ id, servings, planned }) {
  const a = analyze(id, servings);
  const used = new Set(a.ings.filter((i) => i.status === 'have' || i.status === 'alt').map((i) => i.via || i.key));
  const cands = pantryRows().filter((p) => p.key && used.has(p.key) && p.state !== 'out' && (p.perishable || p.key === 'huevo'));
  const [fin, setFin] = useState(new Set());
  const done = () => {
    const res = cooked(id, { servings, finished: [...fin], planned });
    closeSheet();
    const msg = say('cooked');
    setTimeout(() => celebrate({ title: res.first ? '¡Receta nueva!' : '¡Buen provecho!', text: msg.text + (res.soonUsed ? ` Has aprovechado ${res.soonUsed} ${res.soonUsed === 1 ? 'ingrediente que estaba a punto de pasarse' : 'ingredientes que estaban a punto de pasarse'}.` : ''), pts: res.pts + res.soonUsed * 5, expr: msg.expr }), 260);
  };
  return html`<${Sheet} title="¡La has cocinado!" foot=${html`<button class="btn block" onClick=${done}>Listo</button>`}>
    ${cands.length ? html`<p class="muted" style="font-size:14px;margin-bottom:10px">¿Se ha terminado algo? Lo quito de tu despensa para que las ideas sigan siendo realistas.</p>
      <div class="group">${cands.map((p) => html`<button class="li" onClick=${() => { const n = new Set(fin); n.has(p.id) ? n.delete(p.id) : n.add(p.id); setFin(n); }}>
        <${EmTile} n=${ING[p.key] ? ING[p.key].emoji : 'verdura'} s=${24} /><div class="li-main"><div class="li-title">${p.name}</div><div class="li-sub">${fin.has(p.id) ? 'Se ha terminado' : 'Aún queda'}</div></div>
        <span class=${'check' + (fin.has(p.id) ? ' on' : '')}><${Icon} n="check" s=${17} w=${3} /></span></button>`)}</div>`
      : html`<p class="muted">Lo apunto en tu historial de recetas.</p>`}
  </${Sheet}>`;
}

function Timer({ minutes, dark }) {
  const [left, setLeft] = useState(null);
  const [run, setRun] = useState(false);
  const total = minutes * 60;
  useEffect(() => {
    if (!run) return;
    const t = setInterval(() => setLeft((l) => {
      const n = (l ?? total) - 1;
      if (n <= 0) { clearInterval(t); setRun(false); beep(); notifyDone(minutes); return 0; }
      return n;
    }), 1000);
    return () => clearInterval(t);
  }, [run]);
  const l = left ?? total;
  const mm = String(Math.floor(l / 60)).padStart(2, '0'), ss = String(l % 60).padStart(2, '0');
  const doneT = left === 0;
  return html`<button class=${'timer' + (doneT ? ' ring-done' : '')} style=${dark ? '' : 'background:var(--sage-wash);color:var(--sage-ink)'} onClick=${() => { if (doneT) { setLeft(null); return; } if (!run && 'Notification' in window && Notification.permission === 'default') { try { Notification.requestPermission(); } catch (_) {} } setRun(!run); }}>
    <${Ring} pct=${1 - l / total} size=${34} stroke=${4}><${Icon} n=${run ? 'pause' : 'play'} s=${13} w=${2.4} /></${Ring}>
    ${doneT ? '¡Listo!' : `${mm}:${ss}`}</button>`;
}
function beep() {
  try { const ctx = new (window.AudioContext || window.webkitAudioContext)(); [0, 0.35, 0.7].forEach((t) => { const o = ctx.createOscillator(); const g = ctx.createGain(); o.frequency.value = 880; o.connect(g); g.connect(ctx.destination); g.gain.setValueAtTime(0.0001, ctx.currentTime + t); g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.3); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.32); }); } catch (_) {}
  try { navigator.vibrate && navigator.vibrate([200, 120, 200]); } catch (_) {}
}
function notifyDone(m) { try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification('Rinde', { body: `Temporizador de ${m} min terminado` }); } catch (_) {} }

export function RecipeScreen({ id, servings: s0, planned, expand }) {
  const r = getRecipe(id);
  const [servings, setServings] = useState(s0 || (r ? Math.max(meta().profile.people || 2, 1) : 2));
  const [ticked, setTicked] = useState(new Set());
  const [showCost, setShowCost] = useState(false);
  useEffect(() => {
    if (!r) return;
    markSeen(id);
    // now and then (not every recipe) the companion says something about it
    const t = setTimeout(() => companionReacts('recipe', { name: r.short || r.name }), 1600);
    return () => clearTimeout(t);
  }, [id]);
  if (!r) return html`<${Screen} title="Receta"><p class="pad muted">Esta receta no está disponible.</p></${Screen}>`;
  const a = analyze(r, servings);
  const st = recipeState(id);
  const tags = tagsFor(r, a);
  const sims = similar(r, 6);
  const country = countryOf(r);
  const share = async () => {
    const txt = `${r.name}\n\nIngredientes (${servings} raciones):\n${a.ings.filter((i) => !i.opt).map((i) => `• ${i.name}${i.qty != null ? ' — ' + qtyLabel(i.qty, i.unit) : ''}`).join('\n')}\n\nPasos:\n${r.steps.map(([t], i) => `${i + 1}. ${t}`).join('\n')}`;
    try { if (await shareText({ title: r.name, text: txt })) return; } catch (_) { /* web ways below */ }
    try { if (navigator.share) { await navigator.share({ title: r.name, text: txt }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(txt); toast('Receta copiada para compartir'); } catch (_) { toast('No se ha podido compartir desde aquí'); }
  };
  return html`<div style="display:flex;flex-direction:column;height:100%">
    <div class="scroll with-bar" style="flex:1">
      <div class="r-hero"><${Img} src=${imgOf(r, 'l')} eager alt=${r.name} fallback=${typeEmoji(r)} style=${expand ? 'view-transition-name:hero' : undefined} />
        <div class="btns"><button class="icon-btn" aria-label="Volver" onClick=${back}><${Icon} n="back" /></button><span style="flex:1"></span>
          <button class="icon-btn" aria-label="Compartir" onClick=${share}><${Icon} n="share" /></button>
          <button class="icon-btn" aria-label=${st.fav ? 'Quitar de favoritas' : 'Guardar'} onClick=${() => { const f = toggleFav(id); toast(f ? 'Guardada en favoritas' : 'Quitada de favoritas', { ok: f }); }}><${Icon} n=${st.fav ? 'heartFill' : 'heart'} className=${st.fav ? 'up' : ''} /></button></div>
      </div>
      <div class="r-body">
        <${Rama} kind="tomates" mirror className="r-deco" />
        <div class="pad">
          <div class="tags r-tags">${tags.slice(0, 2).map(([k, l]) => html`<${Tag} kind=${k === 'aprovecha' ? 'terra' : k === 'economica' ? 'sand' : 'tea'}>${l}</${Tag}>`)}${r.mine ? html`<${Tag}>De tu recetario</${Tag}>` : null}${r.user ? html`<${Tag} kind="sand">Idea de Claude</${Tag}>` : null}</div>
          <h1 class="r-title">${r.name}</h1>
          ${country && country !== 'es' ? html`<button class="r-country press" onClick=${() => push('collection', { id: 'pais:' + country })}><img src=${flagSrc(country)} alt="" />Cocina ${CUISINE[country].adj}<${Icon} n="right" s=${15} w=${2.4} /></button>` : null}
          ${r.desc ? html`<p class="r-desc">${r.desc}</p>` : null}
          <div class="facts mt-m">
            <div class="fact"><b>${totalTime(r)} min</b><small>${r.time ? `${r.time[0]} prep. + ${r.time[1]} fuego` : 'en total'}</small></div>
            <div class="fact"><b>${DIFF_LABEL[r.diff] || 'Fácil'}</b><small>${TYPE_LABEL[r.type] || 'Receta'}</small></div>
            <button class="fact" onClick=${() => setShowCost(!showCost)}><b>${money(a.perServing)}</b><small>por ración ≈</small></button>
          </div>
          ${showCost ? html`<div class="mt-s"><${Notice} icon="euro">Unos ${money(a.cost)} en total para ${servings} raciones. ${a.costKnown} de ${a.costItems} ingredientes con el precio de tus tickets; el resto con precios orientativos.</${Notice}></div>` : null}
          <section class="card mt-s avail" aria-label="Ingredientes en casa">
            <div class="avail-row"><${Ring} pct=${a.ratio} size=${56}>${a.have}/${a.needed}</${Ring}>
              <div style="flex:1;min-width:0"><h2>${a.canCook ? 'Tienes todo lo necesario' : a.ratio >= 0.75 ? 'Tienes casi todo' : `Te ${a.missing.length === 1 ? 'falta' : 'faltan'} ${a.missing.length}`}</h2>
                <p>${a.canCook ? (a.usesSoon.length ? `Y aprovechas ${a.usesSoon.join(', ').toLowerCase()}.` : 'Según tu despensa y los básicos que siempre tienes.') : html`Te falta: <strong>${a.missing.map((i) => i.name.toLowerCase()).join(', ')}</strong>`}</p></div></div>
            ${!a.canCook ? html`<button class="btn soft block avail-btn" onClick=${() => { const res = addRecipeMissing(id, servings); listReady(); toast(`${res.added + res.merged} en tu lista de la compra`, { action: 'Ver lista', onAction: () => go('compra', 'lista') }); }}><${Icon} n="plus" s=${18} w=${2.4} />Añadir lo que falta</button>` : null}
          </section>
        </div>
        <div class="sec-h mt-l" style="align-items:center"><h2>Ingredientes</h2><${Stepper} value=${servings} min=${1} max=${12} onChange=${setServings} label=${(v) => `${v} ${v === 1 ? 'ración' : 'raciones'}`} /></div>
        <div class="pad"><div class="card tight" style="padding:4px 12px">${a.ings.map((i) => html`<button class=${'ing' + (ticked.has(i.key) ? ' ticked' : '')} onClick=${() => { const n = new Set(ticked); n.has(i.key) ? n.delete(i.key) : n.add(i.key); setTicked(n); }}>
          <${Em} n=${ING[i.via || i.key] ? ING[i.via || i.key].emoji : 'plato'} s=${32} />
          <div class="li-main"><div class="li-title" style="font-size:15px">${i.name}${i.opt ? html` <span class="faint" style="font-weight:500">(opcional)</span>` : null}</div>
            <div class="li-sub">${i.status === 'alt' ? `Usas ${ING[i.via].name.toLowerCase()}` : i.status === 'staple' ? 'Básico de despensa' : i.status === 'missing' ? 'No lo tienes' : i.status === 'have' ? (i.soon ? 'Lo tienes · úsalo pronto' : 'Lo tienes') : 'Si lo tienes'}${i.note ? ` · ${i.note}` : ''}</div></div>
          <span class="q">${qtyLabel(i.qty, i.unit)}</span>
          <span class=${'ing-status ' + i.status}><${Icon} n=${STATUS_ICON[i.status]} s=${13} w=${2.6} /></span></button>`)}</div></div>
        <div class="sec-h mt-l"><h2>Preparación</h2></div>
        <div class="pad">${r.steps.map(([t, m], i) => html`<div class="step"><span class="n">${i + 1}</span><div style="flex:1;display:flex;flex-direction:column;gap:10px"><p>${t}</p>${m ? html`<${Timer} minutes=${m} />` : null}</div></div>`)}</div>
        ${r.tip ? html`<div class="pad mt-m"><aside class=${'tipbox' + (mascotOn() && chosenKind() ? ' with-pal' : '')} aria-label="Truco">${mascotOn() && chosenKind() ? html`<${Mascot} kind=${chosenKind()} expr="wink" prop="cuchara" still className="pal" />` : html`<${Em} n="bombilla" s=${40} />`}<div><span class="tip-label">Truco para que rinda</span><p>${r.tip}</p></div></aside></div>` : null}
        ${(r.swaps && r.swaps.length) || (r.tools && r.tools.length) ? html`<details class="more pad mt-m"><summary>${r.swaps && r.swaps.length ? 'Utensilios y alternativas' : 'Utensilios'}</summary><div class="stack" style="gap:8px;padding-top:8px">
          ${r.tools && r.tools.length ? html`<p class="muted" style="font-size:14px"><b style="color:var(--ink)">Utensilios:</b> ${r.tools.join(', ').toLowerCase()}.</p>` : null}
          ${(r.swaps || []).map((s) => html`<p class="muted" style="font-size:14px"><b style="color:var(--ink)">Alternativa:</b> ${s}</p>`)}</div></details>` : null}
        ${st.cooked ? html`<p class="pad faint mt-m" style="font-size:13px">La has cocinado ${st.cooked} ${st.cooked === 1 ? 'vez' : 'veces'}${st.lastCooked ? `, la última el ${dateMed(st.lastCooked)}` : ''}.</p>` : null}
        ${sims.length ? html`<div class="mt-l"><${SecH} title="Parecidas" /><div class="hscroll">${sims.map((x) => html`<${RecipeCard} r=${x} />`)}</div></div>` : null}
        <p class="foot-note">Sin información nutricional: preferimos no mostrar datos que no sean fiables.</p>
      </div>
    </div>
    <div class="bar">
      <button class="btn vert" onClick=${() => openSheet(PlanRecipeSheet, { id, servings })}><${Icon} n="calendar" s=${22} />Menú</button>
      <button class=${'btn vert' + (st.cooked ? ' on' : '')} onClick=${() => openSheet(CookedSheet, { id, servings, planned })}><${Icon} n="check" s=${22} w=${2.2} />Hecha</button>
      <button class="btn" onClick=${() => push('cook', { id, servings, planned })}><${Icon} n="pot" />Cocinar</button>
    </div>
  </div>`;
}

export function CookScreen({ id, servings, planned }) {
  const r = getRecipe(id);
  const [i, setI] = useState(-1);
  const [showIngs, setShowIngs] = useState(false);
  const wake = useRef(null);
  useEffect(() => {
    (async () => { try { if (navigator.wakeLock) wake.current = await navigator.wakeLock.request('screen'); } catch (_) {} })();
    return () => { try { wake.current && wake.current.release(); } catch (_) {} };
  }, []);
  if (!r) return null;
  const a = analyze(r, servings);
  const n = r.steps.length;
  const step = i >= 0 ? r.steps[i] : null;
  return html`<div class="cook" style="display:flex;flex-direction:column;height:100%">
    <div class="screen-head"><button class="icon-btn" aria-label="Cerrar" onClick=${back}><${Icon} n="x" /></button><h1>${r.short || r.name}</h1><button class="icon-btn" aria-label="Ingredientes" onClick=${() => setShowIngs(!showIngs)}><${Icon} n="list" /></button></div>
    ${showIngs || i < 0 ? html`<div class="scroll no-tabbar" style="flex:1;padding:8px 22px 0">
      <p class="cook-step" style="padding:0"><span class="k">${servings} raciones · ten a mano</span></p>
      ${a.ings.filter((x) => x.status !== 'optional' || x.opt).map((x) => html`<div class="row-flex" style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,.1);font-size:17px"><${Em} n=${ING[x.via || x.key] ? ING[x.via || x.key].emoji : 'plato'} s=${30} /><span style="flex:1">${x.status === 'alt' ? ING[x.via].name : x.name}${x.opt ? ' (opcional)' : ''}</span><b>${qtyLabel(x.qty, x.unit)}</b></div>`)}
    </div>` : html`<div class="cook-step">
      <span class="k">Paso ${i + 1} de ${n}</span>
      <p>${step[0]}</p>
      ${step[1] ? html`<${Timer} key=${i} minutes=${step[1]} dark />` : null}
    </div>`}
    <div class="cook-dots">${r.steps.map((_, k) => html`<i class=${k === i ? 'on' : ''}></i>`)}</div>
    <div class="cook-bar">
      ${i >= 0 ? html`<button class="btn ghost" onClick=${() => { setShowIngs(false); setI(i - 1); }}>Anterior</button>` : null}
      ${i < n - 1 ? html`<button class="btn" style="background:var(--sand);color:#2D2412" onClick=${() => { setShowIngs(false); setI(i + 1); }}>${i < 0 ? 'Empezar' : 'Siguiente'}</button>`
        : html`<button class="btn" style="background:var(--sand);color:#2D2412" onClick=${() => { back(); setTimeout(() => openSheet(CookedSheet, { id, servings, planned }), 320); }}>Terminar</button>`}
    </div>
  </div>`;
}

export function CollectionScreen({ id, q }) {
  let title = '', sub = '', list = [];
  if (id && id.startsWith('ing:')) {
    const k = id.slice(4);
    title = `Con ${ING[k] ? ING[k].name.toLowerCase() : k}`; sub = 'Recetas que lo usan';
    list = recipesWith(k, 40);
  } else if (id === 'favoritas') { title = 'Tus favoritas'; list = search('', { fav: true }); sub = 'Guardadas con el corazón'; }
  else if (id && id.startsWith('pais:')) {
    const c = CUISINE[id.slice(5)];
    if (c) { title = `Cocina ${c.adj}`; sub = c.name; list = byCountry(c.code); }
  }
  else {
    const c = mainCollections().find((x) => x.id === id) || collections().find((x) => x.id === id);
    if (c) { title = c.title; sub = c.sub; list = c.list; }
  }
  return html`<${Screen} title=${title}>
    ${sub && list.length ? html`<p class="muted pad" style="margin:-4px 0 14px">${sub} · ${list.length} ${list.length === 1 ? 'receta' : 'recetas'}</p>` : null}
    ${list.length ? html`<div class="rgrid">${list.map((r) => html`<${RecipeCard} r=${r} />`)}</div>`
      : id === 'sin-compras' ? html`<div class="empty"><${Mascot} expr="think" /><h3>Aún no sé qué hay en tu despensa</h3><p>Registra una compra o revisa tu despensa y aquí verás lo que puedes cocinar sin comprar nada.</p>
          <div class="btn-row" style="width:100%"><button class="btn" onClick=${() => push('ticket')}><${Icon} n="camera" />Escanear ticket</button><button class="btn ghost" onClick=${() => go('compra', 'despensa')}>Ver despensa</button></div></div>`
      : id === 'favoritas' ? html`<div class="empty"><${Em} n="corazon" s=${72} /><h3>Aún no tienes favoritas</h3><p>Toca el corazón de una receta para guardarla aquí.</p></div>`
      : html`<p class="pad muted">No hay recetas aquí todavía.</p>`}
  </${Screen}>`;
}
