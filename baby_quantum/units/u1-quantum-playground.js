/* Unit 1 (Ages 3–6): Quantum Toybox (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("quantum", "u1-quantum-playground", window.BabyQuantumUnit1Chapters || []);
  }
})();
