import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const required = [
  'frontend/package.json',
  'frontend/package-lock.json',
  'backend/package.json',
  'backend/package-lock.json',
  'contracts/openapi.yaml',
];

let ok = true;
for (const rel of required) {
  const path = resolve(root, rel);
  if (!existsSync(path)) {
    console.error(`Missing required independent artifact: ${rel}`);
    ok = false;
  }
}

if (existsSync(resolve(root, 'package.json'))) {
  console.error('Unexpected root package.json — avoid coupling installs via a workspace root.');
  ok = false;
}

if (!ok) {
  process.exit(1);
}

console.log('Independent frontend/backend artifacts present.');
