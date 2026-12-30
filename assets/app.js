/* Shared browser-only helpers; speech is queued and never cancels a previous word. */
window.BabyApps = (() => {
  const synth = window.speechSynthesis;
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
      info.textContent =
        (missing.length
          ? "Install a " +
            missing.join(" & ") +
            " voice in device settings for clearest speech. "
          : "") + (picked ? "Active voices: " + picked : "");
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
        select.value !== "cantonese" ||
        getVoices().some((voice) => voiceMatches(voice, "zh-HK"));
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
  // Keep the existing password and URL access behavior. Never steal focus from an input.
  const unlockInput = document.getElementById("unlockInput");
  if (unlockInput && history.state?.libraryOpen) {
    document.getElementById("locked").remove();
    document.getElementById("content").hidden = false;
  } else if (unlockInput) {
    let revision = 0;
    unlockInput.addEventListener("input", async () => {
      const current = ++revision;
      if (!crypto.subtle) {
        status("Open this page with HTTPS or localhost to unlock.");
        return;
      }
      const digest = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(unlockInput.value),
      );
      const hash = Array.from(new Uint8Array(digest), (b) =>
        b.toString(16).padStart(2, "0"),
      ).join("");
      if (
        current === revision &&
        hash ===
          "56965e2a1a995c74da500088947af11dfa27951cc350d0b97d0633075969c31b"
      ) {
        history.replaceState({ ...history.state, libraryOpen: true }, "");
        document.getElementById("locked").remove();
        document.getElementById("content").hidden = false;
      }
    });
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
  };
})();

// Cache the app shell; OCR files are cached locally as they are first used.
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  const script = document.currentScript.src;
  navigator.serviceWorker.register(new URL("../sw.js", script)).catch(() => {});
}
