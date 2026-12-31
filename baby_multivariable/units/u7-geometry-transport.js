/* Unit 7 (PhD): Chern-Gauss-Bonnet, Liouville, De Rham, Sobolev Trace, MCF, Calibrated, Kähler & Brenier Maps (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMvKit;
  const { clamp, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, drawGrid, drawArrow, placeLabel, callout, drawSidePanel, gl4 } = K;

  // 7.1: Chern-Gauss-Bonnet Curvature Integral
  function mountChernGaussBonnetIntegral(ctx) {
    const svg = ctx.svg("Genus 0 sphere, genus 1 torus, and genus 2 surface verifying Gauss-Bonnet integral", "0 0 640 400");
    ctx.stage.append(svg);

    let genus = 1; // 0, 1, 2
    let stretch = 1.0; // deformation parameter [0.6, 1.5]

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX = 498, trackY = 292;
    const stretchHandle = ctx.handle(handleLayer, trackX + (stretch - 1.0) * 120, trackY, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "s", pulse: true,
      attrs: { "aria-label": "Stretch and deform surface geometry" },
      onDrag: {
        onMove: (mx) => {
          stretch = Math.round(clamp((mx - trackX) / 120 + 1.0, 0.65, 1.45) * 100) / 100;
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 18, 22, 348, 356, `Surface M (Genus g = ${genus})`);

      const cx = 192, cy = 200;
      const rx = 112 * stretch;
      const ry = 84 / Math.sqrt(stretch);

      // Outer body (positive K > 0 along outer rim)
      ctx.shape(drawLayer, "ellipse", {
        cx, cy, rx, ry,
        fill: "var(--mv-svg-blue-fill)", stroke: "var(--mv-svg-blue)", "stroke-width": 3,
      });

      if (genus === 1) {
        ctx.shape(drawLayer, "ellipse", {
          cx, cy, rx: rx * 0.34, ry: ry * 0.32,
          fill: "var(--mv-svg-panel)", stroke: "var(--mv-svg-coral)", "stroke-width": 3,
        });
        callout(ctx, drawLayer, cx, cy - ry * 0.56, "Outer K > 0", { stroke: "var(--mv-svg-blue)", fontSize: 11 });
        callout(ctx, drawLayer, cx, cy + 4, "Inner K < 0", { stroke: "var(--mv-svg-coral)", fontSize: 11 });
      } else if (genus === 2) {
        for (const off of [-rx * 0.42, rx * 0.42]) {
          ctx.shape(drawLayer, "ellipse", {
            cx: cx + off, cy, rx: rx * 0.22, ry: ry * 0.28,
            fill: "var(--mv-svg-panel)", stroke: "var(--mv-svg-coral)", "stroke-width": 2.8,
          });
        }
        callout(ctx, drawLayer, cx, cy - ry * 0.58, "Positive + Negative K", { stroke: "var(--mv-svg-blue)", fontSize: 11 });
      } else {
        // Sphere latitude lines
        ctx.shape(drawLayer, "ellipse", { cx, cy, rx, ry: ry * 0.32, fill: "none", stroke: "var(--mv-svg-blue)", "stroke-dasharray": "4 4", "stroke-width": 1.6 });
        callout(ctx, drawLayer, cx, cy + 4, "Everywhere K > 0", { stroke: "var(--mv-svg-blue)", fontSize: 11.5 });
      }

      const chi = 2 - 2 * genus;
      const totalK = 2 * Math.PI * chi;
      // Show split into positive curvature integral vs negative curvature integral (balancing to 2*pi*chi!)
      const posK = genus === 0 ? totalK : (genus === 1 ? 4 * Math.PI * stretch : 4 * Math.PI * stretch);
      const negK = totalK - posK;

      drawSidePanel(ctx, drawLayer, 380, 22, 242, 356, "Chern-Gauss-Bonnet Balance");
      placeLabel(ctx, drawLayer, 501, 96, `χ(M) = 2 − 2g = ${chi}`, "var(--mv-svg-ink)", "middle", 14);
      placeLabel(ctx, drawLayer, 501, 134, `∫_{K>0} K dA = +${fmt(posK, 2)}`, "var(--mv-svg-blue)", "middle", 12);
      placeLabel(ctx, drawLayer, 501, 164, `∫_{K<0} K dA = ${fmt(negK, 2)}`, "var(--mv-svg-coral)", "middle", 12);
      placeLabel(ctx, drawLayer, 501, 214, `Total ∫ K dA = ${fmt(totalK, 2)} = ${chi}·2π`, "var(--mv-svg-green)", "middle", 12.5);

      ctx.shape(drawLayer, "line", { x1: trackX - 50, y1: trackY, x2: trackX + 60, y2: trackY, stroke: "var(--mv-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      placeLabel(ctx, drawLayer, 501, 336, `Stretch = ${fmt(stretch, 2)} (∫ K dA invariant!)`, "var(--mv-svg-muted)", "middle", 11.5);

      moveHandle(stretchHandle, trackX + (stretch - 1.0) * 120, trackY);

      ctx.status(`Genus ${genus}: ∫ K dA = ${fmt(totalK, 2)} = 2π(${chi}) regardless of stretch!`, "good");
      addReadout(ctx, [
        ["Genus g", String(genus)],
        ["Euler χ = 2−2g", String(chi), "var(--mv-svg-blue)"],
        ["∫_M K dA", fmt(totalK, 3), "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["0", "🌍 Sphere (g=0)"], ["1", "🍩 Torus (g=1)"], ["2", "🥨 2-Torus (g=2)"]], "1", (v) => { genus = Number(v); render(); });
    ctx.controls.append(chips);

    render();
  }

  // 7.2: Symplectic Liouville Volume Preservation
  function mountSymplecticLiouvilleVolume(ctx) {
    const svg = ctx.svg("Phase-space blob evolving under Hamiltonian vs damped flow showing Liouville area preservation", "0 0 640 400");
    ctx.stage.append(svg);

    let flowMode = "hamiltonian"; // "hamiltonian" (area-preserving) vs "damped" (shrinking)
    let timeT = 0.8;

    const ox = 186, cy = 200, sc = 56;
    const px = (q) => ox + q * sc;
    const py = (p) => cy - p * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX = 492, trackY = 294;
    const tHandle = ctx.handle(handleLayer, trackX + (timeT - 1.5) * 45, trackY, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "t", pulse: true,
      attrs: { "aria-label": "Scrub Hamiltonian flow time t" },
      onDrag: {
        onMove: (mx) => {
          timeT = Math.round(clamp((mx - trackX) / 45 + 1.5, 0, 3.0) * 100) / 100;
          render();
        },
      },
    });

    // Evolve polygon vertices via RK2 under anharmonic oscillator H(q, p) = 0.5*p^2 + 0.5*q^2 + 0.12*q^4
    function evolveVerts(tEnd) {
      const N = 24;
      const verts = [];
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        verts.push([1.0 + 0.45 * Math.cos(a), 0.2 + 0.45 * Math.sin(a)]);
      }
      const steps = Math.max(1, Math.round(tEnd * 24));
      const dt = tEnd / steps;
      const rhs = (q, p) => [p, -(q + 0.48 * q * q * q) - (flowMode === "damped" ? 0.55 * p : 0)];
      for (let s = 0; s < steps; s++) {
        for (let i = 0; i < N; i++) {
          const [q, p] = verts[i];
          const [dq1, dp1] = rhs(q, p);
          const [dq2, dp2] = rhs(q + 0.5 * dt * dq1, p + 0.5 * dt * dp1);
          verts[i] = [q + dt * dq2, p + dt * dp2];
        }
      }
      return verts;
    }

    function polyArea(pts) {
      let sum = 0;
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        sum += x1 * y2 - x2 * y1;
      }
      return 0.5 * Math.abs(sum);
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      const initVerts = evolveVerts(0);
      const nowVerts = evolveVerts(timeT);
      const a0 = polyArea(initVerts);
      const aNow = polyArea(nowVerts);

      ctx.shape(drawLayer, "polygon", {
        points: initVerts.map(([q, p]) => `${px(q).toFixed(1)},${py(p).toFixed(1)}`).join(" "),
        fill: "var(--mv-svg-grid)", "fill-opacity": "0.35", stroke: "var(--mv-svg-muted)", "stroke-dasharray": "4 4", "stroke-width": 1.6,
      });
      ctx.shape(drawLayer, "polygon", {
        points: nowVerts.map(([q, p]) => `${px(q).toFixed(1)},${py(p).toFixed(1)}`).join(" "),
        fill: flowMode === "hamiltonian" ? "var(--mv-svg-green-fill)" : "var(--mv-svg-coral-fill)",
        stroke: flowMode === "hamiltonian" ? "var(--mv-svg-green)" : "var(--mv-svg-coral)",
        "stroke-width": 2.6,
      });

      drawSidePanel(ctx, drawLayer, 368, 36, 248, 328, "Phase-Space Area Vol(Φ_t(A))");
      const baseB = 228, maxA = 0.9;
      const h1 = clamp((a0 / maxA) * 115, 10, 115);
      const h2 = clamp((aNow / maxA) * 115, 4, 115);
      ctx.shape(drawLayer, "rect", { x: 422, y: baseB - h1, width: 48, height: h1, rx: 8, fill: "var(--mv-svg-muted)" });
      ctx.shape(drawLayer, "rect", { x: 512, y: baseB - h2, width: 48, height: h2, rx: 8, fill: flowMode === "hamiltonian" ? "var(--mv-svg-green)" : "var(--mv-svg-coral)" });
      placeLabel(ctx, drawLayer, 446, baseB + 18, "t = 0", "var(--mv-svg-muted)", "middle", 11);
      placeLabel(ctx, drawLayer, 536, baseB + 18, `t = ${fmt(timeT, 1)}`, flowMode === "hamiltonian" ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "middle", 11);
      placeLabel(ctx, drawLayer, 446, baseB - h1 - 8, fmt(a0, 3), "var(--mv-svg-muted)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 536, baseB - h2 - 8, fmt(aNow, 3), flowMode === "hamiltonian" ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "middle", 11.5);

      ctx.shape(drawLayer, "line", { x1: trackX - 68, y1: trackY, x2: trackX + 68, y2: trackY, stroke: "var(--mv-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      placeLabel(ctx, drawLayer, 492, 338, flowMode === "hamiltonian" ? "Symplectic Shear: Area Preserved!" : "Damped Flow: Volume Shrinks!", flowMode === "hamiltonian" ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "middle", 12);

      moveHandle(tHandle, trackX + (timeT - 1.5) * 45, trackY);

      ctx.status(flowMode === "hamiltonian" ? `Liouville Invariant: Area(t=${fmt(timeT, 1)}) = ${fmt(aNow, 3)}` : `Dissipative flow: Area shrunk from ${fmt(a0, 3)} to ${fmt(aNow, 3)}`, flowMode === "hamiltonian" ? "good" : "warn");
      addReadout(ctx, [
        ["Initial Area", fmt(a0, 3)],
        ["Current Area", fmt(aNow, 3), flowMode === "hamiltonian" ? "var(--mv-svg-green)" : "var(--mv-svg-coral)"],
        ["Time t", fmt(timeT, 2)],
      ]);
    }

    const chips = ctx.chipGroup([["hamiltonian", "⏳ Symplectic"], ["damped", "📉 Damped"]], flowMode, (v) => { flowMode = v; render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("⏩ Scrub t = 2.6", () => { timeT = 2.6; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Reset t = 0", () => { timeT = 0; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 7.3: De Rham Cohomology on Torus vs Sphere
  function mountDeRhamCohomologyTorusSphere(ctx) {
    const svg = ctx.svg("Closed vortex 1-form on punctured plane vs sphere showing cohomology H1", "0 0 640 400");
    ctx.stage.append(svg);

    let space = "punctured"; // "punctured" (H1 = R, loop can enclose hole) or "sphere" (H1 = 0, exact!)
    let lx = 0.42, ly = 0.35;
    const rad = 0.95;

    const ox = 186, cy = 200, sc = 56;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const loopHandle = ctx.handle(handleLayer, px(lx), py(ly), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "γ", pulse: true,
      attrs: { "aria-label": "Drag closed loop gamma" },
      onDrag: {
        onMove: (mx, my) => {
          lx = clamp((mx - ox) / sc, -1.6, 1.6);
          ly = clamp((cy - my) / sc, -1.6, 1.6);
          render();
        },
      },
    });

    function evalClosed(x, y) {
      if (space === "sphere") {
        // Exact 1-form d(0.4*x^2 - 0.3*y^2) = (0.8x, -0.6y) -> H^1 = 0 => loop integral = 0 always
        return [0.8 * x, -0.6 * y];
      }
      const r2 = Math.max(0.06, x * x + y * y);
      return [-y / r2, x / r2];
    }

    function loopPeriod() {
      if (space === "sphere") return 0;
      const d = Math.hypot(lx, ly);
      if (Math.abs(d - rad) < 0.05) return 0;
      return d < rad ? 2 * Math.PI : 0;
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      for (let ix = -1.6; ix <= 1.61; ix += 0.8) {
        for (let iy = -1.6; iy <= 1.61; iy += 0.8) {
          if (space === "punctured" && Math.hypot(ix, iy) < 0.2) continue;
          const [vx, vy] = evalClosed(ix, iy);
          const mag = Math.hypot(vx, vy);
          if (mag < 0.04) continue;
          const len = Math.min(0.45, mag * 0.28);
          drawArrow(ctx, drawLayer, px(ix), py(iy), px(ix + (vx / mag) * len), py(iy + (vy / mag) * len), "var(--mv-svg-blue)", { width: 1.9, headSize: 6.5, opacity: 0.65 });
        }
      }

      if (space === "punctured") {
        ctx.shape(drawLayer, "circle", { cx: px(0), cy: py(0), r: 10, fill: "var(--mv-svg-panel)", stroke: "var(--mv-svg-coral)", "stroke-width": 3 });
        callout(ctx, drawLayer, px(0), py(0) + 22, "Hole {0}", { stroke: "var(--mv-svg-coral)", fontSize: 11 });
      }

      const period = loopPeriod();
      ctx.shape(drawLayer, "circle", {
        cx: px(lx), cy: py(ly), r: rad * sc,
        fill: period > 0 ? "var(--mv-svg-amber-fill)" : "var(--mv-svg-green-fill)",
        stroke: period > 0 ? "var(--mv-svg-amber-stroke)" : "var(--mv-svg-green)",
        "stroke-width": 2.8,
      });

      drawSidePanel(ctx, drawLayer, 368, 42, 248, 316, "De Rham Cohomology H¹");
      placeLabel(ctx, drawLayer, 492, 114, space === "punctured" ? "H¹(ℝ²\\{0}) ≅ ℝ" : "H¹(S²) = 0", "var(--mv-svg-ink)", "middle", 15);
      placeLabel(ctx, drawLayer, 492, 158, "Exterior Deriv: dω = 0 (Closed)", "var(--mv-svg-blue)", "middle", 12);
      placeLabel(ctx, drawLayer, 492, 206, `∮_γ ω = ${fmt(period, 3)}`, period > 0 ? "var(--mv-svg-amber)" : "var(--mv-svg-green)", "middle", 16);
      placeLabel(ctx, drawLayer, 492, 256, period > 0 ? "Non-exact! γ wraps the hole" : space === "punctured" ? "Contractible loop → 0" : "Every closed form is exact!", period > 0 ? "var(--mv-svg-amber)" : "var(--mv-svg-green)", "middle", 12);
      placeLabel(ctx, drawLayer, 492, 318, "Drag γ on or off the hole!", "var(--mv-svg-muted)", "middle", 11.5);

      moveHandle(loopHandle, px(lx), py(ly));

      ctx.status(`dω = 0 · ∮_γ ω = ${fmt(period, 2)} (${period > 0 ? "Non-trivial cohomology!" : "Exact / Contractible"})`, period > 0 ? "" : "good");
      addReadout(ctx, [
        ["Space", space === "punctured" ? "ℝ² \\ {0}" : "S² (Simply Conn.)"],
        ["Closed dω", "0.00"],
        ["Loop ∮_γ ω", fmt(period, 3), period > 0 ? "var(--mv-svg-amber)" : "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["punctured", "🕳️ Punctured ℝ²\\{0}"], ["sphere", "🌍 Sphere S²"]], space, (v) => { space = v; render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("⭕ Wrap Hole", () => { lx = 0.42; ly = 0.35; ctx.sfx.chime(); render(); }, { className: "mv-btn-amber" }),
      ctx.btn("➡️ Move Off Hole", () => { lx = 1.4; ly = 0; ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 7.4: Sobolev Trace & Boundary Restriction
  function mountSobolevTraceBoundary(ctx) {
    const svg = ctx.svg("Oscillating bulk function restricted to boundary trace verifying H1 to L2 trace bound", "0 0 640 400");
    ctx.stage.append(svg);

    let freqK = 3;
    let decayA = 2.0; // u(x,y) = exp(-decayA*(1-y))*sin(k*pi*x) on [0,1]x[0,1]

    const ox = 72, oy = 336, sc = 228;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX = 492, trackY = 294;
    const alphaHandle = ctx.handle(handleLayer, trackX + (decayA - 2.5) * 32, trackY, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "α", pulse: true,
      attrs: { "aria-label": "Drag vertical decay parameter alpha" },
      onDrag: {
        onMove: (mx) => {
          decayA = Math.round(clamp((mx - trackX) / 32 + 2.5, 0.5, 4.5) * 10) / 10;
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 18, 22, 344, 356, "Bulk Ω = [0,1]² & Top Trace y = 1");

      ctx.shape(drawLayer, "rect", { x: ox, y: oy - sc, width: sc, height: sc, fill: "var(--mv-svg-grid)", "fill-opacity": "0.28", stroke: "var(--mv-svg-axis)", "stroke-width": 1.8 });

      // Interior contour slices across y
      for (const yv of [0.25, 0.5, 0.75, 1.0]) {
        const pts = [];
        const baseScreenY = oy - yv * sc;
        const amp = Math.exp(-decayA * (1 - yv)) * 22;
        for (let i = 0; i <= 48; i++) {
          const xv = i / 48;
          const val = Math.sin(freqK * Math.PI * xv);
          pts.push([ox + xv * sc, baseScreenY - amp * val]);
        }
        ctx.shape(drawLayer, "polyline", {
          points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
          fill: "none", stroke: yv === 1 ? "var(--mv-svg-coral)" : "var(--mv-svg-blue)",
          "stroke-width": yv === 1 ? 3.2 : 1.6,
        });
      }
      placeLabel(ctx, drawLayer, ox + sc / 2, 74, `Top Boundary Trace Tu(x) = sin(${freqK}πx)`, "var(--mv-svg-coral)", "middle", 11.5);

      // Exact L2 trace norm^2 = 0.5 on [0,1]
      const traceL2 = Math.sqrt(0.5);
      // Bulk L2^2 = 0.5 * (1 - e^{-2a})/(2a)
      const intY = (1 - Math.exp(-2 * decayA)) / (2 * decayA);
      const bulkL2Sq = 0.5 * intY;
      // Bulk grad^2 = ((k*pi)^2 + a^2) * 0.5 * intY
      const bulkGradSq = ((freqK * Math.PI) ** 2 + decayA * decayA) * 0.5 * intY;
      const bulkH1 = Math.sqrt(bulkL2Sq + bulkGradSq);

      drawSidePanel(ctx, drawLayer, 376, 22, 246, 356, "Sobolev Trace Inequality");
      const maxN = Math.max(8, bulkH1);
      const baseB = 228;
      const hT = clamp((traceL2 / maxN) * 120, 10, 120);
      const hH = clamp((bulkH1 / maxN) * 120, 12, 120);
      ctx.shape(drawLayer, "rect", { x: 430, y: baseB - hT, width: 48, height: hT, rx: 8, fill: "var(--mv-svg-coral)" });
      ctx.shape(drawLayer, "rect", { x: 516, y: baseB - hH, width: 48, height: hH, rx: 8, fill: "var(--mv-svg-blue)" });
      placeLabel(ctx, drawLayer, 454, baseB + 18, "‖Tu‖_L²", "var(--mv-svg-coral)", "middle", 11);
      placeLabel(ctx, drawLayer, 540, baseB + 18, "‖u‖_H¹", "var(--mv-svg-blue)", "middle", 11);
      placeLabel(ctx, drawLayer, 454, baseB - hT - 8, fmt(traceL2, 2), "var(--mv-svg-coral)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 540, baseB - hH - 8, fmt(bulkH1, 2), "var(--mv-svg-blue)", "middle", 11.5);

      ctx.shape(drawLayer, "line", { x1: trackX - 64, y1: trackY, x2: trackX + 64, y2: trackY, stroke: "var(--mv-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      placeLabel(ctx, drawLayer, 492, 338, `α = ${fmt(decayA, 1)} · k = ${freqK} · ‖Tu‖ ≤ C‖u‖_H¹`, "var(--mv-svg-green)", "middle", 11.5);

      moveHandle(alphaHandle, trackX + (decayA - 2.5) * 32, trackY);

      ctx.status(`Trace ‖Tu‖_L² = ${fmt(traceL2, 2)} ≤ ‖u‖_H¹ = ${fmt(bulkH1, 2)}`, "good");
      addReadout(ctx, [
        ["Freq k / Decay α", `k=${freqK}, α=${fmt(decayA, 1)}`],
        ["Trace ‖Tu‖_L²", fmt(traceL2, 3), "var(--mv-svg-coral)"],
        ["Bulk ‖u‖_H¹", fmt(bulkH1, 3), "var(--mv-svg-blue)"],
      ]);
    }

    const chips = ctx.chipGroup([["1", "k = 1"], ["3", "k = 3"], ["6", "k = 6"]], "3", (v) => { freqK = Number(v); render(); });
    ctx.controls.append(chips);

    render();
  }

  // 7.5: Mean Curvature Flow Shrinking
  function mountMeanCurvatureFlowShrinking(ctx) {
    const svg = ctx.svg("Non-convex star curve evolving under mean curvature flow into a round circle", "0 0 640 400");
    ctx.stage.append(svg);

    let lobes = 4;
    let flowT = 0.0;

    const ox = 186, cy = 200, sc = 76;
    const px = (x) => ox + x * sc;
    const py = (y) => cy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX = 492, trackY = 294;
    const tHandle = ctx.handle(handleLayer, trackX + (flowT - 0.5) * 120, trackY, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "t", pulse: true,
      attrs: { "aria-label": "Scrub mean curvature flow time t" },
      onDrag: {
        onMove: (mx) => {
          flowT = Math.round(clamp((mx - trackX) / 120 + 0.5, 0, 0.95) * 100) / 100;
          render();
        },
      },
    });

    function evolveCurve(tNorm) {
      const N = 64;
      let pts = [];
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const r = 1.32 + 0.42 * Math.cos(lobes * a);
        pts.push([r * Math.cos(a), r * Math.sin(a)]);
      }
      // Explicit geometric discrete curvature flow steps
      const nSteps = Math.round(tNorm * 45);
      for (let s = 0; s < nSteps; s++) {
        const next = [];
        for (let i = 0; i < N; i++) {
          const p0 = pts[(i - 1 + N) % N];
          const p1 = pts[i];
          const p2 = pts[(i + 1) % N];
          const lapX = 0.5 * (p0[0] + p2[0]) - p1[0];
          const lapY = 0.5 * (p0[1] + p2[1]) - p1[1];
          next.push([p1[0] + 0.42 * lapX, p1[1] + 0.42 * lapY]);
        }
        pts = next;
      }
      return pts;
    }

    function curveMetrics(pts) {
      let len = 0, area = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        len += Math.hypot(b[0] - a[0], b[1] - a[1]);
        area += a[0] * b[1] - b[0] * a[1];
      }
      area = 0.5 * Math.abs(area);
      const isoRatio = (4 * Math.PI * area) / Math.max(1e-6, len * len);
      return { len, area, isoRatio };
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      const initPts = evolveCurve(0);
      const nowPts = evolveCurve(flowT);
      const mNow = curveMetrics(nowPts);

      ctx.shape(drawLayer, "polygon", {
        points: initPts.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" "),
        fill: "none", stroke: "var(--mv-svg-muted)", "stroke-dasharray": "4 4", "stroke-width": 1.6,
      });
      ctx.shape(drawLayer, "polygon", {
        points: nowPts.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" "),
        fill: "var(--mv-svg-green-fill)", stroke: "var(--mv-svg-green)", "stroke-width": 3,
      });

      drawSidePanel(ctx, drawLayer, 368, 36, 248, 328, "Curve-Shortening Flow ∂_t X = −κn̂");
      const pctRound = Math.round(mNow.isoRatio * 100);
      ctx.shape(drawLayer, "rect", { x: 400, y: 120, width: 184, height: 18, rx: 9, fill: "var(--mv-svg-grid)" });
      ctx.shape(drawLayer, "rect", { x: 400, y: 120, width: (pctRound / 100) * 184, height: 18, rx: 9, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 492, 104, `Roundness 4πA/L² = ${pctRound}%`, "var(--mv-svg-green)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 492, 178, `Length L = ${fmt(mNow.len, 2)}`, "var(--mv-svg-ink)", "middle", 13);
      placeLabel(ctx, drawLayer, 492, 212, `Area A = ${fmt(mNow.area, 2)}`, "var(--mv-svg-blue)", "middle", 13);

      ctx.shape(drawLayer, "line", { x1: trackX - 60, y1: trackY, x2: trackX + 54, y2: trackY, stroke: "var(--mv-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      placeLabel(ctx, drawLayer, 492, 338, "Grayson's Thm: rounds out first!", "var(--mv-svg-muted)", "middle", 11);

      moveHandle(tHandle, trackX + (flowT - 0.5) * 120, trackY);

      ctx.status(`MCF t=${fmt(flowT, 2)}: Length L = ${fmt(mNow.len, 2)}, Roundness = ${pctRound}%`, pctRound >= 96 ? "good" : "");
      addReadout(ctx, [
        ["Flow Time t", fmt(flowT, 2)],
        ["Perimeter L", fmt(mNow.len, 2), "var(--mv-svg-blue)"],
        ["Roundness", `${pctRound}%`, "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["3", "☘️ 3-Lobe"], ["4", "🌸 4-Lobe"], ["5", "⭐ 5-Lobe"]], "4", (v) => { lobes = Number(v); render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("⭕ Evolve to Round", () => { flowT = 0.88; ctx.sfx.win(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Reset t = 0", () => { flowT = 0; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 7.6: Calibrated Geometries & Minimal Cones
  function mountCalibratedGeometriesCones(ctx) {
    const svg = ctx.svg("Calibrated flat plane vs curved competitor graph proving volume minimality", "0 0 640 400");
    ctx.stage.append(svg);

    let bulge = 0.9;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const midX = 192, baseY = 230, halfW = 128;
    const bHandle = ctx.handle(handleLayer, midX, baseY - bulge * 85, {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "Σ'", pulse: true,
      attrs: { "aria-label": "Deform comparison surface Sigma prime" },
      onDrag: {
        onMove: (_mx, my) => {
          bulge = Math.round(clamp((baseY - my) / 85, -1.2, 1.2) * 100) / 100;
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 18, 22, 348, 356, "Calibrated Plane Σ vs Competitor Σ'");

      // Calibrating 1-form / 2-form field arrows pointing vertically upward (φ = dx)
      for (const gx of [84, 138, 192, 246, 300]) {
        drawArrow(ctx, drawLayer, gx, 326, gx, 74, "var(--mv-svg-blue)", { width: 1.8, headSize: 7, opacity: 0.35 });
      }

      // Calibrated minimal surface Σ (flat horizontal segment from x=-1 to +1)
      ctx.shape(drawLayer, "line", { x1: midX - halfW, y1: baseY, x2: midX + halfW, y2: baseY, stroke: "var(--mv-svg-green)", "stroke-width": 4 });
      placeLabel(ctx, drawLayer, midX, baseY + 22, "Calibrated Σ (Vol = 2.00)", "var(--mv-svg-green)", "middle", 12);

      // Competitor Σ' sharing exact same boundary endpoints
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const u = -1 + (2 * i) / 40;
        const y = bulge * (1 - u * u);
        pts.push([midX + u * halfW, baseY - y * 85]);
      }
      ctx.shape(drawLayer, "polyline", {
        points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
        fill: "none", stroke: "var(--mv-svg-coral)", "stroke-width": 3.2,
      });
      ctx.shape(drawLayer, "circle", { cx: midX - halfW, cy: baseY, r: 5.5, fill: "var(--mv-svg-ink)" });
      ctx.shape(drawLayer, "circle", { cx: midX + halfW, cy: baseY, r: 5.5, fill: "var(--mv-svg-ink)" });

      // Arc length / Volume of Σ': ∫_{-1}^1 sqrt(1 + (2*bulge*u)^2) du
      const volPrime = gl4((u) => Math.sqrt(1 + 4 * bulge * bulge * u * u), -1, 1);
      const volMin = 2.0;

      drawSidePanel(ctx, drawLayer, 380, 22, 242, 356, "Calibration Inequality");
      const baseB = 276, maxV = 3.4;
      const h1 = clamp((volMin / maxV) * 165, 10, 165);
      const h2 = clamp((volPrime / maxV) * 165, 10, 165);
      ctx.shape(drawLayer, "rect", { x: 428, y: baseB - h1, width: 48, height: h1, rx: 8, fill: "var(--mv-svg-green)" });
      ctx.shape(drawLayer, "rect", { x: 516, y: baseB - h2, width: 48, height: h2, rx: 8, fill: "var(--mv-svg-coral)" });
      placeLabel(ctx, drawLayer, 452, baseB + 18, "∫_Σ φ = Vol(Σ)", "var(--mv-svg-green)", "middle", 10.5);
      placeLabel(ctx, drawLayer, 540, baseB + 18, "Vol(Σ')", "var(--mv-svg-coral)", "middle", 11);
      placeLabel(ctx, drawLayer, 452, baseB - h1 - 8, fmt(volMin, 3), "var(--mv-svg-green)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 540, baseB - h2 - 8, fmt(volPrime, 3), "var(--mv-svg-coral)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 501, 326, `Vol(Σ) = ∫_Σ' φ ≤ Vol(Σ')`, "var(--mv-svg-ink)", "middle", 12);

      moveHandle(bHandle, midX, baseY - bulge * 85);

      const isMin = Math.abs(bulge) < 0.04;
      ctx.status(isMin ? "Exact minimum! Vol(Σ) = 2.000 = ∫ φ" : `Competitor Vol(Σ') = ${fmt(volPrime, 3)} ≥ Vol(Σ) = 2.000`, isMin ? "good" : "");
      addReadout(ctx, [
        ["Calibrated ∫ φ", "2.000", "var(--mv-svg-green)"],
        ["Competitor Vol(Σ')", fmt(volPrime, 3), "var(--mv-svg-coral)"],
        ["Excess Area", fmt(volPrime - volMin, 3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("📏 Flatten to Σ", () => { bulge = 0; ctx.sfx.win(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("〰️ Bend Σ'", () => { bulge = 0.9; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-coral" }),
    ]);

    render();
  }

  // 7.7: Kähler Forms & Wirtinger ∂, ∂̄
  function mountKahlerFormsWirtinger(ctx) {
    const svg = ctx.svg("Complex map showing angle-preserving holomorphic grid vs skewed non-holomorphic grid", "0 0 640 400");
    ctx.stage.append(svg);

    let mapKind = "holo"; // "holo": z^2/2 (∂̄f = 0) | "skew": (x + 0.5y) + i(0.6y) (∂̄f != 0)
    let zx = 1.1, zy = 0.7;

    const lOx = 160, lOy = 200, lSc = 54;
    const rOx = 472, rOy = 200, rSc = 48;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zHandle = ctx.handle(handleLayer, lOx + zx * lSc, lOy - zy * lSc, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "z", pulse: true,
      attrs: { "aria-label": "Drag complex input point z" },
      onDrag: {
        onMove: (mx, my) => {
          zx = clamp((mx - lOx) / lSc, -1.7, 1.7);
          zy = clamp((lOy - my) / lSc, -1.7, 1.7);
          render();
        },
      },
    });

    function evalMap(x, y) {
      if (mapKind === "holo") return [0.45 * (x * x - y * y), 0.9 * x * y];
      return [x + 0.65 * y, 0.75 * y];
    }

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 18, 22, 284, 356, "Domain ℂ (z = x + iy)");
      drawSidePanel(ctx, drawLayer, 318, 22, 304, 356, "Image f(ℂ) · Wirtinger ∂̄f Test");

      drawGrid(ctx, drawLayer, { ox: lOx, oy: lOy, sx: lSc, sy: lSc, xMin: -2, xMax: 2, yMin: -2, yMax: 2, showLabels: false });
      drawGrid(ctx, drawLayer, { ox: rOx, oy: rOy, sx: rSc, sy: rSc, xMin: -2, xMax: 2, yMin: -2, yMax: 2, showLabels: false });

      // Orthogonal tiny cross at z
      const h = 0.35;
      drawArrow(ctx, drawLayer, lOx + zx * lSc, lOy - zy * lSc, lOx + (zx + h) * lSc, lOy - zy * lSc, "var(--mv-svg-blue)", { width: 3 });
      drawArrow(ctx, drawLayer, lOx + zx * lSc, lOy - zy * lSc, lOx + zx * lSc, lOy - (zy + h) * lSc, "var(--mv-svg-green)", { width: 3 });

      // Mapped cross f(z + h) - f(z) and f(z + ih) - f(z)
      const [u0, v0] = evalMap(zx, zy);
      const [ux, vx] = evalMap(zx + h, zy);
      const [uy, vy] = evalMap(zx, zy + h);
      const du1 = ux - u0, dv1 = vx - v0;
      const du2 = uy - u0, dv2 = vy - v0;

      drawArrow(ctx, drawLayer, rOx + u0 * rSc, rOy - v0 * rSc, rOx + (u0 + du1) * rSc, rOy - (v0 + dv1) * rSc, "var(--mv-svg-blue)", { width: 3.5 });
      drawArrow(ctx, drawLayer, rOx + u0 * rSc, rOy - v0 * rSc, rOx + (u0 + du2) * rSc, rOy - (v0 + dv2) * rSc, "var(--mv-svg-green)", { width: 3.5 });

      const m1 = Math.hypot(du1, dv1) || 1, m2 = Math.hypot(du2, dv2) || 1;
      const cosAng = clamp((du1 * du2 + dv1 * dv2) / (m1 * m2), -1, 1);
      const angDeg = (Math.acos(cosAng) * 180) / Math.PI;
      const dbarMag = mapKind === "holo" ? 0 : 0.35;

      placeLabel(ctx, drawLayer, 470, 340, `Image Angle = ${fmt(angDeg, 1)}° · |∂̄f| = ${fmt(dbarMag, 2)}`, mapKind === "holo" ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 160, 340, `z = ${fmt(zx, 1)} + ${fmt(zy, 1)}i`, "var(--mv-svg-muted)", "middle", 11.5);

      moveHandle(zHandle, lOx + zx * lSc, lOy - zy * lSc);

      ctx.status(mapKind === "holo" ? `Holomorphic ∂̄f = 0: angles preserved at ${fmt(angDeg, 1)}°!` : `Non-holomorphic ∂̄f ≠ 0: right angle warped to ${fmt(angDeg, 1)}°!`, mapKind === "holo" ? "good" : "warn");
      addReadout(ctx, [
        ["Map Type", mapKind === "holo" ? "Holomorphic (∂̄f=0)" : "Skewed (∂̄f≠0)"],
        ["Image Angle", `${fmt(angDeg, 1)}°`, mapKind === "holo" ? "var(--mv-svg-green)" : "var(--mv-svg-coral)"],
        ["|∂̄f|", fmt(dbarMag, 2)],
      ]);
    }

    const chips = ctx.chipGroup([["holo", "✨ Holomorphic z²"], ["skew", "↗️ Non-Holo (∂̄f≠0)"]], mapKind, (v) => { mapKind = v; render(); });
    ctx.controls.append(chips);

    render();
  }

  // 7.8: Optimal Transport Brenier Gradient Maps
  function mountOptimalTransportBrenierMaps(ctx) {
    const svg = ctx.svg("Optimal transport assignment comparing uncrossed Brenier gradient rays against crossed paths", "0 0 640 400");
    ctx.stage.append(svg);

    const src1 = [-1.4, 0.9], src2 = [-1.3, -0.9];
    let dst1 = [1.3, 1.1], dst2 = [1.4, -0.8];
    let crossed = false;

    const ox = 186, cy = 200, sc = 56;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, px(dst1[0]), py(dst1[1]), {
      color: "var(--mv-svg-green)", r: 14, hitR: 26, label: "y₁", pulse: true,
      attrs: { "aria-label": "Drag target pile y1" },
      onDrag: { onMove: (mx, my) => { dst1 = [clamp((mx - ox) / sc, -2.0, 2.0), clamp((cy - my) / sc, -2.0, 2.0)]; render(); } },
    });
    const h2 = ctx.handle(handleLayer, px(dst2[0]), py(dst2[1]), {
      color: "var(--mv-svg-amber-stroke)", r: 14, hitR: 26, label: "y₂",
      attrs: { "aria-label": "Drag target pile y2" },
      onDrag: { onMove: (mx, my) => { dst2 = [clamp((mx - ox) / sc, -2.0, 2.0), clamp((cy - my) / sc, -2.0, 2.0)]; render(); } },
    });

    function dist2(a, b) {
      return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2;
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      const costStraight = dist2(src1, dst1) + dist2(src2, dst2);
      const costSwap = dist2(src1, dst2) + dist2(src2, dst1);
      const bestCost = Math.min(costStraight, costSwap);
      const useSwap = crossed ? costSwap >= costStraight : costSwap < costStraight;
      const t1 = useSwap ? dst2 : dst1;
      const t2 = useSwap ? dst1 : dst2;
      const activeCost = useSwap ? costSwap : costStraight;
      const isOptimal = Math.abs(activeCost - bestCost) < 1e-6;

      // Source piles
      ctx.shape(drawLayer, "circle", { cx: px(src1[0]), cy: py(src1[1]), r: 12, fill: "var(--mv-svg-blue-fill)", stroke: "var(--mv-svg-blue)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "circle", { cx: px(src2[0]), cy: py(src2[1]), r: 12, fill: "var(--mv-svg-blue-fill)", stroke: "var(--mv-svg-blue)", "stroke-width": 2.4 });
      placeLabel(ctx, drawLayer, px(src1[0]) - 18, py(src1[1]), "x₁", "var(--mv-svg-blue)", "end", 12);
      placeLabel(ctx, drawLayer, px(src2[0]) - 18, py(src2[1]), "x₂", "var(--mv-svg-blue)", "end", 12);

      // Transport rays
      drawArrow(ctx, drawLayer, px(src1[0]), py(src1[1]), px(t1[0]), py(t1[1]), isOptimal ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", { width: 3.8 });
      drawArrow(ctx, drawLayer, px(src2[0]), py(src2[1]), px(t2[0]), py(t2[1]), isOptimal ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", { width: 3.8 });

      drawSidePanel(ctx, drawLayer, 372, 42, 244, 316, "Wasserstein Cost W₂²");
      const maxC = Math.max(costStraight, costSwap, 16);
      const b1 = clamp((bestCost / maxC) * 160, 12, 160);
      const b2 = clamp((activeCost / maxC) * 160, 12, 160);
      const baseB = 278;
      ctx.shape(drawLayer, "rect", { x: 424, y: baseB - b1, width: 48, height: b1, rx: 8, fill: "var(--mv-svg-green)" });
      ctx.shape(drawLayer, "rect", { x: 514, y: baseB - b2, width: 48, height: b2, rx: 8, fill: isOptimal ? "var(--mv-svg-green)" : "var(--mv-svg-coral)" });
      placeLabel(ctx, drawLayer, 448, baseB + 18, "Brenier", "var(--mv-svg-green)", "middle", 11);
      placeLabel(ctx, drawLayer, 538, baseB + 18, "Chosen", isOptimal ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "middle", 11);
      placeLabel(ctx, drawLayer, 448, baseB - b1 - 8, fmt(bestCost, 2), "var(--mv-svg-green)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 538, baseB - b2 - 8, fmt(activeCost, 2), isOptimal ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 494, 330, isOptimal ? "✅ Monotone (Uncrossed Rays!)" : "⚠️ Crossed Rays Waste Energy!", isOptimal ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "middle", 11.5);

      moveHandle(h1, px(dst1[0]), py(dst1[1]));
      moveHandle(h2, px(dst2[0]), py(dst2[1]));

      ctx.status(isOptimal ? `Brenier Optimal Map! Cost W₂² = ${fmt(activeCost, 2)} (uncrossed)` : `Suboptimal crossed transport: ${fmt(activeCost, 2)} > ${fmt(bestCost, 2)}`, isOptimal ? "good" : "warn");
      addReadout(ctx, [
        ["Optimal W₂²", fmt(bestCost, 2), "var(--mv-svg-green)"],
        ["Active Cost", fmt(activeCost, 2), isOptimal ? "var(--mv-svg-green)" : "var(--mv-svg-coral)"],
        ["Monotone?", isOptimal ? "Yes (T = ∇φ)" : "Crossed"],
      ]);
    }

    const chips = ctx.chipGroup([["opt", "✅ Brenier Optimal"], ["cross", "✖️ Crossed Match"]], "opt", (v) => { crossed = v === "cross"; render(); });
    ctx.controls.append(chips);

    render();
  }

  const chapters = [
    {
      id: "chern-gauss-bonnet-integral",
      tier: "phd",
      icon: "🌍",
      title: "Chern-Gauss-Bonnet Integral",
      prompt: "Switch between Sphere, Torus, and 2-Torus while stretching the surface—watch ∫ K dA lock strictly to 2π(2 − 2g)!",
      speech: {
        en: "Switch genus and stretch the surface to see total Gaussian curvature depend only on topology!",
        fr: "Change le genre et étire la surface pour voir la courbure totale ne dépendre que de la topologie !",
        zh: "切换球面、环面和双环面并拉伸形变，验证高斯曲率总积分只取决于拓扑亏格！",
        yue: "切換球面、環面同雙環面並拉伸形變，驗證高斯曲率總積分只取決於拓撲虧格！",
      },
      biggerIdea: {
        summary: "Dent or stretch a rubber donut any way you want: wherever the outside bulges rounder (+K), the inside saddle pinches tighter (−K) so their sum stays locked at zero!",
        formula: "∫_M K dA = 2π χ(M) = 2π(2 − 2g)",
        note: "Chern-Gauss-Bonnet bridges local Riemannian geometry (Gaussian/Pfaffian curvature) with global algebraic topology (Euler characteristic).",
      },
      mount: (ctx) => mountChernGaussBonnetIntegral(wrapCtx(ctx)),
    },
    {
      id: "symplectic-liouville-volume",
      tier: "phd",
      icon: "⏳",
      title: "Symplectic Liouville Volume",
      prompt: "Scrub flow time t forward and toggle Symplectic vs Damped flow—watch the stretched phase blob preserve exact area!",
      speech: {
        en: "Scrub time along a Hamiltonian flow to verify Liouville phase-space area preservation!",
        fr: "Fais défiler le temps hamiltonien pour vérifier la conservation d'aire de Liouville !",
        zh: "滑动哈密顿流时间，对比辛流对相空间面积的严格保真与阻尼流的收缩！",
        yue: "滑動哈密頓流時間，對比辛流對相空間面積嘅嚴格保真同阻尼流嘅收縮！",
      },
      biggerIdea: {
        summary: "A nonlinear pendulum twists a circle of initial conditions into a wild stretched banana—yet its total area in (q, p) phase space never changes by even a drop!",
        formula: "div(X_H) = ∂_q(H_p) − ∂_p(H_q) = 0 ⇒ Vol(Φ_t(A)) = Vol(A)",
        note: "Symplectic flows preserve the Poincaré-Cartan 2-form ω = dq ∧ dp and its volume power ω^n.",
      },
      mount: (ctx) => mountSymplecticLiouvilleVolume(wrapCtx(ctx)),
    },
    {
      id: "de-rham-cohomology-torus-sphere",
      tier: "phd",
      icon: "🥯",
      title: "De Rham Cohomology H¹",
      prompt: "Drag loop γ around the hole in the punctured plane—even though dω = 0 everywhere, the loop integral jumps to 2π!",
      speech: {
        en: "Drag loop gamma onto and off the puncture hole to test closed versus exact 1-forms!",
        fr: "Déplace la boucle gamma autour du trou pour tester formes fermées et formes exactes !",
        zh: "把闭合回路拖过穿孔平面上的洞，看看闭形式何时无法写成全局恰当形式！",
        yue: "將閉合迴路拖過穿孔平面上嘅洞，睇下閉形式幾時無法寫成全局恰當形式！",
      },
      biggerIdea: {
        summary: "Locally the vortex wind ω = (−y dx + x dy)/r² has zero curl (dω = 0), so tiny loops give zero. Only a big loop wrapped around the missing pinhole detects the hidden topological hole!",
        formula: "H¹_{dR}(M) = ker(d : Ω¹→Ω²) / im(d : Ω⁰→Ω¹)",
        note: "Cohomology measures the global obstruction preventing closed differential forms from being globally exact.",
      },
      mount: (ctx) => mountDeRhamCohomologyTorusSphere(wrapCtx(ctx)),
    },
    {
      id: "sobolev-trace-boundary",
      tier: "phd",
      icon: "🌊",
      title: "Sobolev Trace & Boundary Map",
      prompt: "Dial boundary frequency k and decay depth α to compare boundary L² trace energy against interior H¹ energy!",
      speech: {
        en: "Adjust boundary oscillation and decay depth to explore the Sobolev trace inequality!",
        fr: "Ajuste fréquence et profondeur pour explorer l'inégalité de trace de Sobolev !",
        zh: "调节边界振荡频率和内部衰减深度，理解索伯列夫迹定理对边界限制的控制！",
        yue: "調節邊界振盪頻率同內部衰減深度，理解索伯列夫跡定理對邊界限制嘅控制！",
      },
      biggerIdea: {
        summary: "Can you pack a huge wave onto a tiny rim while keeping interior energy small? No—fast wiggles along the boundary force steep interior slopes, bounding boundary L² by bulk H¹!",
        formula: "‖Tu‖_{L²(∂Ω)} ≤ C ‖u‖_{H¹(Ω)}",
        note: "The continuous trace operator T : H¹(Ω) → H^{1/2}(∂Ω) ⊂ L²(∂Ω) makes Dirichlet boundary conditions well-posed for weak PDE solutions.",
      },
      mount: (ctx) => mountSobolevTraceBoundary(wrapCtx(ctx)),
    },
    {
      id: "mean-curvature-flow-shrinking",
      tier: "phd",
      icon: "⭕",
      title: "Mean Curvature Flow Shrinking",
      prompt: "Scrub flow time t on a bumpy star curve—watch sharp corners smooth out into a pure round circle!",
      speech: {
        en: "Scrub time along mean curvature flow to watch a bumpy star smooth into a round circle!",
        fr: "Fais évoluer l'étoile sous le flot de courbure moyenne pour la voir s'arrondir en cercle !",
        zh: "滑动平均曲率流时间，看着带尖角的星形曲线逐步光滑成标准圆周并收缩！",
        yue: "滑動平均曲率流時間，睇住帶尖角嘅星形曲線逐步光滑成標準圓周並收縮！",
      },
      biggerIdea: {
        summary: "Mean curvature flow acts like heat diffusion for shape! Outward tips pull inward fast and inward dents pop back out, smoothing any embedded curve into a round circle before it vanishes.",
        formula: "∂_t X = −κ n̂   (L²-gradient flow of perimeter)",
        note: "By Gage-Hamilton and Grayson's theorems, any simple closed plane curve shrinks smoothly to a round point without self-intersecting.",
      },
      mount: (ctx) => mountMeanCurvatureFlowShrinking(wrapCtx(ctx)),
    },
    {
      id: "calibrated-geometries-cones",
      tier: "phd",
      icon: "💎",
      title: "Calibrated Minimal Cones",
      prompt: "Bend competitor surface Σ' away from the flat calibrated plane Σ and verify Vol(Σ) ≤ Vol(Σ') strictly!",
      speech: {
        en: "Deform the competitor surface to test the calibration inequality proving minimal volume!",
        fr: "Déforme la surface concurrente pour vérifier l'inégalité de calibration !",
        zh: "弯曲对比曲面Σ'，通过标定形式不等式直接证明极小曲面的全局体积最小性！",
        yue: "彎曲對比曲面Σ'，通過標定形式不等式直接證明極小曲面嘅全局體積最小性！",
      },
      biggerIdea: {
        summary: "How do you prove a flat plane or minimal cone beats every wiggly rival sharing its boundary? Find a closed calibrating form φ ≤ vol that hits equality on Σ—then Stokes' theorem seals the proof!",
        formula: "Vol(Σ) = ∫_Σ φ = ∫_{Σ'} φ ≤ Vol(Σ')",
        note: "Harvey-Lawson calibrations certify global (homological) volume-minimizers such as special Lagrangians and complex submanifolds.",
      },
      mount: (ctx) => mountCalibratedGeometriesCones(wrapCtx(ctx)),
    },
    {
      id: "kahler-forms-wirtinger",
      tier: "phd",
      icon: "🌀",
      title: "Kähler Forms & Wirtinger ∂, ∂̄",
      prompt: "Drag point z and toggle Holomorphic vs Non-Holomorphic maps—watch ∂̄f = 0 keep every right angle intact!",
      speech: {
        en: "Compare holomorphic and non-holomorphic maps to see ∂̄f = 0 preserve angles and Kähler geometry!",
        fr: "Compare applications holomorphes et non-holomorphes pour voir ∂̄f = 0 préserver les angles !",
        zh: "拖动复平面点z对比全纯与非全纯映射，看∂̄f=0怎样保持直角与凯勒结构！",
        yue: "拖動複平面點z對比全純同非全純映射，睇∂̄f=0點樣保持直角同凱勒結構！",
      },
      biggerIdea: {
        summary: "Splitting multivariable derivatives into Wirtinger ∂ and ∂̄ separates angle-preserving complex stretching (∂f) from reflection-skewing distortion (∂̄f). When ∂̄f = 0, every infinitesimal square stays a square!",
        formula: "∂̄f = ½(∂_x f + i ∂_y f) = 0,   ω = (i/2) ∂∂̄ φ",
        note: "Kähler manifolds harmoniously fuse Riemannian metric g, symplectic form ω, and complex structure J via ω(u, v) = g(Ju, v).",
      },
      mount: (ctx) => mountKahlerFormsWirtinger(wrapCtx(ctx)),
    },
    {
      id: "optimal-transport-brenier-maps",
      tier: "phd",
      icon: "🚚",
      title: "Optimal Transport Brenier Maps",
      prompt: "Drag target piles y₁, y₂ and toggle Brenier Optimal vs Crossed—watch uncrossed gradient rays minimize total W₂² cost!",
      speech: {
        en: "Drag target piles and compare uncrossed Brenier rays against crossed transport paths!",
        fr: "Déplace les tas cibles et compare les rayons décroisés de Brenier aux trajets croisés !",
        zh: "拖动目标沙堆位置，对比不交叉的布雷尼尔最优梯度映射与交叉路径的运输代价！",
        yue: "拖動目標沙堆位置，對比唔交叉嘅布雷尼爾最優梯度映射同交叉路徑嘅運輸代價！",
      },
      biggerIdea: {
        summary: "Moving sand piles cheaply means transport arrows should never cross! Brenier's theorem proves the cheapest quadratic-cost map is always the gradient T = ∇φ of a convex potential.",
        formula: "T = ∇φ  (φ convex),   min ∫ ‖x − T(x)‖² dμ(x)",
        note: "Quadratic optimal transport links Monge-Ampère PDEs with Wasserstein geometry on probability spaces.",
      },
      mount: (ctx) => mountOptimalTransportBrenierMaps(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("multivariable", "u7-geometry-transport", chapters);
  }
})();
