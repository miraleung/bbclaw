(() => {
  const B = BabyApps,
    V = BabyVocabulary,
    E = B.el;
  const { main } = B.shell({
    title: "Word Bridge",
    icon: "🌍",
    subtitle: "A little word can travel a long way.",
    help: "Type a word or phrase. Known vocabulary translates automatically and speaks the other two languages. Try hello, butterfly, or thank you. Offline translations cover our curated vocabulary, not arbitrary sentences. Choose the source language for unfamiliar or ambiguous text. Try online sends only this text to MyMemory, an external service with daily limits. History stays in this browser. No hidden shortcuts.",
    settings: B.chineseSetting(),
  });
  const source = E("select", { "aria-label": "Input language" });
  for (const [value, text] of Object.entries({
    auto: "Detect · English if unsure",
    en: "English",
    fr: "Français",
    zh: "中文",
  }))
    source.append(E("option", { value, text }));
  const input = E("textarea", {
    id: "translationInput",
    rows: 3,
    placeholder: "Hello · Bonjour · 你好",
    "aria-label": "Text to translate",
    maxlength: 500,
  });
  const status = E("p", {
    id: "status",
    role: "status",
    class: "status",
    text: "Try one of " + V.words.length + " offline words and phrases.",
  });
  const outputs = E("div"),
    history = E("div", { class: "history-list" });
  let version = 0,
    timer,
    controller,
    current = null;
  const online = E("button", {
    text: "🌐 Try online · sends text",
    hidden: "",
    onclick: () => translate(true),
  });
  main.append(
    E("section", { class: "panel" }, [
      E("label", { for: "translationInput", text: "Your word or phrase" }),
      input,
      E("div", { class: "controls" }, [
        source,
        E("button", {
          class: "primary",
          text: "✨ Translate",
          onclick: () => translate(false),
        }),
        online,
        E("button", { text: "■ Stop speech", onclick: B.stop }),
      ]),
      status,
    ]),
    outputs,
    E("div", { class: "section-heading", style: "margin:28px 0 16px" }, [
      E("h2", { text: "Our word collection" }),
      E("button", {
        text: "Clear history",
        onclick: () => {
          B.save("translationHistory", []);
          renderHistory();
        },
      }),
    ]),
    history,
  );
  const dictionaryInput = E("input", {
    type: "search",
    placeholder: "Try hypothesis, photosynthesis, démocratie…",
    "aria-label": "Dictionary word",
  });
  const dictionarySource = B.languageSelect("dictionaryLanguage");
  dictionarySource.setAttribute("aria-label", "Dictionary source language");
  const dictionaryOutput = E("div", { class: "dictionary-results" });
  const dictionaryStatus = E("p", {
    class: "status",
    role: "status",
    text: "Look up deeper school words with meanings and everyday alternatives.",
  });
  let lookupVersion = 0;
  const dictionaryForm = E("form", { class: "controls" }, [
    dictionaryInput,
    dictionarySource,
    E("button", { class: "primary", type: "submit", text: "📚 Look up" }),
  ]);
  const dictionaryPanel = E("details", { class: "panel extended-dictionary" }, [
    E("summary", { text: "📚 Big dictionary · look up more words" }),
    E("p", {
      class: "muted",
      text: "English, French, and Chinese word lookup, including advanced school vocabulary. Choose the word’s language. Different meanings appear separately.",
    }),
    dictionaryForm,
    dictionaryStatus,
    dictionaryOutput,
    E("p", { class: "small-note" }, [
      document.createTextNode(
        "WikDict / Wiktionary via DBnary · adapted data · ",
      ),
      E("a", {
        href: "https://creativecommons.org/licenses/by-sa/4.0/",
        text: "CC BY-SA 4.0",
      }),
      document.createTextNode(" · "),
      E("a", {
        href: "../assets/dictionary/README.md",
        text: "Sources and changes",
      }),
    ]),
  ]);
  main.append(dictionaryPanel);
  dictionaryInput.oninput = () => {
    lookupVersion++;
    dictionaryOutput.replaceChildren();
    dictionaryStatus.textContent = "Ready to look up your word.";
  };
  dictionarySource.addEventListener("change", dictionaryInput.oninput);
  dictionaryForm.onsubmit = async (event) => {
    event.preventDefault();
    const word = dictionaryInput.value.trim(),
      id = ++lookupVersion,
      language = dictionarySource.value;
    if (!word) return;
    dictionaryOutput.replaceChildren();
    dictionaryStatus.textContent = "Opening the local dictionary…";
    try {
      const results = await BabyDictionary.lookup(word, language);
      if (id !== lookupVersion) return;
      let count = 0;
      for (const { target, entries } of results) {
        const section = E("section", { class: "translation-card" }, [
          E("h3", {
            text: { en: "English", fr: "Français", zh: "中文" }[target],
          }),
        ]);
        if (!entries.length)
          section.append(E("p", { text: "No entry for this language pair." }));
        for (const [sense, list] of entries) {
          count++;
          const terms = list.split(" | ");
          const entry = E("div", { class: "dictionary-sense" }, [
            E("p", { text: sense || "Translation" }),
          ]);
          const cleanZhTerms = [];
          for (const term of terms) {
            const spokenTerm =
              target === "zh" ? B.cleanChineseGloss(term) : term;
            if (target === "zh" && !spokenTerm) continue;
            if (target === "zh") cleanZhTerms.push(spokenTerm);
            entry.append(
              E("button", {
                text: (target === "zh" ? spokenTerm : term) + " 🔊",
                onclick: () => {
                  B.stop();
                  if (target === "zh") B.speakChinese(spokenTerm);
                  else B.speak(term, B.voiceLang(target));
                },
              }),
            );
          }
          if (target === "zh" && !cleanZhTerms.length) continue;
          if (target === "zh")
            entry.append(
              E("p", { class: "pinyin", text: V.pinyin(cleanZhTerms.join(" · ")) }),
            );
          section.append(entry);
        }
        dictionaryOutput.append(section);
      }
      dictionaryStatus.textContent = count
        ? "Dictionary meanings for “" +
          word +
          "”. Choose the meaning that fits your context."
        : "No exact entry. Check the spelling or source language; sentence translation is available above.";
    } catch (error) {
      if (id === lookupVersion) dictionaryStatus.textContent = error.message;
    }
  };
  function renderHistory() {
    history.replaceChildren(
      ...B.load("translationHistory", []).map((r) =>
        E("button", {
          text: (r.emoji || "💬") + " " + r.original,
          onclick: () => {
            input.value = r.original;
            source.value = r.source;
            invalidate();
            display(r, false);
          },
        }),
      ),
    );
  }
  function invalidate() {
    version++;
    clearTimeout(timer);
    controller?.abort();
    current = null;
    outputs.replaceChildren();
    online.hidden = true;
  }
  function display(result, speak = true) {
    current = result;
    outputs.replaceChildren();
    for (const [lang, label] of Object.entries({
      en: "English",
      fr: "Français",
      zh: "中文",
    })) {
      const id = "result-" + lang;
      const box = E("textarea", {
        id,
        readonly: "",
        rows: 2,
        lang,
        "aria-label": label + " translation",
        class: "translated",
      });
      box.value = result[lang];
      const card = E("section", { class: "translation-card" }, [
        E("div", { class: "section-heading" }, [
          E("label", { for: id, text: label }),
          E("button", {
            "aria-label": "Listen in " + label,
            text: "🔊",
            onclick: () => {
              B.stop();
              if (lang === "zh") {
                const cleaned = B.cleanChineseGloss(result[lang]);
                if (cleaned) B.speakChinese(cleaned);
              } else B.speak(result[lang], B.voiceLang(lang));
            },
          }),
        ]),
        box,
      ]);
      if (lang === "zh")
        card.append(E("p", { class: "pinyin", text: V.pinyin(result.zh) }));
      outputs.append(card);
    }
    B.status(
      result.kind === "online"
        ? "Online translation · Check unfamiliar phrases together."
        : "🌱 From our offline word collection.",
    );
    if (speak) {
      B.stop();
      const first =
        result.source === "en" ? "fr" : result.source === "fr" ? "zh" : "en";
      const cleanedZh = B.cleanChineseGloss(result.zh);
      B.speakMultilingual(
        cleanedZh ? { ...result, zh: cleanedZh } : { en: result.en, fr: result.fr },
        first,
      );
    }
  }
  async function translate(useOnline) {
    clearTimeout(timer);
    controller?.abort();
    const id = ++version,
      text = input.value.trim();
    if (!text) {
      outputs.replaceChildren();
      online.hidden = true;
      B.status("Type a little word to begin.");
      return;
    }
    let result = BabyTranslate.offline(text, source.value);
    if (!result && !useOnline) {
      current = null;
      outputs.replaceChildren();
      online.hidden = false;
      B.status(
        typeof navigator !== "undefined" && navigator.onLine === false
          ? "This phrase is not in our curated offline list. Try Big dictionary below for single words, or reconnect to translate full sentences online."
          : "This phrase is not in our offline collection. Try another word, or translate this text online.",
      );
      return;
    }
    if (!result) {
      controller = new AbortController();
      const timeout = setTimeout(() => controller?.abort(), 15000);
      B.status("Translating text online…");
      online.disabled = true;
      try {
        result = await BabyTranslate.online(
          text,
          source.value === "auto" ? V.detect(text, "en") : source.value,
          controller.signal,
        );
      } catch (error) {
        if (id === version)
          B.status(
            error.name === "AbortError"
              ? "The online request timed out. Try again when connected."
              : error.message,
          );
        return;
      } finally {
        clearTimeout(timeout);
        if (id === version) online.disabled = false;
      }
    }
    if (id !== version) return;
    online.hidden = true;
    display(result);
    BabyTranslate.save(result);
    renderHistory();
  }
  input.oninput = () => {
    invalidate();
    online.disabled = false;
    B.status("Finding your words…");
    timer = setTimeout(() => translate(false), 700);
  };
  source.onchange = () => {
    invalidate();
    translate(false);
  };
  renderHistory();
})();
