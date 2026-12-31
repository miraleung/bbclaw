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
          B.stop();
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
      if (favorites.has(selected.en)) favorites.delete(selected.en);
      else favorites.add(selected.en);
      B.save("favoriteWords", [...favorites]);
      updateFavorite();
      if (favoritesOnly) render();
    },
  });
  function updateFavorite() {
    favorite.textContent = favorites.has(selected.en)
      ? "★ Saved"
      : "☆ Save word";
    favorite.setAttribute("aria-pressed", String(favorites.has(selected.en)));
  }
  let selected = V.lookup("lion")[0],
    lastLetter = "",
    cycle = 0;
  function say(w) {
    B.stop();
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
  function entries() {
    return V.words.filter(
      (w) =>
        (category.value === "All" || w.category === category.value) &&
        (!favoritesOnly || favorites.has(w.en)),
    );
  }
  function render(list = entries()) {
    visibleList = list;
    pageIndex = 0;
    renderPage();
    B.status(
      list.length
        ? list.length + " pictures to explore."
        : "No pictures here yet. Try another category or save some favorite words.",
    );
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
  function letter(value) {
    setPictureMode("browse");
    const n = V.normalize(value);
    const list = entries().filter((w) =>
      V.normalize(
        lang.value === "zh" ? V.pinyin(w.zh) : w[lang.value],
      ).startsWith(n),
    );
    render(list);
    if (list.length) {
      cycle = n === lastLetter ? (cycle + 1) % list.length : 0;
      show(list[cycle]);
      lastLetter = n;
    } else B.status("No match yet. Try a different letter or category.");
  }
  function find() {
    setPictureMode("browse");
    const text = input.value.trim();
    result.replaceChildren();
    if (!text) {
      render();
      return;
    }
    if (isEmoji && [...text].length === 1) {
      letter(text);
      return;
    }
    const matches = V.lookup(text);
    const found = matches.length ? matches : V.lookupPinyin(text);
    if (found.length) {
      render(found);
      show(found[0]);
      return;
    }
    if (isEmoji) {
      const partial = entries().filter((w) =>
        [...w.aliases, w.fr, w.zh].some((value) =>
          V.normalize(value).includes(V.normalize(text)),
        ),
      );
      if (partial.length) {
        render(partial);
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
    render(known ? [] : entries());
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
    B.stop();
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
  lang.addEventListener("change", () => {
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
      text: "Save words with the star and find them again in Favorites. Surprise me picks a word from your category. Listen & find gives you three different pictures; tap the word you hear. A retry costs nothing. New round starts another puzzle. Browse with Previous and Next pictures.",
    }),
  );
  main.querySelector(".section-heading").remove();
  form.append(favoritesFilter);
  main.querySelectorAll(".controls:empty").forEach((node) => {
    if (node !== result) node.remove();
  });
  const browser = E("div", { class: "picture-browser" }, [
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
})();
