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
    rows: 2,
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

  // -------------------------------------------------------------------------
  // 50 Bilingual Phrase Detective Challenges (EN / FR / ZH / YUE)
  // -------------------------------------------------------------------------
  const BRIDGE_STORAGE = "baby_translate_detective";
  const EXTRA_PHRASES = [
    { emoji: "🌤️", en: "blue sky", fr: "ciel bleu", zh: "蓝天", yue: "藍天" },
    { emoji: "🌅", en: "good morning", fr: "bonjour", zh: "早上好", yue: "早晨" },
    { emoji: "🌙", en: "good night", fr: "bonne nuit", zh: "晚安", yue: "早唞" },
    { emoji: "🤝", en: "thank you", fr: "merci beaucoup", zh: "非常感谢", yue: "多謝晒" },
    { emoji: "💧", en: "cool water", fr: "eau fraîche", zh: "凉水", yue: "凍水" },
    { emoji: "📚", en: "read a book", fr: "lire un livre", zh: "看书", yue: "睇書" },
    { emoji: "🌧️", en: "rainy day", fr: "jour de pluie", zh: "下雨天", yue: "落雨天" },
    { emoji: "🌱", en: "green leaf", fr: "feuille verte", zh: "绿叶", yue: "綠葉" },
    { emoji: "🏮", en: "red lantern", fr: "lanterne rouge", zh: "红灯笼", yue: "紅燈籠" },
    { emoji: "🎵", en: "sweet song", fr: "douce chanson", zh: "甜美的歌", yue: "好聽嘅歌" },
    { emoji: "🧭", en: "find the way", fr: "trouver le chemin", zh: "找路", yue: "搵路" },
    { emoji: "🔬", en: "science lab", fr: "laboratoire", zh: "科学实验室", yue: "科學實驗室" },
    { emoji: "🌈", en: "after the rain", fr: "après la pluie", zh: "雨后彩虹", yue: "雨後彩虹" },
    { emoji: "🐢", en: "slow and steady", fr: "doucement mais sûrement", zh: "稳步前进", yue: "慢慢嚟" },
    { emoji: "⭐", en: "bright star", fr: "étoile brillante", zh: "明亮的星星", yue: "閃亮星星" },
  ];

  const poolWords = [];
  const seenEn = new Set();
  for (const w of V.words) {
    const key = String(w.en || "").toLowerCase();
    if (!key || seenEn.has(key) || !w.fr || !w.zh) continue;
    seenEn.add(key);
    poolWords.push({
      emoji: w.emoji || "💬",
      en: w.en,
      fr: w.fr,
      zh: w.zh,
      yue: w.yue || w.zh,
    });
    if (poolWords.length >= 35) break;
  }
  const allEntries = [...poolWords, ...EXTRA_PHRASES];

  const detectiveBank = ExerciseKit.createBank({
    seed: "word-bridge-detective-v1",
    count: 50,
    makeExercise: (idx, rng, tier) => {
      const entry = allEntries[idx % allEntries.length];
      const pairs = [
        ["en", "fr", "English → Français"],
        ["en", "zh", "English → 普通话"],
        ["fr", "zh", "Français → 普通话"],
        ["zh", "en", "普通话 → English"],
        ["en", "yue", "English → 粵語"],
      ];
      const [srcLang, tgtLang, modeLabel] = pairs[idx % pairs.length];
      const distractors = [];
      const used = new Set([entry[tgtLang]]);
      for (let k = 0; k < 24 && distractors.length < 3; k++) {
        const cand = allEntries[(idx + k * 7 + rng.int(1, 13)) % allEntries.length];
        const val = cand[tgtLang];
        if (val && !used.has(val)) {
          used.add(val);
          distractors.push(val);
        }
      }
      const choices = [entry[tgtLang], ...distractors];
      // Deterministic shuffle
      for (let i = choices.length - 1; i > 0; i--) {
        const j = rng.int(0, i);
        [choices[i], choices[j]] = [choices[j], choices[i]];
      }
      return {
        key: `wb-${idx}-${srcLang}-${tgtLang}-${entry.en}`,
        entry,
        srcLang,
        tgtLang,
        modeLabel,
        promptText: entry[srcLang],
        answer: entry[tgtLang],
        choices,
        tier,
      };
    },
  });

  let activeDetectiveIdx = 0;
  let pickedAnswer = null;
  const detectiveStepperHost = E("div");
  const detectivePromptEl = E("div", { class: "wb-quest-prompt" });
  const detectiveChoicesEl = E("div", { class: "wb-choices" });
  const detectiveStatusEl = E("span", { class: "muted", style: "font-size:12.5px;font-weight:700" });

  const bridgeSummary = E("p", { class: "stem-idea-summary" });
  const bridgeFormula = E("div", { class: "stem-idea-formula" });
  const bridgeNote = E("p", { class: "stem-idea-note" });
  const bridgeBody = E("div", { class: "play-bigger-idea-body" }, [
    bridgeSummary,
    bridgeFormula,
    bridgeNote,
  ]);
  const bridgeDetails = E("details", { class: "play-bigger-idea" }, [
    E("summary", { text: "💡 Bigger Idea · Word Bridges, Cognates & Cantonese vs Mandarin" }),
    bridgeBody,
  ]);

  const detectivePanel = E("section", { class: "panel wb-quest-panel", "aria-label": "Bilingual Phrase Detective" }, [
    E("div", { class: "wb-quest-top" }, [
      detectiveStepperHost,
      detectivePromptEl,
      E("div", { class: "wb-quest-actions" }, [
        E("button", {
          type: "button",
          text: "🔊 Listen",
          onclick: () => speakDetectiveEntry(detectiveBank.get(activeDetectiveIdx).entry),
        }),
        E("button", {
          type: "button",
          text: "🌉 Bridge it",
          onclick: () => {
            const ex = detectiveBank.get(activeDetectiveIdx);
            input.value = ex.entry.en;
            source.value = "en";
            invalidate();
            translate(false);
          },
        }),
      ]),
    ]),
    detectiveChoicesEl,
    detectiveStatusEl,
    bridgeDetails,
  ]);

  function speakDetectiveEntry(entry) {
    B.stop();
    const zhClean = B.cleanChineseGloss(entry.zh) || entry.zh;
    const yueClean = B.cleanChineseGloss(entry.yue || entry.zh) || zhClean;
    B.speakSequence([
      { text: entry.en, lang: "en-CA" },
      { text: entry.fr, lang: "fr-CA" },
      { text: zhClean, lang: "zh-CN" },
      { text: yueClean, lang: "zh-HK" },
    ]);
  }

  function renderDetective() {
    const ex = detectiveBank.get(activeDetectiveIdx);
    const isSrcHan = ex.srcLang === "zh" || ex.srcLang === "yue";
    const isTgtHan = ex.tgtLang === "zh" || ex.tgtLang === "yue";
    detectivePromptEl.replaceChildren(
      E("span", { text: ex.entry.emoji }),
      E("span", { class: "tag", text: ex.modeLabel, "data-own-reading": "" }),
      E("strong", {
        text: ex.promptText,
        ...(isSrcHan ? { "data-own-reading": "" } : {}),
      }),
    );
    detectiveChoicesEl.replaceChildren(
      ...ex.choices.map((choice) => {
        const isPicked = pickedAnswer === choice;
        const isCorrect = choice === ex.answer;
        const cls =
          "wb-choice-btn" +
          (isPicked ? (isCorrect ? " is-correct" : " is-wrong") : "");
        return E("button", {
          type: "button",
          class: cls,
          text: choice,
          ...(isTgtHan ? { "data-own-reading": "" } : {}),
          onclick: () => {
            pickedAnswer = choice;
            if (isCorrect) {
              ExerciseKit.markSolved(BRIDGE_STORAGE, activeDetectiveIdx);
              detectiveStepper?.refresh();
              detectiveStatusEl.textContent = `★ Matched! ${ex.entry.en} · ${ex.entry.fr} · ${ex.entry.zh}`;
              speakDetectiveEntry(ex.entry);
            } else {
              detectiveStatusEl.textContent = `Try again — listen or tap 🌉 Bridge it to inspect "${ex.entry.en}".`;
            }
            renderDetective();
          },
        });
      }),
    );
    if (!pickedAnswer) {
      detectiveStatusEl.textContent = `Quest ${activeDetectiveIdx + 1}/50 · Match the translation across EN / FR / 普通话 / 粵語.`;
    }
  }

  const detectiveStepper = ExerciseKit.mountStepper(detectiveStepperHost, {
    total: 50,
    current: 0,
    labelPrefix: "Quest",
    storageKey: BRIDGE_STORAGE,
    onSelect: (idx) => {
      activeDetectiveIdx = idx;
      pickedAnswer = null;
      renderDetective();
    },
  });

  if (window.ExplanationKit) {
    ExplanationKit.mount(
      bridgeDetails,
      {
        summary: {
          paragraphs: [
            "Languages borrow and branch like rivers! English and French share hundreds of Latin cognates (animal/animal, science/science), while Mandarin (普通话) and Cantonese (粵語) share written Han characters with distinct spoken tones and everyday idioms.",
            "Building a 4-language bridge helps you notice both meaning (semantics) and word order (syntax) across European and Sinitic families.",
          ],
          formula: "EN/FR: SVO + gender/articles (le/la)   |   ZH/YUE: SVO + measure words (个/隻) + 4–6 tones",
          note: "Notice how Cantonese preserves ancient final stop consonants (-p, -t, -k) and everyday words like 睇書 (read) vs Mandarin 看书.",
        },
        comic: {
          pages: [
            {
              title: "Page 1 · Cognate Bridges & Dialect Twins",
              panels: [
                {
                  title: "Four Bridges, One Meaning",
                  caption: "One concrete idea connects English, French, Mandarin, and Cantonese.",
                  svgHtml: `<svg viewBox="0 0 280 150" role="img" aria-label="Four-language translation bridge" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
                    <rect x="4" y="4" width="272" height="142" rx="12" fill="var(--surface,#fff)" stroke="var(--line-strong,#bfb39d)" stroke-width="1.5"/>
                    <text x="14" y="21" font-size="11" font-weight="800" fill="var(--ink,#19221f)">Word Bridge Across 4 Voices</text>
                    <rect x="18" y="34" width="114" height="40" rx="9" fill="var(--sky-soft,#d9effd)" stroke="var(--sky,#0284c7)"/>
                    <text x="75" y="51" text-anchor="middle" font-size="11" font-weight="800" fill="var(--cat-numbers-ink,#0b4166)">EN: butterfly</text>
                    <text x="75" y="66" text-anchor="middle" font-size="10" font-weight="700" fill="var(--muted,#4e5c57)">FR: papillon</text>
                    <rect x="148" y="34" width="114" height="40" rx="9" fill="var(--yellow-soft,#fdecc8)" stroke="var(--yellow,#e5a018)"/>
                    <text x="205" y="51" text-anchor="middle" font-size="11" font-weight="800" fill="var(--cat-words-ink,#662d04)">普通话: 蝴蝶</text>
                    <text x="205" y="66" text-anchor="middle" font-size="10" font-weight="700" fill="var(--muted,#4e5c57)">粵語: 蝴蝶 (wu4 dip6)</text>
                    <path d="M 75 90 Q 140 120 205 90" fill="none" stroke="var(--accent,#0f6e56)" stroke-width="3"/>
                    <text x="140" y="130" text-anchor="middle" font-size="10" font-weight="800" fill="var(--accent,#0f6e56)">Shared concept 🦋 across scripts &amp; tones</text>
                  </svg>`,
                },
              ],
            },
            {
              title: "Page 2 · False Friends & Context",
              panels: [
                {
                  title: "One Word, Multiple Senses",
                  caption: "Big Dictionary splits meanings by context (e.g. bank = river bank vs money bank)!",
                  svgHtml: `<svg viewBox="0 0 280 150" role="img" aria-label="Context disambiguation in translation" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
                    <rect x="4" y="4" width="272" height="142" rx="12" fill="var(--surface,#fff)" stroke="var(--line-strong,#bfb39d)" stroke-width="1.5"/>
                    <text x="14" y="21" font-size="11" font-weight="800" fill="var(--ink,#19221f)">Context Splits Ambiguous Words</text>
                    <rect x="86" y="34" width="108" height="26" rx="8" fill="var(--soft,#dcf2ea)" stroke="var(--accent,#0f6e56)"/>
                    <text x="140" y="51" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--ink,#19221f)">"spring"</text>
                    <line x1="115" y1="60" x2="72" y2="88" stroke="var(--sky,#0284c7)" stroke-width="2"/>
                    <line x1="165" y1="60" x2="208" y2="88" stroke="var(--violet,#6d28d9)" stroke-width="2"/>
                    <rect x="16" y="88" width="112" height="44" rx="9" fill="var(--sky-soft,#d9effd)" stroke="var(--sky,#0284c7)"/>
                    <text x="72" y="106" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--cat-numbers-ink,#0b4166)">Season 🌸</text>
                    <text x="72" y="122" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ink,#19221f)">printemps · 春天</text>
                    <rect x="152" y="88" width="112" height="44" rx="9" fill="var(--violet-soft,#ede6fe)" stroke="var(--violet,#6d28d9)"/>
                    <text x="208" y="106" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--violet,#6d28d9)">Coil / Bounce</text>
                    <text x="208" y="122" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--ink,#19221f)">ressort · 弹簧</text>
                  </svg>`,
                },
              ],
            },
          ],
        },
        textbook: {
          sections: [
            {
              heading: "1. Core Intuition",
              body: "Translation rarely maps words 1-to-1. Good translators match meaning in context, swap grammatical gender or measure words, and preserve tone.",
            },
            {
              heading: "2. Mandarin vs Cantonese Bridges",
              body: "Both dialects share most written characters (e.g. 早晨 vs 早上好 for good morning), while everyday spoken phrases differ (睇書 vs 看书 for reading a book). Notice Cantonese has 6 tone contours compared to Mandarin's 4.",
              formula: "Mandarin: 4 tones + neutral   |   Cantonese: 6 tone contours (1–6)",
            },
            {
              heading: "3. Using the Big Dictionary",
              body: "When an advanced word has several meanings, expand 'Big dictionary' below to inspect separate senses before choosing the best translation.",
            },
          ],
        },
      },
      { title: "Word Bridge · Cognates & Dialects" },
    );
  }

  renderDetective();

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
    detectivePanel,
    E("div", { class: "section-heading", style: "margin:4px 0" }, [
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
