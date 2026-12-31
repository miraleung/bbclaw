/* Unit 6 (MS / PhD): Field Theory, Symmetry Breaking, RG, Turbulence & Solitons (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyPhysKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout } = K;

  // 6.1: Noether's Theorem Symmetry-to-Conservation
  function mountNoetherSymmetry(ctx) {
    const svg = ctx.svg("Orbiting particle showing angular momentum conservation under rotational symmetry", "0 0 640 400");
    ctx.stage.append(svg);

    let asym = 0.0; // 0 = circular symmetry, 0.5 = elliptical broken symmetry
    let x = 1.6;
    let y = 0.0;
    let vx = 0.0;
    let vy = 1.15;
    let trail = [];
    let lHistory = [];
    let running = true;
    let rafId = null;

    const ox = 220;
    const oy = 200;
    const sc = 76;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    function resetOrbit() {
      x = 1.6;
      y = 0.0;
      trail = [];
      lHistory = [];
    }

    const vHandle = ctx.handle(handleLayer, ox + 1.6 * sc, oy - vy * 70, {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "v₀",
      pulse: true,
      attrs: { "aria-label": "Drag initial tangential velocity" },
      onDrag: {
        onMove: (_, py) => {
          vy = clamp((oy - py) / 70, 0.45, 1.55);
          vx = 0;
          resetOrbit();
          ctx.sfx.tone(240 + vy * 140, 0.04);
        },
      },
    });

    function tick() {
      if (running) {
        const dt = 0.032;
        for (let s = 0; s < 2; s++) {
          const h = dt / 2;
          // V(r) = 0.5*(x^2 + (1+asym)*y^2)
          const ax = -x;
          const ay = -(1 + asym) * y;
          vx += ax * h;
          vy += ay * h;
          x += vx * h;
          y += vy * h;
        }
        const lz = x * vy - y * vx;
        trail.push([ox + x * sc, oy - y * sc]);
        if (trail.length > 70) trail.shift();
        lHistory.push(lz);
        if (lHistory.length > 65) lHistory.shift();
      }

      layer.replaceChildren();

      // Potential equipotential contours
      for (const r of [0.8, 1.4, 2.0]) {
        ctx.shape(layer, "ellipse", {
          cx: ox,
          cy: oy,
          rx: r * sc,
          ry: (r * sc) / Math.sqrt(1 + asym),
          fill: "none",
          stroke: "var(--phys-svg-grid)",
          "stroke-width": 1.5,
        });
      }

      if (trail.length > 2) {
        ctx.shape(layer, "path", { d: pathFromPoints(trail), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 2.8 });
      }
      const px = clamp(ox + x * sc, 54, 386);
      const py = clamp(oy - y * sc, 42, 358);
      ctx.shape(layer, "circle", { cx: px, cy: py, r: 9, fill: "var(--phys-svg-amber)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });

      // Right inset: Angular Momentum L_z(t) plot [406..596] x [80..320]
      ctx.shape(layer, "rect", { x: 406, y: 80, width: 190, height: 240, rx: 14, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 501, y: 106, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--phys-svg-ink)" }, "Angular Mom. L_z(t)");
      ctx.shape(layer, "line", { x1: 422, y1: 205, x2: 580, y2: 205, stroke: "var(--phys-svg-grid)", "stroke-width": 1.4 });

      const lPts = lHistory.map((lv, i) => [422 + (i / 64) * 158, clamp(205 - (lv - 1.5) * 38, 122, 300)]);
      if (lPts.length > 1) {
        ctx.shape(layer, "path", { d: pathFromPoints(lPts), fill: "none", stroke: asym === 0 ? "var(--phys-svg-green)" : "var(--phys-svg-coral)", "stroke-width": 3.2 });
      }

      moveHandle(vHandle, ox + 1.6 * sc, oy - vy * 70);

      const curL = x * vy - y * vx;
      ctx.status(
        asym === 0
          ? `Rotational symmetry holds → L_z = ${fmt(curL, 3)} stays flat constant!`
          : `Broken symmetry (ε=${fmt(asym, 1)}) torques the particle so L_z oscillates!`,
        asym === 0 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Rotational Symmetry", asym === 0 ? "Exact (SO(2))" : `Broken (ε=${fmt(asym, 1)})`, asym === 0 ? "var(--phys-svg-green)" : "var(--phys-svg-coral)"],
        ["Current L_z = x v_y − y v_x", fmt(curL, 3)],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0", label: "Symmetric Bowl" },
          { value: "0.7", label: "Broken Elliptic" },
        ],
        String(asym),
        (v) => {
          asym = Number(v);
          resetOrbit();
          ctx.sfx.pop();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("▶ Pause / Orbit", () => { running = !running; ctx.sfx.pop(); }, { primary: true }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 6.2: Green's Functions & Retarded Radiation
  function mountGreensRetarded(ctx) {
    const svg = ctx.svg("Oscillating charge emitting retarded spherical wave shells", "0 0 640 400");
    ctx.stage.append(svg);

    let betaAmp = 0.55; // v_max / c in [0.1 .. 0.88]
    let t = 0;
    let rafId = null;

    const cx = 320;
    const cy = 190;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const bToX = (b) => 120 + ((b - 0.1) / 0.78) * 400;
    const ampHandle = ctx.handle(handleLayer, bToX(betaAmp), 342, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "β",
      pulse: true,
      attrs: { "aria-label": "Drag charge oscillation peak speed beta = v/c" },
      onDrag: {
        onMove: (px) => {
          betaAmp = clamp(Math.round((0.1 + ((px - 120) / 400) * 0.78) * 20) / 20, 0.1, 0.88);
          ctx.sfx.tone(240 + betaAmp * 200, 0.04);
        },
      },
    });

    function tick() {
      t += 0.04;
      layer.replaceChildren();

      const cSpeed = 42;
      const omega = 1.6;
      const ampPx = (betaAmp * cSpeed) / omega;

      // Retarded wave shells emitted at past times t_ret = t - age
      for (let k = 0; k < 10; k++) {
        const age = k * 0.36 + (t % 0.36);
        const tRet = t - age;
        const xEmit = cx + ampPx * Math.sin(omega * tRet);
        const rad = cSpeed * age;
        if (rad > 2 && rad < 155) {
          ctx.shape(layer, "circle", {
            cx: xEmit,
            cy,
            r: rad,
            fill: "none",
            stroke: "var(--phys-svg-blue)",
            "stroke-width": 2,
            opacity: clamp(1 - rad / 155, 0.18, 0.88),
          });
        }
      }

      const xNow = cx + ampPx * Math.sin(omega * t);
      ctx.shape(layer, "circle", { cx: xNow, cy, r: 9, fill: "var(--phys-svg-coral)", stroke: "var(--phys-svg-panel)", "stroke-width": 2 });

      ctx.shape(layer, "line", { x1: 120, y1: 342, x2: 520, y2: 342, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 374, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Peak Speed β = v_max / c = ${fmt(betaAmp, 2)}`);
      moveHandle(ampHandle, bToX(betaAmp), 342);

      const larmor = Math.pow(betaAmp, 2) * 10;
      ctx.status(`Retarded Green's function G(x−x', t−r/c): Acceleration kinks wave shells into dipole radiation!`);
      addReadout(ctx, [
        ["Peak Speed β = v/c", fmt(betaAmp, 2), "var(--phys-svg-amber)"],
        ["Retarded Time", "t_ret = t − |r−r'|/c"],
        ["Larmor Power ∝ a²", `${fmt(larmor, 1)} units`, "var(--phys-svg-coral)"],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("Gentle (β=0.15)", () => { betaAmp = 0.15; ctx.sfx.pop(); }, { className: "phys-btn-sky" }),
      ctx.btn("Relativistic (β=0.85)", () => { betaAmp = 0.85; ctx.sfx.chime(); }, { primary: true }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 6.3: Landau-Ginzburg Spontaneous Symmetry Breaking
  function mountLandauGinzburg(ctx) {
    const svg = ctx.svg("Landau-Ginzburg Mexican hat potential transitioning from symmetric to broken vacuum", "0 0 640 400");
    ctx.stage.append(svg);

    let rParam = -1.2; // -2.0 .. +1.5 (r < 0 => broken symmetry!)
    let chosenSign = 1;
    const u = 0.6;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rToX = (r) => 120 + ((r + 2.0) / 3.5) * 400;
    const rHandle = ctx.handle(handleLayer, rToX(rParam), 336, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "r",
      pulse: true,
      attrs: { "aria-label": "Drag temperature control parameter r across zero" },
      onDrag: {
        onMove: (px) => {
          rParam = clamp(Math.round((-2.0 + ((px - 120) / 400) * 3.5) * 20) / 20, -2.0, 1.5);
          ctx.sfx.tone(240 + (1.5 - rParam) * 65, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const ox = 320;
      const baseY = 232;
      const xSc = 115;
      const ySc = 62;

      ctx.shape(layer, "line", { x1: 96, y1: baseY, x2: 544, y2: baseY, stroke: "var(--phys-svg-grid)", "stroke-width": 1.6 });
      ctx.shape(layer, "line", { x1: ox, y1: 52, x2: ox, y2: 288, stroke: "var(--phys-svg-grid)", "stroke-width": 1.6 });

      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const phi = -1.75 + (i / 80) * 3.5;
        const V = rParam * phi * phi + u * Math.pow(phi, 4);
        pts.push([ox + phi * xSc, clamp(baseY - V * ySc, 46, 294)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--phys-svg-violet)", "stroke-width": 4 });

      const broken = rParam < 0;
      const vev = broken ? chosenSign * Math.sqrt(-rParam / (2 * u)) : 0;
      const vevV = rParam * vev * vev + u * Math.pow(vev, 4);

      ctx.shape(layer, "circle", {
        cx: ox + vev * xSc,
        cy: clamp(baseY - vevV * ySc - 9, 44, 286),
        r: 10,
        fill: broken ? "var(--phys-svg-green)" : "var(--phys-svg-blue)",
        stroke: "var(--phys-svg-panel)",
        "stroke-width": 2,
      });

      const zeroX = rToX(0);
      ctx.shape(layer, "line", { x1: 120, y1: 336, x2: 520, y2: 336, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: zeroX, y1: 320, x2: zeroX, y2: 352, stroke: "var(--phys-svg-coral)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: zeroX, y: 312, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-coral)" }, "T = T_c (r=0)");
      ctx.shape(layer, "text", { x: 320, y: 368, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `r = ${fmt(rParam, 2)} · Vacuum ⟨φ⟩ = ${fmt(vev, 2)}`);

      moveHandle(rHandle, rToX(rParam), 336);

      ctx.status(
        broken
          ? `Spontaneous Symmetry Breaking (r < 0): Ball rolls into non-zero vacuum ⟨φ⟩ = ${fmt(vev, 2)}!`
          : "Symmetric Phase (r ≥ 0): Unique minimum sits cleanly at ⟨φ⟩ = 0!",
        broken ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Control r ~ (T−T_c)", fmt(rParam, 2)],
        ["Phase", broken ? "Broken Symmetry" : "Symmetric (⟨φ⟩=0)", broken ? "var(--phys-svg-green)" : "var(--phys-svg-blue)"],
        ["Vacuum ⟨φ⟩", fmt(vev, 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Symmetric (r=+0.8)", () => { rParam = 0.8; ctx.sfx.pop(); render(); }, { className: "phys-btn-sky" }),
      ctx.btn("Mexican Hat (r=−1.4)", () => { rParam = -1.4; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Flip Vacuum ±⟨φ⟩", () => { chosenSign = -chosenSign; ctx.sfx.pop(); render(); }, { className: "phys-btn-violet" }),
    ]);

    render();
  }

  // 6.4: Renormalization Group Block-Spin Coarsening (<canvas>)
  function mountRenormalizationRG(ctx) {
    const W = 640;
    const H = 400;
    const wrap = ctx.E("div", { class: "phys-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: W, height: H });
    const svg = ctx.svg("Renormalization group block-spin coarsening on a 32x32 spin lattice", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const N = 32;
    let baseGrid = new Int8Array(N * N);
    let tempRatio = 1.0; // T / Tc in [0.65 .. 1.6]
    let scaleB = 1; // 1, 2, 4

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const g2d = canvas.getContext("2d");

    function generateLattice() {
      const beta = 0.4407 / Math.max(0.4, tempRatio);
      for (let i = 0; i < N * N; i++) baseGrid[i] = Math.random() < 0.5 ? 1 : -1;
      for (let sweep = 0; sweep < 22 * N * N; sweep++) {
        const r = Math.floor(Math.random() * N);
        const c = Math.floor(Math.random() * N);
        const s = baseGrid[r * N + c];
        const nb =
          baseGrid[((r + 1) % N) * N + c] +
          baseGrid[((r - 1 + N) % N) * N + c] +
          baseGrid[r * N + ((c + 1) % N)] +
          baseGrid[r * N + ((c - 1 + N) % N)];
        const dE = 2 * s * nb;
        if (dE <= 0 || Math.random() < Math.exp(-beta * dE)) baseGrid[r * N + c] = -s;
      }
      render();
    }

    function coarseGrain(grid, dim, step) {
      if (step === 1) return { data: grid, dim };
      const outDim = dim / step;
      const out = new Int8Array(outDim * outDim);
      for (let r = 0; r < outDim; r++) {
        for (let c = 0; c < outDim; c++) {
          let sum = 0;
          for (let dr = 0; dr < step; dr++) {
            for (let dc = 0; dc < step; dc++) {
              sum += grid[(r * step + dr) * dim + (c * step + dc)];
            }
          }
          out[r * outDim + c] = sum >= 0 ? 1 : -1;
        }
      }
      return { data: out, dim: outDim };
    }

    const tToX = (tr) => 120 + ((tr - 0.65) / 0.95) * 400;
    const tHandle = ctx.handle(handleLayer, tToX(tempRatio), 344, {
      color: "#0f6e56",
      r: 13,
      hitR: 26,
      label: "T",
      pulse: true,
      attrs: { "aria-label": "Drag temperature ratio T/Tc" },
      onDrag: {
        onMove: (px) => {
          tempRatio = clamp(Math.round((0.65 + ((px - 120) / 400) * 0.95) * 20) / 20, 0.65, 1.6);
          ctx.sfx.tone(240 + tempRatio * 120, 0.04);
          generateLattice();
        },
      },
    });

    function render() {
      const cg = coarseGrain(baseGrid, N, scaleB);
      let mag = 0;
      for (let i = 0; i < cg.data.length; i++) mag += cg.data[i];
      mag = Math.abs(mag) / cg.data.length;

      if (g2d) {
        g2d.clearRect(0, 0, W, H);
        const box = 248;
        const x0 = 196;
        const y0 = 36;
        const cell = box / cg.dim;
        for (let r = 0; r < cg.dim; r++) {
          for (let c = 0; c < cg.dim; c++) {
            g2d.fillStyle = cg.data[r * cg.dim + c] > 0 ? "#0f6e56" : "#f59e0b";
            g2d.fillRect(x0 + c * cell, y0 + r * cell, Math.ceil(cell), Math.ceil(cell));
          }
        }
      }

      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 194, y: 34, width: 252, height: 252, rx: 6, fill: "none", stroke: "var(--phys-svg-ink)", "stroke-width": 2.5 });

      ctx.shape(layer, "line", { x1: 120, y1: 344, x2: 520, y2: 344, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      const tcX = tToX(1.0);
      ctx.shape(layer, "line", { x1: tcX, y1: 326, x2: tcX, y2: 362, stroke: "var(--phys-svg-coral)", "stroke-width": 2.2 });
      ctx.shape(layer, "text", { x: tcX, y: 316, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-coral)" }, "T = T_c Fixed Pt");
      ctx.shape(layer, "text", { x: 320, y: 380, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Block Scale b = ${scaleB}× (${cg.dim}×${cg.dim}) · T/T_c = ${fmt(tempRatio, 2)}`);
      moveHandle(tHandle, tToX(tempRatio), 344);

      const flowDir = Math.abs(tempRatio - 1.0) < 0.08 ? "Critical Fixed Point (Scale Invariant!)" : tempRatio < 1.0 ? "Flows to T → 0 (All Aligned)" : "Flows to T → ∞ (Pure Noise)";
      ctx.status(`RG coarsening b=${scaleB}×: ${flowDir}`);
      addReadout(ctx, [
        ["RG Scale Factor b", `${scaleB}× (${cg.dim}×${cg.dim})`],
        ["Temp Ratio T / T_c", fmt(tempRatio, 2)],
        ["Block |M|", fmt(mag, 2), "var(--phys-svg-green)"],
        ["RG Flow", flowDir],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "Scale 1×" },
          { value: "2", label: "Block 2×" },
          { value: "4", label: "Block 4×" },
        ],
        String(scaleB),
        (v) => {
          scaleB = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
      ctx.btn("🎲 Resample", () => { ctx.sfx.whoosh(); generateLattice(); }),
    ]);

    generateLattice();
  }

  // 6.5: Hydrodynamic Turbulence Kolmogorov k^{-5/3}
  function mountKolmogorovTurbulence(ctx) {
    const svg = ctx.svg("Kolmogorov turbulence energy spectrum E(k) proportional to k^(-5/3)", "0 0 640 400");
    ctx.stage.append(svg);

    let logRe = 4.5; // log10(Re) in [2.5 .. 6.5]
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rToX = (lr) => 120 + ((lr - 2.5) / 4.0) * 400;
    const reHandle = ctx.handle(handleLayer, rToX(logRe), 342, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "Re",
      pulse: true,
      attrs: { "aria-label": "Drag log Reynolds number" },
      onDrag: {
        onMove: (px) => {
          logRe = clamp(Math.round((2.5 + ((px - 120) / 400) * 4.0) * 10) / 10, 2.5, 6.5);
          ctx.sfx.tone(240 + (logRe - 2.5) * 60, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const x0 = 84;
      const x1 = 564;
      const yBot = 286;
      const yTop = 58;

      ctx.shape(layer, "line", { x1: x0, y1: yBot, x2: x1, y2: yBot, stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: x0, y1: yTop, x2: x0, y2: yBot, stroke: "var(--phys-svg-ink)", "stroke-width": 2 });

      // log10(k) from 0 .. 5
      const kEtaLog = 0.75 * logRe; // Kolmogorov dissipation scale k_eta ~ Re^(3/4)
      const kToX = (lk) => x0 + (lk / 5.2) * (x1 - x0);
      const eToY = (le) => clamp(yBot - ((le + 9) / 10) * (yBot - yTop), yTop, yBot);

      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const lk = (i / 80) * 5.2;
        const k = Math.pow(10, lk);
        const kEta = Math.pow(10, kEtaLog);
        const logE = -(5 / 3) * lk - 0.6 * Math.pow(k / kEta, 1.3);
        pts.push([kToX(lk), eToY(logE)]);
      }

      // Pure -5/3 reference slope
      ctx.shape(layer, "line", {
        x1: kToX(0.3),
        y1: eToY(-0.5),
        x2: kToX(4.8),
        y2: eToY(-0.5 - (5 / 3) * 4.5),
        stroke: "var(--phys-svg-amber)",
        "stroke-width": 2.2,
        "stroke-dasharray": "6 4",
      });
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 3.8 });

      const dissX = clamp(kToX(kEtaLog), x0 + 20, x1 - 10);
      ctx.shape(layer, "line", { x1: dissX, y1: yTop, x2: dissX, y2: yBot, stroke: "var(--phys-svg-coral)", "stroke-width": 2, "stroke-dasharray": "4 4" });
      ctx.shape(layer, "text", { x: dissX - 6, y: yTop + 16, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-coral)" }, "Viscous Cutoff k_η");
      callout(ctx, layer, 220, 96, "Inertial Cascade: E(k) ∝ k^{−5/3}", { color: "var(--phys-svg-blue)", fontSize: 12 });

      ctx.shape(layer, "line", { x1: 120, y1: 342, x2: 520, y2: 342, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 374, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Reynolds Number Re = 10^${fmt(logRe, 1)}`);
      moveHandle(reHandle, rToX(logRe), 342);

      ctx.status(`Higher Re pushes viscous cutoff k_η ∝ Re^{3/4} right, widening the k^{−5/3} cascade!`);
      addReadout(ctx, [
        ["Reynolds Re", `10^${fmt(logRe, 1)}`],
        ["Inertial Slope", "−5/3 (−1.67)", "var(--phys-svg-blue)"],
        ["Dissipation k_η / k_L", `~10^${fmt(kEtaLog, 1)}`, "var(--phys-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Laminar-ish (10^2.6)", () => { logRe = 2.6; ctx.sfx.pop(); render(); }, { className: "phys-btn-sky" }),
      ctx.btn("High Turbulence (10^6.0)", () => { logRe = 6.0; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 6.6: Geometric Optics & Caustics / Eikonal
  function mountCupCaustics(ctx) {
    const svg = ctx.svg("Parallel light rays reflecting inside a circular cup mirror to form a cusp caustic", "0 0 640 400");
    ctx.stage.append(svg);

    let beamDeg = 0; // -35 .. +35 deg
    const cx = 340;
    const cy = 200;
    const R = 148;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hPos = () => {
      const a = (beamDeg * Math.PI) / 180;
      return [cx - 210 * Math.cos(a), cy - 210 * Math.sin(a)];
    };

    const beamHandle = ctx.handle(handleLayer, ...hPos(), {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "☀",
      pulse: true,
      attrs: { "aria-label": "Drag incoming sunlight direction angle" },
      onDrag: {
        onMove: (px, py) => {
          beamDeg = clamp(Math.round((Math.atan2(cy - py, cx - px) * 180) / Math.PI), -35, 35);
          ctx.sfx.tone(260 + Math.abs(beamDeg) * 3, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();

      // Semicircular cup wall facing incoming rays
      const a0 = (beamDeg * Math.PI) / 180;
      const ux = Math.cos(a0);
      const uy = Math.sin(a0);
      const px = -uy;
      const py = ux;

      // Mirror circle rim
      ctx.shape(layer, "circle", { cx, cy, r: R, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-blue)", "stroke-width": 4 });

      // Trace 17 parallel rays from -0.92 R to +0.92 R hitting the back inner wall
      for (let i = -8; i <= 8; i++) {
        const off = (i / 8.7) * R;
        const dx = Math.sqrt(Math.max(0, R * R - off * off));
        const hitX = cx + dx * ux + off * px;
        const hitY = cy + dx * uy + off * py;
        const inX = cx - R * 1.35 * ux + off * px;
        const inY = cy - R * 1.35 * uy + off * py;

        ctx.shape(layer, "line", { x1: inX, y1: inY, x2: hitX, y2: hitY, stroke: "var(--phys-svg-amber)", "stroke-width": 1.6, opacity: 0.72 });

        // Normal pointing inward at hit point
        const nx = (cx - hitX) / R;
        const ny = (cy - hitY) / R;
        const dot = ux * nx + uy * ny;
        const rx = ux - 2 * dot * nx;
        const ry = uy - 2 * dot * ny;
        const refLen = R * 1.55;
        ctx.shape(layer, "line", {
          x1: hitX,
          y1: hitY,
          x2: clamp(hitX + rx * refLen, 64, 596),
          y2: clamp(hitY + ry * refLen, 24, 376),
          stroke: "var(--phys-svg-gold)",
          "stroke-width": 1.8,
          opacity: 0.78,
        });
      }

      // Paraxial focus cusp sits at R/2 in front of mirror back!
      const cuspX = cx + (R * 0.5) * ux;
      const cuspY = cy + (R * 0.5) * uy;
      ctx.shape(layer, "circle", { cx: cuspX, cy: cuspY, r: 6.5, fill: "var(--phys-svg-coral)" });

      const [hx, hy] = hPos();
      moveHandle(beamHandle, clamp(hx, 64, 576), clamp(hy, 44, 356));

      ctx.status(`Reflected rays pile up along a bright nephroid caustic envelope peaking at cusp r = R/2!`);
      addReadout(ctx, [
        ["Beam Angle", `${beamDeg}°`],
        ["Cusp Focus", "r = R / 2 (50% radius)", "var(--phys-svg-coral)"],
        ["Rays Traced", "17 Eikonal Rays", "var(--phys-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Straight (0°)", () => { beamDeg = 0; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Tilted (+28°)", () => { beamDeg = 28; ctx.sfx.pop(); render(); }, { className: "phys-btn-amber" }),
    ]);

    render();
  }

  // 6.7: Acoustic / Optical Metamaterials Negative Index n < 0
  function mountNegativeIndex(ctx) {
    const svg = ctx.svg("Wave refracting into normal positive-index vs negative-index metamaterial", "0 0 640 400");
    ctx.stage.append(svg);

    let n2 = -1.2; // -1.8 .. +1.8 (avoid tiny 0)
    let thetaDeg = 38;

    const cx = 320;
    const cy = 200;
    const len = 148;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const nToX = (n) => 120 + ((n + 1.8) / 3.6) * 400;
    const nHandle = ctx.handle(handleLayer, nToX(n2), 344, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "n₂",
      pulse: true,
      attrs: { "aria-label": "Drag refractive index n2 between negative and positive" },
      onDrag: {
        onMove: (px) => {
          let next = clamp(Math.round((-1.8 + ((px - 120) / 400) * 3.6) * 10) / 10, -1.8, 1.8);
          if (Math.abs(next) < 0.7) next = next < 0 ? -0.7 : 0.7;
          n2 = next;
          ctx.sfx.tone(240 + Math.abs(n2) * 90, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 56, y: 42, width: 528, height: 158, rx: 10, fill: "transparent" });
      ctx.shape(layer, "rect", { x: 56, y: 200, width: 528, height: 112, rx: 10, fill: n2 < 0 ? "var(--phys-svg-violet-soft)" : "var(--phys-svg-blue-soft)" });
      ctx.shape(layer, "line", { x1: 56, y1: cy, x2: 584, y2: cy, stroke: "var(--phys-svg-ink)", "stroke-width": 2.5 });
      ctx.shape(layer, "line", { x1: cx, y1: 48, x2: cx, y2: 306, stroke: "var(--phys-svg-muted)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });

      const r1 = (thetaDeg * Math.PI) / 180;
      drawArrow(ctx, layer, cx - len * Math.sin(r1), cy - len * Math.cos(r1), cx, cy, "var(--phys-svg-coral)", { width: 4 });

      const sin2 = clamp(Math.sin(r1) / n2, -0.96, 0.96);
      const r2 = Math.asin(sin2); // signed! negative when n2 < 0
      const tx = cx + len * Math.sin(r2);
      const ty = cy + len * Math.cos(r2);
      drawArrow(ctx, layer, cx, cy, tx, ty, n2 < 0 ? "var(--phys-svg-violet)" : "var(--phys-svg-green)", { width: 4 });

      callout(
        ctx,
        layer,
        465,
        92,
        n2 < 0 ? "Negative Refraction (Same Side!)" : "Normal Refraction (Opposite Side)",
        { color: n2 < 0 ? "var(--phys-svg-violet)" : "var(--phys-svg-green)", fontSize: 12 },
      );

      ctx.shape(layer, "line", { x1: 120, y1: 344, x2: 520, y2: 344, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 376, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Medium Index n₂ = ${fmt(n2, 1)}`);
      moveHandle(nHandle, nToX(n2), 344);

      const deg2 = (r2 * 180) / Math.PI;
      ctx.status(n2 < 0 ? `Metamaterial n₂=${fmt(n2, 1)}: Ray bends backward to θ₂=${fmt(deg2, 1)}° on the same side of the normal!` : `Positive index n₂=${fmt(n2, 1)}: Standard refraction θ₂=${fmt(deg2, 1)}°!`);
      addReadout(ctx, [
        ["Medium Index n₂", fmt(n2, 1), n2 < 0 ? "var(--phys-svg-violet)" : "var(--phys-svg-green)"],
        ["Refracted Angle θ₂", `${fmt(deg2, 1)}°`],
        ["Phase vs Energy", n2 < 0 ? "v_p · S < 0 (Backward!)" : "v_p · S > 0 (Forward)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Metamaterial (n₂=−1.2)", () => { n2 = -1.2; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Normal Glass (n₂=+1.5)", () => { n2 = 1.5; ctx.sfx.pop(); render(); }, { className: "phys-btn-sky" }),
    ]);

    render();
  }

  // 6.8: Solitons & Nonlinear Korteweg-de Vries (KdV)
  function mountKdvSolitons(ctx) {
    const svg = ctx.svg("Two KdV solitons overtaking elastically without changing shape", "0 0 640 400");
    ctx.stage.append(svg);

    let amp1 = 1.4; // tall soliton k1 (range 0.9 .. 2.0)
    const amp2 = 0.7; // short soliton k2
    let time = -1.6; // -2.2 .. +2.2
    let running = true;
    let rafId = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const aToX = (a) => 120 + ((a - 0.9) / 1.1) * 400;
    const ampHandle = ctx.handle(handleLayer, aToX(amp1), 344, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "A₁",
      pulse: true,
      attrs: { "aria-label": "Drag tall soliton amplitude A1" },
      onDrag: {
        onMove: (px) => {
          amp1 = clamp(Math.round((0.9 + ((px - 120) / 400) * 1.1) * 10) / 10, 0.9, 2.0);
          ctx.sfx.tone(240 + amp1 * 100, 0.04);
        },
      },
    });

    // Exact 2-soliton Hirota formula for u_t + 6 u u_x + u_xxx = 0
    function twoSoliton(x, t) {
      const k1 = Math.sqrt(2 * amp1);
      const k2 = Math.sqrt(2 * amp2);
      const eta1 = k1 * (x - k1 * k1 * t);
      const eta2 = k2 * (x - k2 * k2 * t);
      const A12 = Math.pow((k1 - k2) / (k1 + k2), 2);
      const e1 = Math.exp(clamp(eta1, -20, 20));
      const e2 = Math.exp(clamp(eta2, -20, 20));
      const f = 1 + e1 + e2 + A12 * e1 * e2;
      const fx = k1 * e1 + k2 * e2 + A12 * (k1 + k2) * e1 * e2;
      const fxx = k1 * k1 * e1 + k2 * k2 * e2 + A12 * (k1 + k2) * (k1 + k2) * e1 * e2;
      return 2 * ((f * fxx - fx * fx) / (f * f));
    }

    function tick() {
      if (running) {
        time += 0.018;
        if (time > 2.2) time = -2.2;
      }

      layer.replaceChildren();
      const x0 = 64;
      const x1 = 576;
      const baseY = 278;

      ctx.shape(layer, "line", { x1: x0, y1: baseY, x2: x1, y2: baseY, stroke: "var(--phys-svg-grid)", "stroke-width": 2 });

      const pts = [];
      for (let i = 0; i <= 110; i++) {
        const xv = -9 + (i / 110) * 18;
        const px = x0 + (i / 110) * (x1 - x0);
        const u = twoSoliton(xv, time);
        pts.push([px, clamp(baseY - u * 86, 48, baseY)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 4 });

      ctx.shape(layer, "line", { x1: 120, y1: 344, x2: 520, y2: 344, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 376, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Tall Soliton Amplitude A₁ = ${fmt(amp1, 1)} (Speed = ${fmt(2 * amp1, 1)})`);
      moveHandle(ampHandle, aToX(amp1), 344);

      ctx.status("Taller KdV solitons travel faster (c = 2A), pass right through smaller waves, and recover cleanly!");
      addReadout(ctx, [
        ["Tall Soliton A₁", fmt(amp1, 1), "var(--phys-svg-blue)"],
        ["Short Soliton A₂", fmt(amp2, 1)],
        ["Sim Time t", `${fmt(time, 2)} s`],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Pause / Watch Pass", () => { running = !running; ctx.sfx.pop(); }, { primary: true }),
      ctx.btn("↺ Replay Collision", () => { time = -2.0; running = true; ctx.sfx.whoosh(); }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  const chapters = [
    {
      id: "noether-symmetry-conservation",
      tier: "ms",
      icon: "🦋",
      title: "Noether Symmetry → Conservation",
      prompt: "Turn symmetry bumps on the potential—rotation keeps L exact, translation keeps p exact!",
      speech: {
        en: "Switch between a symmetric circular bowl and a bumpy elliptic bowl to see Noether’s theorem in action!",
        fr: "Passe du bol symétrique circulaire au bol elliptique brisé pour observer le théorème de Noether !",
        zh: "切换旋转对称势能和破缺椭圆势能，亲眼见证诺特定理怎样把对称性变成守恒量！",
        yue: "切換旋轉對稱勢能同破缺橢圓勢能，睇諾特定理點樣將對稱性變成守恆量！",
      },
      biggerIdea: {
        summary: "Emmy Noether proved in 1918 that every continuous symmetry of the laws of nature guarantees an exact conservation law! Rotational symmetry guarantees angular momentum L; time-shift symmetry guarantees energy.",
        formula: "δL = dF/dt ⇒ Conserved charge Q = (∂L/∂q̇) δq − F",
        note: "Break circular symmetry by squeezing the bowl into an ellipse and L_z immediately stops being constant!",
      },
      mount: (ctx) => mountNoetherSymmetry(wrapCtx(ctx)),
    },
    {
      id: "greens-function-retarded",
      tier: "ms",
      icon: "📡",
      title: "Green's Functions & Retarded Waves",
      prompt: "Drag the oscillating charge faster and watch retarded light shells pile up at t_ret = t − r/c!",
      speech: {
        en: "Speed up the oscillating charge and watch retarded light shells travel outward at speed c!",
        fr: "Accélère la charge oscillante et regarde les sphères retardées se propager à la vitesse c !",
        zh: "调快振荡电荷的速度，看以光速传播的推迟势波壳怎样把辐射带向远方！",
        yue: "調快振盪電荷速度，睇以光速傳播嘅推遲勢波殼點樣將輻射帶向遠方！",
      },
      biggerIdea: {
        summary: "News that a charge accelerated reaches an observer distance r away only after light travel time r/c! Summing these causal Green's function impulses produces electromagnetic radiation.",
        formula: "□ G(x, t) = δ⁴(x) · t_ret = t − |r − r'| / c · P_Larmor ∝ a²",
        note: "Every radio antenna radiates by shaking electrons so their retarded fields ripple outward.",
      },
      mount: (ctx) => mountGreensRetarded(wrapCtx(ctx)),
    },
    {
      id: "landau-ginzburg-symmetry",
      tier: "ms",
      icon: "🎩",
      title: "Landau-Ginzburg Symmetry Breaking",
      prompt: "Cool parameter r < 0 to morph the parabolic bowl into a Mexican hat and pick a vacuum phase!",
      speech: {
        en: "Cool parameter r below zero to turn the single well into a Mexican hat and break symmetry spontaneously!",
        fr: "Refroidis r sous zéro pour transformer le puits en chapeau mexicain et briser la symétrie !",
        zh: "把温度参数调到零以下，看势能从单谷变成墨西哥草帽并发生自发对称破缺！",
        yue: "將溫度參數調到零以下，睇勢能由單谷變成墨西哥草帽並發生自發對稱破缺！",
      },
      biggerIdea: {
        summary: "Even when the potential V(φ) = rφ² + uφ⁴ is completely left-right symmetric, cooling r < 0 turns φ = 0 into an unstable peak! The system must pick one side, breaking symmetry spontaneously.",
        formula: "V(φ) = r |φ|² + u |φ|⁴ · r < 0 ⇒ |⟨φ⟩| = √(−r / 2u)",
        note: "The Higgs mechanism gives elementary particles mass through this exact Mexican-hat potential!",
      },
      mount: (ctx) => mountLandauGinzburg(wrapCtx(ctx)),
    },
    {
      id: "renormalization-block-spin",
      tier: "phd",
      icon: "🔍",
      title: "Renormalization Block-Spin RG",
      prompt: "Step coarse-graining b → 2b on the spin lattice to see T_c fixed points emerge under scaling!",
      speech: {
        en: "Zoom out by coarse-graining spin blocks and see why critical systems look identical at every scale!",
        fr: "Dézoome par blocs de spins pour découvrir l’invariance d’échelle au point critique T_c !",
        zh: "把自旋格子按2×2或4×4粗粒化重整化，感受临界点处的自相似标度不变性！",
        yue: "將自旋晶格按2×2或者4×4粗粒化重整化，感受臨界點處嘅標度不變性！",
      },
      biggerIdea: {
        summary: "Kadanoff and Wilson's Renormalization Group replaces blocks of b×b spins with one majority super-spin. Below T_c, zooming out flows to solid order; above T_c, to pure noise; right at T_c sits a fractal fixed point!",
        formula: "K' = R(K) · ξ(T) → ξ(T) / b · At fixed point K* : ξ = ∞",
        note: "RG explains why completely different materials share identical critical exponents.",
      },
      mount: (ctx) => mountRenormalizationRG(wrapCtx(ctx)),
    },
    {
      id: "kolmogorov-turbulence-cascade",
      tier: "phd",
      icon: "🌪️",
      title: "Kolmogorov k⁻⁵/³ Turbulence",
      prompt: "Dial Reynolds stirring Re to watch big eddies feed smaller eddies along the k⁻⁵/³ power law!",
      speech: {
        en: "Increase the Reynolds number to widen the turbulent energy cascade along the famous minus five-thirds law!",
        fr: "Augmente le nombre de Reynolds pour élargir la cascade turbulente en k puissance moins cinq tiers !",
        zh: "提高雷诺数，看大尺度涡旋把能量逐级传递给小涡旋并遵循负三分之五次方标度律！",
        yue: "提高雷諾數，睇大渦旋將能量逐級傳畀細渦旋並跟隨負三分之五次方標度律！",
      },
      biggerIdea: {
        summary: "Big eddies break into medium eddies, which break into tiny eddies, until viscosity finally turns motion into heat at scale k_η ~ Re^{3/4}. Across the inertial middle, dimensional analysis locks the spectrum to k^{−5/3}!",
        formula: "E(k) = C_K ε^{2/3} k^{−5/3} · k_η / k_L ~ Re^{3/4}",
        note: "Richardson's rhyme: 'Big whorls have little whorls that feed on their velocity!'",
      },
      mount: (ctx) => mountKolmogorovTurbulence(wrapCtx(ctx)),
    },
    {
      id: "geometric-optics-caustics",
      tier: "ms",
      icon: "✨",
      title: "Geometric Optics & Cup Caustics",
      prompt: "Drag light beam angle onto the curved reflector cup to sharpen bright envelope cusp caustics!",
      speech: {
        en: "Tilt the incoming parallel rays inside the curved cup mirror to watch reflected light weave a bright caustic cusp!",
        fr: "Incline les rayons parallèles dans le miroir circulaire pour voir apparaître la caustique brillante !",
        zh: "转动平行光线射入圆形杯壁，看反射光线包络出一条明亮的焦点焦散线！",
        yue: "轉動平行光線射入圓形杯壁，睇反射光線包絡出一條明亮嘅焦散線！",
      },
      biggerIdea: {
        summary: "A circular cup isn't a parabola, so off-axis rays fail to meet at a single point. Instead, neighboring rays cross along a brilliant curved envelope called a caustic, peaking sharply at radius R/2!",
        formula: "|∇S|² = n(x)² · Nephroid caustic cusp at r = R / 2",
        note: "You see this exact bright heart-shaped curve inside every coffee mug in morning sunlight!",
      },
      mount: (ctx) => mountCupCaustics(wrapCtx(ctx)),
    },
    {
      id: "metamaterials-negative-index",
      tier: "phd",
      icon: "🔮",
      title: "Metamaterials Negative Index n < 0",
      prompt: "Switch medium index n₂ from +1.5 to −1.2 to watch Snell's ray bend backward across the normal!",
      speech: {
        en: "Slide refractive index negative to see metamaterials bend light backward on the same side of the normal!",
        fr: "Passe l’indice de réfraction en négatif pour voir le rayon se courber du même côté de la normale !",
        zh: "把折射率拖成负数，看人工超材料把折射光线反向折向法线的同一侧！",
        yue: "將折射率拖成負數，睇人工超材料將折射光線反向屈向法線同一邊！",
      },
      biggerIdea: {
        summary: "When engineered metamaterials make both permittivity ε < 0 and permeability μ < 0 simultaneously, refractive index turns negative! Energy still flows downward while wave crests march backward toward the interface.",
        formula: "n = −√(ε_r μ_r) < 0 · n₁ sin θ₁ = n₂ sin θ₂",
        note: "Veselago predicted negative-index flat lenses in 1968, realized decades later with split-ring resonators.",
      },
      mount: (ctx) => mountNegativeIndex(wrapCtx(ctx)),
    },
    {
      id: "kdv-soliton-waves",
      tier: "phd",
      icon: "🌊",
      title: "KdV Solitons & Elastic Collisions",
      prompt: "Watch a tall fast soliton overtake a short slow soliton and emerge completely unscathed!",
      speech: {
        en: "Adjust the tall soliton’s amplitude and watch it overtake the short soliton cleanly without breaking apart!",
        fr: "Modifie l’amplitude du grand soliton et regarde-le dépasser le petit sans changer de forme !",
        zh: "调节高孤子的振幅，看跑得快的高孤子追上并穿过矮孤子后形状丝毫不变！",
        yue: "調節高孤子振幅，睇跑得快嘅高孤子追上並穿過矮孤子之後形狀絲毫無損！",
      },
      biggerIdea: {
        summary: "In shallow water, nonlinearity steepens waves while dispersion spreads them out. When both balance exactly in the KdV equation, solitary pulses (solitons) travel forever and pass through each other like ghosts!",
        formula: "u_t + 6 u u_x + u_{xxx} = 0 · Speed c = 2 A",
        note: "John Scott Russell chased a canal soliton on horseback in 1834; today solitons carry optical data pulses!",
      },
      mount: (ctx) => mountKdvSolitons(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("physics", "u6-field-theory-nonlinear", chapters);
})();
