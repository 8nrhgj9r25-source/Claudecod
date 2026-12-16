// Lienzo blanco para los retos de dibujo: dedo o ratón, grosor, paleta, cuentagotas, deshacer,
// rehacer, nota opcional y envío. Mientras se dibuja, la página no se desplaza.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import { IconDropper, IconRedo, IconSend, IconUndo } from '../../components/Icons';

const SPACE = 1000; // coordenadas internas independientes del tamaño de pantalla
const EXPORT = 1024;

export type Stroke = { color: string; width: number; pts: number[] };

export const PALETTE = [
  { c: '#FFFFFF', n: 'Blanco' },
  { c: '#1F1A1C', n: 'Negro' },
  { c: '#2F6BFF', n: 'Azul' },
  { c: '#2EAD5B', n: 'Verde' },
  { c: '#FFD43B', n: 'Amarillo' },
  { c: '#FF8A3D', n: 'Naranja' },
  { c: '#E5383B', n: 'Rojo' },
  { c: '#8B5CF6', n: 'Morado' },
];

function paint(ctx: CanvasRenderingContext2D, size: number, strokes: Stroke[]) {
  const k = size / SPACE;
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, size, size);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const s of strokes) {
    const p = s.pts;
    ctx.strokeStyle = s.color;
    ctx.fillStyle = s.color;
    ctx.lineWidth = s.width * k;
    if (p.length <= 2) {
      ctx.beginPath();
      ctx.arc(p[0] * k, p[1] * k, (s.width * k) / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    ctx.moveTo(p[0] * k, p[1] * k);
    for (let i = 2; i < p.length - 2; i += 2) {
      const mx = ((p[i] + p[i + 2]) / 2) * k;
      const my = ((p[i + 1] + p[i + 3]) / 2) * k;
      ctx.quadraticCurveTo(p[i] * k, p[i + 1] * k, mx, my);
    }
    ctx.lineTo(p[p.length - 2] * k, p[p.length - 1] * k);
    ctx.stroke();
  }
  ctx.restore();
}

/** Exporta el dibujo como PNG cuadrado sin metadatos. */
export function exportDrawing(strokes: Stroke[]): Promise<Blob> {
  const c = document.createElement('canvas');
  c.width = c.height = EXPORT;
  paint(c.getContext('2d')!, EXPORT, strokes);
  return new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error('export'))), 'image/png'));
}

export function DrawingCanvas({
  strokes,
  onStrokes,
  note,
  onNote,
  onSend,
  sending,
}: {
  strokes: Stroke[];
  onStrokes: (s: Stroke[]) => void;
  note: string;
  onNote: (s: string) => void;
  onSend: () => void;
  sending: boolean;
}) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [px, setPx] = useState(0);
  const [color, setColor] = useState('#1F1A1C');
  const [width, setWidth] = useState(26);
  const [picking, setPicking] = useState(false);
  const [redo, setRedo] = useState<Stroke[]>([]);
  const live = useRef<{ id: number; stroke: Stroke } | null>(null);
  const frame = useRef(0);

  // Tamaño del lienzo: cuadrado, a lo ancho de la columna, nítido en pantallas densas.
  useLayoutEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setPx(Math.round(el.clientWidth * Math.min(3, window.devicePixelRatio || 1))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const draw = useCallback(() => {
    const c = canvasRef.current;
    if (!c || !px) return;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    paint(ctx, px, live.current ? [...strokes, live.current.stroke] : strokes);
  }, [px, strokes]);

  useEffect(() => {
    draw();
  }, [draw]);

  const toSpace = (e: { clientX: number; clientY: number }) => {
    const r = canvasRef.current!.getBoundingClientRect();
    const f = (v: number) => Math.max(-40, Math.min(SPACE + 40, Math.round(v * SPACE)));
    return [f((e.clientX - r.left) / r.width), f((e.clientY - r.top) / r.height)];
  };

  const onDown = (e: RPointerEvent<HTMLCanvasElement>) => {
    if (live.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    e.preventDefault();
    if (picking) {
      const c = canvasRef.current!;
      const r = c.getBoundingClientRect();
      const x = Math.floor(((e.clientX - r.left) / r.width) * c.width);
      const y = Math.floor(((e.clientY - r.top) / r.height) * c.height);
      const d = c.getContext('2d', { willReadFrequently: true })!.getImageData(x, y, 1, 1).data;
      setColor('#' + [d[0], d[1], d[2]].map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase());
      setPicking(false);
      return;
    }
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* puntero sintético o ya liberado */
    }
    live.current = { id: e.pointerId, stroke: { color, width, pts: toSpace(e) } };
    draw();
  };

  const onMove = (e: RPointerEvent<HTMLCanvasElement>) => {
    const l = live.current;
    if (!l || l.id !== e.pointerId) return;
    const evs = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const ev of evs.length ? evs : [e.nativeEvent]) {
      const [x, y] = toSpace(ev);
      const n = l.stroke.pts.length;
      if (Math.abs(x - l.stroke.pts[n - 2]) + Math.abs(y - l.stroke.pts[n - 1]) >= 2) l.stroke.pts.push(x, y);
    }
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(draw);
  };

  const onUp = (e: RPointerEvent<HTMLCanvasElement>) => {
    const l = live.current;
    if (!l || l.id !== e.pointerId) return;
    live.current = null;
    setRedo([]);
    onStrokes([...strokes, l.stroke]);
  };

  // Mismo orden que la referencia: herramientas arriba, lienzo, paleta debajo y la nota fuera del panel.
  return (
    <div className="draw">
      <div className="draw-panel">
        <div className="draw-toolbar">
          <button
            type="button"
            className="circle-btn"
            aria-label="Deshacer"
            disabled={!strokes.length}
            onClick={() => {
              setRedo([strokes[strokes.length - 1], ...redo]);
              onStrokes(strokes.slice(0, -1));
            }}
          >
            <IconUndo />
          </button>
          <button
            type="button"
            className="circle-btn"
            aria-label="Rehacer"
            disabled={!redo.length}
            onClick={() => {
              onStrokes([...strokes, redo[0]]);
              setRedo(redo.slice(1));
            }}
          >
            <IconRedo />
          </button>
          <label className="width-ctl">
            <span className="sr-only">Grosor del pincel</span>
            <input type="range" min={6} max={80} step={2} value={width} onChange={(e) => setWidth(Number(e.target.value))} aria-label="Grosor del pincel" />
            <span className="width-dot" style={{ width: Math.max(6, width / 2.2), height: Math.max(6, width / 2.2), background: color }} aria-hidden="true" />
          </label>
          <button type="button" className="circle-btn" aria-label="Cuentagotas: toca el dibujo para copiar un color" aria-pressed={picking} onClick={() => setPicking(!picking)}>
            <IconDropper />
          </button>
        </div>

        <div ref={wrapRef} className="draw-wrap">
          <canvas
            ref={canvasRef}
            width={px || 1}
            height={px || 1}
            className={`draw-canvas${picking ? ' picking' : ''}`}
            role="img"
            aria-label={`Lienzo de dibujo. ${strokes.length} ${strokes.length === 1 ? 'trazo' : 'trazos'}.`}
            onPointerDown={onDown}
            onPointerMove={onMove}
            onPointerUp={onUp}
            onPointerCancel={onUp}
            onContextMenu={(e) => e.preventDefault()}
          />
        </div>

        <div className="palette" role="radiogroup" aria-label="Color">
          {PALETTE.map((p) => (
            <button
              key={p.c}
              type="button"
              role="radio"
              aria-checked={color.toUpperCase() === p.c}
              aria-label={p.n}
              className="swatch"
              style={{ background: p.c }}
              onClick={() => {
                setColor(p.c);
                setPicking(false);
              }}
            />
          ))}
          <label className="swatch rainbow" aria-checked={!PALETTE.some((p) => p.c === color.toUpperCase())} role="radio">
            <span className="sr-only">Otro color</span>
            <input type="color" value={color.length === 7 ? color : '#000000'} onChange={(e) => setColor(e.target.value.toUpperCase())} />
          </label>
        </div>
      </div>

      <div className="draw-send">
        <input className="input" value={note} maxLength={280} onChange={(e) => onNote(e.target.value)} placeholder="Añade una nota (opcional)" aria-label="Nota opcional" />
        <button type="button" className="send-btn" aria-label="Enviar dibujo" disabled={!strokes.length || sending} onClick={onSend}>
          <IconSend />
        </button>
      </div>
    </div>
  );
}
