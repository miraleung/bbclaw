/* Black-box Playwright verification for Milestone M2 (R2 & R3 Platform):
 * - ExplanationKit on beyond-Grade-3 StemStudio & /play/ games (collapsed on load,
 *   Summary / direct-illustration multi-page Comic / Textbook tabs, Swapper,
 *   Expand dialog, explicit SVG <text> fill, zero-scroll at 1024x768 / 800x600 /
 *   768x1024 closed & open in light & dark themes, mobile 390x844 fit).
 * - ExerciseKit deterministic 50-exercise bank, >= 44x44px stepper, 1..50 picker,
 *   solved persistence, and extensible M5-M8 per-app >= 50 exercise sweep harness.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");

const base = process.env.BABY_APPS_URL || "http://127.0.0.1:8000";
const BANNED_EMOJIS = ["🛝", "🪄", "🫀", "🪞", "🛞", "🫶", "🪨", "🪙", "🪜", "🪟", "🪣", "🫧"];
const TABLET_VIEWPORTS = [
  { width: 1024, height: 768 },
  { width: 800, height: 600 },
  { width: 768, height: 1024 },
];

const STEM_TARGETS = [
  {
    id: "circuits",
    url: "/baby_circuits/index.html?chapter=ohms-divider",
    domainTerms: [/Ω|V|I|R|volt|ohm|divide/i],
  },
  {
    id: "survival",
    url: "/baby_survival/index.html?chapter=shelter-loft",
    domainTerms: [/air|loft|heat|shelter|r-value|snow|warm/i],
  },
  {
    id: "algebra",
    url: "/baby_algebra/index.html?chapter=systems-intersection",
    domainTerms: [/x|y|line|cross|intersect|solve/i],
  },
  {
    id: "rl",
    url: "/baby_rl/index.html?chapter=mdp-discount",
    domainTerms: [/V\(|γ|reward|state|bellman|discount|mdp/i],
    forbiddenComicTerms: [/Calculus|∫\s*dx|Kirchhoff|\bKCL\b|Membrane/i],
  },
  {
    id: "calculus-secant",
    url: "/baby_calculus/index.html?chapter=secant-tangent-limit",
    domainTerms: [/secant|tangent|Δx|slope/i],
    forbiddenComicTerms: [/F\(x\)\s*↔\s*f\(x\)\s*=\s*F'\(x\)/i],
  },
];

const PLAY_TARGETS = [
  {
    id: "biology-dna",
    url: "/play/index.html?app=biology",
    chapterText: "DNA to mRNA codon translator",
    requireMultiPage: true,
    domainTerms: [/\bA\b/, /\bU\b/, /\bT\b/, /mRNA|Codon|DNA/i],
  },
  {
    id: "algorithms-huffman",
    url: "/play/index.html?app=algorithms",
    chapterText: "Huffman",
    requireMultiPage: false,
    domainTerms: [/[A-Za-z0-9]/],
    forbiddenComicTerms: [/Calculus|∫\s*dx|Kirchhoff|\bKCL\b|Membrane/i],
  },
  {
    id: "distributed-vector-clocks",
    url: "/play/index.html?app=distributed",
    chapterText: "Vector clocks",
    requireMultiPage: false,
    domainTerms: [/[A-Za-z0-9]/],
    forbiddenComicTerms: [/Calculus|∫\s*dx|Kirchhoff|\bKCL\b|Membrane/i],
  },
  {
    id: "computers",
    url: "/play/index.html?app=computers",
    chapterText: null,
    requireMultiPage: false,
    domainTerms: [/[A-Za-z0-9]/],
    forbiddenComicTerms: [/Calculus|∫\s*dx|Kirchhoff|\bKCL\b|Membrane/i],
  },
  {
    id: "systems",
    url: "/play/index.html?app=systems",
    chapterText: null,
    requireMultiPage: false,
    domainTerms: [/[A-Za-z0-9]/],
    forbiddenComicTerms: [/Calculus|∫\s*dx|Kirchhoff|\bKCL\b|Membrane/i],
  },
];

// M5-A Standalone Custom Apps
const M5A_STANDALONE_TARGETS = [
  {
    id: "baby_editor",
    url: "/baby_editor/index.html",
    coreSelector: "#editor",
    hasExplanation: false,
  },
  {
    id: "baby_music",
    url: "/baby_music/index.html",
    coreSelector: ".piano-key",
    hasExplanation: true,
  },
  {
    id: "baby_translate",
    url: "/baby_translate/index.html",
    coreSelector: "#translationInput",
    hasExplanation: false,
  },
  {
    id: "baby_camera",
    url: "/baby_camera/index.html",
    coreSelector: "#recognizedText",
    hasExplanation: false,
  },
  {
    id: "baby_reader",
    url: "/baby_reader/index.html",
    coreSelector: ".shelf, .reader-book, .book-card, article",
    hasExplanation: false,
  },
  {
    id: "baby_programming",
    url: "/baby_programming/index.html",
    coreSelector: ".code-block, #robotSpeed",
    hasExplanation: true,
  },
];

// M5-B /play/ 6 Hands + Core Engines (labs, mastery-labs, cs-engines, stem-humanities-engines)
const M5B_PLAY_TARGETS = [
  { id: "hands-drawing", url: "/play/index.html?app=drawing", beyondGrade3: false },
  { id: "hands-clock", url: "/play/index.html?app=clock", beyondGrade3: false },
  { id: "hands-alphabet", url: "/play/index.html?app=alphabet", beyondGrade3: false },
  { id: "hands-hanzi", url: "/play/index.html?app=hanzi", beyondGrade3: false },
  { id: "hands-mandarin", url: "/play/index.html?app=mandarin", beyondGrade3: false },
  { id: "hands-bricks", url: "/play/index.html?app=bricks", beyondGrade3: false },
  {
    id: "m5b-biology-dna",
    url: "/play/index.html?app=biology",
    chapterText: "DNA to mRNA codon translator",
    beyondGrade3: true,
  },
  {
    id: "m5b-computers",
    url: "/play/index.html?app=computers",
    beyondGrade3: true,
  },
  {
    id: "m5b-algorithms",
    url: "/play/index.html?app=algorithms",
    chapterText: "Huffman",
    beyondGrade3: true,
  },
  {
    id: "m5b-medicine",
    url: "/play/index.html?app=medicine",
    beyondGrade3: true,
  },
  {
    id: "m5b-music-theory",
    url: "/play/index.html?app=music_theory",
    beyondGrade3: true,
  },
];

// M6-M8 milestones append additional >= 50 exercise targets here.
const EXERCISE_SWEEP_TARGETS = [];

function checkStaticM2Coverage() {
  const swRaw = fs.readFileSync("sw.js", "utf8");
  for (const required of [
    "./assets/explanation-kit.css",
    "./assets/explanation-kit.js",
    "./assets/exercise-kit.js",
  ]) {
    assert.ok(swRaw.includes(required), `sw.js CORE includes ${required}`);
  }

  for (const file of [
    "assets/explanation-kit.js",
    "assets/explanation-kit.css",
    "assets/exercise-kit.js",
  ]) {
    assert.ok(fs.existsSync(file), `M2 platform asset exists: ${file}`);
    const raw = fs.readFileSync(file, "utf8");
    for (const bad of BANNED_EMOJIS) {
      assert.ok(!raw.includes(bad), `${file} must not contain banned emoji ${bad}`);
    }
  }

  const playHtml = fs.readFileSync("play/index.html", "utf8");
  for (const asset of ["explanation-kit.css", "explanation-kit.js", "exercise-kit.js"]) {
    assert.ok(playHtml.includes(asset), `play/index.html loads ${asset}`);
  }

  const stemAppDirs = fs
    .readdirSync(".")
    .filter((d) => d.startsWith("baby_") && fs.existsSync(`${d}/index.html`))
    .filter((d) => fs.readFileSync(`${d}/index.html`, "utf8").includes("stem-studio.js"));
  assert.ok(stemAppDirs.length >= 26, `expected >= 26 StemStudio index.html files (found ${stemAppDirs.length})`);
  for (const dir of stemAppDirs) {
    const html = fs.readFileSync(`${dir}/index.html`, "utf8");
    for (const asset of ["explanation-kit.css", "explanation-kit.js", "exercise-kit.js"]) {
      assert.ok(html.includes(asset), `${dir}/index.html loads ${asset}`);
    }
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

async function verifyExplanationDrawer(page, target, detailsSelector) {
  const details = page.locator(detailsSelector);
  assert.equal(await details.count(), 1, `${target.id}: ${detailsSelector} exists`);
  assert.equal(
    await details.evaluate((el) => el.open),
    false,
    `${target.id}: ${detailsSelector} starts collapsed (open=false)`,
  );

  // Verify closed zero-scroll across tablet viewports first
  for (const vp of TABLET_VIEWPORTS) {
    await page.setViewportSize(vp);
    await assertZeroScroll(page, `${target.id} closed @ ${vp.width}x${vp.height}`);
  }
  await page.setViewportSize({ width: 1024, height: 768 });

  // Open reading drawer
  await details.locator("> summary").click();
  assert.equal(await details.evaluate((el) => el.open), true, `${target.id}: drawer opens`);

  // Verify 3 tabs (Summary, Comic, Textbook) and >= 44x44px touch targets
  const tablist = details.locator('[role="tablist"]').first();
  assert.equal(await tablist.count(), 1, `${target.id}: [role="tablist"] present`);
  const tabs = tablist.locator('[role="tab"]');
  assert.equal(await tabs.count(), 3, `${target.id}: 3 explanation tabs`);

  const summaryTab = tabs.filter({ hasText: /Summary/i }).first();
  const comicTab = tabs.filter({ hasText: /Comic/i }).first();
  const textbookTab = tabs.filter({ hasText: /Textbook/i }).first();
  assert.equal(await summaryTab.count(), 1, `${target.id}: Summary tab present`);
  assert.equal(await comicTab.count(), 1, `${target.id}: Comic tab present`);
  assert.equal(await textbookTab.count(), 1, `${target.id}: Textbook tab present`);

  const tabTouchIssues = await details.evaluate((root) => {
    const bad = [];
    for (const btn of root.querySelectorAll('[role="tab"], button')) {
      if (!btn.offsetParent) continue;
      const r = btn.getBoundingClientRect();
      if (r.width < 43.5 || r.height < 43.5) {
        bad.push({ label: btn.innerText.trim() || btn.getAttribute("aria-label"), w: r.width, h: r.height });
      }
    }
    return bad;
  });
  assert.deepEqual(
    tabTouchIssues,
    [],
    `${target.id}: reading header buttons >= 44x44px: ${JSON.stringify(tabTouchIssues)}`,
  );

  // 1) Summary mode
  if (detailsSelector.includes("stem-bigger-idea")) {
    const stemSummary = details.locator(".stem-idea-summary");
    assert.ok((await stemSummary.innerText()).trim().length > 10, `${target.id}: .stem-idea-summary non-empty`);
  }
  const summaryText = (await details.innerText()).trim();
  assert.ok(summaryText.length > 30 && !/\bNaN\b|\bundefined\b/.test(summaryText), `${target.id}: Summary text clean`);

  // 2) Swapping between Summary and Comic via Swap button + Comic tab
  const swapBtn = details.locator("button", { hasText: /Swap/i }).first();
  assert.equal(await swapBtn.count(), 1, `${target.id}: ⇄ Swap button present`);
  await swapBtn.click();
  assert.equal(
    await comicTab.getAttribute("aria-selected"),
    "true",
    `${target.id}: ⇄ Swap switches Summary -> Comic`,
  );
  await swapBtn.click();
  assert.equal(
    await summaryTab.getAttribute("aria-selected"),
    "true",
    `${target.id}: ⇄ Swap switches Comic -> Summary`,
  );
  await comicTab.click();
  assert.equal(await comicTab.getAttribute("aria-selected"), "true", `${target.id}: Comic tab activates`);

  // Multi-page comic check + direct-illustration SVG validation across pages
  const pageTexts = [];
  const collectComicPageInfo = async () =>
    details.evaluate(() => {
      const svgs = [...document.querySelectorAll(".exp-comic-panel svg, .exp-comic-svg svg, .exp-panel-comic svg")].filter(
        (s) => s.closest("details") && !s.closest("[hidden]") && s.getBoundingClientRect().width > 0,
      );
      const allText = [
        ...svgs.map((s) => s.textContent || ""),
        ...[...document.querySelectorAll(".exp-comic-panel")]
          .filter((p) => p.closest("details") && !p.closest("[hidden]"))
          .map((p) => p.textContent || ""),
      ].join(" ");
      const missingFill = [];
      const badBoxes = [];
      for (const s of svgs) {
        const vb = s.getAttribute("viewBox");
        if (!vb) badBoxes.push("missing viewBox");
        const r = s.getBoundingClientRect();
        if (r.width < 60 || r.height < 40) badBoxes.push(`tiny svg ${r.width}x${r.height}`);
        for (const t of s.querySelectorAll("text")) {
          if (!t.getAttribute("fill")) missingFill.push(t.textContent);
        }
      }
      const pageLabel =
        document.querySelector(".exp-page-indicator, .exp-comic-page-label, .exp-page-status")?.textContent?.trim() || "";
      return { svgCount: svgs.length, allText, missingFill, badBoxes, pageLabel };
    });

  const page1Info = await collectComicPageInfo();
  assert.ok(page1Info.svgCount >= 1, `${target.id}: Comic renders >= 1 direct-illustration SVG`);
  assert.deepEqual(page1Info.missingFill, [], `${target.id}: Comic SVG <text> all have explicit fill`);
  assert.deepEqual(page1Info.badBoxes, [], `${target.id}: Comic SVGs have valid viewBox & visible size`);
  pageTexts.push(page1Info.allText);

  const nextPageBtn = details.locator("button", { hasText: /Next Page|Next/i }).first();
  const prevPageBtn = details.locator("button", { hasText: /Prev Page|Prev/i }).first();
  const pageMatch = page1Info.pageLabel.match(/(\d+)\s*\/\s*(\d+)/);
  const totalPages = pageMatch ? Number(pageMatch[2]) : 1;
  if (target.requireMultiPage) {
    assert.ok(totalPages >= 2, `${target.id}: flagship comic must have >= 2 pages (got "${page1Info.pageLabel}")`);
  }
  if (totalPages >= 2 && (await nextPageBtn.count()) > 0 && (await nextPageBtn.isVisible())) {
    await nextPageBtn.click();
    const page2Info = await collectComicPageInfo();
    assert.ok(page2Info.svgCount >= 1, `${target.id}: Comic page 2 renders SVGs`);
    assert.deepEqual(page2Info.missingFill, [], `${target.id}: Comic page 2 SVG <text> explicit fill`);
    pageTexts.push(page2Info.allText);
    if (totalPages >= 3 && (await nextPageBtn.isEnabled())) {
      await nextPageBtn.click();
      const page3Info = await collectComicPageInfo();
      pageTexts.push(page3Info.allText);
    }
    await prevPageBtn.click();
  }

  const combinedComicText = pageTexts.join(" ");
  assert.ok(
    !/Input state|Resulting state/i.test(combinedComicText),
    `${target.id}: Comic SVG must not contain generic placeholder text ("Input state" / "Resulting state"): ${combinedComicText.slice(0, 200)}`,
  );
  for (const pat of target.domainTerms || []) {
    assert.match(combinedComicText, pat, `${target.id}: Comic SVG depicts domain label ${pat}`);
  }
  for (const badPat of target.forbiddenComicTerms || []) {
    assert.doesNotMatch(
      combinedComicText,
      badPat,
      `${target.id}: Comic SVG must not contain misclassified/wrong-concept text ${badPat}`,
    );
  }

  // 3) Textbook mode
  await textbookTab.click();
  assert.equal(await textbookTab.getAttribute("aria-selected"), "true", `${target.id}: Textbook tab activates`);
  const tbInfo = await details.evaluate((root) => {
    const headings = [...root.querySelectorAll(".exp-textbook-section h4, .exp-textbook-section h3, .exp-tb-heading")].map(
      (h) => h.textContent.trim(),
    );
    const bodyText = root.innerText.trim();
    return { headings, bodyText };
  });
  assert.ok(tbInfo.headings.length >= 3, `${target.id}: Textbook renders >= 3 structured sections (got ${tbInfo.headings.length})`);
  assert.ok(
    /Core Intuition|Intuition/i.test(tbInfo.bodyText) &&
      /Worked Example|Example/i.test(tbInfo.bodyText) &&
      /Formal Rule|Rule|Notation/i.test(tbInfo.bodyText),
    `${target.id}: Textbook covers Core Intuition, Worked Example, and Formal Rule`,
  );

  // 4) Expand full-screen <dialog>
  const expandBtn = details
    .locator('button.exp-expand-btn, button[aria-label*="Expand" i], button:has-text("Expand")')
    .first();
  assert.equal(await expandBtn.count(), 1, `${target.id}: 🔍 Expand button present`);
  await expandBtn.click();
  const fsDialog = page.locator("dialog.exp-fullscreen-dialog[open]");
  assert.equal(await fsDialog.count(), 1, `${target.id}: full-screen explanation <dialog> opens`);
  const closeFsBtn = fsDialog
    .locator('button.exp-fs-close, button[aria-label*="Close" i], button:has-text("Close")')
    .first();
  const closeBox = await closeFsBtn.boundingBox();
  assert.ok(closeBox && closeBox.width >= 43.5 && closeBox.height >= 43.5, `${target.id}: fullscreen Close >= 44x44px`);
  await closeFsBtn.click();
  assert.equal(await page.locator("dialog.exp-fullscreen-dialog[open]").count(), 0, `${target.id}: fullscreen dialog closes`);

  // 5) Zero-scroll open geometry across 1024x768, 800x600, 768x1024 in ALL 3 modes & light/dark themes
  for (const theme of ["light", "dark"]) {
    await page.evaluate((t) => BabyApps.setTheme(t), theme);
    for (const [modeName, tabLoc] of [
      ["Summary", summaryTab],
      ["Comic", comicTab],
      ["Textbook", textbookTab],
    ]) {
      await tabLoc.click();
      for (const vp of TABLET_VIEWPORTS) {
        await page.setViewportSize(vp);
        await assertZeroScroll(page, `${target.id} ${theme} open(${modeName}) @ ${vp.width}x${vp.height}`);
        if (theme === "light" && (vp.width === 800 || vp.width === 1024)) {
          const visiblePx = await details.evaluate((root) => {
            const panel = root.querySelector(".exp-panel:not([hidden])");
            const container =
              root.querySelector(".stem-bigger-idea-body, .play-bigger-idea-body, .exp-body-scroll") || root;
            if (!panel || !container) return -1;
            const pr = panel.getBoundingClientRect();
            const cr = container.getBoundingClientRect();
            const top = Math.max(pr.top, cr.top, 0);
            const bottom = Math.min(pr.bottom, cr.bottom, window.innerHeight);
            return Math.round((bottom - top) * 10) / 10;
          });
          assert.ok(
            visiblePx >= 40,
            `${target.id} open(${modeName}) @ ${vp.width}x${vp.height}: visible .exp-panel height ${visiblePx}px >= 40px`,
          );
        }
      }
    }
  }
  await page.evaluate(() => BabyApps.setTheme("light"));

  // Mobile 390x844 horizontal check
  await page.setViewportSize({ width: 390, height: 844 });
  const mob = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
  }));
  assert.ok(mob.sw <= mob.iw + 2, `${target.id} mobile 390x844 horizontal overflow: ${mob.sw} > ${mob.iw}`);
  await page.setViewportSize({ width: 1024, height: 768 });

  // Collapse back cleanly
  await details.locator("> summary").click();
  assert.equal(await details.evaluate((el) => el.open), false, `${target.id}: drawer closes cleanly`);
}

async function verifyExerciseKitContract(page) {
  await page.goto(`${base}/baby_circuits/index.html`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".stem-app");

  // 1) ExerciseKit.createBank deterministic 50-exercise contract
  const bankCheck = await page.evaluate(() => {
    if (!window.ExerciseKit) return { missing: true };
    const makeExercise = (i) => ({
      id: `ex-${i}`,
      title: i === 0 ? "Canonical Starter" : `Challenge ${i + 1}`,
      target: i === 0 ? 5 : 5 + i * 3,
      signature: `sig-${i === 0 ? 5 : 5 + i * 3}`,
    });
    const bank1 = ExerciseKit.createBank({ seed: "m2-check", count: 50, makeExercise });
    const bank2 = ExerciseKit.createBank({ seed: "m2-check", count: 50, makeExercise });
    const sigs = new Set(bank1.map((e) => e.signature || e.id || JSON.stringify(e)));
    return {
      len: bank1.length,
      canonical0: bank1[0]?.title,
      uniqueCount: sigs.size,
      deterministic: JSON.stringify(bank1) === JSON.stringify(bank2),
    };
  });
  assert.equal(bankCheck.missing, undefined, "window.ExerciseKit is loaded");
  assert.equal(bankCheck.len, 50, "ExerciseKit.createBank produces 50 exercises");
  assert.equal(bankCheck.canonical0, "Canonical Starter", "index 0 is canonical default exercise");
  assert.equal(bankCheck.uniqueCount, 50, "all 50 exercises are distinct");
  assert.equal(bankCheck.deterministic, true, "ExerciseKit.createBank is deterministic for identical seed");

  // 2) ExerciseKit.mountStepper interactive controls (>= 44x44px, 1..50 picker, solved persistence)
  await page.evaluate(() => {
    localStorage.removeItem("babyApps_exSolved_m2test_ch1");
    const host = document.createElement("div");
    host.id = "m2-stepper-test-host";
    host.style.cssText = "position:fixed;bottom:8px;left:8px;z-index:9999;background:#fff;padding:8px;border-radius:12px";
    document.body.append(host);
    window.__stepperEvents = [];
    window.__stepperCtrl = ExerciseKit.mountStepper(host, {
      storageKey: "m2test_ch1",
      total: 50,
      current: 0,
      labelPrefix: "Ex",
      onSelect: (idx) => {
        window.__stepperEvents.push(idx);
      },
    });
  });

  const host = page.locator("#m2-stepper-test-host");
  const stepperButtons = host.locator("button");
  const btnCount = await stepperButtons.count();
  assert.ok(btnCount >= 4, `mountStepper renders >= 4 controls (got ${btnCount})`);

  const touchBad = await host.evaluate((el) => {
    const out = [];
    for (const b of el.querySelectorAll("button")) {
      const r = b.getBoundingClientRect();
      if (r.width < 43.5 || r.height < 43.5) {
        out.push({ text: b.innerText.trim(), w: r.width, h: r.height });
      }
    }
    return out;
  });
  assert.deepEqual(touchBad, [], `ExerciseKit stepper controls >= 44x44px: ${JSON.stringify(touchBad)}`);

  const pickerTrigger = host.locator("button", { hasText: /1\s*\/\s*50/ }).first();
  assert.equal(await pickerTrigger.count(), 1, "stepper shows Ex 1 / 50 initially");

  await host.locator('button[aria-label*="Next" i], button:has-text("▶")').first().click();
  assert.match(await host.innerText(), /2\s*\/\s*50/, "Next advances stepper to 2 / 50");
  await host.locator('button[aria-label*="Prev" i], button:has-text("◀")').first().click();
  assert.match(await host.innerText(), /1\s*\/\s*50/, "Prev returns stepper to 1 / 50");

  await host.locator('button[aria-label*="Random" i], button:has-text("🎲")').first().click();
  const afterRandText = await host.innerText();
  assert.match(afterRandText, /\b([1-9]|[1-4]\d|50)\s*\/\s*50\b/, `Random picks valid 1..50 index: ${afterRandText}`);

  // Open 1..50 picker dialog, choose 50, mark solved, verify persistence across remount
  await host.locator("button", { hasText: /\/\s*50/ }).first().click();
  const pickerDialog = page.locator("dialog.exp-ex-dialog[open]");
  assert.equal(await pickerDialog.count(), 1, "1..50 exercise picker opens");
  assert.equal(await pickerDialog.locator(".exp-ex-tile").count(), 50, "picker lists 50 exercises");
  await pickerDialog.locator(".exp-ex-tile").nth(49).click();
  assert.match(await host.innerText(), /50\s*\/\s*50/, "picker selects exercise 50 / 50");

  await page.evaluate(() => {
    ExerciseKit.markSolved("m2test_ch1", 49);
    window.__stepperCtrl?.destroy?.();
    const hostEl = document.getElementById("m2-stepper-test-host");
    hostEl.replaceChildren();
    window.__stepperCtrl = ExerciseKit.mountStepper(hostEl, {
      storageKey: "m2test_ch1",
      total: 50,
      current: 49,
      labelPrefix: "Ex",
      onSelect: () => {},
    });
  });
  await host.locator("button", { hasText: /50\s*\/\s*50/ }).first().click();
  const solvedState = await page
    .locator("dialog.exp-ex-dialog[open] .exp-ex-tile")
    .nth(49)
    .evaluate((b) => b.classList.contains("is-solved") && b.textContent.includes("✓"));
  assert.equal(solvedState, true, "solved exercise 50 persists across remount");
  await page.evaluate(() => {
    window.__stepperCtrl?.destroy?.();
    localStorage.removeItem("babyApps_exSolved_m2test_ch1");
    document.getElementById("m2-stepper-test-host")?.remove();
  });
}

async function assertStepperFiftyDistinct(page, label, stateSelector) {
  const stepper = page.locator(".exp-ex-bar:visible, .stem-ex-bar:visible").first();
  assert.equal(await stepper.count(), 1, `${label}: ExerciseKit stepper visible`);
  const initText = await stepper.innerText();
  assert.match(initText, /\b1\s*\/\s*(5\d|[6-9]\d|\d{3,})\b/, `${label}: stepper starts at 1 / 50+ (got "${initText}")`);

  const touchBad = await stepper.evaluate((el) => {
    const out = [];
    for (const b of el.querySelectorAll("button")) {
      if (!b.offsetParent) continue;
      const r = b.getBoundingClientRect();
      if (r.width < 43.5 || r.height < 43.5) {
        out.push({ text: b.innerText.trim(), w: r.width, h: r.height });
      }
    }
    return out;
  });
  assert.deepEqual(touchBad, [], `${label}: stepper buttons >= 44x44px: ${JSON.stringify(touchBad)}`);

  const readState = () =>
    page.evaluate((sel) => {
      const el = document.querySelector(sel);
      return (el ? el.innerText : document.body.innerText).replace(/\s+/g, " ").trim();
    }, stateSelector);

  const s1 = await readState();
  assert.ok(!/\bNaN\b|\bundefined\b/.test(s1), `${label} Ex 1 clean of NaN/undefined`);

  await stepper.locator(".exp-ex-next, button:has-text('▶')").first().click();
  await page.waitForTimeout(40);
  const t2 = await stepper.innerText();
  assert.match(t2, /\b2\s*\/\s*(5\d|[6-9]\d|\d{3,})\b/, `${label}: Next advances to 2 / 50+`);
  const s2 = await readState();
  assert.ok(!/\bNaN\b|\bundefined\b/.test(s2), `${label} Ex 2 clean of NaN/undefined`);

  await stepper.locator(".exp-ex-picker-btn").first().click();
  const dlg = page.locator("dialog.exp-ex-dialog[open]");
  assert.equal(await dlg.count(), 1, `${label}: 50-exercise picker opens`);
  const tileCount = await dlg.locator(".exp-ex-tile").count();
  assert.ok(tileCount >= 50, `${label}: picker lists >= 50 exercises (got ${tileCount})`);
  await dlg.locator(".exp-ex-tile").nth(49).click();
  await page.waitForTimeout(40);
  const t50 = await stepper.innerText();
  assert.match(t50, /\b50\s*\/\s*(5\d|[6-9]\d|\d{3,})\b/, `${label}: picker selects 50 / 50+`);
  const s50 = await readState();
  assert.ok(!/\bNaN\b|\bundefined\b/.test(s50), `${label} Ex 50 clean of NaN/undefined`);
  assert.ok(
    new Set([s1, s2, s50]).size >= 2,
    `${label}: sampled exercises (1, 2, 50) update exercise prompt/state`,
  );

  // Restore Ex 1
  await stepper.locator(".exp-ex-picker-btn").first().click();
  await page.locator("dialog.exp-ex-dialog[open] .exp-ex-tile").nth(0).click();
  await page.waitForTimeout(30);
}

async function verifyM5StandaloneApps(page) {
  for (const target of M5A_STANDALONE_TARGETS) {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(`${base}${target.url}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(target.coreSelector);
    await assertStepperFiftyDistinct(page, target.id, "main");

    if (target.hasExplanation) {
      const expDetails = page
        .locator('details.exp-bigger-idea, details.stem-bigger-idea, details[class*="bigger-idea"]')
        .first();
      assert.equal(await expDetails.count(), 1, `${target.id}: ExplanationKit drawer exists`);
      assert.equal(await expDetails.evaluate((el) => el.open), false, `${target.id}: drawer starts collapsed`);
      await expDetails.locator("> summary").click();
      assert.equal(await expDetails.locator('[role="tab"]').count(), 3, `${target.id}: 3 explanation tabs`);
      await expDetails.locator('[role="tab"]', { hasText: /Comic/i }).click();
      assert.ok((await expDetails.locator(".exp-comic-svg svg").count()) >= 1, `${target.id}: Comic SVG renders`);
      await expDetails.locator('[role="tab"]', { hasText: /Textbook/i }).click();
      assert.ok((await expDetails.locator(".exp-tb-section").count()) >= 3, `${target.id}: Textbook sections render`);
      await expDetails.locator("> summary").click();
    }

    for (const vp of TABLET_VIEWPORTS) {
      await page.setViewportSize(vp);
      await assertZeroScroll(page, `${target.id} @ ${vp.width}x${vp.height}`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const mob = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
    }));
    assert.ok(mob.sw <= mob.iw + 2, `${target.id} 390x844 horizontal overflow: ${mob.sw} > ${mob.iw}`);
  }
}

async function verifyM5PlayTargets(page) {
  for (const target of M5B_PLAY_TARGETS) {
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(`${base}${target.url}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(".game-board");
    if (target.chapterText) {
      await page
        .locator('[role="tablist"][aria-label="Chapters"] [role="tab"]', { hasText: target.chapterText })
        .first()
        .click();
    } else if (target.beyondGrade3) {
      const beyondTab = page
        .locator('[role="tablist"][aria-label="Chapters"] [role="tab"]:not([data-tier="3-6"])')
        .first();
      if ((await beyondTab.count()) > 0 && (await beyondTab.isVisible())) {
        await beyondTab.click();
      }
    }

    await assertStepperFiftyDistinct(page, target.id, ".game-spread");

    if (target.beyondGrade3) {
      const details = page.locator("details.play-bigger-idea");
      assert.equal(await details.count(), 1, `${target.id}: details.play-bigger-idea exists`);
      assert.equal(await details.evaluate((el) => el.open), false, `${target.id}: starts collapsed`);
      await details.locator("> summary").click();
      assert.equal(await details.locator('[role="tab"]').count(), 3, `${target.id}: 3 ExplanationKit tabs`);
      await details.locator("button", { hasText: /Swap/i }).first().click();
      assert.ok((await details.locator(".exp-comic-svg svg").count()) >= 1, `${target.id}: Swap -> Comic SVG`);
      await details.locator('[role="tab"]', { hasText: /Textbook/i }).click();
      assert.ok((await details.locator(".exp-tb-section").count()) >= 3, `${target.id}: Textbook sections`);
      await details.locator("> summary").click();
    }

    for (const vp of TABLET_VIEWPORTS) {
      await page.setViewportSize(vp);
      await assertZeroScroll(page, `${target.id} @ ${vp.width}x${vp.height}`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    const mob = await page.evaluate(() => ({
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
    }));
    assert.ok(mob.sw <= mob.iw + 2, `${target.id} 390x844 horizontal overflow: ${mob.sw} > ${mob.iw}`);
  }
}

async function verifyExerciseSweepTargets(page) {
  await verifyM5StandaloneApps(page);
  await verifyM5PlayTargets(page);
  for (const target of EXERCISE_SWEEP_TARGETS) {
    await page.goto(`${base}${target.url}`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector(target.readySelector || ".stem-app, .game-board");
    const stepperText = await page.locator(".exp-ex-bar, .stem-ex-bar").first().innerText();
    assert.match(stepperText, /1\s*\/\s*(5\d|[6-9]\d|\d{3,})/, `${target.id}: >= 50 exercises mounted`);
  }
}

(async () => {
  checkStaticM2Coverage();
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      serviceWorkers: "block",
    });
    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    page.on("pageerror", (e) => pageErrors.push(`${page.url()}: ${e.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(`${page.url()}: ${msg.text()}`);
    });

    for (const target of STEM_TARGETS) {
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.goto(`${base}${target.url}`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector(".stem-app");
      await page.waitForSelector(".stem-stage svg, .stem-stage canvas");
      await verifyExplanationDrawer(page, target, "details.stem-bigger-idea");
    }

    for (const target of PLAY_TARGETS) {
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.goto(`${base}${target.url}`, { waitUntil: "domcontentloaded" });
      await page.waitForSelector(".game-board");
      if (target.chapterText) {
        await page
          .locator('[role="tablist"][aria-label="Chapters"] [role="tab"]', { hasText: target.chapterText })
          .first()
          .click();
      } else {
        const beyondTab = page
          .locator('[role="tablist"][aria-label="Chapters"] [role="tab"]:not([data-tier="3-6"])')
          .first();
        if ((await beyondTab.count()) > 0 && (await beyondTab.isVisible())) {
          await beyondTab.click();
        }
      }
      await verifyExplanationDrawer(page, target, "details.play-bigger-idea");
    }

    await verifyExerciseKitContract(page);
    await verifyExerciseSweepTargets(page);

    assert.deepEqual(pageErrors, [], `Zero pageerror expected: ${JSON.stringify(pageErrors)}`);
    assert.deepEqual(consoleErrors, [], `Zero console.error expected: ${JSON.stringify(consoleErrors)}`);
    console.log(
      `PASS ExplanationKit (${STEM_TARGETS.length} StemStudio + ${PLAY_TARGETS.length} /play/ apps) & ExerciseKit (50-exercise bank, stepper, picker, persistence)`,
    );
  } finally {
    await browser.close();
  }
})();
