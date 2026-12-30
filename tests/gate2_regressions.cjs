/* Regression tests for reproducible defects surfaced during Gate 2 multi-persona playtesting. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.BABY_APPS_URL || "http://127.0.0.1:8000";

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
    page.on("pageerror", (e) => errors.push(e.message));

    // 1. baby_rl button hitbox overlap & text clipping + Show Off preserves trained episodes
    for (const vp of [
      { width: 1024, height: 768 },
      { width: 800, height: 600 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto(`${base}/baby_rl/index.html`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector(".stem-svg");

      const clipped = await page.evaluate(() => {
        const out = [];
        for (const b of document.querySelectorAll(".stem-controls button")) {
          if (!b.offsetParent) continue;
          const r = b.getBoundingClientRect();
          const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          const hitBtn = hit?.closest("button");
          if (hitBtn && hitBtn !== b) {
            out.push({ btn: b.innerText.trim(), hitInstead: hitBtn.innerText.trim() });
          } else if (b.scrollWidth > r.width + 2) {
            out.push({ btn: b.innerText.trim(), width: Math.round(r.width), scrollWidth: b.scrollWidth });
          }
        }
        return out;
      });
      assert.deepEqual(
        clipped,
        [],
        `baby_rl Ch.1 buttons must not clip or overlap hitboxes at ${vp.width}x${vp.height}: ${JSON.stringify(clipped)}`,
      );

      const charStripClip = await page.evaluate(() => {
        const strip = document.querySelector(".rl-char-strip");
        if (!strip) return { missing: true };
        const sr = strip.getBoundingClientRect();
        const hidden = [...strip.querySelectorAll("button")]
          .filter((b) => {
            const r = b.getBoundingClientRect();
            return r.right > sr.right + 1 || r.left < sr.left - 1;
          })
          .map((b) => b.getAttribute("aria-label"));
        return { stripWidth: Math.round(sr.width), scrollWidth: strip.scrollWidth, hidden };
      });
      assert.deepEqual(
        charStripClip.hidden,
        [],
        `baby_rl all 7 characters must fit visibly without clipping at ${vp.width}x${vp.height}: ${JSON.stringify(charStripClip)}`,
      );
    }

    // Verify clicking "🎬 Show Off" via Playwright pointer actually runs Show Off (not Random Task)
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(`${base}/baby_rl/index.html`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".stem-svg");
    await page.getByRole("button", { name: /\+100 Ep/i }).click();
    await page.waitForTimeout(100);
    const taskBefore = await page.locator(".stem-readout").innerText();
    await page.getByRole("button", { name: /Show Off/i }).click();
    await page.waitForTimeout(100);
    const statusAfter = await page.locator(".stem-status-pill").innerText();
    const taskAfter = await page.locator(".stem-readout").innerText();
    assert.match(statusAfter, /Show Off/i, `Expected Show Off status, got: ${statusAfter}`);
    assert.ok(taskAfter.includes("100"), `Expected Episodes 100 preserved after Show Off, got: ${taskAfter}`);
    assert.equal(taskBefore.split("\n")[1], taskAfter.split("\n")[1], "Task should not reset on Show Off");

    // 2. Other StemStudio apps must not clip control button text at 1024x768 / 800x600
    for (const app of ["baby_physics", "baby_differentials", "baby_algebra", "baby_long_division"]) {
      for (const vp of [
        { width: 1024, height: 768 },
        { width: 800, height: 600 },
      ]) {
        await page.setViewportSize(vp);
        await page.goto(`${base}/${app}/index.html`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector(".stem-svg");
        const clipped = await page.evaluate(() =>
          [...document.querySelectorAll(".stem-controls button")]
            .filter((b) => b.offsetParent)
            .map((b) => ({ t: b.innerText.trim(), w: Math.round(b.getBoundingClientRect().width), sw: b.scrollWidth }))
            .filter((x) => x.sw > x.w + 2),
        );
        assert.deepEqual(
          clipped,
          [],
          `${app} buttons clipped at ${vp.width}x${vp.height}: ${JSON.stringify(clipped)}`,
        );
      }
    }

    // 3. play/experiments.js linear_algebra choices must never contain duplicate option labels
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(`${base}/play/index.html?app=linear_algebra`, { waitUntil: "domcontentloaded" });
    for (const chName of ["Inverse", "Projection", "Coordinates in a different basis"]) {
      const tab = page.locator('[role="tablist"][aria-label="Chapters"] [role="tab"]', { hasText: chName }).first();
      await tab.click();
      for (let round = 0; round < 6; round++) {
        const choices = await page.locator(".game-board .choices button").allInnerTexts();
        const norm = choices.map((s) => s.trim());
        assert.equal(
          new Set(norm).size,
          norm.length,
          `${chName} round ${round} has duplicate choice buttons: ${JSON.stringify(norm)}`,
        );
        await page.getByRole("button", { name: /New game/i }).click();
      }
    }

    assert.deepEqual(errors, [], `Unexpected pageerrors: ${JSON.stringify(errors)}`);
    console.log("PASS gate2_regressions");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
