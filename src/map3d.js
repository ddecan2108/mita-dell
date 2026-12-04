import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {Line2} from 'three/examples/jsm/lines/Line2.js';
import {LineMaterial} from 'three/examples/jsm/lines/LineMaterial.js';
import {LineGeometry} from 'three/examples/jsm/lines/LineGeometry.js';
import {CSS2DRenderer, CSS2DObject} from 'three/examples/jsm/renderers/CSS2DRenderer.js';

// Same projection as the Python build: Dell's equirectangular (lat_ts = -13), origin at 72°W, 14°S, km.
const R = 6378.137, COS = Math.cos(13 * Math.PI / 180), D2R = Math.PI / 180;
export const sc = (lon, lat) => [R * COS * D2R * (lon + 72), -R * D2R * (lat + 14)];

const C = {mita: 0x931c47, exento: 0x5f40b3, ink: 0x241430, gray: 0x9a93a0, ochre: 0x9a6a12};
const W = 1600, H = 900;
const b64i16 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new Int16Array(u.buffer); };
const b64u8 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function createMap(container, DATA, IMG) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({antialias: true, alpha: false, powerPreference: 'high-performance'});
  renderer.setClearColor(0xffffff, 1);
  const BG = {value: new THREE.Color(0xffffff)}, DK = {value: 0};
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  container.appendChild(renderer.domElement);
  const labels = new CSS2DRenderer();
  labels.domElement.style.position = 'absolute';
  labels.domElement.style.inset = '0';
  labels.domElement.style.pointerEvents = 'none';
  container.appendChild(labels.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, W / H, 1, 20000);
  camera.position.set(0, 2500, 2500);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = .08;
  controls.maxPolarAngle = Math.PI * .47;
  controls.minDistance = 60;
  controls.maxDistance = 6000;
  controls.zoomSpeed = .8;

  scene.add(new THREE.HemisphereLight(0xffffff, 0xd8d0d6, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(-500, 900, -300);
  scene.add(sun);

  const loader = new THREE.TextureLoader();
  const tex = name => { const t = loader.load(IMG[name], () => dirty = 3); t.anisotropy = 8; t.colorSpace = THREE.NoColorSpace; return t; };
  const blank = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); blank.needsUpdate = true;

  // ------------------------------------------------------------------ fades
  const fades = [];
  const fader = (apply, v = 0) => { const f = {cur: v, tgt: v, apply}; apply(v); fades.push(f); return f; };

  // ------------------------------------------------------------------ terrains
  const terr = {};
  function buildTerrain(key, baseTex, slots) {
    const m = DATA.terrain[key];
    const {w, h} = m;
    const hs = b64i16(m.heights);
    const pos = new Float32Array(w * h * 3), uv = new Float32Array(w * h * 2), hk = new Float32Array(w * h);
    for (let r = 0; r < h; r++) for (let c = 0; c < w; c++) {
      const i = r * w + c;
      pos[3 * i] = m.x[0] + (m.x[1] - m.x[0]) * c / (w - 1);
      pos[3 * i + 2] = m.z[0] + (m.z[1] - m.z[0]) * r / (h - 1);
      hk[i] = Math.max(hs[i], -60) / 1000;
      uv[2 * i] = c / (w - 1); uv[2 * i + 1] = 1 - r / (h - 1);
    }
    const idx = new Uint32Array((w - 1) * (h - 1) * 6);
    let k = 0;
    for (let r = 0; r < h - 1; r++) for (let c = 0; c < w - 1; c++) {
      const a = r * w + c, b = a + 1, d = a + w, e = d + 1;
      idx[k++] = a; idx[k++] = d; idx[k++] = b; idx[k++] = b; idx[k++] = d; idx[k++] = e;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setAttribute('h', new THREE.BufferAttribute(hk, 1));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeBoundingSphere();
    g.boundingSphere.radius *= 2;
    const mat = new THREE.ShaderMaterial({
      uniforms: {uBase: {value: tex(baseTex)}, uO0: {value: blank}, uO1: {value: blank}, uO2: {value: blank}, uO3: {value: blank},
        uOpa: {value: new THREE.Vector4()}, uExag: {value: 4}, uAlpha: {value: 0}, uWash: {value: 0}, uBg: BG, uDark: DK},
      vertexShader: `attribute float h;uniform float uExag;varying vec2 vUv;void main(){vUv=uv;vec3 p=position;float e=min(min(uv.x,1.0-uv.x),min(uv.y,1.0-uv.y));p.y=h*uExag*smoothstep(0.0,0.07,e);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}`,
      fragmentShader: `uniform sampler2D uBase,uO0,uO1,uO2,uO3;uniform vec4 uOpa;uniform float uAlpha,uWash,uDark;uniform vec3 uBg;varying vec2 vUv;
        vec3 ov(vec3 c,vec4 o,float a){return mix(c,o.rgb,o.a*a);}
        void main(){vec3 c=texture2D(uBase,vUv).rgb;c=mix(c,uBg,smoothstep(0.86,0.97,min(c.r,min(c.g,c.b)))*uDark*0.9);float eg=smoothstep(0.0,0.07,min(min(vUv.x,1.0-vUv.x),min(vUv.y,1.0-vUv.y)));c=ov(c,texture2D(uO0,vUv),uOpa.x);c=mix(c,uBg,uWash);c=ov(c,texture2D(uO1,vUv),uOpa.y);c=ov(c,texture2D(uO2,vUv),uOpa.z);c=ov(c,texture2D(uO3,vUv),uOpa.w);c=mix(uBg,c,eg);gl_FragColor=vec4(c,uAlpha);}`,
      transparent: true,
    });
    const mesh = new THREE.Mesh(g, mat);
    mesh.renderOrder = 0;
    scene.add(mesh);
    const t = {key, m, w, h, hk, mesh, mat, slotTex: {}, drapes: []};
    t.alpha = fader(v => { mat.uniforms.uAlpha.value = v; mesh.visible = v > .01; mat.depthWrite = v > .97; });
    t.exag = fader(v => { mat.uniforms.uExag.value = v; for (const d of t.drapes) d(); }, 4);
    t.wash = fader(v => { mat.uniforms.uWash.value = v; });
    t.opa = [0, 1, 2, 3].map(s => fader(v => { mat.uniforms.uOpa.value.setComponent(s, v); }));
    t.slot = (s, name) => { if (t.slotTex[s] === name) return; t.slotTex[s] = name; mat.uniforms['uO' + s].value = name ? tex(name) : blank; };
    for (const [s, name] of Object.entries(slots)) t.slot(+s, name);
    t.heightAt = (x, z) => {
      const fc = (x - m.x[0]) / (m.x[1] - m.x[0]) * (w - 1), fr = (z - m.z[0]) / (m.z[1] - m.z[0]) * (h - 1);
      const c0 = Math.max(0, Math.min(w - 2, Math.floor(fc))), r0 = Math.max(0, Math.min(h - 2, Math.floor(fr)));
      const tx = Math.min(1, Math.max(0, fc - c0)), tz = Math.min(1, Math.max(0, fr - r0));
      const a = hk[r0 * w + c0], b = hk[r0 * w + c0 + 1], c = hk[(r0 + 1) * w + c0], d = hk[(r0 + 1) * w + c0 + 1];
      return Math.max(0, (a * (1 - tx) + b * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz);
    };
    t.y = (x, z, lift = 0) => t.heightAt(x, z) * t.exag.cur + lift;
    terr[key] = t;
    return t;
  }
  const OV = buildTerrain('overview', 'tex_overview.jpg', {0: 'ov_borders.png', 1: 'ov_mita.png'});
  const ST = buildTerrain('study', 'tex_study.jpg', {0: 'st_outlines.png', 1: 'st_districts.png'});

  // ------------------------------------------------------------------ lines
  const lineMats = [];
  function lineLayer(t, coordsList, {color = C.mita, width = 3, lift = .6, dashed = false, dash = 6, gap = 5, order = 5} = {}) {
    const group = new THREE.Group();
    const mat = new LineMaterial({color, linewidth: width, transparent: true, opacity: 0, dashed, dashSize: dash, gapSize: gap, worldUnits: false, depthTest: true});
    mat.resolution.set(W, H);
    lineMats.push(mat);
    const items = [];
    for (const coords of coordsList) {
      const xz = coords.map(([lon, lat]) => sc(lon, lat));
      const geo = new LineGeometry();
      const ln = new Line2(geo, mat);
      ln.renderOrder = order;
      items.push({xz, geo, ln});
      group.add(ln);
    }
    const drape = () => {
      for (const it of items) {
        const p = [];
        for (const [x, z] of it.xz) p.push(x, t.y(x, z, lift), z);
        it.geo.setPositions(p);
        it.ln.computeLineDistances();
      }
    };
    drape();
    t.drapes.push(drape);
    scene.add(group);
    const f = fader(v => { mat.opacity = v; group.visible = v > .01; });
    return {group, mat, f, items, drape};
  }
  const G = DATA.geo;
  const L = {
    ovStudy: lineLayer(OV, G.study, {width: 4, lift: 2}),
    ovFull: lineLayer(OV, G.mitaFull, {color: 0x4a0c26, width: 2.2, lift: 2}),
    stStudy: lineLayer(ST, G.study, {width: 5, lift: .8, order: 6}),
  };
  for (const km of ['100', '75', '50', '25']) L['band' + km] = lineLayer(ST, G.bands[km], {color: C.ink, width: 2, lift: .7, dashed: true, dash: 7, gap: 6});
  const inkMats = ['100', '75', '50', '25'].map(k => L['band' + k].mat);

  // ------------------------------------------------------------------ lon/lat graticule (labels go on the south and west edges)
  const grat = {};
  function graticule(t, name, step, pad) {
    const [lo0, lo1] = t.m.lon, [la0, la1] = t.m.lat, lines = [];
    const lons = [], lats = [];
    for (let v = Math.ceil((lo0 + pad) / step) * step; v <= lo1 - pad + 1e-9; v += step) lons.push(+v.toFixed(3));
    for (let v = Math.ceil((la0 + pad) / step) * step; v <= la1 - pad + 1e-9; v += step) lats.push(+v.toFixed(3));
    const d = step / 24;
    for (const lon of lons) { const c = []; for (let la = la0 + pad; la <= la1 - pad + 1e-9; la += d) c.push([lon, la]); lines.push(c); }
    for (const lat of lats) { const c = []; for (let lo = lo0 + pad; lo <= lo1 - pad + 1e-9; lo += d) c.push([lo, lat]); lines.push(c); }
    const layer = lineLayer(t, lines, {color: 0x6f6878, width: 1.1, lift: .4, dashed: true, dash: 2, gap: 5, order: 3});
    inkMats.push(layer.mat);
    const deg = v => Math.abs(v) + '°';
    labelSet('grid' + name, t, [
      ...lons.map(lon => ({lon, lat: lats[0] - step * .3, cls: 'grat', html: deg(lon) + ' O', lift: 1})),
      ...lats.map(lat => ({lon: lons[0] - step * .45, lat, cls: 'grat', html: deg(lat) + ' S', lift: 1}))]);
    grat[name] = layer;
  }

  // ------------------------------------------------------------------ capitals (study)
  const caps = G.capitals;
  const capGeo = new THREE.CylinderGeometry(2.3, 2.3, 1.4, 18);
  const capMat = new THREE.MeshBasicMaterial({transparent: true, opacity: 0});
  const capMesh = new THREE.InstancedMesh(capGeo, capMat, caps.length);
  capMesh.renderOrder = 7;
  const capColor = new THREE.Color();
  const placeCaps = () => {
    const mtx = new THREE.Matrix4();
    caps.forEach((c, i) => { const [x, z] = sc(c.lon, c.lat); mtx.makeTranslation(x, ST.y(x, z, 1.2), z); capMesh.setMatrixAt(i, mtx); });
    capMesh.instanceMatrix.needsUpdate = true;
  };
  placeCaps();
  ST.drapes.push(placeCaps);
  let bandKm = 999;
  const colorCaps = () => {
    caps.forEach((c, i) => {
      const inside = c.d < bandKm && !c.c;
      capColor.set(inside ? (c.m ? C.mita : C.exento) : 0xbdb5c2);
      capMesh.setColorAt(i, capColor);
    });
    capMesh.instanceColor.needsUpdate = true;
  };
  colorCaps();
  scene.add(capMesh);
  const capsF = fader(v => { capMat.opacity = v; capMesh.visible = v > .01; });

  // ------------------------------------------------------------------ labels
  const labelSets = {};
  function labelSet(name, t, items) {
    const objs = items.map(it => {
      const el = document.createElement('div');
      el.className = 'lbl ' + (it.cls || '');
      el.innerHTML = `<span class="in">${it.html}</span>`;
      const o = new CSS2DObject(el);
      const [x, z] = sc(it.lon, it.lat);
      o.userData = {x, z, lift: it.lift ?? 3};
      o.position.set(x, t.y(x, z, o.userData.lift), z);
      scene.add(o);
      return o;
    });
    const re = () => objs.forEach(o => o.position.set(o.userData.x, t.y(o.userData.x, o.userData.z, o.userData.lift), o.userData.z));
    t.drapes.push(re);
    labelSets[name] = fader(v => objs.forEach(o => { o.element.style.opacity = v; o.visible = v > .01; }));
  }
  const P = Object.fromEntries(G.places.map(p => [p.n, p]));
  const lab = (n, cls, html, lift) => ({lon: P[n].lon, lat: P[n].lat, cls, html: html || n, lift});
  labelSet('ov', OV, [lab('Lima', 'city'), lab('Cusco', 'city'), lab('Arequipa', 'city'), lab('Puno', 'city'), lab('Ayacucho', 'city'),
    lab('Potosí', 'mine', 'Potosí<small>plata</small>', 40), lab('Huancavelica', 'mine', 'Huancavelica<small>mercurio</small>', 40)]);
  labelSet('st', ST, [lab('Cusco', 'city'), lab('Abancay', 'city'), lab('Puno', 'city'), lab('Arequipa', 'city'), lab('Juliaca', 'city')]);
  const cap = n => caps.find(c => c.n === n);
  const two = [cap('Acomayo'), cap('Calca')];
  labelSet('two', ST, [
    {lon: two[0].lon, lat: two[0].lat, cls: 'big m', html: 'Acomayo<small>mita · a 8.3 km de la línea</small>', lift: 9},
    {lon: two[1].lon, lat: two[1].lat, cls: 'big e', html: 'Calca<small>exento · a 24.7 km</small>', lift: 9}]);
  const jul = [cap('Juliaca'), cap('Atuncolla')];
  labelSet('jul', ST, [
    {lon: jul[0].lon, lat: jul[0].lat, cls: 'big m', html: 'Juliaca<small>mita · 85.7 km</small>', lift: 9},
    {lon: jul[1].lon, lat: jul[1].lat, cls: 'big m below', html: 'Atuncolla<small>mita · 79.1 km</small>', lift: 9}]);

  graticule(ST, 'st', 1, .3);
  graticule(OV, 'ov', 4, 1.4);

  // markers for named districts
  function markerSet(t, list, color, r = 3.4) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({color, transparent: true, opacity: 0});
    const stemMat = new THREE.LineBasicMaterial({color, transparent: true, opacity: 0});
    const objs = list.map(c => {
      const s = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), mat);
      const stem = new THREE.Line(new THREE.BufferGeometry(), stemMat);
      g.add(s, stem);
      const [x, z] = sc(c.lon, c.lat);
      return {s, stem, x, z, col: c.m};
    });
    const re = () => objs.forEach(o => { const y = t.y(o.x, o.z); o.s.position.set(o.x, y + 8, o.z); o.stem.geometry.setFromPoints([new THREE.Vector3(o.x, y, o.z), new THREE.Vector3(o.x, y + 8, o.z)]); });
    re(); t.drapes.push(re);
    scene.add(g);
    return fader(v => { mat.opacity = v; stemMat.opacity = v; g.visible = v > .01; });
  }
  const twoM = [markerSet(ST, [two[0]], C.mita), markerSet(ST, [two[1]], C.exento)];
  const julM = markerSet(ST, jul, C.mita);

  // connectors from the two capitals to the nearest point of the studied line
  const nearest = (x, z) => {
    let best = [1e9, 0, 0];
    for (const l of L.stStudy.items) for (let i = 1; i < l.xz.length; i++) {
      const [ax, az] = l.xz[i - 1], [bx, bz] = l.xz[i];
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      const px = ax + t * dx, pz = az + t * dz, d = Math.hypot(x - px, z - pz);
      if (d < best[0]) best = [d, px, pz];
    }
    return best;
  };
  const conn = (() => {
    const mat = new LineMaterial({color: C.ink, linewidth: 2.5, transparent: true, opacity: 0, dashed: true, dashSize: 4, gapSize: 3});
    mat.resolution.set(W, H); lineMats.push(mat);
    const g = new THREE.Group();
    const items = two.map(c => { const [x, z] = sc(c.lon, c.lat); const [, px, pz] = nearest(x, z); const geo = new LineGeometry(); const ln = new Line2(geo, mat); ln.renderOrder = 8; g.add(ln); return {x, z, px, pz, geo, ln}; });
    const re = () => items.forEach(it => { const p = []; for (let i = 0; i <= 24; i++) { const t = i / 24, x = it.x + (it.px - it.x) * t, z = it.z + (it.pz - it.z) * t; p.push(x, ST.y(x, z, 1.5), z); } it.geo.setPositions(p); it.ln.computeLineDistances(); });
    re(); ST.drapes.push(re); scene.add(g);
    return fader(v => { mat.opacity = v; g.visible = v > .01; });
  })();

  // ------------------------------------------------------------------ mines (overview)
  const mines = (() => {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({color: C.ink, transparent: true, opacity: 0});
    for (const n of ['Potosí', 'Huancavelica']) {
      const [x, z] = sc(P[n].lon, P[n].lat);
      const cone = new THREE.Mesh(new THREE.ConeGeometry(14, 42, 4), mat);
      cone.rotation.y = Math.PI / 4;
      cone.userData = {x, z};
      g.add(cone);
    }
    const re = () => g.children.forEach(c => c.position.set(c.userData.x, OV.y(c.userData.x, c.userData.z) + 21, c.userData.z));
    re(); OV.drapes.push(re); scene.add(g);
    return fader(v => { mat.opacity = v; g.visible = v > .01; });
  })();

  // ------------------------------------------------------------------ flows of conscripts
  const flows = (() => {
    const per = 6, n = G.flows.length * per;
    const aS = new Float32Array(n * 3), aE = new Float32Array(n * 3), aP = new Float32Array(n);
    const dest = {P: sc(P['Potosí'].lon, P['Potosí'].lat), H: sc(P['Huancavelica'].lon, P['Huancavelica'].lat)};
    let k = 0;
    for (const [lon, lat, to] of G.flows) {
      const [x, z] = sc(lon, lat), [ex, ez] = dest[to];
      for (let j = 0; j < per; j++) {
        aS.set([x, 0, z], 3 * k); aE.set([ex, 0, ez], 3 * k); aP[k] = Math.random(); k++;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aS', new THREE.BufferAttribute(aS, 3));
    g.setAttribute('aE', new THREE.BufferAttribute(aE, 3));
    g.setAttribute('aP', new THREE.BufferAttribute(aP, 1));
    const re = () => { for (let i = 0; i < n; i++) { aS[3 * i + 1] = OV.y(aS[3 * i], aS[3 * i + 2], 3); aE[3 * i + 1] = OV.y(aE[3 * i], aE[3 * i + 2], 30); } g.attributes.aS.needsUpdate = true; g.attributes.aE.needsUpdate = true; };
    re(); OV.drapes.push(re);
    const mat = new THREE.ShaderMaterial({
      uniforms: {uT: {value: 0}, uA: {value: 0}, uC: {value: new THREE.Color(C.mita)}},
      vertexShader: `attribute vec3 aS;attribute vec3 aE;attribute float aP;uniform float uT;varying float vT;
        void main(){float t=fract(uT*0.09+aP);vT=t;vec3 m=(aS+aE)*0.5;float d=distance(aS.xz,aE.xz);m.y+=d*0.22+20.0;
        vec3 p=mix(mix(aS,m,t),mix(m,aE,t),t);vec4 mv=modelViewMatrix*vec4(p,1.0);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(9000.0/-mv.z,2.0,9.0);}`,
      fragmentShader: `uniform float uA;uniform vec3 uC;varying float vT;void main(){vec2 q=gl_PointCoord-0.5;if(dot(q,q)>0.25)discard;
        float a=smoothstep(0.0,0.08,vT)*smoothstep(1.0,0.9,vT);gl_FragColor=vec4(uC,a*uA*0.9);}`,
      transparent: true, depthWrite: false,
    });
    const pts = new THREE.Points(g, mat);
    pts.frustumCulled = false; pts.renderOrder = 9;
    scene.add(pts);
    const f = fader(v => { mat.uniforms.uA.value = v; pts.visible = v > .01; });
    f.mat = mat;
    return f;
  })();

  // ------------------------------------------------------------------ data surfaces (Dell's Figures 2 and 3)
  const S = DATA.surfaces, grid = S.grid;
  const mitaGrid = b64u8(S.mitaGrid);
  const HMAX = 95, BASE = 3;
  const surf = {};
  const dataGroup = new THREE.Group();
  scene.add(dataGroup);
  function decodeSet(name) {
    const s = S.sets[name];
    const q = b64i16(s.z), v = new Float32Array(q.length);
    for (let i = 0; i < q.length; i++) v[i] = q[i] === -32768 ? NaN : q[i] / s.scale;
    return v;
  }
  const RANGES = {cons2001: [5.3, 6.75], height2005: [0, .55], hac1689: [0, 18], hac1845: [0, 1.2], hac1940: [0, 1], roads2006: [0, 105], educ1876: [0, .1], mkt: [0, .97]};
  const gx = [], gz = [];
  for (let c = 0; c < grid.nx; c++) gx.push(sc(grid.lon0 + c * grid.step, -14)[0]);
  for (let r = 0; r < grid.ny; r++) gz.push(sc(-72, grid.lat0 - r * grid.step)[1]);
  function buildSurface(name, sets, rangeKey) {
    const vals = sets.map(decodeSet);
    const [lo, hi] = RANGES[rangeKey];
    const nx = grid.nx, ny = grid.ny, n = nx * ny;
    const pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    const cm = new THREE.Color(C.mita), ce = new THREE.Color(C.exento);
    const valid = new Uint8Array(n);
    const ys = vals.map(v => { const y = new Float32Array(n); for (let i = 0; i < n; i++) y[i] = isNaN(v[i]) ? 0 : BASE + (Math.min(Math.max(v[i], lo), hi) - lo) / (hi - lo) * HMAX; return y; });
    for (let r = 0; r < ny; r++) for (let c = 0; c < nx; c++) {
      const i = r * nx + c;
      valid[i] = isNaN(vals[0][i]) ? 0 : 1;
      pos[3 * i] = gx[c]; pos[3 * i + 1] = ys[0][i]; pos[3 * i + 2] = gz[r];
      const cc = mitaGrid[i] === 1 ? cm : ce;
      col[3 * i] = cc.r; col[3 * i + 1] = cc.g; col[3 * i + 2] = cc.b;
    }
    const idx = [];
    for (let r = 0; r < ny - 1; r++) for (let c = 0; c < nx - 1; c++) {
      const a = r * nx + c, b = a + 1, d = a + nx, e = d + 1;
      if (valid[a] && valid[b] && valid[d] && valid[e]) idx.push(a, d, b, b, d, e);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .82, metalness: 0, side: THREE.DoubleSide, transparent: true, opacity: 0});
    const mesh = new THREE.Mesh(g, mat);
    mesh.renderOrder = 3;
    // observed district values: dots on stalks
    const s0 = S.sets[sets[0]];
    const maxN = Math.max(...s0.points.map(p => p[3]));
    const dotMat = new THREE.MeshBasicMaterial({transparent: true, opacity: 0});
    const dots = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), dotMat, s0.points.length);
    const stalkPos = [];
    const mtx = new THREE.Matrix4(), cl = new THREE.Color();
    s0.points.forEach((p, i) => {
      const [x, z] = sc(p[0], p[1]);
      const y = BASE + (Math.min(Math.max(p[2], lo), hi) - lo) / (hi - lo) * HMAX;
      const rr = 1.8 + 3.6 * Math.sqrt(p[3] / maxN);
      mtx.makeScale(rr, rr, rr).setPosition(x, y, z);
      dots.setMatrixAt(i, mtx);
      cl.set(p[4] ? 0x7d1640 : 0x4a3192);
      dots.setColorAt(i, cl);
      stalkPos.push(x, 0, z, x, y, z);
    });
    const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(stalkPos, 3));
    const stalkMat = new THREE.LineBasicMaterial({color: 0x8f8796, transparent: true, opacity: 0});
    const stalks = new THREE.LineSegments(sg, stalkMat);
    const grp = new THREE.Group();
    grp.add(mesh, dots, stalks);
    dataGroup.add(grp);
    const o = {mesh, g, ys, valid, grp, dotsF: null};
    o.f = fader(v => { mat.opacity = v; mat.depthWrite = v > .95; grp.visible = v > .01; });
    o.dotsF = fader(v => { dotMat.opacity = v; stalkMat.opacity = v * .7; dots.visible = stalks.visible = v > .01; });
    o.setK = k => {
      const a = Math.floor(k), b = Math.min(ys.length - 1, a + 1), t = k - a;
      const p = g.attributes.position.array;
      for (let i = 0; i < valid.length; i++) p[3 * i + 1] = ys[a][i] * (1 - t) + ys[b][i] * t;
      g.attributes.position.needsUpdate = true;
      g.computeVertexNormals();
    };
    surf[name] = o;
    return o;
  }
  const surfDefs = {cons2001: [['cons2001'], 'cons2001'], height2005: [['height2005'], 'height2005'], mkt: [['mkt1994poly0', 'mkt1994poly1', 'mkt1994poly2', 'mkt1994poly3'], 'mkt']};
  const getSurf = name => surf[name] || buildSurface(name, ...surfDefs[name]);

  // boundary curtain in data space
  const curtain = (() => {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({color: C.mita, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false});
    for (const l of L.stStudy.items) {
      const p = [], idx = [];
      l.xz.forEach(([x, z], i) => { p.push(x, 0, z, x, BASE + HMAX * .75, z); if (i) { const a = 2 * (i - 1); idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
      const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); geo.setIndex(idx);
      const m = new THREE.Mesh(geo, mat); m.renderOrder = 4; g.add(m);
    }
    scene.add(g);
    return fader(v => { mat.opacity = v * .07; g.visible = v > .01; });
  })();

  // ------------------------------------------------------------------ cameras
  const VIEWS = {
    peru: {t: [-170, 0, -470], d: 3350, pol: 28, az: 0},
    south: {t: [120, 0, 170], d: 2050, pol: 36, az: 0},
    study: {t: [-10, 0, 55], d: 860, pol: 40, az: 0},
    two: {t: [5, 0, -35], d: 430, pol: 44, az: -8},
    jul: {t: [130, 0, 140], d: 640, pol: 44, az: 8},
    low: {t: [-10, 0, 55], d: 700, pol: 63, az: -22},
    data: {t: [-10, 38, 40], d: 820, pol: 61, az: -32},
    dataSide: {t: [-10, 38, 40], d: 760, pol: 76, az: -78},
    top: {t: [-10, 0, 40], d: 930, pol: 0.6, az: 0},
    topPeru: {t: [-120, 0, -420], d: 3600, pol: 0.6, az: 0},
  };
  let fly = null, view = VIEWS.peru, viewOffset = 0, offCur = 0, autoRotate = false;
  const sph = (v) => { const p = v.pol * D2R, a = v.az * D2R; return new THREE.Vector3(Math.sin(p) * Math.sin(a), Math.cos(p), Math.sin(p) * Math.cos(a)).multiplyScalar(v.d); };
  function flyTo(v, ms = 1800) {
    view = v;
    const fromT = controls.target.clone(), fromO = camera.position.clone().sub(fromT);
    const toT = new THREE.Vector3(...v.t), toO = sph(v);
    const fs = new THREE.Spherical().setFromVector3(fromO), ts = new THREE.Spherical().setFromVector3(toO);
    let dth = ts.theta - fs.theta; if (dth > Math.PI) dth -= 2 * Math.PI; if (dth < -Math.PI) dth += 2 * Math.PI;
    fly = {t0: performance.now(), ms: reduce ? 1 : ms, fromT, toT, fs, ts, dth};
  }
  camera.position.copy(sph(view)).add(new THREE.Vector3(...view.t));
  controls.target.set(...view.t);

  // ------------------------------------------------------------------ state machine
  let current = {}, lastCam = null;
  const setOn = (f, on) => { f.tgt = on ? 1 : 0; };
  function setState(st) {
    current = st;
    OV.alpha.tgt = st.terrain === 'overview' ? 1 : 0;
    ST.alpha.tgt = st.terrain === 'study' ? 1 : 0;
    ST.exag.tgt = st.exag ?? 4;
    ST.wash.tgt = st.wash ?? 0;
    OV.exag.tgt = 7;
    const ov = st.ov || {};
    OV.opa[0].tgt = 1; OV.opa[1].tgt = ov.mita ? 1 : 0;
    const so = st.st || {};
    ST.opa[0].tgt = so.outlines ? 1 : 0;
    ST.opa[1].tgt = so.districts ? 1 : 0;
    if (so.choroA) ST.slot(2, so.choroA);
    if (so.choroB) ST.slot(3, so.choroB);
    ST.opa[2].tgt = so.choroA ? (so.aOpa ?? 1) : 0;
    ST.opa[3].tgt = so.choroB ? (so.bOpa ?? 0) : 0;
    const lines = st.lines || {};
    for (const [k, l] of Object.entries(L)) setOn(l.f, !!lines[k]);
    setOn(capsF, !!st.caps);
    bandKm = st.band ?? 999; colorCaps();
    const labs = [...(st.labels || []), ...(st.two ? ['two'] : []), ...(st.jul ? ['jul'] : [])];
    for (const [k, f] of Object.entries(labelSets)) setOn(f, labs.includes(k));
    setOn(twoM[0], !!st.two); setOn(twoM[1], !!st.two); setOn(conn, !!st.two);
    setOn(julM, !!st.jul);
    for (const [k, l] of Object.entries(grat)) { setOn(l.f, !!st.grid && st.terrain === (k === 'st' ? 'study' : 'overview')); setOn(labelSets['grid' + k], !!st.grid && st.terrain === (k === 'st' ? 'study' : 'overview')); }
    setOn(mines, !!st.mines);
    setOn(flows, !!st.flows);
    setOn(curtain, !!st.surface);
    for (const [k, o] of Object.entries(surf)) { setOn(o.f, st.surface === k); setOn(o.dotsF, st.surface === k && st.dots !== false); }
    if (st.surface) { const o = getSurf(st.surface); setOn(o.f, true); setOn(o.dotsF, st.dots !== false); if (st.k !== undefined) o.setK(st.k); }
    autoRotate = !!st.rotate && !reduce;
    viewOffset = st.offset ?? 0;
    if (st.cam && VIEWS[st.cam] && (st.cam !== lastCam || st.force)) flyTo(VIEWS[st.cam], st.ms);
    lastCam = st.cam;
  }
  function setK(k) { const o = surf.mkt; if (o) o.setK(k); }
  function setBand(km) { bandKm = km; colorCaps(); }
  function setChoro(a, b, mix) { ST.opa[2].tgt = 1 - mix; ST.opa[3].tgt = mix; if (a) ST.slot(2, a); if (b) ST.slot(3, b); }
  function reframe() { flyTo(view, 900); }

  // ------------------------------------------------------------------ loop
  let scale = 1, dirty = 3, last = performance.now(), visible = true;
  function resize(stageScale) {
    scale = stageScale;
    renderer.setPixelRatio(Math.min(2.5, (window.devicePixelRatio || 1) * scale));
    renderer.setSize(W, H, false);
    renderer.domElement.style.width = W + 'px';
    renderer.domElement.style.height = H + 'px';
    labels.setSize(W, H);
    for (const m of lineMats) m.resolution.set(W, H);
    dirty = 3;
  }
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(.6, (now - last) / 1000); last = now;
    if (!visible) return;
    let moving = false;
    for (const f of fades) { if (Math.abs(f.tgt - f.cur) > .002) { f.cur += (f.tgt - f.cur) * Math.min(1, dt * 3.2); f.apply(f.cur); moving = true; } else if (f.cur !== f.tgt) { f.cur = f.tgt; f.apply(f.cur); moving = true; } }
    if (fly) {
      const t = Math.min(1, (now - fly.t0) / fly.ms), e = ease(t);
      controls.target.lerpVectors(fly.fromT, fly.toT, e);
      const s = new THREE.Spherical(fly.fs.radius + (fly.ts.radius - fly.fs.radius) * e, fly.fs.phi + (fly.ts.phi - fly.fs.phi) * e, fly.fs.theta + fly.dth * e);
      camera.position.copy(new THREE.Vector3().setFromSpherical(s).add(controls.target));
      if (t >= 1) fly = null;
      moving = true;
    }
    if (Math.abs(viewOffset - offCur) > .5) { offCur += (viewOffset - offCur) * Math.min(1, dt * 4); moving = true; } else offCur = viewOffset;
    camera.setViewOffset(W, H, -offCur / 2, 0, W, H);
    controls.autoRotate = autoRotate && !fly;
    controls.autoRotateSpeed = .35;
    if (controls.update()) moving = true;
    if (flows.cur > .01) { flows.mat.uniforms.uT.value = now / 1000; moving = true; }
    if (autoRotate) moving = true;
    if (moving || dirty > 0) {
      renderer.render(scene, camera);
      labels.render(scene, camera);
      dirty = Math.max(0, dirty - 1);
    }
  }
  controls.addEventListener('start', () => { fly = null; });
  controls.addEventListener('change', () => { dirty = 2; });
  requestAnimationFrame(frame);
  function setTheme(dark) {
    const c = dark ? 0x141829 : 0xffffff;
    renderer.setClearColor(c, 1); BG.value.set(c); DK.value = dark ? 1 : 0;
    for (const m of inkMats) m.color.set(dark ? 0xd9d3ea : (m === grat.st?.mat || m === grat.ov?.mat ? 0x6f6878 : C.ink));
    dirty = 3;
  }

  // ------------------------------------------------------------------ compass: shows where north is; click to put north up
  const compass = document.createElement('button');
  compass.className = 'compass';
  compass.type = 'button';
  compass.title = 'Norte arriba';
  compass.setAttribute('aria-label', 'Girar el mapa con el norte arriba');
  compass.innerHTML = '<svg viewBox="-20 -20 40 40" width="46" height="46"><circle r="18" class="cbg"/><path d="M0-12 4.5 1 0-1.5-4.5 1z" class="cn"/><path d="M0 12 4.5 1 0-1.5-4.5 1z" class="cs"/><text y="-13.5" text-anchor="middle" class="ct">N</text></svg>';
  container.appendChild(compass);
  compass.addEventListener('click', () => flyTo({...view, az: 0}, 900));
  let lastAz = 99;
  controls.addEventListener('change', () => { const a = controls.getAzimuthalAngle(); if (Math.abs(a - lastAz) > .002) { lastAz = a; compass.firstChild.style.transform = `rotate(${a}rad)`; } });

  // ------------------------------------------------------------------ hover: data of the nearest district capital
  const tip = document.createElement('div');
  tip.className = 'captip';
  container.appendChild(tip);
  const pv = new THREE.Vector3();
  renderer.domElement.addEventListener('pointermove', e => {
    if (capsF.cur < .5 || e.pointerType === 'touch') { tip.classList.remove('on'); return; }
    const r = renderer.domElement.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * W, my = (e.clientY - r.top) / r.height * H;
    let best = null, bd = 16;
    caps.forEach(c => { const [x, z] = sc(c.lon, c.lat); pv.set(x, ST.y(x, z, 1.2), z).project(camera); if (pv.z > 1) return; const px = (pv.x + 1) / 2 * W, py = (1 - pv.y) / 2 * H, dd = Math.hypot(px - mx, py - my); if (dd < bd) { bd = dd; best = {c, px, py}; } });
    if (!best) { tip.classList.remove('on'); return; }
    const c = best.c, inBand = c.d < bandKm && !c.c;
    tip.innerHTML = `<b>${c.n}</b><span class="${c.m ? 'm' : 'e'}">${c.m ? 'mita (tratamiento)' : 'exento (control)'}</span>` +
      `<span>A ${c.d.toFixed(1).replace('.', ',')} km de la línea</span><span>Altitud media ${Math.round(c.e).toLocaleString('es-PE')} m · pendiente ${c.s.toFixed(1).replace('.', ',')}°</span>` +
      (c.c ? '<span class="x">Cusco metropolitano: excluido</span>' : bandKm < 900 ? `<span class="${inBand ? 'in' : 'x'}">${inBand ? 'Dentro' : 'Fuera'} de la franja de ${bandKm} km</span>` : '');
    tip.style.left = best.px + 'px'; tip.style.top = best.py + 'px';
    tip.classList.toggle('left', best.px > W - 300);
    tip.classList.add('on');
  });
  renderer.domElement.addEventListener('pointerleave', () => tip.classList.remove('on'));

  // ------------------------------------------------------------------ layers panel API
  const terrKey = () => current.terrain === 'overview' ? 'ov' : 'st';
  function layer(name, on) {
    const k = terrKey(), T = k === 'st' ? ST : OV;
    if (name === 'grid') { setOn(grat[k].f, on); setOn(labelSets['grid' + k], on); }
    else if (name === 'caps') setOn(capsF, on);
    else if (name === 'districts') { if (k === 'st') ST.opa[1].tgt = on ? 1 : 0; else OV.opa[1].tgt = on ? 1 : 0; }
    else if (name === 'outlines') T.opa[0].tgt = on ? 1 : 0;
    else if (name === 'line') setOn(k === 'st' ? L.stStudy.f : L.ovFull.f, on);
    else if (/^band\d+$/.test(name)) { setOn(L[name].f, on); const km = +name.slice(4); if (on) bandKm = km; else if (bandKm === km) bandKm = 999; colorCaps(); }
    else if (name === 'names') setOn(labelSets[k], on);
    else if (name === 'rotate') autoRotate = on && !reduce;
    dirty = 3;
  }
  function layers() {
    const k = terrKey(), T = k === 'st' ? ST : OV, on = f => f.tgt > .5;
    return {terrain: k, grid: on(grat[k].f), caps: on(capsF), districts: (k === 'st' ? ST : OV).opa[1].tgt > .5, outlines: T.opa[0].tgt > .5,
      line: on(k === 'st' ? L.stStudy.f : L.ovFull.f), band100: on(L.band100.f), band75: on(L.band75.f), band50: on(L.band50.f),
      names: on(labelSets[k]), rotate: autoRotate, exag: T.exag.tgt};
  }
  function setExag(v) { (terrKey() === 'st' ? ST : OV).exag.tgt = v; }
  function goView(name) { if (VIEWS[name]) flyTo(VIEWS[name], 1300); }
  return {setState, setK, setBand, setChoro, reframe, resize, setTheme, layer, layers, setExag, goView, setVisible: v => { visible = v; dirty = 3; }, getSurf};
}
