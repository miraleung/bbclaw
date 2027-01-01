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
    await page.locator(".stem-prompt-text").textContent(),
    /6 sides/,
  );
  await visit("fractions");
  await page.getByRole("button", { name: "Slice 2", exact: true }).click();
  await page.getByRole("button", { name: /Check Half/ }).click();
  assert.match(
    await page.locator(".stem-status-pill").textContent(),
    /Exactly half/,
  );
  await page.getByRole("button", { name: /Split ×2/ }).click();
  assert.match(
    await page.locator(".stem-readout").textContent(),
    /2\/4 = 4\/8/,
  );
  await page.goto(base + "/baby_long_division/index.html?chapter=bundle-packing");
  await page.getByRole("button", { name: "47 ÷ 3", exact: true }).click();
  for (let i = 0; i < 4; i++)
    await page.getByRole("button", { name: "Next step", exact: false }).click();
  assert.match(
    await page.locator(".stem-readout").textContent(),
    /47 ÷ 3 = 15 remainder 2/,
  );
  await page.getByRole("button", { name: "0 ÷ 3", exact: true }).click();
  for (let i = 0; i < 4; i++)
    await page.getByRole("button", { name: "Next step", exact: false }).click();
  assert.match(
    await page.locator(".stem-readout").textContent(),
    /0 ÷ 3 = 0/,
  );
  await visit("algebra");
  for (let i = 0; i < 2; i++)
    await page
      .getByRole("button", { name: /BOTH sides/ })
      .click();
  await page
    .getByRole("button", { name: /Share boxes/ })
    .click();
  await page
    .getByRole("button", { name: /Open mystery box/ })
    .click();
  assert.match(
    await page.locator(".stem-status-pill").textContent(),
    /3 apples/,
  );
  await visit("calculus");
  const calcBefore = await page.locator(".stem-readout").textContent();
  const calcHandle = await page.locator(".stem-stage .stem-handle").first().boundingBox();
  assert.ok(calcHandle);
  await page.mouse.move(calcHandle.x + calcHandle.width / 2, calcHandle.y + calcHandle.height / 2);
  await page.mouse.down();
  await page.mouse.move(calcHandle.x + calcHandle.width / 2 + 70, calcHandle.y + calcHandle.height / 2 - 20, { steps: 5 });
  await page.mouse.up();
  assert.notEqual(await page.locator(".stem-readout").textContent(), calcBefore);
  await page.goto(base + "/baby_calculus/index.html?chapter=rain-bucket-integrator");
  await page.getByRole("button", { name: "16", exact: true }).click();
  assert.match(await page.locator(".stem-readout").textContent(), /Buckets \(n\)\s*16/);
  assert.match(await page.locator(".stem-readout").textContent(), /Exact Area T²\/2\s*8\.00/);
  await visit("differentials");
  await page.getByRole("button", { name: "Medium Step (0.50)", exact: true }).click();
  assert.match(await page.locator(".stem-readout").textContent(), /Step dx\s*0\.50/);
  assert.match(await page.locator(".stem-readout").textContent(), /Curvature Gap \(dx\)²\s*0\.2500/);
  await visit("multivariable");
  const mvSummit = await page.locator(".stem-stage svg circle").first().boundingBox();
  const mvHandle = await page.locator(".stem-stage .stem-handle").first().boundingBox();
  assert.ok(mvSummit && mvHandle);
  await page.mouse.move(mvHandle.x + mvHandle.width / 2, mvHandle.y + mvHandle.height / 2);
  await page.mouse.down();
  await page.mouse.move(mvSummit.x + mvSummit.width / 2, mvSummit.y + mvSummit.height / 2, { steps: 6 });
  await page.mouse.up();
  assert.match(
    await page.locator(".stem-status-pill").textContent(),
    /found the top/,
  );
  await visit("linear_algebra");
  const laBefore = await page.locator(".stem-readout").textContent();
  const laHandle = await page.locator(".stem-stage .drag-handle").first().boundingBox();
  assert.ok(laHandle);
  await page.mouse.move(laHandle.x + laHandle.width / 2, laHandle.y + laHandle.height / 2);
  await page.mouse.down();
  await page.mouse.move(laHandle.x + laHandle.width / 2 - 60, laHandle.y + laHandle.height / 2 + 25, { steps: 5 });
  await page.mouse.up();
  assert.notEqual(await page.locator(".stem-readout").textContent(), laBefore);
  await page.getByRole("button", { name: "✨ Mirror", exact: true }).click();
  await page.locator(".stem-svg").click();
  assert.match(await page.locator(".stem-readout").textContent(), /Determinant\s*-1\.00/);
  await visit("statistics");
  assert.match(await page.locator(".stem-readout").textContent(), /Fair Share \(Mean\)\s*3\.00/);
  assert.match(await page.locator(".stem-readout").textContent(), /Middle \(Median\)\s*2(?![0-9])/);
  await page.getByRole("button", { name: "Add height 6", exact: true }).click();
  assert.match(await page.locator(".stem-readout").textContent(), /Flowers \(n\)\s*6/);
  await visit("complex_numbers");
  for (let i = 0; i < 4; i++)
    await page
      .locator(".stem-controls")
      .getByRole("button", { name: "Quarter-turn", exact: false })
      .click();
  assert.match(
    await page.locator(".stem-readout").textContent(),
    /1\.00 \+ 0\.00i/,
  );
  assert.match(
    await page.locator(".stem-status-pill").textContent(),
    /1\.00 \+ 0\.00i/,
  );
  await visit("vectors");
  const vecBefore = await page.locator(".stem-readout").textContent();
  const vecStatusBefore = await page.locator(".stem-status-pill").textContent();
  const vecHandle = await page.locator(".stem-stage .stem-handle").first().boundingBox();
  assert.ok(vecHandle);
  await page.mouse.move(vecHandle.x + vecHandle.width / 2, vecHandle.y + vecHandle.height / 2);
  await page.mouse.down();
  await page.mouse.move(vecHandle.x + vecHandle.width / 2 - 76, vecHandle.y + vecHandle.height / 2 + 38, { steps: 5 });
  await page.mouse.up();
  assert.notEqual(await page.locator(".stem-readout").textContent(), vecBefore);
  assert.notEqual(await page.locator(".stem-status-pill").textContent(), vecStatusBefore);
  await visit("combinatorics");
  assert.match(await page.locator(".stem-readout").textContent(), /0 \/ 6/);
  for (const button of await page.locator(".outfit-card").all())
    await button.click();
  assert.match(await page.locator(".stem-readout").textContent(), /6 \/ 6/);
  assert.match(
    await page.locator(".stem-status-pill").textContent(),
    /Found all 6\/6 outfits!/,
  );
  await visit("differential_equations");
  await page.getByRole("button", { name: "Reset", exact: false }).click();
  await page
    .getByRole("button", { name: "Next growing step", exact: false })
    .click();
  assert.match(
    await page.locator(".stem-status-pill").textContent(),
    /Size 2\.38/,
  );
  await page
    .getByRole("button", { name: "Next growing step", exact: false })
    .click();
  assert.match(
    await page.locator(".stem-readout").textContent(),
    /Stepped Size\s*2\.97/,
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
    await page.getByRole("button", { name: gate, exact: true }).click();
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
  await page.getByRole("button", { name: "🌿 Grass", exact: true }).click();
  const rampHandle = await page.locator(".stem-stage .stem-handle").first().boundingBox();
  assert.ok(rampHandle);
  await page.mouse.move(rampHandle.x + rampHandle.width / 2, rampHandle.y + rampHandle.height / 2);
  await page.mouse.down();
  await page.mouse.move(rampHandle.x + rampHandle.width / 2, rampHandle.y + rampHandle.height / 2 - 48, { steps: 5 });
  await page.mouse.up();
  await page.getByRole("button", { name: "▶ Slide", exact: true }).click();
  assert.match(
    await page.locator(".stem-status-pill").textContent(),
    /Stuck! Friction holds the sleds still/,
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
  assert.equal(await page.locator(".app-card").count(), 37 + await page.evaluate(()=>Object.keys(PlayCatalog).length));
  await page.getByRole("searchbox", { name: "Find an app" }).fill("quantum");
  assert.equal(await page.locator(".app-card:visible").count(), 1);
  await page.getByRole("searchbox", { name: "Find an app" }).fill("linear algebra");
  assert.equal(await page.locator(".app-card:visible").count(), 1);
  await page.getByRole("searchbox", { name: "Find an app" }).fill("high school");
  assert.ok((await page.locator(".app-card:visible").count()) >= 1);
  await page.getByRole("searchbox", { name: "Find an app" }).fill("");
  for (const width of [320, 390, 1280]) {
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

  // Zero Dead-Click Canvas Probe across Graph Garden, Shape Studio, and /play/ Geometry & Multivariable
  await page.setViewportSize({ width: 1024, height: 768 });

  // 1. Graph Garden (baby_high_school_math StemStudio): coordinates, chance, and linear-graph respond directly on central stage
  await visit("high_school_math");
  const coordCell = page.locator('.stem-stage svg [data-coord="0,0"]');
  const coordBefore = await coordCell.locator("text").textContent();
  await coordCell.click();
  const coordAfter = await coordCell.locator("text").textContent();
  const coordStatus = await page.locator(".stem-status-pill").textContent();
  assert.notEqual(coordAfter, coordBefore, "Graph Garden coordinates click updates SVG cell");
  assert.ok(
    /Tapped|Bloom/i.test(coordStatus),
    `Graph Garden coordinates click updates status: ${coordStatus}`,
  );

  await page.goto(base + "/baby_high_school_math/index.html?chapter=chance");
  await page.waitForSelector('.stem-stage svg [aria-label="Tap bag to draw a token"]');
  await page.locator('.stem-stage svg [aria-label="Tap bag to draw a token"]').click();
  assert.match(await page.locator(".stem-readout").textContent(), /Observed Draws\s*[01]\/1\b/);
  assert.match(await page.locator(".stem-status-pill").textContent(), /Drew a (?:red|blue) token/);
  assert.match(await page.locator(".stem-stage svg").textContent(), /Last Draw: (?:🔴 Red|🔵 Blue)/);

  await page.goto(base + "/baby_high_school_math/index.html?chapter=linear-graph");
  await page.waitForSelector('.stem-stage svg .stem-handle');
  const eqBefore = await page.locator(".stem-readout").textContent();
  const graphHandleBox = await page.locator('.stem-stage svg [aria-label="Drag input point x"]').boundingBox();
  assert.ok(graphHandleBox, "Graph Garden linear-graph renders draggable handle on SVG");
  await page.mouse.move(graphHandleBox.x + graphHandleBox.width / 2, graphHandleBox.y + graphHandleBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(graphHandleBox.x + graphHandleBox.width / 2 + 120, graphHandleBox.y + graphHandleBox.height / 2 - 20, { steps: 6 });
  await page.mouse.up();
  const eqAfter = await page.locator(".stem-readout").textContent();
  assert.notEqual(eqAfter, eqBefore, "Graph Garden linear-graph SVG drag updates readout");

  // 2. Shape Studio (baby_geometry): shape-builder rotate handle + symmetry-mirror freehand draw
  await page.goto(base + "/baby_geometry/index.html?chapter=shape-builder");
  await page.waitForSelector(".stem-stage .geo-rotate-handle");
  const cornersBefore = await page.locator('.stem-svg [data-corner]').evaluateAll((els) =>
    els.map((e) => `${e.getAttribute("cx")},${e.getAttribute("cy")}`).join("|"),
  );
  const rotBox = await page.locator(".stem-stage .geo-rotate-handle").boundingBox();
  assert.ok(rotBox, "Shape Studio rotate handle visible");
  await page.mouse.move(rotBox.x + rotBox.width / 2, rotBox.y + rotBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(rotBox.x + rotBox.width / 2 + 95, rotBox.y + rotBox.height / 2 + 55, { steps: 8 });
  await page.mouse.up();
  const cornersAfter = await page.locator('.stem-svg [data-corner]').evaluateAll((els) =>
    els.map((e) => `${e.getAttribute("cx")},${e.getAttribute("cy")}`).join("|"),
  );
  assert.notEqual(cornersAfter, cornersBefore, "Shape Studio rotate handle rotates polygon");

  await page.goto(base + "/baby_geometry/index.html?chapter=symmetry-mirror");
  await page.waitForSelector(".stem-stage svg");
  const symReadoutBefore = await page.locator(".stem-readout").innerText();
  const symBox = await page.locator(".stem-stage svg").boundingBox();
  await page.mouse.move(symBox.x + symBox.width * 0.58, symBox.y + symBox.height * 0.36);
  await page.mouse.down();
  await page.mouse.move(symBox.x + symBox.width * 0.68, symBox.y + symBox.height * 0.54, { steps: 8 });
  await page.mouse.up();
  const symReadoutAfter = await page.locator(".stem-readout").innerText();
  assert.notEqual(symReadoutAfter, symReadoutBefore, "Symmetry mirror freehand draw updates strokes/readout");

  // 3. /play/?app=geometry (Polygon angles): corner-to-corner diagonal draw
  await page.goto(base + "/play/index.html?app=geometry");
  await page.waitForSelector('[role="tablist"][aria-label="Chapters"]');
  await page.locator('[role="tablist"][aria-label="Chapters"] [role="tab"]', { hasText: "Polygon angles" }).click();
  await page.waitForSelector('.game-board svg [aria-label="Corner 1"]');
  const diagBefore = await page.locator(".game-board svg line").count();
  await page.locator('.game-board svg [aria-label="Corner 1"]').click();
  await page.locator('.game-board svg [aria-label="Corner 3"]').click();
  const diagAfter = await page.locator(".game-board svg line").count();
  assert.ok(diagAfter > diagBefore, "Polygon angles draws diagonal between non-adjacent corners");

  // 4. /play/?app=multivariable (Hill height = 30 - x^2 - y^2): direct contour hill drag
  await page.goto(base + "/play/index.html?app=multivariable");
  await page.waitForSelector('[role="tablist"][aria-label="Chapters"]');
  await page.locator('[role="tablist"][aria-label="Chapters"] [role="tab"]', { hasText: "Hill height" }).click();
  await page.waitForSelector(".game-board svg");
  const hillReadoutBefore = await page.locator('.game-board [aria-live="polite"]').textContent();
  const hillBox = await page.locator(".game-board svg").boundingBox();
  await page.mouse.move(hillBox.x + 172 * (hillBox.width / 600), hillBox.y + 142 * (hillBox.height / 280));
  await page.mouse.down();
  await page.mouse.move(hillBox.x + 235 * (hillBox.width / 600), hillBox.y + 92 * (hillBox.height / 280), { steps: 6 });
  await page.mouse.up();
  const hillReadoutAfter = await page.locator('.game-board [aria-live="polite"]').textContent();
  assert.notEqual(hillReadoutAfter, hillReadoutBefore, "Hill height contour drag updates (x, y) & height readout");

  assert.deepEqual(errors, []);
  console.log("PASS Zero Dead-Click Canvas Probe");
  await browser.close();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
