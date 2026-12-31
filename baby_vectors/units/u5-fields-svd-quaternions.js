/* Unit 5 (UG / MS): Vector Fields, Line Integrals, Flux, Eigenvalues, SVD, Lp Balls, Fourier & Quaternions (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyVecKit;
  const Geom = window.StemEngines?.geometry;
  const { clamp, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, makeClip, drawGrid, drawArrow, placeLabel, callout } = K;

  // 5.1: Vector Fields: Div & Curl
  function mountVectorFieldsDivCurl(ctx) {
    const svg = ctx.svg("2D vector field arrows with draggable paddlewheel probe measuring divergence and curl", "0 0 640 400");
    ctx.stage.append(svg);

    let kind = "vortex";
    let probe = [1.5, 1.0];

    const ox = 320;
    const oy = 200;
    const sc = 44;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const fields = {
      source: { fn: (x, y) => [0.7 * x, 0.7 * y], div: () => 1.4, curl: () => 0 },
      sink: { fn: (x, y) => [-0.7 * x, -0.7 * y], div: () => -1.4, curl: () => 0 },
      vortex: { fn: (x, y) => [-0.7 * y, 0.7 * x], div: () => 0, curl: () => 1.4 },
      shear: { fn: (x, y) => [0.9 * y, 0], div: () => 0, curl: () => -0.9 },
      saddle: { fn: (x, y) => [0.6 * x, -0.6 * y], div: () => 0, curl: () => 0 },
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hProbe = ctx.handle(handleLayer, toPx(probe[0]), toPy(probe[1]), {
      color: "var(--vec-svg-violet)",
      r: 13,
      hitR: 26,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag field probe loop" },
      onDrag: {
        onMove: (px, py) => {
          probe = [clamp((px - ox) / sc, -4.5, 4.5), clamp((oy - py) / sc, -3.0, 3.0)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 3 });

      const f = fields[kind];
      for (let gx = -4.5; gx <= 4.5; gx += 1.0) {
        for (let gy = -2.5; gy <= 2.5; gy += 1.0) {
          const [vx, vy] = f.fn(gx, gy);
          const mag = Math.hypot(vx, vy);
          if (mag < 0.05) continue;
          const len = clamp(mag * 10, 6, 20);
          drawArrow(ctx, drawLayer, toPx(gx), toPy(gy), toPx(gx) + (vx / mag) * len, toPy(gy) - (vy / mag) * len, "var(--vec-svg-blue)", { width: 2.2, headSize: 7, opacity: 0.65 });
        }
      }

      const [fx, fy] = f.fn(probe[0], probe[1]);
      const div = f.div(probe[0], probe[1]);
      const curl = f.curl(probe[0], probe[1]);

      ctx.shape(drawLayer, "circle", { cx: toPx(probe[0]), cy: toPy(probe[1]), r: 30, fill: "var(--vec-svg-violet-fill)", stroke: "var(--vec-svg-violet)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
      drawArrow(ctx, drawLayer, toPx(probe[0]), toPy(probe[1]), toPx(probe[0] + fx * 0.6), toPy(probe[1] + fy * 0.6), "var(--vec-svg-green)", { width: 5 });

      moveHandle(hProbe, toPx(probe[0]), toPy(probe[1]));

      ctx.status(`div F = ${fmt(div, 2)} · curl F = ${fmt(curl, 2)}`);
      addReadout(ctx, [
        ["Field F(P)", `(${fmt(fx, 2)}, ${fmt(fy, 2)})`, "var(--vec-svg-green)"],
        ["Divergence ∇·F", fmt(div, 2), div > 0 ? "var(--vec-svg-blue)" : div < 0 ? "var(--vec-svg-coral)" : null],
        ["Curl (∇×F)_z", fmt(curl, 2), curl !== 0 ? "var(--vec-svg-violet)" : null],
      ]);
    }

    const kindChips = ctx.chipGroup([["vortex", "Vortex"], ["source", "Source"], ["sink", "Sink"], ["shear", "Shear"], ["saddle", "Saddle"]], "vortex", (v) => { kind = v; ctx.sfx.pop(); render(); });
    ctx.controls.append(kindChips);
    render();
  }

  // 5.2: Line Integrals & Conservative Potentials
  function mountLineIntegrals(ctx) {
    const svg = ctx.svg("Line integral path A to M to B testing conservative vs swirling fields", "0 0 640 400");
    ctx.stage.append(svg);

    let conservative = true;
    const A = [-3.0, -1.5];
    const B = [3.0, 1.5];
    let M = [0.5, 2.0];

    const ox = 320;
    const oy = 205;
    const sc = 44;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hM = ctx.handle(handleLayer, toPx(M[0]), toPy(M[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 13,
      hitR: 26,
      label: "M",
      pulse: true,
      attrs: { "aria-label": "Drag path midpoint M" },
      onDrag: {
        onMove: (px, py) => {
          M = [clamp((px - ox) / sc, -4.5, 4.5), clamp((oy - py) / sc, -3.0, 3.0)];
          render();
        },
      },
    });

    function integrateSeg(p0, p1, f) {
      let sum = 0;
      const N = 40;
      for (let i = 0; i < N; i++) {
        const t = (i + 0.5) / N;
        const x = p0[0] + (p1[0] - p0[0]) * t;
        const y = p0[1] + (p1[1] - p0[1]) * t;
        const [fx, fy] = f(x, y);
        sum += (fx * (p1[0] - p0[0]) + fy * (p1[1] - p0[1])) / N;
      }
      return sum;
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 3 });

      const f = conservative ? (x, y) => [0.5 * x, 0.5 * y] : (x, y) => [-0.45 * y, 0.45 * x];

      for (let gx = -4; gx <= 4; gx += 1.5) {
        for (let gy = -2.5; gy <= 2.5; gy += 1.25) {
          const [vx, vy] = f(gx, gy);
          const mag = Math.hypot(vx, vy);
          if (mag < 0.05) continue;
          const len = clamp(mag * 10, 6, 18);
          drawArrow(ctx, drawLayer, toPx(gx), toPy(gy), toPx(gx) + (vx / mag) * len, toPy(gy) - (vy / mag) * len, "var(--vec-svg-blue)", { width: 2, headSize: 6.5, opacity: 0.5 });
        }
      }

      // Direct line A->B reference
      drawArrow(ctx, drawLayer, toPx(A[0]), toPy(A[1]), toPx(B[0]), toPy(B[1]), "var(--vec-svg-green)", { width: 3, dash: "5 4", opacity: 0.7 });
      // Bent path A -> M -> B
      drawArrow(ctx, drawLayer, toPx(A[0]), toPy(A[1]), toPx(M[0]), toPy(M[1]), "var(--vec-svg-amber-stroke)", { width: 5 });
      drawArrow(ctx, drawLayer, toPx(M[0]), toPy(M[1]), toPx(B[0]), toPy(B[1]), "var(--vec-svg-amber-stroke)", { width: 5 });

      placeLabel(ctx, drawLayer, toPx(A[0]) - 14, toPy(A[1]) + 14, "A", "var(--vec-svg-ink)");
      placeLabel(ctx, drawLayer, toPx(B[0]) + 14, toPy(B[1]) - 10, "B", "var(--vec-svg-ink)");

      const wDirect = integrateSeg(A, B, f);
      const wBent = integrateSeg(A, M, f) + integrateSeg(M, B, f);

      moveHandle(hM, toPx(M[0]), toPy(M[1]));

      ctx.status(conservative ? `Path-independent! Bent = Direct = ${fmt(wBent, 2)}` : `Swirl field! Bent = ${fmt(wBent, 2)} ≠ Direct ${fmt(wDirect, 2)}`, conservative ? "good" : "warn");
      addReadout(ctx, [
        ["Bent Path A→M→B", fmt(wBent, 2), "var(--vec-svg-amber)"],
        ["Direct A→B", fmt(wDirect, 2), "var(--vec-svg-green)"],
        ["Field Type", conservative ? "Conservative (∇φ)" : "Rotational (Curl≠0)"],
      ]);
    }

    const modeChips = ctx.chipGroup([["cons", "Conservative F = ∇φ"], ["swirl", "Non-Conservative Swirl"]], "cons", (v) => { conservative = v === "cons"; ctx.sfx.chime(); render(); });
    ctx.controls.append(modeChips);
    render();
  }

  // 5.3: Flux Across Closed Curves
  function mountFluxAcrossCurves(ctx) {
    const svg = ctx.svg("Closed circle loop measuring outward vector field flux and divergence theorem", "0 0 640 400");
    ctx.stage.append(svg);

    let center = [0, 0];
    let radius = 1.6;
    let fieldType = "source";

    const ox = 320;
    const oy = 200;
    const sc = 44;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hCenter = ctx.handle(handleLayer, toPx(center[0]), toPy(center[1]), {
      color: "var(--vec-svg-violet)",
      r: 12,
      hitR: 25,
      label: "C",
      attrs: { "aria-label": "Drag flux loop center" },
      onDrag: {
        onMove: (px, py) => {
          center = [clamp((px - ox) / sc, -3.5, 3.5), clamp((oy - py) / sc, -2.2, 2.2)];
          render();
        },
      },
    });

    const hEdge = ctx.handle(handleLayer, toPx(center[0] + radius), toPy(center[1]), {
      color: "var(--vec-svg-green)",
      r: 12,
      hitR: 25,
      label: "R",
      pulse: true,
      attrs: { "aria-label": "Drag loop radius" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / sc - center[0];
          const dy = (oy - py) / sc - center[1];
          radius = clamp(Math.round(Math.hypot(dx, dy) * 10) / 10, 0.5, 2.6);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 3 });

      const f = fieldType === "source" ? (x, y) => [0.8 * x, 0.8 * y] : fieldType === "vortex" ? (x, y) => [-0.8 * y, 0.8 * x] : (x, y) => [1.2 + 0.4 * x, 0.2 * y];

      ctx.shape(drawLayer, "circle", {
        cx: toPx(center[0]),
        cy: toPy(center[1]),
        r: radius * sc,
        fill: "var(--vec-svg-green-fill)",
        "fill-opacity": 0.3,
        stroke: "var(--vec-svg-green)",
        "stroke-width": 2.6,
      });

      let flux = 0;
      const N = 16;
      const ds = (2 * Math.PI * radius) / N;
      for (let i = 0; i < N; i++) {
        const th = (i / N) * Math.PI * 2;
        const nx = Math.cos(th), ny = Math.sin(th);
        const px = center[0] + radius * nx;
        const py = center[1] + radius * ny;
        const [fx, fy] = f(px, py);
        const fDotN = fx * nx + fy * ny;
        flux += fDotN * ds;
        const col = Math.abs(fDotN) < 0.08 ? "var(--vec-svg-muted)" : fDotN > 0 ? "var(--vec-svg-blue)" : "var(--vec-svg-coral)";
        drawArrow(ctx, drawLayer, toPx(px), toPy(py), toPx(px + fx * 0.45), toPy(py + fy * 0.45), col, { width: 3, headSize: 8 });
      }

      moveHandle(hCenter, toPx(center[0]), toPy(center[1]));
      moveHandle(hEdge, toPx(center[0] + radius), toPy(center[1]));

      ctx.status(`Total outward flux ∮ F·n̂ ds = ${fmt(flux, 2)}`, Math.abs(flux) < 0.1 ? "" : flux > 0 ? "good" : "danger");
      addReadout(ctx, [
        ["Flux ∮ F·n̂ ds", fmt(flux, 2), flux > 0.1 ? "var(--vec-svg-blue)" : flux < -0.1 ? "var(--vec-svg-coral)" : null],
        ["Radius R", fmt(radius, 2)],
        ["Area πR²", fmt(Math.PI * radius * radius, 2)],
      ]);
    }

    const fChips = ctx.chipGroup([["source", "Source (+div)"], ["vortex", "Vortex (0 flux)"], ["mix", "Drift + Source"]], "source", (v) => { fieldType = v; ctx.sfx.pop(); render(); });
    ctx.controls.append(fChips);
    render();
  }

  // 5.4: Eigenvalues & Eigenvectors of 2x2 Maps
  function mountEigen2x2Maps(ctx) {
    const svg = ctx.svg("2x2 matrix mapping vector v to Av with draggable eigen-probe v", "0 0 640 400");
    ctx.stage.append(svg);

    let M = [1.8, 0.5, 0.5, 1.1];
    let probeAng = 0.7;

    const ox = 320, oy = 205, sc = 64;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hv = ctx.handle(handleLayer, toPx(Math.cos(probeAng)), toPy(Math.sin(probeAng)), {
      color: "var(--vec-svg-green)",
      r: 13,
      hitR: 26,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Spin probe vector v around unit circle" },
      onDrag: {
        onMove: (px, py) => {
          probeAng = Math.atan2(oy - py, px - ox);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -2, yMax: 2 });
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "none", stroke: "var(--vec-svg-grid)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });

      const eig = Geom ? Geom.eigen2x2(M) : { real: false, vectors: [] };
      if (eig.real) {
        for (const ev of eig.vectors) {
          ctx.shape(drawLayer, "line", { x1: toPx(-ev.x * 3), y1: toPy(-ev.y * 3), x2: toPx(ev.x * 3), y2: toPy(ev.y * 3), stroke: "var(--vec-svg-violet)", "stroke-width": 1.8, "stroke-dasharray": "5 4", opacity: 0.7 });
        }
      }

      const vx = Math.cos(probeAng), vy = Math.sin(probeAng);
      const ax = M[0] * vx + M[1] * vy;
      const ay = M[2] * vx + M[3] * vy;
      const cross = Math.abs(vx * ay - vy * ax);
      const aligned = cross < 0.08;
      const lam = vx * ax + vy * ay;

      drawArrow(ctx, drawLayer, ox, oy, toPx(ax), toPy(ay), aligned ? "var(--vec-svg-green)" : "var(--vec-svg-amber-stroke)", { width: 5.5, dash: aligned ? "" : "5 4" });
      drawArrow(ctx, drawLayer, ox, oy, toPx(vx), toPy(vy), "var(--vec-svg-blue)", { width: 5.5 });
      placeLabel(ctx, drawLayer, toPx(ax) + 14, toPy(ay) - 8, "Av", aligned ? "var(--vec-svg-green)" : "var(--vec-svg-amber)");

      moveHandle(hv, toPx(vx), toPy(vy));

      ctx.status(aligned ? `Eigenvector hit! Av = ${fmt(lam, 2)} v (collinear)!` : `Cross |v × Av| = ${fmt(cross, 2)} — spin v onto dashed eigenline!`, aligned ? "good" : "");
      addReadout(ctx, [
        ["Probe v", `(${fmt(vx, 2)}, ${fmt(vy, 2)})`, "var(--vec-svg-blue)"],
        ["Mapped Av", `(${fmt(ax, 2)}, ${fmt(ay, 2)})`, aligned ? "var(--vec-svg-green)" : "var(--vec-svg-amber)"],
        ["Eigenvalues", eig.real ? `${fmt(eig.lambda1, 2)}, ${fmt(eig.lambda2, 2)}` : `${fmt(eig.lambda1.re, 2)} ± ${fmt(Math.abs(eig.lambda1.im), 2)}i`],
      ]);
    }

    const matChips = ctx.chipGroup([["sym", "Symmetric"], ["shear", "Shear"], ["rot", "Complex Spin"]], "sym", (v) => {
      if (v === "sym") M = [1.8, 0.5, 0.5, 1.1];
      else if (v === "shear") M = [1.3, 1.0, 0.0, 1.3];
      else M = [0.7, -0.9, 0.9, 0.7];
      ctx.sfx.chime();
      render();
    });
    ctx.controls.append(matChips);
    ctrlRow(ctx, [ctx.btn("🎯 Snap Eigenvector", () => {
      const eig = Geom ? Geom.eigen2x2(M) : { real: false, vectors: [] };
      if (eig.real && eig.vectors[0]) {
        probeAng = Math.atan2(eig.vectors[0].y, eig.vectors[0].x);
        ctx.sfx.win();
      } else {
        ctx.sfx.boing();
      }
      render();
    }, { primary: true, className: "vec-btn-mint" })]);

    render();
  }

  // 5.5: SVD Stretch Directions A = U Σ Vᵀ
  function mountSvdStretch(ctx) {
    const svg = ctx.svg("SVD mapping perpendicular unit circle directions v1, v2 to ellipse principal axes", "0 0 640 400");
    ctx.stage.append(svg);

    let M = [1.6, 0.7, 0.2, 1.1];
    const oxL = 165, oxR = 465, oy = 210, sc = 56;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const he1 = ctx.handle(handleLayer, oxR + M[0] * sc, oy - M[2] * sc, {
      color: "var(--vec-svg-blue)",
      r: 11,
      hitR: 24,
      label: "e₁",
      attrs: { "aria-label": "Drag transformed column e1" },
      onDrag: {
        onMove: (px, py) => {
          M[0] = clamp((px - oxR) / sc, -2.4, 2.4);
          M[2] = clamp((oy - py) / sc, -2.4, 2.4);
          render();
        },
      },
    });
    const he2 = ctx.handle(handleLayer, oxR + M[1] * sc, oy - M[3] * sc, {
      color: "var(--vec-svg-amber-stroke)",
      r: 11,
      hitR: 24,
      label: "e₂",
      pulse: true,
      attrs: { "aria-label": "Drag transformed column e2" },
      onDrag: {
        onMove: (px, py) => {
          M[1] = clamp((px - oxR) / sc, -2.4, 2.4);
          M[3] = clamp((oy - py) / sc, -2.4, 2.4);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const svd = Geom ? Geom.svd2x2(M) : { s1: 1.8, s2: 0.9, u1: { x: 1, y: 0 }, u2: { x: 0, y: 1 }, v1: { x: 1, y: 0 }, v2: { x: 0, y: 1 } };

      // Left Input Unit Circle
      placeLabel(ctx, drawLayer, oxL, 42, "Input Space (Vᵀ)", "var(--vec-svg-ink)", "middle", 13);
      ctx.shape(drawLayer, "circle", { cx: oxL, cy: oy, r: sc, fill: "var(--vec-svg-blue-fill)", "fill-opacity": 0.25, stroke: "var(--vec-svg-muted)", "stroke-width": 1.8 });
      drawArrow(ctx, drawLayer, oxL, oy, oxL + svd.v1.x * sc, oy - svd.v1.y * sc, "var(--vec-svg-green)", { width: 4.5 });
      drawArrow(ctx, drawLayer, oxL, oy, oxL + svd.v2.x * sc, oy - svd.v2.y * sc, "var(--vec-svg-violet)", { width: 4.5 });

      // Right Output Ellipse
      placeLabel(ctx, drawLayer, oxR, 42, "Output Ellipse (U Σ)", "var(--vec-svg-ink)", "middle", 13);
      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const th = (i / 60) * Math.PI * 2;
        const ux = Math.cos(th), uy = Math.sin(th);
        const ax = M[0] * ux + M[1] * uy;
        const ay = M[2] * ux + M[3] * uy;
        pts.push(`${fmt(oxR + ax * sc, 1)},${fmt(oy - ay * sc, 1)}`);
      }
      ctx.shape(drawLayer, "polygon", { points: pts.join(" "), fill: "var(--vec-svg-green-fill)", "fill-opacity": 0.35, stroke: "var(--vec-svg-green)", "stroke-width": 2.4 });
      drawArrow(ctx, drawLayer, oxR, oy, oxR + svd.u1.x * svd.s1 * sc, oy - svd.u1.y * svd.s1 * sc, "var(--vec-svg-green)", { width: 5 });
      drawArrow(ctx, drawLayer, oxR, oy, oxR + svd.u2.x * svd.s2 * sc, oy - svd.u2.y * svd.s2 * sc, "var(--vec-svg-violet)", { width: 5 });

      moveHandle(he1, oxR + M[0] * sc, oy - M[2] * sc);
      moveHandle(he2, oxR + M[1] * sc, oy - M[3] * sc);

      const cond = svd.s2 > 0.02 ? svd.s1 / svd.s2 : Infinity;
      ctx.status(`Singular stretches σ₁ = ${fmt(svd.s1, 2)}, σ₂ = ${fmt(svd.s2, 2)}`);
      addReadout(ctx, [
        ["σ₁ (Max Stretch)", fmt(svd.s1, 2), "var(--vec-svg-green)"],
        ["σ₂ (Min Stretch)", fmt(svd.s2, 2), "var(--vec-svg-violet)"],
        ["Condition σ₁/σ₂", Number.isFinite(cond) ? fmt(cond, 2) : "∞ (Rank 1)"],
      ]);
    }

    const presets = ctx.chipGroup([["stretch", "Stretch"], ["rank1", "Rank-1 Flat"], ["rot", "Pure Rotation"]], "stretch", (v) => {
      if (v === "stretch") M = [1.6, 0.7, 0.2, 1.1];
      else if (v === "rank1") M = [1.5, 1.0, 0.9, 0.6];
      else M = [0.7, -1.2, 1.2, 0.7];
      ctx.sfx.pop();
      render();
    });
    ctx.controls.append(presets);
    render();
  }

  // 5.6: Banach L¹ / L² / L∞ Unit Balls
  function mountBanachLpBalls(ctx) {
    const svg = ctx.svg("Banach Lp unit norm balls for p = 0.5, 1, 2, 4, and infinity", "0 0 640 400");
    ctx.stage.append(svg);

    let p = 1;
    let v = [0.6, 0.4];

    const ox = 320;
    const oy = 200;
    const sc = 115;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag vector v to compare Lp norms" },
      onDrag: {
        onMove: (px, py) => {
          v = [clamp((px - ox) / sc, -1.4, 1.4), clamp((oy - py) / sc, -1.3, 1.3)];
          render();
        },
      },
    });

    function lpNorm(x, y, pVal) {
      if (!Number.isFinite(pVal)) return Math.max(Math.abs(x), Math.abs(y));
      return Math.pow(Math.pow(Math.abs(x), pVal) + Math.pow(Math.abs(y), pVal), 1 / pVal);
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -1, yMax: 1, showLabels: false });

      // L2 dashed reference circle
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "none", stroke: "var(--vec-svg-grid)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });

      const pts = [];
      for (let i = 0; i <= 120; i++) {
        const th = (i / 120) * Math.PI * 2;
        const cx = Math.cos(th), sy = Math.sin(th);
        const r = 1 / Math.max(1e-4, lpNorm(cx, sy, p));
        pts.push(`${fmt(toPx(cx * r), 1)},${fmt(toPy(sy * r), 1)}`);
      }
      ctx.shape(drawLayer, "polygon", { points: pts.join(" "), fill: "var(--vec-svg-violet-fill)", stroke: "var(--vec-svg-violet)", "stroke-width": 2.6 });

      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--vec-svg-blue)", { width: 5.5 });
      moveHandle(hv, toPx(v[0]), toPy(v[1]));

      const n1 = lpNorm(v[0], v[1], 1);
      const n2 = lpNorm(v[0], v[1], 2);
      const nInf = lpNorm(v[0], v[1], Infinity);
      const nCur = lpNorm(v[0], v[1], p);

      ctx.status(`‖v‖_${p === Infinity ? "∞" : p} = ${fmt(nCur, 2)} · Always ‖v‖₁ ≥ ‖v‖₂ ≥ ‖v‖_∞`);
      addReadout(ctx, [
        ["L¹ Taxi |x|+|y|", fmt(n1, 2), "var(--vec-svg-amber)"],
        ["L² Euclid", fmt(n2, 2), "var(--vec-svg-blue)"],
        ["L∞ Max", fmt(nInf, 2), "var(--vec-svg-green)"],
      ]);
    }

    const pChips = ctx.chipGroup([["0.5", "p=0.5 (Star)"], ["1", "L¹ Diamond"], ["2", "L² Circle"], ["4", "L⁴ Squircle"], ["Infinity", "L∞ Square"]], "1", (val) => {
      p = val === "Infinity" ? Infinity : Number(val);
      ctx.sfx.chime();
      render();
    });
    ctx.controls.append(pChips);
    render();
  }

  // 5.7: Fourier Orthogonal Function Vectors
  function mountFourierFunctionVectors(ctx) {
    const svg = ctx.svg("Fourier sine harmonics sin(x), sin(2x), sin(3x) summing as orthogonal vectors", "0 0 640 400");
    ctx.stage.append(svg);

    let c1 = 1.0, c2 = 0.0, c3 = 0.33;
    const ox = 72, oy = 200, w = 510, scY = 75;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hC1 = ctx.handle(handleLayer, ox + w * 0.25, oy - c1 * scY, {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "c₁",
      pulse: true,
      attrs: { "aria-label": "Drag first harmonic amplitude c1" },
      onDrag: {
        onMove: (_px, py) => {
          c1 = clamp(Math.round(((oy - py) / scY) * 10) / 10, -1.5, 1.5);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: ox + w, y2: oy, stroke: "var(--vec-svg-axis)", "stroke-width": 1.8 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 358, stroke: "var(--vec-svg-axis)", "stroke-width": 1.8 });

      const sampleWave = (fn, col, dash = "", width = 2) => {
        const pts = [];
        for (let i = 0; i <= 120; i++) {
          const x = (i / 120) * Math.PI * 2;
          const sx = ox + (i / 120) * w;
          const sy = oy - fn(x) * scY;
          pts.push(`${fmt(sx, 1)},${fmt(sy, 1)}`);
        }
        ctx.shape(drawLayer, "polyline", { points: pts.join(" "), fill: "none", stroke: col, "stroke-width": width, "stroke-dasharray": dash });
      };

      if (Math.abs(c1) > 0.02) sampleWave((x) => c1 * Math.sin(x), "var(--vec-svg-blue)", "5 4", 1.8);
      if (Math.abs(c2) > 0.02) sampleWave((x) => c2 * Math.sin(2 * x), "var(--vec-svg-amber-stroke)", "5 4", 1.8);
      if (Math.abs(c3) > 0.02) sampleWave((x) => c3 * Math.sin(3 * x), "var(--vec-svg-violet)", "5 4", 1.8);
      sampleWave((x) => c1 * Math.sin(x) + c2 * Math.sin(2 * x) + c3 * Math.sin(3 * x), "var(--vec-svg-green)", "", 3.8);

      moveHandle(hC1, ox + w * 0.25, oy - c1 * scY);
      const l2 = Math.sqrt(Math.PI * (c1 * c1 + c2 * c2 + c3 * c3));
      ctx.status(`Parseval L² norm = √(π(c₁²+c₂²+c₃²)) = ${fmt(l2, 2)}`);
      addReadout(ctx, [
        ["(c₁, c₂, c₃)", `(${fmt(c1, 2)}, ${fmt(c2, 2)}, ${fmt(c3, 2)})`, "var(--vec-svg-green)"],
        ["⟨sin x, sin 2x⟩", "0.00 (Orthogonal)"],
        ["‖f‖_L²", fmt(l2, 2)],
      ]);
    }

    const waveChips = ctx.chipGroup([["sq", "Square Approx"], ["saw", "Sawtooth Approx"], ["pure", "Pure sin(x)"]], "sq", (val) => {
      if (val === "sq") { c1 = 1.2; c2 = 0.0; c3 = 0.4; }
      else if (val === "saw") { c1 = 1.0; c2 = -0.5; c3 = 0.33; }
      else { c1 = 1.0; c2 = 0.0; c3 = 0.0; }
      ctx.sfx.chime();
      render();
    });
    ctx.controls.append(waveChips);
    ctrlRow(ctx, [
      ctx.btn("c₂ ±", () => { c2 = c2 === 0 ? 0.5 : c2 > 0 ? -0.5 : 0; ctx.sfx.pop(); render(); }, { className: "vec-btn-amber" }),
      ctx.btn("c₃ ±", () => { c3 = c3 === 0 ? 0.4 : c3 > 0 ? -0.4 : 0; ctx.sfx.pop(); render(); }, { className: "vec-btn-violet" }),
    ]);

    render();
  }

  // 5.8: Quaternions & 3D Gimbal-Free Rotations
  function mountQuaternions3D(ctx) {
    const svg = ctx.svg("Unit quaternion rotating 3D coordinate frame without gimbal lock", "0 0 640 400");
    ctx.stage.append(svg);

    let theta = 0.9;
    let axis = [0.3, 0.9, 0.3];

    const ox = 320;
    const oy = 205;
    const sc = 115;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hAxis = ctx.handle(handleLayer, ox + axis[0] * sc, oy - axis[1] * sc, {
      color: "var(--vec-svg-violet)",
      r: 12,
      hitR: 25,
      label: "û",
      pulse: true,
      attrs: { "aria-label": "Drag quaternion rotation axis u" },
      onDrag: {
        onMove: (px, py) => {
          const ax = clamp((px - ox) / sc, -0.92, 0.92);
          const ay = clamp((oy - py) / sc, -0.92, 0.92);
          const r2 = ax * ax + ay * ay;
          const az = Math.sqrt(Math.max(0.02, 1 - Math.min(0.98, r2)));
          const n = Math.hypot(ax, ay, az);
          axis = [ax / n, ay / n, az / n];
          render();
        },
      },
    });

    function rotateByQuat(v, q) {
      const [w, x, y, z] = q;
      const vx = v[0], vy = v[1], vz = v[2];
      const tx = 2 * (y * vz - z * vy);
      const ty = 2 * (z * vx - x * vz);
      const tz = 2 * (x * vy - y * vx);
      return [
        vx + w * tx + (y * tz - z * ty),
        vy + w * ty + (z * tx - x * tz),
        vz + w * tz + (x * ty - y * tx),
      ];
    }

    const proj3 = (v) => [ox + (v[0] - v[2] * 0.35) * sc, oy - (v[1] - v[2] * 0.25) * sc];

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "var(--vec-svg-panel)", "fill-opacity": 0.4, stroke: "var(--vec-svg-grid)", "stroke-width": 2 });

      const c = Math.cos(theta * 0.5), s = Math.sin(theta * 0.5);
      const q = [c, axis[0] * s, axis[1] * s, axis[2] * s];

      const rx = rotateByQuat([1, 0, 0], q);
      const ry = rotateByQuat([0, 1, 0], q);
      const rz = rotateByQuat([0, 0, 1], q);

      drawArrow(ctx, drawLayer, ox, oy, ...proj3(axis), "var(--vec-svg-violet)", { width: 3.5, dash: "5 4" });
      drawArrow(ctx, drawLayer, ox, oy, ...proj3(rx), "var(--vec-svg-coral)", { width: 5.5 });
      drawArrow(ctx, drawLayer, ox, oy, ...proj3(ry), "var(--vec-svg-green)", { width: 5.5 });
      drawArrow(ctx, drawLayer, ox, oy, ...proj3(rz), "var(--vec-svg-blue)", { width: 5.5 });

      const outLbl = (v, txt, col) => {
        const [px, py] = proj3(v);
        const dx = px - ox, dy = py - oy;
        const d = Math.max(1, Math.hypot(dx, dy));
        placeLabel(ctx, drawLayer, px + (dx / d) * 16, py + (dy / d) * 16 + 4, txt, col);
      };
      outLbl(rx, "X'", "var(--vec-svg-coral)");
      outLbl(ry, "Y'", "var(--vec-svg-green)");
      outLbl(rz, "Z'", "var(--vec-svg-blue)");

      moveHandle(hAxis, ...proj3(axis));
      const deg = Math.round((theta * 180) / Math.PI);
      ctx.status(`q = ${fmt(c, 2)} + ${fmt(s, 2)}(${fmt(axis[0], 1)}i + ${fmt(axis[1], 1)}j + ${fmt(axis[2], 1)}k)`);
      addReadout(ctx, [
        ["Spin Angle θ", `${deg}°`, "var(--vec-svg-violet)"],
        ["‖q‖", "1.000 (Unit S³)", "var(--vec-svg-green)"],
        ["Half-Angle cos(θ/2)", fmt(c, 2)],
      ]);
    }

    const angChips = ctx.chipGroup([["0", "0°"], ["1.57", "90°"], ["3.14", "180°"], ["4.71", "270°"]], "0.9", (v) => { theta = Number(v); ctx.sfx.whoosh(); render(); });
    ctx.controls.append(angChips);
    ctrlRow(ctx, [ctx.btn("↻ +30° Spin", () => { theta = (theta + Math.PI / 6) % (Math.PI * 2); ctx.sfx.pop(); render(); }, { primary: true, className: "vec-btn-sky" })]);
    render();
  }

  S.registerUnit("vectors", "u5-fields-svd-quaternions", [
    {
      id: "vector-fields-div-curl",
      tier: "ug",
      icon: "🌀",
      title: "Vector Fields: Div & Curl",
      prompt: "Move the paddlewheel probe across sources, sinks, vortices, and saddles!",
      speech: {
        en: "Move the probe through the vector field to measure outward divergence and spinning curl!",
        fr: "Déplace la sonde dans le champ de vecteurs pour mesurer divergence et rotationnel !",
        zh: "在向量场中移动探测圆环，测量散度扩张和旋度打转！",
        yue: "喺向量場入面移動探測圓環，量度散度擴張同旋度打轉！",
      },
      biggerIdea: {
        summary: "Drop a tiny paddlewheel into flowing water: divergence asks whether more water leaks outward than enters, while curl measures whether the wheel spins!",
        formula: "div F = ∂F_x/∂x + ∂F_y/∂y,   curl F = ∂F_y/∂x − ∂F_x/∂y",
        note: "Divergence captures local source/sink flux density, while curl captures local vorticity.",
      },
      mount: (ctx) => mountVectorFieldsDivCurl(wrapCtx(ctx)),
    },
    {
      id: "line-integrals-potentials",
      tier: "ug",
      icon: "🗺️",
      title: "Line Integrals & Potentials",
      prompt: "Bend path A → M → B to test path-independence in conservative vs swirling fields!",
      speech: {
        en: "Bend the path from A to B and compare conservative hills against swirling fields!",
        fr: "Courbe le chemin de A à B pour comparer champ conservatif et champ tourbillonnaire !",
        zh: "弯折从 A 到 B 的路径，比较保守势场和旋涡场中线积分的差异！",
        yue: "屈曲由 A 去 B 嘅路徑，比較保守勢場同旋渦場入面線積分嘅分別！",
      },
      biggerIdea: {
        summary: "Climbing a mountain from base A to peak B gains the exact same elevation no matter how crooked your trail—that's a conservative gradient field!",
        formula: "∫_C ∇φ · dr = φ(B) − φ(A)",
        note: "By the Fundamental Theorem of Line Integrals, work depends only on endpoints iff curl F = 0 on a simply connected domain.",
      },
      mount: (ctx) => mountLineIntegrals(wrapCtx(ctx)),
    },
    {
      id: "flux-across-curves",
      tier: "ug",
      icon: "💧",
      title: "Flux Across Closed Curves",
      prompt: "Drag the loop center and radius to watch outward fluid flux ∮ F·n̂ ds match enclosed sources!",
      speech: {
        en: "Move and resize the closed loop to measure how much flow pours across its boundary!",
        fr: "Déplace et redimensionne la boucle fermée pour mesurer le flux sortant à travers le bord !",
        zh: "移动并缩放封闭圆环，看看穿过边界向外流出的总通量！",
        yue: "移動同縮放封閉圓環，睇下穿過邊界向外流出嘅總通量！",
      },
      biggerIdea: {
        summary: "Flow sliding tangentially along the rim adds zero flux, while flow piercing straight outward adds up to total interior source strength!",
        formula: "∮_∂Ω F · n̂ ds = ∬_Ω (∇ · F) dA",
        note: "Green's Flux Theorem (2D Divergence Theorem) equates total outward boundary flux to the integral of divergence inside.",
      },
      mount: (ctx) => mountFluxAcrossCurves(wrapCtx(ctx)),
    },
    {
      id: "eigen-2x2-maps",
      tier: "ug",
      icon: "🎯",
      title: "Eigenvalues & Eigenvectors",
      prompt: "Deform the 2×2 map and spin probe v until Av lands right on v's own direction!",
      speech: {
        en: "Drag the matrix columns and spin vector v to spot invariant eigenvector directions!",
        fr: "Déforme la matrice et fais tourner v pour repérer les directions propres invariantes !",
        zh: "拖动矩阵列向量并旋转向量 v，找出变换后方向保持不变的特征向量！",
        yue: "拉動矩陣列向量同旋轉向量 v，搵出變換之後方向不變嘅特徵向量！",
      },
      biggerIdea: {
        summary: "Most arrows get knocked sideways by a matrix A, but special eigenvectors stay on their exact own line—only stretching or flipping by eigenvalue λ!",
        formula: "A v = λ v,   det(A − λI) = 0",
        note: "Pure rotations have complex conjugate eigenvalues (no real invariant lines), while symmetric matrices always have orthogonal real eigenvectors.",
      },
      mount: (ctx) => mountEigen2x2Maps(wrapCtx(ctx)),
    },
    {
      id: "svd-stretch-directions",
      tier: "ms",
      icon: "🧬",
      title: "SVD Principal Stretches",
      prompt: "Deform the output ellipse and watch perpendicular input directions V map to principal axes UΣ!",
      speech: {
        en: "Watch the singular value decomposition turn perpendicular input axes into ellipse semi-axes!",
        fr: "Observe la décomposition SVD envoyer des axes perpendiculaires sur les demi-axes de l'ellipse !",
        zh: "观察奇异值分解怎样把相互垂直的输入方向映射到输出椭圆的主轴！",
        yue: "睇下奇異值分解點樣將互相垂直嘅輸入方向映射到輸出橢圓嘅主軸！",
      },
      biggerIdea: {
        summary: "Every linear map—even non-square or non-diagonalizable—turns a circle into an ellipse, sending one special orthogonal pair (v₁, v₂) to the ellipse's perpendicular semi-axes!",
        formula: "A = U Σ Vᵀ,   A vᵢ = σᵢ uᵢ",
        note: "Singular values σ₁ ≥ σ₂ ≥ 0 are square roots of eigenvalues of AᵀA; their ratio σ₁/σ₂ defines the 2-norm condition number.",
      },
      mount: (ctx) => mountSvdStretch(wrapCtx(ctx)),
    },
    {
      id: "banach-lp-unit-balls",
      tier: "ms",
      icon: "💎",
      title: "Banach L¹ / L² / L∞ Unit Balls",
      prompt: "Switch p = 0.5, 1, 2, 4, ∞ and drag v around the unit norm ball to compare distances!",
      speech: {
        en: "Switch p to morph the unit ball from diamond to circle to square and compare norms!",
        fr: "Change p pour transformer la boule unité du losange au cercle puis au carré !",
        zh: "切换 p 的取值，让单位球从菱形变成圆再变成正方形，比较不同范数！",
        yue: "切換 p 嘅數值，等單位球由菱形變成圓形再變成正方形，比較唔同範數！",
      },
      biggerIdea: {
        summary: "What does 'distance 1' look like? City blocks (L¹) draw a diamond, straight crow-flight (L²) draws a circle, and chess king moves (L∞) draw a square!",
        formula: "‖v‖_p = (|x|^p + |y|^p)^{1/p}   (p ≥ 1)",
        note: "Unit balls are convex iff p ≥ 1 (Minkowski triangle inequality holds); for 0 < p < 1 the star loses convexity.",
      },
      mount: (ctx) => mountBanachLpBalls(wrapCtx(ctx)),
    },
    {
      id: "fourier-function-vectors",
      tier: "ms",
      icon: "🎼",
      title: "Fourier Orthogonal Waves",
      prompt: "Dial harmonic weights c₁, c₂, c₃ to see sine waves add like perpendicular vectors!",
      speech: {
        en: "Adjust harmonic amplitudes to see sine waves combine like orthogonal vectors!",
        fr: "Ajuste les amplitudes harmoniques pour additionner des ondes comme des vecteurs orthogonaux !",
        zh: "调整各阶谐波系数，像合成正交向量一样合成方波和锯齿波！",
        yue: "調校各階諧波系數，好似合成正交向量咁合成方波同鋸齒波！",
      },
      biggerIdea: {
        summary: "Waves can be treated just like arrows! Two different sine harmonics have zero dot product over a full period, so their energies add by Pythagoras!",
        formula: "⟨f, g⟩ = ∫_{-π}^{π} f(x)g(x) dx,   ‖f‖² = π Σ cₙ²",
        note: "Fourier series decompose functions in the infinite-dimensional Hilbert space L²[-π, π] onto an orthogonal basis.",
      },
      mount: (ctx) => mountFourierFunctionVectors(wrapCtx(ctx)),
    },
    {
      id: "quaternions-3d-rotations",
      tier: "ms",
      icon: "🛰️",
      title: "Quaternions & 3D Spin",
      prompt: "Drag the 3D axis û and step rotation angle θ to spin smoothly without any gimbal lock!",
      speech: {
        en: "Aim the 3D unit axis and spin the quaternion frame smoothly without gimbal lock!",
        fr: "Oriente l'axe 3D et fais tourner le repère quaternionique sans blocage de cardan !",
        zh: "拖动三维旋转轴并改变角度，用单位四元数实现没有万向锁的平滑旋转！",
        yue: "拖動三維旋轉軸同改變角度，用單位四元數實現無萬向鎖嘅平滑旋轉！",
      },
      biggerIdea: {
        summary: "Euler angles can jam when two rings align, but a unit quaternion on the 4D sphere S³ stores axis û and half-angle θ/2 in one smooth spin!",
        formula: "q = cos(θ/2) + (u_x i + u_y j + u_z k) sin(θ/2),   v' = q v q⁻¹",
        note: "Unit quaternions form SU(2), the double cover of 3D rotations SO(3) (with q and −q representing the same rotation).",
      },
      mount: (ctx) => mountQuaternions3D(wrapCtx(ctx)),
    },
  ]);
})();
