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
    await p.getByRole("button", { name: "查词" }).click();
    const d = p.getByRole("dialog", { name: "汉语词典" });
    await d.getByLabel("查词").fill("人");
    await d.waitFor();
    await d
      .getByRole("button", { name: "读 人", exact: true })
      .first()
      .waitFor();
    assert.match(await d.locator(".pinyin").first().textContent(), /rén/);
    assert.deepEqual(errors, []);
    console.log(
      "PASS scrollable home, Mandarin overlays and toggle, second-octave keyboard, local Chinese dictionary",
    );
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
