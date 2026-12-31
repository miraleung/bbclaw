const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.BABY_APPS_URL || "http://localhost:8000";

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      // Realistic Apple iPadOS/macOS voice list where Eloquence/novelty voices sort BEFORE natural voices!
      window.testVoices = [
        { lang: "en-US", name: "Albert", voiceURI: "albert" },
        { lang: "en-US", name: "Bad News", voiceURI: "bad-news" },
        { lang: "en-US", name: "Eddy (English (US))", voiceURI: "eddy-en" },
        { lang: "en-US", name: "Samantha", voiceURI: "samantha" },
        { lang: "fr-CA", name: "Eddy (French (Canada))", voiceURI: "eddy-fr" },
        { lang: "fr-CA", name: "Flo (French (Canada))", voiceURI: "flo-fr" },
        { lang: "fr-CA", name: "Amélie", voiceURI: "amelie" },
        { lang: "zh-CN", name: "Eddy (Chinese (China mainland))", voiceURI: "eddy-zh" },
        { lang: "zh-CN", name: "Flo (Chinese (China mainland))", voiceURI: "flo-zh" },
        { lang: "zh-CN", name: "Grandma (Chinese (China mainland))", voiceURI: "grandma-zh" },
        { lang: "zh-CN", name: "Reed (Chinese (China mainland))", voiceURI: "reed-zh" },
        { lang: "zh-CN", name: "Tingting", voiceURI: "tingting" },
        { lang: "zh-HK", name: "Sinji", voiceURI: "sinji" },
      ];
      window.spoken = [];
      window.__activeSpeech = [];
      document.addEventListener("babyspeechactive", (e) => {
        if (e.detail) window.__activeSpeech.push(e.detail);
      });
      window.SpeechSynthesisUtterance = class {
        constructor(text) {
          this.text = text;
        }
      };
      Object.defineProperty(window, "speechSynthesis", {
        value: {
          getVoices: () => window.testVoices,
          addEventListener() {},
          cancel() {},
          speak(u) {
            window.spoken.push({
              text: u.text,
              lang: u.lang,
              uri: u.voice?.voiceURI || null,
            });
            u.onstart?.();
            queueMicrotask(() => u.onend?.());
          },
        },
      });
    });

    // 1. Blank front screen & commented-out UI preserved
    const rawHtml = await (await fetch(base + "/index.html")).text();
    assert.ok(rawHtml.includes("<!--"), "commented-out launcher UI preserved");
    await page.goto(base + "/index.html");
    assert.ok(await page.locator("#locked").isVisible(), "front screen starts locked/blank");

    // 2. Voice ranking: NEVER pick Apple Eloquence / novelty voices (Eddy/Flo/Grandma/Albert/Bad News)!
    await page.goto(base + "/baby_emoji/index.html");
    const picked = await page.evaluate(() => ({
      en: BabyApps.chooseVoice("en-CA")?.voiceURI,
      fr: BabyApps.chooseVoice("fr-CA")?.voiceURI,
      zh: BabyApps.chooseVoice("zh-CN")?.voiceURI,
      yue: BabyApps.chooseVoice("zh-HK")?.voiceURI,
    }));
    assert.deepEqual(picked, {
      en: "samantha",
      fr: "amelie",
      zh: "tingting",
      yue: "sinji",
    });

    // 3. Mandarin fallback to zh-TW when zh-CN is absent (still Mandarin, never English!)
    const twFallback = await page.evaluate(() => {
      const saved = window.testVoices;
      window.testVoices = [
        { lang: "en-US", name: "Samantha", voiceURI: "samantha" },
        { lang: "zh-TW", name: "Meijia", voiceURI: "meijia" },
        { lang: "zh-HK", name: "Sinji", voiceURI: "sinji" },
      ];
      const zh = BabyApps.chooseVoice("zh-CN")?.voiceURI;
      const yue = BabyApps.chooseVoice("zh-HK")?.voiceURI;
      window.testVoices = saved;
      return { zh, yue };
    });
    assert.deepEqual(twFallback, { zh: "meijia", yue: "sinji" });

    // 4. Default "all" mode speaks all four languages in Emoji Safari, starting with selected display language
    //    (bundled neural audio plays online for zh-CN/zh-HK 665 words, synth plays en-CA/fr-CA)
    await page.evaluate(() => {
      window.spoken.length = 0;
      window.__activeSpeech.length = 0;
    });
    await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await page.waitForFunction(() => window.__activeSpeech.length === 4, null, { timeout: 10000 });
    assert.deepEqual(
      await page.evaluate(() => window.__activeSpeech.map((e) => [e.lang, e.source])),
      [
        ["en-CA", "synth"],
        ["fr-CA", "synth"],
        ["zh-CN", "audio"],
        ["zh-HK", "audio"],
      ],
    );
    assert.deepEqual(
      await page.evaluate(() => window.spoken.map((s) => [s.lang, s.uri])),
      [
        ["en-CA", "samantha"],
        ["fr-CA", "amelie"],
      ],
    );

    // 5. Expanded vocabulary includes toothbrush and butter (previously missing!)
    const vocabCheck = await page.evaluate(() => ({
      toothbrush: BabyVocabulary.lookup("toothbrush").length,
      butter: BabyVocabulary.lookup("butter").length,
      total: BabyVocabulary.words.length,
    }));
    assert.ok(vocabCheck.toothbrush >= 1, "toothbrush in vocabulary");
    assert.ok(vocabCheck.butter >= 1, "butter in vocabulary");
    assert.ok(vocabCheck.total >= 190, "expanded vocabulary");

    // 6. Single-language mode setting works across apps (e.g., French only)
    await page.getByRole("button", { name: "Settings and help" }).click();
    await page.getByLabel("Spoken voices").selectOption("fr");
    await page.getByRole("button", { name: "Close settings" }).click();
    await page.evaluate(() => {
      window.spoken.length = 0;
    });
    await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await page.waitForFunction(() => window.spoken.length === 1);
    assert.deepEqual(
      await page.evaluate(() => window.spoken.map((s) => [s.lang, s.uri])),
      [["fr-CA", "amelie"]],
    );

    // Reset to "all" and verify Hanzi / Mandarin speak Mandarin then Cantonese!
    await page.getByRole("button", { name: "Settings and help" }).click();
    await page.getByLabel("Spoken voices").selectOption("all");
    await page.getByRole("button", { name: "Close settings" }).click();

    await page.goto(base + "/play/index.html?app=hanzi");
    await page.evaluate(() => {
      window.spoken.length = 0;
    });
    await page.getByRole("button", { name: "🔊 读一读" }).click();
    await page.waitForFunction(() => window.spoken.length === 2);
    assert.deepEqual(
      await page.evaluate(() => window.spoken.map((s) => [s.lang, s.uri])),
      [
        ["zh-CN", "tingting"],
        ["zh-HK", "sinji"],
      ],
    );

    // 7. Word Bridge default "all" speaks all 4 languages (bundled audio for 蝴蝶 + synth for FR/EN)
    await page.goto(base + "/baby_translate/index.html");
    await page.evaluate(() => {
      window.spoken.length = 0;
      window.__activeSpeech.length = 0;
    });
    await page.getByLabel("Text to translate").fill("butterfly");
    await page.getByRole("button", { name: "✨ Translate" }).click();
    await page.waitForFunction(() => window.__activeSpeech.length === 4, null, { timeout: 10000 });
    assert.deepEqual(
      await page.evaluate(() => window.__activeSpeech.map((e) => [e.lang, e.source])),
      [
        ["fr-CA", "synth"],
        ["zh-CN", "audio"],
        ["zh-HK", "audio"],
        ["en-CA", "synth"],
      ],
    );
    assert.deepEqual(
      await page.evaluate(() => window.spoken.map((s) => s.uri)),
      ["amelie", "samantha"],
    );

    // 8. Verify deep curriculum breadth + age-level selector + interactive deep labs across all 24 subjects
    await page.goto(base + "/play/index.html?app=algorithms");
    const stats = await page.evaluate(() => {
      let totalChapters = 0;
      let subjects = 0;
      const allIds = new Set([...Object.keys(PlayCatalog), ...Object.keys(Experiments)]);
      for (const id of allIds) {
        const course = PlayCatalog[id];
        if (course?.chapters) subjects++;
        totalChapters += (course?.chapters?.length || 0) + (Experiments[id]?.length || 0);
      }
      return { subjects, totalChapters };
    });
    assert.ok(stats.subjects >= 24, "at least 24 subject courses: " + stats.subjects);
    assert.ok(stats.totalChapters >= 850, "deep curriculum 850+ chapters: " + stats.totalChapters);

    // Test 6-tier level filter via inline tier strip & synced Chapters modal
    const inlineTiers = await page
      .locator(".tier-strip .tier-pill")
      .evaluateAll((btns) => btns.map((b) => b.dataset.tier));
    assert.deepEqual(inlineTiers, ["all", "3-6", "7-12", "hs", "ug", "ms", "phd", "deep"]);
    await page.locator('.tier-strip [data-tier="hs"]').click();
    await page.getByRole("button", { name: "▦ Chapters" }).click();
    const picker = page.getByRole("dialog", { name: "Find a chapter" });
    const levelSelect = picker.locator("select").first();
    assert.equal(await levelSelect.inputValue(), "hs", "Chapters modal preserves inline tier filter");
    const levelOptions = await levelSelect
      .locator("option")
      .evaluateAll((opts) => opts.map((o) => o.value));
    assert.deepEqual(levelOptions, ["all", "3-6", "7-12", "hs", "ug", "ms", "phd", "deep"]);
    for (const tier of ["3-6", "7-12", "ug", "ms", "phd", "deep"]) {
      await levelSelect.selectOption(tier);
      const count = await picker.locator(".chapter-tiles button").count();
      assert.ok(count >= 1, `Algorithms has chapters for tier ${tier}`);
    }
    await levelSelect.selectOption("all");
    await picker.getByRole("button", { name: "Close" }).click();

    // Interactive playtest of new mastery-labs.js engines (quantLab + toggleLab)
    await page.goto(
      base +
        "/play/index.html?" +
        new URLSearchParams({ app: "computation", chapter: "3-SAT solver: satisfy all 3 Boolean clauses" }),
    );
    await page.locator(".game-board").getByRole("button", { name: /x₁/ }).click();
    await page.locator(".game-board").getByRole("button", { name: /x₃/ }).click();
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    await page.goto(
      base +
        "/play/index.html?" +
        new URLSearchParams({ app: "algorithms", chapter: "Master Theorem: divide-and-conquer growth" }),
    );
    await page.getByRole("button", { name: "Decrease Subproblems (a)" }).click({ clickCount: 2 });
    assert.match(await page.locator(".feedback").textContent(), /^★/);

    // 9. Verify every StoryLibrary image actually resolves with HTTP 200 (zero broken images!)
    await page.goto(base + "/baby_reader/index.html");
    const imageUrls = await page.evaluate(() => {
      const set = new Set();
      for (const b of StoryLibrary) {
        for (const img of b.images || []) {
          if (img) set.add(new URL("../assets/books/" + img, location.href).href);
        }
      }
      return [...set];
    });
    for (const url of imageUrls) {
      const res = await fetch(url);
      assert.equal(res.status, 200, "book image exists: " + url);
    }

    // 10. Verify Back button, no hidden "✦ Games" (.practice-link), and no-scroll tablet layout across all baby_* apps at 1024x768
    const fs = require("node:fs");
    const appDirs = fs.readdirSync(".").filter((n) => n.startsWith("baby_")).sort();
    for (const dir of appDirs) {
      const path = "/" + dir + "/index.html";
      await page.goto(base + path);
      assert.ok(
        await page.locator(".home-link").isVisible(),
        "Back button visible on " + path,
      );
      assert.equal(
        await page.locator(".practice-link").count(),
        0,
        "No hidden ✦ Games (.practice-link) header link on " + path,
      );
      const fit = await page.evaluate(() => ({
        scroll: document.documentElement.scrollHeight,
        inner: window.innerHeight,
      }));
      assert.ok(
        fit.scroll <= fit.inner + 4,
        `Fits 1024x768 without scrolling on ${path}: ${fit.scroll} > ${fit.inner}`,
      );
    }

    // 11. Verify inline on-screen chapter/mode/game pills are immediately visible on screen (plus live /play/ courses)
    for (const [src, sel, minCount] of [
      ["/baby_music/index.html", ".hand-switcher button", 3],
      ["/baby_programming/index.html", ".robot-mode-bar button", 2],
      ["/baby_circuits/index.html", ".stem-chapter-pill", 6],
      ["/baby_calculus/index.html", ".stem-chapter-pill", 6],
      ["/baby_high_school_math/index.html", ".stem-chapter-pill", 6],
      ["/baby_logic/index.html", ".stem-chapter-pill", 6],
    ]) {
      await page.goto(base + src);
      assert.ok((await page.locator(sel).count()) >= minCount, `inline pills visible on ${src} (${sel})`);
      assert.ok(await page.locator(sel).first().isVisible(), `first inline pill visible on ${src}`);
    }
    for (const playApp of ["music_theory", "alphabet", "writing"]) {
      await page.goto(base + "/play/index.html?app=" + playApp);
      await page.waitForSelector(".game-board");
      const text = await page.locator(".game-board").innerText();
      assert.ok(!text.includes("Choose a game from the library."), "live games for " + playApp);
    }

    // 12. Verify B3 (Alphabet Find-the-first-letter doesn't spoil the first letter) & B7 (Clock minute rollover)
    await page.goto(base + "/play/index.html?app=alphabet");
    await page.getByLabel("Letter game").selectOption({ label: "Find the first letter" });
    assert.ok(
      (await page.locator(".game-board h2").innerText()).startsWith("＿"),
      "Find the first letter masks the first letter",
    );

    // 13. Verify B11 (Mystery Balance tilts beam when tapping one pan only)
    await page.goto(base + "/baby_algebra/index.html");
    await page.locator(".balance-pans .lesson-basket").first().click();
    assert.match(
      await page.locator(".balance-beam line").getAttribute("transform") || "",
      /rotate\(12/,
      "Mystery Balance tilts on unbalanced tap",
    );

    // 14. Verify Hill Explorer (baby_multivariable) SVG contour & side-profile have ZERO overlap
    await page.goto(base + "/baby_multivariable/index.html");
    const hillLayout = await page.evaluate(() => {
      const circles = [...document.querySelectorAll(".stem-svg > circle")].filter(
        (c) => Number(c.getAttribute("r")) > 20,
      );
      const maxContourRight = Math.max(
        ...circles.map((c) => Number(c.getAttribute("cx")) + Number(c.getAttribute("r"))),
      );
      const panelX = Number(document.querySelector(".stem-svg > rect").getAttribute("x"));
      return { maxContourRight, panelX };
    });
    assert.ok(
      hillLayout.maxContourRight < hillLayout.panelX,
      `Hill contour (${hillLayout.maxContourRight}) must not overlap side profile (${hillLayout.panelX})`,
    );

    // 15. Verify header voice pill <-> Settings #speechMode sync & baby_reader Cantonese pinyin suppression via header pill
    await page.goto(base + "/baby_emoji/index.html");
    await page.locator(".header-voice-pill").selectOption("yue");
    await page.getByRole("button", { name: "Settings and help" }).click();
    assert.equal(await page.locator("#speechMode").inputValue(), "yue");
    await page.getByRole("button", { name: "Close settings" }).click();
    await page.locator(".header-voice-pill").selectOption("all");

    await page.goto(base + "/baby_reader/index.html");
    await page.getByLabel("Language", { exact: true }).selectOption("zh");
    await page.locator(".book-cover").first().click();
    assert.ok((await page.locator(".book-text [data-reading]").count()) > 0);
    await page.locator(".header-voice-pill").selectOption("yue");
    assert.equal(await page.locator(".book-text [data-reading]").count(), 0);
    assert.equal(await page.locator(".book-text").getAttribute("lang"), "zh-HK");
    await page.locator(".header-voice-pill").selectOption("all");

    // 16. Verify baby_geometry corner tap counts aloud without deleting & cleans up is-dragging
    await page.goto(base + "/baby_geometry/index.html");
    await page.evaluate(() => {
      window.spoken.length = 0;
      window.__activeSpeech.length = 0;
    });
    await page.locator("[data-corner='0']").click();
    await page.waitForFunction(() => window.__activeSpeech.length === 4, null, { timeout: 10000 });
    assert.equal(await page.locator("[data-corner]").count(), 4);
    assert.equal(
      await page.locator(".shape-workbench").evaluate((el) => el.classList.contains("is-dragging")),
      false,
    );
    assert.deepEqual(
      await page.evaluate(() => window.__activeSpeech.map((s) => [s.lang, s.source])),
      [
        ["en-CA", "synth"],
        ["fr-CA", "synth"],
        ["zh-CN", "audio"],
        ["zh-HK", "audio"],
      ],
    );

    // 17. Verify baby_music 4-octave white key width >= 48px and baby_programming expanded world + >=44px buttons
    await page.goto(base + "/baby_music/index.html");
    await page.getByLabel("Keyboard range").selectOption("4");
    const fourOctW = await page.evaluate(() =>
      Math.round(document.querySelector(".piano-key.white:not([hidden])").getBoundingClientRect().width),
    );
    assert.ok(fourOctW >= 48, `4-octave white keys must be >= 48px (got ${fourOctW})`);

    await page.goto(base + "/baby_programming/index.html");
    await page.locator(".block-palette button").first().click();
    const progMetrics = await page.evaluate(() => ({
      inEditor: Boolean(document.querySelector(".plan-panel .block-palette")),
      worldH: Math.round(document.querySelector(".robot-world").getBoundingClientRect().height),
      btnH: Math.round(document.querySelector(".block-row button").getBoundingClientRect().height),
    }));
    assert.equal(progMetrics.inEditor, true);
    assert.ok(progMetrics.worldH >= 320, `robot world should be expanded (got ${progMetrics.worldH})`);
    assert.ok(progMetrics.btnH >= 44, `block-row buttons >= 44px (got ${progMetrics.btnH})`);

    // 18. Verify baby_linear_algebra drag handles & interactive mirror axis flip
    await page.goto(base + "/baby_linear_algebra/index.html");
    assert.ok((await page.locator(".drag-handle").count()) >= 1);
    await page.getByRole("button", { name: "✨ Mirror", exact: true }).click();
    const beforeMirror = await page.locator(".stem-readout").textContent();
    await page.locator(".stem-svg").click();
    assert.notEqual(await page.locator(".stem-readout").textContent(), beforeMirror);

    // 19. Verify active-state zero-scroll fit on baby_long_division (89/9 @ 1024x768) & baby_translate (@ 800x600)
    await page.goto(base + "/baby_long_division/index.html?chapter=bundle-packing");
    await page.getByRole("button", { name: "Next step →" }).click();
    await page.getByRole("button", { name: "Next step →" }).click();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1),
      "baby_long_division 89/9 fits 1024x768",
    );
    await page.setViewportSize({ width: 800, height: 600 });
    await page.goto(base + "/baby_translate/index.html");
    await page.locator("#translationInput").fill("apple");
    await page.getByRole("button", { name: /Translate/i }).click();
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight + 1),
      "baby_translate active fits 800x600",
    );

    // 20. Verify zero Unicode 13+ home/catalog/hanzi/lab icons + customArt SVG coverage in Emoji Safari
    const uiIconFiles = [
      "index.html",
      "assets/catalog.js",
      "play/hands.js",
      "play/labs.js",
      "play/cs-engines.js",
      "play/mastery-labs.js",
      "baby_complex_numbers/app.js",
    ];
    for (const file of uiIconFiles) {
      const raw = fs.readFileSync(file, "utf8");
      for (const bad of ["🛝", "🪄", "🫀", "🪞", "🛞", "🫶", "🪨", "🪙", "🪜", "🪟", "🪣", "🫧"]) {
        assert.ok(!raw.includes(bad), `${file} should not contain ${bad}`);
      }
    }
    const swRaw = fs.readFileSync("sw.js", "utf8");
    assert.ok(swRaw.includes("Promise.allSettled"), "sw.js uses resilient Promise.allSettled caching");
    assert.ok(swRaw.includes("baby-apps-v37"), "sw.js cache version bumped");

    // 21. Verify Emoji Safari & Picture Words: .picture-workspace split, 4-lang spotlight cards, Noto SVG <img>, and emoji-wiggle animation
    for (const vp of [
      { width: 1024, height: 768 },
      { width: 1180, height: 820 },
      { width: 768, height: 1024 },
      { width: 800, height: 600 },
    ]) {
      await page.setViewportSize(vp);
      for (const appPath of ["/baby_emoji/index.html", "/baby_pictogram/index.html"]) {
        await page.goto(base + appPath);
        await page.waitForSelector(".picture-tile");
        const layout = await page.evaluate(() => {
          const hero = document.querySelector(".picture-hero").getBoundingClientRect();
          const browser = document.querySelector(".picture-browser").getBoundingClientRect();
          const bigStyle = getComputedStyle(document.querySelector(".picture-hero .big-emoji"));
          const tileStyle = getComputedStyle(document.querySelector(".picture-tile > span"));
          return {
            sideBySide: browser.left >= hero.right - 2,
            scrollH: document.documentElement.scrollHeight,
            innerH: window.innerHeight,
            scrollW: document.documentElement.scrollWidth,
            innerW: window.innerWidth,
            bigAnim: bigStyle.animationName,
            tileAnim: tileStyle.animationName,
            pills: document.querySelectorAll(".lang-pill").length,
          };
        });
        assert.ok(layout.sideBySide, `${appPath} 41/59 split at ${vp.width}x${vp.height}`);
        assert.ok(layout.scrollH <= layout.innerH + 2, `${appPath} zero vertical scroll at ${vp.width}x${vp.height}: ${layout.scrollH} > ${layout.innerH}`);
        assert.ok(layout.scrollW <= layout.innerW + 2, `${appPath} zero horizontal scroll at ${vp.width}x${vp.height}`);
        assert.match(layout.bigAnim, /emoji-wiggle/, `${appPath} hero emoji wiggles back and forth`);
        assert.match(layout.tileAnim, /emoji-wiggle/, `${appPath} grid emoji tiles wiggle back and forth`);
        assert.equal(layout.pills, 4, `${appPath} displays 4 language pills`);
      }
    }
    await page.setViewportSize({ width: 390, height: 844 });
    for (const appPath of ["/baby_emoji/index.html", "/baby_pictogram/index.html"]) {
      await page.goto(base + appPath);
      await page.waitForSelector(".picture-tile");
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 2),
        true,
        `${appPath} zero horizontal overflow at 390x844`,
      );
    }
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(base + "/baby_emoji/index.html");
    // Search Noto SVG words (including mammoth, dodo, goose) and verify <img class="icon-art"> loads + wiggles
    for (const term of ["toothbrush", "butter", "slide", "mirror", "mammoth", "dodo", "goose"]) {
      await page.getByRole("searchbox").fill(term);
      await page.waitForSelector(".picture-hero .big-emoji img.icon-art");
      const ok = await page.locator(".picture-hero .big-emoji img.icon-art").evaluate(
        (img) =>
          new Promise((resolve) => {
            if (img.complete && img.naturalWidth > 0) return resolve(true);
            img.onload = () => resolve(img.naturalWidth > 0);
            img.onerror = () => resolve(false);
          }),
      );
      assert.equal(ok, true, `${term} Noto SVG img.icon-art loaded with naturalWidth > 0`);
      const anim = await page.locator(".picture-hero .big-emoji").evaluate((el) => getComputedStyle(el).animationName);
      assert.match(anim, /emoji-wiggle/, `${term} Noto SVG img.icon-art wiggles`);
    }
    // Tap single language pill (FR, then 粤语) and verify single-language playback + babyspeechactive highlight
    await page.evaluate(() => {
      window.spoken.length = 0;
      window.__activeSpeech.length = 0;
    });
    await page.locator('.lang-pill[data-lang-code="fr"]').click();
    await page.waitForFunction(() => window.spoken.length === 1);
    assert.equal(await page.evaluate(() => window.spoken[0].lang), "fr-CA");
    await page.evaluate(() => {
      window.spoken.length = 0;
      window.__activeSpeech.length = 0;
    });
    await page.locator('.lang-pill[data-lang-code="yue"]').click();
    await page.waitForFunction(() => window.__activeSpeech.length === 1, null, { timeout: 10000 });
    assert.equal(await page.evaluate(() => window.__activeSpeech[0].lang), "zh-HK");
    // Verify babyspeechactive event toggles .speaking on the matching pill and highlights BOTH .pill-word and .pill-lang
    await page.evaluate(() => {
      document.dispatchEvent(new CustomEvent("babyspeechactive", { detail: { lang: "zh-CN", text: "鹅" } }));
    });
    await page.waitForFunction(
      () =>
        getComputedStyle(document.querySelector('.lang-pill[data-lang-code="zh"]')).backgroundColor !==
        getComputedStyle(document.querySelector('.lang-pill[data-lang-code="en"]')).backgroundColor,
      null,
      { timeout: 1000 },
    );
    const zhHighlight = await page.evaluate(() => {
      const zh = document.querySelector('.lang-pill[data-lang-code="zh"]');
      const en = document.querySelector('.lang-pill[data-lang-code="en"]');
      const yue = document.querySelector('.lang-pill[data-lang-code="yue"]');
      return {
        speaking: zh.classList.contains("speaking"),
        current: zh.getAttribute("aria-current"),
        zhBg: getComputedStyle(zh).backgroundColor,
        enBg: getComputedStyle(en).backgroundColor,
        zhWordColor: getComputedStyle(zh.querySelector(".pill-word")).color,
        enWordColor: getComputedStyle(en.querySelector(".pill-word")).color,
        zhLangColor: getComputedStyle(zh.querySelector(".pill-lang")).color,
        enLangColor: getComputedStyle(en.querySelector(".pill-lang")).color,
        zhNoRuby: !zh.querySelector(".pill-lang").hasAttribute("data-reading"),
        yueNoRuby: !yue.querySelector(".pill-lang").hasAttribute("data-reading"),
      };
    });
    assert.equal(zhHighlight.speaking, true);
    assert.equal(zhHighlight.current, "true");
    assert.notEqual(zhHighlight.zhBg, zhHighlight.enBg, "active pill background highlights");
    assert.notEqual(zhHighlight.zhWordColor, zhHighlight.enWordColor, "active .pill-word highlights");
    assert.notEqual(zhHighlight.zhLangColor, zhHighlight.enLangColor, "active .pill-lang highlights");
    assert.equal(zhHighlight.zhNoRuby, true, "普通话 label has no pinyin-guide ruby");
    assert.equal(zhHighlight.yueNoRuby, true, "粵語 label has no pinyin-guide ruby");
    // Verify zhy and zh-Hans-HK resolve to yue pill
    for (const yueTag of ["zhy", "zh-Hans-HK"]) {
      await page.evaluate((tag) => {
        document.dispatchEvent(new CustomEvent("babyspeechactive", { detail: { lang: tag, text: "鵝" } }));
      }, yueTag);
      assert.equal(
        await page.locator('.lang-pill[data-lang-code="yue"]').evaluate((el) => el.classList.contains("speaking")),
        true,
        `${yueTag} highlights yue pill`,
      );
    }
    await page.evaluate(() => {
      document.dispatchEvent(new CustomEvent("babyspeechactive", { detail: null }));
    });
    // Reduced motion disables wiggle cleanly
    await page.emulateMedia({ reducedMotion: "reduce" });
    assert.equal(
      await page.locator(".picture-hero .big-emoji").evaluate((el) => getComputedStyle(el).animationName),
      "none",
    );
    await page.emulateMedia({ reducedMotion: "no-preference" });

    // 22. Verify /play/ lands immediately on an interactive visual lab when ?chapter= is omitted
    for (const subj of ["computers", "algorithms", "biology", "medicine", "graphics"]) {
      await page.goto(base + "/play/index.html?app=" + subj);
      const isInteractive = await page.evaluate(() => {
        const modeSelect = document.querySelector('select[aria-label="Game"]');
        return modeSelect ? modeSelect.hidden : false;
      });
      assert.equal(isInteractive, true, `/play/?app=${subj} lands immediately on an interactive lab`);
    }

    // 23. Verify Virtual Lego Studio (10x8, 8 colors, 12 guides, step progress, completion, zero-scroll at 3 viewports)
    for (const vp of [{ width: 800, height: 600 }, { width: 1024, height: 768 }, { width: 768, height: 1024 }]) {
      await page.setViewportSize(vp);
      await page.goto(base + "/play/index.html?app=bricks");
      const metrics = await page.evaluate(() => ({
        studs: document.querySelectorAll(".brick-grid .stud").length,
        swatches: document.querySelectorAll(".brick-palette .brick-swatch").length,
        guides: document.querySelector('select[aria-label="Building guide"]').options.length,
        ghosts: document.querySelectorAll(".brick-grid .ghost-stud").length,
        hasNext: Boolean(document.querySelector(".brick-grid .next-stud")),
        cadLink: document.querySelector('a[href*="app=cad"]')?.getAttribute("href"),
        scrollH: document.documentElement.scrollHeight,
        innerH: window.innerHeight,
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
      }));
      assert.equal(metrics.studs, 80, "10x8 studded baseplate");
      assert.equal(metrics.swatches, 8, "8 vibrant Lego colors");
      assert.equal(metrics.guides, 12, "12 guided blueprints including Free Build");
      assert.ok(metrics.ghosts > 10 && metrics.hasNext, "ghost silhouette & glowing next stud");
      assert.ok(metrics.cadLink, "Build in 3D link preserved");
      assert.ok(metrics.scrollH <= metrics.innerH + 2 && metrics.scrollW <= metrics.innerW + 2, `Lego studio zero-scroll at ${vp.width}x${vp.height}: ${metrics.scrollH}/${metrics.innerH}`);
    }
    // Snap all studs of Duck blueprint to completion
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(base + "/play/index.html?app=bricks");
    while (await page.locator(".brick-grid .next-stud").count()) {
      await page.locator(".brick-grid .next-stud").click();
    }
    assert.match(await page.locator(".feedback").textContent(), /^★/);
    assert.equal(await page.locator(".brick-grid").evaluate((el) => el.classList.contains("is-complete")), true);

    // 24. Verify Toddler Drawing Studio (10 colors + Rainbow + Eraser, Mirror, Stamp, Paper tint, zero-scroll)
    for (const vp of [{ width: 800, height: 600 }, { width: 1024, height: 768 }, { width: 768, height: 1024 }]) {
      await page.setViewportSize(vp);
      await page.goto(base + "/play/index.html?app=drawing");
      const drawMetrics = await page.evaluate(() => ({
        swatches: document.querySelectorAll(".draw-swatches .swatch-dot").length,
        scrollH: document.documentElement.scrollHeight,
        innerH: window.innerHeight,
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
      }));
      assert.equal(drawMetrics.swatches, 12, "10 colors + Rainbow + Eraser");
      assert.ok(drawMetrics.scrollH <= drawMetrics.innerH + 2 && drawMetrics.scrollW <= drawMetrics.innerW + 2, `Drawing studio zero-scroll at ${vp.width}x${vp.height}: ${drawMetrics.scrollH}/${drawMetrics.innerH}`);
    }
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(base + "/play/index.html?app=drawing");
    await page.getByRole("button", { name: "🦋 Mirror" }).click();
    assert.equal(await page.locator(".paper .mirror-guide").count(), 1);
    await page.getByRole("button", { name: "⭐ Stamp" }).click();
    assert.equal(await page.locator(".stamp-bar").isVisible(), true);
    const paperBox = await page.locator(".paper").boundingBox();
    await page.mouse.click(paperBox.x + 120, paperBox.y + 120);
    assert.equal(await page.locator(".paper text").count(), 2, "mirror stamp places twin stamps");
    const bgBefore = await page.locator(".paper .paper-bg").getAttribute("fill");
    await page.getByRole("button", { name: "Paper tint" }).click();
    const bgAfter = await page.locator(".paper .paper-bg").getAttribute("fill");
    assert.notEqual(bgBefore, bgAfter, "paper tint cycles cleanly");
    // Verify eraser uses maskUnits="userSpaceOnUse" (horizontal line survives erasing elsewhere) and merges consecutive erases
    await page.getByRole("button", { name: "Fresh paper" }).click();
    await page.getByRole("button", { name: "🦋 Mirror" }).click(); // turn mirror off
    await page.locator('.swatch-dot[data-ink="#e53935"]').click();
    const pPt = (x, y) => [paperBox.x + (x / 800) * paperBox.width, paperBox.y + (y / 450) * paperBox.height];
    await page.mouse.move(...pPt(100, 100));
    await page.mouse.down();
    await page.mouse.move(...pPt(300, 100), { steps: 5 });
    await page.mouse.up();
    await page.locator('.swatch-dot[data-ink="erase"]').click();
    for (let k = 0; k < 3; k++) {
      await page.mouse.move(...pPt(540, 320 + k * 25));
      await page.mouse.down();
      await page.mouse.move(...pPt(640, 320 + k * 25), { steps: 3 });
      await page.mouse.up();
    }
    const maskRes = await page.evaluate(async () => {
      const svg = document.querySelector("svg.paper");
      const masks = svg.querySelectorAll("defs mask");
      const clone = svg.cloneNode(true);
      clone.setAttribute("xmlns", "http://www.w3.org/2000/svg");
      clone.setAttribute("width", "800");
      clone.setAttribute("height", "450");
      const img = new Image();
      await new Promise((res, rej) => {
        img.onload = res;
        img.onerror = rej;
        img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(new XMLSerializer().serializeToString(clone));
      });
      const c = document.createElement("canvas");
      c.width = 800;
      c.height = 450;
      const ctx = c.getContext("2d");
      ctx.drawImage(img, 0, 0);
      const px = Array.from(ctx.getImageData(200, 100, 1, 1).data);
      return { maskCount: masks.length, maskUnits: masks[0]?.getAttribute("maskUnits"), redPixel: px };
    });
    assert.equal(maskRes.maskCount, 1, "consecutive eraser strokes merge into one SVG mask");
    assert.equal(maskRes.maskUnits, "userSpaceOnUse", "eraser mask uses userSpaceOnUse");
    assert.ok(maskRes.redPixel[0] > 180 && maskRes.redPixel[1] < 90, `horizontal red line survives distant erase: ${maskRes.redPixel}`);

    // 25. Verify Clock Garden 4-language Say time + Alphabet Trace mode
    await page.goto(base + "/play/index.html?app=clock");
    await page.evaluate(() => { window.spoken.length = 0; });
    await page.getByRole("button", { name: "🔊 Say time" }).click();
    await page.waitForFunction(() => window.spoken.length === 4);
    assert.deepEqual(
      await page.evaluate(() => window.spoken.map((s) => s.lang)),
      ["en-CA", "fr-CA", "zh-CN", "zh-HK"],
    );

    await page.goto(base + "/play/index.html?app=alphabet");
    await page.getByLabel("Letter game").selectOption({ label: "✏️ Trace the letter" });
    await page.locator(".letter-rail").getByRole("button", { name: "L", exact: true }).click();
    await page.waitForSelector(".trace-pad");
    const padBox = await page.locator(".trace-pad").boundingBox();
    const toScreen = (x, y) => [padBox.x + (x / 200) * padBox.width, padBox.y + (y / 200) * padBox.height];
    // Trace vertical stroke of L: (58,28) -> (58,172)
    await page.mouse.move(...toScreen(58, 28));
    await page.mouse.down();
    await page.mouse.move(...toScreen(58, 172), { steps: 8 });
    await page.mouse.up();
    // Trace horizontal stroke of L: (58,172) -> (148,172)
    await page.mouse.move(...toScreen(58, 172));
    await page.mouse.down();
    await page.mouse.move(...toScreen(148, 172), { steps: 8 });
    await page.mouse.up();
    assert.match(await page.locator(".feedback").textContent(), /^★ Great tracing!/);
    // Trace closed loop O clockwise (reverse of stored CCW path) and verify acceptance
    await page.locator(".letter-rail").getByRole("button", { name: "O", exact: true }).click();
    const padBoxO = await page.locator(".trace-pad").boundingBox();
    const toScreenO = (x, y) => [padBoxO.x + (x / 200) * padBoxO.width, padBoxO.y + (y / 200) * padBoxO.height];
    const cwO = [[100,28],[146,60],[146,140],[100,172],[54,140],[54,60],[100,28]];
    await page.mouse.move(...toScreenO(...cwO[0]));
    await page.mouse.down();
    for (let i = 1; i < cwO.length; i++) await page.mouse.move(...toScreenO(...cwO[i]), { steps: 4 });
    await page.mouse.up();
    assert.match(await page.locator(".feedback").textContent(), /^★ Great tracing!/);

    // 26. Verify Chrome/Google online voice preference, offline local fallback, and onerror runtime retry
    const chromeVoiceTest = await page.evaluate(async () => {
      const savedVoices = window.testVoices;
      const savedSpeak = window.speechSynthesis.speak;
      const onlineDesc = Object.getOwnPropertyDescriptor(Navigator.prototype, "onLine");
      const setOnline = (val) => Object.defineProperty(navigator, "onLine", { configurable: true, get: () => val });
      window.testVoices = [
        { lang: "en-US", name: "espeak English", voiceURI: "espeak-en", localService: true },
        { lang: "en-US", name: "Samantha", voiceURI: "local-samantha", localService: true },
        { lang: "en-US", name: "Google US English", voiceURI: "google-en", localService: false },
        { lang: "fr-FR", name: "Amélie", voiceURI: "local-amelie", localService: true },
        { lang: "fr-FR", name: "Google français", voiceURI: "google-fr", localService: false },
        { lang: "zh-CN", name: "Tingting", voiceURI: "local-tingting", localService: true },
        { lang: "zh-CN", name: "Google 普通话（中国大陆）", voiceURI: "google-zh", localService: false },
        { lang: "zh-HK", name: "Sinji", voiceURI: "local-sinji", localService: true },
        { lang: "zh-HK", name: "Google 粤語（香港）", voiceURI: "google-yue", localService: false },
      ];
      setOnline(true);
      const onlinePick = {
        en: BabyApps.chooseVoice("en-CA")?.voiceURI,
        fr: BabyApps.chooseVoice("fr-CA")?.voiceURI,
        zh: BabyApps.chooseVoice("zh-CN")?.voiceURI,
        yue: BabyApps.chooseVoice("zh-HK")?.voiceURI,
      };
      setOnline(false);
      const offlinePick = {
        en: BabyApps.chooseVoice("en-CA")?.voiceURI,
        fr: BabyApps.chooseVoice("fr-CA")?.voiceURI,
        zh: BabyApps.chooseVoice("zh-CN")?.voiceURI,
        yue: BabyApps.chooseVoice("zh-HK")?.voiceURI,
      };
      // Runtime fallback: online Google voice fires onerror -> retries automatically with local offline voice
      setOnline(true);
      const attempts = [];
      window.speechSynthesis.speak = (u) => {
        attempts.push(u.voice?.voiceURI);
        queueMicrotask(() => {
          if (u.voice?.localService === false) u.onerror?.();
          else u.onend?.();
        });
      };
      const retriedOk = await BabyApps.speak("今天天气好", "zh-CN");
      // Canceled onerror must NOT retry with local voice
      const canceledAttempts = [];
      window.speechSynthesis.speak = (u) => {
        canceledAttempts.push(u.voice?.voiceURI);
        queueMicrotask(() => u.onerror?.({ error: "canceled" }));
      };
      await BabyApps.speak("hello", "en-CA");
      // Online-only Cantonese failure in multilingual sequence must NOT abort remaining EN/FR
      window.testVoices = window.testVoices.filter((v) => v.voiceURI !== "local-sinji");
      const seqAttempts = [];
      window.speechSynthesis.speak = (u) => {
        seqAttempts.push(u.lang + ":" + (u.voice?.voiceURI || "none"));
        queueMicrotask(() => {
          if (u.voice?.voiceURI === "google-yue") u.onerror?.({ error: "network" });
          else u.onend?.();
        });
      };
      await BabyApps.speakSequence([
        { text: "獅子", lang: "zh-HK" },
        { text: "lion", lang: "en-CA" },
        { text: "lion", lang: "fr-CA" },
      ]);
      // Settings dialog active voices readout updates live on offline/online events
      document.querySelector(".icon-button").click();
      document.dispatchEvent(new Event("babyvoiceschanged"));
      const beforeOfflineInfo = document.querySelector("#speechMode + p")?.textContent || "";
      setOnline(false);
      window.dispatchEvent(new Event("offline"));
      const afterOfflineInfo = document.querySelector("#speechMode + p")?.textContent || "";
      document.querySelector("dialog")?.close();
      // Restore mocks
      window.speechSynthesis.speak = savedSpeak;
      window.testVoices = savedVoices;
      if (onlineDesc) Object.defineProperty(navigator, "onLine", onlineDesc);
      else delete navigator.onLine;
      return {
        onlinePick,
        offlinePick,
        attempts,
        retriedOk,
        canceledAttempts,
        seqAttempts,
        beforeOfflineInfo,
        afterOfflineInfo,
      };
    });
    assert.deepEqual(chromeVoiceTest.onlinePick, {
      en: "google-en",
      fr: "google-fr",
      zh: "google-zh",
      yue: "google-yue",
    });
    assert.deepEqual(chromeVoiceTest.offlinePick, {
      en: "local-samantha",
      fr: "local-amelie",
      zh: "local-tingting",
      yue: "local-sinji",
    });
    assert.deepEqual(chromeVoiceTest.attempts, ["google-zh", "local-tingting"]);
    assert.equal(chromeVoiceTest.retriedOk, true);
    assert.deepEqual(chromeVoiceTest.canceledAttempts, ["google-en"]);
    assert.deepEqual(chromeVoiceTest.seqAttempts, ["zh-HK:google-yue", "en-CA:google-en", "fr-CA:google-fr"]);
    assert.match(chromeVoiceTest.beforeOfflineInfo, /Google US English/);
    assert.match(chromeVoiceTest.afterOfflineInfo, /Samantha/);
    assert.doesNotMatch(chromeVoiceTest.afterOfflineInfo, /Google US English/);

    // 26b. Verify Word Emoji clean Mandarin speech: Auto mode plays bundled neural MP3 directly,
    //      and custom Google mode falls back to bundled audio on error (never falling back to eSpeak!).
    await page.goto(base + "/baby_emoji/index.html");
    await page.waitForSelector(".picture-tile");
    const wordEmojiFallback = await page.evaluate(async () => {
      const savedVoices = window.testVoices;
      const savedSpeak = window.speechSynthesis.speak;
      window.testVoices = [
        { lang: "cmn", name: "Chinese (Mandarin)", voiceURI: "espeak-cmn", localService: true },
        { lang: "zh-CN", name: "Google 普通话（中国大陆）", voiceURI: "google-zh", localService: false },
      ];
      const autoSynthCalls = [];
      const synthCalls = [];
      const activeEvents = [];
      const onActive = (e) => { if (e.detail) activeEvents.push(e.detail); };
      document.addEventListener("babyspeechactive", onActive);
      window.speechSynthesis.speak = (u) => {
        autoSynthCalls.push(u.voice?.voiceURI);
        queueMicrotask(() => u.onerror?.({ error: "network" }));
      };
      const autoOk = await BabyApps.speak("狮子", "zh-CN");
      window.speechSynthesis.speak = (u) => {
        synthCalls.push(u.voice?.voiceURI);
        queueMicrotask(() => u.onerror?.({ error: "network" }));
      };
      const ok = await BabyApps.speak("狮子", "zh-CN", "google-zh");
      document.removeEventListener("babyspeechactive", onActive);
      window.speechSynthesis.speak = savedSpeak;
      window.testVoices = savedVoices;
      return { autoOk, autoSynthCalls, ok, synthCalls, activeEvents };
    });
    assert.equal(wordEmojiFallback.autoOk, true, "Auto mode plays bundled neural audio directly");
    assert.deepEqual(wordEmojiFallback.autoSynthCalls, [], "Auto mode prefers bundled neural audio over synth for 665 words");
    assert.equal(wordEmojiFallback.ok, true, "custom online Google network error falls back cleanly to bundled native Mandarin audio");
    assert.deepEqual(wordEmojiFallback.synthCalls, ["google-zh"], "never falls back to eSpeak-NG when bundled audio succeeds");
    assert.ok(
      wordEmojiFallback.activeEvents.some((e) => e.source === "audio" && e.text === "狮子"),
      "fallback played bundled native Mandarin audio",
    );

    // 26c. Cantonese anti-eSpeak + bundled native Cantonese audio + Early Childhood Educator default + Settings Voice Picker
    const cantoneseAndPicker = await page.evaluate(async () => {
      const savedVoices = window.testVoices;
      const savedSpeak = window.speechSynthesis.speak;

      // (a) Early childhood educator default ranking prefers warm educator voices over harsh/generic ones
      window.testVoices = [
        { lang: "en-US", name: "Daniel", voiceURI: "daniel", localService: true },
        { lang: "en-US", name: "Samantha", voiceURI: "samantha", localService: true },
        { lang: "fr-CA", name: "Thomas", voiceURI: "thomas", localService: true },
        { lang: "fr-CA", name: "Amélie", voiceURI: "amelie", localService: true },
        { lang: "zh-CN", name: "Microsoft Kangkang", voiceURI: "kangkang", localService: true },
        { lang: "zh-CN", name: "Microsoft Xiaoxiao", voiceURI: "xiaoxiao", localService: true },
        { lang: "zh-HK", name: "Microsoft Danny", voiceURI: "danny", localService: true },
        { lang: "zh-HK", name: "Microsoft HiuMaan", voiceURI: "hiumaan", localService: true },
        { lang: "yue", name: "Chinese (Cantonese)", voiceURI: "espeak-yue", localService: true },
      ];
      const educatorPicks = {
        en: BabyApps.chooseVoice("en-CA")?.voiceURI,
        fr: BabyApps.chooseVoice("fr-CA")?.voiceURI,
        zh: BabyApps.chooseVoice("zh-CN")?.voiceURI,
        yue: BabyApps.chooseVoice("zh-HK")?.voiceURI,
      };
      const espeakYueLow = BabyApps.isLowQualityVoice(window.testVoices.at(-1));

      // (b) Settings voice picker lets user pick a custom voice per language across all 4 families, persists, and has 🔊 Test
      document.querySelector(".icon-button").click();
      document.dispatchEvent(new Event("babyvoiceschanged"));
      const enPicker = document.querySelector("#voicePref_en");
      const frPicker = document.querySelector("#voicePref_fr");
      const zhPicker = document.querySelector("#voicePref_zh");
      const yuePicker = document.querySelector("#voicePref_yue");
      const zhOptions = [...zhPicker.options].map((o) => o.textContent);
      const yueOptions = [...yuePicker.options].map((o) => o.textContent);
      enPicker.value = "daniel"; enPicker.onchange();
      frPicker.value = "thomas"; frPicker.onchange();
      zhPicker.value = "kangkang"; zhPicker.onchange();
      yuePicker.value = "danny"; yuePicker.onchange();
      const customPicks = {
        en: BabyApps.chooseVoice("en-CA")?.voiceURI,
        fr: BabyApps.chooseVoice("fr-CA")?.voiceURI,
        zh: BabyApps.chooseVoice("zh-CN")?.voiceURI,
        yue: BabyApps.chooseVoice("zh-HK")?.voiceURI,
      };
      const customSaved = {
        en: BabyApps.voicePreference("en-CA"),
        fr: BabyApps.voicePreference("fr-CA"),
        zh: BabyApps.voicePreference("zh-CN"),
        yue: BabyApps.voicePreference("zh-HK"),
      };
      const customZhPick = customPicks.zh;
      const customZhSaved = customSaved.zh;
      // Test button speaks with selected voice and warm educator pitch (1.03) and rate (0.85)
      const testSpoken = [];
      window.speechSynthesis.speak = (u) => {
        testSpoken.push({ text: u.text, lang: u.lang, uri: u.voice?.voiceURI, pitch: u.pitch, rate: u.rate });
        queueMicrotask(() => u.onend?.());
      };
      document.querySelector('[aria-label="Test English voice"]').click();
      await new Promise((r) => setTimeout(r, 30));
      // Reset voice prefs back to Auto (Warm Educator)
      for (const p of [enPicker, frPicker, zhPicker, yuePicker]) {
        p.value = "";
        p.onchange();
      }
      document.querySelector("dialog")?.close();

      // (c) Cantonese eSpeak-only (including region-qualified zh-HK/zh-MO/yue-HK) routes bundled Word Emoji word ("狮子") to native Cantonese audio (NOT eSpeak!)
      const regionRoboticLow = [
        BabyApps.isLowQualityVoice({ lang: "zh-HK", name: "Chinese (Hong Kong)", voiceURI: "espeak-zh-hk", localService: true }),
        BabyApps.isLowQualityVoice({ lang: "zh-MO", name: "Cantonese (Macau)", voiceURI: "espeak-zh-mo", localService: true }),
        BabyApps.isLowQualityVoice({ lang: "yue-HK", name: "Robotic HK", voiceURI: "robotic-yue-hk", localService: true }),
        BabyApps.isLowQualityVoice({ lang: "yue-HK", name: "Cantonese", voiceURI: "mock-no-local" }),
      ];
      window.testVoices = [
        { lang: "zh-HK", name: "Chinese (Hong Kong)", voiceURI: "espeak-zh-hk", localService: true },
      ];
      const yueSynthCalls = [];
      const yueActive = [];
      const onYue = (e) => { if (e.detail) yueActive.push(e.detail); };
      document.addEventListener("babyspeechactive", onYue);
      window.speechSynthesis.speak = (u) => {
        yueSynthCalls.push(u.voice?.voiceURI);
        queueMicrotask(() => u.onend?.());
      };
      const yueBundledOk = await BabyApps.speak("狮子", "zh-HK");
      document.removeEventListener("babyspeechactive", onYue);

      const yueManifest = await (await fetch("../assets/audio/yue-words.json")).json();

      window.speechSynthesis.speak = savedSpeak;
      window.testVoices = savedVoices;
      document.dispatchEvent(new Event("babyvoiceschanged"));
      return {
        educatorPicks,
        espeakYueLow,
        regionRoboticLow,
        zhOptions,
        yueOptions,
        customPicks,
        customSaved,
        customZhPick,
        customZhSaved,
        testSpoken,
        yueBundledOk,
        yueSynthCalls,
        yueActive,
        yueManifestCount: Object.keys(yueManifest).length,
      };
    });
    assert.deepEqual(cantoneseAndPicker.educatorPicks, {
      en: "samantha",
      fr: "amelie",
      zh: "xiaoxiao",
      yue: "hiumaan",
    });
    assert.equal(cantoneseAndPicker.espeakYueLow, true, "eSpeak Cantonese flagged low quality");
    assert.deepEqual(cantoneseAndPicker.regionRoboticLow, [true, true, true, false], "region-qualified robotic Cantonese flagged when localService=true, mock undefined preserved");
    assert.ok(cantoneseAndPicker.zhOptions[0].includes("Warm Educator"), "default option is Auto (Warm Educator)");
    assert.ok(cantoneseAndPicker.yueOptions.some((t) => t.includes("robotic")), "robotic Cantonese voice clearly badged");
    assert.deepEqual(cantoneseAndPicker.customPicks, { en: "daniel", fr: "thomas", zh: "kangkang", yue: "danny" }, "user voice preference honored across all 4 families");
    assert.deepEqual(cantoneseAndPicker.customSaved, { en: "daniel", fr: "thomas", zh: "kangkang", yue: "danny" }, "user voice preference persisted across all 4 families");
    assert.equal(cantoneseAndPicker.customZhPick, "kangkang", "user voice preference honored by chooseVoice()");
    assert.equal(cantoneseAndPicker.customZhSaved, "kangkang", "user voice preference persisted");
    assert.equal(cantoneseAndPicker.testSpoken.length, 1, "Test button speaks sample phrase");
    assert.ok(Math.abs(cantoneseAndPicker.testSpoken[0].pitch - 1.0) < 0.01, "neutral pitch 1.0 (no tone distortion)");
    assert.ok(Math.abs(cantoneseAndPicker.testSpoken[0].rate - 0.85) < 0.01, "warm educator rate 0.85");
    assert.equal(cantoneseAndPicker.yueManifestCount, 665, "all 665 Cantonese Word Emoji clips in manifest");
    assert.equal(cantoneseAndPicker.yueBundledOk, true, "Cantonese bundled audio plays cleanly");
    assert.equal(cantoneseAndPicker.yueSynthCalls.length, 0, "eSpeak Cantonese NEVER called for bundled Word Emoji word");
    assert.ok(
      cantoneseAndPicker.yueActive.some((e) => e.source === "audio" && e.lang === "zh-HK" && e.text === "狮子"),
      "native Cantonese audio played for 狮子",
    );

    // 26d. Milestone 2 regressions across remaining apps:
    // (1) Mandarin Sentence Game 🔊 Listen speaks clean target sentence, NOT scrambled tray tiles!
    await page.goto(base + "/play/index.html?app=mandarin");
    await page.evaluate(() => { window.spoken.length = 0; });
    await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await page.waitForFunction(() => window.spoken.length >= 1);
    const mandarinListenTexts = await page.evaluate(() => window.spoken.map((s) => s.text));
    assert.equal(mandarinListenTexts[0], "三只兔子", "Mandarin Sentence Game Listen speaks clean target sentence");
    assert.ok(!mandarinListenTexts[0].includes("几只小兔"), "Listen does not dump prompt + scrambled tiles");

    // (2) cleanChineseGloss strips [pinyin], (gloss), w:zh, [[#, }}, trailing pinyin;
    //     Word Bridge Big Dictionary & Camera Explorer Read Chinese speak clean Hanzi!
    await page.goto(base + "/baby_translate/index.html");
    const glossCheck = await page.evaluate(() => ({
      pinyin: BabyApps.cleanChineseGloss("爆炸 [bàozhà]"),
      gloss: BabyApps.cleanChineseGloss("(军队建制)排"),
      wiki: BabyApps.cleanChineseGloss("域 w:zh"),
      broken1: BabyApps.cleanChineseGloss("[[#"),
      broken2: BabyApps.cleanChineseGloss("}}"),
      unclosed: BabyApps.cleanChineseGloss("活着huó)"),
      trailingPy: BabyApps.cleanChineseGloss("熊猫 xiong mao"),
    }));
    assert.deepEqual(glossCheck, {
      pinyin: "爆炸",
      gloss: "排",
      wiki: "域",
      broken1: "",
      broken2: "",
      unclosed: "活着",
      trailingPy: "熊猫",
    });

    await page.goto(base + "/baby_camera/index.html");
    await page.locator("#recognizedText").fill("| 图书馆 [túshūguǎn] w:zh ]]");
    await page.evaluate(() => {
      window.spoken.length = 0;
      window.__activeSpeech.length = 0;
    });
    await page.getByRole("button", { name: "🔊 Read Chinese", exact: true }).click();
    await page.waitForFunction(() => window.__activeSpeech.length >= 1, null, { timeout: 10000 });
    assert.equal(await page.evaluate(() => window.__activeSpeech[0].text), "图书馆", "Camera Read Chinese cleans noisy OCR text");

    // (3) Story Shelf guards stale robotic localStorage readerVoice.zh so it cannot override rankVoices()
    await page.goto(base + "/baby_reader/index.html");
    const readerGuard = await page.evaluate(async () => {
      const savedVoices = window.testVoices;
      window.testVoices = [
        { lang: "cmn", name: "Chinese (Mandarin)", voiceURI: "espeak-zh", localService: true },
        { lang: "zh-CN", name: "Tingting", voiceURI: "tingting", localService: true },
      ];
      BabyApps.save("readerVoice.zh", "espeak-zh");
      document.querySelector("#displayLanguage").value = "zh";
      document.querySelector("#displayLanguage").dispatchEvent(new Event("change"));
      document.dispatchEvent(new Event("babyvoiceschanged"));
      const menuVal = document.querySelector("#readerVoice").value;
      const hasRoboticLabel = [...document.querySelector("#readerVoice").options].some((o) =>
        o.textContent.includes("(robotic)"),
      );
      window.spoken.length = 0;
      document.querySelector(".book-cover").click();
      document.querySelector("button.primary").click();
      await new Promise((r) => setTimeout(r, 40));
      const firstVoice = window.spoken[0]?.uri;
      BabyApps.stop();
      BabyApps.save("readerVoice.zh", "");
      window.testVoices = savedVoices;
      document.dispatchEvent(new Event("babyvoiceschanged"));
      return { menuVal, hasRoboticLabel, firstVoice };
    });
    assert.equal(readerGuard.menuVal, "", "stale robotic readerVoice.zh ignored when natural voice exists");
    assert.equal(readerGuard.hasRoboticLabel, true, "robotic voices marked in Story Shelf voiceMenu");
    assert.equal(readerGuard.firstVoice, "tingting", "Story Shelf reads with natural Tingting instead of stale eSpeak");

    // (4) Word Garden does NOT force pure Latin English/French words into zh-CN/zh-HK when speechMode is zh/yue
    await page.goto(base + "/baby_editor/index.html");
    await page.locator(".header-voice-pill").selectOption("zh");
    await page.evaluate(() => { window.spoken.length = 0; });
    await page.locator("#editor").fill("hello ");
    await page.waitForFunction(() => window.spoken.length >= 1);
    assert.equal(await page.evaluate(() => window.spoken[0].lang), "en-CA", "Word Garden keeps Latin English word in en-CA even when speechMode=zh");
    await page.evaluate(() => {
      window.spoken.length = 0;
      window.__activeSpeech.length = 0;
    });
    await page.locator("#editor").fill("苹果 ");
    await page.waitForFunction(() => window.__activeSpeech.length >= 1, null, { timeout: 10000 });
    assert.deepEqual(
      await page.evaluate(() => [window.__activeSpeech[0].lang, window.__activeSpeech[0].text, window.__activeSpeech[0].source]),
      ["zh-CN", "苹果", "audio"],
      "Word Garden speaks Hanzi in zh-CN via bundled audio when speechMode=zh",
    );
    await page.locator(".header-voice-pill").selectOption("all");

    // (5) STEM Studio & Robotics Lab normalize technical symbols (A* -> A星, R1·R4 -> R1乘R4) in Mandarin speech
    await page.goto(base + "/baby_programming/index.html?mode=robotics&chapter=bug2-astar");
    await page.evaluate(() => { window.spoken.length = 0; });
    await page.locator('.stem-lang-pill[data-lang="zh-CN"]').click();
    await page.waitForFunction(() => window.spoken.length >= 1);
    const roboticsZh = await page.evaluate(() => window.spoken[0].text);
    assert.ok(roboticsZh.includes("A星") && !roboticsZh.includes("A*"), `Robotics A* normalized: ${roboticsZh}`);

    await page.goto(base + "/baby_circuits/index.html");
    await page.waitForSelector(".stem-app");
    await page.locator("button.stem-all-btn").click();
    await page.locator('dialog.stem-chapter-dialog .stem-dialog-card[data-chapter-id="wheatstone-bridge"]').click();
    await page.waitForFunction(
      () =>
        document.querySelector(".stem-chapter-pill.is-active")?.getAttribute("data-chapter-id") === "wheatstone-bridge" &&
        Boolean(document.querySelector(".stem-stage svg")) &&
        !document.querySelector(".stem-stage-loading"),
    );
    await page.evaluate(() => { window.spoken.length = 0; });
    await page.locator('.stem-lang-pill[data-lang="zh-CN"]').click();
    await page.waitForFunction(() => window.spoken.length >= 1);
    const wheatZh = await page.evaluate(() => window.spoken[0].text);
    assert.ok(wheatZh.includes("R1乘R4") && !wheatZh.includes("R1·R4"), `Circuits R1·R4 normalized: ${wheatZh}`);
    const noEnglishFallback = await page.evaluate(async () => {
      const box = document.createElement("div");
      document.body.append(box);
      const handle = StemStudio.mount(box, {
        id: "test-no-en-fallback",
        title: "Test",
        chapters: [{
          id: "only-en",
          tier: "3-6",
          title: "English Title",
          prompt: "English prompt",
          speech: { en: "English only sentence" },
          mount() {},
        }],
      });
      window.spoken.length = 0;
      box.querySelector('.stem-lang-pill[data-lang="zh-CN"]').click();
      box.querySelector('.stem-lang-pill[data-lang="zh-HK"]').click();
      await new Promise((r) => setTimeout(r, 30));
      const count = window.spoken.length;
      handle?.destroy?.();
      box.remove();
      return count;
    });
    assert.equal(noEnglishFallback, 0, "StemStudio zh/yue pills NEVER fall back to English text");

    // 25. Verify Little Piano Left/Right/Both Hands support, split zones, multi-touch, dual-hand chords, Teach Me modes, and zero-scroll across 4 viewports
    for (const vp of [
      { width: 800, height: 600 },
      { width: 1024, height: 768 },
      { width: 768, height: 1024 },
      { width: 390, height: 844 },
    ]) {
      await page.setViewportSize(vp);
      await page.goto(base + "/baby_music/index.html");
      const fit = await page.evaluate(() => ({
        scrollH: document.documentElement.scrollHeight,
        innerH: window.innerHeight,
        scrollW: document.documentElement.scrollWidth,
        innerW: window.innerWidth,
      }));
      assert.ok(
        fit.scrollH <= fit.innerH + 1 && fit.scrollW <= fit.innerW + 1,
        `baby_music zero-scroll at ${vp.width}x${vp.height}: ${fit.scrollW}x${fit.scrollH} > ${fit.innerW}x${fit.innerH}`,
      );
    }
    await page.setViewportSize({ width: 1024, height: 768 });
    await page.goto(base + "/baby_music/index.html");

    // Verify 2-octave & 4-octave split zones + Settings split point adjustment
    const twoOctZones = await page.evaluate(() => ({
      left: document.querySelectorAll('.piano-key:not([hidden])[data-hand="left"]').length,
      right: document.querySelectorAll('.piano-key:not([hidden])[data-hand="right"]').length,
      splitNote: Number(document.querySelector(".piano-key.split-start")?.dataset.note),
      splitLabel: document.querySelector(".rail-split")?.textContent,
    }));
    assert.deepEqual(twoOctZones, { left: 12, right: 13, splitNote: 12, splitLabel: "Split · C4" });

    await page.getByLabel("Keyboard range").selectOption("4");
    const fourOctZones = await page.evaluate(() => ({
      left: document.querySelectorAll('.piano-key:not([hidden])[data-hand="left"]').length,
      right: document.querySelectorAll('.piano-key:not([hidden])[data-hand="right"]').length,
      splitNote: Number(document.querySelector(".piano-key.split-start")?.dataset.note),
    }));
    assert.deepEqual(fourOctZones, { left: 24, right: 25, splitNote: 24 });
    await page.getByLabel("Keyboard range").selectOption("2");
    await page.getByRole("button", { name: "Settings and help" }).click();
    await page.locator("#handSplit").selectOption("low");
    assert.equal(await page.evaluate(() => Number(document.querySelector(".piano-key.split-start").dataset.note)), 5);
    await page.locator("#handSplit").selectOption("high");
    assert.equal(await page.evaluate(() => Number(document.querySelector(".piano-key.split-start").dataset.note)), 17);
    await page.locator("#handSplit").selectOption("auto");
    await page.getByRole("button", { name: "Close settings" }).click();
    await page.evaluate(() => document.activeElement?.blur?.());

    // Verify true multi-touch simultaneous Left Hand + Right Hand chord via distinct pointerIds
    const multiTouch = await page.evaluate(() => {
      const lhKey = document.querySelector('.piano-key[data-note="0"]');
      const rhKey = document.querySelector('.piano-key[data-note="16"]');
      lhKey.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 11, pointerType: "touch" }));
      rhKey.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 22, pointerType: "touch" }));
      const bothDown = {
        playing: document.querySelectorAll(".piano-key.playing").length,
        lhActive: document.querySelector(".hand-left").classList.contains("active"),
        rhActive: document.querySelector(".hand-right").classList.contains("active"),
        lhNotes: document.querySelector(".hand-left .hand-notes").textContent,
        rhNotes: document.querySelector(".hand-right .hand-notes").textContent,
      };
      lhKey.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 11, pointerType: "touch" }));
      const oneDown = {
        playing: document.querySelectorAll(".piano-key.playing").length,
        lhActive: document.querySelector(".hand-left").classList.contains("active"),
        rhActive: document.querySelector(".hand-right").classList.contains("active"),
      };
      rhKey.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 22, pointerType: "touch" }));
      return { bothDown, oneDown, afterUp: document.querySelectorAll(".piano-key.playing").length };
    });
    assert.deepEqual(multiTouch.bothDown, {
      playing: 2,
      lhActive: true,
      rhActive: true,
      lhNotes: "C",
      rhNotes: "E",
    });
    assert.deepEqual(multiTouch.oneDown, { playing: 1, lhActive: false, rhActive: true });
    assert.equal(multiTouch.afterUp, 0);

    // Verify dual-hand computer keyboard simultaneous 4-note chord (LH C+E, RH C+G)
    for (const k of ["a", "d", "z", "b"]) await page.keyboard.down(k);
    const kbChord = await page.evaluate(() => ({
      playing: document.querySelectorAll(".piano-key.playing").length,
      lhNotes: document.querySelector(".hand-left .hand-notes").textContent,
      rhNotes: document.querySelector(".hand-right .hand-notes").textContent,
    }));
    assert.deepEqual(kbChord, { playing: 4, lhNotes: "C · E", rhNotes: "C · G" });
    for (const k of ["a", "d", "z", "b"]) await page.keyboard.up(k);
    assert.equal(await page.locator(".piano-key.playing").count(), 0);

    // Verify Right Hand Teach Me + Left Hand auto-accompaniment
    assert.equal(await page.locator('.hand-switcher [data-hand-mode="right"]').getAttribute("aria-pressed"), "true");
    await page.getByRole("button", { name: "Teach me", exact: false }).click();
    assert.equal(await page.locator(".piano-key.next-note.next-right").count(), 1);
    assert.equal(await page.locator(".piano-key.next-note.next-left").count(), 0);
    await page.keyboard.press("z");
    await page.waitForTimeout(30);
    assert.equal(await page.locator(".hand-left.active").count(), 1, "Right Hand Teach Me auto-plays Left Hand bass");

    // Verify Left Hand Teach Me + Right Hand auto-melody + passing-note skip
    await page.locator('.hand-switcher [data-hand-mode="left"]').click();
    assert.equal(await page.locator(".piano-key.next-note.next-left").count(), 1);
    assert.equal(await page.evaluate(() => Number(document.querySelector(".piano-key.next-note.next-left").dataset.note)), 0);
    await page.keyboard.press("a");
    await page.waitForTimeout(30);
    assert.equal(await page.locator(".hand-right.active").count(), 1, "Left Hand Teach Me auto-plays Right Hand melody");
    assert.equal(
      await page.evaluate(() => Number(document.querySelector(".piano-key.next-note.next-left").dataset.note)),
      4,
      "Left Hand Teach Me advances past passing note to LH E",
    );

    // Verify Both Hands Teach Me (dual glowing keys, rolled/simultaneous hit, wrong-key resilience)
    await page.locator('.hand-switcher [data-hand-mode="both"]').click();
    assert.equal(await page.locator(".piano-key.next-note").count(), 2);
    assert.equal(await page.locator(".piano-key.next-note.next-left").count(), 1);
    assert.equal(await page.locator(".piano-key.next-note.next-right").count(), 1);
    await page.keyboard.press("f"); // wrong note -> still 2 next-notes
    assert.equal(await page.locator(".piano-key.next-note").count(), 2);
    await page.keyboard.press("a"); // hits LH C -> only RH C remains
    assert.equal(await page.locator(".piano-key.next-note").count(), 1);
    assert.equal(await page.locator(".piano-key.next-note.next-right").count(), 1);
    await page.keyboard.press("z"); // completes step 0 -> step 1 has lh=null, rh=C (1 next-right)
    assert.equal(await page.locator(".piano-key.next-note").count(), 1);
    assert.equal(await page.locator(".piano-key.next-note.next-right").count(), 1);
    await page.keyboard.press("z"); // completes step 1 -> step 2 has lh=E(4) + rh=G(19)
    assert.deepEqual(
      await page.evaluate(() => ({
        left: Number(document.querySelector(".piano-key.next-note.next-left")?.dataset.note),
        right: Number(document.querySelector(".piano-key.next-note.next-right")?.dataset.note),
      })),
      { left: 4, right: 19 },
    );

    // Verify polyphonic two-hand Play song & Stop song + Key/Scale transposition stays inside hand zones
    await page.getByLabel("Key", { exact: true }).selectOption("7");
    await page.getByLabel("Scale", { exact: true }).selectOption("minor");
    const transposed = await page.evaluate(() => ({
      left: Number(document.querySelector(".piano-key.next-note.next-left")?.dataset.note),
      right: Number(document.querySelector(".piano-key.next-note.next-right")?.dataset.note),
    }));
    assert.ok(transposed.left < 12 && transposed.right >= 12, `Transposed hands stay in zones: ${JSON.stringify(transposed)}`);
    await page.getByRole("button", { name: "Play song", exact: false }).click();
    await page.waitForTimeout(40);
    assert.equal(await page.locator(".hand-left.active").count(), 1, "Play song plays Left Hand");
    assert.equal(await page.locator(".hand-right.active").count(), 1, "Play song plays Right Hand");
    await page.getByRole("button", { name: "Stop song", exact: false }).click();
    assert.equal(await page.locator(".piano-key.playing").count(), 0);

    // Verify asymmetric splits (low/high) preserve exact key/scale pitch classes, lh < rh, accurate Hand HUD, and clean glissando/uncaptured release
    const splitAndGlissando = await page.evaluate(async () => {
      const pitchClasses = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
      const cMajorSet = new Set(["C", "D", "E", "F", "G", "A", "B"]);
      const tonicSel = document.querySelector('[aria-label="Key"]');
      const scaleSel = document.querySelector('[aria-label="Scale"]');
      const songSel = document.querySelector('[aria-label="Choose a song"]');
      const splitSel = document.querySelector("#handSplit");
      tonicSel.value = "0"; tonicSel.onchange();
      scaleSel.value = "major"; scaleSel.onchange();
      songSel.value = "twinkle"; songSel.onchange();
      document.querySelector('[data-hand-mode="both"]').click();
      const teachBtn = [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Teach me"));
      if (teachBtn.getAttribute("aria-pressed") !== "true") teachBtn.click();

      let outOfKey = 0;
      let inverted = 0;
      for (const sv of ["low", "high"]) {
        splitSel.value = sv; splitSel.onchange();
        for (const el of document.querySelectorAll(".song-step")) {
          const rh = el.querySelector(".step-rh").textContent;
          const lh = el.querySelector(".step-lh").textContent;
          if (!cMajorSet.has(rh)) outOfKey++;
          if (lh !== "·" && !cMajorSet.has(lh)) outOfKey++;
        }
        const ln = Number(document.querySelector(".piano-key.next-left")?.dataset.note);
        const rn = Number(document.querySelector(".piano-key.next-right")?.dataset.note);
        if (!(ln < rn)) inverted++;
      }

      // High split Mary Play song HUD attributes RH E to Right Hand and LH C to Left Hand
      splitSel.value = "high"; splitSel.onchange();
      songSel.value = "mary"; songSel.onchange();
      [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Play song")).click();
      await new Promise((r) => setTimeout(r, 30));
      const highSplitHud = {
        lh: document.querySelector(".hand-left .hand-notes").textContent,
        rh: document.querySelector(".hand-right .hand-notes").textContent,
      };
      [...document.querySelectorAll("button")].find((b) => b.textContent.includes("Stop song")).click();
      splitSel.value = "auto"; splitSel.onchange();

      // Glissando pointermove + uncaptured body pointerup leaves 0 stuck keys
      const k0 = document.querySelector('.piano-key[data-note="0"]');
      const k2 = document.querySelector('.piano-key[data-note="2"]');
      const r0 = k0.getBoundingClientRect(), r2 = k2.getBoundingClientRect();
      k0.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 91, pointerType: "touch", clientX: r0.left + r0.width / 2, clientY: r0.bottom - 15 }));
      k0.dispatchEvent(new PointerEvent("pointermove", { bubbles: true, pointerId: 91, pointerType: "touch", clientX: r2.left + r2.width / 2, clientY: r2.bottom - 15 }));
      const duringSlide = [...document.querySelectorAll(".piano-key.playing")].map((e) => Number(e.dataset.note));
      document.body.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 91, pointerType: "touch", clientX: 4, clientY: 4 }));
      const afterBodyRelease = document.querySelectorAll(".piano-key.playing").length;

      // Full end-to-end completion of Twinkle in Left, Right, and Both Teach Me modes
      songSel.value = "twinkle"; songSel.onchange();
      const completions = {};
      for (const mode of ["right", "left", "both"]) {
        document.querySelector(`[data-hand-mode="${mode}"]`).click();
        if (teachBtn.getAttribute("aria-pressed") !== "true") teachBtn.click();
        let guard = 0;
        while (teachBtn.getAttribute("aria-pressed") === "true" && guard < 80) {
          guard++;
          const target = document.querySelector(".piano-key.next-left") || document.querySelector(".piano-key.next-right");
          if (!target) break;
          target.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, pointerId: 200 + guard }));
          target.dispatchEvent(new PointerEvent("pointerup", { bubbles: true, pointerId: 200 + guard }));
        }
        completions[mode] =
          teachBtn.getAttribute("aria-pressed") === "false" &&
          document.querySelector("#status").textContent.includes("Amazing");
      }

      return { outOfKey, inverted, highSplitHud, duringSlide, afterBodyRelease, completions };
    });
    assert.equal(splitAndGlissando.outOfKey, 0, "Asymmetric split preserves exact key pitch classes");
    assert.equal(splitAndGlissando.inverted, 0, "Left hand always stays strictly below Right hand");
    assert.deepEqual(splitAndGlissando.highSplitHud, { lh: "C", rh: "E" });
    assert.deepEqual(splitAndGlissando.duringSlide, [2]);
    assert.equal(splitAndGlissando.afterBodyRelease, 0, "Uncaptured body pointerup stops glissando note cleanly");
    assert.deepEqual(splitAndGlissando.completions, { right: true, left: true, both: true });

    // Verify mobile asymmetric rail does not overlap Split pill with L/R labels
    await page.setViewportSize({ width: 390, height: 844 });
    const mobileRailOverlap = await page.evaluate(() => {
      const splitSel = document.querySelector("#handSplit");
      const overlaps = (a, b) => a.width > 0 && b.width > 0 && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
      let bad = 0;
      for (const sv of ["low", "high"]) {
        splitSel.value = sv; splitSel.onchange();
        const sr = document.querySelector(".rail-split").getBoundingClientRect();
        for (const el of document.querySelectorAll(".rail-left span, .rail-right span")) {
          if (overlaps(sr, el.getBoundingClientRect())) bad++;
        }
      }
      splitSel.value = "auto"; splitSel.onchange();
      return bad;
    });
    assert.equal(mobileRailOverlap, 0, "Split pill never overlaps L/R rail labels on 390x844");

    assert.deepEqual(errors, [], "No uncaught page errors");
    console.log(
      `PASS voice ranking (anti-Eloquence), 4-language default & single-language setting, B1–B12 checks, ${stats.totalChapters} deep chapters across ${stats.subjects} subjects, ${imageUrls.length} verified book images, and zero-scroll tablet fit across all ${appDirs.length} baby_* apps`,
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
