// Rinde — recipe catalog.
// The first 29 come from the user's original "Compra mensual" plan (generated for their Dia purchase),
// now with photos, quantities, timers and tips. The rest broaden breakfasts, seasonal, international,
// use-it-up and dessert ideas built around the same pantry.
// recipes-world.js adds at least three dishes from each cuisine of the welcome interview.
// Ingredient: [key, qty, unit, {opt, alt, note}] — qty for the recipe's `serves`.
// Step: [text, minutes?] — minutes add a timer button in cooking mode.

import { WORLD } from './recipes-world.js';

const R = [];
const r = (o) => R.push(o);

r({ id: 'macarrones-gratinados', name: 'Macarrones gratinados con carne y tomate', short: 'Macarrones gratinados', mine: true,
  desc: 'Pasta con boloñesa rápida y una capa de queso dorado al horno. Da para un tupper.',
  type: 'pasta', meals: ['comida', 'cena'], cuisine: 'casera', time: [10, 25], diff: 1, serves: 3, tags: ['tupper', 'horno'],
  ings: [['pasta-corta', 270, 'g'], ['carne-picada', 250, 'g'], ['tomate-frito', 300, 'g', { alt: ['tomate-triturado'] }], ['queso-rallado', 90, 'g', { alt: ['mozzarella', 'queso-tierno', 'queso-lonchas'] }], ['ajo', 1, 'diente'], ['aceite', 1, 'cda'], ['sal'], ['oregano', 1, 'pizca']],
  steps: [['Cuece los macarrones en agua con sal 2 minutos menos de lo que indique el paquete.', 9], ['Sofríe el ajo picado en un chorrito de aceite, añade la carne picada y dórala a fuego vivo.', 5], ['Incorpora el tomate frito y una pizca de orégano. Cocina a fuego suave.', 10], ['Mezcla la pasta con la salsa en una fuente, cubre con el queso y gratina a 220 °C.', 8]],
  tip: 'Haz doble de salsa y congela la mitad: es la base de la boloñesa de otro día.', tools: ['Horno', 'Cazuela', 'Sartén'],
  swaps: ['Sin horno: mezcla el queso con la pasta caliente y tapa 2 minutos.'] });

r({ id: 'espaguetis-bolonesa', name: 'Espaguetis a la boloñesa', mine: true,
  desc: 'Salsa de carne y pimiento a fuego lento. Con lentejas, rinde para un tupper más.',
  type: 'pasta', meals: ['comida', 'cena'], cuisine: 'italiana', time: [10, 20], diff: 1, serves: 3, tags: ['tupper'],
  ings: [['espagueti', 270, 'g', { alt: ['pasta-corta'] }], ['carne-picada', 250, 'g'], ['tomate-frito', 300, 'g', { alt: ['tomate-triturado'] }], ['pimiento', 1, 'ud', { alt: ['pimientos-congelados', 'piquillo'] }], ['ajo', 1, 'diente'], ['queso-rallado', 40, 'g', { opt: true, alt: ['mozzarella', 'queso-tierno'] }], ['lentejas', 150, 'g', { opt: true, note: 'para estirar la salsa' }], ['aceite', 1, 'cda'], ['sal'], ['azucar', 1, 'pizca']],
  steps: [['Sofríe el ajo y el pimiento picados en aceite.', 5], ['Añade la carne picada y dórala bien.', 5], ['Incorpora el tomate frito, una pizca de azúcar y, si quieres, las lentejas escurridas. Cuece a fuego suave.', 10], ['Mientras, cuece los espaguetis en agua con sal.', 9], ['Sirve la pasta con la salsa y queso rallado por encima.']],
  tip: 'Sustituye la mitad de la carne por lentejas cocidas: rinde más y cuesta menos.', tools: ['Cazuela', 'Sartén'] });

r({ id: 'espaguetis-atun', name: 'Espaguetis con atún y tomate', mine: true,
  desc: 'Plato de despensa listo en un cuarto de hora, ideal cuando se acaba lo fresco.',
  type: 'pasta', meals: ['comida', 'cena'], cuisine: 'casera', time: [5, 10], diff: 1, serves: 2, tags: [],
  ings: [['espagueti', 180, 'g', { alt: ['pasta-corta'] }], ['atun', 2, 'lata'], ['tomate-frito', 200, 'g', { alt: ['tomate-triturado'] }], ['maiz', 1, 'lata', { opt: true }], ['ajo', 1, 'diente'], ['aceite', 1, 'cda'], ['sal']],
  steps: [['Cuece la pasta en abundante agua con sal.', 9], ['Sofríe el ajo, añade el tomate frito y el atún escurrido y calienta.', 5], ['Mezcla con la pasta y añade el maíz si quieres.']],
  tip: 'Plato de despensa: tenlo en mente para la última semana del mes.', tools: ['Cazuela', 'Sartén'] });

r({ id: 'macarrones-queso', name: 'Macarrones con queso cremosos', short: 'Macarrones con queso', mine: true,
  desc: 'Salsa de tres quesos en el mismo cazo, sin horno y en veinte minutos.',
  type: 'pasta', meals: ['comida', 'cena'], cuisine: 'internacional', time: [5, 15], diff: 1, serves: 2, tags: ['aprovechamiento'],
  ings: [['pasta-corta', 180, 'g'], ['leche', 150, 'ml'], ['mantequilla', 15, 'g', { alt: ['margarina'] }], ['queso-rallado', 60, 'g', { alt: ['mozzarella', 'queso-lonchas'] }], ['queso-crema', 30, 'g', { opt: true }], ['queso-tierno', 40, 'g', { opt: true, alt: ['queso-lonchas'] }], ['sal'], ['pimienta']],
  steps: [['Cuece los macarrones en agua con sal.', 9], ['En un cazo funde la mantequilla con la leche, añade los quesos troceados y remueve hasta que quede cremoso.', 4], ['Mezcla con la pasta escurrida y sirve con pimienta.']],
  tip: 'Aprovecha los restos de quesos que queden en la nevera.', tools: ['Cazuela', 'Cazo'] });

r({ id: 'ensalada-pasta', name: 'Ensalada de pasta con atún y maíz', short: 'Ensalada de pasta', mine: true,
  desc: 'Fresca, completa y mejor de un día para otro. Perfecta para llevar.',
  type: 'ensalada', meals: ['comida', 'cena'], cuisine: 'casera', time: [10, 10], diff: 1, serves: 3, tags: ['tupper', 'fria'],
  ings: [['pasta-corta', 200, 'g'], ['atun', 2, 'lata'], ['maiz', 1, 'lata'], ['piquillo', 4, 'ud', { alt: ['pimiento'] }], ['huevo', 2, 'ud'], ['vinagre', 1, 'cda'], ['aceite', 2, 'cda'], ['sal']],
  steps: [['Cuece la pasta y, en otro cazo, 2 huevos 10 minutos.', 10], ['Enfría la pasta con agua fría y escurre bien.'], ['Mezcla con el atún, el maíz, los piquillos troceados y el huevo picado.'], ['Aliña con aceite, vinagre y sal.']],
  tip: 'Se hace el día anterior: perfecta para llevar en tupper.', tools: ['Cazuela'] });

r({ id: 'pasta-pollo-queso', name: 'Pasta con pollo y crema de queso', short: 'Pasta con pollo', mine: true,
  desc: 'Tiras de pechuga doradas y una salsa cremosa que se hace en tres minutos.',
  type: 'pasta', meals: ['comida', 'cena'], cuisine: 'casera', time: [5, 15], diff: 1, serves: 2, tags: [],
  ings: [['pasta-corta', 180, 'g'], ['pechuga-pollo', 250, 'g'], ['queso-crema', 60, 'g', { alt: ['nata'] }], ['leche', 100, 'ml'], ['ajo', 1, 'diente'], ['perejil', null, null, { opt: true }], ['aceite', 1, 'cda'], ['sal'], ['pimienta']],
  steps: [['Cuece la pasta en agua con sal.', 9], ['Dora la pechuga en tiras con el ajo picado.', 6], ['Añade 2 cucharadas de queso crema y un chorro de leche hasta formar una crema.', 3], ['Mezcla con la pasta y termina con perejil.']],
  tip: 'Con media pechuga basta para dos: guarda el resto para sándwiches o ensalada.', tools: ['Cazuela', 'Sartén'] });

r({ id: 'lentejas-chorizo', name: 'Lentejas estofadas con chorizo', short: 'Lentejas con chorizo', mine: true,
  desc: 'Cuchara de toda la vida con lentejas cocidas: lista en media hora y mejor al día siguiente.',
  type: 'legumbres', meals: ['comida'], cuisine: 'española', time: [10, 20], diff: 1, serves: 3, tags: ['tupper', 'cuchara'],
  ings: [['lentejas', 400, 'g'], ['chorizo', 80, 'g'], ['patata', 1, 'ud'], ['pimiento', 0.5, 'ud', { alt: ['pimientos-congelados'] }], ['ajo', 2, 'diente'], ['caldo', 1, 'pastilla'], ['aceite', 1, 'cda'], ['sal'], ['pimenton', 1, 'cdta']],
  steps: [['Sofríe el ajo y el pimiento picados.', 5], ['Añade el chorizo en rodajas, la patata en dados y el pimentón.', 2], ['Cubre con agua, añade la pastilla de caldo y cuece.', 12], ['Incorpora las lentejas escurridas y cuece 5 minutos más.', 5]],
  tip: 'Chafa un trozo de patata para espesar sin gastar más. Mejor al día siguiente.', tools: ['Cazuela'] });

r({ id: 'potaje-garbanzos', name: 'Potaje de garbanzos con compango', short: 'Potaje de garbanzos', mine: true,
  desc: 'El compango da sabor al caldo y los garbanzos cocidos lo dejan listo en poco tiempo.',
  type: 'legumbres', meals: ['comida'], cuisine: 'española', time: [10, 30], diff: 1, serves: 3, tags: ['tupper', 'cuchara'],
  ings: [['garbanzos', 400, 'g'], ['compango', 125, 'g', { alt: ['chorizo'] }], ['patata', 1, 'ud'], ['ajo', 2, 'diente'], ['pimiento', 0.5, 'ud', { alt: ['pimientos-congelados'] }], ['aceite', 1, 'cda'], ['pimenton', 1, 'cdta'], ['sal']],
  steps: [['Cuece el compango en agua para que suelte sabor.', 20], ['Añade la patata en trozos y un sofrito de ajo y pimiento con pimentón.', 8], ['Termina con los garbanzos escurridos.', 10]],
  tip: 'Guarda el caldo del compango: sirve de base para la fabada o una sopa.', tools: ['Cazuela'] });

r({ id: 'fabada', name: 'Fabada asturiana reforzada', short: 'Fabada reforzada', mine: true,
  desc: 'Una lata de fabada con compango y chorizo: tres raciones en quince minutos.',
  type: 'legumbres', meals: ['comida'], cuisine: 'asturiana', time: [2, 12], diff: 1, serves: 3, tags: ['cuchara'],
  ings: [['fabada-lata', 1, 'ud'], ['compango', 60, 'g', { opt: true }], ['chorizo', 40, 'g', { opt: true }], ['pimenton', 1, 'pizca']],
  steps: [['Calienta la fabada en una cazuela con un trozo de compango y el chorizo en rodajas, a fuego bajo.', 10]],
  tip: 'Una lata más el compango da 3 raciones en vez de 2.', tools: ['Cazuela'] });

r({ id: 'ensalada-garbanzos', name: 'Ensalada de garbanzos con atún y piquillo', short: 'Ensalada de garbanzos', mine: true,
  desc: 'Cena ligera y saciante sin encender el fuego, salvo para el huevo.',
  type: 'ensalada', meals: ['cena', 'comida'], cuisine: 'casera', time: [10, 10], diff: 1, serves: 2, tags: ['fria'],
  ings: [['garbanzos', 400, 'g'], ['atun', 2, 'lata'], ['piquillo', 4, 'ud', { alt: ['pimiento'] }], ['huevo', 1, 'ud'], ['perejil', null, null, { opt: true }], ['vinagre', 1, 'cda'], ['aceite', 2, 'cda'], ['sal']],
  steps: [['Cuece el huevo.', 10], ['Escurre y enjuaga los garbanzos.'], ['Mezcla con el atún, los piquillos en tiras, el huevo picado y el perejil.'], ['Aliña con aceite y vinagre.']],
  tip: 'Cena ligera sin cocinar (salvo el huevo). Aguanta un día en la nevera.', tools: ['Cazo'] });

r({ id: 'cerdo-pimientos-arroz', name: 'Cerdo a tacos con pimientos y arroz', short: 'Cerdo con pimientos', mine: true,
  desc: 'Tacos de cerdo con soja y pimientos, guisados tapados hasta quedar tiernos.',
  type: 'carne', meals: ['comida', 'cena'], cuisine: 'casera', time: [10, 25], diff: 1, serves: 3, tags: ['tupper'],
  ings: [['cerdo-tacos', 400, 'g'], ['arroz', 200, 'g'], ['pimiento', 1, 'ud', { alt: ['pimientos-congelados'] }], ['pimientos-congelados', 150, 'g', { opt: true }], ['ajo', 2, 'diente'], ['salsa-soja', 2, 'cda'], ['aceite', 1, 'cda'], ['sal']],
  steps: [['Cuece el arroz en agua con sal.', 18], ['Dora el cerdo con el ajo.', 6], ['Añade los pimientos, un chorrito de soja y un poco de agua. Tapa y cocina.', 15], ['Sirve con el arroz blanco.']],
  tip: 'Usa la mitad del cerdo cada vez: congela el resto ya marinado en soja.', tools: ['Sartén', 'Cazo'] });

r({ id: 'arroz-frito', name: 'Arroz frito casero con huevo y maíz', short: 'Arroz frito', mine: true,
  desc: 'El mejor destino para el arroz del día anterior: salteado con verduras, soja y huevo.',
  type: 'arroz', meals: ['comida', 'cena'], cuisine: 'asiatica', time: [5, 15], diff: 1, serves: 2, tags: ['aprovechamiento'],
  ings: [['arroz', 160, 'g', { note: 'o el que te sobró' }], ['huevo', 2, 'ud'], ['maiz', 1, 'lata'], ['pimientos-congelados', 100, 'g', { alt: ['pimiento', 'guisantes'] }], ['salsa-soja', 2, 'cda'], ['ajo', 1, 'diente'], ['aceite', 2, 'cda']],
  steps: [['Cuece el arroz y deja que se enfríe (mejor si es del día anterior).', 15], ['Saltea el ajo y los pimientos a fuego fuerte.', 4], ['Añade el maíz, el arroz y la soja.', 3], ['Haz los huevos revueltos aparte y mézclalos.', 2]],
  tip: 'Mejor con arroz del día anterior. Añade sobras de pollo o chorizo.', tools: ['Sartén o wok'] });

r({ id: 'arroz-pollo', name: 'Arroz con pollo y pimientos', short: 'Arroz con pollo', mine: true,
  desc: 'Arroz meloso en una sola cazuela, con el pollo bien dorado.',
  type: 'arroz', meals: ['comida'], cuisine: 'española', time: [10, 35], diff: 2, serves: 3, tags: ['tupper'],
  ings: [['pollo-cuartos', 600, 'g', { alt: ['pechuga-pollo'] }], ['arroz', 240, 'g'], ['pimiento', 1, 'ud', { alt: ['pimientos-congelados'] }], ['ajo', 2, 'diente'], ['caldo', 1, 'pastilla'], ['tomate-frito', 100, 'g', { alt: ['tomate-triturado', 'tomate'] }], ['aceite', 2, 'cda'], ['sal'], ['pimenton', 1, 'cdta']],
  steps: [['Dora el pollo troceado y apártalo.', 8], ['Sofríe ajo y pimiento, añade el tomate y el pimentón.', 6], ['Añade el arroz, el caldo (doble de líquido que de arroz) y vuelve el pollo.', 2], ['Cuece a fuego medio y deja reposar 3 minutos.', 18]],
  tip: 'Con los huesos sobrantes haces la sopa de arroz.', tools: ['Cazuela ancha'] });

r({ id: 'pollo-horno-patatas', name: 'Pollo al horno con patatas', short: 'Pollo al horno', mine: true,
  desc: 'Cuartos de pollo jugosos sobre una cama de patatas: el horno hace el trabajo.',
  type: 'carne', meals: ['comida'], cuisine: 'casera', time: [10, 50], diff: 1, serves: 3, tags: ['horno', 'tupper'],
  ings: [['pollo-cuartos', 900, 'g'], ['patata', 3, 'ud'], ['ajo', 3, 'diente'], ['perejil', null, null, { opt: true }], ['vinagre', 1, 'cda'], ['aceite', 2, 'cda'], ['sal'], ['pimenton', 1, 'cdta']],
  steps: [['Precalienta el horno a 200 °C y corta las patatas en rodajas.'], ['Coloca el pollo sobre las patatas con ajo, perejil, aceite, sal, pimentón y un chorrito de vinagre.'], ['Hornea, dándole la vuelta a mitad.', 50]],
  tip: 'Desmenuza las sobras para sándwiches, arroz frito o ensaladas.', tools: ['Horno', 'Bandeja'] });

r({ id: 'pechuga-soja', name: 'Pechuga con soja y pimientos', short: 'Pollo con soja', mine: true,
  desc: 'Salteado rápido con un toque dulce y salado, sobre arroz blanco.',
  type: 'carne', meals: ['comida', 'cena'], cuisine: 'asiatica', time: [5, 15], diff: 1, serves: 2, tags: [],
  ings: [['pechuga-pollo', 300, 'g'], ['salsa-soja', 2, 'cda'], ['pimiento', 1, 'ud', { alt: ['pimientos-congelados'] }], ['arroz', 160, 'g'], ['ajo', 1, 'diente'], ['aceite', 1, 'cda'], ['azucar', 1, 'cdta', { alt: ['miel'] }]],
  steps: [['Cuece el arroz.', 18], ['Saltea la pechuga en tiras con el ajo.', 5], ['Añade los pimientos, la soja, el azúcar y un poco de agua.', 5], ['Sirve con el arroz.']],
  tip: 'La pechuga fina se hace en minutos: ahorras gas.', tools: ['Sartén', 'Cazo'] });

r({ id: 'lomo-piquillos', name: 'Filetes de lomo con piquillos', short: 'Lomo con piquillos', mine: true,
  desc: 'Plancha, pimientos confitados y patatas: un clásico de bar en casa.',
  type: 'carne', meals: ['comida', 'cena'], cuisine: 'española', time: [5, 15], diff: 1, serves: 2, tags: [],
  ings: [['lomo-cerdo', 300, 'g'], ['piquillo', 6, 'ud', { alt: ['pimiento'] }], ['ajo', 1, 'diente'], ['patatas-fritas', 250, 'g', { alt: ['patata'] }], ['aceite', 1, 'cda'], ['sal']],
  steps: [['Hornea o fríe las patatas.', 15], ['Haz los filetes a la plancha con sal y ajo, 2 minutos por lado.', 4], ['Calienta los piquillos en la sartén con un poco de aceite.', 3]],
  tip: 'Congela los filetes por parejas separados con papel.', tools: ['Sartén', 'Horno o freidora de aire'] });

r({ id: 'lomo-empanado', name: 'Filetes de lomo empanados con patatas', short: 'Lomo empanado', mine: true,
  desc: 'Crujientes por fuera y tiernos por dentro, con patatas fritas caseras.',
  type: 'carne', meals: ['comida', 'cena'], cuisine: 'casera', time: [10, 20], diff: 1, serves: 2, tags: [],
  ings: [['lomo-cerdo', 300, 'g'], ['huevo', 1, 'ud'], ['patata', 2, 'ud', { alt: ['patatas-fritas'] }], ['pan-rallado', 60, 'g', { alt: ['pan'] }], ['aceite', 4, 'cda'], ['sal']],
  steps: [['Corta las patatas y fríelas a fuego medio.', 15], ['Pasa los filetes por huevo batido y pan rallado.'], ['Fríelos 2-3 minutos por cada lado.', 6]],
  tip: 'Sin pan rallado: tuesta y tritura brioche o pan duro.', tools: ['Sartén'] });

r({ id: 'hamburguesas-caseras', name: 'Hamburguesas caseras con patatas', short: 'Hamburguesas caseras', mine: true,
  desc: 'Carne picada aliñada a tu gusto, con queso fundido y patatas al horno.',
  type: 'carne', meals: ['cena', 'comida'], cuisine: 'internacional', time: [10, 15], diff: 1, serves: 2, tags: [],
  ings: [['carne-picada', 400, 'g'], ['huevo', 1, 'ud'], ['perejil', null, null, { opt: true }], ['ajo', 1, 'diente'], ['patatas-fritas', 250, 'g', { alt: ['patata'] }], ['queso-lonchas', 2, 'loncha', { alt: ['queso-tierno', 'queso-rallado'] }], ['pan-rallado', 2, 'cda'], ['sal']],
  steps: [['Mezcla la carne con huevo, ajo y perejil picados y el pan rallado.', 5], ['Forma 4 hamburguesas y hazlas a la plancha 3-4 minutos por lado.', 8], ['Pon una loncha de queso al final para que se funda.'], ['Acompaña con las patatas al horno.', 15]],
  tip: 'Si te sobra carne, forma albóndigas y congélalas en crudo.', tools: ['Sartén', 'Horno'] });

r({ id: 'albondigas-tomate', name: 'Albóndigas en salsa de tomate', short: 'Albóndigas con tomate', mine: true,
  desc: 'Albóndigas tiernas guisadas en tomate con patata, como las de casa.',
  type: 'carne', meals: ['comida'], cuisine: 'española', time: [15, 25], diff: 2, serves: 3, tags: ['tupper'],
  ings: [['carne-picada', 400, 'g'], ['huevo', 1, 'ud'], ['ajo', 1, 'diente'], ['perejil', null, null, { opt: true }], ['tomate-frito', 400, 'g', { alt: ['tomate-triturado'] }], ['patata', 1, 'ud'], ['pan-rallado', 3, 'cda'], ['aceite', 2, 'cda'], ['sal']],
  steps: [['Mezcla la carne con huevo, ajo, perejil y pan rallado, y forma bolitas.', 10], ['Dóralas en una cazuela con aceite.', 6], ['Añade el tomate y la patata en dados y cuece tapado.', 15]],
  tip: 'Con pan rallado y huevo, 250 g de carne dan unas 12 albóndigas.', tools: ['Cazuela'] });

r({ id: 'tortilla-patatas', name: 'Tortilla de patatas', mine: true,
  desc: 'Patata pochada despacio y huevo justo cuajado. Barata, saciante y siempre apetece.',
  type: 'huevos', meals: ['cena', 'comida'], cuisine: 'española', time: [10, 25], diff: 2, serves: 2, tags: [],
  ings: [['huevo', 4, 'ud'], ['patata', 3, 'ud'], ['cebolla', 0.5, 'ud', { opt: true }], ['aceite', 6, 'cda'], ['sal']],
  steps: [['Pela y lamina las patatas finas (y la cebolla, si te gusta). Fríelas a fuego medio hasta que estén tiernas.', 18], ['Escúrrelas y mézclalas con los huevos batidos y sal.', 2], ['Cuaja la tortilla por un lado, dale la vuelta con un plato y cuaja el otro.', 5]],
  tip: 'Añade pimiento o chorizo para variar. Fría, es la mejor cena de tupper.', tools: ['Sartén antiadherente'] });

r({ id: 'revuelto-piquillos', name: 'Revuelto de piquillos y chorizo', short: 'Revuelto de piquillos', mine: true,
  desc: 'Cena en diez minutos con tres ingredientes de despensa.',
  type: 'huevos', meals: ['cena'], cuisine: 'española', time: [3, 7], diff: 1, serves: 2, tags: [],
  ings: [['huevo', 4, 'ud'], ['piquillo', 4, 'ud', { alt: ['pimiento', 'pimientos-congelados'] }], ['chorizo', 50, 'g', { alt: ['jamon', 'bacon'] }], ['aceite', 1, 'cda']],
  steps: [['Saltea el chorizo en rodajas.', 2], ['Añade los piquillos en tiras.', 2], ['Vierte los huevos batidos y remueve hasta que cuajen.', 2]],
  tip: 'Sobras: rellena un bocadillo al día siguiente.', tools: ['Sartén'] });

r({ id: 'patatas-chorizo', name: 'Patatas guisadas con chorizo', short: 'Patatas con chorizo', mine: true,
  desc: 'Las patatas a la riojana de toda la vida: de lo más barato del mes.',
  type: 'guiso', meals: ['comida'], cuisine: 'española', time: [10, 25], diff: 1, serves: 3, tags: ['tupper', 'cuchara'],
  ings: [['patata', 4, 'ud'], ['chorizo', 100, 'g'], ['pimiento', 0.5, 'ud', { alt: ['pimientos-congelados'] }], ['ajo', 2, 'diente'], ['caldo', 1, 'pastilla'], ['pimenton', 1, 'cdta'], ['aceite', 1, 'cda'], ['sal']],
  steps: [['Sofríe el ajo y el pimiento.', 5], ['Añade el chorizo y las patatas chascadas con el pimentón.', 2], ['Cubre con agua, añade el caldo y cuece hasta que la patata esté tierna.', 20]],
  tip: 'Chascar la patata (romperla en vez de cortarla) espesa el caldo.', tools: ['Cazuela'] });

r({ id: 'croquetas-huevo', name: 'Croquetas con huevo frito y pimientos', short: 'Croquetas con huevo', mine: true,
  desc: 'Cena rápida de congelador: croquetas crujientes, huevo frito y pimientos.',
  type: 'cena-rapida', meals: ['cena'], cuisine: 'casera', time: [2, 13], diff: 1, serves: 2, tags: [],
  ings: [['croquetas', 12, 'ud'], ['huevo', 2, 'ud'], ['pimientos-congelados', 150, 'g', { alt: ['pimiento', 'piquillo'] }], ['aceite', 3, 'cda']],
  steps: [['Fríe u hornea las croquetas congeladas.', 12], ['Saltea los pimientos.', 6], ['Fríe los huevos y sirve.', 2]],
  tip: 'En horno o freidora de aire gastas menos aceite.', tools: ['Sartén', 'Horno o freidora de aire'] });

r({ id: 'mini-pizzas', name: 'Mini pizzas de brioche', mine: true,
  desc: 'Rebanadas con tomate, queso y chorizo gratinadas: el mejor destino del pan que se endurece.',
  type: 'cena-rapida', meals: ['cena', 'merienda'], cuisine: 'italiana', time: [5, 8], diff: 1, serves: 2, tags: ['aprovechamiento', 'horno'],
  ings: [['pan', 6, 'rebanada'], ['tomate-frito', 100, 'g', { alt: ['tomate-triturado'] }], ['queso-rallado', 100, 'g', { alt: ['mozzarella'] }], ['chorizo', 40, 'g', { opt: true, alt: ['jamon', 'atun'] }], ['oregano', 1, 'pizca']],
  steps: [['Unta cada rebanada con tomate frito, cubre con queso y rodajas finas de chorizo.', 5], ['Gratina a 200 °C.', 8]],
  tip: 'Buen uso para el brioche que se queda duro.', tools: ['Horno'] });

r({ id: 'sandwich-queso', name: 'Sándwich de queso gratinado', short: 'Sándwich de queso', mine: true,
  desc: 'Crujiente por fuera, queso fundido por dentro. Diez minutos.',
  type: 'cena-rapida', meals: ['cena', 'merienda'], cuisine: 'internacional', time: [3, 6], diff: 1, serves: 2, tags: [],
  ings: [['pan', 4, 'rebanada'], ['queso-tierno', 60, 'g', { alt: ['queso-lonchas'] }], ['queso-lonchas', 4, 'loncha', { alt: ['queso-rallado', 'mozzarella'] }], ['margarina', 1, 'cda', { alt: ['mantequilla'] }]],
  steps: [['Rellena el pan con los quesos.'], ['Unta margarina por fuera y dora en la sartén por ambos lados.', 6]],
  tip: 'Para la versión mixta, añade pechuga o jamón sobrante.', tools: ['Sartén'] });

r({ id: 'torrijas', name: 'Torrijas de brioche', mine: true,
  desc: 'Postre casero de aprovechamiento: pan, leche y huevo con canela.',
  type: 'postre', meals: ['merienda', 'desayuno'], cuisine: 'española', time: [5, 10], diff: 1, serves: 2, tags: ['aprovechamiento'],
  ings: [['pan', 6, 'rebanada'], ['leche', 250, 'ml'], ['huevo', 2, 'ud'], ['mantequilla', 20, 'g', { alt: ['aceite', 'margarina'] }], ['azucar', 3, 'cda'], ['canela', 1, 'cdta']],
  steps: [['Empapa el pan en la leche tibia con una cucharada de azúcar.', 2], ['Pásalo por huevo batido y dóralo en mantequilla.', 6], ['Espolvorea azúcar y canela.']],
  tip: 'Postre casi gratis con el pan o brioche sobrante.', tools: ['Sartén'] });

r({ id: 'sopa-arroz-pollo', name: 'Sopa de arroz con caldo de pollo', short: 'Sopa de arroz', mine: true,
  desc: 'Caldo casero hecho con los huesos del pollo: reconfortante y casi gratis.',
  type: 'sopa', meals: ['cena'], cuisine: 'casera', time: [5, 30], diff: 1, serves: 3, tags: ['aprovechamiento', 'cuchara'],
  ings: [['pollo-cuartos', 300, 'g', { note: 'huesos y sobras', alt: ['pechuga-pollo'] }], ['arroz', 80, 'g'], ['caldo', 1, 'pastilla'], ['ajo', 1, 'diente'], ['perejil', null, null, { opt: true }], ['sal']],
  steps: [['Hierve los huesos y las sobras del pollo con la pastilla de caldo y el ajo.', 20], ['Retira los huesos, desmenuza la carne y añade el arroz.', 12], ['Termina con perejil.']],
  tip: 'Caldo casi gratis aprovechando el pollo asado del día anterior.', tools: ['Olla'] });

r({ id: 'piquillos-rellenos', name: 'Piquillos rellenos de atún y queso crema', short: 'Piquillos rellenos', mine: true,
  desc: 'Aperitivo frío que no necesita fuego: listo en quince minutos.',
  type: 'cena-rapida', meals: ['cena'], cuisine: 'española', time: [15, 0], diff: 1, serves: 2, tags: ['fria'],
  ings: [['piquillo', 8, 'ud'], ['atun', 2, 'lata'], ['queso-crema', 60, 'g'], ['perejil', null, null, { opt: true }], ['aceite', 1, 'cda']],
  steps: [['Mezcla el atún escurrido con 2 cucharadas de queso crema.'], ['Rellena los piquillos con una cucharilla.'], ['Sirve fríos con un chorrito de aceite y perejil.']],
  tip: 'Aperitivo o cena ligera sin cocinar.', tools: [] });

r({ id: 'tostadas-queso-crema', name: 'Tostadas de brioche con queso crema', short: 'Tostadas con queso crema', mine: true,
  desc: 'Desayuno o cena exprés: pan tostado, queso crema y lo que tengas a mano.',
  type: 'desayuno', meals: ['desayuno', 'merienda', 'cena'], cuisine: 'casera', time: [3, 2], diff: 1, serves: 2, tags: [],
  ings: [['pan', 4, 'rebanada'], ['queso-crema', 60, 'g'], ['margarina', 1, 'cda', { opt: true, alt: ['mantequilla'] }]],
  steps: [['Tuesta el pan con un poco de margarina.', 2], ['Unta el queso crema y añade lo que tengas: atún, piquillo, chorizo…']],
  tip: 'Desayuno o cena exprés para los días sin ganas.', tools: ['Tostadora o sartén'] });

// ---------------------------------------------------------------- new ideas
r({ id: 'pan-tomate', name: 'Pan con tomate y aceite',
  desc: 'El desayuno mediterráneo: pan tostado, tomate rallado y un buen chorro de aceite.',
  type: 'desayuno', meals: ['desayuno', 'merienda'], cuisine: 'española', time: [5, 3], diff: 1, serves: 2, tags: ['aprovechamiento'],
  ings: [['pan', 4, 'rebanada'], ['tomate', 2, 'ud'], ['ajo', 1, 'diente', { opt: true }], ['aceite', 2, 'cda'], ['sal']],
  steps: [['Tuesta el pan.', 3], ['Ralla los tomates y frota el pan con ajo si te gusta.'], ['Unta el tomate y termina con aceite y sal.']],
  tip: 'Usa los tomates más maduros: es la mejor forma de aprovecharlos.', tools: ['Rallador'] });

r({ id: 'porridge-platano', name: 'Porridge de avena con plátano y canela', short: 'Porridge de plátano',
  desc: 'Avena cremosa endulzada solo con plátano maduro. Cinco minutos.',
  type: 'desayuno', meals: ['desayuno'], cuisine: 'internacional', time: [2, 6], diff: 1, serves: 2, tags: ['aprovechamiento'],
  ings: [['avena', 80, 'g'], ['leche', 400, 'ml'], ['platano', 1, 'ud'], ['canela', 1, 'pizca'], ['miel', 1, 'cda', { opt: true }]],
  steps: [['Calienta la leche con la avena removiendo hasta que espese.', 5], ['Añade medio plátano chafado.'], ['Sirve con el resto del plátano en rodajas y canela.']],
  tip: 'Los plátanos muy maduros endulzan solos: no hace falta azúcar.', tools: ['Cazo'] });

r({ id: 'tortitas-platano', name: 'Tortitas de plátano y avena', short: 'Tortitas de plátano',
  desc: 'Tres ingredientes y diez minutos: la mejor salida para los plátanos con manchas.',
  type: 'desayuno', meals: ['desayuno', 'merienda'], cuisine: 'internacional', time: [5, 10], diff: 1, serves: 2, tags: ['aprovechamiento'],
  ings: [['platano', 2, 'ud'], ['huevo', 2, 'ud'], ['avena', 60, 'g', { alt: ['harina'] }], ['canela', 1, 'pizca'], ['mantequilla', 10, 'g', { alt: ['aceite', 'margarina'] }]],
  steps: [['Chafa los plátanos y mézclalos con los huevos y la avena.'], ['Vierte cucharadas en la sartén engrasada y cuécelas 2 minutos por lado.', 10]],
  tip: 'Cuanto más maduros los plátanos, más dulces salen.', tools: ['Sartén'] });

r({ id: 'bizcocho-yogur', name: 'Bizcocho de yogur',
  desc: 'El bizcocho de las medidas con el vasito del yogur: esponjoso y para toda la semana.',
  type: 'postre', meals: ['merienda', 'desayuno'], cuisine: 'española', time: [10, 40], diff: 1, serves: 8, tags: ['horno'],
  ings: [['yogur', 1, 'ud'], ['huevo', 3, 'ud'], ['harina', 250, 'g'], ['azucar', 200, 'g'], ['aceite', 100, 'ml'], ['levadura', 1, 'sobre'], ['limon', 1, 'ud', { opt: true, note: 'la ralladura' }]],
  steps: [['Precalienta el horno a 180 °C. Bate los huevos con el azúcar.', 3], ['Añade el yogur, el aceite y la ralladura de limón.'], ['Incorpora la harina tamizada con la levadura.'], ['Hornea en un molde engrasado.', 38]],
  tip: 'Usa el vaso del yogur como medida: 1 de aceite, 2 de azúcar y 3 de harina.', tools: ['Horno', 'Molde', 'Varillas'] });

r({ id: 'tortilla-calabacin', name: 'Tortilla de calabacín y cebolla', short: 'Tortilla de calabacín',
  desc: 'Más ligera que la de patata y perfecta para el calabacín que empieza a ablandarse.',
  type: 'huevos', meals: ['cena', 'comida'], cuisine: 'española', time: [10, 15], diff: 1, serves: 2, tags: ['aprovechamiento'],
  ings: [['huevo', 4, 'ud'], ['calabacin', 1, 'ud'], ['cebolla', 0.5, 'ud'], ['queso-rallado', 30, 'g', { opt: true }], ['aceite', 2, 'cda'], ['sal']],
  steps: [['Pocha la cebolla y el calabacín en dados a fuego medio.', 10], ['Mézclalos con los huevos batidos (y el queso).'], ['Cuaja la tortilla por ambos lados.', 5]],
  tip: 'Admite cualquier verdura que tengas: pimiento, champiñones o espinacas.', tools: ['Sartén'] });

r({ id: 'calabacines-rellenos', name: 'Calabacines rellenos gratinados', short: 'Calabacines rellenos',
  desc: 'Barquitas de calabacín con carne y tomate, gratinadas con queso.',
  type: 'verdura', meals: ['comida', 'cena'], cuisine: 'casera', time: [15, 30], diff: 2, serves: 2, tags: ['horno'],
  ings: [['calabacin', 2, 'ud'], ['carne-picada', 200, 'g', { alt: ['lentejas', 'atun'] }], ['cebolla', 0.5, 'ud'], ['tomate-frito', 150, 'g', { alt: ['tomate-triturado'] }], ['queso-rallado', 60, 'g', { alt: ['mozzarella'] }], ['aceite', 1, 'cda'], ['sal']],
  steps: [['Parte los calabacines a lo largo y vacíalos con una cuchara.', 5], ['Hornea las barcas a 200 °C.', 10], ['Sofríe la cebolla, la pulpa picada y la carne; añade el tomate.', 10], ['Rellena, cubre con queso y gratina.', 10]],
  tip: 'Versión vegetariana: cambia la carne por lentejas cocidas.', tools: ['Horno', 'Sartén'] });

r({ id: 'pasta-verduras', name: 'Pasta con verduras salteadas', short: 'Pasta con verduras',
  desc: 'La receta comodín para vaciar el cajón de las verduras.',
  type: 'pasta', meals: ['comida', 'cena'], cuisine: 'italiana', time: [10, 12], diff: 1, serves: 2, tags: ['aprovechamiento'],
  ings: [['pasta-corta', 180, 'g', { alt: ['espagueti'] }], ['calabacin', 1, 'ud', { alt: ['berenjena', 'champinon'] }], ['pimiento', 0.5, 'ud', { alt: ['pimientos-congelados'] }], ['cebolla', 0.5, 'ud'], ['tomate', 2, 'ud', { alt: ['tomate-triturado', 'tomate-frito'] }], ['ajo', 1, 'diente'], ['queso-rallado', 30, 'g', { opt: true }], ['aceite', 2, 'cda'], ['sal'], ['oregano', 1, 'pizca']],
  steps: [['Cuece la pasta.', 10], ['Saltea la cebolla, el ajo, el pimiento y el calabacín.', 8], ['Añade el tomate troceado.', 4], ['Mezcla con la pasta y termina con queso.']],
  tip: 'Vale cualquier verdura que tengas: es la receta comodín del final de semana.', tools: ['Cazuela', 'Sartén'] });

r({ id: 'frittata', name: 'Frittata de verduras al horno', short: 'Frittata de verduras',
  desc: 'Tortilla italiana gruesa y jugosa que se termina en el horno. Vacía-neveras oficial.',
  type: 'huevos', meals: ['cena', 'comida'], cuisine: 'italiana', time: [10, 20], diff: 1, serves: 2, tags: ['aprovechamiento', 'horno'],
  ings: [['huevo', 5, 'ud'], ['patata', 1, 'ud', { opt: true }], ['calabacin', 0.5, 'ud', { alt: ['espinacas', 'champinon'] }], ['pimiento', 0.5, 'ud', { alt: ['pimientos-congelados', 'piquillo'] }], ['cebolla', 0.5, 'ud'], ['queso-rallado', 40, 'g'], ['leche', 50, 'ml'], ['aceite', 2, 'cda'], ['sal']],
  steps: [['Saltea las verduras en una sartén apta para horno.', 8], ['Bate los huevos con la leche, el queso y sal.'], ['Vierte sobre las verduras y hornea a 190 °C (o tapa a fuego suave).', 15]],
  tip: 'Cualquier verdura cocinada del día anterior sirve.', tools: ['Sartén apta para horno'] });

r({ id: 'pizza-verduras', name: 'Pizza casera de verduras', short: 'Pizza de verduras',
  desc: 'Con masa comprada, tomate y las verduras que tengas, en un cuarto de hora.',
  type: 'cena-rapida', meals: ['cena'], cuisine: 'italiana', time: [10, 14], diff: 1, serves: 2, tags: ['horno'],
  ings: [['masa-pizza', 1, 'ud'], ['tomate-frito', 150, 'g', { alt: ['tomate-triturado'] }], ['mozzarella', 125, 'g', { alt: ['queso-rallado'] }], ['calabacin', 0.5, 'ud', { alt: ['berenjena'] }], ['pimiento', 0.5, 'ud', { alt: ['pimientos-congelados', 'piquillo'] }], ['champinon', 100, 'g', { opt: true }], ['cebolla', 0.25, 'ud', { opt: true }], ['oregano', 1, 'pizca'], ['aceite', 1, 'cda']],
  steps: [['Precalienta el horno a 220 °C y extiende la masa.'], ['Cubre con tomate, las verduras en láminas finas y el queso.'], ['Hornea hasta que los bordes estén dorados.', 13]],
  tip: 'Lamina fino las verduras para que se hagan a la vez que la masa.', tools: ['Horno'] });

r({ id: 'crema-calabaza', name: 'Crema de calabaza',
  desc: 'Suave y naranja, de temporada en otoño e invierno. Se congela de maravilla.',
  type: 'sopa', meals: ['cena', 'comida'], cuisine: 'casera', time: [10, 25], diff: 1, serves: 3, tags: ['cuchara', 'tupper'], season: [9, 10, 11, 12, 1, 2],
  ings: [['calabaza', 600, 'g'], ['patata', 1, 'ud'], ['cebolla', 1, 'ud'], ['zanahoria', 1, 'ud', { opt: true }], ['caldo', 1, 'pastilla'], ['leche', 100, 'ml', { alt: ['nata'] }], ['aceite', 1, 'cda'], ['sal'], ['pimienta']],
  steps: [['Pocha la cebolla.', 5], ['Añade la calabaza, la patata y la zanahoria troceadas, cubre con agua y el caldo.', 20], ['Tritura con la leche hasta que quede fina.']],
  tip: 'Congela en raciones: aguanta tres meses y es una cena en cinco minutos.', tools: ['Olla', 'Batidora'] });

r({ id: 'pisto', name: 'Pisto con huevo',
  desc: 'Verduras guisadas despacio con tomate y un huevo encima. Aprovecha todo lo del cajón.',
  type: 'verdura', meals: ['comida', 'cena'], cuisine: 'española', time: [15, 35], diff: 1, serves: 3, tags: ['aprovechamiento', 'tupper'],
  ings: [['calabacin', 1, 'ud'], ['berenjena', 1, 'ud', { opt: true }], ['pimiento', 1, 'ud', { alt: ['pimientos-congelados'] }], ['cebolla', 1, 'ud'], ['tomate-triturado', 400, 'g', { alt: ['tomate-frito', 'tomate'] }], ['huevo', 3, 'ud'], ['aceite', 3, 'cda'], ['sal'], ['azucar', 1, 'pizca']],
  steps: [['Pocha la cebolla y el pimiento.', 10], ['Añade la berenjena y el calabacín en dados.', 10], ['Incorpora el tomate y una pizca de azúcar y cuece a fuego suave.', 15], ['Sirve con un huevo frito o escalfado encima.', 3]],
  tip: 'El pisto sobrante es relleno de empanada o salsa para pasta.', tools: ['Cazuela'] });

r({ id: 'berenjenas-gratinadas', name: 'Berenjenas rellenas gratinadas', short: 'Berenjenas rellenas',
  desc: 'Berenjena asada rellena de carne con tomate y queso fundido.',
  type: 'verdura', meals: ['comida', 'cena'], cuisine: 'casera', time: [15, 35], diff: 2, serves: 2, tags: ['horno'],
  ings: [['berenjena', 2, 'ud'], ['carne-picada', 200, 'g', { alt: ['atun', 'lentejas'] }], ['cebolla', 0.5, 'ud'], ['tomate-frito', 150, 'g', { alt: ['tomate-triturado'] }], ['queso-rallado', 60, 'g', { alt: ['mozzarella'] }], ['aceite', 1, 'cda'], ['sal']],
  steps: [['Parte las berenjenas, haz cortes en la pulpa y hornéalas a 200 °C.', 20], ['Vacíalas y sofríe la cebolla, la pulpa picada y la carne.', 10], ['Añade el tomate, rellena, cubre con queso y gratina.', 8]],
  tip: 'Prepara el doble de relleno y congela la mitad.', tools: ['Horno', 'Sartén'] });

r({ id: 'champinones-ajillo', name: 'Champiñones al ajillo',
  desc: 'Tapa clásica en diez minutos: ajo dorado, perejil y unas gotas de limón.',
  type: 'verdura', meals: ['cena'], cuisine: 'española', time: [5, 8], diff: 1, serves: 2, tags: ['aprovechamiento'],
  ings: [['champinon', 300, 'g'], ['ajo', 3, 'diente'], ['perejil', null, null, { opt: true }], ['guindilla', null, null, { opt: true }], ['aceite', 3, 'cda'], ['sal'], ['limon', 0.25, 'ud', { opt: true }]],
  steps: [['Limpia y lamina los champiñones.'], ['Dora el ajo laminado (y la guindilla) en el aceite.', 2], ['Saltea los champiñones a fuego vivo.', 6], ['Termina con sal, perejil y unas gotas de limón.']],
  tip: '¿Se te van a pasar los champiñones? En 10 minutos tienes una tapa.', tools: ['Sartén'] });

r({ id: 'empanada-atun', name: 'Empanada de atún y pimientos', short: 'Empanada de atún',
  desc: 'Relleno de bonito, pimiento y tomate en masa dorada. Se come fría o caliente.',
  type: 'cena-rapida', meals: ['cena', 'comida'], cuisine: 'gallega', time: [15, 30], diff: 2, serves: 4, tags: ['horno', 'tupper'],
  ings: [['masa-empanada', 1, 'ud'], ['atun', 3, 'lata'], ['tomate-frito', 200, 'g', { alt: ['tomate-triturado'] }], ['pimiento', 1, 'ud', { alt: ['piquillo', 'pimientos-congelados'] }], ['cebolla', 1, 'ud'], ['huevo', 2, 'ud'], ['aceite', 2, 'cda'], ['sal']],
  steps: [['Pocha la cebolla y el pimiento.', 12], ['Añade el tomate y el atún escurrido.', 3], ['Extiende la masa, pon el relleno y un huevo duro picado, cierra en forma de media luna y pinta con huevo batido.'], ['Hornea a 190 °C hasta que esté dorada.', 28]],
  tip: 'Aguanta dos días en la nevera y se come fría: ideal para llevar.', tools: ['Horno', 'Sartén'] });

r({ id: 'curry-garbanzos', name: 'Curry de garbanzos con arroz basmati', short: 'Curry de garbanzos',
  desc: 'Garbanzos en salsa de tomate especiada con comino y curry. Menos de un euro por ración.',
  type: 'legumbres', meals: ['comida', 'cena'], cuisine: 'india', time: [10, 20], diff: 1, serves: 3, tags: ['tupper'],
  ings: [['garbanzos', 400, 'g'], ['tomate-triturado', 400, 'g', { alt: ['tomate-frito', 'tomate'] }], ['cebolla', 1, 'ud'], ['ajo', 2, 'diente'], ['curry', 1, 'cda'], ['comino', 1, 'cdta'], ['leche-coco', 200, 'ml', { opt: true, alt: ['nata'] }], ['arroz', 200, 'g'], ['cilantro', null, null, { opt: true }], ['aceite', 2, 'cda'], ['sal']],
  steps: [['Cuece el arroz basmati.', 12], ['Sofríe la cebolla y el ajo con el curry y el comino.', 6], ['Añade el tomate y cuece.', 5], ['Incorpora los garbanzos (y la leche de coco) y deja que espese.', 8], ['Termina con cilantro.']],
  tip: 'Con el comino y el cilantro de tu despensa, sale por menos de 1 € por ración.', tools: ['Cazuela', 'Cazo'] });

r({ id: 'tacos-carne', name: 'Tacos de carne picada',
  desc: 'Carne especiada con comino y pimentón, tomate fresco y unas gotas de limón.',
  type: 'cena-rapida', meals: ['cena'], cuisine: 'mexicana', time: [10, 12], diff: 1, serves: 2, tags: [],
  ings: [['tortillas', 6, 'ud'], ['carne-picada', 300, 'g', { alt: ['alubias', 'lentejas'] }], ['cebolla', 0.5, 'ud'], ['tomate', 2, 'ud'], ['comino', 1, 'cdta'], ['pimenton', 1, 'cdta'], ['lechuga', null, null, { opt: true }], ['queso-rallado', 40, 'g', { opt: true }], ['limon', 0.5, 'ud', { opt: true }], ['aceite', 1, 'cda'], ['sal']],
  steps: [['Sofríe la cebolla picada.', 4], ['Añade la carne con el comino y el pimentón y dórala.', 8], ['Calienta las tortillas en la sartén.'], ['Monta con tomate picado, lechuga, queso y limón.']],
  tip: 'Estira la carne con alubias o lentejas cocidas y salen 8 tacos.', tools: ['Sartén'] });

r({ id: 'hummus', name: 'Hummus casero con crudités', short: 'Hummus casero',
  desc: 'Crema de garbanzos con limón y comino para picar con zanahoria y pepino.',
  type: 'snack', meals: ['merienda', 'cena'], cuisine: 'oriente-medio', time: [10, 0], diff: 1, serves: 4, tags: ['fria'],
  ings: [['garbanzos', 400, 'g'], ['limon', 1, 'ud'], ['ajo', 1, 'diente'], ['comino', 0.5, 'cdta'], ['tahini', 1, 'cda', { opt: true }], ['zanahoria', 2, 'ud'], ['pepino', 1, 'ud', { opt: true }], ['aceite', 3, 'cda'], ['pimenton', 1, 'pizca'], ['sal']],
  steps: [['Escurre los garbanzos y reserva un poco del líquido.'], ['Tritúralos con limón, ajo, comino, aceite, tahini y un chorrito del líquido.', 3], ['Sirve con pimentón y aceite, y bastones de zanahoria y pepino.']],
  tip: 'Sin tahini también sale rico: añade una cucharada más de aceite.', tools: ['Batidora'] });

r({ id: 'shakshuka', name: 'Shakshuka de huevos y pimiento', short: 'Shakshuka',
  desc: 'Huevos cocinados en salsa de tomate y pimiento con comino. Para mojar pan.',
  type: 'huevos', meals: ['cena', 'desayuno'], cuisine: 'oriente-medio', time: [5, 20], diff: 1, serves: 2, tags: [],
  ings: [['huevo', 4, 'ud'], ['tomate-triturado', 400, 'g', { alt: ['tomate', 'tomate-frito'] }], ['pimiento', 1, 'ud', { alt: ['pimientos-congelados', 'piquillo'] }], ['cebolla', 0.5, 'ud'], ['ajo', 1, 'diente'], ['comino', 1, 'cdta'], ['pimenton', 1, 'cdta'], ['perejil', null, null, { opt: true, alt: ['cilantro'] }], ['pan', 4, 'rebanada', { opt: true }], ['aceite', 2, 'cda'], ['sal']],
  steps: [['Sofríe la cebolla, el pimiento y el ajo.', 6], ['Añade las especias y el tomate y cuece.', 8], ['Haz huecos, casca los huevos, tapa y deja que cuajen.', 6], ['Termina con hierbas y sirve con pan.']],
  tip: 'Plato de despensa: tomate en bote y huevos dan una cena completa.', tools: ['Sartén con tapa'] });

r({ id: 'coliflor-horno', name: 'Coliflor asada con especias', short: 'Coliflor asada',
  desc: 'Ramilletes dorados con pimentón y comino. La coliflor está en plena temporada.',
  type: 'verdura', meals: ['cena', 'comida'], cuisine: 'casera', time: [10, 30], diff: 1, serves: 2, tags: ['horno'], season: [10, 11, 12, 1, 2, 3],
  ings: [['coliflor', 1, 'ud', { alt: ['brocoli'] }], ['aceite', 3, 'cda'], ['pimenton', 1, 'cdta'], ['comino', 0.5, 'cdta'], ['ajo', 2, 'diente'], ['limon', 0.5, 'ud', { opt: true }], ['yogur', 1, 'ud', { opt: true, note: 'para la salsa' }], ['sal']],
  steps: [['Corta la coliflor en ramilletes y los tallos en rodajas finas.', 5], ['Mezcla con aceite, especias, ajo picado y sal.'], ['Asa a 220 °C dando la vuelta a mitad.', 28], ['Sirve con limón y salsa de yogur.']],
  tip: 'Los tallos también se asan: córtalos finos y no tires nada.', tools: ['Horno', 'Bandeja'] });

r({ id: 'crema-puerro', name: 'Crema de puerro y patata', short: 'Crema de puerro',
  desc: 'Cena de cuchara suave y barata con puerro de temporada.',
  type: 'sopa', meals: ['cena'], cuisine: 'casera', time: [10, 25], diff: 1, serves: 3, tags: ['cuchara', 'tupper'], season: [10, 11, 12, 1, 2, 3],
  ings: [['puerro', 2, 'ud'], ['patata', 2, 'ud'], ['cebolla', 0.5, 'ud', { opt: true }], ['caldo', 1, 'pastilla'], ['leche', 100, 'ml', { alt: ['nata'] }], ['mantequilla', 10, 'g', { opt: true }], ['aceite', 1, 'cda'], ['sal'], ['pimienta']],
  steps: [['Pocha el puerro y la cebolla.', 8], ['Añade la patata, cubre con agua y el caldo.', 20], ['Tritura con la leche.']],
  tip: 'Usa también la parte verde del puerro en el caldo: más sabor y nada se tira.', tools: ['Olla', 'Batidora'] });

r({ id: 'flan-huevo', name: 'Flan de huevo casero', short: 'Flan de huevo',
  desc: 'El de toda la vida: cuatro ingredientes, caramelo casero y una textura que tiembla al servirlo.',
  type: 'postre', meals: ['merienda'], cuisine: 'española', time: [15, 45], diff: 2, serves: 6, tags: ['horno'],
  ings: [['huevo', 4, 'ud'], ['leche', 500, 'ml'], ['azucar', 200, 'g', { note: '120 g para el flan y 80 g para el caramelo' }], ['limon', 1, 'ud', { opt: true, note: 'la piel' }], ['canela', 1, 'pizca', { opt: true }]],
  steps: [['Haz el caramelo: funde 80 g de azúcar a fuego medio sin remover hasta que esté dorado y cúbrelo en el fondo de la flanera.', 6], ['Calienta la leche con la piel de limón y deja que repose unos minutos.', 5], ['Bate los huevos con el resto del azúcar, añade la leche colada y vierte sobre el caramelo.'], ['Cuece al baño maría en el horno a 170 °C hasta que al pinchar salga limpio.', 45], ['Deja que enfríe y guárdalo en la nevera al menos 4 horas antes de desmoldar.']],
  tip: 'De un día para otro está todavía mejor: el caramelo se vuelve salsa.', tools: ['Horno', 'Flanera o moldes'] });

r({ id: 'natillas', name: 'Natillas caseras con galleta', short: 'Natillas caseras',
  desc: 'Cremosas, con su canela y la galleta encima. En veinte minutos y con lo que suele haber en casa.',
  type: 'postre', meals: ['merienda'], cuisine: 'española', time: [10, 18], diff: 1, serves: 4, tags: [],
  ings: [['leche', 500, 'ml'], ['huevo', 3, 'ud', { note: 'solo las yemas' }], ['azucar', 100, 'g'], ['harina', 25, 'g', { note: 'mejor maicena' }], ['canela', 1, 'rama'], ['limon', 1, 'ud', { opt: true, note: 'la piel' }], ['galletas', 4, 'ud', { opt: true }]],
  steps: [['Calienta la leche con la canela y la piel de limón, sin que llegue a hervir, y déjala reposar.', 8], ['Mezcla las yemas con el azúcar y la maicena hasta que no queden grumos.'], ['Cuela la leche sobre la mezcla y cocina a fuego bajo sin dejar de remover hasta que espese.', 8], ['Reparte en cuencos, pon una galleta encima y deja enfriar.']],
  tip: 'Guarda las claras: valen para una tortilla o unos merengues. Aquí no se tira nada.', tools: ['Cazo', 'Varillas'] });

r({ id: 'galletas-avena', name: 'Galletas de avena y plátano', short: 'Galletas de avena',
  desc: 'Dos ingredientes y un horno: la mejor salida para los plátanos con manchas.',
  type: 'postre', meals: ['merienda', 'desayuno'], cuisine: 'casera', time: [10, 15], diff: 1, serves: 4, tags: ['aprovechamiento', 'horno'],
  ings: [['platano', 2, 'ud', { note: 'cuanto más maduros, mejor' }], ['avena', 150, 'g'], ['chocolate', 40, 'g', { opt: true }], ['canela', 1, 'pizca', { opt: true }]],
  steps: [['Precalienta el horno a 180 °C y chafa los plátanos con un tenedor.', 3], ['Mezcla con la avena, la canela y el chocolate troceado.'], ['Forma bolitas, aplánalas sobre papel de horno y hornea hasta que se doren.', 15]],
  tip: 'Aguantan cinco días en un bote cerrado. Si las quieres más crujientes, dales 3 minutos más.', tools: ['Horno', 'Bandeja'] });

r({ id: 'magdalenas', name: 'Magdalenas caseras', short: 'Magdalenas',
  desc: 'Esponjosas y con su copete de azúcar, como las de la panadería pero hechas en casa.',
  type: 'postre', meals: ['desayuno', 'merienda'], cuisine: 'española', time: [15, 16], diff: 1, serves: 6, tags: ['horno'],
  ings: [['huevo', 3, 'ud'], ['azucar', 150, 'g'], ['aceite', 150, 'ml'], ['leche', 75, 'ml'], ['harina', 200, 'g'], ['levadura', 1, 'sobre'], ['limon', 1, 'ud', { opt: true, note: 'la ralladura' }]],
  steps: [['Bate los huevos con el azúcar hasta que blanqueen y doblen su volumen.', 5], ['Añade el aceite, la leche y la ralladura de limón.'], ['Incorpora la harina con la levadura y deja la masa 30 minutos en la nevera.', 30], ['Llena las cápsulas hasta dos tercios, espolvorea azúcar y hornea a 200 °C.', 16]],
  tip: 'El secreto del copete: masa bien fría y horno muy caliente.', tools: ['Horno', 'Cápsulas', 'Varillas'] });

r({ id: 'tarta-queso', name: 'Tarta de queso al horno', short: 'Tarta de queso',
  desc: 'Cremosa por dentro y tostada por fuera, sin base ni complicaciones.',
  type: 'postre', meals: ['merienda'], cuisine: 'española', time: [10, 35], diff: 1, serves: 8, tags: ['horno'],
  ings: [['queso-crema', 400, 'g'], ['huevo', 3, 'ud'], ['nata', 200, 'ml'], ['azucar', 120, 'g'], ['harina', 15, 'g'], ['galletas', 8, 'ud', { opt: true, note: 'si quieres base' }], ['mantequilla', 40, 'g', { opt: true, alt: ['margarina'] }]],
  steps: [['Precalienta el horno a 200 °C y forra el molde con papel de horno arrugado.', 3], ['Bate el queso con el azúcar; añade los huevos de uno en uno.'], ['Incorpora la nata y la harina tamizada sin batir de más.'], ['Hornea hasta que esté dorada por fuera y aún tiemble en el centro.', 32], ['Deja enfriar a temperatura ambiente y después en la nevera.']],
  tip: 'Debe salir del horno temblando: termina de cuajar mientras se enfría.', tools: ['Horno', 'Molde redondo', 'Varillas'] });

r({ id: 'compota-manzana', name: 'Compota de manzana con canela', short: 'Compota de manzana',
  desc: 'Para las manzanas arrugadas o con golpes: quince minutos al fuego y un postre que huele a casa.',
  type: 'postre', meals: ['merienda', 'desayuno'], cuisine: 'casera', time: [10, 15], diff: 1, serves: 4, tags: ['aprovechamiento'],
  ings: [['manzana', 4, 'ud'], ['azucar', 2, 'cda', { opt: true, alt: ['miel'] }], ['canela', 1, 'cdta'], ['limon', 1, 'ud', { opt: true, note: 'unas gotas' }]],
  steps: [['Pela las manzanas, quítales el corazón y córtalas en dados.', 5], ['Cuécelas tapadas con la canela, el azúcar y un chorrito de agua a fuego bajo.', 15], ['Cháfalas con un tenedor o tritúralas, según te guste.']],
  tip: 'Aguanta cinco días en la nevera y se congela muy bien. Va genial con yogur.', tools: ['Cazo'] });

r({ id: 'arroz-con-leche', name: 'Arroz con leche',
  desc: 'Postre de cuchara con canela y limón, con ingredientes que casi siempre tienes.',
  type: 'postre', meals: ['merienda'], cuisine: 'española', time: [5, 40], diff: 1, serves: 4, tags: [],
  ings: [['arroz', 100, 'g'], ['leche', 1000, 'ml'], ['azucar', 80, 'g'], ['limon', 1, 'ud', { note: 'la piel' }], ['canela', 1, 'cdta']],
  steps: [['Hierve la leche con la piel de limón y la canela en rama o una pizca en polvo.', 5], ['Añade el arroz y cuece a fuego suave removiendo a menudo.', 35], ['Añade el azúcar los últimos minutos y espolvorea canela.', 5]],
  tip: 'Con arroz redondo queda más cremoso.', tools: ['Cazo'] });

r({ id: 'sopa-ajo', name: 'Sopa de ajo castellana', short: 'Sopa de ajo',
  desc: 'Pan duro, ajo y pimentón convertidos en una sopa reconfortante con huevo.',
  type: 'sopa', meals: ['cena'], cuisine: 'española', time: [5, 18], diff: 1, serves: 2, tags: ['aprovechamiento', 'cuchara'],
  ings: [['pan', 4, 'rebanada', { note: 'mejor del día anterior' }], ['ajo', 4, 'diente'], ['huevo', 2, 'ud'], ['pimenton', 1, 'cdta'], ['caldo', 1, 'pastilla'], ['jamon', 40, 'g', { opt: true, alt: ['chorizo'] }], ['aceite', 3, 'cda'], ['sal']],
  steps: [['Dora el ajo laminado (y el jamón) en aceite.', 2], ['Añade el pan en trozos y el pimentón fuera del fuego.', 2], ['Cubre con agua y el caldo, y hierve.', 10], ['Casca los huevos dentro y deja que cuajen.', 4]],
  tip: 'Nació para aprovechar el pan duro: el de ayer queda mejor que el fresco.', tools: ['Cazuela'] });

r({ id: 'huevos-rotos', name: 'Huevos rotos con patatas y chorizo', short: 'Huevos rotos',
  desc: 'Patatas crujientes, huevo de yema líquida y chorizo. Imposible fallar.',
  type: 'huevos', meals: ['cena', 'comida'], cuisine: 'española', time: [5, 20], diff: 1, serves: 2, tags: [],
  ings: [['patata', 3, 'ud', { alt: ['patatas-fritas'] }], ['huevo', 4, 'ud'], ['chorizo', 60, 'g', { alt: ['jamon', 'bacon'] }], ['aceite', 4, 'cda'], ['sal'], ['pimenton', 1, 'pizca', { opt: true }]],
  steps: [['Fríe las patatas en bastones (o ásalas en el horno).', 18], ['Dora el chorizo.', 2], ['Fríe los huevos y rómpelos sobre las patatas.', 3]],
  tip: 'Versión ligera: patatas al horno o en freidora de aire.', tools: ['Sartén'] });

for (const x of WORLD) R.push(x);
export const RECIPES = R;
export const RECIPE = Object.fromEntries(R.map((x) => [x.id, x]));
export const TYPE_LABEL = {
  pasta: 'Pasta', legumbres: 'Legumbres', carne: 'Carne', arroz: 'Arroz', huevos: 'Huevos', verdura: 'Verdura',
  sopa: 'Sopa y crema', guiso: 'Guiso', ensalada: 'Ensalada', 'cena-rapida': 'Cena rápida', postre: 'Dulce',
  desayuno: 'Desayuno', snack: 'Para picar', pescado: 'Pescado',
};
export const CUISINE_LABEL = {
  casera: 'Casera', española: 'Española', italiana: 'Italiana', mexicana: 'Mexicana', india: 'India', 'oriente-medio': 'Oriente Medio',
  asiatica: 'Asiática', gallega: 'Gallega', asturiana: 'Asturiana', internacional: 'Internacional',
};
export const MEAL_LABEL = { desayuno: 'Desayuno', media: 'Media mañana', comida: 'Comida', merienda: 'Merienda', cena: 'Cena' };
export const DIFF_LABEL = ['', 'Fácil', 'Media', 'Elaborada'];
