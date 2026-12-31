/* Unit 1 (Ages 3–6): Tallies, Spinners & Seesaw Balance (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("statistics", "u1-early-data-garden", window.BabyStatsUnit1Chapters || []);
  }
})();
