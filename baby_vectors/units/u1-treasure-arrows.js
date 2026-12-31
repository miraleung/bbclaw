/* Unit 1 (Ages 3–6): Treasure Map Arrows & First Pushes (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("vectors", "u1-treasure-arrows", window.BabyVecUnit1Chapters || []);
  }
})();
