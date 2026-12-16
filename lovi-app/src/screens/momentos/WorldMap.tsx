// Mapa del mundo propio (Natural Earth, dominio público) con arrastre, pellizco y rueda.
// Los lugares se eligen a mano: lovi nunca pide ni sigue la ubicación del dispositivo.
import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from 'react';
import world from '../../geo/world.json';
import { IconPlus } from '../../components/Icons';
import { clamp } from '../../lib/misc';

type WorldData = { w: number; h: number; latN: number; latS: number; countries: { c: string; n: string; d: string }[] };
const W = world as WorldData;
const merc = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const Y0 = merc(W.latN);

export function project(lat: number, lon: number): [number, number] {
  return [((lon + 180) / 360) * W.w, ((Y0 - merc(clamp(lat, -85, 85))) / (2 * Math.PI)) * W.w];
}

export function unproject(x: number, y: number): { lat: number; lon: number } {
  const m = Y0 - (y / W.w) * 2 * Math.PI;
  return { lat: ((2 * Math.atan(Math.exp(m)) - Math.PI / 2) * 180) / Math.PI, lon: (x / W.w) * 360 - 180 };
}

export type Pin = { id: string; lat: number; lon: number; label: string };
type View = { s: number; x: number; y: number };

export function WorldMap({
  highlight,
  pins = [],
  selected,
  onPick,
  onPin,
  focus,
  label,
}: {
  highlight?: Set<string>;
  pins?: Pin[];
  selected?: { lat: number; lon: number } | null;
  onPick?: (p: { lat: number; lon: number; country: string | null }) => void;
  onPin?: (id: string) => void;
  focus?: { lat: number; lon: number } | null;
  label: string;
}) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [v, setV] = useState<View>({ s: 1, x: 0, y: 0 });
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef<{ moved: number; t: number; target: Element | null; pinch?: { d: number; s: number; cx: number; cy: number; vx: number; vy: number } } | null>(null);

  const fit = (n: View): View => {
    const s = clamp(n.s, 1, 14);
    return { s, x: clamp(n.x, W.w - W.w * s, 0), y: clamp(n.y, W.h - W.h * s, 0) };
  };

  // Centrar en un punto al abrir (por ejemplo, el lugar ya elegido).
  useEffect(() => {
    if (!focus) return;
    const [px, py] = project(focus.lat, focus.lon);
    const s = 4;
    setV(fit({ s, x: W.w / 2 - px * s, y: W.h / 2 - py * s }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus?.lat, focus?.lon]);

  const toSvg = (cx: number, cy: number) => {
    const r = svgRef.current!.getBoundingClientRect();
    return { x: ((cx - r.left) / r.width) * W.w, y: ((cy - r.top) / r.height) * W.h };
  };

  const zoomAt = (factor: number, sx: number, sy: number) =>
    setV((p) => {
      const s = clamp(p.s * factor, 1, 14);
      const k = s / p.s;
      return fit({ s, x: sx - (sx - p.x) * k, y: sy - (sy - p.y) * k });
    });

  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const p = toSvg(e.clientX, e.clientY);
      zoomAt(e.deltaY < 0 ? 1.25 : 0.8, p.x, p.y);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onDown = (e: RPointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) gesture.current = { moved: 0, t: performance.now(), target: e.target as Element };
    if (pointers.current.size === 2 && gesture.current) {
      const [a, b] = [...pointers.current.values()];
      const mid = toSvg((a.x + b.x) / 2, (a.y + b.y) / 2);
      gesture.current.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), s: v.s, cx: mid.x, cy: mid.y, vx: v.x, vy: v.y };
      gesture.current.moved = 99;
    }
  };

  const onMove = (e: RPointerEvent<SVGSVGElement>) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev || !gesture.current) return;
    const r = svgRef.current!.getBoundingClientRect();
    const k = W.w / r.width;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;
    if (g.pinch && pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const s = clamp((g.pinch.s * Math.hypot(a.x - b.x, a.y - b.y)) / Math.max(1, g.pinch.d), 1, 14);
      const f = s / g.pinch.s;
      setV(fit({ s, x: g.pinch.cx - (g.pinch.cx - g.pinch.vx) * f, y: g.pinch.cy - (g.pinch.cy - g.pinch.vy) * f }));
      return;
    }
    const dx = (e.clientX - prev.x) * k;
    const dy = (e.clientY - prev.y) * k;
    g.moved += Math.abs(dx) + Math.abs(dy);
    setV((p) => fit({ s: p.s, x: p.x + dx, y: p.y + dy }));
  };

  const onUp = (e: RPointerEvent<SVGSVGElement>) => {
    pointers.current.delete(e.pointerId);
    const g = gesture.current;
    if (pointers.current.size > 0) return;
    gesture.current = null;
    if (!g || g.moved > 8 || performance.now() - g.t > 600) return;
    const pinEl = g.target?.closest('[data-pin]');
    if (pinEl && onPin) {
      onPin(pinEl.getAttribute('data-pin')!);
      return;
    }
    if (!onPick) return;
    const p = toSvg(e.clientX, e.clientY);
    const mx = (p.x - v.x) / v.s;
    const my = (p.y - v.y) / v.s;
    const { lat, lon } = unproject(mx, my);
    const code = g.target?.closest('[data-c]')?.getAttribute('data-c') ?? '';
    onPick({ lat: Math.round(lat * 1000) / 1000, lon: Math.round(lon * 1000) / 1000, country: /^[A-Z]{2}$/.test(code) ? code : null });
  };

  const paths = useMemo(
    () =>
      W.countries.map((c) => (
        <path key={c.c + c.d.length} data-c={c.c} d={c.d} className={highlight?.has(c.c) ? 'land on' : 'land'}>
          <title>{c.n}</title>
        </path>
      )),
    [highlight],
  );

  const r = 7 / Math.sqrt(v.s);
  const sel = selected ? project(selected.lat, selected.lon) : null;

  return (
    <div className="worldmap">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W.w} ${W.h}`}
        role="img"
        aria-label={label}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <rect width={W.w} height={W.h} className="sea" />
        <g transform={`translate(${v.x} ${v.y}) scale(${v.s})`}>
          <g strokeWidth={0.6 / v.s}>{paths}</g>
          {pins.map((p) => {
            const [x, y] = project(p.lat, p.lon);
            return (
              <g key={p.id} data-pin={p.id} className="pin" transform={`translate(${x} ${y})`}>
                <circle r={r * 2.2} className="pin-hit" />
                <circle r={r} />
                <title>{p.label}</title>
              </g>
            );
          })}
          {sel && (
            <g className="pin selected" transform={`translate(${sel[0]} ${sel[1]})`}>
              <circle r={r * 1.2} />
            </g>
          )}
        </g>
      </svg>
      <div className="map-zoom">
        <button type="button" className="circle-btn" aria-label="Acercar" onClick={() => zoomAt(1.6, W.w / 2, W.h / 2)}>
          <IconPlus size={18} />
        </button>
        <button type="button" className="circle-btn" aria-label="Alejar" onClick={() => zoomAt(1 / 1.6, W.w / 2, W.h / 2)}>
          <span aria-hidden="true" style={{ fontSize: 22, lineHeight: 1, fontWeight: 900 }}>
            −
          </span>
        </button>
        <button type="button" className="circle-btn" aria-label="Ver el mundo entero" onClick={() => setV({ s: 1, x: 0, y: 0 })}>
          <span aria-hidden="true" style={{ fontSize: 12, fontWeight: 900 }}>
            1:1
          </span>
        </button>
      </div>
    </div>
  );
}
