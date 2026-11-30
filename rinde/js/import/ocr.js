// Rinde — ticket reading providers. All of them are real; none pretends.
//  • claude     — when the app runs inside a Claude viewer that grants `sample` with images: best quality.
//  • tesseract  — on-device OCR (Tesseract.js + Spanish model, bundled in vendor/). Works offline.
//  • pdf        — text layer of digital invoices (pdf.js). Scanned PDFs fall back to OCR of page 1.
//  • text       — pasted text (e.g. an online order e-mail).
// Each returns a parse result from parser.js for the review screen.
import { parseReceipt, fromStructured } from './parser.js';

const BASE = new URL('../../vendor/', import.meta.url).href;
/** On-device OCR ships with the installable app; the page published inside Claude leaves it out
 *  (<meta name="rinde-device-ocr" content="off">) and reads photos with Claude instead. */
export const deviceOcr = () => { try { const m = document.querySelector('meta[name="rinde-device-ocr"]'); return !(m && m.content === 'off'); } catch (_) { return true; } };
const NO_READER = 'En esta versión dentro de Claude las fotos se leen con Claude y ahora no está disponible (o no se ha dado permiso). Puedes subir la factura en PDF, pegar el texto del pedido o añadir la compra a mano. La app instalada en el móvil lee las fotos sin conexión.';

// ---------------------------------------------------------------- Claude vision
let sampleFn;
export async function claudeVision() {
  if (sampleFn !== undefined) return sampleFn;
  sampleFn = null;
  try {
    const c = window.claude;
    if (c && typeof c.use === 'function') {
      const s = await Promise.race([c.use('sample'), new Promise((r) => setTimeout(() => r(null), 11000))]);
      if (s && typeof s.json === 'function') {
        const lim = await s.limits().catch(() => null);
        if (lim && lim.images) sampleFn = s;
      }
    }
  } catch (_) { sampleFn = null; }
  return sampleFn;
}
const PROMPT = `Eres un lector de tickets de supermercado españoles. Lee la imagen y devuelve SOLO un objeto JSON con esta forma:
{"store": string, "date": "YYYY-MM-DD" o null, "time": "HH:MM" o null, "total": número (importe pagado) o null,
 "lines": [{"name": string, "qty": número, "unitPrice": número o null, "total": número o null, "discount": número (positivo) o 0,
            "weightKg": número o null, "pricePerKg": número o null, "size": string (p. ej. "500 g", "1 L") o "", "uncertain": boolean}]}
Reglas: copia los nombres tal como aparecen pero en minúsculas con la primera letra en mayúscula; para productos a peso usa qty 1, weightKg y pricePerKg, y total el importe de la línea;
los descuentos de una línea van en "discount" de ese producto; no incluyas líneas de IVA, totales, pagos ni bolsas salvo que se cobren como producto;
si no puedes leer bien un valor, pon null y "uncertain": true. No inventes nada.`;
export async function readWithClaude(blob, { signal, onProgress } = {}) {
  const s = await claudeVision();
  if (!s) throw Object.assign(new Error('Claude no está disponible en esta vista.'), { code: 'unavailable' });
  onProgress && onProgress({ stage: 'claude', progress: null, text: 'Claude está leyendo el ticket…' });
  const j = await s.json(PROMPT, { images: [blob], signal, cache: false, onText: () => onProgress && onProgress({ stage: 'claude', progress: null, text: 'Leyendo productos…' }) });
  return fromStructured(j || {});
}

// ---------------------------------------------------------------- Tesseract (on device)
let tesseractLoading = null;
function loadScript(src) {
  return new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.async = true; s.onload = res; s.onerror = () => rej(new Error('No se pudo cargar ' + src)); document.head.appendChild(s); });
}
async function tesseract() {
  if (window.Tesseract) return window.Tesseract;
  if (!tesseractLoading) tesseractLoading = loadScript(BASE + 'tesseract/tesseract.min.js').then(() => window.Tesseract);
  return tesseractLoading;
}
/** Downscale, apply EXIF orientation, grayscale and stretch contrast — improves OCR on phone photos */
export async function prepareImage(blob) {
  let bmp;
  try { bmp = await createImageBitmap(blob, { imageOrientation: 'from-image' }); }
  catch (_) { bmp = await new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = rej; im.src = URL.createObjectURL(blob); }); }
  // Tesseract reads best with large glyphs: bring the photo to ~1600–2200 px wide
  const targetW = Math.max(1600, Math.min(2200, bmp.width));
  const sc = targetW / bmp.width;
  const w = Math.round(bmp.width * sc), h = Math.round(bmp.height * sc);
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const ctx = cv.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bmp, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h); const d = img.data;
  let min = 255, max = 0;
  const g = new Uint8ClampedArray(w * h);
  for (let i = 0, j = 0; i < d.length; i += 4, j++) { const v = (d[i] * 299 + d[i + 1] * 587 + d[i + 2] * 114) / 1000; g[j] = v; if (v < min) min = v; if (v > max) max = v; }
  const lo = min + (max - min) * 0.08, hi = max - (max - min) * 0.05, k = 255 / Math.max(1, hi - lo);
  for (let i = 0, j = 0; i < d.length; i += 4, j++) { const v = Math.max(0, Math.min(255, (g[j] - lo) * k)); d[i] = d[i + 1] = d[i + 2] = v; }
  ctx.putImageData(img, 0, 0);
  return cv;
}
export async function readWithTesseract(blob, { onProgress } = {}) {
  onProgress && onProgress({ stage: 'load', progress: 0.02, text: 'Preparando el lector…' });
  const T = await tesseract();
  const canvas = await prepareImage(blob);
  const worker = await T.createWorker('spa', 1, {
    workerPath: BASE + 'tesseract/worker.min.js', corePath: BASE + 'tesseract/core', langPath: BASE + 'tesseract/lang', gzip: true,
    logger: (m) => {
      if (!onProgress) return;
      if (m.status === 'recognizing text') onProgress({ stage: 'ocr', progress: 0.25 + m.progress * 0.75, text: 'Leyendo el ticket…' });
      else if (/loading|initializ/.test(m.status)) onProgress({ stage: 'load', progress: 0.05 + (m.progress || 0) * 0.2, text: m.status.includes('language') ? 'Cargando el idioma español…' : 'Preparando el lector…' });
    },
  });
  try {
    await worker.setParameters({ preserve_interword_spaces: '1', tessedit_pageseg_mode: '6' });
    const { data } = await worker.recognize(canvas);
    const res = parseReceipt(data.text, { source: 'ocr' });
    res.ocrConfidence = data.confidence;
    if (data.confidence < 55) res.warnings.unshift('La foto se lee con dificultad: revisa bien los productos o prueba con más luz y el ticket recto.');
    return res;
  } finally { await worker.terminate(); }
}

// ---------------------------------------------------------------- PDF invoices
let pdfjs = null;
async function loadPdf() {
  if (pdfjs) return pdfjs;
  pdfjs = await import(BASE + 'pdfjs/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc = BASE + 'pdfjs/pdf.worker.min.mjs';
  return pdfjs;
}
export async function readPdf(file, { onProgress } = {}) {
  onProgress && onProgress({ stage: 'pdf', progress: 0.1, text: 'Abriendo el PDF…' });
  const lib = await loadPdf();
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()) }).promise;
  const out = [];
  for (let p = 1; p <= Math.min(doc.numPages, 6); p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const rows = new Map();
    for (const it of tc.items) {
      if (!it.str || !it.str.trim()) continue;
      const y = Math.round(it.transform[5] / 3) * 3;
      if (!rows.has(y)) rows.set(y, []);
      rows.get(y).push({ x: it.transform[4], s: it.str });
    }
    [...rows.entries()].sort((a, b) => b[0] - a[0]).forEach(([, items]) => out.push(items.sort((a, b) => a.x - b.x).map((i) => i.s).join('  ')));
    onProgress && onProgress({ stage: 'pdf', progress: 0.1 + (p / Math.min(doc.numPages, 6)) * 0.8, text: `Leyendo página ${p}…` });
  }
  const text = out.join('\n');
  if (text.replace(/\s/g, '').length < 40) {
    // scanned invoice without text layer: render page 1 and use OCR
    const page = await doc.getPage(1);
    const vp = page.getViewport({ scale: 2 });
    const cv = document.createElement('canvas'); cv.width = vp.width; cv.height = vp.height;
    await page.render({ canvasContext: cv.getContext('2d'), viewport: vp }).promise;
    const blob = await new Promise((r) => cv.toBlob(r, 'image/png'));
    const viaClaude = await claudeVision();
    if (viaClaude) return readWithClaude(blob, { onProgress });
    if (!deviceOcr()) throw Object.assign(new Error('Este PDF es una imagen escaneada. ' + NO_READER), { code: 'no-reader' });
    return readWithTesseract(blob, { onProgress });
  }
  return parseReceipt(text, { source: 'pdf' });
}
export function readText(text) { return parseReceipt(text, { source: 'text' }); }

/** Best available reader for an image */
export async function readImage(blob, opts) {
  const viaClaude = await claudeVision();
  if (viaClaude && opts.prefer !== 'device') {
    try { const r = await readWithClaude(blob, opts); r.provider = 'claude'; return r; }
    catch (e) {
      if (e && e.code === 'cancelled') throw e;
      if (!deviceOcr()) throw Object.assign(new Error(e && e.code === 'not_granted' ? NO_READER : 'Claude no ha podido leer la foto. Prueba con otra más nítida, o sube el PDF, pega el texto o añádela a mano.'), { code: 'no-reader' });
      console.warn('[rinde] Claude reading failed, using on-device OCR', e);
    }
  }
  if (!deviceOcr()) throw Object.assign(new Error(NO_READER), { code: 'no-reader' });
  const r = await readWithTesseract(blob, opts);
  r.provider = 'tesseract';
  return r;
}
