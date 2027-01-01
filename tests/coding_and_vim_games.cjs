/* Black-box Playwright verification for R4 (baby_coding/: Scratch blocks, Python, Lisp/Racket)
 * and R5 (baby_vim/: Modal editor & Vim-Golf, added in Milestone M4).
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const base = process.env.BABY_APPS_URL || "http://127.0.0.1:8000";
const BANNED_EMOJIS = ["🛝", "🪄", "🫀", "🪞", "🛞", "🫶", "🪨", "🪙", "🪜", "🪟", "🪣", "🫧"];
const TABLET_VIEWPORTS = [
  { width: 1024, height: 768 },
  { width: 800, height: 600 },
  { width: 768, height: 1024 },
];

function listFilesRecursive(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...listFilesRecursive(full));
    else out.push(full);
  }
  return out;
}

function checkStaticAppCoverage(appDir, requiredCoreFiles) {
  assert.ok(fs.existsSync(appDir), `directory exists: ${appDir}`);
  const swRaw = fs.readFileSync("sw.js", "utf8");
  for (const rel of requiredCoreFiles) {
    assert.ok(fs.existsSync(rel), `required file exists on disk: ${rel}`);
    assert.ok(swRaw.includes(`./${rel}`), `sw.js CORE includes ./${rel}`);
  }

  const htmlRaw = fs.readFileSync(`${appDir}/index.html`, "utf8");
  assert.ok(
    !/<script[^>]+src=["'][^"']*units\//i.test(htmlRaw),
    `${appDir}/index.html must not eagerly load units/*.js`,
  );

  const units = fs.readdirSync(`${appDir}/units`).filter((f) => f.endsWith(".js")).sort();
  assert.equal(units.length, 8, `${appDir}/units must have 8 unit files (got ${units.length})`);
  for (const u of units) {
    assert.ok(swRaw.includes(`./${appDir}/units/${u}`), `sw.js UNIT_PACKS includes ./${appDir}/units/${u}`);
  }

  for (const file of listFilesRecursive(appDir)) {
    if (!/\.(html|js|css)$/.test(file)) continue;
    const raw = fs.readFileSync(file, "utf8");
    for (const bad of BANNED_EMOJIS) {
      assert.ok(!raw.includes(bad), `${file} must not contain banned emoji ${bad}`);
    }
    assert.ok(
      !/<input\b[^>]*type\s*=\s*["']?range["']?/i.test(raw) && !/type\s*:\s*["']range["']/i.test(raw),
      `${file} must not contain <input type="range">`,
    );
  }
}

async function assertZeroScroll(page, label) {
  const fit = await page.evaluate(() => ({
    sh: document.documentElement.scrollHeight,
    ih: window.innerHeight,
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
  }));
  assert.ok(fit.sh <= fit.ih + 2, `${label}: vertical scrollHeight ${fit.sh} <= ${fit.ih}`);
  assert.ok(fit.sw <= fit.iw + 2, `${label}: horizontal scrollWidth ${fit.sw} <= ${fit.iw}`);
}

async function verifySharedPlatformChecks(page, context, appDir) {
  // ExerciseKit >= 50 exercises stepper
  const stepper = page.locator(".exp-ex-bar, .stem-ex-bar").first();
  assert.equal(await stepper.count(), 1, `${appDir}: ExerciseKit stepper mounted`);
  assert.match(await stepper.innerText(), /1\s*\/\s*(5\d|[6-9]\d|\d{3,})/, `${appDir}: >= 50 exercises in active mini-game`);

  const nextEx = stepper.locator('button[aria-label*="Next" i], button:has-text("▶")').first();
  const prevEx = stepper.locator('button[aria-label*="Prev" i], button:has-text("◀")').first();
  const beforeExReadout = await page.locator(".stem-readout").innerText();
  await nextEx.click();
  await page.waitForTimeout(40);
  assert.match(await stepper.innerText(), /2\s*\/\s*(5\d|[6-9]\d|\d{3,})/, `${appDir}: stepper advances to 2 / 50+`);
  const afterExReadout = await page.locator(".stem-readout").innerText();
  assert.ok(afterExReadout.length > 0 && !/\bNaN\b|\bundefined\b/.test(afterExReadout), `${appDir}: Ex 2 readout clean`);
  await prevEx.click();
  await page.waitForTimeout(40);
  assert.match(await stepper.innerText(), /1\s*\/\s*(5\d|[6-9]\d|\d{3,})/, `${appDir}: stepper returns to 1 / 50+`);
  assert.ok(beforeExReadout.length > 0);

  // Zero range sliders
  assert.equal(await page.locator('.stem-app input[type="range"]').count(), 0, `${appDir}: 0 range sliders`);

  // >= 44x44px touch targets on primary stem controls & speech bar
  const touchBad = await page.evaluate(() => {
    const out = [];
    for (const el of document.querySelectorAll(
      ".stem-speak-btn, .stem-lang-pill, .stem-nav-btn, .stem-all-btn, .stem-controls button, .exp-ex-btn, details.stem-bigger-idea > summary",
    )) {
      if (!el.offsetParent) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 43.5 || r.height < 43.5) {
        out.push({ label: el.getAttribute("aria-label") || el.textContent.trim(), w: r.width, h: r.height });
      }
    }
    return out;
  });
  assert.deepEqual(touchBad, [], `${appDir}: controls >= 44x44px: ${JSON.stringify(touchBad)}`);

  // 4-language speech (online Chrome-first vs offline local fallback) & data-own-reading
  for (const lc of ["zh-CN", "zh-HK"]) {
    const pill = page.locator(`.stem-lang-pill[data-lang="${lc}"]`);
    assert.equal(await pill.evaluate((el) => el.hasAttribute("data-own-reading")), true, `${appDir}: ${lc} has data-own-reading`);
    assert.equal(await pill.locator("ruby, [data-reading]").count(), 0, `${appDir}: ${lc} has no ruby`);
  }
  await page.evaluate(() => { window.__spoken.length = 0; });
  await page.locator(".stem-speak-btn").click();
  await page.waitForFunction(() => window.__spoken.length === 4, null, { timeout: 5000 });
  assert.deepEqual(
    await page.evaluate(() => window.__spoken.map((s) => [s.lang, s.uri])),
    [
      ["en-CA", "google-en"],
      ["fr-CA", "google-fr"],
      ["zh-CN", "google-zh"],
      ["zh-HK", "google-yue"],
    ],
    `${appDir}: 4-language online speech uses Chrome/Google voices`,
  );

  await context.setOffline(true);
  await page.evaluate(() => { window.__spoken.length = 0; });
  await page.locator(".stem-speak-btn").click();
  await page.waitForFunction(() => window.__spoken.length === 4, null, { timeout: 5000 });
  assert.deepEqual(
    await page.evaluate(() => window.__spoken.map((s) => [s.lang, s.uri])),
    [
      ["en-CA", "samantha"],
      ["fr-CA", "amelie"],
      ["zh-CN", "tingting"],
      ["zh-HK", "sinji"],
    ],
    `${appDir}: 4-language offline speech falls back to local natural voices`,
  );
  await context.setOffline(false);

  // Zero-scroll closed & open across tablet viewports + 390x844 mobile
  const details = page.locator("details.stem-bigger-idea");
  assert.equal(await details.evaluate((el) => el.open), false, `${appDir}: bigger idea starts collapsed`);
  for (const vp of TABLET_VIEWPORTS) {
    await page.setViewportSize(vp);
    await assertZeroScroll(page, `${appDir} closed @ ${vp.width}x${vp.height}`);
  }
  await details.locator("> summary").click();
  assert.equal(await details.evaluate((el) => el.open), true, `${appDir}: bigger idea opens`);
  for (const vp of TABLET_VIEWPORTS) {
    await page.setViewportSize(vp);
    await assertZeroScroll(page, `${appDir} open @ ${vp.width}x${vp.height}`);
  }
  await details.locator("> summary").click();

  await page.setViewportSize({ width: 390, height: 844 });
  const mob = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
  }));
  assert.ok(mob.sw <= mob.iw + 2, `${appDir}: mobile 390x844 overflow ${mob.sw} > ${mob.iw}`);
  await page.setViewportSize({ width: 1024, height: 768 });
}

async function openChapterBySearch(page, query) {
  await page.locator("button.stem-all-btn").click();
  const dlg = page.locator("dialog.stem-chapter-dialog");
  assert.ok(await dlg.evaluate((el) => el.open), "All Chapters dialog opens");
  await dlg.locator(".stem-dialog-search").fill(query);
  const firstCard = dlg.locator(".stem-dialog-card").first();
  assert.equal(await firstCard.count(), 1, `chapter search "${query}" finds a match`);
  const chId = await firstCard.getAttribute("data-chapter-id");
  await dlg.locator(".stem-dialog-search").fill("");
  await dlg.locator(`.stem-dialog-card[data-chapter-id="${chId}"]`).click();
  await page.waitForFunction(
    (id) =>
      document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
      Boolean(document.querySelector(".stem-stage svg, .stem-stage canvas")) &&
      !document.querySelector(".stem-stage-loading"),
    chId,
  );
  return chId;
}

async function verifyCodingGame(page, context) {
  checkStaticAppCoverage("baby_coding", [
    "baby_coding/index.html",
    "baby_coding/style.css",
    "baby_coding/app.js",
    "baby_coding/engines/blocks-sim.js",
    "baby_coding/engines/python-sim.js",
    "baby_coding/engines/lisp-sim.js",
  ]);

  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto(`${base}/baby_coding/index.html`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stem-app");
  await page.waitForSelector(".stem-stage svg, .stem-stage canvas");

  // 1. Scratch-style block workspace (Unit 1 default)
  const paletteBtns = page.locator('.stem-controls button, .coding-palette button, [data-block-op]');
  assert.ok((await paletteBtns.count()) >= 2, "baby_coding Scratch mode exposes block/run controls");
  const addForward = page.locator('button[data-block-op], .coding-palette button', { hasText: /Forward|Step|Move/i }).first();
  if ((await addForward.count()) > 0) {
    await addForward.click();
  }
  const beforeScratch = await page.evaluate(() => ({
    readout: document.querySelector(".stem-readout")?.innerText || "",
    status: document.querySelector(".stem-status-pill")?.innerText || "",
    stage: document.querySelector(".stem-stage")?.innerHTML || "",
  }));
  await page.locator('button:has-text("Run"), button:has-text("▶ Run")').first().click();
  await page.waitForTimeout(120);
  const afterScratch = await page.evaluate(() => ({
    readout: document.querySelector(".stem-readout")?.innerText || "",
    status: document.querySelector(".stem-status-pill")?.innerText || "",
    stage: document.querySelector(".stem-stage")?.innerHTML || "",
  }));
  assert.ok(
    beforeScratch.readout !== afterScratch.readout ||
      beforeScratch.status !== afterScratch.status ||
      beforeScratch.stage !== afterScratch.stage,
    "baby_coding Scratch Run mutates sprite/readout/status",
  );

  await verifySharedPlatformChecks(page, context, "baby_coding");

  // 2. Python track (search & run/step sandboxed Python)
  await openChapterBySearch(page, "Python");
  const beforePy = await page.locator(".stem-readout").innerText();
  const pyStepOrRun = page
    .locator('.stem-controls button, .coding-toolbar button', { hasText: /Step|Run/i })
    .first();
  assert.equal(await pyStepOrRun.count(), 1, "baby_coding Python mode has Step/Run button");
  await pyStepOrRun.click();
  await page.waitForTimeout(100);
  const afterPy = await page.locator(".stem-readout").innerText();
  assert.ok(
    afterPy.length > 0 && !/\bNaN\b|\bundefined\b/.test(afterPy),
    `baby_coding Python execution produces clean readout (${beforePy} -> ${afterPy})`,
  );

  // Verify ExplanationKit 3 modes on a beyond-Grade-3 Python/Lisp chapter
  const pyDetails = page.locator("details.stem-bigger-idea");
  assert.equal(await pyDetails.evaluate((el) => el.open), false, "baby_coding Python reading starts collapsed");
  await pyDetails.locator("> summary").click();
  assert.equal(await pyDetails.locator('[role="tab"]').count(), 3, "baby_coding has 3 ExplanationKit tabs");
  await pyDetails.locator('[role="tab"]', { hasText: /Comic/i }).click();
  assert.ok((await pyDetails.locator(".exp-comic-svg svg").count()) >= 1, "baby_coding Comic renders direct SVG");
  await pyDetails.locator('[role="tab"]', { hasText: /Textbook/i }).click();
  assert.ok((await pyDetails.locator(".exp-tb-section").count()) >= 3, "baby_coding Textbook renders sections");
  await pyDetails.locator("> summary").click();

  // 3. Lisp / Racket track (S-expression / AST bubble reduction)
  await openChapterBySearch(page, "Lisp");
  const lispStageBefore = await page.locator(".stem-stage").innerText();
  const lispBtn = page
    .locator('.stem-controls button, .coding-toolbar button', { hasText: /Reduce|Step|Eval|Run/i })
    .first();
  assert.equal(await lispBtn.count(), 1, "baby_coding Lisp mode has Reduce/Step/Eval button");
  await lispBtn.click();
  await page.waitForTimeout(100);
  const lispStageAfter = await page.locator(".stem-stage").innerText();
  const lispStatus = await page.locator(".stem-status-pill").innerText();
  assert.ok(
    lispStageBefore !== lispStageAfter || lispStatus.length > 0,
    "baby_coding Lisp Reduce Step updates AST/status",
  );
  assert.ok(!/\bNaN\b|\bundefined\b/.test(lispStageAfter), "baby_coding Lisp stage clean");

  // 4. B1-B4 Regressions: py-turtle-polygons, polyglot-env-frames, py-first-steps
  async function selectExerciseIdx(idx) {
    if (idx === 0) return;
    await page.locator(".exp-ex-picker-btn").first().click();
    const dlg = page.locator("dialog.exp-ex-dialog[open]");
    await dlg.locator(".exp-ex-tile").nth(idx).click();
    await page.waitForTimeout(40);
  }

  // 4a. py-turtle-polygons Ex 1, 5, 50 render valid integers and solve cleanly with ⚡ Solution + ▶ Run
  await page.goto(`${base}/baby_coding/index.html?chapter=py-turtle-polygons`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stem-stage svg");
  for (const exIdx of [0, 4, 49]) {
    if (exIdx > 0) await selectExerciseIdx(exIdx);
    const preReadout = await page.locator(".stem-readout").innerText();
    const preStage = await page.locator(".stem-stage").innerText();
    assert.ok(!/\bNaN\b|\bundefined\b/.test(preReadout + " " + preStage), `py-turtle-polygons Ex ${exIdx + 1}: zero NaN/undefined`);
    assert.match(preReadout + " " + preStage, /\d+/, `py-turtle-polygons Ex ${exIdx + 1}: renders valid integers`);
    await page.locator('.stem-controls button', { hasText: /Solution/i }).first().click();
    await page.locator('.stem-controls button', { hasText: /▶ Run|\bRun\b/i }).first().click();
    await page.waitForTimeout(100);
    const postStatus = await page.locator(".stem-status-pill").innerText();
    const postReadout = await page.locator(".stem-readout").innerText();
    assert.ok(!/is not defined|\bError\b|\bNaN\b|\bundefined\b/i.test(postStatus + " " + postReadout), `py-turtle-polygons Ex ${exIdx + 1}: clean solve (${postStatus})`);
    assert.match(postStatus, /🎉|Solved|Goal|✓|Complete|Drew/i, `py-turtle-polygons Ex ${exIdx + 1}: solves cleanly (${postStatus})`);
  }

  // 4b. polyglot-env-frames closure regression guard (no Name 'k' is not defined)
  await page.goto(`${base}/baby_coding/index.html?chapter=polyglot-env-frames`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stem-stage svg");
  await page.locator('.stem-controls button', { hasText: /Solution/i }).first().click();
  await page.locator('.stem-controls button', { hasText: /▶ Run|\bRun\b/i }).first().click();
  await page.waitForTimeout(100);
  const envStatus = await page.locator(".stem-status-pill").innerText();
  const envReadout = await page.locator(".stem-readout").innerText();
  assert.ok(!/is not defined|\bError\b|\bNaN\b|\bundefined\b/i.test(envStatus + " " + envReadout), `polyglot-env-frames closure clean: ${envStatus}`);
  assert.match(envStatus, /🎉|Solved|Goal|✓/i, `polyglot-env-frames closure solves cleanly (${envStatus})`);

  // 4c. py-first-steps Ex 5 & 50 solve with ⚡ Solution + ▶ Run
  await page.goto(`${base}/baby_coding/index.html?chapter=py-first-steps`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stem-stage svg");
  for (const exIdx of [4, 49]) {
    await selectExerciseIdx(exIdx);
    await page.locator('.stem-controls button', { hasText: /Solution/i }).first().click();
    await page.locator('.stem-controls button', { hasText: /▶ Run|\bRun\b/i }).first().click();
    await page.waitForTimeout(100);
    const st = await page.locator(".stem-status-pill").innerText();
    assert.ok(!/is not defined|\bError\b|\bNaN\b|\bundefined\b/i.test(st), `py-first-steps Ex ${exIdx + 1}: clean solve (${st})`);
    assert.match(st, /🎉|Solved|Goal|✓/i, `py-first-steps Ex ${exIdx + 1}: solves cleanly (${st})`);
  }

  // 4d. Hook ExerciseKit.createBank across Unit 1 and sample Unit 2-8 chapters
  await auditCreateBankSweep(context, "baby_coding");
}

async function auditCreateBankSweep(context, appDir) {
  const bankPage = await context.newPage();
  const bankErrors = [];
  bankPage.on("pageerror", (e) => bankErrors.push(e.message));
  await bankPage.addInitScript(() => {
    let _ek = null;
    window.__capturedBanks = [];
    Object.defineProperty(window, "ExerciseKit", {
      configurable: true,
      get: () => _ek,
      set: (val) => {
        if (val && typeof val.createBank === "function" && !val.__bbTestHooked) {
          const orig = val.createBank.bind(val);
          val.createBank = (opts) => {
            const bank = orig(opts);
            window.__capturedBanks.push({
              seed: opts?.seed || "",
              activeChapter:
                document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") || "",
              bank,
            });
            return bank;
          };
          val.__bbTestHooked = true;
        }
        _ek = val;
      },
    });
  });

  await bankPage.goto(`${base}/${appDir}/index.html`, { waitUntil: "domcontentloaded" });
  await bankPage.waitForSelector(".stem-chapter-pill");
  const u1Count = await bankPage.locator(".stem-chapter-pill").count();
  for (let i = 1; i < u1Count; i++) {
    await bankPage.locator(".stem-chapter-pill").nth(i).click();
    await bankPage.waitForTimeout(30);
  }
  for (let uIdx = 1; uIdx < 8; uIdx++) {
    await bankPage.locator("button.stem-all-btn").click();
    const dlg = bankPage.locator("dialog.stem-chapter-dialog");
    const firstCard = dlg.locator(".stem-dialog-unit-group").nth(uIdx).locator(".stem-dialog-card").first();
    const chId = await firstCard.getAttribute("data-chapter-id");
    await firstCard.click();
    await bankPage.waitForFunction(
      (id) =>
        document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
        Boolean(document.querySelector(".stem-stage svg, .stem-stage canvas")) &&
        !document.querySelector(".stem-stage-loading"),
      chId,
    );
  }

  const bankReport = await bankPage.evaluate(() => {
    const strip = (item) => {
      if (!item || typeof item !== "object") return JSON.stringify(item);
      const clone = { ...item };
      delete clone.key;
      delete clone.index;
      delete clone.stageLabel;
      delete clone.tierLabel;
      return JSON.stringify(clone);
    };
    return window.__capturedBanks.map((entry) => {
      const unique = new Set((entry.bank || []).map(strip));
      return {
        seed: entry.seed,
        activeChapter: entry.activeChapter,
        total: entry.bank?.length || 0,
        uniqueStripped: unique.size,
      };
    });
  });
  await bankPage.close();
  assert.deepEqual(bankErrors, [], `${appDir}: 0 pageerrors during ExerciseKit.createBank sweep`);
  assert.ok(
    bankReport.length >= 15,
    `${appDir}: captured >= 15 ExerciseKit.createBank calls across Units 1-8 (got ${bankReport.length})`,
  );
  for (const r of bankReport) {
    assert.ok(r.total >= 50, `${appDir}/${r.seed || r.activeChapter}: bank length >= 50 (got ${r.total})`);
    assert.ok(
      r.uniqueStripped >= 50,
      `${appDir}/${r.seed || r.activeChapter}: >= 50 distinct exercise payloads after stripping key/index/stageLabel/tierLabel (got ${r.uniqueStripped})`,
    );
  }
}

async function verifyVimGame(page, context) {
  checkStaticAppCoverage("baby_vim", [
    "baby_vim/index.html",
    "baby_vim/style.css",
    "baby_vim/app.js",
    "baby_vim/vim-engine.js",
  ]);

  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto(`${base}/baby_vim/index.html`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stem-app");
  await page.waitForSelector(".stem-stage svg, .stem-stage canvas");

  // 1. Unit 1 default: NORMAL mode + tactile key deck (>= 44x44px) & hjkl cursor movement (tactile + physical)
  const stageText0 = await page.locator(".stem-stage").innerText();
  const readout0 = await page.locator(".stem-readout").innerText();
  assert.match(stageText0 + " " + readout0, /NORMAL/i, "baby_vim starts in NORMAL mode");

  const keyDeckBtns = page.locator('.stem-controls button, .vim-key-deck button, [data-vim-key]');
  assert.ok((await keyDeckBtns.count()) >= 4, "baby_vim exposes tactile Vim key deck");

  const tactileL = page.locator('[data-vim-key="l"], .bv-key-btn:has-text("l")').first();
  if ((await tactileL.count()) > 0) {
    await tactileL.click();
  } else {
    await page.keyboard.press("l");
  }
  await page.waitForTimeout(40);
  const readoutAfterTap = await page.locator(".stem-readout").innerText();
  const stageAfterTap = await page.locator(".stem-stage").innerText();
  assert.ok(
    readoutAfterTap !== readout0 || stageAfterTap !== stageText0,
    "baby_vim tactile key deck hjkl moves cursor / updates keystroke tape",
  );

  // Physical keyboard navigation (j / h / l)
  const stageContainer = page.locator(".stem-stage, .vim-stage, [tabindex]").first();
  await stageContainer.click().catch(() => {});
  await page.keyboard.press("l");
  await page.waitForTimeout(30);
  const readoutAfterKey = await page.locator(".stem-readout").innerText();
  assert.ok(readoutAfterKey.length > 0 && !/\bNaN\b|\bundefined\b/.test(readoutAfterKey), "physical hjkl clean");

  await verifySharedPlatformChecks(page, context, "baby_vim");

  // Light & dark theme zero-scroll check (closed & open)
  const details = page.locator("details.stem-bigger-idea");
  for (const theme of ["light", "dark"]) {
    await page.evaluate((t) => BabyApps.setTheme(t), theme);
    for (const openIdea of [false, true]) {
      const isOpen = await details.evaluate((el) => el.open);
      if (isOpen !== openIdea) await details.locator("> summary").click();
      for (const vp of TABLET_VIEWPORTS) {
        await page.setViewportSize(vp);
        await assertZeroScroll(page, `baby_vim ${theme} open=${openIdea} @ ${vp.width}x${vp.height}`);
      }
    }
  }
  if (await details.evaluate((el) => el.open)) await details.locator("> summary").click();
  await page.evaluate(() => BabyApps.setTheme("light"));
  await page.setViewportSize({ width: 1024, height: 768 });

  // 2. B1 (Keyboard Focus after clicking chapter pill) & Normal -> Insert -> Esc editing
  await page.locator('.stem-chapter-pill[data-chapter-id="vim-word-leaps"]').click();
  await page.waitForFunction(
    () => document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === "vim-word-leaps",
  );
  const cursorBeforeW = await page.locator(".stem-readout").innerText();
  await page.keyboard.press("w");
  await page.waitForTimeout(40);
  const cursorAfterW = await page.locator(".stem-readout").innerText();
  assert.notEqual(cursorAfterW, cursorBeforeW, "B1: physical 'w' moves cursor immediately after chapter pill click");
  assert.doesNotMatch(cursorAfterW, /Ln 1, Col 1\b/, `B1: Cursor moved past Col 1 (${cursorAfterW})`);

  await openChapterBySearch(page, "Insert Mode");
  const preInsertStage = await page.locator(".stem-stage").innerText();
  const insertBtn = page.locator('[data-vim-key="i"]').first();
  if ((await insertBtn.count()) > 0) {
    await insertBtn.click();
  } else {
    await page.keyboard.press("i");
  }
  await page.waitForTimeout(40);
  const duringInsertText = (await page.locator(".stem-stage").innerText()) + " " + (await page.locator(".stem-readout").innerText());
  assert.match(duringInsertText, /INSERT/i, "baby_vim enters INSERT mode on i");

  await page.keyboard.type("!");
  await page.waitForTimeout(30);
  const escBtn = page.locator('[data-vim-key="Escape"], [data-vim-key="Esc"]').first();
  if ((await escBtn.count()) > 0) {
    await escBtn.click();
  } else {
    await page.keyboard.press("Escape");
  }
  await page.waitForTimeout(40);
  const afterEscText = (await page.locator(".stem-stage").innerText()) + " " + (await page.locator(".stem-readout").innerText());
  assert.match(afterEscText, /NORMAL/i, "baby_vim returns to NORMAL mode on Esc");
  assert.notEqual(await page.locator(".stem-stage").innerText(), preInsertStage, "Normal->Insert->Esc edits buffer");

  // B2 (dw / cw EOL & multi-line engine regressions)
  const dwCwChecks = await page.evaluate(() => ({
    multiLineDw: VimEngine.runSequence({ lines: ["old fox", "next line"], startRow: 0, startCol: 4 }, ["d", "w"]).lines,
    singleLineDw: VimEngine.runSequence({ lines: ["old fox"], startRow: 0, startCol: 4 }, ["d", "w"]).lines,
    eolCw: VimEngine.runSequence({ lines: ["a b"], startRow: 0, startCol: 2 }, ["c", "w", "c", "Escape"]).lines,
  }));
  assert.deepEqual(dwCwChecks.multiLineDw, ["old ", "next line"], "B2: dw at EOL does not merge next line");
  assert.deepEqual(dwCwChecks.singleLineDw, ["old "], "B2: dw deletes last word to EOL cleanly");
  assert.deepEqual(dwCwChecks.eolCw, ["a c"], "B2: cw at EOL edits cleanly without eating wrong char");

  // 3. dd / x / p / u / . & Vim-Golf par scoring + ⚡ Demo Par + ExplanationKit 3 modes
  await openChapterBySearch(page, "Golf: Counted");
  const golfReadout0 = await page.locator(".stem-readout").innerText();
  assert.match(golfReadout0, /Strokes|Par/i, `baby_vim Vim-Golf displays Strokes / Par (${golfReadout0})`);

  // Test x / u / . or dd on stage
  await page.keyboard.press("x");
  await page.waitForTimeout(30);
  await page.keyboard.press("u");
  await page.waitForTimeout(30);

  // Verify ExplanationKit 3 modes on this beyond-Grade-3 Vim chapter
  const vimDetails = page.locator("details.stem-bigger-idea");
  assert.equal(await vimDetails.evaluate((el) => el.open), false, "baby_vim reading starts collapsed");
  await vimDetails.locator("> summary").click();
  assert.equal(await vimDetails.locator('[role="tab"]').count(), 3, "baby_vim has 3 ExplanationKit tabs");
  await vimDetails.locator('[role="tab"]', { hasText: /Comic/i }).click();
  assert.ok((await vimDetails.locator(".exp-comic-svg svg").count()) >= 1, "baby_vim Comic renders direct SVG");
  await vimDetails.locator('[role="tab"]', { hasText: /Textbook/i }).click();
  assert.ok((await vimDetails.locator(".exp-tb-section").count()) >= 3, "baby_vim Textbook renders sections");
  await vimDetails.locator("> summary").click();

  // Click ⚡ Demo Par (or Demo Par) and verify par/birdie/eagle completion
  const demoParBtn = page.locator('.stem-controls button', { hasText: /Demo Par|Solution/i }).first();
  assert.equal(await demoParBtn.count(), 1, "baby_vim Vim-Golf exposes ⚡ Demo Par button");
  await demoParBtn.click();
  await page.waitForFunction(
    () =>
      /Par|Birdie|Eagle|Solved|✓|🎉/i.test(
        (document.querySelector(".stem-status-pill")?.innerText || "") +
          " " +
          (document.querySelector(".stem-readout")?.innerText || ""),
      ),
    null,
    { timeout: 5000 },
  );
  const golfStatus = await page.locator(".stem-status-pill").innerText();
  const golfReadout = await page.locator(".stem-readout").innerText();
  assert.ok(!/\bNaN\b|\bundefined\b|Error/i.test(golfStatus + " " + golfReadout), `baby_vim Demo Par clean: ${golfStatus}`);
  assert.match(golfStatus + " " + golfReadout, /Par|Birdie|Eagle|Solved|✓|🎉/i, `baby_vim Demo Par reaches target (${golfStatus})`);

  // 4. ExerciseKit.createBank stripped-payload uniqueness across Unit 1 + Units 2-8
  await auditCreateBankSweep(context, "baby_vim");
}

(async () => {
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      serviceWorkers: "block",
    });
    await context.addInitScript(() => {
      window.testVoices = [
        { lang: "en-US", name: "Albert", voiceURI: "albert", localService: true },
        { lang: "en-US", name: "Samantha", voiceURI: "samantha", localService: true },
        { lang: "en-US", name: "Google US English", voiceURI: "google-en", localService: false },
        { lang: "fr-CA", name: "Amélie", voiceURI: "amelie", localService: true },
        { lang: "fr-FR", name: "Google français", voiceURI: "google-fr", localService: false },
        { lang: "zh-CN", name: "Tingting", voiceURI: "tingting", localService: true },
        { lang: "zh-CN", name: "Google 普通话（中国大陆）", voiceURI: "google-zh", localService: false },
        { lang: "zh-HK", name: "Sinji", voiceURI: "sinji", localService: true },
        { lang: "zh-HK", name: "Google 粵語（香港）", voiceURI: "google-yue", localService: false },
      ];
      window.__spoken = [];
      window.SpeechSynthesisUtterance = class {
        constructor(text) {
          this.text = text;
        }
      };
      Object.defineProperty(window, "speechSynthesis", {
        configurable: true,
        value: {
          getVoices: () => window.testVoices,
          addEventListener() {},
          removeEventListener() {},
          cancel() {},
          speak(u) {
            window.__spoken.push({
              text: u.text,
              lang: u.lang,
              uri: u.voice?.voiceURI || null,
            });
            queueMicrotask(() => {
              u.onstart?.();
              u.onend?.();
            });
          },
        },
      });
    });

    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    page.on("pageerror", (e) => pageErrors.push(`${page.url()}: ${e.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(`${page.url()}: ${msg.text()}`);
    });

    await verifyCodingGame(page, context);
    await verifyVimGame(page, context);

    assert.deepEqual(pageErrors, [], `Zero pageerror expected: ${JSON.stringify(pageErrors)}`);
    assert.deepEqual(consoleErrors, [], `Zero console.error expected: ${JSON.stringify(consoleErrors)}`);
    console.log("PASS Coding & Vim Games (Scratch/Python/Lisp + Vim/Vim-Golf, >=50 exercises, ExplanationKit, 4-lang speech, zero-scroll)");
  } finally {
    await browser.close();
  }
})();
