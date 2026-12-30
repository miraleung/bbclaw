(() => {
  const B = BabyApps,
    E = B.el,
    query = new URLSearchParams(location.search);
  const id = query.get("app") || query.get("practice") || "algorithms",
    course = PlayCatalog[id];
  const safeExerciseTitle = () => {
    try {
      return document.referrer && sessionStorage.getItem("exerciseTitle");
    } catch {
      return "";
    }
  };
  const { main } = B.shell({
    title:
      course?.title ||
      (id === "linear_algebra"
        ? "Shape Machine"
        : safeExerciseTitle() ||
          id.replaceAll("_", " ")) + " games",
    icon: course?.icon || "✦",
    help: "Choose any chapter. Play by tapping the pieces. The answer starts face up. Hide solutions for a guessing game, then flip the card whenever you like.",
    settings: ["hanzi", "mandarin"].includes(id) ? B.chineseSetting() : null,
  });
  const select = (label, items, change) => {
    const s = E("select", { "aria-label": label });
    items.forEach((name, i) => s.append(E("option", { value: i, text: name })));
    s.onchange = () => change(Number(s.value));
    return s;
  };
  const shuffle = (items) => {
    const a = items.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const row = E("div", { class: "controls" }),
    stage = E("section", { class: "game-board" }),
    side = E("aside", { class: "answer-panel" }),
    feedback = E("p", { class: "feedback", role: "status" });
  let answer = "",
    hide = false,
    flipped = false,
    chapter = 0,
    round = 0;
  const card = E("button", {
      class: "answer-card",
      onclick: () => {
        flipped = !flipped;
        displayAnswer();
      },
    }),
    toggle = E("button", {
      text: "Hide solutions",
      onclick: () => {
        hide = !hide;
        flipped = false;
        displayAnswer();
      },
    });
  function displayAnswer() {
    const shown = hide === flipped;
    card.replaceChildren(
      E("small", { text: shown ? "Solution" : "Solution · face down" }),
      E("strong", { text: shown ? answer : "Tap to flip ↻" }),
    );
    card.setAttribute("aria-expanded", String(shown));
    toggle.textContent = hide ? "Show solutions" : "Hide solutions";
    toggle.setAttribute("aria-pressed", String(hide));
  }
  function solution(text) {
    answer = text;
    displayAnswer();
  }
  side.append(card, toggle);
  main.append(row, E("div", { class: "game-spread" }, [stage, side]), feedback);
  const next = E("button", {
    text: "New game ↻",
    onclick: () => {
      round++;
      render();
    },
  });
  let listenHandler = null;
  function onListen(fn) {
    listenHandler = typeof fn === "function" ? fn : null;
  }
  const listen = E("button", {
    text: "🔊 Listen",
    onclick: () => {
      if (typeof listenHandler === "function") {
        listenHandler();
        return;
      }
      B.stop();
      const spoken = B.cleanSpeechText(stage.innerText);
      if (id === "mandarin") B.speakChinese(spoken);
      else B.speak(spoken, "en-CA");
    },
  });
  let cleanups = [];
  function onCleanup(fn) {
    if (typeof fn === "function") cleanups.push(fn);
  }
  function runCleanups() {
    while (cleanups.length) {
      try {
        cleanups.pop()();
      } catch {}
    }
  }
  function choose(title, choices, correct, why) {
    const prompt = E("h2", { text: title }),
      tray = E("div", { class: "choices" });
    let won = false;
    for (const choice of shuffle(choices))
      tray.append(
        E("button", {
          text: choice,
          onclick: (e) => {
            if (won) return;
            if (choice === correct) {
              won = true;
              feedback.textContent = "★ " + why;
              e.currentTarget.classList.add("won");
              B.sfx?.win();
            } else {
              feedback.textContent = "Try another piece. " + title;
              B.sfx?.boing();
            }
          },
        }),
      );
    stage.append(prompt, tray);
    solution(correct + " · " + why);
  }
  const api = {
    B,
    E,
    row,
    stage,
    side,
    feedback,
    solution,
    select,
    next,
    choose,
    shuffle,
    onCleanup,
    onListen,
  };
  if (window.Hands[id]) {
    const teardown = window.Hands[id](api);
    if (typeof teardown === "function") onCleanup(teardown);
    else if (teardown && typeof teardown.then === "function") {
      teardown.then((fn) => {
        if (typeof fn === "function") onCleanup(fn);
      });
    }
    window.addEventListener("pagehide", runCleanups);
    if (id === "hanzi")
      row.append(
        wordDictionary(E, B),
        E("a", { class: "button", href: "?app=mandarin", text: "词句游戏" }),
      );
    return;
  }
  const experiments = window.Experiments[id] || [];
  const chapters = [...experiments, ...(course?.chapters || [])];
  if (!chapters.length) {
    stage.textContent = "Choose a game from the library.";
    side.hidden = true;
    return;
  }
  let kind = 0;
  function openChapter(n) {
    chapter = n;
    round = 0;
    try {
      const url = new URL(location.href);
      url.searchParams.set("chapter", chapters[n].name);
      history.replaceState(history.state, "", url);
    } catch {}
    render();
  }
  chapter = Math.max(
    0,
    chapters.findIndex((c) => c.name === query.get("chapter")),
  );
  const modes = select(
    "Game",
    ["Build the path", "Find the missing piece", "Find the start"],
    (n) => {
      kind = n;
      render();
    },
  );
  const picker = E("dialog", {
    class: "chapter-picker",
    "aria-label": "Find a chapter",
  });
  const search = E("input", {
    type: "search",
    placeholder: "Find a chapter…",
    "aria-label": "Search chapters",
    oninput: () => paintChapters(0),
  });
  let tierFilter = "all";
  const tierMenu = E("select", { "aria-label": "Age level" }, [
    E("option", { value: "all", text: "All levels" }),
    E("option", { value: "3-6", text: "🌱 Ages 3–6" }),
    E("option", { value: "7-12", text: "🧭 Ages 7–12" }),
    E("option", { value: "hs", text: "📐 High School" }),
    E("option", { value: "ug", text: "🎓 Undergrad" }),
    E("option", { value: "ms", text: "🧪 Masters" }),
    E("option", { value: "phd", text: "🔬 PhD" }),
    E("option", { value: "deep", text: "✨ All HS–PhD" }),
  ]);
  const chapterTier = (c) => c.tier || (c.play ? "7-12" : "3-6");
  const tierMatches = (c, filter) => {
    if (filter === "all") return true;
    const t = chapterTier(c);
    if (filter === "deep") return ["deep", "hs", "ug", "ms", "phd"].includes(t);
    return t === filter;
  };
  const tierBadge = {
    "3-6": "🌱 3–6",
    "7-12": "🧭 7–12",
    hs: "📐 HS",
    ug: "🎓 UG",
    ms: "🧪 MS",
    phd: "🔬 PhD",
    deep: "🔬 Deep",
  };
  const TIER_PILLS = [
    { id: "all", label: "All" },
    { id: "3-6", label: "🌱 3–6" },
    { id: "7-12", label: "🧭 7–12" },
    { id: "hs", label: "📐 HS" },
    { id: "ug", label: "🎓 UG" },
    { id: "ms", label: "🧪 MS" },
    { id: "phd", label: "🔬 PhD" },
    { id: "deep", label: "✨ All HS–PhD" },
  ];
  const tiles = E("div", { class: "chapter-tiles" });
  const count = E("span", { role: "status" });
  let sheet = 0;
  const previous = E("button", {
    text: "← Previous",
    onclick: () => paintChapters(sheet - 1),
  });
  const more = E("button", {
    text: "Next →",
    onclick: () => paintChapters(sheet + 1),
  });
  const browse = E("button", {
    type: "button",
    class: "chapters-dir-btn",
    text: "▦ Chapters",
    "aria-haspopup": "dialog",
    onclick: () => {
      search.value = "";
      tierMenu.value = tierFilter;
      paintChapters(Math.floor(chapter / 6));
      if (!pathsPanel.hidden) paintPath(Number(pathMenu.value));
      picker.showModal();
    },
  });
  const paths = window.StudyPaths[id] || [];
  const pathsPanel = E("div", { class: "study-paths", hidden: "" });
  const allChapters = E("div", {}, [
    E("div", { class: "controls" }, [search, tierMenu]),
    tiles,
    E("div", { class: "controls center" }, [previous, count, more]),
  ]);
  const pathMenu = select(
    "Study path",
    paths.map(([title]) => title),
    paintPath,
  );
  const pathSteps = E("ol", { class: "study-path-steps" });
  pathsPanel.append(pathMenu, pathSteps);
  function paintPath(index) {
    const [, ...names] = paths[index];
    pathSteps.replaceChildren(
      ...names.map((name) => {
        const position = chapters.findIndex((c) => c.name === name);
        const button = E("button", {
          text: name,
          "aria-current": position === chapter ? "step" : "false",
          onclick: () => {
            if (position >= 0 && !tierMatches(chapters[position], tierFilter)) {
              setTierFilter("all");
            }
            openChapter(position);
            picker.close();
            (barButtons[position] || browse).focus();
          },
        });
        button.disabled = position < 0;
        return E("li", {}, [button]);
      }),
    );
  }
  const switchView = E("button", {
    text: "Study paths",
    "aria-pressed": "false",
    onclick: () => {
      const show = pathsPanel.hidden;
      pathsPanel.hidden = !show;
      allChapters.hidden = show;
      switchView.textContent = show ? "All chapters" : "Study paths";
      switchView.setAttribute("aria-pressed", String(show));
      if (show) paintPath(Number(pathMenu.value));
    },
  });
  function paintChapters(index) {
    const filter = search.value.trim().toLowerCase();
    const shown = chapters
      .map((c, i) => [c, i])
      .filter(
        ([c]) =>
          c.name.toLowerCase().includes(filter) &&
          tierMatches(c, tierFilter),
      );
    const pages = Math.ceil(shown.length / 6);
    sheet = Math.min(index, Math.max(0, pages - 1));
    tiles.replaceChildren(
      ...shown.slice(sheet * 6, sheet * 6 + 6).map(([c, i]) =>
        E(
          "button",
          {
            "aria-label": c.name,
            "aria-current": i === chapter ? "true" : "false",
            onclick: () => {
              openChapter(i);
              picker.close();
              (barButtons[i] && !barButtons[i].hidden
                ? barButtons[i]
                : browse
              ).focus();
            },
          },
          [
            document.createTextNode(c.name),
            E("span", {
              class: "tier-badge",
              "aria-hidden": "true",
              "data-tier": chapterTier(c),
              text: tierBadge[chapterTier(c)],
            }),
          ],
        ),
      ),
    );
    count.textContent = pages
      ? sheet + 1 + " / " + pages
      : "No matching chapter";
    previous.disabled = sheet === 0;
    more.disabled = sheet + 1 >= pages;
  }
  picker.append(
    E("div", { class: "controls chapter-picker-top" }, [
      ...(paths.length ? [switchView] : []),
      E("button", { text: "Close", onclick: () => picker.close() }),
    ]),
    allChapters,
    pathsPanel,
  );
  main.append(picker);
  row.append(modes, next, listen);
  if (id === "mandarin")
    row.append(E("a", { class: "button", href: "?app=hanzi", text: "写汉字" }));
  const chapterBar = E("div", {
    class: "chapter-bar",
    role: "tablist",
    "aria-label": "Chapters",
  });
  const barButtons = chapters.map((c, i) => {
    const t = chapterTier(c);
    return E(
      "button",
      {
        type: "button",
        role: "tab",
        class: "chapter-pill",
        "aria-label": c.name,
        "aria-selected": String(i === chapter),
        "aria-current": i === chapter ? "true" : "false",
        "data-tier": t,
        onclick: () => openChapter(i),
      },
      [
        E("span", { class: "chapter-pill-name", text: c.name }),
        E("span", {
          class: "tier-badge",
          "aria-hidden": "true",
          "data-tier": t,
          text: tierBadge[t] || t,
        }),
      ],
    );
  });
  chapterBar.append(...barButtons);
  const tierStrip = E("div", {
    class: "tier-strip",
    role: "group",
    "aria-label": "Filter chapters by level",
  });
  const tierButtons = TIER_PILLS.map((spec) =>
    E("button", {
      type: "button",
      class: "tier-pill",
      "data-tier": spec.id,
      "aria-pressed": String(spec.id === tierFilter),
      text: spec.label,
      onclick: () => setTierFilter(spec.id),
    }),
  );
  tierStrip.append(...tierButtons);
  function setTierFilter(nextTier) {
    tierFilter = nextTier || "all";
    tierMenu.value = tierFilter;
    tierButtons.forEach((b) =>
      b.setAttribute("aria-pressed", String(b.dataset.tier === tierFilter)),
    );
    barButtons.forEach((btn, i) => {
      btn.hidden = !tierMatches(chapters[i], tierFilter);
    });
    paintChapters(0);
  }
  tierMenu.onchange = () => setTierFilter(tierMenu.value);
  const barWrap = E("div", { class: "chapter-bar-wrap" }, [
    E("button", {
      type: "button",
      class: "rail-arrow",
      "aria-label": "Scroll left",
      text: "◀",
      onclick: () => chapterBar.scrollBy({ left: -240, behavior: "smooth" }),
    }),
    chapterBar,
    E("button", {
      type: "button",
      class: "rail-arrow",
      "aria-label": "Scroll right",
      text: "▶",
      onclick: () => chapterBar.scrollBy({ left: 240, behavior: "smooth" }),
    }),
    browse,
  ]);
  const chapterNav = E(
    "nav",
    { class: "chapter-nav", "aria-label": "Chapter navigation" },
    [barWrap, tierStrip],
  );
  row.before(chapterNav);
  function syncBar() {
    barButtons.forEach((btn, i) => {
      btn.setAttribute("aria-selected", String(i === chapter));
      btn.setAttribute("aria-current", i === chapter ? "true" : "false");
    });
    if (!barButtons[chapter]?.hidden) {
      barButtons[chapter]?.scrollIntoView({
        behavior: "smooth",
        inline: "nearest",
        block: "nearest",
      });
    }
  }
  function render() {
    runCleanups();
    listenHandler = null;
    B.stop();
    flipped = false;
    syncBar();
    stage.replaceChildren();
    feedback.textContent = "";
    const c = chapters[chapter];
    modes.hidden = !!c.play;
    if (c.play) {
      c.play(api, round);
      return;
    }
    const steps = c.steps.slice();
    stage.append(E("p", { class: "concept", text: c.name }));
    if (kind === 1 || kind === 2) {
      const i = kind === 2 ? 0 : round % steps.length;
      stage.append(
        E(
          "div",
          { class: "path" },
          steps.map((s, j) => E("span", { text: j === i ? "?" : s })),
        ),
      );
      choose(c.goal, steps, steps[i], c.why);
      return;
    }
    let index = 0;
    const slots = E(
        "div",
        { class: "path" },
        steps.map((s, i) => E("span", { text: String(i + 1) })),
      ),
      tray = E("div", { class: "choices" });
    stage.append(E("h2", { text: c.goal }), slots, tray);
    shuffle(steps).forEach((step) =>
      tray.append(
        E("button", {
          text: step,
          onclick: (e) => {
            if (step !== steps[index]) {
              feedback.textContent = index
                ? "What happens after " + steps[index - 1] + "?"
                : "Which piece starts the experiment?";
              B.sfx?.boing();
              return;
            }
            slots.children[index++].textContent = step;
            e.currentTarget.disabled = true;
            if (index === steps.length) {
              feedback.textContent = "★ " + c.why;
              B.sfx?.win();
            } else {
              feedback.textContent = "What comes next?";
              B.sfx?.pop();
            }
          },
        }),
      ),
    );
    solution(steps.join(" → ") + " · " + c.why);
  }
  render();
})();
