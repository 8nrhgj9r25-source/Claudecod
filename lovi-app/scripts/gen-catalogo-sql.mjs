// Genera la migración del catálogo inicial a partir de src/catalog/catalogo.json.
// Uso: node scripts/gen-catalogo-sql.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const cat = JSON.parse(fs.readFileSync(path.join(root, 'src/catalog/catalogo.json'), 'utf8'));
const q = (v) => (v === undefined || v === null ? 'null' : `'${String(v).replace(/'/g, "''")}'`);

const topics = cat.topics
  .map((t, i) => `  (${q(t.id)}, ${q(t.name)}, ${t.sensitive ? 'true' : 'false'}, ${i})`)
  .join(',\n');
const prompts = cat.prompts
  .map((p, i) => `  (${q(p.id)}, ${q(p.format)}, ${q(p.topic)}, ${q(p.text)}, ${q(p.option_a)}, ${q(p.option_b)}, ${i})`)
  .join(',\n');

const sql = `-- lovi · catálogo inicial ampliable (generado por scripts/gen-catalogo-sql.mjs; no editar a mano)
-- Para ampliarlo, edita src/catalog/catalogo.json y vuelve a generar una migración nueva.

insert into public.topics (id, name, sensitive, sort) values
${topics}
on conflict (id) do update set name = excluded.name, sensitive = excluded.sensitive, sort = excluded.sort;

insert into public.prompts (id, format, topic, text, option_a, option_b, sort) values
${prompts}
on conflict (id) do update set format = excluded.format, topic = excluded.topic, text = excluded.text,
  option_a = excluded.option_a, option_b = excluded.option_b, sort = excluded.sort, active = true;
`;
const out = path.join(root, 'supabase/migrations/20261216000400_lovi_catalogo.sql');
fs.writeFileSync(out, sql);
console.log(`Catálogo: ${cat.topics.length} temas, ${cat.prompts.length} propuestas → ${path.relative(root, out)}`);
