// Rinde — settings, notices and credits.
import { html, useState } from '../h.js';
import { Screen, Em, EmTile, Icon, Tag, Sheet, Switch, Stepper, Mascot, Notice, Confirm, Actions } from '../kit.js';
import { CompanionPicker } from './onboarding.js';
import { LOGO } from '../icons.js';
import { NameSheet } from './mes.js';
import { push, go, openSheet, closeSheet, toast, back } from '../nav.js';
import { S, meta, setMeta, setProfile, setSettings, setMascot, setGame, exportData, importData, resetAll, all, patch, put } from '../../core/store.js';
import { money, relDays, today } from '../../core/util.js';
import { STORES, DIETS, DISLIKE_OPTIONS, INGREDIENTS, DEFAULT_STAPLES } from '../../data/catalog.js';
import { MASCOTS } from '../../mascot/art.js';
import { importSeed, seedSummary, hasSeed } from '../../domain/purchases.js';
import { isNative, shareFile } from '../../core/platform.js';

// public pages (GitHub Pages). The App Store listing points to the same two addresses.
export const PRIVACY_URL = 'https://8nrhgj9r25-source.github.io/Claudecod/rinde/privacidad.html';
export const SUPPORT_URL = 'https://8nrhgj9r25-source.github.io/Claudecod/rinde/soporte.html';
const openPage = (url) => { try { window.open(url, '_blank', 'noopener'); } catch (_) { location.href = url; } };
import { noticesList, refreshNotices } from '../../domain/insights.js';
import { BudgetSheet } from './mes.js';
import { PHOTO_CREDITS } from '../../data/photo-credits.js';
import { getRecipe } from '../../domain/kitchen.js';
import { cloudStatus } from '../../core/db.js';

const Row = ({ icon, em, title, sub, right, onClick }) => html`<${onClick ? 'button' : 'div'} class="li" onClick=${onClick}>
  ${em ? html`<${EmTile} n=${em} s=${24} />` : html`<span class="em-tile"><${Icon} n=${icon} /></span>`}
  <div class="li-main"><div class="li-title">${title}</div>${sub ? html`<div class="li-sub">${sub}</div>` : null}</div>${right !== undefined ? right : onClick ? html`<${Icon} n="right" className="chev" />` : null}</${onClick ? 'button' : 'div'}>`;

function CompanionSheet() {
  const [k, setK] = useState(meta().mascot.kind || 'oli');
  return html`<${Sheet} title="Tu compañero" foot=${html`<button class="btn block" onClick=${() => { setMascot({ kind: k, visible: true }); closeSheet(); toast(`${MASCOTS[k].name} te acompaña`); }}>Elegir a ${MASCOTS[k].name}</button>`}>
    <${CompanionPicker} value=${k} onChange=${setK} />
  </${Sheet}>`;
}

function StaplesSheet() {
  const [sel, setSel] = useState(new Set(meta().profile.staples || []));
  const cands = INGREDIENTS.filter((i) => i.cat === 'despensa' || DEFAULT_STAPLES.includes(i.key));
  return html`<${Sheet} title="Básicos que siempre tienes" foot=${html`<button class="btn" onClick=${() => { setProfile({ staples: [...sel] }); closeSheet(); }}>Guardar</button>`}>
    <p class="muted" style="font-size:14px;margin-bottom:10px">No hace falta registrarlos: las recetas cuentan con ellos.</p>
    <div class="chips wrap" style="padding:0">${cands.map((i) => html`<button class=${'chip' + (sel.has(i.key) ? ' on' : '')} onClick=${() => { const n = new Set(sel); n.has(i.key) ? n.delete(i.key) : n.add(i.key); setSel(n); }}><${Em} n=${i.emoji} s=${20} />${i.name}</button>`)}</div>
  </${Sheet}>`;
}
function ImportSheet() {
  const [err, setErr] = useState('');
  return html`<${Sheet} title="Importar una copia">
    <p class="muted" style="font-size:14px">Elige un archivo de copia de Rinde (.json). Sustituirá los datos actuales.</p>
    <label class="btn block mt-m" style="position:relative"><${Icon} n="upload" />Elegir archivo<input type="file" accept="application/json,.json" style="position:absolute;inset:0;opacity:0" onChange=${async (e) => {
      const f = e.currentTarget.files[0]; if (!f) return;
      try { await importData(JSON.parse(await f.text())); closeSheet(); toast('Copia importada'); } catch (x) { setErr(x.message || 'El archivo no es válido.'); }
    }} /></label>
    ${err ? html`<div class="mt-m"><${Notice} kind="warn" icon="alert">${err}</${Notice}></div>` : null}
  </${Sheet}>`;
}
async function doExport() {
  const data = JSON.stringify(exportData());
  const name = `rinde-copia-${today()}.json`;
  if (isNative()) { // iPhone app: share sheet → Guardar en Archivos, AirDrop, Mail…
    try { if (await shareFile({ name, data, title: 'Copia de Rinde' })) return; } catch (_) { /* fall back to the web ways below */ }
  }
  try {
    const c = window.claude;
    const d = c && typeof c.use === 'function' ? await Promise.race([c.use('downloads'), new Promise((r) => setTimeout(() => r(null), 3000))]) : null;
    if (d) { await d.save({ filename: name, data }); toast('Copia preparada para descargar'); return; }
  } catch (e) { if (e && e.code === 'cancelled') return; }
  try {
    const file = new File([data], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { await navigator.share({ files: [file], title: 'Copia de Rinde' }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  try {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
    toast('Copia descargada');
  } catch (_) {
    try { await navigator.clipboard.writeText(data); toast('Copia copiada al portapapeles'); } catch (__) { toast('No se puede exportar desde esta vista'); }
  }
}

export function SettingsScreen() {
  const m = meta();
  const p = m.profile, st = m.settings, mc = m.mascot;
  const n = st.notifications;
  const toggleArr = (arr, v) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const setN = (x) => setSettings({ notifications: { ...n, ...x } });
  const seed = seedSummary();
  const storage = S.storage === 'cloud' ? 'En tu cuenta de Claude y en este dispositivo' : S.storage === 'memory' ? 'Este navegador no permite guardar' : 'Solo en este dispositivo';
  const notifSupported = typeof Notification !== 'undefined';
  return html`<${Screen} title="Ajustes">
    <div class="g-title">Tu casa</div>
    <div class="group" style="margin:0 var(--gutter)">
      <${Row} em="corazon" title="Tu nombre" sub=${p.name ? p.name : 'Para saludarte cada día'} onClick=${() => openSheet(NameSheet)} />
      <${Row} em="casa" title="Personas" right=${html`<${Stepper} value=${p.people} min=${1} max=${10} onChange=${(v) => setProfile({ people: v })} />`} />
      <${Row} em="hucha" title="Presupuesto mensual" sub=${p.budget ? money(p.budget) : 'Sin presupuesto'} onClick=${() => openSheet(BudgetSheet)} />
      <${Row} em="sal" title="Básicos de despensa" sub=${`${(p.staples || []).length} básicos que siempre tienes`} onClick=${() => openSheet(StaplesSheet)} />
    </div>
    <div class="pad mt-m"><p class="muted" style="font-size:13px;margin-bottom:8px">Supermercados habituales</p><div class="chips wrap" style="padding:0">${STORES.filter((s) => s !== 'Otro').map((s) => html`<button class=${'chip' + (p.stores.includes(s) ? ' on' : '')} onClick=${() => setProfile({ stores: toggleArr(p.stores, s) })}>${s}</button>`)}</div></div>

    <div class="g-title mt-m">Ahorro</div>
    <div class="group" style="margin:0 var(--gutter)">
      <${Row} em="hucha" title="Modo ahorro" sub="Prioriza recetas y menús económicos" right=${html`<${Switch} on=${!!p.saveMode} onChange=${(v) => setProfile({ saveMode: v })} label="Modo ahorro" />`} />
      <div class="li"><${EmTile} n="tienda" s=${24} /><div class="li-main"><div class="li-title">Cambiar de súper compensa desde</div><div class="li-sub">Por debajo de esa diferencia, no lo destacamos</div>
        <div class="chips" style="padding:0;margin-top:8px">${[1, 2, 5].map((v) => html`<button class=${'chip' + (st.minSaving === v ? ' on' : '')} aria-pressed=${st.minSaving === v} onClick=${() => setSettings({ minSaving: v })}>${v} €</button>`)}</div></div></div>
      <${Row} em="hoja" title="Ideas para gastar menos" onClick=${() => push('ahorro')} />
    </div>
    <div class="g-title mt-m">Cocina</div>
    <div class="pad"><p class="muted" style="font-size:13px;margin-bottom:8px">Cómo comes</p><div class="chips wrap" style="padding:0">${DIETS.map(([v, l]) => html`<button class=${'chip' + (p.diet === v ? ' on' : '')} onClick=${() => setProfile({ diet: v })}>${l}</button>`)}</div>
      <p class="muted" style="font-size:13px;margin:14px 0 8px">Prefieres evitar</p><div class="chips wrap" style="padding:0">${DISLIKE_OPTIONS.map(([v, l]) => html`<button class=${'chip' + (p.dislikes.includes(v) ? ' on' : '')} onClick=${() => setProfile({ dislikes: toggleArr(p.dislikes, v) })}>${l}</button>`)}</div>
      <p class="muted" style="font-size:13px;margin:14px 0 8px">Tiempo para cocinar</p><div class="chips wrap" style="padding:0">${[['rapido', 'Poco'], ['normal', 'Normal'], ['disfruto', 'Sin prisa']].map(([v, l]) => html`<button class=${'chip' + (p.cookTime === v ? ' on' : '')} onClick=${() => setProfile({ cookTime: v })}>${l}</button>`)}</div></div>

    <div class="g-title mt-m">Compañero</div>
    <div class="pad"><button class="card press row-flex" style="width:100%;text-align:left;gap:12px;padding:10px 14px 10px 8px" onClick=${() => openSheet(CompanionSheet)}>
      ${mc.kind ? html`<${Mascot} kind=${mc.kind} expr="happy" still size=${76} /><div style="flex:1;min-width:0"><b style="font-size:17px">${MASCOTS[mc.kind].name}</b><div class="muted" style="font-size:13.5px">${MASCOTS[mc.kind].traits.join(' · ')}</div><div class="link" style="padding:4px 0 0;font-size:13.5px">Cambiar de compañero</div></div>`
        : html`<${Em} n="regalo" s=${44} /><div style="flex:1"><b>Sin compañero</b><div class="muted" style="font-size:13.5px">Elige a Oli, Monchi o Brote cuando quieras</div></div>`}
      <${Icon} n="right" className="chev" /></button>
      ${mc.kind ? html`<button class="link mt-s" onClick=${() => setMascot({ kind: null })}>Usar la app sin compañero</button>` : null}</div>
    ${mc.kind ? html`<div class="group mt-m" style="margin:12px var(--gutter) 0">
      <${Row} icon="eye" title="Mostrar a ${MASCOTS[mc.kind].name}" right=${html`<${Switch} on=${mc.visible !== false} onChange=${(v) => setMascot({ visible: v })} label="Mostrar mascota" />`} />
      <${Row} icon="sparkle" title="Mensajes y consejos" sub="Aparece de vez en cuando, nunca insiste" right=${html`<${Switch} on=${mc.messages !== false} onChange=${(v) => setMascot({ messages: v })} label="Mensajes" />`} />
      <${Row} icon="play" title="Animaciones" right=${html`<${Switch} on=${mc.animations !== false} onChange=${(v) => setMascot({ animations: v })} label="Animaciones" />`} />
      <${Row} em="hoja" title="Su rincón" onClick=${() => push('space')} />
    </div>` : null}
    <div class="group mt-m" style="margin:12px var(--gutter) 0"><${Row} em="trofeo" title="Retos y hojas" sub="Una capa de juego opcional" right=${html`<${Switch} on=${m.game.enabled !== false} onChange=${(v) => setGame({ enabled: v })} label="Retos y hojas" />`} /></div>

    <div class="g-title mt-m">Avisos</div>
    <div class="group" style="margin:0 var(--gutter)">
      <${Row} icon="bell" title="Avisos dentro de la app" sub="Como mucho 3 al día" right=${html`<${Switch} on=${n.enabled} onChange=${(v) => setN({ enabled: v })} label="Avisos" />`} />
      ${n.enabled ? [['recetas', 'Recetas que puedes hacer'], ['aprovechar', 'Cosas que conviene usar'], ['ahorro', 'Ahorro y precios'], ['menu', 'Menú y próxima compra'], ['retos', 'Retos']].map(([k, l]) => html`<${Row} icon="check" title=${l} right=${html`<${Switch} on=${n.types[k] !== false} onChange=${(v) => setN({ types: { ...n.types, [k]: v } })} label=${l} />`} />`) : null}
      ${n.enabled ? html`<${Row} icon="moon" title="Silencio de 22:00 a 8:00" sub="Sin avisos nuevos por la noche" right=${html`<${Switch} on=${!!n.quiet} onChange=${(v) => setN({ quiet: v })} label="Silencio nocturno" />`} />` : null}
      ${n.enabled ? html`<${Row} icon="clock" title="Frecuencia" right=${html`<div class="chips" style="padding:0">${[['normal', 'Normal'], ['pocas', 'Pocas']].map(([v, l]) => html`<button class=${'chip' + (n.frequency === v ? ' on' : '')} onClick=${() => setN({ frequency: v })}>${l}</button>`)}</div>`} />` : null}
    </div>
    <div class="pad mt-s"><${Notice} icon="info">Los avisos se muestran al abrir la app${notifSupported ? '; los temporizadores de cocina usan notificaciones del sistema si las permites' : ''}. Para recibir avisos con la app cerrada haría falta un servidor, que esta versión no usa.
      ${notifSupported && Notification.permission === 'default' ? html`<br/><button class="link" style="padding:4px 0" onClick=${() => { try { Notification.requestPermission().then(() => setN({})); } catch (_) {} }}>Permitir notificaciones del sistema</button>` : null}</${Notice}></div>

    <div class="g-title mt-m">Apariencia</div>
    <div class="pad"><div class="chips wrap" style="padding:0">${[['system', 'Como el sistema'], ['light', 'Claro'], ['dark', 'Oscuro']].map(([v, l]) => html`<button class=${'chip' + (st.theme === v ? ' on' : '')} onClick=${() => setSettings({ theme: v })}><${Icon} n=${v === 'dark' ? 'moon' : v === 'light' ? 'sun' : 'eye'} s=${16} />${l}</button>`)}</div></div>

    <div class="g-title mt-m">Datos</div>
    <div class="group" style="margin:0 var(--gutter)">
      <${Row} icon="cloud" title="Dónde se guarda" sub=${storage} right=${null} />
      <${Row} icon="download" title="Exportar una copia" sub="Archivo con todos tus datos" onClick=${doExport} />
      <${Row} icon="upload" title="Importar una copia" onClick=${() => openSheet(ImportSheet)} />
      ${hasSeed() && !m.seedImported ? html`<${Row} em="ticket" title="Importar compras de Compra mensual" sub=${`${seed.tickets} compras de Dia · ${money(seed.total)}`} onClick=${() => { importSeed(); toast('Compras importadas'); }} />` : null}
      <${Row} icon="trash" title="Borrar todos los datos" onClick=${() => openSheet(Confirm, { title: '¿Borrar todo?', text: 'Se borrarán compras, despensa, lista, menú, recetas guardadas y progreso. No se puede deshacer: exporta una copia antes si la quieres.', confirm: 'Borrar todo', danger: true, onConfirm: async () => { await resetAll(true); go('mes'); toast('Datos borrados'); } })} />
    </div>
    <div class="g-title mt-m">Sobre Rinde</div>
    <div class="group" style="margin:0 var(--gutter)">
      <${Row} icon="info" title="Qué hace y qué no" onClick=${() => push('about')} />
      <${Row} icon="image" title="Créditos y licencias" onClick=${() => push('credits')} />
      <${Row} icon="lock" title="Privacidad" sub="Tus datos no salen de tu dispositivo" onClick=${() => openPage(PRIVACY_URL)} />
      <${Row} icon="hand" title="Ayuda y contacto" onClick=${() => openPage(SUPPORT_URL)} />
      <${Row} icon="sparkle" title="Ver la bienvenida otra vez" onClick=${() => setMeta({ onboarded: false })} />
    </div>
    <p class="foot-note">Rinde · tu compra, todo el mes</p>
  </${Screen}>`;
}

export function AboutScreen() {
  const items = [
    ['Tickets', isNative() ? 'Las fotos se leen con reconocimiento de texto en tu iPhone: no se envían a ningún sitio. Siempre revisas lo leído antes de guardar. Los PDF de compras online se leen por su texto.'
      : 'Las fotos se leen con Claude cuando la app se abre dentro de Claude, o con reconocimiento de texto en tu móvil en la app instalada. Siempre revisas lo leído antes de guardar. Los PDF de compras online se leen por su texto.'],
    ['Precios', 'Solo usamos precios de tus tickets y los que anotas tú. No hay conexión con supermercados ni ofertas en tiempo real: cuando una comparación no es posible, lo decimos.'],
    ['Despensa', 'Se estima a partir de lo que compras. Lo deducido aparece como «estimado» hasta que lo confirmas; nunca lo damos por seguro.'],
    ['Recetas', 'El coste es aproximado: con tus precios cuando los hay y con precios orientativos cuando no. No mostramos datos nutricionales porque no serían fiables.'],
    ['Avisos', 'Se muestran dentro de la app. Los avisos con la app cerrada necesitarían un servidor.'],
    ['Tus datos', isNative() ? 'Se guardan solo en tu iPhone. Sin cuentas, sin servidores, sin publicidad y sin analítica. Puedes exportarlos o borrarlos cuando quieras.'
      : 'Se guardan en tu dispositivo (y en tu cuenta de Claude si abres la app desde Claude). Puedes exportarlos o borrarlos cuando quieras.'],
  ];
  return html`<${Screen} title="Qué hace y qué no"><div class="pad stack">
    <div class="about-brand"><div class="about-logo" dangerouslySetInnerHTML=${{ __html: LOGO }}></div><div><b>Rinde</b><p class="muted">Tu día a día, más fácil. Con Oli, Monchi y Brote.</p></div></div>
    ${items.map(([t, d]) => html`<div class="card flat"><b>${t}</b><p class="muted" style="font-size:14.5px;margin-top:4px">${d}</p></div>`)}
    <button class="btn ghost block" onClick=${() => openPage(PRIVACY_URL)}><${Icon} n="lock" />Política de privacidad</button></div></${Screen}>`;
}

export function CreditsScreen() {
  const photos = Object.entries(PHOTO_CREDITS || {});
  return html`<${Screen} title="Créditos y licencias">
    <div class="pad stack">
      <div class="card flat"><b>Fotografías de recetas</b><p class="muted" style="font-size:14px;margin-top:4px">De Wikimedia Commons, con sus licencias libres. Recortadas y comprimidas para la app.</p></div>
    </div>
    <div class="group mt-m" style="margin:12px var(--gutter) 0">${photos.map(([slug, c]) => { const r = getRecipe(slug); return html`<div class="li noicon"><div class="li-main"><div class="li-title" style="font-size:14px">${r ? r.short || r.name : slug}</div><div class="li-sub">${c.author || 'Autor desconocido'} · ${c.license}${c.url ? html` · <a href=${c.url} target="_blank" rel="noopener" style="color:var(--sage-ink)">origen</a>` : ''}</div></div></div>`; })}</div>
    <div class="pad stack mt-m">
      <div class="card flat"><b>Ilustraciones 3D</b><p class="muted" style="font-size:14px;margin-top:4px">Fluent Emoji de Microsoft (licencia MIT).</p></div>
      <div class="card flat"><b>Mascotas</b><p class="muted" style="font-size:14px;margin-top:4px">Oli, Monchi y Brote son ilustraciones originales dibujadas para Rinde. El logo los reúne a los tres.</p></div>
      <div class="card flat"><b>Tipografías</b><p class="muted" style="font-size:14px;margin-top:4px">Gabarito y Figtree (SIL Open Font License).</p></div>
      <div class="card flat"><b>Software</b><p class="muted" style="font-size:14px;margin-top:4px">Preact (MIT), htm (Apache 2.0), Tesseract.js y su modelo de español (Apache 2.0), pdf.js (Apache 2.0).</p></div>
    </div>
  </${Screen}>`;
}

const GO = { pantry: () => go('compra', 'despensa'), recipes: () => go('recetas'), prices: () => go('compra', 'precios'), menu: () => go('menu'), list: () => go('compra', 'lista') };
export function NoticesScreen() {
  const list = noticesList();
  const open = (n) => { patch('notices', n.id, { read: true }); const a = n.action || {}; if (a.to === 'recipe') push('recipe', { id: a.id }); else if (a.to === 'product') push('product', { id: a.id }); else if (GO[a.to]) GO[a.to](); };
  return html`<${Screen} title="Avisos" right=${list.some((x) => !x.read) ? html`<button class="link" onClick=${() => list.forEach((x) => !x.read && patch('notices', x.id, { read: true }))}>Leídos</button>` : null}>
    ${list.length ? html`<div class="group" style="margin:0 var(--gutter)">${list.map((nt) => html`<button class="li" onClick=${() => open(nt)}><${EmTile} n=${nt.type === 'ahorro' ? 'hucha' : nt.type === 'aprovechar' ? 'reloj-arena' : nt.type === 'menu' ? 'calendario' : nt.type === 'retos' ? 'trofeo' : 'olla'} s=${24} />
      <div class="li-main"><div class="li-title" style=${nt.read ? 'font-weight:500' : ''}>${nt.title}</div><div class="li-sub">${nt.body}</div><div class="li-sub faint">${relDays(nt.date)}</div></div>${nt.read ? null : html`<span style="width:9px;height:9px;border-radius:50%;background:var(--terra-ink);flex:none"></span>`}</button>`)}</div>`
      : html`<div class="empty"><${Em} n="campana" s=${72} /><h3>Sin avisos</h3><p>Cuando haya algo útil (algo que aprovechar, un cambio de precio, ideas para tu compra) aparecerá aquí.</p></div>`}
    <p class="foot-note"><button class="link" onClick=${() => push('settings')}>Configurar avisos</button></p>
  </${Screen}>`;
}
