// Rinde — the shopping cart, seen from the front, in two layers so a companion can sit inside it
// (back layer · companion · front layer) or push it (companion · whole cart with its paws on the handle).
// viewBox 0 0 220 190 for both layers, so they stack exactly.
const INK = '#13382B';

/** Handle, posts and the inside of the basket (drawn behind a companion sitting in the cart) */
export function cartBack({ uid = 'cb' } = {}) {
  return `<svg viewBox="0 0 220 190" class="cart-l cart-back" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="${uid}in" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1E6A44"/><stop offset="1" stop-color="#2A7F51"/></linearGradient></defs>
  <path d="M44 26L40 56M176 26L180 56" stroke="${INK}" stroke-width="7" stroke-linecap="round"/>
  <rect x="30" y="16" width="160" height="11" rx="5.5" fill="${INK}"/>
  <rect x="40" y="14.5" width="30" height="14" rx="7" fill="#E5533D"/><rect x="150" y="14.5" width="30" height="14" rx="7" fill="#E5533D"/>
  <path d="M24 52H196L176 132H44Z" fill="url(#${uid}in)"/>
  <g stroke="#3E9A66" stroke-width="3" opacity=".55"><path d="M60 56L66 130M88 56L90 130M110 56V130M132 56L130 130M160 56L154 130"/><path d="M30 76H190M36 100H184"/></g>
  <rect x="20" y="47" width="180" height="9" rx="4.5" fill="${INK}"/>
</svg>`;
}

/** Front panel, rails and wheels (drawn in front of the companion). paws: colour of paws resting on the handle. */
export function cartFront({ uid = 'cf', paws = null } = {}) {
  const pawSvg = paws ? `<g><ellipse cx="55" cy="21" rx="12" ry="9" fill="${paws}"/><ellipse cx="165" cy="21" rx="12" ry="9" fill="${paws}"/><path d="M50 24v4M56 25v4M160 25v4M166 24v4" stroke="rgba(0,0,0,.18)" stroke-width="2" stroke-linecap="round"/></g>` : '';
  return `<svg viewBox="0 0 220 190" class="cart-l cart-front" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <defs><linearGradient id="${uid}p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#55BE86"/><stop offset="1" stop-color="#3E9A66"/></linearGradient></defs>
  ${pawSvg}
  <path d="M52 146L64 170M168 146L156 170" stroke="${INK}" stroke-width="6" stroke-linecap="round"/>
  <rect x="50" y="160" width="120" height="7" rx="3.5" fill="${INK}"/>
  <path d="M16 80H204L178 148H42Z" fill="url(#${uid}p)"/>
  <g stroke="#9BE0B8" stroke-width="3" stroke-linecap="round" opacity=".75"><path d="M44 86L56 142M72 86L78 142M98 86L100 142M122 86L120 142M148 86L142 142M176 86L164 142"/><path d="M26 104H194M33 124H187"/></g>
  <path d="M16 80H204L200 92H20Z" fill="#fff" opacity=".18"/>
  <rect x="10" y="74" width="200" height="12" rx="6" fill="${INK}"/>
  <rect x="38" y="143" width="144" height="9" rx="4.5" fill="${INK}"/>
  <circle cx="110" cy="114" r="15" fill="#FFFBEF"/><path d="M103 121C103 111 108 105 119 104C118 114 113 120 103 121Z" fill="#2A7F51"/><path d="M104 120L113 111" stroke="#FFFBEF" stroke-width="1.8" stroke-linecap="round"/>
  <g class="cart-wheel" style="transform-origin:64px 174px"><circle cx="64" cy="174" r="13" fill="${INK}"/><circle cx="64" cy="174" r="5" fill="#FFE27A"/><path d="M64 163v4M64 181v4" stroke="#2A5A41" stroke-width="2.4" stroke-linecap="round"/></g>
  <g class="cart-wheel" style="transform-origin:156px 174px"><circle cx="156" cy="174" r="13" fill="${INK}"/><circle cx="156" cy="174" r="5" fill="#FFE27A"/><path d="M156 163v4M156 181v4" stroke="#2A5A41" stroke-width="2.4" stroke-linecap="round"/></g>
</svg>`;
}
