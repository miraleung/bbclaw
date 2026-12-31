/* Unit 1 · Switches, Loops & Bulbs (3–6) — lazy-registration mirror of initialChapters */
(() => {
  const S = window.StemStudio;
  if (!S || typeof S.registerUnit !== "function") return;
  const chapters = window.CircuitsU1Chapters || [];
  S.registerUnit("circuits", "u1-early-circuits", chapters);
})();
