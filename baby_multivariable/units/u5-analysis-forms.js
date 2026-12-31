/* Unit 5 (Master's): Implicit/Inverse Thms, Morse, Harmonic, Helmholtz, Fubini, Laplace, k-Forms & KKT (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMvKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, drawGrid, drawArrow, placeLabel, callout, drawSidePanel, marchingContours, gl4, gl4_2d } = K;

  // 5.1: Implicit & Inverse Function Theorems
  function mountImplicitInverseFunctionThms(ctx) {
    const svg = ctx.svg("Implicit circle curve showing tangent graph y=g(x) failing at vertical fold", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "circle"; // "circle": x^2+y^2=4 | "fold": x = y^3 - y
    let theta = 0.7;
    let yFold = 0.85;

    const ox = 186, cy = 200, sc = 56;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ptHandle = ctx.handle(handleLayer, px(2 * Math.cos(theta)), py(2 * Math.sin(theta)), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "p", pulse: true,
      attrs: { "aria-label": "Drag point along implicit curve" },
      onDrag: {
        onMove: (mx, my) => {
          const wx = (mx - ox) / sc, wy = (cy - my) / sc;
          if (mode === "circle") {
            theta = Math.atan2(wy, wx);
          } else {
            yFold = clamp(wy, -1.35, 1.35);
          }
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      let x, y, dFdx, dFdy;
      if (mode === "circle") {
        const R = 1.85;
        x = R * Math.cos(theta);
        y = R * Math.sin(theta);
        dFdx = 2 * x;
        dFdy = 2 * y;
        ctx.shape(drawLayer, "circle", { cx: ox, cy, r: R * sc, fill: "none", stroke: "var(--mv-svg-blue)", "stroke-width": 3 });
        // Singular fold points at y = 0
        ctx.shape(drawLayer, "circle", { cx: px(R), cy, r: 5.5, fill: "var(--mv-svg-amber-stroke)" });
        ctx.shape(drawLayer, "circle", { cx: px(-R), cy, r: 5.5, fill: "var(--mv-svg-amber-stroke)" });
      } else {
        y = yFold;
        x = y * y * y - y; // F(x, y) = y^3 - y - x = 0
        dFdx = -1;
        dFdy = 3 * y * y - 1;
        const pts = [];
        for (let i = -30; i <= 30; i++) {
          const yv = (i / 30) * 1.4;
          pts.push([px(yv * yv * yv - yv), py(yv)]);
        }
        ctx.shape(drawLayer, "polyline", { points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-blue)", "stroke-width": 3 });
        // Singular points y = +- 1/sqrt(3)
        const ys = 1 / Math.sqrt(3);
        ctx.shape(drawLayer, "circle", { cx: px(ys * ys * ys - ys), cy: py(ys), r: 5.5, fill: "var(--mv-svg-amber-stroke)" });
        ctx.shape(drawLayer, "circle", { cx: px(-ys * ys * ys + ys), cy: py(-ys), r: 5.5, fill: "var(--mv-svg-amber-stroke)" });
      }

      const singular = Math.abs(dFdy) < 0.22;
      const slope = singular ? 0 : -dFdx / dFdy;
      if (!singular) {
        const dx = 0.7 / Math.sqrt(1 + slope * slope);
        const dy = slope * dx;
        ctx.shape(drawLayer, "line", { x1: px(x - dx), y1: py(y - dy), x2: px(x + dx), y2: py(y + dy), stroke: "var(--mv-svg-green)", "stroke-width": 3.5 });
      } else {
        ctx.shape(drawLayer, "line", { x1: px(x), y1: py(y - 0.8), x2: px(x), y2: py(y + 0.8), stroke: "var(--mv-svg-coral)", "stroke-width": 3.5, "stroke-dasharray": "4 4" });
      }

      drawSidePanel(ctx, drawLayer, 368, 42, 248, 316, "Implicit Function Test");
      const barH = clamp((Math.abs(dFdy) / 3.8) * 140, 6, 140);
      ctx.shape(drawLayer, "rect", { x: 468, y: 248 - 140, width: 48, height: 140, rx: 10, fill: "var(--mv-svg-grid)" });
      ctx.shape(drawLayer, "rect", { x: 468, y: 248 - barH, width: 48, height: barH, rx: 10, fill: singular ? "var(--mv-svg-coral)" : "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 492, 92, `|∂F/∂y| = ${fmt(Math.abs(dFdy), 2)}`, singular ? "var(--mv-svg-coral)" : "var(--mv-svg-green)", "middle", 13);
      placeLabel(ctx, drawLayer, 492, 282, singular ? "⚠️ Fold Singularity! y(x) splits" : `Unique branch y'(x) = ${fmt(slope, 2)}`, singular ? "var(--mv-svg-coral)" : "var(--mv-svg-green)", "middle", 12);
      placeLabel(ctx, drawLayer, 492, 326, mode === "circle" ? "F(x,y) = x² + y² − R²" : "F(x,y) = y³ − y − x", "var(--mv-svg-muted)", "middle", 11.5);

      moveHandle(ptHandle, px(x), py(y));

      ctx.status(singular ? "Fold singularity ∂F/∂y ≈ 0! Implicit branch fails." : `∂F/∂y = ${fmt(dFdy, 2)} ≠ 0 → Unique y = g(x), y' = ${fmt(slope, 2)}`, singular ? "warn" : "good");
      addReadout(ctx, [
        ["Point (x, y)", `(${fmt(x, 2)}, ${fmt(y, 2)})`],
        ["∂F/∂y", fmt(dFdy, 2), singular ? "var(--mv-svg-coral)" : "var(--mv-svg-green)"],
        ["dy/dx", singular ? "Vertical ∞" : fmt(slope, 2), "var(--mv-svg-blue)"],
      ]);
    }

    const chips = ctx.chipGroup([["circle", "⭕ Circle"], ["fold", "〰️ Cubic Fold"]], mode, (v) => { mode = v; render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("⚠️ Jump to Fold", () => { if (mode === "circle") theta = 0; else yFold = 1 / Math.sqrt(3); ctx.sfx.whoosh(); render(); }, { className: "mv-btn-coral" }),
      ctx.btn("✅ Safe Branch", () => { if (mode === "circle") theta = 0.85; else yFold = 1.05; ctx.sfx.chime(); render(); }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 5.2: Morse Theory Index & Handlebodies
  function mountMorseTheoryIndexHandles(ctx) {
    const svg = ctx.svg("Tilted torus with rising Morse water level showing critical indices 0, 1, 1, 2", "0 0 640 400");
    ctx.stage.append(svg);

    let levelC = 0.35; // normalized [0, 1] up a tilted torus
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX = 584, topY = 76, botY = 324;
    const lvlHandle = ctx.handle(handleLayer, trackX, botY - levelC * (botY - topY), {
      color: "var(--mv-svg-blue)", r: 14, hitR: 26, label: "c", pulse: true,
      attrs: { "aria-label": "Drag Morse height level c" },
      onDrag: {
        onMove: (_mx, my) => {
          levelC = clamp((botY - my) / (botY - topY), 0.02, 0.99);
          render();
        },
      },
    });

    function criticalInfo(c) {
      if (c < 0.22) return { stage: "0-Handle: Disk D²", idx: 0, betti: "b₀=1, b₁=0, b₂=0", chi: 1, col: "var(--mv-svg-green)" };
      if (c < 0.52) return { stage: "1-Handle: Cylinder", idx: 1, betti: "b₀=1, b₁=1, b₂=0", chi: 0, col: "var(--mv-svg-amber)" };
      if (c < 0.82) return { stage: "1-Handle: Punctured T²", idx: 1, betti: "b₀=1, b₁=2, b₂=0", chi: -1, col: "var(--mv-svg-coral)" };
      return { stage: "2-Handle: Closed T²", idx: 2, betti: "b₀=1, b₁=2, b₂=1", chi: 0, col: "var(--mv-svg-violet)" };
    }

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 18, 22, 344, 356, "Standing Torus Sublevel M_c = {h ≤ c}");

      const cx = 190, cy = 200;
      // Outer torus silhouette and inner hole
      ctx.shape(drawLayer, "ellipse", { cx, cy, rx: 78, ry: 124, fill: "var(--mv-svg-grid)", "fill-opacity": "0.35", stroke: "var(--mv-svg-axis)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "ellipse", { cx, cy, rx: 28, ry: 54, fill: "var(--mv-svg-panel)", stroke: "var(--mv-svg-axis)", "stroke-width": 2.2 });

      // Water sublevel overlay clipped visually from bottom y = 324 upward
      const waterY = 324 - levelC * 248;
      const defs = svg.querySelector("defs") || ctx.shape(svg, "defs", {});
      let clip = svg.querySelector("#mv-morse-clip");
      if (!clip) {
        clip = ctx.shape(defs, "clipPath", { id: "mv-morse-clip" });
        ctx.shape(clip, "rect", { x: 100, y: waterY, width: 180, height: 340 - waterY });
      } else {
        const r = clip.querySelector("rect");
        r.setAttribute("y", waterY.toFixed(1));
        r.setAttribute("height", Math.max(0, 340 - waterY).toFixed(1));
      }
      const subG = ctx.shape(drawLayer, "g", { "clip-path": "url(#mv-morse-clip)" });
      ctx.shape(subG, "ellipse", { cx, cy, rx: 78, ry: 124, fill: "var(--mv-svg-blue-fill)", stroke: "var(--mv-svg-blue)", "stroke-width": 2.5 });
      ctx.shape(subG, "ellipse", { cx, cy, rx: 28, ry: 54, fill: "var(--mv-svg-panel)", stroke: "var(--mv-svg-blue)", "stroke-width": 2 });

      // Water line + 4 critical points
      ctx.shape(drawLayer, "line", { x1: 86, y1: waterY, x2: 294, y2: waterY, stroke: "var(--mv-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
      for (const [py, lbl] of [[324, "λ=0"], [254, "λ=1"], [146, "λ=1"], [76, "λ=2"]]) {
        ctx.shape(drawLayer, "circle", { cx, cy: py, r: 5, fill: "var(--mv-svg-amber-stroke)" });
        placeLabel(ctx, drawLayer, cx + 96, py + 4, lbl, "var(--mv-svg-amber)", "start", 11);
      }

      // Right info + vertical level rail
      drawSidePanel(ctx, drawLayer, 376, 22, 246, 356, "Handlebody Topology");
      const info = criticalInfo(levelC);
      placeLabel(ctx, drawLayer, 462, 118, info.stage, info.col, "middle", 11.5);
      placeLabel(ctx, drawLayer, 462, 166, `Euler χ = ${info.chi}`, "var(--mv-svg-ink)", "middle", 15);
      placeLabel(ctx, drawLayer, 462, 206, info.betti, "var(--mv-svg-muted)", "middle", 12);
      placeLabel(ctx, drawLayer, 462, 260, "c₀−c₁+c₂ = 1−2+1 = 0", "var(--mv-svg-green)", "middle", 11);
      placeLabel(ctx, drawLayer, 462, 316, "Drag c up/down rail →", "var(--mv-svg-blue)", "middle", 11.5);

      ctx.shape(drawLayer, "line", { x1: trackX, y1: topY, x2: trackX, y2: botY, stroke: "var(--mv-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(lvlHandle, trackX, botY - levelC * (botY - topY));

      ctx.status(`${info.stage} · χ(M_c) = ${info.chi}`);
      addReadout(ctx, [
        ["Height c", fmt(levelC, 2)],
        ["Current Complex", info.stage],
        ["Euler χ(M_c)", String(info.chi), info.col],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("1️⃣ Bowl (λ=0)", () => { levelC = 0.14; ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("2️⃣ Tube (λ=1)", () => { levelC = 0.38; ctx.sfx.pop(); render(); }, { className: "mv-btn-amber" }),
      ctx.btn("3️⃣ Saddle (λ=1)", () => { levelC = 0.68; ctx.sfx.pop(); render(); }, { className: "mv-btn-coral" }),
      ctx.btn("4️⃣ Torus (λ=2)", () => { levelC = 0.96; ctx.sfx.chime(); render(); }, { className: "mv-btn-violet" }),
    ]);

    render();
  }

  // 5.3: Harmonic Functions & Mean-Value Property
  function mountHarmonicMeanValueProperty(ctx) {
    const svg = ctx.svg("Harmonic contour map with averaging ring comparing center value to boundary mean", "0 0 640 400");
    ctx.stage.append(svg);

    let isHarmonic = true;
    let cx0 = 0.5, cy0 = 0.4, rad = 0.95;

    const ox = 186, cy = 200, sc = 52;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    // Harmonic: u(x,y) = x^2 - y^2 + 0.5x + 2.5 (Δu = 0)
    // Subharmonic: u(x,y) = 0.6*(x^2 + y^2) + 0.8 (Δu = 2.4 > 0)
    const uFn = (x, y) => (isHarmonic ? 0.55 * (x * x - y * y) + 0.4 * x + 2.5 : 0.65 * (x * x + y * y) + 0.9);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cHandle = ctx.handle(handleLayer, px(cx0), py(cy0), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "x₀", pulse: true,
      attrs: { "aria-label": "Drag circle center x0" },
      onDrag: {
        onMove: (mx, my) => {
          cx0 = clamp((mx - ox) / sc, -1.5, 1.5);
          cy0 = clamp((cy - my) / sc, -1.5, 1.5);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      marchingContours(ctx, drawLayer, uFn, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.4, xMax: 2.4, yMin: -2.4, yMax: 2.4,
        levels: [0.8, 1.5, 2.2, 2.9, 3.6, 4.3], N: 30,
      });
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      ctx.shape(drawLayer, "circle", {
        cx: px(cx0), cy: py(cy0), r: rad * sc,
        fill: "var(--mv-svg-blue-fill)", stroke: "var(--mv-svg-blue)", "stroke-width": 2.6,
      });

      const uCenter = uFn(cx0, cy0);
      const uMean = gl4((t) => {
        const a = (t + 1) * Math.PI;
        return uFn(cx0 + rad * Math.cos(a), cy0 + rad * Math.sin(a));
      }, -1, 1) * 0.5;
      // More accurately, average over 32 points (exact for quadratic polynomials)
      let meanExact = 0;
      for (let k = 0; k < 32; k++) {
        const a = (k / 32) * Math.PI * 2;
        meanExact += uFn(cx0 + rad * Math.cos(a), cy0 + rad * Math.sin(a));
      }
      meanExact /= 32;
      void uMean;

      drawSidePanel(ctx, drawLayer, 368, 42, 248, 316, "Mean-Value Property Test");
      const maxU = 5.2, baseY = 278;
      const h1 = clamp((uCenter / maxU) * 160, 8, 160);
      const h2 = clamp((meanExact / maxU) * 160, 8, 160);
      ctx.shape(drawLayer, "rect", { x: 422, y: baseY - h1, width: 48, height: h1, rx: 8, fill: "var(--mv-svg-coral)" });
      ctx.shape(drawLayer, "rect", { x: 512, y: baseY - h2, width: 48, height: h2, rx: 8, fill: "var(--mv-svg-blue)" });
      placeLabel(ctx, drawLayer, 446, baseY + 18, "u(x₀)", "var(--mv-svg-coral)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 536, baseY + 18, "Ring Mean", "var(--mv-svg-blue)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 446, baseY - h1 - 8, fmt(uCenter, 2), "var(--mv-svg-coral)", "middle", 12);
      placeLabel(ctx, drawLayer, 536, baseY - h2 - 8, fmt(meanExact, 2), "var(--mv-svg-blue)", "middle", 12);
      placeLabel(ctx, drawLayer, 492, 332, isHarmonic ? "Exact Match! Δu = 0" : `Ring Mean > u(x₀) (Δu > 0)`, isHarmonic ? "var(--mv-svg-green)" : "var(--mv-svg-amber)", "middle", 12);

      moveHandle(cHandle, px(cx0), py(cy0));
      ctx.status(isHarmonic ? `Harmonic Δu = 0: u(x₀) = ${fmt(uCenter, 3)} = Ring Mean` : `Subharmonic Δu > 0: Ring Mean (${fmt(meanExact, 2)}) > Center (${fmt(uCenter, 2)})`, isHarmonic ? "good" : "");
      addReadout(ctx, [
        ["Center u(x₀)", fmt(uCenter, 3), "var(--mv-svg-coral)"],
        ["Ring Avg ⨍u", fmt(meanExact, 3), "var(--mv-svg-blue)"],
        ["Laplacian Δu", isHarmonic ? "0.00" : "+2.60", isHarmonic ? "var(--mv-svg-green)" : "var(--mv-svg-amber)"],
      ]);
    }

    const chips = ctx.chipGroup([["harm", "⚖️ Harmonic (Δu=0)"], ["sub", "🥣 Bowl (Δu>0)"]], "harm", (v) => { isHarmonic = v === "harm"; render(); });
    const rChips = ctx.chipGroup([["0.6", "r = 0.6"], ["0.95", "r = 0.95"], ["1.3", "r = 1.3"]], "0.95", (v) => { rad = Number(v); render(); });
    ctx.controls.append(chips, rChips);

    render();
  }

  // 5.4: Helmholtz Decomposition
  function mountHelmholtzDecomposition(ctx) {
    const svg = ctx.svg("Helmholtz decomposition splitting vector field into gradient and curl parts", "0 0 640 400");
    ctx.stage.append(svg);

    let layerMode = "total"; // "total", "grad", "curl"
    let mixA = 0.8; // source strength
    let mixB = 0.9; // vortex strength

    const ox = 186, cy = 200, sc = 50;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const gradPart = (x, y) => [mixA * x, mixA * y];
    const curlPart = (x, y) => [-mixB * y, mixB * x];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pOx = 492, pOy = 220, pSc = 48;
    const mixHandle = ctx.handle(handleLayer, pOx + mixA * pSc, pOy - mixB * pSc, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "w", pulse: true,
      attrs: { "aria-label": "Drag source and curl weights" },
      onDrag: {
        onMove: (mx, my) => {
          mixA = Math.round(clamp((mx - pOx) / pSc, -1.5, 1.5) * 10) / 10;
          mixB = Math.round(clamp((pOy - my) / pSc, -1.5, 1.5) * 10) / 10;
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      for (let ix = -2; ix <= 2; ix += 0.8) {
        for (let iy = -2; iy <= 2; iy += 0.8) {
          const [gx, gy] = gradPart(ix, iy);
          const [cxV, cyV] = curlPart(ix, iy);
          const vx = layerMode === "grad" ? gx : layerMode === "curl" ? cxV : gx + cxV;
          const vy = layerMode === "grad" ? gy : layerMode === "curl" ? cyV : gy + cyV;
          const mag = Math.hypot(vx, vy);
          if (mag < 0.04) continue;
          const len = Math.min(0.6, mag * 0.34);
          const col = layerMode === "grad" ? "var(--mv-svg-green)" : layerMode === "curl" ? "var(--mv-svg-amber-stroke)" : "var(--mv-svg-blue)";
          drawArrow(ctx, drawLayer, px(ix), py(iy), px(ix + (vx / mag) * len), py(iy + (vy / mag) * len), col, { width: 2.2, headSize: 7, opacity: 0.78 });
        }
      }

      const divVal = layerMode === "curl" ? 0 : 2 * mixA;
      const curlVal = layerMode === "grad" ? 0 : 2 * mixB;

      drawSidePanel(ctx, drawLayer, 368, 36, 248, 328, "Weights (Source α, Swirl β)");
      drawGrid(ctx, drawLayer, { ox: pOx, oy: pOy, sx: pSc, sy: pSc, xMin: -1.5, xMax: 1.5, yMin: -1.5, yMax: 1.5, showLabels: false });
      drawArrow(ctx, drawLayer, pOx, pOy, pOx + mixA * pSc, pOy - mixB * pSc, "var(--mv-svg-coral)", { width: 3.5 });
      placeLabel(ctx, drawLayer, pOx, 336, `div = ${fmt(divVal, 1)} · curl = ${fmt(curlVal, 1)}`, "var(--mv-svg-ink)", "middle", 12);

      moveHandle(mixHandle, pOx + mixA * pSc, pOy - mixB * pSc);

      ctx.status(`Helmholtz ${layerMode}: div = ${fmt(divVal, 1)} · curl = ${fmt(curlVal, 1)}`);
      addReadout(ctx, [
        ["Active Layer", layerMode === "total" ? "F = −∇φ + ∇×A" : layerMode === "grad" ? "−∇φ (curl=0)" : "∇×A (div=0)"],
        ["Divergence", fmt(divVal, 2), "var(--mv-svg-green)"],
        ["Curl", fmt(curlVal, 2), "var(--mv-svg-amber)"],
      ]);
    }

    const chips = ctx.chipGroup([["total", "🔀 Total F"], ["grad", "💥 Curl-Free (−∇φ)"], ["curl", "🌀 Div-Free (∇×A)"]], layerMode, (v) => { layerMode = v; render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("↺ Balanced Mix", () => { mixA = 0.8; mixB = 0.9; layerMode = "total"; chips.setValue("total"); ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 5.5: Fubini-Tonelli Interchange Counterexample
  function mountFubiniTonelliCounterexample(ctx) {
    const svg = ctx.svg("Iterated integral order comparison on Fubini counterexample", "0 0 640 400");
    ctx.stage.append(svg);

    let fnMode = "counter"; // "counter": (x^2-y^2)/(x^2+y^2)^2 or "smooth": x*y
    let eps = 0.15;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 86, oy = 310, sc = 220;
    const epsHandle = ctx.handle(handleLayer, ox + eps * sc, oy - eps * sc, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "ε", pulse: true,
      attrs: { "aria-label": "Drag corner cutoff epsilon toward origin" },
      onDrag: {
        onMove: (mx) => {
          eps = clamp(Math.round(((mx - ox) / sc) * 100) / 100, 0.01, 0.55);
          render();
        },
      },
    });

    function computeOrders() {
      if (fnMode === "smooth") {
        // ∫_eps^1 ∫_eps^1 x y dx dy = (0.5*(1 - eps^2))^2
        const v = Math.pow(0.5 * (1 - eps * eps), 2);
        return { dxdy: v, dydx: v, absInt: v };
      }
      // On [eps, 1]^2, exact F_dxdy(eps) = ∫_eps^1 [∫_eps^1 (x^2-y^2)/(x^2+y^2)^2 dy] dx
      // Inner integral wrt y of (x^2-y^2)/(x^2+y^2)^2 = [y/(x^2+y^2)]_{y=eps}^{y=1} = 1/(x^2+1) - eps/(x^2+eps^2)
      // Outer wrt x from eps to 1: (atan(1)-atan(eps)) - (atan(1/eps) - atan(1)) = 2*atan(1) - pi/2 = 0 on [eps,1]^2!
      // Wait: classic Fubini failure integrates from 0 to 1 in the outer variable:
      // On [0, 1] x [eps, 1]: ∫_0^1 [∫_eps^1 (x^2-y^2)/(x^2+y^2)^2 dy] dx = π/4 - atan(1/eps) ... wait:
      // Exact analytic: ∫_0^1 dy ∫_eps^1 (x^2-y^2)/(x^2+y^2)^2 dx? Let's compute both directly on [eps,1] x [0,1] vs [0,1] x [eps,1]!
      // Even simpler & exact: ∫_{x=eps}^1 ∫_{y=0}^1 (x^2-y^2)/(x^2+y^2)^2 dy dx = ∫_{eps}^1 1/(x^2+1) dx = π/4 - atan(eps)!
      // While ∫_{y=eps}^1 ∫_{x=0}^1 (x^2-y^2)/(x^2+y^2)^2 dx dy = -∫_{eps}^1 1/(y^2+1) dy = -(π/4 - atan(eps))!
      const dxdy = Math.PI / 4 - Math.atan(eps);
      const dydx = -(Math.PI / 4 - Math.atan(eps));
      const absInt = Math.log(1 / Math.max(0.01, eps));
      return { dxdy, dydx, absInt };
    }

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 18, 22, 344, 356, "Domain [0, 1]² with Cutoff ε");

      // Draw square [0, 1]^2 and shaded diagonal regions
      ctx.shape(drawLayer, "rect", { x: ox, y: oy - sc, width: sc, height: sc, fill: "var(--mv-svg-grid)", "fill-opacity": "0.3", stroke: "var(--mv-svg-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "polygon", { points: `${ox},${oy} ${ox + sc},${oy} ${ox + sc},${oy - sc}`, fill: "var(--mv-svg-green-fill)" });
      ctx.shape(drawLayer, "polygon", { points: `${ox},${oy} ${ox},${oy - sc} ${ox + sc},${oy - sc}`, fill: "var(--mv-svg-coral-fill)" });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: ox + sc, y2: oy - sc, stroke: "var(--mv-svg-muted)", "stroke-dasharray": "5 4", "stroke-width": 1.6 });

      // Cutoff box [0, eps]^2 near origin
      ctx.shape(drawLayer, "rect", { x: ox, y: oy - eps * sc, width: eps * sc, height: eps * sc, fill: "var(--mv-svg-amber-fill)", stroke: "var(--mv-svg-amber-stroke)", "stroke-width": 2 });
      callout(ctx, drawLayer, ox + sc * 0.65, oy - sc * 0.25, fnMode === "counter" ? "+ lobe" : "+ xy", { stroke: "var(--mv-svg-green)", fontSize: 11.5 });
      callout(ctx, drawLayer, ox + sc * 0.3, oy - sc * 0.72, fnMode === "counter" ? "− lobe" : "+ xy", { stroke: "var(--mv-svg-coral)", fontSize: 11.5 });

      const { dxdy, dydx, absInt } = computeOrders();

      drawSidePanel(ctx, drawLayer, 376, 22, 246, 356, "Iterated Order Comparison");
      const midY = 212, scaleB = 95;
      const h1 = clamp(Math.abs(dxdy) * scaleB, 6, 95);
      const h2 = clamp(Math.abs(dydx) * scaleB, 6, 95);
      ctx.shape(drawLayer, "line", { x1: 400, y1: midY, x2: 598, y2: midY, stroke: "var(--mv-svg-axis)", "stroke-width": 1.8 });
      ctx.shape(drawLayer, "rect", { x: 432, y: dxdy >= 0 ? midY - h1 : midY, width: 52, height: h1, rx: 6, fill: "var(--mv-svg-green)" });
      ctx.shape(drawLayer, "rect", { x: 516, y: dydx >= 0 ? midY - h2 : midY, width: 52, height: h2, rx: 6, fill: "var(--mv-svg-coral)" });
      placeLabel(ctx, drawLayer, 458, dxdy >= 0 ? midY - h1 - 10 : midY + h1 + 16, fmt(dxdy, 3), "var(--mv-svg-green)", "middle", 12);
      placeLabel(ctx, drawLayer, 542, dydx >= 0 ? midY - h2 - 10 : midY + h2 + 16, fmt(dydx, 3), "var(--mv-svg-coral)", "middle", 12);
      placeLabel(ctx, drawLayer, 458, 96, "∫ dx ∫ dy", "var(--mv-svg-green)", "middle", 12);
      placeLabel(ctx, drawLayer, 542, 96, "∫ dy ∫ dx", "var(--mv-svg-coral)", "middle", 12);

      placeLabel(ctx, drawLayer, 499, 322, fnMode === "counter" ? `∬ |f| ≈ ${fmt(absInt, 1)} → ∞!` : "L¹ finite ⇒ Orders match!", fnMode === "counter" ? "var(--mv-svg-amber)" : "var(--mv-svg-green)", "middle", 12);
      placeLabel(ctx, drawLayer, 499, 348, `Cutoff ε = ${fmt(eps, 2)}`, "var(--mv-svg-muted)", "middle", 11.5);

      moveHandle(epsHandle, ox + eps * sc, oy - eps * sc);
      ctx.status(fnMode === "counter" ? `Mismatch! +${fmt(dxdy, 3)} vs ${fmt(dydx, 3)} as ε → 0` : `Tonelli satisfied: both orders = ${fmt(dxdy, 3)}`, fnMode === "smooth" ? "good" : "warn");
      addReadout(ctx, [
        ["∫_ε¹ ∫_0¹ f dy dx", fmt(dxdy, 3), "var(--mv-svg-green)"],
        ["∫_ε¹ ∫_0¹ f dx dy", fmt(dydx, 3), "var(--mv-svg-coral)"],
        ["L¹ Norm ∬|f|", fnMode === "counter" ? `Diverges (${fmt(absInt, 1)})` : fmt(absInt, 3), "var(--mv-svg-amber)"],
      ]);
    }

    const chips = ctx.chipGroup([["counter", "⚠️ (x²−y²)/(x²+y²)²"], ["smooth", "✅ Smooth x·y"]], fnMode, (v) => { fnMode = v; render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("🔎 Push ε → 0.01", () => { eps = 0.01; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-coral" }),
      ctx.btn("↺ Reset ε = 0.15", () => { eps = 0.15; ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 5.6: Multivariable Taylor & Laplace Saddle-Point Method
  function mountMultivarTaylorSaddlePoint(ctx) {
    const svg = ctx.svg("Laplace integral Gaussian peak concentrating at minimum as lambda grows", "0 0 640 400");
    ctx.stage.append(svg);

    let lambda = 4.0;
    let hx = 0.8; // quadratic steepness a in f(x,y) = 0.5*(a*x^2 + 1.2*y^2)
    const hy = 1.2;

    const ox = 186, cy = 200, sc = 56;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackOx = 492, trackY = 304;
    const lamHandle = ctx.handle(handleLayer, trackOx + (lambda - 6) * 14, trackY, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "λ", pulse: true,
      attrs: { "aria-label": "Drag Laplace parameter lambda" },
      onDrag: {
        onMove: (mx) => {
          lambda = Math.round(clamp((mx - trackOx) / 14 + 6, 1, 12) * 10) / 10;
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const integrand = (x, y) => Math.exp(-lambda * 0.5 * (hx * x * x + hy * y * y));

      marchingContours(ctx, drawLayer, integrand, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.2, xMax: 2.2, yMin: -2.2, yMax: 2.2,
        levels: [0.15, 0.35, 0.55, 0.75, 0.9], N: 32,
      });
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      const exact2D = gl4_2d(integrand, -2.5, 2.5, -2.5, 2.5);
      const laplaceApprox = (2 * Math.PI) / (lambda * Math.sqrt(hx * hy));

      drawSidePanel(ctx, drawLayer, 368, 36, 248, 328, "Laplace Peak Approximation");
      const baseB = 236, maxB = 4.5;
      const h1 = clamp((exact2D / maxB) * 130, 8, 130);
      const h2 = clamp((laplaceApprox / maxB) * 130, 8, 130);
      ctx.shape(drawLayer, "rect", { x: 422, y: baseB - h1, width: 48, height: h1, rx: 8, fill: "var(--mv-svg-blue)" });
      ctx.shape(drawLayer, "rect", { x: 512, y: baseB - h2, width: 48, height: h2, rx: 8, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 446, baseB + 18, "Exact ∬", "var(--mv-svg-blue)", "middle", 11);
      placeLabel(ctx, drawLayer, 536, baseB + 18, "2π/(λ√detH)", "var(--mv-svg-green)", "middle", 10.5);
      placeLabel(ctx, drawLayer, 446, baseB - h1 - 8, fmt(exact2D, 3), "var(--mv-svg-blue)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 536, baseB - h2 - 8, fmt(laplaceApprox, 3), "var(--mv-svg-green)", "middle", 11.5);

      ctx.shape(drawLayer, "line", { x1: trackOx - 70, y1: trackY, x2: trackOx + 84, y2: trackY, stroke: "var(--mv-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      placeLabel(ctx, drawLayer, trackOx, 342, `Drag λ = ${fmt(lambda, 1)} · det(H) = ${fmt(hx * hy, 2)}`, "var(--mv-svg-ink)", "middle", 11.5);

      moveHandle(lamHandle, trackOx + (lambda - 6) * 14, trackY);
      ctx.status(`λ = ${fmt(lambda, 1)}: Exact = ${fmt(exact2D, 3)} vs Laplace = ${fmt(laplaceApprox, 3)}`);
      addReadout(ctx, [
        ["Parameter λ", fmt(lambda, 1), "var(--mv-svg-coral)"],
        ["Exact ∬ e^{−λf}", fmt(exact2D, 3), "var(--mv-svg-blue)"],
        ["Laplace Formula", fmt(laplaceApprox, 3), "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["0.8", "Wide Basin"], ["1.6", "Steep Basin"]], "0.8", (v) => { hx = Number(v); render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("⚡ Sharp Peak (λ=10)", () => { lambda = 10; ctx.sfx.chime(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Reset (λ=4)", () => { lambda = 4; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 5.7: Differential Forms k-Flux Integration
  function mountDifferentialFormsKFlux(ctx) {
    const svg = ctx.svg("Oriented 2-form parallelogram chain integrating dx wedge dy", "0 0 640 400");
    ctx.stage.append(svg);

    let u = [1.8, 0.4];
    let v = [0.4, 1.6];
    let formKind = "const"; // "const": dx^dy or "weighted": (1 + 0.35x) dx^dy

    const ox = 186, cy = 200, sc = 56;
    const px = (x) => ox + x * sc;
    const py = (y) => cy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hu = ctx.handle(handleLayer, px(u[0]), py(u[1]), {
      color: "var(--mv-svg-blue)", r: 13, hitR: 26, label: "u", pulse: true,
      attrs: { "aria-label": "Drag 2-chain edge u" },
      onDrag: { onMove: (mx, my) => { u = [clamp((mx - ox) / sc, -2.2, 2.2), clamp((cy - my) / sc, -2.2, 2.2)]; render(); } },
    });
    const hv = ctx.handle(handleLayer, px(v[0]), py(v[1]), {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "v",
      attrs: { "aria-label": "Drag 2-chain edge v" },
      onDrag: { onMove: (mx, my) => { v = [clamp((mx - ox) / sc, -2.2, 2.2), clamp((cy - my) / sc, -2.2, 2.2)]; render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      const det = u[0] * v[1] - u[1] * v[0];
      const cxM = 0.5 * (u[0] + v[0]);
      const density = formKind === "const" ? 1 : 1 + 0.35 * cxM;
      const flux2Form = density * det; // exact for linear density over parallelogram!

      const pts = [[0, 0], u, [u[0] + v[0], u[1] + v[1]], v].map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" ");
      ctx.shape(drawLayer, "polygon", {
        points: pts,
        fill: det >= 0 ? "var(--mv-svg-green-fill)" : "var(--mv-svg-coral-fill)",
        stroke: det >= 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)",
        "stroke-width": 2.4,
      });
      drawArrow(ctx, drawLayer, ox, cy, px(u[0]), py(u[1]), "var(--mv-svg-blue)", { width: 4 });
      drawArrow(ctx, drawLayer, ox, cy, px(v[0]), py(v[1]), "var(--mv-svg-coral)", { width: 4 });

      drawSidePanel(ctx, drawLayer, 372, 42, 244, 316, "2-Form Flux ∫_σ ω");
      placeLabel(ctx, drawLayer, 494, 118, det >= 0 ? "Orientation: + (CCW)" : "Orientation: − (CW)", det >= 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "middle", 13);
      placeLabel(ctx, drawLayer, 494, 166, `(dx ∧ dy)(u, v) = ${fmt(det, 2)}`, "var(--mv-svg-blue)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 494, 212, `ω = ${formKind === "const" ? "1" : "(1+0.35x)"} dx∧dy`, "var(--mv-svg-muted)", "middle", 12);
      placeLabel(ctx, drawLayer, 494, 266, `∫_σ ω = ${fmt(flux2Form, 2)}`, "var(--mv-svg-ink)", "middle", 16);
      placeLabel(ctx, drawLayer, 494, 316, "Swap u ↔ v to flip sign!", "var(--mv-svg-amber)", "middle", 12);

      moveHandle(hu, px(u[0]), py(u[1]));
      moveHandle(hv, px(v[0]), py(v[1]));

      ctx.status(`2-Form integral ∫_σ ω = ${fmt(flux2Form, 2)} (${det >= 0 ? "+" : "−"} orientation)`);
      addReadout(ctx, [
        ["(dx ∧ dy)(u,v)", fmt(det, 2), "var(--mv-svg-blue)"],
        ["2-Form ∫_σ ω", fmt(flux2Form, 2), det >= 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)"],
        ["Orientation", det >= 0 ? "+1 (CCW)" : "−1 (CW)"],
      ]);
    }

    const chips = ctx.chipGroup([["const", "1 dx∧dy"], ["weighted", "(1+0.35x) dx∧dy"]], formKind, (v) => { formKind = v; render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("⇄ Swap u ↔ v", () => { const tmp = u; u = v; v = tmp; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-coral" }),
      ctx.btn("↺ Reset", () => { u = [1.8, 0.4]; v = [0.4, 1.6]; ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 5.8: KKT Inequality Constraints & Complementary Slackness
  function mountKktComplementarySlackness(ctx) {
    const svg = ctx.svg("Feasible box constraint with target and optimal KKT point showing active multipliers", "0 0 640 400");
    ctx.stage.append(svg);

    let tx = 1.9, ty = 1.4;
    const limX = 1.2, limY = 1.0;

    const ox = 186, cy = 200, sc = 56;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const targetHandle = ctx.handle(handleLayer, px(tx), py(ty), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "🎯", pulse: true,
      attrs: { "aria-label": "Drag unconstrained target point" },
      onDrag: {
        onMove: (mx, my) => {
          tx = clamp((mx - ox) / sc, -2.3, 2.3);
          ty = clamp((cy - my) / sc, -2.3, 2.3);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      // Feasible box [-limX, limX] x [-limY, limY]
      ctx.shape(drawLayer, "rect", {
        x: px(-limX), y: py(limY), width: 2 * limX * sc, height: 2 * limY * sc, rx: 4,
        fill: "var(--mv-svg-green-fill)", stroke: "var(--mv-svg-green)", "stroke-width": 2.8,
      });

      // Optimal projection x* onto feasible box minimizing f(x) = 0.5*||x - t||^2
      const xOpt = clamp(tx, -limX, limX);
      const yOpt = clamp(ty, -limY, limY);

      // Level circles centered at target t passing through x*
      const dist = Math.hypot(tx - xOpt, ty - yOpt);
      if (dist > 0.05) {
        ctx.shape(drawLayer, "circle", { cx: px(tx), cy: py(ty), r: dist * sc, fill: "none", stroke: "var(--mv-svg-coral)", "stroke-dasharray": "5 4", "stroke-width": 2 });
        // -∇f = t - x* points outward into active constraint cone
        drawArrow(ctx, drawLayer, px(xOpt), py(yOpt), px(tx), py(ty), "var(--mv-svg-amber-stroke)", { width: 3.5 });
      }
      ctx.shape(drawLayer, "circle", { cx: px(xOpt), cy: py(yOpt), r: 6.5, fill: "var(--mv-svg-blue)", stroke: "var(--mv-svg-panel)", "stroke-width": 2 });

      // Dual multipliers mu_x = |tx - xOpt|, mu_y = |ty - yOpt|
      const muX = Math.abs(tx - xOpt);
      const muY = Math.abs(ty - yOpt);
      const gxGap = Math.max(0, limX - Math.abs(xOpt));
      const gyGap = Math.max(0, limY - Math.abs(yOpt));

      drawSidePanel(ctx, drawLayer, 368, 42, 248, 316, "KKT Complementary Slackness");
      placeLabel(ctx, drawLayer, 492, 108, dist < 0.02 ? "Interior Optimal (μ = 0)" : "Boundary Clamped (μ > 0)", dist < 0.02 ? "var(--mv-svg-green)" : "var(--mv-svg-amber)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 492, 152, `x* = (${fmt(xOpt, 2)}, ${fmt(yOpt, 2)})`, "var(--mv-svg-blue)", "middle", 13);
      placeLabel(ctx, drawLayer, 492, 198, `μ_x = ${fmt(muX, 2)} · slack_x = ${fmt(gxGap, 2)}`, "var(--mv-svg-ink)", "middle", 12);
      placeLabel(ctx, drawLayer, 492, 232, `μ_y = ${fmt(muY, 2)} · slack_y = ${fmt(gyGap, 2)}`, "var(--mv-svg-ink)", "middle", 12);
      placeLabel(ctx, drawLayer, 492, 286, `μ_x·g_x = 0.00 · μ_y·g_y = 0.00`, "var(--mv-svg-green)", "middle", 12);
      placeLabel(ctx, drawLayer, 492, 326, "Active constraint ⇔ μ > 0!", "var(--mv-svg-muted)", "middle", 11.5);

      moveHandle(targetHandle, px(tx), py(ty));

      ctx.status(dist < 0.02 ? "Inside feasible box! All multipliers μ = 0." : `Clamped at (${fmt(xOpt, 2)}, ${fmt(yOpt, 2)}) · μ = (${fmt(muX, 2)}, ${fmt(muY, 2)})`, "good");
      addReadout(ctx, [
        ["Optimum x*", `(${fmt(xOpt, 2)}, ${fmt(yOpt, 2)})`, "var(--mv-svg-blue)"],
        ["Multipliers μ", `(${fmt(muX, 2)}, ${fmt(muY, 2)})`, "var(--mv-svg-amber)"],
        ["Product μ·g", "0.000", "var(--mv-svg-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("📦 Inside (μ=0)", () => { tx = 0.4; ty = 0.3; ctx.sfx.chime(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("🧱 Side Wall", () => { tx = 2.0; ty = 0.3; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
      ctx.btn("📐 Corner Trap", () => { tx = 1.9; ty = 1.5; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-amber" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "implicit-inverse-function-thms",
      tier: "ms",
      icon: "🔍",
      title: "Implicit & Inverse Function Thms",
      prompt: "Slide point p along the curve toward the orange fold points where ∂F/∂y = 0 and the tangent turns vertical!",
      speech: {
        en: "Drag point p toward a fold singularity to see when an implicit branch y = g(x) breaks!",
        fr: "Déplace le point p vers un pli pour voir où la branche implicite y = g(x) se divise !",
        zh: "把点p沿着隐式曲线拖向折叠奇点，看看何时无法局部解出函数y=g(x)！",
        yue: "將點p沿住隱式曲線拖向折疊奇點，睇下幾時無辦法局部解出函數y=g(x)！",
      },
      biggerIdea: {
        summary: "An equation F(x, y) = 0 draws a smooth loop or S-curve. Wherever the curve isn't vertical (∂F/∂y ≠ 0), zooming in turns it into a clean single-valued function y = g(x)!",
        formula: "∂F/∂y ≠ 0 ⇒ y = g(x),   g'(x) = −(∂F/∂x) / (∂F/∂y)",
        note: "The Implicit Function Theorem is equivalent to the Inverse Function Theorem applied to Φ(x, y) = (x, F(x, y)).",
      },
      mount: (ctx) => mountImplicitInverseFunctionThms(wrapCtx(ctx)),
    },
    {
      id: "morse-theory-index-handles",
      tier: "ms",
      icon: "🍩",
      title: "Morse Index & Handlebodies",
      prompt: "Raise the blue water level c up the standing torus and watch each critical point attach a new topological handle!",
      speech: {
        en: "Raise the water level c up the torus to watch topology change at Morse critical points!",
        fr: "Fais monter le niveau d'eau c le long du tore pour observer les anses de Morse !",
        zh: "把水位线c沿着立起来的圆环面往上拉，观察临界点处拓扑柄体怎样接上！",
        yue: "將水位線c沿住企起嘅圓環面向上拉，觀察臨界點處拓撲柄體點樣接上！",
      },
      biggerIdea: {
        summary: "Flood a vertical bagel with rising water! Between critical heights the shape stretches smoothly; only when water crosses a bottom (index 0), saddle bridge (index 1), or top cap (index 2) does a new hole or cap attach.",
        formula: "χ(M) = Σ (−1)^λ c_λ = 1 − 2 + 1 = 0 (Torus)",
        note: "Morse index λ counts negative eigenvalues of the Hessian at a non-degenerate critical point.",
      },
      mount: (ctx) => mountMorseTheoryIndexHandles(wrapCtx(ctx)),
    },
    {
      id: "harmonic-mean-value-property",
      tier: "ms",
      icon: "⭕",
      title: "Harmonic Mean-Value Property",
      prompt: "Drag the blue averaging ring anywhere on the harmonic saddle—the center height always equals the ring's average!",
      speech: {
        en: "Move the circle across a harmonic surface and check that the center equals the boundary mean!",
        fr: "Déplace le cercle sur la surface harmonique : le centre égale toujours la moyenne du bord !",
        zh: "在调和曲面上拖动圆环，验证圆心函数值永远严格等于圆周平均值！",
        yue: "喺調和曲面上面拖動圓環，驗證圓心數值永遠等於圓周平均值！",
      },
      biggerIdea: {
        summary: "A soap film stretched over a wire frame settles into a harmonic balance: no point sticks up higher or sags lower than the average of its neighbors around every circle!",
        formula: "Δu = u_{xx} + u_{yy} = 0 ⇔ u(x₀) = ⨍_{∂B_r(x₀)} u ds",
        note: "This mean-value property immediately implies the Strong Maximum Principle for harmonic functions.",
      },
      mount: (ctx) => mountHarmonicMeanValueProperty(wrapCtx(ctx)),
    },
    {
      id: "helmholtz-decomposition",
      tier: "ms",
      icon: "🔀",
      title: "Helmholtz Decomposition",
      prompt: "Split any 2D wind field into its pure outward-bursting gradient part −∇φ and pure swirling curl part ∇×A!",
      speech: {
        en: "Toggle total, curl-free, and divergence-free layers to split any vector field!",
        fr: "Bascule entre champ total, sans rotationnel et sans divergence !",
        zh: "切换总向量场、无旋梯度场和无散旋度场，体验亥姆霍兹正交分解！",
        yue: "切換總向量場、無旋梯度場同無散旋度場，體驗亥姆霍茲正交分解！",
      },
      biggerIdea: {
        summary: "Every smooth wind field can be cleanly split into two perpendicular pieces: a hill-slope flow −∇φ with zero spin, plus a pure whirlpool ∇×A with zero expansion!",
        formula: "F = −∇φ + ∇ × A   (L²-orthogonal decomposition)",
        note: "On bounded domains with boundary conditions, harmonic fields form a third finite-dimensional component.",
      },
      mount: (ctx) => mountHelmholtzDecomposition(wrapCtx(ctx)),
    },
    {
      id: "fubini-tonelli-counterexample",
      tier: "ms",
      icon: "⚠️",
      title: "Fubini-Tonelli Counterexample",
      prompt: "Push cutoff ε toward zero on (x² − y²)/(x² + y²)² and watch the two integration orders disagree by ±π/4!",
      speech: {
        en: "Push epsilon toward zero to see iterated integrals disagree when absolute integrability fails!",
        fr: "Pousse epsilon vers zéro pour voir l'ordre d'intégration changer le résultat !",
        zh: "把截断参数ε推向零，看看不满足绝对可积条件时累次积分交换顺序会出错！",
        yue: "將截斷參數ε推向零，睇下唔滿足絕對可積條件時累次積分交換次序會出錯！",
      },
      biggerIdea: {
        summary: "You can only swap dx dy and dy dx freely when the total positive-plus-negative mountain volume ∬ |f| is finite! When infinite positive and negative spikes cancel differently by slice order, swapping orders flips the answer.",
        formula: "∫₀¹∫₀¹ (x²−y²)/(x²+y²)² dy dx = +π/4 ≠ −π/4",
        note: "Fubini's theorem requires f ∈ L¹(X × Y); Tonelli's theorem holds unconditionally for nonnegative measurable functions.",
      },
      mount: (ctx) => mountFubiniTonelliCounterexample(wrapCtx(ctx)),
    },
    {
      id: "multivar-taylor-saddle-point",
      tier: "ms",
      icon: "🎯",
      title: "Taylor & Laplace Saddle-Point",
      prompt: "Drag λ higher and watch exp(−λ f) pinch into a tiny Gaussian spike whose area matches 2π / (λ √det H)!",
      speech: {
        en: "Increase lambda to see the integral concentrate at the minimum according to the Hessian determinant!",
        fr: "Augmente lambda pour voir l'intégrale se concentrer au minimum selon le hessien !",
        zh: "增大参数λ，观察积分值怎样集中在极小点并用海森行列式精确逼近！",
        yue: "增大參數λ，觀察積分值點樣集中在極小點並用海森行列式精確逼近！",
      },
      biggerIdea: {
        summary: "When λ is huge, e^{−λ f(x, y)} shrinks to almost zero everywhere except right at the lowest bowl! Expanding f to second-order Taylor gives a simple Gaussian whose integral uses √det(H).",
        formula: "∬ e^{−λ f(x, y)} dA ~ (2π / λ) e^{−λ f(x₀)} / √det H(x₀)",
        note: "This multidimensional Laplace method underlies statistical mechanics partition functions and Bayesian Laplace approximations.",
      },
      mount: (ctx) => mountMultivarTaylorSaddlePoint(wrapCtx(ctx)),
    },
    {
      id: "differential-forms-k-flux",
      tier: "ms",
      icon: "📐",
      title: "Differential Forms k-Flux",
      prompt: "Drag parallelogram edges u and v—swap them across each other to watch the 2-form flux flip its sign!",
      speech: {
        en: "Drag edges u and v or swap them to see differential 2-forms measure oriented area flux!",
        fr: "Déplace u et v ou échange-les pour voir la 2-forme changer de signe !",
        zh: "拖动两条边向量u和v并交换它们，感受微分2-形式对定向面积通量的测量！",
        yue: "拖動兩條邊向量u同v並交換佢哋，感受微分2-形式對定向面積通量嘅測量！",
      },
      biggerIdea: {
        summary: "A differential 2-form ω = f dx ∧ dy is a tiny oriented area meter! Feed it two edges u and v: it measures signed parallelogram area weighted by density f, flipping sign if you reverse orientation.",
        formula: "(dx ∧ dy)(u, v) = u_x v_y − u_y v_x = −(dx ∧ dy)(v, u)",
        note: "Alternating multilinear k-forms generalize flux elements cleanly to manifolds of arbitrary dimension.",
      },
      mount: (ctx) => mountDifferentialFormsKFlux(wrapCtx(ctx)),
    },
    {
      id: "kkt-complementary-slackness",
      tier: "ms",
      icon: "🚧",
      title: "KKT Inequality & Slackness",
      prompt: "Drag the target outside the green box! Watch the optimum clamp to the wall and dual multiplier μ turn positive!",
      speech: {
        en: "Drag the target inside and outside the feasible box to test KKT complementary slackness!",
        fr: "Déplace la cible dedans et dehors pour tester la complémentarité KKT !",
        zh: "把目标点拖进拖出可行方框，验证KKT互补松弛条件 μ·g = 0！",
        yue: "將目標點拖入拖出可行方框，驗證KKT互補鬆弛條件 μ·g = 0！",
      },
      biggerIdea: {
        summary: "If your goal sits inside a fenced yard, you walk right to it and the fence pushes back with zero force (μ = 0). If the goal sits outside, you press against the fence—and only the wall you touch pushes back (μ > 0)!",
        formula: "∇f + Σ μ_i ∇g_i = 0,   μ_i ≥ 0,   μ_i g_i(x*) = 0",
        note: "Complementary slackness guarantees that either constraint i is active (g_i = 0) or its Lagrange multiplier vanishes (μ_i = 0).",
      },
      mount: (ctx) => mountKktComplementarySlackness(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("multivariable", "u5-analysis-forms", chapters);
  }
})();
