/* Unit 3 (High School): Python Conditionals, Functions, Lists & Debugging (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCodingKit;
  const { Py, buildExplanation } = K;

  const chapters = [
    {
      id: "py-conditionals",
      tier: "hs",
      icon: "🔀",
      title: "if / elif / else Decisions",
      prompt: "Write multi-branch if/elif/else rules so Python picks the exact matching rank!",
      speech: {
        en: "Order if, elif, and else checks cleanly so Python chooses the right grade branch!",
        fr: "Ordonne les tests if, elif et else pour que Python choisisse la bonne branche !",
        zh: "合理排列 if、elif 和 else 条件分支，让 Python 准确判断输出等级！",
        yue: "排好 if、elif 同 else 條件分支，等 Python 準確判斷輸出等級！",
      },
      biggerIdea: {
        summary: "Python checks if/elif/else from top to bottom and runs ONLY the first branch whose condition is True.",
        formula: "if c₁: A  elif c₂: B  else: C",
        note: "Always put stricter thresholds (like >= 90) before broader ones (>= 70).",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "if / elif / else Decisions",
        paragraphs: [
          "In an `if / elif / else` chain, Python evaluates conditions top-to-bottom and executes at most one branch—never two.",
          "If you accidentally check `score >= 60` before `score >= 90`, a score of 95 enters the first branch and skips the 90 check!",
        ],
        formula: "Top-down short-circuit: first True branch wins",
        note: "Use `else:` as a safe catch-all when earlier conditions fail.",
        flowSteps: ["score = 92", "score >= 90?", "rank = 'A'"],
        example: "score = 92",
        result: "rank = 'A'",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              stageMode: "vars",
              stageLabel: "Branch Router",
              chips: ["score = 92", "if score >= 90:", "  rank = 'A'", "elif score >= 70:", "  rank = 'B'", "else:", "  rank = 'C'"],
              starterCode: "score = 92\nif score >= 70:\n  rank = 'B'\nelif score >= 90:\n  rank = 'A'\nelse:\n  rank = 'C'\nprint(rank)",
              solutionCode: "score = 92\nif score >= 90:\n  rank = 'A'\nelif score >= 70:\n  rank = 'B'\nelse:\n  rank = 'C'\nprint(rank)",
              expectedVar: ["rank", "A"],
              goalLabel: "Make rank = 'A'",
              hint: "Check score >= 90 BEFORE score >= 70 so 92 gets 'A'!",
            };
          }
          const score = idx === 0 ? 92 : rng.int(35, 100);
          const hi = idx === 0 ? 90 : rng.int(84, 94);
          const mid = idx === 0 ? 70 : rng.int(62, 76);
          const expected = score >= hi ? "A" : score >= mid ? "B" : "C";
          return {
            key: `pyif-${score}-${hi}-${mid}`,
            stageMode: "vars",
            stageLabel: `Branch #${idx + 1}`,
            chips: [`score = ${score}`, `if score >= ${hi}:`, "  rank = 'A'", `elif score >= ${mid}:`, "  rank = 'B'", "else:", "  rank = 'C'"],
            starterCode: `score = ${score}\nrank = 'C'\nif score >= ${hi}:\n  rank = 'A'`,
            solutionCode: `score = ${score}\nif score >= ${hi}:\n  rank = 'A'\nelif score >= ${mid}:\n  rank = 'B'\nelse:\n  rank = 'C'`,
            expectedVar: ["rank", expected],
            goalLabel: `score=${score} (${hi}/${mid}) → '${expected}'`,
          };
        }),
    },
    {
      id: "py-while-loops",
      tier: "hs",
      icon: "⏳",
      title: "while Loops & Halting Guards",
      prompt: "Double or step a variable inside a while loop until it reaches the target threshold!",
      speech: {
        en: "Step a Python while loop and make sure the loop variable approaches its stop condition!",
        fr: "Exécute une boucle while en Python en veillant à ce que la condition finisse par s'arrêter !",
        zh: "运行 Python 的 while 循环，确保循环变量不断靠近终止条件！",
        yue: "行一次 Python 嘅 while 迴圈，確保迴圈變數會逐步到達停止條件！",
      },
      biggerIdea: {
        summary: "A `while` loop repeats as long as its test stays True. Every while loop needs progress toward making the test False!",
        formula: "while x < limit: x *= 2   ⇒   ⌈log₂(limit)⌉ steps",
        note: "Forgetting to update the loop variable causes an infinite loop.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "while Loops & Halting Guards",
        paragraphs: [
          "Unlike `for`, a `while` loop runs until a condition changes. This makes `while` ideal when you don't know the exact step count upfront—such as doubling until passing a limit.",
          "Our safe sandbox stops runaway loops automatically after 140 cycles, so test freely without freezing your browser!",
        ],
        formula: "Invariant: x > 0 and steps = log₂(x)",
        note: "Verify both the entry condition and the loop exit value.",
        flowSteps: ["x = 1", "x *= 2", "x >= 32"],
        example: "while x < 32",
        result: "x = 32",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const x0 = idx === 0 ? 1 : rng.int(1, 5);
          const mult = idx === 0 ? 2 : rng.pick([2, 3]);
          const tgt = idx === 0 ? 32 : rng.int(16, 180);
          return {
            key: `pywhile-${x0}-${mult}-${tgt}`,
            stageMode: "vars",
            stageLabel: `While < ${tgt}`,
            chips: [`x = ${x0}`, `while x < ${tgt}:`, `  x = x * ${mult}`, "print(x)"],
            starterCode: `x = ${x0}\nwhile x < ${tgt}:\n  x = x * ${mult}\nprint(x)`,
            solutionCode: `x = ${x0}\nwhile x < ${tgt}:\n  x = x * ${mult}\nprint(x)`,
            checkWin: (f) => Number(f.vars.x) >= tgt,
            goalLabel: `x=${x0} (×${mult}) ≥ ${tgt}`,
            hint: `Step or Run to watch x grow by ×${mult} until x ≥ ${tgt}!`,
          };
        }),
    },
    {
      id: "py-functions-def",
      tier: "hs",
      icon: "🧱",
      title: "def Functions & Parameters",
      prompt: "Define a reusable def step_n(k) function and call it to navigate the maze!",
      speech: {
        en: "Define a Python function with def and pass a parameter k to reuse movement steps!",
        fr: "Définis une fonction Python avec def et passe un paramètre k pour réutiliser les pas !",
        zh: "用 def 定义带参数的 Python 函数，通过传参复用移动步骤！",
        yue: "用 def 定義帶參數嘅 Python 函數，透過傳入參數重複使用移動步驟！",
      },
      biggerIdea: {
        summary: "Parameters turn a fixed recipe into a flexible machine—`step_n(3)` moves 3, while `step_n(5)` moves 5!",
        formula: "def fn(param): body",
        note: "Local parameters live inside their own call frame on the stack.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "def Functions & Parameters",
        paragraphs: [
          "Defining `def step_n(k):` registers a function object without running it immediately. Only when you call `step_n(3)` does Python create a stack frame with `k = 3`.",
          "Parameters isolate local data so calling the same function with different arguments stays completely predictable.",
        ],
        formula: "def step_n(k): for i in range(k): move()",
        note: "Separate defining (`def`) from calling (`fn(arg)`).",
        flowSteps: ["def step_n(k)", "step_n(3)", "3 moves"],
        example: "step_n(3)",
        result: "At 🏁",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              stageMode: "grid",
              stageLabel: "Function Call",
              cols: 5,
              rows: 5,
              start: [0, 1],
              startDir: 0,
              goal: [3, 3],
              gems: [[3, 1], [3, 2]],
              chips: ["def step_n(k):", "  for i in range(k):", "    move()", "step_n(3)", "turn_right()", "step_n(2)"],
              starterCode: "def step_n(k):\n  for i in range(k):\n    move()\n\nstep_n(3)\nturn_right()\nstep_n(1)",
              solutionCode: "def step_n(k):\n  for i in range(k):\n    move()\n\nstep_n(3)\nturn_right()\nstep_n(2)",
              goalLabel: "Call step_n(2) to 🏁",
              hint: "Change the second call from step_n(1) to step_n(2)!",
            };
          }
          const cols = rng.int(5, 7);
          const rows = rng.int(5, 7);
          const sx = rng.int(0, 1);
          const sy = rng.int(0, 2);
          const dx = rng.int(2, cols - 1 - sx);
          const dy = rng.int(1, rows - 1 - sy);
          const gemY = rng.int(sy, sy + dy);
          return {
            key: `pydef-${cols}x${rows}-${sx},${sy}-${dx}-${dy}-g${gemY}`,
            stageMode: "grid",
            stageLabel: `Def #${idx + 1}`,
            cols,
            rows,
            start: [sx, sy],
            startDir: 0,
            goal: [sx + dx, sy + dy],
            gems: [[sx + dx, gemY]],
            chips: ["def step_n(k):", `step_n(${dx})`, "turn_right()", `step_n(${dy})`],
            starterCode: `def step_n(k):\n  for i in range(k):\n    move()\n\nstep_n(${dx})\nturn_right()\nstep_n(${dy})`,
            solutionCode: `def step_n(k):\n  for i in range(k):\n    move()\n\nstep_n(${dx})\nturn_right()\nstep_n(${dy})`,
            goalLabel: `Move (${dx}, ${dy})`,
          };
        }),
    },
    {
      id: "py-return-values",
      tier: "hs",
      icon: "📤",
      title: "Functions with return",
      prompt: "Use return to send a computed value out of a function so callers can combine results!",
      speech: {
        en: "Use return inside a Python function so the answer flows back to the caller expression!",
        fr: "Utilise return dans une fonction Python pour renvoyer le résultat calculé !",
        zh: "在 Python 函数里使用 return 返回计算结果，让调用方继续组合运算！",
        yue: "喺 Python 函數入面用 return 傳回計算結果，等呼叫嗰邊繼續運算！",
      },
      biggerIdea: {
        summary: "`print()` shows text to humans; `return` hands an actual value back to Python so you can save or compose it.",
        formula: "res = f(a) + f(b)",
        note: "Executing `return` exits the function frame immediately.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Functions with return",
        paragraphs: [
          "A function without `return` hands back `None`. Adding `return w * h` sends the numeric result back to whatever variable or math expression called the function.",
          "Because `return` passes back real values, you can compose calls like `total = area(3, 4) + area(2, 5)`.",
        ],
        formula: "def area(w, h): return w * h",
        note: "Never confuse printing a value with returning a value.",
        flowSteps: ["area(4, 5)", "return 20", "total = 20"],
        example: "return w * h",
        result: "total = 26",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              stageMode: "vars",
              stageLabel: "Return Values",
              chips: ["def area(w, h):", "  return w * h", "total = area(4, 5) + area(2, 3)", "print(total)"],
              starterCode: "def area(w, h):\n  return w + h\n\ntotal = area(4, 5) + area(2, 3)\nprint(total)",
              solutionCode: "def area(w, h):\n  return w * h\n\ntotal = area(4, 5) + area(2, 3)\nprint(total)",
              expectedVar: ["total", 26],
              goalLabel: "Make total = 26",
              hint: "Fix return w + h to return w * h so area multiplies width and height!",
            };
          }
          const w1 = rng.int(2, 11);
          const h1 = rng.int(2, 11);
          const w2 = rng.int(2, 10);
          const h2 = rng.int(2, 10);
          const ans = w1 * h1 + w2 * h2;
          return {
            key: `pyret-${w1}x${h1}+${w2}x${h2}`,
            stageMode: "vars",
            stageLabel: `Return #${idx + 1}`,
            chips: ["def area(w, h):", "  return w * h", `total = area(${w1}, ${h1}) + area(${w2}, ${h2})`],
            starterCode: `def area(w, h):\n  return w * h\n\ntotal = area(${w1}, ${h1}) + area(${w2}, ${h2})\nprint(total)`,
            solutionCode: `def area(w, h):\n  return w * h\n\ntotal = area(${w1}, ${h1}) + area(${w2}, ${h2})\nprint(total)`,
            expectedVar: ["total", ans],
            goalLabel: `Return ${ans}`,
          };
        }),
    },
    {
      id: "py-list-basics",
      tier: "hs",
      icon: "📋",
      title: "Python Lists & Indexing",
      prompt: "Read, update, and append elements in a Python list using 0-based indices!",
      speech: {
        en: "Practice Python lists by reading index zero, updating slots, and appending new numbers!",
        fr: "Pratique les listes Python avec l'index zéro, les mises à jour et append !",
        zh: "练习 Python 列表的从零索引、元素修改和末尾追加操作！",
        yue: "練習 Python 串列嘅由零開始索引、修改數值同尾端加入元素！",
      },
      biggerIdea: {
        summary: "Python lists start counting at index `0`, so `arr[0]` is the first item and `arr[-1]` is the last item.",
        formula: "arr = [a₀, a₁, …]   |   len(arr) = n",
        note: "Indexing runs in O(1) instant time regardless of list length.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Python Lists & Indexing",
        paragraphs: [
          "A list holds an ordered row of values inside square brackets `[3, 7, 2]`. Python numbers slots starting at `0`, so the first item lives at `arr[0]`.",
          "Negative indices count backward from the end (`arr[-1]` is the last item), and `arr.append(x)` grows the list by one slot.",
        ],
        formula: "arr[0] (first),  arr[-1] (last),  arr.append(v)",
        note: "Index `n` on a list of length `n` is out of bounds—valid indices are `0 .. n-1`.",
        flowSteps: ["arr = [3, 7]", "arr.append(9)", "arr[2] == 9"],
        example: "arr = [3,7,2]",
        result: "[3,7,2,9]",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              stageMode: "vars",
              stageLabel: "List Bars",
              chips: ["nums = [3, 7, 2]", "nums.append(9)", "top = nums[-1]", "print(nums)"],
              starterCode: "nums = [3, 7, 2]\nnums.append(9)\ntop = nums[-1]\nprint(nums)",
              solutionCode: "nums = [3, 7, 2]\nnums.append(9)\ntop = nums[-1]\nprint(nums)",
              expectedVar: ["top", 9],
              goalLabel: "Append 9 (top = 9)",
              hint: "Step through to watch [3, 7, 2] grow a fourth bar of height 9!",
            };
          }
          const a = rng.int(2, 8);
          const b = rng.int(3, 12);
          const c = rng.int(4, 15);
          const d = rng.int(5, 18);
          return {
            key: `pylist-${idx}-${a}-${b}-${c}-${d}`,
            stageMode: "vars",
            stageLabel: `List #${idx + 1}`,
            chips: [`nums = [${a}, ${b}, ${c}]`, `nums.append(${d})`, "top = nums[-1]"],
            starterCode: `nums = [${a}, ${b}, ${c}]\nnums.append(${d})\ntop = nums[-1]`,
            solutionCode: `nums = [${a}, ${b}, ${c}]\nnums.append(${d})\ntop = nums[-1]`,
            expectedVar: ["top", d],
            goalLabel: `Make top = ${d}`,
          };
        }),
    },
    {
      id: "py-for-each-list",
      tier: "hs",
      icon: "➕",
      title: "List Accumulators",
      prompt: "Sweep across a list with a for-loop accumulator to sum every score cleanly!",
      speech: {
        en: "Loop through each item in a Python list to accumulate the exact sum!",
        fr: "Parcours chaque élément d'une liste Python pour accumuler la somme exacte !",
        zh: "用 for 循环遍历 Python 列表中的每个元素，累加计算出总和！",
        yue: "用 for 迴圈逐個行過 Python 串列元素，累加計出總和！",
      },
      biggerIdea: {
        summary: "An accumulator starts at `total = 0` before the loop and adds each element `x` inside `for x in nums:`.",
        formula: "total = Σ_{x ∈ nums} x",
        note: "Initialize the accumulator BEFORE the loop—never inside it!",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "List Accumulators",
        paragraphs: [
          "To combine every element of a list, create a running accumulator variable (`total = 0`) right above the loop.",
          "As `for x in nums:` visits each number one by one, `total += x` adds it in. After the final item, `total` holds the complete sum.",
        ],
        formula: "total = 0;  for x in nums: total += x",
        note: "For a product accumulator, start at `1` instead of `0`!",
        flowSteps: ["total = 0", "total += x", "Sum ready"],
        example: "[4, 6, 5]",
        result: "total = 15",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const arr = idx === 0 ? [4, 6, 5, 3] : [rng.int(2, 9), rng.int(2, 9), rng.int(2, 9), rng.int(1, 8)];
          const sum = arr.reduce((s, v) => s + v, 0);
          return {
            key: `pyacc-${idx}-${arr.join("-")}`,
            stageMode: "vars",
            stageLabel: "Accumulator",
            chips: [`nums = [${arr.join(", ")}]`, "total = 0", "for x in nums:", "  total += x", "print(total)"],
            starterCode: `nums = [${arr.join(", ")}]\ntotal = 0\nfor x in nums:\n  total += x\nprint(total)`,
            solutionCode: `nums = [${arr.join(", ")}]\ntotal = 0\nfor x in nums:\n  total += x\nprint(total)`,
            expectedVar: ["total", sum],
            goalLabel: `Sum = ${sum}`,
            hint: `Run to watch total accumulate all ${arr.length} numbers up to ${sum}!`,
          };
        }),
    },
    {
      id: "py-nested-grids",
      tier: "hs",
      icon: "🧮",
      title: "2D Nested Loops",
      prompt: "Trace nested row and column loops in Python and count total cells visited!",
      speech: {
        en: "Trace a nested row and column loop in Python to count all cells in a grid!",
        fr: "Suis une boucle imbriquée lignes-colonnes en Python pour compter chaque case !",
        zh: "追踪 Python 里的双层行列循环，数出网格总共经过多少个格子！",
        yue: "追蹤 Python 嘅雙層行同列迴圈，數下總共行過幾多個格仔！",
      },
      biggerIdea: {
        summary: "An outer loop over `rows` and inner loop over `cols` visits `rows × cols` pairs `(r, c)`.",
        formula: "count = rows × cols",
        note: "Nested loops model matrices, images, and game boards.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "2D Nested Loops",
        paragraphs: [
          "Whenever you process a 2D table of rows and columns, the outer loop picks one row `r` while the inner loop sweeps across every column `c` in that row.",
          "Counting each visit increases `count` by 1, ending cleanly at `rows * cols`.",
        ],
        formula: "for r in range(R): for c in range(C): count += 1",
        note: "Total work grows quadratically when R = C = N: O(N²).",
        flowSteps: ["r = 0..R-1", "c = 0..C-1", "count = R×C"],
        example: "3 × 4 grid",
        result: "count = 12",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const R = idx === 0 ? 3 : rng.int(2, 9);
          const C = idx === 0 ? 4 : rng.int(2, 9);
          const w = idx === 0 ? 1 : rng.int(1, 4);
          return {
            key: `py2d-${R}x${C}-w${w}`,
            stageMode: "vars",
            stageLabel: `${R}×${C} Matrix`,
            chips: ["count = 0", `for r in range(${R}):`, `  for c in range(${C}):`, `    count += ${w}`],
            starterCode: `count = 0\nfor r in range(${R}):\n  for c in range(${C}):\n    count += ${w}\nprint(count)`,
            solutionCode: `count = 0\nfor r in range(${R}):\n  for c in range(${C}):\n    count += ${w}\nprint(count)`,
            expectedVar: ["count", R * C * w],
            goalLabel: `count = ${R * C * w}`,
          };
        }),
    },
    {
      id: "py-debugging-trace",
      tier: "hs",
      icon: "🐞",
      title: "Step Debugger & Bug Hunt",
      prompt: "Step line-by-line to spot the off-by-one bug and fix the Python expression!",
      speech: {
        en: "Use Step to hunt down the off-by-one bug and fix the Python expression!",
        fr: "Utilise Pas à pas pour repérer l'erreur d'indice et corriger le programme Python !",
        zh: "用单步调试找出差一错误并修复 Python 代码！",
        yue: "用逐行除錯搵出差一錯誤，再修正 Python 程式！",
      },
      biggerIdea: {
        summary: "Off-by-one bugs happen when a loop starts or stops one step too early (`range(n)` ends at `n - 1`).",
        formula: "Sum 1..n = range(1, n + 1)",
        note: "Single-stepping with live variable chips catches off-by-one bugs immediately.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Step Debugger & Bug Hunt",
        paragraphs: [
          "The most famous bug in programming is the off-by-one error: `range(1, n)` stops at `n - 1` because Python excludes the stop bound!",
          "To sum integers `1` through `n` inclusive, write `range(1, n + 1)`.",
        ],
        formula: "range(1, n + 1) = [1, 2, …, n]",
        note: "Check `n = 1` and `n = 4` by hand when debugging loops.",
        flowSteps: ["range(1, 5)", "1+2+3+4+5?", "range(1, 6)"],
        example: "sum 1..5",
        result: "total = 15",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const lo = idx === 0 ? 1 : rng.int(1, 6);
          const n = idx === 0 ? 5 : rng.int(lo + 3, lo + 14);
          const mult = idx === 0 ? 1 : rng.int(1, 3);
          let expected = 0;
          for (let k = lo; k <= n; k++) expected += k * mult;
          const term = mult === 1 ? "k" : `k * ${mult}`;
          return {
            key: `pydbg-${lo}..${n}-m${mult}`,
            stageMode: "vars",
            stageLabel: `Sum ${lo}..${n}`,
            chips: ["total = 0", `for k in range(${lo}, ${n + 1}):`, `  total += ${term}`, "print(total)"],
            starterCode: `total = 0\nfor k in range(${lo}, ${n}):\n  total += ${term}\nprint(total)`,
            solutionCode: `total = 0\nfor k in range(${lo}, ${n + 1}):\n  total += ${term}\nprint(total)`,
            expectedVar: ["total", expected],
            goalLabel: `Sum ${lo}..${n} (×${mult}) = ${expected}`,
            hint: `range(${lo}, ${n}) misses ${n}! Fix the upper bound to ${n + 1}.`,
          };
        }),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("coding", "u3-python-basics", chapters);
  }
})();
