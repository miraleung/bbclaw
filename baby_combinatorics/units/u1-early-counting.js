/* Unit 1 (Ages 3–6): Early Counting — registers synchronous u1 chapters if loaded dynamically. */
(() => {
  const S = window.StemStudio;
  const H = window.ComboLab;
  if (S && H && Array.isArray(H.u1Chapters)) {
    S.registerUnit("combinatorics", "u1-early-counting", H.u1Chapters);
  }
})();
