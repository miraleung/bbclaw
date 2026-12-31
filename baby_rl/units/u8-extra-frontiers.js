/* Unit 8 (Extra Material across 3-6..PhD): Case Studies & Challenge Labs — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const R = window.RLEngine;
  const C = window.RLCharacters;
  const L = () => window.RLBuddyLab;
  const { TILES } = R;

  // 8.1: AlphaGo MCTS & PUCT Search (UG, Extra)
  function mountAlphaGoMcts(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("AlphaGo Monte Carlo Tree Search and PUCT score", "0 0 640 400");
    ctx.stage.append(svg);

    let cPuct = 1.5;
    let sims = 0;
    const moves = [
      { label: "Move A (Star Point)", p: 0.55, trueWin: 0.72, n: 0, w: 0, x: 140 },
      { label: "Move B (Edge)", p: 0.30, trueWin: 0.44, n: 0, w: 0, x: 320 },
      { label: "Move C (Trap)", p: 0.15, trueWin: 0.28, n: 0, w: 0, x: 500 },
    ];

    ctx.shape(svg, "rect", { x: 24, y: 28, width: 592, height: 344, rx: 22, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 240, y: 48, width: 160, height: 48, rx: 14, fill: "var(--surface-low)", stroke: "#0284c7", "stroke-width": 2.5 });
    const rootTxt = ctx.shape(svg, "text", { x: 320, y: 76, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: "Board Root (N=0)" });

    const cards = moves.map((m) => {
      ctx.shape(svg, "line", { x1: 320, y1: 96, x2: m.x, y2: 158, stroke: "var(--line-strong)", "stroke-width": 2.5 });
      const box = ctx.shape(svg, "rect", { x: m.x - 76, y: 158, width: 152, height: 148, rx: 18, fill: "var(--surface-low)", stroke: "#0284c7", "stroke-width": 2.5 });
      ctx.shape(svg, "text", { x: m.x, y: 184, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: m.label });
      const qTxt = ctx.shape(svg, "text", { x: m.x, y: 214, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--rl-svg-mint)", text: "Q = 0.00" });
      const nTxt = ctx.shape(svg, "text", { x: m.x, y: 238, "text-anchor": "middle", "font-size": 12, "font-weight": 700, text: "N=0 | P=" + m.p });
      const puctTxt = ctx.shape(svg, "text", { x: m.x, y: 266, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rl-svg-amber)", text: "PUCT = —" });
      return { box, qTxt, nTxt, puctTxt };
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let lastPick = 0;

    function puct(m) {
      const q = m.n > 0 ? m.w / m.n : 0.5;
      const u = cPuct * m.p * (Math.sqrt(Math.max(1, sims)) / (1 + m.n));
      return q + u;
    }

    function runSims(k) {
      for (let i = 0; i < k; i++) {
        let best = 0;
        let bestS = -1;
        for (let a = 0; a < 3; a++) {
          const s = puct(moves[a]);
          if (s > bestS) {
            bestS = s;
            best = a;
          }
        }
        lastPick = best;
        sims++;
        moves[best].n++;
        moves[best].w += Math.random() < moves[best].trueWin ? 1 : 0;
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      rootTxt.textContent = `Board Root (N=${sims})`;
      moves.forEach((m, i) => {
        const q = m.n > 0 ? m.w / m.n : 0;
        cards[i].qTxt.textContent = `Q = ${fmt(q, 2)}`;
        cards[i].nTxt.textContent = `N=${m.n} | P=${m.p}`;
        cards[i].puctTxt.textContent = `PUCT = ${fmt(puct(m), 2)}`;
        cards[i].box.setAttribute("stroke", i === lastPick ? "#16a34a" : "#0284c7");
      });
      addReadout(ctx, [
        ["Exploration c_puct", fmt(cPuct, 1)],
        ["MCTS Rollouts", sims],
        ["Most Visited", moves.reduce((a, b) => (b.n > a.n ? b : a)).label],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "0.5", label: "c = 0.5 (Exploit)" },
          { value: "1.5", label: "c = 1.5 (Balanced)" },
          { value: "3.0", label: "c = 3.0 (Wide)" },
        ],
        "1.5",
        (v) => {
          cPuct = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚫ +1 Rollout", () => runSims(1), { primary: true }),
      ctx.btn("⚡ +30 Rollouts", () => runSims(30)),
      ctx.btn("↺ Reset Tree", () => {
        sims = 0;
        moves.forEach((m) => {
          m.n = 0;
          m.w = 0;
        });
        ctx.sfx.pop();
        render();
      }),
    ]);

    runSims(10);
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: moves[lastPick].x, y: 336, t, mood: "explore" });
    });
  }

  // 8.2: Sparse Atari Key-Door Shaping (HS, Extra)
  function mountAtariSparseShaping(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("Sparse Montezuma key and door subgoal shaping", "0 0 640 400");
    ctx.stage.append(svg);

    function makeEnv(useShaping) {
      const tiles = new Array(25).fill(TILES.EMPTY);
      tiles[7] = TILES.WALL;
      tiles[12] = TILES.WALL;
      tiles[17] = TILES.WALL;
      tiles[4] = TILES.SWITCH; // Key!
      tiles[19] = TILES.DOOR;
      tiles[24] = TILES.GOAL;
      return new R.GridEnv({
        cols: 5,
        rows: 5,
        tiles,
        start: 0,
        goal: 24,
        taskType: "switch-gate",
        treatReward: useShaping ? 5 : 0,
        goalReward: 15,
        potentialShaping: useShaping,
      });
    }

    let shaping = true;
    let env = makeEnv(shaping);
    let td = new R.TabularTD(env, { rng: R.mulberry32(601), maxSteps: 45 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let wins = 0;

    function trainBurst() {
      const res = td.trainEpisodes(80);
      wins += res.wins;
      ctx.sfx[res.wins > 0 ? "win" : "boing"]();
      render();
    }

    function render() {
      const [, phase] = env.decode(td.state);
      const values = td.cellValues(phase);
      const policy = new Uint8Array(25);
      for (let i = 0; i < 25; i++) policy[i] = td.bestAction(env.encode(i, phase));
      board.render(env, { viewMode: "arrows", values, policy, phase });
      addReadout(ctx, [
        ["Reward Mode", shaping ? "🗝️ Key Subgoal Shaping" : "🕳️ Sparse Final Only"],
        ["Episodes", td.episodes],
        ["Room Escapes", wins, wins > 0 ? "var(--rl-svg-mint)" : "var(--rl-svg-coral)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "shape", label: "🗝️ Key Subgoal (+5)" },
          { value: "sparse", label: "🕳️ Sparse Only (0)" },
        ],
        "shape",
        (v) => {
          shaping = v === "shape";
          env = makeEnv(shaping);
          td = new R.TabularTD(env, { rng: R.mulberry32(601), maxSteps: 45 });
          wins = 0;
          ctx.sfx.pop();
          render();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⚡ Train +80 Ep", trainBurst, { primary: true }),
      ctx.btn("↺ Reset", () => {
        env = makeEnv(shaping);
        td = new R.TabularTD(env, { rng: R.mulberry32(601), maxSteps: 45 });
        wins = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    trainBurst();
    rafLoop(ctx, (_dt, t) => {
      const p = board.cellCenter(env.decode(td.state)[0]);
      buddy.update({ x: p.x, y: p.y, t, mood: wins > 0 ? "celebrate" : "explore" });
    });
  }

  // 8.3: Quadrotor Drone Sim-to-Real Wind (MS, Extra)
  function mountDroneSim2Real(ctx) {
    const { clamp, fmt, addReadout, moveHandle, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Quadrotor drone sim-to-real wind gust recovery", "0 0 640 400");
    ctx.stage.append(svg);

    let trainRange = 0.6;
    let windGust = 0.0;
    let droneX = 0;
    let droneV = 0;
    let survival = "—";

    ctx.shape(svg, "rect", { x: 24, y: 28, width: 592, height: 274, rx: 22, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 268, y: 128, width: 104, height: 64, rx: 14, fill: "rgba(22,163,74,0.12)", stroke: "#16a34a", "stroke-width": 2, "stroke-dasharray": "5 4" });
    ctx.shape(svg, "text", { x: 320, y: 214, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "Safe Hover Target Zone" });

    ctx.shape(svg, "rect", { x: 64, y: 316, width: 512, height: 54, rx: 16, fill: "var(--rl-svg-panel)", stroke: "var(--line)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: 220, y1: 343, x2: 520, y2: 343, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
    const rTxt = ctx.shape(svg, "text", { x: 140, y: 347, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Sim Wind ±0.6" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const rToX = (r) => 220 + clamp(r / 1.2, 0, 1) * 300;
    const xToR = (px) => Math.round(clamp(((px - 220) / 300) * 1.2, 0.0, 1.2) * 10) / 10;

    const rHandle = ctx.handle(handlesLayer, rToX(trainRange), 343, {
      r: 12,
      hitR: 25,
      color: "#0284c7",
      label: "💨",
      pulse: true,
      attrs: { "aria-label": "Drag sim wind randomization range" },
      onDrag: (px) => {
        trainRange = xToR(px);
        moveHandle(rHandle, rToX(trainRange), 343);
        updateReadout();
      },
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function testGusts() {
      // Higher trainRange increases controller integral gain to reject real wind gusts
      let ok = 0;
      const kp = 1.6 + trainRange * 2.4;
      for (let g = 0; g < 20; g++) {
        const gust = (g / 19 - 0.5) * 2.0;
        const steadyErr = Math.abs(gust) / kp;
        if (steadyErr < 0.36) ok++;
      }
      const pct = Math.round((ok / 20) * 100);
      survival = `${pct}%`;
      windGust = 0.85;
      ctx.sfx[pct >= 80 ? "win" : "boing"]();
      updateReadout();
    }

    function updateReadout() {
      rTxt.textContent = `Sim Wind ±${fmt(trainRange, 1)}`;
      addReadout(ctx, [
        ["Sim Randomization", `±${fmt(trainRange, 1)} m/s²`],
        ["Real Gust Survival", survival, survival === "100%" || parseInt(survival, 10) >= 80 ? "var(--rl-svg-mint)" : "var(--rl-svg-coral)"],
        ["Lateral Drift", `${fmt(droneX, 2)} m`],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🌪️ Test Real Gusts", testGusts, { primary: true }),
      ctx.btn("🎲 Wide Sim (±1.2)", () => {
        trainRange = 1.2;
        moveHandle(rHandle, rToX(trainRange), 343);
        testGusts();
      }),
    ]);

    testGusts();
    rafLoop(ctx, (dt, t) => {
      windGust *= Math.pow(0.4, dt);
      const kp = 1.6 + trainRange * 2.4;
      const acc = -kp * droneX - 1.8 * droneV + windGust * 1.4 + Math.sin(t * 2.1) * 0.25;
      droneV = clamp(droneV + acc * dt, -2, 2);
      droneX = clamp(droneX + droneV * dt, -1.6, 1.6);
      buddy.update({ x: 320 + droneX * 120, y: 160, vx: droneV * 40, t, mood: Math.abs(droneX) < 0.35 ? "happy" : "explore" });
    });
  }

  // 8.4: Challenge: Break & Cure the Deadly Triad (PhD, Extra)
  function mountChallengeTriad(ctx) {
    const { clamp, fmt, addReadout, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Challenge lab breaking and curing the deadly triad", "0 0 640 400");
    ctx.stage.append(svg);

    let offPolicy = true;
    let bootstrap = true;
    let linearVfa = true;
    let gtdCure = false;
    let wNorm = 10.0;
    let hist = [[0, 10.0]];

    const ax = axes(ctx, svg, { x: 64, y: 46, w: 540, h: 256 }, { x: [0, 40], y: [0, 60] }, { xLabel: "Steps", yLabel: "||w||₂" });
    const path = ctx.shape(svg, "path", { fill: "none", stroke: "#ef4444", "stroke-width": 3.5 });
    ctx.shape(svg, "text", { x: 320, y: 26, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: "Toggle Triad Ingredients or Enable GTD2 Cure" });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function simulate() {
      wNorm = 10.0;
      hist = [[0, 10.0]];
      const triadActive = offPolicy && bootstrap && linearVfa && !gtdCure;
      for (let t = 1; t <= 40; t++) {
        if (triadActive) {
          wNorm = clamp(wNorm * 1.055, 1, 59);
        } else {
          wNorm = clamp(wNorm * 0.91 + 0.35, 1, 59);
        }
        hist.push([t, wNorm]);
      }
      render();
    }

    function render() {
      const triadActive = offPolicy && bootstrap && linearVfa && !gtdCure;
      path.setAttribute("stroke", triadActive ? "#ef4444" : "#16a34a");
      path.setAttribute("d", pathFromPoints(hist.map(([x, y]) => [ax.toSvgX(x), ax.toSvgY(y)])));
      addReadout(ctx, [
        ["Active Triad", `${offPolicy ? "OffPol" : "OnPol"} + ${bootstrap ? "Boot" : "MC"} + ${linearVfa ? "VFA" : "Tab"}`],
        ["GTD2 Cure", gtdCure ? "✅ Active" : "Off"],
        ["Final ||w||₂", fmt(wNorm, 1), triadActive ? "var(--rl-svg-coral)" : "var(--rl-svg-mint)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("Toggle Off-Policy", () => {
        offPolicy = !offPolicy;
        ctx.sfx.pop();
        simulate();
      }),
      ctx.btn("Toggle Bootstrap", () => {
        bootstrap = !bootstrap;
        ctx.sfx.pop();
        simulate();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🛡️ Apply GTD2 Cure", () => {
        gtdCure = !gtdCure;
        ctx.sfx[gtdCure ? "win" : "boing"]();
        simulate();
      }, { primary: true }),
    ]);

    simulate();
    rafLoop(ctx, (_dt, t) => {
      const triadActive = offPolicy && bootstrap && linearVfa && !gtdCure;
      buddy.update({ x: 96, y: 344, t, mood: triadActive ? "oops" : "celebrate" });
    });
  }

  // 8.5: LLM RLHF & Goodhart's Law (PhD, Extra)
  function mountLlmGoodhart(ctx) {
    const { clamp, fmt, addReadout, moveHandle, axes, pathFromPoints, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Goodhart's Law over-optimization in RLHF", "0 0 640 400");
    ctx.stage.append(svg);

    let klBudget = 1.6;
    const ax = axes(ctx, svg, { x: 64, y: 44, w: 540, h: 244 }, { x: [0, 5], y: [0, 4.5] }, { xLabel: "√D_KL Drift", yLabel: "Quality Score" });
    const proxyPath = ctx.shape(svg, "path", { fill: "none", stroke: "#d97706", "stroke-width": 3, "stroke-dasharray": "6 4" });
    const truePath = ctx.shape(svg, "path", { fill: "none", stroke: "#16a34a", "stroke-width": 4 });
    const marker = ctx.shape(svg, "line", { x1: 200, y1: 44, x2: 200, y2: 288, stroke: "#7c3aed", "stroke-width": 2.5 });
    ctx.shape(svg, "text", { x: 185, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-amber)", text: "--- Proxy Reward R_φ" });
    ctx.shape(svg, "text", { x: 455, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--rl-svg-mint)", text: "─── True Human Quality" });

    ctx.shape(svg, "rect", { x: 64, y: 314, width: 512, height: 56, rx: 16, fill: "var(--rl-svg-panel)", stroke: "var(--line)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: 210, y1: 342, x2: 520, y2: 342, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
    const kTxt = ctx.shape(svg, "text", { x: 132, y: 346, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "√KL = 1.60" });
    const handlesLayer = ctx.shape(svg, "g", {});
    const kToX = (k) => 210 + clamp(k / 5.0, 0, 1) * 310;
    const xToK = (px) => Math.round(clamp(((px - 210) / 310) * 5.0, 0.1, 5.0) * 10) / 10;

    const kHandle = ctx.handle(handlesLayer, kToX(klBudget), 342, {
      r: 12,
      hitR: 25,
      color: "#7c3aed",
      label: "K",
      pulse: true,
      attrs: { "aria-label": "Drag KL drift distance" },
      onDrag: (px) => {
        klBudget = xToK(px);
        moveHandle(kHandle, kToX(klBudget), 342);
        ctx.sfx.pop();
        render();
      },
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    const proxyFn = (d) => 1.0 + 0.72 * d;
    const trueFn = (d) => 1.0 + 1.45 * d - 0.36 * d * d;

    function render() {
      const pPts = [];
      const tPts = [];
      for (let i = 0; i <= 50; i++) {
        const d = (i / 50) * 5;
        pPts.push([ax.toSvgX(d), ax.toSvgY(clamp(proxyFn(d), 0, 4.5))]);
        tPts.push([ax.toSvgX(d), ax.toSvgY(clamp(trueFn(d), 0, 4.5))]);
      }
      proxyPath.setAttribute("d", pathFromPoints(pPts));
      truePath.setAttribute("d", pathFromPoints(tPts));
      const mx = ax.toSvgX(klBudget);
      marker.setAttribute("x1", fmt(mx, 1));
      marker.setAttribute("x2", fmt(mx, 1));
      kTxt.textContent = `√KL = ${fmt(klBudget, 2)}`;

      const tVal = trueFn(klBudget);
      const pVal = proxyFn(klBudget);
      addReadout(ctx, [
        ["KL Drift √D_KL", fmt(klBudget, 2)],
        ["Proxy R_φ", fmt(pVal, 2), "var(--rl-svg-amber)"],
        ["True Quality", fmt(tVal, 2), tVal > 2.1 ? "var(--rl-svg-mint)" : "var(--rl-svg-coral)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🎯 Sweet Spot (√KL=2.0)", () => {
        klBudget = 2.0;
        moveHandle(kHandle, kToX(klBudget), 342);
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("💥 Over-Opt (√KL=4.6)", () => {
        klBudget = 4.6;
        moveHandle(kHandle, kToX(klBudget), 342);
        ctx.sfx.boing();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (_dt, t) => {
      const y = clamp(trueFn(klBudget), 0.3, 4.2);
      buddy.update({ x: ax.toSvgX(klBudget), y: ax.toSvgY(y), t, mood: y > 2.1 ? "celebrate" : "oops", scale: 0.9 });
    });
  }

  // 8.6: Dynamic Inventory Pricing MDP (UG, Extra)
  function mountDynamicPricing(ctx) {
    const { clamp, fmt, addReadout, moveHandle, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Dynamic pricing MDP backward induction", "0 0 640 400");
    ctx.stage.append(svg);

    let stock = 3;
    let daysLeft = 4;
    const prices = [10, 20, 30];
    const buyProb = [0.85, 0.55, 0.25];

    ctx.shape(svg, "rect", { x: 24, y: 34, width: 592, height: 266, rx: 22, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 66, "text-anchor": "middle", "font-size": 14, "font-weight": 800, text: "Optimal Ticket / Toy Price by Remaining Stock & Days Left" });

    const priceCards = prices.map((p, i) => {
      const x = 148 + i * 172;
      const box = ctx.shape(svg, "rect", { x: x - 64, y: 98, width: 128, height: 158, rx: 18, fill: "var(--surface-low)", stroke: "#0284c7", "stroke-width": 2.5 });
      ctx.shape(svg, "text", { x, y: 132, "text-anchor": "middle", "font-size": 20, "font-weight": 900, text: `$${p}` });
      ctx.shape(svg, "text", { x, y: 160, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--rl-svg-muted)", text: `Buy Prob ${Math.round(buyProb[i] * 100)}%` });
      const valTxt = ctx.shape(svg, "text", { x, y: 204, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--rl-svg-mint)", text: "EV = $0" });
      const tagTxt = ctx.shape(svg, "text", { x, y: 234, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--rl-svg-amber)", text: "" });
      return { box, valTxt, tagTxt };
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function solveDP() {
      // V[t][n] for t=0..5, n=0..5
      const V = Array.from({ length: 6 }, () => new Float64Array(6));
      for (let t = 1; t <= 5; t++) {
        for (let n = 1; n <= 5; n++) {
          let best = 0;
          for (let i = 0; i < 3; i++) {
            const ev = buyProb[i] * (prices[i] + V[t - 1][n - 1]) + (1 - buyProb[i]) * V[t - 1][n];
            if (ev > best) best = ev;
          }
          V[t][n] = best;
        }
      }
      const evs = prices.map((p, i) => buyProb[i] * (p + V[daysLeft - 1][stock - 1]) + (1 - buyProb[i]) * V[daysLeft - 1][stock]);
      const bestIdx = evs.indexOf(Math.max(...evs));

      priceCards.forEach((c, i) => {
        c.valTxt.textContent = `EV = $${fmt(evs[i], 1)}`;
        c.box.setAttribute("stroke", i === bestIdx ? "#16a34a" : "var(--line-strong)");
        c.tagTxt.textContent = i === bestIdx ? "✅ OPTIMAL" : "";
      });
      addReadout(ctx, [
        ["Stock / Days", `${stock} items · ${daysLeft} days`],
        ["Optimal Price", `$${prices[bestIdx]}`, "var(--rl-svg-mint)"],
        ["Expected Revenue", `$${fmt(evs[bestIdx], 2)}`],
      ]);
      return bestIdx;
    }

    let bestI = 1;
    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "1", label: "Stock = 1" },
          { value: "3", label: "Stock = 3" },
          { value: "5", label: "Stock = 5" },
        ],
        "3",
        (v) => {
          stock = Number(v);
          ctx.sfx.pop();
          bestI = solveDP();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("⏳ Next Day (−1 Day)", () => {
        daysLeft = daysLeft > 1 ? daysLeft - 1 : 5;
        ctx.sfx.chime();
        bestI = solveDP();
      }, { primary: true }),
    ]);

    bestI = solveDP();
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 148 + bestI * 172, y: 342, t, mood: "happy" });
    });
  }

  // 8.7: Smart Traffic Signal MARL (7-12, Extra)
  function mountTrafficSignalMarl(ctx) {
    const { clamp, fmt, addReadout, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Smart traffic light MARL intersection", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "marl"; // fixed vs marl
    let qNS = 4;
    let qEW = 2;
    let greenNS = true;
    let totalWait = 0;
    let ticks = 0;

    ctx.shape(svg, "rect", { x: 24, y: 28, width: 592, height: 344, rx: 22, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    // Roads
    ctx.shape(svg, "rect", { x: 268, y: 40, width: 104, height: 320, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.5 });
    ctx.shape(svg, "rect", { x: 96, y: 148, width: 448, height: 104, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.5 });

    const lightNS = ctx.shape(svg, "circle", { cx: 320, cy: 118, r: 16, fill: "#16a34a" });
    const lightEW = ctx.shape(svg, "circle", { cx: 238, cy: 200, r: 16, fill: "#ef4444" });
    const nsTxt = ctx.shape(svg, "text", { x: 320, y: 74, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: "N-S Queue: 4" });
    const ewTxt = ctx.shape(svg, "text", { x: 468, y: 205, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: "E-W Queue: 2" });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());

    function stepTraffic(n = 1) {
      for (let i = 0; i < n; i++) {
        ticks++;
        if (mode === "marl") {
          greenNS = qNS >= qEW;
        } else if (ticks % 4 === 0) {
          greenNS = !greenNS;
        }
        if (greenNS) qNS = Math.max(0, qNS - 3);
        else qEW = Math.max(0, qEW - 3);

        // Uneven rush-hour arrivals on N-S
        qNS += Math.random() < 0.7 ? 2 : 1;
        qEW += Math.random() < 0.35 ? 1 : 0;
        totalWait += qNS + qEW;
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      lightNS.setAttribute("fill", greenNS ? "#16a34a" : "#ef4444");
      lightEW.setAttribute("fill", greenNS ? "#ef4444" : "#16a34a");
      nsTxt.textContent = `N-S Cars: ${qNS}`;
      ewTxt.textContent = `E-W Cars: ${qEW}`;
      const avgQ = ticks ? totalWait / ticks : qNS + qEW;
      addReadout(ctx, [
        ["Controller", mode === "marl" ? "🚦 MARL Adaptive" : "⏱️ Fixed Timer"],
        ["Queues (NS / EW)", `${qNS} / ${qEW}`],
        ["Avg Total Queue", fmt(avgQ, 2), avgQ < 6 ? "var(--rl-svg-mint)" : "var(--rl-svg-coral)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "marl", label: "🚦 MARL Adaptive" },
          { value: "fixed", label: "⏱️ Fixed Timer" },
        ],
        mode,
        (v) => {
          mode = v;
          qNS = 4;
          qEW = 2;
          totalWait = 0;
          ticks = 0;
          stepTraffic(10);
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🚗 +10 Traffic Ticks", () => stepTraffic(10), { primary: true }),
      ctx.btn("↺ Clear Roads", () => {
        qNS = 4;
        qEW = 2;
        totalWait = 0;
        ticks = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    stepTraffic(10);
    rafLoop(ctx, (_dt, t) => {
      buddy.update({ x: 320, y: 200, t, mood: qNS + qEW < 6 ? "happy" : "explore" });
    });
  }

  // 8.8: Robot Claw Curriculum Learning (3-6, Extra)
  function mountRobotCurriculum(ctx) {
    const { clamp, fmt, addReadout, moveHandle, rafLoop, addCharStrip, ctrlRow } = L();
    const svg = ctx.svg("Robot claw curriculum learning easy to far blocks", "0 0 640 400");
    ctx.stage.append(svg);

    let level = 1; // 1 (close big), 2 (medium), 3 (far small)
    let skill = 0.25;
    let blockX = 240;

    ctx.shape(svg, "rect", { x: 24, y: 34, width: 592, height: 332, rx: 24, fill: "var(--rl-svg-panel)", stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: 64, y1: 276, x2: 576, y2: 276, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
    const block = ctx.shape(svg, "rect", { x: 220, y: 220, width: 56, height: 56, rx: 12, fill: "#f59e0b", stroke: "#92400e", "stroke-width": 2.5 });
    const handlesLayer = ctx.shape(svg, "g", {});
    const bHandle = ctx.handle(handlesLayer, 248, 248, {
      r: 13,
      hitR: 26,
      color: "#f59e0b",
      label: "🧱",
      pulse: true,
      attrs: { "aria-label": "Drag target block distance" },
      onDrag: (px) => {
        blockX = clamp(px, 180, 530);
        level = blockX < 290 ? 1 : blockX < 410 ? 2 : 3;
        moveHandle(bHandle, blockX, 248);
        render();
      },
    });

    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let visX = 110;

    function practiceGrasp() {
      const diff = level === 1 ? 0.15 : level === 2 ? 0.45 : 0.78;
      const gain = skill + 0.15 >= diff ? 0.18 : 0.04;
      skill = clamp(skill + gain, 0, 1);
      if (skill > 0.5 && level === 1) {
        level = 2;
        blockX = 350;
        moveHandle(bHandle, blockX, 248);
      } else if (skill > 0.8 && level === 2) {
        level = 3;
        blockX = 480;
        moveHandle(bHandle, blockX, 248);
      }
      ctx.sfx[gain > 0.1 ? "win" : "pop"]();
      ctx.status(
        gain > 0.1
          ? `🦾 Grabbed Level ${level} block! Skill grew to ${Math.round(skill * 100)}%`
          : "Too far too soon! Slide block closer first to build skill!",
        gain > 0.1 ? "good" : "warn",
      );
      render();
    }

    function render() {
      const size = level === 1 ? 56 : level === 2 ? 44 : 34;
      block.setAttribute("x", fmt(blockX - size / 2, 1));
      block.setAttribute("y", fmt(276 - size, 1));
      block.setAttribute("width", String(size));
      block.setAttribute("height", String(size));
      addReadout(ctx, [
        ["Curriculum Stage", `Level ${level} (${level === 1 ? "Close & Big" : level === 2 ? "Mid" : "Far & Tiny"})`],
        ["Buddy Claw Skill", `${Math.round(skill * 100)}%`, "var(--rl-svg-mint)"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctrlRow(ctx, [
      ctx.btn("🦾 Practice Grab!", practiceGrasp, { primary: true }),
      ctx.btn("↺ Start Easy (Lv 1)", () => {
        level = 1;
        blockX = 240;
        skill = 0.25;
        moveHandle(bHandle, blockX, 248);
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
    rafLoop(ctx, (dt, t) => {
      const targetX = skill > 0.65 ? blockX - 48 : 120;
      visX += (targetX - visX) * 5 * dt;
      buddy.update({ x: visX, y: 244, t, mood: skill > 0.7 ? "celebrate" : "happy", scale: 1.15 });
    });
  }

  // 8.9: Case Study: CoastRunners Boat Loop (7-12, Extra)
  function mountCoastRunnersHack(ctx) {
    const { fmt, addReadout, rafLoop, addCharStrip, ctrlRow, createGridBoard } = L();
    const svg = ctx.svg("CoastRunners boat reward hacking case study", "0 0 640 400");
    ctx.stage.append(svg);

    function makeEnv(fixedReward) {
      const tiles = new Array(20).fill(TILES.EMPTY);
      tiles[2] = TILES.TREAT; // Turbo buoy!
      tiles[3] = TILES.TREAT;
      tiles[8] = TILES.WALL;
      tiles[12] = TILES.WALL;
      tiles[19] = TILES.GOAL; // Finish line!
      return new R.GridEnv({
        cols: 5,
        rows: 4,
        tiles,
        start: 0,
        goal: 19,
        taskType: "reward-hack",
        respawningTreat: !fixedReward,
        potentialShaping: fixedReward,
        goalReward: fixedReward ? 20 : 4,
      });
    }

    let fixed = false;
    let env = makeEnv(fixed);
    let td = new R.TabularTD(env, { rng: R.mulberry32(809), maxSteps: 35 });
    const board = createGridBoard(ctx, svg, env);
    const buddyLayer = ctx.shape(svg, "g", {});
    const buddy = C.create(buddyLayer, C.loadSelected());
    let visX = board.cellCenter(0).x;
    let visY = board.cellCenter(0).y;
    let accum = 0;

    function trainAndCheck() {
      td.trainEpisodes(90, 3);
      const roll = td.rolloutGreedy(22);
      ctx.sfx[roll.success ? "win" : "boing"]();
      ctx.status(
        roll.success
          ? "🏁 Fixed! Boat grabs buoys once and races across the finish line!"
          : "🚤 Spinning in circles! Boat farms respawning buoys and never finishes!",
        roll.success ? "good" : "warn",
      );
      render();
    }

    function render() {
      const [, phase] = env.decode(td.state);
      const values = td.cellValues(phase);
      const policy = new Uint8Array(20);
      for (let i = 0; i < 20; i++) policy[i] = td.bestAction(env.encode(i, phase));
      board.render(env, { viewMode: "arrows", values, policy, phase, treatIcon: "⚡" });
      const roll = td.rolloutGreedy(22);
      addReadout(ctx, [
        ["Buoy Rule", fixed ? "🏁 One-Time + Finish" : "🔁 Respawning Buoys"],
        ["Episodes", td.episodes],
        ["Finished Race?", roll.success ? "✅ Crossed Finish!" : "🔄 Looping on Buoys"],
      ]);
    }

    addCharStrip(ctx, (id) => buddy.setCharacter(id));
    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "hack", label: "🔁 Respawning Buoys" },
          { value: "fixed", label: "🏁 Fixed Finish Bonus" },
        ],
        "hack",
        (v) => {
          fixed = v === "fixed";
          env = makeEnv(fixed);
          td = new R.TabularTD(env, { rng: R.mulberry32(809), maxSteps: 35 });
          trainAndCheck();
        },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("🚤 Train Boat +90 Ep", trainAndCheck, { primary: true }),
    ]);

    trainAndCheck();
    rafLoop(ctx, (dt, t) => {
      accum += dt;
      if (accum >= 0.2) {
        accum = 0;
        td.step();
        render();
      }
      const p = board.cellCenter(env.decode(td.state)[0]);
      visX += (p.x - visX) * 9 * dt;
      visY += (p.y - visY) * 9 * dt;
      buddy.update({ x: visX, y: visY, t, mood: fixed ? "happy" : "oops" });
    });
  }

  S.registerUnit("rl", "u8-extra-frontiers", [
    {
      id: "extra-alphago-mcts-uct",
      tier: "ug",
      isExtra: true,
      icon: "⚫",
      title: "AlphaGo MCTS & PUCT Search",
      prompt: "Step MCTS rollouts and tune c_puct to balance neural prior P(s,a) with visit counts!",
      speech: {
        en: "Run Monte Carlo Tree Search rollouts and see how PUCT balances prior intuition with simulation wins.",
        fr: "Lance des simulations MCTS et vois comment PUCT équilibre intuition et victoires simulées.",
        zh: "运行蒙特卡洛树搜索模拟，看看 AlphaGo 的 PUCT 公式怎样结合先验概率与胜率！",
        yue: "運行蒙特卡洛樹搜索模擬，睇下 AlphaGo 嘅 PUCT 公式點樣結合先驗概率同勝率！",
      },
      biggerIdea: {
        summary: "AlphaGo pairs a neural policy prior P(s,a) with Monte Carlo Tree Search via PUCT: visiting surprising high-prior branches early, then focusing on true winners.",
        formula: "a* = argmax_a [ Q(s,a) + c_puct P(s,a) √N(s) / (1 + N(s,a)) ]",
        note: "Notice Move A starts with P=0.55 and earns most rollouts as Q climbs toward 0.72.",
      },
      mount: (ctx) => mountAlphaGoMcts(L().wrapCtx(ctx)),
    },
    {
      id: "extra-atari-sparse-shaping",
      tier: "hs",
      isExtra: true,
      icon: "🗝️",
      title: "Sparse Atari Key-Door Shaping",
      prompt: "Watch ε-greedy stall on a locked-door maze until Key subgoal shaping unlocks it!",
      speech: {
        en: "See why a locked-door game needs intermediate key rewards to stop random wandering!",
        fr: "Vois pourquoi un labyrinthe à clé et porte a besoin de sous-objectifs pour débloquer l’exploration !",
        zh: "看看需要拿钥匙开门的稀疏奖励关卡怎样依靠子目标奖励成功通关！",
        yue: "睇下要攞鎖匙開門嘅稀疏獎勵關卡點樣靠子目標獎勵成功過關！",
      },
      biggerIdea: {
        summary: "In Montezuma's Revenge, getting the key gives 0 reward initially, so naive explorers never reach the door. Subgoal shaping lights up the chain.",
        formula: "r_shaped = r_env + γ Φ(s′, key′) − Φ(s, key)",
        note: "Once the key subgoal is rewarded, Dyna-Q & Q-learning solve the locked room rapidly.",
      },
      mount: (ctx) => mountAtariSparseShaping(L().wrapCtx(ctx)),
    },
    {
      id: "extra-drone-sim2real-wind",
      tier: "ms",
      isExtra: true,
      icon: "🚁",
      title: "Quadrotor Drone Sim-to-Real",
      prompt: "Drag simulation wind randomization range and test real-world gust recovery!",
      speech: {
        en: "Widen wind variation during simulation training so your hovering drone survives strong real gusts!",
        fr: "Élargis la randomisation du vent en simulation pour que le drone résiste aux vraies rafales !",
        zh: "拓宽仿真训练时的随机风力范围，让无人机在现实强阵风下依然稳稳悬停！",
        yue: "拓寬模擬訓練時嘅隨機風力範圍，令無人機喺現實強陣風下依然穩穩懸停！",
      },
      biggerIdea: {
        summary: "Training across randomized wind disturbances forces the policy to learn robust feedback gains rather than memorizing calm air.",
        formula: "θ* = argmax_θ E_{ξ ~ U[−r, +r]} [ J(π_θ; ξ) ]",
        note: "Drag Sim Wind below ±0.3 and watch real gust survival collapse!",
      },
      mount: (ctx) => mountDroneSim2Real(L().wrapCtx(ctx)),
    },
    {
      id: "extra-challenge-break-deadly-triad",
      tier: "phd",
      isExtra: true,
      icon: "🧩",
      title: "Challenge: Break & Cure the Triad",
      prompt: "Break stability with Off-Policy + Bootstrap + VFA, then cure it using GTD2!",
      speech: {
        en: "Toggle ingredients of the Deadly Triad to trigger divergence, then cure it with Gradient-TD!",
        fr: "Active les ingrédients de la triade infernale pour observer la divergence, puis guéris-la avec GTD2 !",
        zh: "手动开关死亡三角要素触发权重发散，再启用 GTD2 梯度修正彻底治愈它！",
        yue: "手動開關死亡三角要素觸發權重發散，再啟用 GTD2 梯度修正徹底醫好佢！",
      },
      biggerIdea: {
        summary: "Removing ANY single leg of the triad (switching to On-Policy, or Monte Carlo, or Tabular) or switching to two-timescale Gradient-TD restores stability.",
        formula: "GTD2: w_{t+1} = w_t + α (φ_t − γ φ_{t+1}) (φ_tᵀ u_t)",
        note: "Challenge: try curing divergence both by removing Off-Policy and by enabling GTD2!",
      },
      mount: (ctx) => mountChallengeTriad(L().wrapCtx(ctx)),
    },
    {
      id: "extra-llm-rlhf-goodhart-hack",
      tier: "phd",
      isExtra: true,
      icon: "📜",
      title: "LLM RLHF & Goodhart's Law",
      prompt: "Drag KL drift √D_KL past 2.5: watch Proxy Reward soar while True Quality collapses!",
      speech: {
        en: "Push optimization too far from the base model and watch Goodhart's Law break true helpfulness!",
        fr: "Pousse l’optimisation trop loin du modèle de base et vois la loi de Goodhart dégrader la qualité réelle !",
        zh: "把 KL 散度漂移推得太远，亲眼看见古德哈特定律让代理分数虚高而真实质量暴跌！",
        yue: "將 KL 散度漂移推得太遠，睇下古德哈特定律點樣令代理分數虛高而真實質量暴跌！",
      },
      biggerIdea: {
        summary: "Goodhart's Law: 'When a measure becomes a target, it ceases to be a good measure.' Over-optimizing a learned reward model exploits proxy quirks.",
        formula: "TrueQuality ≈ Proxy − c · D_KL  (Gao et al. scaling law)",
        note: "Keeping √D_KL near the sweet spot maximizes true alignment without reward hacking.",
      },
      mount: (ctx) => mountLlmGoodhart(L().wrapCtx(ctx)),
    },
    {
      id: "extra-dynamic-pricing-mdp",
      tier: "ug",
      isExtra: true,
      icon: "🏷️",
      title: "Dynamic Inventory Pricing MDP",
      prompt: "Change remaining stock & days left to solve optimal markdown vs hold prices via DP!",
      speech: {
        en: "Adjust remaining toys and days left before closing to find the revenue-maximizing price!",
        fr: "Ajuste le stock et les jours restants pour calculer le prix optimal par programmation dynamique !",
        zh: "调整剩余库存和倒计时天数，用动态规划算出收益最大的定价策略！",
        yue: "調整剩餘庫存同倒數天數，用動態規劃計出收益最大嘅定價策略！",
      },
      biggerIdea: {
        summary: "Airline seats and seasonal toys form a finite-horizon MDP: high stock with few days left favors $10 clearance; scarce stock with many days favors $30!",
        formula: "V_t(n) = max_p [ p · q(p) + q(p) V_{t−1}(n−1) + (1−q(p)) V_{t−1}(n) ]",
        note: "Notice how Stock=1 with 5 days left prefers $30, while Stock=5 with 1 day left cuts to $10!",
      },
      mount: (ctx) => mountDynamicPricing(L().wrapCtx(ctx)),
    },
    {
      id: "extra-traffic-signal-marl",
      tier: "7-12",
      isExtra: true,
      icon: "🚦",
      title: "Smart Traffic Light MARL",
      prompt: "Compare Fixed Timers against Adaptive MARL clearing busy rush-hour lanes!",
      speech: {
        en: "Compare a rigid countdown traffic light with an adaptive RL signal that serves busy lanes first!",
        fr: "Compare un feu à minuterie fixe avec un feu adaptatif par RL qui vide les files chargées !",
        zh: "对比死板的固定倒计时红绿灯和懂得疏通繁忙车道的强化学习智能信号灯！",
        yue: "對比死板嘅固定倒數紅綠燈同識得疏通繁忙車道嘅強化學習智能燈！",
      },
      biggerIdea: {
        summary: "Fixed timers waste green lights on empty roads. A traffic RL agent observes queue lengths and minimizes total waiting cars.",
        formula: "R_t = −( Queue_NS + Queue_EW )",
        note: "Because N-S gets heavier rush-hour arrivals, MARL keeps N-S green longer and shrinks total wait!",
      },
      mount: (ctx) => mountTrafficSignalMarl(L().wrapCtx(ctx)),
    },
    {
      id: "extra-robot-grasp-curriculum",
      tier: "3-6",
      isExtra: true,
      icon: "🦾",
      title: "Robot Claw Curriculum Learning",
      prompt: "Practice grabbing close blocks first, then drag the block farther as skill grows!",
      speech: {
        en: "Start with an easy nearby block and step farther away only after your robot claw succeeds!",
        fr: "Commence par attraper un bloc proche puis éloigne-le à mesure que ton robot gagne en habileté !",
        zh: "先练习抓面前的大积木，等机器爪熟练了再把积木移远升级挑战！",
        yue: "先練習夾面前嘅大積木，等機械爪熟手先至將積木移遠升級挑戰！",
      },
      biggerIdea: {
        summary: "Curriculum Learning starts with simple, high-success tasks and gradually raises difficulty so the agent always gets useful learning signal.",
        formula: "Difficulty_{k+1} = Difficulty_k + Δ  when  Success > 80%",
        note: "Just like learning to ride a bike with training wheels first!",
      },
      mount: (ctx) => mountRobotCurriculum(L().wrapCtx(ctx)),
    },
    {
      id: "extra-grid-world-reward-hacking",
      tier: "7-12",
      isExtra: true,
      icon: "🚤",
      title: "Case Study: CoastRunners Boat",
      prompt: "Watch a racing boat spin in circles for turbo buoys—then fix the finish bonus!",
      speech: {
        en: "See the real CoastRunners boat bug where an RL agent spun forever hitting turbo buoys instead of racing!",
        fr: "Découvre le vrai cas CoastRunners où le bateau tourne en rond pour des bouées au lieu de finir la course !",
        zh: "体验经典的 CoastRunners 赛艇奖励漏洞：小船原地转圈刷分，直到修好终点奖励！",
        yue: "體驗經典 CoastRunners 賽艇獎勵漏洞：小船原地轉圈刷分，直到整好終點獎勵！",
      },
      biggerIdea: {
        summary: "In OpenAI's CoastRunners experiment, respawning green turbo targets gave more points per minute than finishing the race — a famous real-world reward hack.",
        formula: "Fix: Non-respawning subgoals + Terminal Finish > Loop Sum",
        note: "Switch to Fixed Finish Bonus to watch the boat immediately aim for the checkered goal!",
      },
      mount: (ctx) => mountCoastRunnersHack(L().wrapCtx(ctx)),
    },
  ]);
})();
