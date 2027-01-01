/* Shared interactive STEM workbench for multi-tier direct-manipulation apps. */
window.StemStudio = (() => {
  const B = window.BabyApps;
  const E = B.el;
  const SVG_NS = "http://www.w3.org/2000/svg";

  const TIERS = {
    "3-6": { id: "3-6", label: "🌱 3–6", short: "3–6", icon: "🌱", name: "Ages 3–6" },
    "7-12": { id: "7-12", label: "🔭 7–12", short: "7–12", icon: "🔭", name: "Ages 7–12" },
    hs: { id: "hs", label: "📐 HS", short: "HS", icon: "📐", name: "High School" },
    ug: { id: "ug", label: "🎓 UG", short: "UG", icon: "🎓", name: "Undergraduate" },
    ms: { id: "ms", label: "⚙️ MS", short: "MS", icon: "⚙️", name: "Master's" },
    phd: { id: "phd", label: "🔬 PhD", short: "PhD", icon: "🔬", name: "PhD" },
  };

  const TIER_ORDER = ["3-6", "7-12", "hs", "ug", "ms", "phd"];
  const LEVELS = [...TIER_ORDER];

  const unitRegistry = new Map();
  const inFlightUnitLoads = new Map();

  function makeUnitKey(appId, unitId) {
    return `${String(appId || "")}::${String(unitId || "")}`;
  }

  function registerUnit(appId, unitId, chapters) {
    const key = makeUnitKey(appId, unitId);
    const list = Array.isArray(chapters)
      ? chapters.slice()
      : chapters && typeof chapters === "object"
        ? Object.values(chapters)
        : [];
    unitRegistry.set(key, list);
    return list;
  }

  const LANG_META = [
    { code: "en", label: "EN", lang: "en-CA", ownReading: false },
    { code: "fr", label: "FR", lang: "fr-CA", ownReading: false },
    { code: "zh", label: "普通话", lang: "zh-CN", ownReading: true },
    { code: "yue", label: "粤语", lang: "zh-HK", ownReading: true },
  ];

  function tierInfo(tierId) {
    return TIERS[tierId] || TIERS["3-6"];
  }

  function svgEl(tag, attrs = {}, parent = null) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [key, value] of Object.entries(attrs)) {
        if (value == null || value === false) continue;
        if (key === "text") node.textContent = String(value);
        else if (key.startsWith("on") && typeof value === "function") {
          node.addEventListener(key.slice(2), value);
        } else {
          node.setAttribute(key, String(value));
        }
      }
    }
    if (parent) parent.append(node);
    return node;
  }

  function isCantoneseTag(tag) {
    return /^(?:yue|zhy|zh-(?:yue|(?:han[st]-)?(?:hk|mo)))(?:-|$)/.test(tag);
  }

  function langCodeMatches(activeLang, pillLang) {
    const active = String(activeLang || "").replaceAll("_", "-").toLowerCase();
    const target = String(pillLang || "").toLowerCase();
    if (!active) return false;
    if (target === "zh-hk") return isCantoneseTag(active);
    if (target === "zh-cn")
      return /^(?:zh|cmn)(?:-|$)/.test(active) && !isCantoneseTag(active);
    return active.split("-")[0] === target.split("-")[0];
  }

  function mount(container, config) {
    if (!container) throw new Error("StemStudio.mount requires a container element.");
    const appId = String(config?.id || "");
    const isUnitMode = Array.isArray(config?.units) && config.units.length > 0;

    const rawBase = config?.unitBaseUrl != null ? String(config.unitBaseUrl) : "./";
    const normalizedBase = rawBase === "" ? "./" : rawBase.endsWith("/") ? rawBase : rawBase + "/";

    function resolveUnitSrc(scriptPath) {
      const pathStr = String(scriptPath || "");
      try {
        const baseUrl = new URL(normalizedBase, location.href);
        return new URL(pathStr, baseUrl).href;
      } catch {
        return normalizedBase + pathStr;
      }
    }

    const units = [];
    const flatChapters = [];

    if (isUnitMode) {
      const initialMap = new Map();
      for (const ch of Array.isArray(config.initialChapters) ? config.initialChapters : []) {
        if (ch && ch.id) initialMap.set(ch.id, ch);
      }
      for (const ch of Array.isArray(config.chapters) ? config.chapters : []) {
        if (ch && ch.id && !initialMap.has(ch.id)) initialMap.set(ch.id, ch);
      }

      config.units.forEach((rawUnit, unitIndex) => {
        const regList = unitRegistry.get(makeUnitKey(appId, rawUnit.id));
        const regMap = new Map((regList || []).map((c) => [c.id, c]));
        const unitChapters = (Array.isArray(rawUnit.chapters) ? rawUnit.chapters : []).map((stub) => {
          const full =
            regMap.get(stub.id) ||
            initialMap.get(stub.id) ||
            (typeof stub.mount === "function" ? stub : null);
          const hasImpl =
            regMap.has(stub.id) ||
            initialMap.has(stub.id) ||
            typeof stub.mount === "function" ||
            !rawUnit.script;
          return {
            ...stub,
            ...(full || {}),
            id: stub.id,
            tier: full?.tier || stub.tier || rawUnit.level || "3-6",
            isExtra: Boolean(full?.isExtra ?? stub.isExtra ?? rawUnit.isExtra),
            formula: full?.biggerIdea?.formula || stub.formula || "",
            keywords: full?.keywords || stub.keywords || "",
            _loaded: Boolean(hasImpl),
          };
        });
        const unit = {
          id: rawUnit.id || `unit-${unitIndex + 1}`,
          level: rawUnit.level || unitChapters[0]?.tier || "3-6",
          course: rawUnit.course || "",
          title: rawUnit.title || `Unit ${unitIndex + 1}`,
          shortTitle: rawUnit.shortTitle || "",
          icon: rawUnit.icon || "",
          isExtra: Boolean(rawUnit.isExtra),
          script: rawUnit.script || "",
          loaded: Boolean(!rawUnit.script || regList || (unitChapters.length > 0 && unitChapters.every((c) => c._loaded))),
          chapters: unitChapters,
        };
        units.push(unit);
        unit.chapters.forEach((ch, localIndex) => {
          flatChapters.push({
            chapter: ch,
            unit,
            unitIndex,
            localIndex,
            globalIndex: flatChapters.length,
          });
        });
      });
    } else {
      const legacyChapters = Array.isArray(config?.chapters) ? config.chapters : [];
      const unitChapters = legacyChapters.map((ch) => ({
        ...ch,
        tier: ch.tier || "3-6",
        isExtra: Boolean(ch.isExtra),
        _loaded: true,
      }));
      const unit = {
        id: "__flat__",
        level: unitChapters[0]?.tier || "3-6",
        course: config?.title || "",
        title: config?.title || "Chapters",
        shortTitle: "",
        icon: config?.icon || "",
        isExtra: false,
        script: "",
        loaded: true,
        chapters: unitChapters,
      };
      units.push(unit);
      unit.chapters.forEach((ch, localIndex) => {
        flatChapters.push({
          chapter: ch,
          unit,
          unitIndex: 0,
          localIndex,
          globalIndex: flatChapters.length,
        });
      });
    }

    if (!flatChapters.length) throw new Error("StemStudio requires at least one chapter.");

    let unmounted = false;
    let activeIndex = 0;
    let lastLoadedIndex = null;
    let renderedUnitIndex = -1;
    let openRequestSeq = 0;
    let chapterCleanups = [];
    let globalCleanups = [];
    let exerciseIndex = 0;
    let exerciseTotal = 0;
    let exerciseOnChange = null;
    let exerciseStepper = null;
    let exerciseStorageKey = "";
    let exerciseBank = null;

    const params = new URLSearchParams(location.search);
    const requestedChapter = params.get("chapter");
    if (requestedChapter) {
      const idx = flatChapters.findIndex(
        (entry, i) => entry.chapter.id === requestedChapter || String(i) === requestedChapter,
      );
      if (idx >= 0) activeIndex = idx;
    }

    container.classList.add("has-stem-studio");

    const root = E("div", {
      class: "stem-app" + (isUnitMode ? " is-unit-mode" : ""),
      "data-stem-id": appId,
    });

    // Top chapter navigation bar
    const prevBtn = E("button", {
      type: "button",
      class: "stem-nav-btn",
      "aria-label": "Previous chapter",
      text: "◀ Prev",
    });
    const nextBtn = E("button", {
      type: "button",
      class: "stem-nav-btn",
      "aria-label": "Next chapter",
      text: "Next ▶",
    });
    const unitBtnLabel = isUnitMode ? E("span", { class: "stem-unit-label" }) : null;
    const unitBtnCaret = isUnitMode
      ? E("span", { class: "stem-unit-caret", "aria-hidden": "true", text: "▾" })
      : null;
    const unitBtn = isUnitMode
      ? E(
          "button",
          {
            type: "button",
            class: "stem-unit-btn",
            "aria-haspopup": "dialog",
          },
          [unitBtnLabel, unitBtnCaret],
        )
      : null;
    const pillsTrack = E("div", {
      class: "stem-chapter-pills",
      role: "tablist",
      "aria-label": "Chapters",
    });
    const allChaptersBtn = E("button", {
      type: "button",
      class: "stem-all-btn",
      text: isUnitMode
        ? `▦ All (${flatChapters.length})`
        : `▦ All Chapters (${flatChapters.length})`,
    });

    const chapterBar = E("nav", { class: "stem-chapter-bar", "aria-label": "Chapter navigation" }, [
      prevBtn,
      ...(unitBtn ? [unitBtn] : []),
      pillsTrack,
      allChaptersBtn,
      nextBtn,
    ]);

    // Stage card (left/top)
    const promptIcon = E("span", { class: "stem-prompt-icon", "aria-hidden": "true" });
    const promptText = E("span", { class: "stem-prompt-text" });
    const speakAllBtn = E("button", {
      type: "button",
      class: "stem-speak-btn",
      "aria-label": "Speak prompt in 4 languages",
      text: "🔊",
    });
    const langPillsWrap = E("div", { class: "stem-lang-pills", "aria-label": "Language voices" });
    const langButtons = {};
    for (const item of LANG_META) {
      const attrs = {
        type: "button",
        class: "stem-lang-pill",
        "data-lang": item.lang,
        text: item.label,
      };
      if (item.ownReading) attrs["data-own-reading"] = "";
      const btn = E("button", attrs);
      langButtons[item.code] = btn;
      langPillsWrap.append(btn);
    }

    const promptRow = E("div", { class: "stem-prompt-row" }, [
      E("div", { class: "stem-prompt-main" }, [promptIcon, promptText]),
      E("div", { class: "stem-speech-bar" }, [speakAllBtn, langPillsWrap]),
    ]);

    const stage = E("div", {
      class: "stem-stage",
      "aria-label": (config.title || "Interactive") + " stage",
    });
    const statusPill = E("div", {
      class: "stem-status-pill",
      role: "status",
      "aria-live": "polite",
    });

    const stageCard = E("section", { class: "stem-stage-card" }, [
      promptRow,
      stage,
      statusPill,
    ]);

    // Side panel (right/bottom)
    const exSlot = E("div", { class: "stem-ex-slot", hidden: true });
    const controls = E("div", { class: "stem-controls" });
    const readout = E("div", { class: "stem-readout" });

    const ideaSummary = E("p", { class: "stem-idea-summary" });
    const ideaFormula = E("div", { class: "stem-idea-formula" });
    const ideaNote = E("p", { class: "stem-idea-note" });
    const ideaBody = E("div", { class: "stem-bigger-idea-body" }, [
      ideaSummary,
      ideaFormula,
      ideaNote,
    ]);
    const biggerIdea = E("details", { class: "stem-bigger-idea" }, [
      E("summary", { text: "💡 Open the bigger idea" }),
      ideaBody,
    ]);
    biggerIdea.addEventListener("toggle", () => {
      if (biggerIdea.open) {
        const sa = biggerIdea.querySelector(".exp-scroll-area") || biggerIdea;
        sa.scrollIntoView?.({ block: "nearest", inline: "nearest" });
        requestAnimationFrame(() => {
          sa.scrollIntoView?.({ block: "nearest", inline: "nearest" });
        });
      }
    });

    const companion = B.companionCourse?.(config.id);
    const companionChip = companion
      ? E("a", {
          class: "stem-companion-chip",
          href: "../play/index.html?app=" + companion.app,
          text: "More in " + companion.label + " ↗",
        })
      : null;

    const tierFooter = E("p", { class: "stem-tier-footer" });

    const sidePanel = E("aside", { class: "stem-side-panel", "aria-label": "Controls and telemetry" }, [
      exSlot,
      controls,
      readout,
      biggerIdea,
      ...(companionChip ? [companionChip] : []),
      tierFooter,
    ]);

    const workspace = E("div", { class: "stem-workspace" }, [stageCard, sidePanel]);

    // All-Chapters Modal Dialog
    const dialogSearch = E("input", {
      type: "search",
      class: "stem-dialog-search",
      placeholder: "Search chapters, concepts, or formulas…",
      "aria-label": "Search chapters",
    });
    const dialogTierRow = E("div", { class: "stem-dialog-tiers", role: "group", "aria-label": "Filter by tier" });
    const dialogGrid = E("div", { class: "stem-dialog-grid" });
    const dialogCloseBtn = E("button", {
      type: "button",
      class: "stem-dialog-close",
      "aria-label": "Close chapter directory",
      text: "✕",
    });

    const chapterDialog = E("dialog", { class: "stem-chapter-dialog" }, [
      E("div", { class: "stem-dialog-head" }, [
        E("h2", { text: (config.icon ? config.icon + " " : "") + (config.title || "Chapters") }),
        dialogCloseBtn,
      ]),
      dialogSearch,
      dialogTierRow,
      dialogGrid,
    ]);

    let dialogTierFilter = "all";
    const tierFilterBtns = [];
    const hasExtraChapters = units.some(
      (u) => u.isExtra || u.chapters.some((c) => c.isExtra),
    );
    const filterSpecs = [
      { id: "all", label: "All (" + flatChapters.length + ")" },
      ...TIER_ORDER.map((id) => ({ id, label: TIERS[id].label })),
      ...(hasExtraChapters ? [{ id: "extra", label: "🌟 Extra" }] : []),
    ];
    for (const spec of filterSpecs) {
      const btn = E("button", {
        type: "button",
        class: "stem-tier-filter",
        "aria-pressed": spec.id === "all" ? "true" : "false",
        text: spec.label,
        onclick: () => {
          dialogTierFilter = spec.id;
          tierFilterBtns.forEach((b) =>
            b.setAttribute("aria-pressed", String(b.dataset.tier === dialogTierFilter)),
          );
          renderDialogCards();
        },
      });
      btn.dataset.tier = spec.id;
      tierFilterBtns.push(btn);
      dialogTierRow.append(btn);
    }

    function buildDialogCard(entry) {
      const ch = entry.chapter;
      const idx = entry.globalIndex;
      const info = tierInfo(ch.tier);
      const badgeList = [];
      if (ch.isExtra && !entry.unit.isExtra) {
        badgeList.push(E("span", { class: "stem-tier-badge", "data-tier": "extra", text: "🌟 Extra" }));
      }
      badgeList.push(E("span", { class: "stem-tier-badge", "data-tier": ch.tier, text: info.label }));
      return E(
        "button",
        {
          type: "button",
          class: "stem-dialog-card" + (idx === activeIndex ? " is-active" : ""),
          "data-chapter-id": ch.id,
          "data-tier": ch.tier,
          onclick: () => {
            chapterDialog.close();
            openChapter(idx);
          },
        },
        [
          E("div", { class: "stem-dialog-card-top" }, [
            E("span", { class: "stem-dialog-card-num", text: String(idx + 1).padStart(2, "0") }),
            E("span", { class: "stem-dialog-card-badges" }, badgeList),
          ]),
          E("div", { class: "stem-dialog-card-title" }, [
            E("span", { class: "stem-dialog-card-icon", "aria-hidden": "true", text: ch.icon || "✨" }),
            E("span", { text: ch.title }),
          ]),
          E("p", { class: "stem-dialog-card-prompt", text: ch.prompt || "" }),
        ],
      );
    }

    function renderDialogCards() {
      const query = dialogSearch.value.trim().toLowerCase();
      dialogGrid.replaceChildren();
      dialogGrid.classList.toggle("is-unit-grouped", isUnitMode);

      if (isUnitMode) {
        for (let uIdx = 0; uIdx < units.length; uIdx++) {
          const unit = units[uIdx];
          const unitInfo = tierInfo(unit.level);
          const matchingEntries = [];
          for (let lIdx = 0; lIdx < unit.chapters.length; lIdx++) {
            const ch = unit.chapters[lIdx];
            const isExtra = Boolean(ch.isExtra || unit.isExtra);
            if (dialogTierFilter === "extra") {
              if (!isExtra) continue;
            } else if (dialogTierFilter !== "all" && ch.tier !== dialogTierFilter) {
              continue;
            }
            const info = tierInfo(ch.tier);
            const haystack = [
              ch.title,
              ch.prompt,
              ch.id,
              info.name,
              info.short,
              unit.course,
              unit.title,
              unitInfo.name,
              ch.formula,
              ch.keywords,
              ch.biggerIdea?.summary,
              ch.biggerIdea?.formula,
              ch.biggerIdea?.note,
            ]
              .filter(Boolean)
              .join(" ")
              .toLowerCase();
            if (query && !haystack.includes(query)) continue;
            const globalEntry = flatChapters.find(
              (e) => e.unitIndex === uIdx && e.localIndex === lIdx,
            );
            if (globalEntry) matchingEntries.push(globalEntry);
          }
          if (!matchingEntries.length) continue;

          const headChildren = [
            E("span", { class: "stem-tier-badge", "data-tier": unit.level, text: unitInfo.label }),
            ...(unit.course
              ? [E("span", { class: "stem-dialog-unit-course", text: unit.course })]
              : []),
            E("strong", {
              class: "stem-dialog-unit-title",
              text: (unit.icon ? unit.icon + " " : "") + unit.title,
            }),
            ...(unit.isExtra
              ? [E("span", { class: "stem-tier-badge", "data-tier": "extra", text: "🌟 Extra" })]
              : []),
            E("span", {
              class: "stem-dialog-unit-count",
              text: `${matchingEntries.length} ch`,
            }),
          ];

          const groupEl = E(
            "section",
            {
              class: "stem-dialog-unit-group",
              "data-unit-id": unit.id,
              "data-level": unit.level,
            },
            [
              E("div", { class: "stem-dialog-unit-head" }, headChildren),
              E(
                "div",
                { class: "stem-dialog-unit-cards" },
                matchingEntries.map((entry) => buildDialogCard(entry)),
              ),
            ],
          );
          dialogGrid.append(groupEl);
        }
      } else {
        for (const entry of flatChapters) {
          const ch = entry.chapter;
          if (dialogTierFilter === "extra") {
            if (!ch.isExtra) continue;
          } else if (dialogTierFilter !== "all" && ch.tier !== dialogTierFilter) {
            continue;
          }
          const info = tierInfo(ch.tier);
          const haystack = [
            ch.title,
            ch.prompt,
            ch.id,
            info.name,
            info.short,
            ch.formula,
            ch.keywords,
            ch.biggerIdea?.summary,
            ch.biggerIdea?.formula,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (query && !haystack.includes(query)) continue;
          dialogGrid.append(buildDialogCard(entry));
        }
      }

      if (!dialogGrid.children.length) {
        dialogGrid.append(E("p", { class: "stem-dialog-empty", text: "No matching chapters." }));
      }
    }

    dialogSearch.addEventListener("input", renderDialogCards);
    dialogCloseBtn.addEventListener("click", () => chapterDialog.close());
    chapterDialog.addEventListener("click", (event) => {
      if (event.target === chapterDialog) chapterDialog.close();
    });

    function openDirectory({ scrollToActiveUnit = false } = {}) {
      if (scrollToActiveUnit && dialogTierFilter !== "all") {
        dialogTierFilter = "all";
        tierFilterBtns.forEach((b) =>
          b.setAttribute("aria-pressed", String(b.dataset.tier === "all")),
        );
      }
      renderDialogCards();
      chapterDialog.showModal();
      if (scrollToActiveUnit && isUnitMode) {
        const activeEntry = flatChapters[activeIndex];
        if (activeEntry) {
          requestAnimationFrame(() => {
            const targetGroup = [...dialogGrid.querySelectorAll(".stem-dialog-unit-group")].find(
              (el) => el.dataset.unitId === activeEntry.unit.id,
            );
            targetGroup?.scrollIntoView?.({ block: "start" });
          });
        }
      }
    }

    allChaptersBtn.addEventListener("click", () => openDirectory({ scrollToActiveUnit: false }));
    if (unitBtn) {
      unitBtn.addEventListener("click", () => openDirectory({ scrollToActiveUnit: true }));
    }

    // Build quick-jump chapter pills (either all flat chapters or active unit's chapters)
    let pillButtons = [];
    function renderChapterPills(unitIndex) {
      const unit = units[unitIndex] || units[0];
      const baseGlobalIdx = flatChapters.findIndex((e) => e.unitIndex === unitIndex);
      pillsTrack.replaceChildren();
      pillButtons = unit.chapters.map((ch, localIdx) => {
        const globalIdx = baseGlobalIdx + localIdx;
        const btn = E("button", {
          type: "button",
          class: "stem-chapter-pill",
          role: "tab",
          "aria-label": ch.title,
          "aria-selected": "false",
          "aria-current": "false",
          "data-chapter-id": ch.id,
          "data-tier": ch.tier,
          onclick: () => openChapter(globalIdx),
        }, [
          E("span", { class: "stem-pill-num", "aria-hidden": "true", text: String(localIdx + 1) }),
          E("span", { class: "stem-pill-icon", "aria-hidden": "true", text: ch.icon || "✨" }),
          E("span", { class: "stem-pill-title", text: ch.title }),
        ]);
        pillsTrack.append(btn);
        return btn;
      });
      renderedUnitIndex = unitIndex;
    }

    renderChapterPills(0);

    prevBtn.addEventListener("click", () => {
      openChapter((activeIndex - 1 + flatChapters.length) % flatChapters.length);
    });
    nextBtn.addEventListener("click", () => {
      openChapter((activeIndex + 1) % flatChapters.length);
    });

    function runChapterCleanups() {
      const list = chapterCleanups.splice(0);
      for (let i = list.length - 1; i >= 0; i--) {
        try {
          list[i]();
        } catch {}
      }
    }

    function normalizeChineseTechSpeech(text, isYue = false) {
      return B.cleanSpeechText(
        String(text || "")
          .replace(/\bA\*/g, "A星")
          .replace(/([A-Za-z][A-Za-z0-9]*)·([A-Za-z][A-Za-z0-9]*)/g, "$1乘$2")
          .replace(/\bOBD-II\b/gi, "OBD二")
          .replace(/([\p{Script=Han}])-([\p{Script=Han}])/gu, "$1$2")
          .replace(/π/g, "派")
          .replace(/θ/g, "西塔")
          .replace(/\bln\s*\(/gi, isYue ? "自然對數(" : "自然对数(")
          .replace(/∧/g, "楔")
          .replace(/ᵀ/g, isYue ? "轉置" : "转置")
          .replace(/≠/g, isYue ? "不等於" : "不等于")
          .replace(/≤/g, isYue ? "小於等於" : "小于等于")
          .replace(/≥/g, isYue ? "大於等於" : "大于等于")
          .replace(/×/g, "乘")
          .replace(/÷/g, "除以"),
      );
    }

    function speakCue(overrideSpeech = null, preferredLang = "en") {
      const ch = flatChapters[activeIndex]?.chapter;
      const payload = overrideSpeech ?? ch?.speech ?? ch?.prompt ?? ch?.title;
      B.stop();
      if (!payload) return Promise.resolve(false);
      if (typeof payload === "string") {
        const cleaned = B.cleanSpeechText(payload);
        return cleaned ? B.speak(cleaned, "en-CA") : Promise.resolve(false);
      }
      const normalized = { ...payload };
      if (normalized.zh)
        normalized.zh = normalizeChineseTechSpeech(normalized.zh, false);
      if (normalized.yue)
        normalized.yue = normalizeChineseTechSpeech(normalized.yue, true);
      return B.speakMultilingual(normalized, preferredLang);
    }

    speakAllBtn.addEventListener("click", () => {
      B.sfx.pop();
      speakCue();
    });

    for (const item of LANG_META) {
      langButtons[item.code].addEventListener("click", () => {
        const ch = flatChapters[activeIndex]?.chapter;
        const speech = ch?.speech || {};
        let raw;
        if (item.code === "zh") raw = speech.zh || "";
        else if (item.code === "yue") raw = speech.yue || speech.zh || "";
        else raw = speech[item.code] || speech.en || ch?.title;
        const text =
          item.code === "zh" || item.code === "yue"
            ? normalizeChineseTechSpeech(raw, item.code === "yue")
            : B.cleanSpeechText(raw);
        B.stop();
        if (!text) return;
        B.speak(text, item.lang);
      });
    }

    const onSpeechActive = (event) => {
      const lang = event.detail?.lang || "";
      for (const item of LANG_META) {
        langButtons[item.code].classList.toggle("speaking", langCodeMatches(lang, item.lang));
      }
    };
    document.addEventListener("babyspeechactive", onSpeechActive);
    globalCleanups.push(() => document.removeEventListener("babyspeechactive", onSpeechActive));

    const onPageHide = () => {
      runChapterCleanups();
      B.stop();
    };
    window.addEventListener("pagehide", onPageHide);
    globalCleanups.push(() => window.removeEventListener("pagehide", onPageHide));

    function setStatus(text, tone = "") {
      statusPill.textContent = text == null ? "" : String(text);
      if (tone) statusPill.dataset.tone = tone;
      else delete statusPill.dataset.tone;
    }

    function createChapterContext() {
      const onCleanup = (fn) => {
        if (typeof fn === "function") chapterCleanups.push(fn);
      };

      function svg(ariaLabel, viewBox = "0 0 640 400") {
        const node = svgEl("svg", {
          viewBox,
          role: "img",
          "aria-label": ariaLabel || "Interactive stage",
          class: "stem-svg",
          preserveAspectRatio: "xMidYMid meet",
        });
        node.style.touchAction = "none";
        return node;
      }

      function drag(target, handlersOrFn) {
        if (!target) return () => {};
        const handlers =
          typeof handlersOrFn === "function"
            ? { onMove: handlersOrFn }
            : handlersOrFn || {};
        target.style.touchAction = "none";
        target.classList.add("stem-draggable");

        let activePointerId = null;

        function toSvgPoint(event) {
          const svgRoot = target.ownerSVGElement || (target.tagName === "svg" ? target : null);
          if (svgRoot && typeof svgRoot.getScreenCTM === "function") {
            const ctm = svgRoot.getScreenCTM();
            if (ctm) {
              const pt = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse());
              return { x: pt.x, y: pt.y };
            }
          }
          const rect = target.getBoundingClientRect();
          return { x: event.clientX - rect.left, y: event.clientY - rect.top };
        }

        const onPointerDown = (event) => {
          if (event.button != null && event.button !== 0 && event.pointerType === "mouse") return;
          activePointerId = event.pointerId;
          target.classList.add("is-dragging");
          target.ownerSVGElement?.classList.add("is-dragging");
          try {
            target.setPointerCapture?.(event.pointerId);
          } catch {}
          const pt = toSvgPoint(event);
          handlers.onStart?.(pt.x, pt.y, event);
          if (!handlers.onStart && handlers.onMove) handlers.onMove(pt.x, pt.y, event);
        };

        const onPointerMove = (event) => {
          if (activePointerId !== event.pointerId) return;
          const pt = toSvgPoint(event);
          handlers.onMove?.(pt.x, pt.y, event);
        };

        const finishDrag = (event) => {
          if (activePointerId !== event.pointerId) return;
          activePointerId = null;
          target.classList.remove("is-dragging");
          target.ownerSVGElement?.classList.remove("is-dragging");
          try {
            if (target.hasPointerCapture?.(event.pointerId)) {
              target.releasePointerCapture(event.pointerId);
            }
          } catch {}
          const pt = toSvgPoint(event);
          handlers.onEnd?.(pt.x, pt.y, event);
        };

        target.addEventListener("pointerdown", onPointerDown);
        target.addEventListener("pointermove", onPointerMove);
        target.addEventListener("pointerup", finishDrag);
        target.addEventListener("pointercancel", finishDrag);

        const cleanup = () => {
          target.removeEventListener("pointerdown", onPointerDown);
          target.removeEventListener("pointermove", onPointerMove);
          target.removeEventListener("pointerup", finishDrag);
          target.removeEventListener("pointercancel", finishDrag);
        };
        onCleanup(cleanup);
        return cleanup;
      }

      function handle(svgParent, x, y, opts = {}) {
        const {
          color = "var(--accent)",
          r = 12,
          hitR = 24,
          label = "",
          pulse = false,
          className = "",
          attrs = {},
          onDrag = null,
        } = opts;
        const hitRadius = Math.max(24, Number(hitR) || 24);
        const g = svgEl(
          "g",
          {
            class: ("stem-handle " + className).trim(),
            tabindex: "0",
            role: "slider",
            ...attrs,
          },
          svgParent,
        );
        g.style.touchAction = "none";
        svgEl("circle", { class: "stem-handle-hit", cx: x, cy: y, r: hitRadius, fill: "transparent" }, g);
        svgEl(
          "circle",
          {
            class: "stem-handle-halo" + (pulse ? " is-pulsing" : ""),
            cx: x,
            cy: y,
            r: r + 6,
            fill: color,
          },
          g,
        );
        svgEl(
          "circle",
          {
            class: "stem-handle-core",
            cx: x,
            cy: y,
            r,
            fill: "var(--surface)",
            stroke: color,
            "stroke-width": 3.5,
          },
          g,
        );
        if (label) {
          svgEl(
            "text",
            {
              class: "stem-handle-label",
              x,
              y: y + 5,
              "text-anchor": "middle",
              "font-size": r >= 16 ? 16 : 12,
              "font-weight": 800,
              fill: "var(--ink)",
              "pointer-events": "none",
              text: label,
            },
            g,
          );
        }
        if (onDrag) drag(g, onDrag);
        return g;
      }

      function btn(label, onClick, opts = {}) {
        const {
          primary = false,
          pressed = null,
          active = false,
          variant = "",
          className = "",
          disabled = false,
          ariaLabel = null,
        } = opts;
        const classes = ["stem-btn"];
        if (primary || variant === "primary") classes.push("primary");
        if (variant) classes.push("stem-btn-" + variant);
        if (active) classes.push("is-active");
        if (className) classes.push(className);
        const attrs = {
          type: "button",
          class: classes.join(" "),
          text: label,
          disabled,
          onclick: (event) => {
            if (typeof onClick === "function") onClick(event);
          },
        };
        if (pressed !== null) attrs["aria-pressed"] = String(Boolean(pressed));
        else if (active) attrs["aria-pressed"] = "true";
        if (ariaLabel) attrs["aria-label"] = ariaLabel;
        return E("button", attrs);
      }

      function chipGroup(options, activeValue, onChange) {
        const group = E("div", { class: "stem-chip-group", role: "group" });
        const buttons = [];
        const normalized = (options || []).map((opt) => {
          if (typeof opt === "string") return { value: opt, label: opt };
          if (Array.isArray(opt)) return { value: opt[0], label: opt[1] };
          return opt;
        });

        function setValue(nextVal) {
          buttons.forEach((b) => {
            const isMatch = String(b.dataset.value) === String(nextVal);
            b.setAttribute("aria-pressed", String(isMatch));
            b.classList.toggle("active", isMatch);
          });
        }

        for (const opt of normalized) {
          const isPressed = String(opt.value) === String(activeValue);
          const chip = E("button", {
            type: "button",
            class: "stem-chip" + (isPressed ? " active" : ""),
            "aria-pressed": String(isPressed),
            text: (opt.icon ? opt.icon + " " : "") + opt.label,
            onclick: () => {
              setValue(opt.value);
              B.sfx.pop();
              if (typeof onChange === "function") onChange(opt.value, opt);
            },
          });
          chip.dataset.value = String(opt.value);
          buttons.push(chip);
          group.append(chip);
        }
        group.setValue = setValue;
        return group;
      }

      function registerExercises(specsOrGenerator, opts = {}) {
        const entry = flatChapters[activeIndex];
        const ch = entry?.chapter;
        const seed = opts.seed || (appId ? `${appId}:${ch?.id || activeIndex}` : ch?.id || "stem");

        let bank = null;
        let total = 0;
        let onSelectCb = typeof opts.onSelect === "function" ? opts.onSelect : null;

        const getOrCreateBank = (bankSeed, bankCount, fn) => {
          if (!window.ExerciseKit) return [];
          const cacheKey = `${bankSeed}::${bankCount}`;
          if (ch) {
            if (!ch._exBankCache) ch._exBankCache = new Map();
            if (ch._exBankCache.has(cacheKey)) return ch._exBankCache.get(cacheKey);
          }
          const created = window.ExerciseKit.createBank({ seed: bankSeed, count: bankCount, makeExercise: fn });
          if (ch?._exBankCache) ch._exBankCache.set(cacheKey, created);
          return created;
        };

        if (typeof specsOrGenerator === "function") {
          bank = getOrCreateBank(seed, opts.count || 50, specsOrGenerator);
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
            bank = getOrCreateBank(
              specsOrGenerator.seed || seed,
              specsOrGenerator.count || 50,
              specsOrGenerator.makeExercise,
            );
            total = bank.length;
          } else {
            total = Math.max(1, Math.trunc(Number(specsOrGenerator.total ?? specsOrGenerator.count) || 50));
          }
        }

        if (!onSelectCb && typeof ch?.onExercise === "function") {
          onSelectCb = ch.onExercise;
        }

        exerciseBank = bank;
        exerciseTotal = total;
        exerciseOnChange = onSelectCb;
        if (total > 0) {
          exerciseIndex = ((Math.trunc(exerciseIndex) % total) + total) % total;
        } else {
          exerciseIndex = 0;
        }

        if (window.ExerciseKit && total > 1) {
          exSlot.hidden = false;
          if (exerciseStepper) {
            exerciseStepper.setCurrent(exerciseIndex);
          } else {
            exerciseStepper = window.ExerciseKit.mountStepper(exSlot, {
              total,
              current: exerciseIndex,
              labelPrefix: opts.labelPrefix || specsOrGenerator?.labelPrefix || "Ex",
              storageKey: exerciseStorageKey,
              onSelect: (idx) => setExercise(idx),
            });
          }
        }

        return bank && bank.length ? bank[exerciseIndex] : exerciseIndex;
      }

      return {
        E,
        B,
        stage,
        controls,
        readout,
        status: setStatus,
        speakCue,
        svg,
        el: svgEl,
        shape: (parent, tag, attrs, text) =>
          svgEl(tag, text !== undefined ? { ...(attrs || {}), text } : attrs, parent),
        handle,
        drag,
        btn,
        chipGroup,
        sfx: B.sfx,
        onCleanup,
        get exerciseIndex() {
          return exerciseIndex;
        },
        setExercise,
        exercises: registerExercises,
        markSolved,
      };
    }

    function resetExerciseState(storageKey = "") {
      exerciseIndex = 0;
      exerciseTotal = 0;
      exerciseOnChange = null;
      exerciseBank = null;
      exerciseStorageKey = storageKey;
      if (exerciseStepper) {
        exerciseStepper.destroy();
        exerciseStepper = null;
      }
      exSlot.replaceChildren();
      exSlot.hidden = true;
    }

    function markSolved(idx = exerciseIndex) {
      if (!window.ExerciseKit || !exerciseStorageKey) return;
      window.ExerciseKit.markSolved(exerciseStorageKey, idx);
      exerciseStepper?.refresh();
    }

    function setExercise(idx) {
      const total = exerciseTotal > 0 ? exerciseTotal : 50;
      const nextIdx = ((Math.trunc(Number(idx) || 0) % total) + total) % total;
      exerciseIndex = nextIdx;
      exerciseStepper?.setCurrent(nextIdx);
      if (typeof exerciseOnChange === "function") {
        exerciseOnChange(nextIdx, exerciseBank ? exerciseBank[nextIdx] : undefined);
        return;
      }
      const entry = flatChapters[activeIndex];
      if (!entry) return;
      runChapterCleanups();
      B.stop();
      stage.replaceChildren();
      controls.replaceChildren();
      readout.replaceChildren();
      setStatus(entry.chapter.title + " · " + tierInfo(entry.chapter.tier).name);
      const ctx = createChapterContext();
      if (typeof entry.chapter.mount === "function") {
        const maybeCleanup = entry.chapter.mount(ctx);
        if (typeof maybeCleanup === "function") ctx.onCleanup(maybeCleanup);
      }
    }

    function mergeRegisteredUnit(unit, registeredChapters) {
      const regMap = new Map((registeredChapters || []).map((c) => [c.id, c]));
      for (const ch of unit.chapters) {
        const full = regMap.get(ch.id);
        if (full) {
          Object.assign(ch, full, {
            id: ch.id,
            tier: full.tier || ch.tier || unit.level || "3-6",
            isExtra: Boolean(full.isExtra ?? ch.isExtra ?? unit.isExtra),
            formula: full.biggerIdea?.formula || ch.formula || "",
            keywords: full.keywords || ch.keywords || "",
            _loaded: true,
          });
        }
      }
      unit.loaded = true;
    }

    function ensureUnitLoaded(unit) {
      if (!unit || unit.loaded || !unit.script) return Promise.resolve(unit);
      const key = makeUnitKey(appId, unit.id);
      if (unitRegistry.has(key)) {
        mergeRegisteredUnit(unit, unitRegistry.get(key));
        return Promise.resolve(unit);
      }
      if (inFlightUnitLoads.has(key)) {
        return inFlightUnitLoads.get(key).then((regs) => {
          mergeRegisteredUnit(unit, regs);
          return unit;
        });
      }
      const src = resolveUnitSrc(unit.script);
      const p = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.async = true;
        script.src = src;
        script.dataset.stemApp = appId;
        script.dataset.stemUnit = unit.id;

        const cleanup = () => {
          script.onload = null;
          script.onerror = null;
          inFlightUnitLoads.delete(key);
        };

        script.onload = () => {
          cleanup();
          const regs = unitRegistry.get(key);
          if (Array.isArray(regs)) {
            resolve(regs);
          } else {
            script.remove();
            reject(new Error(`Unit "${unit.id}" did not register chapters via StemStudio.registerUnit.`));
          }
        };

        script.onerror = () => {
          cleanup();
          script.remove();
          reject(new Error(`Failed to load unit script: ${src}`));
        };

        document.head.append(script);
      });
      inFlightUnitLoads.set(key, p);
      return p.then((regs) => {
        mergeRegisteredUnit(unit, regs);
        return unit;
      });
    }

    const compactMedia =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(max-width: 420px)")
        : null;
    const ultraCompactMedia =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(max-width: 360px)")
        : null;

    function formatUnitButtonText(entry) {
      const u = entry.unit;
      const tInfo = tierInfo(u.level);
      const rawShort =
        u.shortTitle ||
        (u.title ? u.title.split("·")[0].trim() : `Unit ${entry.unitIndex + 1}`);
      if (ultraCompactMedia?.matches) {
        const compactUnit = rawShort.replace(/^Unit\s+(\d+)\b/i, "U$1");
        return `${tInfo.icon} ${compactUnit} (${entry.localIndex + 1}/${u.chapters.length})`;
      }
      if (compactMedia?.matches) {
        const compactUnit = rawShort.replace(/^Unit\s+(\d+)\b/i, "U$1");
        return `${tInfo.label} · ${compactUnit} (${entry.localIndex + 1}/${u.chapters.length})`;
      }
      return `${tInfo.label} · ${rawShort} (${entry.localIndex + 1}/${u.chapters.length})`;
    }

    function updateUnitButton(entry) {
      if (!unitBtn || !unitBtnLabel || !entry) return;
      const u = entry.unit;
      const tInfo = tierInfo(u.level);
      unitBtnLabel.textContent = formatUnitButtonText(entry);
      unitBtn.setAttribute(
        "aria-label",
        `${tInfo.name}, ${u.title}, chapter ${entry.localIndex + 1} of ${u.chapters.length}. Switch unit or chapter`,
      );
      unitBtn.title = `${tInfo.name}${u.course ? " · " + u.course : ""} · ${u.title}`;
    }

    for (const mql of [compactMedia, ultraCompactMedia]) {
      if (!mql || !unitBtn) continue;
      const onCompactChange = () => {
        const currentEntry = flatChapters[activeIndex];
        if (currentEntry) updateUnitButton(currentEntry);
      };
      if (typeof mql.addEventListener === "function") {
        mql.addEventListener("change", onCompactChange);
        globalCleanups.push(() => mql.removeEventListener("change", onCompactChange));
      } else if (typeof mql.addListener === "function") {
        mql.addListener(onCompactChange);
        globalCleanups.push(() => mql.removeListener(onCompactChange));
      }
    }

    function updateBarSelection(entry) {
      if (isUnitMode && renderedUnitIndex !== entry.unitIndex) {
        renderChapterPills(entry.unitIndex);
      }
      if (unitBtn) {
        updateUnitButton(entry);
      }
      pillButtons.forEach((btn, idx) => {
        const isCurrent = idx === entry.localIndex;
        btn.classList.toggle("is-active", isCurrent);
        btn.setAttribute("aria-selected", String(isCurrent));
        btn.setAttribute("aria-current", isCurrent ? "true" : "false");
        if (isCurrent) {
          btn.scrollIntoView?.({ block: "nearest", inline: "center" });
        }
      });
    }

    function buildFooterText(entry) {
      const info = tierInfo(entry.chapter.tier);
      if (!isUnitMode) return info.name;
      return entry.chapter.isExtra ? `${info.name} · Extra Material` : info.name;
    }

    function renderLoadingPlaceholder(entry) {
      runChapterCleanups();
      resetExerciseState("");
      B.stop();
      const ch = entry.chapter;
      const unit = entry.unit;
      updateBarSelection(entry);
      promptIcon.textContent = ch.icon || unit.icon || "⏳";
      promptText.textContent = ch.prompt || ch.title || unit.title;
      tierFooter.textContent = buildFooterText(entry);
      biggerIdea.open = false;
      window.ExplanationKit?.unmount(biggerIdea);
      ideaBody.replaceChildren(ideaSummary, ideaFormula, ideaNote);
      ideaSummary.textContent = "";
      ideaFormula.textContent = "";
      ideaFormula.hidden = true;
      ideaNote.textContent = "";
      ideaNote.hidden = true;
      controls.replaceChildren();
      readout.replaceChildren();
      setStatus("Loading unit…");
      stage.replaceChildren(
        E("div", { class: "stem-stage-loading", role: "status", "aria-live": "polite" }, [
          E("span", {
            class: "stem-stage-loading-icon",
            "aria-hidden": "true",
            text: unit.icon || ch.icon || "📚",
          }),
          E("strong", { text: `Loading ${unit.title || ch.title}…` }),
          E("span", { class: "stem-stage-loading-sub", text: ch.title || "" }),
        ]),
      );
    }

    function renderLoadError(entry, targetIdx) {
      runChapterCleanups();
      resetExerciseState("");
      B.stop();
      const ch = entry.chapter;
      const unit = entry.unit;
      updateBarSelection(entry);
      promptIcon.textContent = ch.icon || unit.icon || "⚠️";
      promptText.textContent = ch.title || unit.title || "Chapter unavailable";
      tierFooter.textContent = buildFooterText(entry);
      biggerIdea.open = false;
      window.ExplanationKit?.unmount(biggerIdea);
      ideaBody.replaceChildren(ideaSummary, ideaFormula, ideaNote);
      ideaSummary.textContent = "";
      ideaFormula.textContent = "";
      ideaFormula.hidden = true;
      ideaNote.textContent = "";
      ideaNote.hidden = true;
      controls.replaceChildren();
      readout.replaceChildren();
      setStatus("Couldn't load unit. Tap Retry.", "warn");
      const retryBtn = E("button", {
        type: "button",
        class: "stem-btn primary stem-retry-btn",
        text: "↻ Retry",
        onclick: () => openChapter(targetIdx),
      });
      const fallbackIdx =
        lastLoadedIndex != null && lastLoadedIndex !== targetIdx
          ? lastLoadedIndex
          : targetIdx !== 0
            ? 0
            : null;
      const actionButtons = [
        ...(fallbackIdx != null
          ? [
              E("button", {
                type: "button",
                class: "stem-btn stem-back-btn",
                text: "◀ Back",
                onclick: () => openChapter(fallbackIdx),
              }),
            ]
          : []),
        retryBtn,
      ];
      stage.replaceChildren(
        E("div", { class: "stem-stage-error", role: "alert" }, [
          E("strong", { text: `Couldn't load ${unit.title || "this unit"}` }),
          E("p", { text: "Check your connection and try loading this unit again." }),
          E("div", { class: "stem-error-actions" }, actionButtons),
        ]),
      );
    }

    function mountResolvedChapter(targetIdx) {
      runChapterCleanups();
      B.stop();
      activeIndex = targetIdx;
      lastLoadedIndex = targetIdx;
      const entry = flatChapters[activeIndex];
      const ch = entry.chapter;
      const info = tierInfo(ch.tier);
      resetExerciseState(`stem_${appId}_${ch.id}`);

      // Sync ?chapter=<id> via history.replaceState
      try {
        const url = new URL(location.href);
        url.searchParams.set("chapter", ch.id);
        history.replaceState(history.state, "", url.pathname + url.search + url.hash);
      } catch {}

      updateBarSelection(entry);

      // Update prompt, footer, & bigger idea
      promptIcon.textContent = ch.icon || "✨";
      promptText.textContent = ch.prompt || ch.title;
      tierFooter.textContent = buildFooterText(entry);

      biggerIdea.open = false;
      if (ch.tier !== "3-6" && window.ExplanationKit) {
        const spec = window.ExplanationKit.resolve(ch, {
          appId,
          unit: entry.unit,
          title: ch.title,
        });
        window.ExplanationKit.mount(biggerIdea, spec, {
          bodyEl: ideaBody,
          summaryEl: ideaSummary,
          formulaEl: ideaFormula,
          noteEl: ideaNote,
          title: ch.title,
          tier: ch.tier,
        });
      } else {
        window.ExplanationKit?.unmount(biggerIdea);
        ideaBody.replaceChildren(ideaSummary, ideaFormula, ideaNote);
        ideaSummary.textContent = ch.biggerIdea?.summary || "";
        ideaFormula.textContent = ch.biggerIdea?.formula || "";
        ideaFormula.hidden = !ideaFormula.textContent;
        ideaNote.textContent = ch.biggerIdea?.note || "";
        ideaNote.hidden = !ideaNote.textContent;
      }

      // Clear stage, controls, readout, status
      stage.replaceChildren();
      controls.replaceChildren();
      readout.replaceChildren();
      setStatus(ch.title + " · " + info.name);

      const ctx = createChapterContext();
      if (ch.exercises && !exerciseStepper) {
        ctx.exercises(ch.exercises);
      }
      if (typeof ch.mount === "function") {
        const maybeCleanup = ch.mount(ctx);
        if (typeof maybeCleanup === "function") ctx.onCleanup(maybeCleanup);
      }
    }

    function openChapter(idOrIdx) {
      if (unmounted) return;
      let nextIdx = activeIndex;
      if (typeof idOrIdx === "number" && Number.isFinite(idOrIdx)) {
        nextIdx = ((Math.trunc(idOrIdx) % flatChapters.length) + flatChapters.length) % flatChapters.length;
      } else if (typeof idOrIdx === "string") {
        const found = flatChapters.findIndex((entry) => entry.chapter.id === idOrIdx);
        if (found >= 0) nextIdx = found;
        else if (/^\d+$/.test(idOrIdx)) {
          const parsed = Number(idOrIdx);
          if (parsed >= 0 && parsed < flatChapters.length) nextIdx = parsed;
        }
      }

      const token = ++openRequestSeq;
      activeIndex = nextIdx;
      const entry = flatChapters[nextIdx];
      if (entry.chapter._loaded || entry.unit.loaded) {
        mountResolvedChapter(nextIdx);
        return;
      }

      renderLoadingPlaceholder(entry);
      return ensureUnitLoaded(entry.unit).then(
        () => {
          if (unmounted || token !== openRequestSeq) return;
          mountResolvedChapter(nextIdx);
        },
        () => {
          if (unmounted || token !== openRequestSeq) return;
          renderLoadError(entry, nextIdx);
        },
      );
    }

    root.append(chapterBar, workspace, chapterDialog);
    container.append(root);
    openChapter(activeIndex);

    function getLoadedUnits() {
      return units.filter((u) => u.loaded).map((u) => u.id);
    }

    function unmount() {
      if (unmounted) return;
      unmounted = true;
      openRequestSeq++;
      runChapterCleanups();
      resetExerciseState("");
      window.ExplanationKit?.unmount(biggerIdea);
      const gList = globalCleanups.splice(0);
      for (let i = gList.length - 1; i >= 0; i--) {
        try {
          gList[i]();
        } catch {}
      }
      B.stop();
      if (chapterDialog.open) {
        try {
          chapterDialog.close();
        } catch {}
      }
      root.remove();
      container.classList.remove("has-stem-studio");
    }

    return { unmount, destroy: unmount, openChapter, getLoadedUnits };
  }

  function create(config) {
    const { main } = B.shell({
      id: config.id,
      title: config.title,
      icon: config.icon,
      subtitle: config.subtitle,
      help: config.help,
      settings: config.settings,
    });
    return mount(main, config);
  }

  return { TIERS, LEVELS, registerUnit, mount, create };
})();
