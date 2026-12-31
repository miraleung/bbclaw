/* Parameterized Graph, Grid, Array, Tree, Automaton, SAT, Control & RL Stepper Engine. */
(() => {
  const root = (window.StemEngines = window.StemEngines || {});
  const C = root.common;

  function buildAdj(nodes, edges, directed = false) {
    const adj = new Map();
    for (const n of nodes || []) adj.set(n.id, []);
    for (const e of edges || []) {
      if (!adj.has(e.u) || !adj.has(e.v)) continue;
      const w = Number.isFinite(e.w) ? e.w : 1;
      adj.get(e.u).push({ to: e.v, w, edge: e });
      if (!directed) adj.get(e.v).push({ to: e.u, w, edge: e });
    }
    return adj;
  }

  function graphBfsTrace(nodes, edges, startId, goalId = null) {
    const adj = buildAdj(nodes, edges, false);
    const visited = new Set([startId]);
    const parent = {};
    const dist = { [startId]: 0 };
    const queue = [startId];
    const frames = [{ active: startId, queue: [...queue], visited: [...visited], dist: { ...dist }, parent: { ...parent }, note: `Start BFS at ${startId}` }];

    while (queue.length) {
      const u = queue.shift();
      if (goalId && u === goalId) {
        frames.push({ active: u, queue: [...queue], visited: [...visited], dist: { ...dist }, parent: { ...parent }, found: true, note: `Reached ${goalId} in ${dist[u]} hops` });
        break;
      }
      for (const nb of adj.get(u) || []) {
        if (!visited.has(nb.to)) {
          visited.add(nb.to);
          parent[nb.to] = u;
          dist[nb.to] = dist[u] + 1;
          queue.push(nb.to);
          frames.push({ active: nb.to, from: u, queue: [...queue], visited: [...visited], dist: { ...dist }, parent: { ...parent }, note: `Discover ${nb.to} from ${u} (d=${dist[nb.to]})` });
        }
      }
    }
    return frames;
  }

  function graphDfsTrace(nodes, edges, startId, goalId = null) {
    const adj = buildAdj(nodes, edges, false);
    const visited = new Set();
    const parent = {};
    const stack = [startId];
    const frames = [];
    while (stack.length) {
      const u = stack.pop();
      if (visited.has(u)) continue;
      visited.add(u);
      frames.push({ active: u, stack: [...stack], visited: [...visited], parent: { ...parent }, note: `Visit ${u}` });
      if (goalId && u === goalId) {
        frames.push({ active: u, stack: [...stack], visited: [...visited], parent: { ...parent }, found: true, note: `Found ${goalId}` });
        break;
      }
      const nbs = [...(adj.get(u) || [])].reverse();
      for (const nb of nbs) {
        if (!visited.has(nb.to)) {
          if (parent[nb.to] === undefined) parent[nb.to] = u;
          stack.push(nb.to);
        }
      }
    }
    return frames.length ? frames : [{ active: startId, visited: [startId], parent: {}, note: "DFS ready" }];
  }

  function graphShortestPathTrace(nodes, edges, startId, goalId, useHeuristic = false) {
    const adj = buildAdj(nodes, edges, false);
    const pos = new Map((nodes || []).map((n) => [n.id, n]));
    const h = (id) => {
      if (!useHeuristic || !goalId) return 0;
      const a = pos.get(id);
      const b = pos.get(goalId);
      if (!a || !b) return 0;
      return Math.hypot(b.x - a.x, b.y - a.y) / 60;
    };
    const gScore = {};
    const parent = {};
    for (const n of nodes || []) gScore[n.id] = Infinity;
    gScore[startId] = 0;
    const open = new Set([startId]);
    const closed = new Set();
    const frames = [{ active: startId, visited: [], open: [startId], dist: { ...gScore }, parent: {}, note: `${useHeuristic ? "A*" : "Dijkstra"} start at ${startId}` }];

    while (open.size) {
      let best = null;
      let bestF = Infinity;
      for (const id of open) {
        const f = gScore[id] + h(id);
        if (f < bestF) {
          bestF = f;
          best = id;
        }
      }
      if (!best) break;
      open.delete(best);
      closed.add(best);
      frames.push({ active: best, visited: [...closed], open: [...open], dist: { ...gScore }, parent: { ...parent }, found: best === goalId, note: `Pop ${best} (g=${C.fmt(gScore[best], 1)})` });
      if (best === goalId) break;
      for (const nb of adj.get(best) || []) {
        if (closed.has(nb.to)) continue;
        const cand = gScore[best] + Math.max(0.1, nb.w);
        if (cand < gScore[nb.to]) {
          gScore[nb.to] = cand;
          parent[nb.to] = best;
          open.add(nb.to);
          frames.push({ active: nb.to, from: best, visited: [...closed], open: [...open], dist: { ...gScore }, parent: { ...parent }, note: `Relax ${best}→${nb.to} = ${C.fmt(cand, 1)}` });
        }
      }
    }
    return frames;
  }

  function bellmanFordTrace(nodes, edges, startId) {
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
          frames.push({ active: e.v, from: e.u, dist: { ...dist }, parent: { ...parent }, note: `Pass ${pass}: ${e.u}→${e.v} = ${C.fmt(dist[e.v], 1)}` });
        }
      }
      if (!changed) break;
    }
    const negEdges = [];
    for (const e of edges || []) {
      const w = Number.isFinite(e.w) ? e.w : 1;
      if (Number.isFinite(dist[e.u]) && dist[e.u] + w < dist[e.v]) {
        negEdges.push(e);
      }
    }
    if (negEdges.length) {
      frames.push({
        active: negEdges[0].v,
        from: negEdges[0].u,
        dist: { ...dist },
        parent: { ...parent },
        negCycle: true,
        negEdges,
        note: "Negative-weight cycle detected!",
      });
    } else {
      frames.push({
        dist: { ...dist },
        parent: { ...parent },
        negCycle: false,
        note: "Shortest paths converged (no negative cycle)",
      });
    }
    return frames;
  }

  function kruskalTrace(nodes, edges) {
    const uf = {};
    for (const n of nodes || []) uf[n.id] = n.id;
    const find = (x) => (uf[x] === x ? x : (uf[x] = find(uf[x])));
    const sorted = [...(edges || [])].sort((a, b) => (a.w ?? 1) - (b.w ?? 1));
    const mstEdges = [];
    let totalW = 0;
    const frames = [{ mstEdges: [], totalW: 0, note: "Sort edges by weight" }];
    for (const e of sorted) {
      const ru = find(e.u);
      const rv = find(e.v);
      if (ru !== rv) {
        uf[ru] = rv;
        mstEdges.push(e);
        totalW += e.w ?? 1;
        frames.push({ activeEdge: e, mstEdges: [...mstEdges], totalW, note: `Accept ${e.u}–${e.v} (w=${e.w ?? 1})` });
      } else {
        frames.push({ rejectedEdge: e, mstEdges: [...mstEdges], totalW, note: `Skip ${e.u}–${e.v} (cycle)` });
      }
    }
    return frames;
  }

  function gridAstarTrace(rows, cols, wallsSet, start, goal) {
    const key = (r, c) => `${r},${c}`;
    const inBounds = (r, c) => r >= 0 && r < rows && c >= 0 && c < cols;
    const h = (r, c) => Math.abs(goal.r - r) + Math.abs(goal.c - c);
    const g = { [key(start.r, start.c)]: 0 };
    const parent = {};
    const open = new Set([key(start.r, start.c)]);
    const closed = new Set();
    const frames = [{ visited: [], open: [...open], path: [], note: "Grid A* ready" }];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    while (open.size) {
      let bestK = null;
      let bestF = Infinity;
      for (const k of open) {
        const [r, c] = k.split(",").map(Number);
        const f = (g[k] ?? Infinity) + h(r, c);
        if (f < bestF) {
          bestF = f;
          bestK = k;
        }
      }
      if (!bestK) break;
      open.delete(bestK);
      closed.add(bestK);
      const [cr, cc] = bestK.split(",").map(Number);
      if (cr === goal.r && cc === goal.c) {
        const path = [];
        let cur = bestK;
        while (cur) {
          path.unshift(cur);
          cur = parent[cur];
        }
        frames.push({ visited: [...closed], open: [...open], path, found: true, note: `Path length ${path.length - 1}` });
        break;
      }
      for (const [dr, dc] of dirs) {
        const nr = cr + dr;
        const nc = cc + dc;
        const nk = key(nr, nc);
        if (!inBounds(nr, nc) || wallsSet.has(nk) || closed.has(nk)) continue;
        const cand = (g[bestK] ?? 0) + 1;
        if (cand < (g[nk] ?? Infinity)) {
          g[nk] = cand;
          parent[nk] = bestK;
          open.add(nk);
        }
      }
      frames.push({ visited: [...closed], open: [...open], path: [], active: bestK, note: `Explore (${cr},${cc}) f=${C.fmt(bestF, 0)}` });
    }
    return frames;
  }

  function sortTrace(arrIn, algo = "quick") {
    const a = [...(arrIn || [6, 2, 8, 4, 1, 7, 3, 5])];
    const frames = [{ array: [...a], compare: [], sorted: [], note: `${algo} sort ready` }];
    const push = (compare = [], sorted = [], note = "") =>
      frames.push({ array: [...a], compare, sorted: [...sorted], note });

    if (algo === "bubble") {
      const done = [];
      for (let i = 0; i < a.length; i++) {
        for (let j = 0; j < a.length - 1 - i; j++) {
          push([j, j + 1], done, `Compare [${j}] & [${j + 1}]`);
          if (a[j] > a[j + 1]) {
            [a[j], a[j + 1]] = [a[j + 1], a[j]];
            push([j, j + 1], done, `Swap ${a[j + 1]} ↔ ${a[j]}`);
          }
        }
        done.push(a.length - 1 - i);
      }
      push([], a.map((_, i) => i), "Bubble sort complete");
    } else if (algo === "insertion") {
      for (let i = 1; i < a.length; i++) {
        let j = i;
        while (j > 0 && a[j - 1] > a[j]) {
          push([j - 1, j], [], `Shift ${a[j]} left`);
          [a[j - 1], a[j]] = [a[j], a[j - 1]];
          j--;
        }
      }
      push([], a.map((_, i) => i), "Sorted!");
    } else if (algo === "heap") {
      const n = a.length;
      const heapify = (size, i) => {
        let largest = i;
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        if (l < size && a[l] > a[largest]) largest = l;
        if (r < size && a[r] > a[largest]) largest = r;
        if (largest !== i) {
          push([i, largest], [], `Sift ${a[i]} ↔ ${a[largest]}`);
          [a[i], a[largest]] = [a[largest], a[i]];
          heapify(size, largest);
        }
      };
      for (let i = Math.floor(n / 2) - 1; i >= 0; i--) heapify(n, i);
      const done = [];
      for (let end = n - 1; end > 0; end--) {
        [a[0], a[end]] = [a[end], a[0]];
        done.push(end);
        push([0, end], done, `Extract max ${a[end]}`);
        heapify(end, 0);
      }
      done.push(0);
      push([], done, "Heap sort complete");
    } else {
      // Quicksort
      const done = new Set();
      const qs = (lo, hi) => {
        if (lo >= hi) {
          if (lo === hi) done.add(lo);
          return;
        }
        const piv = a[hi];
        let i = lo;
        for (let j = lo; j < hi; j++) {
          push([j, hi], [...done], `Pivot ${piv}: check ${a[j]}`);
          if (a[j] < piv) {
            [a[i], a[j]] = [a[j], a[i]];
            i++;
          }
        }
        [a[i], a[hi]] = [a[hi], a[i]];
        done.add(i);
        push([i], [...done], `Pivot ${piv} settled at [${i}]`);
        qs(lo, i - 1);
        qs(i + 1, hi);
      };
      qs(0, a.length - 1);
      push([], a.map((_, i) => i), "Quicksort complete");
    }
    return frames;
  }

  function avlInsertTrace(keys) {
    const height = (n) => (n ? n.h : 0);
    const clone = (n) => (n ? { k: n.k, h: n.h, l: clone(n.l), r: clone(n.r) } : null);
    const update = (n) => {
      n.h = 1 + Math.max(height(n.l), height(n.r));
      return n;
    };
    const rotR = (y) => {
      const x = y.l;
      y.l = x.r;
      x.r = update(y);
      return update(x);
    };
    const rotL = (x) => {
      const y = x.r;
      x.r = y.l;
      y.l = update(x);
      return update(y);
    };
    const frames = [];
    let rootNode = null;
    function insert(node, k) {
      if (!node) return { k, h: 1, l: null, r: null };
      if (k < node.k) node.l = insert(node.l, k);
      else if (k > node.k) node.r = insert(node.r, k);
      else return node;
      update(node);
      const bf = height(node.l) - height(node.r);
      if (bf > 1 && k < node.l.k) {
        frames.push({ tree: clone(node), note: `Right-rotate at ${node.k} (LL)` });
        return rotR(node);
      }
      if (bf < -1 && k > node.r.k) {
        frames.push({ tree: clone(node), note: `Left-rotate at ${node.k} (RR)` });
        return rotL(node);
      }
      if (bf > 1 && k > node.l.k) {
        node.l = rotL(node.l);
        frames.push({ tree: clone(node), note: `Left-Right rotate at ${node.k}` });
        return rotR(node);
      }
      if (bf < -1 && k < node.r.k) {
        node.r = rotR(node.r);
        frames.push({ tree: clone(node), note: `Right-Left rotate at ${node.k}` });
        return rotL(node);
      }
      return node;
    }
    for (const k of keys || [30, 20, 10, 25, 40, 50, 22]) {
      rootNode = insert(rootNode, k);
      frames.push({ tree: clone(rootNode), inserted: k, note: `Inserted ${k}` });
    }
    return frames;
  }

  function dpllSatTrace(clauses, numVars = 3) {
    const frames = [];
    function solve(assign, note) {
      frames.push({ assign: { ...assign }, note });
      let allSat = true;
      for (const cl of clauses) {
        let sat = false;
        let unassigned = [];
        for (const lit of cl) {
          const v = Math.abs(lit);
          const val = assign[v];
          if (val === undefined) unassigned.push(lit);
          else if ((lit > 0 && val) || (lit < 0 && !val)) sat = true;
        }
        if (!sat) {
          allSat = false;
          if (unassigned.length === 0) {
            frames.push({ assign: { ...assign }, conflict: true, note: `Conflict on (${cl.join(" ∨ ")})` });
            return false;
          }
          if (unassigned.length === 1) {
            const unit = unassigned[0];
            return solve({ ...assign, [Math.abs(unit)]: unit > 0 }, `Unit propagate x${Math.abs(unit)}=${unit > 0}`);
          }
        }
      }
      if (allSat) {
        frames.push({ assign: { ...assign }, solved: true, note: "SAT! All clauses satisfied" });
        return true;
      }
      for (let v = 1; v <= numVars; v++) {
        if (assign[v] === undefined) {
          if (solve({ ...assign, [v]: true }, `Branch x${v}=T`)) return true;
          return solve({ ...assign, [v]: false }, `Backtrack x${v}=F`);
        }
      }
      return false;
    }
    solve({}, "Start DPLL");
    return frames;
  }

  function turingTrace(tapeIn, rules, maxSteps = 24) {
    const tape = [...(tapeIn || ["1", "0", "1", "_"])];
    let head = 0;
    let state = "q0";
    const frames = [{ tape: [...tape], head, state, note: "Tape start" }];
    for (let step = 0; step < maxSteps; step++) {
      const sym = tape[head] ?? "_";
      const rule = rules?.[state]?.[sym];
      if (!rule) {
        frames.push({ tape: [...tape], head, state, halted: true, note: `Halt in ${state} on '${sym}'` });
        break;
      }
      tape[head] = rule.write ?? sym;
      state = rule.next ?? state;
      head = C.clamp(head + (rule.move === "L" ? -1 : rule.move === "R" ? 1 : 0), 0, tape.length - 1);
      frames.push({ tape: [...tape], head, state, note: `Write ${rule.write}, move ${rule.move || "S"} → ${state}` });
    }
    return frames;
  }

  // Control, Robotics & RL Step Helpers
  function pidStep(state, setpoint, dt = 0.05, gains = {}) {
    const kp = gains.kp ?? 2.0;
    const ki = gains.ki ?? 0.4;
    const kd = gains.kd ?? 0.6;
    const err = setpoint - state.y;
    const integral = C.clamp((state.integral || 0) + err * dt, -50, 50);
    const deriv = C.safeDiv(err - (state.prevErr ?? err), dt, 0);
    const u = kp * err + ki * integral + kd * deriv;
    const y = state.y + state.vy * dt;
    const vy = state.vy + (u - 0.35 * state.vy) * dt;
    return { y, vy, integral, prevErr: err, u, err };
  }

  function purePursuitStep(pose, path, lookahead = 40, speed = 4, dt = 0.2) {
    let target = path[path.length - 1] || pose;
    for (const pt of path) {
      if (Math.hypot(pt.x - pose.x, pt.y - pose.y) >= lookahead) {
        target = pt;
        break;
      }
    }
    const dx = target.x - pose.x;
    const dy = target.y - pose.y;
    const alpha = Math.atan2(dy, dx) - pose.theta;
    const ld = Math.max(10, Math.hypot(dx, dy));
    const curvature = (2 * Math.sin(alpha)) / ld;
    const nextTheta = pose.theta + speed * curvature * dt;
    return {
      x: pose.x + speed * Math.cos(nextTheta),
      y: pose.y + speed * Math.sin(nextTheta),
      theta: nextTheta,
      target,
      curvature,
    };
  }

  function ekfPredictUpdate(bel, u, zMeas) {
    const muPred = bel.mu + u;
    const varPred = Math.max(1e-4, bel.var + (bel.q ?? 0.4));
    const r = Math.max(1e-4, bel.r ?? 0.8);
    const k = C.safeDiv(varPred, varPred + r, 0.5);
    const muPost = muPred + k * (zMeas - muPred);
    const varPost = Math.max(1e-4, (1 - k) * varPred);
    return { mu: muPost, var: varPost, gain: k, muPred, varPred };
  }

  function mdpValueIteration(states, actions, transitionFn, gamma = 0.9, iters = 1) {
    let V = { ...(states.V || {}) };
    for (let k = 0; k < iters; k++) {
      const next = {};
      for (const s of states.ids || Object.keys(V)) {
        let best = -Infinity;
        for (const a of actions) {
          const outcomes = transitionFn(s, a) || [];
          let q = 0;
          for (const o of outcomes) q += o.p * (o.r + gamma * (V[o.next] ?? 0));
          if (q > best) best = q;
        }
        next[s] = Number.isFinite(best) ? best : 0;
      }
      V = next;
    }
    return V;
  }

  function create(ctx, config = {}) {
    const svg = ctx.svg(config.ariaLabel || config.title || "Algorithm stepper", "0 0 640 400");
    ctx.stage.append(svg);

    const firstAlg = config.algorithms?.[0];
    const defaultAlgo =
      typeof firstAlg === "string"
        ? firstAlg
        : Array.isArray(firstAlg)
          ? firstAlg[0]
          : firstAlg?.value ?? firstAlg?.id ?? "bfs";

    const state = {
      algo: String(config.algo || defaultAlgo || "bfs"),
      playing: false,
      stepIdx: 0,
      speedMs: config.speedMs || 520,
      nodes: (config.nodes || [
        { id: "A", x: 110, y: 200 },
        { id: "B", x: 240, y: 95 },
        { id: "C", x: 240, y: 305 },
        { id: "D", x: 400, y: 95 },
        { id: "E", x: 400, y: 305 },
        { id: "F", x: 530, y: 200 },
      ]).map((n) => ({ ...n })),
      edges: (config.edges || [
        { u: "A", v: "B", w: 2 },
        { u: "A", v: "C", w: 4 },
        { u: "B", v: "C", w: 1 },
        { u: "B", v: "D", w: 5 },
        { u: "C", v: "E", w: 3 },
        { u: "D", v: "E", w: 2 },
        { u: "D", v: "F", w: 2 },
        { u: "E", v: "F", w: 3 },
      ]).map((e) => ({ ...e })),
      array: [...(config.array || [7, 3, 9, 2, 6, 1, 8, 4])],
      grid: config.grid || { rows: 6, cols: 9, walls: new Set(["2,3", "3,3", "4,3"]), start: { r: 2, c: 1 }, goal: { r: 2, c: 7 } },
      tape: [...(config.tape || ["1", "0", "1", "1", "_"])],
      startId: config.startId || "A",
      goalId: config.goalId || "F",
      frames: [],
    };

    const layer = C.svgEl(ctx, svg, "g");
    const handleLayer = C.svgEl(ctx, svg, "g");
    const handleCache = new Map();
    let timerId = null;

    function rebuildFrames() {
      const algo = String(state.algo || "");
      if (typeof config.buildFrames === "function") {
        state.frames = config.buildFrames(state) || [];
      } else if (algo === "dfs") {
        state.frames = graphDfsTrace(state.nodes, state.edges, state.startId, state.goalId);
      } else if (algo === "dijkstra") {
        state.frames = graphShortestPathTrace(state.nodes, state.edges, state.startId, state.goalId, false);
      } else if (algo === "astar") {
        state.frames = graphShortestPathTrace(state.nodes, state.edges, state.startId, state.goalId, true);
      } else if (algo === "bellman") {
        state.frames = bellmanFordTrace(state.nodes, state.edges, state.startId);
      } else if (algo === "kruskal") {
        state.frames = kruskalTrace(state.nodes, state.edges);
      } else if (algo === "gridAstar") {
        state.frames = gridAstarTrace(state.grid.rows, state.grid.cols, state.grid.walls, state.grid.start, state.grid.goal);
      } else if (algo.startsWith("sort")) {
        const sType = algo.split(":")[1] || "quick";
        state.frames = sortTrace(state.array, sType);
      } else if (algo === "avl") {
        state.frames = avlInsertTrace(config.keys || [30, 20, 10, 25, 40, 50, 22]);
      } else {
        state.frames = graphBfsTrace(state.nodes, state.edges, state.startId, state.goalId);
      }
      if (!state.frames.length) state.frames = [{ note: "Ready" }];
      state.stepIdx = C.clamp(state.stepIdx, 0, state.frames.length - 1);
    }

    function stopTimer() {
      if (timerId) {
        clearInterval(timerId);
        timerId = null;
      }
      state.playing = false;
    }

    function render() {
      layer.replaceChildren();
      const activeHandles = new Set();
      const frame = state.frames[state.stepIdx] || {};

      if (state.algo === "gridAstar") {
        const { rows, cols, walls, start, goal } = state.grid;
        const padX = 52;
        const padY = 26;
        const cellW = Math.min(58, (640 - padX * 2) / cols);
        const cellH = Math.min(56, (400 - padY * 2) / rows);
        const offX = (640 - cols * cellW) * 0.5;
        const offY = (400 - rows * cellH) * 0.5;
        const visSet = new Set(frame.visited || []);
        const openSet = new Set(frame.open || []);
        const pathSet = new Set(frame.path || []);

        for (let r = 0; r < rows; r++) {
          for (let c = 0; c < cols; c++) {
            const k = `${r},${c}`;
            const isStart = r === start.r && c === start.c;
            const isGoal = r === goal.r && c === goal.c;
            const isWall = walls.has(k);
            let fill = "var(--surface-lowest, var(--surface))";
            if (isWall) fill = "var(--ink)";
            else if (pathSet.has(k)) fill = "var(--yellow-soft, #FDECC8)";
            else if (visSet.has(k)) fill = "var(--soft)";
            else if (openSet.has(k)) fill = "var(--sky-soft, #D9EFFD)";
            const rect = C.svgEl(ctx, layer, "rect", {
              x: C.fmt(offX + c * cellW, 1),
              y: C.fmt(offY + r * cellH, 1),
              width: C.fmt(cellW - 2, 1),
              height: C.fmt(cellH - 2, 1),
              rx: 6,
              fill,
              stroke: pathSet.has(k) ? "var(--yellow, #E5A018)" : "var(--line)",
              "stroke-width": pathSet.has(k) ? 2.4 : 1.2,
              style: "cursor:pointer",
            });
            rect.addEventListener("click", () => {
              if (isStart || isGoal) return;
              if (walls.has(k)) walls.delete(k);
              else walls.add(k);
              ctx.sfx?.pop?.();
              rebuildFrames();
              render();
            });
            if (isStart || isGoal) {
              C.svgEl(
                ctx,
                layer,
                "text",
                {
                  x: C.fmt(offX + (c + 0.5) * cellW, 1),
                  y: C.fmt(offY + (r + 0.5) * cellH + 5, 1),
                  "text-anchor": "middle",
                  "font-size": 14,
                  "font-weight": 900,
                  fill: isStart ? "var(--accent)" : "var(--coral, #DC5434)",
                },
                isStart ? "S" : "G",
              );
            }
          }
        }
      } else if (String(state.algo || "").startsWith("sort")) {
        const arr = frame.array || state.array;
        const maxV = Math.max(1, ...arr);
        const cmp = new Set(frame.compare || []);
        const done = new Set(frame.sorted || []);
        const bw = Math.min(54, 520 / arr.length);
        const gap = 8;
        const totalW = arr.length * (bw + gap) - gap;
        const startX = (640 - totalW) * 0.5;
        arr.forEach((v, idx) => {
          const h = (v / maxV) * 260;
          const x = startX + idx * (bw + gap);
          const y = 338 - h;
          const fill = cmp.has(idx) ? "var(--coral, #DC5434)" : done.has(idx) ? "var(--success, #15803D)" : "var(--accent)";
          C.svgEl(ctx, layer, "rect", {
            x: C.fmt(x, 1),
            y: C.fmt(y, 1),
            width: C.fmt(bw, 1),
            height: C.fmt(h, 1),
            rx: 6,
            fill,
            opacity: 0.88,
          });
          C.svgEl(
            ctx,
            layer,
            "text",
            {
              x: C.fmt(x + bw * 0.5, 1),
              y: C.fmt(y - 8, 1),
              "text-anchor": "middle",
              "font-size": 13,
              "font-weight": 800,
              fill: "var(--ink)",
            },
            String(v),
          );
        });
      } else if (state.algo === "avl") {
        const drawTree = (node, x, y, dx) => {
          if (!node) return;
          if (node.l) {
            C.svgEl(ctx, layer, "line", { x1: x, y1: y, x2: x - dx, y2: y + 72, stroke: "var(--line-strong, var(--muted))", "stroke-width": 2 });
            drawTree(node.l, x - dx, y + 72, dx * 0.52);
          }
          if (node.r) {
            C.svgEl(ctx, layer, "line", { x1: x, y1: y, x2: x + dx, y2: y + 72, stroke: "var(--line-strong, var(--muted))", "stroke-width": 2 });
            drawTree(node.r, x + dx, y + 72, dx * 0.52);
          }
          C.svgEl(ctx, layer, "circle", {
            cx: C.fmt(x, 1),
            cy: C.fmt(y, 1),
            r: 20,
            fill: node.k === frame.inserted ? "var(--soft)" : "var(--surface-lowest, var(--surface))",
            stroke: "var(--accent)",
            "stroke-width": 2.4,
          });
          C.svgEl(
            ctx,
            layer,
            "text",
            { x: C.fmt(x, 1), y: C.fmt(y + 5, 1), "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" },
            String(node.k),
          );
        };
        drawTree(frame.tree, 320, 56, 130);
      } else {
        // Graph rendering with draggable nodes
        const pos = new Map(state.nodes.map((n) => [n.id, n]));
        const visSet = new Set(frame.visited || []);
        const mstSet = new Set((frame.mstEdges || []).map((e) => `${e.u}-${e.v}`));
        const negSet = new Set((frame.negEdges || []).map((e) => `${e.u}-${e.v}`));
        const directed = Boolean(config.directed || state.algo === "bellman");
        const markerId = "algo-arrow-" + Math.random().toString(36).slice(2, 7);
        if (directed) {
          const defs = C.svgEl(ctx, layer, "defs");
          const mk = C.svgEl(ctx, defs, "marker", {
            id: markerId,
            viewBox: "0 0 10 10",
            refX: 9,
            refY: 5,
            markerWidth: 6,
            markerHeight: 6,
            orient: "auto-start-reverse",
          });
          C.svgEl(ctx, mk, "path", { d: "M 0 1 L 10 5 L 0 9 z", fill: "var(--line-strong, var(--ink))" });
        }

        for (const e of state.edges) {
          const u = pos.get(e.u);
          const v = pos.get(e.v);
          if (!u || !v) continue;
          const isNeg = negSet.has(`${e.u}-${e.v}`);
          const isMst = mstSet.has(`${e.u}-${e.v}`);
          const isTree = frame.parent && (frame.parent[e.v] === e.u || (!directed && frame.parent[e.u] === e.v));
          const stroke = isNeg
            ? "var(--coral, #DC5434)"
            : isMst || isTree
              ? "var(--accent)"
              : "var(--line-strong, var(--line))";
          let x2 = v.x;
          let y2 = v.y;
          if (directed) {
            const dx = v.x - u.x;
            const dy = v.y - u.y;
            const len = Math.hypot(dx, dy) || 1;
            const trim = Math.min(22, len * 0.4);
            x2 = v.x - (dx / len) * trim;
            y2 = v.y - (dy / len) * trim;
          }
          C.svgEl(ctx, layer, "line", {
            x1: C.fmt(u.x, 1),
            y1: C.fmt(u.y, 1),
            x2: C.fmt(x2, 1),
            y2: C.fmt(y2, 1),
            stroke,
            "stroke-width": isNeg ? 4.5 : isMst || isTree ? 4 : 2,
            "marker-end": directed ? `url(#${markerId})` : null,
          });
          C.callout(ctx, layer, 0.5 * (u.x + v.x), 0.5 * (u.y + v.y), String(e.w ?? 1), {
            fontSize: 10.5,
            padX: 6,
            padY: 3,
          });
        }

        for (const n of state.nodes) {
          n.x = C.clamp(n.x, 36, 604);
          n.y = C.clamp(n.y, 36, 364);
          const isActive = frame.active === n.id;
          const isVisited = visSet.has(n.id);
          const col = isActive ? "var(--coral, #DC5434)" : isVisited ? "var(--accent)" : "var(--sky, #0284C7)";
          const key = "node-" + n.id;
          activeHandles.add(key);
          C.syncHandle(ctx, handleLayer, handleCache, key, n.x, n.y, {
            color: col,
            r: 17,
            hitR: 25,
            label: n.id,
            onDrag: (nx, ny) => {
              n.x = C.clamp(nx, 36, 604);
              n.y = C.clamp(ny, 36, 364);
              if (state.algo === "astar") rebuildFrames();
              render();
            },
          });
          const dVal = frame.dist?.[n.id];
          if (dVal !== undefined && Number.isFinite(dVal)) {
            C.callout(ctx, layer, n.x, n.y - 30, `d=${C.fmt(dVal, 1)}`, { fontSize: 10, padX: 5, padY: 2 });
          }
        }
      }

      C.pruneHandles(handleCache, activeHandles);

      if (typeof config.onDraw === "function") {
        config.onDraw({ ctx, svg, layer, state, frame });
      }

      ctx.status?.(C.sanitizeText(frame.note || `Step ${state.stepIdx + 1}/${state.frames.length}`, ""));
      C.readout(ctx, [
        ["Step", `${state.stepIdx + 1} / ${state.frames.length}`],
        ["Mode", String(state.algo || "bfs").toUpperCase()],
        ["Status", C.sanitizeText(frame.note || "Ready", "Ready")],
      ]);
    }

    function stepForward() {
      if (state.stepIdx < state.frames.length - 1) {
        state.stepIdx++;
      } else {
        stopTimer();
      }
      render();
    }

    function togglePlay() {
      if (state.playing) {
        stopTimer();
        render();
        return;
      }
      if (state.stepIdx >= state.frames.length - 1) state.stepIdx = 0;
      state.playing = true;
      timerId = setInterval(stepForward, state.speedMs);
      render();
    }

    if (ctx.onCleanup) ctx.onCleanup(stopTimer);

    if (Array.isArray(config.algorithms) && config.algorithms.length && ctx.chipGroup) {
      const normalizedAlgos = config.algorithms.map((a) =>
        typeof a === "string"
          ? { value: a, label: a }
          : Array.isArray(a)
            ? { value: a[0], label: a[1] ?? a[0] }
            : { ...a, value: a.value ?? a.id ?? a.label ?? "", label: a.label ?? a.id ?? a.value ?? "" },
      );
      ctx.controls.append(
        ctx.chipGroup(normalizedAlgos, state.algo, (val) => {
          stopTimer();
          state.algo = String(val || defaultAlgo);
          state.stepIdx = 0;
          rebuildFrames();
          render();
        }),
      );
    }

    if (ctx.btn) {
      ctx.controls.append(
        ctx.btn("▶ Play / Pause", () => {
          ctx.sfx?.pop?.();
          togglePlay();
        }, { primary: true }),
        ctx.btn("Step →", () => {
          stopTimer();
          ctx.sfx?.pop?.();
          stepForward();
        }),
        ctx.btn("↺ Reset", () => {
          stopTimer();
          ctx.sfx?.pop?.();
          state.stepIdx = 0;
          rebuildFrames();
          render();
        }),
      );
    }

    rebuildFrames();
    render();

    return {
      svg,
      render,
      stepForward,
      togglePlay,
      getState: () => state,
      destroy: () => {
        stopTimer();
        svg.remove();
      },
    };
  }

  root.algo = {
    create,
    graphBfsTrace,
    graphDfsTrace,
    graphShortestPathTrace,
    bellmanFordTrace,
    kruskalTrace,
    gridAstarTrace,
    sortTrace,
    avlInsertTrace,
    dpllSatTrace,
    turingTrace,
    pidStep,
    purePursuitStep,
    ekfPredictUpdate,
    mdpValueIteration,
  };
})();
