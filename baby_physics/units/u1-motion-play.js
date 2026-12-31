/* Unit 1 (Ages 3–6): Wonder & Motion (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("physics", "u1-motion-play", window.BabyPhysUnit1Chapters || []);
  }
})();
