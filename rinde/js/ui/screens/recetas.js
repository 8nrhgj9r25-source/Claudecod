// Rinde — RECETAS: discovery first, search when you want it.
import { html, useState, useMemo, useEffect } from '../h.js';
import { Page, Em, Icon, Tag, SecH, Img, Notice, Sheet, LiveMascot, chosenKind, longPress } from '../kit.js';
import { mascotOn } from '../../mascot/voice.js';
import { RecipeCard, typeEmoji, recipeMenu } from '../cards.js';
import { push, pushExpand, openSheet, closeSheet, toast } from '../nav.js';
import { S, all, put, meta } from '../../core/store.js';
import { uid, money } from '../../core/util.js';
import { search, analyze, imgOf, totalTime, tagsFor, recommended, favorites, getRecipe, allRecipes, cookableNow, mainCollections, fromMyKitchens, byCountry } from '../../domain/kitchen.js';
import { pantryRows } from '../../domain/pantry.js';
import { mealNow, mealSlot } from '../../domain/insights.js';
import { ING, INGREDIENTS } from '../../data/catalog.js';
import { TYPE_LABEL } from '../../data/recipes.js';
import { CUISINES, CUISINE, flagSrc } from '../../data/cuisines.js';
import { QuestionSheet } from './settings.js';


const FOR_SLOT = { desayuno: 'Para desayunar', comida: 'Para comer hoy', merienda: 'Para merendar', cena: 'Para cenar hoy' };
function Feature({ r, slot }) {
  const a = analyze(r);
  const tags = tagsFor(r, a).slice(0, 1);
  return html`<button class="feature press" onClick=${(e) => pushExpand('recipe', { id: r.id }, e.currentTarget)} ...${longPress(recipeMenu(r))}>
    <${Img} src=${imgOf(r, 'l')} eager alt="" fallback=${typeEmoji(r)} vt />
    <span class="feat-glass">${FOR_SLOT[slot] || 'Para hoy'}</span>
    <span class="feat-body">
      ${tags.length ? html`<span class="feat-top">${tags.map(([k, l]) => html`<${Tag} kind="tea">${l}</${Tag}>`)}</span>` : null}
      <h3>${r.name}</h3>
      <span class="feat-meta"><${Icon} n="clock" s=${16} />${totalTime(r)} min · ${money(a.perServing)}/ración · ${a.canCook ? 'tienes todo' : a.missing.length === 1 ? 'te falta 1' : `te faltan ${a.missing.length}`}</span>
    </span>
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

// each way in keeps its own photo (a dish of that collection), so the four tiles are always easy to tell apart
const COVER = { rapidas: 'espaguetis-atun', poco: 'crema-calabaza', desayunos: 'tortitas-platano', dulces: 'flan-huevo' };
function CatTile({ c }) {
  const cover = getRecipe(COVER[c.id]);
  const r = cover && c.list.includes(cover) ? cover : c.list.find((x) => !x.user && x.img !== false) || cover;
  const n = c.list.length;
  return html`<button class="cat press" onClick=${() => push('collection', { id: c.id })}>
    <${Img} src=${r ? imgOf(r, 's') : ''} alt="" fallback=${c.em || 'plato'} />
    <span class="cat-txt"><b>${c.title}</b><small>${n ? `${n} ${n === 1 ? 'receta' : 'recetas'}` : c.short}</small></span>
  </button>`;
}

/** «De tus cocinas»: the countries chosen in the interview, each with its dishes; or every cuisine to explore */
function Kitchens() {
  const p = meta().profile;
  const mine = (p.cuisines || []).filter((c) => CUISINE[c]);
  const codes = (mine.length ? mine : CUISINES.map((c) => c.code)).map((c) => [c, byCountry(c).length]).filter(([, n]) => n > 0);
  if (!codes.length) return null;
  const list = mine.length ? fromMyKitchens().slice(0, 10) : [];
  const change = () => openSheet(QuestionSheet, { q: 'cuisines' });
  return html`<section class="mt-l" aria-label=${mine.length ? 'De tus cocinas' : 'Cocinas del mundo'}>
    <${SecH} title=${mine.length ? 'De tus cocinas' : 'Cocinas del mundo'} sub=${mine.length ? null : 'Elige las tuyas y te las propongo antes'} link=${mine.length ? 'Cambiar' : 'Elegir'} onLink=${change} />
    <div class="chips cu-chips">${codes.map(([c, n]) => html`<button class="chip cu-chip" onClick=${() => push('collection', { id: 'pais:' + c })}><img src=${flagSrc(c)} alt="" />${CUISINE[c].name}<span class="cu-n">${n}</span></button>`)}</div>
    ${list.length ? html`<div class="hscroll mt-s">${list.map((r) => html`<${RecipeCard} r=${r} flag />`)}</div>` : null}
  </section>`;
}

// quick filters over the whole catalogue (the same ones the search already understands)
const FILTERS = [['have', 'all', 'Tienes todo'], ['have', 'one', 'Te falta 1'], ['time', 20, '20 min'], ['cheap', true, 'Económicas'], ['veggie', true, 'Vegetarianas'], ['few', true, '5 ingredientes']];

export function RecetasTab() {
  const [q, setQ] = useState('');
  const [f, setF] = useState({});
  const toggle = (k, v) => setF((o) => { const n = { ...o }; if (n[k] === v) delete n[k]; else n[k] = v; return n; });
  const filtering = Object.keys(f).length > 0;
  const sample = useSample();
  const meal = mealNow();
  const results = useMemo(() => (q.trim() || filtering ? search(q, f) : []), [q, f, S.recipeState, S.pantry, S.userRecipes]);
  const cols = mainCollections();
  const featSlot = meal === 'merienda' ? 'cena' : meal === 'desayuno' ? 'comida' : mealSlot(meal);
  const top = cookableNow(30).find((r) => r.meals.includes(featSlot)) || recommended({ meal: featSlot, limit: 1 })[0];
  const favs = favorites();
  const mine = all('userRecipes');
  const pal = chosenKind();
  return html`<${Page} id="tab-recetas" title="Recetas" right=${html`<button class="icon-btn" aria-label="Favoritas" onClick=${() => push('collection', { id: 'favoritas' })}><${Icon} n="heart" /></button>`}>
    <div class="search mt-s"><${Icon} n="search" s=${20} /><input class="input" id="recipe-search" type="search" placeholder="Busca una receta o un ingrediente" value=${q} onInput=${(e) => setQ(e.currentTarget.value)} />
      ${q ? html`<button class="icon-btn flat clear" aria-label="Borrar búsqueda" onClick=${() => setQ('')}><${Icon} n="x" s=${18} /></button>` : null}</div>
    <div class="chips filt" role="group" aria-label="Filtros">${FILTERS.map(([k, v, l]) => html`<button class=${'chip' + (f[k] === v ? ' on' : '')} aria-pressed=${f[k] === v} onClick=${() => toggle(k, v)}>${f[k] === v ? html`<${Icon} n="check" s=${15} w=${2.6} />` : null}${l}</button>`)}</div>
    ${q.trim() || filtering ? html`<div class="mt-s">
      <div class="pad row-flex res-head"><p class="muted" style="flex:1">${results.length} ${results.length === 1 ? 'receta' : 'recetas'}</p>${filtering ? html`<button class="link" onClick=${() => setF({})}>Quitar filtros</button>` : null}</div>
      ${results.length ? html`<div class="rgrid">${results.map((r) => html`<${RecipeCard} r=${r} />`)}</div>` : html`<p class="pad muted">${filtering ? 'Ninguna receta cumple todos los filtros. Quita alguno.' : 'No hay recetas con eso. Prueba con otro ingrediente.'}</p>`}
    </div>` : html`<div>
      ${top ? html`<div class="mt-s"><${Feature} r=${top} slot=${featSlot} /></div>` : null}
      <div class="mt-l sec-pal"><${SecH} title="¿Qué te apetece?" />${mascotOn() && pal ? html`<${LiveMascot} kind=${pal} expr="joy" className="pal" every=${[9000, 16000]} label="Tu compañero" />` : null}</div>
      <div class="cats">${cols.map((c) => html`<${CatTile} c=${c} />`)}</div>
      <${Kitchens} />
      ${favs.length ? html`<div class="mt-l"><${SecH} title="Tus favoritas" link="Ver todas" onLink=${() => push('collection', { id: 'favoritas' })} /><div class="hscroll">${favs.slice(0, 8).map((r) => html`<${RecipeCard} r=${r} />`)}</div></div>` : null}
      ${mine.length ? html`<div class="mt-l"><${SecH} title="Tus ideas de Claude" /><div class="hscroll">${mine.map((r) => html`<${RecipeCard} r=${getRecipe(r.id)} />`)}</div></div>` : null}
      ${sample ? html`<div class="pad mt-l"><button class="card tint-sand row-flex press" style="width:100%;text-align:left;gap:12px" onClick=${() => openSheet(IdeasSheet, { sample })}><${Em} n="chispas" s=${38} /><div style="flex:1"><b>Pide ideas a Claude</b><div class="muted" style="font-size:13.5px">Recetas nuevas con lo que hay en tu despensa</div></div><${Icon} n="right" className="chev" /></button></div>` : null}
      <p class="foot-note">${allRecipes().length} recetas · fotos de Wikimedia Commons (créditos en Ajustes)</p>
    </div>`}
  </${Page}>`;
}
