/**
 * Runtime probe: Apprentice private criterion assessment via Chrome CDP.
 * Does not fabricate ON_DEVICE success — records actual UI/inference outcomes.
 *
 * Usage: node scripts/apprentice-runtime-probe.mjs
 * Requires: Vite on 127.0.0.1:5173 and Chrome with --remote-debugging-port=9333
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const images = {
  correct: path.join(root, 'tmp-validation-images', 'fold-correct.png'),
  incorrect: path.join(root, 'tmp-validation-images', 'fold-incorrect.png'),
  ambiguous: path.join(root, 'tmp-validation-images', 'fold-ambiguous.png'),
};

const results = [];

async function runCase(page, label, filePath) {
  const started = Date.now();
  const entry = {
    label,
    file: path.basename(filePath),
    ok: false,
    overallStatus: null,
    inferenceSource: null,
    latencyMsUi: null,
    error: null,
    criterionStatuses: [],
    wallMs: null,
  };

  try {
    await page.goto(
      'http://127.0.0.1:5173/apprentice?skillId=fixture-precision-diagonal-fold-v1',
      { waitUntil: 'domcontentloaded', timeout: 60_000 },
    );
    await page.waitForTimeout(1500);

    // Prefer model mode if available
    const manual = page.locator('label:has-text("Manual practice mode") input[type="checkbox"]');
    if (await manual.count()) {
      if (await manual.isChecked()) {
        await manual.uncheck();
      }
    }

    const input = page.locator('input[type="file"][accept*="image"]').first();
    await input.setInputFiles(filePath);

    // Wait until spinner clears after upload (Nano can take >60s)
    await page.waitForFunction(() => {
      const text = document.body?.innerText || '';
      return (
        /Overall:\s*(pass|needs_work|abstain)/i.test(text) ||
        /STRUCTURED_OUTPUT|INFERENCE_FAILED|TIMEOUT|Private assessment failed|APP_CHECK|unavailable/i.test(
          text,
        )
      );
    }, { timeout: 200_000 });

    const body = await page.locator('body').innerText();
    const overallMatch = body.match(/Overall:\s*(pass|needs_work|abstain)/i);
    // Prefer InferenceMeta line patterns over marketing copy containing ONLY_ON_DEVICE
    const metaBlock = body.match(/Actual source[:\s]*([A-Z_]+)|Source[:\s]*(ON_DEVICE|IN_CLOUD|UNKNOWN)/i);
    const sourceMatch =
      metaBlock?.[1] ||
      metaBlock?.[2] ||
      (body.match(/\b(ON_DEVICE|IN_CLOUD)\b/) || [])[1] ||
      null;
    const latencyMatch = body.match(/Latency[:\s]*(\d+)\s*ms|(\d+)\s*ms/i);
    entry.overallStatus = overallMatch?.[1] ?? null;
    entry.inferenceSource = sourceMatch;
    entry.latencyMsUi = latencyMatch
      ? Number(latencyMatch[1] || latencyMatch[2])
      : null;
    entry.criterionStatuses = [
      ...body.matchAll(/\b(SATISFIED|NOT_SATISFIED|INSUFFICIENT_EVIDENCE|NOT_APPLICABLE)\b/g),
    ].map((m) => m[1]);
    const errMatch = body.match(
      /(STRUCTURED_OUTPUT_VALIDATION_FAILED[\s\S]{0,200}|INFERENCE_FAILED[\s\S]{0,200}|TIMEOUT[\s\S]{0,120}|Private assessment failed[\s\S]{0,200})/i,
    );
    if (errMatch) entry.error = errMatch[1].replace(/\s+/g, ' ').slice(0, 300);
    entry.ok = Boolean(entry.overallStatus) && entry.inferenceSource === 'ON_DEVICE';
    entry.pageSnippet = body.slice(0, 1200);
  } catch (err) {
    entry.error = err instanceof Error ? err.message : String(err);
  }
  entry.wallMs = Date.now() - started;
  results.push(entry);
  console.log(JSON.stringify(entry));
  return entry;
}

const browser = await chromium.connectOverCDP('http://127.0.0.1:9333');
const context = browser.contexts()[0] ?? (await browser.newContext());
const page = await context.newPage();

try {
  for (const [label, filePath] of Object.entries(images)) {
    if (!fs.existsSync(filePath)) {
      results.push({ label, ok: false, error: `Missing fixture ${filePath}` });
      continue;
    }
    await runCase(page, label, filePath);
  }
} finally {
  await page.close().catch(() => {});
  // Do not close the shared CDP browser.
}

const outPath = path.join(root, 'tmp-validation-images', 'apprentice-runtime-probe.json');
fs.writeFileSync(outPath, JSON.stringify({ at: new Date().toISOString(), results }, null, 2));
console.log('Wrote', outPath);
const anyOk = results.some((r) => r.ok);
process.exit(anyOk ? 0 : 2);
