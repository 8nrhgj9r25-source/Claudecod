// Rinde — categories, ingredient dictionary and product → ingredient matching.
// Regexes run on normalized text (lowercase, no accents). Order matters: first match wins.
import { stripAccents } from '../core/util.js';

export const CATEGORIES = [
  { id: 'frutas', name: 'Frutas', short: 'Frutas', emoji: 'manzana', food: true },
  { id: 'verduras', name: 'Verduras', short: 'Verduras', emoji: 'brocoli', food: true },
  { id: 'carne', name: 'Carnes', short: 'Carnes', emoji: 'carne', food: true },
  { id: 'pescado', name: 'Pescados y mariscos', short: 'Pescados', emoji: 'pescado', food: true },
  { id: 'legumbres', name: 'Legumbres', short: 'Legumbres', emoji: 'legumbres', food: true },
  { id: 'lacteos', name: 'Lácteos', short: 'Lácteos', emoji: 'queso', food: true },
  { id: 'huevos', name: 'Huevos', short: 'Huevos', emoji: 'huevo', food: true },
  { id: 'panaderia', name: 'Panadería', short: 'Panadería', emoji: 'croissant', food: true },
  { id: 'cereales', name: 'Cereales y harinas', short: 'Cereales', emoji: 'harina', food: true },
  { id: 'pasta-arroz', name: 'Pasta y arroz', short: 'Pasta y arroz', emoji: 'pasta', food: true },
  { id: 'conservas', name: 'Conservas', short: 'Conservas', emoji: 'lata', food: true },
  { id: 'bebidas', name: 'Bebidas', short: 'Bebidas', emoji: 'zumo', food: true },
  { id: 'salsas', name: 'Salsas y condimentos', short: 'Salsas', emoji: 'aceite', food: true },
  { id: 'congelados', name: 'Congelados', short: 'Congelados', emoji: 'hielo', food: true },
  { id: 'otros-alimentos', name: 'Otros alimentos', short: 'Otros alimentos', emoji: 'galleta', food: true },
  { id: 'limpieza', name: 'Limpieza', short: 'Limpieza', emoji: 'esponja', food: false, home: true },
  { id: 'higiene', name: 'Aseo personal', short: 'Aseo', emoji: 'gel', food: false, home: true },
  { id: 'otros', name: 'Otros', short: 'Otros', emoji: 'bolsas', food: false },
];
export const CAT = Object.fromEntries(CATEGORIES.map((c) => [c.id, c]));
export const DEFAULT_AISLES = CATEGORIES.map((c) => c.id);
export const catName = (id) => (CAT[id] || CAT.otros).name;

/** Category names used by the original "Compra mensual" app (Dia tickets): a hint, the product name decides first */
export const LEGACY_CAT = {
  'Carnes y embutidos': 'carne', 'Lácteos, quesos y huevos': 'lacteos', 'Postres y dulces': 'otros-alimentos',
  Congelados: 'congelados', 'Platos preparados y conservas': 'conservas', 'Pasta, arroz y salsas': 'pasta-arroz',
  'Frutas, verduras y hortalizas': 'verduras', 'Desayuno y cereales': 'cereales', Bebidas: 'bebidas',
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
I('tomate', 'Tomate', 'tomate', 'verduras', 'despensa', 8, { ref: [2.2, 'kg'], g: 150, season: [6, 7, 8, 9, 10] });
I('calabacin', 'Calabacín', 'calabacin', 'verduras', 'nevera', 8, { ref: [1.8, 'kg'], g: 300, season: [5, 6, 7, 8, 9] });
I('berenjena', 'Berenjena', 'berenjena', 'verduras', 'nevera', 8, { ref: [2.0, 'kg'], g: 300, season: [6, 7, 8, 9, 10] });
I('pimiento', 'Pimiento', 'pimiento', 'verduras', 'nevera', 10, { ref: [2.8, 'kg'], g: 180, season: [6, 7, 8, 9, 10] });
I('cebolla', 'Cebolla', 'cebolla', 'verduras', 'despensa', 30, { ref: [1.3, 'kg'], g: 150 });
I('ajo', 'Ajo', 'ajo', 'verduras', 'despensa', 45, { ref: [7.0, 'kg'], g: 6, per: 'diente' });
I('patata', 'Patata', 'patata', 'verduras', 'despensa', 30, { ref: [1.3, 'kg'], g: 200 });
I('zanahoria', 'Zanahoria', 'zanahoria', 'verduras', 'nevera', 21, { ref: [1.1, 'kg'], g: 100 });
I('champinon', 'Champiñones', 'champinon', 'verduras', 'nevera', 5, { ref: [4.5, 'kg'], g: 20 });
I('puerro', 'Puerro', 'verdura', 'verduras', 'nevera', 14, { ref: [2.5, 'kg'], g: 200, season: [10, 11, 12, 1, 2, 3] });
I('calabaza', 'Calabaza', 'calabaza', 'verduras', 'despensa', 21, { ref: [1.8, 'kg'], g: 800, season: [9, 10, 11, 12, 1, 2] });
I('coliflor', 'Coliflor', 'brocoli', 'verduras', 'nevera', 8, { ref: [2.0, 'ud'], g: 900, season: [10, 11, 12, 1, 2, 3] });
I('brocoli', 'Brócoli', 'brocoli', 'verduras', 'nevera', 7, { ref: [3.0, 'kg'], g: 400, season: [10, 11, 12, 1, 2, 3] });
I('lechuga', 'Lechuga', 'verdura', 'verduras', 'nevera', 6, { ref: [1.0, 'ud'], g: 300 });
I('espinacas', 'Espinacas', 'verdura', 'verduras', 'nevera', 5, { ref: [1.6, 'ud'], g: 300, season: [10, 11, 12, 1, 2, 3, 4] });
I('pepino', 'Pepino', 'calabacin', 'verduras', 'nevera', 10, { ref: [1.5, 'kg'], g: 300, season: [5, 6, 7, 8, 9] });
I('perejil', 'Perejil', 'hierbas', 'verduras', 'nevera', 7, { ref: [1.0, 'ud'], g: 50 });
I('cilantro', 'Cilantro', 'hierbas', 'verduras', 'despensa', 365, { ref: [1.85, 'ud'], g: 15 });
I('limon', 'Limón', 'limon', 'frutas', 'nevera', 21, { ref: [2.0, 'kg'], g: 120, season: [11, 12, 1, 2, 3, 4, 5] });
I('platano', 'Plátano', 'platano', 'frutas', 'despensa', 6, { ref: [1.6, 'kg'], g: 130 });
I('manzana', 'Manzana', 'manzana', 'frutas', 'nevera', 21, { ref: [2.0, 'kg'], g: 180, season: [8, 9, 10, 11, 12, 1] });
I('naranja', 'Naranja o mandarina', 'naranja', 'frutas', 'despensa', 14, { ref: [1.6, 'kg'], g: 150, season: [11, 12, 1, 2, 3, 4] });
I('aguacate', 'Aguacate', 'aguacate', 'frutas', 'despensa', 5, { ref: [5.0, 'kg'], g: 200, season: [11, 12, 1, 2, 3, 4] });
I('fruta', 'Fruta variada', 'manzana', 'frutas', 'despensa', 10, { ref: [2.2, 'kg'], g: 150 });
I('lima', 'Lima', 'limon', 'frutas', 'nevera', 21, { ref: [4.0, 'kg'], g: 70 });
I('platano-macho', 'Plátano macho', 'platano', 'frutas', 'despensa', 10, { ref: [2.5, 'kg'], g: 300 });
I('cebolleta', 'Cebolleta', 'cebolla', 'verduras', 'nevera', 10, { ref: [0.4, 'ud'], g: 60 });
I('col', 'Col o repollo', 'verdura', 'verduras', 'nevera', 21, { ref: [1.2, 'kg'], g: 1000, season: [10, 11, 12, 1, 2, 3] });
I('jengibre', 'Jengibre', 'hierbas', 'verduras', 'nevera', 30, { ref: [5.0, 'kg'], g: 30 });
I('albahaca', 'Albahaca', 'hierbas', 'verduras', 'nevera', 7, { ref: [1.5, 'ud'], g: 30 });
I('hierbabuena', 'Hierbabuena o menta', 'hierbas', 'verduras', 'nevera', 7, { ref: [1.5, 'ud'], g: 30 });
I('boniato', 'Boniato', 'patata', 'verduras', 'despensa', 30, { ref: [1.8, 'kg'], g: 300, season: [10, 11, 12, 1, 2] });
// Huevos y lácteos
I('huevo', 'Huevos', 'huevo', 'huevos', 'nevera', 28, { ref: [0.25, 'ud'], g: 60, egg: true });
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
I('queso-feta', 'Queso feta', 'queso', 'lacteos', 'nevera', 30, { ref: [11, 'kg'], dairy: true });
I('leche-condensada', 'Leche condensada', 'leche', 'lacteos', 'despensa', 365, { ref: [4.5, 'kg'], dairy: true });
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
I('pasta-corta', 'Pasta corta', 'pasta', 'pasta-arroz', 'despensa', 600, { ref: [1.15, 'kg'], gluten: true });
I('espagueti', 'Espaguetis', 'pasta', 'pasta-arroz', 'despensa', 600, { ref: [1.15, 'kg'], gluten: true });
I('arroz', 'Arroz', 'arroz', 'pasta-arroz', 'despensa', 600, { ref: [1.6, 'kg'] });
I('harina', 'Harina', 'harina', 'cereales', 'despensa', 300, { ref: [0.95, 'kg'], staple: true, gluten: true });
I('pan-rallado', 'Pan rallado', 'pan', 'cereales', 'despensa', 200, { ref: [2.0, 'kg'], staple: true, gluten: true });
I('aceite', 'Aceite', 'aceite', 'salsas', 'despensa', 365, { ref: [4.0, 'l'], staple: true });
I('sal', 'Sal', 'sal', 'salsas', 'despensa', 2000, { ref: [0.4, 'kg'], staple: true });
I('pimienta', 'Pimienta', 'sal', 'salsas', 'despensa', 900, { ref: [20, 'kg'], staple: true });
I('azucar', 'Azúcar', 'miel', 'salsas', 'despensa', 2000, { ref: [1.2, 'kg'], staple: true });
I('pimenton', 'Pimentón', 'guindilla', 'salsas', 'despensa', 700, { ref: [17, 'kg'], staple: true });
I('oregano', 'Orégano', 'hierbas', 'salsas', 'despensa', 700, { ref: [30, 'kg'], staple: true });
I('canela', 'Canela', 'hierbas', 'salsas', 'despensa', 700, { ref: [30, 'kg'], staple: true });
I('comino', 'Comino', 'sal', 'salsas', 'despensa', 700, { ref: [19, 'kg'] });
I('curry', 'Curry en polvo', 'curry', 'salsas', 'despensa', 700, { ref: [25, 'kg'] });
I('guindilla', 'Guindilla', 'guindilla', 'salsas', 'despensa', 700, { ref: [1.2, 'ud'] });
I('levadura', 'Levadura química', 'harina', 'cereales', 'despensa', 400, { ref: [0.25, 'ud'], g: 16 });
I('caldo', 'Caldo (pastillas)', 'olla', 'conservas', 'despensa', 365, { ref: [0.13, 'ud'], g: 10 });
I('colorante', 'Colorante alimentario', 'sal', 'salsas', 'despensa', 700, { ref: [11, 'kg'] });
I('vinagre', 'Vinagre', 'tarro', 'salsas', 'despensa', 700, { ref: [0.9, 'l'] });
I('salsa-soja', 'Salsa de soja', 'tarro', 'salsas', 'despensa', 700, { ref: [4.8, 'l'], gluten: true });
I('miel', 'Miel', 'miel', 'otros-alimentos', 'despensa', 900, { ref: [7, 'kg'] });
I('tahini', 'Tahini', 'tarro', 'salsas', 'despensa', 300, { ref: [12, 'kg'] });
I('sesamo', 'Sésamo', 'semilla', 'salsas', 'despensa', 365, { ref: [9, 'kg'] });
I('curcuma', 'Cúrcuma', 'curry', 'salsas', 'despensa', 700, { ref: [25, 'kg'] });
I('laurel', 'Laurel', 'hoja', 'salsas', 'despensa', 700, { ref: [30, 'kg'], g: 0.2 });
I('mayonesa', 'Mayonesa', 'tarro', 'salsas', 'despensa', 90, { ref: [4, 'kg'], egg: true });
I('pasta-curry', 'Curry en pasta', 'curry', 'salsas', 'despensa', 180, { ref: [20, 'kg'] });
I('vino-blanco', 'Vino blanco', 'vino', 'bebidas', 'despensa', 365, { ref: [2.5, 'l'] });
I('leche-coco', 'Leche de coco', 'coco', 'conservas', 'despensa', 500, { ref: [1.6, 'ud'], g: 400 });
I('tomate-frito', 'Tomate frito', 'lata', 'salsas', 'despensa', 365, { ref: [1.65, 'kg'] });
I('tomate-triturado', 'Tomate triturado', 'lata', 'conservas', 'despensa', 500, { ref: [1.3, 'kg'] });
I('maiz', 'Maíz dulce', 'maiz', 'conservas', 'despensa', 700, { ref: [0.42, 'ud'], g: 70 });
I('piquillo', 'Pimientos del piquillo', 'pimiento', 'conservas', 'despensa', 700, { ref: [0.12, 'ud'], g: 25 });
I('lentejas', 'Lentejas cocidas', 'legumbres', 'legumbres', 'despensa', 700, { ref: [2.25, 'kg'] });
I('garbanzos', 'Garbanzos cocidos', 'legumbres', 'legumbres', 'despensa', 700, { ref: [2.25, 'kg'] });
I('alubias', 'Alubias cocidas', 'legumbres', 'legumbres', 'despensa', 700, { ref: [2.25, 'kg'] });
I('alubias-negras', 'Frijoles negros cocidos', 'legumbres', 'legumbres', 'despensa', 700, { ref: [2.6, 'kg'] });
I('alubias-rojas', 'Alubias rojas cocidas', 'legumbres', 'legumbres', 'despensa', 700, { ref: [2.4, 'kg'] });
I('lentejas-rojas', 'Lentejas rojas', 'legumbres', 'legumbres', 'despensa', 365, { ref: [3.5, 'kg'] });
I('aceitunas', 'Aceitunas', 'aceite', 'conservas', 'despensa', 365, { ref: [5, 'kg'] });
I('fabada-lata', 'Fabada en lata', 'lata', 'conservas', 'despensa', 700, { ref: [1.45, 'ud'], g: 435, meat: true });
I('masa-pizza', 'Masa de pizza', 'pizza', 'panaderia', 'nevera', 20, { ref: [1.69, 'ud'], gluten: true });
I('masa-empanada', 'Masa de empanada', 'empanada', 'panaderia', 'nevera', 20, { ref: [1.39, 'ud'], gluten: true });
I('masa-quebrada', 'Masa quebrada', 'empanada', 'panaderia', 'nevera', 20, { ref: [1.5, 'ud'], gluten: true });
I('tortillas', 'Tortillas de trigo', 'taco', 'panaderia', 'despensa', 30, { ref: [0.2, 'ud'], gluten: true });
I('pan', 'Pan o brioche', 'pan', 'panaderia', 'despensa', 7, { ref: [0.12, 'ud'], g: 25, per: 'rebanada', gluten: true });
I('cereales', 'Cereales', 'harina', 'cereales', 'despensa', 120, { ref: [4.8, 'kg'], gluten: true });
I('avena', 'Copos de avena', 'harina', 'cereales', 'despensa', 300, { ref: [2.0, 'kg'] });
I('harina-maiz', 'Harina de maíz precocida', 'harina', 'cereales', 'despensa', 365, { ref: [2.4, 'kg'] });
I('cuscus', 'Cuscús', 'arroz', 'cereales', 'despensa', 365, { ref: [2.2, 'kg'], gluten: true });
I('fideos-arroz', 'Fideos de arroz', 'fideos', 'pasta-arroz', 'despensa', 365, { ref: [5.0, 'kg'] });
I('fideos-orientales', 'Fideos orientales', 'fideos', 'pasta-arroz', 'despensa', 365, { ref: [4.0, 'kg'], gluten: true });
I('pan-pita', 'Pan de pita', 'pan', 'panaderia', 'despensa', 7, { ref: [0.3, 'ud'], g: 60, gluten: true });
I('pasas', 'Pasas', 'uva', 'otros-alimentos', 'despensa', 365, { ref: [6, 'kg'] });
I('cacahuetes', 'Cacahuetes', 'cacahuete', 'otros-alimentos', 'despensa', 180, { ref: [6, 'kg'] });
I('nueces', 'Nueces', 'castana', 'otros-alimentos', 'despensa', 180, { ref: [10, 'kg'] });
I('chocolate', 'Chocolate o cacao', 'chocolate', 'otros-alimentos', 'despensa', 300, { ref: [11, 'kg'] });
I('galletas', 'Galletas', 'galleta', 'panaderia', 'despensa', 120, { ref: [4.0, 'kg'], gluten: true });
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
  [/leche condensada/, 'leche-condensada'],
  [/\bfeta\b/, 'queso-feta'],
  [/frijoles negros|alubias? negras?|caraotas|judias negras/, 'alubias-negras'],
  [/alubias? rojas?|frijoles (rojos|colorados)|habichuelas|judias rojas/, 'alubias-rojas'],
  [/lentejas? (rojas?|coral|peladas)/, 'lentejas-rojas'],
  [/harina (de )?maiz|maiz precocid|masarepa/, 'harina-maiz'],
  [/fideos de arroz|noodles de arroz|tallarines de arroz/, 'fideos-arroz'],
  [/noodles|ramen|yakisoba|udon|fideos (chinos|orientales|de huevo)/, 'fideos-orientales'],
  [/pan (de )?pita|pan arabe|\bpitas?\b/, 'pan-pita'],
  [/platano (macho|verde|para freir)/, 'platano-macho'],
  [/cebolleta|cebolla tierna|cebollino/, 'cebolleta'],
  [/aceitunas?/, 'aceitunas'],
  [/pasta de curry|curry (rojo|verde|amarillo|en pasta)/, 'pasta-curry'],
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
  [/masa quebrada|masa brisa|pasta brisa/, 'masa-quebrada'],
  [/masa.*empanada|hojaldre/, 'masa-empanada'],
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
  [/sesamo/, 'sesamo'],
  [/curcuma/, 'curcuma'],
  [/laurel/, 'laurel'],
  [/mayonesa|alioli/, 'mayonesa'],
  [/cuscus/, 'cuscus'],
  [/\bpasas\b/, 'pasas'],
  [/cacahuete/, 'cacahuetes'],
  [/nueces/, 'nueces'],
  [/\bcol\b|repollo|berza|col china|lombarda/, 'col'],
  [/\blimas?\b/, 'lima'],
  [/jengibre/, 'jengibre'],
  [/albahaca/, 'albahaca'],
  [/hierbabuena|\bmenta\b/, 'hierbabuena'],
  [/boniato|batata/, 'boniato'],
  [/vino blanco/, 'vino-blanco'],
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
  if ((cat === 'otros-alimentos' || cat === 'dulces') && (/natillas|tarta|tarrina|postre|crackers|sandwich|bombon/.test(n) || !/nutella|chocolate|cacao|galleta|miel|pasas|cacahuete|nueces/.test(n))) return null;
  if (cat === 'congelados' && /helado|sandwich de nata|polo|tarrina|churros/.test(n)) return null;
  for (const [re, key] of RULES) if (re.test(n)) return key;
  return null;
}

// Section of a product name typed or read from a ticket (Manzanas → Frutas, Pollo → Carnes, Leche → Lácteos,
// Garbanzos → Legumbres, Detergente → Limpieza, Champú → Aseo personal). Some words decide wherever they are
// (a detergent, a shampoo, anything «congelado»). Otherwise the rule that matches first in the name wins, because
// a product's name starts with what it is: «Cereales rellenos de leche» are cereals, «Pan de hamburguesa» is bread,
// «Masa fina para pizza» is dough. On a tie, the earlier rule wins («Tomate frito» is a sauce, «Patatas fritas» a snack).
const ALWAYS = [
  [/detergente|lejia|friegasuelos|lavavajillas|suavizante|limpiador|limpiacristales|estropajo|bolsas? (de )?basura|bolsas? (de |para )?(congelacion|congelar|hielo|zip|horno|asar)|papel (de )?horno|papel de cocina|papel de aluminio|insecticida|quitagrasas|colgador wc|bayeta|fregona|recipiente|\bfilm\b|aluminio|servilletas|pilas|ambientador|guantes|cepillo wc|desatascador|quitamanchas|lavadora|vajilla/, 'limpieza'],
  [/gel de (ducha|bano)|\bgel\b|champu|acondicionador|jabon|desodorante|pasta de dientes|dentifrico|cepillo de dientes|colutorio|enjuague|crema (corporal|facial|de manos|hidratante)|locion|compresas|tampones|protege ?slips|papel higienico|panales|toallitas|maquinilla|cuchillas|espuma de afeitar|bastoncillos|algodon|colonia|\blaca\b|gomina|hilo dental|crema solar|protector solar/, 'higiene'],
  [/leche de coco/, 'conservas'],
  [/congelad|helado|frosty/, 'congelados'],
];
const CAT_RULES = [
  [/esparragos? (verdes?|trigueros?)/, 'verduras'],
  [/bebida (de )?(avena|soja|almendra|arroz)|agua mineral|\bagua\b|refresco|\bcola\b|coca.cola|fanta|sprite|gaseosa|la casera|cerveza|\bvino\b|zumo|nectar|bebida|tonica|\bcafe\b|\bte\b|infusion|manzanilla|poleo|nestea|aquarius|sidra|\bcava\b|batido|horchata|isotonica/, 'bebidas'],
  [/helado|sandwich de nata|croquetas|patatas (corte|prefritas)|churros|guisantes|mezcla de pimientos|frosty|pizza congelada|nuggets|polos?\b|varitas|san jacobo|gyozas/, 'congelados'],
  [/\bmasa\b|hojaldre|base (de |para )?pizza/, 'panaderia'],
  [/tarta|pizza|mantequilla de cacahuete|crema de cacahuete|plato preparado|sandwich|tortilla de patata|hummus|gazpacho|salmorejo|\bpure\b|empanada|empanadillas|ensaladilla/, 'otros-alimentos'],
  [/huevos?\b/, 'huevos'],
  [/garbanzos|lentejas|alubias|judias (blancas|pintas|rojas|negras)|frijoles|habas secas|soja texturizada/, 'legumbres'],
  [/atun|sardinas|mejillones|berberechos|anchoas|bonito|caballa en|tomate (natural )?(triturado|troceado)|maiz|pimientos? del piquillo|piquillo|caldo|conserva|\blata\b|fabada|aceitunas|pepinillos|alcaparras|esparragos|pimientos asados|melocoton en almibar|pina en almibar|cocido/, 'conservas'],
  [/tomate frito|ketchup|mayonesa|mostaza|salsa|alioli|pesto|aceite|vinagre|^sal\b|\bsal (fina|gorda|marina|yodada)|azucar|edulcorante|pimenton|comino|oregano|especias|pimienta|canela|curry|colorante|nuez moscada|tomillo|romero|laurel|perejil seco|ajo en polvo|cebolla en polvo|caldo en pastillas|avecrem|soja\b|tahin|guindilla|sesamo|curcuma/, 'salsas'],
  [/merluza|bacalao|salmon|dorada|lubina|gambas|langostinos|calamar|pescado|sepia|pulpo|rape|boqueron|emperador|trucha|surimi|palitos de cangrejo|almejas|chirlas|navajas|marisco/, 'pescado'],
  [/pollo|pechuga|cerdo|lomo|ternera|vacuno|carne|chorizo|jamon|salchich|bacon|panceta|compango|morcilla|pavo|cordero|escalop|embutido|fuet|salchichon|hamburguesa|albondigas|costillas|chuleta|solomillo|longaniza|mortadela|chopped/, 'carne'],
  [/arroz con leche|leche|yogur|queso|mozzarella|burrata|parmesano|grana padano|ricotta|mascarpone|philadelphia|mantequilla|margarina|nata|natillas?|flan|kefir|cuajada|requeson|petit|actimel|danone|bifidus/, 'lacteos'],
  [/pan rallado|harina|cereales|muesli|granola|copos|avena|maicena|levadura|quinoa|cuscus|semola|salvado/, 'cereales'],
  [/arroz|pasta|macarr|espagu|fideos|tallarin|lasana|canelones|noodles|tortellini|raviolis|penne|plumas|helices|fusilli|ñoquis|noquis/, 'pasta-arroz'],
  [/\bpan\b|brioche|molde|tostadas|picos|regana|biscotes|bolleria|magdalenas|croissant|bizcocho|galletas?|donut|ensaimada|napolitana|palmera|baguette|chapata|hogaza|tortillas? de trigo|wraps?/, 'panaderia'],
  [/mermelada|confitura|compota|nutella|crema de cacao|cacao soluble|chocolate|bombones|caramelos|gominolas|chicles|snack|palomitas|frutos secos|pipas|cacahuetes|almendras|nueces|pistachos|anacardos|\bmiel\b|\bpasas\b|patatas fritas|chips|nachos|crackers/, 'otros-alimentos'],
  [/platano|banana|manzana|\bpera\b|peras\b|naranja|mandarina|clementina|limon|\blimas?\b|fresa|uva|kiwi|melon|sandia|aguacate|pina\b|mango|melocoton|nectarina|ciruela|cereza|arandanos|frambuesa|frutos rojos|granada|caqui|papaya|higo|albaricoque|fruta/, 'frutas'],
  [/tomate|patata|cebolla|cebolleta|cebollino|albahaca|hierbabuena|\bmenta\b|eneldo|\bajo|pimiento|calabac|berenjena|zanahoria|lechuga|champi|setas?\b|puerro|calabaza|coliflor|brocoli|espinaca|pepino|perejil|cilantro|judias verdes|alcachofa|apio|rabano|remolacha|\bcol\b|repollo|lombarda|acelga|canonigos|rucula|escarola|ensalada|verdura|hortaliza|batata|boniato|jengibre|esparrago verde/, 'verduras'],
  [/postre|tarrina|sopa|crema de verduras|snack/, 'otros-alimentos'],
];
export function guessCategory(name) {
  const n = stripAccents(String(name)).toLowerCase();
  for (const [re, cat] of ALWAYS) if (re.test(n)) return cat;
  let best = 'otros', at = Infinity;
  for (const [re, cat] of CAT_RULES) { const m = re.exec(n); if (m && m.index < at) { at = m.index; best = cat; } }
  return best;
}
// sections of the first versions that were split or renamed, and where an unknown product of each one goes
const OLD_SECTION = { 'fruta-verdura': 'verduras', despensa: 'otros-alimentos', dulces: 'otros-alimentos' };
/** The section a stored product should be in now: by its name, or else what it had (moved if that one is gone) */
export function recategorize(name, cat) {
  const g = guessCategory(name);
  if (g !== 'otros') return g;
  if (CAT[cat]) return cat;
  return OLD_SECTION[cat] || 'otros';
}
/** Aisle order of the shopping list with the old sections replaced by the new ones, in place */
export function migrateAisles(order = []) {
  const SPLIT = { 'fruta-verdura': ['frutas', 'verduras'], despensa: ['pasta-arroz', 'cereales', 'legumbres', 'salsas'], dulces: ['otros-alimentos'], lacteos: ['lacteos', 'huevos'] };
  const out = [];
  for (const id of order) for (const x of SPLIT[id] || [id]) if (CAT[x] && !out.includes(x)) out.push(x);
  for (const c of CATEGORIES) if (!out.includes(c.id)) out.push(c.id);
  return out;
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
