/* Unit 3 (High School): MDPs, Bellman & Tabular RL — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const R = window.RLEngine;
  const C = window.RLCharacters;
  const SE = window.StemEngines || {};
  const Prob = SE.prob;
  const L = () => window.RLBuddyLab;
  const { TILES } = R;

  // 3.1: MDP Map & Future Vision (gamma) — Preserves original Ch.5 contract & stem_and_survival_apps.cjs dragChapter
  function mountMdpDiscount(ctx) {
    const { clamp, addReadout, moveHandle, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("MDP Discount Factor Grid", "0 0 640 400");
    ctx.stage.append(svg);

    let berryCell = 14;
    let goalCell = 23;
    let icyMode = false;
    let gamma = 0.95;

    function buildEnv() {
      const tiles = new Array(24).fill(TILES.EMPTY);
      tiles[7] = TILES.WALL;
      tiles[13] = TILES.WALL;
      if (icyMode) {
        tiles[1] = TILES.ICE;
        tiles[8] = TILES.ICE;
        tiles[15] = TILES.ICE;
      }
      tiles[berryCell] = TILES.BERRY;
      tiles[goalCell] = TILES.GOAL;
      return new R.GridEnv({
        cols: 6,
        rows: 4,
        tiles,
        start: 18,
        goal: goalCell,
        berryReward: 3,
        goalReward: 15,
        stepPenalty: -0.1,
        slipProb: icyMode ? 0.2 : 0,
      });
    }

    let env = buildEnv();
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    const handlesLayer = ctx.shape(svg, "g", {});

    const bPos = board.cellCenter(berryCell);
    const gPos = board.cellCenter(goalCell);

    const berryHandle = ctx.handle(handlesLayer, bPos.x, bPos.y, {
      r: 13,
      hitR: 26,
      color: "#ec4899",
      label: "🍓",
      pulse: true,
      attrs: { "aria-label": "Drag +3 berry reward" },
      onDrag: (px, py) => {
        const cx = clamp(px, board.originX + 12, board.originX + board.cellW * 6 - 12);
        const cy = clamp(py, board.originY + 12, board.originY + board.cellH * 4 - 12);
        moveHandle(berryHandle, cx, cy);
        const c = board.pointToCell(cx, cy);
        if (c >= 0 && c !== goalCell && c !== env.start && env.tiles[c] !== TILES.WALL) {
          berryCell = c;
          env = buildEnv();
          solveAndDraw();
        }
      },
    });

    const goalHandle = ctx.handle(handlesLayer, gPos.x, gPos.y, {
      r: 13,
      hitR: 26,
      color: "#f59e0b",
      label: "🏆",
      attrs: { "aria-label": "Drag +15 trophy reward" },
      onDrag: (px, py) => {
        const cx = clamp(px, board.originX + 12, board.originX + board.cellW * 6 - 12);
        const cy = clamp(py, board.originY + 12, board.originY + board.cellH * 4 - 12);
        moveHandle(goalHandle, cx, cy);
        const c = board.pointToCell(cx, cy);
        if (c >= 0 && c !== berryCell && c !== env.start && env.tiles[c] !== TILES.WALL) {
          goalCell = c;
          env = buildEnv();
          solveAndDraw();
        }
      },
    });

    let lastV = new Float64Array(24);

    function solveAndDraw() {
      const res = R.DynamicProgramming.solveValueIteration(env, gamma, 90, 1e-4);
      lastV = res.V;
      board.render(env, { viewMode: "arrows", values: res.V, policy: res.pi, hideIcons: [berryCell, goalCell] });

      let cur = env.start;
      let chosen = "Trophy 🏆 (+15)";
      for (let t = 0; t < 16; t++) {
        cur = env._moveCell(cur, res.pi[cur], 0);
        if (cur === berryCell) {
          chosen = "Near Berry 🍓 (+3)";
          break;
        }
        if (cur === goalCell) {
          chosen = "Far Trophy 🏆 (+15)";
          break;
        }
      }
      const [bx, by] = env.xy(berryCell);
      const [gx, gy] = env.xy(goalCell);
      ctx.status(`γ = ${gamma} → Optimal policy heads to ${chosen}!`);
      addReadout(ctx, [
        ["Discount γ", gamma],
        ["Start V*(s₀)", res.V[env.start].toFixed(2)],
        ["Policy Choice", chosen],
        ["🍓 / 🏆 Pos", `(${bx},${by}) / (${gx},${gy})`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0.3", label: "γ = 0.3 (Short)" },
          { value: "0.75", label: "γ = 0.75 (Mid)" },
          { value: "0.95", label: "γ = 0.95 (Far)" },
        ],
        "0.95",
        (v) => {
          gamma = Number(v);
          ctx.sfx.chime();
          solveAndDraw();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🧊 Toggle Icy Slip", () => {
        icyMode = !icyMode;
        env = buildEnv();
        ctx.sfx.whoosh();
        solveAndDraw();
      }),
    ]);

    solveAndDraw();
    rafLoop(ctx, (_dt, t) => {
      const sp = board.cellCenter(env.start);
      buddy.update({ x: sp.x, y: sp.y, t, mood: "idle", valueHint: clamp(lastV[env.start] / 12, 0, 1.4) });
    });
  }

  // 3.2: Bellman Value Wave — Preserves original Ch.6 contract
  function mountBellmanWave(ctx) {
    const { addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Bellman Value Iteration Wave", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(24).fill(TILES.EMPTY);
    tiles[7] = TILES.WALL;
    tiles[13] = TILES.WALL;
    tiles[16] = TILES.HAZARD;
    tiles[5] = TILES.GOAL;
    const env = new R.GridEnv({ cols: 6, rows: 4, tiles, start: 18, goal: 5, goalReward: 12, hazardPenalty: -4 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    let V = new Float64Array(env.numStates);
    let pi = new Uint8Array(env.numStates);
    let sweeps = 0;
    let maxDelta = 0;
    let method = "vi";

    board.layer.addEventListener("click", (ev) => {
      const g = ev.target.closest?.("[data-cell]");
      if (!g) return;
      const cell = Number(g.getAttribute("data-cell"));
      const { bestVal, bestAct } = R.DynamicProgramming.backupCell(env, V, cell, 0.9);
      maxDelta = Math.abs(bestVal - V[cell]);
      V[cell] = bestVal;
      pi[cell] = bestAct;
      ctx.sfx.tone(360 + bestVal * 28, 0.14);
      ctx.status(`Backed up cell #${cell}: V(s) = ${bestVal.toFixed(2)}`);
      render();
    });

    function sweepOnce() {
      sweeps++;
      if (method === "vi") {
        const res = R.DynamicProgramming.valueIterationStep(env, V, 0.9);
        V = res.V;
        pi = res.pi;
        maxDelta = res.maxDelta;
      } else {
        const res = R.DynamicProgramming.policyIterationStep(env, pi, V, 0.9);
        V = res.V;
        pi = res.pi;
        maxDelta = res.maxDelta;
      }
      ctx.sfx[maxDelta < 0.01 ? "win" : "chime"]();
      ctx.status(maxDelta < 0.01 ? "✨ Bellman fixed point reached (ΔV ≈ 0)!" : `Wave #${sweeps}: max ΔV = ${maxDelta.toFixed(3)}`, maxDelta < 0.01 ? "good" : "");
      render();
    }

    function render() {
      board.render(env, { viewMode: "heatmap", values: V, policy: pi });
      addReadout(ctx, [
        ["Method", method === "vi" ? "Value Iteration" : "Policy Iteration"],
        ["Sweeps", sweeps],
        ["Max ΔV", maxDelta.toFixed(4)],
        ["Start V(s₀)", V[env.start].toFixed(2)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "vi", label: "Value Iteration" },
          { value: "pi", label: "Policy Iteration" },
        ],
        method,
        (v) => {
          method = v;
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🌊 Sweep All (1 Wave)", sweepOnce, { primary: true }),
      ctx.btn("↺ Zero Values", () => {
        V = new Float64Array(env.numStates);
        pi = new Uint8Array(env.numStates);
        sweeps = 0;
        maxDelta = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const sp = board.cellCenter(env.start);
      buddy.update({ x: sp.x, y: sp.y, t, mood: maxDelta < 0.01 && sweeps > 0 ? "celebrate" : "idle" });
    });
  }

  // 3.3: Markov Reward Process Chains
  function mountMarkovRewardProcess(ctx) {
    const { clamp, fmt, addReadout, moveHandle, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("4-state Markov Reward Process chain", "0 0 640 400");
    ctx.stage.append(svg);

    let pAdvance = 0.7;
    let gamma = 0.85;
    let curState = 0;

    // 4-state study chain: S0(Rest, r=0), S1(Practice, r=+1), S2(Quiz, r=+3), S3(Goal, r=+8 -> loops to S0)
    const rewards = [0, 1, 3, 8];
    const names = ["Rest", "Practice", "Quiz", "Trophy"];
    const pos = [
      { x: 110, y: 185 },
      { x: 250, y: 120 },
      { x: 390, y: 120 },
      { x: 530, y: 185 },
    ];

    ctx.shape(svg, "rect", { x: 24, y: 24, width: 592, height: 274, rx: 22, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });

    // Edges
    ctx.shape(svg, "line", { x1: 110, y1: 185, x2: 250, y2: 120, stroke: "#0284c7", "stroke-width": 3.5 });
    ctx.shape(svg, "line", { x1: 250, y1: 120, x2: 390, y2: 120, stroke: "#0284c7", "stroke-width": 3.5 });
    ctx.shape(svg, "line", { x1: 390, y1: 120, x2: 530, y2: 185, stroke: "#0284c7", "stroke-width": 3.5 });
    ctx.shape(svg, "path", { d: "M 530 225 Q 320 290 110 225", fill: "none", stroke: "#16a34a", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
    ctx.shape(svg, "text", { x: 320, y: 272, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "Reset loop (p = 1.0)" });

    const nodes = pos.map((pt, idx) => {
      const g = ctx.shape(svg, "g", { style: "cursor:pointer", onclick: () => { curState = idx; ctx.sfx.pop(); solve(); } });
      const circle = ctx.shape(g, "circle", { cx: pt.x, cy: pt.y, r: 38, fill: "var(--surface-low)", stroke: "#0284c7", "stroke-width": 3 });
      ctx.shape(g, "text", { x: pt.x, y: pt.y - 10, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: names[idx] });
      ctx.shape(g, "text", { x: pt.x, y: pt.y + 8, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--rl-svg-amber)", text: `r = +${rewards[idx]}` });
      const vTxt = ctx.shape(g, "text", { x: pt.x, y: pt.y + 24, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--rl-svg-mint)", text: "V=0" });
      return { circle, vTxt };
    });

    // Bottom p slider bar
    ctx.shape(svg, "rect", { x: 64, y: 318, width: 512, height: 56, rx: 16, fill: "var(--rl-svg-panel)", stroke: "var(--line)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: 180, y1: 346, x2: 520, y2: 346, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
    const pLabel = ctx.shape(svg, "text", { x: 118, y: 350, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Advance p" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const pToX = (p) => 180 + clamp((p - 0.1) / 0.85, 0, 1) * 340;
    const xToP = (px) => Math.round(clamp(0.1 + ((px - 180) / 340) * 0.85, 0.1, 0.95) * 20) / 20;

    const pHandle = ctx.handle(handlesLayer, pToX(pAdvance), 346, {
      r: 12,
      hitR: 25,
      color: "#0284c7",
      label: "p",
      pulse: true,
      attrs: { "aria-label": "Drag transition probability p" },
      onDrag: (px) => {
        pAdvance = xToP(px);
        moveHandle(pHandle, pToX(pAdvance), 346);
        ctx.sfx.pop();
        solve();
      },
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let visX = pos[0].x;
    let visY = pos[0].y - 52;

    function solve() {
      // Iterative solution to V = r + gamma P V
      let V = [0, 0, 0, 0];
      for (let it = 0; it < 120; it++) {
        const nV = [
          rewards[0] + gamma * (pAdvance * V[1] + (1 - pAdvance) * V[0]),
          rewards[1] + gamma * (pAdvance * V[2] + (1 - pAdvance) * V[0]),
          rewards[2] + gamma * (pAdvance * V[3] + (1 - pAdvance) * V[1]),
          rewards[3] + gamma * V[0],
        ];
        V = nV;
      }
      nodes.forEach((n, i) => {
        n.vTxt.textContent = `V=${fmt(V[i], 1)}`;
        n.circle.setAttribute("stroke", i === curState ? "#f59e0b" : "#0284c7");
      });
      pLabel.textContent = `p = ${fmt(pAdvance, 2)}`;
      addReadout(ctx, [
        ["Forward Prob p", fmt(pAdvance, 2)],
        ["Discount γ", fmt(gamma, 2)],
        ["V(Rest) .. V(Trophy)", `${fmt(V[0], 1)} / ${fmt(V[1], 1)} / ${fmt(V[2], 1)} / ${fmt(V[3], 1)}`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0.5", label: "γ = 0.5" },
          { value: "0.85", label: "γ = 0.85" },
          { value: "0.95", label: "γ = 0.95" },
        ],
        "0.85",
        (v) => {
          gamma = Number(v);
          ctx.sfx.chime();
          solve();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🎲 Step Chain", () => {
        const u = Math.random();
        if (curState === 0) curState = u < pAdvance ? 1 : 0;
        else if (curState === 1) curState = u < pAdvance ? 2 : 0;
        else if (curState === 2) curState = u < pAdvance ? 3 : 1;
        else curState = 0;
        ctx.sfx[curState === 3 ? "win" : "pop"]();
        solve();
      }, { primary: true }),
    ]);

    solve();
    rafLoop(ctx, (dt, t) => {
      const target = pos[curState];
      visX += (target.x - visX) * 9 * dt;
      visY += (target.y - 54 - visY) * 9 * dt;
      buddy.update({ x: visX, y: visY, t, mood: curState === 3 ? "celebrate" : "idle" });
    });
  }

  // 3.4: UCB Confidence Intervals
  function mountUcbConfidence(ctx) {
    const { clamp, fmt, addReadout, moveHandle, rafLoop, addCharStrip, ctrlRow, svgBtn } = L();
    const svg = ctx.svg("UCB1 upper confidence interval arms", "0 0 640 400");
    ctx.stage.append(svg);

    const trueProbs = [0.32, 0.76, 0.54, 0.44];
    let counts = [1, 1, 1, 1];
    let wins = [0, 1, 0, 1];
    let totalT = 4;
    let cBonus = 1.4;
    let lastArm = 1;
    let visX = 250;
    let mood = "idle";

    const xs = [96, 245, 395, 544];
    const colors = ["#0369a1", "#15803d", "#d97706", "#7c3aed"];

    ctx.shape(svg, "rect", { x: 20, y: 24, width: 600, height: 274, rx: 20, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    const baselineY = 250;
    const scaleH = 170;

    const armEls = xs.map((x, i) => {
      const g = svgBtn(ctx, svg, `Pull Arm ${i + 1}`, () => pull(i));
      ctx.shape(g, "rect", { x: x - 61, y: 52, width: 122, height: 222, rx: 14, fill: "var(--surface-low)", stroke: colors[i], "stroke-width": 2 });
      const ciLine = ctx.shape(g, "line", { x1: x, y1: 120, x2: x, y2: 200, stroke: colors[i], "stroke-width": 5, "stroke-linecap": "round", opacity: 0.45 });
      const ucbCap = ctx.shape(g, "line", { x1: x - 20, y1: 120, x2: x + 20, y2: 120, stroke: colors[i], "stroke-width": 3.5 });
      const meanDot = ctx.shape(g, "circle", { cx: x, cy: 180, r: 9, fill: colors[i] });
      const lbl = ctx.shape(g, "text", { x, y: 268, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, text: `Arm ${i + 1}` });
      return { ciLine, ucbCap, meanDot, lbl };
    });

    // Bottom c handle
    ctx.shape(svg, "rect", { x: 64, y: 314, width: 512, height: 58, rx: 16, fill: "var(--rl-svg-panel)", stroke: "var(--line)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: 200, y1: 343, x2: 520, y2: 343, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
    const cTxt = ctx.shape(svg, "text", { x: 128, y: 348, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Explore c = 1.40" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const cToX = (c) => 200 + clamp(c / 2.5, 0, 1) * 320;
    const xToC = (px) => Math.round(clamp(((px - 200) / 320) * 2.5, 0.2, 2.5) * 10) / 10;

    const cHandle = ctx.handle(handlesLayer, cToX(cBonus), 343, {
      r: 12,
      hitR: 25,
      color: "#d97706",
      label: "c",
      pulse: true,
      attrs: { "aria-label": "Drag UCB bonus constant c" },
      onDrag: (px) => {
        cBonus = xToC(px);
        moveHandle(cHandle, cToX(cBonus), 343);
        ctx.sfx.pop();
        render();
      },
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function ucbVal(i) {
      const mu = wins[i] / Math.max(1, counts[i]);
      const rad = cBonus * Math.sqrt((2 * Math.log(Math.max(2, totalT))) / Math.max(1, counts[i]));
      return { mu, rad, ucb: mu + rad };
    }

    function pull(i) {
      lastArm = i;
      totalT++;
      counts[i]++;
      const r = Math.random() < trueProbs[i] ? 1 : 0;
      wins[i] += r;
      mood = r ? "happy" : "explore";
      ctx.sfx[r ? "chime" : "pop"]();
      render();
    }

    function render() {
      let bestUcb = 0;
      let bestScore = -1;
      for (let i = 0; i < 4; i++) {
        const { mu, rad, ucb } = ucbVal(i);
        if (ucb > bestScore) {
          bestScore = ucb;
          bestUcb = i;
        }
        const yMu = baselineY - clamp(mu, 0, 1.1) * scaleH;
        const yTop = baselineY - clamp(ucb, 0, 1.15) * scaleH;
        const yBot = baselineY - clamp(mu - rad, 0, 1.1) * scaleH;
        armEls[i].ciLine.setAttribute("y1", fmt(yTop, 1));
        armEls[i].ciLine.setAttribute("y2", fmt(yBot, 1));
        armEls[i].ucbCap.setAttribute("y1", fmt(yTop, 1));
        armEls[i].ucbCap.setAttribute("y2", fmt(yTop, 1));
        armEls[i].meanDot.setAttribute("cy", fmt(yMu, 1));
        armEls[i].lbl.textContent = `#${i + 1}: ${fmt(mu, 2)} (n=${counts[i]})`;
      }
      cTxt.textContent = `Bonus c = ${fmt(cBonus, 2)}`;
      addReadout(ctx, [
        ["Exploration c", fmt(cBonus, 2)],
        ["Total Pulls t", totalT],
        ["Next UCB Pick", `Arm #${bestUcb + 1} (${fmt(bestScore, 2)})`, "var(--rl-svg-mint)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🤖 Pull Highest UCB", () => {
        let best = 0;
        let bestS = -1;
        for (let i = 0; i < 4; i++) {
          const s = ucbVal(i).ucb;
          if (s > bestS) {
            bestS = s;
            best = i;
          }
        }
        pull(best);
      }, { primary: true }),
      ctx.btn("⚡ +20 UCB Steps", () => {
        for (let k = 0; k < 20; k++) {
          let best = 0;
          let bestS = -1;
          for (let i = 0; i < 4; i++) {
            const s = ucbVal(i).ucb;
            if (s > bestS) {
              bestS = s;
              best = i;
            }
          }
          lastArm = best;
          totalT++;
          counts[best]++;
          if (Math.random() < trueProbs[best]) wins[best]++;
        }
        mood = "celebrate";
        ctx.sfx.win();
        render();
      }),
      ctx.btn("↺ Reset", () => {
        counts = [1, 1, 1, 1];
        wins = [0, 1, 0, 1];
        totalT = 4;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      visX += (xs[lastArm] - visX) * 8 * dt;
      buddy.update({ x: visX, y: 292, t, mood });
    });
  }

  // 3.5: Thompson Sampling Beta Curves
  function mountThompsonBeta(ctx) {
    const { clamp, fmt, addReadout, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Thompson Sampling Beta posterior curves", "0 0 640 400");
    ctx.stage.append(svg);

    const probs = [0.35, 0.78, 0.55];
    const colors = ["#0284c7", "#16a34a", "#d97706"];
    let alpha = [1, 1, 1];
    let beta = [1, 1, 1];
    let pulls = 0;
    let lastPick = 1;
    let mood = "idle";

    const ax = axes(ctx, svg, { x: 56, y: 40, w: 548, h: 274 }, { x: [0, 1], y: [0, 6] }, { xLabel: "Win Prob θ", yLabel: "Beta Density" });
    const curves = colors.map((col, i) => ctx.shape(svg, "path", { fill: "none", stroke: col, "stroke-width": 3.5 }));
    ctx.shape(svg, "text", { x: 180, y: 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "Arm 1 (p=0.35)" });
    ctx.shape(svg, "text", { x: 340, y: 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "Arm 2 (p=0.78)" });
    ctx.shape(svg, "text", { x: 500, y: 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-amber)", text: "Arm 3 (p=0.55)" });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    const betaDensity = (x, a, b) => {
      if (Prob && typeof Prob.betaPdf === "function") return Prob.betaPdf(x, a, b);
      if (x <= 0.01 || x >= 0.99) return 0;
      return Math.pow(x, a - 1) * Math.pow(1 - x, b - 1) * (a + b);
    };

    function sampleArmThompson() {
      const solver = new R.BanditSolver(probs);
      let best = 0;
      let bestV = -1;
      for (let i = 0; i < 3; i++) {
        // Mean + std normal approx or direct uniform-beta blend using counts
        const mean = alpha[i] / (alpha[i] + beta[i]);
        const sd = Math.sqrt((alpha[i] * beta[i]) / ((alpha[i] + beta[i]) ** 2 * (alpha[i] + beta[i] + 1)));
        const u = (Math.random() + Math.random() + Math.random() - 1.5) * 1.4;
        const draw = clamp(mean + u * sd, 0.001, 0.999);
        if (draw > bestV) {
          bestV = draw;
          best = i;
        }
      }
      return best;
    }

    function stepThompson(n) {
      for (let k = 0; k < n; k++) {
        const arm = sampleArmThompson();
        lastPick = arm;
        pulls++;
        if (Math.random() < probs[arm]) alpha[arm]++;
        else beta[arm]++;
      }
      mood = lastPick === 1 ? "celebrate" : "explore";
      ctx.sfx.chime();
      render();
    }

    function render() {
      for (let i = 0; i < 3; i++) {
        const pts = [];
        for (let s = 1; s <= 49; s++) {
          const x = s / 50;
          const y = clamp(betaDensity(x, alpha[i], beta[i]), 0, 5.8);
          pts.push([ax.toSvgX(x), ax.toSvgY(y)]);
        }
        curves[i].setAttribute("d", pathFromPoints(pts));
      }
      addReadout(ctx, [
        ["Pulls", pulls],
        ["Arm 1 Beta", `(${alpha[0]}, ${beta[0]})`],
        ["Arm 2 Beta", `(${alpha[1]}, ${beta[1]})`, "var(--rl-svg-mint)"],
        ["Arm 3 Beta", `(${alpha[2]}, ${beta[2]})`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🎲 Sample 1 Arm", () => stepThompson(1), { primary: true }),
      ctx.btn("⚡ +25 Samples", () => stepThompson(25)),
      ctx.btn("↺ Reset Priors", () => {
        alpha = [1, 1, 1];
        beta = [1, 1, 1];
        pulls = 0;
        mood = "idle";
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 96, y: 348, t, mood });
    });
  }

  // 3.6: First-Visit Monte Carlo
  function mountMonteCarloFirstVisit(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("First-visit Monte Carlo policy evaluation", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(20).fill(TILES.EMPTY);
    tiles[6] = TILES.WALL;
    tiles[12] = TILES.WALL;
    tiles[19] = TILES.GOAL;
    const env = new R.GridEnv({ cols: 5, rows: 4, tiles, start: 0, goal: 19, goalReward: 10, stepPenalty: -0.2 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    const V = new Float64Array(20);
    const N = new Int32Array(20);
    let episodes = 0;
    let lastPath = [0];
    let mood = "idle";

    function runEpisode(count) {
      for (let e = 0; e < count; e++) {
        episodes++;
        let s = env.initialState();
        const traj = [];
        for (let t = 0; t < 30; t++) {
          const a = Math.random() < 0.7 ? (t % 2 === 0 ? 1 : 2) : Math.floor(Math.random() * 4);
          const tr = env.step(s, a);
          traj.push({ s, r: tr.reward });
          s = tr.nextState;
          if (tr.done) break;
        }
        lastPath = traj.map((x) => x.s);
        let G = 0;
        const visited = new Set();
        const returns = new Array(traj.length);
        for (let t = traj.length - 1; t >= 0; t--) {
          G = traj[t].r + 0.9 * G;
          returns[t] = G;
        }
        for (let t = 0; t < traj.length; t++) {
          const st = traj[t].s;
          if (!visited.has(st)) {
            visited.add(st);
            N[st]++;
            V[st] += (returns[t] - V[st]) / N[st];
          }
        }
      }
      mood = "celebrate";
      ctx.sfx.chime();
      render();
    }

    function render() {
      board.render(env, { viewMode: "heatmap", values: V });
      addReadout(ctx, [
        ["MC Episodes", episodes],
        ["Start V(s₀)", fmt(V[0], 2)],
        ["Last Ep Length", `${lastPath.length} steps`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🎲 +1 Episode", () => runEpisode(1), { primary: true }),
      ctx.btn("⚡ +50 Episodes", () => runEpisode(50)),
      ctx.btn("↺ Reset MC", () => {
        V.fill(0);
        N.fill(0);
        episodes = 0;
        mood = "idle";
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const p = board.cellCenter(lastPath[lastPath.length - 1] || 0);
      buddy.update({ x: p.x, y: p.y, t, mood });
    });
  }

  // 3.7: TD(0) Bootstrapping Step-by-Step
  function mountTd0Bootstrap(ctx) {
    const { clamp, fmt, addReadout, moveHandle, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("TD(0) bootstrapping step by step", "0 0 640 400");
    ctx.stage.append(svg);

    let alpha = 0.35;
    const gamma = 0.9;
    let V = [0, 0, 0, 0, 0];
    let cur = 0;
    let lastDelta = 0;
    let steps = 0;

    ctx.shape(svg, "rect", { x: 24, y: 40, width: 592, height: 246, rx: 22, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    const xs = [88, 204, 320, 436, 552];
    const boxes = xs.map((x, i) => {
      const rect = ctx.shape(svg, "rect", { x: x - 44, y: 96, width: 88, height: 112, rx: 16, fill: "var(--surface-low)", stroke: "#0284c7", "stroke-width": 2.5 });
      ctx.shape(svg, "text", { x, y: 124, "text-anchor": "middle", "font-size": 14, "font-weight": 800, text: i === 4 ? "🏆 S4" : `S${i}` });
      const valTxt = ctx.shape(svg, "text", { x, y: 166, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--rl-svg-mint)", text: "0.00" });
      return { rect, valTxt, x };
    });

    ctx.shape(svg, "rect", { x: 64, y: 310, width: 512, height: 60, rx: 16, fill: "var(--rl-svg-panel)", stroke: "var(--line)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: 210, y1: 340, x2: 520, y2: 340, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
    const alphaTxt = ctx.shape(svg, "text", { x: 132, y: 345, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Step α = 0.35" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const aToX = (a) => 210 + clamp((a - 0.05) / 0.85, 0, 1) * 310;
    const xToA = (px) => Math.round(clamp(0.05 + ((px - 210) / 310) * 0.85, 0.05, 0.9) * 20) / 20;

    const aHandle = ctx.handle(handlesLayer, aToX(alpha), 340, {
      r: 12,
      hitR: 25,
      color: "#0284c7",
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag TD learning rate alpha" },
      onDrag: (px) => {
        alpha = xToA(px);
        moveHandle(aHandle, aToX(alpha), 340);
        ctx.sfx.pop();
        render();
      },
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let visX = xs[0];

    function stepOne() {
      steps++;
      const next = cur + 1;
      const r = next === 4 ? 10 : 0;
      const target = r + (next === 4 ? 0 : gamma * V[next]);
      lastDelta = target - V[cur];
      V[cur] += alpha * lastDelta;
      cur = next === 4 ? 0 : next;
      ctx.sfx[next === 4 ? "win" : "chime"]();
      render();
    }

    function render() {
      boxes.forEach((b, i) => {
        b.valTxt.textContent = i === 4 ? "+10" : fmt(V[i], 2);
        b.rect.setAttribute("stroke", i === cur ? "#f59e0b" : "#0284c7");
      });
      alphaTxt.textContent = `Step α = ${fmt(alpha, 2)}`;
      addReadout(ctx, [
        ["Learning Rate α", fmt(alpha, 2)],
        ["Last TD Error δ", fmt(lastDelta, 2), "var(--rl-svg-amber)"],
        ["V(S₀ .. S₃)", `${fmt(V[0], 1)} · ${fmt(V[1], 1)} · ${fmt(V[2], 1)} · ${fmt(V[3], 1)}`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("👣 Step 1 Move", stepOne, { primary: true }),
      ctx.btn("⚡ +16 Steps", () => {
        for (let k = 0; k < 16; k++) stepOne();
      }),
      ctx.btn("↺ Reset V", () => {
        V = [0, 0, 0, 0, 0];
        cur = 0;
        lastDelta = 0;
        steps = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      visX += (xs[cur] - visX) * 9 * dt;
      buddy.update({ x: visX, y: 244, t, mood: Math.abs(lastDelta) > 0.2 ? "happy" : "idle" });
    });
  }

  // 3.8: Tabular Q-Learning Maze (Q-Triangles)
  function mountTabularQLearningMaze(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Tabular Q-Learning four-triangle cell inspector", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(25).fill(TILES.EMPTY);
    tiles[6] = TILES.WALL;
    tiles[11] = TILES.WALL;
    tiles[18] = TILES.WALL;
    tiles[24] = TILES.GOAL;
    const env = new R.GridEnv({ cols: 5, rows: 5, tiles, start: 0, goal: 24, goalReward: 12 });
    let td = new R.TabularTD(env, { algo: "q-learning", fixedEpsilon: 0.2, rng: R.mulberry32(71) });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let visX = board.cellCenter(0).x;
    let visY = board.cellCenter(0).y;

    board.layer.addEventListener("click", (ev) => {
      const g = ev.target.closest?.("[data-cell]");
      if (!g) return;
      const c = Number(g.getAttribute("data-cell"));
      if (c === env.start || c === env.goal) return;
      env.tiles[c] = env.tiles[c] === TILES.WALL ? TILES.EMPTY : TILES.WALL;
      env._reindex();
      td.invalidateMapEdit([c]);
      ctx.sfx.pop();
      render();
    });

    function render() {
      const policy = new Uint8Array(env.numCells);
      for (let i = 0; i < env.numCells; i++) policy[i] = td.bestAction(i);
      board.render(env, { viewMode: "qvals", qTable: td.Q, policy });
      addReadout(ctx, [
        ["Episodes", td.episodes],
        ["Start max Q", fmt(td.maxQ(0), 2), "var(--rl-svg-mint)"],
        ["Avg Return", fmt(td.meanRecentReturn(), 2)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("⚡ Train +50 Ep", () => {
        td.trainEpisodes(50);
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("🚀 +200 Ep", () => {
        td.trainEpisodes(200);
        ctx.sfx.win();
        render();
      }),
      ctx.btn("↺ Reset Q", () => {
        td = new R.TabularTD(env, { algo: "q-learning", fixedEpsilon: 0.2, rng: R.mulberry32(71) });
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      const p = board.cellCenter(env.decode(td.state)[0]);
      visX += (p.x - visX) * 9 * dt;
      visY += (p.y - visY) * 9 * dt;
      buddy.update({ x: visX, y: visY, t, mood: td.episodes > 0 ? "happy" : "idle" });
    });
  }

  // 3.9: Stochastic Slip Transitions
  function mountStochasticSlip(ctx) {
    const { clamp, fmt, addReadout, moveHandle, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Stochastic ice slip transitions", "0 0 640 400");
    ctx.stage.append(svg);

    let slipProb = 0.2;
    function makeEnv() {
      const tiles = new Array(24).fill(TILES.EMPTY);
      for (let x = 1; x <= 4; x++) {
        tiles[2 * 6 + x] = TILES.ICE;
        tiles[3 * 6 + x] = TILES.HAZARD;
      }
      tiles[17] = TILES.GOAL;
      return new R.GridEnv({
        cols: 6,
        rows: 4,
        tiles,
        start: 12,
        goal: 17,
        slipProb,
        hazardPenalty: -10,
        goalReward: 12,
      });
    }

    let env = makeEnv();
    const board = createGridBoard(ctx, svg, env, { x: 40, y: 28, w: 486, h: 336 });
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    const handlesLayer = ctx.shape(svg, "g", {});

    ctx.shape(svg, "text", { x: 582, y: 56, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "p_slip" });
    const slipHandle = ctx.handle(handlesLayer, 582, 230, {
      r: 13,
      hitR: 25,
      color: "#0284c7",
      label: "🧊",
      pulse: true,
      attrs: { "aria-label": "Drag ice slip probability" },
      onDrag: (_px, py) => {
        const cy = clamp(py, 80, 320);
        moveHandle(slipHandle, 582, cy);
        slipProb = Math.round(clamp((320 - cy) / 240, 0, 0.8) * 10) / 10;
        ctx.sfx.pop();
        solve();
      },
    });

    function solve() {
      env = makeEnv();
      const res = R.DynamicProgramming.solveValueIteration(env, 0.92, 90, 1e-4);
      board.render(env, { viewMode: "arrows", values: res.V, policy: res.pi });
      const startAct = ["↑ Up", "→ Right", "↓ Down", "← Left"][res.pi[env.start]];
      addReadout(ctx, [
        ["Ice Slip Prob", `${Math.round(slipProb * 100)}%`],
        ["Start Optimal Move", startAct, "var(--rl-svg-mint)"],
        ["Start V*(s₀)", fmt(res.V[env.start], 2)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0", label: "0% Dry" },
          { value: "0.2", label: "20% Slip" },
          { value: "0.6", label: "60% Chaos" },
        ],
        "0.2",
        (v) => {
          slipProb = Number(v);
          moveHandle(slipHandle, 582, 320 - (slipProb / 0.8) * 240);
          ctx.sfx.whoosh();
          solve();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🧊 Test Optimal Detour", () => {
        ctx.sfx.chime();
        solve();
      }, { primary: true }),
    ]);

    solve();
    rafLoop(ctx, (_dt, t) => {
      const p = board.cellCenter(env.start);
      buddy.update({ x: p.x, y: p.y, t, mood: slipProb > 0.35 ? "explore" : "happy" });
    });
  }

  S.registerUnit("rl", "u3-mdp-bellman", [
    {
      id: "mdp-discount",
      tier: "hs",
      icon: "🧭",
      title: "MDP Map & Future Vision (γ)",
      prompt: "Drag the Berry and Trophy, and switch γ to change how far ahead Buddy plans!",
      speech: {
        en: "Drag the near berry and far trophy, then change gamma to see impatient vs patient plans.",
        fr: "Déplace la baie proche et le trophée lointain, puis ajuste gamma pour voir le plan changer.",
        zh: "拖动近处浆果和远处奖杯，调节折扣因子伽马，看看短视和远见策略的差别。",
        yue: "拖動近處果仔同遠處獎盃，調整折扣因子伽馬，睇下短視同遠見策略點樣唔同。",
      },
      biggerIdea: {
        summary: "A Markov Decision Process weighs immediate treats against discounted future rewards using the discount factor γ ∈ [0, 1).",
        formula: "G_t = r_t + γ r_{t+1} + γ² r_{t+2} + …",
        note: "Low γ grabs the quick berry; high γ braves a longer path (and icy slip!) for the big trophy.",
      },
      mount: (ctx) => mountMdpDiscount(L().wrapCtx(ctx)),
    },
    {
      id: "bellman-wave",
      tier: "hs",
      icon: "🌊",
      title: "Bellman Value Wave",
      prompt: "Tap squares or Sweep All to watch trophy values ripple backward across the map!",
      speech: {
        en: "Sweep the Bellman wave to watch values flow backward from the goal!",
        fr: "Lance l’onde de Bellman pour voir les valeurs se propager depuis l’objectif !",
        zh: "点击网格或全图扫描，看看贝尔曼价值波怎样从终点一步步传回来！",
        yue: "撳一下方格或者全圖掃描，睇下貝爾曼價值波點樣由終點一步步傳返嚟！",
      },
      biggerIdea: {
        summary: "The Bellman optimality equation says a state's value equals the best immediate reward plus discounted neighbor value.",
        formula: "V*(s) = max_a Σ P(s′|s,a) [ R + γ V*(s′) ]",
        note: "Because γ < 1, each sweep shrinks the maximum error ΔV until it locks onto the unique fixed point.",
      },
      mount: (ctx) => mountBellmanWave(L().wrapCtx(ctx)),
    },
    {
      id: "markov-reward-process",
      tier: "hs",
      icon: "🔗",
      title: "Markov Reward Process Chains",
      prompt: "Drag transition probability p and switch γ to watch (I − γP)⁻¹r values lock in!",
      speech: {
        en: "Drag the transition probability and watch how likely rewards ripple backward through the Markov chain.",
        fr: "Fais glisser la probabilité de transition pour voir les valeurs de la chaîne se calculer !",
        zh: "拖动状态转移概率，看看马尔可夫奖励过程里每个状态的期望回报！",
        yue: "拖動狀態轉移概率，睇下馬爾可夫獎勵過程入面每個狀態嘅期望回報！",
      },
      biggerIdea: {
        summary: "A Markov Reward Process has states, transition probabilities P, rewards r, and discount γ — with no actions to pick yet.",
        formula: "V = r + γ P V  ⇒  V = (I − γ P)⁻¹ r",
        note: "Click any state bubble to drop Buddy there and test random chain transitions.",
      },
      mount: (ctx) => mountMarkovRewardProcess(L().wrapCtx(ctx)),
    },
    {
      id: "ucb-confidence-bonus",
      tier: "hs",
      icon: "📊",
      title: "UCB Confidence Intervals",
      prompt: "Drag exploration constant c and tap arms to watch confidence intervals shrink!",
      speech: {
        en: "Pull arms to narrow their uncertainty bars and watch UCB pick the highest upper bound.",
        fr: "Tire les bras pour réduire leurs barres d’incertitude et voir UCB choisir la borne haute.",
        zh: "多拉几次机器缩小置信区间，看看 UCB 怎样挑出上界最高的选项！",
        yue: "拉多幾次縮窄置信區間，睇下 UCB 點樣揀出上界最高嘅選項！",
      },
      biggerIdea: {
        summary: "Every arm gets an uncertainty bonus c√(2 ln t / n_i) that shrinks as you test it more, ensuring unvisited winners are never overlooked.",
        formula: "UCB(a) = μ̂_a + c √(2 ln t / n_a)",
        note: "Notice how raising c widens the whisker caps above the mean dot.",
      },
      mount: (ctx) => mountUcbConfidence(L().wrapCtx(ctx)),
    },
    {
      id: "thompson-beta-bandit",
      tier: "hs",
      icon: "🔔",
      title: "Thompson Sampling Beta Curves",
      prompt: "Run samples to watch Beta(α, β) posterior bells sharpen around the winning arm!",
      speech: {
        en: "Watch Bayesian Beta curves narrow into sharp peaks as Thompson Sampling discovers the best arm.",
        fr: "Observe les courbes Bêta se resserrer à mesure que Thompson Sampling trouve le meilleur bras.",
        zh: "观察贝塔后验概率曲线怎样在采样中越来越窄，自动锁定最佳机器！",
        yue: "觀察貝塔後驗概率曲線點樣喺採樣入面越收越窄，自動鎖定最佳機器！",
      },
      biggerIdea: {
        summary: "Thompson Sampling models each arm's hidden win rate as a Beta(α, β) distribution and pulls whichever arm wins a random draw from its curve.",
        formula: "θ_i ~ Beta(α_i, β_i),   a_t = argmax_i θ_i",
        note: "Wide flat curves naturally explore; tall narrow curves exploit winners.",
      },
      mount: (ctx) => mountThompsonBeta(L().wrapCtx(ctx)),
    },
    {
      id: "monte-carlo-first-visit",
      tier: "hs",
      icon: "🎲",
      title: "First-Visit Monte Carlo",
      prompt: "Roll complete episodes from start to trophy and average real returns G_t!",
      speech: {
        en: "Run full episodes to see Monte Carlo estimate state values purely from completed returns.",
        fr: "Lance des épisodes complets pour voir Monte-Carlo estimer les valeurs par moyenne des retours.",
        zh: "跑完整个回合再回头算总回报，体验蒙特卡洛怎么学出每个格子的价值！",
        yue: "行完成個回合先至返轉頭計總回報，體驗蒙特卡洛點樣學出每格價值！",
      },
      biggerIdea: {
        summary: "Monte Carlo waits until an episode finishes, computes exact return G_t, and averages every state's first visit.",
        formula: "V(s) ← V(s) + (1 / N(s)) (G_t − V(s))",
        note: "Unlike Dynamic Programming, Monte Carlo needs zero knowledge of transition probabilities!",
      },
      mount: (ctx) => mountMonteCarloFirstVisit(L().wrapCtx(ctx)),
    },
    {
      id: "td0-bootstrap-step",
      tier: "hs",
      icon: "⚡",
      title: "TD(0) Bootstrapping Step-by-Step",
      prompt: "Drag learning rate α and step Buddy 1 tile at a time to watch TD error δ update V(s)!",
      speech: {
        en: "Step forward one square at a time to see TD learning update guesses before the episode even ends!",
        fr: "Avance pas à pas pour voir TD mettre à jour les valeurs sans attendre la fin de l’épisode !",
        zh: "一步一步往前走，看看时序差分怎么不靠跑完终点就立刻更新估计值！",
        yue: "一步一步向前行，睇下時序差分點樣唔使行到終點就即刻更新估計值！",
      },
      biggerIdea: {
        summary: "TD(0) updates V(s_t) immediately after one step using the next state's current estimate V(s_{t+1}) — called bootstrapping.",
        formula: "V(s_t) ← V(s_t) + α [ r_t + γ V(s_{t+1}) − V(s_t) ]",
        note: "Watch S3 learn first, then S2 on the next pass, rippling backward toward S0!",
      },
      mount: (ctx) => mountTd0Bootstrap(L().wrapCtx(ctx)),
    },
    {
      id: "tabular-q-learning-maze",
      tier: "hs",
      icon: "🧩",
      title: "Tabular Q-Learning Maze",
      prompt: "Tap walls and inspect the four colored N/E/S/W Q-triangles inside every grid square!",
      speech: {
        en: "Train Q-Learning in a maze and inspect the four action triangles inside every square.",
        fr: "Entraîne Q-Learning dans un labyrinthe et observe les quatre triangles d’action par case.",
        zh: "在迷宫里训练 Q 学习，观察每个格子里上下左右四个动作三角的颜色变化！",
        yue: "喺迷宮訓練 Q 學習，觀察每格入面上下左右四個動作三角形嘅變化！",
      },
      biggerIdea: {
        summary: "Each cell stores four Q(s, a) values — North, East, South, West. Green triangles show rewarding moves; red ones warn of dead ends.",
        formula: "Q(s,a) ← Q(s,a) + α [ r + γ max_{a′} Q(s′,a′) − Q(s,a) ]",
        note: "Even while exploring randomly, Q-Learning learns the optimal greedy policy (off-policy).",
      },
      mount: (ctx) => mountTabularQLearningMaze(L().wrapCtx(ctx)),
    },
    {
      id: "stochastic-dice-transitions",
      tier: "hs",
      icon: "🧊",
      title: "Stochastic Slip Transitions",
      prompt: "Drag the Ice Slip handle p_slip! Watch Bellman backups retreat away from the hazard!",
      speech: {
        en: "Increase the chance of slipping sideways on ice and watch the optimal policy pick a safer lane!",
        fr: "Augmente la probabilité de glissade sur la glace et vois la politique choisir une voie sûre !",
        zh: "调高冰面侧滑概率，看看最优策略怎样为了避开掉落而绕开危险边缘！",
        yue: "調高冰面側滑機會率，睇下最優策略點樣為咗避開跌落去而行安全路線！",
      },
      biggerIdea: {
        summary: "When actions can slip sideways into a −10 puddle, the Bellman expectation averages all outcomes weighted by transition probability P(s′|s,a).",
        formula: "Q*(s,a) = (1−p) V_main + (p/2) V_left + (p/2) V_right",
        note: "At 0% slip, Buddy hugs the fast lane; above 40% slip, Buddy detours high!",
      },
      mount: (ctx) => mountStochasticSlip(L().wrapCtx(ctx)),
    },
  ]);
})();
