// Documento estructurado de las notas: nunca se guarda ni se pinta HTML recibido.
import type { Block, Inline, NoteDoc } from '../data/types';

const MAX_CHARS = 8000;

/** Misma validación que public.note_doc_valid en el servidor. */
export function noteDocValid(doc: unknown): doc is NoteDoc {
  if (!Array.isArray(doc) || doc.length > 200) return false;
  let total = 0;
  const fragOk = (f: unknown) => {
    if (!f || typeof f !== 'object' || Array.isArray(f)) return false;
    const o = f as Record<string, unknown>;
    if (typeof o.x !== 'string') return false;
    for (const k of Object.keys(o)) if (!['x', 'b', 'i', 'u'].includes(k)) return false;
    for (const k of ['b', 'i', 'u']) if (k in o && typeof o[k] !== 'boolean') return false;
    total += [...o.x].length;
    return true;
  };
  const lineOk = (l: unknown) => Array.isArray(l) && l.length <= 200 && l.every(fragOk);
  for (const b of doc) {
    if (!b || typeof b !== 'object' || Array.isArray(b)) return false;
    const o = b as Record<string, unknown>;
    for (const k of Object.keys(o)) if (!['t', 'c', 'items'].includes(k)) return false;
    if (o.t === 'p' || o.t === 'h') {
      if ('items' in o || !lineOk(o.c)) return false;
    } else if (o.t === 'ul' || o.t === 'ol') {
      if ('c' in o || !Array.isArray(o.items) || o.items.length > 100 || !o.items.every(lineOk)) return false;
    } else return false;
  }
  return total <= MAX_CHARS;
}

export function docText(doc: NoteDoc): string {
  const line = (l: Inline[]) => l.map((f) => f.x).join('');
  return doc
    .map((b) => ('items' in b ? b.items.map(line).join('\n') : line(b.c)))
    .join('\n')
    .trim();
}

export function docTitle(doc: NoteDoc): string {
  const first = docText(doc).split('\n').find((l) => l.trim());
  return (first ?? '').trim();
}

export function docIsEmpty(doc: NoteDoc) {
  return docText(doc).length === 0;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inlineHtml(l: Inline[]) {
  if (!l.length) return '<br>';
  return l
    .map((f) => {
      let s = esc(f.x).replace(/\n/g, '<br>');
      if (f.u) s = `<u>${s}</u>`;
      if (f.i) s = `<i>${s}</i>`;
      if (f.b) s = `<b>${s}</b>`;
      return s;
    })
    .join('');
}

/** HTML generado por nosotros (texto escapado) para iniciar el editor. */
export function docToHtml(doc: NoteDoc): string {
  if (!doc.length) return '<p><br></p>';
  return doc
    .map((b) => {
      if ('items' in b) return `<${b.t}>${b.items.map((it) => `<li>${inlineHtml(it)}</li>`).join('')}</${b.t}>`;
      return b.t === 'h' ? `<h3>${inlineHtml(b.c)}</h3>` : `<p>${inlineHtml(b.c)}</p>`;
    })
    .join('');
}

type Fmt = { b?: boolean; i?: boolean; u?: boolean };

function collectInline(node: Node, fmt: Fmt, out: Inline[]) {
  if (node.nodeType === Node.TEXT_NODE) {
    const x = (node.textContent ?? '').replace(/ /g, ' ').replace(/​/g, '');
    if (!x) return;
    const last = out[out.length - 1];
    const f: Inline = { x };
    if (fmt.b) f.b = true;
    if (fmt.i) f.i = true;
    if (fmt.u) f.u = true;
    if (last && !!last.b === !!f.b && !!last.i === !!f.i && !!last.u === !!f.u) last.x += x;
    else out.push(f);
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  if (tag === 'br') {
    out.push({ x: '\n' });
    return;
  }
  const style = el.style;
  const next: Fmt = {
    b: fmt.b || tag === 'b' || tag === 'strong' || Number(style?.fontWeight) >= 600 || style?.fontWeight === 'bold',
    i: fmt.i || tag === 'i' || tag === 'em' || style?.fontStyle === 'italic',
    u: fmt.u || tag === 'u' || (style?.textDecoration ?? '').includes('underline') || (style?.textDecorationLine ?? '').includes('underline'),
  };
  el.childNodes.forEach((c) => collectInline(c, next, out));
}

function normalizeLine(l: Inline[]): Inline[] {
  // Fusiona saltos y recorta el salto final que añaden los navegadores.
  const merged: Inline[] = [];
  for (const f of l) {
    const last = merged[merged.length - 1];
    if (last && !!last.b === !!f.b && !!last.i === !!f.i && !!last.u === !!f.u) last.x += f.x;
    else merged.push({ ...f });
  }
  if (merged.length) {
    const last = merged[merged.length - 1];
    last.x = last.x.replace(/\n+$/, '');
    if (!last.x) merged.pop();
  }
  return merged;
}

const BLOCK_TAGS = new Set(['p', 'div', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'li', 'blockquote', 'pre', 'section']);

/** Convierte el contenido del editor en documento estructurado. */
export function htmlToDoc(root: HTMLElement): NoteDoc {
  const doc: Block[] = [];
  let pending: Inline[] = [];
  const flush = () => {
    const c = normalizeLine(pending);
    pending = [];
    if (c.length) doc.push({ t: 'p', c });
  };
  root.childNodes.forEach((node) => {
    if (node.nodeType === Node.ELEMENT_NODE && BLOCK_TAGS.has((node as HTMLElement).tagName.toLowerCase())) {
      flush();
      const el = node as HTMLElement;
      const tag = el.tagName.toLowerCase();
      if (tag === 'ul' || tag === 'ol') {
        const items: Inline[][] = [];
        el.querySelectorAll(':scope > li').forEach((li) => {
          const line: Inline[] = [];
          collectInline(li, {}, line);
          const n = normalizeLine(line);
          if (n.length) items.push(n);
        });
        if (items.length) doc.push({ t: tag, items });
      } else {
        const line: Inline[] = [];
        collectInline(el, {}, line);
        const n = normalizeLine(line);
        if (n.length) doc.push({ t: /^h[1-6]$/.test(tag) ? 'h' : 'p', c: n });
      }
    } else {
      collectInline(node, {}, pending);
    }
  });
  flush();
  return doc;
}
