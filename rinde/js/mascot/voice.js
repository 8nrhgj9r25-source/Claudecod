// Rinde — what the companions say. Short, kind and in character; never guilt-inducing, never nagging.
//   Copito  — enthusiastic puppy, celebrates everything        (él)
//   Pocholo — calm, cuddly hippo who loves good food          (él)
//   Robin   — clever, cheeky raccoon who hunts bargains       (él)
//   Chapi   — serene, wise capybara who keeps things in order (ella)
//   Chipas  — playful, curious otter, always up to something  (ella)
//   Pingu   — tidy, punctual penguin with a plan for everything (ella)
import { meta } from '../core/store.js';
import { hour, money } from '../core/util.js';
import { MASCOTS, isCompanion, g } from './art.js';

const pick = (arr, seed = new Date().getDate()) => arr[Math.abs(seed) % arr.length];
export const companionKind = () => { const k = meta().mascot.kind; return isCompanion(k) ? k : null; };
const kindOr = (k) => (isCompanion(k) ? k : companionKind() || 'copito');

/** The person's grammatical gender from the interview: u('o', 'a', 'e') → bienvenido / bienvenida / … */
export function u(m, f, x) {
  const gd = meta().profile.gender;
  return gd === 'f' ? f : gd === 'm' ? m : x != null ? x : m;
}
const nameOf = () => (meta().profile.name || '').trim();

/** Returns { text, expr, mood } for a context, in the voice of the chosen companion. */
export function say(ctx, d = {}) {
  const k = kindOr(d.kind);
  const L = LINES[ctx] || LINES.tap;
  const lines = L[k] || L.copito;
  let text = typeof lines === 'function' ? lines(d) : pick(lines, d.seed);
  if (typeof text === 'function') text = text(d);
  const expr = (EXPR[ctx] && (EXPR[ctx][k] || EXPR[ctx].all)) || 'happy';
  return { text, expr, kind: k };
}
const EXPR = {
  hello: { all: 'happy', robin: 'wink', chipas: 'joy' }, open: { all: 'joy', chapi: 'calm', pingu: 'happy' }, back: { all: 'love', chapi: 'calm', robin: 'wink' },
  cookNow: { all: 'happy', pocholo: 'love', chipas: 'curious' }, useSoon: { all: 'curious', chapi: 'think', pingu: 'think' },
  cooked: { all: 'celebrate' }, saved: { all: 'cheer', robin: 'proud' }, purchase: { all: 'happy', robin: 'wink', pingu: 'proud' },
  scan: { all: 'surprised', chapi: 'happy', pingu: 'proud' }, recipe: { all: 'love', robin: 'wink', chipas: 'curious', pingu: 'happy' },
  goal: { all: 'celebrate' }, over: { all: 'worried', chapi: 'calm' }, plan: { all: 'proud', copito: 'cheer', chipas: 'joy' },
  level: { all: 'celebrate' }, challenge: { all: 'celebrate' }, empty: { all: 'curious', chapi: 'calm' },
  tap: { all: 'joy', robin: 'wink', chapi: 'calm', pingu: 'wink' }, budget: { all: 'think', chapi: 'calm' }, night: { all: 'sleep' },
  pick: { all: 'cheer' },
};

const LINES = {
  hello: {
    copito: [() => (hour() < 13 ? '¡Buenos días! ¡Qué ganas tenía de verte!' : '¡Hola, hola! ¿Qué hacemos hoy?')],
    pocholo: [() => (hour() < 13 ? 'Buenos días. ¿Ya has desayunado algo rico?' : 'Hola. Ya va oliendo a comida, ¿eh?')],
    robin: ['Psst, hola. Hoy vengo con olfato de ofertas.'],
    chapi: ['Hola. Respira hondo: hoy lo hacemos fácil.'],
    chipas: ['¡Holaaa! ¿Jugamos a cocinar algo nuevo?'],
    pingu: ['Hola. Tengo la lista del día preparada.'],
  },
  open: {
    copito: [() => `¡${nameOf() ? nameOf() + ', ya' : 'Ya'} estás aquí! ¡Guau!`, '¡Volviste! Mi cola no para.'],
    pocholo: [() => `${nameOf() ? 'Hola, ' + nameOf() + '. ' : ''}Pasa, pasa, que hay sitio en el carrito.`, 'Qué bien que vengas. ¿Picamos algo?'],
    robin: ['Abro paso. Hoy cazamos buenos precios.', 'Entramos con estilo, como siempre.'],
    chapi: ['Despacito y con buena letra. Bienvenida la calma.', 'Ya estamos aquí. Sin prisa.'],
    chipas: ['¡Llegué a toda velocidad! ¿Qué inventamos hoy?', '¡Brrrum! ¡Carrito a punto!'],
    pingu: ['Puntual, como siempre. Empezamos.', 'Todo en orden para empezar el día.'],
  },
  back: {
    copito: ['¡Por fin! Te he echado de menos un montón.', '¡Has vuelto! Esto hay que celebrarlo.'],
    pocholo: ['Has vuelto. Te guardé un hueco en la charca.', 'Cuánto tiempo. ¿Cocinamos algo calentito?'],
    robin: ['Mira quién ha vuelto. Te tengo los precios vigilados.', 'Volviste justo a tiempo, como en las buenas historias.'],
    chapi: ['Has vuelto. Todo sigue donde lo dejaste.', 'Qué bien verte. Retomamos con calma.'],
    chipas: ['¡Has vuelto! Me aburría muchísimo sin ti.', '¡Bieeen! ¡Otra vez a la aventura!'],
    pingu: [() => `${u('Bienvenido de vuelta', 'Bienvenida de vuelta', 'Qué bien tenerte de vuelta')}. La lista te esperaba.`, 'Has vuelto. Pongamos todo al día.'],
  },
  cookNow: {
    copito: (d) => `¡Puedes hacer ${d.name} sin comprar nada! ¡Guau!`,
    pocholo: (d) => `Mmm… ${d.name}. Lo tienes todo en casa.`,
    robin: (d) => `${d.name}: cero euros extra. Así me gusta.`,
    chapi: (d) => `Con lo que tienes sale ${d.name}. Sin prisa.`,
    chipas: (d) => `¿Y si hoy hacemos ${d.name}? ¡Lo tienes todo!`,
    pingu: (d) => `Propuesta para hoy: ${d.name}. Ingredientes, completos.`,
  },
  useSoon: {
    copito: (d) => `¡Rescatemos ${d.name}! Hay ${d.n} recetas que lo usan.`,
    pocholo: (d) => `${d.name} pide cocinarse pronto. Tengo ${d.n} ideas ricas.`,
    robin: (d) => `Si usamos ${d.name} ya, no se tira nada: ${d.n} recetas.`,
    chapi: (d) => `${d.name} conviene usarlo estos días. ${d.n} recetas lo aprovechan.`,
    chipas: (d) => `¡Misión: salvar ${d.name}! Tengo ${d.n} planes.`,
    pingu: (d) => `Prioridad: ${d.name}. Hay ${d.n} recetas para usarlo.`,
  },
  cooked: {
    copito: ['¡Qué pintaza! ¡Eres un crack!', '¡Receta conseguida! ¿Me das un poquito?'],
    pocholo: ['Mmm… huele de maravilla. Bien hecho.', 'Esto sí que es comer bien. Qué orgullo.'],
    robin: ['Cocinar en casa: el mejor truco para ahorrar.', 'Rico y barato. Jugada maestra.'],
    chapi: ['Muy bien hecho. Disfrútalo despacio.', 'Cocinar con calma sale así de bien.'],
    chipas: ['¡Receta nueva en la colección! ¿La siguiente?', '¡Toma ya! Esto merece un bailecito.'],
    pingu: ['Receta completada. Apuntada en tu historial.', 'Plan cumplido, y qué buena pinta.'],
  },
  saved: {
    copito: (d) => `¡Guau! Has ahorrado ${money(d.amount)} en ofertas.`,
    pocholo: (d) => `Has ahorrado ${money(d.amount)}. Eso da para un postre.`,
    robin: (d) => `${money(d.amount)} ahorrados en ofertas. Buen botín.`,
    chapi: (d) => `${money(d.amount)} de ahorro, sin esfuerzo. Qué bien.`,
    chipas: (d) => `¡${money(d.amount)} de ahorro! ¡Qué cracks somos!`,
    pingu: (d) => `Ahorro registrado: ${money(d.amount)}. Excelente.`,
  },
  purchase: {
    copito: ['¡Compra guardada! Ya está todo en tu despensa.', '¡Listo! ¿Vemos qué cocinar con esto?'],
    pocholo: ['Compra guardada. Ya estoy pensando qué cocinar.', 'La despensa, llenita. Qué tranquilidad.'],
    robin: ['Anotado. Vigilaré esos precios por ti.', 'Compra guardada. Ya puedo comparar precios.'],
    chapi: ['Compra guardada y ordenada en tu despensa.', 'Todo en su sitio. Así da gusto.'],
    chipas: ['¡Compra guardada! ¿Qué receta nueva probamos?', '¡Carrito vaciado! Ahora a jugar en la cocina.'],
    pingu: ['Compra registrada y despensa al día.', 'Todo apuntado. Así no se escapa nada.'],
  },
  scan: {
    copito: (d) => `¡He leído ${d.n} productos! ¿Lo revisamos juntos?`,
    pocholo: (d) => `${d.n} productos leídos. Revisa con calma, que yo espero.`,
    robin: (d) => `${d.n} productos fichados. Ahora repasa que esté todo bien.`,
    chapi: (d) => `He leído ${d.n} productos. Revísalos tranquilamente.`,
    chipas: (d) => `¡Escaneo exprés! ${d.n} productos. ¿Están bien?`,
    pingu: (d) => `Lectura completa: ${d.n} productos. Revisa y guarda.`,
  },
  recipe: {
    copito: ['¡Esta tiene una pinta buenísima!', '¡Me encanta esta receta!'],
    pocholo: ['Mmm… esta receta me hace la boca agua.', 'Con esta se come de maravilla.'],
    robin: ['Buena elección: rica y sin gastar de más.', 'Psst: esta sale a buen precio.'],
    chapi: ['Una receta tranquila y rica. Buena idea.', 'Esta se prepara sin agobios.'],
    chipas: ['¡Uh, esta no la hemos probado aún!', '¿Nos atrevemos con esta?'],
    pingu: ['Buena candidata para el menú de la semana.', 'Esta encaja bien en el plan.'],
  },
  goal: {
    copito: (d) => `¡Cerraste ${d.month} por debajo del presupuesto! ¡Fiesta!`,
    pocholo: (d) => `${d.month} terminó dentro del presupuesto. Qué bien sienta.`,
    robin: (d) => `Objetivo cumplido: ${d.month} sin pasarte. Maestría.`,
    chapi: (d) => `${d.month} terminó dentro del presupuesto. Paso a paso.`,
    chipas: (d) => `¡Reto superado! ${d.month} dentro del presupuesto.`,
    pingu: (d) => `${d.month}: presupuesto cumplido. Tal como planeamos.`,
  },
  over: {
    copito: (d) => `Este mes te has pasado ${money(d.over)}. ¡Tranqui, lo arreglamos juntos!`,
    pocholo: (d) => `Nos hemos pasado ${money(d.over)}. Cocinamos con lo de casa y listo.`,
    robin: (d) => `${money(d.over)} por encima. Tengo trucos para recuperarlo.`,
    chapi: (d) => `Te has pasado ${money(d.over)}. No pasa nada: con calma se recupera.`,
    chipas: (d) => `¡Uy! ${money(d.over)} de más. Nuevo reto: recetas de despensa.`,
    pingu: (d) => `Presupuesto superado en ${money(d.over)}. Ajustemos el plan.`,
  },
  plan: {
    copito: ['¡Menú listo! ¡Qué semana más rica nos espera!', '¡Semana organizada! ¡Bien!'],
    pocholo: ['Menú listo. Qué ganas de probarlo todo.', 'Semana planificada: a disfrutar de cada comida.'],
    robin: ['Menú listo, usando primero lo que ya tienes.', 'Plan hecho: menos compras de última hora.'],
    chapi: ['Semana planificada. Ahora, a vivirla con calma.', 'Menú listo. Lo más fresco va primero.'],
    chipas: ['¡Menú listo! He colado alguna sorpresa.', '¡Semana organizada! ¿Probamos algo nuevo?'],
    pingu: ['Planificación completada. Así me gusta.', 'Menú semanal listo, cada cosa en su día.'],
  },
  level: {
    copito: (d) => `¡Nivel ${d.level}! ¡Mi caseta tiene algo nuevo!`,
    pocholo: (d) => `¡Nivel ${d.level}! Mi charca está más bonita.`,
    robin: (d) => `¡Nivel ${d.level}! Un tesoro más para mi guarida.`,
    chapi: (d) => `Nivel ${d.level}. Mi baño termal crece contigo.`,
    chipas: (d) => `¡Nivel ${d.level}! ¡Mi río tiene sorpresas nuevas!`,
    pingu: (d) => `Nivel ${d.level} alcanzado. Mi iglú, ampliado.`,
  },
  challenge: {
    copito: (d) => `¡Reto completado: ${d.name}! ¡Eres lo más!`,
    pocholo: (d) => `${d.name}, conseguido. Qué bien lo has hecho.`,
    robin: (d) => `¡Reto superado: ${d.name}! Brillante.`,
    chapi: (d) => `${d.name}: completado, paso a paso.`,
    chipas: (d) => `¡${d.name}, superado! ¿Otro?`,
    pingu: (d) => `Reto ${d.name}: completado según lo previsto.`,
  },
  empty: {
    copito: ['¡Aquí aún no hay nada! ¿Empezamos?', 'En cuanto registres algo, te ayudo.'],
    pocholo: ['Todavía está vacío. Sin prisa, empezamos cuando quieras.'],
    robin: ['Sin datos aún. Con tu primer ticket empiezo a vigilar precios.'],
    chapi: ['Empecemos poco a poco: una compra, una receta.'],
    chipas: ['¡Está vacío! Perfecto para empezar una aventura.'],
    pingu: ['Nada registrado todavía. Empecemos por un ticket.'],
  },
  tap: {
    copito: ['¡Guau! ¡Me haces cosquillas!', '¿Sabías que los tallos del brócoli también se comen?', '¡Cada euro ahorrado merece una vuelta de cola!', 'Congelar a tiempo es aprovechar.', '¡Otra vez! ¡Otra vez!', 'El pan duro es el principio de unas buenas torrijas.'],
    pocholo: ['Mmm… ¿huele a algo rico?', 'Un buen guiso arregla cualquier día.', 'Comer en casa sabe a hogar.', 'Lo de temporada sabe mejor y cuesta menos.', 'Un poco de comino cambia un plato entero.', 'Zzz… perdona, estaba soñando con croquetas.'],
    robin: ['Fíjate en el precio por kilo, no en el del paquete.', 'La marca blanca a veces sale de la misma fábrica.', 'Comprar con lista evita caprichos caros.', 'Psst… los tamaños grandes no siempre salen más baratos.', '¡Eh! Que estoy vigilando tus precios.', 'Cambiar de súper solo compensa si el ahorro es grande.'],
    chapi: ['Respira. Todo va bien.', 'Las hierbas aguantan más con los tallos en agua.', 'Lo que está a punto de pasarse tiene su gran oportunidad.', 'Una despensa ordenada es una mente tranquila.', 'Mi mandarina y yo te saludamos.', 'Poco a poco se llega lejos.'],
    chipas: ['¡Jiji! ¡Otra vez!', '¿Y si hoy probamos una receta de otro país?', 'Tostar las especias un minuto multiplica su sabor.', '¡Plof! Casi me caigo al río.', 'Un chorrito de limón despierta cualquier plato.', '¿Jugamos a adivinar qué hay en la nevera?'],
    pingu: ['Consejo: planifica tres cenas y el resto será fácil.', 'Una lista bien hecha ahorra tiempo y dinero.', 'Revisar la despensa antes de comprar evita repetir.', 'Ordenado por pasillos, compras en la mitad de tiempo.', '¿Has mirado el menú de mañana?', 'Mi bufanda y yo, siempre a punto.'],
  },
  budget: {
    copito: (d) => `¡Te quedan ${money(d.left)} este mes! ¡Vamos bien!`,
    pocholo: (d) => `Quedan ${money(d.left)}. Hay recetas ricas sin comprar nada.`,
    robin: (d) => `Margen de ${money(d.left)} hasta fin de mes. Lo cuidaremos.`,
    chapi: (d) => `Te quedan ${money(d.left)}. Con la despensa llegamos bien.`,
    chipas: (d) => `¡${money(d.left)} para el resto del mes! ¡A estirarlo!`,
    pingu: (d) => `Saldo previsto: ${money(d.left)} hasta fin de mes.`,
  },
  night: { copito: ['Buenas noches. ¡Mañana más!'], pocholo: ['Zzz… mañana más recetas.'], robin: ['Buenas noches. Los precios también descansan.'], chapi: ['Buenas noches. Descansa bien.'], chipas: ['¡A dormir! Mañana más aventuras.'], pingu: ['Buenas noches. Mañana, lista nueva.'] },
  // when chosen in the welcome: a funny reaction from inside the cart
  pick: {
    copito: ['¡Sííí! ¡Me has elegido! ¡Guau, guau!', '¡Al carrito de un salto! ¡Vamos!'],
    pocholo: ['¡Uf! Qué cómodo es este carrito. Me quedo.', 'Elegiste bien: sé dónde está la mejor comida.'],
    robin: ['Elección inteligente. Me lo esperaba.', 'Psst… ya he visto tres ofertas desde aquí.'],
    chapi: ['Qué alegría tan tranquila. Vamos allá, sin prisa.', 'Me quedo contigo. Y mi mandarina también.'],
    chipas: ['¡Toma salto! ¡Me encanta este carrito!', '¡Yupi! ¡Empieza la aventura!'],
    pingu: ['Elección registrada. Empezamos según lo previsto.', 'Carrito revisado: todo en orden. Vamos.'],
  },
};

// ---------------------------------------------------------------- the interview, asked by the companion
// Each question comes as a bubble in the companion's own voice; the form below the bubble is the same.
const ASK = {
  name: { copito: '¡Hola, hola! ¿Cómo te llamas? ¡Quiero saberlo todo!', pocholo: 'Encantado. ¿Cómo te llamo?', robin: 'Empecemos por lo básico: ¿cómo te llamas?', chapi: 'Me gustaría saber tu nombre. ¿Cómo te llamas?', chipas: '¡Primera pregunta! ¿Cómo te llamas?', pingu: 'Primer dato de mi lista: tu nombre.' },
  budget: { copito: '¿Cuánto quieres gastar al mes? ¡Te ayudo a cumplirlo!', pocholo: '¿Cuánto te gustaría gastar al mes en comida y casa?', robin: '¿Cuál es tu presupuesto mensual? Yo me encargo de cuidarlo.', chapi: '¿Cuánto quieres gastar al mes? Iremos a tu ritmo.', chipas: '¿Cuánto quieres gastar al mes? ¡Lo convertimos en un reto!', pingu: 'Presupuesto mensual: ¿cuánto quieres gastar?' },
  cuisines: { copito: '¿Qué cocinas te gustan? ¡Elige todas las que quieras!', pocholo: '¿De dónde son los platos que más te gustan?', robin: '¿Qué cocinas te gustan? Así busco las recetas que encajan contigo.', chapi: '¿Qué sabores te hacen sentir en casa?', chipas: '¡Vuelta al mundo! ¿Qué cocinas te gustan?', pingu: '¿Qué cocinas quieres en tu menú?' },
  people: { copito: '¿Cuántas personas sois en casa? ¡Cuantos más, mejor!', pocholo: '¿Para cuántas personas cocinamos?', robin: '¿Cuántos sois en casa? Así ajusto cantidades y gasto.', chapi: '¿Cuántas personas viven contigo?', chipas: '¿Cuántos sois en casa? ¡Para saber cuántos platos poner!', pingu: '¿Cuántas personas hay en casa? Lo necesito para las raciones.' },
  stores: { copito: '¿Dónde haces la compra? ¡Me encanta ir al súper!', pocholo: '¿En qué supermercados compras normalmente?', robin: '¿Dónde compras? Así comparo precios donde importa.', chapi: '¿Dónde sueles comprar?', chipas: '¿A qué súper vamos de excursión?', pingu: '¿En qué supermercados compras? Marca todos.' },
  diet: { copito: '¿Sigues alguna alimentación especial?', pocholo: '¿Hay algo especial en tu forma de comer?', robin: '¿Alguna preferencia en tu alimentación?', chapi: '¿Cómo te gusta alimentarte?', chipas: '¿Alguna preferencia en tu alimentación? ¡Me adapto!', pingu: 'Preferencias de alimentación: marca las que sigas.' },
  avoid: { copito: '¿Hay algo que no te guste nada? ¡Lo quito de en medio!', pocholo: '¿Hay algo que prefieras no comer?', robin: '¿Qué alimentos evitamos? No los verás en tus recetas.', chapi: '¿Qué alimentos prefieres evitar?', chipas: '¿Qué cosas no te gustan? ¡Prometo no proponértelas!', pingu: 'Alimentos que debo excluir de tus recetas:' },
  time: { copito: '¿Cuánto tiempo sueles tener para cocinar?', pocholo: '¿Cuánto tiempo te gusta dedicarle a la cocina?', robin: '¿Cuánto tiempo tienes para cocinar entre semana?', chapi: '¿Cuánto tiempo tienes para cocinar, sin agobios?', chipas: '¿Cocina exprés o a fuego lento?', pingu: '¿Cuánto tiempo tienes para cocinar?' },
  goals: { copito: '¡Última! ¿Qué te gustaría conseguir?', pocholo: 'Y para terminar: ¿qué te gustaría conseguir?', robin: 'Última pregunta: ¿cuáles son tus objetivos?', chapi: 'Por último, ¿qué te gustaría conseguir?', chipas: '¡Última pregunta! ¿Cuáles son tus metas?', pingu: 'Último punto: tus objetivos.' },
};
const OK = { copito: '¡Guau!', pocholo: 'Mmm…', robin: 'Anotado.', chapi: 'Qué bien.', chipas: '¡Jiji!', pingu: 'Registrado.' };
export function ask(q, kind) { const k = kindOr(kind); return (ASK[q] && ASK[q][k]) || ''; }
/** A short reaction to an answer of the interview, built from real answers only. */
export function answerLine(q, v, kind) {
  const k = kindOr(kind), ok = OK[k];
  switch (q) {
    case 'name': return v ? `${ok} ${g(k, 'Encantado', 'Encantada')} de conocerte, ${v}.` : '';
    case 'budget': return v ? `${ok} ${Math.round(v)} € al mes: lo tendré en cuenta cada día.` : '';
    case 'cuisines': return v && v.length ? `${ok} ${v.length === 1 ? 'Cocina' : 'Cocinas'} de ${listJoin(v)}: buscaré recetas de ahí.` : '';
    case 'people': return v ? `${ok} ${v === 1 ? 'Raciones para una persona' : `Raciones para ${v} personas`}.` : '';
    case 'stores': return v && v.length ? `${ok} ${listJoin(v)}.` : '';
    default: return '';
  }
}
export function listJoin(arr) { const a = arr.filter(Boolean); return a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]; }

// ---------------------------------------------------------------- phrase of the day
// One short line a day, in each companion's own voice. The order is shuffled per companion and walked day by
// day, so a phrase only comes back after all the others have been shown.
export const PHRASES = {
  copito: [
    'Hoy es un gran día para hacerlo genial.', 'Cada pequeño logro merece una fiesta.', 'Tú puedes con todo, y yo te animo.', 'Una buena compra es media alegría.',
    'Lo que se comparte sabe el doble.', 'Hoy toca mover la cola de felicidad.', 'Si algo sale mal, lo intentamos otra vez.', 'Me encanta cuando la nevera está llena de cosas buenas.',
    'Un euro ahorrado es un euro feliz.', 'Hoy celebramos hasta los pasitos pequeños.', 'Contigo cualquier día es de paseo.', 'La mejor receta es la que haces con ganas.',
    'Nadie organiza tan bien como tú cuando te lo propones.', 'Volver a casa con lo justo es un triunfo.', 'Hoy huele a éxito, ¡y a pan recién hecho!', 'La constancia es mi truco favorito.',
    'Cada ticket guardado es un paso más.', 'Lo estás haciendo mejor de lo que crees.', 'Hoy también vamos a por todas.', 'Un plan sencillo es un plan que se cumple.',
    'Las mejores ideas llegan con la tripa contenta.', 'Ser feliz también es comer rico en casa.', 'Si hay sobras, hay fiesta mañana.', 'Gracias por dejarme acompañarte.',
  ],
  pocholo: [
    'Lo que se cocina con calma sabe el doble.', 'Un buen plato arregla cualquier día.', 'Comer bien también es cuidarse.', 'La mejor especia es el hambre.',
    'Las sobras son recetas esperando su momento.', 'Un guiso a fuego lento es un abrazo.', 'Hoy apetece algo calentito.', 'No hay prisa que valga un mal bocado.',
    'Un caldo casero cura muchas cosas.', 'Comer en casa sabe a hogar.', 'Probar algo nuevo también alimenta.', 'La cocina es el mejor sitio de la casa.',
    'Una buena siesta empieza con una buena comida.', 'Hasta un huevo frito tiene su arte.', 'Disfruta cada bocado, sin mirar el reloj.', 'Lo sencillo, hecho con cariño, es un festín.',
    'El mejor ingrediente es tener ganas.', 'Hoy me apetece pan con tomate.', 'Compartir mesa es compartir alegría.', 'Una nevera llena de ideas no tiene precio.',
    'Las legumbres son pequeñas maravillas.', 'Cocinar es una forma de decir te quiero.', 'Mmm… hoy huele a algo rico, lo presiento.', 'Con la tripa contenta, todo se ve mejor.',
  ],
  robin: [
    'El mejor precio es el que ya has comparado.', 'Fíjate en el precio por kilo: ahí se esconden las gangas.', 'Lo que ya tienes en casa es tu mejor oferta.', 'Quien planifica no improvisa en la caja.',
    'Un pequeño ahorro cada semana es mucho al año.', 'Comprar con lista es comprar con cabeza.', 'Mirar dos veces ahorra una.', 'La marca blanca también juega en primera.',
    'Las ofertas buenas se reconocen por el kilo, no por el cartel.', 'Hoy cada euro cuenta.', 'Con un poco de astucia, todo rinde más.', 'El mejor botín es lo que no se tira.',
    'Si sube un precio, yo me entero.', 'Comprar de temporada es comprar listo.', 'Paso a paso se llena la hucha.', 'Un capricho planificado sabe mejor.',
    'No es tacañería, es estrategia.', 'Las cuentas claras y la nevera llena.', 'Elegir bien sabe a victoria.', 'Gastar poco y comer bien no están reñidos.',
    'El súper más cercano no siempre es el más barato.', 'Mi antifaz es para cazar ofertas.', 'Una buena decisión hoy, un mes más tranquilo.', 'Ahorrar sin dejar de disfrutar: ese es el plan.',
  ],
  chapi: [
    'Despacio y con buena letra, la despensa rinde más.', 'Respira hondo: vamos a hacerlo fácil.', 'Lo que se aprovecha, florece.', 'Cuidar lo que tienes también es cuidarte.',
    'Las cosas buenas crecen despacio.', 'Nada se tira, todo se transforma.', 'Un día tranquilo también es un buen día.', 'La paciencia es el mejor abono.',
    'Una despensa ordenada es una mente tranquila.', 'Hoy, con calma y con cariño.', 'Lo sencillo también es extraordinario.', 'Un poquito cada día y llegamos lejos.',
    'Cuidar el planeta empieza en la nevera.', 'El pan de ayer son las torrijas de hoy.', 'No hace falta correr para llegar.', 'Tu esfuerzo de hoy es la calma de mañana.',
    'Lo que está a punto de pasarse tiene su gran oportunidad.', 'Me gusta cómo cuidas lo que tienes.', 'Aprovechar es un arte, y se te da bien.', 'Primero lo que caduca, después lo demás.',
    'Un baño caliente y una sopa: el mejor plan.', 'La calma también se cocina.', 'Mi mandarina y yo confiamos en ti.', 'Cada cosa a su tiempo.',
  ],
  chipas: [
    '¿Y si hoy probamos algo nuevo?', 'La creatividad no tiene receta.', 'Cada error es una nueva receta.', 'Cocinar es jugar con la comida… pero en serio.',
    'Las especias son pequeñas aventuras.', 'Si sale raro, lo llamamos receta de autor.', 'Una receta nueva a la semana y la cocina es tuya.', 'La nevera es mi caja de sorpresas favorita.',
    'Hoy me apetece algo que cruja.', 'Curiosidad en la cabeza, cuchara en la mano.', '¿Te atreves con un plato de otro país?', 'Un toque de limón y todo despierta.',
    'Cocinar a dos manos es el doble de divertido.', 'Hoy el reto es no repetir cena.', '¡Las mejores ideas salen jugando!', 'Lo divertido de la cocina es improvisar.',
    'Hoy toca disfrutar de cada bocado.', 'Una vuelta al mundo sin salir de casa.', 'Hasta las sobras pueden ser una aventura.', '¿Sabías que el arroz de ayer sale mejor salteado?',
    'Mezclar sabores es mi deporte favorito.', 'Cada plato es una pequeña travesura.', 'Hoy nadamos a favor de la corriente.', 'Todo sabe mejor cuando lo has hecho tú.',
  ],
  pingu: [
    'Un buen plan ahorra tiempo, dinero y disgustos.', 'Si lo apuntas, no se te escapa.', 'La lista de la compra es tu mapa.', 'Planificar es mi superpoder. Y también el tuyo.',
    'Tres cenas pensadas son media semana resuelta.', 'Revisar la despensa antes de comprar evita repetir.', 'Comprar con calma es comprar mejor.', 'Una cosa a la vez, y todas en orden.',
    'Lo que se planifica, se cumple.', 'El domingo es buen día para pensar el menú.', 'Un sitio para cada cosa, y cada cosa en su sitio.', 'Las rutinas buenas hacen los días fáciles.',
    'Hoy toca tachar cosas de la lista.', 'Un menú semanal es un regalo para tu yo del jueves.', 'La puntualidad también se cocina.', 'Prever es ahorrar.',
    'Los imprevistos, mejor con la despensa llena.', 'Me encanta cuando las cuentas salen.', 'Un vistazo al presupuesto y seguimos.', 'Ordenar la nevera es ganar espacio y tiempo.',
    'Hoy, el plan es seguir el plan.', 'Mi bufanda y yo, siempre a punto.', 'Paso a paso, todo cuadra.', 'Lo bien organizado sabe mejor.',
  ],
};
const shuffled = {};
function orderFor(kind) {
  if (shuffled[kind]) return shuffled[kind];
  const list = PHRASES[kind] || PHRASES.copito;
  let seed = [...kind].reduce((a, c) => a * 31 + c.charCodeAt(0), 7) >>> 0;
  const idx = list.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { seed = (seed * 1103515245 + 12345) >>> 0; const j = seed % (i + 1); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return (shuffled[kind] = idx.map((i) => list[i]));
}
/** The phrase of the day for a companion; the same all day, a different one tomorrow. */
export function dailyPhrase(kind, isoDate) {
  const list = orderFor(isCompanion(kind) ? kind : 'copito');
  const day = Math.floor(Date.UTC(+isoDate.slice(0, 4), +isoDate.slice(5, 7) - 1, +isoDate.slice(8, 10)) / 86400000);
  return list[((day % list.length) + list.length) % list.length];
}

export const mascotOn = () => { const m = meta().mascot; return !!(isCompanion(m.kind) && m.visible !== false); };
export const messagesOn = () => mascotOn() && meta().mascot.messages !== false;
export const companionName = (k) => (MASCOTS[kindOr(k)] || MASCOTS.copito).name;
