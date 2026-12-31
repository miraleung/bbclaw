/* Unit 5 (Master's): Bifurcations, Chaos, Lyapunov, Green's, Boundary Layers, Burgers & Stiff/Symplectic — 10 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const D = window.DiffEqLab;
  const F = window.StemEngines.fields;
  const { clamp, fmt, wrapCtx, setStatus, moveHandle, addReadout, ctrlRow, buildClippedPath, drawPlotAxes, rk4Step, canvasStage } = D;

  // 1. MS (Preserved): Lotka-Volterra Phase Orbit
  function mountPredatorPreyPhase(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Lotka-Volterra rabbit-fox phase portrait and synchronized time plot", "0 0 640 400");
    ctx.stage.append(svg);

    const alpha = 1.1, beta = 0.4, delta = 0.1, gamma = 0.4;
    const rStar = gamma / delta, fStar = alpha / beta;
    let r0 = 7.0, f0 = 2.0, animIdx = 0, playing = false, rafId = 0, lastTs = 0;

    const phaseBox = { x0: 44, y0: 40, w: 286, h: 314 };
    const timeBox = { x0: 356, y0: 40, w: 258, h: 314 };
    const rMax = 12, fMax = 8;

    const rToX = (r) => phaseBox.x0 + (clamp(r, 0, rMax) / rMax) * phaseBox.w;
    const fToY = (f) => phaseBox.y0 + phaseBox.h - (clamp(f, 0, fMax) / fMax) * phaseBox.h;
    const xToR = (px) => clamp(Math.round(((px - phaseBox.x0) / phaseBox.w) * rMax * 10) / 10, 0.6, 10.8);
    const yToF = (py) => clamp(Math.round(((phaseBox.y0 + phaseBox.h - py) / phaseBox.h) * fMax * 10) / 10, 0.5, 7.2);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hInit = ctx.handle(handleLayer, rToX(r0), fToY(f0), {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "P₀", pulse: true,
      attrs: { "aria-label": "Drag initial Rabbit and Fox populations (R0, F0)" },
      onDrag: { onMove: (px, py) => { r0 = xToR(px); f0 = yToF(py); animIdx = 0; ctx.sfx.tone(220 + r0 * 24, 0.04); render(); } },
    });

    function integrateLV() {
      const dt = 0.05, steps = 360;
      const traj = [{ t: 0, r: r0, f: f0 }];
      let r = r0, f = f0;
      for (let i = 1; i <= steps; i++) {
        [r, f] = rk4Step((_, [rr, ff]) => [alpha * rr - beta * rr * ff, delta * rr * ff - gamma * ff], 0, [r, f], dt);
        r = clamp(r, 0.02, 25); f = clamp(f, 0.02, 20);
        traj.push({ t: i * dt, r, f });
      }
      return traj;
    }

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      animIdx = (animIdx + Math.max(1, Math.round(dt * 90))) % 361;
      render();
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Trace Orbit";
      playBtn.setAttribute("aria-pressed", String(playing));
      if (playing && !rafId) { lastTs = 0; rafId = requestAnimationFrame(tick); }
      else if (!playing && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      const traj = integrateLV();
      drawPlotAxes(ctx, drawLayer, phaseBox, { xCols: 6, yRows: 4, xLabel: "🐇 Rabbits R", yLabel: "🦊 Foxes F" });

      for (let ix = 1; ix <= 7; ix++) {
        const rr = (ix / 8) * rMax;
        for (let iy = 1; iy <= 5; iy++) {
          const ff = (iy / 6) * fMax;
          const dr = alpha * rr - beta * rr * ff, df = delta * rr * ff - gamma * ff;
          const px = rToX(rr), py = fToY(ff);
          const vx = (dr / rMax) * phaseBox.w, vy = -(df / fMax) * phaseBox.h;
          const norm = Math.hypot(vx, vy) || 1;
          ctx.shape(drawLayer, "line", {
            x1: (px - (vx / norm) * 8.5).toFixed(1), y1: (py - (vy / norm) * 8.5).toFixed(1),
            x2: (px + (vx / norm) * 8.5).toFixed(1), y2: (py + (vy / norm) * 8.5).toFixed(1),
            stroke: "var(--de-slope-tick)", "stroke-width": 1.5, opacity: 0.6,
          });
        }
      }

      ctx.shape(drawLayer, "circle", { cx: rToX(rStar).toFixed(1), cy: fToY(fStar).toFixed(1), r: 5, fill: "var(--de-mint)" });
      ctx.shape(drawLayer, "text", { x: (rToX(rStar) + 8).toFixed(1), y: (fToY(fStar) - 6).toFixed(1), "font-size": 11.5, "font-weight": 800, fill: "var(--de-mint)" }, "Eq (4, 2.75)");

      const phasePts = traj.map((p) => [rToX(p.r), fToY(p.f)]);
      const pd = buildClippedPath(phasePts, phaseBox.x0, phaseBox.y0, phaseBox.x0 + phaseBox.w, phaseBox.y0 + phaseBox.h);
      if (pd) ctx.shape(drawLayer, "path", { d: pd, fill: "none", stroke: "var(--de-amber)", "stroke-width": 3 });

      drawPlotAxes(ctx, drawLayer, timeBox, { xCols: 6, yRows: 4, xLabel: "Time t", yLabel: "Populations" });
      const tMax = 18;
      const tToPx = (t) => timeBox.x0 + (t / tMax) * timeBox.w;
      const popToPy = (val) => timeBox.y0 + timeBox.h - (clamp(val, 0, rMax) / rMax) * (timeBox.h - 14);

      ctx.shape(drawLayer, "path", { d: buildClippedPath(traj.map((p) => [tToPx(p.t), popToPy(p.r)]), timeBox.x0, timeBox.y0, timeBox.x0 + timeBox.w, timeBox.y0 + timeBox.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 2.8 });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(traj.map((p) => [tToPx(p.t), popToPy(p.f)]), timeBox.x0, timeBox.y0, timeBox.x0 + timeBox.w, timeBox.y0 + timeBox.h), fill: "none", stroke: "var(--de-coral)", "stroke-width": 2.8 });
      ctx.shape(drawLayer, "text", { x: timeBox.x0 + timeBox.w - 10, y: timeBox.y0 + 20, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: "var(--de-mint)" }, "━ 🐇 Rabbits");
      ctx.shape(drawLayer, "text", { x: timeBox.x0 + timeBox.w - 10, y: timeBox.y0 + 36, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: "var(--de-coral)" }, "━ 🦊 Foxes");

      const cur = traj[animIdx] || traj[0];
      if (playing || animIdx > 0) {
        ctx.shape(drawLayer, "circle", { cx: rToX(cur.r).toFixed(1), cy: fToY(cur.f).toFixed(1), r: 6.5, fill: "var(--de-blue)", stroke: "var(--de-panel)", "stroke-width": 2 });
        ctx.shape(drawLayer, "line", { x1: tToPx(cur.t).toFixed(1), y1: timeBox.y0, x2: tToPx(cur.t).toFixed(1), y2: timeBox.y0 + timeBox.h, stroke: "var(--de-blue)", "stroke-width": 1.6 });
      }

      moveHandle(hInit, rToX(r0), fToY(f0));
      const rPeak = Math.max(...traj.map((p) => p.r)), fPeak = Math.max(...traj.map((p) => p.f));
      addReadout(ctx, [
        ["Start (R₀, F₀)", `(${fmt(r0, 1)}, ${fmt(f0, 1)})`, "var(--de-amber)"],
        ["Max Rabbits / Foxes", `${fmt(rPeak, 1)} / ${fmt(fPeak, 1)}`],
        ["Steady Center", `(${fmt(rStar, 1)}, ${fmt(fStar, 2)})`, "var(--de-mint)"],
      ]);
      const nearEq = Math.hypot(r0 - rStar, f0 - fStar) < 0.45;
      setStatus(ctx, nearEq ? "Near equilibrium (4, 2.75): gentle steady coexistence!" : `Closed orbit from (${fmt(r0, 1)}, ${fmt(f0, 1)})`, nearEq ? "good" : "");
    }

    const playBtn = ctx.btn("▶ Trace Orbit", () => { ctx.sfx.pop(); setPlaying(!playing); }, { primary: true, pressed: false });
    const eqBtn = ctx.btn("Equilibrium", () => { r0 = rStar; f0 = fStar; animIdx = 0; ctx.sfx.chime(); render(); });
    const resetBtn = ctx.btn("↺ Reset", () => { setPlaying(false); r0 = 7.0; f0 = 2.0; animIdx = 0; ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [playBtn, eqBtn, resetBtn]);
    render();
  }

  // 2. MS (Preserved): RK4 vs Midpoint vs Euler
  function mountRk4VsEuler(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Phase orbit comparison of Euler, Midpoint, and 4th-order Runge-Kutta", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "osc", dt = 0.25;
    const plot = { x0: 46, y0: 28, w: 320, h: 274 };
    const dtToX = (d) => 166 + ((d - 0.05) / 0.60) * 412;
    const xToDt = (px) => clamp(Math.round((0.05 + ((px - 166) / 412) * 0.60) * 20) / 20, 0.05, 0.65);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hDt = ctx.handle(handleLayer, dtToX(dt), 344, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "Δt", pulse: true,
      attrs: { "aria-label": "Drag solver step size delta t" },
      onDrag: { onMove: (px) => { dt = xToDt(px); ctx.sfx.tone(220 + dt * 240, 0.04); render(); } },
    });

    function integrateMethod(fn, init, tEnd, h, method) {
      const n = Math.max(1, Math.round(tEnd / h));
      const pts = [[0, ...init]];
      let t = 0, s = [...init];
      for (let i = 1; i <= n; i++) {
        if (method === "euler") {
          const k1 = fn(t, s);
          s = s.map((v, idx) => v + h * k1[idx]);
        } else if (method === "midpoint") {
          const k1 = fn(t, s);
          const mid = s.map((v, idx) => v + 0.5 * h * k1[idx]);
          const k2 = fn(t + 0.5 * h, mid);
          s = s.map((v, idx) => v + h * k2[idx]);
        } else {
          s = rk4Step(fn, t, s, h);
        }
        t += h;
        s = s.map((v) => clamp(v, -25, 25));
        pts.push([t, ...s]);
      }
      return pts;
    }

    function render() {
      drawLayer.replaceChildren();
      const isOsc = mode === "osc";
      const tEnd = isOsc ? 9.5 : 2.6;
      const fn = isOsc ? (_, [y, v]) => [v, -y] : (_, [y]) => [-4 * y];
      const init = isOsc ? [1, 0] : [1];

      const euler = integrateMethod(fn, init, tEnd, dt, "euler");
      const mid = integrateMethod(fn, init, tEnd, dt, "midpoint");
      const rk4 = integrateMethod(fn, init, tEnd, dt, "rk4");

      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 5, xLabel: isOsc ? "Position y" : "Time t", yLabel: isOsc ? "Velocity y'" : "y(t)" });

      if (isOsc) {
        const cx = plot.x0 + plot.w / 2, cy = plot.y0 + plot.h / 2, sc = 64;
        const toPx = ([_, y, v]) => [cx + y * sc, cy - v * sc];
        ctx.shape(drawLayer, "circle", { cx: cx.toFixed(1), cy: cy.toFixed(1), r: sc, fill: "none", stroke: "var(--de-mint)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
        for (const [arr, color, w] of [[euler, "var(--de-coral)", 2.5], [mid, "var(--de-amber)", 2.7], [rk4, "var(--de-blue)", 3.2]]) {
          const d = buildClippedPath(arr.map(toPx), plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h);
          if (d) ctx.shape(drawLayer, "path", { d, fill: "none", stroke: color, "stroke-width": w });
        }
      } else {
        const tToPx = (t) => plot.x0 + (t / tEnd) * plot.w;
        const yToPy = (y) => plot.y0 + plot.h * 0.62 - y * 115;
        ctx.shape(drawLayer, "line", { x1: plot.x0, y1: yToPy(0).toFixed(1), x2: plot.x0 + plot.w, y2: yToPy(0).toFixed(1), stroke: "var(--de-axis)", "stroke-width": 1.3 });
        const exPts = [];
        for (let i = 0; i <= 100; i++) { const ti = (i / 100) * tEnd; exPts.push([tToPx(ti), yToPy(Math.exp(-4 * ti))]); }
        ctx.shape(drawLayer, "path", { d: buildClippedPath(exPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 2.6, "stroke-dasharray": "6 4" });
        for (const [arr, color, w] of [[euler, "var(--de-coral)", 2.6], [mid, "var(--de-amber)", 2.6], [rk4, "var(--de-blue)", 3.2]]) {
          const d = buildClippedPath(arr.map(([t, y]) => [tToPx(t), yToPy(y)]), plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h);
          if (d) ctx.shape(drawLayer, "path", { d, fill: "none", stroke: color, "stroke-width": w });
        }
      }

      const errOf = (arr) => {
        const last = arr[arr.length - 1], t = last[0];
        return isOsc ? Math.hypot(last[1] - Math.cos(t), last[2] + Math.sin(t)) : Math.abs(last[1] - Math.exp(-4 * t));
      };
      const eEuler = errOf(euler), eMid = errOf(mid), eRk4 = errOf(rk4);

      ctx.shape(drawLayer, "rect", { x: 382, y: 28, width: 230, height: 274, rx: 16, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.3 });
      ctx.shape(drawLayer, "text", { x: 497, y: 54, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--de-ink)" }, "Final Error vs Exact");

      for (const [lbl, errVal, color, by] of [["Euler (1st)", eEuler, "var(--de-coral)", 92], ["Midpoint (2nd)", eMid, "var(--de-amber)", 162], ["RK4 (4th)", eRk4, "var(--de-blue)", 232]]) {
        const bw = clamp((errVal / 1.5) * 188, 3, 188);
        ctx.shape(drawLayer, "text", { x: 400, y: by, "font-size": 12.5, "font-weight": 800, fill: color }, `${lbl}: ${fmt(errVal, 4)}`);
        ctx.shape(drawLayer, "rect", { x: 400, y: by + 10, width: 192, height: 16, rx: 6, fill: "var(--de-panel-alt)" });
        ctx.shape(drawLayer, "rect", { x: 400, y: by + 10, width: bw.toFixed(1), height: 16, rx: 6, fill: color });
      }

      ctx.shape(drawLayer, "rect", { x: 46, y: 316, width: 566, height: 56, rx: 14, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.3 });
      ctx.shape(drawLayer, "text", { x: 64, y: 349, "font-size": 13, "font-weight": 800, fill: "var(--de-amber)" }, `Step Δt = ${fmt(dt, 2)}`);
      ctx.shape(drawLayer, "line", { x1: 166, y1: 344, x2: 578, y2: 344, stroke: "var(--de-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(hDt, dtToX(dt), 344);

      addReadout(ctx, [["Euler Error", fmt(eEuler, 4), "var(--de-coral)"], ["Midpoint Error", fmt(eMid, 4), "var(--de-amber)"], ["RK4 Error", fmt(eRk4, 5), "var(--de-blue)"]]);
      setStatus(ctx, !isOsc && dt >= 0.5 ? `Stiff instability! Euler blows up at Δt=${fmt(dt, 2)}` : `Δt=${fmt(dt, 2)} · RK4 error ${fmt(eRk4, 4)} vs Euler ${fmt(eEuler, 3)}`);
    }

    const modeChips = ctx.chipGroup([["osc", "y'' = −y Orbit"], ["stiff", "y' = −4y Stiff"]], mode, (v) => { mode = v; render(); });
    const dtChips = ctx.chipGroup([["0.1", "Δt 0.1"], ["0.25", "Δt 0.25"], ["0.55", "Δt 0.55"]], "0.25", (v) => { dt = Number(v); render(); });
    const resetBtn = ctx.btn("↺ Reset", () => { mode = "osc"; dt = 0.25; modeChips.setValue("osc"); dtChips.setValue("0.25"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [modeChips]);
    ctrlRow(ctx, [dtChips, resetBtn]);
    render();
  }

  // 3. MS: Bifurcations (Saddle-Node, Pitchfork & Hopf)
  function mountBifurcationsHopfPitchfork(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Bifurcation diagram and live phase portrait as parameter mu crosses 0", "0 0 640 400");
    ctx.stage.append(svg);

    let kind = "pitchfork"; // "saddle" | "pitchfork" | "hopf"
    let mu = 0.6;

    const diagBox = { x0: 32, y0: 36, w: 280, h: 316 };
    const phaseBox = { x0: 332, y0: 36, w: 280, h: 316 };
    const muMin = -1.5, muMax = 1.5;
    const muToX = (m) => diagBox.x0 + ((m - muMin) / (muMax - muMin)) * diagBox.w;
    const xToMu = (px) => clamp(Math.round((muMin + ((px - diagBox.x0) / diagBox.w) * (muMax - muMin)) * 20) / 20, -1.4, 1.4);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hMu = ctx.handle(handleLayer, muToX(mu), diagBox.y0 + diagBox.h / 2, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "μ", pulse: true,
      attrs: { "aria-label": "Drag bifurcation parameter mu" },
      onDrag: { onMove: (px) => { mu = xToMu(px); ctx.sfx.tone(220 + (mu + 1.5) * 70, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, diagBox, { xCols: 6, yRows: 4, xLabel: "Parameter μ", yLabel: kind === "hopf" ? "Radius r*" : "Equilibrium x*" });
      const dMid = diagBox.y0 + diagBox.h / 2;
      const mu0X = muToX(0);
      ctx.shape(drawLayer, "line", { x1: diagBox.x0, y1: dMid, x2: diagBox.x0 + diagBox.w, y2: dMid, stroke: "var(--de-axis)", "stroke-width": 1.2 });
      ctx.shape(drawLayer, "line", { x1: mu0X, y1: diagBox.y0, x2: mu0X, y2: diagBox.y0 + diagBox.h, stroke: "var(--de-grid)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
      const xToPy = (x) => dMid - (x / 1.5) * (diagBox.h * 0.42);

      if (kind === "saddle") {
        const upPts = [], dnPts = [];
        for (let i = 0; i <= 80; i++) {
          const m = (i / 80) * muMax;
          upPts.push([muToX(m), xToPy(Math.sqrt(m))]);
          dnPts.push([muToX(m), xToPy(-Math.sqrt(m))]);
        }
        ctx.shape(drawLayer, "path", { d: buildClippedPath(upPts, diagBox.x0, diagBox.y0, diagBox.x0 + diagBox.w, diagBox.y0 + diagBox.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3 });
        ctx.shape(drawLayer, "path", { d: buildClippedPath(dnPts, diagBox.x0, diagBox.y0, diagBox.x0 + diagBox.w, diagBox.y0 + diagBox.h), fill: "none", stroke: "var(--de-coral)", "stroke-width": 2.6, "stroke-dasharray": "5 4" });
      } else if (kind === "pitchfork") {
        ctx.shape(drawLayer, "line", { x1: diagBox.x0, y1: dMid, x2: mu0X, y2: dMid, stroke: "var(--de-mint)", "stroke-width": 3 });
        ctx.shape(drawLayer, "line", { x1: mu0X, y1: dMid, x2: diagBox.x0 + diagBox.w, y2: dMid, stroke: "var(--de-coral)", "stroke-width": 2.6, "stroke-dasharray": "5 4" });
        const upPts = [], dnPts = [];
        for (let i = 0; i <= 80; i++) {
          const m = (i / 80) * muMax;
          upPts.push([muToX(m), xToPy(Math.sqrt(m))]);
          dnPts.push([muToX(m), xToPy(-Math.sqrt(m))]);
        }
        ctx.shape(drawLayer, "path", { d: buildClippedPath(upPts, diagBox.x0, diagBox.y0, diagBox.x0 + diagBox.w, diagBox.y0 + diagBox.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3 });
        ctx.shape(drawLayer, "path", { d: buildClippedPath(dnPts, diagBox.x0, diagBox.y0, diagBox.x0 + diagBox.w, diagBox.y0 + diagBox.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3 });
      } else {
        ctx.shape(drawLayer, "line", { x1: diagBox.x0, y1: dMid, x2: mu0X, y2: dMid, stroke: "var(--de-mint)", "stroke-width": 3 });
        ctx.shape(drawLayer, "line", { x1: mu0X, y1: dMid, x2: diagBox.x0 + diagBox.w, y2: dMid, stroke: "var(--de-coral)", "stroke-width": 2.6, "stroke-dasharray": "5 4" });
        const upPts = [], dnPts = [];
        for (let i = 0; i <= 80; i++) {
          const m = (i / 80) * muMax;
          upPts.push([muToX(m), xToPy(Math.sqrt(m))]);
          dnPts.push([muToX(m), xToPy(-Math.sqrt(m))]);
        }
        ctx.shape(drawLayer, "path", { d: buildClippedPath(upPts, diagBox.x0, diagBox.y0, diagBox.x0 + diagBox.w, diagBox.y0 + diagBox.h), fill: "none", stroke: "var(--de-blue)", "stroke-width": 3 });
        ctx.shape(drawLayer, "path", { d: buildClippedPath(dnPts, diagBox.x0, diagBox.y0, diagBox.x0 + diagBox.w, diagBox.y0 + diagBox.h), fill: "none", stroke: "var(--de-blue)", "stroke-width": 3 });
      }

      const curMuX = muToX(mu);
      ctx.shape(drawLayer, "line", { x1: curMuX, y1: diagBox.y0, x2: curMuX, y2: diagBox.y0 + diagBox.h, stroke: "var(--de-amber)", "stroke-width": 2 });

      // Right panel: Potential / Flow or Hopf 2D spiral
      drawPlotAxes(ctx, drawLayer, phaseBox, { xCols: 5, yRows: 5, xLabel: kind === "hopf" ? "x" : "x", yLabel: kind === "hopf" ? "y" : "dx/dt" });
      const pcx = phaseBox.x0 + phaseBox.w / 2, pcy = phaseBox.y0 + phaseBox.h / 2;
      ctx.shape(drawLayer, "line", { x1: phaseBox.x0, y1: pcy, x2: phaseBox.x0 + phaseBox.w, y2: pcy, stroke: "var(--de-axis)", "stroke-width": 1.2 });
      ctx.shape(drawLayer, "line", { x1: pcx, y1: phaseBox.y0, x2: pcx, y2: phaseBox.y0 + phaseBox.h, stroke: "var(--de-axis)", "stroke-width": 1.2 });

      if (kind === "hopf") {
        const sc = 76;
        for (const [sx0, sy0, col] of [[1.3, 0, "var(--de-blue)"], [0.18, 0, "var(--de-mint)"]]) {
          const pts = [];
          let x = sx0, y = sy0;
          for (let i = 0; i < 240; i++) {
            pts.push([pcx + x * sc, pcy - y * sc]);
            const r2 = x * x + y * y;
            [x, y] = rk4Step((_, [xx, yy]) => [(mu - r2) * xx - 2.2 * yy, 2.2 * xx + (mu - r2) * yy], 0, [x, y], 0.04);
          }
          ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, phaseBox.x0, phaseBox.y0, phaseBox.x0 + phaseBox.w, phaseBox.y0 + phaseBox.h), fill: "none", stroke: col, "stroke-width": 2.6 });
        }
        if (mu > 0) {
          ctx.shape(drawLayer, "circle", { cx: pcx, cy: pcy, r: (Math.sqrt(mu) * sc).toFixed(1), fill: "none", stroke: "var(--de-amber)", "stroke-width": 2.4, "stroke-dasharray": "5 4" });
        }
      } else {
        const f = (x) => (kind === "saddle" ? mu - x * x : mu * x - x * x * x);
        const pts = [];
        for (let i = 0; i <= 120; i++) {
          const x = -1.6 + (i / 120) * 3.2;
          pts.push([pcx + (x / 1.6) * (phaseBox.w * 0.45), pcy - (f(x) / 2.2) * (phaseBox.h * 0.42)]);
        }
        ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, phaseBox.x0, phaseBox.y0, phaseBox.x0 + phaseBox.w, phaseBox.y0 + phaseBox.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.4 });
      }

      moveHandle(hMu, curMuX, dMid);
      addReadout(ctx, [
        ["Type", kind === "saddle" ? "Saddle-Node" : kind === "pitchfork" ? "Supercritical Pitchfork" : "Hopf Cycle"],
        ["Parameter μ", fmt(mu, 2), "var(--de-amber)"],
        ["Regime", mu > 0 ? "Post-Bifurcation (Split/Cycle)" : mu < 0 ? "Single Stable Rest" : "Critical Threshold μ=0"],
      ]);
      setStatus(ctx, `μ = ${fmt(mu, 2)} · ${mu > 0 ? "New states born past μ = 0!" : "Before bifurcation threshold μ = 0"}`);
    }

    const kindChips = ctx.chipGroup([["saddle", "Saddle-Node"], ["pitchfork", "Pitchfork"], ["hopf", "Hopf Cycle"]], kind, (v) => { kind = v; render(); });
    const resetBtn = ctx.btn("↺ μ = 0.6", () => { mu = 0.6; ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [kindChips, resetBtn]);
    render();
  }

  // 4. PhD (Preserved in U5, <canvas> enhanced): Lorenz Butterfly Chaos
  function mountLorenzButterflyChaos(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const { g2d, svg, cssVar } = canvasStage(ctx, "Two diverging Lorenz butterfly trajectories projected in 3D on canvas");

    const sigma = 10, rho = 28, beta = 8 / 3;
    let dx0 = 0.01, yawDeg = 22, maxIdx = 1400, playing = false, rafId = 0, lastTs = 0;
    const totalSteps = 2200, dt = 0.01;

    const mainBox = { x0: 28, y0: 24, w: 396, h: 274 };
    const divBox = { x0: 440, y0: 24, w: 174, h: 274 };
    const dxToX = (d) => 236 + ((d - 0.001) / 0.049) * 352;
    const xToDx = (px) => clamp(Math.round((0.001 + ((px - 236) / 352) * 0.049) * 1000) / 1000, 0.001, 0.05);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hDx = ctx.handle(handleLayer, dxToX(dx0), 344, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "Δx₀", pulse: true,
      attrs: { "aria-label": "Drag initial separation delta x0" },
      onDrag: { onMove: (px) => { dx0 = xToDx(px); ctx.sfx.tone(240 + dx0 * 3200, 0.04); recompute(); render(); } },
    });

    let trajA = [], trajB = [], dists = [];
    const lorenzDer = (_, [x, y, z]) => [sigma * (y - x), x * (rho - z) - y, x * y - beta * z];

    function recompute() {
      trajA = [[1, 1, 1]]; trajB = [[1 + dx0, 1, 1]]; dists = [dx0];
      let a = [1, 1, 1], b = [1 + dx0, 1, 1];
      for (let i = 1; i <= totalSteps; i++) {
        a = rk4Step(lorenzDer, 0, a, dt);
        b = rk4Step(lorenzDer, 0, b, dt);
        trajA.push(a); trajB.push(b);
        dists.push(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
      }
    }

    function project3D([x, y, z]) {
      const th = (yawDeg * Math.PI) / 180;
      const u = x * Math.cos(th) + y * Math.sin(th);
      return [mainBox.x0 + mainBox.w / 2 + u * 6.8, mainBox.y0 + mainBox.h - 16 - (z / 52) * (mainBox.h - 30)];
    }

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const elap = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      maxIdx = Math.min(totalSteps, maxIdx + Math.max(4, Math.round(elap * 360)));
      render();
      if (maxIdx >= totalSteps) { playing = false; playBtn.textContent = "▶ Play"; playBtn.setAttribute("aria-pressed", "false"); rafId = 0; return; }
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Play";
      playBtn.setAttribute("aria-pressed", String(playing));
      if (playing && !rafId) { if (maxIdx >= totalSteps) maxIdx = 120; lastTs = 0; rafId = requestAnimationFrame(tick); }
      else if (!playing && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, mainBox, { xCols: 6, yRows: 4, xLabel: "Wing projection (x, y)", yLabel: "Vertical z" });

      const subA = trajA.slice(0, maxIdx + 1).map(project3D);
      const subB = trajB.slice(0, maxIdx + 1).map(project3D);

      if (g2d) {
        g2d.clearRect(0, 0, 640, 400);
        g2d.save();
        g2d.beginPath();
        g2d.rect(mainBox.x0, mainBox.y0, mainBox.w, mainBox.h);
        g2d.clip();
        for (const [pts, col] of [[subA, cssVar("--de-blue", "#0369a1")], [subB, cssVar("--de-coral", "#be123c")]]) {
          g2d.beginPath();
          pts.forEach(([px, py], i) => { if (i === 0) g2d.moveTo(px, py); else g2d.lineTo(px, py); });
          g2d.strokeStyle = col;
          g2d.lineWidth = 1.9;
          g2d.globalAlpha = 0.88;
          g2d.stroke();
        }
        g2d.restore();
      }

      const tipA = subA[subA.length - 1], tipB = subB[subB.length - 1];
      ctx.shape(drawLayer, "circle", { cx: clamp(tipA[0], mainBox.x0 + 4, mainBox.x0 + mainBox.w - 4).toFixed(1), cy: clamp(tipA[1], mainBox.y0 + 4, mainBox.y0 + mainBox.h - 4).toFixed(1), r: 5.5, fill: "var(--de-blue)" });
      ctx.shape(drawLayer, "circle", { cx: clamp(tipB[0], mainBox.x0 + 4, mainBox.x0 + mainBox.w - 4).toFixed(1), cy: clamp(tipB[1], mainBox.y0 + 4, mainBox.y0 + mainBox.h - 4).toFixed(1), r: 5.5, fill: "var(--de-coral)" });

      drawPlotAxes(ctx, drawLayer, divBox, { xCols: 4, yRows: 4, xLabel: "Time t", yLabel: "Gap |Δr(t)|" });
      const divPts = [];
      for (let i = 0; i <= maxIdx; i += 4) {
        divPts.push([divBox.x0 + (i / totalSteps) * divBox.w, divBox.y0 + divBox.h - (clamp(dists[i], 0, 48) / 48) * (divBox.h - 24)]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(divPts, divBox.x0, divBox.y0, divBox.x0 + divBox.w, divBox.y0 + divBox.h), fill: "none", stroke: "var(--de-amber)", "stroke-width": 2.6 });

      ctx.shape(drawLayer, "rect", { x: 28, y: 316, width: 586, height: 56, rx: 14, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.3 });
      ctx.shape(drawLayer, "text", { x: 42, y: 349, "font-size": 12.5, "font-weight": 800, fill: "var(--de-amber-ink)" }, `Start Gap Δx₀ = ${dx0.toFixed(3)}`);
      ctx.shape(drawLayer, "line", { x1: 236, y1: 344, x2: 588, y2: 344, stroke: "var(--de-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(hDx, dxToX(dx0), 344);

      const curGap = dists[maxIdx] || 0, tCur = maxIdx * dt;
      const splitIdx = dists.findIndex((d) => d > 5);
      const splitT = splitIdx >= 0 ? splitIdx * dt : null;
      addReadout(ctx, [
        ["Start Gap Δx₀", dx0.toFixed(3), "var(--de-amber)"],
        ["Time / Gap |Δr|", `t=${fmt(tCur, 1)} / ${fmt(curGap, 1)}`, curGap > 5 ? "var(--de-coral)" : "var(--de-mint)"],
        ["Diverge (>5)", splitT !== null ? `t ≈ ${fmt(splitT, 1)}` : "Still together"],
      ]);
      setStatus(ctx, curGap > 5 ? `Split wings! Gap grew from ${dx0.toFixed(3)} to ${fmt(curGap, 1)}` : `t=${fmt(tCur, 1)} · Twin butterflies still shadowing together`);
    }

    const playBtn = ctx.btn("▶ Play", () => { ctx.sfx.pop(); setPlaying(!playing); }, { primary: true, pressed: false });
    const dxChips = ctx.chipGroup([["0.001", "Δx₀ 0.001"], ["0.01", "Δx₀ 0.010"], ["0.05", "Δx₀ 0.050"]], "0.01", (v) => { dx0 = Number(v); recompute(); render(); });
    const spinBtn = ctx.btn("↻ Rotate 3D", () => { yawDeg = (yawDeg + 30) % 180; ctx.sfx.pop(); render(); });
    const resetBtn = ctx.btn("↺ Reset", () => { setPlaying(false); dx0 = 0.01; maxIdx = 900; dxChips.setValue("0.01"); recompute(); ctx.sfx.whoosh(); render(); });

    recompute();
    ctrlRow(ctx, [dxChips]);
    ctrlRow(ctx, [playBtn, spinBtn, resetBtn]);
    render();
  }

  // 5. MS: Lyapunov Stability Functions V(x)
  function mountLyapunovStabilityFunctions(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Lyapunov energy bowl V(x,y) contours and trajectory derivative dV/dt", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "sink"; // "sink" | "center" | "source"
    let x0 = 1.9, y0 = 1.3;
    const plot = { x0: 58, y0: 32, w: 536, h: 330 };
    const dom = 2.8;
    const toPx = (x, y) => [
      plot.x0 + ((x + dom) / (2 * dom)) * plot.w,
      plot.y0 + plot.h - ((y + dom) / (2 * dom)) * plot.h,
    ];
    const toData = (px, py) => [
      clamp(Math.round((-dom + ((px - plot.x0) / plot.w) * 2 * dom) * 10) / 10, -2.5, 2.5),
      clamp(Math.round((-dom + ((plot.y0 + plot.h - py) / plot.h) * 2 * dom) * 10) / 10, -2.5, 2.5),
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hInit = ctx.handle(handleLayer, ...toPx(x0, y0), {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "x₀", pulse: true,
      attrs: { "aria-label": "Drag initial state on Lyapunov energy contours" },
      onDrag: { onMove: (px, py) => { [x0, y0] = toData(px, py); ctx.sfx.tone(240 + Math.hypot(x0, y0) * 50, 0.04); render(); } },
    });

    function field(x, y) {
      const c = mode === "sink" ? 0.35 : mode === "center" ? 0 : -0.25;
      return [y, -x - x * x * x - c * y];
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 6, xLabel: "x", yLabel: "y = x'" });
      const [cx, cy] = toPx(0, 0);
      for (const E of [0.6, 1.8, 3.6, 6.2]) {
        const ring = [];
        for (let i = 0; i <= 90; i++) {
          const th = (i / 90) * Math.PI * 2;
          // V(x,y) = 0.5 y^2 + 0.5 x^2 + 0.25 x^4 approx level curve
          let r = Math.sqrt(2 * E);
          for (let it = 0; it < 4; it++) {
            const xx = r * Math.cos(th), yy = r * Math.sin(th);
            const val = 0.5 * xx * xx + 0.25 * xx ** 4 + 0.5 * yy * yy;
            r *= Math.sqrt(E / Math.max(1e-4, val));
          }
          ring.push(toPx(r * Math.cos(th), r * Math.sin(th)));
        }
        ctx.shape(drawLayer, "path", { d: buildClippedPath(ring, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h) + " Z", fill: "none", stroke: "var(--de-grid)", "stroke-width": 1.6 });
      }

      const pts = [];
      let x = x0, y = y0;
      for (let i = 0; i < 240; i++) {
        pts.push(toPx(x, y));
        [x, y] = rk4Step((_, [xx, yy]) => field(xx, yy), 0, [x, y], 0.04);
        if (Math.hypot(x, y) > 5) break;
      }
      const col = mode === "sink" ? "var(--de-mint)" : mode === "center" ? "var(--de-blue)" : "var(--de-coral)";
      ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: col, "stroke-width": 3.4 });

      const [fx, fy] = field(x0, y0);
      const dVdt = (x0 + x0 ** 3) * fx + y0 * fy;
      moveHandle(hInit, ...toPx(x0, y0));
      addReadout(ctx, [
        ["Energy V(x₀,y₀)", fmt(0.5 * x0 * x0 + 0.25 * x0 ** 4 + 0.5 * y0 * y0, 2)],
        ["Power dV/dt", fmt(dVdt, 2), col],
        ["Verdict", mode === "sink" ? "Asymptotic Sink ✓" : mode === "center" ? "Conserved V̇=0" : "Blowup V̇>0!"],
      ]);
      setStatus(ctx, `V̇ = ∇V·f = ${fmt(dVdt, 2)} (${mode === "sink" ? "always ≤ 0 ⇒ stable!" : mode === "center" ? "zero ⇒ closed loop" : "positive ⇒ spirals out"})`);
    }

    const modeChips = ctx.chipGroup([["sink", "V̇ ≤ 0 Sink"], ["center", "V̇ = 0 Center"], ["source", "V̇ > 0 Unstable"]], mode, (v) => { mode = v; render(); });
    const resetBtn = ctx.btn("↺ Reset", () => { x0 = 1.9; y0 = 1.3; ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [modeChips, resetBtn]);
    render();
  }

  // 6. MS: Green's Functions for BVPs
  function mountGreensFunctionsBvp(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Green's function tent G(x, xi) for -u'' = f(x) with pinned ends", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "point"; // "point" | "uniform"
    let xi = 0.35;
    const plot = { x0: 58, y0: 42, w: 540, h: 294 };
    const xToPx = (x) => plot.x0 + x * plot.w;
    const uToPy = (u) => plot.y0 + plot.h - (clamp(u, 0, 0.30) / 0.30) * (plot.h - 18);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hXi = ctx.handle(handleLayer, xToPx(xi), plot.y0 + plot.h, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "ξ", pulse: true,
      attrs: { "aria-label": "Drag Green's function impulse position xi" },
      onDrag: { onMove: (px) => { xi = clamp(Math.round(((px - plot.x0) / plot.w) * 20) / 20, 0.05, 0.95); ctx.sfx.tone(240 + xi * 160, 0.04); render(); } },
    });

    const G = (x, s) => (x <= s ? x * (1 - s) : s * (1 - x));

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 5, yRows: 5, xLabel: "String x ∈ [0, 1]", yLabel: "Deflection u(x)" });

      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const x = i / 100;
        const u = mode === "point" ? G(x, xi) : 0.5 * x * (1 - x) + 0.35 * G(x, xi);
        pts.push([xToPx(x), uToPy(u)]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.6 });

      const pokeX = xToPx(xi), pokeY = uToPy(mode === "point" ? G(xi, xi) : 0.5 * xi * (1 - xi) + 0.35 * G(xi, xi));
      ctx.shape(drawLayer, "line", { x1: pokeX, y1: plot.y0 + 22, x2: pokeX, y2: pokeY, stroke: "var(--de-coral)", "stroke-width": 2.4, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "circle", { cx: pokeX, cy: pokeY, r: 5.5, fill: "var(--de-coral)" });

      moveHandle(hXi, pokeX, plot.y0 + plot.h);
      addReadout(ctx, [
        ["Poke Spot ξ", fmt(xi, 2), "var(--de-amber)"],
        ["Peak G(ξ, ξ)", fmt(xi * (1 - xi), 3), "var(--de-mint)"],
        ["Mode", mode === "point" ? "Impulse δ(x − ξ)" : "Uniform + Impulse"],
      ]);
      setStatus(ctx, `Green's tent peaks at ξ(1−ξ) = ${fmt(xi * (1 - xi), 3)}!`);
    }

    const modeChips = ctx.chipGroup([["point", "⛺ Point Impulse"], ["uniform", "⚖️ Load + Poke"]], mode, (v) => { mode = v; render(); });
    const resetBtn = ctx.btn("↺ Center ξ=0.5", () => { xi = 0.5; ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [modeChips, resetBtn]);
    render();
  }

  // 7. MS: Perturbation & Boundary Layers (ε y'' + y' + y = 0)
  function mountPerturbationBoundaryLayers(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Singular perturbation boundary layer epsilon y'' + y' + y = 0 near x=0", "0 0 640 400");
    ctx.stage.append(svg);

    let eps = 0.08;
    const plot = { x0: 58, y0: 42, w: 540, h: 294 };
    const xToPx = (x) => plot.x0 + x * plot.w;
    const yToPy = (y) => plot.y0 + plot.h - (clamp(y, 0, 3.0) / 3.0) * (plot.h - 14);
    const epsToX = (e) => plot.x0 + ((e - 0.02) / 0.23) * plot.w;
    const xToEps = (px) => clamp(Math.round((0.02 + ((px - plot.x0) / plot.w) * 0.23) * 100) / 100, 0.02, 0.25);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hEps = ctx.handle(handleLayer, epsToX(eps), plot.y0 + plot.h, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "ε", pulse: true,
      attrs: { "aria-label": "Drag perturbation thickness epsilon" },
      onDrag: { onMove: (px) => { eps = xToEps(px); ctx.sfx.tone(240 + (0.26 - eps) * 450, 0.04); render(); } },
    });

    function exactY(x) {
      const disc = Math.sqrt(Math.max(1e-6, 1 - 4 * eps));
      const r1 = (-1 + disc) / (2 * eps);
      const r2 = (-1 - disc) / (2 * eps);
      const denom = Math.exp(r1) - Math.exp(r2);
      return (Math.exp(r1 * x) - Math.exp(r2 * x)) / denom;
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 5, yRows: 6, xLabel: "x ∈ [0, 1]", yLabel: "y(x) · Outer e^{1−x}" });

      // Boundary layer highlight strip of width 3*eps
      ctx.shape(drawLayer, "rect", {
        x: plot.x0, y: plot.y0, width: Math.min(plot.w, eps * 3 * plot.w).toFixed(1), height: plot.h,
        fill: "var(--de-coral-fill)", opacity: 0.55,
      });

      const outerPts = [], exactPts = [], matchPts = [];
      for (let i = 0; i <= 140; i++) {
        const x = i / 140;
        const yOut = Math.exp(1 - x);
        const yMatch = Math.exp(1 - x) - Math.exp(1 - x / eps);
        outerPts.push([xToPx(x), yToPy(yOut)]);
        matchPts.push([xToPx(x), yToPy(yMatch)]);
        exactPts.push([xToPx(x), yToPy(exactY(x))]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(outerPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-grid)", "stroke-width": 2.2, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(matchPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-amber)", "stroke-width": 2.8, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(exactPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-blue)", "stroke-width": 3.5 });

      moveHandle(hEps, epsToX(eps), plot.y0 + plot.h);
      addReadout(ctx, [
        ["Small ε", fmt(eps, 2), "var(--de-amber)"],
        ["Layer Width O(ε)", fmt(eps * 3, 2), "var(--de-coral)"],
        ["Outer Limit y(0⁺)", "e ≈ 2.72", "var(--de-blue)"],
      ]);
      setStatus(ctx, `Boundary layer width ≈ ${fmt(eps, 2)} hugs x=0 while matched curve tracks exact!`);
    }

    const epsChips = ctx.chipGroup([["0.02", "Thin ε=0.02"], ["0.08", "ε=0.08"], ["0.2", "Wide ε=0.20"]], "0.08", (v) => { eps = Number(v); render(); });
    const resetBtn = ctx.btn("↺ Reset", () => { eps = 0.08; epsChips.setValue("0.08"); ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [epsChips, resetBtn]);
    render();
  }

  // 8. MS: Method of Characteristics & Burgers Shockwaves (<canvas>)
  function mountCharacteristicsBurgersShocks(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const { g2d, svg, cssVar } = canvasStage(ctx, "Inviscid Burgers characteristics rays and steepening shock wave canvas");

    const N = 80;
    let nu = 0.015;
    let tStep = 0;
    let playing = true;
    let rafId = 0;
    let lastTs = 0;
    let u = new Float64Array(N);

    const waveBox = { x0: 44, y0: 28, w: 556, h: 174 };
    const charBox = { x0: 44, y0: 218, w: 556, h: 148 };

    function initWave() {
      tStep = 0;
      for (let i = 0; i < N; i++) {
        const x = (i / (N - 1)) * 2 - 1;
        u[i] = 0.9 * Math.exp(-x * x * 4.5);
      }
    }

    const drawLayer = ctx.shape(svg, "g", { class: "de-clickable" });
    drawLayer.addEventListener("click", () => { initWave(); ctx.sfx.pop(); render(); });

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const n = Math.max(1, Math.round(dt * 45));
      for (let k = 0; k < n; k++) {
        u = F.burgers1dStep(u, nu, 0.03, 2 / (N - 1));
        tStep += 0.03;
      }
      if (tStep > 2.6) initWave();
      render();
      rafId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      if (g2d) {
        g2d.clearRect(0, 0, 640, 400);
        // Characteristics rays in (x, t) bottom box
        g2d.save();
        g2d.beginPath();
        g2d.rect(charBox.x0, charBox.y0, charBox.w, charBox.h);
        g2d.clip();
        g2d.strokeStyle = cssVar("--de-amber", "#9a4504");
        g2d.lineWidth = 1.4;
        g2d.globalAlpha = 0.55;
        for (let k = 0; k <= 24; k++) {
          const x0 = -1 + (k / 24) * 2;
          const u0 = 0.9 * Math.exp(-x0 * x0 * 4.5);
          const x1 = x0 + u0 * 2.5;
          const px0 = charBox.x0 + ((x0 + 1) / 2) * charBox.w;
          const px1 = charBox.x0 + ((x1 + 1) / 2) * charBox.w;
          g2d.beginPath();
          g2d.moveTo(px0, charBox.y0 + charBox.h);
          g2d.lineTo(px1, charBox.y0);
          g2d.stroke();
        }
        // Current time bar
        const ty = charBox.y0 + charBox.h - (clamp(tStep, 0, 2.5) / 2.5) * charBox.h;
        g2d.globalAlpha = 0.95;
        g2d.strokeStyle = cssVar("--de-coral", "#be123c");
        g2d.lineWidth = 2.4;
        g2d.beginPath();
        g2d.moveTo(charBox.x0, ty);
        g2d.lineTo(charBox.x0 + charBox.w, ty);
        g2d.stroke();
        g2d.restore();
      }

      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, waveBox, { xCols: 8, yRows: 4, xLabel: "Space x", yLabel: "Wave u(x,t)" });
      drawPlotAxes(ctx, drawLayer, charBox, { xCols: 8, yRows: 3, xLabel: "x", yLabel: "Characteristics (x, t)" });

      const pts = [];
      for (let i = 0; i < N; i++) {
        pts.push([waveBox.x0 + (i / (N - 1)) * waveBox.w, waveBox.y0 + waveBox.h - 14 - clamp(u[i], 0, 1.1) * (waveBox.h - 28)]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, waveBox.x0, waveBox.y0, waveBox.x0 + waveBox.w, waveBox.y0 + waveBox.h), fill: "none", stroke: "var(--de-blue)", "stroke-width": 3.5 });

      addReadout(ctx, [
        ["Time t", fmt(tStep, 2), "var(--de-coral)"],
        ["Viscosity ν", fmt(nu, 3), "var(--de-mint)"],
        ["Shock Speed s", "½(u_L + u_R)"],
      ]);
      setStatus(ctx, tStep > 0.7 ? "Characteristics cross! Shock front forms." : "Fast wave crest races ahead of slow trough…");
    }

    const playBtn = ctx.btn("⏸ Pause", () => {
      playing = !playing;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Run";
      if (playing && !rafId) { lastTs = 0; rafId = requestAnimationFrame(tick); }
    }, { primary: true });
    const nuChips = ctx.chipGroup([["0.005", "Sharp ν=0.005"], ["0.015", "ν=0.015"], ["0.05", "Smooth ν=0.05"]], "0.015", (v) => { nu = Number(v); initWave(); render(); });
    const resetBtn = ctx.btn("↺ Restart", () => { initWave(); ctx.sfx.whoosh(); render(); });

    initWave();
    ctrlRow(ctx, [nuChips]);
    ctrlRow(ctx, [playBtn, resetBtn]);
    rafId = requestAnimationFrame(tick);
    render();
  }

  // 9. MS: Stiff ODEs & Implicit Backward Euler Stability
  function mountStiffOdesBackwardEuler(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Stiff ODE comparison of unstable Forward Euler vs A-stable Backward Euler", "0 0 640 400");
    ctx.stage.append(svg);

    let lam = -20; // stiff decay rate in [-40, -4]
    let dt = 0.14;
    const tMax = 1.6;
    const plot = { x0: 60, y0: 40, w: 538, h: 294 };
    const tToX = (t) => plot.x0 + (t / tMax) * plot.w;
    const yToPy = (y) => plot.y0 + plot.h / 2 - clamp(y, -2.5, 2.5) * (plot.h * 0.38);
    const dtToX = (d) => plot.x0 + ((d - 0.04) / 0.24) * plot.w;
    const xToDt = (px) => clamp(Math.round((0.04 + ((px - plot.x0) / plot.w) * 0.24) * 50) / 50, 0.04, 0.28);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hDt = ctx.handle(handleLayer, dtToX(dt), plot.y0 + plot.h, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "Δt", pulse: true,
      attrs: { "aria-label": "Drag time step delta t" },
      onDrag: { onMove: (px) => { dt = xToDt(px); ctx.sfx.tone(240 + dt * 400, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 8, yRows: 4, xLabel: "Time t", yLabel: "y' = λ(y − cos t) − sin t" });
      const yMid = yToPy(0);
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: yMid, x2: plot.x0 + plot.w, y2: yMid, stroke: "var(--de-axis)", "stroke-width": 1.3 });

      const exPts = [];
      for (let i = 0; i <= 100; i++) {
        const t = (i / 100) * tMax;
        exPts.push([tToX(t), yToPy(Math.cos(t) + 0.6 * Math.exp(lam * t))]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(exPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 2.6, "stroke-dasharray": "6 4" });

      const steps = Math.max(2, Math.round(tMax / dt));
      let yf = 1.6, yb = 1.6;
      const fwdPts = [[tToX(0), yToPy(yf)]], bwdPts = [[tToX(0), yToPy(yb)]];
      for (let i = 1; i <= steps; i++) {
        const tPrev = (i - 1) * dt, tNow = i * dt;
        yf = clamp(yf + dt * (lam * (yf - Math.cos(tPrev)) - Math.sin(tPrev)), -6, 6);
        yb = (yb + dt * (-lam * Math.cos(tNow) - Math.sin(tNow))) / (1 - dt * lam);
        fwdPts.push([tToX(tNow), yToPy(yf)]);
        bwdPts.push([tToX(tNow), yToPy(yb)]);
      }

      ctx.shape(drawLayer, "path", { d: buildClippedPath(fwdPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-coral)", "stroke-width": 2.8 });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(bwdPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-blue)", "stroke-width": 3.4 });

      moveHandle(hDt, dtToX(dt), plot.y0 + plot.h);
      const ampFactor = Math.abs(1 + lam * dt);
      const unstable = ampFactor > 1;
      addReadout(ctx, [
        ["Stiffness λ / Δt", `${lam} / ${fmt(dt, 2)}`],
        ["|1 + λΔt|", fmt(ampFactor, 2), unstable ? "var(--de-coral)" : "var(--de-mint)"],
        ["Forward vs Backward", unstable ? "Fwd Explodes! / Bwd Calm" : "Both Stable ✓"],
      ]);
      setStatus(ctx, unstable ? `Forward Euler blows up (|1+λΔt|=${fmt(ampFactor, 2)} > 1), Backward holds!` : `Both stable at Δt = ${fmt(dt, 2)}`, unstable ? "warn" : "good");
    }

    const lamChips = ctx.chipGroup([["-8", "λ = −8"], ["-20", "λ = −20"], ["-36", "λ = −36"]], "-20", (v) => { lam = Number(v); render(); });
    const resetBtn = ctx.btn("↺ Reset", () => { lam = -20; dt = 0.14; lamChips.setValue("-20"); ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [lamChips, resetBtn]);
    render();
  }

  // 10. MS: Symplectic Verlet Energy Conservation
  function mountSymplecticVerletEnergy(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Long-time orbital phase portrait and total Hamiltonian energy H(q,p)", "0 0 640 400");
    ctx.stage.append(svg);

    let dt = 0.18;
    const steps = 220;
    const phaseBox = { x0: 32, y0: 38, w: 268, h: 280 };
    const enBox = { x0: 318, y0: 38, w: 294, h: 280 };
    const dtToX = (d) => 176 + ((d - 0.05) / 0.30) * 380;
    const xToDt = (px) => clamp(Math.round((0.05 + ((px - 176) / 380) * 0.30) * 50) / 50, 0.05, 0.35);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hDt = ctx.handle(handleLayer, dtToX(dt), 350, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "Δt", pulse: true,
      attrs: { "aria-label": "Drag symplectic step size delta t" },
      onDrag: { onMove: (px) => { dt = xToDt(px); ctx.sfx.tone(240 + dt * 300, 0.04); render(); } },
    });

    function runSolver(kind) {
      let q = 1.0, p = 0.0;
      const orb = [[q, p]], energy = [0.5 * (q * q + p * p)];
      for (let i = 0; i < steps; i++) {
        if (kind === "euler") {
          const nq = q + dt * p, np = p - dt * q;
          q = clamp(nq, -4, 4); p = clamp(np, -4, 4);
        } else if (kind === "rk4") {
          [q, p] = rk4Step((_, [qq, pp]) => [pp, -qq], 0, [q, p], dt);
        } else {
          const out = F.verletStep((x) => -x, q, p, dt);
          q = out.x; p = out.v;
        }
        orb.push([q, p]);
        energy.push(0.5 * (q * q + p * p));
      }
      return { orb, energy };
    }

    function render() {
      drawLayer.replaceChildren();
      const eul = runSolver("euler"), rk = runSolver("rk4"), ver = runSolver("verlet");

      drawPlotAxes(ctx, drawLayer, phaseBox, { xCols: 4, yRows: 4, xLabel: "q", yLabel: "p" });
      const pcx = phaseBox.x0 + phaseBox.w / 2, pcy = phaseBox.y0 + phaseBox.h / 2, sc = 56;
      ctx.shape(drawLayer, "circle", { cx: pcx, cy: pcy, r: sc, fill: "none", stroke: "var(--de-grid)", "stroke-width": 2 });
      for (const [res, col] of [[eul, "var(--de-coral)"], [rk, "var(--de-blue)"], [ver, "var(--de-mint)"]]) {
        const pts = res.orb.map(([q, p]) => [pcx + q * sc, pcy - p * sc]);
        ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, phaseBox.x0, phaseBox.y0, phaseBox.x0 + phaseBox.w, phaseBox.y0 + phaseBox.h), fill: "none", stroke: col, "stroke-width": 2.4 });
      }

      drawPlotAxes(ctx, drawLayer, enBox, { xCols: 5, yRows: 4, xLabel: "Steps", yLabel: "Energy H(q,p)" });
      const eToY = (e) => enBox.y0 + enBox.h - (clamp(e, 0, 1.5) / 1.5) * (enBox.h - 18);
      ctx.shape(drawLayer, "line", { x1: enBox.x0, y1: eToY(0.5), x2: enBox.x0 + enBox.w, y2: eToY(0.5), stroke: "var(--de-grid)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });
      for (const [res, col] of [[eul, "var(--de-coral)"], [rk, "var(--de-blue)"], [ver, "var(--de-mint)"]]) {
        const pts = res.energy.map((e, i) => [enBox.x0 + (i / steps) * enBox.w, eToY(e)]);
        ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, enBox.x0, enBox.y0, enBox.x0 + enBox.w, enBox.y0 + enBox.h), fill: "none", stroke: col, "stroke-width": 2.6 });
      }

      ctx.shape(drawLayer, "rect", { x: 32, y: 326, width: 580, height: 48, rx: 14, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.3 });
      ctx.shape(drawLayer, "text", { x: 48, y: 355, "font-size": 13, "font-weight": 800, fill: "var(--de-amber)" }, `Step Δt = ${fmt(dt, 2)}`);
      ctx.shape(drawLayer, "line", { x1: 176, y1: 350, x2: 556, y2: 350, stroke: "var(--de-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(hDt, dtToX(dt), 350);

      addReadout(ctx, [
        ["Euler End H", fmt(eul.energy[steps], 3), "var(--de-coral)"],
        ["RK4 End H", fmt(rk.energy[steps], 4), "var(--de-blue)"],
        ["Verlet End H", fmt(ver.energy[steps], 4), "var(--de-mint)"],
      ]);
      setStatus(ctx, `Exact H=0.500 · Verlet bounds energy forever while Euler drifts!`);
    }

    const dtChips = ctx.chipGroup([["0.1", "Δt = 0.10"], ["0.18", "Δt = 0.18"], ["0.3", "Δt = 0.30"]], "0.18", (v) => { dt = Number(v); render(); });
    const resetBtn = ctx.btn("↺ Reset", () => { dt = 0.18; dtChips.setValue("0.18"); ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [dtChips, resetBtn]);
    render();
  }

  S.registerUnit("differential_equations", "u5-ms-dynamics-numerics", [
    {
      id: "predator-prey-phase",
      tier: "ms",
      icon: "🦊",
      title: "Lotka-Volterra Phase Orbit",
      prompt: "Drag starting Rabbits & Foxes! Watch both populations chase in a closed loop.",
      speech: {
        en: "Drag starting rabbits and foxes in the phase plane! Watch their endless cycle loop.",
        fr: "Fais glisser les lapins et renards initiaux dans le plan de phase !",
        zh: "在相平面里拖动兔子和狐狸的初始数量，看看它们怎样画出闭合循环。",
        yue: "喺相平面入面拖動兔仔同狐狸嘅初始數量，睇下佢哋點樣畫出閉合循環。",
      },
      biggerIdea: {
        summary: "Lush clover feeds more rabbits; plentiful rabbits feed more foxes; too many foxes thin the rabbits; hungry foxes dwindle—and the meadow blooms anew in an endless silent waltz.",
        formula: "dR/dt = αR − βRF,   dF/dt = δRF − γF",
        note: "The conserved quantity V(R, F) = δR − γ ln(R) + βF − α ln(F) keeps trajectories closed around (γ/δ, α/β).",
      },
      mount: mountPredatorPreyPhase,
    },
    {
      id: "rk4-vs-euler",
      tier: "ms",
      icon: "🏎️",
      title: "RK4 vs Midpoint vs Euler",
      prompt: "Push step size Δt larger! Watch Euler spin out while RK4 stays on track.",
      speech: {
        en: "Increase step size delta t! Watch Euler drift outward while RK4 hugs the true orbit.",
        fr: "Augmente le pas delta t et compare Euler, point milieu et RK4.",
        zh: "调大步长 Δt，看看欧拉法怎样漂移甚至发散，而四阶龙格库塔稳稳贴合轨道。",
        yue: "調大步長 Δt，睇下歐拉法點樣漂移甚至發散，而四階龍格庫塔穩穩貼合軌道。",
      },
      biggerIdea: {
        summary: "Euler peeks only at the start of a step, so curves push him off the track. Midpoint peeks halfway across, while 4th-order Runge-Kutta blends four smart peeks to glide right along the orbit!",
        formula: "RK4: y_{n+1} = y_n + (Δt/6)(k₁ + 2k₂ + 2k₃ + k₄),   error O(Δt⁴)",
        note: "For y' = −4y, Forward Euler requires |1 − 4Δt| ≤ 1 (Δt ≤ 0.5) for stability; beyond 0.5 it oscillates and diverges.",
      },
      mount: mountRk4VsEuler,
    },
    {
      id: "bifurcations-hopf-pitchfork",
      tier: "ms",
      icon: "🌿",
      title: "Saddle-Node, Pitchfork & Hopf",
      prompt: "Drag control μ across 0! Watch fixed points collide, split, or bloom into a Hopf cycle.",
      speech: {
        en: "Drag parameter mu past zero! Watch equilibrium branches collide, split, or bloom into a pulsing Hopf limit cycle.",
        fr: "Fais glisser mu au-delà de zéro pour déclencher les bifurcations nœud-col, fourche et Hopf !",
        zh: "把参数 μ 拖过零点！看看平衡点怎样碰撞消失、分叉成两个分支，或长出霍普夫极限环。",
        yue: "將參數 μ 拖過零點！睇下平衡點點樣碰撞消失、分叉成兩支，或者生出霍普夫極限環。",
      },
      biggerIdea: {
        summary: "As a knob μ slowly crosses a critical tip, the whole landscape of rest states transforms at once: two equilibria can vanish in a saddle-node, split in a pitchfork, or spin into a Hopf cycle!",
        formula: "x' = μ − x²,   x' = μx − x³,   r' = μr − r³",
        note: "Bifurcations mark sudden qualitative leaps in climate, ecology, and electronics.",
      },
      mount: mountBifurcationsHopfPitchfork,
    },
    {
      id: "lorenz-butterfly-chaos",
      tier: "phd",
      icon: "🦋",
      title: "Lorenz Butterfly Chaos",
      prompt: "Set the tiny gap Δx₀ and hit Play! Watch twin paths hug together then split wings.",
      speech: {
        en: "Set a tiny initial gap and press Play! Watch twin trajectories diverge across butterfly wings.",
        fr: "Choisis un petit écart initial et regarde les deux ailes du papillon de Lorenz.",
        zh: "设一个微小的初值差距并点击播放！看看两条轨迹怎样先重合，再飞向蝴蝶的不同翅膀。",
        yue: "設一個微小嘅初值差距再撳播放！睇下兩條軌跡點樣先重合，再飛向蝴蝶嘅唔同翅膀。",
      },
      biggerIdea: {
        summary: "Two tiny snowflakes starting a hair's breadth apart ride the very same swirl at first—until one tips left and the other tips right onto opposite wings of the butterfly!",
        formula: "x' = σ(y−x),   y' = x(ρ−z)−y,   z' = xy−βz   (σ=10, ρ=28, β=8/3)",
        note: "Poincaré-Bendixson forbids chaos in 2D smooth autonomous flows; Lorenz needs 3 dimensions to fold and stretch.",
      },
      mount: mountLorenzButterflyChaos,
    },
    {
      id: "lyapunov-stability-functions",
      tier: "ms",
      icon: "🥣",
      title: "Lyapunov Energy Bowls V(x)",
      prompt: "Drag (x₀, y₀) onto the energy contours! Prove stability from dV/dt < 0 without solving.",
      speech: {
        en: "Drag x zero onto the energy bowl contours! When energy V decreases along every arrow, trajectories are trapped forever.",
        fr: "Déplace le point sur les courbes d'énergie V : si dV/dt est négatif, le système est stable !",
        zh: "在能量等高线上拖动起点！不用解出方程，只要能量函数 V 沿轨迹不断下降就能证明稳定。",
        yue: "喺能量等高線上面拖動起點！唔使解出方程，只要能量函數 V 沿軌跡不斷下降就可以證明穩定。",
      },
      biggerIdea: {
        summary: "Instead of solving a messy nonlinear ODE, build a smooth bowl V(x) around the origin. If every flow arrow points downhill (dV/dt ≤ 0), the marble can never escape!",
        formula: "V(x) > 0 (x ≠ 0),   dV/dt = ∇V(x) · f(x) ≤ 0",
        note: "LaSalle's invariance principle handles cases where dV/dt = 0 along the x-axis (where y = 0).",
      },
      mount: mountLyapunovStabilityFunctions,
    },
    {
      id: "greens-functions-bvp",
      tier: "ms",
      icon: "⛺",
      title: "Green's Functions for BVPs",
      prompt: "Drag the poke point ξ along the string! See the tent G(x, ξ) build any smooth BVP solution.",
      speech: {
        en: "Drag the poke point xi along the string! Every smooth load is just a weighted sum of these Green's function tents.",
        fr: "Fais glisser le point d'impulsion xi pour construire la fonction de Green en tente !",
        zh: "沿着琴弦拖动敲击点 ξ！每个连续载荷的变形都是这些帐篷形格林函数的线性叠加。",
        yue: "沿住琴弦拖動敲擊點 ξ！每個連續載荷嘅變形都係呢啲帳篷形格林函數嘅線性疊加。",
      },
      biggerIdea: {
        summary: "Poke a taut string at one spot ξ and it forms a crisp triangular tent G(x, ξ). Because linear equations obey superposition, any distributed weight f(ξ) just blends those tents together!",
        formula: "−G_{xx}(x, ξ) = δ(x − ξ)   ⇒   u(x) = ∫₀¹ G(x, ξ) f(ξ) dξ",
        note: "Symmetry G(x, ξ) = G(ξ, x) follows from self-adjointness of −d²/dx² (Maxwell's reciprocity).",
      },
      mount: mountGreensFunctionsBvp,
    },
    {
      id: "perturbation-boundary-layers",
      tier: "ms",
      icon: "📐",
      title: "Perturbation & Boundary Layers",
      prompt: "Shrink ε toward 0.02! Watch a razor-thin boundary layer hug x = 0 via matched asymptotics.",
      speech: {
        en: "Shrink epsilon toward zero! Dropping epsilon y double-prime works far from the wall, while an inner exponential layer fixes x equals zero.",
        fr: "Réduis epsilon près de zéro pour voir apparaître la couche limite au bord gauche !",
        zh: "把小参数 ε 调小到 0.02！外层解在 x=0 附近失效，内层边界层指数急剧弯曲来满足边界条件。",
        yue: "將小參數 ε 調細到 0.02！外層解喺 x=0 附近失效，內層邊界層指數急劇彎曲嚟滿足邊界條件。",
      },
      biggerIdea: {
        summary: "When a tiny ε multiplies the highest derivative y'', setting ε = 0 drops a boundary condition! Nature rescues it with a razor-thin boundary layer of thickness O(ε) right against the wall.",
        formula: "ε y'' + y' + y = 0   ⇒   y_matched(x) ≈ e^{1−x} − e^{1 − x/ε}",
        note: "Prandtl discovered boundary layers in 1904 to explain aerodynamic drag in high-speed fluids.",
      },
      mount: mountPerturbationBoundaryLayers,
    },
    {
      id: "characteristics-burgers-shocks",
      tier: "ms",
      icon: "🌊",
      title: "Characteristics & Burgers Shocks",
      prompt: "Watch fast wave crests overtake slow troughs on (x, t) characteristics to form a shock!",
      speech: {
        en: "Watch characteristic rays cross in space-time! Higher crests travel faster and pile into a sharp shock front.",
        fr: "Observe les caractéristiques se croiser pour former une onde de choc de Burgers !",
        zh: "看时空平面里的特征线怎样相交！波峰跑得比波谷快，最终追上并形成激波陡峭前沿。",
        yue: "睇時空平面入面嘅特徵線點樣相交！波峰跑得比波谷快，最終追上並形成激波陡峭前沿。",
      },
      biggerIdea: {
        summary: "In nonlinear Burgers flow, taller parts of the wave travel faster than shorter parts. Eventually the crest catches the trough ahead—crossing characteristic lines and forging a shock wave!",
        formula: "u_t + u u_x = ν u_{xx},   Rankine–Hugoniot shock speed s = ½(u_L + u_R)",
        note: "Small viscosity ν smears the shock discontinuity into a smooth tanh-like transition of width O(ν).",
      },
      mount: mountCharacteristicsBurgersShocks,
    },
    {
      id: "stiff-odes-backward-euler",
      tier: "ms",
      icon: "🛡️",
      title: "Stiff ODEs & Backward Euler",
      prompt: "Drag stiffness λ and step Δt! Forward Euler explodes while Implicit Backward Euler holds.",
      speech: {
        en: "Drag step size delta t! Explicit Euler blows up on stiff decays, while implicit Backward Euler stays A-stable.",
        fr: "Augmente delta t sur une équation raide : Euler explicite explose, Euler implicite reste stable !",
        zh: "在刚性方程上调大步长 Δt！显式欧拉立刻剧烈发散，而隐式向后欧拉法依然稳稳贴合。",
        yue: "喺剛性方程上面調大步長 Δt！顯式歐拉即刻劇烈發散，而隱式向後歐拉法依然穩穩貼合。",
      },
      biggerIdea: {
        summary: "Stiff systems have fast transients (e^{−36t}) riding alongside slow curves. Forward Euler must take tiny Δt ≤ 2/|λ| steps or explode, whereas Backward Euler looks ahead to the next step and stays A-stable for any Δt!",
        formula: "y_{n+1} = y_n + Δt f(t_{n+1}, y_{n+1})   (A-stable for all Re(λ) < 0)",
        note: "Stiff implicit solvers power chemical kinetics, circuit SPICE, and weather models.",
      },
      mount: mountStiffOdesBackwardEuler,
    },
    {
      id: "symplectic-verlet-energy",
      tier: "ms",
      icon: "🪐",
      title: "Symplectic Verlet Energy",
      prompt: "Drag Δt and run 220 steps! Euler blows energy up, RK4 leaks slowly, Verlet bounds orbital energy.",
      speech: {
        en: "Compare Euler, RK4, and symplectic Verlet! Velocity Verlet preserves phase-space area so orbital energy stays bounded forever.",
        fr: "Compare Euler, RK4 et Verlet symplectique : seul Verlet conserve l'énergie bornée sur le long terme !",
        zh: "对比欧拉、RK4 和辛积分 Verlet！Verlet 保持相空间面积不变，让能量在几百步后依然稳稳守恒。",
        yue: "對比歐拉、RK4 同辛積分 Verlet！Verlet 保持相空間面積不變，令能量喺幾百步之後依然穩穩守恆。",
      },
      biggerIdea: {
        summary: "Even super-accurate RK4 slowly leaks energy over thousands of planetary orbits. Symplectic integrators like Velocity Verlet preserve phase-space volume exactly, keeping energy bounded near a shadow Hamiltonian forever!",
        formula: "q_{n+½} = q_n + ½Δt p_n,   p_{n+1} = p_n − Δt V'(q_{n+½}),   q_{n+1} = q_{n+½} + ½Δt p_{n+1}",
        note: "Symplectic integrators are the gold standard for solar-system dynamics and molecular simulation.",
      },
      mount: mountSymplecticVerletEnergy,
    },
  ]);
})();
