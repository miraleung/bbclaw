// Replay each new model's own worked answer. Validate the full character shelf
// independently of the handwritten starter set.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");
const base = process.env.BABY_APPS_URL || "http://localhost:8000";
(async () => {
  const chars = [...JSON.parse(fs.readFileSync("play/hanzi/index.json"))];
  assert.equal(new Set(chars).size, 10000);
  for (let i = 0; i < 100; i++) {
    const pack = JSON.parse(fs.readFileSync("play/hanzi/" + i + ".json"));
    for (const c of chars.slice(i * 100, i * 100 + 100)) {
      const model = pack[c];
      assert.ok(
        model.strokes.length && model.strokes.length === model.medians.length,
        c,
      );
      assert.ok(
        model.medians.every(
          (path) =>
            path.length &&
            path.every(([x, y]) => Number.isFinite(x) && Number.isFinite(y)),
        ),
        c,
      );
    }
  }
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 800, height: 600 },
    });
    await page.goto(base + "/play/index.html?app=computers");
    const subjects = await page.evaluate(() => Object.keys(Experiments));
    let solved = 0;
    for (const subject of subjects) {
      await page.goto(base + "/play/index.html?app=" + subject);
      solved += await page.evaluate(() => {
        const menu = document.querySelector('select[aria-label="Chapter"]');
        let count = 0;
        if (!menu) return 0;
        for (const opt of menu.options) {
          menu.value = opt.value;
          menu.onchange();
          const board = document.querySelector(".game-board"),
            answer = () =>
              document.querySelector(".answer-card strong").innerText;
          if (board.querySelector(".job-tiles")) {
            for (const batch of answer()
              .split("\n")
              .filter((l) => /^\d+\./.test(l))) {
              for (const label of batch.replace(/^\d+\. /, "").split(" + ")) {
                [...board.querySelectorAll("button")]
                  .find((b) => b.firstChild.textContent === label)
                  .click();
              }
              board.querySelector(".job-bench").click();
            }
          } else if (board.querySelector(".guest-shelf")) {
            let turns = 0;
            while (
              !document
                .querySelector(".feedback")
                .textContent.startsWith("★") &&
              turns++ < 20
            ) {
              const animal = answer()
                .split("Move ")[1]
                .split(/ or |\./)[0];
              [...board.querySelectorAll("button")]
                .find((b) => b.firstChild.textContent === animal)
                .click();
            }
          } else if (board.querySelector(".witness-page")) {
            const [a, b] = answer().split("\n")[0].split(" · ");
            [...board.querySelectorAll("button")]
              .find(
                (el) =>
                  el.firstChild.textContent === a &&
                  el.lastChild.textContent === b,
              )
              .click();
          } else if (board.querySelector(".coordinate-lab")) {
            const [x, y] = answer()
              .match(/\((-?\d+), (-?\d+)\)/)
              .slice(1)
              .map(Number);
            const g = board.querySelector("svg");
            for (const [value, pos, neg] of [
              [x, "ArrowRight", "ArrowLeft"],
              [y, "ArrowUp", "ArrowDown"],
            ]) {
              for (let n = 0; n < Math.abs(value); n++)
                g.dispatchEvent(
                  new KeyboardEvent("keydown", { key: value < 0 ? neg : pos }),
                );
            }
            g.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
          } else if (board.querySelector(".beam-lab")) {
            const goal = answer()
              .match(/weight 1 at (\d+) and weight \d+ at (\d+)/i)
              .slice(1)
              .map(Number);
            for (let i = 0; i < 2; i++) {
              const piece = () =>
                board.querySelector('[data-load="' + i + '"]');
              const position = Number(
                piece().getAttribute("aria-label").split("stud ")[1],
              );
              for (let k = 0; k < Math.abs(goal[i] - position); k++)
                piece().dispatchEvent(
                  new KeyboardEvent("keydown", {
                    key: position < goal[i] ? "ArrowRight" : "ArrowLeft",
                  }),
                );
            }
          } else if (board.querySelector(".curve-lab")) {
            const values = answer()
              .split("\n")
              .slice(0, 2)
              .map((s) => s.split(": ")[1]);
            const cards = [
              ...board.querySelectorAll(".wave-parameters button"),
            ];
            cards.forEach((card, i) => {
              for (
                let k = 0;
                k < 6 && card.querySelector("strong").textContent !== values[i];
                k++
              )
                card.click();
            });
          } else continue;
          if (!document.querySelector(".feedback").textContent.startsWith("★"))
            throw Error(opt.text + " failed");
          count++;
        }
        return count;
      });
    }
    assert.equal(solved, 94);
    await page.goto(base + "/play/index.html?app=alphabet");
    await page
      .getByLabel("Letter game")
      .selectOption({ label: "Build the word" });
    const spelling = await page.locator(".game-board h2").innerText();
    for (const ch of [...spelling.toUpperCase()].filter((c) =>
      /\p{L}/u.test(c),
    )) {
      await page
        .locator(".spell-tiles button:enabled")
        .filter({ hasText: new RegExp("^" + ch + "$") })
        .first()
        .click();
    }
    assert.match(await page.locator(".feedback").innerText(), /^★/);
    await page.goto(base + "/baby_pictogram/index.html");
    await page.locator(".picture-hero a").click();
    await page
      .getByRole("dialog", { name: "万字字库" })
      .locator(".character-grid button")
      .first()
      .click();
    await page
      .getByRole("dialog", { name: "万字字库" })
      .waitFor({ state: "hidden" });
    assert.match(await page.locator(".game-board h2").innerText(), /狮子/);
    await page.goto(base + "/play/index.html?app=hanzi");
    await page.waitForFunction(() => !!navigator.serviceWorker.controller);
    await page.context().setOffline(true);
    await page.getByRole("button", { name: "万字字库" }).click();
    const modal = page.getByRole("dialog", { name: "万字字库" });
    await modal.getByRole("searchbox").fill(chars.at(-1));
    await modal
      .getByRole("button", { name: chars.at(-1), exact: true })
      .click();
    await modal.waitFor({ state: "hidden" });
    assert.ok((await page.locator(".game-board svg path").count()) > 0);
    assert.match(
      await page.locator(".game-board h2").innerText(),
      new RegExp(chars.at(-1)),
    );
    console.log(
      "PASS",
      solved,
      "worked solutions, 10,000 stroke models and last-pack offline lookup",
    );
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
