import { describe, expect, it } from 'vitest';
import { addDays, dayKey, dayLabel, daysBetween, zonedToIso } from '../../src/lib/time';
import { docText, docToHtml, htmlToDoc, noteDocValid } from '../../src/lib/notes';
import type { NoteDoc } from '../../src/data/types';

describe('Fechas: UTC en la base de datos, día según la zona de la pareja', () => {
  it('el mismo instante cae en días distintos según la zona', () => {
    const t = '2026-12-16T23:30:00Z';
    expect(dayKey(t, 'Europe/Madrid')).toBe('2026-12-17');
    expect(dayKey(t, 'America/Mexico_City')).toBe('2026-12-16');
  });

  it('convierte hora local a UTC también en los cambios de hora', () => {
    expect(zonedToIso('2026-12-16', '20:15', 'Europe/Madrid')).toBe('2026-12-16T19:15:00.000Z');
    expect(zonedToIso('2026-07-01', '20:15', 'Europe/Madrid')).toBe('2026-07-01T18:15:00.000Z');
    // 29 de marzo de 2026: de 02:00 a 03:00 en Madrid
    expect(zonedToIso('2026-03-29', '01:30', 'Europe/Madrid')).toBe('2026-03-29T00:30:00.000Z');
    expect(zonedToIso('2026-03-29', '03:30', 'Europe/Madrid')).toBe('2026-03-29T01:30:00.000Z');
  });

  it('suma días y cuenta diferencias sin depender de la zona del equipo', () => {
    expect(addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(dayLabel('2026-12-16', '2026-12-16')).toBe('Hoy');
    expect(dayLabel('2026-12-15', '2026-12-16')).toBe('Ayer');
    expect(dayLabel('2026-12-14', '2026-12-16')).toMatch(/^Lunes, 14 de diciembre$/);
  });
});

describe('Notas: documento estructurado, nunca HTML recibido', () => {
  it('rechaza claves extra, tipos desconocidos y documentos enormes', () => {
    expect(noteDocValid([{ t: 'p', c: [{ x: 'hola', b: true }] }])).toBe(true);
    expect(noteDocValid([{ t: 'p', c: [{ x: 'hola', href: 'https://example.com' }] }])).toBe(false);
    expect(noteDocValid([{ t: 'script', c: [{ x: 'x' }] }])).toBe(false);
    expect(noteDocValid([{ t: 'p', c: [{ x: 'a'.repeat(8001) }] }])).toBe(false);
    expect(noteDocValid('<b>hola</b>')).toBe(false);
  });

  it('escapa el texto al pintar', () => {
    const doc: NoteDoc = [{ t: 'p', c: [{ x: '<img src=x onerror=alert(1)> & "comillas"' }] }];
    const html = docToHtml(doc);
    expect(html).not.toContain('<img');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt; &amp; &quot;comillas&quot;');
  });

  it('del editor solo conserva título, negrita, cursiva, subrayado y listas', () => {
    const root = document.createElement('div');
    root.innerHTML =
      '<h3>Cena</h3><p>Trae <b>velas</b> y <i>música</i> <u>suave</u><img src=x onerror="alert(1)"></p>' +
      '<ul><li>Pan</li><li><strong>Postre</strong></li></ul><ol><li>Uno</li></ol>' +
      '<p><a href="javascript:alert(1)">enlace</a><script>alert(1)</script></p>';
    const doc = htmlToDoc(root);
    expect(noteDocValid(doc)).toBe(true);
    expect(doc[0]).toEqual({ t: 'h', c: [{ x: 'Cena' }] });
    expect(doc[1]).toEqual({ t: 'p', c: [{ x: 'Trae ' }, { x: 'velas', b: true }, { x: ' y ' }, { x: 'música', i: true }, { x: ' ' }, { x: 'suave', u: true }] });
    expect(doc[2]).toEqual({ t: 'ul', items: [[{ x: 'Pan' }], [{ x: 'Postre', b: true }]] });
    expect(doc[3]).toEqual({ t: 'ol', items: [[{ x: 'Uno' }]] });
    const json = JSON.stringify(doc);
    expect(json).not.toMatch(/href|onerror|javascript|<script/);
    expect(docText(doc)).toContain('enlace');
  });

  it('ida y vuelta sin perder formato', () => {
    const doc: NoteDoc = [
      { t: 'h', c: [{ x: 'Lista' }] },
      { t: 'ul', items: [[{ x: 'a', b: true, i: true }], [{ x: 'b' }]] },
      { t: 'p', c: [{ x: 'fin', u: true }] },
    ];
    const root = document.createElement('div');
    root.innerHTML = docToHtml(doc);
    expect(htmlToDoc(root)).toEqual(doc);
  });
});
