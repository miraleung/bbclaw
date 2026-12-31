/* Unit 1 (Ages 3–6): Hills, Slices & Swirls (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("multivariable", "u1-hill-contours", window.BabyMvUnit1Chapters || []);
  }
})();
