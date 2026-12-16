// Genera los datos geográficos propios de lovi a partir de Natural Earth (dominio público).
// Uso:  node scripts/build-geo.mjs [carpeta-con-geojson]
// Si no se indica carpeta, descarga los ficheros de github.com/nvkelso/natural-earth-vector.
// Salida: src/geo/world.json (países proyectados) y src/geo/cities.json (ciudades para buscar lugares).
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const srcDir = process.argv[2];
const BASE = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';

async function load(name) {
  if (srcDir && existsSync(path.join(srcDir, name))) return JSON.parse(await readFile(path.join(srcDir, name), 'utf8'));
  const res = await fetch(BASE + name);
  if (!res.ok) throw new Error(`No se pudo descargar ${name}: ${res.status}`);
  return res.json();
}

// Proyección de Mercator recortada (sin la Antártida), 1000 unidades de ancho.
const W = 1000;
const LAT_N = 78;
const LAT_S = -56;
const merc = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const Y0 = merc(LAT_N);
const H = Math.round(((Y0 - merc(LAT_S)) / (2 * Math.PI)) * W);
const px = (lon) => ((lon + 180) / 360) * W;
const py = (lat) => ((Y0 - merc(Math.max(LAT_S - 10, Math.min(LAT_N + 6, lat)))) / (2 * Math.PI)) * W;
const r1 = (n) => Math.round(n * 10) / 10;

function ringPath(ring) {
  let d = '';
  let last = '';
  let count = 0;
  for (const [lon, lat] of ring) {
    const p = `${r1(px(lon))},${r1(py(lat))}`;
    if (p === last) continue;
    d += (count === 0 ? 'M' : 'L') + p;
    last = p;
    count++;
  }
  return count >= 3 ? d + 'Z' : '';
}

const SPANISH_CITY = {
  Seville: 'Sevilla', 'La Coruña': 'A Coruña', Castello: 'Castellón de la Plana', London: 'Londres', 'New York': 'Nueva York',
  Rome: 'Roma', Lisbon: 'Lisboa', Paris: 'París', Berlin: 'Berlín', Munich: 'Múnich', Milan: 'Milán', Florence: 'Florencia',
  Venice: 'Venecia', Naples: 'Nápoles', Turin: 'Turín', Geneva: 'Ginebra', Zurich: 'Zúrich', Brussels: 'Bruselas',
  Copenhagen: 'Copenhague', Stockholm: 'Estocolmo', Moscow: 'Moscú', Athens: 'Atenas', Istanbul: 'Estambul', Cairo: 'El Cairo',
  Marrakesh: 'Marrakech', Tokyo: 'Tokio', Beijing: 'Pekín', 'Mexico City': 'Ciudad de México', Havana: 'La Habana', Bogota: 'Bogotá',
  'Sao Paulo': 'São Paulo', Prague: 'Praga', Vienna: 'Viena', Warsaw: 'Varsovia', Dublin: 'Dublín', Edinburgh: 'Edimburgo',
  Cologne: 'Colonia', Hamburg: 'Hamburgo', Frankfurt: 'Fráncfort', Bordeaux: 'Burdeos', Marseille: 'Marsella', Nice: 'Niza',
  Strasbourg: 'Estrasburgo', Porto: 'Oporto', Krakow: 'Cracovia', Bucharest: 'Bucarest', Sofia: 'Sofía', Belgrade: 'Belgrado',
  Reykjavik: 'Reikiavik', Jerusalem: 'Jerusalén', Tunis: 'Túnez', Algiers: 'Argel', 'Cape Town': 'Ciudad del Cabo',
  'New Delhi': 'Nueva Delhi', Singapore: 'Singapur', Seoul: 'Seúl', Philadelphia: 'Filadelfia', 'New Orleans': 'Nueva Orleans',
  Antwerp: 'Amberes', 'The Hague': 'La Haya', Luxembourg: 'Luxemburgo', Bern: 'Berna', Basel: 'Basilea', Genoa: 'Génova',
  Bologna: 'Bolonia', Tangier: 'Tánger', 'Rio de Janeiro': 'Río de Janeiro', Asuncion: 'Asunción', Bayonne: 'Bayona',
  Perpignan: 'Perpiñán', 'St. Petersburg': 'San Petersburgo',
};

// Capitales de provincia y ciudades españolas que no figuran en Natural Earth (coordenadas aproximadas del centro urbano).
const EXTRA_ES = [
  ['Girona', 41.98, 2.82], ['Lleida', 41.62, 0.62], ['Huesca', 42.14, -0.41], ['Teruel', 40.34, -1.11], ['Soria', 41.76, -2.47],
  ['Segovia', 40.95, -4.12], ['Ávila', 40.66, -4.70], ['Zamora', 41.50, -5.75], ['Palencia', 42.01, -4.53], ['Cuenca', 40.07, -2.13],
  ['Ciudad Real', 38.99, -3.93], ['Cáceres', 39.47, -6.37], ['Lugo', 43.01, -7.56], ['Pontevedra', 42.43, -8.64], ['Ibiza', 38.91, 1.43],
  ['Mahón', 39.89, 4.26], ['Elche', 38.27, -0.70], ['Jerez de la Frontera', 36.69, -6.13], ['Sabadell', 41.55, 2.11],
  ['Terrassa', 41.56, 2.01], ['Alcalá de Henares', 40.48, -3.36], ['Getafe', 40.31, -3.73], ['Móstoles', 40.32, -3.86],
  ['Badalona', 41.45, 2.25], ['Benidorm', 38.54, -0.13], ['Torrevieja', 37.98, -0.68], ['Gandia', 38.97, -0.18], ['Reus', 41.16, 1.11],
  ['Ponferrada', 42.55, -6.60], ['Ferrol', 43.48, -8.24], ['Avilés', 43.56, -5.92], ['Irún', 43.34, -1.79], ['Talavera de la Reina', 39.96, -4.83],
  ['Plasencia', 40.03, -6.09], ['Ronda', 36.74, -5.17], ['Antequera', 37.02, -4.56], ['Manresa', 41.73, 1.83], ['Figueres', 42.27, 2.96],
];

function cleanName(s) {
  return String(s).replace(/[‎‏‪-‮]/g, '').trim();
}

const countries = await load('ne_110m_admin_0_countries.geojson');
const places = await load('ne_10m_populated_places_simple.geojson');

const outCountries = [];
for (const f of countries.features) {
  const p = f.properties;
  if (p.ISO_A3 === 'ATA' || p.ADM0_A3 === 'ATA') continue;
  let code = p.ISO_A2 !== '-99' ? p.ISO_A2 : p.ISO_A2_EH;
  if (!/^[A-Z]{2}$/.test(code ?? '')) code = null;
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const d = polys.map((poly) => poly.map(ringPath).join('')).join('');
  if (!d) continue;
  outCountries.push({ c: code, n: cleanName(p.NAME_ES || p.NAME), d });
}
outCountries.sort((a, b) => (a.n < b.n ? -1 : 1));

const names = Object.fromEntries(outCountries.filter((c) => c.c).map((c) => [c.c, c.n]));
const seen = new Set();
const cities = [];
for (const f of places.features) {
  const p = f.properties;
  const cc = p.iso_a2;
  if (!/^[A-Z]{2}$/.test(cc ?? '')) continue;
  if (!(p.pop_max >= 200000 || cc === 'ES' || p.adm0cap === 1)) continue;
  const base = cleanName(p.name);
  const name = SPANISH_CITY[base] ?? base;
  const key = name + '|' + cc;
  if (seen.has(key)) continue;
  seen.add(key);
  cities.push([name, cc, Math.round(p.latitude * 1000) / 1000, Math.round(p.longitude * 1000) / 1000, p.pop_max]);
}
for (const [n, lat, lon] of EXTRA_ES) {
  const key = n + '|ES';
  if (!seen.has(key)) {
    seen.add(key);
    cities.push([n, 'ES', lat, lon, 50000]);
  }
}
cities.sort((a, b) => b[4] - a[4]);

await mkdir(path.join(root, 'src/geo'), { recursive: true });
const world = { source: 'Natural Earth 1:110m (dominio público)', w: W, h: H, latN: LAT_N, latS: LAT_S, countries: outCountries };
await writeFile(path.join(root, 'src/geo/world.json'), JSON.stringify(world));
await writeFile(path.join(root, 'src/geo/countries.json'), JSON.stringify(names));
await writeFile(
  path.join(root, 'src/geo/cities.json'),
  JSON.stringify({ source: 'Natural Earth 1:10m populated places (dominio público) + ciudades españolas añadidas', cities: cities.map((c) => c.slice(0, 4)) }),
);
console.log(`Países: ${outCountries.length} · Ciudades: ${cities.length} · Mapa ${W}×${H}`);
