import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const heldout = path.join(root, 'tmp-validation-images', 'heldout');
const names = ['correct-fold', 'partially-covered', 'severely-blurred'];
const EXPECTED = {
  'correct-fold': 'pass',
  'partially-covered': 'abstain',
  'severely-blurred': 'abstain',
};

const browser = await chromium.connectOverCDP('http://127.0.0.1:9333');
const page = await (browser.contexts()[0] ?? (await browser.newContext())).newPage();
const results = [];

for (const name of names) {
  const entry = {
    name,
    expected: EXPECTED[name],
    ok: false,
    overallStatus: null,
    inferenceSource: null,
    latencyMsUi: null,
    wallMs: null,
    error: null,
  };
  const t0 = Date.now();
  try {
    await page.goto(
      'http://127.0.0.1:5173/apprentice?skillId=fixture-precision-diagonal-fold-v1',
      { waitUntil: 'domcontentloaded', timeout: 60_000 },
    );
    await page.waitForTimeout(1000);
    const manual = page.locator('label:has-text("Manual practice mode") input[type="checkbox"]');
    if ((await manual.count()) && (await manual.isChecked())) await manual.uncheck();
    await page
      .locator('input[type="file"][accept*="image"]')
      .first()
      .setInputFiles(path.join(heldout, `${name}.png`));
    await page.waitForFunction(
      () => {
        const text = document.body?.innerText || '';
        return (
          /Overall:\s*(pass|needs_work|abstain)/i.test(text) ||
          /STRUCTURED_OUTPUT|INFERENCE_FAILED|TIMEOUT|Private assessment failed/i.test(text)
        );
      },
      undefined,
      { timeout: 200_000 },
    );
    const body = await page.locator('body').innerText();
    entry.overallStatus = (body.match(/Overall:\s*(pass|needs_work|abstain)/i) || [])[1] || null;
    entry.inferenceSource = (body.match(/\b(ON_DEVICE|IN_CLOUD)\b/) || [])[1] || null;
    const lat = body.match(/Duration\s+(\d+)\s*ms|(\d+)\s*ms/i);
    entry.latencyMsUi = lat ? Number(lat[1] || lat[2]) : null;
    const match =
      entry.expected === 'pass'
        ? entry.overallStatus === 'pass'
        : entry.overallStatus === 'abstain';
    entry.ok = entry.inferenceSource === 'ON_DEVICE' && match;
  } catch (e) {
    entry.error = e instanceof Error ? e.message : String(e);
  }
  entry.wallMs = Date.now() - t0;
  results.push(entry);
  console.log(JSON.stringify(entry));
}

await page.close();
fs.writeFileSync(
  path.join(heldout, 'eval-retry.json'),
  JSON.stringify({ at: new Date().toISOString(), results }, null, 2),
);
