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
  const tierFootText = {
    "3-6": "Ages 3–6",
    "7-12": "Ages 7–12",
    hs: "High School",
    ug: "Undergraduate",
    ms: "Master's",
    phd: "PhD",
    deep: "High School → PhD",
  };
  const tierFoot = E("p", { class: "play-tier-foot" });
  const playExSlot = E("div", { class: "play-ex-slot", hidden: true });
  const playIdeaSummary = E("p", { class: "stem-idea-summary" });
  const playIdeaFormula = E("div", { class: "stem-idea-formula" });
  const playIdeaNote = E("p", { class: "stem-idea-note" });
  const playIdeaBody = E("div", { class: "play-bigger-idea-body" }, [
    playIdeaSummary,
    playIdeaFormula,
    playIdeaNote,
  ]);
  const playIdea = E(
    "details",
    { class: "play-bigger-idea", hidden: true },
    [E("summary", { text: "💡 Open the bigger idea" }), playIdeaBody],
  );
  playIdea.addEventListener("toggle", () => {
    if (playIdea.open) {
      const sa = playIdea.querySelector(".exp-scroll-area") || playIdea;
      sa.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      requestAnimationFrame(() => {
        sa.scrollIntoView?.({ block: "nearest", inline: "nearest" });
      });
    }
  });
  side.append(playExSlot, card, toggle, playIdea, tierFoot);
  main.append(row, E("div", { class: "game-spread" }, [stage, side]), feedback);
  let playExStepper = null;
  let playExTotal = 0;
  let playExOnSelect = null;
  let playExChapterKey = "";
  const next = E("button", {
    text: "New game ↻",
    onclick: () => {
      round++;
      if (playExTotal > 0) round = round % playExTotal;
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
  function storybookSvg(steps, filledCount, missingIdx = -1, solved = false) {
    const NS = "http://www.w3.org/2000/svg";
    const s = document.createElementNS(NS, "svg");
    s.setAttribute("viewBox", "0 0 540 94");
    s.setAttribute("role", "img");
    s.setAttribute("aria-label", "Storybook three-stage pipeline");
    s.style.cssText = "width:100%;height:min(13dvh,88px);display:block";
    const el = (tag, attrs, txt) => {
      const n = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
      if (txt !== undefined) n.textContent = txt;
      s.append(n);
      return n;
    };
    const xs = [90, 270, 450];
    const iconOf = (txt) => (Array.from(txt || "")[0] || "✦");
    for (let i = 0; i < 2; i++) {
      const lit = missingIdx >= 0 ? solved : filledCount > i + 1;
      el("line", {
        x1: xs[i] + 58,
        y1: 47,
        x2: xs[i + 1] - 64,
        y2: 47,
        stroke: lit ? "#228b60" : "#9aa8a1",
        "stroke-width": 4,
        "stroke-dasharray": lit ? "none" : "6 5",
        "stroke-linecap": "round",
      });
      el("polygon", {
        points: `${xs[i + 1] - 58},47 ${xs[i + 1] - 68},41 ${xs[i + 1] - 68},53`,
        fill: lit ? "#228b60" : "#9aa8a1",
      });
    }
    const nodes = steps.map((step, i) => {
      const isMissing = i === missingIdx && !solved;
      const isDone = missingIdx >= 0 ? !isMissing : i < filledCount;
      const isCurrent = missingIdx >= 0 ? isMissing : i === filledCount;
      const rect = el("rect", {
        x: xs[i] - 56,
        y: 16,
        width: 112,
        height: 62,
        rx: 16,
        fill: isDone ? "#d4f3e0" : isCurrent ? "#fdecc8" : "#f4efe4",
        stroke: isDone ? "#15803d" : isCurrent ? "#d97706" : "#b8b09c",
        "stroke-width": isCurrent ? 3 : 2,
      });
      const badge = el(
        "text",
        {
          x: xs[i],
          y: 43,
          "text-anchor": "middle",
          "font-size": 22,
          fill: "#1f2937",
        },
        isMissing ? "❓" : isDone ? iconOf(step) : String(i + 1),
      );
      const sub = el(
        "text",
        {
          x: xs[i],
          y: 66,
          "text-anchor": "middle",
          "font-size": 11.5,
          "font-weight": "bold",
          fill: "#334155",
        },
        isMissing ? "Missing step" : isDone ? "Stage " + (i + 1) + " ✓" : "Waiting…",
      );
      return { rect, badge, sub };
    });
    const actorIdx = missingIdx >= 0
      ? (solved ? 2 : missingIdx)
      : Math.min(2, Math.max(0, filledCount - 1));
    const actor = el(
      "text",
      {
        x: xs[actorIdx] + 38,
        y: 22,
        "text-anchor": "middle",
        "font-size": 18,
        style: "transition:all .25s ease",
      },
      solved ? "🌟" : "🧭",
    );
    return {
      svg: s,
      update(nextFilled, isSolved) {
        const active = missingIdx >= 0 ? (isSolved ? 2 : missingIdx) : Math.min(2, Math.max(0, nextFilled - 1));
        actor.setAttribute("x", String(xs[active] + 38));
        actor.textContent = isSolved ? "🌟" : "🧭";
        const lines = s.querySelectorAll("line");
        const arrows = s.querySelectorAll("polygon");
        for (let i = 0; i < 2; i++) {
          const lit = missingIdx >= 0 ? isSolved : nextFilled > i + 1;
          lines[i].setAttribute("stroke", lit ? "#228b60" : "#9aa8a1");
          lines[i].setAttribute("stroke-dasharray", lit ? "none" : "6 5");
          arrows[i].setAttribute("fill", lit ? "#228b60" : "#9aa8a1");
        }
        nodes.forEach(({ rect, badge, sub }, i) => {
          const isMissing = i === missingIdx && !isSolved;
          const isDone = missingIdx >= 0 ? !isMissing : i < nextFilled;
          const isCurrent = missingIdx >= 0 ? isMissing : i === nextFilled;
          rect.setAttribute("fill", isDone ? "#d4f3e0" : isCurrent ? "#fdecc8" : "#f4efe4");
          rect.setAttribute("stroke", isDone ? "#15803d" : isCurrent ? "#d97706" : "#b8b09c");
          rect.setAttribute("stroke-width", isCurrent ? "3" : "2");
          badge.textContent = isMissing ? "❓" : isDone ? iconOf(steps[i]) : String(i + 1);
          sub.textContent = isMissing ? "Missing step" : isDone ? "Stage " + (i + 1) + " ✓" : "Waiting…";
        });
      },
    };
  }
  function choose(title, choices, correct, why, onWin) {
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
              onWin?.();
              B.sfx?.win();
            } else {
              feedback.textContent = "Not quite that piece—try another one! " + title;
              B.sfx?.boing();
            }
          },
        }),
      );
    stage.append(prompt, tray);
    solution(correct + " · " + why);
  }
  function resetPlayExercises(nextKey = "") {
    if (playExChapterKey === nextKey) return;
    playExChapterKey = nextKey;
    playExTotal = 0;
    playExOnSelect = null;
    if (playExStepper) {
      playExStepper.destroy();
      playExStepper = null;
    }
    playExSlot.replaceChildren();
    playExSlot.hidden = true;
  }

  function registerPlayExercises(specsOrGenerator, opts = {}) {
    const cName = typeof currentChapterName === "function" ? currentChapterName() : "chapter";
    const storageKey = `play_${id}_${cName}`;
    const seed = opts.seed || storageKey;
    let bank = null;
    let total = 0;
    let onSelectCb = typeof opts.onSelect === "function" ? opts.onSelect : null;

    if (typeof specsOrGenerator === "function") {
      bank = window.ExerciseKit
        ? window.ExerciseKit.createBank({ seed, count: opts.count || 50, makeExercise: specsOrGenerator })
        : [];
      total = bank.length || opts.count || 50;
    } else if (Array.isArray(specsOrGenerator)) {
      bank = specsOrGenerator;
      total = bank.length;
    } else if (specsOrGenerator && typeof specsOrGenerator === "object") {
      if (typeof specsOrGenerator.onSelect === "function") onSelectCb = specsOrGenerator.onSelect;
      if (Array.isArray(specsOrGenerator.bank)) {
        bank = specsOrGenerator.bank;
        total = bank.length;
      } else if (typeof specsOrGenerator.makeExercise === "function" && window.ExerciseKit) {
        bank = window.ExerciseKit.createBank({
          seed: specsOrGenerator.seed || seed,
          count: specsOrGenerator.count || 50,
          makeExercise: specsOrGenerator.makeExercise,
        });
        total = bank.length;
      } else {
        total = Math.max(1, Math.trunc(Number(specsOrGenerator.total ?? specsOrGenerator.count) || 50));
      }
    }

    playExTotal = total;
    playExOnSelect = onSelectCb;
    const currentIdx = total > 0 ? ((Math.trunc(round) % total) + total) % total : 0;

    if (window.ExerciseKit && total > 1) {
      playExSlot.hidden = false;
      if (playExStepper) {
        playExStepper.setCurrent(currentIdx);
      } else {
        playExStepper = window.ExerciseKit.mountStepper(playExSlot, {
          total,
          current: currentIdx,
          labelPrefix: opts.labelPrefix || specsOrGenerator?.labelPrefix || "Ex",
          storageKey,
          onSelect: (idx) => api.setExercise(idx),
        });
      }
    }
    return bank && bank.length ? bank[currentIdx] : currentIdx;
  }

  let currentChapterName = () => "chapter";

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
    get exerciseIndex() {
      return round;
    },
    setExercise(idx) {
      const total = playExTotal > 0 ? playExTotal : 50;
      round = ((Math.trunc(Number(idx) || 0) % total) + total) % total;
      playExStepper?.setCurrent(round);
      if (typeof playExOnSelect === "function") {
        playExOnSelect(round);
        return;
      }
      if (typeof renderChapterView === "function") renderChapterView();
    },
    exercises: registerPlayExercises,
    markSolved(idx = round) {
      if (!window.ExerciseKit) return;
      const storageKey = `play_${id}_${currentChapterName()}`;
      window.ExerciseKit.markSolved(storageKey, idx);
      playExStepper?.refresh();
    },
  };
  if (window.Hands[id]) {
    tierFoot.textContent = "Ages 3–6 → 7–12";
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
  let renderChapterView = null;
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
  const reqChapter = query.get("chapter");
  const reqSlug = (reqChapter || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  chapter = Math.max(
    0,
    chapters.findIndex((c) => c.name === reqChapter) >= 0
      ? chapters.findIndex((c) => c.name === reqChapter)
      : reqSlug
        ? chapters.findIndex((c) => {
            const cSlug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
            return cSlug === reqSlug || reqSlug.split("-").every((tok) => tok.length >= 2 && cSlug.includes(tok));
          })
        : -1,
  );
  currentChapterName = () => chapters[chapter]?.name || "chapter";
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
      [E("span", { class: "chapter-pill-name", text: c.name })],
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
  function syncPlayExplanation(c, cTier) {
    playIdea.open = false;
    if (cTier === "3-6" || !window.ExplanationKit) {
      playIdea.hidden = true;
      window.ExplanationKit?.unmount(playIdea);
      playIdeaBody.replaceChildren(playIdeaSummary, playIdeaFormula, playIdeaNote);
      return;
    }
    playIdea.hidden = false;
    const expChapter = {
      id: c.id || c.name,
      name: c.name,
      title: c.name,
      tier: cTier,
      steps: c.steps,
      goal: c.goal,
      why: c.why,
      explanation: c.explanation,
      diagramParams: c.diagramParams,
      biggerIdea: c.biggerIdea || {
        summary: c.why || answer || `Explore ${c.name} interactively on the stage.`,
        formula: answer && answer.length <= 160 ? answer.split("\n")[0] : "",
        note: Array.isArray(c.steps) ? c.steps.join(" → ") : "",
      },
    };
    const spec = window.ExplanationKit.resolve(expChapter, {
      appId: id,
      title: c.name,
    });
    window.ExplanationKit.mount(playIdea, spec, {
      bodyEl: playIdeaBody,
      summaryEl: playIdeaSummary,
      formulaEl: playIdeaFormula,
      noteEl: playIdeaNote,
      title: c.name,
      tier: cTier,
    });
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
    const cTier = chapterTier(c);
    resetPlayExercises(`${id}::${c.name}`);
    tierFoot.textContent = tierFootText[cTier] || "";
    modes.hidden = !!c.play;
    if (c.exercises && !playExStepper) {
      api.exercises(c.exercises);
    }
    if (playExStepper) {
      playExStepper.setCurrent(round);
    }
    if (c.play) {
      c.play(api, round);
      syncPlayExplanation(c, cTier);
      return;
    }
    const steps = c.steps.slice();
    stage.append(E("p", { class: "concept", text: c.name }));
    if (kind === 1 || kind === 2) {
      const i = kind === 2 ? 0 : round % steps.length;
      const pipe = storybookSvg(steps, 0, i, false);
      const pathRow = E(
        "div",
        { class: "path" },
        steps.map((s, j) => E("span", { text: j === i ? "?" : s })),
      );
      stage.append(pipe.svg, pathRow);
      choose(c.goal, steps, steps[i], c.why, () => {
        pathRow.children[i].textContent = steps[i];
        pipe.update(steps.length, true);
      });
      syncPlayExplanation(c, cTier);
      return;
    }
    let index = 0;
    const pipe = storybookSvg(steps, 0, -1, false),
      slots = E(
        "div",
        { class: "path" },
        steps.map((s, i) => E("span", { text: String(i + 1) })),
      ),
      tray = E("div", { class: "choices" });
    stage.append(E("h2", { text: c.goal }), pipe.svg, slots, tray);
    shuffle(steps).forEach((step) =>
      tray.append(
        E("button", {
          text: step,
          onclick: (e) => {
            if (step !== steps[index]) {
              feedback.textContent = index
                ? "What happens right after " + steps[index - 1] + "?"
                : "Which piece starts the story?";
              B.sfx?.boing();
              return;
            }
            slots.children[index++].textContent = step;
            e.currentTarget.disabled = true;
            pipe.update(index, index === steps.length);
            if (index === steps.length) {
              feedback.textContent = "★ " + c.why;
              B.sfx?.win();
            } else {
              feedback.textContent = "Nice! What happens next?";
              B.sfx?.pop();
            }
          },
        }),
      ),
    );
    solution(steps.join(" → ") + " · " + c.why);
    syncPlayExplanation(c, cTier);
  }
  renderChapterView = render;
  render();
})();
