// Map data generator — Phase 1 of the map redevelopment (brief 2026-12-06).
// Builds data/pins.json (minimal pin payload) and data/cards/<slug>.json
// (per-facility card data, fetched on tap only) from the feeds the daily run
// already maintains: OTR facilities/projects/weeks + PublicDocket open data.
// No hand-maintained dataset: re-run after each publish (daily-run fold-in is
// coordinated through the Operations Manager desk).
import { readFileSync, writeFileSync, mkdirSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'));

const facilities = read('data/facilities.json');
const projects = read('data/projects.json');
const weekIndex = read('data/weeks/index.json');

// Stories: every week file's items, linked by facilityId.
//
// Card schema (stories[] on data/cards/<slug>.json) — the projection IS
// the schema; a card renders exactly what is projected here, nothing more.
// Enrichment fields (why, sourceName, sourceUrl, storyDate, checked,
// cardNext) per the data-layer ruling (Product, Dec. 7, 2026): consumers
// read the week JSONs, and the generator is the only hop.
// B-1 join (Product Addendum 3, Dec. 8, 2026 — supersedes Addendum 2):
// the projection carries the story's permanent `id` — and ONLY the id as
// the B-1 join. type, publication_date, dates, figures, status_history,
// change_log stay OFF the payload; the footer data comes from the registry
// (record-card.js's OTRRecords.byId, built from the week JSONs) at render
// time. Why id-only: five stories can share one week for the same facility
// (GSB, week Nov. 30), so a (week, facility) lookup would attach one record
// to five different stories (the registry keeps last-wins per key);
// byId(id) is exact per story. The card stays a one-way projection from
// the same canonical store through this generator — not a second store.
// Grandfather rule: a story without an id renders no record block.
// `draft` is never projected and never renders.
// cardNext (not `next`): `next` on Dec. 7 items is the long meeting-detail
// narrative; cardNext is the card line. The `next` field was projected by
// mistake and is dropped here.
const storiesByFacility = new Map();
for (const w of weekIndex) {
  const wk = read('data/weeks/' + w.file.split('/').pop());
  for (const it of wk.items || []) {
    if (it.facilityId == null) continue;
    const list = storiesByFacility.get(it.facilityId) || [];
    list.push({
      headline: it.headline || '', badge: it.badge || '', storyDate: it.storyDate || '',
      bullets: it.bullets || [], why: it.why || '', cardNext: it.cardNext || '',
      sourceName: it.sourceName || '', sourceUrl: it.sourceUrl || '', week: w.id,
      id: it.id || '',
    });
    storiesByFacility.set(it.facilityId, list);
  }
}

// PublicDocket feeds (live record at generation time).
const pdBase = 'https://publicdocket.coastalenterprises386.workers.dev/data/';
const pdMeetings = (await (await fetch(pdBase + 'meetings.json')).json()).meetings || [];
const pdDocs = (await (await fetch(pdBase + 'documents.json')).json()).documents || [];
const flaglerMeetings = pdMeetings.filter((m) => m.area === 'Flagler County' && m.status !== 'Canceled' && m.status !== 'No longer listed');
const flaglerDocs = pdDocs.filter((d) => d.area === 'Flagler County');

// Facility -> PublicDocket body_key for the meeting hosts. Facilities not
// listed host no single body and get no PD join (honest absence, APR-01).
const BODY_BY_SLUG = {
  'government-services-building': 'county',
  'palm-coast-city-hall': 'pc',
  'bunnell-city-hall': 'bun',
  'bunnell-commission-chambers': 'bun',
};
const bySlug = new Map(facilities.map((f) => [f.slug, f]));
for (const f of facilities) {
  if (/school/i.test(f.name + ' ' + f.type) && /board|district|headquarters|administration/i.test(f.name + ' ' + f.type)) BODY_BY_SLUG[f.slug] = 'sb';
  if (/flagler beach/i.test(f.name) && /city hall|commission/i.test(f.name + ' ' + f.type)) BODY_BY_SLUG[f.slug] = 'fb';
}

const catOf = (f) => (f.cats && f.cats[0]) || 'place';
const pins = [];
mkdirSync(join(root, 'data/cards'), { recursive: true });
// projects.json carries duplicate slugs (evolve-palm-coast-phase-2,
// dc-blox-cable-landing-station): card filenames disambiguate by pin id and
// each pin names its exact card file.
const usedCardNames = new Set();
const cardNameFor = (slug, id) => {
  let name = slug + '.json';
  if (usedCardNames.has(name)) name = slug + '--' + id + '.json';
  usedCardNames.add(name);
  return name;
};

for (const f of facilities) {
  const stories = (storiesByFacility.get(f.id) || []).sort((a, b) => (b.storyDate || '').localeCompare(a.storyDate || ''));
  const bodyKey = BODY_BY_SLUG[f.slug];
  const meetings = bodyKey ? flaglerMeetings.filter((m) => m.body_key === bodyKey) : [];
  const documents = bodyKey ? flaglerDocs.filter((d) => d.body_key === bodyKey) : [];
  const cardFile = cardNameFor(f.slug, f.id);
  pins.push({ id: f.id, slug: f.slug, card: cardFile, name: f.name, short: f.short || '', address: f.address || '', lat: f.lat, lng: f.lng, kind: 'facility', category: catOf(f), cats: f.cats || [], news: stories.length > 0, counts: { meetings: meetings.length, documents: documents.length, stories: stories.length } });
  writeFileSync(join(root, 'data/cards', cardFile), JSON.stringify({
    id: f.id, slug: f.slug, kind: 'facility', name: f.name, short: f.short, type: f.type,
    address: f.address, mapsQ: f.mapsQ, moneyLabel: f.moneyLabel || '', moneyAmount: f.moneyAmount || '',
    meetsHtml: f.meets || '', shareLine: f.shareLine || '',
    meetings: meetings.map((m) => ({ date: m.date, time: m.time, title: m.title, status: m.status, officialSource: m.official_source })),
    documents: documents.map((d) => ({ date: d.date, title: d.title, url: d.url, summary: d.summary })),
    stories,
  }, null, 1));
}
for (const p of projects) {
  const cardFile = cardNameFor(p.slug, 'p');
  pins.push({ id: 'p' + p.slug, slug: p.slug, card: cardFile, name: p.name, short: p.location || '', address: p.location || '', lat: p.lat, lng: p.lng, kind: 'project', category: 'development', cats: ['development'], news: false, facilityId: p.facilityId ?? null, counts: { meetings: 0, documents: 0, stories: 0 } });
  writeFileSync(join(root, 'data/cards', cardFile), JSON.stringify({
    id: 'p' + p.slug, slug: p.slug, kind: 'project', name: p.name, location: p.location,
    developer: p.developer, size: p.size, status: p.status, sources: p.sources || [],
    meetings: [], documents: [], stories: [],
  }, null, 1));
}

writeFileSync(join(root, 'data/pins.json'), JSON.stringify({ generated: new Date().toISOString(), count: pins.length, pins }, null, 1));
console.log('pins:', pins.length, '| body joins:', Object.keys(BODY_BY_SLUG).join(', '));
