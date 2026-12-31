/* Unit 2 (Ages 7–12): Bandits, Traps & Horizons — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const R = window.RLEngine;
  const C = window.RLCharacters;
  const L = () => window.RLBuddyLab;
  const { TILES } = R;

  // 2.1: Mystery Treat Machines (Preserves original Ch.3 contract)
  function mountMysteryBandits(ctx) {
    const { addReadout, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Mystery treat vending machines", "0 0 640 400");
    ctx.stage.append(svg);

    let probs = [0.25, 0.78, 0.45, 0.58];
    const solver = new R.BanditSolver(probs, R.mulberry32(303));
    let strategy = "ucb1";
    let lastArm = 1;
    let mood = "idle";
    let visX = 250;

    const slotsX = [110, 250, 390, 530];
    const colors = ["#0369a1", "#d97706", "#db2777", "#15803d"];
    const textColors = ["var(--rl-svg-blue)", "var(--rl-svg-amber)", "var(--rl-svg-pink)", "var(--rl-svg-mint)"];
    const names = ["Blue", "Gold", "Berry", "Mint"];

    const machines = slotsX.map((mx, idx) => {
      const g = ctx.shape(svg, "g", {
        style: "cursor:pointer",
        onclick: () => pullArm(idx),
      });
      ctx.shape(g, "rect", {
        x: mx - 54,
        y: 52,
        width: 108,
        height: 196,
        rx: 20,
        fill: "var(--rl-svg-panel)",
        stroke: colors[idx],
        "stroke-width": 3,
      });
      ctx.shape(g, "text", { x: mx, y: 82, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: textColors[idx], text: names[idx] });
      ctx.shape(g, "rect", { x: mx - 22, y: 100, width: 44, height: 100, rx: 10, fill: "var(--surface-low)" });
      const ucbHalo = ctx.shape(g, "rect", { x: mx - 22, y: 100, width: 44, height: 0, rx: 8, fill: colors[idx], opacity: 0.25 });
      const meanBar = ctx.shape(g, "rect", { x: mx - 22, y: 200, width: 44, height: 0, rx: 8, fill: colors[idx] });
      const pct = ctx.shape(g, "text", { x: mx, y: 222, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: "—" });
      const cnt = ctx.shape(g, "text", { x: mx, y: 240, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--rl-svg-muted)", text: "0 pulls" });
      return { ucbHalo, meanBar, pct, cnt };
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function pullArm(arm) {
      lastArm = arm;
      const res = solver.pull(arm);
      mood = res.reward ? "happy" : "oops";
      if (res.reward) ctx.sfx.chime();
      else ctx.sfx.pop();
      ctx.status(
        res.reward
          ? `🎉 ${names[arm]} dispensed a treat! (${Math.round(res.mean * 100)}% avg)`
          : `${names[arm]} was empty — keep testing!`,
        res.reward ? "good" : "",
      );
      render();
    }

    function render() {
      machines.forEach((m, i) => {
        const mean = solver.counts[i] ? solver.means[i] : 0;
        const h = Math.round(mean * 100);
        m.meanBar.setAttribute("y", String(200 - h));
        m.meanBar.setAttribute("height", String(h));
        const ucb = solver.counts[i] ? Math.min(1, solver.ucbScore(i)) : 1;
        const uh = Math.round(ucb * 100);
        m.ucbHalo.setAttribute("y", String(200 - uh));
        m.ucbHalo.setAttribute("height", String(uh));
        m.pct.textContent = solver.counts[i] ? `${Math.round(mean * 100)}%` : "?";
        m.cnt.textContent = `${solver.counts[i]} pulls`;
      });
      addReadout(ctx, [
        ["Strategy", strategy.toUpperCase()],
        ["Total Pulls", solver.t],
        ["Treats Won", solver.totalReward],
        ["Regret", solver.totalRegret.toFixed(1)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "epsilon", label: "ε-Greedy" },
          { value: "ucb1", label: "UCB1" },
          { value: "thompson", label: "Thompson" },
        ],
        strategy,
        (v) => {
          strategy = v;
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🤖 Buddy Pulls 1", () => {
        const arm = solver.selectArm(strategy, 0.15);
        pullArm(arm);
      }, { primary: true }),
      ctx.btn("⚡ +40 Pulls", () => {
        for (let k = 0; k < 40; k++) {
          lastArm = solver.selectArm(strategy, 0.15);
          solver.pull(lastArm);
        }
        ctx.sfx.win();
        ctx.status(`40 pulls done! Best machine found: ${names[solver.optimalArm]}!`, "good");
        render();
      }),
      ctx.btn("🔀 Shuffle Odds", () => {
        const pool = [0.2, 0.42, 0.62, 0.84];
        probs = pool.sort(() => Math.random() - 0.5);
        solver.reset(probs);
        ctx.sfx.whoosh();
        ctx.status("New hidden odds! Tap any machine or let Buddy test them!");
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      const targetX = slotsX[lastArm];
      const vx = (targetX - visX) * 8;
      visX += vx * dt;
      buddy.update({ x: visX, y: 312, vx, vy: 0, t, mood, scale: 1.25 });
    });
  }

  // 2.2: Breadcrumbs & Reward Traps (Preserves original Ch.4 contract)
  function mountRewardHacking(ctx) {
    const { addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Reward hacking vs potential shaping", "0 0 640 400");
    ctx.stage.append(svg);

    function makeEnv(modeName) {
      const tiles = new Array(25).fill(TILES.EMPTY);
      tiles[7] = TILES.WALL;
      tiles[17] = TILES.WALL;
      tiles[2] = TILES.TREAT;
      tiles[6] = TILES.TREAT;
      tiles[24] = TILES.GOAL;
      return new R.GridEnv({
        cols: 5,
        rows: 5,
        tiles,
        start: 0,
        goal: 24,
        taskType: "reward-hack",
        respawningTreat: modeName === "hack",
        potentialShaping: modeName === "shaping",
        goalReward: 10,
      });
    }

    let rewardMode = "hack";
    let env = makeEnv(rewardMode);
    let td = new R.TabularTD(env, { rng: R.mulberry32(99), maxSteps: 40 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let visX = board.cellCenter(0).x;
    let visY = board.cellCenter(0).y;
    let accum = 0;
    let mood = "idle";
    let running = false;

    ctx.drag(board.layer, {
      onStart: (px, py) => paintStar(px, py),
      onMove: (px, py) => paintStar(px, py),
    });

    function paintStar(px, py) {
      const cell = board.pointToCell(px, py);
      if (cell < 0 || cell === env.start || cell === env.goal) return;
      env.tiles[cell] = env.tiles[cell] === TILES.TREAT ? TILES.EMPTY : TILES.TREAT;
      env._reindex();
      td.reset(env);
      ctx.sfx.pop();
      render();
    }

    function render() {
      const [, phase] = env.decode(td.state);
      const values = td.cellValues(phase);
      const policy = new Uint8Array(env.numCells);
      for (let i = 0; i < env.numCells; i++) policy[i] = td.bestAction(env.encode(i, phase));
      board.render(env, { viewMode: "arrows", values, policy, phase });
      const roll = td.rolloutGreedy(25);
      addReadout(ctx, [
        ["Reward Rule", rewardMode === "hack" ? "Respawning ⭐" : "Potential Shaping"],
        ["Episodes", td.episodes],
        ["Reaches Trophy?", roll.success ? "✅ Yes!" : "🔄 Stuck spinning on ⭐"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "hack", label: "🔁 Respawning Star" },
          { value: "shaping", label: "🧭 Potential Shaping" },
        ],
        rewardMode,
        (v) => {
          rewardMode = v;
          env = makeEnv(rewardMode);
          td = new R.TabularTD(env, { rng: R.mulberry32(99), maxSteps: 40 });
          ctx.status(
            v === "hack"
              ? "Uh-oh! Respawning ⭐ lets Buddy farm points without finishing!"
              : "Potential shaping Φ(s) guides Buddy straight to the trophy!",
            v === "hack" ? "warn" : "good",
          );
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🚀 Train +100 Ep", () => {
        td.trainEpisodes(100, 3);
        running = true;
        const roll = td.rolloutGreedy(25);
        ctx.sfx[roll.success ? "win" : "boing"]();
        ctx.status(
          roll.success
            ? "🏆 Buddy reached the trophy! Shaping kept the real goal intact."
            : "😵 Reward Hacking! Buddy loops on the +1 ⭐ forever!",
          roll.success ? "good" : "warn",
        );
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        env = makeEnv(rewardMode);
        td = new R.TabularTD(env, { rng: R.mulberry32(99), maxSteps: 40 });
        running = false;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      accum += dt;
      if (running && accum >= 0.22) {
        accum = 0;
        const res = td.step();
        mood = res.goalReached ? "celebrate" : res.reward > 0.5 ? "happy" : "move";
        render();
      }
      const [cell] = env.decode(td.state);
      const target = board.cellCenter(cell);
      const vx = (target.x - visX) * 9;
      const vy = (target.y - visY) * 9;
      visX += vx * dt;
      visY += vy * dt;
      buddy.update({ x: visX, y: visY, vx, vy, t, mood });
    });
  }

  // 2.3: Explore vs Exploit Dial (Epsilon Explorer)
  function mountEpsilonExplorer(ctx) {
    const { clamp, fmt, addReadout, moveHandle, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Epsilon-greedy exploration dial and regret curve", "0 0 640 400");
    ctx.stage.append(svg);

    const probs = [0.22, 0.48, 0.82, 0.35];
    let eps = 0.15;
    let solver = new R.BanditSolver(probs, R.mulberry32(512));
    let regretPts = [[0, 0]];
    let mood = "idle";

    ctx.shape(svg, "rect", { x: 24, y: 24, width: 592, height: 84, rx: 18, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 112, y: 50, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Exploration ε Dial" });
    ctx.shape(svg, "line", { x1: 210, y1: 66, x2: 560, y2: 66, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
    ctx.shape(svg, "text", { x: 210, y: 92, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--rl-svg-muted)", text: "0% Greedy" });
    ctx.shape(svg, "text", { x: 560, y: 92, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--rl-svg-muted)", text: "100% Random" });

    const plotAxes = axes(ctx, svg, { x: 64, y: 126, w: 540, h: 246 }, { x: [0, 120], y: [0, 45] }, { xLabel: "Pulls t", yLabel: "Regret" });
    const regretPath = ctx.shape(svg, "path", { fill: "none", stroke: "#0284c7", "stroke-width": 3.5, "stroke-linecap": "round" });
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    const handlesLayer = ctx.shape(svg, "g", {});

    const epsToX = (e) => 210 + clamp(e, 0, 1) * 350;
    const xToEps = (px) => Math.round(clamp((px - 210) / 350, 0, 1) * 20) / 20;

    const epsHandle = ctx.handle(handlesLayer, epsToX(eps), 66, {
      r: 13,
      hitR: 25,
      color: "#0284c7",
      label: "ε",
      pulse: true,
      attrs: { "aria-label": "Drag exploration probability epsilon" },
      onDrag: (px) => {
        eps = xToEps(px);
        moveHandle(epsHandle, epsToX(eps), 66);
        ctx.sfx.pop();
        render();
      },
    });

    function stepBatch(n) {
      for (let i = 0; i < n; i++) {
        if (solver.t >= 120) break;
        const arm = solver.selectArm("epsilon", eps);
        solver.pull(arm);
        regretPts.push([solver.t, solver.totalRegret]);
      }
      mood = eps > 0.5 ? "explore" : eps < 0.05 ? "oops" : "happy";
      ctx.sfx.chime();
      render();
    }

    function render() {
      const mapped = regretPts.map(([t, r]) => [plotAxes.toSvgX(t), plotAxes.toSvgY(clamp(r, 0, 45))]);
      regretPath.setAttribute("d", pathFromPoints(mapped));
      addReadout(ctx, [
        ["Explore ε", `${Math.round(eps * 100)}%`, "var(--rl-svg-blue)"],
        ["Pulls", `${solver.t} / 120`],
        ["Best Arm Est.", `Chest #${solver.means.indexOf(Math.max(...solver.means)) + 1}`],
        ["Total Regret", fmt(solver.totalRegret, 1), "var(--rl-svg-coral)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🎲 +20 Pulls", () => stepBatch(20), { primary: true }),
      ctx.btn("⚡ Run All 120", () => stepBatch(120)),
      ctx.btn("↺ Reset Curve", () => {
        solver = new R.BanditSolver(probs, R.mulberry32(512 + Math.round(eps * 100)));
        regretPts = [[0, 0]];
        mood = "idle";
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 84, y: 66, t, mood, scale: 0.95 });
    });
  }

  // 2.4: Greedy vs Optimistic Initial Value Dice
  function mountGreedyVsCuriousDice(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow, svgBtn } = L();
    const svg = ctx.svg("Greedy vs optimistic initial values dice board", "0 0 640 400");
    ctx.stage.append(svg);

    const trueMeans = [0.35, 0.75, 0.52];
    let mode = "optimistic";
    let qInit = 5.0;
    let Q = [qInit, qInit, qInit];
    let N = [0, 0, 0];
    let pulls = 0;
    let score = 0;
    let lastDie = 0;
    let mood = "idle";
    let visX = 140;

    const diceX = [140, 320, 500];
    const diceColors = ["#0369a1", "#15803d", "#d97706"];
    const diceTextColors = ["var(--rl-svg-blue)", "var(--rl-svg-mint)", "var(--rl-svg-amber)"];
    const diceCards = diceX.map((dx, idx) => {
      const g = svgBtn(ctx, svg, `Roll die ${idx + 1}`, () => rollOne(idx));
      ctx.shape(g, "rect", { x: dx - 68, y: 46, width: 136, height: 210, rx: 22, fill: "var(--rl-svg-panel)", stroke: diceColors[idx], "stroke-width": 3 });
      ctx.shape(g, "text", { x: dx, y: 78, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: diceTextColors[idx], text: `Die #${idx + 1}` });
      ctx.shape(g, "text", { x: dx, y: 122, "text-anchor": "middle", "font-size": 34, text: "🎲" });
      const qTxt = ctx.shape(g, "text", { x: dx, y: 168, "text-anchor": "middle", "font-size": 15, "font-weight": 900, text: "Q = 5.00" });
      const nTxt = ctx.shape(g, "text", { x: dx, y: 194, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--rl-svg-muted)", text: "0 rolls" });
      ctx.shape(g, "rect", { x: dx - 48, y: 214, width: 96, height: 12, rx: 6, fill: "var(--surface-low)" });
      const bar = ctx.shape(g, "rect", { x: dx - 48, y: 214, width: 96, height: 12, rx: 6, fill: diceColors[idx] });
      return { qTxt, nTxt, bar };
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function resetMode(nextMode) {
      mode = nextMode;
      qInit = mode === "optimistic" ? 5.0 : 0.0;
      Q = [qInit, qInit, qInit];
      N = [0, 0, 0];
      pulls = 0;
      score = 0;
      lastDie = 0;
      mood = "idle";
      render();
    }

    function rollOne(idx) {
      lastDie = idx;
      pulls++;
      const r = Math.random() < trueMeans[idx] ? 1.0 : 0.0;
      score += r;
      N[idx]++;
      Q[idx] += 0.3 * (r - Q[idx]);
      mood = r > 0 ? "happy" : "explore";
      ctx.sfx[r > 0 ? "chime" : "pop"]();
      render();
    }

    function autoStep(steps) {
      for (let s = 0; s < steps; s++) {
        let best = 0;
        for (let i = 1; i < 3; i++) if (Q[i] > Q[best]) best = i;
        rollOne(best);
      }
      ctx.status(
        mode === "optimistic"
          ? "Optimism Q₀=+5 tried EVERY die early and found Die #2 (75%)!"
          : "Pessimistic Q₀=0 locked early onto the first lucky die!",
        mode === "optimistic" ? "good" : "warn",
      );
    }

    function render() {
      diceCards.forEach((dc, i) => {
        dc.qTxt.textContent = `Q = ${fmt(Q[i], 2)}`;
        dc.nTxt.textContent = `${N[i]} rolls`;
        const w = Math.round(Math.max(4, Math.min(96, (Q[i] / 5.0) * 96)));
        dc.bar.setAttribute("width", String(w));
      });
      addReadout(ctx, [
        ["Initial Guess Q₀", mode === "optimistic" ? "+5.0 (Optimistic)" : "0.0 (Greedy)"],
        ["Rolls per Die", `${N[0]} / ${N[1]} / ${N[2]}`],
        ["Total Treats", `${score} in ${pulls}`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "optimistic", label: "✨ Optimistic Q₀ = +5" },
          { value: "greedy", label: "😐 Greedy Q₀ = 0" },
        ],
        mode,
        (v) => {
          ctx.sfx.pop();
          resetMode(v);
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🎲 Buddy Picks +15", () => autoStep(15), { primary: true }),
      ctx.btn("↺ Reset", () => resetMode(mode)),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      const tx = diceX[lastDie];
      const vx = (tx - visX) * 8;
      visX += vx * dt;
      buddy.update({ x: visX, y: 316, vx, vy: 0, t, mood, scale: 1.2 });
    });
  }

  // 2.5: Step Cost & Shortest Path
  function mountShortestRewardGrid(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Step cost and shortest path grid", "0 0 640 400");
    ctx.stage.append(svg);

    let stepCost = -0.5;
    function makeEnv() {
      const tiles = new Array(24).fill(TILES.EMPTY);
      tiles[7] = TILES.WALL;
      tiles[13] = TILES.WALL;
      tiles[11] = TILES.TREAT;
      tiles[23] = TILES.GOAL;
      return new R.GridEnv({ cols: 6, rows: 4, tiles, start: 18, goal: 23, goalReward: 12, treatReward: 1.2, stepPenalty: stepCost });
    }

    let env = makeEnv();
    const board = createGridBoard(ctx, svg, env);
    const pathLine = ctx.shape(svg, "polyline", { fill: "none", stroke: "#0284c7", "stroke-width": 4.5, "stroke-linecap": "round" });
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    let pathCells = [18];
    let animIdx = 0;
    let accum = 0;

    function solve() {
      env = makeEnv();
      const res = R.DynamicProgramming.solveValueIteration(env, 0.96, 80, 1e-4);
      board.render(env, { viewMode: "arrows", values: res.V, policy: res.pi });

      const seq = [env.start];
      let cur = env.start;
      for (let k = 0; k < 20; k++) {
        cur = env._moveCell(cur, res.pi[cur], 0);
        seq.push(cur);
        if (cur === env.goal) break;
      }
      pathCells = seq;
      animIdx = 0;
      pathLine.setAttribute(
        "points",
        seq.map((c) => {
          const p = board.cellCenter(c);
          return `${fmt(p.x, 1)},${fmt(p.y, 1)}`;
        }).join(" "),
      );
      addReadout(ctx, [
        ["Step Cost", fmt(stepCost, 2), "var(--rl-svg-coral)"],
        ["Optimal Steps", `${seq.length - 1} hops`],
        ["Start Value V*", fmt(res.V[env.start], 2), "var(--rl-svg-mint)"],
      ]);
    }

    board.layer.addEventListener("click", (ev) => {
      const g = ev.target.closest?.("[data-cell]");
      if (!g) return;
      const c = Number(g.getAttribute("data-cell"));
      if (c === env.start || c === env.goal) return;
      env.tiles[c] = env.tiles[c] === TILES.WALL ? TILES.EMPTY : TILES.WALL;
      ctx.sfx.pop();
      const res = R.DynamicProgramming.solveValueIteration(env, 0.96, 80, 1e-4);
      board.render(env, { viewMode: "arrows", values: res.V, policy: res.pi });
      const seq = [env.start];
      let cur = env.start;
      for (let k = 0; k < 20; k++) {
        cur = env._moveCell(cur, res.pi[cur], 0);
        seq.push(cur);
        if (cur === env.goal) break;
      }
      pathCells = seq;
      pathLine.setAttribute("points", seq.map((cell) => {
        const p = board.cellCenter(cell);
        return `${fmt(p.x, 1)},${fmt(p.y, 1)}`;
      }).join(" "));
      addReadout(ctx, [
        ["Step Cost", fmt(stepCost, 2), "var(--rl-svg-coral)"],
        ["Optimal Steps", `${seq.length - 1} hops`],
        ["Start Value V*", fmt(res.V[env.start], 2), "var(--rl-svg-mint)"],
      ]);
    });

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0", label: "0.0 (No Rush)" },
          { value: "-0.5", label: "−0.5 (Brisk)" },
          { value: "-2", label: "−2.0 (Sprint!)" },
        ],
        "-0.5",
        (v) => {
          stepCost = Number(v);
          ctx.sfx.chime();
          solve();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("↺ Reset Walls", () => {
        ctx.sfx.pop();
        solve();
      }),
    ]);

    solve();
    rafLoop(ctx, (dt, t) => {
      accum += dt;
      if (accum >= 0.32 && pathCells.length > 1) {
        accum = 0;
        animIdx = (animIdx + 1) % pathCells.length;
      }
      const p = board.cellCenter(pathCells[animIdx] || env.start);
      buddy.update({ x: p.x, y: p.y, t, mood: animIdx === pathCells.length - 1 ? "celebrate" : "move" });
    });
  }

  // 2.6: Moving Goalposts (Nonstationary Bandits)
  function mountMovingGoalNonstationary(ctx) {
    const { clamp, fmt, addReadout, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Nonstationary bandit tracking moving fruit trees", "0 0 640 400");
    ctx.stage.append(svg);

    let stepRule = "const"; // const (alpha=0.25) vs avg (1/n)
    let treeProbs = [0.85, 0.25];
    let qEst = [0.5, 0.5];
    let counts = [0, 0];
    let round = 0;
    let shifted = false;
    let qHist = [[0, 0.5]];
    let trueHist = [[0, 0.85]];
    let mood = "idle";

    const ax = axes(ctx, svg, { x: 64, y: 42, w: 540, h: 256 }, { x: [0, 80], y: [0, 1] }, { xLabel: "Trials t", yLabel: "Tree A Prob" });
    const trueLine = ctx.shape(svg, "path", { fill: "none", stroke: "#16a34a", "stroke-width": 3, "stroke-dasharray": "6 4" });
    const estLine = ctx.shape(svg, "path", { fill: "none", stroke: "#d97706", "stroke-width": 3.5 });
    ctx.shape(svg, "text", { x: 180, y: 28, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "--- True Tree A Odds" });
    ctx.shape(svg, "text", { x: 460, y: 28, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-amber)", text: "─── Buddy Estimate Q(A)" });
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function resetAll() {
      treeProbs = [0.85, 0.25];
      qEst = [0.5, 0.5];
      counts = [0, 0];
      round = 0;
      shifted = false;
      qHist = [[0, 0.5]];
      trueHist = [[0, 0.85]];
      mood = "idle";
      render();
    }

    function runSteps(n) {
      for (let i = 0; i < n; i++) {
        if (round >= 80) break;
        round++;
        if (round === 35 && !shifted) {
          shifted = true;
          treeProbs = [0.2, 0.88];
        }
        const arm = Math.random() < 0.12 ? (Math.random() < 0.5 ? 0 : 1) : qEst[0] >= qEst[1] ? 0 : 1;
        const r = Math.random() < treeProbs[arm] ? 1 : 0;
        counts[arm]++;
        const alpha = stepRule === "const" ? 0.25 : 1 / counts[arm];
        qEst[arm] += alpha * (r - qEst[arm]);
        qHist.push([round, qEst[0]]);
        trueHist.push([round, treeProbs[0]]);
      }
      mood = shifted && qEst[0] < 0.4 ? "happy" : "explore";
      ctx.sfx.chime();
      ctx.status(
        shifted
          ? stepRule === "const"
            ? "α = 0.25 forgot stale pulls and adapted to the moving tree!"
            : "1/n averaging moved too slowly after trial 35!"
          : "Run past trial 35 to watch the secret fruit trees swap!",
        shifted && stepRule === "const" ? "good" : "",
      );
      render();
    }

    function render() {
      trueLine.setAttribute("d", pathFromPoints(trueHist.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(clamp(y, 0, 1))])));
      estLine.setAttribute("d", pathFromPoints(qHist.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(clamp(y, 0, 1))])));
      addReadout(ctx, [
        ["Step Size α", stepRule === "const" ? "Constant 0.25" : "Sample Avg 1/n"],
        ["Trial", `${round} / 80 ${shifted ? "(Swapped!)" : ""}`],
        ["Tree A Est.", `${fmt(qEst[0], 2)} (True ${treeProbs[0]})`],
        ["Tree B Est.", `${fmt(qEst[1], 2)} (True ${treeProbs[1]})`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "const", label: "⚡ Constant α=0.25" },
          { value: "avg", label: "🐢 Sample Avg 1/n" },
        ],
        stepRule,
        (v) => {
          stepRule = v;
          resetAll();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🍎 +20 Trials", () => runSteps(20), { primary: true }),
      ctx.btn("⚡ Run All 80", () => runSteps(80)),
      ctx.btn("↺ Reset", resetAll),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 96, y: 344, t, mood });
    });
  }

  // 2.7: Windy Gridworld Drift
  function mountWindyGridDrift(ctx) {
    const { clamp, fmt, addReadout, moveHandle, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Windy gridworld drift board", "0 0 640 400");
    ctx.stage.append(svg);

    const cols = 6;
    const rows = 4;
    let windStrength = 1;
    const tiles = new Array(24).fill(TILES.EMPTY);
    tiles[17] = TILES.GOAL;
    const env = new R.GridEnv({ cols, rows, tiles, start: 12, goal: 17, goalReward: 15, stepPenalty: -0.4 });
    const board = createGridBoard(ctx, svg, env, { x: 40, y: 42, w: 492, h: 318 });

    const windLabels = [0, 1, 2, 3, 4, 5].map((c) =>
      ctx.shape(svg, "text", {
        x: board.originX + c * board.cellW + board.cellW / 2,
        y: 28,
        "text-anchor": "middle",
        "font-size": 12,
        "font-weight": 800,
        fill: "var(--rl-svg-blue)",
        text: "",
      }),
    );

    const pathLine = ctx.shape(svg, "polyline", { fill: "none", stroke: "#0284c7", "stroke-width": 4.5, "stroke-linecap": "round" });
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    const handlesLayer = ctx.shape(svg, "g", {});

    ctx.shape(svg, "text", { x: 584, y: 54, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "Wind" });
    const wHandle = ctx.handle(handlesLayer, 584, 190, {
      r: 13,
      hitR: 25,
      color: "#0284c7",
      label: "💨",
      pulse: true,
      attrs: { "aria-label": "Drag wind strength" },
      onDrag: (_px, py) => {
        const cy = clamp(py, 80, 320);
        moveHandle(wHandle, 584, cy);
        windStrength = cy < 150 ? 2 : cy < 245 ? 1 : 0;
        ctx.sfx.pop();
        solveAndRender();
      },
    });

    function windAtCol(col) {
      if (col < 2 || col === 5) return 0;
      return windStrength;
    }

    function solveAndRender() {
      const V = new Float64Array(24);
      const pi = new Uint8Array(24);
      const dirs = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      for (let it = 0; it < 40; it++) {
        const nV = new Float64Array(24);
        for (let c = 0; c < 24; c++) {
          if (c === env.goal) continue;
          const [x, y] = env.xy(c);
          let best = -Infinity;
          let bestA = 0;
          for (let a = 0; a < 4; a++) {
            const nx = clamp(x + dirs[a][0], 0, cols - 1);
            const ny = clamp(y + dirs[a][1] - windAtCol(x), 0, rows - 1);
            const nc = env.idx(nx, ny);
            const r = nc === env.goal ? 15 : -0.4;
            const q = r + (nc === env.goal ? 0 : 0.95 * V[nc]);
            if (q > best) {
              best = q;
              bestA = a;
            }
          }
          nV[c] = best;
          pi[c] = bestA;
        }
        V.set(nV);
      }

      board.render(env, { viewMode: "arrows", values: V, policy: pi });
      windLabels.forEach((el, c) => {
        const w = windAtCol(c);
        el.textContent = w > 0 ? `↑×${w}` : "·";
      });

      const seq = [env.start];
      let cur = env.start;
      for (let k = 0; k < 16; k++) {
        const [x, y] = env.xy(cur);
        const d = dirs[pi[cur]];
        const nx = clamp(x + d[0], 0, cols - 1);
        const ny = clamp(y + d[1] - windAtCol(x), 0, rows - 1);
        cur = env.idx(nx, ny);
        seq.push(cur);
        if (cur === env.goal) break;
      }
      pathLine.setAttribute(
        "points",
        seq.map((c) => {
          const p = board.cellCenter(c);
          return `${fmt(p.x, 1)},${fmt(p.y, 1)}`;
        }).join(" "),
      );

      addReadout(ctx, [
        ["Center Crosswind", `↑ ${windStrength} rows`],
        ["Start Value V*", fmt(V[env.start], 2)],
        ["Steps to Goal", `${seq.length - 1} hops`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0", label: "Calm (0)" },
          { value: "1", label: "Breeze (↑1)" },
          { value: "2", label: "Gale (↑2)" },
        ],
        "1",
        (v) => {
          windStrength = Number(v);
          moveHandle(wHandle, 584, windStrength === 2 ? 105 : windStrength === 1 ? 190 : 290);
          ctx.sfx.whoosh();
          solveAndRender();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("💨 Gust Test", () => {
        windStrength = (windStrength + 1) % 3;
        moveHandle(wHandle, 584, windStrength === 2 ? 105 : windStrength === 1 ? 190 : 290);
        ctx.sfx.whoosh();
        solveAndRender();
      }, { primary: true }),
    ]);

    solveAndRender();
    rafLoop(ctx, (_dt, t) => {
      const sp = board.cellCenter(env.start);
      buddy.update({ x: sp.x, y: sp.y, t, mood: windStrength > 0 ? "explore" : "happy" });
    });
  }

  // 2.8: 1-Step vs N-Step Lookahead
  function mountNStepLookahead(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("N-step lookahead corridor", "0 0 640 400");
    ctx.stage.append(svg);

    const N_STATES = 8;
    let nStep = 2;
    let V = new Float64Array(N_STATES);
    let episodes = 0;
    const gamma = 0.9;
    const alpha = 0.4;

    ctx.shape(svg, "rect", { x: 26, y: 66, width: 588, height: 224, rx: 22, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    const cells = [];
    for (let i = 0; i < N_STATES; i++) {
      const cx = 64 + i * 72;
      const cy = 176;
      const box = ctx.shape(svg, "rect", { x: cx - 30, y: cy - 42, width: 60, height: 84, rx: 14, fill: "var(--surface-low)", stroke: "var(--line-strong)", "stroke-width": 2 });
      const heat = ctx.shape(svg, "rect", { x: cx - 28, y: cy - 40, width: 56, height: 80, rx: 12, fill: "#16a34a", opacity: 0 });
      const lbl = ctx.shape(svg, "text", { x: cx, y: cy - 12, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: i === 7 ? "🏆" : `S${i}` });
      const val = ctx.shape(svg, "text", { x: cx, y: cy + 20, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, text: "0.00" });
      cells.push({ box, heat, lbl, val, cx, cy });
    }

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let visX = 64;

    function runEpisode() {
      episodes++;
      // Trajectory s0->s1->...->s7 with reward +10 at s6->s7
      const rewards = [0, 0, 0, 0, 0, 0, 10];
      const T = 7;
      for (let t = 0; t < T; t++) {
        let G = 0;
        const limit = Math.min(T, t + nStep);
        for (let k = t; k < limit; k++) {
          G += Math.pow(gamma, k - t) * rewards[k];
        }
        if (t + nStep < T) {
          G += Math.pow(gamma, nStep) * V[t + nStep];
        }
        V[t] += alpha * (G - V[t]);
      }
      ctx.sfx.chime();
      ctx.status(`Episode #${episodes} with n=${nStep} reached S${Math.max(0, 7 - nStep)} immediately!`);
      render();
    }

    function render() {
      cells.forEach((c, i) => {
        const norm = Math.max(0, Math.min(1, V[i] / 10));
        c.heat.setAttribute("opacity", (norm * 0.45).toFixed(2));
        c.val.textContent = i === 7 ? "+10" : fmt(V[i], 2);
      });
      addReadout(ctx, [
        ["Lookahead n", `${nStep}-step TD`],
        ["Episodes Run", episodes],
        ["Start Value V(S₀)", fmt(V[0], 3)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "1", label: "n = 1 (TD0)" },
          { value: "2", label: "n = 2" },
          { value: "4", label: "n = 4" },
          { value: "8", label: "n = 8 (MC)" },
        ],
        "2",
        (v) => {
          nStep = Number(v);
          V.fill(0);
          episodes = 0;
          ctx.sfx.pop();
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🚶 Run +1 Episode", runEpisode, { primary: true }),
      ctx.btn("⚡ +5 Episodes", () => {
        for (let i = 0; i < 5; i++) runEpisode();
      }),
      ctx.btn("↺ Zero V", () => {
        V.fill(0);
        episodes = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      const target = cells[Math.min(7, episodes % 8)].cx;
      visX += (target - visX) * 6 * dt;
      buddy.update({ x: visX, y: 330, t, mood: episodes > 0 ? "happy" : "idle" });
    });
  }

  // 2.9: Explore-Then-Commit Budget
  function mountExploreBudget(ctx) {
    const { clamp, fmt, addReadout, moveHandle, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Explore then commit budget planner", "0 0 640 400");
    ctx.stage.append(svg);

    const N = 60;
    const probs = [0.28, 0.78, 0.48];
    let mExplore = 15; // total explore pulls (mExplore/3 per chest)
    let expectedTotal = 0;
    let lastSim = 0;
    let mood = "idle";

    ctx.shape(svg, "rect", { x: 30, y: 36, width: 580, height: 260, rx: 22, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 68, "text-anchor": "middle", "font-size": 14, "font-weight": 800, text: "Budget Split: Explore Pulls vs Commit Harvest" });

    const expBar = ctx.shape(svg, "rect", { x: 64, y: 112, width: 128, height: 42, rx: 10, fill: "#0369a1" });
    const comBar = ctx.shape(svg, "rect", { x: 196, y: 112, width: 380, height: 42, rx: 10, fill: "#15803d" });
    const expTxt = ctx.shape(svg, "text", { x: 128, y: 138, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#ffffff", text: "Explore: 15" });
    const comTxt = ctx.shape(svg, "text", { x: 386, y: 138, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#ffffff", text: "Commit: 45" });

    const outcomeTxt = ctx.shape(svg, "text", { x: 320, y: 214, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--rl-svg-mint)", text: "Tap Simulate!" });
    const subTxt = ctx.shape(svg, "text", { x: 320, y: 244, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--rl-svg-muted)", text: "Drag handle to tune explore pulls m" });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    const handlesLayer = ctx.shape(svg, "g", {});

    const mToX = (m) => 64 + (clamp(m, 3, 57) / N) * 512;
    const xToM = (px) => Math.round(clamp(((px - 64) / 512) * N, 3, 57) / 3) * 3;

    const splitHandle = ctx.handle(handlesLayer, mToX(mExplore), 133, {
      r: 14,
      hitR: 26,
      color: "#f59e0b",
      label: "⇄",
      pulse: true,
      attrs: { "aria-label": "Drag explore-commit split" },
      onDrag: (px) => {
        mExplore = xToM(px);
        moveHandle(splitHandle, mToX(mExplore), 133);
        ctx.sfx.pop();
        render();
      },
    });

    function runHarvest(batches = 20) {
      let sum = 0;
      for (let b = 0; b < batches; b++) {
        const perArm = Math.max(1, Math.floor(mExplore / 3));
        const wins = [0, 0, 0];
        let rew = 0;
        for (let a = 0; a < 3; a++) {
          for (let k = 0; k < perArm; k++) {
            const r = Math.random() < probs[a] ? 1 : 0;
            wins[a] += r;
            rew += r;
          }
        }
        let best = 0;
        for (let a = 1; a < 3; a++) if (wins[a] > wins[best]) best = a;
        const remain = N - perArm * 3;
        for (let k = 0; k < remain; k++) {
          if (Math.random() < probs[best]) rew++;
        }
        sum += rew;
        lastSim = rew;
      }
      expectedTotal = sum / batches;
      mood = expectedTotal >= 38 ? "celebrate" : "happy";
      ctx.sfx.win();
      render();
    }

    function render() {
      const wExp = Math.max(36, Math.round((mExplore / N) * 512));
      const wCom = Math.max(36, 512 - wExp - 4);
      expBar.setAttribute("width", String(wExp));
      comBar.setAttribute("x", String(64 + wExp + 4));
      comBar.setAttribute("width", String(wCom));
      expTxt.setAttribute("x", String(64 + wExp / 2));
      expTxt.textContent = wExp > 78 ? `Explore: ${mExplore}` : `${mExplore}`;
      comTxt.setAttribute("x", String(64 + wExp + 4 + wCom / 2));
      comTxt.textContent = wCom > 78 ? `Commit: ${N - mExplore}` : `${N - mExplore}`;
      outcomeTxt.textContent = expectedTotal ? `Avg Harvest: ${fmt(expectedTotal, 1)} / 60` : "Tap Run Harvest!";
      addReadout(ctx, [
        ["Explore Pulls (m)", `${mExplore} (${mExplore / 3} each)`],
        ["Commit Pulls", `${N - mExplore}`],
        ["Mean Treats Won", expectedTotal ? `${fmt(expectedTotal, 1)} (Last ${lastSim})` : "—"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🌾 Run Harvest (×20)", () => runHarvest(20), { primary: true }),
      ctx.btn("⚡ Balanced (m=15)", () => {
        mExplore = 15;
        moveHandle(splitHandle, mToX(mExplore), 133);
        runHarvest(30);
      }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 320, y: 342, t, mood, scale: 1.15 });
    });
  }

  S.registerUnit("rl", "u2-bandits-horizons", [
    {
      id: "mystery-bandits",
      tier: "7-12",
      icon: "🎰",
      title: "Mystery Treat Machines",
      prompt: "Test the snack machines! Balance exploring new odds and picking the winner.",
      speech: {
        en: "Test the four treat machines and find which one pays out best!",
        fr: "Teste les quatre machines à goûters pour trouver la plus généreuse !",
        zh: "试一试四台零食机，找出哪一台吐出奖励的几率最高！",
        yue: "試下四部零食機，搵出邊一部跌出獎勵嘅機會最高！",
      },
      biggerIdea: {
        summary: "Every pull gives either a treat or information. UCB1 and Thompson Sampling balance trying unknowns with cashing in on winners.",
        formula: "UCB1(i) = μ̂_i + √( 2 ln(t) / n_i )",
        note: "Cumulative regret measures how many treats we missed compared to knowing the best machine from day one.",
      },
      mount: (ctx) => mountMysteryBandits(L().wrapCtx(ctx)),
    },
    {
      id: "reward-hacking",
      tier: "7-12",
      icon: "⭐",
      title: "Breadcrumbs & Reward Traps",
      prompt: "See how a respawning star tricks your buddy—then fix it with shaping!",
      speech: {
        en: "Watch what happens when a buddy spins on a tiny star forever instead of finishing!",
        fr: "Observe ton ami tourner en rond sur une étoile au lieu de finir, puis corrige la règle !",
        zh: "看看反复刷新的星星怎么把小伙伴骗住，再用势能引导修好它！",
        yue: "睇下不斷重生嘅星星點樣令好朋友兜圈唔走，再用勢能引導整返好佢！",
      },
      biggerIdea: {
        summary: "Agents optimize exactly what we reward, not what we meant! Potential-based shaping keeps the true goal optimal.",
        formula: "F(s, s′) = γ Φ(s′) − Φ(s),  Φ(s) ≥ 0",
        note: "Because non-negative potentials telescope without creating positive loops, no cycle can beat reaching the trophy.",
      },
      mount: (ctx) => mountRewardHacking(L().wrapCtx(ctx)),
    },
    {
      id: "epsilon-explorer",
      tier: "7-12",
      icon: "🎲",
      title: "Explore vs Exploit Dial",
      prompt: "Drag the exploration dial ε and watch how regret climbs when ε is too low or too high!",
      speech: {
        en: "Slide the exploration dial to see why zero curiosity gets stuck and too much randomness wastes turns.",
        fr: "Glisse le cadran d’exploration pour voir pourquoi trop peu ou trop de hasard fait perdre des points.",
        zh: "拖动探索率滑钮，看看太贪心或太随机为什么都会增加遗憾值！",
        yue: "拖動探索率手掣，睇下太貪心或者太隨機點解都會增加遺憾值！",
      },
      biggerIdea: {
        summary: "With ε = 0, a learner can lock onto a weak choice forever. With ε = 1, it ignores winners! A small ε keeps learning.",
        formula: "R_T = ∑_{t=1}^T (μ* − μ_{a_t})",
        note: "Notice how ε ≈ 10–15% beats both extremes over 120 pulls.",
      },
      mount: (ctx) => mountEpsilonExplorer(L().wrapCtx(ctx)),
    },
    {
      id: "greedy-vs-curious-dice",
      tier: "7-12",
      icon: "🎯",
      title: "Greedy vs Optimistic Dice",
      prompt: "Compare pessimistic Q₀=0 against optimistic Q₀=+5 guesses on three loaded dice!",
      speech: {
        en: "Start with high optimistic guesses so your buddy tries every die before choosing its favorite!",
        fr: "Commence avec des attentes optimistes pour pousser ton ami à tester chaque dé !",
        zh: "用乐观初始值让小伙伴主动把每个骰子都试一遍，再挑出最好的那个！",
        yue: "用樂觀初始值令好朋友主動試晒每粒骰仔，先至揀出最勁嗰粒！",
      },
      biggerIdea: {
        summary: "When initial value estimates are higher than real rewards, every untested action looks exciting until reality pulls it down.",
        formula: "Q_{t+1}(a) = Q_t(a) + α (r − Q_t(a)),  Q_0 = +5",
        note: "Optimism in the face of uncertainty turns a purely greedy agent into a smart explorer.",
      },
      mount: (ctx) => mountGreedyVsCuriousDice(L().wrapCtx(ctx)),
    },
    {
      id: "shortest-reward-grid",
      tier: "7-12",
      icon: "⏱️",
      title: "Step Cost & Shortest Path",
      prompt: "Switch step penalties from 0 to −2 and click cells to watch Buddy race the shortest route!",
      speech: {
        en: "Change the step penalty to see how time pressure makes your buddy skip detours and sprint!",
        fr: "Change le coût par pas pour voir ton ami couper au plus court vers le trophée !",
        zh: "调高每走一步的代价，看看小伙伴怎样放弃绕路、直奔终点！",
        yue: "調高每行一步嘅代價，睇下好朋友點樣唔再兜路、直衝終點！",
      },
      biggerIdea: {
        summary: "If every step costs −0.5 or −2, wandering around wastes points, so optimal plans automatically minimize travel time.",
        formula: "G = R_goal − c · L_path",
        note: "Notice how at step cost 0, Buddy detours for a small berry; at −2, Buddy ignores the berry!",
      },
      mount: (ctx) => mountShortestRewardGrid(L().wrapCtx(ctx)),
    },
    {
      id: "moving-goal-nonstationary",
      tier: "7-12",
      icon: "🍓",
      title: "Moving Goalposts",
      prompt: "Watch secret fruit odds swap at trial 35! Compare constant α vs sample averaging 1/n.",
      speech: {
        en: "When the best fruit tree suddenly moves, constant step size adapts fast while old averages lag behind!",
        fr: "Quand le meilleur arbre change soudainement, un pas constant s’adapte vite !",
        zh: "当最甜的果树中途换位置时，固定步长能很快跟上变化！",
        yue: "當最甜嘅果樹中途換位時，固定步長好快就跟得上變化！",
      },
      biggerIdea: {
        summary: "Sample averaging (α = 1/n) weighs ancient history equally with today. Constant α ∈ (0,1) gives exponentially more weight to recent clues.",
        formula: "Q_{k+1} = (1−α)^k Q_1 + ∑_{i=1}^k α(1−α)^{k−i} r_i",
        note: "Real-world robots face shifting weather and batteries, making constant α essential.",
      },
      mount: (ctx) => mountMovingGoalNonstationary(L().wrapCtx(ctx)),
    },
    {
      id: "windy-grid-drift",
      tier: "7-12",
      icon: "💨",
      title: "Windy Gridworld Drift",
      prompt: "Drag the Wind handle! Watch optimal arrows aim upwind before crossing the gusty center.",
      speech: {
        en: "Increase the upward crosswind and watch your buddy aim lower on purpose to land on the trophy!",
        fr: "Augmente le vent de travers et regarde ton ami viser plus bas pour atteindre le trophée !",
        zh: "调大中间的上升强风，看看小伙伴怎么故意往逆风方向多走几步！",
        yue: "調大中間嘅上升強風，睇下好朋友點樣專登向逆風方向行嚟抵消風力！",
      },
      biggerIdea: {
        summary: "In a windy world, actions combine with environment drift. Optimal policies anticipate the push ahead of time.",
        formula: "s′ = move(s, a) + wind(col(s))",
        note: "Try Gale (↑2) to watch the path dip down before entering column 2!",
      },
      mount: (ctx) => mountWindyGridDrift(L().wrapCtx(ctx)),
    },
    {
      id: "n-step-lookahead-crumbs",
      tier: "7-12",
      icon: "🔗",
      title: "1-Step vs N-Step Lookahead",
      prompt: "Switch n = 1, 2, 4, 8 and run episodes to watch rewards echo backward down the hallway!",
      speech: {
        en: "Compare 1-step updates with 4-step and 8-step lookahead along a long hallway!",
        fr: "Compare la mise à jour à 1 pas avec 4 et 8 pas d’avance dans un long couloir !",
        zh: "对比单步更新和多步前瞻，看看终点奖励怎么一回合传回更远！",
        yue: "對比單步更新同多步前瞻，睇下終點獎勵點樣一回合傳返去更遠！",
      },
      biggerIdea: {
        summary: "1-step TD only moves reward backward one square per episode. N-step returns bridge n squares in a single episode!",
        formula: "G_{t:t+n} = r_t + γ r_{t+1} + … + γ^{n−1} r_{t+n−1} + γ^n V(s_{t+n})",
        note: "N-step methods smoothly connect TD(0) at n=1 to Monte Carlo at n=∞.",
      },
      mount: (ctx) => mountNStepLookahead(L().wrapCtx(ctx)),
    },
    {
      id: "explore-budget-countdown",
      tier: "7-12",
      icon: "⏳",
      title: "Explore-Then-Commit Budget",
      prompt: "Drag the split handle between Exploring and Harvesting 60 pulls to maximize total treats!",
      speech: {
        en: "Choose how many turns to spend testing chests before committing the rest to the winner!",
        fr: "Choisis combien de tours consacrer aux tests avant de tout miser sur le meilleur coffre !",
        zh: "分配好有限的六十次机会：先测试多少次，再用剩下的全部收获奖励！",
        yue: "分配好有限嘅六十次機會：先測試幾多次，再用剩低嘅全部收割獎勵！",
      },
      biggerIdea: {
        summary: "Too few test pulls risks committing to the wrong chest; too many test pulls wastes harvest turns on losers.",
        formula: "m* ≈ O( (N / Δ²)^{2/3} )",
        note: "Explore-Then-Commit is one of the cleanest mathematical illustrations of the exploration budget trade-off.",
      },
      mount: (ctx) => mountExploreBudget(L().wrapCtx(ctx)),
    },
  ]);
})();
