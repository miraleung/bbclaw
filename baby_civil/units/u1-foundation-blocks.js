/* Unit 1 (Ages 3–6): Foundations, Arches & Floodgates (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("civil", "u1-foundation-blocks", window.BabyCivilUnit1Chapters || []);
  }
})();
