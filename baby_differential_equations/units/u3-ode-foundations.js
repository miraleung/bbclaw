/* Unit 3 (High School): Separable, Integrating Factors, Picard, 2nd Order & SIR — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const D = window.DiffEqLab;
  const { clamp, fmt, wrapCtx, setStatus, moveHandle, addReadout, ctrlRow, buildClippedPath, drawPlotAxes, rk4Step } = D;

  // 1. HS (Preserved): Euler Step Size Δt
  function mountEulerStepAccuracy(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Comparison of jagged Euler tangent steps against exact exponential curve", "0 0 640 400");
    ctx.stage.append(svg);

    let dt = 0.5;
    let k = 0.6;
    let y0 = 1.0;

    const plot = { x0: 66, y0: 32, w: 536, h: 312 };
    const tMax = 3.0;
    const tToX = (t) => plot.x0 + (t / tMax) * plot.w;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const getYMax = () => Math.max(3.0, Math.ceil(y0 * Math.exp(Math.max(0.4, k) * tMax) * 1.12));

    const hY0 = ctx.handle(handleLayer, plot.x0, plot.y0 + plot.h * 0.7, {
      color: "var(--de-mint)", r: 13, hitR: 26, label: "y₀", pulse: true,
      attrs: { "aria-label": "Drag initial value y0" },
      onDrag: {
        onMove: (_, py) => {
          const yMax = getYMax();
          const raw = ((plot.y0 + plot.h - py) / (plot.h - 14)) * yMax;
          y0 = clamp(Math.round(raw * 10) / 10, 0.4, 2.2);
          ctx.sfx.tone(240 + y0 * 80, 0.05);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const yMax = getYMax();
      const yToPy = (y) => plot.y0 + plot.h - (clamp(y, 0, yMax) / yMax) * (plot.h - 14);

      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 5, xLabel: "t ∈ [0, 3]", yLabel: "y(t)" });

      const exactPts = [];
      for (let i = 0; i <= 120; i++) {
        const ti = (i / 120) * tMax;
        exactPts.push([tToX(ti), yToPy(y0 * Math.exp(k * ti))]);
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(exactPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.5,
      });

      const nSteps = Math.round(tMax / dt);
      const eulerPts = [[tToX(0), yToPy(y0)]];
      let yn = y0;
      for (let n = 1; n <= nSteps; n++) {
        yn = yn + k * yn * dt;
        eulerPts.push([tToX(n * dt), yToPy(yn)]);
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(eulerPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none", stroke: "var(--de-coral)", "stroke-width": 3, "stroke-dasharray": "6 3",
      });
      for (const [ex, ey] of eulerPts) {
        ctx.shape(drawLayer, "circle", { cx: ex.toFixed(1), cy: ey.toFixed(1), r: dt >= 0.5 ? 5 : 3.5, fill: "var(--de-coral)", stroke: "var(--de-panel)", "stroke-width": 1.5 });
      }

      const exactEnd = y0 * Math.exp(k * tMax);
      const err = Math.abs(exactEnd - yn);

      ctx.shape(drawLayer, "rect", {
        x: plot.x0 + 14, y: plot.y0 + 28, width: 196, height: 54, rx: 10,
        fill: "var(--de-panel-alt)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.2,
      });
      ctx.shape(drawLayer, "text", { x: plot.x0 + 26, y: plot.y0 + 49, "font-size": 12.5, "font-weight": 800, fill: "var(--de-mint)" }, `━ Exact: y₀e^(kt) = ${fmt(exactEnd, 2)}`);
      ctx.shape(drawLayer, "text", { x: plot.x0 + 26, y: plot.y0 + 70, "font-size": 12.5, "font-weight": 800, fill: "var(--de-coral)" }, `╍ Euler (Δt=${dt}): ${fmt(yn, 2)}`);

      moveHandle(hY0, plot.x0, yToPy(y0));

      addReadout(ctx, [
        ["Step Size Δt", `${dt} (${nSteps} steps)`],
        ["Euler y(3)", fmt(yn, 3), "var(--de-coral)"],
        ["Exact y(3)", fmt(exactEnd, 3), "var(--de-mint)"],
        ["Error |Δy|", fmt(err, 3), err < 0.3 ? "var(--de-mint)" : "var(--de-amber)"],
      ]);

      setStatus(ctx, `Δt = ${dt} · Error at t=3 is ${fmt(err, 3)}`, err < 0.25 ? "good" : "");
    }

    const dtChips = ctx.chipGroup(
      [
        ["1", "Δt = 1.0"],
        ["0.5", "Δt = 0.5"],
        ["0.25", "Δt = 0.25"],
        ["0.1", "Δt = 0.1"],
      ],
      "0.5",
      (v) => { dt = Number(v); render(); },
    );

    const kChips = ctx.chipGroup(
      [
        ["0.5", "k = +0.5"],
        ["0.6", "k = +0.6"],
        ["-0.6", "k = −0.6"],
      ],
      "0.6",
      (v) => { k = Number(v); render(); },
    );

    const resetBtn = ctx.btn("↺ Reset", () => { dt = 0.5; k = 0.6; y0 = 1.0; dtChips.setValue("0.5"); kChips.setValue("0.6"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [dtChips]);
    ctrlRow(ctx, [kChips, resetBtn]);
    render();
  }

  // 2. UG (Preserved, dragChapter): Slope Field Explorer
  function mountSlopeFieldExplorer(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Direction slope field with draggable initial dot (t0, y0) and live curve", "0 0 640 400");
    ctx.stage.append(svg);

    const FIELDS = {
      y: { label: "dy/dt = y", fn: (t, y) => y },
      negY: { label: "dy/dt = −y", fn: (t, y) => -y },
      tMinusY: { label: "dy/dt = t − y", fn: (t, y) => t - y },
      logistic: { label: "dy/dt = y(1−y)", fn: (t, y) => y * (1 - y) },
    };

    let fieldKey = "tMinusY";
    let t0 = 0.0;
    let y0 = 1.0;

    const plot = { x0: 60, y0: 28, w: 520, h: 332 };
    const tMin = -3, tMax = 3, yMin = -3, yMax = 3;

    const tToX = (t) => plot.x0 + ((t - tMin) / (tMax - tMin)) * plot.w;
    const yToPy = (y) => plot.y0 + plot.h - ((y - yMin) / (yMax - yMin)) * plot.h;
    const xToT = (px) => clamp(Math.round((tMin + ((px - plot.x0) / plot.w) * (tMax - tMin)) * 10) / 10, tMin + 0.1, tMax - 0.1);
    const pyToY = (py) => clamp(Math.round((yMin + ((plot.y0 + plot.h - py) / plot.h) * (yMax - yMin)) * 10) / 10, yMin + 0.1, yMax - 0.1);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hSeed = ctx.handle(handleLayer, tToX(t0), yToPy(y0), {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "P₀", pulse: true,
      attrs: { "aria-label": "Drag initial point (t0, y0) across the slope field" },
      onDrag: { onMove: (px, py) => { t0 = xToT(px); y0 = pyToY(py); ctx.sfx.tone(240 + (y0 + 3) * 38, 0.04); render(); } },
    });

    function integrateCurve(fn, dir) {
      const dt = 0.03 * dir;
      const pts = [[t0, y0]];
      let t = t0, y = y0;
      for (let i = 0; i < 240; i++) {
        if ((dir > 0 && t >= tMax) || (dir < 0 && t <= tMin)) break;
        if (!Number.isFinite(y) || Math.abs(y) > 12) break;
        y = rk4Step((tt, s) => [fn(tt, s[0])], t, [y], dt)[0];
        t += dt;
        pts.push([t, y]);
      }
      return pts;
    }

    function render() {
      drawLayer.replaceChildren();
      const field = FIELDS[fieldKey];
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 6, xLabel: "t", yLabel: "y" });

      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: yToPy(0).toFixed(1), x2: plot.x0 + plot.w, y2: yToPy(0).toFixed(1), stroke: "var(--de-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: tToX(0).toFixed(1), y1: plot.y0, x2: tToX(0).toFixed(1), y2: plot.y0 + plot.h, stroke: "var(--de-axis)", "stroke-width": 1.6 });

      for (let ix = 0; ix <= 12; ix++) {
        const ti = tMin + (ix / 12) * (tMax - tMin);
        const cx = tToX(ti);
        for (let iy = 0; iy <= 8; iy++) {
          const yi = yMin + (iy / 8) * (yMax - yMin);
          const cy = yToPy(yi);
          const slope = field.fn(ti, yi);
          const angle = Math.atan(slope);
          const len = 10;
          const dx = Math.cos(angle) * len, dy = -Math.sin(angle) * len;
          ctx.shape(drawLayer, "line", {
            x1: (cx - dx).toFixed(1), y1: (cy - dy).toFixed(1),
            x2: (cx + dx).toFixed(1), y2: (cy + dy).toFixed(1),
            stroke: slope > 0.05 ? "var(--de-mint)" : slope < -0.05 ? "var(--de-blue)" : "var(--de-slope-tick)",
            "stroke-width": 1.8, "stroke-linecap": "round", opacity: 0.72,
          });
        }
      }

      const backPts = integrateCurve(field.fn, -1).reverse();
      const fwdPts = integrateCurve(field.fn, 1).slice(1);
      const allPx = [...backPts, ...fwdPts].map(([t, y]) => [tToX(t), yToPy(y)]);
      const d = buildClippedPath(allPx, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h, 90);
      if (d) ctx.shape(drawLayer, "path", { d, fill: "none", stroke: "var(--de-amber)", "stroke-width": 3.8, "stroke-linecap": "round" });

      const slopeHere = field.fn(t0, y0);
      moveHandle(hSeed, tToX(t0), yToPy(y0));

      addReadout(ctx, [
        ["ODE Field", field.label],
        ["Seed (t₀, y₀)", `(${fmt(t0, 1)}, ${fmt(y0, 1)})`, "var(--de-amber)"],
        ["Slope at Seed", fmt(slopeHere, 2), slopeHere >= 0 ? "var(--de-mint)" : "var(--de-blue)"],
      ]);
      setStatus(ctx, `${field.label} · At (${fmt(t0, 1)}, ${fmt(y0, 1)}), slope = ${fmt(slopeHere, 2)}`);
    }

    const fieldChips = ctx.chipGroup(
      [
        ["y", "y' = y"],
        ["negY", "y' = −y"],
        ["tMinusY", "y' = t − y"],
        ["logistic", "y' = y(1−y)"],
      ],
      fieldKey,
      (v) => { fieldKey = v; render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { t0 = 0.0; y0 = 1.0; ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [fieldChips]);
    ctrlRow(ctx, [resetBtn]);
    render();
  }

  // 3. HS: Separable Family Curves
  function mountSeparableFamilyCurves(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Family of separable ODE solution curves indexed by integration constant C", "0 0 640 400");
    ctx.stage.append(svg);

    const FAMILIES = {
      exp: { label: "dy/dx = y ⇒ y = C e^x", eval: (x, C) => C * Math.exp(x * 0.65), cList: [-2, -1, 0, 1, 2] },
      circle: { label: "y dy = −x dx ⇒ x²+y² = R²", eval: null, cList: [1, 2, 3] },
      atan: { label: "dy/(1+y²) = dx ⇒ y = tan(x+C)", eval: (x, C) => Math.tan(x * 0.5 + C), cList: [-1.5, -0.5, 0.5, 1.5] },
    };
    let famKey = "exp";
    let cVal = 1.2;

    const plot = { x0: 56, y0: 28, w: 540, h: 332 };
    const xMin = -3, xMax = 3, yMin = -3, yMax = 3;
    const toPx = (x, y) => [
      plot.x0 + ((x - xMin) / (xMax - xMin)) * plot.w,
      plot.y0 + plot.h - ((y - yMin) / (yMax - yMin)) * plot.h,
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hC = ctx.handle(handleLayer, ...toPx(0, cVal), {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "C", pulse: true,
      attrs: { "aria-label": "Drag integration constant C handle" },
      onDrag: {
        onMove: (_, py) => {
          const val = yMin + ((plot.y0 + plot.h - py) / plot.h) * (yMax - yMin);
          cVal = famKey === "circle" ? clamp(Math.round(Math.abs(val) * 10) / 10, 0.5, 2.8) : clamp(Math.round(val * 10) / 10, -2.6, 2.6);
          ctx.sfx.tone(240 + (cVal + 3) * 35, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const fam = FAMILIES[famKey];
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 6, xLabel: "x", yLabel: "y" });
      const [ox, oy] = toPx(0, 0);
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: oy, x2: plot.x0 + plot.w, y2: oy, stroke: "var(--de-axis)", "stroke-width": 1.3 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: plot.y0, x2: ox, y2: plot.y0 + plot.h, stroke: "var(--de-axis)", "stroke-width": 1.3 });

      if (famKey === "circle") {
        for (const r of [0.8, 1.4, 2.0, 2.6]) {
          ctx.shape(drawLayer, "ellipse", {
            cx: ox, cy: oy, rx: (r / (xMax - xMin)) * plot.w, ry: (r / (yMax - yMin)) * plot.h,
            fill: "none", stroke: "var(--de-grid)", "stroke-width": 1.8,
          });
        }
        ctx.shape(drawLayer, "ellipse", {
          cx: ox, cy: oy, rx: (cVal / (xMax - xMin)) * plot.w, ry: (cVal / (yMax - yMin)) * plot.h,
          fill: "none", stroke: "var(--de-amber)", "stroke-width": 3.8,
        });
        moveHandle(hC, ox, toPx(0, cVal)[1]);
      } else {
        for (const c of fam.cList) {
          const pts = [];
          for (let i = 0; i <= 140; i++) {
            const x = xMin + (i / 140) * (xMax - xMin);
            pts.push(toPx(x, fam.eval(x, c)));
          }
          const d = buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h, 80);
          if (d) ctx.shape(drawLayer, "path", { d, fill: "none", stroke: "var(--de-grid)", "stroke-width": 1.8 });
        }
        const pts = [];
        for (let i = 0; i <= 160; i++) {
          const x = xMin + (i / 160) * (xMax - xMin);
          pts.push(toPx(x, fam.eval(x, cVal)));
        }
        const d = buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h, 80);
        if (d) ctx.shape(drawLayer, "path", { d, fill: "none", stroke: "var(--de-amber)", "stroke-width": 3.8 });
        const hy = famKey === "atan" ? clamp(Math.tan(cVal), -2.8, 2.8) : cVal;
        moveHandle(hC, ox, toPx(0, hy)[1]);
      }

      addReadout(ctx, [
        ["Family", fam.label],
        ["Constant C", fmt(cVal, 2), "var(--de-amber)"],
      ]);
      setStatus(ctx, `Separable family ${fam.label} · C = ${fmt(cVal, 2)}`);
    }

    const famChips = ctx.chipGroup(
      [
        ["exp", "y = C e^{kx}"],
        ["circle", "x² + y² = C²"],
        ["atan", "y = tan(x + C)"],
      ],
      famKey,
      (v) => { famKey = v; cVal = v === "circle" ? 1.8 : 1.0; render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { cVal = famKey === "circle" ? 1.8 : 1.2; ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [famChips, resetBtn]);
    render();
  }

  // 4. HS: Integrating Factors μ(t)
  function mountIntegratingFactors(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("First-order linear ODE solved with integrating factor mu(t) = exp(pt)", "0 0 640 400");
    ctx.stage.append(svg);

    let p = 0.7;
    let q0 = 1.6;
    const y0 = 0.2;
    const tMax = 6.0;
    const plot = { x0: 62, y0: 42, w: 536, h: 294 };
    const tToX = (t) => plot.x0 + (t / tMax) * plot.w;
    const yMax = 4.2;
    const yToPy = (y) => plot.y0 + plot.h - (clamp(y, 0, yMax) / yMax) * (plot.h - 14);
    const pToX = (val) => plot.x0 + ((val - 0.2) / 1.6) * plot.w;
    const xToP = (px) => clamp(Math.round((0.2 + ((px - plot.x0) / plot.w) * 1.6) * 20) / 20, 0.2, 1.8);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hP = ctx.handle(handleLayer, pToX(p), plot.y0 + plot.h, {
      color: "var(--de-mint)", r: 13, hitR: 26, label: "p", pulse: true,
      attrs: { "aria-label": "Drag linear damping coefficient p" },
      onDrag: { onMove: (px) => { p = xToP(px); ctx.sfx.tone(220 + p * 120, 0.04); render(); } },
    });

    const hQ = ctx.handle(handleLayer, plot.x0 + plot.w, yToPy(q0 / p), {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "q₀",
      attrs: { "aria-label": "Drag forcing input level q0" },
      onDrag: { onMove: (_, py) => { const target = clamp(((plot.y0 + plot.h - py) / (plot.h - 14)) * yMax, 0.3, 3.8); q0 = clamp(Math.round(target * p * 10) / 10, 0.3, 4.0); ctx.sfx.tone(200 + q0 * 70, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 5, xLabel: "Time t", yLabel: "y(t) & Steady q₀/p" });

      const steady = q0 / p;
      const sy = yToPy(steady);
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: sy.toFixed(1), x2: plot.x0 + plot.w, y2: sy.toFixed(1), stroke: "var(--de-amber)", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "text", { x: plot.x0 + plot.w - 10, y: Math.max(plot.y0 + 20, sy - 8).toFixed(1), "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--de-amber)" }, `q₀/p = ${fmt(steady, 2)}`);

      const pts = [];
      for (let i = 0; i <= 120; i++) {
        const t = (i / 120) * tMax;
        const y = steady + (y0 - steady) * Math.exp(-p * t);
        pts.push([tToX(t), yToPy(y)]);
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none", stroke: "var(--de-blue)", "stroke-width": 3.5,
      });

      moveHandle(hP, pToX(p), plot.y0 + plot.h);
      moveHandle(hQ, plot.x0 + plot.w, sy);

      addReadout(ctx, [
        ["ODE", `y' + ${fmt(p, 2)}y = ${fmt(q0, 1)}`],
        ["Factor μ(t)", `e^{${fmt(p, 2)}t}`, "var(--de-mint)"],
        ["Steady y*", fmt(steady, 2), "var(--de-amber)"],
      ]);
      setStatus(ctx, `μ(t) = e^{${fmt(p, 2)}t} · Solution settles to q₀/p = ${fmt(steady, 2)}`);
    }

    const qChips = ctx.chipGroup(
      [
        ["0.8", "q₀ = 0.8"],
        ["1.6", "q₀ = 1.6"],
        ["2.4", "q₀ = 2.4"],
      ],
      "1.6",
      (v) => { q0 = Number(v); render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { p = 0.7; q0 = 1.6; qChips.setValue("1.6"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [qChips, resetBtn]);
    render();
  }

  // 5. HS: Picard Uniqueness vs √y Funnel (Peano Horn)
  function mountPicardUniquenessFunnel(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Picard uniqueness vs Peano non-uniqueness funnel for y' = 2 sqrt(y)", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "funnel"; // "funnel" (2*sqrt|y|) | "lipschitz" (y' = y)
    let cWait = 1.2;

    const plot = { x0: 60, y0: 38, w: 538, h: 302 };
    const tMax = 4.0, yMax = 8.0;
    const tToX = (t) => plot.x0 + (t / tMax) * plot.w;
    const yToPy = (y) => plot.y0 + plot.h - (clamp(y, 0, yMax) / yMax) * (plot.h - 14);
    const xToC = (px) => clamp(Math.round(((px - plot.x0) / plot.w) * tMax * 10) / 10, 0.0, 3.2);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hWait = ctx.handle(handleLayer, tToX(cWait), yToPy(0), {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "c", pulse: true,
      attrs: { "aria-label": "Drag wait time c before curve peels off y=0" },
      onDrag: { onMove: (px) => { cWait = xToC(px); ctx.sfx.tone(240 + cWait * 70, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 8, yRows: 4, xLabel: "Time t ∈ [0, 4]", yLabel: "y(t) from y(0) = 0" });

      if (mode === "funnel") {
        // Upper envelope y = t^2
        const envPts = [];
        for (let i = 0; i <= 100; i++) {
          const t = (i / 100) * tMax;
          envPts.push([tToX(t), yToPy(Math.min(yMax, t * t))]);
        }
        ctx.shape(drawLayer, "path", {
          d: buildClippedPath(envPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
          fill: "none", stroke: "var(--de-grid)", "stroke-width": 2.4, "stroke-dasharray": "5 4",
        });

        for (const c of [0, 0.8, 1.6, 2.4]) {
          const pts = [];
          for (let i = 0; i <= 100; i++) {
            const t = (i / 100) * tMax;
            const y = t > c ? (t - c) ** 2 : 0;
            pts.push([tToX(t), yToPy(y)]);
          }
          ctx.shape(drawLayer, "path", {
            d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
            fill: "none", stroke: "var(--de-blue)", "stroke-width": 1.6, opacity: 0.45,
          });
        }

        const selPts = [];
        for (let i = 0; i <= 140; i++) {
          const t = (i / 140) * tMax;
          const y = t > cWait ? (t - cWait) ** 2 : 0;
          selPts.push([tToX(t), yToPy(y)]);
        }
        ctx.shape(drawLayer, "path", {
          d: buildClippedPath(selPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
          fill: "none", stroke: "var(--de-amber)", "stroke-width": 3.8,
        });
        D.callout(ctx, drawLayer, plot.x0 + 185, plot.y0 + 54, "Non-Lipschitz at y=0: ∞ solutions!", { fontSize: 12, stroke: "var(--de-coral)", color: "var(--de-coral)" });
      } else {
        // y' = y from y(0) = 0 -> uniquely y === 0 forever (plus nearby e^t neighbors)
        for (const eps of [0.2, 0.5, 1.0]) {
          const pts = [];
          for (let i = 0; i <= 100; i++) {
            const t = (i / 100) * tMax;
            pts.push([tToX(t), yToPy(eps * Math.exp(t * 0.55))]);
          }
          ctx.shape(drawLayer, "path", {
            d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
            fill: "none", stroke: "var(--de-grid)", "stroke-width": 1.8,
          });
        }
        ctx.shape(drawLayer, "line", { x1: plot.x0, y1: yToPy(0), x2: plot.x0 + plot.w, y2: yToPy(0), stroke: "var(--de-mint)", "stroke-width": 4 });
        D.callout(ctx, drawLayer, plot.x0 + 185, plot.y0 + 54, "Lipschitz smooth: ONLY y(t) ≡ 0!", { fontSize: 12, stroke: "var(--de-mint)", color: "var(--de-mint)" });
      }

      moveHandle(hWait, tToX(cWait), yToPy(0));
      addReadout(ctx, [
        ["ODE", mode === "funnel" ? "y' = 2√|y|, y(0)=0" : "y' = y, y(0)=0"],
        ["Lipschitz ∂f/∂y", mode === "funnel" ? "∞ at y=0 (Blows up!)" : "1 (Bounded!)", mode === "funnel" ? "var(--de-coral)" : "var(--de-mint)"],
        ["Selected Peel-Off", mode === "funnel" ? `c = ${fmt(cWait, 1)}` : "Locked at 0"],
      ]);
      setStatus(ctx, mode === "funnel" ? `Peano funnel: curve waits until t=${fmt(cWait, 1)} then rises as (t−c)²!` : "Picard-Lindelöf: bounded slope derivative guarantees 1 unique path.");
    }

    const modeChips = ctx.chipGroup(
      [
        ["funnel", "🌪️ y' = 2√|y| Funnel"],
        ["lipschitz", "🛡️ y' = y Unique"],
      ],
      mode,
      (v) => { mode = v; render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { mode = "funnel"; cWait = 1.2; modeChips.setValue("funnel"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [modeChips, resetBtn]);
    render();
  }

  // 6. UG (Preserved in U3): Damped Spring Oscillator
  function mountDampedSpringOscillator(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Mass-spring animation and damped displacement curve across under, critical, and overdamped regimes", "0 0 640 400");
    ctx.stage.append(svg);

    let zeta = 0.25;
    let x0 = 0.7;
    let tNow = 0;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;
    const omega = 2.6;
    const tMax = 6.5;

    const plot = { x0: 196, y0: 40, w: 410, h: 256 };
    const springTrackY = (x) => 170 - x * 92;
    const zetaToX = (z) => 228 + ((z - 0.05) / 1.85) * 356;
    const xToZeta = (px) => {
      const raw = clamp(0.05 + ((px - 228) / 356) * 1.85, 0.05, 1.9);
      if (Math.abs(raw - 1.0) < 0.05) return 1.0;
      return Math.round(raw * 20) / 20;
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hPull = ctx.handle(handleLayer, 102, springTrackY(x0), {
      color: "var(--de-mint)", r: 13, hitR: 26, label: "x₀", pulse: true,
      attrs: { "aria-label": "Drag initial spring displacement x0" },
      onDrag: {
        onMove: (_, py) => {
          x0 = clamp(Math.round(((170 - py) / 92) * 10) / 10, -1.0, 1.0);
          if (Math.abs(x0) < 0.2) x0 = x0 >= 0 ? 0.2 : -0.2;
          tNow = 0;
          ctx.sfx.tone(220 + Math.abs(x0) * 140, 0.05);
          render();
        },
      },
    });

    const hZeta = ctx.handle(handleLayer, zetaToX(zeta), 344, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "ζ",
      attrs: { "aria-label": "Drag damping ratio zeta" },
      onDrag: { onMove: (px) => { zeta = xToZeta(px); ctx.sfx.tone(200 + zeta * 120, 0.05); render(); } },
    });

    function evalSpring(t) {
      if (Math.abs(zeta - 1) < 0.015) return x0 * (1 + omega * t) * Math.exp(-omega * t);
      if (zeta < 1) {
        const wd = omega * Math.sqrt(1 - zeta * zeta);
        return x0 * Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
      }
      const sq = Math.sqrt(zeta * zeta - 1);
      const s1 = -omega * (zeta - sq);
      const s2 = -omega * (zeta + sq);
      return x0 * (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s2 - s1);
    }

    function regimeInfo() {
      if (Math.abs(zeta - 1) < 0.015) return { name: "Critical (ζ = 1)", color: "var(--de-mint)" };
      if (zeta < 1) return { name: "Underdamped (ζ < 1)", color: "var(--de-blue)" };
      return { name: "Overdamped (ζ > 1)", color: "var(--de-coral)" };
    }

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      tNow += dt * 1.4;
      if (tNow >= tMax) {
        tNow = tMax;
        playing = false;
        playBtn.textContent = "▶ Animate";
        playBtn.setAttribute("aria-pressed", "false");
        render();
        rafId = 0;
        return;
      }
      render();
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Animate";
      playBtn.setAttribute("aria-pressed", String(playing));
      if (playing && !rafId) {
        if (tNow >= tMax) tNow = 0;
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      } else if (!playing && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      const reg = regimeInfo();
      const xAtT = evalSpring(tNow);
      const massY = springTrackY(playing ? xAtT : x0);

      ctx.shape(drawLayer, "rect", { x: 24, y: 40, width: 152, height: 256, rx: 16, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.3 });
      ctx.shape(drawLayer, "line", { x1: 58, y1: 58, x2: 146, y2: 58, stroke: "var(--de-axis)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: 42, y1: 170, x2: 162, y2: 170, stroke: "var(--de-grid)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });

      const coils = 8, topCoil = 62, botCoil = Math.max(78, massY - 18);
      let springPath = `M 102 58 L 102 ${topCoil}`;
      for (let i = 0; i < coils; i++) {
        const yA = topCoil + ((i + 0.25) / coils) * (botCoil - topCoil);
        const yB = topCoil + ((i + 0.75) / coils) * (botCoil - topCoil);
        springPath += ` L ${i % 2 === 0 ? 118 : 86} ${yA.toFixed(1)} L ${i % 2 === 0 ? 86 : 118} ${yB.toFixed(1)}`;
      }
      springPath += ` L 102 ${botCoil.toFixed(1)}`;
      ctx.shape(drawLayer, "path", { d: springPath, fill: "none", stroke: "var(--de-axis)", "stroke-width": 2.6, "stroke-linejoin": "round" });
      ctx.shape(drawLayer, "rect", { x: 78, y: (massY - 18).toFixed(1), width: 48, height: 36, rx: 10, fill: reg.color, opacity: 0.85 });

      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 4, xLabel: "Time t (s)", yLabel: "x(t)" });
      const yMid = plot.y0 + plot.h / 2;
      const xToPy = (x) => yMid - x * (plot.h * 0.42);
      const tToPx = (t) => plot.x0 + (t / tMax) * plot.w;

      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: yMid, x2: plot.x0 + plot.w, y2: yMid, stroke: "var(--de-axis)", "stroke-width": 1.5 });

      if (zeta < 0.985) {
        const envTop = [], envBot = [];
        for (let i = 0; i <= 90; i++) {
          const ti = (i / 90) * tMax;
          const env = Math.abs(x0) * Math.exp(-zeta * omega * ti) / Math.sqrt(1 - zeta * zeta);
          envTop.push([tToPx(ti), xToPy(env)]);
          envBot.push([tToPx(ti), xToPy(-env)]);
        }
        for (const arr of [envTop, envBot]) {
          const ed = buildClippedPath(arr, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h);
          if (ed) ctx.shape(drawLayer, "path", { d: ed, fill: "none", stroke: "var(--de-muted)", "stroke-width": 1.3, "stroke-dasharray": "4 4", opacity: 0.6 });
        }
      }

      const curvePts = [];
      for (let i = 0; i <= 150; i++) {
        const ti = (i / 150) * tMax;
        curvePts.push([tToPx(ti), xToPy(evalSpring(ti))]);
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(curvePts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none", stroke: reg.color, "stroke-width": 3.5, "stroke-linecap": "round",
      });

      if (tNow > 0) {
        ctx.shape(drawLayer, "circle", { cx: tToPx(tNow).toFixed(1), cy: xToPy(xAtT).toFixed(1), r: 6.5, fill: "var(--de-amber)", stroke: "var(--de-panel)", "stroke-width": 2 });
      }

      ctx.shape(drawLayer, "rect", { x: 24, y: 316, width: 582, height: 56, rx: 14, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.3 });
      ctx.shape(drawLayer, "text", { x: 42, y: 349, "font-size": 13, "font-weight": 800, fill: "var(--de-amber)" }, `Damping ζ = ${fmt(zeta, 2)}`);
      ctx.shape(drawLayer, "line", { x1: 228, y1: 344, x2: 584, y2: 344, stroke: "var(--de-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: zetaToX(1.0).toFixed(1), y1: 332, x2: zetaToX(1.0).toFixed(1), y2: 356, stroke: "var(--de-mint)", "stroke-width": 2.4 });

      moveHandle(hPull, 102, springTrackY(x0));
      moveHandle(hZeta, zetaToX(zeta), 344);

      addReadout(ctx, [
        ["Regime", reg.name, reg.color],
        ["Damping ζ / Pull x₀", `${fmt(zeta, 2)} / ${fmt(x0, 1)}`],
        ["Live x(t)", fmt(xAtT, 3), reg.color],
      ]);
      setStatus(ctx, `${reg.name} · Pull x₀ = ${fmt(x0, 1)}`, Math.abs(zeta - 1) < 0.02 ? "good" : "");
    }

    const playBtn = ctx.btn("▶ Animate", () => { ctx.sfx.pop(); setPlaying(!playing); }, { primary: true, pressed: false });
    const regimeChips = ctx.chipGroup(
      [
        ["0.25", "Bounce ζ=0.25"],
        ["1", "Critical ζ=1.0"],
        ["1.6", "Ooze ζ=1.6"],
      ],
      "0.25",
      (v) => { zeta = Number(v); tNow = 0; render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { setPlaying(false); zeta = 0.25; x0 = 0.7; tNow = 0; regimeChips.setValue("0.25"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [regimeChips]);
    ctrlRow(ctx, [playBtn, resetBtn]);
    render();
  }

  // 7. HS: Forced Resonance & Beats
  function mountForcedResonanceBeats(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Undamped forced oscillator showing slow beats near omega0 and linear blowup at resonance", "0 0 640 400");
    ctx.stage.append(svg);

    const w0 = 2.5;
    let w = 2.15;
    const tMax = 24;
    const plot = { x0: 56, y0: 92, w: 544, h: 252 };
    const wToX = (val) => 176 + ((val - 1.4) / 2.2) * 360;
    const xToW = (px) => clamp(Math.round((1.4 + ((px - 176) / 360) * 2.2) * 40) / 40, 1.4, 3.6);
    const yMid = plot.y0 + plot.h / 2;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hW = ctx.handle(handleLayer, wToX(w), 46, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "ω", pulse: true,
      attrs: { "aria-label": "Drag driving frequency omega" },
      onDrag: { onMove: (px) => { w = xToW(px); ctx.sfx.tone(200 + w * 70, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 56, y: 20, width: 544, height: 52, rx: 14, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.3 });
      ctx.shape(drawLayer, "text", { x: 74, y: 51, "font-size": 13, "font-weight": 800, fill: "var(--de-amber)" }, `Drive ω = ${fmt(w, 2)}`);
      ctx.shape(drawLayer, "line", { x1: 176, y1: 46, x2: 536, y2: 46, stroke: "var(--de-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: wToX(w0), y1: 32, x2: wToX(w0), y2: 60, stroke: "var(--de-coral)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "text", { x: 586, y: 51, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--de-coral)" }, `ω₀ = ${w0}`);

      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 4, xLabel: "Time t", yLabel: "Displacement x(t)" });
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: yMid, x2: plot.x0 + plot.w, y2: yMid, stroke: "var(--de-axis)", "stroke-width": 1.4 });

      const isRes = Math.abs(w - w0) < 0.025;
      const pts = [];
      const envTop = [], envBot = [];
      const scale = 19;
      for (let i = 0; i <= 260; i++) {
        const t = (i / 260) * tMax;
        let x, env;
        if (isRes) {
          x = (t / (2 * w0)) * Math.sin(w0 * t);
          env = t / (2 * w0);
        } else {
          const denom = w0 * w0 - w * w;
          x = (Math.cos(w * t) - Math.cos(w0 * t)) / denom;
          env = Math.abs(2 * Math.sin(0.5 * (w0 - w) * t) / denom);
        }
        const px = plot.x0 + (t / tMax) * plot.w;
        pts.push([px, yMid - x * scale]);
        envTop.push([px, yMid - env * scale]);
        envBot.push([px, yMid + env * scale]);
      }

      for (const arr of [envTop, envBot]) {
        const ed = buildClippedPath(arr, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h);
        if (ed) ctx.shape(drawLayer, "path", { d: ed, fill: "none", stroke: "var(--de-amber)", "stroke-width": 1.8, "stroke-dasharray": "4 4" });
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none", stroke: isRes ? "var(--de-coral)" : "var(--de-blue)", "stroke-width": 2.8,
      });

      moveHandle(hW, wToX(w), 46);
      const beatFreq = Math.abs(w0 - w);
      addReadout(ctx, [
        ["Drive vs Natural", `${fmt(w, 2)} vs ${w0}`],
        ["Beat Diff |ω₀−ω|", fmt(beatFreq, 2), isRes ? "var(--de-coral)" : "var(--de-amber)"],
        ["Envelope", isRes ? "Linear t/(2ω₀) 🚀" : "Sine Beat Packet"],
      ]);
      setStatus(ctx, isRes ? "Exact resonance ω = ω₀: amplitude grows linearly forever!" : `Beats at |ω₀ − ω| = ${fmt(beatFreq, 2)}`);
    }

    const wChips = ctx.chipGroup(
      [
        ["2.15", "Beats (2.15)"],
        ["2.35", "Slow Beats (2.35)"],
        ["2.5", "Resonance (2.50)"],
      ],
      "2.15",
      (v) => { w = Number(v); render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { w = 2.15; wChips.setValue("2.15"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [wChips, resetBtn]);
    render();
  }

  // 8. HS: SIR Epidemic Curves
  function mountSirEpidemicCurves(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("SIR epidemic Susceptible, Infected, and Recovered curves with R0 threshold", "0 0 640 400");
    ctx.stage.append(svg);

    let beta = 0.45; // transmission
    let gamma = 0.16; // recovery
    const plot = { x0: 56, y0: 42, w: 542, h: 294 };
    const tMax = 60;
    const tToX = (t) => plot.x0 + (t / tMax) * plot.w;
    const fToY = (f) => plot.y0 + plot.h - clamp(f, 0, 1) * (plot.h - 14);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bToX = (b) => plot.x0 + ((b - 0.1) / 0.8) * (plot.w * 0.45);
    const xToB = (px) => clamp(Math.round((0.1 + ((px - plot.x0) / (plot.w * 0.45)) * 0.8) * 50) / 50, 0.1, 0.9);
    const gToX = (g) => plot.x0 + plot.w * 0.55 + ((g - 0.06) / 0.34) * (plot.w * 0.45);
    const xToG = (px) => clamp(Math.round((0.06 + ((px - (plot.x0 + plot.w * 0.55)) / (plot.w * 0.45)) * 0.34) * 50) / 50, 0.06, 0.40);

    const hBeta = ctx.handle(handleLayer, bToX(beta), plot.y0 + plot.h, {
      color: "var(--de-coral)", r: 13, hitR: 26, label: "β", pulse: true,
      attrs: { "aria-label": "Drag transmission rate beta" },
      onDrag: { onMove: (px) => { beta = xToB(px); ctx.sfx.tone(220 + beta * 200, 0.04); render(); } },
    });

    const hGamma = ctx.handle(handleLayer, gToX(gamma), plot.y0 + plot.h, {
      color: "var(--de-mint)", r: 13, hitR: 26, label: "γ",
      attrs: { "aria-label": "Drag recovery rate gamma" },
      onDrag: { onMove: (px) => { gamma = xToG(px); ctx.sfx.tone(200 + gamma * 300, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 5, xLabel: "Days t", yLabel: "Fraction of Population" });

      let s = 0.98, inf = 0.02, r = 0.0;
      const dt = 0.25;
      const steps = Math.round(tMax / dt);
      const sPts = [], iPts = [], rPts = [];
      let peakI = inf, peakDay = 0;
      for (let step = 0; step <= steps; step++) {
        const t = step * dt;
        sPts.push([tToX(t), fToY(s)]);
        iPts.push([tToX(t), fToY(inf)]);
        rPts.push([tToX(t), fToY(r)]);
        if (inf > peakI) { peakI = inf; peakDay = t; }
        [s, inf, r] = rk4Step((_, [ss, ii]) => [-beta * ss * ii, beta * ss * ii - gamma * ii, gamma * ii], t, [s, inf, r], dt);
      }

      ctx.shape(drawLayer, "path", { d: buildClippedPath(sPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-blue)", "stroke-width": 3 });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(iPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-coral)", "stroke-width": 3.6 });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(rPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3 });

      const r0 = beta / gamma;
      D.callout(ctx, drawLayer, plot.x0 + plot.w - 110, plot.y0 + 28, `R₀ = β/γ = ${fmt(r0, 2)}`, {
        fontSize: 12.5, stroke: r0 > 1 ? "var(--de-coral)" : "var(--de-mint)", color: r0 > 1 ? "var(--de-coral)" : "var(--de-mint)",
      });

      moveHandle(hBeta, bToX(beta), plot.y0 + plot.h);
      moveHandle(hGamma, gToX(gamma), plot.y0 + plot.h);

      addReadout(ctx, [
        ["R₀ = β / γ", fmt(r0, 2), r0 > 1 ? "var(--de-coral)" : "var(--de-mint)"],
        ["Peak Infected I*", `${Math.round(peakI * 100)}% (day ${Math.round(peakDay)})`, "var(--de-coral)"],
        ["Total Infected", `${Math.round(r * 100)}%`, "var(--de-mint)"],
      ]);
      setStatus(ctx, r0 > 1 ? `R₀ = ${fmt(r0, 2)} > 1: outbreak wave peaks at ${Math.round(peakI * 100)}%` : `R₀ = ${fmt(r0, 2)} ≤ 1: infection dies out right away!`, r0 <= 1 ? "good" : "");
    }

    const presetChips = ctx.chipGroup(
      [
        ["0.45|0.16", "Outbreak (R₀≈2.8)"],
        ["0.26|0.16", "Flattened (R₀≈1.6)"],
        ["0.18|0.22", "Contained (R₀<1)"],
      ],
      "0.45|0.16",
      (v) => { const [b, g] = v.split("|").map(Number); beta = b; gamma = g; render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { beta = 0.45; gamma = 0.16; presetChips.setValue("0.45|0.16"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [presetChips, resetBtn]);
    render();
  }

  S.registerUnit("differential_equations", "u3-ode-foundations", [
    {
      id: "euler-step-accuracy",
      tier: "hs",
      icon: "📈",
      title: "Euler Step Size Δt",
      prompt: "Shrink step Δt and drag y₀! Watch jagged tangent stairs hug the smooth curve.",
      speech: {
        en: "Shrink step size delta t and drag y zero! Watch Euler steps hug the smooth curve.",
        fr: "Réduis le pas delta t et observe la courbe d'Euler suivre la courbe exacte.",
        zh: "调小步长 Δt 并拖动初值 y₀，看看欧拉折线怎样越来越贴近光滑曲线。",
        yue: "調細步長 Δt 同拖動初值 y₀，睇下歐拉折線點樣越嚟越貼近光滑曲線。",
      },
      biggerIdea: {
        summary: "Euler's method walks along straight tangent planks, checking the compass only once per step. Shorter planks mean checking directions more often—so the path bends closely with the true river!",
        formula: "y_{n+1} = y_n + f(t_n, y_n) Δt,   global error O(Δt)",
        note: "For dy/dt = ky with k > 0, Euler underestimates the upward-curving exponential because tangent lines sit below convex curves.",
      },
      mount: mountEulerStepAccuracy,
    },
    {
      id: "slope-field-explorer",
      tier: "ug",
      icon: "🧭",
      title: "Slope Field Explorer",
      prompt: "Drag the seed dot (t₀, y₀) anywhere! Watch your curve surf the slope arrows.",
      speech: {
        en: "Drag the seed dot across the slope field! Watch your solution curve follow every arrow.",
        fr: "Fais glisser le point de départ dans le champ de pentes !",
        zh: "把起点小圆点拖到斜率场的任何位置，看看解曲线怎样顺着方向线穿过。",
        yue: "將起點小圓點拖到斜率場嘅任何位置，睇下解曲線點樣順住方向線穿過。",
      },
      biggerIdea: {
        summary: "A slope field lays down tiny compass needles at every spot on the map, whispering which way to tilt next. Drop a leaf anywhere and it surfs smoothly from needle to needle.",
        formula: "dy/dt = f(t, y),   y(t₀) = y₀",
        note: "By Picard-Lindelöf, smooth f(t, y) guarantees a unique solution curve through every initial point (t₀, y₀).",
      },
      mount: mountSlopeFieldExplorer,
    },
    {
      id: "separable-family-curves",
      tier: "hs",
      icon: "🌊",
      title: "Separable Family Curves",
      prompt: "Drag constant C right on the chart! Separate dy/g(y) = f(x)dx to slide through the curve family.",
      speech: {
        en: "Drag constant C to sweep through the whole family of separable solution curves!",
        fr: "Fais glisser la constante C pour parcourir toute la famille de courbes solutions !",
        zh: "拖动积分常数 C，看看分离变量后得到的整族解曲线怎样一起铺满平面。",
        yue: "拖動積分常數 C，睇下分離變數後得到嘅成族解曲線點樣一齊鋪滿平面。",
      },
      biggerIdea: {
        summary: "When an ODE lets all y pieces slide to one side and all x pieces slide to the other, integrating both sides creates a ribbon of twin curves—one for every constant C!",
        formula: "dy/dx = f(x) g(y)   ⇒   ∫ dy/g(y) = ∫ f(x) dx + C",
        note: "For y dy = −x dx, the integral curves are concentric circles x² + y² = C².",
      },
      mount: mountSeparableFamilyCurves,
    },
    {
      id: "integrating-factors",
      tier: "hs",
      icon: "🧩",
      title: "Integrating Factors μ(t)",
      prompt: "Drag damping p and forcing q₀! Watch μ(t)=e^{pt} collapse y'+py=q into one derivative.",
      speech: {
        en: "Drag p and q zero! Multiplying by integrating factor mu of t turns the left side into a clean product rule.",
        fr: "Fais glisser p et q zéro ! Le facteur intégrant transforme l'équation en une dérivée exacte.",
        zh: "拖动阻尼系数 p 和外力 q₀！乘上积分因子 μ(t) 后，方程左边立刻变成乘积求导。",
        yue: "拖動阻尼係數 p 同外力 q₀！乘上積分因子 μ(t) 後，方程左邊即刻變成乘積求導。",
      },
      biggerIdea: {
        summary: "An integrating factor acts like a magic multiplier μ(t) = e^{∫p dt} that completes the product rule: μ y' + p μ y becomes (μ y)', ready to integrate in one clean step!",
        formula: "(μ(t) y)' = μ(t) q(t),   μ(t) = e^{∫ p(t) dt}",
        note: "The homogeneous part fades away like e^{−pt}, leaving the steady response q₀/p.",
      },
      mount: mountIntegratingFactors,
    },
    {
      id: "picard-uniqueness-funnel",
      tier: "hs",
      icon: "🌪️",
      title: "Picard Uniqueness vs √y Funnel",
      prompt: "Drag wait-time c along y=0! Smooth y'=y locks one path, while y'=2√|y| leaks infinitely many!",
      speech: {
        en: "Drag wait-time c along zero! Without Lipschitz smoothness, infinitely many paths can peel off at any moment.",
        fr: "Glisse le temps d'attente c ! Sans condition de Lipschitz, une infinité de courbes décollent de zéro.",
        zh: "沿着 y=0 拖动等待时间 c！当右端函数不够光滑时，居然能长出无穷多条不同的解。",
        yue: "沿住 y=0 拖動等待時間 c！當右端函數唔夠光滑嗰陣，竟然可以生出無窮多條唔同嘅解。",
      },
      biggerIdea: {
        summary: "Picard's theorem promises a single unique road whenever ∂f/∂y stays bounded. At y = 0, √|y| has a vertical cliff of infinite slope—so a particle can nap at zero for c seconds and peel off anytime!",
        formula: "y' = 2√|y|, y(0) = 0   ⇒   y(t) = (t − c)₊² for any c ≥ 0",
        note: "Smoothness (Lipschitz continuity) is what keeps deterministic physics predictable!",
      },
      mount: mountPicardUniquenessFunnel,
    },
    {
      id: "damped-spring-oscillator",
      tier: "ug",
      icon: "🪀",
      title: "Damped Spring Oscillator",
      prompt: "Drag damping ζ and pull x₀! Feel underdamped bounce turn into smooth critical stop.",
      speech: {
        en: "Drag damping zeta and pull x zero! Compare bouncy, critical, and slow overdamped motion.",
        fr: "Fais glisser l'amortissement zêta et compare les trois régimes du ressort.",
        zh: "拖动阻尼系数 ζ 和初始拉长 x₀，感受欠阻尼、临界阻尼和过阻尼的区别。",
        yue: "拖動阻尼係數 ζ 同初始拉長 x₀，感受欠阻尼、臨界阻尼同過阻尼嘅分別。",
      },
      biggerIdea: {
        summary: "A toy on a spring loves to bounce back and forth, while friction tries to hush it down. At the golden balance called critical damping, it settles home as fast as possible without overshooting once!",
        formula: "x'' + 2ζω x' + ω² x = 0   (ζ < 1 under, ζ = 1 critical, ζ > 1 over)",
        note: "Characteristic roots r = ω(−ζ ± √(ζ² − 1)) switch from complex conjugates to repeated real to distinct negative reals at ζ = 1.",
      },
      mount: mountDampedSpringOscillator,
    },
    {
      id: "forced-resonance-beats",
      tier: "hs",
      icon: "🎵",
      title: "Forced Resonance & Beats",
      prompt: "Drag driving ω toward ω₀! Watch slow pulsing beats tighten into linear resonant blowup.",
      speech: {
        en: "Drag driving frequency omega toward natural frequency! Watch beat packets stretch until exact resonance explodes.",
        fr: "Rapproche la fréquence d'excitation de la fréquence propre pour voir les battements et la résonance !",
        zh: "把外力频率 ω 拖近固有频率 ω₀！先看到一阵阵拍频波包，重合时振幅就会线性暴涨。",
        yue: "將外力頻率 ω 拖近固有頻率 ω₀！先見到一陣陣拍頻波包，重合嗰陣振幅就會線性暴漲。",
      },
      biggerIdea: {
        summary: "Two nearby frequencies drift in and out of step, creating slow swells called beats. When ω hits ω₀ dead-on, the wave never drifts out of phase and climbs linearly forever!",
        formula: "x'' + ω₀² x = cos(ωt)   ⇒   x_res(t) = (t / 2ω₀) sin(ω₀ t)",
        note: "Real structures add damping so the peak stays finite, though still dangerously large.",
      },
      mount: mountForcedResonanceBeats,
    },
    {
      id: "sir-epidemic-curves",
      tier: "hs",
      icon: "🩺",
      title: "SIR Epidemic Curves",
      prompt: "Drag transmission β and recovery γ! Push R₀ = β/γ across 1.0 to flatten or ignite waves.",
      speech: {
        en: "Drag beta and gamma to change R zero! Watch whether an outbreak surges into a wave or fades away.",
        fr: "Fais glisser bêta et gamma pour observer le seuil R zéro d'une épidémie !",
        zh: "拖动传播率 β 和康复率 γ，看看基本再生数 R₀ 大于 1 和小于 1 时的疫情曲线变化。",
        yue: "拖動傳播率 β 同康復率 γ，睇下基本再生數 R₀ 大過 1 同細過 1 嘅曲線變化。",
      },
      biggerIdea: {
        summary: "Every infected person passes the spark to β susceptible neighbors per day while recovering at rate γ. When R₀ = β/γ exceeds 1, infections snowball until herd immunity bends the curve down!",
        formula: "S' = −βSI,   I' = βSI − γI,   R' = γI,   R₀ = β/γ",
        note: "Notice how I(t) peaks right when S(t) drops down to γ/β = 1/R₀.",
      },
      mount: mountSirEpidemicCurves,
    },
  ]);
})();
