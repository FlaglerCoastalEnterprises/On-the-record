/* ===== OTR ARCHIVE SEARCH v1 (Site Crew, Dec. 5, 2026) =====
   One search over On The Record's own records only: published stories,
   big projects, the four adopted budgets, and upcoming meetings (from
   PublicDocket's open data layer; meeting results link to the official
   source, never to PublicDocket). No backend, no subscription, no
   tracking. Resident synonyms are built in ("trash" finds sanitation
   and stormwater records; "taxes" finds millage and budget records).
   Shareable: ?q=<words> on the archive view runs the search. */
(function () {
  "use strict";

  var SYNONYMS = {
    "trash": ["sanitation", "solid waste", "waste", "garbage"],
    "garbage": ["sanitation", "solid waste", "waste"],
    "recycling": ["recycling", "waste", "sanitation"],
    "taxes": ["millage", "budget", "tax"],
    "tax": ["millage", "budget", "taxes"],
    "houses": ["development", "housing", "homes"],
    "homes": ["development", "housing", "houses"],
    "housing": ["development", "homes"],
    "pier": ["pier", "flagler beach"],
    "beach": ["flagler beach"],
    "school": ["school board", "schools"],
    "schools": ["school board", "school"],
    "sheriff": ["sheriff", "public safety"],
    "police": ["sheriff", "public safety"],
    "roads": ["road", "street", "transportation"],
    "road": ["roads", "street"],
    "pothole": ["road", "street"],
    "water": ["water", "utility", "stormwater", "wastewater"],
    "sewer": ["wastewater", "utility", "sewer"],
    "electric": ["electric", "utility"],
    "mayor": ["mayor", "council"],
    "vote": ["vote", "approved", "adopted"],
    "voted": ["vote", "approved"],
    "jobs": ["jobs", "employment", "development"],
    "park": ["park", "recreation"],
    "parks": ["park", "recreation"],
    "library": ["library"],
    "fire": ["fire", "emergency"],
    "dogs": ["animal", "animal control"],
    "dog": ["animal control", "animal"],
    "cats": ["animal", "animal control"],
    "animals": ["animal control", "animal"]
  };

  var BUDGET_RECORDS = [
    { type: "Budget", title: "Flagler County budget, 2026–27 — $333,288,593 adopted (all funds)",
      meta: "Flagler County Commission · Resolution 2026-53 · Adopted Sep. 14, 2026",
      text: "Adopted total $333,288,593 · Millage 8.0698 · Amendments and spending so far, with the gaps labeled, on the Follow the Money page.",
      href: "/budget" },
    { type: "Budget", title: "Palm Coast budget, 2026–27 — $533,947,885 adopted (all funds)",
      meta: "Palm Coast City Council · Resolution 2026-125 · Adopted Sep. 23, 2026",
      text: "Adopted total $533,947,885 · General Fund $88,006,917 · Millage 4.1387, at the rolled-back rate · Amendments and spending so far on the Follow the Money page.",
      href: "/budget" },
    { type: "Budget", title: "Bunnell budget, 2026–27 — $43,209,475 adopted (all funds)",
      meta: "Bunnell City Commission · Resolution 2026-15 · Adopted Sep. 28, 2026",
      text: "Adopted total $43,209,475 · General Fund $9,471,027 · Millage 7.93 · Amendments and spending so far, with the gaps labeled, on the Follow the Money page.",
      href: "/budget" },
    { type: "Budget", title: "Flagler Beach budget, 2026–27 — $44,493,404 adopted (all funds)",
      meta: "Flagler Beach City Commission · Resolution 2026-69 · Adopted Sep. 24, 2026",
      text: "Adopted total $44,493,404 · General Fund $16,197,955 · Millage 5.4500 · Amendments and spending so far, with the gaps labeled, on the Follow the Money page.",
      href: "/budget" }
  ];

  function norm(s) { return String(s || "").toLowerCase(); }

  function expandTerms(query) {
    var q = norm(query).trim();
    var terms = {};
    function add(t) { if (t && t.length > 1) terms[t] = true; }
    add(q);
    q.split(/[^a-z0-9]+/).forEach(function (w) {
      if (!w) return;
      add(w);
      (SYNONYMS[w] || []).forEach(add);
    });
    if (q.indexOf("new houses") > -1 || q.indexOf("new homes") > -1) { add("development"); add("housing"); }
    if (q.indexOf("city hall") > -1) { add("city council"); add("palm coast"); }
    if (q.indexOf("animal control") > -1) { add("animal"); }
    return Object.keys(terms);
  }

  function scoreRecord(rec, terms) {
    var title = norm(rec.title), meta = norm(rec.meta), text = norm(rec.text), topics = norm((rec.topics || []).join(" "));
    var score = 0;
    terms.forEach(function (t) {
      if (title.indexOf(t) > -1) score += 3;
      if (meta.indexOf(t) > -1) score += 2;
      if (topics.indexOf(t) > -1) score += 2;
      if (text.indexOf(t) > -1) score += 1;
    });
    return score;
  }

  function searchRecords(index, query) {
    var terms = expandTerms(query);
    if (!terms.length) return [];
    return index
      .map(function (rec) { return { rec: rec, s: scoreRecord(rec, terms) }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s; })
      .slice(0, 12)
      .map(function (x) { return x.rec; });
  }

  function recordsFromWeek(week) {
    var out = [];
    (week.items || []).forEach(function (it) {
      var bullets = (it.bullets || []).join(" ");
      out.push({
        type: "Story",
        title: it.headline || "",
        meta: (it.board || "") + (it.storyDate ? " · " + it.storyDate : "") + " · " + (week.label || ""),
        text: [it.why || "", bullets, it.cardNext || ""].join(" "),
        topics: it.topics || [],
        sourceName: it.sourceName || "",
        sourceUrl: it.sourceUrl || "",
        checked: it.checked || ""
      });
    });
    return out;
  }

  function recordsFromProjects(projects) {
    return (projects || []).map(function (p) {
      return {
        type: "Project",
        title: p.name || "",
        meta: "Big projects · " + (p.status || "") + (p.location ? " · " + p.location : ""),
        text: [p.size || "", p.developer || ""].join(" "),
        topics: ["development"],
        sourceName: (p.sources && p.sources[0] && p.sources[0].label) || "",
        sourceUrl: (p.sources && p.sources[0] && p.sources[0].url) || "",
        checked: ""
      };
    });
  }

  function fmtDate(iso) {
    var p = String(iso || "").split("-");
    if (p.length !== 3) return iso || "";
    var months = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "Jun.", "Jul.", "Aug.", "Sep.", "Oct.", "Nov.", "Dec."];
    var days = ["Sun.", "Mon.", "Tue.", "Wed.", "Thu.", "Fri.", "Sat."];
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    return days[d.getUTCDay()] + " " + months[+p[1] - 1] + " " + (+p[2]) + ", " + p[0];
  }

  function recordsFromMeetings(data) {
    var keep = { "Confirmed": 1, "On regular schedule": 1, "Date may change": 1 };
    var todayET = new Date().toLocaleDateString("en-CA", { timeZone: "America/New_York" });
    return ((data && data.meetings) || [])
      .filter(function (m) {
        return String(m.area || "").indexOf("Flagler") === 0 && m.body_key !== "vol" && keep[m.status] && (m.date || "") >= todayET;
      })
      .map(function (m) {
        return {
          type: "Meeting",
          title: m.title || "",
          meta: (m.body || "") + " · " + fmtDate(m.date) + (m.time ? " · " + m.time : ""),
          text: m.status === "Date may change" ? "Date may change — check the official source before you go."
              : m.status === "On regular schedule" ? "Expected on its regular schedule — confirm at the official source."
              : "Confirmed — details at the official source.",
          topics: ["meetings"],
          sourceName: "Official source",
          sourceUrl: m.official_source || "",
          checked: ""
        };
      });
  }

  function recordsFromPins(data) {
    return ((data && data.pins) || []).map(function (p) {
      var counts = [];
      if (p.counts) {
        if (p.counts.meetings) counts.push(p.counts.meetings + " meetings");
        if (p.counts.documents) counts.push(p.counts.documents + " documents");
        if (p.counts.stories) counts.push(p.counts.stories + " stories");
      }
      return {
        type: "Place",
        title: p.name || "",
        meta: "On the map" + (p.short ? " · " + p.short : ""),
        text: [p.address || "", counts.join(" · ")].join(" "),
        topics: p.cats || [p.category || "place"],
        sourceName: "",
        sourceUrl: "",
        checked: "",
        href: "#/map",
        placeSlug: p.slug || ""
      };
    });
  }

  function buildIndex(fetchJson) {
    var jobs = [];
    jobs.push(fetchJson("/data/weeks/index.json").then(function (idx) {
      var weeks = Array.isArray(idx) ? idx : ((idx && idx.weeks) || []);
      return Promise.all(weeks.map(function (w) {
        var file = (w && w.file) || ((w && w.id) || w) + ".json";
        return fetchJson("/data/weeks/" + file).catch(function () { return null; });
      })).then(function (files) {
        var out = [];
        files.forEach(function (f) { if (f) out = out.concat(recordsFromWeek(f)); });
        return out;
      });
    }).catch(function () { return []; }));
    jobs.push(fetchJson("/data/projects.json").then(recordsFromProjects).catch(function () { return []; }));
    jobs.push(fetchJson("/data/pins.json").then(recordsFromPins).catch(function () { return []; }));
    jobs.push(fetchJson("https://publicdocket.coastalenterprises386.workers.dev/data/meetings.json")
      .then(recordsFromMeetings).catch(function () { return []; }));
    return Promise.all(jobs).then(function (parts) {
      var index = BUDGET_RECORDS.slice();
      parts.forEach(function (p) { index = index.concat(p); });
      return index;
    });
  }

  var api = {
    SYNONYMS: SYNONYMS,
    BUDGET_RECORDS: BUDGET_RECORDS,
    expandTerms: expandTerms,
    searchRecords: searchRecords,
    recordsFromWeek: recordsFromWeek,
    recordsFromProjects: recordsFromProjects,
    recordsFromMeetings: recordsFromMeetings,
    recordsFromPins: recordsFromPins,
    buildIndex: buildIndex
  };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; }
  if (typeof window === "undefined") return;
  window.OTRSearch = api;

  /* ---------- Browser wiring ---------- */
  function esc(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function resultHTML(rec) {
    var src = "";
    if (rec.sourceName) {
      src = (rec.sourceUrl && /^https?:\/\//.test(rec.sourceUrl))
        ? ' · Source: <a href="' + esc(rec.sourceUrl) + '" target="_blank" rel="noopener">' + esc(rec.sourceName) + "</a>"
        : " · Source: " + esc(rec.sourceName);
    }
    var checked = rec.checked ? ' · Checked ' + esc(rec.checked) : "";
    var corr = rec.type === "Story" ? ' · <a href="#corrections">Corrections</a>' : "";
    var open = rec.href
      ? '<a class="asr-open" href="' + esc(rec.href) + '"' + (rec.type === "Place" && rec.placeSlug ? ' data-place="' + esc(rec.placeSlug) + '"' : "") + ">" + (rec.type === "Budget" ? "Open the budget page →" : rec.type === "Meeting" ? "Official source →" : rec.type === "Place" ? "Open on the map →" : "Open →") + "</a>"
      : "";
    return '<article class="asr-card"><div class="asr-tag">' + esc(rec.type) + "</div>" +
      "<h3>" + esc(rec.title) + "</h3>" +
      '<p class="asr-meta">' + esc(rec.meta) + "</p>" +
      (rec.text ? '<p class="asr-text">' + esc(rec.text.slice(0, 280)) + "</p>" : "") +
      '<p class="asr-src">' + (rec.type === "Story" ? "From the record" : "") + src + checked + corr + "</p>" + open + "</article>";
  }

  function init() {
    var input = document.getElementById("archiveSearch");
    var box = document.getElementById("archiveSearchResults");
    var clear = document.getElementById("archiveSearchClear");
    if (!input || !box) return;
    var index = null, building = null, timer = null;

    function ensureIndex() {
      if (index) return Promise.resolve(index);
      if (building) return building;
      building = buildIndex(function (url) {
        return fetch(url, { cache: "no-cache" }).then(function (r) {
          if (!r.ok) throw new Error("fetch " + url);
          return r.json();
        });
      }).then(function (idx) { index = idx; return idx; });
      return building;
    }

    /* While a query is active, the browse list (topic chips, week list,
       corrections) hides so browse items can never be mistaken for results
       (Product Crew acceptance finding, Dec. 5, 2026). Clearing restores it. */
    var browseEls = [];
    ["archiveList"].forEach(function (id) { var el = document.getElementById(id); if (el) browseEls.push(el); });
    document.querySelectorAll("#view-archive .archive-chips, #view-archive .corrections-sec").forEach(function (el) { browseEls.push(el); });
    function setSearchMode(active) {
      browseEls.forEach(function (el) { el.hidden = active; });
    }

    function run() {
      var q = input.value.trim();
      clear.hidden = !q;
      if (q.length < 2) { box.hidden = true; box.innerHTML = ""; setSearchMode(false); return; }
      setSearchMode(true);
      box.hidden = false;
      box.innerHTML = '<p class="asr-note">Searching the record…</p>';
      ensureIndex().then(function (idx) {
        if (input.value.trim() !== q) return;
        var hits = searchRecords(idx, q);
        if (!hits.length) {
          box.innerHTML = '<p class="asr-note">Nothing in our records matches “' + esc(q) + '” yet. The archive grows every week — try a board name, a place, or a plainer word.</p>';
          return;
        }
        box.innerHTML = '<p class="asr-count">' + hits.length + (hits.length === 1 ? " record" : " records") + " found</p>" + hits.map(resultHTML).join("");
      }).catch(function () {
        box.innerHTML = '<p class="asr-note">Search needs a connection the first time. The archive below is browsable by topic in the meantime.</p>';
      });
    }

    /* Place results land on the pin with its record card open (map
       redevelopment, Dec. 6, 2026): the href takes the reader to the map
       view; this handler opens the tapped place's card once it is there. */
    box.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a.asr-open[data-place]") : null;
      if (!a) return;
      var slug = a.getAttribute("data-place");
      setTimeout(function () { if (window.OTRMapCards) window.OTRMapCards.openBySlug(slug); }, 400);
    });

    input.addEventListener("input", function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(run, 160);
    });
    input.addEventListener("focus", function () { ensureIndex(); });
    if (clear) clear.addEventListener("click", function () {
      input.value = ""; clear.hidden = true; box.hidden = true; box.innerHTML = ""; setSearchMode(false); input.focus();
    });

    var qParam = new URLSearchParams(window.location.search).get("q");
    if (qParam) { input.value = qParam; run(); }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
