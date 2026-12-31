const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.BABY_APPS_URL || "http://localhost:8000";
(async () => {
  const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 900, height: 700 } });
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(() => {
      if (location.pathname === "/index.html")
        history.replaceState({ libraryOpen: true }, "");
      window.testVoices = [
        { lang: "zh-CN", name: "Mandarin", voiceURI: "zh" },
        { lang: "yue-HK", name: "Cantonese", voiceURI: "yue" },
      ];
      window.spoken = [];
      window.activeSpeech = [];
      document.addEventListener("babyspeechactive", (e) => {
        if (e.detail) window.activeSpeech.push(e.detail);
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
          speak(utterance) {
            window.spoken.push([utterance.lang, utterance.voice?.voiceURI]);
            queueMicrotask(utterance.onend);
          },
        },
      });
    });
    await p.goto(base + "/index.html");
    assert.equal(
      await p.locator(".app-card:not([hidden])").count(),
      await p.locator(".app-card").count(),
    );
    assert.ok(await p.evaluate(() => document.body.scrollHeight > innerHeight));
    await p.getByLabel("Find an app").fill("linear algebra");
    assert.equal(await p.locator(".app-card:not([hidden])").count(), 1);
    await p.goto(base + "/baby_reader/index.html");
    await p.getByLabel("Language").selectOption("zh");
    await p.getByLabel("Find a book").fill("守株待兔");
    await p.locator(".book-cover").click();
    assert.ok(await p.locator(".book-text [data-reading]").count());
    await p.getByRole("button", { name: "Settings and help" }).click();
    await p.locator(".settings-dialog [data-pinyin-toggle]").click();
    assert.equal(await p.locator("html").getAttribute("data-pinyin"), "off");
    await p.goto(base + "/baby_music/index.html");
    assert.equal(await p.locator("html").getAttribute("data-pinyin"), "off");
    const piano = p.locator(".piano");
    for (const range of ["2", "4"]) {
      await p.getByLabel("Keyboard range").selectOption(range);
      await p.locator("h1").evaluate((node) => {
        document.activeElement.blur();
      });
      await p.keyboard.down("a");
      await p.keyboard.down("z");
      assert.equal(await piano.locator(".playing").count(), 2);
      await p.keyboard.up("z");
      assert.equal(await piano.locator(".playing").count(), 1);
      await p.keyboard.up("a");
      assert.equal(await piano.locator(".playing").count(), 0);
    }
    await p.goto(base + "/play/index.html?app=hanzi");
    await p.getByRole("button", { name: "Settings and help" }).click();
    await p.getByLabel("Chinese speaking voice").selectOption("cantonese");
    await p.getByRole("button", { name: "Close settings" }).click();
    let beforeLen = await p.evaluate(() => spoken.length);
    await p.getByRole("button", { name: "🔊 读一读" }).click();
    await p.waitForFunction((n) => spoken.length > n, beforeLen, { timeout: 5000 });
    assert.deepEqual(await p.evaluate(() => spoken.at(-1)), ["zh-HK", "yue"]);
    await p.getByRole("button", { name: "查词" }).click();
    const d = p.getByRole("dialog", { name: "汉语词典" });
    await d.getByLabel("查词").fill("人");
    await d.waitFor();
    await d
      .getByRole("button", { name: "读 人", exact: true })
      .first()
      .waitFor();
    assert.match(await d.locator(".pinyin").first().textContent(), /rén/);
    beforeLen = await p.evaluate(() => spoken.length);
    await d.getByRole("button", { name: "读 人", exact: true }).first().click();
    await p.waitForFunction((n) => spoken.length > n, beforeLen, { timeout: 5000 });
    assert.deepEqual(await p.evaluate(() => spoken.at(-1)), ["zh-HK", "yue"]);
    await p.goto(base + "/play/index.html?app=mandarin");
    beforeLen = await p.evaluate(() => spoken.length);
    await p.getByRole("button", { name: "听完整句子" }).click();
    await p.waitForFunction((n) => spoken.length > n, beforeLen, { timeout: 5000 });
    assert.deepEqual(await p.evaluate(() => spoken.at(-1)), ["zh-HK", "yue"]);
    await p.goto(base + "/baby_emoji/index.html");
    await p.getByLabel("Language").selectOption("zh");
    await p.evaluate(() => {
      spoken.length = 0;
      activeSpeech.length = 0;
    });
    await p.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await p.waitForFunction(() => spoken.length >= 2, null, { timeout: 10000 });
    const emojiEvents = await p.evaluate(() => activeSpeech.slice());
    assert.ok(
      emojiEvents.some((e) => e.source === "audio" && e.lang === "zh-HK"),
      "baby_emoji Listen plays zh-HK bundled neural audio",
    );
    assert.deepEqual(
      await p.evaluate(() => spoken.map(([locale]) => locale)),
      ["en-CA", "fr-CA"],
    );
    const fallback = await p.evaluate(async () => {
      testVoices.pop();
      spoken.length = 0;
      const unbundledOk = await BabyApps.speakSequence([
        { text: "大家好，今天天气真好", lang: "zh-HK" },
        { text: "Hello", lang: "en-CA" },
      ]);
      const unbundledSpoken = spoken.slice();
      spoken.length = 0;
      const bundledOk = await BabyApps.speakSequence([
        { text: "你好", lang: "zh-HK" },
        { text: "Hello", lang: "en-CA" },
      ]);
      return { unbundledOk, unbundledSpoken, bundledOk, bundledSpoken: spoken.slice() };
    });
    assert.deepEqual(
      [fallback.unbundledOk, fallback.unbundledSpoken],
      [false, [["en-CA", undefined]]],
    );
    assert.deepEqual(
      [fallback.bundledOk, fallback.bundledSpoken],
      [true, [["en-CA", undefined]]],
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS scrollable home, pinyin toggle, second-octave keyboard, and Cantonese speech across Chinese activities",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
