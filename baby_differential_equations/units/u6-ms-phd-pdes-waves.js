/* Unit 6 (MS / PhD): Floquet, Center Manifold, Solitons, Turing Spots, Eikonal, Conservation, Chebyshev & DDEs — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const D = window.DiffEqLab;
  const { clamp, fmt, wrapCtx, setStatus, moveHandle, addReadout, ctrlRow, buildClippedPath, drawPlotAxes, rk4Step, canvasStage } = D;

  // 1. MS: Floquet Theory & Parametric Mathieu Instability
  function mountFloquetMathieuInstability(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Mathieu parametric resonance Ince-Strutt tongue and time trace", "0 0 640 400");
    ctx.stage.append(svg);

    let delta = 1.0; // natural freq squared (omega=2 => parametric resonance at delta=1)
    let eps = 0.65;

    const mapBox = { x0: 32, y0: 36, w: 256, h: 316 };
    const timeBox = { x0: 308, y0: 36, w: 304, h: 316 };
    const dMin = 0, dMax = 2.6, eMin = 0, eMax = 1.5;
    const toPx = (d, e) => [
      mapBox.x0 + ((d - dMin) / (dMax - dMin)) * mapBox.w,
      mapBox.y0 + mapBox.h - ((e - eMin) / (eMax - eMin)) * mapBox.h,
    ];
    const toData = (px, py) => [
      clamp(Math.round((dMin + ((px - mapBox.x0) / mapBox.w) * (dMax - dMin)) * 20) / 20, 0.1, 2.5),
      clamp(Math.round((eMin + ((mapBox.y0 + mapBox.h - py) / mapBox.h) * (eMax - eMin)) * 20) / 20, 0.05, 1.4),
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hParam = ctx.handle(handleLayer, ...toPx(delta, eps), {
      color: "var(--de-amber)", r: 12, hitR: 25, label: "P", pulse: true,
      attrs: { "aria-label": "Drag Mathieu parameters (delta, epsilon)" },
      onDrag: { onMove: (px, py) => { [delta, eps] = toData(px, py); ctx.sfx.tone(220 + eps * 150, 0.04); render(); } },
    });

    function floquetRho(d, e) {
      // Integrate fundamental matrix over T = pi (period of cos(2t))
      const T = Math.PI, steps = 60, dt = T / steps;
      const stepMat = (s0) => {
        let s = [...s0];
        for (let i = 0; i < steps; i++) s = rk4Step((t, [x, v]) => [v, -(d + e * Math.cos(2 * t)) * x], i * dt, s, dt);
        return s;
      };
      const c1 = stepMat([1, 0]), c2 = stepMat([0, 1]);
      const tr = c1[0] + c2[1];
      const disc = tr * tr - 4;
      if (disc <= 0) return 1.0;
      return 0.5 * (Math.abs(tr) + Math.sqrt(disc));
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, mapBox, { xCols: 5, yRows: 5, xLabel: "δ (freq²)", yLabel: "ε (pump)" });
      // Approximate main 1st instability tongue δ ≈ 1 ± ε/2
      const leftT = [], rightT = [];
      for (let i = 0; i <= 40; i++) {
        const e = (i / 40) * eMax;
        leftT.push(toPx(1 - 0.5 * e - 0.03 * e * e, e));
        rightT.push(toPx(1 + 0.5 * e - 0.03 * e * e, e));
      }
      const tonguePts = [...leftT, ...rightT.reverse()].map((p) => p.map((v) => v.toFixed(1)).join(",")).join(" ");
      ctx.shape(drawLayer, "polygon", { points: tonguePts, fill: "var(--de-coral-fill)", stroke: "var(--de-coral)", "stroke-width": 1.8 });
      D.callout(ctx, drawLayer, toPx(1.0, 1.18)[0], toPx(1.0, 1.18)[1], "Unstable Tongue", { fontSize: 11, stroke: "var(--de-coral)", color: "var(--de-coral)" });

      drawPlotAxes(ctx, drawLayer, timeBox, { xCols: 6, yRows: 4, xLabel: "Time t", yLabel: "Swing x(t)" });
      const tMid = timeBox.y0 + timeBox.h / 2;
      ctx.shape(drawLayer, "line", { x1: timeBox.x0, y1: tMid, x2: timeBox.x0 + timeBox.w, y2: tMid, stroke: "var(--de-axis)", "stroke-width": 1.2 });

      const pts = [];
      let x = 0.25, v = 0;
      const dt = 0.05, tMax = 16;
      for (let i = 0; i <= Math.round(tMax / dt); i++) {
        const t = i * dt;
        pts.push([timeBox.x0 + (t / tMax) * timeBox.w, tMid - clamp(x, -3, 3) * 44]);
        [x, v] = rk4Step((tt, [xx, vv]) => [vv, -(delta + eps * Math.cos(2 * tt)) * xx], t, [x, v], dt);
      }
      const rho = floquetRho(delta, eps);
      const unstable = rho > 1.02;
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(pts, timeBox.x0, timeBox.y0, timeBox.x0 + timeBox.w, timeBox.y0 + timeBox.h),
        fill: "none", stroke: unstable ? "var(--de-coral)" : "var(--de-mint)", "stroke-width": 2.8,
      });

      moveHandle(hParam, ...toPx(delta, eps));
      addReadout(ctx, [
        ["(δ, ε)", `(${fmt(delta, 2)}, ${fmt(eps, 2)})`, "var(--de-amber)"],
        ["Floquet |ρ_max|", fmt(rho, 3), unstable ? "var(--de-coral)" : "var(--de-mint)"],
        ["Parametric State", unstable ? "Resonant Blowup!" : "Bounded Stable ✓"],
      ]);
      setStatus(ctx, unstable ? `Inside Mathieu tongue (|ρ|=${fmt(rho, 2)} > 1): pumping amplifies swing!` : `Stable quasi-periodic zone (|ρ| = 1.000)`);
    }

    const pChips = ctx.chipGroup([["1|0.65", "Tongue (δ=1)"], ["1.8|0.5", "Stable (δ=1.8)"], ["0.25|0.8", "Subharmonic"]], "1|0.65", (v) => {
      const [d, e] = v.split("|").map(Number); delta = d; eps = e; render();
    });
    const resetBtn = ctx.btn("↺ Reset", () => { delta = 1.0; eps = 0.65; pChips.setValue("1|0.65"); ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [pChips, resetBtn]);
    render();
  }

  // 2. MS: Center Manifold & Normal Forms
  function mountCenterManifoldNormalForms(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Center manifold y = -x^2 attracting fast dynamics while x drifts slowly", "0 0 640 400");
    ctx.stage.append(svg);

    let x0 = 1.4, y0 = 1.6;
    const plot = { x0: 56, y0: 32, w: 540, h: 330 };
    const xMin = -2.2, xMax = 2.2, yMin = -2.4, yMax = 2.2;
    const toPx = (x, y) => [
      plot.x0 + ((x - xMin) / (xMax - xMin)) * plot.w,
      plot.y0 + plot.h - ((y - yMin) / (yMax - yMin)) * plot.h,
    ];
    const toData = (px, py) => [
      clamp(Math.round((xMin + ((px - plot.x0) / plot.w) * (xMax - xMin)) * 20) / 20, -2.0, 2.0),
      clamp(Math.round((yMin + ((plot.y0 + plot.h - py) / plot.h) * (yMax - yMin)) * 20) / 20, -2.1, 2.0),
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hInit = ctx.handle(handleLayer, ...toPx(x0, y0), {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "P₀", pulse: true,
      attrs: { "aria-label": "Drag initial point (x0, y0)" },
      onDrag: { onMove: (px, py) => { [x0, y0] = toData(px, py); ctx.sfx.tone(240 + (y0 + 2) * 45, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 6, xLabel: "Center x", yLabel: "Fast y" });
      const [ox, oy] = toPx(0, 0);
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: oy, x2: plot.x0 + plot.w, y2: oy, stroke: "var(--de-axis)", "stroke-width": 1.2 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: plot.y0, x2: ox, y2: plot.y0 + plot.h, stroke: "var(--de-axis)", "stroke-width": 1.2 });

      // Center manifold h(x) ≈ -x^2 - 2x^4? Exact Taylor: x'=xy, y'=-y-x^2 => h(x) = -x^2 + 2x^4...
      const manPts = [];
      for (let i = 0; i <= 120; i++) {
        const x = xMin + (i / 120) * (xMax - xMin);
        manPts.push(toPx(x, -x * x));
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(manPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 2.8, "stroke-dasharray": "6 4" });

      for (const [sx, sy] of [[-1.7, 1.8], [1.7, -2.0], [-1.2, -1.9], [0.9, 1.9]]) {
        const bg = [];
        let x = sx, y = sy;
        for (let k = 0; k < 180; k++) {
          bg.push(toPx(x, y));
          [x, y] = rk4Step((_, [xx, yy]) => [xx * yy, -yy - xx * xx], 0, [x, y], 0.05);
          if (Math.hypot(x, y) > 6) break;
        }
        ctx.shape(drawLayer, "path", { d: buildClippedPath(bg, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-grid)", "stroke-width": 1.8 });
      }

      const pts = [];
      let x = x0, y = y0;
      for (let k = 0; k < 240; k++) {
        pts.push(toPx(x, y));
        [x, y] = rk4Step((_, [xx, yy]) => [xx * yy, -yy - xx * xx], 0, [x, y], 0.05);
        if (Math.hypot(x, y) > 6) break;
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-amber)", "stroke-width": 3.6 });

      moveHandle(hInit, ...toPx(x0, y0));
      addReadout(ctx, [
        ["Eigenvalues", "λ₁ = 0 (center), λ₂ = −1 (fast)"],
        ["Manifold h(x)", "y ≈ −x²", "var(--de-mint)"],
        ["Reduced Flow", "x' ≈ −x³ (Slow Decay!)"],
      ]);
      setStatus(ctx, "Fast y collapses onto y ≈ −x², then slides slowly to (0, 0)!");
    }

    const pChips = ctx.chipGroup([["1.4|1.6", "(1.4, 1.6)"], ["-1.5|1.4", "(−1.5, 1.4)"], ["1.2|-2.0", "(1.2, −2.0)"]], "1.4|1.6", (v) => {
      const [a, b] = v.split("|").map(Number); x0 = a; y0 = b; render();
    });
    const resetBtn = ctx.btn("↺ Reset", () => { x0 = 1.4; y0 = 1.6; ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [pChips, resetBtn]);
    render();
  }

  // 3. MS: Solitons & KdV Traveling Waves
  function mountSolitonsKdvWaves(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Two KdV sech^2 solitons passing through each other elastically", "0 0 640 400");
    ctx.stage.append(svg);

    let c1 = 2.6; // taller faster soliton speed
    const c2 = 1.0; // slower soliton speed
    let t = -2.2;
    let playing = true;
    let rafId = 0;
    let lastTs = 0;

    const plot = { x0: 56, y0: 42, w: 540, h: 294 };
    const xMin = -12, xMax = 12;
    const xToPx = (x) => plot.x0 + ((x - xMin) / (xMax - xMin)) * plot.w;
    const uToPy = (u) => plot.y0 + plot.h - 14 - (clamp(u, 0, 1.8) / 1.8) * (plot.h - 26);

    const drawLayer = ctx.shape(svg, "g", { class: "de-clickable" });
    drawLayer.addEventListener("click", () => { t = -2.2; ctx.sfx.pop(); render(); });

    // Exact Hirota 2-soliton solution for u_t + 6 u u_x + u_xxx = 0
    function twoSoliton(x, time) {
      const k1 = Math.sqrt(c1), k2 = Math.sqrt(c2);
      const eta1 = k1 * (x - c1 * time + 2.0);
      const eta2 = k2 * (x - c2 * time - 2.0);
      const A12 = ((k1 - k2) / (k1 + k2)) ** 2;
      const e1 = Math.exp(clamp(eta1, -30, 30));
      const e2 = Math.exp(clamp(eta2, -30, 30));
      const f = 1 + e1 + e2 + A12 * e1 * e2;
      const fx = k1 * e1 + k2 * e2 + A12 * (k1 + k2) * e1 * e2;
      const fxx = k1 * k1 * e1 + k2 * k2 * e2 + A12 * (k1 + k2) ** 2 * e1 * e2;
      return 2 * (f * fxx - fx * fx) / (f * f);
    }

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      t += dt * 1.4;
      if (t > 5.2) t = -2.2;
      render();
      rafId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 8, yRows: 4, xLabel: "x ∈ [−12, 12]", yLabel: "Wave u(x, t)" });

      const pts = [];
      for (let i = 0; i <= 180; i++) {
        const x = xMin + (i / 180) * (xMax - xMin);
        pts.push([xToPx(x), uToPy(twoSoliton(x, t))]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-blue)", "stroke-width": 3.6 });

      const tColl = 4 / Math.max(0.2, c1 - c2);
      const isColliding = Math.abs(t - tColl) < 0.7;
      addReadout(ctx, [
        ["Tall Speed c₁ / Small c₂", `${fmt(c1, 1)} / ${fmt(c2, 1)}`, "var(--de-blue)"],
        ["Time t (Coll @ " + fmt(tColl, 2) + ")", fmt(t, 2)],
        ["Collision", isColliding ? "Merging & Phase Shift!" : "Clean Solitons ✓"],
      ]);
      setStatus(ctx, isColliding ? "Elastic collision! Tall soliton overtakes & emerges intact." : `Taller soliton (amp ${fmt(0.5 * c1, 2)}) races faster than small soliton!`);
    }

    const playBtn = ctx.btn("⏸ Pause", () => {
      playing = !playing;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Play";
      if (playing && !rafId) { lastTs = 0; rafId = requestAnimationFrame(tick); }
    }, { primary: true });
    const cChips = ctx.chipGroup([["2", "c₁=2.0"], ["2.6", "c₁=2.6"], ["3.2", "c₁=3.2"]], "2.6", (v) => { c1 = Number(v); render(); });
    const resetBtn = ctx.btn("↺ Restart", () => { t = -2.2; ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [cChips]);
    ctrlRow(ctx, [playBtn, resetBtn]);
    rafId = requestAnimationFrame(tick);
    render();
  }

  // 4. PhD: Reaction-Diffusion Turing Spots (<canvas> Gray-Scott)
  function mountTuringReactionDiffusion(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const { g2d, svg } = canvasStage(ctx, "2D Gray-Scott reaction-diffusion Turing pattern canvas");

    const W = 54, H = 36;
    let F = 0.037, k = 0.060; // Mitosis spots
    let u = new Float32Array(W * H);
    let v = new Float32Array(W * H);
    let uNext = new Float32Array(W * H);
    let vNext = new Float32Array(W * H);
    let playing = true, rafId = 0, stepCount = 0;

    function seedDish() {
      stepCount = 0;
      u.fill(1); v.fill(0);
      for (const [cx, cy] of [[18, 18], [36, 18], [27, 11], [27, 25]]) {
        for (let y = cy - 2; y <= cy + 2; y++) {
          for (let x = cx - 2; x <= cx + 2; x++) {
            const idx = ((y + H) % H) * W + ((x + W) % W);
            u[idx] = 0.5; v[idx] = 0.25;
          }
        }
      }
      // Pre-warm 60 steps so pattern appears immediately on load
      stepGS(60);
    }

    function stepGS(iters = 8) {
      const Du = 0.16, Dv = 0.08, dt = 1.0;
      for (let it = 0; it < iters; it++) {
        for (let y = 0; y < H; y++) {
          const ym = y === 0 ? H - 1 : y - 1, yp = y === H - 1 ? 0 : y + 1;
          for (let x = 0; x < W; x++) {
            const xm = x === 0 ? W - 1 : x - 1, xp = x === W - 1 ? 0 : x + 1;
            const i = y * W + x;
            const ui = u[i], vi = v[i];
            const lapU = u[y * W + xm] + u[y * W + xp] + u[ym * W + x] + u[yp * W + x] - 4 * ui;
            const lapV = v[y * W + xm] + v[y * W + xp] + v[ym * W + x] + v[yp * W + x] - 4 * vi;
            const uvv = ui * vi * vi;
            uNext[i] = clamp(ui + dt * (Du * lapU - uvv + F * (1 - ui)), 0, 1);
            vNext[i] = clamp(vi + dt * (Dv * lapV + uvv - (F + k) * vi), 0, 1);
          }
        }
        [u, uNext] = [uNext, u];
        [v, vNext] = [vNext, v];
        stepCount++;
      }
    }

    const box = { x0: 40, y0: 24, w: 560, h: 352 };
    const pad = ctx.shape(svg, "rect", { x: box.x0, y: box.y0, width: box.w, height: box.h, fill: "transparent", class: "de-clickable" });
    ctx.drag(pad, {
      onStart: (px, py) => dropSeed(px, py),
      onMove: (px, py) => dropSeed(px, py),
    });

    function dropSeed(px, py) {
      const gx = clamp(Math.floor(((px - box.x0) / box.w) * W), 1, W - 2);
      const gy = clamp(Math.floor(((py - box.y0) / box.h) * H), 1, H - 2);
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          const idx = ((gy + dy + H) % H) * W + ((gx + dx + W) % W);
          u[idx] = 0.5; v[idx] = 0.35;
        }
      }
      ctx.sfx.tone(280, 0.03);
      render();
    }

    function tick() {
      if (!playing) { rafId = 0; return; }
      stepGS(6);
      render();
      rafId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      if (g2d) {
        g2d.clearRect(0, 0, 640, 400);
        const cw = box.w / W, ch = box.h / H;
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const val = clamp(v[y * W + x] * 2.4, 0, 1);
            const r = Math.round(240 - val * 205);
            const g = Math.round(245 - val * 125);
            const b = Math.round(235 - val * 145);
            g2d.fillStyle = `rgb(${r},${g},${b})`;
            g2d.fillRect(box.x0 + x * cw, box.y0 + y * ch, Math.ceil(cw), Math.ceil(ch));
          }
        }
      }
      addReadout(ctx, [
        ["Feed F / Kill k", `${fmt(F, 3)} / ${fmt(k, 3)}`, "var(--de-mint)"],
        ["Diffusivity D_u / D_v", "0.16 / 0.08 (2:1)"],
        ["Steps", String(stepCount)],
      ]);
      setStatus(ctx, "Click or drag dish to seed Turing spots & coral stripes!");
    }

    const presetChips = ctx.chipGroup(
      [
        ["0.037|0.060", "🐆 Spots"],
        ["0.029|0.057", "🪸 Coral Maze"],
        ["0.054|0.062", "〰️ Stripes"],
      ],
      "0.037|0.060",
      (val) => { const [ff, kk] = val.split("|").map(Number); F = ff; k = kk; seedDish(); render(); },
    );
    const playBtn = ctx.btn("⏸ Pause", () => {
      playing = !playing;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Grow";
      if (playing && !rafId) rafId = requestAnimationFrame(tick);
    }, { primary: true });
    const resetBtn = ctx.btn("↺ Reseed", () => { seedDish(); ctx.sfx.whoosh(); render(); });

    seedDish();
    ctrlRow(ctx, [presetChips]);
    ctrlRow(ctx, [playBtn, resetBtn]);
    rafId = requestAnimationFrame(tick);
    render();
  }

  // 5. PhD: Hamilton-Jacobi PDE & Eikonal Wavefronts
  function mountHamiltonJacobiWavefronts(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Eikonal Hamilton-Jacobi wavefronts bending around a slow refractive lens", "0 0 640 400");
    ctx.stage.append(svg);

    let lensX = 320, lensY = 200;
    let slowness = 2.6; // slowness n(x,y) inside lens
    const box = { x0: 44, y0: 30, w: 552, h: 334 };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hLens = ctx.handle(handleLayer, lensX, lensY, {
      color: "var(--de-amber)", r: 14, hitR: 28, label: "Lens", pulse: true,
      attrs: { "aria-label": "Drag slow refractive zone" },
      onDrag: {
        onMove: (px, py) => {
          lensX = clamp(px, box.x0 + 80, box.x0 + box.w - 80);
          lensY = clamp(py, box.y0 + 70, box.y0 + box.h - 70);
          ctx.sfx.tone(240, 0.03);
          render();
        },
      },
    });

    function computeEikonal() {
      const Nx = 44, Ny = 28;
      const T = new Float64Array(Nx * Ny).fill(1e6);
      const sx = 2, sy = Math.floor(Ny / 2);
      T[sy * Nx + sx] = 0;
      const dx = box.w / (Nx - 1), dy = box.h / (Ny - 1);
      const speedAt = (ix, iy) => {
        const px = box.x0 + ix * dx, py = box.y0 + iy * dy;
        const r = Math.hypot(px - lensX, py - lensY);
        return r < 66 ? 1 / slowness : 1.0;
      };
      // Fast sweeping Gauss-Seidel (4 sweeps)
      for (let sw = 0; sw < 5; sw++) {
        for (const iyDir of [1, -1]) {
          for (const ixDir of [1, -1]) {
            const yStart = iyDir > 0 ? 0 : Ny - 1, yEnd = iyDir > 0 ? Ny : -1;
            const xStart = ixDir > 0 ? 0 : Nx - 1, xEnd = ixDir > 0 ? Nx : -1;
            for (let iy = yStart; iy !== yEnd; iy += iyDir) {
              for (let ix = xStart; ix !== xEnd; ix += ixDir) {
                if (ix === sx && iy === sy) continue;
                const a = Math.min(ix > 0 ? T[iy * Nx + ix - 1] : 1e6, ix < Nx - 1 ? T[iy * Nx + ix + 1] : 1e6);
                const b = Math.min(iy > 0 ? T[(iy - 1) * Nx + ix] : 1e6, iy < Ny - 1 ? T[(iy + 1) * Nx + ix] : 1e6);
                const f = 1 / speedAt(ix, iy);
                const h = (dx + dy) * 0.5;
                let uNew;
                if (Math.abs(a - b) >= f * h) uNew = Math.min(a, b) + f * h;
                else uNew = 0.5 * (a + b + Math.sqrt(Math.max(0, 2 * f * f * h * h - (a - b) ** 2)));
                if (uNew < T[iy * Nx + ix]) T[iy * Nx + ix] = uNew;
              }
            }
          }
        }
      }
      return { T, Nx, Ny, dx, dy };
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, box, { xCols: 8, yRows: 5, xLabel: "x", yLabel: "Eikonal Wavefronts |∇T| = 1/c" });
      ctx.shape(drawLayer, "circle", { cx: lensX, cy: lensY, r: 66, fill: "var(--de-amber-fill)", stroke: "var(--de-amber)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });

      const { T, Nx, Ny, dx, dy } = computeEikonal();
      // Draw wavefront level contours via marching-squares segments
      const levels = [90, 160, 230, 300, 370, 440, 510];
      for (const lv of levels) {
        let segs = "";
        for (let iy = 0; iy < Ny - 1; iy++) {
          for (let ix = 0; ix < Nx - 1; ix++) {
            const v00 = T[iy * Nx + ix], v10 = T[iy * Nx + ix + 1];
            const v01 = T[(iy + 1) * Nx + ix], v11 = T[(iy + 1) * Nx + ix + 1];
            const edges = [];
            const xL = box.x0 + ix * dx, yT = box.y0 + iy * dy;
            if ((v00 < lv) !== (v10 < lv)) edges.push([xL + ((lv - v00) / (v10 - v00)) * dx, yT]);
            if ((v10 < lv) !== (v11 < lv)) edges.push([xL + dx, yT + ((lv - v10) / (v11 - v10)) * dy]);
            if ((v01 < lv) !== (v11 < lv)) edges.push([xL + ((lv - v01) / (v11 - v01)) * dx, yT + dy]);
            if ((v00 < lv) !== (v01 < lv)) edges.push([xL, yT + ((lv - v00) / (v01 - v00)) * dy]);
            if (edges.length >= 2) {
              segs += `M ${edges[0][0].toFixed(1)} ${edges[0][1].toFixed(1)} L ${edges[1][0].toFixed(1)} ${edges[1][1].toFixed(1)} `;
            }
          }
        }
        if (segs) ctx.shape(drawLayer, "path", { d: segs, fill: "none", stroke: "var(--de-blue)", "stroke-width": 2.4 });
      }
      ctx.shape(drawLayer, "circle", { cx: box.x0 + 2 * dx, cy: box.y0 + Math.floor(Ny / 2) * dy, r: 7, fill: "var(--de-mint)" });

      moveHandle(hLens, lensX, lensY);
      addReadout(ctx, [
        ["Lens Slowness n", `${fmt(slowness, 1)}×`, "var(--de-amber)"],
        ["Viscosity Solution", "Sharp Kink behind lens!"],
        ["PDE", "|∇T(x, y)| = n(x, y)"],
      ]);
      setStatus(ctx, "Wavefronts bend around slow glass and meet in a sharp viscosity kink!");
    }

    const sChips = ctx.chipGroup([["1.5", "Glass (1.5×)"], ["2.6", "Dense (2.6×)"], ["5", "Barrier (5×)"]], "2.6", (v) => { slowness = Number(v); render(); });
    const resetBtn = ctx.btn("↺ Center Lens", () => { lensX = 320; lensY = 200; ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [sChips, resetBtn]);
    render();
  }

  // 6. MS: Lax-Friedrichs vs Godunov Conservation Laws
  function mountLaxFriedrichsGodunov(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Comparison of Godunov upwind, Lax-Friedrichs, and unstable central schemes", "0 0 640 400");
    ctx.stage.append(svg);

    const N = 64;
    let cfl = 0.7;
    let steps = 18;
    const plot = { x0: 56, y0: 42, w: 540, h: 294 };
    const cflToX = (c) => plot.x0 + ((c - 0.2) / 0.85) * plot.w;
    const xToCfl = (px) => clamp(Math.round((0.2 + ((px - plot.x0) / plot.w) * 0.85) * 20) / 20, 0.2, 1.05);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hCfl = ctx.handle(handleLayer, cflToX(cfl), plot.y0 + plot.h, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "CFL", pulse: true,
      attrs: { "aria-label": "Drag Courant CFL number" },
      onDrag: { onMove: (px) => { cfl = xToCfl(px); ctx.sfx.tone(240 + cfl * 120, 0.04); render(); } },
    });

    function runScheme(kind) {
      let u = new Float64Array(N);
      for (let i = 0; i < N; i++) u[i] = i >= 10 && i <= 26 ? 1.0 : 0.0;
      for (let s = 0; s < steps; s++) {
        const next = new Float64Array(N);
        for (let i = 0; i < N; i++) {
          const im = (i - 1 + N) % N, ip = (i + 1) % N;
          if (kind === "godunov") next[i] = u[i] - cfl * (u[i] - u[im]);
          else if (kind === "lf") next[i] = 0.5 * (u[im] + u[ip]) - 0.5 * cfl * (u[ip] - u[im]);
          else next[i] = clamp(u[i] - 0.5 * cfl * (u[ip] - u[im]), -1.5, 2.5);
        }
        u = next;
      }
      return u;
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 8, yRows: 4, xLabel: "Grid Cell j", yLabel: "u_j (Step Wave)" });
      const god = runScheme("godunov"), lf = runScheme("lf"), cen = runScheme("central");
      const toPts = (arr) => Array.from(arr, (val, i) => [plot.x0 + (i / (N - 1)) * plot.w, plot.y0 + plot.h - 24 - clamp(val, -0.4, 1.5) * 145]);

      ctx.shape(drawLayer, "path", { d: buildClippedPath(toPts(cen), plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-coral)", "stroke-width": 2.2, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(toPts(lf), plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-amber)", "stroke-width": 2.8 });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(toPts(god), plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.4 });

      D.callout(ctx, drawLayer, plot.x0 + plot.w - 130, plot.y0 + 28, "Godunov ✓  |  Lax-F  |  Central ✗", { fontSize: 11 });

      moveHandle(hCfl, cflToX(cfl), plot.y0 + plot.h);
      addReadout(ctx, [
        ["CFL cΔt/Δx", fmt(cfl, 2), cfl > 1 ? "var(--de-coral)" : "var(--de-mint)"],
        ["Godunov Upwind", cfl <= 1 ? "Monotone Crisp ✓" : "CFL > 1 Violated!"],
        ["Central FTCS", "Unstable Oscillations!"],
      ]);
      setStatus(ctx, cfl <= 1 ? `CFL=${fmt(cfl, 2)}: Godunov stays sharp, Lax-F smears, Central rings!` : `CFL=${fmt(cfl, 2)} > 1: information outruns the stencil!`);
    }

    const stepChips = ctx.chipGroup([["8", "8 steps"], ["18", "18 steps"], ["30", "30 steps"]], "18", (v) => { steps = Number(v); render(); });
    const resetBtn = ctx.btn("↺ CFL = 0.70", () => { cfl = 0.7; steps = 18; stepChips.setValue("18"); ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [stepChips, resetBtn]);
    render();
  }

  // 7. PhD: Spectral Chebyshev PDE Solvers
  function mountSpectralChebyshevPde(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Spectral Chebyshev collocation convergence vs 2nd-order finite differences", "0 0 640 400");
    ctx.stage.append(svg);

    let N = 8;
    const nodeBox = { x0: 32, y0: 34, w: 292, h: 300 };
    const errBox = { x0: 344, y0: 34, w: 268, h: 300 };
    const nToX = (n) => 176 + ((n - 4) / 14) * 380;
    const xToN = (px) => clamp(Math.round(4 + ((px - 176) / 380) * 14), 4, 18);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hN = ctx.handle(handleLayer, nToX(N), 358, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "N", pulse: true,
      attrs: { "aria-label": "Drag Chebyshev polynomial degree N" },
      onDrag: { onMove: (px) => { N = xToN(px); ctx.sfx.tone(220 + N * 18, 0.04); render(); } },
    });

    const target = (x) => Math.exp(Math.sin(2.5 * x)) - 1;

    function baryInterp(nodes, vals, x) {
      let num = 0, den = 0;
      for (let j = 0; j < nodes.length; j++) {
        if (Math.abs(x - nodes[j]) < 1e-12) return vals[j];
        const w = (j === 0 || j === nodes.length - 1 ? 0.5 : 1) * (j % 2 === 0 ? 1 : -1);
        const term = w / (x - nodes[j]);
        num += term * vals[j];
        den += term;
      }
      return num / den;
    }

    function specError(nDeg) {
      const nodes = Array.from({ length: nDeg + 1 }, (_, j) => Math.cos((j * Math.PI) / nDeg));
      const vals = nodes.map(target);
      let maxErr = 0;
      for (let i = 0; i <= 100; i++) {
        const x = -1 + (i / 100) * 2;
        maxErr = Math.max(maxErr, Math.abs(target(x) - baryInterp(nodes, vals, x)));
      }
      return Math.max(1e-10, maxErr);
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, nodeBox, { xCols: 4, yRows: 4, xLabel: "x ∈ [−1, 1]", yLabel: "Chebyshev Nodes & Fit" });

      const nodes = Array.from({ length: N + 1 }, (_, j) => Math.cos((j * Math.PI) / N));
      const vals = nodes.map(target);
      const toPx = (x, y) => [nodeBox.x0 + ((x + 1) / 2) * nodeBox.w, nodeBox.y0 + nodeBox.h - 24 - ((y + 0.8) / 3.0) * (nodeBox.h - 36)];

      const exactPts = [], chebPts = [];
      for (let i = 0; i <= 100; i++) {
        const x = -1 + (i / 100) * 2;
        exactPts.push(toPx(x, target(x)));
        chebPts.push(toPx(x, baryInterp(nodes, vals, x)));
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(exactPts, nodeBox.x0, nodeBox.y0, nodeBox.x0 + nodeBox.w, nodeBox.y0 + nodeBox.h), fill: "none", stroke: "var(--de-grid)", "stroke-width": 4 });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(chebPts, nodeBox.x0, nodeBox.y0, nodeBox.x0 + nodeBox.w, nodeBox.y0 + nodeBox.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 2.6 });
      for (let j = 0; j < nodes.length; j++) {
        const [nx, ny] = toPx(nodes[j], vals[j]);
        ctx.shape(drawLayer, "circle", { cx: nx.toFixed(1), cy: ny.toFixed(1), r: 3.5, fill: "var(--de-amber)" });
      }

      // Log10 error plot on right
      drawPlotAxes(ctx, drawLayer, errBox, { xCols: 4, yRows: 5, xLabel: "Degree N", yLabel: "log₁₀(Error)" });
      const fdPts = [], spPts = [];
      for (let n = 4; n <= 18; n++) {
        const px = errBox.x0 + ((n - 4) / 14) * errBox.w;
        const fdLog = Math.log10(2.0 / (n * n));
        const spLog = Math.log10(specError(n));
        const logToY = (lg) => errBox.y0 + 18 + (clamp(-lg, 0, 10) / 10) * (errBox.h - 36);
        fdPts.push([px, logToY(fdLog)]);
        spPts.push([px, logToY(spLog)]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(fdPts, errBox.x0, errBox.y0, errBox.x0 + errBox.w, errBox.y0 + errBox.h), fill: "none", stroke: "var(--de-coral)", "stroke-width": 2.6 });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(spPts, errBox.x0, errBox.y0, errBox.x0 + errBox.w, errBox.y0 + errBox.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.2 });

      const curErr = specError(N);
      const fdErr = 2.0 / (N * N);

      ctx.shape(drawLayer, "rect", { x: 32, y: 340, width: 580, height: 40, rx: 12, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.2 });
      ctx.shape(drawLayer, "text", { x: 48, y: 365, "font-size": 12.5, "font-weight": 800, fill: "var(--de-amber)" }, `Nodes N = ${N}`);
      ctx.shape(drawLayer, "line", { x1: 176, y1: 358, x2: 556, y2: 358, stroke: "var(--de-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(hN, nToX(N), 358);

      addReadout(ctx, [
        ["Chebyshev Nodes N", String(N), "var(--de-amber)"],
        ["Spectral Error", curErr < 1e-4 ? curErr.toExponential(1) : fmt(curErr, 4), "var(--de-mint)"],
        ["2nd-Order FD Error", fmt(fdErr, 4), "var(--de-coral)"],
      ]);
      setStatus(ctx, `At N=${N}: Spectral error ${curErr.toExponential(1)} vs FD ${fmt(fdErr, 3)}!`);
    }

    const nChips = ctx.chipGroup([["4", "N=4"], ["8", "N=8"], ["14", "N=14"], ["18", "N=18"]], "8", (v) => { N = Number(v); render(); });
    ctrlRow(ctx, [nChips]);
    render();
  }

  // 8. PhD: Delay Differential Equations (DDE Oscillations)
  function mountDelayDifferentialEquations(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Delay differential equation y'(t) = -a y(t - tau) breaking into oscillations past tau = pi/(2a)", "0 0 640 400");
    ctx.stage.append(svg);

    const a = 1.0;
    let tau = 1.75; // critical threshold pi/2 ≈ 1.571
    const tMax = 24, dt = 0.05;
    const plot = { x0: 56, y0: 42, w: 540, h: 294 };
    const tauToX = (t) => plot.x0 + ((t - 0.4) / 2.0) * plot.w;
    const xToTau = (px) => clamp(Math.round((0.4 + ((px - plot.x0) / plot.w) * 2.0) * 20) / 20, 0.4, 2.4);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hTau = ctx.handle(handleLayer, tauToX(tau), plot.y0 + plot.h, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "τ", pulse: true,
      attrs: { "aria-label": "Drag memory delay tau" },
      onDrag: { onMove: (px) => { tau = xToTau(px); ctx.sfx.tone(220 + tau * 90, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 4, xLabel: "Time t", yLabel: "y(t)" });
      const yMid = plot.y0 + plot.h / 2;
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: yMid, x2: plot.x0 + plot.w, y2: yMid, stroke: "var(--de-axis)", "stroke-width": 1.2 });

      const lagSteps = Math.max(1, Math.round(tau / dt));
      const totalSteps = Math.round(tMax / dt);
      const hist = new Float64Array(totalSteps + lagSteps + 1);
      for (let i = 0; i <= lagSteps; i++) hist[i] = 1.0; // constant history y(t)=1 for t in [-tau, 0]
      for (let i = lagSteps; i < totalSteps + lagSteps; i++) {
        hist[i + 1] = clamp(hist[i] + dt * (-a * hist[i - lagSteps]), -6, 6);
      }

      const pts = [];
      for (let i = 0; i <= totalSteps; i++) {
        const px = plot.x0 + (i / totalSteps) * plot.w;
        pts.push([px, yMid - clamp(hist[i + lagSteps], -2.8, 2.8) * 48]);
      }
      const crit = Math.PI / (2 * a);
      const grows = tau > crit + 0.02;
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none", stroke: grows ? "var(--de-coral)" : "var(--de-mint)", "stroke-width": 3.2,
      });

      moveHandle(hTau, tauToX(tau), plot.y0 + plot.h);
      addReadout(ctx, [
        ["Delay τ", fmt(tau, 2), "var(--de-amber)"],
        ["Critical π/(2a)", fmt(crit, 3)],
        ["Behavior", grows ? "Over-Correcting Growth!" : Math.abs(tau - crit) < 0.04 ? "Pure Cycle!" : "Damped Decay ✓"],
      ]);
      setStatus(ctx, grows ? `τ=${fmt(tau, 2)} > π/2: delayed feedback overshoots & grows!` : `τ=${fmt(tau, 2)} < π/2: oscillations settle peacefully to 0`);
    }

    const tauChips = ctx.chipGroup([["0.8", "Calm (0.80)"], ["1.57", "Cycle (π/2)"], ["1.85", "Surge (1.85)"]], "1.75", (v) => { tau = Number(v); render(); });
    const resetBtn = ctx.btn("↺ Reset", () => { tau = 1.75; ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [tauChips, resetBtn]);
    render();
  }

  S.registerUnit("differential_equations", "u6-ms-phd-pdes-waves", [
    {
      id: "floquet-mathieu-instability",
      tier: "ms",
      icon: "🎢",
      title: "Floquet & Mathieu Instability",
      prompt: "Drag (δ, ε) into the parametric resonance tongue! Pumping at 2ω₀ makes swings explode.",
      speech: {
        en: "Drag delta and epsilon inside the coral Mathieu tongue! Pumping a swing's length twice per cycle creates parametric resonance.",
        fr: "Déplace delta et epsilon dans la langue d'instabilité de Mathieu pour déclencher la résonance paramétrique !",
        zh: "把参数 (δ, ε) 拖进红色马蒂厄不稳定舌区！周期调制摆长会引发参数共振，让微弱晃动指数放大。",
        yue: "將參數 (δ, ε) 拖入紅色馬蒂厄不穩定舌區！週期調制擺長會引發參數共振，令微弱晃動指數放大。",
      },
      biggerIdea: {
        summary: "Instead of pushing a swing sideways, stand up and squat down twice every cycle (at ω = 2ω₀). Floquet theory tracks the monodromy matrix over one pump period to tell exactly when |ρ_max| > 1!",
        formula: "x'' + (δ + ε cos(2t)) x = 0,   |ρ_max| > 1 ⇒ unstable",
        note: "Kids pump playground swings using parametric resonance every day!",
      },
      mount: mountFloquetMathieuInstability,
    },
    {
      id: "center-manifold-normal-forms",
      tier: "ms",
      icon: "🧲",
      title: "Center Manifold & Normal Forms",
      prompt: "Drag (x₀, y₀) anywhere! Fast y snaps onto y ≈ −x² while x drifts slowly along the manifold.",
      speech: {
        en: "Drag x zero, y zero anywhere! Fast direction y snaps straight onto the curved center manifold while x slides slowly toward zero.",
        fr: "Déplace le point initial : la composante rapide rejoint la variété centrale y ≈ −x² !",
        zh: "把起点拖到任意位置！快变量 y 迅速吸附到中心流形抛物线 y≈−x² 上，再沿着它缓慢滑向原点。",
        yue: "將起點拖到任意位置！快變數 y 迅速吸附到中心流形拋物線 y≈−x² 上面，再沿住佢緩慢滑向原點。",
      },
      biggerIdea: {
        summary: "Linearization sees λ = 0 and gives up. Center manifold theory separates fast stable decay (λ = −1) from the slow curved highway y = h(x) ≈ −x², revealing x' ≈ −x³ stability!",
        formula: "x' = xy,   y' = −y − x²   ⇒   h(x) = −x² + O(x⁴),   x' = −x³",
        note: "Normal form reduction lets engineers collapse high-dimensional systems onto low-dimensional slow manifolds.",
      },
      mount: mountCenterManifoldNormalForms,
    },
    {
      id: "solitons-kdv-waves",
      tier: "ms",
      icon: "🌊",
      title: "KdV Solitons & Collisions",
      prompt: "Change tall soliton speed c₁ and watch two solitons pass straight through unscathed!",
      speech: {
        en: "Pick the tall soliton's speed and watch both waves collide and emerge completely intact!",
        fr: "Choisis la vitesse du grand soliton et observe les deux ondes se traverser sans se déformer !",
        zh: "调节高孤子的速度，看看高个子孤子追上矮个子孤子穿过之后居然完好无损！",
        yue: "調節高孤子嘅速度，睇下高個子孤子追上矮個子孤子穿過之後竟然完好無損！",
      },
      biggerIdea: {
        summary: "In the Korteweg–de Vries equation, nonlinear steepening u u_x locks in an exact truce with dispersive spreading u_{xxx}. Taller sech² solitons travel faster—and survive collisions unscathed!",
        formula: "u_t + 6 u u_x + u_{xxx} = 0,   u = ½ c sech²(½√c (x − ct))",
        note: "Solitons carry ultra-fast optical pulses across transoceanic fiber cables.",
      },
      mount: mountSolitonsKdvWaves,
    },
    {
      id: "turing-reaction-diffusion",
      tier: "phd",
      icon: "🐆",
      title: "Reaction-Diffusion Turing Spots",
      prompt: "Tap or drag the dish to drop droplets! Watch activator–inhibitor PDEs grow leopard spots.",
      speech: {
        en: "Click or drag the chemical dish! Even though diffusion normally smears things flat, unequal diffusion rates spontaneously grow Turing spots and stripes.",
        fr: "Touche la boîte de Pétri ! Deux réactifs qui diffusent à des vitesses différentes créent des taches de Turing.",
        zh: "点击或拖动培养皿滴入试剂！扩散通常抹平差异，但两种物质扩散速率不同时反而自发长出图灵斑点！",
        yue: "撳一下或者拖動培養皿滴入試劑！擴散通常會抹平差異，但兩種物質擴散速率唔同嗰陣反而自發長出圖靈斑點！",
      },
      biggerIdea: {
        summary: "Alan Turing proved in 1952 that combining a slow self-activating chemical with a fast long-range inhibitor makes a uniform soup unstable—sculpting seashells, zebrafish stripes, and leopard spots!",
        formula: "u_t = D_u∇²u − uv² + F(1−u),   v_t = D_v∇²v + uv² − (F+k)v",
        note: "Notice D_u = 2 D_v: the feed reactant diffuses twice as fast as the autocatalytic inhibitor.",
      },
      mount: mountTuringReactionDiffusion,
    },
    {
      id: "hamilton-jacobi-wavefronts",
      tier: "phd",
      icon: "🔦",
      title: "Hamilton-Jacobi Eikonal Fronts",
      prompt: "Drag the slow glass zone! Watch wavefronts bend around slow spots and form sharp kinks.",
      speech: {
        en: "Drag the slow lens across the wave! Wavefronts detour around the slow circle and meet in a sharp viscosity kink behind it.",
        fr: "Déplace la lentille lente ! Les fronts d'onde contournent l'obstacle et forment une arête de viscosité.",
        zh: "拖动慢速透镜区！波前会自动绕过慢速区域，并在后方交汇出一条尖锐的粘性解折痕。",
        yue: "拖動慢速透鏡區！波前會自動繞過慢速區域，並喺後方交匯出一條尖銳嘅黏性解摺痕。",
      },
      biggerIdea: {
        summary: "Arrival time T(x, y) obeys the nonlinear Eikonal Hamilton-Jacobi PDE |∇T| = 1/c. When two fastest paths tie behind an obstacle, the true viscosity solution picks the minimum arrival time, leaving a crease!",
        formula: "|∇T(x, y)| = n(x, y) = 1 / c(x, y)",
        note: "Crandall–Lions viscosity solutions generalize weak derivatives for nonlinear first-order PDEs.",
      },
      mount: mountHamiltonJacobiWavefronts,
    },
    {
      id: "lax-friedrichs-godunov",
      tier: "ms",
      icon: "📊",
      title: "Lax-Friedrichs vs Godunov",
      prompt: "Compare Godunov upwind, Lax-Friedrichs smear, and unstable central schemes on a sharp step!",
      speech: {
        en: "Drag the Courant CFL number! See why Godunov upwind keeps steps crisp while central differences ring wildly.",
        fr: "Ajuste le nombre CFL : Godunov reste monotone, Lax-Friedrichs diffuse, et le schéma centré oscille !",
        zh: "拖动库朗数 CFL！看看迎风 Godunov 格式怎样保持清晰台阶，而中心差分却剧烈震荡。",
        yue: "拖動庫朗數 CFL！睇下迎風 Godunov 格式點樣保持清晰台階，而中心差分卻劇烈震盪。",
      },
      biggerIdea: {
        summary: "Advection u_t + u_x = 0 moves information from left to right. Upwind Godunov looks upstream and stays rock-steady up to CFL = 1; Lax-Friedrichs adds safe numerical viscosity, while central FTCS blows up!",
        formula: "u_j^{n+1} = u_j^n − CFL (u_j^n − u_{j−1}^n)   (stable for 0 ≤ CFL ≤ 1)",
        note: "Godunov's theorem proves no linear monotone scheme can exceed 1st-order accuracy without limiters.",
      },
      mount: mountLaxFriedrichsGodunov,
    },
    {
      id: "spectral-chebyshev-pde",
      tier: "phd",
      icon: "✨",
      title: "Spectral Chebyshev Accuracy",
      prompt: "Drag Chebyshev nodes N up! Watch spectral error drop exponentially faster than finite diff.",
      speech: {
        en: "Increase Chebyshev nodes N! Clustered boundary nodes kill Runge's wobble and deliver exponential spectral convergence.",
        fr: "Augmente le nombre de nœuds de Tchebychev N pour observer la convergence spectrale exponentielle !",
        zh: "调高切比雪夫节点数 N！边缘加密的节点消除了龙格震荡，误差呈指数级骤降。",
        yue: "調高切比雪夫節點數 N！邊緣加密嘅節點消除咗龍格震盪，誤差呈指數級驟降。",
      },
      biggerIdea: {
        summary: "Finite differences improve slowly like 1/N². Chebyshev spectral methods cluster nodes near ±1 as cos(jπ/N), achieving breathtaking O(e^{−cN}) accuracy for smooth PDE solutions with tiny N!",
        formula: "x_j = cos(jπ / N),   ‖u − u_N‖_∞ ~ O(e^{−cN})",
        note: "Chebyshev differentiation matrices power high-precision fluid and astrophysics codes.",
      },
      mount: mountSpectralChebyshevPde,
    },
    {
      id: "delay-differential-equations",
      tier: "phd",
      icon: "⏳",
      title: "Delay Differential Equations",
      prompt: "Drag memory delay τ past π/(2a)! Watch past echoes turn calm equilibria into oscillations.",
      speech: {
        en: "Drag memory delay tau past pi over two! Stale feedback turns steady damping into wild delay oscillations.",
        fr: "Augmente le retard tau au-delà de pi sur deux pour voir les oscillations à retard naître !",
        zh: "把记忆延迟 τ 拖过临界值 π/2！过时的反馈信号让原本稳定的调节变成持续震荡。",
        yue: "將記憶延遲 τ 拖過臨界值 π/2！過時嘅反饋信號令原本穩定嘅調節變成持續震盪。",
      },
      biggerIdea: {
        summary: "Think of adjusting a shower knob with a long pipe delay τ: you keep turning colder after the water already cooled! Even a simple linear delay equation has infinitely many characteristic roots.",
        formula: "y'(t) = −a y(t − τ)   ⇒   oscillates & grows for aτ > π/2",
        note: "Because initial conditions require an entire function on [−τ, 0], DDEs live in infinite-dimensional state space!",
      },
      mount: mountDelayDifferentialEquations,
    },
  ]);
})();
