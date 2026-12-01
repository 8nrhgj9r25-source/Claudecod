// Rinde — categories, ingredient dictionary and product → ingredient matching.
// Regexes run on normalized text (lowercase, no accents). Order matters: first match wins.
import { stripAccents } from '../core/util.js';

export const CATEGORIES = [
  { id: 'fruta-verdura', name: 'Fruta y verdura', short: 'Fruta y verdura', emoji: 'brocoli', food: true },
  { id: 'panaderia', name: 'Pan y desayuno', short: 'Pan y desayuno', emoji: 'croissant', food: true },
  { id: 'carne', name: 'Carne y embutidos', short: 'Carne', emoji: 'carne', food: true },
  { id: 'pescado', name: 'Pescado y marisco', short: 'Pescado', emoji: 'pescado', food: true },
  { id: 'lacteos', name: 'Lácteos y huevos', short: 'Lácteos y huevos', emoji: 'queso', food: true },
  { id: 'despensa', name: 'Pasta, arroz y despensa', short: 'Despensa', emoji: 'pasta', food: true },
  { id: 'conservas', name: 'Conservas y preparados', short: 'Conservas', emoji: 'lata', food: true },
  { id: 'dulces', name: 'Dulces y snacks', short: 'Dulces', emoji: 'chocolate', food: true },
  { id: 'bebidas', name: 'Bebidas', short: 'Bebidas', emoji: 'zumo', food: true },
  { id: 'congelados', name: 'Congelados', short: 'Congelados', emoji: 'hielo', food: true },
  { id: 'limpieza', name: 'Limpieza y hogar', short: 'Hogar', emoji: 'esponja', food: false },
  { id: 'higiene', name: 'Higiene y cuidado', short: 'Higiene', emoji: 'gel', food: false },
  { id: 'otros', name: 'Otros', short: 'Otros', emoji: 'bolsas', food: false },
];
export const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
export const DEFAULT_AISLES = CATEGORIES.map((c) => c.id);
export const catName = (id) => (CAT[id] || CAT.otros).name;

/** Category names used by the original "Compra mensual" app (Dia tickets) */
export const LEGACY_CAT = {
  'Carnes y embutidos': 'carne', 'Lácteos, quesos y huevos': 'lacteos', 'Postres y dulces': 'dulces',
  Congelados: 'congelados', 'Platos preparados y conservas': 'conservas', 'Pasta, arroz y salsas': 'despensa',
  'Frutas, verduras y hortalizas': 'fruta-verdura', 'Desayuno y cereales': 'panaderia', Bebidas: 'bebidas',
  'Limpieza y hogar': 'limpieza',
};

// ---------------------------------------------------------------------------
// Ingredient dictionary.
// life: days a freshly bought unit usually lasts (perishable if ≤ 14)
// ref: orientative price [€, per] used ONLY when the user has no price of their own (labelled as estimate)
// g: grams per unit (to convert "2 ud" into weight for cost estimates)
// season: months (1-12) when it is at its best in Spain
// diet flags: meat, fish, dairy, egg, gluten
// ---------------------------------------------------------------------------
const D = [];
function I(key, name, emoji, cat, store, life, opts = {}) { D.push({ key, name, emoji, cat, store, life, ...opts }); }

// Fruta y verdura
I('tomate', 'Tomate', 'tomate', 'fruta-verdura', 'despensa', 8, { ref: [2.2, 'kg'], g: 150, season: [6, 7, 8, 9, 10] });
I('calabacin', 'Calabacín', 'calabacin', 'fruta-verdura', 'nevera', 8, { ref: [1.8, 'kg'], g: 300, season: [5, 6, 7, 8, 9] });
I('berenjena', 'Berenjena', 'berenjena', 'fruta-verdura', 'nevera', 8, { ref: [2.0, 'kg'], g: 300, season: [6, 7, 8, 9, 10] });
I('pimiento', 'Pimiento', 'pimiento', 'fruta-verdura', 'nevera', 10, { ref: [2.8, 'kg'], g: 180, season: [6, 7, 8, 9, 10] });
I('cebolla', 'Cebolla', 'cebolla', 'fruta-verdura', 'despensa', 30, { ref: [1.3, 'kg'], g: 150 });
I('ajo', 'Ajo', 'ajo', 'fruta-verdura', 'despensa', 45, { ref: [7.0, 'kg'], g: 6, per: 'diente' });
I('patata', 'Patata', 'patata', 'fruta-verdura', 'despensa', 30, { ref: [1.3, 'kg'], g: 200 });
I('zanahoria', 'Zanahoria', 'zanahoria', 'fruta-verdura', 'nevera', 21, { ref: [1.1, 'kg'], g: 100 });
I('champinon', 'Champiñones', 'champinon', 'fruta-verdura', 'nevera', 5, { ref: [4.5, 'kg'], g: 20 });
I('puerro', 'Puerro', 'verdura', 'fruta-verdura', 'nevera', 14, { ref: [2.5, 'kg'], g: 200, season: [10, 11, 12, 1, 2, 3] });
I('calabaza', 'Calabaza', 'calabaza', 'fruta-verdura', 'despensa', 21, { ref: [1.8, 'kg'], g: 800, season: [9, 10, 11, 12, 1, 2] });
I('coliflor', 'Coliflor', 'brocoli', 'fruta-verdura', 'nevera', 8, { ref: [2.0, 'ud'], g: 900, season: [10, 11, 12, 1, 2, 3] });
I('brocoli', 'Brócoli', 'brocoli', 'fruta-verdura', 'nevera', 7, { ref: [3.0, 'kg'], g: 400, season: [10, 11, 12, 1, 2, 3] });
I('lechuga', 'Lechuga', 'verdura', 'fruta-verdura', 'nevera', 6, { ref: [1.0, 'ud'], g: 300 });
I('espinacas', 'Espinacas', 'verdura', 'fruta-verdura', 'nevera', 5, { ref: [1.6, 'ud'], g: 300, season: [10, 11, 12, 1, 2, 3, 4] });
I('pepino', 'Pepino', 'calabacin', 'fruta-verdura', 'nevera', 10, { ref: [1.5, 'kg'], g: 300, season: [5, 6, 7, 8, 9] });
I('perejil', 'Perejil', 'hierbas', 'fruta-verdura', 'nevera', 7, { ref: [1.0, 'ud'], g: 50 });
I('cilantro', 'Cilantro', 'hierbas', 'despensa', 'despensa', 365, { ref: [1.85, 'ud'], g: 15 });
I('limon', 'Limón', 'limon', 'fruta-verdura', 'nevera', 21, { ref: [2.0, 'kg'], g: 120, season: [11, 12, 1, 2, 3, 4, 5] });
I('platano', 'Plátano', 'platano', 'fruta-verdura', 'despensa', 6, { ref: [1.6, 'kg'], g: 130 });
I('manzana', 'Manzana', 'manzana', 'fruta-verdura', 'nevera', 21, { ref: [2.0, 'kg'], g: 180, season: [8, 9, 10, 11, 12, 1] });
I('naranja', 'Naranja o mandarina', 'naranja', 'fruta-verdura', 'despensa', 14, { ref: [1.6, 'kg'], g: 150, season: [11, 12, 1, 2, 3, 4] });
I('aguacate', 'Aguacate', 'aguacate', 'fruta-verdura', 'despensa', 5, { ref: [5.0, 'kg'], g: 200, season: [11, 12, 1, 2, 3, 4] });
I('fruta', 'Fruta variada', 'manzana', 'fruta-verdura', 'despensa', 10, { ref: [2.2, 'kg'], g: 150 });
// Huevos y lácteos
I('huevo', 'Huevos', 'huevo', 'lacteos', 'nevera', 28, { ref: [0.25, 'ud'], g: 60, egg: true });
I('leche', 'Leche', 'leche', 'lacteos', 'despensa', 60, { ref: [0.95, 'l'], dairy: true });
I('nata', 'Nata para cocinar', 'leche', 'lacteos', 'nevera', 30, { ref: [1.2, 'ud'], g: 200, dairy: true });
I('mantequilla', 'Mantequilla', 'mantequilla', 'lacteos', 'nevera', 60, { ref: [13, 'kg'], dairy: true });
I('margarina', 'Margarina', 'mantequilla', 'lacteos', 'nevera', 90, { ref: [3.0, 'kg'] });
I('yogur', 'Yogur', 'yogur', 'lacteos', 'nevera', 21, { ref: [0.3, 'ud'], g: 125, dairy: true });
I('queso-rallado', 'Queso rallado', 'queso', 'lacteos', 'nevera', 30, { ref: [9.0, 'kg'], dairy: true });
I('mozzarella', 'Mozzarella', 'queso', 'lacteos', 'nevera', 14, { ref: [8.0, 'kg'], g: 125, dairy: true });
I('queso-crema', 'Queso crema', 'queso', 'lacteos', 'nevera', 30, { ref: [10.5, 'kg'], dairy: true });
I('queso-lonchas', 'Queso en lonchas', 'queso', 'lacteos', 'nevera', 25, { ref: [7.0, 'kg'], g: 20, dairy: true });
I('queso-tierno', 'Queso tierno', 'queso', 'lacteos', 'nevera', 30, { ref: [9.0, 'kg'], dairy: true });
// Carne
I('carne-picada', 'Carne picada', 'carne', 'carne', 'nevera', 2, { ref: [7.5, 'kg'], meat: true });
I('pechuga-pollo', 'Pechuga de pollo', 'pollo', 'carne', 'nevera', 3, { ref: [7.9, 'kg'], meat: true });
I('pollo-cuartos', 'Pollo (cuartos o muslos)', 'pollo', 'carne', 'nevera', 3, { ref: [3.5, 'kg'], meat: true });
I('pollo-empanado', 'Pollo empanado', 'pollo', 'carne', 'nevera', 4, { ref: [9.0, 'kg'], meat: true, gluten: true });
I('cerdo-tacos', 'Cerdo en tacos', 'carne', 'carne', 'nevera', 3, { ref: [6.0, 'kg'], meat: true });
I('lomo-cerdo', 'Filetes de lomo', 'carne', 'carne', 'nevera', 3, { ref: [6.9, 'kg'], meat: true });
I('ternera', 'Ternera', 'carne', 'carne', 'nevera', 3, { ref: [16, 'kg'], meat: true });
I('chorizo', 'Chorizo', 'embutido', 'carne', 'nevera', 45, { ref: [10, 'kg'], meat: true });
I('jamon', 'Jamón', 'hueso', 'carne', 'nevera', 30, { ref: [15, 'kg'], meat: true });
I('compango', 'Compango', 'hueso', 'carne', 'nevera', 60, { ref: [10.8, 'kg'], meat: true });
I('bacon', 'Bacon', 'embutido', 'carne', 'nevera', 20, { ref: [9, 'kg'], meat: true });
// Pescado
I('atun', 'Atún en lata', 'lata', 'conservas', 'despensa', 900, { ref: [0.65, 'ud'], g: 56, fish: true });
I('salpicon', 'Salpicón de marisco', 'gamba', 'pescado', 'nevera', 3, { ref: [12.5, 'kg'], fish: true });
I('pescado-blanco', 'Pescado blanco', 'pescado', 'pescado', 'nevera', 2, { ref: [9, 'kg'], fish: true });
I('salmon', 'Salmón', 'pescado', 'pescado', 'nevera', 2, { ref: [15, 'kg'], fish: true });
I('gambas', 'Gambas', 'gamba', 'pescado', 'congelador', 90, { ref: [10, 'kg'], fish: true });
// Despensa
I('pasta-corta', 'Pasta corta', 'pasta', 'despensa', 'despensa', 600, { ref: [1.15, 'kg'], gluten: true });
I('espagueti', 'Espaguetis', 'pasta', 'despensa', 'despensa', 600, { ref: [1.15, 'kg'], gluten: true });
I('arroz', 'Arroz', 'arroz', 'despensa', 'despensa', 600, { ref: [1.6, 'kg'] });
I('harina', 'Harina', 'harina', 'despensa', 'despensa', 300, { ref: [0.95, 'kg'], staple: true, gluten: true });
I('pan-rallado', 'Pan rallado', 'pan', 'despensa', 'despensa', 200, { ref: [2.0, 'kg'], staple: true, gluten: true });
I('aceite', 'Aceite', 'aceite', 'despensa', 'despensa', 365, { ref: [4.0, 'l'], staple: true });
I('sal', 'Sal', 'sal', 'despensa', 'despensa', 2000, { ref: [0.4, 'kg'], staple: true });
I('pimienta', 'Pimienta', 'sal', 'despensa', 'despensa', 900, { ref: [20, 'kg'], staple: true });
I('azucar', 'Azúcar', 'miel', 'despensa', 'despensa', 2000, { ref: [1.2, 'kg'], staple: true });
I('pimenton', 'Pimentón', 'guindilla', 'despensa', 'despensa', 700, { ref: [17, 'kg'], staple: true });
I('oregano', 'Orégano', 'hierbas', 'despensa', 'despensa', 700, { ref: [30, 'kg'], staple: true });
I('canela', 'Canela', 'hierbas', 'despensa', 'despensa', 700, { ref: [30, 'kg'], staple: true });
I('comino', 'Comino', 'sal', 'despensa', 'despensa', 700, { ref: [19, 'kg'] });
I('curry', 'Curry en polvo', 'curry', 'despensa', 'despensa', 700, { ref: [25, 'kg'] });
I('guindilla', 'Guindilla', 'guindilla', 'despensa', 'despensa', 700, { ref: [1.2, 'ud'] });
I('levadura', 'Levadura química', 'harina', 'despensa', 'despensa', 400, { ref: [0.25, 'ud'], g: 16 });
I('caldo', 'Caldo (pastillas)', 'olla', 'conservas', 'despensa', 365, { ref: [0.13, 'ud'], g: 10 });
I('colorante', 'Colorante alimentario', 'sal', 'despensa', 'despensa', 700, { ref: [11, 'kg'] });
I('vinagre', 'Vinagre', 'tarro', 'despensa', 'despensa', 700, { ref: [0.9, 'l'] });
I('salsa-soja', 'Salsa de soja', 'tarro', 'despensa', 'despensa', 700, { ref: [4.8, 'l'], gluten: true });
I('miel', 'Miel', 'miel', 'despensa', 'despensa', 900, { ref: [7, 'kg'] });
I('tahini', 'Tahini', 'tarro', 'despensa', 'despensa', 300, { ref: [12, 'kg'] });
I('leche-coco', 'Leche de coco', 'coco', 'conservas', 'despensa', 500, { ref: [1.6, 'ud'], g: 400 });
I('tomate-frito', 'Tomate frito', 'lata', 'conservas', 'despensa', 365, { ref: [1.65, 'kg'] });
I('tomate-triturado', 'Tomate triturado', 'lata', 'conservas', 'despensa', 500, { ref: [1.3, 'kg'] });
I('maiz', 'Maíz dulce', 'maiz', 'conservas', 'despensa', 700, { ref: [0.42, 'ud'], g: 70 });
I('piquillo', 'Pimientos del piquillo', 'pimiento', 'conservas', 'despensa', 700, { ref: [0.12, 'ud'], g: 25 });
I('lentejas', 'Lentejas cocidas', 'legumbres', 'conservas', 'despensa', 700, { ref: [2.25, 'kg'] });
I('garbanzos', 'Garbanzos cocidos', 'legumbres', 'conservas', 'despensa', 700, { ref: [2.25, 'kg'] });
I('alubias', 'Alubias cocidas', 'legumbres', 'conservas', 'despensa', 700, { ref: [2.25, 'kg'] });
I('fabada-lata', 'Fabada en lata', 'lata', 'conservas', 'despensa', 700, { ref: [1.45, 'ud'], g: 435, meat: true });
I('masa-pizza', 'Masa de pizza', 'pizza', 'conservas', 'nevera', 20, { ref: [1.69, 'ud'], gluten: true });
I('masa-empanada', 'Masa de empanada', 'empanada', 'conservas', 'nevera', 20, { ref: [1.39, 'ud'], gluten: true });
I('tortillas', 'Tortillas de trigo', 'taco', 'panaderia', 'despensa', 30, { ref: [0.2, 'ud'], gluten: true });
I('pan', 'Pan o brioche', 'pan', 'panaderia', 'despensa', 7, { ref: [0.12, 'ud'], g: 25, per: 'rebanada', gluten: true });
I('cereales', 'Cereales', 'harina', 'panaderia', 'despensa', 120, { ref: [4.8, 'kg'], gluten: true });
I('avena', 'Copos de avena', 'harina', 'panaderia', 'despensa', 300, { ref: [2.0, 'kg'] });
I('chocolate', 'Chocolate o cacao', 'chocolate', 'dulces', 'despensa', 300, { ref: [11, 'kg'] });
I('galletas', 'Galletas', 'galleta', 'dulces', 'despensa', 120, { ref: [4.0, 'kg'], gluten: true });
// Congelados
I('patatas-fritas', 'Patatas fritas congeladas', 'patatas-fritas', 'congelados', 'congelador', 180, { ref: [1.85, 'kg'] });
I('pimientos-congelados', 'Pimientos congelados', 'pimiento', 'congelados', 'congelador', 180, { ref: [2.7, 'kg'] });
I('croquetas', 'Croquetas', 'croqueta', 'congelados', 'congelador', 180, { ref: [0.14, 'ud'], g: 33, gluten: true, meat: true });
I('guisantes', 'Guisantes', 'guisante', 'congelados', 'congelador', 180, { ref: [2.5, 'kg'] });

export const INGREDIENTS = D;
export const ING = Object.fromEntries(D.map((d) => [d.key, d]));
export const ingName = (k) => (ING[k] ? ING[k].name : k);
export const isPerishable = (k) => (ING[k] ? ING[k].life <= 14 : false);
export const DEFAULT_STAPLES = D.filter((d) => d.staple).map((d) => d.key);

// ---------------------------------------------------------------------------
// Product name → ingredient key. Only food categories are matched.
// ---------------------------------------------------------------------------
const RULES = [
  [/postre de soja|yogur|kefir|bifidus/, 'yogur'],
  [/cereales|muesli|granola|copos de maiz/, 'cereales'],
  [/croquetas?/, 'croquetas'],
  [/piquillo/, 'piquillo'],
  [/mezcla de pimientos|pimientos? (congelad|asad)|salteado de verduras|verduras congeladas|wok de verduras/, 'pimientos-congelados'],
  [/patatas? (corte|fritas|prefritas|gajo|bravas)|corte clasico/, 'patatas-fritas'],
  [/tomate frito/, 'tomate-frito'],
  [/tomate (natural )?(triturado|troceado)|tomate natural/, 'tomate-triturado'],
  [/vinagre/, 'vinagre'],
  [/salsa de soja/, 'salsa-soja'],
  [/avecrem|pastillas? de caldo|caldo (de )?(pollo|verdura|carne|pescado)/, 'caldo'],
  [/masa.*pizza|base.*pizza/, 'masa-pizza'],
  [/masa.*empanada|hojaldre|masa quebrada/, 'masa-empanada'],
  [/fabada/, 'fabada-lata'],
  [/compango/, 'compango'],
  [/salpicon/, 'salpicon'],
  [/\batun\b|bonito del norte/, 'atun'],
  [/salmon/, 'salmon'],
  [/merluza|bacalao|dorada|lubina|pescadilla|abadejo/, 'pescado-blanco'],
  [/gambas?|langostinos?/, 'gambas'],
  [/rallad/, 'queso-rallado'],
  [/mozzarella/, 'mozzarella'],
  [/philadelphia|queso crema|queso (de )?untar|cream cheese/, 'queso-crema'],
  [/queso (tierno|semi|curado|manchego|mezcla|fresco)/, 'queso-tierno'],
  [/lonchas|gouda|edam|havarti|cheddar/, 'queso-lonchas'],
  [/mantequilla/, 'mantequilla'],
  [/margarina/, 'margarina'],
  [/\bnata\b(?!.*sandwich)|crema de leche/, 'nata'],
  [/leche de coco/, 'leche-coco'],
  [/\bleche\b/, 'leche'],
  [/huevos?\b/, 'huevo'],
  [/carne picada|picada (mixta|de vacuno|de ternera|de cerdo)/, 'carne-picada'],
  [/empanad[oa]s? de pollo|pollo empanado|solomillos? de pollo|nuggets/, 'pollo-empanado'],
  [/pechuga|filetes? de pollo|pollo (fileteado|corte fino)/, 'pechuga-pollo'],
  [/cuartos|muslos?|contramuslos?|alitas|pollo entero|jamoncitos/, 'pollo-cuartos'],
  [/cerdo a tacos|tacos de cerdo|magro|cerdo en dados/, 'cerdo-tacos'],
  [/lomo/, 'lomo-cerdo'],
  [/ternera|vacuno|escalop|anojo/, 'ternera'],
  [/chorizo/, 'chorizo'],
  [/jamon/, 'jamon'],
  [/bacon|panceta|beicon|tocino/, 'bacon'],
  [/macarr|penne|plumas|helices|fusilli|tiburones|pasta corta|farfalle|lazos|tornillos/, 'pasta-corta'],
  [/espagu|spaghet|tallarin|linguin/, 'espagueti'],
  [/\barroz\b/, 'arroz'],
  [/harina/, 'harina'],
  [/pan rallado/, 'pan-rallado'],
  [/aceite/, 'aceite'],
  [/pimenton/, 'pimenton'],
  [/comino/, 'comino'],
  [/cilantro/, 'cilantro'],
  [/oregano/, 'oregano'],
  [/canela/, 'canela'],
  [/curry/, 'curry'],
  [/colorante/, 'colorante'],
  [/levadura/, 'levadura'],
  [/\bmiel\b/, 'miel'],
  [/azucar/, 'azucar'],
  [/^sal\b|\bsal (fina|gorda|marina)/, 'sal'],
  [/pimienta/, 'pimienta'],
  [/tahin/, 'tahini'],
  [/\bmaiz\b/, 'maiz'],
  [/lentejas/, 'lentejas'],
  [/garbanzos/, 'garbanzos'],
  [/alubias|judias blancas/, 'alubias'],
  [/guisantes?/, 'guisantes'],
  [/tortillas? de trigo|wraps?|fajitas?/, 'tortillas'],
  [/brioche|pan de molde|\bpan\b|chapata|baguette|barra de pan|hogaza/, 'pan'],
  [/avena/, 'avena'],
  [/galletas?/, 'galletas'],
  [/nutella|chocolate|cacao/, 'chocolate'],
  [/calabacin/, 'calabacin'],
  [/berenjena/, 'berenjena'],
  [/pimientos?\b/, 'pimiento'],
  [/cebolla/, 'cebolla'],
  [/\bajos?\b/, 'ajo'],
  [/patatas?/, 'patata'],
  [/zanahoria/, 'zanahoria'],
  [/champi|setas?\b/, 'champinon'],
  [/puerro/, 'puerro'],
  [/calabaza/, 'calabaza'],
  [/coliflor/, 'coliflor'],
  [/brocoli/, 'brocoli'],
  [/lechuga|canonigos|rucula|brotes tiernos|escarola/, 'lechuga'],
  [/espinaca/, 'espinacas'],
  [/pepino/, 'pepino'],
  [/perejil/, 'perejil'],
  [/limon(es)?\b/, 'limon'],
  [/platano|banana/, 'platano'],
  [/manzana/, 'manzana'],
  [/naranja|mandarina|clementina/, 'naranja'],
  [/aguacate/, 'aguacate'],
  [/tomates?\b|cherry/, 'tomate'],
];
const NON_INGREDIENT_CATS = new Set(['bebidas', 'limpieza', 'higiene', 'otros']);
export function ingredientFor(name, cat) {
  if (cat && NON_INGREDIENT_CATS.has(cat)) return null;
  const n = stripAccents(String(name)).toLowerCase();
  if (cat === 'dulces' && (/natillas|tarta|tarrina|postre|crackers|sandwich|bombon/.test(n) || !/nutella|chocolate|cacao|galleta/.test(n))) return null;
  if (cat === 'congelados' && /helado|sandwich de nata|polo|tarrina|churros/.test(n)) return null;
  for (const [re, key] of RULES) if (re.test(n)) return key;
  return null;
}

// Category guess for a product name typed or read from a ticket
const CAT_RULES = [
  [/detergente|lejia|friegasuelos|lavavajillas|suavizante|limpiador|estropajo|bolsas? (de )?basura|papel de cocina|insecticida|quitagrasas|colgador wc|bayeta|fregona|recipiente|film|aluminio|servilletas|pilas/, 'limpieza'],
  [/gel de ducha|champu|jabon|desodorante|pasta de dientes|dentifrico|cepillo|crema (corporal|facial|de manos)|compresas|tampones|papel higienico|panales|toallitas|maquinilla/, 'higiene'],
  [/agua mineral|\bagua\b|refresco|\bcola\b|coca.cola|fanta|sprite|gaseosa|la casera|cerveza|\bvino\b|zumo|bebida|tonica|\bcafe\b|\bte\b|infusion|nestea|aquarius|sidra|\bcava\b/, 'bebidas'],
  [/congelad|helado|sandwich de nata|croquetas|patatas (corte|prefritas)|churros|guisantes|mezcla de pimientos|frosty|pizza congelada|nuggets/, 'congelados'],
  [/atun|sardinas|mejillones|tomate frito|tomate triturado|garbanzos|lentejas|alubias|fabada|maiz|piquillo|avecrem|caldo|conserva|masa .*pizza|masa .*empanada|salpicon|aceitunas/, 'conservas'],
  [/merluza|bacalao|salmon|dorada|lubina|gambas|langostinos|calamar|pescado|sepia|pulpo/, 'pescado'],
  [/pollo|pechuga|cerdo|lomo|ternera|vacuno|carne|chorizo|jamon|salchich|bacon|panceta|compango|morcilla|pavo|cordero|escalop|embutido|fuet|salchichon/, 'carne'],
  [/leche|yogur|queso|philadelphia|mantequilla|margarina|nata|huevos?|natillas?|flan|kefir|cuajada/, 'lacteos'],
  [/pan\b|brioche|molde|cereales|galletas? maria|tostadas|bolleria|magdalenas|croissant|avena|muesli/, 'panaderia'],
  [/nutella|chocolate|galletas|crackers|patatas fritas|snack|caramelos|chicles|bombones|tarta|tarrina|postre|natillas|gominolas|palomitas/, 'dulces'],
  [/arroz|pasta|macarr|espagu|fideos|harina|aceite|vinagre|sal\b|azucar|pimenton|comino|cilantro|oregano|especias|soja|colorante|levadura|legumbre|salsa|ketchup|mayonesa|mostaza/, 'despensa'],
  [/tomate|patata|cebolla|ajo|pimiento|calabac|berenjena|zanahoria|lechuga|platano|banana|manzana|pera|naranja|mandarina|limon|fresa|uva|kiwi|melon|sandia|aguacate|champi|puerro|calabaza|coliflor|brocoli|espinaca|pepino|perejil|fruta|verdura/, 'fruta-verdura'],
];
export function guessCategory(name) {
  const n = stripAccents(String(name)).toLowerCase();
  for (const [re, cat] of CAT_RULES) if (re.test(n)) return cat;
  return 'otros';
}

// Store-brand detection (own brands of Spanish chains) → helps "marca blanca" insights
const STORE_BRANDS = /\b(dia|hacendado|deliplus|bosque verde|carrefour|milbona|lidl|aldi|eroski|alcampo|auchan|consum|ahorramas|el corte ingles|bm|simply|gadis|froiz|ifa|coviran)\b/;
export const isStoreBrand = (name) => STORE_BRANDS.test(stripAccents(String(name)).toLowerCase());

export const STORES = ['Dia', 'Mercadona', 'Lidl', 'Carrefour', 'Aldi', 'Alcampo', 'Eroski', 'Consum', 'Ahorramás', 'El Corte Inglés', 'BM', 'Gadis', 'Mercado', 'Otro'];
const STORE_COLORS = { dia: '#C9574A', mercadona: '#4E8A5B', lidl: '#2F5E9E', carrefour: '#3B67B0', aldi: '#2B4C8C', alcampo: '#C2493F', eroski: '#C24438', consum: '#D9822B', ahorramas: '#4D8B3A', 'el corte ingles': '#2E7D4F', bm: '#B03A48', gadis: '#B8432F', mercado: '#8A6D3B' };
export function storeColor(name) {
  const n = stripAccents(String(name || '')).toLowerCase();
  for (const k of Object.keys(STORE_COLORS)) if (n.includes(k)) return STORE_COLORS[k];
  return '#2E9A63';
}
export function storeShort(name) {
  const s = String(name || 'Súper').replace(/\(.*?\)/g, '').trim();
  return s.length > 18 ? s.slice(0, 17) + '…' : s;
}

// Month → produce at its best (for "De temporada")
export function inSeason(month) {
  return D.filter((d) => d.season && d.season.includes(month)).map((d) => d.key);
}

// Common dislikes / diets offered in onboarding
export const DISLIKE_OPTIONS = [
  ['champinon', 'Champiñones'], ['cebolla', 'Cebolla'], ['berenjena', 'Berenjena'], ['pescado', 'Pescado'],
  ['picante', 'Picante'], ['cilantro', 'Cilantro'], ['queso', 'Queso'], ['huevo', 'Huevo'], ['pimiento', 'Pimiento'], ['legumbres', 'Legumbres'],
];
export const DIETS = [
  ['omnivora', 'Como de todo'], ['vegetariana', 'Vegetariana'], ['vegana', 'Vegana'], ['singluten', 'Sin gluten'], ['sinlactosa', 'Sin lactosa'],
];
