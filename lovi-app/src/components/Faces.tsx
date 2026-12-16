// Las cinco caras de lovi, el enfado y el «aún sin compartir». Dibujos originales en SVG.
import type { Level } from '../data/types';
import { LEVELS } from '../lib/copy';

interface FaceProps {
  level: Level;
  size?: number;
  title?: string;
  className?: string;
}

export function Face({ level, size = 48, title, className }: FaceProps) {
  const { color, ink } = LEVELS[level - 1];
  const sw = 2.6;
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <circle cx="24" cy="24" r="22" fill={color} />
      {level === 1 && (
        <circle cx="24" cy="24" r="21" fill="none" stroke="rgba(73,24,43,.14)" strokeWidth="1.5" />
      )}
      <g stroke={ink} strokeWidth={sw} strokeLinecap="round" fill="none">
        {level === 1 && (
          <>
            {/* apagada: ojos cerrados y boca plana */}
            <path d="M14 21.5h6M28 21.5h6" />
            <path d="M18.5 31.5h11" />
          </>
        )}
        {level === 2 && (
          <>
            {/* un poco triste */}
            <path d="M14.5 18.5l4.5 1.6M33.5 18.5 29 20.1" strokeWidth={2} />
            <circle cx="17.5" cy="23" r="1.6" fill={ink} stroke="none" />
            <circle cx="30.5" cy="23" r="1.6" fill={ink} stroke="none" />
            <path d="M18 33c2.2-2.6 9.8-2.6 12 0" />
          </>
        )}
        {level === 3 && (
          <>
            {/* sonrisa tranquila */}
            <circle cx="17.5" cy="21.5" r="1.7" fill={ink} stroke="none" />
            <circle cx="30.5" cy="21.5" r="1.7" fill={ink} stroke="none" />
            <path d="M17.5 29c3.4 3.6 9.6 3.6 13 0" />
          </>
        )}
        {level === 4 && (
          <>
            {/* sonrisa amplia */}
            <circle cx="17" cy="20.5" r="1.8" fill={ink} stroke="none" />
            <circle cx="31" cy="20.5" r="1.8" fill={ink} stroke="none" />
            <path d="M14.5 27h19c-.8 5.6-4.6 8.6-9.5 8.6s-8.7-3-9.5-8.6z" fill={ink} strokeWidth={2} />
            <path d="M19 32.6c1.4 1.2 3 1.8 5 1.8s3.6-.6 5-1.8" stroke={color} strokeWidth={2} />
          </>
        )}
        {level === 5 && (
          <>
            {/* ojos felices y mejillas sonrojadas */}
            <path d="M13.5 22c1.3-2.8 5.2-2.8 6.5 0M28 22c1.3-2.8 5.2-2.8 6.5 0" />
            <ellipse cx="12.5" cy="28" rx="3.4" ry="2.2" fill="#FF8FAE" stroke="none" opacity=".9" />
            <ellipse cx="35.5" cy="28" rx="3.4" ry="2.2" fill="#FF8FAE" stroke="none" opacity=".9" />
            <path d="M17 27.5h14c-.6 4.6-3.4 7-7 7s-6.4-2.4-7-7z" fill={ink} strokeWidth={2} />
          </>
        )}
      </g>
    </svg>
  );
}

export function AngerFace({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-hidden="true">
      <circle cx="24" cy="24" r="22" fill="#FF8A65" />
      <g stroke="#49182B" strokeWidth="2.6" strokeLinecap="round" fill="none">
        <path d="M13.5 17.5l6 3M34.5 17.5l-6 3" />
        <circle cx="18" cy="24" r="1.6" fill="#49182B" stroke="none" />
        <circle cx="30" cy="24" r="1.6" fill="#49182B" stroke="none" />
        <path d="M17.5 34c2.6-3.2 10.4-3.2 13 0" />
      </g>
    </svg>
  );
}

/** Sin estado hoy: visualmente distinto del nivel más bajo (contorno discontinuo, sin rasgos). */
export function PendingFace({ size = 48 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <circle cx="24" cy="24" r="21" fill="rgba(255,247,247,.6)" stroke="rgba(173,20,87,.45)" strokeWidth="2" strokeDasharray="4 4.2" />
      <path d="M20 21.5a4 4 0 1 1 5.6 3.7c-1 .5-1.6 1.2-1.6 2.3v.8" stroke="rgba(173,20,87,.6)" strokeWidth="2.4" strokeLinecap="round" fill="none" />
      <circle cx="24" cy="32.5" r="1.5" fill="rgba(173,20,87,.6)" />
    </svg>
  );
}
