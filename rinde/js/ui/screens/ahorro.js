// Rinde — "Quiero gastar menos": everything that saves real money, in one calm place.
import { html, useState } from '../h.js';
import { Screen, Em, EmTile, Icon, Tag, SecH, Switch, Notice, Sheet } from '../kit.js';
import { RecipeCard } from '../cards.js';
import { push, go, openSheet, toast, setSub } from '../nav.js';
import { meta, setProfile } from '../../core/store.js';
import { money, now, monthName, thisMonth } from '../../core/util.js';
import { ING, inSeason } from '../../data/catalog.js';
import { collections, allRecipes, analyze, fitsProfile } from '../../domain/kitchen.js';
import { cheaperAlternatives, storeComparisons, priceMovements } from '../../domain/products.js';
import { monthStats } from '../../domain/purchases.js';
import { pantryRows } from '../../domain/pantry.js';
import { listRows } from '../../domain/list.js';
import { AhorroTracce } from './tracce.js';

const FREEZE = [
  ['pan', 'El pan y el brioche se congelan en rebanadas: tuestas solo lo que vas a comer.'],
  ['carne', 'La carne picada y los filetes, en porciones planas y con fecha: se descongelan en minutos.'],
  ['olla', 'Lentejas, potajes y cremas aguantan tres meses en el congelador. Cocina doble, congela la mitad.'],
  ['platano', 'Los plátanos muy maduros, pelados y en rodajas: perfectos para tortitas y batidos.'],
  ['hierbas', 'Perejil y cilantro picados en cubitos con aceite: nada se pone mustio.'],
  ['queso', 'El queso rallado se congela tal cual y se usa directamente para gratinar.'],
];

export function AhorroScreen() {
  const p = meta().profile;
  const ms = monthStats();
  const cols = collections();
  const cheap = (cols.find((c) => c.id === 'economicas') || { list: [] }).list.slice(0, 10);
  const noBuy = (cols.find((c) => c.id === 'sin-compras') || { list: [] }).list.slice(0, 10);
  const alts = cheaperAlternatives();
  const cmp = storeComparisons();
  const month = now().getMonth() + 1;
  const seasonal = inSeason(month).map((k) => ING[k]).filter(Boolean);
  const inList = new Set(listRows().filter((r) => !r.checked).map((r) => r.key).filter(Boolean));
  const dup = pantryRows().filter((r) => r.key && inList.has(r.key) && (r.state === 'ok' || r.state === 'soon'));
  const avgServing = (() => { const l = allRecipes().filter((r) => fitsProfile(r)).map((r) => analyze(r).perServing).sort((a, b) => a - b); return l.length ? l[Math.floor(l.length / 2)] : 0; })();
  return html`<${Screen} title="Gastar menos">
    <div class="pad"><div class="card tint-sand">
      <div class="row-flex" style="align-items:flex-start;gap:12px"><${Em} n="hucha" s=${46} /><div style="flex:1"><h3>Modo ahorro</h3>
        <p class="sub">Prioriza recetas baratas y de temporada en tus propuestas y en el menú automático, sin recortar en lo que importa.</p></div>
        <${Switch} on=${!!p.saveMode} onChange=${(v) => { setProfile({ saveMode: v }); toast(v ? 'Modo ahorro activado' : 'Modo ahorro desactivado'); }} label="Modo ahorro" /></div>
      ${ms.budget ? html`<p class="muted" style="font-size:14px;margin-top:10px">Este mes llevas ${money(ms.spent)} de ${money(ms.budget)}${ms.remaining > 0 ? `: te quedan ${money(ms.remaining)}` : ''}.</p>` : html`<button class="link mt-s" onClick=${() => push('settings')}>Fijar un presupuesto mensual</button>`}
    </div></div>

    ${dup.length ? html`<div class="pad mt-m"><${Notice} kind="warn" icon="alert">Tienes en la lista cosas que probablemente ya hay en casa: ${dup.slice(0, 4).map((d) => d.name.toLowerCase()).join(', ')}. Revisa antes de comprarlas.</${Notice}></div>` : null}

    ${noBuy.length ? html`<div class="mt-l"><${SecH} title="Cero euros extra" sub="Recetas que puedes hacer con lo que tienes" link="Ver todas" onLink=${() => push('collection', { id: 'sin-compras' })} /><div class="hscroll">${noBuy.map((r) => html`<${RecipeCard} r=${r} />`)}</div></div>` : null}
    <div class="mt-l"><${SecH} title="Recetas económicas" sub=${`La mitad de tus recetas cuesta menos de ${money(avgServing)} por ración`} link="Ver todas" onLink=${() => push('collection', { id: 'economicas' })} /><div class="hscroll">${cheap.map((r) => html`<${RecipeCard} r=${r} />`)}</div></div>
    <div class="pad mt-m"><button class="btn block" onClick=${() => { if (!p.saveMode) setProfile({ saveMode: true }); go('menu'); setSub('menu', { autoplan: Date.now() }); }}><${Icon} n="sparkle" />Proponer un menú económico</button></div>

    <div class="mt-l"><${SecH} title="Cambios que ahorran" sub="Sacados de tus tickets" />
      <div class="pad stack">${alts.length ? alts.slice(0, 5).map((a) => html`<button class="card tight row-flex press" style="width:100%;text-align:left;gap:12px" onClick=${() => push('product', { id: a.cheap.id })}><${EmTile} n=${ING[a.ingredient] ? ING[a.ingredient].emoji : 'etiqueta'} />
          <div style="flex:1"><b>${a.cheap.name}</b> en vez de ${a.expensive.name}<div class="muted" style="font-size:13px;margin-top:2px">${money(a.diff)}/${a.unit} menos${a.perMonth ? ` · unos ${money(a.perMonth)} al mes` : ''}${a.storeBrand ? ' · marca blanca' : ''}</div></div></button>`)
        : html`<div class="card flat"><p class="muted" style="font-size:14px">Cuando compres versiones distintas de un mismo producto (por ejemplo, de marca y marca blanca) te diré cuánto ahorras con cada una, con tus precios reales.</p></div>`}</div></div>

    ${cmp.length ? html`<div class="mt-l"><${SecH} title="Entre supermercados" /><div class="group" style="margin:0 var(--gutter)">${cmp.slice(0, 5).map((c) => html`<button class="li" onClick=${() => push('product', { id: c.product.id })}><div class="li-main"><div class="li-title">${c.product.name}</div><div class="li-sub">${c.rows.map((r) => `${r.store} ${money(r.price)}`).join(' · ')}</div></div><${Tag} kind="sand">−${money(c.diff)}</${Tag}></button>`)}</div></div>` : null}

    <div class="mt-l"><${SecH} title="Tu lista en varios súper" sub="Precios online, opcional" /><${AhorroTracce} /></div>

    <div class="mt-l"><${SecH} title=${`De temporada en ${monthName(thisMonth())}`} sub="Más sabor y, normalmente, mejor precio" />
      <div class="chips wrap pad">${seasonal.map((i) => html`<span class="chip"><${Em} n=${i.emoji} s=${22} />${i.name}</span>`)}</div></div>

    <div class="mt-l"><${SecH} title="Ideas para congelar" sub="Lo que se congela no se tira" />
      <div class="group" style="margin:0 var(--gutter)">${FREEZE.map(([e, t]) => html`<div class="li"><${EmTile} n=${e} s=${24} /><div class="li-main" style="font-size:14.5px">${t}</div></div>`)}</div></div>

    <div class="pad mt-l"><button class="card press row-flex" style="width:100%;text-align:left;gap:12px" onClick=${() => push('challenge', { id: 'semana-ahorro' })}><${Em} n="cerdito" s=${40} /><div style="flex:1"><b>Reto: semana de ahorro</b><div class="muted" style="font-size:13.5px">Siete días por debajo de tu presupuesto semanal</div></div><${Icon} n="right" className="chev" /></button></div>
    <p class="foot-note">Ahorrar sin agobios: comer bien sigue siendo lo primero.</p>
  </${Screen}>`;
}
