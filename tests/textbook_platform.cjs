/* Comprehensive R1–R4 Acceptance Verification for the Textbook Platform (27 STEM/Engineering/Survival/RL apps). */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const base = process.env.BABY_APPS_URL || "http://127.0.0.1:8000";

const TARGET_APPS = [
  { id: "circuits", dir: "baby_circuits", dragChapter: "ohms-divider" },
  { id: "electrical", dir: "baby_electrical", dragChapter: "static-fields" },
  { id: "mechanical", dir: "baby_mechanical", dragChapter: "levers-balance" },
  { id: "civil", dir: "baby_civil", dragChapter: "soil-foundations" },
  { id: "cars", dir: "baby_cars", dragChapter: "tire-lugs" },
  { id: "self_driving", dir: "baby_self_driving", dragChapter: "pure-pursuit" },
  { id: "survival", dir: "baby_survival", dragChapter: "shelter-loft" },
  { id: "rl", dir: "baby_rl", dragChapter: "mdp-discount" },
  { id: "geometry", dir: "baby_geometry", dragChapter: "shape-builder" },
  { id: "long_division", dir: "baby_long_division", dragChapter: "synthetic-factor-theorem" },
  { id: "fractions", dir: "baby_fractions", dragChapter: "rational-asymptotes-holes" },
  { id: "high_school_math", dir: "baby_high_school_math", dragChapter: "unit-circle-waves" },
  { id: "algebra", dir: "baby_algebra", dragChapter: "systems-intersection" },
  { id: "differentials", dir: "baby_differentials", dragChapter: "tiny-steps-hill" },
  { id: "calculus", dir: "baby_calculus", dragChapter: "car-speedometer" },
  { id: "linear_algebra", dir: "baby_linear_algebra", dragChapter: "shape-machine" },
  { id: "statistics", dir: "baby_statistics", dragChapter: "outlier-mean-median" },
  { id: "physics", dir: "baby_physics", dragChapter: "sled-ramp-friction" },
  { id: "math", dir: "baby_math", dragChapter: "number-line-jumps" },
  { id: "vectors", dir: "baby_vectors", dragChapter: "tip-to-tail-treasure" },
  { id: "complex_numbers", dir: "baby_complex_numbers", dragChapter: "quarter-turn-compass" },
  { id: "combinatorics", dir: "baby_combinatorics", dragChapter: "inclusion-exclusion-venn" },
  { id: "multivariable", dir: "baby_multivariable", dragChapter: "contour-hill-ladybug" },
  { id: "differential_equations", dir: "baby_differential_equations", dragChapter: "slope-field-explorer" },
  { id: "quantum", dir: "baby_quantum", dragChapter: "bloch-sphere-explorer" },
  { id: "robotics", dir: "baby_programming", dragChapter: "sense-think-act", roboticsMode: true },
  { id: "logic", dir: "baby_logic", dragChapter: "demorgan-venn-toggles" },
  { id: "coding", dir: "baby_coding", dragChapter: "scratch-step-fox" },
  { id: "vim", dir: "baby_vim", dragChapter: "vim-hjkl-pond" },
];

const TIERS = ["3-6", "7-12", "hs", "ug", "ms", "phd"];
const FORBIDDEN_EMOJIS = ["🛝", "🪄", "🫀", "🪞", "🛞", "🫶", "🪨", "🪙", "🪜", "🪟", "🪣", "🫧"];
const HOME_TIER_FOOT_APPS = [
  "math",
  "vectors",
  "complex_numbers",
  "combinatorics",
  "quantum",
  "multivariable",
  "differential_equations",
  "logic",
  "coding",
  "vim",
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

function parseSwStringArray(swRaw, constName) {
  const re = new RegExp(`const\\s+${constName}\\s*=\\s*\\[([\\s\\S]*?)\\];`);
  const m = swRaw.match(re);
  assert.ok(m, `sw.js defines ${constName}`);
  return [...m[1].matchAll(/"([^"]+)"/g)].map((x) => x[1]);
}

function runStaticAndSwCoverageChecks() {
  assert.equal(TARGET_APPS.length, 29, "exactly 29 target apps configured");

  const swRaw = fs.readFileSync("sw.js", "utf8");
  const engineModules = parseSwStringArray(swRaw, "ENGINE_MODULES");
  const unitPacks = parseSwStringArray(swRaw, "UNIT_PACKS");

  assert.ok(
    swRaw.includes("...ENGINE_MODULES") && swRaw.includes("...UNIT_PACKS"),
    "sw.js CORE includes ...ENGINE_MODULES and ...UNIT_PACKS",
  );

  // Verify 0 missing paths for ENGINE_MODULES & UNIT_PACKS
  for (const rel of [...engineModules, ...unitPacks]) {
    const diskPath = rel.replace(/^\.\//, "");
    assert.ok(fs.existsSync(diskPath), `sw.js listed path exists on disk: ${rel}`);
  }

  // Verify every file in assets/engines/*.js is in ENGINE_MODULES
  const engineFilesOnDisk = fs
    .readdirSync("assets/engines")
    .filter((f) => f.endsWith(".js"))
    .map((f) => `./assets/engines/${f}`);
  assert.ok(engineFilesOnDisk.length >= 7, "at least 7 shared engines in assets/engines/");
  for (const eng of engineFilesOnDisk) {
    assert.ok(engineModules.includes(eng), `sw.js ENGINE_MODULES includes ${eng}`);
  }

  // Verify every target app's index.html, style.css, units/*.js, banned emojis, and zero range sliders
  const filesToScan = [
    "assets/stem-studio.js",
    ...engineFilesOnDisk.map((p) => p.replace(/^\.\//, "")),
  ];

  for (const app of TARGET_APPS) {
    const htmlPath = `${app.dir}/index.html`;
    const cssPath = `${app.dir}/style.css`;
    assert.ok(fs.existsSync(htmlPath), `exists: ${htmlPath}`);
    assert.ok(fs.existsSync(cssPath), `exists: ${cssPath}`);
    assert.ok(swRaw.includes(`"./${htmlPath}"`), `sw.js CORE includes ./${htmlPath}`);
    assert.ok(swRaw.includes(`"./${cssPath}"`), `sw.js CORE includes ./${cssPath}`);

    const htmlRaw = fs.readFileSync(htmlPath, "utf8");
    assert.ok(
      !/<script[^>]+src=["'][^"']*units\//i.test(htmlRaw),
      `${htmlPath} must not eagerly load any <script src="units/..."> tag`,
    );

    const unitsDir = `${app.dir}/units`;
    assert.ok(fs.existsSync(unitsDir), `units directory exists: ${unitsDir}`);
    const unitFiles = fs
      .readdirSync(unitsDir)
      .filter((f) => f.endsWith(".js"))
      .sort();
    assert.equal(unitFiles.length, 8, `${app.dir}/units has 8 unit files (got ${unitFiles.length})`);
    for (const uf of unitFiles) {
      const swEntry = `./${app.dir}/units/${uf}`;
      assert.ok(unitPacks.includes(swEntry), `sw.js UNIT_PACKS includes ${swEntry}`);
    }

    for (const f of listFilesRecursive(app.dir)) {
      if (/\.(html|js|css)$/.test(f)) filesToScan.push(f);
    }
  }

  for (const file of filesToScan) {
    const raw = fs.readFileSync(file, "utf8");
    for (const bad of FORBIDDEN_EMOJIS) {
      assert.ok(!raw.includes(bad), `${file} must not contain banned emoji ${bad}`);
    }
    // baby_programming/app.js uses #robotSpeed range slider for Block Workshop; Robotics Lab uses robotics.js + units/*.js
    if (file !== "baby_programming/app.js") {
      assert.ok(
        !/<input\b[^>]*type\s*=\s*["']?range["']?/i.test(raw) &&
          !/type\s*:\s*["']range["']/i.test(raw),
        `${file} must not contain <input type="range">`,
      );
    }
  }

  console.log(
    `PASS Static & SW Coverage Verification (${TARGET_APPS.length} apps, 8x${TARGET_APPS.length}=${8 * TARGET_APPS.length} units, 7+ engines, 0 banned emojis, 0 range sliders)`,
  );
}

async function collectOverflowAndTouchMetrics(page) {
  return page.evaluate(() => {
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
          if (r.width > sr.width * 0.85 && r.height > sr.height * 0.85) return false;
          return true;
        })
        .map((el) => ({ el, tag: el.tagName.toLowerCase(), r: el.getBoundingClientRect() }));

      for (const t of svg.querySelectorAll("text")) {
        if (t.closest(".rl-char, .stem-handle")) continue;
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
    const pillOverflow = pill ? pill.scrollWidth > pill.clientWidth + 2 : false;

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
      .filter((x) => x.sw > x.cw + 2 || (x.singleWord && x.h > 24) || (x.text.length >= 3 && x.w < 20));

    const clippedButtons = [...document.querySelectorAll(".stem-controls button")]
      .filter((b) => b.offsetParent)
      .map((b) => ({ text: b.innerText.trim(), sw: b.scrollWidth, cw: b.clientWidth }))
      .filter((x) => x.sw > x.cw + 2);

    const smallControls = [];
    for (const sel of [
      ".stem-speak-btn",
      ".stem-lang-pill",
      ".stem-nav-btn",
      ".stem-all-btn",
      ".stem-controls button",
      "details.stem-bigger-idea summary",
    ]) {
      for (const el of document.querySelectorAll(sel)) {
        const cs = getComputedStyle(el);
        if (cs.display === "none" || cs.visibility === "hidden") continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        if (r.width < 43.5 || r.height < 43.5) {
          smallControls.push({
            sel,
            label: el.getAttribute("aria-label") || el.textContent.trim().slice(0, 20),
            w: Number(r.width.toFixed(1)),
            h: Number(r.height.toFixed(1)),
          });
        }
      }
    }

    return { svgOverflows, pillOverflow, badReadoutLabels, clippedButtons, smallControls };
  });
}

async function dragHandle(page, handleLocator, dx = 46, dy = -26) {
  const box = await handleLocator.boundingBox();
  assert.ok(box && box.width > 0 && box.height > 0, "handle has visible bounding box");
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + dx, startY + dy, { steps: 6 });
  await page.mouse.up();
}

async function testVisualManipulation(page, label) {
  const snap = () =>
    page.evaluate(() => {
      const g = document.querySelector(".stem-stage .stem-handle");
      const h = g?.querySelector("circle");
      return {
        transform: g?.getAttribute("transform") || "",
        cx: h?.getAttribute("cx") || "",
        cy: h?.getAttribute("cy") || "",
        readout: document.querySelector(".stem-readout")?.textContent || "",
        status: document.querySelector(".stem-status-pill")?.textContent || "",
        stageHtml: document.querySelector(".stem-stage")?.innerHTML || "",
      };
    });

  const before = await snap();
  if ((await page.locator(".stem-stage .stem-handle").count()) > 0) {
    await dragHandle(page, page.locator(".stem-stage .stem-handle").first(), 48, -28);
    await page.waitForTimeout(60);
    const after = await snap();
    const mutated =
      before.transform !== after.transform ||
      before.cx !== after.cx ||
      before.cy !== after.cy ||
      before.readout !== after.readout ||
      before.status !== after.status;
    assert.ok(mutated, `${label}: dragging .stem-handle mutates stage/readout`);
    return true;
  }

  const clickables = page.locator(
    '.stem-stage [role="button"], .stem-stage [data-cell], .stem-stage [data-coord], .stem-stage [style*="cursor:pointer"], .stem-stage [class*="clickable"], .stem-stage .bv-key-btn',
  );
  const clickCount = await clickables.count();
  if (clickCount > 0) {
    for (let i = 0; i < Math.min(clickCount, 3); i++) {
      await clickables.nth(i).click();
      await page.waitForTimeout(60);
      const after = await snap();
      const mutated =
        before.readout !== after.readout ||
        before.status !== after.status ||
        before.stageHtml !== after.stageHtml;
      if (mutated) return true;
    }
    assert.ok(false, `${label}: stage click mutates state/readout`);
  }

  return false;
}

async function openTargetApp(page, app) {
  if (app.roboticsMode) {
    await page.goto(`${base}/${app.dir}/index.html`);
    await page.waitForSelector(".robot-mode-bar");
    await page.getByRole("button", { name: /CS & Robotics Lab/i }).click();
    await page.waitForSelector(".robotics-pane .stem-app");
  } else {
    await page.goto(`${base}/${app.dir}/index.html`);
    await page.waitForSelector(".stem-app");
  }
  await page.waitForSelector(".stem-stage svg, .stem-stage canvas");
}

(async () => {
  runStaticAndSwCoverageChecks();

  const browser = await chromium.launch();
  try {
  // =========================================================================
  // 2. All-27-App Playwright Curriculum, Lazy Loading, Navigation & UX Audit
  // =========================================================================
  const auditCtx = await browser.newContext({
    viewport: { width: 1024, height: 768 },
    serviceWorkers: "block",
  });
  await auditCtx.addInitScript(() => {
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
          queueMicrotask(() => {
            u.onstart?.();
            u.onend?.();
          });
        },
      },
    });
  });

  const page = await auditCtx.newPage();
  const pageErrors = [];
  const consoleErrors = [];
  let unitRequests = [];

  page.on("pageerror", (e) => pageErrors.push(`${page.url()}: ${e.message}`));
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(`${page.url()}: ${msg.text()}`);
  });
  page.on("request", (req) => {
    const u = req.url();
    if (/\/units\/[^/]+\.js(?:$|\?)/.test(u)) unitRequests.push(u);
  });

  try {
    for (const app of TARGET_APPS) {
      await page.setViewportSize({ width: 1024, height: 768 });
      unitRequests = [];
      await openTargetApp(page, app);

      // 0 units/*.js network requests on initial synchronous Unit 1 boot
      assert.deepEqual(
        unitRequests,
        [],
        `${app.dir}: expected 0 units/*.js requests on initial load, got ${JSON.stringify(unitRequests)}`,
      );

      // Level -> Course/Unit -> Chapter UI assertions
      assert.ok(await page.locator("button.stem-unit-btn").isVisible(), `${app.dir}: button.stem-unit-btn visible`);
      const pillCount = await page.locator(".stem-chapter-pill").count();
      assert.ok(pillCount >= 6, `${app.dir}: concise unit pills >= 6 (got ${pillCount})`);
      assert.equal(await page.locator('select[aria-label="Chapter"]').count(), 0, `${app.dir}: 0 duplicate select`);
      assert.equal(await page.locator(".practice-link").count(), 0, `${app.dir}: 0 .practice-link`);

      const tierFooter = page.locator("p.stem-tier-footer");
      assert.equal(await tierFooter.count(), 1, `${app.dir}: single p.stem-tier-footer`);
      assert.ok(await tierFooter.isVisible(), `${app.dir}: p.stem-tier-footer visible`);
      assert.ok((await tierFooter.innerText()).trim().length >= 3, `${app.dir}: tier footer non-empty`);

      // Language pills own-reading & Chrome-first speech selection online
      for (const langCode of ["zh-CN", "zh-HK"]) {
        assert.equal(
          await page.locator(`.stem-lang-pill[data-lang="${langCode}"]`).evaluate((el) =>
            el.hasAttribute("data-own-reading"),
          ),
          true,
          `${app.dir}: ${langCode} pill has data-own-reading`,
        );
      }
      const onlineVoices = await page.evaluate(() => ({
        en: BabyApps.chooseVoice("en-CA")?.voiceURI,
        fr: BabyApps.chooseVoice("fr-CA")?.voiceURI,
        zh: BabyApps.chooseVoice("zh-CN")?.voiceURI,
        yue: BabyApps.chooseVoice("zh-HK")?.voiceURI,
      }));
      assert.deepEqual(
        onlineVoices,
        { en: "google-en", fr: "google-fr", zh: "google-zh", yue: "google-yue" },
        `${app.dir}: online chooses Chrome/Google voices first`,
      );

      // Mobile fit at 390x844 (and 320x900 on baby_rl)
      const mobileVps = app.dir === "baby_rl"
        ? [{ width: 390, height: 844 }, { width: 320, height: 900 }]
        : [{ width: 390, height: 844 }];
      for (const mvp of mobileVps) {
        await page.setViewportSize(mvp);
        const mFit = await page.evaluate(() => {
          const bar = document.querySelector(".stem-chapter-bar")?.getBoundingClientRect();
          return {
            sw: document.documentElement.scrollWidth,
            iw: window.innerWidth,
            barRight: bar ? Math.round(bar.right) : 0,
          };
        });
        assert.ok(
          mFit.sw <= mFit.iw + 2,
          `${app.dir}: mobile fit ${mFit.sw} <= ${mFit.iw} at ${mvp.width}x${mvp.height}`,
        );
        assert.ok(
          mFit.barRight <= mvp.width + 2,
          `${app.dir}: .stem-chapter-bar fits ${mFit.barRight} <= ${mvp.width} at ${mvp.width}x${mvp.height}`,
        );
      }

      // Zero desktop scroll at 800x600 (closed & open biggerIdea)
      await page.setViewportSize({ width: 800, height: 600 });
      for (const openIdea of [false, true]) {
        const details = page.locator("details.stem-bigger-idea");
        if ((await details.evaluate((el) => el.open)) !== openIdea) {
          await details.locator("summary").click();
        }
        const fit = await page.evaluate(() => ({
          sh: document.documentElement.scrollHeight,
          ih: window.innerHeight,
          sw: document.documentElement.scrollWidth,
          iw: window.innerWidth,
        }));
        assert.ok(
          fit.sh <= fit.ih + 2 && fit.sw <= fit.iw + 2,
          `${app.dir}: 800x600 zero-scroll (ideaOpen=${openIdea}) got ${fit.sh}x${fit.sw}`,
        );
      }
      if (await page.locator("details.stem-bigger-idea").evaluate((el) => el.open)) {
        await page.locator("details.stem-bigger-idea summary").click();
      }

      // Restore 1024x768 & open dialog.stem-chapter-dialog
      await page.setViewportSize({ width: 1024, height: 768 });
      await page.locator("button.stem-all-btn").click();
      const dialog = page.locator("dialog.stem-chapter-dialog");
      assert.ok(await dialog.evaluate((el) => el.open), `${app.dir}: dialog opens`);

      const modalInfo = await dialog.evaluate((dlg) => {
        const cards = [...dlg.querySelectorAll(".stem-dialog-card")].map((c) => c.dataset.chapterId);
        const groups = [...dlg.querySelectorAll(".stem-dialog-unit-group")];
        const heads = groups.map((g) => g.querySelector(".stem-dialog-unit-head")?.textContent.trim() || "");
        return { cards, groupCount: groups.length, heads };
      });
      const totalChapters = modalInfo.cards.length;
      assert.ok(
        totalChapters >= 60 && totalChapters <= 100,
        `${app.dir}: 60 <= totalChapters <= 100 (got ${totalChapters})`,
      );
      assert.ok(
        pillCount < totalChapters,
        `${app.dir}: concise pills (${pillCount}) < totalChapters (${totalChapters})`,
      );
      assert.equal(
        new Set(modalInfo.cards).size,
        totalChapters,
        `${app.dir}: all ${totalChapters} chapter IDs distinct`,
      );
      assert.ok(modalInfo.groupCount >= 8, `${app.dir}: >= 8 .stem-dialog-unit-group (got ${modalInfo.groupCount})`);
      assert.ok(modalInfo.heads.every((h) => h.length > 0), `${app.dir}: all unit heads non-empty`);

      for (const tier of [...TIERS, "extra"]) {
        const btn = dialog.locator(`.stem-tier-filter[data-tier="${tier}"]`);
        assert.equal(await btn.count(), 1, `${app.dir}: tier filter "${tier}" exists`);
        await btn.click();
        const cnt = await dialog.locator(".stem-dialog-card").count();
        assert.ok(cnt >= 6, `${app.dir}: tier "${tier}" has >= 6 chapters (got ${cnt})`);
      }
      await dialog.locator('.stem-tier-filter[data-tier="all"]').click();

      // Unloaded-unit search & 2-tap modal jump to Unit 3 (and Unit 8)
      const u3First = dialog.locator(".stem-dialog-unit-group").nth(2).locator(".stem-dialog-card").first();
      const u3Id = await u3First.getAttribute("data-chapter-id");
      const u3Title = (await u3First.locator(".stem-dialog-card-title span:last-child").innerText()).trim();
      await dialog.locator(".stem-dialog-search").fill(u3Title.slice(0, 10));
      assert.ok(
        (await dialog.locator(`.stem-dialog-card[data-chapter-id="${u3Id}"]`).count()) >= 1,
        `${app.dir}: unloaded Unit 3 search matches "${u3Title}"`,
      );
      await dialog.locator(".stem-dialog-search").fill("");

      unitRequests = [];
      await dialog.locator(`.stem-dialog-card[data-chapter-id="${u3Id}"]`).click();
      assert.equal(await dialog.evaluate((el) => el.open), false, `${app.dir}: dialog closes on jump`);
      await page.waitForFunction(
        (id) =>
          document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
          Boolean(document.querySelector(".stem-stage svg, .stem-stage canvas")) &&
          !document.querySelector(".stem-stage-loading"),
        u3Id,
      );
      assert.ok(
        unitRequests.some((u) => /\/units\/u3-/.test(u)),
        `${app.dir}: Unit 3 script loaded on demand (${JSON.stringify(unitRequests)})`,
      );

      // Jump to Unit 8 via .stem-unit-btn -> modal
      await page.locator("button.stem-unit-btn").click();
      assert.ok(await dialog.evaluate((el) => el.open), `${app.dir}: .stem-unit-btn opens dialog`);
      const u8First = dialog.locator(".stem-dialog-unit-group").last().locator(".stem-dialog-card").first();
      const u8Id = await u8First.getAttribute("data-chapter-id");
      unitRequests = [];
      await u8First.click();
      await page.waitForFunction(
        (id) =>
          document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
          Boolean(document.querySelector(".stem-stage svg, .stem-stage canvas")) &&
          !document.querySelector(".stem-stage-loading"),
        u8Id,
      );
      assert.ok(
        unitRequests.some((u) => /\/units\/u8-/.test(u)),
        `${app.dir}: Unit 8 script loaded on demand (${JSON.stringify(unitRequests)})`,
      );

      // Verify biggerIdea collapsed->open->closed, zero NaN/Infinity/undefined, zero range, overflow, >=44px controls
      for (const loadedId of [u8Id]) {
        const details = page.locator("details.stem-bigger-idea");
        assert.equal(await details.evaluate((el) => el.open), false, `${app.dir}/${loadedId}: biggerIdea starts collapsed`);
        await details.locator("summary").click();
        assert.equal(await details.evaluate((el) => el.open), true, `${app.dir}/${loadedId}: biggerIdea opens`);
        assert.ok(
          (await details.locator(".stem-idea-summary").innerText()).trim().length > 10,
          `${app.dir}/${loadedId}: non-empty biggerIdea summary`,
        );
        await details.locator("summary").click();

        assert.equal(
          await page.locator('.stem-app input[type="range"]').count(),
          0,
          `${app.dir}/${loadedId}: 0 range sliders inside .stem-app`,
        );

        const texts = await page.evaluate(() => ({
          stage: document.querySelector(".stem-stage")?.textContent || "",
          readout: document.querySelector(".stem-readout")?.textContent || "",
          status: document.querySelector(".stem-status-pill")?.textContent || "",
        }));
        for (const [zone, txt] of Object.entries(texts)) {
          assert.ok(
            !/\bNaN\b|\bInfinity\b|\bundefined\b/.test(txt),
            `${app.dir}/${loadedId} ${zone} clean of NaN/Infinity/undefined: ${txt}`,
          );
        }

        const metrics = await collectOverflowAndTouchMetrics(page);
        assert.deepEqual(metrics.svgOverflows, [], `${app.dir}/${loadedId}: 0 SVG text-in-box overflows`);
        assert.equal(metrics.pillOverflow, false, `${app.dir}/${loadedId}: status pill not clipped`);
        assert.deepEqual(metrics.badReadoutLabels, [], `${app.dir}/${loadedId}: readout labels clean`);
        assert.deepEqual(metrics.clippedButtons, [], `${app.dir}/${loadedId}: control buttons not clipped`);
        assert.deepEqual(metrics.smallControls, [], `${app.dir}/${loadedId}: all controls >= 44x44px`);
      }

      // Direct visual manipulation (ctx.handle drag or stage click) on jumped chapter, else on dragChapter
      const manipulatedHere = await testVisualManipulation(page, `${app.dir}/${u8Id}`);
      if (!manipulatedHere) {
        const sep = app.roboticsMode ? "?mode=robotics&" : "?";
        await page.goto(`${base}/${app.dir}/index.html${sep}chapter=${app.dragChapter}`);
        await page.waitForFunction(
          (id) =>
            document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
            Boolean(document.querySelector(".stem-stage svg, .stem-stage canvas")) &&
            !document.querySelector(".stem-stage-loading"),
          app.dragChapter,
        );
        const okDrag = await testVisualManipulation(page, `${app.dir}/${app.dragChapter}`);
        assert.ok(okDrag, `${app.dir}: direct visual manipulation mutated state/readout`);
      }
    }

    // Offline fallback for BabyApps.chooseVoice
    await auditCtx.setOffline(true);
    const offlineVoices = await page.evaluate(() => ({
      en: BabyApps.chooseVoice("en-CA")?.voiceURI,
      fr: BabyApps.chooseVoice("fr-CA")?.voiceURI,
      zh: BabyApps.chooseVoice("zh-CN")?.voiceURI,
      yue: BabyApps.chooseVoice("zh-HK")?.voiceURI,
    }));
    assert.deepEqual(
      offlineVoices,
      { en: "samantha", fr: "amelie", zh: "tingting", yue: "sinji" },
      "offline BabyApps.chooseVoice falls back to local natural voices",
    );
    await auditCtx.setOffline(false);

    assert.deepEqual(pageErrors, [], `0 pageerrors in ${TARGET_APPS.length}-app audit: ${JSON.stringify(pageErrors)}`);
    assert.deepEqual(consoleErrors, [], `0 console.errors in ${TARGET_APPS.length}-app audit: ${JSON.stringify(consoleErrors)}`);
    console.log(`PASS All-${TARGET_APPS.length}-App Curriculum, Lazy Loading, Navigation & UX Audit`);

    // =========================================================================
    // 4. Home (index.html) Tier Footers
    // =========================================================================
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(`${base}/index.html`);
    await page.evaluate(() => {
      document.getElementById("locked")?.remove();
      document.getElementById("content").hidden = false;
    });
    for (const slug of HOME_TIER_FOOT_APPS) {
      const card = page.locator(`.app-card[href="baby_${slug}/index.html"]`);
      assert.equal(await card.count(), 1, `Home card present for baby_${slug}`);
      const foot = card.locator("span.card-tier-foot");
      assert.equal(await foot.count(), 1, `baby_${slug}: single span.card-tier-foot`);
      assert.equal((await foot.innerText()).trim(), "3–6 → PhD", `baby_${slug}: tier foot shows "3–6 → PhD"`);
      const clutter = await card.locator(".stem-tier-badge, .badge, .tier-badge").count();
      assert.equal(clutter, 0, `baby_${slug}: zero badge clutter`);
    }
    console.log(
      `PASS Home Tier Footers (${HOME_TIER_FOOT_APPS.length}/${HOME_TIER_FOOT_APPS.length} show '3–6 → PhD' with zero badge clutter)`,
    );
  } finally {
    await auditCtx.close();
  }

  // =========================================================================
  // 3. Offline Unit-Pack Traversal Verification (baby_algebra, baby_circuits, baby_rl)
  // =========================================================================
  const offlineCtx = await browser.newContext({ viewport: { width: 1024, height: 768 } });
  const offPage = await offlineCtx.newPage();
  const offPageErrors = [];
  const offConsoleErrors = [];
  const offReqFailed = [];
  offPage.on("pageerror", (e) => offPageErrors.push(`${offPage.url()}: ${e.message}`));
  offPage.on("console", (msg) => {
    if (msg.type() === "error") offConsoleErrors.push(`${offPage.url()}: ${msg.text()}`);
  });
  offPage.on("requestfailed", (req) => offReqFailed.push(req.url()));

  try {
    await offPage.goto(`${base}/index.html`);
    await offPage.evaluate(async () => {
      await navigator.serviceWorker.register("./sw.js", { scope: "./" });
      const reg = await navigator.serviceWorker.ready;
      if (reg.active && reg.active.state !== "activated") {
        await new Promise((res) => {
          reg.active.addEventListener("statechange", () => {
            if (reg.active.state === "activated") res();
          });
        });
      }
    });
    await offPage.reload();
    await offPage.waitForFunction(() => navigator.serviceWorker.controller !== null, null, { timeout: 15000 });

    // Confirm sampled unit packs are present in SW cache before going offline
    const cachedSampleOk = await offPage.evaluate(async () => {
      const cache = await caches.open("baby-apps-v37-release");
      const keys = (await cache.keys()).map((r) => new URL(r.url).pathname);
      return [
        "/baby_algebra/units/u4-polynomial-algebra.js",
        "/baby_algebra/units/u8-extra-frontier-labs.js",
        "/baby_circuits/units/u4-mna-analog-devices.js",
        "/baby_circuits/units/u8-extra-labs.js",
        "/baby_rl/units/u4-td-planning-vfa.js",
        "/baby_rl/units/u8-extra-frontiers.js",
      ].every((p) => keys.some((k) => k.endsWith(p)));
    });
    assert.ok(cachedSampleOk, "SW CORE cached Unit 4 & Unit 8 packs for sampled apps");

    await offlineCtx.setOffline(true);

    for (const appDir of ["baby_algebra", "baby_circuits", "baby_rl"]) {
      // Unit 1 offline
      await offPage.goto(`${base}/${appDir}/index.html`);
      await offPage.waitForSelector(".stem-svg");
      assert.ok(await offPage.locator("button.stem-unit-btn").isVisible(), `${appDir} offline: Unit 1 loaded`);

      // Jump Unit 1 -> Unit 4 offline via All Chapters dialog
      await offPage.locator("button.stem-all-btn").click();
      const dlg = offPage.locator("dialog.stem-chapter-dialog");
      const u4Id = await dlg.locator(".stem-dialog-unit-group").nth(3).locator(".stem-dialog-card").first().getAttribute("data-chapter-id");
      await dlg.locator(`.stem-dialog-card[data-chapter-id="${u4Id}"]`).click();
      await offPage.waitForFunction(
        (id) =>
          document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
          Boolean(document.querySelector(".stem-svg")) &&
          !document.querySelector(".stem-stage-loading"),
        u4Id,
      );

      // Jump Unit 4 -> Unit 8 offline via .stem-unit-btn
      await offPage.locator("button.stem-unit-btn").click();
      const u8Id = await dlg.locator(".stem-dialog-unit-group").last().locator(".stem-dialog-card").first().getAttribute("data-chapter-id");
      await dlg.locator(`.stem-dialog-card[data-chapter-id="${u8Id}"]`).click();
      await offPage.waitForFunction(
        (id) =>
          document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
          Boolean(document.querySelector(".stem-svg")) &&
          !document.querySelector(".stem-stage-loading"),
        u8Id,
      );

      // Exercise interactive handle or control offline
      const interacted = await testVisualManipulation(offPage, `offline/${appDir}/${u8Id}`);
      if (!interacted && (await offPage.locator(".stem-controls button").count()) > 0) {
        const before = await offPage.locator(".stem-readout").innerText();
        await offPage.locator(".stem-controls button").first().click();
        await offPage.waitForTimeout(40);
        const after = await offPage.locator(".stem-readout").innerText();
        assert.ok(after.length > 0 && !/\bNaN\b|\bundefined\b/.test(after), `offline/${appDir}/${u8Id}: control works (${before} -> ${after})`);
      }
    }

    assert.deepEqual(offReqFailed, [], `0 failed requests offline: ${JSON.stringify(offReqFailed)}`);
    assert.deepEqual(offPageErrors, [], `0 pageerrors offline: ${JSON.stringify(offPageErrors)}`);
    assert.deepEqual(offConsoleErrors, [], `0 console.errors offline: ${JSON.stringify(offConsoleErrors)}`);
    console.log("PASS Offline Unit-Pack Traversal (baby_algebra, baby_circuits, baby_rl: Unit 1 -> Unit 4 -> Unit 8)");
  } finally {
    await offlineCtx.close();
  }
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
