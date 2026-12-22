/* Exhala · estado, plan, formatos y piezas de interfaz compartidas */
(function () {
  const KEY = 'exhala.v1';
  const DAY = 86400000;

  /* ---------- Estado ---------- */
  const DEFAULT = () => ({
    onboarded: false, obStep: 0,
    goal: null, reasons: [], device: null, puffs: null, price: 4, currency: 'EUR',
    discreet: false, reminders: false, start: null,
    logs: [], freeDays: [], pods: [], moods: {}, sos: [],
    squad: { name: '', color: 2, shareDays: false, sharePuffs: true, created: false, friends: 0, code: '' },
    badges: {}, jarGoal: null, widgetDismissed: false, flavour: 'Fruta', podMl: null, podMg: null,
    rewardIdx: 0
  });
  let S;
  try { S = Object.assign(DEFAULT(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = DEFAULT(); }
  X.S = S;
  X.save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* almacenamiento lleno o privado */ } };
  X.reset = () => { localStorage.removeItem(KEY); location.reload(); };

  /* ---------- Fechas ---------- */
  const midnight = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  const key = d => { const x = new Date(d); return `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`; };
  const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  X.dayKey = key; X.fromKey = fromKey; X.addDays = addDays; X.midnight = midnight; X.DAY = DAY;

  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sept', 'oct', 'nov', 'dic'];
  const MESL = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const DIA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const DIAC = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  X.fmt = {
    short: d => `${d.getDate()} ${MES[d.getMonth()]}`,                         // 26 dic
    long: d => `${d.getDate()} de ${MESL[d.getMonth()]}`,                     // 6 de febrero
    weekday: d => DIA[d.getDay()],                                            // sábado
    dow: d => DIAC[d.getDay()],                                               // sáb
    head: d => `${DIA[d.getDay()]}, ${d.getDate()} ${MES[d.getMonth()]}`,     // sábado, 19 dic
    full: d => `${DIA[d.getDay()]} ${d.getDate()} de ${MESL[d.getMonth()]}`,  // sábado 26 de diciembre
    month: d => `${MESL[d.getMonth()][0].toUpperCase()}${MESL[d.getMonth()].slice(1)} ${d.getFullYear()}`,
    num: (n, dec = 0) => Number(n).toLocaleString('es-ES', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: 'always' }),
    mmss: s => { s = Math.max(0, Math.ceil(s)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return h ? `${h}:${String(m).padStart(2, '0')}:${String(ss).padStart(2, '0')}` : `${m}:${String(ss).padStart(2, '0')}`; },
    inWeeks: days => days <= 0 ? 'Hoy' : days === 1 ? 'Mañana' : days < 14 ? `En ${days} días` : `En ${Math.round(days / 7)} semanas`
  };
  X.money = (v, dec = 0) => {
    const c = X.CURRENCIES.find(c => c.id === S.currency) || X.CURRENCIES[1];
    const n = X.fmt.num(v, dec);
    return c.pre ? `${c.sym}${c.sym.length > 1 ? ' ' : ''}${n}` : `${n} ${c.sym}`;
  };

  /* ---------- Plan ---------- */
  X.device = () => X.DEVICES.find(d => d.id === (S.device || 'pod')) || X.DEVICES[1];
  X.podMl = () => S.podMl || X.device().ml;
  X.podMg = () => (S.podMg != null ? S.podMg : X.device().mg);
  X.startDate = () => S.start ? fromKey(S.start) : midnight(new Date());
  X.dayIndex = (d = new Date()) => Math.round((midnight(d) - X.startDate()) / DAY);
  X.quitDate = () => addDays(X.startDate(), X.PLAN_DAYS - 1);

  // 9 pasos: 4 de límite diario, sabor, dispositivo, 2 de nicotina y el día final
  X.steps = () => {
    const P = S.puffs || 60, mg = X.podMg();
    const l1 = Math.round(P * 0.85), l2 = Math.round(l1 * 0.85), l3 = Math.round(l2 * 0.75), l4 = Math.round(l3 * 0.7);
    const half = Math.round(mg / 2);
    const quit = S.goal !== 'cut';
    const steps = [
      { day: 7, type: 'limit', from: P, to: l1 },
      { day: 10, type: 'flavour' },
      { day: 10, type: 'device' },
      { day: 14, type: 'limit', from: l1, to: l2 },
      { day: 21, type: 'nicotine', from: mg, to: half },
      { day: 28, type: 'limit', from: l2, to: l3 },
      { day: 35, type: 'limit', from: l3, to: l4 },
      { day: 42, type: 'nicotine', from: half, to: quit ? 0 : Math.max(1, Math.round(half / 2)) },
      quit ? { day: X.PLAN_DAYS - 1, type: 'quit', from: l4, to: 0 }
           : { day: X.PLAN_DAYS - 1, type: 'goal', from: l4, to: Math.max(1, Math.round(P * 0.3)) }
    ];
    return steps.map(s => Object.assign(s, { date: addDays(X.startDate(), s.day) }));
  };
  X.limitFor = idx => {
    let L = S.puffs || 60;
    for (const s of X.steps()) if ((s.type === 'limit' || s.type === 'quit' || s.type === 'goal') && idx >= s.day) L = s.to;
    return L;
  };
  X.nicotineFor = idx => {
    let mg = X.podMg();
    for (const s of X.steps()) if (s.type === 'nicotine' && idx >= s.day) mg = s.to;
    return mg;
  };
  X.limitSeries = () => {
    const pts = [{ day: 0, v: S.puffs || 60 }];
    X.steps().filter(s => ['limit', 'quit', 'goal'].includes(s.type)).forEach(s => pts.push({ day: s.day, v: s.to }));
    return pts;
  };

  /* ---------- Registros ---------- */
  X.logsOn = d => { const a = midnight(d).getTime(), b = a + DAY; return S.logs.filter(t => t >= a && t < b); };
  X.todayCount = () => X.logsOn(new Date()).length;
  X.lastLog = () => S.logs.length ? S.logs[S.logs.length - 1] : null;
  X.puffMg = () => X.nicotineFor(X.dayIndex()) * X.podMl() / X.PUFFS_PER_POD;
  X.yearPuffs = () => (S.puffs || 60) * 365;
  X.yearCost = () => X.yearPuffs() / X.PUFFS_PER_POD * (S.price || 0);

  // Ritmo: el límite se reparte entre las 7:00 y las 23:00
  X.pace = (now = Date.now()) => {
    const L = X.limitFor(X.dayIndex(now)), c = X.todayCount();
    const d0 = midnight(now).getTime(), ws = d0 + X.WAKE_START * 3600e3, we = d0 + X.WAKE_END * 3600e3;
    const expectedAt = t => L * Math.min(1, Math.max(0, (t - ws) / (we - ws)));
    const expected = expectedAt(now);
    const last = X.lastLog();
    let next = 0;
    if (c >= L) return { L, c, expected, state: 'limit', ahead: Math.round(expected - c) };
    if (c > 0) {
      const paceT = ws + (c / L) * (we - ws);          // cuándo la línea de ritmo alcanza tu cuenta
      // de madrugada (antes de las 7:00) no hay línea de ritmo: solo el minuto de espera
      next = now < ws ? last + 60e3 : Math.max(last + 60e3, paceT);
    }
    const state = c === 0 ? 'first' : now < next ? 'wait' : 'ok';
    return { L, c, expected, next, wait: (next - now) / 1000, state, ahead: Math.round(expected - c) };
  };

  X.savedTotal = () => {
    if (!S.start) return 0;
    const P = S.puffs || 60, per = (S.price || 0) / X.PUFFS_PER_POD;
    let total = 0;
    const today = midnight(new Date());
    for (let d = X.startDate(); d <= today; d = addDays(d, 1)) {
      const k = key(d), n = X.logsOn(d).length, free = S.freeDays.includes(k);
      if (d.getTime() === today.getTime() && !free) continue;
      if (n || free) total += Math.max(0, P - n) * per;
    }
    return total;
  };

  /* ---------- Insignias ---------- */
  X.badgeStats = () => {
    const days = new Set(S.logs.map(t => key(t)).concat(S.freeDays));
    let plan = 0;
    const today = key(new Date());
    days.forEach(k => { if (k < today && X.logsOn(fromKey(k)).length <= X.limitFor(X.dayIndex(fromKey(k)))) plan++; });
    return {
      show: days.size, free: S.freeDays.length, plan, jar: Math.floor(X.savedTotal()),
      sos: S.sos.filter(s => s.done).length, mood: Object.keys(S.moods).length,
      squad: S.squad.created ? 1 + S.squad.friends : 0, cheer: 0
    };
  };
  // Devuelve las insignias que se acaban de ganar
  X.checkBadges = () => {
    const st = X.badgeStats(), fresh = [];
    X.BADGE_GROUPS.forEach(g => g.goals.forEach((goal, i) => {
      const id = `${g.id}-${i}`;
      if (!S.badges[id] && st[g.id] >= goal) { S.badges[id] = Date.now(); fresh.push({ g, i }); }
    }));
    if (fresh.length) X.save();
    return fresh;
  };

  /* ---------- DOM ---------- */
  X.$ = (s, r = document) => r.querySelector(s);
  X.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  X.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  X.vibrate = (ms = 12) => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) { /* sin vibración */ } };
  let uid = 0; X.uid = () => `u${++uid}`;

  /* Imágenes de Higgsfield con respaldo dibujado */
  X.hasArt = {}; X.artSrc = {};
  X.preloadArt = () => {
    const names = ['vaper-desechable', 'vaper-pod', 'vaper-tanque', 'hucha-monedas', 'paywall-hero', 'premio-arcoiris', 'premio-cerebro', 'premio-pulmones', 'insignia-bronce', 'fondo-widget'];
    const load = src => new Promise(res => {
      const im = new Image(); const t = setTimeout(() => res(false), 2500);
      im.onload = () => { clearTimeout(t); res(true); }; im.onerror = () => { clearTimeout(t); res(false); };
      im.src = src;
    });
    // primero la versión optimizada (.webp); si no está, el PNG tal cual sale de Higgsfield
    const one = async n => {
      for (const ext of ['webp', 'png']) if (await load(`img/${n}.${ext}`)) { X.hasArt[n] = true; X.artSrc[n] = `img/${n}.${ext}`; return; }
      X.hasArt[n] = false;
    };
    return Promise.all(names.map(one));
  };
  X.art = (name, cls = '') => X.hasArt[name]
    ? `<img class="art ${cls}" src="${X.artSrc[name]}" alt="" draggable="false">`
    : (X.ART[name] || '').replace('class="art-fallback', `class="art-fallback ${cls}`);

  /* Insignia hexagonal */
  const TIER_COL = {
    bronze: ['#B86B34', '#F3B27A', '#E08A4C'], silver: ['#8E9AB2', '#E9EEF7', '#B9C3D6'],
    gold: ['#C9930E', '#FFE08A', '#EDB83A'], holo: ['#6EC6FF', '#F5A6FF', '#9CF2D2']
  };
  X.badgeSVG = (icon, tier) => {
    const id = X.uid();
    const hex = r => { const pts = []; for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i - Math.PI / 2; pts.push(`${(50 + r * Math.cos(a)).toFixed(1)},${(55 + r * Math.sin(a)).toFixed(1)}`); } return pts.join(' '); };
    const ic = (X.ICON[icon] || X.ICON.flame).replace('<svg ', `<svg x="34" y="39" width="32" height="32" `);
    if (!tier) {
      return `<svg viewBox="0 0 100 110"><polygon points="${hex(44)}" fill="#EEF1F7" stroke="#EEF1F7" stroke-width="10" stroke-linejoin="round"/><polygon points="${hex(34)}" fill="#F7F9FD" stroke="#F7F9FD" stroke-width="6" stroke-linejoin="round"/><g color="#C3CBDD">${ic}</g></svg>`;
    }
    const c = TIER_COL[tier];
    const holo = tier === 'holo';
    return `<svg viewBox="0 0 100 110"><defs>
      <linearGradient id="${id}o" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c[1]}"/><stop offset=".55" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[0]}"/></linearGradient>
      <linearGradient id="${id}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${holo ? '#B8A6FF' : '#4A66C4'}"/><stop offset="1" stop-color="${holo ? '#5AC8FA' : '#1B2F73'}"/></linearGradient></defs>
      <polygon points="${hex(44)}" fill="url(#${id}o)" stroke="url(#${id}o)" stroke-width="10" stroke-linejoin="round"/>
      <polygon points="${hex(33)}" fill="url(#${id}i)" stroke="url(#${id}i)" stroke-width="6" stroke-linejoin="round"/>
      <path d="M22 30 L50 14 L60 20 L30 38z" fill="#fff" opacity=".18"/>
      <g color="#fff">${ic.replace('stroke-width="2"', 'stroke-width="2.4"')}</g></svg>`;
  };

  /* Gráfica escalonada del plan */
  X.stepChart = (opts = {}) => {
    const W = 320, H = 180, padL = 8, padR = 14, top = 30, bottom = opts.todayLabel ? 30 : 14;
    const pts = X.limitSeries(), total = X.PLAN_DAYS - 1, max = pts[0].v;
    const x = d => padL + d / total * (W - padL - padR);
    const y = v => top + (1 - v / max) * (H - top - bottom);
    let d = `M${x(0)},${y(pts[0].v)}`;
    for (let i = 1; i < pts.length; i++) d += ` H${x(pts[i].day)} V${y(pts[i].v)}`;
    d += ` H${W - padR + 6}`;
    const id = X.uid();
    const dots = pts.map((p, i) => i === pts.length - 1 ? `<circle class="end" cx="${x(p.day)}" cy="${y(p.v)}" r="5.5"/>` : `<circle class="dot" cx="${x(p.day)}" cy="${y(p.v)}" r="4"/>`).join('');
    const endV = pts[pts.length - 1].v;
    const endLabel = `${endV} el ${X.fmt.short(X.quitDate())}`;
    return `<svg class="step-chart" viewBox="0 0 ${W} ${H}"><defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A46A0" stop-opacity=".22"/><stop offset="1" stop-color="#2A46A0" stop-opacity="0"/></linearGradient></defs>
      <path d="${d} V${H - bottom} H${x(0)} Z" fill="url(#${id})"/>
      ${opts.todayLabel ? `<line class="grid" x1="${x(0)}" y1="${y(pts[0].v)}" x2="${x(0)}" y2="${H - bottom}"/>` : ''}
      <path class="ln${opts.animate ? ' draw' : ''}" d="${d}" style="--len:900"/>
      ${dots}
      <text class="lab" x="${x(0)}" y="${top - 12}">${pts[0].v} al día</text>
      <text class="lab navy" x="${W - padR}" y="${opts.todayLabel ? H - 6 : y(endV) + 22}" text-anchor="end">${endLabel}</text>
      ${opts.todayLabel ? `<text class="lab mut" x="${x(0)}" y="${H - 6}" style="fill:#F28A3A">Hoy</text>` : ''}
    </svg>`;
  };

  /* Números que ruedan dígito a dígito */
  X.roll = (el, value, instant) => {
    const str = String(value);
    if (el.dataset.len !== String(str.length)) {
      el.innerHTML = [...str].map(() => `<span class="col"><span class="strip">${'0123456789'.split('').map(n => `<span>${n}</span>`).join('')}</span></span>`).join('');
      el.dataset.len = str.length;
      if (!instant) { el.offsetHeight; }
    }
    [...str].forEach((ch, i) => {
      const strip = el.children[i].firstChild;
      strip.style.transform = `translateY(${-Number(ch)}em)`;
    });
  };

  /* Cuenta hacia arriba */
  X.countUp = (el, to, { dur = 1200, fmt = v => X.fmt.num(v), from = 0 } = {}) => {
    const t0 = performance.now();
    const step = t => {
      const p = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  /* Aviso flotante */
  let toastT;
  X.toast = msg => {
    const t = X.$('#toast');
    t.textContent = msg; t.hidden = false; t.classList.remove('out');
    t.style.animation = 'none'; t.offsetHeight; t.style.animation = '';
    clearTimeout(toastT);
    toastT = setTimeout(() => { t.classList.add('out'); setTimeout(() => { t.hidden = true; }, 300); }, 2600);
  };

  /* Hoja inferior */
  X.sheet = (html, onMount) => {
    const wrap = X.$('#sheetWrap'), sh = X.$('#sheet');
    sh.innerHTML = html; sh.classList.remove('out'); wrap.hidden = false;
    const close = () => { sh.classList.add('out'); setTimeout(() => { wrap.hidden = true; }, 240); };
    X.$('#sheetScrim').onclick = close;
    X.$$('[data-close]', sh).forEach(b => b.onclick = close);
    if (onMount) onMount(sh, close);
    return close;
  };

  /* Confeti */
  X.confetti = (count = 140) => {
    const cv = X.$('#confetti'), ctx = cv.getContext('2d');
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = r.width * dpr; cv.height = r.height * dpr; ctx.scale(dpr, dpr);
    const cols = ['#2A46A0', '#4A66C4', '#F28A3A', '#19B3A3', '#E6488E', '#F2B705', '#2F86F6'];
    const ps = Array.from({ length: count }, () => ({
      x: r.width / 2 + (Math.random() - .5) * 60, y: r.height * .38,
      vx: (Math.random() - .5) * 14, vy: -Math.random() * 13 - 4,
      w: 5 + Math.random() * 6, h: 8 + Math.random() * 8, a: Math.random() * 6, va: (Math.random() - .5) * .4,
      c: cols[Math.floor(Math.random() * cols.length)]
    }));
    const t0 = performance.now();
    const tick = t => {
      ctx.clearRect(0, 0, r.width, r.height);
      ps.forEach(p => {
        p.vy += .32; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
      });
      if (t - t0 < 3200) requestAnimationFrame(tick); else ctx.clearRect(0, 0, r.width, r.height);
    };
    requestAnimationFrame(tick);
  };

  /* Anillo pequeño para los widgets */
  X.miniRing = (p, light) => `<svg class="ring-mini" viewBox="0 0 40 40"><circle cx="20" cy="20" r="16" fill="none" stroke="${light ? '#E3E8F2' : 'rgba(255,255,255,.25)'}" stroke-width="4"/><circle cx="20" cy="20" r="16" fill="none" stroke="${light ? '#2A46A0' : '#fff'}" stroke-width="4" stroke-linecap="round" stroke-dasharray="${(p * 100.5).toFixed(1)} 200" transform="rotate(-90 20 20)"/>${light ? '' : '<circle cx="20" cy="20" r="9" fill="#fff"/>'}</svg>`;
})();
