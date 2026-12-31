/* Dedicated black-box acceptance & mathematical verification for RL Buddy Lab (baby_rl/). */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");

const base = process.env.BABY_APPS_URL || "http://127.0.0.1:8000";

const RL_FILES = [
  "baby_rl/index.html",
  "baby_rl/style.css",
  "baby_rl/characters.js",
  "baby_rl/rl-engine.js",
  "baby_rl/app.js",
];

const FORBIDDEN_EMOJIS = ["🛝", "🪄", "🫀", "🪞", "🛞", "🫶", "🪨", "🪙", "🪜", "🪟", "🪣", "🫧"];
const TIERS = ["3-6", "7-12", "hs", "ug", "ms", "phd"];
const EXPECTED_CHAPTERS = [
  "buddy-sandbox",
  "clicker-trainer",
  "mystery-bandits",
  "reward-hacking",
  "mdp-discount",
  "bellman-wave",
  "qlearning-sarsa",
  "traces-dyna",
  "actor-critic",
  "ppo-clip",
  "rlhf-preferences",
  "curiosity-sim2real",
];
const EXPECTED_CHARACTERS = ["orb", "explorer", "puppy", "bird", "rover", "frog", "cat"];

function checkStaticInvariants() {
  for (const file of RL_FILES) {
    assert.ok(fs.existsSync(file), `Expected file exists: ${file}`);
    const raw = fs.readFileSync(file, "utf8");
    for (const bad of FORBIDDEN_EMOJIS) {
      assert.ok(!raw.includes(bad), `${file} must not contain forbidden emoji ${bad}`);
    }
  }

  const html = fs.readFileSync("baby_rl/index.html", "utf8");
  for (const dep of [
    "../assets/style.css",
    "../assets/stem-studio.css",
    "style.css",
    "../assets/app.js",
    "../assets/stem-studio.js",
    "characters.js",
    "rl-engine.js",
    "app.js",
  ]) {
    assert.ok(html.includes(dep), `baby_rl/index.html loads ${dep}`);
  }
}

async function dragHandle(page, handleLocator, dx = 48, dy = -28) {
  const box = await handleLocator.boundingBox();
  assert.ok(box && box.width > 0 && box.height > 0, "handle has visible bounding box");
  const startX = box.x + box.width / 2;
  const startY = box.y + box.height / 2;
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + dx, startY + dy, { steps: 6 });
  await page.mouse.up();
}

async function assertSvgViewBoxBounds(page, label) {
  const clipped = await page.evaluate(() => {
    const svg = document.querySelector(".stem-svg");
    if (!svg) return [{ error: "missing .stem-svg" }];
    const vb = svg.getAttribute("viewBox");
    if (vb !== "0 0 640 400") return [{ error: `unexpected viewBox "${vb}"` }];
    const sr = svg.getBoundingClientRect();
    const out = [];
    for (const el of svg.querySelectorAll("path, polygon, circle, rect, line")) {
      if (el.closest("defs, clipPath") || el.classList.contains("stem-handle-hit")) continue;
      const cs = getComputedStyle(el);
      if (cs.display === "none" || cs.visibility === "hidden" || Number(cs.opacity) === 0) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 && r.height === 0) continue;
      if (
        r.left < sr.left - 3 ||
        r.right > sr.right + 3 ||
        r.top < sr.top - 3 ||
        r.bottom > sr.bottom + 3
      ) {
        out.push({
          tag: el.tagName,
          cls: el.getAttribute("class") || "",
          left: Math.round(r.left - sr.left),
          right: Math.round(r.right - sr.right),
          top: Math.round(r.top - sr.top),
          bottom: Math.round(r.bottom - sr.bottom),
        });
      }
    }
    return out;
  });
  assert.deepEqual(clipped, [], `All visible SVG shapes inside 0 0 640 400 bounds (${label})`);
}

function parseRgb(str) {
  const m = String(str || "").match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([0-9.]+))?\)/i);
  if (!m) return null;
  return {
    r: Number(m[1]),
    g: Number(m[2]),
    b: Number(m[3]),
    a: m[4] == null ? 1 : Number(m[4]),
  };
}

function luminance({ r, g, b }) {
  const ch = [r, g, b].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

async function assertSvgThemeContrast(page, label) {
  const results = {};
  for (const theme of ["light", "dark"]) {
    await page.evaluate((t) => BabyApps.setTheme(t), theme);
    results[theme] = await page.evaluate(() => {
      const rootInk = getComputedStyle(document.documentElement).getPropertyValue("--ink").trim();
      const texts = [...document.querySelectorAll(".stem-svg text")]
        .filter((el) => {
          const cs = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return cs.display !== "none" && cs.visibility !== "hidden" && r.width > 0 && r.height > 0;
        })
        .map((el) => ({
          text: el.textContent.trim().slice(0, 24),
          attrFill: el.getAttribute("fill"),
          compFill: getComputedStyle(el).fill,
        }));
      return { rootInk, texts };
    });
    for (const t of results[theme].texts) {
      const c = parseRgb(t.compFill);
      assert.ok(c && c.a > 0, `${label} (${theme}): SVG text "${t.text}" has visible fill "${t.compFill}"`);
      if (!t.attrFill) {
        const lum = luminance(c);
        if (theme === "light") {
          assert.ok(lum < 0.45, `${label} (light): un-filled SVG text "${t.text}" is dark (lum=${lum.toFixed(2)})`);
        } else {
          assert.ok(lum > 0.45, `${label} (dark): un-filled SVG text "${t.text}" is light (lum=${lum.toFixed(2)})`);
        }
      }
    }
  }
  await page.evaluate(() => BabyApps.setTheme("light"));
}

function extractNumbers(text) {
  return [...String(text || "").matchAll(/-?\d+(?:\.\d+)?/g)].map((m) => Number(m[0]));
}

async function clickControlMatching(page, regex, desc) {
  const btn = page.locator(".stem-controls button", { hasText: regex }).first();
  assert.ok((await btn.count()) >= 1, `Control button exists: ${desc}`);
  await btn.click();
  return btn;
}

async function gotoRlChapter(page, chId) {
  await page.goto(`${base}/baby_rl/index.html?chapter=${chId}`);
  await page.waitForFunction(
    (id) =>
      document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === id &&
      Boolean(document.querySelector(".stem-stage svg")) &&
      !document.querySelector(".stem-stage-loading"),
    chId,
  );
}

(async () => {
  checkStaticInvariants();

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
    // 1. Mount & Chapter Inventory (concise Unit 1 pills + 60..100 chapters in modal across 6 tiers + extra)
    await page.goto(base + "/baby_rl/index.html");
    await page.waitForSelector(".stem-app");
    assert.equal(await page.locator("h1").count(), 1, "single h1");

    const globalsOk = await page.evaluate(() => ({
      hasChars: Boolean(window.RLCharacters && Array.isArray(window.RLCharacters.LIST)),
      charIds: (window.RLCharacters?.LIST || []).map((c) => (typeof c === "string" ? c : c.id)),
      hasEngine: Boolean(window.RLEngine),
    }));
    assert.ok(globalsOk.hasChars, "window.RLCharacters is exposed");
    assert.ok(globalsOk.hasEngine, "window.RLEngine is exposed");
    for (const id of EXPECTED_CHARACTERS) {
      assert.ok(globalsOk.charIds.includes(id), `RLCharacters.LIST includes "${id}"`);
    }

    assert.ok(await page.locator(".stem-unit-btn").isVisible(), "unit selector button visible");
    const pills = await page.locator(".stem-chapter-pill").evaluateAll((els) =>
      els.map((el) => ({ id: el.dataset.chapterId, tier: el.dataset.tier })),
    );
    assert.ok(pills.length >= 6, `Unit 1 shows concise pills >= 6 (got ${pills.length})`);

    await page.locator(".stem-all-btn").click();
    const dialog = page.locator("dialog.stem-chapter-dialog");
    assert.ok(await dialog.evaluate((el) => el.open), "All Chapters dialog opens");
    const dialogCards = await dialog.locator(".stem-dialog-card").evaluateAll((els) =>
      els.map((el) => ({ id: el.dataset.chapterId, tier: el.dataset.tier })),
    );
    assert.ok(
      dialogCards.length >= 60 && dialogCards.length <= 100,
      `modal shows 60..100 chapters (got ${dialogCards.length})`,
    );
    assert.ok(
      pills.length < dialogCards.length,
      `Unit 1 pills (${pills.length}) < total modal chapters (${dialogCards.length})`,
    );

    for (const tier of [...TIERS, "extra"]) {
      const tierBtn = dialog.locator(`.stem-tier-filter[data-tier="${tier}"]`);
      assert.equal(await tierBtn.count(), 1, `tier filter "${tier}" present in modal`);
      await tierBtn.click();
      const tierCount = await dialog.locator(".stem-dialog-card").count();
      assert.ok(tierCount >= 2, `tier "${tier}" has >= 2 chapters in modal (got ${tierCount})`);
    }
    await dialog.locator('.stem-tier-filter[data-tier="all"]').click();

    const dialogIds = dialogCards.map((c) => c.id);
    for (const id of EXPECTED_CHAPTERS) {
      assert.ok(dialogIds.includes(id), `modal directory includes core RL chapter "${id}"`);
    }

    // Modal jump across units (to mdp-discount in Unit 3) and back to buddy-sandbox
    const u1BtnText = (await page.locator(".stem-unit-btn").innerText()).trim();
    await dialog.locator('.stem-dialog-card[data-chapter-id="mdp-discount"]').click();
    assert.equal(await dialog.evaluate((el) => el.open), false, "modal closes on chapter select");
    await page.waitForFunction(
      () =>
        document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === "mdp-discount" &&
        Boolean(document.querySelector(".stem-stage svg")) &&
        !document.querySelector(".stem-stage-loading"),
    );
    assert.notEqual((await page.locator(".stem-unit-btn").innerText()).trim(), u1BtnText, "unit button updates on modal jump");
    await gotoRlChapter(page, "buddy-sandbox");

    // 2. All 7 SVG characters: switch, bounds, persistence across reload
    const charStripBtns = page.locator(".rl-char-strip button");
    assert.equal(await charStripBtns.count(), 7, "7 character selector buttons in .rl-char-strip");

    const charBtnBoxes = await charStripBtns.evaluateAll((els) =>
      els.map((el) => {
        const r = el.getBoundingClientRect();
        return {
          label: el.getAttribute("aria-label") || el.textContent.trim(),
          w: r.width,
          h: r.height,
          hasSvg: Boolean(el.querySelector("svg")),
        };
      }),
    );
    for (const b of charBtnBoxes) {
      assert.ok(b.hasSvg, `character button "${b.label}" renders inline SVG portrait`);
      assert.ok(b.w >= 44 && b.h >= 44, `character button "${b.label}" >= 44x44 (${b.w}x${b.h})`);
    }

    for (let i = 0; i < EXPECTED_CHARACTERS.length; i++) {
      const id = EXPECTED_CHARACTERS[i];
      const byAttr = page.locator(`.rl-char-strip button[data-char="${id}"]`);
      const btn = (await byAttr.count()) ? byAttr : charStripBtns.nth(i);
      await btn.click();
      await page.waitForTimeout(40);
      const activeChar = await page.evaluate(() =>
        document.querySelector(".stem-svg g.rl-char, .stem-svg g[data-char]")?.getAttribute("data-char"),
      );
      assert.equal(activeChar, id, `clicking character "${id}" renders <g data-char="${id}">`);
      await assertSvgViewBoxBounds(page, `character-${id}`);
    }

    // Persist chosen character across reload
    const persistId = "puppy";
    const persistBtn = page.locator(`.rl-char-strip button[data-char="${persistId}"]`);
    await ((await persistBtn.count()) ? persistBtn : charStripBtns.nth(2)).click();
    await page.reload();
    await page.waitForSelector(".stem-app");
    const persistedChar = await page.evaluate(() =>
      document.querySelector(".stem-svg g.rl-char, .stem-svg g[data-char]")?.getAttribute("data-char"),
    );
    assert.equal(persistedChar, persistId, "selected character persists across reload");

    // Reset back to orb for predictable baseline
    const orbBtn = page.locator('.rl-char-strip button[data-char="orb"]');
    await ((await orbBtn.count()) ? orbBtn : charStripBtns.nth(0)).click();
    console.log("PASS 7 SVG characters switching, persistence, and SVG bounds");

    // 3. All 12 chapters: layout, zero-scroll, touch targets, optional reading, contrast, speech, zero NaN
    for (let idx = 0; idx < EXPECTED_CHAPTERS.length; idx++) {
      const chId = EXPECTED_CHAPTERS[idx];
      await gotoRlChapter(page, chId);

      // Zero <input type="range">
      assert.equal(
        await page.locator('.stem-app input[type="range"]').count(),
        0,
        `${chId}: zero range sliders`,
      );

      // Visible stage + zero NaN/undefined
      const stageBox = await page.locator(".stem-stage svg").first().boundingBox();
      assert.ok(stageBox && stageBox.width > 100 && stageBox.height > 80, `${chId}: visible .stem-stage svg`);
      const textDump = await page.evaluate(() => ({
        stage: document.querySelector(".stem-stage")?.textContent || "",
        readout: document.querySelector(".stem-readout")?.textContent || "",
        status: document.querySelector(".stem-status-pill")?.textContent || "",
      }));
      for (const [zone, txt] of Object.entries(textDump)) {
        assert.ok(!/\bNaN\b|\bundefined\b/.test(txt), `${chId} ${zone} has no NaN/undefined: ${txt}`);
      }

      // Optional reading: collapsed by default, non-empty summary when opened
      const details = page.locator("details.stem-bigger-idea");
      assert.equal(await details.evaluate((el) => el.open), false, `${chId}: bigger idea starts collapsed`);
      await details.locator("summary").click();
      assert.equal(await details.evaluate((el) => el.open), true, `${chId}: bigger idea opens`);
      const summaryTxt = (await details.locator(".stem-idea-summary").innerText()).trim();
      assert.ok(summaryTxt.length > 10, `${chId}: non-empty biggerIdea.summary`);
      await details.locator("summary").click();

      // Language pills: zh-CN & zh-HK carry data-own-reading and no ruby
      for (const langCode of ["zh-CN", "zh-HK"]) {
        const pill = page.locator(`.stem-lang-pill[data-lang="${langCode}"]`);
        assert.equal(
          await pill.evaluate((el) => el.hasAttribute("data-own-reading")),
          true,
          `${chId}: ${langCode} has data-own-reading`,
        );
        assert.equal(
          await pill.locator("ruby, [data-reading]").count(),
          0,
          `${chId}: ${langCode} has no ruby`,
        );
      }

      // Primary button touch targets >= 44x44px
      const btnMetrics = await page.evaluate(() => {
        const sels = [
          ".stem-speak-btn",
          ".stem-lang-pill",
          ".stem-nav-btn",
          ".stem-all-btn",
          ".stem-controls button",
        ];
        const out = [];
        for (const sel of sels) {
          for (const el of document.querySelectorAll(sel)) {
            const cs = getComputedStyle(el);
            if (cs.display === "none" || cs.visibility === "hidden") continue;
            const r = el.getBoundingClientRect();
            if (r.width === 0 && r.height === 0) continue;
            out.push({
              sel,
              label: el.getAttribute("aria-label") || el.textContent.trim().slice(0, 20),
              w: r.width,
              h: r.height,
            });
          }
        }
        const sumRect = document.querySelector("details.stem-bigger-idea summary").getBoundingClientRect();
        return { buttons: out, summaryH: sumRect.height };
      });
      assert.ok(btnMetrics.summaryH >= 44, `${chId}: biggerIdea summary height >= 44px (${btnMetrics.summaryH})`);
      for (const b of btnMetrics.buttons) {
        assert.ok(
          b.w >= 43.5 && b.h >= 43.5,
          `${chId}: button "${b.label}" (${b.sel}) >= 44x44px (got ${b.w.toFixed(1)}x${b.h.toFixed(1)})`,
        );
      }

      // ViewBox bounds
      await assertSvgViewBoxBounds(page, chId);

      // Light/dark SVG contrast on representative text-bearing chapters
      if (["buddy-sandbox", "mdp-discount", "bellman-wave", "ppo-clip", "rlhf-preferences"].includes(chId)) {
        await assertSvgThemeContrast(page, chId);
      }

      // Zero-scroll at 1024x768, 768x1024, 800x600 (collapsed & open)
      for (const vp of [
        { width: 1024, height: 768 },
        { width: 768, height: 1024 },
        { width: 800, height: 600 },
      ]) {
        await page.setViewportSize(vp);
        for (const openIdea of [false, true]) {
          const isOpen = await details.evaluate((el) => el.open);
          if (isOpen !== openIdea) await details.locator("summary").click();
          const fit = await page.evaluate(() => ({
            sh: document.documentElement.scrollHeight,
            ih: window.innerHeight,
            sw: document.documentElement.scrollWidth,
            iw: window.innerWidth,
          }));
          assert.ok(
            fit.sh <= fit.ih + 2,
            `${chId} scrollHeight ${fit.sh} <= ${fit.ih} at ${vp.width}x${vp.height} (ideaOpen=${openIdea})`,
          );
          assert.ok(
            fit.sw <= fit.iw + 2,
            `${chId} scrollWidth ${fit.sw} <= ${fit.iw} at ${vp.width}x${vp.height} (ideaOpen=${openIdea})`,
          );
        }
        if (await details.evaluate((el) => el.open)) await details.locator("summary").click();
      }

      // Phone zero horizontal overflow at 390x844 and 320x900
      for (const pvp of [
        { width: 390, height: 844 },
        { width: 320, height: 900 },
      ]) {
        await page.setViewportSize(pvp);
        const fit = await page.evaluate(() => ({
          sw: document.documentElement.scrollWidth,
          iw: window.innerWidth,
        }));
        assert.ok(
          fit.sw <= fit.iw + 2,
          `${chId} zero horizontal overflow at ${pvp.width}x${pvp.height} (${fit.sw} <= ${fit.iw})`,
        );
      }

      await page.setViewportSize({ width: 1024, height: 768 });
    }
    console.log("PASS all 12 chapters layout, zero-scroll, mobile fit, touch targets, bounds, contrast, and biggerIdea");

    // 4. 4-language speech (online Chrome/Google & offline local fallback)
    await page.goto(`${base}/baby_rl/index.html?chapter=buddy-sandbox`);
    await page.waitForSelector(".stem-app");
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
      "4-language speech uses Chrome/Google voices online",
    );

    await context.setOffline(true);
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
      "4-language speech falls back to local natural voices offline",
    );
    await context.setOffline(false);
    console.log("PASS 4-language speech online/offline");

    // 5. Deterministic RL Math & Interactive Assertions
    // 5a. Ch.1 (buddy-sandbox): Paint tiles, Random Task (all 7 BFS-solvable), +100 Ep raises return, Show Off reaches goal
    await page.goto(`${base}/baby_rl/index.html?chapter=buddy-sandbox`);
    await page.waitForSelector(".stem-app");

    // Select Wall or Treat brush and paint on the grid SVG
    await clickControlMatching(page, /Wall|🧱|Treat|⭐/i, "Ch.1 tile brush");
    const gridCellBox = await page.evaluate(() => {
      const rects = [...document.querySelectorAll(".stem-svg rect")].filter((r) => {
        const b = r.getBoundingClientRect();
        return b.width >= 30 && b.width <= 130 && b.height >= 30 && b.height <= 130;
      });
      if (!rects.length) return null;
      const mid = rects[Math.floor(rects.length / 2)];
      const b = mid.getBoundingClientRect();
      return {
        x: b.x + b.width / 2,
        y: b.y + b.height / 2,
        beforeFills: rects.map((r) => r.getAttribute("fill") || r.getAttribute("class") || ""),
      };
    });
    assert.ok(gridCellBox, "Ch.1 renders grid tile rects");
    await page.mouse.click(gridCellBox.x, gridCellBox.y);
    await page.waitForTimeout(40);
    const gridChanged = await page.evaluate((beforeFills) => {
      const rects = [...document.querySelectorAll(".stem-svg rect")].filter((r) => {
        const b = r.getBoundingClientRect();
        return b.width >= 30 && b.width <= 130 && b.height >= 30 && b.height <= 130;
      });
      const afterFills = rects.map((r) => r.getAttribute("fill") || r.getAttribute("class") || "");
      return JSON.stringify(beforeFills) !== JSON.stringify(afterFills);
    }, gridCellBox.beforeFills);
    assert.ok(gridChanged, "Ch.1 painting a tile updates the SVG grid");

    // Click Random Task button & verify UI updates + test all 7 RLEngine.generateRandomTask templates for BFS solvability
    const randomBtn = await clickControlMatching(page, /Random Task/i, "Ch.1 Random Task");
    await page.waitForTimeout(40);
    await randomBtn.click();
    await page.waitForTimeout(40);
    assert.ok(
      !/\bNaN\b|\bundefined\b/.test(await page.locator(".stem-readout").innerText()),
      "Ch.1 Random Task readout clean",
    );

    const bfsReport = await page.evaluate(() => {
      const E = window.RLEngine;
      if (!E || typeof E.generateRandomTask !== "function") {
        return { error: "RLEngine.generateRandomTask missing" };
      }
      const mkRng =
        typeof E.mulberry32 === "function"
          ? E.mulberry32
          : (seed) => {
              let a = seed >>> 0;
              return () => {
                a = (a + 0x6d2b79f5) | 0;
                let t = Math.imul(a ^ (a >>> 15), 1 | a);
                t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
                return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
              };
            };

      const taskTypes = [
        "treat-dash",
        "fetch-return",
        "star-collector",
        "switch-gate",
        "patrol-dance",
        "slippery-island",
        "tidy-room",
      ];

      function bfsReachable(grid, w, h, startIdx, isBlocked, isTarget) {
        const q = [startIdx];
        const seen = new Set([startIdx]);
        while (q.length) {
          const cur = q.shift();
          if (isTarget(cur)) return true;
          const cx = cur % w;
          const cy = Math.floor(cur / w);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
            const nIdx = ny * w + nx;
            if (seen.has(nIdx) || isBlocked(grid[nIdx], nIdx)) continue;
            seen.add(nIdx);
            q.push(nIdx);
          }
        }
        return false;
      }

      function pushBfsReachable(grid, w, h, startAgent, startCrate, goalPad, isWall) {
        const key = (a, c) => `${a}:${c}`;
        const q = [[startAgent, startCrate]];
        const seen = new Set([key(startAgent, startCrate)]);
        while (q.length) {
          const [a, c] = q.shift();
          if (c === goalPad) return true;
          const ax = a % w;
          const ay = Math.floor(a / w);
          for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
            const nx = ax + dx;
            const ny = ay + dy;
            if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
            const na = ny * w + nx;
            if (isWall(grid[na])) continue;
            let nc = c;
            if (na === c) {
              const bx = nx + dx;
              const by = ny + dy;
              if (bx < 0 || bx >= w || by < 0 || by >= h) continue;
              const nextC = by * w + bx;
              if (isWall(grid[nextC])) continue;
              nc = nextC;
            }
            const k = key(na, nc);
            if (!seen.has(k)) {
              seen.add(k);
              q.push([na, nc]);
            }
          }
        }
        return false;
      }

      const T = E.TILES;
      const failures = [];
      for (const type of taskTypes) {
        for (let seed = 1; seed <= 5; seed++) {
          const env = E.generateRandomTask(mkRng(seed * 97 + type.length), type);
          const w = env?.cols;
          const h = env?.rows;
          const tiles = env?.tiles;
          const start = env?.start;
          if (!w || !h || !tiles || start == null) {
            failures.push({ type, seed, reason: "missing grid dimensions/tiles" });
            continue;
          }
          const isWallLike = (v) => v === T.WALL || v === T.HAZARD;
          if (type === "tidy-room") {
            const ok = pushBfsReachable(
              tiles,
              w,
              h,
              start,
              env.crateStart,
              env.padCell,
              (v) => v === T.WALL,
            );
            if (!ok) failures.push({ type, seed, reason: "tidy-room failed push-BFS" });
          } else if (type === "switch-gate") {
            const sw = env.switchCell;
            const gl = env.goal;
            const ok1 = bfsReachable(tiles, w, h, start, (v) => isWallLike(v) || v === T.DOOR, (i) => i === sw);
            const ok2 = bfsReachable(tiles, w, h, sw, isWallLike, (i) => i === gl);
            if (!ok1 || !ok2) failures.push({ type, seed, reason: `switch-gate ok1=${ok1} ok2=${ok2}` });
          } else if (type === "fetch-return") {
            const ball = env.fetchBallCell;
            const home = env.goal;
            const ok1 = bfsReachable(tiles, w, h, start, isWallLike, (i) => i === ball);
            const ok2 = bfsReachable(tiles, w, h, ball, isWallLike, (i) => i === home);
            if (!ok1 || !ok2) failures.push({ type, seed, reason: `fetch-return ok1=${ok1} ok2=${ok2}` });
          } else if (type === "star-collector") {
            const targets = env.starCells || [];
            const ok = targets.length > 0 && targets.every((tIdx) => bfsReachable(tiles, w, h, start, isWallLike, (i) => i === tIdx));
            if (!ok) failures.push({ type, seed, reason: "star-collector unreachable star" });
          } else if (type === "patrol-dance") {
            const ok1 = bfsReachable(tiles, w, h, start, isWallLike, (i) => i === env.beaconA);
            const ok2 = bfsReachable(tiles, w, h, env.beaconA, isWallLike, (i) => i === env.beaconB);
            if (!ok1 || !ok2) failures.push({ type, seed, reason: `patrol-dance ok1=${ok1} ok2=${ok2}` });
          } else {
            const ok = bfsReachable(tiles, w, h, start, isWallLike, (i) => i === env.goal);
            if (!ok) failures.push({ type, seed, reason: "start->goal unreachable" });
          }
        }
      }
      return { failures };
    });
    assert.deepEqual(bfsReport, { failures: [] }, "All 7 Random Task templates produce BFS-solvable tasks");

    // Reset to default Treat Dash / clean map, train +100 Ep, and Show Off
    await page.goto(`${base}/baby_rl/index.html?chapter=buddy-sandbox`);
    await page.waitForSelector(".stem-app");
    const beforeBurst = await page.locator(".stem-readout").innerText();
    await clickControlMatching(page, /\+100/i, "Ch.1 +100 Ep");
    await page.waitForTimeout(80);
    const afterBurst1 = await page.locator(".stem-readout").innerText();
    assert.notEqual(beforeBurst, afterBurst1, "Ch.1 +100 Ep updates readout");
    await clickControlMatching(page, /\+100/i, "Ch.1 +100 Ep second burst");
    await page.waitForTimeout(80);

    await clickControlMatching(page, /Show Off/i, "Ch.1 Show Off");
    await page.waitForTimeout(900);
    const showStatus = await page.locator(".stem-status-pill").innerText();
    assert.ok(!/\bNaN\b|\bundefined\b/.test(showStatus), `Ch.1 Show Off status clean: ${showStatus}`);
    assert.ok(!/infinite|frozen/i.test(showStatus), "Ch.1 Show Off avoids infinite loop");
    console.log("PASS Ch.1 sandbox tile paint, 7 BFS-verified random tasks, +100 Ep, and Show Off");

    // 5b. Ch.2 (clicker-trainer): Repeated 👍 Yummy increases selection probability π(toy)
    await gotoRlChapter(page, "clicker-trainer");
    const readoutBeforeClicker = await page.locator(".stem-readout").innerText();
    const yummyBtn = page.locator(".stem-controls button", { hasText: /Yummy|👍/i }).first();
    assert.ok((await yummyBtn.count()) >= 1, "Ch.2 👍 Yummy button present");
    for (let k = 0; k < 4; k++) {
      await yummyBtn.click();
      await page.waitForTimeout(160);
    }
    const readoutAfterClicker = await page.locator(".stem-readout").innerText();
    assert.notEqual(readoutBeforeClicker, readoutAfterClicker, "Ch.2 👍 Yummy shifts trick probabilities");
    const clickerNums = extractNumbers(readoutAfterClicker);
    assert.ok(clickerNums.some((n) => n > 25), `Ch.2 rewarded toy probability rises above 25%: ${readoutAfterClicker}`);

    // 5c. Ch.5 (mdp-discount): Dragging .stem-handle updates state/policy/readout
    await gotoRlChapter(page, "mdp-discount");
    assert.equal(await page.locator("details.stem-bigger-idea").evaluate((el) => el.open), false);
    const beforeMdp = await page.evaluate(() => ({
      transform: document.querySelector(".stem-stage .stem-handle")?.getAttribute("transform"),
      readout: document.querySelector(".stem-readout")?.textContent || "",
      status: document.querySelector(".stem-status-pill")?.textContent || "",
    }));
    await dragHandle(page, page.locator(".stem-stage .stem-handle").first(), 48, -28);
    await page.waitForTimeout(60);
    const afterMdp = await page.evaluate(() => ({
      transform: document.querySelector(".stem-stage .stem-handle")?.getAttribute("transform"),
      readout: document.querySelector(".stem-readout")?.textContent || "",
      status: document.querySelector(".stem-status-pill")?.textContent || "",
    }));
    assert.ok(
      beforeMdp.transform !== afterMdp.transform ||
        beforeMdp.readout !== afterMdp.readout ||
        beforeMdp.status !== afterMdp.status,
      "Ch.5 dragging .stem-handle updates MDP state/policy/readout",
    );

    // 5d. Ch.6 (bellman-wave): Value Iteration sweeps strictly decrease max ΔV -> 0
    await gotoRlChapter(page, "bellman-wave");
    const sweepBtn = page.locator(".stem-controls button", { hasText: /Sweep/i }).first();
    assert.ok((await sweepBtn.count()) >= 1, "Ch.6 Sweep All button present");
    const deltas = [];
    for (let s = 0; s < 5; s++) {
      await sweepBtn.click();
      await page.waitForTimeout(40);
      const txt = await page.locator(".stem-readout").innerText();
      const m = txt.match(/ΔV[^0-9-]*([0-9.]+)/i);
      if (m) deltas.push(Number(m[1]));
    }
    assert.ok(deltas.length >= 3, `Ch.6 readout reports numeric max ΔV across sweeps: ${deltas}`);
    assert.ok(deltas[deltas.length - 1] < deltas[0], `Ch.6 max ΔV decreases strictly (${deltas[0]} -> ${deltas[deltas.length - 1]})`);

    // 5e. Ch.7 (qlearning-sarsa): Burst training diverges between Q-Learning and SARSA at ε=0.15
    await gotoRlChapter(page, "qlearning-sarsa");
    const eps15Btn = page.locator(".stem-controls button", { hasText: /15%|0\.15/i }).first();
    if (await eps15Btn.count()) await eps15Btn.click();
    await clickControlMatching(page, /\+250|\+100|Train|Burst|Race/i, "Ch.7 burst training");
    await page.waitForTimeout(60);
    const cliffText = await page.locator(".stem-readout").innerText();
    assert.match(cliffText, /Q-Learning/i, "Ch.7 readout includes Q-Learning");
    assert.match(cliffText, /SARSA/i, "Ch.7 readout includes SARSA");
    assert.ok(!/\bNaN\b/.test(cliffText), "Ch.7 readout has zero NaN");
    const qOnlineMatch = cliffText.match(/Q-Learning Online\s*(-?[0-9.]+)/i);
    const sOnlineMatch = cliffText.match(/SARSA Online\s*(-?[0-9.]+)/i);
    const stepsMatch = cliffText.match(/Path Steps \(Q \/ S\)\s*([0-9]+)\s*\/\s*([0-9]+)/i);
    assert.ok(qOnlineMatch && sOnlineMatch && stepsMatch, `Ch.7 numeric metrics present: ${cliffText}`);
    const qOnline = Number(qOnlineMatch[1]);
    const sOnline = Number(sOnlineMatch[1]);
    const qSteps = Number(stepsMatch[1]);
    const sSteps = Number(stepsMatch[2]);
    assert.ok(sOnline > qOnline, `Ch.7 SARSA online return (${sOnline}) > Q-Learning online return (${qOnline})`);
    assert.ok(qSteps <= sSteps, `Ch.7 Q-Learning greedy path (${qSteps}) <= SARSA detour (${sSteps})`);

    // 5f. Ch.10 (ppo-clip): PPO achieves lower D_KL / better stability than Unclipped PG (zero NaN)
    await gotoRlChapter(page, "ppo-clip");
    const trainBtn10 = page.locator(".stem-controls button", { hasText: /Step|Train|\+5|\+10|Update/i }).first();
    assert.ok((await trainBtn10.count()) >= 1, "Ch.10 update/train button present");

    const unclippedBtn = page.locator(".stem-controls button", { hasText: /Unclipped/i }).first();
    const ppoBtn = page.locator(".stem-controls button", { hasText: /PPO/i }).first();
    assert.ok((await unclippedBtn.count()) >= 1 && (await ppoBtn.count()) >= 1, "Ch.10 mode toggles present");

    await unclippedBtn.click();
    for (let i = 0; i < 4; i++) {
      await trainBtn10.click();
      await page.waitForTimeout(30);
    }
    const unclippedText = await page.locator(".stem-readout").innerText();
    assert.ok(!/\bNaN\b/.test(unclippedText), `Ch.10 Unclipped PG NaN-free: ${unclippedText}`);

    await ppoBtn.click();
    for (let i = 0; i < 4; i++) {
      await trainBtn10.click();
      await page.waitForTimeout(30);
    }
    const ppoText = await page.locator(".stem-readout").innerText();
    assert.ok(!/\bNaN\b/.test(ppoText), `Ch.10 PPO Clip NaN-free: ${ppoText}`);
    const extractKl = (txt) => {
      const m = txt.match(/(?:KL Step|Policy) D_?KL\s*([0-9.]+)/i) || txt.match(/D_?KL[^0-9-]*([0-9.]+)/i);
      return m ? Number(m[1]) : null;
    };
    const klUnclipped = extractKl(unclippedText);
    const klPpo = extractKl(ppoText);
    assert.ok(klUnclipped != null && klPpo != null, `Ch.10 reports numeric D_KL (${klUnclipped} vs ${klPpo})`);
    assert.ok(klPpo < klUnclipped, `Ch.10 PPO D_KL (${klPpo}) < Unclipped (${klUnclipped})`);

    // 5g. Ch.11 (rlhf-preferences): Preference comparisons shift weights; β changes D_KL monotonically
    await gotoRlChapter(page, "rlhf-preferences");
    const rlhfBefore = await page.locator(".stem-readout").innerText();
    const preferBtn = page.locator(".stem-controls button", { hasText: /Better|👈|👉/i }).first();
    assert.ok((await preferBtn.count()) >= 1, "Ch.11 preference comparison button present");
    for (let i = 0; i < 4; i++) {
      await preferBtn.click();
      await page.waitForTimeout(40);
    }
    const rlhfAfter = await page.locator(".stem-readout").innerText();
    assert.notEqual(rlhfBefore, rlhfAfter, "Ch.11 preference clicks shift reward weights/policy");

    const betaBtns = await page.locator(".stem-controls button", { hasText: /β=/i }).all();
    assert.ok(betaBtns.length >= 3, "Ch.11 β anchor chips present");
    const klsByBeta = [];
    for (const bBtn of betaBtns) {
      await bBtn.click();
      await page.waitForTimeout(30);
      const klVal = extractKl(await page.locator(".stem-readout").innerText());
      assert.ok(klVal != null, "Ch.11 reports numeric Policy D_KL");
      klsByBeta.push(klVal);
    }
    assert.ok(
      klsByBeta[0] > klsByBeta[1] && klsByBeta[1] > klsByBeta[2],
      `Ch.11 increasing β decreases D_KL monotonically: ${klsByBeta.join(" > ")}`,
    );

    // 5h. Ch.12 (curiosity-sim2real): Curiosity visits more unique states than ε-Greedy; Domain Randomization > Fixed Sim
    await gotoRlChapter(page, "curiosity-sim2real");
    const epsBtn12 = page.locator(".stem-controls button", { hasText: /Greedy|ε/i }).first();
    const curBtn12 = page.locator(".stem-controls button", { hasText: /Curiosity/i }).first();
    const runBtn12 = page.locator(".stem-controls button", { hasText: /Sweep|\+80|\+100|Train|Explore/i }).first();
    assert.ok(
      (await epsBtn12.count()) >= 1 && (await curBtn12.count()) >= 1 && (await runBtn12.count()) >= 1,
      "Ch.12 curiosity controls present",
    );

    const extractVisited = (txt) => {
      const m = txt.match(/Cells Explored\s*([0-9]+)/i) || txt.match(/(?:States|Visited|Coverage)[^0-9]*([0-9]+)/i);
      return m ? Number(m[1]) : null;
    };
    const extractDeploy = (txt) => {
      const m = txt.match(/Real Deploy\s*([0-9]+)%/i);
      return m ? Number(m[1]) : null;
    };

    await epsBtn12.click();
    await runBtn12.click();
    await page.waitForTimeout(50);
    const epsStates = extractVisited(await page.locator(".stem-readout").innerText());

    await curBtn12.click();
    await runBtn12.click();
    await page.waitForTimeout(50);
    const curStates = extractVisited(await page.locator(".stem-readout").innerText());
    assert.ok(epsStates != null && curStates != null, `Ch.12 reports Cells Explored (${epsStates} vs ${curStates})`);
    assert.ok(curStates > epsStates, `Ch.12 Curiosity visits more states (${curStates}) than ε-Greedy (${epsStates})`);

    const deployBtn = page.locator(".stem-controls button", { hasText: /Deploy/i }).first();
    const simToggleBtn = page.locator(".stem-controls button", { hasText: /Domain Random/i }).first();
    assert.ok((await deployBtn.count()) >= 1 && (await simToggleBtn.count()) >= 1, "Ch.12 deploy & sim-mode controls present");

    // Deploy with Domain Random (default ON)
    await deployBtn.click();
    await page.waitForTimeout(40);
    const randDeployText = await page.locator(".stem-readout").innerText();
    const randPct = extractDeploy(randDeployText);

    // Toggle to Fixed Sim and Deploy
    await simToggleBtn.click();
    await deployBtn.click();
    await page.waitForTimeout(40);
    const fixedDeployText = await page.locator(".stem-readout").innerText();
    const fixedPct = extractDeploy(fixedDeployText);

    assert.ok(randPct != null && fixedPct != null, `Ch.12 reports Real Deploy % (${randPct}% vs ${fixedPct}%)`);
    assert.ok(randPct > fixedPct, `Ch.12 Domain Randomization (${randPct}%) > Fixed Sim (${fixedPct}%)`);

    console.log("PASS deterministic RL math & interaction assertions (Ch.1, 2, 5, 6, 7, 10, 11, 12)");

    assert.deepEqual(pageErrors, [], "zero pageerror across entire RL suite");
    assert.deepEqual(consoleErrors, [], "zero console.error across entire RL suite");
    assert.deepEqual(externalRequests, [], "zero external network requests");
  } finally {
    await browser.close();
  }
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
