/* Unit 6 (MS/PhD): Riemannian Metrics, Laplace-Beltrami, Hodge, Sard, Degree, Coarea, Monge-Ampère & Minimal Surfaces (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMvKit;
  const { clamp, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, drawGrid, drawArrow, placeLabel, drawSidePanel, isoProj, marchingContours, gl4, gl4_2d } = K;

  // 6.1: Riemannian Metric Tensor ds² = g_ij dx^i dx^j
  function mountRiemannianMetricTensor(ctx) {
    const svg = ctx.svg("Riemannian metric chart comparing Euclidean coordinate distance and metric length", "0 0 640 400");
    ctx.stage.append(svg);

    let metricId = "poincare"; // "euclid", "sphere", "poincare"
    let A = [-1.4, 0.8];
    let B = [1.4, 1.4];

    const ox = 186, cy = 276, sc = 54;
    const px = (x) => ox + x * sc;
    const py = (y) => cy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hA = ctx.handle(handleLayer, px(A[0]), py(A[1]), {
      color: "var(--mv-svg-blue)", r: 13, hitR: 26, label: "A", pulse: true,
      attrs: { "aria-label": "Drag point A on metric chart" },
      onDrag: {
        onMove: (mx, my) => {
          A = [clamp((mx - ox) / sc, -2.2, 2.2), clamp((cy - my) / sc, 0.35, 3.6)];
          render();
        },
      },
    });
    const hB = ctx.handle(handleLayer, px(B[0]), py(B[1]), {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "B",
      attrs: { "aria-label": "Drag point B on metric chart" },
      onDrag: {
        onMove: (mx, my) => {
          B = [clamp((mx - ox) / sc, -2.2, 2.2), clamp((cy - my) / sc, 0.35, 3.6)];
          render();
        },
      },
    });

    function geodesicPoints() {
      const pts = [];
      if (metricId === "poincare" && Math.abs(B[0] - A[0]) > 0.05) {
        // Semicircle orthogonal to y=0 passing through A and B
        const xc = (B[0] * B[0] + B[1] * B[1] - (A[0] * A[0] + A[1] * A[1])) / (2 * (B[0] - A[0]));
        const R = Math.hypot(A[0] - xc, A[1]);
        const tA = Math.atan2(A[1], A[0] - xc);
        const tB = Math.atan2(B[1], B[0] - xc);
        for (let i = 0; i <= 28; i++) {
          const th = tA + (i / 28) * (tB - tA);
          pts.push([xc + R * Math.cos(th), Math.max(0.15, R * Math.sin(th))]);
        }
        return pts;
      }
      for (let i = 0; i <= 28; i++) {
        const t = i / 28;
        pts.push([A[0] + t * (B[0] - A[0]), A[1] + t * (B[1] - A[1])]);
      }
      return pts;
    }

    function metricLength(pts) {
      let sum = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const x0 = pts[i][0], y0 = pts[i][1];
        const x1 = pts[i + 1][0], y1 = pts[i + 1][1];
        const xm = 0.5 * (x0 + x1), ym = 0.5 * (y0 + y1);
        const dx = x1 - x0, dy = y1 - y0;
        let ds2 = dx * dx + dy * dy;
        if (metricId === "sphere") {
          const c = Math.cos(clamp(ym * 0.45, -1.3, 1.3));
          ds2 = c * c * dx * dx + dy * dy;
        } else if (metricId === "poincare") {
          const yy = Math.max(0.15, ym);
          ds2 = (dx * dx + dy * dy) / (yy * yy);
        }
        sum += Math.sqrt(Math.max(0, ds2));
      }
      return sum;
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: 0, yMax: 4 });

      // Draw geodesic metric circles / distortion indicator
      for (const yy of [0.6, 1.2, 2.0, 3.0]) {
        const rVis = metricId === "poincare" ? 0.25 * yy : metricId === "sphere" ? 0.25 / Math.max(0.3, Math.cos(clamp(yy * 0.45, -1.3, 1.3))) : 0.25;
        ctx.shape(drawLayer, "ellipse", {
          cx: px(0), cy: py(yy), rx: clamp(rVis * sc, 4, 34), ry: clamp((metricId === "poincare" ? 0.25 * yy : 0.25) * sc, 4, 34),
          fill: "var(--mv-svg-blue-fill)", stroke: "var(--mv-svg-blue)", "stroke-width": 1.2, "stroke-opacity": "0.6",
        });
      }

      // Straight coordinate line
      ctx.shape(drawLayer, "line", { x1: px(A[0]), y1: py(A[1]), x2: px(B[0]), y2: py(B[1]), stroke: "var(--mv-svg-muted)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      const gPts = geodesicPoints();
      ctx.shape(drawLayer, "polyline", {
        points: gPts.map((p) => `${px(p[0]).toFixed(1)},${py(p[1]).toFixed(1)}`).join(" "),
        fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 3.5,
      });

      const coordDist = Math.hypot(B[0] - A[0], B[1] - A[1]);
      const straightMetricLen = metricLength(Array.from({ length: 29 }, (_, i) => [A[0] + (i / 28) * (B[0] - A[0]), A[1] + (i / 28) * (B[1] - A[1])]));
      const geoLen = metricLength(gPts);

      drawSidePanel(ctx, drawLayer, 372, 42, 244, 316, "Metric Length Comparison");
      const maxL = Math.max(4, coordDist, straightMetricLen, geoLen);
      const baseB = 278;
      const h1 = clamp((coordDist / maxL) * 155, 10, 155);
      const h2 = clamp((geoLen / maxL) * 155, 10, 155);
      ctx.shape(drawLayer, "rect", { x: 424, y: baseB - h1, width: 48, height: h1, rx: 8, fill: "var(--mv-svg-muted)" });
      ctx.shape(drawLayer, "rect", { x: 514, y: baseB - h2, width: 48, height: h2, rx: 8, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 448, baseB + 18, "Coord |Δx|", "var(--mv-svg-muted)", "middle", 11);
      placeLabel(ctx, drawLayer, 538, baseB + 18, "Metric L_g", "var(--mv-svg-green)", "middle", 11);
      placeLabel(ctx, drawLayer, 448, baseB - h1 - 8, fmt(coordDist, 2), "var(--mv-svg-muted)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 538, baseB - h2 - 8, fmt(geoLen, 2), "var(--mv-svg-green)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 494, 330, metricId === "poincare" ? "ds² = (dx²+dy²)/y² (arcs bend up!)" : metricId === "sphere" ? "ds² = cos²(0.45y)dx² + dy²" : "ds² = dx² + dy² (flat)", "var(--mv-svg-ink)", "middle", 11);

      moveHandle(hA, px(A[0]), py(A[1]));
      moveHandle(hB, px(B[0]), py(B[1]));

      ctx.status(`Metric length L_g = ${fmt(geoLen, 2)} (Coord = ${fmt(coordDist, 2)}, Straight = ${fmt(straightMetricLen, 2)})`);
      addReadout(ctx, [
        ["Metric", metricId === "poincare" ? "Poincaré y⁻² I" : metricId === "sphere" ? "Sphere Chart" : "Euclidean I"],
        ["Coord |B−A|", fmt(coordDist, 2)],
        ["Geodesic L_g", fmt(geoLen, 2), "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["poincare", "🌙 Poincaré"], ["sphere", "🌍 Sphere"], ["euclid", "📏 Flat"]], metricId, (v) => { metricId = v; render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [ctx.btn("↺ Reset Points", () => { A = [-1.4, 0.8]; B = [1.4, 1.4]; ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" })]);

    render();
  }

  // 6.2: Laplace-Beltrami on Curved Surfaces
  function mountLaplaceBeltramiSurfaces(ctx) {
    const svg = ctx.svg("Spherical harmonic eigenfunctions of the Laplace-Beltrami operator on S2", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "21"; // "10", "20", "21", "32"
    let phiRot = 0.5;
    let time = 0;
    let playing = true;
    let animId = null;

    const ox = 192, cy = 200, R = 122;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rotHandle = ctx.handle(handleLayer, ox + R * Math.cos(phiRot), cy, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "φ", pulse: true,
      attrs: { "aria-label": "Rotate spherical harmonic phase" },
      onDrag: {
        onMove: (mx) => {
          phiRot = clamp((mx - ox) / R, -1.5, 1.5);
          render();
        },
      },
    });

    function evalY(theta, phi) {
      const c = Math.cos(theta), s = Math.sin(theta);
      if (mode === "10") return { val: c, l: 1, m: 0 };
      if (mode === "20") return { val: 0.5 * (3 * c * c - 1), l: 2, m: 0 };
      if (mode === "21") return { val: 1.8 * s * c * Math.cos(phi - phiRot), l: 2, m: 1 };
      return { val: 2.2 * s * s * c * Math.cos(2 * (phi - phiRot)), l: 3, m: 2 };
    }

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 18, 22, 348, 356, "Eigenmodes Δ_g Y_l^m = −l(l+1) Y_l^m");
      ctx.shape(drawLayer, "circle", { cx: ox, cy, r: R, fill: "var(--mv-svg-grid)", "fill-opacity": "0.28", stroke: "var(--mv-svg-axis)", "stroke-width": 2 });

      const amp = Math.cos(time * 2.4);
      let lNow = 1, mNow = 0;

      // Render latitude/longitude patches colored by sign (+ green / - coral)
      const nTh = 10, nPh = 16;
      for (let i = 0; i < nTh; i++) {
        const th = ((i + 0.5) / nTh) * Math.PI;
        for (let j = 0; j < nPh; j++) {
          const ph = -Math.PI * 0.5 + ((j + 0.5) / nPh) * Math.PI;
          const x3 = Math.sin(th) * Math.sin(ph);
          const y3 = Math.cos(th);
          const { val, l, m } = evalY(th, ph);
          lNow = l; mNow = m;
          const v = val * amp;
          const sx = ox + x3 * R * 0.94;
          const sy = cy - y3 * R * 0.94;
          const rad = clamp(Math.abs(v) * 11, 2, 11);
          ctx.shape(drawLayer, "circle", {
            cx: sx.toFixed(1), cy: sy.toFixed(1), r: rad.toFixed(1),
            fill: v >= 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)",
            "fill-opacity": String(clamp(0.25 + Math.abs(v) * 0.55, 0.25, 0.85)),
          });
        }
      }

      const eig = -lNow * (lNow + 1);
      drawSidePanel(ctx, drawLayer, 380, 22, 242, 356, "Spherical Spectrum");
      placeLabel(ctx, drawLayer, 501, 114, `Mode Y_${lNow}^${mNow}`, "var(--mv-svg-ink)", "middle", 16);
      placeLabel(ctx, drawLayer, 501, 158, `Eigenvalue λ = ${eig}`, "var(--mv-svg-coral)", "middle", 14);
      placeLabel(ctx, drawLayer, 501, 200, `Nodal count l = ${lNow}`, "var(--mv-svg-green)", "middle", 13);
      placeLabel(ctx, drawLayer, 501, 250, "Green = + lobe · Coral = − lobe", "var(--mv-svg-muted)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 501, 294, "Drag φ left/right to rotate!", "var(--mv-svg-blue)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 501, 336, `Phase φ₀ = ${fmt(phiRot, 2)} rad`, "var(--mv-svg-ink)", "middle", 12);

      moveHandle(rotHandle, ox + R * clamp(phiRot / 1.5, -0.95, 0.95), cy);

      ctx.status(`Δ_g Y_${lNow}^${mNow} = ${eig} Y_${lNow}^${mNow}`);
      addReadout(ctx, [
        ["Harmonic", `Y_${lNow}^${mNow}`],
        ["Eigenvalue −l(l+1)", String(eig), "var(--mv-svg-coral)"],
        ["Phase φ₀", fmt(phiRot, 2)],
      ]);
    }

    function tick() {
      if (!playing) { animId = null; return; }
      time += 0.03;
      render();
      animId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { if (animId) cancelAnimationFrame(animId); });

    const chips = ctx.chipGroup([["10", "l=1, m=0"], ["20", "l=2, m=0"], ["21", "l=2, m=1"], ["32", "l=3, m=2"]], mode, (v) => { mode = v; render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("⏯️ Play / Pause", () => { playing = !playing; if (playing && !animId) animId = requestAnimationFrame(tick); ctx.sfx.pop(); }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Snap Peak", () => { playing = false; time = 0; ctx.sfx.chime(); render(); }, { className: "mv-btn-sky" }),
    ]);

    render();
    animId = requestAnimationFrame(tick);
  }

  // 6.3: Hodge Decomposition on Torus
  function mountHodgeDecompositionForms(ctx) {
    const svg = ctx.svg("Hodge decomposition on periodic flat torus separating exact, coexact, and harmonic 1-forms", "0 0 640 400");
    ctx.stage.append(svg);

    let comp = "all"; // "all", "exact", "coexact", "harmonic"
    let h1 = 0.8;
    let h2 = 0.4;

    const ox = 186, cy = 200, sc = 56;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pOx = 492, pOy = 210, pSc = 48;
    const harmHandle = ctx.handle(handleLayer, pOx + h1 * pSc, pOy - h2 * pSc, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "h", pulse: true,
      attrs: { "aria-label": "Drag harmonic cohomology vector (h1, h2)" },
      onDrag: {
        onMove: (mx, my) => {
          h1 = Math.round(clamp((mx - pOx) / pSc, -1.4, 1.4) * 10) / 10;
          h2 = Math.round(clamp((pOy - my) / pSc, -1.4, 1.4) * 10) / 10;
          render();
        },
      },
    });

    function evalForm(x, y) {
      // Exact d(cos(x)*cos(y)): (-sin x cos y, -cos x sin y)
      const ex = [-0.65 * Math.sin(x * 1.3) * Math.cos(y * 1.3), -0.65 * Math.cos(x * 1.3) * Math.sin(y * 1.3)];
      // Coexact *d(sin x sin y): (cos x sin y, -sin x cos y)
      const co = [0.65 * Math.sin(x * 1.3) * Math.cos(y * 1.3), -0.65 * Math.cos(x * 1.3) * Math.sin(y * 1.3)];
      const ha = [h1, h2];
      if (comp === "exact") return ex;
      if (comp === "coexact") return co;
      if (comp === "harmonic") return ha;
      return [ex[0] + co[0] + ha[0], ex[1] + co[1] + ha[1]];
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      // Torus fundamental domain square
      ctx.shape(drawLayer, "rect", { x: px(-2), y: py(2), width: 4 * sc, height: 4 * sc, fill: "var(--mv-svg-green-fill)", "fill-opacity": "0.18", stroke: "var(--mv-svg-green)", "stroke-width": 2 });

      for (let ix = -1.6; ix <= 1.61; ix += 0.8) {
        for (let iy = -1.6; iy <= 1.61; iy += 0.8) {
          const [vx, vy] = evalForm(ix, iy);
          const mag = Math.hypot(vx, vy);
          if (mag < 0.04) continue;
          const len = Math.min(0.6, mag * 0.36);
          const col = comp === "exact" ? "var(--mv-svg-blue)" : comp === "coexact" ? "var(--mv-svg-amber-stroke)" : comp === "harmonic" ? "var(--mv-svg-coral)" : "var(--mv-svg-green)";
          drawArrow(ctx, drawLayer, px(ix), py(iy), px(ix + (vx / mag) * len), py(iy + (vy / mag) * len), col, { width: 2.2, headSize: 7 });
        }
      }

      // Period integrals around the two non-contractible torus cycles (x-cycle, y-cycle)
      const pX = comp === "harmonic" || comp === "all" ? 4 * h1 : 0;
      const pY = comp === "harmonic" || comp === "all" ? 4 * h2 : 0;

      drawSidePanel(ctx, drawLayer, 372, 36, 244, 328, "Harmonic Mode h = h₁dx + h₂dy");
      drawGrid(ctx, drawLayer, { ox: pOx, oy: pOy, sx: pSc, sy: pSc, xMin: -1.5, xMax: 1.5, yMin: -1.5, yMax: 1.5, showLabels: false });
      drawArrow(ctx, drawLayer, pOx, pOy, pOx + h1 * pSc, pOy - h2 * pSc, "var(--mv-svg-coral)", { width: 3.5 });
      placeLabel(ctx, drawLayer, pOx, 328, `Cycle Periods: (${fmt(pX, 2)}, ${fmt(pY, 2)})`, "var(--mv-svg-ink)", "middle", 12);
      placeLabel(ctx, drawLayer, pOx, 350, "dα & δβ have 0 cycle periods!", "var(--mv-svg-muted)", "middle", 11);

      moveHandle(harmHandle, pOx + h1 * pSc, pOy - h2 * pSc);
      ctx.status(`Hodge [${comp}]: Torus periods = (${fmt(pX, 2)}, ${fmt(pY, 2)})`);
      addReadout(ctx, [
        ["Component", comp === "all" ? "dα + δβ + h" : comp],
        ["Harmonic h", `(${fmt(h1, 1)}, ${fmt(h2, 1)})`, "var(--mv-svg-coral)"],
        ["Period ∫_γ ω", `(${fmt(pX, 2)}, ${fmt(pY, 2)})`, "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["all", "🔀 All"], ["exact", "dα"], ["coexact", "δβ"], ["harmonic", "💎 Harmonic h"]], comp, (v) => { comp = v; render(); });
    ctx.controls.append(chips);

    render();
  }

  // 6.4: Sard's Theorem & Regular Values
  function mountSardsTheoremRegularValues(ctx) {
    const svg = ctx.svg("Level sets f(x,y)=c showing smooth 1-manifolds at regular values vs pinched critical crossings", "0 0 640 400");
    ctx.stage.append(svg);

    let levelC = 1.1;
    // Double-well + saddle potential f(x,y) = (x^2 - 1)^2 + y^2
    // Critical values: f = 0 (two minima at (+-1, 0)) and f = 1 (saddle figure-eight at (0, 0))!
    const fSard = (x, y) => Math.pow(x * x - 1, 2) + y * y;

    const ox = 186, cy = 200, sc = 64;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX = 492, trackY = 270;
    const cHandle = ctx.handle(handleLayer, trackX + (levelC - 1.25) * 70, trackY, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "c", pulse: true,
      attrs: { "aria-label": "Drag level set value c" },
      onDrag: {
        onMove: (mx) => {
          levelC = Math.round(clamp((mx - trackX) / 70 + 1.25, 0.05, 2.5) * 100) / 100;
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      marchingContours(ctx, drawLayer, fSard, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.0, xMax: 2.0, yMin: -2.0, yMax: 2.0,
        levels: [0.25, 0.65, 1.0, 1.5, 2.2], N: 34,
      });
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      const isCrit = Math.abs(levelC - 1.0) < 0.06 || levelC < 0.08;
      marchingContours(ctx, drawLayer, fSard, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.0, xMax: 2.0, yMin: -2.0, yMax: 2.0,
        levels: [levelC], colors: [isCrit ? "var(--mv-svg-coral)" : "var(--mv-svg-green)"], N: 42, strokeWidth: 3.2,
      });

      // Critical points
      for (const [cx0, cy0] of [[-1, 0], [0, 0], [1, 0]]) {
        ctx.shape(drawLayer, "circle", { cx: px(cx0), cy: py(cy0), r: 5, fill: "var(--mv-svg-amber-stroke)" });
      }

      drawSidePanel(ctx, drawLayer, 368, 42, 248, 316, "Regular vs Critical Values");
      placeLabel(ctx, drawLayer, 492, 112, `Level c = ${fmt(levelC, 2)}`, "var(--mv-svg-ink)", "middle", 15);
      placeLabel(ctx, drawLayer, 492, 158, isCrit ? "⚠️ Critical (Pinched!)" : "✅ Regular (Smooth 1-Manifold)", isCrit ? "var(--mv-svg-coral)" : "var(--mv-svg-green)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 492, 202, "Critical values = {0, 1} (measure 0)", "var(--mv-svg-muted)", "middle", 11.5);

      ctx.shape(drawLayer, "line", { x1: trackX - 84, y1: trackY, x2: trackX + 88, y2: trackY, stroke: "var(--mv-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      placeLabel(ctx, drawLayer, 492, 326, "Almost every c is regular!", "var(--mv-svg-blue)", "middle", 12);

      moveHandle(cHandle, trackX + (levelC - 1.25) * 70, trackY);

      ctx.status(isCrit ? `Critical value c ≈ ${fmt(levelC, 2)}: level set self-intersects!` : `Regular value c = ${fmt(levelC, 2)}: smooth 1D curve(s)!`, isCrit ? "warn" : "good");
      addReadout(ctx, [
        ["Level c", fmt(levelC, 2), isCrit ? "var(--mv-svg-coral)" : "var(--mv-svg-green)"],
        ["Topology", levelC < 1 ? "2 Loops" : Math.abs(levelC - 1) < 0.06 ? "Figure-8 (Singular)" : "1 Big Loop"],
        ["Measure of Crit", "0 (Sard's Thm)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("♾️ Figure-8 (c=1.0)", () => { levelC = 1.0; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-coral" }),
      ctx.btn("⭕⭕ Twin Loops (0.5)", () => { levelC = 0.5; ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("⭕ Outer Loop (1.6)", () => { levelC = 1.6; ctx.sfx.chime(); render(); }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 6.5: Degree Theory & Brouwer Fixed-Point Winding
  function mountDegreeBrouwerWinding(ctx) {
    const svg = ctx.svg("Loop winding number computing topological degree and Brouwer fixed-point existence", "0 0 640 400");
    ctx.stage.append(svg);

    let cx0 = 0.0, cy0 = 0.0, rad = 1.2;
    let mapId = "zero"; // "zero": (x,y), "double": (x^2-y^2, 2xy), "saddle": (x,-y)

    const ox = 180, cy = 200, sc = 54;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const evalF = (x, y) => {
      if (mapId === "double") return [x * x - y * y, 2 * x * y];
      if (mapId === "saddle") return [x, -y];
      return [x, y];
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const loopHandle = ctx.handle(handleLayer, px(cx0), py(cy0), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "Ω", pulse: true,
      attrs: { "aria-label": "Drag loop center across zero" },
      onDrag: {
        onMove: (mx, my) => {
          cx0 = clamp((mx - ox) / sc, -1.6, 1.6);
          cy0 = clamp((cy - my) / sc, -1.6, 1.6);
          render();
        },
      },
    });

    function computeDegree() {
      const N = 72;
      let dTheta = 0;
      let prev = null;
      const imgPts = [];
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2;
        const [fx, fy] = evalF(cx0 + rad * Math.cos(a), cy0 + rad * Math.sin(a));
        imgPts.push([fx, fy]);
        const ang = Math.atan2(fy, fx);
        if (prev !== null) {
          let diff = ang - prev;
          while (diff > Math.PI) diff -= 2 * Math.PI;
          while (diff < -Math.PI) diff += 2 * Math.PI;
          dTheta += diff;
        }
        prev = ang;
      }
      return { deg: Math.round(dTheta / (2 * Math.PI)), imgPts };
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      for (let ix = -1.6; ix <= 1.61; ix += 0.8) {
        for (let iy = -1.6; iy <= 1.61; iy += 0.8) {
          const [vx, vy] = evalF(ix, iy);
          const mag = Math.hypot(vx, vy);
          if (mag < 0.04) continue;
          const len = Math.min(0.45, mag * 0.28);
          drawArrow(ctx, drawLayer, px(ix), py(iy), px(ix + (vx / mag) * len), py(iy + (vy / mag) * len), "var(--mv-svg-blue)", { width: 1.8, headSize: 6.5, opacity: 0.6 });
        }
      }

      ctx.shape(drawLayer, "circle", { cx: px(cx0), cy: py(cy0), r: rad * sc, fill: "var(--mv-svg-green-fill)", stroke: "var(--mv-svg-green)", "stroke-width": 2.6 });
      ctx.shape(drawLayer, "circle", { cx: px(0), cy: py(0), r: 6, fill: "var(--mv-svg-amber-stroke)" });

      const { deg, imgPts } = computeDegree();

      // Right panel: image loop f(∂Ω) around origin 0
      drawSidePanel(ctx, drawLayer, 368, 36, 248, 328, "Image Loop f(∂Ω) Around 0");
      const iOx = 492, iOy = 190, iSc = 28;
      drawGrid(ctx, drawLayer, { ox: iOx, oy: iOy, sx: iSc, sy: iSc, xMin: -3, xMax: 3, yMin: -3, yMax: 3, showLabels: false });
      ctx.shape(drawLayer, "polyline", {
        points: imgPts.map(([fx, fy]) => `${clamp(iOx + fx * iSc, 382, 602).toFixed(1)},${clamp(iOy - fy * iSc, 78, 300).toFixed(1)}`).join(" "),
        fill: "none", stroke: deg !== 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "stroke-width": 2.8,
      });
      ctx.shape(drawLayer, "circle", { cx: iOx, cy: iOy, r: 5, fill: "var(--mv-svg-amber-stroke)" });
      placeLabel(ctx, drawLayer, iOx, 326, `Degree = ${deg} (${deg !== 0 ? "Zero inside Ω!" : "0 outside Ω"})`, deg !== 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "middle", 12);

      moveHandle(loopHandle, px(cx0), py(cy0));
      ctx.status(`Winding Degree deg(f, Ω, 0) = ${deg}${deg !== 0 ? " → Root guaranteed inside!" : " → Zero outside"}`, deg !== 0 ? "good" : "");
      addReadout(ctx, [
        ["Loop Center", `(${fmt(cx0, 1)}, ${fmt(cy0, 1)})`],
        ["Radius r", fmt(rad, 1)],
        ["Degree deg(f,Ω,0)", String(deg), deg !== 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)"],
      ]);
    }

    const chips = ctx.chipGroup([["zero", "+1 Sink"], ["saddle", "−1 Saddle"], ["double", "+2 z²"]], mapId, (v) => { mapId = v; render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("🎯 Enclose Origin", () => { cx0 = 0; cy0 = 0; ctx.sfx.win(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("➡️ Shift Outside", () => { cx0 = 1.5; cy0 = 0; ctx.sfx.pop(); render(); }, { className: "mv-btn-coral" }),
    ]);

    render();
  }

  // 6.6: Coarea Formula Level-Set Integration
  function mountCoareaFormulaLevelSets(ctx) {
    const svg = ctx.svg("Coarea formula slicing domain by concentric level sets of u", "0 0 640 400");
    ctx.stage.append(svg);

    let R = 1.6;
    let a = 1.0; // u(x,y) = sqrt(x^2 + a*y^2) -> |∇u| = sqrt(x^2 + a^2 y^2)/u

    const ox = 186, cy = 200, sc = 56;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rHandle = ctx.handle(handleLayer, px(R), py(0), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "R", pulse: true,
      attrs: { "aria-label": "Drag outer level-set threshold R" },
      onDrag: {
        onMove: (mx) => {
          R = Math.round(clamp((mx - ox) / sc, 0.4, 2.2) * 10) / 10;
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      // Ellipses u(x,y) = t for t in [0, R]
      for (const f of [0.25, 0.5, 0.75, 1.0]) {
        const t = f * R;
        ctx.shape(drawLayer, "ellipse", {
          cx: ox, cy, rx: t * sc, ry: (t / Math.sqrt(a)) * sc,
          fill: f === 1 ? "var(--mv-svg-green-fill)" : "none",
          stroke: f === 1 ? "var(--mv-svg-green)" : "var(--mv-svg-blue)",
          "stroke-width": f === 1 ? 2.8 : 1.5,
        });
      }

      // Compute exact coarea equivalence:
      // For g = 1, ∫_{u <= R} |∇u| dA = ∫_0^R Length({u = t}) dt!
      // When u = sqrt(x^2 + a*y^2): {u = t} is ellipse semi-axes (t, t/sqrt(a)), perimeter = t * P_unit(a)!
      const P_unit = gl4((th) => {
        const ang = (th + 1) * Math.PI;
        return Math.sqrt(Math.sin(ang) ** 2 + (1 / a) * Math.cos(ang) ** 2);
      }, -1, 1) * Math.PI;
      const coareaSliceInt = 0.5 * R * R * P_unit;

      // Direct 2D numerical integral of |∇u| over {x^2 + a y^2 <= R^2}:
      // In polar-elliptic x = r cos th, y = (r/sqrt(a)) sin th: dx dy = (r/sqrt(a)) dr dth
      // |∇u| = sqrt(cos^2 + a sin^2)
      const direct2D = 0.5 * R * R * (gl4((th) => {
        const ang = (th + 1) * Math.PI;
        return Math.sqrt((Math.cos(ang) ** 2 + a * Math.sin(ang) ** 2) / a);
      }, -1, 1) * Math.PI);

      drawSidePanel(ctx, drawLayer, 372, 42, 244, 316, "Coarea Identity Verification");
      const maxV = 22, baseB = 278;
      const h1 = clamp((direct2D / maxV) * 165, 10, 165);
      const h2 = clamp((coareaSliceInt / maxV) * 165, 10, 165);
      ctx.shape(drawLayer, "rect", { x: 424, y: baseB - h1, width: 48, height: h1, rx: 8, fill: "var(--mv-svg-blue)" });
      ctx.shape(drawLayer, "rect", { x: 514, y: baseB - h2, width: 48, height: h2, rx: 8, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 448, baseB + 18, "∬ |∇u| dA", "var(--mv-svg-blue)", "middle", 11);
      placeLabel(ctx, drawLayer, 538, baseB + 18, "∫ L(u=t) dt", "var(--mv-svg-green)", "middle", 11);
      placeLabel(ctx, drawLayer, 448, baseB - h1 - 8, fmt(direct2D, 2), "var(--mv-svg-blue)", "middle", 12);
      placeLabel(ctx, drawLayer, 538, baseB - h2 - 8, fmt(coareaSliceInt, 2), "var(--mv-svg-green)", "middle", 12);
      placeLabel(ctx, drawLayer, 494, 330, `Exact match for any shape a = ${fmt(a, 1)}!`, "var(--mv-svg-ink)", "middle", 11.5);

      moveHandle(rHandle, px(R), py(0));
      ctx.status(`Coarea Match! ∬|∇u| = ${fmt(direct2D, 3)} = ∫ Length(u=t) dt`, "good");
      addReadout(ctx, [
        ["Radius R", fmt(R, 1)],
        ["∬ |∇u| dA", fmt(direct2D, 3), "var(--mv-svg-blue)"],
        ["∫ L(u=t) dt", fmt(coareaSliceInt, 3), "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["1.0", "⭕ Circles (a=1)"], ["2.2", "🥚 Ellipses (a=2.2)"]], "1.0", (v) => { a = Number(v); render(); });
    ctx.controls.append(chips);

    render();
  }

  // 6.7: Monge-Ampère Hessian PDE Intuition
  function mountMongeAmpereHessianPde(ctx) {
    const svg = ctx.svg("Monge-Ampere convex potential contour map with prescribed determinant f(x,y)", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 1.4, b = 1.0, c = 0.0;
    const ox = 180, cy = 200, sc = 54;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pOx = 492, pOy = 220, pSc = 48;
    const abHandle = ctx.handle(handleLayer, pOx + a * pSc, pOy - b * pSc, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "D²u", pulse: true,
      attrs: { "aria-label": "Drag Hessian diagonal curvatures a and b" },
      onDrag: {
        onMove: (mx, my) => {
          a = Math.round(clamp((mx - pOx) / pSc, 0.3, 2.2) * 10) / 10;
          b = Math.round(clamp((pOy - my) / pSc, 0.3, 2.2) * 10) / 10;
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const uFn = (x, y) => 0.5 * (a * x * x + 2 * c * x * y + b * y * y);
      const detH = a * b - c * c;
      const isConvex = detH > 0.05 && a > 0;

      marchingContours(ctx, drawLayer, uFn, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.2, xMax: 2.2, yMin: -2.2, yMax: 2.2,
        levels: [0.3, 0.8, 1.5, 2.4, 3.5], N: 30,
      });
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      drawSidePanel(ctx, drawLayer, 368, 36, 248, 328, "Hessian D²u = [a c; c b]");
      ctx.shape(drawLayer, "line", { x1: pOx - 18, y1: pOy, x2: pOx + 115, y2: pOy, stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: pOx, y1: pOy + 18, x2: pOx, y2: pOy - 115, stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });
      placeLabel(ctx, drawLayer, 492, 92, `det(D²u) = ${fmt(detH, 2)}`, isConvex ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "middle", 14);
      placeLabel(ctx, drawLayer, 492, 286, isConvex ? "✅ Strictly Convex (Elliptic PDE)" : "⚠️ Degenerate / Non-Convex!", isConvex ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "middle", 12);
      placeLabel(ctx, drawLayer, 492, 326, `a = ${fmt(a, 1)} · b = ${fmt(b, 1)} · c = ${fmt(c, 1)}`, "var(--mv-svg-muted)", "middle", 11.5);

      moveHandle(abHandle, pOx + a * pSc, pOy - b * pSc);

      ctx.status(`Monge-Ampère det(D²u) = ${fmt(detH, 2)} (${isConvex ? "Elliptic convex" : "Non-elliptic"})`, isConvex ? "good" : "warn");
      addReadout(ctx, [
        ["Curvatures (a,b)", `(${fmt(a, 1)}, ${fmt(b, 1)})`],
        ["Cross c", fmt(c, 1)],
        ["det(D²u)", fmt(detH, 2), isConvex ? "var(--mv-svg-green)" : "var(--mv-svg-coral)"],
      ]);
    }

    const chips = ctx.chipGroup([["0", "Shear c=0"], ["0.4", "Shear c=0.4"], ["0.9", "Shear c=0.9"]], "0", (v) => { c = Number(v); render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [ctx.btn("⚖️ Unit det=1 (1,1)", () => { a = 1.0; b = 1.0; c = 0; chips.setValue("0"); ctx.sfx.chime(); render(); }, { className: "mv-btn-mint" })]);

    render();
  }

  // 6.8: Variational Minimal-Surface Plateau Soap Film
  function mountMinimalSurfacePlateauSoap(ctx) {
    const svg = ctx.svg("3D saddle wire frame relaxing a soap film mesh toward zero mean curvature", "0 0 640 400");
    ctx.stage.append(svg);

    let rimTwist = 1.1;
    let bulge = 1.2; // non-minimal center bulge -> relaxes to 0!

    const ox = 195, oy = 216;
    const proj = (x, y, z) => isoProj(x, y, z, ox, oy, 54, 48);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const twistHandle = ctx.handle(handleLayer, proj(1.6, 0, rimTwist)[0], proj(1.6, 0, rimTwist)[1], {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "W", pulse: true,
      attrs: { "aria-label": "Drag wire saddle height" },
      onDrag: {
        onMove: (_mx, my) => {
          const base = proj(1.6, 0, 0)[1];
          rimTwist = Math.round(clamp((base - my) / 48, 0.2, 1.6) * 10) / 10;
          render();
        },
      },
    });

    function surfZ(x, y) {
      const r2 = x * x + y * y;
      const saddle = (rimTwist / (1.6 * 1.6)) * (x * x - y * y);
      const bump = bulge * Math.max(0, 1 - r2 / (1.6 * 1.6));
      return saddle + bump;
    }

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 18, 22, 354, 356, "3D Plateau Soap Film Mesh");

      // Polar disk mesh inside radius 1.6
      const R = 1.6;
      for (let i = 1; i <= 4; i++) {
        const rad = (i / 4) * R;
        const pts = [];
        for (let k = 0; k <= 36; k++) {
          const a = (k / 36) * Math.PI * 2;
          const x = rad * Math.cos(a), y = rad * Math.sin(a);
          pts.push(proj(x, y, surfZ(x, y)));
        }
        ctx.shape(drawLayer, "polyline", {
          points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
          fill: "none", stroke: i === 4 ? "var(--mv-svg-coral)" : "var(--mv-svg-blue)", "stroke-width": i === 4 ? 3.2 : 1.5,
        });
      }
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const pts = [];
        for (let i = 0; i <= 8; i++) {
          const rad = (i / 8) * R;
          const x = rad * Math.cos(a), y = rad * Math.sin(a);
          pts.push(proj(x, y, surfZ(x, y)));
        }
        ctx.shape(drawLayer, "polyline", {
          points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
          fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 1.6, "stroke-opacity": "0.75",
        });
      }

      // Approximate area and mean curvature at center
      const meanH = -bulge * 1.5;
      const area = Math.PI * R * R * (1 + 0.14 * rimTwist * rimTwist + 0.28 * bulge * bulge);
      const minArea = Math.PI * R * R * (1 + 0.14 * rimTwist * rimTwist);

      drawSidePanel(ctx, drawLayer, 386, 22, 236, 356, "Variational Area Minimization");
      const baseB = 278;
      const hNow = clamp((area / 16) * 170, 12, 170);
      const hMin = clamp((minArea / 16) * 170, 12, 170);
      ctx.shape(drawLayer, "rect", { x: 426, y: baseB - hNow, width: 52, height: hNow, rx: 8, fill: Math.abs(bulge) < 0.05 ? "var(--mv-svg-green)" : "var(--mv-svg-amber-stroke)" });
      ctx.shape(drawLayer, "rect", { x: 516, y: baseB - hMin, width: 52, height: hMin, rx: 8, fill: "var(--mv-svg-blue)" });
      placeLabel(ctx, drawLayer, 452, baseB + 18, "Film", "var(--mv-svg-ink)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 542, baseB + 18, "Minimal", "var(--mv-svg-blue)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 452, baseB - hNow - 8, fmt(area, 2), "var(--mv-svg-ink)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 542, baseB - hMin - 8, fmt(minArea, 2), "var(--mv-svg-blue)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 504, 326, Math.abs(bulge) < 0.05 ? "✨ Minimal Surface H = 0!" : `Bulge H ≈ ${fmt(meanH, 2)} (excess area!)`, Math.abs(bulge) < 0.05 ? "var(--mv-svg-green)" : "var(--mv-svg-amber)", "middle", 11.5);

      const wPt = proj(1.6, 0, rimTwist);
      moveHandle(twistHandle, wPt[0], wPt[1]);

      ctx.status(Math.abs(bulge) < 0.05 ? `Soap film relaxed! Mean curvature H = 0, Area = ${fmt(area, 2)}` : `Area = ${fmt(area, 2)} · Tap Relax to minimize soap film!`, Math.abs(bulge) < 0.05 ? "good" : "");
      addReadout(ctx, [
        ["Wire Twist", fmt(rimTwist, 1)],
        ["Mean Curv H", fmt(meanH, 2), Math.abs(bulge) < 0.05 ? "var(--mv-svg-green)" : "var(--mv-svg-amber)"],
        ["Film Area", fmt(area, 2), "var(--mv-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🧼 Relax to H = 0", () => { bulge = 0; ctx.sfx.win(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("🎈 Puff Center", () => { bulge = 1.2; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-amber" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "riemannian-metric-tensor",
      tier: "ms",
      icon: "📏",
      title: "Riemannian Metric ds² = g_ij dx^i dx^j",
      prompt: "Drag endpoints A and B on the Poincaré and Sphere charts—watch true metric distance differ from flat coordinate distance!",
      speech: {
        en: "Drag A and B across curved metric charts to see geodesics bend and distances change!",
        fr: "Déplace A et B sur la carte riemannienne pour voir les géodésiques se courber !",
        zh: "在庞加莱和球面度量图上拖动A和B，观察测地线如何弯曲以及长度怎样变化！",
        yue: "喺龐加萊同球面度量圖上面拖動A同B，觀察測地線點樣彎曲同長度點樣變！",
      },
      biggerIdea: {
        summary: "On a flat map of a curved world, one inch near the North Pole or near the Poincaré horizon packs far more real miles! A metric tensor g_{ij}(x, y) is the local ruler telling you how to measure every tiny step.",
        formula: "ds² = g₁₁ dx² + 2 g₁₂ dx dy + g₂₂ dy²",
        note: "Geodesics minimize the energy/length functional ∫ √(g_{ij} ẋ^i ẋ^j) dt.",
      },
      mount: (ctx) => mountRiemannianMetricTensor(wrapCtx(ctx)),
    },
    {
      id: "laplace-beltrami-surfaces",
      tier: "ms",
      icon: "🔔",
      title: "Laplace-Beltrami on Surfaces",
      prompt: "Switch spherical harmonic eigenmodes Y_l^m and drag phase φ to watch curved-surface standing waves vibrate!",
      speech: {
        en: "Explore spherical harmonic eigenmodes of the Laplace-Beltrami operator on the sphere!",
        fr: "Explore les harmoniques sphériques, modes propres de Laplace-Beltrami sur la sphère !",
        zh: "切换球谐本征模态并拖动相位角，观察球面上拉普拉斯-贝尔特拉米算子的振动波纹！",
        yue: "切換球諧本徵模態並拖動相位角，觀察球面上拉普拉斯算子嘅振動波紋！",
      },
      biggerIdea: {
        summary: "Just as a guitar string vibrates in sine waves, a hollow sphere rings in spherical harmonics Y_l^m—the exact natural vibration patterns of the curved Laplace-Beltrami operator!",
        formula: "Δ_g Y_l^m = −l(l + 1) Y_l^m",
        note: "Discrete eigenvalues −l(l + 1) reflect the compactness of S², with multiplicity 2l + 1.",
      },
      mount: (ctx) => mountLaplaceBeltramiSurfaces(wrapCtx(ctx)),
    },
    {
      id: "hodge-decomposition-forms",
      tier: "ms",
      icon: "🍩",
      title: "Hodge Decomposition on Torus",
      prompt: "Switch between exact dα, coexact δβ, and harmonic h on the flat torus—drag h to change the non-zero cycle periods!",
      speech: {
        en: "Separate 1-forms on a torus into exact, coexact, and harmonic parts and drag the period vector!",
        fr: "Décompose les 1-formes sur un tore en parties exacte, coexacte et harmonique !",
        zh: "把圆环面上的1-形式分解为恰当、余恰当和调和三部分，拖动调和分量改变周期积分！",
        yue: "將圓環面上嘅1-形式分解為恰當、餘恰當同調和三部分，拖動調和分量改變周期積分！",
      },
      biggerIdea: {
        summary: "On a donut (torus), local hills (exact dα) and local whirlpools (coexact δβ) always integrate to zero around the donut's big loops—only the harmonic winds h blow steadily around the holes!",
        formula: "Ω¹(T²) = dΩ⁰ ⊕ δΩ² ⊕ ℋ¹,   dim ℋ¹ = 2",
        note: "By Hodge's theorem, each de Rham cohomology class contains a unique harmonic representative minimizing L² norm.",
      },
      mount: (ctx) => mountHodgeDecompositionForms(wrapCtx(ctx)),
    },
    {
      id: "sards-theorem-regular-values",
      tier: "ms",
      icon: "✂️",
      title: "Sard's Theorem & Regular Values",
      prompt: "Slide level height c across c = 1.0 to see the figure-eight pinch—almost every other c gives smooth loops!",
      speech: {
        en: "Slide level c across critical values to compare pinched crossings with smooth regular curves!",
        fr: "Fais glisser c sur les valeurs critiques pour comparer croisements et courbes lisses !",
        zh: "滑动等高线高度c经过临界值，对比奇异自交曲线和光滑正则流形！",
        yue: "滑動等高線高度c經過臨界值，對比奇異自交曲線同光滑正則流形！",
      },
      biggerIdea: {
        summary: "Pick a height c at random: Sard's theorem promises with 100% probability you'll slice clean smooth loops! Pinched crossings happen only at rare critical heights, which take up zero total height.",
        formula: "meas(f(Crit(f))) = 0 ⇒ regular values are dense",
        note: "At any regular value c, f⁻¹(c) is an embedded submanifold of codimension 1 by the Regular Value Theorem.",
      },
      mount: (ctx) => mountSardsTheoremRegularValues(wrapCtx(ctx)),
    },
    {
      id: "degree-brouwer-winding",
      tier: "phd",
      icon: "🧭",
      title: "Degree Theory & Brouwer Winding",
      prompt: "Drag loop Ω around the origin and watch the image loop wrap—nonzero winding proves a zero lives inside!",
      speech: {
        en: "Drag the loop around the origin to compute winding degree and detect interior zeros!",
        fr: "Déplace la boucle autour de l'origine pour mesurer le degré topologique !",
        zh: "拖动区域回路包围或离开原点，通过绕数度判断内部是否必然存在零点！",
        yue: "拖動區域迴路包圍或者離開原點，通過繞數度判斷內部係咪必然存在零點！",
      },
      biggerIdea: {
        summary: "If a continuous arrow field spins a full loop around the compass as you walk around a fenced yard, the arrows can't possibly stay nonzero everywhere inside—somewhere inside, the field must hit zero!",
        formula: "deg(f, Ω, 0) ≠ 0 ⇒ ∃ x ∈ Ω with f(x) = 0",
        note: "Brouwer's Fixed-Point Theorem follows by applying topological degree to f(x) = x − g(x) on the unit ball.",
      },
      mount: (ctx) => mountDegreeBrouwerWinding(wrapCtx(ctx)),
    },
    {
      id: "coarea-formula-level-sets",
      tier: "phd",
      icon: "🧅",
      title: "Coarea Formula Level Sets",
      prompt: "Drag outer threshold R and toggle circles vs ellipses—watch ∬ |∇u| dA match ∫ Length(u = t) dt!",
      speech: {
        en: "Drag outer radius R to verify that integrating |∇u| equals summing contour lengths across levels!",
        fr: "Déplace le rayon R pour vérifier la formule de co-aire sur les lignes de niveau !",
        zh: "拖动外半径R，验证梯度模的二重积分精确等于各等高线长度对高度的积分！",
        yue: "拖動外半徑R，驗證梯度模嘅二重積分精確等於各等高線長度對高度嘅積分！",
      },
      biggerIdea: {
        summary: "Instead of chopping an onion into square grid pieces, peel it along its level-set rings! Integrating |∇u| across the whole 2D region equals adding up the perimeter length of every ring u = t.",
        formula: "∬_Ω |∇u| dx dy = ∫_ℝ ℋ¹(u⁻¹(t)) dt",
        note: "Federer's Coarea Formula is the nonlinear curved-level-set generalization of Fubini's theorem.",
      },
      mount: (ctx) => mountCoareaFormulaLevelSets(wrapCtx(ctx)),
    },
    {
      id: "monge-ampere-hessian-pde",
      tier: "phd",
      icon: "🔮",
      title: "Monge-Ampère det(D²u) = f",
      prompt: "Drag principal curvatures (a, b) and toggle shear c to keep det(D²u) positive and the potential strictly convex!",
      speech: {
        en: "Adjust Hessian entries (a, b, c) to explore convex solutions of the Monge-Ampère equation!",
        fr: "Ajuste les courbures (a, b, c) pour explorer la convexité dans l'équation de Monge-Ampère !",
        zh: "调节海森矩阵曲率分量(a, b, c)，观察蒙日-安培方程的凸性与椭圆性条件！",
        yue: "調節海森矩陣曲率分量(a, b, c)，觀察蒙日-安培方程嘅凸性同橢圓性條件！",
      },
      biggerIdea: {
        summary: "While Laplace's equation controls the sum of curvatures (trace a + b), the Monge-Ampère equation controls their product det(D²u) = ab − c²—which must stay positive for the bowl to stay convex!",
        formula: "det(D²u) = u_{xx} u_{yy} − u_{xy}² = f(x, y) > 0",
        note: "Monge-Ampère governs prescribed Gaussian curvature and Brenier optimal transport potentials.",
      },
      mount: (ctx) => mountMongeAmpereHessianPde(wrapCtx(ctx)),
    },
    {
      id: "minimal-surface-plateau-soap",
      tier: "phd",
      icon: "🧼",
      title: "Plateau Soap Film Minimal Surface",
      prompt: "Twist the 3D wire saddle and tap Relax to watch the puffed soap bubble flatten into a zero-mean-curvature minimal surface!",
      speech: {
        en: "Twist the wire frame and relax the soap film to minimize area with zero mean curvature!",
        fr: "Tords le cadre en fil et détends la bulle de savon pour obtenir une surface minimale !",
        zh: "扭转三维铁丝框并释放肥皂膜，观察表面积最小化且平均曲率为零的极小曲面！",
        yue: "扭轉三維鐵線框並釋放番梘膜，觀察表面積最小化且平均曲率為零嘅極小曲面！",
      },
      biggerIdea: {
        summary: "Dip a twisted wire loop in soapy water: surface tension pulls the film as tight as possible, balancing upward and downward bends equally at every spot so mean curvature H = ½(κ₁ + κ₂) = 0!",
        formula: "H = ½(κ₁ + κ₂) = 0  (Euler-Lagrange equation for Area)",
        note: "Minimal surfaces have non-positive Gaussian curvature K = κ₁κ₂ ≤ 0 everywhere and satisfy the Plateau problem.",
      },
      mount: (ctx) => mountMinimalSurfacePlateauSoap(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("multivariable", "u6-riemannian-pde", chapters);
  }
})();
