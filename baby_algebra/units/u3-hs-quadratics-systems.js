/* Unit 3 (High School): Systems, Quadratics, Logs & Conics — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const G = window.StemEngines.graph;
  const { clamp, fmt } = C;

  function helpers() {
    return window.AlgebraLab;
  }

  // 1. HS: 2x2 Systems Intersection Lab (existing)
  function mountSystemsIntersection(ctx) {
    const H = helpers();
    const svg = ctx.svg("2x2 linear systems intersection lab", "0 0 640 400");
    ctx.stage.append(svg);

    const ox = 228;
    const oy = 200;
    const scale = 28;
    const toPx = (x, y) => [ox + x * scale, oy - y * scale];

    let m1 = 1;
    let b1 = 1;
    let m2 = -0.5;
    let b2 = 4;

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const linesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const matrixLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, ...toPx(0, b1), {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "L₁",
      pulse: true,
      attrs: { "aria-label": "Drag Line 1 height" },
      onDrag: {
        onMove: (_px, py) => {
          const nb = clamp(Math.round(((oy - py) / scale) * 2) / 2, -4, 4);
          if (nb !== b1) {
            b1 = nb;
            ctx.sfx.tone(240 + (b1 + 4) * 32, 0.06);
            render();
          }
        },
      },
    });

    const h2 = ctx.handle(handleLayer, ...toPx(2, m2 * 2 + b2), {
      color: "#6d28d9",
      r: 13,
      hitR: 24,
      label: "L₂",
      attrs: { "aria-label": "Drag Line 2 slope and position" },
      onDrag: {
        onMove: (px, py) => {
          const gx = clamp((px - ox) / scale, -4, 4);
          const gy = clamp((oy - py) / scale, -4, 4);
          const denom = Math.abs(gx) < 0.35 ? (gx >= 0 ? 0.35 : -0.35) : gx;
          const nextM = clamp(Math.round(((gy - b2) / denom) * 4) / 4, -2, 2);
          if (nextM !== m2) {
            m2 = nextM;
            ctx.sfx.tone(300 + (m2 + 2) * 50, 0.06);
            render();
          }
        },
      },
    });

    function render() {
      gridLayer.replaceChildren();
      linesLayer.replaceChildren();
      matrixLayer.replaceChildren();

      for (let g = -5; g <= 5; g++) {
        const [px] = toPx(g, 0);
        const [, py] = toPx(0, g);
        ctx.shape(gridLayer, "line", { x1: px, y1: 56, x2: px, y2: 344, stroke: g === 0 ? "var(--ink)" : "var(--line)", "stroke-width": g === 0 ? 2 : 1, opacity: g === 0 ? 0.5 : 0.65 });
        ctx.shape(gridLayer, "line", { x1: 84, y1: py, x2: 372, y2: py, stroke: g === 0 ? "var(--ink)" : "var(--line)", "stroke-width": g === 0 ? 2 : 1, opacity: g === 0 ? 0.5 : 0.65 });
      }

      const drawLine = (m, b, color) => {
        const pts = [];
        for (let x = -5; x <= 5; x += 0.25) {
          const y = m * x + b;
          if (y >= -5.2 && y <= 5.2) pts.push(toPx(x, clamp(y, -5, 5)));
        }
        if (pts.length >= 2) {
          ctx.shape(linesLayer, "path", { d: H.pathFromPoints(pts), fill: "none", stroke: color, "stroke-width": 4, "stroke-linecap": "round" });
        }
      };
      drawLine(m1, b1, "#0f6e56");
      drawLine(m2, b2, "#6d28d9");

      const det = m1 - m2;
      let solStr = "Parallel (No Solution)";
      if (Math.abs(det) > 0.05) {
        const xi = (b2 - b1) / det;
        const yi = m1 * xi + b1;
        solStr = `(${fmt(xi, 2)}, ${fmt(yi, 2)})`;
        if (xi >= -5 && xi <= 5 && yi >= -5 && yi <= 5) {
          const [ix, iy] = toPx(xi, yi);
          ctx.shape(linesLayer, "circle", { cx: ix, cy: iy, r: 9, fill: "#d97706", stroke: "#fff", "stroke-width": 2.5 });
        }
      }

      H.moveHandle(h1, ...toPx(0, b1));
      H.moveHandle(h2, ...toPx(2, clamp(m2 * 2 + b2, -4.5, 4.5)));

      ctx.shape(matrixLayer, "rect", { x: 392, y: 74, width: 214, height: 252, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)", "stroke-width": 1.8 });
      ctx.shape(matrixLayer, "text", { x: 499, y: 104, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Augmented Matrix");
      ctx.shape(matrixLayer, "text", { x: 499, y: 146, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--alg-ink-teal)" }, `[ ${fmt(-m1, 1)}   1  |  ${fmt(b1, 1)} ]`);
      ctx.shape(matrixLayer, "text", { x: 499, y: 178, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--alg-ink-violet)" }, `[ ${fmt(-m2, 1)}   1  |  ${fmt(b2, 1)} ]`);
      ctx.shape(matrixLayer, "line", { x1: 416, y1: 204, x2: 582, y2: 204, stroke: "var(--line)" });
      ctx.shape(matrixLayer, "text", { x: 499, y: 234, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Determinant Δ = ${fmt(m2 - m1, 2)}`);
      ctx.shape(matrixLayer, "text", { x: 499, y: 274, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: Math.abs(det) < 0.05 ? "var(--alg-ink-crimson)" : "var(--alg-ink-amber)" }, solStr);

      ctx.status(
        Math.abs(det) < 0.05
          ? "⚠️ Slopes match (Δ = 0) — parallel lines never meet!"
          : `Lines cross at ${solStr}, solving both equations at once!`,
        Math.abs(det) < 0.05 ? "warn" : "good",
      );
      H.addReadout(ctx, [
        ["Line 1", `y = ${fmt(m1, 1)}x + ${fmt(b1, 1)}`, "var(--alg-ink-teal)"],
        ["Line 2", `y = ${fmt(m2, 2)}x + ${fmt(b2, 1)}`, "var(--alg-ink-violet)"],
        ["Intersection", solStr, "var(--alg-ink-amber)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("‖ Make Parallel (Δ=0)", () => { m2 = m1; b2 = b1 === 2 ? -1 : 2; ctx.sfx.whoosh(); render(); }, { className: "alg-btn-amber" }),
      ctx.btn("⟂ Perpendicular", () => { m2 = -1 / (m1 || 1); ctx.sfx.chime(); render(); }, { className: "alg-btn-sky" }),
    ]);

    render();
  }

  // 2. HS: Completing the Square (existing)
  function mountCompletingSquare(ctx) {
    const H = helpers();
    const svg = ctx.svg("Completing the square geometric tiles and parabola vertex", "0 0 640 400");
    ctx.stage.append(svg);

    let b = 4;
    let c = 1;
    let completed = false;

    const tileLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const graphLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bHandle = ctx.handle(handleLayer, 184 + b * 14, 180, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag linear width b to resize the rectangle" },
      onDrag: {
        onMove: (px) => {
          const nextB = clamp(Math.round((px - 170) / 14), 1, 6);
          if (nextB !== b) { b = nextB; ctx.sfx.tone(240 + b * 36, 0.07); render(); }
        },
      },
    });

    function render() {
      tileLayer.replaceChildren();
      graphLayer.replaceChildren();

      const sqOriginX = 68;
      const sqOriginY = 92;
      const xLen = 112;
      const wing = b * 14;
      const halfWing = wing / 2;

      ctx.shape(tileLayer, "text", { x: 174, y: 66, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, completed ? `Completed: (x + ${fmt(b / 2, 1)})²` : `Split bx into two (${fmt(b / 2, 1)})x wings`);
      ctx.shape(tileLayer, "rect", { x: sqOriginX, y: sqOriginY, width: xLen, height: xLen, rx: 6, fill: "var(--alg-sky-bg)", stroke: "var(--alg-ink-blue)", "stroke-width": 2.5 });
      ctx.shape(tileLayer, "text", { x: sqOriginX + xLen / 2, y: sqOriginY + xLen / 2 + 6, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "var(--alg-sky-fg)" }, "x²");
      ctx.shape(tileLayer, "rect", { x: sqOriginX + xLen + 4, y: sqOriginY, width: halfWing, height: xLen, rx: 5, fill: "var(--alg-mint-bg)", stroke: "var(--alg-ink-teal)", "stroke-width": 2 });
      ctx.shape(tileLayer, "rect", { x: sqOriginX, y: sqOriginY + xLen + 4, width: xLen, height: halfWing, rx: 5, fill: "var(--alg-mint-bg)", stroke: "var(--alg-ink-teal)", "stroke-width": 2 });
      ctx.shape(tileLayer, "rect", {
        x: sqOriginX + xLen + 4,
        y: sqOriginY + xLen + 4,
        width: halfWing,
        height: halfWing,
        rx: 5,
        fill: completed ? "var(--alg-amber-bg)" : "none",
        stroke: "var(--alg-ink-amber)",
        "stroke-width": 2.5,
        "stroke-dasharray": completed ? "" : "5 4",
      });
      if (completed) {
        ctx.shape(tileLayer, "text", { x: sqOriginX + xLen + 4 + halfWing / 2, y: sqOriginY + xLen + 8 + halfWing / 2, "text-anchor": "middle", "font-size": 11.5, "font-weight": 900, fill: "var(--alg-amber-fg)" }, fmt((b / 2) * (b / 2), 2));
      }

      H.moveHandle(bHandle, sqOriginX + xLen + halfWing, sqOriginY + xLen / 2);

      const gx0 = 475;
      const gy0 = 260;
      const gs = 22;
      ctx.shape(graphLayer, "rect", { x: 344, y: 54, width: 260, height: 292, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(graphLayer, "line", { x1: 356, y1: gy0, x2: 592, y2: gy0, stroke: "var(--line-strong)" });
      ctx.shape(graphLayer, "line", { x1: gx0, y1: 68, x2: gx0, y2: 334, stroke: "var(--line-strong)" });

      const pts = [];
      for (let xx = -5.5; xx <= 2.5; xx += 0.1) {
        const yy = xx * xx + b * xx + c;
        if (yy >= -3.2 && yy <= 8.5) pts.push([gx0 + xx * gs, gy0 - yy * gs]);
      }
      ctx.shape(graphLayer, "path", { d: H.pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 3.8 });

      const vx = -b / 2;
      const vy = c - (b * b) / 4;
      const [vpx, vpy] = [gx0 + vx * gs, clamp(gy0 - vy * gs, 72, 316)];
      ctx.shape(graphLayer, "circle", { cx: vpx, cy: vpy, r: 6.5, fill: "#b91c1c", stroke: "#fff", "stroke-width": 2 });
      const vLabelY = vpy > 304 ? vpy - 16 : vpy + 22;
      ctx.shape(graphLayer, "text", { x: vpx, y: vLabelY, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-ink-crimson)" }, `V(${fmt(vx, 1)}, ${fmt(vy, 1)})`);

      const disc = b * b - 4 * c;
      ctx.status(completed ? `Square completed by adding (${fmt(b / 2, 1)})² = ${fmt((b * b) / 4, 2)}!` : `Tap Snap Corner Tile to complete (x + ${fmt(b / 2, 1)})²!`, completed ? "good" : "");
      H.addReadout(ctx, [
        ["Standard", `x² + ${b}x + ${c}`],
        ["Vertex Form", `(x + ${fmt(b / 2, 1)})² ${vy >= 0 ? `+ ${fmt(vy, 2)}` : `− ${fmt(-vy, 2)}`}`],
        ["Discriminant Δ", `${fmt(disc, 1)} (${disc > 0 ? "2 roots" : disc === 0 ? "1 double root" : "0 real roots"})`],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("🧩 Snap Corner Tile", () => { completed = !completed; ctx.sfx.chime(); render(); }, { className: "alg-btn-amber" }),
      ctx.btn("Cycle c (−2..+4)", () => { c = c >= 4 ? -2 : c + 1; ctx.sfx.pop(); render(); }, { className: "alg-btn-sky" }),
    ]);

    render();
  }

  // 3. HS: Log Laws & Slide-Rule Adder (existing)
  function mountLogSlideRule(ctx) {
    const H = helpers();
    const svg = ctx.svg("Logarithmic slide rule adding lengths for multiplication and division", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "prod";
    let a = 2.0;
    let b = 3.0;
    let p = 2.0;

    const scaleLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 56;
    const W = 528;
    const decW = W / 3;
    const toRawDx = (v) => x0 + ((Math.log10(Math.max(0.05, v)) + 1) / 3) * W;
    const toDx = (v) => x0 + ((Math.log10(clamp(v, 0.1, 100)) + 1) / 3) * W;
    const fromDx = (px) => Math.pow(10, -1 + clamp((px - x0) / W, 0, 1) * 3);

    const cBarY = 178;
    const dBarY = 244;

    const aHandle = ctx.handle(handleLayer, toDx(a), 144, {
      color: "var(--alg-ink-teal)",
      r: 13,
      hitR: 24,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag first log number a" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(clamp(fromDx(px), 1.0, 9.5) * 4) / 4, 1.0, 9.5);
          if (next !== a) { a = next; ctx.sfx.tone(240 + Math.log10(a) * 260, 0.05); render(); }
        },
      },
    });

    const bHandle = ctx.handle(handleLayer, toDx(a * b), 332, {
      color: "var(--alg-ink-amber)",
      r: 13,
      hitR: 24,
      label: mode === "pow" ? "p" : "b",
      attrs: { "aria-label": "Drag second log number b or power p" },
      onDrag: {
        onMove: (px) => {
          if (mode === "pow") {
            const denomPx = Math.max(12, Math.log10(Math.max(1.15, a)) * decW);
            const nextP = clamp(Math.round(clamp((px - toDx(1)) / denomPx, 0.5, 2.5) * 4) / 4, 0.5, 2.5);
            if (nextP !== p) { p = nextP; ctx.sfx.tone(280 + p * 80, 0.05); render(); }
          } else if (mode === "prod") {
            const targetVal = clamp(fromDx(px), a, 95);
            const nextB = clamp(Math.round((targetVal / a) * 4) / 4, 1.0, 9.5);
            if (nextB !== b) { b = nextB; ctx.sfx.tone(260 + Math.log10(b) * 240, 0.05); render(); }
          } else {
            const targetRes = clamp(fromDx(px), a / 9.5, a);
            const nextB = clamp(Math.round((a / targetRes) * 4) / 4, 1.0, 9.5);
            if (nextB !== b) { b = nextB; ctx.sfx.tone(260 + Math.log10(b) * 240, 0.05); render(); }
          }
        },
      },
    });

    function render() {
      scaleLayer.replaceChildren();
      const safeA = Math.max(1.0, a);
      const safeB = Math.max(1.0, b);
      const safeP = Math.max(0.5, p);

      const logA = Math.log10(safeA);
      const logB = Math.log10(safeB);
      const result = mode === "prod" ? safeA * safeB : mode === "quot" ? safeA / safeB : Math.pow(safeA, safeP);
      const logRes = Math.log10(Math.max(0.05, result));
      const offScale = result > 100.01;

      ctx.shape(scaleLayer, "rect", { x: 34, y: 22, width: 572, height: 344, rx: 20, fill: "var(--alg-panel)", stroke: "var(--alg-line)", "stroke-width": 1.8 });
      const unit1X = toDx(1);
      const barY = 52;
      ctx.shape(scaleLayer, "line", { x1: unit1X, y1: 48, x2: unit1X, y2: 296, stroke: "var(--alg-line-strong)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
      ctx.shape(scaleLayer, "text", { x: unit1X, y: 42, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-muted)" }, "0 = log₁₀(1)");

      if (mode === "prod") {
        const wA = logA * decW;
        const wB = logB * decW;
        ctx.shape(scaleLayer, "rect", { x: unit1X, y: barY, width: Math.max(4, wA), height: 24, rx: 6, fill: "var(--alg-mint-bg)", stroke: "var(--alg-ink-teal)", "stroke-width": 1.8 });
        if (wA >= 44) ctx.shape(scaleLayer, "text", { x: unit1X + wA / 2, y: barY + 16, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--alg-mint-fg)" }, `log ${fmt(safeA, 1)}`);
        ctx.shape(scaleLayer, "rect", { x: unit1X + wA, y: barY, width: Math.max(4, wB), height: 24, rx: 6, fill: "var(--alg-amber-bg)", stroke: "var(--alg-ink-amber)", "stroke-width": 1.8 });
        if (wB >= 48) ctx.shape(scaleLayer, "text", { x: unit1X + wA + wB / 2, y: barY + 16, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--alg-amber-fg)" }, `+log ${fmt(safeB, 1)}`);
      } else if (mode === "quot") {
        const wA = logA * decW;
        const wB = logB * decW;
        const xRes = toDx(result);
        ctx.shape(scaleLayer, "rect", { x: unit1X, y: barY, width: Math.max(4, wA), height: 22, rx: 6, fill: "var(--alg-mint-bg)", stroke: "var(--alg-ink-teal)", "stroke-width": 1.8 });
        if (wA >= 44) ctx.shape(scaleLayer, "text", { x: unit1X + wA / 2, y: barY + 15, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--alg-mint-fg)" }, `log ${fmt(safeA, 1)}`);
        ctx.shape(scaleLayer, "rect", { x: xRes, y: barY + 25, width: Math.max(4, wB), height: 18, rx: 6, fill: "var(--alg-rose-bg)", stroke: "var(--alg-ink-crimson)", "stroke-width": 1.8 });
        if (wB >= 50) ctx.shape(scaleLayer, "text", { x: xRes + wB / 2, y: barY + 38, "text-anchor": "middle", "font-size": 10.5, "font-weight": 900, fill: "var(--alg-rose-fg)" }, `−log ${fmt(safeB, 1)}`);
      } else {
        const wA = Math.max(4, logA * decW);
        const wTotal = Math.max(4, logRes * decW);
        const barW = Math.min(340, wTotal);
        ctx.shape(scaleLayer, "rect", { x: unit1X, y: barY, width: barW, height: 24, rx: 6, fill: "var(--alg-violet-bg)", stroke: "var(--alg-ink-violet)", "stroke-width": 1.8 });
        if (barW >= 62) ctx.shape(scaleLayer, "text", { x: unit1X + barW / 2, y: barY + 16, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--alg-violet-fg)" }, `${fmt(safeP, 1)}×log ${fmt(safeA, 1)}`);
        ctx.shape(scaleLayer, "rect", { x: unit1X, y: barY + 27, width: wA, height: 12, rx: 4, fill: "var(--alg-mint-bg)", stroke: "var(--alg-ink-teal)", "stroke-width": 1.5 });
      }

      const cStartX = mode === "prod" ? toDx(safeA) : mode === "quot" ? toDx(safeA / safeB) : unit1X;
      const cWidth = mode === "pow" ? clamp(logRes * decW + 24, decW, 352) : decW;
      ctx.shape(scaleLayer, "rect", { x: cStartX - 10, y: cBarY, width: cWidth + 20, height: 48, rx: 10, fill: "var(--alg-sky-bg)", stroke: "var(--alg-ink-blue)", "stroke-width": 2 });
      ctx.shape(scaleLayer, "text", { x: cStartX - 4, y: cBarY - 6, "font-size": 11.5, "font-weight": 900, fill: "var(--alg-ink-blue)" }, mode === "pow" ? "Power Scale" : "Sliding C-Scale");

      if (mode !== "pow") {
        for (const t of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
          const tx = cStartX + Math.log10(t) * decW;
          ctx.shape(scaleLayer, "line", { x1: tx, y1: cBarY + 32, x2: tx, y2: cBarY + 48, stroke: "var(--alg-ink-blue)", "stroke-width": t === 1 || t === 10 ? 2.5 : 1.5 });
          if (t <= 6 || t === 8 || t === 10) {
            ctx.shape(scaleLayer, "text", { x: tx, y: cBarY + 24, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-sky-fg)" }, String(t));
          }
        }
      } else {
        ctx.shape(scaleLayer, "text", { x: cStartX + 12, y: cBarY + 29, "font-size": 13, "font-weight": 900, fill: "var(--alg-sky-fg)" }, `${fmt(safeA, 2)}^${fmt(safeP, 2)} = ${fmt(result, 2)}`);
      }

      ctx.shape(scaleLayer, "rect", { x: x0 - 10, y: dBarY, width: W + 20, height: 50, rx: 10, fill: "var(--alg-panel-alt)", stroke: "var(--alg-line-strong)", "stroke-width": 2 });
      ctx.shape(scaleLayer, "text", { x: x0, y: dBarY + 42, "font-size": 11, "font-weight": 900, fill: "var(--alg-muted)" }, "Fixed D-Scale (log₁₀)");

      for (const t of [0.1, 0.2, 0.5, 1, 2, 3, 4, 5, 6, 8, 10, 20, 30, 50, 100]) {
        const tx = toDx(t);
        const major = t === 0.1 || t === 1 || t === 10 || t === 100;
        ctx.shape(scaleLayer, "line", { x1: tx, y1: dBarY, x2: tx, y2: dBarY + (major ? 18 : 12), stroke: major ? "var(--alg-ink)" : "var(--alg-line-strong)", "stroke-width": major ? 2.4 : 1.4 });
        ctx.shape(scaleLayer, "text", { x: tx, y: dBarY + 30, "text-anchor": "middle", "font-size": major ? 12 : 10.5, "font-weight": major ? 900 : 700, fill: "var(--alg-ink)" }, String(t));
      }

      ctx.shape(scaleLayer, "line", { x1: x0, y1: 332, x2: x0 + W, y2: 332, stroke: "var(--alg-line)", "stroke-width": 3, "stroke-linecap": "round" });

      const rawResX = toRawDx(result);
      const resX = clamp(rawResX, x0, x0 + W);

      if (offScale) {
        ctx.shape(scaleLayer, "line", { x1: 548, y1: dBarY + 24, x2: 594, y2: dBarY + 24, stroke: "var(--alg-ink-amber)", "stroke-width": 3, "stroke-dasharray": "5 4" });
        ctx.shape(scaleLayer, "rect", { x: 432, y: 98, width: 158, height: 24, rx: 8, fill: "var(--alg-amber-bg)", stroke: "var(--alg-ink-amber)", "stroke-width": 1.6 });
        ctx.shape(scaleLayer, "text", { x: 511, y: 114, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--alg-amber-fg)" }, `> 100 (${fmt(result, 2)}) →`);
      } else {
        ctx.shape(scaleLayer, "line", { x1: resX, y1: 122, x2: resX, y2: 332, stroke: "var(--alg-ink-amber)", "stroke-width": 2.8 });
        ctx.shape(scaleLayer, "rect", { x: clamp(resX - 44, 48, 504), y: 98, width: 88, height: 24, rx: 8, fill: "var(--alg-amber-bg)", stroke: "var(--alg-ink-amber)", "stroke-width": 1.6 });
        ctx.shape(scaleLayer, "text", { x: clamp(resX, 92, 548), y: 114, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--alg-amber-fg)" }, `= ${fmt(result, 2)}`);
      }

      H.moveHandle(aHandle, toDx(safeA), 144);
      H.moveHandle(bHandle, clamp(resX, 60, 580), 332);
      const bLbl = bHandle.querySelector("text");
      if (bLbl) bLbl.textContent = mode === "pow" ? "p" : "b";

      const eqStr = mode === "prod" ? `log(${fmt(safeA, 2)}) + log(${fmt(safeB, 2)}) = log(${fmt(result, 2)})` : mode === "quot" ? `log(${fmt(safeA, 2)}) − log(${fmt(safeB, 2)}) = log(${fmt(result, 2)})` : `${fmt(safeP, 2)}·log(${fmt(safeA, 2)}) = log(${fmt(result, 2)})`;

      ctx.status(mode === "prod" ? `Align C=1 over ${fmt(safeA, 2)}: reading under ${fmt(safeB, 2)} lands on ${fmt(result, 2)}!` : mode === "quot" ? `Align C=${fmt(safeB, 2)} over ${fmt(safeA, 2)}: reading under C=1 gives ${fmt(result, 2)}!` : `Scaling log₁₀(${fmt(safeA, 2)}) by ${fmt(safeP, 2)} reaches ${fmt(result, 2)}!`);
      H.addReadout(ctx, [
        ["Slide Rule Law", eqStr],
        ["Log Sum", `${fmt(logA, 3)} ${mode === "quot" ? "−" : mode === "prod" ? "+" : "×"} ${fmt(mode === "pow" ? safeP : logB, 3)} = ${fmt(logRes, 3)}`, "var(--alg-ink-blue)"],
        ["Answer", mode === "prod" ? `${fmt(safeA, 2)} × ${fmt(safeB, 2)} = ${fmt(result, 2)}` : mode === "quot" ? `${fmt(safeA, 2)} ÷ ${fmt(safeB, 2)} = ${fmt(result, 2)}` : `${fmt(safeA, 2)}^${fmt(safeP, 2)} = ${fmt(result, 2)}`, "var(--alg-ink-amber)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup([{ value: "prod", label: "a × b" }, { value: "quot", label: "a ÷ b" }, { value: "pow", label: "aᵖ" }], mode, (v) => { mode = v; ctx.sfx.chime(); render(); }),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("2 × 3 = 6", () => { mode = "prod"; a = 2; b = 3; ctx.sfx.pop(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("8 ÷ 2 = 4", () => { mode = "quot"; a = 8; b = 2; ctx.sfx.pop(); render(); }, { className: "alg-btn-sky" }),
      ctx.btn("3² = 9", () => { mode = "pow"; a = 3; p = 2; ctx.sfx.pop(); render(); }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 4. HS: Quadratic Discriminant & Roots (existing)
  function mountQuadraticDiscriminant(ctx) {
    const H = helpers();
    const svg = ctx.svg("Quadratic parabola and discriminant splitting into real or complex roots", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 1.0;
    let h = 0.5;
    let k = -2.25;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 213;
    const oy = 200;
    const sc = 34;
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];

    const vHandle = ctx.handle(handleLayer, ...toPx(h, k), {
      color: "var(--alg-ink-teal)",
      r: 13,
      hitR: 24,
      label: "V",
      pulse: true,
      attrs: { "aria-label": "Drag parabola vertex (h, k)" },
      onDrag: {
        onMove: (px, py) => {
          const nh = clamp(Math.round(((px - ox) / sc) * 4) / 4, -2.5, 2.5);
          let nk = clamp(Math.round(((oy - py) / sc) * 4) / 4, -4.0, 4.0);
          if (Math.abs(nk) <= 0.16) nk = 0;
          if (nh !== h || nk !== k) {
            h = nh;
            k = nk;
            if (k === 0) ctx.sfx.win();
            else ctx.sfx.tone(240 + (4 - k) * 28, 0.05);
            render();
          }
        },
      },
    });

    const aHandle = ctx.handle(handleLayer, ...toPx(h + 1, k + a), {
      color: "var(--alg-ink-amber)",
      r: 12,
      hitR: 24,
      label: "a",
      attrs: { "aria-label": "Drag curvature handle a" },
      onDrag: {
        onMove: (_px, py) => {
          const yAt = (oy - py) / sc;
          let nextA = Math.round((yAt - k) * 4) / 4;
          if (Math.abs(nextA) < 0.25) nextA = nextA >= 0 ? 0.25 : -0.25;
          nextA = clamp(nextA, -2.0, 2.0);
          if (nextA !== a) { a = nextA; ctx.sfx.tone(300 + a * 60, 0.05); render(); }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      if (Math.abs(a) < 0.25) a = a >= 0 ? 0.25 : -0.25;

      const b = -2 * a * h;
      const c = a * h * h + k;
      const disc = b * b - 4 * a * c;

      ctx.shape(plotLayer, "rect", { x: 34, y: 36, width: 358, height: 328, rx: 18, fill: "var(--alg-panel)", stroke: "var(--alg-line)", "stroke-width": 1.8 });
      for (let g = -4; g <= 4; g++) {
        const [gx] = toPx(g, 0);
        const [, gy] = toPx(0, g);
        ctx.shape(plotLayer, "line", { x1: gx, y1: 46, x2: gx, y2: 354, stroke: g === 0 ? "var(--alg-line-strong)" : "var(--alg-line)", "stroke-width": g === 0 ? 1.8 : 1 });
        ctx.shape(plotLayer, "line", { x1: 44, y1: gy, x2: 382, y2: gy, stroke: g === 0 ? "var(--alg-ink)" : "var(--alg-line)", "stroke-width": g === 0 ? 2 : 1 });
      }

      const pts = [];
      for (let xx = -4.6; xx <= 4.6; xx += 0.08) {
        const yy = a * (xx - h) * (xx - h) + k;
        if (yy >= -4.5 && yy <= 4.5) pts.push(toPx(xx, yy));
      }
      if (pts.length >= 2) ctx.shape(plotLayer, "path", { d: H.pathFromPoints(pts), fill: "none", stroke: "var(--alg-ink-teal)", "stroke-width": 4, "stroke-linecap": "round" });

      let rootDesc = "";
      let re1 = h;
      let re2 = h;
      let im = 0;

      if (disc > 1e-4) {
        const sq = Math.sqrt(disc) / (2 * Math.abs(a));
        re1 = h - sq;
        re2 = h + sq;
        rootDesc = `x = ${fmt(re1, 2)}, ${fmt(re2, 2)}`;
        for (const rx of [re1, re2]) {
          if (rx >= -4.6 && rx <= 4.6) {
            const [rpx, rpy] = toPx(rx, 0);
            ctx.shape(plotLayer, "circle", { cx: rpx, cy: rpy, r: 7.5, fill: "var(--alg-ink-green)", stroke: "var(--alg-panel)", "stroke-width": 2 });
          }
        }
      } else if (Math.abs(disc) <= 1e-4) {
        rootDesc = `Double x = ${fmt(h, 2)}`;
        const [rpx, rpy] = toPx(h, 0);
        ctx.shape(plotLayer, "circle", { cx: rpx, cy: rpy, r: 8.5, fill: "var(--alg-ink-amber)", stroke: "var(--alg-panel)", "stroke-width": 2 });
      } else {
        im = Math.sqrt(Math.abs(disc)) / (2 * Math.abs(a));
        rootDesc = `${fmt(h, 2)} ± ${fmt(im, 2)}i`;
      }

      const cx0 = 506;
      const cy0 = 236;
      const cSc = 22;
      ctx.shape(plotLayer, "rect", { x: 406, y: 36, width: 200, height: 328, rx: 18, fill: "var(--alg-panel)", stroke: "var(--alg-line)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "rect", { x: 418, y: 48, width: 176, height: 64, rx: 12, fill: disc > 1e-4 ? "var(--alg-mint-bg)" : Math.abs(disc) <= 1e-4 ? "var(--alg-amber-bg)" : "var(--alg-violet-bg)" });
      ctx.shape(plotLayer, "text", { x: 506, y: 74, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: disc > 1e-4 ? "var(--alg-mint-fg)" : Math.abs(disc) <= 1e-4 ? "var(--alg-amber-fg)" : "var(--alg-violet-fg)" }, `Δ = ${fmt(disc, 2)}`);
      ctx.shape(plotLayer, "text", { x: 506, y: 98, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: disc > 1e-4 ? "var(--alg-mint-fg)" : Math.abs(disc) <= 1e-4 ? "var(--alg-amber-fg)" : "var(--alg-violet-fg)" }, disc > 1e-4 ? "2 Real Roots (Δ > 0)" : Math.abs(disc) <= 1e-4 ? "1 Double Root (Δ = 0)" : "2 Complex Roots (Δ < 0)");

      ctx.shape(plotLayer, "text", { x: 506, y: 136, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-muted)" }, "Root Map in ℂ (Re vs Im)");
      ctx.shape(plotLayer, "line", { x1: 422, y1: cy0, x2: 590, y2: cy0, stroke: "var(--alg-line-strong)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: cx0, y1: 146, x2: cx0, y2: 326, stroke: "var(--alg-line-strong)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "text", { x: 586, y: cy0 - 6, "text-anchor": "end", "font-size": 10.5, "font-weight": 700, fill: "var(--alg-muted)" }, "Re");
      ctx.shape(plotLayer, "text", { x: cx0 + 6, y: 156, "font-size": 10.5, "font-weight": 700, fill: "var(--alg-muted)" }, "Im");

      if (disc >= -1e-4) {
        ctx.shape(plotLayer, "circle", { cx: clamp(cx0 + re1 * cSc, 428, 584), cy: cy0, r: 7, fill: Math.abs(disc) <= 1e-4 ? "var(--alg-ink-amber)" : "var(--alg-ink-green)" });
        ctx.shape(plotLayer, "circle", { cx: clamp(cx0 + re2 * cSc, 428, 584), cy: cy0, r: 7, fill: Math.abs(disc) <= 1e-4 ? "var(--alg-ink-amber)" : "var(--alg-ink-green)" });
      } else {
        const px = clamp(cx0 + h * cSc, 430, 582);
        const pyTop = clamp(cy0 - im * cSc, 154, cy0 - 8);
        const pyBot = clamp(cy0 + im * cSc, cy0 + 8, 318);
        ctx.shape(plotLayer, "line", { x1: px, y1: pyTop, x2: px, y2: pyBot, stroke: "var(--alg-ink-violet)", "stroke-width": 2, "stroke-dasharray": "4 4" });
        ctx.shape(plotLayer, "circle", { cx: px, cy: pyTop, r: 7, fill: "var(--alg-ink-violet)" });
        ctx.shape(plotLayer, "circle", { cx: px, cy: pyBot, r: 7, fill: "var(--alg-ink-violet)" });
      }
      ctx.shape(plotLayer, "text", { x: 506, y: 348, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--alg-ink)" }, rootDesc);

      H.moveHandle(vHandle, ...toPx(h, clamp(k, -4.0, 4.0)));
      H.moveHandle(aHandle, ...toPx(h + 1, clamp(k + a, -4.0, 4.0)));

      ctx.status(disc > 1e-4 ? `Δ = ${fmt(disc, 2)} > 0: parabola crosses the x-axis twice!` : Math.abs(disc) <= 1e-4 ? `✨ Δ = 0: vertex kisses the x-axis at a single double root x = ${fmt(h, 2)}!` : `Δ = ${fmt(disc, 2)} < 0: parabola lifts off — roots split into complex pair ${rootDesc}!`, Math.abs(disc) <= 1e-4 ? "good" : "");
      H.addReadout(ctx, [
        ["Equation", `${fmt(a, 2)}x² ${b >= 0 ? "+" : "−"} ${fmt(Math.abs(b), 2)}x ${c >= 0 ? "+" : "−"} ${fmt(Math.abs(c), 2)}`],
        ["Discriminant Δ", fmt(disc, 2), disc > 1e-4 ? "var(--alg-ink-green)" : Math.abs(disc) <= 1e-4 ? "var(--alg-ink-amber)" : "var(--alg-ink-violet)"],
        ["Roots", rootDesc],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("2 Real Roots", () => { a = 1.0; h = 0.5; k = -2.25; ctx.sfx.pop(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("Kiss (Δ=0)", () => { a = 1.0; h = 1.0; k = 0; ctx.sfx.win(); render(); }, { className: "alg-btn-amber" }),
      ctx.btn("Complex (Δ<0)", () => { a = 1.0; h = 0.5; k = 2.0; ctx.sfx.chime(); render(); }, { className: "alg-btn-violet" }),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("Flip Curve (a ↔ −a)", () => { a = -a; ctx.sfx.whoosh(); render(); }, { className: "alg-btn-sky" }),
    ]);

    render();
  }

  // 5. HS: Linear Programming Feasible Polygon & Profit Line
  function mountLinearProgrammingFeasible(ctx) {
    // Constraints: x >= 0, y >= 0, x + 2y <= 8, 2x + y <= 8
    // Corners: (0,0), (4,0), (8/3, 8/3), (0,4)
    G.create(ctx, {
      ariaLabel: "Linear programming feasible polygon and objective line",
      domain: [-0.5, 6],
      range: [-0.5, 6],
      params: { w1: 1, w2: 1 },
      axesOpts: { xLabel: "x", yLabel: "y" },
      handles: [
        { id: "pt", x: 2, y: 2, label: "P", color: "#d97706", pulse: true, step: 0.25, stepY: 0.25 },
      ],
      fns: [
        { color: "#0284c7", strokeWidth: 2.2, fn: (x) => 4 - 0.5 * x },
        { color: "#6d28d9", strokeWidth: 2.2, fn: (x) => 8 - 2 * x },
        {
          color: "#d97706",
          strokeWidth: 3,
          dash: "6 4",
          fn: (x, st) => {
            const p = st.handles.pt;
            const z = st.params.w1 * p.x + st.params.w2 * p.y;
            return (z - st.params.w1 * x) / st.params.w2;
          },
        },
      ],
      onDraw: ({ overlayLayer, map, state }) => {
        const corners = [
          [0, 0],
          [4, 0],
          [8 / 3, 8 / 3],
          [0, 4],
        ];
        const ptsStr = corners.map(([cx, cy]) => `${fmt(map.toSvgX(cx), 1)},${fmt(map.toSvgY(cy), 1)}`).join(" ");
        C.svgEl(ctx, overlayLayer, "polygon", { points: ptsStr, fill: "#0f6e56", opacity: 0.18, stroke: "#0f6e56", "stroke-width": 2.2 });
        for (const [cx, cy] of corners) {
          C.svgEl(ctx, overlayLayer, "circle", { cx: map.toSvgX(cx), cy: map.toSvgY(cy), r: 5.5, fill: "#0f6e56", stroke: "#fff", "stroke-width": 1.8 });
        }
      },
      onEval: (st) => {
        const p = st.handles.pt;
        const feasible = p.x >= -1e-6 && p.y >= -1e-6 && p.x + 2 * p.y <= 8 + 1e-6 && 2 * p.x + p.y <= 8 + 1e-6;
        const z = st.params.w1 * p.x + st.params.w2 * p.y;
        const corners = [[0, 0], [4, 0], [8 / 3, 8 / 3], [0, 4]];
        const bestZ = Math.max(...corners.map(([cx, cy]) => st.params.w1 * cx + st.params.w2 * cy));
        return {
          status: feasible
            ? `Inside feasible polygon! Z = ${fmt(z, 2)} (max corner = ${fmt(bestZ, 2)})`
            : `Outside constraints! Drag P back inside the green polygon.`,
          tone: feasible ? (Math.abs(z - bestZ) < 0.3 ? "good" : "") : "warn",
          readout: [
            ["Objective", `Z = ${st.params.w1}x + ${st.params.w2}y`],
            ["Current Z", fmt(z, 2), feasible ? "var(--alg-ink-teal)" : "var(--alg-ink-crimson)"],
            ["Best Corner Z", fmt(bestZ, 2), "var(--alg-ink-amber)"],
            ["Feasible?", feasible ? "Yes" : "No", feasible ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"],
          ],
        };
      },
      controls: [
        {
          type: "chips",
          options: [
            { value: "1,1", label: "Z = x + y" },
            { value: "3,1", label: "Z = 3x + y" },
            { value: "1,3", label: "Z = x + 3y" },
          ],
          get: (st) => `${st.params.w1},${st.params.w2}`,
          onChange: (v, st) => {
            const [w1, w2] = v.split(",").map(Number);
            st.params.w1 = w1;
            st.params.w2 = w2;
          },
        },
        {
          type: "button",
          label: "Snap Optimal Corner",
          opts: { className: "alg-btn-mint" },
          onClick: (st) => {
            const corners = [[4, 0], [8 / 3, 8 / 3], [0, 4]];
            let best = corners[0];
            let bestVal = -Infinity;
            for (const c of corners) {
              const v = st.params.w1 * c[0] + st.params.w2 * c[1];
              if (v > bestVal) { bestVal = v; best = c; }
            }
            st.handles.pt = { x: best[0], y: best[1] };
          },
        },
      ],
    });
  }

  // 6. HS: Exponential & Log Mirror (y = b^x vs y = log_b(x))
  function mountExponentialLogMirror(ctx) {
    G.create(ctx, {
      ariaLabel: "Exponential and logarithm mirror graphs across y = x",
      domain: [-2, 6],
      range: [-2, 6],
      params: { b: 2 },
      axesOpts: { xLabel: "x", yLabel: "y" },
      handles: [
        {
          id: "x0",
          x: 1.5,
          y: Math.pow(2, 1.5),
          label: "P",
          color: "#0f6e56",
          pulse: true,
          snapY: (x, st) => clamp(Math.pow(st.params.b, x), -1.8, 5.8),
        },
      ],
      fns: [
        { color: "#0f6e56", strokeWidth: 3.4, fn: (x, st) => Math.pow(st.params.b, x) },
        { color: "#6d28d9", strokeWidth: 3.4, fn: (x, st) => (x > 0.04 ? Math.log(x) / Math.log(st.params.b) : NaN) },
        { color: "var(--muted)", strokeWidth: 1.8, dash: "6 4", fn: (x) => x },
      ],
      onDraw: ({ overlayLayer, map, state }) => {
        const x0 = clamp(state.handles.x0.x, -1.5, Math.log(5.5) / Math.log(state.params.b));
        const y0 = Math.pow(state.params.b, x0);
        const sx1 = map.toSvgX(x0);
        const sy1 = map.toSvgY(y0);
        const sx2 = map.toSvgX(y0);
        const sy2 = map.toSvgY(x0);
        C.svgEl(ctx, overlayLayer, "line", { x1: sx1, y1: sy1, x2: sx2, y2: sy2, stroke: "#d97706", "stroke-width": 2, "stroke-dasharray": "4 4" });
        C.svgEl(ctx, overlayLayer, "circle", { cx: sx2, cy: sy2, r: 6.5, fill: "#6d28d9", stroke: "#fff", "stroke-width": 2 });
        C.callout(ctx, overlayLayer, sx2 + 34, sy2 + 16, `(${fmt(y0, 2)}, ${fmt(x0, 2)})`, { fontSize: 10.5, stroke: "#6d28d9" });
      },
      onEval: (st) => {
        const x0 = st.handles.x0.x;
        const y0 = Math.pow(st.params.b, x0);
        return {
          status: `Mirror across y = x: (${fmt(x0, 2)}, ${fmt(y0, 2)}) on bˣ flips to (${fmt(y0, 2)}, ${fmt(x0, 2)}) on log_b(x)!`,
          tone: "good",
          readout: [
            ["Base b", fmt(st.params.b, 2)],
            ["Exp Point", `(${fmt(x0, 2)}, ${fmt(y0, 2)})`, "var(--alg-ink-teal)"],
            ["Log Mirror", `(${fmt(y0, 2)}, ${fmt(x0, 2)})`, "var(--alg-ink-violet)"],
          ],
        };
      },
      controls: [
        {
          type: "chips",
          options: [
            { value: "1.5", label: "b = 1.5" },
            { value: "2", label: "b = 2" },
            { value: "2.71828", label: "b = e" },
            { value: "3", label: "b = 3" },
          ],
          get: (st) => String(st.params.b),
          onChange: (v, st) => { st.params.b = Number(v); },
        },
      ],
    });
  }

  // 7. HS: Rational Functions, Asymptotes & Removable Holes
  function mountRationalAsymptotesHoles(ctx) {
    G.create(ctx, {
      ariaLabel: "Rational function with vertical asymptotes and removable hole",
      domain: [-5, 5],
      range: [-5, 5],
      axesOpts: { xLabel: "x", yLabel: "y" },
      handles: [
        { id: "z", x: 0, y: 0.85, label: "z", color: "#d97706", pulse: true, lockY: true, step: 0.5 },
        { id: "p1", x: -2, y: -1.05, label: "p₁", color: "#dc5434", lockY: true, step: 0.5 },
        { id: "p2", x: 2, y: -1.05, label: "p₂", color: "#6d28d9", lockY: true, step: 0.5 },
      ],
      fns: [
        {
          color: "#0f6e56",
          strokeWidth: 3.2,
          detectAsymptotes: true,
          fn: (x, st) => {
            const z = st.handles.z.x;
            const p1 = st.handles.p1.x;
            const p2 = st.handles.p2.x;
            const d1 = x - p1;
            const d2 = x - p2;
            const denom = d1 * d2;
            if (Math.abs(denom) < 0.04) return NaN;
            return (2 * (x - z)) / denom;
          },
        },
      ],
      onDraw: ({ overlayLayer, map, state }) => {
        const z = state.handles.z.x;
        const p1 = state.handles.p1.x;
        const p2 = state.handles.p2.x;
        const y0 = map.toSvgY(0);
        // Dashed drops from offset handles to x-axis markers so handles never overlap x-axis ticks
        for (const [hx, hy, col] of [[z, 0.85, "#d97706"], [p1, -1.05, "#dc5434"], [p2, -1.05, "#6d28d9"]]) {
          const sx = map.toSvgX(hx);
          C.svgEl(ctx, overlayLayer, "line", { x1: sx, y1: map.toSvgY(hy), x2: sx, y2: y0, stroke: col, "stroke-width": 1.6, "stroke-dasharray": "3 3" });
          C.svgEl(ctx, overlayLayer, "circle", { cx: sx, cy: y0, r: 4, fill: col });
        }
        const hole1 = Math.abs(z - p1) < 0.2;
        const hole2 = Math.abs(z - p2) < 0.2;
        if (hole1 && Math.abs(p1 - p2) > 0.2) {
          const hy = 2 / (p1 - p2);
          C.svgEl(ctx, overlayLayer, "circle", { cx: map.toSvgX(p1), cy: map.toSvgY(clamp(hy, -4.8, 4.8)), r: 6.5, fill: "var(--surface-lowest)", stroke: "#d97706", "stroke-width": 3 });
        }
        if (hole2 && Math.abs(p1 - p2) > 0.2) {
          const hy = 2 / (p2 - p1);
          C.svgEl(ctx, overlayLayer, "circle", { cx: map.toSvgX(p2), cy: map.toSvgY(clamp(hy, -4.8, 4.8)), r: 6.5, fill: "var(--surface-lowest)", stroke: "#d97706", "stroke-width": 3 });
        }
      },
      onEval: (st) => {
        const z = st.handles.z.x;
        const p1 = st.handles.p1.x;
        const p2 = st.handles.p2.x;
        const hole = Math.abs(z - p1) < 0.2 || Math.abs(z - p2) < 0.2;
        return {
          status: hole
            ? `✨ Zero z cancelled a pole! The asymptote vanished into a removable hole at x = ${fmt(z, 1)}!`
            : `Vertical poles at x = ${fmt(p1, 1)} and x = ${fmt(p2, 1)} · Zero at x = ${fmt(z, 1)}`,
          tone: hole ? "good" : "",
          readout: [
            ["Numerator Zero", `x = ${fmt(z, 1)}`, "var(--alg-ink-amber)"],
            ["Denominator Poles", `${fmt(p1, 1)}, ${fmt(p2, 1)}`, "var(--alg-ink-crimson)"],
            ["Cancellation", hole ? "Removable Hole!" : "2 Vertical Asymptotes", hole ? "var(--alg-ink-green)" : "var(--alg-ink-blue)"],
          ],
        };
      },
      controls: [
        {
          type: "button",
          label: "Cancel Pole (Hole!)",
          opts: { className: "alg-btn-amber" },
          onClick: (st) => { st.handles.z.x = st.handles.p1.x; },
        },
        {
          type: "button",
          label: "Separate Poles",
          opts: { className: "alg-btn-sky" },
          onClick: (st) => { st.handles.z.x = 0; st.handles.p1.x = -2; st.handles.p2.x = 2; },
        },
      ],
    });
  }

  // 8. HS: Conic Sections Algebra (Ellipse & Hyperbola)
  function mountConicSectionsAlgebra(ctx) {
    const H = helpers();
    const svg = ctx.svg("Conic sections ellipse and hyperbola interactive graph", "0 0 640 400");
    ctx.stage.append(svg);

    let kind = "ellipse"; // ellipse | hyperbola
    let a = 3.0;
    let b = 2.0;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 320;
    const oy = 200;
    const sc = 44; // [-6..6] x [-4..4]
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];

    const aHandle = ctx.handle(handleLayer, ...toPx(a, 0), {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag horizontal semi-axis a" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(Math.abs(px - ox) / sc * 4) / 4, 1.0, 5.0);
          if (next !== a) { a = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    const bHandle = ctx.handle(handleLayer, ...toPx(0, b), {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "b",
      attrs: { "aria-label": "Drag vertical semi-axis b" },
      onDrag: {
        onMove: (_px, py) => {
          const next = clamp(Math.round(Math.abs(oy - py) / sc * 4) / 4, 0.75, 3.5);
          if (next !== b) { b = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 30, y: 24, width: 580, height: 352, rx: 20, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(plotLayer, "line", { x1: 44, y1: oy, x2: 596, y2: oy, stroke: "var(--alg-line-strong)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: ox, y1: 36, x2: ox, y2: 364, stroke: "var(--alg-line-strong)", "stroke-width": 1.6 });

      if (kind === "ellipse") {
        ctx.shape(plotLayer, "ellipse", { cx: ox, cy: oy, rx: a * sc, ry: b * sc, fill: "var(--alg-mint-bg)", opacity: 0.35, stroke: "#0f6e56", "stroke-width": 3.5 });
        const major = Math.max(a, b);
        const minor = Math.min(a, b);
        const c = Math.sqrt(Math.max(0, major * major - minor * minor));
        const e = C.safeDiv(c, major, 0);
        const f1 = a >= b ? toPx(-c, 0) : toPx(0, -c);
        const f2 = a >= b ? toPx(c, 0) : toPx(0, c);
        ctx.shape(plotLayer, "circle", { cx: f1[0], cy: f1[1], r: 6, fill: "#dc5434" });
        ctx.shape(plotLayer, "circle", { cx: f2[0], cy: f2[1], r: 6, fill: "#dc5434" });

        ctx.status(`Ellipse: e = ${fmt(e, 2)} (${e < 0.05 ? "Circle!" : "Foci inside"})`);
        H.addReadout(ctx, [
          ["Equation", `x²/${fmt(a * a, 2)} + y²/${fmt(b * b, 2)} = 1`],
          ["Eccentricity e", fmt(e, 3), "var(--alg-ink-teal)"],
          ["Foci ±c", `±${fmt(c, 2)}`, "var(--alg-ink-crimson)"],
        ]);
      } else {
        // Hyperbola asymptotes y = ±(b/a)x
        const slope = b / a;
        ctx.shape(plotLayer, "line", { x1: ox - 5.8 * sc, y1: oy + 5.8 * slope * sc, x2: ox + 5.8 * sc, y2: oy - 5.8 * slope * sc, stroke: "var(--alg-muted)", "stroke-dasharray": "5 4", "stroke-width": 1.6 });
        ctx.shape(plotLayer, "line", { x1: ox - 5.8 * sc, y1: oy - 5.8 * slope * sc, x2: ox + 5.8 * sc, y2: oy + 5.8 * slope * sc, stroke: "var(--alg-muted)", "stroke-dasharray": "5 4", "stroke-width": 1.6 });

        for (const sgn of [-1, 1]) {
          const pts = [];
          for (let t = -1.6; t <= 1.6; t += 0.06) {
            const x = sgn * a * Math.cosh(t);
            const y = b * Math.sinh(t);
            if (Math.abs(x) <= 5.8 && Math.abs(y) <= 3.7) pts.push(toPx(x, y));
          }
          if (pts.length >= 2) ctx.shape(plotLayer, "path", { d: H.pathFromPoints(pts), fill: "none", stroke: "#6d28d9", "stroke-width": 3.5 });
        }

        const c = Math.sqrt(a * a + b * b);
        const e = C.safeDiv(c, a, 1);
        for (const sgn of [-1, 1]) {
          const [fx, fy] = toPx(clamp(sgn * c, -5.8, 5.8), 0);
          ctx.shape(plotLayer, "circle", { cx: fx, cy: fy, r: 6, fill: "#dc5434" });
        }

        ctx.status(`Hyperbola: e = ${fmt(e, 2)} > 1 · asymptotes y = ±(${fmt(slope, 2)})x`);
        H.addReadout(ctx, [
          ["Equation", `x²/${fmt(a * a, 2)} − y²/${fmt(b * b, 2)} = 1`],
          ["Eccentricity e", fmt(e, 3), "var(--alg-ink-violet)"],
          ["Asymptotes", `y = ±${fmt(slope, 2)}x`, "var(--alg-ink-blue)"],
        ]);
      }

      H.moveHandle(aHandle, ...toPx(a, 0));
      H.moveHandle(bHandle, ...toPx(0, b));
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "ellipse", label: "Ellipse (+)" },
          { value: "hyperbola", label: "Hyperbola (−)" },
        ],
        kind,
        (v) => { kind = v; ctx.sfx.whoosh(); render(); },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("Circle (a = b = 2.5)", () => { kind = "ellipse"; a = 2.5; b = 2.5; ctx.sfx.chime(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("Rectangular Hyperbola", () => { kind = "hyperbola"; a = 2; b = 2; ctx.sfx.chime(); render(); }, { className: "alg-btn-violet" }),
    ]);

    render();
  }

  // 9. HS: Geometric Series & Partial Sums
  function mountGeometricSeriesPartialSums(ctx) {
    const H = helpers();
    const svg = ctx.svg("Geometric series partial sum bars", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 0.5;
    let terms = 8;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 96;
    const trackW = 448; // r in [-0.9, 1.1]
    const toRx = (val) => trackX0 + ((val + 0.9) / 2.0) * trackW;

    const rHandle = ctx.handle(handleLayer, toRx(r), 336, {
      color: "#d97706",
      r: 13,
      hitR: 25,
      label: "r",
      pulse: true,
      attrs: { "aria-label": "Drag common ratio r" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((((px - trackX0) / trackW) * 2.0 - 0.9) * 20) / 20, -0.9, 1.1);
          if (next !== r) { r = next; ctx.sfx.tone(240 + (r + 0.9) * 140, 0.05); render(); }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      ctx.shape(sceneLayer, "rect", { x: 26, y: 24, width: 588, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      const baseY = 236;
      const unitPx = 68;
      let sum = 0;
      const barW = Math.floor(480 / terms) - 6;

      ctx.shape(sceneLayer, "line", { x1: 66, y1: baseY, x2: 574, y2: baseY, stroke: "var(--alg-ink)", "stroke-width": 2 });

      for (let k = 0; k < terms; k++) {
        const termVal = Math.pow(r, k);
        sum += termVal;
        const h = clamp(Math.abs(termVal) * unitPx, 2, 170);
        const bx = 76 + k * (barW + 6);
        const by = termVal >= 0 ? baseY - h : baseY;
        ctx.shape(sceneLayer, "rect", {
          x: bx,
          y: by,
          width: barW,
          height: h,
          rx: 6,
          fill: termVal >= 0 ? "#0f6e56" : "#6d28d9",
          opacity: 0.85,
        });
        ctx.shape(sceneLayer, "text", { x: bx + barW / 2, y: baseY + 18, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "var(--alg-muted)" }, `r^${k}`);
      }

      const converges = Math.abs(r) < 1;
      const infLimit = converges ? 1 / (1 - r) : NaN;
      if (converges && infLimit <= 2.6) {
        const limY = baseY - infLimit * (unitPx / 2);
        C.callout(ctx, sceneLayer, 320, 56, `Converges! S_∞ = 1 / (1 − ${fmt(r, 2)}) = ${fmt(infLimit, 3)}`, {
          bg: "var(--alg-mint-bg)",
          color: "var(--alg-mint-fg)",
          stroke: "#0f6e56",
          fontSize: 13.5,
        });
      } else {
        C.callout(ctx, sceneLayer, 320, 56, converges ? `Converges to 1/(1−r) = ${fmt(infLimit, 2)}` : `|r| ≥ 1 → Series diverges (terms never shrink to 0)!`, {
          bg: converges ? "var(--alg-mint-bg)" : "var(--alg-rose-bg)",
          color: converges ? "var(--alg-mint-fg)" : "var(--alg-rose-fg)",
          stroke: converges ? "#0f6e56" : "#dc5434",
          fontSize: 13,
        });
      }

      ctx.shape(sceneLayer, "line", { x1: trackX0, y1: 336, x2: trackX0 + trackW, y2: 336, stroke: "var(--alg-line-strong)", "stroke-width": 4 });
      for (const tick of [-0.5, 0, 0.5, 1.0]) {
        ctx.shape(sceneLayer, "text", { x: toRx(tick), y: 364, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--alg-muted)" }, fmt(tick, 1));
      }
      H.moveHandle(rHandle, toRx(r), 336);

      ctx.status(converges ? `|r| = ${fmt(Math.abs(r), 2)} < 1: partial sum S_${terms} = ${fmt(sum, 3)} approaches ${fmt(infLimit, 3)}` : `|r| = ${fmt(Math.abs(r), 2)} ≥ 1: series diverges!`);
      H.addReadout(ctx, [
        ["Ratio r", fmt(r, 2), converges ? "var(--alg-ink-teal)" : "var(--alg-ink-crimson)"],
        [`Partial Sum S_${terms}`, fmt(sum, 3)],
        ["Infinite Limit", converges ? fmt(infLimit, 3) : "Diverges", converges ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Halves (r = 0.5)", () => { r = 0.5; ctx.sfx.chime(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("Alternating (−0.5)", () => { r = -0.5; ctx.sfx.chime(); render(); }, { className: "alg-btn-violet" }),
      ctx.btn("Diverge (r = 1.1)", () => { r = 1.1; ctx.sfx.boing(); render(); }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "systems-intersection",
      tier: "hs",
      icon: "🎯",
      title: "2×2 Systems Intersection",
      prompt: "Drag L₁ and L₂ until they meet — watch the elimination matrix track their crossing!",
      speech: {
        en: "Where two lines cross, both equations become true at the exact same point!",
        fr: "Là où les deux droites se croisent, les deux équations sont vraies ensemble !",
        zh: "两条直线相交的那一点，同时满足两个线性方程！",
        yue: "兩條直線相交嗰一點，同時滿足兩條方程！",
      },
      biggerIdea: {
        summary: "Solving a 2×2 linear system means finding the point (x, y) on both lines simultaneously. When slopes match, the determinant Δ = 0 and parallel lines never meet.",
        formula: "Δ = a₁b₂ − a₂b₁ ≠ 0  ⇒  unique intersection (x*, y*)",
        note: "Try ‖ Make Parallel to watch Δ hit 0.00.",
      },
      mount: (ctx) => mountSystemsIntersection(helpers().wrapCtx(ctx)),
    },
    {
      id: "completing-square",
      tier: "hs",
      icon: "🧩",
      title: "Completing the Square",
      prompt: "Drag b to split the wings and snap the missing corner tile to find the vertex!",
      speech: {
        en: "Split the middle rectangle in two, add the missing corner square, and spot the parabola's vertex!",
        fr: "Partage le rectangle en deux ailes et ajoute le petit carré manquant pour trouver le sommet !",
        zh: "把中间矩形对半拆开，补上缺少的小正方形，直接读出抛物线顶点！",
        yue: "將中間長方形分開兩邊，補返缺少嘅小正方形，直接睇出拋物線頂點！",
      },
      biggerIdea: {
        summary: "Algebraic completing the square is literally geometry: splitting bx into two (b/2)x strips leaves a missing (b/2)² corner that turns x² + bx into a perfect square.",
        formula: "x² + bx + c = (x + b/2)² + (c − b²/4)",
        note: "Watch the red vertex V(h, k) track the lowest point of the parabola.",
      },
      mount: (ctx) => mountCompletingSquare(helpers().wrapCtx(ctx)),
    },
    {
      id: "log-slide-rule",
      tier: "hs",
      icon: "📏",
      title: "Log Laws & Slide-Rule Adder",
      prompt: "Slide the top ruler to multiply and divide just by adding and subtracting ruler lengths!",
      speech: {
        en: "Slide the logarithmic C-scale over 2, read under 3, and watch addition turn into multiplication!",
        fr: "Fais glisser la règle logarithmique pour multiplier rien qu'en additionnant des longueurs !",
        zh: "滑动对数计算尺，把长度相加变成乘法，把长度相减变成除法！",
        yue: "滑動對數計算尺，將長度相加變做乘法，長度相減變做除法！",
      },
      biggerIdea: {
        summary: "Logarithms turn multiplication into plain addition. On a slide rule, spacing numbers by log₁₀(x) lets two sliding rulers multiply and divide with zero buttons—just lengths!",
        formula: "log₁₀(ab) = log₁₀(a) + log₁₀(b),   log₁₀(a/b) = log₁₀(a) − log₁₀(b),   log₁₀(aᵖ) = p·log₁₀(a)",
        note: "Notice 1 sits at log₁₀(1) = 0, and every tenfold jump (1 → 10 → 100) has the exact same width!",
      },
      mount: (ctx) => mountLogSlideRule(helpers().wrapCtx(ctx)),
    },
    {
      id: "quadratic-discriminant-roots",
      tier: "hs",
      icon: "🎯",
      title: "Quadratic Discriminant & Roots",
      prompt: "Lift or lower the parabola vertex V and watch two real roots kiss and leap into the complex plane!",
      speech: {
        en: "Lift the parabola above the axis and watch its two roots bounce into a mirror pair of complex numbers!",
        fr: "Soulève la parabole au-dessus de l'axe et observe les racines devenir des nombres complexes conjugués !",
        zh: "上下拖动抛物线顶点，看两个实根碰在一起，再跃入复平面变成共轭复根！",
        yue: "上下拖動拋物線頂點，睇住兩個實根撞埋一齊，再跳入複平面變做共軛複根！",
      },
      biggerIdea: {
        summary: "The discriminant Δ = b² − 4ac tells a parabola's story at a glance: positive Δ cuts the x-axis twice, zero Δ kisses it once, and negative Δ lifts the curve clear off the ground into imaginary roots.",
        formula: "x = (−b ± √Δ) / (2a),   Δ = b² − 4ac = −4ak",
        note: "When Δ < 0, the Argand inset shows h ± i√(|Δ|)/(2|a|) lifting symmetrically off the real line.",
      },
      mount: (ctx) => mountQuadraticDiscriminant(helpers().wrapCtx(ctx)),
    },
    {
      id: "linear-programming-feasible",
      tier: "hs",
      icon: "🔷",
      title: "Linear Inequalities & Polygons",
      prompt: "Drag point P inside the green feasible polygon to maximize Z = w₁x + w₂y at a corner!",
      speech: {
        en: "Sweep the objective line across the feasible polygon and watch the biggest score land on a corner!",
        fr: "Déplace le point dans le polygone admissible pour maximiser l'objectif sur un sommet !",
        zh: "在绿色可行域多边形内拖动点 P，看线性目标函数的最大值总落在顶点上！",
        yue: "喺綠色可行域多邊形入面拉動點 P，睇住目標函數最大值永遠落喺頂點！",
      },
      biggerIdea: {
        summary: "Each linear inequality slices the plane in half; together they fence in a convex polygon. A linear objective always reaches its peak at a vertex corner.",
        formula: "max Z = c₁x + c₂y   subject to   A·x ≤ b,  x ≥ 0",
        note: "Change the weights Z = 3x + y vs x + 3y to watch the winning corner jump.",
      },
      mount: (ctx) => mountLinearProgrammingFeasible(helpers().wrapCtx(ctx)),
    },
    {
      id: "exponential-log-mirror",
      tier: "hs",
      icon: "🔁",
      title: "Exponential & Log Mirror",
      prompt: "Drag point P along y = bˣ and watch its reflection across y = x trace y = log_b(x)!",
      speech: {
        en: "Exponentials and logarithms are mirror twins across the diagonal line y equals x!",
        fr: "L'exponentielle et le logarithme sont symétriques par rapport à la droite y = x !",
        zh: "指数函数与对数函数关于直线 y = x 对称互反，横纵坐标正好对调！",
        yue: "指數函數同對數函數關於直線 y = x 對稱互反，x 同 y 坐標啱啱調轉！",
      },
      biggerIdea: {
        summary: "Because log_b(bˣ) = x, swapping x and y coordinates turns any point (x, bˣ) into (bˣ, x) on the logarithm curve.",
        formula: "y = bˣ  ⇔  x = log_b(y)   (reflection across y = x)",
        note: "Switch base b between 1.5, 2, e, and 3.",
      },
      mount: (ctx) => mountExponentialLogMirror(helpers().wrapCtx(ctx)),
    },
    {
      id: "rational-asymptotes-holes",
      tier: "hs",
      icon: "🕳️",
      title: "Rational Asymptotes & Holes",
      prompt: "Drag zero z onto pole p₁ or p₂ to watch an infinite asymptote collapse into a removable hole!",
      speech: {
        en: "Slide a numerator zero right onto a denominator pole and watch the vertical wall vanish into a tiny hole!",
        fr: "Fais glisser un zéro sur un pôle pour voir l'asymptote disparaître en un trou ponctuel !",
        zh: "把分子的零点拖到分母的极点上，看无穷大渐近线消去成一个可去空洞！",
        yue: "將分子嘅零點拉去分母嘅極點上面，睇住無窮漸近線消去變做一個空洞！",
      },
      biggerIdea: {
        summary: "When (x − p) sits only in the denominator, dividing by tiny numbers blasts y to ±∞ (an asymptote). When (x − p) cancels with a matching factor on top, only a single missing point remains.",
        formula: "f(x) = 2(x − z) / ((x − p₁)(x − p₂))",
        note: "Watch the hollow amber circle mark the removable hole when z = p₁.",
      },
      mount: (ctx) => mountRationalAsymptotesHoles(helpers().wrapCtx(ctx)),
    },
    {
      id: "conic-sections-algebra",
      tier: "hs",
      icon: "🪐",
      title: "Conic Equations Explorer",
      prompt: "Drag semi-axes a and b and switch + to − to morph an ellipse into a hyperbola!",
      speech: {
        en: "Flip a single plus sign into a minus sign and watch an ellipse split open into a hyperbola!",
        fr: "Change un simple signe plus en moins pour transformer une ellipse en hyperbole !",
        zh: "把方程里的加号换成减号，看封闭的椭圆瞬间打开成双曲线！",
        yue: "將方程入面個加號換成減號，睇住封閉嘅橢圓即刻打開變做雙曲線！",
      },
      biggerIdea: {
        summary: "Changing x²/a² + y²/b² = 1 to x²/a² − y²/b² = 1 reverses the sign on y², pushing eccentricity e past 1 and replacing a bounded orbit with two hyperbolic branches.",
        formula: "Ellipse: x²/a² + y²/b² = 1 (e < 1)   vs   Hyperbola: x²/a² − y²/b² = 1 (e > 1)",
        note: "Make a = b in Ellipse mode to obtain a circle with eccentricity e = 0.",
      },
      mount: (ctx) => mountConicSectionsAlgebra(helpers().wrapCtx(ctx)),
    },
    {
      id: "geometric-series-partial-sums",
      tier: "hs",
      icon: "📶",
      title: "Geometric Series & Sums",
      prompt: "Drag ratio r below and above 1 to watch finite partial sums converge to a/(1 − r) or explode!",
      speech: {
        en: "When the ratio r stays smaller than one, infinitely many shrinking bars add up to a clean finite number!",
        fr: "Tant que |r| reste inférieur à 1, la somme infinie des termes converge vers 1 / (1 − r) !",
        zh: "只要公比绝对值 |r| 小于 1，无穷多项几何级数就会收敛到有限和 1/(1−r)！",
        yue: "只要公比絕對值 |r| 細過 1，無窮多項幾何級數就會收斂到有限數值 1/(1−r)！",
      },
      biggerIdea: {
        summary: "Multiplying S_n = 1 + r + … + rⁿ⁻¹ by r and subtracting cancels every middle term, leaving S_n = (1 − rⁿ)/(1 − r). When |r| < 1, rⁿ → 0!",
        formula: "Σ_{k=0}^∞ a·rᵏ = a / (1 − r)   whenever   |r| < 1",
        note: "Test alternating signs with r = −0.5 vs divergence at r = 1.1.",
      },
      mount: (ctx) => mountGeometricSeriesPartialSums(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("algebra", "u3-hs-quadratics-systems", chapters);
})();
