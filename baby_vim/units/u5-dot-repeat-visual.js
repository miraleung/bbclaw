/* Unit 5 (MS): Dot-Repeat (.), Visual Selection & Indentation (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyVimKit;
  const { mount, buildExplanation, tierLabel } = K;

  const chapters = [
    {
      id: "vim-dot-x-dd",
      tier: "ms",
      icon: "🔁",
      title: "Dot-Repeat (.) Magic",
      prompt: "Make one edit, hop to the next spot, and tap . (dot) to replay the exact edit in 1 stroke!",
      speech: {
        en: "Edit once, move to the next line or letter, and press period to repeat the edit automatically!",
        fr: "Modifie une fois, déplace-toi et appuie sur point pour répéter exactement la même action !",
        zh: "完成一次编辑后移动光标，按英文句号 . 一键重放刚才的编辑！",
        yue: "改好一次之後移動游標，撳句號 . 一鍵重播啱啱個動作！",
      },
      biggerIdea: {
        summary: "Dot (`.`) is Vim's secret weapon: it remembers your last atomic change (`x`, `dd`, `dw`, `ciw...Esc`) and replays it in a single tap!",
        formula: ".  =  replay last atomic edit",
        note: "Pairing motion + `.` turns repetitive edits into a rhythmic 2-key tap.",
      },
      explanation: buildExplanation({
        mode: "dot",
        title: "Dot-Repeat (.) Magic",
        paragraphs: [
          "Every edit you perform—from a single `x` or `dd` up to an entire `ciw...Esc` replacement—gets recorded as your last atomic change.",
          "Pressing `.` repeats that entire edit right where your cursor stands now.",
        ],
        formula: "Edit → Move → . → Move → .",
        note: "Don't forget: moving with `j`/`w`/`n` does NOT overwrite `.`!",
        before: "# a\n# b",
        after: "a\nb",
        keys: "xj.",
        par: 3,
        naive: 6,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const linesPool = ["alpha", "beta", "gamma", "delta", "omega", "tiger", "panda", "river", "coral"];
          const pfx = idx === 0 ? "#" : rng.pick(["#", "!", "~", "*"]);
          const a = idx === 0 ? "alpha" : rng.pick(linesPool);
          const b = idx === 0 ? "beta" : rng.pick(linesPool.filter((x) => x !== a));
          const c = idx >= 25 ? rng.pick(linesPool.filter((x) => x !== a && x !== b)) : null;
          const lines = c ? [`${pfx}${a}`, `${pfx}${b}`, `${pfx}${c}`] : [`${pfx}${a}`, `${pfx}${b}`];
          const targetLines = c ? [a, b, c] : [a, b];
          const seq = c ? ["x", "j", ".", "j", "."] : ["x", "j", "."];
          return {
            key: `dotx-${lines.join("|")}`,
            stageLabel: idx === 0 ? "Dot x + j + ." : `Dot #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["x", "j", "k", ".", "u"],
            goalLabel: `Strip '${pfx}' using x, j, .`,
          };
        }),
    },
    {
      id: "vim-dot-ciw",
      tier: "ms",
      icon: "⚡",
      title: "Dot-Repeat with ciw",
      prompt: "Rename one identifier with ciw, hop to the next line, and tap . to rename it too!",
      speech: {
        en: "Use c i w to rename the first word, then move and press dot to rename the rest!",
        fr: "Utilise c i w sur le premier mot, puis déplace-toi et appuie sur point pour renommer les autres !",
        zh: "先用 ciw 改好第一个词，再移动光标按句号 . 批量重命名下一行！",
        yue: "先用 ciw 改好第一個字，再移過去撳句號 . 重命名埋下一行！",
      },
      biggerIdea: {
        summary: "An entire Insert session (`ciw` + typing + `Esc`) counts as ONE atomic edit! Pressing `.` replays the deletion AND retypes the new word!",
        formula: "ciw<new>Esc  +  j  +  .",
        note: "Because `ciw` is position-independent, `.` works even if the words have different lengths.",
      },
      explanation: buildExplanation({
        mode: "dot",
        title: "Dot-Repeat with ciw",
        paragraphs: [
          "Typing a replacement word inside `ciw...Esc` feels like one unit—and Vim treats it as one unit.",
          "Move down to the next line with `j` and tap `.`: Vim deletes the old word there and inserts your new word automatically.",
        ],
        formula: ". replays ciw + inserted text",
        note: "You can chain `j . j .` down an entire list!",
        before: "old + 1\nold + 2",
        after: "new + 1\nnew + 2",
        keys: "ciwnewEscj.",
        par: 9,
        naive: 16,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const olds = ["tmp", "foo", "old", "val", "raw", "bad"];
          const news = ["ok", "res", "new", "sum", "net", "top"];
          const oldW = idx === 0 ? "tmp" : rng.pick(olds);
          const newW = idx === 0 ? "ok" : rng.pick(news);
          const n1 = idx === 0 ? 1 : rng.int(1, 9);
          const n2 = idx === 0 ? 2 : rng.int(10, 29);
          const lines = [`${oldW} + ${n1}`, `${oldW} + ${n2}`];
          const targetLines = [`${newW} + ${n1}`, `${newW} + ${n2}`];
          const seq = ["c", "i", "w", ...newW, "Escape", "j", "."];
          return {
            key: `dotciw-${oldW}-${newW}-${n1}-${n2}`,
            stageLabel: idx === 0 ? "ciw + ." : `Dot ciw #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines,
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["c", "i", "w", "j", ".", "Escape", "u"],
            charChips: [newW],
            goalLabel: `ciw → "${newW}" then j .`,
          };
        }),
    },
    {
      id: "vim-visual-char-v",
      tier: "ms",
      icon: "🎨",
      title: "Visual Highlight v + d/c",
      prompt: "Enter Visual mode with v, stretch your highlight over a span, and delete with d!",
      speech: {
        en: "Press v to enter Visual mode, move to highlight characters, and press d to cut them!",
        fr: "Appuie sur v pour entrer en mode Visuel, étends la sélection et appuie sur d pour couper !",
        zh: "按 v 进入可视选择模式，移动光标高亮一片文字，再按 d 剪掉！",
        yue: "撳 v 入視覺選取模式，移動游標拉出範圍，再撳 d 剪走佢！",
      },
      biggerIdea: {
        summary: "When an irregular span doesn't match a single word or delimiter, Visual mode (`v`) lets you paint the exact highlight before applying `d`, `c`, or `y`!",
        formula: "v + motion + operator (d / c / y)",
        note: "Your cursor buddy turns into 🎨 while highlighting in Visual mode.",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Visual Highlight v + d/c",
        paragraphs: [
          "Sometimes you want to see the exact selection highlighted on screen before deleting or yanking it.",
          "Press `v` to drop an anchor, move with any motion (`w`, `e`, `f`, `l`), and apply `d`, `c`, `y`, or `~`.",
        ],
        formula: "v → anchor  |  motion → extend  |  d/c/y → act",
        note: "Press `Esc` (or `v`) anytime to cancel Visual highlight without editing.",
        before: "keep [drop] end",
        after: "keep end",
        keys: "vf]d",
        par: 4,
        naive: 10,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const lefts = ["keep", "save", "read", "draw", "make", "open", "load"];
          const mids = ["[drop]", "[junk]", "(temp)", "<skip>", "[wip]"];
          const rights = ["end", "now", "fast", "all", "ok", "file"];
          const l = idx === 0 ? "keep" : rng.pick(lefts);
          const m = idx === 0 ? "[drop]" : rng.pick(mids);
          const r = idx === 0 ? "end" : rng.pick(rights);
          const endCh = m[m.length - 1];
          const sc = l.length + 1;
          const seq = ["v", "f", endCh, "l", "d"];
          return {
            key: `visv-${l}-${m}-${r}`,
            stageLabel: idx === 0 ? "Visual Span" : `Visual #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [`${l} ${m} ${r}`],
            targetLines: [`${l} ${r}`],
            startRow: 0,
            startCol: sc,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["v", "f", "l", "w", "d", "Escape", "u"],
            charChips: [endCh],
            goalLabel: `Select "${m} " with v and d`,
          };
        }),
    },
    {
      id: "vim-visual-line-V",
      tier: "ms",
      icon: "📏",
      title: "Linewise Visual V",
      prompt: "Select whole lines at once with uppercase V + j, then cut the block with d!",
      speech: {
        en: "Press capital V to highlight entire lines, move down with j, and delete the block with d!",
        fr: "Appuie sur V majuscule pour sélectionner des lignes entières, descends avec j et supprime avec d !",
        zh: "按大写 V 整行高亮选择，用 j 向下扩展几行，再按 d 一次删除！",
        yue: "撳大楷 V 成行高亮度選取，用 j 向下揀多幾行，再撳 d 一次刪走！",
      },
      biggerIdea: {
        summary: "Uppercase `V` highlights whole rows regardless of which column your cursor sits in—ideal for deleting, yanking, or indenting multi-line blocks!",
        formula: "V + j/k/G + d/y/>",
        note: "Much faster than counting lines for `3dd` when you just want to look and cut.",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Linewise Visual V",
        paragraphs: [
          "Linewise Visual (`V`) anchors full lines from edge to edge.",
          "Move down with `j` (or jump to bottom with `G`) to highlight the exact block, then apply `d`, `y`, `>`, or `<`.",
        ],
        formula: "V + (N-1)j + d  cuts N lines",
        note: "Column position doesn't matter in `V` mode.",
        before: "top\nbad1\nbad2\nbot",
        after: "top\nbot",
        keys: "jVjd",
        par: 4,
        naive: 8,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const tops = ["top()", "head = 1", "start()", "init()"];
          const bots = ["bot()", "tail = 9", "done()", "end()"];
          const t = idx === 0 ? "top()" : rng.pick(tops);
          const b = idx === 0 ? "bot()" : rng.pick(bots);
          const extra = idx >= 25 ? 1 : 0;
          const bads = Array.from({ length: 2 + extra }, (_, k) => `junk_${idx % 7}_${k + 1}`);
          const lines = [t, ...bads, b];
          const targetLines = [t, b];
          const seq = ["j", "V", ...Array(1 + extra).fill("j"), "d"];
          return {
            key: `visV-${lines.join("|")}`,
            stageLabel: idx === 0 ? "Line Block V" : `V-Line #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines,
            startRow: 0,
            startCol: 1,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["V", "j", "k", "d", "y", "Escape", "u"],
            goalLabel: `Cut ${bads.length} lines with V + d`,
          };
        }),
    },
    {
      id: "vim-indent-shift",
      tier: "ms",
      icon: "⇥",
      title: "Block Indent >> & <<",
      prompt: "Indent or outdent lines cleanly with >>, <<, or Visual V + >!",
      speech: {
        en: "Tap greater-than twice to indent a line, or select lines with V and press greater-than!",
        fr: "Appuie deux fois sur supérieur pour indenter une ligne, ou sélectionne avec V puis supérieur !",
        zh: "连按两次大于号 >> 缩进当前行，或用 V 选多行后按 > 批量缩进！",
        yue: "連撳兩次大於號 >> 縮排呢一行，或者用 V 揀多行再撳 > 一次縮排！",
      },
      biggerIdea: {
        summary: "In Python and structured code, indentation matters! `>>` shifts a line right; `<<` shifts left; and `V` + `j` + `>` shifts whole blocks together!",
        formula: ">> indent 2 spaces   |   << outdent 2 spaces",
        note: "You can also repeat `>>` on the next line with `.`!",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Block Indent >> & <<",
        paragraphs: [
          "Fixing indentation manually by jumping to the start of every line with `I` + spaces is tedious.",
          "`>>` indents the current line from ANY cursor column, and `V` + motion + `>` indents a whole function body in one tap.",
        ],
        formula: ">> (current line)   |   V + motion + > (block)",
        note: "`<<` and `<` shift indentation back to the left.",
        before: "if ok:\nx = 1",
        after: "if ok:\n  x = 1",
        keys: "j>>",
        par: 3,
        naive: 6,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const conds = ["if ok:", "for i in arr:", "while go:", "def f():", "if ready:"];
          const bodies = ["x = 1", "sum += 2", "run()", "step()", "go = True"];
          const hdr = idx === 0 ? "if ok:" : rng.pick(conds);
          const b1 = idx === 0 ? "x = 1" : rng.pick(bodies);
          const outdent = idx >= 25 && rng.int(0, 1) === 1;
          const twoLines = idx >= 15 && rng.int(0, 1) === 1;
          const b2 = twoLines ? rng.pick(bodies.filter((x) => x !== b1)) : null;
          if (outdent) {
            const lines = twoLines ? [`  ${b1}`, `  ${b2}`] : [`  ${b1}`];
            const targetLines = twoLines ? [b1, b2] : [b1];
            const seq = twoLines ? ["V", "j", "<"] : ["<", "<"];
            return {
              key: `ind-out-${lines.join("|")}`,
              stageLabel: `Outdent << #${idx + 1}`,
              tierLabel: tierLabel(idx),
              lines,
              targetLines,
              startRow: 0,
              startCol: 2,
              par: seq.length,
              parSeq: seq,
              deckKeys: [">", "<", "V", "j", "u"],
              goalLabel: twoLines ? "Outdent 2 lines (Vj<)" : "Outdent line (<<)",
            };
          }
          const lines = twoLines ? [hdr, b1, b2] : [hdr, b1];
          const targetLines = twoLines ? [hdr, `  ${b1}`, `  ${b2}`] : [hdr, `  ${b1}`];
          const seq = twoLines ? ["j", "V", "j", ">"] : ["j", ">", ">"];
          return {
            key: `ind-in-${lines.join("|")}`,
            stageLabel: idx === 0 ? "Indent >>" : `Indent #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: [">", "<", "V", "j", ".", "u"],
            goalLabel: twoLines ? "Indent body (jVj>)" : "Indent line 2 (j>>)",
          };
        }),
    },
    {
      id: "vim-visual-tilde",
      tier: "ms",
      icon: "🔠",
      title: "Visual Case Toggle v~",
      prompt: "Highlight a whole word or phrase with v and flip its case at once with ~!",
      speech: {
        en: "Select a word using Visual mode v and press tilde to flip uppercase and lowercase together!",
        fr: "Sélectionne un mot en mode Visuel v puis appuie sur tilde pour inverser sa casse !",
        zh: "用可视模式 v 选中一个词，再按波浪号 ~ 一次翻转所有字母的大小写！",
        yue: "用視覺模式 v 揀中成個字，再撳波浪號 ~ 一次過反轉大細楷！",
      },
      biggerIdea: {
        summary: "Visual mode lets you highlight exact spans of unknown length (like `ve` to word end) and flip every letter's case with a single `~`!",
        formula: "v + e + ~  flips current word case",
        note: "Zero need to count character lengths manually!",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Visual Case Toggle v~",
        paragraphs: [
          "Sometimes you don't know if a word is 5 or 7 letters long, so counting for `N~` takes effort.",
          "`ve~` selects cleanly to the end of the word and toggles every character's case in 3 strokes!",
        ],
        formula: "v + e + ~ = toggle word case",
        note: "Works identically for lowercase → UPPERCASE and UPPERCASE → lowercase.",
        before: "hello world",
        after: "HELLO world",
        keys: "ve~",
        par: 3,
        naive: 6,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const words = ["hello", "music", "spark", "bright", "ocean", "tiger", "laser", "comet"];
          const tails = ["world", "now", "fast", "up", "day"];
          const w = idx === 0 ? "hello" : rng.pick(words);
          const tail = idx === 0 ? "world" : rng.pick(tails);
          const toLower = idx >= 25 && rng.int(0, 1) === 1;
          const srcW = toLower ? w.toUpperCase() : w;
          const dstW = toLower ? w.toLowerCase() : w.toUpperCase();
          return {
            key: `vtilde-${srcW}-${tail}`,
            stageLabel: idx === 0 ? "Visual Case" : `v~ #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [`${srcW} ${tail}`],
            targetLines: [`${dstW} ${tail}`],
            startRow: 0,
            startCol: 0,
            par: 3,
            parSeq: ["v", "e", "~"],
            deckKeys: ["v", "e", "~", "Escape", "u"],
            goalLabel: `Flip "${srcW}" → "${dstW}" with ve~`,
          };
        }),
    },
    {
      id: "vim-dot-append",
      tier: "ms",
      icon: "📌",
      title: "Append-Repeat A; + .",
      prompt: "Append a semicolon or tag at the end of line 1 with A, then replay down lines with j .!",
      speech: {
        en: "Use capital A to append at the end of line 1, press Escape, then tap j and dot on the next lines!",
        fr: "Utilise A majuscule à la fin de la ligne 1, Échap, puis j et point sur les lignes suivantes !",
        zh: "先用大写 A 在第一行行尾追加符号并按 Esc，再用 j 和 . 重复添加到下面的每一行！",
        yue: "先用大楷 A 喺第一行尾加符號再撳 Esc，再用 j 同 . 重複加落下面幾行！",
      },
      biggerIdea: {
        summary: "Because `A` always jumps to the end of whatever line you're on, `A;<Esc>` replays cleanly with `.` even when every line has a different length!",
        formula: "A<suffix>Esc  →  j  →  .",
        note: "This line-length independence is why `A` and `I` beat `$a` and `0i`.",
      },
      explanation: buildExplanation({
        mode: "dot",
        title: "Append-Repeat A; + .",
        paragraphs: [
          "Suppose three lines have lengths 5, 9, and 6, and each needs `;` at the end.",
          "`A;<Esc>` records 'jump to end of line and insert `;`'. Stepping down with `j` and tapping `.` appends `;` at the exact end of every line!",
        ],
        formula: "A<sfx>Esc + j + .",
        note: "Try `I# <Esc>` + `j .` to comment out multiple lines the same way!",
        before: "a = 1\ntotal = 20",
        after: "a = 1;\ntotal = 20;",
        keys: "A;Escj.",
        par: 5,
        naive: 10,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const stmts = ["a = 1", "total = 20", "x = 7", "score = 99", "go = true", "id = 42", "k = 5"];
          const s1 = idx === 0 ? "a = 1" : rng.pick(stmts);
          const s2 = idx === 0 ? "total = 20" : rng.pick(stmts.filter((s) => s !== s1));
          const sfx = idx === 0 ? ";" : rng.pick([";", "!", ","]);
          const seq = ["A", sfx, "Escape", "j", "."];
          return {
            key: `dotA-${s1}-${s2}-${sfx}`,
            stageLabel: idx === 0 ? "Append + Dot" : `A+. #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [s1, s2],
            targetLines: [s1 + sfx, s2 + sfx],
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["A", "j", ".", "Escape", "u"],
            charChips: [sfx, ";", ","],
            goalLabel: `A${sfx} Esc then j .`,
          };
        }),
    },
    {
      id: "vim-dot-dw-list",
      tier: "ms",
      icon: "🧹",
      title: "Prune Columns with dw + .",
      prompt: "Strip repeated leading prefixes across lines using dw followed by j and .!",
      speech: {
        en: "Delete the leading token on line 1 with d w, then move down and repeat with dot!",
        fr: "Supprime le premier mot de la ligne 1 avec d w, descends et répète avec point !",
        zh: "用 dw 删掉第一行开头的标签词，再往下移动并用 . 重复清理！",
        yue: "用 dw 刪走第一行開頭個字，再落下一行用 . 重複清理！",
      },
      biggerIdea: {
        summary: "Repeating `dw` with `.` strips variable-width leading tokens across rows effortlessly without regex!",
        formula: "dw  +  j  +  .  +  j  +  .",
        note: "Works even when the deleted prefix words have different lengths on each row!",
      },
      explanation: buildExplanation({
        mode: "dot",
        title: "Prune Columns with dw + .",
        paragraphs: [
          "Data tables often have a noisy first column like `TODO:` or `OLD` on every line.",
          "Press `dw` on row 1 to remove the first word + space, then `j` and `.` on each row below.",
        ],
        formula: "dw (word + space) replayed via .",
        note: "Starts cleanly at col 0 on each line after `j`.",
        before: "OLD cat\nOLD elephant",
        after: "cat\nelephant",
        keys: "dwj.",
        par: 4,
        naive: 10,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const tags = ["OLD", "DROP", "SKIP", "TEMP", "LOG"];
          const bodies = ["cat", "elephant", "river", "mountain", "galaxy", "forest", "planet"];
          const tag1 = idx === 0 ? "OLD" : rng.pick(tags);
          const tag2 = idx === 0 ? "OLD" : rng.pick(tags);
          const b1 = idx === 0 ? "cat" : rng.pick(bodies);
          const b2 = idx === 0 ? "elephant" : rng.pick(bodies.filter((b) => b !== b1));
          const seq = ["d", "w", "j", "."];
          return {
            key: `dotdw-${tag1}-${b1}-${tag2}-${b2}`,
            stageLabel: idx === 0 ? "Prune List" : `Prune #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [`${tag1} ${b1}`, `${tag2} ${b2}`],
            targetLines: [b1, b2],
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["d", "w", "j", ".", "u"],
            goalLabel: "Delete first column with dw j .",
          };
        }),
    },
  ];

  S.registerUnit("vim", "u5-dot-repeat-visual", chapters);
})();
