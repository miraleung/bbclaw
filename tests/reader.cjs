// Boundary events vary by device voice. Exercise both granularities without audio hardware.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.BABY_APPS_URL || "http://localhost:8000";

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 1024, height: 768 },
    });
    await page.addInitScript(() => {
      window.SpeechSynthesisUtterance = class {
        constructor(text) {
          this.text = text;
        }
      };
      Object.defineProperty(window, "speechSynthesis", {
        value: {
          getVoices: () => [
            { name: "French test voice", lang: "fr-FR", voiceURI: "fr-1" },
            { name: "Mandarin test voice", lang: "zh-CN", voiceURI: "zh-1" },
            { name: "Cantonese test voice", lang: "yue-HK", voiceURI: "yue-1" },
          ],
          addEventListener() {},
          cancel() {},
          speak(u) {
            window.pending = u;
            u.onstart?.();
          },
        },
      });
    });
    await page.goto(base + "/baby_reader/index.html");
    await page.getByLabel("Language", { exact: true }).selectOption("fr");
    await page.getByLabel("Find a book").fill("Corbeau");
    await page.locator(".book-cover").click();
    await page.getByRole("button", { name: "▶ Read", exact: true }).click();
    const spoken = await page.evaluate(() => pending.text);
    assert.match(spoken, /Maître corbeau, sur un arbre perché Tenait/);
    assert.ok((await page.locator(".reading").count()) > 1, "phrase fallback");
    await page.evaluate(() =>
      pending.onboundary({
        name: "word",
        charIndex: pending.text.indexOf("corbeau"),
      }),
    );
    assert.deepEqual(await page.locator(".reading").allTextContents(), [
      "corbeau",
    ]);
    await page.getByText("Ⅱ Pause", { exact: true }).click();
    await page.getByText("▶ Continue", { exact: true }).click();
    assert.match(await page.evaluate(() => pending.text), /^corbeau,/);
    await page.getByText("← Library").click();
    await page.evaluate(() => pending.onend?.());
    assert.equal(await page.locator(".book-view").isVisible(), false);
    await page.getByLabel("Language", { exact: true }).selectOption("zh");
    await page.getByLabel("Find a book").fill("守株待兔");
    await page.locator(".book-cover").click();
    await page.getByText("读一读原文").click();
    assert.match(
      await page.locator(".original-passage").innerText(),
      /宋人有耕田者/,
    );
    await page.getByRole("button", { name: "▶ Read", exact: true }).click();
    assert.match(await page.evaluate(() => pending.text), /宋国有个农夫。/);
    assert.equal(await page.evaluate(() => pending.lang), "zh-CN");
    await page.evaluate(() => pending.onend());
    assert.match(await page.evaluate(() => pending.text), /^一天/);
    await page.getByRole("button", { name: "Settings and help" }).click();
    const dialect = page.getByLabel("Chinese speaking voice");
    const narrator = page.getByLabel("Story narrator");
    assert.equal(await dialect.inputValue(), "mandarin");
    await narrator.selectOption("zh-1");
    await dialect.selectOption("cantonese");
    assert.deepEqual(
      await narrator
        .locator("option")
        .evaluateAll((options) => options.map((option) => option.value)),
      ["", "yue-1"],
    );
    await narrator.selectOption("yue-1");
    await dialect.selectOption("mandarin");
    assert.equal(await narrator.inputValue(), "zh-1");
    await dialect.selectOption("cantonese");
    assert.equal(await narrator.inputValue(), "yue-1");
    await page.getByRole("button", { name: "Close settings" }).click();
    assert.equal(await page.locator(".book-text [data-reading]").count(), 0);
    await page.getByRole("button", { name: "▶ Continue", exact: true }).click();
    assert.equal(await page.evaluate(() => pending.voice.voiceURI), "yue-1");
    assert.match(await page.evaluate(() => pending.text), /^一天/);
    await page.getByText("← Library").click();
    await page.getByLabel("Language", { exact: true }).selectOption("en");
    await page.getByLabel("Find a book").fill("Lantern Map");
    await page.locator(".book-cover").click();
    assert.equal(
      await page.getByRole("link", { name: "🔬 Try the Lab!" }).getAttribute("href"),
      "../play/index.html?app=algorithms&chapter=Binary+search",
    );
    const counts = await page.evaluate(() =>
      Object.fromEntries(
        ["en", "fr", "zh"].map((l) => [
          l,
          StoryLibrary.filter((b) => b[l]).length,
        ]),
      ),
    );
    assert.deepEqual(counts, { en: 62, fr: 23, zh: 24 });
    assert.equal(
      await page.evaluate(() =>
        StoryLibrary.some((b) => b.id === "0001" && b.fr),
      ),
      false,
    );
    console.log(
      "PASS curated shelves, word and phrase highlights, pause/resume, lab links, and independent Cantonese and Mandarin narrators",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
