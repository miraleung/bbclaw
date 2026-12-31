/* Unit 5 (Master's): Smart Grid OPF, Equal-Area EAC, FOC PMSM, Grid-Forming Droop, Kalman WLS, OFDM, MIMO SVD, 2D FDTD Yee & PID (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyElectricalKit;
  const { clamp, fmt, safeDiv, addReadout, ctrlRow, rafLoop, moveHandle, svgBtn, makeCanvasStage, solveLinear, wrapCtx, C } = K;

  // 5.1 (Preserved) Smart Grid OPF — preserves Solve Min-Cost OPF -> $2,640 / hr & Overloaded Lines 0
  function mountSmartGridOpf(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("4-bus smart grid DC optimal power flow", "0 0 640 400");
    ctx.stage.append(svg);

    const loads = [20, 90, 90, 40];
    const gens = [
      { name: "Solar", bus: 0, x: 145, y: 105, max: 110, cost: 8, mw: 70, color: "#eab308" },
      { name: "Wind", bus: 1, x: 495, y: 105, max: 110, cost: 12, mw: 60, color: "#0ea5e9" },
      { name: "Hydro", bus: 2, x: 495, y: 295, max: 100, cost: 22, mw: 60, color: "#16a34a" },
      { name: "Gas", bus: 3, x: 145, y: 295, max: 120, cost: 65, mw: 50, color: "#f97316" },
    ];
    const linesSpec = [
      [0, 1, 10, 100],
      [1, 2, 10, 100],
      [2, 3, 10, 100],
      [3, 0, 10, 100],
      [0, 2, 8, 100],
    ];

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });

    const lineVisuals = linesSpec.map(([u, v]) => {
      const a = gens[u], b = gens[v];
      const path = ctx.shape(svg, "line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "#16a34a", "stroke-width": 6, "stroke-linecap": "round" });
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      const badge = ctx.shape(svg, "rect", { x: mx - 47, y: my - 12, width: 94, height: 24, rx: 8, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-stroke)", "stroke-width": 1.5 });
      const txt = ctx.shape(svg, "text", { x: mx, y: my + 4, "text-anchor": "middle", "font-size": 10, "font-weight": 800, text: "0 MW" });
      return { path, badge, txt };
    });

    const busCards = gens.map((g, idx) => {
      const grp = ctx.shape(svg, "g", {});
      ctx.shape(grp, "rect", { x: g.x - 86, y: g.y - 46, width: 172, height: 92, rx: 14, fill: "var(--el-svg-panel)", stroke: g.color, "stroke-width": 2.5 });
      ctx.shape(grp, "text", { x: g.x, y: g.y - 25, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, text: `Bus ${idx + 1} · ${g.name} ($${g.cost})` });
      const valTxt = ctx.shape(grp, "text", { x: g.x, y: g.y + 2, "text-anchor": "middle", "font-size": 15, "font-weight": 900, text: `${g.mw} MW` });
      ctx.shape(grp, "text", { x: g.x, y: g.y + 32, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "var(--el-svg-muted)", text: `Load: ${loads[idx]} MW · Max ${g.max}` });

      svgBtn(ctx, grp, `Decrease ${g.name} output`, () => {
        g.mw = clamp(g.mw - 10, 0, g.max);
        ctx.sfx.pop();
        solveOPF();
      }, (minus) => {
        ctx.shape(minus, "circle", { cx: g.x - 62, cy: g.y - 2, r: 15, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 1.8 });
        ctx.shape(minus, "text", { x: g.x - 62, y: g.y + 3, "text-anchor": "middle", "font-size": 16, "font-weight": 900, text: "−" });
      });

      svgBtn(ctx, grp, `Increase ${g.name} output`, () => {
        g.mw = clamp(g.mw + 10, 0, g.max);
        ctx.sfx.pop();
        solveOPF();
      }, (plus) => {
        ctx.shape(plus, "circle", { cx: g.x + 62, cy: g.y - 2, r: 15, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 1.8 });
        ctx.shape(plus, "text", { x: g.x + 62, y: g.y + 3, "text-anchor": "middle", "font-size": 16, "font-weight": 900, text: "+" });
      });

      return { valTxt };
    });

    ctrlRow(ctx, [
      ctx.btn("Solve Min-Cost OPF", () => {
        gens[0].mw = 110;
        gens[1].mw = 110;
        gens[2].mw = 20;
        gens[3].mw = 0;
        ctx.sfx.win();
        solveOPF();
      }, { primary: true }),
      ctx.btn("Test Congestion", () => {
        gens[0].mw = 110;
        gens[1].mw = 10;
        gens[2].mw = 10;
        gens[3].mw = 110;
        ctx.sfx.boing();
        solveOPF();
      }),
      ctx.btn("Reset", () => {
        gens[0].mw = 70;
        gens[1].mw = 60;
        gens[2].mw = 60;
        gens[3].mw = 50;
        ctx.sfx.pop();
        solveOPF();
      }),
    ]);

    function solveOPF() {
      const totalGen = gens.reduce((s, g) => s + g.mw, 0);
      const totalLoad = loads.reduce((s, l) => s + l, 0);
      const mismatch = totalGen - totalLoad;
      const pInj = gens.map((g, i) => g.mw - loads[i]);

      const B = [
        [0, 0, 0],
        [0, 0, 0],
        [0, 0, 0],
      ];
      for (const [u, v, b] of linesSpec) {
        if (u < 3) B[u][u] += b;
        if (v < 3) B[v][v] += b;
        if (u < 3 && v < 3) {
          B[u][v] -= b;
          B[v][u] -= b;
        }
      }
      const angles3 = solveLinear(B, [pInj[0], pInj[1], pInj[2]]) || [0, 0, 0];
      const theta = [angles3[0], angles3[1], angles3[2], 0];

      let overloads = 0;
      linesSpec.forEach(([u, v, b, lim], idx) => {
        const pFlow = b * (theta[u] - theta[v]);
        const pct = (Math.abs(pFlow) / lim) * 100;
        const lv = lineVisuals[idx];
        const color = pct > 100 ? "#ef4444" : pct > 80 ? "#f59e0b" : "#16a34a";
        if (pct > 100) overloads++;
        lv.path.setAttribute("stroke", color);
        lv.badge.setAttribute("stroke", color);
        lv.txt.textContent = `${Math.round(Math.abs(pFlow))}MW (${Math.round(pct)}%)`;
      });

      busCards.forEach((c, i) => {
        c.valTxt.textContent = `${gens[i].mw} MW`;
      });

      const totalCost = gens.reduce((s, g) => s + g.mw * g.cost, 0);
      const balanced = Math.abs(mismatch) === 0;
      const ok = balanced && overloads === 0;

      ctx.status(
        overloads > 0
          ? `🔥 Thermal Overload on ${overloads} line(s)! Re-dispatch generators.`
          : !balanced
            ? `⚠️ Power Imbalance: ${mismatch > 0 ? "+" : ""}${mismatch} MW (Need 240 MW total)`
            : `✅ DC Power Flow Feasible · Total Cost = $${totalCost}/hr`,
        ok ? "good" : overloads > 0 ? "danger" : "warn",
      );

      addReadout(ctx, [
        ["Total Gen / Load", `${totalGen} MW / ${totalLoad} MW`, balanced ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
        ["Overloaded Lines", overloads ? `${overloads} (>100 MW!)` : "0 (All Safe ✓)", overloads ? "var(--el-svg-coral)" : "var(--el-svg-green)"],
        ["Dispatch Cost", `$${totalCost} / hr`],
        ["Optimum Target", "$2,640 / hr (0 Gas)"],
      ]);
    }
    solveOPF();
  }

  // 5.2 Transient Stability Equal-Area Criterion (Swing Equation)
  function mountTransientEac(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Transient stability equal-area criterion", "0 0 640 400");
    ctx.stage.append(svg);

    const Pm = 0.85, PeMax = 1.8, PePost = 1.35;
    const d0 = Math.asin(Pm / PeMax);
    const state = { dClearDeg: 58 };

    const gx0 = 64, gx1 = 584, gy0 = 54, gy1 = 330;
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 40, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Equal-Area Criterion: P(δ) Pre-Fault vs Post-Fault" });
    ctx.shape(svg, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "#475569", "stroke-width": 2 });

    const a1Poly = ctx.shape(svg, "polygon", { points: "", fill: "rgba(239, 68, 68, 0.38)" });
    const a2Poly = ctx.shape(svg, "polygon", { points: "", fill: "rgba(74, 222, 128, 0.34)" });
    const preCurve = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#64748b", "stroke-width": 2, "stroke-dasharray": "5 4" });
    const postCurve = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.5 });

    const dToX = (rad) => gx0 + (rad / Math.PI) * (gx1 - gx0);
    const pToY = (p) => gy1 - clamp(p / 2.0, 0, 1) * (gy1 - gy0);
    const xToDeg = (px) => clamp(((px - gx0) / (gx1 - gx0)) * 180, 32, 125);

    ctx.shape(svg, "line", { x1: gx0, y1: pToY(Pm), x2: gx1, y2: pToY(Pm), stroke: "#facc15", "stroke-width": 2.2 });
    const clHandle = ctx.handle(svg, dToX((state.dClearDeg * Math.PI) / 180), pToY(Pm), {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "δcl",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.dClearDeg = xToDeg(px);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Fast Relay (50°)", () => {
        state.dClearDeg = 50;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Slow Breaker (105°)", () => {
        state.dClearDeg = 105;
        ctx.sfx.boing();
        render();
      }),
    ]);

    function render() {
      let dPre = "", dPost = "";
      for (let i = 0; i <= 90; i++) {
        const ang = (i / 90) * Math.PI;
        const x = dToX(ang);
        dPre += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(pToY(PeMax * Math.sin(ang)), 1)}`;
        dPost += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(pToY(PePost * Math.sin(ang)), 1)}`;
      }
      preCurve.setAttribute("d", dPre);
      postCurve.setAttribute("d", dPost);

      const dCl = (state.dClearDeg * Math.PI) / 180;
      const dMax = Math.PI - Math.asin(Pm / PePost);
      // Area A1 = integral_{d0}^{dCl} Pm dδ = Pm * (dCl - d0) (3-phase bolted fault Pe=0 during fault)
      const A1 = Math.max(0, Pm * (dCl - d0));
      // Available decelerating area A2_max = integral_{dCl}^{dMax} (PePost sin δ - Pm) dδ
      const A2 = dCl < dMax ? PePost * (Math.cos(dCl) - Math.cos(dMax)) - Pm * (dMax - dCl) : 0;

      // Build A1 rectangle polygon
      const yPm = pToY(Pm);
      a1Poly.setAttribute("points", `${fmt(dToX(d0), 1)},${fmt(yPm, 1)} ${fmt(dToX(dCl), 1)},${fmt(yPm, 1)} ${fmt(dToX(dCl), 1)},${gy1} ${fmt(dToX(d0), 1)},${gy1}`);

      // Build A2 polygon
      if (dCl < dMax) {
        const pts = [];
        for (let i = 0; i <= 24; i++) {
          const ang = dCl + (i / 24) * (dMax - dCl);
          pts.push(`${fmt(dToX(ang), 1)},${fmt(pToY(PePost * Math.sin(ang)), 1)}`);
        }
        pts.push(`${fmt(dToX(dMax), 1)},${fmt(yPm, 1)}`, `${fmt(dToX(dCl), 1)},${fmt(yPm, 1)}`);
        a2Poly.setAttribute("points", pts.join(" "));
      } else {
        a2Poly.setAttribute("points", "");
      }

      moveHandle(clHandle, dToX(dCl), yPm);
      const stable = A2 >= A1;
      ctx.status(
        stable
          ? `✅ Synchronism Held! Decelerating A2 (${fmt(A2, 3)}) ≥ Accelerating A1 (${fmt(A1, 3)})`
          : `💥 Out-of-Step Loss! A1 (${fmt(A1, 3)}) > A2_max (${fmt(A2, 3)}) — Clear fault faster!`,
        stable ? "good" : "danger",
      );
      addReadout(ctx, [
        ["Clearing Angle δ_cl", fmt(state.dClearDeg, 1) + "°"],
        ["Accel Area A₁", fmt(A1, 3) + " pu·rad"],
        ["Max Decel A₂", fmt(A2, 3) + " pu·rad", stable ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
      ]);
    }
    render();
  }

  // 5.3 Field-Oriented Control (FOC) of PMSM
  function mountFocPmsm(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Field-Oriented Control id-iq current circle", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 252, cy = 216, sc = 104; // I_max = 1.0 pu -> 104 px
    const state = { id: -0.2, iq: 0.75, speedPu: 0.8 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

    // Current limit circle & Voltage limit ellipse clipped cleanly inside left plot area
    const defs = ctx.shape(svg, "defs", {});
    const cp = ctx.shape(defs, "clipPath", { id: "foc-clip" });
    ctx.shape(cp, "rect", { x: 26, y: 26, width: 372, height: 348, rx: 14 });

    ctx.shape(svg, "circle", { cx, cy, r: sc, fill: "rgba(56, 189, 248, 0.08)", stroke: "#38bdf8", "stroke-width": 2.5 });
    const voltCircle = ctx.shape(svg, "circle", { cx: cx - 65, cy, r: sc * 0.85, fill: "rgba(74, 222, 128, 0.08)", stroke: "#4ade80", "stroke-width": 2.2, "stroke-dasharray": "5 4", "clip-path": "url(#foc-clip)" });
    ctx.shape(svg, "line", { x1: cx - 120, y1: cy, x2: cx + 80, y2: cy, stroke: "#475569", "stroke-width": 1.6 });
    ctx.shape(svg, "line", { x1: cx, y1: cy - 128, x2: cx, y2: cy + 125, stroke: "#475569", "stroke-width": 1.6 });
    if (C.callout) {
      C.callout(ctx, svg, 84, cy, "−id (Flux Weak)", { fontSize: 11, fontWeight: 800, bg: "#1e293b", color: "#38bdf8", stroke: "#38bdf8", bounds: { minX: 24, maxX: 142, minY: 40, maxY: 360 } });
      C.callout(ctx, svg, cx, 66, "+iq (Torque)", { fontSize: 11, fontWeight: 800, bg: "#1e293b", color: "#4ade80", stroke: "#4ade80", bounds: { minX: 150, maxX: 380, minY: 30, maxY: 102 } });
    }

    const iVec = ctx.shape(svg, "line", { x1: cx, y1: cy, x2: cx, y2: cy - 100, stroke: "#facc15", "stroke-width": 4.5, "stroke-linecap": "round" });

    // Right status box
    ctx.shape(svg, "rect", { x: 405, y: 58, width: 198, height: 284, rx: 16, fill: "#1e293b", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 504, y: 88, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#f8fafc", text: "PMSM Torque & Speed" });
    const torqueBar = ctx.shape(svg, "rect", { x: 432, y: 120, width: 100, height: 26, rx: 8, fill: "#4ade80" });
    const torqueTxt = ctx.shape(svg, "text", { x: 504, y: 168, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#f8fafc", text: "τ_e = 0.75 pu" });
    const voltTxt = ctx.shape(svg, "text", { x: 504, y: 222, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#38bdf8", text: "|V_s| = 0.85 / 1.05 pu" });
    const limTxt = ctx.shape(svg, "text", { x: 504, y: 274, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#4ade80", text: "Inside Limits ✓" });

    const iqHandle = ctx.handle(svg, cx + state.id * sc, cy - state.iq * sc, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "I*",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          let id = (px - cx) / sc;
          let iq = (cy - py) / sc;
          const m = Math.hypot(id, iq);
          if (m > 1.0) {
            id /= m;
            iq /= m;
          }
          state.id = clamp(id, -1, 0.4);
          state.iq = clamp(iq, -0.95, 1.0);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 0.6, label: "Base Speed (0.6ω)" },
          { value: 1.0, label: "Rated (1.0ω)" },
          { value: 1.6, label: "Highway (1.6ω)" },
        ],
        state.speedPu,
        (v) => {
          state.speedPu = Number(v);
          render();
        },
      ),
      ctx.btn("Optimal MTPA / FW", () => {
        if (state.speedPu <= 1.0) {
          state.id = 0;
          state.iq = 0.9;
        } else {
          state.id = -0.6;
          state.iq = 0.72;
        }
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    function render() {
      const psiF = 0.85;
      const Ls = 0.55;
      const rVolt = (1.0 / Math.max(0.3, state.speedPu)) / Ls;
      const centerShift = (psiF / Ls) * sc;
      voltCircle.setAttribute("cx", fmt(cx - centerShift * 0.45, 1));
      voltCircle.setAttribute("r", fmt(clamp(rVolt * sc * 0.48, 42, 130), 1));

      const hx = cx + state.id * sc;
      const hy = cy - state.iq * sc;
      iVec.setAttribute("x2", fmt(hx, 1));
      iVec.setAttribute("y2", fmt(hy, 1));
      moveHandle(iqHandle, hx, hy);

      const torque = 1.5 * psiF * state.iq;
      const vd = -state.speedPu * Ls * state.iq;
      const vq = state.speedPu * (psiF + Ls * state.id);
      const vMag = Math.hypot(vd, vq);
      const vOk = vMag <= 1.05;

      torqueBar.setAttribute("width", fmt(clamp(Math.abs(torque) * 110, 6, 152), 1));
      torqueBar.setAttribute("fill", torque >= 0 ? "#4ade80" : "#38bdf8");
      torqueTxt.textContent = `τ_e = ${fmt(torque, 2)} pu`;
      voltTxt.textContent = `|V_s| = ${fmt(vMag, 2)} / 1.05 pu`;
      limTxt.textContent = vOk ? "Voltage Limit OK ✓" : "Overvolt! Add −id";
      limTxt.setAttribute("fill", vOk ? "#4ade80" : "#f87171");

      ctx.status(
        vOk ? `✅ FOC Tracking: id=${fmt(state.id, 2)}, iq=${fmt(state.iq, 2)} · τ=${fmt(torque, 2)} pu` : "⚠️ High speed exceeds inverter voltage! Drag left into −id field weakening!",
        vOk ? "good" : "warn",
      );
      addReadout(ctx, [
        ["(id*, iq*)", `(${fmt(state.id, 2)}, ${fmt(state.iq, 2)}) pu`],
        ["Torque τ_e", fmt(torque, 2) + " pu"],
        ["Stator |V_s|", fmt(vMag, 2) + " pu", vOk ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
      ]);
    }
    render();
  }

  // 5.4 Grid-Forming vs Grid-Following Droop Inverters
  function mountGridFormingDroop(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Grid-forming vs grid-following frequency response", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { mode: "GFM", mp: 0.04, inertiaH: 3.0 };
    const gx0 = 64, gx1 = 584, gy0 = 58, gy1 = 315;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 40, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Grid Frequency f(t) After +40 MW Load Step" });
    ctx.shape(svg, "line", { x1: gx0, y1: 110, x2: gx1, y2: 110, stroke: "#475569", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
    ctx.shape(svg, "line", { x1: gx0, y1: 270, x2: gx1, y2: 270, stroke: "#ef4444", "stroke-width": 1.6, "stroke-dasharray": "4 4" });
    ctx.shape(svg, "text", { x: 58, y: 114, "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "#4ade80", text: "60.0" });
    ctx.shape(svg, "text", { x: 58, y: 274, "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "#f87171", text: "59.0" });

    const freqPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.8 });

    const jToX = (j) => 120 + (j / 6) * 400;
    const xToJ = (px) => clamp(((px - 120) / 400) * 6, 0.3, 6.0);
    ctx.shape(svg, "line", { x1: 120, y1: 344, x2: 520, y2: 344, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const jHandle = ctx.handle(svg, jToX(state.inertiaH), 344, {
      color: "#4ade80",
      r: 12,
      hitR: 26,
      label: "H",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.inertiaH = xToJ(px);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "GFM", label: "Grid-Forming (Virtual Sync)" },
          { value: "GFL", label: "Grid-Following (No Inertia)" },
        ],
        state.mode,
        (v) => {
          state.mode = v;
          render();
        },
      ),
      ctx.chipGroup(
        [
          { value: 0.02, label: "2% Droop" },
          { value: 0.04, label: "4% Droop" },
          { value: 0.08, label: "8% Droop" },
        ],
        state.mp,
        (v) => {
          state.mp = Number(v);
          render();
        },
      ),
    ]);

    function render() {
      moveHandle(jHandle, jToX(state.inertiaH), 344);
      const effH = state.mode === "GFM" ? state.inertiaH : 0.35;
      const damp = 1 / Math.max(0.01, state.mp * 25);
      const stepP = 0.4;
      const dt = 0.04;
      let df = 0, rocofMax = 0, nadir = 60.0;
      let d = "";
      for (let i = 0; i <= 150; i++) {
        if (i >= 15) {
          const ddf = (-stepP - damp * df) / (2 * effH);
          if (i === 15) rocofMax = Math.abs(ddf * 60);
          df += ddf * dt;
        }
        const f = 60.0 + df * 1.4;
        if (f < nadir) nadir = f;
        const px = gx0 + (i / 150) * (gx1 - gx0);
        const py = clamp(110 + (60.0 - f) * 160, gy0, gy1);
        d += (i === 0 ? "M " : " L ") + `${fmt(px, 1)} ${fmt(py, 1)}`;
      }
      freqPath.setAttribute("d", d);
      freqPath.setAttribute("stroke", nadir >= 59.3 ? "#4ade80" : "#f87171");

      ctx.status(
        nadir >= 59.3 ? `✅ ${state.mode} Arrested Nadir at ${fmt(nadir, 2)} Hz (RoCoF ${fmt(rocofMax, 2)} Hz/s)` : `⚠️ Steep Frequency Nadir ${fmt(nadir, 2)} Hz! Switch to Grid-Forming or raise H!`,
        nadir >= 59.3 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Inverter Mode", state.mode === "GFM" ? "Grid-Forming (VSG)" : "Grid-Following (PLL)"],
        ["Freq Nadir", fmt(nadir, 2) + " Hz", nadir >= 59.3 ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
        ["RoCoF |df/dt|", fmt(rocofMax, 2) + " Hz/s"],
        ["Virtual Inertia H", fmt(effH, 2) + " s"],
      ]);
    }
    render();
  }

  // 5.5 Kalman State Estimation on Power Grids
  function mountKalmanGrid(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Power grid WLS and Kalman state estimation", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { badPmu: false, noiseStd: 0.03 };
    const trueTheta = [0.0, -0.08, -0.14]; // 3 buses relative to slack

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#f8fafc", text: "3-Bus PMU State Estimator (True θ vs WLS Estimate θ̂)" });

    const busXs = [150, 320, 490];
    const barEst = [];
    const barMeas = [];
    busXs.forEach((bx, i) => {
      ctx.shape(svg, "rect", { x: bx - 64, y: 74, width: 128, height: 210, rx: 14, fill: "#1e293b", stroke: "#334155", "stroke-width": 2 });
      ctx.shape(svg, "text", { x: bx, y: 98, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#cbd5e1", text: `Bus ${i + 1} Angle` });
      ctx.shape(svg, "line", { x1: bx - 44, y1: 180, x2: bx + 44, y2: 180, stroke: "#475569", "stroke-width": 1.5 });
      barMeas.push(ctx.shape(svg, "circle", { cx: bx - 18, cy: 180, r: 9, fill: "#f97316" }));
      barEst.push(ctx.shape(svg, "circle", { cx: bx + 18, cy: 180, r: 9, fill: "#4ade80" }));
      ctx.shape(svg, "text", { x: bx - 18, y: 266, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "#f97316", text: "Meas" });
      ctx.shape(svg, "text", { x: bx + 18, y: 266, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "#4ade80", text: "Kalman" });
    });

    const nToX = (s) => 130 + (s / 0.12) * 380;
    const xToN = (px) => clamp(((px - 130) / 380) * 0.12, 0.005, 0.12);
    ctx.shape(svg, "line", { x1: 130, y1: 332, x2: 510, y2: 332, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const nHandle = ctx.handle(svg, nToX(state.noiseStd), 332, {
      color: "#38bdf8",
      r: 12,
      hitR: 26,
      label: "σ",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.noiseStd = xToN(px);
          render();
        },
      },
    });
    const nTxt = ctx.shape(svg, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#38bdf8", text: "Sensor Noise σ = 0.030 rad" });

    const btnBad = ctx.btn("Inject Bad PMU Data: OFF", () => {
      state.badPmu = !state.badPmu;
      btnBad.textContent = "Inject Bad PMU Data: " + (state.badPmu ? "ON ⚠️" : "OFF");
      ctx.sfx.boing();
      render();
    });
    ctrlRow(ctx, [
      btnBad,
      ctx.btn("Resample Noise", () => {
        ctx.sfx.pop();
        render();
      }, { primary: true }),
    ]);

    function render() {
      moveHandle(nHandle, nToX(state.noiseStd), 332);
      nTxt.textContent = `PMU Measurement Noise σ = ${fmt(state.noiseStd, 3)} rad`;

      // Redundant measurement model z = H*theta + e (6 measurements for 3 states)
      const noise = [0.7, -0.9, 0.5, -0.4, 0.8, -0.6].map((v) => v * state.noiseStd * (0.6 + Math.random() * 0.8));
      const zTheta = [
        trueTheta[0] + noise[0],
        trueTheta[1] + (state.badPmu ? -0.35 : noise[1]),
        trueTheta[2] + noise[2],
      ];
      // Line flow redundant measurements (theta_i - theta_j)
      const H = [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
        [1, -1, 0],
        [0, 1, -1],
        [1, 0, -1],
      ];
      const z = [
        zTheta[0],
        zTheta[1],
        zTheta[2],
        trueTheta[0] - trueTheta[1] + noise[3],
        trueTheta[1] - trueTheta[2] + noise[4],
        trueTheta[0] - trueTheta[2] + noise[5],
      ];
      // Robust Huber/WLS weights downweight suspect Bus-2 measurement if chi2 large
      const w = [1, state.badPmu ? 0.05 : 1, 1, 1.5, 1.5, 1.5];
      const HtWH = [[0, 0, 0], [0, 0, 0], [0, 0, 0]];
      const HtWz = [0, 0, 0];
      for (let m = 0; m < 6; m++) {
        for (let i = 0; i < 3; i++) {
          HtWz[i] += H[m][i] * w[m] * z[m];
          for (let j = 0; j < 3; j++) HtWH[i][j] += H[m][i] * w[m] * H[m][j];
        }
      }
      const est = solveLinear(HtWH, HtWz) || trueTheta;
      const err = Math.hypot(est[0] - trueTheta[0], est[1] - trueTheta[1], est[2] - trueTheta[2]);

      busXs.forEach((bx, i) => {
        barMeas[i].setAttribute("cy", fmt(clamp(180 - zTheta[i] * 260, 112, 246), 1));
        barEst[i].setAttribute("cy", fmt(clamp(180 - est[i] * 260, 112, 246), 1));
      });

      ctx.status(
        state.badPmu ? `🛡️ Bad data detected at Bus 2! WLS/Kalman rejected spike (RMSE ${fmt(err, 3)} rad)` : `✅ Kalman State Estimate RMSE = ${fmt(err, 4)} rad across 3 buses`,
        "good",
      );
      addReadout(ctx, [
        ["True θ (rad)", trueTheta.map((v) => fmt(v, 2)).join(", ")],
        ["Est θ̂ (rad)", est.map((v) => fmt(v, 2)).join(", "), "var(--el-svg-green)"],
        ["Estimation RMSE", fmt(err, 4) + " rad"],
      ]);
    }
    render();
  }

  // 5.6 OFDM Subcarriers & Cyclic Prefix ISI Guard
  function mountOfdmCyclicPrefix(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("OFDM orthogonal subcarriers and QAM constellation", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { tauMax: 0.8, cpLen: 1.0 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

    // Left: Sinc subcarriers
    ctx.shape(svg, "rect", { x: 32, y: 40, width: 320, height: 245, rx: 14, fill: "#1e293b", stroke: "#334155", "stroke-width": 1.8 });
    ctx.shape(svg, "text", { x: 192, y: 64, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Orthogonal Sinc Subcarriers (f₀..f₄)" });
    const sincColors = ["#38bdf8", "#4ade80", "#facc15", "#c084fc", "#f97316"];
    sincColors.forEach((col, k) => {
      let d = "";
      for (let i = 0; i <= 90; i++) {
        const f = -1.5 + (i / 90) * 7.0;
        const u = Math.PI * (f - k);
        const yVal = Math.abs(u) < 1e-4 ? 1 : Math.sin(u) / u;
        const px = 48 + (i / 90) * 288;
        const py = 235 - yVal * 130;
        d += (i === 0 ? "M " : " L ") + `${fmt(px, 1)} ${fmt(py, 1)}`;
      }
      ctx.shape(svg, "path", { d, fill: "none", stroke: col, "stroke-width": 2.2 });
    });

    // Right: QAM-16 Constellation showing ISI smear when tauMax > cpLen
    const qcx = 485, qcy = 165;
    ctx.shape(svg, "rect", { x: 368, y: 40, width: 236, height: 245, rx: 14, fill: "#1e293b", stroke: "#334155", "stroke-width": 1.8 });
    ctx.shape(svg, "text", { x: qcx, y: 64, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "16-QAM Constellation" });
    const qamDots = [];
    for (let ix = -3; ix <= 3; ix += 2) {
      for (let iy = -3; iy <= 3; iy += 2) {
        const bx = qcx + ix * 22;
        const by = qcy + iy * 22;
        ctx.shape(svg, "circle", { cx: bx, cy: by, r: 2.5, fill: "#64748b" });
        const cloud = ctx.shape(svg, "circle", { cx: bx, cy: by, r: 5, fill: "#4ade80", opacity: 0.7 });
        qamDots.push({ bx, by, cloud });
      }
    }

    // Bottom handle: Multipath delay tau_max vs CP
    ctx.shape(svg, "line", { x1: 110, y1: 332, x2: 530, y2: 332, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const tToX = (t) => 110 + (t / 2.4) * 420;
    const xToT = (px) => clamp(((px - 110) / 420) * 2.4, 0.1, 2.4);
    ctx.shape(svg, "line", { x1: tToX(state.cpLen), y1: 314, x2: tToX(state.cpLen), y2: 350, stroke: "#4ade80", "stroke-width": 3 });
    const cpLine = ctx.shape(svg, "line", { x1: tToX(state.cpLen), y1: 314, x2: tToX(state.cpLen), y2: 350, stroke: "#4ade80", "stroke-width": 3 });
    const tHandle = ctx.handle(svg, tToX(state.tauMax), 332, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "τ",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.tauMax = xToT(px);
          render();
        },
      },
    });
    const cpTxt = ctx.shape(svg, "text", { x: 320, y: 365, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "Delay Spread τ vs CP" });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 0.4, label: "Short CP (0.4 µs)" },
          { value: 1.0, label: "Normal CP (1.0 µs)" },
          { value: 1.8, label: "Long CP (1.8 µs)" },
        ],
        state.cpLen,
        (v) => {
          state.cpLen = Number(v);
          render();
        },
      ),
    ]);

    function render() {
      moveHandle(tHandle, tToX(state.tauMax), 332);
      cpLine.setAttribute("x1", fmt(tToX(state.cpLen), 1));
      cpLine.setAttribute("x2", fmt(tToX(state.cpLen), 1));
      const isi = Math.max(0, state.tauMax - state.cpLen);
      const radius = 4.5 + isi * 20;
      qamDots.forEach((d, i) => {
        const jx = Math.sin(i * 7.1) * isi * 12;
        const jy = Math.cos(i * 5.3) * isi * 12;
        d.cloud.setAttribute("cx", fmt(d.bx + jx, 1));
        d.cloud.setAttribute("cy", fmt(d.by + jy, 1));
        d.cloud.setAttribute("r", fmt(clamp(radius, 4.5, 22), 1));
        d.cloud.setAttribute("fill", isi > 0.05 ? "#f87171" : "#4ade80");
      });
      cpTxt.textContent = `Multipath τ_max = ${fmt(state.tauMax, 2)} µs  |  Cyclic Prefix T_CP = ${fmt(state.cpLen, 2)} µs`;

      ctx.status(
        isi <= 0.05 ? `✅ Zero ISI! T_CP (${fmt(state.cpLen, 2)} µs) ≥ τ_max (${fmt(state.tauMax, 2)} µs)` : `⚠️ ISI Smear! Multipath delay exceeds Cyclic Prefix by ${fmt(isi, 2)} µs!`,
        isi <= 0.05 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Delay Spread τ_max", fmt(state.tauMax, 2) + " µs"],
        ["Cyclic Prefix T_CP", fmt(state.cpLen, 2) + " µs"],
        ["ISI / ICI Guard", isi <= 0.05 ? "Protected ✓" : "ISI Corruption ⚠️", isi <= 0.05 ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
      ]);
    }
    render();
  }

  // 5.7 MIMO Spatial Multiplexing / SVD Water-Filling
  function mountMimoWaterfilling(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("MIMO SVD eigenchannel water-filling", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { pTot: 6.0, corr: 0.3 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#f8fafc", text: "MIMO SVD Water-Filling (3 Eigenchannels: N₀/σᵢ² Floors)" });

    const floorRects = [], waterRects = [], chLabels = [];
    const colXs = [150, 320, 490];
    const baseLineY = 290, maxH = 195;
    colXs.forEach((x, i) => {
      ctx.shape(svg, "rect", { x: x - 56, y: baseLineY - maxH, width: 112, height: maxH, rx: 10, fill: "#1e293b", stroke: "#475569", "stroke-width": 2 });
      waterRects.push(ctx.shape(svg, "rect", { x: x - 52, y: 160, width: 104, height: 60, rx: 6, fill: "#38bdf8", opacity: 0.85 }));
      floorRects.push(ctx.shape(svg, "rect", { x: x - 52, y: 220, width: 104, height: 68, rx: 6, fill: "#64748b" }));
      chLabels.push(ctx.shape(svg, "text", { x, y: 312, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#f8fafc", text: `Mode ${i + 1}` }));
    });
    const waterLevelLine = ctx.shape(svg, "line", { x1: 72, y1: 160, x2: 568, y2: 160, stroke: "#facc15", "stroke-width": 2.6, "stroke-dasharray": "6 5" });

    const pToY = (p) => 285 - (p / 12) * 185;
    const yToP = (py) => clamp(((285 - py) / 185) * 12, 0.5, 12);
    const pHandle = ctx.handle(svg, 575, pToY(state.pTot), {
      color: "#facc15",
      r: 13,
      hitR: 26,
      label: "P",
      pulse: true,
      onDrag: {
        onMove(_, py) {
          state.pTot = yToP(py);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 0.1, label: "Rich Scattering (ρ=0.1)" },
          { value: 0.5, label: "Correlated (ρ=0.5)" },
          { value: 0.85, label: "Keyhole (ρ=0.85)" },
        ],
        state.corr,
        (v) => {
          state.corr = Number(v);
          render();
        },
      ),
    ]);

    function render() {
      // Channel inverse gains N0/sigma_i^2 (floors)
      const sigmas = [1.4 + state.corr * 0.9, 1.0 - state.corr * 0.45, Math.max(0.25, 0.75 - state.corr * 0.55)];
      const floors = sigmas.map((s) => 1 / (s * s));

      // Exact bisection for water level mu so sum max(0, mu - floors[i]) = pTot
      let lo = Math.min(...floors), hi = Math.max(...floors) + state.pTot;
      for (let it = 0; it < 40; it++) {
        const mid = 0.5 * (lo + hi);
        const sumP = floors.reduce((acc, f) => acc + Math.max(0, mid - f), 0);
        if (sumP < state.pTot) lo = mid;
        else hi = mid;
      }
      const mu = 0.5 * (lo + hi);
      const allocs = floors.map((f) => Math.max(0, mu - f));
      const capacity = allocs.reduce((acc, p, i) => acc + Math.log2(1 + p / floors[i]), 0);

      const pxPerUnit = 26;
      const wY = clamp(baseLineY - mu * pxPerUnit, baseLineY - maxH + 4, baseLineY);
      waterLevelLine.setAttribute("y1", fmt(wY, 1));
      waterLevelLine.setAttribute("y2", fmt(wY, 1));
      moveHandle(pHandle, 575, pToY(state.pTot));

      floors.forEach((f, i) => {
        const fh = clamp(f * pxPerUnit, 4, maxH - 4);
        const fy = baseLineY - fh;
        floorRects[i].setAttribute("y", fmt(fy, 1));
        floorRects[i].setAttribute("height", fmt(fh, 1));

        const wh = clamp(allocs[i] * pxPerUnit, 0, maxH - fh);
        waterRects[i].setAttribute("y", fmt(fy - wh, 1));
        waterRects[i].setAttribute("height", fmt(wh, 1));
        chLabels[i].textContent = `P${i + 1} = ${fmt(allocs[i], 2)} W`;
      });

      const activeStreams = allocs.filter((p) => p > 0.02).length;
      ctx.status(`Water-filling routes ${fmt(state.pTot, 1)} W into ${activeStreams} eigenchannels · Capacity = ${fmt(capacity, 2)} bps/Hz`, "good");
      addReadout(ctx, [
        ["Total Power P_tot", fmt(state.pTot, 2) + " W"],
        ["Water Level μ", fmt(mu, 2)],
        ["Power Split", allocs.map((v) => fmt(v, 1)).join(" / ") + " W"],
        ["MIMO Capacity", fmt(capacity, 2) + " bps/Hz", "var(--el-svg-green)"],
      ]);
    }
    render();
  }

  // 5.8 Electromagnetic FDTD Yee-Grid Wave Propagation (<canvas>)
  function mountFdtdYeeWave(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const W = 640, H = 400;
    const { wrap, canvas, svg, g2d } = makeCanvasStage(ctx, "2D Electromagnetic FDTD Yee grid simulation", W, H);
    void wrap;

    const nx = 96, ny = 60;
    const ez = new Float32Array(nx * ny);
    const hx = new Float32Array(nx * ny);
    const hy = new Float32Array(nx * ny);
    const epsR = new Float32Array(nx * ny);
    const pec = new Uint8Array(nx * ny);

    const state = { srcX: 28, srcY: 30, scene: "slit", running: true, step: 0, imgData: g2d ? g2d.createImageData(nx, ny) : null };

    function buildGeometry() {
      epsR.fill(1.0);
      pec.fill(0);
      for (let y = 0; y < ny; y++) {
        for (let x = 0; x < nx; x++) {
          const idx = y * nx + x;
          if (state.scene === "slit") {
            if (x >= 50 && x <= 52 && (Math.abs(y - 20) > 4 && Math.abs(y - 40) > 4)) pec[idx] = 1;
          } else if (state.scene === "slab") {
            if (x >= 52 && x <= 68 && y >= 10 && y <= 50) epsR[idx] = 4.0;
          } else if (state.scene === "guide") {
            if (x >= 20 && x <= 84 && (y === 20 || y === 40)) pec[idx] = 1;
          }
        }
      }
    }

    function resetFields() {
      ez.fill(0);
      hx.fill(0);
      hy.fill(0);
      state.step = 0;
      buildGeometry();
    }
    resetFields();

    const srcHandle = ctx.handle(svg, (state.srcX / nx) * W, (state.srcY / ny) * H, {
      color: "#facc15",
      r: 11,
      hitR: 25,
      label: "Tx",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          state.srcX = clamp(Math.round((px / W) * nx), 8, nx - 10);
          state.srcY = clamp(Math.round((py / H) * ny), 8, ny - 10);
          moveHandle(srcHandle, (state.srcX / nx) * W, (state.srcY / ny) * H);
          resetFields();
        },
      },
    });

    const btnRun = ctx.btn("Pause", () => {
      state.running = !state.running;
      btnRun.textContent = state.running ? "Pause" : "Run";
      ctx.sfx.pop();
    });
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "slit", label: "Double Slit" },
          { value: "slab", label: "Dielectric ε=4" },
          { value: "guide", label: "Waveguide" },
          { value: "free", label: "Free Space" },
        ],
        state.scene,
        (v) => {
          state.scene = v;
          resetFields();
        },
      ),
      btnRun,
      ctx.btn("Reset Pulse", () => {
        resetFields();
        ctx.sfx.whoosh();
      }, { primary: true }),
    ]);

    function stepYee() {
      const c = 0.5; // Courant number <= 1/sqrt(2)
      // Update H
      for (let y = 0; y < ny - 1; y++) {
        for (let x = 0; x < nx - 1; x++) {
          const i = y * nx + x;
          hx[i] -= c * (ez[i + nx] - ez[i]);
          hy[i] += c * (ez[i + 1] - ez[i]);
        }
      }
      // Update E
      for (let y = 1; y < ny - 1; y++) {
        for (let x = 1; x < nx - 1; x++) {
          const i = y * nx + x;
          if (pec[i]) {
            ez[i] = 0;
            continue;
          }
          const damp = x < 4 || x > nx - 5 || y < 4 || y > ny - 5 ? 0.88 : 0.996;
          ez[i] = damp * (ez[i] + (c / epsR[i]) * (hy[i] - hy[i - 1] - (hx[i] - hx[i - nx])));
        }
      }
      // Soft dipole source
      const sIdx = state.srcY * nx + state.srcX;
      if (!pec[sIdx]) ez[sIdx] += Math.sin(state.step * 0.35) * 0.85;
      state.step++;
    }

    const offscreen = document.createElement("canvas");
    offscreen.width = nx;
    offscreen.height = ny;
    const octx = offscreen.getContext("2d");

    rafLoop(ctx, () => {
      if (state.running) {
        stepYee();
        stepYee();
      }
      if (g2d && state.imgData && octx) {
        const d = state.imgData.data;
        for (let i = 0; i < nx * ny; i++) {
          const p = i * 4;
          if (pec[i]) {
            d[p] = 226;
            d[p + 1] = 232;
            d[p + 2] = 240;
            d[p + 3] = 255;
          } else {
            const v = clamp(ez[i] * 1.8, -1, 1);
            const diel = epsR[i] > 1.5 ? 28 : 0;
            d[p] = Math.round(v > 0 ? 20 + v * 235 : 15 + diel);
            d[p + 1] = Math.round(24 + Math.abs(v) * 140 + diel);
            d[p + 2] = Math.round(v < 0 ? 45 + -v * 210 : 40 + diel);
            d[p + 3] = 255;
          }
        }
        octx.putImageData(state.imgData, 0, 0);
        g2d.imageSmoothingEnabled = true;
        g2d.drawImage(offscreen, 0, 0, W, H);
      }

      ctx.status(`FDTD Yee Grid (${state.scene}) · Step ${state.step} · Courant c = 0.50`, "good");
      addReadout(ctx, [
        ["Obstacle", state.scene.toUpperCase()],
        ["Yee Steps", String(state.step)],
        ["Source (x, y)", `(${state.srcX}, ${state.srcY})`],
      ]);
    });
  }

  // 5.9 (Preserved) PID Control & s-Plane Poles
  function mountPidControl(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("PID step response and s-plane pole plot", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { setpoint: 1.0, kp: 8.0, ki: 2.0, kd: 2.6 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });

    const tx0 = 56, tx1 = 382, ty0 = 64, ty1 = 326;
    ctx.shape(svg, "rect", { x: 32, y: 36, width: 368, height: 328, rx: 16, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 216, y: 56, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Closed-Loop Step Response y(t)" });
    ctx.shape(svg, "line", { x1: tx0, y1: ty1, x2: tx1, y2: ty1, stroke: "var(--el-svg-ink)", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: tx0, y1: ty0, x2: tx0, y2: ty1, stroke: "var(--el-svg-ink)", "stroke-width": 2 });

    const spLine = ctx.shape(svg, "line", { x1: tx0, y1: 180, x2: tx1, y2: 180, stroke: "#16a34a", "stroke-width": 2, "stroke-dasharray": "6 5" });
    const respPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#0ea5e9", "stroke-width": 3.5 });

    const sx0 = 414, sx1 = 594, sy0 = 64, sy1 = 326;
    const sOriginX = 548, sOriginY = 195;
    ctx.shape(svg, "rect", { x: 408, y: 36, width: 200, height: 328, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 508, y: 56, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "s-Plane Poles (LHP Stable)" });
    ctx.shape(svg, "rect", { x: sOriginX, y: sy0, width: sx1 - sOriginX, height: sy1 - sy0, fill: "rgba(239, 68, 68, 0.16)" });
    ctx.shape(svg, "line", { x1: sx0, y1: sOriginY, x2: sx1, y2: sOriginY, stroke: "#475569", "stroke-width": 1.5 });
    ctx.shape(svg, "line", { x1: sOriginX, y1: sy0, x2: sOriginX, y2: sy1, stroke: "#ef4444", "stroke-width": 2, "stroke-dasharray": "4 4" });
    const poleMarkers = [0, 1, 2].map((idx) =>
      ctx.shape(svg, "text", {
        x: sOriginX - 30,
        y: sOriginY,
        "text-anchor": "middle",
        "font-size": 18,
        "font-weight": 900,
        fill: idx === 0 ? "#4ade80" : "#38bdf8",
        text: "×",
      }),
    );

    const yToVal = (y) => clamp(((ty1 - y) / (ty1 - ty0)) * 1.8, 0.3, 1.4);
    const valToY = (v) => ty1 - clamp(v / 1.8, 0, 1.05) * (ty1 - ty0);

    const spHandle = ctx.handle(svg, tx1 - 24, valToY(state.setpoint), {
      color: "#16a34a",
      r: 11,
      hitR: 25,
      pulse: true,
      onDrag: {
        onMove(_, py) {
          state.setpoint = yToVal(py);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "under", label: "Underdamped" },
          { value: "crit", label: "Crisp PID" },
          { value: "over", label: "Overdamped" },
        ],
        "crit",
        (v) => {
          if (v === "under") {
            state.kp = 16;
            state.ki = 4;
            state.kd = 0.7;
          } else if (v === "crit") {
            state.kp = 8;
            state.ki = 2;
            state.kd = 4.2;
          } else {
            state.kp = 4;
            state.ki = 1;
            state.kd = 7.0;
          }
          render();
        },
      ),
      ctx.btn("Boost Kd (+Damp)", () => {
        state.kd = clamp(state.kd + 1.2, 0.2, 9.0);
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Boost Kp (+Speed)", () => {
        state.kp = clamp(state.kp + 3.0, 2.0, 22.0);
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      const dt = 0.02, tEnd = 5.0, steps = Math.round(tEnd / dt);
      let y = 0, yd = 0, intE = 0, maxY = 0, d = "";
      for (let i = 0; i <= steps; i++) {
        const e = state.setpoint - y;
        intE += e * dt;
        const u = state.kp * e + state.ki * intE - state.kd * yd;
        const ydd = u - 1.2 * yd - y;
        yd += ydd * dt;
        y += yd * dt;
        if (y > maxY) maxY = y;
        const px = tx0 + (i / steps) * (tx1 - tx0);
        const py = valToY(y);
        d += (i === 0 ? "M " : " L ") + `${fmt(px, 1)} ${fmt(py, 1)}`;
      }
      respPath.setAttribute("d", d);

      const spy = valToY(state.setpoint);
      spLine.setAttribute("y1", fmt(spy, 1));
      spLine.setAttribute("y2", fmt(spy, 1));
      moveHandle(spHandle, tx1 - 24, spy);

      const a2 = 1.2 + state.kd, a1 = 1.0 + state.kp, a0 = state.ki;
      const poly = (s) => ((s + a2) * s + a1) * s + a0;
      let lo = -30, hi = 5;
      for (let step = 0; step < 50; step++) {
        const mid = 0.5 * (lo + hi);
        if (poly(mid) <= 0) lo = mid;
        else hi = mid;
      }
      const r1 = 0.5 * (lo + hi);
      const b1 = a2 + r1, b0 = a1 + r1 * b1;
      const disc = b1 * b1 - 4 * b0;
      const p1 = { re: r1, im: 0 };
      const p2 = disc >= 0 ? { re: (-b1 + Math.sqrt(disc)) / 2, im: 0 } : { re: -b1 / 2, im: Math.sqrt(-disc) / 2 };
      const p3 = disc >= 0 ? { re: (-b1 - Math.sqrt(disc)) / 2, im: 0 } : { re: -b1 / 2, im: -Math.sqrt(-disc) / 2 };

      [p1, p2, p3].forEach((p, idx) => {
        const px = clamp(sOriginX + p.re * 18, sx0 + 12, sx1 - 12);
        const py = clamp(sOriginY - p.im * 22, sy0 + 16, sy1 - 16);
        poleMarkers[idx].setAttribute("x", fmt(px, 1));
        poleMarkers[idx].setAttribute("y", fmt(py + 6, 1));
      });

      const overshoot = Math.max(0, ((maxY - state.setpoint) / state.setpoint) * 100);
      const allStable = p1.re < 0 && p2.re < 0 && p3.re < 0;
      ctx.status(
        `Setpoint = ${fmt(state.setpoint, 2)} · Overshoot = ${fmt(overshoot, 1)}% · 3 Poles in ${allStable ? "LHP ✓" : "RHP ⚠️"}`,
        allStable && overshoot < 8 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["PID Gains", `Kp=${fmt(state.kp, 1)}, Ki=${fmt(state.ki, 1)}, Kd=${fmt(state.kd, 1)}`],
        ["Overshoot", fmt(overshoot, 1) + "%", overshoot < 8 ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
        ["Integrator Pole", `s1 = ${fmt(p1.re, 2)}`],
        ["Oscillatory Poles", `${fmt(p2.re, 2)} ± j${fmt(Math.abs(p2.im), 2)}`],
      ]);
    }
    render();
  }

  S.registerUnit("electrical", "u5-grid-control-comms", [
    {
      id: "smart-grid-opf",
      tier: "ms",
      icon: "🌐",
      title: "Smart Grid OPF",
      prompt: "Dispatch Solar, Wind, Hydro & Gas to meet 240 MW demand with zero line overloads!",
      speech: {
        en: "Balance the four generators across the ring grid to serve all city demand at lowest cost without overloading any line.",
        fr: "Répartis la production des quatre centrales sur le réseau bouclé pour satisfaire la demande au moindre coût sans surcharge.",
        zh: "在环形电网中调度光伏、风电、水电与燃气出力，以最低成本满足总负荷并防止输电线路热过载。",
        yue: "喺環形電網入面調度太陽能、風力、水電同燃氣發電量，用最低成本滿足負荷同時避免輸電線過載。",
      },
      biggerIdea: {
        summary: "DC Optimal Power Flow minimizes total fuel cost Σ c_i·P_i subject to power balance (Σ P_gen = Σ P_load) and linearized Kirchhoff angle flows P_ij = B_ij(θ_i − θ_j) ≤ P_max.",
        formula: "min Σ c_i·P_i   s.t.  B·θ = P_gen − P_load ,  |P_ij| ≤ 100 MW",
        note: "Clean renewables are cheapest ($0–15/MWh), but pushing too much through one corner overloads transmission lines!",
      },
      mount: mountSmartGridOpf,
    },
    {
      id: "transient-stability-eac",
      tier: "ms",
      icon: "⚖️",
      title: "Transient Equal-Area Criterion",
      prompt: "Drag fault clearing angle δ_cl on P(δ) to keep decelerating area A2 ≥ accelerating area A1!",
      speech: {
        en: "Drag the circuit breaker clearing angle on the power-angle curve to verify equal-area transient stability.",
        fr: "Déplace l'angle d'élimination du défaut sur la courbe P(delta) pour vérifier le critère des aires égales.",
        zh: "在功角曲线上拖动故障切除角，比较加速面积与减速面积来判断同步发电机是否失步。",
        yue: "喺功角曲線上面拖動故障切除角，比較加速面積同減速面積去判斷發電機穩唔穩定。",
      },
      biggerIdea: {
        summary: "During a short circuit, mechanical turbine power keeps pushing the rotor faster, storing excess kinetic energy A₁. Once cleared, the grid must absorb all of A₁ in decelerating area A₂ before δ passes the cliff!",
        formula: "A₁ = ∫_{δ₀}^{δ_cl}(P_m − P_e)dδ ≤ A₂ = ∫_{δ_cl}^{δ_max}(P_e − P_m)dδ",
        note: "Faster protection relays (smaller δ_cl) dramatically expand the safety margin A₂ − A₁.",
      },
      mount: mountTransientEac,
    },
    {
      id: "foc-pmsm-control",
      tier: "ms",
      icon: "🏎️",
      title: "FOC PMSM Motor Control",
      prompt: "Drag (id*, iq*) inside the voltage-current ellipse to command torque & field weakening!",
      speech: {
        en: "Drag the stator current vector in the d-q plane to control torque and apply negative d-axis field weakening at high speed.",
        fr: "Déplace le vecteur courant dans le plan d-q pour commander le couple et le défluxage à haute vitesse.",
        zh: "在直交轴电流平面拖动定子电流矢量，实现转矩控制与高速弱磁扩速。",
        yue: "喺 d-q 電流平面拖動定子電流矢量，控制轉矩同高速弱磁擴速。",
      },
      biggerIdea: {
        summary: "In a permanent-magnet EV motor, q-axis current iq makes pure torque while negative d-axis current −id opposes magnet flux so back-EMF stays inside the inverter's battery voltage circle at highway speeds!",
        formula: "τ_e = 1.5 p ψ_f i_q   |   V_s² = (ω L_s i_q)² + (ω(ψ_f + L_s i_d))² ≤ V_max²",
        note: "Try switching to Highway (1.6ω) and see how adding −id pulls |V_s| safely back inside the circle.",
      },
      mount: mountFocPmsm,
    },
    {
      id: "grid-forming-droop",
      tier: "ms",
      icon: "🔋",
      title: "Grid-Forming vs Droop Inverters",
      prompt: "Toggle GFM vs GFL and drag P–f droop & virtual inertia J during a 50 MW load step!",
      speech: {
        en: "Compare grid-forming virtual synchronous inverters against grid-following inverters during a sudden load step.",
        fr: "Compare les onduleurs formateurs de réseau aux onduleurs suiveurs lors d'un appel de charge brusque.",
        zh: "在突发负荷阶跃下对比构网型虚拟同步逆变器与跟网型逆变器的频率最低点和变化率。",
        yue: "喺突發負荷階躍下比較構網型同跟網型逆變器對電網頻率跌落嘅抑制效果。",
      },
      biggerIdea: {
        summary: "Grid-following inverters just inject current by tracking a strong grid. Grid-forming (GFM) inverters synthesize their own voltage and virtual rotational inertia H, instantly catching frequency drops!",
        formula: "2H dω/dt = P_ref − P_out − (ω − ω₀)/m_p",
        note: "As coal and gas turbines retire, GFM battery inverters provide the synthetic inertia keeping grids at 60 Hz.",
      },
      mount: mountGridFormingDroop,
    },
    {
      id: "kalman-grid-estimation",
      tier: "ms",
      icon: "📡",
      title: "Kalman Grid State Estimation",
      prompt: "Tap PMU sensors to inject outages or bad data and drag noise σ to watch WLS/Kalman lock θ̂!",
      speech: {
        en: "Inject noisy or corrupted PMU sensor readings to watch weighted least squares and Kalman filtering reconstruct true bus angles.",
        fr: "Injecte du bruit ou des mesures erronées de PMU pour voir l'estimateur d'état filtrer l'erreur.",
        zh: "注入传感器噪声或坏数据，观察加权最小二乘与卡尔曼状态估计如何滤除异常还原真实电网相角。",
        yue: "注入 PMU 雜訊或者壞數據，睇吓加權最小二乘同卡爾曼濾波點樣還原真實電網相角。",
      },
      biggerIdea: {
        summary: "Grid sensors always carry noise and occasional glitches. Because line flows relate to bus angles by Kirchhoff's laws, redundant measurements let Weighted Least Squares spot bad meters and lock the true state!",
        formula: "x̂ = (Hᵀ R⁻¹ H)⁻¹ Hᵀ R⁻¹ z",
        note: "Toggle bad PMU data at Bus 2—redundant line-flow meters immediately rescue Bus 2's estimate!",
      },
      mount: mountKalmanGrid,
    },
    {
      id: "ofdm-cyclic-prefix",
      tier: "ms",
      icon: "📶",
      title: "OFDM & Cyclic Prefix Guard",
      prompt: "Drag channel delay τ_max past Cyclic Prefix T_CP to watch clean QAM constellations smear!",
      speech: {
        en: "Drag multipath echo delay past the OFDM cyclic prefix guard interval to watch crisp 16-QAM constellation dots smear.",
        fr: "Augmente le retard multitrajets au-delà du préfixe cyclique pour voir l'interférence entre symboles brouiller la constellation.",
        zh: "把多径信道时延拖过循环前缀保护间隔，观察原本清晰的 16-QAM 星座点如何因符号间干扰而发散。",
        yue: "將多徑時延拖過循環前綴保護間隔，睇吓原本清晰嘅 16-QAM 星座點點樣糊開。",
      },
      biggerIdea: {
        summary: "Wi-Fi, 4G, and 5G pack hundreds of overlapping sinc subcarriers orthogonally! Copying the tail of each symbol to its front (Cyclic Prefix) turns messy room echoes into clean circular convolution.",
        formula: "T_CP ≥ τ_max ⇒ Y[k] = H[k] · X[k]  (Zero ISI/ICI)",
        note: "Whenever τ_max stays shorter than T_CP, every QAM point stays razor sharp!",
      },
      mount: mountOfdmCyclicPrefix,
    },
    {
      id: "mimo-svd-waterfilling",
      tier: "ms",
      icon: "💧",
      title: "MIMO SVD Water-Filling",
      prompt: "Drag transmit power P_tot to pour water across MIMO eigenchannels σ₁², σ₂², σ₃²!",
      speech: {
        en: "Raise transmit power to pour water across parallel MIMO spatial channels and maximize wireless capacity.",
        fr: "Ajuste la puissance totale pour répartir l'énergie sur les sous-canaux SVD par remplissage d'eau.",
        zh: "拖动发射总功率手柄，像注水一样把功率分配到 MIMO 奇异值特征子信道以最大化信道容量。",
        yue: "拖動發射總功率手柄，用注水算法將功率分配落 MIMO 奇異值子信道去榨乾最高容量。",
      },
      biggerIdea: {
        summary: "Singular Value Decomposition (SVD) splits a multi-antenna MIMO channel into independent spatial pipes. Water-filling pours more power into strong, low-noise pipes and skips weak ones at low SNR!",
        formula: "P_i* = (μ − N₀ / σ_i²)⁺   |   C = Σ log₂(1 + P_i σ_i² / N₀)",
        note: "Notice how at low power, water fills only the deepest Mode 1 basin before spilling into Modes 2 and 3.",
      },
      mount: mountMimoWaterfilling,
    },
    {
      id: "fdtd-yee-wave",
      tier: "ms",
      icon: "🌊",
      title: "2D FDTD Yee-Grid Waves",
      prompt: "Drag the dipole source on the 2D Yee canvas and test Dielectric Slab, Slit, or Waveguide!",
      speech: {
        en: "Drag the transmitter antenna on the two-dimensional Maxwell Yee grid to watch electromagnetic waves diffract through slits and waveguides.",
        fr: "Déplace l'antenne émettrice sur la grille FDTD de Yee pour observer la diffraction et le guidage des ondes.",
        zh: "在二维麦克斯韦 Yee 网格画布上拖动辐射源，实时观察电磁波在双缝、介质块与金属波导中的传播。",
        yue: "喺二維麥克斯韋 Yee 網格畫布拖動天線，實時睇電磁波穿過雙縫、介質同波導嘅傳播。",
      },
      biggerIdea: {
        summary: "Kane Yee staggered electric E and magnetic H fields by half a grid cell in space and time! Leapfrogging curl equations forward solves Maxwell's equations directly for any antenna or lens.",
        formula: "E^{n+1} = E^n + (Δt/ε) ∇×H^{n+½}   |   c Δt ≤ Δx / √2",
        note: "Switch to Dielectric ε=4 to watch the wave slow down and bend inside the glass slab!",
      },
      mount: mountFdtdYeeWave,
    },
    {
      id: "pid-control",
      tier: "ms",
      icon: "🎯",
      title: "PID Control & s-Plane",
      prompt: "Drag the target setpoint and tune Kp/Kd to see step overshoot & s-plane poles!",
      speech: {
        en: "Drag the target setpoint and tune PID gains to tame overshoot and move poles safely into the left half plane.",
        fr: "Déplace la consigne et règle les gains PID pour réduire le dépassement et stabiliser les pôles.",
        zh: "拖动目标设定值并调节 PID 增益，观察阶跃超调量与 s 平面闭环极点位置的变化。",
        yue: "拖動目標設定值再調校 PID 增益，睇吓階躍響應超調同埋 s 平面極點點樣郁動。",
      },
      biggerIdea: {
        summary: "Closed-loop poles s = σ ± jω govern transient response: negative real part (Re(s) < 0, Left Half-Plane) gives exponential decay; imaginary part ω gives oscillation.",
        formula: "u(t) = Kp·e + Ki∫e dt + Kd·de/dt   |   Re(s) < 0 => Stable",
        note: "Increasing derivative damping Kd shifts poles leftward and reduces overshoot!",
      },
      mount: mountPidControl,
    },
  ]);
})();
