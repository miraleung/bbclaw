/* Unit 4 (Undergraduate): Python Recursion, Search, Sorting & Data Structures (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCodingKit;
  const { Py, buildExplanation } = K;

  const chapters = [
    {
      id: "py-recursion-trace",
      tier: "ug",
      icon: "🪆",
      title: "Recursion & Call Stack",
      prompt: "Watch recursive call frames stack up and unwind as fact(n) returns!",
      speech: {
        en: "Step through recursive factorial calls and watch the call stack push and unwind!",
        fr: "Suis les appels récursifs factoriels et observe la pile d'appels s'empiler et se vider !",
        zh: "单步追踪递归阶乘函数，观察调用栈帧如何压入与层层返回！",
        yue: "逐行追蹤遞歸階乘函數，睇住呼叫堆疊點樣疊上去再一層層傳回！",
      },
      biggerIdea: {
        summary: "Every recursive function needs a base case that stops calling itself (`n <= 1`) and a smaller step (`n - 1`) toward it.",
        formula: "n! = n · (n − 1)!,   0! = 1",
        note: "Each call keeps its own local `n` on the call stack.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Recursion & Call Stack",
        paragraphs: [
          "When `fact(4)` calls `fact(3)`, Python pauses `fact(4)` on the call stack until `fact(3)` finishes and returns `6`.",
          "Once the base case `n <= 1` returns `1`, frames unwind upward: `2*1 → 3*2 → 4*6 = 24`.",
        ],
        formula: "fact(4) = 4 × fact(3) = 4 × 3 × 2 × 1 = 24",
        note: "Missing a base case causes infinite recursion (stack overflow).",
        flowSteps: ["fact(4)", "fact(1) → 1", "ans = 24"],
        example: "fact(4)",
        result: "24",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            return {
              stageMode: "vars",
              stageLabel: "fact(4)",
              chips: ["def fact(n):", "  if n <= 1: return 1", "  return n * fact(n - 1)", "ans = fact(4)"],
              starterCode: "def fact(n):\n  if n <= 1:\n    return 1\n  return n * fact(n - 1)\n\nans = fact(4)\nprint(ans)",
              solutionCode: "def fact(n):\n  if n <= 1:\n    return 1\n  return n * fact(n - 1)\n\nans = fact(4)\nprint(ans)",
              expectedVar: ["ans", 24],
              goalLabel: "fact(4) = 24",
              hint: "Tap ▶ Step repeatedly to see the Call Stack Frames grow and unwind to 24!",
            };
          }
          const mode = rng.pick(["fact", "sum", "pow"]);
          if (mode === "sum") {
            const n = rng.int(3, 12);
            const base = rng.int(0, 12);
            const ans = base + (n * (n + 1)) / 2;
            return {
              key: `pyrec-sum-${n}-${base}`,
              stageMode: "vars",
              stageLabel: `sum_to(${n})`,
              chips: ["def f(n):", `  if n <= 0: return ${base}`, "  return n + f(n - 1)", `ans = f(${n})`],
              starterCode: `def f(n):\n  if n <= 0:\n    return ${base}\n  return n + f(n - 1)\n\nans = f(${n})\nprint(ans)`,
              solutionCode: `def f(n):\n  if n <= 0:\n    return ${base}\n  return n + f(n - 1)\n\nans = f(${n})\nprint(ans)`,
              expectedVar: ["ans", ans],
              goalLabel: `sum(${n}) + ${base} = ${ans}`,
            };
          }
          if (mode === "pow") {
            const n = rng.int(2, 8);
            const b = rng.int(2, 4);
            const ans = b ** n;
            return {
              key: `pyrec-pow-${b}-${n}`,
              stageMode: "vars",
              stageLabel: `${b}^${n}`,
              chips: ["def p(n):", "  if n == 0: return 1", `  return ${b} * p(n - 1)`, `ans = p(${n})`],
              starterCode: `def p(n):\n  if n == 0:\n    return 1\n  return ${b} * p(n - 1)\n\nans = p(${n})\nprint(ans)`,
              solutionCode: `def p(n):\n  if n == 0:\n    return 1\n  return ${b} * p(n - 1)\n\nans = p(${n})\nprint(ans)`,
              expectedVar: ["ans", ans],
              goalLabel: `${b}^${n} = ${ans}`,
            };
          }
          const n = rng.int(3, 6);
          const mult = rng.int(1, 6);
          let fact = mult;
          for (let k = 2; k <= n; k++) fact *= k;
          return {
            key: `pyrec-fact-${n}-${mult}`,
            stageMode: "vars",
            stageLabel: `${mult}·${n}!`,
            chips: ["def fact(n):", `  if n <= 1: return ${mult}`, "  return n * fact(n - 1)", `ans = fact(${n})`],
            starterCode: `def fact(n):\n  if n <= 1:\n    return ${mult}\n  return n * fact(n - 1)\n\nans = fact(${n})\nprint(ans)`,
            solutionCode: `def fact(n):\n  if n <= 1:\n    return ${mult}\n  return n * fact(n - 1)\n\nans = fact(${n})\nprint(ans)`,
            expectedVar: ["ans", fact],
            goalLabel: `${mult}·${n}! = ${fact}`,
          };
        }),
    },
    {
      id: "py-fibonacci-dp",
      tier: "ug",
      icon: "🌿",
      title: "Fibonacci & DP Lists",
      prompt: "Build Fibonacci numbers bottom-up inside a DP list in linear O(n) steps!",
      speech: {
        en: "Fill a dynamic programming list in Python so each Fibonacci number reuses the two before it!",
        fr: "Remplis une liste de programmation dynamique en Python pour calculer Fibonacci en O(n) !",
        zh: "用 Python 列表自底向上填表计算斐波那契数列，只需线性时间！",
        yue: "用 Python 串列由底向上填表計斐波那契數列，只需要線性時間！",
      },
      biggerIdea: {
        summary: "Storing previous subproblems in `dp` avoids exponential re-computation—turning O(2ⁿ) into O(n)!",
        formula: "dp[i] = dp[i − 1] + dp[i − 2]",
        note: "Look at the array bars grow exponentially on the stage!",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Fibonacci & DP Lists",
        paragraphs: [
          "Naive recursion `fib(n-1) + fib(n-2)` recomputes `fib(2)` over and over. Dynamic programming stores each solved number once in a list `dp`.",
          "With `dp = [0, 1]`, each new entry simply appends `dp[-1] + dp[-2]` in constant O(1) work per step.",
        ],
        formula: "Time: O(n)   |   Space: O(n) or O(1) rolling",
        note: "Bottom-up tabulation eliminates recursion overhead completely.",
        flowSteps: ["dp = [0, 1]", "dp.append", "dp[n]"],
        example: "fib(6)",
        result: "8",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const a0 = idx === 0 ? 0 : rng.int(0, 4);
          const a1 = idx === 0 ? 1 : rng.int(1, 5);
          const n = idx === 0 ? 6 : rng.int(4, 11);
          const seq = [a0, a1];
          for (let i = 2; i <= n; i++) seq.push(seq[i - 1] + seq[i - 2]);
          return {
            key: `pyfib-${a0}-${a1}-${n}`,
            stageMode: "vars",
            stageLabel: `Fib(${n}) DP`,
            chips: [`dp = [${a0}, ${a1}]`, `for i in range(2, ${n + 1}):`, "  dp.append(dp[-1] + dp[-2])", `ans = dp[${n}]`],
            starterCode: `dp = [${a0}, ${a1}]\nfor i in range(2, ${n + 1}):\n  dp.append(dp[-1] + dp[-2])\nans = dp[${n}]\nprint(ans)`,
            solutionCode: `dp = [${a0}, ${a1}]\nfor i in range(2, ${n + 1}):\n  dp.append(dp[-1] + dp[-2])\nans = dp[${n}]\nprint(ans)`,
            expectedVar: ["ans", seq[n]],
            goalLabel: `dp[${n}] = ${seq[n]}`,
          };
        }),
    },
    {
      id: "py-binary-search",
      tier: "ug",
      icon: "🔍",
      title: "Binary Search Halving",
      prompt: "Halve lo..hi on a sorted Python list until mid hits the target index!",
      speech: {
        en: "Step binary search in Python and watch lo, mid, and hi cut the search space in half!",
        fr: "Exécute la recherche binaire en Python et observe lo, mid et hi diviser la liste par deux !",
        zh: "单步运行 Python 二分查找，观察左右指针如何每次把搜索范围减半！",
        yue: "逐行運行 Python 二分搜尋，睇住左右指標點樣每次將搜尋範圍減半！",
      },
      biggerIdea: {
        summary: "On any sorted list, checking the middle element eliminates HALF of the remaining candidates on every single step.",
        formula: "mid = (lo + hi) // 2   ⇒   O(log₂ n) steps",
        note: "Binary search requires the input array to be sorted.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Binary Search Halving",
        paragraphs: [
          "Looking through 1,000,000 sorted items linearly takes up to a million steps. Binary search checks the midpoint first and discards the entire half where the target cannot live.",
          "With `lo` and `hi` narrowing each iteration, 1,000,000 items take at most 20 comparisons!",
        ],
        formula: "if arr[mid] < target: lo = mid + 1  else: hi = mid - 1",
        note: "Use integer division `//` in Python so `mid` stays an integer index.",
        flowSteps: ["lo=0, hi=5", "mid=(lo+hi)//2", "found = idx"],
        example: "target=11",
        result: "found = 3",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          let arr;
          if (idx === 0) {
            arr = [2, 5, 8, 11, 15, 20];
          } else {
            const len = rng.int(5, 8);
            const step = rng.int(2, 6);
            let cur = rng.int(1, 18);
            arr = [];
            for (let i = 0; i < len; i++) {
              arr.push(cur);
              cur += step + (i % 2);
            }
          }
          const tgtIdx = idx === 0 ? 3 : rng.int(0, arr.length - 1);
          const tgt = arr[tgtIdx];
          return {
            key: `pybs-${arr.join(",")}-t${tgt}`,
            stageMode: "vars",
            stageLabel: `Find ${tgt}`,
            chips: [`arr = [${arr.join(", ")}]`, "lo = 0", `hi = ${arr.length - 1}`, "mid = (lo + hi) // 2"],
            starterCode: `arr = [${arr.join(", ")}]\ntarget = ${tgt}\nlo = 0\nhi = len(arr) - 1\nfound = -1\nwhile lo <= hi:\n  mid = (lo + hi) // 2\n  if arr[mid] == target:\n    found = mid\n    break\n  elif arr[mid] < target:\n    lo = mid + 1\n  else:\n    hi = mid - 1\nprint(found)`,
            solutionCode: `arr = [${arr.join(", ")}]\ntarget = ${tgt}\nlo = 0\nhi = len(arr) - 1\nfound = -1\nwhile lo <= hi:\n  mid = (lo + hi) // 2\n  if arr[mid] == target:\n    found = mid\n    break\n  elif arr[mid] < target:\n    lo = mid + 1\n  else:\n    hi = mid - 1\nprint(found)`,
            expectedVar: ["found", tgtIdx],
            goalLabel: `found = ${tgtIdx}`,
          };
        }),
    },
    {
      id: "py-sorting-swaps",
      tier: "ug",
      icon: "📊",
      title: "Bubble & Insertion Swaps",
      prompt: "Watch array bars swap in place until the entire Python list rises in sorted order!",
      speech: {
        en: "Step through adjacent array swaps in Python and watch the bars rise from shortest to tallest!",
        fr: "Suis les échanges adjacents en Python et regarde les barres se trier du plus petit au plus grand !",
        zh: "单步运行 Python 相邻交换排序，看着柱状图从小到大排好顺序！",
        yue: "逐行運行 Python 相鄰交換排序，睇住條柱圖由細到大排好順序！",
      },
      biggerIdea: {
        summary: "Tuple swap `a[j], a[j+1] = a[j+1], a[j]` exchanges two out-of-order neighbors without needing a temporary variable!",
        formula: "After pass k, the k largest bars are locked on the right",
        note: "Worst-case O(n²) comparisons, O(1) extra memory.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Bubble & Insertion Swaps",
        paragraphs: [
          "Bubble sort compares adjacent pairs `(arr[j], arr[j+1])` and swaps them whenever the left bar is taller than the right bar.",
          "After each full sweep, the largest remaining element bubbles all the way to its final rightmost slot.",
        ],
        formula: "if arr[j] > arr[j+1]: arr[j], arr[j+1] = arr[j+1], arr[j]",
        note: "Python's simultaneous tuple unpacking swaps cleanly in one line.",
        flowSteps: ["Compare j, j+1", "Swap bars", "Sorted!"],
        example: "[7, 3, 9, 2]",
        result: "[2, 3, 7, 9]",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const arr = idx === 0 ? [7, 3, 9, 2, 5] : [rng.int(6, 15), rng.int(1, 5), rng.int(8, 18), rng.int(2, 7), rng.int(4, 12)];
          const sorted = arr.slice().sort((a, b) => a - b);
          return {
            key: `pysort-${idx}-${arr.join(",")}`,
            stageMode: "vars",
            stageLabel: "Sort Swaps",
            chips: [`arr = [${arr.join(", ")}]`, "arr[j], arr[j+1] = arr[j+1], arr[j]"],
            starterCode: `arr = [${arr.join(", ")}]\nn = len(arr)\nfor i in range(n):\n  for j in range(n - 1 - i):\n    if arr[j] > arr[j + 1]:\n      arr[j], arr[j + 1] = arr[j + 1], arr[j]\nprint(arr)`,
            solutionCode: `arr = [${arr.join(", ")}]\nn = len(arr)\nfor i in range(n):\n  for j in range(n - 1 - i):\n    if arr[j] > arr[j + 1]:\n      arr[j], arr[j + 1] = arr[j + 1], arr[j]\nprint(arr)`,
            expectedVar: ["arr", sorted],
            goalLabel: `Sort → [${sorted.join(",")}]`,
          };
        }),
    },
    {
      id: "py-two-pointers",
      tier: "ug",
      icon: "↔️",
      title: "Two-Pointer Scan",
      prompt: "Slide left and right pointers inward on a sorted list to hit the exact target sum!",
      speech: {
        en: "Move left and right pointers inward on a sorted list to find a pair summing to the target!",
        fr: "Rapproche les pointeurs gauche et droit sur une liste triée pour atteindre la somme cible !",
        zh: "在有序列表上同时移动左右双指针，在一次线性扫描内找到目标两数之和！",
        yue: "喺排好序嘅串列上面移動左右雙指標，一次線性掃描就搵到目標兩數之和！",
      },
      biggerIdea: {
        summary: "Because the list is sorted, if `arr[l] + arr[r]` is too small we advance `l`; if too big we retreat `r`—finding a match in O(n)!",
        formula: "l += 1 if s < T else r -= 1   |   O(n)",
        note: "Much faster than checking all O(n²) pairs!",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Two-Pointer Scan",
        paragraphs: [
          "Starting `l = 0` at the smallest number and `r = len(arr) - 1` at the largest gives the sum `s = arr[l] + arr[r]`.",
          "If `s < target`, moving `r` left could only shrink the sum further, so moving `l` right is guaranteed safe—never missing a valid pair.",
        ],
        formula: "Time: O(n) single pass   |   Space: O(1)",
        note: "Sorted order gives monotonic feedback on every pointer move.",
        flowSteps: ["l=0, r=n-1", "s vs target", "Match!"],
        example: "[1,3,5,8,11]",
        result: "pair=[3, 8]",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          let arr;
          if (idx === 0) {
            arr = [1, 3, 5, 8, 11];
          } else {
            const len = rng.int(5, 7);
            const start = rng.int(1, 12);
            const step = rng.int(2, 5);
            arr = Array.from({ length: len }, (_, k) => start + k * step + (k > 2 ? 1 : 0));
          }
          const i1 = idx === 0 ? 1 : rng.int(0, 2);
          const i2 = idx === 0 ? 3 : rng.int(3, arr.length - 1);
          const tgt = arr[i1] + arr[i2];
          return {
            key: `py2p-${arr.join(",")}-t${tgt}`,
            stageMode: "vars",
            stageLabel: `Two Sum = ${tgt}`,
            chips: [`target = ${tgt}`, "l = 0", "r = len(arr) - 1", "s = arr[l] + arr[r]"],
            starterCode: `arr = [${arr.join(", ")}]\ntarget = ${tgt}\nl = 0\nr = len(arr) - 1\npair = []\nwhile l < r:\n  s = arr[l] + arr[r]\n  if s == target:\n    pair = [arr[l], arr[r]]\n    break\n  elif s < target:\n    l += 1\n  else:\n    r -= 1\nprint(pair)`,
            solutionCode: `arr = [${arr.join(", ")}]\ntarget = ${tgt}\nl = 0\nr = len(arr) - 1\npair = []\nwhile l < r:\n  s = arr[l] + arr[r]\n  if s == target:\n    pair = [arr[l], arr[r]]\n    break\n  elif s < target:\n    l += 1\n  else:\n    r -= 1\nprint(pair)`,
            checkWin: (f) => Array.isArray(f.vars.pair) && f.vars.pair.length === 2 && f.vars.pair[0] + f.vars.pair[1] === tgt,
            goalLabel: `Pair summing to ${tgt}`,
          };
        }),
    },
    {
      id: "py-stack-lifo",
      tier: "ug",
      icon: "📚",
      title: "LIFO Stack with Lists",
      prompt: "Push items with .append() and pop them with .pop() in Last-In-First-Out order!",
      speech: {
        en: "Use append and pop on a Python list to reverse order like a stack of plates!",
        fr: "Utilise append et pop sur une liste Python comme une pile d'assiettes !",
        zh: "用列表的 append 和 pop 模拟后进先出栈，就像叠盘子一样反转顺序！",
        yue: "用串列嘅 append 同 pop 模擬後入先出疊盤子堆疊，反轉元素順序！",
      },
      biggerIdea: {
        summary: "A stack always pops the most recently pushed item first (LIFO), reversing any pushed sequence naturally.",
        formula: "push(x) = arr.append(x)  |  pop() = arr.pop()",
        note: "Call stacks, undo buttons, and bracket checkers all use LIFO stacks.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "LIFO Stack with Lists",
        paragraphs: [
          "Think of stacking books on a table: the last book you place on top is the first one you pick back up.",
          "In Python, `stack.append(x)` pushes onto the end in O(1) time, and `stack.pop()` pops from the end in O(1) time.",
        ],
        formula: "LIFO: Last In, First Out",
        note: "Never pop from an empty stack—check `len(stack) > 0` first.",
        flowSteps: ["push 1,2,3", "pop → 3", "out=[3,2,1]"],
        example: "[1, 2, 3]",
        result: "[3, 2, 1]",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const items = idx === 0 ? [10, 20, 30] : [rng.int(1, 9), rng.int(10, 19), rng.int(20, 29), rng.int(30, 39)];
          const rev = items.slice().reverse();
          return {
            key: `pystk-${idx}-${items.join(",")}`,
            stageMode: "vars",
            stageLabel: "LIFO Stack",
            chips: ["stack.append(x)", "out.append(stack.pop())"],
            starterCode: `nums = [${items.join(", ")}]\nstack = []\nfor x in nums:\n  stack.append(x)\nout = []\nwhile len(stack) > 0:\n  out.append(stack.pop())\nprint(out)`,
            solutionCode: `nums = [${items.join(", ")}]\nstack = []\nfor x in nums:\n  stack.append(x)\nout = []\nwhile len(stack) > 0:\n  out.append(stack.pop())\nprint(out)`,
            expectedVar: ["out", rev],
            goalLabel: `Pop → [${rev.join(",")}]`,
          };
        }),
    },
    {
      id: "py-list-comprehensions",
      tier: "ug",
      icon: "⚡",
      title: "List Comprehensions",
      prompt: "Transform and filter numbers in a single expressive Python list comprehension!",
      speech: {
        en: "Write a Python list comprehension to square or filter every number in one crisp line!",
        fr: "Écris une compréhension de liste Python pour transformer et filtrer en une seule ligne !",
        zh: "用一行简洁的 Python 列表推导式，同时完成数据变换与筛选！",
        yue: "用一行簡潔嘅 Python 串列推導式，同時完成數據變換同篩選！",
      },
      biggerIdea: {
        summary: "A list comprehension `[expr for x in xs if cond]` combines map and filter in one mathematical set-builder notation!",
        formula: "[x * x for x in xs if x % 2 == 0]",
        note: "Clean, readable, and directly inspired by mathematical set comprehensions.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "List Comprehensions",
        paragraphs: [
          "Instead of creating an empty list and appending in a loop, Python lets you describe the output list directly: `[x * x for x in nums if x > 2]`.",
          "First the `for` clause draws each item, the optional `if` clause filters it, and the front expression transforms surviving items.",
        ],
        formula: "[f(x) for x in xs if p(x)]  ≅  map(f, filter(p, xs))",
        note: "Keep comprehensions simple—use a normal loop for multi-step logic.",
        flowSteps: ["for x in xs", "if cond", "f(x) list"],
        example: "[1..5] even²",
        result: "[4, 16]",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const xs = idx === 0 ? [1, 2, 3, 4, 5] : [rng.int(1, 6), rng.int(3, 10), rng.int(5, 14), rng.int(7, 18)];
          const mult = idx === 0 ? 2 : rng.int(2, 6);
          const add = idx === 0 ? 0 : rng.int(0, 5);
          const expected = xs.map((x) => x * mult + add);
          const expr = add === 0 ? `x * ${mult}` : `x * ${mult} + ${add}`;
          return {
            key: `pycomp-${xs.join(",")}-${mult}-${add}`,
            stageMode: "vars",
            stageLabel: "Comprehension",
            chips: [`xs = [${xs.join(", ")}]`, `ys = [${expr} for x in xs]`],
            starterCode: `xs = [${xs.join(", ")}]\nys = [${expr} for x in xs]\nprint(ys)`,
            solutionCode: `xs = [${xs.join(", ")}]\nys = [${expr} for x in xs]\nprint(ys)`,
            expectedVar: ["ys", expected],
            goalLabel: `Build [${expected.join(",")}]`,
          };
        }),
    },
    {
      id: "py-euclid-gcd",
      tier: "ug",
      icon: "📐",
      title: "Euclid's GCD Algorithm",
      prompt: "Watch a, b = b, a % b shrink two integers until the remainder hits zero!",
      speech: {
        en: "Trace Euclid's greatest common divisor loop in Python until remainder b reaches zero!",
        fr: "Suis l'algorithme d'Euclide en Python jusqu'à ce que le reste atteigne zéro !",
        zh: "追踪 Python 里的欧几里得辗转相除法，直到余数变为零求出最大公约数！",
        yue: "追蹤 Python 嘅歐幾里得輾轉相除法，直到餘數變零計出最大公因數！",
      },
      biggerIdea: {
        summary: "Every remainder step preserves `gcd(a, b) = gcd(b, a % b)` while shrinking `b` exponentially fast!",
        formula: "gcd(a, b) = gcd(b, a mod b),   gcd(a, 0) = a",
        note: "Worst-case inputs are consecutive Fibonacci numbers (Lamé's theorem).",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Euclid's GCD Algorithm",
        paragraphs: [
          "Euclid's 2,300-year-old algorithm uses one key fact: any number dividing both `a` and `b` must also divide `a % b`.",
          "Repeating `a, b = b, a % b` shrinks `b` rapidly until `b == 0`, leaving the greatest common divisor in `a`.",
        ],
        formula: "O(log(min(a, b))) modulo steps",
        note: "Simultaneous assignment `a, b = b, a % b` reads both old values before updating.",
        flowSteps: ["a=48, b=18", "b=12 → 6 → 0", "gcd = 6"],
        example: "gcd(48, 18)",
        result: "a = 6",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const pairs = [[48, 18], [56, 21], [84, 30], [72, 27]];
          const [a0, b0] = idx === 0 ? pairs[0] : [rng.int(20, 96), rng.int(12, 48)];
          let ta = a0;
          let tb = b0;
          while (tb !== 0) [ta, tb] = [tb, ta % tb];
          return {
            key: `pygcd-${idx}-${a0}-${b0}`,
            stageMode: "vars",
            stageLabel: `GCD(${a0}, ${b0})`,
            chips: [`a = ${a0}`, `b = ${b0}`, "while b != 0:", "  a, b = b, a % b"],
            starterCode: `a = ${a0}\nb = ${b0}\nwhile b != 0:\n  a, b = b, a % b\nprint(a)`,
            solutionCode: `a = ${a0}\nb = ${b0}\nwhile b != 0:\n  a, b = b, a % b\nprint(a)`,
            expectedVar: ["a", ta],
            goalLabel: `GCD = ${ta}`,
          };
        }),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("coding", "u4-python-structures", chapters);
  }
})();
