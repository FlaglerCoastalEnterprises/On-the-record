// The Public Ledger — PUBLIC county data. Ships lit counties only.
// Unlit counties (gathering/hold) never appear in this file; internal tracking lives outside the public bundle.
// A county lights ONLY when every roster government has status "verified".
// Labeling law: every figure carries measure, period, status, instrument.
const COUNTIES = [
  {
    id: "flagler", name: "Flagler County", roster: 6,
    governments: [
      { name: "Flagler County", amount: 216446194, measure: "Adopted General Fund appropriations", period: "FY2026–27", status: "Adopted Sept. 14, 2026", instrument: "Resolution 2026-53, Schedule A", recordStatus: "verified",
        plain: "The county's main operating pot for the year — sheriff transfer, reserves, and county services.",
        worthKnowing: "Includes a $63,258,917 transfer to constitutional officers (sheriff, clerk, others — no officer split is printed, so we never assign it wholesale to public safety) and $60,323,645 in reserves. Most roads and debt service sit outside this fund.",
        notThis: "The ~$216.7M in news coverage was the July tentative stage, not the adopted figure.",
        verified: "Canonical-facts cross-check, Dec. 10, 2026" },
      { name: "Palm Coast", amount: 88006917, measure: "Adopted General Fund appropriations", period: "FY2026–27", status: "Adopted Sept. 23, 2026", instrument: "Resolution 2026-125, Exhibit A", recordStatus: "verified",
        plain: "The city's main operating pot for the year — police, fire, parks, roads crew, city hall.",
        worthKnowing: "Includes $11,000,000 in loan proceeds and $8,033,310 from savings (appropriated fund balance). It is not tax money alone.",
        notThis: "Resolution 2026-124 is the separate millage vote (4.1387 mills).",
        verified: "Canonical-facts cross-check, Dec. 10, 2026" },
      { name: "Flagler Beach", amount: 16197955, measure: "Adopted General Fund appropriations", period: "FY2026–27", status: "Adopted Sept. 24, 2026", instrument: "Resolution 2026-69, Adopted Budget Book", recordStatus: "verified",
        plain: "The city's main operating pot for the year.",
        worthKnowing: "Function slices re-add exactly to this total. Human Services and Debt Services print no General Fund amount — shown as labeled absences, never zeros.",
        verified: "Canonical-facts cross-check, Dec. 10, 2026" },
      { name: "Bunnell", amount: 9471027, measure: "Adopted General Fund appropriations", period: "FY2026–27", status: "Adopted Sept. 28, 2026", instrument: "Resolution 2026-15, Composite Exhibit A", recordStatus: "verified",
        plain: "The city's main operating pot for the year.",
        worthKnowing: "Every Exhibit A page is headed “Resolution Number: 2026-12” — a template carry-over from the tentative resolution. The adopting instrument is 2026-15.",
        verified: "Canonical-facts cross-check, Dec. 10, 2026" },
      { name: "Beverly Beach", amount: 1486447, measure: "General Fund total appropriated", period: "FY2026–27", status: "Town-published budget summary; adoption instrument unverified", instrument: "No instrument on file — records request sent to Town Clerk Dec. 8, 2026, reply awaited", recordStatus: "verified-with-disclosure", disclosure: "has no adopting resolution on file yet — we label it wherever it appears",
        plain: "The town's main operating pot for the year.",
        worthKnowing: "Disclosure, up front: this figure comes from the town's published FY2026–27 budget summary. We have not yet verified the resolution that adopted it, so we say so here — not in fine print. Reserves (carried balance $1,122,810) are about three times the $363,637 operating budget. The sanitation line is not a water/sewer utility; the town runs none. Public safety and parks print no lines — labeled absences, not zeros.",
        verified: "Town-published summary, columns re-add exactly; instrument pending" },
      { name: "Marineland", amount: 224520, measure: "Adopted General Fund appropriations (= total budget, single-fund town)", period: "FY2026–27", status: "Adopted Sept. 28, 2026", instrument: "Resolution 2026-05", recordStatus: "verified",
        plain: "The town's entire budget — Marineland is a single-fund town, so this is the whole pot.",
        worthKnowing: "The town straddles Flagler and St. Johns counties; the budget is town-wide and is never split by county. Public safety, roads, water, and parks print no lines — labeled absences, not zeros.",
        notThis: "Resolution 2026-04 is the millage vote (10.0000 mills), same night.",
        verified: "Canonical-facts cross-check, Dec. 10, 2026" }
    ]
  }
];
// Count-only gathering entries: names + counts, never figures, until lit.
const GATHERING = [
  { name: "Volusia County", verified: 12, roster: 17 },
  { name: "Leon County (Tallahassee)", verified: 0, roster: 2 }
];
if (typeof module !== "undefined") module.exports = { COUNTIES, GATHERING };
