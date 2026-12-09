// Rinde — the answers offered in the welcome interview (also editable later in Ajustes).
export const GENDERS = [['m', 'Chico'], ['f', 'Chica'], ['x', 'Prefiero no especificarlo']];
export const BUDGET_QUICK = [100, 200, 250, 300];
export const STORE_OPTIONS = [
  ['Mercadona', 'Mercadona'], ['Carrefour', 'Carrefour'], ['Lidl', 'Lidl'], ['Dia', 'DIA'], ['Aldi', 'Aldi'], ['Alcampo', 'Alcampo'],
  ['Eroski', 'Eroski'], ['El Corte Inglés', 'El Corte Inglés'], ['Gadis', 'Gadis'], ['Lupa', 'Lupa'], ['Mercados de barrio', 'Mercados de barrio'],
];
export const DIET_OPTIONS = [
  ['vegetariano', 'Vegetariano'], ['vegano', 'Vegano'], ['singluten', 'Sin gluten'], ['sinlactosa', 'Sin lactosa'],
  ['proteina', 'Alto en proteínas'], ['bajoazucar', 'Bajo en azúcar'], ['otras', 'Otras'],
];
export const AVOID_OPTIONS = [
  ['champinon', 'Champiñones'], ['cebolla', 'Cebolla'], ['pescado', 'Pescado'], ['marisco', 'Marisco'], ['picante', 'Picante'], ['legumbres', 'Legumbres'],
  ['cilantro', 'Cilantro'], ['berenjena', 'Berenjena'], ['pimiento', 'Pimiento'], ['huevo', 'Huevo'], ['queso', 'Queso'], ['cerdo', 'Cerdo'],
];
export const TIME_OPTIONS = [
  ['rapido', '≈ 20 minutos', 'Platos rápidos para el día a día', 'cronometro'],
  ['normal', 'Hasta 45 minutos', 'Tiempo para algo más elaborado', 'temporizador'],
  ['disfruto', 'Más de 45 minutos', 'Me gusta cocinar sin prisa', 'olla'],
];
export const GOAL_OPTIONS = [['ahorrar', 'Gastar menos', 'hucha'], ['aprovechar', 'No tirar comida', 'reciclar'], ['organizar', 'Organizarme', 'calendario'], ['descubrir', 'Descubrir recetas', 'libro'], ['sano', 'Comer más sano', 'brocoli']];
export const labelOf = (list, v) => { const x = list.find((o) => o[0] === v); return x ? x[1] : v; };
/** The single "diet" kept for older parts of the app: the most restrictive of the chosen ones */
export function legacyDiet(diets = []) {
  if (diets.includes('vegano')) return 'vegana';
  if (diets.includes('vegetariano')) return 'vegetariana';
  if (diets.includes('singluten')) return 'singluten';
  if (diets.includes('sinlactosa')) return 'sinlactosa';
  return 'omnivora';
}
