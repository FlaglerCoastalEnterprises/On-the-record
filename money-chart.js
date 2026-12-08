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
    h += '<p class="mc-source">FY2026-27 adopted budget · ' + esc(g.name) + ' · Resolution ' + g.resolution
      + ' · adopted ' + g.adopted + ' · General Fund ' + dollars(g.gf) + ' of ' + dollars(g.total)
      + ' total · Shares computed from the adopted figures. Tap a bar to see its section.</p>';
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
  function renderTabs(container) {
    var tabs = document.createElement("div");
    tabs.className = "mc-govtabs";
    tabs.setAttribute("role", "group");
    tabs.setAttribute("aria-label", "Choose a government");
    var slot = document.createElement("div");
    function show(key) {
      slot.innerHTML = render(key, "/budget");
      var btns = tabs.querySelectorAll(".mc-govtab");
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
    container.appendChild(tabs);
    container.appendChild(slot);
    show("county");
  }

  window.OTRMoneyCharts = { GOVS: GOVS, render: render, renderTabs: renderTabs, SLICE_LABEL: SLICE_LABEL };

  /* /budget: auto-render every [data-money-chart] container in place.
     Homepage: auto-build every [data-money-tabs] switcher. */
  function autoRender() {
    var nodes = document.querySelectorAll("[data-money-chart]");
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute("data-money-chart");
      nodes[i].innerHTML = render(key, "");
    }
    var tabHosts = document.querySelectorAll("[data-money-tabs]");
    for (var j = 0; j < tabHosts.length; j++) renderTabs(tabHosts[j]);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", autoRender);
  else autoRender();
})();
