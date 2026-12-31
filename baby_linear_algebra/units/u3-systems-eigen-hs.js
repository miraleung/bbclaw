/* Unit 3 (High School): Gaussian Elimination, Rank, Basis, Eigenlines, Least Squares & 3D Planes (9 chapters). */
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
  } = K;

  // 3.1 (Preserved): Gaussian Elimination & RREF
  function mountRrefPivoter(ctx) {
    const svg = ctx.svg("Gaussian elimination row operations reducing 2x2 matrix to identity", "0 0 640 400");
    ctx.stage.append(svg);

    let step = 0;
    const states = [
      { label: "Start: 2×2 Matrix A", m: [[2, 4], [1, 5]], note: "Target: reduce A to Identity I = [[1,0],[0,1]]." },
      { label: "Step 1: R₁ ← ½ R₁ (Pivot = 1)", m: [[1, 2], [1, 5]], note: "Scale row 1 so top-left pivot becomes 1." },
      { label: "Step 2: R₂ ← R₂ − R₁ (Clear below)", m: [[1, 2], [0, 3]], note: "Eliminate the entry below pivot 1." },
      { label: "Step 3: R₂ ← ⅓ R₂ (Second pivot = 1)", m: [[1, 2], [0, 1]], note: "Normalize row 2 so second pivot becomes 1." },
      { label: "Step 4: R₁ ← R₁ − 2 R₂ (RREF = I!)", m: [[1, 0], [0, 1]], note: "Back-substitute above pivot 2 to reach Identity I!" },
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      drawLayer.replaceChildren();
      const s = states[step];
      const [[a, b], [c, d]] = s.m;

      ctx.shape(drawLayer, "rect", { x: 46, y: 58, width: 248, height: 236, rx: 18, class: "la-svg-panel", stroke: step === 4 ? "var(--la-svg-mint)" : "var(--la-svg-blue)", "stroke-width": 2.5 });
      placeLabel(ctx, drawLayer, 170, 90, s.label, "var(--la-svg-muted)", "middle", 13);

      const vals = [
        [a, 118, 166],
        [b, 222, 166],
        [c, 118, 240],
        [d, 222, 240],
      ];
      for (const [val, vx, vy] of vals) {
        ctx.shape(drawLayer, "rect", { x: vx - 36, y: vy - 28, width: 72, height: 48, rx: 10, fill: step === 4 ? "var(--la-svg-mint-fill)" : "var(--la-svg-blue-fill)" });
        ctx.shape(drawLayer, "text", { x: vx, y: vy + 6, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--la-svg-ink)" }, fmt(val, val % 1 === 0 ? 0 : 1));
      }

      const ox = 446, oy = 216, sc = 24;
      ctx.shape(drawLayer, "rect", { x: 316, y: 58, width: 274, height: 236, rx: 18, class: "la-svg-panel", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "line", { x1: 332, y1: oy, x2: 572, y2: oy, stroke: "var(--la-svg-grid)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: 76, x2: ox, y2: 278, stroke: "var(--la-svg-grid)", "stroke-width": 1.6 });

      drawArrow(ctx, drawLayer, ox, oy, ox + a * sc, oy - b * sc, "var(--la-svg-blue)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, ox + c * sc, oy - d * sc, "var(--la-svg-amber)", { width: 4.5 });
      placeLabel(ctx, drawLayer, 453, 326, "Row Vectors (Blue = R₁, Gold = R₂)", "var(--la-svg-muted)", "middle", 12.5);

      ctx.status(s.note, step === 4 ? "good" : "");
      addReadout(ctx, [
        ["RREF Progress", `${step} / 4`, step === 4 ? "var(--la-svg-mint)" : "var(--la-svg-blue)"],
        ["Row 1", `[${fmt(a, 1)}, ${fmt(b, 1)}]`, "var(--la-svg-blue)"],
        ["Row 2", `[${fmt(c, 1)}, ${fmt(d, 1)}]`, "var(--la-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("◀ Undo Step", () => { step = Math.max(0, step - 1); ctx.sfx.pop(); render(); }, { className: "la-btn-sky" }),
      ctx.btn("Step RREF ▶", () => { step = Math.min(4, step + 1); if (step === 4) ctx.sfx.win(); else ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("↺ Reset", () => { step = 0; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 3.2 (Preserved): Rank, Nullspace & Collapse
  function mountRankNullspace(ctx) {
    const svg = ctx.svg("Matrix rank 2 versus rank 1 nullspace collapse", "0 0 640 400");
    ctx.stage.append(svg);

    let rankMode = "rank1";
    let v = [1.4, 1.4];

    const matrices = {
      rank2: { label: "Rank 2 (Full 2D)", m: [1.2, 0.2, 0.1, 1.1] },
      rank1: { label: "Rank 1 (Squashed to Line)", m: [1.0, -1.0, 0.5, -0.5] },
      rank0: { label: "Rank 0 (Crushed to Origin)", m: [0, 0, 0, 0] },
    };

    const ox = 320, oy = 200, sc = 56;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const vHandle = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--la-svg-blue)",
      r: 13,
      hitR: 26,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag input vector v to test the nullspace" },
      onDrag: {
        onMove: (px, py) => {
          v = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 2.5),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.0, 2.0),
          ];
          if (rankMode === "rank1" && Math.abs(v[0] - v[1]) < 0.18) v[1] = v[0];
          ctx.sfx.tone(240 + Math.hypot(v[0], v[1]) * 50, 0.05);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const [a, b, c, d] = matrices[rankMode].m;
      drawGrid(ctx, plotLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -2, yMax: 2 });

      for (let gx = -2; gx <= 2; gx++) {
        for (let gy = -2; gy <= 2; gy++) {
          ctx.shape(plotLayer, "circle", { cx: toPx(a * gx + b * gy), cy: toPy(c * gx + d * gy), r: 4.5, fill: "var(--la-svg-mint)", opacity: 0.55 });
        }
      }

      if (rankMode === "rank1") {
        ctx.shape(plotLayer, "line", { x1: toPx(-2.6), y1: toPy(-2.6), x2: toPx(2.6), y2: toPy(2.6), stroke: "var(--la-svg-violet)", "stroke-width": 4, "stroke-dasharray": "7 5" });
        placeLabel(ctx, plotLayer, toPx(2.1), toPy(2.3), "Nullspace Av = 0", "var(--la-svg-violet)", "start", 12.5);
      }

      const av = [a * v[0] + b * v[1], c * v[0] + d * v[1]];
      const inNull = Math.hypot(av[0], av[1]) < 0.08;

      drawArrow(ctx, plotLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--la-svg-blue)", { width: 4 });
      drawArrow(ctx, plotLayer, ox, oy, toPx(av[0]), toPy(av[1]), inNull ? "var(--la-svg-violet)" : "var(--la-svg-amber)", { width: 5 });

      moveHandle(vHandle, toPx(v[0]), toPy(v[1]));

      const rank = rankMode === "rank2" ? 2 : rankMode === "rank1" ? 1 : 0;
      const nullity = 2 - rank;

      ctx.status(
        inNull
          ? "Bullseye! Vector v sits in the Nullspace, so Av collapses straight to (0,0)!"
          : `Rank ${rank} + Nullity ${nullity} = 2! Drag v onto the purple ray to crush Av to zero.`,
        inNull ? "good" : "",
      );

      addReadout(ctx, [
        ["Rank / Nullity", `Rank ${rank} · Nullity ${nullity}`, "var(--la-svg-violet)"],
        ["Input v", `(${fmt(v[0], 1)}, ${fmt(v[1], 1)})`, "var(--la-svg-blue)"],
        ["Output Av", `(${fmt(av[0], 2)}, ${fmt(av[1], 2)})`, inNull ? "var(--la-svg-violet)" : "var(--la-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "rank2", label: "Rank 2 (Plane)" }, { value: "rank1", label: "Rank 1 (Line)" }, { value: "rank0", label: "Rank 0 (Point)" }], rankMode, (m) => { rankMode = m; render(); }),
    ]);
    render();
  }

  // 3.3: Basis & Change of Coordinates
  function mountBasisChangeCoords(ctx) {
    const svg = ctx.svg("Change of basis transforming standard coordinates to tilted B coordinates", "0 0 640 400");
    ctx.stage.append(svg);

    let b1 = [1.5, 0.4];
    let b2 = [0.3, 1.4];
    let P = [2.1, 1.9];

    const ox = 290, oy = 215, sc = 48;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hb1 = ctx.handle(handleLayer, toPx(b1[0]), toPy(b1[1]), {
      color: "var(--la-svg-blue)",
      r: 11,
      hitR: 24,
      label: "b₁",
      attrs: { "aria-label": "Drag basis vector b1" },
      onDrag: {
        onMove: (px, py) => {
          b1 = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 2.5), clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.0, 2.0)];
          render();
        },
      },
    });
    const hb2 = ctx.handle(handleLayer, toPx(b2[0]), toPy(b2[1]), {
      color: "var(--la-svg-amber)",
      r: 11,
      hitR: 24,
      label: "b₂",
      attrs: { "aria-label": "Drag basis vector b2" },
      onDrag: {
        onMove: (px, py) => {
          b2 = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 2.5), clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.0, 2.0)];
          render();
        },
      },
    });
    const hP = ctx.handle(handleLayer, toPx(P[0]), toPy(P[1]), {
      color: "var(--la-svg-violet)",
      r: 13,
      hitR: 26,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag target point P" },
      onDrag: {
        onMove: (px, py) => {
          P = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -3.5, 3.5), clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.5, 2.5)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 3 });

      const det = b1[0] * b2[1] - b1[1] * b2[0];
      const singular = Math.abs(det) < 0.14;

      if (!singular) {
        const c1 = (P[0] * b2[1] - P[1] * b2[0]) / det;
        const c2 = (b1[0] * P[1] - b1[1] * P[0]) / det;
        const mid = [c1 * b1[0], c1 * b1[1]];
        ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(mid[0]), y2: toPy(mid[1]), stroke: "var(--la-svg-blue)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
        ctx.shape(drawLayer, "line", { x1: toPx(mid[0]), y1: toPy(mid[1]), x2: toPx(P[0]), y2: toPy(P[1]), stroke: "var(--la-svg-amber)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
        callout(ctx, drawLayer, 505, 52, `[P]_B = (${fmt(c1, 2)}, ${fmt(c2, 2)})`, { color: "var(--la-svg-violet)", stroke: "var(--la-svg-violet)" });
        ctx.status(`In standard grid P=(${fmt(P[0], 1)}, ${fmt(P[1], 1)}), in B-grid [P]_B=(${fmt(c1, 2)}, ${fmt(c2, 2)})!`, "good");
        addReadout(ctx, [
          ["Standard [P]_E", `(${fmt(P[0], 1)}, ${fmt(P[1], 1)})`, "var(--la-svg-ink)"],
          ["B-Coords [P]_B", `(${fmt(c1, 2)}, ${fmt(c2, 2)})`, "var(--la-svg-violet)"],
          ["Change Matrix B", `[${fmt(b1[0], 1)}, ${fmt(b2[0], 1)}; ${fmt(b1[1], 1)}, ${fmt(b2[1], 1)}]`],
        ]);
      } else {
        callout(ctx, drawLayer, 505, 52, "Not a basis (det ≈ 0)!", { color: "var(--la-svg-coral)", stroke: "var(--la-svg-coral)" });
        ctx.status("b₁ and b₂ are collinear — they cannot form a 2D coordinate basis!", "warn");
        addReadout(ctx, [
          ["det(B)", fmt(det, 2), "var(--la-svg-coral)"],
          ["B-Coords [P]_B", "Undefined!", "var(--la-svg-coral)"],
        ]);
      }

      drawArrow(ctx, drawLayer, ox, oy, toPx(b1[0]), toPy(b1[1]), "var(--la-svg-blue)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(b2[0]), toPy(b2[1]), "var(--la-svg-amber)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(P[0]), toPy(P[1]), "var(--la-svg-violet)", { width: 3.5 });

      moveHandle(hb1, toPx(b1[0]), toPy(b1[1]));
      moveHandle(hb2, toPx(b2[0]), toPy(b2[1]));
      moveHandle(hP, toPx(P[0]), toPy(P[1]));
    }

    ctrlRow(ctx, [
      ctx.btn("Standard Basis", () => { b1 = [1, 0]; b2 = [0, 1]; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("45° Rotated", () => { b1 = [0.7, 0.7]; b2 = [-0.7, 0.7]; ctx.sfx.whoosh(); render(); }, { className: "la-btn-sky" }),
      ctx.btn("Skewed Basis", () => { b1 = [1.5, 0.4]; b2 = [0.3, 1.4]; ctx.sfx.pop(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 3.4 (Preserved): Eigenvector Hunt (Av = λv)
  function mountEigenvectorHunt(ctx) {
    const svg = ctx.svg("Eigenvector hunt finding directions where Av aligns with v", "0 0 640 400");
    ctx.stage.append(svg);

    const A = [1.6, 0.6, 0.6, 1.0];
    let deg = 65;

    const ox = 320, oy = 200, sc = 86;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const vHandle = ctx.handle(handleLayer, ox + sc, oy, {
      color: "var(--la-svg-blue)",
      r: 13,
      hitR: 26,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Rotate unit vector v to hunt for eigenvectors" },
      onDrag: {
        onMove: (px, py) => {
          deg = Math.round(((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "none", stroke: "var(--la-svg-grid)", "stroke-width": 1.8, "stroke-dasharray": "5 5" });
      drawGrid(ctx, plotLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: -2, yMax: 2 });

      const th = (deg * Math.PI) / 180;
      const vx = Math.cos(th);
      const vy = Math.sin(th);
      const avx = A[0] * vx + A[1] * vy;
      const avy = A[2] * vx + A[3] * vy;

      const cross = vx * avy - vy * avx;
      const lambda = vx * avx + vy * avy;
      const aligned = Math.abs(cross) < 0.06;
      if (aligned) ctx.sfx.win();

      ctx.shape(plotLayer, "line", { x1: toPx(-2.4 * vx), y1: toPy(-2.4 * vy), x2: toPx(2.4 * vx), y2: toPy(2.4 * vy), stroke: aligned ? "var(--la-svg-mint)" : "var(--la-svg-grid)", "stroke-width": aligned ? 2.5 : 1.5, "stroke-dasharray": "6 4" });
      drawArrow(ctx, plotLayer, ox, oy, toPx(avx), toPy(avy), aligned ? "var(--la-svg-mint)" : "var(--la-svg-amber)", { width: 5.5 });
      drawArrow(ctx, plotLayer, ox, oy, toPx(vx), toPy(vy), "var(--la-svg-blue)", { width: 4 });

      moveHandle(vHandle, toPx(vx), toPy(vy));

      ctx.status(
        aligned
          ? `Eigenvector locked at ${deg}°! Av = ${fmt(lambda, 2)}·v (no twist, pure stretch)!`
          : `Rotate blue v until gold Av lines up on the exact same ray!`,
        aligned ? "good" : "",
      );

      addReadout(ctx, [
        ["Angle θ", `${deg}°`],
        ["Rayleigh Ratio λ", fmt(lambda, 3), aligned ? "var(--la-svg-mint)" : "var(--la-svg-blue)"],
        ["Twist |v × Av|", fmt(Math.abs(cross), 3), aligned ? "var(--la-svg-mint)" : "var(--la-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Snap v₁ (32°)", () => { deg = 32; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Snap v₂ (122°)", () => { deg = 122; ctx.sfx.win(); render(); }, { className: "la-btn-sky" }),
    ]);
    render();
  }

  // 3.5 (Preserved): Dot Product & Subspace Projection
  function mountDotProductShadow(ctx) {
    const svg = ctx.svg("Dot product orthogonal projection shadow and 90 degree snap", "0 0 640 400");
    ctx.stage.append(svg);

    const a = [2.6, 0.0];
    let deg = 45;
    const bLen = 2.4;

    const ox = 250, oy = 252, sc = 72;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bHandle = ctx.handle(handleLayer, ox, oy, {
      color: "var(--la-svg-amber)",
      r: 13,
      hitR: 26,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Sweep vector b angle" },
      onDrag: {
        onMove: (px, py) => {
          let raw = Math.round(((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360);
          if (Math.abs(raw - 90) <= 5) raw = 90;
          if (Math.abs(raw - 270) <= 5) raw = 270;
          deg = raw;
          if (deg === 90 || deg === 270) ctx.sfx.win();
          else ctx.sfx.tone(240 + Math.abs(Math.cos((deg * Math.PI) / 180)) * 160, 0.05);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 4, yMin: -1, yMax: 3 });

      const rad = (deg * Math.PI) / 180;
      const b = [bLen * Math.cos(rad), bLen * Math.sin(rad)];
      const dot = a[0] * b[0] + a[1] * b[1];
      const projX = (dot / (a[0] * a[0] + a[1] * a[1])) * a[0];
      const ortho = Math.abs(dot) < 0.15;

      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(a[0]), y2: toPy(a[1]), stroke: "var(--la-svg-mint)", "stroke-width": 5, "stroke-linecap": "round" });
      placeLabel(ctx, drawLayer, toPx(a[0]) + 10, oy + 20, "a = (2.6, 0)", "var(--la-svg-mint)", "start");

      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(projX), y2: oy, stroke: ortho ? "var(--la-svg-amber)" : "var(--la-svg-blue)", "stroke-width": 9, "stroke-linecap": "round", opacity: 0.78 });
      ctx.shape(drawLayer, "line", { x1: toPx(b[0]), y1: toPy(b[1]), x2: toPx(projX), y2: oy, stroke: "var(--la-svg-muted)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      drawArrow(ctx, drawLayer, ox, oy, toPx(b[0]), toPy(b[1]), "var(--la-svg-amber)", { width: 4.5 });

      if (ortho) {
        ctx.shape(drawLayer, "rect", { x: ox, y: oy - 18, width: 18, height: 18, fill: "none", stroke: "var(--la-svg-amber)", "stroke-width": 2.5 });
      }

      moveHandle(bHandle, toPx(b[0]), toPy(b[1]));

      ctx.status(
        ortho
          ? "90° Orthogonal! Shadow vanishes and a · b = 0!"
          : `Sweep vector b to 90° — watch the blue shadow shrink to 0!`,
        ortho ? "good" : "",
      );
      addReadout(ctx, [
        ["Angle θ", `${deg}°`, ortho ? "var(--la-svg-mint)" : "var(--la-svg-amber)"],
        ["Dot Product a · b", fmt(dot, 2), ortho ? "var(--la-svg-mint)" : "var(--la-svg-blue)"],
        ["Shadow Length", fmt(projX, 2), "var(--la-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Align (0°)", () => { deg = 0; ctx.sfx.pop(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("90° Orthogonal!", () => { deg = 90; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Opposite (180°)", () => { deg = 180; ctx.sfx.pop(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 3.6: Least Squares Line Fit
  function mountLeastSquaresLineFit(ctx) {
    const svg = ctx.svg("Least squares regression line minimizing vertical squared residuals", "0 0 640 400");
    ctx.stage.append(svg);

    let pts = [[1.0, 1.3], [2.2, 2.0], [3.5, 2.4], [4.6, 3.6]];
    let showBest = true;

    const ox = 82, oy = 322, sx = 86, sy = 64;
    const toPx = (x) => ox + x * sx;
    const toPy = (y) => oy - y * sy;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const handles = pts.map((p, idx) =>
      ctx.handle(handleLayer, toPx(p[0]), toPy(p[1]), {
        color: "var(--la-svg-blue)",
        r: 11,
        hitR: 24,
        label: String(idx + 1),
        pulse: idx === 3,
        attrs: { "aria-label": `Drag data point ${idx + 1}` },
        onDrag: {
          onMove: (px, py) => {
            pts[idx] = [
              clamp(Math.round(((px - ox) / sx) * 10) / 10, 0.4, 5.4),
              clamp(Math.round(((oy - py) / sy) * 10) / 10, 0.3, 4.2),
            ];
            render();
          },
        },
      }),
    );

    function solveLeastSquares() {
      const n = pts.length;
      let sx1 = 0, sy1 = 0, sxx = 0, sxy = 0;
      for (const [x, y] of pts) {
        sx1 += x; sy1 += y; sxx += x * x; sxy += x * y;
      }
      const det = n * sxx - sx1 * sx1;
      if (Math.abs(det) < 1e-6) return { m: 0, b: sy1 / n };
      const m = (n * sxy - sx1 * sy1) / det;
      const b = (sy1 - m * sx1) / n;
      return { m, b };
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx, sy, xMin: 0, xMax: 6, yMin: 0, yMax: 4, showLabels: true });

      const { m, b } = solveLeastSquares();
      const lineM = showBest ? m : 0.45;
      const lineB = showBest ? b : 1.0;

      let sse = 0;
      for (let i = 0; i < pts.length; i++) {
        const [x, y] = pts[i];
        const yhat = lineM * x + lineB;
        const err = y - yhat;
        sse += err * err;

        // Vertical error bar & square visualization
        ctx.shape(drawLayer, "line", { x1: toPx(x), y1: toPy(y), x2: toPx(x), y2: toPy(yhat), stroke: "var(--la-svg-coral)", "stroke-width": 3 });
        const sqSide = Math.min(44, Math.abs(toPy(y) - toPy(yhat)));
        if (sqSide > 2) {
          ctx.shape(drawLayer, "rect", {
            x: toPx(x),
            y: Math.min(toPy(y), toPy(yhat)),
            width: sqSide,
            height: sqSide,
            fill: "var(--la-svg-coral-fill)",
            stroke: "var(--la-svg-coral)",
            "stroke-width": 1.2,
          });
        }
        moveHandle(handles[i], toPx(x), toPy(y));
      }

      ctx.shape(drawLayer, "line", {
        x1: toPx(0),
        y1: toPy(lineB),
        x2: toPx(5.6),
        y2: toPy(lineM * 5.6 + lineB),
        stroke: showBest ? "var(--la-svg-mint)" : "var(--la-svg-amber)",
        "stroke-width": 4,
      });

      ctx.status(
        showBest
          ? `Exact AᵀAx̂ = Aᵀb minimizes the red error squares: SSE = ${fmt(sse, 3)}!`
          : `Compare guessed line (SSE = ${fmt(sse, 3)}) vs optimal least squares!`,
        showBest ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Best Slope m", fmt(m, 2), "var(--la-svg-mint)"],
        ["Best Intercept b", fmt(b, 2)],
        ["Squared Error Σe²", fmt(sse, 3), showBest ? "var(--la-svg-mint)" : "var(--la-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "best", label: "Optimal AᵀAx̂=Aᵀb" }, { value: "guess", label: "Fixed Guess" }], "best", (v) => { showBest = v === "best"; ctx.sfx.chime(); render(); }),
      ctx.btn("↺ Reset Points", () => { pts = [[1.0, 1.3], [2.2, 2.0], [3.5, 2.4], [4.6, 3.6]]; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 3.7: Cramer's Rule Areas
  function mountCramersRuleAreas(ctx) {
    const svg = ctx.svg("Cramer's rule solving x1 and x2 using parallelogram area ratios", "0 0 640 400");
    ctx.stage.append(svg);

    const a1 = [1.8, 0.5];
    const a2 = [0.4, 1.7];
    let b = [2.4, 1.8];

    const ox = 230, oy = 256, sc = 56;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hb = ctx.handle(handleLayer, toPx(b[0]), toPy(b[1]), {
      color: "var(--la-svg-violet)",
      r: 13,
      hitR: 26,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag target vector b" },
      onDrag: {
        onMove: (px, py) => {
          b = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 3.5), clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.5, 3.0)];
          render();
        },
      },
    });

    function polyArea(u, v, fill, stroke) {
      const p0 = [toPx(0), toPy(0)];
      const p1 = [toPx(u[0]), toPy(u[1])];
      const p12 = [toPx(u[0] + v[0]), toPy(u[1] + v[1])];
      const p2 = [toPx(v[0]), toPy(v[1])];
      ctx.shape(drawLayer, "polygon", {
        points: [p0, p1, p12, p2].map((p) => p.join(",")).join(" "),
        fill,
        stroke,
        "stroke-width": 2.2,
      });
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 4, yMin: -2, yMax: 3 });

      const detA = a1[0] * a2[1] - a1[1] * a2[0];
      const detB1 = b[0] * a2[1] - b[1] * a2[0];
      const detB2 = a1[0] * b[1] - a1[1] * b[0];
      const x1 = safeDiv(detB1, detA, 0);
      const x2 = safeDiv(detB2, detA, 0);

      polyArea(a1, a2, "var(--la-svg-mint-fill)", "var(--la-svg-mint)");
      polyArea(b, a2, "var(--la-svg-blue-fill)", "var(--la-svg-blue)");

      drawArrow(ctx, drawLayer, ox, oy, toPx(a1[0]), toPy(a1[1]), "var(--la-svg-blue)", { width: 4 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(a2[0]), toPy(a2[1]), "var(--la-svg-amber)", { width: 4 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(b[0]), toPy(b[1]), "var(--la-svg-violet)", { width: 4.5 });

      moveHandle(hb, toPx(b[0]), toPy(b[1]));

      drawMatrixCard(ctx, drawLayer, 430, 32, 188, 128, "Area Ratios", [
        [`det[a₁ a₂]`, fmt(detA, 2)],
        [`det[b a₂]`, fmt(detB1, 2)],
      ], { accent: "var(--la-svg-mint)" });

      ctx.status(`x₁ = det[b a₂]/det(A) = ${fmt(x1, 2)},  x₂ = ${fmt(x2, 2)}`, "good");
      addReadout(ctx, [
        ["x₁ = Area₁ / Area", fmt(x1, 2), "var(--la-svg-blue)"],
        ["x₂ = Area₂ / Area", fmt(x2, 2), "var(--la-svg-amber)"],
        ["Check x₁a₁+x₂a₂", `(${fmt(b[0], 1)}, ${fmt(b[1], 1)})`, "var(--la-svg-violet)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("b = 2a₁ + a₂", () => { b = [2 * a1[0] + a2[0], 2 * a1[1] + a2[1]]; ctx.sfx.win(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("b = a₁ − a₂", () => { b = [a1[0] - a2[0], a1[1] - a2[1]]; ctx.sfx.chime(); render(); }, { className: "la-btn-sky" }),
    ]);
    render();
  }

  // 3.8: Symmetric Diagonalization
  function mountSymmetricDiagonalization(ctx) {
    const svg = ctx.svg("Symmetric matrix A = Q Lambda Q^T showing perpendicular eigen-axes", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 1.6, b = 0.6, d = 1.0;
    const ox = 250, oy = 205, sc = 74;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hb = ctx.handle(handleLayer, toPx(a), toPy(b), {
      color: "var(--la-svg-violet)",
      r: 13,
      hitR: 26,
      label: "A₁",
      pulse: true,
      attrs: { "aria-label": "Drag first column (a, b) of symmetric matrix" },
      onDrag: {
        onMove: (px, py) => {
          a = clamp(Math.round(((px - ox) / sc) * 10) / 10, 0.3, 2.2);
          b = clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.2, 1.2);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: -2, yMax: 2 });

      const tr = a + d;
      const dt = a * d - b * b;
      const disc = Math.sqrt(Math.max(0, tr * tr - 4 * dt));
      const l1 = 0.5 * (tr + disc);
      const l2 = 0.5 * (tr - disc);
      const th = Math.abs(b) < 1e-6 && Math.abs(a - d) < 1e-6 ? 0 : 0.5 * Math.atan2(2 * b, a - d);
      const q1 = [Math.cos(th), Math.sin(th)];
      const q2 = [-Math.sin(th), Math.cos(th)];

      // Mapped unit circle ellipse
      const pts = [];
      for (let i = 0; i <= 72; i++) {
        const t = (i / 72) * Math.PI * 2;
        const cx = Math.cos(t), cy = Math.sin(t);
        pts.push(`${toPx(a * cx + b * cy)},${toPy(b * cx + d * cy)}`);
      }
      ctx.shape(drawLayer, "polygon", { points: pts.join(" "), fill: "var(--la-svg-mint-fill)", stroke: "var(--la-svg-mint)", "stroke-width": 3 });

      drawArrow(ctx, drawLayer, ox, oy, toPx(l1 * q1[0]), toPy(l1 * q1[1]), "var(--la-svg-blue)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(l2 * q2[0]), toPy(l2 * q2[1]), "var(--la-svg-amber)", { width: 4.5 });
      // Right angle symbol
      const rsz = 14;
      ctx.shape(drawLayer, "polyline", {
        points: `${ox + q1[0] * rsz},${oy - q1[1] * rsz} ${ox + (q1[0] + q2[0]) * rsz},${oy - (q1[1] + q2[1]) * rsz} ${ox + q2[0] * rsz},${oy - q2[1] * rsz}`,
        fill: "none",
        stroke: "var(--la-svg-ink)",
        "stroke-width": 2,
      });

      moveHandle(hb, toPx(a), toPy(b));
      drawMatrixCard(ctx, drawLayer, 444, 34, 174, 122, "Symmetric A = QΛQᵀ", [[a, b], [b, d]], { digits: 1, accent: "var(--la-svg-violet)" });

      ctx.status(`Real eigenvalues λ₁=${fmt(l1, 2)}, λ₂=${fmt(l2, 2)} with exact 90° eigenvectors!`, "good");
      addReadout(ctx, [
        ["Eigenvalues λ₁, λ₂", `${fmt(l1, 2)}, ${fmt(l2, 2)}`, "var(--la-svg-mint)"],
        ["Angle q₁ ⟂ q₂", "90.0° (Always!)", "var(--la-svg-blue)"],
        ["Axis Tilt θ", `${Math.round((th * 180) / Math.PI)}°`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Diagonal (b=0)", () => { a = 1.7; b = 0; d = 0.8; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Tilted Bowl", () => { a = 1.6; b = 0.6; d = 1.0; ctx.sfx.pop(); render(); }, { className: "la-btn-sky" }),
      ctx.btn("Saddle (det<0)", () => { a = 1.1; b = 1.2; d = 0.5; ctx.sfx.whoosh(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 3.9: 3D Plane Intersections
  function mountPlanes3DIntersections(ctx) {
    const svg = ctx.svg("Three 3D planes intersecting at a point, a line, or parallel", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "point"; // point | line | parallel
    let yaw = 0.55;
    let pitch = 0.38;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hCam = ctx.handle(handleLayer, 320 + yaw * 80, 200 - pitch * 80, {
      color: "var(--la-svg-violet)",
      r: 12,
      hitR: 25,
      label: "👁",
      pulse: true,
      attrs: { "aria-label": "Orbit 3D view of the three planes" },
      onDrag: {
        onMove: (px, py) => {
          yaw = clamp((px - 320) / 140, -1.3, 1.3);
          pitch = clamp((200 - py) / 140, -0.9, 0.9);
          render();
        },
      },
    });

    function proj(x, y, z) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = cy * x + sy * z;
      const z1 = -sy * x + cy * z;
      const y2 = cp * y - sp * z1;
      return [320 + x1 * 74, 210 - y2 * 74];
    }

    function drawPlane(corners, fill, stroke) {
      const pts = corners.map(([x, y, z]) => proj(x, y, z).map((n) => fmt(n, 1)).join(",")).join(" ");
      ctx.shape(drawLayer, "polygon", { points: pts, fill, stroke, "stroke-width": 2.2 });
    }

    function render() {
      drawLayer.replaceChildren();
      const s = 1.65;

      // Plane 1 (x = 0)
      drawPlane([[0, -s, -s], [0, s, -s], [0, s, s], [0, -s, s]], "var(--la-svg-blue-fill)", "var(--la-svg-blue)");
      // Plane 2 (y = 0 or tilted parallel)
      if (mode === "parallel") {
        drawPlane([[0.7, -s, -s], [0.7, s, -s], [0.7, s, s], [0.7, -s, s]], "var(--la-svg-amber-fill)", "var(--la-svg-amber)");
        drawPlane([[-0.7, -s, -s], [-0.7, s, -s], [-0.7, s, s], [-0.7, -s, s]], "var(--la-svg-mint-fill)", "var(--la-svg-mint)");
      } else if (mode === "line") {
        drawPlane([[-s, 0, -s], [s, 0, -s], [s, 0, s], [-s, 0, s]], "var(--la-svg-amber-fill)", "var(--la-svg-amber)");
        drawPlane([[-s, -s, -s], [s, s, -s], [s, s, s], [-s, -s, s]], "var(--la-svg-mint-fill)", "var(--la-svg-mint)");
        const pA = proj(0, 0, -s), pB = proj(0, 0, s);
        ctx.shape(drawLayer, "line", { x1: pA[0], y1: pA[1], x2: pB[0], y2: pB[1], stroke: "var(--la-svg-ink)", "stroke-width": 4.5 });
      } else {
        drawPlane([[-s, 0, -s], [s, 0, -s], [s, 0, s], [-s, 0, s]], "var(--la-svg-amber-fill)", "var(--la-svg-amber)");
        drawPlane([[-s, -s, 0], [s, -s, 0], [s, s, 0], [-s, s, 0]], "var(--la-svg-mint-fill)", "var(--la-svg-mint)");
        const p0 = proj(0, 0, 0);
        ctx.shape(drawLayer, "circle", { cx: p0[0], cy: p0[1], r: 7, fill: "var(--la-svg-ink)", stroke: "var(--la-svg-panel)", "stroke-width": 2 });
      }

      moveHandle(hCam, 320 + yaw * 140, 200 - pitch * 140);

      ctx.status(
        mode === "point"
          ? "Rank 3: All three planes meet at one unique point (x, y, z)!"
          : mode === "line"
            ? "Rank 2: Three planes share a 1D line of infinite solutions!"
            : "Rank 1 Parallel Planes: No intersection — 0 solutions!",
        mode === "point" ? "good" : mode === "parallel" ? "warn" : "",
      );
      addReadout(ctx, [
        ["Rank", mode === "point" ? "3 (Full)" : mode === "line" ? "2 (Line)" : "1 (Parallel)", "var(--la-svg-violet)"],
        ["Crossing", mode === "point" ? "1 Point" : mode === "line" ? "1D Line" : "Empty (0)"],
        ["Orbit", `${Math.round((yaw * 180) / Math.PI)}°`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "point", label: "Unique Point (R=3)" },
          { value: "line", label: "Shared Line (R=2)" },
          { value: "parallel", label: "Parallel (No Sol)" },
        ],
        mode,
        (v) => {
          mode = v;
          ctx.sfx.chime();
          render();
        },
      ),
    ]);
    render();
  }

  const chapters = [
    {
      id: "rref-pivoter",
      tier: "ug",
      icon: "🔢",
      title: "Gaussian Elimination & RREF",
      prompt: "Step through live row operations turning matrix A into the clean Identity matrix I!",
      speech: {
        en: "Scale and subtract rows step by step until the messy matrix turns into the clean identity matrix!",
        fr: "Échelonne et soustrais les lignes étape par étape pour réduire la matrice jusqu'à l'identité !",
        zh: "一步步做初等行变换，把复杂矩阵化简为干净的单位矩阵 I！",
        yue: "一步步做初等行變換，將複雜矩陣化簡成乾淨嘅單位矩陣 I！",
      },
      biggerIdea: {
        summary: "Elementary row operations preserve solution sets while eliminating off-diagonal entries down to Reduced Row Echelon Form (RREF).",
        formula: "A  ──(row ops)──▶  I",
        note: "Every invertible 2×2 matrix reduces all the way to I; singular ones reveal a zero row!",
      },
      mount: (ctx) => mountRrefPivoter(wrapCtx(ctx)),
    },
    {
      id: "rank-nullspace",
      tier: "hs",
      icon: "🕳️",
      title: "Rank, Nullspace & Collapse",
      prompt: "Squash 2D space onto a 1D line — drag v onto the purple nullspace ray where Av = 0!",
      speech: {
        en: "Squash the plane onto a line and hunt for the hidden nullspace ray of vectors that crush to zero!",
        fr: "Écrase le plan sur une droite et trouve le noyau des vecteurs envoyés sur zéro !",
        zh: "把二维平面压扁到一维直线，找到那条被矩阵压缩成零向量的零空间射线！",
        yue: "將二維平面壓扁成一條線，搵出條會被矩陣壓成零嘅零空間射線！",
      },
      biggerIdea: {
        summary: "Rank is the output dimension (column space); Nullity is the dimension of inputs crushed to 0 (nullspace). Together they always add up to input dimension.",
        formula: "Rank(A) + Nullity(A) = n",
        note: "Here in Rank 1 mode, every point (t, t) on the diagonal maps straight to (0, 0)!",
      },
      mount: (ctx) => mountRankNullspace(wrapCtx(ctx)),
    },
    {
      id: "basis-change-coords",
      tier: "hs",
      icon: "🗺️",
      title: "Basis & Change of Coordinates",
      prompt: "Drag tilted basis arrows b₁, b₂ and target P to read coordinates [P]_B in the new grid!",
      speech: {
        en: "Tilt the basis arrows and measure how the exact same point gets fresh coordinates in the new grid!",
        fr: "Incline les vecteurs de base et observe comment le même point change de coordonnées dans la nouvelle grille !",
        zh: "转动基向量 b1 和 b2，看看空间中同一个点在新坐标系下的坐标怎么变化！",
        yue: "轉動基向量 b1 同 b2，睇下空間入面同一點喺新坐標系下嘅坐標點變！",
      },
      biggerIdea: {
        summary: "A point in space doesn't move when we pick a new ruler—only its coordinate recipe [P]_B = B⁻¹ P changes!",
        formula: "[x]_B = B⁻¹ x,   x = c₁b₁ + c₂b₂",
        note: "Linear independence (det B ≠ 0) guarantees every point has one unique coordinate pair (c₁, c₂).",
      },
      mount: (ctx) => mountBasisChangeCoords(wrapCtx(ctx)),
    },
    {
      id: "eigenvector-hunt",
      tier: "ug",
      icon: "🧭",
      title: "Eigenvector Hunt (Av = λv)",
      prompt: "Rotate v until Av snaps onto the exact same ray — pure stretch with zero twist!",
      speech: {
        en: "Spin vector v around the circle until matrix A only stretches it without twisting its direction!",
        fr: "Fais tourner v jusqu'à ce que la matrice A l'étire sans changer sa direction : c'est un vecteur propre !",
        zh: "转动单位向量 v，当矩阵变换后的 Av 与 v 完全共线时，你就找到了特征向量！",
        yue: "轉動向量 v，當矩陣變換後嘅 Av 同 v 排成同一條線，你就搵到特徵向量！",
      },
      biggerIdea: {
        summary: "Most vectors get rotated by A. Special eigenvectors v stay on their own line: Av = λv, scaled only by their eigenvalue λ.",
        formula: "A v = λ v",
        note: "Symmetric matrices always have perpendicular real eigenvectors (here 32° and 122°)!",
      },
      mount: (ctx) => mountEigenvectorHunt(wrapCtx(ctx)),
    },
    {
      id: "dot-product-shadow",
      tier: "hs",
      icon: "🔦",
      title: "Dot Product & Subspace Projection",
      prompt: "Sweep vector b to 90° — watch its blue shadow vanish as a · b hits zero!",
      speech: {
        en: "Shine a light straight down onto vector a and watch the shadow shrink to zero at ninety degrees!",
        fr: "Projette l'ombre orthogonale sur le vecteur a et regarde le produit scalaire s'annuler à 90 degrés !",
        zh: "把向量 b 旋转到垂直位置，投影长度和点积会同时归零！",
        yue: "將向量 b 轉到九十度垂直，投影影子同點積都會一齊變零！",
      },
      biggerIdea: {
        summary: "Projecting b orthogonally onto span(a) picks the closest point on the line, leaving error b − proj_a(b) perpendicular to a.",
        formula: "proj_a(b) = (a·b / a·a) a",
        note: "Orthogonality (a · b = 0) powers projections, Fourier waves, and least squares!",
      },
      mount: (ctx) => mountDotProductShadow(wrapCtx(ctx)),
    },
    {
      id: "least-squares-line-fit",
      tier: "hs",
      icon: "📈",
      title: "Least Squares Line Fit",
      prompt: "Drag the four points and watch the normal equations minimize the total red error squares!",
      speech: {
        en: "Move data points around and watch least squares project onto the closest straight line!",
        fr: "Déplace les points et observe les moindres carrés trouver la droite qui minimise la somme des carrés !",
        zh: "拖动四个数据点，看最小二乘法怎样自动算出误差平方和最小的拟合直线！",
        yue: "拖動四個數據點，睇下最小二乘法點樣自動計出誤差平方和最細嘅擬合直線！",
      },
      biggerIdea: {
        summary: "When noisy points don't lie on one line, Ax = b has no exact solution—so AᵀAx̂ = Aᵀb projects b orthogonally onto the column space of A!",
        formula: "Aᵀ A x̂ = Aᵀ b",
        note: "Notice how every red square's area equals (yᵢ − ŷᵢ)²!",
      },
      mount: (ctx) => mountLeastSquaresLineFit(wrapCtx(ctx)),
    },
    {
      id: "cramers-rule-areas",
      tier: "hs",
      icon: "🔶",
      title: "Cramer's Rule Areas",
      prompt: "Drag target vector b — watch the ratio of parallelogram areas solve x₁ and x₂ directly!",
      speech: {
        en: "Drag target vector b and see how Cramer's rule solves coordinates using ratios of parallelogram areas!",
        fr: "Déplace le vecteur cible b et découvre comment la règle de Cramer résout grâce aux rapports d'aires !",
        zh: "拖动目标向量 b，看克拉默法则怎样直接用两个平行四边形的面积之比求出未知数！",
        yue: "拖動目標向量 b，睇下克拉默法則點樣直接用平行四邊形面積比例計出答案！",
      },
      biggerIdea: {
        summary: "Replacing column 1 of [a₁ a₂] with b = x₁a₁ + x₂a₂ scales the parallelogram's area by exact factor x₁!",
        formula: "x₁ = det[b a₂] / det[a₁ a₂],   x₂ = det[a₁ b] / det[a₁ a₂]",
        note: "Cramer's rule reveals the deep geometric link between determinants and linear equations.",
      },
      mount: (ctx) => mountCramersRuleAreas(wrapCtx(ctx)),
    },
    {
      id: "symmetric-diagonalization",
      tier: "hs",
      icon: "🎯",
      title: "Symmetric Diagonalization",
      prompt: "Drag column (a, b) of symmetric matrix [[a,b],[b,d]] — watch eigenvectors stay locked at 90°!",
      speech: {
        en: "Deform the symmetric matrix and watch its two principal axes always stay at a crisp ninety-degree angle!",
        fr: "Déforme la matrice symétrique et observe ses deux axes propres rester perpétuels à angle droit !",
        zh: "改变对称矩阵的元素，无论怎么拉伸，它的两条特征主轴永远保持九十度正交！",
        yue: "改變對稱矩陣嘅數字，無論點拉變，佢兩條特徵主軸永遠保持九十度垂直！",
      },
      biggerIdea: {
        summary: "Every real symmetric matrix A = Aᵀ has all real eigenvalues and perpendicular eigenvectors, factoring into rotate-stretch-rotate-back: A = QΛQᵀ.",
        formula: "A = Q Λ Qᵀ   (QᵀQ = I)",
        note: "Try flipping b large enough to make det < 0: one eigenvalue turns negative, turning the ellipse into a saddle!",
      },
      mount: (ctx) => mountSymmetricDiagonalization(wrapCtx(ctx)),
    },
    {
      id: "planes-3d-intersections",
      tier: "hs",
      icon: "🧊",
      title: "3D Plane Intersections",
      prompt: "Orbit the 3D camera and switch between three planes meeting at a point, a line, or nowhere!",
      speech: {
        en: "Orbit the three colored planes in 3D to see a unique point, a shared line, or parallel planes!",
        fr: "Fais pivoter les trois plans en 3D pour voir un point unique, une droite commune ou des plans parallèles !",
        zh: "旋转观察三维空间中的三个平面：它们可以交于一点、交于一条直线，或者平行永不相交！",
        yue: "轉動觀察三維空間入面三個平面：佢哋可以相交於一點、一條直線，或者平行唔相交！",
      },
      biggerIdea: {
        summary: "Three linear equations in (x, y, z) represent three planes in ℝ³. Their rank determines whether they meet at 1 point (rank 3), a 1D line (rank 2), or parallel sheets.",
        formula: "aᵢx + bᵢy + cᵢz = dᵢ   (i = 1, 2, 3)",
        note: "A 3×3 matrix is invertible exactly when its three planes intersect at a single unique point.",
      },
      mount: (ctx) => mountPlanes3DIntersections(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("linear_algebra", "u3-systems-eigen-hs", chapters);
  }
})();
