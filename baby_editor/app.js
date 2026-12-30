(() => {
  const B = BabyApps,
    V = BabyVocabulary,
    E = B.el;
  const config = {
    en: { speech: "en-CA" },
    fr: { speech: "fr-CA" },
    zhBoth: { speech: "zh-CN", both: true },
    zhPinyin: { speech: "zh-CN" },
    zhCantonese: { speech: "zh-HK" },
  };
  function old(key, fallback) {
    try {
      return localStorage.getItem(key) || fallback;
    } catch {
      return fallback;
    }
  }
  const language = E("select", { id: "language" });
  for (const [value, text] of Object.entries({
    en: "English",
    fr: "Français",
    zhBoth: "中文 · Mandarin + Cantonese",
    zhPinyin: "中文 · Mandarin 普通话",
    zhCantonese: "中文 · Cantonese 粤语",
  }))
    language.append(E("option", { value, text }));
  language.value = config[old("baby_language", "en")]
    ? old("baby_language", "en")
    : "en";
  let lastLanguage = language.value,
    latinFallback = language.value === "fr" ? "fr" : "en",
    chineseMode = language.value.startsWith("zh") ? language.value : "zhBoth";
  const settings = E("div", {}, [
    E("label", { for: "language", text: "Default / ambiguous language" }),
    language,
  ]);
  const size = E("input", {
    id: "size",
    type: "range",
    min: 24,
    max: 120,
    value: old(
      "baby_font_size",
      matchMedia("(max-width:600px)").matches ? 40 : 72,
    ),
  });
  settings.append(E("label", { for: "size", text: "Text size" }), size);
  const { main } = B.shell({
    title: "Word Garden",
    icon: "📝",
    subtitle: "Type a word, add a space, and listen to it grow.",
    settings,
    help: "Tap the writing area to type. A space, punctuation, or Enter reads each finished word. Tap a word to hear it again. Chinese input also speaks when you finish composing a word. Words wait their turn; Mandarin finishes before Cantonese begins. Numbers keep the last language. English/French words use our vocabulary; ambiguous words follow the default language. There are no hidden gestures or focus shortcuts.",
  });
  const editor = E("textarea", {
    id: "editor",
    class: "editor-text",
    "aria-label": "Write words here",
    placeholder: "Hello!  Bonjour!  你好！",
    spellcheck: "false",
    autocapitalize: "off",
    autocomplete: "off",
    autocorrect: "off",
    rows: 6,
  });
  const mirror = E("div", { class: "editor-mirror", "aria-hidden": "true" });
  const wrap = E("div", { class: "editor-wrap" }, [mirror, editor]);
  const status = E("p", {
    id: "status",
    class: "status",
    role: "status",
    text: "Tap to type. Finish a word with a space.",
  });
  const pronunciation=E("div",{class:"pinyin editor-pronunciation"});
  main.append(
    E("div", { class: "controls" }, [
      E("span", { class: "tag", text: "🗣 ENGLISH · FRANÇAIS · 中文" }),
      E("button", { text: "🔊 Read all", onclick: readAll }),
      E("button", {
        text: "■ Stop",
        onclick: () => {
          B.stop();
          B.status("Speaking stopped.");
        },
      }),
    ]),
    wrap,pronunciation,
    E("div", { class: "editor-caption" }, [
      E("span", { text: "🌱 Every little word is a new discovery." }),
      E("span", { text: "Space to speak · Tap a word to repeat" }),
    ]),
    status,
  );
  function updateSize() {
    wrap.style.setProperty("--editor-size", size.value + "px");
  }
  size.oninput = () => {
    updateSize();
    try {
      localStorage.setItem("baby_font_size", size.value);
    } catch {}
  };
  updateSize();
  language.onchange = () => {
    lastLanguage = language.value;
    if (language.value.startsWith("zh")) chineseMode = language.value;
    else latinFallback = language.value;
    try {
      localStorage.setItem("baby_language", language.value);
    } catch {}
  };
  let previous = "",
    composing = false,
    composingStart = 0,
    current = null,
    lastComposition = null;
  const tracked = new Set();
  function paint() {
    pronunciation.textContent=PinyinGuide.reading(editor.value);
    mirror.replaceChildren();
    if (
      current?.valid &&
      editor.value.slice(current.start, current.end) === current.text
    ) {
      mirror.append(
        document.createTextNode(editor.value.slice(0, current.start)),
        E("mark", { text: current.text }),
        document.createTextNode(editor.value.slice(current.end) + "\n"),
      );
    } else mirror.textContent = editor.value + "\n";
    mirror.scrollTop = editor.scrollTop;
    mirror.scrollLeft = editor.scrollLeft;
  }
  function adjust(oldText, newText) {
    let start = 0;
    while (
      start < oldText.length &&
      start < newText.length &&
      oldText[start] === newText[start]
    )
      start++;
    let oldEnd = oldText.length,
      newEnd = newText.length;
    while (
      oldEnd > start &&
      newEnd > start &&
      oldText[oldEnd - 1] === newText[newEnd - 1]
    ) {
      oldEnd--;
      newEnd--;
    }
    const delta = newEnd - oldEnd;
    for (const r of tracked) {
      if (r.end <= start) continue;
      if (r.start >= oldEnd) {
        r.start += delta;
        r.end += delta;
      } else r.valid = false;
    }
    return start;
  }
  function modeFor(text) {
    if (/^[\d\s.,+-]+$/.test(text)) return lastLanguage;
    const detected = V.detect(text, latinFallback);
    lastLanguage = detected === "zh" ? chineseMode : detected;
    return lastLanguage;
  }
  function say(start, end) {
    const text = editor.value.slice(start, end);
    if (!text.trim()) return;
    const mode = modeFor(text),
      cfg = config[mode];
    const r = { start, end, text, valid: true };
    tracked.add(r);
    const globalMode = B.speechMode ? B.speechMode() : "all";
    const hasHan = /\p{Script=Han}/u.test(text);
    const hasLatin = /\p{Script=Latin}/u.test(text);
    let items;
    if (globalMode === "zh" || globalMode === "yue") {
      if (hasLatin && !hasHan) items = [{ text, lang: cfg.speech }];
      else items = [{ text, lang: globalMode === "yue" ? "zh-HK" : "zh-CN" }];
    } else if (globalMode === "en" || globalMode === "fr") {
      if (hasHan && !hasLatin) items = [{ text, lang: B.voiceLang("zh") }];
      else items = [{ text, lang: globalMode === "fr" ? "fr-CA" : "en-CA" }];
    } else {
      items = [{ text, lang: cfg.speech }];
      if (cfg.both) items.push({ text, lang: "zh-HK" });
    }
    B.speakSequence(items, {
      start: () => {
        current = r;
        paint();
        B.status("Speaking: " + text);
      },
      end: () => {
        tracked.delete(r);
        if (current === r) {
          current = null;
          paint();
        }
      },
    }).then((ok) => {
      if (!ok)
        B.status(
          "Speech unavailable. Check the device voice settings, then tap a word to retry.",
        );
      else if (!current) B.status("Ready for another little word.");
    });
  }
  function completed(from, to) {
    const before = editor.value.slice(0, to);
    const matcher = /[^\s.,!?;:，。！？；：]+(?=[\s.,!?;:，。！？；：])/gu;
    for (const match of before.matchAll(matcher)) {
      const end = match.index + match[0].length;
      if (end < from) continue;
      if (
        lastComposition &&
        match.index === lastComposition.start &&
        match[0] === lastComposition.text
      )
        continue;
      say(match.index, end);
    }
  }
  editor.addEventListener("compositionstart", () => {
    composing = true;
    composingStart = editor.selectionStart;
  });
  editor.addEventListener("compositionend", () => {
    composing = false;
    const end = editor.selectionStart;
    // Composition may replace a selection. Locate only the committed Han run at the caret.
    const match = editor.value.slice(0, end).match(/[\p{Script=Han}]+$/u);
    if (match) {
      const start = Math.max(composingStart, end - match[0].length);
      say(start, end);
      lastComposition = { start, text: editor.value.slice(start, end) };
    }
    previous = editor.value;
    paint();
  });
  editor.addEventListener("input", (event) => {
    const from = adjust(previous, editor.value);
    previous = editor.value;
    paint();
    if (composing || event.isComposing) return;
    if (!event.inputType?.startsWith("delete"))
      completed(from, editor.selectionStart);
    if (
      lastComposition &&
      editor.value.slice(
        lastComposition.start,
        lastComposition.start + lastComposition.text.length,
      ) !== lastComposition.text
    )
      lastComposition = null;
  });
  editor.addEventListener("scroll", paint);
  editor.addEventListener("click", () => {
    const caret = editor.selectionStart;
    if (editor.selectionEnd !== caret) return;
    const delimiter = /[\s.,!?;:，。！？；：]/u;
    let start = caret,
      end = caret;
    while (start > 0 && !delimiter.test(editor.value[start - 1])) start--;
    while (end < editor.value.length && !delimiter.test(editor.value[end]))
      end++;
    if (end > start) say(start, end);
  });
  function readAll() {
    for (const m of editor.value.matchAll(/[^\s.,!?;:，。！？；：]+/gu))
      say(m.index, m.index + m[0].length);
  }
  paint();
})();
