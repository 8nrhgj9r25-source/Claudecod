// Logotipo de lovi. Se carga desde /brand/lovi-600.webp|png (generados sin deformar a partir del
// original branding/lovi.png, que no se publica). Si el archivo falta, se muestra un logotipo de texto.
import { useState } from 'react';

const RATIO = 2172 / 724;

export function Brand({ height = 28, className }: { height?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  if (failed) {
    return (
      <span
        className={className}
        role="img"
        aria-label="lovi"
        style={{ fontWeight: 900, fontSize: height * 0.95, lineHeight: 1, color: 'var(--brand)', letterSpacing: '-0.03em' }}
      >
        lovi
      </span>
    );
  }
  return (
    <picture className={className} style={{ display: 'inline-block', lineHeight: 0 }}>
      <source srcSet={`${import.meta.env.BASE_URL}brand/lovi-600.webp`} type="image/webp" />
      <img
        src={`${import.meta.env.BASE_URL}brand/lovi-600.png`}
        alt="lovi"
        width={Math.round(height * RATIO)}
        height={height}
        style={{ width: Math.round(height * RATIO), height, objectFit: 'contain' }}
        onError={() => setFailed(true)}
        draggable={false}
      />
    </picture>
  );
}

/** Icono: las dos caras de la «o», mejilla con mejilla. */
export function BrandMark({ size = 40 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#AD1457" />
      <path d="M12 36c0-9 6.5-15 14-15 5 0 8.5 2.5 10.5 6.5C38.5 23.5 42 21 47 21c7 0 11 6 11 14 0 10-9 15-17 15-4 0-7.5-1.5-9.5-3.5C29 48.5 25.5 50 21 50c-6 0-9-6-9-14z" fill="#FFF7F7" />
      <g stroke="#AD1457" strokeWidth="2.4" strokeLinecap="round" fill="none">
        <path d="M17.5 33.5c1-2 3.6-2 4.6 0M26 33.5c1-2 3.6-2 4.6 0M19.5 39.5c2.2 2.2 6.4 2.2 8.6 0" />
        <path d="M38 35.5c1-2 3.6-2 4.6 0M46.5 35.5c1-2 3.6-2 4.6 0M40.5 41.5c2.2 2.2 6.4 2.2 8.6 0" />
      </g>
    </svg>
  );
}
