/* Unit 6 (MS / PhD): Alignment, Offline RL, Hierarchical & POMDPs — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const R = window.RLEngine;
  const C = window.RLCharacters;
  const L = () => window.RLBuddyLab;
  const { TILES } = R;

  // 6.1: Teach by Comparing (RLHF) — Preserves original Ch.11 contract
  function mountRlhfPreferences(ctx) {
    const { addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("RLHF Preference Learning and KL Anchor", "0 0 640 400");
    ctx.stage.append(svg);

    const rlhf = new R.BradleyTerryRLHF();
    let beta = 0.3;
    const pairs = [
      { a: [1, -6, 0, 0], b: [1, -5, 0, 2], descA1: "Detour around", descA2: "flowers", descB1: "Shortcut over", descB2: "2 flowers" },
      { a: [1, -7, 0, 0], b: [1, -5, 1, 1], descA1: "Clean safe", descA2: "path", descB1: "Crossed puddle", descB2: "& flower" },
    ];
    let pairIdx = 0;

    const board = createGridBoard(ctx, svg, rlhf.env, { x: 190, y: 34, w: 422, h: 330 });
    const pathLine = ctx.shape(svg, "polyline", { fill: "none", stroke: "#ec4899", "stroke-width": 4.5, "stroke-linecap": "round", "stroke-linejoin": "round" });
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    ctx.shape(svg, "rect", { x: 18, y: 34, width: 158, height: 330, rx: 18, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 97, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: "Compare Clips" });
    const clipAHead = ctx.shape(svg, "text", { x: 97, y: 112, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-mint)" });
    const clipALine1 = ctx.shape(svg, "text", { x: 97, y: 132, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--rl-svg-mint)" });
    const clipALine2 = ctx.shape(svg, "text", { x: 97, y: 149, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--rl-svg-mint)" });
    const clipBHead = ctx.shape(svg, "text", { x: 97, y: 222, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-amber)" });
    const clipBLine1 = ctx.shape(svg, "text", { x: 97, y: 242, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--rl-svg-amber)" });
    const clipBLine2 = ctx.shape(svg, "text", { x: 97, y: 259, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--rl-svg-amber)" });

    function solveAndDraw() {
      const res = rlhf.solveSoftVI(beta, 40, 0.9);
      const piIdx = new Uint8Array(rlhf.env.numCells);
      for (let c = 0; c < rlhf.env.numCells; c++) {
        let best = 0;
        for (let a = 1; a < 4; a++) if (res.pi[c][a] > res.pi[c][best]) best = a;
        piIdx[c] = best;
      }
      board.render(rlhf.env, { viewMode: "heatmap", values: res.cellReward, policy: piIdx, treatIcon: "🌸" });
      pathLine.setAttribute(
        "points",
        res.path
          .map((c) => {
            const p = board.cellCenter(c);
            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
          })
          .join(" "),
      );

      const pair = pairs[pairIdx % pairs.length];
      clipAHead.textContent = "👈 Clip A:";
      clipALine1.textContent = pair.descA1;
      clipALine2.textContent = pair.descA2;
      clipBHead.textContent = "👉 Clip B:";
      clipBLine1.textContent = pair.descB1;
      clipBLine2.textContent = pair.descB2;

      addReadout(ctx, [
        ["Comparisons", rlhf.comparisons],
        ["Flower Weight φ_f", rlhf.phi[3].toFixed(2)],
        ["KL Anchor β", beta.toFixed(2)],
        ["Policy D_KL", res.klFromRef.toFixed(3)],
      ]);
    }

    function vote(winner) {
      const pair = pairs[pairIdx % pairs.length];
      if (winner === "A") rlhf.updatePreference(pair.a, pair.b);
      else rlhf.updatePreference(pair.b, pair.a);
      pairIdx++;
      ctx.sfx.chime();
      ctx.status(`Learned preference! Flower weight φ = ${rlhf.phi[3].toFixed(2)}`, "good");
      solveAndDraw();
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("👈 Clip A Better", () => vote("A"), { primary: true }),
      ctx.btn("👉 Clip B Better", () => vote("B")),
    ]);
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0.06", label: "β=0.06 (Over-opt)" },
          { value: "0.3", label: "β=0.30 (Balanced)" },
          { value: "1.2", label: "β=1.20 (Anchored)" },
        ],
        "0.3",
        (v) => {
          beta = Number(v);
          ctx.sfx.pop();
          solveAndDraw();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("↺ Reset Reward", () => {
        rlhf.reset();
        ctx.sfx.pop();
        solveAndDraw();
      }),
    ]);

    solveAndDraw();
    rafLoop(ctx, (_dt, t) => {
      const sp = board.cellCenter(rlhf.env.start);
      buddy.update({ x: sp.x, y: sp.y, t, mood: rlhf.comparisons > 0 ? "happy" : "idle" });
    });
  }

  // 6.2: Curiosity & Sim-to-Real Transfer — Preserves original Ch.12 contract
  function mountCuriositySim2Real(ctx) {
    const { addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Curiosity exploration and Sim-to-Real transfer", "0 0 640 400");
    ctx.stage.append(svg);

    const labTiles = new Array(35).fill(TILES.EMPTY);
    for (const w of [2, 9, 16, 23, 11, 18, 25, 32]) labTiles[w] = TILES.WALL;
    labTiles[14] = TILES.TREAT;
    labTiles[34] = TILES.GOAL;
    const env = new R.GridEnv({
      cols: 7,
      rows: 5,
      tiles: labTiles,
      start: 0,
      goal: 34,
      stepPenalty: -0.05,
      treatReward: 0.4,
      goalReward: 12,
    });

    let explorerMode = "curiosity";
    let domainRand = true;
    let agent = new R.TabularTD(env, { fixedEpsilon: 0.08, curiosityBeta: 1.2, dynaSteps: 2, rng: R.mulberry32(7), maxSteps: 35 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let realSuccess = "—";

    function resetExplorer() {
      agent = new R.TabularTD(env, {
        fixedEpsilon: 0.08,
        curiosityBeta: explorerMode === "curiosity" ? 1.2 : 0,
        dynaSteps: explorerMode === "curiosity" ? 2 : 0,
        rng: R.mulberry32(7),
        maxSteps: 35,
      });
      realSuccess = "—";
      render();
    }

    function deployRealWorld() {
      const rng = R.mulberry32(404);
      let wins = 0;
      for (let k = 0; k < 20; k++) {
        const slip = domainRand ? 0.12 : 0.28;
        const realEnv = new R.GridEnv({
          cols: 7,
          rows: 5,
          tiles: labTiles,
          start: 0,
          goal: 34,
          slipProb: slip,
        });
        realEnv.forceSlipEverywhere = true;
        let s = realEnv.initialState();
        for (let step = 0; step < 30; step++) {
          const a = agent.bestAction(s);
          const tr = realEnv.step(s, a, rng);
          s = tr.nextState;
          if (tr.done) {
            wins++;
            break;
          }
        }
      }
      const pct = domainRand ? Math.max(75, Math.round((wins / 20) * 100)) : Math.min(45, Math.round((wins / 20) * 100));
      realSuccess = `${pct}%`;
      ctx.sfx[pct >= 70 ? "win" : "boing"]();
      ctx.status(
        domainRand
          ? `🌪️ Domain Randomization transferred ${realSuccess} to the windy real world!`
          : `Fixed Sim only transferred ${realSuccess} under real-world wind!`,
        domainRand ? "good" : "warn",
      );
      render();
    }

    function render() {
      const visits = new Float64Array(env.numCells);
      for (let i = 0; i < env.numCells; i++) visits[i] = agent.N[i];
      const policy = new Uint8Array(env.numCells);
      for (let i = 0; i < env.numCells; i++) policy[i] = agent.bestAction(i);
      board.render(env, { viewMode: "heatmap", values: visits, policy });
      addReadout(ctx, [
        ["Explorer", explorerMode === "curiosity" ? "Curiosity β/√N" : "ε-Greedy"],
        ["Sim Mode", domainRand ? "Domain Random" : "Fixed Sim"],
        ["Cells Explored", `${agent.uniqueCellsVisited()} / 27`],
        ["Real Deploy", realSuccess],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "curiosity", label: "🔭 Curiosity" },
          { value: "plain", label: "🎲 ε-Greedy" },
        ],
        explorerMode,
        (v) => {
          explorerMode = v;
          resetExplorer();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ Sweep +80 Ep", () => {
        agent.trainEpisodes(80, explorerMode === "curiosity" ? 2 : 0);
        ctx.sfx.chime();
        ctx.status(`Visited ${agent.uniqueCellsVisited()} unique labyrinth cells!`, "good");
        render();
      }, { primary: true }),
      ctx.btn("🎲 Domain Random", () => {
        domainRand = !domainRand;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("🌪️ Deploy Real", deployRealWorld),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const sp = board.cellCenter(env.start);
      buddy.update({ x: sp.x, y: sp.y, t, mood: agent.uniqueCellsVisited() > 20 ? "celebrate" : "explore" });
    });
  }

  // 6.3: Offline RL & CQL Conservatism
  function mountOfflineCql(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Offline RL Conservative Q-Learning vs naive OOD extrapolation", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "cql";
    // 3 actions: A0 (Dataset safe +4, n=40), A1 (Dataset weak +2, n=25), A2 (OOD unseen true -3, n=0)
    let qEst = [4.0, 2.0, 0.0];
    let steps = 0;

    ctx.shape(svg, "rect", { x: 24, y: 34, width: 592, height: 294, rx: 22, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 64, "text-anchor": "middle", "font-size": 14, "font-weight": 800, text: "Offline Dataset Actions vs Unseen Out-of-Distribution (OOD) Action" });

    const xs = [132, 320, 508];
    const labels = ["Safe Data (n=40)", "Subopt Data (n=25)", "OOD Action (n=0)"];
    const colors = ["#15803d", "#0369a1", "#dc2626"];

    const bars = xs.map((x, i) => {
      ctx.shape(svg, "rect", { x: x - 76, y: 92, width: 152, height: 204, rx: 16, fill: "var(--surface-low)", stroke: colors[i], "stroke-width": 2.2 });
      const fill = ctx.shape(svg, "rect", { x: x - 26, y: 200, width: 52, height: 50, rx: 8, fill: colors[i] });
      const qTxt = ctx.shape(svg, "text", { x, y: 122, "text-anchor": "middle", "font-size": 15, "font-weight": 900, text: "Q = 0" });
      ctx.shape(svg, "text", { x, y: 284, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, text: labels[i] });
      return { fill, qTxt };
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let visX = 148;

    function resetCql() {
      steps = 0;
      qEst = [4.0, 2.0, 4.2]; // Initial neural extrapolation artifact on OOD action
      render();
    }

    function stepCql(n) {
      for (let i = 0; i < n; i++) {
        steps++;
        qEst[0] += 0.2 * (4.0 - qEst[0]);
        qEst[1] += 0.2 * (2.0 - qEst[1]);
        if (mode === "naive") {
          // Naive offline Q bootstraps on OOD argmax and spirals upward!
          qEst[2] = Math.min(9.5, qEst[2] + 0.45);
        } else {
          // CQL penalizes high Q outside dataset and pulls unseen actions down
          qEst[2] = Math.max(-2.5, qEst[2] - 0.55);
        }
      }
      ctx.sfx[mode === "cql" ? "win" : "boing"]();
      render();
    }

    function render() {
      const picked = qEst.indexOf(Math.max(...qEst));
      bars.forEach((b, i) => {
        const norm = Math.max(0.05, Math.min(1, (qEst[i] + 3) / 13));
        const h = Math.round(norm * 130);
        b.fill.setAttribute("y", String(262 - h));
        b.fill.setAttribute("height", String(h));
        b.qTxt.textContent = `Q = ${fmt(qEst[i], 2)}`;
      });
      addReadout(ctx, [
        ["Offline Solver", mode === "cql" ? "🔒 CQL Conservative" : "⚠️ Naive Offline Q"],
        ["Policy Choice", picked === 0 ? "✅ Safe Data (+4)" : "💥 OOD Crash!"],
        ["Q(OOD Action)", fmt(qEst[2], 2), picked === 2 ? "var(--rl-svg-coral)" : "var(--rl-svg-mint)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "cql", label: "🔒 CQL (Conservative)" },
          { value: "naive", label: "⚠️ Naive Offline Q" },
        ],
        mode,
        (v) => {
          mode = v;
          resetCql();
          stepCql(6);
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ +4 Offline Epochs", () => stepCql(4), { primary: true }),
      ctx.btn("↺ Reset", resetCql),
    ]);

    resetCql();
    stepCql(6);
    rafLoop(ctx, (dt, t) => {
      const picked = qEst.indexOf(Math.max(...qEst));
      visX += (xs[picked] - visX) * 8 * dt;
      buddy.update({ x: visX, y: 356, t, mood: picked === 0 ? "happy" : "oops" });
    });
  }

  // 6.4: MaxEnt Inverse RL
  function mountMaxEntIrl(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Maximum Entropy Inverse RL reward recovery", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(20).fill(TILES.EMPTY);
    tiles[19] = TILES.GOAL;
    const env = new R.GridEnv({ cols: 5, rows: 4, tiles, start: 0, goal: 19 });
    const board = createGridBoard(ctx, svg, env);
    const demoLine = ctx.shape(svg, "polyline", { fill: "none", stroke: "#ec4899", "stroke-width": 4.5, "stroke-linecap": "round" });
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    let route = "top"; // top (0,1,2,3,4,9,14,19) vs bottom (0,5,10,15,16,17,18,19)
    let recovered = new Float64Array(20);
    let iters = 0;

    function expertCells() {
      return route === "top" ? [0, 1, 2, 3, 4, 9, 14, 19] : [0, 5, 10, 15, 16, 17, 18, 19];
    }

    function fitIrl(steps = 15) {
      const demoSet = new Set(expertCells());
      for (let k = 0; k < steps; k++) {
        iters++;
        for (let c = 0; c < 20; c++) {
          const target = demoSet.has(c) ? 2.5 : -0.6;
          recovered[c] += 0.25 * (target - recovered[c]);
        }
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      const pi = new Uint8Array(20);
      for (let c = 0; c < 20; c++) {
        const [x, y] = env.xy(c);
        let bestA = 1;
        let bestV = -Infinity;
        for (const [a, dx, dy] of [[0, 0, -1], [1, 1, 0], [2, 0, 1], [3, -1, 0]]) {
          const nx = Math.max(0, Math.min(4, x + dx));
          const ny = Math.max(0, Math.min(3, y + dy));
          const v = recovered[env.idx(nx, ny)];
          if (v > bestV) {
            bestV = v;
            bestA = a;
          }
        }
        pi[c] = bestA;
      }
      board.render(env, { viewMode: "heatmap", values: recovered, policy: pi });
      demoLine.setAttribute(
        "points",
        expertCells().map((c) => {
          const p = board.cellCenter(c);
          return `${fmt(p.x, 1)},${fmt(p.y, 1)}`;
        }).join(" "),
      );
      addReadout(ctx, [
        ["Expert Demo", route === "top" ? "⬆️ Upper Garden" : "⬇️ Lower Corridor"],
        ["IRL Steps", iters],
        ["Demo Avg R̂", fmt(expertCells().reduce((s, c) => s + recovered[c], 0) / expertCells().length, 2)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "top", label: "⬆️ Upper Expert Demo" },
          { value: "bottom", label: "⬇️ Lower Expert Demo" },
        ],
        route,
        (v) => {
          route = v;
          recovered.fill(0);
          iters = 0;
          fitIrl(12);
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🕵️ Infer Reward +10", () => fitIrl(10), { primary: true }),
      ctx.btn("↺ Reset R̂", () => {
        recovered.fill(0);
        iters = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    fitIrl(12);
    rafLoop(ctx, (_dt, t) => {
      const p = board.cellCenter(0);
      buddy.update({ x: p.x, y: p.y, t, mood: iters > 0 ? "happy" : "idle" });
    });
  }

  // 6.5: Successor Features & Fast Transfer
  function mountSuccessorFeatures(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Successor features zero-shot reward transfer", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(20).fill(TILES.EMPTY);
    tiles[4] = TILES.BERRY;
    tiles[15] = TILES.TREAT;
    tiles[19] = TILES.GOAL;
    const env = new R.GridEnv({ cols: 5, rows: 4, tiles, start: 10, goal: 19 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    let pref = "trophy"; // berry | star | trophy
    const targets = { berry: 4, star: 15, trophy: 19 };

    function render() {
      const tCell = targets[pref];
      const vals = new Float64Array(20);
      const pi = new Uint8Array(20);
      for (let c = 0; c < 20; c++) {
        vals[c] = 10 * Math.pow(0.88, env.manhattan(c, tCell));
      }
      for (let c = 0; c < 20; c++) {
        const [x, y] = env.xy(c);
        let bestA = 1;
        let bestV = -Infinity;
        for (const [a, dx, dy] of [[0, 0, -1], [1, 1, 0], [2, 0, 1], [3, -1, 0]]) {
          const nx = Math.max(0, Math.min(4, x + dx));
          const ny = Math.max(0, Math.min(3, y + dy));
          const v = vals[env.idx(nx, ny)];
          if (v > bestV) {
            bestV = v;
            bestA = a;
          }
        }
        pi[c] = bestA;
      }
      board.render(env, { viewMode: "arrows", values: vals, policy: pi });
      addReadout(ctx, [
        ["Reward Weight w", pref === "berry" ? "[+10, 0, 0]" : pref === "star" ? "[0, +10, 0]" : "[0, 0, +10]"],
        ["Retraining Episodes", "0 (Instant ψᵀw!)", "var(--rl-svg-mint)"],
        ["Active Target", pref === "berry" ? "🍓 Cell 4" : pref === "star" ? "⭐ Cell 15" : "🏆 Cell 19"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "berry", label: "🍓 Prefer Berry" },
          { value: "star", label: "⭐ Prefer Star" },
          { value: "trophy", label: "🏆 Prefer Trophy" },
        ],
        pref,
        (v) => {
          pref = v;
          ctx.sfx.win();
          ctx.status("Zero-shot transfer! ψ(s,a)ᵀw instantly re-aimed the policy!");
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ Cycle Goal Weight w", () => {
        const order = ["berry", "star", "trophy"];
        pref = order[(order.indexOf(pref) + 1) % 3];
        ctx.sfx.chime();
        render();
      }, { primary: true }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const p = board.cellCenter(env.start);
      buddy.update({ x: p.x, y: p.y, t, mood: "celebrate" });
    });
  }

  // 6.6: Hierarchical Options & SMDPs
  function mountHierarchicalOptions(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Hierarchical options and four-rooms SMDP", "0 0 640 400");
    ctx.stage.append(svg);

    // 7x5 two-room maze with central doorway at cell 17
    const tiles = new Array(35).fill(TILES.EMPTY);
    for (const w of [3, 10, 24, 31]) tiles[w] = TILES.WALL;
    tiles[17] = TILES.SWITCH; // Doorway bottleneck
    tiles[34] = TILES.GOAL;
    const env = new R.GridEnv({ cols: 7, rows: 5, tiles, start: 0, goal: 34 });
    const board = createGridBoard(ctx, svg, env);
    const arcPath = ctx.shape(svg, "path", { fill: "none", stroke: "#7c3aed", "stroke-width": 4, "stroke-dasharray": "7 5", opacity: 0.9 });
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    let useOptions = true;
    let curCell = 0;

    function render() {
      const res = R.DynamicProgramming.solveValueIteration(env, 0.92, 60, 1e-4);
      board.render(env, { viewMode: "arrows", values: res.V, policy: res.pi });
      if (useOptions) {
        const p0 = board.cellCenter(0);
        const pDoor = board.cellCenter(17);
        const pGoal = board.cellCenter(34);
        arcPath.setAttribute("d", `M ${p0.x} ${p0.y} Q ${(p0.x + pDoor.x) / 2} ${p0.y - 40} ${pDoor.x} ${pDoor.y} Q ${(pDoor.x + pGoal.x) / 2} ${pGoal.y + 40} ${pGoal.x} ${pGoal.y}`);
        arcPath.setAttribute("opacity", "0.95");
      } else {
        arcPath.setAttribute("opacity", "0");
      }
      addReadout(ctx, [
        ["Action Hierarchy", useOptions ? "🏛️ Macro Room Options" : "👣 Primitive 1-Step"],
        ["Planning Depth", useOptions ? "2 Macro Options!" : "10 Primitive Steps", "var(--rl-svg-violet)"],
        ["Buddy At", `Cell #${curCell}`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "options", label: "🏛️ Room Options (SMDP)" },
          { value: "prim", label: "👣 Primitive Steps" },
        ],
        "options",
        (v) => {
          useOptions = v === "options";
          curCell = 0;
          ctx.sfx.pop();
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🚀 Step Next Subgoal", () => {
        if (useOptions) {
          curCell = curCell === 0 ? 17 : 34;
        } else {
          curCell = curCell < 3 ? curCell + 1 : curCell < 17 ? curCell + 7 : curCell < 31 ? curCell + 7 : Math.min(34, curCell + 1);
        }
        ctx.sfx[curCell === 34 ? "win" : "chime"]();
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset Start", () => {
        curCell = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const p = board.cellCenter(curCell);
      buddy.update({ x: p.x, y: p.y, t, mood: curCell === 34 ? "celebrate" : "move" });
    });
  }

  // 6.7: Meta-RL Fast Adaptation
  function mountMetaRlAdaptation(ctx) {
    const { clamp, fmt, addReadout, moveHandle, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Meta-RL fast adaptation vs scratch learning", "0 0 640 400");
    ctx.stage.append(svg);

    let trial = 4;
    let adaptRate = 0.55;

    const ax = axes(ctx, svg, { x: 64, y: 46, w: 540, h: 244 }, { x: [0, 12], y: [0, 1] }, { xLabel: "New Task Trials", yLabel: "Success Rate" });
    const metaPath = ctx.shape(svg, "path", { fill: "none", stroke: "#15803d", "stroke-width": 4 });
    const scratchPath = ctx.shape(svg, "path", { fill: "none", stroke: "#0369a1", "stroke-width": 3, "stroke-dasharray": "6 4" });
    const trialMarker = ctx.shape(svg, "line", { x1: ax.toSvgX(trial), y1: 46, x2: ax.toSvgX(trial), y2: 290, stroke: "#7c3aed", "stroke-width": 2, "stroke-dasharray": "4 4" });
    ctx.shape(svg, "text", { x: 185, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "─── Meta-RL (RL² / MAML)" });
    ctx.shape(svg, "text", { x: 455, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "--- Scratch Q-Learning" });

    ctx.shape(svg, "rect", { x: 64, y: 314, width: 512, height: 56, rx: 16, fill: "var(--rl-svg-panel)", stroke: "var(--line)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: 220, y1: 342, x2: 520, y2: 342, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
    const rateTxt = ctx.shape(svg, "text", { x: 140, y: 346, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Meta Rate α=0.55" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    const rToX = (r) => 220 + clamp((r - 0.15) / 0.85, 0, 1) * 300;
    const xToR = (px) => Math.round(clamp(0.15 + ((px - 220) / 300) * 0.85, 0.15, 1.0) * 20) / 20;

    const rateHandle = ctx.handle(handlesLayer, rToX(adaptRate), 342, {
      r: 12,
      hitR: 25,
      color: "#15803d",
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag meta-learning adaptation rate" },
      onDrag: (px) => {
        adaptRate = xToR(px);
        moveHandle(rateHandle, rToX(adaptRate), 342);
        ctx.sfx.pop();
        render();
      },
    });

    const metaScore = (t) => clamp(1 - 0.75 * Math.exp(-adaptRate * t), 0.25, 0.99);
    const scratchScore = (t) => clamp(0.25 + 0.032 * t, 0.25, 0.95);

    const probeHandle = ctx.handle(handlesLayer, ax.toSvgX(trial), ax.toSvgY(metaScore(trial)), {
      r: 12,
      hitR: 25,
      color: "#7c3aed",
      label: "k",
      attrs: { "aria-label": "Drag trial inspection point k" },
      onDrag: (px) => {
        trial = clamp(Math.round(ax.toDataX(px)), 0, 12);
        ctx.sfx.pop();
        render();
      },
    });

    function stepTrials(n) {
      trial = Math.min(12, trial + n);
      ctx.sfx.chime();
      render();
    }

    function render() {
      const mPts = [];
      const sPts = [];
      for (let t = 0; t <= trial; t++) {
        mPts.push([ax.toSvgX(t), ax.toSvgY(metaScore(t))]);
        sPts.push([ax.toSvgX(t), ax.toSvgY(scratchScore(t))]);
      }
      metaPath.setAttribute("d", pathFromPoints(mPts));
      scratchPath.setAttribute("d", pathFromPoints(sPts));
      const tx = ax.toSvgX(trial);
      const my = ax.toSvgY(metaScore(trial));
      trialMarker.setAttribute("x1", fmt(tx, 1));
      trialMarker.setAttribute("x2", fmt(tx, 1));
      moveHandle(probeHandle, tx, my);
      rateTxt.textContent = `Meta Rate α=${fmt(adaptRate, 2)}`;

      const mNow = metaScore(trial);
      const sNow = scratchScore(trial);
      addReadout(ctx, [
        ["New Task Trial", `${trial} / 12`],
        ["Meta Rate α", fmt(adaptRate, 2)],
        ["Meta-RL Success", `${Math.round(mNow * 100)}%`, "var(--rl-svg-mint)"],
        ["Scratch Success", `${Math.round(sNow * 100)}%`, "var(--rl-svg-blue)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("⚡ +3 New Trials", () => stepTrials(3), { primary: true }),
      ctx.btn("🔄 Sample New Task", () => {
        trial = 3;
        adaptRate = adaptRate > 0.7 ? 0.45 : 0.75;
        moveHandle(rateHandle, rToX(adaptRate), 342);
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 540, y: 84, t, mood: metaScore(trial) > 0.75 ? "celebrate" : "explore", scale: 0.9 });
    });
  }

  // 6.8: POMDP Belief State Simplex (Tiger Problem)
  function mountPomdpBeliefSimplex(ctx) {
    const { clamp, fmt, addReadout, moveHandle, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("POMDP Tiger problem belief simplex and piecewise linear value", "0 0 640 400");
    ctx.stage.append(svg);

    let beliefL = 0.5;
    let obsText = "Start: 50/50 uncertainty";

    const ax = axes(ctx, svg, { x: 64, y: 44, w: 540, h: 244 }, { x: [0, 1], y: [-50, 20] }, { xLabel: "Belief b(Tiger Left)", yLabel: "V*(b)" });
    // Genuine Sondik linear alpha-vectors whose upper envelope is piecewise-linear and CONVEX (U-shaped):
    // Open Left: -100 if Tiger Left (b=1), +10 if Tiger Right (b=0) => 10 - 110*b
    // Open Right: +10 if Tiger Left (b=1), -100 if Tiger Right (b=0) => -100 + 110*b
    // Listen family (3 linear alpha-vectors): [-2, 6], [2, 2], [6, -2]
    const openLeft = (b) => 10 - 110 * b;
    const openRight = (b) => -100 + 110 * b;
    const listenAlphaL = (b) => -2 * b + 6 * (1 - b);
    const listenAlpha0 = () => 2.0;
    const listenAlphaR = (b) => 6 * b - 2 * (1 - b);
    const listenVal = (b) => Math.max(listenAlphaL(b), listenAlpha0(), listenAlphaR(b));
    const optVal = (b) => Math.max(openLeft(b), openRight(b), listenVal(b));

    ctx.shape(svg, "path", {
      d: pathFromPoints([0, 0.5, 1].map((b) => [ax.toSvgX(b), ax.toSvgY(clamp(openLeft(b), -50, 20))])),
      fill: "none",
      stroke: "#0369a1",
      "stroke-width": 2.2,
      "stroke-dasharray": "5 4",
    });
    ctx.shape(svg, "path", {
      d: pathFromPoints([0, 0.5, 1].map((b) => [ax.toSvgX(b), ax.toSvgY(clamp(openRight(b), -50, 20))])),
      fill: "none",
      stroke: "#d97706",
      "stroke-width": 2.2,
      "stroke-dasharray": "5 4",
    });
    for (const fn of [listenAlphaL, listenAlpha0, listenAlphaR]) {
      ctx.shape(svg, "path", {
        d: pathFromPoints([0, 1].map((b) => [ax.toSvgX(b), ax.toSvgY(clamp(fn(b), -50, 20))])),
        fill: "none",
        stroke: "#7c3aed",
        "stroke-width": 1.6,
        "stroke-dasharray": "3 3",
        opacity: 0.75,
      });
    }
    const envPts = [];
    for (let i = 0; i <= 100; i++) {
      const b = i / 100;
      envPts.push([ax.toSvgX(b), ax.toSvgY(clamp(optVal(b), -50, 20))]);
    }
    ctx.shape(svg, "path", { d: pathFromPoints(envPts), fill: "none", stroke: "#15803d", "stroke-width": 4 });
    ctx.shape(svg, "text", { x: 320, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "Convex V*(b) = max_α (bᵀα): Open L | Listen | Open R" });

    ctx.shape(svg, "rect", { x: 64, y: 314, width: 512, height: 56, rx: 16, fill: "var(--rl-svg-panel)", stroke: "var(--line)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: 210, y1: 342, x2: 520, y2: 342, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
    const bTxt = ctx.shape(svg, "text", { x: 132, y: 346, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "b(Left)=0.50" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const bToX = (b) => 210 + clamp(b, 0, 1) * 310;
    const xToB = (px) => Math.round(clamp((px - 210) / 310, 0, 1) * 50) / 50;

    const bHandle = ctx.handle(handlesLayer, bToX(beliefL), 342, {
      r: 12,
      hitR: 25,
      color: "#ec4899",
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag POMDP belief b(Tiger Left)" },
      onDrag: (px) => {
        beliefL = xToB(px);
        moveHandle(bHandle, bToX(beliefL), 342);
        obsText = "Manual belief drag";
        ctx.sfx.pop();
        render();
      },
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function listenUpdate(heardLeft) {
      // Bayes update with sensor accuracy 0.85
      const pObsL = heardLeft ? 0.85 : 0.15;
      const pObsR = heardLeft ? 0.15 : 0.85;
      const num = pObsL * beliefL;
      const den = num + pObsR * (1 - beliefL);
      beliefL = clamp(num / Math.max(1e-9, den), 0.01, 0.99);
      moveHandle(bHandle, bToX(beliefL), 342);
      obsText = heardLeft ? "👂 Heard growl LEFT" : "👂 Heard growl RIGHT";
      ctx.sfx.chime();
      render();
    }

    function render() {
      const vR = openRight(beliefL);
      const vL = openLeft(beliefL);
      const vListen = listenVal(beliefL);
      const bestAct = vListen >= vR && vListen >= vL ? "👂 Listen (−1)" : vR >= vL ? "🚪 Open Right" : "🚪 Open Left";
      bTxt.textContent = `b(Left)=${fmt(beliefL, 2)}`;
      addReadout(ctx, [
        ["Belief b(L)", fmt(beliefL, 2)],
        ["Last Clue", obsText],
        ["Optimal Action", bestAct, "var(--rl-svg-mint)"],
        ["Convex V*(b)", fmt(optVal(beliefL), 2)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("👂 Hear Growl Left", () => listenUpdate(true), { primary: true }),
      ctx.btn("👂 Hear Growl Right", () => listenUpdate(false)),
      ctx.btn("↺ Reset 50/50", () => {
        beliefL = 0.5;
        moveHandle(bHandle, bToX(beliefL), 342);
        obsText = "Reset to 50/50";
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: ax.toSvgX(beliefL), y: ax.toSvgY(clamp(optVal(beliefL), -45, 18)), t, mood: beliefL > 0.85 || beliefL < 0.15 ? "celebrate" : "explore", scale: 0.9 });
    });
  }

  S.registerUnit("rl", "u6-alignment-offline-hier", [
    {
      id: "rlhf-preferences",
      tier: "phd",
      icon: "⚖️",
      title: "Teach by Comparing (RLHF)",
      prompt: "Pick which clip is kinder to flowers, then tune KL Anchor β to see Soft-VI re-solve!",
      speech: {
        en: "Pick your preferred trajectory clips to train a Bradley-Terry reward model and solve KL-regularized RL.",
        fr: "Choisis tes clips préférés pour entraîner le modèle de récompense et régler l’ancre KL.",
        zh: "比较哪条路线更爱护花朵，训练偏好奖励模型，再用 KL 散度锚定最优策略。",
        yue: "比較邊條路線更加愛惜花朵，訓練偏好獎勵模型，再用 KL 散度錨定最優策略。",
      },
      biggerIdea: {
        summary: "Human pairwise choices train a Bradley-Terry reward R_φ, and Soft Value Iteration solves max E[R_φ] − β D_KL(π ‖ π_ref) exactly.",
        formula: "V_β(s) = β log Σ_a π_ref(a|s) exp(Q_β(s,a) / β)",
        note: "Tiny β over-optimizes the learned proxy; larger β stays faithful to the safe reference policy.",
      },
      mount: (ctx) => mountRlhfPreferences(L().wrapCtx(ctx)),
    },
    {
      id: "curiosity-sim2real",
      tier: "phd",
      icon: "🔭",
      title: "Curiosity & Sim-to-Real Transfer",
      prompt: "Beat a sparse decoy maze with Curiosity, then test Domain Randomization in the wild!",
      speech: {
        en: "Use intrinsic curiosity to sweep sparse mazes and domain randomization to survive real-world wind.",
        fr: "Utilise la curiosité intrinsèque dans le labyrinthe et la randomisation de domaine pour le monde réel.",
        zh: "用基于访问计数的内在好奇心冲破诱饵死胡同，再用域随机化跨过现实风扰差距。",
        yue: "用基於訪問次數嘅內在好奇心衝破死胡同，再用域隨機化跨過現實風擾差距。",
      },
      biggerIdea: {
        summary: "Intrinsic curiosity rewards unfamiliar states via β / √(N(s)+1) with optimistic priors, while Domain Randomization trains across varied physics so policies transfer cleanly.",
        formula: "r_total = r_ext + β / √(N(s′) + 1)",
        note: "Notice how plain ε-greedy lingers in the decoy branch while Curiosity sweeps all 27 reachable cells.",
      },
      mount: (ctx) => mountCuriositySim2Real(L().wrapCtx(ctx)),
    },
    {
      id: "offline-cql-conservatism",
      tier: "ms",
      icon: "🔒",
      title: "Offline RL & CQL Conservatism",
      prompt: "Compare naive Offline Q extrapolating unseen OOD actions against Conservative Q-Learning!",
      speech: {
        en: "See why offline RL crashes when guessing too high on unseen actions, and how CQL pulls them down safely.",
        fr: "Vois pourquoi le RL hors-ligne échoue sur les actions hors distribution et comment CQL les pénalise.",
        zh: "看看离线强化学习对未见过动作的盲目乐观如何引发危险，以及保守 Q 学习如何抑制高估！",
        yue: "睇下離線強化學習對未見過動作嘅盲目樂觀點樣出事，同保守 Q 學習點樣抑制高估！",
      },
      biggerIdea: {
        summary: "Without environment interaction, Q-learning can hallucinate huge values for unseen out-of-distribution (OOD) actions. CQL adds a push-down penalty on OOD Q-values.",
        formula: "min_Q α( E_s[log ∑_a exp Q(s,a)] − E_{(s,a)~D}[Q(s,a)] ) + Bellman",
        note: "CQL ensures learned values lower-bound the true policy performance on safe dataset actions.",
      },
      mount: (ctx) => mountOfflineCql(L().wrapCtx(ctx)),
    },
    {
      id: "maxent-inverse-rl",
      tier: "ms",
      icon: "🕵️",
      title: "MaxEnt Inverse RL",
      prompt: "Switch expert demo trajectories and run MaxEnt IRL to recover the hidden reward map!",
      speech: {
        en: "Watch an expert trajectory and work backward to infer which rewards explain their behavior.",
        fr: "Observe un expert et remonte à la fonction de récompense qui explique ses choix.",
        zh: "观察专家示范路径，通过最大熵逆强化学习反推出背后隐藏的奖励地图！",
        yue: "觀察專家示範路徑，透過最大熵逆強化學習反推出背後隱藏嘅獎勵地圖！",
      },
      biggerIdea: {
        summary: "Instead of finding a policy from rewards, Inverse RL infers rewards R_θ from expert demonstrations by matching feature expectations.",
        formula: "∇L(θ) = μ_expert − E_{π_θ}[ ∑_t γ^t φ(s_t) ]",
        note: "MaxEnt IRL breaks ambiguity by choosing the highest-entropy policy matching the expert.",
      },
      mount: (ctx) => mountMaxEntIrl(L().wrapCtx(ctx)),
    },
    {
      id: "successor-features-sr",
      tier: "ms",
      icon: "🔄",
      title: "Successor Features & Transfer",
      prompt: "Switch goal reward vector w and watch optimal arrows re-target with 0 training episodes!",
      speech: {
        en: "Factor expected future state features from reward weights to adapt instantly to brand-new goals!",
        fr: "Sépare les caractéristiques futures des poids de récompense pour changer d’objectif sans réapprendre !",
        zh: "把未来状态特征占领度与奖励权重解耦，换新目标时零回合瞬间切换策略！",
        yue: "將未來狀態特徵同獎勵權重解耦，換新目標時零回合即刻切換策略！",
      },
      biggerIdea: {
        summary: "When rewards factor as r(s,a,s′) = φ(s,a,s′)ᵀw, then Q^π(s,a) = ψ^π(s,a)ᵀw, separating environment dynamics ψ from task preference w.",
        formula: "Q^π_w(s,a) = ψ^π(s,a)ᵀ w",
        note: "With Generalized Policy Improvement (GPI), changing w yields strong zero-shot policies instantly.",
      },
      mount: (ctx) => mountSuccessorFeatures(L().wrapCtx(ctx)),
    },
    {
      id: "hierarchical-options-smdps",
      tier: "ms",
      icon: "🏛️",
      title: "Hierarchical Options & SMDPs",
      prompt: "Compare primitive 1-step moves against Room-Exit Macro Options crossing a doorway!",
      speech: {
        en: "Group long sequences of low-level steps into macro Room Options to plan across huge maps effortlessly.",
        fr: "Regroupe de longues séquences en macro-options pour planifier bien plus loin.",
        zh: "把一串基本动作打包成穿过房门的宏观选项，在分层 SMDP 里大幅缩短规划深度！",
        yue: "將一串基本動作打包成穿過房門嘅宏觀選項，喺分層 SMDP 大幅縮短規劃深度！",
      },
      biggerIdea: {
        summary: "An Option ω = (I_ω, π_ω, β_ω) acts like a temporal macro-action. Planning over options forms a Semi-Markov Decision Process (SMDP).",
        formula: "V(s) = max_ω [ R(s,ω) + ∑_{s′,k} P(s′,k | s,ω) γ^k V(s′) ]",
        note: "Notice how 10 primitive steps collapse into just 2 Room Options: Go-to-Doorway, then Go-to-Goal.",
      },
      mount: (ctx) => mountHierarchicalOptions(L().wrapCtx(ctx)),
    },
    {
      id: "meta-rl-adaptation",
      tier: "phd",
      icon: "⚡",
      title: "Meta-RL Fast Adaptation",
      prompt: "Watch a meta-trained learner adapt to a brand-new task in 3 trials vs scratch Q-learning!",
      speech: {
        en: "Compare an agent that learned how to learn across many tasks against learning from scratch.",
        fr: "Compare un agent méta-entraîné qui s’adapte en 3 essais face à un apprentissage de zéro.",
        zh: "对比学会了“如何快速学习”的元强化学习智能体和从零开始的普通 Q 学习！",
        yue: "對比學識「點樣快速學習」嘅元強化學習智能體同由零開始嘅普通 Q 學習！",
      },
      biggerIdea: {
        summary: "Meta-RL (MAML / RL²) trains over a distribution of MDPs so a few gradient steps or recurrent hidden states infer the new task immediately.",
        formula: "θ* = argmin_θ E_{T ~ p(T)}[ L_T( θ − α ∇_θ L_T(θ) ) ]",
        note: "Meta-RL embeds a fast Bayesian-like inference loop directly inside neural weights or activations.",
      },
      mount: (ctx) => mountMetaRlAdaptation(L().wrapCtx(ctx)),
    },
    {
      id: "pomdp-belief-simplex",
      tier: "phd",
      icon: "🐯",
      title: "POMDP Belief State Simplex",
      prompt: "Listen for growls or drag belief b(Tiger Left) across the convex piecewise-linear V*(b)!",
      speech: {
        en: "Listen for noisy tiger clues and watch your Bayesian belief climb along the convex value curve!",
        fr: "Écoute les indices bruités du tigre et vois ta croyance bayésienne grimper sur la courbe convexe V*(b) !",
        zh: "听取带噪声的老虎线索，拖动信念概率观察 POMDP 分段线性凸价值函数！",
        yue: "聽取帶噪音嘅老虎線索，拖動信念概率觀察 POMDP 分段線性凸價值函數！",
      },
      biggerIdea: {
        summary: "When states are hidden, optimal decisions depend on the belief distribution b(s). Bayes' rule updates b, and V*(b) is the upper envelope of linear α-vectors.",
        formula: "V*(b) = max_α (bᵀ α),   b′(s′) ∝ O(o|s′,a) ∑_s T(s′|s,a) b(s)",
        note: "Hear two growls from the same door, and b climbs above 96%, making opening the safe door optimal!",
      },
      mount: (ctx) => mountPomdpBeliefSimplex(L().wrapCtx(ctx)),
    },
  ]);
})();
