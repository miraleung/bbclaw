/* Unit 3 (HS): Operator + Motion Grammar & Register Copy/Paste (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyVimKit;
  const { mount, buildExplanation, tierLabel } = K;

  const chapters = [
    {
      id: "vim-dd-delete-line",
      tier: "hs",
      icon: "🗑️",
      title: "Delete Lines with dd",
      prompt: "Remove whole noisy lines cleanly in two taps with dd!",
      speech: {
        en: "Move to the noisy line and press d twice to delete the whole line cleanly!",
        fr: "Va sur la ligne en trop et appuie deux fois sur d pour la supprimer entièrement !",
        zh: "移动到多余的那一行，连按两次 d 整行删除！",
        yue: "移去多餘嗰行，連撳兩次 d 成行刪走！",
      },
      biggerIdea: {
        summary: "Doubling an operator (`dd`, `yy`, `cc`) applies it to the whole current line—no cursor positioning needed!",
        formula: "dd : remove lines[row], save in linewise register",
        note: "Deleted lines go into your register so `p` can paste them elsewhere.",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Delete Lines with dd",
        paragraphs: [
          "Doubling any line-capable operator (`dd`, `yy`, `cc`) tells Vim: apply this verb to the entire current line.",
          "`dd` removes the line cleanly—even the newline—so the remaining lines snap shut with zero blank gaps.",
        ],
        formula: "dd = cut whole line into register",
        note: "Pressing `j` + `dd` deletes any unwanted line anywhere in the buffer.",
        before: "keep\ndrop\nkeep",
        after: "keep\nkeep",
        keys: "jdd",
        par: 3,
        naive: 8,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const goodLines = [
            "alpha = 1",
            "beta = 2",
            "gamma = 3",
            "delta = 4",
            "sum = a + b",
            "print(ok)",
            "ready = True",
            "score += 10",
          ];
          const junkLines = [
            "# DEBUG remove me",
            "# TODO delete",
            "BROKEN_LINE()",
            "noise = 999",
            "// dead code",
            "oops_extra()",
          ];
          const a = idx === 0 ? "alpha = 1" : rng.pick(goodLines);
          const b = idx === 0 ? "beta = 2" : rng.pick(goodLines.filter((x) => x !== a));
          const junk = idx === 0 ? "# DEBUG remove me" : rng.pick(junkLines);
          const junkPos = idx === 0 ? 1 : rng.pick([0, 1, 2]);
          const lines = junkPos === 0 ? [junk, a, b] : junkPos === 1 ? [a, junk, b] : [a, b, junk];
          const targetLines = [a, b];
          const seq = [...Array(junkPos).fill("j"), "d", "d"];
          return {
            key: `dd-${lines.join("|")}`,
            stageLabel: idx === 0 ? "Cut Line dd" : `Cut Line #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["j", "k", "d", "u"],
            goalLabel: `Delete line ${junkPos + 1} with dd`,
          };
        }),
    },
    {
      id: "vim-dw-db-de",
      tier: "hs",
      icon: "🔪",
      title: "Word Surgery dw / db / de",
      prompt: "Combine d with word motions (dw, db, de) to delete whole words in two strokes!",
      speech: {
        en: "Combine d with w or e to delete an entire word in two quick strokes!",
        fr: "Combine d avec w ou e pour supprimer un mot entier en deux frappes !",
        zh: "将 d 与单词移动键（w、b、e）组合，两下就删掉整个单词！",
        yue: "將 d 同單字移動掣（w、b、e）組合，兩下就刪走成個字！",
      },
      biggerIdea: {
        summary: "Operator + Motion (`d` + `w`) deletes everything the motion crosses—including the trailing space with `dw` or just the word body with `de`!",
        formula: "dw (word + space)   |   de (to word end)",
        note: "Use `dw` inside a sentence so no double-space is left behind!",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Word Surgery dw / db / de",
        paragraphs: [
          "Once you know motions (`w`, `b`, `e`), you automatically know how to delete or change along those exact spans.",
          "`dw` deletes from the cursor to the start of the next word (removing the space), whereas `de` stops at the end of the current word (preserving the trailing space).",
        ],
        formula: "d + w = delete word & trailing space",
        note: "At the end of a line with no trailing space, `dw` and `de` behave identically.",
        before: "one bad two",
        after: "one two",
        keys: "wdw",
        par: 3,
        naive: 7,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const lefts = ["red", "blue", "fast", "cool", "warm", "bright", "tiny", "bold"];
          const bads = ["BUG", "OOPS", "JUNK", "BAD", "SKIP", "DROP"];
          const rights = ["fox", "star", "owl", "kite", "wave", "ship", "leaf", "gem"];
          const l = idx === 0 ? "red" : rng.pick(lefts);
          const bad = idx === 0 ? "BUG" : rng.pick(bads);
          const r = idx === 0 ? "fox" : rng.pick(rights);
          const line = `${l} ${bad} ${r}`;
          const target = `${l} ${r}`;
          const seq = ["w", "d", "w"];
          return {
            key: `dw-${line}`,
            stageLabel: idx === 0 ? "Word Cut dw" : `dw #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [line],
            targetLines: [target],
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["w", "b", "e", "d", "u"],
            goalLabel: `Delete "${bad}" with wdw`,
          };
        }),
    },
    {
      id: "vim-d-dollar-D",
      tier: "hs",
      icon: "✂️",
      title: "Trim to Line End d$ / D",
      prompt: "Chop off trailing junk from cursor to the end of the line with d$ or D!",
      speech: {
        en: "Use d dollar or capital D to slice off everything from the cursor to the end of the line!",
        fr: "Utilise d dollar ou D majuscule pour couper tout jusqu'à la fin de la ligne !",
        zh: "用 d$ 或大写 D 一键删掉光标到行尾的所有内容！",
        yue: "用 d$ 或者大楷 D 一掣切走游標去到行尾嘅全部內容！",
      },
      biggerIdea: {
        summary: "Combining `d` with `$` deletes straight to the end of the line. Uppercase `D` is Vim's built-in 1-key alias for `d$`!",
        formula: "D ≡ d$ : delete line[col .. end]",
        note: "Pair `f<ch>` with `D` to chop comments starting at `#` or `//`.",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Trim to Line End d$ / D",
        paragraphs: [
          "Need to erase a trailing comment or extra parameters at the end of a line? `d$` pairs Delete with the End-of-Line motion `$`.",
          "Because deleting to the end of a line is so common, capital `D` does the exact same thing in a single stroke!",
        ],
        formula: "D ≡ d$ (1 stroke!)",
        note: "Try `f#D` to jump directly to `#` and delete the comment in 3 keys.",
        before: "x = 7 # old",
        after: "x = 7",
        keys: "D",
        par: 1,
        naive: 6,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const vars = ["x", "y", "sum", "ok", "val", "n", "rate", "step", "pos", "top"];
          const rhs = ["7", "12", "40", "True", "99", "'a'", "5", "3", "18", "24"];
          const tails = [" # old", " // TODO", " # fixme", " # drop", " // extra", " # temp", " # wip", " // skip"];
          const base = idx === 0 ? "x = 7" : `${rng.pick(vars)} = ${rng.pick(rhs)}`;
          const tail = idx === 0 ? tails[0] : rng.pick(tails);
          const line = base + tail;
          const sc = base.length;
          const seq = ["D"];
          return {
            key: `dend-${line}`,
            stageLabel: idx === 0 ? "Trim EOL" : `Trim #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [line],
            targetLines: [base],
            startRow: 0,
            startCol: sc,
            par: 1,
            parSeq: seq,
            deckKeys: ["D", "d", "$", "f", "u"],
            goalLabel: "Cut tail with D (or d$)",
          };
        }),
    },
    {
      id: "vim-cw-change-word",
      tier: "hs",
      icon: "🔄",
      title: "Change Word cw & c$",
      prompt: "Delete a word AND jump straight into Insert mode with cw, then type the replacement!",
      speech: {
        en: "Press c w to change a word in one step, type the new word, and press Escape!",
        fr: "Appuie sur c w pour remplacer un mot d'un seul geste, tape le nouveau mot et appuie sur Échap !",
        zh: "按 c w 一步删掉旧词并进入插入模式，输入新词后按 Esc！",
        yue: "撳 c w 一步刪走舊字再入插入模式，打入新字之後撳 Esc！",
      },
      biggerIdea: {
        summary: "Notice the symmetry: `d` deletes and stays in Normal mode; `c` (change) deletes forward from the cursor and puts you in Insert mode ready to type!",
        formula: "c + motion = delete(forward span) + Insert",
        note: "`cw` deletes forward from the cursor (leaving the trailing space intact), so repeating `cw` with `.` depends on starting at the word's first letter—unlike `ciw`, which always grabs the entire word from any letter inside it.",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Change Word cw & c$",
        paragraphs: [
          "The `c` (change) operator mirrors `d` (delete) on every motion: `cw` changes forward to the word end, `c$` (or `C`) changes to the end of the line.",
          "Helpful Vim nuance: `cw` leaves the trailing space untouched and deletes only forward from the cursor—so if you plan to replay with `.`, start at the word's first letter or prefer `ciw` (Unit 4), which replaces the whole word from any character inside it!",
        ],
        formula: "cw<new>Esc  ⇒  word replaced",
        note: "Bonus: `cw<new>Esc` is recorded as one atomic edit you can replay with `.`!",
        before: "old fox",
        after: "new fox",
        keys: "cwnewEsc",
        par: 6,
        naive: 9,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const olds = ["old", "sad", "slow", "cold", "tiny", "dim", "pale"];
          const news = ["new", "glad", "fast", "warm", "huge", "bold", "gold"];
          const tails = ["fox", "star", "owl", "frog", "ship", "moon", "gem"];
          const oldW = idx === 0 ? "old" : rng.pick(olds);
          const newW = idx === 0 ? "new" : rng.pick(news.filter((w) => w !== oldW));
          const tail = idx === 0 ? "fox" : rng.pick(tails);
          const seq = ["c", "w", ...newW, "Escape"];
          return {
            key: `cw-${oldW}-${newW}-${tail}`,
            stageLabel: idx === 0 ? "Change Word" : `cw #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [`${oldW} ${tail}`],
            targetLines: [`${newW} ${tail}`],
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["c", "w", "$", "Escape", "u"],
            charChips: [newW, "ok", "yes"],
            goalLabel: `cw → "${newW}" + Esc`,
          };
        }),
    },
    {
      id: "vim-yy-p-yank",
      tier: "hs",
      icon: "📋",
      title: "Yank yy & Paste p / P",
      prompt: "Copy a line with yy and paste it below (p) or above (P)!",
      speech: {
        en: "Press y twice to yank a line into the register, then move and press p to paste it!",
        fr: "Appuie deux fois sur y pour copier la ligne, déplace-toi et appuie sur p pour coller !",
        zh: "连按两次 y 复制整行，移动后再按 p 粘贴出来！",
        yue: "連撳兩次 y 複製成行，移過去再撳 p 貼出嚟！",
      },
      biggerIdea: {
        summary: "In Vim, Copy is called Yank (`y`) and Paste is Put (`p` after/below, `P` before/above). `yy` copies the current whole line!",
        formula: "yy → copy line   |   p = paste below   |   P = paste above",
        note: "You can paste the same yanked line multiple times with `p` or `2p`.",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Yank yy & Paste p / P",
        paragraphs: [
          "Vim stores yanked or deleted text inside a register. When you yank a whole line with `yy`, it is marked linewise.",
          "Pressing lowercase `p` inserts the yanked line cleanly on the row below your cursor; uppercase `P` inserts it above.",
        ],
        formula: "yy + j + p  duplicates or copies a line",
        note: "Linewise `dd` followed by `p` moves a line down (swapping two lines!).",
        before: "apple\nberry",
        after: "apple\nberry\napple",
        keys: "yyjp",
        par: 4,
        naive: 10,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const items = ["echo hi", "run()", "step()", "jump()", "hop()", "clap()", "sing()", "wave()"];
          const a = idx === 0 ? "echo hi" : rng.pick(items);
          const b = idx === 0 ? "run()" : rng.pick(items.filter((x) => x !== a));
          const above = idx >= 25 && rng.int(0, 1) === 1;
          const lines = [a, b];
          const targetLines = above ? [b, a, b] : [a, b, a];
          const seq = above ? ["j", "y", "y", "k", "P"] : ["y", "y", "j", "p"];
          return {
            key: `yyp-${a}-${b}-${above ? "P" : "p"}`,
            stageLabel: idx === 0 ? "Yank & Paste" : `Yank #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["y", "p", "P", "j", "k", "u"],
            goalLabel: above ? "Yank line 2 & P above" : "Yank line 1 & p below",
          };
        }),
    },
    {
      id: "vim-join-lines-J",
      tier: "hs",
      icon: "🔗",
      title: "Join Lines with J",
      prompt: "Pull the next line smoothly onto the current line with uppercase J!",
      speech: {
        en: "Press capital J to join the next line onto the current line with one neat space!",
        fr: "Appuie sur J majuscule pour joindre la ligne suivante à la ligne courante !",
        zh: "按大写 J 键把下一行平滑合并到当前行末尾！",
        yue: "撳大楷 J 掣將下一行平滑合併到而家呢行尾！",
      },
      biggerIdea: {
        summary: "Instead of going to the end of line 1, hitting Delete, and fixing indentation spaces, `J` joins lines and normalizes spacing in 1 keystroke!",
        formula: "J : line[r] + ' ' + trimLeft(line[r+1])",
        note: "Try `3J` to join three lines together in one shot.",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Join Lines with J",
        paragraphs: [
          "Splitting a sentence or argument list back onto a single line is a 1-keystroke action in Vim: uppercase `J`.",
          "Vim automatically trims leading indentation on the second line and inserts a single separating space.",
        ],
        formula: "J = merge line r+1 into line r (1 stroke)",
        note: "Works from ANY column on the upper line!",
        before: "hello\n  world",
        after: "hello world",
        keys: "J",
        par: 1,
        naive: 6,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const pairs = [
            ["hello", "world"],
            ["fast", "frog"],
            ["red", "apple"],
            ["sum =", "42"],
            ["let x", "= 9"],
            ["blue", "ocean"],
            ["good", "morning"],
            ["star", "light"],
          ];
          const [a, b] = idx === 0 ? pairs[0] : rng.pick(pairs);
          const pad = idx === 0 ? "  " : " ".repeat(rng.int(0, 4));
          const sc = idx === 0 ? 0 : rng.int(0, a.length - 1);
          return {
            key: `join-${a}-${b}-${pad.length}-${sc}`,
            stageLabel: idx === 0 ? "Join Lines" : `Join #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [a, pad + b],
            targetLines: [`${a} ${b}`],
            startRow: 0,
            startCol: sc,
            par: 1,
            parSeq: ["J"],
            deckKeys: ["J", "j", "k", "u"],
            goalLabel: "Join both lines with J",
          };
        }),
    },
    {
      id: "vim-counted-3dd",
      tier: "hs",
      icon: "📦",
      title: "Counted Deletes 3dd / 2dw",
      prompt: "Multiply operators with counts (2dd, 3dd, 2dw) to clear multi-item blocks fast!",
      speech: {
        en: "Put a number before dd or dw, like 2 d d or 3 d w, to remove multiple lines or words at once!",
        fr: "Place un nombre devant dd ou dw, comme 2 d d ou 3 d w, pour supprimer plusieurs éléments d'un coup !",
        zh: "在 dd 或 dw 前面加上数字，例如 2dd 或 3dw，一次删除多行或多个单词！",
        yue: "喺 dd 或者 dw 前面加數字，例如 2dd 或者 3dw，一次過刪走幾行或者幾個字！",
      },
      biggerIdea: {
        summary: "Counts compose with operators just like motions: `2dw` deletes 2 words; `3dd` deletes 3 lines—all in 3 strokes!",
        formula: "N + op + motion  ≡  op over N × motion",
        note: "You can also undo the entire `3dd` batch with a single tap of `u`!",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Counted Deletes 3dd / 2dw",
        paragraphs: [
          "Counts don't only multiply movement—they multiply edits too! Putting `3` before `dd` deletes 3 consecutive lines in 3 strokes.",
          "Similarly, `2dw` (or `d2w`) deletes two words together cleanly.",
        ],
        formula: "Ndd = delete N lines  |  Ndw = delete N words",
        note: "Golf tip: `2dd` (3 keys) beats `dddd` (4 keys)!",
        before: "a\nb\nc\nd",
        after: "d",
        keys: "3dd",
        par: 3,
        naive: 6,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const linePool = ["keep me", "done()", "skip_1", "skip_2", "skip_3", "noise_a", "noise_b", "noise_c", "end()"];
          const isWord = idx >= 25 && rng.int(0, 1) === 1;
          if (isWord) {
            const cnt = rng.int(2, 3);
            const drop = ["x", "y", "z", "q"].slice(0, cnt);
            const tail = rng.pick(["win", "ok", "go", "done"]);
            const line = [...drop, tail].join(" ");
            const seq = [String(cnt), "d", "w"];
            return {
              key: `cntop-w-${cnt}-${tail}-${drop.join("")}`,
              stageLabel: `Count ${cnt}dw #${idx + 1}`,
              tierLabel: tierLabel(idx),
              lines: [line],
              targetLines: [tail],
              startRow: 0,
              startCol: 0,
              par: seq.length,
              parSeq: seq,
              deckKeys: ["2", "3", "d", "w", "u"],
              goalLabel: `Delete ${cnt} words with ${cnt}dw`,
            };
          }
          const cnt = idx === 0 ? 3 : rng.int(2, 3);
          const keeper = idx === 0 ? "finish()" : rng.pick(["finish()", "result = 1", "return ok", "goal()"]);
          const trash = Array.from({ length: cnt }, (_, k) => rng.pick(linePool.slice(2, 8)) + `_${k + 1}`);
          const lines = [...trash, keeper];
          const seq = [String(cnt), "d", "d"];
          return {
            key: `cntop-dd-${cnt}-${trash.join("|")}-${keeper}`,
            stageLabel: idx === 0 ? "3dd Block Cut" : `${cnt}dd Cut #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines: [keeper],
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["2", "3", "d", "j", "u"],
            goalLabel: `Delete top ${cnt} lines with ${cnt}dd`,
          };
        }),
    },
    {
      id: "vim-tilde-case",
      tier: "hs",
      icon: "🔠",
      title: "Case Flip ~ & Swap",
      prompt: "Flip lowercase ↔ UPPERCASE letters instantaneously with ~!",
      speech: {
        en: "Press tilde to flip a letter between lowercase and uppercase, or prefix a number like 3 tilde!",
        fr: "Appuie sur tilde pour inverser minuscule et majuscule, ou utilise un nombre comme 3 tilde !",
        zh: "按波浪号 ~ 立即切换字母大小写，也可以加数字比如 3~！",
        yue: "撳波浪號 ~ 即刻切換字母大細楷，仲可以加數字好似 3~！",
      },
      biggerIdea: {
        summary: "Tilde (`~`) toggles the case of the character under your cursor and steps right—or give it a count like `4~` to flip 4 letters at once!",
        formula: "N~ : toggle case of N characters",
        note: "Great for fixing accidental CAPS LOCK or capitalizing titles in 1 stroke.",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Case Flip ~ & Swap",
        paragraphs: [
          "Changing `'apple'` to `'Apple'` doesn't require Insert mode—one tap of `~` capitalizes the first letter and advances the cursor.",
          "With a count (`4~`), Vim flips an entire word's casing in 2 strokes!",
        ],
        formula: "~ flips case + advances  |  N~ flips N chars",
        note: "Works in reverse too: uppercase → lowercase.",
        before: "paris",
        after: "Paris",
        keys: "~",
        par: 1,
        naive: 4,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const words = [
            "paris", "tokyo", "frog", "ocean", "venus", "earth", "delta", "gamma", "alpha",
            "tiger", "coral", "maple", "amber", "pearl", "spark", "cloud", "orbit", "prism",
            "river", "storm", "comet", "laser", "robin", "cedar", "lotus", "flint", "quartz", "zephyr",
          ];
          const w = idx === 0 ? "paris" : rng.pick(words);
          const fullFlip = idx >= 20 && rng.int(0, 1) === 1;
          if (fullFlip) {
            const target = w.toUpperCase();
            const seq = [String(w.length), "~"];
            return {
              key: `tilde-all-${w}`,
              stageLabel: `Flip ${w.length}~ #${idx + 1}`,
              tierLabel: tierLabel(idx),
              lines: [w],
              targetLines: [target],
              startRow: 0,
              startCol: 0,
              par: seq.length,
              parSeq: seq,
              deckKeys: [String(w.length), "~", "h", "l", "u"],
              goalLabel: `Uppercase "${w}" with ${w.length}~`,
            };
          }
          const target = w[0].toUpperCase() + w.slice(1);
          return {
            key: `tilde-1-${w}`,
            stageLabel: idx === 0 ? "Capitalize ~" : `Case #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [w],
            targetLines: [target],
            startRow: 0,
            startCol: 0,
            par: 1,
            parSeq: ["~"],
            deckKeys: ["~", "2", "3", "4", "5", "u"],
            goalLabel: `Capitalize "${w}" → "${target}" with ~`,
          };
        }),
    },
  ];

  S.registerUnit("vim", "u3-operators-motions", chapters);
})();
