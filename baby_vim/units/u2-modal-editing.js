/* Unit 2 (Ages 7–12): Counts, Line Jumps & Character Snipers (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyVimKit;
  const { mount, buildExplanation, tierLabel } = K;

  const chapters = [
    {
      id: "vim-word-end-e",
      tier: "7-12",
      icon: "🔚",
      title: "Word Endings with e",
      prompt: "Jump straight to the last letter of any word using e!",
      speech: {
        en: "Press e to leap directly to the end of the current or next word!",
        fr: "Appuie sur e pour sauter directement à la fin du mot courant ou suivant !",
        zh: "按 e 键直接跳到当前或下一个单词的最后一个字母！",
        yue: "撳 e 掣直接跳到而家或者下一個字嘅最尾嗰粒字母！",
      },
      biggerIdea: {
        summary: "While w lands at the start of the next word, e lands cleanly on the last letter of a word—super handy right before appending!",
        formula: "e → last char of word",
        note: "Pair e with a to append to the end of a word in two strokes.",
      },
      explanation: buildExplanation({
        mode: "motion",
        title: "Word Endings with e",
        paragraphs: [
          "The motion w jumps to the beginning of the next word, whereas e leaps to the final character of a word.",
          "If your cursor is already at the end of a word, pressing e advances to the end of the following word.",
        ],
        formula: "e : cursor → end of current/next word",
        note: "Use 2e or 3e to hop across multiple word endings.",
        before: "fast frog leaps",
        after: "fast frog[s]",
        keys: "2e",
        par: 2,
        naive: 9,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const lines = [
            "bright lantern glows warm",
            "swift otter swims east",
            "clever fox tracks deer",
            "silver rocket flies high",
            "little acorn grows tall",
            "golden compass points north",
            "purple orchid blooms late",
            "steady river carves stone",
            "quiet owl watches night",
            "happy panda chews bamboo",
          ];
          const line = idx === 0 ? lines[0] : rng.pick(lines);
          const ends = [];
          for (let i = 0; i < line.length; i++) {
            if (line[i] !== " " && (i === line.length - 1 || line[i + 1] === " ")) ends.push(i);
          }
          const sc = idx === 0 ? 0 : rng.int(0, ends[0]);
          const hops = idx === 0 ? 2 : rng.int(1, ends.length);
          const targetIdx = Math.min(ends.length - 1, (sc === ends[0] ? 1 : 0) + hops - 1);
          const tc = ends[targetIdx];
          // Calculate exact 'e' count from sc to tc
          let count = 0;
          let cur = sc;
          while (cur < tc) {
            count++;
            const nextEnd = ends.find((pos) => pos > cur);
            if (nextEnd === undefined) break;
            cur = nextEnd;
          }
          const seq = Array.from({ length: count }, () => "e");
          return {
            key: `we-${line}-${sc}->${tc}`,
            stageLabel: idx === 0 ? "Word Ends" : `Word End #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [line],
            startRow: 0,
            startCol: sc,
            targetCursor: [0, tc],
            par: seq.length,
            parSeq: seq,
            deckKeys: ["e", "w", "b", "h", "l"],
            goalLabel: `Tap e (${count}×) to col ${tc + 1}`,
          };
        }),
    },
    {
      id: "vim-first-nonblank",
      tier: "7-12",
      icon: "📐",
      title: "First Non-Blank ^",
      prompt: "Skip leading indentation spaces with ^ to land right on the first real character!",
      speech: {
        en: "Press caret to skip leading spaces and jump straight to the first non-blank character!",
        fr: "Appuie sur l'accent circonflexe pour sauter les espaces au début et atteindre le premier caractère !",
        zh: "按脱字符 ^ 跳过行首缩进空格，直接跳到第一个有效字符！",
        yue: "撳 ^ 掣跳過行頭縮排空格，直接落到第一個字元度！",
      },
      biggerIdea: {
        summary: "Code lines often start with 2 or 4 spaces. While 0 lands in column 1 (on spaces), ^ jumps straight to the first code letter!",
        formula: "^ → first index i where line[i] ≠ ' '",
        note: "Use ^ before x, d, or i when editing indented code.",
      },
      explanation: buildExplanation({
        mode: "motion",
        title: "First Non-Blank ^",
        paragraphs: [
          "Indented code puts spaces on the left edge. Jumping to column 0 drops you inside empty whitespace.",
          "The caret motion ^ scans past leading spaces and parks your cursor on the very first non-space symbol.",
        ],
        formula: "^ : col → min { i | line[i] ≠ ' ' }",
        note: "Notice 0 always goes to col 0, while ^ goes to the first code character.",
        before: "    return total",
        after: "    [r]eturn total",
        keys: "^",
        par: 1,
        naive: 5,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const codes = [
            "return x + 1",
            "total = score",
            "print(hello)",
            "count += step",
            "items.append(v)",
            "radius = 12",
            "if ready: go()",
            "for n in nums:",
          ];
          const indent = idx === 0 ? 4 : rng.int(2, 6);
          const body = idx === 0 ? codes[0] : rng.pick(codes);
          const line = " ".repeat(indent) + body;
          const sc = idx === 0 ? line.length - 1 : rng.pick([0, 1, line.length - 2, line.length - 1]);
          return {
            key: `caret-${indent}-${body}-${sc}`,
            stageLabel: idx === 0 ? "Skip Indent" : `Indent #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [line],
            startRow: 0,
            startCol: sc,
            targetCursor: [0, indent],
            par: 1,
            parSeq: ["^"],
            deckKeys: ["^", "0", "$", "h", "l"],
            goalLabel: "Jump to first non-blank (^)",
          };
        }),
    },
    {
      id: "vim-file-gg-G",
      tier: "7-12",
      icon: "↕️",
      title: "Top gg & Bottom G",
      prompt: "Teleport straight to the first line with gg or the last line with G!",
      speech: {
        en: "Press g twice to jump to the top line, or capital G to leap to the bottom line!",
        fr: "Appuie deux fois sur g pour aller en haut, ou sur G majuscule pour sauter en bas !",
        zh: "连按两次 g 跳到文件第一行，或按大写 G 跳到最后一行！",
        yue: "連撳兩次 g 跳到檔案第一行，或者撳大楷 G 跳到最尾嗰行！",
      },
      biggerIdea: {
        summary: "Whether a file has 4 lines or 4,000 lines, gg zips to the very top and G zips to the very bottom!",
        formula: "gg → row 0   |   G → row (lines.length − 1)",
        note: "You can also combine counts like 3G to jump straight to line 3.",
      },
      explanation: buildExplanation({
        mode: "motion",
        title: "Top gg & Bottom G",
        paragraphs: [
          "Holding j or k to scroll through a long file wastes dozens of keystrokes.",
          "Double-g (gg) snaps to line 1, while uppercase G leaps directly to the final line.",
        ],
        formula: "gg → line 1   |   G → last line   |   NG → line N",
        note: "Both gg and G land on the first non-blank character of the destination line.",
        before: "ln 1..5",
        after: "ln 1 or ln 5",
        keys: "G / gg",
        par: 1,
        naive: 5,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const blocks = [
            ["def greet():", "  x = 1", "  y = 2", "  return x + y"],
            ["sky = blue", "cloud = white", "sun = gold", "moon = silver", "star = bright"],
            ["step 1: wake", "step 2: stretch", "step 3: code", "step 4: play"],
            ["red berry", "green leaf", "yellow lemon", "blue ocean", "violet plum"],
          ];
          const lines = idx === 0 ? blocks[0] : rng.pick(blocks);
          const goTop = idx === 0 ? false : rng.int(0, 1) === 1;
          const sr = goTop ? rng.int(2, lines.length - 1) : rng.int(0, lines.length - 3);
          const sc = rng.int(0, Math.min(3, lines[sr].length - 1));
          const tr = goTop ? 0 : lines.length - 1;
          const tc = lines[tr].search(/\S/);
          const seq = goTop ? ["g", "g"] : ["G"];
          return {
            key: `ggG-${lines.join("|")}-${sr},${sc}->${tr}`,
            stageLabel: idx === 0 ? "File Jump" : `Jump #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines,
            startRow: sr,
            startCol: sc,
            targetCursor: [tr, tc < 0 ? 0 : tc],
            par: seq.length,
            parSeq: seq,
            deckKeys: ["gg", "G", "j", "k"],
            goalLabel: goTop ? "Jump to top (gg)" : "Jump to bottom (G)",
          };
        }),
    },
    {
      id: "vim-numeric-counts",
      tier: "7-12",
      icon: "🔢",
      title: "Count Multipliers (3w, 4l)",
      prompt: "Type a number before any motion (3w, 2j, 4l) to leap that many times in one burst!",
      speech: {
        en: "Prefix a motion with a count like 3 w or 2 j to hop multiple steps at once!",
        fr: "Ajoute un nombre devant un mouvement comme 3 w ou 2 j pour sauter plusieurs fois d'un coup !",
        zh: "在移动键前加数字，例如 3 w 或 2 j，一次跳多步！",
        yue: "喺移動掣前面加個數字，例如 3 w 或者 2 j，一次跳幾步！",
      },
      biggerIdea: {
        summary: "Numbers act as multipliers in Normal mode: instead of pressing w four times (4 strokes), 4w does the same leap in 2 strokes!",
        formula: "N + motion  =  repeat motion N times",
        note: "Remember: 0 alone means start of line, whereas 10 means a count of ten!",
      },
      explanation: buildExplanation({
        mode: "motion",
        title: "Count Multipliers",
        paragraphs: [
          "Every motion in Vim accepts a numeric multiplier right before it: 4l moves 4 characters right, 3w leaps 3 words forward.",
          "Counts shrink long sequences into crisp 2-key chords—a core Vim-Golf superpower!",
        ],
        formula: "3w = w w w   (2 strokes vs 3+)",
        note: "Pending counts appear in the Pending chip until you tap the motion.",
        before: "one two three four five",
        after: "[f]our",
        keys: "3w",
        par: 2,
        naive: 14,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const lines = [
            "one two three four five six",
            "ant bee cat dog elk fox goat",
            "sun moon star Mars Venus Pluto",
            "red blue green gold pink cyan",
            "do re mi fa sol la ti do",
            "oak pine elm ash fir birch yew",
            "cod bass carp pike trout sole",
            "joy calm hope bold warm kind",
            "east west north south up down",
            "plum pear fig lime kiwi date",
            "ruby opal jade onyx pearl gem",
            "hawk wren dove swan gull lark",
            "pine mint sage dill thyme bay",
            "iris rose lily fern lotus moss",
            "mars moon star nova beam glow",
            "jazz folk rock soul funk blues",
          ];
          const line = idx === 0 ? lines[0] : rng.pick(lines);
          const starts = [];
          for (let i = 0; i < line.length; i++) {
            if (line[i] !== " " && (i === 0 || line[i - 1] === " ")) starts.push(i);
          }
          const n = idx === 0 ? 3 : rng.int(2, Math.min(5, starts.length - 1));
          const tc = starts[n];
          const seq = [String(n), "w"];
          return {
            key: `cnt-${line}-${n}`,
            stageLabel: idx === 0 ? "Count 3w" : `Count ${n}w`,
            tierLabel: tierLabel(idx),
            lines: [line],
            startRow: 0,
            startCol: 0,
            targetCursor: [0, tc],
            par: seq.length,
            parSeq: seq,
            deckKeys: ["2", "3", "4", "5", "w", "b", "l", "h"],
            goalLabel: `Use ${n}w to reach "${line.slice(tc).split(" ")[0]}"`,
          };
        }),
    },
    {
      id: "vim-line-IA-O",
      tier: "7-12",
      icon: "⚡",
      title: "Line Starts I & Ends A",
      prompt: "Jump and enter Insert mode in ONE stroke with I (line start) or A (line end)!",
      speech: {
        en: "Use capital I to insert at the start of the line, or capital A to append at the end!",
        fr: "Utilise I majuscule pour insérer au début de la ligne, ou A majuscule pour ajouter à la fin !",
        zh: "用大写 I 在行首插入，或用大写 A 直接在行尾追加！",
        yue: "用大楷 I 喺行頭插入，或者用大楷 A 直接喺行尾追加！",
      },
      biggerIdea: {
        summary: "Instead of pressing ^ then i (2 strokes), uppercase I does both at once! Similarly, A combines $ + a into 1 stroke.",
        formula: "I ≡ ^i   |   A ≡ $a   |   O = open line above",
        note: "Uppercase I and A save 1 keystroke on every line edit.",
      },
      explanation: buildExplanation({
        mode: "modal",
        title: "Line Starts I & Ends A",
        paragraphs: [
          "Often you sit in the middle of a line and need to add a prefix at the start or a semicolon at the end.",
          "Capital I jumps straight to the first non-blank character and enters Insert mode; capital A jumps to the end of the line and enters Insert mode.",
        ],
        formula: "I → ^ + i   |   A → $ + a",
        note: "Don't forget Esc when you finish typing!",
        before: "score = 10",
        after: "score = 10;",
        keys: "A;Esc",
        par: 3,
        naive: 7,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const modes = ["A", "I", "O"];
          const kind = idx === 0 ? "A" : rng.pick(modes);
          const bodies = [
            "score = 10",
            "total = 42",
            "speed = 8",
            "level = 3",
            "gems = 5",
            "points = 99",
            "coins = 12",
          ];
          const body = idx === 0 ? bodies[0] : rng.pick(bodies);
          const sc = idx === 0 ? 3 : rng.int(1, body.length - 2);
          if (kind === "A") {
            const suffix = idx === 0 ? ";" : rng.pick([";", "!", " + 1"]);
            const seq = ["A", ...suffix, "Escape"];
            return {
              key: `IA-${kind}-${body}-${suffix}-${sc}`,
              stageLabel: idx === 0 ? "End Append A" : `A #${idx + 1}`,
              tierLabel: tierLabel(idx),
              lines: [body],
              targetLines: [body + suffix],
              requireNormalAfterEdit: true,
              startRow: 0,
              startCol: sc,
              par: seq.length,
              parSeq: seq,
              deckKeys: ["A", "I", "O", "Escape", "u"],
              charChips: [suffix, ";", "!"],
              goalLabel: `Append "${suffix}" with A`,
            };
          }
          if (kind === "I") {
            const prefix = rng.pick(["# ", "// ", "let "]);
            const seq = ["I", ...prefix, "Escape"];
            return {
              key: `IA-${kind}-${body}-${prefix}-${sc}`,
              stageLabel: `Start Insert I #${idx + 1}`,
              tierLabel: tierLabel(idx),
              lines: [body],
              targetLines: [prefix + body],
              requireNormalAfterEdit: true,
              startRow: 0,
              startCol: sc,
              par: seq.length,
              parSeq: seq,
              deckKeys: ["I", "A", "O", "Escape", "u"],
              charChips: [prefix, "# ", "// "],
              goalLabel: `Prefix "${prefix.trim()}" with I`,
            };
          }
          const topLine = rng.pick(["# header", "// start", "title:"]);
          const seq = ["O", ...topLine, "Escape"];
          return {
            key: `IA-O-${body}-${topLine}-${sc}`,
            stageLabel: `Open Above O #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [body],
            targetLines: [topLine, body],
            requireNormalAfterEdit: true,
            startRow: 0,
            startCol: sc,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["O", "I", "A", "Escape", "u"],
            charChips: [topLine, "# header"],
            goalLabel: `Open line above with O`,
          };
        }),
    },
    {
      id: "vim-replace-r",
      tier: "7-12",
      icon: "🩹",
      title: "Single-Char Fix r<ch>",
      prompt: "Swap one typo letter in place with r<ch> without ever entering Insert mode!",
      speech: {
        en: "Press r followed by the replacement letter to fix a single typo right where you stand!",
        fr: "Appuie sur r suivi de la bonne lettre pour corriger une faute sans quitter le mode Normal !",
        zh: "按 r 再加新字母，直接在当前位置替换错字而不进入插入模式！",
        yue: "撳 r 再加新字母，直接喺原地換走錯字，唔使入插入模式！",
      },
      biggerIdea: {
        summary: "To fix one wrong character, pressing x then i then letter then Esc takes 4 strokes. Pressing r<ch> takes just 2 strokes and keeps you in Normal mode!",
        formula: "r + ch : line[col] ← ch  (stays NORMAL)",
        note: "Try 3r* to turn three letters into *** in 3 strokes!",
      },
      explanation: buildExplanation({
        mode: "modal",
        title: "Single-Char Fix r<ch>",
        paragraphs: [
          "Many typos are a single wrong digit or character. Entering Insert mode just to delete and retype one character takes extra Esc steps.",
          "With r<ch>, Vim replaces the character under the cursor and stays right in Normal mode.",
        ],
        formula: "r<ch> = 2 strokes (stays NORMAL)",
        note: "Count + r + ch replaces multiple characters at once.",
        before: "cbt",
        after: "cat",
        keys: "lra",
        par: 3,
        naive: 5,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const words = [
            ["cat", 1], ["frog", 2], ["star", 2], ["code", 1], ["pond", 2],
            ["lamp", 1], ["tree", 3], ["bird", 1], ["cake", 2], ["ship", 2],
            ["moon", 1], ["kite", 1], ["bear", 2], ["fish", 1], ["gold", 2], ["wind", 1],
          ];
          const [good, pos] = idx === 0 ? words[0] : rng.pick(words);
          const wrongs = ["u", "x", "z", "q", "k"].filter((c) => c !== good[pos]);
          const wrong = idx === 0 ? "u" : rng.pick(wrongs);
          const broken = good.slice(0, pos) + wrong + good.slice(pos + 1);
          const ch = good[pos];
          const sc = idx === 0 ? 0 : rng.int(0, pos);
          const moves = pos - sc;
          const seq = [...Array(moves).fill("l"), "r", ch];
          return {
            key: `rep-${good}-${wrong}-${pos}-${sc}`,
            stageLabel: idx === 0 ? "Quick Replace" : `Replace #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [broken],
            targetLines: [good],
            startRow: 0,
            startCol: sc,
            par: seq.length,
            parSeq: seq,
            deckKeys: ["h", "l", "r", "u"],
            charChips: [ch, "a", "e", "o"],
            goalLabel: `Fix "${broken}" → "${good}" with r${ch}`,
          };
        }),
    },
    {
      id: "vim-find-char-f",
      tier: "7-12",
      icon: "🎯",
      title: "Character Sniper f<ch>",
      prompt: "Snipe straight onto a target character on the line with f<ch>, and repeat with ;!",
      speech: {
        en: "Use f followed by a letter to snipe straight to that character, and semicolon to jump again!",
        fr: "Utilise f suivi d'une lettre pour viser ce caractère sur la ligne, et point-virgule pour répéter !",
        zh: "按 f 加目标字母直接狙击跳到行内对应字符，按分号 ; 跳到下一个相同字符！",
        yue: "撳 f 加目標字元直接跳到嗰行對應位置，再撳分號 ; 跳去下一個！",
      },
      biggerIdea: {
        summary: "f<ch> (find forward) scans right on the current line and lands right on <ch>. Pressing ; repeats the exact same search!",
        formula: "f<ch> → next <ch> on line   |   ; → repeat f",
        note: "f<ch> is one of the highest-leverage motions in Vim-Golf!",
      },
      explanation: buildExplanation({
        mode: "motion",
        title: "Character Sniper f<ch>",
        paragraphs: [
          "Counting l taps across a 40-character line is slow and error-prone. Instead, spot a landmark character like =, (, :, or z and press f plus that character.",
          "If there are two matching characters, pressing ; hops cleanly to the next one!",
        ],
        formula: "f<ch> (2 keys) + ; (1 key)",
        note: "Uppercase F<ch> searches backward (leftward) on the line.",
        before: "alpha + beta = gamma",
        after: "alpha + beta [=] gamma",
        keys: "f=",
        par: 2,
        naive: 13,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const lhs = ["alpha", "beta", "score", "level", "items", "count", "speed", "timer", "depth", "width"];
          const ops = ["=", "(", ":", "/", ",", "*", "+"];
          const rhs = ["42", "bonus", "v2", "gold", "value", "owl", "99", "next"];
          let line, targetCh;
          if (idx === 0) {
            line = "alpha + beta = 42";
            targetCh = "=";
          } else {
            const l1 = rng.pick(lhs);
            const l2 = rng.pick(lhs.filter((x) => x !== l1));
            const r1 = rng.pick(rhs);
            targetCh = rng.pick(ops);
            if (idx >= 25 && rng.int(0, 1) === 1) {
              line = `${l1}${targetCh}${l2}${targetCh}${r1}`;
            } else {
              line = `${l1} ${targetCh} ${l2} ${r1}`;
            }
          }
          const allMatches = [];
          for (let i = 1; i < line.length; i++) if (line[i] === targetCh) allMatches.push(i);
          const wantSecond = allMatches.length >= 2 && idx >= 20 && rng.int(0, 1) === 1;
          const tc = wantSecond ? allMatches[1] : allMatches[0];
          const seq = wantSecond ? ["f", targetCh, ";"] : ["f", targetCh];
          return {
            key: `fch-${line}-${targetCh}-${tc}`,
            stageLabel: idx === 0 ? "Find Char" : `Sniper #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [line],
            startRow: 0,
            startCol: 0,
            targetCursor: [0, tc],
            par: seq.length,
            parSeq: seq,
            deckKeys: ["f", ";", "h", "l"],
            charChips: [targetCh, "=", "(", ":"],
            goalLabel: wantSecond ? `Use f${targetCh} then ;` : `Snipe '${targetCh}' with f${targetCh}`,
          };
        }),
    },
    {
      id: "vim-till-char-t",
      tier: "7-12",
      icon: "✂️",
      title: "Till-Char t<ch> & X",
      prompt: "Stop one cell BEFORE a delimiter with t<ch>, or trim backward with X!",
      speech: {
        en: "Use t plus a letter to stop right before that character, or capital X to delete backward!",
        fr: "Utilise t suivi d'une lettre pour t'arrêter juste avant elle, ou X majuscule pour effacer à gauche !",
        zh: "按 t 加字符停在目标字符前一格，或用大写 X 向左删除一个字符！",
        yue: "撳 t 加字元停喺目標字元前一格，或者用大楷 X 向左刪一個字元！",
      },
      biggerIdea: {
        summary: "t<ch> ('till') works like f<ch> except it stops one step BEFORE <ch>—perfect when you want to keep a closing quote or colon untouched!",
        formula: "t<ch> → col(ch) − 1   |   X = delete char left",
        note: "Later, dt\" deletes everything up to—but not including—the closing quote!",
      },
      explanation: buildExplanation({
        mode: "motion",
        title: "Till-Char t<ch> & X",
        paragraphs: [
          "Sometimes you want to land right next to a landmark like ) or : without stepping onto it. t<ch> stops one column to the left of <ch>.",
          "Capital X works like Backspace in Normal mode, deleting the character immediately to the left of the cursor.",
        ],
        formula: "t<ch> stops 1 before <ch>",
        note: "Compare f<ch> (lands ON <ch>) vs t<ch> (lands BEFORE <ch>).",
        before: "key: value",
        after: "ke[y]: value",
        keys: "t:",
        par: 2,
        naive: 3,
      }),
      mount: (ctx) =>
        mount(ctx, (idx, rng) => {
          const keys = ["name", "sum", "path", "tag", "list", "item", "run", "val", "key", "mode"];
          const vals = ["frog", "10, 20", "to/home", "green", "0", "next", "fast", "99", "blue", "open"];
          const seps = [":", ",", "/", "=", "[", ";", ")"];
          let line, ch;
          if (idx === 0) {
            line = "name: frog";
            ch = ":";
          } else {
            const k = rng.pick(keys);
            const v = rng.pick(vals);
            ch = rng.pick(seps);
            line = ch === ")" ? `${k}(${v})` : `${k}${ch} ${v}`;
          }
          const pos = line.indexOf(ch, 1);
          const tc = Math.max(0, pos - 1);
          const seq = ["t", ch];
          return {
            key: `tch-${line}-${ch}`,
            stageLabel: idx === 0 ? "Till Char" : `Till #${idx + 1}`,
            tierLabel: tierLabel(idx),
            lines: [line],
            startRow: 0,
            startCol: 0,
            targetCursor: [0, tc],
            par: seq.length,
            parSeq: seq,
            deckKeys: ["t", "f", "X", "x", "h", "l"],
            charChips: [ch, ":", ",", ")"],
            goalLabel: `Stop before '${ch}' with t${ch}`,
          };
        }),
    },
  ];

  S.registerUnit("vim", "u2-modal-editing", chapters);
})();
