import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'tmp-validation-images');
const browser = await chromium.connectOverCDP('http://127.0.0.1:9333');
const context = await browser.newContext();
const page = await context.newPage();
const out = { base: 'http://127.0.0.1:4173', onlineLoad: false, swReady: false, offlineReload: false, apprenticeVisible: false, error: null };

try {
  await page.goto('http://127.0.0.1:4173/apprentice', { waitUntil: 'networkidle', timeout: 90_000 });
  out.onlineLoad = /Apprentice Mode|Precision diagonal|Skill Card/i.test(await page.locator('body').innerText());
  // Wait for service worker
  out.swReady = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return false;
    const reg = await navigator.serviceWorker.ready;
    return Boolean(reg?.active);
  });
  await page.waitForTimeout(1500);
  await context.setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded', timeout: 60_000 });
  const text = await page.locator('body').innerText();
  out.offlineReload = /Apprentice Mode|TOT|Skill/i.test(text);
  out.apprenticeVisible = /Apprentice Mode/i.test(text);
  out.snippet = text.slice(0, 500);
  await context.setOffline(false);
} catch (e) {
  out.error = e instanceof Error ? e.message : String(e);
  try {
    await context.setOffline(false);
  } catch {
    /* ignore */
  }
}

await context.close();
fs.writeFileSync(path.join(outDir, 'pwa-offline-probe.json'), JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
process.exit(out.offlineReload ? 0 : 2);
