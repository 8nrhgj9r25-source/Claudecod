// Rinde — what the companion says. Short, kind, contextual, never guilt-inducing, never nagging.
import { meta } from '../core/store.js';
import { hour, money } from '../core/util.js';

const pick = (arr, seed = new Date().getDate()) => arr[Math.abs(seed) % arr.length];

/** Returns { text, expr } for a context, in the voice of the chosen companion. */
export function say(ctx, d = {}) {
  const k = meta().mascot.kind || 'brote';
  const L = LINES[ctx] || LINES.hello;
  const lines = L[k] || L.brote;
  const text = typeof lines === 'function' ? lines(d) : pick(lines, d.seed);
  return { text: typeof text === 'function' ? text(d) : text, expr: (EXPR[ctx] || {})[k] || 'happy' };
}
const EXPR = {
  hello: { brote: 'happy', mochi: 'happy', oli: 'wink' }, cookNow: { brote: 'happy', mochi: 'curious', oli: 'happy' },
  cooked: { brote: 'celebrate', mochi: 'celebrate', oli: 'cheer' }, saved: { brote: 'cheer', mochi: 'happy', oli: 'celebrate' },
  back: { brote: 'calm', mochi: 'calm', oli: 'calm' }, useSoon: { brote: 'curious', mochi: 'curious', oli: 'think' },
  level: { brote: 'celebrate', mochi: 'celebrate', oli: 'celebrate' }, challenge: { brote: 'celebrate', mochi: 'celebrate', oli: 'celebrate' },
  purchase: { brote: 'happy', mochi: 'happy', oli: 'wink' }, plan: { brote: 'calm', mochi: 'happy', oli: 'wink' }, empty: { brote: 'calm', mochi: 'curious', oli: 'think' },
  tap: { brote: 'calm', mochi: 'wink', oli: 'wink' }, night: { brote: 'sleep', mochi: 'sleep', oli: 'sleep' }, budget: { brote: 'calm', mochi: 'think', oli: 'think' },
};
const LINES = {
  hello: {
    brote: [() => (hour() < 13 ? '¡Buenos días! Vamos a sacarle partido a lo que hay en casa.' : '¡Hola! Hoy también podemos aprovecharlo todo.'), 'Qué bien verte. ¿Miramos qué se puede cocinar hoy?'],
    mochi: ['¡Hola! Tengo curiosidad por lo que vamos a cocinar hoy.', '¿Probamos algo nuevo esta semana?'],
    oli: ['¡Hola! He estado mirando tus precios: todo en orden.', 'Hoy toca decidir bien y gastar lo justo.'],
  },
  cookNow: {
    brote: (d) => `Hoy puedes preparar ${d.name} sin comprar nada más.`,
    mochi: (d) => `¿Y si hoy hacemos ${d.name}? Tienes todo lo necesario.`,
    oli: (d) => `${d.name}: cero euros extra, todo está ya en tu despensa.`,
  },
  useSoon: {
    brote: (d) => `¿Te apetece aprovechar ${d.name}? Hay ${d.n} recetas que lo usan con lo que tienes.`,
    mochi: (d) => `${d.name} pide ser cocinado pronto. Tengo ${d.n} ideas.`,
    oli: (d) => `Si usamos ${d.name} estos días, no se tira nada. ${d.n} recetas lo aprovechan.`,
  },
  cooked: {
    brote: ['¡Qué buena pinta! Ya tienes una nueva receta en tu repertorio.', '¡Bien aprovechado! Así da gusto.'],
    mochi: ['¡Qué buena pinta! Esta va directa a tu repertorio.', '¡Mmm! Otra receta conquistada.'],
    oli: ['¡Bien hecho! Cocinar en casa es la mejor forma de ahorrar.', '¡Hecho! Y sin gastos de más.'],
  },
  saved: {
    brote: (d) => `¡Bien visto! Esta compra te ha ahorrado ${money(d.amount)} en ofertas.`,
    mochi: (d) => `¡Genial! Has ahorrado ${money(d.amount)} esta vez.`,
    oli: (d) => `¡Bien visto! Esta vez has conseguido ahorrar ${money(d.amount)} en tu compra.`,
  },
  purchase: {
    brote: ['Compra guardada. Ya está todo en tu despensa.', 'Listo. Ahora veamos qué cocinar con esto.'],
    mochi: ['¡Compra guardada! Ya estoy pensando recetas.', 'Perfecto, la despensa está al día.'],
    oli: ['Compra guardada. Ya puedo comparar sus precios con los de antes.', 'Anotado. Vigilaré esos precios por ti.'],
  },
  back: {
    brote: ['Qué alegría verte de nuevo. Sigo aquí, sin prisa.', 'Hola de nuevo. Lo tenemos todo donde lo dejaste.'],
    mochi: ['¡Has vuelto! Te guardé un par de ideas.', 'Hola otra vez. ¿Cocinamos algo rico?'],
    oli: ['¡Hola de nuevo! Todo sigue en orden.', 'Bienvenido de vuelta. Retomamos cuando quieras.'],
  },
  plan: {
    brote: ['Menú listo. Lo más fresco va primero, para que no se pase nada.', 'Semana organizada. Ya puedes olvidarte de improvisar.'],
    mochi: ['¡Menú listo! He mezclado clásicos con alguna sorpresa.', 'Semana planificada. Qué ganas de probarlo todo.'],
    oli: ['Menú listo, usando primero lo que ya tienes.', 'Plan hecho: menos compras de última hora.'],
  },
  level: {
    brote: (d) => `¡Nivel ${d.level}! Mi huerto crece contigo.`,
    mochi: (d) => `¡Nivel ${d.level}! Mi cocinita tiene algo nuevo.`,
    oli: (d) => `¡Nivel ${d.level}! Mi refugio tiene un tesoro más.`,
  },
  challenge: {
    brote: (d) => `¡Reto completado: ${d.name}! Lo has hecho genial.`,
    mochi: (d) => `¡${d.name}, conseguido! Qué bien lo has hecho.`,
    oli: (d) => `¡Reto superado: ${d.name}! Brillante.`,
  },
  empty: {
    brote: ['Cuando registres tu primera compra, te enseñaré cómo aprovecharla.', 'Empecemos poco a poco: una compra, una receta.'],
    mochi: ['Todavía no hay nada por aquí. ¡Empecemos!', 'En cuanto haya datos, empiezo a buscar ideas.'],
    oli: ['Sin datos aún. Con tu primer ticket ya puedo vigilar precios.', 'Registra una compra y empiezo a buscar ahorros.'],
  },
  tap: {
    brote: ['Me gusta este rincón.', '¿Sabías que los tallos del brócoli también se comen?', 'Lo de temporada sabe mejor y suele costar menos.', 'El pan duro es el principio de unas buenas torrijas.'],
    mochi: ['¡Miau! ¿Cocinamos?', 'Hoy me apetece algo con queso.', 'Guarda las recetas que te gusten con el corazón.', 'Un poco de comino cambia un plato entero.'],
    oli: ['Fíjate en el precio por kilo, no en el del paquete.', 'La marca blanca a veces es la misma fábrica.', 'Un pequeño ahorro cada semana es mucho al año.', 'Cambiar de súper solo compensa si el ahorro es grande.'],
  },
  budget: {
    brote: (d) => `Te quedan ${money(d.left)} este mes. Con la despensa llegamos bien.`,
    mochi: (d) => `Quedan ${money(d.left)}. Hay recetas ricas sin comprar nada.`,
    oli: (d) => `Margen de ${money(d.left)} hasta fin de mes. Vamos a cuidarlo.`,
  },
  night: { brote: ['Buenas noches. Mañana seguimos.'], mochi: ['Zzz… mañana más recetas.'], oli: ['Buenas noches. Los precios también descansan.'] },
};
export const mascotOn = () => { const m = meta().mascot; return !!(m.kind && m.visible !== false); };
export const messagesOn = () => mascotOn() && meta().mascot.messages !== false;
