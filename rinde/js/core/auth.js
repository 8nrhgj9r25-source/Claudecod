// Rinde — sign-in with a one-time code (phone or e-mail), ready for a real provider.
//
// Nothing here pretends: with no provider connected, requestCode() answers { ok: false, error: 'not_configured' }
// and the welcome tells the person so and lets them continue without an account (their data stays on the device).
//
// To connect a provider, call configureAuth() once at start-up with an object implementing:
//   requestCode({ channel: 'phone' | 'email', to })        → { ok: true, resendIn?: seconds } | { ok: false, error }
//   verifyCode({ channel, to, code })                      → { ok: true, user: { id, phone?, email? } } | { ok: false, error, attemptsLeft? }
//   signOut()                                              → void
// error codes understood by the screens: 'invalid_code', 'expired', 'too_many', 'blocked', 'network', 'not_configured'
//
// Typical choices: Firebase Authentication (phone + e-mail link), Supabase Auth (OTP by SMS or e-mail),
// or your own backend with Twilio Verify. The SMS/e-mail sending always happens on the provider's servers:
// the keys never live in this app.
let provider = null;

export function configureAuth(p) { provider = p && typeof p.requestCode === 'function' && typeof p.verifyCode === 'function' ? p : null; }
export const authAvailable = () => !!provider;
export const authProviderName = () => (provider && provider.name) || null;

export async function requestCode({ channel, to }) {
  if (!provider) return { ok: false, error: 'not_configured' };
  try { return (await provider.requestCode({ channel, to })) || { ok: false, error: 'network' }; } catch (_) { return { ok: false, error: 'network' }; }
}
export async function verifyCode({ channel, to, code }) {
  if (!provider) return { ok: false, error: 'not_configured' };
  try { return (await provider.verifyCode({ channel, to, code })) || { ok: false, error: 'network' }; } catch (_) { return { ok: false, error: 'network' }; }
}
export async function signOut() { try { provider && provider.signOut && (await provider.signOut()); } catch (_) {} }

// ------------------------------------------------------------------ validation (real, local)
export const DIAL_CODES = [
  ['+34', 'España'], ['+351', 'Portugal'], ['+33', 'Francia'], ['+39', 'Italia'], ['+49', 'Alemania'], ['+44', 'Reino Unido'],
  ['+1', 'EE. UU. y Canadá'], ['+52', 'México'], ['+53', 'Cuba'], ['+54', 'Argentina'], ['+57', 'Colombia'], ['+58', 'Venezuela'],
  ['+51', 'Perú'], ['+56', 'Chile'], ['+593', 'Ecuador'], ['+591', 'Bolivia'], ['+598', 'Uruguay'], ['+595', 'Paraguay'], ['+1809', 'Rep. Dominicana'],
  ['+40', 'Rumanía'], ['+212', 'Marruecos'],
];
export const digitsOnly = (s) => String(s || '').replace(/\D+/g, '');
/** null when valid, otherwise the message to show */
export function phoneError(dial, raw) {
  const d = digitsOnly(raw);
  if (!d) return 'Escribe tu número de teléfono.';
  if (dial === '+34') {
    if (d.length !== 9) return 'Un móvil de España tiene 9 cifras.';
    if (!/^[67]/.test(d)) return 'Los móviles de España empiezan por 6 o 7.';
    return null;
  }
  if (d.length < 6 || d.length > 14) return 'Revisa el número: parece demasiado corto o largo.';
  return null;
}
const EMAIL = /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/;
export function emailError(raw) {
  const v = String(raw || '').trim();
  if (!v) return 'Escribe tu correo electrónico.';
  if (!EMAIL.test(v)) return 'Revisa el correo: falta algo (por ejemplo, la @ o el dominio).';
  return null;
}
export const fullPhone = (dial, raw) => dial + digitsOnly(raw);
export const AUTH_ERRORS = {
  not_configured: 'Aún no podemos enviar códigos: el registro con cuenta todavía no está conectado en esta versión. Puedes continuar sin cuenta; tus datos se guardan en este dispositivo.',
  network: 'No hay conexión con el servicio de verificación. Revisa tu conexión e inténtalo de nuevo.',
  invalid_code: 'El código no es correcto.',
  expired: 'El código ha caducado. Pide uno nuevo.',
  too_many: 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
  blocked: 'No podemos enviar códigos a este destino. Prueba con otro.',
};
