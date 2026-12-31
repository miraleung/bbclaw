/* Unit 1 · Fair Shares & Grouping (3-6) — lazy-registration mirror of initialChapters */
(() => {
  const S = window.StemStudio;
  if (!S || typeof S.registerUnit !== "function") return;
  const chapters = window.LongDivU1Chapters || [];
  S.registerUnit("long_division", "u1-fair-sharing", chapters);
})();
