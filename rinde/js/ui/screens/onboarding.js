// Rinde — welcome: your name, your companion and a few optional questions. Every step can be skipped.
import { html, useState, useEffect, useRef } from '../h.js';
import { Icon, Em, Mascot, Stepper } from '../kit.js';
import { LOGO } from '../icons.js';
import { meta, setMeta, setProfile, setMascot } from '../../core/store.js';
import { MASCOTS, MASCOT_ORDER } from '../../mascot/art.js';
import { STORES, DIETS, DISLIKE_OPTIONS } from '../../data/catalog.js';
import { importSeed, seedSummary, suggestedBudget, hasSeed } from '../../domain/purchases.js';
import { money, parseAmount } from '../../core/util.js';
import { celebrate } from '../nav.js';

const GOALS = [['ahorrar', 'Gastar menos', 'hucha'], ['aprovechar', 'No tirar comida', 'reciclar'], ['organizar', 'Organizarme', 'calendario'], ['descubrir', 'Descubrir recetas', 'libro'], ['sano', 'Comer más sano', 'brocoli']];
const TIMES = [['rapido', 'Poco tiempo', 'Recetas de 20 minutos'], ['normal', 'Lo normal', 'Hasta 45 minutos'], ['disfruto', 'Me gusta cocinar', 'Sin prisa']];

/** The three companions as cards to choose from: illustration, personality, what each brings and a phrase. */
export function CompanionPicker({ value, onChange }) {
  const ref = useRef();
  const [focus, setFocus] = useState(Math.max(0, MASCOT_ORDER.indexOf(value)));
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const i = Math.max(0, MASCOT_ORDER.indexOf(value));
    const card = el.children[i];
    if (card) el.scrollTo({ left: card.offsetLeft - (el.clientWidth - card.clientWidth) / 2, behavior: 'auto' });
  }, []);
  const onScroll = (e) => {
    const el = e.currentTarget; const w = el.children[0] ? el.children[0].clientWidth + 12 : 1;
    const i = Math.round(el.scrollLeft / w); if (i !== focus) setFocus(Math.max(0, Math.min(2, i)));
  };
  return html`<div>
    <div class="cpick" ref=${ref} onScroll=${onScroll}>${MASCOT_ORDER.map((k) => {
      const M = MASCOTS[k];
      const on = value === k;
      return html`<button class=${'ccard' + (on ? ' on' : '')} aria-pressed=${on} onClick=${() => onChange(k)}>
        <div class="cstage" style=${`background:radial-gradient(120% 90% at 50% 20%, #fff 0%, ${M.tint} 70%)`}>
          <${Mascot} kind=${k} expr=${on ? 'cheer' : 'happy'} pose=${on ? 'cheer' : 'wave'} />
          ${on ? html`<span class="ctag"><${Icon} n="check" s=${15} w=${3} />Tu compañero</span>` : null}
        </div>
        <div class="cbody">
          <div><h3>${M.name}</h3><div class="traits">${M.traits.map((t) => html`<span class="tag tea">${t}</span>`)}</div></div>
          <p class="cdesc">${M.desc}</p>
          <ul>${M.focus.map((f) => html`<li><${Icon} n="check" s=${16} w=${2.6} className="down" /><span>${f}</span></li>`)}</ul>
          <p class="cquote">«${M.quote}»</p>
        </div>
      </button>`;
    })}</div>
    <div class="cdots" aria-hidden="true">${MASCOT_ORDER.map((k, i) => html`<i class=${i === focus ? 'on' : ''}></i>`)}</div>
  </div>`;
}

export function Onboarding() {
  const m = meta();
  const p = m.profile;
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState(m.mascot.kind || 'oli');
  const [name, setName] = useState(p.name || '');
  const [budget, setBudget] = useState(p.budget ? String(p.budget) : '');
  const [doImport, setDoImport] = useState(!m.seedImported && hasSeed());
  const seed = seedSummary();
  const N = 5;
  // inside Claude, suggest the first name of the signed-in person (never saved unless they continue)
  useEffect(() => {
    if (p.name) return;
    const c = window.claude;
    if (!c || typeof c.use !== 'function') return;
    let alive = true;
    Promise.race([c.use('user'), new Promise((r) => setTimeout(() => r(null), 6000))])
      .then((u) => (u && typeof u.me === 'function' ? u.me() : null))
      .then((me) => { const first = me && me.name ? String(me.name).trim().split(/\s+/)[0] : ''; if (alive && first) setName((v) => v || first.slice(0, 30)); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  const saveName = () => setProfile({ name: name.trim().slice(0, 30) });
  const next = () => setStep((s) => Math.min(N - 1, s + 1));
  const finish = (skipAll) => {
    saveName();
    if (!skipAll) {
      const b = parseAmount(budget);
      if (b) setProfile({ budget: b });
    }
    if (doImport && hasSeed() && !meta().seedImported) importSeed();
    if (!meta().mascot.kind && kind) setMascot({ kind });
    setMeta({ onboarded: true });
    const k = meta().mascot.kind;
    const who = name.trim();
    if (k) setTimeout(() => celebrate({ title: who ? `¡${MASCOTS[k].she ? 'Encantada' : 'Encantado'}, ${who}!` : `¡Hola! Soy ${MASCOTS[k].name}`, text: `${who ? `Soy ${MASCOTS[k].name}. ` : ''}«${MASCOTS[k].quote}» Cada día te dejo una frase aquí, en Mi mes.`, expr: 'happy', primary: { label: 'Vamos' } }), 300);
  };
  const toggleArr = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);

  const steps = [
    // 0 — welcome + name
    html`<div class="onb-body onb-hello" key="s0">
      <div class="onb-logo" dangerouslySetInnerHTML=${{ __html: LOGO }}></div>
      <div><p class="onb-brand">Rinde</p><h1>Tu día a día,<br/>más fácil.</h1></div>
      <p class="lead">Tu compra, tu menú y tus recetas en un solo sitio, con tres compañeros que te echan una mano.</p>
      <label class="field onb-name"><span>¿Cómo te llamas?</span>
        <input class="input" id="onb-name" autocomplete="given-name" maxlength="30" placeholder="Tu nombre (opcional)" value=${name} onInput=${(e) => setName(e.currentTarget.value)} onKeyDown=${(e) => { if (e.key === 'Enter') { saveName(); next(); } }} /></label>
    </div>`,
    // 1 — companion
    html`<div class="onb-body" key="s1">
      <h1>${name.trim() ? `${name.trim()}, elige` : 'Elige'} a tu compañero</h1>
      <p class="lead">Te acompañará cada día con una frase, ideas y ánimo. Desliza para conocerlos.</p>
      <${CompanionPicker} value=${kind} onChange=${setKind} />
      <button class="link" style="align-self:center" onClick=${() => { setKind(null); setMascot({ kind: null }); next(); }}>Prefiero usar la app sin compañero</button>
    </div>`,
    // 2 — household
    html`<div class="onb-body" key="s2">
      <h1>Tu casa</h1>
      <p class="lead">Para ajustar raciones y saber si vas bien de gasto.</p>
      <div class="card"><div class="row-flex"><${Em} n="casa" s=${34} /><b style="flex:1">Personas en casa</b><${Stepper} value=${p.people} min=${1} max=${10} onChange=${(v) => setProfile({ people: v })} label=${(v) => `${v} ${v === 1 ? 'persona' : 'personas'}`} /></div></div>
      <div class="card"><label class="field"><span>¿Cuánto quieres gastar al mes? (opcional)</span>
        <input class="input" id="onb-budget" inputmode="decimal" placeholder=${'Por ejemplo, ' + suggestedBudget() + ' €'} value=${budget} onInput=${(e) => setBudget(e.currentTarget.value)} /></label>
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
      ${!hasSeed() ? html`<p class="lead">Rinde aprende de tus tickets: lo que gastas cada mes, lo que suele quedar en tu despensa y cuándo sube un precio.</p>`
        : !m.seedImported ? html`<p class="lead">Tu app anterior, Compra mensual, tenía tus dos pedidos de Dia. Puedo traerlos para empezar con tu historial real.</p>
      <button class=${'pick' + (doImport ? ' on' : '')} style="padding:16px" onClick=${() => setDoImport(!doImport)} aria-pressed=${doImport}>
        <${Em} n="ticket" s=${46} />
        <div style="flex:1"><b>Traer mis compras de Dia</b><div class="muted" style="font-size:13.5px;margin-top:2px">${seed.tickets} compras (octubre y noviembre de 2026) · ${seed.lines} productos · ${money(seed.total)} · y el menú de octubre</div></div>
        <span class=${'check' + (doImport ? ' on' : '')}><${Icon} n="check" s=${17} w=${3} /></span></button>
      <p class="faint" style="font-size:13px">Con ellas verás tu gasto mes a mes, cómo cambian los precios de lo que repites y qué puede quedar en tu despensa.</p>` : html`<p class="lead">Tus compras de la app anterior ya están aquí.</p>`}
      <div class="card flat"><div class="row-flex" style="align-items:flex-start"><${Em} n="camara" s=${34} /><div><b>${hasSeed() ? 'Y a partir de ahora' : 'Añadir una compra'}</b><p class="muted" style="font-size:14px;margin-top:3px">Haz una foto al ticket, sube la factura en PDF o añade la compra a mano. Revisas lo leído antes de guardarlo.</p></div></div></div>
    </div>`,
  ];
  const cta = step === 0 ? (name.trim() ? `¡Hola, ${name.trim()}! Empezar` : 'Empezar') : step === 1 ? (kind ? `Elegir a ${MASCOTS[kind].name}` : 'Continuar') : step < N - 1 ? 'Continuar' : 'Entrar en Rinde';
  return html`<div class="onb" role="dialog" aria-label="Bienvenida">
    <div class="onb-top">
      ${step > 0 ? html`<button class="icon-btn flat" aria-label="Atrás" onClick=${() => setStep(step - 1)}><${Icon} n="back" /></button>` : html`<span style="width:40px"></span>`}
      <div class="onb-dots">${Array.from({ length: N }, (_, i) => html`<i class=${i <= step ? 'on' : ''}></i>`)}</div>
      <button class="link" onClick=${() => finish(true)}>Saltar</button>
    </div>
    ${steps[step]}
    <div class="onb-foot">
      <button class="btn block" onClick=${() => { if (step === 0) saveName(); if (step === 1 && kind) setMascot({ kind }); if (step < N - 1) next(); else finish(false); }}>${cta}</button>
    </div>
  </div>`;
}
