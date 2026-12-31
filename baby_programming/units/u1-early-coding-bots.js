/* Unit 1 (Ages 3–6): Sense, Sequence & Loops (sync-loaded in robotics.js; registered here for completeness). */
(() => {
  const S = window.StemStudio;
  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("robotics", "u1-early-coding-bots", window.RoboticsUnit1Chapters || []);
  }
})();
