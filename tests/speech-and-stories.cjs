const assert = require("node:assert/strict");
const crypto = require("node:crypto");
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

    // 1. Blank front screen retains commented-out welcome UI and unlocks cleanly
    //    on desktop, mobile, and non-HTTPS insecure contexts (crypto.subtle === undefined).
    await page.goto(base + "/index.html");
    const rawHtml = await page.evaluate(() => document.getElementById("locked").innerHTML);
    assert.match(rawHtml, /<!--[\s\S]*lock-card[\s\S]*-->/);
    assert.equal(await page.locator("#locked .lock-card").count(), 0);
    const blankMetrics = await page.evaluate(() => {
      const locked = document.getElementById("locked");
      const inp = document.getElementById("unlockInput");
      const rect = inp.getBoundingClientRect();
      const cs = getComputedStyle(inp);
      const lcs = getComputedStyle(locked);
      return {
        bg: lcs.backgroundColor,
        statusText: document.getElementById("status").textContent,
        width: rect.width,
        height: rect.height,
        opacity: parseFloat(cs.opacity),
        fontSize: parseFloat(cs.fontSize),
        outlineStyle: cs.outlineStyle,
        autocomplete: inp.getAttribute("autocomplete"),
        autocapitalize: inp.getAttribute("autocapitalize"),
        autocorrect: inp.getAttribute("autocorrect"),
        spellcheck: inp.getAttribute("spellcheck"),
        activeId: document.activeElement?.id,
      };
    });
    assert.equal(blankMetrics.bg, "rgb(255, 255, 255)");
    assert.equal(blankMetrics.statusText, "");
    assert.ok(blankMetrics.width >= 1024 && blankMetrics.height >= 768);
    assert.ok(blankMetrics.opacity > 0 && blankMetrics.opacity < 0.01);
    assert.ok(blankMetrics.fontSize >= 16);
    assert.equal(blankMetrics.outlineStyle, "none");
    assert.equal(blankMetrics.autocomplete, "off");
    assert.equal(blankMetrics.autocapitalize, "none");
    assert.equal(blankMetrics.autocorrect, "off");
    assert.equal(blankMetrics.spellcheck, "false");
    assert.equal(blankMetrics.activeId, "unlockInput");

    // Wrong password on the real unmodified page stays locked.
    await page.keyboard.type("definitely-wrong-password");
    assert.equal(await page.locator("#locked").isVisible(), true);
    assert.equal(await page.locator("#content").isVisible(), false);

    // End-to-end desktop + mobile + insecure-context unlock with a known test password hash
    // (swapping only the hash constant in assets/app.js so 100% of real unlock code & pure-JS SHA-256 run).
    const testPass = "test-pass-123";
    const testHash = crypto.createHash("sha256").update(testPass, "utf8").digest("hex");
    const realHash = "56965e2a1a995c74da500088947af11dfa27951cc350d0b97d0633075969c31b";
    const stubAppHash = async (route) => {
      const response = await route.fetch();
      const body = await response.text();
      assert.ok(body.includes(realHash), "production unlock hash intact in assets/app.js");
      await route.fulfill({ response, body: body.replace(realHash, testHash) });
    };

    // 1a. Desktop unlock WITHOUT clicking (even after blur to body), Enter/Escape clear,
    //     case sensitivity, typo/suffix recovery, and trailing whitespace.
    const deskCtx = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      serviceWorkers: "block",
    });
    try {
      await deskCtx.route("**/assets/app.js", stubAppHash);
      const dp = await deskCtx.newPage();
      dp.on("pageerror", (e) => errors.push(e.message));
      await dp.goto(base + "/index.html");
      // Wrong password + Enter clears buffer and stays locked
      await dp.keyboard.type("wrong-attempt");
      assert.equal(await dp.locator("#content").isVisible(), false);
      await dp.keyboard.press("Enter");
      assert.equal(await dp.locator("#unlockInput").inputValue(), "");
      assert.equal(await dp.locator("#content").isVisible(), false);
      // Wrong case stays locked; Escape clears buffer
      await dp.keyboard.type("TEST-PASS-123");
      assert.equal(await dp.locator("#content").isVisible(), false);
      await dp.keyboard.press("Escape");
      assert.equal(await dp.locator("#unlockInput").inputValue(), "");
      // Blur focus back to body, then type directly WITHOUT clicking
      await dp.evaluate(() => document.activeElement?.blur());
      assert.equal(await dp.evaluate(() => document.activeElement?.id), "");
      await dp.keyboard.type(testPass);
      assert.equal(await dp.locator("#locked").count(), 0);
      assert.equal(await dp.locator("#content").isVisible(), true);
      assert.equal(await dp.evaluate(() => history.state?.libraryOpen), true);
      // After unlock, typing into the home search box works normally (no stolen keys).
      const searchBox = dp.getByRole("searchbox", { name: "Find an app" });
      await searchBox.click();
      await dp.keyboard.type("piano");
      assert.equal(await searchBox.inputValue(), "piano");

      // Typo prefix followed immediately by right password recovers via suffix matching.
      const dp2 = await deskCtx.newPage();
      dp2.on("pageerror", (e) => errors.push(e.message));
      await dp2.goto(base + "/index.html");
      await dp2.keyboard.type("oops-typo" + testPass);
      assert.equal(await dp2.locator("#locked").count(), 0);
      assert.equal(await dp2.locator("#content").isVisible(), true);

      // Trailing whitespace (e.g. mobile paste/swipe) unlocks cleanly.
      const dp3 = await deskCtx.newPage();
      dp3.on("pageerror", (e) => errors.push(e.message));
      await dp3.goto(base + "/index.html");
      await dp3.locator("#unlockInput").fill(testPass + " ");
      assert.equal(await dp3.locator("#locked").count(), 0);
      assert.equal(await dp3.locator("#content").isVisible(), true);

      // Clicking left edge or pressing Home after a wrong attempt never poisons the next entry;
      // synthetic keydown with undefined event.key (Chrome autofill) does not throw.
      const dp4 = await deskCtx.newPage();
      dp4.on("pageerror", (e) => errors.push(e.message));
      await dp4.goto(base + "/index.html");
      await dp4.evaluate(() => {
        document.activeElement?.blur();
        document.body.dispatchEvent(new Event("keydown", { bubbles: true }));
      });
      await dp4.keyboard.type("wrong-desktop");
      await dp4.mouse.click(2, 300);
      assert.equal(
        await dp4.evaluate(() => document.getElementById("unlockInput").selectionStart),
        "wrong-desktop".length,
      );
      await dp4.keyboard.press("Home");
      await dp4.keyboard.type(testPass);
      assert.equal(await dp4.locator("#locked").count(), 0);
      assert.equal(await dp4.locator("#content").isVisible(), true);

      // SecurityError from history.replaceState (e.g. file:// or sandboxed WebView) still unlocks.
      const dp5 = await deskCtx.newPage();
      dp5.on("pageerror", (e) => errors.push(e.message));
      await dp5.addInitScript(() => {
        history.replaceState = () => {
          throw new DOMException("blocked", "SecurityError");
        };
      });
      await dp5.goto(base + "/index.html");
      await dp5.keyboard.type(testPass);
      assert.equal(await dp5.locator("#locked").count(), 0);
      assert.equal(await dp5.locator("#content").isVisible(), true);

      // AltGr (Ctrl+Alt) and macOS Option non-ASCII characters work even while unfocused.
      const altPass = "p@£s";
      const altHash = crypto.createHash("sha256").update(altPass, "utf8").digest("hex");
      const altCtx = await browser.newContext({
        viewport: { width: 1024, height: 768 },
        serviceWorkers: "block",
      });
      try {
        await altCtx.route("**/assets/app.js", async (route) => {
          const response = await route.fetch();
          const body = await response.text();
          await route.fulfill({ response, body: body.replace(realHash, altHash) });
        });
        const ap = await altCtx.newPage();
        ap.on("pageerror", (e) => errors.push(e.message));
        await ap.goto(base + "/index.html");
        await ap.evaluate(() => {
          const fire = (key, mods = {}) => {
            document.activeElement?.blur();
            document.body.dispatchEvent(
              new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...mods }),
            );
          };
          fire("p");
          fire("@", { ctrlKey: true, altKey: true });
          fire("£", { altKey: true });
          fire("s");
        });
        assert.equal(await ap.locator("#locked").count(), 0);
        assert.equal(await ap.locator("#content").isVisible(), true);
      } finally {
        await altCtx.close();
      }
    } finally {
      await deskCtx.close();
    }

    // 1b. Mobile (touchscreen, 390x844) + insecure context (crypto.subtle === undefined,
    //     e.g. HTTP over LAN IP or file://) + dark theme contrast check.
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      serviceWorkers: "block",
    });
    try {
      await mobileCtx.addInitScript(() => {
        Object.defineProperty(window.crypto, "subtle", {
          value: undefined,
          configurable: true,
        });
      });
      await mobileCtx.route("**/assets/app.js", stubAppHash);
      const mp = await mobileCtx.newPage();
      mp.on("pageerror", (e) => errors.push(e.message));
      await mp.goto(base + "/index.html");
      await mp.evaluate(() => {
        localStorage.setItem("babyApps_theme", JSON.stringify("dark"));
      });
      await mp.reload();
      assert.equal(await mp.evaluate(() => window.crypto.subtle), undefined);
      assert.equal(
        await mp.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
        "mobile blank unlock has no horizontal overflow",
      );
      const darkLockColors = await mp.evaluate(() => {
        const cs = getComputedStyle(document.getElementById("locked"));
        return {
          bg: cs.backgroundColor,
          color: cs.color,
          bodyBg: getComputedStyle(document.body).backgroundColor,
        };
      });
      assert.equal(darkLockColors.bg, "rgb(255, 255, 255)");
      assert.equal(darkLockColors.color, "rgb(15, 23, 42)");
      assert.equal(darkLockColors.bodyBg, "rgb(255, 255, 255)");

      // Simulate mobile browser ignoring autofocus; tapping anywhere on blank screen focuses input.
      await mp.evaluate(() => document.activeElement?.blur());
      await mp.touchscreen.tap(320, 720);
      assert.equal(await mp.evaluate(() => document.activeElement?.id), "unlockInput");

      // Wrong password stays locked and shows no HTTPS error even without crypto.subtle.
      await mp.keyboard.type("wrong-mobile");
      assert.equal(await mp.locator("#content").isVisible(), false);
      assert.equal(await mp.locator("#status").textContent(), "");
      // Mobile soft-keyboard Go/Return via beforeinput insertLineBreak clears wrong attempt.
      await mp.evaluate(() => {
        document.getElementById("unlockInput").dispatchEvent(
          new InputEvent("beforeinput", {
            inputType: "insertLineBreak",
            bubbles: true,
            cancelable: true,
          }),
        );
      });
      assert.equal(await mp.locator("#unlockInput").inputValue(), "");

      // Mistyped text followed by tapping left edge of blank screen pins caret to end and unlocks!
      await mp.keyboard.type("typo-mobile");
      await mp.touchscreen.tap(2, 400);
      assert.equal(
        await mp.evaluate(() => document.getElementById("unlockInput").selectionStart),
        "typo-mobile".length,
      );
      await mp.keyboard.type(testPass);
      assert.equal(await mp.locator("#locked").count(), 0);
      assert.equal(await mp.locator("#content").isVisible(), true);
      assert.equal(
        await mp.evaluate(() => getComputedStyle(document.body).backgroundColor),
        "rgb(11, 19, 25)",
      );
      assert.ok((await mp.locator(".app-card:visible").count()) >= 30);
    } finally {
      await mobileCtx.close();
    }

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
