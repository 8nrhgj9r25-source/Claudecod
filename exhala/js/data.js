/* Exhala · datos, iconos y respaldos de las ilustraciones */
window.X = window.X || {};

X.APP_NAME = 'Exhala';
X.PUFFS_PER_POD = 330;          // 60 caladas/día con pods de 4 € dan 265 €/año, como en la referencia
X.PLAN_DAYS = 50;
X.WAKE_START = 7;               // 7:00
X.WAKE_END = 23;                // 23:00
X.PRICE_PER_WEEK = 9.99;

X.REASONS = [
  { id: 'health', emo: '❤️', t: 'Mi salud', s: 'Sentirme mejor en mi cuerpo' },
  { id: 'money', emo: '💰', t: 'Libertad financiera', s: 'Guardar mi dinero para otras cosas' },
  { id: 'free', emo: '🔒', t: 'Independencia', s: 'Dejar de necesitarlo todo el día' },
  { id: 'people', emo: '👥', t: 'La gente que me rodea', s: 'Por mi familia, amigos o pareja' },
  { id: 'growth', emo: '🌱', t: 'Crecimiento personal', s: 'Demostrarme que puedo' }
];

X.DEVICES = [
  { id: 'disposable', art: 'vaper-desechable', t: 'Desechable', s: 'Se tira cuando se acaba', unit: 'un vaper', unitPl: 'vapers', ml: 2, mg: 20, guess: 90 },
  { id: 'pod', art: 'vaper-pod', t: 'Sistema de pods', s: 'Cambias los pods', unit: 'un pod', unitPl: 'pods', ml: 2, mg: 10, guess: 90 },
  { id: 'tank', art: 'vaper-tanque', t: 'Tanque (recargable)', s: 'Lo rellenas con un bote', unit: 'un bote de líquido', unitPl: 'líquido', ml: 10, mg: 6, guess: 110 }
];

X.CURRENCIES = [
  { id: 'USD', label: 'USD $', sym: '$', pre: true },
  { id: 'EUR', label: 'EUR €', sym: '€', pre: false },
  { id: 'GBP', label: 'GBP £', sym: '£', pre: true },
  { id: 'CAD', label: 'CAD $', sym: '$', pre: true },
  { id: 'AUD', label: 'AUD $', sym: '$', pre: true },
  { id: 'MXN', label: 'MXN $', sym: '$', pre: true },
  { id: 'CHF', label: 'CHF', sym: 'CHF', pre: true }
];

X.SQUAD_COLORS = ['#2A46A0', '#F28A3A', '#19B3A3', '#E6488E', '#2F86F6', '#F2B705'];

X.REWARDS = [
  { art: 'premio-arcoiris', label: '' },
  { art: 'premio-cerebro', label: 'Mente despejada' },
  { art: 'premio-pulmones', label: 'Sesión tranquila' }
];

X.FACTS = [
  'El hombre que diseñó el tubo de las Pringles pidió que enterraran parte de sus cenizas en uno. Su familia lo hizo.',
  'Los pulpos tienen tres corazones y la sangre azul.',
  'Un antojo de nicotina suele durar entre 3 y 5 minutos. Ya llevas parte del camino.',
  'Las nutrias marinas se dan la mano al dormir para no separarse con la corriente.',
  'La miel no caduca: se ha encontrado miel comestible en tumbas egipcias de 3.000 años.',
  'A las 72 horas sin nicotina, respirar ya cuesta menos: los bronquios empiezan a relajarse.',
  'Un día en Venus dura más que un año en Venus.'
];

X.BADGE_GROUPS = [
  { id: 'show', t: 'Presentarse', icon: 'flame', unit: 'día', goals: [1, 3, 7, 30], desc: n => `Registra o marca ${n} ${n === 1 ? 'día' : 'días'}` },
  { id: 'free', t: 'Libre de vapeo', icon: 'leaf', goals: [1, 3, 7, 30], desc: n => `${n} ${n === 1 ? 'día' : 'días'} sin vapear` },
  { id: 'plan', t: 'Plan', icon: 'trend', goals: [1, 3, 7, 30], desc: n => `${n} ${n === 1 ? 'día' : 'días'} por debajo de tu límite` },
  { id: 'jar', t: 'Hucha', icon: 'wallet', goals: [5, 20, 50, 100], desc: n => `Ahorra ${n} en la hucha` },
  { id: 'sos', t: 'SOS', icon: 'life', goals: [1, 3, 10, 25], desc: n => `Supera ${n} ${n === 1 ? 'antojo' : 'antojos'} con SOS` },
  { id: 'mood', t: 'Ánimo', icon: 'smile', goals: [1, 3, 7, 30], desc: n => `Cuenta cómo te sientes ${n} ${n === 1 ? 'día' : 'días'}` },
  { id: 'squad', t: 'Grupo', icon: 'people', goals: [1, 2, 3, 5], desc: n => n === 1 ? 'Crea tu grupo' : `Ten ${n - 1} ${n === 2 ? 'amigo' : 'amigos'} en tu grupo` },
  { id: 'cheer', t: 'Animador', icon: 'heart', goals: [1, 5, 20, 50], desc: n => `Envía ${n} ${n === 1 ? 'ánimo' : 'ánimos'}` }
];
X.TIERS = [
  { id: 'bronze', t: 'Bronce' }, { id: 'silver', t: 'Plata' }, { id: 'gold', t: 'Oro' }, { id: 'holo', t: 'Holo' }
];

/* ---------- Iconos (trazos de 24×24) ---------- */
const P = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${d}</svg>`;
X.ICON = {
  back: P('<path d="M15 18l-6-6 6-6"/>'),
  chev: P('<path d="M9 18l6-6-6-6"/>'),
  down: P('<path d="M6 9l6 6 6-6"/>'),
  close: P('<path d="M18 6L6 18M6 6l12 12"/>'),
  check: P('<path d="M20 6L9 17l-5-5"/>', 'stroke-width="3"'),
  plus: P('<path d="M12 5v14M5 12h14"/>', 'stroke-width="2.6"'),
  undo: P('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 010 11H11"/>'),
  user: P('<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 5-6 8-6s6.5 2 8 6"/>'),
  info: P('<circle cx="12" cy="12" r="9"/><path d="M12 16v-4M12 8h.01"/>'),
  clock: P('<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>'),
  flag: P('<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>', 'fill="currentColor" fill-opacity=".25"'),
  lock: P('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>'),
  unlock: P('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 017.5-2"/>'),
  bell: P('<path d="M6 8a6 6 0 1112 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 20a2 2 0 004 0"/>'),
  star: P('<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>', 'fill="currentColor"'),
  shield: P('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
  spark: P('<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>'),
  wallet: P('<rect x="3" y="6" width="18" height="14" rx="3"/><path d="M3 10h18M16 15h2"/>'),
  people: P('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.5-5.5 6.5-5.5s5.7 2 6.5 5.5"/><circle cx="17" cy="9" r="2.5"/><path d="M16.5 14.5c2.6.2 4.4 2 5 5"/>'),
  chat: P('<path d="M21 12a8 8 0 01-11.6 7.1L4 20l1.1-4.5A8 8 0 1121 12z"/>'),
  note: P('<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M14 6l4 4"/>'),
  trend: P('<path d="M3 7l6 6 4-4 8 8"/><path d="M15 17h6v-6"/>'),
  drop: P('<path d="M12 3s6 6.5 6 11a6 6 0 01-12 0c0-4.5 6-11 6-11z"/>'),
  leaf: P('<path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15"/><path d="M5 19c3-4 6-6 9-7.5"/>'),
  hourglass: P('<path d="M6 3h12M6 21h12M7 3c0 5 10 5 10 9s-10 4-10 9M17 3c0 5-10 5-10 9s10 4 10 9"/>'),
  breath: P('<path d="M3 8h11a3 3 0 10-3-3"/><path d="M3 12h16a3 3 0 11-3 3"/><path d="M3 16h7"/>'),
  share: P('<path d="M12 3v13M7 8l5-5 5 5"/><path d="M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7"/>'),
  calendar: P('<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>'),
  chart: P('<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>'),
  fruit: P('<circle cx="12" cy="14" r="7"/><path d="M12 7c0-2 1-3 3-4"/>'),
  cost: P('<rect x="2" y="6" width="20" height="13" rx="3"/><circle cx="12" cy="12.5" r="2.5"/>'),
  tab_today: P('<circle cx="12" cy="12" r="8.5"/>', 'stroke-width="2.4"'),
  tab_plan: P('<path d="M3 5h5v5h5v5h5v4"/><circle cx="18" cy="19" r="1.4" fill="currentColor"/>'),
  tab_badges: P('<path d="M8 3h8l-1.5 5h-5z"/><circle cx="12" cy="14.5" r="6"/><path d="M12 11.5l.9 1.9 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z"/>'),
  tab_jar: P('<rect x="6" y="3" width="12" height="4" rx="1.5"/><path d="M7 7c-1.5 1-2 2.5-2 4v7a3 3 0 003 3h8a3 3 0 003-3v-7c0-1.5-.5-3-2-4"/><path d="M9 13h6"/>'),
  tab_squad: P('<circle cx="8.5" cy="8" r="3.5"/><circle cx="16.5" cy="8" r="3.5"/><path d="M2 20c.6-3.5 3.3-5.5 6.5-5.5S14.4 16.5 15 20M13 15c1-.4 2.2-.5 3.5-.5 3.2 0 5.9 2 6.5 5.5"/>'),
  finger: P('<path d="M12 11v3a8 8 0 01-1.5 4.7"/><path d="M8.5 9.5A4 4 0 0116 11v2a12 12 0 01-1 4.8"/><path d="M5.5 15.5c.4-1.2.5-2.4.5-3.5v-1a6 6 0 0111.6-2"/><path d="M19.5 14c.3-1 .5-2 .5-3"/><path d="M4.6 7.5A8 8 0 0119 5.4"/><path d="M15 20.5c.3-.6.6-1.3.8-2"/>', 'stroke-width="1.6"'),
  life: P('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M5.6 5.6l3.6 3.6M14.8 14.8l3.6 3.6M18.4 5.6l-3.6 3.6M9.2 14.8l-3.6 3.6"/>'),
  smile: P('<circle cx="12" cy="12" r="9"/><path d="M8.5 14.5c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2M9 9.5h.01M15 9.5h.01"/>'),
  heart: P('<path d="M12 20s-7-4.5-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.5-7 10-7 10z"/>'),
  flame: P('<path d="M12 21c-3.9 0-6-2.6-6-5.7 0-4.2 4-6.3 4-10.3 2.6 1.5 4.2 3.7 4.6 6.2.7-.6 1.2-1.5 1.4-2.6 1.7 1.6 2 3.9 2 5.5 0 4-2.3 6.9-6 6.9z"/>'),
  coin: P('<circle cx="12" cy="12" r="9"/><path d="M14.5 9a2.5 2.5 0 00-2.5-1.5c-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.9 2.5 2-1.1 2-2.5 2A2.5 2.5 0 019.5 15M12 6v1.5M12 16.5V18"/>')
};
X.FACES = [
  P('<circle cx="12" cy="12" r="9"/><path d="M8 17c1-1.5 2.4-2.2 4-2.2s3 .7 4 2.2M7.5 8.5l2 1M16.5 8.5l-2 1M9 11h.01M15 11h.01"/>'),
  P('<circle cx="12" cy="12" r="9"/><path d="M8.5 16.5c1-1 2.2-1.5 3.5-1.5s2.5.5 3.5 1.5M9 10h.01M15 10h.01"/>'),
  P('<circle cx="12" cy="12" r="9"/><path d="M8.5 15.5h7M9 10h.01M15 10h.01"/>'),
  P('<circle cx="12" cy="12" r="9"/><path d="M8.5 14c1 1.3 2.2 2 3.5 2s2.5-.7 3.5-2M9 10h.01M15 10h.01"/>'),
  P('<circle cx="12" cy="12" r="9"/><path d="M7.5 13.5h9c-.5 2.5-2.3 4-4.5 4s-4-1.5-4.5-4zM8.5 9.5c.5-.7 1.5-.7 2 0M13.5 9.5c.5-.7 1.5-.7 2 0"/>')
];
X.MOOD_NAMES = ['Muy mal', 'Mal', 'Normal', 'Bien', 'Genial'];
X.PLACES = ['🏠 Casa', '💼 Trabajo', '🚗 Coche', '🎉 De fiesta', '🚶 En la calle', '📱 Con el móvil'];

/* ---------- Ilustraciones: archivo de Higgsfield en img/ + dibujo de respaldo ----------
   Si img/<nombre>.webp (o .png) existe se usa la imagen; si no, se pinta el dibujo de abajo. */
X.ART = {};
const dev = (body, liquid = '#2A46A0') => `<svg viewBox="0 0 60 100" class="art-fallback"><defs><linearGradient id="dg" x1="0" x2="1"><stop offset="0" stop-color="#2B3247"/><stop offset=".5" stop-color="#4A5370"/><stop offset="1" stop-color="#252B3D"/></linearGradient></defs>${body.replace(/LQ/g, liquid)}</svg>`;
X.ART['vaper-desechable'] = dev('<rect x="18" y="4" width="24" height="10" rx="5" fill="#1F2433"/><rect x="14" y="12" width="32" height="82" rx="12" fill="url(#dg)"/><rect x="24" y="24" width="12" height="34" rx="6" fill="LQ"/><rect x="24" y="24" width="12" height="12" rx="6" fill="#6F8BD8"/>');
X.ART['vaper-pod'] = dev('<rect x="20" y="2" width="20" height="14" rx="6" fill="#1F2433"/><rect x="17" y="14" width="26" height="26" rx="6" fill="#C9D3EE" opacity=".9"/><rect x="21" y="22" width="18" height="16" rx="4" fill="LQ"/><rect x="14" y="40" width="32" height="56" rx="12" fill="url(#dg)"/><circle cx="30" cy="66" r="4" fill="#8D96B0"/>');
X.ART['vaper-tanque'] = dev('<rect x="23" y="2" width="14" height="10" rx="4" fill="#1F2433"/><rect x="19" y="11" width="22" height="30" rx="5" fill="#C9D3EE" opacity=".9"/><rect x="22" y="22" width="16" height="17" rx="3" fill="LQ"/><rect x="13" y="41" width="34" height="56" rx="8" fill="url(#dg)"/><rect x="25" y="52" width="10" height="5" rx="2" fill="#8D96B0"/>');
X.ART['hucha-monedas'] = (() => {
  let coins = '';
  for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) coins += `<ellipse cx="${22 + c * 13 + (r % 2) * 6}" cy="${118 - r * 9}" rx="7.5" ry="4.2" fill="${(r + c) % 3 ? '#F2C14E' : '#E0A92E'}" stroke="#B9831A" stroke-width=".8"/>`;
  return `<svg viewBox="0 0 110 140" class="art-fallback"><rect x="28" y="6" width="54" height="16" rx="6" fill="#2A46A0"/><rect x="30" y="18" width="50" height="8" rx="3" fill="#1B2F73"/><path d="M24 26h62c6 0 10 6 10 14v80c0 8-6 14-14 14H28c-8 0-14-6-14-14V40c0-8 4-14 10-14z" fill="#EAF0FA" stroke="#C7D2EA" stroke-width="2"/>${coins}<path d="M24 36v74" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/></svg>`;
})();
X.ART['premio-arcoiris'] = `<svg viewBox="0 0 120 120" class="art-fallback">${['#E84A4A', '#F28A3A', '#F2C14E', '#3BBF6E', '#2F86F6', '#7C5CE0'].map((c, i) => `<path d="M${20 + i * 6} 80a${40 - i * 6} ${40 - i * 6} 0 0 1 ${80 - i * 12} 0" fill="none" stroke="${c}" stroke-width="6"/>`).join('')}<circle cx="24" cy="84" r="10" fill="#fff" stroke="#E3E8F2"/><circle cx="34" cy="82" r="12" fill="#fff" stroke="#E3E8F2"/><circle cx="92" cy="84" r="10" fill="#fff" stroke="#E3E8F2"/><circle cx="102" cy="82" r="9" fill="#fff" stroke="#E3E8F2"/><text x="96" y="30" font-size="16">✨</text></svg>`;
X.ART['premio-cerebro'] = '<div class="art-fallback" style="font-size:110px;line-height:1">🧠</div>';
X.ART['premio-pulmones'] = '<div class="art-fallback" style="font-size:110px;line-height:1">🫁</div>';
X.ART['paywall-hero'] = '<div class="art-fallback" style="font-size:56px;letter-spacing:10px">🚭 🙂 💙</div>';
X.ART['fondo-widget'] = '';
X.ART['insignia-bronce'] = null; // la medalla grande se dibuja con X.badgeSVG si no hay imagen
