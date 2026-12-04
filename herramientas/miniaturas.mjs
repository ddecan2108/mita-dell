// Vuelve a sacar las miniaturas que usan la vista general y el modo presentador (miniaturas/sNN.jpg, 480 × 270).
// Úsalo si agregas, quitas o cambias diapositivas. Después vuelve a correr npm run build.
// Uso: npm run miniaturas
import fs from 'node:fs';
import path from 'node:path';
import {launch, OFFLINE, ROOT, wait} from './chrome.mjs';
const DIR = path.join(ROOT, 'miniaturas');
fs.rmSync(DIR, {recursive: true, force: true});
fs.mkdirSync(DIR, {recursive: true});
const browser = await launch();
const page = await browser.newPage();
await page.setViewport({width: 1600, height: 900, deviceScaleFactor: 0.3});
await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mita-help2', '1'); localStorage.removeItem('mita-theme'); } catch (e) {} });
await page.goto(OFFLINE, {waitUntil: 'load'});
await wait(2500);
await page.evaluate(() => { for (const id of ['bar', 'prog']) document.getElementById(id).style.display = 'none'; });
const d = await page.evaluate(() => ({n: window.__deck.n, steps: window.__deck.steps}));
for (let i = 0; i < d.n; i++) {
  await page.evaluate((i, k) => window.__deck.show(i, k), i, d.steps[i]);
  await wait(2800);
  await page.screenshot({path: path.join(DIR, `s${String(i + 1).padStart(2, '0')}.jpg`), type: 'jpeg', quality: 70});
  process.stdout.write(`\r${i + 1}/${d.n}`);
}
await browser.close();
console.log('\nMiniaturas listas. Corre npm run build para incluirlas.');
