// Static SVG figures for the deck. All numbers come from Dell (2010); comments name the table.
const M = 'var(--mita-ch)', E = 'var(--exento-ch)', INK = 'var(--ink)', MUT = 'var(--muted)', AX = 'var(--rule)', GR = 'color-mix(in srgb,var(--rule) 55%,transparent)', GRAY = 'var(--gry)';
const fmt = (v, d = 1) => (v < 0 ? '−' : v > 0 ? '+' : '') + Math.abs(v).toFixed(d);
const svg = (w, h, body, label) => `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${label}">${body}</svg>`;
const t = (x, y, s, cls = 'lab', a = 'start', extra = '') => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${a}" ${extra}>${s}</text>`;

// Coefficient rows with 95% intervals on a shared axis.
function coefRows({w, h, rows, lo, hi, ticks, unit, left = 300, right = 70, zeroLabel, colorOf, label}) {
  const top = 34, bottom = 46, rh = (h - top - bottom) / rows.length;
  const X = v => left + (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * (w - left - right);
  let b = '';
  for (const tk of ticks) b += `<line x1="${X(tk)}" x2="${X(tk)}" y1="${top - 8}" y2="${h - bottom + 6}" class="${tk === 0 ? 'ax' : 'grid'}"/>` + t(X(tk), h - bottom + 28, (tk > 0 ? '+' : tk < 0 ? '−' : '') + Math.abs(tk) + unit, 'lab', 'middle');
  if (zeroLabel) b += t(X(0) + 6, top - 14, zeroLabel, 'lab');
  rows.forEach((r, i) => {
    const y = top + rh * (i + .5);
    if (r.group) { b += t(10, y + 6, r.group, 'lab2', 'start', 'font-weight="700"'); return; }
    const c = colorOf ? colorOf(r) : INK;
    b += t(left - 16, y + 6, r.name, 'lab2', 'end', r.bold ? 'font-weight="700"' : '');
    b += `<line class="ci" style="--i:${i}" x1="${X(r.lo)}" x2="${X(r.hi)}" y1="${y}" y2="${y}" stroke="${c}" stroke-width="3" stroke-linecap="round" opacity="${r.faint ? .45 : 1}"/>`;
    if (r.hi > hi) b += `<path d="M${X(hi)} ${y}l-8 -5v10z" fill="${c}"/>`;
    if (r.lo < lo) b += `<path d="M${X(lo)} ${y}l8 -5v10z" fill="${c}"/>`;
    b += `<circle class="pt" style="--i:${i}" cx="${X(r.v)}" cy="${y}" r="${r.bold ? 8 : 6.5}" fill="${c}" stroke="#fff" stroke-width="2" opacity="${r.faint ? .55 : 1}"><title>${r.name}: ${fmt(r.v)}${unit}</title></circle>`;
    if (r.show !== false) b += t(X(r.hi) + 10, y + 6, fmt(r.v) + unit, 'val halo vt', 'start', `fill="${c}" style="--i:${i}"`);
  });
  return svg(w, h, b, label);
}

export const charts = {
  // Slide: RD logic — a schematic, not data.
  rdSketch(el) {
    const w = 640, h = 360, l = 50, r = 610, top = 40, bot = 300, x0 = (l + r) / 2;
    const f = x => 170 - 70 * Math.sin((x - l) / (r - l) * 2.3) ;
    let pl = '', pr = '';
    for (let x = l; x <= x0; x += 4) pl += `${x === l ? 'M' : 'L'}${x} ${f(x) + 55}`;
    for (let x = x0; x <= r; x += 4) pr += `${x === x0 ? 'M' : 'L'}${x} ${f(x)}`;
    let b = `<line x1="${l}" x2="${r}" y1="${bot}" y2="${bot}" class="ax"/><line x1="${l}" x2="${l}" y1="${top}" y2="${bot}" class="ax"/>`;
    b += `<line x1="${x0}" x2="${x0}" y1="${top - 10}" y2="${bot}" stroke="${M}" stroke-width="3" stroke-dasharray="7 6"/>`;
    b += `<path class="dr" pathLength="1" d="${pl}" fill="none" stroke="${M}" stroke-width="4"/><path class="dr" style="--i:1" pathLength="1" d="${pr}" fill="none" stroke="${E}" stroke-width="4"/>`;
    b += `<path class="vt" style="--i:8" d="M${x0 + 14} ${f(x0)}V${f(x0) + 55}" stroke="${INK}" stroke-width="2" marker-end="url(#ar)" marker-start="url(#ar)"/>`;
    b += `<defs><marker id="ar" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="${INK}"/></marker></defs>`;
    b += t(x0 + 24, f(x0) + 34, 'γ: el salto', 'val vt', 'start', 'style="--i:9"');
    b += t(x0 - 10, top - 16, 'la frontera', 'lab', 'end', `fill="${M}"`);
    b += t(l + 8, bot + 30, 'dentro de la mita', 'lab', 'start', `fill="${M}"`);
    b += t(r, bot + 30, 'fuera de la mita', 'lab', 'end', `fill="${E}"`);
    b += t(l - 12, top + 10, 'bienestar', 'lab', 'end', 'transform="rotate(-90 ' + (l - 26) + ' ' + (top + 70) + ')"');
    b += t(r, top + 6, 'Esquema ilustrativo', 'lab', 'end');
    el.innerHTML = svg(w, h, b, 'Esquema de una regresión discontinua');
  },

  // Table I, sample <50 km.
  balance(el) {
    const rows = [
      {n: 'Altitud media (m)', a: 4117, b: 4096, lo: 0, hi: 4500, d: 0, sig: 'no'},
      {n: 'Pendiente (grados)', a: 5.87, b: 6.95, lo: 0, hi: 8, d: 2, sig: 'depende del error'},
      {n: 'Hogares indígenas (%)', a: 71.0, b: 64.5, lo: 0, hi: 100, d: 1, sig: 'no'},
      {n: 'Tributo de 1572 (log)', a: 1.58, b: 1.61, lo: 0, hi: 2, d: 2, sig: 'no'},
    ];
    const w = 470, h = 286, l = 10, r = 300, rh = 68;
    let b = '';
    rows.forEach((o, i) => {
      const y = 30 + i * rh, X = v => l + (v - o.lo) / (o.hi - o.lo) * (r - l);
      b += t(l, y, o.n, 'lab2', 'start', 'font-weight="700"');
      b += `<line x1="${l}" x2="${r}" y1="${y + 24}" y2="${y + 24}" class="grid"/>`;
      b += `<rect class="bar" style="--i:${i}" x="${l}" y="${y + 14}" width="${X(o.a) - l}" height="9" fill="${M}" rx="2"/><rect class="bar" style="--i:${i}" x="${l}" y="${y + 27}" width="${X(o.b) - l}" height="9" fill="${E}" rx="2"/>`;
      b += t(X(Math.max(o.a, o.b)) + 10, y + 32, `${o.a.toLocaleString('es-PE', {minimumFractionDigits: o.d, maximumFractionDigits: o.d})} · ${o.b.toLocaleString('es-PE', {minimumFractionDigits: o.d, maximumFractionDigits: o.d})}`, 'val');
      b += t(X(Math.max(o.a, o.b)) + 10, y + 50, o.sig === 'no' ? 'sin diferencia' : o.sig, 'lab', 'start', 'font-size="15"');
    });
    el.innerHTML = svg(w, h, b, 'Comparación de medias dentro y fuera de la mita, Tabla I');
  },

  // Table V: t = coefficient / s.e., panels A, B, C.
  placebo(el) {
    const rows = [['Log del tributo medio', [.65, .66, 1.33]], ['Parte a encomenderos', [-.33, -.52, -.5]], ['Parte a sacerdotes', [.21, .53, .42]],
      ['Parte a justicias', [.4, .67, .5]], ['Parte a caciques', [.6, -.25, -.25]], ['% varones de 18 a 50', [-.67, -1.5, -1.57]], ['% niños', [.92, .5, .12]], ['% mujeres', [-.56, -.92, -.8]]];
    const w = 820, h = 470, left = 270, right = 40, top = 50, bot = 52, rh = (h - top - bot) / rows.length;
    const X = v => left + (v + 3) / 6 * (w - left - right);
    let b = `<rect x="${X(-1.96)}" y="${top - 18}" width="${X(1.96) - X(-1.96)}" height="${h - top - bot + 22}" fill="var(--lmor)"/>`;
    b += t((X(-1.96) + X(1.96)) / 2, top - 26, 'zona sin significancia al 5% (|t| < 1.96)', 'lab', 'middle');
    for (const tk of [-3, -2, -1, 0, 1, 2, 3]) b += `<line x1="${X(tk)}" x2="${X(tk)}" y1="${top - 18}" y2="${h - bot + 4}" class="${tk === 0 ? 'ax' : 'grid'}"/>` + t(X(tk), h - bot + 26, (tk > 0 ? '+' : tk < 0 ? '−' : '') + Math.abs(tk), 'lab', 'middle');
    b += t(X(0), h - 4, 'estadístico t del salto (coeficiente ÷ error estándar)', 'lab', 'middle');
    const shapes = ['A', 'B', 'C'];
    rows.forEach(([n, ts], i) => {
      const y = top + rh * (i + .5);
      b += t(left - 16, y + 6, n, 'lab2', 'end');
      ts.forEach((v, j) => { b += `<circle class="pt" style="--i:${i}" cx="${X(v)}" cy="${y + (j - 1) * 7}" r="6.5" fill="${[INK, M, E][j]}" stroke="#fff" stroke-width="1.5"><title>${n}, panel ${shapes[j]}: t = ${fmt(v, 2)}</title></circle>`; });
    });
    el.innerHTML = svg(w, h, b, 'Prueba placebo con datos de 1572, Tabla V');
  },

  // Table II, <50 km sample. Consumption in % (exp transform), stunting in percentage points.
  table2(el) {
    const cons = [{name: 'A · lon–lat', v: -28.2, lo: -53.2, hi: 10.3, k: 'A'}, {name: 'B · dist. Potosí', v: -28.0, lo: -40.4, hi: -13.1, k: 'B', bold: true}, {name: 'C · dist. frontera', v: -20.1, lo: -33.3, hi: -4.3, k: 'C'}];
    const st = [{name: 'A · lon–lat', v: 8.7, lo: -.7, hi: 18.1}, {name: 'B · dist. Potosí', v: 7.8, lo: 3.1, hi: 12.5}, {name: 'C · dist. frontera', v: 6.4, lo: 1.9, hi: 10.9, bold: true}];
    const a = coefRows({w: 700, h: 250, rows: cons, lo: -60, hi: 20, ticks: [-60, -40, -20, 0, 20], unit: '%', left: 210, colorOf: () => M, label: 'Efecto en el consumo con intervalos de 95%'});
    const b = coefRows({w: 700, h: 250, rows: st, lo: -5, hi: 20, ticks: [-5, 0, 5, 10, 15, 20], unit: ' p.p.', left: 210, colorOf: () => M, label: 'Efecto en la talla baja con intervalos de 95%'});
    el.innerHTML = `<div class="stack"><div><b class="lab2">Consumo del hogar, 2001</b>${a}</div><div><b class="lab2">Talla baja infantil, 2005</b>${b}</div></div>`;
  },

  // Table III (<50 km) plus the baseline of Table II.
  spec(el) {
    const R = [
      ['Base A · cúbico lon–lat', -28.2, -53.2, 10.3, 8.7, -.7, 18.1, 1], ['Base B · cúbico dist. Potosí', -28.0, -40.4, -13.1, 7.8, 3.1, 12.5, 1], ['Base C · cúbico dist. frontera', -20.1, -33.3, -4.3, 6.4, 1.9, 10.9, 1],
      ['Lineal lon–lat', -13.3, -32.6, 11.4, 6.2, 1.1, 11.3], ['Cuadrático lon–lat', -30.3, -54.4, 6.4, 10.6, 1.4, 19.8], ['Cuártico lon–lat', -29.0, -57.3, 18.2, 5.7, -3.7, 15.1],
      ['Lineal dist. Potosí', -19.7, -33.0, -3.9, 4.9, .2, 9.6], ['Cuadrático dist. Potosí', -26.6, -39.6, -10.7, 7.2, 2.7, 11.7], ['Cuártico dist. Potosí', -28.1, -40.6, -13.1, 7.1, 3.0, 11.2],
      ['Lineal interactuado, Potosí', -20.3, -33.8, -4.0, 4.3, 0, 8.6], ['Cuadrático interactuado, Potosí', -24.8, -39.5, -6.5, 3.9, -.6, 8.4],
      ['Lineal dist. frontera', -20.0, -33.1, -4.4, 5.8, 1.3, 10.3], ['Cuadrático dist. frontera', -20.1, -33.3, -4.3, 6.1, 1.6, 10.6], ['Cuártico dist. frontera', -21.8, -34.2, -7.1, 6.3, 1.8, 10.8],
      ['Lineal interactuado, frontera', -32.0, -54.9, 2.7, 9.5, -3.2, 22.2], ['Cuadrático interactuado, frontera', -25.5, -63.7, 52.6, 13.6, -3.3, 30.5], ['MCO sin polinomio', -20.3, -33.2, -4.9, 4.9, -.2, 10.0]];
    const cons = R.map(r => ({name: r[0], v: r[1], lo: r[2], hi: r[3], bold: !!r[7], show: false, faint: r[3] > 0}));
    const st = R.map(r => ({name: '', v: r[4], lo: r[5], hi: r[6], bold: !!r[7], show: false, faint: r[5] < 0}));
    const a = coefRows({w: 760, h: 650, rows: cons, lo: -60, hi: 20, ticks: [-60, -40, -20, 0, 20], unit: '%', left: 330, right: 20, colorOf: r => r.bold ? INK : M, label: 'Consumo: 17 especificaciones'});
    const b = coefRows({w: 420, h: 650, rows: st, lo: -5, hi: 25, ticks: [0, 10, 20], unit: ' p.p.', left: 20, right: 30, colorOf: r => r.bold ? INK : M, label: 'Talla baja: 17 especificaciones'});
    el.innerHTML = `<div style="display:grid;grid-template-columns:760px 420px;gap:24px;align-items:end"><div><b class="lab2">Consumo, % (intervalo de 95%)</b>${a}</div><div><b class="lab2">Talla baja, p.p.</b>${b}</div></div>`;
  },

  // Slide 22: the assignment plane. Longitude on x, latitude on y, from Dell's GIS files (district capitals and boundary).
  lonlat(el) {
    const G = window.MITA && window.MITA.geo; if (!G) return;
    const COS = Math.cos(13 * Math.PI / 180), KM = 111.32;
    const LO = [-74.42, -69.86], LA = [-16.12, -13.06], k = 188, ml = 70, mt = 12, mb = 52, mr = 14;
    const pw = (LO[1] - LO[0]) * COS * k, ph = (LA[1] - LA[0]) * k, w = Math.round(ml + pw + mr), h = Math.round(mt + ph + mb);
    const X = lon => ml + (lon - LO[0]) * COS * k, Y = lat => mt + (LA[1] - lat) * k;
    const path = pts => pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
    const km = (a, b) => Math.hypot((a[0] - b[0]) * COS * KM, (a[1] - b[1]) * KM);
    let b = `<defs><clipPath id="llclip"><rect x="${ml}" y="${mt}" width="${pw}" height="${ph}"/></clipPath></defs>`;
    b += `<rect x="${ml}" y="${mt}" width="${pw}" height="${ph}" class="ll-bg"/>`;
    const poly = G.mitaPoly || G.mitaRegion;
    b += `<g clip-path="url(#llclip)"><path class="ll-fill" fill-rule="evenodd" d="${poly.map(a => path(a) + 'Z').join('')}"/>`;
    for (let lon = -74; lon <= -70; lon++) b += `<line class="grid" x1="${X(lon)}" x2="${X(lon)}" y1="${mt}" y2="${mt + ph}"/>`;
    for (let lat = -16; lat <= -13; lat++) b += `<line class="grid" x1="${ml}" x2="${ml + pw}" y1="${Y(lat)}" y2="${Y(lat)}"/>`;
    b += `<path class="ll-perim" d="${poly.filter(a => a.length > 8).map(path).join('')}"/>`;
    for (const kmB of ['100', '75', '50']) b += `<path class="ll-band" data-b="${kmB}" d="${G.bands[kmB].map(a => path(a) + 'Z').join('')}"/>`;
    b += G.study.map((a, i) => `<path class="ll-seg" pathLength="1" style="--i:${i}" d="${path(a)}"/>`).join('');
    b += '</g>';
    for (let lon = -74; lon <= -70; lon++) b += t(X(lon), mt + ph + 24, Math.abs(lon) + '° O', 'lab', 'middle');
    for (let lat = -16; lat <= -13; lat++) b += t(ml - 10, Y(lat) + 5, Math.abs(lat) + '° S', 'lab', 'end');
    b += t(ml + pw / 2, h - 4, 'Longitud de la capital distrital (eje x)', 'lab2', 'middle');
    b += `<text class="lab2" text-anchor="middle" transform="translate(16 ${mt + ph / 2}) rotate(-90)">Latitud (eje y)</text>`;
    const caps = G.capitals;
    b += caps.map(c => `<circle class="ll-cap ${c.c ? 'cz' : c.m ? 'cm' : 'ce'}" data-d="${c.d}" cx="${X(c.lon).toFixed(1)}" cy="${Y(c.lat).toFixed(1)}" r="${c.c ? 5 : 5.5}"><title>${c.n}: ${c.c ? 'Cusco metropolitano, excluido' : c.m ? 'mita' : 'exento'} · ${c.d.toFixed(1)} km de la línea</title></circle>`).join('');
    // distance from two capitals to the nearest point of the studied boundary
    const near = c => { let best = [1e9]; for (const a of G.study) for (let i = 1; i < a.length; i++) { const p = a[i - 1], q = a[i], ax = (p[0] - c.lon) * COS, ay = p[1] - c.lat, bx = (q[0] - c.lon) * COS, by = q[1] - c.lat, dx = bx - ax, dy = by - ay, tt = Math.max(0, Math.min(1, -(ax * dx + ay * dy) / (dx * dx + dy * dy || 1))), px = ax + tt * dx, py = ay + tt * dy, d = Math.hypot(px, py); if (d < best[0]) best = [d, c.lon + px / COS, c.lat + py]; } return best; };
    for (const [n, cls, dx, dy, anchor] of [['Acomayo', 'm', 14, 26, 'start'], ['Calca', 'e', -12, -14, 'end']]) {
      const c = caps.find(o => o.n === n); if (!c) continue;
      const [, lon2, lat2] = near(c);
      b += `<g class="ll-pair"><line x1="${X(c.lon)}" y1="${Y(c.lat)}" x2="${X(lon2)}" y2="${Y(lat2)}" class="ll-dist"/><circle cx="${X(lon2)}" cy="${Y(lat2)}" r="4" class="ll-foot"/>` +
        `<circle cx="${X(c.lon)}" cy="${Y(c.lat)}" r="9" class="ll-ring ${cls}"/>` + t(X(c.lon) + dx, Y(c.lat) + dy, `${n}: ${c.d.toFixed(1)} km`, 'val halo ' + cls, anchor) + '</g>';
    }
    const P = Object.fromEntries(G.places.map(p => [p.n, p]));
    for (const [n, dx, dy, a] of [['Cusco', 10, -10, 'start'], ['Abancay', -8, -12, 'end'], ['Puno', 8, 18, 'start'], ['Juliaca', 8, -8, 'start'], ['Arequipa', 8, 16, 'start']])
      if (P[n] && P[n].lat > LA[0] && P[n].lat < LA[1] && P[n].lon > LO[0] && P[n].lon < LO[1]) b += `<rect class="ll-city" x="${X(P[n].lon) - 4}" y="${Y(P[n].lat) - 4}" width="8" height="8"/>` + t(X(P[n].lon) + dx, Y(P[n].lat) + dy, n, 'lab halo', a);
    b += `<g class="ll-key">${t(ml + pw - 12, mt + 26, 'tramo estudiado: cruza la cordillera', 'lab halo', 'end', 'fill="var(--mita-ch)" font-weight="700"')}${t(ml + pw - 12, mt + 48, 'resto del perímetro: borde de la cordillera', 'lab halo', 'end')}</g>`;
    el.innerHTML = svg(w, h, b, 'Capitales distritales en el plano longitud–latitud con la frontera de la mita');
    const root = el.firstChild, slide = el.closest('.slide');
    const setBand = v => { root.dataset.band = v; root.querySelectorAll('.ll-cap').forEach(c => c.classList.toggle('out', +c.dataset.d >= +v)); };
    setBand(50);
    if (slide) {
      slide.addEventListener('step', e => { for (let j = 0; j <= 4; j++) root.classList.toggle('k' + j, e.detail >= j); });
      slide.querySelectorAll('[data-ll]').forEach(btn => btn.addEventListener('click', () => {
        slide.querySelectorAll('[data-ll]').forEach(x => x.setAttribute('aria-pressed', x === btn ? 'true' : 'false'));
        setBand(btn.dataset.ll);
        slide.querySelectorAll('[data-llrow]').forEach(r => r.classList.toggle('focus', r.dataset.llrow === btn.dataset.ll));
      }));
    }
  },

  // Slide 24: the three running variables drawn on the study area.
  fmaps(el) {
    const G = window.MITA && window.MITA.geo; if (!G) return;
    const COS = Math.cos(13 * Math.PI / 180), KM = 111.32;
    const LO = [-74.45, -69.85], LA = [-16.15, -13.0], k = 92, w = Math.round((LO[1] - LO[0]) * COS * k), h = Math.round((LA[1] - LA[0]) * k);
    const X = lon => (lon - LO[0]) * COS * k, Y = lat => (LA[1] - lat) * k;
    const path = pts => pts.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
    const kind = el.dataset.kind;
    const base = id => `<defs><clipPath id="fm${id}"><rect width="${w}" height="${h}" rx="8"/></clipPath></defs><rect width="${w}" height="${h}" rx="8" class="ll-bg"/>` +
      `<g clip-path="url(#fm${id})"><path class="ll-fill" fill-rule="evenodd" d="${(G.mitaPoly || G.mitaRegion).map(a => path(a) + 'Z').join('')}"/>`;
    const seg = G.study.map(a => `<path class="ll-seg on" d="${path(a)}"/>`).join('');
    const caps = G.capitals.filter(c => !c.c && c.d < 50);
    let b = base(kind);
    if (kind === 'A') {
      for (let lon = -74; lon <= -70; lon += .5) b += `<line x1="${X(lon)}" x2="${X(lon)}" y1="0" y2="${h}" class="${lon % 1 ? 'grid' : 'gridb'}"/>`;
      for (let lat = -16; lat <= -13; lat += .5) b += `<line x1="0" x2="${w}" y1="${Y(lat)}" y2="${Y(lat)}" class="${lat % 1 ? 'grid' : 'gridb'}"/>`;
      b += seg + caps.map(c => `<circle cx="${X(c.lon)}" cy="${Y(c.lat)}" r="3.2" class="ll-cap ${c.m ? 'cm' : 'ce'}"/>`).join('') + '</g>';
      b += `<path d="M18 ${h - 18}h96" class="fm-ax" marker-end="url(#fmar)"/><path d="M18 ${h - 18}v-80" class="fm-ax" marker-end="url(#fmar)"/>` + t(120, h - 12, 'x: longitud', 'lab halo') + t(24, h - 104, 'y: latitud', 'lab halo');
    } else if (kind === 'B') {
      const pot = G.places.find(p => p.n === 'Potosí');
      const px = X(pot.lon), py = Y(pot.lat);
      for (let r = 500; r <= 1150; r += 50) { const rr = r / KM * k; b += `<circle cx="${px}" cy="${py}" r="${rr}" class="${r % 200 ? 'grid' : 'gridb'}" fill="none"/>`; }
      b += seg;
      const ds = caps.map(c => Math.hypot((c.lon - pot.lon) * COS * KM, (c.lat - pot.lat) * KM)), lo = Math.min(...ds), hi = Math.max(...ds);
      b += caps.map((c, i) => `<circle cx="${X(c.lon)}" cy="${Y(c.lat)}" r="3.6" fill="color-mix(in srgb,var(--ink) ${Math.round(85 - 70 * (ds[i] - lo) / (hi - lo))}%,var(--paper))"><title>${c.n}: ${Math.round(ds[i])} km de Potosí</title></circle>`).join('') + '</g>';
      b += `<path d="M${w - 16} ${h - 16}l-70 -50" class="fm-ax" marker-end="url(#fmar)" transform="rotate(180 ${w - 51} ${h - 41})"/>` + t(w - 14, h - 66, 'hacia Potosí', 'lab halo', 'end');
      b += t(14, 24, `de ${Math.round(lo / 10) * 10} a ${Math.round(hi / 10) * 10} km`, 'lab halo');
    } else {
      for (const kmB of ['100', '75', '50', '25']) b += `<path d="${G.bands[kmB].map(a => path(a) + 'Z').join('')}" class="fm-band" opacity="${{100: .35, 75: .5, 50: .75, 25: 1}[kmB]}"/>`;
      b += seg + caps.map(c => `<circle cx="${X(c.lon)}" cy="${Y(c.lat)}" r="3.2" class="ll-cap ${c.m ? 'cm' : 'ce'}"/>`).join('') + '</g>';
      b += t(14, 24, 'curvas a 25, 50, 75 y 100 km de la línea', 'lab halo');
    }
    b = `<defs><marker id="fmar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--ink)"/></marker></defs>` + b;
    el.innerHTML = svg(w, h, b, {A: 'Cuadrícula de longitud y latitud', B: 'Distancia a Potosí', C: 'Distancia a la frontera'}[kind]);
  },

  // Table VII, panel C: effect as a share of the regional mean.
  educ(el) {
    const rows = [{name: 'Alfabetismo, 1876', v: -61, lo: -94, hi: -28}, {name: 'Años de escuela, 1940', v: -44, lo: -76, hi: -13}, {name: 'Años de escuela, 2001', v: -2.5, lo: -21, hi: 16}];
    el.innerHTML = coefRows({w: 700, h: 230, rows, lo: -100, hi: 25, ticks: [-100, -75, -50, -25, 0, 25], unit: '%', left: 230, colorOf: r => r.hi > 0 ? GRAY : M, label: 'Efecto de la mita en educación como porcentaje de la media'});
  },

  // Table VIII, panel C, metres of road per km².
  roads(el) {
    const rows = [{name: 'Red local', v: .5, lo: -23.4, hi: 24.5}, {name: 'Red regional', v: -35.8, lo: -54.2, hi: -17.4}, {name: 'Regional asfaltada o afirmada', v: -32.5, lo: -49.4, hi: -15.5}];
    el.innerHTML = coefRows({w: 700, h: 230, rows, lo: -60, hi: 30, ticks: [-60, -40, -20, 0, 20], unit: '', left: 300, colorOf: r => r.hi > 0 ? GRAY : 'var(--ink)', label: 'Efecto de la mita en la densidad vial, metros por km²'});
  },

  // Table IX col. 2 and the OLS on bordering districts, percentage points.
  market(el) {
    const rows = [{name: 'A · cúbico lon–lat', v: -7.4, lo: -14.5, hi: -.3}, {name: 'B · cúbico dist. Potosí', v: -20.8, lo: -26.7, hi: -14.9}, {name: 'C · cúbico dist. frontera', v: -22.5, lo: -28.8, hi: -16.2}, {name: 'MCO, distritos limítrofes', v: -17.8, lo: -27.6, hi: -8.0}];
    el.innerHTML = coefRows({w: 700, h: 270, rows, lo: -35, hi: 5, ticks: [-30, -20, -10, 0], unit: ' p.p.', left: 270, colorOf: () => 'var(--green-ch)', label: 'Efecto de la mita en la venta al mercado'});
  },
};

export function drawCharts(root = document) {
  for (const el of root.querySelectorAll('[data-chart]')) { if (!el.dataset.drawn && charts[el.dataset.chart]) { charts[el.dataset.chart](el); el.dataset.drawn = 1; } }
}
