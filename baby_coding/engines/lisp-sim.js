/* Safe S-Expression / Racket Bubble Evaluator & Rainbow AST Visualizer (Zero eval) */
window.CodingLispSim = (() => {
  const SVG_NS = "http://www.w3.org/2000/svg";

  function tokenize(src) {
    const tokens = [];
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (/\s/.test(ch)) {
        i++;
        continue;
      }
      if (ch === ";") {
        while (i < src.length && src[i] !== "\n") i++;
        continue;
      }
      if (ch === "(" || ch === "[" || ch === ")" || ch === "]" || ch === "'") {
        tokens.push({ t: ch === "[" ? "(" : ch === "]" ? ")" : ch, v: ch });
        i++;
        continue;
      }
      if (ch === '"') {
        let j = i + 1;
        let out = "";
        while (j < src.length && src[j] !== '"') {
          if (src[j] === "\\" && j + 1 < src.length) {
            j++;
            out += src[j];
          } else {
            out += src[j];
          }
          j++;
        }
        if (j >= src.length) throw new Error("Unclosed string quote");
        tokens.push({ t: "str", v: out });
        i = j + 1;
        continue;
      }
      let j = i;
      while (j < src.length && !/[\s()\[\]";']/.test(src[j])) j++;
      const atom = src.slice(i, j);
      if (atom === "#t" || atom === "true") tokens.push({ t: "bool", v: true });
      else if (atom === "#f" || atom === "false") tokens.push({ t: "bool", v: false });
      else if (/^-?\d+(?:\.\d+)?$/.test(atom)) tokens.push({ t: "num", v: Number(atom) });
      else tokens.push({ t: "sym", v: atom });
      i = j;
    }
    return tokens;
  }

  function parseAll(src) {
    const tokens = tokenize(src);
    let pos = 0;
    function readForm() {
      const tok = tokens[pos++];
      if (!tok) throw new Error("Unexpected end of expression");
      if (tok.t === "'") {
        if (pos >= tokens.length) throw new Error("Dangling quote '");
        return [{ k: "sym", v: "quote" }, readForm()];
      }
      if (tok.t === "(") {
        const list = [];
        while (pos < tokens.length && tokens[pos].t !== ")") {
          list.push(readForm());
        }
        if (pos >= tokens.length) throw new Error("Missing ')'");
        pos++;
        return list;
      }
      if (tok.t === ")") throw new Error("Unexpected ')'");
      if (tok.t === "num") return { k: "num", v: tok.v };
      if (tok.t === "bool") return { k: "bool", v: tok.v };
      if (tok.t === "str") return { k: "str", v: tok.v };
      return { k: "sym", v: tok.v };
    }
    const forms = [];
    while (pos < tokens.length) forms.push(readForm());
    return forms;
  }

  function isVal(node) {
    if (!node) return false;
    if (!Array.isArray(node)) {
      return node.k === "num" || node.k === "bool" || node.k === "str" || node.k === "qlist" || node.k === "closure";
    }
    if (node.length > 0 && node[0]?.k === "sym") {
      const op = node[0].v;
      if (op === "lambda" || op === "λ" || op === "quote") return true;
    }
    return false;
  }

  function toNode(jsVal) {
    if (typeof jsVal === "number") return { k: "num", v: Number.isInteger(jsVal) ? jsVal : Number(jsVal.toFixed(4)) };
    if (typeof jsVal === "boolean") return { k: "bool", v: jsVal };
    if (typeof jsVal === "string") return { k: "str", v: jsVal };
    if (Array.isArray(jsVal)) return { k: "qlist", v: jsVal.map(toNode) };
    if (jsVal && jsVal.k) return jsVal;
    return { k: "num", v: 0 };
  }

  function formatNode(node) {
    if (!node) return "";
    if (!Array.isArray(node)) {
      if (node.k === "num") return String(node.v);
      if (node.k === "bool") return node.v ? "#t" : "#f";
      if (node.k === "str") return `"${node.v}"`;
      if (node.k === "qlist") return `'(${node.v.map(formatNode).join(" ")})`;
      if (node.k === "closure") return `⟨λ (${node.params.join(" ")})⟩`;
      return String(node.v);
    }
    if (node.length === 2 && node[0]?.k === "sym" && node[0].v === "quote" && Array.isArray(node[1])) {
      return `'(${node[1].map(formatNode).join(" ")})`;
    }
    return "(" + node.map(formatNode).join(" ") + ")";
  }

  function substitute(node, map) {
    if (!Array.isArray(node)) {
      if (node.k === "sym" && Object.prototype.hasOwnProperty.call(map, node.v)) {
        return map[node.v];
      }
      return node;
    }
    if (!node.length) return node;
    const head = node[0];
    if (head?.k === "sym" && (head.v === "lambda" || head.v === "λ") && Array.isArray(node[1])) {
      const bound = new Set(node[1].map((p) => p.v));
      const filtered = {};
      for (const [k, v] of Object.entries(map)) {
        if (!bound.has(k)) filtered[k] = v;
      }
      return [node[0], node[1], ...node.slice(2).map((b) => substitute(b, filtered))];
    }
    if (head?.k === "sym" && head.v === "quote") return node;
    return node.map((c) => substitute(c, map));
  }

  function getItems(node) {
    if (node?.k === "qlist") return node.v;
    if (Array.isArray(node) && node[0]?.k === "sym" && node[0].v === "quote" && Array.isArray(node[1])) {
      return node[1];
    }
    return null;
  }

  function evalImmediate(node, env) {
    if (!Array.isArray(node)) {
      if (node.k === "sym" && Object.prototype.hasOwnProperty.call(env, node.v)) {
        return env[node.v];
      }
      return node;
    }
    if (!node.length) return { k: "qlist", v: [] };
    const head = node[0];
    if (head?.k === "sym") {
      const op = head.v;
      if (op === "quote") {
        return Array.isArray(node[1]) ? { k: "qlist", v: node[1] } : node[1];
      }
      if (op === "lambda" || op === "λ") {
        const params = Array.isArray(node[1]) ? node[1].map((p) => p.v) : [];
        return { k: "closure", params, body: node[2], env };
      }
      if (op === "if") {
        const cond = evalImmediate(node[1], env);
        const truth = cond.k === "bool" ? cond.v : Boolean(cond.v);
        return evalImmediate(truth ? node[2] : node[3], env);
      }
      if (op === "cond") {
        for (let i = 1; i < node.length; i++) {
          const cl = node[i];
          if (!Array.isArray(cl) || cl.length < 2) continue;
          if (cl[0]?.k === "sym" && cl[0].v === "else") return evalImmediate(cl[1], env);
          const test = evalImmediate(cl[0], env);
          if (test.k !== "bool" || test.v) return evalImmediate(cl[1], env);
        }
        return { k: "bool", v: false };
      }
      if (op === "let" && Array.isArray(node[1])) {
        const subMap = {};
        for (const pair of node[1]) {
          if (Array.isArray(pair) && pair[0]?.k === "sym") {
            subMap[pair[0].v] = evalImmediate(pair[1], env);
          }
        }
        return evalImmediate(substitute(node[2], subMap), env);
      }
      if (op === "and") {
        let last = { k: "bool", v: true };
        for (let i = 1; i < node.length; i++) {
          last = evalImmediate(node[i], env);
          if (last.k === "bool" && !last.v) return last;
        }
        return last;
      }
      if (op === "or") {
        for (let i = 1; i < node.length; i++) {
          const v = evalImmediate(node[i], env);
          if (!(v.k === "bool" && !v.v)) return v;
        }
        return { k: "bool", v: false };
      }
    }

    const fn = evalImmediate(node[0], env);
    const args = node.slice(1).map((a) => evalImmediate(a, env));
    return applyFn(fn, args, env);
  }

  function applyFn(fn, args, env) {
    if (Array.isArray(fn) && fn[0]?.k === "sym" && (fn[0].v === "lambda" || fn[0].v === "λ")) {
      const params = Array.isArray(fn[1]) ? fn[1].map((p) => p.v) : [];
      const subMap = {};
      params.forEach((p, idx) => {
        subMap[p] = args[idx] ?? { k: "bool", v: false };
      });
      return evalImmediate(substitute(fn[2], subMap), env);
    }
    if (fn?.k === "closure") {
      const subMap = {};
      fn.params.forEach((p, idx) => {
        subMap[p] = args[idx] ?? { k: "bool", v: false };
      });
      return evalImmediate(substitute(fn.body, subMap), { ...env, ...fn.env });
    }
    const op = fn?.k === "sym" ? fn.v : "";
    const nums = args.map((a) => Number(a?.v ?? 0));
    switch (op) {
      case "+":
        return toNode(nums.reduce((s, v) => s + v, 0));
      case "-":
        return toNode(nums.length === 1 ? -nums[0] : nums.slice(1).reduce((s, v) => s - v, nums[0]));
      case "*":
        return toNode(nums.reduce((s, v) => s * v, 1));
      case "/":
        if (nums.slice(1).some((x) => x === 0)) throw new Error("Division by zero");
        return toNode(nums.length === 1 ? 1 / nums[0] : nums.slice(1).reduce((s, v) => s / v, nums[0]));
      case "mod":
      case "modulo":
      case "%":
        if (nums[1] === 0) throw new Error("Modulo by zero");
        return toNode(((nums[0] % nums[1]) + nums[1]) % nums[1]);
      case "=":
      case "eq?":
      case "equal?":
        return toNode(formatNode(args[0]) === formatNode(args[1]));
      case "<":
        return toNode(nums[0] < nums[1]);
      case ">":
        return toNode(nums[0] > nums[1]);
      case "<=":
        return toNode(nums[0] <= nums[1]);
      case ">=":
        return toNode(nums[0] >= nums[1]);
      case "not":
        return toNode(args[0]?.k === "bool" ? !args[0].v : false);
      case "zero?":
        return toNode(nums[0] === 0);
      case "even?":
        return toNode(nums[0] % 2 === 0);
      case "odd?":
        return toNode(Math.abs(nums[0] % 2) === 1);
      case "add1":
        return toNode(nums[0] + 1);
      case "sub1":
        return toNode(nums[0] - 1);
      case "max":
        return toNode(Math.max(...nums));
      case "min":
        return toNode(Math.min(...nums));
      case "abs":
        return toNode(Math.abs(nums[0]));
      case "list":
        return { k: "qlist", v: args };
      case "cons": {
        const tail = getItems(args[1]) || [];
        return { k: "qlist", v: [args[0], ...tail] };
      }
      case "first":
      case "car": {
        const items = getItems(args[0]) || [];
        if (!items.length) throw new Error("first/car on empty list");
        return items[0];
      }
      case "rest":
      case "cdr": {
        const items = getItems(args[0]) || [];
        return { k: "qlist", v: items.slice(1) };
      }
      case "length": {
        const items = getItems(args[0]) || [];
        return toNode(items.length);
      }
      case "empty?":
      case "null?": {
        const items = getItems(args[0]) || [];
        return toNode(items.length === 0);
      }
      case "reverse": {
        const items = getItems(args[0]) || [];
        return { k: "qlist", v: items.slice().reverse() };
      }
      case "append": {
        const out = [];
        for (const a of args) {
          const items = getItems(a);
          if (items) out.push(...items);
        }
        return { k: "qlist", v: out };
      }
      case "map": {
        const fnArg = args[0];
        const items = getItems(args[1]) || [];
        return { k: "qlist", v: items.map((it) => applyFn(fnArg, [it], env)) };
      }
      case "filter": {
        const fnArg = args[0];
        const items = getItems(args[1]) || [];
        return {
          k: "qlist",
          v: items.filter((it) => {
            const res = applyFn(fnArg, [it], env);
            return !(res?.k === "bool" && !res.v);
          }),
        };
      }
      case "foldl":
      case "reduce": {
        const fnArg = args[0];
        let acc = args[1];
        const items = getItems(args[2]) || [];
        for (const it of items) {
          acc = applyFn(fnArg, [it, acc], env);
        }
        return acc;
      }
      case "apply": {
        const fnArg = args[0];
        const items = getItems(args[1]) || [];
        return applyFn(fnArg, items, env);
      }
      case "compose": {
        const f1 = args[0];
        const f2 = args[1];
        return {
          k: "closure",
          params: ["_x"],
          body: [f1, [f2, { k: "sym", v: "_x" }]],
          env,
        };
      }
      default:
        throw new Error(`Unknown procedure '${op || formatNode(fn)}'`);
    }
  }

  const BUILTIN_OPS = new Set([
    "+", "-", "*", "/", "mod", "modulo", "%", "=", "eq?", "equal?", "<", ">", "<=", ">=",
    "not", "zero?", "even?", "odd?", "add1", "sub1", "max", "min", "abs",
    "list", "cons", "first", "car", "rest", "cdr", "length", "empty?", "null?",
    "reverse", "append", "map", "filter", "foldl", "reduce", "apply", "compose",
  ]);

  function findNextRedex(node, env) {
    if (!Array.isArray(node)) {
      if (node?.k === "sym" && !BUILTIN_OPS.has(node.v) && Object.prototype.hasOwnProperty.call(env, node.v)) {
        return node;
      }
      return null;
    }
    if (!node.length) return node;
    const head = node[0];
    if (head?.k === "sym") {
      if (head.v === "quote") return node;
      if (head.v === "lambda" || head.v === "λ") return null;
      if (head.v === "if") {
        const sub = findNextRedex(node[1], env);
        return sub || node;
      }
      if (head.v === "cond" || head.v === "let" || head.v === "and" || head.v === "or") {
        return node;
      }
    }
    // Applicative-order: look left-to-right for innermost reducible child
    for (let i = 0; i < node.length; i++) {
      const sub = findNextRedex(node[i], env);
      if (sub) return sub;
    }
    return node;
  }

  function stepOne(node, env) {
    if (!Array.isArray(node)) {
      if (node?.k === "sym" && !BUILTIN_OPS.has(node.v) && Object.prototype.hasOwnProperty.call(env, node.v)) {
        const bound = env[node.v];
        return { changed: true, node: bound, desc: `${node.v} → ${formatNode(bound)}` };
      }
      return { changed: false, node };
    }
    if (!node.length) return { changed: true, node: { k: "qlist", v: [] }, desc: "() → '()" };

    const head = node[0];
    if (head?.k === "sym") {
      if (head.v === "quote") {
        const val = Array.isArray(node[1]) ? { k: "qlist", v: node[1] } : node[1];
        return { changed: true, node: val, desc: `${formatNode(node)} → ${formatNode(val)}` };
      }
      if (head.v === "lambda" || head.v === "λ") {
        return { changed: false, node };
      }
      if (head.v === "if") {
        if (!isVal(node[1])) {
          const inner = stepOne(node[1], env);
          if (inner.changed) {
            return { changed: true, node: [node[0], inner.node, node[2], node[3]], desc: inner.desc };
          }
        }
        const truth = node[1]?.k === "bool" ? node[1].v : true;
        const chosen = truth ? node[2] : node[3];
        return { changed: true, node: chosen, desc: `if ${formatNode(node[1])} → ${formatNode(chosen)}` };
      }
      if (head.v === "cond" || head.v === "let" || head.v === "and" || head.v === "or") {
        const out = evalImmediate(node, env);
        return { changed: true, node: out, desc: `${formatNode(node)} → ${formatNode(out)}` };
      }
    }

    // Reduce first non-value argument (or head if non-builtin symbol/list)
    for (let i = 0; i < node.length; i++) {
      const arg = node[i];
      if (i === 0 && arg?.k === "sym" && BUILTIN_OPS.has(arg.v)) continue;
      if (i === 0 && Array.isArray(arg) && (arg[0]?.v === "lambda" || arg[0]?.v === "λ")) continue;
      if (i > 0 && arg?.k === "sym" && BUILTIN_OPS.has(arg.v)) continue; // higher-order fn arg like add1 / even?
      if (!isVal(arg)) {
        const inner = stepOne(arg, env);
        if (inner.changed) {
          const copy = node.slice();
          copy[i] = inner.node;
          return { changed: true, node: copy, desc: inner.desc };
        }
      }
    }

    // Now this node itself is the innermost redex!
    if (Array.isArray(head) && head[0]?.k === "sym" && (head[0].v === "lambda" || head[0].v === "λ")) {
      const params = Array.isArray(head[1]) ? head[1].map((p) => p.v) : [];
      const subMap = {};
      params.forEach((p, idx) => {
        subMap[p] = node[idx + 1] ?? { k: "bool", v: false };
      });
      const expanded = substitute(head[2], subMap);
      return { changed: true, node: expanded, desc: `${formatNode(node)} → ${formatNode(expanded)}` };
    }
    if (head?.k === "closure") {
      const subMap = {};
      head.params.forEach((p, idx) => {
        subMap[p] = node[idx + 1] ?? { k: "bool", v: false };
      });
      const expanded = substitute(head.body, subMap);
      return { changed: true, node: expanded, desc: `${formatNode(node)} → ${formatNode(expanded)}` };
    }

    const reduced = applyFn(head, node.slice(1), env);
    return { changed: true, node: reduced, desc: `${formatNode(node)} → ${formatNode(reduced)}` };
  }

  function evaluateAll(src) {
    const forms = parseAll(src);
    const env = {};
    let cur = null;
    for (const f of forms) {
      if (Array.isArray(f) && f[0]?.k === "sym" && f[0].v === "define") {
        if (Array.isArray(f[1])) {
          const name = f[1][0].v;
          const params = f[1].slice(1).map((p) => p.v);
          env[name] = { k: "closure", params, body: f[2], env };
          cur = env[name];
        } else {
          const name = f[1].v;
          let node = f[2];
          let guard = 0;
          while (!isVal(node) && guard++ < 150) {
            const st = stepOne(node, env);
            if (!st.changed) break;
            node = st.node;
          }
          env[name] = isVal(node) ? node : evalImmediate(node, env);
          cur = env[name];
        }
      } else {
        let node = f;
        let guard = 0;
        while (!isVal(node) && guard++ < 150) {
          const st = stepOne(node, env);
          if (!st.changed) break;
          node = st.node;
        }
        cur = node;
      }
    }
    return { result: cur, text: formatNode(cur), env };
  }

  function mount(ctx, makeExerciseSpec) {
    const E = ctx.E;
    let exIdx = ctx.exerciseIndex || 0;
    let currentEx = null;
    let exprSource = "";
    let env = {};
    let defsQueue = [];
    let activeAst = null;
    let trail = [];
    let doneValue = null;
    let errorMsg = "";

    const initialEx = ctx.exercises(makeExerciseSpec, {
      onSelect: (idx, item) => loadExercise(idx, item),
    });

    const shell = E("div", { class: "bc-stage-shell" });
    const visualPane = E("div", { class: "bc-visual-pane" });
    const editorPane = E("div", { class: "bc-editor-pane" });

    const stageTitle = E("span", { class: "bc-pane-title", text: "🔵 Lisp AST Tree" });
    const goalPill = E("span", { class: "bc-goal-pill", text: "Target" });
    const visualHead = E("div", { class: "bc-pane-head" }, [stageTitle, goalPill]);

    const svgFrame = E("div", { class: "bc-svg-frame" });
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 360 240");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Lisp rainbow parenthesis AST bubble tree");
    svg.classList.add("bc-stage-svg", "stem-svg");
    svgFrame.append(svg);

    const trailEl = E("div", { class: "bc-lisp-trail", text: "Tap ▶ Reduce Step to shrink the glowing bubble!" });
    visualPane.append(visualHead, svgFrame, trailEl);

    const editorTitle = E("span", { class: "bc-pane-title", text: "🌈 Rainbow Bubbles" });
    const stepBadge = E("span", { class: "bc-goal-pill", text: "Step 0" });
    const editorHead = E("div", { class: "bc-pane-head" }, [editorTitle, stepBadge]);

    const chipsEl = E("div", { class: "bc-palette" });
    const inputEl = E("input", {
      type: "text",
      class: "bc-lisp-input",
      "aria-label": "Lisp S-expression input",
      spellcheck: "false",
    });
    inputEl.addEventListener("input", () => {
      exprSource = inputEl.value;
      initProgramFromSource();
    });

    const bubbleBox = E("div", { class: "bc-lisp-stage-box", "aria-label": "Nested Lisp expression bubbles" });

    editorPane.append(editorHead, chipsEl, inputEl, bubbleBox);
    shell.append(visualPane, editorPane);
    ctx.stage.append(shell);

    const DEPTH_COLORS = [
      { fill: "var(--bc-sense-soft)", stroke: "var(--bc-sense)", ink: "var(--bc-sense-ink)" },
      { fill: "var(--bc-motion-soft)", stroke: "var(--bc-motion)", ink: "var(--bc-motion-ink)" },
      { fill: "var(--bc-ctrl-soft)", stroke: "var(--bc-ctrl)", ink: "var(--bc-ctrl-ink)" },
      { fill: "var(--bc-look-soft)", stroke: "var(--bc-look)", ink: "var(--bc-look-ink)" },
    ];

    function buildBubbleNode(node, depth, redexRef) {
      if (!Array.isArray(node)) {
        const span = E("span", { class: "bc-lisp-atom", text: formatNode(node) });
        if (node === redexRef) {
          span.style.background = "var(--bc-ctrl-soft)";
          span.style.fontWeight = "900";
        }
        return span;
      }
      const isRedex = node === redexRef;
      const box = E("span", {
        class: "bc-lisp-bubble bc-clickable" + (isRedex ? " is-redex" : ""),
        "data-depth": String(depth % 4),
        role: "button",
        tabindex: "0",
        "aria-label": `Reduce expression ${formatNode(node)}`,
      });
      box.addEventListener("click", (ev) => {
        ev.stopPropagation();
        reduceOneStep();
      });
      node.forEach((child, i) => {
        if (i === 0 && !Array.isArray(child)) {
          box.append(E("span", { class: "bc-lisp-op", text: formatNode(child) }));
        } else {
          box.append(buildBubbleNode(child, depth + 1, redexRef));
        }
      });
      return box;
    }

    function renderAstSvg(redexRef) {
      svg.replaceChildren();
      ctx.shape(svg, "rect", { x: 4, y: 4, width: 352, height: 232, rx: 14, fill: "var(--bc-card)", stroke: "var(--bc-line)" });
      if (errorMsg) {
        ctx.shape(svg, "text", { x: 180, y: 124, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--bc-coral-ink)" }, `⚠️ ${errorMsg}`);
        return;
      }
      if (!activeAst) return;

      // Layout tree recursively up to 4 levels so it stays readable & crisp inside 360x240
      const nodes = [];
      const edges = [];
      let leafCount = 0;

      function measure(n, depth) {
        if (!Array.isArray(n) || depth >= 3 || (n[0]?.k === "sym" && n[0].v === "quote")) {
          const xIdx = leafCount++;
          return { n, depth, xIdx, width: 1, children: [] };
        }
        const kids = n.slice(1, 5).map((ch) => measure(ch, depth + 1));
        if (!kids.length) {
          const xIdx = leafCount++;
          return { n, depth, xIdx, width: 1, children: [] };
        }
        const avgX = kids.reduce((s, c) => s + c.xIdx, 0) / kids.length;
        return { n, depth, xIdx: avgX, children: kids };
      }

      const tree = measure(activeAst, 0);
      const totalLeaves = Math.max(1, leafCount);

      function assignCoords(item, parentCoords = null) {
        const x = totalLeaves === 1 ? 180 : 42 + (item.xIdx / Math.max(1, totalLeaves - 1)) * 276;
        const y = 38 + item.depth * 56;
        if (parentCoords) {
          edges.push([parentCoords.x, parentCoords.y, x, y]);
        }
        nodes.push({ item, x, y });
        for (const ch of item.children) assignCoords(ch, { x, y });
      }
      assignCoords(tree);

      for (const [x1, y1, x2, y2] of edges) {
        ctx.shape(svg, "line", { x1, y1: y1 + 14, x2, y2: y2 - 14, stroke: "var(--bc-line)", "stroke-width": 2.2 });
      }

      for (const { item, x, y } of nodes) {
        const isRedex = item.n === redexRef;
        const col = DEPTH_COLORS[item.depth % 4];
        const label = Array.isArray(item.n)
          ? item.depth >= 3
            ? formatNode(item.n).slice(0, 12)
            : formatNode(item.n[0]).slice(0, 10)
          : formatNode(item.n).slice(0, 12);
        const w = Math.max(44, Math.min(108, label.length * 8 + 20));
        const hitW = Math.max(44, w);
        const g = ctx.shape(svg, "g", {
          class: "bc-clickable",
          role: "button",
          tabindex: "0",
          "aria-label": `Step AST node ${label}`,
        });
        ctx.shape(g, "rect", {
          x: x - hitW / 2,
          y: y - 22,
          width: hitW,
          height: 44,
          fill: "transparent",
        });
        ctx.shape(g, "rect", {
          x: x - w / 2,
          y: y - 15,
          width: w,
          height: 30,
          rx: 15,
          fill: isRedex ? "var(--bc-ctrl-soft)" : col.fill,
          stroke: isRedex ? "var(--bc-ctrl)" : col.stroke,
          "stroke-width": isRedex ? 3 : 1.8,
        });
        ctx.shape(g, "text", {
          x,
          y: y + 5,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 900,
          fill: isRedex ? "var(--bc-ctrl-ink)" : col.ink,
        }, label);
        g.addEventListener("click", () => reduceOneStep());
      }
    }

    function checkGoal() {
      if (!currentEx || errorMsg || !activeAst) return false;
      if (!isVal(activeAst) && defsQueue.length > 0) return false;
      if (!isVal(activeAst)) return false;
      const valText = formatNode(activeAst);
      if (typeof currentEx.checkWin === "function") return Boolean(currentEx.checkWin(activeAst, valText, exprSource));
      if (currentEx.target !== undefined) return valText === String(currentEx.target);
      return true;
    }

    function renderAll() {
      const redexRef = !errorMsg && activeAst && !isVal(activeAst) ? findNextRedex(activeAst, env) : null;
      renderAstSvg(redexRef);

      bubbleBox.replaceChildren();
      if (errorMsg) {
        bubbleBox.append(E("p", { class: "bc-empty-hint", text: `⚠️ ${errorMsg}` }));
      } else if (activeAst) {
        bubbleBox.append(E("div", { class: "bc-lisp-expr-wrap" }, [buildBubbleNode(activeAst, 0, redexRef)]));
      }

      if (trail.length) {
        trailEl.replaceChildren(...trail.slice(-3).map((t) => E("div", { text: `⇒ ${t}` })));
      } else {
        trailEl.textContent = "Tap ▶ Reduce Step (or click the glowing bubble) to evaluate!";
      }

      const won = checkGoal();
      goalPill.textContent = won ? `✓ ${currentEx?.goalLabel || "Matched!"}` : currentEx?.goalLabel || "Evaluate";
      goalPill.classList.toggle("is-done", won);
      stepBadge.textContent = `Step ${trail.length}`;

      ctx.readout.replaceChildren(
        ...[
          ["Exercise", `${exIdx + 1} / 50`],
          ["Current", errorMsg ? "Error" : formatNode(activeAst).slice(0, 20)],
          ["Target", currentEx?.target !== undefined ? String(currentEx.target) : "Value"],
        ].map(([k, v]) =>
          E("div", { class: "stem-readout-row" }, [
            E("span", { class: "stem-readout-label", text: k }),
            E("span", { class: "stem-readout-val", text: v }),
          ]),
        ),
      );
    }

    function initProgramFromSource() {
      errorMsg = "";
      trail = [];
      doneValue = null;
      env = {};
      defsQueue = [];
      activeAst = null;
      try {
        const forms = parseAll(exprSource);
        if (!forms.length) throw new Error("Type or tap an S-expression");
        defsQueue = forms.slice(0, -1);
        activeAst = forms[forms.length - 1];
        // Pre-bind leading definitions while recording readable define steps
        for (const df of defsQueue) {
          if (Array.isArray(df) && df[0]?.k === "sym" && df[0].v === "define") {
            if (Array.isArray(df[1])) {
              const name = df[1][0].v;
              env[name] = { k: "closure", params: df[1].slice(1).map((p) => p.v), body: df[2], env };
            } else {
              const res = evaluateAll(formatNode(df));
              Object.assign(env, res.env);
            }
          }
        }
      } catch (err) {
        errorMsg = err.message || "Parse error";
      }
      renderAll();
    }

    function reduceOneStep() {
      if (errorMsg || !activeAst) return;
      if (isVal(activeAst)) {
        if (checkGoal()) {
          ctx.sfx.win();
          ctx.markSolved(exIdx);
          ctx.status(`🎉 Reduced to ${formatNode(activeAst)}! Exercise ${exIdx + 1} solved!`, "good");
        } else {
          ctx.status(`Finished at ${formatNode(activeAst)} (target: ${currentEx?.target ?? "value"}).`, "");
        }
        return;
      }
      try {
        const st = stepOne(activeAst, env);
        if (!st.changed) {
          ctx.status("Expression cannot reduce further.", "");
          return;
        }
        activeAst = st.node;
        trail.push(`${st.desc}`);
        if (isVal(activeAst) && checkGoal()) {
          doneValue = activeAst;
          ctx.sfx.win();
          ctx.markSolved(exIdx);
          ctx.status(`🎉 Reduced to ${formatNode(activeAst)}! Solved!`, "good");
        } else {
          ctx.sfx.pop();
          ctx.status(`Reduced: ${st.desc}`);
        }
      } catch (err) {
        errorMsg = err.message || "Evaluation error";
        ctx.sfx.boing();
        ctx.status(`Lisp note: ${errorMsg}`, "warn");
      }
      renderAll();
    }

    function evalAllSteps() {
      if (errorMsg) return;
      let guard = 0;
      while (!errorMsg && activeAst && !isVal(activeAst) && guard++ < 250) {
        const st = stepOne(activeAst, env);
        if (!st.changed) break;
        activeAst = st.node;
        trail.push(st.desc);
      }
      if (!errorMsg && checkGoal()) {
        ctx.sfx.win();
        ctx.markSolved(exIdx);
        ctx.status(`🎉 Evaluated to ${formatNode(activeAst)}! Solved!`, "good");
      } else if (!errorMsg) {
        ctx.sfx.chime();
        ctx.status(`Evaluated to ${formatNode(activeAst)}.`, "");
      }
      renderAll();
    }

    function renderChips() {
      const chips = currentEx?.chips || ["(+ 2 3)", "(* 3 4)", "(list 1 2 3)", "(first '(4 5))"];
      chipsEl.replaceChildren(
        ...chips.map((c, idx) =>
          E("button", {
            type: "button",
            class: "bc-palette-btn",
            "data-cat": ["sense", "motion", "ctrl", "look"][idx % 4],
            text: c,
            onclick: () => {
              exprSource = c;
              inputEl.value = c;
              ctx.sfx.pop();
              initProgramFromSource();
            },
          }),
        ),
      );
    }

    function loadExercise(idx, item) {
      exIdx = idx;
      currentEx = item || initialEx;
      exprSource = currentEx.starterExpr || "(+ 2 (* 3 4))";
      inputEl.value = exprSource;
      stageTitle.textContent = `🔵 ${currentEx.stageLabel || "Lisp Bubbles"}`;
      renderChips();
      initProgramFromSource();
      ctx.status(currentEx.hint || `Exercise ${idx + 1}: ${currentEx.goalLabel || "Reduce the bubbles!"}`);
    }

    const r1 = E("div", { class: "bc-ctrl-row" }, [
      ctx.btn("▶ Reduce Step", () => reduceOneStep(), { primary: true }),
      ctx.btn("⚡ Eval All", () => evalAllSteps()),
      ctx.btn("↺ Reset", () => {
        ctx.sfx.pop();
        initProgramFromSource();
        ctx.status("Reset expression tree.");
      }),
    ]);
    const r2 = E("div", { class: "bc-ctrl-row" }, [
      ctx.btn("✨ Starter", () => {
        loadExercise(exIdx, currentEx);
        ctx.sfx.whoosh();
      }),
      ctx.btn("⚡ Solution", () => {
        if (!currentEx?.solutionExpr) return;
        exprSource = currentEx.solutionExpr;
        inputEl.value = exprSource;
        ctx.sfx.pop();
        initProgramFromSource();
      }),
    ]);
    ctx.controls.append(r1, r2);

    loadExercise(exIdx, initialEx);
  }

  return { mount, parseAll, evaluateAll, stepOne, findNextRedex, formatNode };
})();
