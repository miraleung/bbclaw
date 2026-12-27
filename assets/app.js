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
  const localeTag = (lang) => String(lang || "").replaceAll("_", "-").toLowerCase();
  const isCantonese = (tag) =>
    /^(?:yue|zh-(?:yue|(?:hant-)?(?:hk|mo)))(?:-|$)/.test(tag);
  function voiceMatches(voice, lang) {
    const requested = localeTag(lang), available = localeTag(voice.lang);
    if (isCantonese(requested)) return isCantonese(available);
    if (/^(?:zh|cmn)(?:-|$)/.test(requested))
      return /^(?:zh|cmn)(?:-|$)/.test(available) &&
        !isCantonese(available) &&
        !/^zh-(?:tw|hant)(?:-|$)/.test(available);
    return requested.split("-")[0] === available.split("-")[0];
  }
  async function pump() {
    if (running) return;
    running = true;
    while (tasks.length) {
      const job = tasks.shift(),
        token = generation;
      if (!synth || !window.SpeechSynthesisUtterance) {
        job.end?.();
        job.resolve(false);
        continue;
      }
      let ok = true;
      for (const item of job.items) {
        if (token !== generation) break;
        const lang = item.lang || "en-CA";
        const voices = getVoices().filter((v) => voiceMatches(v, lang));
        const chosen =
          voices.find((v) => v.voiceURI === item.voiceURI) ||
          voices.find((v) => localeTag(v.lang) === localeTag(lang)) ||
          voices[0];
        if (isCantonese(localeTag(lang)) && !chosen) {
          ok = false;
          continue;
        }
        const success = await new Promise((resolve) => {
          const utterance = new SpeechSynthesisUtterance(item.text);
          if (chosen) utterance.voice = chosen;
          utterance.lang = chosen?.lang || lang;
          utterance.rate = load("rate", 0.85);
          utterance.onstart = () => job.start?.();
          utterance.onboundary = (event) => job.boundary?.(event);
          const finish = (value) => {
            if (active?.utterance === utterance) active = null;
            resolve(value);
          };
          utterance.onend = () => finish(true);
          utterance.onerror = () => finish(false);
          active = { utterance, finish };
          synth.speak(utterance);
        });
        ok = ok && success;
        if (!success) break;
      }
      job.end?.();
      job.resolve(ok);
    }
    running = false;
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
    const appId=location.pathname.match(/baby_([a-z_]+)\//)?.[1];
    if(appId){
      header.insertBefore(el("a",{class:"button practice-link",href:"../play/index.html?practice="+appId,text:"✦ Games"}),header.lastChild);
    }
    document.body.append(header, main, dialog);
    return { main, dialog };
  }
  function status(message) {
    const target = document.getElementById("status");
    if (target) target.textContent = message;
  }
  function voiceLang(lang) {
    return lang === "zh"
      ? load("chineseVoice", "mandarin") === "cantonese"
        ? "zh-HK"
        : "zh-CN"
      : lang === "fr"
        ? "fr-CA"
        : "en-CA";
  }
  function chineseSetting() {
    const box = el("div");
    const select = el("select", { id: "chineseVoice" });
    select.append(
      el("option", { value: "mandarin", text: "Mandarin 普通话" }),
      el("option", { value: "cantonese", text: "Cantonese 粤语" }),
    );
    select.value = load("chineseVoice", "mandarin");
    const availability = el("p", { class: "muted", role: "status" });
    function update() {
      availability.hidden = select.value !== "cantonese" ||
        getVoices().some((voice) => voiceMatches(voice, "zh-HK"));
      availability.textContent = availability.hidden ? "" :
        "Choose a Cantonese voice in your device’s speech settings to hear Cantonese here.";
    }
    select.onchange = () => {
      save("chineseVoice", select.value);
      update();
      document.dispatchEvent(new Event("babychinesevoicechanged"));
    };
    document.addEventListener("babyvoiceschanged", update);
    function sync() {
      select.value = load("chineseVoice", "mandarin");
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
    speak,
    speakSequence,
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
