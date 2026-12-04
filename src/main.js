import {createMap} from './map3d.js';
import {drawCharts} from './charts.js';

(function main() {
  const $ = s => document.querySelector(s);
  const stage = $('#stage'), mapEl = $('#map3d');
  const slides = [...document.querySelectorAll('.slide')];
  const IMG = window.MITA_IMG || {};
  const chan = 'BroadcastChannel' in window ? new BroadcastChannel('mita-dell-deck') : null;
  const isPresenter = location.hash === '#presentador';
  let map = null;
  try { if (!isPresenter) map = createMap(mapEl, window.MITA, IMG); } catch (e) { console.error(e); mapEl.classList.add('off'); }
  if (!map && !isPresenter) mapEl.insertAdjacentHTML('beforeend', '<div class="nogl"><b>El mapa 3D no pudo abrirse</b><p>Este navegador tiene apagada la aceleración por hardware (WebGL). En Chrome: Configuración › Sistema › activa «Usar la aceleración de gráficos cuando esté disponible» y reinicia Chrome. El resto de la presentación funciona igual.</p></div>');


  // ---- acts of the talk: index, section plates and the act tag
  const ACTS = [['I', 'Contexto', 'Del Nobel 2024 a una línea de 1573'], ['II', 'La mita colonial', 'Qué fue y por qué se impuso'],
    ['III', 'Pregunta y datos', 'Qué quiere saber Dell y con qué lo mide'], ['IV', 'Método', 'Una regresión discontinua en el mapa'],
    ['V', 'Validez y resultados', 'Iguales antes de 1573, distintos hoy'], ['VI', 'Canales', 'Cómo persiste una institución abolida'],
    ['VII', 'Respuesta y debate', 'Qué encontró, qué se discute y qué aprendemos']];
  document.querySelectorAll('.acts[data-acts]').forEach(ol => {
    const cur = +ol.dataset.acts;
    ol.innerHTML = ACTS.map(([n, t, d], j) => `<li class="${cur ? (j + 1 === cur ? 'cur' : j + 1 < cur ? 'done' : '') : ''}" data-a="rise" style="--d:${(cur ? 200 : 450) + j * (cur ? 70 : 140)}ms"><span class="n">${n}</span><span>${t}<small>${d}</small></span></li>`).join('');
  });
  { let act = 0; slides.forEach(s => { if (s.dataset.divider) act = +s.dataset.divider; else if (s.id === 'indice') act = 1;
      s._act = (s.classList.contains('sect') || s.classList.contains('cover') || s.id === 'portada') ? 0 : act;
      s._sec = (s.classList.contains('cover') || s.id === 'portada' || s.id === 'indice') ? 0 : act; }); }

  // ---- 2D map of Peru drawn from Dell's GIS files (index plate)
  function buildMinimap(el) {
    const G = (window.MITA || {}).geo; if (!G) return;
    const k = Math.cos(13 * Math.PI / 180);
    const P = ([lon, lat]) => [(lon + 72) * k * 111.32, -(lat + 14) * 110.57];
    const rings = G.peru.map(r => r.map(P));
    const pot = G.places.find(p => p.n === 'Potosí'), hua = G.places.find(p => p.n === 'Huancavelica');
    const pts = rings.flat().concat([P([pot.lon, pot.lat])]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const W = 560, H = 740, sc = Math.min(W / (x1 - x0), H / (y1 - y0)) * .96;
    const ox = (W - (x1 - x0) * sc) / 2, oy = (H - (y1 - y0) * sc) / 2;
    const T = q => { const [x, y] = P(q); return [ox + (x - x0) * sc, oy + (y - y0) * sc]; };
    const d = rs => rs.map(r => r.map((q, i) => (i ? 'L' : 'M') + T(q).map(v => v.toFixed(1)).join(' ')).join('') + 'Z').join('');
    const line = ls => ls.map(r => r.map((q, i) => (i ? 'L' : 'M') + T(q).map(v => v.toFixed(1)).join(' ')).join('')).join('');
    const [px, py] = T([pot.lon, pot.lat]), [hx, hy] = T([hua.lon, hua.lat]);
    let flows = '';
    G.flows.filter((f, i) => i % 5 === 0).forEach((f, i) => {
      const [ax, ay] = T([f[0], f[1]]), [bx, by] = f[2] === 'H' ? [hx, hy] : [px, py];
      const dur = (5 + (i % 7) * .6).toFixed(1), beg = (-(i * 0.37) % 5).toFixed(2);
      flows += `<circle class="flow" r="2.6"><animate attributeName="cx" from="${ax.toFixed(1)}" to="${bx.toFixed(1)}" dur="${dur}s" begin="${beg}s" repeatCount="indefinite"/><animate attributeName="cy" from="${ay.toFixed(1)}" to="${by.toFixed(1)}" dur="${dur}s" begin="${beg}s" repeatCount="indefinite"/></circle>`;
    });
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${el.getAttribute('aria-label') || 'Mapa del Perú'}">
      <path class="peru" pathLength="1" fill-rule="evenodd" d="${d(G.peru)}"/>
      <path class="mreg" fill-rule="evenodd" d="${d(G.mitaRegion)}"/>
      <path class="stl" pathLength="1" d="${line(G.study)}"/>
      <g class="flows">${flows}</g>
      <g class="mk"><rect x="${px - 7}" y="${py - 7}" width="14" height="14" class="mine" transform="rotate(45 ${px} ${py})"/><text x="${px - 14}" y="${py + 30}" text-anchor="end">Potosí</text>
      <rect x="${hx - 7}" y="${hy - 7}" width="14" height="14" class="mine" transform="rotate(45 ${hx} ${hy})"/><text x="${hx - 16}" y="${hy + 6}" text-anchor="end">Huancavelica</text></g>
    </svg>`;
  }
  document.querySelectorAll('[data-minimap]').forEach(buildMinimap);

  // ---- counting numbers
  const fmtN = (v, dec) => (v < 0 ? '−' : '') + Math.abs(v).toLocaleString('en-US', {minimumFractionDigits: dec, maximumFractionDigits: dec});
  function runCounters(s, k) {
    s.querySelectorAll('[data-count]').forEach(el => {
      const st = el.closest('[data-step]');
      if (st && +st.dataset.step > k) return;
      if (el._ran) return;
      el._ran = true;
      const to = +el.dataset.count, dec = +(el.dataset.dec || 0), t0 = performance.now(), dur = 1300;
      const tick = now => { const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3); el.textContent = fmtN(to * e, dec); if (p < 1 && el._ran) requestAnimationFrame(tick); else el.textContent = fmtN(to, dec); };
      el.textContent = fmtN(0, dec); requestAnimationFrame(tick);
    });
  }
  function resetCounters(s) { s.querySelectorAll('[data-count]').forEach(el => { el._ran = false; }); }

  // ---- silver dust on the cover
  const dust = (() => {
    const cv = document.querySelector('.cover canvas.dust'); if (!cv) return {on() {}, off() {}};
    const ctx = cv.getContext('2d'); let raf = 0, last = 0;
    const R = (a, b) => a + Math.random() * (b - a);
    const ps = Array.from({length: 90}, () => ({x: R(380, 1220), y: R(0, 900), r: R(.6, 2.1), v: R(6, 18), ph: R(0, 6.28), g: Math.random() < .35}));
    const frame = now => {
      const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
      ctx.clearRect(0, 0, 1600, 900);
      for (const p of ps) {
        p.y -= p.v * dt; p.ph += dt * .8; if (p.y < -10) { p.y = 910; p.x = R(380, 1220); }
        const x = p.x + Math.sin(p.ph) * 14, a = .25 + .45 * Math.abs(Math.sin(p.ph * 1.3));
        ctx.beginPath(); ctx.arc(x, p.y, p.r, 0, 6.283);
        ctx.fillStyle = p.g ? `rgba(196,152,70,${a})` : `rgba(255,252,240,${a + .2})`; ctx.fill();
      }
      raf = requestAnimationFrame(frame);
    };
    return {on() { if (!raf && !matchMedia('(prefers-reduced-motion: reduce)').matches) { last = 0; raf = requestAnimationFrame(frame); } }, off() { cancelAnimationFrame(raf); raf = 0; }};
  })();

  // ---- per-slide parsing
  const info = slides.map((s, i) => {
    let states = [];
    try { states = s.dataset.map ? JSON.parse(s.dataset.map) : []; } catch (e) { console.error('map json', i, e); }
    const stepEls = [...s.querySelectorAll('[data-step]')];
    const atEls = [...s.querySelectorAll('[data-at]')];
    let hl = [];
    try { hl = s.dataset.hl ? JSON.parse(s.dataset.hl) : []; } catch (e) { console.error('hl json', i, e); }
    const tabSteps = [...s.querySelectorAll('.tabset[data-steptabs]')].map(t => t.dataset.steptabs.split(',').length - 1);
    const maxStep = Math.max(0, states.length - 1, hl.length - 1, ...tabSteps, ...stepEls.map(e => +e.dataset.step), ...atEls.flatMap(e => e.dataset.at.split(',').map(Number)));
    const title = s.dataset.title || (s.querySelector('h1') || {}).textContent || 'Diapositiva ' + (i + 1);
    const notes = (s.querySelector('.notes') || {}).innerHTML || '';
    return {s, states, stepEls, atEls, hl, maxStep, title, notes};
  });

  let cur = 0, step = 0;
  function mapStateFor(i, k) {
    const st = {};
    for (let j = 0; j <= k && j < info[i].states.length; j++) Object.assign(st, info[i].states[j]);
    return st;
  }
  function applyHighlight(i, k) {
    const {s, hl} = info[i];
    if (!hl.length) return;
    const ids = (hl[Math.min(k, hl.length - 1)] || '').split(' ').filter(Boolean);
    s.querySelectorAll('.eq').forEach(eq => {
      eq.classList.toggle('focus', ids.length > 0);
      eq.querySelectorAll('[id]').forEach(n => n.classList.toggle('on', ids.includes(n.id)));
    });
    s.querySelectorAll('[data-term]').forEach(n => n.classList.toggle('on', ids.includes(n.dataset.term)));
  }
  function show(i, k = 0, push = true) {
    i = Math.max(0, Math.min(slides.length - 1, i));
    k = Math.max(0, Math.min(info[i].maxStep, k));
    const changed = i !== cur;
    if (changed) resetCounters(slides[cur]);
    slides.forEach((s, j) => s.classList.toggle('active', j === i));
    const sl = slides[i];
    stage.classList.toggle('cover-on', sl.classList.contains('cover'));
    document.body.classList.toggle('cover-on', sl.classList.contains('cover'));
    document.body.classList.toggle('plate-on', !!map && sl.classList.contains('plate'));
    if (changed) layersPanel(false);
    stage.classList.toggle('dark', sl.classList.contains('sect'));
    sl.classList.contains('cover') ? dust.on() : dust.off();
    $('#actTag').innerHTML = sl._act ? `<b style="color:var(--gold)">${ACTS[sl._act - 1][0]}</b>&nbsp; ${ACTS[sl._act - 1][1]}` : '';
    cur = i; step = k;
    for (const e of info[i].stepEls) e.classList.toggle('shown', +e.dataset.step <= k);
    for (const e of info[i].atEls) e.classList.toggle('at-on', e.dataset.at.split(',').map(Number).includes(k));
    info[i].s.dataset.k = k;
    info[i].s.querySelectorAll('.tabset[data-steptabs]').forEach(ts => { const ids = ts.dataset.steptabs.split(','), id = ids[Math.min(k, ids.length - 1)]; ts.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-pressed', x.dataset.tab === id ? 'true' : 'false')); ts.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('on', p.dataset.pane === id)); });
    applyHighlight(i, k);
    drawCharts(info[i].s);
    runCounters(info[i].s, k);
    const hasMap = info[i].states.length > 0;
    mapEl.classList.toggle('off', !hasMap);
    if (map) {
      map.setVisible(hasMap);
      if (hasMap) {
        const st = mapStateFor(i, k);
        map.setState(st);
        const ch = (st.st && st.st.choroA) || '';
        info[i].s.querySelectorAll('[data-act="hac"]').forEach(b => b.setAttribute('aria-pressed', ch === 'ch_hac' + b.dataset.val + '.png' ? 'true' : 'false'));
        info[i].s.querySelectorAll('[data-hacrow]').forEach(r => r.classList.toggle('focus', ch === 'ch_hac' + r.dataset.hacrow + '.png'));
      }
    }
    if (changed) info[i].s.dispatchEvent(new CustomEvent('enter'));
    info[i].s.dispatchEvent(new CustomEvent('step', {detail: k}));
    $('#counter').textContent = `${i + 1} / ${slides.length}`;
    [...$('#prog').children].forEach(b => { const a = +b.dataset.start, n = +b.dataset.n; b.firstChild.style.width = Math.max(0, Math.min(1, (i - a + 1) / n)) * 100 + '%'; });
    ui.update(i, k, changed);
    if (push) { try { history.replaceState(null, '', '#d' + (i + 1)); } catch (e) {} }
    if (chan) chan.postMessage({cur: i, step: k});
  }
  const next = () => step < info[cur].maxStep ? show(cur, step + 1) : show(cur + 1, 0);
  const prev = () => step > 0 ? show(cur, step - 1) : (cur > 0 && show(cur - 1, info[cur - 1].maxStep));

  // ---- fit stage
  const vpEl = $('#viewport');
  function fit() {
    const w = vpEl.clientWidth || innerWidth, h = vpEl.clientHeight || innerHeight;
    const s = Math.min(w / 1600, h / 900);
    stage.style.transform = `translate(${-800 * s}px, ${-450 * s}px) scale(${s})`;
    if (map) map.resize(s);
  }
  addEventListener('resize', fit);
  try { new ResizeObserver(fit).observe(vpEl); } catch (e) {}

  // ---- interactive bits inside slides
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act, val = b.dataset.val;
    const grp = b.closest('.seg, .ctl');
    if (grp) grp.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    if (!map) return;
    if (act === 'band') {
      map.setBand(+val);
      const st = mapStateFor(cur, step);
      st.lines = Object.assign({}, st.lines, {band100: val === '100', band75: val === '75', band50: val === '50', band25: val === '25', stStudy: 1});
      st.band = +val;
      map.setState(st);
      document.querySelectorAll('[data-bandrow]').forEach(r => r.classList.toggle('focus', r.dataset.bandrow === val));
    }
    if (act === 'surface') { const st = mapStateFor(cur, step); st.surface = val; map.setState(st); document.querySelectorAll('[data-surfnote]').forEach(n => n.hidden = n.dataset.surfnote !== val); }
    if (act === 'hac') {
      const files = {1689: 'ch_hac1689.png', 1845: 'ch_hac1845.png', 1940: 'ch_hac1940.png'};
      map.setChoro(files[val], null, 0);
      document.querySelectorAll('[data-hacrow]').forEach(r => r.classList.toggle('focus', r.dataset.hacrow === val));
    }
    if (act === 'view') { const st = mapStateFor(cur, step); st.cam = val; st.force = true; map.setState(st); }
  });
  const deg = $('#deg');
  if (deg) {
    const out = [-24.4, -17.9, -9.5, -8.3];
    const names = ['sin polinomio', 'lineal', 'cuadrático', 'cúbico'];
    const upd = () => {
      const k = +deg.value; if (map) map.setK(k);
      const n = Math.round(k);
      $('#degOut').textContent = (out[n] < 0 ? '−' : '') + Math.abs(out[n]).toFixed(1).replace('.', '.') + ' p.p.';
      $('#degName').textContent = names[n];
    };
    deg.addEventListener('input', upd);
    slides.find(s => s.contains(deg)).addEventListener('enter', () => { deg.value = 0; upd(); });
    slides.find(s => s.contains(deg)).addEventListener('step', e => { if (e.detail >= 1) { deg.value = 3; upd(); } });
  }

  // tabs inside slides (Tabla III / Tabla IV)
  document.addEventListener('click', e => {
    const b = e.target.closest('.tabset [data-tab]'); if (!b) return;
    const set = b.closest('.tabset');
    set.querySelectorAll('[data-tab]').forEach(x => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    set.querySelectorAll('[data-pane]').forEach(p => p.classList.toggle('on', p.dataset.pane === b.dataset.tab));
  });

  // ---- segmented progress by part
  { const secs = []; slides.forEach((s, i) => { const k = s._sec; if (!secs.length || secs[secs.length - 1].k !== k) secs.push({k, start: i, n: 0}); secs[secs.length - 1].n++; });
    $('#prog').innerHTML = secs.map(o => `<button class="sg" style="flex:${o.n}" data-start="${o.start}" data-n="${o.n}" data-t="${o.k ? ACTS[o.k - 1][0] + '. ' + ACTS[o.k - 1][1] : 'Inicio'}" aria-label="Ir a ${o.k ? 'la parte ' + ACTS[o.k - 1][0] : 'el inicio'}"><i></i></button>`).join('');
    $('#prog').addEventListener('click', e => { const b = e.target.closest('.sg'); if (b) show(+b.dataset.start); }); }
  document.addEventListener('click', e => { const t = e.target.closest('#deck [data-goto]'); if (t) { const j = slides.findIndex(s => s.id === t.dataset.goto); if (j >= 0) show(j); } });

  // ======================= toolbar, panels and presenter tools (Sillustani) =======================
  const root = document.documentElement, body = document.body;
  const byId = id => document.getElementById(id);
  const thumb = i => IMG['th/s' + String(i + 1).padStart(2, '0') + '.jpg'] || '';
  const secName = i => slides[i]._sec ? `${ACTS[slides[i]._sec - 1][0]}. ${ACTS[slides[i]._sec - 1][1]}` : 'Inicio';
  const remaining = (i, k) => info[i].maxStep - k;

  // timer
  let tStart = 0, tAcc = 0, tRun = false;
  const tfmt = ms => { const q = Math.floor(ms / 1000); return String(Math.floor(q / 60)).padStart(2, '0') + ':' + String(q % 60).padStart(2, '0'); };
  function tick() {
    const ms = tAcc + (tRun ? Date.now() - tStart : 0);
    if (byId('btimer')) { byId('btimer').textContent = tfmt(ms); byId('btimer').classList.toggle('run', tRun); }
    if (byId('ptimer')) byId('ptimer').textContent = tfmt(ms);
    if (byId('pclock')) byId('pclock').textContent = 'Hora: ' + new Date().toLocaleTimeString('es-PE', {hour: '2-digit', minute: '2-digit'});
  }
  function timerToggle() { if (tRun) { tAcc += Date.now() - tStart; tRun = false; } else { tStart = Date.now(); tRun = true; } if (byId('ptog')) byId('ptog').textContent = tRun ? 'Pausar' : 'Iniciar'; tick(); }
  function timerReset() { tAcc = 0; tStart = Date.now(); tick(); }

  // separate presenter window (second screen)
  if (isPresenter) {
    body.className = 'presenter';
    body.innerHTML = `<div class="prw"><div class="stack"><div class="meta"><span class="clock" id="ptimer">00:00</span><span id="pPos"></span></div>
      <p><button id="pPrev">Anterior</button><button id="pNext">Siguiente</button><button id="ptog">Iniciar</button><button id="preset">Reiniciar</button></p>
      <h1 id="pTitle"></h1><p class="next" id="pNext2"></p><img id="pImg" alt=""></div><div class="notes" id="pNotes"></div></div>`;
    setInterval(tick, 500); timerToggle();
    byId('ptog').onclick = timerToggle; byId('preset').onclick = timerReset;
    byId('pPrev').onclick = () => chan && chan.postMessage({cmd: 'prev'});
    byId('pNext').onclick = () => chan && chan.postMessage({cmd: 'next'});
    addEventListener('keydown', e => { if (['ArrowRight', 'PageDown', ' '].includes(e.key)) { e.preventDefault(); chan && chan.postMessage({cmd: 'next'}); } if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); chan && chan.postMessage({cmd: 'prev'}); } });
    if (chan) {
      chan.onmessage = ev => {
        const {cur: i, step: k} = ev.data || {};
        if (i === undefined) return;
        byId('pTitle').textContent = `${i + 1}. ${info[i].title}`;
        byId('pPos').textContent = `${secName(i)}${info[i].maxStep ? ` · quedan ${remaining(i, k)} por revelar` : ''}`;
        byId('pNotes').innerHTML = info[i].notes;
        byId('pNext2').textContent = i + 1 < slides.length ? 'Sigue: ' + info[i + 1].title : 'Última diapositiva';
        byId('pImg').src = i + 1 < slides.length ? thumb(i + 1) : '';
      };
      chan.postMessage({cmd: 'hello'});
    }
    return;
  }
  setInterval(tick, 500); tick();
  if (chan) chan.onmessage = ev => { const d = ev.data || {}; if (d.cmd === 'next') next(); if (d.cmd === 'prev') prev(); if (d.cmd === 'go') show(d.i, d.k || 0); if (d.cmd === 'hello') chan.postMessage({cur, step}); };

  // index drawer, grouped by part
  const menu = byId('menu');
  { let last = null, h = ''; slides.forEach((s, i) => { const k = secName(i); if (k !== last) { h += `<h4>${k}</h4>`; last = k; } h += `<button data-n="${i}"><span>${i + 1}</span>${info[i].title}</button>`; }); menu.innerHTML = h; }
  menu.addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (b) { show(+b.dataset.n); toggleMenu(false); } });
  function toggleMenu(f) { menu.classList.toggle('open', f); byId('bmenu').setAttribute('aria-expanded', menu.classList.contains('open')); }
  const notes = byId('notes');
  function toggleNotes(f) { notes.classList.toggle('open', f); byId('bnotes').setAttribute('aria-expanded', notes.classList.contains('open')); }
  function fullscreen() { try { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); } catch (e) {} }

  // overview of every slide (thumbnails)
  const ovw = document.createElement('div'); ovw.id = 'ovw'; ovw.setAttribute('aria-label', 'Vista general'); body.appendChild(ovw);
  { let last = null, h = '<div class="grid">'; slides.forEach((s, i) => { const k = secName(i); if (k !== last) { h += `<h4>${k}</h4>`; last = k; } const t = thumb(i);
      h += `<button data-n="${i}" aria-label="${i + 1}. ${info[i].title.replace(/"/g, '&quot;')}">${t ? `<img src="${t}" alt="" loading="lazy">` : `<span class="noimg">${info[i].title}</span>`}<span>${i + 1}. ${info[i].title}</span></button>`; });
    ovw.innerHTML = h + '</div>'; }
  ovw.addEventListener('click', e => { const b = e.target.closest('button[data-n]'); if (b) { toggleOv(false); show(+b.dataset.n); } });
  function toggleOv(f) { const o = ovw.classList.toggle('open', f); byId('bov').setAttribute('aria-pressed', o); ovw.querySelectorAll('button').forEach(b => b.classList.toggle('cur', +b.dataset.n === cur)); if (o) { const c = ovw.querySelector('button.cur'); c && c.scrollIntoView({block: 'center'}); } }

  // presenter panel (same screen)
  const pres = byId('pres');
  function togglePres(f) { const o = pres.classList.toggle('open', f); body.classList.toggle('presopen', o); byId('bpres').setAttribute('aria-expanded', o); if (o && !tRun && tAcc === 0) timerToggle(); setTimeout(fit, 480); }
  byId('ptog').onclick = timerToggle; byId('preset').onclick = timerReset; byId('pclose').onclick = () => togglePres(false);
  byId('pwin').onclick = () => { try { window.open(location.href.split('#')[0] + '#presentador', 'mita-presentador', 'width=1100,height=760'); } catch (e) {} };

  // laser, blank screen, help
  const laser = byId('laser');
  function toggleLaser(f) { const o = body.classList.toggle('laser', f); byId('blaser').setAttribute('aria-pressed', o); }
  addEventListener('pointermove', e => { if (body.classList.contains('laser')) { laser.style.left = e.clientX + 'px'; laser.style.top = e.clientY + 'px'; } });
  const blank = byId('blank'); blank.onclick = () => blank.classList.remove('on');
  const help = byId('help');
  function toggleHelp(f) { help.classList.toggle('open', f); if (help.classList.contains('open')) help.querySelector('.hclose').focus(); }
  help.addEventListener('click', e => { if (e.target === help || e.target.closest('.hclose')) toggleHelp(false); });

  // light or dark theme
  function setTheme(t) { root.dataset.theme = t; try { localStorage.setItem('mita-theme', t); } catch (e) {} if (map && map.setTheme) map.setTheme(t === 'dark'); }
  const isDark = () => root.dataset.theme ? root.dataset.theme === 'dark' : false;
  if (map && map.setTheme) map.setTheme(isDark());

  // popups: [data-pop="key"] opens <template id="pop-key">
  const ov = byId('ov'), popc = byId('popc'); let lastFocus = null;
  document.querySelectorAll('[data-pop]').forEach(el => {
    if (el.tagName !== 'BUTTON') { el.classList.add('haspop'); el.tabIndex = 0; el.setAttribute('role', 'button'); }
    if (el.classList.contains('haspop') && !el.querySelector('.plus')) el.insertAdjacentHTML('beforeend', '<span class="plus" aria-hidden="true">+</span>');
  });
  function openPop(key, src) {
    const t = byId('pop-' + key); if (!t) return;
    popc.innerHTML = t.innerHTML;
    const c = src && getComputedStyle(src).getPropertyValue('--c'); byId('pop').style.borderTopColor = c && c.trim() ? c : '';
    lastFocus = src; ov.classList.add('open'); ov.setAttribute('aria-hidden', 'false'); setTimeout(() => byId('pop').querySelector('.x').focus(), 50);
  }
  function closePop() { ov.classList.remove('open'); ov.setAttribute('aria-hidden', 'true'); if (lastFocus) lastFocus.focus({preventScroll: true}); }
  document.addEventListener('click', e => { const p = e.target.closest('#deck [data-pop]'); if (p) openPop(p.dataset.pop, p); });
  stage.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-pop]')) { e.preventDefault(); e.stopPropagation(); openPop(e.target.dataset.pop, e.target); } });
  ov.addEventListener('click', e => {
    if (e.target === ov || e.target.closest('.x')) { closePop(); return; }
    const q = e.target.closest('#popc [data-pop]'); if (q) { openPop(q.dataset.pop, lastFocus); return; }
    const g = e.target.closest('#popc [data-goto]'); if (g) { const j = slides.findIndex(s => s.id === g.dataset.goto); closePop(); if (j >= 0) setTimeout(() => show(j), 120); }
  });

  // tooltips on [data-tip]
  const tip = document.createElement('div'); tip.id = 'tip'; tip.setAttribute('role', 'tooltip'); body.appendChild(tip);
  function showTip(el, x, y) { tip.innerHTML = el.dataset.tip; tip.classList.add('on'); const r = tip.getBoundingClientRect(); let L = x + 18, T = y - r.height - 16; if (L + r.width > innerWidth - 8) L = x - r.width - 18; if (T < 8) T = y + 22; tip.style.left = L + 'px'; tip.style.top = T + 'px'; }
  stage.addEventListener('pointermove', e => { const el = e.target.closest('[data-tip]'); if (el) showTip(el, e.clientX, e.clientY); else tip.classList.remove('on'); });
  stage.addEventListener('pointerleave', () => tip.classList.remove('on'));
  document.querySelectorAll('[data-tip]').forEach(el => { if (!el.hasAttribute('tabindex')) el.tabIndex = 0; });
  stage.addEventListener('focusin', e => { const el = e.target.closest('[data-tip]'); if (el) { const r = el.getBoundingClientRect(); showTip(el, r.left + r.width / 2, r.top); } });
  stage.addEventListener('focusout', () => tip.classList.remove('on'));

  // confetti on the closing slide
  const conf = (() => {
    const cv = document.createElement('canvas'); cv.id = 'conf'; cv.setAttribute('aria-hidden', 'true'); body.appendChild(cv); const ctx = cv.getContext('2d'); let parts = [], raf = 0;
    const COLS = ['#5B4291', '#8E1B44', '#A38FE3', '#E8839F', '#B98A2E', '#E2C37A'];
    return () => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      cv.width = innerWidth; cv.height = innerHeight; parts = [];
      for (let i = 0; i < 170; i++) { const side = i % 2; parts.push({x: side ? cv.width * .98 : cv.width * .02, y: cv.height * .62, vx: (side ? -1 : 1) * (4 + Math.random() * 9), vy: -(9 + Math.random() * 12), r: 5 + Math.random() * 7, c: COLS[i % COLS.length], a: Math.random() * 6, va: (Math.random() - .5) * .3}); }
      cancelAnimationFrame(raf); const t0 = performance.now();
      const step = t => { ctx.clearRect(0, 0, cv.width, cv.height); parts.forEach(p => { p.vy += .32; p.vx *= .992; p.x += p.vx; p.y += p.vy; p.a += p.va; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.globalAlpha = Math.max(0, 1 - (t - t0) / 4200); ctx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); ctx.restore(); });
        if (t - t0 < 4200) raf = requestAnimationFrame(step); else ctx.clearRect(0, 0, cv.width, cv.height); };
      raf = requestAnimationFrame(step);
    };
  })();

  // what the toolbar shows for the current slide
  var ui = {update(i, k, changed) {
    byId('ctr').textContent = `${i + 1} / ${slides.length}`;
    const left = remaining(i, k);
    byId('frag').textContent = left > 0 ? `${left} por revelar` : '';
    byId('secname').textContent = `${secName(i)} — ${info[i].title}`;
    menu.querySelectorAll('button[data-n]').forEach(b => b.classList.toggle('cur', +b.dataset.n === i));
    byId('notestx').innerHTML = `<p class="nt">${i + 1}. ${info[i].title}${info[i].maxStep ? ` · paso ${k + 1} de ${info[i].maxStep + 1}` : ''}</p>${info[i].notes}`;
    byId('pnow').textContent = `${i + 1}. ${info[i].title}`;
    byId('pfr').textContent = left > 0 ? `Quedan ${left} elementos por revelar en esta diapositiva` : '';
    byId('pnext').textContent = i < slides.length - 1 ? `${i + 2}. ${info[i + 1].title}` : 'Fin de la presentación';
    byId('pthumb').src = i < slides.length - 1 ? thumb(i + 1) : '';
    byId('pnotes').innerHTML = info[i].notes || '—';
    tip.classList.remove('on');
    if (changed && slides[i].id === 'gracias') setTimeout(conf, 900);
  }};

  // buttons
  byId('bnext').onclick = next; byId('bprev').onclick = prev;
  byId('bmenu').onclick = () => toggleMenu(); byId('bnotes').onclick = () => toggleNotes();
  byId('btimer').onclick = timerToggle; byId('bov').onclick = () => toggleOv();
  byId('bpres').onclick = () => togglePres(); byId('blaser').onclick = () => toggleLaser();
  byId('bhelp').onclick = () => toggleHelp(true); byId('bsig').onclick = () => openPop('siglas', byId('bsig'));
  byId('btheme').onclick = () => setTheme(isDark() ? 'light' : 'dark'); byId('bfs').onclick = fullscreen;

  // map layers panel
  const lyBtn = $('#layersBtn'), lyEl = $('#layers');
  function syncLayers() {
    if (!map) return;
    const st = map.layers();
    lyEl.querySelectorAll('[data-ly]').forEach(l => { l.classList.toggle('off', !!(l.dataset.only && l.dataset.only !== st.terrain)); l.querySelector('input').checked = !!st[l.dataset.ly]; });
    $('#exag').value = st.exag; $('#exOut').textContent = '×' + (+st.exag).toFixed(1).replace('.0', '').replace('.', ',');
    lyEl.querySelectorAll('[data-view]').forEach(b => b.style.display = st.terrain === 'ov' && !['south'].includes(b.dataset.view) ? 'none' : '');
  }
  function layersPanel(on = !lyEl.classList.contains('open')) {
    if (!map || (on && !document.body.classList.contains('plate-on'))) on = false;
    lyEl.classList.toggle('open', on); lyBtn.setAttribute('aria-expanded', on);
    if (on) syncLayers();
  }
  lyBtn.addEventListener('click', () => layersPanel());
  lyEl.addEventListener('change', e => { const l = e.target.closest('[data-ly]'); if (l && map) { map.layer(l.dataset.ly, e.target.checked); syncLayers(); } });
  $('#exag').addEventListener('input', e => { if (map) { map.setExag(+e.target.value); $('#exOut').textContent = '×' + (+e.target.value).toFixed(1).replace('.0', '').replace('.', ','); } });
  lyEl.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b && map) { const st = map.layers(); map.goView(st.terrain === 'ov' ? 'peru' : b.dataset.view); if (b.dataset.view === 'top' && !st.grid) { map.layer('grid', true); syncLayers(); } } });
  ['pointerdown', 'wheel'].forEach(t => lyEl.addEventListener(t, e => e.stopPropagation()));
  lyEl.addEventListener('keydown', e => { if (e.key === 'Escape' || e.key === 'c' || e.key === 'C') { layersPanel(false); lyBtn.focus(); } e.stopPropagation(); });

  // keyboard
  addEventListener('keydown', e => {
    if (ov.classList.contains('open')) { if (e.key === 'Escape') closePop(); return; }
    if (help.classList.contains('open')) { toggleHelp(false); if (e.key === 'Escape' || e.key === '?' || e.key === 'Enter' || e.key === ' ') { e.preventDefault(); return; } }
    if (blank.classList.contains('on')) { blank.classList.remove('on'); e.preventDefault(); return; }
    if (e.target.closest && e.target.closest('input,textarea')) return;
    if (e.target.matches && e.target.matches('[data-pop],button') && (e.key === 'Enter' || e.key === ' ')) return;
    const k = e.key;
    if (['ArrowRight', 'PageDown', ' ', 'Enter', 'ArrowDown'].includes(k)) { e.preventDefault(); if (ovw.classList.contains('open')) toggleOv(false); next(); }
    else if (['ArrowLeft', 'PageUp', 'Backspace', 'ArrowUp'].includes(k)) { e.preventDefault(); prev(); }
    else if (k === 'Home') show(0); else if (k === 'End') show(slides.length - 1);
    else if (k === 'm' || k === 'M') toggleMenu();
    else if (k === 'n' || k === 'N') toggleNotes();
    else if (k === 'o' || k === 'O') toggleOv();
    else if (k === 'p' || k === 'P') togglePres();
    else if (k === 'l' || k === 'L') toggleLaser();
    else if (k === 'b' || k === 'B' || k === '.') blank.classList.add('on');
    else if (k === 't' || k === 'T') timerToggle();
    else if (k === 'g' || k === 'G') openPop('siglas', null);
    else if (k === 'd' || k === 'D') setTheme(isDark() ? 'light' : 'dark');
    else if (k === 'f' || k === 'F') fullscreen();
    else if (k === 'r' || k === 'R') map && map.reframe();
    else if (k === '?' || k === 'h' || k === 'H') toggleHelp(true);
    else if (k === 'c' || k === 'C') layersPanel();
    else if (k === 'Escape') { toggleOv(false); toggleMenu(false); toggleNotes(false); toggleLaser(false); layersPanel(false); }
  });
  // swipe on touch screens
  let tx = null, ty = 0;
  stage.addEventListener('touchstart', e => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, {passive: true});
  stage.addEventListener('touchend', e => { if (tx === null) return; if (e.target.closest('input,button,.ctl,.seg')) { tx = null; return; } const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) && !e.target.closest('#map3d')) (dx < 0 ? next : prev)(); tx = null; }, {passive: true});

  // the toolbar hides when the mouse rests
  let idleT = null;
  const wake = () => { body.classList.remove('idle'); clearTimeout(idleT); idleT = setTimeout(() => { if (!menu.classList.contains('open') && !notes.classList.contains('open') && !ovw.classList.contains('open') && !pres.classList.contains('open')) body.classList.add('idle'); }, 2800); };
  addEventListener('mousemove', wake); addEventListener('touchstart', wake, {passive: true}); wake();

  window.__deck = {n: slides.length, steps: info.map(x => x.maxStep), show, titles: info.map(x => x.title), toggleOv, togglePres, toggleMenu, toggleNotes, toggleHelp, openPop, setTheme, toggleLaser};
  fit();
  const m = /^#d(\d+)$/.exec(location.hash);
  show(m ? +m[1] - 1 : 0, 0, false);
  try { if (!localStorage.getItem('mita-help2')) { setTimeout(() => toggleHelp(true), 600); setTimeout(() => toggleHelp(false), 9000); localStorage.setItem('mita-help2', '1'); } } catch (e) {}
})();
