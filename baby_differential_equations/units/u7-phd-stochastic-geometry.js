/* Unit 7 (PhD): SDEs, Sobolev/Lax-Milgram, Navier-Stokes, NLS, Homogenization, Wasserstein, Inverse SL & KAM — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const D = window.DiffEqLab;
  const { clamp, fmt, wrapCtx, setStatus, moveHandle, addReadout, ctrlRow, buildClippedPath, drawPlotAxes, canvasStage } = D;

  // 1. PhD: SDEs & Fokker-Planck Density (<canvas>)
  function mountSdeFokkerPlanck(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const { g2d, svg, cssVar } = canvasStage(ctx, "240 stochastic Ornstein-Uhlenbeck particles and Fokker-Planck density canvas");

    let theta = 1.2, sigma = 1.0;
    const M = 240;
    let particles = new Float64Array(M);
    let playing = true, rafId = 0, simT = 0;

    const plot = { x0: 54, y0: 36, w: 544, h: 298 };
    const xMin = -3.0, xMax = 3.0;
    const xToPx = (x) => plot.x0 + ((x - xMin) / (xMax - xMin)) * plot.w;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const sigToX = (s) => plot.x0 + ((s - 0.3) / 1.5) * plot.w;
    const xToSig = (px) => clamp(Math.round((0.3 + ((px - plot.x0) / plot.w) * 1.5) * 20) / 20, 0.3, 1.8);

    const hSig = ctx.handle(handleLayer, sigToX(sigma), plot.y0 + plot.h, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "σ", pulse: true,
      attrs: { "aria-label": "Drag stochastic noise amplitude sigma" },
      onDrag: { onMove: (px) => { sigma = xToSig(px); ctx.sfx.tone(240 + sigma * 100, 0.04); render(); } },
    });

    function randn() {
      let u = 0, v = 0;
      while (u === 0) u = Math.random();
      while (v === 0) v = Math.random();
      return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
    }

    function resetEnsemble() {
      simT = 0;
      for (let i = 0; i < M; i++) particles[i] = -1.6 + 0.12 * randn();
    }

    function stepSDE() {
      const dt = 0.025, sq = Math.sqrt(dt);
      for (let i = 0; i < M; i++) {
        particles[i] = clamp(particles[i] - theta * particles[i] * dt + sigma * sq * randn(), -3.5, 3.5);
      }
      simT += dt;
    }

    function tick() {
      if (!playing) { rafId = 0; return; }
      stepSDE();
      render();
      rafId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      const bins = 24;
      const counts = new Array(bins).fill(0);
      for (let i = 0; i < M; i++) {
        const b = clamp(Math.floor(((particles[i] - xMin) / (xMax - xMin)) * bins), 0, bins - 1);
        counts[b]++;
      }
      const binW = (xMax - xMin) / bins;

      if (g2d) {
        g2d.clearRect(0, 0, 640, 400);
        // Histogram bars on canvas
        g2d.fillStyle = cssVar("--de-blue-fill", "rgba(3,105,161,0.22)");
        for (let b = 0; b < bins; b++) {
          const density = counts[b] / (M * binW);
          const bh = clamp(density / 1.1, 0, 1) * (plot.h - 24);
          const bx = plot.x0 + (b / bins) * plot.w;
          g2d.fillRect(bx + 2, plot.y0 + plot.h - bh, plot.w / bins - 4, bh);
        }
        // Particle dots along bottom strip
        g2d.fillStyle = cssVar("--de-amber", "#9a4504");
        for (let i = 0; i < M; i++) {
          const px = clamp(xToPx(particles[i]), plot.x0 + 3, plot.x0 + plot.w - 3);
          const py = plot.y0 + plot.h - 8 - (i % 10) * 3.5;
          g2d.beginPath();
          g2d.arc(px, py, 2.2, 0, Math.PI * 2);
          g2d.fill();
        }
      }

      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 4, xLabel: "Position x", yLabel: "Fokker-Planck p(x,t)" });

      // Analytical time-evolving Ornstein-Uhlenbeck Gaussian density
      const muT = -1.6 * Math.exp(-theta * simT);
      const varT = 0.0144 * Math.exp(-2 * theta * simT) + ((sigma * sigma) / (2 * theta)) * (1 - Math.exp(-2 * theta * simT));
      const pts = [];
      for (let i = 0; i <= 120; i++) {
        const x = xMin + (i / 120) * (xMax - xMin);
        const p = Math.exp(-((x - muT) ** 2) / (2 * varT)) / Math.sqrt(2 * Math.PI * varT);
        pts.push([xToPx(x), plot.y0 + plot.h - clamp(p / 1.1, 0, 1) * (plot.h - 24)]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.4 });

      moveHandle(hSig, sigToX(sigma), plot.y0 + plot.h);
      const statStd = Math.sqrt((sigma * sigma) / (2 * theta));
      addReadout(ctx, [
        ["Noise σ / Pull θ", `${fmt(sigma, 2)} / ${fmt(theta, 1)}`, "var(--de-amber)"],
        ["Stationary Std √(σ²/2θ)", fmt(statStd, 3), "var(--de-mint)"],
        ["Ensemble Size", `${M} SDE paths`],
      ]);
      setStatus(ctx, `Fokker-Planck bell tracks 240 jittery Ornstein-Uhlenbeck paths (σ=${fmt(sigma, 2)})`);
    }

    const thChips = ctx.chipGroup([["0.6", "Weak θ=0.6"], ["1.2", "θ=1.2"], ["2.4", "Tight θ=2.4"]], "1.2", (v) => { theta = Number(v); render(); });
    const playBtn = ctx.btn("⏸ Pause", () => {
      playing = !playing;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Run";
      if (playing && !rafId) rafId = requestAnimationFrame(tick);
    }, { primary: true });
    const resetBtn = ctx.btn("↺ Release at −1.6", () => { resetEnsemble(); ctx.sfx.whoosh(); render(); });

    resetEnsemble();
    ctrlRow(ctx, [thChips]);
    ctrlRow(ctx, [playBtn, resetBtn]);
    rafId = requestAnimationFrame(tick);
    render();
  }

  // 2. PhD: Weak Sobolev PDE & Lax-Milgram FEM Hat Functions
  function mountWeakSobolevLaxMilgram(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Piecewise linear FEM hat-function approximation minimizing H0^1 Dirichlet energy", "0 0 640 400");
    ctx.stage.append(svg);

    let N = 4; // interior elements = N
    let xBump = 0.6;
    const plot = { x0: 56, y0: 40, w: 540, h: 296 };
    const xToPx = (x) => plot.x0 + x * plot.w;
    const uToPy = (u) => plot.y0 + plot.h - (clamp(u, 0, 0.25) / 0.25) * (plot.h - 18);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hBump = ctx.handle(handleLayer, xToPx(xBump), plot.y0 + plot.h, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "f₀", pulse: true,
      attrs: { "aria-label": "Drag concentrated force position x0" },
      onDrag: { onMove: (px) => { xBump = clamp(Math.round(((px - plot.x0) / plot.w) * 20) / 20, 0.15, 0.85); ctx.sfx.tone(240 + xBump * 140, 0.04); render(); } },
    });

    const green = (x, s) => (x <= s ? x * (1 - s) : s * (1 - x));

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 5, yRows: 5, xLabel: "x ∈ [0, 1]", yLabel: "u_h(x) ∈ H₀¹" });

      // Exact solution for point load at xBump (approx smooth sharp load)
      const exPts = [];
      for (let i = 0; i <= 100; i++) {
        const x = i / 100;
        exPts.push([xToPx(x), uToPy(green(x, xBump))]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(exPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-grid)", "stroke-width": 3, "stroke-dasharray": "5 4" });

      // FEM piecewise linear nodal interpolant/Galerkin solution (exact at nodes for -u'' = delta!)
      const femPts = [];
      for (let k = 0; k <= N; k++) {
        const xk = k / N;
        femPts.push([xToPx(xk), uToPy(green(xk, xBump))]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(femPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.4 });
      for (const [px, py] of femPts) ctx.shape(drawLayer, "circle", { cx: px.toFixed(1), cy: py.toFixed(1), r: 5, fill: "var(--de-mint)" });

      // Draw one hat basis silhouette near middle
      const midK = Math.max(1, Math.floor(N / 2));
      const hatPts = [[xToPx((midK - 1) / N), uToPy(0)], [xToPx(midK / N), uToPy(0.08)], [xToPx((midK + 1) / N), uToPy(0)]];
      ctx.shape(drawLayer, "polygon", { points: hatPts.map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" "), fill: "var(--de-blue-fill)", stroke: "var(--de-blue)", "stroke-width": 1.6 });

      moveHandle(hBump, xToPx(xBump), plot.y0 + plot.h);
      const hSize = 1 / N;
      addReadout(ctx, [
        ["Mesh Elements N", `${N} (h = ${fmt(hSize, 2)})`, "var(--de-mint)"],
        ["Load Spot x₀", fmt(xBump, 2), "var(--de-amber)"],
        ["Lax-Milgram", "Coercive & Unique in H₀¹ ✓"],
      ]);
      setStatus(ctx, `Galerkin FEM with ${N} elements minimizes H₀¹ energy error!`);
    }

    const nChips = ctx.chipGroup([["2", "N=2"], ["4", "N=4"], ["8", "N=8"], ["14", "N=14"]], "4", (v) => { N = Number(v); render(); });
    const resetBtn = ctx.btn("↺ Reset", () => { N = 4; xBump = 0.6; nChips.setValue("4"); ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [nChips, resetBtn]);
    render();
  }

  // 3. PhD: Navier-Stokes Vorticity & Reynolds Regimes (<canvas>)
  function mountNavierStokesVorticity(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const { g2d, svg } = canvasStage(ctx, "2D Navier-Stokes vorticity-streamfunction vortex merger canvas");

    const NX = 36, NY = 24;
    let re = 220;
    let omega = new Float64Array(NX * NY);
    let psi = new Float64Array(NX * NY);
    let playing = true, rafId = 0, simT = 0;

    const box = { x0: 44, y0: 26, w: 552, h: 348 };

    function seedVortices() {
      simT = 0;
      omega.fill(0);
      psi.fill(0);
      // Two co-rotating vortices that merge + swirl
      for (let y = 0; y < NY; y++) {
        for (let x = 0; x < NX; x++) {
          const r1 = (x - 13) ** 2 + (y - 12) ** 2;
          const r2 = (x - 22) ** 2 + (y - 12) ** 2;
          omega[y * NX + x] = 4.5 * Math.exp(-r1 / 9) + 4.5 * Math.exp(-r2 / 9);
        }
      }
    }

    function addVortexAt(px, py) {
      const gx = clamp(((px - box.x0) / box.w) * NX, 2, NX - 3);
      const gy = clamp(((py - box.y0) / box.h) * NY, 2, NY - 3);
      for (let y = 1; y < NY - 1; y++) {
        for (let x = 1; x < NX - 1; x++) {
          const r2 = (x - gx) ** 2 + (y - gy) ** 2;
          omega[y * NX + x] += 4.2 * Math.exp(-r2 / 7);
        }
      }
      ctx.sfx.tone(260, 0.04);
      render();
    }

    const pad = ctx.shape(svg, "rect", { x: box.x0, y: box.y0, width: box.w, height: box.h, fill: "transparent", class: "de-clickable" });
    pad.addEventListener("click", (ev) => {
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
      addVortexAt(pt.x, pt.y);
    });

    function stepNS() {
      // Solve ∇²psi = -omega (10 Gauss-Seidel sweeps)
      for (let it = 0; it < 10; it++) {
        for (let y = 1; y < NY - 1; y++) {
          for (let x = 1; x < NX - 1; x++) {
            const i = y * NX + x;
            psi[i] = 0.25 * (psi[i - 1] + psi[i + 1] + psi[i - NX] + psi[i + NX] + omega[i]);
          }
        }
      }
      const next = new Float64Array(NX * NY);
      const nu = 1.8 / re;
      const dt = 0.14;
      for (let y = 1; y < NY - 1; y++) {
        for (let x = 1; x < NX - 1; x++) {
          const i = y * NX + x;
          const u = 0.5 * (psi[i + NX] - psi[i - NX]);
          const v = -0.5 * (psi[i + 1] - psi[i - 1]);
          const dOx = u >= 0 ? omega[i] - omega[i - 1] : omega[i + 1] - omega[i];
          const dOy = v >= 0 ? omega[i] - omega[i - NX] : omega[i + NX] - omega[i];
          const lap = omega[i - 1] + omega[i + 1] + omega[i - NX] + omega[i + NX] - 4 * omega[i];
          next[i] = clamp(omega[i] + dt * (-u * dOx - v * dOy + nu * lap), -8, 8);
        }
      }
      omega = next;
      simT += dt;
    }

    function tick() {
      if (!playing) { rafId = 0; return; }
      stepNS();
      render();
      rafId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      if (g2d) {
        g2d.clearRect(0, 0, 640, 400);
        const cw = box.w / NX, ch = box.h / NY;
        for (let y = 0; y < NY; y++) {
          for (let x = 0; x < NX; x++) {
            const wVal = clamp(omega[y * NX + x] / 4.0, 0, 1);
            const r = Math.round(16 + wVal * 225);
            const g = Math.round(35 + wVal * 155);
            const b = Math.round(78 + (1 - wVal) * 100);
            g2d.fillStyle = `rgb(${r},${g},${b})`;
            g2d.fillRect(box.x0 + x * cw, box.y0 + y * ch, Math.ceil(cw), Math.ceil(ch));
          }
        }
      }
      const peakW = Math.max(...omega);
      addReadout(ctx, [
        ["Reynolds Re", String(re), re >= 200 ? "var(--de-amber)" : "var(--de-blue)"],
        ["Peak Vorticity ω", fmt(peakW, 2)],
        ["Regime", re <= 40 ? "Viscous Syrup (Diffuses)" : "Inertial Vortex Merger"],
      ]);
      setStatus(ctx, `Re=${re} · Click anywhere in fluid to inject a new vortex!`);
    }

    const reChips = ctx.chipGroup([["25", "Syrup Re=25"], ["120", "Re=120"], ["400", "Swirl Re=400"]], "220", (v) => { re = Number(v); render(); });
    const playBtn = ctx.btn("⏸ Pause", () => {
      playing = !playing;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Swirl";
      if (playing && !rafId) rafId = requestAnimationFrame(tick);
    }, { primary: true });
    const resetBtn = ctx.btn("↺ Reset Twin", () => { seedVortices(); ctx.sfx.whoosh(); render(); });

    seedVortices();
    ctrlRow(ctx, [reChips]);
    ctrlRow(ctx, [playBtn, resetBtn]);
    rafId = requestAnimationFrame(tick);
    render();
  }

  // 4. PhD: Nonlinear Schrödinger Soliton Dispersion
  function mountNonlinearSchrodingerSoliton(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Nonlinear Schrodinger wavepacket comparing linear spreading vs focusing soliton", "0 0 640 400");
    ctx.stage.append(svg);

    let g = 1.0; // +1 focusing soliton, 0 linear dispersion, -1 defocusing
    let t = 0;
    let playing = true, rafId = 0, lastTs = 0;
    const N = 84;
    let re = new Float64Array(N), im = new Float64Array(N);

    const plot = { x0: 56, y0: 42, w: 540, h: 294 };

    function initPacket() {
      t = 0;
      for (let i = 0; i < N; i++) {
        const x = ((i / (N - 1)) - 0.5) * 16;
        const amp = 1.0 / Math.cosh(x);
        re[i] = amp; im[i] = 0;
      }
    }

    function stepNLS(iters = 4) {
      const dx = 16 / (N - 1), dt = 0.015;
      const c = dt / (2 * dx * dx);
      for (let k = 0; k < iters; k++) {
        const nextRe = new Float64Array(N), nextIm = new Float64Array(N);
        for (let i = 1; i < N - 1; i++) {
          const lapIm = im[i + 1] - 2 * im[i] + im[i - 1];
          const p2 = re[i] * re[i] + im[i] * im[i];
          nextRe[i] = re[i] - c * lapIm - dt * g * p2 * im[i];
        }
        for (let i = 1; i < N - 1; i++) {
          const lapRe = nextRe[i + 1] - 2 * nextRe[i] + nextRe[i - 1];
          const p2 = nextRe[i] * nextRe[i] + im[i] * im[i];
          nextIm[i] = im[i] + c * lapRe + dt * g * p2 * nextRe[i];
        }
        re = nextRe; im = nextIm;
        t += dt;
      }
    }

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      lastTs = ts;
      stepNLS(3);
      if (t > 6.0) initPacket();
      render();
      rafId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    const drawLayer = ctx.shape(svg, "g", { class: "de-clickable" });
    drawLayer.addEventListener("click", () => { initPacket(); ctx.sfx.pop(); render(); });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 8, yRows: 4, xLabel: "Space x", yLabel: "Density |ψ(x, t)|" });
      const pts = [], initPts = [];
      for (let i = 0; i < N; i++) {
        const px = plot.x0 + (i / (N - 1)) * plot.w;
        const x = ((i / (N - 1)) - 0.5) * 16;
        const mag = Math.hypot(re[i], im[i]);
        pts.push([px, plot.y0 + plot.h - 14 - clamp(mag, 0, 1.3) / 1.3 * (plot.h - 24)]);
        initPts.push([px, plot.y0 + plot.h - 14 - clamp(1 / Math.cosh(x), 0, 1.3) / 1.3 * (plot.h - 24)]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(initPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-grid)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: g > 0 ? "var(--de-mint)" : g < 0 ? "var(--de-coral)" : "var(--de-blue)", "stroke-width": 3.5 });

      const peak = Math.max(...Array.from(re, (r, i) => Math.hypot(r, im[i])));
      addReadout(ctx, [
        ["Nonlinearity g", g > 0 ? "+1 (Focusing Soliton)" : g === 0 ? "0 (Linear Spread)" : "−1 (Defocusing)"],
        ["Peak |ψ|", fmt(peak, 2), g > 0 ? "var(--de-mint)" : "var(--de-blue)"],
        ["Time t", fmt(t, 2)],
      ]);
      setStatus(ctx, g > 0 ? "Focusing NLS: self-attraction locks sech(x) shape!" : "Linear/Defocusing packet spreads out over time!");
    }

    const gChips = ctx.chipGroup([["1", "Soliton g=+1"], ["0", "Linear g=0"], ["-1", "Defocus g=−1"]], "1", (v) => { g = Number(v); initPacket(); render(); });
    const playBtn = ctx.btn("⏸ Pause", () => {
      playing = !playing;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Play";
      if (playing && !rafId) rafId = requestAnimationFrame(tick);
    }, { primary: true });
    const resetBtn = ctx.btn("↺ Reset", () => { initPacket(); ctx.sfx.whoosh(); render(); });

    initPacket();
    ctrlRow(ctx, [gChips]);
    ctrlRow(ctx, [playBtn, resetBtn]);
    rafId = requestAnimationFrame(tick);
    render();
  }

  // 5. PhD: Homogenization & Multiscale Averaging
  function mountHomogenizationMultiscale(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Multiscale oscillating conductivity converging to harmonic mean effective medium", "0 0 640 400");
    ctx.stage.append(svg);

    let eps = 0.25;
    const plot = { x0: 56, y0: 42, w: 540, h: 294 };
    const epsToX = (e) => plot.x0 + ((e - 0.04) / 0.46) * plot.w;
    const xToEps = (px) => clamp(Math.round((0.04 + ((px - plot.x0) / plot.w) * 0.46) * 50) / 50, 0.04, 0.50);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hEps = ctx.handle(handleLayer, epsToX(eps), plot.y0 + plot.h, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "ε", pulse: true,
      attrs: { "aria-label": "Drag microstructure period epsilon" },
      onDrag: { onMove: (px) => { eps = xToEps(px); ctx.sfx.tone(240 + (0.5 - eps) * 280, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 5, yRows: 5, xLabel: "x ∈ [0, 1]", yLabel: "Solution u_ε(x) vs Homogenized u*" });

      // -(a(x/eps) u')' = 1 on [0, 1], u(0)=u(1)=0; a(y) = 2 + 1.2 cos(2*pi*y)
      // Harmonic mean a* = sqrt(2^2 - 1.2^2) = sqrt(2.56) = 1.60! Arithmetic mean = 2.00!
      const N = 160;
      const dx = 1 / N;
      const invA = new Float64Array(N + 1);
      for (let i = 0; i <= N; i++) {
        const x = i * dx;
        invA[i] = 1 / (2.0 + 1.2 * Math.cos((2 * Math.PI * x) / eps));
      }
      // Integrate u'(x) = (C - x) / a(x/eps), choose C so u(1) = 0
      const int1 = new Float64Array(N + 1), intX = new Float64Array(N + 1);
      for (let i = 1; i <= N; i++) {
        const xMid = (i - 0.5) * dx;
        const ia = 1 / (2.0 + 1.2 * Math.cos((2 * Math.PI * xMid) / eps));
        int1[i] = int1[i - 1] + ia * dx;
        intX[i] = intX[i - 1] + xMid * ia * dx;
      }
      const C = intX[N] / int1[N];
      const uEps = Array.from({ length: N + 1 }, (_, i) => C * int1[i] - intX[i]);

      const aHarm = Math.sqrt(4 - 1.44); // 1.6
      const aArith = 2.0;
      const toPx = (x, u) => [plot.x0 + x * plot.w, plot.y0 + plot.h - 14 - (clamp(u, 0, 0.10) / 0.10) * (plot.h - 24)];

      const arithPts = [], harmPts = [], finePts = [];
      for (let i = 0; i <= N; i++) {
        const x = i * dx;
        arithPts.push(toPx(x, (0.5 * x * (1 - x)) / aArith));
        harmPts.push(toPx(x, (0.5 * x * (1 - x)) / aHarm));
        finePts.push(toPx(x, uEps[i]));
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(arithPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-coral)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(harmPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.4 });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(finePts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-blue)", "stroke-width": 2.2 });

      moveHandle(hEps, epsToX(eps), plot.y0 + plot.h);
      addReadout(ctx, [
        ["Period ε", fmt(eps, 2), "var(--de-amber)"],
        ["Harmonic Mean a*", "1.60 (Matches!)", "var(--de-mint)"],
        ["Arithmetic Mean", "2.00 (Wrong!)", "var(--de-coral)"],
      ]);
      setStatus(ctx, `As ε → 0, oscillatory u_ε converges to HARMONIC mean a* = 1.60!`);
    }

    const eChips = ctx.chipGroup([["0.5", "Coarse ε=0.5"], ["0.2", "ε=0.20"], ["0.05", "Fine ε=0.05"]], "0.25", (v) => { eps = Number(v); render(); });
    ctrlRow(ctx, [eChips]);
    render();
  }

  // 6. PhD: Wasserstein Gradient Flows
  function mountWassersteinGradientFlows(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Wasserstein W2 optimal transport geodesic vs L2 vertical mixing", "0 0 640 400");
    ctx.stage.append(svg);

    let t = 0.45;
    const plot = { x0: 56, y0: 42, w: 540, h: 294 };
    const xMin = -3.5, xMax = 3.5;
    const xToPx = (x) => plot.x0 + ((x - xMin) / (xMax - xMin)) * plot.w;
    const tToX = (val) => plot.x0 + val * plot.w;
    const xToT = (px) => clamp(Math.round(((px - plot.x0) / plot.w) * 20) / 20, 0, 1);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hT = ctx.handle(handleLayer, tToX(t), plot.y0 + plot.h, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "t", pulse: true,
      attrs: { "aria-label": "Scrub optimal transport interpolation time t" },
      onDrag: { onMove: (px) => { t = xToT(px); ctx.sfx.tone(220 + t * 180, 0.04); render(); } },
    });

    const gauss = (x, mu, s) => Math.exp(-((x - mu) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI));

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 7, yRows: 4, xLabel: "Space x", yLabel: "Density ρ(x, t)" });

      const mu0 = -1.7, s0 = 0.42, mu1 = 1.7, s1 = 0.65;
      const muT = (1 - t) * mu0 + t * mu1;
      const sT = (1 - t) * s0 + t * s1; // McCann displacement interpolation!

      const l2Pts = [], w2Pts = [];
      for (let i = 0; i <= 140; i++) {
        const x = xMin + (i / 140) * (xMax - xMin);
        const yL2 = (1 - t) * gauss(x, mu0, s0) + t * gauss(x, mu1, s1);
        const yW2 = gauss(x, muT, sT);
        const toPy = (y) => plot.y0 + plot.h - 14 - (clamp(y, 0, 1.05) / 1.05) * (plot.h - 24);
        l2Pts.push([xToPx(x), toPy(yL2)]);
        w2Pts.push([xToPx(x), toPy(yW2)]);
      }

      ctx.shape(drawLayer, "path", { d: buildClippedPath(l2Pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-coral)", "stroke-width": 2.6, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(w2Pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.8 });

      moveHandle(hT, tToX(t), plot.y0 + plot.h);
      addReadout(ctx, [
        ["Transport Time t", fmt(t, 2), "var(--de-amber)"],
        ["W₂ Mean μ(t)", fmt(muT, 2), "var(--de-mint)"],
        ["L² vs W₂", "Teleport Mix vs Smooth Glide"],
      ]);
      setStatus(ctx, `t=${fmt(t, 2)}: Wasserstein W₂ slides mass smoothly at μ=${fmt(muT, 2)}!`);
    }

    const tChips = ctx.chipGroup([["0", "t=0"], ["0.5", "Midpoint t=0.5"], ["1", "t=1"]], "0.45", (v) => { t = Number(v); render(); });
    ctrlRow(ctx, [tChips]);
    render();
  }

  // 7. PhD: Inverse Sturm-Liouville Intuition
  function mountInverseSturmLiouville(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Inverse Sturm-Liouville eigenvalue spectrum shifting with drum potential bump", "0 0 640 400");
    ctx.stage.append(svg);

    let xBump = 0.5;
    let bumpH = 22;
    const potBox = { x0: 40, y0: 36, w: 274, h: 300 };
    const specBox = { x0: 334, y0: 36, w: 278, h: 300 };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hBump = ctx.handle(handleLayer, potBox.x0 + xBump * potBox.w, 358, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "q", pulse: true,
      attrs: { "aria-label": "Drag potential bump position along string" },
      onDrag: { onMove: (px) => { xBump = clamp(Math.round(((px - potBox.x0) / potBox.w) * 20) / 20, 0.1, 0.9); ctx.sfx.tone(240 + xBump * 160, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, potBox, { xCols: 5, yRows: 4, xLabel: "Drum x ∈ [0, 1]", yLabel: "Potential q(x)" });
      const potPts = [];
      for (let i = 0; i <= 80; i++) {
        const x = i / 80;
        const q = bumpH * Math.exp(-((x - xBump) ** 2) / 0.008);
        potPts.push([potBox.x0 + x * potBox.w, potBox.y0 + potBox.h - 16 - (q / 30) * (potBox.h - 32)]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(potPts, potBox.x0, potBox.y0, potBox.x0 + potBox.w, potBox.y0 + potBox.h), fill: "none", stroke: "var(--de-amber)", "stroke-width": 3.2 });

      // First-order Rayleigh-Ritz spectral shifts for -y'' + q(x)y = λ y
      const shifts = [1, 2, 3, 4].map((n) => {
        const base = (n * Math.PI) ** 2;
        let integral = 0;
        for (let i = 0; i <= 100; i++) {
          const x = i / 100;
          const q = bumpH * Math.exp(-((x - xBump) ** 2) / 0.008);
          integral += 2 * Math.sin(n * Math.PI * x) ** 2 * q * 0.01;
        }
        return { n, base, lam: base + integral, shift: integral };
      });

      drawPlotAxes(ctx, drawLayer, specBox, { xCols: 4, yRows: 4, yLabel: "Spectral Shift Δλ_n" });
      const barBaseY = specBox.y0 + specBox.h - 26;
      for (const s of shifts) {
        const bx = specBox.x0 + 28 + (s.n - 1) * 60;
        const bh = clamp((s.shift / 4.2) * (specBox.h - 68), 4, specBox.h - 68);
        ctx.shape(drawLayer, "rect", { x: bx, y: (barBaseY - bh).toFixed(1), width: 34, height: bh.toFixed(1), rx: 8, fill: "var(--de-mint)" });
        ctx.shape(drawLayer, "text", { x: bx + 17, y: specBox.y0 + specBox.h - 8, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--de-ink)" }, `λ${s.n}`);
        ctx.shape(drawLayer, "text", { x: bx + 17, y: (barBaseY - 6 - bh).toFixed(1), "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--de-mint)" }, `+${fmt(s.shift, 1)}`);
      }
      ctx.shape(drawLayer, "text", { x: specBox.x0 + specBox.w / 2, y: 363, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--de-muted)" }, "Eigenmode n");

      ctx.shape(drawLayer, "rect", { x: 40, y: 342, width: 274, height: 34, rx: 10, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)" });
      ctx.shape(drawLayer, "line", { x1: potBox.x0 + 10, y1: 358, x2: potBox.x0 + potBox.w - 10, y2: 358, stroke: "var(--de-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(hBump, potBox.x0 + xBump * potBox.w, 358);

      addReadout(ctx, [
        ["Bump Location x₀", fmt(xBump, 2), "var(--de-amber)"],
        ["Δλ₁ / Δλ₂", `+${fmt(shifts[0].shift, 1)} / +${fmt(shifts[1].shift, 1)}`, "var(--de-mint)"],
        ["Node Rule", "Zero Δλ_n when bump sits on node!"],
      ]);
      setStatus(ctx, Math.abs(xBump - 0.5) < 0.06 ? "At x=0.5 (node of sin 2πx), Δλ₂ vanishes!" : `Bump at x=${fmt(xBump, 2)} shifts odd & even eigenvalues!`);
    }

    const xChips = ctx.chipGroup([["0.25", "x=0.25"], ["0.5", "x=0.50 (Node!)"], ["0.75", "x=0.75"]], "0.5", (v) => { xBump = Number(v); render(); });
    ctrlRow(ctx, [xChips]);
    render();
  }

  // 8. PhD: KAM Tori & Chirikov Standard Map (<canvas>)
  function mountKamToriHamiltonianChaos(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const { g2d, svg, cssVar } = canvasStage(ctx, "Chirikov standard map showing KAM invariant tori breaking into chaos");

    let K = 0.85;
    const seeds = [[0.4, 1.2], [1.2, 2.2], [2.4, 0.5], [3.14, 0.25], [3.14, 1.8], [4.5, 2.4]];
    const box = { x0: 54, y0: 32, w: 542, h: 328 };
    const KToX = (k) => box.x0 + (k / 2.2) * box.w;
    const xToK = (px) => clamp(Math.round(((px - box.x0) / box.w) * 2.2 * 20) / 20, 0.0, 2.2);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const pad = ctx.shape(svg, "rect", { x: box.x0, y: box.y0, width: box.w, height: box.h - 20, fill: "transparent", class: "de-clickable" });
    pad.addEventListener("click", (ev) => {
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
      const th = ((pt.x - box.x0) / box.w) * Math.PI * 2;
      const p = ((box.y0 + box.h - pt.y) / box.h) * Math.PI * 2;
      seeds.push([clamp(th, 0, Math.PI * 2), clamp(p, 0, Math.PI * 2)]);
      if (seeds.length > 14) seeds.shift();
      ctx.sfx.tone(260, 0.04);
      render();
    });

    const handleLayer = ctx.shape(svg, "g", {});
    const hK = ctx.handle(handleLayer, KToX(K), box.y0 + box.h, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "K", pulse: true,
      attrs: { "aria-label": "Drag Chirikov kick strength K" },
      onDrag: { onMove: (px) => { K = xToK(px); ctx.sfx.tone(220 + K * 90, 0.04); render(); } },
    });

    const palette = ["--de-mint", "--de-blue", "--de-amber", "--de-coral", "--de-violet"];

    function render() {
      if (g2d) {
        g2d.clearRect(0, 0, 640, 400);
        const cols = palette.map((c) => cssVar(c, "#0f6e56"));
        seeds.forEach(([th0, p0], idx) => {
          g2d.fillStyle = cols[idx % cols.length];
          let th = th0, p = p0;
          for (let n = 0; n < 320; n++) {
            p = ((p + K * Math.sin(th)) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
            th = ((th + p) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
            const px = box.x0 + (th / (2 * Math.PI)) * box.w;
            const py = box.y0 + box.h - (p / (2 * Math.PI)) * box.h;
            g2d.fillRect(px - 1.3, py - 1.3, 2.6, 2.6);
          }
        });
      }
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, box, { xCols: 6, yRows: 4, xLabel: "Angle θ ∈ [0, 2π]", yLabel: "Momentum p" });
      moveHandle(hK, KToX(K), box.y0 + box.h);

      addReadout(ctx, [
        ["Kick Strength K", fmt(K, 2), K > 0.97 ? "var(--de-coral)" : "var(--de-mint)"],
        ["KAM Golden Threshold", "K_c ≈ 0.9716"],
        ["Orbits", `${seeds.length} (tap stage to add)`],
      ]);
      setStatus(ctx, K > 0.97 ? `K=${fmt(K, 2)} > 0.97: last golden KAM torus shattered into global chaos!` : `K=${fmt(K, 2)} < 0.97: smooth KAM tori still barrier chaos!`);
    }

    const kChips = ctx.chipGroup([["0.3", "Smooth K=0.3"], ["0.85", "Islands K=0.85"], ["1.5", "Chaos K=1.5"]], "0.85", (v) => { K = Number(v); render(); });
    const resetBtn = ctx.btn("↺ Reset", () => { K = 0.85; seeds.splice(6); ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [kChips, resetBtn]);
    render();
  }

  S.registerUnit("differential_equations", "u7-phd-stochastic-geometry", [
    {
      id: "sde-fokker-planck",
      tier: "phd",
      icon: "☁️",
      title: "SDEs & Fokker-Planck Density",
      prompt: "Drag noise σ and trap pull θ! Watch 240 jittery paths match the smooth Fokker-Planck bell.",
      speech: {
        en: "Drag stochastic noise sigma and trap strength theta! Each particle jitters randomly while the cloud obeys a deterministic PDE.",
        fr: "Fais glisser le bruit sigma et le rappel thêta pour voir la densité de Fokker-Planck évoluer !",
        zh: "拖动随机噪声强度 σ 和回复力 θ！每颗粒子杂乱无章，但整体概率密度却严格服从光滑的福克-普朗克方程。",
        yue: "拖動隨機噪聲強度 σ 同回復力 θ！每粒粒子亂咁跳，但整體概率密度卻嚴格服從光滑嘅福克-普朗克方程。",
      },
      biggerIdea: {
        summary: "Individual Brownian particles obey a stochastic Itô SDE driven by random kicks dW_t. Yet their collective probability density p(x, t) flows deterministically according to the Fokker-Planck PDE!",
        formula: "dX_t = −θ X_t dt + σ dW_t   ⇔   ∂_t p = ∂_x(θx p) + ½σ² ∂_{xx}p",
        note: "Balancing drift inward against diffusion outward produces the Gibbs–Boltzmann stationary Gaussian N(0, σ²/(2θ)).",
      },
      mount: mountSdeFokkerPlanck,
    },
    {
      id: "weak-sobolev-lax-milgram",
      tier: "phd",
      icon: "⛺",
      title: "Weak Sobolev & Lax-Milgram",
      prompt: "Drag load spike and refine mesh N! Hat functions minimize Dirichlet energy in H₀¹.",
      speech: {
        en: "Drag the load spike and refine elements N! Weak finite-element hat functions solve PDEs even when loads are sharp spikes.",
        fr: "Déplace la charge et raffine le maillage N pour minimiser l'énergie dans l'espace de Sobolev !",
        zh: "拖动集中力位置并加密网格 N！即使载荷尖锐，弱形式有限元帽函数也能稳稳求出能量极小解。",
        yue: "拖動集中力位置同加密網格 N！即使載荷尖銳，弱形式有限元帽函數都可以穩穩求出能量極小解。",
      },
      biggerIdea: {
        summary: "Integration by parts moves one derivative off u onto a smooth test function v, letting rough solutions live in Sobolev space H₀¹. Lax-Milgram proves a unique energy minimizer always exists!",
        formula: "a(u, v) = ∫₀¹ u'(x) v'(x) dx = ∫₀¹ f(x) v(x) dx   ∀ v ∈ H₀¹",
        note: "Remarkably, for −u'' = f in 1D, piecewise linear Galerkin FEM matches exact nodal values!",
      },
      mount: mountWeakSobolevLaxMilgram,
    },
    {
      id: "navier-stokes-vorticity",
      tier: "phd",
      icon: "🌀",
      title: "Navier-Stokes Vorticity & Re",
      prompt: "Drag Reynolds number Re and click to drop eddies! Viscous syrup blurs while high Re swirls.",
      speech: {
        en: "Switch Reynolds number Re and click the fluid to inject new vortices! Low Re smears like honey while high Re swirls twin eddies together.",
        fr: "Change le nombre de Reynolds Re et clique dans le fluide pour observer la fusion de tourbillons !",
        zh: "切换雷诺数 Re 并点击流体注入新漩涡！低雷诺数像糖浆般迅速抹平，高雷诺数则卷起生动的双涡融合。",
        yue: "切換雷諾數 Re 同撳一下流體注入新漩渦！低雷諾數好似糖漿咁迅速抹平，高雷諾數就捲起生動嘅雙渦融合。",
      },
      biggerIdea: {
        summary: "In 2D incompressible flow, vorticity ω = ∇ × u is carried along by its own streamfunction (∇²ψ = −ω) while viscosity 1/Re diffuses it. The Reynolds number pits swirling inertia against sticky friction!",
        formula: "ω_t + (u · ∇)ω = (1/Re) ∇²ω,   ∇²ψ = −ω",
        note: "High Reynolds numbers drive weather cyclones, airplane wakes, and Jupiter's Great Red Spot.",
      },
      mount: mountNavierStokesVorticity,
    },
    {
      id: "nonlinear-schrodinger-soliton",
      tier: "phd",
      icon: "💫",
      title: "Nonlinear Schrödinger Dispersion",
      prompt: "Compare spreading linear packets against focusing solitons where |ψ|² balances dispersion!",
      speech: {
        en: "Compare linear dispersion against focusing and defocusing Nonlinear Schrodinger waves!",
        fr: "Compare l'étalement linéaire avec le soliton focalisant de l'équation de Schrödinger non linéaire !",
        zh: "对比线性色散波包的扩散与聚焦非线性薛定谔孤子！当非线性恰好抵消色散时，波包形状永恒不变。",
        yue: "對比線性色散波包嘅擴散同聚焦非線性薛定諤孤子！當非線性啱好抵消色散嗰陣，波包形狀永恒不變。",
      },
      biggerIdea: {
        summary: "Linear quantum wavepackets spread wider over time. Add attractive Kerr nonlinearity g|ψ|²ψ and the wave pulls itself inward just hard enough to cancel dispersion—forging a bright optical soliton!",
        formula: "i ψ_t + ½ ψ_{xx} + g |ψ|² ψ = 0",
        note: "Notice total probability mass ∫|ψ|² dx remains conserved throughout evolution.",
      },
      mount: mountNonlinearSchrodingerSoliton,
    },
    {
      id: "homogenization-multiscale",
      tier: "phd",
      icon: "🧱",
      title: "Multiscale Homogenization",
      prompt: "Shrink micro-period ε! Oscillating heat paths converge to the harmonic mean, not arithmetic.",
      speech: {
        en: "Shrink micro-period epsilon! Heat flowing across alternating layers averages to the harmonic mean, never the arithmetic mean.",
        fr: "Réduis la période micro epsilon : la conductivité homogénéisée converge vers la moyenne harmonique !",
        zh: "把微观周期 ε 调小！串联交替材料的热传导等效系数收敛到调和平均数，而不是算术平均数！",
        yue: "將微觀週期 ε 調細！串聯交替材料嘅熱傳導等效係數收斂到調和平均數，而唔係算術平均數！",
      },
      biggerIdea: {
        summary: "Put good and poor conductors in series and heat must pass through every bottleneck! Multiscale homogenization proves u_ε converges not to the arithmetic average of a(x/ε), but to its harmonic average!",
        formula: "a* = (∫₀¹ a(y)⁻¹ dy)⁻¹ < ∫₀¹ a(y) dy",
        note: "This exact harmonic-mean bottleneck governs composite materials, porous rock, and battery electrodes.",
      },
      mount: mountHomogenizationMultiscale,
    },
    {
      id: "wasserstein-gradient-flows",
      tier: "phd",
      icon: "🚚",
      title: "Wasserstein Gradient Flows",
      prompt: "Scrub interpolation t! Compare L² teleport blending against smooth W₂ optimal transport.",
      speech: {
        en: "Scrub time t! L two blending teleports mass vertically, while Wasserstein W two glides the bell smoothly across space.",
        fr: "Fais glisser t pour comparer le mélange L2 et le transport optimal de Wasserstein W2 !",
        zh: "滑动插值时间 t！L² 混合把质量原地淡入淡出，而 Wasserstein 最优传输真正沿着空间平滑搬运概率分布。",
        yue: "滑動插值時間 t！L² 混合將質量原地淡入淡出，而 Wasserstein 最優傳輸真正沿住空間平滑搬運概率分佈。",
      },
      biggerIdea: {
        summary: "Otto's theorem revealed that the Heat and Fokker-Planck equations are steepest-descent gradient flows of free energy—measured in the Wasserstein W₂ optimal-transport geometry!",
        formula: "∂_t ρ = ∇ · (ρ ∇(V + ln ρ))   (W₂ Gradient Flow of Free Energy)",
        note: "McCann's displacement interpolation moves mean and standard deviation linearly along W₂ geodesics.",
      },
      mount: mountWassersteinGradientFlows,
    },
    {
      id: "inverse-sturm-liouville",
      tier: "phd",
      icon: "🥁",
      title: "Inverse Sturm-Liouville",
      prompt: "Drag a hidden mass bump along the drum string! Watch eigenvalues λ₁..λ₄ betray its spot.",
      speech: {
        en: "Drag the potential bump along the string! Whenever a bump sits on a mode's zero node, that eigenvalue barely moves.",
        fr: "Déplace la bosse de potentiel : les valeurs propres révèlent où elle se cache, sauf aux nœuds !",
        zh: "沿着琴弦拖动隐藏势垒！当势垒正好坐在某个模态的波节上时，那个特征值几乎纹丝不动！",
        yue: "沿住琴弦拖動隱藏勢壘！當勢壘啱好坐喺某個模態嘅波節上面嗰陣，嗰個特徵值幾乎紋絲不動！",
      },
      biggerIdea: {
        summary: "Can you hear the shape of a drum or string? Borg's theorem shows that knowing the Dirichlet spectrum plus symmetric structure uniquely reconstructs q(x) via first-order spectral shifts!",
        formula: "Δλ_n ≈ ∫₀¹ y_n(x)² q(x) dx",
        note: "Similar inverse boundary problems power medical EIT electrical impedance tomography and seismic imaging.",
      },
      mount: mountInverseSturmLiouville,
    },
    {
      id: "kam-tori-hamiltonian-chaos",
      tier: "phd",
      icon: "🪐",
      title: "KAM Tori & Hamiltonian Chaos",
      prompt: "Drag kick strength K across 0.97 and tap anywhere! Watch smooth tori shatter into chaos.",
      speech: {
        en: "Drag kick strength K past zero point nine seven and tap the plane to launch new orbits! Smooth KAM curves break into chaotic seas.",
        fr: "Pousse K au-delà de 0,97 et touche la carte pour voir les tores KAM se briser en chaos hamiltonien !",
        zh: "把踢力强度 K 拖过 0.97 并点击平面发射新轨道！光滑的 KAM 不变环面破碎，轨道开始在相空间四处游荡。",
        yue: "將踢力強度 K 拖過 0.97 並撳一下平面發射新軌道！光滑嘅 KAM 不變環面破碎，軌道開始喺相空間周圍遊蕩。",
      },
      biggerIdea: {
        summary: "Kolmogorov–Arnold–Moser (KAM) theorem proves most irrational-frequency orbits survive small perturbations as smooth invariant curves. Past K_c ≈ 0.9716, the last golden torus shatters into global Hamiltonian chaos!",
        formula: "p_{n+1} = p_n + K sin(θ_n),   θ_{n+1} = θ_n + p_{n+1}  (mod 2π)",
        note: "Symplectic area preservation creates nested island chains inside chaotic seas—never attractors.",
      },
      mount: mountKamToriHamiltonianChaos,
    },
  ]);
})();
