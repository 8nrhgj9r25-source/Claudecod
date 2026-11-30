// Rinde — onboarding: five light steps, every one skippable. The app works with none of it.
import { html, useState } from '../h.js';
import { Icon, Em, Mascot, Stepper } from '../kit.js';
import { LOGO } from '../icons.js';
import { meta, setMeta, setProfile, setMascot } from '../../core/store.js';
import { MASCOTS } from '../../mascot/art.js';
import { STORES, DIETS, DISLIKE_OPTIONS } from '../../data/catalog.js';
import { importSeed, seedSummary, suggestedBudget } from '../../domain/purchases.js';
import { money, parseAmount } from '../../core/util.js';
import { celebrate } from '../nav.js';
import { say } from '../../mascot/voice.js';

const GOALS = [['ahorrar', 'Gastar menos', 'hucha'], ['aprovechar', 'No tirar comida', 'reciclar'], ['organizar', 'Organizarme', 'calendario'], ['descubrir', 'Descubrir recetas', 'libro'], ['sano', 'Comer más sano', 'brocoli']];
const TIMES = [['rapido', 'Poco tiempo', 'Recetas de 20 minutos'], ['normal', 'Lo normal', 'Hasta 45 minutos'], ['disfruto', 'Me gusta cocinar', 'Sin prisa']];

export function Onboarding() {
  const m = meta();
  const p = m.profile;
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState(m.mascot.kind || 'brote');
  const [budget, setBudget] = useState(p.budget ? String(p.budget) : '');
  const [doImport, setDoImport] = useState(!m.seedImported);
  const seed = seedSummary();
  const N = 5;
  const next = () => setStep((s) => Math.min(N - 1, s + 1));
  const finish = (skipAll) => {
    if (!skipAll) {
      const b = parseAmount(budget);
      if (b) setProfile({ budget: b });
    }
    if (doImport && !meta().seedImported) importSeed();
    if (!meta().mascot.kind && kind) setMascot({ kind });
    setMeta({ onboarded: true });
    const k = meta().mascot.kind;
    if (k) setTimeout(() => celebrate({ title: `¡Hola! Soy ${MASCOTS[k].name}`, text: say('hello').text + ' Te acompaño cuando quieras, sin agobiarte.', expr: 'happy', primary: { label: 'Vamos' } }), 300);
  };
  const toggleArr = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const steps = [
    // 0 — welcome
    html`<div class="onb-body" key="s0" style="justify-content:center">
      <div class="brand" dangerouslySetInnerHTML=${{ __html: LOGO + '<span>Rinde</span>' }}></div>
      <div class="trio"><${Mascot} kind="mochi" expr="happy" /><${Mascot} kind="brote" expr="happy" pose="wave" /><${Mascot} kind="oli" expr="wink" /></div>
      <h1>Tu compra,<br/>todo el mes.</h1>
      <p class="lead">Registra lo que compras y Rinde te ayuda a decidir qué cocinar, aprovechar lo que tienes, vigilar precios y llegar a fin de mes con calma.</p>
    </div>`,
    // 1 — companion
    html`<div class="onb-body" key="s1">
      <h1>Elige a tu compañero</h1>
      <p class="lead">Te saluda, celebra tus avances y te da ideas de vez en cuando. Puedes cambiarlo u ocultarlo en cualquier momento.</p>
      <div class="stack">${['brote', 'mochi', 'oli'].map((k) => html`<button class=${'pick' + (kind === k ? ' on' : '')} onClick=${() => setKind(k)} aria-pressed=${kind === k}>
        <${Mascot} kind=${k} expr=${kind === k ? 'happy' : 'calm'} />
        <div style="flex:1;min-width:0"><h3>${MASCOTS[k].name}</h3><p class="muted" style="font-size:14px;margin-top:3px">${MASCOTS[k].personality}</p>
          <div class="tags" style="margin-top:8px">${MASCOTS[k].focus.slice(0, 2).map((f) => html`<span class="tag sage">${f}</span>`)}</div></div></button>`)}</div>
      <button class="link" style="align-self:center" onClick=${() => { setKind(null); setMascot({ kind: null }); next(); }}>Prefiero usar la app sin mascota</button>
    </div>`,
    // 2 — household
    html`<div class="onb-body" key="s2">
      <h1>Tu casa</h1>
      <p class="lead">Para ajustar raciones, presupuesto y recomendaciones.</p>
      <div class="card"><div class="row-flex"><${Em} n="casa" s=${34} /><b style="flex:1">Personas en casa</b><${Stepper} value=${p.people} min=${1} max=${10} onChange=${(v) => setProfile({ people: v })} label=${(v) => `${v} ${v === 1 ? 'persona' : 'personas'}`} /></div></div>
      <div class="card"><label class="field"><span>Presupuesto al mes para la compra (opcional)</span>
        <input class="input" id="onb-budget" inputmode="decimal" placeholder=${'Por ejemplo, ' + suggestedBudget()} value=${budget} onInput=${(e) => setBudget(e.currentTarget.value)} /></label>
        <div class="chips wrap" style="padding:10px 0 0">${[150, 200, 250, 300, 400].map((x) => html`<button class=${'chip' + (String(x) === budget ? ' on' : '')} onClick=${() => setBudget(String(x))}>${x} €</button>`)}</div></div>
      <div><p style="font-weight:650;margin-bottom:10px">¿Dónde compras normalmente?</p>
        <div class="chips wrap" style="padding:0">${STORES.filter((s) => s !== 'Otro').map((s) => html`<button class=${'chip' + (p.stores.includes(s) ? ' on' : '')} onClick=${() => setProfile({ stores: toggleArr(p.stores, s) })}>${s}</button>`)}</div></div>
    </div>`,
    // 3 — kitchen
    html`<div class="onb-body" key="s3">
      <h1>Tu cocina</h1>
      <p class="lead">Solo si quieres: así las recetas encajan mejor contigo.</p>
      <div><p style="font-weight:650;margin-bottom:10px">¿Cómo comes?</p><div class="chips wrap" style="padding:0">${DIETS.map(([v, l]) => html`<button class=${'chip' + (p.diet === v ? ' on' : '')} onClick=${() => setProfile({ diet: v })}>${l}</button>`)}</div></div>
      <div><p style="font-weight:650;margin-bottom:10px">Prefiero evitar…</p><div class="chips wrap" style="padding:0">${DISLIKE_OPTIONS.map(([v, l]) => html`<button class=${'chip' + (p.dislikes.includes(v) ? ' on' : '')} onClick=${() => setProfile({ dislikes: toggleArr(p.dislikes, v) })}>${l}</button>`)}</div></div>
      <div><p style="font-weight:650;margin-bottom:10px">Tiempo para cocinar</p><div class="stack" style="gap:8px">${TIMES.map(([v, l, d]) => html`<button class=${'pick' + (p.cookTime === v ? ' on' : '')} style="padding:14px" onClick=${() => setProfile({ cookTime: v })}><div style="flex:1"><b>${l}</b><div class="muted" style="font-size:13.5px">${d}</div></div>${p.cookTime === v ? html`<${Icon} n="check" className="down" />` : null}</button>`)}</div></div>
      <div><p style="font-weight:650;margin-bottom:10px">¿Qué te gustaría conseguir?</p><div class="chips wrap" style="padding:0">${GOALS.map(([v, l, e]) => html`<button class=${'chip' + (p.goals.includes(v) ? ' on' : '')} onClick=${() => setProfile({ goals: toggleArr(p.goals, v) })}><${Em} n=${e} s=${20} />${l}</button>`)}</div></div>
    </div>`,
    // 4 — data
    html`<div class="onb-body" key="s4">
      <h1>Tus compras</h1>
      ${!m.seedImported ? html`<p class="lead">Tu app anterior, Compra mensual, tenía tus dos pedidos de Dia. Puedo importarlos para empezar con tu historial real.</p>
      <button class=${'pick' + (doImport ? ' on' : '')} style="padding:16px" onClick=${() => setDoImport(!doImport)} aria-pressed=${doImport}>
        <${Em} n="ticket" s=${46} />
        <div style="flex:1"><b>Importar mis compras de Dia</b><div class="muted" style="font-size:13.5px;margin-top:2px">${seed.tickets} compras (octubre y noviembre de 2026) · ${seed.lines} productos · ${money(seed.total)} · y el menú de octubre</div></div>
        <span class=${'check' + (doImport ? ' on' : '')}><${Icon} n="check" s=${17} w=${3} /></span></button>
      <p class="faint" style="font-size:13px">Con ellas verás tu gasto mes a mes, cómo cambian los precios de lo que repites y qué puede quedar en tu despensa.</p>` : html`<p class="lead">Tus compras de la app anterior ya están importadas.</p>`}
      <div class="card flat"><div class="row-flex" style="align-items:flex-start"><${Em} n="camara" s=${34} /><div><b>Y a partir de ahora</b><p class="muted" style="font-size:14px;margin-top:3px">Haz una foto al ticket, sube la factura en PDF o añade la compra a mano. Revisas lo leído antes de guardarlo.</p></div></div></div>
    </div>`,
  ];
  return html`<div class="onb" role="dialog" aria-label="Bienvenida">
    <div class="onb-top">
      ${step > 0 ? html`<button class="icon-btn flat" aria-label="Atrás" onClick=${() => setStep(step - 1)}><${Icon} n="back" /></button>` : html`<span style="width:40px"></span>`}
      <div class="onb-dots">${Array.from({ length: N }, (_, i) => html`<i class=${i <= step ? 'on' : ''}></i>`)}</div>
      <button class="link" onClick=${() => finish(true)}>Saltar</button>
    </div>
    ${steps[step]}
    <div class="onb-foot">
      ${step < N - 1 ? html`<button class="btn block" onClick=${() => { if (step === 1 && kind) setMascot({ kind }); next(); }}>${step === 0 ? 'Empezar' : 'Continuar'}</button>`
        : html`<button class="btn block" onClick=${() => finish(false)}>Entrar en Rinde</button>`}
    </div>
  </div>`;
}
