// Run against the static server with Playwright installed.
const assert = require("node:assert/strict");
const { chromium } = require("playwright");
const base = process.env.BABY_APPS_URL || "http://localhost:8000";

(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 800, height: 600 },
      serviceWorkers: "block",
    });
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    const board = page.locator(".game-board");
    const answer = page.locator(".answer-card strong");
    const feedback = page.locator(".feedback");
    const button = (name) => board.getByRole("button", { name, exact: true });
    const win = async () => assert.match(await feedback.innerText(), /^★/);
    async function fits(label) {
      assert.deepEqual(
        await page.evaluate(() => [
          document.documentElement.scrollWidth <= innerWidth + 1,
          document.documentElement.scrollHeight <= innerHeight + 1,
        ]),
        [true, true],
        label,
      );
    }
    async function chapter(app, name) {
      const query = new URLSearchParams({ app, chapter: name });
      await page.goto(base + "/play/index.html?" + query);
      assert.equal(
        await page.locator('select[aria-label="Chapter"]').count(),
        0,
        "no duplicate chapter select",
      );
      assert.equal(
        await page
          .locator('[role="tablist"][aria-label="Chapters"] [role="tab"][aria-current="true"] .chapter-pill-name')
          .innerText(),
        name,
      );
    }
    async function tapSvg(locator, x, y) {
      const p = await locator.evaluate(
        (svg, point) => {
          const display = new DOMPoint(...point).matrixTransform(
            svg.getScreenCTM(),
          );
          return [display.x, display.y];
        },
        [x, y],
      );
      await page.mouse.click(...p);
    }

    await page.goto(base + "/play/index.html?app=linear_algebra");
    await page.getByRole("button", { name: "Chapters", exact: false }).click();
    const picker = page.getByRole("dialog", { name: "Find a chapter" });
    await picker.getByRole("searchbox").fill("eigenvector");
    await picker
      .getByRole("button", { name: "Eigenvector hunt", exact: true })
      .click();
    assert.equal(
      new URL(page.url()).searchParams.get("chapter"),
      "Eigenvector hunt",
    );
    await fits("chapter navigation");

    await chapter("linear_algebra", "Matrix multiplication");
    for (const [label, values] of [
      ["A", [1, 2, 0, 1]],
      ["B", [0, -1, 1, 0]],
    ]) {
      for (const [i, value] of values.entries()) {
        await board
          .getByLabel(
            label + " row " + (1 + (i >> 1)) + " column " + (1 + (i % 2)),
            { exact: true },
          )
          .selectOption(String(value));
      }
    }
    await page.getByRole("button", { name: "Hide solutions" }).click();
    for (const n of [0, -1, 1, 2]) await button(String(n)).click();
    await win();
    await page.locator(".answer-card").click();
    assert.match(await answer.innerText(), /0 +-1\n1 +2/);
    await fits("filled matrix");
    await page.reload();
    assert.equal(
      await page.locator(".answer-card").getAttribute("aria-expanded"),
      "true",
    );

    await chapter("linear_algebra", "Signed area studio");
    await tapSvg(board.locator("svg"), 0, 48);
    await win();
    assert.match(await board.locator("output").innerText(), /Area 2 · flipped/);
    await chapter("linear_algebra", "Eigenvector hunt");
    await tapSvg(board.locator("svg"), 48, 0);
    await win();
    assert.match(await feedback.innerText(), /eigenvalue is 2/);

    await chapter("linear_algebra", "Find the kernel");
    await tapSvg(board.locator("svg"), 24, 24);
    await win();
    await chapter("linear_algebra", "Change of basis");
    await board.getByLabel("Input x", { exact: true }).selectOption("1");
    await board.getByLabel("Input y", { exact: true }).selectOption("2");
    await win();
    await chapter("linear_algebra", "Orthogonal projection");
    await tapSvg(board.locator("svg"), 48, -48);
    await win();

    await chapter("algorithms", "Minimum spanning tree");
    for (const edge of (await answer.innerText()).split("\n")[0].split(", ")) {
      await board
        .getByRole("button", { name: "Road " + edge + ",", exact: false })
        .press("Enter");
    }
    await win();

    for (const name of [
      "Grow a silhouette",
      "Shrink a silhouette",
      "Outline detector",
      "Remove speckles",
    ]) {
      await chapter("vision", name);
      for (let r = 0; r < 3; r++) {
        const witness = (await answer.innerText()).match(
          /^From the start, flip ([A-D1-4, ]+)/,
        )[1];
        for (const tile of witness.split(", "))
          await button("Tile " + tile).click();
        await win();
        await fits(name + " solved");
        await page.getByRole("button", { name: "New game" }).click();
      }
    }

    await chapter("distributed", "A consistent snapshot");
    for (const name of [
      "Send token",
      "Record the houses",
      "Record the channel",
    ]) {
      // Strip the decorative emoji from the accessible button names.
      await board.getByRole("button", { name }).click();
    }
    await win();
    await board.getByRole("button", { name: "One step back" }).click();
    assert.doesNotMatch(await feedback.innerText(), /^★/);

    await chapter("cad", "Build from a blueprint");
    await button("Two across").click();
    await board
      .getByRole("button", { name: "Stack A1, height 0", exact: true })
      .press("Enter");
    assert.match(await board.locator("output").innerText(), /Volume 2/);
    await button("One stud").click();
    await board
      .getByRole("button", { name: "Stack B1, height 1", exact: true })
      .press("Enter");
    await button("Lift one").click();
    await board
      .getByRole("button", { name: "Stack A1, height 1", exact: true })
      .press("Enter");
    assert.match(await feedback.innerText(), /Lift the bricks on top/);
    await board.getByRole("button", { name: "Undo" }).click({ clickCount: 2 });
    await board.getByRole("button", { name: "Turn view" }).click();
    await button("One stud").click();
    const targets = (await answer.innerText())
      .split("\n")
      .slice(1, 5)
      .flatMap((row) => row.trim().split(/ +/).map(Number));
    for (const [i, height] of targets.entries()) {
      for (let n = 0; n < height; n++) {
        const stud = "ABCD"[i % 4] + (1 + (i >> 2));
        await board
          .getByRole("button", {
            name: "Stack " + stud + ", height " + n,
            exact: true,
          })
          .press("Enter");
      }
    }
    await win();
    await fits("constructed staircase");

    await chapter("electricity", "Capacitor transient");
    for (const line of (await answer.innerText()).split("\n").slice(0, 2)) {
      const [label, value] = line.split(": ");
      const parameter = board.getByRole("button", { name: label });
      for (
        let i = 0;
        i < 3 && !(await parameter.innerText()).includes(value);
        i++
      ) {
        await parameter.click();
      }
    }
    await win();

    await page.goto(base + "/play/index.html?app=hanzi");
    const themes = page.getByLabel("选择主题");
    await themes.selectOption({ label: "科学与发明" });
    await page.getByLabel("选择汉字").selectOption({ label: "🧲 磁 · 磁铁" });
    assert.match(await board.innerText(), /磁铁能吸住一些金属/);
    const median = await page.evaluate(
      async () => (await (await fetch("strokes.json")).json()).磁.medians[0],
    );
    const coordinates = await board.locator("svg").evaluate(
      (svg, median) =>
        median.map(([x, y]) => {
          const p = new DOMPoint(x, 900 - y).matrixTransform(
            svg.getScreenCTM(),
          );
          return [p.x, p.y];
        }),
      median,
    );
    await page.mouse.move(...coordinates[0]);
    await page.mouse.down();
    for (const p of coordinates.slice(1)) await page.mouse.move(...p);
    await page.mouse.up();
    assert.equal(await board.locator('svg path[fill="#367c69"]').count(), 1);
    await fits("handwriting practice");

    await page.goto(base + "/baby_long_division/index.html");
    await page.getByRole("slider", { name: "Blocks" }).fill("89");
    await page.getByRole("slider", { name: "Friends" }).fill("9");
    await page.getByRole("button", { name: "Unpack leftovers" }).click();
    await fits("nine baskets and 89 loose pieces");

    await page.goto(base + "/baby_geometry/index.html");
    const polygon = page.locator(".shape-workbench");
    const before = await polygon.locator("polygon").getAttribute("points");
    const handle = polygon.locator("[data-corner='0']");
    const pointsBefore = before.split(" ");
    const dot = await handle.boundingBox();
    await page.mouse.move(dot.x + dot.width / 2, dot.y + dot.height / 2);
    await page.mouse.down();
    await page.mouse.move(
      dot.x + dot.width / 2 + 25,
      dot.y + dot.height / 2 + 16,
      { steps: 4 },
    );
    await page.mouse.up();
    const after = (
      await polygon.locator("polygon").getAttribute("points")
    ).split(" ");
    assert.notEqual(after[0], pointsBefore[0]);
    assert.deepEqual(after.slice(1), pointsBefore.slice(1));
    await polygon.locator("circle[data-edge='1']").click();
    assert.equal(await polygon.locator("[data-corner]").count(), 5);
    await polygon.locator("[data-corner='0']").click();
    assert.equal(await polygon.locator("[data-corner]").count(), 5);
    await page.getByRole("button", { name: "− Corner" }).click();
    assert.equal(await polygon.locator("[data-corner]").count(), 4);
    await fits("edited polygon");

    await page.goto(base + "/baby_programming/index.html");
    await page.getByLabel("Example project").selectOption("challengeSteps");
    await page
      .getByRole("button", { name: "Row 8, column 2: star", exact: true })
      .click();
    await page
      .getByRole("button", { name: "Row 8, column 2: robot", exact: true })
      .waitFor();
    await page.getByRole("button", { name: /Reset world/ }).click();
    await page
      .getByRole("button", { name: "Row 8, column 1: robot", exact: true })
      .waitFor();
    await page
      .getByRole("button", { name: "Row 8, column 2: star", exact: true })
      .waitFor();
    await page
      .getByRole("button", { name: "Row 8, column 4: star", exact: true })
      .waitFor();
    const add = page.locator(".block-palette button").first();
    for (let i = 0; i < 30; i++) await add.click();
    assert.ok(
      await page
        .locator(".code-container")
        .evaluate((node) => node.scrollHeight > node.clientHeight),
    );
    await fits("30-block program");
    await page.getByRole("button", { name: "Clear program" }).click();
    await page.locator(".code-empty").waitFor();
    const testPlan = page.getByRole("button", { name: "Test plan" });
    const robotChecks = page.getByRole("dialog", {
      name: "Robot project checks",
    });
    const runTests = robotChecks.getByRole("button", {
      name: "Run all three tests",
    });
    await testPlan.click();
    assert.equal(
      await robotChecks
        .locator(".robot-project-hint")
        .getAttribute("aria-expanded"),
      "true",
    );
    await runTests.click();
    assert.match(await robotChecks.getByRole("status").innerText(), /1 of 3/);
    await robotChecks.getByRole("button", { name: "Close" }).click();
    await page
      .locator(".block-palette")
      .getByRole("button", { name: /While loop/ })
      .click();
    await page
      .getByLabel("condition", { exact: true })
      .selectOption("untilGoal");
    await page
      .getByRole("button", { name: /Add to While loop inside/ })
      .click();
    await add.click();
    await testPlan.click();
    await runTests.click();
    assert.match(await robotChecks.getByRole("status").innerText(), /3 of 3/);
    assert.match(
      await robotChecks
        .getByRole("button", { name: "Try Already at the flag" })
        .innerText(),
      /0 moves/,
    );
    await robotChecks
      .getByRole("button", { name: "Try Short hallway" })
      .click();
    await page.getByRole("button", { name: "Row 3, column 1: robot" }).click();
    await page
      .getByRole("button", { name: "Row 3, column 3: robot" })
      .waitFor();
    assert.ok(await page.getByLabel("World paint tool").isDisabled());
    await testPlan.click();
    await robotChecks.getByRole("button", { name: "Back to my map" }).click();
    await page
      .getByRole("button", { name: "Row 8, column 1: robot" })
      .waitFor();
    await page.reload();
    await page
      .getByRole("button", { name: "Row 8, column 1: robot" })
      .waitFor();
    assert.equal(
      await page.getByLabel("condition", { exact: true }).inputValue(),
      "untilGoal",
    );

    const step = {
      type: "if",
      condition: "clear",
      children: [{ type: "move" }],
      otherwise: [{ type: "right" }],
    };
    const loop = (block) => ({
      type: "while",
      condition: "untilGoal",
      children: [block],
    });
    const importCode = async (start, functions = {}) => {
      const project = await page.evaluate(() => BabyApps.load("robotProject"));
      project.code = { ...project.code, start, ...functions };
      await page.getByLabel("Import robot project").setInputFiles({
        name: "robot.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(project)),
      });
      await page.waitForFunction(
        (saved) => JSON.stringify(BabyApps.load("robotProject").code) === saved,
        JSON.stringify(project.code),
      );
    };
    const closeChecks = () =>
      robotChecks.getByRole("button", { name: "Close" }).click();
    const projectChoice = robotChecks.getByLabel("Robot project", {
      exact: true,
    });
    await importCode([loop(step)]);
    await testPlan.click();
    await projectChoice.selectOption({ label: "Follow a turning path" });
    await runTests.click();
    assert.match(await robotChecks.getByRole("status").innerText(), /3 of 3/);
    await projectChoice.selectOption({
      label: "Collect every star with one reusable step",
    });
    await runTests.click();
    assert.match(await robotChecks.getByRole("status").innerText(), /0 of 3/);
    assert.match(
      await robotChecks
        .getByRole("button", { name: "Try Two corners" })
        .innerText(),
      /Call the same function at least twice/,
    );
    await closeChecks();
    await importCode([loop({ type: "call", fn: "fn_step" })], {
      fn_step: [step],
    });
    await testPlan.click();
    await runTests.click();
    assert.match(await robotChecks.getByRole("status").innerText(), /3 of 3/);
    await closeChecks();

    await chapter("writing", "Explain a ramp result");
    const note = (name) =>
      board.locator(".writing-note-cards").getByRole("button", { name });
    await note("Trial log").click();
    await button("Keep this note").click();
    await note("Start marks").click();
    await button("Keep this note").click();
    await button("Open your draft →").click();
    for (const part of ["Finding", "Measurements", "Inference", "Next test"]) {
      await button(part).click();
      await button((await answer.innerText()).split("\n")[1]).click();
    }
    await button("Get reader feedback →").click();
    await button((await answer.innerText()).split("\n")[0]).click();
    await button("Open the finished page →").click();
    const writing = page.getByRole("textbox", {
      name: "Your finished writing",
    });
    await writing.fill("We can race the sleds on the same floor.");
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      button("Save my page").click(),
    ]);
    assert.equal(download.suggestedFilename(), "my-writing.txt");
    await page.reload();
    assert.equal(
      await writing.inputValue(),
      "We can race the sleds on the same floor.",
    );
    await writing.fill("");
    await page.reload();
    assert.equal(await writing.inputValue(), "");
    await fits("finished writing project");

    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto(base + "/baby_programming/index.html");
    await fits("robot workshop in portrait");
    await chapter("cad", "Build from a blueprint");
    await fits("brick board in portrait");

    const offline = await browser.newContext();
    const cachedPage = await offline.newPage();
    await cachedPage.goto(base + "/play/index.html");
    await cachedPage.waitForFunction(() =>
      Boolean(navigator.serviceWorker.controller),
    );
    await offline.setOffline(true);
    await cachedPage.goto(
      base + "/play/index.html?app=linear_algebra&chapter=Eigenvector+hunt",
    );
    await cachedPage
      .getByRole("button", { name: "Aim (1, 0)", exact: true })
      .click();
    assert.match(await cachedPage.locator(".feedback").innerText(), /^★/);
    await cachedPage.goto(base + "/play/index.html?app=hanzi");
    await cachedPage
      .getByLabel("选择主题")
      .selectOption({ label: "阅读与表达" });
    assert.match(await cachedPage.locator(".game-board").innerText(), /描写/);
    await cachedPage.goto(
      base + "/play/index.html?app=physics&chapter=Make+the+ramp+race+fair",
    );
    await cachedPage.locator(".paired-science-run").click();
    assert.equal(
      await cachedPage.locator(".paired-science-log button").count(),
      1,
    );
    await cachedPage.goto(base + "/baby_programming/index.html");
    await cachedPage.getByRole("button", { name: "Test plan" }).click();
    await cachedPage
      .getByRole("button", { name: "Run all three tests" })
      .click();
    assert.match(
      await cachedPage.locator(".robot-projects [role=status]").innerText(),
      /1 of 3/,
    );
    await offline.close();

    assert.deepEqual(errors, []);
    console.log(
      "PASS direct play, solution witnesses, handwriting and active tablet layouts",
    );
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
