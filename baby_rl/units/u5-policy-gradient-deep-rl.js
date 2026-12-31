/* Unit 5 (Master's): Policy Gradients & Deep RL — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const R = window.RLEngine;
  const C = window.RLCharacters;
  const L = () => window.RLBuddyLab;
  const { TILES, DIRS } = R;

  // 5.1: Actor-Critic Policy Petals — Preserves original Ch.9 contract
  function mountActorCritic(ctx) {
    const { clamp, addReadout, moveHandle, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Actor-Critic Policy Petals", "0 0 640 400");
    ctx.stage.append(svg);

    const tiles = new Array(25).fill(TILES.EMPTY);
    tiles[7] = TILES.WALL;
    tiles[17] = TILES.WALL;
    tiles[24] = TILES.GOAL;
    let windStrength = 0.2;
    const env = new R.GridEnv({ cols: 5, rows: 5, tiles, start: 0, goal: 24, slipProb: windStrength });
    env.forceSlipEverywhere = true;

    const ac = new R.ActorCritic(env, { rng: R.mulberry32(88) });
    const board = createGridBoard(ctx, svg, env);
    const petalLayer = ctx.shape(svg, "g", { class: "rl-petals" });
    const petals = DIRS.map(() =>
      ctx.shape(petalLayer, "line", { stroke: "#6366f1", "stroke-width": 5, "stroke-linecap": "round" }),
    );
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    const windHandle = ctx.handle(svg, 588, 180, {
      r: 12,
      hitR: 24,
      color: "#0ea5e9",
      label: "💨",
      attrs: { "aria-label": "Drag wind gust strength" },
      onDrag: (_px, py) => {
        const cy = clamp(py, 70, 330);
        moveHandle(windHandle, 588, cy);
        windStrength = clamp((330 - cy) / 260, 0, 0.5);
        env.slipProb = windStrength;
        render();
      },
    });
    ctx.shape(svg, "text", { x: 588, y: 54, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "Wind" });

    let visX = board.cellCenter(0).x;
    let visY = board.cellCenter(0).y;
    let accum = 0;

    function render() {
      board.render(env, { viewMode: "heatmap", values: ac.V });
      addReadout(ctx, [
        ["Wind Slip", `${Math.round(windStrength * 100)}%`],
        ["Episodes", ac.episodes],
        ["Advantage δ", ac.lastDelta.toFixed(2)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("⚡ Train +80 Ep", () => {
        for (let i = 0; i < 2400; i++) ac.step();
        ctx.sfx.chime();
        ctx.status("Actor petals & Critic heatmap updated!", "good");
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        ac.reset();
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      accum += dt;
      if (accum >= 0.14) {
        accum = 0;
        ac.step();
        render();
      }
      const p = board.cellCenter(ac.state);
      const vx = (p.x - visX) * 10;
      const vy = (p.y - visY) * 10;
      visX += vx * dt;
      visY += vy * dt;

      const pi = ac.probs(ac.state);
      DIRS.forEach(([dx, dy], idx) => {
        const len = 10 + pi[idx] * 32;
        petals[idx].setAttribute("x1", visX.toFixed(1));
        petals[idx].setAttribute("y1", visY.toFixed(1));
        petals[idx].setAttribute("x2", (visX + dx * len).toFixed(1));
        petals[idx].setAttribute("y2", (visY + dy * len).toFixed(1));
      });
      buddy.update({ x: visX, y: visY, vx, vy, t, mood: ac.lastDelta > 0.2 ? "happy" : "move" });
    });
  }

  // 5.2: Safe Steps: PPO Trust Region — Preserves original Ch.10 contract
  function mountPpoClip(ctx) {
    const { clamp, addReadout, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("PPO Clipped Surrogate vs Unclipped Policy Gradient", "0 0 640 400");
    ctx.stage.append(svg);

    let ppo = new R.PPOSolver({ rng: R.mulberry32(19) });
    let mode = "clip";

    ctx.shape(svg, "rect", { x: 24, y: 34, width: 280, height: 332, rx: 20, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 164, y: 58, "text-anchor": "middle", "font-size": 14, "font-weight": 800, text: "Hover Pad Tracker" });
    ctx.shape(svg, "line", { x1: 54, y1: 250, x2: 274, y2: 250, stroke: "var(--line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
    const targetMark = ctx.shape(svg, "rect", { x: 146, y: 242, width: 36, height: 14, rx: 6, fill: "#22c55e" });
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    ctx.shape(svg, "rect", { x: 320, y: 34, width: 296, height: 332, rx: 20, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 468, y: 58, "text-anchor": "middle", "font-size": 14, "font-weight": 800, text: "PPO Clipping Curve L^CLIP(r)" });
    ctx.shape(svg, "rect", { x: 432, y: 88, width: 72, height: 224, fill: "#22c55e", opacity: 0.14 });
    ctx.shape(svg, "line", { x1: 348, y1: 200, x2: 590, y2: 200, stroke: "var(--rl-svg-muted)", "stroke-width": 1.2 });
    ctx.shape(svg, "line", { x1: 468, y1: 88, x2: 468, y2: 312, stroke: "var(--rl-svg-muted)", "stroke-width": 1.2, "stroke-dasharray": "4 4" });
    const curvePos = ctx.shape(svg, "polyline", {
      fill: "none",
      stroke: "#0ea5e9",
      "stroke-width": 3,
      "stroke-linecap": "round",
    });
    const curveNeg = ctx.shape(svg, "polyline", {
      fill: "none",
      stroke: "#f59e0b",
      "stroke-width": 3,
      "stroke-linecap": "round",
      "stroke-dasharray": "6 4",
    });
    const curveLabelPos = ctx.shape(svg, "text", { x: 556, y: 146, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "A > 0" });
    const curveLabelNeg = ctx.shape(svg, "text", { x: 382, y: 244, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--rl-svg-amber)", text: "A < 0" });
    const dotsLayer = ctx.shape(svg, "g", {});

    function buildCurvePoints(advSign, advMag, isClippedMode) {
      const A = advSign * advMag;
      const ratios = [0.37, 0.8, 1.0, 1.2, 1.64];
      return ratios
        .map((r) => {
          const unclip = r * A;
          const clipR = clamp(r, 1 - ppo.epsClip, 1 + ppo.epsClip);
          const val = isClippedMode ? Math.min(unclip, clipR * A) : unclip;
          const px = clamp(468 + (r - 1) * 180, 354, 584);
          const py = clamp(200 - val * 36, 94, 306);
          return `${px.toFixed(1)},${py.toFixed(1)}`;
        })
        .join(" ");
    }

    function renderPlot() {
      const posPts = ppo.lastPoints.filter((p) => p.adv >= 0);
      const negPts = ppo.lastPoints.filter((p) => p.adv < 0);
      const posMag = posPts.length ? posPts.reduce((s, p) => s + p.adv, 0) / posPts.length : 1;
      const negMag = negPts.length ? negPts.reduce((s, p) => s + Math.abs(p.adv), 0) / negPts.length : 1;
      const domPos = posPts.length >= negPts.length;
      curvePos.setAttribute("points", buildCurvePoints(1, posMag, mode === "clip"));
      curveNeg.setAttribute("points", buildCurvePoints(-1, negMag, mode === "clip"));
      curvePos.setAttribute("opacity", domPos ? "1" : "0.7");
      curveNeg.setAttribute("opacity", domPos ? "0.7" : "1");
      curveLabelPos.setAttribute("y", String(clamp(200 - (mode === "clip" ? 1.2 : 1.55) * posMag * 36 - 8, 102, 186)));
      curveLabelNeg.setAttribute("y", String(clamp(200 + 0.8 * negMag * 36 + 16, 218, 298)));

      dotsLayer.replaceChildren();
      for (const pt of ppo.lastPoints.slice(0, 18)) {
        const px = clamp(468 + (pt.r - 1) * 180, 354, 584);
        const py = clamp(200 - pt.lClip * 36, 94, 306);
        const dotColor = mode === "clip" ? (pt.adv >= 0 ? "#16a34a" : "#d97706") : "#ef4444";
        ctx.shape(dotsLayer, "circle", { cx: px, cy: py, r: 4.5, fill: dotColor });
      }
      addReadout(ctx, [
        ["Objective", mode === "clip" ? "PPO Clip (ε=0.2)" : "Unclipped PG"],
        ["Updates", ppo.updates],
        ["KL Step D_KL", ppo.lastKL.toFixed(4)],
        ["Hover Error", ppo.lastMeanError.toFixed(3)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "clip", label: "🛡️ PPO Clip (ε=0.2)" },
          { value: "unclipped", label: "⚠️ Unclipped PG" },
        ],
        mode,
        (v) => {
          mode = v;
          ppo = new R.PPOSolver({ rng: R.mulberry32(19) });
          ctx.sfx.pop();
          renderPlot();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ +5 Updates", () => {
        for (let i = 0; i < 5; i++) ppo.trainUpdate(mode);
        ctx.sfx[mode === "clip" ? "win" : "boing"]();
        ctx.status(
          mode === "clip"
            ? `Smooth lock-on! KL=${ppo.lastKL.toFixed(4)}, err=${ppo.lastMeanError.toFixed(2)}`
            : `Unclipped spike! KL=${ppo.lastKL.toFixed(3)}`,
          mode === "clip" ? "good" : "warn",
        );
        renderPlot();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        ppo.reset();
        ctx.sfx.pop();
        renderPlot();
      }),
    ]);

    renderPlot();
    rafLoop(ctx, (dt, t) => {
      const h = ppo.stepHover(dt * 2.2);
      const tx = 164 + h.target * 80;
      const bx = 164 + h.x * 80;
      targetMark.setAttribute("x", (tx - 18).toFixed(1));
      buddy.update({ x: bx, y: 212, vx: h.v * 35, vy: 0, t, mood: h.err < 0.25 ? "happy" : "move" });
    });
  }

  // 5.3: REINFORCE & Baseline Variance
  function mountReinforceBaseline(ctx) {
    const { clamp, fmt, addReadout, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("REINFORCE policy gradient variance with and without baseline", "0 0 640 400");
    ctx.stage.append(svg);

    let useBaseline = true;
    let theta = -0.8; // logit for Optimal Action 1 (reward +10+offset vs Action 0 reward +2+offset)
    let rewardOffset = 20;
    let updates = 0;
    let pHist = [[0, 1 / (1 + Math.exp(0.8))]];
    let lastVar = 0;

    const ax = axes(ctx, svg, { x: 64, y: 46, w: 540, h: 256 }, { x: [0, 60], y: [0, 1] }, { xLabel: "PG Updates", yLabel: "π(Best)" });
    const probPath = ctx.shape(svg, "path", { fill: "none", stroke: "#16a34a", "stroke-width": 3.5 });
    ctx.shape(svg, "text", { x: 320, y: 26, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: "Policy Probability π(Best Action) under Shifted Rewards (+20)" });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function resetPG() {
      theta = -0.8;
      updates = 0;
      pHist = [[0, 1 / (1 + Math.exp(0.8))]];
      lastVar = 0;
      render();
    }

    function stepBatch(n) {
      const lr = 0.018;
      for (let k = 0; k < n; k++) {
        if (updates >= 60) break;
        updates++;
        const p1 = 1 / (1 + Math.exp(-clamp(theta, -6, 6)));
        const grads = [];
        for (let b = 0; b < 8; b++) {
          const act = Math.random() < p1 ? 1 : 0;
          const rew = (act === 1 ? 10 : 2) + rewardOffset + (Math.random() - 0.5) * 2;
          const baseline = useBaseline ? 6 + rewardOffset : 0;
          const adv = rew - baseline;
          const g = (act === 1 ? 1 - p1 : -p1) * adv;
          grads.push(g);
        }
        const meanG = grads.reduce((a, b) => a + b, 0) / grads.length;
        const varG = grads.reduce((s, x) => s + (x - meanG) ** 2, 0) / grads.length;
        lastVar = varG;
        theta = clamp(theta + lr * meanG, -5, 5);
        pHist.push([updates, 1 / (1 + Math.exp(-theta))]);
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      probPath.setAttribute("stroke", useBaseline ? "#16a34a" : "#ef4444");
      probPath.setAttribute("d", pathFromPoints(pHist.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(clamp(y, 0, 1))])));
      const p1 = 1 / (1 + Math.exp(-theta));
      addReadout(ctx, [
        ["Baseline b(s)", useBaseline ? "✅ Subtracted" : "⚠️ None (0)"],
        ["Grad Variance", fmt(lastVar, 1), useBaseline ? "var(--rl-svg-mint)" : "var(--rl-svg-coral)"],
        ["π(Best Action)", `${Math.round(p1 * 100)}%`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "base", label: "✅ With Baseline b(s)" },
          { value: "raw", label: "⚠️ No Baseline" },
        ],
        "base",
        (v) => {
          useBaseline = v === "base";
          resetPG();
          stepBatch(25);
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ +15 Updates", () => stepBatch(15), { primary: true }),
      ctx.btn("↺ Reset", resetPG),
    ]);

    stepBatch(25);
    rafLoop(ctx, (_dt, t) => {
      const p1 = 1 / (1 + Math.exp(-theta));
      buddy.update({ x: 96, y: 344, t, mood: p1 > 0.85 ? "celebrate" : "explore" });
    });
  }

  // 5.4: Generalized Advantage Estimation (GAE)
  function mountGaeBiasVariance(ctx) {
    const { clamp, fmt, addReadout, moveHandle, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Generalized Advantage Estimation bias vs variance trade-off", "0 0 640 400");
    ctx.stage.append(svg);

    let lam = 0.92;
    const ax = axes(ctx, svg, { x: 64, y: 44, w: 540, h: 244 }, { x: [0, 1], y: [0, 2.5] }, { xLabel: "GAE λ", yLabel: "Advantage RMSE" });
    const biasPath = ctx.shape(svg, "path", { fill: "none", stroke: "#0284c7", "stroke-width": 2.8, "stroke-dasharray": "6 4" });
    const varPath = ctx.shape(svg, "path", { fill: "none", stroke: "#d97706", "stroke-width": 2.8, "stroke-dasharray": "4 4" });
    const totalPath = ctx.shape(svg, "path", { fill: "none", stroke: "#16a34a", "stroke-width": 4 });
    const marker = ctx.shape(svg, "line", { x1: 300, y1: 44, x2: 300, y2: 288, stroke: "#7c3aed", "stroke-width": 2.5 });
    ctx.shape(svg, "text", { x: 160, y: 26, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "--- Bias²" });
    ctx.shape(svg, "text", { x: 320, y: 26, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rl-svg-amber)", text: "--- Variance" });
    ctx.shape(svg, "text", { x: 480, y: 26, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "─── Total Error" });

    ctx.shape(svg, "rect", { x: 64, y: 314, width: 512, height: 56, rx: 16, fill: "var(--rl-svg-panel)", stroke: "var(--line)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: 210, y1: 342, x2: 520, y2: 342, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
    const lamTxt = ctx.shape(svg, "text", { x: 132, y: 346, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "λ = 0.92" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const lToX = (l) => 210 + clamp(l, 0, 1) * 310;
    const xToL = (px) => Math.round(clamp((px - 210) / 310, 0, 1) * 50) / 50;

    const lHandle = ctx.handle(handlesLayer, lToX(lam), 342, {
      r: 12,
      hitR: 25,
      color: "#7c3aed",
      label: "λ",
      pulse: true,
      attrs: { "aria-label": "Drag GAE lambda" },
      onDrag: (px) => {
        lam = xToL(px);
        moveHandle(lHandle, lToX(lam), 342);
        ctx.sfx.pop();
        render();
      },
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function gaeCurves(l) {
      const bias2 = 1.45 * Math.pow(1 - l, 2.1);
      const vari = 0.25 + 1.65 * Math.pow(l, 3.2);
      return { bias2, vari, rmse: Math.sqrt(bias2 + vari) };
    }

    function render() {
      const bPts = [];
      const vPts = [];
      const tPts = [];
      for (let i = 0; i <= 50; i++) {
        const l = i / 50;
        const { bias2, vari, rmse } = gaeCurves(l);
        bPts.push([ax.toSvgX(l), ax.toSvgY(clamp(bias2, 0, 2.5))]);
        vPts.push([ax.toSvgX(l), ax.toSvgY(clamp(vari, 0, 2.5))]);
        tPts.push([ax.toSvgX(l), ax.toSvgY(clamp(rmse, 0, 2.5))]);
      }
      biasPath.setAttribute("d", pathFromPoints(bPts));
      varPath.setAttribute("d", pathFromPoints(vPts));
      totalPath.setAttribute("d", pathFromPoints(tPts));
      const mx = ax.toSvgX(lam);
      marker.setAttribute("x1", fmt(mx, 1));
      marker.setAttribute("x2", fmt(mx, 1));
      lamTxt.textContent = `λ = ${fmt(lam, 2)}`;

      const cur = gaeCurves(lam);
      addReadout(ctx, [
        ["GAE λ", fmt(lam, 2)],
        ["Critic Bias²", fmt(cur.bias2, 3), "var(--rl-svg-blue)"],
        ["MC Variance", fmt(cur.vari, 3), "var(--rl-svg-amber)"],
        ["Total RMSE", fmt(cur.rmse, 3), "var(--rl-svg-mint)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0", label: "λ=0 (TD0)" },
          { value: "0.7", label: "λ=0.70 (Sweet Spot)" },
          { value: "1", label: "λ=1.0 (MC)" },
        ],
        "0.92",
        (v) => {
          lam = Number(v);
          moveHandle(lHandle, lToX(lam), 342);
          ctx.sfx.chime();
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🎯 Jump to Sweet Spot", () => {
        lam = 0.7;
        moveHandle(lHandle, lToX(lam), 342);
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const cur = gaeCurves(lam);
      buddy.update({ x: ax.toSvgX(lam), y: ax.toSvgY(clamp(cur.rmse, 0.2, 2.3)), t, mood: cur.rmse < 1.0 ? "celebrate" : "idle", scale: 0.9 });
    });
  }

  // 5.5: Soft Actor-Critic (SAC) Max-Entropy RL
  function mountSacMaxEntropy(ctx) {
    const { clamp, fmt, addReadout, moveHandle, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Soft Actor-Critic maximum entropy two-goal policy", "0 0 640 400");
    ctx.stage.append(svg);

    let alphaTemp = 0.6;
    const qVals = [4.0, 3.8]; // Left Trophy (+4.0) vs Right Trophy (+3.8)
    let leftCount = 0;
    let rightCount = 0;

    ctx.shape(svg, "rect", { x: 24, y: 30, width: 592, height: 268, rx: 22, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 148, y: 74, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "⬅️ Left Goal (Q = 4.0)" });
    ctx.shape(svg, "text", { x: 492, y: 74, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--rl-svg-amber)", text: "Right Goal (Q = 3.8) ➡️" });

    ctx.shape(svg, "rect", { x: 68, y: 104, width: 160, height: 112, rx: 18, fill: "var(--surface-low)", stroke: "#0284c7", "stroke-width": 2.5 });
    ctx.shape(svg, "rect", { x: 412, y: 104, width: 160, height: 112, rx: 18, fill: "var(--surface-low)", stroke: "#d97706", "stroke-width": 2.5 });
    const barL = ctx.shape(svg, "rect", { x: 98, y: 168, width: 100, height: 28, rx: 8, fill: "#0284c7" });
    const barR = ctx.shape(svg, "rect", { x: 442, y: 168, width: 100, height: 28, rx: 8, fill: "#d97706" });
    const pctL = ctx.shape(svg, "text", { x: 148, y: 146, "text-anchor": "middle", "font-size": 20, "font-weight": 900, text: "50%" });
    const pctR = ctx.shape(svg, "text", { x: 492, y: 146, "text-anchor": "middle", "font-size": 20, "font-weight": 900, text: "50%" });

    ctx.shape(svg, "rect", { x: 64, y: 314, width: 512, height: 56, rx: 16, fill: "var(--rl-svg-panel)", stroke: "var(--line)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: 210, y1: 342, x2: 520, y2: 342, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
    const tempTxt = ctx.shape(svg, "text", { x: 132, y: 346, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Temp α = 0.60" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const tToX = (a) => 210 + clamp((a - 0.04) / 1.96, 0, 1) * 310;
    const xToT = (px) => Math.round(clamp(0.04 + ((px - 210) / 310) * 1.96, 0.04, 2.0) * 20) / 20;

    const tHandle = ctx.handle(handlesLayer, tToX(alphaTemp), 342, {
      r: 12,
      hitR: 25,
      color: "#ec4899",
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag SAC entropy temperature alpha" },
      onDrag: (px) => {
        alphaTemp = xToT(px);
        moveHandle(tHandle, tToX(alphaTemp), 342);
        ctx.sfx.pop();
        render();
      },
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let visX = 320;
    let targetX = 320;

    function softPolicy() {
      const a = Math.max(0.04, alphaTemp);
      const m = Math.max(qVals[0], qVals[1]);
      const e0 = Math.exp(clamp((qVals[0] - m) / a, -20, 20));
      const e1 = Math.exp(clamp((qVals[1] - m) / a, -20, 20));
      const p0 = e0 / (e0 + e1);
      const p1 = 1 - p0;
      const ent = -(p0 * Math.log(Math.max(1e-9, p0)) + p1 * Math.log(Math.max(1e-9, p1)));
      return { p0, p1, ent };
    }

    function sampleMove() {
      const { p0 } = softPolicy();
      const goLeft = Math.random() < p0;
      if (goLeft) {
        leftCount++;
        targetX = 148;
      } else {
        rightCount++;
        targetX = 492;
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      const { p0, p1, ent } = softPolicy();
      pctL.textContent = `${Math.round(p0 * 100)}%`;
      pctR.textContent = `${Math.round(p1 * 100)}%`;
      barL.setAttribute("width", String(Math.max(6, Math.round(100 * p0))));
      barR.setAttribute("width", String(Math.max(6, Math.round(100 * p1))));
      tempTxt.textContent = `Temp α = ${fmt(alphaTemp, 2)}`;
      addReadout(ctx, [
        ["Entropy Temp α", fmt(alphaTemp, 2)],
        ["Policy π(L | R)", `${Math.round(p0 * 100)}% / ${Math.round(p1 * 100)}%`],
        ["Entropy H(π)", `${fmt(ent, 3)} nats`, "var(--rl-svg-pink)"],
        ["Sampled (L / R)", `${leftCount} / ${rightCount}`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🎲 Sample Move", sampleMove, { primary: true }),
      ctx.btn("❄️ Greedy (α=0.04)", () => {
        alphaTemp = 0.04;
        moveHandle(tHandle, tToX(alphaTemp), 342);
        render();
      }),
      ctx.btn("🔥 Curious (α=1.20)", () => {
        alphaTemp = 1.2;
        moveHandle(tHandle, tToX(alphaTemp), 342);
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      visX += (targetX - visX) * 7 * dt;
      buddy.update({ x: visX, y: 248, t, mood: alphaTemp > 0.4 ? "explore" : "happy" });
    });
  }

  // 5.6: TD3 Twin Critics & Target Smoothing
  function mountTd3TwinCritics(ctx) {
    const { clamp, fmt, addReadout, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("TD3 clipped double Q twin critics vs single critic", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "td3"; // td3 = min(Q1,Q2) | single = Q1 only
    let steps = 0;
    let estHist = [[0, 0]];
    const trueVal = 5.0;
    let q1 = 5.0;
    let q2 = 5.0;

    const ax = axes(ctx, svg, { x: 64, y: 46, w: 540, h: 258 }, { x: [0, 50], y: [0, 12] }, { xLabel: "Updates", yLabel: "Target Q" });
    const trueLine = ctx.shape(svg, "line", { x1: ax.toSvgX(0), y1: ax.toSvgY(trueVal), x2: ax.toSvgX(50), y2: ax.toSvgY(trueVal), stroke: "#16a34a", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
    const estPath = ctx.shape(svg, "path", { fill: "none", stroke: "#0284c7", "stroke-width": 3.5 });
    ctx.shape(svg, "text", { x: 190, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "--- True Value Q* = 5.0" });
    ctx.shape(svg, "text", { x: 455, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-blue)", text: "─── Estimated Value" });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function resetTd3() {
      steps = 0;
      q1 = 5.0;
      q2 = 5.0;
      estHist = [[0, 5.0]];
      render();
    }

    function stepTd3(n) {
      for (let i = 0; i < n; i++) {
        if (steps >= 50) break;
        steps++;
        const noise1 = (Math.random() - 0.5) * 2.4;
        const noise2 = (Math.random() - 0.5) * 2.4;
        const sample1 = trueVal + Math.max(0, noise1) * 0.8 + noise1 * 0.3;
        const sample2 = trueVal + Math.max(0, noise2) * 0.8 + noise2 * 0.3;
        if (mode === "single") {
          q1 += 0.25 * (Math.max(sample1, sample2) - q1);
          estHist.push([steps, q1]);
        } else {
          q1 += 0.25 * (Math.min(sample1, sample2) - q1);
          q2 += 0.25 * (Math.min(sample1, sample2) - q2);
          estHist.push([steps, Math.min(q1, q2)]);
        }
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      estPath.setAttribute("stroke", mode === "td3" ? "#0284c7" : "#ef4444");
      estPath.setAttribute("d", pathFromPoints(estHist.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(clamp(y, 0, 12))])));
      const cur = estHist[estHist.length - 1][1];
      addReadout(ctx, [
        ["Critic Rule", mode === "td3" ? "👯 TD3 min(Q₁, Q₂)" : "☝️ Single max Q"],
        ["True Q*", fmt(trueVal, 2), "var(--rl-svg-mint)"],
        ["Estimated Q", fmt(cur, 2), cur > 6.2 ? "var(--rl-svg-coral)" : "var(--rl-svg-blue)"],
        ["Bias", fmt(cur - trueVal, 2)],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "td3", label: "👯 Twin Clipped min(Q₁,Q₂)" },
          { value: "single", label: "☝️ Single Critic" },
        ],
        mode,
        (v) => {
          mode = v;
          resetTd3();
          stepTd3(25);
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ +15 Updates", () => stepTd3(15), { primary: true }),
      ctx.btn("↺ Reset", resetTd3),
    ]);

    stepTd3(25);
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 96, y: 344, t, mood: mode === "td3" ? "happy" : "oops" });
    });
  }

  // 5.7: Distributional RL: C51 Atoms
  function mountDistributionalC51(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Distributional RL C51 return probability atoms", "0 0 640 400");
    ctx.stage.append(svg);

    let pathChoice = "risky"; // risky (50% -2, 50% +10 -> mean +4) vs safe (100% +4 -> mean +4)
    let showDist = true;
    const atomsX = [-4, -2, 0, 2, 4, 6, 8, 10, 12];

    ctx.shape(svg, "rect", { x: 24, y: 34, width: 592, height: 294, rx: 22, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 64, "text-anchor": "middle", "font-size": 14, "font-weight": 800, text: "Return Distribution Z(s,a) vs Mean-Only E[Z]" });
    ctx.shape(svg, "line", { x1: 66, y1: 266, x2: 574, y2: 266, stroke: "var(--line-strong)", "stroke-width": 3 });

    const bars = atomsX.map((val, idx) => {
      const x = 96 + idx * 56;
      const rect = ctx.shape(svg, "rect", { x: x - 16, y: 120, width: 32, height: 144, rx: 6, fill: "#0284c7" });
      ctx.shape(svg, "text", { x, y: 288, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: String(val) });
      return rect;
    });
    const meanLine = ctx.shape(svg, "line", { x1: 320, y1: 92, x2: 320, y2: 274, stroke: "#d97706", "stroke-width": 3.5, "stroke-dasharray": "6 4" });
    const meanTxt = ctx.shape(svg, "text", { x: 320, y: 84, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--rl-svg-amber)", text: "Mean E[Z] = +4.0" });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function probsForChoice() {
      if (!showDist) {
        return atomsX.map((v) => (v === 4 ? 1.0 : 0.0));
      }
      if (pathChoice === "safe") {
        return atomsX.map((v) => (v === 4 ? 0.72 : v === 2 || v === 6 ? 0.14 : 0));
      }
      // Bimodal risky: 50% near -2, 50% near +10 -> same mean +4!
      return atomsX.map((v) => (v === -2 ? 0.42 : v === 0 || v === -4 ? 0.04 : v === 10 ? 0.42 : v === 8 || v === 12 ? 0.04 : 0));
    }

    function render() {
      const p = probsForChoice();
      bars.forEach((b, i) => {
        const h = Math.max(4, Math.round(p[i] * 160));
        b.setAttribute("y", String(266 - h));
        b.setAttribute("height", String(h));
        b.setAttribute("fill", pathChoice === "risky" && showDist ? "#7c3aed" : "#0284c7");
      });
      // Mean is at atom 4 (index 4 -> x = 96 + 4*56 = 320)
      meanLine.setAttribute("x1", "320");
      meanLine.setAttribute("x2", "320");
      meanTxt.textContent = showDist ? "Mean E[Z] = +4.0 (Same Mean!)" : "Scalar Q = +4.0 (Hides Risk!)";
      addReadout(ctx, [
        ["Route", pathChoice === "safe" ? "🛡️ Steady (+4)" : "🎢 High-Variance (−2 / +10)"],
        ["Expected Return", "+4.00"],
        ["Std Dev σ(Z)", showDist ? (pathChoice === "risky" ? "6.00 (Risky!)" : "1.06 (Safe)") : "Hidden (Mean-Only)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "risky", label: "🎢 Risky (−2 / +10)" },
          { value: "safe", label: "🛡️ Steady (+4)" },
        ],
        pathChoice,
        (v) => {
          pathChoice = v;
          ctx.sfx.pop();
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("📊 Toggle Atoms vs Mean-Only", () => {
        showDist = !showDist;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 96, y: 354, t, mood: pathChoice === "safe" ? "happy" : "explore" });
    });
  }

  // 5.8: MuZero Latent Dynamics Tree
  function mountMuZeroTree(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow, svgBtn } = L();
    const svg = ctx.svg("MuZero latent dynamics search tree", "0 0 640 400");
    ctx.stage.append(svg);

    let depth = 1;
    let simCount = 1;
    let selectedIdx = 1;
    ctx.shape(svg, "rect", { x: 24, y: 28, width: 592, height: 300, rx: 22, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 48, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--rl-svg-muted)", text: "Tap any latent node to expand & simulate branch" });

    const treeNodes = [
      { id: "s0", label: "s⁰ = h(o)", x: 320, y: 92, r: 0, v: 3.2, p: 1.0, n: 1, d: 0, parent: null },
      { id: "s1a", label: "s¹_L (+1)", x: 180, y: 184, r: 1, v: 4.5, p: 0.65, n: 1, d: 1, parent: 0 },
      { id: "s1b", label: "s¹_R (0)", x: 460, y: 184, r: 0, v: 1.8, p: 0.35, n: 0, d: 1, parent: 0 },
      { id: "s2a", label: "s²_LL (+5)", x: 106, y: 280, r: 5, v: 6.8, p: 0.72, n: 0, d: 2, parent: 1 },
      { id: "s2b", label: "s²_LR (+1)", x: 254, y: 280, r: 1, v: 3.1, p: 0.28, n: 0, d: 2, parent: 1 },
      { id: "s2c", label: "s²_RL (−1)", x: 386, y: 280, r: -1, v: 0.9, p: 0.30, n: 0, d: 2, parent: 2 },
      { id: "s2d", label: "s²_RR (+2)", x: 534, y: 280, r: 2, v: 2.6, p: 0.70, n: 0, d: 2, parent: 2 },
    ];

    const edgeEls = treeNodes.map((n) => {
      if (n.parent == null) return null;
      const par = treeNodes[n.parent];
      return ctx.shape(svg, "line", { x1: par.x, y1: par.y, x2: n.x, y2: n.y, stroke: "#0369a1", "stroke-width": 3, opacity: 0.25 });
    });

    const nodeEls = treeNodes.map((n, idx) => {
      const g = svgBtn(ctx, svg, `Select latent node ${n.label}`, () => selectNode(idx));
      const rect = ctx.shape(g, "rect", { x: n.x - 56, y: n.y - 25, width: 112, height: 50, rx: 14, fill: "var(--surface-low)", stroke: idx === 0 ? "#15803d" : "#0369a1", "stroke-width": 2.5 });
      ctx.shape(g, "text", { x: n.x, y: n.y - 5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: n.label });
      const subTxt = ctx.shape(g, "text", { x: n.x, y: n.y + 14, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--rl-svg-mint)", text: `v=${fmt(n.v, 1)} n=${n.n}` });
      return { g, rect, subTxt };
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function selectNode(idx) {
      selectedIdx = idx;
      const node = treeNodes[idx];
      if (node.d > depth) depth = node.d;
      simCount++;
      let cur = idx;
      while (cur != null) {
        treeNodes[cur].n++;
        cur = treeNodes[cur].parent;
      }
      ctx.sfx.chime();
      ctx.status(`Selected ${node.label}: prior p=${fmt(node.p, 2)}, r=${node.r >= 0 ? "+" + node.r : node.r}, v=${fmt(node.v, 1)}`);
      render();
    }

    function render() {
      const activeChain = new Set();
      let cur = selectedIdx;
      while (cur != null) {
        activeChain.add(cur);
        cur = treeNodes[cur].parent;
      }
      treeNodes.forEach((n, i) => {
        const vis = n.d <= depth || activeChain.has(i);
        const isSel = activeChain.has(i);
        nodeEls[i].g.setAttribute("opacity", vis ? "1" : "0.28");
        nodeEls[i].rect.setAttribute("stroke", i === selectedIdx ? "#d97706" : isSel ? "#15803d" : "#0369a1");
        nodeEls[i].rect.setAttribute("stroke-width", i === selectedIdx ? "3.5" : "2.5");
        nodeEls[i].subTxt.textContent = `v=${fmt(n.v, 1)} · n=${n.n}`;
        if (edgeEls[i]) {
          edgeEls[i].setAttribute("opacity", vis ? "0.95" : "0.18");
          edgeEls[i].setAttribute("stroke", isSel ? "#15803d" : "#0369a1");
        }
      });
      const sel = treeNodes[selectedIdx];
      const bestVal = sel.r + sel.v;
      addReadout(ctx, [
        ["Selected Node", `${sel.label} (depth ${sel.d})`],
        ["MCTS Visits", `${sel.n} / ${simCount} sims`],
        ["Prior / Value", `p=${fmt(sel.p, 2)} · v=${fmt(sel.v, 1)}`],
        ["Path Return", fmt(bestVal, 2), "var(--rl-svg-mint)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🌱 Expand Latent Tree", () => {
        depth = Math.min(2, depth + 1);
        selectedIdx = depth === 2 ? 3 : 1;
        simCount += 8;
        treeNodes[0].n += 8;
        treeNodes[1].n += 5;
        if (depth === 2) treeNodes[3].n += 4;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("↺ Collapse Root", () => {
        depth = 0;
        selectedIdx = 0;
        simCount = 1;
        treeNodes.forEach((n, i) => { n.n = i === 0 ? 1 : 0; });
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const target = treeNodes[selectedIdx] || treeNodes[0];
      buddy.update({ x: target.x + 68, y: target.y, t, mood: target.v >= 4 ? "celebrate" : "explore", scale: 0.9 });
    });
  }

  S.registerUnit("rl", "u5-policy-gradient-deep-rl", [
    {
      id: "actor-critic",
      tier: "ms",
      icon: "🌸",
      title: "Actor-Critic Policy Petals",
      prompt: "Drag the Wind handle! Watch Actor petals steer smoothly while Critic estimates value.",
      speech: {
        en: "Drag the wind handle and watch the Actor petals and Critic heatmap adapt together.",
        fr: "Fais glisser le vent et observe les pétales de l’Acteur s’adapter avec le Critique.",
        zh: "拖动风力滑块，观察演员策略花瓣和评论家价值热图如何协同调整。",
        yue: "拖動風力手掣，觀察演員策略花瓣同評論家價值熱圖點樣一齊調整。",
      },
      biggerIdea: {
        summary: "The Actor updates action probabilities directly in policy space while the Critic supplies a low-variance TD advantage baseline.",
        formula: "∇J(θ) = E[ ∇log π_θ(a|s) (r + γ V(s′) − V(s)) ]",
        note: "An entropy bonus keeps the petals from collapsing prematurely when wind pushes the agent sideways.",
      },
      mount: (ctx) => mountActorCritic(L().wrapCtx(ctx)),
    },
    {
      id: "ppo-clip",
      tier: "ms",
      icon: "🛡️",
      title: "Safe Steps: PPO Trust Region",
      prompt: "Compare Unclipped Policy Gradient against PPO Clip (ε = 0.2) on hover control!",
      speech: {
        en: "Compare unstable unclipped policy steps with safe PPO clipping inside the trust region.",
        fr: "Compare les grands sauts instables sans découpage avec la zone de confiance PPO.",
        zh: "对比没有裁剪的不稳定策略梯度，和把更新步幅锁在信赖域里的 PPO 算法。",
        yue: "對比冇裁剪嘅唔穩定策略梯度，同埋將更新步幅鎖喺信賴域入面嘅 PPO 算法。",
      },
      biggerIdea: {
        summary: "PPO caps the probability ratio r_t(θ) inside [1−ε, 1+ε] so one lucky batch can never wreck the policy.",
        formula: "L^CLIP(θ) = E[ min(r_t Â_t, clip(r_t, 1−ε, 1+ε) Â_t) ]",
        note: "Notice how Unclipped PG spikes KL divergence while PPO tracks the moving hover pad smoothly.",
      },
      mount: (ctx) => mountPpoClip(L().wrapCtx(ctx)),
    },
    {
      id: "policy-gradient-reinforce",
      tier: "ms",
      icon: "📉",
      title: "REINFORCE & Baseline Variance",
      prompt: "Toggle subtracting baseline b(s) when all rewards are shifted by +20!",
      speech: {
        en: "See how subtracting an average baseline slashes policy gradient variance without changing the true gradient.",
        fr: "Vois comment soustraire une ligne de base réduit la variance du gradient sans biaiser l’espérance.",
        zh: "对比不减基线和减去基线后的策略梯度方差，看看为什么加基线能让学习又快又稳！",
        yue: "對比唔減基線同減去基線後嘅策略梯度方差，睇下點解加基線令學習又快又穩！",
      },
      biggerIdea: {
        summary: "Because E[∇log π(a|s) b(s)] = 0, subtracting any state-dependent baseline b(s) leaves the expected gradient unbiased while dramatically lowering variance.",
        formula: "∇J(θ) = E[ ∇log π_θ(a|s) (G_t − b(s)) ]",
        note: "When all rewards are positive (+22 vs +30), raw REINFORCE tries to boost both actions; subtracting +26 cleanly separates them.",
      },
      mount: (ctx) => mountReinforceBaseline(L().wrapCtx(ctx)),
    },
    {
      id: "gae-bias-variance",
      tier: "ms",
      icon: "🎚️",
      title: "Generalized Advantage (GAE)",
      prompt: "Drag λ_GAE from 0 to 1 to balance Critic bias against Monte Carlo variance!",
      speech: {
        en: "Slide GAE lambda to find the sweet spot between biased 1-step TD and noisy full returns.",
        fr: "Glisse lambda GAE pour trouver l’équilibre entre biais TD et variance Monte-Carlo.",
        zh: "拖动广义优势估计参数 λ，在评论家偏差和蒙特卡洛方差之间找到最佳平衡点！",
        yue: "拖動廣義優勢估計參數 λ，喺評論家偏差同蒙特卡洛方差之間搵到最佳平衡點！",
      },
      biggerIdea: {
        summary: "GAE takes an exponentially weighted average of all n-step advantage estimators using decay γλ.",
        formula: "Â_t^{GAE(γ,λ)} = ∑_{l=0}^∞ (γλ)^l δ_{t+l}^V",
        note: "λ=0 relies completely on Critic V(s); λ=1 sums noisy raw rewards; λ≈0.7–0.95 wins in practice.",
      },
      mount: (ctx) => mountGaeBiasVariance(L().wrapCtx(ctx)),
    },
    {
      id: "sac-max-entropy-rl",
      tier: "ms",
      icon: "🌡️",
      title: "Soft Actor-Critic Max-Entropy",
      prompt: "Drag temperature α to watch SAC split probability smoothly across two nearly equal goals!",
      speech: {
        en: "Adjust entropy temperature alpha to keep your policy playful and multi-modal instead of collapsing.",
        fr: "Ajuste la température d’entropie alpha pour garder une politique diverse et robuste.",
        zh: "调节熵正则温度系数 α，看看 Soft Actor-Critic 怎样同时保留两条好路径！",
        yue: "調節熵正則溫度系數 α，睇下 Soft Actor-Critic 點樣同時保留兩條好路徑！",
      },
      biggerIdea: {
        summary: "Max-Entropy RL maximizes expected reward plus α times policy entropy H(π), yielding Boltzmann policies π*(a|s) ∝ exp(Q*(s,a)/α).",
        formula: "J(π) = ∑_t E[ r(s_t, a_t) + α H(π(·|s_t)) ]",
        note: "Higher entropy preserves backup routes when one corridor suddenly becomes blocked.",
      },
      mount: (ctx) => mountSacMaxEntropy(L().wrapCtx(ctx)),
    },
    {
      id: "ddpg-td3-twin-critics",
      tier: "ms",
      icon: "👯",
      title: "TD3 Twin Critics & Smoothing",
      prompt: "Toggle Single Critic vs Clipped Double-Q min(Q₁, Q₂) to stop value overestimation!",
      speech: {
        en: "Compare single-critic overestimation against TD3's clipped twin critics taking the minimum.",
        fr: "Compare la surestimation d’un seul critique avec la double critique bornée de TD3.",
        zh: "对比单评论家的乐观高估和 TD3 双评论家取最小值抑制过高估计的效果！",
        yue: "對比單評論家嘅樂觀高估同 TD3 雙評論家取最小值抑制過高估計嘅效果！",
      },
      biggerIdea: {
        summary: "In actor-critic control, noisy Q peaks bias the actor upward. TD3 trains two independent critics and bootstraps from min(Q₁, Q₂).",
        formula: "y = r + γ min_{i=1,2} Q_{θ′_i}(s′, π_{φ′}(s′) + ε)",
        note: "Combining twin critics with target policy smoothing makes continuous control rock-solid.",
      },
      mount: (ctx) => mountTd3TwinCritics(L().wrapCtx(ctx)),
    },
    {
      id: "distributional-c51-atoms",
      tier: "ms",
      icon: "📊",
      title: "Distributional RL: C51 Atoms",
      prompt: "Toggle Risky vs Steady routes — both have mean +4, but C51 atoms expose the bimodal risk!",
      speech: {
        en: "Compare full return distributions against mean-only Q values when two choices share the exact same average.",
        fr: "Compare la distribution complète des retours avec la seule moyenne quand deux routes ont la même espérance.",
        zh: "对比两条平均值都是 +4 的路线，看看分布式强化学习 C51 怎样一眼识破风险！",
        yue: "對比兩條平均值都係 +4 嘅路線，睇下分佈式強化學習 C51 點樣一眼睇穿風險！",
      },
      biggerIdea: {
        summary: "Instead of collapsing future returns into one scalar E[Z], C51 predicts a discrete probability distribution over 51 support atoms z_i.",
        formula: "Z(s,a) = ∑_i p_i(s,a) δ_{z_i},   T_D Z = R + γ Z′",
        note: "Rich distributional targets give deep neural networks far stronger representation signals.",
      },
      mount: (ctx) => mountDistributionalC51(L().wrapCtx(ctx)),
    },
    {
      id: "muzero-latent-tree",
      tier: "ms",
      icon: "🌳",
      title: "MuZero Latent Dynamics Tree",
      prompt: "Expand the learned latent tree (h, g, f) to plan rewards & values without a simulator!",
      speech: {
        en: "Step through MuZero's learned latent search tree predicting future rewards and values in imagination.",
        fr: "Développe l’arbre latent de MuZero qui prédit récompenses et valeurs sans simulateur exact.",
        zh: "一步步展开 MuZero 的隐空间搜索树，在不依赖环境规则的情况下规划未来步！",
        yue: "一步步展開 MuZero 嘅隱空間搜索樹，喺唔靠環境規則嘅情況下規劃未來！",
      },
      biggerIdea: {
        summary: "MuZero encodes observations via s⁰=h(o), predicts next latent states & rewards via (s^k, r^k)=g(s^{k−1}, a^k), and evaluates value/policy via f(s^k).",
        formula: "s^k, r^k = g(s^{k−1}, a^k);   p^k, v^k = f(s^k)",
        note: "By never reconstructing raw pixels, MuZero focuses capacity purely on reward-relevant planning.",
      },
      mount: (ctx) => mountMuZeroTree(L().wrapCtx(ctx)),
    },
  ]);
})();
