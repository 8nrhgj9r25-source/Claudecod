// Rinde — HOY PUEDES COCINAR: what can be made today with what's at home, for the people at home.
// First the recipes that need nothing else, then the ones that need one or two things (named, and one tap away
// from the list). The chips on top say what it is based on, and each one opens the answer to change it.
import { html, useState } from '../h.js';
import { Screen, Icon, Img, Em, LiveMascot } from '../kit.js';
import { push, go, toast, openSheet } from '../nav.js';
import { meta, all } from '../../core/store.js';
import { money } from '../../core/util.js';
import { cookToday, imgOf, totalTime, whyLine, fromMyCuisines, dietsOf } from '../../domain/kitchen.js';
import { addRecipeMissing, inList } from '../../domain/list.js';
import { countryOf, flagSrc, cuisineName } from '../../data/cuisines.js';
import { ING } from '../../data/catalog.js';
import { TIME_OPTIONS, DIET_OPTIONS, labelOf } from '../../data/profile-options.js';
import { say, mascotOn, messagesOn, listJoin } from '../../mascot/voice.js';
import { typeEmoji } from '../cards.js';
import { QuestionSheet } from './settings.js';

const MEALS = [['', 'Todas'], ['desayuno', 'Desayuno'], ['comida', 'Comida'], ['merienda', 'Merienda'], ['cena', 'Cena']];
const ask = (q) => openSheet(QuestionSheet, { q });
const FIRST = 8;

/** What the list is based on, as chips that open each answer */
function Basis({ people }) {
  const p = meta().profile;
  const diets = dietsOf(p).filter((d) => d !== 'otras');
  const avoid = (p.dislikes || []).length + (p.avoidCustom || []).length;
  const cu = p.cuisines || [];
  const chips = [
    ['user', `Para ${people} ${people === 1 ? 'persona' : 'personas'}`, 'people'],
    ['clock', labelOf(TIME_OPTIONS, p.cookTime || 'normal'), 'time'],
    diets.length ? ['leaf', listJoin(diets.map((d) => labelOf(DIET_OPTIONS, d))), 'diet'] : null,
    avoid ? ['x', `Sin ${avoid === 1 ? '1 alimento' : avoid + ' alimentos'} que evitas`, 'avoid'] : null,
    cu.length ? ['flags', cu.length <= 2 ? `Cocina ${listJoin(cu.map(cuisineName))}` : `${cu.length} cocinas favoritas`, 'cuisines'] : null,
  ].filter(Boolean);
  return html`<div class="ct-basis" aria-label="Pensado para ti">${chips.map(([ic, label, q]) => html`<button class="chip" onClick=${() => ask(q)}>${ic === 'flags'
    ? html`<span class="ct-flags">${cu.slice(0, 3).map((c) => html`<img class="ct-flag" src=${flagSrc(c)} alt="" />`)}</span>` : html`<${Icon} n=${ic} s=${15} />`}${label}</button>`)}</div>`;
}

function Row({ x, people, near }) {
  const { r, a } = x;
  const mine = fromMyCuisines(r);
  const c = countryOf(r);
  const why = whyLine(r, a);
  const listed = near && a.missing.every((i) => inList(i.key));
  const add = () => {
    const res = addRecipeMissing(r.id, people);
    toast(res.added ? `${res.added === 1 ? 'Añadido' : `${res.added} añadidos`} a tu lista` : 'Ya estaba en tu lista', { action: 'Ver lista', onAction: () => go('compra', 'lista') });
  };
  return html`<div class=${'ct-row' + (near ? ' near' : '')}>
    <button class="ct-main press" onClick=${() => push('recipe', { id: r.id, servings: people })}>
      <${Img} src=${imgOf(r)} fallback=${typeEmoji(r)} />
      <div class="ct-body">
        <h4>${r.short || r.name}</h4>
        <div class="meta"><span><${Icon} n="clock" s=${14} />${totalTime(r)} min</span><span>${money(a.perServing)}/ración</span>
          ${mine ? html`<span class="ct-mine"><img class="ct-flag" src=${flagSrc(c)} alt="" />${cuisineName(c)}</span>` : null}</div>
        ${near ? null : html`<span class=${'why ' + why.kind}>${why.kind === 'have' ? html`<${Icon} n="check" s=${14} w=${2.8} />` : null}${why.text}</span>`}
        ${x.low.length ? html`<p class="ct-low"><${Icon} n="info" s=${14} />Queda poco de ${listJoin(x.low.map((n) => n.toLowerCase()))}: mira si llega para ${people}.</p>` : null}
      </div>
    </button>
    ${near ? html`<div class="ct-miss">
      <span class="ct-miss-l">${a.missing.length === 1 ? 'Te falta' : 'Te faltan'}</span>
      ${a.missing.map((i) => html`<span class="miss-chip"><${Em} n=${(ING[i.key] || {}).emoji || 'plato'} s=${20} />${i.name}</span>`)}
      <button class=${'btn small ' + (listed ? 'ghost' : 'soft')} disabled=${listed} onClick=${add}>${listed ? html`<${Icon} n="check" s=${16} />En tu lista` : html`<${Icon} n="plus" s=${16} />A la lista`}</button>
    </div>` : null}
  </div>`;
}

function Section({ title, sub, list, people, near }) {
  const [more, setMore] = useState(false);
  if (!list.length) return null;
  const shown = more ? list : list.slice(0, FIRST);
  return html`<section class="ct-sec">
    <div class="sec-h"><div style="flex:1;min-width:0"><h2>${title}<span class="count">${list.length}</span></h2><p>${sub}</p></div></div>
    <div class="stack pad" style="gap:10px">${shown.map((x) => html`<${Row} key=${x.r.id} x=${x} people=${people} near=${near} />`)}</div>
    ${list.length > FIRST && !more ? html`<div class="pad mt-s"><button class="btn ghost block" onClick=${() => setMore(true)}>Ver ${list.length - FIRST} más</button></div>` : null}
  </section>`;
}

export function CookTodayScreen() {
  const [meal, setMeal] = useState('');
  const t = cookToday({ meal });
  const { people, ready, near, known } = t;
  const noData = !known && !all('purchases').length;
  const talk = mascotOn() && messagesOn();
  const line = !talk ? null
    : noData ? 'En cuanto me enseñes un ticket, miro qué puedes cocinar.'
    : ready.length ? say('cookNow', { name: (ready[0].r.short || ready[0].r.name).toLowerCase() }).text
    : near.length ? `Con ${near[0].a.missing.length === 1 ? 'una cosa más' : 'dos cosas más'} ya tienes ${(near[0].r.short || near[0].r.name).toLowerCase()}.`
    : null;
  return html`<${Screen} title="Hoy puedes cocinar" className="ct-screen">
    ${line ? html`<div class="ct-talk"><${LiveMascot} size=${78} idle=${false} /><p class="ct-say">${line}</p></div>` : null}
    <${Basis} people=${people} />
    ${noData ? null : html`<div class="chips ct-meals" role="tablist" aria-label="Comida del día">${MEALS.map(([v, l]) => html`<button role="tab" aria-selected=${meal === v} class=${'chip' + (meal === v ? ' on' : '')} onClick=${() => setMeal(v)}>${l}</button>`)}</div>`}
    ${noData ? html`<section class="card ct-empty">
        <h3>Aún no sé qué hay en tu casa</h3>
        <p class="sub">Escanea un ticket o añade una compra y te digo qué puedes cocinar con lo que tienes.</p>
        <div class="btn-row mt-m"><button class="btn" onClick=${() => push('ticket')}><${Icon} n="camera" />Escanear ticket</button><button class="btn ghost" onClick=${() => push('purchase-edit', {})}>Añadir compra</button></div>
      </section>`
    : html`
      <${Section} title="Lo tienes todo" sub=${`Con lo que hay en casa, para ${people} ${people === 1 ? 'persona' : 'personas'}.`} list=${ready} people=${people} />
      <${Section} title="Te falta poco" sub="Una o dos cosas y lo tienes." list=${near} people=${people} near />
      ${!ready.length && !near.length ? html`<section class="card ct-empty">
        <h3>${meal ? 'Nada para este momento del día' : 'Con lo que hay ahora no sale una receta'}</h3>
        <p class="sub">${meal ? 'Prueba con otra comida o mira todas tus recetas.' : 'Revisa tu despensa por si falta algo por apuntar, o mira las recetas.'}</p>
        <div class="btn-row mt-m"><button class="btn" onClick=${() => go('recetas')}>Ver recetas</button><button class="btn ghost" onClick=${() => go('compra', 'despensa')}>Mi despensa</button></div>
      </section>` : null}
      <p class="foot-note">Según tu despensa, que sale de tus compras y de lo que confirmas. Las cantidades son aproximadas.</p>`}
  </${Screen}>`;
}
