/* Safe Sandboxed Python AST/Subset Simulator (ZERO eval / ZERO Function) */
window.CodingPythonSim = (() => {
  const SVG_NS = "http://www.w3.org/2000/svg";

  function tokenizeExpr(src) {
    const tokens = [];
    let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (ch === " " || ch === "\t") {
        i++;
        continue;
      }
      if (ch === "#") break;
      if (ch === '"' || ch === "'") {
        const quote = ch;
        let j = i + 1;
        let val = "";
        while (j < src.length && src[j] !== quote) {
          if (src[j] === "\\" && j + 1 < src.length) {
            j++;
            val += src[j] === "n" ? "\n" : src[j];
          } else {
            val += src[j];
          }
          j++;
        }
        if (j >= src.length) throw new Error("Unclosed string quote");
        tokens.push({ t: "str", v: val });
        i = j + 1;
        continue;
      }
      if (/[0-9]/.test(ch) || (ch === "." && /[0-9]/.test(src[i + 1] || ""))) {
        let j = i;
        while (j < src.length && /[0-9.]/.test(src[j])) j++;
        tokens.push({ t: "num", v: Number(src.slice(i, j)) });
        i = j;
        continue;
      }
      const two = src.slice(i, i + 2);
      if (["==", "!=", "<=", ">=", "//", "**", "+=", "-=", "*="].includes(two)) {
        tokens.push({ t: "op", v: two });
        i += 2;
        continue;
      }
      if ("+-*/%<>()[]{},:=".includes(ch)) {
        tokens.push({ t: ch === "=" ? "op" : "punc", v: ch });
        i++;
        continue;
      }
      if (ch === ".") {
        tokens.push({ t: "punc", v: "." });
        i++;
        continue;
      }
      if (/[A-Za-z_]/.test(ch)) {
        let j = i;
        while (j < src.length && /[A-Za-z0-9_]/.test(src[j])) j++;
        const word = src.slice(i, j);
        tokens.push({ t: "id", v: word });
        i = j;
        continue;
      }
      throw new Error(`Unexpected symbol '${ch}'`);
    }
    return tokens;
  }

  function parseExprTokens(tokens) {
    let pos = 0;
    const peek = (off = 0) => tokens[pos + off];
    const eat = () => tokens[pos++];

    function matchOp(...ops) {
      const tok = peek();
      if (!tok) return null;
      if ((tok.t === "op" || tok.t === "punc" || tok.t === "id") && ops.includes(tok.v)) {
        pos++;
        return tok.v;
      }
      return null;
    }

    function parseTernary() {
      let node = parseOr();
      if (peek()?.t === "id" && peek().v === "if") {
        eat();
        const test = parseOr();
        if (!(peek()?.t === "id" && peek().v === "else")) {
          throw new Error("Expected 'else' in conditional expression");
        }
        eat();
        const alt = parseTernary();
        return { kind: "ternary", test, cons: node, alt };
      }
      return node;
    }

    function parseOr() {
      let node = parseAnd();
      while (matchOp("or")) {
        node = { kind: "bin", op: "or", left: node, right: parseAnd() };
      }
      return node;
    }

    function parseAnd() {
      let node = parseNot();
      while (matchOp("and")) {
        node = { kind: "bin", op: "and", left: node, right: parseNot() };
      }
      return node;
    }

    function parseNot() {
      if (peek()?.t === "id" && peek().v === "not") {
        eat();
        return { kind: "unary", op: "not", arg: parseNot() };
      }
      return parseCmp();
    }

    function parseCmp() {
      let node = parseAdd();
      while (true) {
        if (peek()?.t === "id" && peek().v === "not" && peek(1)?.t === "id" && peek(1).v === "in") {
          eat();
          eat();
          node = { kind: "bin", op: "not in", left: node, right: parseAdd() };
        } else if (peek()?.t === "id" && peek().v === "in") {
          eat();
          node = { kind: "bin", op: "in", left: node, right: parseAdd() };
        } else {
          const op = matchOp("==", "!=", "<", "<=", ">", ">=");
          if (!op) break;
          node = { kind: "bin", op, left: node, right: parseAdd() };
        }
      }
      return node;
    }

    function parseAdd() {
      let node = parseMul();
      while (true) {
        const op = matchOp("+", "-");
        if (!op) break;
        node = { kind: "bin", op, left: node, right: parseMul() };
      }
      return node;
    }

    function parseMul() {
      let node = parseUnary();
      while (true) {
        const op = matchOp("*", "/", "//", "%");
        if (!op) break;
        node = { kind: "bin", op, left: node, right: parseUnary() };
      }
      return node;
    }

    function parseUnary() {
      const op = matchOp("-", "+");
      if (op) return { kind: "unary", op, arg: parseUnary() };
      return parsePow();
    }

    function parsePow() {
      const base = parsePostfix();
      if (matchOp("**")) {
        return { kind: "bin", op: "**", left: base, right: parseUnary() };
      }
      return base;
    }

    function parsePostfix() {
      let node = parsePrimary();
      while (true) {
        if (matchOp("(")) {
          const args = [];
          if (!matchOp(")")) {
            do {
              args.push(parseTernary());
            } while (matchOp(","));
            if (!matchOp(")")) throw new Error("Missing ')'");
          }
          node = { kind: "call", callee: node, args };
        } else if (matchOp("[")) {
          let start = null;
          let end = null;
          let isSlice = false;
          if (matchOp(":")) {
            isSlice = true;
            if (!matchOp("]")) {
              end = parseTernary();
              if (!matchOp("]")) throw new Error("Missing ']'");
            }
          } else {
            start = parseTernary();
            if (matchOp(":")) {
              isSlice = true;
              if (!matchOp("]")) {
                end = parseTernary();
                if (!matchOp("]")) throw new Error("Missing ']'");
              }
            } else if (!matchOp("]")) {
              throw new Error("Missing ']'");
            }
          }
          node = isSlice
            ? { kind: "slice", target: node, start, end }
            : { kind: "index", target: node, index: start };
        } else if (matchOp(".")) {
          const prop = eat();
          if (!prop || prop.t !== "id") throw new Error("Expected method name after '.'");
          node = { kind: "attr", target: node, name: prop.v };
        } else {
          break;
        }
      }
      return node;
    }

    function parsePrimary() {
      const tok = peek();
      if (!tok) throw new Error("Unexpected end of expression");
      if (tok.t === "num" || tok.t === "str") {
        eat();
        return { kind: "lit", val: tok.v };
      }
      if (tok.t === "id") {
        eat();
        if (tok.v === "True") return { kind: "lit", val: true };
        if (tok.v === "False") return { kind: "lit", val: false };
        if (tok.v === "None") return { kind: "lit", val: null };
        return { kind: "var", name: tok.v };
      }
      if (matchOp("(")) {
        if (matchOp(")")) return { kind: "list", items: [] };
        const first = parseTernary();
        if (matchOp(",")) {
          const items = [first];
          if (!matchOp(")")) {
            do {
              items.push(parseTernary());
            } while (matchOp(","));
            if (!matchOp(")")) throw new Error("Missing ')'");
          }
          return { kind: "list", items };
        }
        if (!matchOp(")")) throw new Error("Missing ')'");
        return first;
      }
      if (matchOp("[")) {
        if (matchOp("]")) return { kind: "list", items: [] };
        const first = parseTernary();
        if (peek()?.t === "id" && peek().v === "for") {
          eat();
          const varTok = eat();
          if (!varTok || varTok.t !== "id") throw new Error("Expected loop variable in comprehension");
          if (!(peek()?.t === "id" && peek().v === "in")) throw new Error("Expected 'in' in comprehension");
          eat();
          const iter = parseOr();
          let cond = null;
          if (peek()?.t === "id" && peek().v === "if") {
            eat();
            cond = parseOr();
          }
          if (!matchOp("]")) throw new Error("Missing ']'");
          return { kind: "comp", expr: first, varName: varTok.v, iter, cond };
        }
        const items = [first];
        while (matchOp(",")) {
          if (peek()?.v === "]") break;
          items.push(parseTernary());
        }
        if (!matchOp("]")) throw new Error("Missing ']'");
        return { kind: "list", items };
      }
      throw new Error(`Unexpected token '${tok.v}'`);
    }

    const expr = parseTernary();
    if (pos < tokens.length) throw new Error(`Unexpected '${tokens[pos].v}'`);
    return expr;
  }

  function parseExprString(str) {
    const tokens = tokenizeExpr(str);
    if (!tokens.length) throw new Error("Empty expression");
    return parseExprTokens(tokens);
  }

  function splitTopLevelCommas(str) {
    const parts = [];
    let depth = 0;
    let quote = null;
    let start = 0;
    for (let i = 0; i < str.length; i++) {
      const ch = str[i];
      if (quote) {
        if (ch === "\\" && i + 1 < str.length) i++;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === "(" || ch === "[" || ch === "{") depth++;
      else if (ch === ")" || ch === "]" || ch === "}") depth--;
      else if (ch === "," && depth === 0) {
        parts.push(str.slice(start, i).trim());
        start = i + 1;
      }
    }
    const tail = str.slice(start).trim();
    if (tail) parts.push(tail);
    return parts;
  }

  function findAssignOp(line) {
    let depth = 0;
    let quote = null;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (quote) {
        if (ch === "\\" && i + 1 < line.length) i++;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") quote = ch;
      else if (ch === "(" || ch === "[" || ch === "{") depth++;
      else if (ch === ")" || ch === "]" || ch === "}") depth--;
      else if (depth === 0) {
        const two = line.slice(i, i + 2);
        if (["+=", "-=", "*="].includes(two)) return { idx: i, op: two };
        if (ch === "=" && line[i + 1] !== "=" && !"<>=!".includes(line[i - 1] || "")) {
          return { idx: i, op: "=" };
        }
      }
    }
    return null;
  }

  function parseProgram(source) {
    const rawLines = String(source || "").replace(/\r\n/g, "\n").split("\n");
    const lines = [];
    for (let i = 0; i < rawLines.length; i++) {
      const raw = rawLines[i];
      const stripped = raw.replace(/#.*$/, "");
      if (!stripped.trim()) continue;
      const indent = raw.match(/^(\s*)/)[1].replace(/\t/g, "    ").length;
      lines.push({ lineNo: i + 1, indent, text: stripped.trim() });
    }

    let idx = 0;
    function parseBlock(minIndent) {
      const stmts = [];
      while (idx < lines.length && lines[idx].indent >= minIndent) {
        const cur = lines[idx];
        if (cur.indent > minIndent && stmts.length === 0) {
          // Accept indented top block gracefully
          minIndent = cur.indent;
        }
        const t = cur.text;

        if (t.startsWith("def ") && t.endsWith(":")) {
          const m = t.slice(4, -1).trim().match(/^([A-Za-z_][A-Za-z0-9_]*)\(([^)]*)\)$/);
          if (!m) throw new Error(`Line ${cur.lineNo}: Invalid def syntax`);
          const params = m[2]
            .split(",")
            .map((p) => p.trim())
            .filter(Boolean);
          idx++;
          const body = idx < lines.length && lines[idx].indent > cur.indent ? parseBlock(lines[idx].indent) : [];
          stmts.push({ type: "def", line: cur.lineNo, name: m[1], params, body });
          continue;
        }

        if (t.startsWith("if ") && t.endsWith(":")) {
          const branches = [{ test: parseExprString(t.slice(3, -1)), body: null, line: cur.lineNo }];
          idx++;
          branches[0].body = idx < lines.length && lines[idx].indent > cur.indent ? parseBlock(lines[idx].indent) : [];
          while (idx < lines.length && lines[idx].indent === cur.indent) {
            const nt = lines[idx].text;
            if (nt.startsWith("elif ") && nt.endsWith(":")) {
              const br = { test: parseExprString(nt.slice(5, -1)), body: null, line: lines[idx].lineNo };
              idx++;
              br.body = idx < lines.length && lines[idx].indent > cur.indent ? parseBlock(lines[idx].indent) : [];
              branches.push(br);
            } else if (nt === "else:") {
              const br = { test: null, body: null, line: lines[idx].lineNo };
              idx++;
              br.body = idx < lines.length && lines[idx].indent > cur.indent ? parseBlock(lines[idx].indent) : [];
              branches.push(br);
              break;
            } else {
              break;
            }
          }
          stmts.push({ type: "if", line: cur.lineNo, branches });
          continue;
        }

        if (t.startsWith("for ") && t.endsWith(":")) {
          const m = t.slice(4, -1).match(/^([A-Za-z_][A-Za-z0-9_]*)\s+in\s+(.+)$/);
          if (!m) throw new Error(`Line ${cur.lineNo}: Invalid for loop`);
          const iter = parseExprString(m[2]);
          idx++;
          const body = idx < lines.length && lines[idx].indent > cur.indent ? parseBlock(lines[idx].indent) : [];
          stmts.push({ type: "for", line: cur.lineNo, varName: m[1], iter, body });
          continue;
        }

        if (t.startsWith("while ") && t.endsWith(":")) {
          const test = parseExprString(t.slice(6, -1));
          idx++;
          const body = idx < lines.length && lines[idx].indent > cur.indent ? parseBlock(lines[idx].indent) : [];
          stmts.push({ type: "while", line: cur.lineNo, test, body });
          continue;
        }

        if (t === "pass") {
          idx++;
          stmts.push({ type: "pass", line: cur.lineNo });
          continue;
        }
        if (t === "break") {
          idx++;
          stmts.push({ type: "break", line: cur.lineNo });
          continue;
        }
        if (t === "continue") {
          idx++;
          stmts.push({ type: "continue", line: cur.lineNo });
          continue;
        }
        if (t === "return" || t.startsWith("return ")) {
          const expr = t.length > 6 ? parseExprString(t.slice(7).trim()) : { kind: "lit", val: null };
          idx++;
          stmts.push({ type: "return", line: cur.lineNo, expr });
          continue;
        }

        const assign = findAssignOp(t);
        if (assign) {
          const lhs = t.slice(0, assign.idx).trim();
          const rhs = t.slice(assign.idx + assign.op.length).trim();
          const rhsParts = splitTopLevelCommas(rhs);
          const rhsAst =
            rhsParts.length > 1
              ? { kind: "list", items: rhsParts.map((p) => parseExprString(p)) }
              : parseExprString(rhs);
          idx++;
          stmts.push({
            type: "assign",
            line: cur.lineNo,
            op: assign.op,
            targets: splitTopLevelCommas(lhs).map((p) => parseExprString(p)),
            value: rhsAst,
          });
          continue;
        }

        idx++;
        stmts.push({ type: "expr", line: cur.lineNo, expr: parseExprString(t) });
      }
      return stmts;
    }

    return parseBlock(lines[0]?.indent ?? 0);
  }

  function cloneVal(v) {
    if (Array.isArray(v)) return v.map(cloneVal);
    return v;
  }

  function formatVal(v) {
    if (v === null || v === undefined) return "None";
    if (v === true) return "True";
    if (v === false) return "False";
    if (typeof v === "string") return v;
    if (v && v.__pyFn) return `<fn ${v.name}>`;
    if (Array.isArray(v)) return "[" + v.map((x) => (typeof x === "string" ? `'${x}'` : formatVal(x))).join(", ") + "]";
    return String(v);
  }

  function truthy(v) {
    if (Array.isArray(v)) return v.length > 0;
    return Boolean(v);
  }

  function executePython(source, ex = {}) {
    const ast = parseProgram(source);
    const cols = ex.cols || 5;
    const rows = ex.rows || 5;
    const turtleMode = Boolean(ex.turtle);
    const world = {
      cols,
      rows,
      turtleMode,
      x: turtleMode ? 180 : ex.start?.[0] ?? 0,
      y: turtleMode ? 150 : ex.start?.[1] ?? 2,
      dir: ex.startDir ?? 0,
      angleDeg: ex.startAngle ?? 0,
      walls: new Set((ex.walls || []).map(([wx, wy]) => `${wx},${wy}`)),
      gems: new Set((ex.gems || []).map(([gx, gy]) => `${gx},${gy}`)),
      collected: new Set(),
      goal: ex.goal ? [...ex.goal] : null,
      trail: [{ x: turtleMode ? 180 : ex.start?.[0] ?? 0, y: turtleMode ? 150 : ex.start?.[1] ?? 2 }],
      bumped: false,
      steps: 0,
    };

    const DIRS = [
      { dx: 1, dy: 0 },
      { dx: 0, dy: 1 },
      { dx: -1, dy: 0 },
      { dx: 0, dy: -1 },
    ];

    const globals = Object.create(null);
    if (ex.initVars) {
      for (const [k, v] of Object.entries(ex.initVars)) globals[k] = cloneVal(v);
    }
    const functions = Object.create(null);
    const prints = [];
    const callStack = [];
    const frames = [];
    let steps = 0;
    const MAX_STEPS = 380;

    function snap(line, env) {
      const vars = {};
      for (const [k, v] of Object.entries(globals)) {
        if (k !== "__parent" && typeof v !== "function") vars[k] = cloneVal(v);
      }
      if (env && env !== globals) {
        for (const [k, v] of Object.entries(env)) {
          if (k !== "__parent" && typeof v !== "function") vars[k] = cloneVal(v);
        }
      }
      frames.push({
        line,
        vars,
        prints: prints.slice(),
        stack: callStack.slice(),
        world: {
          x: world.x,
          y: world.y,
          dir: world.dir,
          angleDeg: world.angleDeg,
          collected: new Set(world.collected),
          trail: world.trail.map((p) => ({ ...p })),
          bumped: world.bumped,
          steps: world.steps,
        },
      });
    }

    function checkGemAt(x, y) {
      const key = `${x},${y}`;
      if (world.gems.has(key)) world.collected.add(key);
    }

    const builtins = {
      range: (...args) => {
        let start = 0;
        let stop = 0;
        let step = 1;
        if (args.length === 1) stop = Math.trunc(Number(args[0]) || 0);
        else if (args.length >= 2) {
          start = Math.trunc(Number(args[0]) || 0);
          stop = Math.trunc(Number(args[1]) || 0);
          if (args[2] !== undefined) step = Math.trunc(Number(args[2]) || 1);
        }
        if (step === 0) throw new Error("range() step cannot be zero");
        const out = [];
        for (let k = start; step > 0 ? k < stop : k > stop; k += step) {
          out.push(k);
          if (out.length > 200) break;
        }
        return out;
      },
      len: (x) => (x && typeof x.length === "number" ? x.length : 0),
      abs: (x) => Math.abs(Number(x)),
      min: (...a) => (a.length === 1 && Array.isArray(a[0]) ? Math.min(...a[0]) : Math.min(...a)),
      max: (...a) => (a.length === 1 && Array.isArray(a[0]) ? Math.max(...a[0]) : Math.max(...a)),
      sum: (a) => (Array.isArray(a) ? a.reduce((s, v) => s + Number(v), 0) : 0),
      int: (x) => Math.trunc(Number(x)),
      float: (x) => Number(x),
      str: (x) => formatVal(x),
      bool: (x) => truthy(x),
      list: (x) => (Array.isArray(x) ? x.slice() : []),
      sorted: (a) => (Array.isArray(a) ? a.slice().sort((x, y) => (x < y ? -1 : x > y ? 1 : 0)) : []),
      enumerate: (a) => (Array.isArray(a) ? a.map((v, i) => [i, v]) : []),
      zip: (a, b) => {
        if (!Array.isArray(a) || !Array.isArray(b)) return [];
        const len = Math.min(a.length, b.length);
        const out = [];
        for (let i = 0; i < len; i++) out.push([a[i], b[i]]);
        return out;
      },
      print: (...args) => {
        prints.push(args.map(formatVal).join(" "));
        return null;
      },
      move: (n = 1) => {
        const count = Math.max(1, Math.min(12, Math.trunc(Number(n) || 1)));
        if (world.turtleMode) {
          const rad = (world.angleDeg * Math.PI) / 180;
          world.x = Number((world.x + Math.cos(rad) * count * 38).toFixed(2));
          world.y = Number((world.y + Math.sin(rad) * count * 38).toFixed(2));
          world.trail.push({ x: world.x, y: world.y });
          world.steps += count;
          return null;
        }
        const d = DIRS[((world.dir % 4) + 4) % 4];
        for (let k = 0; k < count; k++) {
          const nx = world.x + d.dx;
          const ny = world.y + d.dy;
          if (nx < 0 || nx >= world.cols || ny < 0 || ny >= world.rows || world.walls.has(`${nx},${ny}`)) {
            world.bumped = true;
            break;
          }
          world.x = nx;
          world.y = ny;
          world.trail.push({ x: nx, y: ny });
          world.steps++;
          checkGemAt(nx, ny);
        }
        return null;
      },
      forward: (px = 45) => {
        const dist = Number(px) || 45;
        if (world.turtleMode) {
          const rad = (world.angleDeg * Math.PI) / 180;
          world.x = Number((world.x + Math.cos(rad) * dist).toFixed(2));
          world.y = Number((world.y + Math.sin(rad) * dist).toFixed(2));
          world.trail.push({ x: world.x, y: world.y });
          world.steps++;
        } else {
          builtins.move(1);
        }
        return null;
      },
      turn_right: () => {
        world.dir = (world.dir + 1) % 4;
        world.angleDeg = (world.angleDeg + 90) % 360;
        world.steps++;
        return null;
      },
      turn_left: () => {
        world.dir = (world.dir + 3) % 4;
        world.angleDeg = (world.angleDeg + 270) % 360;
        world.steps++;
        return null;
      },
      right: (deg = 90) => {
        world.angleDeg = (world.angleDeg + (Number(deg) || 90)) % 360;
        if (deg === 90) world.dir = (world.dir + 1) % 4;
        world.steps++;
        return null;
      },
      left: (deg = 90) => {
        world.angleDeg = (world.angleDeg - (Number(deg) || 90) + 360) % 360;
        if (deg === 90) world.dir = (world.dir + 3) % 4;
        world.steps++;
        return null;
      },
      jump: () => {
        const d = DIRS[((world.dir % 4) + 4) % 4];
        const nx = world.x + d.dx * 2;
        const ny = world.y + d.dy * 2;
        if (nx < 0 || nx >= world.cols || ny < 0 || ny >= world.rows || world.walls.has(`${nx},${ny}`)) {
          world.bumped = true;
        } else {
          world.x = nx;
          world.y = ny;
          world.trail.push({ x: nx, y: ny });
          world.steps++;
          checkGemAt(nx, ny);
        }
        return null;
      },
      collect: () => {
        checkGemAt(world.x, world.y);
        return world.collected.size;
      },
      has_gem: () => {
        const key = `${world.x},${world.y}`;
        const d = DIRS[((world.dir % 4) + 4) % 4];
        const ahead = `${world.x + d.dx},${world.y + d.dy}`;
        return (world.gems.has(key) && !world.collected.has(key)) || (world.gems.has(ahead) && !world.collected.has(ahead));
      },
      is_clear: () => {
        const d = DIRS[((world.dir % 4) + 4) % 4];
        const nx = world.x + d.dx;
        const ny = world.y + d.dy;
        return nx >= 0 && nx < world.cols && ny >= 0 && ny < world.rows && !world.walls.has(`${nx},${ny}`);
      },
    };

    function evalExpr(node, env) {
      switch (node.kind) {
        case "lit":
          return node.val;
        case "var": {
          let cur = env;
          while (cur) {
            if (Object.prototype.hasOwnProperty.call(cur, node.name)) return cur[node.name];
            cur = cur.__parent || null;
          }
          if (node.name in globals) return globals[node.name];
          if (node.name in builtins) return builtins[node.name];
          if (node.name in functions) return functions[node.name];
          throw new Error(`Name '${node.name}' is not defined`);
        }
        case "list":
          return node.items.map((it) => evalExpr(it, env));
        case "comp": {
          const seq = evalExpr(node.iter, env);
          if (!Array.isArray(seq)) throw new Error("Comprehension requires an iterable");
          const out = [];
          const scope = Object.create(env);
          for (const item of seq) {
            scope[node.varName] = item;
            if (!node.cond || truthy(evalExpr(node.cond, scope))) {
              out.push(evalExpr(node.expr, scope));
            }
          }
          return out;
        }
        case "unary": {
          const v = evalExpr(node.arg, env);
          if (node.op === "not") return !truthy(v);
          if (node.op === "-") return -Number(v);
          return +Number(v);
        }
        case "bin": {
          if (node.op === "and") {
            const l = evalExpr(node.left, env);
            return truthy(l) ? evalExpr(node.right, env) : l;
          }
          if (node.op === "or") {
            const l = evalExpr(node.left, env);
            return truthy(l) ? l : evalExpr(node.right, env);
          }
          const l = evalExpr(node.left, env);
          const r = evalExpr(node.right, env);
          switch (node.op) {
            case "+":
              return Array.isArray(l) && Array.isArray(r) ? [...l, ...r] : l + r;
            case "-":
              return l - r;
            case "*":
              return typeof l === "string" && typeof r === "number" ? l.repeat(Math.max(0, r)) : l * r;
            case "/":
              if (r === 0) throw new Error("Division by zero");
              return l / r;
            case "//":
              if (r === 0) throw new Error("Division by zero");
              return Math.floor(l / r);
            case "%":
              if (r === 0) throw new Error("Modulo by zero");
              return ((l % r) + r) % r;
            case "**":
              return l ** r;
            case "==":
              return Array.isArray(l) && Array.isArray(r) ? JSON.stringify(l) === JSON.stringify(r) : l === r;
            case "!=":
              return Array.isArray(l) && Array.isArray(r) ? JSON.stringify(l) !== JSON.stringify(r) : l !== r;
            case "<":
              return l < r;
            case "<=":
              return l <= r;
            case ">":
              return l > r;
            case ">=":
              return l >= r;
            case "in":
              return Array.isArray(r) ? r.includes(l) : String(r).includes(String(l));
            case "not in":
              return Array.isArray(r) ? !r.includes(l) : !String(r).includes(String(l));
          }
          return null;
        }
        case "ternary":
          return truthy(evalExpr(node.test, env)) ? evalExpr(node.cons, env) : evalExpr(node.alt, env);
        case "index": {
          const tgt = evalExpr(node.target, env);
          let idx = Math.trunc(Number(evalExpr(node.index, env)));
          if (idx < 0) idx += tgt.length;
          return tgt[idx];
        }
        case "slice": {
          const tgt = evalExpr(node.target, env);
          const s = node.start ? Math.trunc(Number(evalExpr(node.start, env))) : 0;
          const e = node.end ? Math.trunc(Number(evalExpr(node.end, env))) : undefined;
          return tgt.slice(s, e);
        }
        case "attr": {
          const tgt = evalExpr(node.target, env);
          return { __boundTarget: tgt, __method: node.name };
        }
        case "call": {
          if (node.callee.kind === "attr") {
            const tgt = evalExpr(node.callee.target, env);
            const args = node.args.map((a) => evalExpr(a, env));
            const m = node.callee.name;
            if (Array.isArray(tgt)) {
              if (m === "append") {
                tgt.push(args[0]);
                return null;
              }
              if (m === "pop") return tgt.pop();
            }
            if (typeof tgt === "string") {
              if (m === "upper") return tgt.toUpperCase();
              if (m === "lower") return tgt.toLowerCase();
              if (m === "strip") return tgt.trim();
            }
            throw new Error(`Unknown method .${m}()`);
          }
          const fn = evalExpr(node.callee, env);
          const args = node.args.map((a) => evalExpr(a, env));
          if (typeof fn === "function") return fn(...args);
          if (fn && fn.__pyFn) {
            if (callStack.length >= 25) throw new Error("Recursion depth limit reached");
            const localEnv = Object.create(null);
            Object.defineProperty(localEnv, "__parent", { value: fn.parentEnv || globals, enumerable: false });
            fn.params.forEach((p, i) => {
              localEnv[p] = args[i] !== undefined ? args[i] : null;
            });
            callStack.push(`${fn.name}(${args.map(formatVal).join(", ")})`);
            const res = execBlock(fn.body, localEnv);
            callStack.pop();
            return res && res.kind === "return" ? res.val : null;
          }
          throw new Error("Object is not callable");
        }
      }
      return null;
    }

    function assignTarget(target, val, env) {
      if (target.kind === "var") {
        env[target.name] = val;
      } else if (target.kind === "index") {
        const tgt = evalExpr(target.target, env);
        let idx = Math.trunc(Number(evalExpr(target.index, env)));
        if (idx < 0) idx += tgt.length;
        tgt[idx] = val;
      }
    }

    function execBlock(stmts, env) {
      for (const st of stmts) {
        if (++steps > MAX_STEPS) throw new Error("Stopped at 380 steps (loop limit)");
        if (st.type === "def") {
          const fnObj = { __pyFn: true, name: st.name, params: st.params, body: st.body, parentEnv: env };
          env[st.name] = fnObj;
          if (env === globals) functions[st.name] = fnObj;
          snap(st.line, env);
        } else if (st.type === "pass") {
          snap(st.line, env);
        } else if (st.type === "break") {
          snap(st.line, env);
          return { kind: "break" };
        } else if (st.type === "continue") {
          snap(st.line, env);
          return { kind: "continue" };
        } else if (st.type === "return") {
          const val = evalExpr(st.expr, env);
          snap(st.line, env);
          return { kind: "return", val };
        } else if (st.type === "assign") {
          const rhsVal = evalExpr(st.value, env);
          if (st.op === "=" && st.targets.length > 1 && Array.isArray(rhsVal)) {
            st.targets.forEach((t, i) => assignTarget(t, rhsVal[i], env));
          } else if (st.op === "=") {
            assignTarget(st.targets[0], rhsVal, env);
          } else {
            const cur = evalExpr(st.targets[0], env);
            const next = st.op === "+=" ? cur + rhsVal : st.op === "-=" ? cur - rhsVal : cur * rhsVal;
            assignTarget(st.targets[0], next, env);
          }
          snap(st.line, env);
        } else if (st.type === "expr") {
          evalExpr(st.expr, env);
          snap(st.line, env);
        } else if (st.type === "if") {
          snap(st.line, env);
          for (const br of st.branches) {
            if (br.test === null || truthy(evalExpr(br.test, env))) {
              const sig = execBlock(br.body, env);
              if (sig) return sig;
              break;
            }
          }
        } else if (st.type === "for") {
          const seq = evalExpr(st.iter, env);
          if (!Array.isArray(seq)) throw new Error(`Line ${st.line}: for loop needs a list or range`);
          for (const item of seq) {
            env[st.varName] = item;
            snap(st.line, env);
            const sig = execBlock(st.body, env);
            if (sig?.kind === "break") break;
            if (sig?.kind === "return") return sig;
          }
        } else if (st.type === "while") {
          let guard = 0;
          while (truthy(evalExpr(st.test, env))) {
            if (++guard > 140) throw new Error("Stopped while loop after 140 cycles");
            snap(st.line, env);
            const sig = execBlock(st.body, env);
            if (sig?.kind === "break") break;
            if (sig?.kind === "return") return sig;
          }
        }
      }
      return null;
    }

    execBlock(ast, globals);
    return { frames, globals, prints, world };
  }

  function mount(ctx, makeExerciseSpec) {
    const E = ctx.E;
    let exIdx = ctx.exerciseIndex || 0;
    let currentEx = null;
    let codeText = "";
    let editorMode = "chips"; // "chips" or "code"
    let trace = [];
    let ptr = -1;
    let animTimer = null;
    let errorMsg = "";
    let speedMult = 1;

    const initialEx = ctx.exercises(makeExerciseSpec, {
      onSelect: (idx, item) => {
        stopAnim();
        loadExercise(idx, item);
      },
    });

    function stopAnim() {
      if (animTimer) {
        clearInterval(animTimer);
        animTimer = null;
      }
    }
    ctx.onCleanup(stopAnim);

    const shell = E("div", { class: "bc-stage-shell" });
    const visualPane = E("div", { class: "bc-visual-pane" });
    const editorPane = E("div", { class: "bc-editor-pane" });

    const stageTitle = E("span", { class: "bc-pane-title", text: "🐍 Python Stage" });
    const goalPill = E("span", { class: "bc-goal-pill", text: "Goal" });
    const visualHead = E("div", { class: "bc-pane-head" }, [stageTitle, goalPill]);

    const svgFrame = E("div", { class: "bc-svg-frame" });
    const svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 360 300");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Python execution visualizer");
    svg.classList.add("bc-stage-svg", "stem-svg");
    svgFrame.append(svg);

    const varsBar = E("div", { class: "bc-vars-bar" });
    const printBubble = E("div", { class: "bc-print-bubble", text: "print() output appears here" });
    visualPane.append(visualHead, svgFrame, varsBar, printBubble);

    const editorTitle = E("span", { class: "bc-pane-title", text: "⌨️ Python" });
    const chipsBtn = E("button", {
      type: "button",
      class: "bc-mini-btn is-active",
      text: "🧩 Chips",
      onclick: () => switchEditorMode("chips"),
    });
    const codeBtn = E("button", {
      type: "button",
      class: "bc-mini-btn",
      text: "⌨️ Code",
      onclick: () => switchEditorMode("code"),
    });
    const modeGroup = E("div", { class: "bc-py-mode-bar" }, [chipsBtn, codeBtn]);
    const editorHead = E("div", { class: "bc-pane-head" }, [editorTitle, modeGroup]);

    const chipsPalette = E("div", { class: "bc-palette" });
    const linesView = E("div", { class: "bc-py-lines", "aria-label": "Python code lines" });
    const textarea = E("textarea", {
      class: "bc-py-textarea",
      spellcheck: "false",
      "aria-label": "Python code editor",
      hidden: true,
    });
    textarea.addEventListener("input", () => {
      codeText = textarea.value;
      trace = [];
      ptr = -1;
      errorMsg = "";
    });

    editorPane.append(editorHead, chipsPalette, linesView, textarea);
    shell.append(visualPane, editorPane);
    ctx.stage.append(shell);

    function switchEditorMode(m) {
      editorMode = m;
      chipsBtn.classList.toggle("is-active", m === "chips");
      codeBtn.classList.toggle("is-active", m === "code");
      const isCode = m === "code";
      chipsPalette.hidden = isCode;
      linesView.hidden = isCode;
      textarea.hidden = !isCode;
      if (!isCode) {
        codeText = textarea.value;
        renderLines();
      } else {
        textarea.value = codeText;
      }
    }

    function activeFrame() {
      if (ptr >= 0 && ptr < trace.length) return trace[ptr];
      return null;
    }

    function renderLines() {
      const f = activeFrame();
      const activeLn = f ? f.line : -1;
      const split = codeText.replace(/\r\n/g, "\n").split("\n");
      linesView.replaceChildren(
        ...split.map((ln, idx) =>
          E("div", { class: "bc-py-line" + (idx + 1 === activeLn ? " is-active" : "") }, [
            E("span", { class: "bc-py-ln", text: String(idx + 1) }),
            E("span", { text: ln || " " }),
          ]),
        ),
      );
    }

    function renderStageSvg() {
      svg.replaceChildren();
      const f = activeFrame();
      const mode = currentEx?.stageMode || "vars";

      if (mode === "grid") {
        const cols = currentEx.cols || 5;
        const rows = currentEx.rows || 5;
        const wState = f?.world || {
          x: currentEx.start?.[0] ?? 0,
          y: currentEx.start?.[1] ?? 2,
          dir: currentEx.startDir ?? 0,
          collected: new Set(),
          trail: [{ x: currentEx.start?.[0] ?? 0, y: currentEx.start?.[1] ?? 2 }],
        };
        const walls = new Set((currentEx.walls || []).map(([x, y]) => `${x},${y}`));
        const gems = new Set((currentEx.gems || []).map(([x, y]) => `${x},${y}`));
        const cellSize = Math.floor(Math.min(320 / cols, 268 / rows));
        const ox = Math.floor((360 - cellSize * cols) / 2);
        const oy = Math.floor((300 - cellSize * rows) / 2);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const x = ox + c * cellSize;
            const y = oy + r * cellSize;
            const key = `${c},${r}`;
            const isWall = walls.has(key);
            const isGoal = currentEx.goal && currentEx.goal[0] === c && currentEx.goal[1] === r;
            const hasGem = gems.has(key) && !wState.collected.has(key);
            const cellG = ctx.shape(svg, "g", {
              class: "bc-clickable",
              role: "button",
              tabindex: "0",
              "aria-label": `Python grid cell ${c + 1},${r + 1}`,
            });
            ctx.shape(cellG, "rect", {
              x: x + 2,
              y: y + 2,
              width: cellSize - 4,
              height: cellSize - 4,
              rx: 9,
              fill: isWall ? "#475569" : isGoal ? "var(--bc-sense-soft)" : (r + c) % 2 === 0 ? "var(--bc-card)" : "var(--bc-panel)",
              stroke: isGoal ? "var(--bc-sense)" : "var(--bc-line)",
              "stroke-width": isGoal ? 2.2 : 1.2,
            });
            if (isWall) ctx.shape(cellG, "text", { x: x + cellSize / 2, y: y + cellSize / 2 + 7, "text-anchor": "middle", "font-size": 22, fill: "#ffffff" }, "🧱");
            else if (isGoal && !(wState.x === c && wState.y === r)) ctx.shape(cellG, "text", { x: x + cellSize / 2, y: y + cellSize / 2 + 7, "text-anchor": "middle", "font-size": 22, fill: "var(--bc-sense-ink)" }, "🏁");
            if (hasGem) ctx.shape(cellG, "text", { x: x + cellSize / 2, y: y + cellSize / 2 + 7, "text-anchor": "middle", "font-size": 21, fill: "var(--bc-look-ink)" }, "💎");
            cellG.addEventListener("click", () => runAll());
          }
        }
        const arrows = ["→", "↓", "←", "↑"];
        const sx = ox + wState.x * cellSize + cellSize / 2;
        const sy = oy + wState.y * cellSize + cellSize / 2;
        const snakeG = ctx.shape(svg, "g", { "pointer-events": "none" });
        ctx.shape(snakeG, "circle", { cx: sx, cy: sy, r: Math.min(20, cellSize * 0.36), fill: "var(--bc-ctrl-soft)", stroke: "var(--bc-ctrl)", "stroke-width": 2.2 });
        ctx.shape(snakeG, "text", { x: sx, y: sy + 7, "text-anchor": "middle", "font-size": 22, fill: "var(--bc-ink)" }, "🐍");
        ctx.shape(snakeG, "text", { x: sx + cellSize * 0.28, y: sy - cellSize * 0.2, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--bc-ink)" }, arrows[wState.dir % 4]);
        return;
      }

      if (mode === "turtle") {
        ctx.shape(svg, "rect", { x: 6, y: 6, width: 348, height: 288, rx: 14, fill: "var(--bc-card)", stroke: "var(--bc-line)" });
        const trail = f?.world?.trail || [{ x: 180, y: 150 }];
        if (trail.length >= 2) {
          ctx.shape(svg, "polyline", {
            points: trail.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "),
            fill: "none",
            stroke: "var(--bc-motion)",
            "stroke-width": 3.5,
            "stroke-linecap": "round",
            "stroke-linejoin": "round",
          });
        }
        const last = trail[trail.length - 1] || { x: 180, y: 150 };
        const g = ctx.shape(svg, "g", { class: "bc-clickable", role: "button", tabindex: "0", "aria-label": "Run Python turtle" });
        ctx.shape(g, "circle", { cx: Math.max(20, Math.min(340, last.x)), cy: Math.max(20, Math.min(280, last.y)), r: 16, fill: "var(--bc-sense-soft)", stroke: "var(--bc-sense)", "stroke-width": 2 });
        ctx.shape(g, "text", { x: Math.max(20, Math.min(340, last.x)), y: Math.max(26, Math.min(286, last.y + 6)), "text-anchor": "middle", "font-size": 18, fill: "var(--bc-ink)" }, "🐢");
        g.addEventListener("click", () => runAll());
        return;
      }

      // Data / Variables / Array / Recursion visualizer
      ctx.shape(svg, "rect", { x: 6, y: 6, width: 348, height: 288, rx: 14, fill: "var(--bc-card)", stroke: "var(--bc-line)" });
      const vars = f?.vars || currentEx?.initVars || {};
      const entries = Object.entries(vars);
      const arrayEntry = entries.find(([, v]) => Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === "number"));

      const topLabel = f ? `Line ${f.line} · Active Memory` : "Tap ▶ Run or ▶ Step to watch variables";
      ctx.shape(svg, "text", { x: 18, y: 28, "font-size": 11.5, "font-weight": 800, fill: "var(--bc-muted)" }, topLabel);

      // Variable boxes
      const scalarEntries = entries.filter(([, v]) => !Array.isArray(v)).slice(0, 4);
      scalarEntries.forEach(([k, v], i) => {
        const bx = 18 + i * 82;
        const boxG = ctx.shape(svg, "g", { class: "bc-clickable", role: "button", tabindex: "0", "aria-label": `Step variable ${k}` });
        ctx.shape(boxG, "rect", { x: bx, y: 40, width: 74, height: 54, rx: 10, fill: "var(--bc-look-soft)", stroke: "var(--bc-look)", "stroke-width": 1.6 });
        ctx.shape(boxG, "text", { x: bx + 37, y: 58, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--bc-look-ink)" }, k.slice(0, 8));
        ctx.shape(boxG, "text", { x: bx + 37, y: 80, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--bc-ink)" }, formatVal(v).slice(0, 8));
        boxG.addEventListener("click", () => stepOnce());
      });

      // Array bars if numeric list exists
      if (arrayEntry) {
        const [arrName, arr] = arrayEntry;
        const maxAbs = Math.max(1, ...arr.map((n) => Math.abs(n)));
        const n = Math.min(10, arr.length);
        const bw = Math.floor(312 / n);
        ctx.shape(svg, "text", { x: 18, y: 118, "font-size": 11, "font-weight": 800, fill: "var(--bc-motion-ink)" }, `${arrName} [${arr.length}]`);
        for (let i = 0; i < n; i++) {
          const val = arr[i];
          const bh = Math.max(14, Math.round((Math.abs(val) / maxAbs) * 96));
          const x = 22 + i * bw;
          const y = 228 - bh;
          ctx.shape(svg, "rect", { x: x + 3, y, width: bw - 6, height: bh, rx: 6, fill: "var(--bc-motion-soft)", stroke: "var(--bc-motion)", "stroke-width": 1.6 });
          ctx.shape(svg, "text", { x: x + bw / 2, y: y - 4, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "var(--bc-ink)" }, String(val));
          ctx.shape(svg, "text", { x: x + bw / 2, y: 244, "text-anchor": "middle", "font-size": 9.5, "font-weight": 700, fill: "var(--bc-muted)" }, `[${i}]`);
        }
      } else if (f?.stack?.length) {
        ctx.shape(svg, "text", { x: 18, y: 118, "font-size": 11, "font-weight": 800, fill: "var(--bc-sense-ink)" }, "Call Stack Frames:");
        f.stack.slice(-5).forEach((frameText, idx) => {
          const fy = 128 + idx * 30;
          ctx.shape(svg, "rect", { x: 22, y: fy, width: 316, height: 24, rx: 7, fill: "var(--bc-sense-soft)", stroke: "var(--bc-sense)" });
          ctx.shape(svg, "text", { x: 32, y: fy + 16, "font-size": 11, "font-weight": 800, fill: "var(--bc-sense-ink)" }, frameText.slice(0, 36));
        });
      } else {
        const g = ctx.shape(svg, "g", { class: "bc-clickable", role: "button", tabindex: "0", "aria-label": "Run Python code" });
        ctx.shape(g, "rect", { x: 52, y: 130, width: 256, height: 96, rx: 16, fill: "var(--bc-sense-soft)", stroke: "var(--bc-sense)", "stroke-width": 2 });
        ctx.shape(g, "text", { x: 180, y: 170, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--bc-sense-ink)" }, f ? `Output: ${f.prints[f.prints.length - 1] ?? "OK"}` : "Tap here or ▶ Run!");
        ctx.shape(g, "text", { x: 180, y: 196, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--bc-muted)" }, `${currentEx?.goalLabel || "Watch variables & prints"}`);
        g.addEventListener("click", () => runAll());
      }
    }

    function syncBars() {
      const f = activeFrame();
      const vars = f?.vars || {};
      const items = Object.entries(vars).slice(0, 6);
      varsBar.replaceChildren(
        ...(items.length
          ? items.map(([k, v]) => E("span", { class: "bc-var-chip", text: `${k} = ${formatVal(v)}` }))
          : [E("span", { class: "bc-var-chip", text: "vars: ready" })]),
      );
      if (errorMsg) {
        printBubble.textContent = `⚠️ ${errorMsg}`;
      } else if (f?.prints?.length) {
        printBubble.textContent = `💬 ${f.prints.join(" | ")}`;
      } else {
        printBubble.textContent = "💬 print() output appears here";
      }

      const lastFrame = trace.length ? trace[trace.length - 1] : null;
      const done = Boolean(!errorMsg && f && ptr === trace.length - 1 && checkGoal(lastFrame));
      goalPill.textContent = done ? `✓ ${currentEx?.goalLabel || "Done"}` : currentEx?.goalLabel || "Goal";
      goalPill.classList.toggle("is-done", done);

      ctx.readout.replaceChildren(
        ...[
          ["Exercise", `${exIdx + 1} / 50`],
          ["Active Line", f ? `L${f.line}` : "—"],
          ["Steps", `${Math.max(0, ptr + 1)} / ${trace.length || 0}`],
        ].map(([k, v]) =>
          E("div", { class: "stem-readout-row" }, [
            E("span", { class: "stem-readout-label", text: k }),
            E("span", { class: "stem-readout-val", text: v }),
          ]),
        ),
      );
    }

    function checkGoal(finalFrame) {
      if (!finalFrame || !currentEx) return false;
      if (typeof currentEx.checkWin === "function") return Boolean(currentEx.checkWin(finalFrame));
      if (currentEx.stageMode === "grid") {
        const atGoal = !currentEx.goal || (finalFrame.world.x === currentEx.goal[0] && finalFrame.world.y === currentEx.goal[1]);
        const gotGems = !currentEx.gems?.length || finalFrame.world.collected.size >= currentEx.gems.length;
        return atGoal && gotGems && !finalFrame.world.bumped;
      }
      if (currentEx.expectedVar) {
        const [k, expected] = currentEx.expectedVar;
        return JSON.stringify(finalFrame.vars[k]) === JSON.stringify(expected);
      }
      if (currentEx.expectedPrint !== undefined) {
        return finalFrame.prints.join("\n").includes(String(currentEx.expectedPrint));
      }
      return finalFrame.prints.length > 0 || Object.keys(finalFrame.vars).length > 0;
    }

    function compileTrace() {
      errorMsg = "";
      try {
        const res = executePython(codeText, currentEx);
        trace = res.frames;
        if (!trace.length) {
          trace = [{ line: 1, vars: {}, prints: [], stack: [], world: res.world }];
        }
        return true;
      } catch (err) {
        errorMsg = err.message || "Syntax error";
        trace = [];
        ptr = -1;
        ctx.sfx.boing();
        ctx.status(`Python note: ${errorMsg}`, "warn");
        syncBars();
        return false;
      }
    }

    function finishExecution() {
      stopAnim();
      const last = trace[trace.length - 1];
      if (checkGoal(last)) {
        ctx.sfx.win();
        ctx.markSolved(exIdx);
        ctx.status(`🎉 Exercise ${exIdx + 1} verified!`, "good");
      } else {
        ctx.status("Ran cleanly—check the goal or tweak your code!", "");
      }
      renderLines();
      renderStageSvg();
      syncBars();
    }

    function stepOnce() {
      stopAnim();
      if (!trace.length) {
        if (!compileTrace()) return;
        ptr = Math.min(trace.length - 1, speedMult - 1);
      } else if (ptr < trace.length - 1) {
        ptr = Math.min(trace.length - 1, ptr + speedMult);
      } else {
        finishExecution();
        return;
      }
      ctx.sfx.pop();
      renderLines();
      renderStageSvg();
      syncBars();
      if (ptr === trace.length - 1) finishExecution();
    }

    function runAll() {
      stopAnim();
      if (!compileTrace()) return;
      ptr = trace.length - 1;
      finishExecution();
    }

    function renderChipsPalette() {
      const chips = currentEx?.chips || ["move()", "turn_right()", "for i in range(3):", "print('Hi!')"];
      chipsPalette.replaceChildren(
        ...chips.map((snippet) =>
          E("button", {
            type: "button",
            class: "bc-palette-btn",
            "data-cat": snippet.includes("for ") || snippet.includes("if ") || snippet.includes("while ") ? "ctrl" : snippet.includes("print") ? "look" : "motion",
            text: `+ ${snippet}`,
            onclick: () => {
              stopAnim();
              const base = codeText.trimEnd();
              const indent = base.endsWith(":") ? "  " : "";
              codeText = base ? `${base}\n${indent}${snippet}` : snippet;
              textarea.value = codeText;
              trace = [];
              ptr = -1;
              ctx.sfx.pop();
              renderLines();
              syncBars();
            },
          }),
        ),
      );
    }

    function loadExercise(idx, item) {
      exIdx = idx;
      currentEx = item || initialEx;
      codeText = currentEx.starterCode || "x = 2\nprint(x)";
      textarea.value = codeText;
      trace = [];
      ptr = -1;
      errorMsg = "";
      stageTitle.textContent = `🐍 ${currentEx.stageLabel || "Python Lab"}`;
      renderChipsPalette();
      renderLines();
      renderStageSvg();
      syncBars();
      ctx.status(currentEx.hint || `Exercise ${idx + 1}: ${currentEx.goalLabel || "Run or step Python!"}`);
    }

    const row1 = E("div", { class: "bc-ctrl-row" }, [
      ctx.btn("▶ Run", () => runAll(), { primary: true }),
      ctx.btn("▶ Step", () => stepOnce()),
      ctx.btn("↺ Reset", () => {
        stopAnim();
        ptr = -1;
        trace = [];
        errorMsg = "";
        ctx.sfx.pop();
        renderLines();
        renderStageSvg();
        syncBars();
        ctx.status("Reset execution cursor.");
      }),
    ]);
    const speedBtn = ctx.btn("⚡ 1×", () => {
      speedMult = speedMult === 1 ? 3 : 1;
      speedBtn.textContent = `⚡ ${speedMult}×`;
      ctx.sfx.pop();
    });
    const row2 = E("div", { class: "bc-ctrl-row" }, [
      ctx.btn("✨ Starter", () => {
        stopAnim();
        loadExercise(exIdx, currentEx);
        ctx.sfx.whoosh();
      }),
      ctx.btn("⚡ Solution", () => {
        if (!currentEx?.solutionCode) return;
        stopAnim();
        codeText = currentEx.solutionCode;
        textarea.value = codeText;
        trace = [];
        ptr = -1;
        ctx.sfx.pop();
        renderLines();
        syncBars();
      }),
      speedBtn,
    ]);
    ctx.controls.append(row1, row2);

    loadExercise(exIdx, initialEx);
  }

  return { mount, executePython, parseProgram };
})();
