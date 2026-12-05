/* On The Record — redesign data + behavior lane (2026-12-04 run)
   Scope: JavaScript / data wiring ONLY. No HTML structure or CSS is
   defined here except class hooks named for the CSS lane:
     .otr-welcome-banner, .otr-welcome-close,
     .otr-drawer, .otr-panel-strong-contrast,
     .otr-drawer-source, .otr-drawer-newsletter,
     .otr-glance, .otr-mobile-toggle,
     body.otr-show-map / body.otr-show-briefing
   All figures are computed at runtime from the site's own data
   (FACILITIES, COUNTY_SETTINGS.calendar30, WEEK_META / pickTopStories).
   No figure is invented or hard-coded as a display value.
   Forms reuse the existing postToForms() helper and the existing
   fce-forms endpoint via that helper — same endpoint, same type
   values ("follow"), same honeypot field name (company_website),
   same inline Sending / success / error states. No mailto. */
(function () {
  "use strict";
  var WEEK_START = new Date(2026, 10, 30); /* Nov 30, 2026 */
  var WEEK_END = new Date(2026, 11, 6, 23, 59, 59); /* Dec 6, 2026 */
  var MONTHS = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

  function parseCalDate(label) {
    /* "Tue Dec 1" / "Mon Dec 7" -> Date in 2026, or null */
    if (!label) return null;
    var m = String(label).match(/(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+(\d{1,2})/);
    if (!m) return null;
    return new Date(2026, MONTHS[m[1]], parseInt(m[2], 10));
  }

  function computeStats() {
    var facilities = (typeof FACILITIES !== "undefined" && Array.isArray(FACILITIES)) ? FACILITIES : [];
    var cal = (typeof COUNTY_SETTINGS !== "undefined" && COUNTY_SETTINGS && Array.isArray(COUNTY_SETTINGS.calendar30)) ? COUNTY_SETTINGS.calendar30 : [];
    var inWeek = cal.filter(function (c) {
      var d = parseCalDate(c.date);
      return d && d >= WEEK_START && d <= WEEK_END;
    });
    var boards = {};
    inWeek.forEach(function (c) { if (c.board) boards[c.board] = true; });
    var top = [];
    try { if (typeof pickTopStories === "function") top = pickTopStories() || []; } catch (e) { top = []; }
    if (!top.length && typeof WEEK_META !== "undefined" && WEEK_META && Array.isArray(WEEK_META.topStories)) top = WEEK_META.topStories;
    return {
      placesMapped: facilities.length,
      activeThisWeek: facilities.filter(function (f) { return f.active; }).length,
      quietThisWeek: facilities.filter(function (f) { return !f.active; }).length,
      meetingsThisWeek: inWeek.length,
      meetingsList: inWeek,
      boardsThisWeek: Object.keys(boards).length,
      boardsList: Object.keys(boards),
      topStories: top.length
    };
  }

  function setText(id, value) { var el = document.getElementById(id); if (el) el.textContent = String(value); }

  function renderGlance(stats) {
    /* Existing glance cards in current main: correct the hard-coded
       facility count (46) and board count from live data. */
    setText("statFacilities", stats.placesMapped);
    var boardsEl = document.getElementById("statBoards");
    if (boardsEl) {
      boardsEl.innerHTML = "";
      boardsEl.appendChild(document.createTextNode(String(stats.meetingsThisWeek)));
      var small = document.createElement("small");
      small.textContent = stats.meetingsThisWeek === 1 ? " meeting this week" : " meetings this week";
      boardsEl.appendChild(small);
    }
    var glanceFac = document.querySelector("#glanceFacilities p");
    if (glanceFac && stats.placesMapped) {
      /* text stays generic; the number itself lives in #statFacilities */
      glanceFac.setAttribute("data-otr-places", String(stats.placesMapped));
    }
    /* Generic hooks for the redesign layout lanes */
    document.querySelectorAll("[data-otr-stat]").forEach(function (el) {
      var key = el.getAttribute("data-otr-stat");
      if (key === "places") el.textContent = String(stats.placesMapped);
      else if (key === "meetings-this-week") el.textContent = String(stats.meetingsThisWeek);
      else if (key === "boards-this-week") el.textContent = String(stats.boardsThisWeek);
      else if (key === "active") el.textContent = String(stats.activeThisWeek);
      else if (key === "quiet") el.textContent = String(stats.quietThisWeek);
      else if (key === "top-stories") el.textContent = String(stats.topStories);
    });
    var glance = document.querySelector("[data-otr-glance]");
    if (glance && !glance.getAttribute("data-otr-rendered")) {
      glance.setAttribute("data-otr-rendered", "1");
      glance.classList.add("otr-glance");
      var items = [
        [stats.meetingsThisWeek, "Meetings this week", stats.meetingsList.map(function (c) { return c.date + " — " + c.board; }).join("; ")],
        [stats.placesMapped, "Places mapped", "Every place is a pin on the map, with its own sourced record."],
        [stats.activeThisWeek, "Places with news this week", "Top stories are the highest-impact places this week — see the briefing cards."]
      ];
      glance.innerHTML = items.map(function (it) {
        return '<div class="glance-card"><div class="num">' + it[0] + '</div><h4>' + it[1] + '</h4><p>' + it[2] + '</p></div>';
      }).join("");
    }
    /* Preview counts on the home view: keep the existing renderer honest */
    var pc = document.getElementById("previewCounts");
    if (pc) {
      pc.innerHTML = "<span>" + stats.placesMapped + " places on the map</span>" +
        "<span>" + stats.activeThisWeek + " with news this week</span>" +
        "<span>" + stats.quietThisWeek + " quiet this week</span>" +
        "<span>" + stats.meetingsThisWeek + " meetings this week</span>";
    }
    window.__otrStats = stats;
  }

  /* ---------- Dismissible welcome banner (not a modal) ---------- */
  function initWelcomeBanner() {
    var dismissed = false;
    try { dismissed = !!localStorage.getItem("otr_welcome_dismissed"); } catch (e) {}
    var banner = document.getElementById("welcomeBanner") || document.querySelector("[data-otr-welcome]");
    if (!banner && !dismissed) {
      var home = document.getElementById("view-home");
      if (home) {
        banner = document.createElement("div");
        banner.className = "otr-welcome-banner";
        banner.setAttribute("role", "region");
        banner.setAttribute("aria-label", "Welcome to On The Record");
        banner.innerHTML = '<p><strong>Welcome to On The Record.</strong> Tap a place on the map to see what was decided there, what it cost, and what happens next — every item names its source.</p>' +
          '<button type="button" class="otr-welcome-close" aria-label="Dismiss welcome message" style="min-width:48px;min-height:48px">Dismiss</button>';
        home.insertBefore(banner, home.firstChild);
      }
    }
    if (!banner) return;
    if (dismissed) { banner.hidden = true; return; }
    var close = banner.querySelector(".otr-welcome-close, [data-otr-welcome-close], button");
    if (close && !close.getAttribute("data-otr-wired")) {
      close.setAttribute("data-otr-wired", "1");
      close.addEventListener("click", function () {
        banner.hidden = true;
        try { localStorage.setItem("otr_welcome_dismissed", "1"); } catch (e) {}
      });
    }
  }

  /* ---------- Mobile sticky Map | Briefing toggle ---------- */
  function initMobileToggle() {
    var btns = document.querySelectorAll("[data-otr-view-toggle]");
    function apply(mode) {
      document.body.classList.toggle("otr-show-map", mode === "map");
      document.body.classList.toggle("otr-show-briefing", mode === "briefing");
      btns.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-otr-view-toggle") === mode ? "true" : "false"); });
      var split = document.querySelector(".map-split");
      if (split) split.setAttribute("data-otr-mobile-mode", mode);
      if (mode === "map" && typeof refreshMapSize === "function") refreshMapSize(80);
    }
    if (btns.length) {
      btns.forEach(function (b) {
        if (b.getAttribute("data-otr-wired")) return;
        b.setAttribute("data-otr-wired", "1");
        b.addEventListener("click", function () { apply(b.getAttribute("data-otr-view-toggle")); });
      });
      apply(document.body.classList.contains("otr-show-briefing") ? "briefing" : "map");
      return;
    }
    /* No markup hook yet: build the toggle in JS so the behavior exists
       regardless of which lane's markup lands first. CSS lane hook:
       .otr-mobile-toggle (sticky, mobile only). */
    var host = document.querySelector(".map-split") || document.getElementById("view-map");
    if (!host || document.querySelector(".otr-mobile-toggle")) return;
    var bar = document.createElement("div");
    bar.className = "otr-mobile-toggle";
    bar.setAttribute("role", "group");
    bar.setAttribute("aria-label", "Choose map or briefing");
    bar.innerHTML = '<button type="button" data-otr-view-toggle="map" aria-pressed="true" style="min-height:48px">Map</button>' +
      '<button type="button" data-otr-view-toggle="briefing" aria-pressed="false" style="min-height:48px">Briefing</button>';
    host.parentNode.insertBefore(bar, host);
    btns = bar.querySelectorAll("[data-otr-view-toggle]");
    btns.forEach(function (b) {
      b.addEventListener("click", function () { apply(b.getAttribute("data-otr-view-toggle")); });
    });
    apply("map");
  }

  /* ---------- Detail drawer augmentation ----------
     renderPanel() already renders, in order: headline (decision),
     dollar figure, Who meets here, What's next, timeline, actions,
     Follow-by-email form and Report-an-error form. This augmentation
     runs after every renderPanel call and adds the two missing
     hierarchy steps, in order, before the panel actions:
       4. Verified Official Source (the board's official portal link
          from PORTALS — never an invented URL)
       5. Inline newsletter capture — the REAL follow form via
          postToForms(), type "follow", honeypot company_website,
          inline Sending / success / error states. Not a mailto. */
  /* ---------- Homepage mobile Map | Briefing toggle ---------- */
  function initHomePaneToggle() {
    var btns = document.querySelectorAll("[data-home-pane]");
    var split = document.getElementById("homeSplit");
    if (!btns.length || !split) return;
    btns.forEach(function (b) {
      if (b.getAttribute("data-otr-wired")) return;
      b.setAttribute("data-otr-wired", "1");
      b.addEventListener("click", function () {
        var pane = b.getAttribute("data-home-pane");
        split.setAttribute("data-active-pane", pane);
        btns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      });
    });
  }

  /* ---------- Slide-over place drawer (#placeDrawer) ---------- */
  var drawerPlace = null;
  function setSlot(id, html) { var el = document.getElementById(id); if (el) el.innerHTML = html; }
  function openPlaceDrawer(f) {
    var drawer = document.getElementById("placeDrawer");
    if (!drawer || !f) return;
    drawerPlace = f;
    /* Visual Refresh V9: the drawer's alerts toggle follows the open building. */
    var dat = document.getElementById("drawerAlertToggle");
    if (dat && f.slug) dat.setAttribute("data-alert-toggle", f.slug);
    var dan = document.getElementById("drawerAlertNote");
    if (dan && f.slug) dan.setAttribute("data-alert-note", f.slug);
    try { if (window.__otrPushAlerts) window.__otrPushAlerts.refresh(); } catch (e) {}
    setSlot("placeDrawerTitle", "");
    var title = document.getElementById("placeDrawerTitle");
    if (title) title.textContent = f.name;
    /* Vote / Decision: the place's headline plus its sourced news items */
    var decision = "<p><strong>" + f.headline + "</strong></p>";
    if (Array.isArray(f.bullets) && f.bullets.length) {
      decision += f.bullets.map(function (b) {
        var src = "";
        try { if (typeof sourceLineHTML === "function") src = sourceLineHTML(f, b); } catch (e) {}
        return "<p>" + b + (src ? " " + src : "") + "</p>";
      }).join("");
    }
    setSlot("drawerDecision", decision);
    /* Dollar impact */
    if (f.moneyAmount) {
      var fig = f.moneyAmount, lab = f.moneyLabel || "";
      try {
        if (typeof moneyFigureText === "function") fig = moneyFigureText(f);
        if (typeof moneyLabelText === "function") lab = moneyLabelText(f) || lab;
      } catch (e) {}
      setSlot("drawerDollars", "<p><strong>" + fig + "</strong>" + (lab ? " — " + lab : "") + "</p>");
    } else {
      setSlot("drawerDollars", "<p>No dollar figure was reported for this place this week.</p>");
    }
    /* Next meeting & how to speak: who meets here + what's next */
    var meets = (typeof MEETS !== "undefined" && MEETS[f.id]) ? MEETS[f.id] : "<p>Meeting info not verified yet.</p>";
    setSlot("drawerMeeting", meets + (f.next ? "<p><strong>What&rsquo;s next:</strong> " + f.next + "</p>" : ""));
    /* Verified official source */
    var portal = (typeof PORTALS !== "undefined") ? PORTALS[f.id] : null;
    setSlot("drawerSource", portal
      ? '<p>Check the original record for ' + f.name + ':</p><p><a href="' + portal.url + '" target="_blank" rel="noopener">' + portal.label + "</a></p>"
      : "<p>The source for this place is named on each item above.</p>");
    drawer.hidden = false;
  }
  function closePlaceDrawer() {
    var drawer = document.getElementById("placeDrawer");
    if (drawer) drawer.hidden = true;
  }
  function initPlaceDrawer() {
    var close = document.getElementById("placeDrawerClose");
    if (close && !close.getAttribute("data-otr-wired")) {
      close.setAttribute("data-otr-wired", "1");
      close.addEventListener("click", closePlaceDrawer);
    }
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closePlaceDrawer(); });
    var form = document.getElementById("drawerFollowForm");
    if (form && !form.getAttribute("data-otr-wired")) {
      form.setAttribute("data-otr-wired", "1");
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var em = document.getElementById("drawerFollowEmail");
        var st = document.getElementById("drawerFollowStatus");
        var th = document.getElementById("drawerFollowThanks");
        var go = document.getElementById("drawerFollowGo");
        var addr = em ? em.value.trim() : "";
        if (!addr || addr.indexOf("@") < 0) { if (st) st.textContent = "Please enter your email address first."; if (em) em.focus(); return; }
        if (typeof postToForms !== "function") { if (st) st.textContent = "That didn't send. Please try again."; return; }
        if (go) go.disabled = true;
        if (st) st.textContent = "Sending\u2026";
        postToForms({ type: "follow", email: addr, subject: drawerPlace ? drawerPlace.name : "On The Record weekly briefing", context: "drawer newsletter", company_website: (document.getElementById("drawerFollowHp") || {}).value || "" }).then(function () {
          if (go) go.disabled = false;
          if (st) st.textContent = "";
          if (th) { th.hidden = false; th.textContent = "Thanks \u2014 you are on the list for the Sunday briefing. It will come to " + addr + "."; }
          form.reset();
        }).catch(function (err) {
          if (go) go.disabled = false;
          if (st) st.textContent = (err && err.message) || "That didn't send. Please try again.";
        });
      });
    }
  }

  function augmentDrawer(f) {
    var panel = document.getElementById("detailPanel");
    if (!panel || !f) return;
    try { openPlaceDrawer(f); } catch (e) {}
    panel.classList.add("otr-drawer", "otr-panel-strong-contrast");
    panel.setAttribute("data-otr-drawer", f.slug || String(f.id));
    var body = panel.querySelector(".panel-body");
    if (!body || body.querySelector(".otr-drawer-source")) return;
    /* Tag existing sections for the hierarchy / CSS lane */
    var labels = body.querySelectorAll(".section-label");
    var order = ["decision", "meeting", "next", "timeline"];
    labels.forEach(function (el, i) { if (order[i]) el.setAttribute("data-otr-section", order[i]); });
    panel.querySelectorAll(".panel-head div").forEach(function (div) {
      var st = div.getAttribute("style") || "";
      if (st.indexOf("rgba(178,141,87") > -1) div.setAttribute("data-otr-section", "dollar");
    });

    var portal = (typeof PORTALS !== "undefined") ? PORTALS[f.id] : null;
    var wrap = document.createElement("div");
    var sourceHtml = portal
      ? '<div class="section-label" data-otr-section="source">Verified official source</div>' +
        '<div class="otr-drawer-source"><p>Check the original record for ' + f.name + ':</p>' +
        '<p><a href="' + portal.url + '" target="_blank" rel="noopener">' + portal.label + '</a></p></div>'
      : '<div class="section-label" data-otr-section="source">Verified official source</div>' +
        '<div class="otr-drawer-source"><p>Source for this place is named on each item above.</p></div>';
    wrap.innerHTML = sourceHtml +
      '<div class="section-label" data-otr-section="newsletter">Get the weekly briefing</div>' +
      '<div class="otr-drawer-newsletter">' +
      '<p>One email every Sunday — the week\'s votes, dollars and next meetings for Flagler County.</p>' +
      '<div class="follow-row"><input type="email" id="drawerNlEmail" placeholder="you@example.com" aria-label="Email address for the weekly briefing" autocomplete="email">' +
      '<button class="follow-mail" id="drawerNlGo" type="button" style="border:none;cursor:pointer;min-height:48px">Sign up</button></div>' +
      '<p class="hp" aria-hidden="true"><label>Leave this field blank<input type="text" id="drawerNlHp" name="company_website" tabindex="-1" autocomplete="off"></label></p>' +
      '<p class="follow-status" id="drawerNlStatus" role="status"></p></div>';
    var actions = body.querySelector(".panel-actions");
    if (actions) body.insertBefore(wrap, actions); else body.appendChild(wrap);

    var go = document.getElementById("drawerNlGo");
    if (go) go.addEventListener("click", function () {
      var em = document.getElementById("drawerNlEmail");
      var st = document.getElementById("drawerNlStatus");
      var addr = em ? em.value.trim() : "";
      if (!addr || addr.indexOf("@") < 0) { if (st) st.textContent = "Please enter your email address first."; if (em) em.focus(); return; }
      if (typeof postToForms !== "function") { if (st) st.textContent = "That didn't send. Please try again."; return; }
      go.disabled = true; if (st) st.textContent = "Sending\u2026";
      postToForms({ type: "follow", email: addr, subject: "On The Record weekly briefing", context: "drawer newsletter", company_website: (document.getElementById("drawerNlHp") || {}).value || "" }).then(function () {
        go.disabled = false; if (st) st.textContent = "Thanks — you are on the list. The briefing will come to " + addr + ".";
      }).catch(function (err) {
        go.disabled = false; if (st) st.textContent = (err && err.message) || "That didn't send. Please try again.";
      });
    });
  }

  function hookPanel() {
    if (typeof renderPanel !== "function" || renderPanel.__otrHooked) return;
    var orig = renderPanel;
    var hooked = function (f) { orig(f); try { augmentDrawer(f); } catch (e) {} };
    hooked.__otrHooked = true;
    /* renderPanel is a global function declaration; replace the binding
       used by selectFacility by shadowing on window where possible. */
    try { window.renderPanel = hooked; } catch (e) {}
    /* Fallback that works regardless of binding: observe panel changes */
    var panel = document.getElementById("detailPanel");
    if (panel && window.MutationObserver && !panel.getAttribute("data-otr-observed")) {
      panel.setAttribute("data-otr-observed", "1");
      var pending = false;
      new MutationObserver(function () {
        if (pending) return; pending = true;
        setTimeout(function () {
          pending = false;
          try {
            if (typeof selectedId !== "undefined" && selectedId != null && typeof facilityById === "function") {
              var f = facilityById(selectedId);
              if (f && !panel.querySelector(".otr-drawer-source")) augmentDrawer(f);
            }
          } catch (e) {}
        }, 0);
      }).observe(panel, { childList: true });
    }
  }

  /* ---------- Source tag on every briefing card ---------- */
  function ensureCardSources() {
    if (typeof cardSourceHTML !== "function" || typeof facilityById !== "function") return;
    document.querySelectorAll("#cards .card, #listCards .lcard").forEach(function (card) {
      var cell = card.closest(".card-cell, .lcard-cell") || card;
      if (cell.querySelector(".card-src, .lcard-src, .sc-src")) return;
      var id = parseInt(card.getAttribute("data-id"), 10);
      var f = id ? facilityById(id) : null;
      if (!f) return;
      var span = document.createElement("span");
      span.className = "card-src";
      span.innerHTML = cardSourceHTML(f);
      card.appendChild(span);
    });
    document.querySelectorAll("#topStories .story-card").forEach(function (card) {
      if (!card.querySelector(".sc-src")) {
        /* top stories are rendered with .sc-src by renderTopStories;
           if a future render drops it, the card still carries its
           place name — leave content untouched rather than guessing. */
        card.setAttribute("data-otr-source-missing", "1");
      }
    });
  }

  /* ---------- Wave 1: sponsor tiers + exact disclosure ----------
     Canonical source: ~/workspace/flagler-coastal/canonical-facts.md
     (Sponsor program, unified Dec. 4, 2026). No other rates exist.
     Exact disclosure, everywhere: "Sponsors never influence what we
     publish. Every sponsored spot is labeled."
     CSS lane hooks: .sponsor-tiers, .sponsor-tier,
     .sponsor-disclosure (no styles defined in this JS lane).
     Idempotent: if a static HTML lane block with [data-sponsor-tiers]
     already exists, this renderer leaves it alone. */
  var SPONSOR_DISCLOSURE = "Sponsors never influence what we publish. Every sponsored spot is labeled.";
  var SPONSOR_TIERS = [
    { name: "Founding Sponsor", price: "$150", detail: "Both sponsor slots in four Sunday editions, rate locked for the first three months, first sponsor only." },
    { name: "\u201CPresented by\u201D", price: "$50", detail: "One Sunday edition." },
    { name: "Mid-edition break", price: "$25", detail: "One Sunday edition." }
  ];
  window.__otrSponsorTiers = SPONSOR_TIERS;
  window.__otrSponsorDisclosure = SPONSOR_DISCLOSURE;

  function buildSponsorTiers() {
    var wrap = document.createElement("div");
    wrap.className = "sponsor-tiers";
    wrap.setAttribute("data-sponsor-tiers", "1");
    wrap.setAttribute("aria-label", "Sponsor tiers");
    SPONSOR_TIERS.forEach(function (t) {
      var p = document.createElement("p");
      p.className = "sponsor-tier";
      var strong = document.createElement("strong");
      strong.textContent = t.name + " \u2014 " + t.price;
      p.appendChild(strong);
      p.appendChild(document.createTextNode(" \u2014 " + t.detail));
      wrap.appendChild(p);
    });
    var disc = document.createElement("p");
    disc.className = "sponsor-disclosure";
    disc.setAttribute("data-sponsor-disclosure", "1");
    disc.textContent = SPONSOR_DISCLOSURE;
    wrap.appendChild(disc);
    return wrap;
  }

  function initSponsorVisibility() {
    /* Homepage (default view): surface tiers inside the existing
       support/sponsor section, before its actions, without changing
       the map-first layout or any existing prose/link. */
    var homeSection = document.querySelector(".support-section");
    if (homeSection && !homeSection.querySelector("[data-sponsor-tiers], .sponsor-tiers")) {
      var tiers = buildSponsorTiers();
      var actions = homeSection.querySelector(".support-actions");
      if (actions) homeSection.insertBefore(tiers, actions);
      else homeSection.appendChild(tiers);
    }
    /* Partner view: tiers + disclosure already carry canonical copy;
       verify the exact disclosure is present, and only add a
       dedicated exact-line element if it is missing entirely. */
    var partner = document.getElementById("view-partner");
    if (partner) {
      if (partner.textContent.indexOf(SPONSOR_DISCLOSURE) === -1 && !partner.querySelector("[data-sponsor-disclosure]")) {
        var card = partner.querySelector(".partner-card") || partner;
        var d = document.createElement("p");
        d.className = "sponsor-disclosure";
        d.setAttribute("data-sponsor-disclosure", "1");
        d.textContent = SPONSOR_DISCLOSURE;
        card.appendChild(d);
      }
      partner.setAttribute("data-sponsor-disclosure-verified", "1");
      if (!partner.querySelector("[data-sponsor-tiers], .sponsor-tiers")) {
        /* Partner card's .founding-rate block is the static tier
           surface; tag it so CSS/verifier lanes can find it as the
           canonical tier block rather than duplicating the tiers. */
        var rate = partner.querySelector(".founding-rate");
        if (rate) rate.setAttribute("data-sponsor-tiers", "1");
      }
    }
  }

  function init() {
    var stats = computeStats();
    renderGlance(stats);
    initSponsorVisibility();
    initWelcomeBanner();
    initMobileToggle();
    initHomePaneToggle();
    initPlaceDrawer();
    hookPanel();
    ensureCardSources();
    var cards = document.getElementById("cards");
    if (cards && window.MutationObserver) {
      new MutationObserver(function () { ensureCardSources(); }).observe(cards, { childList: true });
    }
  }

  var ready = (typeof window !== "undefined" && window.__dataReady) ? window.__dataReady : Promise.resolve();
  Promise.resolve(ready).then(function () {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  });
})();

  /* ---------- Visual Refresh V1: named content leads the homepage ---------- */
  (function () {
    var box = document.getElementById("homeLead");
    var line = document.getElementById("leadLine");
    if (!box || !line) return;
    function fmtDate(iso) {
      var d = new Date(iso + "T12:00:00");
      if (isNaN(d)) return iso;
      var days = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
      var mos = ["Jan.","Feb.","Mar.","Apr.","May","Jun.","Jul.","Aug.","Sep.","Oct.","Nov.","Dec."];
      return days[d.getDay()] + ", " + mos[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear();
    }
    function escT(t) { return String(t == null ? "" : t).replace(/&/g, "&amp;").replace(/</g, "&lt;"); }
    function render(meeting, place, decision) {
      var parts = [];
      if (meeting) {
        parts.push('<p class="lead-item"><span class="lead-label">Next meeting</span><a href="' + meeting.official_source + '"><strong>' + escT(meeting.body) + "</strong></a> \u2014 " + fmtDate(meeting.date) + (meeting.time ? " \u00b7 " + escT(meeting.time) : "") + (place ? " \u00b7 " + escT(place) : "") + "</p>");
      }
      if (decision) {
        var dh = String(decision.headline || "").replace(/\.+\s*$/, "");
        if (decision.dateShort && dh.indexOf(decision.dateShort + ":") === 0) dh = dh.slice(decision.dateShort.length + 1).replace(/^\s+/, "");
        var attrib = decision.board || "";
        if (decision.dateShort) attrib += (attrib ? ", " : "") + decision.dateShort;
        parts.push('<p class="lead-item"><span class="lead-label">Latest decision</span>' + (attrib ? escT(attrib) + ": " : "") + '<a href="#building=' + decision.slug + '">' + escT(dh) + "</a></p>");
      }
      if (!parts.length) return;
      line.innerHTML = parts.join("");
      box.hidden = false;
    }
    function go() {
      var decision = null;
      try {
        if (typeof pickTopStories === "function") {
          var picks = pickTopStories();
          if (picks && picks.length) {
            decision = { slug: picks[0].slug, headline: picks[0].headline };
            try {
              if (typeof storyMetaFor === "function") {
                var mm = storyMetaFor(picks[0]);
                if (mm) {
                  decision.board = mm.board || "";
                  var dm = String(mm.storyDate || "").match(/([A-Z][a-z]{2}\. \d{1,2})/);
                  if (dm) decision.dateShort = dm[1];
                }
              }
            } catch (e2) {}
          }
        }
      } catch (e) {}
      var PD = "https://publicdocket.coastalenterprises386.workers.dev";
      Promise.all([
        fetch(PD + "/data/meetings.json").then(function (r) { return r.json(); }).catch(function () { return null; }),
        fetch(PD + "/data/bodies.json").then(function (r) { return r.json(); }).catch(function () { return null; })
      ]).then(function (res) {
        var meeting = null, place = "";
        var mj = res[0], bj = res[1];
        if (mj && mj.meetings) {
          var today = new Date(); today.setHours(0, 0, 0, 0);
          var ups = mj.meetings.filter(function (m) {
            return m && m.body_key !== "vol" && String(m.area || "").indexOf("Flagler") === 0
              && ["Confirmed", "On regular schedule", "Date may change"].indexOf(m.status) > -1
              && new Date(m.date + "T23:59:59") >= today;
          }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
          if (ups.length) {
            meeting = ups[0];
            if (bj && bj.bodies) {
              var b = bj.bodies.filter(function (x) { return x.key === meeting.body_key; })[0];
              if (b && b.location) place = String(b.location).split(",")[0];
            }
          }
        }
        render(meeting, place, decision);
      }).catch(function () { render(null, "", decision); });
    }
    if (window.__dataReady && window.__dataReady.then) window.__dataReady.then(go, go);
    else if (document.readyState === "complete") go();
    else window.addEventListener("load", go);
  })();
