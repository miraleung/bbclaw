/* Unit 1 (Ages 3–6): Cursor Adventures & Gentle Modal Edits (sync-loaded in app.js; registered here for unit completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("vim", "u1-cursor-adventure", window.BabyVimUnit1Chapters || []);
  }
})();
