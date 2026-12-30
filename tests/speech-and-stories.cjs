const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.BABY_APPS_URL || "http://127.0.0.1:8000";

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      // Simulate Apple iPadOS / macOS alphabetical voice list where Eloquence
      // novelty voices appear BEFORE natural voices like Tingting, Amélie, Samantha.
      window.testVoices = [
        { lang: "en-US", name: "Albert", voiceURI: "albert" },
        { lang: "en-CA", name: "Eddy (English (Canada))", voiceURI: "eddy-en" },
        { lang: "en-CA", name: "Samantha", voiceURI: "samantha" },
        { lang: "fr-CA", name: "Eddy (French (Canada))", voiceURI: "eddy-fr" },
        { lang: "fr-CA", name: "Amélie", voiceURI: "amelie" },
        { lang: "zh-CN", name: "Eddy (Chinese (China mainland))", voiceURI: "eddy-zh" },
        { lang: "zh-CN", name: "Flo (Chinese (China mainland))", voiceURI: "flo-zh" },
        { lang: "zh-CN", name: "Grandma (Chinese (China mainland))", voiceURI: "grandma-zh" },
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
              voice: u.voice?.voiceURI,
            });
            queueMicrotask(() => u.onend?.());
          },
        },
      });
    });

    // 1. Blank front screen retains commented-out welcome UI and unlocks cleanly.
    await page.goto(base + "/index.html");
    const rawHtml = await page.evaluate(() => document.getElementById("locked").innerHTML);
    assert.match(rawHtml, /<!--[\s\S]*lock-card[\s\S]*-->/);
    assert.equal(await page.locator("#locked .lock-card").count(), 0);
    await page.locator("#unlockInput").click();
    assert.equal(await page.evaluate(() => document.activeElement.id), "unlockInput");

    // 2. Emoji Safari defaults to ALL FOUR languages starting with selected language,
    //    always choosing natural voices (never Eddy/Albert/Flo/Grandma)!
    await page.goto(base + "/baby_emoji/index.html");
    await page.waitForSelector(".picture-tile");
    await page.evaluate(() => (spoken.length = 0));
    await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await page.waitForTimeout(40);
    let seq = await page.evaluate(() => spoken.slice());
    assert.deepEqual(
      seq.map((s) => [s.lang, s.voice]),
      [
        ["en-CA", "samantha"],
        ["fr-CA", "amelie"],
        ["zh-CN", "tingting"],
        ["zh-HK", "sinji"],
      ],
    );

    // Selected French rotates: fr -> zh (Mandarin) -> yue (Cantonese) -> en
    await page.locator("#displayLanguage").selectOption("fr");
    await page.evaluate(() => (spoken.length = 0));
    await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await page.waitForTimeout(40);
    seq = await page.evaluate(() => spoken.slice());
    assert.deepEqual(
      seq.map((s) => [s.lang, s.voice]),
      [
        ["fr-CA", "amelie"],
        ["zh-CN", "tingting"],
        ["zh-HK", "sinji"],
        ["en-CA", "samantha"],
      ],
    );

    // Picture Words also defaults to ALL FOUR languages!
    await page.goto(base + "/baby_pictogram/index.html");
    await page.waitForSelector(".picture-tile");
    await page.locator("#displayLanguage").selectOption("en");
    await page.evaluate(() => (spoken.length = 0));
    await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await page.waitForTimeout(40);
    seq = await page.evaluate(() => spoken.slice());
    assert.deepEqual(
      seq.map((s) => s.lang),
      ["en-CA", "fr-CA", "zh-CN", "zh-HK"],
    );

    // 3. Single-language setting ("Spoken voices") persists and speaks only that language.
    await page.getByRole("button", { name: "Settings and help" }).click();
    await page.getByLabel("Spoken voices").selectOption("zh");
    await page.getByRole("button", { name: "Close settings" }).click();
    await page.evaluate(() => (spoken.length = 0));
    await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await page.waitForTimeout(40);
    seq = await page.evaluate(() => spoken.slice());
    assert.deepEqual(
      seq.map((s) => [s.lang, s.voice]),
      [["zh-CN", "tingting"]],
    );

    await page.getByRole("button", { name: "Settings and help" }).click();
    await page.getByLabel("Spoken voices").selectOption("yue");
    await page.getByRole("button", { name: "Close settings" }).click();
    await page.evaluate(() => (spoken.length = 0));
    await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await page.waitForTimeout(40);
    seq = await page.evaluate(() => spoken.slice());
    assert.deepEqual(
      seq.map((s) => [s.lang, s.voice]),
      [["zh-HK", "sinji"]],
    );

    // Reset back to default "all"
    await page.getByRole("button", { name: "Settings and help" }).click();
    await page.getByLabel("Spoken voices").selectOption("all");
    await page.getByRole("button", { name: "Close settings" }).click();

    // 4. Cantonese-afterward in Mandarin activities (hanzi + mandarin sentences) under default "all"
    await page.goto(base + "/play/index.html?app=hanzi");
    await page.evaluate(() => (spoken.length = 0));
    await page.getByRole("button", { name: "🔊 读一读" }).click();
    await page.waitForTimeout(40);
    seq = await page.evaluate(() => spoken.slice());
    assert.deepEqual(
      seq.map((s) => [s.lang, s.voice]),
      [
        ["zh-CN", "tingting"],
        ["zh-HK", "sinji"],
      ],
    );

    await page.goto(base + "/play/index.html?app=mandarin");
    await page.evaluate(() => (spoken.length = 0));
    await page.getByRole("button", { name: "听完整句子" }).click();
    await page.waitForTimeout(40);
    seq = await page.evaluate(() => spoken.slice());
    assert.deepEqual(
      seq.map((s) => [s.lang, s.voice]),
      [
        ["zh-CN", "tingting"],
        ["zh-HK", "sinji"],
      ],
    );

    // 5. Fallback to zh-TW Mandarin if no zh-CN voice exists (never Eloquence or English)
    const twChoice = await page.evaluate(() => {
      window.testVoices = [
        { lang: "en-US", name: "Samantha", voiceURI: "samantha" },
        { lang: "zh-TW", name: "Meijia", voiceURI: "meijia" },
        { lang: "zh-HK", name: "Sinji", voiceURI: "sinji" },
      ];
      return BabyApps.chooseVoice("zh-CN")?.voiceURI;
    });
    assert.equal(twChoice, "meijia");

    // 6. Story Shelf has Aesop, Chinese Fables, Monkey King, Curious Milo, and STEM stories
    await page.goto(base + "/baby_reader/index.html");
    await page.getByLabel("Language", { exact: true }).selectOption("en");
    const titles = await page.evaluate(() =>
      StoryLibrary.filter((b) => b.en).map((b) => b.en.title),
    );
    assert.ok(titles.includes("The Tortoise and the Hare"));
    assert.ok(titles.includes("The Monkey King and the Golden Staff"));
    assert.ok(titles.includes("Milo and the Big Red Balloon"));
    assert.ok(titles.includes("Ada’s Bridge of Paper Triangles"));
    assert.ok(titles.includes("Cao Chong Weighs the Elephant"));
    assert.ok(!titles.includes("Punishment"));
    assert.ok(!titles.includes("Children of wax"));
    for (const col of ["aesop", "chinese", "monkey-king", "curious", "stem"]) {
      await page.getByLabel("Story collection").selectOption(col);
      assert.ok((await page.locator(".book-cover").count()) >= 5, col);
    }

    assert.deepEqual(errors, []);
    console.log(
      "PASS natural voice selection (anti-Eloquence), 4-language default, single-language setting, Cantonese-afterward, blank front screen, and curated story collections",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
