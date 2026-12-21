// Test data: the 15-line basket of the Tracce validation (Sandbox plan, postal code 39003, prices with 7 days of
// delay, consulted on 20-12-2026), transcribed by hand to the engine's offer format. Only what the tests need:
// format, price, price per kilo/litre, tags. A line without an offer at a store means Tracce returned no price there.
const o = (store, id, name, size, unit, price, perUnit, extra = {}) => ({ key: `${store}:${id}`, store, name, size: { qty: size, unit }, priceCents: price, perUnitCents: perUnit, kind: 'pack', ...extra });
const M = 'mercadona', D = 'dia', A = 'alcampo';
const line = (id, name, qty, unit, offers, extra = {}) => ({ id, name, qty, unit, offers: Object.fromEntries([M, D, A].map((s) => [s, offers.filter((x) => x.store === s)])), equivalents: offers.map((x) => x.key), ...extra });

export const BASKET = [
  line('leche', 'Leche entera 2 L', 2000, 'ml', [o(M, '10380', 'Leche entera 1 L', 1000, 'ml', 96, 96), o(D, 'dia-304738', 'Leche entera botella 1,5 L', 1500, 'ml', 156, 104), o(A, 'alcampo-191057', 'Leche entera 1 l', 1000, 'ml', 96, 96)]),
  line('arroz', 'Arroz largo 1 kg', 1000, 'g', [o(M, '5063', 'Arroz largo 1 kg', 1000, 'g', 120, 120), o(D, 'dia-5873', 'Arroz largo 1 Kg', 1000, 'g', 120, 120), o(A, 'alcampo-21308', 'Arroz largo 1 kg', 1000, 'g', 120, 120)]),
  line('aove', 'Aceite de oliva virgen extra 1 L', 1000, 'ml', [o(M, '4740', 'AOVE 1 L', 1000, 'ml', 400, 400), o(D, 'dia-112529', 'AOVE 1 L', 1000, 'ml', 400, 400), o(A, 'alcampo-29834', 'AOVE 1 l', 1000, 'ml', 400, 400)]),
  line('macarrones', 'Macarrones 500 g', 500, 'g', [o(M, '6326', 'Macarrón 500 g', 500, 'g', 85, 170), o(D, 'dia-518', 'Macarrones 500 g', 500, 'g', 85, 170), o(A, 'alcampo-16539', 'Pasta macarrón 500 g', 500, 'g', 85, 170)]),
  line('yogur', 'Yogur natural 4 ud', 4, 'ud', [o(M, '22313', 'Yogur natural 6 x 125 g', 6, 'ud', 100, null), o(D, 'dia-310847', 'Yogur natural 6 x 125 g', 6, 'ud', 100, null), o(A, 'alcampo-51414', 'Yogur natural 4 x 125 g', 4, 'ud', 81, null)]),
  // tuna is compared by drained weight: 3 cans of 56 g
  line('atun', 'Atún al natural 3 latas (168 g escurrido)', 168, 'g', [o(M, '18018', 'Atún claro al natural pack', 480, 'g', 420, 875, { drained: { qty: 360, unit: 'g' } }), o(D, 'dia-304093', 'Atún al natural 3 x 56 g', 168, 'g', 196, 1167, { drained: { qty: 168, unit: 'g' } }), o(A, 'alcampo-27052', 'Atún claro al natural 3 latas de 56 g', 168, 'g', 246, 1464, { drained: { qty: 168, unit: 'g' } })], { useDrained: true }),
  line('pan', 'Pan de molde 500 g', 500, 'g', [o(M, '13810', 'Pan de molde blanco 460 g', 460, 'g', 80, 174), o(D, 'dia-77955', 'Pan de molde familiar 820 g', 820, 'g', 115, 140), o(A, 'alcampo-19059', 'Pan de molde clásico 600 g', 600, 'g', 104, 173)]),
  // Mercadona sells broccoli by the piece: priced per kilo, with a piece price that does not match 500 g
  line('brocoli', 'Brócoli 500 g', 500, 'g', [o(M, '69580', 'Brócoli', 500, 'g', 113, 270, { kind: 'bulk' }), o(D, 'dia-20002', 'Brócoli 500 g', 500, 'g', 149, 298), o(A, 'alcampo-55438', 'Brócoli filmado 500 g', 500, 'g', 135, 270)]),
  // the seven that cannot be compared in all three
  line('pollo', 'Pechuga de pollo 500 g', 500, 'g', [o(D, 'dia-17936', 'Pechugas enteras 750 g aprox.', 750, 'g', 524, 699, { approx: true }), o(A, 'alcampo-23852', 'Pechugas de pollo enteras', 675, 'g', 626, 695)]),
  line('huevos', 'Huevos M 12 ud', 12, 'ud', [o(M, '31505', 'Huevos medianos M 12', 12, 'ud', 285, null)]),
  line('avena', 'Copos de avena 500 g', 500, 'g', [o(M, '86368', 'Copos de avena sin gluten 500 g', 500, 'g', 200, 400, { tags: ['sin-gluten'] }), o(D, 'dia-105429', 'Copos de avena 500 g', 500, 'g', 82, 164), o(A, 'alcampo-15697', 'Copos de avena integrales 500 g', 500, 'g', 85, 170, { tags: ['integral'] })]),
  line('platano', 'Plátano de Canarias 1 kg', 1000, 'g', [o(M, '3819', 'Plátano de Canarias (pieza)', 150, 'g', 45, 295, { kind: 'bulk' }), o(D, 'dia-11468', 'Plátano de Canarias bolsa 1 kg aprox.', 1000, 'g', 295, 295, { approx: true })]),
  line('patatas', 'Patatas 2 kg', 2000, 'g', [o(D, 'dia-296355', 'Patatas para cocer 2 kg', 1995, 'g', 369, 185)]),
  line('tomate', 'Tomate 1 kg', 1000, 'g', [o(M, '69971', 'Tomates 2 kg', 2000, 'g', 420, 210), o(D, 'dia-110', 'Tomate ensalada granel', 1000, 'g', 185, 185, { kind: 'bulk' })]),
  line('lentejas', 'Lentejas 1 kg', 1000, 'g', [o(M, '5325', 'Lenteja 1 kg', 1000, 'g', 210, 210), o(D, 'dia-157', 'Lentejas castellanas 1 kg', 1000, 'g', 210, 210)]),
];
export const STORES = [M, D, A];
