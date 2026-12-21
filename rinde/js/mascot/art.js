// Rinde — the six companions, drawn flat in the "Huerto vivo" style with one shared face system.
//   Copito  — a fluffy white puppy: cheerful, loyal, celebrates every small win
//   Pocholo — a lilac hippo: calm, cuddly and a big fan of good food
//   Robin   — a raccoon with a bandit mask: clever, cheeky, hunts the best prices
//   Chapi   — a capybara with a mandarin on her head: serene, patient, keeps the pantry in order
//   Chipas  — an otter: playful, curious, turns cooking into a game
//   Pingu   — a navy penguin with a mint scarf: tidy, punctual, plans everything
// mascotSVG(kind, { expr, pose, wear, prop, uid, still, arms, feet, shadow, attrs, cls }) → SVG markup (viewBox 0 0 200 200)
// Every part sits in its own group (m-body, m-head, m-ear-l/r, m-eye, m-arm-l/r, m-foot-l/r, m-tail, m-hat) so CSS and
// the Web Animations API can move it: blink, wag, wave, run, jump, squash.
// Expressions: happy, wink, surprised, joy, celebrate, cheer, calm, think, curious, cook, sleep, sad, worried, love, proud
// Poses: idle, wave, cheer, think, hold, push, run

export const MASCOTS = {
  copito: {
    name: 'Copito', animal: 'perro', article: 'el perrito', traits: ['Alegre', 'Leal', 'Entusiasta'],
    tagline: 'El que celebra cada pequeño logro',
    personality: 'Alegre, leal y siempre con ganas de jugar.',
    desc: 'Copito se emociona con todo: con un ticket bien guardado, con una receta nueva y con cada euro que ahorras. Te acompaña con energía y te recuerda lo bien que lo estás haciendo.',
    focus: ['Celebra contigo cada objetivo cumplido', 'Te anima cuando el mes se pone cuesta arriba', 'Te recuerda lo que tienes pendiente, sin agobios'],
    quote: '¡Cada compra bien hecha merece una fiesta!',
    space: 'La caseta de Copito', color: '#5DA9E9', tint: '#E4F1FC', stage: 'sky', voice: 'copito',
  },
  pocholo: {
    name: 'Pocholo', animal: 'hipopótamo', article: 'el hipopótamo', traits: ['Tranquilo', 'Glotón', 'Cariñoso'],
    tagline: 'El que disfruta de cada bocado',
    personality: 'Tranquilo, cariñoso y enamorado de la buena comida.',
    desc: 'Pocholo cree que comer bien es una de las mejores partes del día. Te propone platos ricos con lo que tienes y te recuerda que cocinar en casa también es cuidarse.',
    focus: ['Te propone recetas ricas con lo que tienes', 'Te ayuda a planificar comidas sin prisas', 'Celebra cada plato que cocinas'],
    quote: 'Lo que se cocina con calma sabe el doble.',
    space: 'La charca de Pocholo', color: '#9C8BD6', tint: '#EEEAFB', stage: 'lilac', voice: 'pocholo',
  },
  robin: {
    name: 'Robin', animal: 'mapache', article: 'el mapache', traits: ['Listo', 'Pillo', 'Ahorrador'],
    tagline: 'El que encuentra las mejores ofertas',
    personality: 'Listo, pillo y con un olfato increíble para los buenos precios.',
    desc: 'Robin se fija en lo que a los demás se les escapa: el precio por kilo, el producto que ha subido, la marca que sale mejor. Ahorra sin renunciar a nada.',
    focus: ['Te avisa cuando algo sube o baja de precio', 'Compara tus tickets para que pagues menos', 'Vigila que llegues a fin de mes'],
    quote: 'El mejor precio es el que ya has comparado.',
    space: 'La guarida de Robin', color: '#5E6B7A', tint: '#E8ECF1', stage: 'slate', voice: 'robin',
  },
  chapi: {
    name: 'Chapi', animal: 'capibara', she: true, article: 'la capibara', traits: ['Serena', 'Paciente', 'Sabia'],
    tagline: 'La que mantiene la calma y la despensa en orden',
    personality: 'Serena, paciente y muy sabia (con una mandarina en la cabeza).',
    desc: 'Chapi no se agobia por nada. Te ayuda a aprovechar lo que compras, a tener la despensa ordenada y a no tirar comida, todo a tu ritmo.',
    focus: ['Te recuerda lo que conviene usar pronto', 'Ordena tu despensa por categorías', 'Te acompaña con calma, sin prisas'],
    quote: 'Despacio y con buena letra, la despensa rinde más.',
    space: 'El baño termal de Chapi', color: '#C4864F', tint: '#F8EBDD', stage: 'sand', voice: 'chapi',
  },
  chipas: {
    name: 'Chipas', animal: 'nutria', she: true, article: 'la nutria', traits: ['Juguetona', 'Curiosa', 'Inquieta'],
    tagline: 'La que convierte la cocina en un juego',
    personality: 'Juguetona, curiosa e incapaz de estarse quieta.',
    desc: 'Chipas quiere probarlo todo: recetas de otros países, retos nuevos y trucos para cocinar en un momento. Con ella la cocina es un juego.',
    focus: ['Te descubre recetas nuevas para cada día', 'Te propone retos divertidos', 'Convierte lo que tienes en ideas ricas'],
    quote: '¿Y si hoy probamos algo nuevo?',
    space: 'El río de Chipas', color: '#3BA7A0', tint: '#DDF3F1', stage: 'tea', voice: 'chipas',
  },
  pingu: {
    name: 'Pingu', animal: 'pingüino', she: true, article: 'la pingüina', traits: ['Ordenada', 'Puntual', 'Previsora'],
    tagline: 'La que lo tiene todo planificado',
    personality: 'Ordenada, puntual y con la lista siempre hecha.',
    desc: 'Pingu planifica el menú de la semana, prepara la lista antes de salir y vigila el presupuesto. Con ella, el mes no tiene sorpresas.',
    focus: ['Te ayuda a planificar el menú', 'Prepara la lista de la compra contigo', 'Vigila el presupuesto del mes'],
    quote: 'Un buen plan ahorra tiempo, dinero y disgustos.',
    space: 'El iglú de Pingu', color: '#2E4B70', tint: '#E2E9F3', stage: 'ice', voice: 'pingu',
  },
};
export const MASCOT_ORDER = ['copito', 'pocholo', 'robin', 'chapi', 'chipas', 'pingu'];
export const isCompanion = (k) => Object.prototype.hasOwnProperty.call(MASCOTS, k);
/** Gendered word for the companion: g(k, 'contento', 'contenta') */
export const g = (k, m, f) => (MASCOTS[k] && MASCOTS[k].she ? f : m);

const INK = '#1D2B24';
const r1 = (v) => Math.round(v * 10) / 10;
const mirror = (d) => d.replace(/(-?\d+(?:\.\d+)?)\s+(-?\d+(?:\.\d+)?)/g, (_, x, y) => `${r1(200 - Number(x))} ${y}`);

// ------------------------------------------------------------------ face
// ex/ey eye spacing and height, er eye radii, by brow height, my mouth top, mw mouth width factor,
// bx/bY blush position, ring = light ring behind the eyes (on dark masks), lid = sleepy upper lids (fur colour)
const FACE = {
  copito: { ex: 21, ey: 92, er: [6.8, 8.8], by: 77, brow: '#C98B55', my: 117, mw: 1, philtrum: [113, 117], bx: 33, bY: 114, blush: '#FF9E8C', blushO: 0.45 },
  pocholo: { ex: 18, ey: 70, er: [5.8, 7.4], by: 55, brow: '#6F5C9C', my: 117, mw: 1.45, teeth: true, bx: 37, bY: 118, blush: '#F28DB0', blushO: 0.5 },
  robin: { ex: 24, ey: 96, er: [6.2, 8], by: 75, brow: '#3A4450', my: 120, mw: 1, philtrum: [116, 120], ring: '#FFFFFF', line: '#FFFFFF', bx: 35, bY: 124, blush: '#FF9E8C', blushO: 0.45 },
  chapi: { ex: 26, ey: 76, er: [5.6, 7.2], by: 63, brow: '#7C4F2A', my: 123, mw: 1.1, lid: '#C08552', calmMouth: true, bx: 39, bY: 118, blush: '#F2A27E', blushO: 0.55 },
  chipas: { ex: 21, ey: 91, er: [6.4, 8.4], by: 77, brow: '#5A3A24', my: 114, mw: 1, philtrum: [110.5, 114], catMouth: true, bx: 36, bY: 118, blush: '#FF9E8C', blushO: 0.5 },
  pingu: { ex: 18, ey: 86, er: [6.2, 8], by: 72, brow: '#2E4B70', my: 0, beak: 100, bx: 27, bY: 104, blush: '#FF9FB0', blushO: 0.6 },
};
// eyes: [shape, scale, dx, dy] · brows: [lift, tilt] · m: mouth
const EXPR = {
  happy: { l: ['open'], r: ['open'], bl: [0], br: [0], m: 'open' },
  wink: { l: ['open'], r: ['happy'], bl: [4], br: [-1], m: 'smirk' },
  surprised: { l: ['open', 1.16], r: ['open', 1.16], bl: [7], br: [7], m: 'oh' },
  joy: { l: ['happy'], r: ['happy'], bl: [4], br: [4], m: 'big' },
  calm: { l: ['calm'], r: ['calm'], bl: [-1], br: [-1], m: 'soft' },
  think: { l: ['open', 1, 2.2, -2.4], r: ['open', 1, 2.2, -2.4], bl: [0], br: [6, -2], m: 'side' },
  curious: { l: ['open', 1.06, 1.4, -1.6], r: ['open', 1.06, 1.4, -1.6], bl: [5], br: [3], m: 'small' },
  cook: { l: ['open'], r: ['open'], bl: [2], br: [2], m: 'soft' },
  sleep: { l: ['calm'], r: ['calm'], bl: [-2], br: [-2], m: 'tiny' },
  sad: { l: ['open', 0.92, 0, 1.5], r: ['open', 0.92, 0, 1.5], bl: [3, 4], br: [3, 4], m: 'sad' },
  worried: { l: ['open', 1.05], r: ['open', 1.05], bl: [5, 4], br: [5, 4], m: 'wobbly' },
  love: { l: ['heart'], r: ['heart'], bl: [5], br: [5], m: 'big' },
  proud: { l: ['happy'], r: ['happy'], bl: [6], br: [6], m: 'smirk' },
};
EXPR.celebrate = EXPR.joy;
EXPR.cheer = { ...EXPR.joy, bl: [5], br: [5] };
Object.assign(EXPR, { feliz: EXPR.happy, guino: EXPR.wink, sorpresa: EXPR.surprised, risa: EXPR.joy, calma: EXPR.calm, pensando: EXPR.think, triste: EXPR.sad, preocupado: EXPR.worried, amor: EXPR.love, orgullo: EXPR.proud });
export const EXPRESSIONS = ['happy', 'joy', 'wink', 'love', 'surprised', 'think', 'curious', 'calm', 'proud', 'worried', 'sad', 'sleep'];

function face(k, expr) {
  const F = FACE[k], X = EXPR[expr] || EXPR.happy, my = F.my;
  const lineCol = F.line || INK;
  const eye = (side, [shape, s = 1, dx = 0, dy = 0]) => {
    const cx = 100 + side * F.ex, cy = F.ey;
    const [rx, ry] = F.er;
    if (shape === 'happy') return `<path d="M${cx - 7.5} ${cy + 3}Q${cx} ${cy - 7} ${cx + 7.5} ${cy + 3}" fill="none" stroke="${lineCol}" stroke-width="4.6" stroke-linecap="round"/>`;
    if (shape === 'calm') return `<path d="M${cx - 7.5} ${cy}Q${cx} ${cy + 6.5} ${cx + 7.5} ${cy}" fill="none" stroke="${lineCol}" stroke-width="4.6" stroke-linecap="round"/>`;
    if (shape === 'heart') return `<path class="m-heart-eye" d="M${cx} ${cy + 8}C${cx - 13} ${cy - 1} ${cx - 8} ${cy - 11} ${cx} ${cy - 4}C${cx + 8} ${cy - 11} ${cx + 13} ${cy - 1} ${cx} ${cy + 8}Z" fill="#E5533D" style="transform-origin:${cx}px ${cy}px"/>`;
    const x = cx + dx, y = cy + dy;
    const ring = F.ring ? `<circle cx="${x}" cy="${y}" r="${r1(ry * s + 2.6)}" fill="${F.ring}"/>` : '';
    const lid = F.lid ? `<path d="M${r1(x - rx * s - 1.5)} ${r1(y - ry * s * 0.25)}Q${x} ${r1(y - ry * s * 0.62)} ${r1(x + rx * s + 1.5)} ${r1(y - ry * s * 0.25)}L${r1(x + rx * s + 1.5)} ${r1(y - ry * s - 2)}L${r1(x - rx * s - 1.5)} ${r1(y - ry * s - 2)}Z" fill="${F.lid}"/>` : '';
    return `<g class="m-eye" style="transform-origin:${x}px ${y}px">${ring}<g class="m-pupil"><ellipse cx="${x}" cy="${y}" rx="${r1(rx * s)}" ry="${r1(ry * s)}" fill="${INK}"/><circle cx="${r1(x + 2.2 * s)}" cy="${r1(y - 3.2 * s)}" r="${r1(2.5 * s)}" fill="#fff"/><circle cx="${r1(x - 2 * s)}" cy="${r1(y + 2.6 * s)}" r="${r1(1.1 * s)}" fill="#fff" opacity=".8"/></g>${lid}</g>`;
  };
  const brow = (side, [lift = 0, tilt = 0]) => {
    const cx = 100 + side * F.ex;
    // tilt > 0 raises the inner end (worried / sad)
    const inner = F.by - lift - tilt, outer = F.by - lift + tilt * 0.4;
    const xi = cx - side * 7, xo = cx + side * 7;
    return `<path d="M${xo} ${r1(outer)}Q${cx} ${r1(Math.min(inner, outer) - 4)} ${xi} ${r1(inner)}" fill="none" stroke="${F.brow}" stroke-width="4" stroke-linecap="round"/>`;
  };
  const w = F.mw || 1;
  const X0 = (d) => r1(100 + (d - 100) * w);
  const line = (d, sw) => `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const hole = (cy, rx, ry, sw) => `<ellipse cx="100" cy="${cy}" rx="${r1(rx * Math.min(w, 1.2))}" ry="${ry}" fill="#7A3027" stroke="${INK}" stroke-width="${sw}"/>`;
  const teeth = F.teeth ? `<rect x="${X0(91)}" y="${my - 1}" width="6" height="6" rx="1.6" fill="#fff"/><rect x="${X0(109) - 6}" y="${my - 1}" width="6" height="6" rx="1.6" fill="#fff"/>` : '';
  const tongue = (y) => `<path d="M${X0(94)} ${y}Q100 ${y - 4.5} ${X0(106)} ${y}Q100 ${y + 3} ${X0(94)} ${y}Z" fill="#F07F86"/>`;
  const M = {
    open: { top: my, svg: `<path d="M${X0(90)} ${my - 1}Q100 ${my + 1.5} ${X0(110)} ${my - 1}Q${X0(109.5)} ${my + 12} 100 ${my + 13}Q${X0(90.5)} ${my + 12} ${X0(90)} ${my - 1}Z" fill="#7A3027" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${tongue(my + 9)}${teeth}` },
    big: { top: my - 0.5, svg: `<path d="M${X0(87.5)} ${my - 2}Q100 ${my + 1} ${X0(112.5)} ${my - 2}Q${X0(112)} ${my + 15} 100 ${my + 16.5}Q${X0(88)} ${my + 15} ${X0(87.5)} ${my - 2}Z" fill="#7A3027" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>${tongue(my + 11.5)}${teeth}` },
    soft: { top: my + 4.5, svg: line(`M${X0(92)} ${my + 1}Q100 ${my + 8} ${X0(108)} ${my + 1}`, 3.6) },
    cat: { top: my + 1, svg: line(`M${X0(91)} ${my + 1}Q${X0(95.5)} ${my + 7} 100 ${my + 1}Q${X0(104.5)} ${my + 7} ${X0(109)} ${my + 1}`, 3.2) },
    smirk: { top: my + 4.5, svg: line(`M${X0(91)} ${my + 2}Q${X0(101)} ${my + 8} ${X0(110)} ${my - 2}`, 3.6) },
    side: { top: my + 3.6, svg: line(`M${X0(94)} ${my + 3}Q${X0(102)} ${my + 5} ${X0(108)} ${my + 1}`, 3.6) },
    oh: { top: my, svg: hole(my + 5, 4.6, 5.6, 3) },
    small: { top: my + 0.5, svg: hole(my + 4, 3.4, 4.2, 2.6) },
    tiny: { top: my + 1, svg: hole(my + 3, 3.2, 2.2, 2.4) },
    sad: { top: my + 2, svg: line(`M${X0(92)} ${my + 7}Q100 ${my + 0.5} ${X0(108)} ${my + 7}`, 3.6) },
    wobbly: { top: my + 3, svg: line(`M${X0(91)} ${my + 5}Q${X0(95.5)} ${my + 1.5} 100 ${my + 5}Q${X0(104.5)} ${my + 8.5} ${X0(109)} ${my + 5}`, 3.2) },
  };
  const blush = `<ellipse class="m-blush" cx="${100 - F.bx}" cy="${F.bY}" rx="8.5" ry="4.8" fill="${F.blush}" opacity="${F.blushO}"/><ellipse class="m-blush" cx="${100 + F.bx}" cy="${F.bY}" rx="8.5" ry="4.8" fill="${F.blush}" opacity="${F.blushO}"/>`;
  const eyes = `${brow(-1, X.bl)}${brow(1, X.br)}${eye(-1, X.l)}${eye(1, X.r)}`;
  if (F.beak) return blush + eyes + beak(F.beak, X.m);
  const key = F.catMouth && (X.m === 'soft' || X.m === 'open') ? 'cat' : F.calmMouth && X.m === 'open' ? 'soft' : X.m;
  const mo = M[key] || M.open;
  const ph = F.philtrum ? `<path d="M100 ${F.philtrum[0]}L100 ${Math.max(F.philtrum[1], mo.top)}" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>` : '';
  return `${blush}${eyes}${ph}<g class="m-mouth">${mo.svg}</g>`;
}
// penguin beak: closed for calm faces, open for joy and surprise
function beak(y, m) {
  const open = m === 'open' || m === 'big';
  if (m === 'oh' || m === 'small' || m === 'tiny') {
    return `<g class="m-mouth"><path d="M90 ${y - 2}L100 ${y - 7}L110 ${y - 2}L100 ${y + 1}Z" fill="#F7A23B"/><ellipse cx="100" cy="${y + 4}" rx="4.2" ry="4.6" fill="#7A3027"/><path d="M93 ${y + 6}L100 ${y + 12}L107 ${y + 6}Z" fill="#E08624"/></g>`;
  }
  if (open) {
    return `<g class="m-mouth"><path d="M88 ${y - 2}L100 ${y - 8}L112 ${y - 2}L100 ${y + 1}Z" fill="#F7A23B"/><path d="M91 ${y + 1}Q100 ${y + 1} 109 ${y + 1}L100 ${y + 13}Z" fill="#7A3027"/><path d="M94 ${y + 6}Q100 ${y + 3} 106 ${y + 6}L100 ${y + 12}Z" fill="#F07F86"/><path d="M91 ${y + 1}L100 ${y + 13}L109 ${y + 1}L100 ${y + 15}Z" fill="#E08624" opacity="0"/></g>`;
  }
  const tilt = m === 'sad' || m === 'wobbly' ? 2 : m === 'smirk' || m === 'side' ? -1.5 : 0;
  return `<g class="m-mouth"><path d="M89 ${y - 1 + tilt}L100 ${y - 7}L111 ${y - 1 - tilt}L100 ${y + 7}Z" fill="#F7A23B"/><path d="M89 ${y - 1 + tilt}L111 ${y - 1 - tilt}L100 ${y + 7}Z" fill="#E08624"/><path d="M93 ${y - 4}L98 ${y - 5.5}" stroke="#FFD08A" stroke-width="1.6" stroke-linecap="round"/></g>`;
}

// ------------------------------------------------------------------ limbs
// shoulder positions, arm colour and paw colour per companion
const LIMB = {
  copito: { sx: 30, sy: 150, w: 15, len: 30, fill: '#FBF8F3', paw: '#FFFFFF', line: ' stroke="#E6DCCF" stroke-width="1.6"' },
  pocholo: { sx: 33, sy: 148, w: 17, len: 28, fill: '#A99BD9', paw: '#9283C8', line: '' },
  robin: { sx: 29, sy: 150, w: 14, len: 30, fill: '#9AA6B2', paw: '#3A4450', line: '' },
  chapi: { sx: 31, sy: 150, w: 15, len: 29, fill: '#C08552', paw: '#7E4F2C', line: '' },
  chipas: { sx: 28, sy: 150, w: 14, len: 31, fill: '#8C5B38', paw: '#6B4429', line: '' },
  pingu: { sx: 49, sy: 128, w: 16, len: 40, fill: '#2E4B70', paw: '#243D5C', line: '', flipper: true },
};
/** Colour of a companion's paws (for paws drawn on other things, like the cart handle) */
export const pawColor = (k) => (LIMB[k] || LIMB.copito).paw;
// arm angles (deg; 0 = hanging down, + swings the hand to the left) and length factor per pose: [left, right, lenL, lenR]
const POSES = {
  idle: [14, -14, 1, 1],
  wave: [14, -150, 1, 1.1],
  cheer: [150, -150, 1.1, 1.1],
  think: [14, 131, 1, 0.86],
  hold: [-24, 24, 0.86, 0.86],
  push: [-38, 38, 0.95, 0.95],
  run: [34, -34, 0.95, 0.95],
};
function arms(k, pose) {
  const L = LIMB[k], [al, ar, fl, fr] = POSES[pose] || POSES.idle;
  const one = (side, rot, f) => {
    const x = 100 + side * L.sx, y = L.sy, len = r1(L.len * f), w = L.w;
    const cls = `m-arm m-arm-${side < 0 ? 'l' : 'r'}${pose === 'wave' && side > 0 ? ' m-wave' : ''}`;
    const shape = L.flipper
      ? `<path d="M${x - w / 2} ${y - 4}C${x - w / 2 - 3} ${y + len * 0.5} ${x - 4} ${y + len} ${x} ${y + len + 4}C${x + 4} ${y + len} ${x + w / 2 + 3} ${y + len * 0.5} ${x + w / 2} ${y - 4}Z" fill="${L.fill}"/><path d="M${x + w / 2 - 2} ${y + 2}C${x + w / 2} ${y + len * 0.5} ${x + 3} ${y + len - 2} ${x} ${y + len + 3}" fill="none" stroke="${L.paw}" stroke-width="3" stroke-linecap="round" opacity=".7"/>`
      : `<rect x="${x - w / 2}" y="${y - 4}" width="${w}" height="${len}" rx="${w / 2}" fill="${L.fill}"${L.line}/><ellipse cx="${x}" cy="${y + len - 6}" rx="${r1(w * 0.6)}" ry="${r1(w * 0.53)}" fill="${L.paw}"${L.line}/>`;
    return `<g class="${cls}" style="transform-origin:${x}px ${y}px;transform:rotate(${rot}deg)">${shape}</g>`;
  };
  return one(-1, al, fl) + one(1, ar, fr);
}
const foot = (side, cx, cy, rx, ry, fill, extra = '') => `<g class="m-foot m-foot-${side}" style="transform-origin:${cx}px ${cy}px"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}"/>${extra}</g>`;

// ------------------------------------------------------------------ bodies (tail · torso · feet · head without face)
const B = {};
B.copito = (o) => ({
  tail: `<g class="m-tail" style="transform-origin:124px 166px"><path d="M120 170C138 172 150 162 150 148C150 140 156 132 165 133C174 135 175 147 168 155C158 168 142 178 122 178Z" fill="#ECE4D8"/><circle cx="163" cy="139" r="10" fill="#FBF8F3"/><circle cx="154" cy="152" r="10" fill="#FBF8F3"/><circle cx="141" cy="163" r="10" fill="#FBF8F3"/></g>`,
  torso: `<path d="M70 188C62 170 64 148 78 138L122 138C136 148 138 170 130 188Z" fill="#FBF8F3"/><path d="M122 138C136 148 138 170 130 188L121 188C127 170 126 152 116 141Z" fill="#ECE4D8"/>
    <circle cx="86" cy="149" r="8" fill="#fff"/><circle cx="100" cy="153" r="9" fill="#fff"/><circle cx="114" cy="149" r="8" fill="#fff"/>`,
  feet: o.feet ? foot('l', 86, 187, 13, 7.5, '#fff', `<path d="M81 190v-4M88 191v-4" stroke="#E3D7C7" stroke-width="2" stroke-linecap="round"/>`) + foot('r', 114, 187, 13, 7.5, '#fff', `<path d="M112 191v-4M119 190v-4" stroke="#E3D7C7" stroke-width="2" stroke-linecap="round"/>`) : '',
  head: `<ellipse cx="100" cy="96" rx="52" ry="46" fill="#FBF8F3"/>
    <circle cx="61" cy="72" r="16" fill="#FBF8F3"/><circle cx="78" cy="57" r="17" fill="#FBF8F3"/><circle cx="100" cy="51" r="18" fill="#FBF8F3"/><circle cx="122" cy="57" r="17" fill="#FBF8F3"/><circle cx="139" cy="72" r="16" fill="#FBF8F3"/>
    <path d="M150 98C150 122 130 142 100 142C124 137 140 122 145 102Z" fill="#F1EAE0"/>
    <path d="M92 40C94 32 100 30 102 36C104 30 112 31 110 39" fill="#FBF8F3"/>
    <path d="M110 80C116 71 132 71 138 80C143 89 140 102 130 105C120 108 108 101 107 92C106 87 107 83 110 80Z" fill="#EBC08F"/>
    <ellipse cx="100" cy="114" rx="25" ry="18" fill="#fff"/>
    <path d="M91 104.5C91 99.5 109 99.5 109 104.5C109 110 103 113.4 100 113.4C97 113.4 91 110 91 104.5Z" fill="${INK}"/><ellipse cx="96.4" cy="103.2" rx="3" ry="1.5" fill="#fff" opacity=".6"/>`,
  ears: `<g class="m-ear m-ear-l" style="transform-origin:62px 64px"><path d="M62 58C44 58 32 76 33 98C34 116 40 130 50 131C60 132 66 120 68 103C70 84 71 64 62 58Z" fill="#E3A56C"/><path d="M57 72C47 79 42 96 44 110C46 120 52 122 56 116C60 106 62 88 57 72Z" fill="#CD8A50" opacity=".55"/></g>` +
    `<g class="m-ear m-ear-r" style="transform-origin:138px 64px"><path d="${mirror('M62 58C44 58 32 76 33 98C34 116 40 130 50 131C60 132 66 120 68 103C70 84 71 64 62 58Z')}" fill="#E3A56C"/><path d="${mirror('M57 72C47 79 42 96 44 110C46 120 52 122 56 116C60 106 62 88 57 72Z')}" fill="#CD8A50" opacity=".55"/></g>`,
  earsFront: true,
  neck: `<path d="M68 136C84 146 116 146 132 136L134 144C116 156 84 156 66 144Z" fill="#5DA9E9"/><path d="M68 140C84 150 116 150 132 140" fill="none" stroke="#3F8FD3" stroke-width="2"/><circle cx="100" cy="155" r="6.5" fill="#FFD24D"/><circle cx="100" cy="155" r="3" fill="none" stroke="#E0A92E" stroke-width="1.6"/>`,
});
B.pocholo = (o) => ({
  tail: `<g class="m-tail" style="transform-origin:136px 168px"><path d="M134 170C142 168 147 162 145 155" fill="none" stroke="#9283C8" stroke-width="5" stroke-linecap="round"/><path d="M141 152l7 -5l-1 8z" fill="#7E6EB8"/></g>`,
  torso: `<path d="M58 188C50 166 56 140 80 132L120 132C144 140 150 166 142 188Z" fill="#A99BD9"/><path d="M120 132C144 140 150 166 142 188L129 188C135 166 132 146 116 135Z" fill="#9283C8"/><ellipse cx="100" cy="164" rx="28" ry="22" fill="#C8BEEA"/>`,
  feet: o.feet ? foot('l', 82, 187, 16, 8, '#9283C8', `<ellipse cx="74" cy="189" rx="2.8" ry="2" fill="#E9E2FA"/><ellipse cx="82" cy="190" rx="2.8" ry="2" fill="#E9E2FA"/><ellipse cx="90" cy="189" rx="2.8" ry="2" fill="#E9E2FA"/>`) + foot('r', 118, 187, 16, 8, '#9283C8', `<ellipse cx="110" cy="189" rx="2.8" ry="2" fill="#E9E2FA"/><ellipse cx="118" cy="190" rx="2.8" ry="2" fill="#E9E2FA"/><ellipse cx="126" cy="189" rx="2.8" ry="2" fill="#E9E2FA"/>`) : '',
  ears: `<g class="m-ear m-ear-l" style="transform-origin:68px 52px"><circle cx="66" cy="46" r="11" fill="#A99BD9"/><circle cx="66" cy="46" r="5.5" fill="#E9A8C4"/></g><g class="m-ear m-ear-r" style="transform-origin:132px 52px"><circle cx="134" cy="46" r="11" fill="#A99BD9"/><circle cx="134" cy="46" r="5.5" fill="#E9A8C4"/></g>`,
  head: `<ellipse cx="100" cy="80" rx="47" ry="38" fill="#A99BD9"/><circle cx="82" cy="68" r="14" fill="#A99BD9"/><circle cx="118" cy="68" r="14" fill="#A99BD9"/>
    <path d="M144 76C146 96 132 108 116 110C132 102 140 92 140 78Z" fill="#9283C8"/>
    <path d="M47 113C47 93 70 87 100 87C130 87 153 93 153 113C153 135 129 147 100 147C71 147 47 135 47 113Z" fill="#DDB8DA"/>
    <path d="M51 121C58 137 79 145 100 145C121 145 142 137 149 121C145 139 125 149 100 149C75 149 55 139 51 121Z" fill="#CFA4CD"/>
    <ellipse cx="86" cy="100" rx="4.8" ry="3.4" fill="#6F5C9C"/><ellipse cx="114" cy="100" rx="4.8" ry="3.4" fill="#6F5C9C"/>`,
});
B.robin = (o, uid) => ({
  tail: `<g class="m-tail" style="transform-origin:124px 168px"><clipPath id="${uid}-tl"><path d="M120 178C150 184 178 168 180 140C182 120 172 102 157 98C163 115 161 132 151 142C142 151 132 155 120 157Z"/></clipPath>
    <path d="M120 178C150 184 178 168 180 140C182 120 172 102 157 98C163 115 161 132 151 142C142 151 132 155 120 157Z" fill="#9AA6B2"/>
    <g clip-path="url(#${uid}-tl)" fill="#3A4450"><path d="M138 186L150 150L160 153L150 190Z"/><path d="M160 180L164 142L175 142L174 176Z"/><path d="M168 128L184 124L186 134L170 138Z"/><path d="M158 106L176 100L180 108L162 114Z"/></g></g>`,
  torso: `<path d="M70 188C62 168 64 146 78 136L122 136C136 146 138 168 130 188Z" fill="#9AA6B2"/><path d="M122 136C136 146 138 168 130 188L121 188C127 168 126 150 116 139Z" fill="#8592A0"/><ellipse cx="100" cy="166" rx="22" ry="20" fill="#E4E8EC"/>`,
  feet: o.feet ? foot('l', 87, 187, 12, 6.5, '#3A4450') + foot('r', 113, 187, 12, 6.5, '#3A4450') : '',
  ears: `<g class="m-ear m-ear-l" style="transform-origin:64px 60px"><path d="M50 76L45 38C45 30 53 27 59 32L88 54Z" fill="#9AA6B2"/><path d="M55 67L51 43L77 56Z" fill="#D9DEE4"/><path d="M46 46L45 38C45 30 53 27 59 32L55 45Z" fill="#3A4450"/></g>` +
    `<g class="m-ear m-ear-r" style="transform-origin:136px 60px"><path d="${mirror('M50 76L45 38C45 30 53 27 59 32L88 54Z')}" fill="#9AA6B2"/><path d="${mirror('M55 67L51 43L77 56Z')}" fill="#D9DEE4"/><path d="${mirror('M46 46L45 38C45 30 53 27 59 32L55 45Z')}" fill="#3A4450"/></g>`,
  head: `<path d="M100 46C132 46 152 64 156 90L175 100C167 106 162 116 152 122C138 136 120 140 100 140C80 140 62 136 48 122C38 116 33 106 25 100L44 90C48 64 68 46 100 46Z" fill="#9AA6B2"/>
    <path d="M152 122C138 136 120 140 100 140C126 132 142 118 150 102L175 100C167 106 162 116 152 122Z" fill="#8592A0"/>
    <path d="M58 113C62 97 82 93 100 101C118 93 138 97 142 113C144 129 124 140 100 140C76 140 56 129 58 113Z" fill="#F2F4F6"/>
    <ellipse cx="76" cy="77" rx="15" ry="7.5" fill="#F2F4F6"/><ellipse cx="124" cy="77" rx="15" ry="7.5" fill="#F2F4F6"/>
    <path d="M100 50C95 61 95 77 100 92C105 77 105 61 100 50Z" fill="#3A4450" opacity=".85"/>
    <path d="M40 97C44 84 61 82 76 86C88 90 94 96 100 98C106 96 112 90 124 86C139 82 156 84 160 97C162 108 149 113 134 111C122 109 110 105 100 105C90 105 78 109 66 111C51 113 38 108 40 97Z" fill="#3A4450"/>
    <path d="M93 111C93 107 107 107 107 111C107 115 103 117.4 100 117.4C97 117.4 93 115 93 111Z" fill="${INK}"/><ellipse cx="97" cy="110" rx="2.6" ry="1.3" fill="#fff" opacity=".55"/>`,
});
B.chapi = (o) => ({
  tail: '',
  torso: `<path d="M64 188C56 168 60 144 80 134L120 134C140 144 144 168 136 188Z" fill="#C08552"/><path d="M120 134C140 144 144 168 136 188L124 188C130 168 128 148 115 137Z" fill="#A86F40"/><ellipse cx="100" cy="166" rx="24" ry="19" fill="#D9A576"/>`,
  feet: o.feet ? foot('l', 86, 187, 12.5, 6.5, '#7E4F2C') + foot('r', 114, 187, 12.5, 6.5, '#7E4F2C') : '',
  ears: `<g class="m-ear m-ear-l" style="transform-origin:70px 50px"><ellipse cx="68" cy="47" rx="8" ry="7" fill="#A86F40"/><ellipse cx="68" cy="47.5" rx="4" ry="3.4" fill="#8C5631"/></g><g class="m-ear m-ear-r" style="transform-origin:130px 50px"><ellipse cx="132" cy="47" rx="8" ry="7" fill="#A86F40"/><ellipse cx="132" cy="47.5" rx="4" ry="3.4" fill="#8C5631"/></g>`,
  head: `<path d="M100 40C124 40 140 46 146 62C151 76 153 96 153 113C153 133 140 149 100 149C60 149 47 133 47 113C47 96 49 76 54 62C60 46 76 40 100 40Z" fill="#C08552"/>
    <path d="M146 62C151 76 153 96 153 113C153 133 140 149 100 149C130 143 144 128 145 108C146 92 144 76 140 64Z" fill="#A86F40"/>
    <path d="M55 113C55 99 75 93 100 93C125 93 145 99 145 113C145 134 125 147 100 147C75 147 55 134 55 113Z" fill="#AE7444"/>
    <path d="M80 104C80 97.5 120 97.5 120 104C120 110.5 111 114 100 114C89 114 80 110.5 80 104Z" fill="#3B2616"/><path d="M88 103.5q3 -3.4 6 0M106 103.5q3 -3.4 6 0" fill="none" stroke="#7A5A43" stroke-width="2.2" stroke-linecap="round"/>`,
  hat: `<g class="m-hat" style="transform-origin:100px 44px"><circle cx="100" cy="33" r="12.5" fill="#F59A2E"/><circle cx="95.5" cy="29" r="3.6" fill="#FFD08A" opacity=".85"/><circle cx="104" cy="38" r="1.2" fill="#E07F1E"/><path d="M100 21C104 12 115 12 118 19C111 24 105 24 100 21Z" fill="#5FB06B"/><path d="M100 22.5v-4.5" stroke="#3E7F45" stroke-width="2.2" stroke-linecap="round"/></g>`,
});
B.chipas = (o) => ({
  tail: `<g class="m-tail" style="transform-origin:124px 178px"><path d="M122 182C146 188 170 186 184 172C190 165 187 159 180 162C168 170 148 171 124 166Z" fill="#8C5B38"/><path d="M180 162C168 170 148 171 124 166L124 172C146 176 166 174 178 167Z" fill="#774B2D"/></g>`,
  torso: `<path d="M72 188C64 168 66 146 80 134L120 134C134 146 136 168 128 188Z" fill="#8C5B38"/><path d="M120 134C134 146 136 168 128 188L119 188C125 168 124 150 115 137Z" fill="#774B2D"/><ellipse cx="100" cy="164" rx="20" ry="22" fill="#F1D9BA"/>`,
  feet: o.feet ? foot('l', 86, 187, 12.5, 6.5, '#6B4429', `<path d="M80 189q3 -3 6 0q3 -3 6 0" fill="none" stroke="#8C5B38" stroke-width="1.6"/>`) + foot('r', 114, 187, 12.5, 6.5, '#6B4429', `<path d="M108 189q3 -3 6 0q3 -3 6 0" fill="none" stroke="#8C5B38" stroke-width="1.6"/>`) : '',
  ears: `<g class="m-ear m-ear-l" style="transform-origin:52px 84px"><circle cx="50" cy="80" r="8" fill="#8C5B38"/><circle cx="50" cy="80" r="4" fill="#6B4429"/></g><g class="m-ear m-ear-r" style="transform-origin:148px 84px"><circle cx="150" cy="80" r="8" fill="#8C5B38"/><circle cx="150" cy="80" r="4" fill="#6B4429"/></g>`,
  head: `<ellipse cx="100" cy="95" rx="55" ry="44" fill="#8C5B38"/>
    <path d="M155 95C155 120 131 139 100 139C127 131 144 114 146 94C147 82 143 72 137 65C149 73 155 83 155 95Z" fill="#774B2D"/>
    <path d="M50 104C52 85 74 77 100 79C126 77 148 85 150 104C152 127 128 141 100 141C72 141 48 127 50 104Z" fill="#F1D9BA"/>
    <circle cx="90.5" cy="110" r="8.5" fill="#F7E8D4"/><circle cx="109.5" cy="110" r="8.5" fill="#F7E8D4"/>
    <path d="M89 102C89 96.5 111 96.5 111 102C111 107.5 104.5 110.6 100 110.6C95.5 110.6 89 107.5 89 102Z" fill="#3A2417"/><ellipse cx="95.6" cy="100.6" rx="3" ry="1.4" fill="#fff" opacity=".5"/>
    <path d="M80 107L54 101M80 112L53 114M80 117L57 125M120 107L146 101M120 112L147 114M120 117L143 125" fill="none" stroke="#B98F68" stroke-width="1.9" stroke-linecap="round"/>`,
});
B.pingu = (o) => ({
  tail: `<g class="m-tail" style="transform-origin:100px 184px"><path d="M84 184L100 196L116 184Z" fill="#243D5C"/></g>`,
  torso: '',
  feet: o.feet ? foot('l', 86, 188, 13, 6.5, '#F7A23B', `<path d="M79 190l3 -3M86 191v-3.5M93 190l-3 -3" stroke="#E08624" stroke-width="1.8" stroke-linecap="round"/>`) + foot('r', 114, 188, 13, 6.5, '#F7A23B', `<path d="M107 190l3 -3M114 191v-3.5M121 190l-3 -3" stroke="#E08624" stroke-width="1.8" stroke-linecap="round"/>`) : '',
  ears: '',
  head: `<path d="M100 36C140 36 160 70 162 112C164 156 142 189 100 189C58 189 36 156 38 112C40 70 60 36 100 36Z" fill="#2E4B70"/>
    <path d="M162 112C164 156 142 189 100 189C134 180 150 152 150 116C150 84 140 58 124 44C148 56 160 82 162 112Z" fill="#243D5C"/>
    <path d="M63 145C63 128 80 121 100 121C120 121 137 128 137 145C139 171 123 186 100 186C77 186 61 171 63 145Z" fill="#F4F7FA"/>
    <path d="M100 60C110 50 136 52 142 76C148 98 136 117 116 121C110 122 104 123 100 123C96 123 90 122 84 121C64 117 52 98 58 76C64 52 90 50 100 60Z" fill="#fff"/>
    <path d="M96 38C93 30 96 25 100 27C101 30 99 34 99 38Z" fill="#2E4B70"/><path d="M101 38C102 31 107 28 110 31C109 34 105 36 103 39Z" fill="#2E4B70"/>`,
  neck: `<g class="m-scarf"><path d="M56 118C78 130 122 130 144 118L146 128C124 142 76 142 54 128Z" fill="#8ED3AC"/><path d="M57 124C79 137 121 137 143 124" fill="none" stroke="#5FB987" stroke-width="2.4"/><path d="M114 134L126 157L113 159L106 137Z" fill="#7CCB9F"/><path d="M113 159l2 5M118 158l2 5M123 157l2 5" stroke="#5FB987" stroke-width="2" stroke-linecap="round"/></g>`,
});

// ------------------------------------------------------------------ wearables (unlocked in Retos)
const ANCHOR = {
  copito: { top: 40, neck: 140, bow: 150, apron: 158, span: [64, 136] },
  pocholo: { top: 44, neck: 136, bow: 146, apron: 152, span: [58, 142] },
  robin: { top: 50, neck: 136, bow: 144, apron: 152, span: [62, 138] },
  chapi: { top: 44, neck: 140, bow: 150, apron: 154, span: [60, 140] },
  chipas: { top: 48, neck: 136, bow: 144, apron: 152, span: [64, 136] },
  pingu: { top: 42, neck: 124, bow: 132, apron: 148, span: [58, 142] },
};
function wear(k, items) {
  const out = [], A = ANCHOR[k], F = FACE[k], top = A.top;
  if (items.includes('bufanda')) {
    const [a, b] = A.span, y = A.neck;
    out.push(`<path d="M${a} ${y - 4}C${a + 22} ${y + 10} ${b - 22} ${y + 10} ${b} ${y - 4}L${b + 3} ${y + 7}C${b - 20} ${y + 23} ${a + 20} ${y + 23} ${a - 3} ${y + 7}Z" fill="#E5533D"/><path d="M${a + 2} ${y + 3}C${a + 24} ${y + 17} ${b - 24} ${y + 17} ${b - 2} ${y + 3}" stroke="#FFB4A2" stroke-width="2.4" fill="none" stroke-dasharray="4 5"/><path d="M${b - 20} ${y + 10}L${b - 8} ${y + 34}L${b - 21} ${y + 36}L${b - 28} ${y + 13}Z" fill="#D2432F"/>`);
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
  const hat = (inner) => `<g class="m-wear-hat">${inner}</g>`;
  if (items.includes('gorro-chef')) out.push(hat(`<path d="M72 ${top - 2}C58 ${top - 8} 60 ${top - 32} 78 ${top - 32}C80 ${top - 46} 120 ${top - 46} 122 ${top - 32}C140 ${top - 32} 142 ${top - 8} 128 ${top - 2}Z" fill="#fff" stroke="#DCE5DE" stroke-width="2.2"/><path d="M86 ${top - 22}q6 -6 14 -2M106 ${top - 26}q8 -4 14 2" stroke="#DCE5DE" stroke-width="2" fill="none" stroke-linecap="round"/><rect x="70" y="${top - 6}" width="60" height="12" rx="5" fill="#fff" stroke="#DCE5DE" stroke-width="2.2"/>`));
  if (items.includes('gorro-lana')) out.push(hat(`<path d="M66 ${top + 8}C66 ${top - 30} 134 ${top - 30} 134 ${top + 8}Z" fill="#2A7F51"/><rect x="62" y="${top + 2}" width="76" height="13" rx="6.5" fill="#13382B"/><circle cx="100" cy="${top - 26}" r="9" fill="#FFE27A"/>`));
  if (items.includes('corona')) out.push(hat(`<g>${[70, 85, 100, 115, 130].map((x, i) => { const y = top + 4 - (i === 2 ? 6 : i % 2 ? 3 : 0); return `<circle cx="${x}" cy="${y}" r="6" fill="${['#FFC9BE', '#FFE27A', '#FF8E7C', '#FFE27A', '#FFC9BE'][i]}"/><circle cx="${x}" cy="${y}" r="2.2" fill="#fff" opacity=".7"/>`; }).join('')}<path d="M66 ${top + 8}Q100 ${top + 16} 134 ${top + 8}" stroke="#6FBF83" stroke-width="5" fill="none" stroke-linecap="round"/></g>`));
  if (items.includes('gorro-dormir')) out.push(hat(`<path d="M66 ${top + 10}C70 ${top - 20} 120 ${top - 40} 150 ${top - 14}C140 ${top - 8} 132 ${top - 6} 134 ${top + 10}Z" fill="#9DB4CF"/><rect x="62" y="${top + 4}" width="76" height="12" rx="6" fill="#F4F7F1"/><circle cx="152" cy="${top - 12}" r="8" fill="#F4F7F1"/>`));
  return out.join('');
}
const HATS = ['gorro-chef', 'gorro-lana', 'corona', 'gorro-dormir'];

// ------------------------------------------------------------------ held props
function propSvg(k, prop) {
  const L = LIMB[k];
  const hand = `<ellipse cx="137" cy="165" rx="10" ry="9" fill="${L.paw}"${L.line}/>`;
  switch (prop) {
    case 'cuchara': return `<path d="M136 168L168 114" stroke="#C98A4B" stroke-width="6" stroke-linecap="round"/><ellipse cx="172" cy="104" rx="9" ry="13" transform="rotate(30 172 104)" fill="#D99A5B"/><ellipse cx="172.6" cy="103" rx="5.5" ry="8.6" transform="rotate(30 172 104)" fill="#C27F43"/>${hand}`;
    case 'hoja': return `<path d="M138 164L156 128" stroke="#3E9150" stroke-width="3.5" stroke-linecap="round"/><path d="M156 128C150 112 162 98 178 98C180 114 170 128 156 128Z" fill="#62BC70"/><path d="M157 126L174 102" stroke="#3E9150" stroke-width="1.8" opacity=".7" stroke-linecap="round"/>${hand}`;
    case 'moneda': return `<circle cx="152" cy="150" r="14" fill="#FFD24D"/><circle cx="152" cy="150" r="10" fill="none" stroke="#E0A92E" stroke-width="2"/><path d="M155 144a6 6 0 1 0 0 12M147 149h7M147 152h7" stroke="#B9862A" stroke-width="2" fill="none" stroke-linecap="round"/>${hand}`;
    case 'estrella': return `<path d="M154 132l5 10.2 11.3 1.6-8.2 8 1.9 11.2-10-5.3-10 5.3 1.9-11.2-8.2-8 11.3-1.6z" fill="#FFE27A" stroke="#E9B949" stroke-width="1.6" stroke-linejoin="round"/>${hand}`;
    case 'concha': return `<path d="M140 160C140 146 164 146 164 160Z" fill="#FFC9BE"/><path d="M146 160L148 149M152 160V147M158 160L156 149" stroke="#F09A8C" stroke-width="1.8" stroke-linecap="round"/>${hand}`;
    default: return '';
  }
}

// ------------------------------------------------------------------ extras floating around the head
function extras(expr) {
  if (expr === 'celebrate' || expr === 'cheer') return `<g class="m-spark"><path d="M28 64l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#FFE27A"/><path d="M170 44l2.4 5.6 5.6 2.4-5.6 2.4-2.4 5.6-2.4-5.6-5.6-2.4 5.6-2.4z" fill="#FF8E7C"/><circle cx="176" cy="88" r="3" fill="#8ED3AC"/><circle cx="24" cy="104" r="2.5" fill="#FF8E7C"/></g>`;
  if (expr === 'sleep') return `<g class="m-z" fill="#5F6F66" font-family="Gabarito, Figtree, system-ui, sans-serif" font-weight="800"><text x="164" y="66" font-size="16">z</text><text x="178" y="50" font-size="12">z</text></g>`;
  if (expr === 'think') return `<g class="m-q"><circle cx="166" cy="44" r="15" fill="#fff" stroke="#DCE5DE" stroke-width="2"/><circle cx="150" cy="64" r="4" fill="#fff" stroke="#DCE5DE" stroke-width="1.6"/><text x="166" y="51" text-anchor="middle" font-family="Gabarito, Figtree, system-ui, sans-serif" font-weight="800" font-size="20" fill="#13382B">?</text></g>`;
  if (expr === 'love') return `<g class="m-hearts"><path d="M34 58C26 52 28 44 34 46C40 44 42 52 34 58Z" fill="#E5533D"/><path d="M166 40C156 33 158 23 166 26C174 23 176 33 166 40Z" fill="#FF8E7C"/><path d="M176 78C170 74 171 68 176 70C181 68 182 74 176 78Z" fill="#E5533D"/></g>`;
  if (expr === 'worried') return `<g class="m-sweat"><path d="M156 62C150 72 152 80 158 80C164 80 166 72 156 62Z" fill="#9ED8F5"/><path d="M155 72C154 75 155 77 157 77" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>`;
  if (expr === 'surprised') return `<g class="m-spark"><path d="M160 46l4 -10M170 56l10 -4M152 40l-1 -11" stroke="#13382B" stroke-width="3.2" stroke-linecap="round"/></g>`;
  return '';
}

/** The drawn extras alone (sparkles, z, ?, hearts…), in the 200 × 200 box: they also float over the pictures */
export const extrasSVG = (expr) => extras(expr);

/** Main entry */
let seq = 0;
export function mascotSVG(kind = 'copito', o = {}) {
  const k = FACE[kind] ? kind : 'copito';
  const expr = o.expr || 'happy';
  const pose = o.pose || (expr === 'celebrate' || expr === 'cheer' ? 'cheer' : expr === 'think' ? 'think' : 'idle');
  const opt = { arms: o.arms !== false, feet: o.feet !== false };
  const uid = o.uid || `mz${++seq}`;
  const P = B[k](opt, uid);
  const items = o.wear || [];
  const hatOn = items.some((w) => HATS.includes(w));
  const ears = P.ears || '';
  return `<svg viewBox="0 0 200 200" class="mascot m-${k} e-${expr} p-${pose}${o.still ? ' still' : ''}${o.cls ? ' ' + o.cls : ''}" ${o.attrs || ''} role="img" aria-label="${MASCOTS[k].name}" xmlns="http://www.w3.org/2000/svg">
  ${o.shadow !== false ? `<ellipse class="m-shadow" cx="100" cy="191" rx="60" ry="7" fill="#13382B" opacity=".12"/>` : ''}
  <g class="m-body">
    ${P.tail || ''}
    <g class="m-torso">${P.torso || ''}${P.feet || ''}</g>
    <g class="m-head" style="transform-origin:100px 140px">
      ${P.earsFront ? '' : ears}
      ${P.head}
      <g class="m-face">${face(k, expr)}</g>
      ${P.earsFront ? ears : ''}
      ${P.hat && !hatOn ? P.hat : ''}
    </g>
    ${P.neck && !(k === 'pingu' && items.includes('bufanda')) ? P.neck : ''}
    ${opt.arms ? arms(k, pose) : ''}
    ${wear(k, items)}
    ${propSvg(k, o.prop)}
  </g>
  ${extras(expr)}
</svg>`;
}
// growth stages are kept for saved data and Retos (habitat size); companions no longer change shape
export const stageFor = (level) => (level >= 8 ? 4 : level >= 5 ? 3 : level >= 3 ? 2 : 1);
