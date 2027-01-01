/* Code Studio — 64 interactive chapters across 8 units (Scratch Blocks, Python & Lisp/Racket). */
(() => {
  const S = window.StemStudio;
  const Blocks = window.CodingBlocksSim;
  const Py = window.CodingPythonSim;
  const Lisp = window.CodingLispSim;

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
      `<text x="14" y="21" font-size="11" font-weight="800" fill="var(--ink, #19221f)">${esc(clip(title, 28))}</text>` +
      `<text x="266" y="21" text-anchor="end" font-size="9.5" font-weight="800" fill="var(--muted, #46544f)">${esc(clip(badge, 18))}</text>`
    );
  }

  function buildExplanation({ mode = "scratch", title, paragraphs, formula, note, flowSteps = [], example = "", result = "", comic = null }) {
    const safeTitle = clip(title, 28);
    const fLine = clip(formula || title, 34);
    const s0 = clip(flowSteps[0] || "Input", 14);
    const s1 = clip(flowSteps[1] || "Transform", 14);
    const s2 = clip(flowSteps[2] || "Output", 14);

    let pages;
    if (comic && Array.isArray(comic.pages) && comic.pages.length) {
      pages = comic.pages;
    } else if (mode === "python") {
      pages = [
        {
          title: "Page 1 · Python Line Cursor & Variable Boxes",
          panels: [
            {
              title: "Step-by-Step Line Execution",
              caption: `${safeTitle} runs one indented line at a time while updating named memory boxes.`,
              svgHtml: svgWrap(
                svgFrame(safeTitle, "Python Trace") +
                  `<rect x="16" y="34" width="128" height="72" rx="9" fill="var(--surface-low, #f4efe4)" stroke="var(--line-strong, #cfc4af)"/>` +
                  `<rect x="22" y="42" width="116" height="18" rx="5" fill="var(--yellow-soft, #fde9c6)" stroke="var(--yellow, #d97706)"/>` +
                  `<text x="28" y="55" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">▶ ${esc(s0)}</text>` +
                  `<text x="28" y="75" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">   ${esc(s1)}</text>` +
                  `<text x="28" y="95" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">   ${esc(s2)}</text>` +
                  `<rect x="158" y="34" width="106" height="72" rx="9" fill="var(--violet-soft, #ede6fe)" stroke="var(--violet, #6d28d9)"/>` +
                  `<text x="211" y="54" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--violet, #6d28d9)">Memory Watch</text>` +
                  `<rect x="172" y="64" width="78" height="30" rx="7" fill="var(--surface, #fff)" stroke="var(--violet, #6d28d9)"/>` +
                  `<text x="211" y="83" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">${esc(clip(result || "val", 12))}</text>` +
                  `<text x="140" y="132" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--accent, #0f6e56)">${esc(fLine)}</text>`,
                `${safeTitle} Python execution trace`,
              ),
            },
            {
              title: "State Transformation",
              caption: note || "Each assignment binds a fresh value without changing earlier snapshots.",
              svgHtml: svgWrap(
                svgFrame("Before → After", "State") +
                  `<rect x="20" y="48" width="96" height="50" rx="10" fill="var(--sky-soft, #d9effd)" stroke="var(--sky, #0284c7)"/>` +
                  `<text x="68" y="77" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">${esc(clip(example || s0, 14))}</text>` +
                  `<line x1="120" y1="73" x2="158" y2="73" stroke="var(--accent, #0f6e56)" stroke-width="3"/>` +
                  `<polygon points="164,73 155,68 155,78" fill="var(--accent, #0f6e56)"/>` +
                  `<rect x="166" y="48" width="94" height="50" rx="10" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)"/>` +
                  `<text x="213" y="77" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">${esc(clip(result || s2, 14))}</text>` +
                  `<text x="140" y="128" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Indentation groups loop &amp; branch bodies</text>`,
                `${safeTitle} state transition`,
              ),
            },
          ],
        },
        {
          title: "Page 2 · Invariant & Edge Cases",
          panels: [
            {
              title: "Formal Rule",
              caption: paragraphs[1] || note || "Verify base cases, loop bounds, and zero-indexed boundaries.",
              svgHtml: svgWrap(
                svgFrame("Python Rule", safeTitle) +
                  `<rect x="20" y="44" width="240" height="44" rx="10" fill="var(--soft, #dcf2ea)" stroke="var(--accent, #0f6e56)"/>` +
                  `<text x="140" y="70" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">${esc(fLine)}</text>` +
                  `<text x="140" y="118" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Check empty lists, 0 iterations &amp; boundary indices</text>`,
                `${safeTitle} Python rule`,
              ),
            },
            {
              title: "Chips ↔ Code Bridge",
              caption: "Visual chips map 1-to-1 to valid Python lines—zero hidden magic!",
              svgHtml: svgWrap(
                svgFrame("Dual Representation", "Chips ↔ Text") +
                  `<rect x="20" y="46" width="106" height="48" rx="12" fill="var(--yellow-soft, #fde9c6)" stroke="var(--yellow, #d97706)"/>` +
                  `<text x="73" y="74" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">🧩 Snippet Chip</text>` +
                  `<text x="140" y="75" text-anchor="middle" font-size="14" font-weight="900" fill="var(--accent, #0f6e56)">⇄</text>` +
                  `<rect x="154" y="46" width="106" height="48" rx="12" fill="var(--sky-soft, #d9effd)" stroke="var(--sky, #0284c7)"/>` +
                  `<text x="207" y="74" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">⌨️ Python AST</text>` +
                  `<text x="140" y="124" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Safe AST stepper tracks every line</text>`,
                "Dual chips and Python AST",
              ),
            },
          ],
        },
      ];
    } else if (mode === "lisp") {
      pages = [
        {
          title: "Page 1 · Rainbow Parenthesis AST Bubbles",
          panels: [
            {
              title: "Nested Expression Tree",
              caption: `${safeTitle} builds a tree where the innermost bubble shrinks first into a single value.`,
              svgHtml: svgWrap(
                svgFrame(safeTitle, "AST Bubbles") +
                  `<rect x="24" y="34" width="232" height="78" rx="18" fill="var(--soft, #dcf2ea)" stroke="var(--accent, #0f6e56)" stroke-width="2"/>` +
                  `<text x="40" y="56" font-size="11" font-weight="900" fill="var(--accent, #0f6e56)">( ${esc(s0)}</text>` +
                  `<rect x="116" y="44" width="128" height="54" rx="14" fill="var(--yellow-soft, #fde9c6)" stroke="var(--yellow, #d97706)" stroke-width="2.2"/>` +
                  `<text x="180" y="70" text-anchor="middle" font-size="10.5" font-weight="900" fill="var(--ink, #19221f)">${esc(clip(example || s1, 16))}</text>` +
                  `<text x="180" y="88" text-anchor="middle" font-size="9" font-weight="800" fill="var(--muted, #46544f)">Innermost Redex</text>` +
                  `<text x="140" y="134" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">${esc(fLine)}</text>`,
                `${safeTitle} Lisp bubble reduction`,
              ),
            },
            {
              title: "Innermost Bubble Shrinks → Value",
              caption: note || "Applicative-order evaluation replaces the innermost redex with its result.",
              svgHtml: svgWrap(
                svgFrame("Redex Reduction", "Step-by-Step") +
                  `<rect x="18" y="46" width="104" height="48" rx="14" fill="var(--yellow-soft, #fde9c6)" stroke="var(--yellow, #d97706)" stroke-width="2"/>` +
                  `<text x="70" y="74" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">${esc(clip(example || s1, 14))}</text>` +
                  `<line x1="126" y1="70" x2="162" y2="70" stroke="var(--accent, #0f6e56)" stroke-width="3"/>` +
                  `<polygon points="168,70 159,65 159,75" fill="var(--accent, #0f6e56)"/>` +
                  `<rect x="170" y="46" width="90" height="48" rx="14" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)" stroke-width="2"/>` +
                  `<text x="215" y="74" text-anchor="middle" font-size="11.5" font-weight="900" fill="var(--ink, #19221f)">${esc(clip(result || s2, 12))}</text>` +
                  `<text x="140" y="126" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Outer bubble now receives a clean value!</text>`,
                `${safeTitle} redex collapse`,
              ),
            },
          ],
        },
        {
          title: "Page 2 · Prefix Notation & Pure Substitution",
          panels: [
            {
              title: "Prefix Tree vs Infix",
              caption: "Putting the operator first eliminates precedence ambiguity—every pair of parentheses is one tree node.",
              svgHtml: svgWrap(
                svgFrame("Prefix AST Rule", "Zero Ambiguity") +
                  `<rect x="20" y="44" width="240" height="44" rx="10" fill="var(--sky-soft, #d9effd)" stroke="var(--sky, #0284c7)"/>` +
                  `<text x="140" y="70" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">${esc(fLine)}</text>` +
                  `<text x="140" y="118" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">(op arg₁ arg₂ …) applies op to reduced args</text>`,
                "Lisp prefix rule",
              ),
            },
            {
              title: "Substitution Model",
              caption: "Calling a lambda substitutes argument values directly into the body without mutating memory.",
              svgHtml: svgWrap(
                svgFrame("β-Reduction", "((λ (x) body) v)") +
                  `<circle cx="76" cy="74" r="24" fill="var(--violet-soft, #ede6fe)" stroke="var(--violet, #6d28d9)" stroke-width="2"/>` +
                  `<text x="76" y="78" text-anchor="middle" font-size="11" font-weight="800" fill="var(--ink, #19221f)">λ x</text>` +
                  `<line x1="104" y1="74" x2="170" y2="74" stroke="var(--accent, #0f6e56)" stroke-width="2.5"/>` +
                  `<rect x="174" y="50" width="84" height="48" rx="12" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)"/>` +
                  `<text x="216" y="78" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">body[x:=v]</text>` +
                  `<text x="140" y="128" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Pure evaluation yields identical results everywhere</text>`,
                "Lambda substitution",
              ),
            },
          ],
        },
      ];
    } else {
      pages = [
        {
          title: "Page 1 · Scratch Control Flow & Snap Blocks",
          panels: [
            {
              title: "Snap Sequence & Control",
              caption: `${safeTitle} snaps motion, loops, and sensors top-to-bottom to guide the sprite.`,
              svgHtml: svgWrap(
                svgFrame(safeTitle, "Snap Flow") +
                  [
                    [26, s0, "var(--sky-soft, #d9effd)", "var(--sky, #0284c7)"],
                    [104, s1, "var(--yellow-soft, #fde9c6)", "var(--yellow, #d97706)"],
                    [182, s2, "var(--success-soft, #d4f3e0)", "var(--success, #15803d)"],
                  ]
                    .map(
                      ([x, txt, bg, st], idx) =>
                        (idx > 0 ? `<line x1="${x - 10}" y1="74" x2="${x}" y2="74" stroke="var(--ink, #19221f)" stroke-width="2.2"/>` : "") +
                        `<rect x="${x}" y="48" width="68" height="52" rx="11" fill="${bg}" stroke="${st}" stroke-width="2"/>` +
                        `<text x="${x + 34}" y="78" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">${esc(clip(txt, 10))}</text>`,
                    )
                    .join("") +
                  `<text x="140" y="130" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--accent, #0f6e56)">${esc(fLine)}</text>`,
                `${safeTitle} snap block flow`,
              ),
            },
            {
              title: "Loop & Sensor Folding",
              caption: note || "Control blocks fold repeated steps into compact reusable patterns.",
              svgHtml: svgWrap(
                svgFrame("Control Wrapper", "Loop / Branch") +
                  `<rect x="34" y="38" width="212" height="78" rx="14" fill="var(--yellow-soft, #fde9c6)" stroke="var(--yellow, #d97706)" stroke-width="2"/>` +
                  `<text x="50" y="57" font-size="10" font-weight="900" fill="var(--ink, #19221f)">🔁 Repeat / Check</text>` +
                  `<rect x="64" y="66" width="166" height="36" rx="10" fill="var(--sky-soft, #d9effd)" stroke="var(--sky, #0284c7)"/>` +
                  `<text x="147" y="88" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">${esc(clip(s1, 18))}</text>` +
                  `<text x="140" y="134" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Inner blocks run inside each cycle</text>`,
                "Nested Scratch C-block loop",
              ),
            },
          ],
        },
        {
          title: "Page 2 · State Invariant & Reusability",
          panels: [
            {
              title: "Pattern Rule",
              caption: paragraphs[1] || "Spotting repeated geometry or path motifs cuts block count dramatically.",
              svgHtml: svgWrap(
                svgFrame("Abstraction Rule", safeTitle) +
                  `<rect x="20" y="44" width="240" height="44" rx="10" fill="var(--soft, #dcf2ea)" stroke="var(--accent, #0f6e56)"/>` +
                  `<text x="140" y="70" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">${esc(fLine)}</text>` +
                  `<text x="140" y="118" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">One pattern generalizes across 50 levels</text>`,
                `${safeTitle} abstraction`,
              ),
            },
            {
              title: "From Blocks to Python & Lisp",
              caption: "A Scratch Repeat block corresponds directly to Python 'for' and Lisp 'map'/recursion!",
              svgHtml: svgWrap(
                svgFrame("3-Language Correspondence", "Blocks · Python · Lisp") +
                  `<rect x="18" y="46" width="74" height="50" rx="10" fill="var(--yellow-soft, #fde9c6)" stroke="var(--yellow, #d97706)"/>` +
                  `<text x="55" y="75" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">Repeat N</text>` +
                  `<rect x="103" y="46" width="74" height="50" rx="10" fill="var(--sky-soft, #d9effd)" stroke="var(--sky, #0284c7)"/>` +
                  `<text x="140" y="75" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">for range</text>` +
                  `<rect x="188" y="46" width="74" height="50" rx="10" fill="var(--violet-soft, #ede6fe)" stroke="var(--violet, #6d28d9)"/>` +
                  `<text x="225" y="75" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">(lambda)</text>` +
                  `<text x="140" y="124" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Same idea in three notations</text>`,
                "Three-language correspondence",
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
              `Start with ${example || s0}, trace through ${s1}, and verify the final result ${result || s2}.`,
            ...(formula ? { formula } : {}),
          },
          {
            heading: "3. Formal Rule, Notation & Edge Cases",
            body: (formula ? `Rule: ${formula}. ` : "") + (note || "Test boundary inputs like 0, empty lists, or wall edges."),
          },
          {
            heading: "4. Real-World Application & Common Pitfalls",
            body: "Software engineers switch seamlessly between visual logic, imperative Python scripts, and functional Lisp/Racket trees. Common pitfall: off-by-one loop bounds or missing base cases.",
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

  window.BabyCodingKit = {
    Blocks,
    Py,
    Lisp,
    buildExplanation,
    svgWrap,
    svgFrame,
    esc,
    clip,
    tierLabel,
  };

  // =========================================================================
  // UNIT 1 (Ages 3–6): Scratch Motion, Loops, Sensors & Helper Blocks
  // =========================================================================
  const unit1Chapters = [
    {
      id: "scratch-step-fox",
      tier: "3-6",
      icon: "🦊",
      title: "Fox's Garden Path",
      prompt: "Snap Forward and Turn blocks so Fox reaches the finish flag!",
      speech: {
        en: "Snap Forward and Turn blocks to guide Fox across the sunny garden to the flag!",
        fr: "Emboîte les blocs Avancer et Tourner pour guider Renard jusqu'au drapeau !",
        zh: "把前进和转弯积木拼在一起，带小狐狸穿过花园到达终点旗帜！",
        yue: "將前進同轉彎積木砌埋一齊，帶狐狸仔行過花園去到終點旗仔！",
      },
      biggerIdea: {
        summary: "A computer follows your snap blocks one by one from top to bottom—just like stepping stones across a garden!",
        formula: "Program = [Step₁, Step₂, Step₃, …]",
        note: "Changing the order of two blocks changes where Fox ends up.",
      },
      mount: (ctx) =>
        Blocks.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              sprite: "🦊",
              stageLabel: "Garden Walk",
              tierLabel: tierLabel(idx),
              cols: 5,
              rows: 5,
              start: [0, 2],
              startDir: 0,
              goal: [3, 2],
              walls: [[1, 0], [3, 4]],
              gems: [[2, 2]],
              palette: ["forward", "right", "left", "say"],
              starter: [{ type: "forward" }, { type: "forward" }],
              goalLabel: "Reach 🏁 (3,2)",
              hint: "Snap one more 👣 Forward block and tap ▶ Run!",
            };
          }
          const cols = rng.int(5, 7);
          const rows = rng.int(5, 6);
          const sx = rng.int(0, 1);
          const sy = rng.int(0, rows - 1);
          const gx = rng.int(sx + 2, cols - 1);
          const gy = idx < 15 ? sy : rng.int(0, rows - 1);
          const wx = rng.int(0, cols - 1);
          const wy = sy === 0 ? rows - 1 : 0;
          const gemX = rng.int(sx + 1, gx);
          const gemY = sy;
          const sig = `fox-${cols}x${rows}-${sx},${sy}->${gx},${gy}-w${wx},${wy}-g${gemX},${gemY}`;
          return {
            key: sig,
            sprite: "🦊",
            stageLabel: `Garden #${idx + 1}`,
            tierLabel: tierLabel(idx),
            cols,
            rows,
            start: [sx, sy],
            startDir: 0,
            goal: [gx, gy],
            walls: [[wx, wy]],
            gems: [[gemX, gemY]],
            palette: ["forward", "right", "left", "say"],
            starter: [{ type: "forward" }],
            goalLabel: `Reach 🏁 (${gx + 1},${gy + 1})`,
          };
        }),
    },
    {
      id: "scratch-gem-hunt",
      tier: "3-6",
      icon: "💎",
      title: "Berry & Gem Hunt",
      prompt: "Jump over puddles and turn corners to collect every sparkling gem before the flag!",
      speech: {
        en: "Use Jump and Turn blocks to hop over blue puddles and collect every gem!",
        fr: "Utilise les blocs Sauter et Tourner pour éviter les flaques et ramasser les gemmes !",
        zh: "用跳跃和转弯积木跳过蓝色水洼，收集每颗闪亮宝石！",
        yue: "用跳躍同轉彎積木跳過藍色水氹，收集晒每粒閃令令寶石！",
      },
      biggerIdea: {
        summary: "Jump moves two squares at once, letting Fox leap cleanly over puddles without getting wet paws!",
        formula: "Jump = +2 cells along facing direction",
        note: "Planning turns + jumps in order solves tricky obstacle paths.",
      },
      mount: (ctx) =>
        Blocks.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              sprite: "🦊",
              stageLabel: "Puddle Hop",
              tierLabel: tierLabel(idx),
              cols: 5,
              rows: 5,
              start: [0, 2],
              startDir: 0,
              goal: [4, 2],
              puddles: [[2, 2]],
              gems: [[1, 2], [3, 2]],
              palette: ["forward", "jump", "right", "left"],
              starter: [{ type: "forward" }, { type: "jump" }],
              goalLabel: "Get 2 💎 & 🏁",
              hint: "Fox starts with Forward + Jump! Add one more Forward to reach 🏁.",
            };
          }
          const cols = rng.int(5, 7);
          const rows = rng.int(5, 6);
          const sy = rng.int(0, rows - 1);
          const pudX = rng.int(1, cols - 3);
          const gx = rng.int(pudX + 2, cols - 1);
          const gy = idx < 20 ? sy : rng.int(0, rows - 1);
          const gems = [[pudX + 1, sy]];
          if (pudX > 1 || idx >= 15) gems.push([pudX - 1, sy]);
          const sig = `gem-${cols}x${rows}-${sy}-p${pudX}-${gx},${gy}-g${gems.length}`;
          return {
            key: sig,
            sprite: "🦊",
            stageLabel: `Gem Hunt #${idx + 1}`,
            tierLabel: tierLabel(idx),
            cols,
            rows,
            start: [0, sy],
            startDir: 0,
            goal: [gx, gy],
            puddles: [[pudX, sy]],
            gems,
            palette: ["forward", "jump", "right", "left"],
            starter: [{ type: "jump" }],
            goalLabel: `Collect ${gems.length} 💎 & 🏁`,
          };
        }),
    },
    {
      id: "scratch-repeat-loops",
      tier: "3-6",
      icon: "🔁",
      title: "Repeat Loop Magic",
      prompt: "Snap a Repeat block around Forward so Fox marches across the row with just two blocks!",
      speech: {
        en: "Put Forward inside a Repeat block so Fox marches across the row without repeating yourself!",
        fr: "Mets Avancer dans un bloc Répéter pour faire marcher Renard sans tout réécrire !",
        zh: "把前进放进重复积木里，只用两块积木就能让小狐狸走到终点！",
        yue: "將前進放落重複積木入面，淨係用兩塊積木就帶狐狸仔行到終點！",
      },
      biggerIdea: {
        summary: "Loops let one short Repeat block do the work of many identical blocks—cleaner, shorter, and easier to change!",
        formula: "Repeat(N) { A }  ≡  A; A; … (N times)",
        note: "Adjust N with + and − right inside the Repeat block.",
      },
      mount: (ctx) =>
        Blocks.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              sprite: "🦊",
              stageLabel: "Loop Walk",
              tierLabel: tierLabel(idx),
              cols: 6,
              rows: 5,
              start: [0, 2],
              startDir: 0,
              goal: [4, 2],
              gems: [[2, 2], [3, 2]],
              palette: ["repeat", "forward", "right", "left"],
              defaultRepeat: 4,
              requireRepeat: true,
              starter: [{ type: "repeat", count: 3, children: [{ type: "forward" }] }],
              goalLabel: "Use 🔁 to reach 🏁",
              hint: "Tap + on Repeat 3× to make it Repeat 4×, then tap ▶ Run!",
            };
          }
          const cols = rng.int(6, 8);
          const rows = rng.int(5, 7);
          const dir = rng.pick([0, 1, 2, 3]);
          const dist = rng.int(2, Math.min(cols, rows) - 1);
          const sx = dir === 0 ? rng.int(0, cols - 1 - dist) : dir === 2 ? rng.int(dist, cols - 1) : rng.int(0, cols - 1);
          const sy = dir === 1 ? rng.int(0, rows - 1 - dist) : dir === 3 ? rng.int(dist, rows - 1) : rng.int(0, rows - 1);
          const dx = dir === 0 ? 1 : dir === 2 ? -1 : 0;
          const dy = dir === 1 ? 1 : dir === 3 ? -1 : 0;
          const gx = sx + dx * dist;
          const gy = sy + dy * dist;
          const gemOffset = rng.int(1, dist - 1);
          const gems = [[sx + dx * gemOffset, sy + dy * gemOffset]];
          const sig = `rep-${cols}x${rows}-d${dir}-${sx},${sy}->${gx},${gy}-g${gemOffset}`;
          return {
            key: sig,
            sprite: "🦊",
            stageLabel: `Loop #${idx + 1}`,
            tierLabel: tierLabel(idx),
            cols,
            rows,
            start: [sx, sy],
            startDir: dir,
            goal: [gx, gy],
            gems,
            palette: ["repeat", "forward", "right", "left"],
            defaultRepeat: dist,
            requireRepeat: true,
            starter: [{ type: "repeat", count: Math.max(1, dist - 1), children: [{ type: "forward" }] }],
            goalLabel: `Repeat ${dist}× to 🏁`,
          };
        }),
    },
    {
      id: "scratch-say-sound",
      tier: "3-6",
      icon: "💬",
      title: "Talking Sprite Show",
      prompt: "Make Fox hop onto the stage, say a cheerful greeting, and reach the star flag!",
      speech: {
        en: "Combine Forward, Jump, and Say blocks to put on a cheerful talking sprite show!",
        fr: "Combine Avancer, Sauter et Dire pour créer un joyeux spectacle animé !",
        zh: "把前进、跳跃和说话积木组合起来，表演一场快乐的小狐狸舞台秀！",
        yue: "將前進、跳躍同講嘢積木砌埋一齊，上演一場開心狐狸仔舞台騷！",
      },
      biggerIdea: {
        summary: "Programs don't only move characters—they also create speech bubbles, music, and story reactions!",
        formula: "Action + Output(Say) = Interactive Story",
        note: "Events and Say blocks bring Scratch animations to life.",
      },
      mount: (ctx) =>
        Blocks.mount(ctx, (idx, rng) => {
          const greets = ["Hello!", "Yay!", "Meow!", "Bonjour!", "你好!", "Go Fox!", "Hi!", "Bravo!", "Super!", "Hooray!"];
          if (idx === 0) {
            return {
              sprite: "🦊",
              stageLabel: "Sprite Stage",
              tierLabel: tierLabel(idx),
              cols: 5,
              rows: 5,
              start: [0, 2],
              startDir: 0,
              goal: [3, 2],
              gems: [[2, 2]],
              palette: ["forward", "say", "right", "left", "repeat"],
              sayDefault: "Hello!",
              requireSay: true,
              starter: [{ type: "say", text: "Hello!" }, { type: "forward" }, { type: "forward" }],
              goalLabel: "Say + Reach 🏁",
              hint: "Fox says Hello! Snap one more 👣 Forward to finish the show!",
            };
          }
          const cols = rng.int(5, 6);
          const rows = rng.int(5, 6);
          const sy = rng.int(0, rows - 1);
          const gx = rng.int(2, cols - 1);
          const gy = rng.int(0, rows - 1);
          const greeting = rng.pick(greets);
          const gemX = rng.int(1, gx);
          const sig = `say-${cols}x${rows}-${sy}->${gx},${gy}-g${gemX}-${greeting}`;
          return {
            key: sig,
            sprite: "🦊",
            stageLabel: `Show #${idx + 1}`,
            tierLabel: tierLabel(idx),
            cols,
            rows,
            start: [0, sy],
            startDir: 0,
            goal: [gx, gy],
            gems: [[gemX, sy]],
            palette: ["forward", "say", "right", "left", "repeat"],
            sayDefault: greeting,
            requireSay: true,
            starter: [{ type: "say", text: greeting }, { type: "forward" }],
            goalLabel: `Say "${greeting}" & 🏁`,
          };
        }),
    },
    {
      id: "scratch-maze-dash",
      tier: "3-6",
      icon: "🗺️",
      title: "Cozy Hedge Maze",
      prompt: "Steer carefully around brick hedge walls using Forward, Turn Right, and Turn Left!",
      speech: {
        en: "Steer around the hedge walls with Forward and Turn blocks to reach the finish flag!",
        fr: "Contourne les haies avec Avancer et Tourner pour atteindre le drapeau !",
        zh: "用前进和左右转弯积木绕开篱笆墙壁，顺利走到终点！",
        yue: "用前進同左右轉彎積木繞過圍牆，順利去到終點！",
      },
      biggerIdea: {
        summary: "Turning changes which way Fox faces without moving a square—you must Turn first, then Forward!",
        formula: "State = (x, y, heading ∈ {→, ↓, ←, ↑})",
        note: "Tracking your sprite's facing arrow prevents wrong turns.",
      },
      mount: (ctx) =>
        Blocks.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              sprite: "🦊",
              stageLabel: "Hedge Maze",
              tierLabel: tierLabel(idx),
              cols: 5,
              rows: 5,
              start: [0, 1],
              startDir: 0,
              goal: [3, 3],
              walls: [[3, 1], [1, 2], [2, 2], [1, 3]],
              gems: [[2, 1], [3, 2]],
              palette: ["forward", "right", "left", "repeat"],
              starter: [{ type: "forward" }, { type: "forward" }, { type: "right" }],
              goalLabel: "Navigate Maze to 🏁",
              hint: "Fox is turning down at column 3—add Forward, Forward to reach 🏁!",
            };
          }
          const cols = rng.int(5, 7);
          const rows = rng.int(5, 6);
          const sx = rng.int(0, 1);
          const sy = rng.int(0, 2);
          const turnCol = rng.int(sx + 1, cols - 2);
          const gy = rng.int(sy + 2, rows - 1);
          const wallA = [turnCol + 1, sy];
          const wallB = [Math.max(0, turnCol - 1), sy + 1];
          const gemY = rng.int(sy + 1, gy - 1);
          const sig = `maze-${cols}x${rows}-${sx},${sy}-t${turnCol}->${gy}-g${gemY}`;
          return {
            key: sig,
            sprite: "🦊",
            stageLabel: `Maze #${idx + 1}`,
            tierLabel: tierLabel(idx),
            cols,
            rows,
            start: [sx, sy],
            startDir: 0,
            goal: [turnCol, gy],
            walls: [wallA, wallB],
            gems: [[turnCol, gemY]],
            palette: ["forward", "right", "left", "repeat"],
            starter: [{ type: "repeat", count: turnCol - sx, children: [{ type: "forward" }] }, { type: "right" }],
            goalLabel: `Turn at col ${turnCol + 1} to 🏁`,
          };
        }),
    },
    {
      id: "scratch-square-turtle",
      tier: "3-6",
      icon: "🐢",
      title: "Turtle Shape Artist",
      prompt: "Snap Forward + Turn inside a Repeat loop to draw bright polygons with Turtle's pen!",
      speech: {
        en: "Put Forward and Turn inside Repeat to help Turtle draw squares, triangles, and hexagons!",
        fr: "Mets Avancer et Tourner dans Répéter pour que la Tortue dessine des polygones !",
        zh: "把前进和转弯放进重复积木里，让小乌龟画出正方形、三角形和六边形！",
        yue: "將前進同轉彎放落重複積木，等小烏龜畫出正方形、三角形同六邊形！",
      },
      biggerIdea: {
        summary: "To close any regular polygon, Turtle turns a full 360° circle divided evenly across its sides!",
        formula: "Total Turn = N × (360° / N) = 360°",
        note: "4 sides × 90° draws a square; 3 sides × 120° draws a triangle.",
      },
      mount: (ctx) =>
        Blocks.mount(ctx, (idx, rng) => {
          const shapes = [
            { name: "Square", sides: 4, deg: 90, len: 76 },
            { name: "Triangle", sides: 3, deg: 120, len: 88 },
            { name: "Pentagon", sides: 5, deg: 72, len: 64 },
            { name: "Hexagon", sides: 6, deg: 60, len: 54 },
            { name: "Heptagon", sides: 7, deg: 51, len: 46 },
            { name: "Octagon", sides: 8, deg: 45, len: 42 },
            { name: "Nonagon", sides: 9, deg: 40, len: 38 },
            { name: "Decagon", sides: 10, deg: 36, len: 34 },
          ];
          const spec = idx === 0 ? shapes[0] : rng.pick(shapes);
          const lenDelta = idx === 0 ? 0 : rng.int(-8, 12);
          const stepLen = Math.max(26, spec.len + lenDelta);
          const startAngle = idx === 0 ? 0 : rng.pick([0, 15, 30, 45, 60, 90]);
          const starterCount = idx === 0 ? 3 : Math.max(2, spec.sides - 1);
          const sig = `turtle-${spec.name}-${stepLen}-a${startAngle}`;
          return {
            key: sig,
            turtle: true,
            sprite: "🐢",
            stageLabel: `${spec.name} Art`,
            tierLabel: tierLabel(idx),
            turnDeg: spec.deg,
            startAngle,
            stepLen,
            minTrail: spec.sides + 1,
            minTurns: spec.sides,
            palette: ["repeat", "forward", "right", "left"],
            defaultRepeat: spec.sides,
            starter: [
              {
                type: "repeat",
                count: starterCount,
                children: [{ type: "forward" }, { type: "right", angle: spec.deg }],
              },
            ],
            goalLabel: `Draw ${spec.sides}-side ${spec.name}`,
            hint: `Set Repeat to ${spec.sides}× so Turtle closes all ${spec.sides} sides (${spec.deg}° turns)!`,
          };
        }),
    },
    {
      id: "scratch-if-gem",
      tier: "3-6",
      icon: "💎",
      title: "Smart Gem Detector",
      prompt: "Combine Repeat and If Gem so Fox clears uneven treasure trails!",
      speech: {
        en: "Put If Gem inside a Repeat loop so Fox only collects gems where they sparkle!",
        fr: "Mets Si Gemme dans Répéter pour que Renard ramasse chaque gemme brillante !",
        zh: "把“如果发现宝石”放进重复积木里，让小狐狸聪明地收集沿途宝石！",
        yue: "將「如果見到寶石」放落重複積木入面，等狐狸仔聰明收集寶石！",
      },
      biggerIdea: {
        summary: "A sensor check (If Gem) makes your script react to the world instead of following one blind path.",
        formula: "Repeat N { Forward; If Gem { Collect } }",
        note: "Sensors turn rigid scripts into smart helpers.",
      },
      mount: (ctx) =>
        Blocks.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              sprite: "🦊",
              stageLabel: "Gem Sensor",
              tierLabel: tierLabel(idx),
              cols: 5,
              rows: 5,
              start: [0, 2],
              startDir: 0,
              goal: [4, 2],
              gems: [[1, 2], [3, 2]],
              palette: ["repeat", "forward", "ifGem", "right", "left"],
              defaultRepeat: 4,
              starter: [{ type: "repeat", count: 3, children: [{ type: "forward" }, { type: "ifGem", children: [{ type: "say", text: "Gem!" }] }] }],
              goalLabel: "Get 2 💎 & 🏁",
              hint: "Increase Repeat from 3× to 4× so Fox walks all the way to 🏁!",
            };
          }
          const cols = rng.int(5, 8);
          const rows = rng.int(5, 6);
          const sy = rng.int(0, rows - 1);
          const gx = rng.int(3, cols - 1);
          const g1 = rng.int(1, gx - 2);
          const g2 = rng.int(g1 + 1, gx - 1);
          const gems = [[g1, sy], [g2, sy]];
          const sayTxt = rng.pick(["Gem!", "💎", "Found!", "Sparkle!"]);
          const sig = `ifgem-${cols}x${rows}-${sy}->${gx}-g${g1},${g2}-${sayTxt}`;
          return {
            key: sig,
            sprite: "🦊",
            stageLabel: `Gem Sensor #${idx + 1}`,
            tierLabel: tierLabel(idx),
            cols,
            rows,
            start: [0, sy],
            startDir: 0,
            goal: [gx, sy],
            gems,
            palette: ["repeat", "forward", "ifGem", "right", "left"],
            defaultRepeat: gx,
            starter: [{ type: "repeat", count: gx - 1, children: [{ type: "forward" }, { type: "ifGem", children: [{ type: "say", text: sayTxt }] }] }],
            goalLabel: `Sweep ${gx} steps to 🏁`,
          };
        }),
    },
    {
      id: "scratch-helper-fn",
      tier: "3-6",
      icon: "🧩",
      title: "Helper Block Macro",
      prompt: "Build a reusable Helper sequence and call it from Main to solve the zigzag path!",
      speech: {
        en: "Put repeated corner moves inside Helper, then call Helper twice from Main!",
        fr: "Mets les mouvements répétés dans Assistant, puis appelle Assistant depuis Principal !",
        zh: "把重复的拐弯动作放进辅助函数里，在主程序中调用它两次！",
        yue: "將重複嘅轉角動作放落輔助積木，再喺主程式度呼叫兩次！",
      },
      biggerIdea: {
        summary: "A Helper (function) bundles several blocks under one name so you can reuse the whole recipe anywhere!",
        formula: "Helper() = [Forward, Right, Forward, Left]",
        note: "Functions prevent copy-pasting and make big programs easy to read.",
      },
      mount: (ctx) =>
        Blocks.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              sprite: "🦊",
              stageLabel: "Helper Macro",
              tierLabel: tierLabel(idx),
              hasHelper: true,
              cols: 5,
              rows: 5,
              start: [0, 1],
              startDir: 0,
              goal: [2, 3],
              gems: [[1, 1], [1, 2], [2, 2]],
              palette: ["call", "forward", "right", "left", "repeat"],
              starter: [{ type: "call" }],
              starterHelper: [{ type: "forward" }, { type: "right" }, { type: "forward" }, { type: "left" }],
              goalLabel: "Call Helper twice",
              hint: "Helper already steps 1 right + 1 down! Snap one more 🧩 Helper into Main!",
            };
          }
          const cols = rng.int(5, 7);
          const rows = rng.int(5, 7);
          const steps = rng.int(2, 3);
          const sx = rng.int(0, cols - 1 - steps);
          const upMode = rng.int(0, 1) === 1;
          const sy = upMode ? rng.int(steps, rows - 1) : rng.int(0, rows - 1 - steps);
          const gy = upMode ? sy - steps : sy + steps;
          const gx = sx + steps;
          const helperSeq = upMode
            ? [{ type: "forward" }, { type: "left" }, { type: "forward" }, { type: "right" }]
            : [{ type: "forward" }, { type: "right" }, { type: "forward" }, { type: "left" }];
          const gems = [[sx + 1, sy]];
          if (steps >= 2) gems.push([sx + 1, upMode ? sy - 1 : sy + 1]);
          const sig = `helper-${cols}x${rows}-${sx},${sy}->${gx},${gy}-u${upMode ? 1 : 0}`;
          return {
            key: sig,
            sprite: "🦊",
            stageLabel: `Macro #${idx + 1}`,
            tierLabel: tierLabel(idx),
            hasHelper: true,
            cols,
            rows,
            start: [sx, sy],
            startDir: 0,
            goal: [gx, gy],
            gems,
            palette: ["call", "forward", "right", "left", "repeat"],
            starter: [{ type: "repeat", count: Math.max(1, steps - 1), children: [{ type: "call" }] }],
            starterHelper: helperSeq,
            goalLabel: `Zigzag ${steps}× to (${gx + 1},${gy + 1})`,
          };
        }),
    },
  ];

  window.BabyCodingUnit1Chapters = unit1Chapters;

  const units = [
    {
      id: "u1-scratch-motion",
      level: "3-6",
      course: "Scratch Motion, Loops & Helper Blocks",
      title: "Unit 1 · Scratch Motion, Loops & Gems",
      shortTitle: "Unit 1 · Scratch",
      icon: "🦊",
      script: "units/u1-scratch-motion.js",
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
      id: "u2-scratch-logic-loops",
      level: "7-12",
      course: "Scratch Logic, Python Bridge & Lisp Bubbles",
      title: "Unit 2 · Smart Loops, Python Bridge & Lisp Bubbles",
      shortTitle: "Unit 2 · Bridge",
      icon: "🧩",
      script: "units/u2-scratch-logic-loops.js",
      chapters: [
        { id: "scratch-nested-loops", tier: "7-12", title: "Nested Loop Grid", icon: "🔲", prompt: "Nest one Repeat block inside another to sweep corners and climb staircases!", formula: "Repeat R { Repeat C { step } }" },
        { id: "scratch-while-clear", tier: "7-12", title: "While Clear Explorer", icon: "🔄", prompt: "Use While Clear so Fox walks right up to any wall without bumping!", formula: "while is_clear(): move()" },
        { id: "py-first-steps", tier: "7-12", title: "Blocks Meet Python!", icon: "🐍", prompt: "Tap friendly Python chips move() and turn_right() to guide Snake to the flag!", formula: "move()  ⇄  👣 Forward" },
        { id: "py-repeat-range", tier: "7-12", title: "Python for i in range(n)", icon: "🔁", prompt: "Use range(n) loops in Python to walk squares and collect gems!", formula: "for i in range(n): move()" },
        { id: "py-variables-gems", tier: "7-12", title: "Python Variable Boxes", icon: "📦", prompt: "Create score and step boxes and watch them update live on each line!", formula: "gems = gems + 1" },
        { id: "py-turtle-polygons", tier: "7-12", title: "Python Turtle Polygons", icon: "🐢", prompt: "Draw polygons with Python forward() and right(angle) inside a for loop!", formula: "angle = 360 / sides" },
        { id: "py-print-story", tier: "7-12", title: "Python print() & Arithmetic", icon: "💬", prompt: "Compute expressions inside variables and display them in print() bubbles!", formula: "print(label, value)" },
        { id: "lisp-first-bubbles", tier: "7-12", title: "Rainbow Lisp Bubbles", icon: "🔵", prompt: "Watch nested rainbow bubbles shrink step by step—tap ▶ Reduce Step to pop the inner bubble first!", formula: "(+ 2 (* 3 4))  ⇒  14" },
      ],
    },
    {
      id: "u3-python-basics",
      level: "hs",
      course: "Python Control Flow & Lists",
      title: "Unit 3 · Conditionals, Functions, Lists & Debugging",
      shortTitle: "Unit 3 · Python",
      icon: "🐍",
      script: "units/u3-python-basics.js",
      chapters: [
        { id: "py-conditionals", tier: "hs", title: "if / elif / else Decisions", icon: "🔀", prompt: "Write multi-branch if/elif/else rules and test threshold values!", formula: "if x >= hi: … elif x >= mid: … else: …" },
        { id: "py-while-loops", tier: "hs", title: "while Loops & Halting Guards", icon: "⏳", prompt: "Loop while a condition holds—update the counter so the loop always halts!", formula: "while x < target: x += step" },
        { id: "py-functions-def", tier: "hs", title: "def Functions & Parameters", icon: "🧱", prompt: "Define reusable def functions with arguments and watch stack frames push/pop!", formula: "def step_k(k): for _ in range(k): move()" },
        { id: "py-return-values", tier: "hs", title: "Functions with return", icon: "📤", prompt: "Return computed results from functions instead of only printing them!", formula: "def area(w, h): return w * h" },
        { id: "py-list-basics", tier: "hs", title: "Python Lists & Indexing", icon: "📋", prompt: "Store collections in [a, b, c], read index [i], and append new items!", formula: "arr[0], arr[-1], len(arr)" },
        { id: "py-for-each-list", tier: "hs", title: "List Accumulators", icon: "➕", prompt: "Sweep through a Python list with for x in arr: to sum, count, or find max!", formula: "total = sum(x for x in arr)" },
        { id: "py-nested-grids", tier: "hs", title: "2D Nested Loops", icon: "🧮", prompt: "Trace nested row-and-column loops and count total inner iterations!", formula: "total = rows * cols" },
        { id: "py-debugging-trace", tier: "hs", title: "Step Debugger & Bug Hunt", icon: "🐞", prompt: "Step line-by-line to catch off-by-one bugs and fix the broken Python loop!", formula: "trace(line, vars) ⇒ locate bug" },
      ],
    },
    {
      id: "u4-python-structures",
      level: "ug",
      course: "Python Algorithms & Recursion",
      title: "Unit 4 · Recursion, Search, Sorting & Data Structures",
      shortTitle: "Unit 4 · Algos",
      icon: "🎓",
      script: "units/u4-python-structures.js",
      chapters: [
        { id: "py-recursion-trace", tier: "ug", title: "Recursion & Call Stack", icon: "🪆", prompt: "Watch recursive frames stack up and unwind as factorial(n) returns!", formula: "f(n) = n * f(n - 1),  f(0) = 1" },
        { id: "py-fibonacci-dp", tier: "ug", title: "Fibonacci & DP Lists", icon: "🌿", prompt: "Build Fibonacci numbers bottom-up inside a DP list in O(n) steps!", formula: "dp[i] = dp[i - 1] + dp[i - 2]" },
        { id: "py-binary-search", tier: "ug", title: "Binary Search Halving", icon: "🔍", prompt: "Halve lo..hi on a sorted Python list until mid hits the target!", formula: "mid = (lo + hi) // 2  |  O(log n)" },
        { id: "py-sorting-swaps", tier: "ug", title: "Bubble & Insertion Swaps", icon: "📊", prompt: "Watch array bars swap in place until the entire Python list is sorted!", formula: "a[j], a[j+1] = a[j+1], a[j]" },
        { id: "py-two-pointers", tier: "ug", title: "Two-Pointer Scan", icon: "↔️", prompt: "Slide left and right pointers inward on a sorted array to match a target sum!", formula: "l += 1 if s < T else r -= 1" },
        { id: "py-stack-lifo", tier: "ug", title: "LIFO Stack with Lists", icon: "📚", prompt: "Push with .append() and pop with .pop() to reverse or balance items!", formula: "LIFO: push O(1), pop O(1)" },
        { id: "py-list-comprehensions", tier: "ug", title: "List Comprehensions", icon: "⚡", prompt: "Transform and filter lists in one crisp Python comprehension!", formula: "[f(x) for x in xs if pred(x)]" },
        { id: "py-euclid-gcd", tier: "ug", title: "Euclid's GCD Algorithm", icon: "📐", prompt: "Trace a, b = b, a % b in Python until the remainder hits zero!", formula: "gcd(a, b) = gcd(b, a mod b)" },
      ],
    },
    {
      id: "u5-lisp-bubbles",
      level: "ug",
      course: "S-Expressions, Lists & Recursion in Lisp/Racket",
      title: "Unit 5 · Lisp Prefix Trees, Pairs & Recursion",
      shortTitle: "Unit 5 · Lisp",
      icon: "🔵",
      script: "units/u5-lisp-bubbles.js",
      chapters: [
        { id: "lisp-prefix-trees", tier: "ug", title: "Prefix Trees & Precedence", icon: "🌳", prompt: "Evaluate nested S-expression trees and compare them to infix math!", formula: "(+ (* a b) (- c d))" },
        { id: "lisp-conditionals", tier: "ug", title: "Lisp if & cond Branches", icon: "🔀", prompt: "Watch short-circuit (if test A B) evaluate only the winning branch!", formula: "(if (< x 0) (- x) x)" },
        { id: "lisp-cons-first-rest", tier: "ug", title: "cons, first & rest Pairs", icon: "🔗", prompt: "Build and dissect linked lists using cons, first (car), and rest (cdr)!", formula: "(first (cons h t)) = h" },
        { id: "lisp-define-let", tier: "ug", title: "define & let Bindings", icon: "🏷️", prompt: "Name local and helper values with let and define before substituting!", formula: "(let ([x 3]) (* x x))" },
        { id: "lisp-recursive-sum", tier: "ms", title: "Structural List Recursion", icon: "🔁", prompt: "Define recursive list functions checking (empty? xs) as the base case!", formula: "(sum xs) = (+ (first xs) (sum (rest xs)))" },
        { id: "lisp-tail-acc", tier: "ms", title: "Tail-Recursive Accumulators", icon: "🚀", prompt: "Pass a running accumulator so recursion needs constant stack space!", formula: "(fact-acc n acc) → (fact-acc (- n 1) (* n acc))" },
        { id: "lisp-tree-fold", tier: "ms", title: "Nested List Depth & Count", icon: "🌲", prompt: "Walk nested list trees with append, reverse, and length!", formula: "(length (append a b)) = |a| + |b|" },
        { id: "lisp-symbolic-eq", tier: "ms", title: "Predicates & Logic Rules", icon: "⚖️", prompt: "Combine even?, odd?, zero?, and, or, and not in pure Racket expressions!", formula: "(and (even? n) (> n 0))" },
      ],
    },
    {
      id: "u6-lisp-lambda-lists",
      level: "ms",
      course: "Higher-Order Functions & Lambda Calculus",
      title: "Unit 6 · Lambda, Map, Filter, Fold & Closures",
      shortTitle: "Unit 6 · Lambda",
      icon: "λ",
      script: "units/u6-lisp-lambda-lists.js",
      chapters: [
        { id: "lisp-lambda-beta", tier: "ms", title: "Anonymous (lambda) & β-Step", icon: "λ", prompt: "Apply an anonymous (lambda (x) body) directly to an argument and watch substitution!", formula: "((λ (x) E) v)  →_β  E[x := v]" },
        { id: "lisp-map-transform", tier: "ms", title: "Higher-Order map", icon: "🗺️", prompt: "Pass a lambda function into (map f xs) to transform every list item at once!", formula: "(map f '(a b c)) = '(f(a) f(b) f(c))" },
        { id: "lisp-filter-sieve", tier: "ms", title: "Higher-Order filter", icon: "🧪", prompt: "Keep only items satisfying a predicate with (filter pred xs)!", formula: "(filter p xs) ⊆ xs" },
        { id: "lisp-fold-reduce", tier: "ms", title: "foldl / reduce Combinator", icon: "🌀", prompt: "Collapse an entire list into a sum, product, or maximum using foldl!", formula: "(foldl f z '(a b)) = (f b (f a z))" },
        { id: "lisp-closures-curry", tier: "ms", title: "Closures & Curried Functions", icon: "🎁", prompt: "Return a lambda that remembers its outer variable (adder factory)!", formula: "((make-adder k) x) = (+ k x)" },
        { id: "lisp-compose-pipe", tier: "ms", title: "Function Composition (f ∘ g)", icon: "🔗", prompt: "Snap two unary functions together with (compose f g) into one pipeline!", formula: "((compose f g) x) = (f (g x))" },
        { id: "lisp-church-numerals", tier: "ms", title: "Church Numerals (Zero & Succ)", icon: "🔢", prompt: "Represent numbers purely as repeated function application (f (f x))!", formula: "2 ≡ λf. λx. f(f(x))" },
        { id: "lisp-church-booleans", tier: "ms", title: "Church Booleans & Pairs", icon: "🎛️", prompt: "Encode TRUE, FALSE, and IF purely using two-argument selector lambdas!", formula: "TRUE ≡ λa.λb.a  |  FALSE ≡ λa.λb.b" },
      ],
    },
    {
      id: "u7-polyglot-compilers",
      level: "phd",
      course: "Compilers, Evaluators & Type Theory",
      title: "Unit 7 · Y-Combinator, CPS, Evaluators & Types",
      shortTitle: "Unit 7 · Doctoral",
      icon: "🔬",
      script: "units/u7-polyglot-compilers.js",
      chapters: [
        { id: "phd-y-combinator", tier: "phd", title: "Fixed-Point Recursion (Z/Y)", icon: "♾️", prompt: "Run recursion without 'define' using a self-passing fixed-point combinator!", formula: "Y f = f (Y f)" },
        { id: "phd-cps-transform", tier: "phd", title: "Continuation-Passing Style", icon: "↪️", prompt: "Pass an explicit continuation k so every call hands its answer forward!", formula: "(add-cps a b k) = (k (+ a b))" },
        { id: "phd-py-bytecode-stack", tier: "phd", title: "Python Stack Machine Eval", icon: "⚙️", prompt: "Simulate a stack-based VM pushing constants and popping binary ops!", formula: "PUSH 3; PUSH 4; MUL; PUSH 2; ADD" },
        { id: "phd-lisp-meta-eval", tier: "phd", title: "Metacircular AST Interpreter", icon: "🧠", prompt: "Evaluate tagged AST tuples ['add', a, b] inside an environment dictionary!", formula: "eval(expr, env) = apply(eval(op), eval(args))" },
        { id: "phd-alpha-capture", tier: "phd", title: "Capture-Avoiding α-Rename", icon: "🛡️", prompt: "Watch bound parameter names stay isolated from outer variables during β-steps!", formula: "(λx. λy. x) y  →_α  (λx. λz. x) y" },
        { id: "phd-tail-call-opt", tier: "phd", title: "Tail-Call vs Stack Depth", icon: "📉", prompt: "Compare O(n) call-stack growth against O(1) tail-recursive accumulators!", formula: "Tail position ⇒ constant frame reuse" },
        { id: "phd-monadic-maybe", tier: "phd", title: "Safe Division Pipeline (Maybe)", icon: "🧰", prompt: "Chain safe computations in Python that propagate None instead of crashing!", formula: "bind(None, f) = None" },
        { id: "phd-church-rosser", tier: "phd", title: "Confluence (Church-Rosser)", icon: "💎", prompt: "Evaluate subexpressions in different orders and verify both reach the exact normal form!", formula: "M →* N₁ ∧ M →* N₂  ⇒  ∃P: N₁ →* P ∧ N₂ →* P" },
      ],
    },
    {
      id: "u8-extra-polyglot",
      level: "phd",
      course: "Extra Material · Rosetta Stone & Challenge Labs",
      title: "Unit 8 · Extra Material: Polyglot Challenges",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-extra-polyglot.js",
      chapters: [
        { id: "polyglot-rosetta-path", tier: "3-6", isExtra: true, title: "Rosetta: Fox's Zigzag Sprint", icon: "🦊", prompt: "Guide Fox in a zigzag staircase around puddles using Repeat and Turn blocks!", formula: "Staircase = Repeat N { Forward; Right; Forward; Left }" },
        { id: "polyglot-fizzbuzz-kids", tier: "7-12", isExtra: true, title: "Rosetta: FizzBuzz Number Garden", icon: "🔔", prompt: "Use Python % modulo and if/elif/else to spot multiples of 3 and 5!", formula: "n % 3 == 0 and n % 5 == 0" },
        { id: "polyglot-lisp-squares", tier: "7-12", isExtra: true, title: "Rosetta: Sum of Squares Bubble", icon: "✨", prompt: "Combine map, lambda, and foldl in Lisp to sum squared numbers!", formula: "(foldl + 0 (map (λ (x) (* x x)) xs))" },
        { id: "polyglot-turtle-spiral", tier: "hs", isExtra: true, title: "Challenge: Golden Turtle Spiral", icon: "🌀", prompt: "Grow step length each iteration in Python turtle to spiral outward cleanly!", formula: "for i in range(n): forward(12 + i*6); right(angle)" },
        { id: "polyglot-collatz-hail", tier: "ug", isExtra: true, title: "Challenge: Collatz Hailstone", icon: "☄️", prompt: "Trace 3n + 1 vs n // 2 in Python until the hailstone sequence hits 1!", formula: "n → n/2 (even) | 3n+1 (odd)" },
        { id: "polyglot-sieve-primes", tier: "ms", isExtra: true, title: "Challenge: Prime Filter Pipeline", icon: "💎", prompt: "Filter composite multiples out of a list in Lisp using filter and modulo!", formula: "(filter (λ (n) (> (mod n p) 0)) xs)" },
        { id: "polyglot-env-frames", tier: "phd", isExtra: true, title: "Lab: Lexical Scope Closures", icon: "🔒", prompt: "Test nested Python functions returning closures that capture outer bindings!", formula: "Closure = (Code, LexicalEnv)" },
        { id: "polyglot-quicksort-lisp", tier: "phd", isExtra: true, title: "Lab: Functional Partition Sort", icon: "⚡", prompt: "Partition a Lisp list around a pivot using filter (< x p) and append!", formula: "Sort(xs) = Sort(<p) ++ [p] ++ Sort(>=p)" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "coding",
    title: "Code Studio",
    icon: "💻",
    subtitle: "64 interactive coding labs across Scratch Blocks, Python & Lisp",
    help: "Snap colorful Scratch blocks, step through Python code with live variable boxes, and shrink rainbow Lisp bubbles from ages 3 to PhD.",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
