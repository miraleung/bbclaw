/* Unit 1 (Ages 3–6): Buddies, Treats & Trails (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("rl", "u1-early-play", window.BabyRLUnit1Chapters || []);
  }
})();
