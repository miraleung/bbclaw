/* Unit 1 (Ages 3–6): Coordinates, Patterns & Shapes (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("high_school_math", "u1-early-patterns", window.HsmUnit1Chapters || []);
  }
})();
