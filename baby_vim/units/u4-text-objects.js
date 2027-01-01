/* Unit 4 (UG): Text Objects (i/a) & Structural Delimiters (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyVimKit;
  const { mount, buildExplanation, tierLabel } = K;

  const chapters = [
    {
      id: "vim-ciw-inner-word",
      tier: "ug",
      icon: "✨",
      title: "Change Inner Word ciw",
      prompt: "Rewrite the ENTIRE word under your cursor—even from the middle—with ciw!",
      speech: {
        en: "Press c i w from anywhere inside a word to replace the whole word cleanly!",
        fr: "Appuie sur c i w n'importe où dans un mot pour le remplacer entièrement !",
        zh: "在单词任意位置按 c i w，从头到尾完整替换整个单词！",
        yue: "喺個字入面任何一格撳 c i w，由頭到尾成個字換走佢！",
      },
      biggerIdea: {
        summary: "Unlike `cw` (which only edits from the cursor forward), `ciw` ('change inner word') grabs the whole word regardless of which letter Frog stands on!",
        formula: "ciw = change inner word (position-independent!)",
        note: "This makes `ciw` awesome to repeat with `.` anywhere inside another word.",
      },
      explanation: buildExplanation({
        mode: "textobj",
        title: "Change Inner Word ciw",
        paragraphs: [
          "Text objects have three parts: Verb (`d`, `c`, `y`) + Scope (`i` inner or `a` around) + Object (`w`, `\"`, `(`, `[`, `{`).",
          "If your cursor sits on the `p` in `apple`, `cw` only edits forward (`ap` remains)—whereas `ciw` always replaces the entire word `apple`, making `.` repeat position-independent!",
        ],
        formula: "Verb + (i | a) + Object  ⇒  ciw",
        note: "Zero need to press `b` first before changing a word!",
        before: "count = old_val",
        after: "count = new_val",
        keys: "ciw",
        par: 7,
        naive: 14,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const olds = ["banana", "orange", "yellow", "silver", "purple", "winter", "summer"];
          const news = ["apple", "peach", "green", "gold", "violet", "spring", "autumn"];
          const oldW = idx === 0 ? "banana" : rng.pick(olds);
          const newW = idx === 0 ? "apple" : rng.pick(news);
          const prefix = idx === 0 ? "fruit = " : rng.pick(["item = ", "pick = ", "word = ", "name = "]);
          const sc = prefix.length + (idx === 0 ? 3 : rng.int(1, oldW.length - 1));
          const seq = ["c", "i", "w", ...newW, "Escape"];
          return {
            key: `ciw-${prefix}-${oldW}-${newW}-${sc}`,
            stageLabel: idx === 0 ? "Inner Word ciw" : `ciw #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [prefix + oldW],
            targetLines: [prefix + newW],
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: sc,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["c", "i", "a", "w", "Escape", "u"],
            charChips: [newW, "ok"],
            goalLabel: `ciw → "${newW}" + Esc`,
          };
        }),
    },
    {
      id: "vim-diw-daw",
      tier: "ug",
      icon: "📏",
      title: "Inner diw vs Around daw",
      prompt: "Use daw to delete a word PLUS its surrounding space cleanly from inside the word!",
      speech: {
        en: "Press d a w to delete a word along with its extra space, keeping spacing tidy!",
        fr: "Appuie sur d a w pour supprimer un mot avec son espace, sans laisser de double espace !",
        zh: "按 d a w 删掉单词以及旁边多余的空格，保持句子间距整齐！",
        yue: "撳 d a w 刪走個字同埋隔離多餘嘅空格，保持句子間距整齊！",
      },
      biggerIdea: {
        summary: "`i` means inner (just the word); `a` means around (word + one adjacent space). `daw` prevents ugly double spaces when removing a middle word!",
        formula: "diw = word only   |   daw = word + adjacent space",
        note: "Stands for 'delete a word' / 'delete inner word'.",
      },
      explanation: buildExplanation({
        mode: "textobj",
        title: "Inner diw vs Around daw",
        paragraphs: [
          "Suppose the cursor sits in the middle of `EXTRA` in `'one EXTRA two'`. Running `diw` leaves `'one  two'` with two spaces.",
          "Running `daw` ('delete a word') removes `EXTRA` AND its trailing space, producing clean `'one two'`!",
        ],
        formula: "daw = delete word + space",
        note: "Works from the very first, middle, or last character of the word.",
        before: "one EXTRA two",
        after: "one two",
        keys: "daw",
        par: 3,
        naive: 9,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const lefts = ["one", "sun", "red", "fast", "warm", "blue", "gold"];
          const mids = ["EXTRA", "NOISE", "DROP", "SKIP", "DUMMY", "STRAY"];
          const rights = ["two", "moon", "fox", "kite", "wind", "wave", "star"];
          const l = idx === 0 ? "one" : rng.pick(lefts);
          const m = idx === 0 ? "EXTRA" : rng.pick(mids);
          const r = idx === 0 ? "two" : rng.pick(rights);
          const sc = l.length + 1 + (idx === 0 ? 2 : rng.int(0, m.length - 1));
          return {
            key: `daw-${l}-${m}-${r}-${sc}`,
            stageLabel: idx === 0 ? "Around Word daw" : `daw #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [`${l} ${m} ${r}`],
            targetLines: [`${l} ${r}`],
            startRow: 0,
            startCol: sc,
            par: 3,
            parSeq: ["d", "a", "w"],
            deckKeys: ["d", "a", "i", "w", "u"],
            goalLabel: `Delete "${m} " with daw`,
          };
        }),
    },
    {
      id: "vim-ci-quotes",
      tier: "ug",
      icon: "💬",
      title: "Change Inside Quotes ci\"",
      prompt: "Replace string contents with ci\" without deleting the quotation marks!",
      speech: {
        en: "Press c i quote to change everything inside the quotation marks while keeping the quotes intact!",
        fr: "Appuie sur c i guillemet pour changer le texte entre guillemets sans les effacer !",
        zh: "按 c i 引号，保留引号只替换引号里面的字符串内容！",
        yue: "撳 c i 引號，保留引號淨係換走引號入面嘅文字！",
      },
      biggerIdea: {
        summary: "`ci\"` searches the current line for a `\"…\"` string, clears everything inside, and puts you in Insert mode between the quotes!",
        formula: "ci\" : replace text inside \"…\"",
        note: "Even if your cursor starts BEFORE the opening quote on the same line, `ci\"` jumps right inside!",
      },
      explanation: buildExplanation({
        mode: "textobj",
        title: "Change Inside Quotes ci\"",
        paragraphs: [
          "Changing a string literal `" + "hello" + "` to `" + "world" + "` manually requires moving inside the quotes and counting deletions.",
          "`ci\"` does it in 3 strokes from anywhere on the line (before or inside the quotes) while preserving the `\"` pair!",
        ],
        formula: "ci\"<text>Esc  ⇒  \"<text>\"",
        note: "Works identically for single quotes `ci'` and backticks `ci\\``.",
        before: 'msg = "hello"',
        after: 'msg = "world"',
        keys: 'ci"worldEsc',
        par: 9,
        naive: 15,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const keys = ["msg", "name", "city", "pet", "color", "tag", "title"];
          const olds = ["hello", "draft", "none", "old_id", "empty", "guest"];
          const news = ["world", "final", "ready", "frog", "green", "star"];
          const k = idx === 0 ? "msg" : rng.pick(keys);
          const o = idx === 0 ? "hello" : rng.pick(olds);
          const n = idx === 0 ? "world" : rng.pick(news);
          const sc = idx === 0 ? 0 : rng.int(0, k.length + 4 + o.length);
          const seq = ["c", "i", '"', ...n, "Escape"];
          return {
            key: `ciq-${k}-${o}-${n}-${sc}`,
            stageLabel: idx === 0 ? "Inside Quotes" : `ci" #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [`${k} = "${o}"`],
            targetLines: [`${k} = "${n}"`],
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: sc,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["c", "d", "i", "a", '"', "Escape", "u"],
            charChips: [n, "ok"],
            goalLabel: `ci" → "${n}" + Esc`,
          };
        }),
    },
    {
      id: "vim-di-quotes",
      tier: "ug",
      icon: "🧹",
      title: "Delete Inside di\" & Around da\"",
      prompt: "Empty a string with di\" or erase the quotes too with da\"!",
      speech: {
        en: "Use d i quote to empty quotes or d a quote to remove the entire quoted string!",
        fr: "Utilise d i guillemet pour vider les guillemets ou d a guillemet pour tout supprimer !",
        zh: "用 di\" 清空引号里的内容，或用 da\" 连引号一起删掉！",
        yue: "用 di\" 清空引號入面嘅字，或者用 da\" 連引號一齊刪走！",
      },
      biggerIdea: {
        summary: "Inner (`di\"`) leaves `\"\"` behind as an empty string; Around (`da\"`) removes the quotation marks as well!",
        formula: 'di" → ""   |   da" → (quotes removed)',
        note: "Pair `i` vs `a` cleanly across quotes, parens, and brackets.",
      },
      explanation: buildExplanation({
        mode: "textobj",
        title: "Delete Inside di\" & Around da\"",
        paragraphs: [
          "Sometimes you want an empty placeholder `\"\"` (`di\"`), and other times you want to erase the entire quoted argument (`da\"`).",
          "The only difference is choosing `i` (inner) vs `a` (around) right after `d`.",
        ],
        formula: 'di" keeps quotes   |   da" deletes quotes',
        note: "Stays in Normal mode after deleting.",
        before: 'tag = "remove"',
        after: 'tag = ""',
        keys: 'di"',
        par: 3,
        naive: 10,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const vars = ["tag", "note", "hint", "err", "log", "warn"];
          const vals = ["temp", "debug", "old", "unused", "trash", "wip"];
          const v = idx === 0 ? "tag" : rng.pick(vars);
          const val = idx === 0 ? "temp" : rng.pick(vals);
          const around = idx >= 25 && rng.int(0, 1) === 1;
          const sc = idx === 0 ? v.length + 5 : rng.int(0, v.length + 4 + val.length);
          const line = `${v} = "${val}"`;
          const target = around ? `${v} = ` : `${v} = ""`;
          const seq = ["d", around ? "a" : "i", '"'];
          return {
            key: `diq-${line}-${around ? "a" : "i"}-${sc}`,
            stageLabel: idx === 0 ? "Clear Quotes" : `${around ? 'da"' : 'di"'} #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [line],
            targetLines: [target],
            startRow: 0,
            startCol: sc,
            par: 3,
            parSeq: seq,
            deckKeys: ["d", "i", "a", '"', "u"],
            goalLabel: around ? 'Delete quotes too with da"' : 'Empty quotes with di"',
          };
        }),
    },
    {
      id: "vim-ci-parens",
      tier: "ug",
      icon: "🔵",
      title: "Change Inside Parens ci(",
      prompt: "Swap function call arguments inside (...) cleanly using ci(!",
      speech: {
        en: "Press c i open-paren to replace everything inside parentheses cleanly!",
        fr: "Appuie sur c i parenthèse pour remplacer tout l'intérieur des parenthèses !",
        zh: "按 c i 左括号，优雅地替换圆括号里的全部参数！",
        yue: "撳 c i 左括號，輕鬆換走圓括號入面嘅所有參數！",
      },
      biggerIdea: {
        summary: "Function calls wrap arguments in `(...)`. `ci(` finds the enclosing parentheses—even nested ones—and swaps their interior!",
        formula: "ci(  ≡  ci)  ≡  cib : change inside (…)",
        note: "Works even if you start before the `(` on the same line.",
      },
      explanation: buildExplanation({
        mode: "textobj",
        title: "Change Inside Parens ci(",
        paragraphs: [
          "Refactoring `move(10, 20)` to `move(x, y)` only requires `ci(`, typing `x, y`, and tapping `Esc`.",
          "Both `(` and `)` refer to the exact same parenthesis pair text object.",
        ],
        formula: "ci(<args>)Esc  ⇒  fn(<args>)",
        note: "Similarly, `di(` empties `(a, b)` to `()`, and `da(` removes the parens too.",
        before: "step(1, 2, 3)",
        after: "step(n)",
        keys: "ci(nEsc",
        par: 5,
        naive: 12,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const fns = ["draw", "move", "plot", "sum", "calc", "jump", "wait", "scale"];
          const olds = ["10, 20", "a, b, c", "999", "0, 0", "x + y", "old_arg"];
          const news = ["x", "k", "42", "n", "pos", "v"];
          const fn = idx === 0 ? "draw" : rng.pick(fns);
          const o = idx === 0 ? "10, 20" : rng.pick(olds);
          const n = idx === 0 ? "x" : rng.pick(news);
          const sc = fn.length + 1 + (idx === 0 ? 2 : rng.int(0, o.length - 1));
          const seq = ["c", "i", "(", ...n, "Escape"];
          return {
            key: `cip-${fn}-${o}-${n}-${sc}`,
            stageLabel: idx === 0 ? "Inside Parens" : `ci( #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [`${fn}(${o})`],
            targetLines: [`${fn}(${n})`],
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: sc,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["c", "d", "i", "a", "(", "Escape", "u"],
            charChips: [n, "0"],
            goalLabel: `ci( → (${n}) + Esc`,
          };
        }),
    },
    {
      id: "vim-di-brackets",
      tier: "ug",
      icon: "🧰",
      title: "Array Brackets ci[ & di[",
      prompt: "Clear or rewrite array elements inside [...] using di[ and ci[!",
      speech: {
        en: "Use c i bracket or d i bracket to edit items inside square brackets!",
        fr: "Utilise c i crochet ou d i crochet pour modifier ce qui est entre crochets !",
        zh: "用 ci[ 或 di[ 快速修改方括号里的数组元素！",
        yue: "用 ci[ 或者 di[ 快速修改方括號入面嘅陣列元素！",
      },
      biggerIdea: {
        summary: "Every delimiter family in code—`\"…\"`, `(…)`, `[…]`, `{…}`—follows the exact same `verb + i/a + delimiter` rule!",
        formula: "ci[ / di[  targets inside [...]",
        note: "Once you learn the pattern, you know all four delimiter types automatically.",
      },
      explanation: buildExplanation({
        mode: "textobj",
        title: "Array Brackets ci[ & di[",
        paragraphs: [
          "Lists and array indices use square brackets `[...]`. Pair `c` or `d` with `i[` to swap or empty list contents in 3 strokes.",
          "To clear a list to `[]`, `di[` removes everything between `[` and `]` while keeping the brackets intact.",
        ],
        formula: "arr[old] --(ci[new)--> arr[new]",
        note: "Works from any index inside the brackets.",
        before: "nums = [1, 2, 3]",
        after: "nums = [9]",
        keys: "ci[9Esc",
        par: 5,
        naive: 11,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const names = ["nums", "grid", "list", "row", "tags", "pts"];
          const olds = ["1, 2, 3", "a, b", "10, 20", "0, 1, 2", "x, y"];
          const news = ["9", "0", "7", "5", "42", ""];
          const name = idx === 0 ? "nums" : rng.pick(names);
          const o = idx === 0 ? "1, 2, 3" : rng.pick(olds);
          const n = idx === 0 ? "9" : rng.pick(news);
          const sc = name.length + 4 + (idx === 0 ? 2 : rng.int(0, o.length - 1));
          const seq = n === "" ? ["d", "i", "["] : ["c", "i", "[", ...n, "Escape"];
          return {
            key: `cibr-${name}-${o}-${n}-${sc}`,
            stageLabel: idx === 0 ? "Brackets ci[" : `Brackets #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [`${name} = [${o}]`],
            targetLines: [`${name} = [${n}]`],
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: sc,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["c", "d", "i", "[", "Escape", "u"],
            charChips: n ? [n] : ["0"],
            goalLabel: n === "" ? "Clear list with di[" : `ci[ → [${n}] + Esc`,
          };
        }),
    },
    {
      id: "vim-yiw-paste",
      tier: "ug",
      icon: "📋",
      title: "Yank Word yiw & Paste",
      prompt: "Copy any identifier with yiw and paste it into the target line with p!",
      speech: {
        en: "Press y i w to yank a whole word into your register, then move and press p to paste it!",
        fr: "Appuie sur y i w pour copier tout un mot, déplace-toi et appuie sur p pour coller !",
        zh: "按 y i w 复制整个单词，移动到目标位置再按 p 粘贴！",
        yue: "撳 y i w 複製成個字，移過去再撳 p 貼出嚟！",
      },
      biggerIdea: {
        summary: "Combining `y` (yank) with `iw` copies a full identifier from anywhere inside it, ready to paste with `p` or `P`!",
        formula: "yiw + motion + p",
        note: "Charwise yanks paste right next to your cursor (unlike linewise `yy`).",
      },
      explanation: buildExplanation({
        mode: "textobj",
        title: "Yank Word yiw & Paste",
        paragraphs: [
          "You don't need to move to the beginning of a variable name just to copy it: `yiw` yanks the entire inner word from wherever you sit.",
          "Then hop to your destination and press `p` (paste after cursor) or `P` (paste before cursor).",
        ],
        formula: "yiw (charwise register) + p",
        note: "Pairs well with `$` + `p` or `f=` + `p`.",
        before: "frog\nhop: ",
        after: "frog\nhop: frog",
        keys: "yiwj$p",
        par: 6,
        naive: 11,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const words = ["frog", "star", "moon", "kite", "beam", "spark", "gold"];
          const labels = ["say:", "go:", "tag:", "id:", "key:"];
          const w = idx === 0 ? "frog" : rng.pick(words);
          const lbl = idx === 0 ? "say:" : rng.pick(labels);
          const sc = idx === 0 ? 1 : rng.int(0, w.length - 1);
          const seq = ["y", "i", "w", "j", "$", "p"];
          return {
            key: `yiwp-${w}-${lbl}-${sc}`,
            stageLabel: idx === 0 ? "Yank Word" : `yiw #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [w, `${lbl} `],
            targetLines: [w, `${lbl} ${w}`],
            startRow: 0,
            startCol: sc,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["y", "i", "w", "j", "$", "p", "u"],
            goalLabel: `yiw "${w}" & paste on line 2`,
          };
        }),
    },
    {
      id: "vim-match-percent",
      tier: "ug",
      icon: "🔀",
      title: "Bracket Jump % & ci{",
      prompt: "Hop across matching () or {} pairs with % and rewrite brace bodies with ci{!",
      speech: {
        en: "Use percent to leap to the matching bracket, or c i brace to rewrite inside curly braces!",
        fr: "Utilise pourcent pour sauter à la parenthèse correspondante, ou c i accolade pour réécrire l'intérieur !",
        zh: "按百分号 % 在成对括号间跳转，或用 ci{ 替换大括号里的内容！",
        yue: "撳百分號 % 喺配對括號之間跳，或者用 ci{ 換走大括號入面嘅內容！",
      },
      biggerIdea: {
        summary: "`%` finds the matching opening or closing `( )`, `[ ]`, or `{ }`—even across nested pairs! And `ci{` edits inside curly braces in 3 strokes.",
        formula: "% : matching ( ) / [ ] / { }   |   ci{ : edit inside {…}",
        note: "Essential for navigating Lisp S-expressions and C/JS/JSON blocks.",
      },
      explanation: buildExplanation({
        mode: "textobj",
        title: "Bracket Jump % & ci{",
        paragraphs: [
          "Lost in nested parentheses or curly braces? Pressing `%` jumps directly to the partner bracket matching the one under (or next to) your cursor.",
          "Meanwhile, `ci{` / `di{` applies text-object surgery inside `{...}`.",
        ],
        formula: "% jumps depth-balanced partner",
        note: "Try `%` on Lisp `(+ 1 (* 2 3))` to verify every parenthesis balances!",
        before: "fn() { old }",
        after: "fn() { ok }",
        keys: "ci{okEsc",
        par: 6,
        naive: 12,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const isJump = idx % 2 === 1;
          if (isJump) {
            const vs = ["a", "b", "c", "x", "y", "z", "m", "n", "p", "q"];
            const fns = ["fn", "map", "calc", "plot", "sum", "step"];
            const v1 = rng.pick(vs);
            const v2 = rng.pick(vs.filter((x) => x !== v1));
            const fn1 = rng.pick(fns);
            const fn2 = rng.pick(fns.filter((x) => x !== fn1));
            const k = rng.int(1, 9);
            const exprs = [
              `(+ ${k} (* ${v1} ${v2}))`,
              `((${v1} + ${v2}) * ${k})`,
              `${fn1}(${fn2}(${v1}), ${v2})`,
              `{ ${v1}: [${k}, ${v2}], ${v2}: 3 }`,
              `${fn1}(${v1}, (${fn2} ${k} ${v2}))`,
            ];
            const line = rng.pick(exprs);
            const openCol = line.search(/[({[]/);
            let depth = 0;
            let closeCol = openCol;
            const openCh = line[openCol];
            const closeCh = openCh === "(" ? ")" : openCh === "{" ? "}" : "]";
            for (let i = openCol; i < line.length; i++) {
              if (line[i] === openCh) depth++;
              else if (line[i] === closeCh) {
                depth--;
                if (depth === 0) {
                  closeCol = i;
                  break;
                }
              }
            }
            const rev = rng.int(0, 1) === 1;
            return {
              key: `pct-${line}-${rev ? 1 : 0}`,
              stageLabel: `Match % #${idx + 1}`,
              tierLabel: tierLabel(idx),
              lines: [line],
              startRow: 0,
              startCol: rev ? closeCol : openCol,
              targetCursor: [0, rev ? openCol : closeCol],
              par: 1,
              parSeq: ["%"],
              deckKeys: ["%", "h", "l", "f"],
              goalLabel: "Jump to matching bracket with %",
            };
          }
          const headers = ["fn()", "box", "obj", "cfg", "set"];
          const olds = ["old", "1, 2", "x = 0", "err", "wip"];
          const news = ["ok", "7", "done", "1", "yes"];
          const h = idx === 0 ? "fn()" : rng.pick(headers);
          const o = idx === 0 ? "old" : rng.pick(olds);
          const n = idx === 0 ? "ok" : rng.pick(news);
          const sc = h.length + 2 + (idx === 0 ? 1 : rng.int(0, o.length - 1));
          const seq = ["c", "i", "{", ...n, "Escape"];
          return {
            key: `cibrace-${h}-${o}-${n}-${sc}`,
            stageLabel: idx === 0 ? "Braces ci{" : `ci{ #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [`${h} {${o}}`],
            targetLines: [`${h} {${n}}`],
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: sc,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["c", "i", "{", "%", "Escape", "u"],
            charChips: [n, "ok"],
            goalLabel: `ci{ → {${n}} + Esc`,
          };
        }),
    },
  ];

  S.registerUnit("vim", "u4-text-objects", chapters);
})();
