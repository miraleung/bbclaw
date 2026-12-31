/* Unit 4 (Undergraduate): Four Fundamental Subspaces, LU, QR, SVD, Spectral, SPD, Pseudoinverse, Jordan & Hermitian (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyLAKit;
  const EG = window.StemEngines?.geometry;
  const {
    clamp,
    safeDiv,
    fmt,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    pathFromPoints,
    drawGrid,
    drawArrow,
    placeLabel,
    callout,
    drawMatrixCard,
  } = K;

  // 4.1: Four Fundamental Subspaces
  function mountFourFundamentalSubspaces(ctx) {
    const svg = ctx.svg("Strang's Four Fundamental Subspaces: row space orthogonal to nullspace mapping to column space orthogonal to left nullspace", "0 0 640 400");
    ctx.stage.append(svg);

    // Rank-1 matrix A = [[1.2, 0.6], [0.6, 0.3]] -> Row space along (2,1), Nullspace along (-1,2)
    // Col space along (2,1), Left nullspace along (-1,2)
    let x = [1.4, 0.7];
    let rank1 = true;

    const oxL = 165, oyL = 212, oxR = 475, oyR = 212, sc = 44;
    const toL = (vx, vy) => [oxL + vx * sc, oyL - vy * sc];
    const toR = (vx, vy) => [oxR + vx * sc, oyR - vy * sc];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hx = ctx.handle(handleLayer, ...toL(...x), {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag input vector x in domain R2" },
      onDrag: {
        onMove: (px, py) => {
          x = [clamp(Math.round(((px - oxL) / sc) * 10) / 10, -2.5, 2.5), clamp(Math.round(((oyL - py) / sc) * 10) / 10, -2.0, 2.0)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 22, y: 30, width: 286, height: 344, rx: 16, class: "la-svg-panel", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "rect", { x: 332, y: 30, width: 286, height: 344, rx: 16, class: "la-svg-panel", "stroke-width": 1.4 });

      placeLabel(ctx, drawLayer, 165, 52, "Domain: C(Aᵀ) ⊕ N(A)", "var(--la-svg-ink)", "middle", 13);
      placeLabel(ctx, drawLayer, 475, 52, "Codomain: C(A) ⊕ N(Aᵀ)", "var(--la-svg-ink)", "middle", 13);

      // Axes inside both panels
      ctx.shape(drawLayer, "line", { x1: 38, y1: oyL, x2: 292, y2: oyL, stroke: "var(--la-svg-grid)", "stroke-width": 1.3 });
      ctx.shape(drawLayer, "line", { x1: oxL, y1: 68, x2: oxL, y2: 356, stroke: "var(--la-svg-grid)", "stroke-width": 1.3 });
      ctx.shape(drawLayer, "line", { x1: 348, y1: oyR, x2: 602, y2: oyR, stroke: "var(--la-svg-grid)", "stroke-width": 1.3 });
      ctx.shape(drawLayer, "line", { x1: oxR, y1: 68, x2: oxR, y2: 356, stroke: "var(--la-svg-grid)", "stroke-width": 1.3 });

      const A = rank1 ? [1.2, 0.6, 0.8, 0.4] : [1.1, 0.2, 0.2, 0.9];
      const ax = [A[0] * x[0] + A[1] * x[1], A[2] * x[0] + A[3] * x[1]];

      if (rank1) {
        // Row space u_r = (2,1)/sqrt(5), Nullspace u_n = (-1,2)/sqrt(5)
        const ur = [2 / Math.sqrt(5), 1 / Math.sqrt(5)];
        const un = [-1 / Math.sqrt(5), 2 / Math.sqrt(5)];
        ctx.shape(drawLayer, "line", { x1: toL(-2.4 * ur[0], -2.4 * ur[1])[0], y1: toL(-2.4 * ur[0], -2.4 * ur[1])[1], x2: toL(2.4 * ur[0], 2.4 * ur[1])[0], y2: toL(2.4 * ur[0], 2.4 * ur[1])[1], stroke: "var(--la-svg-mint)", "stroke-width": 3 });
        ctx.shape(drawLayer, "line", { x1: toL(-2.2 * un[0], -2.2 * un[1])[0], y1: toL(-2.2 * un[0], -2.2 * un[1])[1], x2: toL(2.2 * un[0], 2.2 * un[1])[0], y2: toL(2.2 * un[0], 2.2 * un[1])[1], stroke: "var(--la-svg-violet)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });

        // Decompose x = xr + xn
        const dotR = x[0] * ur[0] + x[1] * ur[1];
        const xr = [dotR * ur[0], dotR * ur[1]];
        drawArrow(ctx, drawLayer, oxL, oyL, ...toL(xr[0], xr[1]), "var(--la-svg-mint)", { width: 4 });
        ctx.shape(drawLayer, "line", { x1: toL(xr[0], xr[1])[0], y1: toL(xr[0], xr[1])[1], x2: toL(x[0], x[1])[0], y2: toL(x[0], x[1])[1], stroke: "var(--la-svg-violet)", "stroke-width": 2.5, "stroke-dasharray": "4 3" });

        // Col space along (1.2, 0.8), Left nullspace (-0.8, 1.2)
        const uc = [1.2 / Math.hypot(1.2, 0.8), 0.8 / Math.hypot(1.2, 0.8)];
        const uln = [-uc[1], uc[0]];
        ctx.shape(drawLayer, "line", { x1: toR(-2.4 * uc[0], -2.4 * uc[1])[0], y1: toR(-2.4 * uc[0], -2.4 * uc[1])[1], x2: toR(2.4 * uc[0], 2.4 * uc[1])[0], y2: toR(2.4 * uc[0], 2.4 * uc[1])[1], stroke: "var(--la-svg-amber)", "stroke-width": 3 });
        ctx.shape(drawLayer, "line", { x1: toR(-2.2 * uln[0], -2.2 * uln[1])[0], y1: toR(-2.2 * uln[0], -2.2 * uln[1])[1], x2: toR(2.2 * uln[0], 2.2 * uln[1])[0], y2: toR(2.2 * uln[0], 2.2 * uln[1])[1], stroke: "var(--la-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
        placeLabel(ctx, drawLayer, 96, 354, "C(Aᵀ) ⟂ N(A)", "var(--la-svg-mint)", "middle", 11.5);
        placeLabel(ctx, drawLayer, 475, 354, "C(A) ⟂ N(Aᵀ)", "var(--la-svg-amber)", "middle", 11.5);
      } else {
        placeLabel(ctx, drawLayer, 165, 354, "Full Rank: N(A) = {0}", "var(--la-svg-mint)", "middle", 11.5);
        placeLabel(ctx, drawLayer, 475, 354, "Full Rank: C(A) = ℝ²", "var(--la-svg-amber)", "middle", 11.5);
      }

      drawArrow(ctx, drawLayer, oxL, oyL, ...toL(x[0], x[1]), "var(--la-svg-blue)", { width: 4.5 });
      drawArrow(ctx, drawLayer, oxR, oyR, ...toR(ax[0], ax[1]), "var(--la-svg-amber)", { width: 4.5 });
      moveHandle(hx, ...toL(x[0], x[1]));

      ctx.status(
        rank1
          ? `Only row-space part x_r maps to C(A); nullspace part x_n crushes to (0,0)!`
          : `Rank 2: trivial nullspaces {0} — invertible 1-to-1 map between C(Aᵀ) and C(A)!`,
        rank1 ? "" : "good",
      );
      addReadout(ctx, [
        ["dim C(Aᵀ) / N(A)", rank1 ? "1 / 1" : "2 / 0", "var(--la-svg-mint)"],
        ["dim C(A) / N(Aᵀ)", rank1 ? "1 / 1" : "2 / 0", "var(--la-svg-amber)"],
        ["Output Ax", `(${fmt(ax[0], 2)}, ${fmt(ax[1], 2)})`, "var(--la-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "1", label: "Rank 1 (All 4 Nonzero)" }, { value: "2", label: "Rank 2 (Full)" }], "1", (v) => { rank1 = v === "1"; ctx.sfx.whoosh(); render(); }),
      ctx.btn("Pure Row Space", () => { x = [2.0, 1.0]; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Pure Nullspace", () => { x = [-1.0, 2.0]; rank1 = true; ctx.sfx.pop(); render(); }, { className: "la-btn-violet" }),
    ]);
    render();
  }

  // 4.2: LU Factorization
  function mountLuFactorization(ctx) {
    const svg = ctx.svg("LU factorization decomposing matrix A into lower triangular L and upper triangular U", "0 0 640 400");
    ctx.stage.append(svg);

    let pivot = 2;
    let b = 4;
    let mult = 1.5; // L21 multiplier

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hm = ctx.handle(handleLayer, 320 + mult * 70, 338, {
      color: "var(--la-svg-violet)",
      r: 12,
      hitR: 25,
      label: "ℓ",
      pulse: true,
      attrs: { "aria-label": "Drag multiplier l21 in lower matrix L" },
      onDrag: {
        onMove: (px) => {
          mult = clamp(Math.round(((px - 320) / 70) * 4) / 4, -2.0, 2.5);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const u11 = pivot, u12 = b, u22 = 3;
      const a11 = u11, a12 = u12;
      const a21 = mult * u11;
      const a22 = mult * u12 + u22;

      drawMatrixCard(ctx, drawLayer, 26, 60, 174, 170, "Original A = L · U", [[a11, a12], [a21, a22]], { digits: 1, accent: "var(--la-svg-blue)" });
      placeLabel(ctx, drawLayer, 214, 148, "=", "var(--la-svg-ink)", "middle", 22);
      drawMatrixCard(ctx, drawLayer, 228, 60, 174, 170, "Lower L (Multipliers)", [[1, 0], [mult, 1]], {
        digits: 2,
        accent: "var(--la-svg-violet)",
        cellColorFn: (r, c) => (r === 1 && c === 0 ? "var(--la-svg-violet-fill)" : "var(--la-svg-mint-fill)"),
      });
      placeLabel(ctx, drawLayer, 416, 148, "×", "var(--la-svg-ink)", "middle", 22);
      drawMatrixCard(ctx, drawLayer, 430, 60, 184, 170, "Upper U (Pivots)", [[u11, u12], [0, u22]], {
        digits: 1,
        accent: "var(--la-svg-amber)",
        cellColorFn: (r, c) => (r === 1 && c === 0 ? "var(--la-svg-grid)" : "var(--la-svg-amber-fill)"),
      });

      // Rail for multiplier l21
      ctx.shape(drawLayer, "rect", { x: 110, y: 274, width: 420, height: 96, rx: 14, class: "la-svg-panel", "stroke-width": 1.4 });
      placeLabel(ctx, drawLayer, 320, 302, `Drag Multiplier ℓ₂₁ = ${fmt(mult, 2)} (R₂ = ℓ₂₁ R₁ + Row U₂)`, "var(--la-svg-violet)", "middle", 13);
      ctx.shape(drawLayer, "line", { x1: 180, y1: 338, x2: 495, y2: 338, stroke: "var(--la-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });

      moveHandle(hm, 320 + mult * 70, 338);

      ctx.status(`A = LU verified! L stores elimination step ℓ₂₁=${fmt(mult, 2)}, U keeps pivots (${u11}, ${u22}).`, "good");
      addReadout(ctx, [
        ["Multiplier ℓ₂₁", fmt(mult, 2), "var(--la-svg-violet)"],
        ["Pivots (u₁₁, u₂₂)", `${u11}, ${u22}`, "var(--la-svg-amber)"],
        ["det(A) = u₁₁u₂₂", fmt(u11 * u22, 1), "var(--la-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("ℓ₂₁ = 0.5", () => { mult = 0.5; ctx.sfx.pop(); render(); }, { className: "la-btn-violet" }),
      ctx.btn("ℓ₂₁ = 1.5", () => { mult = 1.5; ctx.sfx.chime(); render(); }, { className: "la-btn-sky" }),
      ctx.btn("Pivot u₁₁ = 4", () => { pivot = pivot === 2 ? 4 : 2; ctx.sfx.pop(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 4.3 (Preserved): Gram-Schmidt Orthogonalizer (QR)
  function mountGramSchmidt(ctx) {
    const svg = ctx.svg("Gram-Schmidt orthogonalization subtracting projection component", "0 0 640 400");
    ctx.stage.append(svg);

    const v1 = [2.2, 0.4];
    let v2 = [1.4, 1.9];
    let showOrthonormal = true;

    const ox = 240, oy = 256, sc = 68;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h2 = ctx.handle(handleLayer, toPx(v2[0]), toPy(v2[1]), {
      color: "var(--la-svg-amber)",
      r: 13,
      hitR: 26,
      label: "v₂",
      pulse: true,
      attrs: { "aria-label": "Drag skewed vector v2" },
      onDrag: {
        onMove: (px, py) => {
          v2 = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -1.6, 3.0),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, 0.4, 2.8),
          ];
          ctx.sfx.tone(280 + v2[1] * 60, 0.05);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -2, xMax: 4, yMin: -1, yMax: 3 });

      const v1Norm = Math.hypot(v1[0], v1[1]);
      const q1 = [v1[0] / v1Norm, v1[1] / v1Norm];
      const dot = v2[0] * q1[0] + v2[1] * q1[1];
      const proj = [dot * q1[0], dot * q1[1]];
      const w2 = [v2[0] - proj[0], v2[1] - proj[1]];
      const w2Norm = Math.hypot(w2[0], w2[1]) || 1;
      const q2 = [w2[0] / w2Norm, w2[1] / w2Norm];

      drawArrow(ctx, drawLayer, ox, oy, toPx(v1[0]), toPy(v1[1]), "var(--la-svg-blue)", { width: 4 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(v2[0]), toPy(v2[1]), "var(--la-svg-amber)", { width: 3.5, dash: "6 4" });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(proj[0]), y2: toPy(proj[1]), stroke: "var(--la-svg-muted)", "stroke-width": 5 });
      ctx.shape(drawLayer, "line", { x1: toPx(proj[0]), y1: toPy(proj[1]), x2: toPx(v2[0]), y2: toPy(v2[1]), stroke: "var(--la-svg-coral)", "stroke-width": 2, "stroke-dasharray": "4 4" });
      drawArrow(ctx, drawLayer, ox, oy, toPx(w2[0]), toPy(w2[1]), "var(--la-svg-mint)", { width: 4.5 });

      if (showOrthonormal) {
        const p0 = [toPx(0), toPy(0)];
        const p1 = [toPx(q1[0]), toPy(q1[1])];
        const p12 = [toPx(q1[0] + q2[0]), toPy(q1[1] + q2[1])];
        const p2 = [toPx(q2[0]), toPy(q2[1])];
        ctx.shape(drawLayer, "polygon", { points: [p0, p1, p12, p2].map((p) => p.join(",")).join(" "), fill: "var(--la-svg-mint-fill)", stroke: "var(--la-svg-mint)", "stroke-width": 2.5 });
      }

      moveHandle(h2, toPx(v2[0]), toPy(v2[1]));

      ctx.status(`Subtract q₁ shadow to get orthogonal w₂ and unit (q₁, q₂)!`);
      addReadout(ctx, [
        ["Unit Basis q₁", `(${fmt(q1[0], 2)}, ${fmt(q1[1], 2)})`, "var(--la-svg-blue)"],
        ["Unit Basis q₂", `(${fmt(q2[0], 2)}, ${fmt(q2[1], 2)})`, "var(--la-svg-mint)"],
        ["Check q₁ · q₂", fmt(q1[0] * q2[0] + q1[1] * q2[1], 3), "var(--la-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Toggle Unit Square", () => { showOrthonormal = !showOrthonormal; ctx.sfx.pop(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Reset Skewed v₂", () => { v2 = [1.4, 1.9]; ctx.sfx.chime(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 4.4 (Preserved): SVD 3-Stage Morph (V^T -> Σ -> U, computed via StemEngines.geometry.svd2x2)
  function mountSvdMorph(ctx) {
    const svg = ctx.svg("SVD 3-stage geometric morph V^T then Sigma then U", "0 0 640 400");
    ctx.stage.append(svg);

    let stageIdx = 3;
    const thV = -0.55;
    const s1 = 1.9;
    const s2 = 0.75;
    const thU = 0.45;

    function rot(th) { return [Math.cos(th), -Math.sin(th), Math.sin(th), Math.cos(th)]; }
    function mul(B, A) {
      return [
        B[0] * A[0] + B[1] * A[2],
        B[0] * A[1] + B[1] * A[3],
        B[2] * A[0] + B[3] * A[2],
        B[2] * A[1] + B[3] * A[3],
      ];
    }

    const Vt = rot(thV);
    const Sig = [s1, 0, 0, s2];
    const U = rot(thU);
    const Afull = mul(U, mul(Sig, Vt));
    const svdInfo = EG?.svd2x2 ? EG.svd2x2(Afull) : { s1, s2 };

    const stageMatrices = [
      { label: "0. Unit Circle (Input)", m: [1, 0, 0, 1], color: "var(--la-svg-muted)" },
      { label: "1. Apply Vᵀ (Rotate Input)", m: Vt, color: "var(--la-svg-blue)" },
      { label: "2. Apply Σ (Stretch Axes)", m: mul(Sig, Vt), color: "var(--la-svg-amber)" },
      { label: "3. Apply U (Rotate Output)", m: Afull, color: "var(--la-svg-mint)" },
    ];

    const ox = 320, oy = 200, sc = 76;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: -2, yMax: 2 });

      const st = stageMatrices[stageIdx];
      const [a, b, c, d] = st.m;

      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "none", stroke: "var(--la-svg-muted)", "stroke-width": 1.6, "stroke-dasharray": "5 5" });

      const pts = [];
      for (let i = 0; i <= 72; i++) {
        const t = (i / 72) * Math.PI * 2;
        const x = Math.cos(t), y = Math.sin(t);
        pts.push([toPx(a * x + b * y), toPy(c * x + d * y)]);
      }
      ctx.shape(drawLayer, "path", { d: pathFromPoints(pts) + " Z", fill: st.color, "fill-opacity": 0.22, stroke: st.color, "stroke-width": 4 });

      const v1 = [Math.cos(-thV), Math.sin(-thV)];
      const v2 = [-Math.sin(-thV), Math.cos(-thV)];
      const mv1 = [a * v1[0] + b * v1[1], c * v1[0] + d * v1[1]];
      const mv2 = [a * v2[0] + b * v2[1], c * v2[0] + d * v2[1]];

      drawArrow(ctx, drawLayer, ox, oy, toPx(mv1[0]), toPy(mv1[1]), "var(--la-svg-blue)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(mv2[0]), toPy(mv2[1]), "var(--la-svg-amber)", { width: 4.5 });
      callout(ctx, drawLayer, 190, 44, st.label, { color: st.color, stroke: st.color });

      ctx.status(`SVD = Rotate (Vᵀ) → Stretch (Σ: ${fmt(svdInfo.s1, 2)}, ${fmt(svdInfo.s2, 2)}) → Rotate (U)!`);
      addReadout(ctx, [
        ["Active Stage", `${stageIdx} / 3`, st.color],
        ["Singular Values", `σ₁ = ${fmt(svdInfo.s1, 2)}, σ₂ = ${fmt(svdInfo.s2, 2)}`],
        ["Current Matrix", `[${fmt(a)}, ${fmt(b)}; ${fmt(c)}, ${fmt(d)}]`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0", label: "0: Circle" },
          { value: "1", label: "1: Vᵀ" },
          { value: "2", label: "2: Σ·Vᵀ" },
          { value: "3", label: "3: U·Σ·Vᵀ" },
        ],
        String(stageIdx),
        (v) => { stageIdx = Number(v); ctx.sfx.whoosh(); render(); },
      ),
    ]);
    render();
  }

  // 4.5: Spectral Theorem Sum
  function mountSpectralTheorem(ctx) {
    const svg = ctx.svg("Spectral theorem breaking symmetric matrix A into rank-1 orthogonal projections", "0 0 640 400");
    ctx.stage.append(svg);

    let l1 = 2.0, l2 = 0.6, deg = 35;
    let mode = "sum"; // r1 | r2 | sum
    let v = [1.2, 0.8];

    const ox = 248, oy = 210, sc = 64;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 25,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag input vector v" },
      onDrag: {
        onMove: (px, py) => {
          v = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.0, 2.0), clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.8, 1.8)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: -2, yMax: 2 });

      const th = (deg * Math.PI) / 180;
      const q1 = [Math.cos(th), Math.sin(th)];
      const q2 = [-Math.sin(th), Math.cos(th)];

      const c1 = v[0] * q1[0] + v[1] * q1[1];
      const c2 = v[0] * q2[0] + v[1] * q2[1];
      const t1 = [l1 * c1 * q1[0], l1 * c1 * q1[1]];
      const t2 = [l2 * c2 * q2[0], l2 * c2 * q2[1]];
      const total = [t1[0] + t2[0], t1[1] + t2[1]];

      ctx.shape(drawLayer, "line", { x1: toPx(-2.6 * q1[0]), y1: toPy(-2.6 * q1[1]), x2: toPx(2.6 * q1[0]), y2: toPy(2.6 * q1[1]), stroke: "var(--la-svg-mint)", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "line", { x1: toPx(-2.6 * q2[0]), y1: toPy(-2.6 * q2[1]), x2: toPx(2.6 * q2[0]), y2: toPy(2.6 * q2[1]), stroke: "var(--la-svg-amber)", "stroke-width": 2, "stroke-dasharray": "6 4" });

      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--la-svg-blue)", { width: 3.5 });
      if (mode === "r1" || mode === "sum") drawArrow(ctx, drawLayer, ox, oy, toPx(t1[0]), toPy(t1[1]), "var(--la-svg-mint)", { width: 4.5 });
      if (mode === "r2" || mode === "sum") drawArrow(ctx, drawLayer, ox, oy, toPx(t2[0]), toPy(t2[1]), "var(--la-svg-amber)", { width: 4.5 });
      if (mode === "sum") drawArrow(ctx, drawLayer, ox, oy, toPx(total[0]), toPy(total[1]), "var(--la-svg-violet)", { width: 5 });

      moveHandle(hv, toPx(v[0]), toPy(v[1]));

      const A = [
        l1 * q1[0] * q1[0] + l2 * q2[0] * q2[0],
        l1 * q1[0] * q1[1] + l2 * q2[0] * q2[1],
        l1 * q1[0] * q1[1] + l2 * q2[0] * q2[1],
        l1 * q1[1] * q1[1] + l2 * q2[1] * q2[1],
      ];
      drawMatrixCard(ctx, drawLayer, 444, 34, 174, 120, "A = λ₁q₁q₁ᵀ + λ₂q₂q₂ᵀ", [[A[0], A[1]], [A[2], A[3]]], { digits: 2, accent: "var(--la-svg-violet)" });

      ctx.status(`Av splits cleanly into λ₁(q₁·v)q₁ + λ₂(q₂·v)q₂ = (${fmt(total[0], 2)}, ${fmt(total[1], 2)})!`, "good");
      addReadout(ctx, [
        ["Term 1 (λ₁q₁q₁ᵀv)", `(${fmt(t1[0], 2)}, ${fmt(t1[1], 2)})`, "var(--la-svg-mint)"],
        ["Term 2 (λ₂q₂q₂ᵀv)", `(${fmt(t2[0], 2)}, ${fmt(t2[1], 2)})`, "var(--la-svg-amber)"],
        ["Full Av", `(${fmt(total[0], 2)}, ${fmt(total[1], 2)})`, "var(--la-svg-violet)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "r1", label: "Only λ₁q₁q₁ᵀ" }, { value: "r2", label: "Only λ₂q₂q₂ᵀ" }, { value: "sum", label: "Full Sum A" }], mode, (m) => { mode = m; ctx.sfx.chime(); render(); }),
      ctx.btn("Rotate Axes +15°", () => { deg = (deg + 15) % 180; ctx.sfx.whoosh(); render(); }, { className: "la-btn-sky" }),
    ]);
    render();
  }

  // 4.6: Positive Definite Ellipses
  function mountPositiveDefiniteEllipses(ctx) {
    const svg = ctx.svg("Quadratic form x^T A x contours showing positive definite ellipse versus indefinite saddle", "0 0 640 400");
    ctx.stage.append(svg);

    let b = 0.4; // matrix [[1.6, b], [b, 1.0]] -> SPD iff b^2 < 1.6 (|b| < 1.265)
    let x = [1.2, 0.8];

    const ox = 255, oy = 205, sc = 68;
    const toPx = (vx) => ox + vx * sc;
    const toPy = (vy) => oy - vy * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hx = ctx.handle(handleLayer, toPx(x[0]), toPy(x[1]), {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag test point x to evaluate quadratic form" },
      onDrag: {
        onMove: (px, py) => {
          x = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.2, 2.2), clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.0, 2.0)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: -2, yMax: 2 });

      const a = 1.6, d = 1.0;
      const det = a * d - b * b;
      const spd = det > 0.05;
      const eig = EG?.eigen2x2 ? EG.eigen2x2([a, b, b, d]) : { lambda1: 1.6, lambda2: 1.0 };

      // Plot contour curves x^T A x = c (c = 1, 2)
      for (const cVal of [0.8, 1.8]) {
        if (spd) {
          const pts = [];
          for (let i = 0; i <= 72; i++) {
            const th = (i / 72) * Math.PI * 2;
            const cx = Math.cos(th), sy = Math.sin(th);
            const q = a * cx * cx + 2 * b * cx * sy + d * sy * sy;
            const rad = Math.sqrt(cVal / Math.max(0.05, q));
            pts.push(`${toPx(rad * cx)},${toPy(rad * sy)}`);
          }
          ctx.shape(drawLayer, "polygon", { points: pts.join(" "), fill: "var(--la-svg-mint-fill)", stroke: "var(--la-svg-mint)", "stroke-width": 2.4 });
        } else {
          // Draw asymptote / saddle rays
          ctx.shape(drawLayer, "line", { x1: toPx(-2.2), y1: toPy(-2.2 * (-b - Math.sqrt(Math.max(0, b * b - a * d))) / d), x2: toPx(2.2), y2: toPy(2.2 * (-b - Math.sqrt(Math.max(0, b * b - a * d))) / d), stroke: "var(--la-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
          ctx.shape(drawLayer, "line", { x1: toPx(-2.2), y1: toPy(-2.2 * (-b + Math.sqrt(Math.max(0, b * b - a * d))) / d), x2: toPx(2.2), y2: toPy(2.2 * (-b + Math.sqrt(Math.max(0, b * b - a * d))) / d), stroke: "var(--la-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
        }
      }

      const energy = a * x[0] * x[0] + 2 * b * x[0] * x[1] + d * x[1] * x[1];
      drawArrow(ctx, drawLayer, ox, oy, toPx(x[0]), toPy(x[1]), "var(--la-svg-blue)", { width: 4 });
      moveHandle(hx, toPx(x[0]), toPy(x[1]));

      drawMatrixCard(ctx, drawLayer, 444, 34, 174, 118, spd ? "SPD (Bowl > 0)" : "Indefinite (Saddle!)", [[a, b], [b, d]], { digits: 2, accent: spd ? "var(--la-svg-mint)" : "var(--la-svg-coral)" });

      ctx.status(
        spd
          ? `Positive Definite! λ₁=${fmt(eig.lambda1, 2)}, λ₂=${fmt(eig.lambda2, 2)} > 0, so xᵀAx = ${fmt(energy, 2)} > 0!`
          : `Indefinite Saddle! λ₂=${fmt(eig.lambda2, 2)} < 0 allows negative energy xᵀAx = ${fmt(energy, 2)}!`,
        spd ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Energy xᵀAx", fmt(energy, 2), energy < 0 ? "var(--la-svg-coral)" : "var(--la-svg-mint)"],
        ["Eigenvalues", `${fmt(eig.lambda1, 2)}, ${fmt(eig.lambda2, 2)}`],
        ["det(A) = 1.6−b²", fmt(det, 2), spd ? "var(--la-svg-mint)" : "var(--la-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "0.4", label: "SPD (b=0.4)" }, { value: "1.1", label: "Near Edge (b=1.1)" }, { value: "1.6", label: "Saddle (b=1.6)" }], "0.4", (v) => { b = Number(v); ctx.sfx.chime(); render(); }),
    ]);
    render();
  }

  // 4.7: Pseudoinverse A+
  function mountPseudoinverse(ctx) {
    const svg = ctx.svg("Moore-Penrose pseudoinverse solving underdetermined minimum norm and overdetermined least squares", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "under"; // under (1x2 -> min norm) | over (2x1 -> least squares)
    let target = 2.0;

    const ox = 250, oy = 215, sc = 56;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ht = ctx.handle(handleLayer, toPx(1.5), toPy(1.0), {
      color: "var(--la-svg-amber)",
      r: 12,
      hitR: 25,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag target b" },
      onDrag: {
        onMove: (px, py) => {
          if (mode === "under") target = clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 3.0);
          else target = clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.0, 2.2);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 4, yMin: -2, yMax: 3 });

      if (mode === "under") {
        // A = [1, 0.5] -> line x + 0.5y = target => y = 2*(target - x)
        // A+ = [1, 0.5]^T / 1.25 = [0.8, 0.4]^T
        const xp = [0.8 * target, 0.4 * target];
        ctx.shape(drawLayer, "line", { x1: toPx(target - 1.5), y1: toPy(3.0), x2: toPx(target + 1.5), y2: toPy(-3.0), stroke: "var(--la-svg-blue)", "stroke-width": 3.5 });
        drawArrow(ctx, drawLayer, ox, oy, toPx(xp[0]), toPy(xp[1]), "var(--la-svg-mint)", { width: 5 });
        moveHandle(ht, toPx(target), oy);
        callout(ctx, drawLayer, 496, 54, `Min-Norm x⁺ = A⁺b`, { color: "var(--la-svg-mint)", stroke: "var(--la-svg-mint)" });
        ctx.status(`Underdetermined Ax=b has ∞ solutions; x⁺ = A⁺b picks the shortest (⊥ to line)!`, "good");
        addReadout(ctx, [
          ["System Shape", "1×2 (Wide / Underdetermined)", "var(--la-svg-blue)"],
          ["x⁺ = A⁺b", `(${fmt(xp[0], 2)}, ${fmt(xp[1], 2)})`, "var(--la-svg-mint)"],
          ["Min Length ‖x⁺‖", fmt(Math.hypot(...xp), 2)],
        ]);
      } else {
        // A = [1; 0.5] (col space along (1, 0.5)), target b = (1.6, target)
        const bx = 1.6, by = target;
        const xhat = (1 * bx + 0.5 * by) / 1.25;
        const proj = [xhat, 0.5 * xhat];
        ctx.shape(drawLayer, "line", { x1: toPx(-2.6), y1: toPy(-1.3), x2: toPx(3.0), y2: toPy(1.5), stroke: "var(--la-svg-blue)", "stroke-width": 3.5 });
        ctx.shape(drawLayer, "line", { x1: toPx(bx), y1: toPy(by), x2: toPx(proj[0]), y2: toPy(proj[1]), stroke: "var(--la-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
        drawArrow(ctx, drawLayer, ox, oy, toPx(proj[0]), toPy(proj[1]), "var(--la-svg-mint)", { width: 5 });
        moveHandle(ht, toPx(bx), toPy(by));
        callout(ctx, drawLayer, 496, 54, `Least-Sq Ax⁺ = proj(b)`, { color: "var(--la-svg-mint)", stroke: "var(--la-svg-mint)" });
        ctx.status(`Overdetermined Ax=b has 0 exact hits; x⁺ = A⁺b drops ⊥ shadow onto C(A)!`, "good");
        addReadout(ctx, [
          ["System Shape", "2×1 (Tall / Overdetermined)", "var(--la-svg-blue)"],
          ["x⁺ = A⁺b", fmt(xhat, 2), "var(--la-svg-mint)"],
          ["Residual ‖Ax⁺−b‖", fmt(Math.hypot(proj[0] - bx, proj[1] - by), 2), "var(--la-svg-coral)"],
        ]);
      }
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "under", label: "Wide 1×2 (Min Norm)" }, { value: "over", label: "Tall 2×1 (Least Sq)" }], mode, (m) => { mode = m; target = mode === "under" ? 2.0 : 1.8; ctx.sfx.whoosh(); render(); }),
    ]);
    render();
  }

  // 4.8: Jordan Blocks & Defective Shear
  function mountJordanBlocksDefective(ctx) {
    const svg = ctx.svg("Jordan block defective matrix merging two eigenvectors into one with shear", "0 0 640 400");
    ctx.stage.append(svg);

    let gap = 0.0; // [[1.2 + gap, 0.9], [0, 1.2]] -> when gap = 0, defective Jordan block!
    let kPow = 1;

    const ox = 250, oy = 215, sc = 54;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function matPow(M, k) {
      let R = [1, 0, 0, 1];
      for (let i = 0; i < k; i++) {
        R = [
          R[0] * M[0] + R[1] * M[2],
          R[0] * M[1] + R[1] * M[3],
          R[2] * M[0] + R[3] * M[2],
          R[2] * M[1] + R[3] * M[3],
        ];
      }
      return R;
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 4, yMin: -2, yMax: 3 });

      const lam1 = 1.1 + gap;
      const lam2 = 1.1;
      const J = [lam1, 0.7, 0, lam2];
      const Jk = matPow(J, kPow);
      const defective = Math.abs(gap) < 0.02;

      // Eigenvector 1 always along (1, 0)
      ctx.shape(drawLayer, "line", { x1: toPx(-2.8), y1: oy, x2: toPx(3.6), y2: oy, stroke: "var(--la-svg-mint)", "stroke-width": 3 });
      if (!defective) {
        // Second eigenvector along (-0.7, -gap) -> (0.7, gap)
        const v2 = [0.7, -gap];
        const nv = Math.hypot(v2[0], v2[1]) || 1;
        const u2 = [v2[0] / nv, v2[1] / nv];
        ctx.shape(drawLayer, "line", { x1: toPx(-2.5 * u2[0]), y1: toPy(-2.5 * u2[1]), x2: toPx(2.5 * u2[0]), y2: toPy(2.5 * u2[1]), stroke: "var(--la-svg-amber)", "stroke-width": 3, "stroke-dasharray": "6 4" });
      }

      // Square mapped by J^k
      const sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
      ctx.shape(drawLayer, "polygon", {
        points: sq.map(([x, y]) => `${toPx(Jk[0] * x + Jk[1] * y)},${toPy(Jk[2] * x + Jk[3] * y)}`).join(" "),
        fill: defective ? "var(--la-svg-violet-fill)" : "var(--la-svg-blue-fill)",
        stroke: defective ? "var(--la-svg-violet)" : "var(--la-svg-blue)",
        "stroke-width": 3,
      });

      drawMatrixCard(ctx, drawLayer, 436, 34, 182, 122, `J^${kPow} Matrix`, [[Jk[0], Jk[1]], [Jk[2], Jk[3]]], { digits: 2, accent: defective ? "var(--la-svg-violet)" : "var(--la-svg-blue)" });

      ctx.status(
        defective
          ? `Defective Jordan block (Δλ=0)! Only 1 eigenvector line — top-right shears linearly like k·λ^{k−1}!`
          : `Δλ = ${fmt(gap, 2)}: two distinct eigenvector directions still exist!`,
        defective ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Eigenvals", `${fmt(lam1, 2)}, ${fmt(lam2, 2)}`],
        ["Vectors", defective ? "1 (Defective)" : "2 Distinct", defective ? "var(--la-svg-violet)" : "var(--la-svg-mint)"],
        ["Power Jᵏ", `k=${kPow} (shear=${fmt(Jk[1], 2)})`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "0.5", label: "Distinct (Δλ=0.5)" }, { value: "0.2", label: "Close (Δλ=0.2)" }, { value: "0", label: "Defective (Δλ=0)" }], "0", (v) => { gap = Number(v); ctx.sfx.whoosh(); render(); }),
      ctx.btn("Step Power k", () => { kPow = (kPow % 4) + 1; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 4.9: Complex Hermitian & Unitary Matrices
  function mountHermitianUnitaryComplex(ctx) {
    const svg = ctx.svg("Complex Hermitian vs Unitary matrices plotted on the complex plane", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "hermitian"; // hermitian | unitary
    let imagPart = 0.8;
    let theta = 50;

    const ox = 230, oy = 205, sc = 78;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hDrag = ctx.handle(handleLayer, toPx(0), toPy(0.8), {
      color: "var(--la-svg-violet)",
      r: 12,
      hitR: 25,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag complex parameter" },
      onDrag: {
        onMove: (px, py) => {
          if (mode === "hermitian") {
            imagPart = clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.5, 1.5);
          } else {
            theta = Math.round(((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360);
          }
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -2, xMax: 3, yMin: -2, yMax: 2 });
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "none", stroke: "var(--la-svg-grid)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      placeLabel(ctx, drawLayer, toPx(2.3), oy - 8, "Re(λ)", "var(--la-svg-muted)", "end", 11.5);
      placeLabel(ctx, drawLayer, ox + 10, 42, "Im(λ)", "var(--la-svg-muted)", "start", 11.5);

      if (mode === "hermitian") {
        // H = [[1.4, 0.5 + i*imagPart], [0.5 - i*imagPart, 0.8]]
        const a = 1.4, d = 0.8, mag2 = 0.25 + imagPart * imagPart;
        const tr = a + d;
        const disc = Math.sqrt(Math.max(0, (a - d) * (a - d) + 4 * mag2));
        const l1 = 0.5 * (tr + disc);
        const l2 = 0.5 * (tr - disc);

        ctx.shape(drawLayer, "circle", { cx: toPx(l1), cy: oy, r: 8, fill: "var(--la-svg-mint)", stroke: "var(--la-svg-panel)", "stroke-width": 2 });
        ctx.shape(drawLayer, "circle", { cx: toPx(l2), cy: oy, r: 8, fill: "var(--la-svg-mint)", stroke: "var(--la-svg-panel)", "stroke-width": 2 });
        moveHandle(hDrag, ox, toPy(imagPart));

        drawMatrixCard(ctx, drawLayer, 434, 46, 184, 128, "Hermitian H = Hᴴ", [
          ["1.4", `0.5+${fmt(imagPart, 1)}i`],
          [`0.5−${fmt(imagPart, 1)}i`, "0.8"],
        ], { accent: "var(--la-svg-mint)" });

        ctx.status(`Complex conjugate symmetry H = Hᴴ forces eigenvalues λ₁=${fmt(l1, 2)}, λ₂=${fmt(l2, 2)} onto the REAL line!`, "good");
        addReadout(ctx, [
          ["Eigenvalues", `${fmt(l1, 2)}, ${fmt(l2, 2)} (Pure Real!)`, "var(--la-svg-mint)"],
          ["Off-diag Im", `${fmt(imagPart, 1)}i`],
          ["Key Property", "A = Aᴴ ⇒ λ ∈ ℝ"],
        ]);
      } else {
        const rad = (theta * Math.PI) / 180;
        const c = Math.cos(rad), s = Math.sin(rad);
        ctx.shape(drawLayer, "circle", { cx: toPx(c), cy: toPy(s), r: 8, fill: "var(--la-svg-blue)", stroke: "var(--la-svg-panel)", "stroke-width": 2 });
        ctx.shape(drawLayer, "circle", { cx: toPx(c), cy: toPy(-s), r: 8, fill: "var(--la-svg-amber)", stroke: "var(--la-svg-panel)", "stroke-width": 2 });
        moveHandle(hDrag, toPx(c), toPy(s));

        drawMatrixCard(ctx, drawLayer, 434, 46, 184, 128, "Unitary UᴴU = I", [
          [`e^{iθ}`, "0"],
          ["0", `e^{−iθ}`],
        ], { accent: "var(--la-svg-blue)" });

        ctx.status(`Unitary matrix UᴴU = I pins every eigenvalue strictly onto the UNIT CIRCLE |λ| = 1!`, "good");
        addReadout(ctx, [
          ["λ₁, λ₂", `${fmt(c, 2)} ± ${fmt(Math.abs(s), 2)}i`, "var(--la-svg-blue)"],
          ["Magnitude |λ|", "1.000 (Unit Circle!)", "var(--la-svg-mint)"],
          ["Angle θ", `${theta}°`],
        ]);
      }
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "hermitian", label: "Hermitian (λ ∈ ℝ)" }, { value: "unitary", label: "Unitary (|λ| = 1)" }], mode, (m) => { mode = m; ctx.sfx.chime(); render(); }),
    ]);
    render();
  }

  const chapters = [
    {
      id: "four-fundamental-subspaces",
      tier: "ug",
      icon: "🏛️",
      title: "Four Fundamental Subspaces",
      prompt: "Drag input x across row space C(Aᵀ) and nullspace N(A) — watch N(A) collapse to zero!",
      speech: {
        en: "Explore Gilbert Strang's four fundamental subspaces: row space perpendicular to nullspace, column space perpendicular to left nullspace!",
        fr: "Explore les quatre sous-espaces fondamentaux : l'espace ligne orthogonal au noyau et l'espace colonne orthogonal au conoyau !",
        zh: "探索矩阵的四个基本子空间：行空间与零空间正交，列空间与左零空间正交！",
        yue: "探索矩陣嘅四個基本子空間：行空間同零空間垂直，列空間同左零空間垂直！",
      },
      biggerIdea: {
        summary: "Every m×n matrix splits ℝⁿ into orthogonal row space C(Aᵀ) and nullspace N(A), and maps C(Aᵀ) one-to-one onto column space C(A) ⟂ N(Aᵀ).",
        formula: "C(Aᵀ) ⟂ N(A) in ℝⁿ,   C(A) ⟂ N(Aᵀ) in ℝᵐ",
        note: "This orthogonal splitting is the Fundamental Theorem of Linear Algebra.",
      },
      mount: (ctx) => mountFourFundamentalSubspaces(wrapCtx(ctx)),
    },
    {
      id: "lu-factorization",
      tier: "ug",
      icon: "🧱",
      title: "LU Factorization",
      prompt: "Drag the elimination multiplier ℓ₂₁ in L and watch A = L·U factor into lower and upper triangles!",
      speech: {
        en: "Record each row-elimination multiplier inside lower triangle L so A splits cleanly into L times U!",
        fr: "Enregistre les multiplicateurs d'élimination dans L pour factoriser A en L fois U !",
        zh: "把高斯消元的每一步乘数存进下三角矩阵 L，就得到 A = LU 三角分解！",
        yue: "將高斯消元每一步嘅乘數記低喺下三角矩陣 L，就得到 A = LU 三角分解！",
      },
      biggerIdea: {
        summary: "LU factorization stores Gaussian elimination multipliers in unit lower-triangular L and reduced pivots in upper-triangular U, making repeated solves Ax = b fast!",
        formula: "A = L U   (or P A = L U with pivoting)",
        note: "Once A = LU is factored in O(n³), solving Lc = b and Ux = c takes only O(n²) triangular sweeps!",
      },
      mount: (ctx) => mountLuFactorization(wrapCtx(ctx)),
    },
    {
      id: "gram-schmidt",
      tier: "ms",
      icon: "📐",
      title: "Gram-Schmidt Orthogonalizer (QR)",
      prompt: "Drag skewed v₂ — watch projection subtraction square it up into unit basis (q₁, q₂)!",
      speech: {
        en: "Subtract the shadow along the first arrow to square up any tilted pair into an orthonormal basis!",
        fr: "Soustrais la projection le long du premier vecteur pour construire une base orthonormée carrée !",
        zh: "减去沿第一个方向的投影分量，施密特正交化就把斜基掰正成标准正交基！",
        yue: "減走沿住第一個方向嘅投影分量，施密特正交化就將斜基變返正交單位方格！",
      },
      biggerIdea: {
        summary: "Gram-Schmidt orthogonalizes any basis cleanly: subtract the parallel component w₂ = v₂ − (v₂·q₁)q₁, then divide by length to build QR factorization.",
        formula: "w₂ = v₂ − (v₂ · q₁) q₁,   q₂ = w₂ / ‖w₂‖",
        note: "Notice the dot product q₁ · q₂ stays 0.000 no matter where you drag v₂!",
      },
      mount: (ctx) => mountGramSchmidt(wrapCtx(ctx)),
    },
    {
      id: "svd-morph",
      tier: "ms",
      icon: "🌀",
      title: "SVD 3-Stage Morph (Vᵀ → Σ → U)",
      prompt: "Scrub through Stage 0 → 1 → 2 → 3 — see any matrix factor into rotate, stretch, rotate!",
      speech: {
        en: "Watch Singular Value Decomposition break a matrix into three clean moves: rotate, stretch, and rotate!",
        fr: "Observe la SVD décomposer toute matrice en trois gestes : rotation Vᵀ, étirement Σ et rotation U !",
        zh: "分三步看懂奇异值分解：先旋转 Vᵀ，再沿坐标轴拉伸 Σ，最后再旋转 U！",
        yue: "分三步睇明奇異值分解：先旋轉 Vᵀ，再沿坐標軸拉長 Σ，最後再旋轉 U！",
      },
      biggerIdea: {
        summary: "Every matrix A = U Σ Vᵀ maps a perpendicular grid (Vᵀ) to perpendicular principal axes (U) stretched by nonnegative singular values σ₁ ≥ σ₂.",
        formula: "A = U Σ Vᵀ",
        note: "SVD works for rectangular, singular, and noisy data matrices alike!",
      },
      mount: (ctx) => mountSvdMorph(wrapCtx(ctx)),
    },
    {
      id: "spectral-theorem",
      tier: "ug",
      icon: "🌈",
      title: "Spectral Theorem Sum",
      prompt: "Split symmetric matrix A into two perpendicular rank-1 echoes λ₁q₁q₁ᵀ + λ₂q₂q₂ᵀ!",
      speech: {
        en: "Break a symmetric matrix into perpendicular rank-one projection slices weighted by eigenvalues!",
        fr: "Décompose une matrice symétrique en somme de projecteurs orthogonaux de rang 1 pondérés par les valeurs propres !",
        zh: "把对称矩阵拆成沿正交特征方向的两块秩一投影之和，这就是谱定理！",
        yue: "將對稱矩陣拆成沿住正交特徵方向嘅兩份秩一投影相加，就係譜定理！",
      },
      biggerIdea: {
        summary: "The Spectral Theorem states every real symmetric matrix is a pure sum of orthogonal 1D projections scaled by real eigenvalues.",
        formula: "A = Σᵢ λᵢ qᵢ qᵢᵀ",
        note: "Each term qᵢqᵢᵀ projects vector v onto eigendirection qᵢ, scales by λᵢ, and adds them back together!",
      },
      mount: (ctx) => mountSpectralTheorem(wrapCtx(ctx)),
    },
    {
      id: "positive-definite-ellipses",
      tier: "ug",
      icon: "🥣",
      title: "Positive Definite Ellipses",
      prompt: "Switch off-diagonal b to deform xᵀAx from a smooth positive bowl into a saddle!",
      speech: {
        en: "Test when a symmetric matrix creates a positive energy bowl of ellipses versus a hyperbolic saddle!",
        fr: "Observe quand une matrice symétrique forme un bol elliptique défini positif ou un col hyperbolique !",
        zh: "改变对称矩阵的非对角元，看看正定二次型的椭圆等高线怎样越过临界点变成马鞍面！",
        yue: "改變對稱矩陣嘅非對角元，睇下正定二次型嘅橢圓等高線點樣變成馬鞍面！",
      },
      biggerIdea: {
        summary: "A symmetric matrix A is positive definite (xᵀAx > 0 for all x ≠ 0) if and only if all eigenvalues are strictly positive—making contour lines closed ellipses!",
        formula: "xᵀ A x > 0   ⟺   λ₁, λ₂ > 0   ⟺   a > 0, det(A) > 0",
        note: "Convex optimization relies on positive definite Hessians so every local minimum is global!",
      },
      mount: (ctx) => mountPositiveDefiniteEllipses(wrapCtx(ctx)),
    },
    {
      id: "pseudoinverse-moore-penrose",
      tier: "ug",
      icon: "🔧",
      title: "Pseudoinverse A⁺",
      prompt: "Drag target b in wide (min-norm) and tall (least-squares) systems solved cleanly by A⁺ = VΣ⁺Uᵀ!",
      speech: {
        en: "Explore the Moore-Penrose pseudoinverse solving both wide underdetermined and tall overdetermined systems!",
        fr: "Découvre la pseudo-inverse de Moore-Penrose pour norme minimale et moindres carrés !",
        zh: "体验摩尔-彭若斯伪逆 A⁺：欠定方程找最短解，超定方程找最小二乘最佳近似解！",
        yue: "體驗摩爾-彭若斯偽逆 A⁺：欠定方程搵最短解，超定方程搵最小二乘最佳近似解！",
      },
      biggerIdea: {
        summary: "When A has no regular inverse, A⁺ = V Σ⁺ Uᵀ inverts every nonzero singular value σᵢ → 1/σᵢ and zeros the rest—giving min-norm or least-squares automatically!",
        formula: "A⁺ = V Σ⁺ Uᵀ,   x⁺ = A⁺ b",
        note: "A⁺ satisfies all four Moore-Penrose axioms and always exists for every matrix, even 0!",
      },
      mount: (ctx) => mountPseudoinverse(wrapCtx(ctx)),
    },
    {
      id: "jordan-blocks-defective",
      tier: "ug",
      icon: "⚡",
      title: "Jordan Blocks & Defective Shear",
      prompt: "Merge two close eigenvalues into one repeated λ and step powers Jᵏ to see defective shear growth!",
      speech: {
        en: "Merge two eigenvalues together to see why a defective Jordan block cannot be diagonalized!",
        fr: "Fusionne deux valeurs propres pour voir pourquoi un bloc de Jordan défectueux résiste à la diagonalisation !",
        zh: "让两个特征值重合，观察缺损若尔当块为什么不能对角化，反而产生剪切增长！",
        yue: "等兩個特徵值重合，睇下缺損若爾當塊點解唔能夠對角化，仲會產生剪切增長！",
      },
      biggerIdea: {
        summary: "If a matrix has repeated eigenvalues without enough independent eigenvectors, it is defective and reduces only to Jordan blocks with 1s on the superdiagonal.",
        formula: "J = [[λ, 1], [0, λ]],   Jᵏ = [[λᵏ, k λ^{k−1}], [0, λᵏ]]",
        note: "Notice how Jᵏ develops the extra polynomial factor k·λ^{k−1} in the top-right entry!",
      },
      mount: (ctx) => mountJordanBlocksDefective(wrapCtx(ctx)),
    },
    {
      id: "hermitian-unitary-complex",
      tier: "ug",
      icon: "🌀",
      title: "Complex Hermitian & Unitary",
      prompt: "Drag complex entries of H = Hᴴ (eigenvalues stay Real!) vs Unitary UᴴU = I (eigenvalues stay on |λ|=1)!",
      speech: {
        en: "Compare complex Hermitian matrices with real eigenvalues against unitary matrices on the unit circle!",
        fr: "Compare les matrices hermitiennes aux valeurs propres réelles et les matrices unitaires sur le cercle unité !",
        zh: "对比复埃尔米特矩阵的实特征值与酉矩阵落在单位圆上的复特征值！",
        yue: "對比複埃爾米特矩陣嘅實特徵值同酉矩陣落喺單位圓上嘅複特徵值！",
      },
      biggerIdea: {
        summary: "Over ℂ, Hermitian matrices (H = Hᴴ) guarantee real observables λ ∈ ℝ, while unitary matrices (UᴴU = I) preserve quantum probability norm with |λ| = 1.",
        formula: "H = Hᴴ ⇒ λ ∈ ℝ;   Uᴴ U = I ⇒ |λ| = 1",
        note: "Quantum mechanics uses Hermitian operators for measurements and Unitary operators for time evolution!",
      },
      mount: (ctx) => mountHermitianUnitaryComplex(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("linear_algebra", "u4-factorizations-ug", chapters);
  }
})();
