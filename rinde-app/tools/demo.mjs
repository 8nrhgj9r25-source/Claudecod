// Rinde — demo data for the App Store screenshots. Invented and generic on purpose: no real person,
// no real purchases, no supermarket brands. Lines are [product, quantity, unit price €, discount €].
export const DEMO_TODAY = '2026-11-24';
export const DEMO_NAME = 'Lucía';

const SUPER = 'Súper del barrio';
const MERCADO = 'Mercado';

export const DEMO_TICKETS = [
  { store: SUPER, date: '2026-09-05', time: '11:20', lines: [
    ['Leche semidesnatada 1 L', 6, 0.92], ['Huevos camperos L (12)', 1, 2.45], ['Aceite de oliva virgen extra 1 L', 1, 8.95],
    ['Pan de molde integral', 1, 1.35], ['Yogur natural (8)', 1, 1.6], ['Pechuga de pollo 500 g', 1, 4.25], ['Arroz redondo 1 kg', 1, 1.29],
    ['Espaguetis 500 g', 2, 0.85], ['Garbanzos cocidos 400 g', 2, 0.79], ['Atún en aceite de oliva (3)', 1, 3.49],
    ['Café molido natural 250 g', 1, 2.95], ['Tomate triturado 800 g', 2, 0.95], ['Detergente líquido 40 lavados', 1, 5.75],
    ['Papel higiénico (12)', 1, 4.2], ['Galletas María 800 g', 1, 1.49], ['Queso curado 250 g', 1, 3.95],
  ] },
  { store: MERCADO, date: '2026-09-19', time: '10:05', lines: [
    ['Manzana golden 1 kg', 1, 1.89], ['Plátano de Canarias 1 kg', 1, 2.19], ['Tomate rama 1 kg', 1, 2.29], ['Cebolla 1 kg', 1, 1.25],
    ['Patata 3 kg', 1, 3.29], ['Calabacín', 2, 0.89], ['Pimiento rojo', 2, 0.95], ['Merluza en filetes 400 g', 1, 5.2],
    ['Queso fresco batido 500 g', 1, 1.75], ['Zanahoria 1 kg', 1, 0.95], ['Lechuga romana', 1, 0.99],
  ] },
  { store: SUPER, date: '2026-10-03', time: '12:10', lines: [
    ['Leche semidesnatada 1 L', 6, 0.94], ['Huevos camperos L (12)', 1, 2.55], ['Aceite de oliva virgen extra 1 L', 1, 9.25],
    ['Pan de molde integral', 1, 1.35], ['Yogur natural (8)', 1, 1.6], ['Lentejas pardinas 1 kg', 1, 1.85], ['Tomate triturado 800 g', 2, 0.95],
    ['Pechuga de pollo 500 g', 1, 4.35], ['Espaguetis 500 g', 2, 0.85], ['Café molido natural 250 g', 1, 3.05],
    ['Atún en aceite de oliva (3)', 1, 3.59], ['Gel de ducha 750 ml', 1, 1.95], ['Chocolate negro 70 % 100 g', 2, 1.35],
    ['Zumo de naranja 1 L', 2, 1.45], ['Arroz redondo 1 kg', 1, 1.35],
  ] },
  { store: MERCADO, date: '2026-10-17', time: '10:40', lines: [
    ['Plátano de Canarias 1 kg', 1, 2.29], ['Tomate rama 1 kg', 1, 2.39], ['Zanahoria 1 kg', 1, 0.99], ['Cebolla 1 kg', 1, 1.25],
    ['Calabacín', 2, 0.95], ['Salmón fresco 400 g', 1, 7.9], ['Manzana golden 1 kg', 1, 1.95], ['Pimiento rojo', 2, 0.99],
    ['Brócoli', 1, 1.49], ['Queso fresco batido 500 g', 1, 1.79],
  ] },
  { store: SUPER, date: '2026-10-29', time: '19:15', lines: [
    ['Leche semidesnatada 1 L', 6, 0.94], ['Garbanzos cocidos 400 g', 2, 0.79], ['Galletas María 800 g', 1, 1.49],
    ['Detergente líquido 40 lavados', 1, 5.75], ['Pan de molde integral', 1, 1.39], ['Yogur natural (8)', 1, 1.65],
  ] },
  { store: SUPER, date: '2026-11-02', time: '11:45', lines: [
    ['Leche semidesnatada 1 L', 6, 0.95], ['Huevos camperos L (12)', 1, 2.65], ['Aceite de oliva virgen extra 1 L', 1, 9.45],
    ['Pan de molde integral', 1, 1.39], ['Yogur natural (8)', 1, 1.65], ['Pechuga de pollo 500 g', 1, 4.19], ['Espaguetis 500 g', 2, 0.89],
    ['Tomate triturado 800 g', 2, 0.95], ['Café molido natural 250 g', 1, 3.15], ['Detergente líquido 40 lavados', 1, 5.75, 1],
    ['Arroz redondo 1 kg', 1, 1.35], ['Atún en aceite de oliva (3)', 1, 3.59], ['Papel higiénico (12)', 1, 4.25],
    ['Queso curado 250 g', 1, 4.15], ['Zumo de naranja 1 L', 2, 1.39],
  ] },
  { store: MERCADO, date: '2026-11-13', time: '10:30', lines: [
    ['Manzana golden 1 kg', 1, 1.79], ['Plátano de Canarias 1 kg', 1, 2.35], ['Patata 3 kg', 1, 3.39], ['Pimiento rojo', 2, 0.99],
    ['Calabacín', 2, 0.99], ['Brócoli', 1, 1.49], ['Merluza en filetes 400 g', 1, 5.4], ['Queso fresco batido 500 g', 1, 1.79],
    ['Tomate rama 1 kg', 1, 2.45], ['Cebolla 1 kg', 1, 1.29], ['Lechuga romana', 1, 0.99], ['Limones 1 kg', 1, 1.69],
  ] },
  { store: SUPER, date: '2026-11-20', time: '18:50', lines: [
    ['Lentejas pardinas 1 kg', 1, 1.89], ['Garbanzos cocidos 400 g', 2, 0.82], ['Galletas María 800 g', 1, 1.35],
    ['Leche semidesnatada 1 L', 6, 0.95], ['Yogur natural (8)', 1, 1.65], ['Pan de molde integral', 1, 1.39],
    ['Chocolate negro 70 % 100 g', 2, 1.39], ['Papel de cocina (2)', 1, 1.95], ['Gel de ducha 750 ml', 1, 1.99],
  ] },
];

/** a few things written by hand on the list, besides what the week's menu needs */
export const DEMO_LIST = ['Pan de pueblo', 'Fresas', 'Papel de cocina'];
