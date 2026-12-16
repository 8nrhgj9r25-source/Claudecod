// Ciudades (Natural Earth, dominio público) para elegir lugares a mano, sin geolocalización.
import { norm } from '../catalog/catalog';
import data from './cities.json';

export type City = { name: string; cc: string; lat: number; lon: number; key: string };

const CITIES: City[] = (data as unknown as { cities: [string, string, number, number][] }).cities.map(([name, cc, lat, lon]) => ({ name, cc, lat, lon, key: norm(name) }));

export function searchCities(q: string, limit = 8): City[] {
  const n = norm(q);
  if (n.length < 2) return [];
  const starts = CITIES.filter((c) => c.key.startsWith(n));
  const contains = CITIES.filter((c) => !c.key.startsWith(n) && c.key.includes(n));
  return [...starts, ...contains].slice(0, limit);
}
