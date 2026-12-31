/* Unit 3 (HS · High School): Photons, Bohr & Qubits (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyQuantumKit;
  const {
    clamp,
    lerp,
    fmt,
    fmtSigned,
    fmtComplex,
    mag2,
    wrapCtx,
    setStatus,
    moveHandle,
    addReadout,
    ctrlRow,
    drawArrow,
    drawPanel,
    wavelengthColor,
    callout,
  } = K;

  // 3.1: Photoelectric Threshold hv - phi
  function mountPhotoelectric(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Photoelectric effect plot of electron kinetic energy versus light frequency", "0 0 640 400");
    ctx.stage.append(svg);

    const metals = {
      Cs: { name: "Cesium", phi: 2.1, col: "var(--qm-mint)" },
      Na: { name: "Sodium", phi: 2.3, col: "var(--qm-gold)" },
      Zn: { name: "Zinc", phi: 4.3, col: "var(--qm-violet)" },
    };
    let metal = "Cs";
    let hNu = 3.1; // eV (1.2 .. 5.2 eV)

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 84;
    const gx1 = 584;
    const gy0 = 286;
    const gyTop = 64;
    const eToX = (e) => lerp(gx0, gx1, (e - 1.0) / 4.5);
    const xToE = (x) => 1.0 + ((x - gx0) / (gx1 - gx0)) * 4.5;
    const kToY = (k) => clamp(gy0 - (k / 3.6) * (gy0 - gyTop), gyTop, gy0);

    const nuHandle = ctx.handle(handleLayer, eToX(hNu), gy0, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "hν",
      pulse: true,
      attrs: { "aria-label": "Drag photon energy h nu" },
      onDrag: {
        onMove: (px) => {
          hNu = clamp(xToE(px), 1.2, 5.2);
          const kMax = Math.max(0, hNu - metals[metal].phi);
          ctx.sfx.tone(220 + kMax * 120, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const m = metals[metal];
      const kMax = Math.max(0, hNu - m.phi);
      const nm = Math.round(1240 / hNu);
      const beamCol = nm < 380 ? "var(--qm-violet)" : nm > 700 ? "var(--qm-coral)" : wavelengthColor(nm);

      ctx.shape(drawLayer, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, `${m.name} Photoelectric Threshold (φ = ${fmt(m.phi, 1)} eV)`);

      // Axes
      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2.2 });
      ctx.shape(drawLayer, "line", { x1: gx0, y1: gyTop, x2: gx0, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2.2 });

      for (let e = 1; e <= 5; e++) {
        const tx = eToX(e);
        ctx.shape(drawLayer, "line", { x1: tx, y1: gy0, x2: tx, y2: gy0 + 6, stroke: "var(--qm-axis)", "stroke-width": 1.6 });
        ctx.shape(drawLayer, "text", { x: tx, y: gy0 + 22, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--qm-muted)" }, `${e} eV`);
      }

      // Slope-1 threshold line above phi
      const xThresh = eToX(m.phi);
      const xEnd = eToX(5.5);
      const yEnd = kToY(5.5 - m.phi);
      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: xThresh, y2: gy0, stroke: "var(--qm-coral)", "stroke-width": 3 });
      ctx.shape(drawLayer, "line", { x1: xThresh, y1: gy0, x2: xEnd, y2: yEnd, stroke: "var(--qm-mint)", "stroke-width": 3.5 });
      ctx.shape(drawLayer, "circle", { cx: xThresh, cy: gy0, r: 5.5, fill: "var(--qm-coral)" });
      callout(ctx, drawLayer, xThresh, gy0 - 24, `Cutoff ν₀ (${fmt(m.phi, 1)} eV)`, { fontSize: 11 });

      const curX = eToX(hNu);
      const curY = kToY(kMax);
      ctx.shape(drawLayer, "line", { x1: curX, y1: gyTop, x2: curX, y2: gy0, stroke: beamCol, "stroke-width": 2, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "circle", { cx: curX, cy: curY, r: 7, fill: kMax > 0 ? "var(--qm-mint)" : "var(--qm-coral)" });
      moveHandle(nuHandle, curX, gy0, beamCol);

      // Electron escape badge at bottom
      ctx.shape(drawLayer, "rect", { x: 84, y: 318, width: 500, height: 42, rx: 12, fill: kMax > 0 ? "var(--qm-mint-fill)" : "var(--qm-coral-fill)", stroke: kMax > 0 ? "var(--qm-mint)" : "var(--qm-coral)", "stroke-width": 1.8 });
      ctx.shape(drawLayer, "text", { x: 334, y: 344, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: kMax > 0 ? "var(--qm-mint-ink)" : "var(--qm-coral-ink)" },
        kMax > 0 ? `⚡ Electrons Ejected! K_max = ${fmt(kMax, 2)} eV (λ = ${nm} nm)` : `No Electrons Ejected (hν < ${fmt(m.phi, 1)} eV cutoff)`,
      );

      addReadout(ctx, [
        ["Target Metal", `${m.name} (φ = ${fmt(m.phi, 1)} eV)`],
        ["Photon Energy hν", `${fmt(hNu, 2)} eV (${nm} nm)`],
        ["Max Kinetic K_max", `${fmt(kMax, 2)} eV`, kMax > 0 ? "var(--qm-mint)" : "var(--qm-coral)"],
      ]);

      setStatus(ctx, kMax > 0 ? `Above threshold! Electrons leave with ${fmt(kMax, 2)} eV.` : "Below cutoff frequency! Even intense light ejects 0 electrons.", kMax > 0 ? "good" : "warn");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["Cs", "Cesium (2.1)"],
          ["Na", "Sodium (2.3)"],
          ["Zn", "Zinc (4.3)"],
        ],
        metal,
        (v) => {
          metal = v;
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Red (1.9 eV)", () => { hNu = 1.9; ctx.sfx.pop(); render(); }, { className: "qm-btn-coral" }),
      ctx.btn("Blue (2.8 eV)", () => { hNu = 2.8; ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
      ctx.btn("UV (4.8 eV)", () => { hNu = 4.8; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 3.2: de Broglie Wavelength lambda = h/p
  function mountDeBroglie(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("de Broglie matter wave wrapping around a circular orbit", "0 0 640 400");
    ctx.stage.append(svg);

    let waveCount = 3.0; // continuous circumference/lambda = 1.5 .. 6.5
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 216;
    const cy = 200;
    const R = 114;

    const pHandle = ctx.handle(handleLayer, 490, 290 - (waveCount - 1) * 32, {
      color: "var(--qm-blue)",
      r: 12,
      hitR: 26,
      label: "p",
      pulse: true,
      attrs: { "aria-label": "Drag momentum p" },
      onDrag: {
        onMove: (_px, py) => {
          waveCount = clamp(1.2 + ((310 - py) / 210) * 5.0, 1.2, 6.2);
          const near = Math.round(waveCount);
          if (Math.abs(waveCount - near) < 0.08) waveCount = near;
          ctx.sfx.tone(220 + waveCount * 60, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const near = clamp(Math.round(waveCount), 1, 6);
      const constructive = Math.abs(waveCount - near) < 0.12;
      const col = constructive ? "var(--qm-mint)" : "var(--qm-coral)";

      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--qm-grid)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });
      ctx.shape(drawLayer, "circle", { cx, cy, r: 8, fill: "var(--qm-gold-stroke)" });

      // Standing wave around ring
      let pathD = "";
      const pts = 180;
      for (let i = 0; i <= pts; i++) {
        const ang = (i / pts) * Math.PI * 2;
        const r = R + 16 * Math.sin(waveCount * ang);
        const x = cx + r * Math.cos(ang);
        const y = cy + r * Math.sin(ang);
        pathD += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: pathD, fill: "none", stroke: col, "stroke-width": 3.2 });

      // Right momentum rail
      ctx.shape(drawLayer, "rect", { x: 400, y: 52, width: 196, height: 296, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 498, y: 80, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "Momentum p ∝ 1/λ");
      ctx.shape(drawLayer, "line", { x1: 498, y1: 100, x2: 498, y2: 310, stroke: "var(--qm-grid)", "stroke-width": 6, "stroke-linecap": "round" });

      const hy = clamp(310 - ((waveCount - 1.2) / 5.0) * 210, 100, 310);
      moveHandle(pHandle, 498, hy, "var(--qm-blue)");

      ctx.shape(drawLayer, "text", { x: 216, y: 356, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: col },
        constructive ? `2πr = ${near}λ — Constructive Standing Orbit!` : `2πr = ${fmt(waveCount, 2)}λ — Self-Cancelling Misfit`,
      );

      addReadout(ctx, [
        ["Orbit Ratio 2πr/λ", fmt(waveCount, 2)],
        ["Wavelength λ = h/p", `${fmt(1 / waveCount, 2)} × 2πr`],
        ["Orbit Status", constructive ? `Allowed (n = ${near})` : "Destructive Interference", col],
      ]);

      setStatus(ctx, constructive ? `Whole number n = ${near} wavelengths fit cleanly!` : "Slide p until 2πr/λ hits an integer n!", constructive ? "good" : "warn");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [2, "n = 2"],
          [3, "n = 3"],
          [4, "n = 4"],
          [5, "n = 5"],
        ],
        Math.round(waveCount),
        (v) => {
          waveCount = Number(v);
          ctx.sfx.chime();
          render();
        },
      ),
    ]);

    render();
  }

  // 3.3: Bohr Hydrogen Orbits & Balmer Lines
  function mountBohrHydrogen(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Bohr hydrogen orbits with draggable initial and final shells", "0 0 640 400");
    ctx.stage.append(svg);

    let ni = 3;
    let nf = 2;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 210;
    const cy = 200;
    const rOf = (n) => 24 * n;

    const niHandle = ctx.handle(handleLayer, cx + rOf(ni), cy, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "nᵢ",
      pulse: true,
      attrs: { "aria-label": "Drag initial orbit n_i" },
      onDrag: {
        onMove: (px, py) => {
          const picked = clamp(Math.round(Math.hypot(px - cx, py - cy) / 24), 2, 5);
          if (picked !== ni) {
            ni = picked;
            if (nf >= ni) nf = ni - 1;
            ctx.sfx.tone(240 + ni * 70, 0.05);
            render();
          }
        },
      },
    });

    const nfHandle = ctx.handle(handleLayer, cx, cy - rOf(nf), {
      color: "var(--qm-blue)",
      r: 12,
      hitR: 26,
      label: "n_f",
      pulse: false,
      attrs: { "aria-label": "Drag final orbit n_f" },
      onDrag: {
        onMove: (px, py) => {
          const picked = clamp(Math.round(Math.hypot(px - cx, py - cy) / 24), 1, ni - 1);
          if (picked !== nf) {
            nf = picked;
            ctx.sfx.tone(220 + nf * 70, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const Ei = -13.6 / (ni * ni);
      const Ef = -13.6 / (nf * nf);
      const dE = Ei - Ef;
      const nm = Math.round(1239.8 / Math.max(0.05, dE));
      const series = nf === 1 ? "Lyman (UV)" : nf === 2 ? "Balmer (Visible)" : "Paschen (IR)";
      const col = nm < 380 ? "var(--qm-violet)" : nm > 750 ? "var(--qm-coral)" : wavelengthColor(nm);

      for (let n = 1; n <= 5; n++) {
        ctx.shape(drawLayer, "circle", {
          cx,
          cy,
          r: rOf(n),
          fill: "none",
          stroke: n === ni ? "var(--qm-gold-stroke)" : n === nf ? "var(--qm-blue)" : "var(--qm-grid)",
          "stroke-width": n === ni || n === nf ? 2.6 : 1.3,
        });
      }
      ctx.shape(drawLayer, "circle", { cx, cy, r: 8, fill: "var(--qm-coral)" });

      const ri = rOf(ni);
      const rf = rOf(nf);
      drawArrow(ctx, drawLayer, cx + ri * 0.707, cy - ri * 0.707, cx + rf * 0.707, cy - rf * 0.707, col, 4);

      moveHandle(niHandle, cx + ri, cy, "var(--qm-gold-stroke)");
      moveHandle(nfHandle, cx, cy - rf, "var(--qm-blue)");

      // Right card: Energy & Balmer formula
      ctx.shape(drawLayer, "rect", { x: 376, y: 42, width: 224, height: 316, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 488, y: 74, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, series);
      ctx.shape(drawLayer, "circle", { cx: 488, cy: 142, r: 34, fill: "var(--qm-panel)", stroke: col, "stroke-width": 4 });
      ctx.shape(drawLayer, "text", { x: 488, y: 147, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: col }, `${nm} nm`);
      ctx.shape(drawLayer, "text", { x: 488, y: 212, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-ink)" }, `n = ${ni} → n = ${nf}`);
      ctx.shape(drawLayer, "text", { x: 488, y: 242, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--qm-muted)" }, `E_${ni} = ${fmt(Ei, 2)} eV`);
      ctx.shape(drawLayer, "text", { x: 488, y: 268, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--qm-muted)" }, `E_${nf} = ${fmt(Ef, 2)} eV`);
      ctx.shape(drawLayer, "text", { x: 488, y: 304, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: col }, `ΔE = ${fmt(dE, 2)} eV`);

      addReadout(ctx, [
        ["Jump", `${ni} → ${nf} (${series})`],
        ["Photon Energy ΔE", `${fmt(dE, 2)} eV`],
        ["Wavelength λ", `${nm} nm`],
      ]);

      setStatus(ctx, `${series}: ${ni} → ${nf} emits ${nm} nm (${fmt(dE, 2)} eV)!`, "good");
    }

    ctrlRow(ctx, [
      ctx.btn("Hα (3→2 Red)", () => { ni = 3; nf = 2; ctx.sfx.chime(); render(); }, { className: "qm-btn-coral" }),
      ctx.btn("Hβ (4→2 Cyan)", () => { ni = 4; nf = 2; ctx.sfx.chime(); render(); }, { className: "qm-btn-sky" }),
      ctx.btn("Lyman α (2→1)", () => { ni = 2; nf = 1; ctx.sfx.chime(); render(); }, { className: "qm-btn-violet" }),
    ]);

    render();
  }

  // 3.4: 1D Particle-in-a-Box Nodes
  function mountParticleInBox(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("1D infinite square well wavefunction and probability density", "0 0 640 400");
    ctx.stage.append(svg);

    let n = 2;
    let widthL = 1.0; // 0.6 .. 1.6 nm
    let showProb = false;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const leftWall = 120;
    const widthPx = () => widthL * 260;

    const lHandle = ctx.handle(handleLayer, leftWall + widthPx(), 210, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "L",
      pulse: true,
      attrs: { "aria-label": "Drag box width L" },
      onDrag: {
        onMove: (px) => {
          widthL = clamp((px - leftWall) / 260, 0.55, 1.75);
          ctx.sfx.tone(200 + (n * n) / (widthL * widthL) * 20, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const rw = widthPx();
      const x1 = leftWall;
      const x2 = leftWall + rw;
      const baseY = 232;
      const energy = (0.376 * n * n) / (widthL * widthL); // eV for electron in L nm

      ctx.shape(drawLayer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" },
        showProb ? `Probability Density |ψ_${n}(x)|² (${n - 1} inner nodes)` : `Wavefunction ψ_${n}(x) = √(2/L) sin(${n}πx/L)`,
      );

      // Infinite walls
      ctx.shape(drawLayer, "rect", { x: x1 - 12, y: 74, width: 12, height: 274, fill: "var(--qm-axis)" });
      ctx.shape(drawLayer, "rect", { x: x2, y: 74, width: 12, height: 274, fill: "var(--qm-axis)" });
      ctx.shape(drawLayer, "line", { x1, y1: baseY, x2, y2: baseY, stroke: "var(--qm-grid)", "stroke-width": 1.6 });

      let pathD = `M ${x1} ${baseY}`;
      const pts = 96;
      const amp = 96;
      for (let i = 1; i <= pts; i++) {
        const u = i / pts;
        const x = lerp(x1, x2, u);
        const s = Math.sin(n * Math.PI * u);
        const val = showProb ? s * s : s;
        const y = baseY - val * amp;
        pathD += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      if (showProb) {
        pathD += ` L ${x2} ${baseY} Z`;
      }
      ctx.shape(drawLayer, "path", {
        d: pathD,
        fill: showProb ? "var(--qm-mint-fill)" : "none",
        stroke: showProb ? "var(--qm-mint)" : "var(--qm-blue)",
        "stroke-width": 3.4,
      });

      // Mark interior nodes
      for (let k = 1; k < n; k++) {
        const nx = lerp(x1, x2, k / n);
        ctx.shape(drawLayer, "circle", { cx: nx, cy: baseY, r: 5.5, fill: "var(--qm-coral)" });
      }

      moveHandle(lHandle, x2, 210, "var(--qm-gold-stroke)");
      ctx.shape(drawLayer, "text", { x: (x1 + x2) / 2, y: 360, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-muted)" }, `Width L = ${fmt(widthL, 2)} nm · E_${n} = ${fmt(energy, 2)} eV`);

      addReadout(ctx, [
        ["Quantum Number n", `${n} (${n - 1} interior nodes)`],
        ["Box Width L", `${fmt(widthL, 2)} nm`],
        ["Energy E_n ∝ n²/L²", `${fmt(energy, 2)} eV`, "var(--qm-mint)"],
      ]);

      setStatus(ctx, `Mode n=${n} has ${n - 1} interior node(s) where |ψ|² = 0!`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [1, "n=1"],
          [2, "n=2"],
          [3, "n=3"],
          [4, "n=4"],
          [5, "n=5"],
        ],
        n,
        (v) => {
          n = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    const toggleBtn = ctx.btn("📊 Show |ψ|²", () => {
      showProb = !showProb;
      toggleBtn.textContent = showProb ? "〰️ Show ψ(x)" : "📊 Show |ψ|²";
      ctx.sfx.pop();
      render();
    }, { primary: true });
    ctrlRow(ctx, [toggleBtn]);

    render();
  }

  // 3.5 (PRESERVED dragChapter): Bloch Sphere Explorer
  function mountBlochSphere(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("3D projected Bloch sphere with draggable quantum state handle", "0 0 640 400");
    ctx.stage.append(svg);

    let theta = Math.PI / 3;
    let phi = Math.PI / 5;
    let lastShot = "";

    const cx = 212;
    const cy = 200;
    const R = 136;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function project(t, p) {
      const x = Math.sin(t) * Math.cos(p);
      const y = Math.sin(t) * Math.sin(p);
      const z = Math.cos(t);
      const sx = cx + R * (0.9 * y - 0.34 * x);
      const sy = cy - R * (0.92 * z - 0.18 * x);
      return { x, y, z, sx, sy };
    }

    let dragState = null;
    const blochHandle = ctx.handle(handleLayer, cx, cy, {
      color: "var(--qm-gold-stroke)",
      r: 13,
      hitR: 26,
      label: "ψ",
      pulse: true,
      className: "drag-handle",
      attrs: { "aria-label": "Drag state vector on Bloch sphere" },
      onDrag: {
        onStart: (px, py) => { dragState = { x: px, y: py, theta, phi }; },
        onMove: (px, py) => {
          if (!dragState) return;
          theta = clamp(dragState.theta + (py - dragState.y) * 0.013, 0, Math.PI);
          phi = ((dragState.phi + (px - dragState.x) * 0.018) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
          lastShot = "";
          ctx.sfx.tone(240 + (1 + Math.cos(theta)) * 180, 0.04);
          render();
        },
        onEnd: () => { dragState = null; },
      },
    });

    function measureBasis(basis) {
      const { x, z } = project(theta, phi);
      const pPlus = basis === "Z" ? (1 + z) / 2 : (1 + x) / 2;
      const gotZero = Math.random() < pPlus;
      if (basis === "Z") {
        theta = gotZero ? 0 : Math.PI;
        phi = 0;
        lastShot = gotZero ? "Measured Z → |0⟩" : "Measured Z → |1⟩";
      } else {
        theta = Math.PI / 2;
        phi = gotZero ? 0 : Math.PI;
        lastShot = gotZero ? "Measured X → |+⟩" : "Measured X → |−⟩";
      }
      ctx.sfx.win();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      const st = project(theta, phi);

      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--qm-sphere-fill)", stroke: "var(--qm-blue)", "stroke-width": 2.2 });
      ctx.shape(drawLayer, "ellipse", { cx, cy, rx: R, ry: 40, fill: "none", stroke: "var(--qm-axis)", "stroke-width": 1.6, "stroke-dasharray": "5 4", opacity: 0.75 });

      const pZero = project(0, 0);
      const pOne = project(Math.PI, 0);
      const pPlus = project(Math.PI / 2, 0);
      const pMinus = project(Math.PI / 2, Math.PI);
      const pI = project(Math.PI / 2, Math.PI / 2);
      const pMi = project(Math.PI / 2, (3 * Math.PI) / 2);

      ctx.shape(drawLayer, "line", { x1: pZero.sx, y1: pZero.sy, x2: pOne.sx, y2: pOne.sy, stroke: "var(--qm-grid)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: pMinus.sx, y1: pMinus.sy, x2: pPlus.sx, y2: pPlus.sy, stroke: "var(--qm-grid)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: pMi.sx, y1: pMi.sy, x2: pI.sx, y2: pI.sy, stroke: "var(--qm-grid)", "stroke-width": 1.6 });

      ctx.shape(drawLayer, "text", { x: cx, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-blue)" }, "|0⟩ (+Z)");
      ctx.shape(drawLayer, "text", { x: cx, y: 374, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-blue)" }, "|1⟩ (−Z)");
      ctx.shape(drawLayer, "text", { x: pPlus.sx - 18, y: pPlus.sy + 18, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-mint)" }, "|+⟩ (+X)");
      ctx.shape(drawLayer, "text", { x: pI.sx + 20, y: pI.sy + 28, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-violet)" }, "|i⟩ (+Y)");

      drawArrow(ctx, drawLayer, cx, cy, st.sx, st.sy, "var(--qm-gold-stroke)", 5);
      moveHandle(blochHandle, st.sx, st.sy, "var(--qm-gold-stroke)");

      ctx.shape(drawLayer, "rect", { x: 386, y: 34, width: 230, height: 332, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 501, y: 64, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, "Expectation Values");

      const bars = [
        ["⟨X⟩ = sinθ cosφ", st.x, "var(--qm-mint)", 108],
        ["⟨Y⟩ = sinθ sinφ", st.y, "var(--qm-violet)", 186],
        ["⟨Z⟩ = cosθ", st.z, "var(--qm-blue)", 264],
      ];
      for (const [lbl, val, col, by] of bars) {
        ctx.shape(drawLayer, "text", { x: 406, y: by, "font-size": 12.5, "font-weight": 800, fill: "var(--qm-ink)" }, `${lbl}: ${fmtSigned(val)}`);
        ctx.shape(drawLayer, "rect", { x: 406, y: by + 10, width: 190, height: 16, rx: 8, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
        ctx.shape(drawLayer, "line", { x1: 501, y1: by + 8, x2: 501, y2: by + 28, stroke: "var(--qm-axis)", "stroke-width": 1.5 });
        const w = Math.abs(val) * 95;
        ctx.shape(drawLayer, "rect", { x: val >= 0 ? 501 : 501 - w, y: by + 11, width: Math.max(2, w), height: 14, rx: 7, fill: col });
      }

      const cosHalf = Math.cos(theta / 2);
      const sinHalf = Math.sin(theta / 2);
      const thetaDeg = Math.round((theta * 180) / Math.PI);
      const phiDeg = Math.round((phi * 180) / Math.PI);
      ctx.shape(drawLayer, "text", { x: 501, y: 344, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-muted)" }, `θ=${thetaDeg}° · φ=${phiDeg}°`);

      addReadout(ctx, [
        ["Angles (θ, φ)", `${thetaDeg}°, ${phiDeg}°`],
        ["|ψ⟩", `${fmt(cosHalf)}|0⟩ + (${fmtComplex(sinHalf * Math.cos(phi), sinHalf * Math.sin(phi))})|1⟩`],
        ["⟨X⟩, ⟨Y⟩, ⟨Z⟩", `${fmtSigned(st.x)}, ${fmtSigned(st.y)}, ${fmtSigned(st.z)}`],
        ["P(|0⟩) / P(|1⟩)", `${Math.round(cosHalf * cosHalf * 100)}% / ${Math.round(sinHalf * sinHalf * 100)}%`],
      ]);

      setStatus(ctx, lastShot || `Bloch θ=${thetaDeg}°, φ=${phiDeg}° — drag ψ or measure!`, lastShot ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.btn("|0⟩", () => { theta = 0; phi = 0; lastShot = ""; ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
      ctx.btn("|1⟩", () => { theta = Math.PI; phi = 0; lastShot = ""; ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
      ctx.btn("|+⟩", () => { theta = Math.PI / 2; phi = 0; lastShot = ""; ctx.sfx.pop(); render(); }, { className: "qm-btn-mint" }),
      ctx.btn("|i⟩", () => { theta = Math.PI / 2; phi = Math.PI / 2; lastShot = ""; ctx.sfx.pop(); render(); }, { className: "qm-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("📏 Measure Z", () => measureBasis("Z"), { primary: true }),
      ctx.btn("📏 Measure X", () => measureBasis("X"), { className: "qm-btn-amber" }),
    ]);

    render();
  }

  // 3.6 (PRESERVED): 1-Qubit Gates: X, Z, H, S
  function mountQuantumGates(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Single qubit state arrows and relative phase dial controlled by X, Z, H, and S gates", "0 0 640 400");
    ctx.stage.append(svg);

    let alpha = [1, 0];
    let beta = [0, 0];
    let trail = ["|0⟩"];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitLayer = ctx.shape(svg, "g", {});

    const phaseDialCx = 496;
    const phaseDialCy = 175;
    const phaseDialR = 68;
    const phaseHandle = ctx.handle(hitLayer, phaseDialCx + phaseDialR, phaseDialCy, {
      color: "var(--qm-violet)",
      r: 12,
      hitR: 26,
      label: "φ",
      pulse: true,
      attrs: { "aria-label": "Drag relative phase angle between |0> and |1>" },
      onDrag: {
        onMove: (px, py) => {
          const bMag = Math.sqrt(mag2(beta));
          if (bMag < 1e-6) {
            setStatus(ctx, "Apply H or X first so |1⟩ has amplitude!", "warn");
            return;
          }
          const rel = Math.atan2(phaseDialCy - py, px - phaseDialCx);
          const aAng = Math.atan2(alpha[1], alpha[0]);
          const targetAng = aAng + rel;
          beta = [bMag * Math.cos(targetAng), bMag * Math.sin(targetAng)];
          ctx.sfx.tone(260 + ((rel + Math.PI) / (2 * Math.PI)) * 200, 0.04);
          render();
        },
      },
    });

    function applyGate(name) {
      if (name === "X") [alpha, beta] = [beta, alpha];
      else if (name === "Z") beta = [-beta[0], -beta[1]];
      else if (name === "H") {
        const na = [(alpha[0] + beta[0]) / Math.SQRT2, (alpha[1] + beta[1]) / Math.SQRT2];
        const nb = [(alpha[0] - beta[0]) / Math.SQRT2, (alpha[1] - beta[1]) / Math.SQRT2];
        alpha = na;
        beta = nb;
      } else if (name === "S") beta = [-beta[1], beta[0]];
      else if (name === "RESET") {
        alpha = [1, 0];
        beta = [0, 0];
        trail = ["|0⟩"];
        ctx.sfx.pop();
        render();
        return;
      }
      trail.push(name);
      ctx.sfx.chime();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      const p0 = clamp(mag2(alpha), 0, 1);
      const p1 = clamp(mag2(beta), 0, 1);

      const dials = [
        { cx: 122, cy: 175, amp: alpha, p: p0, col: "var(--qm-blue)", fill: "var(--qm-blue-fill)", title: "α · |0⟩" },
        { cx: 306, cy: 175, amp: beta, p: p1, col: "var(--qm-gold-stroke)", fill: "var(--qm-gold-fill)", title: "β · |1⟩" },
      ];
      for (const d of dials) {
        const r = 68;
        ctx.shape(drawLayer, "rect", { x: d.cx - 82, y: 50, width: 164, height: 222, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });
        ctx.shape(drawLayer, "text", { x: d.cx, y: 78, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: d.col === "var(--qm-gold-stroke)" ? "var(--qm-gold)" : d.col }, d.title);
        ctx.shape(drawLayer, "circle", { cx: d.cx, cy: d.cy, r, fill: d.p > 1e-6 ? d.fill : "none", stroke: "var(--qm-grid)", "stroke-width": 1.5 });
        if (d.p > 1e-6) {
          const ang = Math.atan2(d.amp[1], d.amp[0]);
          const len = Math.max(14, r * Math.sqrt(d.p));
          drawArrow(ctx, drawLayer, d.cx, d.cy, d.cx + len * Math.cos(ang), d.cy - len * Math.sin(ang), d.col, 4.5);
        }
        ctx.shape(drawLayer, "text", { x: d.cx, y: 260, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-ink)" }, `${Math.round(d.p * 100)}%`);
      }

      ctx.shape(drawLayer, "rect", { x: 406, y: 50, width: 204, height: 222, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: phaseDialCx, y: 78, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-violet)" }, "Relative Phase φ");
      ctx.shape(drawLayer, "circle", { cx: phaseDialCx, cy: phaseDialCy, r: phaseDialR, fill: "var(--qm-violet-fill)", stroke: "var(--qm-grid)", "stroke-width": 1.5 });
      const relRad = Math.atan2(beta[1], beta[0]) - Math.atan2(alpha[1], alpha[0]);
      const relDeg = ((Math.round((relRad * 180) / Math.PI) % 360) + 360) % 360;
      const hasBoth = p0 > 1e-6 && p1 > 1e-6;
      const px = phaseDialCx + phaseDialR * Math.cos(hasBoth ? relRad : 0);
      const py = phaseDialCy - phaseDialR * Math.sin(hasBoth ? relRad : 0);
      if (hasBoth) drawArrow(ctx, drawLayer, phaseDialCx, phaseDialCy, px, py, "var(--qm-violet)", 4.5);
      moveHandle(phaseHandle, px, py, "var(--qm-violet)");
      phaseHandle.style.display = hasBoth ? "" : "none";
      ctx.shape(drawLayer, "text", { x: phaseDialCx, y: 260, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-ink)" }, hasBoth ? `φ = ${relDeg}°` : "Single basis state");

      ctx.shape(drawLayer, "rect", { x: 40, y: 298, width: 570, height: 68, rx: 14, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 325, y: 324, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-ink)" }, `State: (${fmtComplex(alpha[0], alpha[1])})|0⟩ + (${fmtComplex(beta[0], beta[1])})|1⟩`);
      ctx.shape(drawLayer, "text", { x: 325, y: 350, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--qm-muted)" }, `Circuit: ${trail.slice(-8).join(" → ")}`);

      addReadout(ctx, [
        ["α (|0⟩)", fmtComplex(alpha[0], alpha[1])],
        ["β (|1⟩)", fmtComplex(beta[0], beta[1])],
        ["P(|0⟩) / P(|1⟩)", `${Math.round(p0 * 100)}% / ${Math.round(p1 * 100)}%`],
        ["Relative Phase", hasBoth ? `${relDeg}°` : "—"],
      ]);

      setStatus(ctx, `Last gate: ${trail[trail.length - 1]}. Try H → Z → H or H → S → S → H!`, "");
    }

    ctrlRow(ctx, [
      ctx.btn("X (Flip)", () => applyGate("X"), { className: "qm-btn-sky" }),
      ctx.btn("Z (180°)", () => applyGate("Z"), { className: "qm-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("H (Mix)", () => applyGate("H"), { primary: true }),
      ctx.btn("S (90°)", () => applyGate("S"), { className: "qm-btn-violet" }),
    ]);
    ctrlRow(ctx, [ctx.btn("↺ Reset |0⟩", () => applyGate("RESET"), { className: "qm-btn-mint" })]);

    render();
  }

  // 3.7: Born Rule |alpha|^2 + |beta|^2 = 1
  function mountBornNormalization(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Unit circle quantum amplitude normalization and Born probability bars", "0 0 640 400");
    ctx.stage.append(svg);

    let angle = Math.PI / 6;
    let shots = [0, 0];

    const cx = 196;
    const cy = 200;
    const R = 122;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const vecHandle = ctx.handle(handleLayer, cx + R * Math.cos(angle), cy - R * Math.sin(angle), {
      color: "var(--qm-violet)",
      r: 12,
      hitR: 26,
      label: "ψ",
      pulse: true,
      attrs: { "aria-label": "Drag normalized state vector on unit circle" },
      onDrag: {
        onMove: (px, py) => {
          angle = Math.atan2(cy - py, px - cx);
          shots = [0, 0];
          ctx.sfx.tone(240 + Math.cos(angle) ** 2 * 220, 0.03);
          render();
        },
      },
    });

    function sample100() {
      const p0 = Math.cos(angle) ** 2;
      shots = [0, 0];
      for (let i = 0; i < 100; i++) shots[Math.random() < p0 ? 0 : 1]++;
      ctx.sfx.whoosh();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const a = Math.cos(angle);
      const b = Math.sin(angle);
      const p0 = a * a;
      const p1 = b * b;

      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--qm-sphere-fill)", stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: cx - R - 16, y1: cy, x2: cx + R + 16, y2: cy, stroke: "var(--qm-grid)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: cx, y1: cy - R - 16, x2: cx, y2: cy + R + 16, stroke: "var(--qm-grid)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "text", { x: cx + R + 10, y: cy - 8, "font-size": 12.5, "font-weight": 800, fill: "var(--qm-blue)" }, "|0⟩");
      ctx.shape(drawLayer, "text", { x: cx + 8, y: cy - R - 8, "font-size": 12.5, "font-weight": 800, fill: "var(--qm-gold)" }, "|1⟩");

      const vx = cx + R * a;
      const vy = cy - R * b;
      ctx.shape(drawLayer, "line", { x1: vx, y1: cy, x2: vx, y2: vy, stroke: "var(--qm-gold-stroke)", "stroke-width": 2.2, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "line", { x1: cx, y1: cy, x2: vx, y2: cy, stroke: "var(--qm-blue)", "stroke-width": 3.5 });
      drawArrow(ctx, drawLayer, cx, cy, vx, vy, "var(--qm-violet)", 4.5);
      moveHandle(vecHandle, vx, vy, "var(--qm-violet)");

      // Right probability card
      ctx.shape(drawLayer, "rect", { x: 356, y: 46, width: 244, height: 308, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 478, y: 76, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, "Born Rule: α² + β² = 1");

      ctx.shape(drawLayer, "text", { x: 378, y: 122, "font-size": 13, "font-weight": 800, fill: "var(--qm-blue)" }, `P(|0⟩) = α² = ${(p0 * 100).toFixed(1)}%`);
      ctx.shape(drawLayer, "rect", { x: 378, y: 132, width: 200, height: 20, rx: 10, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "rect", { x: 378, y: 132, width: Math.max(2, 200 * p0), height: 20, rx: 10, fill: "var(--qm-blue)" });

      ctx.shape(drawLayer, "text", { x: 378, y: 188, "font-size": 13, "font-weight": 800, fill: "var(--qm-gold)" }, `P(|1⟩) = β² = ${(p1 * 100).toFixed(1)}%`);
      ctx.shape(drawLayer, "rect", { x: 378, y: 198, width: 200, height: 20, rx: 10, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "rect", { x: 378, y: 198, width: Math.max(2, 200 * p1), height: 20, rx: 10, fill: "var(--qm-gold-stroke)" });

      ctx.shape(drawLayer, "text", { x: 478, y: 266, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-mint)" }, `Norm: (${fmt(a)})² + (${fmt(b)})² = 1.00`);
      ctx.shape(drawLayer, "text", { x: 478, y: 306, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--qm-muted)" },
        shots[0] + shots[1] ? `100 Shots: |0⟩=${shots[0]}, |1⟩=${shots[1]}` : "Tap Sample 100 to test!",
      );

      addReadout(ctx, [
        ["Amplitudes (α, β)", `(${fmt(a)}, ${fmt(b)})`],
        ["Born P(|0⟩) / P(|1⟩)", `${(p0 * 100).toFixed(1)}% / ${(p1 * 100).toFixed(1)}%`],
        ["Unit Norm |α|²+|β|²", "1.000", "var(--qm-mint)"],
      ]);

      setStatus(ctx, `Norm stays 1.000 on the unit circle! P(0)=${Math.round(p0 * 100)}%.`, "good");
    }

    ctrlRow(ctx, [
      ctx.btn("🎲 Sample 100", sample100, { primary: true }),
      ctx.btn("45° (50/50)", () => { angle = Math.PI / 4; shots = [0, 0]; ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
      ctx.btn("60° (25/75)", () => { angle = Math.PI / 3; shots = [0, 0]; ctx.sfx.pop(); render(); }, { className: "qm-btn-amber" }),
    ]);

    render();
  }

  // 3.8 (PRESERVED): Mach-Zehnder Interferometer
  function mountMachZehnder(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Mach-Zehnder optical interferometer with draggable phase shifter and path blocker", "0 0 640 400");
    ctx.stage.append(svg);

    let phiDeg = 0;
    let blocker = "none";
    let shots = [0, 0, 0];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const phaseBoxX = 300;
    const phaseBoxY = 98;
    const phaseHandle = ctx.handle(handleLayer, phaseBoxX, phaseBoxY - 34, {
      color: "var(--qm-violet)",
      r: 12,
      hitR: 26,
      label: "φ",
      pulse: true,
      attrs: { "aria-label": "Drag phase shifter phi on upper interferometer arm" },
      onDrag: {
        onMove: (px) => {
          phiDeg = clamp(Math.round(((px - (phaseBoxX - 72)) / 144) * 360), 0, 360);
          ctx.sfx.tone(260 + (phiDeg / 360) * 240, 0.04);
          render();
        },
      },
    });

    function probs() {
      const phi = (phiDeg * Math.PI) / 180;
      if (blocker === "none") return { p0: Math.cos(phi / 2) ** 2, p1: Math.sin(phi / 2) ** 2, pAbs: 0 };
      return { p0: 0.25, p1: 0.25, pAbs: 0.5 };
    }

    function fire100() {
      const { p0, p1 } = probs();
      shots = [0, 0, 0];
      for (let i = 0; i < 100; i++) {
        const r = Math.random();
        if (r < p0) shots[0]++;
        else if (r < p0 + p1) shots[1]++;
        else shots[2]++;
      }
      ctx.sfx.whoosh();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      const { p0, p1, pAbs } = probs();

      ctx.shape(drawLayer, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 18, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 38, y: 274, width: 64, height: 34, rx: 10, fill: "var(--qm-blue-fill)", stroke: "var(--qm-blue)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 70, y: 296, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-blue-ink)" }, "Laser");
      ctx.shape(drawLayer, "line", { x1: 102, y1: 291, x2: 170, y2: 291, stroke: "var(--qm-beam)", "stroke-width": 5 });

      const upEnd = blocker === "upper" ? 245 : 430;
      ctx.shape(drawLayer, "line", { x1: 170, y1: 291, x2: 170, y2: 98, stroke: "var(--qm-beam)", "stroke-width": 3.2, opacity: 0.78 });
      ctx.shape(drawLayer, "line", { x1: 170, y1: 98, x2: upEnd, y2: 98, stroke: "var(--qm-beam)", "stroke-width": 3.2, opacity: 0.78 });
      if (blocker === "upper") {
        ctx.shape(drawLayer, "line", { x1: 245, y1: 98, x2: 430, y2: 98, stroke: "var(--qm-grid)", "stroke-width": 2, "stroke-dasharray": "4 4" });
        ctx.shape(drawLayer, "rect", { x: 235, y: 76, width: 20, height: 44, rx: 4, fill: "var(--qm-coral)" });
        ctx.shape(drawLayer, "text", { x: 245, y: 138, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--qm-coral)" }, "Blocked!");
      }

      const loEnd = blocker === "lower" ? 290 : 430;
      ctx.shape(drawLayer, "line", { x1: 170, y1: 291, x2: loEnd, y2: 291, stroke: "var(--qm-beam)", "stroke-width": 3.2, opacity: 0.78 });
      if (blocker === "lower") {
        ctx.shape(drawLayer, "line", { x1: 290, y1: 291, x2: 430, y2: 291, stroke: "var(--qm-grid)", "stroke-width": 2, "stroke-dasharray": "4 4" });
        ctx.shape(drawLayer, "line", { x1: 430, y1: 291, x2: 430, y2: 98, stroke: "var(--qm-grid)", "stroke-width": 2, "stroke-dasharray": "4 4" });
        ctx.shape(drawLayer, "rect", { x: 282, y: 269, width: 20, height: 44, rx: 4, fill: "var(--qm-coral)" });
        ctx.shape(drawLayer, "text", { x: 292, y: 331, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--qm-coral)" }, "Blocked!");
      } else {
        ctx.shape(drawLayer, "line", { x1: 430, y1: 291, x2: 430, y2: 98, stroke: "var(--qm-beam)", "stroke-width": 3.2, opacity: 0.78 });
      }

      ctx.shape(drawLayer, "rect", { x: phaseBoxX - 42, y: phaseBoxY - 14, width: 84, height: 28, rx: 8, fill: "var(--qm-violet-fill)", stroke: "var(--qm-violet)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: phaseBoxX, y: phaseBoxY + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-violet-ink)" }, `φ = ${phiDeg}°`);
      ctx.shape(drawLayer, "line", { x1: phaseBoxX - 72, y1: 52, x2: phaseBoxX + 72, y2: 52, stroke: "var(--qm-grid)", "stroke-width": 4, "stroke-linecap": "round" });
      moveHandle(phaseHandle, phaseBoxX - 72 + (phiDeg / 360) * 144, 52, "var(--qm-violet)");

      ctx.shape(drawLayer, "line", { x1: 152, y1: 114, x2: 188, y2: 82, stroke: "var(--qm-ink)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: 412, y1: 307, x2: 448, y2: 275, stroke: "var(--qm-ink)", "stroke-width": 5, "stroke-linecap": "round" });

      for (const [bx, by, lbl] of [[170, 291, "BS₁"], [430, 98, "BS₂"]]) {
        ctx.shape(drawLayer, "rect", { x: bx - 16, y: by - 16, width: 32, height: 32, rx: 6, fill: "var(--qm-blue-fill)", stroke: "var(--qm-blue)", "stroke-width": 2, transform: `rotate(45 ${bx} ${by})` });
        ctx.shape(drawLayer, "text", { x: bx - 28, y: by + 28, "font-size": 11.5, "font-weight": 800, fill: "var(--qm-muted)" }, lbl);
      }

      ctx.shape(drawLayer, "line", { x1: 430, y1: 98, x2: 520, y2: 98, stroke: "var(--qm-mint)", "stroke-width": Math.max(2, 10 * Math.sqrt(p0)), opacity: Math.max(0.2, p0) });
      ctx.shape(drawLayer, "line", { x1: 430, y1: 98, x2: 430, y2: 56, stroke: "var(--qm-gold-stroke)", "stroke-width": Math.max(2, 10 * Math.sqrt(p1)), opacity: Math.max(0.2, p1) });

      ctx.shape(drawLayer, "rect", { x: 520, y: 72, width: 86, height: 52, rx: 12, fill: "var(--qm-mint-fill)", stroke: "var(--qm-mint)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 563, y: 94, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-mint-ink)" }, "D₀");
      ctx.shape(drawLayer, "text", { x: 563, y: 114, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, `${Math.round(p0 * 100)}%`);

      ctx.shape(drawLayer, "rect", { x: 386, y: 26, width: 88, height: 34, rx: 10, fill: "var(--qm-gold-fill)", stroke: "var(--qm-gold-stroke)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 430, y: 48, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-gold-ink)" }, `D₁ ${Math.round(p1 * 100)}%`);

      ctx.shape(drawLayer, "rect", { x: 460, y: 210, width: 146, height: 152, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 533, y: 236, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-ink)" }, "100-Photon Shots");
      ctx.shape(drawLayer, "text", { x: 533, y: 268, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-mint)" }, `D₀: ${shots[0]}`);
      ctx.shape(drawLayer, "text", { x: 533, y: 296, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-gold)" }, `D₁: ${shots[1]}`);
      ctx.shape(drawLayer, "text", { x: 533, y: 324, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--qm-coral)" }, `Blocked: ${shots[2]}`);

      addReadout(ctx, [
        ["Phase / Blocker", `φ=${phiDeg}° (${blocker === "none" ? "Open" : blocker})`],
        ["D₀ / D₁ / Abs", `${Math.round(p0 * 100)}% / ${Math.round(p1 * 100)}% / ${Math.round(pAbs * 100)}%`],
        ["Detected Split", blocker === "none" ? `${Math.round(p0 * 100)} / ${Math.round(p1 * 100)}` : "50 / 50 (No fringes)"],
      ]);

      if (blocker !== "none") setStatus(ctx, "Path blocked! Detected photons split 50/50 — no interference!", "warn");
      else if (phiDeg === 0 || phiDeg === 360) setStatus(ctx, "100% D₀! Both arms interfere constructively into D₀.", "good");
      else if (phiDeg === 180) setStatus(ctx, "100% D₁! 180° phase flips the dark & bright port.", "good");
      else setStatus(ctx, "Drag φ or add a blocker to test wave vs particle path!", "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["none", "Open"],
          ["upper", "Block Upper"],
          ["lower", "Block Lower"],
        ],
        blocker,
        (v) => {
          blocker = v;
          shots = [0, 0, 0];
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0, "0°"],
          [90, "90°"],
          [180, "180°"],
        ],
        phiDeg,
        (v) => {
          phiDeg = Number(v);
          shots = [0, 0, 0];
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [ctx.btn("🔥 Fire 100 Photons", fire100, { primary: true })]);

    render();
  }

  // 3.9 (PRESERVED): Bell Entangled Pairs
  function mountBellPairs(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Alice and Bob sharing entangled Bell pair qubits across distance", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "phi+";
    let farApart = false;
    let alice = null;
    let bob = null;
    let tallies = { same: 0, diff: 0, total: 0 };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function measurePair(recordOnly = false) {
      const a = Math.random() < 0.5 ? 0 : 1;
      const b = mode === "phi+" ? a : mode === "psi+" ? 1 - a : Math.random() < 0.5 ? 0 : 1;
      if (!recordOnly) {
        alice = a;
        bob = b;
      }
      if (a === b) tallies.same++;
      else tallies.diff++;
      tallies.total++;
    }

    function render() {
      drawLayer.replaceChildren();
      const gap = farApart ? 205 : 130;
      const ax = 320 - gap;
      const bx = 320 + gap;
      const cy = 185;

      ctx.shape(drawLayer, "rect", { x: 20, y: 24, width: 600, height: 352, rx: 18, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });

      if (mode !== "classical") {
        let waveD = `M ${ax + 48} ${cy}`;
        const steps = 16;
        for (let i = 1; i <= steps; i++) {
          const x = ax + 48 + ((bx - ax - 96) * i) / steps;
          const y = cy + Math.sin(i * 1.4) * (alice === null ? 14 : 4);
          waveD += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        ctx.shape(drawLayer, "path", { d: waveD, fill: "none", stroke: alice === null ? "var(--qm-violet)" : "var(--qm-mint)", "stroke-width": 3, "stroke-dasharray": alice === null ? null : "6 4" });
      } else {
        ctx.shape(drawLayer, "line", { x1: ax + 48, y1: cy, x2: bx - 48, y2: cy, stroke: "var(--qm-grid)", "stroke-width": 2, "stroke-dasharray": "5 5" });
      }

      ctx.shape(drawLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" },
        mode === "phi+" ? "Bell State |Φ⁺⟩ = (|00⟩ + |11⟩)/√2" : mode === "psi+" ? "Bell State |Ψ⁺⟩ = (|01⟩ + |10⟩)/√2" : "Classical Independent Coins",
      );
      ctx.shape(drawLayer, "text", { x: 320, y: 148, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-muted)" }, farApart ? "10 light-years apart" : "Lab table (1 m)");

      for (const n of [{ x: ax, name: "Alice", val: alice }, { x: bx, name: "Bob", val: bob }]) {
        const col = n.val === null ? "var(--qm-violet)" : n.val === 0 ? "var(--qm-blue)" : "var(--qm-gold-stroke)";
        const textCol = n.val === null ? "var(--qm-violet-ink)" : n.val === 0 ? "var(--qm-blue-ink)" : "var(--qm-gold-ink)";
        const fill = n.val === null ? "var(--qm-violet-fill)" : n.val === 0 ? "var(--qm-blue-fill)" : "var(--qm-gold-fill)";
        ctx.shape(drawLayer, "circle", { cx: n.x, cy, r: 48, fill, stroke: col, "stroke-width": 3.5 });
        ctx.shape(drawLayer, "text", { x: n.x, y: cy - 60, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, n.name);
        ctx.shape(drawLayer, "text", { x: n.x, y: cy + 10, "text-anchor": "middle", "font-size": 26, "font-weight": 800, fill: textCol }, n.val === null ? "|?⟩" : `|${n.val}⟩`);
      }

      const pctSame = tallies.total ? Math.round((tallies.same / tallies.total) * 100) : 0;
      ctx.shape(drawLayer, "rect", { x: 60, y: 274, width: 520, height: 76, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 320, y: 304, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" },
        tallies.total ? `Runs: ${tallies.total} · Same: ${tallies.same} (${pctSame}%) · Opposite: ${tallies.diff} (${100 - pctSame}%)` : "Click Measure Alice to collapse the pair!",
      );
      ctx.shape(drawLayer, "text", { x: 320, y: 332, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--qm-muted)" },
        mode === "classical" ? "No entanglement: outcomes match only ~50% by chance." : "Instant 100% correlation (locally random — no FTL messaging!)",
      );

      addReadout(ctx, [
        ["Alice / Bob", alice === null ? "Superposition" : `|${alice}⟩ / |${bob}⟩`],
        ["Same / Opp", tallies.total ? `${pctSame}% / ${100 - pctSame}%` : "—"],
        ["Separation", farApart ? "10 light-years" : "1 meter"],
      ]);

      if (alice !== null && mode === "phi+") setStatus(ctx, `Alice got |${alice}⟩ and Bob snapped to |${bob}⟩ (100% match)!`, "good");
      else if (alice !== null && mode === "psi+") setStatus(ctx, `Alice got |${alice}⟩ and Bob snapped to |${bob}⟩ (opposite)!`, "good");
      else if (alice !== null) setStatus(ctx, `Classical coins: Alice=${alice}, Bob=${bob} (uncorrelated).`, "");
      else setStatus(ctx, "Prepare a Bell pair and click Measure Alice!", "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["phi+", "|Φ⁺⟩"],
          ["psi+", "|Ψ⁺⟩"],
          ["classical", "Coins"],
        ],
        mode,
        (v) => {
          mode = v;
          alice = bob = null;
          tallies = { same: 0, diff: 0, total: 0 };
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("📏 Measure Alice", () => { measurePair(false); ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("🎲 100 Pairs", () => { for (let i = 0; i < 99; i++) measurePair(true); measurePair(false); ctx.sfx.whoosh(); render(); }, { className: "qm-btn-sky" }),
    ]);
    const distBtn = ctx.btn("🌌 1 m", () => {
      farApart = !farApart;
      distBtn.textContent = farApart ? "🌌 10 ly" : "🌌 1 m";
      ctx.sfx.pop();
      render();
    }, { className: "qm-btn-violet" });
    ctrlRow(ctx, [
      distBtn,
      ctx.btn("↺ Fresh Pair", () => { alice = bob = null; ctx.sfx.pop(); render(); }, { className: "qm-btn-mint" }),
      ctx.btn("↺ Reset Tally", () => { alice = bob = null; tallies = { same: 0, diff: 0, total: 0 }; ctx.sfx.pop(); render(); }, { className: "qm-btn-amber" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "photoelectric-threshold",
      tier: "hs",
      icon: "💡",
      title: "Photoelectric Threshold hν − φ",
      prompt: "Slide light energy hν across the cutoff frequency ν₀—below φ, no electrons escape even under bright beams!",
      speech: {
        en: "Slide photon energy h nu across the metal's work function cutoff! Above threshold, electron kinetic energy grows linearly with frequency.",
        fr: "Fais glisser l'énergie h nu au-delà du travail d'extraction ! Au-dessus du seuil, l'énergie des électrons augmente avec la fréquence.",
        zh: "把光子能量 hν 滑过金属逸出功阈值！超过截止频率后，光电子的最大动能随频率线性增加。",
        yue: "將光子能量 hν 滑過金屬逸出功門檻！超過截止頻率之後，光電子嘅最大動能隨頻率線性上升。",
      },
      biggerIdea: {
        summary: "Light arrives in crisp energy packets called photons. If one photon lacks the key fee φ, doubling the beam brightness won't free a single electron—you need a bluer, higher-frequency photon!",
        formula: "K_max = hν − φ  (for hν ≥ φ),  K_max = 0  otherwise",
        note: "Einstein won the 1921 Nobel Prize for explaining this linear K_max(ν) slope h and threshold ν₀ = φ/h.",
      },
      mount: mountPhotoelectric,
    },
    {
      id: "de-broglie-wavelength",
      tier: "hs",
      icon: "〰️",
      title: "de Broglie Wavelength λ = h/p",
      prompt: "Drag momentum p until an exact whole number of matter wavelengths wraps neatly around the circular orbit!",
      speech: {
        en: "Drag momentum p to change the de Broglie wavelength! Only whole numbers of waves close smoothly around the ring.",
        fr: "Glisse la quantité de mouvement p pour changer la longueur d'onde de de Broglie ! Seuls les nombres entiers d'ondes se referment.",
        zh: "拖动动量 p 改变德布罗意波长！只有整数个物质波才能首尾相接形成稳定轨道。",
        yue: "拖動動量 p 改變德布羅意波長！只有整數個物質波先至可以首尾相接成穩定軌道。",
      },
      biggerIdea: {
        summary: "Every moving particle carries a quiet rhythm λ = h/p. When an electron loops an atom, any non-integer wave bumps into itself and fades away—explaining quantized orbits!",
        formula: "λ = h / p,  2πr = nλ  ⇒  L = mvr = nℏ",
        note: "de Broglie's standing-wave condition reproduces Bohr's angular momentum quantization rule naturally.",
      },
      mount: mountDeBroglie,
    },
    {
      id: "bohr-hydrogen-balmer",
      tier: "hs",
      icon: "⚛️",
      title: "Bohr Orbits & Balmer Lines",
      prompt: "Drag initial shell nᵢ and final shell n_f on the Bohr atom to jump between Lyman UV, Balmer visible, and Paschen IR lines!",
      speech: {
        en: "Drag the initial and final Bohr shells! Dropping to n equals two shines the famous visible Balmer rainbow lines.",
        fr: "Glisse les couches initiale et finale de Bohr ! La chute vers n égal deux produit les célèbres raies visibles de Balmer.",
        zh: "拖动玻尔原子的初始和终态能级！跃迁到 n=2 会发出著名的巴尔末可见光谱线。",
        yue: "拖動玻爾原子嘅初始同終態能級！跳落 n=2 會發出著名嘅巴爾末可見光譜線。",
      },
      biggerIdea: {
        summary: "Hydrogen's electron hugs the proton at discrete rungs E_n = −13.6 eV / n². Dropping onto the n = 2 shelf paints the signature red and cyan hues of glowing nebulae!",
        formula: "E_n = −13.6 eV / n²,  1/λ = R_H (1/n_f² − 1/n_i²)",
        note: "Transitions to n_f=1 lie in the ultraviolet (Lyman); n_f=2 in the visible (Balmer); n_f=3 in the infrared (Paschen).",
      },
      mount: mountBohrHydrogen,
    },
    {
      id: "particle-in-a-box-1d",
      tier: "hs",
      icon: "📦",
      title: "1D Particle-in-a-Box Nodes",
      prompt: "Drag wall width L and step n = 1..5 to watch standing nodes pinch to zero and see E_n climb as n²/L²!",
      speech: {
        en: "Drag the right wall width L and pick quantum number n! Squeezing the box raises the energy as one over L squared.",
        fr: "Glisse la largeur L et choisis le nombre quantique n ! Rétrécir la boîte augmente l'énergie en un sur L au carré.",
        zh: "拖动势阱宽度 L 并切换量子数 n！把盒子挤窄，基态和激发态能量都会按 L 平方反比升高。",
        yue: "拖動勢阱寬度 L 並切換量子數 n！將個盒擠窄，能量會按 L 平方反比飆升。",
      },
      biggerIdea: {
        summary: "A particle trapped between hard walls must pinch down to zero at both edges. Cramming more wiggles into a narrower box forces sharper bends—and higher kinetic energy!",
        formula: "ψ_n(x) = √(2/L) sin(nπx/L),  E_n = n²h² / (8mL²)",
        note: "Zero-point energy E₁ > 0 means a confined quantum particle can never sit completely still.",
      },
      mount: mountParticleInBox,
    },
    {
      id: "bloch-sphere-explorer",
      tier: "hs",
      icon: "🌐",
      title: "Bloch Sphere Explorer",
      prompt: "Drag ψ anywhere around the 3D Bloch globe to watch ⟨X⟩, ⟨Y⟩, and ⟨Z⟩ tilt, then measure in Z or X!",
      speech: {
        en: "Drag the state arrow around the Bloch sphere to watch expectation bars tilt, then measure along Z or X.",
        fr: "Fais glisser la flèche sur la sphère de Bloch pour voir les barres X, Y, Z bouger, puis mesure selon Z ou X.",
        zh: "在布洛赫球面上拖动量子态箭头，观察 X、Y、Z 期望值变化，再用 Z 基或 X 基测量。",
        yue: "喺布洛赫球面拖動量子態箭嘴，睇住 X、Y、Z 期望值變化，再用 Z 基或 X 基測量。",
      },
      biggerIdea: {
        summary: "Every pure single-qubit state lives on the surface of a snow-globe compass! North is |0⟩, South is |1⟩, and the equator holds every equal blend at different phase longitudes.",
        formula: "|ψ⟩ = cos(θ/2)|0⟩ + e^{iφ}sin(θ/2)|1⟩,  (⟨X⟩,⟨Y⟩,⟨Z⟩) = (sinθ cosφ, sinθ sinφ, cosθ)",
        note: "Global phase drops out; orthogonal states like |0⟩ and |1⟩ sit at antipodal points 180° apart on the sphere.",
      },
      mount: mountBlochSphere,
    },
    {
      id: "quantum-gates-x-z-h",
      tier: "hs",
      icon: "🎛️",
      title: "1-Qubit Gates: X, Z, H, S",
      prompt: "Tap X, Z, H, and S gates to flip amplitudes and twist phases, or drag the purple relative phase dial.",
      speech: {
        en: "Tap X, Z, H, and S gates to flip a qubit between zero and one or twist its relative phase dial.",
        fr: "Appuie sur les portes X, Z, H et S pour retourner un qubit ou faire tourner sa phase relative.",
        zh: "点击 X、Z、H 和 S 量子门，翻转比特或旋转相对相位盘。",
        yue: "撳 X、Z、H 同 S 量子門，翻轉位元或者旋轉相對相位盤。",
      },
      biggerIdea: {
        summary: "Quantum gates are tidy, reversible dances on a qubit's two arrows. X swaps who is who, Z turns the gold arrow backwards, and H blends them evenly.",
        formula: "X|0⟩=|1⟩,  Z(α|0⟩+β|1⟩)=α|0⟩−β|1⟩,  S|1⟩=i|1⟩,  HZH = X",
        note: "Every single-qubit gate is a 2×2 unitary matrix (U†U = I) preserving |α|² + |β|² = 1.",
      },
      mount: mountQuantumGates,
    },
    {
      id: "born-rule-normalization",
      tier: "hs",
      icon: "📐",
      title: "Born Rule |α|² + |β|² = 1",
      prompt: "Drag the state vector around the unit circle to see why probabilities always add to 100% and test 100-shot flips!",
      speech: {
        en: "Drag the state arrow around the unit circle! Squaring both coordinates keeps the total probability locked at one hundred percent.",
        fr: "Glisse le vecteur d'état sur le cercle unité ! Les carrés des composantes gardent la somme des probabilités égale à un.",
        zh: "在单位圆上拖动量子态矢量！两个分量的平方和永远等于一，保证总概率为百分百。",
        yue: "喺單位圓上拖動量子態矢！兩個分量嘅平方和永遠等於一，保證總概率係百分百。",
      },
      biggerIdea: {
        summary: "Just as Pythagoras links the legs of a right triangle to a unit hypotenuse, Born's rule ties quantum amplitudes to probabilities so all outcomes always sum to 1!",
        formula: "|ψ⟩ = α|0⟩ + β|1⟩,  P(0) = |α|²,  P(1) = |β|²,  |α|² + |β|² = 1",
        note: "Unit-norm state vectors form a ray in complex Hilbert space ℂ²; unitary gates rotate this vector without changing its length.",
      },
      mount: mountBornNormalization,
    },
    {
      id: "mach-zehnder-interferometer",
      tier: "hs",
      icon: "💎",
      title: "Mach-Zehnder Interferometer",
      prompt: "Slide the phase crystal φ to steer 100% of photons into D₀ or D₁—then block one arm to break the magic.",
      speech: {
        en: "Slide the phase crystal phi to steer photons to detector zero or one, then block one path to watch interference vanish.",
        fr: "Glisse le cristal de phase phi pour diriger tous les photons vers D zéro ou D un, puis bloque un bras pour casser l'interférence.",
        zh: "拖动相位晶体，把光子全部送到零号或一号探测器；再挡住一条路，看干涉怎样消失。",
        yue: "拖動相位晶體，將光子全部送到零號或一號探測器；再擋住一條路，睇干涉點樣消失。",
      },
      biggerIdea: {
        summary: "Inside the diamond of mirrors, a single photon takes both paths like a quiet whisper. Blocking either arm forces it to pick a side, turning a sure outcome into a coin toss.",
        formula: "P(D₀) = cos²(φ/2),  P(D₁) = sin²(φ/2)  (unblocked);  25% D₀, 25% D₁, 50% blocked",
        note: "Conditional on surviving the blocker, photons split 50/50 at BS₂ regardless of φ.",
      },
      mount: mountMachZehnder,
    },
    {
      id: "bell-entanglement-pairs",
      tier: "hs",
      icon: "🔗",
      title: "Bell Entangled Pairs",
      prompt: "Measure Alice's qubit and watch Bob's distant twin snap into step 100% of the time—even light-years away!",
      speech: {
        en: "Measure Alice's entangled qubit and watch Bob's distant twin match one hundred percent, even ten light-years apart.",
        fr: "Mesure le qubit d'Alice et regarde le jumeau lointain de Bob s'aligner instantanément à cent pour cent.",
        zh: "测量爱丽丝的纠缠量子比特，看远在光年之外的鲍勃也会百分之百瞬间关联。",
        yue: "測量愛麗絲嘅糾纏量子位元，睇住遠在光年之外嘅鮑勃都會百分百瞬間關聯。",
      },
      biggerIdea: {
        summary: "Entangled qubits share one joint secret rather than two separate coins. Alice's flip looks totally random on its own, yet Bob's twin always agrees—no matter how far apart they sit.",
        formula: "|Φ⁺⟩ = (|00⟩+|11⟩)/√2,  |Ψ⁺⟩ = (|01⟩+|10⟩)/√2  (non-factorizable Bell states)",
        note: "Because Alice's marginal distribution is 50/50 regardless of basis choice, entanglement creates correlation without faster-than-light signaling.",
      },
      mount: mountBellPairs,
    },
  ];

  S.registerUnit("quantum", "u3-quantum-foundations", chapters);
})();
