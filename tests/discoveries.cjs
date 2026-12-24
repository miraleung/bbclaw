const { chromium } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const base = process.env.BABY_APPS_URL || "http://127.0.0.1:8000";
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  async function visit(name) {
    await page.goto(base + "/baby_" + name + "/index.html");
    assert.equal(await page.locator("h1").count(), 1, name);
  }
  async function slide(name, value) {
    await page.getByRole("slider", { name, exact: true }).fill(String(value));
  }
  for (const folder of fs
    .readdirSync(".")
    .filter((n) => n.startsWith("baby_"))) {
    await page.goto(base + "/" + folder + "/index.html");
    await page.waitForSelector("h1");
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
      folder + " phone overflow",
    );
    assert.equal(errors.length, 0, errors.join("\n"));
  }
  console.log("PASS standalone apps load at phone width");
  await visit("geometry");
  await page.getByRole("button",{name:"+ Corner",exact:true}).click({clickCount:2});
  assert.match(
    await page.locator(".discovery-prompt").textContent(),
    /6 sides/,
  );
  await visit("fractions");
  await page.getByRole("button", { name: "Slice 2", exact: true }).click();
  await page
    .getByRole("button", { name: "Check for half", exact: false })
    .click();
  assert.match(
    await page.locator(".challenge-result").textContent(),
    /Exactly half/,
  );
  await page
    .getByRole("button", { name: "Split each slice", exact: false })
    .click();
  assert.equal(
    await page.locator(".lesson-equation").textContent(),
    "2/4 = 4/8",
  );
  await visit("long_division");
  for (let i = 0; i < 4; i++)
    await page.getByRole("button", { name: "Next step", exact: false }).click();
  assert.equal(
    await page.locator(".lesson-equation").textContent(),
    "47 ÷ 3 = 15 remainder 2",
  );
  await slide("Blocks", 0);
  for (let i = 0; i < 4; i++)
    await page.getByRole("button", { name: "Next step", exact: false }).click();
  assert.equal(
    await page.locator(".lesson-equation").textContent(),
    "0 ÷ 3 = 0",
  );
  await visit("algebra");
  for (let i = 0; i < 2; i++)
    await page
      .getByRole("button", { name: "from BOTH sides", exact: false })
      .click();
  await page
    .getByRole("button", { name: "Share between boxes", exact: false })
    .click();
  await page
    .getByRole("button", { name: "Open the mystery", exact: false })
    .click();
  assert.match(
    await page.locator(".discovery-prompt").textContent(),
    /3 apples/,
  );
  await visit("calculus");
  await page.getByRole("combobox").selectOption("area");
  await slide("Time", 4);
  await slide("Little strips", 20);
  assert.match(
    await page.locator(".lesson-equation").textContent(),
    /Pieces: 7.60 · Exact: 8.00/,
  );
  await visit("differentials");
  await slide("Starting place", 1);
  await slide("Step size", 0.5);
  assert.match(
    await page.locator(".lesson-equation").textContent(),
    /Guess 2.00 · Real 2.25/,
  );
  await visit("multivariable");
  await slide("Across", 0);
  await slide("Up", 0);
  assert.match(
    await page.locator(".discovery-prompt").textContent(),
    /found the top/,
  );
  await visit("linear_algebra");
  await slide("Across stretch", 0);
  assert.match(
    await page.locator(".math-detail").textContent(),
    /Determinant = 0.00/,
  );
  await visit("statistics");
  assert.match(
    await page.locator(".lesson-equation").textContent(),
    /Fair share 3.00 · Middle 2/,
  );
  await visit("complex_numbers");
  for (let i = 0; i < 4; i++)
    await page
      .getByRole("button", { name: "Quarter-turn", exact: false })
      .click();
  assert.equal(
    await page.locator(".lesson-equation").textContent(),
    "1.00 + 0.00i",
  );
  await visit("vectors");
  await slide("Gold across", -2);
  await slide("Gold up", -1);
  assert.match(await page.locator(".discovery-prompt").textContent(), /home/);
  await visit("combinatorics");
  assert.match(await page.locator(".lesson-equation").textContent(), /0 \/ 6/);
  for (const button of await page.locator(".outfit-card").all())
    await button.click();
  assert.match(
    await page.locator(".discovery-prompt").textContent(),
    /every outfit/,
  );
  await visit("differential_equations");
  await page
    .getByRole("button", { name: "Next growing step", exact: false })
    .click();
  assert.match(
    await page.locator(".lesson-equation").textContent(),
    /Size 2.38/,
  );
  await visit("logic");
  for (const [gate, outputs] of Object.entries({
    AND: [false, false, false, true],
    OR: [false, true, true, true],
    XOR: [false, true, true, false],
    NAND: [true, true, true, false],
    NOR: [true, false, false, false],
    XNOR: [true, false, false, true],
  })) {
    await page.getByRole("combobox").selectOption(gate);
    const rows = await page.locator("tbody tr").allTextContents();
    assert.equal(rows.length, 4);
    for (let i = 0; i < 4; i++)
      assert.equal(
        rows[i].endsWith(outputs[i] ? "1 · on" : "0 · off"),
        true,
        gate + " row " + i,
      );
  }
  await visit("quantum");
  const mix = page.getByRole("button", { name: "Mix waves", exact: false });
  await mix.click();
  await mix.click();
  assert.match(
    await page.locator(".probability-row").first().textContent(),
    /100%/,
  );
  await page
    .getByRole("button", { name: "Reset to blue", exact: false })
    .click();
  await mix.click();
  await page
    .getByRole("button", { name: "Turn gold wave", exact: false })
    .click();
  await mix.click();
  assert.match(
    await page.locator(".probability-row").nth(1).textContent(),
    /100%/,
  );
  await visit("physics");
  await slide("Ramp angle", 5);
  await slide("Friction", 0.6);
  await page
    .getByRole("button", { name: "Race the sleds", exact: false })
    .click();
  assert.match(
    await page.locator(".challenge-result").textContent(),
    /stay still/,
  );
  console.log(
    "PASS mathematical models, truth tables, interference, and edge cases",
  );
  await visit("pictogram");
  assert.equal(await page.locator(".tile-grid > button").count(), 6);
  await page.getByRole("button", { name: "Save favorite word" }).click();
  await page.getByRole("button", { name: "Favorites", exact: false }).click();
  assert.equal(await page.locator(".tile-grid > button").count(), 1);
  await page.reload();
  assert.equal(
    await page
      .getByRole("button", { name: "Save favorite word" })
      .getAttribute("aria-pressed"),
    "true",
  );
  await page.getByRole("button",{name:"Listen & find",exact:true}).click();
  await page.getByRole("button", { name: "New round", exact: false }).click();
  assert.equal(await page.locator(".quiz-choice").count(), 3);
  const prompt = await page.locator(".quiz-prompt").textContent();
  await page
    .locator(".quiz-choices")
    .getByRole("button", { name: prompt.replace("Find: ", ""), exact: true })
    .click();
  assert.match(
    await page.locator(".quiz-prompt").textContent(),
    /You found it/,
  );
  await visit("music");
  await page.getByRole("button", { name: "Teach me", exact: false }).click();
  assert.equal(await page.locator(".next-note").count(), 1);
  await page.keyboard.press("a");
  assert.equal(await page.locator(".next-note").count(), 1);
  await page
    .getByRole("combobox", { name: "Choose a song" })
    .selectOption("mary");
  assert.match(
    await page.locator(".next-note").getAttribute("aria-label"),
    /^E,/,
  );
  await visit("translate");
  await page.locator(".extended-dictionary summary").click();
  await page
    .getByRole("searchbox", { name: "Dictionary word" })
    .fill("hypothesis");
  await page.getByRole("button", { name: "Look up", exact: false }).click();
  await page.waitForSelector(".dictionary-sense");
  assert.match(
    await page.locator(".dictionary-results").textContent(),
    /hypothèse/,
  );
  assert.match(await page.locator(".dictionary-results").textContent(), /假/);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await page.context().setOffline(true);
  await page.reload();
  await page.locator(".extended-dictionary summary").click();
  await page
    .getByRole("searchbox", { name: "Dictionary word" })
    .fill("photosynthesis");
  await page.getByRole("button", { name: "Look up", exact: false }).click();
  await page.waitForSelector(".dictionary-sense");
  assert.match(
    await page.locator(".dictionary-results").textContent(),
    /photosynthèse/,
  );
  await page.context().setOffline(false);
  console.log(
    "PASS favorites, listening game, piano practice, advanced and offline dictionary",
  );
  await page.goto(base);
  await page.evaluate(() => {
    document.getElementById("locked").remove();
    document.getElementById("content").hidden = false;
  });
  assert.equal(await page.locator(".app-card").count(), 26 + await page.evaluate(()=>Object.keys(PlayCatalog).length));
  await page.getByRole("searchbox", { name: "Find an app" }).fill("quantum");
  assert.equal(await page.locator(".app-card:visible").count(), 1);
  await page.getByRole("searchbox", { name: "Find an app" }).fill("");
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    assert.equal(
      await page.evaluate(
        () => document.documentElement.scrollWidth > innerWidth,
      ),
      false,
    );
  }
  assert.deepEqual(errors, []);
  console.log("PASS home search and responsive layouts");
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
