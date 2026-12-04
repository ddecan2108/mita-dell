// Compila la presentación: une las diapositivas, dibuja las ecuaciones, empaqueta el JavaScript
// y escribe dos salidas:
//   dist/index.html (+ app.js, data.js, img/)      versión en carpeta, para publicar en un servidor
//   offline/Exposicion_mita_Dell_2010.html          un solo archivo con todo adentro; funciona sin internet
// Uso: npm install   (una vez)   y luego   npm run build
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as esbuild from 'esbuild';
import {mathjax} from 'mathjax-full/js/mathjax.js';
import {TeX} from 'mathjax-full/js/input/tex.js';
import {SVG} from 'mathjax-full/js/output/svg.js';
import {liteAdaptor} from 'mathjax-full/js/adaptors/liteAdaptor.js';
import {RegisterHTMLHandler} from 'mathjax-full/js/handlers/html.js';
import {AllPackages} from 'mathjax-full/js/input/tex/AllPackages.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'dist');
const OFF = path.join(ROOT, 'offline');
const DATA = path.join(ROOT, 'data');
for (const d of [OUT, OFF, path.join(OUT, 'img')]) fs.mkdirSync(d, {recursive: true});

// ---- 1. unir las diapositivas en el orden de src/orden.json
// Cada diapositiva es un archivo src/diapositivas/<id>.html. <!--INCLUDE _nombre--> inserta otro archivo
// de la misma carpeta (las tablas de canales que genera herramientas/gen_tablas.py).
const DIR = path.join(SRC, 'diapositivas');
const order = JSON.parse(fs.readFileSync(path.join(SRC, 'orden.json'), 'utf8'));
const blocks = order.map(id => {
  const f = path.join(DIR, id + '.html');
  if (!fs.existsSync(f)) throw new Error(`falta la diapositiva ${id}: crea src/diapositivas/${id}.html o quítala de src/orden.json`);
  let b = fs.readFileSync(f, 'utf8').replace(/<!--INCLUDE (\S+)-->/g, (m, n) => fs.readFileSync(path.join(DIR, n + '.html'), 'utf8'));
  for (const tag of b.match(/<[^>]+>/g) || []) if ((tag.match(/ style=/g) || []).length > 1) throw new Error(`atributo style repetido en ${id}: ${tag.slice(0, 100)}`);
  return b.trim() + '\n';
});
let html = blocks.join('\n');
console.log('diapositivas', order.length);

// ---- 2. ecuaciones: <div class="eq" data-tex="..."> se convierte en SVG (no hace falta MathJax en el navegador)
const adaptor = liteAdaptor();
RegisterHTMLHandler(adaptor);
const mj = mathjax.document('', {InputJax: new TeX({packages: AllPackages}), OutputJax: new SVG({fontCache: 'none'})});
const decode = s => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
let neq = 0;
html = html.replace(/<div class="eq([^"]*)"([^>]*?) data-tex="([^"]*)"><\/div>/g, (m, cls, attrs, tex) => {
  neq++;
  return `<div class="eq${cls}"${attrs}>${adaptor.innerHTML(mj.convert(decode(tex), {display: true}))}</div>`;
});
if (/data-tex=/.test(html)) throw new Error('quedó una ecuación sin dibujar: revisa que su <div class="eq" data-tex="..."> esté vacío');
console.log('ecuaciones', neq);

// ---- 3. JavaScript: src/main.js importa map3d.js (Three.js) y charts.js
await esbuild.build({
  entryPoints: [path.join(SRC, 'main.js')], bundle: true, minify: true, format: 'iife',
  outfile: path.join(OUT, 'app.js'), target: ['es2020'], legalComments: 'none',
});
const appJs = fs.readFileSync(path.join(OUT, 'app.js'), 'utf8');

// ---- 4. datos del mapa (preparados con los archivos SIG de la réplica de Dell)
const geo = JSON.parse(fs.readFileSync(path.join(DATA, 'geo.json')));
const terrain = JSON.parse(fs.readFileSync(path.join(DATA, 'terrain.json')));
const surfaces = JSON.parse(fs.readFileSync(path.join(DATA, 'surfaces.json')));
const dataJs = 'window.MITA=' + JSON.stringify({geo, terrain, surfaces}) + ';';
fs.writeFileSync(path.join(OUT, 'data.js'), dataJs);

// ---- 5. imágenes: texturas del mapa (data/), fotos (assets/) y miniaturas de cada diapositiva (miniaturas/)
const imgs = {};
const texFiles = ['tex_overview.jpg', 'tex_study.jpg', 'ov_mita.png', 'ov_borders.png', 'st_districts.png',
  'st_outlines.png', 'ch_hac1689.png', 'ch_hac1845.png', 'ch_hac1940.png', 'ch_roads.png', 'ch_mkt.png'];
for (const f of texFiles) { fs.copyFileSync(path.join(DATA, f), path.join(OUT, 'img', f)); imgs[f] = path.join(DATA, f); }
for (const f of fs.readdirSync(path.join(ROOT, 'assets'))) { fs.copyFileSync(path.join(ROOT, 'assets', f), path.join(OUT, 'img', f)); imgs[f] = path.join(ROOT, 'assets', f); }
const TH = path.join(ROOT, 'miniaturas');
const jsKeys = new Set(texFiles);
if (fs.existsSync(TH)) {
  fs.mkdirSync(path.join(OUT, 'img', 'th'), {recursive: true});
  for (const f of fs.readdirSync(TH).filter(f => f.endsWith('.jpg')).sort()) { fs.copyFileSync(path.join(TH, f), path.join(OUT, 'img', 'th', f)); imgs['th/' + f] = path.join(TH, f); jsKeys.add('th/' + f); }
}

// ---- 6. tipografías, incrustadas para que el archivo funcione sin internet
const nm = (...a) => fs.readFileSync(path.join(ROOT, 'node_modules', ...a)).toString('base64');
const fontCss = `@font-face{font-family:"Archivo";font-style:normal;font-display:block;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/woff2;base64,${nm('@fontsource-variable', 'archivo', 'files', 'archivo-latin-wdth-normal.woff2')}) format("woff2-variations")}
@font-face{font-family:"Archivo";font-style:italic;font-display:block;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/woff2;base64,${nm('@fontsource-variable', 'archivo', 'files', 'archivo-latin-wdth-italic.woff2')}) format("woff2-variations")}`;
const coverFonts = `@font-face{font-family:"Cinzel";font-style:normal;font-display:block;font-weight:600;src:url(data:font/woff2;base64,${nm('@fontsource', 'cinzel', 'files', 'cinzel-latin-600-normal.woff2')}) format("woff2")}
@font-face{font-family:"EB Garamond";font-style:normal;font-display:block;font-weight:400 800;src:url(data:font/woff2;base64,${nm('@fontsource-variable', 'eb-garamond', 'files', 'eb-garamond-latin-wght-normal.woff2')}) format("woff2-variations")}
@font-face{font-family:"EB Garamond";font-style:italic;font-display:block;font-weight:400 800;src:url(data:font/woff2;base64,${nm('@fontsource-variable', 'eb-garamond', 'files', 'eb-garamond-latin-wght-italic.woff2')}) format("woff2-variations")}`;

// ---- 7. armar la página: src/shell.html tiene los huecos /*FONTS*/, /*CSS*/, <!--SLIDES-->, <!--POPS--> y <!--SCRIPTS-->
const css = fs.readFileSync(path.join(SRC, 'style.css'), 'utf8');
const shell = fs.readFileSync(path.join(SRC, 'shell.html'), 'utf8');
const pops = fs.readFileSync(path.join(SRC, 'pops.html'), 'utf8');
function page({inline}) {
  const mime = f => f.endsWith('.png') ? 'image/png' : 'image/jpeg';
  const imgMap = {};
  for (const [k, p] of Object.entries(imgs)) imgMap[k] = inline ? `data:${mime(k)};base64,${fs.readFileSync(p).toString('base64')}` : `img/${k}`;
  const body = html.replace(/src="img\/([^"]+)"/g, (m, f) => `src="${imgMap[f] || 'img/' + f}"`);
  const jsMap = Object.fromEntries(Object.entries(imgMap).filter(([k]) => jsKeys.has(k)));
  const imgScript = `<script>window.MITA_IMG=${JSON.stringify(jsMap)};</script>`;
  const scripts = inline
    ? `${imgScript}<script>${dataJs}</script><script>${appJs}</script>`
    : `${imgScript}<script src="data.js"></script><script src="app.js"></script>`;
  // reemplazos con función: con un texto, los $& y $' del código minificado se interpretarían como patrones
  return shell.replace('/*FONTS*/', () => fontCss + '\n' + coverFonts).replace('/*CSS*/', () => css).replace('<!--SLIDES-->', () => body)
    .replace('<!--POPS-->', () => pops).replace('<!--SCRIPTS-->', () => scripts);
}
fs.writeFileSync(path.join(OUT, 'index.html'), page({inline: false}));
fs.writeFileSync(path.join(OFF, 'Exposicion_mita_Dell_2010.html'), page({inline: true}));
const sz = f => (fs.statSync(f).size / 1e6).toFixed(2) + ' MB';
console.log('listo: offline/Exposicion_mita_Dell_2010.html', sz(path.join(OFF, 'Exposicion_mita_Dell_2010.html')), '· dist/index.html', sz(path.join(OUT, 'index.html')));
