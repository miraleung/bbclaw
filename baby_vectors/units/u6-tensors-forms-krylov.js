/* Unit 6 (MS): Tensors, Cauchy Stress, Contravariant/Covariant, Wedge, Hodge, Symplectic, Krylov & RKHS (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyVecKit;
  const { clamp, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, makeClip, drawGrid, drawArrow, placeLabel, callout } = K;

  // 6.1: Tensors as Multilinear Machines T(u, v) = uᵀ A v
  function mountTensorsMultilinear(ctx) {
    const svg = ctx.svg("Rank-2 tensor billet machine mapping two arrows u and v to scalar output", "0 0 640 400");
    ctx.stage.append(svg);

    let A = [1.5, 0.5, 0.5, -0.5];
    let u = [2.0, 1.0];
    let v = [1.2, 2.0];

    const ox = 230, oy = 210, sc = 42;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hu = ctx.handle(handleLayer, toPx(u[0]), toPy(u[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "u",
      attrs: { "aria-label": "Drag input vector u" },
      onDrag: { onMove: (px, py) => { u = [clamp((px - ox) / sc, -3.5, 3.5), clamp((oy - py) / sc, -3.0, 3.0)]; render(); } },
    });
    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 12,
      hitR: 25,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag input vector v" },
      onDrag: { onMove: (px, py) => { v = [clamp((px - ox) / sc, -3.5, 3.5), clamp((oy - py) / sc, -3.0, 3.0)]; render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -3, yMax: 3 });

      const av = [A[0] * v[0] + A[1] * v[1], A[2] * v[0] + A[3] * v[1]];
      const val = u[0] * av[0] + u[1] * av[1];
      const u2v = [2 * u[0], 2 * u[1]];
      const val2u = u2v[0] * av[0] + u2v[1] * av[1];

      drawArrow(ctx, drawLayer, ox, oy, toPx(av[0]), toPy(av[1]), "var(--vec-svg-violet)", { width: 4, dash: "5 4" });
      drawArrow(ctx, drawLayer, ox, oy, toPx(u[0]), toPy(u[1]), "var(--vec-svg-blue)", { width: 5.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--vec-svg-amber-stroke)", { width: 5.5 });
      placeLabel(ctx, drawLayer, toPx(av[0]) + 14, toPy(av[1]), "Av", "var(--vec-svg-violet)");

      // Right-hand Tensor Machine Card
      ctx.shape(drawLayer, "rect", { x: 422, y: 66, width: 196, height: 256, rx: 16, class: "vec-svg-panel", "stroke-width": 1.6 });
      placeLabel(ctx, drawLayer, 520, 96, "Tensor Machine T(u,v)", "var(--vec-svg-ink)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 520, 128, `[${fmt(A[0], 1)}, ${fmt(A[1], 1)}]`, "var(--vec-svg-muted)", "middle", 12);
      placeLabel(ctx, drawLayer, 520, 148, `[${fmt(A[2], 1)}, ${fmt(A[3], 1)}]`, "var(--vec-svg-muted)", "middle", 12);
      callout(ctx, drawLayer, 520, 200, `T(u, v) = ${fmt(val, 2)}`, { stroke: val >= 0 ? "var(--vec-svg-green)" : "var(--vec-svg-coral)", fontSize: 13.5 });
      placeLabel(ctx, drawLayer, 520, 250, `T(2u, v) = ${fmt(val2u, 2)}`, "var(--vec-svg-blue)", "middle", 12);
      placeLabel(ctx, drawLayer, 520, 274, "= 2 · T(u, v)", "var(--vec-svg-green)", "middle", 11.5);

      moveHandle(hu, toPx(u[0]), toPy(u[1]));
      moveHandle(hv, toPx(v[0]), toPy(v[1]));

      ctx.status(`T(u, v) = uᵀAv = ${fmt(val, 2)} · Bilinear in both slots!`);
      addReadout(ctx, [
        ["T(u, v)", fmt(val, 2), val >= 0 ? "var(--vec-svg-green)" : "var(--vec-svg-coral)"],
        ["T(2u, v)", fmt(val2u, 2), "var(--vec-svg-blue)"],
        ["Dual Av", `(${fmt(av[0], 2)}, ${fmt(av[1], 2)})`, "var(--vec-svg-violet)"],
      ]);
    }

    const matChips = ctx.chipGroup([["sym", "Symmetric"], ["skew", "Skew (Area)"], ["metric", "Identity g"]], "sym", (v) => {
      if (v === "sym") A = [1.5, 0.5, 0.5, -0.5];
      else if (v === "skew") A = [0, -1, 1, 0];
      else A = [1, 0, 0, 1];
      ctx.sfx.chime();
      render();
    });
    ctx.controls.append(matChips);
    render();
  }

  // 6.2: Cauchy Stress & Strain Ellipse
  function mountCauchyStress(ctx) {
    const svg = ctx.svg("Cauchy stress tensor mapping cut normal n-hat to traction vector t", "0 0 640 400");
    ctx.stage.append(svg);

    let sigX = 2.2, sigY = 0.8, tau = 0.9, cutAng = 0.5;
    const ox = 230, oy = 205, sc = 56;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hCut = ctx.handle(handleLayer, ox + Math.cos(cutAng) * sc * 1.4, oy - Math.sin(cutAng) * sc * 1.4, {
      color: "var(--vec-svg-violet)",
      r: 12,
      hitR: 25,
      label: "n̂",
      pulse: true,
      attrs: { "aria-label": "Rotate material cut normal n-hat" },
      onDrag: {
        onMove: (px, py) => {
          cutAng = Math.atan2(oy - py, px - ox);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: -3, yMax: 3, showLabels: false });

      // Stress ellipse locus t(theta)
      const pts = [];
      for (let i = 0; i <= 72; i++) {
        const th = (i / 72) * Math.PI * 2;
        const nx = Math.cos(th), ny = Math.sin(th);
        const tx = sigX * nx + tau * ny;
        const ty = tau * nx + sigY * ny;
        pts.push(`${fmt(ox + tx * sc, 1)},${fmt(oy - ty * sc, 1)}`);
      }
      ctx.shape(drawLayer, "polygon", { points: pts.join(" "), fill: "var(--vec-svg-amber-fill)", "fill-opacity": 0.4, stroke: "var(--vec-svg-amber-stroke)", "stroke-width": 2.2 });

      const nx = Math.cos(cutAng), ny = Math.sin(cutAng);
      const tx = sigX * nx + tau * ny;
      const ty = tau * nx + sigY * ny;
      const sigN = tx * nx + ty * ny;
      const tauS = -tx * ny + ty * nx;

      // Cut plane line perpendicular to n
      ctx.shape(drawLayer, "line", { x1: ox - ny * 70, y1: oy - nx * 70, x2: ox + ny * 70, y2: oy + nx * 70, stroke: "var(--vec-svg-ink)", "stroke-width": 3.5 });
      drawArrow(ctx, drawLayer, ox, oy, ox + nx * sc * 1.4, oy - ny * sc * 1.4, "var(--vec-svg-violet)", { width: 4 });
      drawArrow(ctx, drawLayer, ox, oy, ox + tx * sc, oy - ty * sc, "var(--vec-svg-coral)", { width: 5.5 });

      // Mohr's Circle on right
      const mCx = 515, mCy = 205, mSc = 42;
      const avg = 0.5 * (sigX + sigY);
      const rad = Math.hypot(0.5 * (sigX - sigY), tau);
      ctx.shape(drawLayer, "rect", { x: 422, y: 66, width: 194, height: 266, rx: 14, class: "vec-svg-panel", "stroke-width": 1.5 });
      placeLabel(ctx, drawLayer, 519, 92, "Mohr's Circle (σ_n, τ_s)", "var(--vec-svg-ink)", "middle", 11.5);
      ctx.shape(drawLayer, "line", { x1: 434, y1: mCy, x2: 604, y2: mCy, stroke: "var(--vec-svg-grid)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "circle", { cx: mCx, cy: mCy, r: Math.max(4, rad * mSc), fill: "var(--vec-svg-blue-fill)", stroke: "var(--vec-svg-blue)", "stroke-width": 2 });
      const ptX = mCx + (sigN - avg) * mSc;
      const ptY = mCy - tauS * mSc;
      ctx.shape(drawLayer, "circle", { cx: clamp(ptX, 434, 604), cy: clamp(ptY, 106, 318), r: 6, fill: "var(--vec-svg-coral)" });

      moveHandle(hCut, ox + nx * sc * 1.4, oy - ny * sc * 1.4);

      ctx.status(`Normal σ_n = ${fmt(sigN, 2)} · Shear τ_s = ${fmt(tauS, 2)}`);
      addReadout(ctx, [
        ["Traction t = σn̂", `(${fmt(tx, 2)}, ${fmt(ty, 2)})`, "var(--vec-svg-coral)"],
        ["Normal σ_n", fmt(sigN, 2), "var(--vec-svg-blue)"],
        ["Shear τ_s", fmt(tauS, 2), Math.abs(tauS) < 0.08 ? "var(--vec-svg-green)" : "var(--vec-svg-amber)"],
      ]);
    }

    const stressChips = ctx.chipGroup([["shear", "Pure Shear"], ["uniaxial", "Tension"], ["biaxial", "Combined"]], "biaxial", (v) => {
      if (v === "shear") { sigX = 1.2; sigY = -1.2; tau = 1.2; }
      else if (v === "uniaxial") { sigX = 2.4; sigY = 0; tau = 0; }
      else { sigX = 2.2; sigY = 0.8; tau = 0.9; }
      ctx.sfx.pop();
      render();
    });
    ctx.controls.append(stressChips);
    ctrlRow(ctx, [ctx.btn("Find Principal Axis (τ_s=0)", () => { cutAng = 0.5 * Math.atan2(2 * tau, sigX - sigY); ctx.sfx.win(); render(); }, { primary: true, className: "vec-btn-mint" })]);
    render();
  }

  // 6.3: Contravariant vs Covariant Basis Transforms
  function mountContravariantCovariant(ctx) {
    const svg = ctx.svg("Skewed lattice comparing contravariant components v^i and covariant projections v_i", "0 0 640 400");
    ctx.stage.append(svg);

    let e1 = [2.2, 0.3];
    let e2 = [1.0, 2.0];
    let v = [2.8, 2.0];

    const ox = 270, oy = 250, sc = 46;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const he2 = ctx.handle(handleLayer, toPx(e2[0]), toPy(e2[1]), {
      color: "var(--vec-svg-violet)",
      r: 11,
      hitR: 24,
      label: "e₂",
      attrs: { "aria-label": "Drag skewed basis vector e2" },
      onDrag: { onMove: (px, py) => { e2 = [clamp((px - ox) / sc, -2.5, 3.0), clamp((oy - py) / sc, 0.5, 3.5)]; render(); } },
    });
    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag vector v" },
      onDrag: { onMove: (px, py) => { v = [clamp((px - ox) / sc, -3.5, 4.5), clamp((oy - py) / sc, -2.0, 3.5)]; render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 5, yMin: -2, yMax: 4 });

      const det = e1[0] * e2[1] - e1[1] * e2[0];
      const safeD = Math.abs(det) < 0.15 ? 0.15 : det;
      // Contravariant v^i (parallelogram)
      const vSup1 = (v[0] * e2[1] - v[1] * e2[0]) / safeD;
      const vSup2 = (e1[0] * v[1] - e1[1] * v[0]) / safeD;
      // Covariant v_i = v · e_i
      const vSub1 = v[0] * e1[0] + v[1] * e1[1];
      const vSub2 = v[0] * e2[0] + v[1] * e2[1];

      // Parallel projection lines (contravariant)
      const p1 = [vSup1 * e1[0], vSup1 * e1[1]];
      const p2 = [vSup2 * e2[0], vSup2 * e2[1]];
      ctx.shape(drawLayer, "line", { x1: toPx(p1[0]), y1: toPy(p1[1]), x2: toPx(v[0]), y2: toPy(v[1]), stroke: "var(--vec-svg-amber-stroke)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "line", { x1: toPx(p2[0]), y1: toPy(p2[1]), x2: toPx(v[0]), y2: toPy(v[1]), stroke: "var(--vec-svg-violet)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });

      // Perpendicular drop to e1 (covariant)
      const e1Len2 = e1[0] * e1[0] + e1[1] * e1[1];
      const perpFoot = [(vSub1 / e1Len2) * e1[0], (vSub1 / e1Len2) * e1[1]];
      ctx.shape(drawLayer, "line", { x1: toPx(v[0]), y1: toPy(v[1]), x2: toPx(perpFoot[0]), y2: toPy(perpFoot[1]), stroke: "var(--vec-svg-green)", "stroke-width": 2.2, "stroke-dasharray": "3 3" });

      drawArrow(ctx, drawLayer, ox, oy, toPx(e1[0]), toPy(e1[1]), "var(--vec-svg-amber-stroke)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(e2[0]), toPy(e2[1]), "var(--vec-svg-violet)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--vec-svg-blue)", { width: 5.5 });

      moveHandle(he2, toPx(e2[0]), toPy(e2[1]));
      moveHandle(hv, toPx(v[0]), toPy(v[1]));

      const isOrtho = Math.abs(e1[0] * e2[0] + e1[1] * e2[1]) < 0.12 && Math.abs(Math.hypot(...e1) - 1) < 0.2;
      ctx.status(isOrtho ? "Orthonormal! Contravariant v^i = Covariant v_i!" : `Skewed frame: v^1=${fmt(vSup1, 2)} ≠ v_1=${fmt(vSub1, 2)}`);
      addReadout(ctx, [
        ["Contravariant (v¹, v²)", `(${fmt(vSup1, 2)}, ${fmt(vSup2, 2)})`, "var(--vec-svg-amber)"],
        ["Covariant (v₁, v₂)", `(${fmt(vSub1, 2)}, ${fmt(vSub2, 2)})`, "var(--vec-svg-green)"],
        ["Metric g₁₂ = e₁·e₂", fmt(e1[0] * e2[0] + e1[1] * e2[1], 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Orthonormal Frame", () => { e1 = [1, 0]; e2 = [0, 1]; ctx.sfx.win(); render(); }, { primary: true, className: "vec-btn-mint" }),
      ctx.btn("Skewed Frame", () => { e1 = [2.2, 0.3]; e2 = [1.0, 2.0]; ctx.sfx.pop(); render(); }, { className: "vec-btn-violet" }),
    ]);
    render();
  }

  // 6.4: Exterior Wedge Products u ∧ v
  function mountExteriorWedge(ctx) {
    const svg = ctx.svg("Exterior 2-form bivector u wedge v with oriented curl loop", "0 0 640 400");
    ctx.stage.append(svg);

    let u = [2.6, 0.4];
    let v = [0.8, 2.2];

    const ox = 320, oy = 210, sc = 44;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hu = ctx.handle(handleLayer, toPx(u[0]), toPy(u[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "u",
      attrs: { "aria-label": "Drag vector u" },
      onDrag: { onMove: (px, py) => { u = [clamp((px - ox) / sc, -4.5, 4.5), clamp((oy - py) / sc, -3.2, 3.2)]; render(); } },
    });
    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 12,
      hitR: 25,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag vector v" },
      onDrag: { onMove: (px, py) => { v = [clamp((px - ox) / sc, -4.5, 4.5), clamp((oy - py) / sc, -3.2, 3.2)]; render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 3 });

      const w = u[0] * v[1] - u[1] * v[0];
      const zero = Math.abs(w) < 0.08;
      const col = zero ? "var(--vec-svg-violet)" : w > 0 ? "var(--vec-svg-green)" : "var(--vec-svg-coral)";
      const fill = zero ? "var(--vec-svg-violet-fill)" : w > 0 ? "var(--vec-svg-green-fill)" : "var(--vec-svg-coral-fill)";

      ctx.shape(drawLayer, "polygon", { points: `${ox},${oy} ${toPx(u[0])},${toPy(u[1])} ${toPx(u[0] + v[0])},${toPy(u[1] + v[1])} ${toPx(v[0])},${toPy(v[1])}`, fill, stroke: col, "stroke-width": 2.4 });

      // Orientation arc inside bivector center
      const cx = toPx((u[0] + v[0]) * 0.5), cy = toPy((u[1] + v[1]) * 0.5);
      if (!zero) {
        const dir = w > 0 ? 0 : 1;
        ctx.shape(drawLayer, "path", { d: `M ${cx + 16} ${cy} A 16 16 0 1 ${dir} ${cx} ${cy + (w > 0 ? -16 : 16)}`, fill: "none", stroke: col, "stroke-width": 3 });
      }

      drawArrow(ctx, drawLayer, ox, oy, toPx(u[0]), toPy(u[1]), "var(--vec-svg-blue)", { width: 5.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--vec-svg-amber-stroke)", { width: 5.5 });

      moveHandle(hu, toPx(u[0]), toPy(u[1]));
      moveHandle(hv, toPx(v[0]), toPy(v[1]));

      ctx.status(zero ? "u ∧ v = 0! Parallel 1-vectors wedge to zero!" : `u ∧ v = ${fmt(w, 2)} (e₁ ∧ e₂) · ${w > 0 ? "CCW +" : "CW −"}`, zero ? "warn" : w > 0 ? "good" : "danger");
      addReadout(ctx, [
        ["Wedge u ∧ v", `${fmt(w, 2)} e₁∧e₂`, col],
        ["Antisymmetry v ∧ u", `${fmt(-w, 2)} e₁∧e₂`],
        ["Self Wedge u ∧ u", "0.00"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⇄ Swap u ↔ v (Flip Sign)", () => { [u, v] = [v, u]; ctx.sfx.whoosh(); render(); }, { primary: true, className: "vec-btn-violet" }),
      ctx.btn("Parallel u ∧ u = 0", () => { v = [u[0] * 0.8, u[1] * 0.8]; ctx.sfx.boing(); render(); }, { className: "vec-btn-amber" }),
    ]);
    render();
  }

  // 6.5: Hodge Dual ★ Operator
  function mountHodgeDualStar(ctx) {
    const svg = ctx.svg("Hodge star operator rotating 1-forms by 90 degrees in 2D and converting 2-blades to normals in 3D", "0 0 640 400");
    ctx.stage.append(svg);

    let alpha = [2.4, 1.2];
    let dim = "2d";

    const ox = 320, oy = 205, sc = 48;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hA = ctx.handle(handleLayer, toPx(alpha[0]), toPy(alpha[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag 1-form alpha" },
      onDrag: { onMove: (px, py) => { alpha = [clamp((px - ox) / sc, -3.5, 3.5), clamp((oy - py) / sc, -2.8, 2.8)]; render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -3, yMax: 3 });

      const star = [-alpha[1], alpha[0]];
      const starStar = [-star[1], star[0]]; // ★(★α) = -α in 2D!

      drawArrow(ctx, drawLayer, ox, oy, toPx(alpha[0]), toPy(alpha[1]), "var(--vec-svg-blue)", { width: 5.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(star[0]), toPy(star[1]), "var(--vec-svg-green)", { width: 5.5 });
      if (dim === "2d2") {
        drawArrow(ctx, drawLayer, ox, oy, toPx(starStar[0]), toPy(starStar[1]), "var(--vec-svg-coral)", { width: 4.5, dash: "5 4" });
        placeLabel(ctx, drawLayer, toPx(starStar[0]) - 14, toPy(starStar[1]), "★★α = −α", "var(--vec-svg-coral)");
      }
      placeLabel(ctx, drawLayer, toPx(star[0]) + 14, toPy(star[1]) - 10, "★α", "var(--vec-svg-green)");

      // Orthogonality square
      const len = Math.max(0.2, Math.hypot(alpha[0], alpha[1]));
      const u1 = [alpha[0] / len, alpha[1] / len], u2 = [-u1[1], u1[0]], sz = 11;
      ctx.shape(drawLayer, "polyline", {
        points: `${(ox + u1[0] * sz).toFixed(1)},${(oy - u1[1] * sz).toFixed(1)} ${(ox + (u1[0] + u2[0]) * sz).toFixed(1)},${(oy - (u1[1] + u2[1]) * sz).toFixed(1)} ${(ox + u2[0] * sz).toFixed(1)},${(oy - u2[1] * sz).toFixed(1)}`,
        fill: "none",
        stroke: "var(--vec-svg-green)",
        "stroke-width": 2,
      });

      moveHandle(hA, toPx(alpha[0]), toPy(alpha[1]));

      const norm2 = alpha[0] * alpha[0] + alpha[1] * alpha[1];
      ctx.status(dim === "2d2" ? "Applying ★ twice flips sign on 1-forms in ℝ²: ★★α = −α!" : `★(${fmt(alpha[0], 1)}dx + ${fmt(alpha[1], 1)}dy) = ${fmt(-alpha[1], 1)}dx + ${fmt(alpha[0], 1)}dy`);
      addReadout(ctx, [
        ["1-form α", `${fmt(alpha[0], 1)}dx + ${fmt(alpha[1], 1)}dy`, "var(--vec-svg-blue)"],
        ["Hodge Dual ★α", `${fmt(star[0], 1)}dx + ${fmt(star[1], 1)}dy`, "var(--vec-svg-green)"],
        ["α ∧ ★α", `${fmt(norm2, 2)} dx∧dy`],
      ]);
    }

    const chips = ctx.chipGroup([["2d", "★α (+90°)"], ["2d2", "★★α = −α"]], "2d", (v) => { dim = v; ctx.sfx.chime(); render(); });
    ctx.controls.append(chips);
    render();
  }

  // 6.6: Symplectic Skew-Inner Products ω(u, v)
  function mountSymplecticSkew(ctx) {
    const svg = ctx.svg("Hamiltonian phase space showing area preservation under symplectic shear", "0 0 640 400");
    ctx.stage.append(svg);

    let shear = 0.0;
    let u = [2.0, 0.4];
    let v = [0.4, 2.0];

    const ox = 320, oy = 210, sc = 44;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hu = ctx.handle(handleLayer, toPx(u[0]), toPy(u[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "u",
      attrs: { "aria-label": "Drag phase vector u" },
      onDrag: { onMove: (px, py) => { u = [clamp((px - ox) / sc, -4, 4), clamp((oy - py) / sc, -3, 3)]; render(); } },
    });
    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 12,
      hitR: 25,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag phase vector v" },
      onDrag: { onMove: (px, py) => { v = [clamp((px - ox) / sc, -4, 4), clamp((oy - py) / sc, -3, 3)]; render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 3 });

      // Apply symplectic shear M = [[1, shear], [0, 1]] to compare!
      const tu = [u[0] + shear * u[1], u[1]];
      const tv = [v[0] + shear * v[1], v[1]];

      ctx.shape(drawLayer, "polygon", { points: `${ox},${oy} ${toPx(tu[0])},${toPy(tu[1])} ${toPx(tu[0] + tv[0])},${toPy(tu[1] + tv[1])} ${toPx(tv[0])},${toPy(tv[1])}`, fill: "var(--vec-svg-violet-fill)", stroke: "var(--vec-svg-violet)", "stroke-width": 2.2 });

      drawArrow(ctx, drawLayer, ox, oy, toPx(tu[0]), toPy(tu[1]), "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(tv[0]), toPy(tv[1]), "var(--vec-svg-amber-stroke)", { width: 5 });

      const omega0 = u[0] * v[1] - u[1] * v[0];
      const omegaT = tu[0] * tv[1] - tu[1] * tv[0];
      const dotT = tu[0] * tv[0] + tu[1] * tv[1];

      moveHandle(hu, toPx(u[0]), toPy(u[1]));
      moveHandle(hv, toPx(v[0]), toPy(v[1]));

      ctx.status(`Symplectic shear t=${fmt(shear, 1)}: ω(Mu, Mv) = ${fmt(omegaT, 2)} invariant, while dot changes!`, "good");
      addReadout(ctx, [
        ["Symplectic ω(u,v)", fmt(omega0, 2), "var(--vec-svg-violet)"],
        ["Sheared ω(Mu,Mv)", fmt(omegaT, 2), "var(--vec-svg-green)"],
        ["Dot (Mu)·(Mv)", fmt(dotT, 2), "var(--vec-svg-coral)"],
      ]);
    }

    const sChips = ctx.chipGroup([["0", "t = 0.0"], ["0.5", "Shear +0.5"], ["1.0", "Shear +1.0"], ["-0.8", "Shear −0.8"]], "0", (val) => { shear = Number(val); ctx.sfx.pop(); render(); });
    ctx.controls.append(sChips);
    render();
  }

  // 6.7: Krylov Subspace Projections K_k(A, b)
  function mountKrylovSubspace(ctx) {
    const svg = ctx.svg("Krylov subspace iterates b, Ab, A squared b converging toward dominant eigenvector", "0 0 640 400");
    ctx.stage.append(svg);

    let b = [1.5, 2.2];
    let kStep = 3;
    const A = [[1.25, 0.2], [0.2, 0.75]]; // dominant eigen along ~[0.93, 0.37]

    const ox = 320, oy = 215, sc = 56;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hb = ctx.handle(handleLayer, toPx(b[0]), toPy(b[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag seed vector b" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp((px - ox) / sc, -3.5, 3.5);
          const ny = clamp((oy - py) / sc, -2.5, 2.8);
          if (Math.hypot(nx, ny) < 0.4) return;
          b = [nx, ny];
          render();
        },
      },
    });

    function mulA(v) {
      return [A[0][0] * v[0] + A[0][1] * v[1], A[1][0] * v[0] + A[1][1] * v[1]];
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -3, yMax: 3 });

      // Dominant eigenline
      const angEig = 0.5 * Math.atan2(2 * A[0][1], A[0][0] - A[1][1]);
      const ex = Math.cos(angEig), ey = Math.sin(angEig);
      ctx.shape(drawLayer, "line", { x1: toPx(-ex * 4), y1: toPy(-ey * 4), x2: toPx(ex * 4), y2: toPy(ey * 4), stroke: "var(--vec-svg-green)", "stroke-width": 2, "stroke-dasharray": "6 4", opacity: 0.7 });

      let cur = [...b];
      const cols = ["var(--vec-svg-blue)", "var(--vec-svg-amber-stroke)", "var(--vec-svg-violet)", "var(--vec-svg-coral)", "var(--vec-svg-green)"];
      for (let i = 0; i < kStep; i++) {
        drawArrow(ctx, drawLayer, ox, oy, toPx(cur[0]), toPy(cur[1]), cols[i % cols.length], { width: i === kStep - 1 ? 5.5 : 3.5, opacity: i === kStep - 1 ? 1 : 0.6 });
        if (i < kStep - 1) cur = mulA(cur);
      }

      const len = Math.max(0.1, Math.hypot(cur[0], cur[1]));
      const cosErr = Math.abs((cur[0] * ex + cur[1] * ey) / len);

      moveHandle(hb, toPx(b[0]), toPy(b[1]));
      ctx.status(`Krylov step k=${kStep}: alignment with dominant eigenvector = ${fmt(cosErr * 100, 1)}%`);
      addReadout(ctx, [
        ["Subspace Dim k", String(kStep), "var(--vec-svg-violet)"],
        ["Latest A^{k−1}b", `(${fmt(cur[0], 2)}, ${fmt(cur[1], 2)})`, "var(--vec-svg-green)"],
        ["Eigen Alignment", `${fmt(cosErr * 100, 1)}%`],
      ]);
    }

    const kChips = ctx.chipGroup([["1", "k = 1"], ["2", "k = 2"], ["3", "k = 3"], ["4", "k = 4"], ["5", "k = 5"]], "3", (v) => { kStep = Number(v); ctx.sfx.pop(); render(); });
    ctx.controls.append(kChips);
    render();
  }

  // 6.8: Reproducing Kernel Hilbert Arrows (RKHS)
  function mountRkhsKernelArrows(ctx) {
    const svg = ctx.svg("RKHS reproducing kernel bumps combining into smooth regression curve", "0 0 640 400");
    ctx.stage.append(svg);

    let xQuery = 0.4;
    let sigma = 0.85;
    const data = [
      { x: -2.2, alpha: 0.9 },
      { x: -0.6, alpha: -0.7 },
      { x: 1.0, alpha: 1.2 },
      { x: 2.3, alpha: -0.6 },
    ];

    const ox = 320, oy = 225, scX = 82, scY = 85;
    const toPx = (x) => ox + x * scX;
    const toPy = (y) => oy - y * scY;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const kFn = (a, b) => Math.exp(-((a - b) * (a - b)) / (2 * sigma * sigma));
    const fEval = (x) => data.reduce((s, d) => s + d.alpha * kFn(d.x, x), 0);

    const hQ = ctx.handle(handleLayer, toPx(xQuery), toPy(fEval(xQuery)), {
      color: "var(--vec-svg-green)",
      r: 13,
      hitR: 26,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag query point x along RKHS curve" },
      onDrag: {
        onMove: (px) => {
          xQuery = clamp((px - ox) / scX, -2.8, 2.8);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: scX, sy: scY, xMin: -3, xMax: 3, yMin: -1, yMax: 2, showLabels: false });

      // Basis bumps alpha_i k(x_i, x)
      for (const d of data) {
        const pts = [];
        for (let i = 0; i <= 80; i++) {
          const xi = -3 + (i / 80) * 6;
          pts.push(`${fmt(toPx(xi), 1)},${fmt(toPy(d.alpha * kFn(d.x, xi)), 1)}`);
        }
        ctx.shape(drawLayer, "polyline", { points: pts.join(" "), fill: "none", stroke: "var(--vec-svg-blue)", "stroke-width": 1.6, "stroke-dasharray": "4 4", opacity: 0.65 });
        ctx.shape(drawLayer, "circle", { cx: toPx(d.x), cy: toPy(d.alpha), r: 5, fill: "var(--vec-svg-amber-stroke)" });
      }

      // Total f(x)
      const fPts = [];
      for (let i = 0; i <= 100; i++) {
        const xi = -3 + (i / 100) * 6;
        fPts.push(`${fmt(toPx(xi), 1)},${fmt(toPy(fEval(xi)), 1)}`);
      }
      ctx.shape(drawLayer, "polyline", { points: fPts.join(" "), fill: "none", stroke: "var(--vec-svg-green)", "stroke-width": 3.8 });

      const fy = fEval(xQuery);
      drawArrow(ctx, drawLayer, toPx(xQuery), oy, toPx(xQuery), toPy(fy), "var(--vec-svg-violet)", { width: 4 });
      moveHandle(hQ, toPx(xQuery), toPy(fy));

      const rkhsNorm = Math.sqrt(
        data.reduce((s1, a) => s1 + data.reduce((s2, b) => s2 + a.alpha * b.alpha * kFn(a.x, b.x), 0), 0),
      );
      ctx.status(`f(${fmt(xQuery, 2)}) = ⟨f, k(x, ·)⟩_H = ${fmt(fy, 2)}`);
      addReadout(ctx, [
        ["Query f(x)", fmt(fy, 3), "var(--vec-svg-green)"],
        ["Bandwidth σ", fmt(sigma, 2)],
        ["RKHS Norm ‖f‖_H", fmt(rkhsNorm, 2)],
      ]);
    }

    const sigChips = ctx.chipGroup([["0.45", "Sharp σ=0.45"], ["0.85", "Smooth σ=0.85"], ["1.5", "Wide σ=1.5"]], "0.85", (v) => { sigma = Number(v); ctx.sfx.pop(); render(); });
    ctx.controls.append(sigChips);
    render();
  }

  S.registerUnit("vectors", "u6-tensors-forms-krylov", [
    {
      id: "tensors-multilinear-machines",
      tier: "ms",
      icon: "🎛️",
      title: "Tensors as Multilinear Machines",
      prompt: "Feed two arrows u and v into T(u, v) = uᵀAv and test linearity in each slot!",
      speech: {
        en: "Drag input arrows u and v into the tensor machine and watch linearity scale both slots!",
        fr: "Fais glisser u et v dans la machine tensorielle pour tester sa bilinéarité !",
        zh: "拖动输入箭头 u 和 v 进入张量机器，观察两个插槽各自保持的线性性质！",
        yue: "拉動輸入箭嘴 u 同 v 入去張量機器，睇下兩個插槽各自保持嘅線性性質！",
      },
      biggerIdea: {
        summary: "A rank-2 tensor is a two-slot machine that eats two arrows u and v and spits out one number—doubling either arrow always doubles the output!",
        formula: "T(u, v) = uᵀ A v = Σᵢⱼ Aᵢⱼ uᵢ vⱼ",
        note: "Bilinear forms represent (0, 2)-tensors; symmetric positive-definite matrices A define Riemannian metrics g(u, v).",
      },
      mount: (ctx) => mountTensorsMultilinear(wrapCtx(ctx)),
    },
    {
      id: "cauchy-stress-strain",
      tier: "ms",
      icon: "🧱",
      title: "Cauchy Stress Ellipse",
      prompt: "Rotate the cut normal n̂ to trace normal & shear traction around Mohr's circle!",
      speech: {
        en: "Rotate the cut normal n-hat to watch normal pressure and shear traction trace Mohr's circle!",
        fr: "Fais tourner la normale n pour tracer contraintes normales et cisaillement sur le cercle de Mohr !",
        zh: "旋转截面法向量，观察正应力和剪应力在莫尔圆与应力椭圆上的轨迹！",
        yue: "旋轉截面法向量，睇下正應力同剪應力喺莫爾圓同應力橢圓上面嘅軌跡！",
      },
      biggerIdea: {
        summary: "Slice through a squeezed metal bar at any angle n̂: the symmetric Cauchy stress tensor turns your slice normal into the exact push-and-slide traction force!",
        formula: "t = σ n̂,   σ_n = n̂ᵀ σ n̂",
        note: "Because σ = σᵀ is symmetric, principal axes are orthogonal and extreme normal stresses occur where shear τ_s = 0.",
      },
      mount: (ctx) => mountCauchyStress(wrapCtx(ctx)),
    },
    {
      id: "contravariant-covariant-basis",
      tier: "ms",
      icon: "🕸️",
      title: "Contravariant vs Covariant",
      prompt: "Drag skewed basis e₂ and arrow v to compare parallel coordinates v^i with dot projections v_i!",
      speech: {
        en: "Compare contravariant parallel components against covariant dot-product projections on a skewed grid!",
        fr: "Compare composantes contravariantes parallèles et projections covariantes sur une grille oblique !",
        zh: "在斜坐标系中拖动箭头，比较逆变平行分量和协变垂直投影分量！",
        yue: "喺斜坐標系入面拉動箭嘴，比較逆變平行分量同協變垂直投影分量！",
      },
      biggerIdea: {
        summary: "In a square grid, walking parallel to axes matches dropping perpendicular shadows. Tilt the grid and they split into contravariant v^i and covariant v_i!",
        formula: "v = vⁱ eᵢ,   vᵢ = v · eᵢ = gᵢⱼ vʲ",
        note: "The metric tensor gᵢⱼ = eᵢ · eⱼ raises and lowers indices between tangent vectors and dual covectors.",
      },
      mount: (ctx) => mountContravariantCovariant(wrapCtx(ctx)),
    },
    {
      id: "exterior-wedge-products",
      tier: "ms",
      icon: "🔪",
      title: "Exterior Wedge Product u ∧ v",
      prompt: "Drag u and v to orient the 2-blade u ∧ v—swap them to flip sign or collapse parallel arrows!",
      speech: {
        en: "Drag u and v to orient the exterior wedge product and watch swapping them flip its sign!",
        fr: "Déplace u et v pour orienter le produit extérieur et voir l'échange inverser son signe !",
        zh: "拖动 u 和 v 构造外积二形式，交换两个箭头就会翻转有向面积的符号！",
        yue: "拉動 u 同 v 構造外積二形式，交換兩個箭嘴就會反轉有向面積嘅符號！",
      },
      biggerIdea: {
        summary: "The wedge product u ∧ v builds an oriented diamond tile directly out of two arrows—no cross-product right-hand dimension needed!",
        formula: "u ∧ v = −v ∧ u,   u ∧ u = 0",
        note: "Exterior algebra Λ(V) generalizes signed areas and volumes cleanly to any dimension n without relying on 3D cross products.",
      },
      mount: (ctx) => mountExteriorWedge(wrapCtx(ctx)),
    },
    {
      id: "hodge-dual-star",
      tier: "ms",
      icon: "⭐",
      title: "Hodge Dual ★ Operator",
      prompt: "Spin 1-form α and inspect its orthogonal Hodge dual ★α (and watch ★★α = −α in 2D)!",
      speech: {
        en: "Drag 1-form alpha and watch the Hodge star turn it by ninety degrees to its orthogonal dual!",
        fr: "Déplace la 1-forme alpha et observe l'opérateur étoile de Hodge la tourner de 90 degrés !",
        zh: "拖动 1-形式 α，看看霍奇星算子怎样把它旋转九十度并满足两次对偶变负号！",
        yue: "拉動 1-形式 α，睇下霍奇星算子點樣將佢旋轉九十度而且做兩次會變負號！",
      },
      biggerIdea: {
        summary: "In flat 2D, the Hodge star turns every arrow by a crisp ninety-degree quarter turn—do it twice and you point straight backward!",
        formula: "★dx = dy,   ★dy = −dx,   ★(★α) = (−1)^{k(n−k)} α",
        note: "The Hodge star pairs k-forms with (n−k)-forms via an inner product and orientation volume form.",
      },
      mount: (ctx) => mountHodgeDualStar(wrapCtx(ctx)),
    },
    {
      id: "symplectic-skew-inner",
      tier: "ms",
      icon: "⏳",
      title: "Symplectic Skew-Inner ω(u,v)",
      prompt: "Apply symplectic shears to phase arrows u and v—watch area ω(u, v) stay strictly locked!",
      speech: {
        en: "Apply phase-space shears and see symplectic area stay strictly conserved while dot products warp!",
        fr: "Applique des cisaillements symplectiques et vois l'aire ω rester constante alors que le produit scalaire change !",
        zh: "对相空间施加辛剪切变换，看看辛面积 ω 严格守恒而欧氏点积却发生改变！",
        yue: "對相空間施加辛剪切變換，睇下辛面積 ω 嚴格守恆但歐氏點積卻會改變！",
      },
      biggerIdea: {
        summary: "In Hamiltonian physics, length and angles stretch wildly over time—yet symplectic area ω(u, v) stays locked forever by Liouville's theorem!",
        formula: "ω(u, v) = uᵀ J v,   J = [[0, 1], [−1, 0]]",
        note: "Symplectic matrices satisfy Mᵀ J M = J, forming the Lie group Sp(2n, ℝ) preserving phase-space volume.",
      },
      mount: (ctx) => mountSymplecticSkew(wrapCtx(ctx)),
    },
    {
      id: "krylov-subspace-projection",
      tier: "ms",
      icon: "📡",
      title: "Krylov Subspace K_k(A, b)",
      prompt: "Step k = 1..5 and drag seed b to watch powers A^k b lock onto the dominant eigenline!",
      speech: {
        en: "Step k forward to watch repeated powers of A pull seed vector b toward the dominant eigenvector!",
        fr: "Augmente k pour voir les puissances de A aligner le vecteur b sur la direction propre dominante !",
        zh: "逐步增加 k，观察矩阵幂次序列怎样把初始向量 b 拉向主特征向量方向！",
        yue: "逐步增加 k，睇下矩陣冪次序列點樣將初始向量 b 拉去主特徵向量方向！",
      },
      biggerIdea: {
        summary: "Multiply a seed arrow b by matrix A again and again: the Krylov family {b, Ab, A²b, …} naturally amplifies the strongest stretch direction!",
        formula: "K_k(A, b) = span{b, Ab, A²b, …, A^{k−1}b}",
        note: "Arnoldi, Lanczos, GMRES, and Conjugate Gradient project giant linear systems onto tiny Krylov subspaces.",
      },
      mount: (ctx) => mountKrylovSubspace(wrapCtx(ctx)),
    },
    {
      id: "rkhs-kernel-arrows",
      tier: "ms",
      icon: "🌸",
      title: "RKHS Kernel Feature Arrows",
      prompt: "Drag query x across weighted kernel bumps k(x_i, ·) to feel infinite-dimensional dot products!",
      speech: {
        en: "Slide query x across smooth kernel bumps that represent inner products in function space!",
        fr: "Fais glisser x sur les bosses du noyau pour explorer les produits scalaires en espace de Hilbert !",
        zh: "在核函数鼓包间拖动查询点 x，感受再生核希尔伯特空间里的光滑函数内积！",
        yue: "喺核函數隆起之間拉動查詢點 x，感受再生核希爾伯特空間入面嘅光滑函數內積！",
      },
      biggerIdea: {
        summary: "Every point x wears its own bell-shaped kernel arrow k(x, ·)—evaluating a smooth function f(x) is just taking a dot product with that kernel arrow!",
        formula: "f(x) = ⟨f, k(x, ·)⟩_H = Σ αᵢ k(xᵢ, x)",
        note: "By the Representer Theorem, regularized empirical risk minimizers in an RKHS always lie in the finite span of training kernels.",
      },
      mount: (ctx) => mountRkhsKernelArrows(wrapCtx(ctx)),
    },
  ]);
})();
