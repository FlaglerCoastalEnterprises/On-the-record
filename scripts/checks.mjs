// On The Record — pre-publish checks (HQ Order 0046; Claude owns this file).
// Runs on every push to main (GitHub Actions) and must pass before deploy.
// Run locally: node scripts/checks.mjs [repo-root]
// Muse: don't edit this file; ask "To: CWO" if a check is wrong.
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, extname } from 'node:path';
import { execSync } from 'node:child_process';
import vm from 'node:vm';

const root = process.argv[2] || '.';
const fails = [];
const warns = [];
const fail = (m) => fails.push(m);
const warn = (m) => warns.push(m);
const read = (p) => readFileSync(join(root, p), 'utf8');

// 1. Required files (the site's must-keeps).
const REQUIRED = [
  'index.html', 'sw.js', 'manifest.webmanifest', 'apple-touch-icon.png', 'icon-192.png',
  'icon-512.png', 'icon-maskable-512.png', 'favicon-64.png', 'og-image.png', '_headers',
  'data/facilities.json', 'data/pins.json', 'data/projects.json', 'data/sources.json',
  'data/weeks/index.json', 'budget-research/README.md', 'budget-research/sources.json',
];
for (const f of REQUIRED) if (!existsSync(join(root, f))) fail(`missing required file: ${f}`);

// 2. Every inline script in every page, and every root .js file, must compile.
const pages = readdirSync(root).filter((f) => f.endsWith('.html'));
for (const page of pages) {
  const html = read(page);
  const re = /<script([^>]*)>([\s\S]*?)<\/script>/g;
  let m, i = 0;
  while ((m = re.exec(html)) !== null) {
    i++;
    if (/\bsrc\s*=/.test(m[1]) || !m[2].trim()) continue;
    if (/application\/ld\+json/.test(m[1])) {
      try { JSON.parse(m[2]); } catch (e) { fail(`${page} JSON-LD #${i} is not valid JSON: ${e.message}`); }
      continue;
    }
    try { new vm.Script(m[2], { filename: `${page}#${i}` }); }
    catch (e) { fail(`${page} inline script #${i} does not parse: ${e.message}`); }
  }
}
for (const f of readdirSync(root)) {
  if (f.endsWith('.js')) {
    try { new vm.Script(read(f), { filename: f }); } catch (e) { fail(`${f} does not parse: ${e.message}`); }
  }
}

// 3. Every JSON file parses.
function walk(dir, out = []) {
  if (!existsSync(join(root, dir))) return out;
  for (const f of readdirSync(join(root, dir))) {
    const p = join(dir, f);
    if (statSync(join(root, p)).isDirectory()) walk(p, out); else out.push(p);
  }
  return out;
}
const jsonFiles = [...walk('data'), ...walk('budget-research')].filter((f) => extname(f) === '.json' && !f.startsWith('data/leads'));
const J = {};
for (const f of jsonFiles) {
  try { J[f] = JSON.parse(read(f)); } catch (e) { fail(`${f} is not valid JSON: ${e.message}`); }
}

// 4. Data contract.
const fac = J['data/facilities.json'];
if (Array.isArray(fac)) {
  const ids = new Set();
  for (const x of fac) {
    if (ids.has(x.id)) fail(`facilities.json: duplicate id ${x.id}`);
    ids.add(x.id);
    for (const k of ['id', 'name', 'lat', 'lng']) if (x[k] === undefined || x[k] === '') fail(`facilities.json id ${x.id}: missing ${k}`);
    if (!(x.lat > 28.9 && x.lat < 29.9 && x.lng > -81.7 && x.lng < -80.9)) fail(`facilities.json id ${x.id} (${x.name}): lat/lng outside the Flagler area`);
  }
} else if (fac !== undefined) fail('facilities.json: expected a list');

const pins = J['data/pins.json'];
if (pins && Array.isArray(pins.pins) && pins.count !== undefined && pins.count !== pins.pins.length) {
  fail(`pins.json: count says ${pins.count} but holds ${pins.pins.length}`);
}

const wk = J['data/weeks/index.json'];
if (Array.isArray(wk)) {
  const cur = wk.filter((w) => w.current);
  if (cur.length !== 1) fail(`weeks/index.json: ${cur.length} weeks marked current (need exactly 1)`);
  for (const w of wk) if (w.file && !existsSync(join(root, 'data/weeks', w.file))) fail(`weeks/index.json lists ${w.file}, which doesn't exist`);
  if (cur[0]) {
    const week = J[`data/weeks/${cur[0].file}`];
    const facIds = new Set((fac || []).map((x) => x.id));
    for (const it of (week && week.items) || []) {
      if (it.facilityId !== undefined && !facIds.has(it.facilityId)) fail(`current week item "${(it.headline || '').slice(0, 50)}" points to facility ${it.facilityId}, which doesn't exist`);
      if (it.active && !it.headline) fail(`current week: active item for facility ${it.facilityId} has no headline`);
    }
  }
}

// 5. Nothing finished goes missing: compare counts with the previous commit (needs 2+ commits of history).
function prevJSON(p) {
  try { return JSON.parse(execSync(`git -C "${root}" show HEAD~1:${p}`, { stdio: ['ignore', 'pipe', 'ignore'] }).toString()); }
  catch { return null; }
}
const count = (d, key) => (Array.isArray(d) ? d.length : d && Array.isArray(d[key]) ? d[key].length : null);
for (const [p, key, label] of [['data/facilities.json', null, 'places'], ['data/pins.json', 'pins', 'pins'], ['data/sources.json', 'sources', 'sources'], ['data/weeks/index.json', null, 'weeks']]) {
  const before = count(prevJSON(p), key), now = count(J[p], key);
  if (before !== null && now !== null && now < before) fail(`${p}: ${label} went from ${before} to ${now}. Removing finished work needs a "To: CWO" note and an override.`);
}

// 6. Must-keep and must-not text on the homepage.
const home = existsSync(join(root, 'index.html')) ? read('index.html') : '';
const MUST = ['rastertiles/voyager', 'favicon-64.png', 'maxBounds', 'c68d8265fc6d4f238d67c9b7cf71df1e', 'otr-push'];
for (const s of MUST) if (!home.includes(s)) fail(`index.html lost "${s}"`);
if (!/know before they vote/i.test(home)) fail('index.html lost "Know before they vote"');
if (home.includes('googletagmanager')) fail('index.html contains googletagmanager (no Google Analytics, DQ-13)');
if (/[-−]\$60M/.test(home)) fail('index.html contains the retired "-$60M" figure');
if (/plain English\.?<\/(h1|h2|p)>/i.test(home)) fail('"plain English" is back as a visible tagline');

// 7. Privacy and wording across every served text file.
// The private number is never written in this public repo: it comes from the
// PRIVATE_PHONE_NUMBER secret in GitHub's settings. Without it, this one check is skipped.
const PRIVATE_PHONE = (process.env.PRIVATE_PHONE || '').replace(/\D/g, '');
if (!PRIVATE_PHONE) warn('PRIVATE_PHONE secret not set: private-number check skipped');
const textFiles = [...pages, ...readdirSync(root).filter((f) => /\.(js|json|txt|xml|webmanifest)$/.test(f)), ...jsonFiles];
for (const f of textFiles) {
  const t = read(f);
  for (const m of t.matchAll(/\(?\d{3}\)?[\s.\-]?\d{3}[\s.\-]?\d{4}/g)) {
    if (PRIVATE_PHONE && m[0].replace(/\D/g, '') === PRIVATE_PHONE) fail(`${f} contains the owner's personal phone number`);
  }
  if (/(sk_live_|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY)/.test(t)) fail(`${f} looks like it contains a secret key`);
}
if (wk) {
  for (const w of wk) {
    const d = J[`data/weeks/${w.file}`];
    if (!d) continue;
    for (const it of d.items || []) {
      if (/\b(secret|revealed|bombshell|shocking)\b/i.test(it.headline || '')) fail(`week ${w.id}: sensational word in headline "${it.headline}"`);
    }
  }
}

// 8. Weight budget (Engineering Standard): homepage ≤ 156 KB gzipped.
try {
  const gz = Number(execSync(`gzip -c "${join(root, 'index.html')}" | wc -c`).toString().trim());
  if (gz > 156 * 1024) fail(`homepage is ${(gz / 1024).toFixed(1)} KB gzipped (budget 156 KB)`);
  else if (gz > 150 * 1024) warn(`homepage is ${(gz / 1024).toFixed(1)} KB gzipped, close to the 156 KB budget`);
} catch { warn('could not measure homepage weight'); }

for (const w of warns) console.log(`WARN ${w}`);
if (fails.length) {
  for (const f of fails) console.error(`FAIL ${f}`);
  console.error(`\n${fails.length} check(s) failed. Do not deploy this commit.`);
  process.exit(1);
}
console.log(`All checks passed: ${pages.length} pages, ${jsonFiles.length} JSON files, ${(fac || []).length} places.`);
