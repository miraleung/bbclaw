/* Unit 2 (Ages 7–12): Direction Fields, Steps & Cycles — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const D = window.DiffEqLab;
  const { clamp, fmt, wrapCtx, setStatus, moveHandle, addReadout, ctrlRow, buildClippedPath, drawPlotAxes, rk4Step } = D;

  // 1. 7-12 (Preserved): Doubling Time & Half-Life
  function mountCompoundDoublingTime(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Timeline showing constant doubling time and half-life markers", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "double";
    let ratePct = 14;
    let tCursor = 5.0;

    const plot = { x0: 54, y0: 92, w: 548, h: 248 };
    const tMax = 14;

    const rToX = (r) => 176 + ((r - 6) / 24) * 340;
    const xToR = (px) => clamp(Math.round(6 + ((px - 176) / 340) * 24), 6, 30);
    const tToX = (t) => plot.x0 + (t / tMax) * plot.w;
    const xToT = (px) => clamp(Math.round(((px - plot.x0) / plot.w) * tMax * 5) / 5, 0, tMax);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hRate = ctx.handle(handleLayer, rToX(ratePct), 46, {
      color: "var(--de-amber)",
      r: 13,
      hitR: 26,
      label: "r%",
      pulse: true,
      attrs: { "aria-label": "Drag growth or decay rate percent" },
      onDrag: {
        onMove: (px) => {
          ratePct = xToR(px);
          ctx.sfx.tone(240 + ratePct * 12, 0.05);
          render();
        },
      },
    });

    const hTime = ctx.handle(handleLayer, tToX(tCursor), plot.y0 + plot.h, {
      color: "var(--de-blue)",
      r: 13,
      hitR: 26,
      label: "t",
      attrs: { "aria-label": "Scrub time t along timeline" },
      onDrag: {
        onMove: (px) => {
          tCursor = xToT(px);
          ctx.sfx.tone(220 + tCursor * 22, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const r = ratePct / 100;
      const t2 = Math.LN2 / r;
      const rule70 = 70 / ratePct;
      const isGrow = mode === "double";
      const yMax = isGrow ? 8.5 : 64;
      const y0 = isGrow ? 1 : 64;
      const valAt = (t) => (isGrow ? y0 * Math.exp(r * t) : y0 * Math.exp(-r * t));
      const valToY = (v) => plot.y0 + plot.h - (clamp(v, 0, yMax) / yMax) * (plot.h - 14);

      ctx.shape(drawLayer, "rect", {
        x: 54, y: 20, width: 548, height: 52, rx: 14,
        fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.3,
      });
      ctx.shape(drawLayer, "text", {
        x: 72, y: 51, "font-size": 13, "font-weight": 800, fill: "var(--de-amber)",
      }, `Rate r = ${ratePct}%`);
      ctx.shape(drawLayer, "line", {
        x1: 176, y1: 46, x2: 516, y2: 46, stroke: "var(--de-grid)", "stroke-width": 6, "stroke-linecap": "round",
      });
      ctx.shape(drawLayer, "text", {
        x: 586, y: 51, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: "var(--de-mint)",
      }, isGrow ? `T₂ ≈ ${fmt(t2, 2)}` : `T½ ≈ ${fmt(t2, 2)}`);

      drawPlotAxes(ctx, drawLayer, plot, {
        xCols: 7, yRows: 4, xLabel: "Time t", yLabel: isGrow ? "Bunnies (× start)" : "Atoms remaining",
      });

      for (let m = 1; m <= 4; m++) {
        const tm = m * t2;
        if (tm > tMax) break;
        const mx = tToX(tm);
        const mv = valAt(tm);
        if (isGrow && mv > yMax + 0.01) break;
        const my = valToY(mv);
        ctx.shape(drawLayer, "line", {
          x1: mx.toFixed(1), y1: plot.y0 + 10, x2: mx.toFixed(1), y2: plot.y0 + plot.h,
          stroke: "var(--de-mint)", "stroke-width": 1.8, "stroke-dasharray": "5 4",
        });
        ctx.shape(drawLayer, "circle", { cx: mx.toFixed(1), cy: my.toFixed(1), r: 5, fill: "var(--de-mint)" });
        ctx.shape(drawLayer, "text", {
          x: mx.toFixed(1), y: Math.max(plot.y0 + 24, my - 10).toFixed(1),
          "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--de-mint)",
        }, isGrow ? `${2 ** m}×` : `${Math.round(64 / 2 ** m)}`);
      }

      const pts = [];
      for (let i = 0; i <= 140; i++) {
        const ti = (i / 140) * tMax;
        pts.push([tToX(ti), valToY(valAt(ti))]);
      }
      const d = buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h);
      if (d) {
        ctx.shape(drawLayer, "path", {
          d, fill: "none", stroke: isGrow ? "var(--de-mint)" : "var(--de-coral)", "stroke-width": 3.5, "stroke-linecap": "round",
        });
      }

      const curX = tToX(tCursor);
      const curV = valAt(tCursor);
      const curY = clamp(valToY(curV), plot.y0 + 6, plot.y0 + plot.h);
      ctx.shape(drawLayer, "line", { x1: curX.toFixed(1), y1: plot.y0, x2: curX.toFixed(1), y2: plot.y0 + plot.h, stroke: "var(--de-blue)", "stroke-width": 2 });
      ctx.shape(drawLayer, "circle", { cx: curX.toFixed(1), cy: curY.toFixed(1), r: 7, fill: "var(--de-blue)", stroke: "var(--de-panel)", "stroke-width": 2 });
      D.callout(ctx, drawLayer, curX, plot.y0 + plot.h + 36, `t = ${fmt(tCursor, 1)} · ${isGrow ? "🐇" : "⚛️"} ${fmt(curV, 2)}`, {
        fontSize: 12, stroke: "var(--de-blue)", color: "var(--de-blue)",
      });

      moveHandle(hRate, rToX(ratePct), 46);
      moveHandle(hTime, curX, plot.y0 + plot.h);

      addReadout(ctx, [
        [isGrow ? "Exact Doubling T₂" : "Exact Half-Life T½", fmt(t2, 2), "var(--de-mint)"],
        ["Rule of 70 (70/r%)", fmt(rule70, 2), "var(--de-amber)"],
        ["Value at t", fmt(curV, 2), "var(--de-blue)"],
        [isGrow ? "Doublings (t/T₂)" : "Half-lives (t/T½)", fmt(tCursor / t2, 2)],
      ]);

      setStatus(ctx, `${isGrow ? "Doubles" : "Halves"} every ${fmt(t2, 2)} (70/${ratePct} ≈ ${fmt(rule70, 2)})`);
    }

    const modeChips = ctx.chipGroup(
      [
        ["double", "🐇 Doubling (+r)"],
        ["half", "⚛️ Half-Life (−r)"],
      ],
      mode,
      (v) => { mode = v; render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { ratePct = 14; tCursor = 5.0; ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [modeChips]);
    ctrlRow(ctx, [resetBtn]);
    render();
  }

  // 2. 7-12 (Preserved): Newton's Cooling Cocoa
  function mountCoolingCocoa(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Newton cooling curve from cocoa start temperature T0 toward room temperature", "0 0 640 400");
    ctx.stage.append(svg);

    let T0 = 88;
    let Tenv = 22;
    let k = 0.28;

    const plot = { x0: 158, y0: 42, w: 438, h: 298 };
    const tMax = 12;
    const tempToY = (T) => plot.y0 + plot.h - (clamp(T, 0, 100) / 100) * plot.h;
    const yToTemp = (py) => clamp(Math.round(((plot.y0 + plot.h - py) / plot.h) * 100), 5, 98);
    const tToX = (t) => plot.x0 + (t / tMax) * plot.w;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hT0 = ctx.handle(handleLayer, plot.x0, tempToY(T0), {
      color: "var(--de-coral)", r: 13, hitR: 26, label: "T₀", pulse: true,
      attrs: { "aria-label": "Drag starting cocoa temperature T0" },
      onDrag: { onMove: (_, py) => { T0 = yToTemp(py); ctx.sfx.tone(200 + T0 * 3.5, 0.05); render(); } },
    });

    const hEnv = ctx.handle(handleLayer, plot.x0 + plot.w, tempToY(Tenv), {
      color: "var(--de-blue)", r: 13, hitR: 26, label: "Air",
      attrs: { "aria-label": "Drag room ambient temperature" },
      onDrag: { onMove: (_, py) => { Tenv = clamp(yToTemp(py), 5, 45); ctx.sfx.tone(180 + Tenv * 4, 0.05); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      const gap0 = T0 - Tenv;
      const tHalf = Math.LN2 / k;
      const tempAt = (t) => Tenv + gap0 * Math.exp(-k * t);

      ctx.shape(drawLayer, "rect", {
        x: 16, y: 42, width: 130, height: 298, rx: 16,
        fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.3,
      });
      ctx.shape(drawLayer, "text", { x: 81, y: 70, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--de-ink)" }, "Cocoa Mug");
      ctx.shape(drawLayer, "text", { x: 81, y: 138, "text-anchor": "middle", "font-size": 46, fill: "var(--de-ink)" }, "☕");
      if (gap0 > 12) {
        const op = clamp(gap0 / 70, 0.25, 0.95);
        for (const sx of [66, 81, 96]) {
          ctx.shape(drawLayer, "path", {
            d: `M ${sx} 96 Q ${sx - 5} 86 ${sx} 78`, fill: "none", stroke: "var(--de-coral)",
            "stroke-width": 2.4, "stroke-linecap": "round", opacity: op.toFixed(2),
          });
        }
      }
      ctx.shape(drawLayer, "text", { x: 81, y: 186, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--de-coral)" }, `Start: ${T0}°C`);
      ctx.shape(drawLayer, "text", { x: 81, y: 214, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--de-blue)" }, `Room: ${Tenv}°C`);
      ctx.shape(drawLayer, "text", { x: 81, y: 256, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--de-muted)" }, "Gap halves every");
      ctx.shape(drawLayer, "text", { x: 81, y: 278, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--de-mint)" }, `${fmt(tHalf, 2)} min`);

      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 5, xLabel: "Minutes t", yLabel: "Temp (°C)" });

      const envY = tempToY(Tenv);
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: envY.toFixed(1), x2: plot.x0 + plot.w, y2: envY.toFixed(1), stroke: "var(--de-blue)", "stroke-width": 2.2, "stroke-dasharray": "7 5" });

      const pts = [];
      for (let i = 0; i <= 120; i++) {
        const ti = (i / 120) * tMax;
        pts.push([tToX(ti), tempToY(tempAt(ti))]);
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none", stroke: "var(--de-coral)", "stroke-width": 3.5, "stroke-linecap": "round",
      });

      for (let m = 1; m <= 3; m++) {
        const tm = m * tHalf;
        if (tm > tMax) break;
        const tx = tToX(tm);
        const tv = tempAt(tm);
        const ty = tempToY(tv);
        ctx.shape(drawLayer, "line", { x1: tx.toFixed(1), y1: ty.toFixed(1), x2: tx.toFixed(1), y2: envY.toFixed(1), stroke: "var(--de-mint)", "stroke-width": 1.8, "stroke-dasharray": "3 3" });
        ctx.shape(drawLayer, "circle", { cx: tx.toFixed(1), cy: ty.toFixed(1), r: 5, fill: "var(--de-mint)" });
        ctx.shape(drawLayer, "text", { x: tx.toFixed(1), y: (ty + (gap0 >= 0 ? -10 : 18)).toFixed(1), "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--de-mint)" }, `${fmt(tv, 0)}°`);
      }

      moveHandle(hT0, plot.x0, tempToY(T0));
      moveHandle(hEnv, plot.x0 + plot.w, envY);

      addReadout(ctx, [
        ["Start T₀ / Room", `${T0}°C / ${Tenv}°C`],
        ["Initial Gap ΔT₀", `${gap0 >= 0 ? "+" : ""}${gap0}°C`, "var(--de-coral)"],
        ["Gap Half-Time", `${fmt(tHalf, 2)} min`, "var(--de-mint)"],
        ["After 6 min", `${fmt(tempAt(6), 1)}°C`],
      ]);

      setStatus(ctx, `Gap ${gap0}°C halves every ${fmt(tHalf, 2)} min toward ${Tenv}°C`);
    }

    const kChips = ctx.chipGroup(
      [
        ["0.18", "Insulated k=0.18"],
        ["0.28", "Breeze k=0.28"],
        ["0.50", "Fan k=0.50"],
      ],
      "0.28",
      (v) => { k = Number(v); render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { T0 = 88; Tenv = 22; k = 0.28; kChips.setValue("0.28"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [kChips]);
    ctrlRow(ctx, [resetBtn]);
    render();
  }

  // 3. 7-12: Direction Arrow Fields
  function mountDirectionArrowFields(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Direction arrow slope field with paper boats following trajectories", "0 0 640 400");
    ctx.stage.append(svg);

    const EQNS = {
      x: { label: "dy/dx = x", fn: (x) => x },
      negY: { label: "dy/dx = −y", fn: (_, y) => -y },
      xMinusY: { label: "dy/dx = x − y", fn: (x, y) => x - y },
    };
    let eqKey = "xMinusY";
    let bx = -1.5, by = 1.2;
    let fleet = [];

    const plot = { x0: 54, y0: 28, w: 536, h: 334 };
    const xMin = -3, xMax = 3, yMin = -3, yMax = 3;
    const toPx = (x, y) => [
      plot.x0 + ((x - xMin) / (xMax - xMin)) * plot.w,
      plot.y0 + plot.h - ((y - yMin) / (yMax - yMin)) * plot.h,
    ];
    const toData = (px, py) => [
      clamp(Math.round((xMin + ((px - plot.x0) / plot.w) * (xMax - xMin)) * 10) / 10, -2.8, 2.8),
      clamp(Math.round((yMin + ((plot.y0 + plot.h - py) / plot.h) * (yMax - yMin)) * 10) / 10, -2.8, 2.8),
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hBoat = ctx.handle(handleLayer, ...toPx(bx, by), {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "⛵", pulse: true,
      attrs: { "aria-label": "Drag paper boat starting point (x0, y0)" },
      onDrag: {
        onMove: (px, py) => {
          [bx, by] = toData(px, py);
          ctx.sfx.tone(240 + (by + 3) * 35, 0.04);
          render();
        },
      },
    });

    function traceBoat(sx, sy) {
      const fn = EQNS[eqKey].fn;
      const run = (dir) => {
        const pts = [[sx, sy]];
        let cx = sx, cy = sy;
        const h = 0.04 * dir;
        for (let i = 0; i < 160; i++) {
          if (cx < xMin || cx > xMax || Math.abs(cy) > 10) break;
          cy = rk4Step((xx, s) => [fn(xx, s[0])], cx, [cy], h)[0];
          cx += h;
          pts.push([cx, cy]);
        }
        return pts;
      };
      return [...run(-1).reverse(), ...run(1).slice(1)].map(([x, y]) => toPx(x, y));
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 6, xLabel: "x", yLabel: "y" });
      const [ox, oy] = toPx(0, 0);
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: oy, x2: plot.x0 + plot.w, y2: oy, stroke: "var(--de-axis)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: plot.y0, x2: ox, y2: plot.y0 + plot.h, stroke: "var(--de-axis)", "stroke-width": 1.4 });

      const fn = EQNS[eqKey].fn;
      for (let ix = 0; ix <= 12; ix++) {
        const vx = xMin + (ix / 12) * (xMax - xMin);
        for (let iy = 0; iy <= 8; iy++) {
          const vy = yMin + (iy / 8) * (yMax - yMin);
          const m = fn(vx, vy);
          const ang = Math.atan(m);
          const [cx, cy] = toPx(vx, vy);
          const dx = Math.cos(ang) * 10, dy = -Math.sin(ang) * 10;
          ctx.shape(drawLayer, "line", {
            x1: (cx - dx).toFixed(1), y1: (cy - dy).toFixed(1),
            x2: (cx + dx).toFixed(1), y2: (cy + dy).toFixed(1),
            stroke: m > 0.05 ? "var(--de-mint)" : m < -0.05 ? "var(--de-blue)" : "var(--de-slope-tick)",
            "stroke-width": 1.8, "stroke-linecap": "round", opacity: 0.72,
          });
        }
      }

      for (const [fx, fy] of fleet) {
        const d = buildClippedPath(traceBoat(fx, fy), plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h, 80);
        if (d) ctx.shape(drawLayer, "path", { d, fill: "none", stroke: "var(--de-blue)", "stroke-width": 2, opacity: 0.55 });
      }

      const mainD = buildClippedPath(traceBoat(bx, by), plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h, 80);
      if (mainD) ctx.shape(drawLayer, "path", { d: mainD, fill: "none", stroke: "var(--de-amber)", "stroke-width": 3.8 });

      moveHandle(hBoat, ...toPx(bx, by));
      const slope = fn(bx, by);
      addReadout(ctx, [
        ["Equation", EQNS[eqKey].label],
        ["Boat (x₀, y₀)", `(${fmt(bx, 1)}, ${fmt(by, 1)})`, "var(--de-amber)"],
        ["Arrow Slope", fmt(slope, 2), slope >= 0 ? "var(--de-mint)" : "var(--de-blue)"],
      ]);
      setStatus(ctx, `${EQNS[eqKey].label} · Slope at boat = ${fmt(slope, 2)}`);
    }

    const eqChips = ctx.chipGroup(
      [
        ["x", "dy/dx = x"],
        ["negY", "dy/dx = −y"],
        ["xMinusY", "dy/dx = x − y"],
      ],
      eqKey,
      (v) => { eqKey = v; render(); },
    );

    const fleetBtn = ctx.btn("⛵ Drop Fleet", () => {
      fleet = [[-2, -2], [-2, 0], [-2, 2], [0, -1.5], [0, 1.5]];
      ctx.sfx.chime();
      render();
    }, { primary: true });

    const resetBtn = ctx.btn("↺ Clear", () => {
      fleet = [];
      bx = -1.5; by = 1.2;
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [eqChips]);
    ctrlRow(ctx, [fleetBtn, resetBtn]);
    render();
  }

  // 4. 7-12: Euler Step-by-Step Hops
  function mountEulerStepHops(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Frog hopping along Euler tangent steps vs smooth exponential curve", "0 0 640 400");
    ctx.stage.append(svg);

    let dx = 0.5;
    let y0 = 1.0;
    let hopsShown = 4;
    const xMax = 3.0;

    const plot = { x0: 62, y0: 34, w: 540, h: 310 };
    const xToPx = (x) => plot.x0 + (x / xMax) * plot.w;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const yMax = 8.5;
    const yToPy = (y) => plot.y0 + plot.h - (clamp(y, 0, yMax) / yMax) * (plot.h - 14);
    const pyToY = (py) => clamp(Math.round(((plot.y0 + plot.h - py) / (plot.h - 14)) * yMax * 10) / 10, 0.4, 2.2);

    const hStart = ctx.handle(handleLayer, plot.x0, yToPy(y0), {
      color: "var(--de-mint)", r: 13, hitR: 26, label: "🐸", pulse: true,
      attrs: { "aria-label": "Drag starting lily pad y0" },
      onDrag: { onMove: (_, py) => { y0 = pyToY(py); ctx.sfx.tone(240 + y0 * 80, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 5, xLabel: "x ∈ [0, 3]", yLabel: "Height y" });

      // Exact curve y = y0 e^(0.65 x)
      const k = 0.65;
      const exPts = [];
      for (let i = 0; i <= 100; i++) {
        const xi = (i / 100) * xMax;
        exPts.push([xToPx(xi), yToPy(y0 * Math.exp(k * xi))]);
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(exPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.4,
      });

      const totalHops = Math.round(xMax / dx);
      hopsShown = clamp(hopsShown, 1, totalHops);
      const hopPts = [[xToPx(0), yToPy(y0)]];
      let yn = y0;
      for (let i = 1; i <= hopsShown; i++) {
        yn = yn + k * yn * dx;
        hopPts.push([xToPx(i * dx), yToPy(yn)]);
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(hopPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none", stroke: "var(--de-coral)", "stroke-width": 3, "stroke-dasharray": "6 3",
      });
      for (const [px, py] of hopPts) {
        ctx.shape(drawLayer, "circle", { cx: px.toFixed(1), cy: py.toFixed(1), r: 5, fill: "var(--de-coral)", stroke: "var(--de-panel)", "stroke-width": 1.6 });
      }
      const [fx, fy] = hopPts[hopPts.length - 1];
      ctx.shape(drawLayer, "text", { x: fx.toFixed(1), y: Math.max(plot.y0 + 24, fy - 12).toFixed(1), "text-anchor": "middle", "font-size": 20, fill: "var(--de-ink)" }, "🐸");

      moveHandle(hStart, plot.x0, yToPy(y0));
      const exactAtCur = y0 * Math.exp(k * hopsShown * dx);
      addReadout(ctx, [
        ["Hop Δx", `${dx} (${hopsShown}/${totalHops})`],
        ["Frog y", fmt(yn, 2), "var(--de-coral)"],
        ["Smooth y", fmt(exactAtCur, 2), "var(--de-mint)"],
      ]);
      setStatus(ctx, `Hop ${hopsShown}/${totalHops} · Gap = ${fmt(Math.abs(exactAtCur - yn), 2)}`);
    }

    const hopBtn = ctx.btn("🐸 Next Hop", () => {
      const total = Math.round(xMax / dx);
      hopsShown = hopsShown < total ? hopsShown + 1 : 1;
      ctx.sfx.tone(260 + hopsShown * 35, 0.06);
      render();
    }, { primary: true });

    const dxChips = ctx.chipGroup(
      [
        ["1", "Δx = 1.0"],
        ["0.5", "Δx = 0.5"],
        ["0.25", "Δx = 0.25"],
      ],
      "0.5",
      (v) => { dx = Number(v); hopsShown = Math.round(xMax / dx); render(); },
    );

    const resetBtn = ctx.btn("↺ Reset", () => { dx = 0.5; y0 = 1.0; hopsShown = 4; dxChips.setValue("0.5"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [dxChips]);
    ctrlRow(ctx, [hopBtn, resetBtn]);
    render();
  }

  // 5. HS (Preserved in U2): Logistic S-Curve & Capacity K
  function mountLogisticCarryingCap(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Logistic S-curve with draggable carrying capacity K and start population P0", "0 0 640 400");
    ctx.stage.append(svg);

    let K = 100;
    let P0 = 8;
    let r = 0.7;

    const plot = { x0: 66, y0: 32, w: 516, h: 312 };
    const tMax = 10;
    const pMax = 140;
    const pToY = (p) => plot.y0 + plot.h - (clamp(p, 0, pMax) / pMax) * (plot.h - 14);
    const yToP = (py) => clamp(Math.round(((plot.y0 + plot.h - py) / (plot.h - 14)) * pMax), 4, 132);
    const tToX = (t) => plot.x0 + (t / tMax) * plot.w;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hP0 = ctx.handle(handleLayer, plot.x0, pToY(P0), {
      color: "var(--de-mint)", r: 13, hitR: 26, label: "P₀", pulse: true,
      attrs: { "aria-label": "Drag initial population P0" },
      onDrag: { onMove: (_, py) => { P0 = yToP(py); ctx.sfx.tone(240 + P0 * 2, 0.05); render(); } },
    });

    const hK = ctx.handle(handleLayer, plot.x0 + plot.w, pToY(K), {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "K",
      attrs: { "aria-label": "Drag carrying capacity K" },
      onDrag: { onMove: (_, py) => { K = clamp(yToP(py), 40, 125); ctx.sfx.tone(200 + K * 2, 0.05); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      const popAt = (t) => K / (1 + ((K - P0) / P0) * Math.exp(-r * t));

      drawPlotAxes(ctx, drawLayer, plot, { xCols: 5, yRows: 5, xLabel: "Years t", yLabel: "🐟 Fish P(t)" });

      const yK = pToY(K);
      const yHalf = pToY(K / 2);

      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: yK.toFixed(1), x2: plot.x0 + plot.w, y2: yK.toFixed(1), stroke: "var(--de-amber)", "stroke-width": 2.4, "stroke-dasharray": "8 5" });
      ctx.shape(drawLayer, "text", { x: plot.x0 + plot.w - 10, y: (yK - 8).toFixed(1), "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: "var(--de-amber)" }, `Ceiling K = ${K}`);

      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: yHalf.toFixed(1), x2: plot.x0 + plot.w, y2: yHalf.toFixed(1), stroke: "var(--de-violet)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });
      ctx.shape(drawLayer, "text", { x: plot.x0 + 12, y: (yHalf - 6).toFixed(1), "font-size": 11.5, "font-weight": 800, fill: "var(--de-violet)" }, `K/2 = ${fmt(K / 2, 0)} (fastest growth!)`);

      const pts = [];
      for (let i = 0; i <= 140; i++) {
        const ti = (i / 140) * tMax;
        pts.push([tToX(ti), pToY(popAt(ti))]);
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.8, "stroke-linecap": "round",
      });

      let tInflect = null;
      if (P0 < K / 2) {
        tInflect = Math.log((K - P0) / P0) / r;
        if (tInflect >= 0 && tInflect <= tMax) {
          const ix = tToX(tInflect);
          const iy = yHalf;
          ctx.shape(drawLayer, "circle", { cx: ix.toFixed(1), cy: iy.toFixed(1), r: 7, fill: "var(--de-violet)", stroke: "var(--de-panel)", "stroke-width": 2 });
          ctx.shape(drawLayer, "text", {
            x: clamp(ix + 10, plot.x0 + 10, plot.x0 + plot.w - 95).toFixed(1), y: (iy + 18).toFixed(1),
            "font-size": 12, "font-weight": 800, fill: "var(--de-violet)",
          }, `Peak @ t=${fmt(tInflect, 1)}`);
        }
      }

      moveHandle(hP0, plot.x0, pToY(P0));
      moveHandle(hK, plot.x0 + plot.w, yK);

      const peakSpeed = (r * K) / 4;
      addReadout(ctx, [
        ["Capacity K / Start P₀", `${K} / ${P0}`],
        ["Max Speed (at K/2)", `${fmt(peakSpeed, 1)} /yr`, "var(--de-violet)"],
        ["Inflection Time", tInflect !== null ? `t = ${fmt(tInflect, 2)}` : P0 > K ? "Overshoot ⬇" : "Past K/2"],
        ["End P(10)", fmt(popAt(10), 1), "var(--de-mint)"],
      ]);

      setStatus(ctx, P0 > K ? `Overshoot P₀=${P0} > K=${K}: pond shrinks back to K` : `Peak speed ${fmt(peakSpeed, 1)}/yr hits right at K/2 = ${fmt(K / 2, 0)}`);
    }

    const rChips = ctx.chipGroup(
      [
        ["0.4", "r = 0.4"],
        ["0.7", "r = 0.7"],
        ["1.1", "r = 1.1"],
      ],
      "0.7",
      (v) => { r = Number(v); render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { K = 100; P0 = 8; r = 0.7; rChips.setValue("0.7"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [rChips, resetBtn]);
    render();
  }

  // 6. 7-12: Damped Swing Fade
  function mountDampedSwingFade(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Playground swing amplitude fading exponentially under air drag", "0 0 640 400");
    ctx.stage.append(svg);

    let theta0 = 0.85;
    let b = 0.28;
    const w = 2.8;
    const tMax = 8.0;
    const plot = { x0: 58, y0: 42, w: 540, h: 294 };
    const tToX = (t) => plot.x0 + (t / tMax) * plot.w;
    const yMid = plot.y0 + plot.h / 2;
    const thToY = (th) => yMid - th * 115;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hInit = ctx.handle(handleLayer, plot.x0, thToY(theta0), {
      color: "var(--de-mint)", r: 13, hitR: 26, label: "θ₀", pulse: true,
      attrs: { "aria-label": "Drag starting swing angle theta0" },
      onDrag: { onMove: (_, py) => { theta0 = clamp(Math.round(((yMid - py) / 115) * 20) / 20, 0.2, 1.1); ctx.sfx.tone(240 + theta0 * 140, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 8, yRows: 4, xLabel: "Time t (s)", yLabel: "Swing Angle θ(t)" });
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: yMid, x2: plot.x0 + plot.w, y2: yMid, stroke: "var(--de-axis)", "stroke-width": 1.4 });

      const topEnv = [], botEnv = [], curve = [];
      for (let i = 0; i <= 160; i++) {
        const ti = (i / 160) * tMax;
        const env = theta0 * Math.exp(-b * ti);
        topEnv.push([tToX(ti), thToY(env)]);
        botEnv.push([tToX(ti), thToY(-env)]);
        curve.push([tToX(ti), thToY(env * Math.cos(w * ti))]);
      }
      for (const arr of [topEnv, botEnv]) {
        ctx.shape(drawLayer, "path", {
          d: buildClippedPath(arr, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
          fill: "none", stroke: "var(--de-amber)", "stroke-width": 2, "stroke-dasharray": "5 4",
        });
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(curve, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none", stroke: "var(--de-blue)", "stroke-width": 3.4,
      });

      moveHandle(hInit, plot.x0, thToY(theta0));
      const tHalf = Math.LN2 / Math.max(0.05, b);
      addReadout(ctx, [
        ["Start Angle θ₀", `${fmt(theta0, 2)} rad`, "var(--de-mint)"],
        ["Drag Rate b", fmt(b, 2), "var(--de-amber)"],
        ["Height Halves Every", `${fmt(tHalf, 2)} s`, "var(--de-blue)"],
      ]);
      setStatus(ctx, `Exponential envelope shrinks swing height by half every ${fmt(tHalf, 2)} s`);
    }

    const bChips = ctx.chipGroup(
      [
        ["0.14", "🍃 Light Air (0.14)"],
        ["0.28", "💨 Breeze (0.28)"],
        ["0.65", "🍯 Thick Drag (0.65)"],
      ],
      "0.28",
      (v) => { b = Number(v); render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { theta0 = 0.85; b = 0.28; bChips.setValue("0.28"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [bChips, resetBtn]);
    render();
  }

  // 7. 7-12: Predator-Prey Meadow Loop
  function mountPredatorPreyLoop(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Rabbit and fox population waves showing predator lag", "0 0 640 400");
    ctx.stage.append(svg);

    let r0 = 7.0;
    let alpha = 1.1;
    const beta = 0.4, delta = 0.1, gamma = 0.4;
    const plot = { x0: 58, y0: 40, w: 540, h: 300 };
    const tMax = 18;
    const yMax = 13;
    const tToX = (t) => plot.x0 + (t / tMax) * plot.w;
    const vToY = (v) => plot.y0 + plot.h - (clamp(v, 0, yMax) / yMax) * (plot.h - 14);
    const yToR0 = (py) => clamp(Math.round(((plot.y0 + plot.h - py) / (plot.h - 14)) * yMax * 10) / 10, 1.5, 11.5);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hR0 = ctx.handle(handleLayer, plot.x0, vToY(r0), {
      color: "var(--de-mint)", r: 13, hitR: 26, label: "R₀", pulse: true,
      attrs: { "aria-label": "Drag starting rabbit population R0" },
      onDrag: { onMove: (_, py) => { r0 = yToR0(py); ctx.sfx.tone(240 + r0 * 20, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 5, xLabel: "Seasons t", yLabel: "Animals" });

      let r = r0, f = 2.0;
      const dt = 0.05;
      const steps = Math.round(tMax / dt);
      const rPts = [[tToX(0), vToY(r)]];
      const fPts = [[tToX(0), vToY(f)]];
      let rPeakT = 0, rPeakV = r, fPeakT = 0, fPeakV = f;
      for (let i = 1; i <= steps; i++) {
        [r, f] = rk4Step((_, [rr, ff]) => [alpha * rr - beta * rr * ff, delta * rr * ff - gamma * ff], 0, [r, f], dt);
        r = clamp(r, 0.05, 18); f = clamp(f, 0.05, 18);
        const t = i * dt;
        rPts.push([tToX(t), vToY(r)]);
        fPts.push([tToX(t), vToY(f)]);
        if (r > rPeakV && t < 12) { rPeakV = r; rPeakT = t; }
        if (f > fPeakV && t < 12) { fPeakV = f; fPeakT = t; }
      }

      ctx.shape(drawLayer, "path", { d: buildClippedPath(rPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.4 });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(fPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-coral)", "stroke-width": 3.4 });

      D.callout(ctx, drawLayer, plot.x0 + plot.w - 86, plot.y0 + 26, "🐇 Rabbits  |  🦊 Foxes", { fontSize: 11.5 });

      moveHandle(hR0, plot.x0, vToY(r0));
      addReadout(ctx, [
        ["Start Rabbits R₀", fmt(r0, 1), "var(--de-mint)"],
        ["Rabbit / Fox Peak", `${fmt(rPeakV, 1)} / ${fmt(fPeakV, 1)}`],
        ["Fox Peak Lag", `+${fmt(Math.max(0, fPeakT - rPeakT), 1)} seasons`, "var(--de-coral)"],
      ]);
      setStatus(ctx, `Foxes peak ~${fmt(Math.abs(fPeakT - rPeakT), 1)} seasons after rabbits!`);
    }

    const aChips = ctx.chipGroup(
      [
        ["0.75", "Slow Clover (0.75)"],
        ["1.1", "Normal (1.1)"],
        ["1.5", "Lush Clover (1.5)"],
      ],
      "1.1",
      (v) => { alpha = Number(v); render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { r0 = 7.0; alpha = 1.1; aChips.setValue("1.1"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [aChips, resetBtn]);
    render();
  }

  // 8. 7-12: Resonance Push Timing
  function mountResonancePushTiming(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Swing pushed at variable frequency omega showing resonance amplitude peak", "0 0 640 400");
    ctx.stage.append(svg);

    const w0 = 2.0;
    const zeta = 0.08;
    let omega = 2.0;

    const plot = { x0: 58, y0: 92, w: 540, h: 250 };
    const tMax = 18;
    const yMid = plot.y0 + plot.h / 2;
    const wToX = (w) => 176 + ((w - 0.8) / 2.4) * 360;
    const xToW = (px) => clamp(Math.round((0.8 + ((px - 176) / 360) * 2.4) * 20) / 20, 0.8, 3.2);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hOmega = ctx.handle(handleLayer, wToX(omega), 46, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "ω", pulse: true,
      attrs: { "aria-label": "Drag push frequency omega" },
      onDrag: { onMove: (px) => { omega = xToW(px); ctx.sfx.tone(200 + omega * 85, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", {
        x: 58, y: 20, width: 540, height: 52, rx: 14, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.3,
      });
      ctx.shape(drawLayer, "text", { x: 74, y: 51, "font-size": 13, "font-weight": 800, fill: "var(--de-amber)" }, `Push ω = ${fmt(omega, 2)}`);
      ctx.shape(drawLayer, "line", { x1: 176, y1: 46, x2: 536, y2: 46, stroke: "var(--de-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: wToX(w0), y1: 32, x2: wToX(w0), y2: 60, stroke: "var(--de-mint)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "text", { x: 586, y: 51, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--de-mint)" }, `ω₀ = ${w0}`);

      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 4, xLabel: "Time t (s)", yLabel: "Swing Height x(t)" });
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: yMid, x2: plot.x0 + plot.w, y2: yMid, stroke: "var(--de-axis)", "stroke-width": 1.4 });

      let x = 0, v = 0, maxAmp = 0;
      const dt = 0.04;
      const steps = Math.round(tMax / dt);
      const pts = [];
      for (let i = 0; i <= steps; i++) {
        const t = i * dt;
        pts.push([plot.x0 + (t / tMax) * plot.w, yMid - clamp(x, -2.5, 2.5) * 44]);
        maxAmp = Math.max(maxAmp, Math.abs(x));
        [x, v] = rk4Step((tt, [xx, vv]) => [vv, Math.cos(omega * tt) - 2 * zeta * w0 * vv - w0 * w0 * xx], t, [x, v], dt);
      }
      const nearRes = Math.abs(omega - w0) < 0.12;
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none", stroke: nearRes ? "var(--de-coral)" : "var(--de-blue)", "stroke-width": 3.2,
      });

      moveHandle(hOmega, wToX(omega), 46);
      addReadout(ctx, [
        ["Push vs Natural", `${fmt(omega, 2)} vs ${w0}`],
        ["Peak Swing", fmt(maxAmp, 2), nearRes ? "var(--de-coral)" : "var(--de-blue)"],
        ["Timing", nearRes ? "Resonance! 🚀" : Math.abs(omega - w0) < 0.35 ? "Beats 〰️" : "Out of Sync"],
      ]);
      setStatus(ctx, nearRes ? "Resonance! Pushing in sync at ω = ω₀ builds giant swings!" : `Push ω = ${fmt(omega, 2)} · Peak height = ${fmt(maxAmp, 2)}`, nearRes ? "good" : "");
    }

    const freqChips = ctx.chipGroup(
      [
        ["1.2", "Too Slow (1.2)"],
        ["2", "In Sync (2.0)"],
        ["2.9", "Too Fast (2.9)"],
      ],
      "2",
      (v) => { omega = Number(v); render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { omega = 2.0; freqChips.setValue("2"); ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [freqChips, resetBtn]);
    render();
  }

  S.registerUnit("differential_equations", "u2-rates-and-steps", [
    {
      id: "compound-doubling-time",
      tier: "7-12",
      icon: "🐇",
      title: "Doubling Time & Half-Life",
      prompt: "Drag rate r and scrub time t! See why doubling time stays locked like clockwork.",
      speech: {
        en: "Drag the rate and scrub time! Watch doubling time stay constant across every step.",
        fr: "Fais glisser le taux et le temps ! Le temps de doublement reste constant.",
        zh: "拖动增长率并滑动时间！看看翻倍或减半的时间为什么一直不变。",
        yue: "拖動增長率同滑動時間！睇下翻倍或者減半嘅時間點解一直唔變。",
      },
      biggerIdea: {
        summary: "In steady proportional growth, it takes the very same wait to grow from 1 bunny to 2 as it does from 4 bunnies to 8. Half-life works the same clockwork way in reverse!",
        formula: "y(t) = y₀ e^{±rt},   T₂ = T_{1/2} = ln(2)/r ≈ 70 / r%",
        note: "Because ln(2) ≈ 0.693, dividing 70 by the percentage rate r% gives a fast mental estimate.",
      },
      mount: mountCompoundDoublingTime,
    },
    {
      id: "cooling-cocoa",
      tier: "7-12",
      icon: "☕",
      title: "Newton's Cooling Cocoa",
      prompt: "Drag cocoa start temp and room air! Watch the warm gap halve step by step.",
      speech: {
        en: "Drag the hot cocoa and room temperature! Watch the heat gap shrink toward the room.",
        fr: "Fais glisser la température du chocolat chaud et de la pièce !",
        zh: "拖动热可可和室温！看看温差怎样一步步减半，慢慢接近室温。",
        yue: "拖動熱朱古力同室溫！睇下溫差點樣一步步減半，慢慢接近室溫。",
      },
      biggerIdea: {
        summary: "A steaming mug of cocoa cools fastest when it is much hotter than the cozy room around it. As its warmth leaks out, the temperature gap shrinks softly toward room temperature.",
        formula: "dT/dt = −k(T − T_env)   ⇒   T(t) = T_env + (T₀ − T_env)e^{−kt}",
        note: "Every cooling half-time T_{1/2} = ln(2)/k cuts the remaining temperature difference (T − T_env) in half.",
      },
      mount: mountCoolingCocoa,
    },
    {
      id: "direction-arrow-fields",
      tier: "7-12",
      icon: "⛵",
      title: "Direction Arrow Fields",
      prompt: "Drag your paper boat anywhere and tap Drop Fleet! Every arrow points the slope dy/dx.",
      speech: {
        en: "Drag your paper boat across the arrow field! Every tiny arrow shows the slope right at that spot.",
        fr: "Fais glisser ton bateau en papier sur le champ de flèches pour suivre les pentes !",
        zh: "把纸船拖到方向场的任意位置！每个小箭头都指出那里的斜率方向。",
        yue: "將紙船拖到方向場嘅任何位置！每個小箭嘴都指出嗰度嘅斜率方向。",
      },
      biggerIdea: {
        summary: "Even before solving an equation with formulas, a direction field draws a compass at every point (x, y). Sail through the arrows and the solution curve sketches itself!",
        formula: "dy/dx = f(x, y)",
        note: "Notice how changing the starting point (x₀, y₀) selects a different curve in the same family.",
      },
      mount: mountDirectionArrowFields,
    },
    {
      id: "euler-step-hops",
      tier: "7-12",
      icon: "🐸",
      title: "Euler Step-by-Step Hops",
      prompt: "Shrink hop size Δx and drag start y₀! Watch frog tangent hops hug the smooth curve.",
      speech: {
        en: "Shrink hop width delta x and drag the frog's starting pad! Shorter hops stay closer to the smooth curve.",
        fr: "Réduis le pas delta x de la grenouille pour suivre la courbe exacte !",
        zh: "调小青蛙每次跳跃的步长 Δx 并拖动起点！步子越小，折线就越贴近光滑曲线。",
        yue: "調細青蛙每次跳躍嘅步長 Δx 同拖動起點！步子越細，折線就越貼近光滑曲線。",
      },
      biggerIdea: {
        summary: "Each hop looks at the arrow beneath the frog's feet and leaps straight ahead by Δx. Cutting the hop size in half cuts the drift error roughly in half too!",
        formula: "y_{n+1} = y_n + f(x_n, y_n) Δx",
        note: "Because exponential curves bend upward, straight tangent hops always land slightly underneath.",
      },
      mount: mountEulerStepHops,
    },
    {
      id: "logistic-carrying-cap",
      tier: "hs",
      icon: "🐟",
      title: "Logistic S-Curve & Capacity K",
      prompt: "Drag the capacity ceiling K and start P₀! Spot where the S-curve grows fastest.",
      speech: {
        en: "Drag carrying capacity K and start P zero! Find where the S-curve grows fastest.",
        fr: "Fais glisser la capacité limite K et le départ P zéro sur la courbe en S.",
        zh: "拖动环境承载力 K 和起始数量 P₀，找出 S 形曲线增长最快的拐点。",
        yue: "拖動環境承載力 K 同起始數量 P₀，搵出 S 形曲線增長最快嘅拐點。",
      },
      biggerIdea: {
        summary: "Fish in a woodland pond multiply swiftly while the water is roomy, then gently slow down as food and space fill up. Growth is liveliest right at half the pond's capacity!",
        formula: "dP/dt = rP(1 − P/K),   max dP/dt = rK/4 at P = K/2",
        note: "If P₀ starts above K, the factor (1 − P/K) turns negative and population declines down toward K.",
      },
      mount: mountLogisticCarryingCap,
    },
    {
      id: "damped-swing-fade",
      tier: "7-12",
      icon: "🎢",
      title: "Damped Swing Fade",
      prompt: "Pull the swing angle θ₀ and pick air drag! Watch the height shrink inside an exponential envelope.",
      speech: {
        en: "Pull the starting swing angle and switch air drag! Watch the orange envelope squeeze the waves.",
        fr: "Tire l'angle initial de la balançoire et observe l'enveloppe exponentielle décroître !",
        zh: "拖动秋千的初始角度并切换空气阻力，看看橙色指数包络线怎样把摆幅慢慢收小。",
        yue: "拖動鞦韆嘅初始角度同切換空氣阻力，睇下橙色指數包絡線點樣將擺幅慢慢收細。",
      },
      biggerIdea: {
        summary: "Friction does not stop a swing in a straight line—it trims a fixed fraction off each swing, creating a graceful decaying curve wrapped tightly around the oscillations.",
        formula: "θ(t) ≈ θ₀ e^{−bt} cos(ωt)",
        note: "Doubling the drag rate b cuts the amplitude half-life in half.",
      },
      mount: mountDampedSwingFade,
    },
    {
      id: "predator-prey-loop",
      tier: "7-12",
      icon: "🦊",
      title: "Predator-Prey Meadow Loop",
      prompt: "Drag starting bunnies R₀ and clover speed! Watch fox peaks always trail behind bunny peaks.",
      speech: {
        en: "Drag starting rabbits and clover speed! Watch why fox waves always peak just after rabbit waves.",
        fr: "Fais glisser les lapins initiaux et observe le décalage du pic des renards !",
        zh: "拖动兔子的初始数量和三叶草生长速度，看看狐狸数量的高峰为什么总比兔子晚一步。",
        yue: "拖動兔仔嘅初始數量同三葉草生長速度，睇下狐狸數量嘅高峰點解總係比兔仔遲一步。",
      },
      biggerIdea: {
        summary: "Foxes cannot multiply until rabbits are already abundant, and rabbits cannot rebound until foxes become scarce. That cause-and-effect lag locks the two curves out of phase!",
        formula: "R' = αR − βRF,   F' = δRF − γF",
        note: "In real ecosystems, seasonal weather and shelter also soften sharp population swings.",
      },
      mount: mountPredatorPreyLoop,
    },
    {
      id: "resonance-push-timing",
      tier: "7-12",
      icon: "⚡",
      title: "Resonance Push Timing",
      prompt: "Drag push frequency ω right onto natural beat ω₀ = 2.0 and watch swing height soar!",
      speech: {
        en: "Drag the push frequency onto natural frequency two point zero! Matching the swing's rhythm makes energy stack up.",
        fr: "Aligne la fréquence de poussée sur la fréquence naturelle pour déclencher la résonance !",
        zh: "把推秋千的频率 ω 拖到和固有频率 ω₀ 一致，看看每次顺势用力怎样让高度飙升！",
        yue: "將推鞦韆嘅頻率 ω 拖到同固有頻率 ω₀ 一致，睇下每次順勢用力點樣令高度飆升！",
      },
      biggerIdea: {
        summary: "Push a swing at random times and you end up fighting your own motion. Match the swing's natural beat ω = ω₀ and every tiny nudge adds smoothly to the last!",
        formula: "x'' + 2ζω₀ x' + ω₀² x = cos(ωt)   (peak at ω ≈ ω₀)",
        note: "Near ω₀ without exact match, the wave pulses in slow 'beats' as pushes drift in and out of phase.",
      },
      mount: mountResonancePushTiming,
    },
  ]);
})();
