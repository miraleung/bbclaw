/* Unit 1 (Ages 3–6): Little Explorer Camp (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("survival", "u1-early-camp", window.BabySurvUnit1Chapters || []);
  }
})();
