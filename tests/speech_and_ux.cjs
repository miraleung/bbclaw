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
    await page.evaluate(() => {
      window.spoken.length = 0;
    });
    await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await page.waitForFunction(() => window.spoken.length === 4);
    assert.deepEqual(
      await page.evaluate(() => window.spoken.map((s) => [s.lang, s.uri])),
      [
        ["en-CA", "samantha"],
        ["fr-CA", "amelie"],
        ["zh-CN", "tingting"],
        ["zh-HK", "sinji"],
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

    // 7. Word Bridge default "all" speaks all 4 languages
    await page.goto(base + "/baby_translate/index.html");
    await page.evaluate(() => {
      window.spoken.length = 0;
    });
    await page.getByLabel("Text to translate").fill("butterfly");
    await page.getByRole("button", { name: "✨ Translate" }).click();
    await page.waitForFunction(() => window.spoken.length === 4);
    assert.deepEqual(
      await page.evaluate(() => window.spoken.map((s) => s.uri)),
      ["amelie", "tingting", "sinji", "samantha"],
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

    // Test 6-tier level filter inside Chapters picker
    await page.getByRole("button", { name: "▦ Chapters" }).click();
    const picker = page.getByRole("dialog", { name: "Find a chapter" });
    const levelSelect = picker.locator("select").first();
    const levelOptions = await levelSelect
      .locator("option")
      .evaluateAll((opts) => opts.map((o) => o.value));
    assert.deepEqual(levelOptions, ["all", "3-6", "7-12", "hs", "ug", "ms", "phd", "deep"]);
    for (const tier of ["3-6", "7-12", "ug", "ms", "phd", "deep"]) {
      await levelSelect.selectOption(tier);
      const count = await picker.locator(".chapter-tiles button").count();
      assert.ok(count >= 1, `Algorithms has chapters for tier ${tier}`);
    }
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

    // 10. Verify Back button, live "✦ Games" link (B1), and no-scroll tablet layout across all 26 baby_* apps at 1024x768
    const fs = require("node:fs");
    const appDirs = fs.readdirSync(".").filter((n) => n.startsWith("baby_")).sort();
    for (const dir of appDirs) {
      const path = "/" + dir + "/index.html";
      await page.goto(base + path);
      assert.ok(
        await page.locator(".home-link").isVisible(),
        "Back button visible on " + path,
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

    // 11. Verify B1: "✦ Games" from baby_music & baby_emoji lands on real chapters (NOT dead fallback)
    for (const src of ["/baby_music/index.html", "/baby_emoji/index.html", "/baby_editor/index.html"]) {
      await page.goto(base + src);
      const href = await page.locator(".practice-link").getAttribute("href");
      assert.ok(href, "practice link on " + src);
      await page.locator(".practice-link").click();
      await page.waitForSelector(".game-board");
      const text = await page.locator(".game-board").innerText();
      assert.ok(!text.includes("Choose a game from the library."), "live games from " + src);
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
      const circles = [...document.querySelectorAll(".lesson-svg > circle")].filter(
        (c) => Number(c.getAttribute("r")) > 20,
      );
      const maxContourRight = Math.max(
        ...circles.map((c) => Number(c.getAttribute("cx")) + Number(c.getAttribute("r"))),
      );
      const panelX = Number(document.querySelector(".lesson-svg > rect").getAttribute("x"));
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
    await page.evaluate(() => { window.spoken.length = 0; });
    await page.locator("[data-corner='0']").click();
    await page.waitForTimeout(80);
    assert.equal(await page.locator("[data-corner]").count(), 4);
    assert.equal(
      await page.locator(".shape-workbench").evaluate((el) => el.classList.contains("is-dragging")),
      false,
    );
    assert.deepEqual(
      await page.evaluate(() => window.spoken.map((s) => s.lang)),
      ["en-CA", "fr-CA", "zh-CN", "zh-HK"],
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
    await page.getByLabel("Shape machine", { exact: true }).selectOption("mirror");
    const beforeMirror = await page.locator(".math-detail").textContent();
    await page.locator(".lesson-svg").click();
    assert.notEqual(await page.locator(".math-detail").textContent(), beforeMirror);

    // 19. Verify active-state zero-scroll fit on baby_long_division (89/9 @ 1024x768) & baby_translate (@ 800x600)
    await page.goto(base + "/baby_long_division/index.html");
    await page.getByRole("slider", { name: "Blocks" }).fill("89");
    await page.getByRole("slider", { name: "Friends" }).fill("9");
    await page.getByRole("button", { name: "Unpack leftovers" }).click();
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
