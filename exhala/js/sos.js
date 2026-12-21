/* Exhala · SOS: respiración guiada y distracciones */
(function () {
  const S = X.S, I = X.ICON, $ = X.$;
  const PHASES = [['Inhala', 4, 1.85], ['Mantén', 4, 1.85], ['Exhala', 5, 1]];
  const BREATHS = 5;
  let tTimer, tPhase, t0, entry, finished;

  X.openSOS = () => {
    const el = $('#sos');
    t0 = Date.now(); finished = false;
    entry = { at: t0, secs: 0, done: false };
    S.sos.push(entry); X.save();
    el.hidden = false; el.classList.remove('out'); el.classList.add('in');
    el.innerHTML = `<div class="sos-top"><div class="timer"><i></i><b id="sosT">0:00</b><span>aguantando</span></div><button class="round-btn" id="sosX" aria-label="Cerrar">${I.close}</button></div>
      <div id="sosCard" style="flex:1;display:flex;flex-direction:column"></div>
      <div class="sos-bottom">${I.user}<span id="sosMsg"></span><button id="sosGo"></button></div>`;
    $('#sosX').onclick = close;
    const hasSquad = S.squad.created;
    $('#sosMsg').textContent = hasSquad ? 'Pide ánimos a tu grupo ahora mismo.' : '¿Nadie a quien escribir? Añade a alguien para la próxima vez.';
    $('#sosGo').textContent = hasSquad ? 'Pedir' : 'Ir';
    $('#sosGo').onclick = async () => {
      if (hasSquad) {
        try { if (navigator.share) await navigator.share({ title: X.APP_NAME, text: `🆘 ${S.squad.name || 'Tu amigo'} tiene un antojo ahora mismo. ¡Mándale ánimos!` }); else X.toast('Ánimo enviado a tu grupo'); } catch (e) { /* cancelado */ }
      } else { close(); X.go('squad'); }
    };
    clearInterval(tTimer);
    tTimer = setInterval(() => { const s = (Date.now() - t0) / 1000; $('#sosT').textContent = X.fmt.mmss(s); entry.secs = Math.round(s); if (s >= 60 && !entry.done) { entry.done = true; X.save(); } }, 1000);
    breathe();
    X.vibrate(20);
  };

  const breathe = () => {
    clearTimeout(tPhase);
    $('#sosCard').innerHTML = `<div class="breath-card"><span class="tag">${I.leaf}RESPIRA</span><h2>Respiración tranquila</h2><div class="sub">Esta ola pasará. Respira conmigo un minuto.</div>
      <div class="orb-zone"><div class="orb" id="orb"></div></div><div class="phase" id="phase">Inhala</div><div class="count" id="bcount">Respiración 1 de ${BREATHS}</div></div>`;
    const orb = $('#orb');
    let breath = 0, ph = 0;
    const step = () => {
      if (!$('#orb')) return;
      const [name, secs, scale] = PHASES[ph];
      $('#phase').textContent = name;
      $('#bcount').textContent = `Respiración ${breath + 1} de ${BREATHS}`;
      orb.style.transitionDuration = `${secs}s`;
      orb.style.transform = `scale(${scale})`;
      X.vibrate(ph === 0 ? 15 : 6);
      tPhase = setTimeout(() => {
        ph++;
        if (ph === PHASES.length) { ph = 0; breath++; }
        if (breath === BREATHS) return done();
        step();
      }, secs * 1000);
    };
    requestAnimationFrame(() => requestAnimationFrame(step));
  };

  const done = () => {
    entry.done = true; finished = true; X.save();
    const secs = Math.round((Date.now() - t0) / 1000);
    $('#sosCard').innerHTML = `<div class="fact-card done-card rise"><div class="big">💙</div><div class="f" style="flex:none;text-align:center">Lo has superado</div>
      <p class="muted" style="text-align:center;font-size:16px;line-height:1.4">Has aguantado ${X.fmt.mmss(secs)}. El antojo suele bajar en 3 a 5 minutos: lo peor ya ha pasado.</p>
      <div class="btns" style="width:100%;margin-top:18px"><button class="btn ghost" id="again">Otra ronda</button><button class="btn" id="fact">Una curiosidad</button></div></div>`;
    X.confetti(90);
    $('#again').onclick = breathe;
    $('#fact').onclick = fact;
  };

  let factIdx = Math.floor(Math.random() * X.FACTS.length);
  const fact = () => {
    clearTimeout(tPhase);
    factIdx = (factIdx + 1) % X.FACTS.length;
    $('#sosCard').innerHTML = `<div class="fact-card rise"><span class="tag">📖 ¿SABÍAS QUE…?</span><div class="f">${X.FACTS[factIdx]}</div>
      <div class="btns"><button class="btn ghost" id="breathe">Respirar</button><button class="btn" id="next">Otra</button></div></div>`;
    $('#breathe').onclick = breathe;
    $('#next').onclick = fact;
  };

  const close = () => {
    clearInterval(tTimer); clearTimeout(tPhase);
    if (!entry.done && entry.secs < 5) S.sos = S.sos.filter(s => s !== entry);   // abierto por error
    X.save();
    const el = $('#sos'); el.classList.add('out');
    setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, 340);
    const fresh = X.checkBadges();
    if (fresh.length) setTimeout(() => X.celebrate(fresh[0]), 400);
    else if (finished) X.toast('Bien hecho. Un antojo menos 💙');
  };
})();
