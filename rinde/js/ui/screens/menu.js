// Rinde — MENÚ: flexible weekly / monthly planning.
import { html, useState, useEffect, useMemo } from '../h.js';
import { Page, Em, EmTile, Icon, Tag, SecH, Sheet, Actions, Empty, Seg, Notice, Img, Confirm, Mascot } from '../kit.js';
import { RecipeRow, RecipeCard, typeEmoji } from '../cards.js';
import { push, go, openSheet, closeSheet, toast, nav, setSub, celebrate } from '../nav.js';
import { S, meta, setProfile } from '../../core/store.js';
import { money, today, addDays, startOfWeek, weekDays, weekday, fromISO, cap, dateMed, monthLabel, ym, daysInMonth, shiftMonth, thisMonth, rng } from '../../core/util.js';
import { SLOTS, MAIN_SLOTS, SLOT_LABEL, SLOT_EMOJI, mealOfSlot, day, entries, removeEntry, moveEntry, setFree, clearDay, copyDay, weekSummary, missingFor, autoPlan, applyPlan, copyWeek, plannedBetween } from '../../domain/planner.js';
import { put } from '../../core/store.js';
import { getRecipe, analyze, recommended, search, imgOf, totalTime } from '../../domain/kitchen.js';
import { addMenuMissing, inList } from '../../domain/list.js';
import { planRecipe, setMealDone, listReady } from '../../actions.js';
import { say } from '../../mascot/voice.js';
import { MEAL_LABEL } from '../../data/recipes.js';

const short = (d) => cap(weekday(d, 'short')).replace('.', '');

function PickRecipeSheet({ date, slot, replace }) {
  const [q, setQ] = useState('');
  const sugg = useMemo(() => (q.trim() ? search(q, {}).slice(0, 20) : recommended({ meal: mealOfSlot(slot), limit: 14 })), [q, slot]);
  const pick = (r) => {
    if (replace) removeEntry(date, slot, replace);
    planRecipe(date, slot, r.id);
    closeSheet();
    toast(`${r.short || r.name} · ${SLOT_LABEL[slot].toLowerCase()} del ${weekday(date)}`);
  };
  return html`<${Sheet} title=${`${SLOT_LABEL[slot]} · ${cap(weekday(date))} ${fromISO(date).getDate()}`}>
    <div class="search" style="margin:0 0 12px"><${Icon} n="search" s=${20} /><input class="input" id="pick-q" type="search" placeholder="Buscar receta o ingrediente" value=${q} onInput=${(e) => setQ(e.currentTarget.value)} /></div>
    ${!q.trim() ? html`<p class="faint" style="font-size:13px;margin-bottom:8px">Sugeridas para ${SLOT_LABEL[slot].toLowerCase()}, con lo que tienes primero</p>` : null}
    <div class="stack" style="gap:8px">${sugg.map((r) => html`<${RecipeRow} r=${r} onOpen=${() => pick(r)} right=${html`<span class="icon-btn flat"><${Icon} n="plus" /></span>`} />`)}</div>
    ${!sugg.length ? html`<p class="muted">Sin resultados.</p>` : null}
    <div class="mt-m"><button class="btn ghost block" onClick=${() => { closeSheet(); openSheet(FreeTextSheet, { date, slot }); }}>Escribir otra cosa (sin receta)</button></div>
  </${Sheet}>`;
}
function FreeTextSheet({ date, slot }) {
  const [t, setT] = useState('');
  return html`<${Sheet} title="Comida sin receta" foot=${html`<button class="btn" disabled=${!t.trim()} onClick=${() => { import('../../domain/planner.js').then((m) => m.addEntry(date, slot, { text: t.trim() })); closeSheet(); }}>Añadir</button>`}>
    <label class="field"><span>¿Qué vais a comer?</span><input class="input" id="free-text" value=${t} placeholder="Sobras del domingo, comida fuera…" onInput=${(e) => setT(e.currentTarget.value)} /></label>
  </${Sheet}>`;
}
function MoveSheet({ date, slot, entry }) {
  const days = weekDays(startOfWeek(date)).concat(weekDays(addDays(startOfWeek(date), 7)));
  const [d, setD] = useState(date);
  const [s, setS] = useState(slot);
  return html`<${Sheet} title="Mover a…" foot=${html`<button class="btn" onClick=${() => { moveEntry(date, slot, entry.id, d, s); closeSheet(); toast('Comida movida'); }}>Mover</button>`}>
    <div class="chips wrap" style="padding:0">${days.filter((x) => x >= today()).map((x) => html`<button class=${'chip' + (x === d ? ' on' : '')} onClick=${() => setD(x)}>${short(x)} ${fromISO(x).getDate()}</button>`)}</div>
    <div class="chips wrap" style="padding:14px 0 0">${[...MAIN_SLOTS, 'snack'].map((x) => html`<button class=${'chip' + (x === s ? ' on' : '')} onClick=${() => setS(x)}>${SLOT_LABEL[x]}</button>`)}</div>
  </${Sheet}>`;
}
function EntrySheet({ date, slot, entry }) {
  const r = entry.recipeId && getRecipe(entry.recipeId);
  return html`<${Sheet} title=${r ? r.short || r.name : entry.text}><${Actions} items=${[
    r && { icon: 'chef', label: 'Ver receta', run: () => push('recipe', { id: r.id, servings: entry.servings, planned: { date, slot, id: entry.id } }) },
    { icon: 'check', label: entry.done ? 'Marcar como pendiente' : 'Marcar como hecha', run: () => setMealDone(date, slot, entry, !entry.done) },
    { icon: 'swap', label: 'Cambiar por otra receta', run: () => openSheet(PickRecipeSheet, { date, slot, replace: entry.id }) },
    { icon: 'move', label: 'Mover a otro día', run: () => openSheet(MoveSheet, { date, slot, entry }) },
    r && { icon: 'copy', label: 'Repetir mañana', run: () => { planRecipe(addDays(date, 1), slot, r.id, entry.servings); toast('Repetida mañana'); } },
    { icon: 'trash', label: 'Quitar del menú', danger: true, run: () => removeEntry(date, slot, entry.id) },
  ]} /></${Sheet}>`;
}
function AutoPlanSheet({ start }) {
  const [seed, setSeed] = useState(Date.now() % 100000);
  const [slots, setSlots] = useState(['comida', 'cena']);
  const props = useMemo(() => autoPlan(start, { slots, seed }), [seed, slots.join()]);
  const byDay = useMemo(() => { const m = new Map(); props.forEach((p) => { if (!m.has(p.date)) m.set(p.date, []); m.get(p.date).push(p); }); return [...m.entries()]; }, [props]);
  const apply = () => {
    applyPlan(props);
    props.forEach((p) => { /* planning credit, capped by game rules */ });
    import('../../domain/game.js').then((g) => props.slice(0, 7).forEach((p) => g.logEvent('plan', { ref: p.recipeId, info: { perServing: analyze(p.recipeId).perServing } })));
    closeSheet();
    const msg = say('plan');
    celebrate({ title: 'Semana organizada', text: msg.text, expr: msg.expr, primary: { label: 'Ver lo que falta', run: () => go('compra', 'lista') }, secondary: { label: 'Cerrar', run: () => {} } });
  };
  return html`<${Sheet} title="Te propongo esta semana" foot=${html`<button class="btn ghost" onClick=${() => setSeed(seed + 1)}><${Icon} n="shuffle" s=${18} />Otra propuesta</button><button class="btn" disabled=${!props.length} onClick=${apply}>Usar este menú</button>`}>
    <p class="muted" style="font-size:14px;margin-bottom:10px">Primero lo que ya tienes y lo más fresco, sin repetir y con cenas rápidas entre semana. Solo relleno los huecos libres.</p>
    <div class="chips wrap" style="padding:0 0 12px">${[['comida', 'Comidas'], ['cena', 'Cenas'], ['desayuno', 'Desayunos']].map(([s, l]) => html`<button class=${'chip' + (slots.includes(s) ? ' on' : '')} onClick=${() => setSlots(slots.includes(s) ? slots.filter((x) => x !== s) : [...slots, s])}>${l}</button>`)}</div>
    ${byDay.length ? byDay.map(([d, list]) => html`<div style="margin-bottom:12px"><p style="font-weight:700;margin-bottom:6px">${cap(weekday(d))} ${fromISO(d).getDate()}</p>
      <div class="stack" style="gap:6px">${list.map((p) => { const r = getRecipe(p.recipeId); return html`<${RecipeRow} r=${r} onOpen=${() => push('recipe', { id: r.id })} sub=${html`<span>${SLOT_LABEL[p.slot]}</span><span>${totalTime(r)} min</span>`} />`; })}</div></div>`)
      : html`<p class="muted">No quedan huecos libres esta semana.</p>`}
  </${Sheet}>`;
}

function DayStrip({ start, sel, onSel }) {
  const t = today();
  return html`<div class="days">${weekDays(start).map((d) => {
    const dd = day(d);
    const list = Object.values(dd.meals || {}).flat();
    return html`<button class=${'day' + (d === sel ? ' on' : '') + (d === t ? ' today' : '') + (d < t ? ' past' : '')} onClick=${() => onSel(d)} aria-label=${`${weekday(d)} ${fromISO(d).getDate()}`}>
      <span class="wd">${short(d).slice(0, 3)}</span><span class="dn">${fromISO(d).getDate()}</span>
      <span class="dots">${dd.free ? html`<i class="free"></i>` : list.slice(0, 3).map((e) => html`<i class=${e.done ? 'done' : ''}></i>`)}</span></button>`;
  })}</div>`;
}

const MEAL_TINT = { desayuno: 'lemon', comida: 'tea', cena: 'night' };
function DayView({ date }) {
  const dd = day(date);
  const show = SLOTS.filter((s) => MAIN_SLOTS.includes(s) || entries(date, s).length);
  const hasAny = Object.values(dd.meals || {}).some((l) => l && l.length);
  const more = () => openSheet(() => html`<${Sheet} title=${`${cap(weekday(date))} ${fromISO(date).getDate()}`}><${Actions} items=${[
    { em: 'casa', label: dd.free ? 'Ya no es día libre' : 'Día libre', sub: 'Comes fuera, sobras… sin planificar', run: () => setFree(date, !dd.free) },
    { icon: 'copy', label: 'Copiar este día a mañana', sub: hasAny || dd.free ? null : 'Este día todavía está vacío', run: () => { const n = copyDay(date, addDays(date, 1)); toast(n ? 'Copiado a mañana' : 'No hay nada que copiar'); } },
    { em: 'manzana', label: 'Añadir snack', sub: 'Media mañana o merienda', run: () => openSheet(PickRecipeSheet, { date, slot: 'snack' }) },
    hasAny && { icon: 'trash', label: 'Vaciar el día', danger: true, run: () => { const snap = { ...dd }; clearDay(date); toast('Día vaciado', { action: 'Deshacer', onAction: () => put('plan', snap) }); } },
  ].filter(Boolean)} /></${Sheet}>`);
  return html`<div>
    <div class="sec-h" style="margin-top:18px;align-items:center"><h2>${cap(weekday(date))} ${fromISO(date).getDate()}${date === today() ? html` <span class="tag sage" style="vertical-align:middle">Hoy</span>` : null}</h2><button class="icon-btn" aria-label="Opciones del día" onClick=${more}><${Icon} n="more" /></button></div>
    ${dd.free ? html`<div class="pad"><div class="card tint-sand row-flex"><${Em} n="casa" s=${36} /><div style="flex:1"><b>Día libre</b><p class="muted" style="font-size:14px">Sin planificar: comida fuera, sobras o lo que surja.</p></div><button class="btn tiny ghost" onClick=${() => setFree(date, false)}>Quitar</button></div></div>` : null}
    <div class="meals">${show.map((slot) => {
      const list = entries(date, slot);
      const main = MAIN_SLOTS.includes(slot);
      return html`<div class=${'meal' + (list.length ? '' : ' is-empty') + (main ? '' : ' extra')}>
        <div class="meal-h"><span class=${'meal-ic ' + (MEAL_TINT[slot] || 'lemon')}><${Em} n=${SLOT_EMOJI[slot]} s=${24} /></span><h3>${SLOT_LABEL[slot]}</h3>
          ${list.length ? html`<button class="icon-btn flat" aria-label=${'Añadir a ' + SLOT_LABEL[slot]} onClick=${() => openSheet(PickRecipeSheet, { date, slot })}><${Icon} n="plus" /></button>` : null}</div>
        ${list.length ? html`<div class="meal-list">${list.map((e) => {
          const r = e.recipeId && getRecipe(e.recipeId);
          if (!r) return html`<button class="rrow" onClick=${() => openSheet(EntrySheet, { date, slot, entry: e })}><${EmTile} n="plato" /><div style="flex:1"><h4>${e.text}</h4><div class="meta">Sin receta</div></div></button>`;
          return html`<${RecipeRow} r=${r} done=${e.done} servings=${e.servings} onOpen=${() => openSheet(EntrySheet, { date, slot, entry: e })}
            right=${html`<span class=${'check' + (e.done ? ' on' : '')} role="checkbox" aria-checked=${e.done} aria-label="Hecho" onClick=${(ev) => { ev.stopPropagation(); setMealDone(date, slot, e, !e.done); }}><${Icon} n="check" s=${17} w=${3} /></span>`} />`;
        })}</div>` : !dd.free ? html`<button class="add-slot" onClick=${() => openSheet(PickRecipeSheet, { date, slot })}><${Icon} n="plus" />Añadir ${SLOT_LABEL[slot].toLowerCase()}</button>` : null}
      </div>`;
    })}</div>
  </div>`;
}

function MonthView({ onPickDay }) {
  const [m, setM] = useState(ym(today()));
  const first = `${m}-01`;
  const offset = (fromISO(first).getDay() + 6) % 7;
  const n = daysInMonth(m);
  const cells = Array.from({ length: offset + n }, (_, i) => (i < offset ? null : `${m}-${String(i - offset + 1).padStart(2, '0')}`));
  const t = today();
  const count = plannedBetween(first, `${m}-${n}`).length;
  return html`<div>
    <div class="month-nav" style="margin-bottom:12px"><button class="icon-btn" aria-label="Mes anterior" onClick=${() => setM(shiftMonth(m, -1))}><${Icon} n="back" /></button><div class="label">${monthLabel(m)}</div><button class="icon-btn" aria-label="Mes siguiente" onClick=${() => setM(shiftMonth(m, 1))}><${Icon} n="right" /></button></div>
    <div class="cal">${['L', 'M', 'X', 'J', 'V', 'S', 'D'].map((d) => html`<span class="wd">${d}</span>`)}
      ${cells.map((d) => {
        if (!d) return html`<button class="out" tabindex="-1"></button>`;
        const list = Object.values(day(d).meals || {}).flat().filter((e) => e.recipeId);
        const r0 = list.length && getRecipe(list[0].recipeId);
        const img = r0 && imgOf(r0);
        return html`<button class=${(d === t ? 'today ' : '') + (img ? 'has-img' : '')} style=${img ? `--cal-img:url(${img})` : ''} onClick=${() => onPickDay(d)} aria-label=${dateMed(d) + (list.length ? `, ${list.length} comidas` : '')}>
          <span class="n">${fromISO(d).getDate()}</span><span class="thumbs">${day(d).free ? html`<i style="background:var(--sand)"></i>` : list.slice(0, 3).map(() => html`<i style=${img ? 'background:#fff' : ''}></i>`)}</span></button>`;
      })}</div>
    <p class="muted pad mt-m" style="font-size:13.5px">${count ? `${count} comidas planificadas en ${monthLabel(m).toLowerCase()}.` : 'Nada planificado este mes.'} Toca un día para verlo.</p>
  </div>`;
}

export function MenuTab() {
  const [view, setView] = useState('semana');
  const [start, setStart] = useState(startOfWeek(today()));
  const [sel, setSel] = useState(today());
  const sub = nav.sub.menu;
  useEffect(() => { if (sub && sub.autoplan) { setSub('menu', null); openSheet(AutoPlanSheet, { start: startOfWeek(today()) }); } }, [sub]);
  const ws = weekSummary(start);
  const missing = missingFor(start < today() ? today() : start, addDays(start, 6)).filter((m) => !inList(m.key));
  const isThis = start === startOfWeek(today());
  const pickDay = (d) => { setStart(startOfWeek(d)); setSel(d); setView('semana'); };
  const free = ws.days.filter((d) => d >= today() && !day(d).free).length * 2 - plannedBetween(today() > start ? today() : start, addDays(start, 6)).filter((e) => e.slot === 'comida' || e.slot === 'cena').length;
  return html`<${Page} id="tab-menu" title="Menú" right=${html`<button class="icon-btn" aria-label="Proponer menú" onClick=${() => openSheet(AutoPlanSheet, { start })}><${Icon} n="sparkle" /></button>`}>
    <div style="margin:6px 0 14px"><${Seg} options=${[['semana', 'Semana'], ['mes', 'Mes']]} value=${view} onChange=${setView} /></div>
    ${view === 'mes' ? html`<${MonthView} onPickDay=${pickDay} />` : html`<div>
      <div class="week-nav"><button class="icon-btn" aria-label="Semana anterior" onClick=${() => { setStart(addDays(start, -7)); setSel(addDays(start, -7)); }}><${Icon} n="back" /></button>
        <div class="label">${isThis ? 'Esta semana' : `${fromISO(start).getDate()} ${fromISO(start).toLocaleDateString('es-ES', { month: 'short' })} – ${fromISO(addDays(start, 6)).getDate()} ${fromISO(addDays(start, 6)).toLocaleDateString('es-ES', { month: 'short' })}`}</div>
        <button class="icon-btn" aria-label="Semana siguiente" onClick=${() => { setStart(addDays(start, 7)); setSel(addDays(start, 7)); }}><${Icon} n="right" /></button></div>
      <${DayStrip} start=${start} sel=${sel} onSel=${setSel} />
      <div class="pad mt-s"><div class="card tight row-flex" style="gap:10px;flex-wrap:wrap">
        <div style="flex:1;min-width:150px;padding-left:4px"><b>${ws.planned ? `${ws.planned} ${ws.planned === 1 ? 'comida planificada' : 'comidas planificadas'}` : 'Semana sin planificar'}</b><div class="muted" style="font-size:13px">${ws.planned ? `Unos ${Math.round(ws.cost)} € en ingredientes${ws.done ? ` · ${ws.done} ${ws.done === 1 ? 'hecha' : 'hechas'}` : ''}` : 'Planifica solo lo que te ayude.'}</div></div>
        ${free > 0 && ws.days[6] >= today() ? html`<button class="btn small" onClick=${() => openSheet(AutoPlanSheet, { start })}><${Icon} n="sparkle" s=${18} />Proponer</button>` : null}
      </div></div>
      ${missing.length ? html`<div class="pad mt-s"><button class="card tight tint-sage row-flex press" style="width:100%;text-align:left;gap:12px" onClick=${() => { const r = addMenuMissing(missing); listReady(); toast(`${r.added + r.merged} ingredientes en tu lista`, { action: 'Ver lista', onAction: () => go('compra', 'lista') }); }}>
        <${Em} n="carrito" s=${32} /><div style="flex:1"><b>Te ${missing.length === 1 ? 'falta 1 cosa' : `faltan ${missing.length} cosas`} para este menú</b><div class="muted" style="font-size:13px">${missing.slice(0, 4).map((x) => x.name.toLowerCase()).join(', ')}${missing.length > 4 ? '…' : ''}</div></div><span class="btn tiny">Añadir</span></button></div>` : null}
      <${DayView} date=${sel} />
      ${!ws.planned && isThis ? html`<div class="pad mt-l"><div class="card flat" style="text-align:center"><p class="muted" style="font-size:14px">¿La semana pasada te funcionó?</p><button class="btn small ghost mt-s" onClick=${() => { copyWeek(addDays(start, -7), start); toast('Semana copiada'); }}>Copiar la semana pasada</button></div></div>` : null}
    </div>`}
  </${Page}>`;
}
