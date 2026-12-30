/* End-to-end offline verification: password unlock, session persistence, PWA manifest/icons,
   fast SW install, query-string & trailing-slash routing, all 33 apps, Big Dictionary,
   Mandarin CC-CEDICT, 10,000 Hanzi packs, Story Shelf illustrations + Markdown import,
   emoji font, first-visit offline Camera OCR, offline speech, and SW cache migration. */
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");

const base = process.env.BABY_APPS_URL || "http://127.0.0.1:8000";

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".gz": "application/gzip",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

function startTestHashServer(realHash, testHash) {
  return new Promise((resolve) => {
    const rootDir = process.cwd();
    const server = http.createServer((req, res) => {
      const urlPath = new URL(req.url, "http://127.0.0.1").pathname;
      const rel = urlPath.endsWith("/") ? urlPath + "index.html" : urlPath;
      const filePath = path.resolve(rootDir, "." + rel);
      if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      if (rel === "/assets/app.js") {
        const body = fs.readFileSync(filePath, "utf8");
        assert.ok(body.includes(realHash), "production unlock hash intact");
        res.end(body.replace(realHash, testHash));
        return;
      }
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({ server, url: `http://127.0.0.1:${port}` });
    });
  });
}

const ALL_BABY_APPS = [
  "baby_algebra",
  "baby_calculus",
  "baby_camera",
  "baby_cars",
  "baby_circuits",
  "baby_civil",
  "baby_combinatorics",
  "baby_complex_numbers",
  "baby_differential_equations",
  "baby_differentials",
  "baby_editor",
  "baby_electrical",
  "baby_emoji",
  "baby_fractions",
  "baby_geometry",
  "baby_high_school_math",
  "baby_linear_algebra",
  "baby_logic",
  "baby_long_division",
  "baby_math",
  "baby_mechanical",
  "baby_multivariable",
  "baby_music",
  "baby_physics",
  "baby_pictogram",
  "baby_programming",
  "baby_quantum",
  "baby_reader",
  "baby_self_driving",
  "baby_statistics",
  "baby_survival",
  "baby_translate",
  "baby_vectors",
];

function checkStaticOfflineCoverage() {
  const swRaw = fs.readFileSync("sw.js", "utf8");
  assert.ok(swRaw.includes("baby-apps-v27-offline"), "sw.js uses v27-offline cache name");
  assert.ok(swRaw.includes("baby-apps-data-v1"), "sw.js separates persistent DATA_CACHE");
  assert.ok(swRaw.includes("Promise.allSettled"), "sw.js uses resilient Promise.allSettled");

  const manifest = JSON.parse(fs.readFileSync("manifest.webmanifest", "utf8"));
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "./index.html");
  assert.equal(manifest.background_color, "#ffffff");
  assert.ok(manifest.icons.some((i) => i.sizes === "192x192" && i.type === "image/png"));
  assert.ok(manifest.icons.some((i) => i.sizes === "512x512" && i.type === "image/png"));
  assert.ok(manifest.icons.some((i) => i.type === "image/svg+xml"));
  for (const icon of manifest.icons) {
    assert.ok(fs.existsSync(icon.src), `manifest icon exists: ${icon.src}`);
  }

  for (const app of ALL_BABY_APPS) {
    assert.ok(swRaw.includes(`./${app}/index.html`), `sw.js covers ${app}/index.html`);
    assert.ok(swRaw.includes(`./${app}/app.js`), `sw.js covers ${app}/app.js`);
  }
  assert.ok(swRaw.includes("./assets/vendor/ocr/tesseract.min.js"), "sw.js covers tesseract.min.js");
  assert.ok(swRaw.includes("./assets/vendor/ocr/worker.min.js"), "sw.js covers worker.min.js");
  assert.ok(swRaw.includes("./manifest.webmanifest"), "sw.js covers manifest.webmanifest");
  assert.ok(swRaw.includes("./assets/icon-192.png"), "sw.js covers icon-192.png");
  assert.ok(swRaw.includes("./assets/icon-512.png"), "sw.js covers icon-512.png");

  // Verify install event does not block on 100 hanzi packs or 10MB words.json
  const installBlock = swRaw.slice(
    swRaw.indexOf('addEventListener("install"'),
    swRaw.indexOf('addEventListener("activate"'),
  );
  assert.ok(!installBlock.includes("HANZI_PACKS"), "SW install does not block on HANZI_PACKS");
  assert.ok(!installBlock.includes("DICTIONARY_PAIRS"), "SW install does not block on DICTIONARY_PAIRS");
  assert.ok(!installBlock.includes("MANDARIN_WORDS"), "SW install does not block on MANDARIN_WORDS");
}

(async () => {
  checkStaticOfflineCoverage();
  const browser = await chromium.launch({ headless: true });
  const errors = [];

  try {
    // =========================================================================
    // 1. Offline password unlock, reload, session persistence, and tab isolation
    // =========================================================================
    const testPass = "offline-secret-42";
    const testHash = crypto.createHash("sha256").update(testPass, "utf8").digest("hex");
    const realHash = "56965e2a1a995c74da500088947af11dfa27951cc350d0b97d0633075969c31b";
    const hashSrv = await startTestHashServer(realHash, testHash);

    const unlockCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    try {
      const page = await unlockCtx.newPage();
      page.on("pageerror", (e) => errors.push(`unlockCtx: ${e.message}`));

      const t0 = Date.now();
      await page.goto(hashSrv.url + "/index.html");
      // Verify SW installs and takes control FAST (no blocking 48 MB precache!)
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
        timeout: 15000,
      });
      const installMs = Date.now() - t0;
      assert.ok(installMs < 15000, `SW fast install took ${installMs}ms`);

      // Verify PWA links on index.html
      const pwaLinks = await page.evaluate(() => ({
        manifest: document.querySelector('link[rel="manifest"]')?.getAttribute("href"),
        icon: document.querySelector('link[rel="icon"]')?.getAttribute("href"),
        touch: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute("href"),
      }));
      assert.equal(pwaLinks.manifest, "manifest.webmanifest");
      assert.equal(pwaLinks.icon, "assets/icon.svg");
      assert.equal(pwaLinks.touch, "assets/icon-192.png");

      // Shut down the HTTP server AND switch Playwright offline!
      hashSrv.server.closeAllConnections?.();
      await new Promise((resolve) => hashSrv.server.close(resolve));
      await unlockCtx.setOffline(true);

      // Verify manifest & icons are served cleanly from SW cache offline
      const offlinePwaFetch = await page.evaluate(async () => {
        const m = await fetch("manifest.webmanifest");
        const i1 = await fetch("assets/icon.svg");
        const i2 = await fetch("assets/icon-192.png");
        const i3 = await fetch("assets/icon-512.png");
        return {
          mOk: m.ok,
          mName: (await m.json()).short_name,
          i1: i1.ok,
          i2: i2.ok,
          i3: i3.ok,
        };
      });
      assert.deepEqual(offlinePwaFetch, {
        mOk: true,
        mName: "Baby Apps",
        i1: true,
        i2: true,
        i3: true,
      });

      // Reload password page offline BEFORE unlocking
      await page.reload();
      assert.equal(await page.locator("#locked").isVisible(), true);
      assert.equal(await page.locator("#content").isVisible(), false);

      // Navigate to root "/" and query-string URLs "/index.html?unlocked=1" and "/?foo=bar" offline
      for (const u of ["/", "/?foo=bar", "/index.html?unlocked=1"]) {
        await page.goto(hashSrv.url + u);
        assert.equal(await page.locator("#locked").isVisible(), true, `${u} stays locked offline`);
        assert.equal(await page.locator("#content").isVisible(), false, `${u} hides content offline`);
      }

      // Wrong password offline stays locked
      await page.touchscreen.tap(200, 400);
      await page.keyboard.type("wrong-offline-pass");
      await page.keyboard.press("Enter");
      assert.equal(await page.locator("#content").isVisible(), false);

      // Correct password offline unlocks via pure-JS SHA-256!
      await page.keyboard.type(testPass);
      assert.equal(await page.locator("#locked").count(), 0);
      assert.equal(await page.locator("#content").isVisible(), true);
      assert.ok((await page.locator(".app-card:visible").count()) >= 33);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
        "unlocked home page has no mobile overflow offline",
      );

      // Reloading /index.html offline AFTER unlock stays unlocked!
      await page.reload();
      assert.equal(await page.locator("#locked").count(), 0);
      assert.equal(await page.locator("#content").isVisible(), true);

      // Navigate to a sub-app offline, RELOAD the sub-app (clearing referrer path),
      // then tap "← Back" -> stays unlocked in the same tab via sessionStorage!
      await page.goto(hashSrv.url + "/baby_math/index.html");
      assert.match(await page.title(), /Number Playground/);
      await page.reload();
      await page.getByRole("link", { name: "All apps" }).click();
      await page.waitForSelector("#content:not([hidden])");
      assert.equal(await page.locator("#locked").count(), 0);
      assert.equal(await page.locator("#content").isVisible(), true);

      // Brand-new tab while offline starts LOCKED (isolated sessionStorage) and unlocks offline!
      const tab2 = await unlockCtx.newPage();
      tab2.on("pageerror", (e) => errors.push(`tab2: ${e.message}`));
      await tab2.goto(hashSrv.url + "/index.html?unlocked=1");
      assert.equal(await tab2.locator("#locked").isVisible(), true);
      assert.equal(await tab2.locator("#content").isVisible(), false);
      await tab2.touchscreen.tap(180, 350);
      await tab2.keyboard.type(testPass);
      assert.equal(await tab2.locator("#locked").count(), 0);
      assert.equal(await tab2.locator("#content").isVisible(), true);
      await tab2.close();
      console.log("PASS offline password unlock, reload, query-string protection, session persistence, and tab isolation");
    } finally {
      await unlockCtx.close();
      hashSrv.server.close();
    }

    // =========================================================================
    // 2. Full Offline Data Packs, ALL 33 Apps, Query-String/Dir Navigation,
    //    Dictionary, CC-CEDICT, Hanzi, Stories, Font, First-Visit OCR, Speech
    // =========================================================================
    const fullCtx = await browser.newContext({
      viewport: { width: 1024, height: 768 },
    });
    try {
      await fullCtx.addInitScript(() => {
        window.__voices = [
          { lang: "en-US", name: "Google US English", voiceURI: "google-en", localService: false },
          { lang: "en-CA", name: "Samantha", voiceURI: "samantha", localService: true },
          { lang: "en-CA", name: "Eddy", voiceURI: "eddy-en", localService: true },
          { lang: "fr-FR", name: "Google français", voiceURI: "google-fr", localService: false },
          { lang: "fr-CA", name: "Amélie", voiceURI: "amelie", localService: true },
          { lang: "zh-CN", name: "Google 普通话（中国大陆）", voiceURI: "google-zh", localService: false },
          { lang: "zh-CN", name: "Tingting", voiceURI: "tingting", localService: true },
          { lang: "zh-HK", name: "Google 粤語（香港）", voiceURI: "google-yue", localService: false },
          { lang: "zh-HK", name: "Sinji", voiceURI: "sinji", localService: true },
        ];
        window.__spoken = [];
        window.SpeechSynthesisUtterance = class {
          constructor(text) {
            this.text = text;
          }
        };
        Object.defineProperty(window, "speechSynthesis", {
          configurable: true,
          value: {
            getVoices: () => window.__voices,
            addEventListener() {},
            removeEventListener() {},
            cancel() {},
            speak(u) {
              window.__spoken.push({
                text: u.text,
                lang: u.lang,
                uri: u.voice?.voiceURI || null,
                local: u.voice?.localService,
              });
              queueMicrotask(() => u.onend?.());
            },
          },
        });
      });

      const page = await fullCtx.newPage();
      page.on("pageerror", (e) => errors.push(`fullCtx: ${e.message}`));

      // Open ONLY /index.html while online — do NOT visit baby_camera, baby_translate,
      // baby_reader, or /play/ while online! Everything must still work offline!
      await page.goto(base + "/index.html");
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
        timeout: 15000,
      });

      // Trigger full offline pack warming and wait for 100% completion
      await page.evaluate(() => BabyApps.offline.downloadAll({ persist: false }));
      const deadline = Date.now() + 60000;
      let statusOnline = null;
      while (Date.now() < deadline) {
        statusOnline = await page.evaluate(() => BabyApps.offline.getStatus());
        if (
          statusOnline.appReady &&
          statusOnline.totalData > 0 &&
          statusOnline.cachedData >= statusOnline.totalData &&
          !statusOnline.warming
        ) {
          break;
        }
        await page.waitForTimeout(250);
      }
      assert.equal(statusOnline.appReady, true);
      assert.equal(statusOnline.cachedData, statusOnline.totalData);
      assert.equal(statusOnline.packs.books.cached, statusOnline.packs.books.total);
      assert.equal(statusOnline.packs.hanzi.cached, 100);
      assert.equal(statusOnline.packs.font.cached, 1);
      assert.equal(statusOnline.packs.mandarin.cached, 1);
      assert.equal(statusOnline.packs.ocr.cached, 4);
      assert.equal(statusOnline.packs.dictionary.cached, 6);

      // Verify DATA_CACHE and APP_CACHE are separate caches
      const cacheNames = await page.evaluate(() => caches.keys());
      assert.ok(cacheNames.includes("baby-apps-v27-offline"));
      assert.ok(cacheNames.includes("baby-apps-data-v1"));

      // NOW GO COMPLETELY OFFLINE!
      await fullCtx.setOffline(true);

      // 2a. Verify emoji font serves 200 OK from cache offline
      const fontOk = await page.evaluate(async () => {
        const res = await fetch("assets/vendor/emoji/noto-color-emoji.woff2");
        return res.ok && (await res.arrayBuffer()).byteLength > 1_000_000;
      });
      assert.equal(fontOk, true, "emoji font cached offline");

      // 2b. Verify ALL 33 standalone baby_* apps load offline with zero errors
      for (const app of ALL_BABY_APPS) {
        await page.goto(base + "/" + app + "/index.html");
        const title = await page.title();
        assert.ok(title.includes("Baby Apps"), `${app} loaded offline (${title})`);
        // Sub-app dynamically links manifest & icon
        const hasManifest = await page.evaluate(
          () => Boolean(document.querySelector('link[rel="manifest"]')),
        );
        assert.equal(hasManifest, true, `${app} has manifest link`);
      }
      console.log(`PASS all ${ALL_BABY_APPS.length} standalone apps load offline`);

      // 2c. Verify query-string URLs and trailing-slash directory URLs offline
      const edgeUrls = [
        "/baby_math/",
        "/baby_reader/",
        "/baby_circuits/index.html?chapter=mna-spice",
        "/baby_electrical/index.html?chapter=maxwell-em",
        "/baby_programming/index.html?mode=robotics",
        "/play/",
        "/play/?app=mandarin",
        "/play/index.html?app=linear_algebra&chapter=Eigenvector+hunt",
        "/play/index.html?practice=math",
      ];
      for (const u of edgeUrls) {
        await page.goto(base + u);
        assert.ok((await page.title()).includes("Baby Apps"), `edge URL works offline: ${u}`);
      }
      console.log("PASS query-string and trailing-slash directory URLs offline");

      // 2d. Offline Settings dialog ("Grown-up corner") shows offline ready state & hides download button
      await page.goto(base + "/baby_math/index.html");
      await page.getByRole("button", { name: "Settings and help" }).click();
      await page.waitForFunction(() =>
        document.querySelector(".offline-setting [role=status]")?.textContent.includes("Offline"),
      );
      const offlineSettingsText = await page.locator(".offline-setting [role=status]").textContent();
      assert.match(offlineSettingsText, /Offline.*Ready offline/);
      assert.equal(await page.locator(".offline-setting button").isVisible(), false);
      await page.getByRole("button", { name: "Close settings" }).click();

      // 2e. Offline Story Shelf (never visited online): illustrations load + Markdown import works without crypto.randomUUID!
      await page.goto(base + "/baby_reader/index.html");
      await page.getByLabel("Language", { exact: true }).selectOption("en");
      await page.getByLabel("Story collection").selectOption("classics");
      const firstBook = page.locator(".book-cover").first();
      await firstBook.click();
      await page.waitForSelector(".book-spread img");
      const imgLoaded = await page.locator(".book-spread img").evaluate(
        (img) =>
          new Promise((resolve) => {
            if (img.complete && img.naturalWidth > 0) return resolve(true);
            img.onload = () => resolve(img.naturalWidth > 0);
            img.onerror = () => resolve(false);
          }),
      );
      assert.equal(imgLoaded, true, "Story Shelf Pooh illustration loaded offline");

      // Verify Story Narrator voice dropdown skips remote Google voices while offline!
      await page.getByRole("button", { name: "Settings and help" }).click();
      const narratorOptions = await page
        .locator("#readerVoice option")
        .evaluateAll((opts) => opts.map((o) => o.textContent));
      assert.ok(narratorOptions.some((t) => t.includes("Samantha")));
      assert.ok(!narratorOptions.some((t) => t.includes("Google")));
      await page.getByRole("button", { name: "Close settings" }).click();

      // Verify Markdown import works offline even when crypto.randomUUID is unavailable (e.g. LAN HTTP)
      await page.getByRole("button", { name: "← Library" }).click();
      await page.evaluate(() => {
        Object.defineProperty(window.crypto, "randomUUID", {
          value: undefined,
          configurable: true,
        });
      });
      await page.getByRole("button", { name: "My books" }).click();
      await page
        .getByLabel("Import Markdown or library backup")
        .setInputFiles({
          name: "offline-tale.md",
          mimeType: "text/markdown",
          buffer: Buffer.from("# Offline Cloud Story\n\nOnce upon a time on an airplane.\n---\nThe sun came out."),
        });
      await page.getByRole("button", { name: "Done" }).click();
      await page.getByLabel("Story collection").selectOption("all");
      await page.getByRole("searchbox", { name: "Find a book" }).fill("Offline Cloud Story");
      assert.equal(await page.locator(".book-cover").count(), 1);
      console.log("PASS offline Story Shelf illustrations, narrator offline voices, and Markdown import");

      // 2f. Offline Big Dictionary & Word Bridge (never visited online!)
      await page.goto(base + "/baby_translate/index.html");
      // Curated vocabulary offline
      await page.locator("#translationInput").fill("apple");
      await page.waitForTimeout(800);
      assert.equal(await page.locator("#result-fr").inputValue(), "pomme");
      assert.equal(await page.locator("#result-zh").inputValue(), "苹果");

      // Unknown phrase + clicking "Try online" while offline gives friendly message (not "Failed to fetch")
      await page.locator("#translationInput").fill("the airplane is flying above clouds");
      await page.waitForTimeout(800);
      await page.getByRole("button", { name: "Try online", exact: false }).click();
      await page.waitForFunction(() =>
        document.getElementById("status").textContent.toLowerCase().includes("offline"),
      );
      assert.doesNotMatch(await page.locator("#status").textContent(), /Failed to fetch/i);

      // Big Dictionary (French -> English & Chinese — never opened online!)
      await page.locator(".extended-dictionary summary").click();
      await page.locator("#dictionaryLanguage").selectOption("fr");
      await page.getByRole("searchbox", { name: "Dictionary word" }).fill("démocratie");
      await page.getByRole("button", { name: "Look up", exact: false }).click();
      await page.waitForSelector(".dictionary-sense");
      assert.match(await page.locator(".dictionary-results").textContent(), /democracy/i);
      console.log("PASS offline Word Bridge, Big Dictionary, and friendly offline online-fallback error");

      // 2g. Offline Mandarin CC-CEDICT & 10,000 Hanzi stroke packs (never visited online!)
      await page.goto(base + "/play/index.html?app=hanzi");
      await page.getByRole("button", { name: "查词" }).click();
      const dictModal = page.getByRole("dialog", { name: "汉语词典" });
      await dictModal.getByRole("searchbox").fill("科学");
      await dictModal.locator(".dictionary-results article").first().waitFor();
      assert.match(await dictModal.locator(".dictionary-results").textContent(), /science/i);
      await dictModal.getByRole("button", { name: "关闭" }).click();

      const chars = [...JSON.parse(fs.readFileSync("play/hanzi/index.json", "utf8"))];
      await page.getByRole("button", { name: "万字字库" }).click();
      const shelfModal = page.getByRole("dialog", { name: "万字字库" });
      await shelfModal.getByRole("searchbox").fill(chars.at(-1));
      await shelfModal.getByRole("button", { name: chars.at(-1), exact: true }).click();
      await shelfModal.waitFor({ state: "hidden" });
      assert.ok((await page.locator(".game-board svg path").count()) > 0);
      console.log("PASS offline Mandarin CC-CEDICT and 10,000-character Hanzi stroke packs");

      // 2h. First-visit offline Camera Explorer: 125k Offline Mandarin Dictionary + real WASM OCR!
      await page.goto(base + "/baby_camera/index.html");
      await page.locator("#recognizedText").fill("图书馆");
      await page.getByRole("button", { name: "Translate words" }).click();
      await page.waitForSelector(".translation-card");
      assert.match(await page.locator(".translation-card").first().textContent(), /library/i);

      const ocrPngBase64 = await page.evaluate(() => {
        const c = document.createElement("canvas");
        c.width = 900;
        c.height = 220;
        const x = c.getContext("2d");
        x.fillStyle = "white";
        x.fillRect(0, 0, 900, 220);
        x.fillStyle = "black";
        x.font = "100px Arial";
        x.fillText("hello", 50, 145);
        return c.toDataURL("image/png").split(",")[1];
      });
      await page.getByLabel("Choose a photo", { exact: true }).setInputFiles({
        name: "hello.png",
        mimeType: "image/png",
        buffer: Buffer.from(ocrPngBase64, "base64"),
      });
      await page.getByRole("combobox", { name: "Recognition language" }).selectOption("eng");
      await page.getByRole("button", { name: "Read picture" }).click();
      await page.waitForFunction(
        () => document.querySelector("#recognizedText").value.toLowerCase().includes("hello"),
        null,
        { timeout: 60000 },
      );
      console.log("PASS first-visit offline Camera Explorer real WASM OCR & 125k Mandarin dictionary");

      // 2i. Offline 4-language speech uses local natural voices (skips remote Google voices)
      await page.goto(base + "/baby_emoji/index.html");
      await page.waitForSelector(".picture-tile");
      await page.locator("#displayLanguage").selectOption("en");
      await page.evaluate(() => (window.__spoken.length = 0));
      await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
      await page.waitForFunction(() => window.__spoken.length === 4);
      const offlineSpoken = await page.evaluate(() => window.__spoken);
      assert.deepEqual(
        offlineSpoken.map((s) => [s.lang, s.uri, s.local]),
        [
          ["en-CA", "samantha", true],
          ["fr-CA", "amelie", true],
          ["zh-CN", "tingting", true],
          ["zh-HK", "sinji", true],
        ],
      );
      console.log("PASS offline 4-language speech selects local natural voices");
    } finally {
      await fullCtx.close();
    }

    // =========================================================================
    // 3. Returning User SW Upgrade: deletes old baby-apps-v27-unlock, preserves DATA_CACHE
    // =========================================================================
    const upgradeCtx = await browser.newContext({ viewport: { width: 1024, height: 768 } });
    try {
      const page = await upgradeCtx.newPage();
      page.on("pageerror", (e) => errors.push(`upgradeCtx: ${e.message}`));
      // Navigate first with SW blocked? No: visit a page, seed old cache + DATA_CACHE marker,
      // then unregister & re-register SW cleanly to simulate upgrading from v27-unlock!
      await page.goto(base + "/baby_math/index.html");
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
        timeout: 15000,
      });
      await page.evaluate(async () => {
        const oldCache = await caches.open("baby-apps-v27-unlock");
        await oldCache.put(new Request("/__stale_v27_unlock_marker"), new Response("old"));
        const dataCache = await caches.open("baby-apps-data-v1");
        await dataCache.put(new Request("/__persisted_data_marker"), new Response("keep"));
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      });
      await page.reload();
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
        timeout: 15000,
      });
      const afterUpgrade = await page.evaluate(async () => {
        const keys = await caches.keys();
        const dataCache = await caches.open("baby-apps-data-v1");
        const preserved = Boolean(await dataCache.match("/__persisted_data_marker"));
        return { keys, preserved };
      });
      assert.ok(!afterUpgrade.keys.includes("baby-apps-v27-unlock"), "old cache cleaned up");
      assert.ok(afterUpgrade.keys.includes("baby-apps-v27-offline"), "new app cache active");
      assert.equal(afterUpgrade.preserved, true, "DATA_CACHE preserved across SW update");
      console.log("PASS SW upgrade cleans old app cache while preserving persistent DATA_CACHE");
    } finally {
      await upgradeCtx.close();
    }

    assert.deepEqual(errors, [], `Unexpected page errors: ${errors.join("; ")}`);
    console.log("PASS ALL offline Playwright assertions");
  } finally {
    await browser.close();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
