/* Unit 2 (Ages 7–12): Grids, Determinants, Intersections & Matrix Composition (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyLAKit;
  const {
    clamp,
    fmt,
    fmtInt,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    makeClip,
    drawGrid,
    drawArrow,
    placeLabel,
    callout,
    drawMatrixCard,
    mul2,
    det2,
    inv2,
  } = K;

  // 2.1 (Preserved): 2D Linear Span & Collinearity
  function mountLinearSpan(ctx) {
    const svg = ctx.svg("2D linear span lattice and collinear collapse", "0 0 640 400");
    ctx.stage.append(svg);

    let v1 = [1.4, 0.4];
    let v2 = [0.3, 1.3];
    let c1 = 1.2;
    let c2 = 1.0;

    const ox = 320, oy = 215, sc = 48;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const spanLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h2 = ctx.handle(handleLayer, toPx(v2[0]), toPy(v2[1]), {
      color: "var(--la-svg-amber)",
      r: 13,
      hitR: 26,
      label: "v₂",
      pulse: true,
      attrs: { "aria-label": "Drag vector v2 to test collinearity" },
      onDrag: {
        onMove: (px, py) => {
          v2 = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.6, 2.6),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.0, 2.0),
          ];
          ctx.sfx.tone(240 + Math.abs(v1[0] * v2[1] - v1[1] * v2[0]) * 50, 0.05);
          render();
        },
      },
    });

    const hTarget = ctx.handle(handleLayer, toPx(c1 * v1[0] + c2 * v2[0]), toPy(c1 * v1[1] + c2 * v2[1]), {
      color: "var(--la-svg-violet)",
      r: 12,
      hitR: 24,
      label: "★",
      attrs: { "aria-label": "Drag linear combination c1*v1 + c2*v2" },
      onDrag: {
        onMove: (px, py) => {
          const tx = (px - ox) / sc;
          const ty = (oy - py) / sc;
          const det = v1[0] * v2[1] - v1[1] * v2[0];
          if (Math.abs(det) > 0.15) {
            c1 = clamp(Math.round(((tx * v2[1] - ty * v2[0]) / det) * 10) / 10, -2.5, 2.5);
            c2 = clamp(Math.round(((v1[0] * ty - v1[1] * tx) / det) * 10) / 10, -2.5, 2.5);
          } else {
            const normSq = v1[0] * v1[0] + v1[1] * v1[1] || 1;
            c1 = clamp(Math.round(((tx * v1[0] + ty * v1[1]) / normSq) * 10) / 10, -2.5, 2.5);
            c2 = 0;
          }
          ctx.sfx.tone(320 + c1 * 30, 0.04);
          render();
        },
      },
    });

    function render() {
      spanLayer.replaceChildren();
      const det = v1[0] * v2[1] - v1[1] * v2[0];
      const collinear = Math.abs(det) < 0.18;

      for (let i = -2; i <= 2; i++) {
        for (let j = -2; j <= 2; j++) {
          const gx = i * v1[0] + j * v2[0];
          const gy = i * v1[1] + j * v2[1];
          const px = toPx(gx);
          const py = toPy(gy);
          if (px >= 56 && px <= 584 && py >= 42 && py <= 358) {
            ctx.shape(spanLayer, "circle", { cx: px, cy: py, r: 4, fill: collinear ? "var(--la-svg-coral)" : "var(--la-svg-mint)", opacity: 0.55 });
          }
        }
      }

      drawArrow(ctx, spanLayer, ox, oy, toPx(v1[0]), toPy(v1[1]), "var(--la-svg-blue)", { width: 4.5 });
      drawArrow(ctx, spanLayer, ox, oy, toPx(v2[0]), toPy(v2[1]), "var(--la-svg-amber)", { width: 4.5 });

      const sx = c1 * v1[0] + c2 * v2[0];
      const sy = c1 * v1[1] + c2 * v2[1];
      ctx.shape(spanLayer, "line", { x1: ox, y1: oy, x2: toPx(c1 * v1[0]), y2: toPy(c1 * v1[1]), stroke: "var(--la-svg-blue)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(spanLayer, "line", { x1: toPx(c1 * v1[0]), y1: toPy(c1 * v1[1]), x2: toPx(sx), y2: toPy(sy), stroke: "var(--la-svg-amber)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      drawArrow(ctx, spanLayer, ox, oy, toPx(sx), toPy(sy), "var(--la-svg-violet)", { width: 4 });

      moveHandle(h2, toPx(v2[0]), toPy(v2[1]));
      moveHandle(hTarget, toPx(sx), toPy(sy));
      placeLabel(ctx, spanLayer, clamp(toPx(sx) + 26, 60, 568), clamp(toPy(sy) + 4, 24, 376), "sum", "var(--la-svg-violet)", "start");

      ctx.status(
        collinear
          ? "Collinear! v₁ & v₂ share a line, collapsing span to 1D!"
          : "Independent vectors span 2D — every point is reachable!",
        collinear ? "warn" : "good",
      );

      addReadout(ctx, [
        ["Span Dim", collinear ? "1D (Line!)" : "2D (Plane)", collinear ? "var(--la-svg-coral)" : "var(--la-svg-mint)"],
        ["Combo", `${fmt(c1, 1)}·v₁ + ${fmt(c2, 1)}·v₂`],
        ["Sum", `(${fmt(sx, 1)}, ${fmt(sy, 1)})`, "var(--la-svg-violet)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Collapse v₂ onto v₁", () => {
        v2 = [v1[0] * 1.3, v1[1] * 1.3];
        ctx.sfx.boing();
        render();
      }, { className: "la-btn-amber" }),
      ctx.btn("Independent Basis", () => {
        v1 = [1.4, 0.4];
        v2 = [0.3, 1.3];
        ctx.sfx.chime();
        render();
      }, { className: "la-btn-mint" }),
    ]);

    render();
  }

  // 2.2: 2x2 Matrix Grid Warp
  function mountMatrixGridWarp(ctx) {
    const svg = ctx.svg("2x2 matrix grid warp showing basis columns e1 and e2 bending the coordinate grid", "0 0 640 400");
    ctx.stage.append(svg);

    let e1 = [1.4, 0.3];
    let e2 = [0.4, 1.2];
    const ox = 285, oy = 200, sc = 46;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    makeClip(ctx, svg, "la-u2-warp-clip", 20, 16, 600, 368);
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none", "clip-path": "url(#la-u2-warp-clip)" });
    const uiLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, toPx(e1[0]), toPy(e1[1]), {
      color: "var(--la-svg-blue)",
      r: 13,
      hitR: 26,
      label: "e₁",
      pulse: true,
      attrs: { "aria-label": "Drag transformed first basis column e1" },
      onDrag: {
        onMove: (px, py) => {
          e1 = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.4, 2.4), clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.0, 2.0)];
          ctx.sfx.tone(250 + Math.hypot(...e1) * 45, 0.04);
          render();
        },
      },
    });
    const h2 = ctx.handle(handleLayer, toPx(e2[0]), toPy(e2[1]), {
      color: "var(--la-svg-amber)",
      r: 13,
      hitR: 26,
      label: "e₂",
      attrs: { "aria-label": "Drag transformed second basis column e2" },
      onDrag: {
        onMove: (px, py) => {
          e2 = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.4, 2.4), clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.0, 2.0)];
          ctx.sfx.tone(280 + Math.hypot(...e2) * 45, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      uiLayer.replaceChildren();

      // Faint original grid
      for (let i = -5; i <= 5; i++) {
        ctx.shape(drawLayer, "line", { x1: toPx(i), y1: 16, x2: toPx(i), y2: 384, stroke: "var(--la-svg-grid)", "stroke-width": 1, opacity: 0.45 });
        ctx.shape(drawLayer, "line", { x1: 20, y1: toPy(i), x2: 620, y2: toPy(i), stroke: "var(--la-svg-grid)", "stroke-width": 1, opacity: 0.45 });
      }

      // Warped linear grid lines
      for (let k = -4; k <= 4; k++) {
        const pA = [k * e1[0] - 5 * e2[0], k * e1[1] - 5 * e2[1]];
        const pB = [k * e1[0] + 5 * e2[0], k * e1[1] + 5 * e2[1]];
        ctx.shape(drawLayer, "line", {
          x1: toPx(pA[0]), y1: toPy(pA[1]), x2: toPx(pB[0]), y2: toPy(pB[1]),
          stroke: k === 0 ? "var(--la-svg-amber)" : "var(--la-svg-blue)",
          "stroke-width": k === 0 ? 2.4 : 1.4,
          opacity: k === 0 ? 0.75 : 0.45,
        });
        const qA = [-5 * e1[0] + k * e2[0], -5 * e1[1] + k * e2[1]];
        const qB = [5 * e1[0] + k * e2[0], 5 * e1[1] + k * e2[1]];
        ctx.shape(drawLayer, "line", {
          x1: toPx(qA[0]), y1: toPy(qA[1]), x2: toPx(qB[0]), y2: toPy(qB[1]),
          stroke: k === 0 ? "var(--la-svg-blue)" : "var(--la-svg-mint)",
          "stroke-width": k === 0 ? 2.4 : 1.4,
          opacity: k === 0 ? 0.75 : 0.45,
        });
      }

      // Unit square image
      ctx.shape(drawLayer, "polygon", {
        points: `${ox},${oy} ${toPx(e1[0])},${toPy(e1[1])} ${toPx(e1[0] + e2[0])},${toPy(e1[1] + e2[1])} ${toPx(e2[0])},${toPy(e2[1])}`,
        fill: "var(--la-svg-mint-fill)",
        stroke: "var(--la-svg-mint)",
        "stroke-width": 2.5,
      });

      drawArrow(ctx, drawLayer, ox, oy, toPx(e1[0]), toPy(e1[1]), "var(--la-svg-blue)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(e2[0]), toPy(e2[1]), "var(--la-svg-amber)", { width: 4.5 });

      moveHandle(h1, toPx(e1[0]), toPy(e1[1]));
      moveHandle(h2, toPx(e2[0]), toPy(e2[1]));

      drawMatrixCard(ctx, uiLayer, 466, 22, 152, 108, "Matrix A = [e₁ e₂]", [[e1[0], e2[0]], [e1[1], e2[1]]], { digits: 1, accent: "var(--la-svg-mint)" });

      const det = e1[0] * e2[1] - e1[1] * e2[0];
      ctx.status(Math.abs(det) < 0.12 ? "Grid collapsed flat onto one line (det ≈ 0)!" : `Every parallel line stayed parallel! det = ${fmt(det, 2)}`, Math.abs(det) < 0.12 ? "warn" : "good");
      addReadout(ctx, [
        ["Column 1 (e₁)", `(${fmt(e1[0], 1)}, ${fmt(e1[1], 1)})`, "var(--la-svg-blue)"],
        ["Column 2 (e₂)", `(${fmt(e2[0], 1)}, ${fmt(e2[1], 1)})`, "var(--la-svg-amber)"],
        ["Area det(A)", fmt(det, 2), det < 0 ? "var(--la-svg-coral)" : "var(--la-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Identity I", () => { e1 = [1, 0]; e2 = [0, 1]; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Shear", () => { e1 = [1, 0]; e2 = [0.9, 1]; ctx.sfx.whoosh(); render(); }, { className: "la-btn-amber" }),
      ctx.btn("Swap x↔y", () => { e1 = [0, 1]; e2 = [1, 0]; ctx.sfx.whoosh(); render(); }, { className: "la-btn-violet" }),
    ]);
    render();
  }

  // 2.3 (Preserved): Determinant Signed Area Tile
  function mountDeterminantTile(ctx) {
    const svg = ctx.svg("Determinant signed area parallelogram formed by columns e1 and e2", "0 0 640 400");
    ctx.stage.append(svg);

    let e1 = [2.0, 0.4];
    let e2 = [0.5, 1.8];

    const ox = 280, oy = 250, sc = 58;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const tileLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, toPx(e1[0]), toPy(e1[1]), {
      color: "var(--la-svg-blue)",
      r: 13,
      hitR: 26,
      label: "e₁",
      pulse: true,
      attrs: { "aria-label": "Drag first basis column e1" },
      onDrag: {
        onMove: (px, py) => {
          e1 = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.8, 3.6),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.5, 2.8),
          ];
          ctx.sfx.tone(240 + Math.abs(e1[0] * e2[1] - e1[1] * e2[0]) * 30, 0.05);
          render();
        },
      },
    });

    const h2 = ctx.handle(handleLayer, toPx(e2[0]), toPy(e2[1]), {
      color: "var(--la-svg-amber)",
      r: 13,
      hitR: 26,
      label: "e₂",
      pulse: true,
      attrs: { "aria-label": "Drag second basis column e2" },
      onDrag: {
        onMove: (px, py) => {
          e2 = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.8, 3.6),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.5, 2.8),
          ];
          ctx.sfx.tone(240 + Math.abs(e1[0] * e2[1] - e1[1] * e2[0]) * 30, 0.05);
          render();
        },
      },
    });

    function render() {
      tileLayer.replaceChildren();
      drawGrid(ctx, tileLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 4, yMin: -2, yMax: 3 });

      ctx.shape(tileLayer, "rect", {
        x: toPx(0),
        y: toPy(1),
        width: sc,
        height: sc,
        fill: "none",
        stroke: "var(--la-svg-muted)",
        "stroke-width": 2,
        "stroke-dasharray": "5 5",
      });

      const det = e1[0] * e2[1] - e1[1] * e2[0];
      const pos = det > 0.05;
      const neg = det < -0.05;
      const fill = pos ? "var(--la-svg-mint-fill)" : neg ? "var(--la-svg-coral-fill)" : "var(--la-svg-amber-fill)";
      const stroke = pos ? "var(--la-svg-mint)" : neg ? "var(--la-svg-coral)" : "var(--la-svg-amber)";

      const p0 = [toPx(0), toPy(0)];
      const p1 = [toPx(e1[0]), toPy(e1[1])];
      const p12 = [toPx(e1[0] + e2[0]), toPy(e1[1] + e2[1])];
      const p2 = [toPx(e2[0]), toPy(e2[1])];

      ctx.shape(tileLayer, "polygon", {
        points: [p0, p1, p12, p2].map((p) => p.join(",")).join(" "),
        fill,
        stroke,
        "stroke-width": 3,
      });

      ctx.shape(tileLayer, "line", { x1: p0[0], y1: p0[1], x2: p1[0], y2: p1[1], stroke: "var(--la-svg-blue)", "stroke-width": 4.5 });
      ctx.shape(tileLayer, "line", { x1: p0[0], y1: p0[1], x2: p2[0], y2: p2[1], stroke: "var(--la-svg-amber)", "stroke-width": 4.5 });
      callout(ctx, tileLayer, clamp((p0[0] + p12[0]) / 2, 90, 550), clamp((p0[1] + p12[1]) / 2, 46, 354), `det = ${fmt(det, 2)}`, { color: stroke, stroke });

      moveHandle(h1, p1[0], p1[1]);
      moveHandle(h2, p2[0], p2[1]);

      ctx.status(
        pos
          ? `Emerald (+): area ${fmt(det, 2)}× with normal orientation!`
          : neg
            ? `Coral (−): orientation flipped inside-out (det = ${fmt(det, 2)})!`
            : `Flat collapse (det ≈ 0): e₁ and e₂ point along the same line!`,
        pos ? "good" : neg ? "warn" : "",
      );

      addReadout(ctx, [
        ["Column e₁", `(${fmt(e1[0], 1)}, ${fmt(e1[1], 1)})`, "var(--la-svg-blue)"],
        ["Column e₂", `(${fmt(e2[0], 1)}, ${fmt(e2[1], 1)})`, "var(--la-svg-amber)"],
        ["Signed det(A)", fmt(det, 2), stroke],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⇄ Swap e₁ ↔ e₂", () => {
        const tmp = e1;
        e1 = e2;
        e2 = tmp;
        ctx.sfx.whoosh();
        render();
      }, { className: "la-btn-amber" }),
      ctx.btn("Collapse Line", () => {
        e2 = [e1[0] * 0.8, e1[1] * 0.8];
        ctx.sfx.pop();
        render();
      }, { className: "la-btn-violet" }),
      ctx.btn("Reset I", () => {
        e1 = [1, 0];
        e2 = [0, 1];
        ctx.sfx.chime();
        render();
      }, { className: "la-btn-mint" }),
    ]);

    render();
  }

  // 2.4: Solving 2x2 Intersections
  function mountSolve2x2Intersections(ctx) {
    const svg = ctx.svg("Two lines intersecting at the 2x2 linear system solution", "0 0 640 400");
    ctx.stage.append(svg);

    // Line 1: 2x - y = b1 ; Line 2: x + y = b2
    let b1 = 1.0;
    let b2 = 1.5;
    let parallelMode = false;

    const ox = 290, oy = 210, sc = 44;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    makeClip(ctx, svg, "la-u2-solve-clip", 24, 18, 592, 364);
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none", "clip-path": "url(#la-u2-solve-clip)" });
    const uiLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hb1 = ctx.handle(handleLayer, toPx(b1 / 2), toPy(0), {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 25,
      label: "b₁",
      pulse: true,
      attrs: { "aria-label": "Drag line 1 intercept b1" },
      onDrag: {
        onMove: (px) => {
          b1 = clamp(Math.round(((px - ox) / sc) * 2 * 2) / 2, -4, 4);
          ctx.sfx.tone(280 + b1 * 20, 0.04);
          render();
        },
      },
    });
    const hb2 = ctx.handle(handleLayer, toPx(0), toPy(b2), {
      color: "var(--la-svg-amber)",
      r: 12,
      hitR: 25,
      label: "b₂",
      attrs: { "aria-label": "Drag line 2 intercept b2" },
      onDrag: {
        onMove: (_px, py) => {
          b2 = clamp(Math.round(((oy - py) / sc) * 2) / 2, -3.5, 3.5);
          ctx.sfx.tone(320 + b2 * 20, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      uiLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 4, showLabels: false });
      const h1x = clamp(toPx(b1 / 2), 44, 596);
      const h2y = clamp(toPy(parallelMode ? -b2 : b2), 34, 366);
      for (let i = -4; i <= 4; i += 2) {
        if (i === 0) continue;
        const tx = ox + i * sc;
        if (Math.abs(tx - h1x) > 26 && Math.abs(tx - ox) > 24) {
          placeLabel(ctx, drawLayer, tx, oy + 16, String(i), "var(--la-svg-muted)", "middle", 10.5);
        }
      }
      for (let j = -2; j <= 4; j += 2) {
        if (j === 0) continue;
        const ty = oy - j * sc + 4;
        if (Math.abs(ty - h2y) > 26) {
          placeLabel(ctx, drawLayer, ox - 10, ty, String(j), "var(--la-svg-muted)", "end", 10.5);
        }
      }

      // Line 1: y = 2x - b1
      ctx.shape(drawLayer, "line", { x1: toPx(-4), y1: toPy(-8 - b1), x2: toPx(4), y2: toPy(8 - b1), stroke: "var(--la-svg-blue)", "stroke-width": 3.5 });
      // Line 2: parallel -> 2x - y = b2, else x + y = b2 -> y = b2 - x
      if (parallelMode) {
        ctx.shape(drawLayer, "line", { x1: toPx(-4), y1: toPy(-8 - b2), x2: toPx(4), y2: toPy(8 - b2), stroke: "var(--la-svg-amber)", "stroke-width": 3.5 });
      } else {
        ctx.shape(drawLayer, "line", { x1: toPx(-4), y1: toPy(b2 + 4), x2: toPx(4), y2: toPy(b2 - 4), stroke: "var(--la-svg-amber)", "stroke-width": 3.5 });
      }

      if (!parallelMode) {
        const sx = (b1 + b2) / 3;
        const sy = b2 - sx;
        ctx.shape(drawLayer, "circle", { cx: toPx(sx), cy: toPy(sy), r: 8, fill: "var(--la-svg-mint)", stroke: "var(--la-svg-panel)", "stroke-width": 2.5 });
        callout(ctx, uiLayer, clamp(toPx(sx) + 46, 100, 520), clamp(toPy(sy) - 24, 34, 356), `(${fmt(sx, 2)}, ${fmt(sy, 2)})`, { color: "var(--la-svg-mint)", stroke: "var(--la-svg-mint)" });
        ctx.status(`Lines cross at (${fmt(sx, 2)}, ${fmt(sy, 2)}) — the unique solution to Ax = b!`, "good");
        addReadout(ctx, [
          ["Eq 1: 2x − y", fmt(b1, 1), "var(--la-svg-blue)"],
          ["Eq 2: x + y", fmt(b2, 1), "var(--la-svg-amber)"],
          ["Solution (x, y)", `(${fmt(sx, 2)}, ${fmt(sy, 2)})`, "var(--la-svg-mint)"],
        ]);
      } else {
        const same = Math.abs(b1 - b2) < 0.05;
        ctx.status(same ? "Lines overlap completely — infinitely many solutions!" : "Parallel lines never cross — zero solutions (det = 0)!", "warn");
        addReadout(ctx, [
          ["Slope Match", "det(A) = 0!", "var(--la-svg-coral)"],
          ["b₁ vs b₂", `${fmt(b1, 1)} vs ${fmt(b2, 1)}`],
          ["Solutions", same ? "Infinite Line" : "None (Parallel)", "var(--la-svg-coral)"],
        ]);
      }

      moveHandle(hb1, clamp(toPx(b1 / 2), 44, 596), oy);
      moveHandle(hb2, ox, clamp(toPy(parallelMode ? -b2 : b2), 34, 366));
    }

    ctrlRow(ctx, [
      ctx.btn("Crossing Lines", () => { parallelMode = false; b1 = 1; b2 = 2; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Parallel (det=0)", () => { parallelMode = true; ctx.sfx.boing(); render(); }, { className: "la-btn-amber" }),
      ctx.btn("Exact Overlap", () => { parallelMode = true; b2 = b1; ctx.sfx.pop(); render(); }, { className: "la-btn-violet" }),
    ]);
    render();
  }

  // 2.5: Transpose Mirror Flip
  function mountTransposeMirrorFlip(ctx) {
    const svg = ctx.svg("Matrix A and its transpose A^T showing symmetric and skew-symmetric reflections", "0 0 640 400");
    ctx.stage.append(svg);

    let a11 = 2, a12 = 1, a21 = -1, a22 = 3;
    let showSym = false;

    const drawLayer = ctx.shape(svg, "g", {});

    function render() {
      drawLayer.replaceChildren();
      const A = [[a11, a12], [a21, a22]];
      const At = [[a11, a21], [a12, a22]];
      const isSym = a12 === a21;

      drawMatrixCard(ctx, drawLayer, 44, 62, 224, 184, "Matrix A (Tap off-diagonals)", A, {
        digits: 0,
        accent: "var(--la-svg-blue)",
        cellColorFn: (r, c) => (r === c ? "var(--la-svg-mint-fill)" : r < c ? "var(--la-svg-blue-fill)" : "var(--la-svg-amber-fill)"),
      });
      drawMatrixCard(ctx, drawLayer, 372, 62, 224, 184, "Transpose Aᵀ (Rows ↔ Cols)", At, {
        digits: 0,
        accent: "var(--la-svg-violet)",
        cellColorFn: (r, c) => (r === c ? "var(--la-svg-mint-fill)" : r < c ? "var(--la-svg-amber-fill)" : "var(--la-svg-blue-fill)"),
      });

      // Curved arrow showing transpose flip
      ctx.shape(drawLayer, "path", { d: "M 280 124 Q 320 88 360 124", fill: "none", stroke: "var(--la-svg-violet)", "stroke-width": 3.5 });
      placeLabel(ctx, drawLayer, 320, 86, "A ↦ Aᵀ", "var(--la-svg-violet)", "middle", 14);

      // Clickable off-diagonal tiles overlay
      const offCells = [
        { x: 164, y: 96, w: 90, h: 64, label: "Bump A₁₂", onTap: () => { a12 = ((a12 + 4) % 7) - 3; } },
        { x: 58, y: 170, w: 90, h: 64, label: "Bump A₂₁", onTap: () => { a21 = ((a21 + 4) % 7) - 3; } },
      ];
      for (const oc of offCells) {
        const hit = ctx.shape(drawLayer, "rect", {
          x: oc.x,
          y: oc.y,
          width: oc.w,
          height: oc.h,
          rx: 10,
          fill: "transparent",
          stroke: "var(--la-svg-ink)",
          "stroke-width": 1.5,
          "stroke-dasharray": "4 3",
          class: "la-clickable",
          role: "button",
          tabindex: 0,
          "aria-label": oc.label,
        });
        const go = () => { oc.onTap(); ctx.sfx.pop(); render(); };
        hit.addEventListener("click", go);
        hit.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(); } });
      }

      // Geometric comparison of A*v vs A^T*v on a mini grid
      const ox = 320, oy = 324, sc = 20;
      ctx.shape(drawLayer, "rect", { x: 46, y: 266, width: 548, height: 112, rx: 14, class: "la-svg-panel", "stroke-width": 1.4 });
      placeLabel(ctx, drawLayer, 320, 288, isSym ? "Symmetric! A = Aᵀ (Diagonal stays fixed!)" : `Off-diagonals swapped: A₁₂=${a12} ↔ A₂₁=${a21}`, isSym ? "var(--la-svg-mint)" : "var(--la-svg-amber)", "middle", 13);
      drawArrow(ctx, drawLayer, ox, oy, ox + a11 * sc, oy - a21 * sc, "var(--la-svg-blue)", { width: 4 });
      drawArrow(ctx, drawLayer, ox, oy, ox + a11 * sc, oy - a12 * sc, "var(--la-svg-violet)", { width: 3.5, dash: "5 4" });
      callout(ctx, drawLayer, 160, 348, "Diagonal: fixed!", { color: "var(--la-svg-mint)", stroke: "var(--la-svg-mint)", fontSize: 11.5 });
      callout(ctx, drawLayer, 466, 348, showSym ? "Symmetric ½(A+Aᵀ)" : "Tap off-diagonal cells!", { color: "var(--la-svg-muted)", fontSize: 11.5 });

      ctx.status(isSym ? "Symmetric match! A = Aᵀ so the mirror flip changes nothing!" : `Tap off-diagonal tiles in A to swap (${a12} vs ${a21})!`, isSym ? "good" : "");
      addReadout(ctx, [
        ["Diagonal (fixed)", `${a11}, ${a22}`, "var(--la-svg-mint)"],
        ["Off-Diagonals", `A₁₂=${a12}, A₂₁=${a21}`, "var(--la-svg-amber)"],
        ["Symmetric?", isSym ? "Yes (A = Aᵀ)" : "No (A ≠ Aᵀ)", isSym ? "var(--la-svg-mint)" : "var(--la-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Make Symmetric", () => { a21 = a12; showSym = true; ctx.sfx.win(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Skew-Symmetric", () => { a11 = 0; a22 = 0; a12 = 2; a21 = -2; showSym = false; ctx.sfx.whoosh(); render(); }, { className: "la-btn-amber" }),
      ctx.btn("↺ Reset", () => { a11 = 2; a12 = 1; a21 = -1; a22 = 3; showSym = false; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 2.6: Orthogonal Perpendicular Checks
  function mountOrthogonalPerpChecks(ctx) {
    const svg = ctx.svg("Orthogonal vectors q1 and q2 testing Q^T Q = I", "0 0 640 400");
    ctx.stage.append(svg);

    let deg1 = 25;
    let deg2 = 115;
    const ox = 236, oy = 210, sc = 104;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, toPx(1), oy, {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 25,
      label: "q₁",
      pulse: true,
      attrs: { "aria-label": "Rotate unit vector q1 around the circle" },
      onDrag: {
        onMove: (px, py) => {
          deg1 = Math.round(((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360);
          render();
        },
      },
    });
    const h2 = ctx.handle(handleLayer, ox, toPy(1), {
      color: "var(--la-svg-amber)",
      r: 12,
      hitR: 25,
      label: "q₂",
      attrs: { "aria-label": "Rotate unit vector q2 around the circle" },
      onDrag: {
        onMove: (px, py) => {
          deg2 = Math.round(((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360);
          if (Math.abs(((deg2 - deg1 + 360) % 360) - 90) <= 4) deg2 = (deg1 + 90) % 360;
          if (Math.abs(((deg2 - deg1 + 360) % 360) - 270) <= 4) deg2 = (deg1 + 270) % 360;
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "none", stroke: "var(--la-svg-muted)", "stroke-width": 1.8, "stroke-dasharray": "5 5" });

      const r1 = (deg1 * Math.PI) / 180;
      const r2 = (deg2 * Math.PI) / 180;
      const q1 = [Math.cos(r1), Math.sin(r1)];
      const q2 = [Math.cos(r2), Math.sin(r2)];
      const dot = q1[0] * q2[0] + q1[1] * q2[1];
      const ortho = Math.abs(dot) < 0.06;
      if (ortho) ctx.sfx.win();

      // Parallelogram on unit circle
      ctx.shape(drawLayer, "polygon", {
        points: `${ox},${oy} ${toPx(q1[0])},${toPy(q1[1])} ${toPx(q1[0] + q2[0])},${toPy(q1[1] + q2[1])} ${toPx(q2[0])},${toPy(q2[1])}`,
        fill: ortho ? "var(--la-svg-mint-fill)" : "var(--la-svg-amber-fill)",
        stroke: ortho ? "var(--la-svg-mint)" : "var(--la-svg-amber)",
        "stroke-width": 2.4,
      });

      drawArrow(ctx, drawLayer, ox, oy, toPx(q1[0]), toPy(q1[1]), "var(--la-svg-blue)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(q2[0]), toPy(q2[1]), "var(--la-svg-amber)", { width: 4.5 });

      moveHandle(h1, toPx(q1[0]), toPy(q1[1]));
      moveHandle(h2, toPx(q2[0]), toPy(q2[1]));

      drawMatrixCard(ctx, drawLayer, 434, 48, 182, 134, "QᵀQ (Goal = Identity)", [[1, dot], [dot, 1]], {
        digits: 2,
        accent: ortho ? "var(--la-svg-mint)" : "var(--la-svg-coral)",
        cellColorFn: (r, c) => (r === c ? "var(--la-svg-mint-fill)" : ortho ? "var(--la-svg-mint-fill)" : "var(--la-svg-coral-fill)"),
      });

      const angleDiff = Math.round(Math.acos(clamp(dot, -1, 1)) * (180 / Math.PI));
      ctx.status(ortho ? `90° Orthonormal! QᵀQ = I so Q⁻¹ = Qᵀ!` : `Angle = ${angleDiff}° — rotate q₂ until QᵀQ turns green!`, ortho ? "good" : "");
      addReadout(ctx, [
        ["Angle Between", `${angleDiff}°`, ortho ? "var(--la-svg-mint)" : "var(--la-svg-amber)"],
        ["Dot Product q₁·q₂", fmt(dot, 3), ortho ? "var(--la-svg-mint)" : "var(--la-svg-coral)"],
        ["Inverse Shortcut", ortho ? "Q⁻¹ = Qᵀ!" : "Not orthogonal yet"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Snap 90° Square!", () => { deg2 = (deg1 + 90) % 360; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("45° Tilted", () => { deg2 = (deg1 + 45) % 360; ctx.sfx.pop(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 2.7: Inverse Undo Machine
  function mountInverseUndoMachine(ctx) {
    const svg = ctx.svg("Matrix A warping a cat face and A inverse bringing it cleanly back", "0 0 640 400");
    ctx.stage.append(svg);

    let e1 = [1.4, 0.2];
    let e2 = [0.6, 1.1];
    let stage = 1; // 0 = input, 1 = warped Ax, 2 = undone A^-1(Ax)

    const ox = 285, oy = 210, sc = 56;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const cat = [
      [-0.7, -0.7], [0.7, -0.7], [0.8, 0.5], [0.45, 1.0],
      [0.2, 0.6], [-0.2, 0.6], [-0.45, 1.0], [-0.8, 0.5],
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, toPx(e1[0]), toPy(e1[1]), {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 25,
      label: "e₁",
      pulse: true,
      attrs: { "aria-label": "Drag matrix column e1" },
      onDrag: {
        onMove: (px, py) => {
          e1 = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -1.9, 1.9), clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.6, 1.6)];
          render();
        },
      },
    });
    const h2 = ctx.handle(handleLayer, toPx(e2[0]), toPy(e2[1]), {
      color: "var(--la-svg-amber)",
      r: 12,
      hitR: 25,
      label: "e₂",
      attrs: { "aria-label": "Drag matrix column e2" },
      onDrag: {
        onMove: (px, py) => {
          e2 = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -1.9, 1.9), clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.6, 1.6)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -2, yMax: 2 });

      const A = [e1[0], e2[0], e1[1], e2[1]];
      const det = det2(A);
      const Ainv = inv2(A);
      const singular = !Ainv || Math.abs(det) < 0.08;

      // Ghost original cat
      ctx.shape(drawLayer, "polygon", {
        points: cat.map(([x, y]) => `${toPx(x)},${toPy(y)}`).join(" "),
        fill: "none",
        stroke: "var(--la-svg-muted)",
        "stroke-width": 2,
        "stroke-dasharray": "5 4",
      });

      let M = [1, 0, 0, 1];
      if (stage === 1) M = A;
      else if (stage === 2) M = singular ? A : mul2(Ainv, A);

      ctx.shape(drawLayer, "polygon", {
        points: cat.map(([x, y]) => `${toPx(M[0] * x + M[1] * y)},${toPy(M[2] * x + M[3] * y)}`).join(" "),
        fill: singular && stage === 2 ? "var(--la-svg-coral-fill)" : stage === 2 ? "var(--la-svg-mint-fill)" : "var(--la-svg-blue-fill)",
        stroke: singular && stage === 2 ? "var(--la-svg-coral)" : stage === 2 ? "var(--la-svg-mint)" : "var(--la-svg-blue)",
        "stroke-width": 3,
      });

      moveHandle(h1, toPx(e1[0]), toPy(e1[1]));
      moveHandle(h2, toPx(e2[0]), toPy(e2[1]));

      if (Ainv && !singular) {
        drawMatrixCard(ctx, drawLayer, 456, 22, 162, 110, "Undo Matrix A⁻¹", [[Ainv[0], Ainv[1]], [Ainv[2], Ainv[3]]], { digits: 2, accent: "var(--la-svg-mint)" });
      } else {
        callout(ctx, drawLayer, 535, 62, "No A⁻¹! (det ≈ 0)", { color: "var(--la-svg-coral)", stroke: "var(--la-svg-coral)" });
      }

      ctx.status(
        singular
          ? "det(A) ≈ 0! Squished flat — you cannot un-squish a flat pancake!"
          : stage === 2
            ? "A⁻¹ undid A completely! Back to the exact starting cat!"
            : stage === 1
              ? "Warped by A! Tap Undo (A⁻¹) to reverse the transform."
              : "Original cat x — tap Apply A to warp it!",
        singular ? "warn" : stage === 2 ? "good" : "",
      );
      addReadout(ctx, [
        ["det(A)", fmt(det, 2), singular ? "var(--la-svg-coral)" : "var(--la-svg-mint)"],
        ["Invertible?", singular ? "No (Singular)" : "Yes (A⁻¹ exists)", singular ? "var(--la-svg-coral)" : "var(--la-svg-mint)"],
        ["Active Stage", stage === 0 ? "Original x" : stage === 1 ? "Warped Ax" : singular ? "Stuck Flat!" : "Undone A⁻¹Ax = x"],
      ]);
    }

    const sChips = ctx.chipGroup(
      [
        { value: "0", label: "0: Start x" },
        { value: "1", label: "1: Apply A" },
        { value: "2", label: "2: Undo A⁻¹" },
      ],
      String(stage),
      (v) => {
        stage = Number(v);
        ctx.sfx.whoosh();
        render();
      },
    );
    ctrlRow(ctx, [sChips]);
    ctrlRow(ctx, [
      ctx.btn("Singular Crush", () => { e1 = [1.2, 0.6]; e2 = [1.2, 0.6]; ctx.sfx.boing(); render(); }, { className: "la-btn-coral" }),
      ctx.btn("Nice Shear", () => { e1 = [1.4, 0.2]; e2 = [0.6, 1.1]; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
    ]);
    render();
  }

  // 2.8: Markov Weather Hops
  function mountMarkovWeatherHops(ctx) {
    const svg = ctx.svg("Two-state Sunny and Rainy Markov weather transition graph", "0 0 640 400");
    ctx.stage.append(svg);

    let staySun = 0.8; // P(Sun -> Sun)
    let stayRain = 0.6; // P(Rain -> Rain)
    let prob = [1.0, 0.0]; // [Sunny, Rainy]
    let day = 0;

    const drawLayer = ctx.shape(svg, "g", {});

    function stepDays(n) {
      for (let i = 0; i < n; i++) {
        const nextS = staySun * prob[0] + (1 - stayRain) * prob[1];
        const nextR = (1 - staySun) * prob[0] + stayRain * prob[1];
        prob = [nextS, nextR];
        day++;
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      const sNode = { x: 185, y: 150, r: 34 + prob[0] * 30 };
      const rNode = { x: 455, y: 150, r: 34 + prob[1] * 30 };

      // Transition arrows
      ctx.shape(drawLayer, "path", { d: "M 238 124 Q 320 74 402 124", fill: "none", stroke: "var(--la-svg-blue)", "stroke-width": 3 });
      placeLabel(ctx, drawLayer, 320, 88, `${Math.round((1 - staySun) * 100)}% ☀→🌧`, "var(--la-svg-blue)", "middle", 12);
      ctx.shape(drawLayer, "path", { d: "M 402 178 Q 320 228 238 178", fill: "none", stroke: "var(--la-svg-amber)", "stroke-width": 3 });
      placeLabel(ctx, drawLayer, 320, 222, `${Math.round((1 - stayRain) * 100)}% 🌧→☀`, "var(--la-svg-amber)", "middle", 12);

      // Clickable state circles
      const gS = ctx.shape(drawLayer, "g", { class: "la-clickable", role: "button", tabindex: 0, "aria-label": "Start 100% Sunny" });
      ctx.shape(gS, "circle", { cx: sNode.x, cy: sNode.y, r: sNode.r, fill: "var(--la-svg-amber-fill)", stroke: "var(--la-svg-amber)", "stroke-width": 3.5 });
      ctx.shape(gS, "text", { x: sNode.x, y: sNode.y - 4, "text-anchor": "middle", "font-size": 22 }, "☀️");
      ctx.shape(gS, "text", { x: sNode.x, y: sNode.y + 20, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--la-svg-ink)" }, `${fmt(prob[0] * 100, 1)}%`);
      gS.addEventListener("click", () => { prob = [1, 0]; day = 0; ctx.sfx.pop(); render(); });

      const gR = ctx.shape(drawLayer, "g", { class: "la-clickable", role: "button", tabindex: 0, "aria-label": "Start 100% Rainy" });
      ctx.shape(gR, "circle", { cx: rNode.x, cy: rNode.y, r: rNode.r, fill: "var(--la-svg-blue-fill)", stroke: "var(--la-svg-blue)", "stroke-width": 3.5 });
      ctx.shape(gR, "text", { x: rNode.x, y: rNode.y - 4, "text-anchor": "middle", "font-size": 22 }, "🌧️");
      ctx.shape(gR, "text", { x: rNode.x, y: rNode.y + 20, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--la-svg-ink)" }, `${fmt(prob[1] * 100, 1)}%`);
      gR.addEventListener("click", () => { prob = [0, 1]; day = 0; ctx.sfx.pop(); render(); });

      // Matrix card & steady state
      drawMatrixCard(ctx, drawLayer, 206, 256, 228, 114, "Transition Matrix P", [[staySun, 1 - stayRain], [1 - staySun, stayRain]], { digits: 2, accent: "var(--la-svg-mint)" });

      const denom = (1 - staySun) + (1 - stayRain);
      const piS = denom > 1e-6 ? (1 - stayRain) / denom : 0.5;
      ctx.status(`Day ${day}: Sunny ${fmt(prob[0] * 100, 1)}%, Rainy ${fmt(prob[1] * 100, 1)}% (Steady Sun = ${fmt(piS * 100, 1)}%)`);
      addReadout(ctx, [
        ["Day", String(day)],
        ["Sunny / Rainy", `${fmt(prob[0] * 100, 1)}% / ${fmt(prob[1] * 100, 1)}%`, "var(--la-svg-amber)"],
        ["Steady π_sun", `${fmt(piS * 100, 1)}%`, "var(--la-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Next Day (P·p)", () => stepDays(1), { primary: true }),
      ctx.btn("+10 Days", () => stepDays(10), { className: "la-btn-sky" }),
      ctx.btn("Rainier Coast", () => { staySun = 0.6; stayRain = 0.7; prob = [1, 0]; day = 0; ctx.sfx.whoosh(); render(); }, { className: "la-btn-amber" }),
      ctx.btn("Sunny Desert", () => { staySun = 0.9; stayRain = 0.4; prob = [0, 1]; day = 0; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
    ]);
    render();
  }

  // 2.9 (Preserved): Matrix Composition: AB vs BA
  function mountMatrixComposeMachine(ctx) {
    const svg = ctx.svg("Matrix composition AB versus BA order comparison", "0 0 640 400");
    ctx.stage.append(svg);

    let A = [1.0, 0.8, 0.0, 1.0];
    let B = [0.0, -1.0, 1.0, 0.0];
    let order = "both";
    let editTarget = "A";

    const ox = 320, oy = 204, sc = 44;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const house = [
      [0, 0], [1.15, 0], [1.15, 0.72], [0.82, 0.72], [0.82, 1.08], [0.54, 1.18], [0, 0.76],
    ];

    function applyMat(M, pts) {
      return pts.map(([x, y]) => [
        clamp(M[0] * x + M[1] * y, -6.2, 6.2),
        clamp(M[2] * x + M[3] * y, -3.8, 3.8),
      ]);
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    function activeMat() { return editTarget === "A" ? A : B; }

    const h1 = ctx.handle(handleLayer, toPx(A[0]), toPy(A[2]), {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 26,
      label: "e₁",
      pulse: true,
      attrs: { "aria-label": "Drag first column e1 of active matrix" },
      onDrag: {
        onMove: (px, py) => {
          const M = activeMat();
          M[0] = clamp(Math.round(((px - ox) / sc) * 10) / 10, -1.5, 1.5);
          M[2] = clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.5, 1.5);
          ctx.sfx.tone(240 + Math.hypot(M[0], M[2]) * 65, 0.05);
          render();
        },
      },
    });
    const h2 = ctx.handle(handleLayer, toPx(A[1]), toPy(A[3]), {
      color: "var(--la-svg-amber)",
      r: 12,
      hitR: 26,
      label: "e₂",
      pulse: true,
      attrs: { "aria-label": "Drag second column e2 of active matrix" },
      onDrag: {
        onMove: (px, py) => {
          const M = activeMat();
          M[1] = clamp(Math.round(((px - ox) / sc) * 10) / 10, -1.5, 1.5);
          M[3] = clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.5, 1.5);
          ctx.sfx.tone(260 + Math.hypot(M[1], M[3]) * 65, 0.05);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 3 });

      ctx.shape(drawLayer, "polygon", {
        points: house.map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`).join(" "),
        fill: "none",
        stroke: "var(--la-svg-muted)",
        "stroke-width": 2,
        "stroke-dasharray": "5 4",
      });

      const BA = mul2(B, A);
      const AB = mul2(A, B);
      const diff = Math.hypot(AB[0] - BA[0], AB[1] - BA[1], AB[2] - BA[2], AB[3] - BA[3]);
      const commutes = diff < 0.05;

      const ptsBA = applyMat(BA, house);
      const ptsAB = applyMat(AB, house);

      if (order === "BA") {
        const midA = applyMat(A, house);
        ctx.shape(drawLayer, "polygon", { points: midA.map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`).join(" "), fill: "none", stroke: "var(--la-svg-blue)", "stroke-width": 2, "stroke-dasharray": "4 4", opacity: 0.7 });
        ctx.shape(drawLayer, "polygon", { points: ptsBA.map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`).join(" "), fill: "var(--la-svg-mint-fill)", stroke: "var(--la-svg-mint)", "stroke-width": 3.5 });
      } else if (order === "AB") {
        const midB = applyMat(B, house);
        ctx.shape(drawLayer, "polygon", { points: midB.map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`).join(" "), fill: "none", stroke: "var(--la-svg-blue)", "stroke-width": 2, "stroke-dasharray": "4 4", opacity: 0.7 });
        ctx.shape(drawLayer, "polygon", { points: ptsAB.map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`).join(" "), fill: "var(--la-svg-amber-fill)", stroke: "var(--la-svg-amber)", "stroke-width": 3.5 });
      } else {
        ctx.shape(drawLayer, "polygon", { points: ptsBA.map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`).join(" "), fill: "var(--la-svg-mint-fill)", stroke: "var(--la-svg-mint)", "stroke-width": 3.5 });
        ctx.shape(drawLayer, "polygon", { points: ptsAB.map(([x, y]) => `${toPx(x).toFixed(1)},${toPy(y).toFixed(1)}`).join(" "), fill: "var(--la-svg-amber-fill)", stroke: "var(--la-svg-amber)", "stroke-width": 3, "stroke-dasharray": "7 5" });
      }

      const M = activeMat();
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(M[0]), y2: toPy(M[2]), stroke: "var(--la-svg-blue)", "stroke-width": 3.5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(M[1]), y2: toPy(M[3]), stroke: "var(--la-svg-amber)", "stroke-width": 3.5, "stroke-linecap": "round" });
      moveHandle(h1, toPx(M[0]), toPy(M[2]));
      moveHandle(h2, toPx(M[1]), toPy(M[3]));

      ctx.shape(drawLayer, "rect", { x: 22, y: 18, width: 198, height: 52, rx: 12, class: "la-svg-panel", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 34, y: 39, "font-size": 12.5, "font-weight": 900, fill: "var(--la-svg-mint)" }, "■ A then B = B·A");
      ctx.shape(drawLayer, "text", { x: 34, y: 58, "font-size": 12.5, "font-weight": 900, fill: "var(--la-svg-amber)" }, "┄ B then A = A·B");

      ctx.shape(drawLayer, "rect", { x: 422, y: 18, width: 196, height: 52, rx: 12, class: "la-svg-panel", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 434, y: 39, "font-size": 12, "font-weight": 800, fill: "var(--la-svg-ink)" }, `Editing ${editTarget}: drag e₁, e₂`);
      ctx.shape(
        drawLayer,
        "text",
        { x: 434, y: 58, "font-size": 12, "font-weight": 800, fill: commutes ? "var(--la-svg-mint)" : "var(--la-svg-coral)" },
        commutes ? "AB = BA (Commutes!)" : `‖AB − BA‖ = ${fmt(diff, 2)}`,
      );

      ctx.status(
        commutes
          ? "AB = BA here! Order gave the exact same house."
          : order === "both"
            ? "Solid B·A vs dashed A·B — order changes the shape!"
            : order === "BA"
              ? "A warps first (dotted), then B finishes B·A (mint)!"
              : "B warps first (dotted), then A finishes A·B (amber)!",
        commutes ? "good" : "",
      );

      const activeProd = order === "AB" ? AB : BA;
      addReadout(ctx, [
        ["Matrix A", `[${fmt(A[0], 1)}, ${fmt(A[1], 1)}; ${fmt(A[2], 1)}, ${fmt(A[3], 1)}]`, "var(--la-svg-blue)"],
        ["Matrix B", `[${fmt(B[0], 1)}, ${fmt(B[1], 1)}; ${fmt(B[2], 1)}, ${fmt(B[3], 1)}]`, "var(--la-svg-violet)"],
        [order === "AB" ? "Product AB" : "Product BA", `[${fmt(activeProd[0], 2)}, ${fmt(activeProd[1], 2)}; ${fmt(activeProd[2], 2)}, ${fmt(activeProd[3], 2)}]`, "var(--la-svg-mint)"],
        ["Gap ‖AB−BA‖", commutes ? "0.00 (Same!)" : fmt(diff, 2), commutes ? "var(--la-svg-mint)" : "var(--la-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "BA", label: "A→B (BA)" }, { value: "AB", label: "B→A (AB)" }, { value: "both", label: "Compare" }], order, (v) => { order = v; ctx.sfx.whoosh(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "A", label: "Drag A" }, { value: "B", label: "Drag B" }], editTarget, (v) => { editTarget = v; render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Shear + 90°", () => { A = [1.0, 0.8, 0.0, 1.0]; B = [0.0, -1.0, 1.0, 0.0]; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Stretch + Mirror", () => { A = [1.4, 0.0, 0.0, 0.7]; B = [0.0, 1.0, 1.0, 0.0]; ctx.sfx.chime(); render(); }, { className: "la-btn-amber" }),
      ctx.btn("Commute Pair", () => { const s = 0.7071; A = [1.2, 0.0, 0.0, 1.2]; B = [s, -s, s, s]; ctx.sfx.win(); render(); }, { className: "la-btn-sky" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "linear-span",
      tier: "7-12",
      icon: "🌐",
      title: "2D Linear Span & Collinearity",
      prompt: "Drag v₂ onto v₁ — watch a whole 2D grid of combinations collapse onto a single line!",
      speech: {
        en: "Combine two arrows to reach points across the whole plane — unless they line up and collapse to one line!",
        fr: "Combine deux flèches pour couvrir tout le plan, sauf si elles s'alignent sur une seule droite !",
        zh: "用两个不共线的向量可以组合出整个平面，一旦共线就立刻坍缩成一条直线！",
        yue: "用兩個唔共線嘅向量可以砌出成個平面，一旦排成一條線就會縮成一維！",
      },
      biggerIdea: {
        summary: "All combinations c₁v₁ + c₂v₂ form the span. Two independent vectors span 2D; two collinear vectors are redundant and only span a 1D line.",
        formula: "Span(v₁, v₂) = { c₁v₁ + c₂v₂ : c₁, c₂ ∈ ℝ }",
        note: "Drag the purple sum handle around to read the exact coordinates (c₁, c₂)!",
      },
      mount: (ctx) => mountLinearSpan(wrapCtx(ctx)),
    },
    {
      id: "matrix-grid-warp",
      tier: "7-12",
      icon: "🕸️",
      title: "2×2 Matrix Grid Warp",
      prompt: "Pull the grid corners e₁ and e₂ to bend the whole coordinate plane in straight lines!",
      speech: {
        en: "Drag the two basis arrows e1 and e2 to watch a 2 by 2 matrix warp every grid line across space!",
        fr: "Déplace les vecteurs e1 et e2 pour voir la matrice 2×2 déformer toute la grille tout en gardant les droites droites !",
        zh: "拖动两个基向量 e1 和 e2，看看 2×2 矩阵怎样把整张坐标网格线性拉伸弯曲！",
        yue: "拖動兩個基向量 e1 同 e2，睇下 2×2 矩陣點樣將成張坐標網格線性拉變！",
      },
      biggerIdea: {
        summary: "A 2×2 matrix is completely determined by where it sends just two arrows: (1,0) → e₁ and (0,1) → e₂. Every grid square maps to an identical parallelogram!",
        formula: "A = [ e₁  e₂ ] = [[a, b], [c, d]]",
        note: "Linear maps always keep the origin (0,0) fixed and map parallel lines to parallel lines.",
      },
      mount: (ctx) => mountMatrixGridWarp(wrapCtx(ctx)),
    },
    {
      id: "determinant-area",
      tier: "7-12",
      icon: "🟩",
      title: "Determinant Signed Area Tile",
      prompt: "Drag basis columns e₁ and e₂ — watch area turn red when orientation flips inside-out!",
      speech: {
        en: "Move the two basis arrows and watch the determinant measure signed parallelogram area!",
        fr: "Déplace les deux vecteurs de base et regarde le déterminant mesurer l'aire orientée !",
        zh: "拖动两个基向量，看行列式如何精准度量平行四边形的有向面积！",
        yue: "拖動兩個基向量，睇下行列式點樣量度平行四邊形嘅有向面積！",
      },
      biggerIdea: {
        summary: "The determinant det([e₁ e₂]) equals the signed area of the image of the unit square: positive for counter-clockwise, negative when flipped, zero when flattened.",
        formula: "det([[a, b], [c, d]]) = ad − bc",
        note: "Tap Swap e₁ ↔ e₂ to watch the determinant negate instantaneously!",
      },
      mount: (ctx) => mountDeterminantTile(wrapCtx(ctx)),
    },
    {
      id: "solve-2x2-intersections",
      tier: "7-12",
      icon: "✖️",
      title: "Solving 2×2 Intersections",
      prompt: "Slide intercepts b₁ and b₂ to move two lines — their crossing point is the solution (x, y)!",
      speech: {
        en: "Slide both lines and watch their crossing point solve two equations at the exact same time!",
        fr: "Fais glisser les deux droites et observe leur intersection résoudre le système linéaire 2×2 !",
        zh: "移动两条直线，它们的交点就是二元一次方程组的唯一解！",
        yue: "移動兩條直線，佢哋嘅交點就係二元一次方程組嘅唯一解！",
      },
      biggerIdea: {
        summary: "Solving a 2×2 linear system Ax = b means finding the point (x, y) that lies on both lines simultaneously—unless the lines are parallel!",
        formula: "Ax = b  ⇔  x = A⁻¹b  (when det(A) ≠ 0)",
        note: "Parallel lines correspond to det(A) = 0: zero solutions if separated, infinite solutions if overlapping.",
      },
      mount: (ctx) => mountSolve2x2Intersections(wrapCtx(ctx)),
    },
    {
      id: "transpose-mirror-flip",
      tier: "7-12",
      icon: "🔁",
      title: "Transpose Mirror Flip",
      prompt: "Tap off-diagonal tiles in A and watch Aᵀ flip rows into columns across the green diagonal!",
      speech: {
        en: "Flip rows into columns to build the transpose A transpose, and test when a matrix stays symmetric!",
        fr: "Échange lignes et colonnes pour obtenir la transposée Aᵀ, et teste quand la matrice est symétrique !",
        zh: "把矩阵的行和列对调得到转置矩阵 Aᵀ，看看对称矩阵怎样保持不变！",
        yue: "將矩陣嘅行同列對調得到轉置矩陣 Aᵀ，睇下對稱矩陣點樣維持不變！",
      },
      biggerIdea: {
        summary: "Transposing reflects a matrix across its main diagonal: row i becomes column i. When A = Aᵀ, the matrix is symmetric and acts cleanly along perpendicular axes.",
        formula: "(Aᵀ)_{ij} = A_{ji}",
        note: "Symmetric matrices (A = Aᵀ) and skew-symmetric matrices (A = −Aᵀ) split every square matrix into two halves: A = ½(A+Aᵀ) + ½(A−Aᵀ).",
      },
      mount: (ctx) => mountTransposeMirrorFlip(wrapCtx(ctx)),
    },
    {
      id: "orthogonal-perp-checks",
      tier: "7-12",
      icon: "📐",
      title: "Orthogonal Perpendicular Checks",
      prompt: "Spin unit vectors q₁ and q₂ on the circle until QᵀQ becomes the crisp Identity matrix I!",
      speech: {
        en: "Spin two length-one arrows until they meet at ninety degrees and Q transpose Q equals the identity!",
        fr: "Fais tourner deux vecteurs unitaires jusqu'à l'angle droit pour vérifier QᵀQ = I !",
        zh: "在单位圆上旋转两个单位向量，当它们垂直九十度时，QᵀQ 恰好等于单位矩阵 I！",
        yue: "喺單位圓上面轉動兩個單位向量，當佢哋垂直九十度時，QᵀQ 就等於單位矩陣 I！",
      },
      biggerIdea: {
        summary: "An orthogonal matrix Q has perpendicular unit columns. That magical geometry means its transpose IS its inverse: Q⁻¹ = Qᵀ!",
        formula: "Qᵀ Q = I  ⇔  Q⁻¹ = Qᵀ",
        note: "Orthogonal matrices preserve all lengths and angles—never stretching, never distorting!",
      },
      mount: (ctx) => mountOrthogonalPerpChecks(wrapCtx(ctx)),
    },
    {
      id: "inverse-undo-machine",
      tier: "7-12",
      icon: "⏪",
      title: "Inverse Undo Machine",
      prompt: "Warp the cat with matrix A, then run the undo machine A⁻¹ — unless det(A) = 0 crushes it flat!",
      speech: {
        en: "Warp the cat with matrix A and then run the inverse machine A inverse to bring every corner back home!",
        fr: "Déforme le chat avec A puis applique la matrice inverse A⁻¹ pour tout remettre exactement en place !",
        zh: "先用矩阵 A 变形小猫，再用逆矩阵 A⁻¹ 精确还原；如果行列式为零压扁了，就再也变不回来了！",
        yue: "先用矩陣 A 變形隻貓仔，再用逆矩陣 A⁻¹ 還原；如果行列式變零壓扁咗，就返唔到轉頭喇！",
      },
      biggerIdea: {
        summary: "The inverse matrix A⁻¹ reverses A's transformation completely: A⁻¹(Ax) = x. It exists if and only if det(A) ≠ 0.",
        formula: "A⁻¹ = (1 / (ad−bc)) [[d, −b], [−c, a]]",
        note: "When det(A) = 0, two dimensions collapse into one line—information is lost forever!",
      },
      mount: (ctx) => mountInverseUndoMachine(wrapCtx(ctx)),
    },
    {
      id: "markov-weather-hops",
      tier: "7-12",
      icon: "🌦️",
      title: "Markov Weather Hops",
      prompt: "Tap Sunny or Rainy to start at 100% and step days forward to watch probabilities settle!",
      speech: {
        en: "Pick Sunny or Rainy today and step forward through tomorrow's weather matrix until the forecast settles!",
        fr: "Choisis Soleil ou Pluie aujourd'hui et fais avancer la matrice météo jusqu'à l'équilibre stationnaire !",
        zh: "点选今天晴天或雨天，一步步乘以天气转移矩阵，看长期概率如何稳定下来！",
        yue: "揀今日晴天定落雨，一步步乘以天氣轉移矩陣，睇下長期機率點樣穩定落嚟！",
      },
      biggerIdea: {
        summary: "Each column of a Markov matrix sums to 1 (100% probability). Multiplying p_{t+1} = P p_t tracks weather odds day by day toward long-run equilibrium!",
        formula: "p_{t+1} = P p_t,   Σᵢ P_{ij} = 1",
        note: "No matter whether today starts 100% Sunny or 100% Rainy, the long-run forecast converges to the same steady balance!",
      },
      mount: (ctx) => mountMarkovWeatherHops(wrapCtx(ctx)),
    },
    {
      id: "matrix-compose-machine",
      tier: "hs",
      icon: "⚙️",
      title: "Matrix Composition: AB vs BA",
      prompt: "Flip the order between A then B and B then A — watch the little house land in two different places!",
      speech: {
        en: "Run the little house through machine A then B, and compare it with B then A! Order changes everything!",
        fr: "Passe la petite maison dans la machine A puis B, et compare avec B puis A : l'ordre change tout !",
        zh: "让小房子先经过矩阵 A 再经过 B，和先 B 再 A 比一比，矩阵乘法顺序不同结果也不一样！",
        yue: "等間屋仔先經過矩陣 A 再經過 B，同先 B 再 A 比較下，次序唔同結果都唔同！",
      },
      biggerIdea: {
        summary: "Composing two geometric moves means multiplying their matrices right-to-left: A first then B is B·A, while B first then A is A·B. Unlike regular numbers, usually AB ≠ BA!",
        formula: "B(A x) = (B·A) x,   in general  AB ≠ BA",
        note: "Try 'Compare' mode with Shear + 90° Turn, or click 'Commute Pair' to see special matrices where AB = BA!",
      },
      mount: (ctx) => mountMatrixComposeMachine(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("linear_algebra", "u2-matrices-determinants", chapters);
  }
})();
