// Rinde — the little garden around the interface: four branches (citrus, cherry tomatoes, strawberries, carrots)
// that peek from a corner, always behind the content. Rules: they peek, never cover; one per screen header;
// still, apart from a gentle sway. ramaSVG(kind, { mirror }) → SVG markup (viewBox 0 0 200 200).
//   citricos / tomates grow from the top-left corner (mirror → top-right)
//   fresas / zanahorias grow from the bottom-left corner (mirror → bottom-right)
import { html, useState } from './h.js';
import { branchArt, markFailed } from '../mascot/assets.js';

const LEAF = 'M0 0C14 -11 34 -11 48 0C34 11 14 11 0 0Z', LEAF_H = 'M0 0C14 -11 34 -11 48 0Z';
const LOBED = 'M0 0C5 -8 11 -9 15 -5C19 -11 27 -11 31 -5C35 -9 43 -8 48 0C43 8 35 9 31 5C27 11 19 11 15 5C11 9 5 8 0 0Z';
const LOBED_H = 'M0 0C5 -8 11 -9 15 -5C19 -11 27 -11 31 -5C35 -9 43 -8 48 0Z';
const BLADE = 'M0 0C-11 -8 -13 -26 0 -38C13 -26 11 -8 0 0Z', BLADE_H = 'M0 0C-11 -8 -13 -26 0 -38Z';
const FROND = 'M0 0C-6 -14 -6 -34 0 -50C6 -34 6 -14 0 0Z', FROND_H = 'M0 0C-6 -14 -6 -34 0 -50Z';

const two = (d, h, t, a, b) => `<g transform="${t}"><path d="${d}" fill="${a}"/><path d="${h}" fill="${b}"/></g>`;
const leaf = (t, a = '#3FA05C', b = '#2F8A4E') => two(LEAF, LEAF_H, t, a, b);
const lobed = (t, a = '#4FAE62', b = '#3E9A57') => two(LOBED, LOBED_H, t, a, b);
const trio = (t, a, b, d = BLADE, h = BLADE_H) => `<g transform="${t}">${[-40, 0, 40].map((r) => two(d, h, `rotate(${r})`, a, b)).join('')}</g>`;
const blossom = (t) => `<g transform="${t}" fill="#fff" stroke="#DDE7DC" stroke-width="1.2"><circle cx="0" cy="-6.5" r="5.5"/><circle cx="6.2" cy="-2" r="5.5"/><circle cx="3.8" cy="5.3" r="5.5"/><circle cx="-3.8" cy="5.3" r="5.5"/><circle cx="-6.2" cy="-2" r="5.5"/><circle cx="0" cy="0" r="3" fill="#F6C945" stroke="none"/></g>`;
const orange = (cx, cy, r, hx, hy) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#E8831B"/><circle cx="${cx - r * 0.11}" cy="${cy - r * 0.11}" r="${r * 0.88}" fill="#F59A2B"/><ellipse cx="${hx}" cy="${hy}" rx="${r * 0.24}" ry="${r * 0.15}" transform="rotate(-35 ${hx} ${hy})" fill="#FFC77A"/>`;
const tomato = (cx, cy, r) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#C93C29"/><circle cx="${cx - r * 0.11}" cy="${cy - r * 0.11}" r="${r * 0.85}" fill="#E5533D"/><ellipse cx="${cx - r * 0.4}" cy="${cy - r * 0.47}" rx="${r * 0.24}" ry="${r * 0.16}" transform="rotate(-35 ${cx - r * 0.4} ${cy - r * 0.47})" fill="#FF8E73"/><path transform="translate(${cx} ${cy - r + 1})" d="M-8 1Q-3 -2 0 -5Q3 -2 8 1Q3 1 0 4Q-3 1 -8 1Z" fill="#3E8E4E"/>`;
const berry = (t, seeds = true) => `<g transform="${t}"><path d="M0 -16C10 -16 16 -9 16 -1C16 11 6 20 0 24C-6 20 -16 11 -16 -1C-16 -9 -10 -16 0 -16Z" fill="#E23E57"/><path d="M0 -16C10 -16 16 -9 16 -1C16 11 6 20 0 24Z" fill="#C92E47"/>${seeds ? `<g fill="#FFE3A0"><circle cx="-8" cy="-3" r="1.3"/><circle cx="0" cy="-6" r="1.3"/><circle cx="8" cy="-3" r="1.3"/><circle cx="-5" cy="7" r="1.3"/><circle cx="5" cy="7" r="1.3"/><circle cx="0" cy="15" r="1.3"/></g>` : ''}<path d="M-13 -14Q-7 -24 -2 -16Q0 -26 2 -16Q7 -24 13 -14Q6 -12 0 -15Q-6 -12 -13 -14Z" fill="#3E8E4E"/></g>`;
const carrot = (t) => `<g transform="${t}">${[-28, 0, 26].map((r) => two(FROND, FROND_H, `rotate(${r})`, '#4FAE62', '#3E9A57')).join('')}<path d="M-13 2C-13 -3 13 -3 13 2L3 66C2 71 -2 71 -3 66Z" fill="#F07F2B"/><path d="M0 -2C8 -2 13 0 13 2L3 66C2 70 0 70 0 70Z" fill="#DD6A1C"/><path d="M-10 18H-3M2 30H9M-8 44H-2M1 54H6" stroke="#C85A14" stroke-width="2.2" stroke-linecap="round"/></g>`;

const ART = {
  citricos: () => `<path d="M-8 14C26 26 62 50 104 92C112 100 118 110 122 122" fill="none" stroke="#7A5634" stroke-width="6" stroke-linecap="round"/>
    <path d="M50 40C56 60 58 80 56 100M84 76C86 84 86 90 86 97" fill="none" stroke="#7A5634" stroke-width="3.5" stroke-linecap="round"/>
    ${leaf('translate(14 18) rotate(-62) scale(1.05)')}${leaf('translate(30 26) rotate(18) scale(1.1)', '#4FAE62', '#3FA05C')}
    ${leaf('translate(70 54) rotate(-30)')}${leaf('translate(88 74) rotate(-75) scale(.8)', '#4FAE62', '#3FA05C')}
    ${orange(86, 120, 23, 76, 109)}${orange(52, 128, 18, 44, 119)}
    <circle cx="86" cy="98" r="3.2" fill="#2F8A4E"/><circle cx="55" cy="110.5" r="2.8" fill="#2F8A4E"/>
    ${leaf('translate(96 84) rotate(25)', '#4FAE62', '#3FA05C')}${leaf('translate(122 122) rotate(60) scale(.85)')}${leaf('translate(56 98) rotate(118) scale(.8)', '#4FAE62', '#3FA05C')}
    ${blossom('translate(34 62)')}`,
  tomates: () => `<path d="M-8 30C24 40 54 32 86 50C110 64 124 88 126 118" fill="none" stroke="#3E8E4E" stroke-width="5" stroke-linecap="round"/>
    <path d="M86 50C86 64 82 76 78 86M92 54C100 64 106 74 110 87M88 52C92 70 94 92 94 113" fill="none" stroke="#3E8E4E" stroke-width="3" stroke-linecap="round"/>
    ${lobed('translate(20 34) rotate(-28)')}${lobed('translate(50 36) rotate(-80) scale(.9)', '#3E9A57', '#2F8A4E')}${lobed('translate(40 40) rotate(40) scale(.8)')}${lobed('translate(118 76) rotate(-20)')}
    ${tomato(76, 100, 15)}${tomato(112, 101, 14)}${tomato(94, 128, 16)}
    ${lobed('translate(126 118) rotate(80) scale(.85)', '#3E9A57', '#2F8A4E')}
    <g transform="translate(142 110)" fill="#F6D84A">${[0, 72, 144, 216, 288].map((r) => `<ellipse cx="0" cy="-5" rx="2.4" ry="4.4" transform="rotate(${r})"/>`).join('')}<circle r="2.2" fill="#D9A400"/></g>`,
  fresas: () => `<path d="M-6 206C8 176 22 150 40 128M-6 206C24 190 60 172 92 160M-6 206C30 200 80 186 116 167M-6 206C14 190 44 172 70 163" fill="none" stroke="#3E8E4E" stroke-width="3.5" stroke-linecap="round"/>
    ${trio('translate(18 158) rotate(-25) scale(.85)', '#3E9A57', '#2F8A4E')}${trio('translate(40 128)', '#4FAE62', '#3E9A57')}${trio('translate(92 160) rotate(30) scale(.9)', '#4FAE62', '#3E9A57')}
    ${blossom('translate(72 118)')}
    ${berry('translate(122 182) rotate(-20)')}${berry('translate(66 176) rotate(15) scale(.85)')}${berry('translate(152 194) rotate(-35) scale(.7)', false)}`,
  zanahorias: () => `${leaf('translate(-4 196) rotate(-50) scale(1.2)')}${carrot('translate(62 136) rotate(37)')}${carrot('translate(102 160) rotate(56) scale(.9)')}${leaf('translate(26 204) rotate(-14)', '#4FAE62', '#3FA05C')}`,
};
export const RAMAS = Object.keys(ART);

export function ramaSVG(kind = 'citricos', { mirror = false } = {}) {
  const art = (ART[kind] || ART.citricos)();
  return `<svg viewBox="0 0 200 200" class="rama-svg" aria-hidden="true" focusable="false" xmlns="http://www.w3.org/2000/svg" style="display:block;width:100%;height:100%;overflow:visible"><g${mirror ? ' transform="translate(200 0) scale(-1 1)"' : ''}>${art}</g></svg>`;
}

/** Decorative branch. Position it with a class (e.g. deco-tr) or inline style; it never takes clicks.
 *  Uses the felt sprig (img/ramas) when available, laid from the same corner as the drawing; the drawing otherwise. */
const CORNER = { citricos: 't', tomates: 't', fresas: 'b', zanahorias: 'b' };
export function Rama({ kind = 'citricos', mirror = false, className = '', style = '' }) {
  const [bad, setBad] = useState(false);
  const src = !bad && branchArt(kind);
  if (src) {
    const corner = (CORNER[kind] || 't') + (mirror ? 'r' : 'l');
    return html`<div class=${'rama felt ' + className} style=${style} aria-hidden="true"><img class=${'rama-img rc-' + corner} src=${src} alt="" decoding="async" loading="lazy" draggable="false" onError=${() => { markFailed(src); setBad(true); }} /></div>`;
  }
  return html`<div class=${'rama ' + className} style=${style} aria-hidden="true" dangerouslySetInnerHTML=${{ __html: ramaSVG(kind, { mirror }) }}></div>`;
}
