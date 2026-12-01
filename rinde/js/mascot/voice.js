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
  tap: { brote: 'joy', mochi: 'wink', oli: 'wink' }, night: { brote: 'sleep', mochi: 'sleep', oli: 'sleep' }, budget: { brote: 'calm', mochi: 'think', oli: 'think' },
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
    brote: ['¡Hola! Me alegra que pases por aquí.', '¿Sabías que los tallos del brócoli también se comen?', 'Lo de temporada sabe mejor y suele costar menos.', 'El pan duro es el principio de unas buenas torrijas.', 'Las hierbas aguantan más con los tallos en un vaso de agua.', 'Congelar a tiempo es aprovechar.', 'Jijí, me haces cosquillas en las hojas.'],
    mochi: ['¡Miau! ¿Cocinamos?', 'Hoy me apetece algo con queso.', 'Guarda las recetas que te gusten con el corazón.', 'Un poco de comino cambia un plato entero.', 'Un chorrito de limón despierta cualquier plato.', 'Prrr… me encanta que me hagas caso.', 'Tostar las especias un minuto multiplica su sabor.'],
    oli: ['Fíjate en el precio por kilo, no en el del paquete.', 'La marca blanca a veces sale de la misma fábrica.', 'Un pequeño ahorro cada semana es mucho al año.', 'Cambiar de súper solo compensa si el ahorro es grande.', 'Comprar con la lista hecha evita caprichos caros.', '¡Eh! Que estoy vigilando tus precios.', 'Los tamaños grandes no siempre salen más baratos por kilo.'],
  },
  budget: {
    brote: (d) => `Te quedan ${money(d.left)} este mes. Con la despensa llegamos bien.`,
    mochi: (d) => `Quedan ${money(d.left)}. Hay recetas ricas sin comprar nada.`,
    oli: (d) => `Margen de ${money(d.left)} hasta fin de mes. Vamos a cuidarlo.`,
  },
  night: { brote: ['Buenas noches. Mañana seguimos.'], mochi: ['Zzz… mañana más recetas.'], oli: ['Buenas noches. Los precios también descansan.'] },
};
// ---------------------------------------------------------------- phrase of the day
// One short line a day, in each companion's own voice. The order is shuffled per companion and walked day by
// day, so a phrase only comes back after all the others have been shown.
export const PHRASES = {
  oli: [
    'Lo que ya tienes en casa es tu mejor oferta.', 'Un buen plan vale más que cualquier oferta.', 'Ahorrar también es una forma de cuidarte.',
    'Fíjate en el precio por kilo: ahí se esconden las gangas.', 'Pequeños ahorros, grandes alegrías.', 'La disciplina es nuestro mejor ingrediente.',
    'Quien planifica no improvisa en la caja.', 'Comprar con calma es comprar mejor.', 'La lista de la compra es mi mapa del tesoro.',
    'Si lo apuntas, no se te escapa.', 'Una buena decisión hoy, un mes más tranquilo.', 'Me encanta cuando las cuentas salen.',
    'Las mejores ideas cuestan cero euros.', 'Ahorrar sin dejar de disfrutar: ese es el plan.', 'Hoy vengo con olfato de buenas oportunidades.',
    'Gastar poco y comer bien no están reñidos.', 'Con un poco de astucia, todo rinde más.', 'Tu despensa guarda más de lo que crees.',
    'Paso a paso se llena la hucha.', 'Elegir bien sabe a victoria.', 'Planificar es mi superpoder. Y también el tuyo.',
    'Hoy cada euro cuenta. Y tú cuentas más.', 'El mejor precio es el de lo que no se tira.', 'Mirar dos veces ahorra una.',
  ],
  mochi: [
    'La creatividad no tiene receta.', 'Nunca dejes de cocinar tus sueños.', 'Cada error es una nueva receta.', 'Aquí se cocina con actitud.',
    'Hoy huele a algo rico, lo presiento.', 'Un poco de queso arregla casi todo.', 'Probar algo nuevo también alimenta.',
    'Cocinar es jugar con la comida… pero en serio.', '¿Y si hoy le damos un toque distinto?', 'Lo mejor de cocinar es compartirlo.',
    'Las especias son pequeñas aventuras.', 'Un plato sencillo hecho con cariño es un festín.', 'Las sobras son recetas esperando su momento.',
    'Hasta un huevo frito tiene su arte.', 'Curiosidad en la cabeza, cuchara en la mano.', 'El mejor ingrediente es tener ganas.',
    'Hoy toca disfrutar de cada bocado.', 'Si sale raro, lo llamamos receta de autor.', 'Una receta nueva a la semana y la cocina es tuya.',
    'Menos prisa, más sabor.', 'Cocinar también es una forma de decir te quiero.', 'La nevera es mi caja de sorpresas favorita.',
    'Hoy me apetece algo que cruja.', 'Todo sabe mejor cuando lo has hecho tú.',
  ],
  brote: [
    'Sigue creciendo, sigue cocinando.', 'Lo que se aprovecha, florece.', 'Cuidar lo que tienes también es cuidarte.', 'Poco a poco, todo crece.',
    'Nada se tira, todo se transforma.', 'Lo de temporada sabe a buen momento.', 'Un día tranquilo también es un buen día.',
    'Las cosas buenas crecen despacio.', 'Hoy es buen día para dar una segunda vida a algo.', 'Tu cocina es un pequeño huerto de ideas.',
    'Respira hondo: vamos a hacerlo fácil.', 'Lo sencillo también es extraordinario.', 'Un poquito cada día y llegamos lejos.',
    'Cuidar el planeta empieza en la nevera.', 'Hoy, con calma y con cariño.', 'El pan de ayer son las torrijas de hoy.',
    'La paciencia es el mejor abono.', 'Comer bien es una forma de quererte.', 'Lo que está a punto de pasarse tiene su gran oportunidad.',
    'Tu esfuerzo de hoy es la cosecha de mañana.', 'Me gusta cómo cuidas lo que tienes.', 'Aprovechar es un arte, y se te da bien.',
    'Despacito y con buena letra.', 'Cada plato aprovechado es una semilla.',
  ],
};
const shuffled = {};
function orderFor(kind) {
  if (shuffled[kind]) return shuffled[kind];
  const list = PHRASES[kind] || PHRASES.brote;
  let seed = [...kind].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  const idx = list.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { seed = (seed * 1103515245 + 12345) >>> 0; const j = seed % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return (shuffled[kind] = idx.map((i) => list[i]));
}
/** The phrase of the day for a companion; the same all day, a different one tomorrow. */
export function dailyPhrase(kind, isoDate) {
  const list = orderFor(kind);
  const day = Math.floor(Date.UTC(+isoDate.slice(0, 4), +isoDate.slice(5, 7) - 1, +isoDate.slice(8, 10)) / 86400000);
  return list[((day % list.length) + list.length) % list.length];
}

export const mascotOn = () => { const m = meta().mascot; return !!(m.kind && m.visible !== false); };
export const messagesOn = () => mascotOn() && meta().mascot.messages !== false;
