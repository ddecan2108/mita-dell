// Abre Chrome sin ventana para las herramientas de prueba. Si Chrome está en otro lugar, indica la ruta en la variable CHROME.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import puppeteer from 'puppeteer-core';
export const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
export const OFFLINE = pathToFileURL(path.join(ROOT, 'offline', 'Exposicion_mita_Dell_2010.html')).href;
const candidates = {
  win32: ['C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe', 'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'), 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe'],
  darwin: ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'],
  linux: ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser'],
}[process.platform] || [];
export async function launch() {
  const exe = process.env.CHROME || candidates.find(p => p && fs.existsSync(p));
  if (!exe) throw new Error('No encontré Chrome. Indica su ruta, por ejemplo: CHROME="C:\\ruta\\chrome.exe" npm run probar');
  return puppeteer.launch({executablePath: exe, headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--allow-file-access-from-files']});
}
export const wait = ms => new Promise(r => setTimeout(r, ms));
