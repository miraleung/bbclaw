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
      matchMedia("(max-width:600px)").matches ? 40 : 64,
    ),
  });
  settings.append(E("label", { for: "size", text: "Text size" }), size);
  const { main } = B.shell({
    title: "Word Garden",
    icon: "📝",
    subtitle: "Type a word, add a space, and listen to it grow.",
    settings,
    help: "Tap the writing area to type. A space, punctuation, or Enter reads each finished word. Tap a word to hear it again. Use the 50 Word Garden Quests to practice spelling English, French, and Chinese words and sentences. Chinese input also speaks when you finish composing a word.",
  });

  // -------------------------------------------------------------------------
  // 50 Progressive Multilingual Word & Sentence Challenges via ExerciseKit
  // -------------------------------------------------------------------------
  const QUEST_SEEDS = [
    ["cat", "fr: chat · zh: 猫", "en", "🐱", "Spell a friendly little word"],
    ["sun", "fr: soleil · zh: 太阳", "en", "☀️", "Spell the bright sky star"],
    ["dog", "fr: chien · zh: 狗", "en", "🐶", "Spell a loyal pet"],
    ["tree", "fr: arbre · zh: 树", "en", "🌳", "Spell a tall green plant"],
    ["fish", "fr: poisson · zh: 鱼", "en", "🐟", "Spell an ocean swimmer"],
    ["bird", "fr: oiseau · zh: 鸟", "en", "🐦", "Spell a feathered flyer"],
    ["star", "fr: étoile · zh: 星", "en", "⭐", "Spell a twinkling light"],
    ["moon", "fr: lune · zh: 月亮", "en", "🌙", "Spell the night sky glow"],
    ["book", "fr: livre · zh: 书", "en", "📖", "Spell something you read"],
    ["chat", "en: cat · zh: 猫", "fr", "🐱", "Écris le mot français"],
    ["lune", "en: moon · zh: 月亮", "fr", "🌙", "Écris le mot français"],
    ["pomme", "en: apple · zh: 苹果", "fr", "🍎", "Écris un fruit croquant"],
    ["你好", "en: hello · fr: bonjour", "zh", "👋", "写一句友好的问候"],
    ["苹果", "en: apple · fr: pomme", "zh", "🍎", "写出红红的水果"],
    ["谢谢", "en: thank you · fr: merci", "zh", "🌟", "写出礼貌的词语"],
    // Explorer 16-35: Two-word phrases & multilingual pairs
    ["blue sky", "fr: ciel bleu · zh: 蓝天", "en", "🌤️", "Type a 2-word weather phrase"],
    ["red apple", "fr: pomme rouge · zh: 红苹果", "en", "🍎", "Describe the crisp fruit"],
    ["little fox", "fr: petit renard · zh: 小狐狸", "en", "🦊", "Type a 2-word animal phrase"],
    ["warm tea", "fr: thé chaud · zh: 热茶", "en", "🍵", "Type a cozy drink"],
    ["green leaf", "fr: feuille verte · zh: 绿叶", "en", "🍃", "Type a forest detail"],
    ["happy frog", "fr: grenouille joyeuse · zh: 快乐青蛙", "en", "🐸", "Type a pond friend"],
    ["petit chat", "en: little cat · zh: 小猫", "fr", "🐱", "Écris une expression en français"],
    ["ciel bleu", "en: blue sky · zh: 蓝天", "fr", "🌤️", "Écris une couleur du ciel"],
    ["bon matin", "en: good morning · zh: 早上好", "fr", "🌅", "Salue le matin en français"],
    ["eau fraîche", "en: cool water · zh: 凉水", "fr", "💧", "Écris deux mots sur l’eau"],
    ["grand arbre", "en: tall tree · zh: 大树", "fr", "🌳", "Décris un arbre de la forêt"],
    ["小猫", "en: kitten · fr: chaton", "zh", "🐱", "写出可爱的小动物"],
    ["蓝天", "en: blue sky · fr: ciel bleu", "zh", "🌤️", "写出晴朗的天空"],
    ["早上好", "en: good morning · fr: bonjour", "zh", "🌅", "写出清晨的问候"],
    ["月亮圆", "en: round moon · fr: lune ronde", "zh", "🌕", "写三个字描摹夜晚"],
    ["大海蓝", "en: blue ocean · fr: mer bleue", "zh", "🌊", "写出海水的颜色"],
    ["rainy day", "fr: jour de pluie · zh: 下雨天", "en", "🌧️", "Type a weather phrase"],
    ["sweet honey", "fr: miel doux · zh: 甜蜂蜜", "en", "🍯", "Type what bees make"],
    ["bright lantern", "fr: lanterne brillante · zh: 明亮灯笼", "en", "🏮", "Type a glowing festival object"],
    ["quiet library", "fr: bibliothèque calme · zh: 安静的图书馆", "en", "📚", "Type a calm reading place"],
    // Mastery 36-50: Complete sentences across EN, FR, ZH
    ["The cat naps.", "fr: Le chat dort.", "en", "🐱", "Write a complete English sentence"],
    ["Birds sing at dawn.", "fr: Les oiseaux chantent à l'aube.", "en", "🐦", "Write a nature sentence"],
    ["Water flows downhill.", "zh: 水往低处流。", "en", "💧", "Write a science observation"],
    ["Stars shine in the dark.", "fr: Les étoiles brillent.", "en", "✨", "Write a night-sky sentence"],
    ["Kind words help friends.", "zh: 温暖的话语帮助朋友。", "en", "🤝", "Write a kindness sentence"],
    ["Le soleil brille.", "en: The sun shines.", "fr", "☀️", "Écris une phrase complète"],
    ["La tortue marche lentement.", "en: The turtle walks slowly.", "fr", "🐢", "Écris une phrase sur la tortue"],
    ["J'aime lire des livres.", "en: I love reading books.", "fr", "📖", "Exprime ton goût pour la lecture"],
    ["Les fleurs poussent vite.", "en: Flowers grow fast.", "fr", "🌷", "Écris une phrase de jardin"],
    ["小鸟在树上唱歌。", "en: Little birds sing in the tree.", "zh", "🐦", "写出完整的中文句子"],
    ["今天天气真好。", "en: The weather is lovely today.", "zh", "🌈", "写出赞美天气的句子"],
    ["我喜欢看故事书。", "en: I enjoy reading storybooks.", "zh", "📚", "写一句关于阅读的话"],
    ["春天的花儿开了。", "en: Spring flowers have bloomed.", "zh", "🌸", "写出春天的景象"],
    ["朋友一起玩很开心。", "en: Playing with friends is joyful.", "zh", "🎈", "写一句关于友谊的话"],
    ["Hello! Bonjour! 你好！", "Trilingual greeting", "en", "🌍", "Type all three greetings together"],
  ];

  const questBank = ExerciseKit.createBank({
    seed: "word-garden-v1",
    count: 50,
    makeExercise: (idx, _rng, tier) => {
      const [target, subtitle, lang, icon, clue] = QUEST_SEEDS[idx];
      return {
        key: `wg-${idx}-${target}`,
        goal: target,
        target,
        subtitle,
        lang,
        icon,
        clue,
        tier,
      };
    },
  });

  let activeQuestIdx = 0;
  const QUEST_STORAGE = "baby_editor_quest";

  const editor = E("textarea", {
    id: "editor",
    class: "editor-text",
    "aria-label": "Write words here",
    placeholder: "Hello!  Bonjour!  你好！",
    spellcheck: "false",
    autocapitalize: "off",
    autocomplete: "off",
    autocorrect: "off",
    rows: 5,
  });
  const mirror = E("div", { class: "editor-mirror", "aria-hidden": "true" });
  const wrap = E("div", { class: "editor-wrap" }, [mirror, editor]);
  const status = E("p", {
    id: "status",
    class: "status",
    role: "status",
    text: "Tap to type. Finish a word with a space.",
  });
  const pronunciation = E("div", { class: "pinyin editor-pronunciation" });

  // Quest UI elements
  const stepperHost = E("div", { class: "wg-stepper-host" });
  const promptPill = E("div", { class: "wg-prompt-pill" });
  const matchMeter = E("div", { class: "wg-match-meter", "aria-live": "polite" });
  const hearQuestBtn = E("button", {
    type: "button",
    text: "🔊 Hear quest",
    onclick: () => speakQuest(questBank.get(activeQuestIdx)),
  });
  const loadQuestBtn = E("button", {
    type: "button",
    text: "✏️ Fill sample",
    onclick: () => {
      const q = questBank.get(activeQuestIdx);
      editor.value = q.target + " ";
      previous = editor.value;
      paint();
      updateQuestMatch();
      speakQuest(q);
    },
  });

  const biggerIdeaSummary = E("p", { class: "stem-idea-summary" });
  const biggerIdeaFormula = E("div", { class: "stem-idea-formula" });
  const biggerIdeaNote = E("p", { class: "stem-idea-note" });
  const biggerIdeaBody = E("div", { class: "play-bigger-idea-body" }, [
    biggerIdeaSummary,
    biggerIdeaFormula,
    biggerIdeaNote,
  ]);
  const biggerIdeaDetails = E("details", { class: "play-bigger-idea" }, [
    E("summary", { text: "💡 Bigger Idea · Syllables, Tones & Scripts" }),
    biggerIdeaBody,
  ]);

  const questCard = E("section", { class: "wg-quest-card", "aria-label": "Word Garden Quest" }, [
    E("div", { class: "wg-quest-top" }, [
      stepperHost,
      E("div", { class: "wg-quest-actions" }, [hearQuestBtn, loadQuestBtn]),
    ]),
    E("div", { class: "wg-quest-body" }, [promptPill, matchMeter]),
    biggerIdeaDetails,
  ]);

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
    questCard,
    wrap,
    pronunciation,
    E("div", { class: "editor-caption" }, [
      E("span", { text: "🌱 Every little word is a new discovery." }),
      E("span", { text: "Space to speak · Tap a word to repeat" }),
    ]),
    status,
  );

  function speakQuest(q) {
    B.stop();
    if (q.lang === "zh") {
      B.speakSequence([
        { text: q.target, lang: "zh-CN" },
        { text: q.target, lang: "zh-HK" },
      ]);
    } else if (q.lang === "fr") {
      B.speak(q.target, "fr-CA");
    } else {
      B.speak(q.target, "en-CA");
    }
  }

  function mountQuestExplanation() {
    if (!window.ExplanationKit) return;
    ExplanationKit.mount(
      biggerIdeaDetails,
      {
        summary: {
          paragraphs: [
            "Every writing system turns spoken sounds into visible shapes! English and French use an alphabet where letters blend into syllables, plus accent marks like é and è that tune French vowels.",
            "Chinese characters (汉字) pack both meaning and sound into compact square syllables, while Pinyin uses four tone marks (ā á ǎ à) to distinguish words that share the same consonants and vowels.",
          ],
          formula: "Syllable = Onset + Rime (+ Tone)   |   EN/FR: letters → phonemes   |   ZH: 汉字 → Pinyin + Tone",
          note: "Comparing scripts side-by-side trains your ear for rhythm, vowel quality, and tone.",
        },
        comic: {
          pages: [
            {
              title: "Page 1 · Alphabets vs Square Characters",
              panels: [
                {
                  title: "Building Blocks of Words",
                  caption: "Letters snap left-to-right into syllables; each Chinese character holds one full syllable.",
                  svgHtml: `<svg viewBox="0 0 280 150" role="img" aria-label="Letter syllables vs Chinese character syllable" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
                    <rect x="4" y="4" width="272" height="142" rx="12" fill="var(--surface,#fff)" stroke="var(--line-strong,#bfb39d)" stroke-width="1.5"/>
                    <text x="14" y="21" font-size="11" font-weight="800" fill="var(--ink,#19221f)">How Scripts Pack Sounds</text>
                    <rect x="18" y="36" width="114" height="44" rx="10" fill="var(--sky-soft,#d9effd)" stroke="var(--sky,#0284c7)"/>
                    <text x="75" y="55" text-anchor="middle" font-size="13" font-weight="800" fill="var(--cat-numbers-ink,#0b4166)">c + a + t</text>
                    <text x="75" y="72" text-anchor="middle" font-size="10" font-weight="700" fill="var(--muted,#4e5c57)">3 letters → 1 syllable</text>
                    <rect x="148" y="36" width="114" height="44" rx="10" fill="var(--yellow-soft,#fdecc8)" stroke="var(--yellow,#e5a018)"/>
                    <text x="205" y="55" text-anchor="middle" font-size="14" font-weight="800" fill="var(--cat-words-ink,#662d04)">猫 (māo)</text>
                    <text x="205" y="72" text-anchor="middle" font-size="10" font-weight="700" fill="var(--muted,#4e5c57)">1 character + Tone 1</text>
                    <rect x="18" y="92" width="244" height="40" rx="10" fill="var(--soft,#dcf2ea)" stroke="var(--accent,#0f6e56)"/>
                    <text x="140" y="110" text-anchor="middle" font-size="11" font-weight="800" fill="var(--ink,#19221f)">Apple · Pomme · 苹果 (píng guǒ)</text>
                    <text x="140" y="125" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted,#4e5c57)">Same fruit across 3 writing systems!</text>
                  </svg>`,
                },
              ],
            },
            {
              title: "Page 2 · French Accents & Mandarin Tones",
              panels: [
                {
                  title: "Pitch & Vowel Guides",
                  caption: "Tone contours (ˉ ˊ ˇ ˋ) steer pitch in Mandarin, while French accents (é è ê) guide vowel shape.",
                  svgHtml: `<svg viewBox="0 0 280 150" role="img" aria-label="Mandarin 4 tone contours" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
                    <rect x="4" y="4" width="272" height="142" rx="12" fill="var(--surface,#fff)" stroke="var(--line-strong,#bfb39d)" stroke-width="1.5"/>
                    <text x="14" y="21" font-size="11" font-weight="800" fill="var(--ink,#19221f)">Four Mandarin Pitch Paths</text>
                    <path d="M 24 46 L 72 46" stroke="var(--sky,#0284c7)" stroke-width="4" stroke-linecap="round"/>
                    <text x="48" y="66" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink,#19221f)">1st mā 妈</text>
                    <path d="M 88 64 L 132 42" stroke="var(--success,#15803d)" stroke-width="4" stroke-linecap="round"/>
                    <text x="110" y="82" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink,#19221f)">2nd má 麻</text>
                    <path d="M 148 52 L 170 72 L 194 46" fill="none" stroke="var(--yellow,#e5a018)" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
                    <text x="171" y="92" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink,#19221f)">3rd mǎ 马</text>
                    <path d="M 212 42 L 254 70" stroke="var(--coral,#dc5434)" stroke-width="4" stroke-linecap="round"/>
                    <text x="233" y="92" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink,#19221f)">4th mà 骂</text>
                    <text x="140" y="128" text-anchor="middle" font-size="10" font-weight="800" fill="var(--muted,#4e5c57)">French accents: café (é) · frère (è) · forêt (ê)</text>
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
              body: "Written language is a visual map of speech. Alphabetic scripts like English and French spell out individual consonants and vowels, whereas Chinese characters encode whole syllables and meaning radicals.",
            },
            {
              heading: "2. Worked Multilingual Comparison",
              body: "Compare 'apple' across three languages:\n• English: apple (2 syllables: ap-ple)\n• French: pomme (1 spoken syllable, silent final -e)\n• Mandarin: 苹果 píng guǒ (2 characters, Tone 2 rising + Tone 3 dipping)",
              formula: "1 Hanzi ≈ 1 syllable   |   Tone mark sits on the main vowel (a > o > e > i/u)",
            },
            {
              heading: "3. Practice Strategy",
              body: "Say each word aloud before typing it. Notice silent letters in French/English and check Pinyin tone numbers or Cantonese readings as you compose sentences.",
            },
          ],
        },
      },
      { title: "Word Garden · Writing & Tones" },
    );
  }

  function renderQuest() {
    const q = questBank.get(activeQuestIdx);
    promptPill.replaceChildren(
      E("span", { text: q.icon }),
      E("span", { text: `${q.clue}: ` }),
      E("strong", {
        text: q.target,
        ...(q.lang === "zh" ? { "data-own-reading": "" } : {}),
      }),
      E("span", {
        class: "wg-prompt-sub",
        text: q.subtitle,
        ...(/\p{Script=Han}/u.test(q.subtitle) ? { "data-own-reading": "" } : {}),
      }),
    );
    updateQuestMatch();
  }

  function normalizeForMatch(str) {
    return String(str || "")
      .trim()
      .replace(/\s+/g, " ")
      .toLowerCase();
  }

  function updateQuestMatch() {
    const q = questBank.get(activeQuestIdx);
    const targetNorm = normalizeForMatch(q.target);
    const typedNorm = normalizeForMatch(editor.value);
    const targetChars = [...q.target].filter((ch) => !/\s/.test(ch));
    const typedPlain = typedNorm.replace(/\s+/g, "");
    const targetPlain = targetNorm.replace(/\s+/g, "");

    let prefixHits = 0;
    const idxInTyped = typedPlain.indexOf(targetPlain);
    const isExactMatch = Boolean(targetPlain && idxInTyped >= 0);

    if (isExactMatch) {
      prefixHits = targetChars.length;
      ExerciseKit.markSolved(QUEST_STORAGE, activeQuestIdx);
      questStepper?.refresh();
    } else {
      // Count longest matching prefix at end of typed text or anywhere
      for (let len = Math.min(targetPlain.length, typedPlain.length); len >= 1; len--) {
        if (typedPlain.endsWith(targetPlain.slice(0, len))) {
          prefixHits = len;
          break;
        }
      }
      if (prefixHits === 0) {
        for (let i = 0; i < targetPlain.length && i < typedPlain.length; i++) {
          if (typedPlain[i] === targetPlain[i]) prefixHits++;
          else break;
        }
      }
    }

    const previewLimit = Math.min(targetChars.length, 14);
    const chips = targetChars.slice(0, previewLimit).map((ch, i) =>
      E("span", {
        class: "wg-char-chip" + (i < prefixHits ? " is-hit" : ""),
        text: ch,
        ...(q.lang === "zh" ? { "data-own-reading": "" } : {}),
      }),
    );
    if (targetChars.length > previewLimit) {
      chips.push(E("span", { class: "wg-char-chip", text: "…" }));
    }
    const badge = E("span", {
      class: "wg-match-badge" + (isExactMatch ? " is-complete" : ""),
      text: isExactMatch
        ? "★ Matched!"
        : `${prefixHits}/${targetChars.length} match`,
    });
    matchMeter.replaceChildren(...chips, badge);
  }

  const questStepper = ExerciseKit.mountStepper(stepperHost, {
    total: 50,
    current: 0,
    labelPrefix: "Quest",
    storageKey: QUEST_STORAGE,
    onSelect: (idx) => {
      activeQuestIdx = idx;
      renderQuest();
      B.status(`Quest ${idx + 1}: try typing "${questBank.get(idx).target}"`);
    },
  });

  mountQuestExplanation();
  renderQuest();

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
    pronunciation.textContent = PinyinGuide.reading(editor.value);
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
    updateQuestMatch();
  });
  editor.addEventListener("input", (event) => {
    const from = adjust(previous, editor.value);
    previous = editor.value;
    paint();
    updateQuestMatch();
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
