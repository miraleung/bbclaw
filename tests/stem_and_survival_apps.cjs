/* Comprehensive black-box verification for the 7 new STEM/Survival apps,
 * Robot Workshop Robotics extension, home discovery, 4-language Chrome/offline
 * speech, zero-scroll viewports, optional reading, direct manipulation, and all
 * 96 chapters (12 x 8 subjects).
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");

const base = process.env.BABY_APPS_URL || "http://127.0.0.1:8000";

const NEW_APPS = [
  { id: "circuits", dir: "baby_circuits", title: "Circuit Studio", group: "Science", practice: "electricity", dragChapter: "ohms-divider" },
  { id: "electrical", dir: "baby_electrical", title: "Power & Signal Lab", group: "Science", practice: "electricity", dragChapter: "static-fields" },
  { id: "mechanical", dir: "baby_mechanical", title: "Machine Studio", group: "Science", practice: "physical", dragChapter: "levers-balance" },
  { id: "civil", dir: "baby_civil", title: "Structure Lab", group: "Science", practice: "civil", dragChapter: "soil-foundations" },
  { id: "cars", dir: "baby_cars", title: "Car Garage", group: "Science", practice: "physical", dragChapter: "tire-lugs" },
  { id: "self_driving", dir: "baby_self_driving", title: "Autopilot Lab", group: "Coding", practice: "vision", dragChapter: "pure-pursuit" },
  { id: "survival", dir: "baby_survival", title: "Wilderness Camp", group: "Science", practice: "biology", dragChapter: "shelter-loft" },
  { id: "rl", dir: "baby_rl", title: "RL Buddy Lab", group: "Coding", practice: "learning", dragChapter: "mdp-discount" },
  { id: "geometry", dir: "baby_geometry", title: "Shape Studio", group: "Numbers", practice: "geometry", dragChapter: "shape-builder" },
  { id: "long_division", dir: "baby_long_division", title: "Sharing Factory", group: "Numbers", practice: "long_division", dragChapter: "synthetic-factor-theorem" },
  { id: "fractions", dir: "baby_fractions", title: "Pizza Picnic", group: "Numbers", practice: "fractions", dragChapter: "rational-asymptotes-holes" },
  { id: "high_school_math", dir: "baby_high_school_math", title: "Graph Garden", group: "Numbers", practice: "high_school_math", dragChapter: "unit-circle-waves" },
  { id: "algebra", dir: "baby_algebra", title: "Mystery Balance", group: "Numbers", practice: "algebra", dragChapter: "systems-intersection" },
  { id: "differentials", dir: "baby_differentials", title: "Differentials · Tiny Steps", group: "Numbers", practice: "differentials", dragChapter: "tiny-steps-hill" },
  { id: "calculus", dir: "baby_calculus", title: "Calculus · Change Playground", group: "Numbers", practice: "calculus", dragChapter: "car-speedometer" },
  { id: "linear_algebra", dir: "baby_linear_algebra", title: "Linear Algebra · Shape Machine", group: "Numbers", practice: "linear_algebra", dragChapter: "shape-machine" },
  { id: "statistics", dir: "baby_statistics", title: "Statistics · Data Garden", group: "Numbers", practice: "statistics", dragChapter: "outlier-mean-median" },
  { id: "physics", dir: "baby_physics", title: "Physics · Motion Lab", group: "Science", practice: "physics", dragChapter: "sled-ramp-friction" },
  { id: "math", dir: "baby_math", title: "Number Playground", group: "Numbers", practice: "math", dragChapter: "number-line-jumps" },
  { id: "vectors", dir: "baby_vectors", title: "Vectors · Arrow Adventure", group: "Numbers", dragChapter: "tip-to-tail-treasure" },
  { id: "complex_numbers", dir: "baby_complex_numbers", title: "Complex Numbers · Turning Numbers", group: "Numbers", dragChapter: "quarter-turn-compass" },
  { id: "combinatorics", dir: "baby_combinatorics", title: "Combinatorics · Outfit Factory", group: "Numbers", dragChapter: "inclusion-exclusion-venn" },
  { id: "multivariable", dir: "baby_multivariable", title: "Multivariable Calc · Hill Explorer", group: "Numbers", dragChapter: "contour-hill-ladybug" },
  { id: "differential_equations", dir: "baby_differential_equations", title: "Differential Equations · Growing Garden", group: "Numbers", dragChapter: "slope-field-explorer" },
  { id: "quantum", dir: "baby_quantum", title: "Quantum Physics · Quantum Garden", group: "Science", dragChapter: "bloch-sphere-explorer" },
];

const ALL_STEM_SUBJECTS = [
  ...NEW_APPS.map((a) => ({
    ...a,
    url: `/${a.dir}/index.html`,
  })),
  {
    id: "robotics",
    dir: "baby_programming",
    title: "Robot Workshop",
    group: "Coding",
    practice: "programming",
    dragChapter: "sense-think-act",
    url: "/baby_programming/index.html?mode=robotics",
  },
];

const FORBIDDEN_EMOJIS = ["🛝", "🪄", "🫀", "🪞", "🛞", "🫶", "🪨", "🪙", "🪜", "🪟", "🪣", "🫧"];
const TIERS = ["3-6", "7-12", "hs", "ug", "ms", "phd"];

async function checkStaticInvariants() {
  const filesToCheck = [
    "index.html",
    "assets/stem-studio.js",
    "assets/stem-studio.css",
    "baby_programming/robotics.js",
    "baby_rl/style.css",
    "baby_rl/characters.js",
    "baby_rl/rl-engine.js",
    "baby_geometry/style.css",
    "baby_long_division/style.css",
    "baby_fractions/style.css",
    "baby_high_school_math/style.css",
    "baby_algebra/style.css",
    "baby_differentials/style.css",
    "baby_calculus/style.css",
    "baby_linear_algebra/style.css",
    "baby_statistics/style.css",
    "baby_physics/style.css",
    "baby_math/style.css",
    "baby_vectors/style.css",
    "baby_complex_numbers/style.css",
    "baby_combinatorics/style.css",
    "baby_multivariable/style.css",
    "baby_differential_equations/style.css",
    "baby_quantum/style.css",
    ...NEW_APPS.flatMap((a) => [`${a.dir}/index.html`, `${a.dir}/app.js`]),
  ];
  for (const file of filesToCheck) {
    assert.ok(fs.existsSync(file), `Expected file exists: ${file}`);
    const raw = fs.readFileSync(file, "utf8");
    for (const bad of FORBIDDEN_EMOJIS) {
      assert.ok(!raw.includes(bad), `${file} must not contain forbidden emoji ${bad}`);
    }
  }

  const swRaw = fs.readFileSync("sw.js", "utf8");
  assert.ok(swRaw.includes("baby-apps-v37"), "sw.js keeps baby-apps-v37 cache prefix");
  for (const required of [
    "./assets/stem-studio.js",
    "./assets/stem-studio.css",
    "./baby_programming/robotics.js",
    "./baby_rl/style.css",
    "./baby_rl/characters.js",
    "./baby_rl/rl-engine.js",
    "./baby_geometry/style.css",
    "./baby_long_division/style.css",
    "./baby_fractions/style.css",
    "./baby_high_school_math/style.css",
    "./baby_algebra/style.css",
    "./baby_differentials/style.css",
    "./baby_calculus/style.css",
    "./baby_linear_algebra/style.css",
    "./baby_statistics/style.css",
    "./baby_physics/style.css",
    "./baby_math/style.css",
    "./baby_vectors/style.css",
    "./baby_complex_numbers/style.css",
    "./baby_combinatorics/style.css",
    "./baby_multivariable/style.css",
    "./baby_differential_equations/style.css",
    "./baby_quantum/style.css",
    ...NEW_APPS.flatMap((a) => [`./${a.dir}/index.html`, `./${a.dir}/app.js`]),
  ]) {
    assert.ok(swRaw.includes(required), `sw.js CORE includes ${required}`);
  }
}

async function dragHandle(page, handleLocator, dx = 42, dy = -22) {
  const box = await handleLocator.boundingBox();
  assert.ok(box && box.width > 0 && box.height > 0, "handle has visible bounding box");
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + dx, startY + dy, { steps: 6 });
  await page.mouse.up();
}

(async () => {
  await checkStaticInvariants();

  const browser = await chromium.launch();
  const context = await browser.newContext({
    viewport: { width: 1024, height: 768 },
    serviceWorkers: "block",
  });
  const page = await context.newPage();

  const pageErrors = [];
  const consoleErrors = [];
  const externalRequests = [];
  page.on("pageerror", (e) => pageErrors.push(`${page.url()}: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(`${page.url()}: ${msg.text()}`);
  });
  page.on("request", (req) => {
    const url = req.url();
    if (
      !url.startsWith(base) &&
      !url.startsWith("data:") &&
      !url.startsWith("blob:") &&
      !url.startsWith("about:")
    ) {
      externalRequests.push(url);
    }
  });

  await page.addInitScript(() => {
    window.testVoices = [
      { lang: "en-US", name: "Albert", voiceURI: "albert", localService: true },
      { lang: "en-US", name: "Eddy (English (US))", voiceURI: "eddy-en", localService: true },
      { lang: "en-US", name: "Samantha", voiceURI: "samantha", localService: true },
      { lang: "en-US", name: "Google US English", voiceURI: "google-en", localService: false },
      { lang: "fr-CA", name: "Amélie", voiceURI: "amelie", localService: true },
      { lang: "fr-FR", name: "Google français", voiceURI: "google-fr", localService: false },
      { lang: "zh-CN", name: "Flo (Chinese)", voiceURI: "flo-zh", localService: true },
      { lang: "zh-CN", name: "Tingting", voiceURI: "tingting", localService: true },
      { lang: "zh-CN", name: "Google 普通话（中国大陆）", voiceURI: "google-zh", localService: false },
      { lang: "zh-HK", name: "Sinji", voiceURI: "sinji", localService: true },
      { lang: "zh-HK", name: "Google 粵語（香港）", voiceURI: "google-yue", localService: false },
    ];
    window.spoken = [];
    window.failRemoteVoiceOnce = false;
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
          if (window.failRemoteVoiceOnce && u.voice && u.voice.localService === false) {
            window.failRemoteVoiceOnce = false;
            queueMicrotask(() => u.onerror?.({ error: "network" }));
            return;
          }
          window.spoken.push({
            text: u.text,
            lang: u.lang,
            uri: u.voice?.voiceURI || null,
            localService: u.voice?.localService ?? null,
          });
          queueMicrotask(() => {
            u.onstart?.();
            u.onend?.();
          });
        },
      },
    });
  });

  try {
    // 1. Home screen discovery, search, category filters, and zero collisions
    await page.goto(base + "/index.html");
    assert.ok(await page.locator("#locked").isVisible(), "home starts on blank unlock screen");
    await page.evaluate(() => {
      document.getElementById("locked").remove();
      document.getElementById("content").hidden = false;
    });

    const totalCards = await page.locator(".app-card").count();
    const expectedCards = 37 + (await page.evaluate(() => Object.keys(PlayCatalog).length));
    assert.equal(totalCards, expectedCards, `home app-card count should equal ${expectedCards}`);

    for (const app of [
      ...NEW_APPS,
      { dir: "baby_programming", title: "Robot Workshop" },
      { dir: "baby_coding", title: "Code Studio" },
      { dir: "baby_vim", title: "Vim Quest & Golf" },
    ]) {
      const card = page.locator(`.app-card[href="${app.dir}/index.html"]`);
      assert.equal(await card.count(), 1, `card present for ${app.dir}`);
      assert.ok(await card.isVisible(), `card visible for ${app.dir}`);
    }
    const roboticsCard = page.locator('.app-card[href="baby_programming/index.html?mode=robotics"]');
    assert.equal(await roboticsCard.count(), 1, "Robotics Engineering Lab Home card present");
    assert.ok(await roboticsCard.isVisible(), "Robotics Engineering Lab Home card visible");
    assert.match(await page.locator(".section-heading .tag").innerText(), /AGES 3 TO PhD/i);

    const searchBox = page.getByRole("searchbox", { name: "Find an app" });
    await searchBox.fill("quantum");
    assert.equal(await page.locator(".app-card:visible").count(), 1, "quantum search returns 1 card");
    await searchBox.fill("linear algebra");
    assert.equal(await page.locator(".app-card:visible").count(), 1, "linear algebra search returns 1 card");

    for (const [query, expectedHref] of [
      ["circuits", "baby_circuits/index.html"],
      ["electrical", "baby_electrical/index.html"],
      ["mechanical", "baby_mechanical/index.html"],
      ["civil", "baby_civil/index.html"],
      ["maintenance", "baby_cars/index.html"],
      ["self-driving", "baby_self_driving/index.html"],
      ["survival", "baby_survival/index.html"],
      ["robot", "baby_programming/index.html"],
      ["robotics", "baby_programming/index.html?mode=robotics"],
      ["scratch", "baby_coding/index.html"],
      ["python", "baby_coding/index.html"],
      ["lisp", "baby_coding/index.html"],
      ["vim", "baby_vim/index.html"],
      ["vim-golf", "baby_vim/index.html"],
      ["high school", "baby_high_school_math/index.html"],
      ["precalc", "baby_high_school_math/index.html"],
      ["operating systems", "play/index.html?app=systems"],
      ["machine learning", "play/index.html?app=learning"],
      ["database", "play/index.html?app=backend"],
    ]) {
      await searchBox.fill(query);
      assert.ok(
        await page.locator(`.app-card[href="${expectedHref}"]:visible`).isVisible(),
        `search "${query}" finds ${expectedHref}`,
      );
    }
    await searchBox.fill("");

    // Category filtering
    await page.getByRole("button", { name: /Science/ }).click();
    for (const app of NEW_APPS.filter((a) => a.group === "Science")) {
      assert.ok(
        await page.locator(`.app-card[href="${app.dir}/index.html"]:visible`).isVisible(),
        `Science filter shows ${app.dir}`,
      );
    }
    await page.getByRole("button", { name: /Coding/ }).click();
    for (const dir of ["baby_self_driving", "baby_programming", "baby_rl", "baby_coding", "baby_vim"]) {
      assert.ok(
        await page.locator(`.app-card[href="${dir}/index.html"]:visible`).isVisible(),
        `Coding filter shows ${dir}`,
      );
    }
    assert.ok(await roboticsCard.isVisible(), "Coding filter shows Robotics Engineering Lab");
    await page.getByRole("button", { name: "🌈 All", exact: true }).click();
    assert.equal(await page.locator(".app-card:visible").count(), expectedCards);

    // Home Level Filter Pills
    const levelPills = page.locator(".home-level-filters .level-pill");
    assert.equal(await levelPills.count(), 7, "Home displays 7 level filter pills");
    await page.locator('.home-level-filters [data-level="phd"]').click();
    assert.ok(await roboticsCard.isVisible(), "PhD filter includes Robotics Engineering Lab");
    assert.ok(
      await page.locator('.app-card[href="baby_rl/index.html"]:visible').isVisible(),
      "PhD filter includes RL Buddy Lab",
    );
    await page.locator('.home-level-filters [data-level="all"]').click();
    assert.equal(await page.locator(".app-card:visible").count(), expectedCards);
    console.log("PASS home screen cards, search, category/level filters, and zero collisions");

    // 2. Robot Workshop Block Mode + Mode Switcher + New Templates
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(base + "/baby_programming/index.html");
    assert.ok(await page.locator(".workshop").isVisible(), "Robot Workshop defaults to Block Workshop");
    assert.equal(await page.locator(".robotics-pane").isHidden(), true, "Robotics Lab hidden by default");
    assert.equal(await page.locator("h1").count(), 1);
    assert.equal(await page.locator(".app-header").count(), 1);

    // Zero-scroll checks for Block Workshop across viewports
    for (const vp of [
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 800, height: 600 },
    ]) {
      await page.setViewportSize(vp);
      const fit = await page.evaluate(() => ({
        sh: document.documentElement.scrollHeight,
        ih: window.innerHeight,
        sw: document.documentElement.scrollWidth,
        iw: window.innerWidth,
      }));
      assert.ok(fit.sh <= fit.ih + 2, `Block Workshop height ${fit.sh} <= ${fit.ih} at ${vp.width}x${vp.height}`);
      assert.ok(fit.sw <= fit.iw + 2, `Block Workshop width ${fit.sw} <= ${fit.iw} at ${vp.width}x${vp.height}`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2),
      "Block Workshop zero horizontal overflow at 390x844",
    );

    await page.setViewportSize({ width: 1024, height: 768 });
    // Load the 2 new Robotics templates in Block Workshop
    for (const tpl of ["wall-follower", "beacon-sweep"]) {
      await page.getByLabel("Example project").selectOption(tpl);
      assert.ok((await page.locator(".code-block").count()) >= 1, `template ${tpl} loads blocks`);
      await page.getByRole("button", { name: "▶ Run" }).click();
      await page.waitForTimeout(80);
      await page.getByRole("button", { name: "■ Stop" }).click();
    }

    // Switch to CS & Robotics Lab & back
    await page.getByRole("button", { name: /CS & Robotics Lab|Robotics Lab/ }).click();
    assert.ok(await page.locator(".robotics-pane .stem-app").isVisible(), "Robotics Lab mounted");
    assert.equal(await page.locator("h1").count(), 1, "single h1 in Robotics Lab mode");
    assert.equal(await page.locator(".app-header").count(), 1, "single header in Robotics Lab mode");
    await page.getByRole("button", { name: /Block Workshop/ }).click();
    assert.ok(await page.locator(".workshop").isVisible(), "switched back to Block Workshop");
    assert.equal(await page.locator(".robotics-pane .stem-app").count(), 0, "Robotics Lab cleanly unmounted");
    const worldH = await page.evaluate(() => Math.round(document.querySelector(".robot-world").getBoundingClientRect().height));
    assert.ok(worldH >= 320, `robot-world height >= 320px (got ${worldH})`);
    console.log("PASS Robot Workshop Block Mode, templates, and Robotics Lab switcher");

    // 3. Visit all 8 STEM/Robotics subjects and all 96 chapters
    let totalVisitedChapters = 0;

    for (const subj of ALL_STEM_SUBJECTS) {
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.goto(base + subj.url);
      await page.waitForSelector(".stem-app");

      // Back link navigates cleanly to index.html
      assert.ok(await page.locator(".home-link").isVisible(), `${subj.id}: .home-link visible`);
      await page.locator(".home-link").click();
      await page.waitForURL(/\/index\.html$/);

      // Re-open app and verify games/chapters are immediately visible on screen (no hiding behind "✦ Games")
      await page.goto(base + subj.url);
      await page.waitForSelector(".stem-app");
      assert.equal(await page.locator(".practice-link").count(), 0, `${subj.id}: .practice-link removed`);
      assert.equal(
        await page.locator('select[aria-label="Chapter"]').count(),
        0,
        `${subj.id}: zero duplicate <select aria-label="Chapter">`,
      );
      const isUnitGrouped = (await page.locator(".stem-unit-btn").count()) > 0;
      const expectedCount = await page.locator(".stem-chapter-pill").count();
      if (isUnitGrouped) {
        assert.ok(
          expectedCount >= 6,
          `${subj.id}: >= 6 concise unit-level chapter pills visible on screen (got ${expectedCount})`,
        );
      } else {
        assert.ok(
          expectedCount >= 12,
          `${subj.id}: >= 12 inline chapter pills visible on screen (got ${expectedCount})`,
        );
      }
      if ((await page.locator(".stem-companion-chip").count()) > 0) {
        await page.locator(".stem-companion-chip").click();
        await page.waitForSelector(".game-board");
        const boardText = await page.locator(".game-board").innerText();
        assert.ok(!boardText.includes("Choose a game from the library."), `${subj.id}: live companion course`);
      }

      // Re-open app for viewport & chapter audit
      await page.goto(base + subj.url);
      await page.waitForSelector(".stem-app");

      // Viewport zero-scroll tests (collapsed AND with .stem-bigger-idea open!)
      for (const vp of [
        { width: 1024, height: 768 },
        { width: 768, height: 1024 },
        { width: 800, height: 600 },
      ]) {
        await page.setViewportSize(vp);
        for (const openIdea of [false, true]) {
          const details = page.locator("details.stem-bigger-idea");
          const isOpen = await details.evaluate((el) => el.open);
          if (isOpen !== openIdea) {
            await details.locator("summary").click();
          }
          const fit = await page.evaluate(() => ({
            sh: document.documentElement.scrollHeight,
            ih: window.innerHeight,
            sw: document.documentElement.scrollWidth,
            iw: window.innerWidth,
          }));
          assert.ok(
            fit.sh <= fit.ih + 2,
            `${subj.id} scrollHeight ${fit.sh} <= ${fit.ih} at ${vp.width}x${vp.height} (ideaOpen=${openIdea})`,
          );
          assert.ok(
            fit.sw <= fit.iw + 2,
            `${subj.id} scrollWidth ${fit.sw} <= ${fit.iw} at ${vp.width}x${vp.height} (ideaOpen=${openIdea})`,
          );
        }
        // Leave bigger idea collapsed
        if (await page.locator("details.stem-bigger-idea").evaluate((el) => el.open)) {
          await page.locator("details.stem-bigger-idea summary").click();
        }
      }

      // Phone horizontal overflow check
      await page.setViewportSize({ width: 390, height: 844 });
      const phoneOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 2,
      );
      assert.ok(phoneOverflow, `${subj.id} zero horizontal overflow at 390x844`);

      // Restore tablet landscape viewport
      await page.setViewportSize({ width: 1024, height: 768 });

      // All Chapters dialog + tier filters + search
      await page.locator(".stem-all-btn").click();
      const dialog = page.locator("dialog.stem-chapter-dialog");
      assert.ok(await dialog.evaluate((el) => el.open), `${subj.id}: All Chapters dialog opens`);
      const dialogCards = await dialog.locator(".stem-dialog-card").count();
      if (isUnitGrouped) {
        assert.ok(
          dialogCards >= 60 && dialogCards <= 100,
          `${subj.id}: 60 <= dialogCards <= 100 (got ${dialogCards})`,
        );
        assert.ok(
          expectedCount < dialogCards,
          `${subj.id}: unit-level pills (${expectedCount}) < dialogCards (${dialogCards})`,
        );
        assert.ok(
          (await dialog.locator(".stem-dialog-unit-group").count()) >= 6,
          `${subj.id}: >= 6 unit groups in modal`,
        );
        for (const tier of [...TIERS, "extra"]) {
          const tierBtn = dialog.locator(`.stem-tier-filter[data-tier="${tier}"]`);
          assert.equal(await tierBtn.count(), 1, `${subj.id}: tier filter "${tier}" present`);
          await tierBtn.click();
          const tierCount = await dialog.locator(".stem-dialog-card").count();
          assert.ok(
            tierCount >= 2,
            `${subj.id}: tier ${tier} has >= 2 chapters (got ${tierCount})`,
          );
        }
      } else {
        assert.equal(dialogCards, expectedCount, `${subj.id}: ${expectedCount} chapters in modal`);
        for (const tier of TIERS) {
          await dialog.locator(`.stem-tier-filter[data-tier="${tier}"]`).click();
          const tierCount = await dialog.locator(".stem-dialog-card").count();
          assert.ok(
            tierCount >= 2,
            `${subj.id}: tier ${tier} has >= 2 chapters (got ${tierCount})`,
          );
        }
      }
      await dialog.locator('.stem-tier-filter[data-tier="all"]').click();
      const secondTitle = await dialog.locator(".stem-dialog-card-title span:last-child").nth(1).innerText();
      await dialog.locator(".stem-dialog-search").fill(secondTitle.trim().slice(0, 8));
      assert.ok((await dialog.locator(".stem-dialog-card").count()) >= 1, `${subj.id}: modal search matches`);
      await dialog.locator(".stem-dialog-search").fill("");

      const deepSep = subj.url.includes("?") ? "&" : "?";
      let expectedOrder;

      if (isUnitGrouped) {
        expectedOrder = await dialog.locator(".stem-dialog-card").evaluateAll((els) =>
          els.map((el) => el.dataset.chapterId),
        );
        assert.equal(expectedOrder.length, dialogCards, `${subj.id}: all modal cards carry data-chapter-id`);

        // Modal jump across units (Unit 1 -> Unit 2 via All dialog, then -> last unit via .stem-unit-btn)
        const unit1BtnText = (await page.locator(".stem-unit-btn").innerText()).trim();
        const unit2Card = dialog.locator(".stem-dialog-unit-group").nth(1).locator(".stem-dialog-card").first();
        const unit2CardId = await unit2Card.getAttribute("data-chapter-id");
        await unit2Card.click();
        assert.equal(await dialog.evaluate((el) => el.open), false, `${subj.id}: modal closes on select`);
        await page.waitForFunction(
          (id) =>
            document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
            Boolean(document.querySelector(".stem-stage svg, .stem-stage canvas")) &&
            !document.querySelector(".stem-stage-loading"),
          unit2CardId,
        );
        const unit2BtnText = (await page.locator(".stem-unit-btn").innerText()).trim();
        assert.notEqual(unit2BtnText, unit1BtnText, `${subj.id}: .stem-unit-btn updates on modal jump across units`);

        await page.locator(".stem-unit-btn").click();
        assert.ok(await dialog.evaluate((el) => el.open), `${subj.id}: .stem-unit-btn opens directory`);
        const lastUnitCard = dialog.locator(".stem-dialog-unit-group").last().locator(".stem-dialog-card").first();
        const lastUnitCardId = await lastUnitCard.getAttribute("data-chapter-id");
        await lastUnitCard.click();
        assert.equal(await dialog.evaluate((el) => el.open), false, `${subj.id}: modal closes on unit-btn jump`);
        await page.waitForFunction(
          (id) =>
            document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
            Boolean(document.querySelector(".stem-stage svg, .stem-stage canvas")) &&
            !document.querySelector(".stem-stage-loading"),
          lastUnitCardId,
        );

        // Unit-boundary Prev/Next check from Unit 1's last chapter into Unit 2 and back
        const unit1LastIdx = expectedCount - 1;
        await page.goto(`${base}${subj.url}${deepSep}chapter=${expectedOrder[unit1LastIdx]}`);
        await page.waitForSelector(`.stem-chapter-pill.is-active[data-chapter-id="${expectedOrder[unit1LastIdx]}"]`);
        await page.waitForSelector(".stem-stage svg, .stem-stage canvas");
        const beforeBoundaryUnit = (await page.locator(".stem-unit-btn").innerText()).trim();
        await page.getByRole("button", { name: "Next chapter" }).click();
        await page.waitForFunction(
          (id) =>
            document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
            Boolean(document.querySelector(".stem-stage svg, .stem-stage canvas")) &&
            !document.querySelector(".stem-stage-loading"),
          expectedOrder[unit1LastIdx + 1],
        );
        const afterBoundaryUnit = (await page.locator(".stem-unit-btn").innerText()).trim();
        assert.notEqual(afterBoundaryUnit, beforeBoundaryUnit, `${subj.id}: Next crosses unit boundary`);
        await page.getByRole("button", { name: "Previous chapter" }).click();
        await page.waitForFunction(
          (id) =>
            document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
            Boolean(document.querySelector(".stem-stage svg, .stem-stage canvas")) &&
            !document.querySelector(".stem-stage-loading"),
          expectedOrder[unit1LastIdx],
        );
      } else {
        await dialog.locator(".stem-dialog-card").nth(5).click();
        assert.equal(await dialog.evaluate((el) => el.open), false, `${subj.id}: modal closes on select`);

        // Verify ?chapter= URL deep-linking (jump to chapter 0 and last chapter via URL)
        expectedOrder = await page.locator(".stem-chapter-pill").evaluateAll((els) =>
          els.map((el) => el.dataset.chapterId),
        );
        assert.equal(expectedOrder.length, expectedCount, `${subj.id}: ${expectedCount} chapter pills`);
      }

      const lastPillId = expectedOrder[expectedOrder.length - 1];
      await page.goto(`${base}${subj.url}${deepSep}chapter=${lastPillId}`);
      await page.waitForFunction(
        (id) =>
          document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
          Boolean(document.querySelector(".stem-stage svg, .stem-stage canvas")) &&
          !document.querySelector(".stem-stage-loading"),
        lastPillId,
      );

      // Start at chapter 0 and visit ALL chapters via Next ▶
      await page.goto(`${base}${subj.url}${deepSep}chapter=${expectedOrder[0]}`);
      await page.waitForSelector(".stem-app");
      await page.waitForSelector(".stem-stage svg, .stem-stage canvas");

      const seenIds = new Set();
      const seenTiers = [];
      for (let idx = 0; idx < expectedOrder.length; idx++) {
        const chId = await page.locator(".stem-chapter-pill.is-active").getAttribute("data-chapter-id");
        const chTier = await page.locator(".stem-chapter-pill.is-active").getAttribute("data-tier");
        assert.equal(chId, expectedOrder[idx], `${subj.id}: chapter ${idx} active id`);
        assert.ok(page.url().includes(`chapter=${chId}`), `${subj.id}: URL synced to chapter=${chId}`);
        seenIds.add(chId);
        seenTiers.push(chTier);

        // Zero <input type="range"> inside .stem-app
        assert.equal(
          await page.locator('.stem-app input[type="range"]').count(),
          0,
          `${subj.id}/${chId}: zero range sliders in gameplay`,
        );

        // Stage renders visible SVG or Canvas
        const stageBox = await page.locator(".stem-stage svg, .stem-stage canvas").first().boundingBox();
        assert.ok(
          stageBox && stageBox.width > 100 && stageBox.height > 80,
          `${subj.id}/${chId}: visible interactive stage`,
        );

        // No NaN or undefined rendered in stage, readout, or status
        const texts = await page.evaluate(() => ({
          stage: document.querySelector(".stem-stage")?.textContent || "",
          readout: document.querySelector(".stem-readout")?.textContent || "",
          status: document.querySelector(".stem-status-pill")?.textContent || "",
        }));
        for (const [zone, txt] of Object.entries(texts)) {
          assert.ok(!/\bNaN\b|\bundefined\b/.test(txt), `${subj.id}/${chId} ${zone} has no NaN/undefined: ${txt}`);
        }

        // Ordinary / Cantonese pills carry data-own-reading and no injected ruby
        for (const langCode of ["zh-CN", "zh-HK"]) {
          const pill = page.locator(`.stem-lang-pill[data-lang="${langCode}"]`);
          assert.equal(
            await pill.evaluate((el) => el.hasAttribute("data-own-reading")),
            true,
            `${subj.id}/${chId}: ${langCode} pill has data-own-reading`,
          );
          assert.equal(
            await pill.locator("ruby, [data-reading]").count(),
            0,
            `${subj.id}/${chId}: ${langCode} pill has no ruby injected`,
          );
        }

        // Optional reading: .stem-bigger-idea starts collapsed and opens cleanly with non-empty text
        const details = page.locator("details.stem-bigger-idea");
        assert.equal(await details.evaluate((el) => el.open), false, `${subj.id}/${chId}: bigger idea starts closed`);
        await details.locator("summary").click();
        assert.equal(await details.evaluate((el) => el.open), true, `${subj.id}/${chId}: bigger idea opens`);
        const ideaSummary = (await details.locator(".stem-idea-summary").innerText()).trim();
        assert.ok(ideaSummary.length > 10, `${subj.id}/${chId}: bigger idea has explanation text`);
        await details.locator("summary").click();

        totalVisitedChapters++;
        if (idx < expectedOrder.length - 1) {
          const nextId = expectedOrder[idx + 1];
          await page.getByRole("button", { name: "Next chapter" }).click();
          await page.waitForFunction(
            (id) =>
              document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
              Boolean(document.querySelector(".stem-stage svg, .stem-stage canvas")) &&
              !document.querySelector(".stem-stage-loading"),
            nextId,
          );
        }
      }
      assert.equal(seenIds.size, expectedOrder.length, `${subj.id}: all ${expectedOrder.length} distinct chapters visited`);
      for (const t of TIERS) {
        const tierCount = seenTiers.filter((x) => x === t).length;
        assert.ok(
          tierCount >= 2,
          `${subj.id}: >= 2 chapters for tier ${t} (got ${tierCount})`,
        );
      }

      // Direct manipulation & optional reading check BEFORE opening .stem-bigger-idea
      await page.goto(`${base}${subj.url}${deepSep}chapter=${subj.dragChapter}`);
      await page.waitForFunction(
        (id) =>
          document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
          Boolean(document.querySelector(".stem-stage svg, .stem-stage canvas")) &&
          !document.querySelector(".stem-stage-loading"),
        subj.dragChapter,
      );
      assert.equal(
        await page.locator("details.stem-bigger-idea").evaluate((el) => el.open),
        false,
        `${subj.id}: bigger idea closed during direct manipulation`,
      );
      const handleCount = await page.locator(".stem-stage .stem-handle").count();
      assert.ok(handleCount >= 1, `${subj.id}/${subj.dragChapter}: has draggable .stem-handle`);
      const beforeDrag = await page.evaluate(() => {
        const g = document.querySelector(".stem-stage .stem-handle");
        const h = g?.querySelector("circle");
        return {
          transform: g?.getAttribute("transform"),
          cx: h?.getAttribute("cx"),
          cy: h?.getAttribute("cy"),
          readout: document.querySelector(".stem-readout")?.textContent || "",
          status: document.querySelector(".stem-status-pill")?.textContent || "",
        };
      });
      await dragHandle(page, page.locator(".stem-stage .stem-handle").first(), 48, -28);
      await page.waitForTimeout(60);
      const afterDrag = await page.evaluate(() => {
        const g = document.querySelector(".stem-stage .stem-handle");
        const h = g?.querySelector("circle");
        return {
          transform: g?.getAttribute("transform"),
          cx: h?.getAttribute("cx"),
          cy: h?.getAttribute("cy"),
          readout: document.querySelector(".stem-readout")?.textContent || "",
          status: document.querySelector(".stem-status-pill")?.textContent || "",
        };
      });
      const changed =
        beforeDrag.transform !== afterDrag.transform ||
        beforeDrag.cx !== afterDrag.cx ||
        beforeDrag.cy !== afterDrag.cy ||
        beforeDrag.readout !== afterDrag.readout ||
        beforeDrag.status !== afterDrag.status;
      assert.ok(changed, `${subj.id}/${subj.dragChapter}: pointer drag updates stage/readout without opening reading`);

      // Also verify tactile control buttons work with bigger idea still closed
      if ((await page.locator(".stem-controls button").count()) > 0) {
        await page.locator(".stem-controls button").first().click();
      }
    }

    assert.ok(
      totalVisitedChapters >= 228,
      `visited >= 228 chapters across ${ALL_STEM_SUBJECTS.length} subjects (visited ${totalVisitedChapters})`,
    );
    console.log(
      `PASS all ${ALL_STEM_SUBJECTS.length} STEM/Robotics/RL/Geometry/Math/Science apps, zero-scroll viewports, ${totalVisitedChapters} chapters, optional reading, and direct manipulation`,
    );

    // 4. 4-language speech (en-CA, fr-CA, zh-CN, zh-HK): online Chrome/Google preference vs offline fallback
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(base + "/baby_circuits/index.html");
    await page.waitForSelector(".stem-app");

    // Online: Chrome/Google voices selected for all 4 languages
    const onlinePicked = await page.evaluate(() => ({
      online: navigator.onLine,
      en: BabyApps.chooseVoice("en-CA")?.voiceURI,
      fr: BabyApps.chooseVoice("fr-CA")?.voiceURI,
      zh: BabyApps.chooseVoice("zh-CN")?.voiceURI,
      yue: BabyApps.chooseVoice("zh-HK")?.voiceURI,
    }));
    assert.equal(onlinePicked.online, true);
    assert.deepEqual(
      { en: onlinePicked.en, fr: onlinePicked.fr, zh: onlinePicked.zh, yue: onlinePicked.yue },
      { en: "google-en", fr: "google-fr", zh: "google-zh", yue: "google-yue" },
      "online picks Chrome/Google voices over Eloquence/local",
    );

    await page.evaluate(() => { window.spoken.length = 0; });
    await page.locator(".stem-speak-btn").click();
    await page.waitForFunction(() => window.spoken.length === 4);
    assert.deepEqual(
      await page.evaluate(() => window.spoken.map((s) => [s.lang, s.uri])),
      [
        ["en-CA", "google-en"],
        ["fr-CA", "google-fr"],
        ["zh-CN", "google-zh"],
        ["zh-HK", "google-yue"],
      ],
      "🔊 speaks 4 languages online using Chrome/Google voices",
    );

    // Individual language pill taps
    for (const [langAttr, expectedUri] of [
      ["en-CA", "google-en"],
      ["fr-CA", "google-fr"],
      ["zh-CN", "google-zh"],
      ["zh-HK", "google-yue"],
    ]) {
      await page.evaluate(() => { window.spoken.length = 0; });
      await page.locator(`.stem-lang-pill[data-lang="${langAttr}"]`).click();
      await page.waitForFunction(() => window.spoken.length === 1);
      const item = await page.evaluate(() => window.spoken[0]);
      assert.equal(item.lang, langAttr);
      assert.equal(item.uri, expectedUri);
    }

    // Online remote voice synthesis failure falls back cleanly to local voice
    await page.evaluate(() => {
      window.spoken.length = 0;
      window.failRemoteVoiceOnce = true;
    });
    await page.locator('.stem-lang-pill[data-lang="en-CA"]').click();
    await page.waitForFunction(() => window.spoken.length === 1);
    assert.equal(
      await page.evaluate(() => window.spoken[0].uri),
      "samantha",
      "remote voice error falls back cleanly to local voice",
    );

    // Offline mode: skips localService=false Google voices and uses local voices (never Eloquence)
    await context.setOffline(true);
    const offlinePicked = await page.evaluate(() => ({
      online: navigator.onLine,
      en: BabyApps.chooseVoice("en-CA")?.voiceURI,
      fr: BabyApps.chooseVoice("fr-CA")?.voiceURI,
      zh: BabyApps.chooseVoice("zh-CN")?.voiceURI,
      yue: BabyApps.chooseVoice("zh-HK")?.voiceURI,
    }));
    assert.equal(offlinePicked.online, false);
    assert.deepEqual(
      { en: offlinePicked.en, fr: offlinePicked.fr, zh: offlinePicked.zh, yue: offlinePicked.yue },
      { en: "samantha", fr: "amelie", zh: "tingting", yue: "sinji" },
      "offline picks local natural voices and skips remote/Eloquence voices",
    );

    await page.evaluate(() => { window.spoken.length = 0; });
    await page.locator(".stem-speak-btn").click();
    await page.waitForFunction(() => window.spoken.length === 4);
    assert.deepEqual(
      await page.evaluate(() => window.spoken.map((s) => [s.lang, s.uri])),
      [
        ["en-CA", "samantha"],
        ["fr-CA", "amelie"],
        ["zh-CN", "tingting"],
        ["zh-HK", "sinji"],
      ],
      "🔊 speaks 4 languages offline using local voices",
    );
    await context.setOffline(false);
    console.log("PASS 4-language Chrome/Google online speech & local offline fallback");

    // 5. Gate 2 Permanent Regressions: SVG contrast, >=44px touch targets, and physics/solver invariants
    await page.setViewportSize({ width: 1024, height: 768 });

    // 5a. SVG contrast & CSS specificity in light & dark themes + >=44px touch targets
    await page.goto(base + "/baby_circuits/index.html?chapter=mna-spice");
    await page.waitForSelector(".stem-svg");
    for (const theme of ["light", "dark"]) {
      await page.evaluate((t) => BabyApps.setTheme(t), theme);
      const svgColors = await page.evaluate(() => {
        const inkText = [...document.querySelectorAll(".stem-svg text")].find((el) => !el.hasAttribute("fill"));
        const explicitLightText = [...document.querySelectorAll(".stem-svg text[fill='#0f172a']")][0];
        const explicitCyanText = [...document.querySelectorAll(".stem-svg text[fill='#38bdf8']")][0];
        const rootInk = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim();
        return {
          inkFill: inkText ? getComputedStyle(inkText).fill : null,
          lightFill: explicitLightText ? getComputedStyle(explicitLightText).fill : null,
          cyanFill: explicitCyanText ? getComputedStyle(explicitCyanText).fill : null,
          rootInk,
        };
      });
      assert.equal(svgColors.lightFill, "rgb(15, 23, 42)", `${theme}: explicit fill="#0f172a" not overridden by --ink`);
      assert.equal(svgColors.cyanFill, "rgb(56, 189, 248)", `${theme}: explicit fill="#38bdf8" not overridden by --ink`);
      assert.ok(svgColors.inkFill && svgColors.inkFill !== svgColors.cyanFill, `${theme}: un-filled <text> uses --ink`);
    }
    await page.evaluate(() => BabyApps.setTheme("light"));

    const stemTouch = await page.evaluate(() => {
      const box = (sel) => {
        const r = document.querySelector(sel).getBoundingClientRect();
        return { w: r.width, h: r.height };
      };
      const pills = [...document.querySelectorAll(".stem-lang-pill")].map((el) => {
        const r = el.getBoundingClientRect();
        return { text: el.textContent, w: r.width, h: r.height };
      });
      return {
        speak: box(".stem-speak-btn"),
        ideaSummary: box("details.stem-bigger-idea summary"),
        pills,
      };
    });
    assert.ok(stemTouch.speak.w >= 44 && stemTouch.speak.h >= 44, `speak btn >=44px: ${JSON.stringify(stemTouch.speak)}`);
    assert.ok(stemTouch.ideaSummary.h >= 44, `bigger-idea summary height >=44px: ${stemTouch.ideaSummary.h}`);
    for (const p of stemTouch.pills) {
      assert.ok(p.w >= 44 && p.h >= 44, `lang pill "${p.text}" >=44px: ${p.w}x${p.h}`);
    }

    // 5b. MNA SPICE Shockley diode convergence (realistic Vd 0.4..1.0V, Id > 0.5mA)
    const mnaReadout = await page.locator(".stem-readout").innerText();
    const vdMatch = mnaReadout.match(/Diode Drop Vd\s*([0-9.]+)\s*V/);
    const idMatch = mnaReadout.match(/Diode Current Id\s*([0-9.]+)\s*mA/);
    assert.ok(vdMatch && idMatch, `MNA SPICE readout includes Vd and Id: ${mnaReadout}`);
    const vdVal = Number(vdMatch[1]);
    const idVal = Number(idMatch[1]);
    assert.ok(vdVal >= 0.4 && vdVal <= 1.0, `MNA SPICE Vd in [0.4, 1.0]V (got ${vdVal})`);
    assert.ok(idVal > 0.5, `MNA SPICE Id > 0.5 mA (got ${idVal})`);

    // 5c. Faraday induction Auto Slide Magnet produces peak |EMF| > 5 V
    await page.goto(base + "/baby_electrical/index.html?chapter=faraday-induction");
    await page.waitForFunction(
      () =>
        document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === "faraday-induction" &&
        Boolean(document.querySelector(".stem-stage svg")) &&
        !document.querySelector(".stem-stage-loading"),
    );
    await page.getByRole("button", { name: "Auto Slide Magnet" }).click();
    let peakEmf = 0;
    for (let i = 0; i < 16; i++) {
      await page.waitForTimeout(45);
      const txt = await page.locator(".stem-readout").innerText();
      const m = txt.match(/Induced EMF\s*(-?[0-9.]+)\s*V/);
      if (m) peakEmf = Math.max(peakEmf, Math.abs(Number(m[1])));
    }
    assert.ok(peakEmf > 5, `Faraday Auto Slide peak |EMF| > 5 V (got ${peakEmf})`);

    // 5d. Smart Grid OPF Solve Min-Cost OPF -> $2,640 / hr and 0 overloads
    await page.goto(base + "/baby_electrical/index.html?chapter=smart-grid-opf");
    await page.waitForFunction(
      () =>
        document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === "smart-grid-opf" &&
        Boolean(document.querySelector(".stem-stage svg")) &&
        !document.querySelector(".stem-stage-loading"),
    );
    await page.getByRole("button", { name: "Solve Min-Cost OPF" }).click();
    const opfText = await page.locator(".stem-readout").innerText();
    assert.match(opfText, /\$2,?640\s*\/\s*hr/, `OPF cost matches $2,640 / hr: ${opfText}`);
    assert.match(opfText, /Overloaded Lines\s*0\b/, `OPF has 0 overloaded lines: ${opfText}`);

    // 5e. Geometry/SVG viewBox bounds check (topology-fem, beam-bending, pure-pursuit, arm-fk, arm-ik)
    for (const [url, action] of [
      ["/baby_mechanical/index.html?chapter=topology-fem", async () => {
        await page.getByRole("button", { name: /Step SIMP/i }).click().catch(() => {});
      }],
      ["/baby_civil/index.html?chapter=beam-bending", async () => {
        await dragHandle(page, page.locator(".stem-stage .stem-handle").first(), 30, 30);
      }],
      ["/baby_self_driving/index.html?chapter=pure-pursuit", async () => {
        await dragHandle(page, page.locator(".stem-stage .stem-handle").first(), 80, 0);
      }],
      ["/baby_programming/index.html?mode=robotics&chapter=arm-fk", null],
      ["/baby_programming/index.html?mode=robotics&chapter=arm-ik", null],
    ]) {
      await page.goto(base + url);
      await page.waitForSelector(".stem-svg");
      if (action) await action();
      const bounds = await page.evaluate(() => {
        const svg = document.querySelector(".stem-svg");
        const sr = svg.getBoundingClientRect();
        const clipped = [];
        for (const el of svg.querySelectorAll("path, polygon, circle, rect, line")) {
          if (el.closest("defs, clipPath") || el.classList.contains("stem-handle-hit")) continue;
          const r = el.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) continue;
          if (
            r.left < sr.left - 3 ||
            r.right > sr.right + 3 ||
            r.top < sr.top - 3 ||
            r.bottom > sr.bottom + 3
          ) {
            clipped.push({
              tag: el.tagName,
              left: Math.round(r.left - sr.left),
              right: Math.round(r.right - sr.right),
              top: Math.round(r.top - sr.top),
              bottom: Math.round(r.bottom - sr.bottom),
            });
          }
        }
        return clipped;
      });
      assert.deepEqual(bounds, [], `All visible SVG elements inside viewBox bounds on ${url}`);
    }

    // 5f. Car Garage brake-bleed full pad swap + 3-bubble bleed -> Firm (100%)
    await page.goto(base + "/baby_cars/index.html?chapter=brake-bleed");
    await page.waitForSelector(".stem-svg");
    await page.locator(".stem-svg g", { hasText: "2mm Worn" }).click();
    await page.locator('.stem-svg rect[x="165"][y="164"]').click();
    await page.locator(".stem-svg g", { hasText: "New 12mm Pad" }).click();
    for (let b = 0; b < 3; b++) {
      await page.getByRole("button", { name: "1. Pedal Down" }).click();
      await page.getByRole("button", { name: "2. Open Bleeder" }).click();
      await page.getByRole("button", { name: "3. Close Bleeder" }).click();
      await page.getByRole("button", { name: "4. Release Pedal" }).click();
    }
    const bleedReadout = await page.locator(".stem-readout").innerText();
    assert.match(bleedReadout, /Firm \(100%\)/, `brake-bleed reaches Firm (100%): ${bleedReadout}`);
    assert.match(bleedReadout, /0 remaining/, `brake-bleed purges all 3 bubbles: ${bleedReadout}`);

    // 5g. Robot Workshop touch targets + wall-follower template reaches "Maze solved!"
    await page.goto(base + "/baby_programming/index.html");
    await page.waitForSelector(".robot-mode-bar");
    const modeBtns = await page.locator(".robot-mode-bar button").evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return { text: el.textContent, w: r.width, h: r.height };
      }),
    );
    for (const mb of modeBtns) {
      assert.ok(mb.h >= 44, `.robot-mode-bar button "${mb.text}" height >=44px: ${mb.h}`);
    }
    await page.evaluate(() => {
      const speed = document.getElementById("robotSpeed");
      speed.value = "80";
      speed.dispatchEvent(new Event("input"));
    });
    await page.getByLabel("Example project").selectOption("wall-follower");
    await page.getByRole("button", { name: "▶ Run" }).click();
    await page.waitForFunction(
      () => document.querySelector(".robot-bubble")?.textContent.includes("Maze solved!"),
      null,
      { timeout: 12000 },
    );
    assert.ok(
      !(await page.locator("#status").innerText()).includes("stopped after"),
      "wall-follower completes without hitting loop cap",
    );

    // 5h. Survival fire-triangle & water-purify direct stage interaction + ↺ Reset restores initial state
    await page.goto(base + "/baby_survival/index.html?chapter=fire-triangle");
    await page.waitForSelector(".stem-svg");
    await page.locator('.stem-svg g[style*="cursor:pointer"]', { hasText: "Tap to Clear Safe Ring!" }).click();
    await page.locator('.stem-svg g[style*="cursor:pointer"]', { hasText: "Tap Pit to Stack Fuel" }).click();
    await page.locator('.stem-svg g[style*="cursor:pointer"]', { hasText: "⚡ Spark" }).click();
    assert.match(await page.locator(".stem-readout").innerText(), /Burning/, "fire-triangle lights via stage clicks");
    await page.getByRole("button", { name: "↺ Reset" }).click();
    const fireReset = await page.locator(".stem-readout").innerText();
    assert.match(fireReset, /Cleared Ring\s*No/, `fire-triangle reset clears ring: ${fireReset}`);
    assert.match(fireReset, /Fire State\s*Ready/, `fire-triangle reset restores state: ${fireReset}`);

    await page.goto(base + "/baby_survival/index.html?chapter=water-purify");
    await page.waitForSelector(".stem-svg");
    await page.locator('.stem-svg g[style*="cursor:pointer"]', { hasText: "Cloth" }).click();
    await page.locator('.stem-svg g[style*="cursor:pointer"]', { hasText: "Charcoal" }).click();
    assert.match(await page.locator(".stem-readout").innerText(), /Filter Layers\s*2 \/ 4/, "water-purify stage tray clicks add filter layers");
    await page.getByRole("button", { name: "↺ Reset" }).click();
    const waterReset = await page.locator(".stem-readout").innerText();
    assert.match(waterReset, /Filter Layers\s*0 \/ 4/, `water-purify reset clears filter layers: ${waterReset}`);
    assert.match(waterReset, /Live Microbes\s*10/, `water-purify reset restores microbes: ${waterReset}`);

    console.log("PASS Gate 2 permanent regressions (SVG contrast, touch targets, physics/solvers, bounds, reset)");

    assert.deepEqual(pageErrors, [], "zero pageerror across entire suite");
    assert.deepEqual(consoleErrors, [], "zero console.error across entire suite");
    assert.deepEqual(externalRequests, [], "zero external network requests");
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
