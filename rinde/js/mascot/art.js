// Rinde — the three companions, drawn in SVG with soft volume.
//   Brote  — a little sprout: care, using everything up, seasonal food
//   Monchi — a curious calico cat (internal key 'mochi', kept for saved data): creativity and enjoying food
//   Oli    — a clever little fox: saving and spotting good opportunities
// mascotSVG(kind, { expr, pose, wear, stage, prop, uid, still, arms, feet, shadow, attrs }) → SVG markup (viewBox 0 0 200 200)

let n = 0;
const P = {
  brote: { body: ['#C4EBA4', '#8FCC69', '#5FA444'], dark: '#4F8E3A', foot: '#5C9A45', arm: '#8CC766', ink: '#23301F', cheek: '#F2A79A', leaf: ['#B2E188', '#5EA443'], vein: '#4C8A36', stem: '#5E9A47' },
  mochi: { body: ['#FFFEF9', '#FBF2E2', '#EDDCC2'], dark: '#D9C3A3', foot: '#F1E3CD', arm: '#F7EBDA', ink: '#2E2622', cheek: '#F5ADA2', patch: ['#F9C892', '#EEA466'], ear: '#F7B6AA', whisker: '#A68F75' },
  oli: { body: ['#FAC293', '#F09A5B', '#DB793B'], dark: '#C0652E', foot: '#7A4A35', arm: '#EE955A', ink: '#2B1E18', cheek: '#F5A091', mask: ['#FFF8EE', '#F8E6D0'], tip: '#5E3626' },
};
export const MASCOTS = {
  oli: {
    name: 'Oli', animal: 'zorro', traits: ['Listo', 'Ahorrador', 'Observador'],
    tagline: 'El que encuentra las buenas oportunidades',
    personality: 'Listo, observador y con buen olfato para las oportunidades.',
    desc: 'Oli se fija en lo que a los demás se les escapa: el precio por kilo, la marca que sale mejor, el mes que vas sobrado. Ahorra sin dejar de disfrutar.',
    focus: ['Te avisa cuando algo sube o baja de precio', 'Encuentra alternativas más baratas en tus tickets', 'Te ayuda a llegar a fin de mes con calma'],
    quote: 'Lo que ya tienes en casa es tu mejor oferta.',
    space: 'El refugio de Oli', color: '#F09A5B', tint: '#FFE9D9',
  },
  mochi: {
    name: 'Monchi', animal: 'gata', she: true, traits: ['Creativa', 'Curiosa', 'Golosa'],
    tagline: 'La que convierte cualquier cosa en un plato rico',
    personality: 'Creativa, curiosa y enamorada de la buena comida.',
    desc: 'Monchi vive para descubrir sabores. Le encanta probar recetas nuevas, improvisar con lo que hay y hacer de cada comida un pequeño momento especial.',
    focus: ['Te propone recetas nuevas para cada día', 'Convierte lo que tienes en ideas ricas', 'Celebra contigo cada plato que cocinas'],
    quote: 'La creatividad no tiene receta.',
    space: 'La cocinita de Monchi', color: '#EEA466', tint: '#FFF1DC',
  },
  brote: {
    name: 'Brote', animal: 'brote', traits: ['Tranquilo', 'Cuidadoso', 'Optimista'],
    tagline: 'El que cuida de que nada se pierda',
    personality: 'Tranquilo, cuidadoso y siempre optimista.',
    desc: 'Brote cree que todo merece una segunda oportunidad. Te ayuda a aprovechar lo que compras, a comer de temporada y a cuidar de tu casa y del planeta, sin agobios.',
    focus: ['Te recuerda lo que conviene usar pronto', 'Te enseña a aprovechar hasta las sobras', 'Te acompaña con calma, a tu ritmo'],
    quote: 'Sigue creciendo, sigue cocinando.',
    space: 'El huerto de Brote', color: '#5FA444', tint: '#E4F6D9',
  },
};
export const MASCOT_ORDER = ['oli', 'mochi', 'brote'];

// ------------------------------------------------------------------ face
function eyes(expr, c, id) {
  const L = 80, R = 120, Y = 112;
  const open = (x, big = 1) => `<g class="m-eye" style="transform-origin:${x}px ${Y}px">
      <ellipse cx="${x}" cy="${Y}" rx="${7.6 * big}" ry="${9.6 * big}" fill="${c.ink}"/>
      <ellipse cx="${x + 2.6 * big}" cy="${Y - 3.6 * big}" rx="${2.9 * big}" ry="${3.2 * big}" fill="#fff"/>
      <circle cx="${x - 2.4 * big}" cy="${Y + 3.4 * big}" r="${1.3 * big}" fill="#fff" opacity=".85"/></g>`;
  const arc = (x, up = true) => `<path d="M${x - 8} ${Y + (up ? 2 : -1)} Q${x} ${Y + (up ? -8 : 7)} ${x + 8} ${Y + (up ? 2 : -1)}" fill="none" stroke="${c.ink}" stroke-width="3.6" stroke-linecap="round"/>`;
  switch (expr) {
    case 'calm': case 'celebrate': case 'joy': return arc(L) + arc(R);
    case 'sleep': return `<path d="M${L - 8} ${Y + 1} Q${L} ${Y + 6} ${L + 8} ${Y + 1}" fill="none" stroke="${c.ink}" stroke-width="3.2" stroke-linecap="round"/><path d="M${R - 8} ${Y + 1} Q${R} ${Y + 6} ${R + 8} ${Y + 1}" fill="none" stroke="${c.ink}" stroke-width="3.2" stroke-linecap="round"/>`;
    case 'wink': case 'cheer': return open(L) + arc(R);
    case 'surprised': return open(L, 1.12) + open(R, 1.12);
    case 'think': return `<g class="m-eye" style="transform-origin:${L}px ${Y}px"><ellipse cx="${L}" cy="${Y}" rx="7.4" ry="9.4" fill="${c.ink}"/><circle cx="${L + 3}" cy="${Y - 5}" r="2.8" fill="#fff"/></g><g class="m-eye" style="transform-origin:${R}px ${Y}px"><ellipse cx="${R}" cy="${Y}" rx="7.4" ry="9.4" fill="${c.ink}"/><circle cx="${R + 3}" cy="${Y - 5}" r="2.8" fill="#fff"/></g>`;
    default: return open(L) + open(R);
  }
}
function mouth(expr, c, kind) {
  const Y = 131;
  if (kind === 'mochi' && (expr === 'calm' || expr === 'curious' || expr === 'cook' || expr === 'wink' || expr === 'think')) {
    return `<path d="M93 ${Y - 1} q3.5 4.5 7 0 q3.5 4.5 7 0" fill="none" stroke="${c.ink}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  switch (expr) {
    case 'surprised': return `<ellipse cx="100" cy="${Y + 3}" rx="5.2" ry="6.4" fill="${c.ink}"/><ellipse cx="100" cy="${Y + 5.5}" rx="3" ry="2.6" fill="#E98A7E"/>`;
    case 'curious': return `<ellipse cx="101" cy="${Y + 2}" rx="3.4" ry="3.8" fill="${c.ink}"/>`;
    case 'think': return `<path d="M93 ${Y + 2} q6 -2 13 1" fill="none" stroke="${c.ink}" stroke-width="2.8" stroke-linecap="round"/>`;
    case 'sleep': return `<ellipse cx="100" cy="${Y + 2}" rx="3.6" ry="2.6" fill="${c.ink}" opacity=".8"/>`;
    case 'celebrate': case 'cheer': return `<path d="M88 ${Y - 2} Q100 ${Y + 17} 112 ${Y - 2} Z" fill="${c.ink}"/><path d="M93 ${Y + 6} Q100 ${Y + 12} 107 ${Y + 6} Q100 ${Y + 3} 93 ${Y + 6}Z" fill="#E98A7E"/>`;
    case 'calm': return `<path d="M93 ${Y} Q100 ${Y + 6} 107 ${Y}" fill="none" stroke="${c.ink}" stroke-width="2.8" stroke-linecap="round"/>`;
    default: return `<path d="M88.5 ${Y - 2} Q100 ${Y - 3.5} 111.5 ${Y - 2} Q110.5 ${Y + 12.5} 100 ${Y + 12.5} Q89.5 ${Y + 12.5} 88.5 ${Y - 2}Z" fill="${c.ink}"/><path d="M93.5 ${Y + 7.5} Q100 ${Y + 2.5} 106.5 ${Y + 7.5} Q104.5 ${Y + 12.2} 100 ${Y + 12.2} Q95.5 ${Y + 12.2} 93.5 ${Y + 7.5}Z" fill="#F2857A"/>`;
  }
}
const cheeks = (c) => `<ellipse cx="67" cy="126" rx="10" ry="6.4" fill="${c.cheek}" opacity=".72"/><ellipse cx="133" cy="126" rx="10" ry="6.4" fill="${c.cheek}" opacity=".72"/>`;

// ------------------------------------------------------------------ limbs
function arms(pose, c, g) {
  const arm = (x, y, rot, cls = '') => `<g class="${cls}" style="transform-origin:${x}px ${y}px;transform:rotate(${rot}deg)"><rect x="${x - 8}" y="${y - 6}" width="16" height="30" rx="8" fill="url(#${g}a)"/></g>`;
  switch (pose) {
    case 'wave': return arm(44, 128, 28) + arm(156, 124, -150, 'm-wave');
    case 'cheer': return arm(46, 120, 150) + arm(154, 120, -150);
    case 'think': return arm(44, 128, 28) + `<g style="transform-origin:150px 132px;transform:rotate(-205deg)"><rect x="142" y="126" width="16" height="30" rx="8" fill="url(#${g}a)"/></g>`;
    case 'hold': return arm(46, 132, -30) + arm(154, 132, 30);
    default: return arm(44, 130, 24) + arm(156, 130, -24);
  }
}
const feet = (c) => `<ellipse cx="80" cy="176" rx="14" ry="7.5" fill="${c.foot}"/><ellipse cx="120" cy="176" rx="14" ry="7.5" fill="${c.foot}"/>`;

// ------------------------------------------------------------------ bodies
function brote(c, g, stage) {
  const leaves = [
    `<path d="M100 54 C99 44 99 38 101 30" stroke="${c.stem}" stroke-width="4.4" fill="none" stroke-linecap="round"/>`,
    `<g class="m-leaf-l" style="transform-origin:100px 34px"><path d="M100 34 C88 18 68 20 63 29 C70 41 90 43 100 34Z" fill="url(#${g}l)"/><path d="M98 34 C88 30 77 28 68 29" stroke="${c.vein}" stroke-width="1.7" fill="none" opacity=".55" stroke-linecap="round"/></g>`,
    `<g class="m-leaf-r" style="transform-origin:101px 30px"><path d="M101 30 C108 12 130 10 137 18 C132 31 112 37 101 30Z" fill="url(#${g}l)"/><path d="M103 29 C112 24 123 20 132 19" stroke="${c.vein}" stroke-width="1.7" fill="none" opacity=".55" stroke-linecap="round"/></g>`,
  ];
  if (stage >= 2) leaves.push(`<g class="m-leaf-l" style="transform-origin:100px 42px"><path d="M100 44 C92 40 84 44 82 48 C88 52 96 50 100 44Z" fill="url(#${g}l)"/></g>`);
  if (stage >= 3) leaves.push(`<g class="m-bud"><circle cx="101" cy="22" r="7.5" fill="#EFA99B"/><circle cx="101" cy="22" r="3.4" fill="#F6D88E"/></g>`);
  if (stage >= 4) leaves.push(`<g><circle cx="93" cy="19" r="5" fill="#F3B9AD"/><circle cx="109" cy="19" r="5" fill="#F3B9AD"/><circle cx="101" cy="12" r="5" fill="#F3B9AD"/><circle cx="101" cy="26" r="5" fill="#F3B9AD"/><circle cx="101" cy="19" r="4" fill="#F6D88E"/></g>`);
  return `<g class="m-sprout">${leaves.join('')}</g>
    <path d="M100 50 C142 50 162 88 162 124 C162 160 134 178 100 178 C66 178 38 160 38 124 C38 88 58 50 100 50Z" fill="url(#${g}b)"/>
    <ellipse cx="100" cy="150" rx="38" ry="22" fill="#fff" opacity=".12"/><ellipse cx="74" cy="78" rx="16" ry="9" fill="#fff" opacity=".22" transform="rotate(-28 74 78)"/>`;
}
function mochi(c, g, stage) {
  return `<g class="m-tail" style="transform-origin:150px 160px"><path d="M146 162 C176 160 184 126 168 112 C162 108 156 114 162 120 C170 130 164 150 144 152Z" fill="url(#${g}b)"/><path d="M166 113 C162 109 157 113 160 118 C164 116 167 117 168 120 C170 117 169 114 166 113Z" fill="${c.patch[1]}"/></g>
    <path d="M58 76 L54 38 C54 34 58 32 61 35 L88 58Z" fill="url(#${g}b)"/><path d="M62 64 L60 44 L78 58Z" fill="${c.ear}"/>
    <path d="M142 76 L146 38 C146 34 142 32 139 35 L112 58Z" fill="${c.patch[0]}"/><path d="M138 64 L140 44 L122 58Z" fill="${c.ear}"/>
    <path d="M100 54 C144 54 164 90 164 126 C164 162 136 178 100 178 C64 178 36 162 36 126 C36 90 56 54 100 54Z" fill="url(#${g}b)"/>
    <path d="M118 57 C138 60 154 74 160 92 C146 92 130 86 122 74 C118 68 116 62 118 57Z" fill="url(#${g}p)" opacity=".95"/>
    <g stroke="${c.whisker}" stroke-width="1.6" stroke-linecap="round" opacity=".75"><path d="M60 124 L46 121"/><path d="M60 130 L46 132"/><path d="M140 124 L154 121"/><path d="M140 130 L154 132"/></g>
    <path d="M96.5 123.5 h7 l-3.5 3.6z" fill="#D98C7E" stroke="#D98C7E" stroke-width="2" stroke-linejoin="round"/>
    ${stage >= 3 ? `<path d="M76 154 C88 162 112 162 124 154 L120 166 C108 170 92 170 80 166Z" fill="#E5A59A"/><circle cx="100" cy="166" r="4" fill="#F6D88E"/>` : ''}`;
}
function oli(c, g, stage) {
  return `<g class="m-tail" style="transform-origin:148px 160px"><path d="M140 166 C186 170 196 120 172 96 C166 90 156 94 160 102 C172 124 166 146 138 150Z" fill="url(#${g}b)"/><path d="M172 96 C166 90 156 94 160 102 C164 108 170 108 176 104 C176 101 175 98 172 96Z" fill="${c.mask[0]}"/></g>
    <path d="M60 82 L50 34 C50 30 54 28 57 31 L92 60Z" fill="url(#${g}b)"/><path d="M54 42 L51 32 C52 29 55 29 57 31 L66 40 Z" fill="${c.tip}"/><path d="M64 70 L58 44 L80 60Z" fill="${c.mask[1]}"/>
    <path d="M140 82 L150 34 C150 30 146 28 143 31 L108 60Z" fill="url(#${g}b)"/><path d="M146 42 L149 32 C148 29 145 29 143 31 L134 40 Z" fill="${c.tip}"/><path d="M136 70 L142 44 L120 60Z" fill="${c.mask[1]}"/>
    <path d="M100 56 C144 56 164 92 164 128 C164 162 136 178 100 178 C64 178 36 162 36 128 C36 92 56 56 100 56Z" fill="url(#${g}b)"/>
    <path d="M100 116 C122 110 146 118 150 134 C150 160 128 176 100 176 C72 176 50 160 50 134 C54 118 78 110 100 116Z" fill="url(#${g}m)"/>
    <ellipse cx="100" cy="124" rx="5.4" ry="3.9" fill="${c.tip}"/><ellipse cx="98.6" cy="122.8" rx="1.6" ry="1" fill="#fff" opacity=".6"/>
    ${stage >= 3 ? `<path d="M64 150 C80 160 120 160 136 150 L138 160 C120 170 80 170 62 160Z" fill="#45B07A"/><path d="M126 156 l10 18 l6 -3 l-8 -16z" fill="#2E9A63"/>` : ''}`;
}

// ------------------------------------------------------------------ wearables
function wear(kind, items, g) {
  const out = [];
  const top = kind === 'brote' ? 52 : 56;
  if (items.includes('bufanda')) out.push(`<path d="M58 146 C80 158 120 158 142 146 L144 158 C122 170 78 170 56 158Z" fill="#C9665A"/><path d="M58 146 C80 158 120 158 142 146" stroke="#E5A59A" stroke-width="3" fill="none" stroke-dasharray="2 6" opacity=".9"/><path d="M118 160 l6 24 l10 -2 l-4 -24z" fill="#B95A4F"/><path d="M120 178 h14" stroke="#E5A59A" stroke-width="2"/>`);
  if (items.includes('delantal')) out.push(`<path d="M70 140 h60 v30 c0 6 -6 10 -12 10 h-36 c-6 0 -12 -4 -12 -10z" fill="#FFFDF8" opacity=".96"/><rect x="88" y="152" width="24" height="12" rx="4" fill="#E7CDA8"/><path d="M70 140 C76 132 84 128 92 126 M130 140 C124 132 116 128 108 126" stroke="#FFFDF8" stroke-width="4" fill="none"/>`);
  if (items.includes('pajarita')) out.push(`<path d="M100 150 l-16 -8 v16z M100 150 l16 -8 v16z" fill="#C9665A"/><circle cx="100" cy="150" r="4.2" fill="#B95A4F"/>`);
  if (items.includes('gafas')) out.push(`<g fill="none" stroke="#3B3430" stroke-width="2.6"><circle cx="80" cy="112" r="13"/><circle cx="120" cy="112" r="13"/><path d="M93 110 q7 -5 14 0"/></g><circle cx="80" cy="112" r="12" fill="#fff" opacity=".12"/><circle cx="120" cy="112" r="12" fill="#fff" opacity=".12"/>`);
  if (items.includes('gorro-chef')) out.push(`<g transform="translate(${kind === 'brote' ? -20 : 0} ${kind === 'brote' ? 8 : 4}) rotate(${kind === 'brote' ? -14 : 0} 100 ${top})"><path d="M72 ${top - 2} C58 ${top - 8} 60 ${top - 32} 78 ${top - 32} C80 ${top - 46} 120 ${top - 46} 122 ${top - 32} C140 ${top - 32} 142 ${top - 8} 128 ${top - 2}Z" fill="#FFFFFF" stroke="#DCD1BF" stroke-width="2.2"/><path d="M86 ${top - 22} q6 -6 14 -2 M104 ${top - 26} q8 -4 14 2" stroke="#EEE7DB" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="74" y="${top - 6}" width="52" height="15" rx="5" fill="#F4EEE4" stroke="#DCD1BF" stroke-width="2"/><path d="M84 ${top - 4} v11 M100 ${top - 4} v11 M116 ${top - 4} v11" stroke="#E4DACB" stroke-width="2"/></g>`);
  if (items.includes('gorro-lana')) out.push(`<g transform="translate(${kind === 'brote' ? 16 : 0} 0) rotate(${kind === 'brote' ? 10 : 0} 100 ${top})"><path d="M66 ${top + 8} C66 ${top - 30} 134 ${top - 30} 134 ${top + 8}Z" fill="#78947A"/><rect x="62" y="${top + 2}" width="76" height="13" rx="6.5" fill="#5F7A62"/><circle cx="100" cy="${top - 26}" r="9" fill="#E7CDA8"/></g>`);
  if (items.includes('corona')) out.push(`<g>${[70, 84, 100, 116, 130].map((x, i) => `<circle cx="${x}" cy="${top + 10 - (i === 2 ? 6 : i % 2 ? 3 : 0)}" r="6" fill="${['#F3B9AD', '#F6D88E', '#EFA99B', '#F6D88E', '#F3B9AD'][i]}"/><circle cx="${x}" cy="${top + 10 - (i === 2 ? 6 : i % 2 ? 3 : 0)}" r="2.2" fill="#fff" opacity=".8"/>`).join('')}<path d="M64 ${top + 14} Q100 ${top + 2} 136 ${top + 14}" stroke="#7FA66A" stroke-width="3" fill="none"/></g>`);
  if (items.includes('gorro-dormir')) out.push(`<g transform="rotate(${kind === 'brote' ? 14 : -6} 100 ${top})"><path d="M66 ${top + 10} C70 ${top - 20} 120 ${top - 40} 150 ${top - 14} C140 ${top - 8} 132 ${top - 6} 134 ${top + 10}Z" fill="#9DB4CF"/><rect x="62" y="${top + 4}" width="76" height="12" rx="6" fill="#F4EFE6"/><circle cx="152" cy="${top - 12}" r="8" fill="#F4EFE6"/></g>`);
  return out.join('');
}
function propSvg(prop) {
  switch (prop) {
    case 'cuchara': return `<g transform="rotate(-20 158 112)"><rect x="155" y="104" width="6" height="40" rx="3" fill="#C89B6D"/><ellipse cx="158" cy="98" rx="9" ry="12" fill="#D6AC7E"/></g>`;
    case 'hoja': return `<path d="M150 104 C152 86 170 80 178 86 C176 100 162 108 150 104Z" fill="#8DB878"/><path d="M152 103 C160 96 168 90 176 87" stroke="#6E9A58" stroke-width="1.5" fill="none"/>`;
    case 'moneda': return `<circle cx="160" cy="104" r="13" fill="#F1C764"/><circle cx="160" cy="104" r="9.5" fill="none" stroke="#D9A93E" stroke-width="2"/><path d="M162 98 a6 6 0 1 0 0 12 M154 103 h7 M154 106 h7" stroke="#B9862A" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    case 'estrella': return `<path d="M160 88 l4.7 9.5 10.5 1.5 -7.6 7.4 1.8 10.4 -9.4 -4.9 -9.4 4.9 1.8 -10.4 -7.6 -7.4 10.5 -1.5z" fill="#F6D88E" stroke="#E9B949" stroke-width="1.5" stroke-linejoin="round"/>`;
    default: return '';
  }
}

/** Main entry */
export function mascotSVG(kind = 'brote', o = {}) {
  const k = P[kind] ? kind : 'brote';
  const c = P[k];
  const g = (o.uid || 'm' + (++n)) + k;
  const expr = o.expr || 'happy';
  const pose = o.pose || (expr === 'celebrate' || expr === 'cheer' ? 'cheer' : expr === 'think' ? 'think' : 'idle');
  const showArms = o.arms !== false, showFeet = o.feet !== false, showShadow = o.shadow !== false;
  const stage = o.stage || 1;
  const body = k === 'brote' ? brote(c, g, stage) : k === 'mochi' ? mochi(c, g, stage) : oli(c, g, stage);
  const sparkles = expr === 'celebrate' ? `<g class="m-spark"><path d="M34 60 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" fill="#F6D88E"/><path d="M164 50 l2.4 5.6 5.6 2.4 -5.6 2.4 -2.4 5.6 -2.4 -5.6 -5.6 -2.4 5.6 -2.4z" fill="#E5A59A"/><circle cx="150" cy="84" r="3" fill="#B9D3B2"/><circle cx="48" cy="92" r="2.5" fill="#E5A59A"/></g>` : '';
  const zzz = expr === 'sleep' ? `<g class="m-z" fill="#8C9A90" font-family="Bricolage Grotesque, system-ui, sans-serif" font-weight="700"><text x="146" y="70" font-size="16">z</text><text x="160" y="54" font-size="12">z</text></g>` : '';
  return `<svg viewBox="0 0 200 200" class="mascot m-${k} e-${expr}${o.still ? ' still' : ''}${o.cls ? ' ' + o.cls : ''}" ${o.attrs || ''} role="img" aria-label="${MASCOTS[k].name}" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="${g}b" cx="38%" cy="30%" r="78%"><stop offset="0" stop-color="${c.body[0]}"/><stop offset=".55" stop-color="${c.body[1]}"/><stop offset="1" stop-color="${c.body[2]}"/></radialGradient>
    <radialGradient id="${g}a" cx="35%" cy="25%" r="90%"><stop offset="0" stop-color="${c.body[0]}"/><stop offset="1" stop-color="${c.arm}"/></radialGradient>
    <linearGradient id="${g}l" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${(c.leaf || ['#B2E188'])[0]}"/><stop offset="1" stop-color="${(c.leaf || ['', '#5EA443'])[1]}"/></linearGradient>
    ${c.patch ? `<linearGradient id="${g}p" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.patch[0]}"/><stop offset="1" stop-color="${c.patch[1]}"/></linearGradient>` : ''}
    ${c.mask ? `<radialGradient id="${g}m" cx="50%" cy="30%" r="80%"><stop offset="0" stop-color="${c.mask[0]}"/><stop offset="1" stop-color="${c.mask[1]}"/></radialGradient>` : ''}
  </defs>
  ${showShadow ? `<ellipse cx="100" cy="184" rx="52" ry="7" fill="#1B3426" opacity=".10" class="m-shadow"/>` : ''}
  <g class="m-body">
    ${showFeet ? feet(c) : ''}
    ${body}
    ${showArms ? arms(pose, c, g) : ''}
    <g class="m-face">${cheeks(c)}${eyes(expr, c, g)}${mouth(expr, c, k)}</g>
    ${wear(k, o.wear || [], g)}
    ${propSvg(o.prop)}
  </g>
  ${sparkles}${zzz}
</svg>`;
}
export const stageFor = (level) => (level >= 8 ? 4 : level >= 5 ? 3 : level >= 3 ? 2 : 1);
