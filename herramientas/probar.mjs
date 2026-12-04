// Recorre todas las diapositivas y todos sus pasos en el archivo sin internet y avisa si hay errores.
// Uso: npm run probar   (después de npm run build)
import {launch, OFFLINE, wait} from './chrome.mjs';
const browser = await launch();
const page = await browser.newPage();
await page.setViewport({width: 1600, height: 900});
const errs = [];
page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
await page.evaluateOnNewDocument(() => { try { localStorage.setItem('mita-help2', '1'); } catch (e) {} });
await page.goto(OFFLINE, {waitUntil: 'load'});
await wait(2500);
const d = await page.evaluate(() => ({n: window.__deck.n, steps: window.__deck.steps}));
for (let i = 0; i < d.n; i++) for (let k = 0; k <= d.steps[i]; k++) { await page.evaluate((i, k) => window.__deck.show(i, k), i, k); await wait(120); }
await browser.close();
console.log(`${d.n} diapositivas, ${d.steps.reduce((a, b) => a + b + 1, 0)} pasos recorridos.`, errs.length ? `Errores (${errs.length}):\n` + errs.slice(0, 10).join('\n') : 'Sin errores.');
process.exitCode = errs.length ? 1 : 0;
