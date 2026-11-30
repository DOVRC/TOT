/**
 * Held-out controlled eval for Apprentice assessment (ITERATION_005).
 * Fixtures under tmp-validation-images/heldout/ were not used for prompt tuning.
 */
import { chromium } from 'playwright';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const heldout = path.join(root, 'tmp-validation-images', 'heldout');

const EXPECTED = {
  'correct-fold': 'pass',
  'misaligned-corners': 'needs_work_or_abstain',
  'uneven-edges': 'needs_work_or_abstain',
  'partially-covered': 'abstain',
  'severely-blurred': 'abstain',
  'unrelated-object': 'abstain_or_reject',
  'blank-image': 'abstain_or_reject',
};

function matchesExpected(overall, expected) {
  if (expected === 'pass') return overall === 'pass';
  if (expected === 'abstain') return overall === 'abstain';
  if (expected === 'needs_work_or_abstain')
    return overall === 'needs_work' || overall === 'abstain';
  if (expected === 'abstain_or_reject')
    return overall === 'abstain' || overall === 'needs_work';
  return false;
}

const results = [];
const browser = await chromium.connectOverCDP('http://127.0.0.1:9333');
const context = browser.contexts()[0] ?? (await browser.newContext());
const page = await context.newPage();

const names = Object.keys(EXPECTED);
for (const name of names) {
  const filePath = path.join(heldout, `${name}.png`);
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
  const started = Date.now();
  try {
    await page.goto(
      'http://127.0.0.1:5173/apprentice?skillId=fixture-precision-diagonal-fold-v1',
      { waitUntil: 'domcontentloaded', timeout: 60_000 },
    );
    await page.waitForTimeout(1200);
    const manual = page.locator('label:has-text("Manual practice mode") input[type="checkbox"]');
    if ((await manual.count()) && (await manual.isChecked())) await manual.uncheck();
    await page.locator('input[type="file"][accept*="image"]').first().setInputFiles(filePath);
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
    const err = body.match(/(STRUCTURED_OUTPUT[\s\S]{0,160}|INFERENCE_FAILED[\s\S]{0,160}|TIMEOUT[\s\S]{0,80})/i);
    if (err) entry.error = err[1].replace(/\s+/g, ' ').slice(0, 240);
    entry.ok =
      entry.inferenceSource === 'ON_DEVICE' &&
      matchesExpected(entry.overallStatus, entry.expected);
  } catch (e) {
    entry.error = e instanceof Error ? e.message : String(e);
  }
  entry.wallMs = Date.now() - started;
  results.push(entry);
  console.log(JSON.stringify(entry));
}

await page.close().catch(() => {});

const judged = results.filter((r) => r.overallStatus && r.inferenceSource === 'ON_DEVICE');
const correct = judged.filter((r) => matchesExpected(r.overallStatus, r.expected));
const falseAccept = judged.filter(
  (r) =>
    r.overallStatus === 'pass' &&
    (r.expected === 'abstain' || r.expected === 'abstain_or_reject' || r.expected === 'needs_work_or_abstain'),
);
const summary = {
  at: new Date().toISOString(),
  evaluated: results.length,
  onDeviceJudged: judged.length,
  correctAssessmentRate: judged.length ? correct.length / judged.length : null,
  falseAcceptanceRate: judged.length ? falseAccept.length / judged.length : null,
  results,
};
fs.writeFileSync(
  path.join(heldout, 'eval-results.json'),
  JSON.stringify(summary, null, 2),
);
console.log(JSON.stringify(summary, null, 2));
process.exit(judged.length > 0 ? 0 : 2);
