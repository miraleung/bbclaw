/* Unit 8 (Extra Material): Championship Vim-Golf Holes across All Tiers (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyVimKit;
  const { mount, buildExplanation, tierLabel } = K;

  const chapters = [
    {
      id: "golf-extra-pond-maze",
      tier: "3-6",
      isExtra: true,
      icon: "🐸",
      title: "Extra: Pond Hop Relay",
      prompt: "Hop down with j and leap across words with w to land Frog right on the lily flag!",
      speech: {
        en: "Use j and w to hop down a line and leap forward to the target word!",
        fr: "Utilise j et w pour descendre d'une ligne et sauter jusqu'au mot cible !",
        zh: "用 j 向下跳一行，再用 w 向前跳单词到达终点旗帜！",
        yue: "用 j 落下一行，再用 w 向前跳去目標個字！",
      },
      biggerIdea: {
        summary: "Combining vertical hops (`j`/`k`) with word leaps (`w`/`b`) lets Frog reach anywhere on a 2D page in just 2 or 3 strokes!",
        formula: "j + w  reaches row & word fast",
        note: "Remember: `w` is way faster than tapping `l` across spaces!",
      },
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const adjs = ["sunny", "warm", "blue", "soft", "cool", "bright", "calm", "misty"];
          const nouns1 = ["pond", "rain", "sky", "moss", "lake", "creek", "brook", "marsh"];
          const nouns2 = ["frog", "duck", "star", "fox", "fish", "swan", "toad", "otter"];
          const verbs = ["hops", "swims", "shines", "runs", "glides", "dives", "leaps", "sings"];
          const c2s = ["green", "little", "gold", "red", "pink", "white", "swift", "bold"];
          const lines = idx === 0
            ? ["sunny pond", "green frog hops"]
            : [`${rng.pick(adjs)} ${rng.pick(nouns1)}`, `${rng.pick(c2s)} ${rng.pick(nouns2)} ${rng.pick(verbs)}`];
          const words = lines[1].split(" ");
          const wIdx = idx === 0 ? 2 : rng.int(1, words.length - 1);
          let col = 0;
          for (let i = 0; i < wIdx; i++) col += words[i].length + 1;
          const seq = ["j", ...Array(wIdx).fill("w")];
          return {
            key: `expond-${lines.join("|")}-${wIdx}`,
            stageLabel: idx === 0 ? "Pond Relay" : `Relay #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            startRow: 0,
            startCol: 0,
            targetCursor: [1, col],
            par: seq.length,
            parSeq: seq,
            deckKeys: ["h", "j", "k", "l", "w", "b"],
            goalLabel: `Hop to "${words[wIdx]}" on line 2`,
          };
        }),
    },
    {
      id: "golf-extra-spellcheck",
      tier: "7-12",
      isExtra: true,
      icon: "🩹",
      title: "Extra: Typo Zap Relay",
      prompt: "Jump straight to the typo with f<ch> and swap it in place with r<ch>!",
      speech: {
        en: "Snipe the typo character with f and fix it immediately with r!",
        fr: "Vise la faute avec f et corrige-la tout de suite avec r !",
        zh: "用 f 精准跳到错字位置，再用 r 立即原地替换修正！",
        yue: "用 f 精準跳去錯字位，再用 r 即刻原地換走！",
      },
      biggerIdea: {
        summary: "Chaining `f<bad>` + `r<good>` fixes a mid-line typo in 4 strokes flat—zero arrow mashing and zero Insert mode!",
        formula: "f<bad> + r<good> = 4 strokes",
        note: "This 2-step combo is a daily habit for fast editors.",
      },
      explanation: buildExplanation({
        mode: "motion",
        title: "Extra: Typo Zap Relay",
        paragraphs: [
          "Don't hold `l` to reach a wrong letter mid-line: `f<bad>` lands directly on it in 2 strokes.",
          "Then `r<good>` swaps it in place in 2 more strokes while staying in Normal mode.",
        ],
        formula: "f<bad>r<good> (4 strokes)",
        note: "Notice the cursor never enters Insert mode.",
        before: "happy frxg",
        after: "happy frog",
        keys: "fxro",
        par: 4,
        naive: 11,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const adjs = ["happy", "sunny", "green", "bright", "clever", "warm", "calm", "swift", "little", "golden"];
          const nouns = ["frog", "pond", "leaf", "star", "bird", "bread", "river", "cloud", "kite", "tiger"];
          const good = idx === 0 ? "happy frog" : `${rng.pick(adjs)} ${rng.pick(nouns)}`;
          const adjLen = good.indexOf(" ");
          const pos = idx === 0 ? 8 : rng.int(adjLen + 1, good.length - 1);
          const badOpts = ["x", "z", "q", "k", "j"].filter((c) => !good.includes(c));
          const bad = idx === 0 ? "x" : rng.pick(badOpts);
          const broken = good.slice(0, pos) + bad + good.slice(pos + 1);
          const rightCh = good[pos];
          const seq = ["f", bad, "r", rightCh];
          return {
            key: `exzap-${good}-${bad}-${pos}`,
            stageLabel: idx === 0 ? "Typo Zap" : `Zap #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [broken],
            targetLines: [good],
            startRow: 0,
            startCol: 0,
            par: 4,
            parSeq: seq,
            deckKeys: ["f", "r", "x", "u"],
            charChips: [bad, rightCh],
            goalLabel: `f${bad} then r${rightCh}`,
          };
        }),
    },
    {
      id: "golf-extra-swap-lines",
      tier: "hs",
      isExtra: true,
      icon: "🔀",
      title: "Extra: Line Swap ddp",
      prompt: "Swap two out-of-order lines in 3 keystrokes using dd followed by p!",
      speech: {
        en: "Press d twice to cut a line, then p to put it right below—swapping two lines in 3 strokes!",
        fr: "Appuie deux fois sur d pour couper la ligne, puis p pour la coller dessous : deux lignes échangées en 3 frappes !",
        zh: "连按两次 d 剪切当前行，再按 p 贴到下一行后面，3 键完成两行互换！",
        yue: "連撳兩次 d 剪走呢行，再撳 p 貼落下面，3 下搞掂兩行調轉！",
      },
      biggerIdea: {
        summary: "`dd` cuts the current line and moves the cursor onto the next line; `p` pastes the cut line right below it—swapping lines in 3 strokes!",
        formula: "ddp : swap(line[r], line[r+1])",
        note: "Similarly, `xp` swaps two adjacent characters in 2 strokes!",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Extra: Line Swap ddp",
        paragraphs: [
          "One of Vim's neatest idioms is `ddp`: `dd` removes line 1 into the unnamed register and drops the cursor onto line 2.",
          "Then `p` puts the register linewise right BELOW line 2—swapping them cleanly!",
        ],
        formula: "ddp = 3 strokes line swap",
        note: "No temp variables or copy-paste mouse dragging!",
        before: "second\nfirst",
        after: "first\nsecond",
        keys: "ddp",
        par: 3,
        naive: 9,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const names = ["a", "b", "c", "x", "y", "z", "step", "pos", "top", "end"];
          let top, bot;
          if (idx === 0) {
            top = "second";
            bot = "first";
          } else {
            const n1 = rng.pick(names);
            const n2 = rng.pick(names.filter((x) => x !== n1));
            const v1 = rng.int(1, 19);
            const v2 = rng.int(20, 49);
            top = `${n2} = ${v2}`;
            bot = `${n1} = ${v1}`;
          }
          const sc = idx === 0 ? 0 : rng.int(0, Math.min(3, top.length - 1));
          return {
            key: `exddp-${top}-${bot}-${sc}`,
            stageLabel: idx === 0 ? "Swap ddp" : `ddp #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [top, bot],
            targetLines: [bot, top],
            startRow: 0,
            startCol: sc,
            par: 3,
            parSeq: ["d", "d", "p"],
            deckKeys: ["d", "p", "j", "k", "u"],
            goalLabel: "Swap both lines with ddp",
          };
        }),
    },
    {
      id: "golf-extra-csv-clean",
      tier: "ug",
      isExtra: true,
      icon: "📊",
      title: "Extra: Quoted Field Swap",
      prompt: "Jump to the second quoted field with f\" and update it using ci\"!",
      speech: {
        en: "Jump to a quoted field and replace its contents with c i quote!",
        fr: "Saute vers un champ entre guillemets et remplace son contenu avec c i guillemet !",
        zh: "用字符定位跳到引号字段内部，再用 ci\" 精准替换字段值！",
        yue: "用跳字元掣去到引號欄位入面，再用 ci\" 精準換走欄位內容！",
      },
      biggerIdea: {
        summary: "When a line has two quoted strings `\"a\", \"old\"`, hopping to the second with `2f\"` or `;` lets `ci\"` target just the second field!",
        formula: "ci\" targets the quote pair enclosing or following cursor",
        note: "Combine `f\"` + `;` to navigate multi-field CSV or JSON rows effortlessly.",
      },
      explanation: buildExplanation({
        mode: "textobj",
        title: "Extra: Quoted Field Swap",
        paragraphs: [
          "On lines with multiple strings like `\"key\": \"old\"`, `ci\"` acts on the first pair if you start at col 0.",
          "Pressing `f:` first jumps past the key so `ci\"` edits the value string cleanly!",
        ],
        formula: 'f: + ci"<val>Esc',
        note: "Using `:` as a landmark saves counting quote pairs.",
        before: '"id": "old"',
        after: '"id": "42"',
        keys: 'f:ci"42Esc',
        par: 8,
        naive: 14,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const keys = ["id", "tag", "ver", "env", "key"];
          const olds = ["old", "wip", "err", "tmp", "v0"];
          const news = ["42", "ok", "v2", "go", "99"];
          const k = idx === 0 ? "id" : rng.pick(keys);
          const o = idx === 0 ? "old" : rng.pick(olds);
          const n = idx === 0 ? "42" : rng.pick(news);
          const seq = ["f", ":", "c", "i", '"', ...n, "Escape"];
          return {
            key: `excsv-${k}-${o}-${n}`,
            stageLabel: idx === 0 ? "JSON Value" : `JSON #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [`"${k}": "${o}"`],
            targetLines: [`"${k}": "${n}"`],
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["f", ":", "c", "i", '"', "Escape", "u"],
            charChips: [":", n],
            goalLabel: `f: then ci" → "${n}"`,
          };
        }),
    },
    {
      id: "golf-extra-bullet-list",
      tier: "ms",
      isExtra: true,
      icon: "📝",
      title: "Extra: Prefix Every Line",
      prompt: "Turn plain lines into a bulleted list with I- ␣ Esc and j .!",
      speech: {
        en: "Use capital I to insert a bullet prefix on line 1, press Escape, then repeat with j and dot!",
        fr: "Utilise I majuscule pour ajouter un tiret devant la ligne 1, Échap, puis répète avec j et point !",
        zh: "用大写 I 在第一行行首加上列表符号并按 Esc，再用 j 和 . 重复添加到下一行！",
        yue: "用大楷 I 喺第一行頭加列表符號再撳 Esc，再用 j 同 . 重複加落下一行！",
      },
      biggerIdea: {
        summary: "Like `A` at the end, `I` inserts at the start of any line—making `I- <Esc>` + `j.` a universal prefixing pattern!",
        formula: "I<prefix>Esc + j + .",
        note: "Works on any indentation level.",
      },
      explanation: buildExplanation({
        mode: "dot",
        title: "Extra: Prefix Every Line",
        paragraphs: [
          "To add `- ` before every item, start at line 1 with `I- <Esc>`.",
          "Step to the next line with `j` and tap `.` to prefix it too!",
        ],
        formula: "I- ␣Esc  +  j  +  .",
        note: "Notice the space chip (`␣`) adds the space after `-`.",
        before: "milk\neggs",
        after: "- milk\n- eggs",
        keys: "I- ␣Escj.",
        par: 6,
        naive: 12,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const items = ["milk", "eggs", "oats", "pears", "plums", "tea", "rice", "figs"];
          const a = idx === 0 ? "milk" : rng.pick(items);
          const b = idx === 0 ? "eggs" : rng.pick(items.filter((x) => x !== a));
          const pfx = idx === 0 ? "- " : rng.pick(["- ", "* ", "# "]);
          const seq = ["I", ...pfx, "Escape", "j", "."];
          return {
            key: `exbul-${a}-${b}-${pfx}`,
            stageLabel: idx === 0 ? "Bullet List" : `List #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [a, b],
            targetLines: [`${pfx}${a}`, `${pfx}${b}`],
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["I", "j", ".", "Escape", "u"],
            charChips: [pfx, "-", "*"],
            goalLabel: `I"${pfx}" Esc then j .`,
          };
        }),
    },
    {
      id: "golf-extra-indent-fix",
      tier: "ms",
      isExtra: true,
      icon: "⇥",
      title: "Extra: Re-Indent Block",
      prompt: "Align a multi-line block cleanly with V + j + > in 3 strokes!",
      speech: {
        en: "Select both lines using capital V and j, then press greater-than to indent the whole block!",
        fr: "Sélectionne les deux lignes avec V majuscule et j, puis appuie sur supérieur pour les indenter !",
        zh: "用大写 V 和 j 选中两行代码块，再按大于号 > 一次对齐缩进！",
        yue: "用大楷 V 同 j 揀中兩行程式碼，再撳大於號 > 一次過對齊縮排！",
      },
      biggerIdea: {
        summary: "Linewise Visual `V` + `j` + `>` indents any selected span in 3 strokes without touching Insert mode.",
        formula: "Vj> (3 strokes for 2-line indent)",
        note: "Use `VG>` to indent from here to the bottom of the file.",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Extra: Re-Indent Block",
        paragraphs: [
          "Selecting multiple lines in `V` mode and pressing `>` shifts every selected line right by 2 spaces.",
          "It's faster and cleaner than editing each line individually.",
        ],
        formula: "V + motion + >  indents block",
        note: "Use `<` to shift left instead.",
        before: "a = 1\nb = 2",
        after: "  a = 1\n  b = 2",
        keys: "Vj>",
        par: 3,
        naive: 8,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const stmts = ["a = 1", "b = 2", "c = 3", "run()", "win()", "go = 1", "ok = 2"];
          const s1 = idx === 0 ? "a = 1" : rng.pick(stmts);
          const s2 = idx === 0 ? "b = 2" : rng.pick(stmts.filter((s) => s !== s1));
          const extra = idx >= 25 ? rng.pick(stmts.filter((s) => s !== s1 && s !== s2)) : null;
          const lines = extra ? [s1, s2, extra] : [s1, s2];
          const targetLines = lines.map((l) => `  ${l}`);
          const seq = extra ? ["V", "2", "j", ">"] : ["V", "j", ">"];
          return {
            key: `exind-${lines.join("|")}`,
            stageLabel: idx === 0 ? "Indent Vj>" : `Block > #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["V", "j", "2", ">", "<", "u"],
            goalLabel: `Indent ${lines.length} lines with V + >`,
          };
        }),
    },
    {
      id: "golf-extra-ex-cleanup",
      tier: "phd",
      isExtra: true,
      icon: "🌐",
      title: "Extra: Ex Batch Refactor",
      prompt: "Rename every noisy variable across all lines with :%s/old/new/g!",
      speech: {
        en: "Run colon percent s global to clean up noisy variable names across the entire snippet!",
        fr: "Lance deux-points pourcent s global pour renommer proprement toutes les occurrences d'un coup !",
        zh: "运行全局替换命令 :%s/旧名/新名/g，一次性把代码片段中的旧变量名全部重构！",
        yue: "執行全局替換命令 :%s/舊名/新名/g，一次過重構晒成段程式碼嘅舊變數名！",
      },
      biggerIdea: {
        summary: "Ex substitution scales effortlessly across 3 or 300 lines with zero extra navigation keystrokes.",
        formula: ":%s/old/new/g⏎",
        note: "Pair with `u` for instant atomic rollback.",
      },
      explanation: buildExplanation({
        mode: "golf",
        title: "Extra: Ex Batch Refactor",
        paragraphs: [
          "When refactoring variable names across multiple statements, `:%s/old/new/g` eliminates every navigation stroke.",
          "Remember `%` covers all lines and `g` covers all occurrences per line.",
        ],
        formula: ":%s/old/new/g⏎",
        note: "Always double-check whether `/g` is needed.",
        before: "tmp = tmp + 1\nreturn tmp",
        after: "sum = sum + 1\nreturn sum",
        keys: ":%s/tmp/sum/g⏎",
        par: 14,
        naive: 24,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const olds = ["tmp", "foo", "raw", "val", "bad"];
          const news = ["sum", "bar", "net", "out", "ok"];
          const o = idx === 0 ? "tmp" : rng.pick(olds);
          const n = idx === 0 ? "sum" : rng.pick(news);
          const k = idx === 0 ? 1 : rng.int(1, 9);
          const lines = [`${o} = ${o} + ${k}`, `return ${o}`];
          const targetLines = [`${n} = ${n} + ${k}`, `return ${n}`];
          const cmd = `%s/${o}/${n}/g`;
          const seq = [":", ...cmd, "Enter"];
          return {
            key: `exref-${o}-${n}-${k}`,
            stageLabel: idx === 0 ? "Batch :%s" : `Batch #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: [":", "Escape", "u"],
            charChips: [cmd],
            allowEnter: true,
            goalLabel: `Run :${cmd}⏎`,
          };
        }),
    },
    {
      id: "golf-extra-grand-par",
      tier: "phd",
      isExtra: true,
      icon: "🏆",
      title: "Extra: Grand Master Hole",
      prompt: "Combine ci( and . across two function calls to sink the Grand Master Hole at Par!",
      speech: {
        en: "Use c i open-paren on line 1, Escape, then j and dot on line 2 to sink the Grand Master Hole!",
        fr: "Utilise c i parenthèse sur la ligne 1, Échap, puis j et point sur la ligne 2 pour réussir le trou final !",
        zh: "在第一行用 ci( 改写参数后按 Esc，再 j 和 . 一举拿下终极大满贯洞！",
        yue: "喺第一行用 ci( 改寫參數再撳 Esc，再 j 同 . 一舉拿下終極大滿貫洞！",
      },
      biggerIdea: {
        summary: "Synthesizing delimiter text objects (`ci(`) with dot-repeat (`.`) lets you rewrite two differently sized function calls in minimal strokes!",
        formula: "ci(<arg>)Esc + j + .",
        note: "Notice how `ci(` adapts automatically to longer or shorter arguments on line 2!",
      },
      explanation: buildExplanation({
        mode: "golf",
        title: "Extra: Grand Master Hole",
        paragraphs: [
          "The two calls `plot(10, 20)` and `draw(1, 2, 3)` have different function names AND different argument lengths.",
          "Because `ci(` finds the enclosing parentheses on ANY line, `ci(x)Esc` followed by `j.` solves both in 8 strokes!",
        ],
        formula: "ci(x)Esc + j + . = 8 strokes",
        note: "True Vim-Golf elegance: zero manual cursor positioning!",
        before: "plot(10, 20)\ndraw(1, 2, 3)",
        after: "plot(x)\ndraw(x)",
        keys: "ci(xEscj.",
        par: 7,
        naive: 19,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const fn1s = ["plot", "move", "calc", "step", "run"];
          const fn2s = ["draw", "save", "emit", "send", "show"];
          const a1s = ["10, 20", "a, b", "99, 0", "old_1"];
          const a2s = ["1, 2, 3", "x, y, z", "100", "old_2, 0"];
          const news = ["x", "k", "0", "n", "v"];
          const f1 = idx === 0 ? "plot" : rng.pick(fn1s);
          const f2 = idx === 0 ? "draw" : rng.pick(fn2s);
          const a1 = idx === 0 ? "10, 20" : rng.pick(a1s);
          const a2 = idx === 0 ? "1, 2, 3" : rng.pick(a2s);
          const n = idx === 0 ? "x" : rng.pick(news);
          const lines = [`${f1}(${a1})`, `${f2}(${a2})`];
          const targetLines = [`${f1}(${n})`, `${f2}(${n})`];
          const seq = ["c", "i", "(", ...n, "Escape", "j", "."];
          return {
            key: `exgrand-${f1}-${a1}-${f2}-${a2}-${n}`,
            stageLabel: idx === 0 ? "Grand Par" : `Grand #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines,
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["c", "i", "(", "j", ".", "Escape", "u"],
            charChips: [n],
            goalLabel: `ci(${n}) Esc then j .`,
          };
        }),
    },
  ];

  S.registerUnit("vim", "u8-extra-vim-golf", chapters);
})();
