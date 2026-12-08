/* On The Record — "Money at a Glance" chart component (HQ Order 0006).
   One component, two surfaces: /budget sections and the map record card
   for the four governments. Data is the adopted FY2026-27 General Fund
   breakdown from the R&D source memo (order-0006-phase1-source-memo +
   addendum); every chart re-adds exactly to its General Fund total.
   Percentages are computed from the printed dollars and labeled as
   computed. Absences render as words, never as zeros or empty bars.
   Loads only where a chart is placed: budget.html includes it, and
   map-card.js injects it the first time a government card opens. */
(function () {
  "use strict";

  var SLICE_ORDER = ["public-safety", "roads", "water", "parks", "running", "debt", "everything-else"];
  var SLICE_LABEL = {
    "public-safety": "Public safety",
    "roads": "Roads & transportation",
    "water": "Water & utilities",
    "parks": "Parks & recreation",
    "running": "Running the government",
    "debt": "Debt",
    "everything-else": "Everything else — including reserves & transfers"
  };
  var SLICE_COLOR = {
    "public-safety": "#0A2342",
    "roads": "#7a9e7e",
    "water": "#B28D57",
    "parks": "#c2a878",
    "running": "#5b7a99",
    "debt": "#a08c5a",
    "everything-else": "#9aa3ab"
  };

  /* slices: amount in dollars, or absence: the labeled-absence text.
     extraAbsences: additional labeled absences after the slices
     (Flagler Beach human services). */
  var GOVS = {
    "county": {
      name: "Flagler County",
      gf: 216446194, total: 333288593,
      resolution: "2026-53", adopted: "Sept. 14, 2026",
      slices: {
        "public-safety": 35056762,
        "roads": 1430994,
        "water": { absence: "there is no county water utility in the General Fund." },
        "parks": 5458690,
        "running": 30658384,
        "debt": 285660,
        "everything-else": 143555704
      },
      caption: "Most of the county's General Fund is two things: $63.3M transferred to the Sheriff and the other constitutional officers, and $60.3M held in reserves. Most roads and debt are paid from other funds, so those bars read small."
    },
    "palm-coast": {
      name: "City of Palm Coast",
      gf: 88006917, total: 533947885,
      resolution: "2026-125", adopted: "Sept. 23, 2026",
      slices: {
        "public-safety": 29515918,
        "roads": 10921336,
        "water": { absence: "fee-funded, in separate funds — not in this chart." },
        "parks": 10225590,
        "running": 7107394,
        "debt": { absence: "not broken out in the adopted budget (it sits inside Non-Departmental)." },
        "everything-else": 30236679
      },
      caption: "Water, sewer and stormwater are paid from fees in separate utility funds — $311.6M of the city's $533.9M total — and are not in this General Fund chart."
    },
    "bunnell": {
      name: "City of Bunnell",
      gf: 9471027, total: 43209475,
      resolution: "2026-15", adopted: "Sept. 28, 2026",
      labelOverride: { "water": "Water & utilities (stormwater only)" },
      slices: {
        "public-safety": 2918072,
        "roads": 1156823,
        "water": 47100,
        "parks": 482992,
        "running": 2464250,
        "debt": 1016250,
        "everything-else": 1385540
      },
      caption: "Bunnell's General Fund pays for police, not fire — there is no fire line in it. Water, sewer and trash are fee-funded in separate funds."
    },
    "flagler-beach": {
      name: "City of Flagler Beach",
      gf: 16197955, total: 44493404,
      resolution: "2026-69", adopted: "Sept. 24, 2026",
      slices: {
        "public-safety": 5594723,
        "roads": 552963,
        "water": { absence: "the Utility, Stormwater and Sanitation funds are separate — not in this chart." },
        "parks": 716652,
        "running": 4233193,
        "debt": { absence: "no General Fund debt amount — the city's debt sits in the CRA, Pier and Utility funds." },
        "everything-else": 5100424
      },
      extraAbsences: [
        { label: "Human services", text: "no General Fund amount in the adopted book." }
      ],
      caption: "The pier rebuild — $7.2M — is paid from its own fund, not this General Fund."
    },
    "beverly-beach": {
      name: "Town of Beverly Beach",
      gf: 1486447, total: 1609840,
      basisNote: "Town of Beverly Beach published FY2027 budget summary; the town does not publish its adoption instrument",
      labelOverride: { "running": "Government & debt", "water": "Water & utilities (sanitation only)" },
      slices: {
        "public-safety": { absence: "no police or fire line is printed in the town's budget." },
        "roads": 75525,
        "water": 118694,
        "parks": { absence: "no parks line is printed in the town's budget." },
        "running": 169418,
        "debt": { absence: "no debt-service line is printed — combined in the Government & debt bar above." },
        "everything-else": 1122810
      },
      caption: "Reserves are most of this chart: the town carries a $1,122,810 fund balance — three times its $363,637 operating budget — 75.5% of everything appropriated. The operating budget underneath runs mostly on sanitation, government, and roads."
    },
    "marineland": {
      name: "Town of Marineland",
      gf: 224520, total: 224520,
      resolution: "2026-05", adopted: "Sept. 28, 2026",
      labelOverride: { "running": "Government & debt" },
      slices: {
        "public-safety": { absence: "no police or fire line is printed in the adopted budget." },
        "roads": { absence: "no roads line is printed in the adopted budget." },
        "water": { absence: "no water or utilities line is printed in the adopted budget." },
        "parks": { absence: "no parks line is printed in the adopted budget." },
        "running": 138093,
        "debt": { absence: "debt service prints $0 in the adopted budget — combined in the Government & debt bar above." },
        "everything-else": 86427
      },
      caption: "Everything else is two printed lines: a $74,776 transfer to the Community Redevelopment Area and $11,652 of Physical environment. Marineland sits in both Flagler and St. Johns counties — this budget is town-wide, and no official document splits it by county."
    }
  };

  function esc(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function dollars(n) {
    return "$" + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  }
  function shortMoney(n) {
    if (n >= 1000000) return "$" + (Math.round(n / 100000) / 10).toFixed(1) + "M";
    return dollars(n);
  }
  function pct(amount, gf) {
    return (Math.round((amount / gf) * 1000) / 10).toFixed(1) + "%";
  }

  /* render(key, linkBase): linkBase is "" on /budget (in-page anchors)
     and "/budget" inside the map card. Bar anchors: #<gov>-<slice>. */
  function render(key, linkBase) {
    var g = GOVS[key];
    if (!g) return "";
    var max = 0;
    SLICE_ORDER.forEach(function (k) {
      var v = g.slices[k];
      if (typeof v === "number" && v > max) max = v;
    });
    var h = '<div class="mc" data-gov="' + key + '">';
    h += '<p class="mc-total">' + shortMoney(g.gf) + ' <small>General Fund</small></p>';
    h += '<div class="mc-chart">';
    SLICE_ORDER.forEach(function (k) {
      var v = g.slices[k];
      var label = (g.labelOverride && g.labelOverride[k]) || SLICE_LABEL[k];
      if (typeof v === "number") {
        var w = max ? Math.max(0.5, (v / max) * 100) : 0;
        h += '<a class="mc-row" href="' + linkBase + '#' + key + '-' + k + '">'
          + '<span class="mc-lab"><span class="mc-nm">' + esc(label) + '</span>'
          + '<span class="mc-amt"><b>' + shortMoney(v) + '</b> <span>' + pct(v, g.gf) + '</span></span></span>'
          + '<span class="mc-track"><span class="mc-fill" style="width:' + w.toFixed(1) + '%;background:' + SLICE_COLOR[k] + '"></span></span></a>';
      } else {
        h += '<div class="mc-absence"><b>' + esc(label) + ':</b> ' + esc(v.absence) + '</div>';
      }
    });
    (g.extraAbsences || []).forEach(function (a) {
      h += '<div class="mc-absence"><b>' + esc(a.label) + ':</b> ' + esc(a.text) + '</div>';
    });
    h += '</div>';
    h += '<p class="mc-caption">' + esc(g.caption) + '</p>';
    if (g.basisNote) {
      /* No verified adoption instrument (Beverly Beach): the figures
         line carries the publication basis in words instead of a
         resolution cite. Never invent an instrument. */
      h += '<p class="mc-source">FY2026-27 budget · ' + esc(g.basisNote)
        + ' · General Fund ' + dollars(g.gf) + ' of ' + dollars(g.total)
        + ' total · Shares computed from the published figures. Tap a bar to see its section.</p>';
    } else {
      h += '<p class="mc-source">FY2026-27 adopted budget · ' + esc(g.name) + ' · Resolution ' + g.resolution
        + ' · adopted ' + g.adopted + ' · General Fund ' + dollars(g.gf) + ' of ' + dollars(g.total)
        + ' total · Shares computed from the adopted figures. Tap a bar to see its section.</p>';
    }
    h += '<p class="mc-note">Percentages may not sum to exactly 100 (rounding) — the dollars are the record.</p>';
    h += '</div>';
    return h;
  }

  /* Homepage module: the same charts behind a government switcher.
     County leads; the other three swap in on a labeled tap. Bars use
     the "/budget" link base — a tap opens /budget at that slice.
     Figures, captions, version keys and the rounding note come from
     render() unchanged. */
  var TAB_ORDER = [
    ["county", "Flagler County"],
    ["palm-coast", "Palm Coast"],
    ["bunnell", "Bunnell"],
    ["flagler-beach", "Flagler Beach"]
  ];

  /* The two smaller towns (Jetmir's direction, Dec. 8, 2026): behind a
     "More" tile so the first screen stays compact. Until a town's
     adopted budget is verified from its official record (Order 0006
     standard), its tile is an honest placeholder in words — never
     zeros. The day a verified entry lands in GOVS under the town's
     key, the same tile renders its chart with no markup change. */
  var MORE_TOWNS = [
    { key: "beverly-beach", name: "Town of Beverly Beach", short: "Beverly Beach", card: "beverly-beach-town-hall" },
    { key: "marineland", name: "Town of Marineland", short: "Marineland", card: "town-of-marineland" }
  ];
  function townPlaceholder(t, linkBase) {
    var mapHref = linkBase ? "#/map" : "/#/map";
    return '<p class="mc-townname">' + esc(t.name) + '</p>'
      + '<p class="mc-soon">Budget chart coming soon — we\'re verifying the adopted budget from the town\'s official record.</p>'
      + '<p class="mc-tracked">What we track now: ' + esc(t.short) + '\'s meetings and records. '
      + '<a href="' + mapHref + '" data-place="' + esc(t.card) + '">See ' + esc(t.short) + ' on the map &rarr;</a></p>';
  }
  /* renderMore(linkBase, showGov): the "More" tile + its expanding
     panel. showGov (homepage switcher only) swaps a verified town's
     chart into the main slot; on /budget a verified town's chart
     renders inside its tile instead. */
  function renderMore(linkBase, showGov) {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mc-govtab mc-moretab";
    btn.setAttribute("aria-expanded", "false");
    btn.textContent = "More";
    var panel = document.createElement("div");
    panel.className = "mc-morepanel";
    panel.hidden = true;
    MORE_TOWNS.forEach(function (t) {
      if (GOVS[t.key] && showGov) {
        var b = document.createElement("button");
        b.type = "button";
        b.className = "mc-govtab mc-towntab";
        b.setAttribute("data-gov", t.key);
        b.setAttribute("aria-pressed", "false");
        b.textContent = t.name;
        b.addEventListener("click", function () { showGov(t.key); });
        panel.appendChild(b);
      } else {
        var tile = document.createElement("div");
        tile.className = "mc-town";
        tile.innerHTML = GOVS[t.key] ? render(t.key, linkBase) : townPlaceholder(t, linkBase);
        panel.appendChild(tile);
      }
    });
    btn.addEventListener("click", function () {
      var open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    /* Same pattern as archive search's Place results: the "#/map" href
       lands the reader on the map; where the map lives on this page,
       open the town's record card once it is there. */
    panel.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest("a[data-place]") : null;
      if (!a) return;
      var slug = a.getAttribute("data-place");
      setTimeout(function () { if (window.OTRMapCards) window.OTRMapCards.openBySlug(slug); }, 400);
    });
    return { btn: btn, panel: panel };
  }

  function renderTabs(container) {
    var tabs = document.createElement("div");
    tabs.className = "mc-govtabs";
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "Choose a government");
    var slot = document.createElement("div");
    function show(key) {
      slot.innerHTML = render(key, "/budget");
      var btns = tabs.querySelectorAll(".mc-govtab[data-gov]");
      for (var i = 0; i < btns.length; i++) {
        btns[i].setAttribute("aria-pressed", btns[i].getAttribute("data-gov") === key ? "true" : "false");
      }
    }
    TAB_ORDER.forEach(function (pair) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "mc-govtab";
      b.setAttribute("data-gov", pair[0]);
      b.setAttribute("aria-pressed", pair[0] === "county" ? "true" : "false");
      b.textContent = pair[1];
      b.addEventListener("click", function () { show(pair[0]); });
      tabs.appendChild(b);
    });
    var more = renderMore("/budget", show);
    tabs.appendChild(more.btn);
    tabs.appendChild(more.panel);
    container.appendChild(tabs);
    container.appendChild(slot);
    show("county");
  }

  window.OTRMoneyCharts = { GOVS: GOVS, render: render, renderTabs: renderTabs, renderMore: renderMore, SLICE_LABEL: SLICE_LABEL };

  /* /budget: auto-render every [data-money-chart] container in place,
     and every [data-money-more] host with the More expander.
     Homepage: auto-build every [data-money-tabs] switcher. */
  function autoRender() {
    var nodes = document.querySelectorAll("[data-money-chart]");
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute("data-money-chart");
      nodes[i].innerHTML = render(key, "");
    }
    var moreHosts = document.querySelectorAll("[data-money-more]");
    for (var k = 0; k < moreHosts.length; k++) {
      var wrap = document.createElement("div");
      wrap.className = "mc-morewrap";
      var m = renderMore("", null);
      wrap.appendChild(m.btn);
      wrap.appendChild(m.panel);
      moreHosts[k].appendChild(wrap);
    }
    var tabHosts = document.querySelectorAll("[data-money-tabs]");
    for (var j = 0; j < tabHosts.length; j++) renderTabs(tabHosts[j]);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", autoRender);
  else autoRender();
})();
