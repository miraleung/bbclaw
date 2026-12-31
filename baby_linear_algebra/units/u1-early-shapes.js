/* Unit 1 (Ages 3–6): Shape Machines & Playful Grids (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("linear_algebra", "u1-early-shapes", window.BabyLAUnit1Chapters || []);
  }
})();
