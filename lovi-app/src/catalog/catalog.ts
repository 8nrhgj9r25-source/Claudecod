// Catálogo propio de preguntas y juegos (el mismo que siembra la migración 0400).
import type { Format, Prompt } from '../data/types';
import catalogo from './catalogo.json';

type Raw = { id: string; format: Format; topic: string; text: string; option_a?: string; option_b?: string };

export const TOPICS = catalogo.topics as { id: string; name: string; sensitive: boolean }[];

export const PROMPTS: Prompt[] = (catalogo.prompts as Raw[]).map((p) => ({
  id: p.id,
  format: p.format,
  topic: p.topic,
  text: p.text,
  optionA: p.option_a ?? null,
  optionB: p.option_b ?? null,
}));

export const topicName = (id: string) => TOPICS.find((t) => t.id === id)?.name ?? id;

/** Búsqueda sin tildes ni mayúsculas. */
export function norm(s: string) {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();
}
