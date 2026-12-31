/* Unit 1 (Ages 3–6): Tiny Steps & Straightening Curves (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("differentials", "u1-tiny-steps-intuition", window.BabyDiffUnit1Chapters || []);
  }
})();
