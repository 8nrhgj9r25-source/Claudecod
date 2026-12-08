// Rinde — where the app runs: the web/PWA or the iPhone app (a Capacitor shell). In the iPhone build the
// native shell injects window.Capacitor and vendor/capacitor.js adds Capacitor's plugin registry; on the web
// every helper here is a no-op or answers false, so callers keep their web behaviour.
const cap = () => (typeof window !== 'undefined' && window.Capacitor) || null;

export const isNative = () => { const c = cap(); return !!(c && typeof c.isNativePlatform === 'function' && c.isNativePlatform()); };

const proxies = {};
/** a plugin compiled into the iPhone app, or null (web, or a plugin this build does not include) */
function plugin(name) {
  if (!isNative()) return null;
  const c = cap();
  if (!Array.isArray(c.PluginHeaders) || !c.PluginHeaders.some((h) => h && h.name === name)) return null;
  if (!proxies[name]) {
    // Capacitor's registry when vendor/capacitor.js is there; otherwise the plugin object iOS injects itself
    proxies[name] = typeof c.registerPlugin === 'function' ? c.registerPlugin(name) : (c.Plugins && c.Plugins[name]) || null;
  }
  return proxies[name];
}
function call(name, method, opts) {
  try {
    const p = plugin(name);
    if (!p) return Promise.reject(Object.assign(new Error(`${name} no está disponible`), { code: 'UNAVAILABLE' }));
    return Promise.resolve(p[method](opts || {}));
  } catch (e) { return Promise.reject(e); }
}
const cancelled = (e) => /cancel/i.test(String((e && (e.message || e.errorMessage)) || e));

/** Taptic Engine: 'light' for taps (ticking a product), 'medium', 'success' for achievements */
export function haptic(kind = 'light') {
  if (!isNative()) return;
  const [method, opts] = kind === 'success' ? ['notification', { type: 'SUCCESS' }] : ['impact', { style: kind === 'medium' ? 'MEDIUM' : 'LIGHT' }];
  call('Haptics', method, opts).catch(() => {});
}

/** status bar text colour that follows the app theme. The opening screen is light green in both themes,
 *  so it keeps dark text until the splash has left. */
let barDark = null, barWant = false, barTimer = 0;
function setBar(dark) {
  if (barDark === dark) return;
  barDark = dark;
  call('StatusBar', 'setStyle', { style: dark ? 'DARK' : 'LIGHT' }).catch(() => { barDark = null; });
}
export function statusBar(dark) {
  if (!isNative()) return;
  barWant = !!dark;
  clearTimeout(barTimer);
  if (document.getElementById('splash')) { setBar(false); barTimer = setTimeout(() => statusBar(barWant), 300); return; }
  setBar(barWant);
}

/** iOS share sheet with a text (recipes). Resolves true when the sheet was shown, false when not available. */
export async function shareText({ title, text }) {
  if (!plugin('Share')) return false;
  try { await call('Share', 'share', { title, text, dialogTitle: title }); } catch (e) { if (!cancelled(e)) throw e; }
  return true;
}

/** Writes a file in the app's cache and opens the share sheet (Guardar en Archivos, AirDrop, Mail…). */
export async function shareFile({ name, data, title }) {
  if (!plugin('Share') || !plugin('Filesystem')) return false;
  const { uri } = await call('Filesystem', 'writeFile', { path: name, data, directory: 'CACHE', encoding: 'utf8' });
  try { await call('Share', 'share', { title, files: [uri], dialogTitle: title }); } catch (e) { if (!cancelled(e)) throw e; }
  return true;
}
