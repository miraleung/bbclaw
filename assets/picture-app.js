(() => {
  const B = BabyApps,
    V = BabyVocabulary,
    E = B.el,
    isEmoji = document.body.dataset.pictureMode === "emoji";
  const lang = B.languageSelect(),
    category = E("select", { "aria-label": "Category" });
  category.append(E("option", { value: "All", text: "All discoveries" }));
  V.categories.forEach((c) =>
    category.append(E("option", { value: c, text: c })),
  );
  const { main } = B.shell({
    title: isEmoji ? "Emoji Safari" : "Picture Words",
    icon: isEmoji ? "🦁" : "🎨",
    subtitle: isEmoji
      ? "One little letter. A whole world of friends."
      : "Type a word and see what appears.",
    help: isEmoji
      ? "Tap a letter or type one to meet words beginning with that letter. Tap any picture to see and hear its name. Change language for English, French, or Chinese; Chinese letters use pinyin. Categories help you explore. Repeatedly tap a letter to cycle through its friends."
      : "Type an English, French, or Chinese word, or pinyin, and tap Find. A phrase can become a row of pictures. Tap a picture to hear its name. Unknown words are marked with a question mark rather than an invented picture. Browse categories to discover more. No hidden shortcuts.",
  });
  const input = E("input", {
    type: "search",
    placeholder: isEmoji
      ? "Type a letter or word…"
      : "Try butterfly, papillon, 蝴蝶…",
    "aria-label": isEmoji ? "Letter or word" : "Word to turn into a picture",
    autocapitalize: "off",
    autocomplete: "off",
  });
  const art = E("span", { class: "big-emoji", text: "🦁", role: "button", tabindex: "0", "aria-label": "Hear word" }),
    word = E("p", { class: "word-display", text: "lion" }),
    pinyin = E("p", { class: "pinyin" }),
    langPills = E("div", { class: "lang-pills", role: "group", "aria-label": "Speak one voice" }),
    other = E("a", {
      class: "muted hero-trace-link",
      style: "text-align:center",
      title: "Trace the Chinese word",
    });
  const pillDefs = [
    ["en", "English", "en-CA"],
    ["fr", "Français", "fr-CA"],
    ["zh", "普通话", "zh-CN"],
    ["yue", "粵語", "zh-HK"],
  ];
  const pillMap = {},
    pillWordMap = {};
  let pillZhPinyin = null;
  for (const [code, label, locale] of pillDefs) {
    const isCjk = code === "zh" || code === "yue";
    const wordEl = E("strong", {
      class: "pill-word",
      ...(isCjk ? { "data-own-reading": "" } : {}),
    });
    const pyEl =
      code === "zh"
        ? E("span", { class: "pill-pinyin", "data-own-reading": "" })
        : null;
    if (pyEl) pillZhPinyin = pyEl;
    const langEl = E("span", {
      class: "pill-lang",
      ...(isCjk ? { "data-own-reading": "" } : {}),
      text: label,
    });
    const btn = E(
      "button",
      {
        type: "button",
        class: "lang-pill",
        "data-lang-code": code,
        ...(isCjk ? { "data-own-reading": "" } : {}),
        onclick: () => {
          if (!selected) return;
          const spokenText =
            code === "yue" ? selected.yue || selected.zh : selected[code];
          if (!spokenText) return;
          stopSentencePlayback();
          B.speak(spokenText, locale);
        },
      },
      pyEl ? [wordEl, pyEl, langEl] : [wordEl, langEl],
    );
    pillMap[code] = btn;
    pillWordMap[code] = wordEl;
    langPills.append(btn);
  }
  const activeLangCode = (tag) => {
    const t = String(tag || "").replaceAll("_", "-").toLowerCase();
    if (!t) return "";
    if (/^(?:yue|zhy|zh-(?:yue|(?:han[st]-)?(?:hk|mo)))(?:-|$)/.test(t))
      return "yue";
    if (/^(?:zh|cmn)(?:-|$)/.test(t)) return "zh";
    if (t.startsWith("fr")) return "fr";
    if (t.startsWith("en")) return "en";
    return "";
  };
  document.addEventListener("babyspeechactive", (event) => {
    const code = activeLangCode(event.detail?.lang);
    for (const [k, btn] of Object.entries(pillMap)) {
      btn.classList.toggle("speaking", k === code);
      btn.setAttribute("aria-current", k === code ? "true" : "false");
    }
  });
  other.setAttribute("data-own-reading", "");
  const hero = E(
    "section",
    { class: "panel picture-hero", "aria-label": "Selected picture" },
    [art, word, pinyin, langPills, other],
  );
  const result = E("div", { class: "controls center" }),
    grid = E("div", { class: "tile-grid" }),
    status = E("p", { id: "status", class: "status", role: "status" });
  const favorites = new Set(B.load("favoriteWords", []));
  const favKey = (w) => (V.favKey ? V.favKey(w) : w.en);
  let favoritesOnly = false,
    visibleList = [],
    pageIndex = 0;
  const pageSize = 6;
  const pager = E("nav", {
    class: "picture-pager",
    "aria-label": "Picture pages",
  });
  const favorite = E("button", {
    "aria-label": "Save favorite word",
    onclick: () => {
      const key = favKey(selected);
      if (favorites.has(key)) favorites.delete(key);
      else favorites.add(key);
      B.save("favoriteWords", [...favorites]);
      updateFavorite();
      if (favoritesOnly) render();
    },
  });
  function updateFavorite() {
    const saved = favorites.has(favKey(selected));
    favorite.textContent = saved ? "★ Saved" : "☆ Save word";
    favorite.setAttribute("aria-pressed", String(saved));
  }
  let selected = V.lookup("lion")[0],
    lastLetter = "",
    cycle = 0;
  function say(w) {
    stopSentencePlayback();
    return B.speakMultilingual(w, lang.value);
  }
  // Authentic Google Noto Color Emoji SVGs extracted from noto-color-emoji.woff2
  const EMOJI_SVG_SET = new Set([
    "1f6dd", "1f6de", "1f912", "1f914", "1f915", "1f916", "1f917", "1f91d",
    "1f929", "1f92b", "1f932", "1f938", "1f93e", "1f941", "1f944", "1f950",
    "1f951", "1f952", "1f954", "1f955", "1f956", "1f957", "1f958", "1f95a",
    "1f95b", "1f95c", "1f95d", "1f95e", "1f95f", "1f960", "1f963", "1f964",
    "1f965", "1f966", "1f967", "1f968", "1f96a", "1f96c", "1f96d", "1f96f",
    "1f970", "1f971", "1f975", "1f976", "1f980", "1f981", "1f982", "1f983",
    "1f984", "1f985", "1f986", "1f987", "1f988", "1f989", "1f98a", "1f98c",
    "1f98d", "1f98e", "1f98f", "1f990", "1f991", "1f992", "1f993", "1f994",
    "1f995", "1f997", "1f998", "1f999", "1f99a", "1f99b", "1f99c", "1f99d",
    "1f99e", "1f99f", "1f9a1", "1f9a2", "1f9a3", "1f9a4", "1f9a5", "1f9a6",
    "1f9a7", "1f9a8", "1f9a9", "1f9aa", "1f9ab", "1f9ac", "1f9ad", "1f9b4",
    "1f9b5", "1f9b6", "1f9b7", "1f9c0", "1f9c1", "1f9c2", "1f9c3", "1f9c4",
    "1f9c5", "1f9c7", "1f9c8", "1f9ca", "1f9cd", "1f9d1-200d-1f33e",
    "1f9d1-200d-1f373", "1f9d1-200d-1f3a8", "1f9d1-200d-1f3eb",
    "1f9d1-200d-1f527", "1f9d1-200d-1f52c", "1f9d1-200d-1f680",
    "1f9d1-200d-1f692", "1f9d1-200d-1f91d-200d-1f9d1", "1f9d1-200d-2695",
    "1f9d1-200d-2708", "1f9d7", "1f9e0", "1f9e2", "1f9e3", "1f9e4", "1f9e5",
    "1f9e6", "1f9e7", "1f9e9", "1f9ef", "1f9f1", "1f9f2", "1f9f4", "1f9f5",
    "1f9f7", "1f9f8", "1f9f9", "1f9fa", "1f9fb", "1f9fc", "1f9fd", "1fa76",
    "1fa77", "1fa7b", "1fa80", "1fa81", "1fa91", "1fa99", "1fa9c", "1fa9e",
    "1fa9f", "1faa1", "1faa2", "1faa3", "1faa5", "1faa8", "1faae", "1fab0",
    "1fab1", "1fab2", "1fab4", "1fab5", "1fab6", "1fab8", "1faba", "1fabc",
    "1fabf", "1fac0", "1fac1", "1face", "1facf", "1fad0", "1fad1", "1fad2",
    "1fad4", "1fad6", "1fad8", "1fada", "1fadb", "1fae3", "1fae7", "1faf4",
    "1faf7",
  ]);
  const emojiHex = (emoji) =>
    [...emoji]
      .map((c) => c.codePointAt(0))
      .filter((cp) => cp !== 0xfe0f)
      .map((cp) => cp.toString(16))
      .join("-");
  function renderIcon(node, w) {
    const hex = emojiHex(w.emoji);
    if (EMOJI_SVG_SET.has(hex)) {
      node.replaceChildren(
        E("img", {
          class: "icon-art",
          src: "../assets/emoji/" + hex + ".svg",
          alt: "",
          decoding: "async",
        }),
      );
    } else {
      node.textContent = w.emoji;
    }
  }
  function show(w, speak = true) {
    selected = w;
    updateFavorite();
    renderIcon(art, w);
    art.classList.remove("pop");
    void art.offsetWidth;
    art.classList.add("pop");
    word.textContent = w[lang.value];
    word.toggleAttribute("data-own-reading", lang.value === "zh");
    pinyin.textContent = lang.value === "zh" ? V.pinyin(w.zh) : "";
    pillWordMap.en.textContent = w.en;
    pillWordMap.fr.textContent = w.fr;
    pillWordMap.zh.textContent = w.zh;
    if (pillZhPinyin) pillZhPinyin.textContent = V.pinyin(w.zh);
    pillWordMap.yue.textContent = w.yue || w.zh;
    pillMap.en.setAttribute("aria-label", "English: " + w.en);
    pillMap.fr.setAttribute("aria-label", "Français: " + w.fr);
    pillMap.zh.setAttribute("aria-label", "Mandarin: " + w.zh);
    pillMap.yue.setAttribute("aria-label", "Cantonese: " + (w.yue || w.zh));
    other.textContent = "✏️ Trace " + w.zh;
    other.href =
      "../play/index.html?" + new URLSearchParams({ app: "hanzi", word: w.zh });
    other.setAttribute(
      "aria-label",
      "Trace " + w.zh + " · " + w.en + " · " + w.fr,
    );
    if (speak) say(w);
  }
  hero.append(
    E("div", { class: "controls center" }, [
      E("button", { text: "🔊 Listen", onclick: () => say(selected) }),
      favorite,
      E("button", {
        text: "🎲 Surprise me",
        onclick: () => {
          const list = entries();
          if (list.length) show(list[Math.floor(Math.random() * list.length)]);
          else B.status("Save a word first, or choose All words.");
        },
      }),
    ]),
  );
  function matchesFilters(w) {
    return (
      (category.value === "All" || w.category === category.value) &&
      (!favoritesOnly || favorites.has(favKey(w)))
    );
  }
  function entries() {
    return category.value === "All" && !favoritesOnly
      ? V.words
      : V.words.filter(matchesFilters);
  }
  function render(
    list = entries(),
    { preservePage = false, quietStatus = false } = {},
  ) {
    visibleList = list;
    if (preservePage) {
      const maxPage = Math.max(0, Math.ceil(visibleList.length / pageSize) - 1);
      if (pageIndex > maxPage) pageIndex = maxPage;
    } else {
      pageIndex = 0;
    }
    renderPage();
    if (!quietStatus) {
      B.status(
        list.length
          ? list.length + " pictures to explore."
          : "No pictures here yet. Try another category or save some favorite words.",
      );
    }
  }
  function renderPage() {
    const list = visibleList.slice(
      pageIndex * pageSize,
      (pageIndex + 1) * pageSize,
    );
    grid.replaceChildren(
      ...list.map((w) => {
        const glyph = E("span", { class: "tile-emoji", "aria-hidden": "true" });
        renderIcon(glyph, w);
        return E(
          "button",
          {
            class: "picture-tile",
            "aria-label": w[lang.value],
            onclick: () => show(w),
          },
          [glyph, E("strong", { text: w[lang.value] })],
        );
      }),
    );
    pager.replaceChildren();
    if (visibleList.length > pageSize) {
      const previous = E("button", {
        text: "← Previous",
        onclick: () => {
          pageIndex--;
          renderPage();
        },
      });
      const next = E("button", {
        text: "Next pictures →",
        onclick: () => {
          pageIndex++;
          renderPage();
        },
      });
      previous.disabled = pageIndex === 0;
      next.disabled = (pageIndex + 1) * pageSize >= visibleList.length;
      pager.append(
        previous,
        E("span", {
          role: "status",
          text:
            pageIndex + 1 + " / " + Math.ceil(visibleList.length / pageSize),
        }),
        next,
      );
    }
  }
  function letter(
    value,
    { preservePage = false, autoSelect = true, switchMode = true } = {},
  ) {
    if (switchMode) setPictureMode("browse");
    const n = V.normalize(value);
    const baseList = V.byLetter
      ? V.byLetter(n, lang.value)
      : entries().filter((w) =>
          V.normalize(
            lang.value === "zh" ? V.pinyin(w.zh) : w[lang.value],
          ).startsWith(n),
        );
    const list =
      category.value === "All" && !favoritesOnly
        ? baseList
        : baseList.filter(matchesFilters);
    render(list, { preservePage });
    if (autoSelect) {
      if (list.length) {
        cycle = n === lastLetter ? (cycle + 1) % list.length : 0;
        show(list[cycle]);
        lastLetter = n;
      } else B.status("No match yet. Try a different letter or category.");
    }
  }
  function find({
    preservePage = false,
    autoSelect = true,
    switchMode = true,
  } = {}) {
    if (switchMode) setPictureMode("browse");
    const text = input.value.trim();
    result.replaceChildren();
    if (!text) {
      render(entries(), { preservePage });
      return;
    }
    if (isEmoji && [...text].length === 1) {
      letter(text, { preservePage, autoSelect, switchMode });
      return;
    }
    const matches = V.lookup(text);
    const found = matches.length ? matches : V.lookupPinyin(text);
    if (found.length) {
      render(found, { preservePage });
      if (autoSelect) show(found[0]);
      return;
    }
    if (isEmoji) {
      const partial = V.search
        ? V.search(
            text,
            category.value === "All" && !favoritesOnly ? null : matchesFilters,
          )
        : entries().filter((w) =>
            [...w.aliases, w.fr, w.zh].some((value) =>
              V.normalize(value).includes(V.normalize(text)),
            ),
          );
      if (partial.length) {
        render(partial, { preservePage });
        return;
      }
    }
    const tokens = text.split(/\s+/);
    let known = 0;
    for (const token of tokens) {
      const w = V.lookup(token)[0] || V.lookupPinyin(token)[0];
      if (w) {
        known++;
        const glyph = E("span", { class: "tile-emoji", "aria-hidden": "true" });
        renderIcon(glyph, w);
        result.append(
          E("button", { class: "picture-tile", onclick: () => show(w) }, [
            glyph,
            E("strong", { text: w[lang.value] }),
          ]),
        );
      } else
        result.append(
          E("div", { class: "picture-tile" }, [
            E("span", { text: "❓" }),
            E("strong", { text: token }),
          ]),
        );
    }
    render(known ? [] : entries(), { preservePage });
    B.status(
      known
        ? "Pictures for " +
            known +
            " of " +
            tokens.length +
            " words. Question marks mean a word is not in our vocabulary."
        : "That word is not in our vocabulary yet. Explore the pictures below.",
    );
  }
  const form = E("form", { class: "controls" }, [
    input,
    E("button", { class: "primary", type: "submit", text: "✨ Find" }),
    lang,
    category,
  ]);
  form.onsubmit = (e) => {
    e.preventDefault();
    find();
  };
  const favoritesFilter = E("button", {
    text: "☆ Favorites",
    type: "button",
    "aria-pressed": "false",
    onclick: () => {
      favoritesOnly = !favoritesOnly;
      favoritesFilter.setAttribute("aria-pressed", String(favoritesOnly));
      favoritesFilter.textContent = favoritesOnly
        ? "★ Favorites · show all"
        : "☆ Favorites";
      setPictureMode("browse");
      render();
    },
  });
  form.classList.add("picture-search");
  main.append(form, hero, result, status);
  if (isEmoji) {
    const alphabet = E("div", {
      class: "alphabet-grid",
      "aria-label": "Alphabet",
    });
    for (const c of "ABCDEFGHIJKLMNOPQRSTUVWXYZ")
      alphabet.append(
        E("button", {
          text: c,
          onclick: () => {
            input.value = c;
            letter(c);
          },
        }),
      );
    const alphabetWrap = E("div", { class: "alphabet-wrap" }, [
      E("button", {
        type: "button",
        class: "rail-arrow",
        "aria-label": "Scroll letters left",
        text: "◀",
        onclick: () => alphabet.scrollBy({ left: -240, behavior: "smooth" }),
      }),
      alphabet,
      E("button", {
        type: "button",
        class: "rail-arrow",
        "aria-label": "Scroll letters right",
        text: "▶",
        onclick: () => alphabet.scrollBy({ left: 240, behavior: "smooth" }),
      }),
    ]);
    main.append(alphabetWrap);
    input.oninput = find;
    document.addEventListener("keydown", (e) => {
      if (
        e.target.matches("input,textarea,select") ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return;
      if (/^[a-zàâçéèêëîïôùûü]$/i.test(e.key)) {
        input.value = e.key;
        letter(e.key);
      }
    });
  }
  main.append(
    E("div", { class: "section-heading" }, [
      E("h2", { text: "A world of pictures" }),
      E("span", { class: "tag", text: V.words.length + " WORDS" }),
    ]),
    E("div", { class: "controls" }, [favoritesFilter]),
    grid,
    pager,
  );
  let challenge = null,
    answered = false,
    stars = 0;
  const quizPrompt = E("p", {
    class: "quiz-prompt",
    role: "status",
    text: "Listen, look, and find a friend.",
  });
  const choices = E("div", { class: "quiz-choices" });
  const reward = E("span", { class: "tag", text: "0 discoveries" });
  const quiz = E(
    "section",
    { class: "panel listening-game", "aria-label": "Listening game" },
    [
      E("div", { class: "section-heading" }, [
        E("h2", { text: "👂 Listen & find" }),
        reward,
      ]),
      quizPrompt,
      E("div", { class: "controls center" }, [
        E("button", {
          class: "primary",
          text: "▶ New round",
          onclick: newRound,
        }),
        E("button", {
          text: "🔊 Hear again",
          onclick: () => {
            if (challenge) say(challenge);
            else newRound();
          },
        }),
      ]),
      choices,
    ],
  );
  function newRound() {
    stopSentencePlayback();
    answered = false;
    const seen = new Set();
    const pool = entries().filter((w) => {
      if (seen.has(w.emoji)) return false;
      seen.add(w.emoji);
      return true;
    });
    if (pool.length < 3) {
      quizPrompt.textContent =
        "Choose a category with at least three different pictures.";
      choices.replaceChildren();
      challenge = null;
      return;
    }
    const sample = [];
    while (sample.length < 3)
      sample.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    challenge = sample[Math.floor(Math.random() * sample.length)];
    quizPrompt.textContent = "Find: " + challenge[lang.value];
    choices.replaceChildren(
      ...sample.map((w) => {
        const glyph = E("span", { class: "tile-emoji", "aria-hidden": "true" });
        renderIcon(glyph, w);
        return E(
          "button",
          {
            class: "quiz-choice",
            "aria-label": w[lang.value],
            onclick: (event) => {
              if (answered) return;
              if (w === challenge) {
                answered = true;
                stars++;
                reward.textContent = stars + " discoveries";
                event.currentTarget.classList.add("correct");
                quizPrompt.textContent = "🌟 You found it! " + w[lang.value];
                show(w, false);
                say(w);
              } else {
                quizPrompt.textContent =
                  "Have another look. Find: " + challenge[lang.value];
                event.currentTarget.classList.add("try-again");
              }
            },
          },
          [glyph, E("small", { text: w[lang.value] })],
        );
      }),
    );
    say(challenge);
  }
  function resetQuiz() {
    challenge = null;
    choices.replaceChildren();
    quizPrompt.textContent = "Listen, look, and find a friend.";
  }
  category.onchange = () => {
    resetQuiz();
    lastLetter = "";
    render();
  };
  const FEATURED_SENTENCES = [
    {
      id: "photosynthesis",
      grade: "Grade 5",
      icon: "🌱",
      topic: "Ecosystems",
      en: "Green leaves use sunlight, water, and carbon dioxide to make sugar and release oxygen.",
      fr: "Les feuilles vertes utilisent la lumière du soleil, l'eau et le dioxyde de carbone pour produire du sucre et libérer de l'oxygène.",
      zh: "绿叶利用阳光、水和二氧化碳制造糖分，并释放出氧气。",
      yue: "綠葉利用陽光、水同二氧化碳製造糖分，仲會釋放出氧氣。",
      pinyin:
        "Lǜ yè lì yòng yáng guāng, shuǐ hé èr yǎng huà tàn zhì zào táng fèn, bìng shì fàng chū yǎng qì.",
    },
    {
      id: "seasons-orbit",
      grade: "Grade 6",
      icon: "🌍",
      topic: "Astronomy",
      en: "Earth's tilted axis causes seasons as our planet orbits the bright Sun every year.",
      fr: "L'axe incliné de la Terre crée les saisons pendant que notre planète tourne autour du Soleil chaque année.",
      zh: "地球倾斜的自转轴让我们每年绕太阳公转时形成四季变化。",
      yue: "地球傾斜嘅自轉軸令我哋每年圍住太陽公轉嗰陣出現四季變化。",
      pinyin:
        "Dì qiú qīng xié de zì zhuàn zhóu ràng wǒ men měi nián rào tài yáng gōng zhuàn shí xíng chéng sì jì biàn huà.",
    },
    {
      id: "water-cycle",
      grade: "Grade 7",
      icon: "💧",
      topic: "Earth Science",
      en: "Warm ocean water evaporates into vapor, condenses into cool clouds, and falls back as rain.",
      fr: "L'eau chaude des océans s'évapore, se condense en nuages frais, puis retombe sur la terre en pluie.",
      zh: "温暖的海水蒸发成水汽，凝结成凉爽的云朵，再化作雨水落回大地。",
      yue: "溫暖嘅海水蒸發成水汽，凝結成涼爽嘅雲朵，再變成雨水落返大地。",
      pinyin:
        "Wēn nuǎn de hǎi shuǐ zhēng fā chéng shuǐ qì, níng jié chéng liáng shuǎng de yún duǒ, zài huà zuò yǔ shuǐ luò huí dà dì.",
    },
    {
      id: "electric-circuit",
      grade: "Grade 8",
      icon: "⚡",
      topic: "Physics",
      en: "A closed electric circuit carries tiny electrons from the battery through a glowing bulb.",
      fr: "Un circuit électrique fermé transporte de minuscules électrons de la pile jusqu'à l'ampoule brillante.",
      zh: "闭合电路把微小的电子从电池输送到发光的小灯泡。",
      yue: "閉合電路將微小嘅電子由電池送到發光嘅燈膽度。",
      pinyin:
        "Bì hé diàn lù bǎ wēi xiǎo de diàn zǐ cóng diàn chí shū sòng dào fā guāng de xiǎo dēng pào.",
    },
    {
      id: "algorithms-stars",
      grade: "Grade 9",
      icon: "🔭",
      topic: "Algorithms & Space",
      en: "Clever algorithms help space telescopes sort billions of distant stars and discover new worlds.",
      fr: "Des algorithmes ingénieux aident les télescopes spatiaux à trier des milliards d'étoiles et découvrir de nouveaux mondes.",
      zh: "巧妙的算法帮助太空望远镜整理数十亿颗遥远恒星，并发现新世界。",
      yue: "巧妙嘅演算法幫太空望遠鏡整理數十億顆遙遠恆星，仲發現新世界。",
      pinyin:
        "Qiǎo miào de suàn fǎ bāng zhù tài kōng wàng yuǎn jìng zhěng lǐ shù shí yì kē yáo yuǎn héng xīng, bìng fā xiàn xīn shì jiè.",
    },
  ];

  const SENTENCE_LANGS = [
    ["en", "EN", "en-CA"],
    ["fr", "FR", "fr-CA"],
    ["zh", "普通话", "zh-CN"],
    ["yue", "粵語", "zh-HK"],
  ];
  const localeForCode = (code) =>
    code === "yue"
      ? "zh-HK"
      : code === "zh"
        ? "zh-CN"
        : code === "fr"
          ? "fr-CA"
          : "en-CA";

  function tokenizeSentence(text, code) {
    const str = String(text || "");
    const parts = [];
    if (code === "zh" || code === "yue") {
      let buf = "";
      let bufStart = 0;
      for (let i = 0; i < str.length; ) {
        const cp = str.codePointAt(i);
        const ch = String.fromCodePoint(cp);
        const nextI = i + ch.length;
        if (/\p{Script=Han}/u.test(ch)) {
          if (buf) {
            parts.push({ text: buf, isToken: false, start: bufStart, end: i });
            buf = "";
          }
          parts.push({ text: ch, isToken: true, start: i, end: nextI });
        } else {
          if (!buf) bufStart = i;
          buf += ch;
        }
        i = nextI;
      }
      if (buf) {
        parts.push({ text: buf, isToken: false, start: bufStart, end: str.length });
      }
      return parts;
    }
    if (typeof Intl !== "undefined" && typeof Intl.Segmenter === "function") {
      const seg = new Intl.Segmenter(code === "fr" ? "fr" : "en", {
        granularity: "word",
      });
      for (const s of seg.segment(str)) {
        parts.push({
          text: s.segment,
          isToken: Boolean(s.isWordLike),
          start: s.index,
          end: s.index + s.segment.length,
        });
      }
      return parts;
    }
    const re = /([A-Za-zÀ-ÖØ-öø-ÿ0-9'’-]+)|([^A-Za-zÀ-ÖØ-öø-ÿ0-9'’-]+)/g;
    let m;
    while ((m = re.exec(str)) !== null) {
      parts.push({
        text: m[0],
        isToken: Boolean(m[1]),
        start: m.index,
        end: m.index + m[0].length,
      });
    }
    return parts;
  }

  let activeSentenceIdx = 0;
  let preferredSentenceLang = lang.value || "en";
  let displaySentenceLang = preferredSentenceLang;
  let sentenceRunId = 0;
  let activeFallbackTimer = null;
  let carouselScrollTimer = null;
  let programmaticScrollUntil = 0;

  const sentenceMeta = E("span", { class: "sentence-meta" });
  const sentencePillBtns = [];
  const sentenceLangBtns = {};
  const slideTokenEntries = FEATURED_SENTENCES.map(() => []);
  const slideCards = [];
  const slideTokenHolders = [];

  const sentencePillsWrap = E("div", {
    class: "sentence-pills",
    role: "group",
    "aria-label": "Choose featured sentence",
  });
  FEATURED_SENTENCES.forEach((s, idx) => {
    const pill = E("button", {
      type: "button",
      class: "sentence-num-pill",
      "data-sentence-idx": String(idx),
      "aria-label": "Sentence " + (idx + 1),
      "aria-pressed": idx === 0 ? "true" : "false",
      text: String(idx + 1),
      onclick: () => setActiveSentence(idx, { scroll: true }),
    });
    sentencePillBtns.push(pill);
    sentencePillsWrap.append(pill);
  });

  const prevSentenceBtn = E("button", {
    type: "button",
    class: "sentence-nav-btn",
    "aria-label": "Previous sentence",
    text: "◀",
    onclick: () =>
      setActiveSentence(
        (activeSentenceIdx - 1 + FEATURED_SENTENCES.length) %
          FEATURED_SENTENCES.length,
        { scroll: true },
      ),
  });
  const nextSentenceBtn = E("button", {
    type: "button",
    class: "sentence-nav-btn",
    "aria-label": "Next sentence",
    text: "▶",
    onclick: () =>
      setActiveSentence(
        (activeSentenceIdx + 1) % FEATURED_SENTENCES.length,
        { scroll: true },
      ),
  });
  const sentenceNav = E("div", { class: "sentence-nav" }, [
    prevSentenceBtn,
    sentencePillsWrap,
    nextSentenceBtn,
  ]);
  const sentenceHead = E("div", { class: "sentence-spotlight-head" }, [
    sentenceMeta,
    sentenceNav,
  ]);

  const sentenceCarousel = E("div", {
    class: "sentence-carousel",
    tabindex: "0",
    "aria-label": "Featured Grade 5 to 9 sentences",
  });
  FEATURED_SENTENCES.forEach((s, idx) => {
    const holder = E("span", { class: "sentence-tokens" });
    const cardBtn = E(
      "button",
      {
        type: "button",
        class: "sentence-card-btn",
        "data-sentence-idx": String(idx),
        onclick: () => {
          if (idx !== activeSentenceIdx) {
            setActiveSentence(idx, { scroll: true });
          }
          speakSentence();
        },
      },
      [
        E("span", { class: "sentence-speak-badge", "aria-hidden": "true", text: "🔊" }),
        holder,
      ],
    );
    const slide = E(
      "div",
      { class: "sentence-slide", "data-sentence-idx": String(idx) },
      [cardBtn],
    );
    slideTokenHolders.push(holder);
    slideCards.push(cardBtn);
    sentenceCarousel.append(slide);
  });

  const sentenceLangsRow = E("div", {
    class: "sentence-langs",
    role: "group",
    "aria-label": "Sentence voice",
  });
  for (const [code, label] of SENTENCE_LANGS) {
    const isCjk = code === "zh" || code === "yue";
    const chip = E("button", {
      type: "button",
      class: "sentence-lang-chip",
      "data-lang-code": code,
      "aria-pressed": code === displaySentenceLang ? "true" : "false",
      ...(isCjk ? { "data-own-reading": "" } : {}),
      text: label,
      onclick: () => {
        preferredSentenceLang = code;
        setSentenceDisplayLang(code);
        speakSentence([code]);
      },
    });
    sentenceLangBtns[code] = chip;
    sentenceLangsRow.append(chip);
  }

  const sentenceSpotlight = E(
    "section",
    {
      class: "panel sentence-spotlight",
      "aria-label": "Featured Grade 5 to 9 sentences",
    },
    [sentenceHead, sentenceCarousel, sentenceLangsRow],
  );

  function clearFallbackTimer() {
    if (activeFallbackTimer != null) {
      clearInterval(activeFallbackTimer);
      activeFallbackTimer = null;
    }
  }

  function clearTokenHighlights() {
    for (const entries of slideTokenEntries) {
      for (const tok of entries) {
        tok.el.classList.remove("is-spoken", "is-spoken-past");
        tok.el.removeAttribute("aria-current");
      }
    }
  }

  function highlightTokenIndex(entries, activeIdx) {
    for (let i = 0; i < entries.length; i++) {
      const el = entries[i].el;
      el.classList.toggle("is-spoken", i === activeIdx);
      el.classList.toggle("is-spoken-past", i < activeIdx);
      if (i === activeIdx) el.setAttribute("aria-current", "true");
      else el.removeAttribute("aria-current");
    }
  }

  function highlightByCharIndex(entries, charIndex) {
    if (!entries.length) return;
    let found = entries.findIndex(
      (tok) => tok.start <= charIndex && charIndex < tok.end,
    );
    if (found === -1) {
      for (let i = entries.length - 1; i >= 0; i--) {
        if (entries[i].start <= charIndex) {
          found = i;
          break;
        }
      }
    }
    if (found === -1) found = 0;
    highlightTokenIndex(entries, found);
  }

  function markAllTokensPast(entries) {
    for (const tok of entries) {
      tok.el.classList.remove("is-spoken");
      tok.el.classList.add("is-spoken-past");
      tok.el.removeAttribute("aria-current");
    }
  }

  function renderSlideTokens(idx, code) {
    const s = FEATURED_SENTENCES[idx];
    const holder = slideTokenHolders[idx];
    const cardBtn = slideCards[idx];
    const text = s[code] || s.en;
    const isCjk = code === "zh" || code === "yue";
    const locale = localeForCode(code);
    holder.setAttribute("lang", locale);
    holder.setAttribute("data-lang-code", code);
    if (isCjk) holder.setAttribute("data-own-reading", "");
    else holder.removeAttribute("data-own-reading");
    cardBtn.setAttribute(
      "aria-label",
      "Read sentence aloud: " + text,
    );
    const parts = tokenizeSentence(text, code);
    const tokens = [];
    const nodes = [];
    for (const part of parts) {
      if (part.isToken) {
        const span = E("span", {
          class: "sentence-token",
          "data-start": String(part.start),
          "data-end": String(part.end),
          ...(isCjk ? { "data-own-reading": "" } : {}),
          text: part.text,
        });
        tokens.push({ el: span, start: part.start, end: part.end });
        nodes.push(span);
      } else {
        nodes.push(document.createTextNode(part.text));
      }
    }
    slideTokenEntries[idx] = tokens;
    holder.replaceChildren(...nodes);
  }

  function setSentenceDisplayLang(code) {
    displaySentenceLang = code;
    for (let i = 0; i < FEATURED_SENTENCES.length; i++) {
      renderSlideTokens(i, code);
    }
    for (const [k, btn] of Object.entries(sentenceLangBtns)) {
      btn.setAttribute("aria-pressed", String(k === code));
    }
  }

  function updateSentenceHeader() {
    const s = FEATURED_SENTENCES[activeSentenceIdx];
    sentenceMeta.textContent = `${s.icon} ${s.grade} · ${s.topic}`;
    sentencePillBtns.forEach((btn, idx) => {
      const active = idx === activeSentenceIdx;
      btn.setAttribute("aria-pressed", String(active));
      if (active) {
        btn.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      }
    });
    slideCards.forEach((btn, idx) => {
      btn.setAttribute("aria-current", idx === activeSentenceIdx ? "true" : "false");
    });
  }

  function stopSentencePlayback({ clearSpeech = true, restoreLang = true } = {}) {
    sentenceRunId++;
    clearFallbackTimer();
    clearTokenHighlights();
    for (const btn of Object.values(sentenceLangBtns)) {
      btn.classList.remove("is-speaking");
    }
    for (const card of slideCards) {
      card.classList.remove("is-speaking");
    }
    if (restoreLang && displaySentenceLang !== preferredSentenceLang) {
      setSentenceDisplayLang(preferredSentenceLang);
    }
    if (clearSpeech) B.stop();
  }

  function setActiveSentence(idx, { scroll = true } = {}) {
    const clamped = Math.max(
      0,
      Math.min(FEATURED_SENTENCES.length - 1, Number(idx) || 0),
    );
    if (clamped !== activeSentenceIdx) {
      stopSentencePlayback();
    }
    activeSentenceIdx = clamped;
    updateSentenceHeader();
    if (scroll && sentenceCarousel.clientWidth > 0) {
      programmaticScrollUntil = Date.now() + 450;
      sentenceCarousel.scrollTo({
        left: clamped * sentenceCarousel.clientWidth,
        behavior: "smooth",
      });
    }
  }

  sentenceCarousel.addEventListener(
    "wheel",
    (e) => {
      if (
        Math.abs(e.deltaY) > Math.abs(e.deltaX) &&
        sentenceCarousel.scrollWidth > sentenceCarousel.clientWidth
      ) {
        e.preventDefault();
        sentenceCarousel.scrollBy({ left: e.deltaY, behavior: "auto" });
      }
    },
    { passive: false },
  );
  sentenceCarousel.addEventListener("scroll", () => {
    if (Date.now() < programmaticScrollUntil) return;
    clearTimeout(carouselScrollTimer);
    carouselScrollTimer = setTimeout(() => {
      if (Date.now() < programmaticScrollUntil) return;
      const w = sentenceCarousel.clientWidth;
      if (w <= 0) return;
      const idx = Math.max(
        0,
        Math.min(
          FEATURED_SENTENCES.length - 1,
          Math.round(sentenceCarousel.scrollLeft / w),
        ),
      );
      if (idx !== activeSentenceIdx) {
        setActiveSentence(idx, { scroll: false });
      }
    }, 80);
  });
  sentenceCarousel.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      setActiveSentence((activeSentenceIdx + 1) % FEATURED_SENTENCES.length, {
        scroll: true,
      });
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      setActiveSentence(
        (activeSentenceIdx - 1 + FEATURED_SENTENCES.length) %
          FEATURED_SENTENCES.length,
        { scroll: true },
      );
    }
  });

  async function speakSentence(forcedCodes = null) {
    stopSentencePlayback({ clearSpeech: true, restoreLang: false });
    const myRun = ++sentenceRunId;
    const s = FEATURED_SENTENCES[activeSentenceIdx];
    const mode = B.speechMode ? B.speechMode() : "all";
    let codes;
    if (Array.isArray(forcedCodes) && forcedCodes.length) {
      codes = forcedCodes;
    } else if (mode !== "all") {
      codes = [mode];
    } else {
      const order = ["en", "fr", "zh", "yue"];
      const start = Math.max(0, order.indexOf(preferredSentenceLang));
      codes = order.map((_, i) => order[(start + i) % order.length]);
    }
    const items = codes
      .map((code) => ({
        code,
        text: s[code] || "",
        lang: localeForCode(code),
      }))
      .filter((x) => x.text);
    if (!items.length) return false;

    const rate = Math.max(
      0.5,
      Math.min(1.2, Number(B.load("rate", 0.85)) || 0.85),
    );
    let gotBoundary = false;
    const skippedItems = [];
    const targetIdx = activeSentenceIdx;

    const startRateFallback = (item, entries) => {
      clearFallbackTimer();
      if (!entries.length) return;
      highlightTokenIndex(entries, 0);
      const isCjk = item.code === "zh" || item.code === "yue";
      const estMs = isCjk
        ? Math.max(900, (entries.length * 240) / rate)
        : Math.max(1000, (item.text.length * 60) / rate);
      const t0 = performance.now();
      activeFallbackTimer = setInterval(() => {
        if (myRun !== sentenceRunId || gotBoundary) {
          clearFallbackTimer();
          return;
        }
        const frac = Math.min(0.99, (performance.now() - t0) / estMs);
        const tokIdx = Math.min(
          entries.length - 1,
          Math.floor(frac * entries.length),
        );
        highlightTokenIndex(entries, tokIdx);
      }, 65);
    };

    const ok = await B.speakSequence(items, {
      itemStart: (item) => {
        if (myRun !== sentenceRunId) return;
        clearFallbackTimer();
        gotBoundary = false;
        setSentenceDisplayLang(item.code);
        for (const [k, btn] of Object.entries(sentenceLangBtns)) {
          btn.classList.toggle("is-speaking", k === item.code);
        }
        slideCards[targetIdx]?.classList.add("is-speaking");
        startRateFallback(item, slideTokenEntries[targetIdx]);
      },
      boundary: (event) => {
        if (myRun !== sentenceRunId) return;
        if (Number.isInteger(event?.charIndex)) {
          gotBoundary = true;
          clearFallbackTimer();
          highlightByCharIndex(slideTokenEntries[targetIdx], event.charIndex);
        }
      },
      itemSkip: (item, _idx, reason) => {
        if (myRun !== sentenceRunId) return;
        clearFallbackTimer();
        if (reason !== "canceled" && reason !== "empty") {
          skippedItems.push({ item, reason });
        }
      },
      itemEnd: () => {
        clearFallbackTimer();
        if (myRun !== sentenceRunId) return;
        markAllTokensPast(slideTokenEntries[targetIdx]);
      },
    });

    if (myRun !== sentenceRunId) return false;
    clearFallbackTimer();
    for (const btn of Object.values(sentenceLangBtns)) {
      btn.classList.remove("is-speaking");
    }

    if (skippedItems.length) {
      const noSynth = skippedItems.some((x) => x.reason === "no-synth");
      const hasChineseSkip = skippedItems.some(
        (x) => x.item.code === "zh" || x.item.code === "yue",
      );
      if (noSynth) {
        B.status(
          "Device speech synthesis is unavailable — showing paced visual read-along.",
        );
      } else if (hasChineseSkip) {
        B.status(
          "No natural local Chinese voice installed for full sentences — showing visual read-along.",
        );
      }
      for (const { item } of skippedItems) {
        if (myRun !== sentenceRunId) return false;
        slideCards[targetIdx]?.classList.add("is-speaking");
        setSentenceDisplayLang(item.code);
        for (const [k, btn] of Object.entries(sentenceLangBtns)) {
          btn.classList.toggle("is-speaking", k === item.code);
        }
        const entries = slideTokenEntries[targetIdx];
        const stepMs = Math.min(
          55,
          Math.max(20, Math.floor(600 / Math.max(1, entries.length))),
        );
        for (let i = 0; i < entries.length; i++) {
          if (myRun !== sentenceRunId) return false;
          highlightTokenIndex(entries, i);
          await new Promise((r) => setTimeout(r, stepMs));
        }
        if (myRun !== sentenceRunId) return false;
        markAllTokensPast(entries);
      }
      for (const btn of Object.values(sentenceLangBtns)) {
        btn.classList.remove("is-speaking");
      }
    }

    if (myRun === sentenceRunId) {
      slideCards[targetIdx]?.classList.remove("is-speaking");
      clearTokenHighlights();
      setSentenceDisplayLang(preferredSentenceLang);
    }
    return ok;
  }

  setSentenceDisplayLang(preferredSentenceLang);
  updateSentenceHeader();

  lang.addEventListener("change", () => {
    stopSentencePlayback();
    preferredSentenceLang = lang.value || "en";
    setSentenceDisplayLang(preferredSentenceLang);
    resetQuiz();
    lastLetter = "";
    cycle = 0;
    show(selected, false);
    render();
  });
  const browseBtn = E("button", {
    type: "button",
    class: "picture-mode-pill",
    "aria-pressed": "true",
    text: "🖼️ Browse Words",
    onclick: () => setPictureMode("browse"),
  });
  const listenBtn = E(
    "button",
    {
      type: "button",
      class: "picture-mode-pill",
      "aria-label": "Listen & find",
      "aria-pressed": "false",
      onclick: () => setPictureMode("listen"),
    },
    [E("span", { "aria-hidden": "true", text: "👂 " }), "Listen & find"],
  );
  const modeStrip = E(
    "div",
    {
      class: "picture-mode-strip",
      role: "group",
      "aria-label": "Picture activity mode",
    },
    [browseBtn, listenBtn],
  );
  function setPictureMode(mode) {
    const isListen = mode === "listen";
    browseBtn.setAttribute("aria-pressed", String(!isListen));
    listenBtn.setAttribute("aria-pressed", String(isListen));
    quiz.hidden = !isListen;
    grid.hidden = isListen;
    pager.hidden = isListen;
    result.hidden = isListen;
  }
  const help = main.parentNode.querySelector("dialog");
  help.append(
    E("p", {
      text: "Save words with the star and find them again in Favorites. Surprise me picks a word from your category. Tap a featured Grade 5–9 sentence to hear it read word by word in all 4 languages, or switch between the 5 sentences with the arrows and numbered pills. Listen & find gives you three different pictures; tap the word you hear.",
    }),
  );
  main.querySelector(".section-heading").remove();
  form.append(favoritesFilter);
  main.querySelectorAll(".controls:empty").forEach((node) => {
    if (node !== result) node.remove();
  });
  const browser = E("div", { class: "picture-browser" }, [
    sentenceSpotlight,
    modeStrip,
    quiz,
    grid,
    pager,
    result,
    status,
  ]);
  setPictureMode("browse");
  const workspace = E("div", { class: "picture-workspace" }, [hero, browser]);
  const alphaWrap = main.querySelector(".alphabet-wrap");
  if (alphaWrap) {
    form.after(alphaWrap, workspace);
  } else {
    form.after(workspace);
  }
  art.onclick = () => show(selected);
  art.onkeydown = (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      show(selected);
    }
  };
  show(selected, false);
  render();
  function refreshAfterExtendedLoad() {
    const isListenMode = listenBtn.getAttribute("aria-pressed") === "true";
    if (isListenMode) {
      if (!input.value.trim()) {
        render(entries(), { preservePage: true, quietStatus: true });
      }
      return;
    }
    if (input.value.trim()) {
      find({ preservePage: true, autoSelect: false, switchMode: false });
    } else {
      render(entries(), { preservePage: true });
    }
  }
  if (typeof V.loadExtended === "function") {
    const prevCount = V.words.length;
    V.loadExtended().then(() => {
      if (V.words.length > prevCount) refreshAfterExtendedLoad();
    });
  }
})();
