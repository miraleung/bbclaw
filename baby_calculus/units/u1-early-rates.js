/* Unit 1 (Ages 3–6): Hills, Buckets & Zoom Lines (sync-loaded in app.js; registered here for completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("calculus", "u1-early-rates", window.CalcUnit1Chapters || []);
  }
})();
