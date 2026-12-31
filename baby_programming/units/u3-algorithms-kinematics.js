/* Unit 3 (High School): Algorithms, Automata, DP & Kinematics (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.RoboticsKit;
  const A = window.StemEngines?.algo;
  const { clamp, fmt, normAngle, playWin, wrapCtx, moveHandle, setReadout, ctrlRow, callout } = K;

  // 3.1: Quicksort, Heapsort & Mergesort Traces
  function mountSortNLogN(ctx) {
    if (A && typeof A.create === "function") {
      A.create(ctx, {
        algo: "sort:quick",
        array: [8, 3, 6, 1, 9, 4, 7, 2, 5],
        algorithms: [
          ["sort:quick", "Quicksort"],
          ["sort:heap", "Heapsort"],
          ["sort:insertion", "Insertion"],
        ],
        speedMs: 320,
      });
      return;
    }
    ctx.stage.append(ctx.svg("Sorting traces", "0 0 640 400"));
  }

  // 3.2: BFS vs DFS Graph Explorer
  function mountBfsDfsMaze(ctx) {
    if (A && typeof A.create === "function") {
      A.create(ctx, {
        algo: "bfs",
        algorithms: [
          ["bfs", "BFS (Queue)"],
          ["dfs", "DFS (Stack)"],
        ],
        nodes: [
          { id: "S", x: 96, y: 200 },
          { id: "A", x: 225, y: 90 },
          { id: "B", x: 225, y: 310 },
          { id: "C", x: 375, y: 90 },
          { id: "D", x: 375, y: 200 },
          { id: "E", x: 375, y: 310 },
          { id: "G", x: 530, y: 200 },
        ],
        edges: [
          { u: "S", v: "A", w: 1 },
          { u: "S", v: "B", w: 1 },
          { u: "A", v: "C", w: 1 },
          { u: "A", v: "D", w: 1 },
          { u: "B", v: "E", w: 1 },
          { u: "C", v: "G", w: 1 },
          { u: "D", v: "G", w: 1 },
          { u: "E", v: "G", w: 1 },
        ],
        startId: "S",
        goalId: "G",
        speedMs: 460,
      });
      return;
    }
    ctx.stage.append(ctx.svg("BFS vs DFS", "0 0 640 400"));
  }

  // 3.3 (Preserved): Bug2 vs A* & Dijkstra Planning
  function mountBug2Astar(ctx) {
    const svg = ctx.svg("Bug2 vs A* path planning grid arena", "0 0 640 400");
    ctx.stage.append(svg);

    const cols = 14;
    const rows = 9;
    const cellW = 38;
    const cellH = 38;
    const offX = 54;
    const offY = 30;
    const start = { c: 1, r: 4 };
    const goal = { c: 12, r: 4 };
    let walls = new Set(["5,2", "5,3", "5,4", "5,5", "5,6", "8,1", "8,2", "8,3", "8,6", "8,7"]);
    let planner = "both"; // "both" | "astar" | "dijkstra" | "bug2"

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-card-alt)", stroke: "var(--rob-sky)", "stroke-width": 2 });
    const gridLayer = ctx.shape(svg, "g", {});

    const key = (c, r) => `${c},${r}`;

    function solveSearch(useHeuristic) {
      const open = [{ c: start.c, r: start.r, g: 0, f: useHeuristic ? Math.abs(goal.c - start.c) + Math.abs(goal.r - start.r) : 0, parent: null }];
      const closed = new Set();
      const visited = new Set();
      while (open.length) {
        open.sort((a, b) => a.f - b.f);
        const cur = open.shift();
        const k = key(cur.c, cur.r);
        if (closed.has(k)) continue;
        closed.add(k);
        visited.add(k);
        if (cur.c === goal.c && cur.r === goal.r) {
          const path = [];
          let p = cur;
          while (p) {
            path.unshift({ c: p.c, r: p.r });
            p = p.parent;
          }
          return { path, explored: visited.size, visited };
        }
        for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nc = cur.c + dc;
          const nr = cur.r + dr;
          const nk = key(nc, nr);
          if (nc < 0 || nc >= cols || nr < 0 || nr >= rows || walls.has(nk) || closed.has(nk)) continue;
          const g = cur.g + 1;
          const h = useHeuristic ? Math.abs(goal.c - nc) + Math.abs(goal.r - nr) : 0;
          open.push({ c: nc, r: nr, g, f: g + h, parent: cur });
        }
      }
      return { path: [], explored: visited.size, visited };
    }

    function solveBug2() {
      const path = [{ c: start.c, r: start.r }];
      let c = start.c;
      let r = start.r;
      let mode = "mline";
      let hitDist = Infinity;
      let dir = 0;
      const dirs = [[1, 0], [0, 1], [-1, 0], [0, -1]];
      const free = (cc, rr) => cc >= 0 && cc < cols && rr >= 0 && rr < rows && !walls.has(key(cc, rr));

      for (let step = 0; step < 120; step++) {
        if (c === goal.c && r === goal.r) break;
        if (mode === "mline") {
          const nc = c + Math.sign(goal.c - c);
          if (free(nc, r)) {
            c = nc;
            path.push({ c, r });
          } else {
            mode = "follow";
            hitDist = Math.abs(goal.c - c) + Math.abs(goal.r - r);
            dir = 1;
          }
        } else {
          let moved = false;
          for (const turn of [3, 0, 1, 2]) {
            const nd = (dir + turn) % 4;
            const nc = c + dirs[nd][0];
            const nr = r + dirs[nd][1];
            if (free(nc, nr)) {
              c = nc;
              r = nr;
              dir = nd;
              path.push({ c, r });
              moved = true;
              break;
            }
          }
          if (!moved) break;
          if (r === goal.r && Math.abs(goal.c - c) < hitDist && free(c + Math.sign(goal.c - c), r)) {
            mode = "mline";
          }
        }
      }
      return path;
    }

    function render() {
      const astar = solveSearch(planner !== "dijkstra");
      const bug2Path = solveBug2();
      gridLayer.replaceChildren();

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const k = key(c, r);
          const isWall = walls.has(k);
          const isStart = c === start.c && r === start.r;
          const isGoal = c === goal.c && r === goal.r;
          const isExplored = planner !== "bug2" && astar.visited.has(k);
          ctx.shape(gridLayer, "rect", {
            x: offX + c * cellW,
            y: offY + r * cellH,
            width: cellW - 2,
            height: cellH - 2,
            rx: 6,
            fill: isWall ? "var(--rob-ink)" : isStart ? "var(--rob-green-soft)" : isGoal ? "var(--rob-amber-soft)" : isExplored ? "var(--rob-sky-soft)" : "var(--rob-card)",
            stroke: "var(--rob-line)",
            "stroke-width": 1,
            style: "cursor:pointer",
            onclick: () => {
              if (isStart || isGoal) return;
              if (walls.has(k)) walls.delete(k);
              else walls.add(k);
              ctx.sfx.pop();
              render();
            },
          });
        }
      }

      ctx.shape(gridLayer, "line", {
        x1: offX + start.c * cellW + cellW / 2,
        y1: offY + start.r * cellH + cellH / 2,
        x2: offX + goal.c * cellW + cellW / 2,
        y2: offY + goal.r * cellH + cellH / 2,
        stroke: "var(--rob-muted)",
        "stroke-width": 2,
        "stroke-dasharray": "5 5",
      });

      if (planner === "bug2" || planner === "both") {
        const d = bug2Path.map((p, i) => `${i === 0 ? "M" : "L"} ${offX + p.c * cellW + cellW / 2 - 4} ${offY + p.r * cellH + cellH / 2 - 4}`).join(" ");
        ctx.shape(gridLayer, "path", { d, fill: "none", stroke: "#ea580c", "stroke-width": 4, "stroke-linecap": "round" });
      }
      if (planner !== "bug2") {
        const d = astar.path.map((p, i) => `${i === 0 ? "M" : "L"} ${offX + p.c * cellW + cellW / 2 + 4} ${offY + p.r * cellH + cellH / 2 + 4}`).join(" ");
        ctx.shape(gridLayer, "path", { d, fill: "none", stroke: "var(--rob-green)", "stroke-width": 4, "stroke-linecap": "round" });
      }

      ctx.shape(gridLayer, "text", { x: offX + start.c * cellW + 18, y: offY + start.r * cellH + 26, "text-anchor": "middle", "font-size": 22, text: "🤖" });
      ctx.shape(gridLayer, "text", { x: offX + goal.c * cellW + 18, y: offY + goal.r * cellH + 26, "text-anchor": "middle", "font-size": 22, text: "🏁" });

      setReadout(ctx, [
        [planner === "dijkstra" ? "Dijkstra Optimal" : "A* Optimal", astar.path.length ? `${astar.path.length - 1} steps` : "Blocked!"],
        ["Cells Explored", `${astar.explored}`],
        ["Bug2 Steps", `${bug2Path.length - 1} steps`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["both", "⚡ A* + Bug2"],
          ["astar", "⭐ A*"],
          ["dijkstra", "🧭 Dijkstra"],
          ["bug2", "🐛 Bug2"],
        ],
        planner,
        (v) => {
          planner = v;
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🧹 Clear Walls", () => {
        walls = new Set();
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("↺ U-Trap Maze", () => {
        walls = new Set(["5,2", "5,3", "5,4", "5,5", "5,6", "8,1", "8,2", "8,3", "8,6", "8,7"]);
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 3.4: Hash Table Chaining vs Linear Probing
  function mountHashTableProbing(ctx) {
    const svg = ctx.svg("Hash table chaining versus linear probing", "0 0 640 400");
    ctx.stage.append(svg);

    const M = 7;
    let mode = "chain"; // "chain" | "probe"
    let keys = [14, 21, 9, 16];
    const extraKeys = [28, 35, 11, 23, 30, 5];
    let extraIdx = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-panel)", stroke: "var(--rob-violet)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      let collisions = 0;

      if (mode === "chain") {
        const buckets = Array.from({ length: M }, () => []);
        keys.forEach((k) => {
          const h = ((k % M) + M) % M;
          if (buckets[h].length > 0) collisions++;
          buckets[h].push(k);
        });

        buckets.forEach((list, b) => {
          const y = 42 + b * 48;
          ctx.shape(layer, "rect", { x: 36, y, width: 88, height: 38, rx: 10, fill: "var(--rob-violet-soft)", stroke: "var(--rob-violet)", "stroke-width": 2 });
          ctx.shape(layer, "text", { x: 80, y: y + 24, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--rob-violet-ink)", text: `Slot ${b}` });
          list.forEach((val, j) => {
            const x = 148 + j * 94;
            if (x > 550) return;
            ctx.shape(layer, "line", { x1: x - 22, y1: y + 19, x2: x, y2: y + 19, stroke: "var(--rob-line-strong)", "stroke-width": 2.4 });
            ctx.shape(layer, "rect", { x, y, width: 72, height: 38, rx: 10, fill: "var(--rob-card)", stroke: "var(--rob-sky)", "stroke-width": 2 });
            ctx.shape(layer, "text", { x: x + 36, y: y + 24, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--rob-ink)", text: String(val) });
          });
        });
      } else {
        const slots = Array(M).fill(null);
        const probeCounts = Array(M).fill(0);
        keys.forEach((k) => {
          const h0 = ((k % M) + M) % M;
          for (let p = 0; p < M; p++) {
            const idx = (h0 + p) % M;
            if (slots[idx] === null) {
              slots[idx] = k;
              probeCounts[idx] = p + 1;
              if (p > 0) collisions++;
              break;
            }
          }
        });

        slots.forEach((val, b) => {
          const y = 42 + b * 48;
          ctx.shape(layer, "rect", { x: 64, y, width: 96, height: 38, rx: 10, fill: "var(--rob-violet-soft)", stroke: "var(--rob-violet)", "stroke-width": 2 });
          ctx.shape(layer, "text", { x: 112, y: y + 24, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--rob-violet-ink)", text: `Index ${b}` });
          ctx.shape(layer, "rect", {
            x: 184,
            y,
            width: 380,
            height: 38,
            rx: 10,
            fill: val !== null ? (probeCounts[b] > 1 ? "var(--rob-amber-soft)" : "var(--rob-green-soft)") : "var(--rob-card)",
            stroke: val !== null ? "var(--rob-accent)" : "var(--rob-line)",
            "stroke-width": 2,
          });
          ctx.shape(layer, "text", {
            x: 374,
            y: y + 24,
            "text-anchor": "middle",
            "font-size": 13.5,
            "font-weight": 800,
            fill: "var(--rob-ink)",
            text: val !== null ? `Key ${val}  (h=${val % M}, probes=${probeCounts[b]})` : "Empty",
          });
        });
      }

      setReadout(ctx, [
        ["Hash Function", `h(k) = k mod ${M}`],
        ["Load Factor α", `${keys.length}/${M} = ${(keys.length / M).toFixed(2)}`],
        ["Collisions", String(collisions)],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["chain", "🔗 Chaining"],
          ["probe", "➡️ Linear Probe"],
        ],
        mode,
        (v) => {
          mode = v;
          ctx.sfx.pop();
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("+ Insert Key", () => {
        if (mode === "probe" && keys.length >= M) {
          ctx.status("Table full (α = 1.0)! Reset or switch to Chaining.", "warn");
          return;
        }
        keys.push(extraKeys[extraIdx % extraKeys.length]);
        extraIdx++;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset Keys", () => {
        keys = [14, 21, 9, 16];
        extraIdx = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 3.5: Finite State Automata (Regex!)
  function mountFsaRegexMachine(ctx) {
    const svg = ctx.svg("Finite state automaton regex matcher", "0 0 640 400");
    ctx.stage.append(svg);

    // DFA accepting strings over {a, b} ending in "ab"
    const STATES = [
      { id: "q0", x: 120, y: 205, accept: false, label: "q₀ (Start)" },
      { id: "q1", x: 320, y: 205, accept: false, label: "q₁ (saw a)" },
      { id: "q2", x: 520, y: 205, accept: true, label: "q₂ (ends ab!)" },
    ];
    const TRANS = {
      q0: { a: "q1", b: "q0" },
      q1: { a: "q1", b: "q2" },
      q2: { a: "q1", b: "q0" },
    };
    let cur = "q0";
    let tape = "";

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-card-alt)", stroke: "var(--rob-accent)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function feed(sym) {
      cur = TRANS[cur][sym];
      tape = (tape + sym).slice(-14);
      if (cur === "q2") playWin(ctx);
      else ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();
      callout(ctx, layer, 320, 42, "Regex DFA: (a|b)*ab  — Tap 'a' or 'b' buttons!", { fontSize: 13 });

      // Transition arrows
      const arcs = [
        { d: "M 155 190 Q 220 140 285 190", lx: 220, ly: 155, txt: "a" },
        { d: "M 355 190 Q 420 140 485 190", lx: 420, ly: 155, txt: "b" },
        { d: "M 485 225 Q 420 275 355 225", lx: 420, ly: 268, txt: "a" },
        { d: "M 498 238 Q 320 340 142 238", lx: 320, ly: 312, txt: "b" },
      ];
      arcs.forEach((ar) => {
        ctx.shape(layer, "path", { d: ar.d, fill: "none", stroke: "var(--rob-line-strong)", "stroke-width": 2.6 });
        callout(ctx, layer, ar.lx, ar.ly, ar.txt, { fontSize: 12, padX: 7, padY: 2 });
      });

      STATES.forEach((st) => {
        const active = cur === st.id;
        if (st.accept) {
          ctx.shape(layer, "circle", { cx: st.x, cy: st.y, r: 44, fill: "none", stroke: "var(--rob-green)", "stroke-width": 2.5 });
        }
        ctx.shape(layer, "circle", {
          cx: st.x,
          cy: st.y,
          r: 36,
          fill: active ? (st.accept ? "var(--rob-green-soft)" : "var(--rob-amber-soft)") : "var(--rob-card)",
          stroke: active ? (st.accept ? "var(--rob-green)" : "var(--rob-amber)") : "var(--rob-ink)",
          "stroke-width": active ? 3.5 : 2,
        });
        ctx.shape(layer, "text", { x: st.x, y: st.y + 5, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--rob-ink)", text: st.id });
        ctx.shape(layer, "text", { x: st.x, y: st.y + 62, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--rob-muted)", text: st.label });
      });

      callout(ctx, layer, 320, 354, `Input Tape: "${tape || "ε"}"  →  ${cur === "q2" ? "ACCEPTED ✅" : "Not Accepted"}`, {
        bg: cur === "q2" ? "var(--rob-green-soft)" : "var(--rob-card)",
        stroke: cur === "q2" ? "var(--rob-green)" : "var(--rob-line)",
        color: cur === "q2" ? "var(--rob-green-ink)" : "var(--rob-ink)",
      });

      setReadout(ctx, [
        ["Current State", cur],
        ["Input String", tape || "ε (empty)"],
        ["Regex Match", cur === "q2" ? "ACCEPTED ✅" : "Rejected"],
      ]);
    }

    ctx.controls.append(
      ctx.btn("Feed 'a'", () => feed("a"), { primary: true }),
      ctx.btn("Feed 'b'", () => feed("b"), { primary: true }),
      ctx.btn("Test \"abab\"", () => {
        cur = "q0";
        tape = "";
        for (const ch of "abab") {
          cur = TRANS[cur][ch];
          tape += ch;
        }
        playWin(ctx);
        render();
      }),
      ctx.btn("↺ Clear Tape", () => {
        cur = "q0";
        tape = "";
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 3.6: Dynamic Programming Grid Paths
  function mountDpGridPaths(ctx) {
    const svg = ctx.svg("Dynamic programming grid path counter", "0 0 640 400");
    ctx.stage.append(svg);

    const rows = 5;
    const cols = 7;
    const blocked = new Set(["1,3", "3,2", "2,4"]);

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-sky-soft)", stroke: "var(--rob-sky)", "stroke-width": 2 });
    const layer = ctx.shape(svg, "g", {});

    function solveDP() {
      const dp = Array.from({ length: rows }, () => Array(cols).fill(0));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          if (blocked.has(`${r},${c}`)) dp[r][c] = 0;
          else if (r === 0 && c === 0) dp[r][c] = 1;
          else dp[r][c] = (r > 0 ? dp[r - 1][c] : 0) + (c > 0 ? dp[r][c - 1] : 0);
        }
      }
      return dp;
    }

    function render() {
      const dp = solveDP();
      layer.replaceChildren();
      const cw = 72;
      const ch = 60;
      const ox = 68;
      const oy = 52;

      callout(ctx, layer, 320, 28, "Tap any grid tile to toggle a wall (Robot moves Right → or Down ↓)", { fontSize: 12 });

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const k = `${r},${c}`;
          const isStart = r === 0 && c === 0;
          const isGoal = r === rows - 1 && c === cols - 1;
          const isWall = blocked.has(k);
          const x = ox + c * cw;
          const y = oy + r * ch;
          const g = ctx.shape(layer, "g", { style: "cursor:pointer" });
          g.addEventListener("click", () => {
            if (isStart || isGoal) return;
            if (blocked.has(k)) blocked.delete(k);
            else blocked.add(k);
            ctx.sfx.pop();
            render();
          });
          ctx.shape(g, "rect", {
            x,
            y,
            width: cw - 6,
            height: ch - 6,
            rx: 10,
            fill: isWall ? "var(--rob-ink)" : isGoal ? "var(--rob-green-soft)" : isStart ? "var(--rob-amber-soft)" : "var(--rob-card)",
            stroke: isGoal ? "var(--rob-green)" : "var(--rob-line)",
            "stroke-width": isGoal ? 2.5 : 1.5,
          });
          ctx.shape(g, "text", {
            x: x + (cw - 6) / 2,
            y: y + 34,
            "text-anchor": "middle",
            "font-size": isWall ? 20 : 16,
            "font-weight": 900,
            fill: isWall ? "var(--rob-card)" : "var(--rob-ink)",
            text: isWall ? "🧱" : String(dp[r][c]),
          });
        }
      }

      const total = dp[rows - 1][cols - 1];
      setReadout(ctx, [
        ["Grid Size", `${rows} × ${cols}`],
        ["Walls Placed", String(blocked.size)],
        ["Unique Paths", `${total} paths`],
      ]);
    }

    ctx.controls.append(
      ctx.btn("🧹 Open All Cells", () => {
        blocked.clear();
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("↺ Default Walls", () => {
        blocked.clear();
        ["1,3", "3,2", "2,4"].forEach((k) => blocked.add(k));
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 3.7 (Preserved): Servo PD / PID Spring-Damper
  function mountPIDRobot(ctx) {
    const svg = ctx.svg("PID wall following and pendulum balance plot", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "wall";
    let kp = 0.55;
    let ki = 0.04;
    let kd = 0.35;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-amber-soft)", stroke: "var(--rob-amber)", "stroke-width": 2 });
    const simLayer = ctx.shape(svg, "g", {});

    function runSimulation() {
      const pts = [];
      let y = mode === "wall" ? 75 : 18;
      let vy = 0;
      let integral = 0;
      let prevErr = y;
      let maxOvershoot = 0;
      for (let t = 0; t <= 120; t++) {
        const target = mode === "wall" ? Math.sin(t * 0.14) * 26 : 0;
        const err = target - y;
        integral = clamp(integral + err * 0.15, -60, 60);
        const deriv = (err - prevErr) / 0.15;
        prevErr = err;
        const u = kp * err + ki * integral + kd * deriv;
        if (mode === "wall") {
          vy = vy * 0.85 + u * 0.25;
          y += vy * 0.25;
        } else {
          vy += (0.28 * y + u * 0.45) * 0.18;
          vy *= 0.96;
          y = clamp(y + vy * 0.25, -45, 45);
        }
        maxOvershoot = Math.max(maxOvershoot, Math.abs(err));
        pts.push({ t, target, y, err });
      }
      return { pts, maxOvershoot, finalErr: Math.abs(pts.at(-1).err) };
    }

    function render() {
      const sim = runSimulation();
      simLayer.replaceChildren();
      ctx.shape(simLayer, "text", {
        x: 320,
        y: 38,
        "text-anchor": "middle",
        "font-size": 15,
        "font-weight": 800,
        fill: "var(--rob-amber-ink)",
        text: `${mode === "wall" ? "🧱 Wavy Wall" : "⚖️ Pendulum"} · Kp=${kp.toFixed(2)} Ki=${ki.toFixed(2)} Kd=${kd.toFixed(2)}`,
      });

      const x0 = 55;
      const y0 = 60;
      const w = 540;
      const h = 230;
      ctx.shape(simLayer, "rect", { x: x0, y: y0, width: w, height: h, rx: 14, fill: "var(--rob-card)", stroke: "var(--rob-line)", "stroke-width": 2 });
      const midY = y0 + h / 2;
      ctx.shape(simLayer, "line", { x1: x0, y1: midY, x2: x0 + w, y2: midY, stroke: "var(--rob-line)", "stroke-width": 1.5 });

      const targetPath = sim.pts.map((p, i) => `${i === 0 ? "M" : "L"} ${(x0 + (i / 120) * w).toFixed(1)} ${(midY - p.target * 1.6).toFixed(1)}`).join(" ");
      const actualPath = sim.pts.map((p, i) => `${i === 0 ? "M" : "L"} ${(x0 + (i / 120) * w).toFixed(1)} ${(midY - p.y * 1.6).toFixed(1)}`).join(" ");

      ctx.shape(simLayer, "path", { d: targetPath, fill: "none", stroke: "var(--rob-muted)", "stroke-width": 3, "stroke-dasharray": "6 4" });
      ctx.shape(simLayer, "path", { d: actualPath, fill: "none", stroke: sim.finalErr < 8 ? "var(--rob-green)" : "var(--rob-coral)", "stroke-width": 4 });

      const last = sim.pts.at(-1);
      ctx.shape(simLayer, "rect", { x: 250, y: 312, width: 140, height: 56, rx: 12, fill: "var(--rob-sky-soft)", stroke: "var(--rob-sky)", "stroke-width": 2 });
      if (mode === "pendulum") {
        const ang = clamp(last.y * 0.025, -0.8, 0.8);
        ctx.shape(simLayer, "line", { x1: 320, y1: 356, x2: 320 + Math.sin(ang) * 44, y2: 356 - Math.cos(ang) * 44, stroke: "var(--rob-coral)", "stroke-width": 6, "stroke-linecap": "round" });
        ctx.shape(simLayer, "circle", { cx: 320, cy: 356, r: 8, fill: "var(--rob-ink)" });
      } else {
        ctx.shape(simLayer, "circle", { cx: 320, cy: 340 + clamp(last.err * 0.25, -14, 14), r: 14, fill: "#0d7a5f" });
        ctx.shape(simLayer, "text", { x: 320, y: 345, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#ffffff", text: "🤖" });
      }

      setReadout(ctx, [
        ["Gains (P/I/D)", `${kp.toFixed(2)} / ${ki.toFixed(2)} / ${kd.toFixed(2)}`],
        ["Peak Error", `${sim.maxOvershoot.toFixed(1)}`],
        ["Steady Error", `${sim.finalErr.toFixed(1)} ${sim.finalErr < 8 ? "✅" : "⚠️"}`],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["wall", "🧱 Wall Corridor"],
          ["pendulum", "⚖️ Pendulum"],
        ],
        mode,
        (v) => {
          mode = v;
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("P-Only", () => { kp = 1.25; ki = 0; kd = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("PID Tuned ✅", () => { kp = 0.65; ki = 0.08; kd = 0.45; playWin(ctx); render(); }, { primary: true }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Kp +0.2", () => { kp = clamp(kp + 0.2, 0.1, 1.8); ctx.sfx.pop(); render(); }),
      ctx.btn("Kd +0.15", () => { kd = clamp(kd + 0.15, 0, 1.2); ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 3.8 (Preserved): 2-Link Arm Forward Kinematics (bounds-safe!)
  function mountArmFK(ctx) {
    const svg = ctx.svg("2-link robotic arm forward kinematics", "0 0 640 400");
    ctx.stage.append(svg);

    const base = { x: 295, y: 205 };
    const L1 = 98;
    const L2 = 77;
    let th1 = -0.75;
    let th2 = 1.05;
    let trail = [];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-violet-soft)", stroke: "var(--rob-violet)", "stroke-width": 2 });
    const armLayer = ctx.shape(svg, "g", {});

    function fk() {
      const j1 = { x: base.x + L1 * Math.cos(th1), y: base.y + L1 * Math.sin(th1) };
      const ee = { x: j1.x + L2 * Math.cos(th1 + th2), y: j1.y + L2 * Math.sin(th1 + th2) };
      return { j1, ee };
    }

    const pInit = fk();
    const h1 = ctx.handle(svg, pInit.j1.x, pInit.j1.y, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "θ₁",
      pulse: true,
      attrs: { "aria-label": "Drag joint 1 angle" },
      onDrag: (x, y) => {
        th1 = Math.atan2(y - base.y, x - base.x);
        recordTrail();
        render();
      },
    });
    const h2 = ctx.handle(svg, pInit.ee.x, pInit.ee.y, {
      color: "#7c3aed",
      r: 13,
      hitR: 24,
      label: "θ₂",
      attrs: { "aria-label": "Drag joint 2 angle" },
      onDrag: (x, y) => {
        const { j1 } = fk();
        th2 = normAngle(Math.atan2(y - j1.y, x - j1.x) - th1);
        recordTrail();
        render();
      },
    });

    function recordTrail() {
      const { ee } = fk();
      trail.push(ee);
      if (trail.length > 90) trail.shift();
    }

    function render() {
      const { j1, ee } = fk();
      moveHandle(h1, j1.x, j1.y);
      moveHandle(h2, ee.x, ee.y);

      armLayer.replaceChildren();
      ctx.shape(armLayer, "circle", { cx: base.x, cy: base.y, r: L1 + L2, fill: "var(--rob-card)", opacity: 0.55, stroke: "var(--rob-violet)", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(armLayer, "circle", { cx: base.x, cy: base.y, r: Math.abs(L1 - L2), fill: "var(--rob-violet-soft)", stroke: "var(--rob-violet)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });

      if (trail.length > 1) {
        ctx.shape(armLayer, "path", {
          d: trail.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(p.x, 1)} ${fmt(p.y, 1)}`).join(" "),
          fill: "none",
          stroke: "var(--rob-amber)",
          "stroke-width": 3,
        });
      }

      ctx.shape(armLayer, "rect", { x: base.x - 24, y: base.y - 8, width: 48, height: 22, rx: 8, fill: "#334155" });
      ctx.shape(armLayer, "line", { x1: base.x, y1: base.y, x2: j1.x, y2: j1.y, stroke: "#0284c7", "stroke-width": 14, "stroke-linecap": "round" });
      ctx.shape(armLayer, "line", { x1: j1.x, y1: j1.y, x2: ee.x, y2: ee.y, stroke: "#7c3aed", "stroke-width": 11, "stroke-linecap": "round" });
      ctx.shape(armLayer, "circle", { cx: base.x, cy: base.y, r: 9, fill: "var(--rob-ink)" });

      setReadout(ctx, [
        ["Joint θ₁ / θ₂", `${Math.round((-th1 * 180) / Math.PI)}° / ${Math.round((-th2 * 180) / Math.PI)}°`],
        ["End-Effector", `(${Math.round(ee.x - base.x)}, ${Math.round(base.y - ee.y)})`],
        ["Annulus Range", `${Math.abs(L1 - L2)}..${L1 + L2}`],
      ]);
    }

    ctx.controls.append(
      ctx.btn("🧹 Clear Pen Trail", () => {
        trail = [];
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("↺ Home Pose", () => {
        th1 = -0.75;
        th2 = 1.05;
        trail = [];
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  // 3.9 (Preserved): 2-Link Arm Inverse Kinematics (bounds-safe!)
  function mountArmIK(ctx) {
    const svg = ctx.svg("2-link robotic arm inverse kinematics", "0 0 640 400");
    ctx.stage.append(svg);

    const base = { x: 295, y: 205 };
    const L1 = 98;
    const L2 = 77;
    let target = { x: 405, y: 155 };
    let elbowSign = -1;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "var(--rob-sky-soft)", stroke: "#4338ca", "stroke-width": 2 });
    const armLayer = ctx.shape(svg, "g", {});

    const starHandle = ctx.handle(svg, target.x, target.y, {
      color: "#eab308",
      r: 14,
      hitR: 24,
      label: "⭐",
      pulse: true,
      attrs: { "aria-label": "Drag IK target star" },
      onDrag: (x, y) => {
        target = { x: clamp(x, 60, 580), y: clamp(y, 45, 360) };
        render();
      },
    });

    function solveIK() {
      const dx = target.x - base.x;
      const dy = target.y - base.y;
      const rRaw = Math.hypot(dx, dy);
      const reachable = rRaw <= L1 + L2 && rRaw >= Math.abs(L1 - L2);
      const r = clamp(rRaw, Math.abs(L1 - L2) + 0.5, L1 + L2 - 0.5);
      const cos2 = clamp((r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
      const th2 = elbowSign * Math.acos(cos2);
      const k1 = L1 + L2 * Math.cos(th2);
      const k2 = L2 * Math.sin(th2);
      const th1 = Math.atan2(dy, dx) - Math.atan2(k2, k1);
      const detJ = Math.abs(L1 * L2 * Math.sin(th2));
      return { th1, th2, reachable, detJ };
    }

    function render() {
      moveHandle(starHandle, target.x, target.y);

      const { th1, th2, reachable, detJ } = solveIK();
      const j1 = { x: base.x + L1 * Math.cos(th1), y: base.y + L1 * Math.sin(th1) };
      const ee = { x: j1.x + L2 * Math.cos(th1 + th2), y: j1.y + L2 * Math.sin(th1 + th2) };

      armLayer.replaceChildren();
      ctx.shape(armLayer, "circle", { cx: base.x, cy: base.y, r: L1 + L2, fill: "var(--rob-card)", opacity: 0.55, stroke: "#818cf8", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(armLayer, "circle", { cx: base.x, cy: base.y, r: Math.abs(L1 - L2), fill: "var(--rob-sky-soft)", stroke: "#818cf8", "stroke-width": 1.5, "stroke-dasharray": "4 4" });

      ctx.shape(armLayer, "line", { x1: base.x, y1: base.y, x2: j1.x, y2: j1.y, stroke: "#0284c7", "stroke-width": 14, "stroke-linecap": "round" });
      ctx.shape(armLayer, "line", { x1: j1.x, y1: j1.y, x2: ee.x, y2: ee.y, stroke: "#4f46e5", "stroke-width": 11, "stroke-linecap": "round" });
      ctx.shape(armLayer, "circle", { cx: base.x, cy: base.y, r: 9, fill: "var(--rob-ink)" });
      ctx.shape(armLayer, "circle", { cx: j1.x, cy: j1.y, r: 8, fill: "#ffffff", stroke: "#0284c7", "stroke-width": 3 });

      const singular = detJ < 1200;
      ctx.status(
        !reachable
          ? "Out of workspace! Clamped to nearest boundary point."
          : singular
            ? "Near Jacobian singularity (arm nearly straight/folded)!"
            : "Analytical IK converged cleanly.",
        !reachable || singular ? "warn" : "good",
      );

      setReadout(ctx, [
        ["IK Branch", elbowSign < 0 ? "Elbow-Up" : "Elbow-Down"],
        ["Solved (θ₁, θ₂)", `(${Math.round((-th1 * 180) / Math.PI)}°, ${Math.round((-th2 * 180) / Math.PI)}°)`],
        ["|det J|", `${Math.round(detJ)} ${singular ? "⚠️" : "✅"}`],
        ["Reachable", reachable ? "Inside ✅" : "Clamped ⚠️"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          ["up", "Elbow-Up"],
          ["down", "Elbow-Down"],
        ],
        "up",
        (v) => {
          elbowSign = v === "up" ? -1 : 1;
          render();
        },
      ),
      ctx.btn("↺ Center Target", () => {
        target = { x: 405, y: 155 };
        ctx.sfx.pop();
        render();
      }),
    );
    render();
  }

  const chapters = [
    {
      id: "quicksort-heapsort-merge",
      tier: "hs",
      icon: "⚡",
      title: "Quicksort, Heapsort & Merge",
      prompt: "Switch sorting algorithms and step through O(n log n) pivot swaps and heap sifts!",
      speech: {
        en: "Quicksort splits around a pivot; heapsort repeatedly extracts the max element!",
        fr: "Le tri rapide sépare autour d'un pivot; le tri par tas extrait le maximum!",
        zh: "快速排序按基准分区，堆排序不断把最大元素移到末尾！",
        yue: "快速排序按基準分區，堆排序每次將最大元素拎去尾！",
      },
      biggerIdea: {
        summary: "Divide-and-conquer sorting cuts N items in half log₂N times, doing linear work per level for O(n log n) speed—thousands of times faster than O(n²) on big data.",
        formula: "T(n) = 2T(n/2) + O(n) = O(n log n)",
        note: "Heapsort guarantees O(n log n) worst-case with O(1) extra memory.",
      },
      mount: mountSortNLogN,
    },
    {
      id: "bfs-dfs-maze",
      tier: "hs",
      icon: "🕸️",
      title: "BFS vs DFS Graph Explorer",
      prompt: "Drag graph nodes and step BFS breadth waves versus DFS deep exploration!",
      speech: {
        en: "Breadth-first search ripples outward layer by layer; depth-first dives down one branch!",
        fr: "Le parcours en largeur avance couche par couche; en profondeur plonge d'abord!",
        zh: "广度优先搜索一层层向外扩展，深度优先则一路走到底再回溯！",
        yue: "廣度優先搜尋逐層向外擴散，深度優先就一條路行到盡頭先回頭！",
      },
      biggerIdea: {
        summary: "BFS uses a Queue to guarantee the fewest-hop shortest path in unweighted graphs, while DFS uses a Stack to trace cycles and topological order.",
        formula: "Time: O(|V| + |E|)   |   BFS guarantees min hops",
        note: "Drag nodes around the canvas and switch between BFS and DFS to compare visit order.",
      },
      mount: mountBfsDfsMaze,
    },
    {
      id: "bug2-astar",
      tier: "hs",
      icon: "🐛",
      title: "Dijkstra, A* & Bug2",
      prompt: "Tap cells to draw walls and compare Bug2 reactive vs A* & Dijkstra paths.",
      speech: {
        en: "Compare Bug2 wall-hugging against A* shortest-path search.",
        fr: "Compare le contournement Bug2 à la recherche optimale A étoile.",
        zh: "对比 Bug2 沿墙绕行与 A星 最优路径规划。",
        yue: "對比 Bug2 貼牆繞行同 A星 最短路徑規劃。",
      },
      biggerIdea: {
        summary: "Bug2 hugs obstacles locally without a map, Dijkstra explores uniformly by cost g(n), and A* adds an admissible heuristic h(n) to steer directly toward the goal.",
        formula: "f(n) = g(n) + h(n)   (h ≤ h* ⇒ Optimal)",
        note: "Notice how A* explores far fewer blue cells than Dijkstra on open grids!",
      },
      mount: mountBug2Astar,
    },
    {
      id: "hash-table-probing",
      tier: "hs",
      icon: "🗄️",
      title: "Hash Table Chaining vs Probe",
      prompt: "Insert keys and switch Chaining vs Linear Probing to see collisions resolve!",
      speech: {
        en: "Hash functions turn keys into bucket indices for near-instant O(1) lookup!",
        fr: "Une fonction de hachage transforme chaque clé en index de case rapide!",
        zh: "哈希函数把键直接映射成桶编号，并在冲突时用拉链或线性探测解决！",
        yue: "雜湊函數將鍵直接映去格仔編號，撞車時可以用鏈表或者線性探測解決！",
      },
      biggerIdea: {
        summary: "When two keys hash to the same slot (a collision), Chaining links them in a bucket list while Linear Probing scans forward for the next open slot.",
        formula: "h(k) = k mod m   |   α = n / m   |   Expected O(1)",
        note: "In Linear Probing, clusters grow quickly once load factor α exceeds 0.7.",
      },
      mount: mountHashTableProbing,
    },
    {
      id: "fsa-regex-machine",
      tier: "hs",
      icon: "🎰",
      title: "Finite Automata & Regex",
      prompt: "Feed letters 'a' and 'b' through a live DFA that recognizes regex (a|b)*ab!",
      speech: {
        en: "A finite automaton hops between states one symbol at a time to match patterns!",
        fr: "Un automate fini change d'état symbole par symbole pour reconnaître un motif!",
        zh: "有限状态自动机每读一个字符就跳转状态，用来识别正则表达式！",
        yue: "有限狀態機每讀一個字元就跳去下一個狀態，用嚟認正則表達式！",
      },
      biggerIdea: {
        summary: "Regular expressions compile into Deterministic Finite Automata (DFAs) with zero memory beyond the current state ID—matching any text in strict O(n) time!",
        formula: "δ : Q × Σ → Q   |   Accept iff δ*(q₀, w) ∈ F",
        note: "Notice how seeing 'a' in q₂ stays near the goal at q₁ instead of resetting to q₀.",
      },
      mount: mountFsaRegexMachine,
    },
    {
      id: "dp-grid-paths",
      tier: "hs",
      icon: "🧮",
      title: "Dynamic Programming Grid",
      prompt: "Tap grid tiles to toggle walls and watch bottom-up DP path counts update live!",
      speech: {
        en: "Dynamic programming remembers subproblem totals from top and left neighbors!",
        fr: "La programmation dynamique additionne les chemins venus du haut et de gauche!",
        zh: "动态规划把上方和左方的路径数加起来，一格一格算出所有走法！",
        yue: "動態規劃將上面同左邊嘅路徑數加埋，逐格計出總共有幾多條路！",
      },
      biggerIdea: {
        summary: "Instead of re-exploring exponential paths, Dynamic Programming fills a table once using the recurrence dp[r][c] = dp[r−1][c] + dp[r][c−1].",
        formula: "dp[r][c] = dp[r−1][c] + dp[r][c−1]  (0 if wall)",
        note: "With zero walls on an m×n grid, the bottom-right count equals C(m+n−2, m−1).",
      },
      mount: mountDpGridPaths,
    },
    {
      id: "pid-robot",
      tier: "hs",
      icon: "⚖️",
      title: "Servo PD/PID Spring-Damper",
      prompt: "Tune Kp, Ki, and Kd gains for smooth wall tracking or pendulum balance!",
      speech: {
        en: "Proportional, integral, and derivative gains keep the robot steady.",
        fr: "Les gains proportionnel, intégral et dérivé stabilisent le robot.",
        zh: "比例、积分与微分控制让机器人平稳巡线与保持平衡。",
        yue: "比例、積分同微分控制令機械人平穩跟牆同平衡。",
      },
      biggerIdea: {
        summary: "PID combines present error (P), accumulated drift (I), and damping rate-of-change (D). Pure P oscillates; adding D acts like a shock absorber.",
        formula: "u(t) = K_p·e(t) + K_i·∫e(τ)dτ + K_d·de/dt",
        note: "Compare P-Only oscillation against PID Tuned on both wavy corridor and pendulum.",
      },
      mount: mountPIDRobot,
    },
    {
      id: "arm-fk",
      tier: "hs",
      icon: "📐",
      title: "Arm Forward Kinematics",
      prompt: "Drag joint handles θ₁ and θ₂ to trace the reachable workspace ring!",
      speech: {
        en: "Joint angles determine where the robot hand lands in space.",
        fr: "Les angles des articulations fixent la position de la pince dans l'espace.",
        zh: "关节角度决定机械臂末端的空间坐标。",
        yue: "關節角度決定機械臂末端嘅空間位置。",
      },
      biggerIdea: {
        summary: "Forward Kinematics maps joint space (θ₁, θ₂) to Cartesian end-effector position (x, y) via trigonometric chaining.",
        formula: "x = L₁cos(θ₁) + L₂cos(θ₁+θ₂)   |   y = L₁sin(θ₁) + L₂sin(θ₁+θ₂)",
        note: "The reachable annulus spans |L₁ − L₂| ≤ r ≤ L₁ + L₂.",
      },
      mount: mountArmFK,
    },
    {
      id: "arm-ik",
      tier: "hs",
      icon: "🎯",
      title: "Arm Inverse Kinematics",
      prompt: "Drag the target star and switch Elbow-Up vs Elbow-Down branches!",
      speech: {
        en: "Inverse kinematics solves the joint angles needed to reach your target star.",
        fr: "La cinématique inverse calcule les angles pour atteindre l'étoile cible.",
        zh: "逆运动学根据目标星位置反解所需的两个关节角。",
        yue: "逆運動學根據目標星位置反算所需嘅關節角度。",
      },
      biggerIdea: {
        summary: "Using the Law of Cosines, a 2-link arm admits up to two valid solutions (Elbow-Up / Elbow-Down) inside its annulus, losing rank at boundary singularities.",
        formula: "cos(θ₂) = (x² + y² − L₁² − L₂²) / (2L₁L₂)   |   |det J| = L₁L₂|sin θ₂|",
        note: "At full extension, Jacobian determinant drops to zero and radial velocity vanishes.",
      },
      mount: mountArmIK,
    },
  ].map((c) => ({ ...c, mount: (ctx) => c.mount(wrapCtx(ctx)) }));

  S.registerUnit("robotics", "u3-algorithms-kinematics", chapters);
})();
