/* Unit 1 (Ages 3–6): Perception & Street Friends (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("self_driving", "u1-perception-play", window.BabySDUnit1Chapters || []);
  }
})();
