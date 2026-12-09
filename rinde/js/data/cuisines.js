// Rinde — the cuisines a person can choose in the welcome interview. Each one has real recipes in the
// catalog (at least three), so choosing it really changes what Rinde proposes.
// Flags: flag-icons by Panayiotis Lipiridis (MIT), rasterised to img/flags/<code>.webp.
import { stripAccents } from '../core/util.js';

export const CUISINES = [
  { code: 'es', name: 'España', adj: 'española', also: 'spain casera gallega asturiana andaluza' },
  { code: 'cu', name: 'Cuba', adj: 'cubana', also: 'caribe habana' },
  { code: 'co', name: 'Colombia', adj: 'colombiana', also: 'bogota paisa' },
  { code: 'it', name: 'Italia', adj: 'italiana', also: 'italy pasta pizza' },
  { code: 'mx', name: 'México', adj: 'mexicana', also: 'mexico tacos' },
  { code: 'pe', name: 'Perú', adj: 'peruana', also: 'peru lima' },
  { code: 'ar', name: 'Argentina', adj: 'argentina', also: 'buenos aires' },
  { code: 've', name: 'Venezuela', adj: 'venezolana', also: 'caracas arepas' },
  { code: 'cn', name: 'China', adj: 'china', also: 'asia asiatica' },
  { code: 'jp', name: 'Japón', adj: 'japonesa', also: 'japon japan asia' },
  { code: 'fr', name: 'Francia', adj: 'francesa', also: 'france' },
  { code: 'pt', name: 'Portugal', adj: 'portuguesa', also: 'lisboa' },
  { code: 'gr', name: 'Grecia', adj: 'griega', also: 'greece mediterranea' },
  { code: 'ma', name: 'Marruecos', adj: 'marroquí', also: 'marruecos magreb arabe' },
  { code: 'in', name: 'India', adj: 'india', also: 'curry asia' },
  { code: 'th', name: 'Tailandia', adj: 'tailandesa', also: 'thai asia' },
  { code: 'kr', name: 'Corea del Sur', adj: 'coreana', also: 'corea korea asia' },
  { code: 'us', name: 'Estados Unidos', adj: 'estadounidense', also: 'eeuu usa america' },
  { code: 'br', name: 'Brasil', adj: 'brasileña', also: 'brazil' },
  { code: 'cl', name: 'Chile', adj: 'chilena', also: 'santiago' },
  { code: 'ec', name: 'Ecuador', adj: 'ecuatoriana', also: 'quito guayaquil' },
  { code: 'do', name: 'República Dominicana', adj: 'dominicana', also: 'republica dominicana caribe' },
  { code: 'tr', name: 'Turquía', adj: 'turca', also: 'turquia turkey' },
  { code: 'lb', name: 'Líbano', adj: 'libanesa', also: 'libano oriente medio arabe' },
];
export const CUISINE = Object.fromEntries(CUISINES.map((c) => [c.code, c]));
export const flagSrc = (code) => `img/flags/${code}.webp`;
export const cuisineName = (code) => (CUISINE[code] ? CUISINE[code].name : code);

const N = (s) => stripAccents(String(s || '')).toLowerCase().trim();
export function searchCuisines(q) {
  const n = N(q);
  if (!n) return CUISINES;
  return CUISINES.filter((c) => N(c.name).includes(n) || N(c.adj).includes(n) || N(c.also).includes(n) || c.code === n);
}

// the first recipes of the catalog were labelled by style; this says which country each style belongs to
const STYLE_COUNTRY = { casera: 'es', española: 'es', gallega: 'es', asturiana: 'es', italiana: 'it', mexicana: 'mx', india: 'in', asiatica: 'cn' };
const ID_COUNTRY = { 'macarrones-queso': 'us', 'hamburguesas-caseras': 'us', 'sandwich-queso': 'us', 'tortitas-platano': 'us', hummus: 'lb', shakshuka: 'ma' };
/** Country code of a recipe (or null when it belongs to no country in particular) */
export const countryOf = (r) => (r && (r.country || ID_COUNTRY[r.id] || STYLE_COUNTRY[r.cuisine])) || null;
