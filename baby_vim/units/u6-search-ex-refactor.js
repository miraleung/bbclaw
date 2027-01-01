/* Unit 6 (MS): Search (/), Backward Motions & Ex Substitutions (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyVimKit;
  const { mount, buildExplanation, tierLabel } = K;

  const chapters = [
    {
      id: "vim-search-forward",
      tier: "ms",
      icon: "🔍",
      title: "Search /pattern + n",
      prompt: "Leap directly to any word across lines using /pattern + Enter (and n for next)!",
      speech: {
        en: "Press slash, type a search word, and press Enter to jump right to the match!",
        fr: "Appuie sur barre oblique, tape un mot et Entrée pour sauter directement dessus !",
        zh: "按斜杠 / 输入搜索词并回车，直接跳到全文匹配的位置，按 n 跳到下一个！",
        yue: "撳斜線 / 打入搜尋字再撳 Enter，直接跳去搵到嗰格，撳 n 跳去下一個！",
      },
      biggerIdea: {
        summary: "When your target is several lines away, `/word<Enter>` teleports across the whole buffer in one jump—and `n` hops to the next match!",
        formula: "/<pattern>⏎  →  cursor at match  |  n → next",
        note: "N (uppercase) jumps backward to the previous match.",
      },
      explanation: buildExplanation({
        mode: "motion",
        title: "Search /pattern + n",
        paragraphs: [
          "Counting rows with `j` and columns with `w` becomes slow in multi-line code. Searching lets you jump straight by meaning!",
          "Type `/gem` and press Enter (`⏎`): Vim jumps straight to the next `gem`. Tap `n` to hop to the second `gem`.",
        ],
        formula: "/pattern⏎  +  n (next)  |  N (prev)",
        note: "Search wraps around the bottom of the file back to the top.",
        before: "moss\ngold gem",
        after: "gold [g]em",
        keys: "/gem⏎",
        par: 5,
        naive: 9,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const targets = ["gem", "star", "frog", "gold", "key", "bell", "moon"];
          const target = idx === 0 ? "gem" : rng.pick(targets);
          const fillers = ["moss", "leaf", "stone", "cloud", "rain", "fern", "bark"];
          const f1 = rng.pick(fillers);
          const f2 = rng.pick(fillers.filter((f) => f !== f1));
          const twoMatches = idx >= 20 && rng.int(0, 1) === 1;
          const lines = twoMatches
            ? [`${f1} ${target}`, `${f2} tree`, `find ${target} here`]
            : [`${f1} path`, `${f2} ${target} pond`, `tiny ${f1}`];
          const tr = twoMatches ? 2 : 1;
          const tc = lines[tr].indexOf(target);
          const seq = ["/", ...target, "Enter", ...(twoMatches ? ["n"] : [])];
          return {
            key: `srch-${lines.join("|")}-${target}-${twoMatches ? 2 : 1}`,
            stageLabel: idx === 0 ? "Search /" : `Search #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            startRow: 0,
            startCol: 0,
            targetCursor: [tr, tc],
            par: seq.length,
            parSeq: seq,
            deckKeys: ["/", "n", "N", "Escape", "Enter"],
            charChips: [target],
            allowEnter: true,
            goalLabel: twoMatches ? `/${target}⏎ then n` : `Find "${target}" with /${target}⏎`,
          };
        }),
    },
    {
      id: "vim-search-backward",
      tier: "ms",
      icon: "🎯",
      title: "Search + Edit (/ + ciw)",
      prompt: "Find a target word anywhere in the file with / and replace it with ciw!",
      speech: {
        en: "Search to a word with slash, then immediately replace it with c i w!",
        fr: "Cherche un mot avec barre oblique puis remplace-le immédiatement avec c i w !",
        zh: "先用 / 搜到目标单词，紧接着用 ciw 直接替换掉它！",
        yue: "先用 / 搵到目標個字，跟手用 ciw 即刻換走佢！",
      },
      biggerIdea: {
        summary: "Because `/` lands your cursor right at the start of the matched word, `ciw` is immediately ready to replace it—and `n.` repeats both!",
        formula: "/old⏎  →  ciw<new>Esc",
        note: "This Search + Change + `n.` loop is a staple for multi-line refactoring.",
      },
      explanation: buildExplanation({
        mode: "dot",
        title: "Search + Edit (/ + ciw)",
        paragraphs: [
          "Combining `/target⏎` with `ciw` creates a laser-guided edit across any number of lines.",
          "After fixing the first match, `n` jumps to the next match and `.` repeats the replacement!",
        ],
        formula: "/old⏎ + ciw<new>Esc (+ n.)",
        note: "Always press Enter after typing the search pattern.",
        before: "a = 1\nb = bug",
        after: "a = 1\nb = ok",
        keys: "/bug⏎ciwokEsc",
        par: 11,
        naive: 17,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const olds = ["bug", "err", "bad", "wip", "old"];
          const news = ["ok", "fix", "top", "end", "new"];
          const oldW = idx === 0 ? "bug" : rng.pick(olds);
          const newW = idx === 0 ? "ok" : rng.pick(news);
          const v1 = idx === 0 ? "a" : rng.pick(["x", "y", "m", "n"]);
          const v2 = idx === 0 ? "b" : rng.pick(["p", "q", "r", "k"]);
          const lines = [`${v1} = 1`, `${v2} = ${oldW}`, `c = 3`];
          const targetLines = [`${v1} = 1`, `${v2} = ${newW}`, `c = 3`];
          const seq = ["/", ...oldW, "Enter", "c", "i", "w", ...newW, "Escape"];
          return {
            key: `srched-${v1}-${v2}-${oldW}-${newW}`,
            stageLabel: idx === 0 ? "Search & Fix" : `Fix #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines,
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["/", "c", "i", "w", "n", "Escape", "u"],
            charChips: [oldW, newW],
            allowEnter: true,
            goalLabel: `/${oldW}⏎ then ciw ${newW}`,
          };
        }),
    },
    {
      id: "vim-ex-global-sub",
      tier: "ms",
      icon: "🌐",
      title: "Global :%s/a/b/g",
      prompt: "Replace EVERY match across all lines in one Ex command: :%s/old/new/g!",
      speech: {
        en: "Run colon percent s slash old slash new slash g to refactor every match in the whole buffer!",
        fr: "Exécute deux-points pourcent s slash ancien slash nouveau slash g pour tout remplacer d'un coup !",
        zh: "输入冒号命令 :%s/旧词/新词/g，一次性替换全文所有匹配项！",
        yue: "輸入冒號命令 :%s/舊字/新字/g，一次過換晒成個檔案入面嘅配對！",
      },
      biggerIdea: {
        summary: "`:%s/old/new/g` has four clean parts: `%` (all lines), `s` (substitute), `/old/new/` (find & replace), and `g` (global: every match on each line)!",
        formula: ":%s/old/new/g⏎",
        note: "Undoable in ONE press of `u`!",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Global :%s/a/b/g",
        paragraphs: [
          "When the same rename appears 4 or 100 times across multiple lines, Ex substitute `:%s/old/new/g` updates every single one in one command.",
          "`%` selects all lines `1..$`, and `/g` replaces every match on each line rather than stopping after the first.",
        ],
        formula: "% = all lines  |  s = substitute  |  g = all per line",
        note: "Omit `g` if you only want to replace the first occurrence on each line.",
        before: "cat + cat\ncat",
        after: "dog + dog\ndog",
        keys: ":%s/cat/dog/g⏎",
        par: 14,
        naive: 26,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const olds = ["cat", "bug", "red", "var", "old", "tmp", "foo", "raw"];
          const news = ["dog", "bee", "sky", "let", "new", "val", "bar", "net"];
          const o = idx === 0 ? "cat" : rng.pick(olds);
          const n = idx === 0 ? "dog" : rng.pick(news);
          const k = idx === 0 ? "" : " " + rng.int(1, 9);
          const lines = [`${o} and ${o}`, `one ${o}${k}`];
          const targetLines = [`${n} and ${n}`, `one ${n}${k}`];
          const cmd = `%s/${o}/${n}/g`;
          const seq = [":", ...cmd, "Enter"];
          return {
            key: `exglob-${o}-${n}`,
            stageLabel: idx === 0 ? "Global :%s" : `:%s #${idx + 1}`,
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
      id: "vim-ex-first-sub",
      tier: "ms",
      icon: "1️⃣",
      title: "Line-First :%s/a/b/",
      prompt: "Replace ONLY the first match on each line using :%s/old/new/ (without /g)!",
      speech: {
        en: "Run colon percent s without g to replace only the first occurrence on every line!",
        fr: "Exécute deux-points pourcent s sans g pour ne remplacer que la première occurrence de chaque ligne !",
        zh: "运行不带 /g 的 :%s/旧词/新词/，只替换每一行的第一个匹配项！",
        yue: "執行唔帶 /g 嘅 :%s/舊字/新字/，淨係換走每一行第一個配對！",
      },
      biggerIdea: {
        summary: "Leaving off the trailing `g` flag tells Ex substitute to stop after the FIRST match on each line—preserving later copies!",
        formula: ":%s/old/new/⏎  → first match per line only",
        note: "Great for renaming column 1 or keys while leaving values untouched.",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Line-First :%s/a/b/",
        paragraphs: [
          "Sometimes a line contains the same word twice—like `x = x + 1`—and you only want to rename the left-hand side on every line.",
          "Without `/g`, `:%s/x/y/` changes only the first `x` per line (`y = x + 1`).",
        ],
        formula: "No /g ⇒ max 1 replacement per line",
        note: "Compare `:%s/a/b/` vs `:%s/a/b/g` carefully!",
        before: "a = a + 1\na = a + 2",
        after: "b = a + 1\nb = a + 2",
        keys: ":%s/a/b/⏎",
        par: 10,
        naive: 16,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const olds = ["a", "x", "k", "n", "p", "v"];
          const news = ["b", "y", "m", "t", "q", "w"];
          const o = idx === 0 ? "a" : rng.pick(olds);
          const n = idx === 0 ? "b" : rng.pick(news);
          const d1 = idx === 0 ? 1 : rng.int(1, 9);
          const d2 = idx === 0 ? 2 : rng.int(10, 29);
          const lines = [`${o} = ${o} + ${d1}`, `${o} = ${o} + ${d2}`];
          const targetLines = [`${n} = ${o} + ${d1}`, `${n} = ${o} + ${d2}`];
          const cmd = `%s/${o}/${n}/`;
          const seq = [":", ...cmd, "Enter"];
          return {
            key: `ex1st-${o}-${n}-${d1}-${d2}`,
            stageLabel: idx === 0 ? "First-Per-Line" : `:%s/ #${idx + 1}`,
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
      id: "vim-ex-line-sub",
      tier: "ms",
      icon: "📍",
      title: "Current-Line :s/a/b/g",
      prompt: "Substitute matches ONLY on the current line using :s/old/new/g (no %)!",
      speech: {
        en: "Omit the percent sign and run colon s to replace matches only on the current line!",
        fr: "Omets le signe pourcent et lance deux-points s pour ne modifier que la ligne courante !",
        zh: "省略百分号直接输入 :s/旧词/新词/g，仅替换当前行内的匹配项！",
        yue: "唔加百分號直接輸入 :s/舊字/新字/g，淨係換走而家呢一行入面嘅配對！",
      },
      biggerIdea: {
        summary: "Without `%`, `:s/old/new/g` scopes itself strictly to the line where your cursor currently rests—leaving sibling lines untouched!",
        formula: ":s/old/new/g⏎  (current line only)",
        note: "Range `%` = whole file; no range = current line.",
      },
      explanation: buildExplanation({
        mode: "operator",
        title: "Current-Line :s/a/b/g",
        paragraphs: [
          "Ex commands take an optional range before `s`. Leaving the range empty defaults to the active line.",
          "So `:s/x/y/g` updates every `x` on the current line without altering identical tokens on other rows.",
        ],
        formula: ":s/.../g (row)  vs  :%s/.../g (all rows)",
        note: "Move with `j`/`k` to pick the target line first.",
        before: "up x + x\ndown x",
        after: "up y + y\ndown x",
        keys: ":s/x/y/g⏎",
        par: 9,
        naive: 14,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const olds = ["x", "a", "foo", "old", "red", "tmp", "k", "m"];
          const news = ["y", "b", "bar", "new", "sky", "val", "n", "p"];
          const o = idx === 0 ? "x" : rng.pick(olds);
          const n = idx === 0 ? "y" : rng.pick(news);
          const k = idx === 0 ? "" : " " + rng.int(1, 9);
          const onRow1 = idx >= 25 && rng.int(0, 1) === 1;
          const lines = onRow1 ? [`keep ${o}`, `use ${o} + ${o}${k}`] : [`use ${o} + ${o}${k}`, `keep ${o}`];
          const targetLines = onRow1 ? [`keep ${o}`, `use ${n} + ${n}${k}`] : [`use ${n} + ${n}${k}`, `keep ${o}`];
          const cmd = `s/${o}/${n}/g`;
          const seq = [...(onRow1 ? ["j"] : []), ":", ...cmd, "Enter"];
          return {
            key: `exrow-${o}-${n}-${onRow1 ? 1 : 0}`,
            stageLabel: idx === 0 ? "Line :s" : `:s #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            targetLines,
            startRow: 0,
            startCol: 0,
            par: seq.length,
            parSeq: seq,
            deckKeys: [":", "j", "k", "Escape", "u"],
            charChips: [cmd],
            allowEnter: true,
            goalLabel: `${onRow1 ? "j then " : ""}:${cmd}⏎`,
          };
        }),
    },
    {
      id: "vim-ex-goto-delete",
      tier: "ms",
      icon: "🚀",
      title: "Ex Line Jump :<n> & :d",
      prompt: "Jump directly to line N with :N + Enter, or delete the line with :d!",
      speech: {
        en: "Type colon followed by a line number and Enter to jump straight to that line!",
        fr: "Tape deux-points suivi d'un numéro de ligne et Entrée pour y sauter directement !",
        zh: "输入冒号加行号并回车直接跳到指定行，或输入 :d 删除该行！",
        yue: "輸入冒號加行號再撳 Enter 直接跳去指定行，或者用 :d 刪走佢！",
      },
      biggerIdea: {
        summary: "When a compiler says `Error on line 4`, `:4<Enter>` takes you directly there—and `:d<Enter>` deletes the current line in Ex mode!",
        formula: ":N⏎ → go to line N   |   :d⏎ → delete line",
        note: "In Normal mode, `NG` (like `4G`) is even shorter (2 strokes vs 3)!",
      },
      explanation: buildExplanation({
        mode: "motion",
        title: "Ex Line Jump :<n> & :d",
        paragraphs: [
          "Typing `:<number>` in command mode moves the cursor straight to line `<number>`.",
          "Ex commands like `:d` (delete line) also work directly from command mode.",
        ],
        formula: ":N⏎  or  NG  ⇒  line N",
        note: "Compare `:3⏎` (3 strokes) vs `3G` (2 strokes) in Vim-Golf!",
        before: "ln1..ln4",
        after: "ln3",
        keys: ":3⏎",
        par: 3,
        naive: 5,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const names = ["one", "two", "three", "four", "five", "six"];
          const cnt = idx === 0 ? 4 : rng.int(4, 6);
          const lines = idx === 0
            ? ["one = 1", "two = 2", "three = 3", "four = 4"]
            : names.slice(0, cnt).map((nm, i) => `${nm} = ${(i + 1) * 10 + rng.int(0, 9)}`);
          const targetRow = idx === 0 ? 2 : rng.int(1, cnt - 1);
          const targetNum = targetRow + 1;
          const delLine = idx >= 25 && rng.int(0, 1) === 1;
          if (delLine) {
            const targetLines = lines.filter((_, i) => i !== targetRow);
            const seq = [":", String(targetNum), "Enter", "d", "d"];
            return {
              key: `exjmp-del-${cnt}-${targetNum}`,
              stageLabel: `:${targetNum} + dd #${idx + 1}`,
              tierLabel: tierLabel(idx),
              lines,
              targetLines,
              startRow: 0,
              startCol: 0,
              par: seq.length,
              parSeq: seq,
              deckKeys: [":", "d", "G", "Escape", "u"],
              charChips: [String(targetNum), "d"],
              allowEnter: true,
              goalLabel: `Jump :${targetNum}⏎ & delete line`,
            };
          }
          const seq = [":", String(targetNum), "Enter"];
          return {
            key: `exjmp-go-${cnt}-${targetNum}`,
            stageLabel: idx === 0 ? "Jump :3" : `Jump :${targetNum}`,
            tierLabel: tierLabel(idx),
            lines,
            startRow: 0,
            startCol: 0,
            targetCursor: [targetRow, 0],
            par: seq.length,
            parSeq: seq,
            deckKeys: [":", "G", "j", "k", "Escape"],
            charChips: [String(targetNum)],
            allowEnter: true,
            goalLabel: `Jump to line ${targetNum} with :${targetNum}⏎`,
          };
        }),
    },
    {
      id: "vim-para-braces",
      tier: "ms",
      icon: "¶",
      title: "Paragraph Hops { & }",
      prompt: "Leap across blank-line paragraphs in a single stroke using } (down) and { (up)!",
      speech: {
        en: "Press closing brace to hop down to the next blank-line block, or opening brace to hop back up!",
        fr: "Appuie sur accolade fermante pour sauter au bloc suivant, ou accolade ouvrante pour remonter !",
        zh: "按右大括号 } 向下跳过空行段落，按左大括号 { 向上跳回上一段！",
        yue: "撳右大括號 } 向下跳過空行段落，撳左大括號 { 向上跳返上一段！",
      },
      biggerIdea: {
        summary: "Functions in code are usually separated by blank lines. `}` and `{` leap over whole multi-line functions in ONE keystroke!",
        formula: "} → next paragraph   |   { → previous paragraph",
        note: "Pair `d}` to delete from cursor to the end of the current paragraph!",
      },
      explanation: buildExplanation({
        mode: "motion",
        title: "Paragraph Hops { & }",
        paragraphs: [
          "Blank lines divide files into visual paragraphs or function blocks.",
          "`}` jumps forward to the next paragraph boundary; `{` jumps backward to the previous paragraph boundary.",
        ],
        formula: "} (forward block)   |   { (backward block)",
        note: "Saves 5–15 `j`/`k` strokes when browsing functions.",
        before: "fn a()\n  x=1\n\nfn b()",
        after: "[f]n b()",
        keys: "}",
        par: 1,
        naive: 4,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          let lines;
          if (idx === 0) {
            lines = ["fn one()", "  x = 1", "", "fn two()", "  y = 2"];
          } else {
            const f1 = rng.pick(["alpha", "beta", "step", "run", "calc", "draw"]);
            const f2 = rng.pick(["gamma", "delta", "jump", "win", "plot", "emit"]);
            const v1 = rng.pick(["x", "a", "k", "n"]);
            const v2 = rng.pick(["y", "b", "m", "p"]);
            const n1 = rng.int(1, 20);
            const n2 = rng.int(21, 50);
            lines = [`fn ${f1}()`, `  ${v1} = ${n1}`, "", `fn ${f2}()`, `  ${v2} = ${n2}`];
          }
          const up = idx >= 20 && rng.int(0, 1) === 1;
          const sr = up ? 3 : 0;
          const tr = up ? 0 : 3;
          const seq = [up ? "{" : "}"];
          return {
            key: `para-${lines.join("|")}-${up ? "up" : "dn"}`,
            stageLabel: idx === 0 ? "Block Hop }" : `Para #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            startRow: sr,
            startCol: 0,
            targetCursor: [tr, 0],
            par: 1,
            parSeq: seq,
            deckKeys: ["}", "{", "j", "k"],
            goalLabel: up ? "Hop up with {" : "Hop down to next block with }",
          };
        }),
    },
    {
      id: "vim-backward-find",
      tier: "ms",
      icon: "◀",
      title: "Backward Find F<ch> / T<ch>",
      prompt: "Scan leftward on the current line with F<ch> and T<ch> to jump back to landmarks!",
      speech: {
        en: "Use capital F or T plus a character to search backward to the left on the current line!",
        fr: "Utilise F ou T majuscule suivi d'un caractère pour chercher vers la gauche sur la ligne !",
        zh: "按大写 F 或 T 加字符，在当前行向左回跳定位到目标字符！",
        yue: "撳大楷 F 或者 T 加字元，喺而家呢一行向左跳返去目標字元！",
      },
      biggerIdea: {
        summary: "Every forward line finder (`f`, `t`) has an uppercase twin (`F`, `T`) that searches LEFTWARD from your cursor!",
        formula: "F<ch> ← land on <ch>   |   T<ch> ← stop right after <ch>",
        note: "Press `;` to repeat leftward, or `,` to reverse direction!",
      },
      explanation: buildExplanation({
        mode: "motion",
        title: "Backward Find F<ch> / T<ch>",
        paragraphs: [
          "When your cursor is near the end of a line and you need to jump back to an `=` or `(` on the left, `F=` lands straight on it in 2 strokes.",
          "`T=` stops one column to the right of `=`, just before the value starts.",
        ],
        formula: "F<ch> (left onto ch)  |  T<ch> (left right-after ch)",
        note: "Compare `f/t` (rightward) vs `F/T` (leftward).",
        before: "total = 12345",
        after: "total [=] 12345",
        keys: "F=",
        par: 2,
        naive: 7,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          let line, ch;
          if (idx === 0) {
            line = "total = 12345";
            ch = "=";
          } else {
            const lhs = rng.pick(["total", "print", "dir", "key", "sum", "arr", "score", "val"]);
            const mid = rng.pick(["alpha", "sub", "item", "10", "index", "beta", "node"]);
            const rhs = rng.int(10, 99);
            const pair = rng.pick([
              [`${lhs} = ${mid}_${rhs}`, "="],
              [`${lhs}(${mid}, ${rhs})`, "("],
              [`${lhs}/${mid}/f_${rhs}`, "/"],
              [`${lhs}: ${mid}_${rhs}`, ":"],
              [`${lhs} + ${mid} + ${rhs}`, "+"],
              [`${lhs}[${mid} + ${rhs}]`, "["],
            ]);
            line = pair[0];
            ch = pair[1];
          }
          const pos = line.lastIndexOf(ch);
          const till = idx >= 25 && rng.int(0, 1) === 1;
          const tc = till ? pos + 1 : pos;
          const sc = line.length - 1;
          const seq = [till ? "T" : "F", ch];
          return {
            key: `bck-${line}-${ch}-${till ? "T" : "F"}`,
            stageLabel: idx === 0 ? "Left Find F" : `${till ? "T" : "F"}${ch} #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [line],
            startRow: 0,
            startCol: sc,
            targetCursor: [0, tc],
            par: 2,
            parSeq: seq,
            deckKeys: ["F", "T", ";", ",", "h", "l"],
            charChips: [ch, "=", "("],
            goalLabel: `${till ? "T" : "F"}${ch} backward from end`,
          };
        }),
    },
  ];

  S.registerUnit("vim", "u6-search-ex-refactor", chapters);
})();
