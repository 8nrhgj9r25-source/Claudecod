// Rinde — plans and in-app purchases, ready for the App Store (StoreKit) without charging anything today.
//
// Rinde is free. The plan screen shows the free plan, and a paid plan only when real products exist:
// products come from a connected store provider with the price the store gives (never a made-up price).
// On iPhone, digital subscriptions must be sold through Apple's In-App Purchase (App Store guideline 3.1.1):
// connect a StoreKit plugin (for example RevenueCat's Capacitor SDK or cordova-plugin-purchase) with
// configurePayments() and create the products in App Store Connect after signing the Paid Apps agreement.
//
// Provider interface:
//   products()            → [{ id, title, description, price: '4,99 €', period: 'mes' | 'año' | null }]
//   purchase(productId)   → { ok: true, plan } | { ok: false, error: 'cancelled' | 'failed' | 'not_configured' }
//   restore()             → { ok: true, plan } | { ok: false, error }
let provider = null;
export function configurePayments(p) { provider = p && typeof p.products === 'function' ? p : null; }
export const paymentsAvailable = () => !!provider;

export async function listProducts() {
  if (!provider) return [];
  try { const list = await provider.products(); return Array.isArray(list) ? list.filter((x) => x && x.id && x.price) : []; } catch (_) { return []; }
}
export async function purchase(id) {
  if (!provider) return { ok: false, error: 'not_configured' };
  try { return (await provider.purchase(id)) || { ok: false, error: 'failed' }; } catch (_) { return { ok: false, error: 'failed' }; }
}
export async function restorePurchases() {
  if (!provider) return { ok: false, error: 'not_configured' };
  try { return (await provider.restore()) || { ok: false, error: 'failed' }; } catch (_) { return { ok: false, error: 'failed' }; }
}
/** What the free plan includes today: every feature of the app. */
export const FREE_FEATURES = [
  'Tu compañero y su frase de cada día',
  'Escanear tickets y registrar compras',
  'Despensa, lista de la compra y precios',
  'Recetas según tus gustos y menú semanal',
  'Análisis de tu presupuesto mes a mes',
];
