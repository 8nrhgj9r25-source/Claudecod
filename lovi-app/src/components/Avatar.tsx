// Avatares ilustrados propios generados a partir de una semilla, o foto privada si la persona sube una.
import { useFileUrl } from '../data/hooks';
import type { Profile } from '../data/types';

const BGS = ['#FFE2D0', '#ECE4FF', '#D7F4E6', '#FFE4EC', '#FFF3C4', '#FFD1DB'];
const SKINS = ['#F9D6C1', '#EDB99A', '#D19A77', '#A8714F', '#7A4E35', '#F3C9A9'];
const HAIRS = ['#3B2219', '#6B3E26', '#A8643A', '#D9A55B', '#1F1A1C', '#8E2C48'];
const SHIRTS = ['#AD1457', '#F4618C', '#5A3CB0', '#1F6B4A', '#9C4416', '#49182B'];

export function avatarParts(seed: number) {
  const s = Math.abs(Math.floor(seed)) || 1;
  const pick = <T,>(arr: T[], k: number) => arr[Math.floor(s / k) % arr.length];
  return {
    bg: pick(BGS, 1),
    skin: pick(SKINS, 7),
    hair: pick(HAIRS, 43),
    shirt: pick(SHIRTS, 251),
    style: Math.floor(s / 1531) % 6,
    blush: Math.floor(s / 9187) % 2 === 0,
  };
}

function HairBack({ style, color }: { style: number; color: string }) {
  if (style === 1) return <path d="M24 74c-2-24 6-44 26-44s28 20 26 44c-6 4-12 2-14-4H38c-2 6-8 8-14 4z" fill={color} />;
  if (style === 4) return <path d="M26 62c-3-20 6-34 24-34s27 14 24 34c-2 10-6 16-8 18H34c-2-2-6-8-8-18z" fill={color} />;
  return null;
}

function HairFront({ style, color }: { style: number; color: string }) {
  switch (style) {
    case 0:
      return <path d="M31 44c0-11 8-17 19-17s19 6 19 17c-6-6-14-8-23-6-6 1-10 3-15 6z" fill={color} />;
    case 1:
      return <path d="M30 46c0-12 9-19 20-19s20 7 20 19c-4-3-8-9-10-12-5 6-15 10-30 12z" fill={color} />;
    case 2:
      return (
        <g fill={color}>
          <circle cx="36" cy="33" r="7" />
          <circle cx="45" cy="28" r="7.5" />
          <circle cx="55" cy="28" r="7.5" />
          <circle cx="64" cy="33" r="7" />
          <circle cx="68" cy="41" r="5.5" />
          <circle cx="32" cy="41" r="5.5" />
        </g>
      );
    case 3:
      return <path d="M32 40c2-9 9-13 18-13 10 0 17 5 18 13-8-3-12-6-14-9-3 5-10 8-22 9z" fill={color} />;
    case 4:
      return <path d="M30 47c-1-13 8-21 20-21s21 8 20 21c-3-7-10-11-20-11s-17 4-20 11z" fill={color} />;
    default:
      return (
        <g fill={color}>
          <path d="M31 42c1-10 9-15 19-15s18 5 19 15c-12-5-26-5-38 0z" />
          <circle cx="50" cy="20" r="7" />
        </g>
      );
  }
}

export function AvatarArt({ seed, size = 56, ring }: { seed: number; size?: number; ring?: string }) {
  const p = avatarParts(seed);
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ display: 'block' }}>
      <defs>
        <clipPath id={`av-${seed}`}>
          <circle cx="50" cy="50" r="50" />
        </clipPath>
      </defs>
      <g clipPath={`url(#av-${seed})`}>
        <rect width="100" height="100" fill={p.bg} />
        <HairBack style={p.style} color={p.hair} />
        <path d="M18 100c2-16 15-25 32-25s30 9 32 25z" fill={p.shirt} />
        <rect x="43" y="60" width="14" height="16" rx="6" fill={p.skin} />
        <ellipse cx="50" cy="48" rx="19" ry="21" fill={p.skin} />
        <HairFront style={p.style} color={p.hair} />
        <circle cx="43" cy="49" r="2.2" fill="#49182B" />
        <circle cx="57" cy="49" r="2.2" fill="#49182B" />
        {p.blush && (
          <>
            <ellipse cx="38" cy="56" rx="3.6" ry="2.2" fill="#FF8FAE" opacity=".7" />
            <ellipse cx="62" cy="56" rx="3.6" ry="2.2" fill="#FF8FAE" opacity=".7" />
          </>
        )}
        <path d="M44.5 57.5c3 3 8 3 11 0" stroke="#49182B" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </g>
      {ring && <circle cx="50" cy="50" r="48" fill="none" stroke={ring} strokeWidth="4" />}
    </svg>
  );
}

export function Avatar({ profile, size = 56, ring }: { profile: Pick<Profile, 'avatarSeed' | 'avatarPath' | 'displayName'>; size?: number; ring?: string }) {
  const photo = useFileUrl(profile.avatarPath, 'avatares');
  if (profile.avatarPath && photo.data) {
    return (
      <img
        src={photo.data}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size, borderRadius: '50%', objectFit: 'cover', boxShadow: ring ? `0 0 0 3px ${ring}` : undefined }}
      />
    );
  }
  return <AvatarArt seed={profile.avatarSeed} size={size} ring={ring} />;
}

export function SilhouetteAvatar({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true" style={{ display: 'block' }}>
      <circle cx="50" cy="50" r="48" fill="rgba(255,247,247,.55)" stroke="rgba(173,20,87,.45)" strokeWidth="3" strokeDasharray="7 7" />
      <circle cx="50" cy="42" r="14" fill="rgba(173,20,87,.22)" />
      <path d="M24 82c3-14 13-21 26-21s23 7 26 21" fill="rgba(173,20,87,.22)" />
    </svg>
  );
}
