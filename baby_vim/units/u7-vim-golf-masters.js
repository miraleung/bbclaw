/* Unit 7 (PhD): Vim-Golf Optimization & Minimal-Keystroke Proofs (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyVimKit;
  const { mount, buildExplanation, tierLabel } = K;

  const chapters = [
    {
      id: "golf-find-vs-walk",
      tier: "phd",
      icon: "⛳",
      title: "Golf: df<ch> vs Stepping",
      prompt: "Delete everything up to a delimiter in 3 strokes using df<ch> or dt<ch>!",
      speech: {
        en: "Beat Vim-Golf par by combining d with f or t to delete straight up to a target symbol in 3 strokes!",
        fr: "Bats le par au Vim-Golf en combinant d avec f ou t pour supprimer jusqu'au symbole en 3 frappes !",
        zh: "在 Vim 高尔夫中组合 d 与 f/t，仅用 3 次按键精准删到目标分隔符！",
        yue: "喺 Vim 高爾夫將 d 同 f 或者 t 組合，淨係用 3 下按鍵精準刪到目標符號！",
      },
      biggerIdea: {
        summary: "Stepping `xxxxxx` costs 6–12 strokes; `dt<ch>` (delete till `<ch>`) or `df<ch>` (delete through `<ch>`) costs 3 strokes regardless of span width!",
        formula: "O(1) keystrokes: dt<ch> / df<ch> = 3 strokes",
        note: "`dt)` deletes all parameters up to `)`, keeping `)` intact!",
      },
      explanation: buildExplanation({
        mode: "golf",
        title: "Golf: df<ch> vs Stepping",
        paragraphs: [
          "In Vim-Golf, O(1) delimiter motions beat O(n) character stepping every time.",
          "To turn `fn(extra_long_junk)` into `fn()`, `dt)` costs just 3 strokes from the `e`—completely independent of how long the argument list is.",
        ],
        formula: "dt<ch> = 3 strokes for ANY width n",
        note: "Use `df<ch>` when you want to delete `<ch>` too.",
        before: "fn(long_junk)",
        after: "fn()",
        keys: "dt)",
        par: 3,
        naive: 10,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const junks = [
            "old_arg, beta", "extra_noise", "unused_123", "drop_this", "debug_flag",
            "temp_val", "stale_ptr", "skip_me", "wip_item", "dead_code",
          ];
          const names = ["run", "draw", "calc", "plot", "send", "save", "open", "emit", "load", "test"];
          const fn = idx === 0 ? "run" : rng.pick(names);
          const junk = idx === 0 ? "old_arg, beta" : rng.pick(junks);
          const sc = fn.length + 1;
          const seq = ["d", "t", ")"];
          return {
            key: `gdt-${fn}-${junk}`,
            stageLabel: idx === 0 ? "Golf dt)" : `Golf dt) #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [`${fn}(${junk})`],
            targetLines: [`${fn}()`],
            startRow: 0,
            startCol: sc,
            par: 3,
            parSeq: seq,
            deckKeys: ["d", "t", "f", ")", "u"],
            charChips: [")"],
            goalLabel: "Clear args in 3 keys (dt))",
          };
        }),
    },
    {
      id: "golf-counted-x",
      tier: "phd",
      icon: "🏆",
      title: "Golf: Counted Ndd & Nx",
      prompt: "Compress repeated edits into single counted chords (3x, 4x, 2dd) to score Par!",
      speech: {
        en: "Compress repeated deletions into a single counted command like 3 x or 2 d d to beat par!",
        fr: "Compresse tes suppressions répétées en une seule commande chiffrée comme 3 x ou 2 d d !",
        zh: "把重复删除压缩成带数字的组合指令，例如 3x 或 2dd，轻松达标！",
        yue: "將重複刪除壓縮成帶數字嘅指令，例如 3x 或者 2dd，輕鬆達標！",
      },
      biggerIdea: {
        summary: "Repeating `x` 4 times costs 4 strokes; `4x` costs 2 strokes! Count compression yields logarithmic keystroke complexity `O(log k)` in repetition count `k`.",
        formula: "Cost(kx) = 1 + ⌈log₁₀(k+1)⌉  ≪  k",
        note: "Always look for identical adjacent prefixes or lines you can wipe with `Nx` or `Ndd`.",
      },
      explanation: buildExplanation({
        mode: "golf",
        title: "Golf: Counted Ndd & Nx",
        paragraphs: [
          "Every repeated single-key action can be collapsed by prefixing its repeat count.",
          "Deleting 4 leading `#` markers with `4x` takes 2 strokes instead of 4; deleting 4 lines with `4dd` takes 3 strokes instead of 8.",
        ],
        formula: "4x = 2 strokes  |  4dd = 3 strokes",
        note: "Try `u` to verify the whole counted edit rolls back in 1 stroke.",
        before: "####title",
        after: "title",
        keys: "4x",
        par: 2,
        naive: 4,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const words = ["title", "header", "score", "level", "ready", "speed", "alpha"];
          const chs = ["#", "!", "*", "~", "-"];
          const w = idx === 0 ? "title" : rng.pick(words);
          const ch = idx === 0 ? "#" : rng.pick(chs);
          const cnt = idx === 0 ? 4 : rng.int(3, 6);
          const line = ch.repeat(cnt) + w;
          const seq = [String(cnt), "x"];
          return {
            key: `gnx-${ch}-${cnt}-${w}`,
            stageLabel: idx === 0 ? "Compress 4x" : `Compress ${cnt}x`,
            tierLabel: tierLabel(idx),
            lines: [line],
            targetLines: [w],
            startRow: 0,
            startCol: 0,
            par: 2,
            parSeq: seq,
            deckKeys: ["3", "4", "5", "6", "x", "u"],
            goalLabel: `Delete ${cnt} prefix chars with ${cnt}x`,
          };
        }),
    },
    {
      id: "golf-ci-delimiters",
      tier: "phd",
      icon: "💎",
      title: "Golf: Delimiter Rewrite",
      prompt: "Jump straight to a delimiter with f\" or f( and rewrite inside in minimal strokes!",
      speech: {
        en: "Chain f-find with c i delimiter to reach and rewrite quoted or parenthesized values under par!",
        fr: "Enchaîne f avec c i délimiteur pour atteindre et réécrire une valeur sous le par !",
        zh: "把 f 跳字符与 ci 定界符连成一气，在标准杆内改写引号或括号里的内容！",
        yue: "將 f 搵字元同 ci 定界符連埋一齊用，喺標準桿內改寫引號或括號入面嘅值！",
      },
      biggerIdea: {
        summary: "When your cursor starts far left of a string or call, `ci\"` or `ci(` automatically seeks forward on the line—saving you the `f\"` completely!",
        formula: "ci\" skips leading f\" (saves 2 strokes!)",
        note: "Test it: from column 0 on `x = \"old\"`, `ci\"` jumps right inside the quotes!",
      },
      explanation: buildExplanation({
        mode: "golf",
        title: "Golf: Delimiter Rewrite",
        paragraphs: [
          "Many Vim players instinctively type `f\"lci\"`—paying 3 extra navigation strokes.",
          "In Vim, `ci\"` and `ci(` automatically look forward on the current line when you aren't already inside a pair, saving 2–3 strokes for free!",
        ],
        formula: 'x = "old"  --(ci"newEsc)-->  x = "new"',
        note: "Instant 2-stroke savings on line-start string rewrites.",
        before: 'url = "http://old"',
        after: 'url = "v2"',
        keys: 'ci"v2Esc',
        par: 6,
        naive: 14,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const vars = ["url", "path", "mode", "host", "key", "env"];
          const olds = ["http://old", "debug_v1", "localhost:80", "staging", "draft_0", "legacy"];
          const news = ["v2", "ok", "go", "prod", "live", "api"];
          const v = idx === 0 ? "url" : rng.pick(vars);
          const o = idx === 0 ? "http://old" : rng.pick(olds);
          const n = idx === 0 ? "v2" : rng.pick(news);
          const seq = ["c", "i", '"', ...n, "Escape"];
          return {
            key: `gdelim-${v}-${o}-${n}`,
            stageLabel: idx === 0 ? "Skip f\" Golf" : `Delim #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [`${v} = "${o}"`],
            targetLines: [`${v} = "${n}"`],
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["c", "i", '"', "(", "Escape", "u"],
            charChips: [n],
            goalLabel: `From col 1: ci" → "${n}"`,
          };
        }),
    },
    {
      id: "golf-join-collapse",
      tier: "phd",
      icon: "🗜️",
      title: "Golf: Join & Collapse J",
      prompt: "Collapse a multi-line vertical list onto a single clean line with J and .!",
      speech: {
        en: "Use J and dot to collapse a vertical list onto one single line in minimum keystrokes!",
        fr: "Utilise J et point pour fusionner une liste verticale sur une seule ligne en un minimum de frappes !",
        zh: "用 J 和句号 . 以最少按键把多行竖排列表折叠成一行！",
        yue: "用 J 同句號 . 用最少按鍵將多行直排清單摺埋成一行！",
      },
      biggerIdea: {
        summary: "Collapsing `N` lines with `N` `J` commands (or `J` + `.`) avoids manual `$` + `Delete` loops across every single line break!",
        formula: "NJ  or  J + .  collapses multi-line spans",
        note: "Try `3J` to collapse 3 lines into 1 in just 2 strokes!",
      },
      explanation: buildExplanation({
        mode: "golf",
        title: "Golf: Join & Collapse J",
        paragraphs: [
          "Converting multi-line items into one space-separated row takes 1 stroke per join with `J`—or just 2 strokes total with `NJ`!",
          "Leading whitespace on joined lines is trimmed automatically.",
        ],
        formula: "3J = 2 strokes for 3 lines",
        note: "Also works via `J` followed by `.`!",
        before: "a\n  b\n  c",
        after: "a b c",
        keys: "3J",
        par: 2,
        naive: 9,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const wordPool = [
            "red", "green", "blue", "gold", "pink", "cyan", "warm", "cool",
            "sun", "moon", "star", "sky", "oak", "fern", "moss", "wave",
          ];
          let words;
          if (idx === 0) {
            words = ["red", "green", "blue"];
          } else {
            const count = rng.pick([3, 4]);
            const picked = [];
            while (picked.length < count) {
              const cand = rng.pick(wordPool);
              if (!picked.includes(cand)) picked.push(cand);
            }
            words = picked;
          }
          const pad = idx === 0 ? "  " : " ".repeat(rng.int(1, 3));
          const lines = words.map((w, i) => (i === 0 ? w : pad + w));
          const targetLines = [words.join(" ")];
          const seq = [String(words.length), "J"];
          return {
            key: `gjoin-${words.join("-")}-${pad.length}`,
            stageLabel: idx === 0 ? "Collapse 3J" : `Collapse ${words.length}J`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines,
            startRow: 0,
            startCol: 0,
            par: 2,
            parSeq: seq,
            deckKeys: ["3", "4", "J", ".", "u"],
            goalLabel: `Collapse ${words.length} lines with ${words.length}J`,
          };
        }),
    },
    {
      id: "golf-dot-combo",
      tier: "phd",
      icon: "⚡",
      title: "Golf: Search + Dot Combo",
      prompt: "Pair / + ciw + n + . to refactor scattered tokens under par!",
      speech: {
        en: "Combine search slash, c i w, n for next match, and dot to update scattered matches fast!",
        fr: "Combine barre oblique, c i w, n et point pour corriger des occurrences dispersées sous le par !",
        zh: "把搜索 /、ciw、n 和句号 . 连用，高效重构分散在各行中的符号！",
        yue: "將搜尋 /、ciw、n 同句號 . 連埋一齊用，極速重構散落各行嘅符號！",
      },
      biggerIdea: {
        summary: "`/old<Enter>` + `ciw<new><Esc>` + `n` + `.` requires zero line counting and zero column alignment—just seek, edit, hop, dot!",
        formula: "/old⏎ → ciw<new>Esc → n → .",
        note: "When there are only 2 scattered hits, `n.` beats typing a full `:%s/old/new/g` command!",
      },
      explanation: buildExplanation({
        mode: "golf",
        title: "Golf: Search + Dot Combo",
        paragraphs: [
          "Should you use `:%s/old/new/g` or `/old⏎ ciw<new>Esc n.`? Count the strokes!",
          "For 2 occurrences of a short word, `/old⏎` + `ciw<new>Esc` + `n.` often ties or beats `:%s` while giving visual verification at each match.",
        ],
        formula: "n + . = 2 strokes per extra match",
        note: "If you don't want to change match #3, simply press `n` to skip it!",
        before: "a: bug\nb: ok\nc: bug",
        after: "a: fix\nb: ok\nc: fix",
        keys: "/bug⏎ciwfixEscn.",
        par: 13,
        naive: 22,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const olds = ["bug", "err", "old", "bad", "wip"];
          const news = ["fix", "ok", "new", "top", "end"];
          const o = idx === 0 ? "bug" : rng.pick(olds);
          const n = idx === 0 ? "fix" : rng.pick(news);
          const mid = rng.pick(["ok", "fine", "skip", "pass", "safe"]);
          const lines = [`a: ${o}`, `b: ${mid}`, `c: ${o}`];
          const targetLines = [`a: ${n}`, `b: ${mid}`, `c: ${n}`];
          const seq = ["/", ...o, "Enter", "c", "i", "w", ...n, "Escape", "n", "."];
          return {
            key: `gsd-${o}-${n}-${mid}`,
            stageLabel: idx === 0 ? "Search + ." : `Combo #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines,
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["/", "c", "i", "w", "n", ".", "Escape", "u"],
            charChips: [o, n],
            allowEnter: true,
            goalLabel: `/${o}⏎ ciw ${n} Esc n .`,
          };
        }),
    },
    {
      id: "golf-ex-vs-manual",
      tier: "phd",
      icon: "🧠",
      title: "Golf: One-Shot Ex :%s",
      prompt: "Recognize when :%s/a/b/g beats manual edits on dense multi-occurrence buffers!",
      speech: {
        en: "Use one-shot global substitute when a token appears four or more times across the file!",
        fr: "Utilise le remplacement global :%s quand un mot apparaît quatre fois ou plus dans le fichier !",
        zh: "当同一词出现四次以上时，果断用全局命令 :%s/旧/新/g 一次破标准杆！",
        yue: "當同一個字出現四次以上，果斷用 :%s/舊/新/g 一招過破標準桿！",
      },
      biggerIdea: {
        summary: "Ex `:%s/a/b/g<Enter>` has fixed cost ~`7 + |a| + |b|` strokes, while manual `n.` grows linearly `O(k)` with occurrences `k`. Past the crossover point, `:%s` wins easily!",
        formula: ":%s cost = O(1) in occurrence count k",
        note: "Choosing between `:%s` and `n.` is classic Vim-Golf algorithmic thinking.",
      },
      explanation: buildExplanation({
        mode: "golf",
        title: "Golf: One-Shot Ex :%s",
        paragraphs: [
          "Compare two strategies for replacing `k` occurrences of a token:",
          "Manual `n.` costs `2k` extra strokes after the first edit; `:%s/a/b/g` costs 0 extra strokes as `k` grows from 4 to 400!",
        ],
        formula: "O(1) Ex command  vs  O(k) manual hops",
        note: "Here 4 occurrences make `:%s` cleanly win par!",
        before: "x + x\nx * x",
        after: "y + y\ny * y",
        keys: ":%s/x/y/g⏎",
        par: 10,
        naive: 18,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const pairs = [
            ["x", "y"],
            ["a", "b"],
            ["i", "k"],
            ["n", "m"],
            ["p", "q"],
            ["v", "w"],
          ];
          const [o, n] = idx === 0 ? pairs[0] : rng.pick(pairs);
          const op1 = rng.pick(["+", "-", "*"]);
          const op2 = rng.pick(["*", "+", "/"]);
          const lines = [`${o} ${op1} ${o}`, `${o} ${op2} ${o}`];
          const targetLines = [`${n} ${op1} ${n}`, `${n} ${op2} ${n}`];
          const cmd = `%s/${o}/${n}/g`;
          const seq = [":", ...cmd, "Enter"];
          return {
            key: `gex-${o}-${n}-${op1}-${op2}`,
            stageLabel: idx === 0 ? "O(1) :%s" : `:%s #${idx + 1}`,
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
            goalLabel: `Replace all 4 with :${cmd}⏎`,
          };
        }),
    },
    {
      id: "golf-visual-block-prune",
      tier: "phd",
      icon: "🎨",
      title: "Golf: Visual Range Cut",
      prompt: "Prune everything from the current line to the bottom in 3 strokes with V + G + d!",
      speech: {
        en: "Combine capital V, capital G, and d to delete from the current line to the bottom in 3 keys!",
        fr: "Combine V majuscule, G majuscule et d pour tout couper jusqu'en bas en 3 touches !",
        zh: "组合大写 V、大写 G 和 d，仅用 3 键删掉从当前行到文末的所有内容！",
        yue: "組合大楷 V、大楷 G 同 d，淨係用 3 粒掣刪走由呢行去到檔案尾嘅全部內容！",
      },
      biggerIdea: {
        summary: "Never count 10 lines for `10dd`: `VG d` (or `dG`!) selects down to the end of the file in O(1) strokes regardless of file length!",
        formula: "dG (2 strokes!)  ≡  VGd (3 strokes)",
        note: "Try `dG` for an Eagle when `Par` is 3 (`VGd`)!",
      },
      explanation: buildExplanation({
        mode: "golf",
        title: "Golf: Visual Range Cut",
        paragraphs: [
          "Combining linewise motions like `G` with operators (`dG`) or Visual Line (`VGd`) deletes an entire tail block without counting lines.",
          "`VGd` lets you preview the highlight in 3 strokes; `dG` does it blind in 2 strokes (Eagle!).",
        ],
        formula: "VGd (3 keys)  |  dG (2 keys Eagle!)",
        note: "Same trick works upward with `dgg`!",
        before: "keep\ndrop1\ndrop2\ndrop3",
        after: "keep",
        keys: "jVGd",
        par: 4,
        naive: 9,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const keeps = ["keep_me", "result = 42", "header()", "main = 1", "final()"];
          const keep = idx === 0 ? "keep_me" : rng.pick(keeps);
          const countDrop = idx === 0 ? 3 : rng.int(2, 4);
          const drops = Array.from({ length: countDrop }, (_, k) => `trash_${(idx + k) % 9}_line`);
          const lines = [keep, ...drops];
          const seq = ["j", "V", "G", "d"];
          return {
            key: `gvgd-${keep}-${drops.join("|")}`,
            stageLabel: idx === 0 ? "Tail Cut VGd" : `VGd #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines: [keep],
            startRow: 0,
            startCol: 0,
            par: 4,
            parSeq: seq,
            deckKeys: ["j", "V", "G", "d", "u"],
            goalLabel: "Cut tail lines (j V G d, or j d G for Eagle!)",
          };
        }),
    },
    {
      id: "golf-multi-line-boss",
      tier: "phd",
      icon: "👑",
      title: "Golf: Multi-Step Boss Hole",
      prompt: "Chain motions, text objects, and dot-repeat to beat the Championship Vim-Golf Par!",
      speech: {
        en: "Combine everything you learned—motions, text objects, and dot-repeat—to clear the Boss Hole at Par!",
        fr: "Combine mouvements, objets texte et point pour réussir le trou final au par !",
        zh: "综合运用移动、文本对象与点重复，挑战终极 Vim 高尔夫标准杆！",
        yue: "綜合運用移動、文字物件同點重複，挑戰終極 Vim 高爾夫標準桿！",
      },
      biggerIdea: {
        summary: "True Vim mastery isn't memorizing rare commands—it's chaining 3–4 simple primitives (`f`, `ciw`, `J`, `.`) cleanly without wasted moves!",
        formula: "Chain = Seek + TextObject + Esc + Repeat",
        note: "Can you beat `Par` by finding an even shorter chord?",
      },
      explanation: buildExplanation({
        mode: "golf",
        title: "Golf: Multi-Step Boss Hole",
        paragraphs: [
          "In real coding, you rarely perform one isolated edit—you jump, fix an inner value, move, and join or repeat.",
          "Plan the shortest sequence before pressing the first key: e.g. `ci\"ok<Esc>` then `j` + `.`!",
        ],
        formula: 'ci"okEsc + j + .  updates two quoted fields',
        note: "Notice `.` replays `ci\"ok<Esc>` even on line 2!",
        before: 'a = "bad"\nb = "worse"',
        after: 'a = "ok"\nb = "ok"',
        keys: 'ci"okEscj.',
        par: 8,
        naive: 18,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const k1s = ["a", "x", "p", "m", "t"];
          const k2s = ["b", "y", "q", "n", "u"];
          const bad1s = ["bad", "old", "wip", "off", "err"];
          const bad2s = ["worse", "stale", "broken", "wrong", "miss"];
          const goods = ["ok", "go", "v2", "up", "hi"];
          const k1 = idx === 0 ? "a" : rng.pick(k1s);
          const k2 = idx === 0 ? "b" : rng.pick(k2s);
          const b1 = idx === 0 ? "bad" : rng.pick(bad1s);
          const b2 = idx === 0 ? "worse" : rng.pick(bad2s);
          const g = idx === 0 ? "ok" : rng.pick(goods);
          const lines = [`${k1} = "${b1}"`, `${k2} = "${b2}"`];
          const targetLines = [`${k1} = "${g}"`, `${k2} = "${g}"`];
          const seq = ["c", "i", '"', ...g, "Escape", "j", "."];
          return {
            key: `gboss-${k1}-${b1}-${k2}-${b2}-${g}`,
            stageLabel: idx === 0 ? "Boss Hole" : `Boss #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines,
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["c", "i", '"', "j", ".", "Escape", "u"],
            charChips: [g],
            goalLabel: `ci"${g} Esc then j .`,
          };
        }),
    },
  ];

  S.registerUnit("vim", "u7-vim-golf-masters", chapters);
})();
