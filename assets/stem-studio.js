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

  function langCodeMatches(activeLang, pillLang) {
    const active = String(activeLang || "").replaceAll("_", "-").toLowerCase();
    const target = String(pillLang || "").toLowerCase();
    if (!active) return false;
    if (target === "zh-hk") return active === "zh-hk" || active.startsWith("yue");
    if (target === "zh-cn") return active.startsWith("zh") && active !== "zh-hk" && !active.startsWith("yue");
    return active.split("-")[0] === target.split("-")[0];
  }

  function mount(container, config) {
    if (!container) throw new Error("StemStudio.mount requires a container element.");
    const chapters = Array.isArray(config?.chapters) ? config.chapters : [];
    if (!chapters.length) throw new Error("StemStudio requires at least one chapter.");

    let unmounted = false;
    let activeIndex = 0;
    let chapterCleanups = [];
    let globalCleanups = [];

    const params = new URLSearchParams(location.search);
    const requestedChapter = params.get("chapter");
    if (requestedChapter) {
      const idx = chapters.findIndex(
        (ch, i) => ch.id === requestedChapter || String(i) === requestedChapter,
      );
      if (idx >= 0) activeIndex = idx;
    }

    container.classList.add("has-stem-studio");

    const root = E("div", {
      class: "stem-app",
      "data-stem-id": config.id || "",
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
    const activeTierBadge = E("span", {
      class: "stem-tier-badge stem-bar-tier",
      "aria-live": "polite",
    });
    const pillsTrack = E("div", {
      class: "stem-chapter-pills",
      role: "tablist",
      "aria-label": "Chapters",
    });
    const allChaptersBtn = E("button", {
      type: "button",
      class: "stem-all-btn",
      text: `▦ All Chapters (${chapters.length})`,
    });

    const chapterBar = E("nav", { class: "stem-chapter-bar", "aria-label": "Chapter navigation" }, [
      prevBtn,
      activeTierBadge,
      pillsTrack,
      allChaptersBtn,
      nextBtn,
    ]);

    // Stage card (left/top)
    const promptTier = E("span", { class: "stem-tier-badge" });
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
      E("div", { class: "stem-prompt-main" }, [promptTier, promptIcon, promptText]),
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

    const companion = B.companionCourse?.(config.id);
    const companionChip = companion
      ? E("a", {
          class: "stem-companion-chip",
          href: "../play/index.html?app=" + companion.app,
          text: "More in " + companion.label + " ↗",
        })
      : null;

    const sidePanel = E("aside", { class: "stem-side-panel", "aria-label": "Controls and telemetry" }, [
      controls,
      readout,
      biggerIdea,
      ...(companionChip ? [companionChip] : []),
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
    const filterSpecs = [
      { id: "all", label: "All (" + chapters.length + ")" },
      ...TIER_ORDER.map((id) => ({ id, label: TIERS[id].label })),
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

    function renderDialogCards() {
      const query = dialogSearch.value.trim().toLowerCase();
      dialogGrid.replaceChildren();
      chapters.forEach((ch, idx) => {
        if (dialogTierFilter !== "all" && ch.tier !== dialogTierFilter) return;
        const info = tierInfo(ch.tier);
        const haystack = [
          ch.title,
          ch.prompt,
          ch.id,
          info.name,
          info.short,
          ch.biggerIdea?.summary,
          ch.biggerIdea?.formula,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (query && !haystack.includes(query)) return;

        const card = E("button", {
          type: "button",
          class: "stem-dialog-card" + (idx === activeIndex ? " is-active" : ""),
          "data-tier": ch.tier,
          onclick: () => {
            chapterDialog.close();
            openChapter(idx);
          },
        }, [
          E("div", { class: "stem-dialog-card-top" }, [
            E("span", { class: "stem-dialog-card-num", text: String(idx + 1).padStart(2, "0") }),
            E("span", { class: "stem-tier-badge", "data-tier": ch.tier, text: info.label }),
          ]),
          E("div", { class: "stem-dialog-card-title" }, [
            E("span", { class: "stem-dialog-card-icon", "aria-hidden": "true", text: ch.icon || "✨" }),
            E("span", { text: ch.title }),
          ]),
          E("p", { class: "stem-dialog-card-prompt", text: ch.prompt || "" }),
        ]);
        dialogGrid.append(card);
      });
      if (!dialogGrid.children.length) {
        dialogGrid.append(E("p", { class: "stem-dialog-empty", text: "No matching chapters." }));
      }
    }

    dialogSearch.addEventListener("input", renderDialogCards);
    dialogCloseBtn.addEventListener("click", () => chapterDialog.close());
    chapterDialog.addEventListener("click", (event) => {
      if (event.target === chapterDialog) chapterDialog.close();
    });
    allChaptersBtn.addEventListener("click", () => {
      renderDialogCards();
      chapterDialog.showModal();
    });

    // Build quick-jump chapter pills
    const pillButtons = chapters.map((ch, idx) => {
      const info = tierInfo(ch.tier);
      const btn = E("button", {
        type: "button",
        class: "stem-chapter-pill",
        role: "tab",
        "aria-label": ch.title,
        "aria-selected": "false",
        "aria-current": "false",
        "data-chapter-id": ch.id,
        "data-tier": ch.tier,
        onclick: () => openChapter(idx),
      }, [
        E("span", { class: "stem-pill-num", "aria-hidden": "true", text: String(idx + 1) }),
        E("span", { class: "stem-pill-icon", "aria-hidden": "true", text: ch.icon || "✨" }),
        E("span", { class: "stem-pill-title", text: ch.title }),
        E("span", { class: "stem-tier-badge stem-pill-tier", "aria-hidden": "true", "data-tier": ch.tier, text: info.short }),
      ]);
      pillsTrack.append(btn);
      return btn;
    });

    prevBtn.addEventListener("click", () => {
      openChapter((activeIndex - 1 + chapters.length) % chapters.length);
    });
    nextBtn.addEventListener("click", () => {
      openChapter((activeIndex + 1) % chapters.length);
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
      const ch = chapters[activeIndex];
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
        const ch = chapters[activeIndex];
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
      };
    }

    function openChapter(idOrIdx) {
      if (unmounted) return;
      let nextIdx = activeIndex;
      if (typeof idOrIdx === "number" && Number.isFinite(idOrIdx)) {
        nextIdx = ((Math.trunc(idOrIdx) % chapters.length) + chapters.length) % chapters.length;
      } else if (typeof idOrIdx === "string") {
        const found = chapters.findIndex((ch) => ch.id === idOrIdx);
        if (found >= 0) nextIdx = found;
        else if (/^\d+$/.test(idOrIdx)) {
          const parsed = Number(idOrIdx);
          if (parsed >= 0 && parsed < chapters.length) nextIdx = parsed;
        }
      }

      runChapterCleanups();
      B.stop();
      activeIndex = nextIdx;
      const ch = chapters[activeIndex];
      const info = tierInfo(ch.tier);

      // Sync ?chapter=<id> via history.replaceState
      try {
        const url = new URL(location.href);
        url.searchParams.set("chapter", ch.id);
        history.replaceState(history.state, "", url.pathname + url.search + url.hash);
      } catch {}

      // Update chapter bar UI
      activeTierBadge.dataset.tier = ch.tier;
      activeTierBadge.textContent = info.label;
      pillButtons.forEach((btn, idx) => {
        const isCurrent = idx === activeIndex;
        btn.classList.toggle("is-active", isCurrent);
        btn.setAttribute("aria-selected", String(isCurrent));
        btn.setAttribute("aria-current", isCurrent ? "true" : "false");
        if (isCurrent) {
          btn.scrollIntoView?.({ block: "nearest", inline: "center" });
        }
      });

      // Update prompt & bigger idea
      promptTier.dataset.tier = ch.tier;
      promptTier.textContent = info.label;
      promptIcon.textContent = ch.icon || "✨";
      promptText.textContent = ch.prompt || ch.title;

      biggerIdea.open = false;
      ideaSummary.textContent = ch.biggerIdea?.summary || "";
      ideaFormula.textContent = ch.biggerIdea?.formula || "";
      ideaFormula.hidden = !ideaFormula.textContent;
      ideaNote.textContent = ch.biggerIdea?.note || "";
      ideaNote.hidden = !ideaNote.textContent;

      // Clear stage, controls, readout, status
      stage.replaceChildren();
      controls.replaceChildren();
      readout.replaceChildren();
      setStatus(ch.title + " · " + info.name);

      const ctx = createChapterContext();
      if (typeof ch.mount === "function") {
        const maybeCleanup = ch.mount(ctx);
        if (typeof maybeCleanup === "function") ctx.onCleanup(maybeCleanup);
      }
    }

    root.append(chapterBar, workspace, chapterDialog);
    container.append(root);
    openChapter(activeIndex);

    function unmount() {
      if (unmounted) return;
      unmounted = true;
      runChapterCleanups();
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

    return { unmount, openChapter };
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

  return { TIERS, mount, create };
})();
