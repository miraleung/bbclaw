/* Black-box Playwright verification for Milestone M1a:
 * Word Emoji (baby_emoji/ & baby_pictogram/) 5 Grade 5-9 featured sentences,
 * carousel/pill scrolling, 4-language Chrome-first speech with sequential
 * token/character highlighting, Ubuntu 18.04 Firefox / missing-onboundary /
 * offline fallbacks, data-own-reading invariants, zero-scroll viewports,
 * >= 44x44px touch targets, and zero banned Unicode 13+ emojis.
 */
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require("playwright");

const base = process.env.BABY_APPS_URL || "http://127.0.0.1:8000";
const APPS = ["baby_emoji", "baby_pictogram"];
const BANNED_EMOJIS = ["🛝", "🪄", "🫀", "🪞", "🛞", "🫶", "🪨", "🪙", "🪜", "🪟", "🪣", "🫧"];
const TABLET_VIEWPORTS = [
  { width: 1024, height: 768 },
  { width: 800, height: 600 },
  { width: 1180, height: 820 },
  { width: 768, height: 1024 },
];

function createMockSpeechInitScript() {
  window.__defaultVoices = [
    { lang: "en-US", name: "Albert", voiceURI: "albert", localService: true },
    { lang: "en-US", name: "Samantha", voiceURI: "samantha", localService: true },
    { lang: "en-US", name: "Google US English", voiceURI: "google-en", localService: false },
    { lang: "fr-CA", name: "Amélie", voiceURI: "amelie", localService: true },
    { lang: "fr-FR", name: "Google français", voiceURI: "google-fr", localService: false },
    { lang: "zh-CN", name: "Flo (Chinese)", voiceURI: "flo-zh", localService: true },
    { lang: "zh-CN", name: "Tingting", voiceURI: "tingting", localService: true },
    { lang: "zh-CN", name: "Google 普通话（中国大陆）", voiceURI: "google-zh", localService: false },
    { lang: "zh-HK", name: "Sinji", voiceURI: "sinji", localService: true },
    { lang: "zh-HK", name: "Google 粵語（香港）", voiceURI: "google-yue", localService: false },
  ];
  window.testVoices = window.__defaultVoices.slice();
  window.__speechMode = "auto"; // "auto" | "manual" | "no-boundary"
  window.__spoken = [];
  window.__activeSpeech = [];
  window.__currentUtterance = null;
  window.__utteranceSeq = 0;

  document.addEventListener("babyspeechactive", (e) => {
    if (e.detail) window.__activeSpeech.push(e.detail);
  });

  window.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };

  Object.defineProperty(window, "speechSynthesis", {
    configurable: true,
    value: {
      getVoices: () => window.testVoices,
      addEventListener() {},
      removeEventListener() {},
      cancel() {
        window.__currentUtterance = null;
      },
      speak(u) {
        const id = ++window.__utteranceSeq;
        window.__spoken.push({
          id,
          text: u.text,
          lang: u.lang,
          uri: u.voice?.voiceURI || null,
          name: u.voice?.name || null,
          localService: u.voice?.localService ?? null,
        });
        const rec = { id, u, ended: false };
        window.__currentUtterance = rec;
        if (window.__speechMode === "manual") {
          setTimeout(() => {
            if (!rec.ended) u.onstart?.();
          }, 5);
        } else if (window.__speechMode === "no-boundary") {
          setTimeout(() => {
            if (!rec.ended) u.onstart?.();
          }, 5);
        } else {
          queueMicrotask(() => {
            if (rec.ended) return;
            u.onstart?.();
            rec.ended = true;
            if (window.__currentUtterance === rec) window.__currentUtterance = null;
            u.onend?.();
          });
        }
      },
    },
  });

  window.__fireBoundary = (charIndex) => {
    const rec = window.__currentUtterance;
    if (!rec || rec.ended) return false;
    rec.u.onboundary?.({ name: "word", charIndex });
    return true;
  };

  window.__finishUtterance = () => {
    const rec = window.__currentUtterance;
    if (!rec || rec.ended) return false;
    rec.ended = true;
    window.__currentUtterance = null;
    rec.u.onend?.();
    return true;
  };
}

const CHILD_SAFETY_BLOCKLIST = new Set([
  "bomb",
  "pistol",
  "dagger",
  "ricin",
  "poison",
  "prison",
  "jail",
  "menarche",
  "ovary",
  "fetus",
  "bra",
  "cholera",
  "plague",
  "rabies",
  "fraud",
  "murder",
  "suicide",
  "heroin",
  "cocaine",
  "porn",
  "penis",
  "vagina",
  "anus",
  "infanticide",
  "seminal",
  "mammary",
  "testosterone",
  "abattoir",
  "slaughterhouse",
]);
const ZH_SAFETY_BLOCKLIST = [
  "杀婴",
  "屠刀",
  "屠宰",
  "精囊",
  "乳腺",
  "睾",
  "圣战",
  "开门杀",
  "精神疾病",
  "疯牛病",
];
const GRAMMATICAL_AFFIXES = new Set(["ify", "ing", "ize", "ish"]);

async function checkStaticFiles() {
  for (const file of ["assets/picture-app.js", "assets/style.css", "assets/app.js"]) {
    const raw = fs.readFileSync(file, "utf8");
    for (const bad of BANNED_EMOJIS) {
      assert.ok(!raw.includes(bad), `${file} must not contain banned emoji ${bad}`);
    }
  }

  if (fs.existsSync("assets/vocabulary-extended.json")) {
    const extJson = JSON.parse(fs.readFileSync("assets/vocabulary-extended.json", "utf8"));
    const entries = extJson.entries || [];
    assert.ok(entries.length >= 19285, `vocabulary-extended.json entries >= 19285 (got ${entries.length})`);

    // 1 & 2: Pinyin non-empty with zero Hanzi, zero child-safety/affix leaks, zero known blind-pivot bugs
    for (const [catIdx, emoji, en, fr, zh, pinyin] of entries) {
      assert.ok(Number.isInteger(catIdx), `valid catIdx for ${en}`);
      assert.ok(emoji && en && fr && zh, `complete fields for ${en}`);
      assert.ok(
        typeof pinyin === "string" && pinyin.trim().length > 0 && !/[\u4e00-\u9fff]/.test(pinyin),
        `extended entry "${en}" (${zh}) must have non-empty pinyin without Hanzi (got "${pinyin}")`,
      );
      const lowEn = String(en).toLowerCase().trim();
      const tokens = lowEn.split(/[^a-z]+/).filter(Boolean);
      for (const tok of tokens) {
        assert.ok(!CHILD_SAFETY_BLOCKLIST.has(tok), `child-safety blocklist term "${tok}" in extended entry "${en}"`);
        assert.ok(!GRAMMATICAL_AFFIXES.has(tok), `grammatical affix "${tok}" in extended entry "${en}"`);
      }
      for (const badZh of ZH_SAFETY_BLOCKLIST) {
        assert.ok(!String(zh).includes(badZh), `child-safety Chinese blocklist term "${badZh}" in extended entry "${en}" (${zh})`);
      }
      assert.ok(!/^-?(ify|ing|ize|ish)-?$/i.test(lowEn), `grammatical affix entry "${en}" must be excluded`);
      assert.ok(!(lowEn === "drown" && zh === "核桃"), "must not contain blind-pivot mismatch drown -> 核桃");
      assert.ok(!(lowEn === "perform" && zh === "处决"), "must not contain blind-pivot mismatch perform -> 处决");
    }

    // 3: Bidirectional / direct sense verification spot-check against repo dictionaries
    const enZh = JSON.parse(fs.readFileSync("assets/dictionary/en-zh.json", "utf8"));
    const zhEn = JSON.parse(fs.readFileSync("assets/dictionary/zh-en.json", "utf8"));
    const enFr = JSON.parse(fs.readFileSync("assets/dictionary/en-fr.json", "utf8"));
    const frEn = JSON.parse(fs.readFileSync("assets/dictionary/fr-en.json", "utf8"));
    const cedict = JSON.parse(fs.readFileSync("assets/mandarin/words.json", "utf8"));

    const cedictBySimp = new Map();
    const simpToTrad = new Map();
    for (const [simp, trad, , gloss] of cedict) {
      if (!cedictBySimp.has(simp)) cedictBySimp.set(simp, []);
      cedictBySimp.get(simp).push(String(gloss || "").toLowerCase());
      if (!simpToTrad.has(simp)) simpToTrad.set(simp, new Set());
      simpToTrad.get(simp).add(trad);
    }

    const normQuote = (s) => String(s || "").replace(/[’‘`]/g, "'").toLowerCase();
    let spotChecked = 0;
    let unverifiedEnZh = [];
    for (let i = 0; i < entries.length; i += 20) {
      const [, , en, fr, zh] = entries[i];
      spotChecked++;
      const lowEn = normQuote(en);
      const lowFr = normQuote(fr);
      const zVariants = simpToTrad.get(zh) ? [zh, ...simpToTrad.get(zh)] : [zh];

      const enFrOk =
        (enFr[lowEn] && normQuote(JSON.stringify(enFr[lowEn])).includes(lowFr)) ||
        (frEn[lowFr] && normQuote(JSON.stringify(frEn[lowFr])).includes(lowEn));

      const enZhRaw = enZh[lowEn] ? JSON.stringify(enZh[lowEn]) : "";
      let enZhOk = Boolean(enZhRaw && zVariants.some((zv) => enZhRaw.includes(zv)));
      if (!enZhOk) {
        for (const zKey of zVariants) {
          if (zhEn[zKey] && normQuote(JSON.stringify(zhEn[zKey])).includes(lowEn)) {
            enZhOk = true;
            break;
          }
        }
      }
      if (!enZhOk && cedictBySimp.has(zh)) {
        enZhOk = cedictBySimp.get(zh).some((g) => normQuote(g).includes(lowEn));
      }
      if (!enFrOk || !enZhOk) {
        unverifiedEnZh.push({ en, fr, zh, enFrOk, enZhOk });
      }
    }
    assert.ok(spotChecked >= 900, `spot-checked >= 900 entries (checked ${spotChecked})`);
    assert.deepEqual(
      unverifiedEnZh.slice(0, 10),
      [],
      `all spot-checked extended entries must be sense-verified across EN<->FR and EN<->ZH (${unverifiedEnZh.length} mismatches)`,
    );
  }
}

async function readActiveSentenceState(page) {
  return page.evaluate(() => {
    const spotlight = document.querySelector(".sentence-spotlight");
    const activeCard =
      spotlight.querySelector('.sentence-card-btn[aria-current="true"]') ||
      spotlight;
    const tokens = [...activeCard.querySelectorAll(".sentence-token")].map((el) => ({
      text: el.textContent,
      start: el.getAttribute("data-start"),
      end: el.getAttribute("data-end"),
      spoken: el.classList.contains("is-spoken"),
      past: el.classList.contains("is-spoken-past"),
      ownReading: el.hasAttribute("data-own-reading"),
    }));
    const activePill = spotlight.querySelector(
      '.sentence-pill.is-active, .sentence-pill[aria-pressed="true"], .sentence-pill[aria-current="true"], button[aria-label^="Sentence "][aria-pressed="true"], button[aria-label^="Sentence "][aria-current="true"]',
    );
    const activeChip = spotlight.querySelector(
      '.sentence-lang-chip.is-active, .sentence-lang-chip[aria-pressed="true"], .sentence-lang-chip[aria-current="true"]',
    );
    return {
      spotlightText: spotlight.innerText,
      joinedTokens: tokens.map((t) => t.text).join(""),
      tokens,
      activePillLabel: activePill?.getAttribute("aria-label") || activePill?.textContent?.trim() || "",
      activeChipText: activeChip?.textContent?.trim() || "",
      activeChipLang: activeChip?.getAttribute("data-lang") || activeChip?.getAttribute("data-lang-code") || "",
    };
  });
}

async function checkLayoutAndTouchGeometry(page, appName) {
  for (const vp of TABLET_VIEWPORTS) {
    await page.setViewportSize(vp);
    const fit = await page.evaluate(() => ({
      sh: document.documentElement.scrollHeight,
      ih: window.innerHeight,
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
    }));
    assert.ok(
      fit.sh <= fit.ih + 2,
      `${appName} vertical zero-scroll failed at ${vp.width}x${vp.height}: scrollHeight=${fit.sh} > innerHeight=${fit.ih}`,
    );
    assert.ok(
      fit.sw <= fit.iw + 2,
      `${appName} horizontal zero-scroll failed at ${vp.width}x${vp.height}: scrollWidth=${fit.sw} > innerWidth=${fit.iw}`,
    );

    const touchIssues = await page.evaluate(() => {
      const bad = [];
      const spotlight = document.querySelector(".sentence-spotlight");
      if (!spotlight) return ["missing .sentence-spotlight"];
      for (const btn of spotlight.querySelectorAll("button, [role='button']")) {
        if (!btn.offsetParent) continue;
        const r = btn.getBoundingClientRect();
        if (r.width < 43.5 || r.height < 43.5) {
          bad.push({
            label: btn.getAttribute("aria-label") || btn.textContent.trim(),
            w: Math.round(r.width * 10) / 10,
            h: Math.round(r.height * 10) / 10,
          });
        }
      }
      return bad;
    });
    assert.deepEqual(
      touchIssues,
      [],
      `${appName} sentence controls must be >= 44x44px at ${vp.width}x${vp.height}: ${JSON.stringify(touchIssues)}`,
    );

    // Check .sentence-meta truncation & .sentence-pills clipping across all 5 sentences
    for (let n = 1; n <= 5; n++) {
      await page.locator(`.sentence-spotlight button[aria-label="Sentence ${n}"]`).click();
      const headerFit = await page.evaluate(() => {
        const meta = document.querySelector(".sentence-spotlight .sentence-meta");
        const pills = document.querySelector(".sentence-spotlight .sentence-pills");
        return {
          metaText: meta?.textContent?.trim() || "",
          metaSw: meta?.scrollWidth || 0,
          metaCw: meta?.clientWidth || 0,
          pillsSw: pills?.scrollWidth || 0,
          pillsCw: pills?.clientWidth || 0,
        };
      });
      assert.ok(
        headerFit.metaSw <= headerFit.metaCw + 1,
        `${appName} Sentence ${n} .sentence-meta truncated at ${vp.width}x${vp.height}: scrollWidth=${headerFit.metaSw} > clientWidth=${headerFit.metaCw} ("${headerFit.metaText}")`,
      );
      assert.ok(
        headerFit.pillsSw <= headerFit.pillsCw + 1,
        `${appName} Sentence ${n} .sentence-pills clipped at ${vp.width}x${vp.height}: scrollWidth=${headerFit.pillsSw} > clientWidth=${headerFit.pillsCw}`,
      );
    }
    await page.locator('.sentence-spotlight button[aria-label="Sentence 1"]').click();

    // Switch to Listen & find mode and verify zero-scroll before & after ▶ New round
    await page.getByRole("button", { name: "Listen & find" }).click();
    const listenBefore = await page.evaluate(() => ({
      sh: document.documentElement.scrollHeight,
      ih: window.innerHeight,
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
    }));
    assert.ok(
      listenBefore.sh <= listenBefore.ih + 2,
      `${appName} Listen & find vertical zero-scroll failed BEFORE New round at ${vp.width}x${vp.height}: scrollHeight=${listenBefore.sh} > innerHeight=${listenBefore.ih}`,
    );
    assert.ok(
      listenBefore.sw <= listenBefore.iw + 2,
      `${appName} Listen & find horizontal zero-scroll failed BEFORE New round at ${vp.width}x${vp.height}: scrollWidth=${listenBefore.sw} > innerWidth=${listenBefore.iw}`,
    );

    await page.getByRole("button", { name: "▶ New round" }).click();
    await page.waitForSelector(".quiz-choices button");
    const listenAfter = await page.evaluate(() => ({
      sh: document.documentElement.scrollHeight,
      ih: window.innerHeight,
      sw: document.documentElement.scrollWidth,
      iw: window.innerWidth,
    }));
    assert.ok(
      listenAfter.sh <= listenAfter.ih + 2,
      `${appName} Listen & find vertical zero-scroll failed AFTER New round at ${vp.width}x${vp.height}: scrollHeight=${listenAfter.sh} > innerHeight=${listenAfter.ih}`,
    );
    assert.ok(
      listenAfter.sw <= listenAfter.iw + 2,
      `${appName} Listen & find horizontal zero-scroll failed AFTER New round at ${vp.width}x${vp.height}: scrollWidth=${listenAfter.sw} > innerWidth=${listenAfter.iw}`,
    );
    await page.getByRole("button", { name: "🖼️ Browse Words" }).click();
  }

  await page.setViewportSize({ width: 390, height: 844 });
  const mobileFit = await page.evaluate(() => ({
    sw: document.documentElement.scrollWidth,
    iw: window.innerWidth,
  }));
  assert.ok(
    mobileFit.sw <= mobileFit.iw + 2,
    `${appName} mobile horizontal overflow at 390x844: scrollWidth=${mobileFit.sw} > innerWidth=${mobileFit.iw}`,
  );
  await page.setViewportSize({ width: 1024, height: 768 });
}

async function verifyApp(context, page, appName) {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto(`${base}/${appName}/index.html`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".sentence-spotlight");
  await page.waitForSelector(".tile-grid > button");

  // 1. Existing layout invariants & Sentence #1 displayed by default
  const counts = await page.evaluate(() => ({
    heroLangPills: document.querySelectorAll(".picture-hero .lang-pill").length,
    tileButtons: document.querySelectorAll(".tile-grid > button").length,
    sentencePills: document.querySelectorAll('.sentence-spotlight button[aria-label^="Sentence "]').length,
    carouselCount: document.querySelectorAll(".sentence-carousel").length,
  }));
  assert.equal(counts.heroLangPills, 4, `${appName}: .picture-hero .lang-pill count must remain 4`);
  assert.equal(counts.tileButtons, 6, `${appName}: .tile-grid > button count must remain 6`);
  assert.equal(counts.sentencePills, 5, `${appName}: must have 5 numbered sentence pills`);
  assert.equal(counts.carouselCount, 1, `${appName}: must have .sentence-carousel`);

  const initial = await readActiveSentenceState(page);
  assert.match(initial.activePillLabel, /Sentence 1\b|^1$/i, `${appName}: Sentence 1 active by default`);
  assert.match(initial.spotlightText, /Grade\s*[5-9]/i, `${appName}: displays Grade 5-9 badge/label`);
  assert.ok(initial.tokens.length >= 4, `${appName}: Sentence 1 renders tokenized words`);

  // Check zero banned Unicode 13+ emojis in DOM
  const bodyHtml = await page.evaluate(() => document.body.innerHTML);
  for (const bad of BANNED_EMOJIS) {
    assert.ok(!bodyHtml.includes(bad), `${appName} DOM must not contain banned emoji ${bad}`);
  }

  // 2. Navigating & scrolling cleanly through all 5 distinct sentences
  const seenByNext = [initial.joinedTokens];
  const nextBtn = page.locator('.sentence-spotlight button[aria-label*="Next" i]').first();
  const prevBtn = page.locator('.sentence-spotlight button[aria-label*="Prev" i]').first();
  for (let i = 1; i < 5; i++) {
    await nextBtn.click();
    await page.waitForTimeout(40);
    const st = await readActiveSentenceState(page);
    assert.match(
      st.activePillLabel,
      new RegExp(`Sentence ${i + 1}\\b|^${i + 1}$`, "i"),
      `${appName}: Next -> Sentence ${i + 1}`,
    );
    seenByNext.push(st.joinedTokens);
  }
  assert.equal(new Set(seenByNext).size, 5, `${appName}: all 5 sentences via Next are distinct`);

  await prevBtn.click();
  await page.waitForTimeout(40);
  const afterPrev = await readActiveSentenceState(page);
  assert.equal(afterPrev.joinedTokens, seenByNext[3], `${appName}: Prev steps back to Sentence 4`);

  // Click numbered pills 1..5
  const seenByPills = [];
  for (let n = 1; n <= 5; n++) {
    await page.locator(`.sentence-spotlight button[aria-label="Sentence ${n}"]`).click();
    await page.waitForTimeout(40);
    const st = await readActiveSentenceState(page);
    seenByPills.push(st.joinedTokens);
  }
  assert.deepEqual(seenByPills, seenByNext, `${appName}: numbered pills 1..5 match all 5 sentences`);

  // Carousel scroll / wheel navigation back and forth cleanly
  const carouselScrolled = await page.evaluate(async () => {
    const c = document.querySelector(".sentence-carousel");
    if (!c) return { ok: false, reason: "no carousel" };
    const before = c.scrollLeft;
    c.scrollBy({ left: Math.max(200, c.clientWidth), behavior: "instant" });
    c.dispatchEvent(new Event("scroll"));
    c.dispatchEvent(new WheelEvent("wheel", { deltaY: 120, deltaX: 120, bubbles: true }));
    await new Promise((r) => setTimeout(r, 80));
    const after = c.scrollLeft;
    return { ok: true, scrollWidth: c.scrollWidth, clientWidth: c.clientWidth, before, after };
  });
  assert.ok(carouselScrolled.ok, `${appName}: .sentence-carousel scroll/wheel handled`);

  // Reset to Sentence 1
  await page.locator('.sentence-spotlight button[aria-label="Sentence 1"]').click();
  await page.waitForTimeout(40);

  // 3. Tapping sentence card speaks 4 languages (en-CA, fr-CA, zh-CN, zh-HK) with Chrome/Google voices
  //    and highlights .sentence-token.is-spoken sequentially via onboundary (charIndex)
  await page.evaluate(() => {
    window.testVoices = window.__defaultVoices.slice();
    window.__speechMode = "manual";
    window.__spoken.length = 0;
    window.__activeSpeech.length = 0;
  });

  const speakCard = page.locator('.sentence-spotlight .sentence-card-btn[aria-current="true"]');
  await speakCard.click();

  const expectedOrder = [
    { lang: "en-CA", uri: "google-en", chipMatch: /EN|English/i, isCjk: false },
    { lang: "fr-CA", uri: "google-fr", chipMatch: /FR|Français/i, isCjk: false },
    { lang: "zh-CN", uri: "google-zh", chipMatch: /普通话/, isCjk: true },
    { lang: "zh-HK", uri: "google-yue", chipMatch: /粵語/, isCjk: true },
  ];

  for (let step = 0; step < expectedOrder.length; step++) {
    const exp = expectedOrder[step];
    await page.waitForFunction((n) => window.__spoken.length >= n && window.__currentUtterance, step + 1);
    await page.waitForTimeout(30); // let onstart + DOM switch run

    const spokenEntry = await page.evaluate((i) => window.__spoken[i], step);
    assert.equal(spokenEntry.lang, exp.lang, `${appName}: step ${step} lang`);
    assert.equal(spokenEntry.uri, exp.uri, `${appName}: step ${step} selects Chrome/Google voice online`);

    const stateOnStart = await readActiveSentenceState(page);
    assert.match(
      stateOnStart.activeChipText,
      exp.chipMatch,
      `${appName}: step ${step} switches active language chip to ${exp.lang}`,
    );
    assert.ok(stateOnStart.tokens.length >= 4, `${appName}: step ${step} displays >= 4 tokens`);

    if (exp.isCjk) {
      const rubyCount = await page.locator(".sentence-spotlight ruby, .sentence-spotlight [data-reading]").count();
      assert.equal(rubyCount, 0, `${appName}: zero <ruby> injected in sentence spotlight during ${exp.lang}`);
      const tokensWithOwnReading = stateOnStart.tokens.filter((t) => t.ownReading).length;
      const chipOwnReading = await page.evaluate((txt) => {
        const chips = [...document.querySelectorAll(".sentence-spotlight .sentence-lang-chip")];
        const match = chips.find((c) => c.textContent.includes(txt));
        return Boolean(match && match.hasAttribute("data-own-reading"));
      }, exp.lang === "zh-CN" ? "普通话" : "粵語");
      assert.ok(chipOwnReading, `${appName}: ${exp.lang} chip has data-own-reading`);
      assert.ok(
        tokensWithOwnReading === stateOnStart.tokens.length ||
          (await page.locator(".sentence-spotlight [data-own-reading] .sentence-token").count()) >= stateOnStart.tokens.length,
        `${appName}: ${exp.lang} tokens carry or reside inside data-own-reading`,
      );
    }

    // Fire onboundary at 1st and 3rd non-whitespace/punctuation tokens using their data-start or index
    const boundaryTargets = await page.evaluate(() => {
      const activeCard = document.querySelector('.sentence-spotlight .sentence-card-btn[aria-current="true"]');
      const toks = [...activeCard.querySelectorAll(".sentence-token")];
      const candidates = toks
        .map((el, idx) => ({
          idx,
          text: el.textContent,
          start: Number(el.getAttribute("data-start")),
        }))
        .filter((t) => /[\p{L}\p{N}\p{Script=Han}]/u.test(t.text));
      const picks = [candidates[0], candidates[Math.min(2, candidates.length - 1)]];
      return picks.map((p, k) => ({
        idx: p.idx,
        text: p.text,
        charIndex: Number.isFinite(p.start) ? p.start : k * 3,
      }));
    });

    for (const target of boundaryTargets) {
      await page.evaluate((ci) => window.__fireBoundary(ci), target.charIndex);
      await page.waitForTimeout(20);
      const afterBoundary = await readActiveSentenceState(page);
      const spokenTokens = afterBoundary.tokens.filter((t) => t.spoken);
      assert.ok(
        spokenTokens.length >= 1,
        `${appName} (${exp.lang}): .sentence-token.is-spoken highlighted on charIndex=${target.charIndex}`,
      );
      assert.ok(
        afterBoundary.tokens[target.idx]?.spoken,
        `${appName} (${exp.lang}): token #${target.idx} ("${target.text}") marked .is-spoken`,
      );
    }

    await page.evaluate(() => window.__finishUtterance());
    await page.waitForTimeout(30);
  }

  // Individual .sentence-lang-chip tap speaks single language and switches tokens
  await page.evaluate(() => {
    window.__speechMode = "auto";
    window.__spoken.length = 0;
  });
  await page.locator(".sentence-spotlight .sentence-lang-chip", { hasText: "普通话" }).click();
  await page.waitForFunction(() => window.__spoken.length === 1);
  const singleZh = await page.evaluate(() => window.__spoken[0]);
  assert.equal(singleZh.lang, "zh-CN", `${appName}: tapping 普通话 chip speaks zh-CN`);
  const zhState = await readActiveSentenceState(page);
  assert.match(zhState.joinedTokens, /[\p{Script=Han}]/u, `${appName}: tapping 普通话 chip displays Chinese tokens`);

  // 4a. Missing onboundary fallback (Ubuntu 18.04 Firefox): rate-calibrated timer highlights progressively
  await page.locator(".sentence-spotlight .sentence-lang-chip", { hasText: /EN|English/i }).click();
  await page.waitForFunction(() => window.__spoken.length >= 2);
  await page.evaluate(() => {
    window.__speechMode = "no-boundary";
    window.__spoken.length = 0;
  });
  await page.locator(".sentence-spotlight .sentence-lang-chip", { hasText: /EN|English/i }).click();
  await page.waitForFunction(() => window.__spoken.length === 1 && window.__currentUtterance);
  await page.waitForTimeout(140);
  const mid1 = await page.evaluate(() =>
    [...document.querySelectorAll('.sentence-spotlight .sentence-card-btn[aria-current="true"] .sentence-token')].findIndex((el) =>
      el.classList.contains("is-spoken"),
    ),
  );
  await page.waitForTimeout(550);
  const mid2 = await page.evaluate(() =>
    [...document.querySelectorAll('.sentence-spotlight .sentence-card-btn[aria-current="true"] .sentence-token')].findIndex((el) =>
      el.classList.contains("is-spoken"),
    ),
  );
  assert.ok(mid1 >= 0, `${appName}: fallback timer highlights a token when onboundary never fires`);
  assert.ok(mid2 > mid1, `${appName}: fallback timer advances highlight (${mid1} -> ${mid2}) without onboundary`);
  await page.evaluate(() => window.__finishUtterance());
  await page.waitForTimeout(30);

  // 4b. Offline Ubuntu 18.04 Firefox: eSpeak / speechd robotic voices skipped without hanging
  await context.setOffline(true);
  await page.evaluate(() => {
    window.__speechMode = "auto";
    window.__spoken.length = 0;
    window.testVoices = [
      { lang: "en-US", name: "Samantha", voiceURI: "samantha", localService: true },
      { lang: "fr-CA", name: "Amélie", voiceURI: "amelie", localService: true },
      { lang: "en-US", name: "Google US English", voiceURI: "google-en", localService: false },
      { lang: "zh-CN", name: "Chinese (Mandarin)", voiceURI: "urn:moz-tts:speechd:Chinese%20(Mandarin)?zh", localService: true },
      { lang: "zh-HK", name: "espeak Cantonese", voiceURI: "espeak-yue", localService: true },
      { lang: "zh-CN", name: "Google 普通话（中国大陆）", voiceURI: "google-zh", localService: false },
    ];
  });
  await speakCard.click();
  await page.waitForFunction(() => window.__spoken.length >= 2, null, { timeout: 5000 });
  await page.waitForTimeout(250);
  const offlineSpoken = await page.evaluate(() => window.__spoken);
  assert.deepEqual(
    offlineSpoken.map((s) => [s.lang, s.uri]),
    [
      ["en-CA", "samantha"],
      ["fr-CA", "amelie"],
    ],
    `${appName}: offline skips remote Google and robotic speechd/espeak Chinese voices cleanly`,
  );
  const statusText = (await page.locator("#status").innerText()).trim();
  assert.ok(statusText.length > 0 && !/\bNaN\b|\bundefined\b/.test(statusText), `${appName}: clean status offline: ${statusText}`);
  await context.setOffline(false);

  // 5. M1b 30x Vocabulary Expansion (>= 19,950 words, core-first, fast EN/FR/ZH/Pinyin search, 4-lang speech)
  await page.evaluate(() => {
    window.testVoices = window.__defaultVoices.slice();
    window.__speechMode = "auto";
    window.__spoken.length = 0;
    window.__activeSpeech.length = 0;
  });
  await page.evaluate(() => BabyVocabulary.loadExtended());
  await page.waitForFunction(() => BabyVocabulary.words.length >= 19950, null, { timeout: 15000 });

  const vocabAudit = await page.evaluate(
    ({ banned, safetyTerms, zhSafetyTerms, affixTerms }) => {
      const words = BabyVocabulary.words;
      const extendedWords = words.slice(665);
      const bannedHit = extendedWords.find((w) =>
        banned.some((b) => (w.emoji || "").includes(b) || (w.en || "").includes(b)),
      );
      const badPinyin = extendedWords.find(
        (w) => !w.pinyin || !String(w.pinyin).trim() || /[\u4e00-\u9fff]/.test(w.pinyin),
      );
      const safetyHit = extendedWords.find((w) => {
        const low = String(w.en || "").toLowerCase().trim();
        const toks = low.split(/[^a-z]+/).filter(Boolean);
        return (
          toks.some((t) => safetyTerms.includes(t) || affixTerms.includes(t)) ||
          /^-?(ify|ing|ize|ish)-?$/i.test(low) ||
          zhSafetyTerms.some((badZh) => String(w.zh || "").includes(badZh))
        );
      });
      const blindPivotHit = extendedWords.find(
        (w) =>
          (w.en?.toLowerCase() === "drown" && w.zh === "核桃") ||
          (w.en?.toLowerCase() === "perform" && w.zh === "处决"),
      );
      const malformed = words.find((w) => !w.en || !w.fr || !w.zh || !w.emoji || !w.category);
      const ext = words.find(
        (w, idx) =>
          idx >= 665 &&
          /^[a-z]{4,14}$/i.test(w.en) &&
          /^[a-zÀ-ÖØ-öø-ÿ' -]{3,20}$/i.test(w.fr) &&
          /^[\p{Script=Han}]{1,6}$/u.test(w.zh) &&
          Boolean(w.pinyin || BabyVocabulary.pinyin(w.zh)),
      );
      const extPy = ext ? (ext.pinyin || BabyVocabulary.pinyin(ext.zh)) : "";
      const tEn0 = performance.now();
      const resEn = ext ? BabyVocabulary.lookup(ext.en) : [];
      const dtEn = performance.now() - tEn0;

      const tFr0 = performance.now();
      const resFr = ext ? BabyVocabulary.lookup(ext.fr) : [];
      const dtFr = performance.now() - tFr0;

      const tZh0 = performance.now();
      const resZh = ext ? BabyVocabulary.lookup(ext.zh) : [];
      const dtZh = performance.now() - tZh0;

      const tPy0 = performance.now();
      const resPy = extPy ? BabyVocabulary.lookupPinyin(extPy) : [];
      const dtPy = performance.now() - tPy0;

      return {
        total: words.length,
        firstEn: words[0]?.en,
        lionLookup: BabyVocabulary.lookup("lion")[0]?.en,
        bannedHit: bannedHit ? bannedHit.en : null,
        badPinyin: badPinyin ? `${badPinyin.en}:${badPinyin.pinyin}` : null,
        safetyHit: safetyHit ? safetyHit.en : null,
        blindPivotHit: blindPivotHit ? `${blindPivotHit.en}->${blindPivotHit.zh}` : null,
        malformed: malformed ? malformed.en : null,
        ext: ext ? { en: ext.en, fr: ext.fr, zh: ext.zh, pinyin: extPy } : null,
        dtEn,
        dtFr,
        dtZh,
        dtPy,
        foundEn: resEn.some((w) => w.en === ext?.en),
        foundFr: resFr.some((w) => w.fr === ext?.fr),
        foundZh: resZh.some((w) => w.zh === ext?.zh),
        foundPy: resPy.some((w) => w.zh === ext?.zh),
      };
    },
    {
      banned: BANNED_EMOJIS,
      safetyTerms: [...CHILD_SAFETY_BLOCKLIST],
      zhSafetyTerms: ZH_SAFETY_BLOCKLIST,
      affixTerms: [...GRAMMATICAL_AFFIXES],
    },
  );

  assert.ok(vocabAudit.total >= 19950, `${appName}: BabyVocabulary.words.length >= 19950 (got ${vocabAudit.total})`);
  assert.equal(vocabAudit.firstEn, "beaver", `${appName}: core-first index 0 preserved ("beaver")`);
  assert.equal(vocabAudit.lionLookup, "lion", `${appName}: core-first lookup("lion")[0] preserved`);
  assert.equal(vocabAudit.bannedHit, null, `${appName}: zero banned Unicode 13+ emojis across extended vocabulary`);
  assert.equal(vocabAudit.badPinyin, null, `${appName}: zero missing or Hanzi-containing pinyin in extended vocabulary`);
  assert.equal(vocabAudit.safetyHit, null, `${appName}: zero child-safety/affix terms in extended vocabulary`);
  assert.equal(vocabAudit.blindPivotHit, null, `${appName}: zero blind-pivot mismatches in extended vocabulary`);
  assert.equal(vocabAudit.malformed, null, `${appName}: all ${vocabAudit.total} words have complete fields`);
  assert.ok(vocabAudit.ext, `${appName}: found extended trilingual word at index >= 665`);
  assert.ok(vocabAudit.foundEn && vocabAudit.foundFr && vocabAudit.foundZh && vocabAudit.foundPy, `${appName}: extended lookup matched across EN/FR/ZH/Pinyin: ${JSON.stringify(vocabAudit)}`);
  for (const [k, ms] of [["EN", vocabAudit.dtEn], ["FR", vocabAudit.dtFr], ["ZH", vocabAudit.dtZh], ["Pinyin", vocabAudit.dtPy]]) {
    assert.ok(ms < 50, `${appName}: ${k} lookup took ${ms.toFixed(2)}ms (< 50ms)`);
  }

  if (appName === "baby_emoji") {
    await page.getByRole("button", { name: "Z", exact: true }).click();
    assert.equal(await page.locator(".word-display").textContent(), "zebra", `${appName}: letter Z still picks core-first "zebra"`);
  }

  // Live UI search of extended word (< 50ms) + 4-language speech + data-own-reading check
  const searchBox = page.getByRole("searchbox");
  await searchBox.fill(vocabAudit.ext.en);
  const uiSearchMs = await page.evaluate(() => {
    const t0 = performance.now();
    document.querySelector('form.picture-search button[type="submit"]')?.click();
    return performance.now() - t0;
  });
  assert.ok(uiSearchMs < 50, `${appName}: UI extended search took ${uiSearchMs.toFixed(2)}ms (< 50ms)`);
  await page.waitForSelector(".tile-grid > button");
  const tileCount = await page.locator(".tile-grid > button").count();
  assert.ok(tileCount >= 1 && tileCount <= 6, `${appName}: search renders 1..6 tiles (got ${tileCount})`);

  await page.evaluate(() => {
    window.__spoken.length = 0;
    window.__activeSpeech.length = 0;
  });
  await page.locator(".tile-grid > button").first().click();
  await page.waitForFunction(() => window.__activeSpeech.length === 4, null, { timeout: 5000 });
  assert.deepEqual(
    await page.evaluate(() => window.__activeSpeech.map((s) => s.lang)),
    ["en-CA", "fr-CA", "zh-CN", "zh-HK"],
    `${appName}: extended word speaks all 4 languages`,
  );
  for (const code of ["zh", "yue"]) {
    const pill = page.locator(`.picture-hero .lang-pill[data-lang-code="${code}"]`);
    assert.equal(await pill.evaluate((el) => el.hasAttribute("data-own-reading")), true, `${appName}: ${code} pill has data-own-reading`);
    assert.equal(await pill.locator("ruby, [data-reading]").count(), 0, `${appName}: ${code} pill has no ruby injected`);
  }

  // Reset search so browse grid returns to default 6 tiles before responsive geometry checks
  await searchBox.fill("");
  await page.locator('form.picture-search button[type="submit"]').click();
  await page.waitForFunction(() => document.querySelectorAll(".tile-grid > button").length === 6);

  // 6. Responsive zero-scroll & >= 44x44px touch targets across all viewports (with 20,000+ vocab loaded)
  await checkLayoutAndTouchGeometry(page, appName);
}

(async () => {
  await checkStaticFiles();
  const browser = await chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      serviceWorkers: "block",
    });
    await context.addInitScript(createMockSpeechInitScript);
    const page = await context.newPage();
    const pageErrors = [];
    const consoleErrors = [];
    page.on("pageerror", (e) => pageErrors.push(`${page.url()}: ${e.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(`${page.url()}: ${msg.text()}`);
    });

    for (const appName of APPS) {
      await verifyApp(context, page, appName);
    }

    // Missing window.speechSynthesis safety check (Ubuntu 18.04 Firefox without speechd)
    const noSynthCtx = await browser.newContext({
      viewport: { width: 1024, height: 768 },
      serviceWorkers: "block",
    });
    await noSynthCtx.addInitScript(() => {
      delete window.speechSynthesis;
      delete window.SpeechSynthesisUtterance;
    });
    const noSynthPage = await noSynthCtx.newPage();
    noSynthPage.on("pageerror", (e) => pageErrors.push(`${noSynthPage.url()}: ${e.message}`));
    noSynthPage.on("console", (msg) => {
      if (msg.type() === "error") consoleErrors.push(`${noSynthPage.url()}: ${msg.text()}`);
    });
    await noSynthPage.goto(`${base}/baby_emoji/index.html`, { waitUntil: "domcontentloaded" });
    await noSynthPage.waitForSelector(".sentence-spotlight");
    await noSynthPage.locator('.sentence-spotlight .sentence-card-btn[aria-current="true"]').click();
    await noSynthPage.waitForTimeout(200);
    await noSynthCtx.close();

    assert.deepEqual(pageErrors, [], `Zero pageerror expected: ${JSON.stringify(pageErrors)}`);
    assert.deepEqual(consoleErrors, [], `Zero console.error expected: ${JSON.stringify(consoleErrors)}`);
    console.log("PASS Word Emoji & Picture Words: 5 Grade 5-9 sentences, scroll/pager, 4-language highlighted speech, Firefox/offline fallbacks, and zero-scroll/touch checks");
  } finally {
    await browser.close();
  }
})();
