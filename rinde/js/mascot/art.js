// Rinde — the three companions, drawn flat in the "Huerto vivo" style with one shared face system.
//   Oli    — a clever fox with a mint scarf: saving and spotting good opportunities
//   Monchi — a calico cat (internal key 'mochi', kept for saved data): creativity and enjoying food
//   Brote  — a little sprout: care, using everything up, growing with you
// mascotSVG(kind, { expr, pose, wear, stage, prop, uid, still, arms, feet, shadow, attrs, cls }) → SVG markup (viewBox 0 0 200 200)
// Expressions: happy, wink, surprised, joy, celebrate, cheer, calm, think, curious, cook, sleep
// (also the design names feliz, guino, sorpresa, risa, calma, pensando).

export const MASCOTS = {
  oli: {
    name: 'Oli', animal: 'zorro', traits: ['Listo', 'Ahorrador', 'Observador'],
    tagline: 'El que encuentra las buenas oportunidades',
    personality: 'Listo, observador y con buen olfato para las oportunidades.',
    desc: 'Oli se fija en lo que a los demás se les escapa: el precio por kilo, la marca que sale mejor, el mes que vas sobrado. Ahorra sin dejar de disfrutar.',
    focus: ['Te avisa cuando algo sube o baja de precio', 'Encuentra alternativas más baratas en tus tickets', 'Te ayuda a llegar a fin de mes con calma'],
    quote: 'Lo que ya tienes en casa es tu mejor oferta.',
    space: 'El refugio de Oli', color: '#F08A3C', tint: '#FFF9C8', stage: 'lemon',
  },
  mochi: {
    name: 'Monchi', animal: 'gata', she: true, traits: ['Creativa', 'Curiosa', 'Golosa'],
    tagline: 'La que convierte cualquier cosa en un plato rico',
    personality: 'Creativa, curiosa y enamorada de la buena comida.',
    desc: 'Monchi vive para descubrir sabores. Le encanta probar recetas nuevas, improvisar con lo que hay y hacer de cada comida un pequeño momento especial.',
    focus: ['Te propone recetas nuevas para cada día', 'Convierte lo que tienes en ideas ricas', 'Celebra contigo cada plato que cocinas'],
    quote: 'La creatividad no tiene receta.',
    space: 'La cocinita de Monchi', color: '#F2A35E', tint: '#FDE8E1', stage: 'blush',
  },
  brote: {
    name: 'Brote', animal: 'brote', traits: ['Tranquilo', 'Cuidadoso', 'Optimista'],
    tagline: 'El que cuida de que nada se pierda',
    personality: 'Tranquilo, cuidadoso y siempre optimista.',
    desc: 'Brote cree que todo merece una segunda oportunidad. Te ayuda a aprovechar lo que compras, a comer de temporada y a cuidar de tu casa y del planeta, sin agobios.',
    focus: ['Te recuerda lo que conviene usar pronto', 'Te enseña a aprovechar hasta las sobras', 'Te acompaña con calma, a tu ritmo'],
    quote: 'Sigue creciendo, sigue cocinando.',
    space: 'El huerto de Brote', color: '#4FA75F', tint: '#C6EED6', stage: 'tea',
  },
};
export const MASCOT_ORDER = ['oli', 'mochi', 'brote'];

const INK = '#1D2B24';
const r1 = (v) => Math.round(v * 10) / 10;

// ------------------------------------------------------------------ face
// eye spacing (ex) and height (ey), brow height (by), mouth top (my), nose tip (nose), blush position and colour
const FACE = {
  oli: { ex: 22, ey: 93, by: 79, my: 121, nose: 116.5, bx: 39, bY: 116, brow: '#6B3A26', blush: '#FF8E7C', blushO: 0.42 },
  mochi: { ex: 20, ey: 100, by: 85, my: 121, nose: 116.6, bx: 36, bY: 117, brow: '#4B3A33', blush: '#FF8E7C', blushO: 0.42 },
  brote: { ex: 18, ey: 124, by: 110, my: 141, nose: 0, bx: 33, bY: 138, brow: '#2F7A43', blush: '#FFA394', blushO: 0.75 },
};
// eyes: [shape, scale, dx, dy] · brows: [lift, tilt] · m: mouth
const EXPR = {
  happy: { l: ['open'], r: ['open'], bl: [0], br: [0], m: 'open' },
  wink: { l: ['open'], r: ['happy'], bl: [4], br: [-1], m: 'smirk' },
  surprised: { l: ['open', 1.14], r: ['open', 1.14], bl: [7], br: [7], m: 'oh' },
  joy: { l: ['happy'], r: ['happy'], bl: [4], br: [4], m: 'big' },
  calm: { l: ['calm'], r: ['calm'], bl: [-1], br: [-1], m: 'soft' },
  think: { l: ['open', 1, 2.2, -2.4], r: ['open', 1, 2.2, -2.4], bl: [0], br: [6, -2], m: 'side' },
  curious: { l: ['open', 1.06, 1.4, -1.6], r: ['open', 1.06, 1.4, -1.6], bl: [5], br: [3], m: 'small' },
  cook: { l: ['open'], r: ['open'], bl: [2], br: [2], m: 'soft' },
  sleep: { l: ['calm'], r: ['calm'], bl: [-2], br: [-2], m: 'tiny' },
};
EXPR.celebrate = EXPR.joy;
EXPR.cheer = { ...EXPR.joy, bl: [5], br: [5] };
Object.assign(EXPR, { feliz: EXPR.happy, guino: EXPR.wink, sorpresa: EXPR.surprised, risa: EXPR.joy, calma: EXPR.calm, pensando: EXPR.think });

function face(k, expr) {
  const F = FACE[k], X = EXPR[expr] || EXPR.happy, my = F.my;
  const eye = (side, [shape, s = 1, dx = 0, dy = 0]) => {
    const cx = 100 + side * F.ex, cy = F.ey;
    if (shape === 'happy') return `<path d="M${cx - 7.5} ${cy + 3}Q${cx} ${cy - 7} ${cx + 7.5} ${cy + 3}" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/>`;
    if (shape === 'calm') return `<path d="M${cx - 7.5} ${cy}Q${cx} ${cy + 6.5} ${cx + 7.5} ${cy}" fill="none" stroke="${INK}" stroke-width="4.6" stroke-linecap="round"/>`;
    const x = cx + dx, y = cy + dy;
    return `<g class="m-eye" style="transform-origin:${x}px ${y}px"><ellipse cx="${x}" cy="${y}" rx="${r1(6.6 * s)}" ry="${r1(8.6 * s)}" fill="${INK}"/><circle cx="${r1(x + 2.2 * s)}" cy="${r1(y - 3.4 * s)}" r="2.6" fill="#fff"/><circle cx="${r1(x - 2 * s)}" cy="${r1(y + 3.4 * s)}" r="1.2" fill="#fff"/></g>`;
  };
  const brow = (side, [lift = 0, tilt = 0]) => {
    const cx = 100 + side * F.ex;
    return `<path d="M${cx - 7} ${F.by - lift + tilt}Q${cx} ${F.by - lift - 5} ${cx + 7} ${F.by - lift - tilt}" fill="none" stroke="${F.brow}" stroke-width="4" stroke-linecap="round"/>`;
  };
  const line = (d, w) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const hole = (cy, rx, ry, w) => `<ellipse cx="100" cy="${cy}" rx="${rx}" ry="${ry}" fill="#7A3027" stroke="${INK}" stroke-width="${w}"/>`;
  const M = {
    open: { top: my, svg: `<path d="M90 ${my - 1}Q100 ${my + 1.5} 110 ${my - 1}Q109.5 ${my + 12} 100 ${my + 13}Q90.5 ${my + 12} 90 ${my - 1}Z" fill="#7A3027" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M94 ${my + 8.5}Q100 ${my + 4} 106 ${my + 8.5}Q104.5 ${my + 12.3} 100 ${my + 12.6}Q95.5 ${my + 12.3} 94 ${my + 8.5}Z" fill="#FF8A7A"/>` },
    big: { top: my - 0.5, svg: `<path d="M87.5 ${my - 2}Q100 ${my + 1} 112.5 ${my - 2}Q112 ${my + 15} 100 ${my + 16.5}Q88 ${my + 15} 87.5 ${my - 2}Z" fill="#7A3027" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M92.5 ${my + 10.5}Q100 ${my + 5} 107.5 ${my + 10.5}Q105.5 ${my + 15.6} 100 ${my + 16}Q94.5 ${my + 15.6} 92.5 ${my + 10.5}Z" fill="#FF8A7A"/>` },
    soft: { top: my + 4.5, svg: line(`M92 ${my + 1}Q100 ${my + 8} 108 ${my + 1}`, 3.6) },
    cat: { top: my + 1, svg: line(`M91 ${my + 1}Q95.5 ${my + 7} 100 ${my + 1}Q104.5 ${my + 7} 109 ${my + 1}`, 3.2) },
    smirk: { top: my + 4.5, svg: line(`M91 ${my + 2}Q101 ${my + 8} 110 ${my - 2}`, 3.6) },
    side: { top: my + 3.6, svg: line(`M94 ${my + 3}Q102 ${my + 5} 108 ${my + 1}`, 3.6) },
    oh: { top: my, svg: hole(my + 5, 4.6, 5.6, 3) },
    small: { top: my + 0.5, svg: hole(my + 4, 3.4, 4.2, 2.6) },
    tiny: { top: my + 1, svg: hole(my + 3, 3.2, 2.2, 2.4) },
  };
  const mo = M[k === 'mochi' && X.m === 'soft' ? 'cat' : X.m] || M.open;
  return `<ellipse cx="${100 - F.bx}" cy="${F.bY}" rx="8.5" ry="4.8" fill="${F.blush}" opacity="${F.blushO}"/><ellipse cx="${100 + F.bx}" cy="${F.bY}" rx="8.5" ry="4.8" fill="${F.blush}" opacity="${F.blushO}"/>
    ${brow(-1, X.bl)}${brow(1, X.br)}${eye(-1, X.l)}${eye(1, X.r)}
    ${F.nose ? `<path d="M100 ${F.nose}L100 ${mo.top}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>` : ''}${mo.svg}`;
}

// ------------------------------------------------------------------ bodies
function oli(o) {
  return `<g class="m-tail" style="transform-origin:124px 168px"><path d="M120 178C150 196 192 182 189 148C188 136 182 126 172 120C176 136 166 154 146 160C136 163 128 164 120 164Z" fill="#F08A3C"/><path d="M189 148C188 136 182 126 172 120C174 128 173 136 170 142C176 146 183 148 189 148Z" fill="#FFF3E3"/></g>
    <path d="M70 186C63 168 64 148 76 134L124 134C136 148 137 168 130 186Z" fill="#F08A3C"/>
    <path d="M70 186C64 176 66 162 76 158C80 168 80 178 78 186Z" fill="#E07A2E"/><path d="M130 186C136 176 134 162 124 158C120 168 120 178 122 186Z" fill="#E07A2E"/>
    <path d="M86 136C80 152 82 172 89 186L111 186C118 172 120 152 114 136Z" fill="#FFF3E3"/>
    ${o.feet ? `<ellipse cx="87" cy="186" rx="12" ry="6.5" fill="#7A4128"/><ellipse cx="113" cy="186" rx="12" ry="6.5" fill="#7A4128"/>` : ''}
    <path d="M62 132C82 146 118 146 138 132L141 143C120 159 80 159 59 143Z" fill="#8ED3AC"/><path d="M61 138C82 153 118 153 139 138" fill="none" stroke="#5FB987" stroke-width="2.6"/><path d="M112 149L124 172L111 174L104 152Z" fill="#7CCB9F"/>
    <path d="M52 80L43 26C42 19 48 16 53 20L92 56Z" fill="#F08A3C"/><path d="M148 80L157 26C158 19 152 16 147 20L108 56Z" fill="#F08A3C"/>
    <path d="M58 72L52 33L82 57Z" fill="#FFE0C4"/><path d="M142 72L148 33L118 57Z" fill="#FFE0C4"/>
    <path d="M44 32L43 26C42 19 48 16 53 20L66 32Z" fill="#6B3A26"/><path d="M156 32L157 26C158 19 152 16 147 20L134 32Z" fill="#6B3A26"/>
    <path d="M100 48C134 48 156 70 158 98L171 114C159 118 151 128 139 132C127 140 113 142 100 142C87 142 73 140 61 132C49 128 41 118 29 114L42 98C44 70 66 48 100 48Z" fill="#F08A3C"/>
    <path d="M100 97C111 105 129 109 151 111L169 115C158 119 151 128 139 132C127 140 113 142 100 142C87 142 73 140 61 132C49 128 42 119 31 115L49 111C71 109 89 105 100 97Z" fill="#FFF3E3"/>
    <path d="M92 109C92 105.5 108 105.5 108 109C108 113 103 116.5 100 116.5C97 116.5 92 113 92 109Z" fill="${INK}"/><ellipse cx="97" cy="108.4" rx="2.6" ry="1.3" fill="#fff" opacity=".55"/>`;
}
function mochi(o) {
  return `<g class="m-tail" style="transform-origin:130px 176px"><path d="M128 184C157 190 178 172 173 148C170 133 157 127 150 135C160 141 162 155 155 163C147 171 137 171 127 169Z" fill="#F2A35E"/><path d="M173 148C170 133 157 127 150 135C156 137 160 141 163 146C166 149 170 150 173 148Z" fill="#4B3A33"/></g>
    <path d="M66 188C58 170 60 148 74 136L126 136C140 148 142 170 134 188Z" fill="#FFF8EE"/><path d="M126 136C140 148 142 170 134 188L123 188C129 170 128 152 119 138Z" fill="#F1E5D5"/>
    <path d="M64 162C63 150 70 142 80 142C84 152 82 164 74 170C69 170 65 167 64 162Z" fill="#F2A35E"/>
    ${o.feet ? `<ellipse cx="87" cy="188" rx="12" ry="6.5" fill="#fff" stroke="#E6D6C3" stroke-width="1.6"/><ellipse cx="113" cy="188" rx="12" ry="6.5" fill="#fff" stroke="#E6D6C3" stroke-width="1.6"/>` : ''}
    <path d="M64 133C84 146 116 146 136 133L133 145C119 154 108 160 100 170C92 160 81 154 67 145Z" fill="#F7D65A"/><circle cx="84" cy="148" r="2.2" fill="#fff"/><circle cx="100" cy="156" r="2.2" fill="#fff"/><circle cx="116" cy="148" r="2.2" fill="#fff"/>
    <path d="M53 80L46 33C46 26 53 23 58 28L90 56Z" fill="#F2A35E"/><path d="M147 80L154 33C154 26 147 23 142 28L110 56Z" fill="#4B3A33"/>
    <path d="M58 71L53 39L79 58Z" fill="#FFC9BE"/><path d="M142 71L147 39L121 58Z" fill="#D99A8E"/>
    <path d="M100 50C140 50 164 74 164 104C164 130 138 146 100 146C62 146 36 130 36 104C36 74 60 50 100 50Z" fill="#FFF8EE"/>
    <path d="M164 104C164 130 138 146 100 146C130 141 152 126 157 104C159 92 157 82 152 74C160 82 164 92 164 104Z" fill="#F1E5D5"/>
    <path d="M50 86C52 68 68 58 86 60C92 72 90 88 82 98C70 106 54 102 50 86Z" fill="#F2A35E"/><path d="M113 55C127 52 141 57 146 70C141 76 130 74 121 68C115 64 112 60 113 55Z" fill="#4B3A33"/>
    <path d="M94.5 110.5Q100 109 105.5 110.5L101.6 115.8Q100 117.2 98.4 115.8Z" fill="#F07F86" stroke="#F07F86" stroke-width="2" stroke-linejoin="round"/>`;
}
const LEAF_L = 'M47 140C31 136 21 146 23 158C35 160 45 154 51 148Z';
const LEAF_R = 'M153 140C169 136 179 146 177 158C165 160 155 154 149 148Z';
function brote(o, pose, stage) {
  const raiseL = pose === 'cheer', raiseR = pose === 'cheer' || pose === 'wave';
  const leafArm = (d, x, raised, cls, deg) => `<g class="${raised ? cls : ''}" style="transform-origin:${x}px 146px${raised ? `;transform:rotate(${deg}deg)` : ''}"><path d="${d}" fill="#5DAF64"/></g>`;
  const extra = [];
  if (stage >= 2) extra.push(`<path d="M100 60C94 53 85 54 82 58C87 63 95 64 100 60Z" fill="#62BC70"/>`);
  if (stage >= 4) extra.push(`<g class="m-bud">${[[101, 22], [108.6, 27.5], [105.7, 36.5], [96.3, 36.5], [93.4, 27.5]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.2" fill="#FFC9BE"/>`).join('')}<circle cx="101" cy="30" r="4.4" fill="#FFE27A"/></g>`);
  else if (stage >= 3) extra.push(`<g class="m-bud"><circle cx="101" cy="33" r="7" fill="#FF8E7C"/><circle cx="101" cy="33" r="3.2" fill="#FFE27A"/></g>`);
  return `${o.arms ? leafArm(LEAF_L, 50, raiseL, '', 55) + leafArm(LEAF_R, 150, raiseR, pose === 'wave' ? 'm-wave-leaf' : '', -55) : ''}
    <g class="m-sprout"><path d="M100 66C99 56 99 48 101 40" fill="none" stroke="#3E9150" stroke-width="5" stroke-linecap="round"/>
      <g class="m-leaf-l" style="transform-origin:100px 46px"><path d="M100 46C90 30 68 26 56 34C66 48 86 54 100 46Z" fill="#4FA75F"/><path d="M98 45C86 40 72 36 61 35" fill="none" stroke="#3E9150" stroke-width="2" stroke-linecap="round" opacity=".7"/></g>
      <g class="m-leaf-r" style="transform-origin:101px 40px"><path d="M101 40C110 20 136 12 152 20C144 38 120 48 101 40Z" fill="#62BC70"/><path d="M104 39C117 32 133 24 147 21" fill="none" stroke="#3E9150" stroke-width="2" stroke-linecap="round" opacity=".7"/><circle cx="134" cy="25" r="2.2" fill="#fff" opacity=".75"/></g>
      ${extra.join('')}</g>
    <path d="M100 64C136 64 158 96 158 130C158 164 134 188 100 188C66 188 42 164 42 130C42 96 64 64 100 64Z" fill="#7CC67E"/>
    <path d="M158 130C158 164 134 188 100 188C126 182 146 162 149 132C150 116 147 102 140 90C152 101 158 114 158 130Z" fill="#69B56C"/>
    <ellipse cx="72" cy="94" rx="12" ry="6.5" transform="rotate(-38 72 94)" fill="#fff" opacity=".38"/>
    ${o.feet ? `<ellipse cx="84" cy="187" rx="13" ry="6.5" fill="#3E9150"/><ellipse cx="116" cy="187" rx="13" ry="6.5" fill="#3E9150"/>` : ''}`;
}

// ------------------------------------------------------------------ arms (Oli and Monchi; Brote has leaf arms)
const LIMB = { oli: { fill: '#F08A3C', paw: '#7A4128', line: '' }, mochi: { fill: '#FFF8EE', paw: '#fff', line: ' stroke="#E6D6C3" stroke-width="1.6"' } };
function arms(k, pose) {
  const L = LIMB[k];
  const arm = (x, y, rot, len, cls = '') => `<g class="${cls}" style="transform-origin:${x}px ${y}px;transform:rotate(${rot}deg)"><rect x="${x - 7.5}" y="${y - 4}" width="15" height="${len}" rx="7.5" fill="${L.fill}"${L.line}/><ellipse cx="${x}" cy="${y + len - 6}" rx="9" ry="8" fill="${L.paw}"${L.line}/></g>`;
  switch (pose) {
    case 'wave': return arm(134, 150, -150, 36, 'm-wave');
    case 'cheer': return arm(66, 150, 150, 36) + arm(134, 150, -150, 36);
    case 'think': return arm(136, 158, 131, 26);
    case 'hold': return arm(76, 150, -18, 26) + arm(124, 150, 18, 26);
    default: return '';
  }
}

// ------------------------------------------------------------------ wearables (unlocked in Retos)
const ANCHOR = {
  oli: { top: 50, neck: 136, bow: 142, apron: 150, span: [60, 140] },
  mochi: { top: 52, neck: 138, bow: 144, apron: 152, span: [62, 138] },
  brote: { top: 66, neck: 150, bow: 168, apron: 156, span: [46, 154] },
};
function wear(k, items) {
  const out = [], A = ANCHOR[k], F = FACE[k], top = A.top, side = k === 'brote';
  if (items.includes('bufanda')) {
    const [a, b] = A.span, y = A.neck;
    out.push(`<path d="M${a} ${y - 4}C${a + 22} ${y + 10} ${b - 22} ${y + 10} ${b} ${y - 4}L${b + 3} ${y + 7}C${b - 20} ${y + 23} ${a + 20} ${y + 23} ${a - 3} ${y + 7}Z" fill="#E5533D"/><path d="M${a + 2} ${y + 3}C${a + 24} ${y + 17} ${b - 24} ${y + 17} ${b - 2} ${y + 3}" stroke="#FFB4A2" stroke-width="2.6" fill="none" stroke-dasharray="2 6" stroke-linecap="round"/><path d="M${b - 30} ${y + 14}l6 24 11 -2 -4 -23z" fill="#C9432F"/>`);
  }
  if (items.includes('delantal')) {
    const y = A.apron;
    out.push(`<path d="M76 ${y}h48v26c0 7-5 12-12 12h-24c-7 0-12-5-12-12z" fill="#fff"/><rect x="88" y="${y + 12}" width="24" height="12" rx="4" fill="#C6EED6"/><path d="M76 ${y}C80 ${y - 8} 86 ${y - 12} 92 ${y - 14}M124 ${y}C120 ${y - 8} 114 ${y - 12} 108 ${y - 14}" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`);
  }
  if (items.includes('pajarita')) out.push(`<path d="M100 ${A.bow}l-16 -8v16zM100 ${A.bow}l16 -8v16z" fill="#E5533D"/><circle cx="100" cy="${A.bow}" r="4.2" fill="#C9432F"/>`);
  if (items.includes('gafas')) {
    const lx = 100 - F.ex, rx = 100 + F.ex, y = F.ey;
    out.push(`<g fill="none" stroke="#3B3430" stroke-width="2.6"><circle cx="${lx}" cy="${y}" r="12.5"/><circle cx="${rx}" cy="${y}" r="12.5"/><path d="M${lx + 12.5} ${y - 1}Q100 ${y - 6} ${rx - 12.5} ${y - 1}"/></g><circle cx="${lx}" cy="${y}" r="11.5" fill="#fff" opacity=".14"/><circle cx="${rx}" cy="${y}" r="11.5" fill="#fff" opacity=".14"/>`);
  }
  const hat = (inner, dx, dy, rot) => `<g transform="translate(${dx} ${dy}) rotate(${rot} 100 ${top})">${inner}</g>`;
  if (items.includes('gorro-chef')) out.push(hat(`<path d="M72 ${top - 2}C58 ${top - 8} 60 ${top - 32} 78 ${top - 32}C80 ${top - 46} 120 ${top - 46} 122 ${top - 32}C140 ${top - 32} 142 ${top - 8} 128 ${top - 2}Z" fill="#fff" stroke="#DCE5DE" stroke-width="2.2"/><path d="M86 ${top - 22}q6 -6 14 -2M104 ${top - 26}q8 -4 14 2" stroke="#E8EEE9" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="74" y="${top - 6}" width="52" height="15" rx="5" fill="#F4F7F1" stroke="#DCE5DE" stroke-width="2"/>`, side ? -26 : 0, side ? 10 : 2, side ? -16 : 0));
  if (items.includes('gorro-lana')) out.push(hat(`<path d="M66 ${top + 8}C66 ${top - 30} 134 ${top - 30} 134 ${top + 8}Z" fill="#2A7F51"/><rect x="62" y="${top + 2}" width="76" height="13" rx="6.5" fill="#13382B"/><circle cx="100" cy="${top - 26}" r="9" fill="#FFE27A"/>`, side ? 22 : 0, side ? 6 : 0, side ? 12 : 0));
  if (items.includes('corona')) out.push(`<g>${[70, 85, 100, 115, 130].map((x, i) => { const y = top + 10 - (i === 2 ? 6 : i % 2 ? 3 : 0); return `<circle cx="${x}" cy="${y}" r="6" fill="${['#FFC9BE', '#FFE27A', '#FF8E7C', '#FFE27A', '#FFC9BE'][i]}"/><circle cx="${x}" cy="${y}" r="2.2" fill="#fff" opacity=".8"/>`; }).join('')}<path d="M64 ${top + 14}Q100 ${top + 2} 136 ${top + 14}" stroke="#4FA75F" stroke-width="3" fill="none"/></g>`);
  if (items.includes('gorro-dormir')) out.push(hat(`<path d="M66 ${top + 10}C70 ${top - 20} 120 ${top - 40} 150 ${top - 14}C140 ${top - 8} 132 ${top - 6} 134 ${top + 10}Z" fill="#9DB4CF"/><rect x="62" y="${top + 4}" width="76" height="12" rx="6" fill="#F4F7F1"/><circle cx="152" cy="${top - 12}" r="8" fill="#F4F7F1"/>`, side ? 14 : 0, side ? 4 : 0, side ? 14 : -6));
  return out.join('');
}

// ------------------------------------------------------------------ held props
const PAW = { oli: ['#7A4128', ''], mochi: ['#FFF8EE', ' stroke="#E6D6C3" stroke-width="1.6"'], brote: ['#5DAF64', ''] };
function propSvg(k, prop) {
  const [c, line] = PAW[k];
  const hand = `<ellipse cx="137" cy="165" rx="10" ry="9" fill="${c}"${line}/>`;
  switch (prop) {
    case 'cuchara': return `<path d="M136 168L168 114" stroke="#C98A4B" stroke-width="6" stroke-linecap="round"/><ellipse cx="172" cy="104" rx="9" ry="13" transform="rotate(30 172 104)" fill="#D99A5B"/><ellipse cx="172.6" cy="103" rx="5.5" ry="8.6" transform="rotate(30 172 104)" fill="#C27F43"/>${hand}`;
    case 'hoja': return `<path d="M138 164L156 128" stroke="#3E9150" stroke-width="3.5" stroke-linecap="round"/><path d="M156 128C150 112 162 98 178 98C180 114 170 128 156 128Z" fill="#62BC70"/><path d="M157 126L174 102" stroke="#3E9150" stroke-width="1.8" opacity=".7" stroke-linecap="round"/>${hand}`;
    case 'moneda': return `<circle cx="152" cy="150" r="14" fill="#FFD24D"/><circle cx="152" cy="150" r="10" fill="none" stroke="#E0A92E" stroke-width="2"/><path d="M155 144a6 6 0 1 0 0 12M147 149h7M147 152h7" stroke="#B9862A" stroke-width="2" fill="none" stroke-linecap="round"/>${hand}`;
    case 'estrella': return `<path d="M154 132l5 10.2 11.3 1.6-8.2 8 1.9 11.2-10-5.3-10 5.3 1.9-11.2-8.2-8 11.3-1.6z" fill="#FFE27A" stroke="#E9B949" stroke-width="1.6" stroke-linejoin="round"/>${hand}`;
    default: return '';
  }
}

/** Main entry */
export function mascotSVG(kind = 'brote', o = {}) {
  const k = FACE[kind] ? kind : 'brote';
  const expr = o.expr || 'happy';
  const pose = o.pose || (expr === 'celebrate' || expr === 'cheer' ? 'cheer' : expr === 'think' ? 'think' : 'idle');
  const opt = { arms: o.arms !== false, feet: o.feet !== false };
  const stage = o.stage || 1;
  const body = k === 'brote' ? brote(opt, pose, stage) : k === 'mochi' ? mochi(opt) : oli(opt);
  const whiskers = k === 'mochi' ? `<path d="M62 113L38 109M62 119L37 121M138 113L162 109M138 119L163 121" fill="none" stroke="#BFAE9F" stroke-width="2" stroke-linecap="round"/>` : '';
  const sparkles = expr === 'celebrate' ? `<g class="m-spark"><path d="M28 64l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#FFE27A"/><path d="M170 44l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4z" fill="#FF8E7C"/><circle cx="176" cy="88" r="3" fill="#8ED3AC"/><circle cx="24" cy="104" r="2.5" fill="#FF8E7C"/></g>` : '';
  const zzz = expr === 'sleep' ? `<g class="m-z" fill="#5F6F66" font-family="Gabarito, Figtree, system-ui, sans-serif" font-weight="800"><text x="164" y="66" font-size="16">z</text><text x="178" y="50" font-size="12">z</text></g>` : '';
  return `<svg viewBox="0 0 200 200" class="mascot m-${k} e-${expr}${o.still ? ' still' : ''}${o.cls ? ' ' + o.cls : ''}" ${o.attrs || ''} role="img" aria-label="${MASCOTS[k].name}" xmlns="http://www.w3.org/2000/svg">
  ${o.shadow !== false ? `<ellipse class="m-shadow" cx="100" cy="191" rx="60" ry="7" fill="#13382B" opacity=".12"/>` : ''}
  <g class="m-body">
    ${body}
    ${opt.arms && k !== 'brote' ? arms(k, pose) : ''}
    <g class="m-face">${face(k, expr)}${whiskers}</g>
    ${wear(k, o.wear || [])}
    ${propSvg(k, o.prop)}
  </g>
  ${sparkles}${zzz}
</svg>`;
}
export const stageFor = (level) => (level >= 8 ? 4 : level >= 5 ? 3 : level >= 3 ? 2 : 1);
