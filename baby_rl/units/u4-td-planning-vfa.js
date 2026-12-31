/* Unit 4 (Undergraduate): Control, Planning & Function Approximation — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const R = window.RLEngine;
  const C = window.RLCharacters;
  const L = () => window.RLBuddyLab;
  const { TILES } = R;

  // 4.1: Cliff Walk: Q-Learning vs. SARSA — Preserves original Ch.7 contract
  function mountCliffWalk(ctx) {
    const { addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Cliff Walk Q-Learning vs SARSA", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(32).fill(TILES.EMPTY);
    for (let x = 1; x <= 6; x++) tiles[3 * 8 + x] = TILES.HAZARD;
    tiles[31] = TILES.GOAL;
    const env = new R.GridEnv({
      cols: 8,
      rows: 4,
      tiles,
      start: 24,
      goal: 31,
      stepPenalty: -1,
      hazardPenalty: -50,
      goalReward: 10,
      terminalOnHazard: true,
      taskType: "cliff",
    });

    let eps = 0.15;
    let qAgent = new R.TabularTD(env, { algo: "q-learning", fixedEpsilon: eps, gamma: 0.95, alpha: 0.3, rng: R.mulberry32(42), maxSteps: 80 });
    let sAgent = new R.TabularTD(env, { algo: "sarsa", fixedEpsilon: eps, gamma: 0.95, alpha: 0.3, rng: R.mulberry32(42), maxSteps: 80 });

    const board = createGridBoard(ctx, svg, env, { x: 36, y: 36, w: 568, h: 310 });
    const qPathLine = ctx.shape(svg, "polyline", { fill: "none", stroke: "#0284c7", "stroke-width": 4, "stroke-linecap": "round", "stroke-linejoin": "round", "stroke-dasharray": "7 5" });
    const sPathLine = ctx.shape(svg, "polyline", { fill: "none", stroke: "#16a34a", "stroke-width": 4.5, "stroke-linecap": "round", "stroke-linejoin": "round" });
    ctx.shape(svg, "text", { x: 160, y: 24, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "--- Q-Learning (Optimal Risk)" });
    ctx.shape(svg, "text", { x: 470, y: 24, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "─── SARSA (Safe Detour)" });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let qOnline = 0;
    let sOnline = 0;

    function render() {
      board.render(env, { viewMode: "play" });
      const qRoll = qAgent.rolloutGreedy(25);
      const sRoll = sAgent.rolloutGreedy(25);
      const toPts = (path, offset) =>
        path
          .map((s) => {
            const p = board.cellCenter(env.decode(s)[0]);
            return `${(p.x + offset).toFixed(1)},${(p.y + offset).toFixed(1)}`;
          })
          .join(" ");
      qPathLine.setAttribute("points", toPts(qRoll.path, -4));
      sPathLine.setAttribute("points", toPts(sRoll.path, 4));
      addReadout(ctx, [
        ["Explore ε", `${Math.round(eps * 100)}%`],
        ["Q-Learning Online", qAgent.episodes ? qOnline.toFixed(1) : "—", "var(--rl-svg-blue)"],
        ["SARSA Online", sAgent.episodes ? sOnline.toFixed(1) : "—", "var(--rl-svg-mint)"],
        ["Path Steps (Q / S)", `${qRoll.steps} / ${sRoll.steps}`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0.05", label: "ε = 5%" },
          { value: "0.15", label: "ε = 15%" },
          { value: "0.25", label: "ε = 25%" },
        ],
        "0.15",
        (v) => {
          eps = Number(v);
          qAgent = new R.TabularTD(env, { algo: "q-learning", fixedEpsilon: eps, gamma: 0.95, alpha: 0.3, rng: R.mulberry32(42), maxSteps: 80 });
          sAgent = new R.TabularTD(env, { algo: "sarsa", fixedEpsilon: eps, gamma: 0.95, alpha: 0.3, rng: R.mulberry32(42), maxSteps: 80 });
          qOnline = 0;
          sOnline = 0;
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ Race +250 Episodes", () => {
        qOnline = qAgent.trainEpisodes(250).meanReturn;
        sOnline = sAgent.trainEpisodes(250).meanReturn;
        ctx.sfx.win();
        ctx.status(`Q-Learning hugs the cliff (${qOnline.toFixed(1)}); SARSA stays safe (${sOnline.toFixed(1)})!`, "good");
        render();
      }, { primary: true }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const sp = board.cellCenter(env.start);
      buddy.update({ x: sp.x, y: sp.y - 6, t, mood: qAgent.episodes ? "happy" : "idle" });
    });
  }

  // 4.2: Memory Trails: TD(lambda) & Dyna-Q — Preserves original Ch.8 contract
  function mountTracesDyna(ctx) {
    const { addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Eligibility Traces and Dyna-Q", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(30).fill(TILES.EMPTY);
    for (const w of [7, 13, 19, 10, 16]) tiles[w] = TILES.WALL;
    tiles[29] = TILES.GOAL;
    const env = new R.GridEnv({ cols: 6, rows: 5, tiles, start: 0, goal: 29 });

    let lambda = 0.85;
    let dynaOn = true;
    let td = new R.TabularTD(env, { algo: "q-lambda", lambda, dynaSteps: 5, rng: R.mulberry32(55), maxSteps: 55 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let visX = board.cellCenter(0).x;
    let visY = board.cellCenter(0).y;
    let accum = 0;

    function resetAgent() {
      td = new R.TabularTD(env, {
        algo: lambda > 0 ? "q-lambda" : "q-learning",
        lambda,
        dynaSteps: dynaOn ? 5 : 0,
        rng: R.mulberry32(55),
        maxSteps: 55,
      });
      render();
    }

    function render() {
      const values = td.cellValues(0);
      const policy = new Uint8Array(env.numCells);
      for (let i = 0; i < env.numCells; i++) policy[i] = td.bestAction(i);
      board.render(env, { viewMode: "arrows", values, policy });
      addReadout(ctx, [
        ["Trace λ", lambda],
        ["Dyna-Q Replay", dynaOn ? "5 mental steps/move" : "Off"],
        ["Episodes", td.episodes],
        ["Avg Return", td.meanRecentReturn().toFixed(2)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0", label: "λ = 0 (1-step)" },
          { value: "0.5", label: "λ = 0.5" },
          { value: "0.85", label: "λ = 0.85" },
        ],
        "0.85",
        (v) => {
          lambda = Number(v);
          resetAgent();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("💭 Toggle Dyna-Q", () => {
        dynaOn = !dynaOn;
        ctx.sfx.pop();
        resetAgent();
      }),
      ctx.btn("⚡ +40 Episodes", () => {
        const res = td.trainEpisodes(40, dynaOn ? 5 : 0);
        ctx.sfx.chime();
        ctx.status(`40 episodes! Mean score: ${res.meanReturn.toFixed(1)}`, "good");
        render();
      }, { primary: true }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      accum += dt;
      if (accum >= 0.16) {
        accum = 0;
        td.step();
        render();
      }
      const [cell] = env.decode(td.state);
      const p = board.cellCenter(cell);
      const vx = (p.x - visX) * 10;
      const vy = (p.y - visY) * 10;
      visX += vx * dt;
      visY += vy * dt;
      buddy.update({ x: visX, y: visY, vx, vy, t, mood: "move" });
    });
  }

  // 4.3: Value Iteration Contraction (gamma)
  function mountValueIterationContraction(ctx) {
    const { clamp, fmt, addReadout, moveHandle, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Value iteration Bellman contraction rate", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(20).fill(TILES.EMPTY);
    tiles[7] = TILES.WALL;
    tiles[19] = TILES.GOAL;
    const env = new R.GridEnv({ cols: 5, rows: 4, tiles, start: 0, goal: 19, goalReward: 10 });

    let gamma = 0.8;
    let V = new Float64Array(env.numStates);
    let sweep = 0;
    let deltas = [];
    let bounds = [];
    let d0 = 10;

    const ax = axes(ctx, svg, { x: 64, y: 42, w: 540, h: 244 }, { x: [0, 15], y: [0, 11] }, { xLabel: "Sweep k", yLabel: "||V_{k+1} − V_k||" });
    const empPath = ctx.shape(svg, "path", { fill: "none", stroke: "#0284c7", "stroke-width": 3.5 });
    const boundPath = ctx.shape(svg, "path", { fill: "none", stroke: "#d97706", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
    ctx.shape(svg, "text", { x: 185, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "─── Empirical Δ_k" });
    ctx.shape(svg, "text", { x: 455, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-amber)", text: "--- γ^k Δ₀ Contraction Bound" });

    ctx.shape(svg, "rect", { x: 64, y: 312, width: 512, height: 58, rx: 16, fill: "var(--rl-svg-panel)", stroke: "var(--line)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: 210, y1: 341, x2: 520, y2: 341, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
    const gTxt = ctx.shape(svg, "text", { x: 132, y: 346, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "γ = 0.80" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const gToX = (g) => 210 + clamp((g - 0.3) / 0.65, 0, 1) * 310;
    const xToG = (px) => Math.round(clamp(0.3 + ((px - 210) / 310) * 0.65, 0.3, 0.95) * 20) / 20;

    const gHandle = ctx.handle(handlesLayer, gToX(gamma), 341, {
      r: 12,
      hitR: 25,
      color: "#d97706",
      label: "γ",
      pulse: true,
      attrs: { "aria-label": "Drag contraction factor gamma" },
      onDrag: (px) => {
        gamma = xToG(px);
        moveHandle(gHandle, gToX(gamma), 341);
        resetVI();
      },
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function resetVI() {
      V = new Float64Array(env.numStates);
      sweep = 0;
      deltas = [];
      bounds = [];
      d0 = 10;
      render();
    }

    function stepVI(n = 1) {
      for (let i = 0; i < n; i++) {
        if (sweep >= 15) break;
        const res = R.DynamicProgramming.valueIterationStep(env, V, gamma);
        V = res.V;
        if (sweep === 0) d0 = Math.max(0.1, res.maxDelta);
        deltas.push([sweep, res.maxDelta]);
        bounds.push([sweep, d0 * Math.pow(gamma, sweep)]);
        sweep++;
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      empPath.setAttribute("d", pathFromPoints(deltas.map(([k, d]) => [ax.toSvgX(k), ax.toSvgY(clamp(d, 0, 11))])));
      boundPath.setAttribute("d", pathFromPoints(bounds.map(([k, b]) => [ax.toSvgX(k), ax.toSvgY(clamp(b, 0, 11))])));
      gTxt.textContent = `γ = ${fmt(gamma, 2)}`;
      const lastD = deltas.length ? deltas[deltas.length - 1][1] : 0;
      addReadout(ctx, [
        ["Contraction γ", fmt(gamma, 2)],
        ["Sweeps Done", `${sweep} / 15`],
        ["Latest Δ_k", fmt(lastD, 4), "var(--rl-svg-blue)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🌊 Step 1 Sweep", () => stepVI(1), { primary: true }),
      ctx.btn("⚡ Run 12 Sweeps", () => stepVI(12)),
      ctx.btn("↺ Reset", resetVI),
    ]);

    stepVI(3);
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 540, y: 84, t, mood: sweep >= 8 ? "celebrate" : "idle", scale: 0.95 });
    });
  }

  // 4.4: Policy Iteration: Eval vs Improve
  function mountPolicyIterationEval(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Policy evaluation and greedy improvement board", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(20).fill(TILES.EMPTY);
    tiles[6] = TILES.WALL;
    tiles[13] = TILES.WALL;
    tiles[19] = TILES.GOAL;
    const env = new R.GridEnv({ cols: 5, rows: 4, tiles, start: 0, goal: 19, goalReward: 12 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    let V = new Float64Array(env.numStates);
    let pi = new Uint8Array(env.numStates); // All Up initially (bad policy)
    let evalCount = 0;
    let improveCount = 0;
    let stable = false;

    function evalStep() {
      evalCount++;
      const evalV = new Float64Array(V);
      for (let s = 0; s < env.numStates; s++) {
        if (env.tiles[s] === TILES.WALL || s === env.goal) continue;
        const trans = env.transitions(s, pi[s]);
        let q = 0;
        for (const tr of trans) q += tr.prob * (tr.reward + 0.9 * (tr.done ? 0 : V[tr.nextState]));
        evalV[s] = q;
      }
      V = evalV;
      ctx.sfx.pop();
      render();
    }

    function improveStep() {
      improveCount++;
      let changes = 0;
      const nextPi = new Uint8Array(env.numStates);
      for (let s = 0; s < env.numStates; s++) {
        const { bestAct } = R.DynamicProgramming.backupCell(env, V, s, 0.9);
        nextPi[s] = bestAct;
        if (bestAct !== pi[s] && env.tiles[s] !== TILES.WALL && s !== env.goal) changes++;
      }
      pi = nextPi;
      stable = changes === 0;
      ctx.sfx[stable ? "win" : "chime"]();
      ctx.status(stable ? "✨ Policy Stable! Optimal π* found!" : `Improved ${changes} arrows! Now run Eval sweeps.`, stable ? "good" : "");
      render();
    }

    function render() {
      board.render(env, { viewMode: "arrows", values: V, policy: pi });
      addReadout(ctx, [
        ["Eval Sweeps", evalCount],
        ["Policy Swaps", improveCount],
        ["Converged?", stable ? "✅ Optimal π*" : "⏳ Improving"],
        ["V^π(s₀)", fmt(V[0], 2)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("📏 Eval (3 Sweeps)", () => {
        for (let k = 0; k < 3; k++) evalStep();
      }, { primary: true }),
      ctx.btn("🎯 Improve Policy", improveStep),
      ctx.btn("↺ Reset π₀", () => {
        V.fill(0);
        pi.fill(0);
        evalCount = 0;
        improveCount = 0;
        stable = false;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const p = board.cellCenter(0);
      buddy.update({ x: p.x, y: p.y, t, mood: stable ? "celebrate" : "idle" });
    });
  }

  // 4.5: Double Q-Learning vs Maximization Bias
  function mountDoubleQBias(ctx) {
    const { clamp, fmt, addReadout, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Sutton Barto maximization bias fork", "0 0 640 400");
    ctx.stage.append(svg);

    // State A: Right -> Terminal (r=0). Left -> State B with 6 noisy actions r ~ Uniform(-1.5, +1.3) (mean -0.1)
    let ep = 0;
    let qLeftCount = 0;
    let dqLeftCount = 0;
    let qLeftCurve = [[0, 50]];
    let dqLeftCurve = [[0, 50]];

    let QA = [0, 0];
    let QB = new Float64Array(6);
    let Q1A = [0, 0];
    let Q2A = [0, 0];
    let Q1B = new Float64Array(6);
    let Q2B = new Float64Array(6);

    const ax = axes(ctx, svg, { x: 64, y: 46, w: 540, h: 256 }, { x: [0, 150], y: [0, 100] }, { xLabel: "Episodes", yLabel: "% Wrong Left" });
    const qLine = ctx.shape(svg, "path", { fill: "none", stroke: "#ef4444", "stroke-width": 3.5 });
    const dqLine = ctx.shape(svg, "path", { fill: "none", stroke: "#16a34a", "stroke-width": 3.5 });
    ctx.shape(svg, "text", { x: 185, y: 28, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-coral)", text: "─── Standard Q (Max Bias!)" });
    ctx.shape(svg, "text", { x: 455, y: 28, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "─── Double Q (Unbiased)" });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function noisyReward() {
      return -0.1 + (Math.random() - 0.5) * 2.8;
    }

    function runBatch(n) {
      const eps = 0.1;
      const alpha = 0.15;
      for (let i = 0; i < n; i++) {
        if (ep >= 150) break;
        ep++;
        // Standard Q
        const actQ = Math.random() < eps ? (Math.random() < 0.5 ? 0 : 1) : QA[0] >= QA[1] ? 0 : 1;
        if (actQ === 0) {
          qLeftCount++;
          const maxB = Math.max(...QB);
          QA[0] += alpha * (0 + maxB - QA[0]);
          const bAct = Math.floor(Math.random() * 6);
          QB[bAct] += alpha * (noisyReward() - QB[bAct]);
        } else {
          QA[1] += alpha * (0 - QA[1]);
        }

        // Double Q
        const sumA0 = Q1A[0] + Q2A[0];
        const sumA1 = Q1A[1] + Q2A[1];
        const actDQ = Math.random() < eps ? (Math.random() < 0.5 ? 0 : 1) : sumA0 >= sumA1 ? 0 : 1;
        if (actDQ === 0) {
          dqLeftCount++;
          if (Math.random() < 0.5) {
            let bestB = 0;
            for (let b = 1; b < 6; b++) if (Q1B[b] > Q1B[bestB]) bestB = b;
            Q1A[0] += alpha * (Q2B[bestB] - Q1A[0]);
            const bAct = Math.floor(Math.random() * 6);
            Q1B[bAct] += alpha * (noisyReward() - Q1B[bAct]);
          } else {
            let bestB = 0;
            for (let b = 1; b < 6; b++) if (Q2B[b] > Q2B[bestB]) bestB = b;
            Q2A[0] += alpha * (Q1B[bestB] - Q2A[0]);
            const bAct = Math.floor(Math.random() * 6);
            Q2B[bAct] += alpha * (noisyReward() - Q2B[bAct]);
          }
        } else {
          if (Math.random() < 0.5) Q1A[1] += alpha * (0 - Q1A[1]);
          else Q2A[1] += alpha * (0 - Q2A[1]);
        }

        qLeftCurve.push([ep, (qLeftCount / ep) * 100]);
        dqLeftCurve.push([ep, (dqLeftCount / ep) * 100]);
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      qLine.setAttribute("d", pathFromPoints(qLeftCurve.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(clamp(y, 0, 100))])));
      dqLine.setAttribute("d", pathFromPoints(dqLeftCurve.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(clamp(y, 0, 100))])));
      addReadout(ctx, [
        ["Episodes", `${ep} / 150`],
        ["Q-Learning Left %", ep ? `${Math.round((qLeftCount / ep) * 100)}%` : "—", "var(--rl-svg-coral)"],
        ["Double Q Left %", ep ? `${Math.round((dqLeftCount / ep) * 100)}%` : "—", "var(--rl-svg-mint)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("⚡ +30 Episodes", () => runBatch(30), { primary: true }),
      ctx.btn("🚀 Run 150", () => runBatch(150)),
      ctx.btn("↺ Reset", () => {
        ep = 0;
        qLeftCount = 0;
        dqLeftCount = 0;
        qLeftCurve = [[0, 50]];
        dqLeftCurve = [[0, 50]];
        QA = [0, 0];
        QB.fill(0);
        Q1A = [0, 0];
        Q2A = [0, 0];
        Q1B.fill(0);
        Q2B.fill(0);
        ctx.sfx.pop();
        render();
      }),
    ]);

    runBatch(30);
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 96, y: 344, t, mood: ep > 30 ? "happy" : "idle" });
    });
  }

  // 4.6: Tile Coding & Linear VFA
  function mountTileCodingVfa(ctx) {
    const { clamp, fmt, addReadout, moveHandle, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Tile coding linear value function approximation", "0 0 640 400");
    ctx.stage.append(svg);

    let numTilings = 4;
    let probeX = 0.45;
    const trueFn = (x) => 4 + 3.2 * Math.sin(x * Math.PI * 1.8) - 1.2 * Math.cos(x * Math.PI * 3.1);
    const binsPerTiling = 5;
    let weights = [];

    const ax = axes(ctx, svg, { x: 56, y: 38, w: 548, h: 256 }, { x: [0, 1], y: [0, 9] }, { xLabel: "Continuous State s", yLabel: "Value V(s)" });
    const truePath = ctx.shape(svg, "path", { fill: "none", stroke: "#16a34a", "stroke-width": 3, "stroke-dasharray": "6 4" });
    const approxPath = ctx.shape(svg, "path", { fill: "none", stroke: "#0284c7", "stroke-width": 3.5 });
    const tileLayer = ctx.shape(svg, "g", {});
    ctx.shape(svg, "text", { x: 185, y: 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "--- True V*(s)" });
    ctx.shape(svg, "text", { x: 455, y: 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "─── Tile-Coded V̂(s; w)" });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    const handlesLayer = ctx.shape(svg, "g", {});

    const pHandle = ctx.handle(handlesLayer, ax.toSvgX(probeX), ax.toSvgY(trueFn(probeX)), {
      r: 13,
      hitR: 25,
      color: "#d97706",
      label: "s",
      pulse: true,
      attrs: { "aria-label": "Drag continuous state probe" },
      onDrag: (px) => {
        probeX = clamp(ax.toDataX(px), 0.02, 0.98);
        render();
      },
    });

    function initWeights() {
      weights = Array.from({ length: numTilings }, () => new Float64Array(binsPerTiling));
    }

    function activeTiles(x) {
      const idx = [];
      for (let t = 0; t < numTilings; t++) {
        const offset = (t / numTilings) * (1 / binsPerTiling);
        const b = clamp(Math.floor((x + offset) * binsPerTiling) % binsPerTiling, 0, binsPerTiling - 1);
        idx.push([t, b]);
      }
      return idx;
    }

    function predict(x) {
      let sum = 0;
      for (const [t, b] of activeTiles(x)) sum += weights[t][b];
      return sum;
    }

    function fitBatch(n = 80) {
      const alpha = 0.22 / numTilings;
      for (let i = 0; i < n; i++) {
        const sx = Math.random();
        const err = trueFn(sx) - predict(sx);
        for (const [t, b] of activeTiles(sx)) weights[t][b] += alpha * err;
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      const tPts = [];
      const aPts = [];
      let mse = 0;
      for (let i = 0; i <= 80; i++) {
        const x = i / 80;
        const tv = trueFn(x);
        const av = predict(x);
        mse += (tv - av) ** 2;
        tPts.push([ax.toSvgX(x), ax.toSvgY(clamp(tv, 0, 9))]);
        aPts.push([ax.toSvgX(x), ax.toSvgY(clamp(av, 0, 9))]);
      }
      truePath.setAttribute("d", pathFromPoints(tPts));
      approxPath.setAttribute("d", pathFromPoints(aPts));

      // Draw tiling strips at bottom
      tileLayer.replaceChildren();
      const act = activeTiles(probeX);
      for (let t = 0; t < numTilings; t++) {
        const y = 308 + t * 18;
        const off = (t / numTilings) * (1 / binsPerTiling);
        for (let b = 0; b < binsPerTiling; b++) {
          const x0 = clamp(b / binsPerTiling - off, 0, 1);
          const x1 = clamp((b + 1) / binsPerTiling - off, 0, 1);
          if (x1 <= x0) continue;
          const sx = ax.toSvgX(x0);
          const sw = Math.max(4, ax.toSvgX(x1) - sx);
          const isOn = act[t][1] === b;
          ctx.shape(tileLayer, "rect", {
            x: sx,
            y,
            width: sw - 2,
            height: 13,
            rx: 4,
            fill: isOn ? "#d97706" : "var(--surface-low)",
            stroke: "var(--line)",
            "stroke-width": 1,
          });
        }
      }

      const py = clamp(predict(probeX), 0.2, 8.8);
      moveHandle(pHandle, ax.toSvgX(probeX), ax.toSvgY(py));
      addReadout(ctx, [
        ["Tilings", `${numTilings} × ${binsPerTiling} bins`],
        ["True V*(s)", fmt(trueFn(probeX), 2), "var(--rl-svg-mint)"],
        ["Approx V̂(s)", fmt(predict(probeX), 2), "var(--rl-svg-blue)"],
        ["Curve RMSE", fmt(Math.sqrt(mse / 81), 3)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "1", label: "1 Tiling" },
          { value: "2", label: "2 Tilings" },
          { value: "4", label: "4 Tilings" },
        ],
        "4",
        (v) => {
          numTilings = Number(v);
          initWeights();
          fitBatch(100);
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ Fit +100 Samples", () => fitBatch(100), { primary: true }),
      ctx.btn("↺ Clear Weights", () => {
        initWeights();
        ctx.sfx.pop();
        render();
      }),
    ]);

    initWeights();
    fitBatch(80);
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: ax.toSvgX(probeX), y: ax.toSvgY(clamp(trueFn(probeX), 0.5, 8.5)), t, mood: "idle", scale: 0.85 });
    });
  }

  // 4.7: Baird's Counterexample & Deadly Triad
  function mountDeadlyTriad(ctx) {
    const { clamp, fmt, addReadout, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Baird counterexample and deadly triad stability", "0 0 640 400");
    ctx.stage.append(svg);

    let stabilizer = "triad"; // triad (semi-gradient off-policy) | gtd (stabilized) | onpolicy
    let w = [1, 1, 1, 1, 1, 1, 10, 1];
    let v = new Float64Array(8);
    let stepIdx = 0;
    let normHist = [[0, Math.hypot(...w)]];

    const ax = axes(ctx, svg, { x: 64, y: 46, w: 540, h: 264 }, { x: [0, 60], y: [0, 50] }, { xLabel: "TD Updates", yLabel: "||w||₂ Norm" });
    const normPath = ctx.shape(svg, "path", { fill: "none", stroke: "#ef4444", "stroke-width": 3.5 });
    ctx.shape(svg, "text", { x: 320, y: 26, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: "Baird's Star MDP: Weight Vector Norm ||w||₂" });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    // Feature matrix for 7-state Baird counterexample
    function feat(s) {
      const f = new Float64Array(8);
      if (s < 6) {
        f[s] = 2;
        f[7] = 1;
      } else {
        f[6] = 1;
        f[7] = 2;
      }
      return f;
    }

    function dot(a, b) {
      let s = 0;
      for (let i = 0; i < 8; i++) s += a[i] * b[i];
      return s;
    }

    function resetBaird() {
      w = [1, 1, 1, 1, 1, 1, 10, 1];
      v.fill(0);
      stepIdx = 0;
      normHist = [[0, Math.hypot(...w)]];
      render();
    }

    function runSteps(n) {
      const gamma = 0.99;
      const alpha = 0.02;
      for (let i = 0; i < n; i++) {
        if (stepIdx >= 60) break;
        stepIdx++;
        // Behavior policy picks states 0..5 uniformly (6/7) or 6 (1/7); target always jumps to state 6
        const s = stabilizer === "onpolicy" ? 6 : Math.floor(Math.random() * 7);
        const sNext = 6;
        const f = feat(s);
        const fn = feat(sNext);
        const delta = gamma * dot(w, fn) - dot(w, f);

        if (stabilizer === "triad") {
          for (let k = 0; k < 8; k++) w[k] = clamp(w[k] + alpha * delta * f[k], -200, 200);
        } else if (stabilizer === "gtd") {
          // TDC / Gradient-TD2 stabilized update
          const fv = dot(f, v);
          for (let k = 0; k < 8; k++) {
            w[k] = clamp(w[k] + alpha * (delta * f[k] - gamma * fn[k] * fv), -50, 50);
            v[k] = clamp(v[k] + 0.04 * (delta - fv) * f[k], -50, 50);
          }
        } else {
          for (let k = 0; k < 8; k++) w[k] = clamp(w[k] + alpha * delta * f[k], -50, 50);
        }
        normHist.push([stepIdx, Math.hypot(...w)]);
      }
      const norm = Math.hypot(...w);
      ctx.sfx[norm > 20 ? "boing" : "chime"]();
      ctx.status(
        norm > 20
          ? "💥 Deadly Triad Explosion! Off-Policy + Bootstrapping + VFA diverged!"
          : "✅ Stable! Gradient-TD or On-Policy tamed Baird's Counterexample!",
        norm > 20 ? "warn" : "good",
      );
      render();
    }

    function render() {
      const norm = Math.hypot(...w);
      normPath.setAttribute("stroke", stabilizer === "triad" ? "#ef4444" : "#16a34a");
      normPath.setAttribute("d", pathFromPoints(normHist.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(clamp(y, 0, 50))])));
      addReadout(ctx, [
        ["Method", stabilizer === "triad" ? "💥 Off-Policy TD(0)" : stabilizer === "gtd" ? "🛡️ Gradient-TD (TDC)" : "🌿 On-Policy TD(0)"],
        ["Updates", `${stepIdx} / 60`],
        ["Weight Norm ||w||₂", fmt(norm, 2), norm > 20 ? "var(--rl-svg-coral)" : "var(--rl-svg-mint)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "triad", label: "💥 Deadly Triad" },
          { value: "gtd", label: "🛡️ Gradient-TD Fix" },
          { value: "onpolicy", label: "🌿 On-Policy Fix" },
        ],
        stabilizer,
        (vMode) => {
          stabilizer = vMode;
          resetBaird();
          runSteps(25);
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ +15 Updates", () => runSteps(15), { primary: true }),
      ctx.btn("↺ Reset w₀", resetBaird),
    ]);

    runSteps(25);
    rafLoop(ctx, (_dt, t) => {
      const norm = Math.hypot(...w);
      buddy.update({ x: 96, y: 344, t, mood: norm > 20 ? "oops" : "happy" });
    });
  }

  // 4.8: Experience Replay & Target Network (DQN)
  function mountExperienceReplayDqn(ctx) {
    const { clamp, fmt, addReadout, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Experience replay and target network stability", "0 0 640 400");
    ctx.stage.append(svg);

    let dqnMode = "dqn"; // dqn (replay + frozen target) vs naive (correlated online)
    let updates = 0;
    let errHist = [[0, 3.0]];
    let wOnline = 0.2;
    let wTarget = 0.2;

    const ax = axes(ctx, svg, { x: 64, y: 46, w: 540, h: 262 }, { x: [0, 60], y: [0, 5] }, { xLabel: "Grad Steps", yLabel: "TD Loss" });
    const lossPath = ctx.shape(svg, "path", { fill: "none", stroke: "#16a34a", "stroke-width": 3.5 });
    ctx.shape(svg, "text", { x: 320, y: 26, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: "Bellman Residual Loss: Correlated Online vs Replay + Target Net" });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function resetDqn() {
      updates = 0;
      errHist = [[0, 3.0]];
      wOnline = 0.2;
      wTarget = 0.2;
      render();
    }

    function stepDqn(n) {
      for (let i = 0; i < n; i++) {
        if (updates >= 60) break;
        updates++;
        if (dqnMode === "dqn") {
          const target = 2.5 + 0.65 * wTarget;
          const err = target - wOnline;
          wOnline += 0.14 * err;
          if (updates % 8 === 0) wTarget = wOnline;
          errHist.push([updates, clamp(Math.abs(err), 0.05, 4.8)]);
        } else {
          // Naive correlated moving target oscillates
          const osc = Math.sin(updates * 0.75) * 1.4;
          const target = 2.5 + 0.9 * wOnline + osc;
          const err = target - wOnline;
          wOnline = clamp(wOnline + 0.28 * err, -6, 12);
          errHist.push([updates, clamp(Math.abs(err), 0.2, 4.9)]);
        }
      }
      const last = errHist[errHist.length - 1][1];
      ctx.sfx[last < 1.0 ? "win" : "pop"]();
      render();
    }

    function render() {
      lossPath.setAttribute("stroke", dqnMode === "dqn" ? "#16a34a" : "#ef4444");
      lossPath.setAttribute("d", pathFromPoints(errHist.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(y)])));
      const last = errHist[errHist.length - 1][1];
      addReadout(ctx, [
        ["DQN Tricks", dqnMode === "dqn" ? "🛡️ Replay + Target Net" : "⚠️ Correlated Online"],
        ["Grad Steps", `${updates} / 60`],
        ["Bellman Error", fmt(last, 3), last < 1.0 ? "var(--rl-svg-mint)" : "var(--rl-svg-coral)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "dqn", label: "🛡️ Replay + Target Net" },
          { value: "naive", label: "⚠️ Online Correlated" },
        ],
        dqnMode,
        (v) => {
          dqnMode = v;
          resetDqn();
          stepDqn(30);
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ +15 Steps", () => stepDqn(15), { primary: true }),
      ctx.btn("↺ Reset", resetDqn),
    ]);

    stepDqn(30);
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 96, y: 344, t, mood: dqnMode === "dqn" ? "happy" : "oops" });
    });
  }

  // 4.9: Prioritized Sweeping vs Random Dyna-Q
  function mountPrioritizedSweeping(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Prioritized sweeping vs random Dyna-Q", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(24).fill(TILES.EMPTY);
    tiles[7] = TILES.WALL;
    tiles[14] = TILES.WALL;
    tiles[23] = TILES.GOAL;
    const env = new R.GridEnv({ cols: 6, rows: 4, tiles, start: 0, goal: 23, goalReward: 12 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    let sweepMode = "prio";
    let V = new Float64Array(24);
    let modelBackups = 0;

    function runSweepBatch(k) {
      if (sweepMode === "prio") {
        // Priority queue propagates directly backward from goal precursors
        const q = [env.goal];
        const seen = new Set([env.goal]);
        while (q.length && modelBackups < 200) {
          const cur = q.shift();
          const [cx, cy] = env.xy(cur);
          for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx < 0 || nx >= 6 || ny < 0 || ny >= 4) continue;
            const prev = env.idx(nx, ny);
            if (env.tiles[prev] === TILES.WALL || prev === env.goal) continue;
            const { bestVal } = R.DynamicProgramming.backupCell(env, V, prev, 0.92);
            if (Math.abs(bestVal - V[prev]) > 1e-3) {
              V[prev] = bestVal;
              modelBackups++;
              if (!seen.has(prev)) {
                seen.add(prev);
                q.push(prev);
              }
            }
          }
          if (modelBackups >= k * 12) break;
        }
      } else {
        for (let i = 0; i < k * 12; i++) {
          const s = Math.floor(Math.random() * 24);
          if (env.tiles[s] === TILES.WALL || s === env.goal) continue;
          const { bestVal } = R.DynamicProgramming.backupCell(env, V, s, 0.92);
          V[s] = bestVal;
          modelBackups++;
        }
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      const pi = new Uint8Array(24);
      for (let i = 0; i < 24; i++) pi[i] = R.DynamicProgramming.backupCell(env, V, i, 0.92).bestAct;
      board.render(env, { viewMode: "heatmap", values: V, policy: pi });
      addReadout(ctx, [
        ["Planning Mode", sweepMode === "prio" ? "🚀 Prioritized |δ|" : "🎲 Random Dyna"],
        ["Model Backups", modelBackups],
        ["Start Value V(s₀)", fmt(V[0], 2), "var(--rl-svg-mint)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "prio", label: "🚀 Prioritized |δ|" },
          { value: "random", label: "🎲 Random Dyna" },
        ],
        sweepMode,
        (v) => {
          sweepMode = v;
          V.fill(0);
          modelBackups = 0;
          ctx.sfx.pop();
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ +12 Model Backups", () => runSweepBatch(1), { primary: true }),
      ctx.btn("↺ Zero V", () => {
        V.fill(0);
        modelBackups = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const p = board.cellCenter(0);
      buddy.update({ x: p.x, y: p.y, t, mood: V[0] > 1 ? "celebrate" : "idle" });
    });
  }

  S.registerUnit("rl", "u4-td-planning-vfa", [
    {
      id: "qlearning-sarsa",
      tier: "ug",
      icon: "⛰️",
      title: "Cliff Walk: Q-Learning vs. SARSA",
      prompt: "Race Q-Learning against SARSA along a −50 cliff! Who earns more while exploring?",
      speech: {
        en: "Compare off-policy Q-Learning hugging the cliff with on-policy SARSA taking the safe road.",
        fr: "Compare Q-Learning près de la falaise avec SARSA qui préfère le chemin sûr.",
        zh: "对比贴着悬崖走的最优 Q 学习，和懂得绕开探索风险的在策 SARSA 算法。",
        yue: "對比貼住懸崖行嘅最優 Q 學習，同埋識得兜開探索風險嘅在策 SARSA 算法。",
      },
      biggerIdea: {
        summary: "Off-policy Q-Learning assumes future moves will be greedy, hugging the cliff edge. On-policy SARSA accounts for its own ε-exploration and chooses the safer upper road.",
        formula: "Q: r + γ max Q(s′,a′)   vs.   SARSA: r + γ Q(s′, a′_actual)",
        note: "Even though Q-Learning's greedy path is shorter, SARSA earns higher average reward during noisy training.",
      },
      mount: (ctx) => mountCliffWalk(L().wrapCtx(ctx)),
    },
    {
      id: "traces-dyna",
      tier: "ug",
      icon: "✨",
      title: "Memory Trails: TD(λ) & Dyna-Q",
      prompt: "Combine λ eligibility traces with Dyna-Q mental dreaming for rapid learning!",
      speech: {
        en: "Use eligibility traces and Dyna-Q dreaming to learn a maze in far fewer episodes.",
        fr: "Combine traces d’éligibilité et rêves Dyna-Q pour apprendre le labyrinthe bien plus vite.",
        zh: "结合资格迹和 Dyna-Q 经验回放，用少得多的回合学会走出迷宫。",
        yue: "結合資格跡同 Dyna-Q 經驗重放，用少好多回合就學識行出迷宮。",
      },
      biggerIdea: {
        summary: "Eligibility traces credit a whole trail of recent moves at once, while Dyna-Q replays remembered transitions in imagination between real steps.",
        formula: "e_t(s,a) ← γ λ e_{t−1}(s,a) + 1",
        note: "Higher λ propagates reward backward fast; Dyna-Q trades cheap compute for real-world sample efficiency.",
      },
      mount: (ctx) => mountTracesDyna(L().wrapCtx(ctx)),
    },
    {
      id: "value-iteration-mdp",
      tier: "ug",
      icon: "📉",
      title: "Value Iteration Contraction (γ)",
      prompt: "Drag γ and step Value Iteration to see ||V_{k+1} − V_k|| shrink under γ^k Δ₀!",
      speech: {
        en: "Test how smaller or larger discount gamma controls the geometric contraction speed of Value Iteration.",
        fr: "Teste comment gamma contrôle la vitesse de contraction géométrique de l’itération de valeur.",
        zh: "调整折扣因子伽马，验证价值迭代误差怎样按指数收敛至唯一不动点！",
        yue: "調整折扣因子伽馬，驗證價值迭代誤差點樣按指數收斂到唯一不動點！",
      },
      biggerIdea: {
        summary: "By Banach's Fixed-Point Theorem, the Bellman optimality operator T is a γ-contraction in the infinity norm.",
        formula: "||T V − T U||_∞ ≤ γ ||V − U||_∞",
        note: "Notice how γ = 0.50 collapses in a handful of sweeps while γ = 0.95 decays more gently.",
      },
      mount: (ctx) => mountValueIterationContraction(L().wrapCtx(ctx)),
    },
    {
      id: "policy-iteration-eval",
      tier: "ug",
      icon: "🔄",
      title: "Policy Iteration: Eval vs Improve",
      prompt: "Alternate Policy Evaluation sweeps and Greedy Improvement until every arrow locks!",
      speech: {
        en: "Alternate between evaluating your current policy and greedily improving arrows until nothing changes.",
        fr: "Alterne évaluation et amélioration gloutonne jusqu’à obtenir la politique optimale stable !",
        zh: "交替执行策略评估和贪心改进，看看仅仅几轮就能锁定最优策略！",
        yue: "交替進行策略評估同貪心改進，睇下幾輪之內就可以鎖定最優策略！",
      },
      biggerIdea: {
        summary: "Howard's Policy Iteration separates evaluation (compute V^π) from greedy improvement (pick argmax_a Q^π), guaranteeing monotonic improvement.",
        formula: "V^{π_{k+1}}(s) ≥ V^{π_k}(s)  ∀s ∈ S",
        note: "In finite MDPs, Policy Iteration often converges in remarkably few policy swaps!",
      },
      mount: (ctx) => mountPolicyIterationEval(L().wrapCtx(ctx)),
    },
    {
      id: "double-q-maximization-bias",
      tier: "ug",
      icon: "⚖️",
      title: "Double Q-Learning vs Max Bias",
      prompt: "Compare Q-Learning vs Double Q-Learning on a noisy fork where Left has mean −0.1!",
      speech: {
        en: "Watch standard Q-Learning get tricked by noisy positive spikes, while Double Q-Learning stays unbiased.",
        fr: "Observe Q-Learning trompé par le bruit positif tandis que Double Q-Learning reste juste.",
        zh: "看看标准 Q 学习怎样被噪声最大值误导走错路，而双 Q 学习能消除高估偏差！",
        yue: "睇下標準 Q 學習點樣被噪音最大值誤導行錯路，而雙 Q 學習消除高估偏差！",
      },
      biggerIdea: {
        summary: "Using the same Q table to both pick max_a Q(s′,a) and evaluate it introduces positive maximization bias E[max X_i] ≥ max E[X_i].",
        formula: "Y_t^{DoubleQ} = r + γ Q_2(s′, argmax_a Q_1(s′, a))",
        note: "Decoupling action selection (Q₁) from evaluation (Q₂) cures overestimation.",
      },
      mount: (ctx) => mountDoubleQBias(L().wrapCtx(ctx)),
    },
    {
      id: "tile-coding-linear-vfa",
      tier: "ug",
      icon: "🧱",
      title: "Tile Coding & Linear VFA",
      prompt: "Drag the state probe and compare 1 vs 4 overlapping tilings fitting a smooth curve!",
      speech: {
        en: "Stack shifted grid tilings to represent continuous states smoothly with linear weights.",
        fr: "Superpose des pavages décalés pour approcher une courbe continue avec des poids linéaires.",
        zh: "把几层错位的网格瓦片叠在一起，用线性权重逼近连续光滑的价值曲线！",
        yue: "將幾層錯開嘅網格瓦片疊埋一齊，用線性權重逼近連續光滑嘅價值曲線！",
      },
      biggerIdea: {
        summary: "Tile coding turns continuous states into sparse binary feature vectors φ(s). Overlapping shifted tilings yield fine resolution with fast generalization.",
        formula: "V̂(s; w) = wᵀ φ(s) = ∑_{t=1}^m w_{t, b_t(s)}",
        note: "Look at how the 4 shifted orange tiles light up underneath the draggable probe s!",
      },
      mount: (ctx) => mountTileCodingVfa(L().wrapCtx(ctx)),
    },
    {
      id: "deadly-triad-baird",
      tier: "ug",
      icon: "💥",
      title: "Baird's Counterexample & Triad",
      prompt: "See weights explode under Off-Policy + Bootstrapping + VFA — then apply Gradient-TD!",
      speech: {
        en: "Watch weights diverge to infinity in Baird's star graph, then stabilize them with Gradient-TD!",
        fr: "Observe les poids diverger dans l’exemple de Baird puis se stabiliser avec Gradient-TD !",
        zh: "在贝尔德反例里亲眼见证死亡三角让权重发散，再用梯度 TD 把它拉回稳定！",
        yue: "喺貝爾德反例入面見證死亡三角令權重發散，再用梯度 TD 將佢拉返穩定！",
      },
      biggerIdea: {
        summary: "Combining (1) Function Approximation, (2) Bootstrapping, and (3) Off-Policy updates forms the Deadly Triad that can diverge even in 7 states.",
        formula: "w_{t+1} = w_t + α (δ_t φ_t − γ φ_{t+1} (φ_tᵀ v_t))",
        note: "True stochastic gradient methods like TDC/GTD2 restore convergence guarantees.",
      },
      mount: (ctx) => mountDeadlyTriad(L().wrapCtx(ctx)),
    },
    {
      id: "experience-replay-dqn",
      tier: "ug",
      icon: "🎞️",
      title: "Experience Replay & Target Net",
      prompt: "Toggle Correlated Online TD vs Replay Buffer + Frozen Target Network Q_{θ⁻}!",
      speech: {
        en: "Compare chasing a moving target online against Replay Buffers and a periodically frozen Target Network.",
        fr: "Compare la poursuite d’une cible mobile avec un tampon de relecture et un réseau cible figé.",
        zh: "对比在线追逐移动目标的不稳定损失，和经验回放加目标网络的平稳收敛！",
        yue: "對比在線追逐移動目標嘅唔穩定損失，同經驗重放加目標網絡嘅平穩收斂！",
      },
      biggerIdea: {
        summary: "DQN breaks sequential correlation with a randomized Experience Replay buffer and stabilizes targets using a slowly updated copy Q_{θ⁻}.",
        formula: "L(θ) = E[(r + γ max_{a′} Q_{θ⁻}(s′,a′) − Q_θ(s,a))²]",
        note: "Without these two tricks, neural Q-learning can oscillate wildly.",
      },
      mount: (ctx) => mountExperienceReplayDqn(L().wrapCtx(ctx)),
    },
    {
      id: "prioritized-sweeping-dyna",
      tier: "ug",
      icon: "🚀",
      title: "Prioritized Sweeping vs Dyna-Q",
      prompt: "Compare random Dyna planning backups against |δ|-prioritized sweeping from the goal!",
      speech: {
        en: "Focus planning updates on squares with the biggest surprise |δ| instead of random guesses!",
        fr: "Concentre la planification sur les cases à plus grande surprise |δ| plutôt qu’au hasard !",
        zh: "优先更新贝尔曼误差最大的前置状态，比随机 Dyna-Q 回放快得多！",
        yue: "優先更新貝爾曼誤差最大嘅前置狀態，比隨機 Dyna-Q 重放快好多！",
      },
      biggerIdea: {
        summary: "Prioritized sweeping keeps a priority queue keyed by |δ| and propagates surprises backward to predecessor states immediately.",
        formula: "p(s,a) = |r + γ max_{a′} Q(s′,a′) − Q(s,a)|",
        note: "In just 12 backups, Prioritized Sweeping lights up a clear path where random replay barely scratches the goal.",
      },
      mount: (ctx) => mountPrioritizedSweeping(L().wrapCtx(ctx)),
    },
  ]);
})();
