/* Unit 4 (Undergraduate): Linear Systems, Laplace, Sturm-Liouville, Heat, Wave & Nonlinear Cycles — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const D = window.DiffEqLab;
  const { clamp, fmt, wrapCtx, setStatus, moveHandle, addReadout, ctrlRow, buildClippedPath, drawPlotAxes, rk4Step, canvasStage } = D;

  // 1. UG: Linear Systems Trace-Determinant Zoo
  function mountLinearSystemsTraceDet(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Trace-determinant stability plane and live 2D linear phase portrait", "0 0 640 400");
    ctx.stage.append(svg);

    let tau = -1.2; // tr(A) in [-3, 3]
    let delta = 1.6; // det(A) in [-2.5, 3]

    const tdBox = { x0: 28, y0: 36, w: 268, h: 320 };
    const phBox = { x0: 316, y0: 36, w: 296, h: 320 };
    const tauMin = -3, tauMax = 3, detMin = -2.5, detMax = 3.0;
    const tdToPx = (t, d) => [
      tdBox.x0 + ((t - tauMin) / (tauMax - tauMin)) * tdBox.w,
      tdBox.y0 + tdBox.h - ((d - detMin) / (detMax - detMin)) * tdBox.h,
    ];
    const pxToTd = (px, py) => [
      clamp(Math.round((tauMin + ((px - tdBox.x0) / tdBox.w) * (tauMax - tauMin)) * 10) / 10, -2.9, 2.9),
      clamp(Math.round((detMin + ((tdBox.y0 + tdBox.h - py) / tdBox.h) * (detMax - detMin)) * 10) / 10, -2.3, 2.9),
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hTD = ctx.handle(handleLayer, ...tdToPx(tau, delta), {
      color: "var(--de-amber)", r: 12, hitR: 25, label: "A", pulse: true,
      attrs: { "aria-label": "Drag trace and determinant (tau, delta)" },
      onDrag: {
        onMove: (px, py) => {
          [tau, delta] = pxToTd(px, py);
          ctx.sfx.tone(240 + (delta + 2.5) * 40, 0.04);
          render();
        },
      },
    });

    function classify() {
      const disc = tau * tau - 4 * delta;
      if (delta < -0.05) return { name: "Saddle (Unstable)", col: "var(--de-coral)" };
      if (Math.abs(delta) <= 0.05) return { name: "Line of Equilibria", col: "var(--de-muted)" };
      if (Math.abs(tau) < 0.08) return { name: "Center (Neutrally Stable)", col: "var(--de-blue)" };
      if (disc < -0.05) return { name: tau < 0 ? "Stable Spiral" : "Unstable Spiral", col: tau < 0 ? "var(--de-mint)" : "var(--de-coral)" };
      return { name: tau < 0 ? "Stable Sink Node" : "Unstable Source Node", col: tau < 0 ? "var(--de-mint)" : "var(--de-coral)" };
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, tdBox, { xCols: 6, yRows: 5, xLabel: "τ = tr(A)", yLabel: "Δ = det(A)" });
      const [ztx, zty] = tdToPx(0, 0);
      ctx.shape(drawLayer, "line", { x1: tdBox.x0, y1: zty, x2: tdBox.x0 + tdBox.w, y2: zty, stroke: "var(--de-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: ztx, y1: tdBox.y0, x2: ztx, y2: tdBox.y0 + tdBox.h, stroke: "var(--de-axis)", "stroke-width": 1.6 });

      // Parabola Δ = τ^2 / 4
      const parPts = [];
      for (let i = 0; i <= 80; i++) {
        const t = tauMin + (i / 80) * (tauMax - tauMin);
        parPts.push(tdToPx(t, 0.25 * t * t));
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(parPts, tdBox.x0, tdBox.y0, tdBox.x0 + tdBox.w, tdBox.y0 + tdBox.h),
        fill: "none", stroke: "var(--de-violet)", "stroke-width": 2.4, "stroke-dasharray": "5 4",
      });

      // Right phase portrait for canonical companion matrix [[0, 1], [-delta, tau]]
      drawPlotAxes(ctx, drawLayer, phBox, { xCols: 6, yRows: 6, xLabel: "x₁", yLabel: "x₂" });
      const cx = phBox.x0 + phBox.w / 2, cy = phBox.y0 + phBox.h / 2;
      const toPh = (x, y) => [cx + (x / 3) * (phBox.w / 2), cy - (y / 3) * (phBox.h / 2)];
      ctx.shape(drawLayer, "line", { x1: phBox.x0, y1: cy, x2: phBox.x0 + phBox.w, y2: cy, stroke: "var(--de-axis)", "stroke-width": 1.2 });
      ctx.shape(drawLayer, "line", { x1: cx, y1: phBox.y0, x2: cx, y2: phBox.y0 + phBox.h, stroke: "var(--de-axis)", "stroke-width": 1.2 });

      const info = classify();
      const seeds = [[1.8, 0.6], [-1.8, -0.6], [0.8, -1.8], [-0.8, 1.8], [1.4, -1.2], [-1.4, 1.2]];
      for (const [sx0, sy0] of seeds) {
        const pts = [];
        let x = sx0, y = sy0;
        for (let k = 0; k < 110; k++) {
          pts.push(toPh(x, y));
          [x, y] = rk4Step((_, [xx, yy]) => [yy, -delta * xx + tau * yy], 0, [x, y], 0.04);
          if (Math.hypot(x, y) > 8 || Math.hypot(x, y) < 0.02) break;
        }
        const d = buildClippedPath(pts, phBox.x0, phBox.y0, phBox.x0 + phBox.w, phBox.y0 + phBox.h);
        if (d) ctx.shape(drawLayer, "path", { d, fill: "none", stroke: info.col, "stroke-width": 2.4, opacity: 0.85 });
      }
      ctx.shape(drawLayer, "circle", { cx, cy, r: 4.5, fill: info.col });

      moveHandle(hTD, ...tdToPx(tau, delta));
      const disc = tau * tau - 4 * delta;
      addReadout(ctx, [
        ["Type", info.name, info.col],
        ["τ / Δ", `${fmt(tau, 1)} / ${fmt(delta, 1)}`],
        ["Discriminant τ²−4Δ", fmt(disc, 2)],
      ]);
      setStatus(ctx, `${info.name} (τ=${fmt(tau, 1)}, Δ=${fmt(delta, 1)})`);
    }

    const presetChips = ctx.chipGroup(
      [
        ["-1.2|1.6", "Spiral Sink"],
        ["0|1.6", "Center"],
        ["-2.4|1", "Sink Node"],
        ["0|-1.5", "Saddle"],
      ],
      "-1.2|1.6",
      (v) => { const [t, d] = v.split("|").map(Number); tau = t; delta = d; render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { tau = -1.2; delta = 1.6; presetChips.setValue("-1.2|1.6"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [presetChips, resetBtn]);
    render();
  }

  // 2. UG: Matrix Exponential e^{At}
  function mountMatrixExponentialFlow(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Unit square deforming under matrix exponential flow e^(At)", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "rot"; // "rot" | "shear" | "saddle"
    let t = 0.7;
    const plot = { x0: 66, y0: 32, w: 508, h: 280 };
    const tToX = (val) => 176 + (val / 2.5) * 380;
    const xToT = (px) => clamp(Math.round(((px - 176) / 380) * 2.5 * 20) / 20, 0, 2.5);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hTime = ctx.handle(handleLayer, tToX(t), 348, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "t", pulse: true,
      attrs: { "aria-label": "Scrub flow time t" },
      onDrag: { onMove: (px) => { t = xToT(px); ctx.sfx.tone(220 + t * 90, 0.04); render(); } },
    });

    function expMat(time) {
      if (mode === "rot") {
        const sc = Math.exp(-0.25 * time);
        const c = Math.cos(1.6 * time), s = Math.sin(1.6 * time);
        return [[sc * c, -sc * s], [sc * s, sc * c]];
      }
      if (mode === "shear") {
        return [[1, 1.3 * time], [0, 1]];
      }
      return [[Math.exp(0.65 * time), 0], [0, Math.exp(-0.65 * time)]];
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 8, yRows: 5, xLabel: "x₁", yLabel: "x₂" });
      const cx = plot.x0 + plot.w / 2, cy = plot.y0 + plot.h / 2;
      const sc = 56;
      const toPx = ([x, y]) => [cx + x * sc, cy - y * sc];
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: cy, x2: plot.x0 + plot.w, y2: cy, stroke: "var(--de-axis)", "stroke-width": 1.2 });
      ctx.shape(drawLayer, "line", { x1: cx, y1: plot.y0, x2: cx, y2: plot.y0 + plot.h, stroke: "var(--de-axis)", "stroke-width": 1.2 });

      const base = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      const M = expMat(t);
      const apply = ([x, y]) => [M[0][0] * x + M[0][1] * y, M[1][0] * x + M[1][1] * y];

      const origPoly = base.map(toPx).map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");
      ctx.shape(drawLayer, "polygon", { points: origPoly, fill: "none", stroke: "var(--de-grid)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      const trans = base.map(apply);
      const transPoly = trans.map(toPx).map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");
      ctx.shape(drawLayer, "polygon", { points: transPoly, fill: "var(--de-mint-fill)", stroke: "var(--de-mint)", "stroke-width": 3 });

      const det = M[0][0] * M[1][1] - M[0][1] * M[1][0];
      const trA = mode === "rot" ? -0.5 : 0;

      ctx.shape(drawLayer, "rect", { x: 66, y: 324, width: 508, height: 50, rx: 14, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.3 });
      ctx.shape(drawLayer, "text", { x: 82, y: 353, "font-size": 13, "font-weight": 800, fill: "var(--de-amber)" }, `Time t = ${fmt(t, 2)}`);
      ctx.shape(drawLayer, "line", { x1: 176, y1: 348, x2: 556, y2: 348, stroke: "var(--de-grid)", "stroke-width": 6, "stroke-linecap": "round" });

      moveHandle(hTime, tToX(t), 348);
      addReadout(ctx, [
        ["Area det(e^{At})", fmt(det, 3), "var(--de-mint)"],
        ["Liouville e^{tr(A)t}", fmt(Math.exp(trA * t), 3), "var(--de-blue)"],
        ["Flow Time t", fmt(t, 2)],
      ]);
      setStatus(ctx, `det(e^{At}) = ${fmt(det, 3)} matches e^{tr(A)t} = ${fmt(Math.exp(trA * t), 3)}!`);
    }

    const modeChips = ctx.chipGroup(
      [
        ["rot", "🌀 Spiral Rotate"],
        ["shear", "📐 Shear (Area 1)"],
        ["saddle", "✖️ Saddle Stretch"],
      ],
      mode,
      (v) => { mode = v; render(); },
    );
    const resetBtn = ctx.btn("↺ t = 0", () => { t = 0; ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [modeChips, resetBtn]);
    render();
  }

  // 3. UG: Laplace Poles & Dirac Impulse Kicks
  function mountLaplacePolesDirac(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Complex s-plane pole placement and time-domain impulse response", "0 0 640 400");
    ctx.stage.append(svg);

    let sigma = -0.45;
    let omega = 2.6;
    let tKick = 0.0;

    const sBox = { x0: 28, y0: 34, w: 236, h: 326 };
    const tBox = { x0: 282, y0: 34, w: 332, h: 326 };
    const sigMin = -2, sigMax = 0.8, omMin = -5, omMax = 5;
    const sToPx = (s, w) => [
      sBox.x0 + ((s - sigMin) / (sigMax - sigMin)) * sBox.w,
      sBox.y0 + sBox.h / 2 - (w / omMax) * (sBox.h / 2 - 14),
    ];
    const pxToS = (px, py) => [
      clamp(Math.round((sigMin + ((px - sBox.x0) / sBox.w) * (sigMax - sigMin)) * 20) / 20, -1.9, 0.55),
      clamp(Math.round((((sBox.y0 + sBox.h / 2 - py) / (sBox.h / 2 - 14)) * omMax) * 10) / 10, 0.2, 4.6),
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hPole = ctx.handle(handleLayer, ...sToPx(sigma, omega), {
      color: "var(--de-coral)", r: 12, hitR: 25, label: "s", pulse: true,
      attrs: { "aria-label": "Drag Laplace pole in s-plane" },
      onDrag: {
        onMove: (px, py) => {
          [sigma, omega] = pxToS(px, py);
          ctx.sfx.tone(220 + omega * 45, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, sBox, { xCols: 4, yRows: 6, xLabel: "Re(s)=σ", yLabel: "Im(s)=ω" });
      const [zsx, zsy] = sToPx(0, 0);
      ctx.shape(drawLayer, "rect", { x: zsx, y: sBox.y0, width: sBox.x0 + sBox.w - zsx, height: sBox.h, fill: "var(--de-coral-fill)", opacity: 0.45 });
      ctx.shape(drawLayer, "line", { x1: zsx, y1: sBox.y0, x2: zsx, y2: sBox.y0 + sBox.h, stroke: "var(--de-coral)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "line", { x1: sBox.x0, y1: zsy, x2: sBox.x0 + sBox.w, y2: zsy, stroke: "var(--de-axis)", "stroke-width": 1.3 });

      const [px1, py1] = sToPx(sigma, omega);
      const [, py2] = sToPx(sigma, -omega);
      ctx.shape(drawLayer, "text", { x: px1, y: py2 + 5, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--de-coral)" }, "×");

      drawPlotAxes(ctx, drawLayer, tBox, { xCols: 6, yRows: 4, xLabel: "Time t", yLabel: "Impulse h(t)" });
      const tMid = tBox.y0 + tBox.h / 2;
      ctx.shape(drawLayer, "line", { x1: tBox.x0, y1: tMid, x2: tBox.x0 + tBox.w, y2: tMid, stroke: "var(--de-axis)", "stroke-width": 1.3 });

      const tMax = 6.0;
      const pts = [];
      for (let i = 0; i <= 180; i++) {
        const t = (i / 180) * tMax;
        const dt = t - tKick;
        const val = dt < 0 ? 0 : Math.exp(sigma * dt) * Math.sin(omega * dt);
        pts.push([tBox.x0 + (t / tMax) * tBox.w, tMid - clamp(val, -2.5, 2.5) * 58]);
      }
      const col = sigma < -0.04 ? "var(--de-mint)" : sigma > 0.04 ? "var(--de-coral)" : "var(--de-blue)";
      ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, tBox.x0, tBox.y0, tBox.x0 + tBox.w, tBox.y0 + tBox.h), fill: "none", stroke: col, "stroke-width": 3.2 });

      if (tKick > 0.05) {
        const kx = tBox.x0 + (tKick / tMax) * tBox.w;
        ctx.shape(drawLayer, "line", { x1: kx, y1: tMid, x2: kx, y2: tBox.y0 + 36, stroke: "var(--de-amber)", "stroke-width": 2.6 });
        ctx.shape(drawLayer, "text", { x: kx + 6, y: tBox.y0 + 48, "font-size": 12, "font-weight": 800, fill: "var(--de-amber)" }, "δ(t−t₀)");
      }

      moveHandle(hPole, px1, py1);
      addReadout(ctx, [
        ["Poles s", `${fmt(sigma, 2)} ± j${fmt(omega, 1)}`, col],
        ["Stability", sigma < -0.04 ? "Stable (LHP) ✓" : sigma > 0.04 ? "Unstable (RHP)!" : "Marginal (jω)"],
        ["Dirac Kick", `t₀ = ${fmt(tKick, 1)} s`, "var(--de-amber)"],
      ]);
      setStatus(ctx, sigma < 0 ? `LHP pole σ=${fmt(sigma, 2)}: impulse decays smoothly` : `RHP pole σ=${fmt(sigma, 2)}: impulse grows!`);
    }

    const kickChips = ctx.chipGroup(
      [
        ["0", "δ(t) @ t=0"],
        ["1.5", "δ(t−1.5) Kick"],
      ],
      "0",
      (v) => { tKick = Number(v); render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { sigma = -0.45; omega = 2.6; tKick = 0; kickChips.setValue("0"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [kickChips, resetBtn]);
    render();
  }

  // 4. UG: Sturm-Liouville Eigenmodes
  function mountSturmLiouvilleModes(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Sturm-Liouville boundary eigenmodes y_n(x) and node counts", "0 0 640 400");
    ctx.stage.append(svg);

    let modeN = 2;
    let bc = "dd"; // "dd" Dirichlet-Dirichlet | "dn" Dirichlet-Neumann | "nn" Neumann-Neumann
    let phase = 0;
    let playing = true;
    let rafId = 0;
    let lastTs = 0;

    const plot = { x0: 56, y0: 42, w: 540, h: 294 };
    const yMid = plot.y0 + plot.h / 2;

    const drawLayer = ctx.shape(svg, "g", { class: "de-clickable" });
    drawLayer.addEventListener("click", () => {
      modeN = (modeN % 5) + 1;
      ctx.sfx.tone(220 + modeN * 55, 0.06);
      render();
    });

    function eigenInfo() {
      const k = bc === "dd" ? modeN * Math.PI : bc === "dn" ? (modeN - 0.5) * Math.PI : (modeN - 1) * Math.PI;
      const fn = (x) => (bc === "nn" ? Math.cos(k * x) : Math.sin(k * x));
      return { k, lambda: k * k, fn };
    }

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const { k } = eigenInfo();
      phase += dt * Math.max(1.2, k * 0.65);
      render();
      rafId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 8, yRows: 4, xLabel: "x ∈ [0, 1]", yLabel: `Eigenmode n=${modeN}` });
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: yMid, x2: plot.x0 + plot.w, y2: yMid, stroke: "var(--de-axis)", "stroke-width": 1.4 });

      const { lambda, fn } = eigenInfo();
      const amp = Math.cos(phase);
      const envTop = [], envBot = [], pts = [];
      let nodes = 0, prev = fn(0.01) * amp;
      for (let i = 0; i <= 140; i++) {
        const x = i / 140;
        const val = fn(x);
        const px = plot.x0 + x * plot.w;
        envTop.push([px, yMid - val * 102]);
        envBot.push([px, yMid + val * 102]);
        pts.push([px, yMid - val * amp * 102]);
        if (i > 2 && i < 138 && prev * (val * amp) < 0) nodes++;
        prev = val * amp;
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(envTop, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-grid)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(envBot, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-grid)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.8 });

      addReadout(ctx, [
        ["Mode n", `${modeN} / 5`, "var(--de-mint)"],
        ["Eigenvalue λ_n", fmt(lambda, 2), "var(--de-amber)"],
        ["Interior Zeros", String(bc === "dd" ? modeN - 1 : modeN - 1)],
      ]);
      setStatus(ctx, `Mode n=${modeN} · λ=${fmt(lambda, 1)} · Tap stage or chips to step modes!`);
    }

    const nChips = ctx.chipGroup(
      [["1", "n=1"], ["2", "n=2"], ["3", "n=3"], ["4", "n=4"], ["5", "n=5"]],
      "2",
      (v) => { modeN = Number(v); render(); },
    );
    const bcChips = ctx.chipGroup(
      [["dd", "Pinned-Pinned"], ["dn", "Pinned-Free"], ["nn", "Free-Free"]],
      bc,
      (v) => { bc = v; render(); },
    );
    const playBtn = ctx.btn("⏸ Pause", () => {
      playing = !playing;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Vibrate";
      if (playing && !rafId) { lastTs = 0; rafId = requestAnimationFrame(tick); }
    });

    ctrlRow(ctx, [nChips]);
    ctrlRow(ctx, [bcChips, playBtn]);
    rafId = requestAnimationFrame(tick);
    render();
  }

  // 5. PhD (Preserved in U4, <canvas> enhanced): 1D Heat Equation Diffusion
  function mountHeatPdeDiffusion(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const { g2d, svg, cssVar } = canvasStage(ctx, "1D metal rod heat heatmap canvas and temperature curve u(x,t)");

    const N = 48;
    const rCFL = 0.36;
    let bc = "zero";
    let u = new Array(N).fill(0);
    let simTime = 0;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;

    const plot = { x0: 48, y0: 112, w: 544, h: 244 };

    function initSpike() {
      u = new Array(N).fill(0);
      for (let i = 0; i < N; i++) {
        const x = i / (N - 1);
        u[i] = 86 * Math.exp(-((x - 0.5) ** 2) / 0.006);
      }
      applyBC();
      simTime = 0;
    }

    function applyBC() {
      if (bc === "zero") { u[0] = 0; u[N - 1] = 0; }
      else if (bc === "ramp") { u[0] = 85; u[N - 1] = 10; }
      else { u[0] = u[1]; u[N - 1] = u[N - 2]; }
    }

    function stepHeat(iters = 1) {
      for (let k = 0; k < iters; k++) {
        const next = u.slice();
        for (let i = 1; i < N - 1; i++) next[i] = u[i] + rCFL * (u[i - 1] - 2 * u[i] + u[i + 1]);
        u = next;
        applyBC();
        simTime += rCFL * 0.01;
      }
    }

    function addBumpAtPx(px) {
      const frac = clamp((px - plot.x0) / plot.w, 0.04, 0.96);
      for (let i = 1; i < N - 1; i++) {
        const xi = i / (N - 1);
        u[i] = clamp(u[i] + 42 * Math.exp(-((xi - frac) ** 2) / 0.0045), 0, 100);
      }
      applyBC();
    }

    function heatColor(temp) {
      const t = clamp(temp / 100, 0, 1);
      const r = Math.round(35 + t * 210);
      const g = Math.round(130 + (1 - Math.abs(t - 0.5) * 2) * 75 - t * 35);
      const b = Math.round(220 - t * 185);
      return `rgb(${r},${g},${b})`;
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const paintPad = ctx.shape(svg, "rect", {
      x: plot.x0, y: 34, width: plot.w, height: plot.y0 + plot.h - 34, fill: "transparent", class: "de-clickable",
    });

    ctx.drag(paintPad, {
      onStart: (px) => { addBumpAtPx(px); ctx.sfx.tone(280, 0.05); render(); },
      onMove: (px) => { addBumpAtPx(px); render(); },
    });

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      stepHeat(Math.max(1, Math.round(dt * 90)));
      render();
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Diffuse";
      playBtn.setAttribute("aria-pressed", String(playing));
      if (playing && !rafId) { lastTs = 0; rafId = requestAnimationFrame(tick); }
      else if (!playing && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      // Draw thermal strip & curve background on <canvas>
      if (g2d) {
        g2d.clearRect(0, 0, 640, 400);
        const segW = plot.w / N;
        for (let i = 0; i < N; i++) {
          g2d.fillStyle = heatColor(u[i]);
          g2d.fillRect(plot.x0 + i * segW, 44, segW + 1, 34);
          // Subtle thermal column glow under curve
          g2d.globalAlpha = 0.16;
          const h = (clamp(u[i], 0, 100) / 100) * (plot.h - 14);
          g2d.fillRect(plot.x0 + i * segW, plot.y0 + plot.h - h, segW + 1, h);
          g2d.globalAlpha = 1;
        }
      }

      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "text", { x: plot.x0, y: 32, "font-size": 12.5, "font-weight": 800, fill: "var(--de-ink)" }, "Click or drag along the rod or chart to add heat! 🔥");
      ctx.shape(drawLayer, "rect", { x: plot.x0, y: 44, width: plot.w, height: 34, rx: 8, fill: "none", stroke: "var(--de-axis)", "stroke-width": 2 });

      drawPlotAxes(ctx, drawLayer, plot, { xCols: 8, yRows: 5, xLabel: "Rod position x ∈ [0, 1]", yLabel: "Temp u(x,t) °C" });

      if (bc === "ramp") {
        ctx.shape(drawLayer, "line", { x1: plot.x0, y1: (plot.y0 + plot.h - 0.85 * (plot.h - 14)).toFixed(1), x2: plot.x0 + plot.w, y2: (plot.y0 + plot.h - 0.10 * (plot.h - 14)).toFixed(1), stroke: "var(--de-mint)", "stroke-width": 2, "stroke-dasharray": "6 5" });
      } else if (bc === "insulated") {
        const avg = u.reduce((a, b) => a + b, 0) / N;
        const ay = plot.y0 + plot.h - (avg / 100) * (plot.h - 14);
        ctx.shape(drawLayer, "line", { x1: plot.x0, y1: ay.toFixed(1), x2: plot.x0 + plot.w, y2: ay.toFixed(1), stroke: "var(--de-mint)", "stroke-width": 2, "stroke-dasharray": "6 5" });
      }

      const pts = u.map((val, i) => [
        plot.x0 + (i / (N - 1)) * plot.w,
        plot.y0 + plot.h - (clamp(val, 0, 100) / 100) * (plot.h - 14),
      ]);
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none", stroke: cssVar("--de-coral", "#be123c"), "stroke-width": 3.8, "stroke-linecap": "round",
      });

      const peak = Math.max(...u);
      const mean = u.reduce((a, b) => a + b, 0) / N;
      addReadout(ctx, [
        ["Peak / Mean Temp", `${fmt(peak, 1)}° / ${fmt(mean, 1)}°`, "var(--de-coral)"],
        ["FTCS CFL r", `${rCFL} (≤ 0.50)`, "var(--de-mint)"],
        ["Time αt", fmt(simTime, 3)],
      ]);
      setStatus(ctx, `Peak ${fmt(peak, 1)}°C · CFL r=${rCFL} stable diffusion`);
    }

    const playBtn = ctx.btn("▶ Diffuse", () => { ctx.sfx.pop(); setPlaying(!playing); }, { primary: true, pressed: false });
    const stepBtn = ctx.btn("🔥 Step +10", () => { setPlaying(false); stepHeat(10); ctx.sfx.tone(260, 0.06); render(); });
    const bcChips = ctx.chipGroup(
      [["zero", "Cold Ends 0°"], ["insulated", "Insulated"], ["ramp", "85° → 10°"]],
      bc,
      (v) => { bc = v; applyBC(); render(); },
    );
    const resetBtn = ctx.btn("↺ Spike", () => { setPlaying(false); initSpike(); ctx.sfx.whoosh(); render(); });

    initSpike();
    ctrlRow(ctx, [bcChips]);
    ctrlRow(ctx, [playBtn, stepBtn, resetBtn]);
    render();
  }

  // 6. UG: 1D Wave d'Alembert PDE
  function mountWaveDalembertPde(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("1D wave equation u_tt = c^2 u_xx showing traveling d'Alembert waves", "0 0 640 400");
    ctx.stage.append(svg);

    const N = 80;
    let c = 1.0;
    let bc = "fixed"; // "fixed" | "free"
    let t = 0;
    let playing = true;
    let rafId = 0;
    let lastTs = 0;

    const plot = { x0: 56, y0: 42, w: 540, h: 294 };
    const yMid = plot.y0 + plot.h / 2;

    const drawLayer = ctx.shape(svg, "g", { class: "de-clickable" });
    drawLayer.addEventListener("click", () => { t = 0; ctx.sfx.pop(); render(); });

    function fBump(x) {
      // Periodic reflection extension on [0, 1]
      let xx = ((x % 2) + 2) % 2;
      let sign = 1;
      if (xx > 1) {
        xx = 2 - xx;
        sign = bc === "fixed" ? -1 : 1;
      }
      return sign * Math.exp(-((xx - 0.5) ** 2) / 0.008);
    }

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      t = (t + dt * 0.55) % 4.0;
      render();
      rafId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 8, yRows: 4, xLabel: "String x ∈ [0, 1]", yLabel: "u(x, t) = ½[f(x−ct)+f(x+ct)]" });
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: yMid, x2: plot.x0 + plot.w, y2: yMid, stroke: "var(--de-axis)", "stroke-width": 1.3 });

      const rightPts = [], leftPts = [], sumPts = [];
      for (let i = 0; i <= N; i++) {
        const x = i / N;
        const uR = 0.5 * fBump(x - c * t);
        const uL = 0.5 * fBump(x + c * t);
        const px = plot.x0 + x * plot.w;
        rightPts.push([px, yMid - uR * 105]);
        leftPts.push([px, yMid - uL * 105]);
        sumPts.push([px, yMid - (uR + uL) * 105]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(rightPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-amber)", "stroke-width": 1.8, "stroke-dasharray": "4 4" });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(leftPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 1.8, "stroke-dasharray": "4 4" });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(sumPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-blue)", "stroke-width": 3.8 });

      addReadout(ctx, [
        ["Wave Speed c", fmt(c, 1), "var(--de-blue)"],
        ["Boundary", bc === "fixed" ? "Fixed (Inverts)" : "Free (Same Sign)"],
        ["Time t", fmt(t, 2)],
      ]);
      setStatus(ctx, `d'Alembert waves split left & right at speed c = ${fmt(c, 1)}`);
    }

    const playBtn = ctx.btn("⏸ Pause", () => {
      playing = !playing;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Play";
      if (playing && !rafId) { lastTs = 0; rafId = requestAnimationFrame(tick); }
    }, { primary: true });
    const cChips = ctx.chipGroup([["0.6", "c=0.6"], ["1", "c=1.0"], ["1.5", "c=1.5"]], "1", (v) => { c = Number(v); render(); });
    const bcChips = ctx.chipGroup([["fixed", "Fixed Ends"], ["free", "Free Ends"]], bc, (v) => { bc = v; render(); });
    const resetBtn = ctx.btn("↺ Pluck", () => { t = 0; ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [cChips, bcChips]);
    ctrlRow(ctx, [playBtn, resetBtn]);
    rafId = requestAnimationFrame(tick);
    render();
  }

  // 7. UG: Laplace's Equation Harmonic Equilibrium (<canvas>)
  function mountLaplaceHarmonicEquilibrium(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const { g2d, svg } = canvasStage(ctx, "2D Laplace harmonic plate equilibrium with draggable boundary temperatures");

    const G = 26;
    let topT = 95, rightT = 25;
    const botT = 10, leftT = 15;
    const grid = new Float64Array(G * G);
    const plate = { x0: 110, y0: 42, w: 380, h: 316 };

    function solveLaplace(iters = 80) {
      for (let y = 0; y < G; y++) {
        for (let x = 0; x < G; x++) {
          if (y === 0) grid[y * G + x] = topT;
          else if (y === G - 1) grid[y * G + x] = botT;
          else if (x === 0) grid[y * G + x] = leftT;
          else if (x === G - 1) grid[y * G + x] = rightT;
        }
      }
      for (let it = 0; it < iters; it++) {
        for (let y = 1; y < G - 1; y++) {
          for (let x = 1; x < G - 1; x++) {
            const idx = y * G + x;
            grid[idx] = 0.25 * (grid[idx - 1] + grid[idx + 1] + grid[idx - G] + grid[idx + G]);
          }
        }
      }
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const topToX = (T) => plate.x0 + (T / 100) * plate.w;
    const rightToY = (T) => plate.y0 + plate.h - (T / 100) * plate.h;

    const hTop = ctx.handle(handleLayer, topToX(topT), plate.y0, {
      color: "var(--de-coral)", r: 13, hitR: 26, label: "Top", pulse: true,
      attrs: { "aria-label": "Drag top edge temperature" },
      onDrag: { onMove: (px) => { topT = clamp(Math.round(((px - plate.x0) / plate.w) * 100), 0, 100); solveLaplace(40); ctx.sfx.tone(200 + topT * 2, 0.04); render(); } },
    });

    const hRight = ctx.handle(handleLayer, plate.x0 + plate.w, rightToY(rightT), {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "R",
      attrs: { "aria-label": "Drag right edge temperature" },
      onDrag: { onMove: (_, py) => { rightT = clamp(Math.round(((plate.y0 + plate.h - py) / plate.h) * 100), 0, 100); solveLaplace(40); ctx.sfx.tone(180 + rightT * 2, 0.04); render(); } },
    });

    function render() {
      solveLaplace(80);
      if (g2d) {
        g2d.clearRect(0, 0, 640, 400);
        const cw = plate.w / G, ch = plate.h / G;
        for (let y = 0; y < G; y++) {
          for (let x = 0; x < G; x++) {
            const t = clamp(grid[y * G + x] / 100, 0, 1);
            const r = Math.round(30 + t * 215);
            const g = Math.round(120 + (1 - Math.abs(t - 0.5) * 2) * 70 - t * 30);
            const b = Math.round(220 - t * 185);
            g2d.fillStyle = `rgb(${r},${g},${b})`;
            g2d.fillRect(plate.x0 + x * cw, plate.y0 + y * ch, Math.ceil(cw), Math.ceil(ch));
          }
        }
      }
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: plate.x0, y: plate.y0, width: plate.w, height: plate.h, rx: 10, fill: "none", stroke: "var(--de-axis)", "stroke-width": 2.4 });

      const midIdx = Math.floor(G / 2) * G + Math.floor(G / 2);
      const centerT = grid[midIdx];
      D.callout(ctx, drawLayer, plate.x0 + plate.w / 2, plate.y0 + plate.h / 2, `Center u = ${fmt(centerT, 1)}°`, { fontSize: 13 });
      moveHandle(hTop, topToX(topT), plate.y0);
      moveHandle(hRight, plate.x0 + plate.w, rightToY(rightT));

      addReadout(ctx, [
        ["Top / Right Edge", `${topT}°C / ${rightT}°C`],
        ["Left / Bottom Edge", `${leftT}°C / ${botT}°C`],
        ["Center Mean-Value", `${fmt(centerT, 1)}°C`, "var(--de-mint)"],
      ]);
      setStatus(ctx, `Harmonic equilibrium ∇²u = 0 · Center equals neighbor average ${fmt(centerT, 1)}°C`);
    }

    const presetChips = ctx.chipGroup(
      [
        ["95|25", "Hot Top (95°)"],
        ["50|90", "Hot Corner"],
        ["20|20", "Cool Plate"],
      ],
      "95|25",
      (v) => { const [t, r] = v.split("|").map(Number); topT = t; rightT = r; render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { topT = 95; rightT = 25; presetChips.setValue("95|25"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [presetChips, resetBtn]);
    render();
  }

  // 8. UG: Nonlinear Pendulum Separatrix
  function mountNonlinearPendulumSeparatrix(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Nonlinear pendulum phase portrait showing libration eye and rotation separatrix", "0 0 640 400");
    ctx.stage.append(svg);

    let th0 = 1.4, om0 = 0.6;
    const plot = { x0: 54, y0: 34, w: 540, h: 326 };
    const thMin = -Math.PI * 1.4, thMax = Math.PI * 1.4, omMin = -2.8, omMax = 2.8;
    const toPx = (th, om) => [
      plot.x0 + ((th - thMin) / (thMax - thMin)) * plot.w,
      plot.y0 + plot.h - ((om - omMin) / (omMax - omMin)) * plot.h,
    ];
    const toData = (px, py) => [
      clamp(Math.round((thMin + ((px - plot.x0) / plot.w) * (thMax - thMin)) * 20) / 20, -4.0, 4.0),
      clamp(Math.round((omMin + ((plot.y0 + plot.h - py) / plot.h) * (omMax - omMin)) * 20) / 20, -2.6, 2.6),
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hInit = ctx.handle(handleLayer, ...toPx(th0, om0), {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "P₀", pulse: true,
      attrs: { "aria-label": "Drag initial pendulum angle and velocity" },
      onDrag: { onMove: (px, py) => { [th0, om0] = toData(px, py); ctx.sfx.tone(220 + (om0 + 3) * 40, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 8, yRows: 6, xLabel: "Angle θ", yLabel: "Velocity ω = θ'" });
      const [, zoy] = toPx(0, 0);
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: zoy, x2: plot.x0 + plot.w, y2: zoy, stroke: "var(--de-axis)", "stroke-width": 1.2 });

      // Separatrix ω = ± 2 cos(θ/2)
      for (const sgn of [1, -1]) {
        const sPts = [];
        for (let i = 0; i <= 140; i++) {
          const th = thMin + (i / 140) * (thMax - thMin);
          sPts.push(toPx(th, sgn * 2 * Math.cos(th / 2)));
        }
        ctx.shape(drawLayer, "path", { d: buildClippedPath(sPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-coral)", "stroke-width": 2.2, "stroke-dasharray": "6 4" });
      }

      // Active orbit
      const pts = [];
      let th = th0, om = om0;
      for (let i = 0; i < 240; i++) {
        pts.push(toPx(th, om));
        [th, om] = rk4Step((_, [a, b]) => [b, -Math.sin(a)], 0, [th, om], 0.05);
        if (Math.abs(th) > thMax + 0.4) break;
      }
      const E = 0.5 * om0 * om0 - Math.cos(th0);
      const col = E < 1 ? "var(--de-mint)" : "var(--de-blue)";
      ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h, 80), fill: "none", stroke: col, "stroke-width": 3.5 });

      moveHandle(hInit, ...toPx(th0, om0));
      addReadout(ctx, [
        ["Energy E = ½ω²−cos θ", fmt(E, 2), col],
        ["Separatrix E_crit", "1.00", "var(--de-coral)"],
        ["Motion", E < 1 ? "Libration (Swing)" : "Rotation (Full Loop)"],
      ]);
      setStatus(ctx, E < 1 ? `E = ${fmt(E, 2)} < 1: trapped inside separatrix eye!` : `E = ${fmt(E, 2)} > 1: spinning over the top!`);
    }

    const presetChips = ctx.chipGroup(
      [
        ["1.4|0.6", "Swing (E<1)"],
        ["0|2", "Separatrix (E=1)"],
        ["0|2.35", "Loop Over Top (E>1)"],
      ],
      "1.4|0.6",
      (v) => { const [a, b] = v.split("|").map(Number); th0 = a; om0 = b; render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { th0 = 1.4; om0 = 0.6; presetChips.setValue("1.4|0.6"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [presetChips, resetBtn]);
    render();
  }

  // 9. UG: Van der Pol Limit Cycle
  function mountVanDerPolLimitCycle(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Van der Pol oscillator limit cycle attractor from inside or outside initial points", "0 0 640 400");
    ctx.stage.append(svg);

    let mu = 1.2;
    let x0 = 0.3, y0 = 0.2;
    const plot = { x0: 56, y0: 34, w: 540, h: 326 };
    const xMin = -3.4, xMax = 3.4, yMin = -3.4, yMax = 3.4;
    const toPx = (x, y) => [
      plot.x0 + ((x - xMin) / (xMax - xMin)) * plot.w,
      plot.y0 + plot.h - ((y - yMin) / (yMax - yMin)) * plot.h,
    ];
    const toData = (px, py) => [
      clamp(Math.round((xMin + ((px - plot.x0) / plot.w) * (xMax - xMin)) * 10) / 10, -3.1, 3.1),
      clamp(Math.round((yMin + ((plot.y0 + plot.h - py) / plot.h) * (yMax - yMin)) * 10) / 10, -3.1, 3.1),
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hInit = ctx.handle(handleLayer, ...toPx(x0, y0), {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "P₀", pulse: true,
      attrs: { "aria-label": "Drag initial state (x0, y0) inside or outside limit cycle" },
      onDrag: { onMove: (px, py) => { [x0, y0] = toData(px, py); ctx.sfx.tone(220 + (x0 + 3) * 35, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 6, xLabel: "x", yLabel: "y = x'" });
      const [ox, oy] = toPx(0, 0);
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: oy, x2: plot.x0 + plot.w, y2: oy, stroke: "var(--de-axis)", "stroke-width": 1.2 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: plot.y0, x2: ox, y2: plot.y0 + plot.h, stroke: "var(--de-axis)", "stroke-width": 1.2 });

      // Reference outer orbit settling onto limit cycle
      const refPts = [];
      let rx = 2.9, ry = 2.4;
      for (let i = 0; i < 420; i++) {
        refPts.push(toPx(rx, ry));
        [rx, ry] = rk4Step((_, [xx, yy]) => [yy, mu * (1 - xx * xx) * yy - xx], 0, [rx, ry], 0.04);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(refPts.slice(180), plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 2.4, "stroke-dasharray": "5 4" });

      const pts = [];
      let x = x0, y = y0;
      for (let i = 0; i < 360; i++) {
        pts.push(toPx(x, y));
        [x, y] = rk4Step((_, [xx, yy]) => [yy, mu * (1 - xx * xx) * yy - xx], 0, [x, y], 0.04);
        if (Math.hypot(x, y) > 8) break;
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-amber)", "stroke-width": 3.2 });

      moveHandle(hInit, ...toPx(x0, y0));
      const inside = Math.hypot(x0, y0) < 1.8;
      addReadout(ctx, [
        ["Nonlinearity μ", fmt(mu, 1), "var(--de-mint)"],
        ["Start (x₀, y₀)", `(${fmt(x0, 1)}, ${fmt(y0, 1)})`, "var(--de-amber)"],
        ["Behavior", inside ? "Spins Outward ↗" : "Decays Inward ↘"],
      ]);
      setStatus(ctx, `All non-zero orbits lock onto the same limit cycle (μ=${fmt(mu, 1)})`);
    }

    const muChips = ctx.chipGroup([["0.3", "Circle μ=0.3"], ["1.2", "μ=1.2"], ["2.4", "Relaxation μ=2.4"]], "1.2", (v) => { mu = Number(v); render(); });
    const resetBtn = ctx.btn("↺ Inside (0.3,0.2)", () => { x0 = 0.3; y0 = 0.2; ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [muChips, resetBtn]);
    render();
  }

  S.registerUnit("differential_equations", "u4-systems-and-pdes", [
    {
      id: "linear-systems-trace-det",
      tier: "ug",
      icon: "🦋",
      title: "Linear Systems Trace–Det Zoo",
      prompt: "Drag (τ, Δ) across the trace–determinant parabola! Morph saddles, spirals, nodes & centers.",
      speech: {
        en: "Drag trace tau and determinant delta across the stability plane to morph every linear phase portrait!",
        fr: "Déplace la trace et le déterminant dans le plan de stabilité pour transformer le portrait de phase !",
        zh: "拖动迹 τ 和行列式 Δ 跨过抛物线边界，实时切换鞍点、螺线、结点和中心！",
        yue: "拖動跡 τ 同行列式 Δ 跨過拋物線邊界，實時切換鞍點、螺線、結點同中心！",
      },
      biggerIdea: {
        summary: "Every 2×2 linear system hides its whole destiny in just two numbers: trace τ = a + d and determinant Δ = ad − bc. Crossing Δ = 0 flips sinks into saddles, while crossing τ² = 4Δ spins nodes into spirals!",
        formula: "λ² − τλ + Δ = 0   ⇒   λ = ½(τ ± √(τ² − 4Δ))",
        note: "Stable systems live strictly inside the upper-left quadrant (τ < 0 and Δ > 0).",
      },
      mount: mountLinearSystemsTraceDet,
    },
    {
      id: "matrix-exponential-flow",
      tier: "ug",
      icon: "🔷",
      title: "Matrix Exponential e^{At}",
      prompt: "Scrub time t and swap flow types! Watch a unit square deform smoothly under e^{At}.",
      speech: {
        en: "Scrub flow time t to watch matrix exponential e to the A t stretch, shear, and spin the unit square!",
        fr: "Fais glisser le temps t pour voir l'exponentielle matricielle déformer le carré unité !",
        zh: "滑动时间 t，看看矩阵指数 e^{At} 怎样连续地旋转、剪切和拉伸整个单位正方形！",
        yue: "滑動時間 t，睇下矩陣指數 e^{At} 點樣連續咁旋轉、剪切同拉伸成個單位正方形！",
      },
      biggerIdea: {
        summary: "Just as y' = ay is solved by e^{at} y₀, the vector system x' = Ax is solved by the matrix exponential x(t) = e^{At} x₀. Liouville's formula proves the area scales smoothly by e^{tr(A)t}!",
        formula: "e^{At} = I + At + (At)²/2! + …,   det(e^{At}) = e^{tr(A)t}",
        note: "Notice that pure shears and centers have tr(A) = 0, so their area stays exactly 1.000!",
      },
      mount: mountMatrixExponentialFlow,
    },
    {
      id: "laplace-poles-dirac",
      tier: "ug",
      icon: "⚡",
      title: "Laplace Poles & Dirac Kicks",
      prompt: "Drag poles σ ± jω in the s-plane and tap Dirac Kick! See poles control decay & spin.",
      speech: {
        en: "Drag the poles in the complex s-plane! Left-half poles decay calmly while right-half poles explode.",
        fr: "Déplace les pôles dans le plan complexe s pour contrôler l'amortissement et l'oscillation !",
        zh: "在复平面 s 上拖动极点！左半平面衰减稳定，右半平面发散，虚部决定振荡快慢。",
        yue: "喺複平面 s 上面拖動極點！左半平面衰減穩定，右半平面發散，虛部決定振盪快慢。",
      },
      biggerIdea: {
        summary: "Laplace transforms turn differential equations into algebra where poles s = σ ± jω act like DNA: σ sets exponential decay or growth, and ω sets oscillation speed!",
        formula: "ℒ{e^{σt} sin(ωt)} = ω / ((s−σ)² + ω²),   ℒ{δ(t−t₀)} = e^{−st₀}",
        note: "A Dirac impulse δ(t − t₀) delivers a finite punch of momentum in zero duration.",
      },
      mount: mountLaplacePolesDirac,
    },
    {
      id: "sturm-liouville-modes",
      tier: "ug",
      icon: "🎻",
      title: "Sturm-Liouville Eigenmodes",
      prompt: "Step mode n = 1..5 and switch boundary ends! Count nodes and compare eigenfrequencies.",
      speech: {
        en: "Step through modes n equals one to five and switch boundary ends! Higher modes carry more nodes and higher energy.",
        fr: "Parcours les modes propres n de 1 à 5 et change les conditions aux limites !",
        zh: "切换特征模态 n=1 到 5 以及两端边界条件，数一数波节数和特征频率的变化！",
        yue: "切換特徵模態 n=1 到 5 同埋兩端邊界條件，數下波節數同特徵頻率嘅變化！",
      },
      biggerIdea: {
        summary: "Only special standing waves fit cleanly between a violin's endpoints. Sturm-Liouville theory proves these eigenmodes are mutually orthogonal and ordered cleanly by how many zero-crossings they have.",
        formula: "−(p(x) y')' + q(x) y = λ w(x) y,   λ₁ < λ₂ < λ₃ < …",
        note: "Any smooth vibration on the string is a Fourier-like recipe built from these orthogonal modes.",
      },
      mount: mountSturmLiouvilleModes,
    },
    {
      id: "heat-pde-diffusion",
      tier: "phd",
      icon: "🔥",
      title: "1D Heat Equation Diffusion",
      prompt: "Paint heat bumps along the metal rod! Watch sharp spikes melt into a smooth line.",
      speech: {
        en: "Click or drag heat bumps on the metal rod! Watch sharp peaks diffuse smoothly away.",
        fr: "Ajoute des points chauds sur la barre métallique et observe la diffusion thermique.",
        zh: "点击或拖动金属棒添加热点！看看尖锐的温度高峰怎样随着热传导方程慢慢抹平。",
        yue: "撳一下或者拖動金屬棒加入熱點！睇下尖銳嘅溫度高峰點樣隨住熱傳導方程慢慢抹平。",
      },
      biggerIdea: {
        summary: "Warmth never likes sharp corners. Every hot peak shares heat with its cooler neighbors until the whole metal bar relaxes into the smoothest possible line between its two ends.",
        formula: "∂u/∂t = α ∂²u/∂x²,   FTCS: u_i^{n+1} = u_i^n + r(u_{i−1}^n − 2u_i^n + u_{i+1}^n)",
        note: "Explicit FTCS is Von Neumann stable for r = α Δt / Δx² ≤ 0.5 (clamped here at r = 0.36).",
      },
      mount: mountHeatPdeDiffusion,
    },
    {
      id: "wave-dalembert-pde",
      tier: "ug",
      icon: "〰️",
      title: "1D Wave d'Alembert PDE",
      prompt: "Drag wave speed c and toggle Fixed vs Free ends! Watch left & right waves split and bounce.",
      speech: {
        en: "Change wave speed c and switch fixed vs free ends! A pluck splits into twin waves marching opposite ways.",
        fr: "Modifie la vitesse c et observe les deux ondes de d'Alembert se réfléchir aux extrémités !",
        zh: "改变波速 c 并切换固定端和自由端，看看初始波包怎样拆成左右两列波在端点反射！",
        yue: "改變波速 c 同切換固定端同自由端，睇下初始波包點樣拆成左右兩列波喺端點反射！",
      },
      biggerIdea: {
        summary: "Unlike heat which smears out forever, waves preserve their sharp shape and march forever as two twin travelers moving left and right at speed c!",
        formula: "u_{tt} = c² u_{xx}   ⇒   u(x, t) = ½[f(x − ct) + f(x + ct)]",
        note: "Fixed ends flip reflected pulses upside down; free ends reflect them right-side up.",
      },
      mount: mountWaveDalembertPde,
    },
    {
      id: "laplace-harmonic-equilibrium",
      tier: "ug",
      icon: "🧊",
      title: "Laplace Harmonic Equilibrium",
      prompt: "Drag edge temperatures on the 2D plate! Watch ∇²u = 0 settle to the calm mean-value sheet.",
      speech: {
        en: "Drag the top and right edge temperatures! Every point inside the harmonic plate equals the average of its neighbors.",
        fr: "Fais glisser les températures des bords pour observer l'équilibre harmonique de Laplace !",
        zh: "拖动正方形金属板上边和右边的温度！拉普拉斯稳态解的每一点恰好等于周围四点的平均值。",
        yue: "拖動正方形金屬板上邊同右邊嘅溫度！拉普拉斯穩態解嘅每一點啱好等於周圍四點嘅平均值。",
      },
      biggerIdea: {
        summary: "Wait long enough on a heated metal square and every point stops changing—its temperature becomes the exact average of the circle around it, with zero hot or cold bumps hiding inside!",
        formula: "∇²u = ∂²u/∂x² + ∂²u/∂y² = 0   (Mean-Value Property)",
        note: "Maximum Principle: the hottest and coldest spots on a harmonic plate always lie on its boundary.",
      },
      mount: mountLaplaceHarmonicEquilibrium,
    },
    {
      id: "nonlinear-pendulum-separatrix",
      tier: "ug",
      icon: "🌀",
      title: "Nonlinear Pendulum Separatrix",
      prompt: "Drag (θ₀, ω₀) inside or outside the separatrix eye! Swing back-and-forth or spin over top.",
      speech: {
        en: "Drag the start dot inside or outside the dashed separatrix! Inside it swings back and forth; outside it loops over the top.",
        fr: "Déplace le point de départ à l'intérieur ou à l'extérieur de la séparatrice du pendule !",
        zh: "把起点拖到分界线内部或外部！内部来回摆动，越过分界线就会不停整圈翻滚。",
        yue: "將起點拖到分界線入面或者出面！入面來回擺動，越過分界線就會不停成圈翻滾。",
      },
      biggerIdea: {
        summary: "Small swings behave like a gentle linear clock, but big kicks cross a knife-edge energy boundary called the separatrix where the pendulum sails right over the top!",
        formula: "θ'' + sin θ = 0,   E = ½ω² − cos θ   (Separatrix at E = 1)",
        note: "On the separatrix itself, the pendulum takes infinite time to climb to the upright balance θ = ±π.",
      },
      mount: mountNonlinearPendulumSeparatrix,
    },
    {
      id: "van-der-pol-limit-cycle",
      tier: "ug",
      icon: "🔋",
      title: "Van der Pol Limit Cycle",
      prompt: "Drag start (x₀, y₀) inside or outside! Every orbit locks onto the self-sustained cycle.",
      speech: {
        en: "Drag the starting dot inside or outside the dashed loop! Both paths spiral onto the exact same limit cycle.",
        fr: "Place le point de départ dedans ou dehors : toutes les trajectoires convergent vers le cycle limite !",
        zh: "把起点拖到虚线环内或环外！无论从哪出发，非线性阻尼都会把它拉向同一个稳定极限环。",
        yue: "將起點拖到虛線環入面或者出面！無論由邊度出發，非線性阻尼都會將佢拉向同一個穩定極限環。",
      },
      biggerIdea: {
        summary: "Unlike a frictionless clock whose loop depends on how hard you push it, a Van der Pol oscillator pumps energy when small and brakes when large—locking onto one self-healing heartbeat!",
        formula: "x'' − μ(1 − x²) x' + x = 0",
        note: "For large μ, slow buildup and sudden jumps produce jagged 'relaxation oscillations' like a beating heart.",
      },
      mount: mountVanDerPolLimitCycle,
    },
  ]);
})();
