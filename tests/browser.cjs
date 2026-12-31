/* Run against the static server. Device voice playback is mocked; OCR is real. */
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.BABY_APPS_URL || "http://127.0.0.1:8000";
const mockSpeech = () => {
  const voices = [
    ["en-CA", "English"],
    ["fr-CA", "French"],
    ["zh-CN", "Mandarin"],
    ["zh-HK", "Cantonese"],
  ].map(([lang, name]) => ({ lang, name, voiceURI: name }));
  window.__spoken = [];
  window.__activeSpeech = [];
  window.__pending = [];
  window.__cancelled = 0;
  document.addEventListener("babyspeechactive", (e) => {
    if (e.detail) window.__activeSpeech.push(e.detail);
  });
  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: {
      getVoices: () => voices,
      addEventListener: () => {},
      speak: (u) => {
        window.__spoken.push({
          text: u.text,
          lang: u.lang,
          voice: u.voice?.name,
        });
        window.__pending.push(u);
        u.onstart?.();
      },
      cancel: () => {
        window.__cancelled++;
        window.__pending = [];
      },
    },
  });
  window.__finish = () => window.__pending.shift()?.onend?.();
};
(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  await context.addInitScript(mockSpeech);
  const page = await context.newPage(),
    errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  async function visit(folder) {
    await page.goto(base + "/" + folder + (folder ? "/index.html" : ""));
  }
  async function finish() {
    await page.evaluate(() => window.__finish());
    await page.waitForTimeout(20);
  }
  async function spoken() {
    return page.evaluate(() => window.__spoken);
  }
  async function drain() {
    for (let i = 0; i < 30; i++) {
      if (!(await page.evaluate(() => window.__pending.length))) break;
      await finish();
    }
  }
  for (const folder of [
    "",
    "baby_editor",
    "baby_music",
    "baby_emoji",
    "baby_pictogram",
    "baby_translate",
    "baby_camera",
    "baby_math",
    "baby_programming",
  ]) {
    await visit(folder);
    if (folder === "baby_emoji" || folder === "baby_pictogram")
      await page.waitForSelector(".picture-tile");
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      folder + " has mobile overflow",
    );
    if (folder) {
      await page.getByRole("button", { name: "Settings and help" }).click();
      assert.equal(await page.locator("dialog[open]").evaluate((d) => d.open), true);
      await page.getByRole("button", { name: "Switch light / dark" }).click();
      assert.equal(
        await page.locator("html").getAttribute("data-theme"),
        "dark",
      );
      await page.getByRole("button", { name: "Switch light / dark" }).click();
      await page.getByRole("button", { name: "Close settings" }).click();
    }
  }
  console.log(
    "PASS mobile app loading, layout, settings, and persistent themes",
  );
  await visit("");
  await page.locator("#unlockInput").tap();
  await page.locator("#unlockInput").pressSequentially("abc");
  assert.equal(
    await page.evaluate(() => document.activeElement.id),
    "unlockInput",
  );
  assert.equal(await page.locator("#content").isVisible(), false);
  console.log("PASS visible password input retains focus");
  await visit("baby_editor");
  await page.locator("#editor").fill("cat dog cat ");
  await page.waitForTimeout(30);
  assert.equal((await spoken()).length, 1);
  assert.equal(await page.locator("mark").textContent(), "cat");
  assert.equal(
    await page
      .locator("mark")
      .evaluate((n) => n.previousSibling.textContent.length),
    0,
  );
  await finish();
  assert.equal((await spoken()).length, 2);
  assert.equal(await page.locator("mark").textContent(), "dog");
  await finish();
  assert.equal(
    await page
      .locator("mark")
      .evaluate((n) => n.previousSibling.textContent.length),
    8,
  );
  assert.equal(await page.evaluate(() => window.__cancelled), 0);
  await drain();
  await page.evaluate(() => {
    const t = document.querySelector("#editor");
    t.setSelectionRange(4, 4);
  });
  await page.locator("#editor").pressSequentially("cat ");
  assert.equal(
    await page
      .locator("mark")
      .evaluate((n) => n.previousSibling.textContent.length),
    4,
  );
  await drain();
  await page.getByRole("button", { name: "Settings and help" }).click();
  await page.locator("#language").selectOption("zhBoth");
  await page.getByRole("button", { name: "Close settings" }).click();
  await page.evaluate(() => {
    window.__activeSpeech.length = 0;
  });
  await page.locator("#editor").fill("你好 123 ");
  await page.waitForFunction(
    () =>
      window.__activeSpeech.length >= 2 &&
      window.__spoken.at(-1)?.text === "123",
    null,
    { timeout: 10000 },
  );
  assert.deepEqual(
    await page.evaluate(() =>
      window.__activeSpeech.slice(0, 2).map((e) => [e.text, e.lang, e.source]),
    ),
    [
      ["你好", "zh-CN", "audio"],
      ["你好", "zh-HK", "audio"],
    ],
  );
  assert.deepEqual((await spoken()).at(-1), {
    text: "123",
    lang: "zh-CN",
    voice: "Mandarin",
  });
  await finish();
  assert.deepEqual((await spoken()).at(-1), {
    text: "123",
    lang: "zh-HK",
    voice: "Cantonese",
  });
  await drain();
  await page.locator("#editor").fill("");
  await page.locator("#editor").fill("今天天气真好 ");
  const before = (await spoken()).length;
  assert.equal((await spoken()).at(-1).lang, "zh-CN");
  assert.equal((await spoken()).at(-1).text, "今天天气真好");
  await page.waitForTimeout(1300);
  assert.equal(
    (await spoken()).length,
    before,
    "Cantonese must wait for Mandarin end",
  );
  await finish();
  assert.equal((await spoken()).at(-1).lang, "zh-HK");
  assert.equal((await spoken()).at(-1).voice, "Cantonese");
  await drain();
  await page.locator("#editor").fill("");
  await page.evaluate(() => {
    window.__activeSpeech.length = 0;
    const t = document.querySelector("#editor");
    t.dispatchEvent(new CompositionEvent("compositionstart"));
    t.value = "小猫";
    t.setSelectionRange(2, 2);
    t.dispatchEvent(
      new InputEvent("input", {
        inputType: "insertCompositionText",
        data: "小猫",
        isComposing: true,
      }),
    );
    t.dispatchEvent(new CompositionEvent("compositionend", { data: "小猫" }));
  });
  await page.waitForFunction(() => window.__activeSpeech.length >= 2, null, {
    timeout: 10000,
  });
  assert.deepEqual(
    await page.evaluate(() =>
      window.__activeSpeech.map((e) => [e.text, e.lang, e.source]),
    ),
    [
      ["小猫", "zh-CN", "audio"],
      ["小猫", "zh-HK", "audio"],
    ],
  );
  await drain();
  console.log(
    "PASS repeated-word positions, middle insertion, speech ordering, numbers, and Chinese composition",
  );
  await visit("baby_music");
  await page.keyboard.down("a");
  await page.keyboard.down("s");
  assert.equal(await page.locator(".playing").count(), 2);
  await page.keyboard.up("a");
  assert.equal(await page.locator(".playing").count(), 1);
  await page.keyboard.up("s");
  assert.equal(await page.locator(".playing").count(), 0);
  const key = page.getByRole("button", { name: "E, keyboard D", exact: true });
  await key.tap();
  assert.equal(await page.locator(".playing").count(), 0);
  console.log("PASS piano keyboard chords and touch release");
  await visit("baby_emoji");
  await page.waitForSelector(".picture-tile");
  await page.getByRole("button", { name: "Z", exact: true }).tap();
  assert.equal(await page.locator(".word-display").textContent(), "zebra");
  await page.locator("#displayLanguage").selectOption("fr");
  await page.getByRole("button", { name: "Z", exact: true }).tap();
  assert.equal(await page.locator(".word-display").textContent(), "zèbre");
  await visit("baby_pictogram");
  await page.waitForSelector(".picture-tile");
  await page.getByRole("searchbox").fill("butterfly");
  await page.getByRole("button", { name: "✨ Find", exact: true }).click();
  assert.equal(await page.locator(".big-emoji").textContent(), "🦋");
  console.log("PASS multilingual letter exploration and word pictures");
  await visit("baby_translate");
  await page.locator("#translationInput").fill("apple");
  await page.waitForTimeout(800);
  assert.equal(await page.locator("#result-fr").inputValue(), "pomme");
  assert.equal(await page.locator("#result-zh").inputValue(), "苹果");
  assert.equal(await page.locator("#result-en").getAttribute("readonly"), "");
  await page.locator("#translationInput").fill("the toy is spinning");
  await page.waitForTimeout(800);
  assert.equal(await page.locator("#result-fr").count(), 0);
  assert.equal(
    await page
      .getByRole("button", { name: "Try online", exact: false })
      .isVisible(),
    true,
  );
  await page.route("https://api.mymemory.translated.net/**", async (route) => {
    const u = new URL(route.request().url());
    await route.fulfill({
      json: {
        responseStatus: 200,
        responseData: {
          translatedText: u.searchParams.get("langpair").endsWith("fr")
            ? "le jouet tourne"
            : "玩具在转",
        },
      },
    });
  });
  await page.getByRole("button", { name: "Try online", exact: false }).click();
  await page.waitForSelector("#result-zh");
  assert.equal(
    await page.locator("#result-fr").inputValue(),
    "le jouet tourne",
  );
  await page.reload();
  assert.equal(
    await page
      .getByRole("button", { name: "the toy is spinning", exact: false })
      .count(),
    1,
  );
  console.log(
    "PASS offline and explicit online translation, read-only output, and history",
  );
  await visit("baby_math");
  await page.getByRole("button",{name:"Play equation"}).click();
  await page.getByText(/together make 5/).waitFor();
  await page.getByRole("button",{name:"Addition. Switch to subtraction"}).click();
  await page.getByRole("button",{name:"Play equation"}).click();
  await page.getByText(/leaves 1/).waitFor();
  await visit("baby_programming");
  await page.getByRole("button", { name: "Settings and help" }).click();
  await page.locator("#robotSpeed").fill("80");
  await page.getByRole("button", { name: "Close settings" }).click();
  await page
    .getByRole("combobox", { name: "Example project" })
    .selectOption("count");
  await page.getByRole("button", { name: /Run$/, exact: false }).click();
  await page.waitForFunction(
    () =>
      document.querySelector("#status").textContent.includes("Plan finished"),
    null,
    { timeout: 10000 },
  );
  assert.match(
    await page.locator(".world-score").textContent(),
    /Counter 4.*Steps 4/,
  );
  await page.getByRole("button", { name: "Move up", exact: true }).click();
  await page.waitForTimeout(200);
  assert.match(await page.locator(".world-score").textContent(), /Steps 5/);
  await page.reload();
  assert.equal(await page.locator(".code-block").count(), 5);
  console.log(
    "PASS robot variables, while-loop, game events, and saved project",
  );
  await page
    .getByRole("combobox", { name: "Example project" })
    .selectOption("dance");
  await page.getByRole("button", { name: /Run$/ }).click();
  await page.waitForFunction(() =>
    document.querySelector("#status").textContent.includes("Plan finished"),
  );
  assert.equal(
    await page.locator(".world-cell.robot .direction").textContent(),
    "↑",
  );
  assert.equal(await page.locator(".robot-bubble").textContent(), "Ta da!");
  await page
    .getByRole("combobox", { name: "Example project" })
    .selectOption("choose");
  await page
    .getByRole("combobox", { name: "World paint tool" })
    .selectOption("wall");
  await page
    .getByRole("button", { name: "Row 8, column 2: empty", exact: true })
    .click();
  await page.getByRole("button", { name: /Run$/ }).click();
  await page.waitForFunction(() =>
    document.querySelector("#status").textContent.includes("Plan finished"),
  );
  assert.match(await page.locator(".world-score").textContent(), /Steps 4/);
  console.log(
    "PASS robot for-loops, reusable functions, if/else, and world editing",
  );
  await visit("baby_camera");
  await page.locator("#recognizedText").fill("苹果");
  await page.getByRole("button", { name: "Translate words" }).click();
  assert.match(await page.locator(".pinyin").textContent(), /píng guǒ/);
  assert.match(
    await page.locator(".translation-card").first().textContent(),
    /apple/,
  );
  await page.evaluate(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 900;
    canvas.height = 220;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, 900, 220);
    ctx.fillStyle = "black";
    ctx.font = "100px Arial";
    ctx.fillText("hello", 50, 145);
    window.__ocrImage = canvas.toDataURL("image/png").split(",")[1];
  });
  const image = await page.evaluate(() => window.__ocrImage);
  await page
    .getByLabel("Choose a photo", { exact: true })
    .setInputFiles({
      name: "hello.png",
      mimeType: "image/png",
      buffer: Buffer.from(image, "base64"),
    });
  await page
    .getByRole("combobox", { name: "Recognition language" })
    .selectOption("eng");
  await page.getByRole("button", { name: "Read picture" }).click();
  await page.waitForFunction(
    () =>
      document
        .querySelector("#recognizedText")
        .value.toLowerCase()
        .includes("hello"),
    null,
    { timeout: 60000 },
  );
  console.log("PASS real on-device OCR and Chinese pinyin translation");
  const chineseImage = await page.evaluate(() => {
    const c = document.createElement("canvas");
    c.width = 900;
    c.height = 220;
    const x = c.getContext("2d");
    x.fillStyle = "white";
    x.fillRect(0, 0, 900, 220);
    x.fillStyle = "black";
    x.font = "100px sans-serif";
    x.fillText("苹果", 50, 145);
    return c.toDataURL().split(",")[1];
  });
  // Chinese fixture needs a CJK font on the host; skip this fixture when unavailable.
  if (process.env.BABY_TEST_CJK === "1") {
    await page
      .getByLabel("Choose a photo", { exact: true })
      .setInputFiles({
        name: "chinese.png",
        mimeType: "image/png",
        buffer: Buffer.from(chineseImage, "base64"),
      });
    await page
      .getByRole("combobox", { name: "Recognition language" })
      .selectOption("chi_sim+chi_tra+eng");
    await page.getByRole("button", { name: "Read picture" }).click();
    await page.waitForFunction(
      () => document.querySelector("#recognizedText").value.includes("苹果"),
      null,
      { timeout: 60000 },
    );
    assert.match(
      await page.locator(".translation-card").first().textContent(),
      /apple/,
    );
    console.log("PASS real Chinese OCR with all local language models");
  }
  await page.locator("#recognizedText").fill("shi");
  await page.getByRole("button", { name: "Translate words" }).click();
  assert.ok((await page.locator(".picture-tile").count()) > 1);
  console.log("PASS ambiguous pinyin choices");
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);
  await visit("baby_math");
  assert.match(await page.title(), /Number Playground/);
  await visit("baby_camera");
  await page
    .getByLabel("Choose a photo", { exact: true })
    .setInputFiles({
      name: "hello.png",
      mimeType: "image/png",
      buffer: Buffer.from(image, "base64"),
    });
  await page
    .getByRole("combobox", { name: "Recognition language" })
    .selectOption("eng");
  await page.getByRole("button", { name: "Read picture" }).click();
  await page.waitForFunction(
    () =>
      document
        .querySelector("#recognizedText")
        .value.toLowerCase()
        .includes("hello"),
    null,
    { timeout: 60000 },
  );
  console.log("PASS offline app navigation and cached real OCR");
  await context.setOffline(false);
  await page.setViewportSize({ width: 1280, height: 900 });
  await visit("baby_programming");
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth > innerWidth,
    ),
    false,
  );
  assert.deepEqual(errors, []);
  console.log("PASS desktop layout and no browser exceptions");
  await browser.close();
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
