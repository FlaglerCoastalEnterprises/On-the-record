/* On The Record — calendar corrections (consolidated corrections view,
   Site Crew, Dec. 5, 2026). Renders data/publicdocket-corrections.json into
   the #corrCal container inside the About view's existing Corrections
   section, beside the corrections log (which keeps its own renderer).
   One public corrections view: policy + our corrections + calendar
   corrections. Data files are read-only here. Node-testable core below. */
(function () {
  "use strict";

  var BODY_NAMES = {
    pc: "Palm Coast City Council",
    county: "Flagler County Commission",
    sb: "Flagler County School Board",
    bun: "Bunnell City Commission",
    fb: "Flagler Beach City Commission",
    pdb: "Palm Coast Planning Board",
    fcso: "Flagler County Sheriff's Office",
    fbpd: "Flagler Beach Police Department",
    clerk: "Clerk of Court"
  };

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function fmtDate(iso) {
    var p = String(iso || "").split("-");
    if (p.length !== 3) return esc(iso || "");
    var months = ["Jan.", "Feb.", "Mar.", "Apr.", "May", "Jun.", "Jul.", "Aug.", "Sep.", "Oct.", "Nov.", "Dec."];
    var days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    var d = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
    return days[d.getUTCDay()] + ", " + months[+p[1] - 1] + " " + (+p[2]) + ", " + p[0];
  }

  function renderCalendarEntry(e) {
    var body = BODY_NAMES[e.body_key] || e.body_key || "";
    var status = String(e.status || "").toLowerCase() === "resolved" ? "Resolved" : "Open";
    var link = /^https:\/\//.test(e.official_url || "")
      ? ' · <a href="' + esc(e.official_url) + '" target="_blank" rel="noopener">Official record</a>' : "";
    return '<article class="corr-card">' +
      '<p class="corr-meta">' + esc(body) + " · Meeting " + esc(fmtDate(e.meeting_date)) +
      ' · <span class="corr-status corr-' + status.toLowerCase() + '">' + status + "</span></p>" +
      "<p><strong>The calendar said:</strong> " + esc(e.publicdocket_says || "") + "</p>" +
      "<p><strong>The official record says:</strong> " + esc(e.official_says || "") + link + "</p>" +
      '<p class="corr-opened">Noted ' + esc(fmtDate(e.opened)) + " · We publish from the official record.</p>" +
      "</article>";
  }

  function renderCalendar(entries) {
    if (!entries || !entries.length) {
      return '<p class="corr-empty">No calendar corrections on file. When the calendar and the official record disagree, the fix is posted here.</p>';
    }
    return entries.map(renderCalendarEntry).join("");
  }

  function init() {
    var host = document.getElementById("corrCal");
    if (!host) return;
    fetch("/data/publicdocket-corrections.json", { cache: "no-cache" })
      .then(function (r) { return r.ok ? r.json() : []; })
      .then(function (d) { host.innerHTML = renderCalendar(Array.isArray(d) ? d : []); })
      .catch(function () { host.innerHTML = renderCalendar([]); });
  }

  if (typeof document !== "undefined") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = { renderCalendar: renderCalendar, renderCalendarEntry: renderCalendarEntry, fmtDate: fmtDate };
  }
})();
