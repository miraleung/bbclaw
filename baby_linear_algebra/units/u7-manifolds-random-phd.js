/* Unit 7 (PhD): Grassmannians, Operator Norms, Weyl Bounds, Birkhoff Polytope, Tensor Rank, Symplectic J, Szegő & Wigner RMT (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyLAKit;
  const {
    clamp,
    safeDiv,
    fmt,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    drawGrid,
    drawArrow,
    placeLabel,
    callout,
    drawMatrixCard,
    mul2,
  } = K;

  // 7.1: Grassmannian & Stiefel Manifolds
  function mountGrassmannianStiefel(ctx) {
    const svg = ctx.svg("Stiefel orthonormal frames versus Grassmannian unoriented subspace lines", "0 0 640 400");
    ctx.stage.append(svg);

    let deg1 = 28;
    let deg2 = 62;
    let flipSign = 1;

    const ox = 250, oy = 205, sc = 96;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, toPx(Math.cos((deg1 * Math.PI) / 180)), toPy(Math.sin((deg1 * Math.PI) / 180)), {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 25,
      label: "U",
      pulse: true,
      attrs: { "aria-label": "Rotate subspace line U in Gr(1,2)" },
      onDrag: {
        onMove: (px, py) => {
          deg1 = Math.round(((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360);
          render();
        },
      },
    });
    const h2 = ctx.handle(handleLayer, toPx(Math.cos((deg2 * Math.PI) / 180)), toPy(Math.sin((deg2 * Math.PI) / 180)), {
      color: "var(--la-svg-amber)",
      r: 12,
      hitR: 25,
      label: "V",
      attrs: { "aria-label": "Rotate subspace line V in Gr(1,2)" },
      onDrag: {
        onMove: (px, py) => {
          deg2 = Math.round(((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "none", stroke: "var(--la-svg-grid)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      const r1 = (deg1 * Math.PI) / 180;
      const r2 = (deg2 * Math.PI) / 180;
      const u = [flipSign * Math.cos(r1), flipSign * Math.sin(r1)];
      const v = [Math.cos(r2), Math.sin(r2)];

      // Subspace lines in Gr(1, 2) (invariant under sign flip!)
      ctx.shape(drawLayer, "line", { x1: toPx(-1.7 * u[0]), y1: toPy(-1.7 * u[1]), x2: toPx(1.7 * u[0]), y2: toPy(1.7 * u[1]), stroke: "var(--la-svg-blue)", "stroke-width": 3, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "line", { x1: toPx(-1.7 * v[0]), y1: toPy(-1.7 * v[1]), x2: toPx(1.7 * v[0]), y2: toPy(1.7 * v[1]), stroke: "var(--la-svg-amber)", "stroke-width": 3, "stroke-dasharray": "6 4" });

      drawArrow(ctx, drawLayer, ox, oy, toPx(u[0]), toPy(u[1]), "var(--la-svg-blue)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--la-svg-amber)", { width: 4.5 });

      // Principal geodesic angle between subspaces = acos(|u · v|) in [0, 90°]
      const dotAbs = Math.abs(u[0] * v[0] + u[1] * v[1]);
      const principalDeg = Math.round(Math.acos(clamp(dotAbs, 0, 1)) * (180 / Math.PI));
      // Stiefel chord distance ||u - v||
      const stiefelDist = Math.hypot(u[0] - v[0], u[1] - v[1]);

      moveHandle(h1, toPx(u[0]), toPy(u[1]));
      moveHandle(h2, toPx(v[0]), toPy(v[1]));

      callout(ctx, drawLayer, 502, 62, `Grassmann θ = ${principalDeg}°`, { color: "var(--la-svg-mint)", stroke: "var(--la-svg-mint)" });
      callout(ctx, drawLayer, 502, 108, `Stiefel ‖u−v‖ = ${fmt(stiefelDist, 2)}`, { color: "var(--la-svg-violet)", stroke: "var(--la-svg-violet)" });

      ctx.status(`Flipping u → −u jumps across Stiefel V₁(ℝ²) (dist=${fmt(stiefelDist, 2)}) yet leaves Gr(1,2) subspace identical!`, "good");
      addReadout(ctx, [
        ["Principal Angle θ", `${principalDeg}° (Gr(1,2))`, "var(--la-svg-mint)"],
        ["Stiefel Dist ‖u−v‖", fmt(stiefelDist, 2), "var(--la-svg-violet)"],
        ["Frame Sign", flipSign > 0 ? "+u" : "−u (Quotient!)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Flip Basis u → −u", () => { flipSign = -flipSign; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("Orthogonal 90°", () => { deg2 = (deg1 + 90) % 360; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
    ]);
    render();
  }

  // 7.2: Hilbert-Schmidt & Nuclear Norm Operators
  function mountHilbertSchmidtNuclear(ctx) {
    const svg = ctx.svg("Schatten p-norms comparing nuclear L1, Frobenius L2, and spectral L-infinity balls", "0 0 640 400");
    ctx.stage.append(svg);

    let s1 = 1.6, s2 = 0.8;
    const ox = 235, oy = 268, sc = 88;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hSig = ctx.handle(handleLayer, toPx(s1), toPy(s2), {
      color: "var(--la-svg-violet)",
      r: 13,
      hitR: 26,
      label: "σ",
      pulse: true,
      attrs: { "aria-label": "Drag singular spectrum (sigma1, sigma2)" },
      onDrag: {
        onMove: (px, py) => {
          s1 = clamp(Math.round(((px - ox) / sc) * 10) / 10, 0.2, 2.3);
          s2 = clamp(Math.round(((oy - py) / sc) * 10) / 10, 0.0, 2.2);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: 0, xMax: 3, yMin: 0, yMax: 3 });

      const nuc = s1 + s2;
      const frob = Math.hypot(s1, s2);
      const spec = Math.max(s1, s2);

      // Unit balls scaled to match 1.0 in first quadrant
      // Spectral L-inf square (radius 1)
      ctx.shape(drawLayer, "rect", { x: ox, y: oy - sc, width: sc, height: sc, fill: "none", stroke: "var(--la-svg-amber)", "stroke-width": 2.4, "stroke-dasharray": "5 4" });
      // Frobenius L2 quarter circle (radius 1)
      ctx.shape(drawLayer, "path", { d: `M ${ox + sc} ${oy} A ${sc} ${sc} 0 0 0 ${ox} ${oy - sc}`, fill: "none", stroke: "var(--la-svg-blue)", "stroke-width": 2.8 });
      // Nuclear L1 triangle (x+y=1)
      ctx.shape(drawLayer, "line", { x1: ox + sc, y1: oy, x2: ox, y2: oy - sc, stroke: "var(--la-svg-mint)", "stroke-width": 3 });

      ctx.shape(drawLayer, "circle", { cx: toPx(s1), cy: toPy(s2), r: 6, fill: "var(--la-svg-violet)" });
      moveHandle(hSig, toPx(s1), toPy(s2));

      // Right comparison bar chart
      ctx.shape(drawLayer, "rect", { x: 432, y: 40, width: 184, height: 292, rx: 16, class: "la-svg-panel", "stroke-width": 1.5 });
      placeLabel(ctx, drawLayer, 524, 68, "Schatten Norms", "var(--la-svg-ink)", "middle", 13.5);
      const bars = [
        { label: "Nuclear ‖A‖*", val: nuc, col: "var(--la-svg-mint)" },
        { label: "Frob ‖A‖_F", val: frob, col: "var(--la-svg-blue)" },
        { label: "Spec ‖A‖₂", val: spec, col: "var(--la-svg-amber)" },
      ];
      bars.forEach((b, i) => {
        const y = 110 + i * 74;
        placeLabel(ctx, drawLayer, 448, y, `${b.label} = ${fmt(b.val, 2)}`, b.col, "start", 12);
        ctx.shape(drawLayer, "rect", { x: 448, y: y + 10, width: 150, height: 18, rx: 8, fill: "var(--la-svg-grid)" });
        ctx.shape(drawLayer, "rect", { x: 448, y: y + 10, width: clamp(b.val * 34, 4, 150), height: 18, rx: 8, fill: b.col });
      });

      ctx.status(`Always ordered: ‖A‖₂ (${fmt(spec, 2)}) ≤ ‖A‖_F (${fmt(frob, 2)}) ≤ ‖A‖* (${fmt(nuc, 2)})!`, "good");
      addReadout(ctx, [
        ["Nuclear ‖A‖* = Σσ", fmt(nuc, 2), "var(--la-svg-mint)"],
        ["Hilbert-Schmidt ‖A‖_F", fmt(frob, 2), "var(--la-svg-blue)"],
        ["Operator ‖A‖₂ = σ_max", fmt(spec, 2), "var(--la-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Rank 1 (σ₂=0)", () => { s1 = 1.8; s2 = 0; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Balanced (σ₁=σ₂)", () => { s1 = 1.4; s2 = 1.4; ctx.sfx.pop(); render(); }, { className: "la-btn-sky" }),
    ]);
    render();
  }

  // 7.3: Weyl Eigenvalue Perturbation Bounds
  function mountWeylPerturbationBounds(ctx) {
    const svg = ctx.svg("Weyl perturbation theorem bounding shifted eigenvalues within +/- ||E||_2 bands", "0 0 640 400");
    ctx.stage.append(svg);

    // Base symmetric A = diag(1.0, 2.8)
    const lA = [1.0, 2.8];
    let eAmp = 0.6;
    let eAngle = 35;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hE = ctx.handle(handleLayer, 320 + eAmp * 120, 326, {
      color: "var(--la-svg-coral)",
      r: 12,
      hitR: 25,
      label: "‖E‖",
      pulse: true,
      attrs: { "aria-label": "Drag perturbation strength ||E||" },
      onDrag: {
        onMove: (px) => {
          eAmp = clamp(Math.round(((px - 320) / 120) * 10) / 10, 0.0, 1.4);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      // Symmetric perturbation E with eigenvalues ±eAmp
      const th = (eAngle * Math.PI) / 180;
      const e11 = eAmp * Math.cos(2 * th);
      const e12 = eAmp * Math.sin(2 * th);
      const e22 = -e11;

      const a = lA[0] + e11, b = e12, d = lA[1] + e22;
      const tr = a + d, dt = a * d - b * b;
      const disc = Math.sqrt(Math.max(0, tr * tr - 4 * dt));
      const lP = [0.5 * (tr - disc), 0.5 * (tr + disc)];

      // Spectrum number line [-0.6, 4.4]
      const x1 = 68, x2 = 572;
      const toX = (v) => x1 + ((v + 0.6) / 5.0) * (x2 - x1);

      ctx.shape(drawLayer, "rect", { x: 32, y: 38, width: 576, height: 226, rx: 16, class: "la-svg-panel", "stroke-width": 1.5 });
      placeLabel(ctx, drawLayer, 320, 66, `Weyl Safety Bands: λᵢ(A) ± ‖E‖₂  (‖E‖₂ = ${fmt(eAmp, 2)})`, "var(--la-svg-ink)", "middle", 13.5);

      // Draw Weyl bands for i=1, 2
      lA.forEach((lam, i) => {
        const yRow = 118 + i * 74;
        const left = toX(lam - eAmp), right = toX(lam + eAmp);
        ctx.shape(drawLayer, "rect", { x: left, y: yRow - 18, width: Math.max(4, right - left), height: 36, rx: 10, fill: "var(--la-svg-mint-fill)", stroke: "var(--la-svg-mint)", "stroke-width": 2 });
        ctx.shape(drawLayer, "line", { x1: x1, y1: yRow, x2: x2, y2: yRow, stroke: "var(--la-svg-grid)", "stroke-width": 2 });
        // Base λ_i(A)
        ctx.shape(drawLayer, "circle", { cx: toX(lam), cy: yRow, r: 6.5, fill: "var(--la-svg-blue)" });
        // Shifted λ_i(A+E)
        ctx.shape(drawLayer, "circle", { cx: toX(lP[i]), cy: yRow, r: 8, fill: "var(--la-svg-coral)", stroke: "var(--la-svg-panel)", "stroke-width": 2 });
        placeLabel(ctx, drawLayer, toX(lam), yRow - 25, `λ${i + 1}(A)=${lam}`, "var(--la-svg-blue)", "middle", 11.5);
        placeLabel(ctx, drawLayer, toX(lP[i]), yRow + 32, `λ${i + 1}(A+E)=${fmt(lP[i], 2)}`, "var(--la-svg-coral)", "middle", 11.5);
      });

      // Control rail
      ctx.shape(drawLayer, "rect", { x: 112, y: 284, width: 416, height: 84, rx: 14, class: "la-svg-panel", "stroke-width": 1.4 });
      placeLabel(ctx, drawLayer, 320, 306, `Drag Perturbation Norm ‖E‖₂ = ${fmt(eAmp, 2)}`, "var(--la-svg-coral)", "middle", 12.5);
      ctx.shape(drawLayer, "line", { x1: 320, y1: 326, x2: 320 + 1.4 * 120, y2: 326, stroke: "var(--la-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(hE, 320 + eAmp * 120, 326);

      const maxShift = Math.max(Math.abs(lP[0] - lA[0]), Math.abs(lP[1] - lA[1]));
      ctx.status(`Max eigenvalue drift = ${fmt(maxShift, 2)} ≤ ‖E‖₂ = ${fmt(eAmp, 2)} — Weyl bound holds!`, "good");
      addReadout(ctx, [
        ["Perturbation ‖E‖₂", fmt(eAmp, 2), "var(--la-svg-coral)"],
        ["Max Drift |Δλ|", fmt(maxShift, 2), "var(--la-svg-mint)"],
        ["Weyl Check", maxShift <= eAmp + 1e-4 ? "Inside Band ✓" : "Violation", "var(--la-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Rotate E Basis", () => { eAngle = (eAngle + 25) % 180; ctx.sfx.whoosh(); render(); }, { className: "la-btn-sky" }),
      ctx.btn("Zero Noise (E=0)", () => { eAmp = 0; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Max Noise (‖E‖=1.2)", () => { eAmp = 1.2; ctx.sfx.pop(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 7.4: Birkhoff Polytope Doubly-Stochastic Matrices
  function mountBirkhoffPolytope(ctx) {
    const svg = ctx.svg("Birkhoff-von Neumann convex combination of 3x3 permutation matrices", "0 0 640 400");
    ctx.stage.append(svg);

    // 3 permutation matrices P1 (identity), P2 (3-cycle), P3 (swap 1-3)
    const P1 = [[1, 0, 0], [0, 1, 0], [0, 0, 1]];
    const P2 = [[0, 1, 0], [0, 0, 1], [1, 0, 0]];
    const P3 = [[0, 0, 1], [0, 1, 0], [1, 0, 0]];
    let w = [0.5, 0.3, 0.2]; // barycentric weights inside triangle

    const tri = [[175, 86], [76, 304], [274, 304]]; // P1 top, P2 bottom-left, P3 bottom-right
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function posFromW() {
      return [
        w[0] * tri[0][0] + w[1] * tri[1][0] + w[2] * tri[2][0],
        w[0] * tri[0][1] + w[1] * tri[1][1] + w[2] * tri[2][1],
      ];
    }

    const hBary = ctx.handle(handleLayer, ...posFromW(), {
      color: "var(--la-svg-violet)",
      r: 13,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag weight point inside Birkhoff triangle" },
      onDrag: {
        onMove: (px, py) => {
          const [x1, y1] = tri[0], [x2, y2] = tri[1], [x3, y3] = tri[2];
          const detT = (y2 - y3) * (x1 - x3) + (x3 - x2) * (y1 - y3);
          let l1 = ((y2 - y3) * (px - x3) + (x3 - x2) * (py - y3)) / detT;
          let l2 = ((y3 - y1) * (px - x3) + (x1 - x3) * (py - y3)) / detT;
          let l3 = 1 - l1 - l2;
          l1 = Math.max(0, l1); l2 = Math.max(0, l2); l3 = Math.max(0, l3);
          const s = l1 + l2 + l3 || 1;
          w = [l1 / s, l2 / s, l3 / s];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "polygon", { points: tri.map((p) => p.join(",")).join(" "), fill: "var(--la-svg-violet-fill)", stroke: "var(--la-svg-violet)", "stroke-width": 3 });
      placeLabel(ctx, drawLayer, tri[0][0], tri[0][1] - 14, "P₁ (Identity)", "var(--la-svg-blue)", "middle", 12);
      placeLabel(ctx, drawLayer, tri[1][0], tri[1][1] + 22, "P₂ (Cycle)", "var(--la-svg-mint)", "middle", 12);
      placeLabel(ctx, drawLayer, tri[2][0], tri[2][1] + 22, "P₃ (Swap)", "var(--la-svg-amber)", "middle", 12);

      const M = Array.from({ length: 3 }, (_, r) =>
        Array.from({ length: 3 }, (__, c) => w[0] * P1[r][c] + w[1] * P2[r][c] + w[2] * P3[r][c]),
      );

      const [hx, hy] = posFromW();
      moveHandle(hBary, hx, hy);

      drawMatrixCard(ctx, drawLayer, 336, 54, 276, 252, "Doubly Stochastic M = Σ θᵢ Pᵢ", M, {
        digits: 2,
        accent: "var(--la-svg-mint)",
        cellColorFn: (_r, _c, v) => (v > 0.45 ? "var(--la-svg-mint-fill)" : "var(--la-svg-blue-fill)"),
      });
      placeLabel(ctx, drawLayer, 474, 334, "Every row sum = 1.00 · Every col sum = 1.00!", "var(--la-svg-mint)", "middle", 12.5);

      ctx.status(`Birkhoff-von Neumann: weights (${fmt(w[0], 2)}, ${fmt(w[1], 2)}, ${fmt(w[2], 2)}) blend 3 permutations!`, "good");
      addReadout(ctx, [
        ["Weights θ", `[${fmt(w[0], 2)}, ${fmt(w[1], 2)}, ${fmt(w[2], 2)}]`, "var(--la-svg-violet)"],
        ["Row / Col Sums", "1.00 / 1.00 (Always!)", "var(--la-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Uniform [⅓,⅓,⅓]", () => { w = [1 / 3, 1 / 3, 1 / 3]; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Corner P₁", () => { w = [1, 0, 0]; ctx.sfx.pop(); render(); }, { className: "la-btn-sky" }),
      ctx.btn("Edge ½(P₂+P₃)", () => { w = [0, 0.5, 0.5]; ctx.sfx.whoosh(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 7.5: Tensor CP & Tucker Rank
  function mountTensorCpTucker(ctx) {
    const svg = ctx.svg("2x2x2 3D tensor slices approximated by rank-R CP outer products", "0 0 640 400");
    ctx.stage.append(svg);

    const a1 = [1, 0], b1 = [1, 0.5], c1 = [1, 0.8];
    const a2 = [0, 1], b2 = [0.4, 1], c2 = [0.8, -0.6];
    const makeBaseT = () => [0, 1].map((k) =>
      [0, 1].map((i) =>
        [0, 1].map((j) => Number((4 * a1[i] * b1[j] * c1[k] + 2.5 * a2[i] * b2[j] * c2[k]).toFixed(1))),
      ),
    );
    let T = makeBaseT();
    let rankR = 2;
    let lam1 = 4.0;
    let lam2 = 2.5;

    const drawLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const railX1 = 110, railX2 = 530;
    const toRailX1 = (v) => railX1 + (v / 6.0) * 190;
    const toRailX2 = (v) => 340 + (v / 5.0) * 190;

    const hL1 = ctx.handle(handleLayer, toRailX1(lam1), 332, {
      color: "var(--la-svg-blue)",
      r: 11,
      hitR: 25,
      label: "λ₁",
      pulse: true,
      attrs: { "aria-label": "Drag rank-1 factor weight lambda 1" },
      onDrag: {
        onMove: (px) => {
          lam1 = clamp(Math.round(((px - railX1) / 190) * 6.0 * 10) / 10, 0, 6.0);
          render();
        },
      },
    });
    const hL2 = ctx.handle(handleLayer, toRailX2(lam2), 332, {
      color: "var(--la-svg-mint)",
      r: 11,
      hitR: 25,
      label: "λ₂",
      attrs: { "aria-label": "Drag rank-2 factor weight lambda 2" },
      onDrag: {
        onMove: (px) => {
          lam2 = clamp(Math.round(((px - 340) / 190) * 5.0 * 10) / 10, 0, 5.0);
          rankR = lam2 > 0.05 ? 2 : 1;
          render();
        },
      },
    });

    function approxTensor(r) {
      return [0, 1].map((k) =>
        [0, 1].map((i) =>
          [0, 1].map((j) => {
            let s = lam1 * a1[i] * b1[j] * c1[k];
            if (r >= 2) s += lam2 * a2[i] * b2[j] * c2[k];
            return s;
          }),
        ),
      );
    }

    function render() {
      drawLayer.replaceChildren();
      const Ak = approxTensor(rankR);

      let err2 = 0, tot2 = 0;
      for (let k = 0; k < 2; k++) {
        for (let i = 0; i < 2; i++) {
          for (let j = 0; j < 2; j++) {
            err2 += (T[k][i][j] - Ak[k][i][j]) ** 2;
            tot2 += T[k][i][j] ** 2;
          }
        }
      }
      tot2 = Math.max(1e-6, tot2);

      drawMatrixCard(ctx, drawLayer, 32, 42, 134, 146, "True T[:,:,0] (Tap)", T[0], { digits: 1, accent: "var(--la-svg-blue)" });
      drawMatrixCard(ctx, drawLayer, 178, 42, 134, 146, "True T[:,:,1] (Tap)", T[1], { digits: 1, accent: "var(--la-svg-blue)" });

      // Clickable tensor slice cells on True T[:,:,0] and True T[:,:,1]
      [32, 178].forEach((cardX, sliceIdx) => {
        for (let i = 0; i < 2; i++) {
          for (let j = 0; j < 2; j++) {
            const cx = cardX + 14 + j * 56;
            const cy = 74 + i * 54;
            const hit = ctx.shape(drawLayer, "rect", {
              x: cx,
              y: cy,
              width: 50,
              height: 48,
              rx: 8,
              fill: "transparent",
              stroke: "var(--la-svg-blue)",
              "stroke-width": 1.2,
              "stroke-dasharray": "3 3",
              class: "la-clickable",
              role: "button",
              tabindex: 0,
              "aria-label": `Perturb tensor entry T[${i},${j},${sliceIdx}]`,
            });
            const bump = () => {
              T[sliceIdx][i][j] = Number((T[sliceIdx][i][j] + 0.5 > 6.5 ? -1.5 : T[sliceIdx][i][j] + 0.5).toFixed(1));
              ctx.sfx.pop();
              render();
            };
            hit.addEventListener("click", bump);
            hit.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); bump(); } });
          }
        }
      });

      drawMatrixCard(ctx, drawLayer, 328, 42, 134, 146, `CP Rank-${rankR} [:,:,0]`, Ak[0], { digits: 1, accent: "var(--la-svg-mint)" });
      drawMatrixCard(ctx, drawLayer, 474, 42, 134, 146, `CP Rank-${rankR} [:,:,1]`, Ak[1], { digits: 1, accent: "var(--la-svg-mint)" });

      ctx.shape(drawLayer, "rect", { x: 48, y: 212, width: 544, height: 158, rx: 16, class: "la-svg-panel", "stroke-width": 1.4 });
      placeLabel(ctx, drawLayer, 320, 238, `CP Decomposition: T ≈ Σ_{r=1}^${rankR} λ_r (a_r ⊗ b_r ⊗ c_r)`, "var(--la-svg-violet)", "middle", 13.5);
      placeLabel(ctx, drawLayer, 320, 266, `Residual ‖T − T_CP‖_F = ${fmt(Math.sqrt(err2), 2)}  (${fmt(Math.max(0, 1 - err2 / tot2) * 100, 1)}% energy)`, err2 < 0.05 ? "var(--la-svg-mint)" : "var(--la-svg-amber)", "middle", 12.5);

      placeLabel(ctx, drawLayer, 205, 304, `Fiber 1 Weight λ₁ = ${fmt(lam1, 1)}`, "var(--la-svg-blue)", "middle", 12);
      ctx.shape(drawLayer, "line", { x1: railX1, y1: 332, x2: railX1 + 190, y2: 332, stroke: "var(--la-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });

      placeLabel(ctx, drawLayer, 435, 304, `Fiber 2 Weight λ₂ = ${fmt(lam2, 1)}`, "var(--la-svg-mint)", "middle", 12);
      ctx.shape(drawLayer, "line", { x1: 340, y1: 332, x2: railX2, y2: 332, stroke: "var(--la-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });

      moveHandle(hL1, toRailX1(lam1), 332);
      moveHandle(hL2, toRailX2(lam2), 332);

      ctx.status(err2 < 0.05 ? "Exact CP Rank-2 match! Tap tensor entries to perturb or drag λ₁, λ₂!" : `Residual = ${fmt(Math.sqrt(err2), 2)} — drag λ₁, λ₂ or switch to Rank 2!`, err2 < 0.05 ? "good" : "");
      addReadout(ctx, [
        ["CP Tensor Rank", `${rankR} / 2`, "var(--la-svg-violet)"],
        ["Frobenius Error", fmt(Math.sqrt(err2), 2), err2 < 0.05 ? "var(--la-svg-mint)" : "var(--la-svg-coral)"],
        ["Weights (λ₁, λ₂)", `(${fmt(lam1, 1)}, ${fmt(lam2, 1)})`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "1", label: "Rank 1 (a₁⊗b₁⊗c₁)" }, { value: "2", label: "Rank 2 (Two Fibers)" }], String(rankR), (v) => { rankR = Number(v); ctx.sfx.chime(); render(); }),
      ctx.btn("↺ Reset Tensor", () => { T = makeBaseT(); lam1 = 4.0; lam2 = 2.5; rankR = 2; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 7.6: Symplectic Matrices J
  function mountSymplecticMatricesJ(ctx) {
    const svg = ctx.svg("Symplectic transformations M^T J M = J preserving phase-space area omega(u,v)", "0 0 640 400");
    ctx.stage.append(svg);

    let op = "shear"; // shear | squeeze | rot
    let param = 0.8;

    const ox = 260, oy = 210, sc = 62;
    const toPx = (q) => ox + q * sc;
    const toPy = (p) => oy - p * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hp = ctx.handle(handleLayer, 320 + param * 90, 344, {
      color: "var(--la-svg-violet)",
      r: 12,
      hitR: 25,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag symplectic parameter" },
      onDrag: {
        onMove: (px) => {
          param = clamp(Math.round(((px - 320) / 90) * 10) / 10, -1.2, 1.2);
          render();
        },
      },
    });

    function getM() {
      if (op === "shear") return [1, param, 0, 1];
      if (op === "squeeze") {
        const s = Math.exp(param * 0.5);
        return [s, 0, 0, 1 / s];
      }
      return [Math.cos(param), -Math.sin(param), Math.sin(param), Math.cos(param)];
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: -2, yMax: 2 });
      placeLabel(ctx, drawLayer, toPx(2.8), oy - 8, "position q", "var(--la-svg-muted)", "end", 11);
      placeLabel(ctx, drawLayer, ox + 10, 42, "momentum p", "var(--la-svg-muted)", "start", 11);

      const M = getM();
      // Phase-space unit square [0,1]x[0,1] -> symplectic image
      const sq = [[0, 0], [1, 0], [1, 1], [0, 1]];
      ctx.shape(drawLayer, "polygon", { points: sq.map(([q, p]) => `${toPx(q)},${toPy(p)}`).join(" "), fill: "none", stroke: "var(--la-svg-muted)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "polygon", {
        points: sq.map(([q, p]) => `${toPx(M[0] * q + M[1] * p)},${toPy(M[2] * q + M[3] * p)}`).join(" "),
        fill: "var(--la-svg-mint-fill)",
        stroke: "var(--la-svg-mint)",
        "stroke-width": 3,
      });

      const det = M[0] * M[3] - M[1] * M[2];
      drawMatrixCard(ctx, drawLayer, 444, 34, 174, 118, "Symplectic M ∈ Sp(2)", [[M[0], M[1]], [M[2], M[3]]], { digits: 2, accent: "var(--la-svg-mint)" });

      // Parameter rail
      ctx.shape(drawLayer, "line", { x1: 200, y1: 344, x2: 440, y2: 344, stroke: "var(--la-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(hp, 320 + param * 90, 344);

      ctx.status(`Mᵀ J M = J holds! Phase-space area ω(Mu, Mv) = det(M) = ${fmt(det, 3)} (Liouville!)`, "good");
      addReadout(ctx, [
        ["Area det(M)", fmt(det, 3), "var(--la-svg-mint)"],
        ["Mᵀ J M − J", "0.000 (Exact!)", "var(--la-svg-mint)"],
        ["Parameter t", fmt(param, 1)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "shear", label: "Drift Shear" }, { value: "squeeze", label: "Hyperbolic Squeeze" }, { value: "rot", label: "Harmonic Spin" }], op, (v) => { op = v; ctx.sfx.whoosh(); render(); }),
    ]);
    render();
  }

  // 7.7: Toeplitz Szegő Asymptotics
  function mountToeplitzSzegoAsymptotics(ctx) {
    const svg = ctx.svg("Banded symmetric Toeplitz eigenvalues converging to the Fourier symbol f(theta)", "0 0 640 400");
    ctx.stage.append(svg);

    let N = 8;
    let b = 1.0; // tridiagonal Toeplitz: diag = 2, offdiag = -b -> symbol f(θ) = 2 - 2b cos(θ)
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      drawLayer.replaceChildren();
      // Plot symbol curve f(θ) = 2 - 2b cos(θ) for θ ∈ [0, π]
      const ox = 72, oy = 312, w = 516, h = 236;
      ctx.shape(drawLayer, "rect", { x: ox, y: oy - h, width: w, height: h, rx: 12, class: "la-svg-panel", "stroke-width": 1.4 });
      placeLabel(ctx, drawLayer, 330, 56, `Szegő Symbol f(θ) = 2 − 2(${fmt(b, 1)})cos θ  vs  T_${N} Eigenvalues`, "var(--la-svg-ink)", "middle", 13.5);

      const toX = (th) => ox + (th / Math.PI) * w;
      const toY = (val) => oy - (val / 4.4) * h;

      const curvePts = [];
      for (let i = 0; i <= 80; i++) {
        const th = (i / 80) * Math.PI;
        curvePts.push(`${toX(th).toFixed(1)},${toY(2 - 2 * b * Math.cos(th)).toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polyline", { points: curvePts.join(" "), fill: "none", stroke: "var(--la-svg-blue)", "stroke-width": 3.5 });

      // Exact N eigenvalues of tridiagonal Toeplitz: λ_k = 2 - 2b cos(kπ / (N+1))
      for (let k = 1; k <= N; k++) {
        const th = (k * Math.PI) / (N + 1);
        const lam = 2 - 2 * b * Math.cos(th);
        ctx.shape(drawLayer, "circle", { cx: toX(th), cy: toY(lam), r: N > 16 ? 4 : 6, fill: "var(--la-svg-mint)", stroke: "var(--la-svg-panel)", "stroke-width": 1.5 });
      }

      placeLabel(ctx, drawLayer, ox + 12, oy - 12, "θ = 0", "var(--la-svg-muted)", "start", 11);
      placeLabel(ctx, drawLayer, ox + w - 12, oy - 12, "θ = π", "var(--la-svg-muted)", "end", 11);

      ctx.status(`As N = ${N} grows, Toeplitz eigenvalues trace the continuous symbol f(θ) uniformly!`, "good");
      addReadout(ctx, [
        ["Matrix Size N", `${N} × ${N}`, "var(--la-svg-mint)"],
        ["Symbol Range", `[${fmt(2 - 2 * b, 2)}, ${fmt(2 + 2 * b, 2)}]`, "var(--la-svg-blue)"],
        ["Off-diag −b", fmt(-b, 1)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "4", label: "N = 4" }, { value: "8", label: "N = 8" }, { value: "16", label: "N = 16" }, { value: "32", label: "N = 32" }], String(N), (v) => { N = Number(v); ctx.sfx.chime(); render(); }),
      ctx.btn("Toggle b (0.6 / 1.0)", () => { b = b === 1.0 ? 0.6 : 1.0; ctx.sfx.pop(); render(); }, { className: "la-btn-sky" }),
    ]);
    render();
  }

  // 7.8: Random Matrix Wigner Semicircle (<canvas> + SVG overlay)
  function mountWignerSemicircleRmt(ctx) {
    const wrap = ctx.E("div", { class: "la-canvas-wrap" });
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 400;
    const svg = ctx.svg("Wigner semicircle distribution of random symmetric matrix eigenvalues", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    let N = 24;
    let trials = 18;
    let seed = 1;

    function mulberry32(a) {
      return function () {
        let t = (a += 0x6d2b79f5);
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
      };
    }

    function computeHistogram() {
      const rand = mulberry32(seed * 997 + N * 31);
      const bins = new Array(24).fill(0);
      const eigs = [];
      const scale = 1 / Math.sqrt(N);

      for (let t = 0; t < trials; t++) {
        // Build N x N real symmetric GOE matrix
        const M = Array.from({ length: N }, () => new Float64Array(N));
        for (let i = 0; i < N; i++) {
          for (let j = i; j < N; j++) {
            const u1 = Math.max(1e-6, rand());
            const u2 = rand();
            const g = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
            const val = (i === j ? Math.SQRT2 * g : g) * scale;
            M[i][j] = M[j][i] = val;
          }
        }
        // Fast symmetric Jacobi (limited sweeps for smooth 60fps)
        for (let sw = 0; sw < 5; sw++) {
          for (let p = 0; p < N; p++) {
            for (let q = p + 1; q < N; q++) {
              const apq = M[p][q];
              if (Math.abs(apq) < 1e-4) continue;
              const tau = (M[q][q] - M[p][p]) / (2 * apq);
              const tt = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
              const c = 1 / Math.sqrt(1 + tt * tt), s = tt * c;
              M[p][p] -= tt * apq;
              M[q][q] += tt * apq;
              M[p][q] = M[q][p] = 0;
              for (let r = 0; r < N; r++) {
                if (r !== p && r !== q) {
                  const arp = M[r][p], arq = M[r][q];
                  M[r][p] = M[p][r] = c * arp - s * arq;
                  M[r][q] = M[q][r] = s * arp + c * arq;
                }
              }
            }
          }
        }
        for (let i = 0; i < N; i++) {
          const ev = M[i][i];
          eigs.push(ev);
          const b = Math.floor(((ev + 2.4) / 4.8) * bins.length);
          if (b >= 0 && b < bins.length) bins[b]++;
        }
      }
      return { bins, total: eigs.length };
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      const g2d = canvas.getContext("2d");
      g2d.clearRect(0, 0, 640, 400);

      const { bins, total } = computeHistogram();
      const ox = 70, oy = 328, w = 500, h = 236;
      const bw = w / bins.length;
      const binW = 4.8 / bins.length;

      // Draw crisp histogram bars on <canvas>
      const isDark = document.documentElement.dataset.theme === "dark";
      g2d.fillStyle = isDark ? "rgba(110, 231, 183, 0.45)" : "rgba(10, 92, 71, 0.35)";
      g2d.strokeStyle = isDark ? "#6ee7b7" : "#0a5c47";
      g2d.lineWidth = 1.5;

      for (let i = 0; i < bins.length; i++) {
        const density = bins[i] / (total * binW);
        const bh = clamp((density / 0.42) * h, 0, h);
        const x = ox + i * bw + 1;
        const y = oy - bh;
        g2d.fillRect(x, y, bw - 2, bh);
        g2d.strokeRect(x, y, bw - 2, bh);
      }

      // Draw SVG axes + exact Wigner Semicircle ρ(λ) = (1 / 2π) √(4 - λ²)
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: ox + w, y2: oy, stroke: "var(--la-svg-muted)", "stroke-width": 2 });
      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const lam = -2.0 + (i / 100) * 4.0;
        const rho = Math.sqrt(Math.max(0, 4 - lam * lam)) / (2 * Math.PI);
        const px = ox + ((lam + 2.4) / 4.8) * w;
        const py = oy - (rho / 0.42) * h;
        pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polyline", { points: pts.join(" "), fill: "none", stroke: "var(--la-svg-coral)", "stroke-width": 3.5 });
      placeLabel(ctx, drawLayer, 320, 48, `Wigner Semicircle Law (${total} eigenvalues, N=${N})`, "var(--la-svg-ink)", "middle", 14);
      placeLabel(ctx, drawLayer, ox + (( -2 + 2.4) / 4.8) * w, oy + 20, "−2", "var(--la-svg-muted)", "middle", 12);
      placeLabel(ctx, drawLayer, ox + ((  0 + 2.4) / 4.8) * w, oy + 20, "0", "var(--la-svg-muted)", "middle", 12);
      placeLabel(ctx, drawLayer, ox + ((  2 + 2.4) / 4.8) * w, oy + 20, "+2", "var(--la-svg-muted)", "middle", 12);

      ctx.status(`Sampled ${trials} random ${N}×${N} symmetric matrices — spectrum fills the Wigner semicircle [−2, 2]!`, "good");
      addReadout(ctx, [
        ["Matrix Size N", `${N} × ${N}`, "var(--la-svg-mint)"],
        ["Eigenvalues", String(total), "var(--la-svg-blue)"],
        ["Support Edge", "[−2σ, +2σ] = [−2, +2]", "var(--la-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "12", label: "N = 12" }, { value: "24", label: "N = 24" }, { value: "36", label: "N = 36" }], String(N), (v) => { N = Number(v); ctx.sfx.chime(); render(); }),
      ctx.btn("🎲 Resample Ensemble", () => { seed++; ctx.sfx.whoosh(); render(); }, { primary: true }),
    ]);
    render();
  }

  const chapters = [
    {
      id: "grassmannian-stiefel-manifolds",
      tier: "phd",
      icon: "🌐",
      title: "Grassmannian & Stiefel Manifolds",
      prompt: "Rotate frames on the Stiefel circle and flip u → −u to see Grassmannian subspaces stay unchanged!",
      speech: {
        en: "Compare orthonormal frames on the Stiefel manifold against unoriented subspaces on the Grassmannian!",
        fr: "Compare les repères orthonormés de la variété de Stiefel aux sous-espaces de la grassmannienne !",
        zh: "对比斯蒂费尔流形上的正交标架与格拉斯曼流形上的无向子空间：翻转符号后子空间完全不变！",
        yue: "對比斯蒂費爾流形上嘅正交標架同格拉斯曼流形上嘅子空間：反轉正負號後子空間完全不變！",
      },
      biggerIdea: {
        summary: "The Stiefel manifold V_k(ℝⁿ) tracks ordered orthonormal frames, whereas the Grassmannian Gr(k, n) = V_k(ℝⁿ)/O(k) quotients out basis rotations to track pure subspaces.",
        formula: "Gr(k, n) = Vₖ(ℝⁿ) / O(k),   θ = arccos |u · v|",
        note: "Riemannian optimization on Grassmannians powers adaptive subspace tracking and PCA on streaming data.",
      },
      mount: (ctx) => mountGrassmannianStiefel(wrapCtx(ctx)),
    },
    {
      id: "hilbert-schmidt-nuclear-norm",
      tier: "phd",
      icon: "📊",
      title: "Hilbert-Schmidt & Nuclear Norm",
      prompt: "Drag singular value pair (σ₁, σ₂) and compare nuclear ‖A‖*, Frobenius ‖A‖_F, and spectral ‖A‖₂!",
      speech: {
        en: "Compare the nuclear norm, Hilbert-Schmidt Frobenius norm, and spectral operator norm on singular values!",
        fr: "Compare la norme nucléaire, la norme de Hilbert-Schmidt et la norme spectrale d'un opérateur !",
        zh: "拖动奇异值对，比较迹核范数、希尔伯特-施密特范数与算子谱范数的几何单位球！",
        yue: "拖動奇異值對，比較核範數、希爾伯特-施密特範數同算子譜範數嘅單位球！",
      },
      biggerIdea: {
        summary: "Schatten p-norms apply ℓᵖ to a matrix's singular values: p=1 gives the convex Nuclear norm (matrix completion), p=2 gives Hilbert-Schmidt/Frobenius, and p=∞ gives operator norm.",
        formula: "‖A‖_* = Σσᵢ ≥ ‖A‖_F = √(Σσᵢ²) ≥ ‖A‖₂ = σ_max",
        note: "Just as L¹ promotes sparse vectors, the Nuclear norm promotes low-rank matrices!",
      },
      mount: (ctx) => mountHilbertSchmidtNuclear(wrapCtx(ctx)),
    },
    {
      id: "weyl-perturbation-bounds",
      tier: "phd",
      icon: "📏",
      title: "Weyl Perturbation Bounds",
      prompt: "Drag perturbation noise ‖E‖₂ and verify that shifted eigenvalues never escape Weyl's ±‖E‖₂ band!",
      speech: {
        en: "Perturb a symmetric matrix and watch Weyl's theorem lock every eigenvalue inside a strict safety band!",
        fr: "Perturbe une matrice symétrique et vérifie que le théorème de Weyl enferme chaque valeur propre dans une bande stricte !",
        zh: "给对称矩阵加入任意对称扰动 E，外尔不等式保证每个特征值偏移量都不超过 E 的谱范数！",
        yue: "對對稱矩陣加入任意對稱擾動 E，外爾不等式保證每個特徵值偏移量都唔會超過 E 嘅譜範數！",
      },
      biggerIdea: {
        summary: "Weyl's inequality guarantees symmetric eigenvalues are globally 1-Lipschitz under spectral perturbations—even when eigenvectors spin wildly!",
        formula: "|λᵢ(A + E) − λᵢ(A)| ≤ ‖E‖₂",
        note: "Even if a symmetric matrix has nearly equal eigenvalues whose eigenvectors rotate 45°, the eigenvalues themselves stay rock-steady!",
      },
      mount: (ctx) => mountWeylPerturbationBounds(wrapCtx(ctx)),
    },
    {
      id: "birkhoff-polytope-doubly-stochastic",
      tier: "phd",
      icon: "💠",
      title: "Birkhoff Doubly-Stochastic Polytope",
      prompt: "Drag weight θ inside the permutation triangle — every row and column always sums to 1.00!",
      speech: {
        en: "Move inside the Birkhoff polytope to blend permutation matrices while keeping every row and column sum equal to one!",
        fr: "Déplace-toi dans le polytope de Birkhoff pour combiner des matrices de permutation à sommes de lignes et colonnes égales à un !",
        zh: "在伯克霍夫多面体内部拖动权重，任意混合置换矩阵得到的双随机矩阵每行每列和永远为一！",
        yue: "喺伯克霍夫多面體入面拖動權重，混合置換矩陣得到嘅雙隨機矩陣每行每列之和永遠等於一！",
      },
      biggerIdea: {
        summary: "The Birkhoff–von Neumann theorem proves that the extreme vertices of the convex polytope of doubly stochastic matrices are precisely the permutation matrices!",
        formula: "M = Σ θ_π P_π   (θ_π ≥ 0,  Σθ_π = 1)",
        note: "Optimal transport, Sinkhorn scaling, and differentiable sorting relax permutations onto the Birkhoff polytope.",
      },
      mount: (ctx) => mountBirkhoffPolytope(wrapCtx(ctx)),
    },
    {
      id: "tensor-cp-tucker-rank",
      tier: "phd",
      icon: "🧊",
      title: "Tensor CP & Tucker Rank",
      prompt: "Step CP rank R = 1..2 outer products a⊗b⊗c to reconstruct both 3D tensor slices cleanly!",
      speech: {
        en: "Stack rank-one outer products to reconstruct a three-dimensional tensor slice by slice!",
        fr: "Empile des produits tensoriels de rang 1 pour reconstruire un tenseur 3D tranche par tranche !",
        zh: "叠加秩一外积向量构建三维张量，对比张量 CP 秩与矩阵秩的本质区别！",
        yue: "疊加秩一外積向量重建三維張量，對比張量 CP 秩同矩陣秩嘅分別！",
      },
      biggerIdea: {
        summary: "CP decomposition expresses a 3-way tensor as a minimal sum of rank-1 outer products aᵣ ⊗ bᵣ ⊗ cᵣ, while Tucker factorizes along mode unfoldings with a core tensor.",
        formula: "T ≈ Σ_{r=1}^R λᵣ (aᵣ ⊗ bᵣ ⊗ cᵣ)",
        note: "Unlike 2D matrices, a 3D tensor's best low-rank approximation may not always exist—making tensor rank subtle and rich!",
      },
      mount: (ctx) => mountTensorCpTucker(wrapCtx(ctx)),
    },
    {
      id: "symplectic-matrices-j",
      tier: "phd",
      icon: "⏳",
      title: "Symplectic Matrices J",
      prompt: "Sweep drift shears, squeezes, and harmonic spins — every symplectic M preserves phase-space area!",
      speech: {
        en: "Apply symplectic shears and squeezes in phase space and watch Hamilton's area form stay conserved!",
        fr: "Applique cisaillements et rotations symplectiques dans l'espace des phases en préservant l'aire hamiltonienne !",
        zh: "在位置-动量相空间中施加辛变换，无论怎么拉伸剪切，哈密顿相体积始终严格守恒！",
        yue: "喺位置-動量相空間施加辛變換，無論點樣拉伸剪切，哈密頓相體積始終嚴格守恒！",
      },
      biggerIdea: {
        summary: "Symplectic matrices preserve the skew-symmetric form ω(u, v) = uᵀ J v, forming the Lie group Sp(2n) underlying Hamiltonian mechanics and geometric numerical integrators.",
        formula: "Mᵀ J M = J,   J = [[0, 1], [−1, 0]]",
        note: "Symplectic integrators (like Verlet) conserve long-time orbital energy far better than standard RK4!",
      },
      mount: (ctx) => mountSymplecticMatricesJ(wrapCtx(ctx)),
    },
    {
      id: "toeplitz-szego-asymptotics",
      tier: "phd",
      icon: "🎼",
      title: "Toeplitz Szegő Asymptotics",
      prompt: "Increase banded Toeplitz matrix size N = 4..32 and watch its discrete eigenvalues trace symbol f(θ)!",
      speech: {
        en: "Grow the Toeplitz matrix size N and watch its discrete eigenvalues trace the continuous Fourier symbol curve!",
        fr: "Augmente la taille N de la matrice de Toeplitz et regarde ses valeurs propres tracer le symbole continu f(θ) !",
        zh: "不断增大带状托普利茨矩阵的阶数 N，看离散特征值越来越密地贴合连续傅里叶符号曲线！",
        yue: "不斷增大托普利茨矩陣階數 N，睇下離散特徵值點樣越嚟越密地貼合連續符號曲線！",
      },
      biggerIdea: {
        summary: "Szegő's Limit Theorem proves that as Toeplitz size N → ∞, the empirical eigenvalue distribution of T_N converges weakly to values sampled from its Fourier symbol f(θ).",
        formula: "(1/N) Σ_{k=1}^N φ(λ_k(T_N))  →  (1/2π) ∫_0^{2π} φ(f(θ)) dθ",
        note: "Even though finite Toeplitz matrices are not circulant (boundary effects!), their bulk spectra still match f(θ)!",
      },
      mount: (ctx) => mountToeplitzSzegoAsymptotics(wrapCtx(ctx)),
    },
    {
      id: "wigner-semicircle-rmt",
      tier: "phd",
      icon: "🎲",
      title: "Random Matrix Wigner Semicircle",
      prompt: "Resample random N×N symmetric matrices on the live canvas and watch eigenvalues fill Wigner's semicircle!",
      speech: {
        en: "Sample random symmetric matrices and watch their eigenvalues magically form Eugene Wigner's universal semicircle law!",
        fr: "Échantillonne des matrices symétriques aléatoires et vois leurs valeurs propres dessiner le demi-cercle de Wigner !",
        zh: "随机采样大规模对称高斯矩阵，特征值直方图竟然奇迹般地收敛成维格纳半圆分布律！",
        yue: "隨機採樣對稱高斯矩陣，特徵值直方圖竟然收斂成維格納半圓分佈律！",
      },
      biggerIdea: {
        summary: "For large N×N symmetric matrices with i.i.d. zero-mean entries scaled by 1/√N, random fluctuations average out into the universal Wigner Semicircle density on [−2, 2].",
        formula: "ρ(λ) = (1 / 2π) √(4 − λ²)   for |λ| ≤ 2",
        note: "Random matrix theory underpins heavy nuclei spectra, high-dimensional covariance denoising (Marchenko-Pastur), and deep neural network Hessians!",
      },
      mount: (ctx) => mountWignerSemicircleRmt(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("linear_algebra", "u7-manifolds-random-phd", chapters);
  }
})();
