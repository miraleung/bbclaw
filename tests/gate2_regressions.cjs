/* Regression tests for reproducible defects surfaced during Gate 2 multi-persona playtesting. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");

const base = process.env.BABY_APPS_URL || "http://127.0.0.1:8000";

(async () => {
  const browser = await chromium.launch();
  const errors = [];
  try {
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
    const consoleErrors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(`${page.url()}: ${msg.text()}`);
    });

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

    // 4. Text-in-Box Overflow Regression Suite
    async function collectOverflowMetrics(targetPage) {
      return targetPage.evaluate(() => {
        const svgOverflows = [];
        for (const svg of document.querySelectorAll("svg")) {
          const sr = svg.getBoundingClientRect();
          if (sr.width === 0 || sr.height === 0) continue;

          const boxes = [...svg.querySelectorAll("rect, circle")]
            .filter((el) => {
              if (el.closest(".rl-char, .stem-handle")) return false;
              const st = getComputedStyle(el);
              if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity) === 0) {
                return false;
              }
              const fill = (el.getAttribute("fill") || st.fill || "").trim().toLowerCase();
              const stroke = (el.getAttribute("stroke") || st.stroke || "").trim().toLowerCase();
              if ((fill === "none" || fill === "transparent") && (!stroke || stroke === "none")) {
                return false;
              }
              const r = el.getBoundingClientRect();
              if (r.width < 16 || r.height < 14) return false;
              // Exclude full-stage backdrop rects covering nearly the entire SVG canvas
              if (r.width > sr.width * 0.85 && r.height > sr.height * 0.85) return false;
              return true;
            })
            .map((el) => ({ el, tag: el.tagName.toLowerCase(), r: el.getBoundingClientRect() }));

          for (const t of svg.querySelectorAll("text")) {
            const txt = (t.textContent || "").trim();
            if (!txt) continue;
            const tst = getComputedStyle(t);
            if (tst.display === "none" || tst.visibility === "hidden" || parseFloat(tst.opacity) === 0) {
              continue;
            }
            const tr = t.getBoundingClientRect();
            if (tr.width === 0 || tr.height === 0) continue;
            const cx = tr.left + tr.width / 2;
            const cy = tr.top + tr.height / 2;

            // Only boxes that precede <text> in SVG paint order can act as its enclosing container
            const enclosing = boxes
              .filter((b) => (b.el.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0)
              .filter((b) => cx >= b.r.left && cx <= b.r.right && cy >= b.r.top && cy <= b.r.bottom)
              .sort((a, b) => a.r.width * a.r.height - b.r.width * b.r.height);
            if (!enclosing.length) continue;

            const box = enclosing[0];
            if (
              tr.left < box.r.left - 2 ||
              tr.right > box.r.right + 2 ||
              tr.top < box.r.top - 2 ||
              tr.bottom > box.r.bottom + 2
            ) {
              svgOverflows.push({
                txt,
                boxTag: box.tag,
                tr: { l: Math.round(tr.left), r: Math.round(tr.right), t: Math.round(tr.top), b: Math.round(tr.bottom) },
                br: { l: Math.round(box.r.left), r: Math.round(box.r.right), t: Math.round(box.r.top), b: Math.round(box.r.bottom) },
              });
            }
          }
        }

        const pill = document.querySelector(".stem-status-pill");
        const pillOverflow = pill
          ? {
              present: true,
              overflow: pill.scrollWidth > pill.clientWidth + 2,
              sw: pill.scrollWidth,
              cw: pill.clientWidth,
              text: pill.textContent.trim(),
            }
          : { present: false, overflow: false };

        const badReadoutLabels = [...document.querySelectorAll(".stem-readout-label")]
          .filter((el) => el.offsetParent)
          .map((el) => {
            const r = el.getBoundingClientRect();
            const text = el.textContent.trim();
            const singleWord = text.length > 0 && !/[\s-]/.test(text);
            return {
              text,
              singleWord,
              sw: el.scrollWidth,
              cw: el.clientWidth,
              w: Math.round(r.width),
              h: Math.round(r.height),
            };
          })
          .filter(
            (x) =>
              x.sw > x.cw + 2 ||
              (x.singleWord && x.h > 24) ||
              (x.text.length >= 3 && x.w < 20),
          );

        const clippedButtons = [...document.querySelectorAll(".stem-controls button, .game-board button")]
          .filter((b) => b.offsetParent)
          .map((b) => ({
            text: b.innerText.trim(),
            sw: b.scrollWidth,
            cw: b.clientWidth,
          }))
          .filter((x) => x.sw > x.cw + 2);

        const clippedOutputs = [
          ...document.querySelectorAll(".game-board output, .game-board .algo-meter, .game-board .lab-output, .game-board .gate-scoreboard"),
        ]
          .filter((o) => o.offsetParent)
          .map((o) => ({
            cls: o.className,
            text: o.textContent.trim(),
            sw: o.scrollWidth,
            cw: o.clientWidth,
          }))
          .filter((x) => x.sw > x.cw + 2);

        return {
          svgOverflows,
          pillOverflow,
          badReadoutLabels,
          clippedButtons,
          clippedOutputs,
          scrollHeight: document.documentElement.scrollHeight,
          hasNullMin: /\bnull\s*min\b/i.test(document.body.innerText),
        };
      });
    }

    function assertCleanOverflowMetrics(metrics, label, { requireStatusPill = false } = {}) {
      if (requireStatusPill) {
        assert.ok(metrics.pillOverflow.present, `${label}: expected .stem-status-pill`);
      }
      assert.equal(
        metrics.pillOverflow.overflow,
        false,
        `${label}: .stem-status-pill overflowed (${JSON.stringify(metrics.pillOverflow)})`,
      );
      assert.deepEqual(
        metrics.badReadoutLabels,
        [],
        `${label}: .stem-readout-label wrapped/clipped (${JSON.stringify(metrics.badReadoutLabels)})`,
      );
      assert.deepEqual(
        metrics.svgOverflows,
        [],
        `${label}: SVG <text> overflowed enclosing <rect>/<circle> (${JSON.stringify(metrics.svgOverflows)})`,
      );
      assert.deepEqual(
        metrics.clippedButtons,
        [],
        `${label}: button text clipped (${JSON.stringify(metrics.clippedButtons)})`,
      );
      assert.deepEqual(
        metrics.clippedOutputs,
        [],
        `${label}: output meter clipped (${JSON.stringify(metrics.clippedOutputs)})`,
      );
    }

    // 4a. Sharing Factory (baby_long_division) 68 chapters (Ch.0-13 across Unit 1 & Unit 2 + sampled expanded units) at 800x600 & 1024x768
    const longDivExpandedSamples = [
      "decimal-repeating-lab",
      "prime-factor-tree",
      "polynomial-long-division",
      "synthetic-factor-theorem",
      "euclidean-gcd-tiler",
      "modular-inverse-wheel",
      "finite-field-poly",
      "chinese-remainder-grid",
      "gaussian-norm-domain",
      "barrett-reduction-lab",
      "newton-raphson-reciprocal",
      "continued-fractions",
      "fermat-totient-rsa",
      "reed-solomon-syndrome",
      "srt-radix4-divider",
      "eisenstein-hex-division",
    ];

    for (const vp of [
      { width: 800, height: 600 },
      { width: 1024, height: 768 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto(`${base}/baby_long_division/index.html?chapter=0`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector(".stem-svg");

      await page.locator(".stem-all-btn").click();
      const dialog = page.locator("dialog.stem-chapter-dialog");
      assert.ok(await dialog.evaluate((el) => el.open), "baby_long_division All Chapters dialog opens");
      const chCount = await dialog.locator(".stem-dialog-card").count();
      assert.ok(chCount >= 60 && chCount <= 100, `baby_long_division must have 60..100 chapters, got ${chCount}`);
      const allCardIds = await dialog.locator(".stem-dialog-card").evaluateAll((els) =>
        els.map((el) => el.dataset.chapterId),
      );
      await dialog.locator(".stem-dialog-close").click();

      for (let idx = 0; idx < 14; idx++) {
        if (idx === 9) {
          // Jump into Unit 2 via All Chapters modal for Ch.9-13
          await page.locator(".stem-all-btn").click();
          await dialog.locator(".stem-dialog-card").nth(9).click();
          await page.waitForFunction(
            (id) =>
              document.querySelector('.stem-chapter-pill[aria-selected="true"]')?.getAttribute("data-chapter-id") === id &&
              Boolean(document.querySelector(".stem-svg")) &&
              !document.querySelector(".stem-stage-loading"),
            allCardIds[9],
          );
        } else if (idx > 0) {
          await page.getByRole("button", { name: "Next chapter" }).click();
          await page.waitForFunction(
            (id) =>
              document.querySelector('.stem-chapter-pill[aria-selected="true"]')?.getAttribute("data-chapter-id") === id &&
              Boolean(document.querySelector(".stem-svg")) &&
              !document.querySelector(".stem-stage-loading"),
            allCardIds[idx],
          );
        }
        const chId = await page
          .locator('.stem-chapter-pill[aria-selected="true"]')
          .getAttribute("data-chapter-id");
        assert.equal(chId, allCardIds[idx], `baby_long_division ch.${idx} expected ${allCardIds[idx]}, got ${chId}`);
        const metrics = await collectOverflowMetrics(page);
        assertCleanOverflowMetrics(
          metrics,
          `baby_long_division ch.${idx} (${chId}) @ ${vp.width}x${vp.height}`,
          { requireStatusPill: true },
        );
      }

      // Sampled chapters across expanded Units 3-8 (including original Sharing Factory chapters)
      for (const sampleId of longDivExpandedSamples) {
        await page.goto(`${base}/baby_long_division/index.html?chapter=${sampleId}`, { waitUntil: "domcontentloaded" });
        await page.waitForFunction(
          (id) =>
            document.querySelector('.stem-chapter-pill[aria-selected="true"]')?.getAttribute("data-chapter-id") === id &&
            Boolean(document.querySelector(".stem-svg")) &&
            !document.querySelector(".stem-stage-loading"),
          sampleId,
        );
        const metrics = await collectOverflowMetrics(page);
        assertCleanOverflowMetrics(
          metrics,
          `baby_long_division sampled (${sampleId}) @ ${vp.width}x${vp.height}`,
          { requireStatusPill: true },
        );
      }
    }

    // 4b. Sampled high-risk repaired boxes across StemStudio at 800x600 & 1024x768
    const stemSampleChapters = [
      ["baby_fractions", "farey-mediant-explorer"],
      ["baby_fractions", "fraction-operations-grid"],
      ["baby_rl", "rlhf-preferences"],
      ["baby_quantum", "bell-entanglement-pairs"],
      ["baby_quantum", "deutsch-jozsa-oracle"],
      ["baby_self_driving", "ttc-occlusion"],
      ["baby_self_driving", "graph-slam"],
      ["baby_survival", "thermoregulation"],
      ["baby_math", "base-converter-abacus"],
    ];

    for (const [app, chapterId] of stemSampleChapters) {
      for (const vp of [
        { width: 800, height: 600 },
        { width: 1024, height: 768 },
      ]) {
        await page.setViewportSize(vp);
        await page.goto(`${base}/${app}/index.html?chapter=${chapterId}`, { waitUntil: "domcontentloaded" });
        await page.waitForSelector(".stem-svg");
        const activeId = await page
          .locator('.stem-chapter-pill[aria-selected="true"]')
          .getAttribute("data-chapter-id");
        assert.equal(activeId, chapterId, `Expected ${app} chapter=${chapterId}, got ${activeId}`);

        const metrics = await collectOverflowMetrics(page);
        assertCleanOverflowMetrics(
          metrics,
          `${app}/${chapterId} @ ${vp.width}x${vp.height}`,
          { requireStatusPill: true },
        );

        if (app === "baby_survival" && chapterId === "thermoregulation") {
          assert.equal(metrics.hasNullMin, false, `thermoregulation initial view must not show "null min" @ ${vp.width}x${vp.height}`);
          await page.locator(".stem-controls").getByRole("button", { name: /Wet Cotton/i }).click();
          const wetMetrics = await collectOverflowMetrics(page);
          assert.equal(wetMetrics.hasNullMin, false, `thermoregulation Wet Cotton must not show "null min" @ ${vp.width}x${vp.height}`);
          assertCleanOverflowMetrics(wetMetrics, `thermoregulation (Wet Cotton) @ ${vp.width}x${vp.height}`, {
            requireStatusPill: true,
          });
          await page.locator(".stem-controls").getByRole("button", { name: /Dry Wool/i }).click();
          const woolMetrics = await collectOverflowMetrics(page);
          assert.equal(woolMetrics.hasNullMin, false, `thermoregulation Dry Wool must not show "null min" @ ${vp.width}x${vp.height}`);
        }
      }
    }

    // 4c. Sampled high-risk repaired boxes in /play/ at 800x600
    await page.setViewportSize({ width: 800, height: 600 });
    const playSampleChapters = [
      { app: "internet", chapter: "Diffie-Hellman secret paint mixing" },
      { app: "internet", chapter: "TCP bandwidth-delay product (pipe size)" },
      { app: "systems", chapter: "Mark-and-Sweep garbage collector" },
      { app: "systems", chapter: "Concurrency race & Mutex fix" },
      { app: "algorithms", chapter: "Big-O complexity race" },
      { app: "learning", chapter: "Train a threshold" },
    ];

    for (const item of playSampleChapters) {
      await page.goto(`${base}/play/index.html?app=${item.app}`, { waitUntil: "domcontentloaded" });
      const tab = page
        .locator('[role="tablist"][aria-label="Chapters"] [role="tab"]', { hasText: item.chapter })
        .first();
      await tab.click();

      if (item.chapter === "Diffie-Hellman secret paint mixing") {
        await page.locator(".game-board button.cs-tile").first().click();
      } else if (item.chapter === "TCP bandwidth-delay product (pipe size)") {
        const plusBtn = page.locator(".game-board button", { hasText: "+" }).first();
        await plusBtn.click();
        await plusBtn.click();
      } else if (item.chapter === "Mark-and-Sweep garbage collector") {
        await page.locator(".game-board button", { hasText: /Sever Root/i }).click();
        await page.locator(".game-board button", { hasText: /Mark Reachable/i }).click();
        await page.locator(".game-board button", { hasText: /Sweep Garbage/i }).click();
      } else if (item.chapter === "Concurrency race & Mutex fix") {
        for (let step = 0; step < 3; step++) {
          await page.locator(".game-board button", { hasText: /Step A/i }).click();
          await page.locator(".game-board button", { hasText: /Step B/i }).click();
        }
      } else if (item.chapter === "Big-O complexity race") {
        await page.locator(".game-board button", { hasText: /^n = 64$/ }).click();
      } else if (item.chapter === "Train a threshold") {
        const seedLanes = page.locator("button.seed-lane");
        const laneCount = await seedLanes.count();
        assert.ok(laneCount >= 9, `Train a threshold expected >= 9 button.seed-lane gates, got ${laneCount}`);
        await seedLanes.nth(4).click();
      }

      const metrics = await collectOverflowMetrics(page);
      assertCleanOverflowMetrics(metrics, `/play/ ${item.app} / ${item.chapter} @ 800x600`);
      if (item.chapter === "Concurrency race & Mutex fix") {
        assert.ok(
          metrics.scrollHeight <= 600,
          `Concurrency race & Mutex fix after 6 steps must fit 800x600 without vertical scroll (got scrollHeight=${metrics.scrollHeight})`,
        );
      }
    }

    // 5. Gate 2 Engine, Hit-Target & SVG Bounding-Box / Non-Overlap Regressions
    // 5a. Engine NaN/0-sigma guards (prob-inference-engine.js & graph-workbench.js)
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(`${base}/baby_statistics/index.html`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".stem-svg");
    const engineMathCheck = await page.evaluate(() => {
      const P = window.StemEngines?.prob;
      const G = window.StemEngines?.graph;
      return {
        probCdfNan: P.normalCdf(NaN, 0, 0),
        probPdfNan: P.normalPdf(NaN, 0, 1),
        probPdfSigmaNan: P.normalPdf(0, 0, NaN),
        graphCdfNan: G.normalCdf(NaN, 0, 0),
        graphPdfNan: G.normalPdf(NaN, 0, 1),
      };
    });
    assert.equal(engineMathCheck.probCdfNan, 0, "StemEngines.prob.normalCdf(NaN, 0, 0) === 0");
    assert.equal(engineMathCheck.probPdfNan, 0, "StemEngines.prob.normalPdf(NaN, 0, 1) === 0");
    assert.ok(Number.isFinite(engineMathCheck.probPdfSigmaNan), "StemEngines.prob.normalPdf(0, 0, NaN) is finite");
    assert.equal(engineMathCheck.graphCdfNan, 0, "StemEngines.graph.normalCdf(NaN, 0, 0) === 0");
    assert.equal(engineMathCheck.graphPdfNan, 0, "StemEngines.graph.normalPdf(NaN, 0, 1) === 0");

    // 5b. StemEngines.algo.create with { id, label } algorithm objects
    await page.goto(`${base}/baby_programming/index.html`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".robot-mode-bar");
    const algoInit = await page.evaluate(() => {
      const host = document.createElement("div");
      host.id = "gate2-algo-test-host";
      document.body.append(host);
      let algoHandle = null;
      const studioHandle = window.StemStudio.mount(host, {
        id: "gate2-algo-test",
        title: "Algo Test",
        chapters: [
          {
            id: "algo-obj-test",
            tier: "hs",
            title: "Algo Obj",
            mount(ctx) {
              algoHandle = window.StemEngines.algo.create(ctx, {
                kind: "graph",
                nodes: [
                  { id: "A", x: 160, y: 200 },
                  { id: "B", x: 460, y: 200 },
                ],
                edges: [{ u: "A", v: "B", w: 2 }],
                start: "A",
                goal: "B",
                algorithms: [
                  { id: "bfs", label: "BFS" },
                  { id: "dijkstra", label: "Dijkstra" },
                ],
              });
              window.__gate2Algo = algoHandle;
            },
          },
        ],
      });
      window.__gate2Studio = studioHandle;
      return {
        initialAlgo: window.__gate2Algo?.getState?.().algo,
        chipTexts: [...host.querySelectorAll(".stem-controls .stem-chip")].map((b) => b.textContent.trim()),
      };
    });
    assert.equal(algoInit.initialAlgo, "bfs", "StemEngines.algo.create initializes state.algo from { id, label }");
    assert.deepEqual(algoInit.chipTexts, ["BFS", "Dijkstra"], "StemEngines.algo.create renders { id, label } chips");
    await page.locator("#gate2-algo-test-host .stem-controls .stem-chip", { hasText: "Dijkstra" }).click();
    const algoAfter = await page.evaluate(() => {
      const next = window.__gate2Algo?.getState?.().algo;
      window.__gate2Studio?.unmount?.();
      document.getElementById("gate2-algo-test-host")?.remove();
      delete window.__gate2Algo;
      delete window.__gate2Studio;
      return next;
    });
    assert.equal(algoAfter, "dijkstra", "StemEngines.algo.create switches state.algo cleanly on chip click");

    // 5c. Interaction / hit-target fix: baby_programming CS & Robotics Lab -> quantum-swap-routing
    await page.goto(`${base}/baby_programming/index.html`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".robot-mode-bar");
    await page.getByRole("button", { name: /CS & Robotics Lab/i }).click();
    await page.waitForSelector(".robotics-pane .stem-app");
    await page.locator(".robotics-pane button.stem-all-btn").click();
    await page.locator('dialog.stem-chapter-dialog .stem-dialog-card[data-chapter-id="quantum-swap-routing"]').click();
    await page.waitForFunction(
      () =>
        document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === "quantum-swap-routing" &&
        Boolean(document.querySelector(".robotics-pane .stem-svg")) &&
        !document.querySelector(".robotics-pane .stem-stage-loading"),
    );

    const swapReadout0 = await page.locator(".robotics-pane .stem-readout").innerText();
    assert.match(swapReadout0, /q₀ — q₁ — q₂ — q₃/, `quantum-swap-routing initial layout: ${swapReadout0}`);
    assert.match(swapReadout0, /0 \(Optimal = 2\)/, `quantum-swap-routing initial SWAPs = 0: ${swapReadout0}`);
    await page.locator('.robotics-pane .stem-stage svg g[role="button"]', { hasText: "⇄ SWAP" }).first().click();
    const swapReadout1 = await page.locator(".robotics-pane .stem-readout").innerText();
    assert.match(swapReadout1, /q₁ — q₀ — q₂ — q₃/, `quantum-swap-routing after 1st SWAP: ${swapReadout1}`);
    assert.match(swapReadout1, /1 \(Optimal = 2\)/, `quantum-swap-routing SWAP Gates = 1: ${swapReadout1}`);
    await page.locator('.robotics-pane .stem-stage svg g[role="button"]', { hasText: "⇄ SWAP" }).nth(1).click();
    const swapReadout2 = await page.locator(".robotics-pane .stem-readout").innerText();
    assert.match(swapReadout2, /2 \(Optimal = 2\)/, `quantum-swap-routing SWAP Gates = 2: ${swapReadout2}`);
    assert.match(swapReadout2, /Adjacent/, `quantum-swap-routing becomes Adjacent: ${swapReadout2}`);

    // 5d. SVG bounding-box / non-overlap regression sweep on repaired chapters
    async function assertSvgCardAndBarGeometry(targetPage, label, { checkBarOverlap = false } = {}) {
      const res = await targetPage.evaluate((checkBars) => {
        const bodyText = [
          document.querySelector(".stem-stage")?.textContent || "",
          document.querySelector(".stem-readout")?.textContent || "",
          document.querySelector(".stem-status-pill")?.textContent || "",
        ].join(" ");
        const badTokens = /\b(?:NaN|Infinity|undefined)\b/.test(bodyText);

        const svgTextOverflows = [];
        const barTitleOverlaps = [];
        for (const svg of document.querySelectorAll(".stem-stage svg")) {
          const sr = svg.getBoundingClientRect();
          if (sr.width === 0 || sr.height === 0) continue;

          const boxes = [...svg.querySelectorAll("rect")]
            .filter((el) => {
              if (el.closest(".rl-char, .stem-handle")) return false;
              const st = getComputedStyle(el);
              if (st.display === "none" || st.visibility === "hidden" || parseFloat(st.opacity) === 0) return false;
              const fill = (el.getAttribute("fill") || st.fill || "").trim().toLowerCase();
              const stroke = (el.getAttribute("stroke") || st.stroke || "").trim().toLowerCase();
              if ((fill === "none" || fill === "transparent") && (!stroke || stroke === "none")) return false;
              const r = el.getBoundingClientRect();
              if (r.width < 16 || r.height < 14) return false;
              if (r.width > sr.width * 0.85 && r.height > sr.height * 0.85) return false;
              return true;
            })
            .map((el) => ({ el, r: el.getBoundingClientRect() }));

          for (const t of svg.querySelectorAll("text")) {
            if (t.closest(".rl-char, .stem-handle")) continue;
            const txt = (t.textContent || "").trim();
            if (!txt) continue;
            const tst = getComputedStyle(t);
            if (tst.display === "none" || tst.visibility === "hidden" || parseFloat(tst.opacity) === 0) continue;
            const tr = t.getBoundingClientRect();
            if (tr.width === 0 || tr.height === 0) continue;
            const cx = tr.left + tr.width / 2;
            const cy = tr.top + tr.height / 2;
            const enclosing = boxes
              .filter((b) => (b.el.compareDocumentPosition(t) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0)
              .filter((b) => cx >= b.r.left && cx <= b.r.right && cy >= b.r.top && cy <= b.r.bottom)
              .sort((a, b) => a.r.width * a.r.height - b.r.width * b.r.height);
            if (!enclosing.length) continue;
            const box = enclosing[0];
            if (
              tr.left < box.r.left - 4 ||
              tr.right > box.r.right + 4 ||
              tr.top < box.r.top - 4 ||
              tr.bottom > box.r.bottom + 4
            ) {
              svgTextOverflows.push({ txt, tr: [tr.left, tr.right, tr.top, tr.bottom].map(Math.round), br: [box.r.left, box.r.right, box.r.top, box.r.bottom].map(Math.round) });
            }
          }

          if (checkBars) {
            const fillBars = [...svg.querySelectorAll("rect")]
              .filter((el) => {
                const r = el.getBoundingClientRect();
                const fill = (el.getAttribute("fill") || "").trim().toLowerCase();
                return r.width >= 18 && r.width <= 80 && r.height >= 4 && r.height < sr.height * 0.65 && fill && fill !== "none" && fill !== "transparent" && !fill.includes("panel");
              })
              .map((el) => ({ el, r: el.getBoundingClientRect() }));

            for (const t of svg.querySelectorAll("text")) {
              if (t.closest(".stem-handle")) continue;
              const txt = (t.textContent || "").trim();
              if (!txt) continue;
              const tr = t.getBoundingClientRect();
              if (tr.width === 0 || tr.height === 0) continue;
              for (const bar of fillBars) {
                const overlapX = Math.min(tr.right, bar.r.right) - Math.max(tr.left, bar.r.left);
                const overlapY = Math.min(tr.bottom, bar.r.bottom) - Math.max(tr.top, bar.r.top);
                if (overlapX > 2 && overlapY > 2) {
                  barTitleOverlaps.push({ txt, overlapX: Math.round(overlapX), overlapY: Math.round(overlapY) });
                }
              }
            }
          }
        }

        return { badTokens, svgTextOverflows, barTitleOverlaps };
      }, checkBarOverlap);

      assert.equal(res.badTokens, false, `${label}: zero NaN/Infinity/undefined visible`);
      assert.deepEqual(
        res.svgTextOverflows,
        [],
        `${label}: SVG <text> fits inside enclosing <rect> (<= 4px): ${JSON.stringify(res.svgTextOverflows)}`,
      );
      if (checkBarOverlap) {
        assert.deepEqual(
          res.barTitleOverlaps,
          [],
          `${label}: no overlapping bar/title bounding boxes: ${JSON.stringify(res.barTitleOverlaps)}`,
        );
      }
    }

    const sweepCases = [
      { app: "baby_electrical", ch: "battery-series-parallel", clicks: [/4S1P/i] },
      { app: "baby_electrical", ch: "foc-pmsm-control", clicks: [/Highway \(1\.6ω\)/i] },
      { app: "baby_electrical", ch: "dynamo-hand-crank", clicks: [/^Spin Fast!$/] },
      { app: "baby_electrical", ch: "ev-800v-sic-inverter", clicks: [/Regen Brake \(−80%\)/i] },
      { app: "baby_electrical", ch: "ac-dc-waves", clicks: [/^Full-Bridge$/] },
      { app: "baby_mechanical", ch: "challenge-lighten-ibeam", clicks: [/^Tall Thin-Web Solution$/] },
      { app: "baby_civil", ch: "early-warning-p-s-wave" },
      { app: "baby_survival", ch: "commons-watershed-game", checkBarOverlap: true },
      { app: "baby_logic", ch: "nonmonotonic-default-logic" },
      { app: "baby_math", ch: "pythagorean-triples-lattice", clicks: [/^\(8, 15, 17\)$/] },
      { app: "baby_math", ch: "fourier-on-zn-characters" },
      { app: "baby_fractions", ch: "bernoulli-rational-walk" },
      { app: "baby_fractions", ch: "stern-brocot-tree" },
      { app: "baby_fractions", ch: "stern-diatomic-challenge" },
      { app: "baby_long_division", ch: "multivariate-monomial-orders" },
      { app: "baby_algebra", ch: "binomial-pascal-algebra", clicks: [/^n=6$/, /b = −1/i], checkBarOverlap: true },
      { app: "baby_combinatorics", ch: "analytic-singularity-transfer", clicks: [/Double Pole \(α=2\)/i], checkBarOverlap: true },
    ];

    for (const sc of sweepCases) {
      await page.goto(`${base}/${sc.app}/index.html?chapter=${sc.ch}`, { waitUntil: "domcontentloaded" });
      await page.waitForFunction(
        (id) =>
          document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
          Boolean(document.querySelector(".stem-svg")) &&
          !document.querySelector(".stem-stage-loading"),
        sc.ch,
      );
      for (const pat of sc.clicks || []) {
        await page.locator(".stem-controls").getByRole("button", { name: pat }).click();
        await page.waitForTimeout(30);
      }
      await assertSvgCardAndBarGeometry(page, `${sc.app}/${sc.ch}`, { checkBarOverlap: Boolean(sc.checkBarOverlap) });
    }

    assert.deepEqual(errors, [], `Unexpected pageerrors: ${JSON.stringify(errors)}`);
    assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${JSON.stringify(consoleErrors)}`);
    console.log("PASS gate2_regressions");
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
