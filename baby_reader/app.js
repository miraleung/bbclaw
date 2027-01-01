(() => {
  const B = BabyApps,
    E = B.el;
  const { main, dialog } = B.shell({
    title: "Story Shelf",
    icon: "📚",
    help: "Choose a cover. Tap a word to start there. Import a UTF-8 Markdown file with a # title and --- between pages. Put a picture on a page with ![description](data:image/png;base64,...). JSON backups restore your imported stories. Reading position lasts until you leave the reader.",
    settings: B.chineseSetting(),
  });
  const lang = B.languageSelect(),
    level = E("select", { "aria-label": "Reading level" }),
    collection = E("select", { "aria-label": "Story collection" });
  [
    "All levels",
    "First words",
    "Short sentences",
    "Short stories",
    "Longer stories",
    "Advanced stories",
  ].forEach((s, i) => level.append(E("option", { value: i, text: s })));
  [
    ["all", "All stories"],
    ["aesop", "Aesop & Fables"],
    ["chinese", "Chinese Fables"],
    ["monkey-king", "Monkey King"],
    ["curious", "Curious Milo"],
    ["stem", "STEM Stories"],
    ["classics", "Classic Tales"],
  ].forEach(([value, text]) =>
    collection.append(E("option", { value, text })),
  );
  const search = E("input", {
    type: "search",
    placeholder: "Find a book",
    "aria-label": "Find a book",
  });
  const shelf = E("section", { class: "book-shelf" }),
    bookView = E("section", { class: "book-view", hidden: "" });
  const pager = E("nav", { class: "controls center" }),
    controls = E("div", { class: "controls" }, [lang, collection, level, search]);
  const message = E("p", { role: "status", class: "status" });

  // -------------------------------------------------------------------------
  // 50 Story Detective Comprehension, Word-Hunt & Sequence Challenges
  // -------------------------------------------------------------------------
  const SD_STORAGE = "baby_reader_detective";
  const SD_CHALLENGES = [
    ["aesop-tortoise-hare", "en", "Story Quiz", "Who wins the race to the oak tree by taking steady steps?", "Tortoise", ["Hare", "Fox"], "Slow and steady wins the race."],
    ["aesop-lion-mouse", "en", "Story Quiz", "How did the tiny mouse repay the sleeping lion's kindness?", "Chewed free the rope net", ["Brought him honey", "Sang him to sleep"], "Even a tiny friend can help a mighty lion."],
    ["aesop-crow-pitcher", "en", "Story Quiz", "How did the thirsty crow reach water at the bottom of the pitcher?", "Dropped pebbles in one by one", ["Tipped the heavy jar over", "Dug under the pitcher"], "Stones displaced water upward to the rim."],
    ["aesop-ant-grasshopper", "en", "Story Quiz", "What were the ants collecting all summer while Grasshopper played?", "Wheat seeds for winter", ["Autumn leaves", "Shiny river pebbles"], "Planning ahead keeps the pantry full."],
    ["fontaine-corbeau", "fr", "Word Hunt (FR)", "In Le Corbeau et le Renard, what tasty prize did the crow hold?", "Un fromage", ["Une pomme", "Un pain"], "Maître Corbeau tenait en son bec un fromage."],
    ["hanfei-stump", "zh", "Word Hunt (ZH)", "In 守株待兔, what does 株 (zhū) refer to?", "A tree stump", ["A bamboo basket", "A mountain path"], "守株待兔 warns against waiting blindly for luck."],
    ["echo", "en", "STEM Story", "What scientific phenomenon makes Echo's voice bounce back?", "Sound waves reflecting off walls", ["Light bending in rain", "Wind blowing uphill"], "Hard cliff walls reflect sound waves back to your ears."],
    ["lantern", "en", "STEM Story", "Which algorithm helps find the right lantern fast by halving?", "Binary search", ["Random guessing", "Bubble sort"], "Checking the middle cuts the search space in half each step."],
    ["needle", "zh", "Idiom Quiz", "In 铁杵磨成针, how did the old woman turn an iron bar into a needle?", "Grinding steadily day by day", ["Melting it in a volcano", "Using a magic wand"], "只要功夫深，铁杵磨成针 — steady effort succeeds."],
    ["boat", "zh", "Logic Quiz", "Why couldn't the man in 刻舟求剑 find his sword using the notch on his boat?", "The boat moved while the sword stayed", ["The river froze solid", "A fish swallowed the notch"], "Reference frames change when the boat keeps moving!"],
    ["snake", "zh", "Fable Quiz", "Why did the artist in 画蛇添足 lose the contest?", "He wasted time adding feet to a snake", ["He forgot to bring ink", "He drew a tiny dragon"], "Adding unnecessary extras can ruin finished work."],
    ["tiger", "zh", "Fable Quiz", "In 狐假虎威, why did all the forest animals run from the fox?", "They saw the tiger walking behind him", ["The fox carried a bright lantern", "A storm was coming"], "The fox borrowed the tiger's intimidating presence."],
    ["aesop-tortoise-hare", "fr", "French Moral", "In Le Lièvre et la Tortue, what does 'Rien ne sert de courir' mean?", "Steady pacing beats rushing", ["Always run downhill", "Never share your clover"], "Il faut partir à point!"],
    ["aesop-lion-mouse", "fr", "Word Hunt (FR)", "In Le Lion et le Rat, what trapped the lion in the forest?", "Un filet de cordes", ["Une grande rivière", "Une haute montagne"], "Les petites dents de la souris ont coupé la corde."],
    ["aesop-crow-pitcher", "fr", "Word Hunt (FR)", "In La Corneille et la Cruche, what did the crow drop into the pitcher?", "Des petits cailloux", ["Des feuilles vertes", "Des fleurs jaunes"], "Caillou après caillou, l'eau monta jusqu'au bord."],
  ];

  // Expand deterministically to 50 genuinely distinct challenges across StoryLibrary!
  const allStoriesList = Array.isArray(window.StoryLibrary) ? window.StoryLibrary : [];
  const detectiveBank = ExerciseKit.createBank({
    seed: "story-detective-v1",
    count: 50,
    makeExercise: (idx, rng, tier) => {
      if (idx < SD_CHALLENGES.length) {
        const [bookId, bookLang, kind, question, answer, wrong, clue] = SD_CHALLENGES[idx];
        const choices = [answer, ...wrong];
        for (let i = choices.length - 1; i > 0; i--) {
          const j = rng.int(0, i);
          [choices[i], choices[j]] = [choices[j], choices[i]];
        }
        return {
          key: `sd-${idx}-${bookId}-${bookLang}`,
          bookId,
          bookLang,
          kind,
          question,
          answer,
          choices,
          clue,
          tier,
        };
      }
      const story = allStoriesList[(idx * 3) % Math.max(1, allStoriesList.length)] || {
        id: "aesop-tortoise-hare",
        level: 1,
        en: { title: "The Tortoise and the Hare", pages: ["Slow and steady wins the race."] },
      };
      const availLangs = ["en", "fr", "zh"].filter((l) => story[l]);
      const chosenLang = availLangs[idx % Math.max(1, availLangs.length)] || "en";
      const entry = story[chosenLang] || story.en;
      const pages = entry.pages || ["Read the story carefully."];

      if (idx < 35) {
        // Explorer: Word-Hunt & Page-Clue challenges
        const pageIdx = idx % pages.length;
        const pageText = pages[pageIdx];
        const words = pageText
          .replace(/[^\p{L}\p{N}\s]/gu, " ")
          .split(/\s+/)
          .filter((w) => w.length >= (chosenLang === "zh" ? 2 : 4));
        const targetWord = words[rng.int(0, Math.max(0, words.length - 1))] || entry.title;
        const otherBooks = allStoriesList.filter((b) => b.id !== story.id && b[chosenLang]);
        const wrongTitles = [];
        for (let k = 0; k < 12 && wrongTitles.length < 2; k++) {
          const cand = otherBooks[(idx + k * 5) % Math.max(1, otherBooks.length)];
          if (cand && cand[chosenLang]?.title && cand[chosenLang].title !== entry.title && !wrongTitles.includes(cand[chosenLang].title)) {
            wrongTitles.push(cand[chosenLang].title);
          }
        }
        while (wrongTitles.length < 2) wrongTitles.push(`Story #${wrongTitles.length + 2}`);
        const choices = [entry.title, ...wrongTitles];
        for (let i = choices.length - 1; i > 0; i--) {
          const j = rng.int(0, i);
          [choices[i], choices[j]] = [choices[j], choices[i]];
        }
        return {
          key: `sd-hunt-${idx}-${story.id}-${chosenLang}`,
          bookId: story.id,
          bookLang: chosenLang,
          kind: "Word Hunt",
          question: `Which story features "${targetWord}" on page ${pageIdx + 1}?`,
          answer: entry.title,
          choices,
          clue: `Open "${entry.title}" and check page ${pageIdx + 1}!`,
          tier,
        };
      }
      // Mastery 36-50: Story Sequence & Ending Recall
      const lastPage = pages[pages.length - 1];
      const snippet = lastPage.length > 52 ? lastPage.slice(0, 49) + "…" : lastPage;
      const otherSnippets = [];
      for (let k = 1; k <= 12 && otherSnippets.length < 2; k++) {
        const cand = allStoriesList[(idx + k * 7) % Math.max(1, allStoriesList.length)];
        const cEntry = cand?.[chosenLang] || cand?.en;
        const cPage = cEntry?.pages?.[cEntry.pages.length - 1];
        if (cPage && cand.id !== story.id) {
          const s = cPage.length > 52 ? cPage.slice(0, 49) + "…" : cPage;
          if (!otherSnippets.includes(s) && s !== snippet) otherSnippets.push(s);
        }
      }
      while (otherSnippets.length < 2) otherSnippets.push("They sailed away into the winter stars.");
      const choices = [snippet, ...otherSnippets];
      for (let i = choices.length - 1; i > 0; i--) {
        const j = rng.int(0, i);
        [choices[i], choices[j]] = [choices[j], choices[i]];
      }
      return {
        key: `sd-seq-${idx}-${story.id}-${chosenLang}`,
        bookId: story.id,
        bookLang: chosenLang,
        kind: "Sequence",
        question: `How does "${entry.title}" conclude?`,
        answer: snippet,
        choices,
        clue: `Check the final page of "${entry.title}".`,
        tier,
      };
    },
  });

  let activeSdIdx = 0;
  let sdPicked = null;
  const sdStepperHost = E("div");
  const sdPromptEl = E("div", { class: "sd-prompt" });
  const sdChoicesEl = E("div", { class: "sd-choices" });
  const sdStatusEl = E("span", { class: "muted", style: "font-size:12px;font-weight:700" });

  const sdSummary = E("p", { class: "stem-idea-summary" });
  const sdFormula = E("div", { class: "stem-idea-formula" });
  const sdNote = E("p", { class: "stem-idea-note" });
  const sdBody = E("div", { class: "play-bigger-idea-body" }, [sdSummary, sdFormula, sdNote]);
  const sdDetails = E("details", { class: "play-bigger-idea" }, [
    E("summary", { text: "💡 Bigger Idea · Story Arcs, Fables & Bilingual Reading (7–12)" }),
    sdBody,
  ]);

  function openChallengeBook(ex) {
    const found = [...imports, ...StoryLibrary].find(
      (b) => b.id === ex.bookId || b[ex.bookLang]?.title === ex.answer,
    );
    if (!found) return;
    if (found[ex.bookLang]) lang.value = ex.bookLang;
    open(found);
  }

  function renderSdQuest() {
    const ex = detectiveBank.get(activeSdIdx);
    const hasHanQ = /\p{Script=Han}/u.test(ex.question);
    sdPromptEl.replaceChildren(
      E("span", { class: "tag", text: ex.kind }),
      E("span", {
        text: ex.question,
        ...(hasHanQ ? { "data-own-reading": "" } : {}),
      }),
    );
    sdChoicesEl.replaceChildren(
      ...ex.choices.map((choice) => {
        const isPicked = sdPicked === choice;
        const isCorrect = choice === ex.answer;
        const cls =
          "sd-choice-btn" +
          (isPicked ? (isCorrect ? " is-correct" : " is-wrong") : "");
        return E("button", {
          type: "button",
          class: cls,
          text: choice,
          ...(/\p{Script=Han}/u.test(choice) ? { "data-own-reading": "" } : {}),
          onclick: () => {
            sdPicked = choice;
            if (isCorrect) {
              ExerciseKit.markSolved(SD_STORAGE, activeSdIdx);
              sdStepper?.refresh();
              sdStatusEl.textContent = `★ Great detective work! ${ex.clue}`;
            } else {
              sdStatusEl.textContent = `Hint: ${ex.clue}`;
            }
            renderSdQuest();
          },
        });
      }),
    );
    if (!sdPicked) {
      sdStatusEl.textContent = `Quest ${activeSdIdx + 1}/50 · Solve or open the matching story!`;
    }
  }

  const sdStepper = ExerciseKit.mountStepper(sdStepperHost, {
    total: 50,
    current: 0,
    labelPrefix: "Quest",
    storageKey: SD_STORAGE,
    onSelect: (idx) => {
      activeSdIdx = idx;
      sdPicked = null;
      renderSdQuest();
    },
  });

  if (window.ExplanationKit) {
    ExplanationKit.mount(
      sdDetails,
      {
        summary: {
          paragraphs: [
            "Great stories follow a clear five-part arc: Setting & Character, Inciting Problem, Rising Attempts, Turning-Point Climax, and Resolution/Moral.",
            "Reading the same fable in English, French, and Chinese lets you compare idioms side by side—like 'Slow and steady wins the race' ↔ 'Rien ne sert de courir' ↔ '守株待兔'.",
          ],
          formula: "Exposition → Problem → Rising Clues → Climax → Resolution & Moral",
          note: "Tap any word while reading to jump the narrator straight to that phrase.",
        },
        comic: {
          pages: [
            {
              title: "Page 1 · Five-Beat Story Mountain",
              panels: [
                {
                  title: "How Stories Climb & Resolve",
                  caption: "Every fable introduces a goal, tests the hero with a twist, and lands on a clear lesson.",
                  svgHtml: `<svg viewBox="0 0 280 150" role="img" aria-label="Story arc mountain diagram" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
                    <rect x="4" y="4" width="272" height="142" rx="12" fill="var(--surface,#fff)" stroke="var(--line-strong,#bfb39d)" stroke-width="1.5"/>
                    <text x="14" y="21" font-size="11" font-weight="800" fill="var(--ink,#19221f)">The Five-Step Story Arc</text>
                    <path d="M 22 114 L 78 96 L 142 42 L 204 88 L 258 110" fill="none" stroke="var(--accent,#0f6e56)" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>
                    <circle cx="22" cy="114" r="5" fill="var(--sky,#0284c7)"/><text x="26" y="132" font-size="9" font-weight="800" fill="var(--ink,#19221f)">Setup</text>
                    <circle cx="78" cy="96" r="5" fill="var(--yellow,#e5a018)"/><text x="78" y="85" text-anchor="middle" font-size="9" font-weight="800" fill="var(--ink,#19221f)">Problem</text>
                    <circle cx="142" cy="42" r="6" fill="var(--coral,#dc5434)"/><text x="142" y="34" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--coral,#dc5434)">Climax!</text>
                    <circle cx="204" cy="88" r="5" fill="var(--violet,#6d28d9)"/><text x="204" y="77" text-anchor="middle" font-size="9" font-weight="800" fill="var(--ink,#19221f)">Twist</text>
                    <circle cx="258" cy="110" r="5" fill="var(--success,#15803d)"/><text x="248" y="132" text-anchor="end" font-size="9" font-weight="800" fill="var(--success,#15803d)">Moral</text>
                  </svg>`,
                },
              ],
            },
            {
              title: "Page 2 · Reading Comprehension Strategies",
              panels: [
                {
                  title: "Clues in Context & Word Boundaries",
                  caption: "Follow highlighted word tiles as the narrator speaks to connect spoken rhythm with print.",
                  svgHtml: `<svg viewBox="0 0 280 150" role="img" aria-label="Highlighted reading comprehension clues" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
                    <rect x="4" y="4" width="272" height="142" rx="12" fill="var(--surface,#fff)" stroke="var(--line-strong,#bfb39d)" stroke-width="1.5"/>
                    <text x="14" y="21" font-size="11" font-weight="800" fill="var(--ink,#19221f)">Active Reading Detective</text>
                    <rect x="18" y="36" width="244" height="36" rx="9" fill="var(--soft,#dcf2ea)" stroke="var(--accent,#0f6e56)"/>
                    <text x="140" y="59" text-anchor="middle" font-size="11.5" font-weight="800" fill="var(--ink,#19221f)">Who? → What happened? → Why?</text>
                    <rect x="18" y="84" width="114" height="44" rx="9" fill="var(--yellow-soft,#fdecc8)" stroke="var(--yellow,#e5a018)"/>
                    <text x="75" y="103" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--cat-words-ink,#662d04)">Cause</text>
                    <text x="75" y="119" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted,#4e5c57)">Dropped pebbles</text>
                    <rect x="148" y="84" width="114" height="44" rx="9" fill="var(--sky-soft,#d9effd)" stroke="var(--sky,#0284c7)"/>
                    <text x="205" y="103" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--cat-numbers-ink,#0b4166)">Effect</text>
                    <text x="205" y="119" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted,#4e5c57)">Water rose to rim</text>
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
              body: "Strong readers actively predict what comes next, notice cause-and-effect links between pages, and compare idioms across languages.",
            },
            {
              heading: "2. Bilingual Idiom Bridges",
              body: "Notice how Aesop's Tortoise and the Hare ('Slow and steady wins the race') pairs with La Fontaine's 'Rien ne sert de courir, il faut partir à point' and Chinese idioms like 铁杵磨成针 (grinding an iron bar into a needle).",
            },
            {
              heading: "3. STEM & Literary Connections",
              body: "Several Story Shelf adventures link directly to interactive STEM labs (like Binary Search in The Lantern Map) so stories inspire hands-on experiments.",
            },
          ],
        },
      },
      { title: "Story Shelf · Narrative & Comprehension" },
    );
  }

  const sdBar = E("section", { class: "sd-bar", "aria-label": "Story Detective" }, [
    E("div", { class: "sd-top" }, [
      sdStepperHost,
      sdPromptEl,
      E("div", { class: "sd-actions" }, [
        E("button", {
          type: "button",
          text: "🔊 Read clue",
          onclick: () => {
            const ex = detectiveBank.get(activeSdIdx);
            B.stop();
            B.speak(ex.question, ex.bookLang === "fr" ? "fr-CA" : "en-CA");
          },
        }),
        E("button", {
          type: "button",
          text: "📖 Open story",
          onclick: () => openChallengeBook(detectiveBank.get(activeSdIdx)),
        }),
      ]),
    ]),
    sdChoicesEl,
    sdStatusEl,
    sdDetails,
  ]);

  renderSdQuest();

  const library = E("section", {}, [controls, shelf, pager, sdBar]);
  main.append(library, bookView, message);
  let offsets = [];
  let imports = [],
    book = null,
    page = 0,
    word = 0,
    revision = 0,
    playing = false,
    tiles = [],
    pageIndex = 0;
  const database = new Promise((resolve, reject) => {
    const request = indexedDB.open("little-story-shelf", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("stories", { keyPath: "id" });
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
  });
  function current() {
    return book[lang.value];
  }
  function stop() {
    revision++;
    playing = false;
    B.stop();
  }
  function collectionOf(item) {
    if (item.collection) return item.collection;
    if (item.id.startsWith("fontaine-") || item.id === "crow") return "aesop";
    if (item.id === "echo") return "stem";
    if (item.id.startsWith("hanfei-") || ["needle", "snake", "shell", "tiger", "boat"].includes(item.id)) return "chinese";
    return "classics";
  }
  function catalog() {
    return [...imports, ...StoryLibrary].filter(
      (item) =>
        item[lang.value] &&
        (collection.value === "all" || collectionOf(item) === collection.value) &&
        (!Number(level.value) || item.level === Number(level.value)) &&
        item[lang.value].title
          .toLowerCase()
          .includes(search.value.toLowerCase()),
    );
  }
  function imgSrc(item, index) {
    const path = item.images[index];
    return path?.startsWith("data:")
      ? path
      : path
        ? "../assets/books/" + path
        : null;
  }
  function illustration(item, index) {
    const src = imgSrc(item, index);
    if (src) return E("img", { src, alt: item.alt?.[index] || "" });
    if (item.scene) {
      const icons =
        typeof Intl.Segmenter === "function"
          ? [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(item.scene)]
              .map((s) => s.segment)
              .filter((s) => s.trim())
          : [...item.scene];
      return E(
        "div",
        { class: "fable-scene", "aria-hidden": "true" },
        icons.map((icon, i) =>
          E("span", {
            class: i === index % icons.length ? "in-focus" : "",
            text: icon,
          }),
        ),
      );
    }
    return E("span", { class: "cover-art", text: "📖" });
  }
  function cover(item) {
    return illustration(item, 0);
  }
  function showShelf() {
    stop();
    book = null;
    bookView.hidden = true;
    library.hidden = false;
    message.textContent = "";
    const list = catalog();
    pageIndex = Math.max(
      0,
      Math.min(pageIndex, Math.ceil(list.length / 6) - 1),
    );
    shelf.replaceChildren(
      ...list
        .slice(pageIndex * 6, pageIndex * 6 + 6)
        .map((item) =>
          E("button", { class: "book-cover", "data-collection": collectionOf(item), onclick: () => open(item) }, [
            cover(item),
            E("strong", { text: item[lang.value].title }),
            E("small", { text: "Level " + item.level }),
          ]),
        ),
    );
    pager.replaceChildren();
    if (list.length > 6) {
      const prev = E("button", {
        text: "←",
        "aria-label": "Previous covers",
        onclick: () => {
          pageIndex--;
          showShelf();
        },
      });
      const next = E("button", {
        text: "→",
        "aria-label": "Next covers",
        onclick: () => {
          pageIndex++;
          showShelf();
        },
      });
      prev.disabled = pageIndex === 0;
      next.disabled = (pageIndex + 1) * 6 >= list.length;
      pager.append(
        prev,
        E("span", { text: pageIndex + 1 + " / " + Math.ceil(list.length / 6) }),
        next,
      );
    } else if (!list.length) message.textContent = "No matching books.";
  }
  function open(item) {
    stop();
    book = item;
    page = word = 0;
    library.hidden = true;
    bookView.hidden = false;
    renderPage();
  }
  const play = E("button", {
    class: "primary",
    text: "▶ Read",
    onclick: () => {
      if (playing) {
        stop();
        play.textContent = "▶ Continue";
      } else read();
    },
  });
  function highlight(end = word + 1) {
    tiles.forEach((tile, i) =>
      tile.classList.toggle("reading", i >= word && i < end),
    );
  }
  function renderPage() {
    const entry = current(),
      isCantonese = lang.value === "zh" && B.voiceLang("zh") === "zh-HK",
      paragraph = E("div", {
        class: "book-text",
        lang: isCantonese ? "zh-HK" : lang.value,
      });
    if (isCantonese) paragraph.setAttribute("data-own-reading", "");
    tiles = [];
    offsets = [];
    let offset = 0;
    const segments =
      typeof Intl.Segmenter === "function"
        ? [
            ...new Intl.Segmenter(lang.value, { granularity: "word" }).segment(
              entry.pages[page],
            ),
          ].map((s) => [s.segment, s.isWordLike])
        : (
            entry.pages[page].match(
              lang.value === "zh"
                ? /[\p{Script=Han}]|[\p{L}\p{N}]+|[^\p{L}\p{N}]+/gu
                : /[\p{L}\p{N}]+|[^\p{L}\p{N}]+/gu,
            ) || []
          ).map((s) => [s, /[\p{L}\p{N}]/u.test(s)]);
    for (const [segment, isWord] of segments) {
      const start = offset;
      offset += segment.length;
      if (!isWord) {
        paragraph.append(segment);
        continue;
      }
      offsets.push(start);
      const index = tiles.length,
        tile = E("span", {
          text: segment,
          onclick: () => {
            stop();
            word = index;
            read();
          },
        });
      tiles.push(tile);
      paragraph.append(tile);
    }
    const prev = E("button", { text: "← Page", onclick: () => turn(-1) }),
      next = E("button", { text: "Page →", onclick: () => turn(1) });
    prev.disabled = !page;
    next.disabled = page === entry.pages.length - 1;
    play.textContent = playing ? "Ⅱ Pause" : "▶ Read";
    const art = illustration(book, page);
    bookView.replaceChildren(
      E("div", { class: "controls" }, [
        E("button", { text: "← Library", onclick: showShelf }),
        E("h2", { text: entry.title }),
      ]),
      E("div", { class: "book-spread" }, [art, paragraph]),
      E("nav", { class: "controls center" }, [
        prev,
        play,
        E("span", { text: page + 1 + " / " + entry.pages.length }),
        next,
        ...(book.labLink
          ? [E("a", { class: "button", href: book.labLink, text: "🔬 Try the Lab!" })]
          : []),
      ]),
      E("small", { class: "credit" }, [
        entry.credit || "Imported story",
        ...(entry.url
          ? [
              document.createTextNode(" · "),
              E("a", { href: entry.url, text: "Source" }),
              ...(entry.license
                ? [
                    document.createTextNode(" · "),
                    E("a", { href: entry.license, text: "License" }),
                  ]
                : []),
            ]
          : []),
      ]),
    );
    if (entry.original)
      bookView.append(
        E("details", { class: "original-passage" }, [
          E("summary", { text: "读一读原文" }),
          E("p", { lang: "zh-Hans", text: entry.original }),
        ]),
      );
    message.textContent = "";
    highlight();
  }
  function turn(delta) {
    stop();
    page += delta;
    word = 0;
    renderPage();
  }
  async function read() {
    const token = ++revision;
    playing = true;
    play.textContent = "Ⅱ Pause";
    while (token === revision && book) {
      if (word >= tiles.length) {
        if (page + 1 >= current().pages.length) {
          playing = false;
          word = 0;
          play.textContent = "▶ Read page again";
          message.textContent = "The end.";
          return;
        }
        page++;
        word = 0;
        renderPage();
        continue;
      }
      const text = current().pages[page],
        start = offsets[word];
      const remaining = text.slice(start).replace(/\n/g, " ");
      // Preserve punctuation and spaces within each utterance. A word boundary
      // is optional on device voices, so highlight the phrase until one arrives.
      const sentence =
        typeof Intl.Segmenter === "function"
          ? new Intl.Segmenter(lang.value, { granularity: "sentence" })
              .segment(remaining)
              [Symbol.iterator]()
              .next().value.segment
          : remaining.match(/^[\s\S]*?[.!?。！？]+[”’»"]*|^[\s\S]+/u)[0];
      let after = word + 1;
      const maxChunkChars = lang.value === "zh" ? 80 : 220;
      while (
        after < tiles.length &&
        offsets[after] < start + sentence.length &&
        offsets[after] - start < maxChunkChars
      )
        after++;
      const chunk = text.slice(
        start,
        Math.min(start + sentence.length, offsets[after] ?? text.length),
      );
      highlight(after);
      tiles[word].scrollIntoView({ block: "nearest" });
      const ok = await B.speak(
        chunk.replace(/\n/g, " "),
        B.voiceLang(lang.value),
        activeNarratorURI(),
        {
          boundary: (event) => {
            if (
              token !== revision ||
              event.name === "sentence" ||
              !Number.isInteger(event.charIndex)
            )
              return;
            while (
              word + 1 < after &&
              offsets[word + 1] <= start + event.charIndex
            )
              word++;
            highlight();
            tiles[word].scrollIntoView({ block: "nearest" });
          },
        },
      );
      if (token !== revision) return;
      if (!ok) {
        playing = false;
        play.textContent = "▶ Try reading";
        message.textContent =
          B.voiceLang(lang.value) === "zh-HK"
            ? "A Cantonese voice is unavailable. Add one in your device’s speech settings."
            : "A speech voice for this language is unavailable.";
        return;
      }
      word = after;
    }
  }
  [lang, collection, level].forEach((node) =>
    node.addEventListener("change", () => {
      pageIndex = 0;
      showShelf();
    }),
  );
  search.oninput = () => {
    pageIndex = 0;
    showShelf();
  };
  function markdown(name, text) {
    const heading = text.match(/^#\s+(.+)$/m),
      parts = text
        .replace(/^#\s+.+$/m, "")
        .trim()
        .split(/\n\s*---\s*\n/);
    const images = [],
      alt = [],
      pages = parts.map((part) => {
        let image = "",
          label = "";
        const content = part
          .replace(
            /!\[([^\]]*)\]\((data:image\/(?:png|jpeg|webp);base64,[a-z\d+/=]+)\)/i,
            (_, a, src) => {
              image = src;
              label = a;
              return "";
            },
          )
          .trim();
        images.push(image);
        alt.push(label);
        return content;
      });
    return {
      id:
        (typeof crypto !== "undefined" &&
          typeof crypto.randomUUID === "function" &&
          crypto.randomUUID()) ||
        "story-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10),
      level: Number(level.value) || 1,
      images,
      alt,
      [lang.value]: {
        title: heading?.[1] || name.replace(/\.[^.]*$/, ""),
        pages,
        credit: "Imported story",
      },
    };
  }
  function validate(item) {
    if (
      !item ||
      typeof item.id !== "string" ||
      !Number.isInteger(item.level) ||
      item.level < 1 ||
      item.level > 5 ||
      !Array.isArray(item.images) ||
      !item.images.every(
        (s) =>
          s === "" ||
          /^data:image\/(png|webp|jpeg);base64,[a-z\d+/=]+$/i.test(s),
      )
    )
      throw Error("Invalid story or illustration.");
    const result = {
      id: item.id,
      images: item.images,
      level: item.level,
      alt: Array.isArray(item.alt) ? item.alt.map(String) : [],
      ...(typeof item.collection === "string" ? { collection: item.collection } : {}),
      ...(typeof item.scene === "string" ? { scene: item.scene } : {}),
      ...(typeof item.labLink === "string" && /^\.\.\//.test(item.labLink) ? { labLink: item.labLink } : {}),
    };
    const languages = ["en", "fr", "zh"].filter((l) => item[l]);
    if (!languages.length)
      throw Error("Choose an English, French or Chinese story.");
    for (const l of languages) {
      const e = item[l];
      if (
        typeof e.title !== "string" ||
        !Array.isArray(e.pages) ||
        !e.pages.length ||
        !e.pages.every((p) => typeof p === "string" && p.trim()) ||
        e.pages.length !== item.images.length
      )
        throw Error("Each page needs text.");
      result[l] = { title: e.title, pages: e.pages, credit: "Imported story" };
    }
    return result;
  }
  async function refresh() {
    const db = await database;
    imports = await new Promise((res, rej) => {
      const q = db.transaction("stories").objectStore("stories").getAll();
      q.onsuccess = () => res(q.result);
      q.onerror = () => rej(q.error);
    });
    showShelf();
  }
  const upload = E("input", {
    type: "file",
    accept: ".md,.txt,.json",
    multiple: "",
    "aria-label": "Import Markdown or library backup",
  });
  upload.onchange = async () => {
    try {
      const incoming = [];
      for (const f of upload.files) {
        const content = await f.text();
        if (/\.json$/i.test(f.name)) {
          const backup = JSON.parse(content);
          if (
            backup.format !== "baby-story-shelf-1" ||
            !Array.isArray(backup.books)
          )
            throw Error("Unknown backup format.");
          incoming.push(...backup.books.map(validate));
        } else incoming.push(validate(markdown(f.name, content)));
      }
      const db = await database;
      await new Promise((res, rej) => {
        const tx = db.transaction("stories", "readwrite");
        tx.oncomplete = res;
        tx.onabort = () => rej(tx.error);
        incoming.forEach((b) => tx.objectStore("stories").put(b));
      });
      await refresh();
      message.textContent = "Imported " + incoming.length + " stories.";
    } catch (e) {
      message.textContent = "Import failed. " + e.message;
    } finally {
      upload.value = "";
    }
  };
  function backup() {
    const a = E("a", {
      download: "story-shelf.json",
      href: URL.createObjectURL(
        new Blob(
          [JSON.stringify({ format: "baby-story-shelf-1", books: imports })],
          { type: "application/json" },
        ),
      ),
    });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  const manage = E("dialog", { class: "settings-dialog" }, [
    E("h2", { text: "My books" }),
    E("p", {
      text: "Import Markdown in the selected language. Use a # title and put --- on its own line between pages. Export saves all your imported books and their pictures.",
    }),
    upload,
    E("button", { text: "Export my books", onclick: backup }),
    E("button", { text: "Done", onclick: () => manage.close() }),
  ]);
  document.body.append(manage);
  controls.append(
    E("button", { text: "My books", onclick: () => manage.showModal() }),
  );
  const voiceMenu = E("select", { id: "readerVoice" });
  const voiceWarn = E("p", { class: "muted", role: "status" });
  const voiceKey = () =>
    "readerVoice." + (B.voiceLang(lang.value) === "zh-HK" ? "yue" : lang.value);
  function activeNarratorURI() {
    const locale = B.voiceLang(lang.value);
    const available = B.rankVoices(locale);
    const stored = B.load(voiceKey(), "");
    if (!stored) return null;
    const match = available.find((v) => v.voiceURI === stored);
    if (!match || B.isLowQualityVoice?.(match)) return null;
    return match.voiceURI;
  }
  function voices() {
    const locale = B.voiceLang(lang.value);
    const available = B.rankVoices(locale);
    voiceMenu.replaceChildren(
      E("option", { value: "", text: "Device default" }),
      ...available.map((v) =>
        E("option", {
          value: v.voiceURI,
          text:
            v.name +
            " · " +
            v.lang +
            (B.isLowQualityVoice?.(v) ? " (robotic)" : ""),
        }),
      ),
    );
    const safeStored = activeNarratorURI();
    voiceMenu.value = safeStored || "";
    const chosen = B.chooseVoice(locale, safeStored);
    if (!chosen) {
      voiceWarn.textContent =
        "No narrator voice installed for " + locale + " on this device.";
    } else if (B.isLowQualityVoice?.(chosen)) {
      voiceWarn.textContent =
        "Only a robotic narrator (" +
        chosen.name +
        ") is available. Install a natural voice in device settings for clearest story reading.";
    } else {
      voiceWarn.textContent = "";
    }
    voiceWarn.hidden = !voiceWarn.textContent;
  }
  voiceMenu.onchange = () => {
    B.save(voiceKey(), voiceMenu.value);
    voices();
  };
  dialog.append(
    E("label", { for: "readerVoice", text: "Story narrator" }),
    voiceMenu,
    voiceWarn,
  );
  lang.addEventListener("change", voices);
  document.addEventListener("babyvoiceschanged", voices);
  document.addEventListener("babyvoiceprefchanged", voices);
  function syncVoiceMode() {
    voices();
    if (lang.value !== "zh") return;
    if (playing) {
      stop();
      play.textContent = "▶ Continue";
    }
    const textEl = bookView.querySelector(".book-text");
    if (textEl) {
      const isCantonese = B.voiceLang("zh") === "zh-HK";
      textEl.lang = isCantonese ? "zh-HK" : "zh";
      textEl.toggleAttribute("data-own-reading", isCantonese);
      if (isCantonese) {
        textEl.querySelectorAll("[data-reading]").forEach((n) => delete n.dataset.reading);
      } else {
        textEl.querySelectorAll("span").forEach((n) => {
          if (/\p{Script=Han}/u.test(n.textContent))
            n.dataset.reading = window.PinyinGuide?.reading(n.textContent) || "";
        });
      }
    }
  }
  document.addEventListener("babychinesevoicechanged", syncVoiceMode);
  document.addEventListener("babyspeechmodechanged", syncVoiceMode);
  window.addEventListener("pageshow", voices);
  window.addEventListener("online", voices);
  window.addEventListener("offline", voices);
  voices();
  showShelf();
  refresh().catch(() => {
    message.textContent =
      "Browser storage unavailable. Preloaded books are ready.";
  });
  window.addEventListener("pagehide", stop);
})();
