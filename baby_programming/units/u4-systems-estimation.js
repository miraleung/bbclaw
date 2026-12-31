/* Unit 4 (Undergraduate): Systems, Graphs, Parsing & Estimation (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.RoboticsKit;
  const A = window.StemEngines?.algo;
  const { clamp, fmt, safeDiv, playWin, wrapCtx, moveHandle, setReadout, ctrlRow, callout } = K;

  // 4.1: AVL Tree Rotations
  function mountAvlTreeRotations(ctx) {
    if (A && typeof A.create === "function") {
      A.create(ctx, {
        algo: "avl",
        keys: [30, 10, 20, 40, 50, 35, 5],
        speedMs: 520,
      });
      return;
    }
    ctx.stage.append(ctx.svg("AVL tree rotations", "0 0 640 400"));
  }

  // 4.2: Kruskal MST & Union-Find
  function mountKruskalMstUnionfind(ctx) {
    if (A && typeof A.create === "function") {
      A.create(ctx, {
        algo: "kruskal",
        nodes: [
          { id: "A", x: 105, y: 120 },
          { id: "B", x: 280, y: 72 },
          { id: "C", x: 280, y: 215 },
          { id: "D", x: 145, y: 315 },
          { id: "E", x: 455, y: 105 },
          { id: "F", x: 515, y: 295 },
        ],
        edges: [
          { u: "A", v: "B", w: 4 },
          { u: "A", v: "D", w: 2 },
          { u: "B", v: "C", w: 1 },
          { u: "C", v: "D", w: 3 },
          { u: "B", v: "E", w: 5 },
          { u: "C", v: "E", w: 6 },
          { u: "C", v: "F", w: 7 },
          { u: "E", v: "F", w: 2 },
        ],
        speedMs: 500,
      });
      return;
    }
    ctx.stage.append(ctx.svg("Kruskal MST", "0 0 640 400"));
  }

  // 4.3: Bellman-Ford Negative Edges
  function mountBellmanFordNeg(ctx) {
    if (A && typeof A.create === "function") {
      let negCycleOn = false;
      const baseEdges = [
        { u: "S", v: "A", w: 6 },
        { u: "S", v: "B", w: 7 },
        { u: "A", v: "C", w: 5 },
        { u: "A", v: "B", w: 8 },
        { u: "B", v: "C", w: -3 },
        { u: "B", v: "D", w: 9 },
        { u: "C", v: "D", w: -2 },
        { u: "C", v: "T", w: 4 },
        { u: "D", v: "T", w: 2 },
      ];
      const cycleEdge = { u: "D", v: "S", w: -10 };

      function bellmanFordWithCycle(nodes, edges, startId) {
        const dist = {};
        const parent = {};
        for (const n of nodes || []) dist[n.id] = Infinity;
        dist[startId] = 0;
        const frames = [{ active: startId, dist: { ...dist }, parent: {}, note: `Init Bellman-Ford from ${startId}` }];
        const V = (nodes || []).length;
        for (let pass = 1; pass < V; pass++) {
          let changed = false;
          for (const e of edges || []) {
            const w = Number.isFinite(e.w) ? e.w : 1;
            if (Number.isFinite(dist[e.u]) && dist[e.u] + w < dist[e.v]) {
              dist[e.v] = dist[e.u] + w;
              parent[e.v] = e.u;
              changed = true;
              frames.push({ active: e.v, from: e.u, dist: { ...dist }, parent: { ...parent }, note: `Pass ${pass}: ${e.u}→${e.v} = ${fmt(dist[e.v], 1)}` });
            }
          }
          if (!changed) break;
        }
        // Pass V: detect negative-weight cycle
        for (const e of edges || []) {
          const w = Number.isFinite(e.w) ? e.w : 1;
          if (Number.isFinite(dist[e.u]) && dist[e.u] + w < dist[e.v]) {
            frames.push({
              active: e.v,
              from: e.u,
              dist: { ...dist },
              parent: { ...parent },
              negCycle: true,
              note: `⚠️ Pass ${V}: Negative cycle (${e.u}→${e.v} relaxes further)!`,
            });
            break;
          }
        }
        return frames;
      }

      const engine = A.create(ctx, {
        algo: "bellman",
        directed: true,
        nodes: [
          { id: "S", x: 96, y: 200 },
          { id: "A", x: 255, y: 95 },
          { id: "B", x: 255, y: 305 },
          { id: "C", x: 420, y: 95 },
          { id: "D", x: 420, y: 305 },
          { id: "T", x: 545, y: 200 },
        ],
        edges: baseEdges,
        startId: "S",
        goalId: "T",
        speedMs: 480,
        buildFrames: (st) => bellmanFordWithCycle(st.nodes, st.edges, st.startId),
        onDraw: ({ frame }) => {
          if (frame.negCycle) ctx.status(frame.note, "danger");
        },
      });

      ctx.controls.append(
        ctx.btn("⚡ Toggle Negative Cycle", () => {
          negCycleOn = !negCycleOn;
          const st = engine.getState();
          st.edges = negCycleOn ? [...baseEdges.map((e) => ({ ...e })), { ...cycleEdge }] : baseEdges.map((e) => ({ ...e }));
          st.frames = bellmanFordWithCycle(st.nodes, st.edges, st.startId);
          st.stepIdx = negCycleOn ? st.frames.length - 1 : 0;
          ctx.sfx.pop();
          engine.render();
        }),
      );
      return;
    }
    ctx.stage.append(ctx.svg("Bellman-Ford", "0 0 640 400"));
  }

  // 4.4: Lexer & AST Recursive-Descent Parser
  function mountLexerAstParser(ctx) {
    const svg = ctx.svg("Lexer tokens and AST parser", "0 0 640 400");
    ctx.stage.append(svg);

    const PRESETS = [
      { id: "prec", label: "3 + 4 * 2", expr: "3 + 4 * 2" },
      { id: "paren", label: "(3 + 4) * 2", expr: "(3 + 4) * 2" },
      { id: "mix", label: "9 - 6 / 2", expr: "9 - 6 / 2" },
      { id: "deep", label: "(8 - 2) * (1 + 3)", expr: "(8 - 2) * (1 + 3)" },
    ];
    let presetIdx = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-panel)", stroke: "var(--rob-violet)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function tokenize(s) {
      const tokens = [];
      let i = 0;
      while (i < s.length) {
        if (s[i] === " ") {
          i++;
          continue;
        }
        if (/\d/.test(s[i])) {
          let num = "";
          while (i < s.length && /\d/.test(s[i])) num += s[i++];
          tokens.push({ type: "NUM", val: Number(num), text: num });
        } else if ("+-*/()".includes(s[i])) {
          tokens.push({ type: "OP", val: s[i], text: s[i] });
          i++;
        } else i++;
      }
      return tokens;
    }

    function parse(tokens) {
      let pos = 0;
      const peek = () => tokens[pos];
      const next = () => tokens[pos++];

      function parseExpr() {
        let left = parseTerm();
        while (peek() && (peek().val === "+" || peek().val === "-")) {
          const op = next().val;
          const right = parseTerm();
          left = { kind: "bin", op, left, right, val: op === "+" ? left.val + right.val : left.val - right.val };
        }
        return left;
      }
      function parseTerm() {
        let left = parseFactor();
        while (peek() && (peek().val === "*" || peek().val === "/")) {
          const op = next().val;
          const right = parseFactor();
          left = { kind: "bin", op, left, right, val: op === "*" ? left.val * right.val : safeDiv(left.val, right.val, 0) };
        }
        return left;
      }
      function parseFactor() {
        const tok = peek();
        if (tok && tok.val === "(") {
          next();
          const inside = parseExpr();
          if (peek() && peek().val === ")") next();
          return inside;
        }
        next();
        return { kind: "num", val: tok ? tok.val : 0 };
      }
      return parseExpr();
    }

    function render() {
      const expr = PRESETS[presetIdx].expr;
      const tokens = tokenize(expr);
      const ast = parse(tokens);
      layer.replaceChildren();

      // Token stream row
      ctx.shape(layer, "text", { x: 34, y: 40, "font-size": 12.5, "font-weight": 800, fill: "var(--rob-muted)", text: "LEXER TOKENS:" });
      tokens.forEach((tk, idx) => {
        const x = 148 + idx * 48;
        if (x > 580) return;
        ctx.shape(layer, "rect", {
          x,
          y: 22,
          width: 42,
          height: 30,
          rx: 8,
          fill: tk.type === "NUM" ? "var(--rob-sky-soft)" : "var(--rob-amber-soft)",
          stroke: tk.type === "NUM" ? "var(--rob-sky)" : "var(--rob-amber)",
          "stroke-width": 1.6,
        });
        ctx.shape(layer, "text", { x: x + 21, y: 42, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--rob-ink)", text: tk.text });
      });

      // Draw AST
      function drawNode(node, x, y, dx) {
        if (!node) return;
        if (node.kind === "bin") {
          ctx.shape(layer, "line", { x1: x, y1: y, x2: x - dx, y2: y + 76, stroke: "var(--rob-line-strong)", "stroke-width": 2.4 });
          ctx.shape(layer, "line", { x1: x, y1: y, x2: x + dx, y2: y + 76, stroke: "var(--rob-line-strong)", "stroke-width": 2.4 });
          drawNode(node.left, x - dx, y + 76, dx * 0.55);
          drawNode(node.right, x + dx, y + 76, dx * 0.55);
        }
        const isOp = node.kind === "bin";
        ctx.shape(layer, "circle", {
          cx: fmt(x, 1),
          cy: fmt(y, 1),
          r: 22,
          fill: isOp ? "var(--rob-violet-soft)" : "var(--rob-green-soft)",
          stroke: isOp ? "var(--rob-violet)" : "var(--rob-green)",
          "stroke-width": 2.5,
        });
        ctx.shape(layer, "text", {
          x: fmt(x, 1),
          y: fmt(y + 6, 1),
          "text-anchor": "middle",
          "font-size": 16,
          "font-weight": 900,
          fill: "var(--rob-ink)",
          text: isOp ? node.op : String(node.val),
        });
        if (isOp) {
          callout(ctx, layer, x + 36, y - 10, `=${fmt(node.val, 0)}`, { fontSize: 10.5, padX: 5, padY: 2 });
        }
      }
      drawNode(ast, 320, 108, 128);

      setReadout(ctx, [
        ["Expression", expr],
        ["Tokens Lexed", String(tokens.length)],
        ["AST Result", String(ast.val)],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        PRESETS.map((p, i) => [String(i), p.label]),
        "0",
        (v) => {
          presetIdx = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    );
    render();
  }

  // 4.5: OS Round-Robin vs Priority Scheduling
  function mountOsCpuScheduling(ctx) {
    const svg = ctx.svg("OS CPU scheduler Gantt timeline", "0 0 640 400");
    ctx.stage.append(svg);

    let policy = "rr2"; // "rr2" | "rr1" | "sjf" | "prio"
    const tasks = [
      { id: "P1", burst: 5, prio: 2, color: "#0369a1", ink: "var(--rob-sky-ink)" },
      { id: "P2", burst: 2, prio: 1, color: "#166534", ink: "var(--rob-green-ink)" },
      { id: "P3", burst: 4, prio: 3, color: "#9a3412", ink: "var(--rob-amber-ink)" },
    ];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-card-alt)", stroke: "var(--rob-sky)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function schedule() {
      const rem = tasks.map((t) => ({ ...t, left: t.burst, finish: 0 }));
      const slices = [];
      let time = 0;

      if (policy === "rr1" || policy === "rr2") {
        const q = policy === "rr1" ? 1 : 2;
        const queue = rem.map((_, i) => i);
        while (queue.length) {
          const idx = queue.shift();
          const t = rem[idx];
          const run = Math.min(q, t.left);
          slices.push({ id: t.id, start: time, len: run, color: t.color });
          time += run;
          t.left -= run;
          if (t.left > 0) queue.push(idx);
          else t.finish = time;
        }
      } else {
        const ordered = [...rem].sort((a, b) => (policy === "sjf" ? a.burst - b.burst : a.prio - b.prio));
        ordered.forEach((t) => {
          slices.push({ id: t.id, start: time, len: t.burst, color: t.color });
          time += t.burst;
          t.finish = time;
        });
      }
      const avgWait = rem.reduce((s, t) => s + (t.finish - t.burst), 0) / rem.length;
      return { slices, total: time, avgWait };
    }

    function render() {
      const { slices, total, avgWait } = schedule();
      layer.replaceChildren();

      callout(ctx, layer, 320, 36, "Tap any process card below to adjust its burst time!", { fontSize: 12 });

      // Task cards (clickable burst +1 mod 6)
      tasks.forEach((t, idx) => {
        const x = 44 + idx * 190;
        const g = ctx.shape(layer, "g", { style: "cursor:pointer" });
        g.addEventListener("click", () => {
          t.burst = (t.burst % 6) + 1;
          ctx.sfx.pop();
          render();
        });
        ctx.shape(g, "rect", { x, y: 66, width: 172, height: 82, rx: 14, fill: "var(--rob-card)", stroke: t.color, "stroke-width": 2.5 });
        ctx.shape(g, "text", { x: x + 86, y: 96, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: t.ink, text: `${t.id} (Prio ${t.prio})` });
        ctx.shape(g, "text", { x: x + 86, y: 126, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--rob-ink)", text: `Burst: ${t.burst} ticks` });
      });

      // Gantt chart
      const gx = 44;
      const gw = 552;
      const unitW = gw / Math.max(1, total);
      ctx.shape(layer, "rect", { x: gx, y: 196, width: gw, height: 90, rx: 14, fill: "var(--rob-card)", stroke: "var(--rob-line)", "stroke-width": 2 });
      slices.forEach((sl) => {
        const x = gx + sl.start * unitW;
        const w = Math.max(8, sl.len * unitW - 2);
        ctx.shape(layer, "rect", { x: fmt(x + 1, 1), y: 206, width: fmt(w, 1), height: 70, rx: 8, fill: sl.color, opacity: 1 });
        ctx.shape(layer, "text", { x: fmt(x + w / 2, 1), y: 247, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#ffffff", text: sl.id });
      });

      callout(ctx, layer, 320, 336, `Context Slices: ${slices.length}  ·  Avg Wait: ${avgWait.toFixed(2)} ticks`, {
        bg: "var(--rob-green-soft)",
        stroke: "var(--rob-green)",
        color: "var(--rob-green-ink)",
      });

      setReadout(ctx, [
        ["Scheduler", policy.toUpperCase()],
        ["Context Switches", String(slices.length - 1)],
        ["Avg Wait Time", `${avgWait.toFixed(2)} ticks`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["rr2", "RR (q=2)"],
          ["rr1", "RR (q=1)"],
          ["sjf", "SJF (Min Wait)"],
          ["prio", "Priority"],
        ],
        policy,
        (v) => {
          policy = v;
          ctx.sfx.pop();
          render();
        },
      ),
    );
    render();
  }

  // 4.6: Mutex Race Condition & Deadlock Interleavings
  function mountMutexRaceDeadlock(ctx) {
    const svg = ctx.svg("Mutex race condition and deadlock simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "race"; // "race" | "mutex" | "deadlock"
    let sharedBalance = 100;
    let pc1 = 0;
    let pc2 = 0;
    let reg1 = null;
    let reg2 = null;
    let lockA = null;
    let lockB = null;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-coral-soft)", stroke: "var(--rob-coral)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function resetSim() {
      sharedBalance = 100;
      pc1 = 0;
      pc2 = 0;
      reg1 = null;
      reg2 = null;
      lockA = null;
      lockB = null;
      render();
    }

    function stepThread(t) {
      if (mode === "deadlock") {
        if (t === 1) {
          if (pc1 === 0 && !lockA) { lockA = "T1"; pc1 = 1; }
          else if (pc1 === 1 && !lockB) { lockB = "T1"; pc1 = 2; }
        } else {
          if (pc2 === 0 && !lockB) { lockB = "T2"; pc2 = 1; }
          else if (pc2 === 1 && !lockA) { lockA = "T2"; pc2 = 2; }
        }
      } else {
        const useLock = mode === "mutex";
        if (t === 1) {
          if (pc1 === 0) {
            if (useLock && lockA && lockA !== "T1") {
              ctx.status("T1 blocked: waiting for Mutex!", "warn");
              return;
            }
            if (useLock) lockA = "T1";
            reg1 = sharedBalance;
            pc1 = 1;
          } else if (pc1 === 1) {
            reg1 += 50;
            pc1 = 2;
          } else if (pc1 === 2) {
            sharedBalance = reg1;
            if (useLock) lockA = null;
            pc1 = 3;
          }
        } else {
          if (pc2 === 0) {
            if (useLock && lockA && lockA !== "T2") {
              ctx.status("T2 blocked: waiting for Mutex!", "warn");
              return;
            }
            if (useLock) lockA = "T2";
            reg2 = sharedBalance;
            pc2 = 1;
          } else if (pc2 === 1) {
            reg2 += 50;
            pc2 = 2;
          } else if (pc2 === 2) {
            sharedBalance = reg2;
            if (useLock) lockA = null;
            pc2 = 3;
          }
        }
      }
      ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();
      const deadlocked = mode === "deadlock" && lockA === "T1" && lockB === "T2";
      const lostUpdate = mode === "race" && pc1 === 3 && pc2 === 3 && sharedBalance < 200;

      const t1Lines =
        mode === "deadlock"
          ? ["1. lock(A)", "2. lock(B)  [needs B]", "3. work & unlock"]
          : ["1. r1 = balance", "2. r1 = r1 + 50", "3. balance = r1"];
      const t2Lines =
        mode === "deadlock"
          ? ["1. lock(B)", "2. lock(A)  [needs A]", "3. work & unlock"]
          : ["1. r2 = balance", "2. r2 = r2 + 50", "3. balance = r2"];

      [
        { title: "Thread T1", lines: t1Lines, pc: pc1, x: 36, reg: reg1 },
        { title: "Thread T2", lines: t2Lines, pc: pc2, x: 332, reg: reg2 },
      ].forEach((th) => {
        ctx.shape(layer, "rect", { x: th.x, y: 28, width: 272, height: 196, rx: 16, fill: "var(--rob-card)", stroke: "var(--rob-line)", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: th.x + 136, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--rob-ink)", text: th.title });
        th.lines.forEach((ln, i) => {
          const active = th.pc === i;
          ctx.shape(layer, "rect", {
            x: th.x + 16,
            y: 70 + i * 44,
            width: 240,
            height: 36,
            rx: 8,
            fill: active ? "var(--rob-amber-soft)" : "var(--rob-panel)",
            stroke: active ? "var(--rob-amber)" : "var(--rob-line)",
            "stroke-width": active ? 2.4 : 1.2,
          });
          ctx.shape(layer, "text", { x: th.x + 28, y: 93 + i * 44, "font-size": 13, "font-weight": 800, fill: "var(--rob-ink)", text: `${active ? "▶ " : ""}${ln}` });
        });
      });

      ctx.shape(layer, "rect", { x: 84, y: 246, width: 472, height: 112, rx: 18, fill: "var(--rob-card)", stroke: deadlocked || lostUpdate ? "var(--rob-coral)" : "var(--rob-green)", "stroke-width": 2.5 });
      ctx.shape(layer, "text", {
        x: 320,
        y: 288,
        "text-anchor": "middle",
        "font-size": 18,
        "font-weight": 900,
        fill: "var(--rob-ink)",
        text: mode === "deadlock" ? `Lock A: ${lockA || "Free"}   |   Lock B: ${lockB || "Free"}` : `Shared balance = $${sharedBalance} (Expected $200)`,
      });
      ctx.shape(layer, "text", {
        x: 320,
        y: 328,
        "text-anchor": "middle",
        "font-size": 13.5,
        "font-weight": 800,
        fill: deadlocked || lostUpdate ? "var(--rob-coral)" : "var(--rob-green)",
        text: deadlocked
          ? "DEADLOCK! T1 holds A waiting for B; T2 holds B waiting for A!"
          : lostUpdate
            ? "RACE BUG! Both read $100 and overwrote each other → lost $50!"
            : "Step T1 and T2 in any order to test interleavings.",
      });

      setReadout(ctx, [
        ["Mode", mode.toUpperCase()],
        ["Shared State", mode === "deadlock" ? `A=${lockA || "∅"}, B=${lockB || "∅"}` : `$${sharedBalance}`],
        ["Status", deadlocked ? "Deadlock 💥" : lostUpdate ? "Lost Update ⚠️" : "Safe"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["race", "⚠️ No Mutex (Race)"],
          ["mutex", "🔒 Mutex Safe"],
          ["deadlock", "💥 AB-BA Deadlock"],
        ],
        mode,
        (v) => {
          mode = v;
          resetSim();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("Step T1", () => stepThread(1), { primary: true }),
      ctx.btn("Step T2", () => stepThread(2), { primary: true }),
      ctx.btn("↺ Reset", resetSim),
    ]);
    render();
  }

  // 4.7: Differential-Drive Odometry Drift
  function mountOdomDriftCalibration(ctx) {
    const svg = ctx.svg("Odometry wheel bias and calibration drift", "0 0 640 400");
    ctx.stage.append(svg);

    let rightWheelScale = 1.08; // 8% tire inflation error!
    let calibrateGain = 1.0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-card-alt)", stroke: "var(--rob-accent)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const barX0 = 130;
    const barX1 = 510;
    const xFromScale = (s) => barX0 + ((s - 0.9) / 0.2) * (barX1 - barX0);
    const scaleFromX = (x) => clamp(0.9 + ((x - barX0) / (barX1 - barX0)) * 0.2, 0.9, 1.1);

    const hBias = ctx.handle(handleLayer, xFromScale(rightWheelScale), 348, {
      color: "var(--rob-coral)",
      r: 13,
      hitR: 25,
      label: "R",
      pulse: true,
      attrs: { "aria-label": "Drag right wheel radius bias" },
      onDrag: (x) => {
        rightWheelScale = scaleFromX(x);
        render();
      },
    });

    function rollout(kR) {
      const pts = [];
      let x = 95;
      let y = 215;
      let th = 0;
      const vL = 4.2;
      const vR = 4.2 * kR;
      const b = 34;
      for (let i = 0; i < 110; i++) {
        const v = 0.5 * (vL + vR);
        const w = (vR - vL) / b;
        th += w;
        x = clamp(x + Math.cos(th) * v, 34, 606);
        y = clamp(y + Math.sin(th) * v, 34, 305);
        pts.push({ x, y });
      }
      return pts;
    }

    function render() {
      moveHandle(hBias, xFromScale(rightWheelScale), 348);
      layer.replaceChildren();

      const ideal = rollout(1.0);
      const actual = rollout(rightWheelScale / calibrateGain);

      ctx.shape(layer, "path", {
        d: ideal.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" "),
        fill: "none",
        stroke: "var(--rob-muted)",
        "stroke-width": 3,
        "stroke-dasharray": "6 5",
      });
      ctx.shape(layer, "path", {
        d: actual.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" "),
        fill: "none",
        stroke: Math.abs(rightWheelScale / calibrateGain - 1) < 0.01 ? "var(--rob-green)" : "var(--rob-coral)",
        "stroke-width": 4,
      });

      const endI = ideal.at(-1);
      const endA = actual.at(-1);
      const err = Math.hypot(endI.x - endA.x, endI.y - endA.y);
      ctx.shape(layer, "circle", { cx: endI.x, cy: endI.y, r: 9, fill: "var(--rob-green)" });
      ctx.shape(layer, "circle", { cx: endA.x, cy: endA.y, r: 10, fill: "var(--rob-coral)" });

      ctx.shape(layer, "line", { x1: barX0, y1: 348, x2: barX1, y2: 348, stroke: "var(--rob-line-strong)", "stroke-width": 7, "stroke-linecap": "round" });
      callout(ctx, layer, 320, 38, `Dashed = Believed Straight  |  Solid = True Path (Drift ${Math.round(err)} px)`, { fontSize: 12 });

      setReadout(ctx, [
        ["Right Wheel Bias", `${((rightWheelScale - 1) * 100).toFixed(1)}%`],
        ["Calibrated Gain", calibrateGain.toFixed(3)],
        ["Final Drift Error", `${Math.round(err)} px`],
      ]);
    }

    ctx.controls.append(
      ctx.btn("🔧 Calibrate Gain", () => {
        calibrateGain = rightWheelScale;
        playWin(ctx);
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset Uncalibrated", () => {
        rightWheelScale = 1.08;
        calibrateGain = 1.0;
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 4.8: Occupancy-Grid Bayesian Mapping
  function mountOccupancyGridBayes(ctx) {
    const svg = ctx.svg("Bayesian occupancy grid LiDAR mapper", "0 0 640 400");
    ctx.stage.append(svg);

    const cols = 12;
    const rows = 8;
    const cw = 44;
    const ch = 42;
    const ox = 56;
    const oy = 30;
    const trueWalls = new Set(["4,2", "4,3", "4,4", "7,4", "8,4", "8,2", "8,3"]);
    let logOdds = Array.from({ length: rows }, () => Array(cols).fill(0));
    let bot = { x: ox + 2 * cw, y: oy + 4 * ch };

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-panel)", stroke: "var(--rob-sky)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    function scanLidar() {
      for (let a = 0; a < 16; a++) {
        const ang = (a / 16) * Math.PI * 2;
        for (let d = 14; d <= 210; d += 12) {
          const px = bot.x + Math.cos(ang) * d;
          const py = bot.y + Math.sin(ang) * d;
          const c = Math.floor((px - ox) / cw);
          const r = Math.floor((py - oy) / ch);
          if (c < 0 || c >= cols || r < 0 || r >= rows) break;
          if (trueWalls.has(`${c},${r}`)) {
            logOdds[r][c] = clamp(logOdds[r][c] + 0.85, -3.5, 3.5);
            break;
          } else {
            logOdds[r][c] = clamp(logOdds[r][c] - 0.35, -3.5, 3.5);
          }
        }
      }
    }

    const hBot = ctx.handle(handleLayer, bot.x, bot.y, {
      color: "var(--rob-accent)",
      r: 15,
      hitR: 25,
      label: "🤖",
      pulse: true,
      attrs: { "aria-label": "Drag LiDAR mapper robot" },
      onDrag: (x, y) => {
        bot.x = clamp(x, ox + 20, ox + cols * cw - 20);
        bot.y = clamp(y, oy + 20, oy + rows * ch - 20);
        scanLidar();
        render();
      },
    });

    function render() {
      moveHandle(hBot, bot.x, bot.y);
      layer.replaceChildren();
      let mapped = 0;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const l = logOdds[r][c];
          const p = 1 / (1 + Math.exp(-l));
          if (Math.abs(l) > 0.4) mapped++;
          const shade = Math.round(240 - p * 195);
          ctx.shape(layer, "rect", {
            x: ox + c * cw,
            y: oy + r * ch,
            width: cw - 2,
            height: ch - 2,
            rx: 5,
            fill: `rgb(${shade}, ${shade}, ${Math.min(255, shade + 12)})`,
            stroke: trueWalls.has(`${c},${r}`) ? "var(--rob-coral)" : "var(--rob-line)",
            "stroke-width": trueWalls.has(`${c},${r}`) ? 1.8 : 0.8,
          });
        }
      }
      setReadout(ctx, [
        ["Grid Cells", `${cols * rows}`],
        ["Cells Mapped", `${mapped} / ${cols * rows}`],
        ["Update Rule", "Log-Odds Bayes"],
      ]);
    }

    scanLidar();
    ctx.controls.append(
      ctx.btn("↺ Clear Map (p=0.5)", () => {
        logOdds = Array.from({ length: rows }, () => Array(cols).fill(0));
        scanLidar();
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 4.9: Extended Kalman Filter (EKF) Covariance Ellipse
  function mountEkfCovarianceEllipse(ctx) {
    const svg = ctx.svg("EKF mean and 2-sigma covariance ellipse", "0 0 640 400");
    ctx.stage.append(svg);

    let mu = { x: 170, y: 205 };
    let truePos = { x: 165, y: 215 };
    let cov = { sx: 28, sy: 22 };
    const beacon = { x: 525, y: 120 };
    let steps = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#0f172a", stroke: "#38bdf8", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function predictStep() {
      steps++;
      truePos.x = clamp(truePos.x + 52 + (Math.random() - 0.5) * 14, 70, 560);
      truePos.y = clamp(truePos.y - 12 + (Math.random() - 0.5) * 14, 70, 330);
      mu.x = clamp(mu.x + 52, 70, 560);
      mu.y = clamp(mu.y - 12, 70, 330);
      cov.sx = clamp(Math.sqrt(cov.sx * cov.sx + 26 * 26), 14, 95);
      cov.sy = clamp(Math.sqrt(cov.sy * cov.sy + 20 * 20), 14, 85);
      ctx.sfx.pop();
      render();
    }

    function updateStep() {
      const r = 18;
      const vx = cov.sx * cov.sx;
      const vy = cov.sy * cov.sy;
      const kx = vx / (vx + r * r);
      const ky = vy / (vy + r * r);
      const zx = truePos.x + (Math.random() - 0.5) * 10;
      const zy = truePos.y + (Math.random() - 0.5) * 10;
      mu.x += kx * (zx - mu.x);
      mu.y += ky * (zy - mu.y);
      cov.sx = clamp(Math.sqrt((1 - kx) * vx), 10, 95);
      cov.sy = clamp(Math.sqrt((1 - ky) * vy), 10, 85);
      playWin(ctx);
      render();
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: mu.x, y1: mu.y, x2: beacon.x, y2: beacon.y, stroke: "#fbbf24", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "text", { x: beacon.x, y: beacon.y + 10, "text-anchor": "middle", "font-size": 30, text: "📡" });
      ctx.shape(layer, "ellipse", {
        cx: mu.x,
        cy: mu.y,
        rx: cov.sx * 1.8,
        ry: cov.sy * 1.8,
        fill: "rgba(56, 189, 248, 0.2)",
        stroke: "#38bdf8",
        "stroke-width": 2.5,
      });
      ctx.shape(layer, "circle", { cx: truePos.x, cy: truePos.y, r: 9, fill: "#4ade80" });
      ctx.shape(layer, "circle", { cx: mu.x, cy: mu.y, r: 8, fill: "#f87171", stroke: "#ffffff", "stroke-width": 2 });
      callout(ctx, layer, 320, 36, "Green = True Bot  |  Red = EKF Mean μ  |  Blue = 2σ Uncertainty", {
        bg: "#1e293b",
        stroke: "#38bdf8",
        color: "#f8fafc",
        fontSize: 11.5,
      });

      setReadout(ctx, [
        ["Predict Steps", String(steps)],
        ["2σ Ellipse (x,y)", `(${Math.round(cov.sx)}, ${Math.round(cov.sy)}) px`],
        ["Mean Error", `${Math.round(Math.hypot(mu.x - truePos.x, mu.y - truePos.y))} px`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("1. Predict (+Noise)", predictStep, { primary: true }),
      ctx.btn("2. Update (Beacon)", updateStep, { primary: true }),
      ctx.btn("↺ Reset EKF", () => {
        mu = { x: 170, y: 205 };
        truePos = { x: 165, y: 215 };
        cov = { sx: 28, sy: 22 };
        steps = 0;
        render();
      }),
    ]);
    render();
  }

  const chapters = [
    {
      id: "avl-tree-rotations",
      tier: "ug",
      icon: "🌲",
      title: "AVL Tree Rotations",
      prompt: "Step insertions to trigger self-balancing LL, RR, LR, and RL tree rotations!",
      speech: {
        en: "AVL trees rotate subtrees automatically so height stays logarithmic!",
        fr: "Les arbres AVL font pivoter leurs sous-arbres pour rester équilibrés!",
        zh: "AVL树通过左旋与右旋自动保持平衡，查找始终只需对数时间！",
        yue: "AVL樹透過左旋同右旋自動保持平衡，搜尋永遠只需對數時間！",
      },
      biggerIdea: {
        summary: "Unbalanced binary search trees degrade to O(n) chains. AVL trees enforce |h(L) − h(R)| ≤ 1 at every node using O(1) pointer rotations.",
        formula: "|height(L) − height(R)| ≤ 1   ⇒   Search = O(log n)",
        note: "Step through [30, 10, 20, 40, 50, 35, 5] to witness all four rotations in order: LR → RR → RL → LL.",
      },
      mount: mountAvlTreeRotations,
    },
    {
      id: "kruskal-mst-unionfind",
      tier: "ug",
      icon: "🌉",
      title: "Kruskal MST & Union-Find",
      prompt: "Drag graph nodes and step Kruskal's greedy MST with Union-Find cycle checks!",
      speech: {
        en: "Kruskal picks the cheapest edges one by one, skipping any edge that makes a cycle!",
        fr: "Kruskal choisit les arêtes les moins chères en évitant tout cycle!",
        zh: "克鲁斯卡尔算法按权重从小到大选边，并用并查集跳过会成环的边！",
        yue: "Kruskal算法由最細權重開始揀邊，用並查集跳過會形成環嘅邊！",
      },
      biggerIdea: {
        summary: "Sorting edges by weight and merging components with path-compressed Union-Find builds a Minimum Spanning Tree in near-linear O(E log E) time.",
        formula: "Time = O(E log E + E·α(V))",
        note: "Every rejected edge connects two vertices already in the same Disjoint-Set tree.",
      },
      mount: mountKruskalMstUnionfind,
    },
    {
      id: "bellman-ford-neg",
      tier: "ug",
      icon: "📉",
      title: "Bellman-Ford Negative Edges",
      prompt: "Step V−1 relaxation passes across directed edges and toggle a negative cycle!",
      speech: {
        en: "Bellman-Ford relaxes all edges repeatedly so even negative edge weights work!",
        fr: "Bellman-Ford relâche toutes les arêtes pour gérer les poids négatifs!",
        zh: "贝尔曼-福特算法反复松弛所有有向边，可以正确处理负权边！",
        yue: "Bellman-Ford算法反覆鬆弛所有有向邊，就算有負權重邊都計得啱！",
      },
      biggerIdea: {
        summary: "Dijkstra assumes nonnegative weights; Bellman-Ford relaxes every edge V−1 times, guaranteeing shortest paths unless a V-th pass detects a negative-weight cycle.",
        formula: "d[v] ← min(d[v], d[u] + w(u, v))   (V−1 passes, O(VE))",
        note: "Toggle Negative Cycle (D→S = −10) so Pass V catches the infinite loop!",
      },
      mount: mountBellmanFordNeg,
    },
    {
      id: "lexer-ast-parser",
      tier: "ug",
      icon: "🧬",
      title: "Lexer & AST Parser",
      prompt: "Switch expressions to see character streams lex into tokens and build an AST!",
      speech: {
        en: "A lexer splits text into tokens, then a parser builds an abstract syntax tree!",
        fr: "Le lexeur découpe en jetons puis le parseur construit l'arbre syntaxique!",
        zh: "词法分析器先把字符切成词元，再由递归下降解析器搭出抽象语法树！",
        yue: "詞法分析器先將字元拆成Token，再由遞歸下降解析器砌出抽象語法樹！",
      },
      biggerIdea: {
        summary: "Operator precedence isn't magic—it comes directly from grammar rules where Term (*, /) binds tighter inside Expr (+, −)!",
        formula: "Expr → Term ((+|−) Term)*   |   Term → Factor ((*|/) Factor)*",
        note: "Compare '3 + 4 * 2' against '(3 + 4) * 2' to watch the root operator swap.",
      },
      mount: mountLexerAstParser,
    },
    {
      id: "os-cpu-scheduling",
      tier: "ug",
      icon: "⏱️",
      title: "OS CPU Scheduling Gantt",
      prompt: "Tap process cards to resize bursts and compare Round-Robin vs SJF & Priority!",
      speech: {
        en: "Operating systems slice CPU time across tasks to balance responsiveness and throughput!",
        fr: "Le système partage le processeur entre tâches par quantum ou priorité!",
        zh: "操作系统用时间片轮转、短作业优先和优先级调度平衡响应与吞吐！",
        yue: "作業系統用時間片輪轉、短作業優先同優先級調度分配CPU時間！",
      },
      biggerIdea: {
        summary: "Shortest-Job-First (SJF) minimizes average wait time, while Round-Robin guarantees every interactive task gets CPU time within one quantum cycle.",
        formula: "Avg Wait = (1/N) Σ (Finish_i − Burst_i)",
        note: "Compare RR (q=1) responsiveness against SJF's lower context-switch overhead.",
      },
      mount: mountOsCpuScheduling,
    },
    {
      id: "mutex-race-deadlock",
      tier: "ug",
      icon: "🔒",
      title: "Mutex Race & Deadlock",
      prompt: "Step T1 and T2 interleavings to trigger a data race, fix it with Mutex, or deadlock!",
      speech: {
        en: "Step two threads to see how interleaved reads cause races—and circular locks cause deadlock!",
        fr: "Exécute deux fils pour voir les courses critiques, les mutex et l'interblocage!",
        zh: "单步交错执行两个线程，亲眼看看数据竞争、互斥锁与AB-BA死锁！",
        yue: "逐行交錯執行兩條線程，親眼睇下數據競爭、互斥鎖同AB-BA死鎖！",
      },
      biggerIdea: {
        summary: "A race condition happens when two threads read-modify-write shared memory without mutual exclusion. Acquiring two locks in opposite order (AB vs BA) creates circular wait deadlock.",
        formula: "Coffman Deadlock: Mutual Exclusion ∧ Hold&Wait ∧ No Preempt ∧ Cycle",
        note: "In 'No Mutex', step T1→T2→T1→T2 to lose $50! Always acquire locks in a fixed global order.",
      },
      mount: mountMutexRaceDeadlock,
    },
    {
      id: "odom-drift-calibration",
      tier: "ug",
      icon: "🧭",
      title: "Odometry Drift & Wheel Bias",
      prompt: "Drag right-wheel radius bias and calibrate gain to remove dead-reckoning drift!",
      speech: {
        en: "Tiny tire diameter mismatches bend a straight robot path into a wide arc!",
        fr: "Un minuscule écart de rayon de roue courbe la trajectoire droite en arc!",
        zh: "哪怕右轮半径只有微小误差，里程计推算也会让直线越走越偏！",
        yue: "就算右轆半徑只係相差少少，里程計推算都會令條直線越行越歪！",
      },
      biggerIdea: {
        summary: "Wheel odometry integrates tiny encoder ticks, so systematic wheel-radius mismatch accumulates heading error proportional to distance traveled.",
        formula: "Δθ = (Δs_R − Δs_L) / b   |   s_R = k_R · ticks_R",
        note: "Hit Calibrate Gain to match the physical wheel scale and snap the path straight!",
      },
      mount: mountOdomDriftCalibration,
    },
    {
      id: "occupancy-grid-bayes",
      tier: "ug",
      icon: "🗺️",
      title: "Occupancy-Grid Bayes Map",
      prompt: "Drag the LiDAR robot around obstacles to update log-odds grid probabilities!",
      speech: {
        en: "Each laser ray clears free cells and darkens wall cells using Bayesian log-odds!",
        fr: "Chaque rayon laser éclaircit le vide et assombrit les murs par Bayes!",
        zh: "每束激光用贝叶斯对数几率把空地变白、把障碍物格子变黑！",
        yue: "每束激光用貝葉斯對數機率將空地變白、將障礙物格仔變黑！",
      },
      biggerIdea: {
        summary: "Storing log-odds l_t = log(p/(1−p)) turns recursive Bayesian map updates into simple addition, keeping probabilities strictly inside (0, 1).",
        formula: "l_t(m_i) = l_{t−1}(m_i) + log(p(m_i|z_t)/(1−p(m_i|z_t)))",
        note: "Drag the robot behind walls to uncover shadowed cells.",
      },
      mount: mountOccupancyGridBayes,
    },
    {
      id: "ekf-covariance-ellipse",
      tier: "ug",
      icon: "🎯",
      title: "EKF Covariance Ellipse",
      prompt: "Alternate Predict (motion grows uncertainty) and Update (beacon shrinks ellipse)!",
      speech: {
        en: "Motion prediction expands the uncertainty ellipse; beacon measurements shrink it back!",
        fr: "La prédiction élargit l'ellipse d'incertitude; la mesure la resserre!",
        zh: "运动预测会让不确定椭圆变大，信标观测则会按卡尔曼增益把它收紧！",
        yue: "運動預測會令不確定橢圓變大，信標量測就會跟卡爾曼增益收細佢！",
      },
      biggerIdea: {
        summary: "The Extended Kalman Filter tracks Gaussian belief (μ, P). Motion noise Q inflates covariance P; sensor measurements with noise R pull μ via Kalman gain K and shrink P.",
        formula: "K = P⁻Hᵀ(HP⁻Hᵀ + R)⁻¹   |   P⁺ = (I − KH)P⁻",
        note: "Click Predict three times, then Update to watch the 2σ ellipse snap tighter! (Note: This visual lab uses a diagonal covariance P = diag(σ_x², σ_y²) so the ellipse stays axis-aligned; full EKF also tracks off-diagonal x–y correlation.)",
      },
      mount: mountEkfCovarianceEllipse,
    },
  ].map((c) => ({ ...c, mount: (ctx) => c.mount(wrapCtx(ctx)) }));

  S.registerUnit("robotics", "u4-systems-estimation", chapters);
})();
