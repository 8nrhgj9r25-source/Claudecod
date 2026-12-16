// Ilustraciones propias de lovi (formas simples con la paleta de marca).
import type { Format } from '../data/types';
import { AvatarArt } from './Avatar';

export function WelcomeArt({ size = 260 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.86} viewBox="0 0 300 258" aria-hidden="true">
      <defs>
        <radialGradient id="wa-bg" cx="50%" cy="45%" r="60%">
          <stop offset="0" stopColor="#FFF7F7" />
          <stop offset="1" stopColor="#FFDBDB" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="150" cy="130" r="128" fill="url(#wa-bg)" />
      <g opacity=".9">
        <path d="M52 64c0-8 6-13 12-13 4 0 7 2 8 5 1-3 4-5 8-5 6 0 12 5 12 13 0 13-20 22-20 22S52 77 52 64z" fill="#FF9DB2" />
        <path d="M222 44c0-6 4-9 9-9 3 0 5 1.5 6 4 1-2.5 3-4 6-4 5 0 9 3 9 9 0 9.5-15 16-15 16s-15-6.5-15-16z" fill="#F4618C" />
        <circle cx="250" cy="150" r="6" fill="#ECE4FF" />
        <circle cx="40" cy="160" r="8" fill="#D7F4E6" />
        <circle cx="262" cy="96" r="4" fill="#FFE2D0" />
      </g>
      <g transform="translate(58 92) rotate(-6 60 60)">
        <circle cx="60" cy="60" r="63" fill="#FFF7F7" />
        <AvatarArt seed={120347} size={120} />
      </g>
      <g transform="translate(130 96) rotate(7 60 60)">
        <circle cx="60" cy="60" r="63" fill="#FFF7F7" />
        <AvatarArt seed={452188} size={120} />
      </g>
      <path d="M150 78c0-7 5-11 10.5-11 3.5 0 6.2 1.8 7.5 4.5 1.3-2.7 4-4.5 7.5-4.5C181 67 186 71 186 78c0 11.5-18 19.5-18 19.5S150 89.5 150 78z" transform="translate(-18 -14)" fill="#AD1457" />
    </svg>
  );
}

export function MailboxArt({ size = 200 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" aria-hidden="true">
      <circle cx="100" cy="104" r="86" fill="#FFF7F7" opacity=".8" />
      <rect x="92" y="120" width="16" height="62" rx="4" fill="#C98A6B" />
      <path d="M50 78a30 30 0 0 1 30-30h52a30 30 0 0 1 30 30v46H50z" fill="#F4618C" />
      <path d="M80 48a30 30 0 0 1 30 30v46H50V78a30 30 0 0 1 30-30z" fill="#CE245C" />
      <rect x="62" y="86" width="36" height="6" rx="3" fill="#FFD1DB" />
      <path d="M140 40v42" stroke="#49182B" strokeWidth="4" strokeLinecap="round" />
      <path d="M140 40h22l-6 8 6 8h-22z" fill="#FFF3C4" />
      <g transform="translate(112 18) rotate(12)">
        <rect width="54" height="36" rx="6" fill="#FFF7F7" stroke="#AD1457" strokeWidth="3" />
        <path d="M4 6l23 16 23-16" fill="none" stroke="#AD1457" strokeWidth="3" strokeLinejoin="round" />
        <path d="M27 24c0-3 2-4.5 4-4.5 1.4 0 2.4.7 2.9 1.7.5-1 1.5-1.7 2.9-1.7 2 0 4 1.5 4 4.5 0 4.4-6.9 7.4-6.9 7.4S27 28.4 27 24z" transform="translate(-7 -4)" fill="#F4618C" />
      </g>
    </svg>
  );
}

export function TipsArt({ size = 180 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.8} viewBox="0 0 200 160" aria-hidden="true">
      <g transform="rotate(-10 70 90)">
        <rect x="30" y="34" width="80" height="104" rx="14" fill="#ECE4FF" />
        <path d="M50 70h40M50 84h30" stroke="#5A3CB0" strokeWidth="6" strokeLinecap="round" />
      </g>
      <g transform="rotate(8 130 86)">
        <rect x="90" y="24" width="80" height="104" rx="14" fill="#FFE2D0" />
        <path d="M110 60h40M110 74h26" stroke="#9C4416" strokeWidth="6" strokeLinecap="round" />
      </g>
      <g>
        <rect x="62" y="40" width="80" height="104" rx="14" fill="#FFF7F7" stroke="#AD1457" strokeWidth="3" />
        <path d="M86 86l10 10 20-24" fill="none" stroke="#AD1457" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function BellArt({ size = 150 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 160 160" aria-hidden="true" className="bell-swing">
      <circle cx="80" cy="84" r="64" fill="#FFF7F7" opacity=".85" />
      <path d="M48 104V78a32 32 0 0 1 64 0v26l8 10H40z" fill="#F4618C" />
      <path d="M68 122a12 12 0 0 0 24 0" fill="#CE245C" />
      <circle cx="80" cy="42" r="7" fill="#CE245C" />
      <path d="M58 76c0-10 6-18 14-21" stroke="#FFD1DB" strokeWidth="6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function MapArt({ size = 160 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.75} viewBox="0 0 200 150" aria-hidden="true">
      <path d="M20 34l50-16 60 16 50-16v100l-50 16-60-16-50 16z" fill="#D7F4E6" />
      <path d="M70 18v100M130 34v100" stroke="#1F6B4A" strokeOpacity=".25" strokeWidth="3" />
      <path d="M36 70c20-12 34 6 52-2s28-22 50-10 22 18 40 10" fill="none" stroke="#1F6B4A" strokeOpacity=".35" strokeWidth="4" strokeDasharray="2 8" strokeLinecap="round" />
      <path d="M100 30c-14 0-24 10-24 23 0 17 24 39 24 39s24-22 24-39c0-13-10-23-24-23z" fill="#AD1457" />
      <path d="M90 52c0-5 3.5-8 7.5-8 2.6 0 4.5 1.3 5.5 3.2 1-1.9 2.9-3.2 5.5-3.2 4 0 7.5 3 7.5 8 0 7.8-13 13.6-13 13.6S90 59.8 90 52z" transform="translate(-6 -6) scale(1.02)" fill="#FFF7F7" />
    </svg>
  );
}

/** Tres «fotos» que se abren en abanico cuando el diario está vacío. */
export function DiaryFan({ open = true }: { open?: boolean }) {
  return (
    <div className={`diary-fan${open ? ' open' : ''}`} aria-hidden="true">
      <div className="polaroid p1">
        <svg viewBox="0 0 100 90">
          <rect width="100" height="90" fill="#FFE2D0" />
          <circle cx="72" cy="26" r="12" fill="#FFB98A" />
          <path d="M0 90l30-38 18 20 14-14 38 32z" fill="#9C4416" opacity=".55" />
        </svg>
      </div>
      <div className="polaroid p2">
        <svg viewBox="0 0 100 90">
          <rect width="100" height="90" fill="#FFE4EC" />
          <path d="M30 40c0-10 7-16 14-16 4.6 0 8 2.3 9.6 5.8C55.3 26.3 58.7 24 63.3 24 70.3 24 77 30 77 40c0 16-23.5 28-23.5 28S30 56 30 40z" fill="#F4618C" transform="translate(-4 0)" />
        </svg>
      </div>
      <div className="polaroid p3">
        <svg viewBox="0 0 100 90">
          <rect width="100" height="90" fill="#ECE4FF" />
          <path d="M34 40h30v18a12 12 0 0 1-12 12h-6a12 12 0 0 1-12-12z" fill="#5A3CB0" opacity=".75" />
          <path d="M64 46h4a6 6 0 0 1 0 12h-4" fill="none" stroke="#5A3CB0" strokeOpacity=".75" strokeWidth="4" />
          <path d="M42 30c0-4 4-4 4-8M52 30c0-4 4-4 4-8" stroke="#5A3CB0" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" fill="none" />
        </svg>
      </div>
    </div>
  );
}

export function FormatArt({ format, size = 72 }: { format: Format; size?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 80 80', 'aria-hidden': true } as const;
  switch (format) {
    case 'conversacion':
      return (
        <svg {...common}>
          <path d="M10 22a10 10 0 0 1 10-10h30a10 10 0 0 1 10 10v16a10 10 0 0 1-10 10H28l-12 9 2-10a10 10 0 0 1-8-9z" fill="#FFB98A" />
          <path d="M30 40a8 8 0 0 1 8-8h26a8 8 0 0 1 8 8v13a8 8 0 0 1-6.4 7.8L68 70l-10-8H38a8 8 0 0 1-8-8z" fill="#9C4416" opacity=".85" />
          <circle cx="44" cy="47" r="2.6" fill="#FFE2D0" />
          <circle cx="52" cy="47" r="2.6" fill="#FFE2D0" />
          <circle cx="60" cy="47" r="2.6" fill="#FFE2D0" />
        </svg>
      );
    case 'quien':
      return (
        <svg {...common}>
          <circle cx="26" cy="38" r="16" fill="#B9A6F2" />
          <circle cx="54" cy="38" r="16" fill="#5A3CB0" opacity=".85" />
          <path d="M36 16a6 6 0 1 1 8 5.6c-1.6.7-2 1.6-2 3v1" stroke="#5A3CB0" strokeWidth="4" strokeLinecap="round" fill="none" />
          <circle cx="42" cy="31" r="2.4" fill="#5A3CB0" />
          <path d="M18 64h44" stroke="#5A3CB0" strokeOpacity=".3" strokeWidth="5" strokeLinecap="round" />
        </svg>
      );
    case 'esto':
      return (
        <svg {...common}>
          <path d="M40 10a30 30 0 0 0 0 60z" fill="#7FD3AC" />
          <path d="M40 10a30 30 0 0 1 0 60z" fill="#1F6B4A" opacity=".85" />
          <text x="26" y="47" fontSize="18" fontWeight="900" fill="#1F6B4A" textAnchor="middle" fontFamily="inherit">A</text>
          <text x="54" y="47" fontSize="18" fontWeight="900" fill="#D7F4E6" textAnchor="middle" fontFamily="inherit">B</text>
        </svg>
      );
    case 'nunca':
      return (
        <svg {...common}>
          <rect x="14" y="14" width="52" height="52" rx="16" fill="#FFE07A" />
          <path d="M30 52V30a4 4 0 0 1 8 0v12-16a4 4 0 0 1 8 0v16-12a4 4 0 0 1 8 0v18c0 8-6 14-14 14h-2c-6 0-10-3-12-8l-4-9a4 4 0 0 1 7-3z" fill="#7A5A00" opacity=".8" />
        </svg>
      );
    case 'foto':
      return (
        <svg {...common}>
          <rect x="12" y="22" width="56" height="40" rx="10" fill="#F4618C" />
          <rect x="28" y="14" width="22" height="12" rx="4" fill="#F4618C" />
          <circle cx="40" cy="42" r="12" fill="#FFE4EC" />
          <circle cx="40" cy="42" r="6" fill="#AD1457" />
          <circle cx="58" cy="31" r="3" fill="#FFE4EC" />
        </svg>
      );
    case 'dibujo':
      return (
        <svg {...common}>
          <rect x="14" y="14" width="52" height="52" rx="10" fill="#FFF7F7" stroke="#B9A6F2" strokeWidth="4" />
          <path d="M22 52c8-14 14 4 22-8s12-10 14-6" stroke="#5A3CB0" strokeWidth="4" strokeLinecap="round" fill="none" />
          <path d="M54 20l8 8-16 16-9 2 2-9z" fill="#F4618C" />
        </svg>
      );
  }
}

export function NotesArt({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.8} viewBox="0 0 150 120" aria-hidden="true">
      <rect x="18" y="22" width="70" height="76" rx="10" fill="#ECE4FF" transform="rotate(-9 53 60)" />
      <rect x="60" y="16" width="70" height="76" rx="10" fill="#FFE2D0" transform="rotate(7 95 54)" />
      <rect x="40" y="30" width="70" height="76" rx="10" fill="#FFF7F7" stroke="#AD1457" strokeWidth="2.5" />
      <path d="M52 50h46M52 62h34M52 74h40" stroke="#AD1457" strokeOpacity=".5" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

/** Opción «Recuerdo» de la hoja de crear: una foto con corazón y una chincheta. */
export function MemoryArt({ size = 84 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
      <g transform="rotate(-7 45 46)">
        <rect x="16" y="12" width="58" height="68" rx="8" fill="#FFF7F7" stroke="#F4618C" strokeOpacity=".35" strokeWidth="2" />
        <rect x="22" y="18" width="46" height="42" rx="5" fill="#FFE4EC" />
        <path d="M33 37c0-6 4.2-9.6 8.7-9.6 3 0 5.2 1.5 6.3 3.6 1.1-2.1 3.3-3.6 6.3-3.6 4.5 0 8.7 3.6 8.7 9.6 0 9.6-15 17.4-15 17.4S33 46.6 33 37z" transform="translate(-3 0)" fill="#F4618C" />
        <path d="M28 70h22" stroke="#AD1457" strokeOpacity=".35" strokeWidth="4" strokeLinecap="round" />
      </g>
      <circle cx="66" cy="14" r="8" fill="#AD1457" />
      <path d="M66 22v8" stroke="#AD1457" strokeWidth="3" strokeLinecap="round" />
      <circle cx="63.5" cy="11.5" r="2.4" fill="#FFD1DB" />
    </svg>
  );
}

/** Opción «Día especial»: calendario con una estrella. */
export function SpecialDayArt({ size = 84 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 90 90" aria-hidden="true">
      <rect x="12" y="18" width="66" height="60" rx="12" fill="#FFF7F7" stroke="#7A5A00" strokeOpacity=".25" strokeWidth="2" />
      <path d="M12 30a12 12 0 0 1 12-12h42a12 12 0 0 1 12 12v6H12z" fill="#FFB98A" />
      <rect x="27" y="10" width="7" height="16" rx="3.5" fill="#9C4416" />
      <rect x="56" y="10" width="7" height="16" rx="3.5" fill="#9C4416" />
      <path d="M45 42l5 10.2 11.2 1.6-8.1 7.9 1.9 11.2L45 67.6l-10 5.3 1.9-11.2-8.1-7.9 11.2-1.6z" fill="#FFD43B" stroke="#B88400" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

export function HeartsArt({ size = 120 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="54" fill="#FFF7F7" />
      <path d="M30 56c0-10 7-16 14.5-16 5 0 8.6 2.5 10.5 6 1.9-3.5 5.5-6 10.5-6C73 40 80 46 80 56c0 16-25 29-25 29S30 72 30 56z" fill="#F4618C" />
      <path d="M58 64c0-8 5.6-12.8 11.6-12.8 4 0 6.9 2 8.4 4.8 1.5-2.8 4.4-4.8 8.4-4.8 6 0 11.6 4.8 11.6 12.8C98 76.8 78 87 78 87S58 76.8 58 64z" fill="#AD1457" />
    </svg>
  );
}
