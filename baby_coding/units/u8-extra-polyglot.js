/* Unit 8 (Extra Material): Rosetta Stone & Polyglot Challenge Labs across 3-6 to PhD (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCodingKit;
  const { Blocks, Py, Lisp, buildExplanation, tierLabel } = K;

  const chapters = [
    {
      id: "polyglot-rosetta-path",
      tier: "3-6",
      isExtra: true,
      icon: "🦊",
      title: "Rosetta: Fox's Zigzag Sprint",
      prompt: "Guide Fox in a zigzag staircase around blue puddles using Repeat and Turn blocks!",
      speech: {
        en: "Guide Fox in a zigzag staircase around blue puddles using Repeat and Turn blocks!",
        fr: "Guide Renard en zigzag autour des flaques avec Répéter et Tourner !",
        zh: "用重复和转弯积木指挥小狐狸走过锯齿小路，避开蓝色水洼！",
        yue: "用重複同轉彎積木指揮狐狸仔行過鋸齒小路，避開藍色水氹！",
      },
      biggerIdea: {
        summary: "A zigzag staircase repeats the same 4-block corner rhythm `(Forward, Right, Forward, Left)` over and over!",
        formula: "Repeat N { Forward; Right; Forward; Left }",
        note: "Spotting repeating geometric motifs lets one tiny loop climb huge stairs.",
      },
      mount: (ctx) =>
        Blocks.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              sprite: "🦊",
              stageLabel: "Zigzag Sprint",
              tierLabel: tierLabel(idx),
              cols: 5,
              rows: 5,
              start: [0, 0],
              startDir: 0,
              goal: [2, 2],
              puddles: [[0, 1], [2, 0], [1, 2]],
              gems: [[1, 0], [1, 1], [2, 1]],
              palette: ["repeat", "forward", "right", "left"],
              defaultRepeat: 2,
              starter: [
                {
                  type: "repeat",
                  count: 1,
                  children: [{ type: "forward" }, { type: "right" }, { type: "forward" }, { type: "left" }],
                },
              ],
              goalLabel: "Zigzag 2× to 🏁",
              hint: "Tap + on Repeat 1× to make it Repeat 2× and climb the diagonal!",
            };
          }
          const cols = rng.int(5, 7);
          const rows = rng.int(5, 7);
          const steps = rng.int(2, 3);
          const upZig = rng.int(0, 1) === 1;
          const sx = rng.int(0, cols - 1 - steps);
          const sy = upZig ? rng.int(steps, rows - 1) : rng.int(0, rows - 1 - steps);
          const gx = sx + steps;
          const gy = upZig ? sy - steps : sy + steps;
          const gems = [[sx + 1, sy], [sx + 1, upZig ? sy - 1 : sy + 1]];
          const puddles = [[sx, upZig ? sy - 1 : sy + 1]];
          const children = upZig
            ? [{ type: "forward" }, { type: "left" }, { type: "forward" }, { type: "right" }]
            : [{ type: "forward" }, { type: "right" }, { type: "forward" }, { type: "left" }];
          const sig = `u8zig-${cols}x${rows}-${sx},${sy}->${gx},${gy}-u${upZig ? 1 : 0}`;
          return {
            key: sig,
            sprite: "🦊",
            stageLabel: `Zigzag #${idx + 1}`,
            tierLabel: tierLabel(idx),
            cols,
            rows,
            start: [sx, sy],
            startDir: 0,
            goal: [gx, gy],
            puddles,
            gems,
            palette: ["repeat", "forward", "right", "left"],
            defaultRepeat: steps,
            starter: [{ type: "repeat", count: Math.max(1, steps - 1), children }],
            goalLabel: `Zigzag ${steps}× to (${gx + 1},${gy + 1})`,
          };
        }),
    },
    {
      id: "polyglot-fizzbuzz-kids",
      tier: "7-12",
      isExtra: true,
      icon: "🔔",
      title: "Rosetta: FizzBuzz Number Garden",
      prompt: "Use Python % modulo and if/elif/else to classify multiples of 3 and 5!",
      speech: {
        en: "Use Python modulo and if-elif-else to solve the classic FizzBuzz puzzle!",
        fr: "Utilise le modulo Python et if-elif-else pour résoudre le classique FizzBuzz !",
        zh: "用 Python 取模运算符和条件分支解决经典的 FizzBuzz 倍数判断谜题！",
        yue: "用 Python 餘數運算符同條件分支解決經典嘅 FizzBuzz 倍數謎題！",
      },
      biggerIdea: {
        summary: "Checking `n % 15 == 0` (divisible by BOTH 3 and 5) MUST come before checking `3` or `5` alone!",
        formula: "n % 3 == 0 and n % 5 == 0  ⇒  'FizzBuzz'",
        note: "Order of conditions matters whenever two rules overlap.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Rosetta: FizzBuzz Number Garden",
        paragraphs: [
          "The modulo operator `n % d` returns the remainder after dividing `n` by `d`. When `n % 3 == 0`, `3` divides `n` evenly!",
          "For `n = 15`, BOTH `n % 3 == 0` and `n % 5 == 0` are True, so check their combination first.",
        ],
        formula: "if n%3==0 and n%5==0: 'FizzBuzz'",
        note: "Count FizzBuzz hits up to 30 to test your branch order.",
        flowSteps: ["n = 15", "%3==0 and %5==0", "FizzBuzz"],
        example: "n = 15",
        result: "'FizzBuzz'",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const n = idx === 0 ? 15 : rng.int(1, 55);
          const d1 = idx === 0 ? 3 : rng.pick([2, 3]);
          const d2 = idx === 0 ? 5 : rng.pick([4, 5, 7]);
          const ans = n % (d1 * d2) === 0 ? "FizzBuzz" : n % d1 === 0 ? "Fizz" : n % d2 === 0 ? "Buzz" : String(n);
          return {
            key: `u8fb-${n}-${d1}-${d2}`,
            stageMode: "vars",
            stageLabel: `FizzBuzz(${n})`,
            chips: [`n = ${n}`, `if n % ${d1} == 0 and n % ${d2} == 0:`, "  out = 'FizzBuzz'"],
            starterCode: `n = ${n}\nif n % ${d1} == 0 and n % ${d2} == 0:\n  out = 'FizzBuzz'\nelif n % ${d1} == 0:\n  out = 'Fizz'\nelif n % ${d2} == 0:\n  out = 'Buzz'\nelse:\n  out = str(n)\nprint(out)`,
            solutionCode: `n = ${n}\nif n % ${d1} == 0 and n % ${d2} == 0:\n  out = 'FizzBuzz'\nelif n % ${d1} == 0:\n  out = 'Fizz'\nelif n % ${d2} == 0:\n  out = 'Buzz'\nelse:\n  out = str(n)\nprint(out)`,
            expectedVar: ["out", ans],
            goalLabel: `out = '${ans}' (${d1},${d2})`,
          };
        }),
    },
    {
      id: "polyglot-lisp-squares",
      tier: "7-12",
      isExtra: true,
      icon: "✨",
      title: "Rosetta: Sum of Squares Bubble",
      prompt: "Combine map, lambda, and foldl in Lisp to square every number and sum the results!",
      speech: {
        en: "Snap map, lambda, and foldl bubbles together to compute a sum of squares in Lisp!",
        fr: "Assemble map, lambda et foldl en Lisp pour calculer une somme de carrés !",
        zh: "在 Lisp 中把 map、lambda 和 foldl 组合在一起，计算平方和！",
        yue: "喺 Lisp 將 map、lambda 同 foldl 組合埋一齊，計出平方和！",
      },
      biggerIdea: {
        summary: "Map-Reduce pipelines first transform each element independently (`map`), then combine them (`foldl`)!",
        formula: "Σ x² = (foldl + 0 (map (λ (x) (* x x)) xs))",
        note: "This exact MapReduce pattern powers massive distributed data processing.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Rosetta: Sum of Squares Bubble",
        paragraphs: [
          "Notice how readable MapReduce is as nested bubbles: inner `(map ...)` turns `'(1 2 3)` into `'(1 4 9)`, and outer `(foldl + 0 ...)` sums them to `14`.",
          "Zero loop variables, zero off-by-one bugs!",
        ],
        formula: "(foldl + 0 (map sq '(1 2 3))) = 14",
        note: "Compare with Python's `sum([x*x for x in [1,2,3]])`.",
        flowSteps: ["map x²", "'(1 4 9)", "foldl + → 14"],
        example: "'(1 2 3)",
        result: "14",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const xs = idx === 0 ? [1, 2, 3] : [rng.int(1, 9), rng.int(1, 9), rng.int(1, 9)];
          const add = idx === 0 ? 0 : rng.int(0, 4);
          const ans = xs.reduce((s, x) => s + x * x, add);
          const expr = `(foldl + ${add} (map (lambda (x) (* x x)) '(${xs.join(" ")})))`;
          return {
            key: `u8sq-${expr}`,
            stageLabel: "Map-Reduce Σx²",
            starterExpr: expr,
            solutionExpr: expr,
            target: String(ans),
            chips: [expr],
            goalLabel: `Reduce to ${ans}`,
          };
        }),
    },
    {
      id: "polyglot-turtle-spiral",
      tier: "hs",
      isExtra: true,
      icon: "🌀",
      title: "Challenge: Golden Turtle Spiral",
      prompt: "Grow step length each iteration in Python turtle to spin outward into a crisp geometric spiral!",
      speech: {
        en: "Increase forward distance on each loop turn in Python to draw a geometric spiral!",
        fr: "Augmente la distance forward à chaque tour de boucle en Python pour tracer une spirale !",
        zh: "在 Python 循环中逐次增加前进长度并固定转角，画出漂亮的几何螺旋线！",
        yue: "喺 Python 迴圈入面每次加大前進距離同固定轉角，畫出靚靚幾何螺旋！",
      },
      biggerIdea: {
        summary: "Adding `i * step` inside `for i in range(n): forward(base + i * step)` turns a closed polygon into an expanding spiral!",
        formula: "L_i = L₀ + i · ΔL,   θ = const",
        note: "Changing `angle` slightly from 90° to 92° creates hypnotic pinwheel spirals.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Challenge: Golden Turtle Spiral",
        paragraphs: [
          "A constant step length + 90° turn draws a square over and over on top of itself. Making step length grow linearly with loop counter `i` opens the path into a spiral!",
          "Try angles like `90°` (square spiral), `60°` (hex spiral), or `88°` (twisted pinwheel).",
        ],
        formula: "for i in range(N): forward(10 + i * 6); right(angle)",
        note: "Loop index `i` drives both count and geometry at once.",
        flowSteps: ["L = 10 + i*6", "right(angle)", "Spiral out"],
        example: "12 turns",
        result: "Spiral",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const turns = idx === 0 ? 12 : rng.int(8, 20);
          const deg = idx === 0 ? 90 : rng.pick([45, 60, 72, 86, 88, 90, 92, 120]);
          const baseLen = idx === 0 ? 10 : rng.int(6, 16);
          const grow = idx === 0 ? 5 : rng.int(3, 8);
          return {
            key: `u8spi-${turns}-${deg}-${baseLen}-${grow}`,
            stageMode: "turtle",
            turtle: true,
            stageLabel: `Spiral (${deg}°)`,
            chips: [`for i in range(${turns}):`, `  forward(${baseLen} + i * ${grow})`, `  right(${deg})`],
            starterCode: `for i in range(${turns}):\n  forward(${baseLen} + i * ${grow})\n  right(${deg})`,
            solutionCode: `for i in range(${turns}):\n  forward(${baseLen} + i * ${grow})\n  right(${deg})`,
            checkWin: (f) => (f.world?.trail?.length || 0) >= turns + 1,
            goalLabel: `Draw ${turns}-arm spiral`,
          };
        }),
    },
    {
      id: "polyglot-collatz-hail",
      tier: "ug",
      isExtra: true,
      icon: "☄️",
      title: "Challenge: Collatz Hailstone",
      prompt: "Trace 3n + 1 vs n // 2 in Python until the hailstone trajectory drops all the way to 1!",
      speech: {
        en: "Run the Collatz 3n plus 1 hailstone sequence in Python and count how many steps reach 1!",
        fr: "Exécute la suite de Syracuse 3n + 1 en Python et compte les étapes jusqu'à 1 !",
        zh: "在 Python 中模拟考拉兹 3n+1 冰雹序列，统计多少步降落到 1！",
        yue: "喺 Python 入面模擬考拉茲 3n+1 冰雹數列，數下要幾多步先跌到去 1！",
      },
      biggerIdea: {
        summary: "Whether `3n + 1` halts for EVERY positive integer is one of mathematics' most famous unsolved mysteries!",
        formula: "f(n) = n/2 if even else 3n + 1",
        note: "Record the trajectory inside a Python list `seq` to visualize peaks and drops.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Challenge: Collatz Hailstone",
        paragraphs: [
          "Starting from any positive integer `n`, halve even numbers (`n // 2`) and apply `3 * n + 1` to odd numbers.",
          "Notice that `3n + 1` is always even for odd `n`, so the very next step halves it immediately.",
        ],
        formula: "n = 6 → 3 → 10 → 5 → 16 → 8 → 4 → 2 → 1",
        note: "Watch the array bars jump up to 16 and glide down to 1!",
        flowSteps: ["n = 6", "peaks at 16", "hits 1"],
        example: "n = 6",
        result: "steps = 8",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const n0 = idx === 0 ? 6 : rng.int(3, 75);
          let t = n0;
          let s = 0;
          while (t !== 1 && s < 120) {
            t = t % 2 === 0 ? t / 2 : 3 * t + 1;
            s++;
          }
          return {
            key: `u8col-${n0}`,
            stageMode: "vars",
            stageLabel: `Collatz(${n0})`,
            chips: [`n = ${n0}`, "seq = [n]", "while n != 1:"],
            starterCode: `n = ${n0}\nseq = [n]\nsteps = 0\nwhile n != 1:\n  if n % 2 == 0:\n    n = n // 2\n  else:\n    n = 3 * n + 1\n  seq.append(n)\n  steps += 1\nprint(steps)`,
            solutionCode: `n = ${n0}\nseq = [n]\nsteps = 0\nwhile n != 1:\n  if n % 2 == 0:\n    n = n // 2\n  else:\n    n = 3 * n + 1\n  seq.append(n)\n  steps += 1\nprint(steps)`,
            expectedVar: ["steps", s],
            goalLabel: `steps = ${s}`,
          };
        }),
    },
    {
      id: "polyglot-sieve-primes",
      tier: "ms",
      isExtra: true,
      icon: "💎",
      title: "Challenge: Prime Filter Pipeline",
      prompt: "Sift out composite multiples from a Lisp list using filter and modulo!",
      speech: {
        en: "Use filter and modulo in Lisp to sieve out multiples of 2 and 3 like Eratosthenes!",
        fr: "Utilise filter et modulo en Lisp pour cribler les multiples de 2 et 3 comme Ératosthène !",
        zh: "在 Lisp 中用 filter 和取模运算实现埃拉托斯特尼素数筛！",
        yue: "喺 Lisp 入面用 filter 同餘數運算實現埃拉托斯特尼質數篩！",
      },
      biggerIdea: {
        summary: "Filtering out `(mod n p) = 0` for each prime `p ≤ √N` leaves purely prime survivors!",
        formula: "(filter (λ (n) (> (mod n p) 0)) xs)",
        note: "Composing sieve filters expresses Eratosthenes' Sieve declaratively.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Challenge: Prime Filter Pipeline",
        paragraphs: [
          "Every composite number below 25 is divisible by 2 or 3! Filtering out numbers with `(mod n 2) = 0` and `(mod n 3) = 0` leaves only primes from `5` to `23`.",
          "Chaining two `filter` steps shows how declarative pipelines replace nested loop indices.",
        ],
        formula: "filter(¬div3, filter(¬div2, [5..19]))",
        note: "Prepending `2` and `3` completes the full prime list!",
        flowSteps: ["sieve mod 2", "sieve mod 3", "Primes!"],
        example: "'(5 6 7 8 9 10 11)",
        result: "'(5 7 11)",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const start = idx === 0 ? 5 : rng.int(5, 16);
          const len = idx === 0 ? 7 : rng.int(5, 10);
          const xs = Array.from({ length: len }, (_, k) => start + k);
          const p1 = idx === 0 ? 2 : rng.pick([2, 3]);
          const p2 = idx === 0 ? 3 : rng.pick([3, 5]);
          const primes = xs.filter((n) => n % p1 !== 0 && n % p2 !== 0);
          const expr = `(filter (lambda (n) (> (mod n ${p2}) 0)) (filter (lambda (n) (> (mod n ${p1}) 0)) '(${xs.join(" ")})))`;
          const target = `'(${primes.join(" ")})`;
          return {
            key: `u8sieve-${expr}`,
            stageLabel: "Sieve Filter",
            starterExpr: expr,
            solutionExpr: expr,
            target,
            chips: [expr],
            goalLabel: `Keep ${target}`,
          };
        }),
    },
    {
      id: "polyglot-env-frames",
      tier: "phd",
      isExtra: true,
      icon: "🔒",
      title: "Lab: Lexical Scope Closures",
      prompt: "Test nested Python functions returning inner functions that capture outer bindings!",
      speech: {
        en: "Trace lexical closures in Python where an inner def captures an outer multiplier!",
        fr: "Suis les fermetures lexicales en Python où une fonction interne capture un multiplicateur !",
        zh: "在 Python 中测试词法作用域闭包，让内部函数捕获并记住外部乘数！",
        yue: "喺 Python 入面測試詞法作用域閉包，等內部函數記住外部乘數！",
      },
      biggerIdea: {
        summary: "Both Python and Lisp support first-class lexical closures—functions carry their defining scope wherever they go.",
        formula: "def make_mul(k): return inner(x) → k * x",
        note: "Compare `make_mul` in Python with `(make-adder)` in Unit 6!",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Lab: Lexical Scope Closures",
        paragraphs: [
          "Even in an imperative language like Python, functions are first-class values that can be returned from other functions.",
          "Calling `make_mul(3)` builds an inner closure remembering `k = 3`, so `times3(7)` returns `21`.",
        ],
        formula: "Closure = (CodePointer, CapturedEnv)",
        note: "Watch the call stack push `make_mul` then `mul` in sequence.",
        flowSteps: ["make_mul(3)", "times3 = fn", "times3(7) = 21"],
        example: "times3(7)",
        result: "21",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const k = idx === 0 ? 3 : rng.int(2, 16);
          const x = idx === 0 ? 7 : rng.int(2, 16);
          const b = idx === 0 ? 0 : rng.int(0, 9);
          const ans = k * x + b;
          const exprStr = b === 0 ? "k * x" : `k * x + ${b}`;
          return {
            key: `u8clos-${k}-${x}-${b}`,
            stageMode: "vars",
            stageLabel: "Python Closure",
            chips: [`k = ${k}`, `x = ${x}`, `return ${exprStr}`],
            starterCode: `def make_mul(k):\n  def inner(x):\n    return ${exprStr}\n  return inner\n\ntimes_k = make_mul(${k})\nans = times_k(${x})\nprint(ans)`,
            solutionCode: `def make_mul(k):\n  def inner(x):\n    return ${exprStr}\n  return inner\n\ntimes_k = make_mul(${k})\nans = times_k(${x})\nprint(ans)`,
            expectedVar: ["ans", ans],
            goalLabel: `ans = ${ans}`,
          };
        }),
    },
    {
      id: "polyglot-quicksort-lisp",
      tier: "phd",
      isExtra: true,
      icon: "⚡",
      title: "Lab: Functional Partition Sort",
      prompt: "Partition a Lisp list around a pivot using filter (< x p) and append!",
      speech: {
        en: "Sort a Lisp list functionally by filtering smaller and larger elements around a pivot!",
        fr: "Trie une liste Lisp fonctionnellement en filtrant autour d'un pivot avec append !",
        zh: "在 Lisp 中用函数式分治排序：围绕基准点过滤左右子列表并递归拼接！",
        yue: "喺 Lisp 入面用函數式分治排序：圍繞基準點過濾左右子串列再遞歸拼接！",
      },
      biggerIdea: {
        summary: "Functional Quicksort needs zero in-place array mutations—just `(append (qsort (<p)) (list p) (qsort (>=p)))`!",
        formula: "QSort(p :: xs) = QSort(filter(<p, xs)) ++ [p] ++ QSort(filter(>=p, xs))",
        note: "Expected O(n log n) comparisons with crystal-clear algebraic structure.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Lab: Functional Partition Sort",
        paragraphs: [
          "Instead of juggling swap indices, functional Quicksort splits the tail around `p = (first xs)` using two `filter` calls.",
          "Sorting both halves recursively and joining with `append` produces the sorted list cleanly.",
        ],
        formula: "Base: '() → '()   |   Inductive: append(L, [p], R)",
        note: "Pure functional sorting preserves the original list intact.",
        flowSteps: ["pivot p", "filter <p / >=p", "append"],
        example: "(qsort '(7 2 5 1))",
        result: "'(1 2 5 7)",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const xs = idx === 0 ? [7, 2, 5, 1] : [rng.int(5, 9), rng.int(1, 4), rng.int(6, 12), rng.int(2, 8)];
          const sorted = xs.slice().sort((a, b) => a - b);
          const target = `'(${sorted.join(" ")})`;
          const expr =
            `(define (qsort xs) (if (empty? xs) '() (append (qsort (filter (lambda (x) (< x (first xs))) (rest xs))) (list (first xs)) (qsort (filter (lambda (x) (>= x (first xs))) (rest xs))))))\n` +
            `(qsort '(${xs.join(" ")}))`;
          return {
            key: `u8qs-${idx}-${xs.join(",")}`,
            stageLabel: "Functional QSort",
            starterExpr: expr,
            solutionExpr: expr,
            target,
            chips: [expr],
            goalLabel: `Sort → ${target}`,
          };
        }),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("coding", "u8-extra-polyglot", chapters);
  }
})();
