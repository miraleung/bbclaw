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
      window.spokenPitches = [];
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
          speak(u) {
            window.spoken.push({
              text: u.text,
              lang: u.lang,
              voice: u.voice?.voiceURI,
            });
            window.spokenPitches.push({
              text: u.text,
              lang: u.lang,
              pitch: u.pitch,
              rate: u.rate,
            });
            u.onstart?.();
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
        "rgb(14, 20, 27)",
      );
      assert.ok((await mp.locator(".app-card:visible").count()) >= 30);
    } finally {
      await mobileCtx.close();
    }

    // 2. Emoji Safari defaults to ALL FOUR languages starting with selected language,
    //    always choosing natural voices (never Eddy/Albert/Flo/Grandma) and preferring
    //    bundled neural MP3s online for the 665-word Chinese vocabulary!
    await page.goto(base + "/baby_emoji/index.html");
    await page.waitForSelector(".picture-tile");
    await page.evaluate(() => {
      spoken.length = 0;
      activeSpeech.length = 0;
    });
    await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await page.waitForFunction(() => activeSpeech.length === 4, null, { timeout: 10000 });
    assert.deepEqual(
      await page.evaluate(() => activeSpeech.map((e) => [e.lang, e.source])),
      [
        ["en-CA", "synth"],
        ["fr-CA", "synth"],
        ["zh-CN", "audio"],
        ["zh-HK", "audio"],
      ],
    );
    assert.deepEqual(
      await page.evaluate(() => spoken.map((s) => [s.lang, s.voice])),
      [
        ["en-CA", "samantha"],
        ["fr-CA", "amelie"],
      ],
    );

    // Selected French rotates: fr -> zh (Mandarin) -> yue (Cantonese) -> en
    await page.locator("#displayLanguage").selectOption("fr");
    await page.evaluate(() => {
      spoken.length = 0;
      activeSpeech.length = 0;
    });
    await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await page.waitForFunction(() => activeSpeech.length === 4, null, { timeout: 10000 });
    assert.deepEqual(
      await page.evaluate(() => activeSpeech.map((e) => [e.lang, e.source])),
      [
        ["fr-CA", "synth"],
        ["zh-CN", "audio"],
        ["zh-HK", "audio"],
        ["en-CA", "synth"],
      ],
    );
    assert.deepEqual(
      await page.evaluate(() => spoken.map((s) => [s.lang, s.voice])),
      [
        ["fr-CA", "amelie"],
        ["en-CA", "samantha"],
      ],
    );

    // Picture Words also defaults to ALL FOUR languages!
    await page.goto(base + "/baby_pictogram/index.html");
    await page.waitForSelector(".picture-tile");
    await page.locator("#displayLanguage").selectOption("en");
    await page.evaluate(() => {
      spoken.length = 0;
      activeSpeech.length = 0;
    });
    await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await page.waitForFunction(() => activeSpeech.length === 4, null, { timeout: 10000 });
    assert.deepEqual(
      await page.evaluate(() => activeSpeech.map((s) => s.lang)),
      ["en-CA", "fr-CA", "zh-CN", "zh-HK"],
    );

    // 3. Single-language setting ("Spoken voices") persists and speaks only that language.
    await page.getByRole("button", { name: "Settings and help" }).click();
    await page.getByLabel("Spoken voices").selectOption("zh");
    await page.getByRole("button", { name: "Close settings" }).click();
    await page.evaluate(() => {
      spoken.length = 0;
      activeSpeech.length = 0;
    });
    await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await page.waitForFunction(() => activeSpeech.length === 1, null, { timeout: 10000 });
    assert.deepEqual(
      await page.evaluate(() => activeSpeech.map((s) => [s.lang, s.source, s.text])),
      [["zh-CN", "audio", "狮子"]],
    );

    await page.getByRole("button", { name: "Settings and help" }).click();
    await page.getByLabel("Spoken voices").selectOption("yue");
    await page.getByRole("button", { name: "Close settings" }).click();
    await page.evaluate(() => {
      spoken.length = 0;
      activeSpeech.length = 0;
    });
    await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
    await page.waitForFunction(() => activeSpeech.length === 1, null, { timeout: 10000 });
    assert.deepEqual(
      await page.evaluate(() => activeSpeech.map((s) => [s.lang, s.source, s.text])),
      [["zh-HK", "audio", "狮子"]],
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
    //    AND utterance.lang matches chosen.lang for Mandarin (zh-TW / cmn-Hans-CN),
    //    while bundled words still prefer bundled neural MP3s online in Auto mode.
    const twChoice = await page.evaluate(async () => {
      window.testVoices = [
        { lang: "en-US", name: "Samantha", voiceURI: "samantha", localService: true },
        { lang: "zh-TW", name: "Meijia", voiceURI: "meijia", localService: true },
        { lang: "zh-HK", name: "Sinji", voiceURI: "sinji", localService: true },
      ];
      window.spoken.length = 0;
      window.activeSpeech.length = 0;
      await BabyApps.speak("你好", "zh-CN");
      const bundledActive = window.activeSpeech.slice();
      window.spoken.length = 0;
      await BabyApps.speak("今天天气好", "zh-CN");
      return {
        chosen: BabyApps.chooseVoice("zh-CN")?.voiceURI,
        bundledActive,
        utterance: window.spoken[0],
      };
    });
    assert.equal(twChoice.chosen, "meijia");
    assert.equal(twChoice.bundledActive[0]?.source, "audio");
    assert.deepEqual(twChoice.utterance, { text: "今天天气好", lang: "zh-TW", voice: "meijia" });

    // 5b. Anti-eSpeak-NG regression: Linux eSpeak, cmn-Latn-pinyin exclusion, ChromeOS offline,
    //     Piper/Android, Cantonese Tracy vs eSpeak, chosen === null skip, delayed Google voice,
    //     and Word Emoji bundled native audio + unified Settings dialog (no dead #chineseVoice).
    await page.goto(base + "/baby_emoji/index.html");
    await page.waitForSelector(".picture-tile");
    await page.getByRole("button", { name: "Settings and help" }).click();
    assert.equal(
      await page.locator("#chineseVoice").count(),
      0,
      "Word Emoji Settings removes conflicting dead #chineseVoice dropdown",
    );
    const settingsReadout = await page.locator("#speechMode + p").textContent();
    assert.match(settingsReadout, /Tingting \(zh-CN, local\)/);
    await page.getByRole("button", { name: "Close settings" }).click();

    const mandarinGuard = await page.evaluate(async () => {
      const savedVoices = window.testVoices;
      const savedAdd = window.speechSynthesis.addEventListener;
      const savedRemove = window.speechSynthesis.removeEventListener;
      const onlineDesc = Object.getOwnPropertyDescriptor(Navigator.prototype, "onLine");
      const setOnline = (val) =>
        Object.defineProperty(navigator, "onLine", { configurable: true, get: () => val });

      // (a) cmn-Latn-pinyin & non-Mandarin Sinitic dialects excluded; eSpeak flagged low quality
      const espeakZh = { lang: "cmn", name: "Chinese (Mandarin)", voiceURI: "Chinese (Mandarin)", localService: true };
      const espeakPinyin = { lang: "cmn-Latn-pinyin", name: "Chinese (Mandarin, latin as Pinyin)", voiceURI: "espeak-pinyin", localService: true };
      const wuVoice = { lang: "zh-wuu", name: "Wu Chinese", voiceURI: "wu", localService: true };
      const piperZh = { lang: "zh-CN", name: "Piper zh_CN-huayan-medium", voiceURI: "piper-huayan", localService: true };
      const chromeOsZh = { lang: "zh-CN", name: "Chrome OS 中文（中国）", voiceURI: "chromeos-zh", localService: true };
      const androidZh = { lang: "cmn-Hans-CN", name: "Chinese China", voiceURI: "cmn-cn-x-ccc-local", localService: true };
      const espeakYue = { lang: "yue", name: "Chinese (Cantonese)", voiceURI: "Chinese (Cantonese)", localService: true };
      const tracyYue = { lang: "zh-HK", name: "Microsoft Tracy", voiceURI: "ms-tracy", localService: true };

      const pinyinMatch = BabyApps.voiceMatches(espeakPinyin, "zh-CN");
      const wuMatch = BabyApps.voiceMatches(wuVoice, "zh-CN");
      const espeakLow = BabyApps.isLowQualityVoice(espeakZh);
      const chromeOsLow = BabyApps.isLowQualityVoice(chromeOsZh);

      // (b) Piper beats eSpeak-NG
      window.testVoices = [espeakZh, espeakPinyin, piperZh];
      const piperPick = BabyApps.chooseVoice("zh-CN")?.voiceURI;

      // (c) Chrome OS local beats eSpeak-NG OFFLINE (while remote Google is filtered offline)
      setOnline(false);
      window.testVoices = [
        espeakZh,
        chromeOsZh,
        { lang: "zh-CN", name: "Google 普通话（中国大陆）", voiceURI: "google-zh", localService: false },
      ];
      const chromeOsOfflinePick = BabyApps.chooseVoice("zh-CN")?.voiceURI;

      // (d) Bundled neural MP3 plays for "你好" AND Android cmn-Hans-CN beats eSpeak-NG for non-bundled Mandarin sentence
      setOnline(true);
      window.testVoices = [espeakZh, androidZh];
      window.spoken.length = 0;
      const androidActive = [];
      const onAndroidAct = (e) => { if (e.detail) androidActive.push(e.detail); };
      document.addEventListener("babyspeechactive", onAndroidAct);
      await BabyApps.speak("你好", "zh-CN");
      const nihaoSynthCalls = window.spoken.length;
      window.spoken.length = 0;
      await BabyApps.speak("今天天气真好", "zh-CN");
      const androidUtterance = window.spoken[0];
      document.removeEventListener("babyspeechactive", onAndroidAct);

      // (e) Microsoft Tracy beats eSpeak-NG "Chinese (Cantonese)"
      window.testVoices = [espeakYue, tracyYue];
      const yuePick = BabyApps.chooseVoice("zh-HK")?.voiceURI;

      // (f) chosen === null for Mandarin sentence (not in word pack): NEVER calls synth.speak() with voice=undefined!
      window.testVoices = [{ lang: "en-US", name: "Samantha", voiceURI: "samantha", localService: true }];
      window.spoken.length = 0;
      const missingOk = await BabyApps.speak("这是一句很长的测试句子", "zh-CN");
      const missingSpokenCount = window.spoken.length;

      // (g) eSpeak-only warning appears in Settings readout
      window.testVoices = [espeakZh];
      document.dispatchEvent(new Event("babyvoiceschanged"));
      const espeakWarning = document.querySelector("#speechMode + p")?.textContent || "";

      // (h) Word Emoji word ("狮子") with ONLY eSpeak installed routes to bundled native audio (NOT eSpeak synth!)
      const activeSources = [];
      const onAct = (e) => { if (e.detail) activeSources.push(e.detail); };
      document.addEventListener("babyspeechactive", onAct);
      window.spoken.length = 0;
      // Ensure bundled manifest & MP3 exist and decode cleanly
      const manifestRes = await fetch("../assets/audio/zh-words.json");
      const manifest = await manifestRes.json();
      const mp3Res = await fetch("../assets/audio/zh-words.mp3");
      const mp3Len = (await mp3Res.arrayBuffer()).byteLength;
      // Trigger Word Emoji Mandarin pill on lion ("狮子") with only eSpeak installed (real click = user gesture)
      await BabyApps.speak("狮子", "zh-CN");
      const espeakSynthCalls = window.spoken.slice();
      document.removeEventListener("babyspeechactive", onAct);

      // Restore
      window.testVoices = savedVoices;
      window.speechSynthesis.addEventListener = savedAdd;
      window.speechSynthesis.removeEventListener = savedRemove;
      if (onlineDesc) Object.defineProperty(navigator, "onLine", onlineDesc);
      else delete navigator.onLine;
      document.dispatchEvent(new Event("babyvoiceschanged"));

      return {
        pinyinMatch,
        wuMatch,
        espeakLow,
        chromeOsLow,
        piperPick,
        chromeOsOfflinePick,
        nihaoSynthCalls,
        androidActive,
        androidUtterance,
        yuePick,
        missingOk,
        missingSpokenCount,
        espeakWarning,
        manifestCount: Object.keys(manifest).length,
        hasLion: Array.isArray(manifest["狮子"]),
        mp3Len,
        activeSources,
        espeakSynthCalls,
      };
    });
    assert.equal(mandarinGuard.pinyinMatch, false, "cmn-Latn-pinyin excluded from Mandarin");
    assert.equal(mandarinGuard.wuMatch, false, "zh-wuu excluded from Mandarin");
    assert.equal(mandarinGuard.espeakLow, true, "eSpeak-NG Chinese (Mandarin) flagged low quality");
    assert.equal(mandarinGuard.chromeOsLow, false, "Chrome OS 中文（中国） is natural quality");
    assert.equal(mandarinGuard.piperPick, "piper-huayan", "Piper beats eSpeak-NG");
    assert.equal(mandarinGuard.chromeOsOfflinePick, "chromeos-zh", "Chrome OS offline beats eSpeak-NG");
    assert.equal(mandarinGuard.nihaoSynthCalls, 0, "bundled neural MP3 plays for 你好 without synth");
    assert.ok(
      mandarinGuard.androidActive.some((e) => e.source === "audio" && e.text === "你好" && e.lang === "zh-CN"),
      "babyspeechactive records bundled neural MP3 for 你好",
    );
    assert.deepEqual(mandarinGuard.androidUtterance, {
      text: "今天天气真好",
      lang: "cmn-Hans-CN",
      voice: "cmn-cn-x-ccc-local",
    });
    assert.equal(mandarinGuard.yuePick, "ms-tracy", "Microsoft Tracy beats eSpeak Cantonese");
    assert.equal(mandarinGuard.missingOk, false, "missing Mandarin voice returns false for unbundled sentence");
    assert.equal(mandarinGuard.missingSpokenCount, 0, "NEVER calls synth.speak with voice=undefined for Mandarin");
    assert.match(mandarinGuard.espeakWarning, /robotic/i, "Settings warns when only robotic eSpeak voice exists");
    assert.equal(mandarinGuard.manifestCount, 665, "all 665 Word Emoji Mandarin clips in manifest");
    assert.equal(mandarinGuard.hasLion, true, "lion clip present in manifest");
    assert.ok(mandarinGuard.mp3Len > 1_000_000, "bundled MP3 pack populated");
    assert.equal(mandarinGuard.espeakSynthCalls.length, 0, "eSpeak-NG NEVER called for bundled Word Emoji word");
    assert.ok(
      mandarinGuard.activeSources.some((s) => s.source === "audio" && s.text === "狮子"),
      "bundled native Mandarin audio played for 狮子 when only eSpeak installed",
    );

    // 5c. Delayed Chrome Google voice arrival AFTER local eSpeak populates first (fresh page session!)
    const delayedPage = await browser.newPage({ viewport: { width: 1024, height: 768 } });
    delayedPage.on("pageerror", (e) => errors.push(e.message));
    await delayedPage.addInitScript(() => {
      const listeners = new Set();
      window.delayedVoices = [
        { lang: "cmn", name: "Chinese (Mandarin)", voiceURI: "espeak-cmn", localService: true },
      ];
      window.delayedSpoken = [];
      window.SpeechSynthesisUtterance = class {
        constructor(text) { this.text = text; }
      };
      Object.defineProperty(window, "speechSynthesis", {
        value: {
          getVoices: () => window.delayedVoices,
          addEventListener(type, fn) { if (type === "voiceschanged") listeners.add(fn); },
          removeEventListener(type, fn) { if (type === "voiceschanged") listeners.delete(fn); },
          cancel() {},
          speak(u) {
            window.delayedSpoken.push({ text: u.text, lang: u.lang, voice: u.voice?.voiceURI });
            queueMicrotask(() => u.onend?.());
          },
        },
      });
      window.fireGoogleVoices = () => {
        window.delayedVoices.push({
          lang: "zh-CN",
          name: "Google 普通话（中国大陆）",
          voiceURI: "google-zh",
          localService: false,
        });
        for (const fn of [...listeners]) fn();
      };
    });
    await delayedPage.goto(base + "/baby_emoji/index.html");
    const delayedResult = await delayedPage.evaluate(async () => {
      setTimeout(() => window.fireGoogleVoices(), 80);
      await BabyApps.speak("测试句子", "zh-CN");
      return window.delayedSpoken;
    });
    assert.deepEqual(delayedResult, [
      { text: "测试句子", lang: "zh-CN", voice: "google-zh" },
    ]);

    // 5d. Chromium stability guards: post-cancel yield (~50ms) and language-switch breath gap (~110ms)
    const timingResult = await delayedPage.evaluate(async () => {
      window.delayedVoices = [
        { lang: "en-CA", name: "Samantha", voiceURI: "samantha", localService: true },
        { lang: "zh-CN", name: "Tingting", voiceURI: "tingting", localService: true },
      ];
      const events = [];
      const synth = window.speechSynthesis;
      synth.speaking = false;
      synth.pending = false;
      synth.cancel = () => {
        events.push({ type: "cancel", t: performance.now() });
        synth.speaking = false;
      };
      synth.speak = (u) => {
        synth.speaking = true;
        events.push({ type: "speak", lang: u.lang, t: performance.now() });
        setTimeout(() => {
          synth.speaking = false;
          u.onend?.();
        }, 5);
      };
      // Trigger cancel while speaking, then speak two different languages
      synth.speaking = true;
      BabyApps.stop();
      await BabyApps.speakSequence([
        { text: "lion", lang: "en-CA" },
        { text: "测试", lang: "zh-CN" },
      ]);
      const cancelEvt = events.find((e) => e.type === "cancel");
      const speaks = events.filter((e) => e.type === "speak");
      return {
        postCancelMs: speaks[0].t - cancelEvt.t,
        langSwitchMs: speaks[1].t - speaks[0].t,
      };
    });
    assert.ok(timingResult.postCancelMs >= 40, `post-cancel yield >= 40ms (got ${timingResult.postCancelMs})`);
    assert.ok(timingResult.langSwitchMs >= 100, `language-switch breath gap >= 100ms (got ${timingResult.langSwitchMs})`);

    // 5e. Deep edge cases: offline bundled routing, undefined-localService robotic voice,
    //     synchronous cold-tap AudioContext unlock, Android Cantonese voice & yue-Hant-HK utterance.lang,
    //     hung cloud watchdog timeout recovery (no pump deadlock), tightened cleanChineseGloss,
    //     Story Shelf voicePref sync, and 390x844 mobile expanded voice picker layout.
    const edgePage = await browser.newPage({ viewport: { width: 390, height: 844 } });
    edgePage.on("pageerror", (e) => errors.push(e.message));
    await edgePage.addInitScript(() => {
      window.inGesture = false;
      window.acCreatedInGesture = null;
      const RealAC = window.AudioContext;
      window.AudioContext = class extends RealAC {
        constructor() {
          super();
          window.acCreatedInGesture = window.inGesture;
        }
      };
      window.testVoices = [
        { lang: "en-US", name: "Microsoft Aria Online (Natural) - English (United States)", voiceURI: "ms-aria", localService: false },
        { lang: "fr-CA", name: "Microsoft Sylvie Online (Natural) - French (Canada)", voiceURI: "ms-sylvie", localService: false },
        { lang: "zh-CN", name: "Microsoft Xiaoxiao Online (Natural) - Chinese (Mainland)", voiceURI: "ms-xiaoxiao", localService: false },
        { lang: "zh-HK", name: "Microsoft HiuMaan Online (Natural) - Chinese (Cantonese Traditional)", voiceURI: "ms-hiumaan", localService: false },
      ];
      window.spoken = [];
      window.cancelCalls = 0;
      window.hangFirstSpeak = false;
      window.SpeechSynthesisUtterance = class {
        constructor(text) { this.text = text; }
      };
      Object.defineProperty(window, "speechSynthesis", {
        value: {
          getVoices: () => window.testVoices,
          addEventListener() {},
          removeEventListener() {},
          cancel() { window.cancelCalls++; },
          speak(u) {
            window.spoken.push({ text: u.text, lang: u.lang, voice: u.voice?.voiceURI });
            if (window.hangFirstSpeak) {
              window.hangFirstSpeak = false;
              return; // Simulate stalled cloud TTS that never fires onstart/onend/onerror
            }
            queueMicrotask(() => u.onend?.());
          },
        },
      });
    });
    await edgePage.goto(base + "/baby_emoji/index.html");

    const edgeChecks = await edgePage.evaluate(async () => {
      const onlineDesc = Object.getOwnPropertyDescriptor(Navigator.prototype, "onLine");
      const setOnline = (val) =>
        Object.defineProperty(navigator, "onLine", { configurable: true, get: () => val });
      const activeSources = [];
      const onAct = (e) => { if (e.detail) activeSources.push(e.detail); };
      document.addEventListener("babyspeechactive", onAct);

      // (1) Synchronous cold-tap AudioContext unlock + robotic voice with localService === undefined
      window.testVoices = [{ lang: "cmn", name: "Chinese (Mandarin)", voiceURI: "espeak-nolocal" }];
      window.spoken.length = 0;
      window.inGesture = true;
      const p1 = BabyApps.speak("狮子", "zh-CN");
      window.inGesture = false;
      const noLocalOk = await p1;
      const noLocalSynthCount = window.spoken.length;

      // (2) Offline Auto mode plays bundled native Mandarin & Cantonese clips for Word Emoji words,
      //     and falls back cleanly to local voice for unbundled sentences.
      setOnline(false);
      window.testVoices = [
        { lang: "zh-CN", name: "Microsoft Huihui", voiceURI: "ms-huihui", localService: true },
        { lang: "zh-HK", name: "Microsoft Tracy", voiceURI: "ms-tracy", localService: true },
      ];
      window.spoken.length = 0;
      activeSources.length = 0;
      const offZhOk = await BabyApps.speak("狮子", "zh-CN");
      const offYueOk = await BabyApps.speak("狮子", "zh-HK");
      const offWordSynthCount = window.spoken.length;
      const offWordSources = activeSources.map((s) => `${s.lang}:${s.source}`);
      const offSentenceOk = await BabyApps.speak("今天天气非常好", "zh-CN");
      const offSentenceVoice = window.spoken[0]?.voice;
      setOnline(true);

      // (3) Android Cantonese voice not falsely flagged low-quality; Cantonese utterance.lang matches voice.lang
      const androidYue = { lang: "yue", name: "Cantonese (Hong Kong)", voiceURI: "yue-hk-x-yud-local", localService: true };
      const androidYueLow = BabyApps.isLowQualityVoice(androidYue);
      window.testVoices = [
        { lang: "yue-Hant-HK", name: "Google 粵語（香港）", voiceURI: "google-yue", localService: false },
      ];
      window.spoken.length = 0;
      await BabyApps.speak("今日天氣好好", "zh-HK");
      const yueUtteranceLang = window.spoken[0]?.lang;

      // (4) Hung cloud voice triggers startup watchdog (~4.5s), cancels, falls back to bundled audio, and never deadlocks pump()
      window.testVoices = [
        { lang: "zh-CN", name: "Google 普通话（中国大陆）", voiceURI: "google-zh", localService: false },
      ];
      window.spoken.length = 0;
      window.cancelCalls = 0;
      activeSources.length = 0;
      window.hangFirstSpeak = true;
      const watchdogOk = await BabyApps.speak("狮子", "zh-CN", "google-zh");
      const watchdogFallbackSources = activeSources.map((s) => s.source);
      const watchdogCancels = window.cancelCalls;
      // Next queued utterance runs cleanly (no deadlock)
      window.spoken.length = 0;
      const afterWatchdogOk = await BabyApps.speak("测试恢复", "zh-CN");

      // (5) Tightened cleanChineseGloss strips unclosed Cyrillic/Hokkien gloss & inline tone-marked pinyin
      const gloss1 = BabyApps.cleanChineseGloss("果子kóe-chí или ké-chí)");
      const gloss2 = BabyApps.cleanChineseGloss("复线铁路 tiě lù 複綫鐵路 鉄路");

      document.removeEventListener("babyspeechactive", onAct);
      if (onlineDesc) Object.defineProperty(navigator, "onLine", onlineDesc);
      else delete navigator.onLine;
      return {
        acCreatedInGesture: window.acCreatedInGesture,
        noLocalOk,
        noLocalSynthCount,
        offZhOk,
        offYueOk,
        offWordSynthCount,
        offWordSources,
        offSentenceOk,
        offSentenceVoice,
        androidYueLow,
        yueUtteranceLang,
        watchdogOk,
        watchdogFallbackSources,
        watchdogCancels,
        afterWatchdogOk,
        gloss1,
        gloss2,
      };
    });
    assert.equal(edgeChecks.acCreatedInGesture, true, "AudioContext created synchronously inside user gesture");
    assert.equal(edgeChecks.noLocalOk, true, "robotic voice with localService=undefined routes to bundled audio");
    assert.equal(edgeChecks.noLocalSynthCount, 0, "eSpeak with undefined localService NEVER called for bundled word");
    assert.equal(edgeChecks.offZhOk, true, "offline Mandarin Word Emoji word plays bundled audio");
    assert.equal(edgeChecks.offYueOk, true, "offline Cantonese Word Emoji word plays bundled audio");
    assert.equal(edgeChecks.offWordSynthCount, 0, "offline Auto mode prefers bundled audio over generic local voice for 665 words");
    assert.deepEqual(edgeChecks.offWordSources, ["zh-CN:audio", "zh-HK:audio"]);
    assert.equal(edgeChecks.offSentenceOk, true, "offline unbundled sentence falls back cleanly to local voice");
    assert.equal(edgeChecks.offSentenceVoice, "ms-huihui");
    assert.equal(edgeChecks.androidYueLow, false, "Android Google Cantonese voice not falsely flagged low quality");
    assert.equal(edgeChecks.yueUtteranceLang, "yue-Hant-HK", "Cantonese utterance.lang matches chosen voice.lang");
    assert.equal(edgeChecks.watchdogOk, true, "hung cloud voice recovers via watchdog + bundled audio fallback");
    assert.ok(edgeChecks.watchdogCancels >= 1, "watchdog cancels stalled cloud synth");
    assert.ok(edgeChecks.watchdogFallbackSources.includes("audio"), "watchdog falls back to bundled audio");
    assert.equal(edgeChecks.afterWatchdogOk, true, "pump() not deadlocked after watchdog recovery");
    assert.equal(edgeChecks.gloss1, "果子", "unclosed Cyrillic/Hokkien gloss stripped");
    assert.equal(edgeChecks.gloss2, "复线铁路 複綫鐵路 鉄路", "inline tone-marked pinyin stripped");

    await edgePage.getByRole("button", { name: "Settings and help" }).click();
    await edgePage.locator(".voice-picker-box summary").click();
    const mobilePickerFit = await edgePage.evaluate(() => {
      const dlg = document.querySelector(".settings-dialog");
      const btn = document.querySelector("#voicePref_yue").nextElementSibling;
      return {
        scrollW: dlg.scrollWidth,
        clientW: dlg.clientWidth,
        btnRight: btn.getBoundingClientRect().right,
        dlgRight: dlg.getBoundingClientRect().right,
      };
    });
    assert.ok(
      mobilePickerFit.scrollW <= mobilePickerFit.clientW + 2 &&
        mobilePickerFit.btnRight <= mobilePickerFit.dlgRight + 2,
      `Mobile 390px expanded voice picker fits without overflow: ${JSON.stringify(mobilePickerFit)}`,
    );
    await edgePage.getByRole("button", { name: "Close settings" }).click();

    // (6) Story Shelf syncs voiceWarn on babyvoiceprefchanged and refuses robotic downgrade when natural voice exists
    await edgePage.goto(base + "/baby_reader/index.html");
    const readerPrefSync = await edgePage.evaluate(() => {
      window.testVoices = [
        { lang: "zh-CN", name: "Tingting", voiceURI: "tingting", localService: true },
        { lang: "cmn", name: "Chinese (Mandarin)", voiceURI: "espeak-cmn", localService: true },
      ];
      document.dispatchEvent(new Event("babyvoiceschanged"));
      document.getElementById("displayLanguage").value = "zh";
      document.getElementById("displayLanguage").dispatchEvent(new Event("change"));
      const before = document.querySelector("#readerVoice + p")?.textContent || "";
      BabyApps.setVoicePreference("zh-CN", "espeak-cmn");
      const withNaturalAfter = document.querySelector("#readerVoice + p")?.textContent || "";
      const chosenWithNatural = BabyApps.chooseVoice("zh-CN")?.voiceURI;
      window.testVoices = [
        { lang: "cmn", name: "Chinese (Mandarin)", voiceURI: "espeak-cmn", localService: true },
      ];
      BabyApps.setVoicePreference("zh-CN", "");
      const after = document.querySelector("#readerVoice + p")?.textContent || "";
      return { before, withNaturalAfter, chosenWithNatural, after };
    });
    assert.equal(readerPrefSync.before, "", "no warning with natural Tingting");
    assert.equal(readerPrefSync.withNaturalAfter, "", "refuses robotic voicePref downgrade when natural voice exists");
    assert.equal(readerPrefSync.chosenWithNatural, "tingting");
    assert.match(readerPrefSync.after, /robotic/i, "Story Shelf updates narrator warning on babyvoiceprefchanged");

    await edgePage.close();
    await delayedPage.close();

    // 5f. Milestone 5 Forensic Mandarin & Cantonese Speech Remediation Regressions:
    //     (1) Chinese-locale Apple Eloquence vs natural ranking (Simplified & Traditional)
    //     (2) "__bundled__" & Auto sentence non-fallthrough to eSpeak + actionable status
    //     (3) naturalChineseEngine word boundaries + mbrola/ekho/pico + Android cmn-cn-x-/zh-cn-x- + eSpeak variants
    //     (4) zh-Hans-HK / zh-Hans-MO / zhy Cantonese classification (never Mandarin)
    //     (5) Story Shelf activeNarratorURI() robotic-only guard
    //     (6) utterance.pitch === 1 AND AudioBufferSourceNode / HTMLAudioElement playbackRate === 1.0
    //     (7) normalizeChineseTechSpeech() (π -> 派, θ -> 西塔, ln( -> 自然对数 / 自然對數)
    //     (8) babyspeechactive telemetry payload, Settings Test sentence vs __bundled__, waitForVoices remote-only wait, sw.js audio pack #1
    await page.goto(base + "/baby_emoji/index.html");
    await page.waitForSelector(".picture-tile");

    const m5Core = await page.evaluate(async () => {
      const savedVoices = window.testVoices;
      const savedSpeak = window.speechSynthesis.speak;

      // (1) Chinese-locale Apple Eloquence vs natural ranking (Simplified & Traditional)
      const simpEloquence = [
        "埃迪 (中文（中国大陆）)",
        "弗洛 (中文（中国大陆）)",
        "奶奶 (中文（中国大陆）)",
        "爷爷 (中文（中国大陆）)",
        "里德 (中文（中国大陆）)",
        "洛克 (中文（中国大陆）)",
        "桑迪 (中文（中国大陆）)",
        "雪莱 (中文（中国大陆）)",
      ].map((name) => ({ lang: "zh-CN", name, voiceURI: name, localService: true }));
      const tingtingLoc = { lang: "zh-CN", name: "婷婷", voiceURI: "婷婷", localService: true };
      const meijiaLoc = { lang: "zh-TW", name: "美佳", voiceURI: "美佳", localService: true };
      const tradEloquence = [
        "艾迪 (中文（香港）)",
        "芙蘿 (中文（香港）)",
        "祖母 (中文（香港）)",
        "祖父 (中文（香港）)",
        "洛可 (中文（香港）)",
        "珊蒂 (中文（香港）)",
        "雪莉 (中文（香港）)",
      ].map((name) => ({ lang: "zh-HK", name, voiceURI: name, localService: true }));
      const sinyiLoc = { lang: "zh-HK", name: "善怡", voiceURI: "善怡", localService: true };

      window.testVoices = [...simpEloquence, tingtingLoc];
      const simpRank = BabyApps.rankVoices("zh-CN").map((v) => v.voiceURI);
      const simpPick = BabyApps.chooseVoice("zh-CN")?.voiceURI;
      const simpEloquenceFlags = simpEloquence.map((v) => BabyApps.isLowQualityVoice(v));

      window.testVoices = [...tradEloquence, sinyiLoc];
      const tradYuePick = BabyApps.chooseVoice("zh-HK")?.voiceURI;
      const tradEloquenceFlags = tradEloquence.map((v) => BabyApps.isLowQualityVoice(v));

      window.testVoices = [
        { lang: "zh-TW", name: "艾迪 (中文（台灣）)", voiceURI: "艾迪-tw", localService: true },
        meijiaLoc,
      ];
      const tradZhPick = BabyApps.chooseVoice("zh-CN")?.voiceURI;
      const locNaturalFlags = [tingtingLoc, meijiaLoc, sinyiLoc].map((v) => BabyApps.isLowQualityVoice(v));

      // (2) "__bundled__" & Auto sentence non-fallthrough to eSpeak + actionable status
      const espeakZh = { lang: "cmn", name: "Chinese (Mandarin)", voiceURI: "espeak-cmn", localService: true };
      const espeakYue = { lang: "yue", name: "Chinese (Cantonese)", voiceURI: "espeak-yue", localService: true };
      window.testVoices = [espeakZh, espeakYue];
      window.spoken.length = 0;

      // Auto mode non-bundled sentence
      const autoZhOk = await BabyApps.speak("今天天气非常晴朗", "zh-CN");
      const autoZhStatus = document.getElementById("status")?.textContent || "";

      // Explicit "__bundled__" preference non-bundled sentences
      BabyApps.setVoicePreference("zh-CN", "__bundled__");
      BabyApps.setVoicePreference("zh-HK", "__bundled__");
      const bundledZhSentOk = await BabyApps.speak("今天天气非常晴朗", "zh-CN");
      const bundledZhSentStatus = document.getElementById("status")?.textContent || "";
      const bundledYueSentOk = await BabyApps.speak("今日天氣非常晴朗", "zh-HK");
      const bundledYueSentStatus = document.getElementById("status")?.textContent || "";
      // Bundled word under "__bundled__" still succeeds via neural MP3
      const bundledWordOk = await BabyApps.speak("你好", "zh-CN");
      const espeakSentenceSynthCount = window.spoken.length;
      BabyApps.setVoicePreference("zh-CN", "");
      BabyApps.setVoicePreference("zh-HK", "");

      // (3) naturalChineseEngine word boundaries + mbrola/ekho/pico + Android URIs + eSpeak variants
      const boundaryFlags = {
        synthTesting: BabyApps.isLowQualityVoice({ lang: "zh-HK", name: "Synthetic testing voice", voiceURI: "synth-testing", localService: true }),
        singleChromeExt: BabyApps.isLowQualityVoice({ lang: "zh-CN", name: "Single synth", voiceURI: "chrome-extension://abc/tts", localService: true }),
        mbrola: BabyApps.isLowQualityVoice({ lang: "zh-CN", name: "MBROLA cn1", voiceURI: "mbrola-cn1", localService: true }),
        ekho: BabyApps.isLowQualityVoice({ lang: "zh-HK", name: "Ekho Cantonese", voiceURI: "ekho-yue", localService: true }),
        pico: BabyApps.isLowQualityVoice({ lang: "zh-CN", name: "Pico TTS zh", voiceURI: "pico-zh", localService: true }),
        androidCmn: BabyApps.isLowQualityVoice({ lang: "zh-CN", name: "Chinese China", voiceURI: "cmn-cn-x-ccd-local", localService: true }),
        androidZh: BabyApps.isLowQualityVoice({ lang: "zh-CN", name: "Chinese (China)", voiceURI: "zh-cn-x-adh-local", localService: true }),
        espeakAndrea: BabyApps.isLowQualityVoice({ lang: "zh-CN", name: "Chinese (Mandarin)+Andrea", voiceURI: "Chinese (Mandarin)+Andrea", localService: true }),
        espeakZhM1: BabyApps.isLowQualityVoice({ lang: "zh", name: "zh+m1", voiceURI: "zh+m1", localService: true }),
      };

      // (4) zh-Hans-HK, zh-Hans-MO & zhy classified as Cantonese (never Mandarin)
      const cantoneseTagChecks = [
        { lang: "zh-Hans-HK", name: "HK Simplified", voiceURI: "hk-hans", localService: true },
        { lang: "zh-Hans-MO", name: "MO Simplified", voiceURI: "mo-hans", localService: true },
        { lang: "zhy", name: "Legacy Yue", voiceURI: "legacy-zhy", localService: true },
      ].map((v) => ({
        lang: v.lang,
        matchYue: BabyApps.voiceMatches(v, "zh-HK"),
        matchZh: BabyApps.voiceMatches(v, "zh-CN"),
      }));

      // (6a) utterance.pitch === 1 across all 4 languages even when rate is changed (0.65)
      BabyApps.save("rate", 0.65);
      window.testVoices = [
        { lang: "en-CA", name: "Samantha", voiceURI: "samantha", localService: true },
        { lang: "fr-CA", name: "Amélie", voiceURI: "amelie", localService: true },
        { lang: "zh-CN", name: "Tingting", voiceURI: "tingting", localService: true },
        { lang: "zh-HK", name: "Sinji", voiceURI: "sinji", localService: true },
      ];
      window.spokenPitches.length = 0;
      await BabyApps.speakSequence([
        { text: "Look at the stars", lang: "en-CA" },
        { text: "Regarde les étoiles", lang: "fr-CA" },
        { text: "今天天气非常晴朗", lang: "zh-CN" },
        { text: "今日天氣非常晴朗", lang: "zh-HK" },
      ]);
      const allPitches = window.spokenPitches.map((p) => p.pitch);

      // (6b) AudioBufferSourceNode.playbackRate.value === 1.0 even with rate = 0.65
      const bufferRates = [];
      const origCreateBufferSource = AudioContext.prototype.createBufferSource;
      AudioContext.prototype.createBufferSource = function () {
        const src = origCreateBufferSource.apply(this, arguments);
        const origStart = src.start.bind(src);
        src.start = function () {
          bufferRates.push(src.playbackRate.value);
          return origStart.apply(this, arguments);
        };
        return src;
      };
      window.activeSpeech.length = 0;
      await BabyApps.speak("狮子", "zh-CN");
      const audioTelemetry = window.activeSpeech.slice();
      AudioContext.prototype.createBufferSource = origCreateBufferSource;

      // (8a) babyspeechactive telemetry payload for synth
      window.activeSpeech.length = 0;
      await BabyApps.speak("今天天气真好", "zh-CN");
      const synthTelemetry = window.activeSpeech.slice();

      // (8b) Settings Test button uses sentence for system voice vs "你好" for "__bundled__"
      document.querySelector(".icon-button").click();
      document.dispatchEvent(new Event("babyvoiceschanged"));
      const zhSel = document.querySelector("#voicePref_zh");
      zhSel.value = "tingting";
      zhSel.onchange();
      window.spoken.length = 0;
      document.querySelector('[aria-label="Test Mandarin 普通话 voice"]').click();
      await new Promise((r) => setTimeout(r, 40));
      const testSysText = window.spoken[0]?.text || "";
      zhSel.value = "__bundled__";
      zhSel.onchange();
      window.spoken.length = 0;
      window.activeSpeech.length = 0;
      document.querySelector('[aria-label="Test Mandarin 普通话 voice"]').click();
      await new Promise((r) => setTimeout(r, 1200));
      const testBundledActive = window.activeSpeech.slice();
      const testBundledSynthCalls = window.spoken.length;
      zhSel.value = "";
      zhSel.onchange();
      document.querySelector("dialog")?.close();

      BabyApps.save("rate", 0.85);
      window.testVoices = savedVoices;
      window.speechSynthesis.speak = savedSpeak;
      document.dispatchEvent(new Event("babyvoiceschanged"));

      return {
        simpRank,
        simpPick,
        simpEloquenceFlags,
        tradYuePick,
        tradEloquenceFlags,
        tradZhPick,
        locNaturalFlags,
        autoZhOk,
        autoZhStatus,
        bundledZhSentOk,
        bundledZhSentStatus,
        bundledYueSentOk,
        bundledYueSentStatus,
        bundledWordOk,
        espeakSentenceSynthCount,
        boundaryFlags,
        cantoneseTagChecks,
        allPitches,
        bufferRates,
        audioTelemetry,
        synthTelemetry,
        testSysText,
        testBundledActive,
        testBundledSynthCalls,
      };
    });

    assert.equal(m5Core.simpPick, "婷婷", "Chinese-locale Simplified picks natural 婷婷 over Eloquence 埃迪");
    assert.equal(m5Core.simpRank[0], "婷婷");
    assert.ok(m5Core.simpEloquenceFlags.every(Boolean), "All Simplified Chinese-locale Eloquence voices flagged low quality");
    assert.equal(m5Core.tradYuePick, "善怡", "Chinese-locale Traditional HK picks natural 善怡 over Eloquence 艾迪/芙蘿");
    assert.equal(m5Core.tradZhPick, "美佳", "Chinese-locale Traditional TW picks natural 美佳 over Eloquence 艾迪");
    assert.ok(m5Core.tradEloquenceFlags.every(Boolean), "All Traditional Chinese-locale Eloquence voices flagged low quality");
    assert.ok(m5Core.locNaturalFlags.every((f) => !f), "婷婷/美佳/善怡 are NOT flagged low quality");

    assert.equal(m5Core.autoZhOk, false, "Auto mode skips eSpeak on non-bundled Mandarin sentence");
    assert.match(m5Core.autoZhStatus, /Skipped robotic Mandarin voice \(Chinese \(Mandarin\)\)/);
    assert.equal(m5Core.bundledZhSentOk, false, '"__bundled__" skips eSpeak on non-bundled Mandarin sentence');
    assert.match(m5Core.bundledZhSentStatus, /Skipped robotic Mandarin voice \(Chinese \(Mandarin\)\)/);
    assert.equal(m5Core.bundledYueSentOk, false, '"__bundled__" skips eSpeak on non-bundled Cantonese sentence');
    assert.match(m5Core.bundledYueSentStatus, /Skipped robotic Cantonese voice \(Chinese \(Cantonese\)\)/);
    assert.equal(m5Core.bundledWordOk, true, '"__bundled__" plays bundled word audio cleanly');
    assert.equal(m5Core.espeakSentenceSynthCount, 0, "eSpeak NEVER called on sentences in Auto or __bundled__ modes");

    assert.deepEqual(m5Core.boundaryFlags, {
      synthTesting: true,
      singleChromeExt: true,
      mbrola: true,
      ekho: true,
      pico: true,
      androidCmn: false,
      androidZh: false,
      espeakAndrea: true,
      espeakZhM1: true,
    });
    assert.deepEqual(m5Core.cantoneseTagChecks, [
      { lang: "zh-Hans-HK", matchYue: true, matchZh: false },
      { lang: "zh-Hans-MO", matchYue: true, matchZh: false },
      { lang: "zhy", matchYue: true, matchZh: false },
    ]);
    assert.deepEqual(m5Core.allPitches, [1, 1, 1, 1], "utterance.pitch strictly === 1 across all 4 languages");
    assert.deepEqual(m5Core.bufferRates, [1], "AudioBufferSourceNode.playbackRate.value strictly === 1.0 even when rate=0.65");
    assert.deepEqual(
      m5Core.audioTelemetry.find((e) => e.source === "audio"),
      {
        lang: "zh-CN",
        text: "狮子",
        source: "audio",
        voiceName: "Built-in warm voice",
        voiceURI: "__bundled__",
        localService: true,
        lowQuality: false,
      },
      "babyspeechactive emits full telemetry for bundled neural audio",
    );
    assert.deepEqual(
      m5Core.synthTelemetry[0],
      {
        lang: "zh-CN",
        text: "今天天气真好",
        source: "synth",
        voiceName: "Tingting",
        voiceURI: "tingting",
        localService: true,
        lowQuality: false,
      },
      "babyspeechactive emits full telemetry for synth",
    );
    assert.ok(m5Core.testSysText.length > 4 && m5Core.testSysText !== "你好", "Settings Test uses sentence for system voice");
    assert.equal(m5Core.testBundledSynthCalls, 0, "Settings Test for __bundled__ never hits synth");
    assert.ok(
      m5Core.testBundledActive.some((e) => e.source === "audio" && e.text === "你好"),
      "Settings Test for __bundled__ plays bundled 你好",
    );

    // (6c) HTMLAudioElement fallback playbackRate === 1.0 when AudioContext is unavailable
    const htmlAudioPage = await browser.newPage({ viewport: { width: 1024, height: 768 } });
    htmlAudioPage.on("pageerror", (e) => errors.push(e.message));
    await htmlAudioPage.addInitScript(() => {
      Object.defineProperty(window, "AudioContext", { value: undefined, configurable: true });
      Object.defineProperty(window, "webkitAudioContext", { value: undefined, configurable: true });
      window.htmlAudioRates = [];
      const RealAudio = window.Audio;
      window.Audio = class extends RealAudio {
        play() {
          window.htmlAudioRates.push(this.playbackRate);
          queueMicrotask(() => this.onended?.());
          return Promise.resolve();
        }
      };
      Object.defineProperty(window, "speechSynthesis", {
        value: { getVoices: () => [], addEventListener() {}, cancel() {}, speak() {} },
      });
    });
    await htmlAudioPage.goto(base + "/baby_emoji/index.html");
    const htmlAudioCheck = await htmlAudioPage.evaluate(async () => {
      BabyApps.save("rate", 0.65);
      const ok = await BabyApps.speak("狮子", "zh-CN");
      BabyApps.save("rate", 0.85);
      return { ok, rates: window.htmlAudioRates };
    });
    assert.equal(htmlAudioCheck.ok, true);
    assert.deepEqual(htmlAudioCheck.rates, [1], "HTMLAudioElement fallback playbackRate === 1.0 even when rate=0.65");
    await htmlAudioPage.close();

    // (5) Story Shelf activeNarratorURI() robotic-only guard: stored eSpeak narrator ignored even with NO natural voice
    await page.goto(base + "/baby_reader/index.html");
    const readerRoboticOnly = await page.evaluate(async () => {
      const savedVoices = window.testVoices;
      window.testVoices = [
        { lang: "cmn", name: "Chinese (Mandarin)", voiceURI: "espeak-cmn", localService: true },
      ];
      BabyApps.save("readerVoice.zh", "espeak-cmn");
      document.querySelector("#displayLanguage").value = "zh";
      document.querySelector("#displayLanguage").dispatchEvent(new Event("change"));
      document.dispatchEvent(new Event("babyvoiceschanged"));
      const menuVal = document.querySelector("#readerVoice").value;
      const warnText = document.querySelector("#readerVoice + p")?.textContent || "";
      window.spoken.length = 0;
      document.querySelector(".book-cover").click();
      document.querySelector("button.primary").click();
      await new Promise((r) => setTimeout(r, 60));
      const spokenCount = window.spoken.length;
      BabyApps.stop();
      BabyApps.save("readerVoice.zh", "");
      window.testVoices = savedVoices;
      document.dispatchEvent(new Event("babyvoiceschanged"));
      return { menuVal, warnText, spokenCount };
    });
    assert.equal(readerRoboticOnly.menuVal, "", "Story Shelf activeNarratorURI() ignores stored eSpeak even when no natural voice exists");
    assert.match(readerRoboticOnly.warnText, /robotic/i);
    assert.equal(readerRoboticOnly.spokenCount, 0, "Story Shelf never forces explicitVoice=true for eSpeak narrator");

    // (7) normalizeChineseTechSpeech() normalizes π -> 派, θ -> 西塔, ln( -> 自然对数 / 自然對數
    await page.goto(base + "/baby_geometry/index.html");
    await page.waitForSelector(".stem-app");
    const techNorm = await page.evaluate(async () => {
      const box = document.createElement("div");
      document.body.append(box);
      const handle = StemStudio.mount(box, {
        id: "test-m5-norm",
        title: "Norm Test",
        chapters: [{
          id: "norm-ch",
          tier: "hs",
          title: "Norm",
          prompt: "Norm",
          speech: {
            en: "pi theta ln",
            zh: "圆周率π乘r，角θ与ln(x)",
            yue: "圓周率π乘r，角θ同ln(x)",
          },
          mount() {},
        }],
      });
      window.spoken.length = 0;
      box.querySelector('.stem-lang-pill[data-lang="zh-CN"]').click();
      await new Promise((r) => setTimeout(r, 30));
      const zhText = window.spoken[0]?.text || "";
      window.spoken.length = 0;
      box.querySelector('.stem-lang-pill[data-lang="zh-HK"]').click();
      await new Promise((r) => setTimeout(r, 30));
      const yueText = window.spoken[0]?.text || "";
      handle?.destroy?.();
      box.remove();
      return { zhText, yueText };
    });
    assert.ok(
      techNorm.zhText.includes("派") &&
        techNorm.zhText.includes("西塔") &&
        techNorm.zhText.includes("自然对数(") &&
        !/[πθ]|\bln\(/i.test(techNorm.zhText),
      `Mandarin tech speech normalized: ${techNorm.zhText}`,
    );
    assert.ok(
      techNorm.yueText.includes("派") &&
        techNorm.yueText.includes("西塔") &&
        techNorm.yueText.includes("自然對數(") &&
        !/[πθ]|\bln\(/i.test(techNorm.yueText),
      `Cantonese tech speech normalized: ${techNorm.yueText}`,
    );

    // (8c) waitForVoices() waits for remote Chinese voice even when only remote English voices loaded first
    const remoteWaitPage = await browser.newPage({ viewport: { width: 1024, height: 768 } });
    remoteWaitPage.on("pageerror", (e) => errors.push(e.message));
    await remoteWaitPage.addInitScript(() => {
      const listeners = new Set();
      window.delayedVoices = [
        { lang: "en-US", name: "Google US English", voiceURI: "google-en", localService: false },
      ];
      window.delayedSpoken = [];
      window.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
      Object.defineProperty(window, "speechSynthesis", {
        value: {
          getVoices: () => window.delayedVoices,
          addEventListener(type, fn) { if (type === "voiceschanged") listeners.add(fn); },
          removeEventListener(type, fn) { if (type === "voiceschanged") listeners.delete(fn); },
          cancel() {},
          speak(u) {
            window.delayedSpoken.push({ text: u.text, lang: u.lang, voice: u.voice?.voiceURI });
            queueMicrotask(() => u.onend?.());
          },
        },
      });
      window.fireLateZh = () => {
        window.delayedVoices.push({
          lang: "zh-CN",
          name: "Google 普通话（中国大陆）",
          voiceURI: "google-zh",
          localService: false,
        });
        for (const fn of [...listeners]) fn();
      };
    });
    await remoteWaitPage.goto(base + "/baby_emoji/index.html");
    const remoteWaitRes = await remoteWaitPage.evaluate(async () => {
      setTimeout(() => window.fireLateZh(), 80);
      await BabyApps.speak("今天天气真好", "zh-CN");
      return window.delayedSpoken;
    });
    assert.deepEqual(remoteWaitRes, [
      { text: "今天天气真好", lang: "zh-CN", voice: "google-zh" },
    ]);
    await remoteWaitPage.close();

    // (8d) sw.js getDataPacks() places { key: "audio", ... } 1st ahead of books/hanzi/font/mandarin
    const swSrc = await (await fetch(base + "/sw.js")).text();
    const packsMatch = swSrc.match(/async function getDataPacks\(\)\s*\{[\s\S]*?return\s*\[([\s\S]*?)\];/);
    assert.ok(packsMatch, "getDataPacks() found in sw.js");
    const packKeys = [...packsMatch[1].matchAll(/key:\s*"([^"]+)"/g)].map((m) => m[1]);
    assert.equal(packKeys[0], "audio", `sw.js audio pack must be 1st priority (got ${JSON.stringify(packKeys)})`);

    // 5g. Firefox (Ubuntu 18.04) Speech Forensic Fix regressions:
    //     (1) ID3v2.3 header prepended before raw 0xFF MPEG-2 slices in decodeAudioData & HTMLAudioElement Blob fallback
    //     (2) urn:moz-tts:speechd: eSpeak bypass closure (flags speechd variants, allows Piper & li-mu)
    //     (3) Bounded AudioContext.resume() timeout (< 1000ms) without wedging subsequent speak()
    //     (4) Bundled "狮子" plays cleanly (true, source: "audio") when window.speechSynthesis is undefined
    //     (5) Settings 🔊 Test in Auto mode with eSpeak-only tests bundled "你好" without synth & shows Built-in warm voice (665 words)
    //     (6) StemStudio & PictureApp sync: recognize zhy / zh-Hans-HK as Cantonese (zh-HK / yue)

    // (1) ID3v2.3 header prepending in decodeAudioData() and HTMLAudioElement Blob fallback
    const ffId3Page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
    ffId3Page.on("pageerror", (e) => errors.push(e.message));
    await ffId3Page.addInitScript(() => {
      window.__decodeCalls = [];
      window.__createdBlobs = [];
      window.__rejectDecode = false;
      const origDecode = AudioContext.prototype.decodeAudioData;
      AudioContext.prototype.decodeAudioData = function (buf) {
        const bytes = new Uint8Array(buf);
        window.__decodeCalls.push({
          byteLength: buf.byteLength,
          head: [...bytes.slice(0, 12)],
        });
        if (window.__rejectDecode) {
          return Promise.reject(new DOMException("Unable to decode audio data", "EncodingError"));
        }
        return origDecode.call(this, buf);
      };
      const origCreateObjectURL = URL.createObjectURL;
      URL.createObjectURL = function (obj) {
        if (obj instanceof Blob) window.__createdBlobs.push(obj);
        return origCreateObjectURL.call(URL, obj);
      };
      const RealAudio = window.Audio;
      window.Audio = class extends RealAudio {
        play() {
          queueMicrotask(() => this.onended?.());
          return Promise.resolve();
        }
      };
      Object.defineProperty(window, "speechSynthesis", {
        value: { getVoices: () => [], addEventListener() {}, removeEventListener() {}, cancel() {}, speak() {} },
      });
    });
    await ffId3Page.goto(base + "/baby_emoji/index.html");
    const id3Res = await ffId3Page.evaluate(async () => {
      const manifest = await (await fetch("../assets/audio/zh-words.json")).json();
      const lionOk = await BabyApps.speak("狮子", "zh-CN");
      const decodeCall = window.__decodeCalls[0] || null;

      window.__rejectDecode = true;
      window.__createdBlobs.length = 0;
      const nihaoOk = await BabyApps.speak("你好", "zh-CN");
      const blob = window.__createdBlobs[0] || null;
      const blobHead = blob ? [...new Uint8Array(await blob.slice(0, 12).arrayBuffer())] : [];
      return {
        lionOk,
        lionSpanLen: manifest["狮子"]?.[1],
        decodeCall,
        nihaoOk,
        nihaoSpanLen: manifest["你好"]?.[1],
        blobType: blob?.type,
        blobSize: blob?.size,
        blobHead,
      };
    });
    const expectedId3 = [0x49, 0x44, 0x33, 0x03, 0, 0, 0, 0, 0, 0];
    assert.equal(id3Res.lionOk, true, "bundled 狮子 plays via AudioContext after ID3v2.3 prepending");
    assert.ok(id3Res.decodeCall, "decodeAudioData called");
    assert.deepEqual(
      id3Res.decodeCall.head.slice(0, 11),
      [...expectedId3, 0xff],
      "decodeAudioData receives ID3v2.3 header prepended to raw 0xFF MPEG-2 slice",
    );
    assert.equal(
      id3Res.decodeCall.byteLength,
      id3Res.lionSpanLen + 10,
      "decodeAudioData slice length equals raw span + 10-byte ID3v2.3 header",
    );
    assert.equal(id3Res.nihaoOk, true, "HTMLAudioElement Blob fallback succeeds when decodeAudioData rejects");
    assert.equal(id3Res.blobType, "audio/mpeg");
    assert.deepEqual(
      id3Res.blobHead.slice(0, 11),
      [...expectedId3, 0xff],
      "HTMLAudioElement Blob fallback receives ID3v2.3 header prepended to raw 0xFF MPEG-2 slice",
    );
    assert.equal(
      id3Res.blobSize,
      id3Res.nihaoSpanLen + 10,
      "HTMLAudioElement Blob size equals raw span + 10-byte ID3v2.3 header",
    );
    await ffId3Page.close();

    // (2) urn:moz-tts:speechd: eSpeak bypass closure (flags speechd eSpeak variants, allows Piper & li-mu)
    await page.goto(base + "/baby_emoji/index.html");
    const speechdRes = await page.evaluate(async () => {
      const savedVoices = window.testVoices;
      const flaggedCases = [
        { label: "Chinese, Mandarin (zh-CMN)", voice: { lang: "zh-CMN", name: "Chinese, Mandarin", voiceURI: "urn:moz-tts:speechd:Chinese%2C%20Mandarin?zh-CMN", localService: true } },
        { label: "Chinese, Cantonese (yue-HANT)", voice: { lang: "yue-HANT", name: "Chinese, Cantonese", voiceURI: "urn:moz-tts:speechd:Chinese%2C%20Cantonese?yue-HANT", localService: true } },
        { label: "default (zh-CMN)", voice: { lang: "zh-CMN", name: "default", voiceURI: "urn:moz-tts:speechd:default?zh-CMN", localService: true } },
        { label: "cmn-LATN", voice: { lang: "cmn-LATN", name: "default", voiceURI: "urn:moz-tts:speechd:default?cmn-LATN", localService: true } },
        { label: "bare Chinese (zh-ZH)", voice: { lang: "zh-ZH", name: "Chinese", voiceURI: "urn:moz-tts:speechd:Chinese?zh-ZH", localService: true } },
        { label: "zh-YUE-HK", voice: { lang: "zh-YUE-HK", name: "zh-YUE-HK", voiceURI: "urn:moz-tts:speechd:zh-YUE-HK?zh-YUE-HK", localService: true } },
      ];
      const piperVoice = { lang: "zh-CN", name: "Piper zh_CN-huayan-medium", voiceURI: "urn:moz-tts:speechd:piper-huayan?zh-CN", localService: true };
      const limuVoice = { lang: "zh-CN", name: "li-mu", voiceURI: "urn:moz-tts:speechd:li-mu?zh-CN", localService: true };

      const flagged = flaggedCases.map((c) => ({
        label: c.label,
        low: BabyApps.isLowQualityVoice(c.voice),
      }));
      const piperLow = BabyApps.isLowQualityVoice(piperVoice);
      const limuLow = BabyApps.isLowQualityVoice(limuVoice);

      window.testVoices = [...flaggedCases.map((c) => c.voice), piperVoice];
      const pickWithPiper = BabyApps.chooseVoice("zh-CN")?.voiceURI;
      window.testVoices = [...flaggedCases.map((c) => c.voice), limuVoice];
      const pickWithLimu = BabyApps.chooseVoice("zh-CN")?.voiceURI;

      window.testVoices = flaggedCases.map((c) => c.voice);
      window.spoken.length = 0;
      const espeakOnlySentOk = await BabyApps.speak("今天天气非常晴朗", "zh-CN");
      const espeakOnlySpokenCount = window.spoken.length;

      window.testVoices = savedVoices;
      return {
        flagged,
        piperLow,
        limuLow,
        pickWithPiper,
        pickWithLimu,
        espeakOnlySentOk,
        espeakOnlySpokenCount,
      };
    });
    for (const item of speechdRes.flagged) {
      assert.equal(item.low, true, `urn:moz-tts:speechd eSpeak variant flagged low quality: ${item.label}`);
    }
    assert.equal(speechdRes.piperLow, false, "Piper speechd voice allowed (not low quality)");
    assert.equal(speechdRes.limuLow, false, "li-mu speechd voice allowed (not low quality)");
    assert.equal(speechdRes.pickWithPiper, "urn:moz-tts:speechd:piper-huayan?zh-CN");
    assert.equal(speechdRes.pickWithLimu, "urn:moz-tts:speechd:li-mu?zh-CN");
    assert.equal(speechdRes.espeakOnlySentOk, false, "speechd eSpeak-only skips unbundled Mandarin sentence");
    assert.equal(speechdRes.espeakOnlySpokenCount, 0, "speechd eSpeak-only never calls synth.speak");

    // (3) Bounded AudioContext.resume() timeout without deadlock
    const ffResumePage = await browser.newPage({ viewport: { width: 1024, height: 768 } });
    ffResumePage.on("pageerror", (e) => errors.push(e.message));
    await ffResumePage.addInitScript(() => {
      class HangingAudioContext {
        constructor() {
          this.state = "suspended";
          this.destination = {};
        }
        resume() {
          return new Promise(() => {});
        }
        decodeAudioData() {
          return Promise.reject(new Error("suspended"));
        }
      }
      window.AudioContext = HangingAudioContext;
      window.webkitAudioContext = HangingAudioContext;
      const RealAudio = window.Audio;
      window.Audio = class extends RealAudio {
        play() {
          queueMicrotask(() => this.onended?.());
          return Promise.resolve();
        }
      };
      window.SpeechSynthesisUtterance = class {
        constructor(t) { this.text = t; }
      };
      Object.defineProperty(window, "speechSynthesis", {
        value: {
          getVoices: () => [{ lang: "en-CA", name: "Samantha", voiceURI: "samantha", localService: true }],
          addEventListener() {},
          removeEventListener() {},
          cancel() {},
          speak(u) { queueMicrotask(() => u.onend?.()); },
        },
      });
    });
    await ffResumePage.goto(base + "/baby_emoji/index.html");
    const resumeRes = await ffResumePage.evaluate(async () => {
      const t0 = performance.now();
      const firstOk = await BabyApps.speak("你好", "zh-CN");
      const firstMs = performance.now() - t0;

      const t1 = performance.now();
      const secondOk = await BabyApps.speak("Hello", "en-CA");
      const secondMs = performance.now() - t1;

      const t2 = performance.now();
      const thirdOk = await BabyApps.speak("狮子", "zh-CN");
      const thirdMs = performance.now() - t2;

      return { firstOk, firstMs, secondOk, secondMs, thirdOk, thirdMs };
    });
    assert.ok(resumeRes.firstMs < 1000, `hung AudioContext.resume() bounded < 1000ms (got ${resumeRes.firstMs}ms)`);
    assert.equal(resumeRes.firstOk, true, "bundled 你好 recovers cleanly via fallback when resume() hangs");
    assert.equal(resumeRes.secondOk, true, "subsequent English speak() not wedged");
    assert.ok(resumeRes.secondMs < 1000, `subsequent speak() prompt (got ${resumeRes.secondMs}ms)`);
    assert.equal(resumeRes.thirdOk, true, "subsequent bundled speak() not wedged");
    assert.ok(resumeRes.thirdMs < 1000, `subsequent bundled speak() prompt (got ${resumeRes.thirdMs}ms)`);
    await ffResumePage.close();

    // (4) Bundled playback without window.speechSynthesis
    const ffNoSynthPage = await browser.newPage({ viewport: { width: 1024, height: 768 } });
    ffNoSynthPage.on("pageerror", (e) => errors.push(e.message));
    await ffNoSynthPage.addInitScript(() => {
      Object.defineProperty(window, "speechSynthesis", { value: undefined, configurable: true });
      Object.defineProperty(window, "SpeechSynthesisUtterance", { value: undefined, configurable: true });
      window.__noSynthActive = [];
      document.addEventListener("babyspeechactive", (e) => {
        if (e.detail) window.__noSynthActive.push(e.detail);
      });
    });
    await ffNoSynthPage.goto(base + "/baby_emoji/index.html");
    const noSynthRes = await ffNoSynthPage.evaluate(async () => {
      const lionOk = await BabyApps.speak("狮子", "zh-CN");
      const enOk = await BabyApps.speak("lion", "en-CA");
      return {
        lionOk,
        enOk,
        active: window.__noSynthActive.slice(),
      };
    });
    assert.equal(noSynthRes.lionOk, true, "bundled 狮子 returns true when window.speechSynthesis is undefined");
    assert.ok(
      noSynthRes.active.some((e) => e.source === "audio" && e.text === "狮子" && e.lang === "zh-CN"),
      "bundled 狮子 emits babyspeechactive source: 'audio' without speechSynthesis",
    );
    assert.equal(noSynthRes.enOk, false, "non-bundled speech returns false cleanly without speechSynthesis");
    await ffNoSynthPage.close();

    // (5) Settings 🔊 Test in Auto mode with eSpeak-only
    const ffSettingsPage = await browser.newPage({ viewport: { width: 1024, height: 768 } });
    ffSettingsPage.on("pageerror", (e) => errors.push(e.message));
    await ffSettingsPage.addInitScript(() => {
      window.__espeakVoices = [
        { lang: "zh-CMN", name: "Chinese, Mandarin", voiceURI: "urn:moz-tts:speechd:Chinese%2C%20Mandarin?zh-CMN", localService: true },
        { lang: "yue-HANT", name: "Chinese, Cantonese", voiceURI: "urn:moz-tts:speechd:Chinese%2C%20Cantonese?yue-HANT", localService: true },
      ];
      window.__spoken = [];
      window.__active = [];
      window.__liveStatuses = [];
      document.addEventListener("babyspeechactive", (e) => {
        if (e.detail) window.__active.push(e.detail);
        queueMicrotask(() => {
          const el = document.querySelector(".settings-dialog .voice-live-status");
          if (el && !el.hidden && el.textContent.trim()) {
            window.__liveStatuses.push(el.textContent.trim());
          }
        });
      });
      window.SpeechSynthesisUtterance = class {
        constructor(t) { this.text = t; }
      };
      Object.defineProperty(window, "speechSynthesis", {
        value: {
          getVoices: () => window.__espeakVoices,
          addEventListener() {},
          removeEventListener() {},
          cancel() {},
          speak(u) {
            window.__spoken.push({ text: u.text, lang: u.lang, voice: u.voice?.voiceURI });
            queueMicrotask(() => u.onend?.());
          },
        },
      });
    });
    await ffSettingsPage.goto(base + "/baby_emoji/index.html");
    await ffSettingsPage.getByRole("button", { name: "Settings and help" }).click();
    await ffSettingsPage.locator(".voice-picker-box summary").click();
    const activeSummary = await ffSettingsPage.locator(".settings-dialog #speechMode + p").textContent();
    const activeMatch = activeSummary?.match(/Active[^:]*:([\s\S]*)/i);
    assert.ok(activeMatch, `Settings Active readout present (got: ${activeSummary})`);
    assert.match(activeMatch[1], /Built-in warm voice \(665 words\)/, "Settings Active displays Built-in warm voice (665 words)");
    assert.doesNotMatch(activeMatch[1], /Chinese, Mandarin|Chinese, Cantonese/, "Settings Active never displays eSpeak as active voice");

    await ffSettingsPage.getByRole("button", { name: "Test Mandarin 普通话 voice" }).click();
    await ffSettingsPage.waitForFunction(() => window.__active.length >= 1, null, { timeout: 5000 });
    const settingsTestRes = await ffSettingsPage.evaluate(() => ({
      spoken: window.__spoken.slice(),
      active: window.__active.slice(),
      liveStatuses: window.__liveStatuses.slice(),
    }));
    assert.equal(settingsTestRes.spoken.length, 0, "Settings 🔊 Test in Auto mode with eSpeak-only never calls eSpeak synth.speak");
    assert.ok(
      settingsTestRes.active.some((e) => e.source === "audio" && e.text === "你好" && e.lang === "zh-CN"),
      "Settings 🔊 Test in Auto mode with eSpeak-only tests bundled 你好",
    );
    assert.ok(
      settingsTestRes.liveStatuses.some((s) => /Built-in warm voice/i.test(s)),
      `Settings displays live speech status inside dialog (got ${JSON.stringify(settingsTestRes.liveStatuses)})`,
    );
    await ffSettingsPage.close();

    // (6) StemStudio & PictureApp sync checks: recognize zhy / zh-Hans-HK as Cantonese (zh-HK / yue)
    await page.goto(base + "/baby_emoji/index.html");
    await page.waitForSelector(".lang-pill");
    const pictureSync = await page.evaluate(() => {
      const results = [];
      for (const lang of ["zhy", "zh-Hans-HK"]) {
        document.dispatchEvent(new CustomEvent("babyspeechactive", { detail: { lang, text: "獅子", source: "synth" } }));
        results.push({
          lang,
          yueSpeaking: document.querySelector('.lang-pill[data-lang-code="yue"]').classList.contains("speaking"),
          yueCurrent: document.querySelector('.lang-pill[data-lang-code="yue"]').getAttribute("aria-current"),
          zhSpeaking: document.querySelector('.lang-pill[data-lang-code="zh"]').classList.contains("speaking"),
        });
      }
      document.dispatchEvent(new CustomEvent("babyspeechactive", { detail: null }));
      return results;
    });
    for (const r of pictureSync) {
      assert.equal(r.yueSpeaking, true, `PictureApp highlights yue pill for ${r.lang}`);
      assert.equal(r.yueCurrent, "true", `PictureApp sets aria-current=true on yue pill for ${r.lang}`);
      assert.equal(r.zhSpeaking, false, `PictureApp does not highlight zh pill for ${r.lang}`);
    }

    await page.goto(base + "/baby_geometry/index.html");
    await page.waitForSelector(".stem-lang-pill");
    const stemSync = await page.evaluate(() => {
      const results = [];
      for (const lang of ["zhy", "zh-Hans-HK"]) {
        document.dispatchEvent(new CustomEvent("babyspeechactive", { detail: { lang, text: "測試", source: "synth" } }));
        results.push({
          lang,
          yueSpeaking: document.querySelector('.stem-lang-pill[data-lang="zh-HK"]').classList.contains("speaking"),
          zhSpeaking: document.querySelector('.stem-lang-pill[data-lang="zh-CN"]').classList.contains("speaking"),
        });
      }
      document.dispatchEvent(new CustomEvent("babyspeechactive", { detail: null }));
      return results;
    });
    for (const r of stemSync) {
      assert.equal(r.yueSpeaking, true, `StemStudio highlights zh-HK pill for ${r.lang}`);
      assert.equal(r.zhSpeaking, false, `StemStudio does not highlight zh-CN pill for ${r.lang}`);
    }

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
