/* End-to-end offline verification:
   1. Password unlock, offline reload, query-string URLs, session persistence, tab isolation, PWA manifest/icons
   2. Truly-offline (0 server hits!) full site: all 33 apps, extensionless directory redirects,
      query-string & trailing-slash routing, unknown-path redirect fallback, Story Shelf illustrations + Markdown import,
      Word Bridge & Big Dictionary, Mandarin CC-CEDICT & 10,000 Hanzi packs, emoji font,
      first-visit Camera Explorer WASM OCR + CC-CEDICT + English/French Big Dictionary, offline 4-language speech & chineseSetting
   3. Subpath deployment (/bbclaw/) offline end-to-end
   4. Flaky-network partial CORE install -> honest status -> automatic healing on reconnect
   5. Critical-shell SW update failure (503 on ./assets/app.js) -> aborts cleanly without evicting active SW
   6. Mid-warmup drop + reconnect race condition -> completes full 100% data packs
   7. Returning user SW upgrade -> cleans old baby-apps-v27-unlock while preserving persistent DATA_CACHE */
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
  ".mp3": "audio/mpeg",
  ".gz": "application/gzip",
  ".md": "text/markdown; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

function startControlledServer({
  prefix = "",
  replaceAppHash = null,
  failPaths = new Set(),
  onRequest = null,
} = {}) {
  return new Promise((resolve) => {
    const rootDir = process.cwd();
    const state = {
      offline: false,
      hitsWhileOffline: [],
      swVersionComment: "",
    };
    const server = http.createServer((req, res) => {
      const u = new URL(req.url, "http://127.0.0.1");
      if (state.offline) {
        state.hitsWhileOffline.push(req.url);
        req.socket.destroy();
        return;
      }
      let p = u.pathname;
      if (prefix) {
        if (p === prefix) {
          res.writeHead(301, { Location: prefix + "/" + u.search });
          res.end();
          return;
        }
        if (!p.startsWith(prefix + "/")) {
          res.writeHead(404);
          res.end("Outside prefix");
          return;
        }
        p = p.slice(prefix.length);
      }
      if (onRequest && onRequest(p, req, res) === true) return;
      if (failPaths.has(p)) {
        res.writeHead(503);
        res.end("Simulated 503 failure");
        return;
      }
      const rel = p.endsWith("/") ? p + "index.html" : p;
      const filePath = path.resolve(rootDir, "." + rel);
      if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
        res.writeHead(301, { Location: u.pathname + "/" + u.search });
        res.end();
        return;
      }
      if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath)) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(filePath).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME[ext] || "application/octet-stream" });
      if (replaceAppHash && rel === "/assets/app.js") {
        const body = fs.readFileSync(filePath, "utf8");
        assert.ok(body.includes(replaceAppHash.real), "production unlock hash intact");
        res.end(body.replace(replaceAppHash.real, replaceAppHash.test));
        return;
      }
      if (state.swVersionComment && rel === "/sw.js") {
        res.end(fs.readFileSync(filePath, "utf8") + "\n/* " + state.swVersionComment + " */\n");
        return;
      }
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      resolve({
        server,
        state,
        url: `http://127.0.0.1:${port}${prefix}`,
        close: () =>
          new Promise((done) => {
            server.closeAllConnections?.();
            server.close(done);
          }),
      });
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
  "baby_coding",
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
  "baby_rl",
  "baby_self_driving",
  "baby_statistics",
  "baby_survival",
  "baby_translate",
  "baby_vectors",
  "baby_vim",
];

function checkStaticOfflineCoverage() {
  const swRaw = fs.readFileSync("sw.js", "utf8");
  assert.ok(swRaw.includes("baby-apps-v37-release"), "sw.js uses v37-release cache name");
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
  assert.ok(!installBlock.includes("EXTENDED_VOCAB"), "SW install does not block on EXTENDED_VOCAB");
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
    const hashSrv = await startControlledServer({
      replaceAppHash: { real: realHash, test: testHash },
    });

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
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
        timeout: 15000,
      });
      const installMs = Date.now() - t0;
      assert.ok(installMs < 15000, `SW fast install took ${installMs}ms`);

      const pwaLinks = await page.evaluate(() => ({
        manifest: document.querySelector('link[rel="manifest"]')?.getAttribute("href"),
        icon: document.querySelector('link[rel="icon"]')?.getAttribute("href"),
        touch: document.querySelector('link[rel="apple-touch-icon"]')?.getAttribute("href"),
      }));
      assert.equal(pwaLinks.manifest, "manifest.webmanifest");
      assert.equal(pwaLinks.icon, "assets/icon.svg");
      assert.equal(pwaLinks.touch, "assets/icon-192.png");

      // Shut down the HTTP server AND switch Playwright offline!
      await hashSrv.close();
      await unlockCtx.setOffline(true);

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

      // Navigate to root "/", query-string URLs, and unknown deep URL offline
      for (const u of ["/", "/?foo=bar", "/index.html?unlocked=1"]) {
        await page.goto(hashSrv.url + u);
        assert.equal(await page.locator("#locked").isVisible(), true, `${u} stays locked offline`);
        assert.equal(await page.locator("#content").isVisible(), false, `${u} hides content offline`);
      }

      // Unknown deep URL offline redirects cleanly to /index.html with working unlock & zero broken assets!
      const unknownFailed = [];
      page.on("requestfailed", (r) => unknownFailed.push(r.url()));
      await page.goto(hashSrv.url + "/does/not/exist");
      assert.equal(new URL(page.url()).pathname, "/index.html");
      assert.equal(await page.locator("#locked").isVisible(), true);
      assert.equal(await page.evaluate(() => typeof window.BabyApps), "object");
      assert.deepEqual(unknownFailed, [], "unknown URL redirect has zero failed asset requests");

      // Wrong password offline stays locked
      await page.touchscreen.tap(200, 400);
      await page.keyboard.type("wrong-offline-pass");
      await page.keyboard.press("Enter");
      assert.equal(await page.locator("#content").isVisible(), false);

      // Correct password offline unlocks via pure-JS SHA-256!
      await page.keyboard.type(testPass);
      assert.equal(await page.locator("#locked").count(), 0);
      assert.equal(await page.locator("#content").isVisible(), true);
      assert.ok((await page.locator(".app-card:visible").count()) >= 37);
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
        "unlocked home page has no mobile overflow offline",
      );

      // Reloading /index.html offline AFTER unlock stays unlocked!
      await page.reload();
      assert.equal(await page.locator("#locked").count(), 0);
      assert.equal(await page.locator("#content").isVisible(), true);

      // Navigate to a sub-app offline, RELOAD, then tap "← Back" -> stays unlocked via sessionStorage
      await page.goto(hashSrv.url + "/baby_math/index.html");
      assert.match(await page.title(), /Number Playground/);
      await page.reload();
      await page.getByRole("link", { name: "All apps" }).click();
      await page.waitForSelector("#content:not([hidden])");
      assert.equal(await page.locator("#locked").count(), 0);
      assert.equal(await page.locator("#content").isVisible(), true);

      // Brand-new tab while offline starts LOCKED and unlocks offline!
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
      console.log("PASS offline password unlock, reload, unknown-path redirect, session persistence, and tab isolation");
    } finally {
      await unlockCtx.close();
      await hashSrv.close();
    }

    // =========================================================================
    // 2. TRULY OFFLINE (server killed & 0 network hits verified!) Full Site:
    //    All 33 apps, extensionless directory redirects, query-string URLs,
    //    Story Shelf, Word Bridge, Big Dictionary, CC-CEDICT, 10k Hanzi,
    //    Emoji font, First-Visit Camera OCR + English/Chinese dictionaries, Speech
    // =========================================================================
    const fullSrv = await startControlledServer();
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

      // Open ONLY /index.html while online — do NOT visit any sub-app!
      await page.goto(fullSrv.url + "/index.html");
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
        timeout: 15000,
      });

      await page.evaluate(() => BabyApps.offline.downloadAll({ persist: false }));
      const deadline = Date.now() + 60000;
      let statusOnline = null;
      while (Date.now() < deadline) {
        statusOnline = await page.evaluate(() => BabyApps.offline.getStatus());
        if (
          statusOnline.appReady &&
          statusOnline.cachedCore === statusOnline.totalCore &&
          statusOnline.totalData > 0 &&
          statusOnline.cachedData >= statusOnline.totalData &&
          !statusOnline.warming
        ) {
          break;
        }
        await page.waitForTimeout(200);
      }
      assert.equal(statusOnline.unlockReady, true);
      assert.equal(statusOnline.appReady, true);
      assert.equal(statusOnline.cachedCore, statusOnline.totalCore);
      assert.equal(statusOnline.cachedData, statusOnline.totalData);
      assert.equal(statusOnline.packs.books.cached, statusOnline.packs.books.total);
      assert.equal(statusOnline.packs.hanzi.cached, 100);
      assert.equal(statusOnline.packs.font.cached, 1);
      assert.equal(statusOnline.packs.mandarin.cached, 1);
      assert.equal(statusOnline.packs.audio.cached, 4);
      assert.equal(statusOnline.packs.ocr.cached, 4);
      assert.equal(statusOnline.packs.dictionary.cached, 6);
      assert.equal(statusOnline.packs.vocab.cached, 1);

      const cacheNames = await page.evaluate(() => caches.keys());
      assert.ok(cacheNames.includes("baby-apps-v37-release"));
      assert.ok(cacheNames.includes("baby-apps-data-v1"));

      // NOW CUT OFF THE SERVER COMPLETELY (not just setOffline, which doesn't block SW fetch in Chromium!)
      fullSrv.state.offline = true;
      await fullCtx.setOffline(true);

      // 2a. Verify emoji font & Noto emoji SVGs serve 200 OK from cache offline
      const fontOk = await page.evaluate(async () => {
        const res = await fetch("assets/vendor/emoji/noto-color-emoji.woff2");
        return res.ok && (await res.arrayBuffer()).byteLength > 1_000_000;
      });
      assert.equal(fontOk, true, "emoji font cached offline");
      for (const hex of ["1f9a3", "1f9a4", "1fabf", "1faa5"]) {
        const svgOk = await page.evaluate(async (h) => {
          const r = await fetch(`assets/emoji/${h}.svg`);
          const t = await r.text();
          return r.ok && t.includes("<svg");
        }, hex);
        assert.equal(svgOk, true, `assets/emoji/${hex}.svg cached offline`);
      }

      // 2b. Verify ALL 33 standalone baby_* apps load offline with zero errors
      for (const app of ALL_BABY_APPS) {
        await page.goto(fullSrv.url + "/" + app + "/index.html");
        const title = await page.title();
        assert.ok(title.includes("Baby Apps"), `${app} loaded offline (${title})`);
        const hasManifest = await page.evaluate(
          () => Boolean(document.querySelector('link[rel="manifest"]')),
        );
        assert.equal(hasManifest, true, `${app} has manifest link`);
      }
      console.log(`PASS all ${ALL_BABY_APPS.length} standalone apps load truly offline (0 server hits)`);

      // 2c. Verify extensionless directory URLs REDIRECT cleanly to trailing "/" & load full app!
      const failedDirReqs = [];
      const onDirFail = (r) => {
        if (r.failure()?.errorText !== "net::ERR_ABORTED") {
          failedDirReqs.push(`${r.failure()?.errorText || "fail"} ${r.url()}`);
        }
      };
      const onDirResp = (r) => {
        if (r.status() >= 400) failedDirReqs.push(`${r.status()} ${r.url()}`);
      };
      page.on("requestfailed", onDirFail);
      page.on("response", onDirResp);
      for (const [inputPath, expectedPath, expectedSearch] of [
        ["/baby_math", "/baby_math/", ""],
        ["/baby_reader", "/baby_reader/", ""],
        ["/baby_rl", "/baby_rl/", "?chapter=buddy-sandbox"],
        ["/play", "/play/", ""],
        ["/play?app=hanzi", "/play/", "?app=hanzi"],
      ]) {
        await page.goto(fullSrv.url + inputPath);
        const cur = new URL(page.url());
        assert.equal(cur.pathname, expectedPath, `${inputPath} redirected to ${expectedPath}`);
        assert.equal(cur.search, expectedSearch, `${inputPath} preserved search ${expectedSearch}`);
        assert.equal(
          await page.locator(".app-header").isVisible(),
          true,
          `${inputPath} rendered .app-header cleanly offline`,
        );
      }
      page.off("requestfailed", onDirFail);
      page.off("response", onDirResp);
      assert.deepEqual(failedDirReqs, [], `extensionless dir redirects had zero failed reqs: ${failedDirReqs}`);

      // Verify query-string & trailing-slash URLs offline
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
        await page.goto(fullSrv.url + u);
        assert.ok((await page.title()).includes("Baby Apps"), `edge URL works offline: ${u}`);
      }
      console.log("PASS extensionless directory redirects, query-string, and trailing-slash URLs truly offline");

      // 2d. Offline Settings dialog ("Grown-up corner") shows offline ready state & hides download button
      await page.goto(fullSrv.url + "/baby_math/index.html");
      await page.getByRole("button", { name: "Settings and help" }).click();
      await page.waitForFunction(() =>
        document.querySelector(".offline-setting [role=status]")?.textContent.includes("Offline"),
      );
      const offlineSettingsText = await page.locator(".offline-setting [role=status]").textContent();
      assert.match(offlineSettingsText, /Offline.*Ready offline/);
      assert.equal(await page.locator(".offline-setting button").isVisible(), false);
      await page.getByRole("button", { name: "Close settings" }).click();

      // 2e. Offline Story Shelf: illustrations + narrator offline voices + Markdown import without crypto.randomUUID
      await page.goto(fullSrv.url + "/baby_reader/index.html");
      await page.getByLabel("Language", { exact: true }).selectOption("en");
      await page.getByLabel("Story collection").selectOption("classics");
      await page.locator(".book-cover").first().click();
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

      // Narrator dropdown skips remote Google voices while offline; chineseSetting warns if only remote Cantonese exists
      await page.getByRole("button", { name: "Settings and help" }).click();
      const narratorOptions = await page
        .locator("#readerVoice option")
        .evaluateAll((opts) => opts.map((o) => o.textContent));
      assert.ok(narratorOptions.some((t) => t.includes("Samantha")));
      assert.ok(!narratorOptions.some((t) => t.includes("Google")));

      // Remove local Sinji leaving ONLY remote Google Cantonese voice -> chineseSetting must show guidance offline!
      await page.evaluate(() => {
        window.__voices = window.__voices.filter((v) => v.voiceURI !== "sinji");
        document.dispatchEvent(new Event("babyvoiceschanged"));
      });
      await page.locator("#chineseVoice").selectOption("cantonese");
      const cantoneseNote = await page.locator("#chineseVoice + p").textContent();
      assert.match(cantoneseNote, /Cantonese voice/i, "chineseSetting warns when only remote Cantonese voice exists offline");
      // Restore Sinji for later speech test
      await page.evaluate(() => {
        window.__voices.push({ lang: "zh-HK", name: "Sinji", voiceURI: "sinji", localService: true });
        document.dispatchEvent(new Event("babyvoiceschanged"));
      });
      await page.locator("#chineseVoice").selectOption("mandarin");
      await page.getByRole("button", { name: "Close settings" }).click();

      // Markdown import offline without crypto.randomUUID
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
      console.log("PASS offline Story Shelf illustrations, narrator/chineseSetting voices, and Markdown import");

      // 2f. Offline Big Dictionary & Word Bridge (never visited online!)
      await page.goto(fullSrv.url + "/baby_translate/index.html");
      await page.locator("#translationInput").fill("apple");
      await page.waitForTimeout(800);
      assert.equal(await page.locator("#result-fr").inputValue(), "pomme");
      assert.equal(await page.locator("#result-zh").inputValue(), "苹果");

      await page.locator("#translationInput").fill("the airplane is flying above clouds");
      await page.waitForTimeout(800);
      assert.match(await page.locator("#status").textContent(), /Big dictionary/i);
      await page.getByRole("button", { name: "Try online", exact: false }).click();
      await page.waitForFunction(() =>
        document.getElementById("status").textContent.toLowerCase().includes("offline"),
      );
      assert.doesNotMatch(await page.locator("#status").textContent(), /Failed to fetch/i);

      await page.locator(".extended-dictionary summary").click();
      await page.locator("#dictionaryLanguage").selectOption("fr");
      await page.getByRole("searchbox", { name: "Dictionary word" }).fill("démocratie");
      await page.getByRole("button", { name: "Look up", exact: false }).click();
      await page.waitForSelector(".dictionary-sense");
      assert.match(await page.locator(".dictionary-results").textContent(), /democracy/i);
      console.log("PASS offline Word Bridge, Big Dictionary, and friendly offline online-fallback error");

      // 2g. Offline Mandarin CC-CEDICT & 10,000 Hanzi stroke packs
      await page.goto(fullSrv.url + "/play/index.html?app=hanzi");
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

      // 2h. First-visit truly-offline Camera Explorer: noisy CC-CEDICT, English Big Dictionary, and real WASM OCR!
      await page.goto(fullSrv.url + "/baby_camera/index.html");
      // Chinese word with trailing OCR punctuation still matches 125k CC-CEDICT!
      await page.locator("#recognizedText").fill("图书馆！");
      await page.getByRole("button", { name: "Translate words" }).click();
      await page.waitForSelector(".translation-card");
      assert.match(await page.locator(".translation-card").first().textContent(), /library/i);

      // English word outside curated BabyVocabulary translates offline via Big Dictionary!
      await page.locator("#recognizedText").fill("photosynthesis");
      await page.getByRole("button", { name: "Translate words" }).click();
      await page.waitForSelector(".translation-card");
      assert.match(await page.locator("#status").textContent(), /offline dictionary/i);
      const camDictText = await page.locator(".translation-card").allTextContents();
      assert.ok(camDictText.some((t) => /photosynthèse|光合作用/i.test(t)), `Camera English offline dictionary matched: ${camDictText.join(" | ")}`);

      // Real WASM OCR truly offline!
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
      console.log("PASS first-visit truly-offline Camera Explorer WASM OCR, CC-CEDICT, and English Big Dictionary");

      // 2i. Offline 4-language speech: Word Emoji zh-CN/zh-HK words play bundled AudioContext audio
      //     (source: "audio" via babyspeechactive) while EN/FR use local natural voices, and unbundled
      //     Mandarin/Cantonese sentences fall back cleanly to local natural voices (tingting/sinji).
      await page.goto(fullSrv.url + "/baby_emoji/index.html");
      await page.waitForSelector(".picture-tile");
      await page.locator("#displayLanguage").selectOption("en");
      await page.evaluate(() => {
        window.__spoken.length = 0;
        window.__activeEvents = [];
        window.__onActive = (e) => {
          if (e.detail) window.__activeEvents.push(e.detail);
        };
        document.addEventListener("babyspeechactive", window.__onActive);
      });
      await page.getByRole("button", { name: "🔊 Listen", exact: true }).click();
      await page.waitForFunction(
        () =>
          window.__spoken.length === 2 &&
          window.__activeEvents.filter((e) => e.source === "audio").length === 2,
      );
      const offlineWordSpeech = await page.evaluate(() => {
        document.removeEventListener("babyspeechactive", window.__onActive);
        return {
          spoken: window.__spoken.slice(),
          active: window.__activeEvents.slice(),
        };
      });
      assert.deepEqual(
        offlineWordSpeech.spoken.map((s) => [s.lang, s.uri, s.local]),
        [
          ["en-CA", "samantha", true],
          ["fr-CA", "amelie", true],
        ],
      );
      assert.deepEqual(
        offlineWordSpeech.active
          .filter((e) => e.source === "audio")
          .map((e) => [e.lang, e.source]),
        [
          ["zh-CN", "audio"],
          ["zh-HK", "audio"],
        ],
      );

      // Unbundled Mandarin & Cantonese sentences offline fall back cleanly to local natural voices
      const offlineSentenceSpeech = await page.evaluate(async () => {
        window.__spoken.length = 0;
        const okZh = await BabyApps.speak("今天天气真好，我们一起去看星星。", "zh-CN");
        const okYue = await BabyApps.speak("今日天氣真好，我哋一齊去睇星星。", "zh-HK");
        return { okZh, okYue, spoken: window.__spoken.slice() };
      });
      assert.equal(offlineSentenceSpeech.okZh, true);
      assert.equal(offlineSentenceSpeech.okYue, true);
      assert.deepEqual(
        offlineSentenceSpeech.spoken.map((s) => [s.lang, s.uri, s.local]),
        [
          ["zh-CN", "tingting", true],
          ["zh-HK", "sinji", true],
        ],
      );

      // 2j. Offline 30x extended vocabulary in baby_emoji & baby_pictogram (0 server hits)
      for (const picApp of ["baby_emoji", "baby_pictogram"]) {
        await page.goto(`${fullSrv.url}/${picApp}/index.html`);
        await page.evaluate(() => BabyVocabulary.loadExtended());
        await page.waitForFunction(() => BabyVocabulary.words.length >= 19950, null, { timeout: 15000 });
        const extWord = await page.evaluate(() =>
          BabyVocabulary.words.find(
            (w, idx) =>
              idx >= 665 &&
              /^[a-z]{4,14}$/i.test(w.en) &&
              Boolean(w.fr && w.zh),
          ),
        );
        assert.ok(extWord, `${picApp}: found extended word offline`);
        await page.locator("#displayLanguage").selectOption("en");
        await page.getByRole("searchbox").fill(extWord.en);
        await page.getByRole("button", { name: "✨ Find", exact: true }).click();
        await page.waitForSelector(".tile-grid > button");
        await page.evaluate(() => {
          window.__spoken.length = 0;
          window.__activeEvents = [];
          window.__onExtActive = (e) => {
            if (e.detail) window.__activeEvents.push(e.detail);
          };
          document.addEventListener("babyspeechactive", window.__onExtActive);
        });
        await page.locator(".tile-grid > button").first().click();
        await page.waitForFunction(
          () =>
            window.__spoken.length +
              window.__activeEvents.filter((e) => e.source === "audio").length ===
            4,
          null,
          { timeout: 10000 },
        );
        const extSpeech = await page.evaluate(() => {
          document.removeEventListener("babyspeechactive", window.__onExtActive);
          return {
            audio: window.__activeEvents.filter((e) => e.source === "audio"),
            spoken: window.__spoken.slice(),
          };
        });
        const allLangs = new Set([
          ...extSpeech.spoken.map((s) => s.lang),
          ...extSpeech.audio.map((e) => e.lang),
        ]);
        assert.deepEqual(
          [...allLangs].sort(),
          ["en-CA", "fr-CA", "zh-CN", "zh-HK"],
          `${picApp}: offline extended word speaks all 4 languages`,
        );
        for (const s of extSpeech.spoken) {
          assert.equal(s.local, true, `${picApp}: offline synth uses local voice (${s.uri})`);
        }
      }

      // CRITICAL ASSERTION: ZERO app/asset/data requests reached the HTTP server while offline!
      // (Browser background SW update checks to /sw.js always bypass SW by spec.)
      const nonSwHits = fullSrv.state.hitsWhileOffline.filter((u) => u !== "/sw.js");
      assert.deepEqual(
        nonSwHits,
        [],
        `Expected 0 non-SW server hits while offline, got: ${nonSwHits.join(", ")}`,
      );
      console.log("PASS offline 4-language speech + VERIFIED 0 server hits across entire offline run");
    } finally {
      await fullCtx.close();
      await fullSrv.close();
    }

    // =========================================================================
    // 3. Subpath Deployment (/bbclaw/) End-to-End Offline
    // =========================================================================
    const subSrv = await startControlledServer({
      prefix: "/bbclaw",
      replaceAppHash: { real: realHash, test: testHash },
    });
    const subCtx = await browser.newContext({ viewport: { width: 1024, height: 768 } });
    try {
      const page = await subCtx.newPage();
      page.on("pageerror", (e) => errors.push(`subCtx: ${e.message}`));
      await page.goto(subSrv.url + "/");
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
        timeout: 15000,
      });

      // Cut off server completely!
      subSrv.state.offline = true;
      await subCtx.setOffline(true);

      // Unlock offline at /bbclaw/
      await page.reload();
      assert.equal(await page.locator("#locked").isVisible(), true);
      await page.keyboard.type(testPass);
      assert.equal(await page.locator("#content").isVisible(), true);

      // Query-string & extensionless dir redirects under /bbclaw/
      await page.goto(subSrv.url + "/baby_math");
      assert.equal(new URL(page.url()).pathname, "/bbclaw/baby_math/");
      assert.equal(await page.locator(".app-header").isVisible(), true);

      await page.goto(subSrv.url + "/play?app=hanzi");
      assert.equal(new URL(page.url()).pathname, "/bbclaw/play/");
      assert.equal(new URL(page.url()).search, "?app=hanzi");
      assert.equal(await page.locator(".app-header").isVisible(), true);

      await page.goto(subSrv.url + "/baby_circuits/index.html?chapter=mna-spice");
      assert.match(await page.title(), /Circuit Studio/);

      // ← Back returns to /bbclaw/index.html and stays unlocked!
      await page.getByRole("link", { name: "All apps" }).click();
      await page.waitForSelector("#content:not([hidden])");
      assert.equal(new URL(page.url()).pathname, "/bbclaw/index.html");

      // Unknown subpath URL redirects cleanly to /bbclaw/index.html!
      await page.goto(subSrv.url + "/missing/deep/page");
      assert.equal(new URL(page.url()).pathname, "/bbclaw/index.html");
      assert.equal(await page.locator("#content").isVisible(), true);

      // Verify ZERO core app-shell / navigation routes (besides the intentionally missing probe) hit the closed server!
      const coreHits = subSrv.state.hitsWhileOffline.filter(
        (u) =>
          u !== "/bbclaw/sw.js" &&
          u !== "/bbclaw/missing/deep/page" &&
          !u.startsWith("/bbclaw/assets/books/") &&
          !u.startsWith("/bbclaw/play/hanzi/") &&
          !u.startsWith("/bbclaw/assets/vendor/emoji/") &&
          !u.startsWith("/bbclaw/assets/mandarin/") &&
          !u.startsWith("/bbclaw/assets/audio/") &&
          !u.startsWith("/bbclaw/assets/vendor/ocr/") &&
          !u.startsWith("/bbclaw/assets/dictionary/"),
      );
      assert.deepEqual(
        coreHits,
        [],
        `Expected 0 core app-shell server hits under /bbclaw/ while offline, got: ${coreHits.join(", ")}`,
      );
      console.log("PASS subpath deployment (/bbclaw/) offline unlock, dir redirects, back nav, and fallback");
    } finally {
      await subCtx.close();
      await subSrv.close();
    }

    // =========================================================================
    // 4. Flaky-Network Partial CORE Install -> Honest Status -> Auto-Heal on Reconnect
    // =========================================================================
    const flakyFails = new Set(["/baby_math/index.html", "/baby_math/app.js", "/assets/home.js"]);
    const flakySrv = await startControlledServer({ failPaths: flakyFails });
    const flakyCtx = await browser.newContext({ viewport: { width: 1024, height: 768 } });
    try {
      const page = await flakyCtx.newPage();
      page.on("pageerror", (e) => errors.push(`flakyCtx: ${e.message}`));
      await page.goto(flakySrv.url + "/index.html");
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
        timeout: 15000,
      });

      const partialSt = await page.evaluate(() => BabyApps.offline.getStatus());
      assert.equal(partialSt.unlockReady, true, "unlock shell is ready");
      assert.equal(partialSt.appReady, false, "appReady is FALSE when CORE files are missing");
      assert.ok(partialSt.cachedCore < partialSt.totalCore, "missing CORE files accurately counted");
      const partialSummary = await page.evaluate((s) => BabyApps.offline.formatSummary(s), partialSt);
      assert.doesNotMatch(partialSummary, /Ready offline \(apps \+ all packs saved\)/);
      assert.match(partialSummary, /Unlock ready/);

      // Network recovers -> downloadAll() repairs missing CORE files too!
      flakyFails.clear();
      await page.evaluate(() => BabyApps.offline.downloadAll());
      const healDeadline = Date.now() + 30000;
      let healedSt;
      while (Date.now() < healDeadline) {
        healedSt = await page.evaluate(() => BabyApps.offline.getStatus());
        if (healedSt.appReady && healedSt.cachedCore === healedSt.totalCore) break;
        await page.waitForTimeout(200);
      }
      assert.equal(healedSt.appReady, true, "CORE auto-healed to appReady=true");
      assert.equal(healedSt.cachedCore, healedSt.totalCore, "all missing CORE files repaired");
      console.log("PASS flaky-network partial CORE install reports accurately and auto-heals");
    } finally {
      await flakyCtx.close();
      await flakySrv.close();
    }

    // =========================================================================
    // 5. Critical Unlock Shell Failure (503 on ./assets/app.js) During SW Update
    //    Aborts Install Cleanly WITHOUT Evicting Existing Active SW / Cache!
    // =========================================================================
    const failCritical = new Set();
    const abortSrv = await startControlledServer({ failPaths: failCritical });
    const abortCtx = await browser.newContext({ viewport: { width: 1024, height: 768 } });
    try {
      const page = await abortCtx.newPage();
      page.on("pageerror", (e) => errors.push(`abortCtx: ${e.message}`));
      await page.goto(abortSrv.url + "/index.html");
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
        timeout: 15000,
      });

      // Trigger a byte-different sw.js update while ./assets/app.js fails with 503
      abortSrv.state.swVersionComment = "update-test-2";
      failCritical.add("/assets/app.js");
      const updateOutcome = await page.evaluate(async () => {
        const reg = await navigator.serviceWorker.getRegistration();
        const prevActive = reg.active;
        let finalState = "none";
        const done = new Promise((resolve) => {
          const watch = (w) => {
            if (!w) return;
            finalState = w.state;
            if (w.state === "redundant" || w.state === "activated") return resolve();
            w.addEventListener("statechange", () => {
              finalState = w.state;
              if (w.state === "redundant" || w.state === "activated") resolve();
            });
          };
          reg.addEventListener("updatefound", () => watch(reg.installing), { once: true });
          setTimeout(resolve, 4000);
        });
        await reg.update();
        await done;
        return {
          finalState,
          sameActive: reg.active === prevActive,
          hasController: Boolean(navigator.serviceWorker.controller),
          hasWaiting: Boolean(reg.waiting),
        };
      });
      assert.equal(updateOutcome.finalState, "redundant", "failed SW update became redundant");
      assert.equal(updateOutcome.sameActive, true, "previous active SW preserved");
      assert.equal(updateOutcome.hasController, true, "existing SW controller still active");
      assert.equal(updateOutcome.hasWaiting, false, "failed update did not become waiting");

      // Cut off server -> old cached unlock page STILL works offline!
      abortSrv.state.offline = true;
      await abortCtx.setOffline(true);
      await page.reload();
      assert.equal(await page.locator("#locked").isVisible(), true);
      assert.equal(await page.evaluate(() => typeof window.BabyApps), "object");
      console.log("PASS critical-shell SW update failure aborts cleanly without evicting active SW");
    } finally {
      await abortCtx.close();
      await abortSrv.close();
    }

    // =========================================================================
    // 6. Mid-Warmup Drop + Reconnect Race Condition Completes 100% of Packs
    // =========================================================================
    let booksSeen = 0;
    let raceMode = "ok";
    const raceSrv = await startControlledServer({
      onRequest(p, req, res) {
        if (p.includes("/books/")) {
          if (raceMode === "fail_books") {
            req.socket.destroy();
            return true;
          }
          booksSeen++;
          if (booksSeen === 16) raceMode = "fail_books";
        }
        return false;
      },
    });
    const raceCtx = await browser.newContext({ viewport: { width: 1024, height: 768 } });
    try {
      const page = await raceCtx.newPage();
      page.on("pageerror", (e) => errors.push(`raceCtx: ${e.message}`));
      await page.goto(raceSrv.url + "/index.html");
      await page.waitForFunction(() => navigator.serviceWorker.controller !== null, null, {
        timeout: 15000,
      });
      await page.waitForTimeout(400);
      // Network recovers while warming may still be in flight -> fire online event!
      raceMode = "ok";
      await page.evaluate(() => window.dispatchEvent(new Event("online")));
      const raceDeadline = Date.now() + 60000;
      let raceSt;
      while (Date.now() < raceDeadline) {
        raceSt = await page.evaluate(() => BabyApps.offline.getStatus());
        if (!raceSt.warming && raceSt.cachedData >= raceSt.totalData && raceSt.totalData > 0) break;
        await page.waitForTimeout(250);
      }
      assert.equal(raceSt.cachedData, raceSt.totalData, "mid-warmup drop + reconnect reaches 100%");
      assert.equal(raceSt.packs.books.cached, raceSt.packs.books.total);
      assert.equal(raceSt.packs.hanzi.cached, 100);
      console.log("PASS mid-warmup drop + reconnect race resumes cleanly to 100%");
    } finally {
      await raceCtx.close();
      await raceSrv.close();
    }

    // =========================================================================
    // 7. Returning User SW Upgrade: deletes old baby-apps-v27-unlock, preserves DATA_CACHE
    // =========================================================================
    const upgradeCtx = await browser.newContext({ viewport: { width: 1024, height: 768 } });
    try {
      const page = await upgradeCtx.newPage();
      page.on("pageerror", (e) => errors.push(`upgradeCtx: ${e.message}`));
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
      assert.ok(afterUpgrade.keys.includes("baby-apps-v37-release"), "new app cache active");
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
