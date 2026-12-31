/* Unit 7 (PhD Frontiers): Collapse Fragility, 3D Topology, DEM Masonry Canvas, THM, KL Stochastic, FRP & SHM (8 chapters). */
(() => {
  const S = window.StemStudio;
  const EC = window.StemEngines?.common;
  const K = window.BabyCivilKit;
  const { clamp, lerp, safeDiv, fmt, normCdf, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, callout, svgBtn } = K;

  // 7.1: Performance-Based Earthquake Collapse Fragility
  function mountCollapseFragility(ctx) {
    const svg = ctx.svg("Lognormal seismic collapse fragility curve and collapse margin ratio", "0 0 640 400");
    ctx.stage.append(svg);

    let thetaCap = 1.45; // g median collapse capacity (0.6 .. 2.4 g)
    let betaTot = 0.45; // lognormal dispersion (0.25 .. 0.75)
    const saMCE = 0.85; // g MCE_R ground motion

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const capHandle = ctx.handle(svg, 320, 190, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag median collapse capacity theta" },
      onDrag: {
        onMove(x) {
          thetaCap = clamp(((x - 58) / 536) * 2.6 + 0.2, 0.55, 2.45);
          render();
        },
      },
    });
    const betaHandle = ctx.handle(svg, 200, 338, {
      color: "#6d28d9",
      r: 12,
      hitR: 25,
      label: "β",
      attrs: { "aria-label": "Drag fragility dispersion beta" },
      onDrag: {
        onMove(x) {
          betaTot = clamp(((x - 80) / 220) * 0.5 + 0.25, 0.25, 0.75);
          render();
        },
      },
    });

    function pCollapse(sa) {
      if (sa <= 0.001) return 0;
      return normCdf(Math.log(sa / thetaCap) / betaTot);
    }

    function render() {
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      const map = EC.axes(ctx, axesLayer, { x: 58, y: 34, w: 536, h: 256 }, { x: [0, 2.8], y: [0, 1.05] }, { xLabel: "Spectral Acceleration Sa(T₁) (g)", yLabel: "P(Collapse | Sa)" });
      const pts = [];
      for (let i = 0; i <= 70; i++) {
        const sa = (i / 70) * 2.8;
        pts.push([map.toSvgX(sa), map.toSvgY(pCollapse(sa))]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--civ-svg-blue)", "stroke-width": 3.4 });

      const xMCE = map.toSvgX(saMCE);
      const pMCE = pCollapse(saMCE);
      ctx.shape(plotLayer, "line", { x1: xMCE, y1: 34, x2: xMCE, y2: 290, stroke: "var(--civ-svg-coral)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
      ctx.shape(plotLayer, "circle", { cx: xMCE, cy: map.toSvgY(pMCE), r: 6.5, fill: pMCE <= 0.1 ? "var(--civ-svg-green)" : "var(--civ-svg-coral)", stroke: "#ffffff", "stroke-width": 2 });
      callout(ctx, plotLayer, xMCE + 52, map.toSvgY(pMCE) - 20, `MCE P(C) = ${(pMCE * 100).toFixed(1)}%`, { fontSize: 11 });

      ctx.shape(plotLayer, "line", { x1: 80, y1: 338, x2: 300, y2: 338, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      callout(ctx, plotLayer, 190, 362, `Dispersion β_tot = ${betaTot.toFixed(2)}`, { fontSize: 11 });

      moveHandle(capHandle, map.toSvgX(thetaCap), map.toSvgY(0.5));
      moveHandle(betaHandle, 80 + ((betaTot - 0.25) / 0.5) * 220, 338);

      const cmr = thetaCap / saMCE;
      const safe = pMCE <= 0.1;
      addReadout(ctx, [
        ["Median θ_cap", `${thetaCap.toFixed(2)} g (β=${betaTot.toFixed(2)})`],
        ["Collapse Margin CMR", cmr.toFixed(2), cmr >= 1.7 ? "var(--civ-svg-green)" : "var(--civ-svg-amber)"],
        ["MCE Collapse P(C)", `${(pMCE * 100).toFixed(1)}% (≤10%)`, safe ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
      ]);
      ctx.status(safe ? `📉 FEMA P695 Pass! P(C | MCE) = ${(pMCE * 100).toFixed(1)}% ≤ 10%` : `⚠️ P(C | MCE) = ${(pMCE * 100).toFixed(1)}% > 10% — boost capacity θ or cut uncertainty β!`, safe ? "good" : "warn");
    }

    const passBtn = ctx.btn("FEMA P695 Target (θ=1.65g)", () => {
      thetaCap = 1.65;
      betaTot = 0.42;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [passBtn]);
    render();
  }

  // 7.2: Topology-Optimized 3D-Printed Concrete Shells
  function mountTopology3dShell(ctx) {
    const svg = ctx.svg("Topology-optimized 3D-printed concrete compression shell grid", "0 0 640 400");
    ctx.stage.append(svg);

    let volFrac = 0.48; // 0.25 .. 0.85
    let archRise = 0.72; // 0.2 .. 1.0
    const cols = 18, rows = 10;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const volHandle = ctx.handle(svg, 220, 338, {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "V*",
      pulse: true,
      attrs: { "aria-label": "Drag concrete volume fraction V*" },
      onDrag: {
        onMove(x) {
          volFrac = clamp(((x - 80) / 210) * 0.6 + 0.25, 0.25, 0.85);
          render();
        },
      },
    });
    const riseHandle = ctx.handle(svg, 320, 140, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "f",
      attrs: { "aria-label": "Drag shell arch rise" },
      onDrag: {
        onMove(_x, y) {
          archRise = clamp((240 - y) / 140, 0.2, 1.0);
          render();
        },
      },
    });

    function render() {
      gridLayer.replaceChildren();
      labelLayer.replaceChildren();

      const x0 = 70, y0 = 60, gw = 500, gh = 220;
      const cw = gw / cols, ch = gh / rows;

      // Compute stress-path score for each voxel: optimal parabolic arch + top deck + vertical struts
      const scores = [];
      for (let r = 0; r < rows; r++) {
        const yn = 1 - (r + 0.5) / rows; // 0 bottom .. 1 top
        for (let c = 0; c < cols; c++) {
          const xn = (c + 0.5) / cols; // 0..1
          const archY = archRise * 4 * xn * (1 - xn);
          const dArch = Math.abs(yn - archY);
          const dDeck = Math.abs(yn - 0.94);
          const dStrut = Math.abs(((xn * 4) % 1) - 0.5) < 0.18 && yn > archY && yn < 0.92 ? 0.12 : 1.0;
          const score = Math.exp(-dArch * 8.5) + 0.72 * Math.exp(-dDeck * 12) + 0.45 * Math.exp(-dStrut * 6);
          scores.push({ r, c, score });
        }
      }
      const sorted = [...scores].sort((a, b) => b.score - a.score);
      const keepCount = Math.round(volFrac * scores.length);
      const threshold = sorted[Math.min(sorted.length - 1, keepCount - 1)].score;

      let activeSum = 0;
      for (const cell of scores) {
        const keep = cell.score >= threshold;
        if (keep) activeSum++;
        ctx.shape(gridLayer, "rect", {
          x: x0 + cell.c * cw + 1,
          y: y0 + cell.r * ch + 1,
          width: cw - 2,
          height: ch - 2,
          rx: 3,
          fill: keep ? "#334155" : "var(--civ-svg-panel)",
          opacity: keep ? 0.92 : 0.35,
          stroke: "var(--civ-svg-panel-stroke)",
          "stroke-width": 0.6,
        });
      }

      const compliance = (1.1 / Math.pow(volFrac, 1.35)) * (1.28 - 0.45 * archRise);
      const co2Saved = (1 - activeSum / scores.length) * 100;

      ctx.shape(labelLayer, "line", { x1: 80, y1: 338, x2: 290, y2: 338, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      callout(ctx, labelLayer, 185, 362, `Concrete Vol V* = ${Math.round(volFrac * 100)}%`, { fontSize: 11 });
      callout(ctx, labelLayer, 460, 344, `CO₂ Saved: ${co2Saved.toFixed(0)}% · Comp: ${compliance.toFixed(2)}`, { fontSize: 11.5 });

      moveHandle(volHandle, 80 + ((volFrac - 0.25) / 0.6) * 210, 338);
      moveHandle(riseHandle, 320, 240 - archRise * 140);

      addReadout(ctx, [
        ["Material Kept V*", `${Math.round(volFrac * 100)}% (${co2Saved.toFixed(0)}% CO₂ saved)`],
        ["Arch Rise f/L", `${(archRise * 0.25).toFixed(2)}`],
        ["Compliance C = fᵀu", compliance.toFixed(2), compliance < 2.3 ? "var(--civ-svg-green)" : "var(--civ-svg-amber)"],
      ]);
      ctx.status(`🐚 SIMP topology carves away unstressed concrete—saving ${co2Saved.toFixed(0)}% mass!`, "good");
    }

    const optBtn = ctx.btn("Optimal Print (V*=45%)", () => {
      volFrac = 0.45;
      archRise = 0.88;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [optBtn]);
    render();
  }

  // 7.3: Discrete-Element (DEM) Granular Masonry Arches (Canvas)
  function mountDemMasonryArch(ctx) {
    const W = 640, H = 400;
    const wrap = ctx.E("div", { class: "civ-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: W, height: H });
    const svg = ctx.svg("Discrete-element voussoir stone arch under support spread", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const g2d = canvas.getContext("2d");
    const N = 9;
    let spreadPx = 8; // 0 .. 44 px abutment spread
    let blocks = [];

    function rebuildArch() {
      const cx = 320, cy = 285, rIn = 128, rOut = 180;
      const effSpan = 1 + spreadPx / 260;
      const dropRatio = clamp((spreadPx - 24) / 20, 0, 1);
      blocks = [];
      for (let i = 0; i < N; i++) {
        const a0 = Math.PI - (i / N) * Math.PI;
        const a1 = Math.PI - ((i + 1) / N) * Math.PI;
        const am = (a0 + a1) / 2;
        const pad = 0.014;
        const b0 = a0 - pad, b1 = a1 + pad;
        const drop = dropRatio > 0 ? Math.pow(dropRatio, 1.3) * (88 - Math.abs(4 - i) * 14) : 0;
        const rot = dropRatio > 0 ? (i < 4 ? -dropRatio * 0.28 : i > 4 ? dropRatio * 0.28 : 0) : 0;
        const dxShift = ((i - 4) / 4) * spreadPx * 0.5;
        const mx = cx + ((rIn + rOut) / 2) * Math.cos(am) * effSpan + dxShift;
        const my = cy - ((rIn + rOut) / 2) * Math.sin(am) + drop;
        const pts = [
          [cx + rIn * Math.cos(b0) * effSpan + dxShift, cy - rIn * Math.sin(b0) + drop],
          [cx + rOut * Math.cos(b0) * effSpan + dxShift, cy - rOut * Math.sin(b0) + drop],
          [cx + rOut * Math.cos(b1) * effSpan + dxShift, cy - rOut * Math.sin(b1) + drop],
          [cx + rIn * Math.cos(b1) * effSpan + dxShift, cy - rIn * Math.sin(b1) + drop],
        ].map(([px, py]) => {
          const rx = (px - mx) * Math.cos(rot) - (py - my) * Math.sin(rot) + mx;
          const ry = (px - mx) * Math.sin(rot) + (py - my) * Math.cos(rot) + my;
          return [rx, ry];
        });
        blocks.push({ pts, mx, my, isKey: i === 4 });
      }
    }

    const spreadHandle = ctx.handle(svg, 500 + spreadPx, 285, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "Δ",
      pulse: true,
      attrs: { "aria-label": "Drag right masonry abutment outward" },
      onDrag: {
        onMove(x) {
          spreadPx = clamp(x - 500, 0, 44);
          render();
        },
      },
    });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function drawCanvas() {
      if (!g2d) return;
      g2d.clearRect(0, 0, W, H);
      // Abutments
      g2d.fillStyle = "#475569";
      g2d.fillRect(68, 285, 80, 90);
      g2d.fillRect(492 + spreadPx, 285, 80, 90);

      const collapsed = spreadPx > 24;
      for (const b of blocks) {
        g2d.beginPath();
        b.pts.forEach((p, idx) => (idx === 0 ? g2d.moveTo(p[0], p[1]) : g2d.lineTo(p[0], p[1])));
        g2d.closePath();
        g2d.fillStyle = collapsed ? "#991b1b" : b.isKey ? "#b45309" : "#94a3b8";
        g2d.fill();
        g2d.lineWidth = 2;
        g2d.strokeStyle = "#0f172a";
        g2d.stroke();
      }

      // Draw DEM contact thrust line dots
      if (!collapsed) {
        g2d.beginPath();
        blocks.forEach((b, idx) => (idx === 0 ? g2d.moveTo(b.mx, b.my) : g2d.lineTo(b.mx, b.my)));
        g2d.strokeStyle = "#0f6e56";
        g2d.lineWidth = 3.5;
        g2d.stroke();
      }
    }

    function render() {
      rebuildArch();
      drawCanvas();
      labelLayer.replaceChildren();
      const collapsed = spreadPx > 24;
      const hinges = spreadPx > 24 ? 4 : spreadPx > 14 ? 3 : spreadPx > 6 ? 1 : 0;
      callout(ctx, labelLayer, 320, 48, collapsed ? "4-Hinge Mechanism Collapse!" : `Spread Δ = ${spreadPx.toFixed(0)} mm · Hinges: ${hinges}/4`, { fontSize: 12.5, color: collapsed ? "var(--civ-svg-coral)" : "var(--civ-svg-green)" });
      moveHandle(spreadHandle, 500 + spreadPx, 285);

      addReadout(ctx, [
        ["Abutment Spread", `${spreadPx.toFixed(0)} mm (Limit 24 mm)`],
        ["Active Hinges", `${hinges} / 4`],
        ["Arch Stability", collapsed ? "COLLAPSED" : "SAFE (Heyman Limit)", collapsed ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(collapsed ? "💥 4 alternating intrados/extrados hinges turned the arch into a collapse mechanism!" : "🧱 DEM blocks stay stable until 4 hinges form!", collapsed ? "danger" : "good");
    }

    const resetBtn = ctx.btn("Tighten Abutment", () => {
      spreadPx = 0;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [resetBtn]);
    render();
  }

  // 7.4: Coupled Thermal-Hydro-Mechanical (THM) Permafrost Tunneling
  function mountThmPermafrost(ctx) {
    const svg = ctx.svg("Coupled THM permafrost tunnel thaw halo and convergence", "0 0 640 400");
    ctx.stage.append(svg);

    let airTempC = 6; // -12 .. +18 deg C
    let depthM = 45; // 20 .. 90 m overburden

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const tunnelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const tempHandle = ctx.handle(svg, 200, 338, {
      color: "#be123c",
      r: 12,
      hitR: 25,
      label: "T",
      pulse: true,
      attrs: { "aria-label": "Drag tunnel ventilation temperature T" },
      onDrag: {
        onMove(x) {
          airTempC = Math.round(clamp(((x - 80) / 210) * 30 - 12, -12, 18));
          render();
        },
      },
    });
    const depHandle = ctx.handle(svg, 460, 338, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "z",
      attrs: { "aria-label": "Drag tunnel overburden depth z" },
      onDrag: {
        onMove(x) {
          depthM = Math.round(clamp(((x - 360) / 210) * 70 + 20, 20, 90));
          render();
        },
      },
    });

    function render() {
      tunnelLayer.replaceChildren();
      labelLayer.replaceChildren();

      const cx = 320, cy = 178, rTun = 52;
      const thawDepth = airTempC <= 0 ? 0 : airTempC * 4.2; // px halo beyond rTun
      const iceFraction = airTempC <= 0 ? 1.0 : clamp(1 - airTempC / 22, 0.15, 1.0);
      const strengthMpa = 1.2 + 7.5 * iceFraction;
      const sigma0 = depthM * 0.024; // MPa overburden
      const convMm = clamp((sigma0 / strengthMpa) * (airTempC > 0 ? 160 : 28), 4, 180);

      // Frozen permafrost background halo
      ctx.shape(tunnelLayer, "circle", { cx, cy, r: 128, fill: "#0369a1", opacity: 0.25 });
      if (thawDepth > 1) {
        ctx.shape(tunnelLayer, "circle", { cx, cy, r: rTun + thawDepth, fill: "var(--civ-svg-soil)", opacity: 0.65, stroke: "var(--civ-svg-amber)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      }
      const rDeform = rTun - clamp(convMm * 0.12, 0, 18);
      ctx.shape(tunnelLayer, "circle", { cx, cy, r: rTun, fill: "none", stroke: "var(--civ-svg-muted)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
      ctx.shape(tunnelLayer, "circle", { cx, cy, r: rDeform, fill: "var(--civ-svg-panel)", stroke: convMm > 80 ? "var(--civ-svg-coral)" : "var(--civ-svg-ink)", "stroke-width": 4 });
      ctx.shape(tunnelLayer, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `${airTempC}°C`);

      ctx.shape(labelLayer, "line", { x1: 80, y1: 338, x2: 290, y2: 338, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(labelLayer, "line", { x1: 360, y1: 338, x2: 570, y2: 338, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      callout(ctx, labelLayer, 185, 362, `Tunnel Air T = ${airTempC}°C`, { fontSize: 11 });
      callout(ctx, labelLayer, 465, 362, `Depth z = ${depthM} m`, { fontSize: 11 });
      callout(ctx, labelLayer, 320, 40, airTempC <= 0 ? "Frozen Permafrost Bond Intact" : `Thaw Halo +${(thawDepth / 22).toFixed(1)} m`, { fontSize: 12 });

      moveHandle(tempHandle, 80 + ((airTempC + 12) / 30) * 210, 338);
      moveHandle(depHandle, 360 + ((depthM - 20) / 70) * 210, 338);

      addReadout(ctx, [
        ["Air Temp / Depth", `${airTempC}°C · z=${depthM} m`],
        ["Frozen Strength", `${strengthMpa.toFixed(1)} MPa`],
        ["Crown Squeeze δ_r", `${convMm.toFixed(0)} mm`, convMm > 80 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(convMm > 80 ? "⚠️ Thermal thaw melts pore ice, dropping soil cohesion & squeezing the liner!" : "❄️ Chilled air keeps pore ice frozen and tunnel rock stiff!", convMm > 80 ? "danger" : "good");
    }

    const chillBtn = ctx.btn("Chill Liner (−6°C)", () => {
      airTempC = -6;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [chillBtn]);
    render();
  }

  // 7.5: Stochastic Finite Elements & Karhunen-Loève Fields
  function mountStochasticFemKl(ctx) {
    const svg = ctx.svg("Stochastic finite element Karhunen-Loeve random modulus realizations", "0 0 640 400");
    ctx.stage.append(svg);

    let lc_m = 4.0; // correlation length m (1.0 .. 16.0)
    let cov = 0.25; // coefficient of variation
    let seed = 1;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const lcHandle = ctx.handle(svg, 200, 338, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "l_c",
      pulse: true,
      attrs: { "aria-label": "Drag spatial correlation length lc" },
      onDrag: {
        onMove(x) {
          lc_m = clamp(((x - 80) / 210) * 15 + 1, 1, 16);
          render();
        },
      },
    });
    const covHandle = ctx.handle(svg, 460, 338, {
      color: "#6d28d9",
      r: 12,
      hitR: 25,
      label: "COV",
      attrs: { "aria-label": "Drag modulus coefficient of variation" },
      onDrag: {
        onMove(x) {
          cov = clamp(((x - 360) / 210) * 0.35 + 0.05, 0.05, 0.40);
          render();
        },
      },
    });

    function pseudoRand(i) {
      const s = Math.sin(seed * 91.7 + i * 37.3) * 43758.5453;
      return (s - Math.floor(s)) * 2 - 1;
    }

    function render() {
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      const L = 12;
      const map = EC.axes(ctx, axesLayer, { x: 58, y: 34, w: 536, h: 256 }, { x: [0, L], y: [0, 55] }, { xLabel: "Beam Span x (m)", yLabel: "Modulus E(x) (GPa)" });
      const muE = 30; // GPa
      const cols = ["var(--civ-svg-blue)", "var(--civ-svg-green)", "var(--civ-svg-amber)"];
      let minE = 99, maxE = 0;

      for (let r = 0; r < 3; r++) {
        const xi = Array.from({ length: 5 }, (_, k) => pseudoRand(r * 10 + k + 1));
        const pts = [];
        for (let i = 0; i <= 48; i++) {
          const x = (i / 48) * L;
          let sum = 0;
          for (let k = 1; k <= 5; k++) {
            const lam = 1 / (1 + Math.pow((k * Math.PI * lc_m) / L, 2));
            sum += Math.sqrt(lam) * Math.sin((k * Math.PI * x) / L) * xi[k - 1];
          }
          const E = clamp(muE * (1 + cov * 0.9 * sum), 12, 50);
          minE = Math.min(minE, E);
          maxE = Math.max(maxE, E);
          pts.push([map.toSvgX(x), map.toSvgY(E)]);
        }
        ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: cols[r], "stroke-width": 2.8 });
      }

      ctx.shape(plotLayer, "line", { x1: 80, y1: 338, x2: 290, y2: 338, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(plotLayer, "line", { x1: 360, y1: 338, x2: 570, y2: 338, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      callout(ctx, plotLayer, 185, 362, `Correlation l_c = ${lc_m.toFixed(1)} m`, { fontSize: 11 });
      callout(ctx, plotLayer, 465, 362, `Modulus COV = ${Math.round(cov * 100)}%`, { fontSize: 11 });

      moveHandle(lcHandle, 80 + ((lc_m - 1) / 15) * 210, 338);
      moveHandle(covHandle, 360 + ((cov - 0.05) / 0.35) * 210, 338);

      addReadout(ctx, [
        ["KL Modes", "5 eigenmodes (μ_E=30 GPa)"],
        ["Corr. Length l_c", `${lc_m.toFixed(1)} m (${lc_m < 3 ? "Rough" : "Smooth"})`],
        ["Sample Range", `${minE.toFixed(1)} – ${maxE.toFixed(1)} GPa`],
      ]);
      ctx.status(`🎲 Short l_c creates rapid wavy fluctuations; long l_c yields smooth beam-wide shifts!`, "good");
    }

    const sampleBtn = ctx.btn("🎲 Sample New KL Field", () => {
      seed++;
      ctx.sfx.pop();
      render();
    }, { primary: true });
    ctrlRow(ctx, [sampleBtn]);
    render();
  }

  // 7.6: Fiber-Reinforced Polymer (FRP) Confinement Plasticity
  function mountFrpConfinement(ctx) {
    const svg = ctx.svg("CFRP wrap confined concrete bilinear stress-strain curve", "0 0 640 400");
    ctx.stage.append(svg);

    let nPlies = 2; // 0 .. 6 plies
    let colDiam = 300; // mm (200 .. 450)
    const fc0 = 32; // MPa unconfined

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const colLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const plyHandle = ctx.handle(svg, 150, 338, {
      color: "#6d28d9",
      r: 12,
      hitR: 25,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag CFRP wrap layers" },
      onDrag: {
        onMove(x) {
          nPlies = Math.round(clamp(((x - 60) / 180) * 6, 0, 6));
          render();
        },
      },
    });

    function render() {
      colLayer.replaceChildren();
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      // Lam-Teng confinement
      const tPly = 0.165, E_frp = 230000, eps_fe = 0.011;
      const fl = (2 * nPlies * tPly * E_frp * eps_fe) / colDiam; // MPa lateral confinement
      const fcc = fc0 * (1 + 3.3 * (fl / fc0));
      const epsCu = nPlies === 0 ? 0.003 : 0.002 * (1.5 + 12 * (fl / fc0) * Math.pow(eps_fe / 0.002, 0.45));

      // Column preview on left
      const rCol = clamp((colDiam / 450) * 56, 28, 56);
      ctx.shape(colLayer, "circle", { cx: 150, cy: 175, r: rCol + nPlies * 3, fill: nPlies > 0 ? "#6d28d9" : "transparent" });
      ctx.shape(colLayer, "circle", { cx: 150, cy: 175, r: rCol, fill: "var(--civ-svg-concrete)", stroke: "var(--civ-svg-concrete-stroke)", "stroke-width": 2 });
      callout(ctx, colLayer, 150, 72, `${nPlies} CFRP Plies (D=${colDiam}mm)`, { fontSize: 11.5 });
      ctx.shape(colLayer, "line", { x1: 60, y1: 338, x2: 240, y2: 338, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(plyHandle, 60 + (nPlies / 6) * 180, 338);

      const map = EC.axes(ctx, axesLayer, { x: 292, y: 46, w: 306, h: 294 }, { x: [0, 0.024], y: [0, 90] }, { xLabel: "Axial Strain ε_c", yLabel: "Stress σ_c (MPa)" });
      // Unconfined reference
      const pts0 = [];
      for (let e = 0; e <= 0.0032; e += 0.0002) {
        const r = e / 0.002;
        const s = (fc0 * 2 * r) / (1 + r * r);
        pts0.push([map.toSvgX(e), map.toSvgY(s)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts0), fill: "none", stroke: "var(--civ-svg-muted)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });

      // Confined curve
      const ptsC = [];
      const epsEnd = Math.min(0.023, epsCu);
      for (let i = 0; i <= 40; i++) {
        const e = (i / 40) * epsEnd;
        let s;
        if (e <= 0.002) {
          const r = e / 0.002;
          s = (fc0 * 2 * r) / (1 + r * r);
        } else {
          s = lerp(fc0, fcc, (e - 0.002) / Math.max(0.001, epsEnd - 0.002));
        }
        ptsC.push([map.toSvgX(e), map.toSvgY(s)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(ptsC), fill: "none", stroke: "var(--civ-svg-violet)", "stroke-width": 3.5 });

      addReadout(ctx, [
        ["CFRP Wrap", `${nPlies} plies (f_l = ${fl.toFixed(1)} MPa)`],
        ["Peak Strength f'_cc", `${fcc.toFixed(1)} MPa (${(fcc / fc0).toFixed(2)}×)`, "var(--civ-svg-violet)"],
        ["Ultimate Strain ε_cu", `${(epsCu * 100).toFixed(2)}% (${(epsCu / 0.003).toFixed(1)}×)`, "var(--civ-svg-green)"],
      ]);
      ctx.status(nPlies === 0 ? "Brittle unconfined concrete crushes at 0.3% strain! Add CFRP plies!" : `🔄 CFRP jacket boosts column strength to ${fcc.toFixed(0)} MPa and ductility ${(epsCu / 0.003).toFixed(1)}×!`, nPlies === 0 ? "warn" : "good");
    }

    const wrapBtn = ctx.btn("Retrofit 4 Plies", () => {
      nPlies = 4;
      ctx.sfx.win();
      render();
    }, { primary: true });
    ctrlRow(ctx, [wrapBtn]);
    render();
  }

  // 7.7: Metamaterial Seismic Phononic Shield
  function mountSeismicMetamaterial(ctx) {
    const svg = ctx.svg("Seismic phononic metamaterial dispersion bandgap simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let massRatio = 0.55; // m_r / m_s (0.1 .. 1.2)
    let f0 = 4.5; // resonator tuning Hz (2.0 .. 8.0)

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const mHandle = ctx.handle(svg, 200, 338, {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "m_r",
      pulse: true,
      attrs: { "aria-label": "Drag local resonator mass ratio" },
      onDrag: {
        onMove(x) {
          massRatio = clamp(((x - 80) / 210) * 1.1 + 0.1, 0.1, 1.2);
          render();
        },
      },
    });
    const fHandle = ctx.handle(svg, 460, 338, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "f₀",
      attrs: { "aria-label": "Drag local resonator frequency f0" },
      onDrag: {
        onMove(x) {
          f0 = clamp(((x - 360) / 210) * 6.0 + 2.0, 2.0, 8.0);
          render();
        },
      },
    });

    function render() {
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      const fGapHi = f0 * Math.sqrt(1 + massRatio);
      const map = EC.axes(ctx, axesLayer, { x: 58, y: 34, w: 536, h: 256 }, { x: [0, 3.14], y: [0, 14] }, { xLabel: "Wavenumber k·a (0 → π)", yLabel: "Freq f (Hz)" });

      // Bandgap shading [f0, fGapHi]
      const yTop = map.toSvgY(fGapHi);
      const yBot = map.toSvgY(f0);
      ctx.shape(plotLayer, "rect", { x: 58, y: yTop, width: 536, height: Math.max(2, yBot - yTop), fill: "var(--civ-svg-green-soft)" });
      callout(ctx, plotLayer, 320, (yTop + yBot) / 2, `Forbidden Bandgap: ${f0.toFixed(1)} – ${fGapHi.toFixed(1)} Hz`, { fontSize: 11.5, color: "var(--civ-svg-green)" });

      // Acoustic & optical dispersion branches
      const ptsAc = [], ptsOp = [];
      const fBragg = 9.0;
      for (let i = 0; i <= 50; i++) {
        const ka = (i / 50) * Math.PI;
        const fHost2 = Math.pow(fBragg * Math.sin(ka / 2), 2);
        const f02 = f0 * f0;
        const B = fHost2 + f02 * (1 + massRatio);
        const disc = Math.sqrt(Math.max(0, B * B - 4 * fHost2 * f02));
        const fAc = Math.sqrt(Math.max(0, 0.5 * (B - disc)));
        const fOp = Math.sqrt(Math.max(0, 0.5 * (B + disc)));
        ptsAc.push([map.toSvgX(ka), map.toSvgY(fAc)]);
        ptsOp.push([map.toSvgX(ka), map.toSvgY(fOp)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(ptsAc), fill: "none", stroke: "var(--civ-svg-blue)", "stroke-width": 3.2 });
      ctx.shape(plotLayer, "path", { d: pathFromPoints(ptsOp), fill: "none", stroke: "var(--civ-svg-violet)", "stroke-width": 3.2 });

      ctx.shape(plotLayer, "line", { x1: 80, y1: 338, x2: 290, y2: 338, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(plotLayer, "line", { x1: 360, y1: 338, x2: 570, y2: 338, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      callout(ctx, plotLayer, 185, 362, `Mass Ratio m_r/m_s = ${massRatio.toFixed(2)}`, { fontSize: 11 });
      callout(ctx, plotLayer, 465, 362, `Resonator f₀ = ${f0.toFixed(1)} Hz`, { fontSize: 11 });

      moveHandle(mHandle, 80 + ((massRatio - 0.1) / 1.1) * 210, 338);
      moveHandle(fHandle, 360 + ((f0 - 2.0) / 6.0) * 210, 338);

      const widthHz = fGapHi - f0;
      addReadout(ctx, [
        ["Resonator f₀", `${f0.toFixed(1)} Hz (m_r/m_s=${massRatio.toFixed(2)})`],
        ["Bandgap Range", `${f0.toFixed(1)} – ${fGapHi.toFixed(1)} Hz`, "var(--civ-svg-green)"],
        ["Gap Width Δf", `${widthHz.toFixed(2)} Hz`],
      ]);
      ctx.status(`🛡️ Phononic metamaterial reflects seismic waves across [${f0.toFixed(1)}, ${fGapHi.toFixed(1)}] Hz!`, "good");
    }

    const tuneBtn = ctx.btn("Shield 3–5 Hz Quakes", () => {
      f0 = 3.2;
      massRatio = 1.05;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [tuneBtn]);
    render();
  }

  // 7.8: Digital-Twin Bayesian SHM Updating
  function mountDigitalTwinShm(ctx) {
    const svg = ctx.svg("Digital-twin Bayesian structural health monitoring damage localization", "0 0 640 400");
    ctx.stage.append(svg);

    let trueDamagedBay = 1; // 0..3
    let sensorNoise = 0.015; // 0.005 .. 0.045

    // Precomputed modal sensitivity matrix: damaged bay j drops [f1, f2, f3] (%)
    const sens = [
      [0.022, 0.055, 0.082], // Bay 1 (near support)
      [0.068, 0.018, 0.062], // Bay 2 (left-mid)
      [0.065, 0.048, 0.025], // Bay 3 (right-mid)
      [0.020, 0.062, 0.075], // Bay 4 (far support)
    ];

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const bayLayer = ctx.shape(svg, "g", {});
    const chartLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const noiseHandle = ctx.handle(svg, 200, 344, {
      color: "#6d28d9",
      r: 12,
      hitR: 25,
      label: "σ",
      pulse: true,
      attrs: { "aria-label": "Drag accelerometer frequency noise sigma" },
      onDrag: {
        onMove(x) {
          sensorNoise = clamp(((x - 100) / 440) * 0.045 + 0.005, 0.005, 0.05);
          render();
        },
      },
    });

    function render() {
      bayLayer.replaceChildren();
      chartLayer.replaceChildren();

      const obs = sens[trueDamagedBay];
      // Bayesian posterior P(H_j | obs) ∝ exp(-0.5 * sum((obs_m - sens_jm)^2 / sigma^2))
      const likes = sens.map((s) => {
        let d2 = 0;
        for (let m = 0; m < 3; m++) d2 += Math.pow((obs[m] - s[m]) / sensorNoise, 2);
        return Math.exp(-0.5 * d2);
      });
      const sumL = likes.reduce((a, b) => a + b, 0);
      const posts = likes.map((l) => safeDiv(l, sumL, 0.25));

      const x0 = 60, bayW = 130, yBeam = 88;
      for (let b = 0; b < 4; b++) {
        const bx = x0 + b * bayW;
        const isDmg = b === trueDamagedBay;
        const g = svgBtn(ctx, bayLayer, `Inject damage in bridge bay ${b + 1}`, () => {
          trueDamagedBay = b;
          ctx.sfx.pop();
          render();
        });
        ctx.shape(g, "rect", {
          x: bx + 4,
          y: yBeam,
          width: bayW - 8,
          height: 46,
          rx: 6,
          fill: isDmg ? "#be123c" : "#0369a1",
          stroke: "#0f172a",
          "stroke-width": 2,
        });
        ctx.shape(g, "text", { x: bx + bayW / 2, y: yBeam + 28, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#ffffff" }, isDmg ? `Bay ${b + 1} (CRACK)` : `Bay ${b + 1}`);

        // Posterior probability bar below each bay
        const pBarH = posts[b] * 124;
        ctx.shape(chartLayer, "rect", { x: bx + 26, y: 292 - pBarH, width: bayW - 52, height: pBarH, rx: 6, fill: isDmg ? "var(--civ-svg-green)" : "var(--civ-svg-violet)" });
        ctx.shape(chartLayer, "text", { x: bx + bayW / 2, y: 312, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `P=${Math.round(posts[b] * 100)}%`);
      }

      ctx.shape(chartLayer, "line", { x1: 100, y1: 344, x2: 540, y2: 344, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      callout(ctx, chartLayer, 320, 44, "Tap any bridge bay to inject stiffness loss & inspect Bayesian Posterior", { fontSize: 12 });
      moveHandle(noiseHandle, 100 + ((sensorNoise - 0.005) / 0.045) * 440, 344);

      const conf = posts[trueDamagedBay] * 100;
      addReadout(ctx, [
        ["True Damage", `Bay ${trueDamagedBay + 1} (−35% EI)`],
        ["Sensor Noise σ", `${(sensorNoise * 100).toFixed(2)}%`],
        ["Posterior Conf.", `${conf.toFixed(1)}% on Bay ${trueDamagedBay + 1}`, conf > 75 ? "var(--civ-svg-green)" : "var(--civ-svg-amber)"],
      ]);
      ctx.status(`🛰️ Digital Twin localizes crack to Bay ${trueDamagedBay + 1} with ${conf.toFixed(0)}% Bayesian confidence!`, conf > 75 ? "good" : "warn");
    }

    const lowNoiseBtn = ctx.btn("Clean Sensors (σ=0.8%)", () => {
      sensorNoise = 0.008;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [lowNoiseBtn]);
    render();
  }

  const chapters = [
    {
      id: "collapse-fragility",
      tier: "phd",
      icon: "📉",
      title: "Seismic Collapse Fragility",
      prompt: "Drag median capacity θ_cap and dispersion β_tot to compute lognormal collapse risk!",
      speech: {
        en: "Shift median structural capacity and uncertainty dispersion to meet the FEMA P695 collapse safety limit!",
        fr: "Déplace la capacité médiane et la dispersion pour respecter la limite de risque d’effondrement FEMA !",
        zh: "拖动倒塌中位能力与对数标准差离散度，计算地震易损性曲线与倒塌裕度比！",
        yue: "拖動倒塌中位能力同離散度，計出地震易損性曲線同倒塌裕度比！",
      },
      biggerIdea: {
        summary: "Performance-based earthquake engineering models collapse probability as a lognormal CDF P(C|Sa) = Φ(ln(Sa/θ)/β). Lowering modeling uncertainty β cuts collapse probability at MCE shaking dramatically!",
        formula: "P(C | Sa) = Φ(ln(Sa / θ) / β)",
        note: "FEMA P695 requires conditional collapse probability ≤ 10% at Maximum Considered Earthquake (MCE_R).",
      },
      mount: (ctx) => mountCollapseFragility(wrapCtx(ctx)),
    },
    {
      id: "topology-3d-shell",
      tier: "phd",
      icon: "🐚",
      title: "3D-Printed Concrete Shell Topology",
      prompt: "Drag shell vault rise and void cutoff V* to carve an optimal compression-only ribbed shell!",
      speech: {
        en: "Carve away unstressed concrete voxels and adjust arch rise to design a lightweight 3D-printed shell!",
        fr: "Évide le béton peu sollicité et ajuste la flèche pour optimiser une coque imprimée en 3D !",
        zh: "调节体积分数与拱矢高，用拓扑优化削减低应力区混凝土以实现轻量化3D打印壳体！",
        yue: "調較體積保留率同拱高，用拓撲優化削走低應力混凝土做輕量化3D打印殼體！",
      },
      biggerIdea: {
        summary: "Solid concrete slabs waste over half their material near the neutral axis! SIMP topology optimization keeps concrete strictly along principal compressive arch paths, cutting embodied CO₂ in half.",
        formula: "min_ρ fᵀu   s.t. Σ ρ_e v_e ≤ V*",
        note: "Robotic 3D concrete printing builds ribbed vaulted floors directly from these optimal density maps.",
      },
      mount: (ctx) => mountTopology3dShell(wrapCtx(ctx)),
    },
    {
      id: "dem-masonry-arch",
      tier: "phd",
      icon: "🧱",
      title: "DEM Granular Masonry Arch (Canvas)",
      prompt: "Drag abutment spread Δ on the live discrete-element canvas to watch voussoir hinges open!",
      speech: {
        en: "Pull the masonry arch abutment outward on the discrete-element canvas until four hinges collapse the span!",
        fr: "Écarte la culée de l’arc en maçonnerie sur le canevas discret jusqu’à l’apparition des quatre rotules !",
        zh: "在离散元画布上向外拉开拱座位移，观察砌体拱石产生四铰机构失稳过程！",
        yue: "喺離散元畫布上向外拉開拱座，睇下石拱點樣開出四個鉸鏈而倒塌！",
      },
      biggerIdea: {
        summary: "Discrete-element modeling treats dry-stone arches as rigid voussoir blocks in unilateral frictional contact. As supports spread, the thrust line touches boundaries at 4 alternating points, forming a collapse mechanism!",
        formula: "m_i ẍ_i = Σ F_contact(n, t) + m_i g",
        note: "Jacques Heyman's Safe Theorem proves an arch stands if any thrust line stays strictly inside the stone ring.",
      },
      mount: (ctx) => mountDemMasonryArch(wrapCtx(ctx)),
    },
    {
      id: "thm-permafrost-tunnel",
      tier: "phd",
      icon: "❄️",
      title: "THM Permafrost Tunneling",
      prompt: "Drag tunnel liner temperature T and overburden depth z to watch frozen strength thaw!",
      speech: {
        en: "Warm or chill the permafrost tunnel air to see how thawing pore ice shrinks rock strength and squeezes the liner!",
        fr: "Réchauffe ou refroidis l’air du tunnel pour voir la fonte du pergélisol comprimer le revêtement !",
        zh: "调节寒区隧道通风温度与埋深，体验热-水-力耦合下冻融圈扩展与围岩收敛变形！",
        yue: "調較寒區隧道氣溫同埋深，睇下熱水力耦合點樣令凍土融化擠壓襯砌！",
      },
      biggerIdea: {
        summary: "In arctic permafrost tunneling, Thermal heat conduction melts pore ice (Hydro), collapsing cohesive frozen-soil strength (Mechanical) and triggering large radial liner squeeze!",
        formula: "Coupled T (heat) − H (Darcy/ice) − M (σ'_ij)",
        note: "Active refrigeration pipes keep frozen ground intact during subway excavation in waterlogged silt.",
      },
      mount: (ctx) => mountThmPermafrost(wrapCtx(ctx)),
    },
    {
      id: "stochastic-fem-kl",
      tier: "phd",
      icon: "🎲",
      title: "Stochastic FEM & KL Fields",
      prompt: "Drag correlation length l_c and COV to sample Karhunen-Loève random modulus fields!",
      speech: {
        en: "Adjust spatial correlation length and sample random Karhunen-Loève soil stiffness fields!",
        fr: "Ajuste la longueur de corrélation spatiale pour échantillonner des champs aléatoires de Karhunen-Loève !",
        zh: "调节空间相关长度与变异系数，采样卡洛南-洛伊夫随机有限元模量场！",
        yue: "調較空間相關長度同變異系數，抽樣卡洛南-洛伊夫隨機場模量分佈！",
      },
      biggerIdea: {
        summary: "Soil and concrete stiffness vary smoothly across space! The Karhunen-Loève expansion decomposes a correlated random field into orthogonal deterministic modes φ_k(x) weighted by independent random variables ξ_k.",
        formula: "E(x,θ) = μ_E + Σ √λ_k φ_k(x) ξ_k(θ)",
        note: "Long correlation lengths decay eigenvalue λ_k rapidly, needing only 3–5 modes to capture 95% of variance.",
      },
      mount: (ctx) => mountStochasticFemKl(wrapCtx(ctx)),
    },
    {
      id: "frp-confinement",
      tier: "phd",
      icon: "🔄",
      title: "FRP Confined Concrete Plasticity",
      prompt: "Drag carbon-fiber wrap layers n_ply to boost axial peak strength f'_cc and ultimate strain!",
      speech: {
        en: "Wrap carbon-fiber layers around the concrete column to boost axial strength and prevent brittle crushing!",
        fr: "Enroule des couches de fibre de carbone autour du poteau pour tripler sa ductilité et sa résistance !",
        zh: "在混凝土柱外缠绕碳纤维布层数，利用环向约束大幅提升峰值抗压强度与极限变形能力！",
        yue: "喺混凝土柱外包碳纖維層，用環向約束大幅提升抗壓強度同延性！",
      },
      biggerIdea: {
        summary: "As concrete compresses axially, Poisson dilation pushes outward against an elastic carbon-fiber (CFRP) jacket, generating triaxial confining pressure f_l that transforms brittle crushing into hardening plasticity!",
        formula: "f'_cc / f'_c = 1 + 3.3 (f_l / f'_c)",
        note: "CFRP wraps are widely used to retrofit older bridge piers for major earthquakes in hours.",
      },
      mount: (ctx) => mountFrpConfinement(wrapCtx(ctx)),
    },
    {
      id: "seismic-metamaterial",
      tier: "phd",
      icon: "🛡️",
      title: "Seismic Phononic Metamaterial",
      prompt: "Drag resonator mass ratio & frequency f₀ to carve a surface-wave bandgap around 2–8 Hz!",
      speech: {
        en: "Tune buried mass-in-mass resonators to open a forbidden seismic frequency bandgap that shields buildings!",
        fr: "Accorde des résonateurs enfouis pour ouvrir une bande interdite bloquant les ondes sismiques !",
        zh: "调节埋地局域共振超材料质量比与自振频率，打开阻断地震表面波的声子带隙！",
        yue: "調較地底局域共振超材料質量比同頻率，打開阻隔地震波嘅帶隙！",
      },
      biggerIdea: {
        summary: "Periodic trenches filled with mass-in-mass local resonators split the soil's dispersion curve ω(k) into acoustic and optical branches, creating a forbidden frequency bandgap where waves decay exponentially!",
        formula: "ω² = ω₀² / (1 + m_r / m_s)   (bandgap attenuation)",
        note: "Heavier resonator mass ratio widens the protective frequency bandgap.",
      },
      mount: (ctx) => mountSeismicMetamaterial(wrapCtx(ctx)),
    },
    {
      id: "digital-twin-shm",
      tier: "phd",
      icon: "🛰️",
      title: "Digital-Twin Bayesian SHM",
      prompt: "Tap any bridge bay to inject stiffness loss & stream modal data into Bayesian updating!",
      speech: {
        en: "Tap a bridge bay to simulate hidden crack damage and watch the Bayesian digital twin localize it!",
        fr: "Touche une travée du pont pour simuler une fissure et voir le jumeau numérique bayésien la localiser !",
        zh: "点击任意桥梁区段模拟损伤，观察数字孪生体如何利用模态频率贝叶斯更新定位裂缝！",
        yue: "點選任意橋樑區段模擬損傷，睇下數碼孿生點樣用貝葉斯更新定位裂縫！",
      },
      biggerIdea: {
        summary: "Each bridge bay affects the 1st, 2nd, and 3rd bending frequencies differently (modal strain energy). Bayesian updating compares live accelerometer shifts against a finite-element digital twin to pinpoint damage!",
        formula: "P(θ | f_obs) ∝ P(f_obs | θ) P(θ)",
        note: "Lower sensor noise σ sharpens the posterior probability spike onto the true damaged bay.",
      },
      mount: (ctx) => mountDigitalTwinShm(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("civil", "u7-phd-resilience-frontiers", chapters);
  }
})();
