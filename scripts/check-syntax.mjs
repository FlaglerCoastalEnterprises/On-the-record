// Pre-deploy syntax gate (HQ Order 0040, Engineering Standard MUST 4):
// compile every inline <script> in index.html (skipping JSON-LD) and every
// root-level .js file. A data edit with an unescaped quote once broke the
// whole page's script and killed the map; this catches that before deploy.
// Usage: node scripts/check-syntax.mjs [repo-root]
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';

const root = process.argv[2] || '.';
let failures = 0;

function check(name, code) {
  try {
    new vm.Script(code, { filename: name });
  } catch (e) {
    failures++;
    console.error(`FAIL ${name}: ${e.message}`);
  }
}

const html = readFileSync(join(root, 'index.html'), 'utf8');
const re = /<script([^>]*)>([\s\S]*?)<\/script>/g;
let m, i = 0;
while ((m = re.exec(html)) !== null) {
  i++;
  const attrs = m[1];
  if (/type\s*=\s*"application\/ld\+json"/.test(attrs)) continue;
  if (/\bsrc\s*=/.test(attrs)) continue;
  if (!m[2].trim()) continue;
  check(`index.html inline script #${i}`, m[2]);
}

for (const f of readdirSync(root)) {
  if (f.endsWith('.js')) check(f, readFileSync(join(root, f), 'utf8'));
}

if (failures) {
  console.error(`${failures} syntax failure(s) — do not deploy.`);
  process.exit(1);
}
console.log('syntax gate: all inline and root scripts parse.');
