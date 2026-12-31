/* Unit 1 (Ages 3–6): Wonder & Simple Play Machines (sync-loaded in app.js; registered here for completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("mechanical", "u1-wonder-machines", window.BabyMechUnit1Chapters || []);
  }
})();
