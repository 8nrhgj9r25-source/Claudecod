/* Exhala · onboarding (13 pasos) */
(function () {
  const S = X.S, I = X.ICON, $ = X.$, $$ = X.$$;
  let timers = [];
  const later = (fn, ms) => { const t = setTimeout(fn, ms); timers.push(t); return t; };
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const refresh = () => X.obUpdateFoot();

  const title = (t, sub) => `<h1 class="ob-title">${t}</h1>${sub ? `<p class="ob-sub">${sub}</p>` : ''}`;
  const unitOf = () => X.device().unit;

  const STEPS = [
    /* 0 · Objetivo */
    {
      valid: () => !!S.goal,
      html: () => `${title('¿Qué quieres hacer?')}
        <button class="goal-card ${S.goal === 'quit' ? 'sel' : ''}" data-goal="quit">
          <svg class="chart" viewBox="0 0 300 130">
            <line class="base" x1="14" y1="112" x2="286" y2="112"/>
            <path class="path draw" d="M16 22 H70 V44 H118 V66 H166 V88 H214 V110 H262"/>
            <circle cx="16" cy="22" r="7" fill="currentColor" class="cap"/>
            <path d="M264 111 V72" stroke="#F28A3A" stroke-width="3.5" stroke-linecap="round"/><path d="M264 72 L244 80 L264 88 Z" fill="#F28A3A"/>
          </svg>
          <div class="foot"><div><h3>Dejar de vapear</h3><p>Llegar a cero con un día para dejarlo</p></div><span class="check-dot">${I.check}</span></div>
        </button>
        <button class="goal-card ${S.goal === 'cut' ? 'sel' : ''}" data-goal="cut">
          <svg class="chart" viewBox="0 0 300 130">
            <line class="base" x1="14" y1="112" x2="286" y2="112"/>
            <path class="path draw" d="M16 22 H72 V38 H132 V52 H192 V64 H256"/>
            <circle cx="16" cy="22" r="7" fill="currentColor" class="cap"/>
            <circle cx="258" cy="64" r="8" fill="#F28A3A"/>
          </svg>
          <div class="foot"><div><h3>Reducir</h3><p>Menos caladas, paso a paso</p></div><span class="check-dot">${I.check}</span></div>
        </button>`,
      mount: b => {
        $$('.goal-card', b).forEach(c => {
          const p = $('.path', c); p.style.setProperty('--len', Math.ceil(p.getTotalLength()));
          const paint = () => { $('.cap', c).style.color = c.classList.contains('sel') ? '#2A46A0' : '#B7BFD3'; };
          paint();
          c.onclick = () => {
            S.goal = c.dataset.goal; X.save(); X.vibrate();
            $$('.goal-card', b).forEach(o => { o.classList.toggle('sel', o === c); $('.cap', o).style.color = o === c ? '#2A46A0' : '#B7BFD3'; });
            refresh();
          };
        });
      }
    },

    /* 1 · Motivos */
    {
      valid: () => S.reasons.length > 0,
      html: () => `${title(S.goal === 'cut' ? '¿Por qué quieres reducir?' : '¿Por qué quieres dejarlo?', 'Elige todas las que quieras.')}
        <div class="opt-list">${X.REASONS.map((r, i) => `
          <button class="opt rise ${S.reasons.includes(r.id) ? 'sel' : ''}" data-id="${r.id}" style="animation-delay:${80 + i * 70}ms">
            <span class="emo">${r.emo}</span><span class="txt"><div class="t">${r.t}</div><div class="s">${r.s}</div></span><span class="check-dot">${I.check}</span>
          </button>`).join('')}</div>`,
      mount: b => $$('.opt', b).forEach(o => o.onclick = () => {
        const id = o.dataset.id;
        S.reasons = S.reasons.includes(id) ? S.reasons.filter(x => x !== id) : S.reasons.concat(id);
        o.classList.toggle('sel'); X.save(); X.vibrate(); refresh();
      })
    },

    /* 2 · Dispositivo */
    {
      valid: () => !!S.device,
      html: () => `${title('¿Con qué vapeas?')}
        <div class="opt-list">${X.DEVICES.map((d, i) => `
          <button class="opt device rise ${S.device === d.id ? 'sel' : ''}" data-id="${d.id}" style="animation-delay:${80 + i * 80}ms">
            <span class="dev">${X.art(d.art)}</span>
            <span class="txt"><div class="t">${d.t}</div><div class="s">${d.s}</div></span><span class="check-dot">${I.check}</span>
          </button>`).join('')}</div>`,
      mount: b => $$('.opt', b).forEach(o => o.onclick = () => {
        if (S.device !== o.dataset.id) S.puffs = null;          // nuevo dispositivo, nueva estimación
        S.device = o.dataset.id; X.save(); X.vibrate();
        $$('.opt', b).forEach(x => x.classList.toggle('sel', x === o)); refresh();
      })
    },

    /* 3 · Caladas al día */
    {
      valid: () => S.puffs > 0,
      html: () => {
        const guess = X.device().guess;
        if (!S.puffs) { S.puffs = guess; X.save(); }
        const ticks = [];
        for (let v = 0; v <= 180; v += 5) {
          const x = (v / 180 * 330).toFixed(1), major = v % 50 === 0;
          ticks.push(`<line class="tk ${major ? 'major' : ''}" x1="${x}" x2="${x}" y1="${major ? 6 : 14}" y2="40"/>`);
        }
        return `${title('¿Cuántas caladas al día?')}
          <div class="tip rise">Según tus respuestas, unas ${guess} al día. Ajústalo si no te cuadra.</div>
          <div class="big-roll"><span class="roll" id="pfRoll"></span></div>
          <div class="big-cap">caladas al día</div>
          <div class="ruler" id="ruler" tabindex="0" role="slider" aria-label="Caladas al día" aria-valuemin="5" aria-valuemax="180">
            <svg viewBox="0 0 330 46">${ticks.join('')}
              <line class="sugg" x1="${guess / 180 * 330}" x2="${guess / 180 * 330}" y1="2" y2="44"/>
              <line class="marker" id="rMark" x1="0" x2="0" y1="0" y2="46"/></svg>
            <div class="labels">${[50, 100, 150].map(v => `<span style="left:${v / 180 * 100}%">${v}</span>`).join('')}</div>
          </div>
          <svg class="barcode" id="barcode" viewBox="0 0 330 40" preserveAspectRatio="none"></svg>
          <div class="barcode-legend"><span>7:00</span><span>23:00</span></div>
          <p class="center-note" id="pfNote"></p>`;
      },
      mount: b => {
        const roll = $('#pfRoll', b), ruler = $('#ruler', b), mark = $('#rMark', b), bc = $('#barcode', b), note = $('#pfNote', b);
        let first = true;
        const paint = () => {
          const v = S.puffs;
          X.roll(roll, v, first); first = false;
          const x = v / 180 * 330; mark.setAttribute('x1', x); mark.setAttribute('x2', x);
          ruler.setAttribute('aria-valuenow', v);
          let rs = '', seed = 7;
          const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
          for (let i = 0; i < v; i++) { const bx = (i + .5) / v * 330 + (rnd() - .5) * (330 / v) * .6; rs += `<rect x="${bx.toFixed(1)}" y="${(4 + rnd() * 6).toFixed(1)}" width="1.7" height="${(26 + rnd() * 10).toFixed(1)}" rx=".8"/>`; }
          bc.innerHTML = rs;
          note.textContent = `Más o menos una calada cada ${Math.max(1, Math.round(960 / v))} minutos mientras estás despierto`;
        };
        paint();
        const setFrom = e => {
          const r = ruler.getBoundingClientRect();
          const v = Math.round(Math.min(180, Math.max(5, (e.clientX - r.left) / r.width * 180)));
          if (v !== S.puffs) { S.puffs = v; X.vibrate(4); paint(); X.save(); }
        };
        ruler.addEventListener('pointerdown', e => { ruler.setPointerCapture(e.pointerId); setFrom(e); });
        ruler.addEventListener('pointermove', e => { if (e.buttons) setFrom(e); });
        ruler.addEventListener('keydown', e => {
          const d = e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -1 : 0;
          if (d) { S.puffs = Math.min(180, Math.max(5, S.puffs + d)); paint(); X.save(); e.preventDefault(); }
        });
      }
    },

    /* 4 · Precio */
    {
      valid: () => S.price > 0,
      html: () => `${title(`¿Cuánto te cuesta ${unitOf()}?`)}
        <div class="card price-card rise">
          <div class="price-in"><input id="priceIn" type="text" inputmode="decimal" value="${X.fmt.num(S.price, S.price % 1 ? 2 : 0)}" aria-label="Precio"><span class="cur" id="curCode">${S.currency}</span></div>
          <div class="lbl">Precio</div>
          <div class="steppers"><button class="round-btn" data-d="-0.5" aria-label="Menos">−</button><button class="round-btn" data-d="0.5" aria-label="Más">+</button></div>
        </div>
        <div class="cur-label">Moneda</div>
        <div class="chips">${X.CURRENCIES.map(c => `<button class="chip ${S.currency === c.id ? 'sel' : ''}" data-c="${c.id}">${c.label}</button>`).join('')}</div>`,
      mount: b => {
        const inp = $('#priceIn', b);
        const fit = () => { inp.style.width = `${Math.max(2, inp.value.length + .6)}ch`; };
        fit();
        inp.oninput = () => { const v = parseFloat(inp.value.replace(',', '.')); S.price = isFinite(v) ? Math.max(0, v) : 0; fit(); X.save(); refresh(); };
        inp.onfocus = () => inp.select();
        $$('.steppers button', b).forEach(btn => btn.onclick = () => {
          S.price = Math.max(0, Math.round((S.price + Number(btn.dataset.d)) * 100) / 100);
          inp.value = X.fmt.num(S.price, S.price % 1 ? 2 : 0); fit(); X.save(); X.vibrate(); refresh();
        });
        $$('.chip', b).forEach(c => c.onclick = () => {
          S.currency = c.dataset.c; X.save(); X.vibrate();
          $$('.chip', b).forEach(o => o.classList.toggle('sel', o === c)); $('#curCode', b).textContent = S.currency;
        });
      }
    },

    /* 5 · Cómo funciona tu plan */
    {
      valid: () => true,
      html: () => `${title('Cómo funciona tu plan')}
        <div class="card demo-card rise" id="demo">
          <div class="demo-a"><div class="n roll" id="demoN"></div><div class="of">de ${S.puffs} hoy</div><button class="plus-ball" id="demoPlus">+1</button></div>
          <div class="demo-b" id="demoB"><div class="mg" id="demoMg">${X.podMg()} mg/ml</div><div class="bars"><i></i><i></i><i></i></div></div>
        </div>
        <p class="demo-caption" id="demoCap"></p>`,
      mount: b => {
        const demo = $('#demo', b), nEl = $('#demoN', b), plus = $('#demoPlus', b), cap = $('#demoCap', b), B = $('#demoB', b), mg = $('#demoMg', b);
        const bars = $$('.bars i', b);
        let n = 1;
        const capA = 'Toca + por cada calada. Tu límite baja un poco cada pocos días.';
        const capB = 'Tu nicotina baja, un nivel cada vez.';
        const setCap = t => { cap.style.opacity = 0; later(() => { cap.textContent = t; cap.style.opacity = 1; }, 250); };
        X.roll(nEl, n, true); cap.textContent = capA;
        const tap = () => { n++; X.roll(nEl, n); plus.classList.add('tap'); later(() => plus.classList.remove('tap'), 160); };
        plus.onclick = () => { tap(); X.vibrate(); };
        const cycle = () => {
          demo.classList.remove('b'); n = 1; X.roll(nEl, n); setCap(capA);
          later(tap, 1300); later(tap, 2400);
          later(() => {
            demo.classList.add('b'); B.classList.remove('zero'); mg.textContent = `${X.podMg()} mg/ml`; setCap(capB);
            [160, 76, 16].forEach((h, i) => { bars[i].style.height = h + 'px'; });
          }, 3800);
          later(() => { B.classList.add('zero'); mg.textContent = '0 mg/ml'; [130, 60, 12].forEach((h, i) => { bars[i].style.height = h + 'px'; }); }, 5600);
          later(cycle, 8200);
        };
        [160, 76, 16].forEach((h, i) => { bars[i].style.height = h + 'px'; });
        cycle();
      }
    },

    /* 6 · ¿Antojo? */
    {
      valid: () => true,
      html: () => `${title('¿Antojo? No estás solo')}
        <div class="craving">
          <div class="sos-ball">SOS</div>
          <div class="bubbles">
            <div class="bubble"><span class="av" style="background:#F28A3A">L</span>Tú puedes</div>
            <div class="bubble"><span class="av" style="background:#19B3A3">M</span>Orgullosa de ti</div>
            <div class="bubble"><span class="av" style="background:#2F86F6">S</span>Te ha mandado ánimos 🔥</div>
          </div>
        </div>
        <p class="ob-sub" style="color:var(--ink-2);font-size:17px">Toca SOS y tu grupo te anima al momento.</p>
        <div class="mind-title">Luego, distrae la mente</div>
        <div class="tiles"><div class="tile rise" style="animation-delay:.2s"><span class="e">🎮</span>Minijuegos</div><div class="tile rise" style="animation-delay:.3s"><span class="e">📖</span>Historias reales</div><div class="tile rise" style="animation-delay:.4s"><span class="e">🌬️</span>Una respiración rápida</div></div>`,
      mount: b => $$('.bubble', b).forEach((el, i) => later(() => el.classList.add('on'), 500 + i * 650))
    },

    /* 7 · Pantalla de bloqueo */
    {
      valid: () => true,
      html: () => {
        const wall = X.hasArt['fondo-widget'] ? `<img class="wall" src="${X.artSrc['fondo-widget']}" alt="">` : '';
        return `${title('Tu ritmo en la pantalla de bloqueo', 'Registra una calada con un toque, sin abrir la app.')}
          <div class="mock mock-lock rise">${wall}
            <div class="lw">${X.miniRing(.25)}<div><div class="t1" data-d="Siguiente en|Siguiente calada en"></div><div class="t2">7:54</div><div class="t3">Esa llegó antes de tiempo. No pasa nada.</div></div><div class="plus1">+1</div>
              <div class="foot"><span data-d="84 de 90 restantes|84 de 90 caladas restantes"></span><i></i></div></div>
          </div>
          <div class="mock mock-home rise" style="animation-delay:.15s">${wall}
            <div style="position:relative"><div class="hw"><div class="top">${X.miniRing(.15, true)}<div class="plus1">+1</div></div><div><div class="t1" data-d="Siguiente en|Siguiente calada en"></div><div class="t2">7:42</div><div class="t3" data-d="84 de 90|84 de 90 caladas"></div></div></div><div class="hw-label">${X.APP_NAME}</div></div>
            <div class="apps" style="position:relative">
              <div class="app-ic"><b style="background:#111">🏃</b>Salud</div><div class="app-ic"><b style="background:#fff">⏰</b>Reloj</div>
              <div class="app-ic"><b style="background:#fff">📝</b>Notas</div><div class="app-ic"><b style="background:#2F86F6">📁</b>Archivos</div>
            </div>
          </div>
          <div class="discreet"><div style="flex:1"><div class="t">Modo discreto</div><div class="s">Oculta «calada» en la pantalla de bloqueo y en las notificaciones.</div></div>
            <label class="switch"><input type="checkbox" id="discreet" ${S.discreet ? 'checked' : ''}><i></i></label></div>`;
      },
      mount: b => {
        const paint = () => $$('[data-d]', b).forEach(el => { const [d, n] = el.dataset.d.split('|'); el.textContent = S.discreet ? d : n; });
        paint();
        $('#discreet', b).onchange = e => { S.discreet = e.target.checked; X.save(); X.vibrate(); paint(); };
      }
    },

    /* 8 · Tus números reales */
    {
      valid: () => true,
      html: () => {
        const tl = X.steps().filter(s => s.type !== 'limit');
        const row = s => {
          const m = {
            flavour: ['flavour', I.leaf, 'Sabor', 'Un sabor más neutro (opcional)'],
            device: ['device', I.hourglass, 'Dispositivo', `Haz que ${unitOf()} dure 7 días`],
            nicotine: ['nicotine', I.drop, 'Nicotina', `${s.from} mg/ml → ${s.to} mg/ml`],
            quit: ['quit', I.flag, 'Día D', 'Se acabó: ni una calada más'],
            goal: ['limit', I.flag, 'Meta', `${s.to} caladas al día`]
          }[s.type];
          return `<div class="tl-item"><span class="tl-ic bg-${m[0]}">${m[1]}</span><div><div class="k c-${m[0]}">${m[2]}</div><div class="t">${m[3]}</div></div><span class="d">${X.fmt.short(s.date)}</span></div>`;
        };
        const cost = X.yearCost();
        return `${title('Tus números reales')}
          <div class="real-top rise"><div class="dev">${X.art(X.device().art)}</div>
            <div><div class="k">Ahora mismo, vapeas unas</div><div class="v">${S.puffs}<svg viewBox="0 0 100 16" preserveAspectRatio="none"><path d="M2 9 C 30 3, 60 4, 98 7 M10 14 C 40 10, 70 11, 92 12"/></svg></div><div class="u">caladas al día.</div></div></div>
          <div class="year-line rise" style="animation-delay:.2s">En un año, son <span class="hl" id="yrP">0</span> caladas.</div>
          <div class="money-row rise" style="animation-delay:.35s"><div><div class="k">Y unos</div><div class="v" id="yrC">${X.money(0)}</div><div class="u">al año en ${X.device().unitPl}.</div>
            <div class="pill-orange">↓ <span>${X.money(cost)} al año de vuelta cuando ${S.goal === 'cut' ? 'vapees menos' : 'dejes de vapear'}</span></div></div>
            <div class="jar">${X.art('hucha-monedas')}</div></div>
          <div class="card plan-preview rise" style="animation-delay:.5s"><div class="card-title">A dónde te lleva tu plan</div><div class="card-sub">Ritmo constante, hecho con tus respuestas</div>
            ${X.stepChart({ animate: true })}
            <div class="tl">${tl.map(row).join('')}</div></div>`;
      },
      mount: b => {
        X.countUp($('#yrP', b), X.yearPuffs(), { dur: 1500 });
        const cost = X.yearCost();
        X.countUp($('#yrC', b), cost, { dur: 1500, fmt: v => X.money(v) });
      }
    },

    /* 9 · Compromiso */
    {
      noFoot: true,
      valid: () => true,
      html: () => `${title('Aquí empieza a cambiar tu vida')}
        <div class="commits">
          <div class="commit"><span class="ck">${I.check}</span>Por fin veré cuánto vapeo de verdad</div>
          <div class="commit"><span class="ck">${I.check}</span>${S.goal === 'cut' ? `Bajaré a ${X.steps().slice(-1)[0].to} al día el ${X.fmt.long(X.quitDate())}` : `Estaré libre de vapeo el ${X.fmt.long(X.quitDate())}`}</div>
          <div class="commit"><span class="ck">${I.check}</span>Los tropiezos pasan. Seguiré adelante.</div>
        </div>
        <div class="hold">
          <div class="hold-btn" id="holdBtn" role="button" aria-label="Mantén para comprometerte">
            <svg class="rg" viewBox="0 0 170 170"><circle class="trk" cx="85" cy="85" r="80"/><circle class="prg" id="holdPrg" cx="85" cy="85" r="80" stroke-dasharray="503" stroke-dashoffset="503"/></svg>
            <div class="core" id="holdCore">${I.finger}</div><span class="hand">👆</span>
          </div>
          <div class="lbl" id="holdLbl">Mantén para comprometerte</div>
        </div>`,
      mount: b => {
        $$('.commit', b).forEach((el, i) => later(() => el.classList.add('on'), 300 + i * 600));
        const btn = $('#holdBtn', b), prg = $('#holdPrg', b);
        let p = 0, raf, last, holding = false, done = false;
        const DUR = 1500;
        const frame = t => {
          const dt = t - last; last = t;
          p = Math.min(1, Math.max(0, p + (holding ? dt / DUR : -dt / 500)));
          prg.style.strokeDashoffset = 503 * (1 - p);
          if (holding && Math.random() < .25) X.vibrate(5);
          if (p >= 1 && !done) {
            done = true; btn.classList.remove('pressing'); btn.classList.add('done');
            $('#holdCore', b).innerHTML = I.check; $('#holdLbl', b).textContent = '¡Estás dentro!';
            X.vibrate([20, 40, 30]); X.confetti(90);
            if (!S.start) { S.start = X.dayKey(new Date()); X.save(); }
            later(() => X.obGo(1), 1100);
            return;
          }
          if (p > 0 || holding) raf = requestAnimationFrame(frame);
        };
        const down = e => { if (done) return; e.preventDefault(); holding = true; btn.classList.add('pressing'); cancelAnimationFrame(raf); last = performance.now(); raf = requestAnimationFrame(frame); };
        const up = () => { holding = false; btn.classList.remove('pressing'); };
        btn.addEventListener('pointerdown', down);
        ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => btn.addEventListener(ev, up));
        btn.addEventListener('contextmenu', e => e.preventDefault());
      }
    },

    /* 10 · Recordatorios */
    {
      valid: () => true,
      cta: 'Activar recordatorios',
      alt: 'Ahora no',
      action: async () => {
        try { if ('Notification' in window) S.reminders = (await Notification.requestPermission()) === 'granted'; } catch (e) { /* sin permisos */ }
        X.save();
        if (S.reminders) X.toast('Recordatorios activados');
        X.obGo(1);
      },
      html: () => {
        const s = X.steps()[0];
        return `${title('No dejes que tu plan se descuide', `Tu límite baja a ${s.to} el ${X.fmt.full(s.date)}. Sin un recordatorio, es fácil que se te pase.`)}
          <div class="rem-mock rise"><div class="lock">${I.lock}</div><div class="clock">9:00</div>
            <div class="notif"><span class="ic">${X.logoSVG()}</span><div><div class="app">${X.APP_NAME}</div><div class="ttl">📉 Nuevo límite hoy: ${s.to}</div><div class="bd">Un pequeño paso más. Toca para marcar el ritmo.</div></div><span class="now">ahora</span></div>
            <div class="notif"><span class="ic">${X.logoSVG()}</span><div><div class="app">${X.APP_NAME}</div><div class="ttl">☀️ Nuevo día · ${s.to} para hoy</div><div class="bd">Toca para empezar a marcar el ritmo.</div></div><span class="now">ahora</span></div>
          </div>`;
      },
      mount: b => $$('.notif', b).forEach((n, i) => later(() => n.classList.add('on'), 500 + i * 700))
    },

    /* 11 · Lo que te cuesta */
    {
      valid: () => true,
      cta: 'Vamos a ello',
      html: () => {
        const y = X.yearCost();
        return `${title('Esto es lo que te cuesta vapear')}
          <div class="card pw-total rise"><div class="v" id="pwY">${X.money(y)}</div><div class="u">al año en ${X.device().unitPl}.</div>
            <div class="pw-split"><div><b>${X.money(y / 52)}</b><span>a la semana</span></div><div><b>${X.money(y / 12)}</b><span>al mes</span></div></div></div>
          <div class="pw-pocket rise" style="animation-delay:.15s"><span>💼</span><span>${S.goal === 'cut' ? 'Reduce' : 'Déjalo'}, y son ${X.money(y)} al año de vuelta en tu bolsillo.</span></div>
          <div class="card pw-plan rise" style="animation-delay:.3s">
            <div class="hd">${I.spark}<span>${X.APP_NAME} cuesta ${X.money(X.PRICE_PER_WEEK, 2)} a la semana. Unos ${X.money(X.PRICE_PER_WEEK / 7, 2)} al día, por un plan hecho con tus propios números.</span></div>
            <div class="pw-steps">
              <div class="s"><span class="i">${I.unlock}</span><div><b>Hoy</b><span>Acceso completo a tu plan</span></div></div>
              <div class="s"><span class="i">${I.bell}</span><div><b>Día 2</b><span>Te avisamos antes de que acabe la prueba</span></div></div>
              <div class="s"><span class="i">${I.star}</span><div><b>Día 3</b><span>Empieza tu suscripción · cancela cuando quieras</span></div></div>
            </div>
            <div class="pw-note">${I.shield}Sin cargos sorpresa. Te avisamos 24 h antes.</div>
          </div>`;
      }
    },

    /* 12 · Paywall */
    {
      valid: () => true,
      cta: 'Empezar prueba gratis',
      action: () => X.finishOnboarding(),
      html: () => `<div class="pw2">
          <h1>Toma el control del vapeo</h1>
          <div class="hero rise">${X.art('paywall-hero')}</div>
          <div class="card feat rise" style="animation-delay:.1s">${I.plus}<div><b>Sigue tu progreso</b><span>Un toque lo registra. Sigue tu plan cada día.</span></div></div>
          <div class="card feat rise" style="animation-delay:.18s">${I.flag}<div><b>Cumple tus metas</b><span>Baja paso a paso a tu ritmo hasta ser libre.</span></div></div>
          <div class="card feat rise" style="animation-delay:.26s">${I.wallet}<div><b>Ahorra dinero</b><span>${X.money(X.yearCost())} en tu bolsillo, no en ${X.device().unitPl}.</span></div></div>
          <div class="review rise" style="animation-delay:.34s"><div class="stars">★★★★★</div>«¡He reducido el vapeo un 75 % en tres semanas! Ir bajando poco a poco me ayudó a dejarlo sin agobiarme. ¡Ya respiro mejor!»</div>
          <div class="trial rise" style="animation-delay:.42s"><span class="tag">PRUEBA GRATIS</span>${I.check.replace('stroke-width="3"', 'stroke-width="2.4"')}<div><b>3 días gratis</b><span>Luego ${X.money(X.PRICE_PER_WEEK, 2)}/semana, cancela cuando quieras</span></div><span class="p">${X.money(X.PRICE_PER_WEEK, 2)}/sem</span></div>
          <div class="pw-note" style="justify-content:center;margin-top:16px">${I.shield}Sin compromiso, cancela cuando quieras</div>
          <div class="legal"><a>Restaurar compras</a>|<a>Términos</a>|<a>Privacidad</a></div>
        </div>`
    }
  ];
  X.OB = STEPS;

  X.logoSVG = () => `<svg viewBox="0 0 32 32"><rect width="32" height="32" rx="8" fill="#1B2F73"/><path d="M9 19c2.5 0 3.5-6 7-6s4 4 7 4" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="23" cy="11" r="2.2" fill="#9FB4F0"/></svg>`;

  let cur = 0;
  X.obUpdateFoot = () => {
    const st = STEPS[cur], next = $('#obNext'), alt = $('#obAlt');
    $('#obFoot').hidden = !!st.noFoot;
    next.textContent = st.cta || 'Continuar';
    next.disabled = !st.valid();
    alt.hidden = !st.alt; alt.textContent = st.alt || '';
  };
  X.obRender = (i, dir = 1) => {
    clearTimers();
    cur = Math.max(0, Math.min(STEPS.length - 1, i));
    S.obStep = cur; X.save();
    const body = $('#obBody'), st = STEPS[cur];
    body.innerHTML = `<div class="${dir >= 0 ? 'step-in' : 'step-back'}">${st.html()}</div>`;
    body.scrollTop = 0;
    $('#obBack').classList.toggle('hide', cur === 0);
    X.obUpdateFoot();
    if (st.mount) st.mount(body);
  };
  X.obGo = d => X.obRender(cur + d, d);
  X.startOnboarding = () => {
    $('#onboarding').hidden = false; $('#main').hidden = true;
    $('#obBack').innerHTML = I.back;
    $('#obBack').onclick = () => cur > 0 && X.obGo(-1);
    $('#obNext').onclick = () => { const st = STEPS[cur]; X.vibrate(); st.action ? st.action() : X.obGo(1); };
    $('#obAlt').onclick = () => X.obGo(1);
    X.obRender(S.obStep || 0, 1);
  };
  X.finishOnboarding = () => {
    clearTimers();
    S.onboarded = true; if (!S.start) S.start = X.dayKey(new Date());
    X.save();
    X.toast('Prueba gratuita activada (demo)');
    X.enterMain();
  };
})();
