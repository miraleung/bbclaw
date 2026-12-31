/* Unit 1 (Ages 3–6): Everyday Power, Sparks, Dynamos & Windmills (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("electrical", "u1-power-play", window.BabyElectricalUnit1Chapters || []);
  }
})();
