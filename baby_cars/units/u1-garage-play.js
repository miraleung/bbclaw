/* Unit 1 (Ages 3–6): Garage Play & Driving Basics (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("cars", "u1-garage-play", window.BabyCarsUnit1Chapters || []);
  }
})();
