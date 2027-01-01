/* Vim Quest & Golf — 64 interactive chapters across 8 units (Modal Editing & Vim-Golf). */
(() => {
  const S = window.StemStudio;
  const V = window.VimEngine;

  function esc(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function clip(str, max = 30) {
    const s = String(str ?? "").replace(/\s+/g, " ").trim();
    return s.length > max ? s.slice(0, max - 1) + "…" : s;
  }

  function svgWrap(inner, label) {
    return `<svg viewBox="0 0 280 150" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">${inner}</svg>`;
  }

  function svgFrame(title, badge) {
    return (
      `<rect x="4" y="4" width="272" height="142" rx="12" fill="var(--surface, #fff)" stroke="var(--line-strong, #cfc4af)" stroke-width="1.5"/>` +
      `<text x="14" y="21" font-size="11" font-weight="800" fill="var(--ink, #19221f)">${esc(clip(title, 26))}</text>` +
      `<text x="266" y="21" text-anchor="end" font-size="9.5" font-weight="800" fill="var(--muted, #46544f)">${esc(clip(badge, 18))}</text>`
    );
  }

  function buildExplanation({
    mode = "motion",
    title,
    paragraphs,
    formula,
    note,
    before = "cat hat",
    after = "hat",
    keys = "dw",
    par = 2,
    naive = 4,
  }) {
    const safeTitle = clip(title, 26);
    const fLine = clip(formula || keys, 34);
    const bTxt = clip(before, 16);
    const aTxt = clip(after, 16);
    const kTxt = clip(keys, 22);

    let pages;
    if (mode === "modal") {
      pages = [
        {
          title: "Page 1 · Normal ⇄ Insert State Machine",
          panels: [
            {
              title: "Two Modes, Zero Confusion",
              caption: `${safeTitle}: Normal mode moves & edits; Insert mode types text; Esc always returns home.`,
              svgHtml: svgWrap(
                svgFrame(safeTitle, "State Machine") +
                  `<rect x="16" y="44" width="96" height="50" rx="14" fill="var(--soft, #dcf2ea)" stroke="var(--accent, #0f6e56)" stroke-width="2"/>` +
                  `<text x="64" y="67" text-anchor="middle" font-size="10.5" font-weight="900" fill="var(--ink, #19221f)">🐸 NORMAL</text>` +
                  `<text x="64" y="83" text-anchor="middle" font-size="9" font-weight="700" fill="var(--muted, #46544f)">Navigate &amp; Edit</text>` +
                  `<path d="M 116 58 Q 140 44 164 58" fill="none" stroke="var(--yellow, #d97706)" stroke-width="2.5"/>` +
                  `<polygon points="168,61 159,61 163,53" fill="var(--yellow, #d97706)"/>` +
                  `<text x="140" y="45" text-anchor="middle" font-size="9.5" font-weight="900" fill="var(--yellow, #d97706)">${esc(kTxt)}</text>` +
                  `<path d="M 164 82 Q 140 96 116 82" fill="none" stroke="var(--accent, #0f6e56)" stroke-width="2.5"/>` +
                  `<polygon points="112,79 121,79 117,87" fill="var(--accent, #0f6e56)"/>` +
                  `<text x="140" y="103" text-anchor="middle" font-size="9.5" font-weight="900" fill="var(--accent, #0f6e56)">Esc</text>` +
                  `<rect x="168" y="44" width="96" height="50" rx="14" fill="var(--yellow-soft, #fde9c6)" stroke="var(--yellow, #d97706)" stroke-width="2"/>` +
                  `<text x="216" y="67" text-anchor="middle" font-size="10.5" font-weight="900" fill="var(--ink, #19221f)">✏️ INSERT</text>` +
                  `<text x="216" y="83" text-anchor="middle" font-size="9" font-weight="700" fill="var(--muted, #46544f)">Type Characters</text>` +
                  `<text x="140" y="132" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">${esc(fLine)}</text>`,
                `${safeTitle} modal state machine`,
              ),
            },
            {
              title: "Before → After Buffer",
              caption: note || "One clean burst of Insert typing becomes a single Undo/Dot unit.",
              svgHtml: svgWrap(
                svgFrame("Buffer Transform", kTxt) +
                  `<rect x="16" y="46" width="104" height="48" rx="10" fill="var(--sky-soft, #d9effd)" stroke="var(--sky, #0284c7)"/>` +
                  `<text x="68" y="74" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">${esc(bTxt)}</text>` +
                  `<line x1="124" y1="70" x2="154" y2="70" stroke="var(--accent, #0f6e56)" stroke-width="2.5"/>` +
                  `<polygon points="160,70 151,65 151,75" fill="var(--accent, #0f6e56)"/>` +
                  `<rect x="162" y="46" width="102" height="48" rx="10" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)"/>` +
                  `<text x="213" y="74" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">${esc(aTxt)}</text>` +
                  `<text x="140" y="128" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Cursor stays ready in Normal mode after Esc</text>`,
                `${safeTitle} buffer transform`,
              ),
            },
          ],
        },
        {
          title: "Page 2 · Stroke Economy & Edge Cases",
          panels: [
            {
              title: "Golf Stroke Comparison",
              caption: `Targeted entry (${par} strokes) beats slow arrow-stepping (${naive} strokes).`,
              svgHtml: svgWrap(
                svgFrame("Vim-Golf Par", `Par ${par}`) +
                  `<rect x="20" y="44" width="240" height="24" rx="8" fill="var(--coral-soft, #fee2e2)" stroke="var(--coral, #dc2626)"/>` +
                  `<text x="30" y="60" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">Slow path: ${naive} keys</text>` +
                  `<rect x="20" y="80" width="150" height="24" rx="8" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)"/>` +
                  `<text x="30" y="96" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">⛳ Par path: ${par} keys (${esc(kTxt)})</text>` +
                  `<text x="140" y="130" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Fewer keystrokes = faster thinking flow</text>`,
                "Vim-Golf stroke comparison",
              ),
            },
            {
              title: "Boundary Safety",
              caption: "Single-line vs empty-line behavior stays predictable across all lines.",
              svgHtml: svgWrap(
                svgFrame("Rule & Boundary", "Edge Check") +
                  `<rect x="20" y="44" width="240" height="44" rx="10" fill="var(--soft, #dcf2ea)" stroke="var(--accent, #0f6e56)"/>` +
                  `<text x="140" y="70" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">${esc(fLine)}</text>` +
                  `<text x="140" y="118" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Press u anytime to rewind one atomic edit</text>`,
                "Vim modal rule",
              ),
            },
          ],
        },
      ];
    } else if (mode === "operator" || mode === "textobj") {
      const isObj = mode === "textobj";
      pages = [
        {
          title: isObj ? "Page 1 · Text Object Grammar (Verb + Scope + Noun)" : "Page 1 · Operator + Motion Grammar",
          panels: [
            {
              title: isObj ? "Verb + i/a + Delimiter" : "Verb × Motion = Edit",
              caption: `${safeTitle} composes an action verb with a target span in one fluent chord.`,
              svgHtml: svgWrap(
                svgFrame(safeTitle, isObj ? "Text Object" : "Grammar") +
                  `<rect x="18" y="46" width="66" height="46" rx="10" fill="var(--yellow-soft, #fde9c6)" stroke="var(--yellow, #d97706)" stroke-width="2"/>` +
                  `<text x="51" y="66" text-anchor="middle" font-size="10" font-weight="900" fill="var(--ink, #19221f)">Verb</text>` +
                  `<text x="51" y="82" text-anchor="middle" font-size="10" font-weight="800" fill="var(--muted, #46544f)">d / c / y</text>` +
                  `<text x="95" y="73" text-anchor="middle" font-size="14" font-weight="900" fill="var(--ink, #19221f)">+</text>` +
                  `<rect x="106" y="46" width="70" height="46" rx="10" fill="var(--sky-soft, #d9effd)" stroke="var(--sky, #0284c7)" stroke-width="2"/>` +
                  `<text x="141" y="66" text-anchor="middle" font-size="10" font-weight="900" fill="var(--ink, #19221f)">${isObj ? "i / a" : "Motion"}</text>` +
                  `<text x="141" y="82" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--muted, #46544f)">${isObj ? "inner/around" : "w / $ / f"}</text>` +
                  `<text x="187" y="73" text-anchor="middle" font-size="14" font-weight="900" fill="var(--ink, #19221f)">=</text>` +
                  `<rect x="190" y="46" width="76" height="46" rx="10" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)" stroke-width="2"/>` +
                  `<text x="228" y="73" text-anchor="middle" font-size="9.5" font-weight="900" fill="var(--ink, #19221f)">${esc(clip(kTxt, 12))}</text>` +
                  `<text x="140" y="126" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--accent, #0f6e56)">${esc(fLine)}</text>`,
                `${safeTitle} grammar composition`,
              ),
            },
            {
              title: isObj ? "Inner (i) vs Around (a) Span" : "Span Cut Result",
              caption: note || "Text objects work from ANY cursor position inside the word or quotes!",
              svgHtml: svgWrap(
                svgFrame("Target Span", kTxt) +
                  `<rect x="16" y="46" width="106" height="48" rx="10" fill="var(--violet-soft, #ede6fe)" stroke="var(--violet, #6d28d9)"/>` +
                  `<text x="69" y="74" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">${esc(bTxt)}</text>` +
                  `<line x1="126" y1="70" x2="154" y2="70" stroke="var(--accent, #0f6e56)" stroke-width="2.5"/>` +
                  `<polygon points="160,70 151,65 151,75" fill="var(--accent, #0f6e56)"/>` +
                  `<rect x="162" y="46" width="102" height="48" rx="10" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)"/>` +
                  `<text x="213" y="74" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">${esc(aTxt)}</text>` +
                  `<text x="140" y="126" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">${isObj ? "No need to jump to start of quotes first!" : "Saved into yank register for p/P"}</text>`,
                `${safeTitle} span edit`,
              ),
            },
          ],
        },
        {
          title: "Page 2 · Composition & Vim-Golf Power",
          panels: [
            {
              title: "Combinatorial Leverage",
              caption: "3 operators × 10 motions/objects give 30 distinct commands with zero extra memorization.",
              svgHtml: svgWrap(
                svgFrame("3 × 10 = 30 Commands", "Composable") +
                  `<rect x="20" y="44" width="240" height="44" rx="10" fill="var(--soft, #dcf2ea)" stroke="var(--accent, #0f6e56)"/>` +
                  `<text x="140" y="70" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">${esc(fLine)}</text>` +
                  `<text x="140" y="118" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Repeatable with dot (.) across sibling lines</text>`,
                "Operator composability",
              ),
            },
            {
              title: "Par vs Manual Stepping",
              caption: `Solving in ${par} strokes skips ${Math.max(1, naive - par)} manual cursor taps.`,
              svgHtml: svgWrap(
                svgFrame("Golf Efficiency", `Par ${par}`) +
                  `<rect x="22" y="46" width="236" height="22" rx="7" fill="var(--coral-soft, #fee2e2)" stroke="var(--coral, #dc2626)"/>` +
                  `<text x="32" y="61" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">Manual edits: ~${naive} strokes</text>` +
                  `<rect x="22" y="80" width="136" height="22" rx="7" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)"/>` +
                  `<text x="32" y="95" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">⛳ ${esc(kTxt)}: ${par} strokes</text>` +
                  `<text x="140" y="128" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Learn the grammar once, edit anything fast</text>`,
                "Golf stroke savings",
              ),
            },
          ],
        },
      ];
    } else if (mode === "dot" || mode === "golf") {
      pages = [
        {
          title: "Page 1 · Dot-Repeat (.) & Vim-Golf Compression",
          panels: [
            {
              title: "Replay Atomic Edits with .",
              caption: `${safeTitle} turns a repeated change into a single-keystroke tap!`,
              svgHtml: svgWrap(
                svgFrame(safeTitle, "Dot & Golf") +
                  `<rect x="12" y="46" width="120" height="46" rx="10" fill="var(--yellow-soft, #fde9c6)" stroke="var(--yellow, #d97706)" stroke-width="2"/>` +
                  `<text x="72" y="66" text-anchor="middle" font-size="10" font-weight="900" fill="var(--ink, #19221f)">Edit #1</text>` +
                  `<text x="72" y="82" text-anchor="middle" font-size="8.5" font-weight="800" fill="var(--muted, #46544f)">${esc(kTxt)}</text>` +
                  `<line x1="136" y1="69" x2="164" y2="69" stroke="var(--accent, #0f6e56)" stroke-width="2.5"/>` +
                  `<polygon points="170,69 161,64 161,74" fill="var(--accent, #0f6e56)"/>` +
                  `<circle cx="204" cy="69" r="26" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)" stroke-width="2"/>` +
                  `<text x="204" y="74" text-anchor="middle" font-size="18" font-weight="900" fill="var(--ink, #19221f)">.</text>` +
                  `<text x="140" y="128" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--accent, #0f6e56)">${esc(fLine)}</text>`,
                `${safeTitle} dot repeat`,
              ),
            },
            {
              title: "Target Result",
              caption: note || "Pair a jump (n, j, ;) with . to sweep whole lists effortlessly.",
              svgHtml: svgWrap(
                svgFrame("Golf Transform", `Par ${par}`) +
                  `<rect x="16" y="46" width="106" height="48" rx="10" fill="var(--sky-soft, #d9effd)" stroke="var(--sky, #0284c7)"/>` +
                  `<text x="69" y="74" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">${esc(bTxt)}</text>` +
                  `<line x1="126" y1="70" x2="154" y2="70" stroke="var(--accent, #0f6e56)" stroke-width="2.5"/>` +
                  `<polygon points="160,70 151,65 151,75" fill="var(--accent, #0f6e56)"/>` +
                  `<rect x="162" y="46" width="102" height="48" rx="10" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)"/>` +
                  `<text x="213" y="74" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">${esc(aTxt)}</text>` +
                  `<text x="140" y="126" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Aim for Par (${par}) or Birdie/Eagle!</text>`,
                `${safeTitle} golf transform`,
              ),
            },
          ],
        },
        {
          title: "Page 2 · Optimizing Every Keystroke",
          panels: [
            {
              title: "Motion + Edit Pairing",
              caption: "Choose the motion that lands directly on the target (f/t, /, or count) rather than mashing l/w.",
              svgHtml: svgWrap(
                svgFrame("Stroke Budget", `Par ${par} vs ${naive}`) +
                  `<rect x="20" y="44" width="240" height="44" rx="10" fill="var(--soft, #dcf2ea)" stroke="var(--accent, #0f6e56)"/>` +
                  `<text x="140" y="70" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">${esc(fLine)}</text>` +
                  `<text x="140" y="118" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Eagle ≤ Par−2 · Birdie = Par−1 · Par = Par</text>`,
                "Vim-Golf scoring tiers",
              ),
            },
            {
              title: "Repeatable Unit Design",
              caption: "Text objects like ciw and single-key D/C/x stay position-independent when repeated with .",
              svgHtml: svgWrap(
                svgFrame("Position Independence", "Clean Replay") +
                  `<rect x="24" y="46" width="232" height="44" rx="10" fill="var(--violet-soft, #ede6fe)" stroke="var(--violet, #6d28d9)"/>` +
                  `<text x="140" y="72" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">[Jump] → [.] → [Jump] → [.]</text>` +
                  `<text x="140" y="118" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Works across any word length!</text>`,
                "Position-independent dot replay",
              ),
            },
          ],
        },
      ];
    } else {
      // motion / search / ex
      pages = [
        {
          title: "Page 1 · Precision Cursor & Pattern Navigation",
          panels: [
            {
              title: "Direct Jump Trajectory",
              caption: `${safeTitle} leaps straight to the destination without touching intermediate cells.`,
              svgHtml: svgWrap(
                svgFrame(safeTitle, kTxt) +
                  `<rect x="20" y="50" width="240" height="40" rx="10" fill="var(--surface-low, #f4efe4)" stroke="var(--line-strong, #cfc4af)"/>` +
                  `<circle cx="52" cy="70" r="13" fill="var(--soft, #dcf2ea)" stroke="var(--accent, #0f6e56)" stroke-width="2"/>` +
                  `<text x="52" y="74" text-anchor="middle" font-size="11" font-weight="900" fill="var(--ink, #19221f)">🐸</text>` +
                  `<path d="M 68 58 Q 140 28 214 58" fill="none" stroke="var(--accent, #0f6e56)" stroke-width="2.5" stroke-dasharray="4 3"/>` +
                  `<polygon points="218,61 209,61 213,53" fill="var(--accent, #0f6e56)"/>` +
                  `<text x="140" y="43" text-anchor="middle" font-size="10.5" font-weight="900" fill="var(--accent, #0f6e56)">${esc(kTxt)}</text>` +
                  `<circle cx="228" cy="70" r="13" fill="var(--yellow-soft, #fde9c6)" stroke="var(--yellow, #d97706)" stroke-width="2"/>` +
                  `<text x="228" y="74" text-anchor="middle" font-size="11" font-weight="900" fill="var(--ink, #19221f)">🏁</text>` +
                  `<text x="140" y="124" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">${esc(fLine)}</text>`,
                `${safeTitle} trajectory`,
              ),
            },
            {
              title: "Before → After State",
              caption: note || "Combine numeric counts or ; to repeat the exact motion effortlessly.",
              svgHtml: svgWrap(
                svgFrame("Target State", `Par ${par}`) +
                  `<rect x="16" y="46" width="106" height="48" rx="10" fill="var(--sky-soft, #d9effd)" stroke="var(--sky, #0284c7)"/>` +
                  `<text x="69" y="74" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">${esc(bTxt)}</text>` +
                  `<line x1="126" y1="70" x2="154" y2="70" stroke="var(--accent, #0f6e56)" stroke-width="2.5"/>` +
                  `<polygon points="160,70 151,65 151,75" fill="var(--accent, #0f6e56)"/>` +
                  `<rect x="162" y="46" width="102" height="48" rx="10" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)"/>` +
                  `<text x="213" y="74" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">${esc(aTxt)}</text>` +
                  `<text x="140" y="126" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Fewer hops = clearer focus on meaning</text>`,
                `${safeTitle} result`,
              ),
            },
          ],
        },
        {
          title: "Page 2 · Rule, Counts & Edge Cases",
          panels: [
            {
              title: "Formal Rule",
              caption: paragraphs[1] || note || "Counts multiply motions cleanly: 3w hops three words forward.",
              svgHtml: svgWrap(
                svgFrame("Motion Invariant", safeTitle) +
                  `<rect x="20" y="44" width="240" height="44" rx="10" fill="var(--soft, #dcf2ea)" stroke="var(--accent, #0f6e56)"/>` +
                  `<text x="140" y="70" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">${esc(fLine)}</text>` +
                  `<text x="140" y="118" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Clamp safely at line starts, ends, and empty lines</text>`,
                "Motion rule",
              ),
            },
            {
              title: "Stroke Savings",
              caption: `Smart motions hit the goal in ${par} strokes instead of ${naive}.`,
              svgHtml: svgWrap(
                svgFrame("Efficiency", `Par ${par}`) +
                  `<rect x="22" y="46" width="236" height="22" rx="7" fill="var(--coral-soft, #fee2e2)" stroke="var(--coral, #dc2626)"/>` +
                  `<text x="32" y="61" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">Step-by-step: ${naive} keys</text>` +
                  `<rect x="22" y="80" width="140" height="22" rx="7" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)"/>` +
                  `<text x="32" y="95" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">⛳ ${esc(kTxt)}: ${par} keys</text>` +
                  `<text x="140" y="128" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Practice makes motions automatic muscle memory</text>`,
                "Stroke savings",
              ),
            },
          ],
        },
      ];
    }

    return {
      summary: { paragraphs, formula, note },
      comic: { pages },
      textbook: {
        sections: [
          { heading: "1. Core Intuition", body: paragraphs[0] || "" },
          {
            heading: "2. Step-by-Step Worked Example",
            body:
              paragraphs[1] ||
              `Start with "${before}", apply ${keys} (${par} strokes), and reach "${after}".`,
            ...(formula ? { formula } : {}),
          },
          {
            heading: "3. Formal Rule, Notation & Edge Cases",
            body: (formula ? `Rule: ${formula}. ` : "") + (note || "Check line boundaries, counts, and returning to NORMAL mode with Esc."),
          },
          {
            heading: "4. Real-World Application & Common Pitfalls",
            body: "Modal editors separate moving from typing so every single key becomes a fast verb or motion. Common pitfall: typing motion keys while still in INSERT mode—tap Esc first!",
          },
        ],
      },
    };
  }

  function tierLabel(idx) {
    if (idx < 15) return "Foundation";
    if (idx < 35) return "Explorer";
    return "Mastery";
  }

  const KEY_META = {
    h: { sub: "◀", kind: "motion", label: "h" },
    j: { sub: "▼", kind: "motion", label: "j" },
    k: { sub: "▲", kind: "motion", label: "k" },
    l: { sub: "▶", kind: "motion", label: "l" },
    w: { sub: "word▶", kind: "motion", label: "w" },
    b: { sub: "◀word", kind: "motion", label: "b" },
    e: { sub: "end▶", kind: "motion", label: "e" },
    "0": { sub: "|start", kind: "motion", label: "0" },
    "^": { sub: "first", kind: "motion", label: "^" },
    $: { sub: "end|", kind: "motion", label: "$" },
    gg: { sub: "top", kind: "motion", label: "gg" },
    G: { sub: "bot", kind: "motion", label: "G" },
    f: { sub: "find▶", kind: "motion", label: "f" },
    F: { sub: "◀find", kind: "motion", label: "F" },
    t: { sub: "til▶", kind: "motion", label: "t" },
    T: { sub: "◀til", kind: "motion", label: "T" },
    ";": { sub: "again", kind: "motion", label: ";" },
    "%": { sub: "pair", kind: "motion", label: "%" },
    "{": { sub: "▲para", kind: "motion", label: "{" },
    "}": { sub: "▼para", kind: "motion", label: "}" },
    i: { sub: "ins", kind: "edit", label: "i" },
    a: { sub: "app", kind: "edit", label: "a" },
    I: { sub: "INS", kind: "edit", label: "I" },
    A: { sub: "APP", kind: "edit", label: "A" },
    o: { sub: "line▼", kind: "edit", label: "o" },
    O: { sub: "line▲", kind: "edit", label: "O" },
    x: { sub: "del", kind: "edit", label: "x" },
    X: { sub: "◀del", kind: "edit", label: "X" },
    r: { sub: "repl", kind: "edit", label: "r" },
    d: { sub: "del…", kind: "edit", label: "d" },
    D: { sub: "del$", kind: "edit", label: "D" },
    c: { sub: "chg…", kind: "edit", label: "c" },
    C: { sub: "chg$", kind: "edit", label: "C" },
    y: { sub: "yank", kind: "edit", label: "y" },
    p: { sub: "paste", kind: "edit", label: "p" },
    P: { sub: "Paste", kind: "edit", label: "P" },
    u: { sub: "undo", kind: "edit", label: "u" },
    J: { sub: "join", kind: "edit", label: "J" },
    "~": { sub: "CASE", kind: "edit", label: "~" },
    ".": { sub: "repeat", kind: "edit", label: "." },
    v: { sub: "vis", kind: "visual", label: "v" },
    V: { sub: "lineV", kind: "visual", label: "V" },
    ">": { sub: "indent", kind: "edit", label: ">" },
    "<": { sub: "dedent", kind: "edit", label: "<" },
    "/": { sub: "find", kind: "visual", label: "/" },
    n: { sub: "next", kind: "visual", label: "n" },
    N: { sub: "prev", kind: "visual", label: "N" },
    ":": { sub: "cmd", kind: "visual", label: ":" },
    Escape: { sub: "norm", kind: "esc", label: "Esc" },
    Enter: { sub: "go", kind: "edit", label: "⏎" },
    Backspace: { sub: "del", kind: "edit", label: "⌫" },
    " ": { sub: "space", kind: "chip", label: "␣" },
  };

  const FULL_DECK_KEYS = [
    "h", "j", "k", "l", "w", "b", "e", "0", "$",
    "i", "a", "o", "Escape", "x", "d", "c", "y", "p", "u", ".", "v", "f", "/", ":",
  ];

  function buildGolfSvg(state, ex, solved) {
    const par = Math.max(1, ex.par || 3);
    const ratio = solved ? 1 : Math.min(0.88, state.strokes / (par * 1.4));
    const ballX = Math.round(24 + ratio * 124);
    const buddy =
      state.mode === V.MODES.INSERT
        ? "✏️"
        : state.mode === V.MODES.VISUAL || state.mode === V.MODES.VISUAL_LINE
          ? "🎨"
          : "🐸";
    const fill = solved ? "var(--bv-normal, #0f6e56)" : "var(--bv-insert, #d97706)";
    return (
      `<rect x="2" y="2" width="176" height="38" rx="11" fill="var(--bv-panel, #f4efe4)" stroke="var(--bv-line, #cfc4af)" stroke-width="1.2"/>` +
      `<line x1="22" y1="26" x2="152" y2="26" stroke="var(--bv-line, #cfc4af)" stroke-width="3" stroke-linecap="round"/>` +
      `<line x1="22" y1="26" x2="${ballX}" y2="26" stroke="${fill}" stroke-width="3.5" stroke-linecap="round"/>` +
      `<circle cx="${ballX}" cy="26" r="6" fill="${fill}"/>` +
      `<text x="20" y="15" font-size="9.5" font-weight="800" fill="var(--bv-ink, #19221f)">${buddy} Par ${par}</text>` +
      `<text x="162" y="28" text-anchor="middle" font-size="13" font-weight="800" fill="var(--bv-ink, #19221f)">🏁</text>`
    );
  }

  function mount(ctx, makeExerciseSpec) {
    const E = ctx.E;
    let exIdx = ctx.exerciseIndex || 0;
    let currentEx = null;
    let state = null;
    let showFullDeck = false;
    let demoTimer = null;
    let solvedCurrent = false;

    const firstEx = ctx.exercises(makeExerciseSpec, { count: 50 });

    const stageShell = E("div", {
      class: "bv-stage-shell",
      tabindex: "0",
      "aria-label": "Vim editor stage. Press Vim keys or tap the tactile key deck.",
    });

    const modePill = E("span", { class: "bv-mode-pill", "data-mode": "NORMAL", text: "🐸 NORMAL" });
    const golfSvg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    golfSvg.setAttribute("viewBox", "0 0 180 42");
    golfSvg.setAttribute("class", "bv-golf-svg");
    golfSvg.setAttribute("role", "img");
    golfSvg.setAttribute("aria-label", "Vim-Golf par tracker");
    const parBadge = E("span", { class: "bv-par-badge", text: "Strokes: 0 / Par: 1" });

    const hudRow = E("div", { class: "bv-hud-row" }, [modePill, golfSvg, parBadge]);

    const panes = E("div", { class: "bv-panes" });
    const bufferCard = E("div", { class: "bv-buffer-card" });
    const pendingChip = E("span", { class: "bv-pending-chip", hidden: true });
    const bufferTitle = E("span", { text: "📝 Buffer (click & type or tap keys)" });
    const bufferHead = E("div", { class: "bv-pane-head" }, [bufferTitle, pendingChip]);
    const linesScroll = E("div", { class: "bv-lines-scroll" });
    const cmdBar = E("div", { class: "bv-cmd-bar", hidden: true });
    bufferCard.append(bufferHead, linesScroll, cmdBar);

    const targetCard = E("div", { class: "bv-target-card" });
    const targetHead = E("div", { class: "bv-pane-head" }, [
      E("span", { text: "🎯 Target Goal" }),
      E("span", { class: "bv-diff-chip", text: "Diff" }),
    ]);
    const targetPre = E("pre", { class: "bv-target-pre" });
    targetCard.append(targetHead, targetPre);
    panes.append(bufferCard, targetCard);

    const tapeBar = E("div", { class: "bv-tape-bar", "aria-label": "Keystroke tape" });
    const deckEl = E("div", { class: "bv-deck", role: "group", "aria-label": "Tactile Vim key deck" });

    stageShell.append(hudRow, panes, tapeBar, deckEl);
    ctx.stage.replaceChildren(stageShell);

    function clearDemoTimer() {
      if (demoTimer) {
        clearTimeout(demoTimer);
        demoTimer = null;
      }
    }

    function sendKey(key) {
      if (!state || !currentEx) return;
      if (key === "gg") {
        V.applyKey(state, "g");
        V.applyKey(state, "g");
      } else {
        V.applyKey(state, key);
      }
      ctx.sfx?.pop?.();
      renderAll();
    }

    function sendSequence(seq) {
      if (!state || !currentEx) return;
      for (const k of seq) {
        if (k === "gg") {
          V.applyKey(state, "g");
          V.applyKey(state, "g");
        } else {
          V.applyKey(state, k);
        }
      }
      ctx.sfx?.pop?.();
      renderAll();
    }

    function makeKeyButton(spec) {
      if (typeof spec === "object" && spec !== null && spec.seq) {
        return E(
          "button",
          {
            type: "button",
            role: "button",
            class: "bv-key-btn",
            "data-kind": spec.kind || "chip",
            "aria-label": spec.ariaLabel || `Type ${spec.label}`,
            onclick: () => {
              stageShell.focus({ preventScroll: true });
              sendSequence(spec.seq);
            },
          },
          [
            E("span", { text: spec.label }),
            ...(spec.sub ? [E("span", { class: "bv-key-sub", text: spec.sub })] : []),
          ],
        );
      }
      const key = String(spec);
      const meta = KEY_META[key] || { sub: "key", kind: "chip", label: key === " " ? "␣" : key };
      return E(
        "button",
        {
          type: "button",
          role: "button",
          class: "bv-key-btn",
          "data-kind": meta.kind,
          "data-vim-key": key,
          "aria-label": `Vim key ${meta.label}`,
          onclick: () => {
            stageShell.focus({ preventScroll: true });
            sendKey(key);
          },
        },
        [
          E("span", { text: meta.label }),
          E("span", { class: "bv-key-sub", text: meta.sub }),
        ],
      );
    }

    function renderDeck() {
      const seen = new Set();
      const buttons = [];
      const addItem = (item) => {
        const id = typeof item === "object" && item.seq ? "seq:" + item.label : "k:" + item;
        if (seen.has(id)) return;
        seen.add(id);
        buttons.push(makeKeyButton(item));
      };

      const baseKeys = showFullDeck
        ? FULL_DECK_KEYS
        : currentEx.deckKeys || ["h", "j", "k", "l", "w", "b", "0", "$", "i", "x", "u", "Escape"];
      for (const k of baseKeys) addItem(k);

      // Add context character / snippet chips
      const chips = currentEx.charChips || [];
      for (const ch of chips) {
        if (typeof ch === "string" && ch.length > 1) {
          addItem({ label: ch, seq: [...ch], sub: "chip", kind: "chip" });
        } else {
          addItem(ch);
        }
      }

      if (state.mode === V.MODES.INSERT || state.mode === V.MODES.SEARCH || state.mode === V.MODES.COMMAND) {
        addItem("Escape");
        if (state.mode === V.MODES.SEARCH || state.mode === V.MODES.COMMAND || currentEx.allowEnter) {
          addItem("Enter");
        }
        addItem("Backspace");
      }

      deckEl.replaceChildren(...buttons);
    }

    function renderAll() {
      const ex = currentEx;
      const solved = V.isSolved(state, ex);
      const golf = V.scoreGolf(state.strokes, ex.par || 3);
      if (solved && !solvedCurrent) {
        solvedCurrent = true;
        ctx.markSolved?.(exIdx);
        ctx.sfx?.win?.();
      } else if (!solved) {
        solvedCurrent = false;
      }

      // Mode pill
      const modeIcons = {
        NORMAL: "🐸 NORMAL",
        INSERT: "✏️ INSERT",
        VISUAL: "🎨 VISUAL",
        VISUAL_LINE: "🎨 V-LINE",
        SEARCH: "🔍 SEARCH",
        COMMAND: "⌨️ CMD",
      };
      modePill.dataset.mode = state.mode;
      modePill.textContent = modeIcons[state.mode] || state.mode;

      // Golf SVG
      golfSvg.innerHTML = buildGolfSvg(state, ex, solved);

      // Par badge
      parBadge.className = "bv-par-badge" + (solved ? ` is-${golf.tier}` : "");
      parBadge.textContent = solved
        ? golf.badge
        : `Strokes: ${state.strokes} / Par: ${ex.par || 3}`;

      // Pending chip
      const pendingStr = [state.pendingCount, state.pendingOp, state.pendingTextObj, state.pendingFindOp]
        .filter(Boolean)
        .join("");
      pendingChip.hidden = !pendingStr;
      pendingChip.textContent = pendingStr ? `Pending: ${pendingStr}` : "";

      // Command / Search bar
      if (state.mode === V.MODES.SEARCH) {
        cmdBar.hidden = false;
        cmdBar.textContent = `/${state.searchQuery}▌`;
      } else if (state.mode === V.MODES.COMMAND) {
        cmdBar.hidden = false;
        cmdBar.textContent = `:${state.commandBuffer}▌`;
      } else {
        cmdBar.hidden = true;
      }

      // Panes: Cursor goal vs Target lines
      const hasTargetLines = Array.isArray(ex.targetLines);
      panes.classList.toggle("is-cursor-only", !hasTargetLines);
      targetCard.hidden = !hasTargetLines;

      // Buffer lines
      const vis = V.computeVisualSelection(state);
      const buddy =
        state.mode === V.MODES.INSERT
          ? "✏️"
          : state.mode === V.MODES.VISUAL || state.mode === V.MODES.VISUAL_LINE
            ? "🎨"
            : "🐸";

      const lineEls = state.lines.map((line, r) => {
        const isActive = r === state.row;
        const targetLine = hasTargetLines ? ex.targetLines[r] : null;
        const lineMatches = hasTargetLines && targetLine === line;
        const rowCls =
          "bv-line-row" +
          (isActive ? " is-active-line" : "") +
          (hasTargetLines ? (lineMatches ? " is-match-line" : " is-diff-line") : "");
        const charsWrap = E("div", { class: "bv-chars" });

        const displayLen = Math.max(line.length, isActive && state.col >= line.length ? state.col + 1 : 0, 1);
        for (let c = 0; c < displayLen; c++) {
          const ch = c < line.length ? line[c] : " ";
          const isCursor = isActive && c === state.col;
          const isGoalCell =
            !hasTargetLines && ex.targetCursor && ex.targetCursor[0] === r && ex.targetCursor[1] === c;

          let isVisual = false;
          if (vis) {
            if (vis.linewise) {
              isVisual = r >= vis.r0 && r <= vis.r1;
            } else if (r > vis.start.row && r < vis.end.row) {
              isVisual = true;
            } else if (r === vis.start.row && r === vis.end.row) {
              isVisual = c >= vis.start.col && c <= vis.end.col;
            } else if (r === vis.start.row) {
              isVisual = c >= vis.start.col;
            } else if (r === vis.end.row) {
              isVisual = c <= vis.end.col;
            }
          }

          const cell = E("span", {
            class:
              "bv-ch" +
              (isCursor ? " is-cursor" : "") +
              (isVisual ? " is-visual" : "") +
              (isGoalCell ? " is-goal-cell" : ""),
            ...(isCursor ? { "data-mode": state.mode } : {}),
            onclick: (ev) => {
              ev.stopPropagation();
              stageShell.focus({ preventScroll: true });
              if (!hasTargetLines) {
                ctx.status("Use h/j/k/l or motion keys on the deck to hop Frog to 🏁!");
                return;
              }
              if (state.mode === V.MODES.NORMAL || state.mode === V.MODES.VISUAL) {
                state.row = r;
                state.col = Math.min(c, Math.max(0, line.length - 1));
                state.statusNote = `Moved → (${state.row + 1},${state.col + 1})`;
                ctx.sfx?.pop?.();
                renderAll();
              }
            },
            text: isGoalCell && !isCursor && ch === " " ? "🏁" : isCursor ? `${buddy}${ch === " " ? "␣" : ch}` : ch,
          });
          charsWrap.append(cell);
        }

        if (isGoalCellIndicator(ex, r, line)) {
          charsWrap.append(E("span", { class: "bv-cursor-buddy", text: "🏁" }));
        }

        return E("div", { class: rowCls }, [
          E("span", { class: "bv-ln", text: String(r + 1) }),
          charsWrap,
        ]);
      });
      linesScroll.replaceChildren(...lineEls);

      // Target box
      if (hasTargetLines) {
        targetPre.textContent = ex.targetLines.map((l, i) => `${i + 1}  ${l}`).join("\n");
      }

      // Keystroke tape
      const recent = state.tape.slice(-14);
      tapeBar.replaceChildren(
        E("span", { class: "bv-tape-label", text: "Tape:" }),
        ...(recent.length
          ? recent.map((t) => E("span", { class: "bv-tape-token", text: t }))
          : [E("span", { class: "bv-tape-label", text: "tap keys or type…" })]),
      );

      renderDeck();

      // Status & Readout
      if (solved) {
        ctx.status(`🎉 ${golf.badge} · ${ex.stageLabel || "Hole Cleared"}`, "good");
      } else {
        ctx.status(`${ex.goalLabel || "Solve the edit"} · ${state.statusNote}`);
      }

      const diffRows = hasTargetLines
        ? Math.max(ex.targetLines.length, state.lines.length) -
          ex.targetLines.filter((l, i) => state.lines[i] === l).length +
          Math.max(0, state.lines.length - ex.targetLines.length)
        : 0;

      ctx.readout.replaceChildren(
        E("div", { class: "stem-readout-row" }, [
          E("span", { class: "stem-readout-label", text: "Mode" }),
          E("strong", { class: "stem-readout-val", text: state.mode }),
        ]),
        E("div", { class: "stem-readout-row" }, [
          E("span", { class: "stem-readout-label", text: "Cursor" }),
          E("strong", { class: "stem-readout-val", text: `Ln ${state.row + 1}, Col ${state.col + 1}` }),
        ]),
        E("div", { class: "stem-readout-row" }, [
          E("span", { class: "stem-readout-label", text: "Strokes" }),
          E("strong", {
            class: "stem-readout-val",
            text: solved ? golf.badge : `${state.strokes} / Par ${ex.par || 3}`,
          }),
        ]),
        E("div", { class: "stem-readout-row" }, [
          E("span", { class: "stem-readout-label", text: hasTargetLines ? "Remaining" : "Goal" }),
          E("strong", {
            class: "stem-readout-val",
            text: solved
              ? "Match ✓"
              : hasTargetLines
                ? `${diffRows} line${diffRows === 1 ? "" : "s"}`
                : `Ln ${ex.targetCursor[0] + 1}, Col ${ex.targetCursor[1] + 1}`,
          }),
        ]),
      );
    }

    function isGoalCellIndicator(ex, row, line) {
      return (
        !Array.isArray(ex.targetLines) &&
        ex.targetCursor &&
        ex.targetCursor[0] === row &&
        ex.targetCursor[1] >= line.length
      );
    }

    function loadExercise(idx, providedEx = null) {
      clearDemoTimer();
      exIdx = idx;
      currentEx = providedEx || ctx.exercises(makeExerciseSpec, { count: 50 });
      state = V.createState(currentEx);
      solvedCurrent = false;
      renderAll();
    }

    // Physical keyboard support across the workbench (when not typing in inputs/dialogs)
    const onKeyDown = (event) => {
      if (event.target?.closest?.("input, textarea, select, [contenteditable], dialog[open]")) return;
      if (document.querySelector("dialog[open]")) return;

      if (event.metaKey || event.altKey) return;
      if (event.ctrlKey) {
        if (event.key.toLowerCase() === "r") {
          event.preventDefault();
          sendKey("Ctrl+r");
        }
        return;
      }

      const k = event.key;
      if (k === "Shift" || k === "Control" || k === "CapsLock" || k === "Tab") return;

      const accepted =
        k === "Escape" ||
        k === "Enter" ||
        k === "Backspace" ||
        (k.length === 1 && k >= " " && k <= "~");

      if (!accepted) return;

      // Preserve Enter / Space activation on non-stage UI buttons/links/summaries when not actively typing in Vim
      const inTypingMode =
        state.mode === V.MODES.INSERT ||
        state.mode === V.MODES.SEARCH ||
        state.mode === V.MODES.COMMAND;
      const focusedUiControl = document.activeElement?.closest?.("button, summary, a[href]");
      if (
        !inTypingMode &&
        !stageShell.contains(document.activeElement) &&
        focusedUiControl &&
        (k === "Enter" || k === " ")
      ) {
        return;
      }

      if (!inTypingMode && !state.pendingOp && state.mode === V.MODES.NORMAL) {
        const normalShortcut = /^[hjklwbe0^$iaIoOxXrdcyYpPuJ.vVfFtT;,%{}~><gG/:0-9]$/.test(k) || k === "Escape";
        if (!normalShortcut) return;
      }

      event.preventDefault();
      sendKey(k);
    };
    window.addEventListener("keydown", onKeyDown);
    ctx.onCleanup(() => {
      clearDemoTimer();
      window.removeEventListener("keydown", onKeyDown);
    });

    bufferCard.addEventListener("click", () => {
      stageShell.focus({ preventScroll: true });
    });

    // Side controls
    const demoBtn = ctx.btn(
      "⚡ Demo Par",
      () => {
        clearDemoTimer();
        state = V.createState(currentEx);
        solvedCurrent = false;
        renderAll();
        const seq = Array.isArray(currentEx.parSeq) ? currentEx.parSeq : [];
        if (!seq.length) return;
        const stepMs = Math.max(5, Math.min(28, Math.floor(110 / seq.length)));
        let i = 0;
        const tick = () => {
          if (i >= seq.length) {
            demoTimer = null;
            return;
          }
          sendKey(seq[i++]);
          demoTimer = setTimeout(tick, stepMs);
        };
        demoTimer = setTimeout(tick, stepMs);
      },
      { primary: true, ariaLabel: "Demonstrate Par keystroke sequence" },
    );

    const resetBtn = ctx.btn(
      "↺ Reset",
      () => {
        clearDemoTimer();
        state = V.createState(currentEx);
        solvedCurrent = false;
        ctx.sfx?.pop?.();
        renderAll();
      },
      { ariaLabel: "Reset Vim buffer" },
    );

    const fullDeckBtn = ctx.btn(
      "⌨️ Keys",
      () => {
        showFullDeck = !showFullDeck;
        fullDeckBtn.classList.toggle("is-active", showFullDeck);
        fullDeckBtn.setAttribute("aria-pressed", String(showFullDeck));
        renderDeck();
      },
      { pressed: false, ariaLabel: "Toggle full Vim key deck" },
    );

    const undoBtn = ctx.btn(
      "↶ Undo",
      () => sendKey("u"),
      { ariaLabel: "Undo last edit" },
    );

    ctx.controls.replaceChildren(
      E("div", { class: "bv-ctrl-row" }, [demoBtn, resetBtn]),
      E("div", { class: "bv-ctrl-row" }, [undoBtn, fullDeckBtn]),
    );

    loadExercise(exIdx, firstEx);

    return () => {
      clearDemoTimer();
    };
  }

  window.BabyVimKit = {
    V,
    mount,
    buildExplanation,
    svgWrap,
    svgFrame,
    esc,
    clip,
    tierLabel,
  };

  // =========================================================================
  // UNIT 1 (Ages 3–6): Cursor Adventures, Hopping & Gentle First Edits
  // =========================================================================
  const unit1Chapters = [
    {
      id: "vim-hjkl-pond",
      tier: "3-6",
      icon: "🐸",
      title: "Frog's h j k l Pond Hops",
      prompt: "Tap h (left), j (down), k (up), and l (right) to hop Frog onto the finish flag!",
      speech: {
        en: "Use h, j, k, and l to hop Frog left, down, up, and right onto the finish flag!",
        fr: "Utilise h, j, k et l pour faire sauter la grenouille à gauche, en bas, en haut et à droite jusqu'au drapeau !",
        zh: "用 h、j、k、l 键让小青蛙向左、下、上、右跳跃，跳到终点旗帜上！",
        yue: "用 h、j、k、l 掣帶青蛙仔向左、下、上、右跳，跳到終點旗仔！",
      },
      biggerIdea: {
        summary: "In Vim, your right hand stays on the home row: h moves left, j drops down, k climbs up, and l hops right!",
        formula: "h ←   j ↓   k ↑   l →",
        note: "Never reaching for arrow keys keeps editing fast and cozy.",
      },
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const words = [
            ["frog pond", "lily pads"],
            ["tiny leaf", "warm rain"],
            ["blue lake", "cozy moss"],
            ["sunbeams", "starlight"],
            ["hop right", "jump down"],
            ["green tea", "sweet pea"],
          ];
          const pair = idx === 0 ? words[0] : rng.pick(words);
          const sr = idx === 0 ? 0 : rng.int(0, 1);
          const sc = idx === 0 ? 0 : rng.int(0, 3);
          const tr = idx === 0 ? 1 : (sr === 0 ? 1 : 0);
          const tc = idx === 0 ? 4 : rng.int(1, Math.min(pair[tr].length - 1, 8));
          const seq = [];
          if (tr > sr) for (let i = 0; i < tr - sr; i++) seq.push("j");
          if (tr < sr) for (let i = 0; i < sr - tr; i++) seq.push("k");
          if (tc > sc) for (let i = 0; i < tc - sc; i++) seq.push("l");
          if (tc < sc) for (let i = 0; i < sc - tc; i++) seq.push("h");
          return {
            key: `hjkl-${pair.join("|")}-${sr},${sc}->${tr},${tc}`,
            stageLabel: idx === 0 ? "Pond Hop" : `Pond #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: pair,
            startRow: sr,
            startCol: sc,
            targetCursor: [tr, tc],
            par: seq.length,
            parSeq: seq,
            deckKeys: ["h", "j", "k", "l"],
            goalLabel: `Hop to Ln ${tr + 1}, Col ${tc + 1}`,
          };
        }),
    },
    {
      id: "vim-word-leaps",
      tier: "3-6",
      icon: "🦘",
      title: "Word Leaps with w & b",
      prompt: "Leap forward across whole words with w and bounce back with b!",
      speech: {
        en: "Press w to jump forward to the next word, or b to bounce back a word!",
        fr: "Appuie sur w pour sauter au mot suivant, ou sur b pour reculer d'un mot !",
        zh: "按 w 键向前跳到下一个单词，或按 b 键向后跳回一个单词！",
        yue: "撳 w 掣向前跳到下一個字，或者撳 b 掣向後跳返上一個字！",
      },
      biggerIdea: {
        summary: "Instead of tapping l ten times, w leaps across an entire word in a single stroke!",
        formula: "w = next word start   |   b = previous word start",
        note: "Word leaps cut cursor keystrokes by 4× to 5×.",
      },
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const sentences = [
            "red fox hops fast",
            "blue jay sings loud",
            "warm sun wakes buds",
            "soft moss hides gems",
            "pink fish swims far",
            "gold star shines bright",
            "cute duck glides home",
            "cool breeze blows east",
            "green frog jumps high",
            "sweet pear falls down",
            "tiny ant climbs oak",
            "pale moon glows soft",
            "wild deer leaps clear",
            "kind owl watches night",
          ];
          const line = idx === 0 ? sentences[0] : rng.pick(sentences);
          const wordStarts = [];
          for (let i = 0; i < line.length; i++) {
            if (line[i] !== " " && (i === 0 || line[i - 1] === " ")) wordStarts.push(i);
          }
          const forward = idx === 0 ? true : rng.int(0, 1) === 1;
          const startWord = forward ? (idx === 0 ? 0 : rng.int(0, 1)) : wordStarts.length - 1;
          const targetWord = forward ? (idx === 0 ? 2 : rng.int(startWord + 1, wordStarts.length - 1)) : rng.int(0, wordStarts.length - 2);
          const sc = wordStarts[startWord];
          const tc = wordStarts[targetWord];
          const steps = Math.abs(targetWord - startWord);
          const key = forward ? "w" : "b";
          const seq = Array.from({ length: steps }, () => key);
          return {
            key: `wb-${line}-${sc}->${tc}`,
            stageLabel: idx === 0 ? "Word Leap" : `Leap #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [line],
            startRow: 0,
            startCol: sc,
            targetCursor: [0, tc],
            par: seq.length,
            parSeq: seq,
            deckKeys: ["w", "b", "h", "l"],
            goalLabel: `Leap to "${line.slice(tc).split(" ")[0]}"`,
          };
        }),
    },
    {
      id: "vim-line-edges",
      tier: "3-6",
      icon: "🚀",
      title: "Line Edges 0 & $",
      prompt: "Zip straight to the very start of a line with 0 or the very end with $!",
      speech: {
        en: "Press 0 to zoom to the start of the line, or dollar sign to reach the end in one tap!",
        fr: "Appuie sur 0 pour filer au début de la ligne, ou sur dollar pour atteindre la fin en un seul geste !",
        zh: "按 0 一键回到行首，或按美元符号 $ 直接跳到行尾！",
        yue: "撳 0 一掣飛去行頭，或者撳錢符號 $ 直接跳到行尾！",
      },
      biggerIdea: {
        summary: "Zero (0) anchors at column 1, while $ zips straight to the last character of the line—no matter how long it is!",
        formula: "0 → col 0   |   $ → col (length − 1)",
        note: "Edge jumps work identically on 5-letter or 500-letter lines.",
      },
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const lines = [
            ["bright rainbow over pond", "little frog rests here"],
            ["sunny meadow path", "happy turtle naps"],
            ["paper lantern glow", "evening crickets sing"],
            ["berry basket full", "picnic blanket wide"],
            ["rocket ship launch", "silver moon awaits"],
          ];
          const pair = idx === 0 ? lines[0] : rng.pick(lines);
          const toEnd = idx === 0 ? true : rng.int(0, 1) === 1;
          const sr = idx === 0 ? 0 : rng.int(0, 1);
          const tr = idx === 0 ? 0 : rng.int(0, 1);
          const sc = toEnd ? rng.int(0, 4) : rng.int(6, pair[sr].length - 1);
          const tc = toEnd ? pair[tr].length - 1 : 0;
          const seq = [];
          if (tr > sr) seq.push("j");
          if (tr < sr) seq.push("k");
          seq.push(toEnd ? "$" : "0");
          return {
            key: `edges-${pair.join("|")}-${sr},${sc}->${tr},${tc}`,
            stageLabel: idx === 0 ? "Line Edges" : `Edge #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: pair,
            startRow: sr,
            startCol: sc,
            targetCursor: [tr, tc],
            par: seq.length,
            parSeq: seq,
            deckKeys: ["0", "$", "j", "k", "h", "l"],
            goalLabel: toEnd ? "Zip to line end $" : "Zip to line start 0",
          };
        }),
    },
    {
      id: "vim-eat-bugs-x",
      tier: "3-6",
      icon: "🐛",
      title: "Eat Typo Bugs with x",
      prompt: "Hop onto extra typo letters and tap x to gobble them up!",
      speech: {
        en: "Move Frog onto an extra bug letter and press x to gobble it away!",
        fr: "Place la grenouille sur une lettre en trop et appuie sur x pour l'avaler !",
        zh: "移动小青蛙到多余的字母上，按 x 键把它一口吃掉！",
        yue: "移動青蛙仔去到多餘嘅字母上面，撳 x 掣一啖食咗佢！",
      },
      biggerIdea: {
        summary: "In Normal mode, x deletes the single character right under your cursor—just like a tiny bug catcher!",
        formula: "x : deletes char at (row, col)",
        note: "Combine motion + x to clean up typos without ever entering Insert mode.",
      },
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const words = ["frog", "apple", "happy", "green", "star", "cloud", "berry", "music", "light", "pond"];
          const base = idx === 0 ? "frog" : rng.pick(words);
          const bug = idx === 0 ? "z" : rng.pick(["z", "q", "x", "k"]);
          const pos = idx === 0 ? 2 : rng.int(1, base.length - 1);
          const broken = base.slice(0, pos) + bug + base.slice(pos);
          const seq = [...Array(pos).fill("l"), "x"];
          return {
            key: `eatx-${base}-${bug}-${pos}`,
            stageLabel: idx === 0 ? "Bug Gobble" : `Typo #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [broken],
            targetLines: [base],
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["h", "l", "x", "u"],
            goalLabel: `Fix "${broken}" → "${base}"`,
          };
        }),
    },
    {
      id: "vim-insert-esc",
      tier: "3-6",
      icon: "✏️",
      title: "Insert Mode (i) & Esc",
      prompt: "Tap i to switch into Insert mode, plant the missing letter, then tap Esc!",
      speech: {
        en: "Press i to enter Insert mode, type the missing letter, and press Escape to return to Normal mode!",
        fr: "Appuie sur i pour passer en mode Insertion, tape la lettre manquante, puis Échap !",
        zh: "按 i 进入插入模式，输入缺少的字母，再按 Esc 回到普通模式！",
        yue: "撳 i 進入插入模式，打入漏咗嘅字母，再撳 Esc 返去普通模式！",
      },
      biggerIdea: {
        summary: "Normal mode is for moving; Insert mode (i) is for typing. Tapping Esc locks in your word and returns Frog safely to Normal mode.",
        formula: "Normal --[i]--> Insert --[Esc]--> Normal",
        note: "Always tap Esc when you finish typing a phrase.",
      },
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const words = [
            "cat", "sun", "hat", "frog", "star", "bird", "tree", "pond", "cake", "book",
            "kite", "moon", "leaf", "fish", "bear", "duck", "ship", "lamp", "rain", "seed",
          ];
          const target = idx === 0 ? "cat" : rng.pick(words);
          const missIdx = idx === 0 ? 1 : rng.int(0, target.length - 2);
          const ch = target[missIdx];
          const broken = target.slice(0, missIdx) + target.slice(missIdx + 1);
          const seq = [...Array(missIdx).fill("l"), "i", ch, "Escape"];
          const extraChars = ["a", "e", "o", "r", "t", "s"].filter((c) => c !== ch).slice(0, 2);
          return {
            key: `iesc-${target}-${missIdx}`,
            stageLabel: idx === 0 ? "Plant Letter" : `Insert #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [broken],
            targetLines: [target],
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["h", "l", "i", "Escape", "u"],
            charChips: [ch, ...extraChars],
            goalLabel: `Insert '${ch}' → "${target}"`,
          };
        }),
    },
    {
      id: "vim-append-a",
      tier: "3-6",
      icon: "➕",
      title: "Append After with a",
      prompt: "Tap a to start typing right AFTER the cursor and finish the word!",
      speech: {
        en: "Press a to append right after the cursor letter, type the ending, and press Escape!",
        fr: "Appuie sur a pour ajouter juste après le curseur, puis appuie sur Échap !",
        zh: "按 a 键在光标之后追加文字，补全单词后按 Esc！",
        yue: "撳 a 掣喺游標後面追加文字，補全個字之後撳 Esc！",
      },
      biggerIdea: {
        summary: "While i inserts BEFORE the cursor, a inserts AFTER it—so at the end of a word, a lets you keep adding letters seamlessly!",
        formula: "i = insert before cursor   |   a = append after cursor",
        note: "Try $ followed by a (or A!) to add to the end of any line.",
      },
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const pairs = [
            ["fro", "g"],
            ["pon", "d"],
            ["lea", "f"],
            ["bir", "d"],
            ["moo", "n"],
            ["sta", "r"],
            ["tre", "e"],
            ["cak", "e"],
            ["rai", "n"],
            ["fis", "h"],
          ];
          const [stem, tail] = idx === 0 ? pairs[0] : rng.pick(pairs);
          const extra = idx >= 25 ? rng.pick(["s", "!"]) : "";
          const add = tail + extra;
          const target = stem + add;
          const startCol = idx === 0 ? stem.length - 1 : rng.int(0, stem.length - 1);
          const moves = stem.length - 1 - startCol;
          const seq = [...Array(moves).fill("l"), "a", ...add, "Escape"];
          return {
            key: `appa-${target}-${startCol}`,
            stageLabel: idx === 0 ? "Append End" : `Append #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [stem],
            targetLines: [target],
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["l", "$", "a", "Escape", "u"],
            charChips: add.length > 1 ? [add, ...add.split("")] : [add, "s", "e"],
            goalLabel: `Append "${add}" → "${target}"`,
          };
        }),
    },
    {
      id: "vim-open-line-o",
      tier: "3-6",
      icon: "📄",
      title: "Open New Line with o",
      prompt: "Tap o to open a fresh line right below Frog, type a word, and press Esc!",
      speech: {
        en: "Press o to open a brand new line underneath, type the word, and press Escape!",
        fr: "Appuie sur o pour ouvrir une nouvelle ligne dessous, tape le mot et appuie sur Échap !",
        zh: "按 o 键在下方打开新的一行，输入单词后按 Esc！",
        yue: "撳 o 掣喺下面開新一行，打入個字再撳 Esc！",
      },
      biggerIdea: {
        summary: "You don't need to jump to the end of a line and press Enter—tapping o anywhere on a line opens a blank line below and starts Insert mode!",
        formula: "o = open line below + Insert mode",
        note: "Uppercase O opens a blank line ABOVE the current line.",
      },
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const topWords = ["one", "sun", "cat", "red", "hop", "bee", "oak", "sky", "fox", "tea", "gem", "owl"];
          const botWords = ["two", "moon", "dog", "blue", "skip", "hive", "leaf", "star", "cub", "cup", "ruby", "nest"];
          const top = idx === 0 ? "one" : rng.pick(topWords);
          const bottom = idx === 0 ? "two" : rng.pick(botWords.filter((w) => w !== top));
          const sc = idx === 0 ? 0 : rng.int(0, top.length - 1);
          const seq = ["o", ...bottom, "Escape"];
          return {
            key: `openo-${top}-${bottom}-${sc}`,
            stageLabel: idx === 0 ? "New Line" : `Open #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [top],
            targetLines: [top, bottom],
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: sc,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["o", "Escape", "u", "h", "l"],
            charChips: [bottom, "a", "s"],
            goalLabel: `Open line "${bottom}"`,
          };
        }),
    },
    {
      id: "vim-undo-u",
      tier: "3-6",
      icon: "↶",
      title: "Time-Travel Undo with u",
      prompt: "Use u to rewind extra edits or fix typos cleanly with x and u!",
      speech: {
        en: "Tap u to undo mistakes safely, then remove only the unwanted bug letter!",
        fr: "Appuie sur u pour annuler sans danger, puis enlève seulement la mauvaise lettre !",
        zh: "按 u 键安全撤销操作，然后只删掉多余的错字！",
        yue: "撳 u 掣安全撤銷動作，再淨係刪走多餘嘅錯字！",
      },
      biggerIdea: {
        summary: "Every edit in Vim goes onto an Undo stack. Pressing u rewinds time cleanly, so it's always safe to experiment!",
        formula: "u = pop previous buffer snapshot",
        note: "Try deleting a letter with x, tapping u to bring it back, then fixing the real bug.",
      },
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const words = ["apple", "melon", "grape", "peach", "berry", "mango", "lemon", "plum"];
          const target = idx === 0 ? "apple" : rng.pick(words);
          const bug = idx === 0 ? "z" : rng.pick(["z", "q", "x", "w"]);
          const pos = idx === 0 ? 3 : rng.int(1, target.length - 1);
          const broken = target.slice(0, pos) + bug + target.slice(pos);
          const seq = [...Array(pos).fill("l"), "x"];
          return {
            key: `undou-${target}-${bug}-${pos}`,
            stageLabel: idx === 0 ? "Safe Undo" : `Undo #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [broken],
            targetLines: [target],
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["h", "l", "x", "u"],
            goalLabel: `Clean "${broken}" → "${target}"`,
          };
        }),
    },
  ];

  window.BabyVimUnit1Chapters = unit1Chapters;

  const units = [
    {
      id: "u1-cursor-adventure",
      level: "3-6",
      course: "Cursor Adventures & Gentle Modal Edits",
      title: "Unit 1 · Cursor Pond, Modes & First Edits",
      shortTitle: "Unit 1 · Cursor",
      icon: "🐸",
      script: "units/u1-cursor-adventure.js",
      chapters: unit1Chapters.map((c) => ({
        id: c.id,
        tier: c.tier,
        title: c.title,
        icon: c.icon,
        prompt: c.prompt,
        formula: c.biggerIdea.formula,
      })),
    },
    {
      id: "u2-modal-editing",
      level: "7-12",
      course: "Counts, Line Jumps & Character Snipers",
      title: "Unit 2 · Counts, gg/G, f/t & Line Inserts",
      shortTitle: "Unit 2 · Motions",
      icon: "🎯",
      script: "units/u2-modal-editing.js",
      chapters: [
        { id: "vim-word-end-e", tier: "7-12", title: "Word Endings with e", icon: "🔚", prompt: "Jump straight to the last letter of any word using e!", formula: "e → end of word" },
        { id: "vim-first-nonblank", tier: "7-12", title: "First Non-Blank ^", icon: "📐", prompt: "Skip leading spaces with ^ to land right on the code!", formula: "^ → first non-whitespace col" },
        { id: "vim-file-gg-G", tier: "7-12", title: "Top gg & Bottom G", icon: "↕️", prompt: "Teleport to the first line with gg or the last line with G!", formula: "gg → line 1  |  G → last line" },
        { id: "vim-numeric-counts", tier: "7-12", title: "Count Multipliers (3w, 4l)", icon: "🔢", prompt: "Prefix any motion with a number (3w, 2j, 4l) to multiply the hop!", formula: "N + motion = repeat motion N×" },
        { id: "vim-line-IA-O", tier: "7-12", title: "Line Starts I & Ends A", icon: "⚡", prompt: "Jump + Insert in one stroke using I (front) or A (end)!", formula: "I ≡ ^i   |   A ≡ $a" },
        { id: "vim-replace-r", tier: "7-12", title: "Single-Char Fix r<ch>", icon: "🩹", prompt: "Swap one typo letter with r<ch> without ever leaving Normal mode!", formula: "r + ch → replace 1 char in place" },
        { id: "vim-find-char-f", tier: "7-12", title: "Character Sniper f<ch>", icon: "🎯", prompt: "Snipe straight onto a target letter on the line with f<ch> and ;!", formula: "f<ch> → land on <ch>  |  ; → repeat" },
        { id: "vim-till-char-t", tier: "7-12", title: "Till-Char t<ch> & X", icon: "✂️", prompt: "Stop right before a character with t<ch> or trim backward with X!", formula: "t<ch> → 1 cell before <ch>" },
      ],
    },
    {
      id: "u3-operators-motions",
      level: "hs",
      course: "Operator + Motion Grammar & Register Copy/Paste",
      title: "Unit 3 · Operators (d, c, y), Paste & Line Join",
      shortTitle: "Unit 3 · Operators",
      icon: "⚙️",
      script: "units/u3-operators-motions.js",
      chapters: [
        { id: "vim-dd-delete-line", tier: "hs", title: "Delete Lines with dd", icon: "🗑️", prompt: "Remove whole noisy lines cleanly in two taps with dd!", formula: "dd = delete current line (→ register)" },
        { id: "vim-dw-db-de", tier: "hs", title: "Word Surgery dw / db / de", icon: "🔪", prompt: "Combine d + word motions (dw, db, de) to delete whole words!", formula: "d + w/b/e = delete word span" },
        { id: "vim-d-dollar-D", tier: "hs", title: "Trim to Line End d$ / D", icon: "✂️", prompt: "Chop off trailing comments or junk from cursor to end with d$ or D!", formula: "D ≡ d$ (delete to EOL)" },
        { id: "vim-cw-change-word", tier: "hs", title: "Change Word cw & c$", icon: "🔄", prompt: "Delete a word AND enter Insert mode in one fluent motion with cw!", formula: "c + motion = delete + Insert" },
        { id: "vim-yy-p-yank", tier: "hs", title: "Yank yy & Paste p / P", icon: "📋", prompt: "Copy a line with yy and paste it below (p) or above (P)!", formula: "yy → register  |  p/P → paste" },
        { id: "vim-join-lines-J", tier: "hs", title: "Join Lines with J", icon: "🔗", prompt: "Pull the next line onto the current line cleanly with J!", formula: "J : line[r] + ' ' + trimLeft(line[r+1])" },
        { id: "vim-counted-3dd", tier: "hs", title: "Counted Deletes 3dd / 2dw", icon: "📦", prompt: "Combine counts and operators (2dd, 3dw) to clear blocks fast!", formula: "N + dd = delete N lines" },
        { id: "vim-tilde-case", tier: "hs", title: "Case Flip ~ & Swap", icon: "🔠", prompt: "Flip lowercase ↔ uppercase instantly using ~ (with optional count)!", formula: "N~ flips N chars' case" },
      ],
    },
    {
      id: "u4-text-objects",
      level: "ug",
      course: "Text Objects (i/a) & Structural Delimiters",
      title: "Unit 4 · Text Objects (ciw, di\", ci() & Brackets",
      shortTitle: "Unit 4 · Objects",
      icon: "🧱",
      script: "units/u4-text-objects.js",
      chapters: [
        { id: "vim-ciw-inner-word", tier: "ug", title: "Change Inner Word ciw", icon: "✨", prompt: "Rewrite the whole word under the cursor from ANY letter inside it with ciw!", formula: "ciw = change inner word" },
        { id: "vim-diw-daw", tier: "ug", title: "Inner diw vs Around daw", icon: "📏", prompt: "Use daw to delete a word plus its trailing space cleanly!", formula: "diw (word)  vs  daw (word + space)" },
        { id: "vim-ci-quotes", tier: "ug", title: "Change Inside Quotes ci\"", icon: "💬", prompt: "Replace string contents cleanly with ci\" without touching the quotes!", formula: "ci\" = change inside \"…\"" },
        { id: "vim-di-quotes", tier: "ug", title: "Delete Around Quotes da\"", icon: "🧹", prompt: "Clear quote contents (di\") or strip the entire quoted literal (da\")!", formula: "di\" vs da\"" },
        { id: "vim-ci-parens", tier: "ug", title: "Change Inside Parens ci(", icon: "🔵", prompt: "Swap function arguments in place using ci( from anywhere inside!", formula: "ci( = change inside (…)" },
        { id: "vim-di-brackets", tier: "ug", title: "Array Brackets ci[ & di[", icon: "🧰", prompt: "Edit list literals inside [...] using ci[ and di[!", formula: "ci[ / di[ = inside […]" },
        { id: "vim-yiw-paste", tier: "ug", title: "Yank Word yiw & Paste", icon: "📋", prompt: "Copy a whole identifier with yiw and paste it into a target slot!", formula: "yiw + motion + p" },
        { id: "vim-match-percent", tier: "ug", title: "Bracket Jump % & ci{", icon: "🔀", prompt: "Hop across matching () / {} pairs with % and edit brace bodies with ci{!", formula: "% jumps matching delimiter" },
      ],
    },
    {
      id: "u5-dot-repeat-visual",
      level: "ms",
      course: "Dot-Repeat (.), Visual Selection & Indentation",
      title: "Unit 5 · Dot-Repeat (.), Visual Mode & Blocks",
      shortTitle: "Unit 5 · Visual & .",
      icon: "🎨",
      script: "units/u5-dot-repeat-visual.js",
      chapters: [
        { id: "vim-dot-x-dd", tier: "ms", title: "Dot-Repeat (.) Magic", icon: "🔁", prompt: "Perform one edit, move, and tap . to replay the exact edit!", formula: ". replays last atomic edit" },
        { id: "vim-dot-ciw", tier: "ms", title: "Dot-Repeat with ciw", icon: "⚡", prompt: "Rename one identifier with ciw, hop to the next, and tap .!", formula: "ciw<new>Esc  +  j  +  ." },
        { id: "vim-visual-char-v", tier: "ms", title: "Visual Highlight v + d/c", icon: "🎨", prompt: "Enter Visual mode with v, stretch your selection, and cut with d or c!", formula: "v + motion + d/c/y" },
        { id: "vim-visual-line-V", tier: "ms", title: "Linewise Visual V", icon: "📏", prompt: "Select whole line blocks with V + j and delete or yank them together!", formula: "V + j + d/y" },
        { id: "vim-indent-shift", tier: "ms", title: "Block Indent >> & <<", icon: "⇥", prompt: "Indent or outdent code blocks cleanly with >>, <<, and V!", formula: ">> indent  |  << outdent" },
        { id: "vim-visual-tilde", tier: "ms", title: "Visual Case Toggle v~", icon: "🔠", prompt: "Highlight a phrase in Visual mode and flip its case with ~!", formula: "v + motion + ~" },
        { id: "vim-dot-append", tier: "ms", title: "Append-Repeat A; + .", icon: "📌", prompt: "Add a semicolon or tag at line end with A, then repeat down lines with j .!", formula: "A;Esc  →  j  →  ." },
        { id: "vim-dot-dw-list", tier: "ms", title: "Prune Columns with dw + .", icon: "🧹", prompt: "Clean repeated leading tokens across rows with dw and .!", formula: "dw + j + ." },
      ],
    },
    {
      id: "u6-search-ex-refactor",
      level: "ms",
      course: "Search (/), Backward Motions & Ex Substitutions",
      title: "Unit 6 · Search (/), n/N & Ex :%s Substitutions",
      shortTitle: "Unit 6 · Search & :",
      icon: "🔍",
      script: "units/u6-search-ex-refactor.js",
      chapters: [
        { id: "vim-search-forward", tier: "ms", title: "Search /pattern + n", icon: "🔍", prompt: "Jump directly to a matching token across lines with /pattern and n!", formula: "/pattern⏎  |  n = next match" },
        { id: "vim-search-backward", tier: "ms", title: "Search + Edit (/ + ciw)", icon: "🎯", prompt: "Find a target word with / and swap it immediately using ciw!", formula: "/word⏎  →  ciw<new>Esc" },
        { id: "vim-ex-global-sub", tier: "ms", title: "Global :%s/a/b/g", icon: "🌐", prompt: "Refactor every occurrence across all lines in one Ex command!", formula: ":%s/old/new/g⏎" },
        { id: "vim-ex-first-sub", tier: "ms", title: "Line-First :%s/a/b/", icon: "1️⃣", prompt: "Replace only the first match on each line using :%s/old/new/!", formula: ":%s/old/new/⏎ (no /g)" },
        { id: "vim-ex-line-sub", tier: "ms", title: "Current-Line :s/a/b/g", icon: "📍", prompt: "Substitute only on the active line with :s/old/new/g!", formula: ":s/old/new/g⏎" },
        { id: "vim-ex-goto-delete", tier: "ms", title: "Ex Line Jump :<n> & :d", icon: "🚀", prompt: "Jump to line N with :<n> and run :d to delete lines via Ex!", formula: ":N⏎  |  :d⏎" },
        { id: "vim-para-braces", tier: "ms", title: "Paragraph Hops { & }", icon: "¶", prompt: "Leap across blank-line paragraphs with } and { in single strokes!", formula: "} next para  |  { prev para" },
        { id: "vim-backward-find", tier: "ms", title: "Backward Find F<ch> / T<ch>", icon: "◀", prompt: "Scan leftward on a line with F<ch> and T<ch> to edit suffixes fast!", formula: "F<ch> / T<ch> (leftward)" },
      ],
    },
    {
      id: "u7-vim-golf-masters",
      level: "phd",
      course: "Vim-Golf Optimization & Minimal-Keystroke Proofs",
      title: "Unit 7 · Vim-Golf Masters & Stroke Compression",
      shortTitle: "Unit 7 · Masters",
      icon: "⛳",
      script: "units/u7-vim-golf-masters.js",
      chapters: [
        { id: "golf-find-vs-walk", tier: "phd", title: "Golf: df<ch> vs Stepping", icon: "⛳", prompt: "Delete up to a delimiter in 3 strokes using df<ch> or dt<ch>!", formula: "dt<ch> / df<ch> = 3 strokes" },
        { id: "golf-counted-x", tier: "phd", title: "Golf: Counted Ndd & Nx", icon: "🏆", prompt: "Beat par by compressing repeated deletes into counted chords (3x, 2dd)!", formula: "Nx / Ndd beats repeating x/dd" },
        { id: "golf-ci-delimiters", tier: "phd", title: "Golf: Delimiter Rewrite", icon: "💎", prompt: "Rewrite nested string/paren arguments in minimal strokes with ci\" / ci(!", formula: "ci\" / ci( skips navigation" },
        { id: "golf-join-collapse", tier: "phd", title: "Golf: Join & Collapse J", icon: "🗜️", prompt: "Collapse multi-line lists onto one clean line with J and .!", formula: "J + . collapses lines fast" },
        { id: "golf-dot-combo", tier: "phd", title: "Golf: Search + Dot Combo", icon: "⚡", prompt: "Pair / + ciw + n + . to refactor scattered tokens under par!", formula: "/pat⏎ → ciw → n → ." },
        { id: "golf-ex-vs-manual", tier: "phd", title: "Golf: One-Shot Ex :%s", icon: "🧠", prompt: "Recognize when :%s/a/b/g beats manual edits on multi-line buffers!", formula: ":%s beats manual when occurrences ≥ 3" },
        { id: "golf-visual-block-prune", tier: "phd", title: "Golf: Visual Range Cut", icon: "🎨", prompt: "Prune multi-line spans with V + G + d or V + j + d!", formula: "VG d clears tail block in 3 keys" },
        { id: "golf-multi-line-boss", tier: "phd", title: "Golf: Multi-Step Boss Hole", icon: "👑", prompt: "Chain motions, text objects, and dot-repeat to score Eagle or Par!", formula: "Combine f/c/./J for minimum strokes" },
      ],
    },
    {
      id: "u8-extra-vim-golf",
      level: "phd",
      course: "Extra Material · Championship Vim-Golf Holes",
      title: "Unit 8 · Extra Material: Vim-Golf Championship",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-extra-vim-golf.js",
      chapters: [
        { id: "golf-extra-pond-maze", tier: "3-6", isExtra: true, title: "Extra: Pond Hop Relay", icon: "🐸", prompt: "Use w, b, j, and k to hop across the multi-line pond in minimal strokes!", formula: "j/k + w/b" },
        { id: "golf-extra-spellcheck", tier: "7-12", isExtra: true, title: "Extra: Typo Zap Relay", icon: "🩹", prompt: "Mix f<ch> jumps with r<ch> and x to fix two typos on one line!", formula: "f<ch> + r/x" },
        { id: "golf-extra-swap-lines", tier: "hs", isExtra: true, title: "Extra: Line Swap ddp", icon: "🔀", prompt: "Swap two out-of-order lines in 3 keystrokes with dd followed by p!", formula: "ddp swaps two adjacent lines" },
        { id: "golf-extra-csv-clean", tier: "ug", isExtra: true, title: "Extra: Quoted Field Swap", icon: "📊", prompt: "Jump inside quotes and update a CSV/JSON field with ci\"!", formula: "f\" + ci\"" },
        { id: "golf-extra-bullet-list", tier: "ms", isExtra: true, title: "Extra: Prefix Every Line", icon: "📝", prompt: "Turn plain words into a bulleted list with I- ␣Esc and j .!", formula: "I- ␣Esc + j + ." },
        { id: "golf-extra-indent-fix", tier: "ms", isExtra: true, title: "Extra: Re-Indent Block", icon: "⇥", prompt: "Align a multi-line function block cleanly with V + j + >!", formula: "Vj> indents 2 lines" },
        { id: "golf-extra-ex-cleanup", tier: "phd", isExtra: true, title: "Extra: Ex Batch Refactor", icon: "🌐", prompt: "Clean up noisy variable names across a whole snippet with :%s/a/b/g!", formula: ":%s/old/new/g" },
        { id: "golf-extra-grand-par", tier: "phd", isExtra: true, title: "Extra: Grand Master Hole", icon: "🏆", prompt: "Combine dt, ci(, and . to beat the Grand Master Vim-Golf par!", formula: "dt + ci( + ." },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "vim",
    title: "Vim Quest & Golf",
    icon: "🐸",
    subtitle: "64 interactive Vim & Vim-Golf labs from frog hops to keystroke masters",
    help: "Hop with hjkl, combine verbs and motions (dw, ci\"), replay edits with dot (.), and beat Vim-Golf par from ages 3 to PhD.",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
