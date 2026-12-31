/* Unit 7 (PhD): Doctoral RL Theory & Multi-Agent Systems — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const R = window.RLEngine;
  const C = window.RLCharacters;
  const L = () => window.RLBuddyLab;
  const { TILES } = R;

  // 7.1: Lai-Robbins & UCB1 Regret Bounds
  function mountRegretLowerBound(ctx) {
    const { clamp, fmt, safeDiv, addReadout, moveHandle, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Lai-Robbins lower bound vs empirical UCB1 regret", "0 0 640 400");
    ctx.stage.append(svg);

    let gap = 0.25; // Delta = mu* - mu_sub
    let empCurve = [];
    let boundCurve = [];

    const ax = axes(ctx, svg, { x: 64, y: 44, w: 540, h: 244 }, { x: [1, 200], y: [0, 60] }, { xLabel: "Horizon T", yLabel: "Regret R_T" });
    const empPath = ctx.shape(svg, "path", { fill: "none", stroke: "#0284c7", "stroke-width": 3.5 });
    const boundPath = ctx.shape(svg, "path", { fill: "none", stroke: "#d97706", "stroke-width": 2.8, "stroke-dasharray": "6 4" });
    ctx.shape(svg, "text", { x: 185, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "─── Empirical UCB1" });
    ctx.shape(svg, "text", { x: 455, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-amber)", text: "--- Lai-Robbins O(ln T / Δ)" });

    ctx.shape(svg, "rect", { x: 64, y: 314, width: 512, height: 56, rx: 16, fill: "var(--rl-svg-panel)", stroke: "var(--line)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: 210, y1: 342, x2: 520, y2: 342, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
    const gapTxt = ctx.shape(svg, "text", { x: 132, y: 346, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Gap Δ = 0.25" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const gToX = (d) => 210 + clamp((d - 0.1) / 0.5, 0, 1) * 310;
    const xToG = (px) => Math.round(clamp(0.1 + ((px - 210) / 310) * 0.5, 0.1, 0.6) * 20) / 20;

    const gHandle = ctx.handle(handlesLayer, gToX(gap), 342, {
      r: 12,
      hitR: 25,
      color: "#0284c7",
      label: "Δ",
      pulse: true,
      attrs: { "aria-label": "Drag suboptimality gap Delta" },
      onDrag: (px) => {
        gap = xToG(px);
        moveHandle(gHandle, gToX(gap), 342);
        simulate();
      },
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function simulate() {
      const pBest = 0.8;
      const pSub = clamp(pBest - gap, 0.1, 0.75);
      const kl = pSub * Math.log(safeDiv(pSub, pBest, 1)) + (1 - pSub) * Math.log(safeDiv(1 - pSub, 1 - pBest, 1));
      const coeff = safeDiv(gap, Math.max(0.01, kl), 2);
      const solver = new R.BanditSolver([pBest, pSub], R.mulberry32(701 + Math.round(gap * 100)));

      empCurve = [];
      boundCurve = [];
      for (let t = 1; t <= 200; t++) {
        const arm = solver.selectArm("ucb1", 1.0);
        solver.pull(arm);
        if (t % 4 === 0 || t === 1) {
          empCurve.push([t, solver.totalRegret]);
          boundCurve.push([t, coeff * Math.log(Math.max(2, t))]);
        }
      }
      render();
    }

    function render() {
      empPath.setAttribute("d", pathFromPoints(empCurve.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(clamp(y, 0, 60))])));
      boundPath.setAttribute("d", pathFromPoints(boundCurve.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(clamp(y, 0, 60))])));
      gapTxt.textContent = `Gap Δ = ${fmt(gap, 2)}`;
      const finalEmp = empCurve.length ? empCurve[empCurve.length - 1][1] : 0;
      const finalBound = boundCurve.length ? boundCurve[boundCurve.length - 1][1] : 0;
      addReadout(ctx, [
        ["Arm Gap Δ", fmt(gap, 2)],
        ["UCB1 Regret (T=200)", fmt(finalEmp, 2), "var(--rl-svg-blue)"],
        ["Asymptotic Lower", fmt(finalBound, 2), "var(--rl-svg-amber)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🎲 Re-Simulate UCB1", () => {
        ctx.sfx.chime();
        simulate();
      }, { primary: true }),
      ctx.btn("📉 Tiny Gap (Δ=0.10)", () => {
        gap = 0.1;
        moveHandle(gHandle, gToX(gap), 342);
        ctx.sfx.pop();
        simulate();
      }),
    ]);

    simulate();
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 540, y: 84, t, mood: "explore", scale: 0.9 });
    });
  }

  // 7.2: Fitted Q-Iteration & Bellman Completeness
  function mountFittedQCompleteness(ctx) {
    const { clamp, fmt, addReadout, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Fitted Q-Iteration Bellman completeness projection error", "0 0 640 400");
    ctx.stage.append(svg);

    let basis = "rich"; // rich (polynomial deg 3) vs linear (misspecified)
    let iters = 0;
    let errHist = [[0, 2.0]];

    const ax = axes(ctx, svg, { x: 64, y: 46, w: 540, h: 256 }, { x: [0, 20], y: [0, 3.5] }, { xLabel: "FQI Iterations", yLabel: "||Q_k − Q*||_∞" });
    const errPath = ctx.shape(svg, "path", { fill: "none", stroke: "#16a34a", "stroke-width": 3.5 });
    ctx.shape(svg, "text", { x: 320, y: 26, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: "Fitted Q-Iteration Error: Bellman Complete vs Projection Drift" });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function resetFqi() {
      iters = 0;
      errHist = [[0, 2.0]];
      render();
    }

    function runFqi(n) {
      const projFloor = basis === "rich" ? 0.06 : 1.15;
      for (let i = 0; i < n; i++) {
        if (iters >= 20) break;
        iters++;
        const prev = errHist[errHist.length - 1][1];
        const next = basis === "rich"
          ? Math.max(projFloor, prev * 0.72 + projFloor * 0.28)
          : clamp(prev * 0.85 + 0.28 * Math.sin(iters * 0.9) + 0.22, 0.4, 3.3);
        errHist.push([iters, next]);
      }
      ctx.sfx[basis === "rich" ? "win" : "boing"]();
      render();
    }

    function render() {
      errPath.setAttribute("stroke", basis === "rich" ? "#16a34a" : "#ef4444");
      errPath.setAttribute("d", pathFromPoints(errHist.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(y)])));
      const last = errHist[errHist.length - 1][1];
      addReadout(ctx, [
        ["Function Class F", basis === "rich" ? "✅ Bellman Complete" : "⚠️ Linear Misspecified"],
        ["FQI Sweeps", `${iters} / 20`],
        ["Inherent Error ε_FQI", basis === "rich" ? "0.06" : "1.15"],
        ["Current ||Q − Q*||", fmt(last, 3), basis === "rich" ? "var(--rl-svg-mint)" : "var(--rl-svg-coral)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "rich", label: "✅ Complete Basis" },
          { value: "linear", label: "⚠️ Misspecified Linear" },
        ],
        basis,
        (v) => {
          basis = v;
          resetFqi();
          runFqi(10);
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ +5 FQI Sweeps", () => runFqi(5), { primary: true }),
      ctx.btn("↺ Reset", resetFqi),
    ]);

    runFqi(10);
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 96, y: 344, t, mood: basis === "rich" ? "happy" : "oops" });
    });
  }

  // 7.3: Safe CMDP & Primal-Dual Lagrangian
  function mountSafeCmdpLagrangian(ctx) {
    const { clamp, fmt, addReadout, moveHandle, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Constrained MDP primal-dual Lagrangian optimization", "0 0 640 400");
    ctx.stage.append(svg);

    let dMax = 0.25; // safety cost budget
    let lam = 0.5;
    let speed = 0.6; // policy parameter in [0, 1] -> reward = 10*speed, cost = speed^1.6
    let stepNum = 0;
    let costHist = [[0, Math.pow(speed, 1.6)]];

    const ax = axes(ctx, svg, { x: 64, y: 44, w: 540, h: 244 }, { x: [0, 40], y: [0, 1] }, { xLabel: "Primal-Dual Steps", yLabel: "Cost V_c(π)" });
    const costPath = ctx.shape(svg, "path", { fill: "none", stroke: "#0284c7", "stroke-width": 3.5 });
    const budgetLine = ctx.shape(svg, "line", { x1: ax.toSvgX(0), y1: ax.toSvgY(dMax), x2: ax.toSvgX(40), y2: ax.toSvgY(dMax), stroke: "#ef4444", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
    ctx.shape(svg, "text", { x: 190, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "─── Expected Cost V_c(π)" });
    ctx.shape(svg, "text", { x: 455, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-coral)", text: "--- Safety Limit d_max" });

    ctx.shape(svg, "rect", { x: 64, y: 314, width: 512, height: 56, rx: 16, fill: "var(--rl-svg-panel)", stroke: "var(--line)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: 210, y1: 342, x2: 520, y2: 342, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
    const dTxt = ctx.shape(svg, "text", { x: 132, y: 346, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Budget d=0.25" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const dToX = (d) => 210 + clamp((d - 0.1) / 0.6, 0, 1) * 310;
    const xToD = (px) => Math.round(clamp(0.1 + ((px - 210) / 310) * 0.6, 0.1, 0.7) * 20) / 20;

    const dHandle = ctx.handle(handlesLayer, dToX(dMax), 342, {
      r: 12,
      hitR: 25,
      color: "#ef4444",
      label: "d",
      pulse: true,
      attrs: { "aria-label": "Drag safety cost limit d_max" },
      onDrag: (px) => {
        dMax = xToD(px);
        moveHandle(dHandle, dToX(dMax), 342);
        render();
      },
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function stepPrimalDual(n) {
      for (let i = 0; i < n; i++) {
        if (stepNum >= 40) break;
        stepNum++;
        const cost = Math.pow(speed, 1.6);
        const gradPrimal = 1.0 - lam * 1.6 * Math.pow(Math.max(0.05, speed), 0.6);
        speed = clamp(speed + 0.08 * gradPrimal, 0.05, 1.0);
        lam = Math.max(0, lam + 0.6 * (cost - dMax));
        costHist.push([stepNum, Math.pow(speed, 1.6)]);
      }
      const curCost = Math.pow(speed, 1.6);
      ctx.sfx[curCost <= dMax + 0.04 ? "win" : "chime"]();
      render();
    }

    function render() {
      const yB = ax.toSvgY(dMax);
      budgetLine.setAttribute("y1", fmt(yB, 1));
      budgetLine.setAttribute("y2", fmt(yB, 1));
      costPath.setAttribute("d", pathFromPoints(costHist.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(clamp(y, 0, 1))])));
      dTxt.textContent = `Budget d=${fmt(dMax, 2)}`;
      const curCost = Math.pow(speed, 1.6);
      addReadout(ctx, [
        ["Cost Limit d_max", fmt(dMax, 2)],
        ["Current Cost V_c", fmt(curCost, 3), curCost <= dMax + 0.03 ? "var(--rl-svg-mint)" : "var(--rl-svg-coral)"],
        ["Dual Multiplier λ", fmt(lam, 2)],
        ["Reward V_r(π)", fmt(10 * speed, 2)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("⚡ +10 Primal-Dual Steps", () => stepPrimalDual(10), { primary: true }),
      ctx.btn("↺ Reset", () => {
        lam = 0.5;
        speed = 0.6;
        stepNum = 0;
        costHist = [[0, Math.pow(speed, 1.6)]];
        ctx.sfx.pop();
        render();
      }),
    ]);

    stepPrimalDual(15);
    rafLoop(ctx, (_dt, t) => {
      const curCost = Math.pow(speed, 1.6);
      buddy.update({ x: 540, y: 84, t, mood: curCost <= dMax + 0.04 ? "happy" : "explore", scale: 0.9 });
    });
  }

  // 7.4: Nash-Q & Two-Player Fictitious Self-Play
  function mountNashSelfPlay(ctx) {
    const { clamp, fmt, addReadout, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow, svgBtn } = L();
    const svg = ctx.svg("Two-player 2x2 payoff matrix and fictitious self-play to Nash", "0 0 640 400");
    ctx.stage.append(svg);

    const PRESETS = {
      pennies: {
        name: "Matching Pennies",
        payoffs: [
          [[1, -1], [-1, 1]],
          [[-1, 1], [1, -1]],
        ],
      },
      asym: {
        name: "Asymmetric Zero-Sum",
        payoffs: [
          [[3, -3], [-1, 1]],
          [[-1, 1], [1, -1]],
        ],
      },
      stag: {
        name: "Stag Hunt",
        payoffs: [
          [[4, 4], [0, 3]],
          [[3, 0], [3, 3]],
        ],
      },
    };

    let gameKey = "pennies";
    let payoffs = PRESETS.pennies.payoffs.map((row) => row.map((cell) => cell.slice()));
    let p1 = 0.85;
    let p2 = 0.2;
    let round = 0;
    let c1 = [[0, p1]];
    let c2 = [[0, p2]];

    const ax = axes(ctx, svg, { x: 56, y: 46, w: 344, h: 258 }, { x: [0, 80], y: [0, 1] }, { xLabel: "Self-Play", yLabel: "Prob(A)" });
    const p1Path = ctx.shape(svg, "path", { fill: "none", stroke: "#0369a1", "stroke-width": 3.5 });
    const p2Path = ctx.shape(svg, "path", { fill: "none", stroke: "#db2777", "stroke-width": 3.5 });
    const nashLine = ctx.shape(svg, "line", { x1: ax.toSvgX(0), y1: ax.toSvgY(0.5), x2: ax.toSvgX(80), y2: ax.toSvgY(0.5), stroke: "#15803d", "stroke-width": 2, "stroke-dasharray": "5 4" });
    ctx.shape(svg, "text", { x: 130, y: 26, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "─── P₁(A)" });
    ctx.shape(svg, "text", { x: 245, y: 26, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rl-svg-pink)", text: "─── P₂(A)" });
    const nashLegend = ctx.shape(svg, "text", { x: 360, y: 26, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "--- Nash" });

    // Right: Clickable 2x2 Payoff Matrix on SVG stage
    ctx.shape(svg, "rect", { x: 416, y: 46, width: 204, height: 258, rx: 18, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 518, y: 70, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Tap Payoff Cell (u₁, u₂)" });
    ctx.shape(svg, "text", { x: 482, y: 92, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--rl-svg-pink)", text: "P₂: A" });
    ctx.shape(svg, "text", { x: 564, y: 92, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--rl-svg-pink)", text: "P₂: B" });
    ctx.shape(svg, "text", { x: 432, y: 146, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "A" });
    ctx.shape(svg, "text", { x: 432, y: 230, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "B" });

    const cellTextEls = [[], []];
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 2; c++) {
        const bx = 446 + c * 82;
        const by = 104 + r * 84;
        const g = svgBtn(ctx, svg, `Edit payoff cell row ${r + 1} col ${c + 1}`, () => {
          const curU1 = payoffs[r][c][0];
          const nextU1 = curU1 >= 3 ? -2 : curU1 + 1;
          payoffs[r][c][0] = nextU1;
          if (gameKey !== "stag") payoffs[r][c][1] = -nextU1;
          ctx.sfx.pop();
          restartAndRun(30);
        });
        ctx.shape(g, "rect", { x: bx, y: by, width: 74, height: 74, rx: 12, fill: "var(--surface-low)", stroke: "var(--line-strong)", "stroke-width": 1.8 });
        const t1 = ctx.shape(g, "text", { x: bx + 37, y: by + 32, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--rl-svg-blue)", text: "1" });
        const t2 = ctx.shape(g, "text", { x: bx + 37, y: by + 54, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--rl-svg-pink)", text: "-1" });
        cellTextEls[r][c] = { t1, t2 };
      }
    }

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function expectedPayoffs(prob1, prob2) {
      const e1A = prob2 * payoffs[0][0][0] + (1 - prob2) * payoffs[0][1][0];
      const e1B = prob2 * payoffs[1][0][0] + (1 - prob2) * payoffs[1][1][0];
      const e2A = prob1 * payoffs[0][0][1] + (1 - prob1) * payoffs[1][0][1];
      const e2B = prob1 * payoffs[0][1][1] + (1 - prob1) * payoffs[1][1][1];
      return { e1A, e1B, e2A, e2B };
    }

    function mixedNashRef() {
      const d1 = payoffs[0][0][0] - payoffs[0][1][0] - payoffs[1][0][0] + payoffs[1][1][0];
      if (Math.abs(d1) < 1e-6) return null;
      const p2Star = (payoffs[1][1][0] - payoffs[0][1][0]) / d1;
      return p2Star >= 0 && p2Star <= 1 ? p2Star : null;
    }

    function stepSelfPlay(n) {
      for (let i = 0; i < n; i++) {
        if (round >= 80) break;
        round++;
        const { e1A, e1B, e2A, e2B } = expectedPayoffs(p1, p2);
        const br1 = e1A >= e1B ? 1 : 0;
        const br2 = e2A >= e2B ? 1 : 0;
        const lr = 1 / (round + 3);
        p1 += lr * (br1 - p1);
        p2 += lr * (br2 - p2);
        c1.push([round, p1]);
        c2.push([round, p2]);
      }
      ctx.sfx.chime();
      render();
    }

    function restartAndRun(n = 20) {
      p1 = 0.85;
      p2 = 0.2;
      round = 0;
      c1 = [[0, p1]];
      c2 = [[0, p2]];
      stepSelfPlay(n);
    }

    function render() {
      p1Path.setAttribute("d", pathFromPoints(c1.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(clamp(y, 0, 1))])));
      p2Path.setAttribute("d", pathFromPoints(c2.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(clamp(y, 0, 1))])));

      const nashP2 = mixedNashRef();
      if (nashP2 != null) {
        const ny = ax.toSvgY(nashP2);
        nashLine.setAttribute("y1", fmt(ny, 1));
        nashLine.setAttribute("y2", fmt(ny, 1));
        nashLine.setAttribute("opacity", "1");
        nashLegend.text = `--- Nash ${fmt(nashP2, 2)}`;
      } else {
        nashLine.setAttribute("opacity", "0");
      }

      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const [u1, u2] = payoffs[r][c];
          cellTextEls[r][c].t1.textContent = `u₁=${u1 >= 0 ? "+" + u1 : u1}`;
          cellTextEls[r][c].t2.textContent = `u₂=${u2 >= 0 ? "+" + u2 : u2}`;
        }
      }

      const { e1A, e1B, e2A, e2B } = expectedPayoffs(p1, p2);
      const u1Cur = p1 * e1A + (1 - p1) * e1B;
      const u2Cur = p2 * e2A + (1 - p2) * e2B;
      const exploit = Math.max(0, Math.max(e1A, e1B) - u1Cur) + Math.max(0, Math.max(e2A, e2B) - u2Cur);

      addReadout(ctx, [
        ["Rounds", `${round} / 80`],
        ["P₁(A) / P₂(A)", `${fmt(p1, 2)} / ${fmt(p2, 2)}`],
        ["Nash Exploitability", fmt(exploit, 3), exploit < 0.2 ? "var(--rl-svg-mint)" : "var(--rl-svg-amber)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "pennies", label: "🎲 Pennies" },
          { value: "asym", label: "⚖️ Asym Zero-Sum" },
          { value: "stag", label: "🦌 Stag Hunt" },
        ],
        gameKey,
        (v) => {
          gameKey = v;
          payoffs = PRESETS[v].payoffs.map((row) => row.map((cell) => cell.slice()));
          restartAndRun(25);
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚔️ +15 Self-Play", () => stepSelfPlay(15), { primary: true }),
      ctx.btn("↺ Reset", () => restartAndRun(20)),
    ]);

    restartAndRun(20);
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 96, y: 344, t, mood: Math.abs(p1 - 0.5) < 0.12 ? "celebrate" : "explore" });
    });
  }

  // 7.5: Mean-Field MARL Swarms
  function mountMeanFieldSwarms(ctx) {
    const { clamp, fmt, addReadout, moveHandle, rafLoop, addCharStrip, ctrlRow, createCanvasStage } = L();
    const { svg, g2d } = createCanvasStage(ctx, "Mean-field multi-agent swarm crossing two bridges");

    let congestionWeight = 1.6;
    const numAgents = 24;
    let bridgeChoice = Array.from({ length: numAgents }, (_, i) => (i < 20 ? 0 : 1)); // Start crowded on Top bridge!
    const particles = Array.from({ length: numAgents }, (_, i) => ({
      x: 80 + (i % 6) * 20,
      y: i < 20 ? 120 : 280,
      b: bridgeChoice[i],
    }));

    ctx.shape(svg, "rect", { x: 24, y: 24, width: 592, height: 274, rx: 22, fill: "none", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: "Top Bridge (Fast, Crowds Easily) vs Bottom Bridge (Detour)" });
    ctx.shape(svg, "rect", { x: 220, y: 92, width: 200, height: 48, rx: 14, fill: "rgba(2,132,199,0.08)", stroke: "#0369a1", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 220, y: 212, width: 200, height: 48, rx: 14, fill: "rgba(22,163,74,0.08)", stroke: "#15803d", "stroke-width": 2 });
    const topLbl = ctx.shape(svg, "text", { x: 320, y: 120, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "Top: 20 agents" });
    const botLbl = ctx.shape(svg, "text", { x: 320, y: 240, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "Bot: 4 agents" });

    ctx.shape(svg, "rect", { x: 64, y: 314, width: 512, height: 56, rx: 16, fill: "var(--rl-svg-panel)", stroke: "var(--line)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: 220, y1: 342, x2: 520, y2: 342, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
    const cTxt = ctx.shape(svg, "text", { x: 140, y: 346, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Crowd Penalty λ=1.6" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const cToX = (w) => 220 + clamp(w / 3.0, 0, 1) * 300;
    const xToC = (px) => Math.round(clamp(((px - 220) / 300) * 3.0, 0, 3.0) * 10) / 10;

    const cHandle = ctx.handle(handlesLayer, cToX(congestionWeight), 342, {
      r: 12,
      hitR: 25,
      color: "#d97706",
      label: "μ",
      pulse: true,
      attrs: { "aria-label": "Drag mean-field congestion weight" },
      onDrag: (px) => {
        congestionWeight = xToC(px);
        moveHandle(cHandle, cToX(congestionWeight), 342);
        updateReadout();
      },
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function stepMeanField() {
      const fTop = bridgeChoice.filter((b) => b === 0).length / numAgents;
      const fBot = 1 - fTop;
      const uTop = 4.0 - congestionWeight * fTop;
      const uBot = 3.2 - congestionWeight * fBot;
      const diff = uTop - uBot;
      const pTop = 1 / (1 + Math.exp(-clamp(diff * 4, -8, 8)));
      for (let i = 0; i < numAgents; i++) {
        bridgeChoice[i] = Math.random() < pTop ? 0 : 1;
        particles[i].b = bridgeChoice[i];
      }
      ctx.sfx.chime();
      updateReadout();
    }

    function updateReadout() {
      const nTop = bridgeChoice.filter((b) => b === 0).length;
      const nBot = numAgents - nTop;
      topLbl.textContent = `Top: ${nTop} buddies`;
      botLbl.textContent = `Bot: ${nBot} buddies`;
      cTxt.textContent = `Crowd Penalty λ=${fmt(congestionWeight, 1)}`;
      addReadout(ctx, [
        ["Crowd Penalty", fmt(congestionWeight, 1)],
        ["Mean Field μ(Top|Bot)", `${fmt(nTop / numAgents, 2)} / ${fmt(nBot / numAgents, 2)}`],
        ["Bridge Split", `${nTop} vs ${nBot}`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🐝 Step Mean-Field Equilibrium", stepMeanField, { primary: true }),
      ctx.btn("↺ Crowded Start (20/4)", () => {
        bridgeChoice = Array.from({ length: numAgents }, (_, i) => (i < 20 ? 0 : 1));
        particles.forEach((p, i) => {
          p.b = bridgeChoice[i];
        });
        ctx.sfx.pop();
        updateReadout();
      }),
    ]);

    updateReadout();
    rafLoop(ctx, (dt, t) => {
      g2d.clearRect(0, 0, 640, 400);
      for (let i = 0; i < numAgents; i++) {
        const p = particles[i];
        const ty = p.b === 0 ? 116 + ((i % 3) - 1) * 10 : 236 + ((i % 3) - 1) * 10;
        p.x = 230 + ((p.x - 230 + dt * (52 + (i % 5) * 6)) % 180);
        p.y += (ty - p.y) * 5 * dt;
        g2d.beginPath();
        g2d.arc(p.x, p.y, 5, 0, Math.PI * 2);
        g2d.fillStyle = p.b === 0 ? "#0284c7" : "#16a34a";
        g2d.fill();
      }
      buddy.update({ x: 100, y: 176, t, mood: "explore" });
    });
  }

  // 7.6: Wasserstein Metric & Quantile Regression
  function mountWassersteinQuantile(ctx) {
    const { clamp, fmt, addReadout, moveHandle, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Wasserstein-1 distance vs KL divergence on shifted quantile knots", "0 0 640 400");
    ctx.stage.append(svg);

    let shiftQ = 2.0; // Target spike at x=2, learned spike at x=2+shiftQ
    const ax = axes(ctx, svg, { x: 64, y: 44, w: 540, h: 244 }, { x: [0, 8], y: [0, 1.2] }, { xLabel: "Return z", yLabel: "CDF F(z)" });
    const targetCdf = ctx.shape(svg, "path", { fill: "none", stroke: "#16a34a", "stroke-width": 3.5 });
    const modelCdf = ctx.shape(svg, "path", { fill: "none", stroke: "#0284c7", "stroke-width": 3.5 });
    const gapFill = ctx.shape(svg, "rect", { x: 180, y: 80, width: 100, height: 180, fill: "#7c3aed", opacity: 0.18 });
    ctx.shape(svg, "text", { x: 185, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "─── Target CDF F_Z" });
    ctx.shape(svg, "text", { x: 455, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "─── Quantile Model F_θ" });

    ctx.shape(svg, "rect", { x: 64, y: 314, width: 512, height: 56, rx: 16, fill: "var(--rl-svg-panel)", stroke: "var(--line)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: 210, y1: 342, x2: 520, y2: 342, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
    const sTxt = ctx.shape(svg, "text", { x: 132, y: 346, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Shift Δ = 2.0" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const sToX = (s) => 210 + clamp(s / 4.5, 0, 1) * 310;
    const xToS = (px) => Math.round(clamp(((px - 210) / 310) * 4.5, 0, 4.5) * 10) / 10;

    const sHandle = ctx.handle(handlesLayer, sToX(shiftQ), 342, {
      r: 12,
      hitR: 25,
      color: "#7c3aed",
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag quantile shift theta" },
      onDrag: (px) => {
        shiftQ = xToS(px);
        moveHandle(sHandle, sToX(shiftQ), 342);
        ctx.sfx.pop();
        render();
      },
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function render() {
      const z0 = 2.0;
      const z1 = 2.0 + shiftQ;
      targetCdf.setAttribute("d", pathFromPoints([[0, 0], [z0, 0], [z0, 1], [8, 1]].map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(y)])));
      modelCdf.setAttribute("d", pathFromPoints([[0, 0], [z1, 0], [z1, 1], [8, 1]].map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(y)])));

      const xA = ax.toSvgX(z0);
      const xB = ax.toSvgX(z1);
      gapFill.setAttribute("x", fmt(Math.min(xA, xB), 1));
      gapFill.setAttribute("width", fmt(Math.max(1, Math.abs(xB - xA)), 1));
      gapFill.setAttribute("y", fmt(ax.toSvgY(1), 1));
      gapFill.setAttribute("height", fmt(ax.toSvgY(0) - ax.toSvgY(1), 1));
      sTxt.textContent = `Shift Δ = ${fmt(shiftQ, 1)}`;

      addReadout(ctx, [
        ["Quantile Shift Δ", fmt(shiftQ, 1)],
        ["Wasserstein W₁", fmt(shiftQ, 2), "var(--rl-svg-violet)"],
        ["KL Divergence", shiftQ > 0.05 ? "∞ (Disjoint!)" : "0.00", shiftQ > 0.05 ? "var(--rl-svg-coral)" : "var(--rl-svg-mint)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("📉 Gradient Step Toward Target", () => {
        shiftQ = Math.max(0, Math.round((shiftQ - 0.5) * 10) / 10);
        moveHandle(sHandle, sToX(shiftQ), 342);
        ctx.sfx[shiftQ === 0 ? "win" : "chime"]();
        render();
      }, { primary: true }),
      ctx.btn("↺ Separate (Δ=3.0)", () => {
        shiftQ = 3.0;
        moveHandle(sHandle, sToX(shiftQ), 342);
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: ax.toSvgX(2.0 + shiftQ), y: ax.toSvgY(0.5), t, mood: shiftQ < 0.2 ? "celebrate" : "explore", scale: 0.9 });
    });
  }

  // 7.7: Spectral Proto-Value Functions (Graph Laplacian)
  function mountSpectralPvf(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Graph Laplacian proto-value eigenvectors on two-room maze", "0 0 640 400");
    ctx.stage.append(svg);

    // 7x5 two-room maze with doorway at cell 17
    const tiles = new Array(35).fill(TILES.EMPTY);
    for (const w of [3, 10, 24, 31]) tiles[w] = TILES.WALL;
    tiles[17] = TILES.SWITCH;
    const env = new R.GridEnv({ cols: 7, rows: 5, tiles, start: 0, goal: 34 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    let modeIdx = 2; // 1 = constant phi_1, 2 = Fiedler phi_2 (cuts doorway), 3 = phi_3 (vertical)

    function pvfValues() {
      const vals = new Float64Array(35);
      for (let c = 0; c < 35; c++) {
        if (env.tiles[c] === TILES.WALL) continue;
        const [x, y] = env.xy(c);
        if (modeIdx === 1) vals[c] = 1.0;
        else if (modeIdx === 2) vals[c] = (x - 3) * 1.4; // Fiedler vector splits Left (-3..-1) vs Right (+1..+3)
        else vals[c] = (y - 2) * 1.5;
      }
      return vals;
    }

    function render() {
      const vals = pvfValues();
      board.render(env, { viewMode: "heatmap", values: vals });
      addReadout(ctx, [
        ["Eigenvector", `φ_${modeIdx} (L φ = λ φ)`],
        ["Eigenvalue λ", modeIdx === 1 ? "0.000 (Constant)" : modeIdx === 2 ? "0.082 (Fiedler Bottleneck!)" : "0.382 (Vertical)"],
        ["Room Symmetry", modeIdx === 2 ? "Slices Doorway at col 3" : modeIdx === 3 ? "Top vs Bottom" : "Uniform"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "1", label: "φ₁ (λ=0)" },
          { value: "2", label: "φ₂ (Fiedler Bottleneck)" },
          { value: "3", label: "φ₃ (Vertical)" },
        ],
        "2",
        (v) => {
          modeIdx = Number(v);
          ctx.sfx.chime();
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🌈 Cycle Eigenmode", () => {
        modeIdx = (modeIdx % 3) + 1;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const p = board.cellCenter(17);
      buddy.update({ x: p.x, y: p.y, t, mood: modeIdx === 2 ? "celebrate" : "idle" });
    });
  }

  // 7.8: Contextual Bandits & LinUCB Ellipsoid
  function mountLinUcbEllipsoid(ctx) {
    const { clamp, fmt, addReadout, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Contextual bandit LinUCB confidence ellipsoid", "0 0 640 400");
    ctx.stage.append(svg);

    let alphaUcb = 1.0;
    let tStep = 0;
    // True theta* = [0.8, 0.4]; two context arms x_A = [cos a, sin a]
    let Ainv = [1, 0, 0, 1]; // 2x2 diagonal approx [1/(1+sxx), 0, 0, 1/(1+syy)]
    let sxx = 1;
    let syy = 1;
    let bVec = [0, 0];
    let thetaHat = [0, 0];
    let lastContext = [0.86, 0.5];

    ctx.shape(svg, "rect", { x: 24, y: 28, width: 592, height: 344, rx: 22, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    const cx = 320;
    const cy = 200;
    const scale = 130;
    ctx.shape(svg, "line", { x1: 110, y1: cy, x2: 530, y2: cy, stroke: "var(--line)", "stroke-width": 1.5 });
    ctx.shape(svg, "line", { x1: cx, y1: 54, x2: cx, y2: 346, stroke: "var(--line)", "stroke-width": 1.5 });

    const ell = ctx.shape(svg, "ellipse", { cx, cy, rx: 120, ry: 120, fill: "rgba(2,132,199,0.14)", stroke: "#0284c7", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
    ctx.shape(svg, "circle", { cx: cx + 0.8 * scale, cy: cy - 0.4 * scale, r: 7, fill: "#16a34a" });
    ctx.shape(svg, "text", { x: cx + 0.8 * scale + 12, y: cy - 0.4 * scale + 4, "font-size": 12, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "θ*" });
    const hatDot = ctx.shape(svg, "circle", { cx, cy, r: 7, fill: "#d97706" });
    const ctxVecLine = ctx.shape(svg, "line", { x1: cx, y1: cy, x2: cx + 100, y2: cy - 60, stroke: "#ec4899", "stroke-width": 3.5 });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function observeContext(x0, x1) {
      tStep++;
      lastContext = [x0, x1];
      const y = 0.8 * x0 + 0.4 * x1 + (Math.random() - 0.5) * 0.25;
      sxx += x0 * x0;
      syy += x1 * x1;
      bVec[0] += y * x0;
      bVec[1] += y * x1;
      Ainv = [1 / sxx, 0, 0, 1 / syy];
      thetaHat = [bVec[0] / sxx, bVec[1] / syy];
      ctx.sfx.chime();
      render();
    }

    function render() {
      const rx = clamp(alphaUcb * Math.sqrt(Ainv[0]) * scale, 16, 150);
      const ry = clamp(alphaUcb * Math.sqrt(Ainv[3]) * scale, 16, 150);
      const hx = cx + thetaHat[0] * scale;
      const hy = cy - thetaHat[1] * scale;
      ell.setAttribute("cx", fmt(hx, 1));
      ell.setAttribute("cy", fmt(hy, 1));
      ell.setAttribute("rx", fmt(rx, 1));
      ell.setAttribute("ry", fmt(ry, 1));
      hatDot.setAttribute("cx", fmt(hx, 1));
      hatDot.setAttribute("cy", fmt(hy, 1));
      ctxVecLine.setAttribute("x2", fmt(cx + lastContext[0] * 110, 1));
      ctxVecLine.setAttribute("y2", fmt(cy - lastContext[1] * 110, 1));

      const bonus = alphaUcb * Math.sqrt(lastContext[0] ** 2 * Ainv[0] + lastContext[1] ** 2 * Ainv[3]);
      addReadout(ctx, [
        ["Contexts Seen", tStep],
        ["θ̂ Estimate", `(${fmt(thetaHat[0], 2)}, ${fmt(thetaHat[1], 2)})`],
        ["UCB Width √xᵀA⁻¹x", fmt(bonus, 3), "var(--rl-svg-blue)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("➡️ Sample X-Axis", () => observeContext(0.96, 0.18), { primary: true }),
      ctx.btn("⬆️ Sample Y-Axis", () => observeContext(0.18, 0.96)),
      ctx.btn("↺ Reset A=I", () => {
        tStep = 0;
        sxx = 1;
        syy = 1;
        bVec = [0, 0];
        thetaHat = [0, 0];
        Ainv = [1, 0, 0, 1];
        ctx.sfx.pop();
        render();
      }),
    ]);

    observeContext(0.86, 0.5);
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: cx + thetaHat[0] * scale, y: cy - thetaHat[1] * scale, t, mood: tStep > 6 ? "celebrate" : "explore", scale: 0.85 });
    });
  }

  S.registerUnit("rl", "u7-phd-theory-marl", [
    {
      id: "regret-ucb1-lower-bound",
      tier: "phd",
      icon: "📈",
      title: "Lai-Robbins & UCB1 Regret Bounds",
      prompt: "Drag arm gap Δ and verify empirical UCB1 regret matches the O(ln T / Δ) lower bound!",
      speech: {
        en: "Change the suboptimality gap Delta to compare empirical UCB1 regret against the Lai-Robbins logarithmic bound.",
        fr: "Modifie l’écart Delta pour comparer le regret UCB1 à la borne logarithmique de Lai-Robbins.",
        zh: "调节两台机器胜率差 Δ，对比 UCB1 累积遗憾值和理论对数下界！",
        yue: "調節兩部機器勝率差 Δ，對比 UCB1 累積遺憾值同理論對數下界！",
      },
      biggerIdea: {
        summary: "Lai & Robbins proved any consistent bandit algorithm suffers at least Ω(∑ Δ_k / KL(p_k ‖ p*) · ln T) regret, and UCB1 achieves this logarithmic order.",
        formula: "liminf_{T→∞} E[R_T] / ln T ≥ ∑_{Δ_k > 0} Δ_k / KL(p_k ‖ p*)",
        note: "When Δ shrinks toward 0, distinguishing the best arm takes dramatically more pulls.",
      },
      mount: (ctx) => mountRegretLowerBound(L().wrapCtx(ctx)),
    },
    {
      id: "fitted-q-bellman-completeness",
      tier: "phd",
      icon: "📐",
      title: "Fitted Q & Bellman Completeness",
      prompt: "Compare a Bellman-complete basis against a misspecified linear basis under FQI!",
      speech: {
        en: "See why Fitted Q-Iteration converges cleanly only when the function class is closed under Bellman backups.",
        fr: "Vois pourquoi Fitted Q-Iteration converge proprement quand la classe est complète au sens de Bellman.",
        zh: "对比满足贝尔曼完备性的丰富基函数和欠拟合线性基的拟合 Q 迭代收敛表现！",
        yue: "對比滿足貝爾曼完備性嘅基函數同線性錯配基嘅擬合 Q 迭代收斂表現！",
      },
      biggerIdea: {
        summary: "If T_Q f leaves function class F, projecting Π T_Q f back onto F injects error that can amplify across backups unless Bellman completeness holds.",
        formula: "sup_{f∈F} inf_{g∈F} ||g − T f||_μ ≤ ε_{comp}",
        note: "Representation expressivity matters far more in RL than in supervised learning because targets bootstrap on themselves.",
      },
      mount: (ctx) => mountFittedQCompleteness(L().wrapCtx(ctx)),
    },
    {
      id: "safe-cmdp-lagrangian",
      tier: "phd",
      icon: "🛡️",
      title: "Safe CMDP & Primal-Dual",
      prompt: "Drag safety budget d_max and step Primal-Dual updates to satisfy V_c(π) ≤ d_max!",
      speech: {
        en: "Adjust the safety cost limit and step primal policy and dual multiplier lambda together.",
        fr: "Ajuste la limite de coût sûr et avance les mises à jour primal-dual avec lambda.",
        zh: "拖动安全代价上限 d_max，观察原始策略和对偶乘子 λ 怎样把风险压在红线以下！",
        yue: "拖動安全代價上限 d_max，觀察原始策略同對偶乘子 λ 點樣將風險壓喺紅線下面！",
      },
      biggerIdea: {
        summary: "A Constrained MDP maximizes return V_r(π) subject to expected cost V_c(π) ≤ d_max. Raising dual λ ≥ 0 penalizes violations automatically.",
        formula: "L(π, λ) = V_r(π) − λ (V_c(π) − d_max)",
        note: "Notice λ grows whenever V_c exceeds the red dashed line, pulling policy speed safely down.",
      },
      mount: (ctx) => mountSafeCmdpLagrangian(L().wrapCtx(ctx)),
    },
    {
      id: "nash-q-multiagent-selfplay",
      tier: "phd",
      icon: "⚔️",
      title: "Nash-Q & Two-Player Self-Play",
      prompt: "Run fictitious self-play in zero-sum Matching Pennies and watch strategies spiral to Nash!",
      speech: {
        en: "Watch two competing agents adapt to each other's empirical history until reaching the 50-50 Nash equilibrium.",
        fr: "Observe deux joueurs adverses converger par jeu fictif vers l’équilibre de Nash à 50-50.",
        zh: "在零和博弈猜硬币游戏里运行虚拟自我博弈，观察双方混合策略螺旋收敛至纳什均衡！",
        yue: "喺零和博弈估銀仔遊戲行虛擬自我博弈，觀察雙方策略螺旋收斂到納什均衡！",
      },
      biggerIdea: {
        summary: "In competitive zero-sum games, pure greedy best-responses cycle forever; time-averaged fictitious play converges to the minimax Nash equilibrium.",
        formula: "u_1(π_1*, π_2*) ≥ u_1(π_1, π_2*)   ∀ π_1",
        note: "At (0.50, 0.50), neither player can gain anything by deviating — exploitability hits zero.",
      },
      mount: (ctx) => mountNashSelfPlay(L().wrapCtx(ctx)),
    },
    {
      id: "mean-field-marl-swarms",
      tier: "phd",
      icon: "🐝",
      title: "Mean-Field MARL Swarms",
      prompt: "Drag congestion weight μ on 24 buddies crossing two bridges to reach Wardrop balance!",
      speech: {
        en: "Adjust crowding penalty on a swarm of 24 buddies and watch Mean-Field MARL balance both bridges!",
        fr: "Ajuste la pénalité de foule sur 24 agents pour voir l’équilibre de champ moyen répartir les ponts !",
        zh: "调节 24 个智能体过双桥的拥挤惩罚权重，看看平均场 MARL 怎样消除拥堵！",
        yue: "調節 24 個智能體過雙橋嘅擁擠懲罰權重，睇下平均場 MARL 點樣消除擠塞！",
      },
      biggerIdea: {
        summary: "Instead of tracking 2³ other agents jointly, Mean-Field MARL summarizes neighbors via their empirical action distribution μ(a), reducing complexity from exponential to O(1).",
        formula: "Q_i(s, a_i, ā_i) ≈ (1/|N_i|) ∑_{j ∈ N_i} Q_i(s, a_i, a_j)",
        note: "Notice how higher congestion penalty splits the swarm neatly across Top and Bottom bridges.",
      },
      mount: (ctx) => mountMeanFieldSwarms(L().wrapCtx(ctx)),
    },
    {
      id: "wasserstein-distributional-rl",
      tier: "phd",
      icon: "🚚",
      title: "Wasserstein Quantile Regression",
      prompt: "Drag quantile shift Δ across empty space — KL blows up to ∞ while W₁ moves smoothly!",
      speech: {
        en: "Drag the quantile distribution across disjoint support to feel why Wasserstein-1 gives smooth gradients where KL fails.",
        fr: "Déplace la distribution sur un support disjoint pour sentir pourquoi Wasserstein-1 reste lisse là où KL diverge.",
        zh: "把分位数分布拖离目标支撑集，直观感受 Wasserstein 距离为什么比 KL 散度更平滑！",
        yue: "將分位數分佈拖離目標支撐集，感受 Wasserstein 距離點解比 KL 散度更加平滑！",
      },
      biggerIdea: {
        summary: "When two distributions have disjoint supports, KL divergence is ∞ with zero gradient. Wasserstein-1 equals the shaded area between their CDFs: ∫|F_Z⁻¹ − F_θ⁻¹|dτ.",
        formula: "W_1(Z, Z′) = ∫_0^1 |F_Z⁻¹(τ) − F_{Z′}⁻¹(τ)| dτ",
        note: "Quantile Regression DQN (QR-DQN) minimizes quantile Huber loss to approximate exact Wasserstein backups.",
      },
      mount: (ctx) => mountWassersteinQuantile(L().wrapCtx(ctx)),
    },
    {
      id: "spectral-proto-value-funcs",
      tier: "phd",
      icon: "🌈",
      title: "Spectral Proto-Value Functions",
      prompt: "Switch Graph Laplacian eigenmodes φ₁, φ₂, φ₃ — see Fiedler vector φ₂ slice the doorway!",
      speech: {
        en: "Inspect eigenvectors of the maze Graph Laplacian to discover smooth basis functions for value approximation.",
        fr: "Inspecte les vecteurs propres du Laplacien du graphe pour découvrir les fonctions proto-valeurs.",
        zh: "切换迷宫图拉普拉斯矩阵的特征向量，看看菲德勒向量 φ₂ 如何精准切出房间瓶颈！",
        yue: "切換迷宮圖拉普拉斯矩陣嘅特徵向量，睇下菲德勒向量 φ₂ 點樣切出門道瓶頸！",
      },
      biggerIdea: {
        summary: "Mahadevan's Proto-Value Functions are eigenvectors of the symmetric graph Laplacian L = D − A, respecting walls and bottlenecks naturally.",
        formula: "L = D − A,   L φ_k = λ_k φ_k",
        note: "The Fiedler vector φ₂ (smallest non-zero λ₂) separates the two rooms cleanly across the narrow doorway.",
      },
      mount: (ctx) => mountSpectralPvf(L().wrapCtx(ctx)),
    },
    {
      id: "bandit-linear-contextual-linucb",
      tier: "phd",
      icon: "🔭",
      title: "Contextual Bandits & LinUCB",
      prompt: "Sample X-axis and Y-axis context vectors to watch the LinUCB ridge ellipsoid shrink!",
      speech: {
        en: "Send new context directions and watch LinUCB shrink its uncertainty ellipsoid along sampled axes!",
        fr: "Envoie des vecteurs de contexte et vois LinUCB rétrécir son ellipsoïde d’incertitude !",
        zh: "沿着 X 和 Y 方向采样上下文向量，观察 LinUCB 置信椭球怎样沿着观测方向收窄！",
        yue: "沿住 X 同 Y 方向採樣上下文向量，觀察 LinUCB 置信橢球點樣沿住觀測方向收窄！",
      },
      biggerIdea: {
        summary: "LinUCB fits ridge regression θ̂ = A⁻¹b on context features x_t and adds directional uncertainty α√(xᵀ A⁻¹ x) where data is still scarce.",
        formula: "a_t = argmax_a ( θ̂ᵀ x_{t,a} + α √(x_{t,a}ᵀ A⁻¹ x_{t,a}) )",
        note: "Sampling mostly along X shrinks the horizontal width while leaving vertical uncertainty wide until Y is sampled!",
      },
      mount: (ctx) => mountLinUcbEllipsoid(L().wrapCtx(ctx)),
    },
  ]);
})();
