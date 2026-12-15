#!/usr/bin/env node
/* extract-data.js — generate the published site's JSON data files from the
   final staged index.html (post rebrand swap). Usage:
     node extract-data.js <index.html> <stagingDir>
   Writes <stagingDir>/data/facilities.json, data/weeks/index.json,
   data/weeks/<currentId>.json, one file per ARCHIVE week, and
   data/projects.json (the Big Projects tracker, from the embedded
   PROJECTS array — added Nov 25, 2026).
   The shapes match the loader contract in the build (applyExternalData):
   facilities carry slug/meets/shareLine for harvesting; week items carry
   {facilityId, active, badge, headline, bullets, next, timeline}. */
const fs = require("fs");
const path = require("path");

const htmlPath = process.argv[2];
const staging = process.argv[3];
if (!htmlPath || !staging) { console.error("usage: extract-data.js <index.html> <stagingDir>"); process.exit(1); }
const html = fs.readFileSync(htmlPath, "utf8");

function literalAfter(declRegex) {
  const m = declRegex.exec(html);
  if (!m) return null;
  let i = m.index + m[0].length;
  while (i < html.length && /\s/.test(html[i])) i++;
  const open = html[i];
  if (open !== "[" && open !== "{") throw new Error("literal does not start with [ or {: " + declRegex);
  let depth = 0, inStr = null, esc = false;
  const start = i;
  for (; i < html.length; i++) {
    const c = html[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === inStr) inStr = null;
      continue;
    }
    if (c === '"' || c === "'" || c === "`") { inStr = c; continue; }
    if (c === "[" || c === "{") depth++;
    else if (c === "]" || c === "}") { depth--; if (depth === 0) return html.slice(start, i + 1); }
  }
  throw new Error("unterminated literal: " + declRegex);
}

function evalLiteral(declRegex, prelude) {
  const lit = literalAfter(declRegex);
  if (lit === null) return null;
  return eval((prelude || "") + "(" + lit + ")");
}

// PORTAL_* constants (objects like {label, url}, referenced by ARCHIVE items)
let portalPrelude = "";
for (const m of html.matchAll(/var\s+(PORTAL_\w+)\s*=/g)) {
  const lit = literalAfter(new RegExp("var\\s+" + m[1] + "\\s*="));
  if (lit) portalPrelude += `var ${m[1]}=${lit};`;
}

const FACILITIES = evalLiteral(/var\s+FACILITIES\s*=/);
const MEETS = evalLiteral(/var\s+MEETS\s*=/);
const SLUGS = evalLiteral(/var\s+SLUGS\s*=/);
const SHARE_LINES = evalLiteral(/var\s+SHARE_LINES\s*=/);
const WEEK_META = evalLiteral(/var\s+WEEK_META\s*=/);
const STORY_META = evalLiteral(/var\s+STORY_META\s*=/) || {};
const ARCHIVE = evalLiteral(/var\s+ARCHIVE\s*=/, portalPrelude);
const COUNTY_SETTINGS = evalLiteral(/var\s+COUNTY_SETTINGS\s*=/);
const SCHOOL_SITES = evalLiteral(/var\s+SCHOOL_SITES\s*=/);
const PROJECTS = evalLiteral(/var\s+PROJECTS\s*=/);

if (!Array.isArray(FACILITIES) || !FACILITIES.length) throw new Error("FACILITIES not found");
if (!WEEK_META || !WEEK_META.id) throw new Error("WEEK_META not found");

const ITEM_KEYS = ["active", "badge", "headline", "bullets", "next", "timeline", "board", "storyDate", "why", "cardNext", "checked", "sourceName", "sourceUrl"];

// facilities.json: base facility + harvested slug/meets/shareLine, minus week-item keys
const facilitiesOut = FACILITIES.map((f) => {
  const o = {};
  for (const k of Object.keys(f)) if (!ITEM_KEYS.includes(k)) o[k] = f[k];
  // Grades + school sites: the Space build stores the FLDOE grade in the
  // badge ("GRADE A · 2026") and school sites in the SCHOOL_SITES map;
  // harvest both so facilities.json keeps them as data, not prose.
  if (SCHOOL_SITES && SCHOOL_SITES[f.id] && !o.schoolUrl) o.schoolUrl = SCHOOL_SITES[f.id];
  if (!o.grade && typeof f.badge === "string") {
    const gm = /^GRADE ([A-Z]) ·/.exec(f.badge);
    if (gm) o.grade = gm[1];
  }
  if (SLUGS && SLUGS[f.id]) o.slug = SLUGS[f.id];
  if (MEETS && MEETS[f.id]) o.meets = MEETS[f.id];
  if (SHARE_LINES && SHARE_LINES[f.id]) o.shareLine = SHARE_LINES[f.id];
  return o;
});

// current week items: exactly the item keys each embedded facility carries
const items = [];
for (const f of FACILITIES) {
  const it = { facilityId: f.id };
  let has = false;
  for (const k of ITEM_KEYS) if (f[k] !== undefined) { it[k] = f[k]; has = true; }
  const sm = STORY_META[f.id] || STORY_META[String(f.id)];
  if (sm) { for (const k of ["board", "storyDate", "why", "cardNext", "checked", "sourceName", "sourceUrl"]) if (sm[k] !== undefined && it[k] === undefined) { it[k] = sm[k]; has = true; } }
  if (has) items.push(it);
}
const currentWeek = {
  id: WEEK_META.id,
  label: WEEK_META.label,
  range: WEEK_META.range,
  lede: WEEK_META.lede,
  topStories: WEEK_META.topStories || [],
  items,
};

// week id -> Monday date id: use the id embedded in labels when possible.
// Current week id comes from WEEK_META.id (e.g. "2026-11-23").
// Archive weeks: derive from the range's first date + year in the label.
function archiveId(w) {
  const year = (w.label.match(/(\d{4})/) || [])[1] || "2026";
  const m = (w.range.match(/^([A-Z][a-z]{2}) (\d{1,2})/) || []);
  if (!m) return null;
  const months = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };
  return `${year}-${months[m[1]]}-${m[2].padStart(2, "0")}`;
}

// T7 data split (Dec 2026): week items live in data/weeks/*.json, FACILITIES
// no longer carries item keys and ARCHIVE is lazy ([]). Source current-week
// items from the existing week file when embedded extraction yields none,
// and preserve existing archive index entries/files. Guard: never write a
// zero-item current week (would wipe the archive).
const weeksDir = path.join(staging, "data", "weeks");
if (!items.length) {
  const existingPath = path.join(weeksDir, WEEK_META.id + ".json");
  if (fs.existsSync(existingPath)) {
    const existing = JSON.parse(fs.readFileSync(existingPath, "utf8"));
    if (Array.isArray(existing.items) && existing.items.length) {
      currentWeek.items = existing.items;
      if (!currentWeek.topStories.length && existing.topStories) currentWeek.topStories = existing.topStories;
      if (!currentWeek.lede && existing.lede) currentWeek.lede = existing.lede;
    }
  }
}
if (!currentWeek.items.length) { console.error("REFUSING: 0 current-week items extracted and none on disk — would wipe archive"); process.exit(2); }
let existingIndex = [];
try { existingIndex = JSON.parse(fs.readFileSync(path.join(weeksDir, "index.json"), "utf8")); } catch (e) {}
fs.mkdirSync(weeksDir, { recursive: true });
fs.writeFileSync(path.join(staging, "data", "facilities.json"), JSON.stringify(facilitiesOut, null, 1));
fs.writeFileSync(path.join(weeksDir, WEEK_META.id + ".json"), JSON.stringify(currentWeek, null, 1));

const index = [{ id: WEEK_META.id, label: WEEK_META.label, range: WEEK_META.range, file: WEEK_META.id + ".json", current: true }];
let archiveItemCount = 0;
for (const w of ARCHIVE || []) {
  const id = archiveId(w);
  if (!id) throw new Error("cannot derive archive week id from label/range: " + w.label);
  const data = { id, label: w.label, range: w.range, items: w.items || [] };
  archiveItemCount += data.items.length;
  fs.writeFileSync(path.join(weeksDir, id + ".json"), JSON.stringify(data, null, 1));
  index.push({ id, label: w.label, range: w.range, file: id + ".json", current: false });
}
for (const e of existingIndex) if (!index.some((x) => x.id === e.id) && fs.existsSync(path.join(weeksDir, e.file))) index.push({ ...e, current: false });
fs.writeFileSync(path.join(weeksDir, "index.json"), JSON.stringify(index, null, 1));

// county settings: embedded COUNTY_SETTINGS -> data/places/flagler.json
if (COUNTY_SETTINGS && COUNTY_SETTINGS.county && !fs.existsSync(path.join(staging, "data", "places", "flagler.json"))) {
  const placesDir = path.join(staging, "data", "places");
  fs.mkdirSync(placesDir, { recursive: true });
  fs.writeFileSync(path.join(placesDir, "flagler.json"), JSON.stringify(COUNTY_SETTINGS, null, 1));
}

// Big Projects tracker: embedded PROJECTS -> data/projects.json (verbatim;
// the loader validates slug/name/status again before applying it).
let projectsCount = 0;
if (PROJECTS !== null) {
  if (!Array.isArray(PROJECTS)) throw new Error("PROJECTS is not an array");
  for (const p of PROJECTS) {
    if (!p || typeof p.slug !== "string" || typeof p.name !== "string" || typeof p.status !== "string") {
      throw new Error("PROJECTS entry missing slug/name/status: " + JSON.stringify(p).slice(0, 120));
    }
  }
  fs.writeFileSync(path.join(staging, "data", "projects.json"), JSON.stringify(PROJECTS, null, 1));
  projectsCount = PROJECTS.length;
}

console.log(`facilities: ${facilitiesOut.length}; current week ${WEEK_META.id}: ${currentWeek.items.length} items, topStories=${JSON.stringify(currentWeek.topStories)}; archive weeks: ${(ARCHIVE || []).length} (${archiveItemCount} items); places: ${COUNTY_SETTINGS && COUNTY_SETTINGS.county ? COUNTY_SETTINGS.county : "none"}; projects: ${projectsCount}`);
