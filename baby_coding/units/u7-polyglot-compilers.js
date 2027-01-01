/* Unit 7 (PhD): Y-Combinator, CPS, Bytecode VM, Metacircular Eval & Confluence (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCodingKit;
  const { Lisp, Py, buildExplanation, svgWrap, svgFrame } = K;

  const chapters = [
    {
      id: "phd-y-combinator",
      tier: "phd",
      icon: "♾️",
      title: "Fixed-Point Recursion (Z/Y)",
      prompt: "Execute recursion in Lisp WITHOUT self-referencing define using the Z fixed-point combinator!",
      speech: {
        en: "Watch the applicative-order Z combinator enable recursion using only anonymous lambdas!",
        fr: "Observe le combinateur Z en ordre applicatif permettre la récursion avec de purs lambdas !",
        zh: "在不使用自引用定义的情况下，利用 Z 不动点组合子实现纯粹的匿名递归！",
        yue: "唔用自我參照定義，睇下應用序 Z 不動點組合子點樣實現純匿名遞歸！",
      },
      biggerIdea: {
        summary: "In strict languages, the Z combinator wraps self-application `(lambda (v) ((x x) v))` so fixed-point recursion terminates cleanly!",
        formula: "Z = λf. (λx. f (λv. (x x) v)) (λx. f (λv. (x x) v))",
        note: "Proves recursion requires zero special syntax beyond λ-abstraction and application.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Fixed-Point Recursion (Z/Y)",
        paragraphs: [
          "Can a function call itself if lambdas have no names? Yes! Passing a function `self` to itself lets `(self self)` duplicate the recipe on demand.",
          "In strict (applicative-order) Lisp, the Z combinator η-wraps `(lambda (v) ((x x) v))` so self-replication only unfolds when actually invoked on a base/inductive argument.",
        ],
        formula: "Z F = F (λv. (Z F) v)",
        note: "Check step-by-step how `((Z fact-gen) 4)` unfolds cleanly to `24`!",
        comic: {
          pages: [
            {
              title: "Page 1 · Unfolding ((Z fact-gen) 4) → 24",
              panels: [
                {
                  title: "Step 1: Self-Application Feeds fact-gen",
                  caption: "Z wraps (λv. ((x x) v)) as the `rec` callback so `fact-gen` doesn't expand infinitely before receiving 4.",
                  svgHtml: svgWrap(
                    svgFrame("Z-Combinator Call", "n = 4") +
                      `<rect x="14" y="34" width="252" height="28" rx="8" fill="var(--soft, #dcf2ea)" stroke="var(--accent, #0f6e56)"/>` +
                      `<text x="140" y="52" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">((Z fact-gen) 4) ⇒ (* 4 (rec 3))</text>` +
                      `<rect x="26" y="72" width="228" height="26" rx="8" fill="var(--yellow-soft, #fde9c6)" stroke="var(--yellow, #d97706)"/>` +
                      `<text x="140" y="89" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">(* 4 (* 3 (rec 2))) ⇒ (* 4 (* 3 (* 2 (rec 1))))</text>` +
                      `<text x="140" y="124" text-anchor="middle" font-size="10.5" font-weight="900" fill="var(--success, #15803d)">Base (rec 0) → 1  ⇒  4 × 3 × 2 × 1 = 24</text>`,
                    "Z combinator unfolding 4 factorial to 24",
                  ),
                },
                {
                  title: "Step 2: Concrete Multiplication Stack",
                  caption: "Once `n = 0` returns `1`, pending multiplications collapse bottom-up: `2*1=2 → 3*2=6 → 4*6=24`.",
                  svgHtml: svgWrap(
                    svgFrame("Bottom-Up Collapse", "24") +
                      [
                        [18, "1×1=1", "var(--sky-soft, #d9effd)"],
                        [82, "2×1=2", "var(--soft, #dcf2ea)"],
                        [146, "3×2=6", "var(--yellow-soft, #fde9c6)"],
                        [210, "4×6=24", "var(--success-soft, #d4f3e0)"],
                      ]
                        .map(
                          ([x, lbl, bg]) =>
                            `<rect x="${x}" y="48" width="54" height="44" rx="9" fill="${bg}" stroke="var(--line-strong, #cfc4af)"/>` +
                            `<text x="${x + 27}" y="74" text-anchor="middle" font-size="10" font-weight="900" fill="var(--ink, #19221f)">${lbl}</text>`,
                        )
                        .join("") +
                      `<text x="140" y="122" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--muted, #46544f)">Zero named self-reference needed!</text>`,
                    "Concrete reduction 1 -> 2 -> 6 -> 24",
                  ),
                },
              ],
            },
            {
              title: "Page 2 · Why Strict Languages Need η-Wrapping",
              panels: [
                {
                  title: "Y vs Z under Applicative Order",
                  caption: "In strict Lisp, bare `(x x)` evaluates eagerly forever; `(λ (v) ((x x) v))` pauses expansion until argument `v` arrives.",
                  svgHtml: svgWrap(
                    svgFrame("Strict Guard", "Y vs Z") +
                      `<rect x="18" y="42" width="112" height="48" rx="9" fill="var(--warn-soft, #ffe4d6)" stroke="var(--coral, #dc5434)"/>` +
                      `<text x="74" y="63" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">Y: (f (x x))</text>` +
                      `<text x="74" y="80" text-anchor="middle" font-size="9" font-weight="700" fill="var(--coral, #dc5434)">Loops eagerly!</text>` +
                      `<rect x="150" y="42" width="112" height="48" rx="9" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)"/>` +
                      `<text x="206" y="63" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">Z: λv. (x x) v</text>` +
                      `<text x="206" y="80" text-anchor="middle" font-size="9" font-weight="700" fill="var(--success, #15803d)">Waits for v!</text>` +
                      `<text x="140" y="124" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">η-abstraction delays recursion safely</text>`,
                    "Y vs Z combinator under applicative order",
                  ),
                },
                {
                  title: "Fixed-Point Identity",
                  caption: "Z(F) behaves identically to F(Z(F)) at every input v, yielding any recursive algorithm.",
                  svgHtml: svgWrap(
                    svgFrame("Fixed-Point Law", "F(fix) = fix") +
                      `<rect x="20" y="44" width="240" height="44" rx="10" fill="var(--violet-soft, #ede6fe)" stroke="var(--violet, #6d28d9)"/>` +
                      `<text x="140" y="70" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">((Z fact-gen) n) = ((fact-gen (Z fact-gen)) n)</text>` +
                      `<text x="140" y="118" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Works for factorial, sum, and powers alike</text>`,
                    "Fixed point identity",
                  ),
                },
              ],
            },
          ],
        },
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          if (idx === 0) {
            const expr =
              `(define Z (lambda (f) ((lambda (x) (f (lambda (v) ((x x) v)))) (lambda (x) (f (lambda (v) ((x x) v)))))))\n` +
              `(define fact-gen (lambda (rec) (lambda (n) (if (= n 0) 1 (* n (rec (- n 1)))))))\n` +
              `((Z fact-gen) 4)`;
            return {
              stageLabel: "Z(fact)(4)",
              starterExpr: expr,
              solutionExpr: expr,
              target: "24",
              chips: [expr],
              goalLabel: "Reduce to 24",
            };
          }
          const kind = rng.pick(["fact", "sum", "pow"]);
          if (kind === "sum") {
            const n = rng.int(2, 12);
            const base = rng.int(0, 18);
            const ans = base + (n * (n + 1)) / 2;
            const expr =
              `(define Z (lambda (f) ((lambda (x) (f (lambda (v) ((x x) v)))) (lambda (x) (f (lambda (v) ((x x) v)))))))\n` +
              `(define sum-gen (lambda (rec) (lambda (n) (if (= n 0) ${base} (+ n (rec (- n 1)))))))\n` +
              `((Z sum-gen) ${n})`;
            return {
              key: `phdy-sum-${n}-${base}`,
              stageLabel: `Z(sum)(${n})`,
              starterExpr: expr,
              solutionExpr: expr,
              target: String(ans),
              chips: [expr],
              goalLabel: `Reduce to ${ans}`,
            };
          }
          if (kind === "pow") {
            const b = rng.int(2, 7);
            const n = rng.int(2, 5);
            const scale = rng.int(1, 5);
            const ans = scale * b ** n;
            const expr =
              `(define Z (lambda (f) ((lambda (x) (f (lambda (v) ((x x) v)))) (lambda (x) (f (lambda (v) ((x x) v)))))))\n` +
              `(define pow-gen (lambda (rec) (lambda (n) (if (= n 0) ${scale} (* ${b} (rec (- n 1)))))))\n` +
              `((Z pow-gen) ${n})`;
            return {
              key: `phdy-pow-${b}-${n}-${scale}`,
              stageLabel: `Z(${scale}·${b}^${n})`,
              starterExpr: expr,
              solutionExpr: expr,
              target: String(ans),
              chips: [expr],
              goalLabel: `Reduce to ${ans}`,
            };
          }
          const n = rng.int(2, 5);
          const base = rng.int(1, 14);
          let fact = base;
          for (let k = 2; k <= n; k++) fact *= k;
          const expr =
            `(define Z (lambda (f) ((lambda (x) (f (lambda (v) ((x x) v)))) (lambda (x) (f (lambda (v) ((x x) v)))))))\n` +
            `(define fact-gen (lambda (rec) (lambda (n) (if (= n 0) ${base} (* n (rec (- n 1)))))))\n` +
            `((Z fact-gen) ${n})`;
          return {
            key: `phdy-fact-${n}-${base}`,
            stageLabel: `Z(${base}·${n}!)`,
            starterExpr: expr,
            solutionExpr: expr,
            target: String(fact),
            chips: [expr],
            goalLabel: `Reduce to ${fact}`,
          };
        }),
    },
    {
      id: "phd-cps-transform",
      tier: "phd",
      icon: "↪️",
      title: "Continuation-Passing Style",
      prompt: "Pass an explicit continuation k so functions never 'return'—they call k with their answer!",
      speech: {
        en: "Trace Continuation-Passing Style where every function hands its result to continuation k!",
        fr: "Suis le style par passage de continuation où chaque fonction transmet sa valeur à k !",
        zh: "追踪延续传递风格 CPS，让每个函数把结果显式传给后续函数 k！",
        yue: "追蹤延續傳遞風格 CPS，等每個函數將結果顯式交俾下一個函數 k！",
      },
      biggerIdea: {
        summary: "CPS makes control flow and evaluation order 100% explicit as nested callback continuations `k`.",
        formula: "f_cps(x, k)  =  k(f(x))",
        note: "Compilers convert programs into CPS to unify tail calls, exceptions, and async/await.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Continuation-Passing Style",
        paragraphs: [
          "In direct style, `(+ 2 (* 3 4))` leaves `+ 2` waiting on an implicit call stack. In Continuation-Passing Style (CPS), we pass that waiting context explicitly as a function `k`.",
          "`mul-cps` computes `(* 3 4)` and passes `12` directly into `(lambda (p) (add-cps 2 p (lambda (ans) ans)))`.",
        ],
        formula: "mul-cps(3, 4, λp. add-cps(2, p, id)) → 14",
        note: "Every call in CPS is a tail call!",
        flowSteps: ["mul-cps 3 4", "k(12)", "add-cps 2 12"],
        example: "mul-cps → add-cps",
        result: "14",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const a = idx === 0 ? 2 : rng.int(1, 14);
          const b = idx === 0 ? 3 : rng.int(2, 11);
          const c = idx === 0 ? 4 : rng.int(2, 11);
          const ans = a + b * c;
          const expr =
            `(define add-cps (lambda (x y k) (k (+ x y))))\n` +
            `(define mul-cps (lambda (x y k) (k (* x y))))\n` +
            `(mul-cps ${b} ${c} (lambda (p) (add-cps ${a} p (lambda (r) r))))`;
          return {
            key: `phdcps-${a}-${b}-${c}`,
            stageLabel: "CPS Pipeline",
            starterExpr: expr,
            solutionExpr: expr,
            target: String(ans),
            chips: [expr],
            goalLabel: `CPS → ${ans}`,
          };
        }),
    },
    {
      id: "phd-py-bytecode-stack",
      tier: "phd",
      icon: "⚙️",
      title: "Python Stack Machine Eval",
      prompt: "Simulate a bytecode stack VM pushing constants and popping operands for arithmetic ops!",
      speech: {
        en: "Step a bytecode stack virtual machine in Python pushing numbers and evaluating ops!",
        fr: "Exécute une machine virtuelle à pile en Python qui empile les constantes et calcule !",
        zh: "在 Python 中模拟栈式字节码虚拟机，观察操作数入栈与出栈求值过程！",
        yue: "喺 Python 入面模擬堆疊位元組碼虛擬機，睇住數值入棧同出棧運算！",
      },
      biggerIdea: {
        summary: "CPython, JVM, and WebAssembly compile expression trees into linear bytecode sequences executed on an operand stack.",
        formula: "POSTFIX: 2 3 4 * +  ≡  (+ 2 (* 3 4))",
        note: "Stack machines need zero register allocation while executing arbitrary AST depth.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Python Stack Machine Eval",
        paragraphs: [
          "To execute `2 + 3 * 4` on a bytecode VM, the compiler emits postfix instructions: push `2`, push `3`, push `4`, multiply top two (`12`), add top two (`14`).",
          "Watch the `stack` list bars grow and shrink as each opcode executes!",
        ],
        formula: "OP_ADD: b = pop(); a = pop(); push(a + b)",
        note: "Notice operand order matters for non-commutative ops like `-` and `/` (`a - b`, not `b - a`).",
        flowSteps: ["PUSH 2, 3, 4", "MUL → [2,12]", "ADD → [14]"],
        example: "['PUSH',2,'MUL']",
        result: "top = 14",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const a = idx === 0 ? 2 : rng.int(1, 14);
          const b = idx === 0 ? 3 : rng.int(2, 12);
          const c = idx === 0 ? 4 : rng.int(2, 12);
          const order = idx === 0 ? 0 : rng.pick([0, 1]);
          const opsList = order === 0 ? `[${a}, ${b}, ${c}, 'MUL', 'ADD']` : `[${a}, ${b}, ${c}, 'ADD', 'MUL']`;
          const ans = order === 0 ? a + b * c : a * (b + c);
          return {
            key: `phdvm-${a}-${b}-${c}-${order}`,
            stageMode: "vars",
            stageLabel: "Stack VM",
            chips: [`ops = ${opsList}`, "stack.append(op)"],
            starterCode: `ops = ${opsList}\nstack = []\nfor op in ops:\n  if op == 'MUL':\n    y = stack.pop()\n    x = stack.pop()\n    stack.append(x * y)\n  elif op == 'ADD':\n    y = stack.pop()\n    x = stack.pop()\n    stack.append(x + y)\n  else:\n    stack.append(op)\ntop = stack[-1]\nprint(top)`,
            solutionCode: `ops = ${opsList}\nstack = []\nfor op in ops:\n  if op == 'MUL':\n    y = stack.pop()\n    x = stack.pop()\n    stack.append(x * y)\n  elif op == 'ADD':\n    y = stack.pop()\n    x = stack.pop()\n    stack.append(x + y)\n  else:\n    stack.append(op)\ntop = stack[-1]\nprint(top)`,
            expectedVar: ["top", ans],
            goalLabel: `VM top = ${ans}`,
          };
        }),
    },
    {
      id: "phd-lisp-meta-eval",
      tier: "phd",
      icon: "🧠",
      title: "Metacircular AST Interpreter",
      prompt: "Build a Lisp evaluator in Lisp that interprets tagged AST lists like '(add 2 (mul 3 4))!",
      speech: {
        en: "Run a metacircular evaluator in Lisp that interprets tagged syntax trees recursively!",
        fr: "Exécute un évaluateur métacirculaire en Lisp qui interprète des arbres syntaxiques étiquetés !",
        zh: "在 Lisp 中运行元循环求值器，递归解释执行带标签的抽象语法树！",
        yue: "喺 Lisp 入面運行元循環求值器，遞歸解釋執行帶標籤嘅抽象語法樹！",
      },
      biggerIdea: {
        summary: "An interpreter is just a recursive function over AST node types: numbers evaluate to themselves, while compound tags recursively evaluate children and apply the operator!",
        formula: "eval(['add, a, b]) = eval(a) + eval(b)",
        note: "McCarthy's 1960 `eval`/`apply` loop defines an entire language in half a page!",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Metacircular AST Interpreter",
        paragraphs: [
          "The classic metacircular evaluator shows how a language can interpret its own AST representation using `cond`, `first`, and `rest`.",
          "Here `ev` dispatches on `'add` and `'mul` tags inside a quoted AST, recursively reducing subtrees down to leaf integers.",
        ],
        formula: "(ev '(add 2 (mul 3 4))) → 14",
        note: "Extend `ev` with `'sub` or `'if` to grow a full programming language!",
        flowSteps: ["tag = first(e)", "ev(left), ev(right)", "combine"],
        example: "(ev '(add 2 (mul 3 4)))",
        result: "14",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const a = idx === 0 ? 2 : rng.int(1, 14);
          const b = idx === 0 ? 3 : rng.int(2, 11);
          const c = idx === 0 ? 4 : rng.int(2, 11);
          const shape = idx === 0 ? 0 : rng.pick([0, 1]);
          const ans = shape === 0 ? a + b * c : a * (b + c);
          const callStr = shape === 0 ? `(ev (add (lit ${a}) (mul (lit ${b}) (lit ${c}))))` : `(ev (mul (lit ${a}) (add (lit ${b}) (lit ${c}))))`;
          const astExpr =
            `(define (lit n) (list 0 n))\n` +
            `(define (add a b) (list 1 a b))\n` +
            `(define (mul a b) (list 2 a b))\n` +
            `(define (ev node) (cond [(= (first node) 0) (first (rest node))] [(= (first node) 1) (+ (ev (first (rest node))) (ev (first (rest (rest node)))))] [else (* (ev (first (rest node))) (ev (first (rest (rest node)))))]))\n` +
            callStr;
          return {
            key: `phdmeta-${a}-${b}-${c}-${shape}`,
            stageLabel: "Metacircular Eval",
            starterExpr: astExpr,
            solutionExpr: astExpr,
            target: String(ans),
            chips: [astExpr],
            goalLabel: `eval AST → ${ans}`,
          };
        }),
    },
    {
      id: "phd-alpha-capture",
      tier: "phd",
      icon: "🛡️",
      title: "Capture-Avoiding α-Rename",
      prompt: "Watch inner lambda parameters stay isolated from outer free variables during β-substitution!",
      speech: {
        en: "Verify lexical scoping and capture avoidance when nested lambdas share parameter names!",
        fr: "Vérifie la portée lexicale et l'alpha-renommage quand deux lambdas partagent un nom !",
        zh: "验证嵌套 lambda 同名参数时的词法作用域隔离与防捕获 α-重命名！",
        yue: "驗證巢狀 lambda 同名參數嘅詞法作用域隔離同防捕獲 α-改名！",
      },
      biggerIdea: {
        summary: "Inner `(lambda (x) ...)` shadows outer `x` so substituting into the outer lambda NEVER accidentally captures the inner parameter!",
        formula: "((λ (x) (λ (x) x)) 99)  →  (λ (x) x)  (returns inner x!)",
        note: "Lexical scoping eliminates dynamic variable-capture bugs.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Capture-Avoiding α-Rename",
        paragraphs: [
          "Suppose you evaluate `(((lambda (x) (lambda (x) (+ x 1))) 99) 5)`. A naive text replacement would turn the inner `(lambda (x) (+ 99 1))` into `100`—wrong!",
          "Capture-avoiding substitution stops at inner binders of the same name, so `99` is shadowed and `5` enters `(+ x 1)` to produce `6`.",
        ],
        formula: "(λx. λx. E)[x := v]  =  λx. E  (inner x shadows!)",
        note: "De Bruijn indices and α-renaming formalize capture avoidance in proof assistants.",
        flowSteps: ["outer x=99", "inner x shadows", "5 + 1 = 6"],
        example: "(((λx.λx.+x1) 99) 5)",
        result: "6",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const outerVal = idx === 0 ? 99 : rng.int(20, 99);
          const innerVal = idx === 0 ? 5 : rng.int(1, 19);
          const inc = idx === 0 ? 1 : rng.int(1, 5);
          const expr = `(((lambda (x) (lambda (x) (+ x ${inc}))) ${outerVal}) ${innerVal})`;
          return {
            key: `phdalpha-${outerVal}-${innerVal}-${inc}`,
            stageLabel: "Lexical Shadowing",
            starterExpr: expr,
            solutionExpr: expr,
            target: String(innerVal + inc),
            chips: [expr],
            goalLabel: `Reduce to ${innerVal + inc}`,
          };
        }),
    },
    {
      id: "phd-tail-call-opt",
      tier: "phd",
      icon: "📉",
      title: "Tail-Call vs Stack Depth",
      prompt: "Compare iterative tail-step state updates against recursive stack depth in Python!",
      speech: {
        en: "Compare O of 1 tail iteration against O of n stack depth in Python!",
        fr: "Compare l'itération terminale en espace O(1) à la profondeur de pile O(n) en Python !",
        zh: "在 Python 中对比常数空间尾迭代与线性空间递归调用栈的差异！",
        yue: "喺 Python 入面對比常數空間尾迭代同線性空間遞歸呼叫堆疊嘅分別！",
      },
      biggerIdea: {
        summary: "Every tail-recursive function compiles mechanically into a flat `while` loop updating state registers in O(1) stack space!",
        formula: "Tail Recursion  ≅  While Loop (O(1) space)",
        note: "Python does not optimize tail calls automatically—transforming to a loop prevents RecursionError!",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Tail-Call vs Stack Depth",
        paragraphs: [
          "Any tail-recursive algorithm carries its full state in parameters `(n, acc)`. Converting each tail call into `n, acc = n - 1, acc + n` eliminates stack frames completely.",
          "Watch `acc` accumulate smoothly with zero call stack growth!",
        ],
        formula: "while n > 0: acc += n; n -= 1",
        note: "Triangular sum `n*(n+1)//2` runs in O(n) time and O(1) space.",
        flowSteps: ["n=5, acc=0", "n,acc=n-1,acc+n", "acc = 15"],
        example: "sum 1..5",
        result: "acc = 15",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const n0 = idx === 0 ? 5 : rng.int(3, 20);
          const acc0 = idx === 0 ? 0 : rng.int(0, 15);
          const ans = acc0 + (n0 * (n0 + 1)) / 2;
          return {
            key: `phdtco-${n0}-${acc0}`,
            stageMode: "vars",
            stageLabel: "O(1) Space Loop",
            chips: [`n = ${n0}`, `acc = ${acc0}`, "while n > 0:", "  n, acc = n - 1, acc + n"],
            starterCode: `n = ${n0}\nacc = ${acc0}\nwhile n > 0:\n  n, acc = n - 1, acc + n\nprint(acc)`,
            solutionCode: `n = ${n0}\nacc = ${acc0}\nwhile n > 0:\n  n, acc = n - 1, acc + n\nprint(acc)`,
            expectedVar: ["acc", ans],
            goalLabel: `acc = ${ans}`,
          };
        }),
    },
    {
      id: "phd-monadic-maybe",
      tier: "phd",
      icon: "🧰",
      title: "Safe Division Pipeline (Maybe)",
      prompt: "Chain safe computations in Python that propagate None cleanly instead of crashing on 0!",
      speech: {
        en: "Chain safe Maybe-style computations in Python so division by zero returns None cleanly!",
        fr: "Chaîne des calculs sûrs de style Maybe en Python pour renvoyer None sans planter sur zéro !",
        zh: "在 Python 中链式组合 Maybe 安全计算，遇到除以零时优雅传递 None 而非崩溃！",
        yue: "喺 Python 串連 Maybe 安全計算，遇到除以零時優雅傳遞 None 而唔會崩潰！",
      },
      biggerIdea: {
        summary: "The `Maybe`/`Option` monad wraps partial operations (`safe_div`) and short-circuits `bind(None, f) = None` automatically!",
        formula: "bind(x, f) = None if x is None else f(x)",
        note: "Eliminates nested null-checks across Rust (`Option`), Haskell (`Maybe`), and typed pipelines.",
      },
      explanation: buildExplanation({
        mode: "python",
        title: "Safe Division Pipeline (Maybe)",
        paragraphs: [
          "Dividing by zero crashes unguarded code. Wrapping division inside `safe_div(a, b)` returns `None` when `b == 0`.",
          "Using `bind(val, fn)` skips `fn` whenever `val is None`, keeping pipelines total and crash-free.",
        ],
        formula: "safe_div(100, 0) ≫= inc  ⇒  None",
        note: "Zero exceptions thrown even on adversarial divisor 0!",
        flowSteps: ["safe_div(a, b)", "None check", "Safe out"],
        example: "safe_div(24, 3)",
        result: "out = 18",
      }),
      mount: (ctx) =>
        Py.mount(ctx, (idx, rng) => {
          const div = idx === 0 ? 3 : rng.pick([0, 2, 3, 4, 5, 6]);
          const q = idx === 0 ? 8 : rng.int(2, 22);
          const num = div === 0 ? rng.int(10, 99) : q * div;
          const off = idx === 0 ? 10 : rng.int(1, 20);
          const expected = div === 0 ? null : q + off;
          return {
            key: `phdmaybe-${num}-${div}-${off}`,
            stageMode: "vars",
            stageLabel: "Maybe Monad",
            chips: ["def safe_div(a, b):", "def bind(val, fn):", `res = bind(safe_div(${num}, ${div}), add_off)`],
            starterCode: `def safe_div(a, b):\n  if b == 0:\n    return None\n  return a // b\n\ndef add_off(x):\n  return x + ${off}\n\ndef bind(val, fn):\n  if val == None:\n    return None\n  return fn(val)\n\nres = bind(safe_div(${num}, ${div}), add_off)\nprint(res)`,
            solutionCode: `def safe_div(a, b):\n  if b == 0:\n    return None\n  return a // b\n\ndef add_off(x):\n  return x + ${off}\n\ndef bind(val, fn):\n  if val == None:\n    return None\n  return fn(val)\n\nres = bind(safe_div(${num}, ${div}), add_off)\nprint(res)`,
            expectedVar: ["res", expected],
            goalLabel: `res = ${expected === null ? "None" : expected}`,
          };
        }),
    },
    {
      id: "phd-church-rosser",
      tier: "phd",
      icon: "💎",
      title: "Confluence (Church-Rosser)",
      prompt: "Verify that pure expressions reduce to the exact same normal form regardless of branch order!",
      speech: {
        en: "Test Church-Rosser confluence in Lisp: pure subexpressions always converge to one normal form!",
        fr: "Teste la confluence de Church-Rosser en Lisp : toute pure expression converge vers une forme normale unique !",
        zh: "在 Lisp 中验证 Church-Rosser 合流性：纯表达式按任意顺序归约总能收敛到同一正规式！",
        yue: "喺 Lisp 驗證 Church-Rosser 合流性：純表達式點樣調次序化簡都會收斂到同一結果！",
      },
      biggerIdea: {
        summary: "Because pure Lisp expressions have zero side effects, reducing left-before-right or right-before-left ALWAYS lands on the exact same value!",
        formula: "M →* N₁ ∧ M →* N₂  ⇒  ∃P: N₁ →* P ∧ N₂ →* P",
        note: "Confluence is why pure functional compilers can safely parallelize subtrees.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Confluence (Church-Rosser)",
        paragraphs: [
          "The Church-Rosser theorem guarantees that in pure λ-calculus, if an expression has a normal form, every terminating reduction path reaches that exact same result.",
          "Both `(* (+ 2 3) (- 9 4))` reduced left-first `(* 5 (- 9 4))` and right-first `(* (+ 2 3) 5)` converge identically to `(* 5 5) → 25`!",
        ],
        formula: "Pure evaluation order cannot change final value",
        note: "Side effects (mutation) break confluence—pure functions preserve it.",
        comic: {
          pages: [
            {
              title: "Page 1 · Diamond Confluence: (* (+ 2 3) (- 9 4)) → 25",
              panels: [
                {
                  title: "Two Paths Meet at (* 5 5) = 25",
                  caption: "Left-first reduces (+ 2 3) → 5; right-first reduces (- 9 4) → 5. Both diamonds meet at 25!",
                  svgHtml: svgWrap(
                    svgFrame("Church-Rosser Diamond", "Converges to 25") +
                      `<rect x="64" y="28" width="152" height="22" rx="7" fill="var(--soft, #dcf2ea)" stroke="var(--accent, #0f6e56)"/>` +
                      `<text x="140" y="43" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">(* (+ 2 3) (- 9 4))</text>` +
                      `<line x1="104" y1="50" x2="70" y2="68" stroke="var(--sky, #0284c7)" stroke-width="2.2"/>` +
                      `<line x1="176" y1="50" x2="210" y2="68" stroke="var(--yellow, #d97706)" stroke-width="2.2"/>` +
                      `<rect x="12" y="68" width="118" height="24" rx="7" fill="var(--sky-soft, #d9effd)" stroke="var(--sky, #0284c7)"/>` +
                      `<text x="71" y="84" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">(* 5 (- 9 4))</text>` +
                      `<rect x="150" y="68" width="118" height="24" rx="7" fill="var(--yellow-soft, #fde9c6)" stroke="var(--yellow, #d97706)"/>` +
                      `<text x="209" y="84" text-anchor="middle" font-size="9.5" font-weight="800" fill="var(--ink, #19221f)">(* (+ 2 3) 5)</text>` +
                      `<line x1="70" y1="92" x2="112" y2="110" stroke="var(--sky, #0284c7)" stroke-width="2.2"/>` +
                      `<line x1="210" y1="92" x2="168" y2="110" stroke="var(--yellow, #d97706)" stroke-width="2.2"/>` +
                      `<rect x="82" y="110" width="116" height="24" rx="8" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)"/>` +
                      `<text x="140" y="126" text-anchor="middle" font-size="10.5" font-weight="900" fill="var(--ink, #19221f)">(* 5 5) → 25 ✓</text>`,
                    "Church-Rosser diamond reducing (* (+ 2 3) (- 9 4)) to 25",
                  ),
                },
                {
                  title: "Parallel Subtree Safety",
                  caption: "Because (+ 2 3) and (- 9 4) share zero mutable state, CPUs can evaluate both branches simultaneously!",
                  svgHtml: svgWrap(
                    svgFrame("Parallel Confluence", "Pure = Order-Free") +
                      `<rect x="20" y="44" width="106" height="44" rx="9" fill="var(--sky-soft, #d9effd)" stroke="var(--sky, #0284c7)"/>` +
                      `<text x="73" y="64" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">Core A: (+ 2 3)</text>` +
                      `<text x="73" y="80" text-anchor="middle" font-size="10.5" font-weight="900" fill="var(--sky, #0284c7)">→ 5</text>` +
                      `<rect x="154" y="44" width="106" height="44" rx="9" fill="var(--yellow-soft, #fde9c6)" stroke="var(--yellow, #d97706)"/>` +
                      `<text x="207" y="64" text-anchor="middle" font-size="10" font-weight="800" fill="var(--ink, #19221f)">Core B: (- 9 4)</text>` +
                      `<text x="207" y="80" text-anchor="middle" font-size="10.5" font-weight="900" fill="var(--yellow, #d97706)">→ 5</text>` +
                      `<text x="140" y="122" text-anchor="middle" font-size="10" font-weight="800" fill="var(--success, #15803d)">Product 5 × 5 = 25 either way!</text>`,
                    "Parallel evaluation of independent pure branches",
                  ),
                },
              ],
            },
            {
              title: "Page 2 · Pure vs Side-Effecting Order",
              panels: [
                {
                  title: "Why Mutation Breaks Confluence",
                  caption: "If two expressions mutate a shared variable `x`, running left-first vs right-first produces different results.",
                  svgHtml: svgWrap(
                    svgFrame("Impure vs Pure", "Referential Transparency") +
                      `<rect x="20" y="44" width="240" height="44" rx="10" fill="var(--violet-soft, #ede6fe)" stroke="var(--violet, #6d28d9)"/>` +
                      `<text x="140" y="70" text-anchor="middle" font-size="10.5" font-weight="800" fill="var(--ink, #19221f)">M →* N₁ ∧ M →* N₂ ⇒ ∃P: N₁ →* P ∧ N₂ →* P</text>` +
                      `<text x="140" y="118" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Uniqueness of normal forms guaranteed!</text>`,
                    "Church-Rosser formal statement",
                  ),
                },
                {
                  title: "Checking Symmetry",
                  caption: "Tap ▶ Reduce Step on the symmetric equality test to watch both sides settle to #t!",
                  svgHtml: svgWrap(
                    svgFrame("Symmetric Proof", "LHS = RHS") +
                      `<rect x="30" y="48" width="220" height="44" rx="10" fill="var(--success-soft, #d4f3e0)" stroke="var(--success, #15803d)"/>` +
                      `<text x="140" y="74" text-anchor="middle" font-size="11" font-weight="900" fill="var(--ink, #19221f)">(= (* 5 5) (* 5 5)) ⇒ #t</text>` +
                      `<text x="140" y="120" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--muted, #46544f)">Normal form uniqueness</text>`,
                    "Symmetric normal form check",
                  ),
                },
              ],
            },
          ],
        },
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const a = idx === 0 ? 2 : rng.int(1, 5);
          const b = idx === 0 ? 3 : rng.int(1, 5);
          const c = idx === 0 ? 9 : rng.int(6, 12);
          const d = idx === 0 ? 4 : rng.int(1, 5);
          const expr = `(= (* (+ ${a} ${b}) (- ${c} ${d})) (* (- ${c} ${d}) (+ ${a} ${b})))`;
          return {
            key: `phdcr-${idx}-${a}-${b}-${c}-${d}`,
            stageLabel: "Confluence =",
            starterExpr: expr,
            solutionExpr: expr,
            target: "#t",
            chips: [expr],
            goalLabel: "Verify #t",
          };
        }),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("coding", "u7-polyglot-compilers", chapters);
  }
})();
