/* Unit 5 (UG / MS): Lisp Prefix Trees, Pairs, Conditionals & Structural Recursion (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCodingKit;
  const { Lisp, buildExplanation } = K;

  const chapters = [
    {
      id: "lisp-prefix-trees",
      tier: "ug",
      icon: "🌳",
      title: "Prefix Trees & Precedence",
      prompt: "Evaluate nested S-expression trees step by step—zero precedence ambiguity!",
      speech: {
        en: "Step through prefix Lisp expression trees where every bubble makes grouping explicit!",
        fr: "Évalue les arbres d'expressions préfixes en Lisp sans aucune ambiguïté de priorité !",
        zh: "逐步化简 Lisp 前缀表达式树，体会零歧义的括号优先级！",
        yue: "逐步化簡 Lisp 前綴表達式樹，感受完全冇歧義嘅括號次序！",
      },
      biggerIdea: {
        summary: "Because every Lisp bubble puts its operator first `(op a b)`, you never need PEMDAS rules—the tree structure itself is the syntax!",
        formula: "(+ (* a b) (- c d))",
        note: "Innermost redexes always reduce bottom-up to values.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Prefix Trees & Precedence",
        paragraphs: [
          "In infix math `2 + 3 * 4`, you must memorize that `*` binds tighter than `+`. Prefix S-expressions `(+ 2 (* 3 4))` draw the exact abstract syntax tree right in the text.",
          "Each pair of parentheses creates one tree node whose first slot is the operator and remaining slots are child branches.",
        ],
        formula: "(* a b) + (- c d)  ⇔  (+ (* a b) (- c d))",
        note: "Click any highlighted bubble in the tree to trigger one reduction step!",
        flowSteps: ["+", "(* 3 4) → 12", "14"],
        example: "(+ (* 3 4) (- 9 5))",
        result: "16",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const a = idx === 0 ? 3 : rng.int(2, 12);
          const b = idx === 0 ? 4 : rng.int(2, 12);
          const c = idx === 0 ? 9 : rng.int(6, 18);
          const d = idx === 0 ? 5 : rng.int(1, 5);
          const outer = idx === 0 ? "+" : rng.pick(["+", "-"]);
          const expr = `(${outer} (* ${a} ${b}) (- ${c} ${d}))`;
          const val = outer === "+" ? a * b + (c - d) : a * b - (c - d);
          return {
            key: `lprefix-${expr}`,
            stageLabel: "Prefix AST Tree",
            starterExpr: expr,
            solutionExpr: expr,
            target: String(val),
            chips: [expr, `(* ${a} ${b})`, `(- ${c} ${d})`],
            goalLabel: `Reduce to ${val}`,
          };
        }),
    },
    {
      id: "lisp-conditionals",
      tier: "ug",
      icon: "🔀",
      title: "Lisp if & cond Branches",
      prompt: "Watch short-circuit (if test A B) evaluate the test first and pick only the winning branch!",
      speech: {
        en: "Step through Lisp if and cond expressions and see only the winning branch evaluate!",
        fr: "Exécute les expressions if et cond en Lisp pour voir la branche gagnante choisie !",
        zh: "单步化简 Lisp 的 if 和 cond 条件分支，只求值被选中的那一条分支！",
        yue: "逐步化簡 Lisp 嘅 if 同 cond 條件分支，淨係計算被揀中嗰條分支！",
      },
      biggerIdea: {
        summary: "Unlike normal functions, `(if test then else)` is a special form: it reduces `test` first and discards the untaken branch completely!",
        formula: "(if #t A B) → A   |   (if #f A B) → B",
        note: "This short-circuit rule makes recursive base cases halt instead of recursing forever.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Lisp if & cond Branches",
        paragraphs: [
          "If `(if cond then else)` evaluated all three arguments eagerly before choosing, a recursive base case would keep calling itself endlessly!",
          "Instead, `if` reduces only `test` first. Once `test` becomes `#t` or `#f`, it replaces the entire `(if ...)` bubble with the selected branch.",
        ],
        formula: "test → #t/#f  ⇒  select(then, else)",
        note: "`cond` chains multiple `[test expr]` pairs cleanly like Python's `if/elif/else`.",
        flowSteps: ["(< -5 0)", "#t", "(- -5) → 5"],
        example: "(if (< -5 0) (- -5) -5)",
        result: "5",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const x = idx === 0 ? -5 : (idx % 2 === 0 ? -rng.int(1, 35) : rng.int(1, 35));
          const mult = idx === 0 ? 1 : rng.int(1, 3);
          const expr = mult === 1 ? `(if (< ${x} 0) (- ${x}) ${x})` : `(if (< ${x} 0) (* ${mult} (- ${x})) (* ${mult} ${x}))`;
          const abs = Math.abs(x) * mult;
          return {
            key: `lif-${x}-${mult}`,
            stageLabel: `abs(${x})×${mult}`,
            starterExpr: expr,
            solutionExpr: expr,
            target: String(abs),
            chips: [expr, `(cond [(> ${x} 10) 10] [else ${x}])`],
            goalLabel: `Reduce to ${abs}`,
          };
        }),
    },
    {
      id: "lisp-cons-first-rest",
      tier: "ug",
      icon: "🔗",
      title: "cons, first & rest Pairs",
      prompt: "Build linked lists with cons and take them apart using first (car) and rest (cdr)!",
      speech: {
        en: "Use cons, first, and rest to build and take apart linked Lisp lists!",
        fr: "Utilise cons, first et rest pour construire et décomposer des listes chaînées Lisp !",
        zh: "用 cons、first 和 rest 构建并拆解 Lisp 链表节点！",
        yue: "用 cons、first 同 rest 砌出同拆解 Lisp 鏈結串列！",
      },
      biggerIdea: {
        summary: "Every Lisp list is a chain of `(cons head tail)` pairs ending in `'()`. `first` grabs the head; `rest` returns the remaining chain!",
        formula: "(first (cons h t)) = h   |   (rest (cons h t)) = t",
        note: "Sharing the immutable tail makes `cons` O(1) without copying!",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "cons, first & rest Pairs",
        paragraphs: [
          "Lisp builds sequences out of 2-slot pair cells: `cons` prepends one new head item onto an existing tail list.",
          "`first` (traditionally `car`) reads the front element, while `rest` (`cdr`) returns the tail list starting at the second element.",
        ],
        formula: "(first (rest '(10 20 30))) = 20",
        note: "Chaining `rest` and `first` navigates to any position in a linked list.",
        flowSteps: ["cons 1 '(2 3)", "rest → '(2 3)", "first → 2"],
        example: "(first (rest (cons 1 '(2 3))))",
        result: "2",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const a = idx === 0 ? 10 : rng.int(1, 25);
          const b = idx === 0 ? 20 : rng.int(10, 45);
          const c = idx === 0 ? 30 : rng.int(30, 75);
          const pick = idx === 0 ? 0 : rng.pick([0, 1, 2]);
          const expr =
            pick === 0
              ? `(first (rest (cons ${a} '(${b} ${c}))))`
              : pick === 1
                ? `(first (cons ${a} '(${b} ${c})))`
                : `(first (rest (rest (cons ${a} '(${b} ${c})))))`;
          const target = pick === 0 ? b : pick === 1 ? a : c;
          return {
            key: `lcons-${expr}`,
            stageLabel: "Cons Pairs",
            starterExpr: expr,
            solutionExpr: expr,
            target: String(target),
            chips: [expr, `(cons ${a} (list ${b} ${c}))`, `(length (list ${a} ${b} ${c}))`],
            goalLabel: `Reduce to ${target}`,
          };
        }),
    },
    {
      id: "lisp-define-let",
      tier: "ug",
      icon: "🏷️",
      title: "define & let Bindings",
      prompt: "Bind local names with let and reusable helpers with define!",
      speech: {
        en: "Use let and define in Lisp to name intermediate values before computing the result!",
        fr: "Utilise let et define en Lisp pour nommer des valeurs locales avant de calculer !",
        zh: "在 Lisp 中使用 let 和 define 绑定局部与全局名称，简化复杂表达式！",
        yue: "喺 Lisp 入面用 let 同 define 綁定名稱，令複雜算式變得清晰！",
      },
      biggerIdea: {
        summary: "`(let ([x val]) body)` computes `val` once and substitutes it everywhere `x` appears inside `body`.",
        formula: "(let ([x v]) E)  ≡  ((λ (x) E) v)",
        note: "Local `let` bindings prevent computing an expensive subexpression twice!",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "define & let Bindings",
        paragraphs: [
          "In pure functional Lisp, `let` isn't a mutable variable box—it is syntactic sugar for calling an anonymous lambda with a bound value!",
          "Naming `([s (+ 2 3)])` lets `(* s s)` square `5` cleanly without adding `2 + 3` twice.",
        ],
        formula: "(let ([s (+ a b)]) (* s s)) = (a + b)²",
        note: "Bindings inside `let` are scoped strictly inside `let`'s body.",
        flowSteps: ["s = 2 + 3", "(* s s)", "25"],
        example: "(let ([s 5]) (* s s))",
        result: "25",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const a = idx === 0 ? 2 : rng.int(1, 12);
          const b = idx === 0 ? 3 : rng.int(1, 12);
          const c = idx === 0 ? 0 : rng.int(0, 7);
          const op = idx === 0 ? "+" : rng.pick(["+", "*"]);
          const s = op === "+" ? a + b : a * b;
          const expr = c === 0 ? `(let ([s (${op} ${a} ${b})]) (* s s))` : `(let ([s (${op} ${a} ${b})]) (+ (* s s) ${c}))`;
          const val = s * s + c;
          return {
            key: `llet-${expr}`,
            stageLabel: "Local let",
            starterExpr: expr,
            solutionExpr: expr,
            target: String(val),
            chips: [expr, `(let ([x ${a}]) (+ (* x x) ${b}))`],
            goalLabel: `Reduce to ${val}`,
          };
        }),
    },
    {
      id: "lisp-recursive-sum",
      tier: "ms",
      icon: "🔁",
      title: "Structural List Recursion",
      prompt: "Define recursive list functions checking (empty? xs) as the base case!",
      speech: {
        en: "Trace structural recursion over a Lisp list by combining first with the recursive rest!",
        fr: "Suis la récursion structurelle sur une liste Lisp avec first et rest !",
        zh: "在 Lisp 中追踪结构化列表递归：用空列表作为基准情况逐层求和！",
        yue: "喺 Lisp 入面追蹤結構化串列遞歸：用空串列做基準情況逐層相加！",
      },
      biggerIdea: {
        summary: "Structural recursion mirrors the recursive definition of a list: either `'()` (base case) or `(cons head tail)`!",
        formula: "(sum xs) = (if (empty? xs) 0 (+ (first xs) (sum (rest xs))))",
        note: "Since `(rest xs)` is strictly shorter, structural recursion always terminates!",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Structural List Recursion",
        paragraphs: [
          "Lists have two shapes: empty `'()` or `(cons first rest)`. A structurally recursive function simply handles those exact two cases!",
          "For `'()`, `sum-list` returns `0`; otherwise it adds `(first xs)` to `(sum-list (rest xs))`.",
        ],
        formula: "sum('(2 4 6)) = 2 + (4 + (6 + 0)) = 12",
        note: "Every recursive step shrinks list length by 1.",
        flowSteps: ["sum '(2 4 6)", "2 + 4 + 6", "12"],
        example: "(sum-list '(2 4 6))",
        result: "12",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const xs = idx === 0 ? [2, 4, 6] : [rng.int(1, 9), rng.int(1, 9), rng.int(1, 9), rng.int(1, 9)];
          const total = xs.reduce((s, v) => s + v, 0);
          const expr = `(define (sum-list xs) (if (empty? xs) 0 (+ (first xs) (sum-list (rest xs)))))\n(sum-list '(${xs.join(" ")}))`;
          return {
            key: `lsum-${idx}-${xs.join("-")}`,
            stageLabel: "List Recursion",
            starterExpr: expr,
            solutionExpr: expr,
            target: String(total),
            chips: [expr],
            goalLabel: `Sum = ${total}`,
          };
        }),
    },
    {
      id: "lisp-tail-acc",
      tier: "ms",
      icon: "🚀",
      title: "Tail-Recursive Accumulators",
      prompt: "Pass a running accumulator so each recursive call sits directly in tail position!",
      speech: {
        en: "Use a tail-recursive accumulator in Lisp so no pending multiplication builds up on the stack!",
        fr: "Utilise un accumulateur terminal en Lisp sans empiler d'opérations en attente !",
        zh: "在 Lisp 中使用尾递归累加器参数，让每次调用无需保留挂起栈帧！",
        yue: "喺 Lisp 用尾遞歸累加器參數，等每次呼叫唔使保留等待嘅堆疊幀！",
      },
      biggerIdea: {
        summary: "When the recursive call is the very last operation (`(fact-acc (- n 1) (* n acc))`), the compiler reuses one single stack frame!",
        formula: "fact-acc(n, acc) → fact-acc(n − 1, n · acc)",
        note: "Tail-call optimization turns O(n) stack space into O(1).",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Tail-Recursive Accumulators",
        paragraphs: [
          "In naive `(* n (fact (- n 1)))`, multiplication waits until the inner call returns. With an accumulator `acc`, we multiply NOW and hand `(* n acc)` forward!",
          "When `n = 0`, `acc` already holds the finished answer immediately.",
        ],
        formula: "Space: O(1) stack frames under Tail-Call Optimization",
        note: "Check whether ANY operation wraps the recursive call—if not, it is tail-recursive!",
        flowSteps: ["(fact-acc 4 1)", "(fact-acc 3 4)", "24"],
        example: "(fact-acc 4 1)",
        result: "24",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const useSum = idx > 0 && rng.int(0, 1) === 1;
          if (useSum) {
            const n = rng.int(3, 12);
            const acc0 = rng.int(0, 15);
            const ans = acc0 + (n * (n + 1)) / 2;
            const expr = `(define (sum-acc n acc) (if (= n 0) acc (sum-acc (- n 1) (+ n acc))))\n(sum-acc ${n} ${acc0})`;
            return {
              key: `ltail-sum-${n}-${acc0}`,
              stageLabel: `Tail sum(${n})`,
              starterExpr: expr,
              solutionExpr: expr,
              target: String(ans),
              chips: [expr],
              goalLabel: `Reduce to ${ans}`,
            };
          }
          const n = idx === 0 ? 4 : rng.int(2, 6);
          const acc0 = idx === 0 ? 1 : rng.int(1, 10);
          let ans = acc0;
          for (let k = 2; k <= n; k++) ans *= k;
          const expr = `(define (fact-acc n acc) (if (= n 0) acc (fact-acc (- n 1) (* n acc))))\n(fact-acc ${n} ${acc0})`;
          return {
            key: `ltail-fact-${n}-${acc0}`,
            stageLabel: `Tail fact(${n})`,
            starterExpr: expr,
            solutionExpr: expr,
            target: String(ans),
            chips: [expr],
            goalLabel: `Reduce to ${ans}`,
          };
        }),
    },
    {
      id: "lisp-tree-fold",
      tier: "ms",
      icon: "🌲",
      title: "List Append, Reverse & Length",
      prompt: "Combine append, reverse, and length to measure and reshape Lisp sequences!",
      speech: {
        en: "Combine append, reverse, and length to reshape and measure immutable Lisp lists!",
        fr: "Combine append, reverse et length pour transformer et mesurer des listes Lisp !",
        zh: "组合使用 append、reverse 和 length 来拼接、反转和测量 Lisp 列表！",
        yue: "組合使用 append、reverse 同 length 去拼接、反轉同量度 Lisp 串列！",
      },
      biggerIdea: {
        summary: "Immutable list operations return fresh lists without altering original lists: `(length (append a b)) = (+ (length a) (length b))`.",
        formula: "(reverse (append a b)) = (append (reverse b) (reverse a))",
        note: "Algebraic list identities make functional programs easy to reason about.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "List Append, Reverse & Length",
        paragraphs: [
          "`append` joins two lists end-to-end, `reverse` flips element order, and `length` counts elements.",
          "Because lists are immutable, neither input list changes when you append or reverse them.",
        ],
        formula: "length(append(a, b)) = length(a) + length(b)",
        note: "Notice that reversing an appended pair swaps the order of the two halves.",
        flowSteps: ["append a b", "reverse", "first element"],
        example: "(first (reverse (append '(1 2) '(3 4))))",
        result: "4",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const a = idx === 0 ? [1, 2] : [rng.int(1, 12), rng.int(6, 20)];
          const b = idx === 0 ? [3, 4] : [rng.int(10, 29), rng.int(20, 45)];
          const mode = idx === 0 ? 0 : rng.pick([0, 1]);
          const expr = mode === 0
            ? `(first (reverse (append '(${a.join(" ")}) '(${b.join(" ")}))))`
            : `(length (append '(${a.join(" ")}) '(${b.join(" ")})))`;
          const target = mode === 0 ? b[b.length - 1] : a.length + b.length;
          return {
            key: `lapp-${expr}`,
            stageLabel: "List Algebra",
            starterExpr: expr,
            solutionExpr: expr,
            target: String(target),
            chips: [expr],
            goalLabel: `Reduce to ${target}`,
          };
        }),
    },
    {
      id: "lisp-symbolic-eq",
      tier: "ms",
      icon: "⚖️",
      title: "Predicates & Logic Rules",
      prompt: "Combine even?, odd?, and, or, and not in pure Racket boolean expressions!",
      speech: {
        en: "Evaluate boolean predicates like even, odd, and, or, and not inside Racket bubbles!",
        fr: "Évalue les prédicats booléens even, odd, and, or et not dans les bulles Racket !",
        zh: "在 Racket 括号气泡里化简 even?、odd?、and、or 和 not 逻辑谓词！",
        yue: "喺 Racket 括號氣泡入面化簡 even?、odd?、and、or 同 not 邏輯謂詞！",
      },
      biggerIdea: {
        summary: "Predicate functions end in `?` by Racket convention (`even?`, `zero?`, `empty?`) and always return `#t` or `#f`.",
        formula: "(and (even? n) (> n 0)) ∈ {#t, #f}",
        note: "Trailing `?` makes boolean tests jump right off the page.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Predicates & Logic Rules",
        paragraphs: [
          "Racket names boolean predicates with a trailing question mark—such as `even?`, `odd?`, `zero?`, and `empty?`.",
          "Combining predicates with `(and ...)`, `(or ...)`, and `(not ...)` builds crisp declarative filters.",
        ],
        formula: "(not (odd? 8)) = (even? 8) = #t",
        note: "Try combining predicates before passing them to `filter` in Unit 6!",
        flowSteps: ["(even? 8)", "(> 8 5)", "#t"],
        example: "(and (even? 8) (> 8 5))",
        result: "#t",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const n = idx === 0 ? 8 : rng.int(2, 40);
          const threshold = idx === 0 ? 5 : rng.int(3, 30);
          const pred = idx === 0 ? "even?" : rng.pick(["even?", "odd?"]);
          const comb = idx === 0 ? "and" : rng.pick(["and", "or"]);
          const expr = `(${comb} (${pred} ${n}) (> ${n} ${threshold}))`;
          const pVal = pred === "even?" ? n % 2 === 0 : n % 2 === 1;
          const ans = (comb === "and" ? pVal && n > threshold : pVal || n > threshold) ? "#t" : "#f";
          return {
            key: `lpred-${expr}`,
            stageLabel: "Predicates ?",
            starterExpr: expr,
            solutionExpr: expr,
            target: ans,
            chips: [expr, `(not (${pred} ${n}))`],
            goalLabel: `Reduce to ${ans}`,
          };
        }),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("coding", "u5-lisp-bubbles", chapters);
  }
})();
