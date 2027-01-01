/* Unit 6 (MS): Lambda Calculus, Map, Filter, Fold, Closures & Church Encodings (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCodingKit;
  const { Lisp, buildExplanation } = K;

  const chapters = [
    {
      id: "lisp-lambda-beta",
      tier: "ms",
      icon: "λ",
      title: "Anonymous (lambda) & β-Step",
      prompt: "Apply an anonymous (lambda (x) body) directly to an argument and watch β-substitution!",
      speech: {
        en: "Apply an anonymous lambda bubble directly to a number and watch beta substitution!",
        fr: "Applique une bulle lambda anonyme directement à un nombre et observe la bêta-réduction !",
        zh: "把匿名 lambda 函数气泡直接应用到参数上，观察一步步 β-替换化简！",
        yue: "將匿名 lambda 函數氣泡直接套用到參數上面，睇住 β-替換化簡！",
      },
      biggerIdea: {
        summary: "A lambda creates a pure function without needing a name. Applying `((lambda (x) E) v)` substitutes `v` for `x` inside `E`!",
        formula: "((λ (x) (* x x)) 5)  →_β  (* 5 5)  →  25",
        note: "Alonzo Church invented λ-calculus in the 1930s as the foundation of functional programming.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Anonymous (lambda) & β-Step",
        paragraphs: [
          "Every `(define (f x) E)` is really just naming an anonymous `(lambda (x) E)`. You can build and call a lambda directly inside any bubble!",
          "During a β-reduction step, the parameter `x` is replaced by the argument value throughout the body.",
        ],
        formula: "((λ (x) (+ x 10)) 7) → (+ 7 10) → 17",
        note: "Functions are first-class values just like numbers!",
        flowSteps: ["((λ (x) *xx) 5)", "(* 5 5)", "25"],
        example: "((lambda (x) (* x x)) 5)",
        result: "25",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const v = idx === 0 ? 5 : rng.int(2, 20);
          const k = idx === 0 ? 0 : rng.int(1, 15);
          const op = idx === 0 ? "+" : rng.pick(["+", "-"]);
          const expr = k === 0 ? `((lambda (x) (* x x)) ${v})` : `((lambda (x) (${op} (* x x) ${k})) ${v})`;
          const ans = op === "+" ? v * v + k : v * v - k;
          return {
            key: `llambda-${expr}`,
            stageLabel: "β-Reduction",
            starterExpr: expr,
            solutionExpr: expr,
            target: String(ans),
            chips: [expr, `((lambda (x y) (+ x y)) ${v} ${k + 2})`],
            goalLabel: `Reduce to ${ans}`,
          };
        }),
    },
    {
      id: "lisp-map-transform",
      tier: "ms",
      icon: "🗺️",
      title: "Higher-Order map",
      prompt: "Pass a function into (map fn xs) to transform every item in a list simultaneously!",
      speech: {
        en: "Pass a lambda function into map to transform every list item cleanly without loops!",
        fr: "Passe une fonction lambda dans map pour transformer chaque élément de la liste !",
        zh: "把 lambda 函数传给 map，无需循环就能同时变换列表中的每个元素！",
        yue: "將 lambda 函數傳入 map，唔使寫迴圈就一次過變換串列每個元素！",
      },
      biggerIdea: {
        summary: "`map` separates *how* you traverse a list from *what* you do to each element—preserving list length `|map f xs| = |xs|`.",
        formula: "(map f '(a b c)) = (list (f a) (f b) (f c))",
        note: "Passing functions as arguments is what makes them 'higher-order'.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Higher-Order map",
        paragraphs: [
          "Why rewrite list traversal logic every time you want to double, square, or format items? `map` abstracts the traversal once and takes the per-element transformation `f` as an input!",
          "`map` is embarrassingly parallel because every element transforms independently.",
        ],
        formula: "length(map(f, xs)) = length(xs)",
        note: "Compose `map` with `filter` and `foldl` to build entire data pipelines.",
        flowSteps: ["'(1 2 3)", "map (λ x (* x 2))", "'(2 4 6)"],
        example: "(map add1 '(1 2 3))",
        result: "'(2 3 4)",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const xs = idx === 0 ? [1, 2, 3] : [rng.int(1, 10), rng.int(2, 11), rng.int(3, 12)];
          const mult = idx === 0 ? 2 : rng.int(2, 8);
          const op = idx === 0 ? "*" : rng.pick(["*", "+"]);
          const expr = `(map (lambda (x) (${op} x ${mult})) '(${xs.join(" ")}))`;
          const target = `'(${xs.map((x) => (op === "*" ? x * mult : x + mult)).join(" ")})`;
          return {
            key: `lmap-${expr}`,
            stageLabel: "map Pipeline",
            starterExpr: expr,
            solutionExpr: expr,
            target,
            chips: [expr, `(map add1 '(${xs.join(" ")}))`],
            goalLabel: `Result ${target}`,
          };
        }),
    },
    {
      id: "lisp-filter-sieve",
      tier: "ms",
      icon: "🧪",
      title: "Higher-Order filter",
      prompt: "Keep only elements satisfying a predicate with (filter pred xs)!",
      speech: {
        en: "Use filter with a predicate like even or greater-than to keep only matching list items!",
        fr: "Utilise filter avec un prédicat pour ne garder que les éléments qui satisfont la règle !",
        zh: "用 filter 搭配谓词函数，从列表中筛选出满足条件的元素！",
        yue: "用 filter 配搭謂詞函數，喺串列度篩選出符合條件嘅元素！",
      },
      biggerIdea: {
        summary: "`(filter pred xs)` tests each element with `pred`; items returning `#t` survive in order while `#f` items drop out.",
        formula: "x ∈ (filter p xs)  ⟺  x ∈ xs ∧ (p x) = #t",
        note: "Order of surviving elements is always preserved.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Higher-Order filter",
        paragraphs: [
          "A predicate function maps items to `#t` or `#f`. Passing that predicate to `filter` acts like a sieve, keeping only matching entries.",
          "Combining `filter` with `lambda` lets you express custom conditions inline without clutter.",
        ],
        formula: "|filter(p, xs)| ≤ |xs|",
        note: "Try `even?`, `odd?`, or `(lambda (x) (> x 5))`.",
        flowSteps: ["'(2 5 8 3)", "filter even?", "'(2 8)"],
        example: "(filter even? '(2 5 8 3))",
        result: "'(2 8)",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const xs = idx === 0 ? [2, 5, 8, 3, 6] : [rng.int(1, 10), rng.int(1, 10), rng.int(1, 10), rng.int(1, 10)];
          const useEven = idx % 2 === 0;
          const expr = useEven ? `(filter even? '(${xs.join(" ")}))` : `(filter odd? '(${xs.join(" ")}))`;
          const kept = xs.filter((v) => (useEven ? v % 2 === 0 : v % 2 === 1));
          const target = `'(${kept.join(" ")})`;
          return {
            key: `lflt-${idx}-${xs.join(",")}-${useEven}`,
            stageLabel: useEven ? "filter even?" : "filter odd?",
            starterExpr: expr,
            solutionExpr: expr,
            target,
            chips: [expr],
            goalLabel: `Keep ${target}`,
          };
        }),
    },
    {
      id: "lisp-fold-reduce",
      tier: "ms",
      icon: "🌀",
      title: "foldl / reduce Combinator",
      prompt: "Collapse an entire list into one summary value using foldl!",
      speech: {
        en: "Use foldl to fold a combining operator and starting value across an entire list!",
        fr: "Utilise foldl pour replier toute une liste en une seule valeur avec un opérateur !",
        zh: "用 foldl 折叠组合子，把整个列表归约为一个总和或乘积结果！",
        yue: "用 foldl 摺疊組合子，將成個串列歸約做一個總和或者乘積！",
      },
      biggerIdea: {
        summary: "`foldl` replaces every `cons` in a list with your binary operator `f` and replaces `'()` with the initial value `init`!",
        formula: "(foldl + 0 '(1 2 3)) = (+ 3 (+ 2 (+ 1 0))) = 6",
        note: "Sum, product, length, reverse, and max are all special cases of fold!",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "foldl / reduce Combinator",
        paragraphs: [
          "`foldl` (fold left) walks a list carrying an accumulator initialized to `init`, calling `(f item acc)` at each step.",
          "With `+` and `0` it sums; with `*` and `1` it multiplies; with `max` it finds the largest item!",
        ],
        formula: "(foldl f z '(x₁ x₂)) = (f x₂ (f x₁ z))",
        note: "Choosing the identity element (`0` for `+`, `1` for `*`) guarantees empty lists behave cleanly.",
        flowSteps: ["acc = 0", "foldl +", "Total"],
        example: "(foldl * 1 '(2 3 4))",
        result: "24",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const xs = idx === 0 ? [2, 3, 4] : [rng.int(2, 12), rng.int(2, 12), rng.int(2, 12)];
          const isMul = idx === 0 ? true : rng.pick([true, false]);
          const init = idx === 0 ? 1 : isMul ? rng.int(1, 3) : rng.int(0, 5);
          const expr = isMul ? `(foldl * ${init} '(${xs.join(" ")}))` : `(foldl + ${init} '(${xs.join(" ")}))`;
          const ans = isMul ? xs.reduce((p, v) => p * v, init) : xs.reduce((s, v) => s + v, init);
          return {
            key: `lfold-${expr}`,
            stageLabel: isMul ? "foldl *" : "foldl +",
            starterExpr: expr,
            solutionExpr: expr,
            target: String(ans),
            chips: [expr],
            goalLabel: `Fold → ${ans}`,
          };
        }),
    },
    {
      id: "lisp-closures-curry",
      tier: "ms",
      icon: "🎁",
      title: "Closures & Curried Functions",
      prompt: "Return a lambda that captures and remembers its outer argument like an adder factory!",
      speech: {
        en: "Build a curried closure in Lisp where an inner lambda remembers its outer parameter!",
        fr: "Construis une fermeture curryfiée en Lisp où le lambda interne retient le paramètre externe !",
        zh: "在 Lisp 中构建柯里化闭包，让内层 lambda 记住外层传入的参数！",
        yue: "喺 Lisp 入面建立柯里化閉包，等內層 lambda 記住外層傳入嘅參數！",
      },
      biggerIdea: {
        summary: "A closure pairs a function's code with its lexical environment—so `((make-adder 10) 7)` remembers `k = 10` even after `make-adder` returns!",
        formula: "make-adder(k) = (λ (x) (+ k x))",
        note: "Currying turns multi-argument functions into chains of single-argument functions.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Closures & Curried Functions",
        paragraphs: [
          "When `(define make-adder (lambda (k) (lambda (x) (+ k x))))` runs with `k = 10`, it returns a brand-new function with `k = 10` sealed inside.",
          "Calling that returned closure with `7` computes `10 + 7 = 17`.",
        ],
        formula: "f : A → (B → C)   ≅   f : (A × B) → C",
        note: "Currying is named after logician Haskell Curry.",
        flowSteps: ["(make-adder 10)", "λ(x) (+ 10 x)", "17"],
        example: "((make-adder 10) 7)",
        result: "17",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const k = idx === 0 ? 10 : rng.int(2, 30);
          const x = idx === 0 ? 7 : rng.int(2, 30);
          const op = idx === 0 ? "+" : rng.pick(["+", "*"]);
          const expr = `(define make-op (lambda (k) (lambda (x) (${op} k x))))\n((make-op ${k}) ${x})`;
          const ans = op === "+" ? k + x : k * x;
          return {
            key: `lcurry-${expr}`,
            stageLabel: "Curried Closure",
            starterExpr: expr,
            solutionExpr: expr,
            target: String(ans),
            chips: [expr],
            goalLabel: `Reduce to ${ans}`,
          };
        }),
    },
    {
      id: "lisp-compose-pipe",
      tier: "ms",
      icon: "🔗",
      title: "Function Composition (f ∘ g)",
      prompt: "Snap two unary functions together with (compose f g) into a single pipeline!",
      speech: {
        en: "Compose two functions in Lisp so the output of g flows straight into f!",
        fr: "Compose deux fonctions en Lisp pour envoyer la sortie de g directement dans f !",
        zh: "在 Lisp 中把两个函数组合成流水线，让 g 的输出直接传给 f！",
        yue: "喺 Lisp 將兩個函數組合成流水線，將 g 嘅輸出直接傳俾 f！",
      },
      biggerIdea: {
        summary: "`((compose f g) x)` runs `g` first and feeds `(g x)` straight into `f`—building complex behavior from tiny pure blocks!",
        formula: "(f ∘ g)(x) = (f (g x))",
        note: "Function composition is associative: `(f ∘ g) ∘ h = f ∘ (g ∘ h)`.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Function Composition (f ∘ g)",
        paragraphs: [
          "Just as math defines `(f ∘ g)(x) = f(g(x))`, Lisp's `(compose f g)` returns a new function `(lambda (x) (f (g x)))`.",
          "Composing `square` after `add1` on `4` first computes `add1(4) = 5`, then `square(5) = 25`!",
        ],
        formula: "((compose sq add1) 4) = (sq (add1 4)) = 25",
        note: "Careful: `(compose f g)` applies `g` first (right-to-left, matching math notation).",
        flowSteps: ["add1(4) → 5", "sq(5) → 25", "25"],
        example: "((compose sq add1) 4)",
        result: "25",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const x = idx === 0 ? 4 : rng.int(1, 20);
          const fSpec = idx === 0
            ? { name: "sq", def: "(define sq (lambda (n) (* n n)))", fn: (v) => v * v }
            : rng.pick([
                { name: "sq", def: "(define sq (lambda (n) (* n n)))", fn: (v) => v * v },
                { name: "dbl", def: "(define dbl (lambda (n) (* n 2)))", fn: (v) => v * 2 },
                { name: "inc2", def: "(define inc2 (lambda (n) (+ n 2)))", fn: (v) => v + 2 },
              ]);
          const gName = idx === 0 ? "add1" : rng.pick(["add1", "sub1"]);
          const gVal = gName === "add1" ? x + 1 : x - 1;
          const ans = fSpec.fn(gVal);
          const expr = `${fSpec.def}\n((compose ${fSpec.name} ${gName}) ${x})`;
          return {
            key: `lcomp-${fSpec.name}-${gName}-${x}`,
            stageLabel: `(${fSpec.name} ∘ ${gName})`,
            starterExpr: expr,
            solutionExpr: expr,
            target: String(ans),
            chips: [expr],
            goalLabel: `Reduce to ${ans}`,
          };
        }),
    },
    {
      id: "lisp-church-numerals",
      tier: "ms",
      icon: "🔢",
      title: "Church Numerals (Zero & Succ)",
      prompt: "Represent numbers purely as repeated function application (f (f x))—no digits needed!",
      speech: {
        en: "Encode numbers as repeated lambda applications and decode them back with add1 and zero!",
        fr: "Encode les nombres en applications répétées de fonctions et décode-les avec add1 !",
        zh: "在纯 lambda 演算中把自然数编码为函数重复调用次数，并用 add1 解码验证！",
        yue: "喺純 lambda 演算入面將數字編碼做函數重複呼叫次數，再用 add1 解碼驗證！",
      },
      biggerIdea: {
        summary: "In pure λ-calculus, the number `n` is the higher-order function that applies `f` to `x` exactly `n` times!",
        formula: "n ≡ λf. λx. fⁿ(x)   ⇒   ((n add1) 0) = n",
        note: "Applying a Church numeral to `add1` and `0` counts how many times `f` ran!",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Church Numerals (Zero & Succ)",
        paragraphs: [
          "Can you invent numbers using NOTHING except functions? Alonzo Church did! Zero applies `f` zero times (`x`), One applies `f` once (`(f x)`), and `succ` wraps one extra `(f ...)` around any numeral!",
          "Passing `add1` and `0` into any Church numeral decodes it right back to a standard integer.",
        ],
        formula: "succ(n) = λf. λx. f ((n f) x)",
        note: "Church addition simply composes `m` applications after `n` applications!",
        flowSteps: ["two = λf.λx.f(fx)", "two(add1)(0)", "2"],
        example: "((two add1) 0)",
        result: "2",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const n = idx === 0 ? 2 : rng.int(1, 5);
          const x0 = idx === 0 ? 0 : rng.int(0, 9);
          const stepSpec = idx === 0
            ? { code: "add1", fn: (v) => v + 1 }
            : rng.pick([
                { code: "add1", fn: (v) => v + 1 },
                { code: "(lambda (k) (+ k 2))", fn: (v) => v + 2 },
                { code: "(lambda (k) (+ k 3))", fn: (v) => v + 3 },
                { code: "(lambda (k) (* k 2))", fn: (v) => v * 2 },
              ]);
          let body = "x";
          for (let i = 0; i < n; i++) body = `(f ${body})`;
          let ans = x0;
          for (let i = 0; i < n; i++) ans = stepSpec.fn(ans);
          const expr = `(define church-n (lambda (f) (lambda (x) ${body})))\n((church-n ${stepSpec.code}) ${x0})`;
          return {
            key: `lchurch-${n}-${x0}-${stepSpec.code}`,
            stageLabel: `Church ${n}`,
            starterExpr: expr,
            solutionExpr: expr,
            target: String(ans),
            chips: [expr],
            goalLabel: `Decode to ${ans}`,
          };
        }),
    },
    {
      id: "lisp-church-booleans",
      tier: "ms",
      icon: "🎛️",
      title: "Church Booleans & Selectors",
      prompt: "Encode TRUE and FALSE purely using two-argument selector lambdas!",
      speech: {
        en: "Encode true and false as pure lambda selectors that pick either the first or second input!",
        fr: "Encode vrai et faux comme des sélecteurs lambda purs choisissant la première ou deuxième entrée !",
        zh: "把真和假编码成纯 lambda 选择器函数，直接挑出第一或第二个参数！",
        yue: "將真同假編碼做純 lambda 選擇器函數，直接揀出第一或者第二個參數！",
      },
      biggerIdea: {
        summary: "TRUE picks its first argument `(λa.λb.a)` and FALSE picks its second `(λa.λb.b)`—so `(BOOL then else)` IS an if-statement!",
        formula: "((TRUE a) b) = a   |   ((FALSE a) b) = b",
        note: "Even `not`, `and`, and `or` reduce cleanly using pure selector lambdas.",
      },
      explanation: buildExplanation({
        mode: "lisp",
        title: "Church Booleans & Selectors",
        paragraphs: [
          "What IS a boolean at its core? Something that chooses between two alternatives! `TRUE` takes `a` then `b` and returns `a`; `FALSE` takes `a` then `b` and returns `b`.",
          "With curried selectors, calling `((c-true 42) 99)` evaluates directly to `42` without any built-in `if` keyword!",
        ],
        formula: "C-AND = λp.λq. ((p q) FALSE)",
        note: "Church encodings prove that pure untyped λ-calculus is Turing-complete!",
        flowSteps: ["TRUE = λa.λb.a", "((TRUE 42) 99)", "42"],
        example: "((c-true 42) 99)",
        result: "42",
      }),
      mount: (ctx) =>
        Lisp.mount(ctx, (idx, rng) => {
          const a = idx === 0 ? 42 : rng.int(10, 49);
          const b = idx === 0 ? 99 : rng.int(50, 99);
          const pickFirst = idx % 2 === 0;
          const expr = pickFirst
            ? `(define c-true (lambda (a) (lambda (b) a)))\n((c-true ${a}) ${b})`
            : `(define c-false (lambda (a) (lambda (b) b)))\n((c-false ${a}) ${b})`;
          return {
            key: `lcbool-${idx}-${a}-${b}-${pickFirst}`,
            stageLabel: pickFirst ? "Church TRUE" : "Church FALSE",
            starterExpr: expr,
            solutionExpr: expr,
            target: String(pickFirst ? a : b),
            chips: [expr],
            goalLabel: `Select ${pickFirst ? a : b}`,
          };
        }),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("coding", "u6-lisp-lambda-lists", chapters);
  }
})();
