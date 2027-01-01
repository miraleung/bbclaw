/* Shared browser-only helpers; speech is queued and never cancels a previous word. */
window.BabyApps = (() => {
  const synth = window.speechSynthesis;
  const appScriptSrc =
    document.currentScript?.src ||
    document.querySelector('script[src*="assets/app.js"]')?.src ||
    location.href;
  const rootUrl = new URL("../", appScriptSrc);
  const tasks = [];
  let running = false,
    active = null,
    generation = 0;
  const save = (key, value) => {
    try {
      localStorage.setItem("babyApps_" + key, JSON.stringify(value));
    } catch {}
  };
  const load = (key, fallback = null) => {
    try {
      return JSON.parse(localStorage.getItem("babyApps_" + key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const readSession = (key) => {
    try {
      return sessionStorage.getItem("babyApps_" + key);
    } catch {
      return null;
    }
  };
  const writeSession = (key, value) => {
    try {
      sessionStorage.setItem("babyApps_" + key, value);
    } catch {}
  };
  // Ensure PWA manifest and icons are linked from every sub-app too.
  try {
    const head = document.head;
    if (head) {
      if (!head.querySelector('link[rel="manifest"]')) {
        const m = document.createElement("link");
        m.rel = "manifest";
        m.href = new URL("manifest.webmanifest", rootUrl).href;
        head.append(m);
      }
      if (!head.querySelector('link[rel="icon"]')) {
        const icon = document.createElement("link");
        icon.rel = "icon";
        icon.type = "image/svg+xml";
        icon.href = new URL("assets/icon.svg", rootUrl).href;
        head.append(icon);
      }
      if (!head.querySelector('link[rel="apple-touch-icon"]')) {
        const touch = document.createElement("link");
        touch.rel = "apple-touch-icon";
        touch.href = new URL("assets/icon-192.png", rootUrl).href;
        head.append(touch);
      }
    }
  } catch {}
  const getVoices = () => synth?.getVoices() || [];
  const localeTag = (lang) =>
    String(lang || "")
      .replaceAll("_", "-")
      .toLowerCase();
  const isCantonese = (tag) =>
    /^(?:yue|zhy|zh-(?:yue|(?:han[st]-)?(?:hk|mo)))(?:-|$)/.test(tag);
  const isCantoneseVoice = (voice) =>
    isCantonese(localeTag(voice.lang)) ||
    /cantonese|sin-?ji|善怡|hiumaan|hiugaa?i|wanlung|tracy|danny|[粵粤][語语]|廣東話|广东话/i.test(
      voice.name || "",
    );
  const isNonMandarinChinese = (tag) =>
    /^(?:cmn|zh)-latn(?:-|$)/.test(tag) ||
    /^zh-(?:wuu|nan|min|hak|gan|hsn)(?:-|$)/.test(tag);
  const isMandarinTag = (tag) =>
    /^(?:zh|cmn)(?:-|$)/.test(tag) &&
    !isCantonese(tag) &&
    !isNonMandarinChinese(tag);
  const noveltyVoice =
    /^(?:eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|espeak)\b|(?:^|[\s(（])(?:埃迪|弗洛|奶奶|爷爷|里德|洛克|桑迪|雪莱|艾迪|芙蘿|祖母|祖父|洛可|珊蒂|雪莉)(?=$|[\s)）(（])|\b(?:eloquence|espeak|novelty|festival|flite|mbrola|ekho|pico)\b/i;
  const naturalChineseEngine =
    /\b(?:google|chrome\s*os|chromeos|ting(?:-?ting)?|mei(?:-?jia)?|sin-?ji|xiao\w*|yun\w*|hui(?:-?hui)?|yao(?:-?yao)?|kang(?:-?kang)?|yu-?shu|li-?li|li-?mu|shanshan|lanlan|huayan|tracy|danny|hiumaan|hiugaa?i|wanlung|siri|piper|neural|natural|premium|enhanced|microsoft|apple|android|samsung)\b|\b(?:cmn-cn-x-|cmn-tw-x-|zh-cn-x-|zh-hk-x-|zh-tw-x-|yue-hk-x-)|婷婷|美佳|善怡|普通话|普通話|中文|國語|国语|粵語|粤语|廣東話|广东话/i;
  function isLowQualityVoice(voice) {
    if (!voice) return false;
    const name = String(voice.name || "").trim();
    const uri = String(voice.voiceURI || "").trim();
    const label = name + " " + uri;
    const tag = localeTag(voice.lang);
    if (
      noveltyVoice.test(name) ||
      /\b(?:eloquence|espeak|novelty|festival|flite|mbrola|ekho|pico)\b/i.test(
        label,
      )
    )
      return true;
    if (
      /^chinese(?:\s*[,(]|$)/i.test(name) &&
      !naturalChineseEngine.test(label)
    )
      return true;
    if (
      voice.localService !== undefined &&
      /^(?:mandarin|cantonese|cmn|zh|yue|zhy)(?:[+\s_-]|$)/i.test(name) &&
      !naturalChineseEngine.test(label)
    )
      return true;
    if (isNonMandarinChinese(tag)) return true;
    if (
      /^urn:moz-tts:speechd:/i.test(uri) &&
      (isMandarinTag(tag) ||
        isCantonese(tag) ||
        isCantoneseVoice(voice) ||
        isNonMandarinChinese(tag)) &&
      !naturalChineseEngine.test(label)
    )
      return true;
    if (
      voice.localService === true &&
      (isMandarinTag(tag) || isCantonese(tag) || isNonMandarinChinese(tag)) &&
      !naturalChineseEngine.test(label)
    )
      return true;
    return false;
  }
  // Warm, clear early-childhood-educator voices rank above generic natural voices.
  const educatorByLang = {
    zh: /xiaoxiao|ting-?ting|婷婷|mei-?jia|美佳|li-?li|shanshan|xiaoyi|xiaochen|hsiaochen|huayan|google\s*普通话/i,
    yue: /hiumaan|hiugaa?i|sin-?ji|善怡|tracy|google\s*[粵粤][語语]/i,
    fr: /am[ée]lie|denise|sylvie|chlo[ée]|l[ée]a|audrey|google\s*fran[çc]ais/i,
    en: /samantha|ava|aria|jenny|karen|moira|tessa|allison|google\s*us\s*english/i,
  };
  const preferredByLang = {
    zh: /ting-?ting|婷婷|li-?li|yu-?shu|xiaoxiao|yunxi|xiaoyi|huihui|yaoyao|kangkang|putonghua|普通话|普通話|mei-?jia|美佳|中文|國語|国语|huayan|shanshan|lanlan|yunjian|xiaochen|hsiaochen/i,
    yue: /sin-?ji|善怡|hiumaan|hiugaa?i|wanlung|tracy|danny|[粵粤][語语]|廣東話|广东话/i,
    fr: /am[ée]lie|audrey|thomas|denise|sylvie|antoine|chlo[ée]|l[ée]a|fran[çc]ais/i,
    en: /samantha|karen|moira|daniel|tessa|ava|allison|alex|aria|jenny|guy|zira|susan/i,
  };
  function voiceMatches(voice, lang) {
    const requested = localeTag(lang),
      available = localeTag(voice.lang);
    if (isCantonese(requested)) return isCantoneseVoice(voice);
    if (isMandarinTag(requested))
      return (
        /^(?:zh|cmn)(?:-|$)/.test(available) &&
        !isCantoneseVoice(voice) &&
        !isNonMandarinChinese(available)
      );
    return requested.split("-")[0] === available.split("-")[0];
  }
  const isChromeOrGoogle = (label) => /\b(?:google|chrome\s*os)\b/i.test(label);
  function voiceScore(voice, lang, { localOnly = false } = {}) {
    const requested = localeTag(lang),
      available = localeTag(voice.lang),
      name = String(voice.name || ""),
      uri = String(voice.voiceURI || ""),
      label = name + " " + uri,
      online = typeof navigator === "undefined" || navigator.onLine !== false,
      lowQuality = isLowQualityVoice(voice);
    let score = 0;
    if (lowQuality) score -= 1500;
    if (!lowQuality && isChromeOrGoogle(label)) score += 260;
    if (!online || localOnly) {
      if (voice.localService === true) score += 260;
      else if (voice.localService === false) score -= 2000;
    } else {
      if (voice.localService === false) score += 60;
    }
    if (!lowQuality && /premium|enhanced|neural|natural|siri|piper/i.test(label))
      score += 120;
    if (voice.default) score += 10;
    if (isCantonese(requested)) {
      if (
        available === "zh-hk" ||
        available === "yue-hk" ||
        available === "zh-hant-hk" ||
        available === "zh-hans-hk" ||
        available === "yue-hant-hk"
      )
        score += 45;
      else if (isCantonese(available)) score += 30;
      if (!lowQuality) {
        if (educatorByLang.yue.test(name)) score += 100;
        else if (preferredByLang.yue.test(name)) score += 70;
      }
      return score;
    }
    if (isMandarinTag(requested)) {
      if (/^(?:zh-cn|cmn-hans-cn|zh-hans-cn)$/.test(available)) score += 60;
      else if (/^(?:zh-hans|cmn-hans|zh-sg|cmn)$/.test(available)) score += 40;
      else if (/^zh$/.test(available)) score += 25;
      else if (/^zh-(?:tw|hant)/.test(available)) score += 10;
      if (!lowQuality) {
        if (educatorByLang.zh.test(name)) score += 100;
        else if (preferredByLang.zh.test(name)) score += 70;
      }
      return score;
    }
    const base = requested.split("-")[0];
    if (available === requested) score += 40;
    else if (available.startsWith(base + "-")) score += 20;
    if (!lowQuality) {
      if (educatorByLang[base]?.test(name)) score += 100;
      else if (preferredByLang[base]?.test(name)) score += 70;
    }
    return score;
  }
  function rankVoices(lang, opts = {}) {
    const offline =
      opts.localOnly ||
      (typeof navigator !== "undefined" && navigator.onLine === false);
    const matching = getVoices().filter(
      (v) => voiceMatches(v, lang) && (!offline || v.localService !== false),
    );
    return matching.sort(
      (a, b) =>
        voiceScore(b, lang, { localOnly: offline }) -
        voiceScore(a, lang, { localOnly: offline }),
    );
  }
  function voicePreference(lang) {
    const fam = voiceFamily(lang);
    const val = load("voicePref_" + fam, "");
    return typeof val === "string" ? val : "";
  }
  function setVoicePreference(lang, uri) {
    const fam = voiceFamily(lang);
    save("voicePref_" + fam, String(uri || ""));
    document.dispatchEvent(new Event("babyvoiceprefchanged"));
  }
  function chooseVoice(lang, preferredURI = null, opts = {}) {
    const voices = rankVoices(lang, opts);
    const fam = voiceFamily(lang);
    const isChineseFam = fam === "zh" || fam === "yue";
    const saved =
      preferredURI == null && !opts.ignoreSaved ? voicePreference(lang) : "";
    const want =
      preferredURI || (saved && saved !== "__bundled__" ? saved : null);
    const matched = want && voices.find((v) => v.voiceURI === want);
    if (
      matched &&
      !preferredURI &&
      isChineseFam &&
      !opts.allowLowQualitySaved &&
      isLowQualityVoice(matched)
    ) {
      return voices[0] || null;
    }
    return matched || voices[0] || null;
  }
  const waitedVoiceLangs = new Set();
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const isRealSynth = () =>
    Boolean(
      synth &&
        typeof synth.speaking === "boolean" &&
        typeof synth.pending === "boolean",
    );
  let lastCancelAt = 0;
  function voiceFamily(lang) {
    const tag = localeTag(lang);
    if (isCantonese(tag)) return "yue";
    if (isMandarinTag(tag)) return "zh";
    return tag.split("-")[0] || "en";
  }
  function hasNaturalVoice(lang) {
    return rankVoices(lang).some((v) => !isLowQualityVoice(v));
  }
  function waitForVoices(lang = "") {
    if (!synth) return Promise.resolve();
    const voices = getVoices();
    const online =
      typeof navigator === "undefined" || navigator.onLine !== false;
    const fam = lang ? voiceFamily(lang) : "";
    const needColdWait = !voices.length;
    const needBetterVoice =
      Boolean(lang) &&
      online &&
      !waitedVoiceLangs.has(fam) &&
      !hasNaturalVoice(lang);
    if (!needColdWait && !needBetterVoice) return Promise.resolve();
    if (fam && needBetterVoice) waitedVoiceLangs.add(fam);
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        synth.removeEventListener?.("voiceschanged", check);
        resolve();
      };
      const check = () => {
        const current = getVoices();
        if (!current.length) return;
        if (!lang || !online || hasNaturalVoice(lang)) done();
      };
      const timer = setTimeout(done, 1000);
      synth.addEventListener?.("voiceschanged", check);
    });
  }
  // Bundled native offline Mandarin & Cantonese audio fallback (665 Word Emoji / Picture Words clips each).
  const wordAudioPacks = {
    zh: {
      manifestUrl: "assets/audio/zh-words.json",
      audioUrl: "assets/audio/zh-words.mp3",
      lang: "zh-CN",
      manifestPromise: null,
      bufferPromise: null,
    },
    yue: {
      manifestUrl: "assets/audio/yue-words.json",
      audioUrl: "assets/audio/yue-words.mp3",
      lang: "zh-HK",
      manifestPromise: null,
      bufferPromise: null,
    },
  };
  let wordAudioCtx = null;
  function unlockWordAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      wordAudioCtx ||= new AC();
      if (wordAudioCtx.state === "suspended") {
        wordAudioCtx.resume().catch(() => {});
      }
    } catch {}
  }
  function setupEagerAudioUnlock() {
    const unlockOnce = () => {
      unlockWordAudio();
      document.removeEventListener("pointerdown", unlockOnce, true);
      document.removeEventListener("keydown", unlockOnce, true);
    };
    document.addEventListener("pointerdown", unlockOnce, {
      capture: true,
      once: true,
    });
    document.addEventListener("keydown", unlockOnce, {
      capture: true,
      once: true,
    });
  }
  setupEagerAudioUnlock();
  function ensureMp3Id3Header(clip) {
    const bytes = clip instanceof Uint8Array ? clip : new Uint8Array(clip);
    if (bytes.length < 4) return bytes.buffer;
    const hasId3 =
      bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33;
    const hasOgg =
      bytes[0] === 0x4f &&
      bytes[1] === 0x67 &&
      bytes[2] === 0x67 &&
      bytes[3] === 0x53;
    if (!hasId3 && !hasOgg && bytes[0] === 0xff) {
      const out = new Uint8Array(10 + bytes.length);
      out.set([0x49, 0x44, 0x33, 0x03, 0, 0, 0, 0, 0, 0], 0);
      out.set(bytes, 10);
      return out.buffer;
    }
    return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  }
  async function fetchCachedOrNetwork(url) {
    try {
      if (typeof caches !== "undefined") {
        const hit = await caches.match(url);
        if (hit && hit.ok) return hit;
      }
    } catch {}
    return fetch(url);
  }
  function loadWordAudioManifest(packKey) {
    const pack = wordAudioPacks[packKey];
    if (!pack) return Promise.resolve(null);
    if (!pack.manifestPromise) {
      pack.manifestPromise = fetchCachedOrNetwork(new URL(pack.manifestUrl, rootUrl))
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => {
          pack.manifestPromise = null;
          return null;
        });
    }
    return pack.manifestPromise;
  }
  function loadWordAudioBuffer(packKey) {
    const pack = wordAudioPacks[packKey];
    if (!pack) return Promise.resolve(null);
    if (!pack.bufferPromise) {
      pack.bufferPromise = fetchCachedOrNetwork(new URL(pack.audioUrl, rootUrl))
        .then((r) => (r.ok ? r.arrayBuffer() : null))
        .catch(() => {
          pack.bufferPromise = null;
          return null;
        });
    }
    return pack.bufferPromise;
  }
  function prefetchWordAudioManifests() {
    if (!document.body?.dataset?.pictureMode) return;
    loadWordAudioManifest("zh");
    loadWordAudioManifest("yue");
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", prefetchWordAudioManifests, {
      once: true,
    });
  } else {
    prefetchWordAudioManifests();
  }
  function bundledWordKey(text) {
    const raw = String(text || "").trim();
    if (!raw || raw.includes("。")) return "";
    const key = raw.replace(/[！？，、.,!?]+$/g, "");
    if (!key || key.length > 8 || /[，。！？；：、\s,.!?]/.test(key))
      return "";
    return key;
  }
  async function playBundledWordAudio(packKey, text, rate, job, token, onStart) {
    const pack = wordAudioPacks[packKey];
    if (!pack) return { ok: false, error: "miss" };
    const key = bundledWordKey(text);
    if (!key) return { ok: false, error: "miss" };
    const manifest = await loadWordAudioManifest(packKey);
    if (token !== generation) return { ok: false, error: "canceled" };
    const span = manifest && manifest[key];
    if (!Array.isArray(span) || span.length < 2)
      return { ok: false, error: "miss" };
    const buf = await loadWordAudioBuffer(packKey);
    if (token !== generation) return { ok: false, error: "canceled" };
    if (!buf) return { ok: false, error: "audio-unavailable" };
    const clip = ensureMp3Id3Header(buf.slice(span[0], span[0] + span[1]));
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) {
      try {
        wordAudioCtx ||= new AC();
        if (wordAudioCtx.state === "suspended") {
          await Promise.race([
            wordAudioCtx.resume().catch(() => {}),
            sleep(350),
          ]);
        }
        if (token !== generation) return { ok: false, error: "canceled" };
        if (wordAudioCtx.state === "running") {
          const decoded = await wordAudioCtx.decodeAudioData(clip.slice(0));
          if (token !== generation) return { ok: false, error: "canceled" };
          return await new Promise((resolve) => {
            let settled = false;
            const source = wordAudioCtx.createBufferSource();
            source.buffer = decoded;
            source.playbackRate.value = 1.0;
            source.connect(wordAudioCtx.destination);
            const finish = (value, error = "") => {
              if (settled) return;
              settled = true;
              clearTimeout(watchdog);
              try {
                source.onended = null;
                if (!value) source.stop();
              } catch {}
              if (active?.source === source) {
                active = null;
                document.dispatchEvent(
                  new CustomEvent("babyspeechactive", { detail: null }),
                );
              }
              resolve({ ok: value, error, via: "audio" });
            };
            const watchdog = setTimeout(
              () => finish(false, "timeout"),
              Math.max(8000, decoded.duration * 1000 + 6000),
            );
            source.onended = () => finish(true);
            active = { source, finish: (v) => finish(v, "canceled") };
            document.dispatchEvent(
              new CustomEvent("babyspeechactive", {
                detail: {
                  lang: pack.lang,
                  text: key,
                  source: "audio",
                  voiceName: "Built-in warm voice",
                  voiceURI: "__bundled__",
                  localService: true,
                  lowQuality: false,
                },
              }),
            );
            if (onStart) onStart();
            else job.start?.();
            source.start(0);
          });
        }
      } catch {}
    }
    if (typeof Audio === "function" && typeof URL?.createObjectURL === "function") {
      return await new Promise((resolve) => {
        let settled = false;
        const blobUrl = URL.createObjectURL(
          new Blob([clip], { type: "audio/mpeg" }),
        );
        const audio = new Audio(blobUrl);
        audio.playbackRate = 1.0;
        const finish = (value, error = "") => {
          if (settled) return;
          settled = true;
          clearTimeout(watchdog);
          try {
            audio.onended = null;
            audio.onerror = null;
            audio.pause();
          } catch {}
          try {
            URL.revokeObjectURL(blobUrl);
          } catch {}
          if (active?.audio === audio) {
            active = null;
            document.dispatchEvent(
              new CustomEvent("babyspeechactive", { detail: null }),
            );
          }
          resolve({ ok: value, error, via: "audio" });
        };
        const watchdog = setTimeout(() => finish(false, "timeout"), 8000);
        audio.onended = () => finish(true);
        audio.onerror = () => finish(false, "audio-error");
        active = { audio, finish: (v) => finish(v, "canceled") };
        document.dispatchEvent(
          new CustomEvent("babyspeechactive", {
            detail: {
              lang: pack.lang,
              text: key,
              source: "audio",
              voiceName: "Built-in warm voice",
              voiceURI: "__bundled__",
              localService: true,
              lowQuality: false,
            },
          }),
        );
        if (onStart) onStart();
        else job.start?.();
        const p = audio.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => finish(false, "audio-blocked"));
        }
      });
    }
    return { ok: false, error: "audio-unsupported" };
  }
  function cleanSpeechText(text) {
    return String(text || "")
      .replace(/[\p{Extended_Pictographic}\uFE0F\u200D□■▶★✦↻↶↺▦🔊→←↑↓]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  function cleanChineseGloss(text) {
    let s = String(text || "");
    // Strip Wiktionary/WikDict markup, bracketed pinyin, parenthesized glosses/zhuyin, and interwiki tags.
    s = s
      .replace(/\{\{[^}]*\}\}/g, " ")
      .replace(/\[\[[^\]]*\]\]/g, " ")
      .replace(/\[\[#?/g, " ")
      .replace(/\}\}/g, " ")
      .replace(/\bw:[a-z-]+\b/gi, " ")
      .replace(/\[[^\]]*\]/g, " ")
      .replace(/【[^】]*】/g, " ")
      .replace(/\([^)]*\)/g, " ")
      .replace(/（[^）]*）/g, " ")
      .replace(/([\p{Script=Han}])[^\p{Script=Han}()（）]*[)）]/gu, "$1")
      .replace(/[\u0400-\u04FF]+-?/g, " ")
      .replace(
        /(?:^|[\s\p{Script=Han}])([A-Za-z]*[\u00C0-\u024F\u1E00-\u1EFF][A-Za-z\u00C0-\u024F\u1E00-\u1EFF'’-]*)(?=$|[\s\p{Script=Han}])/gu,
        (m) => (m[0] && /\p{Script=Han}/u.test(m[0]) ? m[0] + " " : " "),
      )
      .replace(
        /([\p{Script=Han}])\s+[a-z\u00C0-\u024F\u1E00-\u1EFF'’]+(?:\s+[a-z\u00C0-\u024F\u1E00-\u1EFF'’]+)*$/gu,
        "$1",
      )
      .replace(/[\[\]{}()（）|_`~]+/g, " ");
    s = cleanSpeechText(s);
    // Discard pure leftover punctuation or broken non-Han wiki fragments when no Hanzi remain.
    if (!/\p{Script=Han}/u.test(s)) return "";
    return s;
  }
  async function pump() {
    if (running) return;
    running = true;
    try {
      while (tasks.length) {
        const job = tasks.shift(),
          token = generation;
        let ok = true;
        let lastSpokenFamily = "";
        let lastSpokenSource = "";
        let lastSpokenMs = 0;
        for (let index = 0; index < job.items.length; index++) {
          const item = job.items[index];
          if (token !== generation) break;
          const text = String(item?.text || "").trim();
          if (!text) {
            job.itemSkip?.(item, index, "empty");
            continue;
          }
          let itemStarted = false;
          let activeMeta = null;
          const fireItemStart = (meta) => {
            if (itemStarted) return;
            itemStarted = true;
            activeMeta = meta;
            job.itemStart?.(item, index, meta);
            job.start?.();
          };
          const lang = (item.lang || "en-CA").replaceAll("_", "-");
          const tag = localeTag(lang);
          const isMandarin = isMandarinTag(tag);
          const isYue = isCantonese(tag);
          const isChinese = isMandarin || isYue;
          const packKey = isYue ? "yue" : isMandarin ? "zh" : "";
          const fam = voiceFamily(lang);
          const wordKey = isChinese ? bundledWordKey(text) : "";
          const rawSavedPref =
            item.voiceURI == null ? voicePreference(lang) : "";
          const preSavedVoice =
            rawSavedPref && rawSavedPref !== "__bundled__"
              ? getVoices().find((v) => v.voiceURI === rawSavedPref)
              : null;
          const waitBeforeBundled =
            !isChinese ||
            !packKey ||
            !wordKey ||
            Boolean(item.voiceURI) ||
            Boolean(
              rawSavedPref &&
                rawSavedPref !== "__bundled__" &&
                (!getVoices().length ||
                  !preSavedVoice ||
                  !isLowQualityVoice(preSavedVoice)),
            );
          if (waitBeforeBundled) {
            await waitForVoices(lang);
            if (token !== generation) {
              job.itemSkip?.(item, index, "canceled");
              break;
            }
          }
          const rate = Math.max(
            0.5,
            Math.min(1.2, Number(load("rate", 0.85)) || 0.85),
          );
          let chosen = chooseVoice(lang, item.voiceURI);
          let savedPref = item.voiceURI == null ? voicePreference(lang) : "";
          let explicitVoice = Boolean(
            (item.voiceURI && chosen && chosen.voiceURI === item.voiceURI) ||
              (savedPref &&
                savedPref !== "__bundled__" &&
                chosen &&
                chosen.voiceURI === savedPref &&
                (!isChinese || !isLowQualityVoice(chosen))),
          );
          let isRoboticChinese = Boolean(
            isChinese && !explicitVoice && chosen && isLowQualityVoice(chosen),
          );
          const t0 = Date.now();
          let bundledError = "";
          const bundledMeta = {
            source: "audio",
            voiceURI: "__bundled__",
            voiceName: "Built-in warm voice",
            localService: true,
            lowQuality: false,
          };
          if (isChinese && packKey && !explicitVoice) {
            if (wordKey) {
              const bundled = await playBundledWordAudio(
                packKey,
                wordKey,
                rate,
                job,
                token,
                () => fireItemStart(bundledMeta),
              );
              if (token !== generation || bundled.error === "canceled") {
                ok = false;
                if (itemStarted) {
                  job.itemEnd?.(item, index, {
                    ok: false,
                    error: "canceled",
                    via: "audio",
                  });
                } else {
                  job.itemSkip?.(item, index, "canceled");
                }
                break;
              }
              if (bundled.ok) {
                lastSpokenFamily = fam;
                lastSpokenSource = "audio";
                lastSpokenMs = Date.now() - t0;
                job.itemEnd?.(item, index, {
                  ok: true,
                  error: "",
                  via: "audio",
                });
                continue;
              }
              bundledError = bundled.error || "";
              if (bundledError === "miss" && !waitBeforeBundled) {
                await waitForVoices(lang);
                if (token !== generation) {
                  job.itemSkip?.(item, index, "canceled");
                  break;
                }
                chosen = chooseVoice(lang, item.voiceURI);
                savedPref =
                  item.voiceURI == null ? voicePreference(lang) : "";
                explicitVoice = Boolean(
                  (item.voiceURI &&
                    chosen &&
                    chosen.voiceURI === item.voiceURI) ||
                    (savedPref &&
                      savedPref !== "__bundled__" &&
                      chosen &&
                      chosen.voiceURI === savedPref &&
                      (!isChinese || !isLowQualityVoice(chosen))),
                );
                isRoboticChinese = Boolean(
                  isChinese &&
                    !explicitVoice &&
                    chosen &&
                    isLowQualityVoice(chosen),
                );
              }
            }
            if (bundledError && bundledError !== "miss") {
              ok = false;
              const langLabel = isYue ? "Cantonese" : "Mandarin";
              if (
                bundledError === "audio-blocked" ||
                !chosen ||
                isRoboticChinese ||
                !synth ||
                !window.SpeechSynthesisUtterance
              ) {
                if (bundledError === "audio-blocked") {
                  status(
                    `Built-in ${langLabel} audio was blocked by browser autoplay (audio-blocked). Tap Listen to play.`,
                  );
                } else if (bundledError === "audio-unavailable") {
                  status(
                    `Built-in ${langLabel} word audio is unavailable (${bundledError}).`,
                  );
                } else {
                  status(
                    `Built-in ${langLabel} word audio could not play (${bundledError}).`,
                  );
                }
                if (itemStarted) {
                  job.itemEnd?.(item, index, {
                    ok: false,
                    error: bundledError,
                    via: "audio",
                  });
                } else {
                  job.itemSkip?.(item, index, bundledError);
                }
                continue;
              }
            }
            if (!chosen || isRoboticChinese) {
              ok = false;
              if (isRoboticChinese) {
                const voiceLabel = chosen?.name || "eSpeak";
                if (isMandarin) {
                  status(
                    `Skipped robotic Mandarin voice (${voiceLabel}). Built-in warm audio covers 665 words; install a natural Mandarin voice in device settings for full sentences.`,
                  );
                } else if (
                  isYue &&
                  (job.items.length === 1 || speechMode() === "yue")
                ) {
                  status(
                    `Skipped robotic Cantonese voice (${voiceLabel}). Built-in warm audio covers 665 words; install a natural Cantonese voice in device settings for full sentences.`,
                  );
                }
              } else if (!chosen && isMandarin) {
                status(
                  "No Mandarin voice installed on this device. Install a Mandarin voice in device settings for full sentences.",
                );
              } else if (
                !chosen &&
                isYue &&
                (job.items.length === 1 || speechMode() === "yue")
              ) {
                status(
                  "No Cantonese voice installed on this device. Install a Cantonese voice in device settings for full sentences.",
                );
              }
              job.itemSkip?.(
                item,
                index,
                isRoboticChinese ? "robotic-voice" : "no-voice",
              );
              continue;
            }
          }
          if (!synth || !window.SpeechSynthesisUtterance) {
            ok = false;
            job.itemSkip?.(item, index, "no-synth");
            continue;
          }
          if (
            lastSpokenFamily &&
            lastSpokenFamily !== fam &&
            lastSpokenSource === "synth" &&
            isRealSynth()
          ) {
            await sleep(110);
            if (token !== generation) {
              job.itemSkip?.(item, index, "canceled");
              break;
            }
          }
          const synthMetaFor = (voice) => ({
            source: "synth",
            voiceURI: voice?.voiceURI || "",
            voiceName: voice?.name || "",
            localService: voice?.localService ?? null,
            lowQuality: Boolean(voice && isLowQualityVoice(voice)),
          });
          let lastTriedMeta = synthMetaFor(chosen);
          const speakOnce = async (voice) => {
            const voiceMeta = synthMetaFor(voice);
            lastTriedMeta = voiceMeta;
            if (lastCancelAt && isRealSynth()) {
              const sinceCancel = Date.now() - lastCancelAt;
              if (sinceCancel < 50) {
                await sleep(50 - sinceCancel);
                if (token !== generation)
                  return { ok: false, error: "canceled", via: "synth" };
              }
            }
            return new Promise((resolve) => {
              let settled = false;
              let started = false;
              const utterance = new SpeechSynthesisUtterance(text);
              const fullMs = Math.max(
                5000,
                Math.min(60000, (text.length * 420) / rate + 5000),
              );
              const initialMs =
                voice?.localService === false ? Math.min(4500, fullMs) : fullMs;
              let watchdog = null;
              const armWatchdog = (ms) => {
                clearTimeout(watchdog);
                watchdog = setTimeout(() => {
                  try {
                    synth.cancel();
                    lastCancelAt = Date.now();
                  } catch {}
                  finish(false, "timeout");
                }, ms);
              };
              const finish = (value, error = "") => {
                if (settled) return;
                settled = true;
                clearTimeout(watchdog);
                if (active?.utterance === utterance) {
                  active = null;
                  document.dispatchEvent(
                    new CustomEvent("babyspeechactive", { detail: null }),
                  );
                }
                resolve({ ok: value, error, via: "synth" });
              };
              armWatchdog(initialMs);
              try {
                if (voice) utterance.voice = voice;
                utterance.lang =
                  (isMandarin || (isYue && voice?.localService !== undefined)) &&
                  voice?.lang
                    ? String(voice.lang).replaceAll("_", "-")
                    : lang;
                utterance.rate = rate;
                utterance.pitch = 1;
                utterance.onstart = () => {
                  started = true;
                  armWatchdog(fullMs);
                  document.dispatchEvent(
                    new CustomEvent("babyspeechactive", {
                      detail: {
                        lang,
                        text,
                        source: "synth",
                        voiceName: voice?.name || "",
                        voiceURI: voice?.voiceURI || "",
                        localService: voice?.localService ?? null,
                        lowQuality: Boolean(voice && isLowQualityVoice(voice)),
                      },
                    }),
                  );
                  fireItemStart(voiceMeta);
                };
                utterance.onboundary = (event) => {
                  if (started) armWatchdog(Math.max(12000, fullMs));
                  if (!itemStarted) fireItemStart(voiceMeta);
                  job.boundary?.(event, item, index);
                };
                utterance.onend = () => finish(true);
                utterance.onerror = (event) =>
                  finish(false, String(event?.error || ""));
                active = { utterance, finish: (v) => finish(v, "canceled") };
                synth.speak(utterance);
              } catch (err) {
                finish(false, err?.message || "synthesis-failed");
              }
            });
          };
          let result = await speakOnce(chosen);
          const canceled =
            token !== generation ||
            result.error === "canceled" ||
            result.error === "interrupted";
          if (!result.ok && !canceled) {
            if (chosen && chosen.localService === false) {
              const fallback = chooseVoice(lang, null, {
                localOnly: true,
                ignoreSaved: true,
              });
              if (
                fallback &&
                fallback !== chosen &&
                (!isChinese || !isLowQualityVoice(fallback))
              ) {
                result = await speakOnce(fallback);
              }
            }
            if (!result.ok && isChinese && token === generation && !bundledError) {
              const bundled = await playBundledWordAudio(
                packKey,
                text,
                rate,
                job,
                token,
                () => fireItemStart(bundledMeta),
              );
              if (bundled.ok) result = bundled;
            } else if (!result.ok && bundledError && bundledError !== "miss") {
              const langLabel = isYue ? "Cantonese" : "Mandarin";
              status(
                `Built-in ${langLabel} word audio could not play (${bundledError}).`,
              );
            }
          }
          if (result.ok) {
            if (!itemStarted) {
              fireItemStart(
                result.via === "audio" ? bundledMeta : lastTriedMeta,
              );
            }
            lastSpokenFamily = fam;
            lastSpokenSource = result.via === "audio" ? "audio" : "synth";
            lastSpokenMs = Date.now() - t0;
            job.itemEnd?.(item, index, {
              ok: true,
              error: "",
              via: result.via || "synth",
            });
          } else if (itemStarted) {
            job.itemEnd?.(item, index, {
              ok: false,
              error: result.error || "",
              via: result.via || activeMeta?.source || "synth",
            });
          } else {
            job.itemSkip?.(item, index, result.error || "failed");
          }
          ok = ok && result.ok;
          if (
            token !== generation ||
            result.error === "canceled" ||
            result.error === "interrupted"
          )
            break;
        }
        job.end?.();
        job.resolve(ok);
      }
    } finally {
      running = false;
    }
  }
  function speakSequence(items, callbacks = {}) {
    if (
      Array.isArray(items) &&
      items.some((item) => {
        const tag = localeTag(item?.lang);
        return isMandarinTag(tag) || isCantonese(tag);
      })
    ) {
      unlockWordAudio();
    }
    return new Promise((resolve) => {
      tasks.push({ items, ...callbacks, resolve });
      pump();
    });
  }
  const speak = (text, lang = "en-CA", voiceURI = null, callbacks = {}) =>
    speakSequence([{ text: String(text), lang, voiceURI }], callbacks);
  function stop() {
    generation++;
    tasks.splice(0).forEach((j) => {
      j.end?.();
      j.resolve(false);
    });
    const previous = active;
    const wasSpeaking = Boolean(previous || synth?.speaking || synth?.pending);
    synth?.cancel();
    if (wasSpeaking) lastCancelAt = Date.now();
    previous?.finish(false);
  }
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (key === "text") node.textContent = value;
      else if (key === "disabled")
        node.disabled = value !== false && value != null;
      else if (key.startsWith("on")) node.addEventListener(key.slice(2), value);
      else node.setAttribute(key, value);
    }
    for (const child of [].concat(children)) node.append(child);
    return node;
  }
  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    save("theme", theme);
  }
  setTheme(load("theme", "light"));
  const labels = { en: "English", fr: "Français", zh: "中文" };
  function languageSelect(id = "displayLanguage") {
    const select = el("select", { id, "aria-label": "Language" });
    for (const [key, label] of Object.entries(labels))
      select.append(el("option", { value: key, text: label }));
    select.value = load("displayLanguage", "en");
    select.addEventListener("change", () =>
      save("displayLanguage", select.value),
    );
    return select;
  }
  // Gentle shared WebAudio tactile SFX (pop, chime, boing, whoosh, win, tone).
  let sfxCtx = null;
  function sfxTone(freq, duration = 0.14, type = "triangle", gainPeak = 0.12, delay = 0) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      sfxCtx ||= new AC();
      if (sfxCtx.state === "suspended") sfxCtx.resume().catch(() => {});
      const t0 = sfxCtx.currentTime + delay;
      const osc = sfxCtx.createOscillator(),
        g = sfxCtx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainPeak, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(g);
      g.connect(sfxCtx.destination);
      osc.start(t0);
      osc.stop(t0 + duration + 0.02);
    } catch {}
  }
  const sfx = {
    tone: (freq, duration = 0.18) => sfxTone(freq, duration, "sine", 0.11, 0),
    pop: () => sfxTone(520, 0.09, "sine", 0.11, 0),
    chime: () => {
      sfxTone(523.25, 0.16, "triangle", 0.1, 0);
      sfxTone(659.25, 0.2, "triangle", 0.1, 0.08);
    },
    boing: () => {
      sfxTone(240, 0.12, "sine", 0.1, 0);
      sfxTone(190, 0.14, "sine", 0.08, 0.07);
    },
    whoosh: () => sfxTone(380, 0.14, "triangle", 0.07, 0),
    win: () => {
      sfxTone(523.25, 0.14, "triangle", 0.11, 0);
      sfxTone(659.25, 0.14, "triangle", 0.11, 0.09);
      sfxTone(783.99, 0.16, "triangle", 0.11, 0.18);
      sfxTone(1046.5, 0.28, "triangle", 0.13, 0.27);
    },
  };
  function tier() {
    const t = load("tier", "3-6");
    return ["3-6", "7-12", "deep"].includes(t) ? t : "3-6";
  }
  function setTier(next) {
    if (!["3-6", "7-12", "deep"].includes(next)) return;
    document.documentElement.dataset.tier = next;
    save("tier", next);
    document.dispatchEvent(new CustomEvent("babytierchanged", { detail: next }));
  }
  document.documentElement.dataset.tier = tier();
  function speechMode() {
    const mode = load("speechMode", "all");
    return ["all", "en", "fr", "zh", "yue"].includes(mode) ? mode : "all";
  }
  function speechModeSetting() {
    const box = el("div");
    const select = el("select", { id: "speechMode" });
    for (const [value, text] of [
      ["all", "All four · English, French, Mandarin, Cantonese"],
      ["en", "English only"],
      ["fr", "Français only"],
      ["zh", "Mandarin 普通话 only"],
      ["yue", "Cantonese 粤语 only"],
    ])
      select.append(el("option", { value, text }));
    const info = el("p", { class: "muted", role: "status" });
    const voiceRows = [
      { fam: "en", lang: "en-CA", label: "English voice", sample: "Hello! Look at the happy lion." },
      { fam: "fr", lang: "fr-CA", label: "Français voice", sample: "Bonjour ! Regarde le petit lion." },
      {
        fam: "zh",
        lang: "zh-CN",
        label: "Mandarin 普通话 voice",
        sample: "你好",
        sentenceSample: "你好，看看这只快乐的小狮子。",
        hasBundled: true,
      },
      {
        fam: "yue",
        lang: "zh-HK",
        label: "Cantonese 粤语 voice",
        sample: "你好",
        sentenceSample: "你好，睇下呢隻開心嘅獅子仔。",
        hasBundled: true,
      },
    ];
    let testingVoice = false;
    let lastTestStatus = "";
    const liveStatus = el("p", {
      class: "muted voice-live-status",
      role: "status",
      hidden: "",
    });
    const pickerList = el("div", { class: "voice-picker" });
    const pickerSelects = {};
    for (const row of voiceRows) {
      const sel = el("select", {
        id: "voicePref_" + row.fam,
        "aria-label": row.label,
      });
      sel.onchange = () => {
        setVoicePreference(row.lang, sel.value);
        update();
      };
      const testBtn = el("button", {
        type: "button",
        class: "voice-test-btn",
        "aria-label": "Test " + row.label,
        text: "🔊 Test",
        onclick: async () => {
          stop();
          testingVoice = true;
          lastTestStatus = "";
          const useBundledSample =
            row.hasBundled &&
            (sel.value === "__bundled__" ||
              (sel.value === "" && !hasNaturalVoice(row.lang)));
          const testText =
            row.hasBundled && !useBundledSample
              ? row.sentenceSample
              : row.sample;
          liveStatus.textContent = `Testing ${row.label}…`;
          liveStatus.hidden = false;
          const ok = await speak(testText, row.lang);
          testingVoice = false;
          if (lastTestStatus) {
            liveStatus.textContent = lastTestStatus;
            liveStatus.hidden = false;
          } else if (!ok) {
            liveStatus.textContent = `Could not play ${row.label} on this device.`;
            liveStatus.hidden = false;
          } else if (
            !liveStatus.hidden &&
            liveStatus.textContent.startsWith("Testing ")
          ) {
            liveStatus.hidden = true;
            liveStatus.textContent = "";
          } else if (ok && liveStatus.textContent.startsWith("Speaking (")) {
            liveStatus.textContent = liveStatus.textContent.replace(
              /^Speaking/,
              "Played",
            );
          }
        },
      });
      pickerSelects[row.fam] = sel;
      pickerList.append(
        el("div", { class: "voice-picker-row" }, [
          el("label", { for: sel.id, text: row.label }),
          el("div", { class: "voice-picker-controls" }, [sel, testBtn]),
        ]),
      );
    }
    const pickerDetails = el("details", { class: "voice-picker-box" }, [
      el("summary", { text: "🎙 Choose voices (default: Warm Educator)" }),
      pickerList,
    ]);
    function refreshPickers() {
      for (const row of voiceRows) {
        const sel = pickerSelects[row.fam];
        const available = rankVoices(row.lang);
        const saved = voicePreference(row.lang);
        const isChineseRow = row.fam === "zh" || row.fam === "yue";
        const opts = [
          el("option", { value: "", text: "Auto (Warm Educator)" }),
        ];
        if (row.hasBundled) {
          opts.push(
            el("option", {
              value: "__bundled__",
              text: "Built-in warm voice (Word Emoji offline)",
            }),
          );
        }
        for (const v of available) {
          const badge =
            (v.localService === false ? "online" : "offline") +
            (isLowQualityVoice(v) ? ", robotic" : "");
          opts.push(
            el("option", {
              value: v.voiceURI,
              text: v.name + " (" + (v.lang || "?") + ", " + badge + ")",
            }),
          );
        }
        sel.replaceChildren(...opts);
        const savedVoice = available.find((v) => v.voiceURI === saved);
        const valid =
          saved === "" ||
          (row.hasBundled && saved === "__bundled__") ||
          (Boolean(savedVoice) &&
            (!isChineseRow || !isLowQualityVoice(savedVoice)));
        sel.value = valid ? saved : "";
      }
    }
    function update() {
      select.value = speechMode();
      refreshPickers();
      const m = select.value;
      const zhVoice = chooseVoice("zh-CN");
      const yueVoice = chooseVoice("zh-HK");
      const warnings = [];
      if (m === "all" || m === "zh") {
        if (!zhVoice) {
          warnings.push(
            "No Mandarin system voice installed (built-in Mandarin word audio is used where available; install a Mandarin voice in device settings for full sentences).",
          );
        } else if (isLowQualityVoice(zhVoice)) {
          warnings.push(
            "Only a robotic Mandarin voice (" +
              zhVoice.name +
              ") is installed (built-in Mandarin word audio is used where available; install a natural Mandarin voice in device settings).",
          );
        }
      }
      if (m === "all" || m === "yue") {
        if (!yueVoice) {
          warnings.push(
            "No Cantonese system voice installed (built-in Cantonese word audio is used where available; install a Cantonese voice in device settings for full sentences).",
          );
        } else if (isLowQualityVoice(yueVoice)) {
          warnings.push(
            "Only a robotic Cantonese voice (" +
              yueVoice.name +
              ") is installed (built-in Cantonese word audio is used where available; install a natural Cantonese voice in device settings).",
          );
        }
      }
      const formatVoice = (v, fam) => {
        const langForFam =
          fam === "yue"
            ? "zh-HK"
            : fam === "zh"
              ? "zh-CN"
              : fam === "fr"
                ? "fr-CA"
                : "en-CA";
        const isChineseFam = fam === "zh" || fam === "yue";
        if (voicePreference(langForFam) === "__bundled__")
          return "Built-in warm voice (665 words)";
        if (isChineseFam && (!v || isLowQualityVoice(v)))
          return "Built-in warm voice (665 words)";
        return (
          v.name +
          " (" +
          (v.lang || "?") +
          ", " +
          (v.localService === false ? "online" : "local") +
          ")"
        );
      };
      const picked = [
        ["EN", chooseVoice("en-CA"), "en"],
        ["FR", chooseVoice("fr-CA"), "fr"],
        ["普通话", zhVoice, "zh"],
        ["粤语", yueVoice, "yue"],
      ]
        .filter(
          ([, v, fam]) =>
            v ||
            fam === "zh" ||
            fam === "yue",
        )
        .map(([tag, v, fam]) => tag + ": " + formatVoice(v, fam))
        .join(" · ");
      const offlineNote =
        typeof navigator !== "undefined" && navigator.onLine === false
          ? "Offline · using device voices & built-in Chinese word audio. "
          : "";
      info.textContent =
        offlineNote +
        (warnings.length ? warnings.join(" ") + " " : "") +
        (picked ? "Active voices: " + picked : "");
      info.hidden = !info.textContent;
    }
    select.onchange = () => {
      save("speechMode", select.value);
      update();
      document.dispatchEvent(new Event("babyspeechmodechanged"));
    };
    document.addEventListener("babyspeechmodechanged", update);
    document.addEventListener("babyvoiceschanged", update);
    document.addEventListener("babyvoiceprefchanged", update);
    window.addEventListener("pageshow", update);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    window.addEventListener("storage", (event) => {
      if (
        event.key === "babyApps_speechMode" ||
        event.key?.startsWith("babyApps_voicePref_")
      ) {
        update();
        if (event.key === "babyApps_speechMode")
          document.dispatchEvent(new Event("babyspeechmodechanged"));
      }
    });
    document.addEventListener("babystatusmessage", (event) => {
      const msg = String(event.detail || "").trim();
      if (!msg) return;
      lastTestStatus = msg;
      if (box.closest("dialog[open]") || testingVoice) {
        liveStatus.textContent = msg;
        liveStatus.hidden = false;
      }
    });
    document.addEventListener("babyspeechactive", (event) => {
      const d = event.detail;
      if (!d) {
        if (testingVoice && lastTestStatus) {
          liveStatus.textContent = lastTestStatus;
          liveStatus.hidden = false;
        } else if (!testingVoice) {
          liveStatus.hidden = true;
          liveStatus.textContent = "";
        }
        return;
      }
      lastTestStatus = "";
      const srcLabel =
        d.source === "audio"
          ? "Built-in warm voice"
          : (d.voiceName || d.voiceURI || "System voice") +
            (d.localService === false
              ? " (online)"
              : d.localService === true
                ? " (local)"
                : "");
      liveStatus.textContent = `Speaking (${d.lang}): ${srcLabel}`;
      liveStatus.hidden = false;
    });
    update();
    box.append(
      el("label", { for: "speechMode", text: "Spoken voices" }),
      select,
      info,
      liveStatus,
      pickerDetails,
    );
    return box;
  }
  function shell({ title, icon, subtitle, help, settings }) {
    document.title = title + " · Baby Apps";
    const header = el("header", { class: "app-header" }, [
      el("a", {
        href: "../index.html",
        class: "home-link",
        "aria-label": "All apps",
        text: "← Back",
        onclick: (event) => {
          if (new URL(location.href).searchParams.has("practice") && document.referrer.startsWith(location.origin+"/") || document.referrer === new URL("../index.html", location.href).href || document.referrer === new URL("../", location.href).href) { event.preventDefault(); history.back(); }
        },
      }),
      el("div", { class: "header-brand" }, [
        el("span", { class: "eyebrow", text: "BABY APPS" }),
        el("span", { text: icon + " " + title }),
      ]),
      el("button", {
        class: "icon-button",
        "aria-label": "Settings and help",
        text: "⚙",
        onclick: () => dialog.showModal(),
      }),
    ]);
    const dialog = el("dialog", { class: "settings-dialog" });
    const theme = el("button", {
      text: "☀ / ☾  Switch light / dark",
      onclick: () =>
        setTheme(
          document.documentElement.dataset.theme === "dark" ? "light" : "dark",
        ),
    });
    const rate = el("input", {
      type: "range",
      min: ".5",
      max: "1.2",
      step: ".05",
      value: load("rate", 0.85),
      id: "speechRate",
    });
    rate.oninput = () => save("rate", Number(rate.value));
    dialog.append(
      el("div", { class: "section-heading" }, [
        el("h2", { text: "Grown-up corner" }),
        el("button", {
          "aria-label": "Close settings",
          text: "✕",
          onclick: () => dialog.close(),
        }),
      ]),
      theme,
      el("label", { for: "speechRate", text: "Speaking speed" }),
      rate,
      speechModeSetting(),
    );
    if (settings) dialog.append(settings);
    dialog.append(
      offlineSetting(),
      el("h3", { text: "How to play" }),
      el("p", { text: help }),
      el("p", {
        class: "muted",
        text: "Speech uses voices installed on your device. For offline speech, download voices in your device settings. Tap Stop if you want to clear the speaking queue.",
      }),
      el("button", { text: "■ Stop speaking", onclick: stop }),
    );
    const main = el("main", { class: "app-main" }, [
      el("div", { class: "intro" }, [
        el("p", { class: "eyebrow", text: "A LITTLE PLAY. A BIG DISCOVERY." }),
        el("h1", { text: title }),
        el("p", { class: "subtitle", text: subtitle }),
      ]),
    ]);
    const quickVoice = el("select", {
      class: "header-voice-pill",
      "aria-label": "Quick voice mode",
    });
    for (const [value, text] of [
      ["all", "🔊 All 4"],
      ["en", "🔊 EN"],
      ["fr", "🔊 FR"],
      ["zh", "🔊 普通话"],
      ["yue", "🔊 粵語"],
    ])
      quickVoice.append(el("option", { value, text }));
    quickVoice.value = speechMode();
    quickVoice.onchange = () => {
      save("speechMode", quickVoice.value);
      document.dispatchEvent(new Event("babyspeechmodechanged"));
    };
    document.addEventListener("babyspeechmodechanged", () => {
      quickVoice.value = speechMode();
    });
    document.addEventListener("babyspeechactive", (event) => {
      const d = event.detail;
      const lang = d?.lang || "";
      quickVoice.classList.toggle("is-speaking", Boolean(lang));
      if (lang) {
        quickVoice.dataset.speakingLang = lang;
        quickVoice.dataset.speakingSource = d.source || "";
        quickVoice.dataset.speakingVoice = d.voiceName || "";
        quickVoice.title =
          d.source === "audio"
            ? `Speaking ${lang}: Built-in warm voice`
            : `Speaking ${lang}: ${d.voiceName || d.voiceURI || "System voice"}`;
      } else {
        delete quickVoice.dataset.speakingLang;
        delete quickVoice.dataset.speakingSource;
        delete quickVoice.dataset.speakingVoice;
        quickVoice.removeAttribute("title");
      }
    });
    window.addEventListener("pageshow", () => {
      quickVoice.value = speechMode();
    });
    header.insertBefore(quickVoice, header.lastChild);
    document.body.append(header, main, dialog);
    return { main, dialog };
  }
  const COMPANION_COURSES = {
    music: { app: "music_theory", label: "Sound Shapes" },
    editor: { app: "writing", label: "Story Workshop" },
    emoji: { app: "alphabet", label: "Alphabet Friends" },
    pictogram: { app: "mandarin", label: "中文词句" },
    translate: { app: "mandarin", label: "中文词句" },
    camera: { app: "hanzi", label: "汉字画室" },
    reader: { app: "writing", label: "Story Workshop" },
    circuits: { app: "electricity", label: "Circuit Garden" },
    electrical: { app: "electricity", label: "Circuit Garden" },
    mechanical: { app: "physical", label: "Physics Field Trips" },
    civil: { app: "civil", label: "Bridge Builders" },
    cars: { app: "physical", label: "Physics Field Trips" },
    self_driving: { app: "vision", label: "Pixel Detective" },
    survival: { app: "biology", label: "Living Garden" },
    rl: { app: "learning", label: "Pattern School" },
    geometry: { app: "geometry_lab", label: "Geometry Trails" },
    robotics: { app: "algorithms", label: "Puzzle Paths" },
    programming: { app: "algorithms", label: "Puzzle Paths" },
  };
  function companionCourse(appId) {
    return COMPANION_COURSES[appId] || null;
  }
  let statusToast = null;
  let statusToastTimer = null;
  function showStatusToast(message) {
    if (!document.body) return;
    const msg = String(message || "").trim();
    if (!msg) {
      if (statusToast) {
        statusToast.textContent = "";
        statusToast.hidden = true;
      }
      return;
    }
    if (!statusToast) {
      statusToast = el("div", {
        id: "babySpeechToast",
        class: "baby-status-toast",
        role: "status",
        "aria-live": "polite",
        style:
          "position:fixed;bottom:14px;left:12px;right:12px;width:fit-content;max-width:min(560px,calc(100vw - 24px));margin:0 auto;padding:8px 14px;border-radius:999px;background:var(--surface,#fff);color:var(--ink,#19221f);border:1.5px solid var(--line-strong,#bfb39d);box-shadow:0 6px 20px rgba(0,0,0,0.16);font-size:13px;font-weight:600;text-align:center;z-index:9999;pointer-events:none;",
      });
      document.body.append(statusToast);
    }
    statusToast.textContent = msg;
    statusToast.hidden = false;
    clearTimeout(statusToastTimer);
    statusToastTimer = setTimeout(() => {
      if (statusToast) statusToast.hidden = true;
    }, 6000);
  }
  function status(message) {
    const msg = String(message || "");
    document.dispatchEvent(new CustomEvent("babystatusmessage", { detail: msg }));
    const target = document.getElementById("status");
    if (target) {
      target.textContent = msg;
      return;
    }
    showStatusToast(msg);
  }
  function chineseDialect() {
    const stored = load("chineseVoice", "mandarin");
    return stored === "cantonese" || stored === "yue" ? "cantonese" : "mandarin";
  }
  function voiceLang(lang) {
    if (lang === "yue") return "zh-HK";
    if (lang === "zh") {
      const m = speechMode();
      if (m === "zh") return "zh-CN";
      if (m === "yue") return "zh-HK";
      return chineseDialect() === "cantonese" ? "zh-HK" : "zh-CN";
    }
    if (lang === "fr") return "fr-CA";
    return "en-CA";
  }
  function speakChinese(text, voiceURI = null, callbacks = {}) {
    const content = String(text || "").trim();
    if (!content) return Promise.resolve(false);
    const mode = speechMode();
    if (mode === "yue")
      return speakSequence([{ text: content, lang: "zh-HK", voiceURI }], callbacks);
    if (mode === "zh")
      return speakSequence([{ text: content, lang: "zh-CN", voiceURI }], callbacks);
    if (mode === "en" || mode === "fr")
      return speakSequence([{ text: content, lang: voiceLang("zh"), voiceURI }], callbacks);
    if (chineseDialect() === "cantonese")
      return speakSequence([{ text: content, lang: "zh-HK", voiceURI }], callbacks);
    return speakSequence(
      [
        { text: content, lang: "zh-CN", voiceURI },
        { text: content, lang: "zh-HK" },
      ],
      callbacks,
    );
  }
  function speakMultilingual(word, preferredLang = "en", callbacks = {}) {
    if (!word) return Promise.resolve(false);
    const mode = speechMode();
    const textFor = (code) =>
      code === "yue" ? word.yue || word.zh || "" : word[code] || "";
    if (mode !== "all") {
      const text = textFor(mode);
      if (!text) return Promise.resolve(false);
      const lang =
        mode === "yue"
          ? "zh-HK"
          : mode === "zh"
            ? "zh-CN"
            : mode === "fr"
              ? "fr-CA"
              : "en-CA";
      return speakSequence([{ text: String(text), lang }], callbacks);
    }
    const order = ["en", "fr", "zh", "yue"];
    const start = Math.max(0, order.indexOf(preferredLang));
    const items = [];
    for (let i = 0; i < order.length; i++) {
      const code = order[(start + i) % order.length];
      const text = textFor(code);
      if (text) {
        const lang =
          code === "yue"
            ? "zh-HK"
            : code === "zh"
              ? "zh-CN"
              : code === "fr"
                ? "fr-CA"
                : "en-CA";
        items.push({ text: String(text), lang });
      }
    }
    return items.length ? speakSequence(items, callbacks) : Promise.resolve(false);
  }
  function chineseSetting() {
    const box = el("div");
    const select = el("select", { id: "chineseVoice" });
    select.append(
      el("option", { value: "mandarin", text: "Mandarin 普通话" }),
      el("option", { value: "cantonese", text: "Cantonese 粤语" }),
    );
    select.value = chineseDialect();
    const availability = el("p", { class: "muted", role: "status" });
    function update() {
      availability.hidden =
        select.value !== "cantonese" || Boolean(chooseVoice("zh-HK"));
      availability.textContent = availability.hidden
        ? ""
        : "Choose a Cantonese voice in your device’s speech settings to hear Cantonese here.";
    }
    select.onchange = () => {
      save("chineseVoice", select.value);
      update();
      document.dispatchEvent(new Event("babychinesevoicechanged"));
    };
    document.addEventListener("babyvoiceschanged", update);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    function sync() {
      select.value = chineseDialect();
      update();
    }
    window.addEventListener("pageshow", sync);
    window.addEventListener("storage", (event) => {
      if (event.key !== "babyApps_chineseVoice") return;
      sync();
      document.dispatchEvent(new Event("babychinesevoicechanged"));
    });
    update();
    box.append(
      el("label", { for: "chineseVoice", text: "Chinese speaking voice" }),
      select,
      availability,
    );
    return box;
  }
  synth?.getVoices();
  synth?.addEventListener("voiceschanged", () =>
    document.dispatchEvent(new Event("babyvoiceschanged")),
  );
  window.addEventListener("pagehide", stop);
  // Pure-JS SHA-256 so unlocking works over HTTPS, localhost, LAN HTTP, and file://.
  const SHA256_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
    0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
    0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
    0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
    0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
    0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  function sha256Hex(str) {
    const bytes =
      typeof TextEncoder !== "undefined"
        ? new TextEncoder().encode(str)
        : Uint8Array.from(unescape(encodeURIComponent(str)), (c) =>
            c.charCodeAt(0),
          );
    const len = bytes.length;
    const bitLenHi = Math.floor((len * 8) / 0x100000000);
    const bitLenLo = (len * 8) >>> 0;
    const paddedLen = ((len + 9 + 63) >> 6) << 6;
    const data = new Uint8Array(paddedLen);
    data.set(bytes);
    data[len] = 0x80;
    const view = new DataView(data.buffer);
    view.setUint32(paddedLen - 8, bitLenHi, false);
    view.setUint32(paddedLen - 4, bitLenLo, false);
    let h0 = 0x6a09e667,
      h1 = 0xbb67ae85,
      h2 = 0x3c6ef372,
      h3 = 0xa54ff53a,
      h4 = 0x510e527f,
      h5 = 0x9b05688c,
      h6 = 0x1f83d9ab,
      h7 = 0x5be0cd19;
    const W = new Uint32Array(64);
    for (let offset = 0; offset < paddedLen; offset += 64) {
      for (let i = 0; i < 16; i++) W[i] = view.getUint32(offset + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const w15 = W[i - 15],
          w2 = W[i - 2];
        const s0 =
          ((w15 >>> 7) | (w15 << 25)) ^
          ((w15 >>> 18) | (w15 << 14)) ^
          (w15 >>> 3);
        const s1 =
          ((w2 >>> 17) | (w2 << 15)) ^
          ((w2 >>> 19) | (w2 << 13)) ^
          (w2 >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
      }
      let a = h0,
        b = h1,
        c = h2,
        d = h3,
        e = h4,
        f = h5,
        g = h6,
        h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 =
          ((e >>> 6) | (e << 26)) ^
          ((e >>> 11) | (e << 21)) ^
          ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + SHA256_K[i] + W[i]) >>> 0;
        const S0 =
          ((a >>> 2) | (a << 30)) ^
          ((a >>> 13) | (a << 19)) ^
          ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g;
        g = f;
        f = e;
        e = (d + t1) >>> 0;
        d = c;
        c = b;
        b = a;
        a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0;
      h1 = (h1 + b) >>> 0;
      h2 = (h2 + c) >>> 0;
      h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0;
      h5 = (h5 + f) >>> 0;
      h6 = (h6 + g) >>> 0;
      h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7]
      .map((n) => n.toString(16).padStart(8, "0"))
      .join("");
  }
  // Offline readiness & Service Worker coordination (fast shell install + background data packs).
  let swRegistrationPromise = null;
  let lastOfflineStatus = null;
  let autoWarmSent = false;
  const isOnline = () =>
    typeof navigator === "undefined" || navigator.onLine !== false;
  function swSupported() {
    return (
      typeof navigator !== "undefined" &&
      "serviceWorker" in navigator &&
      location.protocol !== "file:"
    );
  }
  async function activeWorker({ waitForReady = false } = {}) {
    if (!swSupported()) return null;
    if (navigator.serviceWorker.controller)
      return navigator.serviceWorker.controller;
    try {
      const reg =
        (await swRegistrationPromise) ||
        (await navigator.serviceWorker.getRegistration());
      if (reg?.active) return reg.active;
      if (waitForReady) {
        const readyReg = await Promise.race([
          navigator.serviceWorker.ready.catch(() => null),
          new Promise((resolve) => setTimeout(() => resolve(null), 4000)),
        ]);
        return navigator.serviceWorker.controller || readyReg?.active || null;
      }
      return null;
    } catch {
      return null;
    }
  }
  async function getOfflineStatus() {
    const baseStatus = {
      supported: swSupported(),
      controlled: Boolean(swSupported() && navigator.serviceWorker.controller),
      online: isOnline(),
      unlockReady: false,
      appReady: false,
      cachedCore: 0,
      totalCore: 0,
      cachedData: 0,
      totalData: 0,
      warming: false,
      packs: {},
    };
    const worker = await activeWorker();
    if (!worker) return baseStatus;
    return new Promise((resolve) => {
      let settled = false;
      const done = (val) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        lastOfflineStatus = val;
        resolve(val);
      };
      const timer = setTimeout(() => done(baseStatus), 2500);
      try {
        const channel = new MessageChannel();
        channel.port1.onmessage = (event) => {
          const data = event.data || {};
          done({
            ...baseStatus,
            ...data,
            online: isOnline(),
            controlled: Boolean(navigator.serviceWorker.controller),
          });
        };
        worker.postMessage({ type: "GET_OFFLINE_STATUS" }, [channel.port2]);
      } catch {
        done(baseStatus);
      }
    });
  }
  async function downloadAllOffline({ persist = false } = {}) {
    if (persist) {
      try {
        await navigator.storage?.persist?.();
      } catch {}
    }
    const worker = await activeWorker({ waitForReady: true });
    if (!worker || !isOnline()) return getOfflineStatus();
    try {
      worker.postMessage({ type: "WARM_OFFLINE_DATA" });
    } catch {}
    return getOfflineStatus();
  }
  function triggerBackgroundWarm() {
    if (!isOnline() || !swSupported()) return;
    activeWorker({ waitForReady: true }).then((worker) => {
      if (!worker || !isOnline()) return;
      try {
        worker.postMessage({ type: "WARM_OFFLINE_DATA" });
      } catch {}
    });
  }
  function formatOfflineSummary(st) {
    if (!st) return isOnline() ? "Checking offline storage…" : "Offline mode";
    if (!st.supported)
      return isOnline()
        ? "Offline caching needs HTTPS or localhost."
        : "Offline mode (local files)";
    const conn = st.online ? "Online" : "Offline";
    if (!st.appReady) {
      if (st.unlockReady && st.totalCore) {
        return st.warming
          ? conn +
              " · Unlock ready · Saving apps (" +
              st.cachedCore +
              "/" +
              st.totalCore +
              ")…"
          : conn +
              " · Unlock ready · " +
              st.cachedCore +
              "/" +
              st.totalCore +
              " app files saved";
      }
      return conn + " · Preparing apps for offline use…";
    }
    if (st.totalData && st.cachedData >= st.totalData)
      return conn + " · Ready offline (apps + all packs saved)";
    if (st.warming)
      return (
        conn +
        " · Apps ready · Saving offline packs (" +
        st.cachedData +
        "/" +
        st.totalData +
        ")…"
      );
    if (st.totalData)
      return (
        conn +
        " · Apps ready · " +
        st.cachedData +
        "/" +
        st.totalData +
        " offline packs saved"
      );
    return conn + " · Apps ready offline";
  }
  function offlineSetting() {
    const box = el("div", { class: "offline-setting" });
    const heading = el("h3", { text: "Offline access" });
    const summary = el("p", {
      class: "muted",
      role: "status",
      text: formatOfflineSummary(lastOfflineStatus),
    });
    const btn = el("button", {
      text: "⬇ Save all offline packs",
      onclick: async () => {
        btn.disabled = true;
        summary.textContent = "Saving stories, dictionaries, hanzi & OCR for offline use…";
        await downloadAllOffline({ persist: true });
        refresh();
      },
    });
    async function refresh(known = null) {
      const st = known || (await getOfflineStatus());
      summary.textContent = formatOfflineSummary(st);
      const complete =
        st.appReady && st.totalData > 0 && st.cachedData >= st.totalData;
      btn.hidden = !st.supported || !st.online || complete;
      btn.disabled = Boolean(st.warming);
      btn.textContent = st.warming
        ? "Saving offline packs…"
        : "⬇ Save all offline packs";
    }
    document.addEventListener("babyofflinestatus", (event) =>
      refresh(event.detail),
    );
    window.addEventListener("online", () => refresh());
    window.addEventListener("offline", () => refresh());
    box.append(heading, summary, btn);
    refresh();
    return box;
  }
  if (swSupported()) {
    navigator.serviceWorker.addEventListener("message", (event) => {
      if (event.data?.type === "OFFLINE_STATUS") {
        lastOfflineStatus = {
          supported: true,
          controlled: Boolean(navigator.serviceWorker.controller),
          online: isOnline(),
          ...event.data,
        };
        document.dispatchEvent(
          new CustomEvent("babyofflinestatus", { detail: lastOfflineStatus }),
        );
      }
    });
    const hadController = Boolean(navigator.serviceWorker.controller);
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (!autoWarmSent) {
        autoWarmSent = true;
        triggerBackgroundWarm();
      }
      getOfflineStatus().then((st) => {
        document.dispatchEvent(
          new CustomEvent("babyofflinestatus", { detail: st }),
        );
      });
      if (hadController) {
        document.dispatchEvent(new CustomEvent("babyappupdated"));
        status(
          "App updated in the background. Refresh when ready for the latest version.",
        );
      }
    });
    window.addEventListener("online", () => triggerBackgroundWarm());
    swRegistrationPromise = navigator.serviceWorker
      .register(new URL("sw.js", rootUrl), { updateViaCache: "none" })
      .then((reg) => {
        const kick = () => {
          if (!autoWarmSent && (navigator.serviceWorker.controller || reg.active)) {
            autoWarmSent = true;
            triggerBackgroundWarm();
          }
        };
        kick();
        navigator.serviceWorker.ready.then(kick).catch(() => {});
        return reg;
      })
      .catch(() => null);
  }
  const offline = {
    isOnline,
    getStatus: getOfflineStatus,
    downloadAll: (opts) => downloadAllOffline(opts),
    formatSummary: formatOfflineSummary,
  };
  // Keep the existing password and URL access behavior on desktop and mobile.
  const UNLOCK_HASH =
    "56965e2a1a995c74da500088947af11dfa27951cc350d0b97d0633075969c31b";
  const unlockInput = document.getElementById("unlockInput");
  const lockedEl = document.getElementById("locked");
  const contentEl = document.getElementById("content");
  if (unlockInput && (history.state?.libraryOpen || readSession("unlocked") === "1")) {
    lockedEl?.remove();
    if (contentEl) contentEl.hidden = false;
    writeSession("unlocked", "1");
    try {
      if (!history.state?.libraryOpen) {
        history.replaceState({ ...history.state, libraryOpen: true }, "");
      }
    } catch {}
  } else if (unlockInput) {
    let unlocked = false;
    let composing = false;
    const matchesPassword = (raw, caretEnd = raw.length) => {
      if (!raw) return false;
      const slices = [raw];
      if (
        typeof caretEnd === "number" &&
        caretEnd > 0 &&
        caretEnd < raw.length
      ) {
        slices.push(raw.slice(0, caretEnd));
      }
      const seen = new Set();
      for (const piece of slices) {
        const variants = [piece];
        const trimmed = piece.trim();
        if (trimmed && trimmed !== piece) variants.push(trimmed);
        for (const text of variants) {
          if (!seen.has(text)) {
            seen.add(text);
            if (sha256Hex(text) === UNLOCK_HASH) return true;
          }
          // Recover cleanly when stray or mistyped characters precede the password on the blank screen.
          const start = Math.max(1, text.length - 64);
          for (let i = start; i < text.length; i++) {
            const sub = text.slice(i);
            if (seen.has(sub)) continue;
            seen.add(sub);
            if (sha256Hex(sub) === UNLOCK_HASH) return true;
          }
        }
      }
      return false;
    };
    const pinCaretEnd = () => {
      try {
        const end = unlockInput.value.length;
        unlockInput.setSelectionRange(end, end);
      } catch {}
    };
    const togglePasswordBtn = document.getElementById("togglePasswordBtn");
    const statusEl = document.getElementById("status");
    const defaultStatusText = statusEl ? statusEl.textContent : "";
    const resetStatusHint = () => {
      if (statusEl && statusEl.textContent !== defaultStatusText) {
        statusEl.textContent = defaultStatusText;
      }
    };
    const showRetryHint = () => {
      if (statusEl && defaultStatusText) {
        statusEl.textContent = "Hmm, that wasn’t it—try again.";
      }
    };
    const onTogglePassword = () => {
      const showing = unlockInput.type === "text";
      unlockInput.type = showing ? "password" : "text";
      togglePasswordBtn.setAttribute("aria-pressed", String(!showing));
      togglePasswordBtn.setAttribute(
        "aria-label",
        showing ? "Show password" : "Hide password",
      );
      togglePasswordBtn.title = showing ? "Show password" : "Hide password";
      focusUnlock(true);
    };
    const cleanup = () => {
      document.removeEventListener("keydown", onDocKeyDown);
      document.removeEventListener("paste", onDocPaste);
      lockedEl?.removeEventListener("click", onLockedGesture);
      lockedEl?.removeEventListener("touchend", onLockedGesture);
      togglePasswordBtn?.removeEventListener("click", onTogglePassword);
      unlockInput.removeEventListener("input", checkUnlock);
      unlockInput.removeEventListener("change", checkUnlock);
      unlockInput.removeEventListener("beforeinput", onBeforeInput);
      unlockInput.removeEventListener("compositionstart", onCompositionStart);
      unlockInput.removeEventListener("compositionend", onCompositionEnd);
    };
    const openLibrary = () => {
      if (unlocked) return;
      unlocked = true;
      cleanup();
      lockedEl?.remove();
      if (contentEl) contentEl.hidden = false;
      writeSession("unlocked", "1");
      try {
        history.replaceState({ ...history.state, libraryOpen: true }, "");
      } catch {}
      triggerBackgroundWarm();
    };
    const checkUnlock = () => {
      if (unlocked) return false;
      if (!unlockInput.isConnected) {
        cleanup();
        return false;
      }
      const val = unlockInput.value;
      const caretEnd =
        typeof unlockInput.selectionEnd === "number"
          ? unlockInput.selectionEnd
          : val.length;
      if (matchesPassword(val, caretEnd)) {
        openLibrary();
        return true;
      }
      if (val.length > 256 && !composing) {
        const keepEnd = caretEnd > 0 ? caretEnd : val.length;
        unlockInput.value = val.slice(Math.max(0, keepEnd - 128), keepEnd);
        pinCaretEnd();
      }
      return false;
    };
    const focusUnlock = (fromUserGesture = false) => {
      if (unlocked || !unlockInput.isConnected) {
        cleanup();
        return;
      }
      if (document.activeElement !== unlockInput) {
        unlockInput.focus({ preventScroll: true });
      }
      pinCaretEnd();
      if (fromUserGesture) {
        try {
          navigator.virtualKeyboard?.show?.();
        } catch {}
      }
    };
    const onLockedGesture = (event) => {
      if (event?.target?.closest?.("button")) return;
      focusUnlock(true);
    };
    const onCompositionStart = () => {
      composing = true;
    };
    const onCompositionEnd = () => {
      composing = false;
      checkUnlock();
    };
    const onBeforeInput = (event) => {
      if (unlocked || !unlockInput.isConnected) {
        cleanup();
        return;
      }
      if (
        event.inputType === "insertLineBreak" ||
        event.inputType === "insertParagraph"
      ) {
        event.preventDefault();
        if (!checkUnlock()) {
          unlockInput.value = "";
          showRetryHint();
        }
      } else {
        resetStatusHint();
      }
    };
    const onDocKeyDown = (event) => {
      if (unlocked || !unlockInput.isConnected) {
        cleanup();
        return;
      }
      if (event.isComposing || event.key === "Process") return;
      const key = typeof event.key === "string" ? event.key : "";
      const isEnter = key === "Enter" || event.keyCode === 13;
      if (key === "Unidentified" && !isEnter) return;
      if (event.target === unlockInput) {
        if (isEnter) {
          event.preventDefault();
          if (!checkUnlock()) {
            unlockInput.value = "";
            showRetryHint();
          }
        } else if (key === "Escape") {
          event.preventDefault();
          unlockInput.value = "";
          resetStatusHint();
        } else {
          resetStatusHint();
        }
        return;
      }
      const hasModifier = event.ctrlKey || event.metaKey || event.altKey;
      const isAltGrChar =
        key.length === 1 &&
        (Boolean(event.getModifierState?.("AltGraph")) ||
          (event.ctrlKey && event.altKey && !event.metaKey));
      const isMacOptionChar =
        key.length === 1 &&
        event.altKey &&
        !event.ctrlKey &&
        !event.metaKey &&
        key.charCodeAt(0) > 127;
      if (hasModifier && !isAltGrChar && !isMacOptionChar) return;
      if (isEnter) {
        event.preventDefault();
        if (!checkUnlock()) {
          unlockInput.value = "";
          showRetryHint();
        }
        return;
      }
      if (key === "Escape") {
        event.preventDefault();
        unlockInput.value = "";
        resetStatusHint();
        return;
      }
      resetStatusHint();
      if (key === "Backspace") {
        event.preventDefault();
        focusUnlock();
        unlockInput.value = unlockInput.value.slice(0, -1);
        checkUnlock();
        return;
      }
      if (key.length === 1) {
        event.preventDefault();
        focusUnlock();
        unlockInput.value += key;
        checkUnlock();
      }
    };
    const onDocPaste = (event) => {
      if (unlocked || !unlockInput.isConnected) {
        cleanup();
        return;
      }
      if (event.target === unlockInput) return;
      const text = event.clipboardData?.getData("text");
      if (!text) return;
      event.preventDefault();
      focusUnlock();
      unlockInput.value += text;
      checkUnlock();
    };
    unlockInput.addEventListener("input", checkUnlock);
    unlockInput.addEventListener("change", checkUnlock);
    unlockInput.addEventListener("beforeinput", onBeforeInput);
    unlockInput.addEventListener("compositionstart", onCompositionStart);
    unlockInput.addEventListener("compositionend", onCompositionEnd);
    lockedEl?.addEventListener("click", onLockedGesture);
    lockedEl?.addEventListener("touchend", onLockedGesture);
    togglePasswordBtn?.addEventListener("click", onTogglePassword);
    document.addEventListener("keydown", onDocKeyDown);
    document.addEventListener("paste", onDocPaste);
    focusUnlock();
    if (unlockInput.value) checkUnlock();
  }
  return {
    save,
    load,
    getVoices,
    voiceMatches,
    rankVoices,
    chooseVoice,
    voicePreference,
    setVoicePreference,
    isLowQualityVoice,
    cleanSpeechText,
    cleanChineseGloss,
    speechMode,
    tier,
    setTier,
    sfx,
    speak,
    speakSequence,
    speakChinese,
    speakMultilingual,
    stop,
    el,
    setTheme,
    shell,
    companionCourse,
    languageSelect,
    chineseSetting,
    voiceLang,
    status,
    offline,
  };
})();
