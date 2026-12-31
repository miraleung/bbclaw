/* Unit 1 (Ages 3–6): Counting, Towers & Number Bonds (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("math", "u1-number-sense", window.BabyMathUnit1Chapters || []);
  }
})();
