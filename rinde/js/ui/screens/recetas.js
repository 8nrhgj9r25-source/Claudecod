// Rinde — RECETAS: discovery first, search when you want it.
import { html, useState, useMemo, useEffect } from '../h.js';
import { Page, Em, Icon, Tag, SecH, Img, Notice, Sheet } from '../kit.js';
import { RecipeCard, typeEmoji } from '../cards.js';
import { push, openSheet, closeSheet, toast } from '../nav.js';
import { S, all, put, meta } from '../../core/store.js';
import { uid, money, hour } from '../../core/util.js';
import { collections, search, analyze, imgOf, totalTime, tagsFor, recommended, favorites, getRecipe, allRecipes, cookableNow } from '../../domain/kitchen.js';
import { pantryRows, useSoonRows } from '../../domain/pantry.js';
import { mealNow, mealSlot } from '../../domain/insights.js';
import { ING, INGREDIENTS } from '../../data/catalog.js';
import { TYPE_LABEL } from '../../data/recipes.js';

const QUICK = [['have', 'Sin comprar nada'], ['fast', 'Rápidas'], ['cheap', 'Económicas'], ['veggie', 'Vegetarianas'], ['few', '5 ingredientes'], ['fav', 'Favoritas']];

function Feature({ r }) {
  const a = analyze(r);
  const tags = tagsFor(r, a).slice(0, 2);
  return html`<button class="feature press" onClick=${() => push('recipe', { id: r.id })}>
    <${Img} src=${imgOf(r, 'l')} eager alt="" fallback=${typeEmoji(r)} />
    <div class="tags">${tags.map(([k, l]) => html`<${Tag} kind="glass">${l}</${Tag}>`)}</div>
    <div class="over"><span class="eyebrow" style="color:rgba(255,255,255,.8)">Para hoy</span><h3 style="margin-top:4px">${r.name}</h3>
      <div class="meta"><span><${Icon} n="clock" s=${14} />${totalTime(r)} min</span><span>${money(a.perServing)}/ración</span><span>${a.canCook ? 'Tienes todo' : `Faltan ${a.missing.length}`}</span></div></div>
  </button>`;
}

// ------------------------------------------------------------------ Claude ideas (only inside a Claude viewer)
let samplePromise = null;
function useSample() {
  const [s, setS] = useState(null);
  useEffect(() => {
    const c = window.claude;
    if (!c || typeof c.use !== 'function') return;
    samplePromise = samplePromise || Promise.race([c.use('sample'), new Promise((r) => setTimeout(() => r(null), 11000))]).catch(() => null);
    samplePromise.then((x) => setS(x && typeof x.json === 'function' ? x : null));
  }, []);
  return s;
}
function IdeasSheet({ sample }) {
  const [state, setState] = useState('idle');
  const [err, setErr] = useState('');
  const run = async () => {
    setState('busy'); setErr('');
    const have = pantryRows().filter((p) => p.key && (p.state === 'ok' || p.state === 'soon' || p.state === 'low')).map((p) => `${p.name}${p.state === 'soon' ? ' (usar pronto)' : ''}`);
    const p = meta().profile;
    const keys = INGREDIENTS.map((i) => `${i.key}=${i.name}`).join(', ');
    const prompt = `Eres cocinero casero en España. Propón 4 recetas fáciles y baratas para ${p.people} personas usando sobre todo lo que tengo, priorizando lo marcado "usar pronto".
Tengo: ${have.join('; ') || 'poca cosa'}. Básicos siempre disponibles: aceite, sal, pimienta, azúcar, pimentón, orégano, canela, harina, pan rallado.
${p.diet && p.diet !== 'omnivora' ? 'Dieta: ' + p.diet + '. ' : ''}${p.dislikes.length ? 'Evita: ' + p.dislikes.join(', ') + '. ' : ''}
Devuelve SOLO un array JSON de 4 objetos: {"name": string, "desc": string (una frase), "type": uno de [pasta, legumbres, carne, arroz, huevos, verdura, sopa, ensalada, cena-rapida, postre, desayuno], "meals": array de [desayuno, comida, merienda, cena], "time": [minutos preparación, minutos fuego], "serves": número, "ings": array de [clave, cantidad o null, unidad] donde clave es una de estas (${keys}) y unidad es g, ml, ud, diente, cda, cdta o pizca, "steps": array de [texto, minutos o null] (3 a 5 pasos), "tip": string}.`;
    try {
      const data = await sample.json(prompt, { cache: false });
      const list = (Array.isArray(data) ? data : []).filter((r) => r && r.name && Array.isArray(r.ings) && Array.isArray(r.steps)).map((r) => ({
        id: uid('ur'), name: String(r.name).slice(0, 80), desc: String(r.desc || '').slice(0, 200), type: TYPE_LABEL[r.type] ? r.type : 'cena-rapida',
        meals: (Array.isArray(r.meals) ? r.meals : ['comida', 'cena']).filter((m) => ['desayuno', 'comida', 'merienda', 'cena'].includes(m)),
        cuisine: 'casera', time: Array.isArray(r.time) ? [Number(r.time[0]) || 10, Number(r.time[1]) || 15] : [10, 15], diff: 1, serves: Number(r.serves) || p.people || 2, tags: [],
        ings: r.ings.filter((i) => Array.isArray(i) && ING[i[0]]).map(([k, q, u]) => [k, q == null ? null : Number(q) || null, ['g', 'ml', 'ud', 'diente', 'cda', 'cdta', 'pizca'].includes(u) ? u : 'ud']),
        steps: r.steps.map((s) => (Array.isArray(s) ? [String(s[0]), Number(s[1]) || undefined] : [String(s)])).slice(0, 6), tip: String(r.tip || '').slice(0, 200), img: false, createdAt: Date.now(),
      })).filter((r) => r.ings.length >= 2 && r.meals.length);
      if (!list.length) throw { code: 'invalid_json' };
      list.forEach((r) => put('userRecipes', r));
      closeSheet();
      toast(`${list.length} ideas nuevas en tus recetas`);
    } catch (e) {
      const c = e && e.code;
      setErr(c === 'not_granted' ? 'Has preferido no usar Claude en esta página.' : c === 'rate_limited' ? 'Has llegado al límite de uso por ahora. Prueba más tarde.' : c === 'cancelled' ? '' : 'No se han podido generar ideas. Vuelve a intentarlo.');
      setState('idle');
    }
  };
  return html`<${Sheet} title="Ideas con Claude" foot=${html`<button class="btn block" disabled=${state === 'busy'} onClick=${run}>${state === 'busy' ? 'Pensando…' : 'Proponer 4 recetas'}</button>`}>
    <p class="muted" style="font-size:14.5px">Claude propone recetas nuevas con lo que hay en tu despensa, dando prioridad a lo que conviene usar pronto. Se guardan en tus recetas (sin foto).</p>
    ${state === 'busy' ? html`<div class="stack mt-m"><div class="skeleton" style="height:18px;width:80%"></div><div class="skeleton" style="height:18px;width:60%"></div><p class="faint" style="font-size:13px">Puede tardar hasta un minuto.</p></div>` : null}
    ${err ? html`<div class="mt-m"><${Notice} kind="warn" icon="alert">${err}</${Notice}></div>` : null}
  </${Sheet}>`;
}

export function RecetasTab() {
  const [q, setQ] = useState('');
  const [f, setF] = useState(null);
  const sample = useSample();
  const meal = mealNow();
  const filters = f === 'have' ? { have: 'all' } : f === 'fast' ? { time: 20 } : f === 'cheap' ? { cheap: true } : f === 'veggie' ? { veggie: true } : f === 'few' ? { few: true } : f === 'fav' ? { fav: true } : {};
  const searching = q.trim() || f;
  const results = useMemo(() => (searching ? search(q, filters) : []), [q, f, S.recipeState, S.pantry, S.userRecipes]);
  const cols = collections();
  const featSlot = meal === 'merienda' ? 'cena' : meal === 'desayuno' ? 'comida' : mealSlot(meal);
  const top = cookableNow(30).find((r) => r.meals.includes(featSlot)) || recommended({ meal: featSlot, limit: 1 })[0];
  const soon = useSoonRows();
  const SKIP = new Set(['cereales', 'galletas', 'chocolate', 'ajo', 'caldo', 'perejil', 'cilantro', 'vinagre', 'salsa-soja', 'colorante', 'comino', 'curry', 'levadura', 'margarina', 'mantequilla', 'leche']);
  const pantryKeys = [...new Set(pantryRows().filter((p) => p.key && !SKIP.has(p.key) && (p.state === 'ok' || p.state === 'soon') && ING[p.key] && !ING[p.key].staple && ING[p.key].cat !== 'despensa').map((p) => p.key))];
  const ingChips = [...soon.map((s) => s.key).filter((k) => k && !SKIP.has(k)), ...pantryKeys].filter((k, i, a) => a.indexOf(k) === i).slice(0, 14);
  const mine = all('userRecipes');
  return html`<${Page} id="tab-recetas" title="Recetas" right=${html`<button class="icon-btn" aria-label="Favoritas" onClick=${() => push('collection', { id: 'favoritas' })}><${Icon} n="heart" /></button>`}>
    <div class="search mt-s"><${Icon} n="search" s=${20} /><input class="input" id="recipe-search" type="search" placeholder="Busca por receta o ingrediente" value=${q} onInput=${(e) => setQ(e.currentTarget.value)} />
      ${q ? html`<button class="icon-btn flat clear" aria-label="Borrar búsqueda" onClick=${() => setQ('')}><${Icon} n="x" s=${18} /></button>` : null}</div>
    <div class="chips mt-m">${QUICK.map(([v, l]) => html`<button class=${'chip' + (f === v ? ' on' : '')} onClick=${() => setF(f === v ? null : v)}>${l}</button>`)}</div>
    ${searching ? html`<div class="mt-m">
      <p class="muted pad" style="margin-bottom:12px">${results.length} ${results.length === 1 ? 'receta' : 'recetas'}</p>
      ${results.length ? html`<div class="rgrid">${results.map((r) => html`<${RecipeCard} r=${r} />`)}</div>` : html`<p class="pad muted">No hay recetas con esos criterios. Prueba con otro ingrediente.</p>`}
    </div>` : html`<div>
      ${top ? html`<div class="mt-m"><${Feature} r=${top} /></div>` : null}
      ${ingChips.length ? html`<div class="mt-l"><${SecH} title="¿Qué hago con…?" sub="Lo que tienes en casa" /><div class="chips">${ingChips.map((k) => html`<button class="chip" onClick=${() => push('collection', { id: 'ing:' + k })}><${Em} n=${ING[k].emoji} s=${22} />${ING[k].name}</button>`)}</div></div>` : null}
      ${cols.map((c) => html`<div class="mt-l"><${SecH} title=${c.title} sub=${c.sub} link="Ver todas" onLink=${() => push('collection', { id: c.id })} />
        <div class="hscroll">${c.list.slice(0, 10).map((r) => html`<${RecipeCard} r=${r} />`)}</div></div>`)}
      ${mine.length ? html`<div class="mt-l"><${SecH} title="Tus ideas de Claude" /><div class="hscroll">${mine.map((r) => html`<${RecipeCard} r=${getRecipe(r.id)} />`)}</div></div>` : null}
      ${sample ? html`<div class="pad mt-l"><button class="card tint-sand row-flex press" style="width:100%;text-align:left;gap:12px" onClick=${() => openSheet(IdeasSheet, { sample })}><${Em} n="chispas" s=${38} /><div style="flex:1"><b>Pide ideas a Claude</b><div class="muted" style="font-size:13.5px">Recetas nuevas con lo que hay en tu despensa</div></div><${Icon} n="right" className="chev" /></button></div>` : null}
      <p class="foot-note">${allRecipes().length} recetas · fotos de Wikimedia Commons (ver créditos en Ajustes)</p>
    </div>`}
  </${Page}>`;
}
