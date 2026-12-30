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
    //    AND utterance.lang matches chosen.lang for Mandarin (zh-TW / cmn-Hans-CN).
    const twChoice = await page.evaluate(async () => {
      window.testVoices = [
        { lang: "en-US", name: "Samantha", voiceURI: "samantha", localService: true },
        { lang: "zh-TW", name: "Meijia", voiceURI: "meijia", localService: true },
        { lang: "zh-HK", name: "Sinji", voiceURI: "sinji", localService: true },
      ];
      window.spoken.length = 0;
      await BabyApps.speak("你好", "zh-CN");
      return {
        chosen: BabyApps.chooseVoice("zh-CN")?.voiceURI,
        utterance: window.spoken[0],
      };
    });
    assert.equal(twChoice.chosen, "meijia");
    assert.deepEqual(twChoice.utterance, { text: "你好", lang: "zh-TW", voice: "meijia" });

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

      // (d) Android cmn-Hans-CN beats eSpeak-NG and sets utterance.lang === cmn-Hans-CN
      setOnline(true);
      window.testVoices = [espeakZh, androidZh];
      window.spoken.length = 0;
      await BabyApps.speak("你好", "zh-CN");
      const androidUtterance = window.spoken[0];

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
    assert.deepEqual(mandarinGuard.androidUtterance, {
      text: "你好",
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
      const watchdogOk = await BabyApps.speak("狮子", "zh-CN");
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

    // (6) Story Shelf syncs voiceWarn when global #voicePref_zh changes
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
      const after = document.querySelector("#readerVoice + p")?.textContent || "";
      BabyApps.setVoicePreference("zh-CN", "");
      return { before, after };
    });
    assert.equal(readerPrefSync.before, "", "no warning with natural Tingting");
    assert.match(readerPrefSync.after, /robotic/i, "Story Shelf updates narrator warning when global voicePref changes");

    await edgePage.close();
    await delayedPage.close();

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
