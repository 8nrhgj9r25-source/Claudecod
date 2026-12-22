/* Exhala · pestañas principales, celebraciones y hojas */
(function () {
  const S = X.S, I = X.ICON, $ = X.$, $$ = X.$$;
  const TABS = [
    { id: 'today', t: 'Hoy', ic: I.tab_today },
    { id: 'plan', t: 'Plan', ic: I.tab_plan },
    { id: 'badges', t: 'Insignias', ic: I.tab_badges },
    { id: 'jar', t: 'Hucha', ic: I.tab_jar, dot: () => !S.jarGoal },
    { id: 'squad', t: 'Grupo', ic: I.tab_squad }
  ];
  let tab = 'today', tick;

  const head = (k, t) => `<div class="page-head"><div><div class="k">${k}</div><h1>${t}</h1></div><button class="round-btn" data-profile aria-label="Perfil">${I.user}</button></div>`;
  const bindCommon = root => $$('[data-profile]', root).forEach(b => b.onclick = profileSheet);

  /* ---------- Tab bar ---------- */
  const renderTabbar = () => {
    $('#tabbar').innerHTML = TABS.map(t => `<button class="tab ${t.id === tab ? 'on' : ''}" data-tab="${t.id}">${t.ic}<span>${t.t}</span>${t.dot && t.dot() ? '<i class="dot"></i>' : ''}</button>`).join('');
    $$('#tabbar .tab').forEach(b => b.onclick = () => X.go(b.dataset.tab));
  };
  X.go = id => {
    tab = id; X.vibrate(6);
    $$('.page').forEach(p => { const on = p.dataset.tab === id; p.hidden = !on; if (on) { p.classList.remove('enter'); p.offsetHeight; p.classList.add('enter'); } });
    RENDER[id]();
    renderTabbar();
  };

  /* ================= HOY ================= */
  const R = 112, C = 2 * Math.PI * R;
  const renderToday = () => {
    const p = $('#page-today'), now = new Date(), idx = X.dayIndex(now), L = X.limitFor(idx);
    const c = X.todayCount();
    const planPct = Math.min(1, (idx + 1) / X.PLAN_DAYS);
    p.innerHTML = `
      <div class="page-head"><div><div class="k">${cap(X.fmt.head(now))}</div><h1>Hoy</h1></div><button class="round-btn" data-profile aria-label="Perfil">${I.user}</button></div>
      <button class="plan-pill" data-go="plan"><span class="d"></span><b>${S.goal === 'cut' ? 'Plan para reducir' : 'Plan para dejarlo'}</b><span class="muted">día ${Math.min(idx + 1, X.PLAN_DAYS)} de ${X.PLAN_DAYS}</span><span class="bar"><i style="width:${planPct * 100}%"></i></span>${I.chev}</button>
      <div class="ring-wrap" id="ring">
        <svg class="rg" viewBox="0 0 270 270"><circle class="trk2" cx="135" cy="135" r="${R + 8}"/><circle class="trk" cx="135" cy="135" r="${R + 8}"/>
          <circle class="arc" id="arc" cx="135" cy="135" r="${R + 8}" stroke-dasharray="${2 * Math.PI * (R + 8)}" stroke-dashoffset="${2 * Math.PI * (R + 8)}" transform="rotate(-90 135 135)"/>
          <rect class="knob" x="123" y="9" width="24" height="9" rx="4.5"/></svg>
        <div class="ring-in"><div class="num roll ${c ? '' : 'zero'}" id="cnt"></div><div class="lbl" id="cntLbl"></div></div>
        <div class="reward" id="reward"></div>
      </div>
      <div class="status-pill" id="status"></div>
      <div id="extra"></div>
      <div class="controls">
        <button class="ctl-sm" id="undo" aria-label="Deshacer">${I.undo}</button>
        <button class="ctl-plus" id="plus" aria-label="Añadir calada">${I.plus}</button>
        <button class="ctl-sm" id="plus5" aria-label="Añadir cinco">+5</button>
      </div>
      <div class="today-cards">
        <div class="card"><div class="row" style="align-items:flex-start;gap:10px"><span style="color:var(--navy-2);margin-top:3px">${I.trend.replace('<svg', '<svg width="18" height="18"')}</span><div><div class="card-title" style="font-size:17px">Hoy vs ayer</div><div class="card-sub">Desde mañana verás cómo va cada día comparado con el anterior, hora a hora.</div></div></div>
          ${tvyChart()}
          <div class="legend"><span><i></i>Hoy · ${c}</span><span><i class="dash"></i>${hasYesterday() ? 'Ayer' : 'Día de ejemplo'}</span></div></div>
        <div class="card pod-card"><span class="dev">${X.art(X.device().art)}</span><div><div class="card-title" style="font-size:16px">${X.device().t}</div><div class="card-sub" style="font-size:13px">¿Has puesto ${X.device().unit} nuevo? Tócalo cuando lo hagas.</div></div><button class="btn ghost sm" id="newPod">${S.device === 'tank' ? 'Recargar' : 'Nuevo'}</button></div>
        <div class="card"><div class="row between"><div class="card-title" style="font-size:17px">Esta semana</div><button class="link" data-go="plan">Ver todo ${I.chev}</button></div>
          <div class="legend"><span><i></i>Límite diario</span><span><i class="box"></i>Sin registrar</span></div>
          ${weekBars()}</div>
        ${S.widgetDismissed ? '' : widgetCard()}
        <button class="card nav-card" data-go="squad" style="width:100%;text-align:left"><span class="ic">${I.people}</span><div><div class="card-title" style="font-size:16px">Déjalo con un amigo</div><div class="card-sub" style="font-size:13px">Es más fácil con alguien de tu lado.</div></div>${I.chev}</button>
        ${moodCard()}
        <button class="card nav-card" id="feedback" style="width:100%;text-align:left"><span class="ic">${I.chat}</span><div><div class="card-title" style="font-size:16px">Ayúdanos a mejorar la app</div><div class="card-sub" style="font-size:13px">Cuéntanos qué arreglar o añadir. Lo leemos todo.</div></div>${I.chev}</button>
      </div>`;
    bindCommon(p);
    $$('[data-go]', p).forEach(b => b.onclick = () => X.go(b.dataset.go));
    X.roll($('#cnt', p), c, true);
    $('#plus', p).onclick = () => addPuffs(1);
    $('#plus5', p).onclick = () => addPuffs(5);
    $('#undo', p).onclick = undo;
    $('#newPod', p).onclick = podSheet;
    $('#feedback', p).onclick = feedbackSheet;
    const wd = $('#wDismiss', p); if (wd) wd.onclick = () => { S.widgetDismissed = true; X.save(); renderToday(); };
    const ds = $('#wDiscreet', p); if (ds) ds.onchange = e => { S.discreet = e.target.checked; X.save(); renderToday(); };
    bindMood(p);
    updateLive(true);
    clearInterval(tick); tick = setInterval(() => { if (tab === 'today' && !$('#page-today').hidden) updateLive(); }, 1000);
  };
  const cap = s => s[0].toUpperCase() + s.slice(1);
  const hasYesterday = () => X.logsOn(X.addDays(new Date(), -1)).length > 0;

  const updateLive = first => {
    const p = $('#page-today'); if (!p.firstChild) return;
    const pc = X.pace(), c = pc.c, free = S.freeDays.includes(X.dayKey(new Date()));
    const arc = $('#arc', p), r = 2 * Math.PI * (R + 8);
    arc.style.strokeDashoffset = r * (1 - Math.min(1, c / Math.max(1, pc.L)));
    $('#cntLbl', p).textContent = c ? `de ${pc.L} hoy` : free ? 'sin vapear hoy 🎉' : 'aún sin registrar';
    $('#cnt', p).classList.toggle('zero', !c);
    const st = $('#status', p);
    const word = S.discreet ? '' : ' calada';
    let html;
    if (pc.L === 0) html = `${I.flag}Hoy es tu día: cero caladas`;
    else if (pc.state === 'first') html = free ? `${I.check}Día sin vapear marcado` : `${I.clock}Primera del día · sin prisa`;
    else if (pc.state === 'wait') html = `${I.clock}Siguiente${word} en ${X.fmt.mmss(pc.wait)}`;
    else if (pc.state === 'limit') html = `${I.info}Has llegado a tu límite de hoy`;
    else html = `${I.check}Ritmo alcanzado · puedes tomar una si la necesitas`;
    if (st.innerHTML !== html) st.innerHTML = html;
    if (first || p.dataset.c !== String(c)) {
      p.dataset.c = c;
      const left = Math.max(0, pc.L - c);
      const mg = c * X.puffMg();
      $('#extra', p).innerHTML = c || free
        ? `<div class="left-today">${left} ${left === 1 ? 'restante' : 'restantes'} hoy</div><div class="nic">~${X.fmt.num(mg, mg && mg < 10 ? 1 : 0)} mg de nicotina en el líquido (est.) <button id="nicInfo" aria-label="Info">${I.info}</button></div>`
        : `<div class="vaped-q">¿Has vapeado hoy? Toca +. <button id="freeBtn">No he vapeado hoy ${I.check}</button></div>`;
      const fb = $('#freeBtn', p); if (fb) fb.onclick = markFree;
      const ni = $('#nicInfo', p); if (ni) ni.onclick = () => X.sheet(`<h3>Nicotina estimada</h3><p>Calculamos cuánta nicotina había en el líquido que has vapeado hoy: ${X.nicotineFor(X.dayIndex())} mg/ml × ${X.podMl()} ml por ${X.device().unit}, repartidos en unas ${X.PUFFS_PER_POD} caladas. Es una estimación: tu cuerpo absorbe solo una parte.</p><div class="stack"><button class="btn" data-close>Entendido</button></div>`);
      $('#undo', p).disabled = !c;
    }
  };

  const addPuffs = n => {
    const now = Date.now();
    for (let i = 0; i < n; i++) S.logs.push(now + i);
    const k = X.dayKey(now); S.freeDays = S.freeDays.filter(d => d !== k);
    X.save(); X.vibrate(n > 1 ? [10, 30, 10] : 14);
    const p = $('#page-today'), c = X.todayCount();
    const cnt = $('#cnt', p); X.roll(cnt, c); cnt.classList.remove('bump'); cnt.offsetHeight; cnt.classList.add('bump');
    const fly = document.createElement('div'); fly.className = 'plus-fly'; fly.textContent = `+${n}`; $('#ring', p).appendChild(fly); setTimeout(() => fly.remove(), 1000);
    // ilustración de premio dentro del anillo
    const first = c === n;
    if (first || Math.random() < .35) showReward(first ? 0 : 1 + (S.rewardIdx++ % 2));
    updateLive(true);
    $('#page-today .legend span').innerHTML = `<i></i>Hoy · ${c}`;
    refreshCharts();
    const fresh = X.checkBadges();
    if (first) setTimeout(() => X.toast('Guardado. Así sabemos cuánto vapeas de verdad.'), 300);
    if (fresh.length) setTimeout(() => celebrate(fresh[0]), 1300);
  };
  const showReward = i => {
    const rw = X.REWARDS[i], el = $('#reward'), ring = $('#ring');
    el.innerHTML = X.art(rw.art) + (rw.label ? `<span class="rl">${rw.label}</span>` : '');
    el.classList.remove('on'); ring.classList.remove('rewarding'); el.offsetHeight;
    el.classList.add('on'); ring.classList.add('rewarding');
    setTimeout(() => { el.classList.remove('on'); ring.classList.remove('rewarding'); }, 2150);
  };
  const undo = () => {
    const todays = X.logsOn(new Date()); if (!todays.length) return;
    S.logs.splice(S.logs.lastIndexOf(todays[todays.length - 1]), 1); X.save(); X.vibrate();
    X.roll($('#cnt'), X.todayCount()); updateLive(true); refreshCharts(); X.toast('Última calada deshecha');
  };
  const markFree = () => {
    const k = X.dayKey(new Date());
    if (!S.freeDays.includes(k)) S.freeDays.push(k);
    X.save(); X.vibrate([10, 40, 20]); X.confetti(120);
    renderToday();
    const fresh = X.checkBadges();
    if (fresh.length) setTimeout(() => celebrate(fresh[0]), 900); else X.toast('¡Día sin vapear! Sigue así 💙');
  };
  const refreshCharts = () => {
    const p = $('#page-today');
    const t = $('.tvy-chart', p); if (t) t.outerHTML = tvyChart();
    const w = $('.week-bars', p); if (w) w.outerHTML = weekBars();
  };

  const tvyChart = () => {
    const W = 320, H = 120, L = X.limitFor(X.dayIndex());
    const ref = hasYesterday() ? X.logsOn(X.addDays(new Date(), -1)) : null;
    const maxY = Math.max(L, X.todayCount(), ref ? ref.length : 0, 1);
    const x = h => (h - X.WAKE_START) / (X.WAKE_END - X.WAKE_START) * W;
    const y = v => H - 6 - v / maxY * (H - 16);
    let ex = '';
    for (let h = X.WAKE_START; h <= X.WAKE_END; h += .5) {
      let v;
      if (ref) { const d0 = X.midnight(X.addDays(new Date(), -1)).getTime(); v = ref.filter(t => t < d0 + h * 3600e3).length; }
      else { const u = (h - X.WAKE_START) / (X.WAKE_END - X.WAKE_START); v = L * (u - Math.sin(u * 2 * Math.PI) / (2 * Math.PI)) * .92; }
      ex += `${ex ? 'L' : 'M'}${x(h).toFixed(1)},${y(v).toFixed(1)} `;
    }
    const d0 = X.midnight(new Date()).getTime(), nowH = Math.min(X.WAKE_END, Math.max(X.WAKE_START, (Date.now() - d0) / 3600e3));
    const logs = X.logsOn(new Date());
    let td = `M0,${y(0)}`;
    for (let h = X.WAKE_START; h <= nowH + .001; h += .25) td += ` L${x(h).toFixed(1)},${y(logs.filter(t => t < d0 + h * 3600e3).length).toFixed(1)}`;
    td += ` L${x(nowH).toFixed(1)},${y(logs.length).toFixed(1)}`;
    return `<svg class="tvy-chart" viewBox="0 0 ${W} ${H}"><path class="ex" d="${ex}"/><path class="td" d="${td}"/><circle cx="${x(nowH)}" cy="${y(logs.length)}" r="4.5" fill="#2A46A0"/></svg>`;
  };

  const weekBars = () => {
    const today = X.midnight(new Date());
    const mon = X.addDays(today, -((today.getDay() + 6) % 7));
    const names = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
    const days = names.map((n, i) => { const d = X.addDays(mon, i); return { n, d, c: X.logsOn(d).length, L: X.limitFor(X.dayIndex(d)), free: S.freeDays.includes(X.dayKey(d)) }; });
    const max = Math.max(...days.map(d => Math.max(d.c, d.L)), 1);
    return `<div class="week-bars">${days.map(d => {
      const isT = d.d.getTime() === today.getTime(), has = d.c > 0 || d.free;
      return `<div class="wb"><span class="n">${has ? d.c : ''}</span><div class="ba"><i class="lim" style="bottom:${d.L / max * 100}%"></i><span class="bar ${has ? (d.c > d.L ? 'over' : '') : 'empty'}" style="${has ? `height:${Math.max(3, d.c / max * 100)}%` : ''}"></span></div><span class="d ${isT ? 'today' : ''}">${d.n}</span></div>`;
    }).join('')}</div>`;
  };

  const widgetCard = () => `<div class="card widget-card"><div class="row between" style="align-items:flex-start"><div><div class="card-title" style="font-size:17px">Añade el widget de ${X.APP_NAME}</div><div class="card-sub">Mantén pulsada tu pantalla de inicio › Editar › Añadir widget.</div></div><button class="x" id="wDismiss" aria-label="Cerrar">${I.close}</button></div>
      <div class="mock mock-home" style="margin-top:12px">${X.hasArt['fondo-widget'] ? `<img class="wall" src="${X.artSrc['fondo-widget']}" alt="">` : ''}
        <div style="position:relative"><div class="hw"><div class="top">${X.miniRing(.15, true)}<div class="plus1">+1</div></div><div><div class="t1">Siguiente${S.discreet ? '' : ' calada'} en</div><div class="t2">7:42</div><div class="t3">84 de 90${S.discreet ? '' : ' caladas'}</div></div></div><div class="hw-label">${X.APP_NAME}</div></div>
        <div class="apps" style="position:relative"><div class="app-ic"><b style="background:#111">🏃</b>Salud</div><div class="app-ic"><b style="background:#fff">⏰</b>Reloj</div><div class="app-ic"><b style="background:#fff">📝</b>Notas</div><div class="app-ic"><b style="background:#2F86F6">📁</b>Archivos</div></div></div>
      <div class="discreet"><div style="flex:1"><div class="t" style="font-size:16px">Modo discreto</div><div class="s">Oculta «calada» en la pantalla de bloqueo y en las notificaciones.</div></div><label class="switch"><input type="checkbox" id="wDiscreet" ${S.discreet ? 'checked' : ''}><i></i></label></div></div>`;

  /* Ánimo */
  const moodCard = () => {
    const k = X.dayKey(new Date()), m = S.moods[k] || {};
    const sq = [];
    for (let i = 13; i >= 0; i--) { const d = X.dayKey(X.addDays(new Date(), -i)), mm = S.moods[d]; sq.push(`<i class="${mm ? 'm' + mm.m : ''} ${i === 0 ? 'today' : ''}"></i>`); }
    return `<div class="card"><div class="row between"><div class="card-title" style="font-size:17px">¿Cómo te sientes hoy?</div><button class="link" id="moodHist">Historial ${I.chev}</button></div>
      <div class="card-sub">Toca una cara. Un segundo, sin respuestas incorrectas.</div>
      <div class="faces">${X.FACES.map((f, i) => `<button class="face ${m.m === i + 1 ? 'sel' : ''}" data-m="${i + 1}" aria-label="${X.MOOD_NAMES[i]}">${f}</button>`).join('')}</div>
      <div class="note-row"><button id="addNote">${I.note}${m.note || m.place ? 'Editar nota' : 'Añadir nota'}</button><span>${m.place ? `Hoy vapeaste más en: <b>${X.esc(m.place)}</b>` : '¿Dónde estabas cuando más vapeaste hoy?'}</span></div>
      <div style="font-weight:600;font-size:14px;margin-top:14px">Últimas 2 semanas</div>
      <div class="squares">${sq.join('')}</div><div class="sq-legend"><span>Hace 2 semanas</span><span>Hoy</span></div></div>`;
  };
  const bindMood = p => {
    const k = X.dayKey(new Date());
    $$('.face', p).forEach(f => f.onclick = () => {
      const isNew = !S.moods[k];
      S.moods[k] = Object.assign(S.moods[k] || {}, { m: Number(f.dataset.m) }); X.save(); X.vibrate();
      $$('.face', p).forEach(o => o.classList.toggle('sel', o === f));
      const sq = $$('.squares i', p); const last = sq[sq.length - 1]; last.className = `m${f.dataset.m} today`;
      if (isNew) { X.toast('Anotado. Gracias por contarlo 💙'); const fresh = X.checkBadges(); if (fresh.length) setTimeout(() => celebrate(fresh[0]), 700); }
    });
    $('#addNote', p).onclick = () => {
      const m = S.moods[k] || {};
      X.sheet(`<h3>Nota de hoy</h3><p>¿Dónde estabas cuando más vapeaste?</p>
        <div class="chips" id="places">${X.PLACES.map(pl => `<button class="chip ${m.place === pl ? 'sel' : ''}">${pl}</button>`).join('')}</div>
        <div class="field"><label>Nota</label><textarea id="noteTx" rows="3" placeholder="Lo que quieras recordar de hoy">${X.esc(m.note || '')}</textarea></div>
        <div class="btns"><button class="btn ghost" data-close>Cancelar</button><button class="btn" id="saveNote">Guardar</button></div>`, (sh, close) => {
        let place = m.place || '';
        $$('#places .chip', sh).forEach(c => c.onclick = () => { place = place === c.textContent ? '' : c.textContent; $$('#places .chip', sh).forEach(o => o.classList.toggle('sel', o.textContent === place)); });
        $('#saveNote', sh).onclick = () => { S.moods[k] = Object.assign(S.moods[k] || { m: 3 }, { note: $('#noteTx', sh).value.trim(), place }); X.save(); close(); renderToday(); X.toast('Nota guardada'); };
      });
    };
    $('#moodHist', p).onclick = () => {
      const rows = Object.keys(S.moods).sort().reverse().slice(0, 30).map(d => { const m = S.moods[d]; return `<div class="kv"><span>${X.FACES[m.m - 1]}</span><div><div class="k">${cap(X.fmt.head(X.fromKey(d)))}</div>${m.note || m.place ? `<div class="sub" style="margin-top:2px">${X.esc([m.place, m.note].filter(Boolean).join(' · '))}</div>` : ''}</div><span class="v">${X.MOOD_NAMES[m.m - 1]}</span></div>`; }).join('');
      X.sheet(`<h3>Historial de ánimo</h3>${rows || '<p>Aún no has anotado ningún día. Toca una cara para empezar.</p>'}<div class="stack"><button class="btn" data-close>Cerrar</button></div>`);
    };
  };

  /* Hojas de Hoy */
  const podSheet = () => X.sheet(`<h3>${S.device === 'tank' ? 'Recarga' : cap(X.device().unit.replace(/^un /, '')) + ' nuevo'}</h3><p>¿Marcar que has puesto ${X.device().unit} nuevo hoy?</p>
      <div class="btns"><button class="btn ghost" data-close>Cancelar</button><button class="btn" id="podOk">Confirmar</button></div>`, (sh, close) => {
    $('#podOk', sh).onclick = () => { S.pods.push(Date.now()); X.save(); close(); X.vibrate(); X.toast('Anotado. Así calculamos cuánto te dura.'); };
  });
  const feedbackSheet = () => X.sheet(`<h3>Ayúdanos a mejorar</h3><p>¿Qué arreglarías o añadirías? Se guarda en tu teléfono para que lo compartas.</p>
      <div class="field"><textarea id="fbTx" rows="4" placeholder="Escribe aquí…"></textarea></div>
      <div class="btns"><button class="btn ghost" data-close>Cancelar</button><button class="btn" id="fbOk">Enviar</button></div>`, (sh, close) => {
    $('#fbOk', sh).onclick = async () => {
      const t = $('#fbTx', sh).value.trim(); if (!t) return close();
      try { if (navigator.share) await navigator.share({ title: `Sugerencia para ${X.APP_NAME}`, text: t }); } catch (e) { /* cancelado */ }
      close(); X.toast('¡Gracias! Lo leemos todo.');
    };
  });

  /* ================= PLAN ================= */
  let pathFilter = 'all', pathOpen = false;
  const renderPlan = () => {
    const p = $('#page-plan'), idx = X.dayIndex(), steps = X.steps();
    const done = steps.filter(s => s.day <= idx).length;
    const next = steps.find(s => s.day > idx && ['limit', 'quit', 'goal'].includes(s.type));
    const after = next && steps.find(s => s.day > idx && s !== next && !['limit'].includes(s.type));
    const L = X.limitFor(idx), P = S.puffs || 60;
    const pods = S.pods.slice().sort();
    const podDays = pods.length > 1 ? (pods[pods.length - 1] - pods[0]) / X.DAY / (pods.length - 1) : X.PUFFS_PER_POD / Math.max(1, L);
    const sinceLast = pods.length ? S.logs.filter(t => t >= pods[pods.length - 1]).length : 0;
    const level = Math.max(0, 1 - sinceLast / X.PUFFS_PER_POD);
    const weekLogs = S.logs.filter(t => t > Date.now() - 7 * X.DAY).length;
    // media de los días ya cerrados de la última semana; sin datos, el límite de hoy
    const past = new Set(S.logs.filter(t => t > Date.now() - 7 * X.DAY && t < X.midnight(new Date()).getTime()).map(t => X.dayKey(t)));
    const perDay = past.size ? S.logs.filter(t => past.has(X.dayKey(t))).length / past.size : L;
    const weekCost = perDay * 7 / X.PUFFS_PER_POD * S.price;
    const quitWord = S.goal === 'cut' ? 'Meta' : 'Dejarlo';

    p.innerHTML = `${head('Paso a paso', 'Plan')}
      <div class="card"><div class="quit-head"><span class="f">${I.flag}${quitWord} · ${X.fmt.short(X.quitDate())}</span><span class="day">Día ${Math.min(idx + 1, X.PLAN_DAYS)} de ${X.PLAN_DAYS}</span></div>
        <div class="prog"><i style="width:${(idx + 1) / X.PLAN_DAYS * 100}%"></i></div>
        <div class="card-sub" style="margin-top:10px">${S.goal === 'cut' ? `Meta: ${steps[steps.length - 1].to} al día el ${X.fmt.short(X.quitDate())}.` : `Meta: dejarlo el ${X.fmt.short(X.quitDate())}.`} Tu límite diario baja cada semana.</div></div>
      <div class="card"><div class="row between"><div class="card-title">Tu progreso</div><button class="link" id="hist">Ver historial ${I.chev}</button></div>${progressBody()}</div>
      <div class="card"><div class="card-title">Tu límite, semana a semana</div><div class="card-sub">De ${P} al día a ${steps[steps.length - 1].to} el ${X.fmt.short(X.quitDate())}.</div>${X.stepChart({ todayLabel: true })}</div>
      <div class="card"><div class="row between"><div><div class="card-sub" style="margin:0">${X.device().t}</div><div class="card-title">${X.podMl()} ml ${S.device === 'tank' ? 'por recarga' : 'por ' + X.device().unit.replace(/^un /, '')}</div></div><button class="btn ghost sm" id="editPod">Editar</button></div>
        <div class="pod-detail"><div><span class="stage">Etapa ${done}/${steps.length}</span><div class="dev" style="margin-top:10px">${X.art(X.device().art)}</div></div>
          <div class="level"><div class="gauge"><i style="height:${level * 100}%"></i></div><b>${X.podMl()} ml</b><span>~${X.podMg()} mg/ml · ~${Math.round(level * 100)}% restante</span></div></div>
        <div style="margin-top:14px">
          <div class="kv">${I.chart}<span class="k">Caladas al día</span><span class="v">${L}/día</span><div class="bar"><i style="width:${L / P * 100}%"></i></div></div>
          <div class="kv">${I.drop}<span class="k">Nicotina</span><span class="v">~${X.nicotineFor(idx)} mg/ml</span><div class="bar"><i style="width:${X.nicotineFor(idx) / Math.max(1, X.podMg()) * 100}%"></i></div><span class="sub">~${X.fmt.num(weekLogs * X.puffMg(), 1)} mg esta semana</span></div>
          <div class="kv">${I.fruit}<span class="k">Sabor</span><span class="v">${X.esc(S.flavour)}</span></div>
          <div class="kv">${I.hourglass}<span class="k">${cap(X.device().unit.replace(/^un /, ''))} dura</span><span class="v">~${X.fmt.num(podDays, podDays < 10 ? 1 : 0)} días</span></div>
          <div class="kv">${I.cost}<span class="k">Coste</span><span class="v">~${X.money(weekCost, 2)}/sem</span></div>
        </div></div>
      ${next ? `<div class="card next-change"><div class="row between"><div><div class="card-sub" style="margin:0">Próximo cambio</div><div class="card-title c-limit">${next.type === 'quit' ? 'Día D' : 'Límite diario'}</div></div><span class="muted" style="font-size:13px">${X.fmt.inWeeks(next.day - idx)} · ${X.fmt.dow(next.date)}</span></div>
        <div class="big"><span class="ic">${I.trend}</span><div><span class="from">${next.from}</span> <span style="color:var(--faint)">→</span> <span class="to">${next.to}</span> <span class="delta">${next.to - next.from}</span><div class="muted" style="font-size:14px">caladas al día</div></div></div>
        <div class="prog" style="height:4px"><i style="width:${Math.max(4, (1 - (next.day - idx) / 7) * 100)}%"></i></div>
        <div class="then" style="margin-top:10px">Tu límite y tu ritmo en Hoy se actualizan solos esa mañana.</div>
        <div class="inner-card"><div class="t">No te pierdas este paso</div><div class="s">Tus recordatorios llegan en silencio al Centro de notificaciones. Activa las alertas para ver el aviso a tiempo.</div><button class="btn ghost sm" id="remBtn" style="width:100%;margin-top:12px">${S.reminders ? 'Recordatorios activados ✓' : 'Mostrarlos en la pantalla de bloqueo'}</button></div>
        ${after ? `<div class="then"><b>Después:</b> ${stepText(after)} · ${X.fmt.dow(after.date)}, ${X.fmt.short(after.date)}</div>` : ''}</div>` : ''}
      <div class="card"><div class="row between"><div class="card-title">Tu camino</div><span class="link" style="font-size:13px">${done} de ${steps.length} hechos</span></div>
        <div class="card-sub">${steps.length} pasos hasta ${S.goal === 'cut' ? 'tu meta' : 'tu día sin vapeo'}</div>
        <div class="seg">${steps.map((s, i) => `<i class="${i < done ? 'on' : ''}"></i>`).join('')}</div>
        <div class="filters">${filterChips(steps)}</div>
        <div id="path">${pathList(steps, idx)}</div></div>`;
    bindCommon(p);
    $('#hist', p).onclick = historySheet;
    $('#editPod', p).onclick = editPodSheet;
    const rb = $('#remBtn', p); if (rb) rb.onclick = async () => { try { if ('Notification' in window) S.reminders = (await Notification.requestPermission()) === 'granted'; } catch (e) { /* sin permisos */ } X.save(); renderPlan(); X.toast(S.reminders ? 'Recordatorios activados' : 'Actívalos en los ajustes del teléfono'); };
    $$('.filters .chip', p).forEach(c => c.onclick = () => { pathFilter = c.dataset.f; renderPlan(); });
    const mb = $('#moreSteps', p); if (mb) mb.onclick = () => { pathOpen = !pathOpen; renderPlan(); };
  };
  const stepText = s => ({ flavour: 'Cambia a un sabor más neutro (tabaco o sin sabor)', device: `Haz que ${X.device().unit} dure 7 días`, nicotine: `Nicotina ${s.from} → ${s.to} mg/ml`, limit: `${s.to} caladas al día`, quit: 'Día D', goal: `${s.to} al día` }[s.type]);
  const filterChips = steps => {
    const count = t => steps.filter(s => s.type === t).length;
    const f = [['all', 'Todo', ''], ['limit', 'Límite diario', '#2A46A0'], ['nicotine', 'Nicotina', '#2F86F6'], ['flavour', 'Sabor', '#1FAE79'], ['device', 'Dispositivo', '#C88A00']];
    return f.map(([id, t, col]) => `<button class="chip sm ${pathFilter === id ? 'sel' : ''}" data-f="${id}">${col ? `<span class="bul" style="background:${col}"></span>` : ''}${t}${id === 'all' ? '' : ' ' + count(id)}</button>`).join('');
  };
  const pathList = (steps, idx) => {
    let list = steps.filter(s => pathFilter === 'all' || s.type === pathFilter || (pathFilter === 'limit' && (s.type === 'quit' || s.type === 'goal')));
    const hidden = !pathOpen && pathFilter === 'all' && list.length > 6 ? list.length - 6 : 0;
    // como en la referencia: se ocultan los pasos intermedios y siempre se ve el final
    if (hidden) list = list.slice(0, 5).concat(list.slice(-1));
    let out = '', month = '', hereShown = false;
    const nextLimit = steps.find(s => s.day > idx && s.type === 'limit');
    list.forEach(s => {
      const m = X.fmt.month(s.date);
      if (m !== month) { out += `<div class="month">${m}</div>`; month = m; }
      if (!hereShown && s.day > idx) { out += `<div class="here">Estás aquí · Hoy</div>`; hereShown = true; }
      const type = s.type === 'goal' ? 'limit' : s.type;
      const ic = { limit: I.trend, flavour: I.leaf, device: I.hourglass, nicotine: I.drop, quit: I.flag }[type];
      const name = { limit: 'Límite diario', flavour: 'Sabor', device: 'Dispositivo', nicotine: 'Nicotina', quit: 'Día D' }[type];
      let body;
      if (s.type === 'quit') body = `<div class="quit-box"><div class="r" style="display:flex;justify-content:space-between"><span class="k c-quit">Día D</span><span class="w">${X.fmt.inWeeks(s.day - idx)}</span></div><div class="t">${cap(X.fmt.full(s.date))}</div><div class="s">Ni una calada más. La meta.</div></div>`;
      else {
        const t = s.type === 'limit' || s.type === 'goal' ? `<span class="from">${s.from} →</span> ${s.to} <small>caladas al día</small> <span class="delta">${s.to - s.from}</span>`
          : s.type === 'nicotine' ? `<span class="from">~${s.from} mg/ml →</span> ~${s.to} mg/ml`
            : s.type === 'flavour' ? `🍓 → 🌿 Un sabor más neutro` : `Haz que ${X.device().unit} dure 7 días`;
        body = `<div class="r"><span class="k c-${type}">${s.type === 'goal' ? 'Meta' : name}${s === nextLimit ? '<span class="next-tag">Siguiente</span>' : ''}</span><span class="w">${X.fmt.inWeeks(s.day - idx)}</span></div><div class="t">${t}</div>`;
      }
      out += `<div class="path-item" style="opacity:${s.day <= idx ? .5 : 1}"><div class="date"><span>${X.fmt.dow(s.date)}</span><b>${s.date.getDate()}</b></div><span class="tl-ic bg-${type}">${ic}</span><div class="body">${body}</div></div>`;
    });
    if (hidden || (pathOpen && pathFilter === 'all')) out += `<button class="more-btn" id="moreSteps">${pathOpen ? 'Mostrar menos' : `Mostrar ${hidden} pasos más`} ${I.down.replace('<svg', `<svg style="transform:rotate(${pathOpen ? 180 : 0}deg)"`)}</button>`;
    return out;
  };
  const progressBody = () => {
    const today = X.midnight(new Date()), days = [];
    for (let d = X.startDate(); d < today; d = X.addDays(d, 1)) if (X.logsOn(d).length || S.freeDays.includes(X.dayKey(d))) days.push(d);
    if (days.length < 2) return '<div class="card-sub" style="margin-top:10px">Registra unos días y aquí verás tu progreso.</div>';
    const last = X.logsOn(days[days.length - 1]).length;
    const diff = Math.round((1 - last / Math.max(1, S.puffs)) * 100);
    const pts = days.slice(-14).map(d => X.logsOn(d).length), max = Math.max(S.puffs, ...pts);
    const W = 300, H = 70, x = i => pts.length > 1 ? i / (pts.length - 1) * W : W / 2, y = v => H - 4 - v / max * (H - 8);
    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:70px;margin-top:12px;overflow:visible"><line x1="0" x2="${W}" y1="${y(S.puffs)}" y2="${y(S.puffs)}" stroke="#C9D1E3" stroke-dasharray="3 4"/><path d="${pts.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ')}" fill="none" stroke="#2A46A0" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>${pts.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="3.5" fill="#fff" stroke="#2A46A0" stroke-width="2"/>`).join('')}</svg>
      <div class="card-sub" style="margin-top:8px">${days.length} días registrados. ${diff > 0 ? `Ayer vapeaste un <b style="color:var(--navy-2)">${diff}% menos</b> que cuando empezaste.` : `Ayer: ${last} caladas. Sigue registrando, cada día cuenta.`}</div>`;
  };
  const historySheet = () => {
    const rows = [];
    for (let d = X.midnight(new Date()); d >= X.startDate(); d = X.addDays(d, -1)) {
      const c = X.logsOn(d).length, L = X.limitFor(X.dayIndex(d)), free = S.freeDays.includes(X.dayKey(d));
      rows.push(`<div class="kv">${c > L ? I.info : I.check}<div><div class="k">${cap(X.fmt.head(d))}</div><div class="sub" style="margin-top:2px">Límite ${L}</div></div><span class="v">${free ? 'Sin vapear 🎉' : c ? `${c} caladas` : '—'}</span></div>`);
      if (rows.length > 60) break;
    }
    X.sheet(`<h3>Historial</h3>${rows.join('')}<div class="stack"><button class="btn" data-close>Cerrar</button></div>`);
  };
  const editPodSheet = () => X.sheet(`<h3>Tu ${X.device().t.toLowerCase()}</h3><p>Ajusta los datos de tu líquido. El plan se recalcula solo.</p>
      <div class="field"><label>Mililitros por ${X.device().unit.replace(/^un /, '')}</label><input id="eMl" type="number" inputmode="decimal" step="0.5" value="${X.podMl()}"></div>
      <div class="field"><label>Nicotina (mg/ml)</label><input id="eMg" type="number" inputmode="decimal" step="1" value="${X.podMg()}"></div>
      <div class="field"><label>Sabor</label><input id="eFl" type="text" value="${X.esc(S.flavour)}"></div>
      <div class="field"><label>Precio de ${X.device().unit} (${S.currency})</label><input id="ePr" type="number" inputmode="decimal" step="0.5" value="${S.price}"></div>
      <div class="btns"><button class="btn ghost" data-close>Cancelar</button><button class="btn" id="eOk">Guardar</button></div>`, (sh, close) => {
    $('#eOk', sh).onclick = () => {
      const n = id => parseFloat($(id, sh).value.replace(',', '.'));
      if (n('#eMl') > 0) S.podMl = n('#eMl');
      if (n('#eMg') >= 0) S.podMg = n('#eMg');
      if (n('#ePr') >= 0) S.price = n('#ePr');
      S.flavour = $('#eFl', sh).value.trim() || S.flavour;
      X.save(); close(); renderPlan(); X.toast('Plan actualizado');
    };
  });

  /* ================= INSIGNIAS ================= */
  const renderBadges = () => {
    const p = $('#page-badges'), st = X.badgeStats();
    const got = Object.keys(S.badges).length;
    p.innerHTML = `${head(`${got} de ${X.BADGE_GROUPS.length * 4} conseguidas`, 'Insignias')}` + X.BADGE_GROUPS.map(g => {
      const n = g.goals.filter((_, i) => S.badges[`${g.id}-${i}`]).length;
      return `<div class="card badge-sec"><div class="row between"><div class="card-title">${g.t}</div><span class="muted" style="font-size:14px">${n}/4</span></div>
        <div class="badge-row">${X.TIERS.map((t, i) => { const on = !!S.badges[`${g.id}-${i}`]; return `<button class="badge ${on ? 'on' : ''}" data-g="${g.id}" data-i="${i}">${X.badgeSVG(g.icon, on ? t.id : null)}${t.t}</button>`; }).join('')}</div></div>`;
    }).join('');
    bindCommon(p);
    $$('.badge', p).forEach(b => b.onclick = () => {
      const g = X.BADGE_GROUPS.find(x => x.id === b.dataset.g), i = Number(b.dataset.i), on = S.badges[`${g.id}-${i}`];
      const goal = g.goals[i], have = Math.min(st[g.id], goal);
      const goalTxt = g.id === 'jar' ? g.desc(X.money(goal)) : g.desc(goal);
      X.sheet(`<div style="width:120px;margin:4px auto 0">${X.badgeSVG(g.icon, on ? X.TIERS[i].id : null)}</div>
        <h3 style="text-align:center;margin-top:10px">${X.TIERS[i].t} · ${g.t}</h3><p style="text-align:center">${goalTxt}</p>
        <div class="prog"><i style="width:${have / goal * 100}%"></i></div><p style="text-align:center;font-size:13px">${on ? `Conseguida el ${X.fmt.long(new Date(on))}` : `${g.id === 'jar' ? X.money(have) : have} de ${g.id === 'jar' ? X.money(goal) : goal}`}</p>
        <div class="stack">${on ? `<button class="btn" id="shareB">${I.share}Compartir</button>` : ''}<button class="btn ghost" data-close>Cerrar</button></div>`, (sh, close) => {
        const s = $('#shareB', sh); if (s) s.onclick = () => { shareBadge(g, i); close(); };
      });
    });
  };
  const shareBadge = async (g, i) => {
    const text = `He conseguido la insignia ${X.TIERS[i].t} · ${g.t} en ${X.APP_NAME} 💙`;
    try { if (navigator.share) await navigator.share({ title: X.APP_NAME, text }); else { await navigator.clipboard.writeText(text); X.toast('Copiado para compartir'); } } catch (e) { /* cancelado */ }
  };

  /* ================= HUCHA ================= */
  const renderJar = () => {
    const p = $('#page-jar'), saved = X.savedTotal(), g = S.jarGoal;
    const pct = g ? Math.min(100, Math.round(saved / g.amount * 100)) : 40;
    p.innerHTML = `${head('Dinero que no gastas en vapear', 'Hucha')}
      <div class="jar-hero">${g ? '' : '<span class="ex">Ejemplo</span>'}${X.art('hucha-monedas')}<div class="pct">${pct}%<small>${g ? X.money(saved) : '+10%'}</small></div></div>
      ${g ? `<div class="jar-title">${X.esc(g.emoji)} ${X.esc(g.name)}</div><div class="jar-sub">Llevas ${X.money(saved, saved < 10 ? 2 : 0)} de ${X.money(g.amount)}. Cada ${X.device().unit} que hagas durar más suma aquí.</div>
        <div class="jar-stats"><div class="card"><b>${X.money(X.yearCost() / 52)}</b><span>ahorro posible por semana</span></div><div class="card"><b>${g.amount > saved ? Math.ceil((g.amount - saved) / Math.max(.01, X.yearCost() / 365)) : 0} días</b><span>para tu meta a este ritmo</span></div></div>
        <div style="margin-top:16px"><button class="btn ghost" id="jarEdit">Cambiar meta</button></div>`
      : `<div class="jar-title">Llena un bote con el dinero que guardas</div><div class="jar-sub">Haz que cada ${X.device().unit.replace(/^un /, '')} dure un poco más, y el dinero que no gastes acaba aquí.</div>
        <div style="margin-top:22px"><button class="btn" id="jarEdit">Elige para qué ahorras</button></div>`}`;
    bindCommon(p);
    $('#jarEdit', p).onclick = jarSheet;
  };
  const jarSheet = () => {
    const g = S.jarGoal || { name: '', amount: Math.round(X.yearCost() / 2 / 10) * 10 || 100, emoji: '✈️' };
    const emos = ['✈️', '🎧', '👟', '🎮', '🍣', '🎁', '💻', '🏖️'];
    X.sheet(`<h3>¿Para qué ahorras?</h3><p>Ponle nombre a tu meta. Cada día que vapees menos de lo que solías, suma.</p>
      <div class="chips" id="emos">${emos.map(e => `<button class="chip ${g.emoji === e ? 'sel' : ''}">${e}</button>`).join('')}</div>
      <div class="field"><label>Meta</label><input id="jName" type="text" placeholder="Unos cascos, un viaje…" value="${X.esc(g.name)}"></div>
      <div class="field"><label>Cantidad (${S.currency})</label><input id="jAmt" type="number" inputmode="decimal" value="${g.amount}"></div>
      <div class="btns"><button class="btn ghost" data-close>Cancelar</button><button class="btn" id="jOk">Guardar</button></div>`, (sh, close) => {
      let emoji = g.emoji;
      $$('#emos .chip', sh).forEach(c => c.onclick = () => { emoji = c.textContent; $$('#emos .chip', sh).forEach(o => o.classList.toggle('sel', o === c)); });
      $('#jOk', sh).onclick = () => {
        const amount = parseFloat($('#jAmt', sh).value.replace(',', '.'));
        S.jarGoal = { name: $('#jName', sh).value.trim() || 'Mi meta', amount: amount > 0 ? amount : 100, emoji };
        X.save(); close(); renderJar(); renderTabbar(); X.confetti(80); X.toast('Meta guardada');
      };
    });
  };

  /* ================= GRUPO ================= */
  const renderSquad = () => {
    const p = $('#page-squad'), sq = S.squad, col = X.SQUAD_COLORS[sq.color];
    const initial = (sq.name.trim()[0] || '?').toUpperCase();
    p.innerHTML = `${head('Déjalo conmigo', 'Grupo')}
      <div class="card squad-hero"><div class="avs"><span class="av" style="background:#F28A3A">S</span><span class="av" style="background:#19B3A3">J</span><span class="av" style="background:#E6488E">M</span><span class="av plus">+</span></div>
        <h2>Dejarlo es más fácil con alguien de tu lado</h2>
        <p>Invita a un amigo que también quiera dejarlo, o a alguien que te anime. Veréis el registro y la racha del otro. Nunca tus caladas, a menos que tú quieras.</p>
        <div class="six"><span><b>6 veces más probable dejarlo.</b> Eso es lo que se multiplicó el éxito de los fumadores cuando su pareja lo dejó con ellos.</span>${I.info}</div></div>
      <div class="card"><div class="card-title">Cómo te ve tu grupo</div>
        <div class="me-row"><div class="me-av" id="meAv" style="background:${col}">${X.esc(initial)}</div><div class="field"><label>Nombre</label><input id="sqName" type="text" maxlength="24" placeholder="Tu nombre" value="${X.esc(sq.name)}"></div></div>
        <div class="field" style="margin-top:14px"><label>Tu color</label></div>
        <div class="colors">${X.SQUAD_COLORS.map((c, i) => `<button style="background:${c};color:${c}" class="${i === sq.color ? 'sel' : ''}" data-c="${i}" aria-label="Color ${i + 1}">${I.check}</button>`).join('')}</div>
        <div style="margin-top:14px">
          <div class="tog-row">${I.calendar.replace('<svg', '<svg class="i"')}<span>Compartir mi recuento de días</span><label class="switch"><input type="checkbox" id="sqDays" ${sq.shareDays ? 'checked' : ''}><i></i></label></div>
          <div class="tog-row">${I.chart.replace('<svg', '<svg class="i"')}<span>Compartir mis caladas de hoy</span><label class="switch"><input type="checkbox" id="sqPuffs" ${sq.sharePuffs ? 'checked' : ''}><i></i></label></div>
        </div>
        <div class="fine">Tu grupo siempre ve tu registro y tu racha. El recuento de días y las caladas, solo si los activas. Puedes cambiarlo cuando quieras.</div>
        <button class="btn" id="sqGo" style="margin-top:16px" ${sq.name.trim() ? '' : 'disabled'}>${sq.created ? `${I.share}Invitar a un amigo` : 'Crear mi grupo'}</button>
        <div class="center-fine">Solo amigos, con enlace de invitación. Sin desconocidos ni perfiles públicos.</div></div>`;
    bindCommon(p);
    const nameIn = $('#sqName', p), av = $('#meAv', p), go = $('#sqGo', p);
    nameIn.oninput = () => { sq.name = nameIn.value; av.textContent = (sq.name.trim()[0] || '?').toUpperCase(); go.disabled = !sq.name.trim(); X.save(); };
    $$('.colors button', p).forEach(b => b.onclick = () => { sq.color = Number(b.dataset.c); av.style.background = X.SQUAD_COLORS[sq.color]; $$('.colors button', p).forEach(o => o.classList.toggle('sel', o === b)); X.save(); X.vibrate(); });
    $('#sqDays', p).onchange = e => { sq.shareDays = e.target.checked; X.save(); };
    $('#sqPuffs', p).onchange = e => { sq.sharePuffs = e.target.checked; X.save(); };
    go.onclick = async () => {
      if (!sq.created) {
        sq.created = true; sq.code = Math.random().toString(36).slice(2, 8); X.save();
        const fresh = X.checkBadges(); renderSquad();
        if (fresh.length) celebrate(fresh[0]); else X.toast('Grupo creado');
        return;
      }
      const url = `${location.origin}${location.pathname}#unirse=${sq.code}`;
      const text = `${sq.name} te invita a su grupo en ${X.APP_NAME} para dejar el vapeo juntos.`;
      try { if (navigator.share) await navigator.share({ title: X.APP_NAME, text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); X.toast('Enlace copiado'); } } catch (e) { /* cancelado */ }
    };
  };

  /* ---------- Celebración de insignia ---------- */
  const celebrate = ({ g, i }) => {
    const el = $('#celebrate'), tier = X.TIERS[i];
    const big = i === 0 && g.id === 'show' && X.hasArt['insignia-bronce'] ? X.art('insignia-bronce') : X.badgeSVG(g.icon, tier.id);
    el.innerHTML = `<div class="rays"></div><div class="big-badge">${big}</div><div class="kick">NUEVA INSIGNIA</div><h2>${tier.t} · ${g.t}</h2><p>${g.id === 'jar' ? g.desc(X.money(g.goals[i])) : g.desc(g.goals[i])}</p>
      <div class="btns"><button class="btn" id="cShare">Compartir</button><button class="btn ghost" id="cOk">¡Genial!</button></div>`;
    el.hidden = false; el.classList.remove('out'); el.classList.add('in');
    X.vibrate([20, 50, 20]); setTimeout(() => X.confetti(160), 250);
    const close = () => { el.classList.add('out'); setTimeout(() => { el.hidden = true; }, 300); if (tab === 'badges') renderBadges(); };
    $('#cOk', el).onclick = close;
    $('#cShare', el).onclick = () => { shareBadge(g, i); close(); };
  };
  X.celebrate = celebrate;

  /* ---------- Perfil / ajustes ---------- */
  const profileSheet = () => X.sheet(`<h3>Tu perfil</h3><p>${S.goal === 'cut' ? 'Plan para reducir' : 'Plan para dejarlo'} · empezaste el ${X.fmt.long(X.startDate())}.</p>
      <div style="margin-top:12px">
        <div class="tog-row">${I.bell.replace('<svg', '<svg class="i"')}<span>Recordatorios</span><label class="switch"><input type="checkbox" id="pRem" ${S.reminders ? 'checked' : ''}><i></i></label></div>
        <div class="tog-row">${I.lock.replace('<svg', '<svg class="i"')}<span>Modo discreto</span><label class="switch"><input type="checkbox" id="pDis" ${S.discreet ? 'checked' : ''}><i></i></label></div>
        <div class="kv">${I.chart}<span class="k">Caladas al día al empezar</span><span class="v">${S.puffs}</span></div>
        <div class="kv">${I.cost}<span class="k">Precio de ${X.device().unit}</span><span class="v">${X.money(S.price, S.price % 1 ? 2 : 0)}</span></div>
      </div>
      <div class="stack"><button class="btn ghost" id="pRedo">Repetir la configuración</button><button class="btn ghost" id="pReset" style="color:var(--red)">Borrar todos mis datos</button><button class="btn" data-close>Cerrar</button></div>`, (sh, close) => {
    $('#pRem', sh).onchange = async e => { if (e.target.checked) { try { S.reminders = 'Notification' in window && (await Notification.requestPermission()) === 'granted'; } catch (er) { S.reminders = false; } e.target.checked = S.reminders; } else S.reminders = false; X.save(); };
    $('#pDis', sh).onchange = e => { S.discreet = e.target.checked; X.save(); RENDER[tab](); };
    $('#pRedo', sh).onclick = () => { S.onboarded = false; S.obStep = 0; X.save(); close(); X.startOnboarding(); };
    $('#pReset', sh).onclick = () => { if (confirm('¿Seguro? Se borrará todo lo que has registrado.')) X.reset(); };
  });

  const RENDER = { today: renderToday, plan: renderPlan, badges: renderBadges, jar: renderJar, squad: renderSquad };
  X.enterMain = () => {
    $('#onboarding').hidden = true; $('#main').hidden = false;
    $('#sosFab').onclick = () => X.openSOS();
    X.go(location.hash.startsWith('#unirse') ? 'squad' : 'today');
    // primera visita del día: insignias pendientes
    const fresh = X.checkBadges(); if (fresh.length) setTimeout(() => celebrate(fresh[0]), 600);
  };
  X.renderTab = () => RENDER[tab]();
})();
