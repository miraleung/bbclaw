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
    /^(?:yue|zh-(?:yue|(?:hant-)?(?:hk|mo)))(?:-|$)/.test(tag);
  const isCantoneseVoice = (voice) =>
    isCantonese(localeTag(voice.lang)) ||
    /cantonese|sin-?ji|hiumaan|hiugai|wanlung|[粵粤][語语]|廣東話|广东话/i.test(
      voice.name || "",
    );
  const isMandarinTag = (tag) =>
    /^(?:zh|cmn)(?:-|$)/.test(tag) && !isCantonese(tag);
  const noveltyVoice =
    /^(?:eddy|flo|grandma|grandpa|reed|rocko|sandy|shelley|albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|junior|kathy|organ|ralph|superstar|trinoids|whisper|wobble|zarvox|espeak)\b|\b(?:eloquence|espeak|novelty)\b/i;
  const preferredByLang = {
    zh: /ting-?ting|li-?li|yu-?shu|xiaoxiao|yunxi|xiaoyi|huihui|yaoyao|kangkang|putonghua|普通话|mandarin|meijia/i,
    yue: /sin-?ji|hiumaan|hiugai|wanlung|cantonese|[粵粤][語语]|廣東話|广东话/i,
    fr: /am[ée]lie|audrey|thomas|denise|sylvie|antoine|chlo[ée]|l[ée]a|fran[çc]ais|french/i,
    en: /samantha|karen|moira|daniel|tessa|ava|allison|alex|aria|jenny|guy|zira|susan|english/i,
  };
  function voiceMatches(voice, lang) {
    const requested = localeTag(lang),
      available = localeTag(voice.lang);
    if (isCantonese(requested)) return isCantoneseVoice(voice);
    if (isMandarinTag(requested))
      return (
        /^(?:zh|cmn)(?:-|$)/.test(available) && !isCantoneseVoice(voice)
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
      online = typeof navigator === "undefined" || navigator.onLine !== false;
    let score = 0;
    if (noveltyVoice.test(name) || /eloquence|espeak/i.test(uri)) score -= 1000;
    if (!online || localOnly) {
      if (voice.localService === true) score += 260;
      else if (voice.localService === false) score -= 2000;
    } else {
      if (isChromeOrGoogle(label)) score += 260;
      if (voice.localService === false) score += 60;
    }
    if (/premium|enhanced|neural|natural|siri/i.test(label)) score += 120;
    if (voice.default) score += 10;
    if (isCantonese(requested)) {
      if (
        available === "zh-hk" ||
        available === "yue-hk" ||
        available === "zh-hant-hk"
      )
        score += 45;
      else if (isCantonese(available)) score += 30;
      if (preferredByLang.yue.test(name)) score += 80;
      return score;
    }
    if (isMandarinTag(requested)) {
      if (/^(?:zh-cn|cmn-hans-cn|zh-hans-cn)$/.test(available)) score += 60;
      else if (/^(?:zh-hans|cmn-hans|zh-sg|cmn)$/.test(available)) score += 40;
      else if (/^zh$/.test(available)) score += 25;
      else if (/^zh-(?:tw|hant)/.test(available)) score += 10;
      if (preferredByLang.zh.test(name)) score += 80;
      return score;
    }
    const base = requested.split("-")[0];
    if (available === requested) score += 40;
    else if (available.startsWith(base + "-")) score += 20;
    if (preferredByLang[base]?.test(name)) score += 70;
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
  function chooseVoice(lang, preferredURI = null, opts = {}) {
    const voices = rankVoices(lang, opts);
    return (
      (preferredURI && voices.find((v) => v.voiceURI === preferredURI)) ||
      voices[0] ||
      null
    );
  }
  function waitForVoices() {
    if (!synth || getVoices().length) return Promise.resolve();
    return new Promise((resolve) => {
      const done = () => {
        clearTimeout(timer);
        synth.removeEventListener?.("voiceschanged", done);
        resolve();
      };
      const timer = setTimeout(done, 200);
      synth.addEventListener?.("voiceschanged", done);
    });
  }
  function cleanSpeechText(text) {
    return String(text || "")
      .replace(/[\p{Extended_Pictographic}\uFE0F\u200D□■▶★✦↻↶↺▦🔊→←↑↓]/gu, " ")
      .replace(/\s+/g, " ")
      .trim();
  }
  async function pump() {
    if (running) return;
    running = true;
    try {
      while (tasks.length) {
        const job = tasks.shift(),
          token = generation;
        if (!synth || !window.SpeechSynthesisUtterance) {
          job.end?.();
          job.resolve(false);
          continue;
        }
        if (!getVoices().length) await waitForVoices();
        let ok = true;
        for (const item of job.items) {
          if (token !== generation) break;
          const text = String(item.text || "").trim();
          if (!text) continue;
          const lang = (item.lang || "en-CA").replaceAll("_", "-");
          const chosen = chooseVoice(lang, item.voiceURI);
          if (isCantonese(localeTag(lang)) && !chosen) {
            ok = false;
            continue;
          }
          const speakOnce = (voice) =>
            new Promise((resolve) => {
              let settled = false;
              const utterance = new SpeechSynthesisUtterance(text);
              const finish = (value, error = "") => {
                if (settled) return;
                settled = true;
                if (active?.utterance === utterance) {
                  active = null;
                  document.dispatchEvent(
                    new CustomEvent("babyspeechactive", { detail: null }),
                  );
                }
                resolve({ ok: value, error });
              };
              try {
                if (voice) utterance.voice = voice;
                utterance.lang = lang;
                utterance.rate = Math.max(0.5, Math.min(1.2, Number(load("rate", 0.85)) || 0.85));
                utterance.onstart = () => {
                  document.dispatchEvent(
                    new CustomEvent("babyspeechactive", { detail: { lang, text } }),
                  );
                  job.start?.();
                };
                utterance.onboundary = (event) => job.boundary?.(event);
                utterance.onend = () => finish(true);
                utterance.onerror = (event) => finish(false, String(event?.error || ""));
                active = { utterance, finish: (v) => finish(v, "canceled") };
                synth.speak(utterance);
              } catch (err) {
                finish(false, err?.message || "synthesis-failed");
              }
            });
          let result = await speakOnce(chosen);
          const canceled =
            token !== generation ||
            result.error === "canceled" ||
            result.error === "interrupted";
          if (!result.ok && !canceled && chosen && chosen.localService === false) {
            const fallback = chooseVoice(lang, null, { localOnly: true });
            if (fallback && fallback !== chosen) {
              result = await speakOnce(fallback);
            }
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
    synth?.cancel();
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
    function update() {
      select.value = speechMode();
      const m = select.value;
      const missing = [];
      if ((m === "all" || m === "zh") && !chooseVoice("zh-CN"))
        missing.push("Mandarin");
      if ((m === "all" || m === "yue") && !chooseVoice("zh-HK"))
        missing.push("Cantonese");
      const picked = [
        ["EN", chooseVoice("en-CA")],
        ["FR", chooseVoice("fr-CA")],
        ["普通话", chooseVoice("zh-CN")],
        ["粤语", chooseVoice("zh-HK")],
      ]
        .filter(([, v]) => v)
        .map(([tag, v]) => tag + ": " + v.name)
        .join(" · ");
      const offlineNote =
        typeof navigator !== "undefined" && navigator.onLine === false
          ? "Offline · using device voices. "
          : "";
      info.textContent =
        offlineNote +
        (missing.length
          ? "Install a " +
            missing.join(" & ") +
            " voice in device settings for clearest speech. "
          : "") +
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
    window.addEventListener("pageshow", update);
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    window.addEventListener("storage", (event) => {
      if (event.key !== "babyApps_speechMode") return;
      update();
      document.dispatchEvent(new Event("babyspeechmodechanged"));
    });
    update();
    box.append(
      el("label", { for: "speechMode", text: "Spoken voices" }),
      select,
      info,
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
      const lang = event.detail?.lang || "";
      quickVoice.classList.toggle("is-speaking", Boolean(lang));
      if (lang) quickVoice.dataset.speakingLang = lang;
      else delete quickVoice.dataset.speakingLang;
    });
    window.addEventListener("pageshow", () => {
      quickVoice.value = speechMode();
    });
    const appId=location.pathname.match(/baby_([a-z_]+)\//)?.[1];
    header.insertBefore(quickVoice, header.lastChild);
    if(appId){
      const practiceAlias = {
        music: "music_theory",
        editor: "writing",
        emoji: "alphabet",
        pictogram: "mandarin",
        translate: "mandarin",
        camera: "hanzi",
        reader: "writing",
        circuits: "electricity",
        electrical: "electricity",
        mechanical: "physical",
        civil: "civil",
        cars: "physical",
        self_driving: "vision",
        survival: "biology",
      };
      const target = practiceAlias[appId];
      const href = target
        ? "../play/index.html?app=" + target
        : "../play/index.html?practice=" + appId;
      header.insertBefore(el("a",{class:"button practice-link",href,text:"✦ Games"}),header.lastChild);
    }
    document.body.append(header, main, dialog);
    return { main, dialog };
  }
  function status(message) {
    const target = document.getElementById("status");
    if (target) target.textContent = message;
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
    const cleanup = () => {
      document.removeEventListener("keydown", onDocKeyDown);
      document.removeEventListener("paste", onDocPaste);
      lockedEl?.removeEventListener("click", onLockedGesture);
      lockedEl?.removeEventListener("touchend", onLockedGesture);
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
    const onLockedGesture = () => focusUnlock(true);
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
        if (!checkUnlock()) unlockInput.value = "";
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
          if (!checkUnlock()) unlockInput.value = "";
        } else if (key === "Escape") {
          event.preventDefault();
          unlockInput.value = "";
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
        if (!checkUnlock()) unlockInput.value = "";
        return;
      }
      if (key === "Escape") {
        event.preventDefault();
        unlockInput.value = "";
        return;
      }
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
    cleanSpeechText,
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
    languageSelect,
    chineseSetting,
    voiceLang,
    status,
    offline,
  };
})();
