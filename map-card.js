/* On The Record — map place cards (map redevelopment, Dec. 6, 2026).
   Pins come from /data/pins.json (generated from the daily run's feeds);
   a place's card is fetched on tap only from /data/cards/<card>.json and
   rendered as a bottom sheet: meetings, documents, stories, sources —
   every link from the feeds, every date validated before it renders. */
(function () {
  "use strict";
  var pinsPromise = null;
  var pinsBySlug = {};
  var currentSlug = null;
  var savedView = null; /* framing + list scroll from before the card opened */

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* MED-03: never hand a feed string to new Date(). Parse ISO by hand,
     validate the parts, and fall back to the raw string with a logged
     warning rather than ever rendering "Invalid Date". */
  var MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  function fmtDate(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
    if (!m) { if (window.console) console.warn("map-card: unparseable date", iso); return String(iso || ""); }
    var y = +m[1], mo = +m[2], d = +m[3];
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
      if (window.console) console.warn("map-card: invalid date", iso);
      return String(iso || "");
    }
    return DAYS[dt.getUTCDay()] + " " + MONTHS[mo - 1] + " " + d + ", " + y;
  }

  /* B-1 record block (Product Addendum 3, Dec. 8, 2026 — supersedes
     Addendum 2): the projection carries the story's permanent id and
     ONLY the id as the B-1 join. The footer data comes from the registry
     (record-card.js's OTRRecords.byId, built from the week JSONs) at
     render time — byId(id) is exact per story, where a (week, facility)
     lookup would attach one record to several stories sharing a week.
     A story without an id is grandfathered: no block, no inference.
     `draft` is never projected and never renders; its presence must not
     suppress a story. The Copy button uses data-map-record-copy (not
     data-record-copy) so it does not collide with record-card.js's own
     delegated handler. */
  function cap(s) { return String(s || "").charAt(0).toUpperCase() + String(s || "").slice(1); }
  function latestStatus(s) {
    var h = s.status_history || [];
    if (!h.length) return null;
    var last = h[h.length - 1];
    return { status: last.status, date: last.date };
  }
  function instrumentText(ins) {
    if (!ins) return "";
    var t = (ins.type || "") + (ins.number ? " " + ins.number : "");
    if (ins.action_date) t += ", " + fmtDate(ins.action_date);
    return t;
  }
  function citationText(s) {
    var lines = [];
    lines.push("\u201C" + (s.headline || "") + "\u201D");
    lines.push("On The Record");
    lines.push("Record " + s.id + ".");
    var pub = "Published " + fmtDate(s.publication_date) + ".";
    var st = latestStatus(s);
    if (st) pub += " Status: " + cap(st.status) + " " + fmtDate(st.date) + ".";
    lines.push(pub);
    var ins = instrumentText(s.instrument);
    if (ins) lines.push("Instrument: " + ins + ".");
    if (s.sourceName || s.sourceUrl) lines.push("Source: " + (s.sourceName || "") + (s.sourceUrl ? " \u2014 " + s.sourceUrl : ""));
    return lines.join("\n");
  }
  var citeById = {};
  /* The block renders in two beats: the id-only line is written with the
     story (the id is projected and always true); the rest fills in once
     the registry is ready. If the registry never arrives (record-card.js
     absent or its fetch failed), the story still shows its id and nothing
     is invented. */
  function recordBlock(s) {
    if (!s.id) return "";
    return '<div class="mc-record" data-record-id="' + esc(s.id) + '"><p class="mc-recordline">Record <b>' + esc(s.id) + "</b></p></div>";
  }
  function recordBlockInner(rec) {
    var st = latestStatus(rec);
    var html = '<p class="mc-recordline">Record <b>' + esc(rec.id) + '</b>'
      + (rec.type ? " \u00B7 " + esc(rec.type) : "")
      + (rec.publication_date ? " \u00B7 Published " + esc(fmtDate(rec.publication_date)) : "")
      + (st ? " \u00B7 " + esc(cap(st.status)) + " " + esc(fmtDate(st.date)) : "") + "</p>";
    var ins = instrumentText(rec.instrument);
    if (ins) html += '<p class="mc-instrument">Instrument: ' + esc(ins) + "</p>";
    var figs = (rec.figures || []).map(function (f) {
      var t = (f && f.text) || "";
      if (f && f.computed) t += " (computed)";
      return t;
    }).filter(function (t) { return t; });
    if (figs.length) html += '<p class="mc-figures">Figures: ' + esc(figs.join("; ")) + "</p>";
    var cite = citationText(rec);
    citeById[rec.id] = cite;
    html += '<p class="mc-cite">' + esc(cite.split("\n").join(" ")) + "</p>";
    html += ' <button type="button" class="record-copy" data-map-record-copy="' + esc(rec.id) + '">Copy citation</button>';
    html += ' <a href="#corrections" class="record-corr">Corrections to this record</a>';
    return html;
  }
  function fillRecordFooters() {
    var R = window.OTRRecords;
    if (!R || !R.ready || typeof R.byId !== "function") return;
    R.ready.then(function () {
      if (!body) return;
      body.querySelectorAll("[data-record-id]").forEach(function (slot) {
        var rec = null;
        try { rec = R.byId(slot.getAttribute("data-record-id")); } catch (e) { rec = null; }
        if (!rec) return; /* unknown id: the id-only line stands, nothing invented */
        slot.innerHTML = recordBlockInner(rec);
      });
    });
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest ? e.target.closest("[data-map-record-copy]") : null;
    if (!b) return;
    var text = citeById[b.getAttribute("data-map-record-copy")] || "";
    if (!text) return;
    var done = function () { b.textContent = "Copied"; setTimeout(function () { b.textContent = "Copy citation"; }, 2000); };
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, function () {}); }
    else {
      var ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      try { document.execCommand("copy"); done(); } catch (err) {}
      document.body.removeChild(ta);
    }
  });

  function fallbackPins() {
    var out = [];
    try {
      (window.FACILITIES || []).forEach(function (f) {
        out.push({ id: f.id, slug: f.slug, card: f.slug + ".json", name: f.name, short: f.short || "", address: f.address || "", lat: f.lat, lng: f.lng, kind: "facility", category: (f.cats || ["place"])[0], cats: f.cats || [], news: !!f.active, counts: { meetings: 0, documents: 0, stories: 0 } });
      });
      (window.PROJECTS || []).forEach(function (p) {
        out.push({ id: "p" + p.slug, slug: p.slug, card: p.slug + ".json", name: p.name, short: p.location || "", address: p.location || "", lat: p.lat, lng: p.lng, kind: "project", category: "development", cats: ["development"], news: false, facilityId: p.facilityId != null ? p.facilityId : null, counts: { meetings: 0, documents: 0, stories: 0 } });
      });
    } catch (e) { /* no globals: pins stay empty, map still paints */ }
    return out;
  }

  function pinsReady() {
    if (!pinsPromise) {
      pinsPromise = fetch("/data/pins.json", { credentials: "same-origin" })
        .then(function (r) { if (!r.ok) throw new Error("pins " + r.status); return r.json(); })
        .then(function (data) { return (data && data.pins) || []; })
        .catch(function () { return fallbackPins(); })
        .then(function (pins) {
          pinsBySlug = {};
          pins.forEach(function (p) { pinsBySlug[p.slug] = p; });
          return pins;
        });
    }
    return pinsPromise;
  }

  /* ---------- sheet ---------- */
  var sheet, body, titleEl, metaEl, toggleBtn;
  function ensureSheet() {
    if (sheet) return sheet;
    sheet = document.getElementById("mapCard");
    body = document.getElementById("mapCardBody");
    titleEl = document.getElementById("mapCardTitle");
    metaEl = document.getElementById("mapCardMeta");
    toggleBtn = document.getElementById("mapCardAlertToggle");
    var closeBtn = document.getElementById("mapCardClose");
    if (closeBtn) closeBtn.addEventListener("click", closeCard);
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && sheet && !sheet.hidden) closeCard();
    });
    /* The sheet is viewport-fixed; leaving the map view closes it. */
    window.addEventListener("hashchange", function () { if (String(location.hash).indexOf("#/map") !== 0) closeCard(); });
    return sheet;
  }

  function closeCard() {
    if (!sheet || sheet.hidden) return;
    sheet.hidden = true;
    currentSlug = null;
    /* Back to the map exactly as left: restore center/zoom and the
       facility list's scroll position; no recenter jump. */
    if (savedView) {
      var sv = savedView; savedView = null;
      try {
        var m = window.__otrMap;
        if (m && sv.center && isFinite(sv.zoom)) m.flyTo(sv.center, sv.zoom, { duration: 0.6 });
      } catch (e) {}
      var ss = document.getElementById("sheetScroll");
      if (ss && isFinite(sv.sheetScroll)) ss.scrollTop = sv.sheetScroll;
      var lc = document.getElementById("mapListCol");
      if (lc && isFinite(sv.listScroll) && window.innerWidth < 1024) lc.scrollTop = sv.listScroll;
    }
    window.__preCardView = null;
    var mapEl = document.getElementById("map");
    if (mapEl) { try { mapEl.focus({ preventScroll: true }); } catch (e) {} }
  }

  /* The four governments' map cards carry the Money at a Glance chart
     (Order 0006). Bunnell's government sits at its Commission Chambers —
     the "Old Bunnell City Hall" card is the historic building. */
  var GOV_CHARTS = {
    "government-services-building": "county",
    "palm-coast-city-hall": "palm-coast",
    "bunnell-commission-chambers": "bunnell",
    "flagler-beach-city-hall": "flagler-beach"
  };
  var chartLibPromise = null;
  function ensureChartLib() {
    if (window.OTRMoneyCharts) return Promise.resolve();
    if (!chartLibPromise) {
      chartLibPromise = new Promise(function (resolve, reject) {
        var s = document.createElement("script");
        s.src = "/money-chart.js";
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });
    }
    return chartLibPromise;
  }
  function fillChartSlot(slug) {
    var slot = body.querySelector(".mc-chart-slot");
    if (!slot) return;
    ensureChartLib().then(function () {
      if (currentSlug !== slug) return;
      slot.innerHTML = window.OTRMoneyCharts.render(slot.getAttribute("data-gov-chart"), "/budget");
    }).catch(function () {
      if (currentSlug !== slug) return;
      slot.innerHTML = '<p class="mc-status-line">The money chart could not load — see the full breakdown on <a href="/budget">the budget page</a>.</p>';
    });
  }

  function section(label, inner, open) {
    var id = "mc-sec-" + label.replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    return '<div class="mc-sec"><h3 class="mc-sec-h"><button type="button" class="mc-sec-btn" aria-expanded="' + (open ? "true" : "false") + '" aria-controls="' + id + '">' + esc(label) + ' <span class="mc-sec-arrow" aria-hidden="true">' + (open ? "▾" : "▸") + "</span></button></h3>" +
      '<div class="mc-sec-body" id="' + id + '"' + (open ? "" : " hidden") + ">" + inner + "</div></div>";
  }

  function wireSections() {
    body.querySelectorAll(".mc-sec-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        var target = document.getElementById(btn.getAttribute("aria-controls"));
        var open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", String(!open));
        if (target) target.hidden = open;
        var arrow = btn.querySelector(".mc-sec-arrow");
        if (arrow) arrow.textContent = open ? "▸" : "▾";
      });
    });
  }

  function renderCard(pin, card) {
    titleEl.textContent = card.name || pin.name;
    metaEl.textContent = [card.type || card.short || pin.short, card.address || pin.address].filter(Boolean).join(" \u00b7 ");
    if (toggleBtn) {
      if (pin.kind === "facility") {
        toggleBtn.setAttribute("data-alert-toggle", pin.slug);
        toggleBtn.hidden = true; /* the push client reveals it when alerts are available, as on every other toggle */
      } else {
        toggleBtn.removeAttribute("data-alert-toggle");
        toggleBtn.hidden = true;
      }
    }
    /* Detail sheet/panel as pictured (Dec. 11): Decided / Money / Next /
       Documents / History — same card data, one thumb on mobile,
       side panel on desktop (CSS in index.html). */
    var html = '<p class="mc-legend-line"><strong>Gold pin</strong> = decision this week \u00b7 <strong>gray pin</strong> = quiet</p>';
    var stories = card.stories || [];
    function storyHTML(st) {
      var bullets = (st.bullets || []).map(function (b) { return "<li>" + b + "</li>"; }).join("");
      return '<article class="mc-story"><h4>' + esc(st.headline) + '</h4>'
        + (st.storyDate ? '<p class="mc-date">' + esc(st.storyDate) + "</p>" : "")
        + (bullets ? '<ul class="mc-list">' + bullets + "</ul>" : "")
        + (st.sourceName ? '<p class="mc-src">Source: ' + (st.sourceUrl ? '<a href="' + esc(st.sourceUrl) + '" target="_blank" rel="noopener">' + esc(st.sourceName) + "</a>" : esc(st.sourceName)) + "</p>" : "")
        + (st.cardNext ? '<p class="mc-next">Next: ' + esc(st.cardNext) + "</p>" : "")
        + recordBlock(st) + "</article>";
    }
    /* Decided: latest story on the record (project status when no story) */
    var decided = "";
    var decidedIdx = 0;
    for (var si = 0; si < stories.length; si++) { if (/NEWS THIS WEEK/i.test(stories[si].badge || "")) { decidedIdx = si; break; } }
    if (stories.length) decided = storyHTML(stories[decidedIdx]);
    else if (card.kind === "project") {
      var facts = [];
      if (card.status) facts.push("<p><strong>Status:</strong> " + esc(card.status) + "</p>");
      if (card.location) facts.push("<p><strong>Location:</strong> " + esc(card.location) + "</p>");
      if (card.developer) facts.push("<p><strong>Developer:</strong> " + esc(card.developer) + "</p>");
      if (card.size) facts.push("<p><strong>Size:</strong> " + esc(card.size) + "</p>");
      decided = facts.join("") || "<p>No details on file yet.</p>";
    } else decided = "<p>Quiet this week \u2014 no new decision on the record for this place.</p>";
    html += section("Decided", decided, true);
    /* Money: labeled amount + government chart where one exists */
    var money = "";
    if (card.moneyAmount) money += '<div class="mc-money"><span class="mc-money-label">' + esc(card.moneyLabel || "Amount") + '</span><span class="mc-money-amt">' + esc(card.moneyAmount) + "</span></div>";
    if (card.kind !== "project" && GOV_CHARTS[pin.slug]) money += '<p class="mc-chart-kicker">Money at a glance \u2014 FY2026-27 adopted General Fund</p><div class="mc-chart-slot" data-gov-chart="' + GOV_CHARTS[pin.slug] + '"><p class="mc-status-line" role="status">Loading the money chart\u2026</p></div>';
    if (money) html += section("Money", money, true);
    /* Next: next meeting first, then the meeting list */
    var meetingsList = card.meetings || [];
    var todayIso = new Date().toISOString().slice(0, 10);
    var next = null;
    for (var i = 0; i < meetingsList.length; i++) { if (meetingsList[i].date && meetingsList[i].date >= todayIso) { next = meetingsList[i]; break; } }
    if (!next && meetingsList.length) next = meetingsList[0];
    var nextHtml = "";
    if (next) nextHtml += '<p class="mc-next-meeting"><strong>Next meeting:</strong> ' + esc(fmtDate(next.date)) + (next.time ? " \u00b7 " + esc(next.time) : "") + (next.title ? " \u2014 " + esc(next.title) : "") + "</p>";
    var meets = meetingsList.map(function (mt) {
      return '<li><span class="mc-date">' + esc(fmtDate(mt.date)) + (mt.time ? " \u00b7 " + esc(mt.time) : "") + '</span> <a href="' + esc(mt.officialSource) + '" target="_blank" rel="noopener">' + esc(mt.title || "Meeting") + "</a>" + (mt.status && mt.status !== "Confirmed" ? ' <span class="mc-status">' + esc(mt.status) + "</span>" : "") + "</li>";
    }).join("");
    nextHtml += meets ? '<ul class="mc-list">' + meets + "</ul>" : "<p>No upcoming meetings on the calendar for this body.</p>";
    if (card.meetsHtml) nextHtml += '<div class="mc-meets">' + card.meetsHtml + "</div>";
    html += section("Next", nextHtml, true);
    /* Documents: official documents (project sources fold in here) */
    var docs = (card.documents || []).map(function (d) {
      return '<li><span class="mc-date">' + esc(fmtDate(d.date)) + '</span> <a href="' + esc(d.url) + '" target="_blank" rel="noopener">' + esc(d.title) + "</a></li>";
    }).join("");
    var srcs = (card.sources || []).map(function (src) {
      return '<li><a href="' + esc(src.url || src) + '" target="_blank" rel="noopener">' + esc(src.label || src.name || src.title || src.url || src) + "</a></li>";
    }).join("");
    if (docs || srcs) html += section("Documents", '<ul class="mc-list">' + docs + srcs + "</ul>", false);
    /* History: earlier stories from the record */
    var hist = stories.filter(function (_, hi) { return hi !== decidedIdx; }).map(storyHTML).join("");
    /* Corrections on this card (reader-visible, Dec. 15, 2026) */
    var corrs = (card.corrections || []).map(function (c) {
      return '<li><span class="mc-date">' + esc(fmtDate(c.date)) + '</span> ' + esc(c.change || "") + "</li>";
    }).join("");
    if (corrs) html += section("Corrections", '<ul class="mc-list">' + corrs + "</ul>", true);
    html += section("History", hist || "<p>No earlier stories on the record for this place yet.</p>", false);
    html += '<div class="rd-sugg-slot" data-sugg data-context="place:' + esc(pin.slug) + '"><div class="rd-sugg-doors"><button type="button" class="rd-sugg-door" data-door="correction">Report a correction</button><button type="button" class="rd-sugg-door" data-door="tip">Send a tip</button><button type="button" class="rd-sugg-door" data-door="suggestion">Make a suggestion</button></div></div>';
    body.innerHTML = html;
    wireSections();
    fillRecordFooters();
    if (card.kind !== "project" && GOV_CHARTS[pin.slug]) fillChartSlot(pin.slug);
  }

  function openPin(pin) {
    if (!pin) return;
    ensureSheet();
    try {
      var m = window.__otrMap;
      /* First open saves where the reader was (a list/search tap may
         have stashed it before its own fly); switching places with the
         card open keeps the original framing for the close. */
      if (sheet.hidden && !savedView) {
        if (window.__preCardView) { savedView = window.__preCardView; window.__preCardView = null; }
        else if (m) {
          var ss0 = document.getElementById("sheetScroll");
          var lc0 = document.getElementById("mapListCol");
          savedView = { center: m.getCenter(), zoom: m.getZoom(),
            sheetScroll: ss0 ? ss0.scrollTop : 0,
            listScroll: lc0 ? lc0.scrollTop : 0 };
        }
      }
      /* Tap-outside closes: Leaflet fires map click for a tap, not a
         pan, and marker taps don't bubble to the map. */
      if (m && !m.__cardTapWired) {
        m.__cardTapWired = true;
        m.on("click", function () { if (sheet && !sheet.hidden) closeCard(); });
      }
      if (m && isFinite(pin.lat) && isFinite(pin.lng)) m.flyTo([pin.lat, pin.lng], Math.max(m.getZoom(), 14), { duration: 0.6 });
    } catch (e) { /* the card still opens if the map cannot fly */ }
    currentSlug = pin.slug;
    titleEl.textContent = pin.name;
    metaEl.textContent = pin.short || pin.address || "";
    body.innerHTML = '<p class="mc-status-line" role="status">Loading this place\u2019s record\u2026</p>';
    sheet.hidden = false;
    var url = "/data/cards/" + encodeURIComponent(pin.card);
    var attempt = function (fresh) {
      return fetch(url, fresh ? { cache: "no-store", credentials: "same-origin" } : { credentials: "same-origin" })
        .then(function (r) { if (!r.ok) throw new Error("card " + r.status); return r.json(); });
    };
    attempt(false).then(function (card) {
      if (currentSlug !== pin.slug) return; /* a newer tap owns the sheet now */
      renderCard(pin, card);
    }).catch(function () {
      if (currentSlug !== pin.slug) return;
      body.innerHTML = '<div class="mc-error"><p>We couldn\u2019t load this place\u2019s record just now. Check your connection and try again.</p><button type="button" class="mc-retry">Try again</button></div>';
      var retry = body.querySelector(".mc-retry");
      if (retry) retry.addEventListener("click", function () {
        body.innerHTML = '<p class="mc-status-line" role="status">Loading this place\u2019s record\u2026</p>';
        attempt(true).then(function (card) { if (currentSlug === pin.slug) renderCard(pin, card); })
          .catch(function () { if (currentSlug === pin.slug) openPin(pin); });
      });
    });
  }

  function openBySlug(slug) {
    return pinsReady().then(function () {
      var pin = pinsBySlug[slug];
      if (pin) openPin(pin);
      return pin || null;
    });
  }

  window.OTRMapCards = { pinsReady: pinsReady, openPin: openPin, openBySlug: openBySlug, close: closeCard };
})();
