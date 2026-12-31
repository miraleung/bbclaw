/* Unit 1 (Ages 3–6): River Arrows, Sprouts & Bounces (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("differential_equations", "u1-river-sprouts", window.DiffEqUnit1Chapters || []);
  }
})();
