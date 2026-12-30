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
    settings: B.chineseSetting(),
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
  const art = E("span", { class: "big-emoji", text: "🦁" }),
    word = E("p", { class: "word-display", text: "lion" }),
    pinyin = E("p", { class: "pinyin" }),
    other = E("a", {
      class: "muted",
      style: "text-align:center",
      title: "Trace the Chinese word",
    });
  const hero = E(
    "section",
    { class: "panel picture-hero", "aria-label": "Selected picture" },
    [art, word, pinyin, other],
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
  // Crisp inline SVG art for newer emojis that older iPads/browsers miss (e.g., toothbrush, butter)
  const customArt = {
    toothbrush:
      '<svg viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true"><rect x="10" y="34" width="44" height="9" rx="4.5" transform="rotate(-32 32 38)" fill="#3b97c4"/><rect x="37" y="13" width="16" height="11" rx="3" transform="rotate(-32 45 18)" fill="#ffffff" stroke="#85bfd6" stroke-width="2"/><path d="M40 16l4 7M44 13l4 7M48 11l4 7" stroke="#5cc4e8" stroke-width="2" stroke-linecap="round"/><circle cx="48" cy="11" r="4" fill="#a8e6ff" opacity=".85"/></svg>',
    butter:
      '<svg viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true"><ellipse cx="32" cy="46" rx="26" ry="9" fill="#e2ecf2" stroke="#9eb5c2" stroke-width="2"/><rect x="14" y="24" width="28" height="18" rx="3" fill="#ffe066" stroke="#d9a726" stroke-width="2"/><polygon points="14,24 22,17 50,17 42,24" fill="#fff099" stroke="#d9a726" stroke-width="2"/><polygon points="42,24 50,17 50,35 42,42" fill="#f3c63d" stroke="#d9a726" stroke-width="2"/></svg>',
    soap:
      '<svg viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true"><rect x="10" y="24" width="44" height="24" rx="12" fill="#f7a8c4" stroke="#d97398" stroke-width="2"/><circle cx="20" cy="18" r="5" fill="#d9f4ff" stroke="#7cc6e8" stroke-width="1.5"/><circle cx="32" cy="14" r="6" fill="#d9f4ff" stroke="#7cc6e8" stroke-width="1.5"/><circle cx="46" cy="20" r="4" fill="#d9f4ff" stroke="#7cc6e8" stroke-width="1.5"/></svg>',
    mirror:
      '<svg viewBox="0 0 64 64" width="1em" height="1em" aria-hidden="true"><rect x="16" y="8" width="32" height="48" rx="16" fill="#d79b4b" stroke="#9c6a24" stroke-width="2"/><rect x="21" y="13" width="22" height="38" rx="11" fill="#cfefff"/><path d="M25 22l12-6M25 32l14-7" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/></svg>',
  };
  function renderIcon(node, w) {
    if (customArt[w.en]) node.innerHTML = customArt[w.en];
    else node.textContent = w.emoji;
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
    other.textContent = [w.en, w.fr, w.zh]
      .filter((t) => t !== w[lang.value])
      .join(" · ");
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
        const glyph = E("span", { "aria-hidden": "true" });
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
        result.append(
          E("button", { class: "picture-tile", onclick: () => show(w) }, [
            E("span", { text: w.emoji }),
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
  main.insertBefore(quiz, main.querySelector(".section-heading"));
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
      ...sample.map((w) =>
        E(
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
          [
            E("span", { text: w.emoji, "aria-hidden": "true" }),
            E("small", { text: w[lang.value] }),
          ],
        ),
      ),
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
  const help = main.parentNode.querySelector("dialog");
  help.append(
    E("p", {
      text: "Save words with the star and find them again in Favorites. Surprise me picks a word from your category. Listen & find gives you three different pictures; tap the word you hear. A retry costs nothing. New round starts another puzzle. Browse with Previous and Next pictures.",
    }),
  );
  const games = E("dialog", { class: "settings-dialog" }, [
    quiz,
    E("button", { text: "Done", onclick: () => games.close() }),
  ]);
  document.body.append(games);
  main.querySelector(".section-heading").remove();
  form.append(
    favoritesFilter,
    E("button", {
      type: "button",
      text: "Listen & find",
      onclick: () => games.showModal(),
    }),
  );
  main.querySelectorAll(".controls:empty").forEach((node) => {
    if (node !== result) node.remove();
  });
  hero.after(grid, pager);
  main.append(result, status);
  art.onclick = () => show(selected);
  show(selected, false);
  render();
})();
