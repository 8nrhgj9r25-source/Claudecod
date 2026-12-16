// Medidor «¿Cuánto cariño sientes ahora mismo?»: barra de rosa pálido a granate con cinco paradas.
// Se puede tocar, arrastrar o usar con las flechas. Elegir solo previsualiza: compartir es otro paso.
import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import type { Level } from '../data/types';
import { LEVELS } from '../lib/copy';
import { vibrate } from '../lib/misc';
import { Face } from './Faces';

interface Props {
  value: Level | null;
  confirmed?: boolean;
  onChange: (l: Level) => void;
  disabled?: boolean;
}

export function MoodMeter({ value, confirmed, onChange, disabled }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const btns = useRef<(HTMLButtonElement | null)[]>([]);

  const levelAt = (clientX: number): Level => {
    const r = ref.current!.getBoundingClientRect();
    const i = Math.min(4, Math.max(0, Math.floor(((clientX - r.left) / r.width) * 5)));
    return (i + 1) as Level;
  };

  const set = (l: Level) => {
    if (disabled || l === value) return;
    vibrate(6);
    onChange(l);
  };

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button > 0) return;
    dragging.current = true;
    try {
      (e.currentTarget as HTMLDivElement).setPointerCapture(e.pointerId);
    } catch {
      /* sin captura */
    }
    set(levelAt(e.clientX));
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragging.current) return;
    set(levelAt(e.clientX));
  };
  const stop = () => {
    dragging.current = false;
  };

  const onKey = (e: KeyboardEvent) => {
    const cur = value ?? 0;
    let next: number | null = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') next = Math.min(5, cur + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') next = Math.max(1, cur - 1 || 1);
    else if (e.key === 'Home') next = 1;
    else if (e.key === 'End') next = 5;
    if (next) {
      e.preventDefault();
      set(next as Level);
      btns.current[next - 1]?.focus();
    }
  };

  const pos = value ? (value - 1) * 20 + 10 : 0;
  const color = value ? LEVELS[value - 1].color : 'transparent';

  return (
    <div
      ref={ref}
      className={`meter${value ? ' has-value' : ''}${confirmed ? ' confirmed' : ''}`}
      role="radiogroup"
      aria-label="¿Cuánto cariño sientes ahora mismo?"
      aria-disabled={disabled || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={stop}
      onPointerCancel={stop}
      onKeyDown={onKey}
    >
      <div className="meter-faces">
        {LEVELS.map((l, i) => {
          const checked = value === l.level;
          return (
            <button
              key={l.level}
              ref={(el) => {
                btns.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={checked}
              aria-label={`${l.name}: ${l.mood}`}
              tabIndex={checked || (!value && i === 0) ? 0 : -1}
              className={`meter-stop${checked ? ' on' : ''}`}
              style={{ ['--c' as string]: l.color }}
              onClick={(e) => {
                e.preventDefault();
                set(l.level);
              }}
              disabled={disabled}
            >
              <span className="meter-face" key={checked ? `on-${l.level}` : l.level}>
                <Face level={l.level} size={44} />
              </span>
            </button>
          );
        })}
      </div>
      <div className="meter-track" aria-hidden="true">
        <div className="meter-gradient" />
        <div className="meter-fill" style={{ clipPath: `inset(0 ${100 - pos}% 0 0 round 999px)` }} />
        {LEVELS.map((l, i) => (
          <span key={l.level} className={`meter-dot${value && l.level <= value ? ' lit' : ''}`} style={{ left: `${i * 20 + 10}%` }} />
        ))}
        {value && <span className="meter-thumb" style={{ left: `${pos}%`, background: color }} />}
      </div>
      <div className="meter-labels" aria-hidden="true">
        {LEVELS.map((l) => {
          const [w1, w2] = l.name.split(' ');
          return (
            <span key={l.level} className={`meter-label${value === l.level ? ' on' : ''}`}>
              {w1}
              {w2 && (
                <>
                  <span className="wsp"> </span>
                  <span className="w2">{w2}</span>
                </>
              )}
            </span>
          );
        })}
      </div>
    </div>
  );
}
