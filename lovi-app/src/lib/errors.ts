const MESSAGES: Record<string, string> = {
  not_authenticated: 'Tu sesión ha caducado. Vuelve a entrar.',
  no_space: 'No encontramos tu espacio. Recarga la app.',
  invite_invalid: 'Esta invitación no es válida.',
  invite_used: 'Esta invitación ya se ha usado.',
  invite_revoked: 'Esta invitación se anuló. Pide a tu pareja una nueva.',
  invite_expired: 'El enlace ha caducado (dura 24 horas). Pide uno nuevo.',
  code_invalid: 'El código no es válido o ha caducado (dura 1 hora).',
  self_invite: 'Es tu propia invitación: compártela con tu pareja.',
  already_linked: 'Ya tienes una pareja vinculada. Desvincúlate antes de unirte a otro espacio.',
  already_member: 'Ya compartís este espacio.',
  needs_archive_decision: 'Decide qué hacer con tus datos individuales antes de unirte.',
  too_many_attempts: 'Demasiados intentos. Espera unos minutos y vuelve a probar.',
  not_linked: 'Todavía no tienes una pareja vinculada.',
  own_mood: 'Ese estado es tuyo.',
  no_need: 'Tu pareja no ha pedido nada concreto.',
  own_alert: 'Esa alerta es tuya.',
  alert_closed: 'Esa alerta ya se cerró.',
  locked: 'Esta actividad ya está completada: las respuestas no cambian.',
  topic_not_shared: 'Este tema aún no lo habéis activado los dos.',
  missing_text: 'Escribe tu respuesta antes de enviarla.',
  missing_file: 'Falta el archivo de tu respuesta.',
  invalid_choice: 'Elige una opción.',
  invalid_timezone: 'Esa zona horaria no es válida.',
  invalid_date: 'La fecha no puede estar en el futuro.',
  not_found: 'Ese contenido ya no está disponible.',
  network: 'Sin conexión. Guardamos tu borrador para reintentarlo.',
  rate_limit: 'Has pedido demasiados correos seguidos. Espera un minuto.',
  invalid_email: 'Revisa el correo: parece que no es válido.',
  invalid_otp: 'El código del correo no es correcto o ha caducado.',
  empty_note: 'Escribe algo antes de guardar la nota.',
  note_too_long: 'La nota es demasiado larga (máximo 8.000 caracteres).',
  missing_title: 'Ponle un título.',
  invalid_title: 'Ponle un título (máximo 120 caracteres).',
  duplicate: 'Ya se había guardado. Vuelve atrás para verlo.',
  storage_full: 'No queda espacio en este navegador para guardar datos.',
  image_invalid: 'No hemos podido leer esa imagen. Prueba con otra.',
  too_long: 'Es demasiado largo.',
  forbidden: 'No tienes permiso para hacer eso.',
};

export class AppError extends Error {
  constructor(public code: string, message?: string) {
    super(message ?? code);
  }
}

export function errorCode(e: unknown): string {
  if (!e) return 'unknown';
  if (e instanceof AppError) return e.code;
  const anyE = e as { message?: string; code?: string; status?: number; name?: string };
  const msg = String(anyE.message ?? '');
  if (anyE.name === 'TypeError' && /fetch|network|load failed/i.test(msg)) return 'network';
  if (/Failed to fetch|NetworkError|Load failed|network/i.test(msg)) return 'network';
  if (/rate limit|too many/i.test(msg) && !/attempts/.test(msg)) return 'rate_limit';
  if (/invalid.*email/i.test(msg)) return 'invalid_email';
  if (/token has expired|otp|invalid token/i.test(msg)) return 'invalid_otp';
  const m = msg.match(/^([a-z_]+)$/) ?? msg.match(/\b(invite_[a-z]+|code_invalid|self_invite|already_[a-z]+|needs_archive_decision|too_many_attempts|not_[a-z]+|own_[a-z]+|no_[a-z]+|alert_closed|locked|topic_not_shared|missing_[a-z]+|invalid_[a-z]+)\b/);
  if (m) return m[1];
  return 'unknown';
}

export function errorMessage(e: unknown): string {
  const code = errorCode(e);
  return MESSAGES[code] ?? 'Algo no ha ido bien. Inténtalo de nuevo.';
}

export function isNetworkError(e: unknown) {
  return errorCode(e) === 'network';
}
