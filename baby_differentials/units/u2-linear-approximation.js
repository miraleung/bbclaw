/* Unit 2 (Ages 7–12): Secants, Strips & Chain Gears (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyDiffKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, callout } = K;

  // 2.1 (Preserved): Selectable Curves Lab
  function mountSelectableCurves(ctx) {
    const svg = ctx.svg("Tangent differential across four classic curves", "0 0 640 400");
    ctx.stage.append(svg);

    const curves = {
      sq: { name: "x²", fn: (x) => x * x, df: (x) => 2 * x, formula: "dy = 2x dx", xMin: -1.5, xMax: 2.5, yMin: -0.5, yMax: 6.5, x0: 1.2, dx: 0.6 },
      sin: { name: "sin x", fn: (x) => Math.sin(x), df: (x) => Math.cos(x), formula: "dy = cos(x) dx", xMin: -0.4, xMax: 6.4, yMin: -1.5, yMax: 1.6, x0: 0.8, dx: 0.7 },
      exp: { name: "eˣ", fn: (x) => Math.exp(x), df: (x) => Math.exp(x), formula: "dy = eˣ dx", xMin: -1.0, xMax: 2.1, yMin: 0, yMax: 8.2, x0: 0.8, dx: 0.55 },
      sqrt: { name: "√x", fn: (x) => Math.sqrt(Math.max(0.01, x)), df: (x) => 0.5 / Math.sqrt(Math.max(0.01, x)), formula: "dy = (1 / 2√x) dx", xMin: 0, xMax: 5.5, yMin: 0, yMax: 2.8, x0: 1.0, dx: 1.2 },
    };

    let activeKey = "sin";
    let x0 = curves[activeKey].x0;
    let dx = curves[activeKey].dx;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function mapping() {
      const c = curves[activeKey];
      return {
        toPx: (x) => 76 + ((x - c.xMin) / (c.xMax - c.xMin)) * 504,
        toPy: (y) => 342 - ((y - c.yMin) / (c.yMax - c.yMin)) * 290,
        fromPx: (px) => c.xMin + ((px - 76) / 504) * (c.xMax - c.xMin),
      };
    }

    const h0 = ctx.handle(handleLayer, 200, 200, {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "x₀",
      pulse: true,
      attrs: { "aria-label": "Drag base point x0" },
      onDrag: {
        onMove: (px) => {
          const c = curves[activeKey];
          const { fromPx } = mapping();
          const minX = activeKey === "sqrt" ? 0.25 : c.xMin + 0.2;
          const next = clamp(Math.round(fromPx(px) * 20) / 20, minX, c.xMax - 0.35);
          if (next !== x0) {
            x0 = next;
            dx = clamp(dx, minX - x0, c.xMax - x0);
            ctx.sfx.tone(260 + Math.abs(c.df(x0)) * 90, 0.06);
            render();
          }
        },
      },
    });

    const h1 = ctx.handle(handleLayer, 280, 200, {
      color: "#d97706",
      r: 12,
      hitR: 24,
      label: "+",
      attrs: { "aria-label": "Drag offset point x0 plus dx" },
      onDrag: {
        onMove: (px) => {
          const c = curves[activeKey];
          const { fromPx } = mapping();
          const minX = activeKey === "sqrt" ? 0.15 : c.xMin + 0.1;
          const target = clamp(Math.round(fromPx(px) * 20) / 20, minX, c.xMax - 0.1);
          const nextDx = Math.round((target - x0) * 20) / 20;
          if (nextDx !== dx) {
            dx = nextDx;
            ctx.sfx.tone(330 + Math.abs(dx) * 80, 0.06);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const c = curves[activeKey];
      const { toPx, toPy } = mapping();

      ctx.shape(plotLayer, "rect", { x: 76, y: 52, width: 504, height: 290, rx: 10, fill: "var(--d-card)", stroke: "var(--d-line)" });
      if (c.yMin <= 0 && c.yMax >= 0) ctx.shape(plotLayer, "line", { x1: 76, y1: toPy(0), x2: 580, y2: toPy(0), stroke: "var(--d-axis)", "stroke-width": 1.6 });
      if (c.xMin <= 0 && c.xMax >= 0) ctx.shape(plotLayer, "line", { x1: toPx(0), y1: 52, x2: toPx(0), y2: 342, stroke: "var(--d-axis)", "stroke-width": 1.6 });

      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const xv = c.xMin + (i / 100) * (c.xMax - c.xMin);
        if (activeKey === "sqrt" && xv < 0.01) continue;
        pts.push([toPx(xv), clamp(toPy(c.fn(xv)), 52, 342)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });

      const y0 = c.fn(x0);
      const slope = c.df(x0);
      const dy = slope * dx;
      const est = y0 + dy;
      const x1 = x0 + dx;
      const actual = c.fn(x1);
      const deltaY = actual - y0;
      const err = actual - est;

      const span = (c.xMax - c.xMin) * 0.35;
      ctx.shape(plotLayer, "line", {
        x1: clamp(toPx(x0 - span), 76, 580),
        y1: clamp(toPy(y0 - slope * span), 52, 342),
        x2: clamp(toPx(x0 + span), 76, 580),
        y2: clamp(toPy(y0 + slope * span), 52, 342),
        stroke: "var(--d-amber)",
        "stroke-width": 2,
        "stroke-dasharray": "5 5",
        opacity: 0.6,
      });

      ctx.shape(plotLayer, "line", { x1: toPx(x0), y1: clamp(toPy(y0), 52, 342), x2: toPx(x1), y2: clamp(toPy(est), 52, 342), stroke: "var(--d-amber)", "stroke-width": 4.5 });
      ctx.shape(plotLayer, "line", { x1: toPx(x1), y1: clamp(toPy(est), 52, 342), x2: toPx(x1), y2: clamp(toPy(actual), 52, 342), stroke: "var(--d-red)", "stroke-width": 4.5 });
      ctx.shape(plotLayer, "circle", { cx: toPx(x1), cy: clamp(toPy(est), 52, 342), r: 5.5, fill: "var(--d-amber)" });
      ctx.shape(plotLayer, "text", { x: 92, y: 74, "font-size": 15, "font-weight": 900, fill: "var(--d-mint-ink)" }, `f(x) = ${c.name}  ·  ${c.formula}`);

      const h1x = toPx(x1);
      const h1y = clamp(toPy(actual), 52, 342);
      moveHandle(h0, toPx(x0), clamp(toPy(y0), 52, 342));
      moveHandle(h1, h1x, h1y);
      const lblY = h1y > 296 ? h1y - 28 : h1y + 34;
      ctx.shape(plotLayer, "text", { x: clamp(h1x, 108, 548), y: lblY, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--d-amber-ink)" }, "x+dx");

      ctx.status(`Curve ${c.name}: dy = ${fmt(dy, 3)} vs true Δy = ${fmt(deltaY, 3)} (gap ${fmt(err, 4)})`);
      addReadout(ctx, [
        ["Curve", `y = ${c.name}`, "var(--d-mint-ink)"],
        ["Point x₀, dx", `${fmt(x0, 2)}, ${fmt(dx, 2)}`],
        ["Slope f'(x₀)", fmt(slope, 3), "var(--d-amber-ink)"],
        ["Differential dy", fmt(dy, 3), "var(--d-sky-ink)"],
        ["Actual Δy", fmt(deltaY, 3), "var(--d-mint-ink)"],
        ["Error Δy − dy", fmt(err, 4), "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "sq", label: "x²" },
          { value: "sin", label: "sin x" },
          { value: "exp", label: "eˣ" },
          { value: "sqrt", label: "√x" },
        ],
        activeKey,
        (key) => { activeKey = key; x0 = curves[key].x0; dx = curves[key].dx; render(); },
      ),
    ]);

    render();
  }

  // 2.2 (Preserved): Error Propagation Box
  function mountErrorPropagationBox(ctx) {
    const svg = ctx.svg("Error propagation rectangle showing first-order strips and corner error", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 5.0;
    let y = 3.5;
    let dx = 1.2;
    let dy = 0.9;

    const ox = 92;
    const oy = 326;
    const sc = 46;

    const boxLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cornerBase = ctx.handle(handleLayer, ox + x * sc, oy - y * sc, {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "",
      attrs: { "aria-label": "Drag base width and height (x, y)" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round(((px - ox) / sc) * 10) / 10, 2.0, 7.5);
          const ny = clamp(Math.round(((oy - py) / sc) * 10) / 10, 1.5, 4.8);
          if (nx !== x || ny !== y) {
            x = nx;
            y = ny;
            ctx.sfx.tone(240 + x * 25, 0.06);
            render();
          }
        },
      },
    });

    const cornerTol = ctx.handle(handleLayer, ox + (x + dx) * sc, oy - (y + dy) * sc, {
      color: "#dc2626",
      r: 13,
      hitR: 24,
      label: "",
      pulse: true,
      attrs: { "aria-label": "Drag tolerance handle (dx, dy)" },
      onDrag: {
        onMove: (px, py) => {
          const ndx = clamp(Math.round((((px - ox) / sc) - x) * 20) / 20, 0.1, 2.2);
          const ndy = clamp(Math.round((((oy - py) / sc) - y) * 20) / 20, 0.1, 1.6);
          if (ndx !== dx || ndy !== dy) {
            dx = ndx;
            dy = ndy;
            ctx.sfx.tone(360 + (dx + dy) * 70, 0.06);
            render();
          }
        },
      },
    });

    function render() {
      boxLayer.replaceChildren();
      const wBase = x * sc;
      const hBase = y * sc;
      const wDx = dx * sc;
      const hDy = dy * sc;

      ctx.shape(boxLayer, "line", { x1: ox, y1: oy, x2: 586, y2: oy, stroke: "var(--d-axis)", "stroke-width": 2 });
      ctx.shape(boxLayer, "line", { x1: ox, y1: oy, x2: ox, y2: 38, stroke: "var(--d-axis)", "stroke-width": 2 });

      ctx.shape(boxLayer, "rect", { x: ox, y: oy - hBase, width: wBase, height: hBase, fill: "var(--d-mint-soft)", stroke: "var(--d-mint)", "stroke-width": 2.5 });
      ctx.shape(boxLayer, "text", { x: ox + wBase / 2, y: oy - hBase / 2 + 5, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--d-mint-ink)" }, `A = x·y = ${fmt(x * y, 2)}`);

      ctx.shape(boxLayer, "rect", { x: ox + wBase, y: oy - hBase, width: wDx, height: hBase, fill: "var(--d-sky-soft)", stroke: "var(--d-sky)", "stroke-width": 2 });
      if (wDx > 24) ctx.shape(boxLayer, "text", { x: ox + wBase + wDx / 2, y: oy - hBase / 2 + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--d-sky-ink)" }, "y·dx");

      ctx.shape(boxLayer, "rect", { x: ox, y: oy - hBase - hDy, width: wBase, height: hDy, fill: "var(--d-amber-soft)", stroke: "var(--d-amber)", "stroke-width": 2 });
      if (hDy > 20) ctx.shape(boxLayer, "text", { x: ox + wBase / 2, y: oy - hBase - hDy / 2 + 4, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--d-amber-ink)" }, "x·dy");

      ctx.shape(boxLayer, "rect", { x: ox + wBase, y: oy - hBase - hDy, width: wDx, height: hDy, fill: "var(--d-red-soft)", stroke: "var(--d-red)", "stroke-width": 2.5 });

      ctx.shape(boxLayer, "text", { x: ox + wBase / 2, y: oy + 22, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--d-mint-ink)" }, `x = ${fmt(x, 1)}`);
      ctx.shape(boxLayer, "text", { x: ox + wBase + wDx / 2, y: oy + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--d-sky-ink)" }, `+${fmt(dx, 2)}`);
      ctx.shape(boxLayer, "text", { x: ox - 12, y: oy - hBase / 2 + 4, "text-anchor": "end", "font-size": 13, "font-weight": 800, fill: "var(--d-mint-ink)" }, `y=${fmt(y, 1)}`);
      ctx.shape(boxLayer, "text", { x: ox - 12, y: oy - hBase - hDy / 2 + 4, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--d-amber-ink)" }, `+${fmt(dy, 2)}`);

      moveHandle(cornerBase, ox + wBase, oy - hBase);
      moveHandle(cornerTol, ox + wBase + wDx, oy - hBase - hDy);
      ctx.shape(boxLayer, "text", { x: ox + wBase - 28, y: oy - hBase + 26, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--d-mint-ink)" }, "(x,y)");
      ctx.shape(boxLayer, "text", { x: ox + wBase + wDx + 28, y: oy - hBase - hDy - 10, "text-anchor": "start", "font-size": 12, "font-weight": 800, fill: "var(--d-red-ink)" }, "+tol");

      const dA = y * dx + x * dy;
      const cornerErr = dx * dy;
      ctx.status(`First-order dA = ${fmt(dA, 2)} · Tiny red corner (dx)(dy) = ${fmt(cornerErr, 3)}`);
      addReadout(ctx, [
        ["Area A = xy", fmt(x * y, 2), "var(--d-mint-ink)"],
        ["Linear dA = y dx + x dy", fmt(dA, 3), "var(--d-sky-ink)"],
        ["Corner (dx)(dy)", fmt(cornerErr, 4), "var(--d-red-ink)"],
        ["Exact ΔA", fmt(dA + cornerErr, 3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Tight Tolerance (0.2)", () => { dx = 0.2; dy = 0.2; ctx.sfx.chime(); render(); }, { className: "diff-btn-mint" }),
      ctx.btn("Wide Tolerance (1.2)", () => { dx = 1.2; dy = 0.9; ctx.sfx.pop(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 2.3: Average vs Instant Zoom
  function mountAverageVsInstantZoom(ctx) {
    const svg = ctx.svg("Average speed over window versus instant tangent speed", "0 0 640 400");
    ctx.stage.append(svg);

    let t0 = 1.5;
    let dt = 2.0;
    const s = (t) => 0.38 * t * t + 0.5 * Math.sin(t * 1.4);
    const v = (t) => 0.76 * t + 0.7 * Math.cos(t * 1.4);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (t) => 78 + (t / 4.5) * 488;
    const toPy = (y) => 334 - clamp(y, 0, 8.2) * 33;

    const hT0 = ctx.handle(handleLayer, toPx(t0), toPy(s(t0)), {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "t₀",
      attrs: { "aria-label": "Drag start time t0" },
      onDrag: {
        onMove: (px) => {
          t0 = clamp(Math.round(((px - 78) / 488) * 4.5 * 20) / 20, 0.3, 3.6);
          dt = clamp(dt, 0.08, 4.3 - t0);
          ctx.sfx.tone(240 + t0 * 50, 0.05);
          render();
        },
      },
    });

    const hDt = ctx.handle(handleLayer, toPx(t0 + dt), toPy(s(t0 + dt)), {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "Δt",
      pulse: true,
      attrs: { "aria-label": "Drag window end t0 + dt" },
      onDrag: {
        onMove: (px) => {
          const t1 = clamp(Math.round(((px - 78) / 488) * 4.5 * 20) / 20, t0 + 0.08, 4.3);
          dt = clamp(Math.round((t1 - t0) * 20) / 20, 0.08, 3.2);
          ctx.sfx.tone(360 - dt * 40, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 64, y: 44, width: 516, height: 302, rx: 12, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(layer, "line", { x1: 78, y1: 334, x2: 566, y2: 334, stroke: "var(--d-axis)", "stroke-width": 2 });

      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const tv = (i / 80) * 4.5;
        pts.push([toPx(tv), toPy(s(tv))]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });

      const t1 = t0 + dt;
      const y0 = s(t0);
      const y1 = s(t1);
      const avg = safeDiv(y1 - y0, dt, v(t0));
      const inst = v(t0);

      // Shaded window [t0, t1]
      ctx.shape(layer, "rect", {
        x: toPx(t0),
        y: 52,
        width: Math.max(2, toPx(t1) - toPx(t0)),
        height: 282,
        fill: "var(--d-sky-soft)",
        opacity: 0.35,
      });

      // Instant tangent at t0
      ctx.shape(layer, "line", {
        x1: toPx(t0 - 0.8),
        y1: toPy(y0 - inst * 0.8),
        x2: toPx(t0 + 1.4),
        y2: toPy(y0 + inst * 1.4),
        stroke: "var(--d-amber)",
        "stroke-width": 3.5,
        "stroke-dasharray": "6 4",
      });

      // Secant average chord
      ctx.shape(layer, "line", {
        x1: toPx(t0),
        y1: toPy(y0),
        x2: toPx(t1),
        y2: toPy(y1),
        stroke: "var(--d-sky)",
        "stroke-width": 4.5,
      });

      callout(ctx, layer, 224, 68, `Avg Δs/Δt = ${fmt(avg, 2)}`, { fontSize: 12.5, color: "var(--d-sky-ink)" });
      callout(ctx, layer, 452, 68, `Instant ds/dt = ${fmt(inst, 2)}`, { fontSize: 12.5, color: "var(--d-amber-ink)" });

      moveHandle(hT0, toPx(t0), toPy(y0));
      moveHandle(hDt, toPx(t1), toPy(y1));

      const close = Math.abs(avg - inst) < 0.08;
      ctx.status(close ? "🎯 Tiny Δt! Average speed matches the instant tangent speed!" : "Drag Δt closer to t₀ to shrink the time window!", close ? "good" : "");
      addReadout(ctx, [
        ["Window Δt", `${fmt(dt, 2)} s`, "var(--d-sky-ink)"],
        ["Average Rate Δs/Δt", fmt(avg, 3), "var(--d-sky-ink)"],
        ["Instant Rate ds/dt", fmt(inst, 3), "var(--d-amber-ink)"],
        ["Difference", fmt(Math.abs(avg - inst), 4)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Wide (Δt = 2.0)", () => { dt = Math.min(2.0, 4.3 - t0); ctx.sfx.pop(); render(); }, { className: "diff-btn-sky" }),
      ctx.btn("Pinch (Δt = 0.12)", () => { dt = 0.12; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 2.4: Secant-to-Tangent Pinch
  function mountSecantToTangentPinch(ctx) {
    const svg = ctx.svg("Secant chord rotating into tangent line", "0 0 640 400");
    ctx.stage.append(svg);

    let x0 = 1.0;
    let h = 1.4;
    const f = (x) => 0.35 * x * x * x - 0.8 * x + 2.4;
    const df = (x) => 1.05 * x * x - 0.8;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => 320 + x * 90;
    const toPy = (y) => 280 - y * 44;

    const hP = ctx.handle(handleLayer, toPx(x0), toPy(f(x0)), {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "P",
      attrs: { "aria-label": "Drag base point P" },
      onDrag: {
        onMove: (px) => {
          x0 = clamp(Math.round(((px - 320) / 90) * 20) / 20, -2.0, 1.8);
          ctx.sfx.tone(250 + x0 * 50, 0.05);
          render();
        },
      },
    });

    const hQ = ctx.handle(handleLayer, toPx(x0 + h), toPy(f(x0 + h)), {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "Q",
      pulse: true,
      attrs: { "aria-label": "Pinch point Q toward P" },
      onDrag: {
        onMove: (px) => {
          const xq = clamp(Math.round(((px - 320) / 90) * 20) / 20, -2.4, 2.5);
          const nh = Math.round((xq - x0) * 20) / 20;
          h = Math.abs(nh) < 0.06 ? (nh >= 0 ? 0.06 : -0.06) : clamp(nh, -2.2, 2.2);
          ctx.sfx.tone(380 - Math.abs(h) * 40, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 56, y: 40, width: 528, height: 312, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(layer, "line", { x1: 56, y1: toPy(0), x2: 584, y2: toPy(0), stroke: "var(--d-line)", "stroke-width": 1.4 });

      const pts = [];
      for (let i = 0; i <= 90; i++) {
        const xv = -2.6 + (i / 90) * 5.2;
        pts.push([toPx(xv), clamp(toPy(f(xv)), 44, 348)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });

      const y0 = f(x0);
      const x1 = x0 + h;
      const y1 = f(x1);
      const mSec = safeDiv(y1 - y0, h, df(x0));
      const mTan = df(x0);

      // True tangent line (dashed amber)
      ctx.shape(layer, "line", {
        x1: clamp(toPx(x0 - 1.8), 60, 580),
        y1: clamp(toPy(y0 - mTan * 1.8), 44, 348),
        x2: clamp(toPx(x0 + 1.8), 60, 580),
        y2: clamp(toPy(y0 + mTan * 1.8), 44, 348),
        stroke: "var(--d-amber)",
        "stroke-width": 2.5,
        "stroke-dasharray": "6 4",
      });

      // Extended secant line (solid sky)
      ctx.shape(layer, "line", {
        x1: clamp(toPx(x0 - 1.8), 60, 580),
        y1: clamp(toPy(y0 - mSec * 1.8), 44, 348),
        x2: clamp(toPx(x0 + 1.8), 60, 580),
        y2: clamp(toPy(y0 + mSec * 1.8), 44, 348),
        stroke: "var(--d-sky)",
        "stroke-width": 3.5,
      });

      moveHandle(hP, toPx(x0), clamp(toPy(y0), 48, 344));
      moveHandle(hQ, toPx(x1), clamp(toPy(y1), 48, 344));

      const locked = Math.abs(h) <= 0.15;
      ctx.status(locked ? "✨ Q nearly touches P! Secant slope equals tangent slope!" : "Pinch Q closer to P (shrink h → 0) to align the secant with the tangent!", locked ? "good" : "");
      addReadout(ctx, [
        ["Step h = x_Q − x_P", fmt(h, 2), "var(--d-amber-ink)"],
        ["Secant Slope m_sec", fmt(mSec, 3), "var(--d-sky-ink)"],
        ["Tangent Slope f'(x₀)", fmt(mTan, 3), "var(--d-amber-ink)"],
        ["Slope Gap", fmt(Math.abs(mSec - mTan), 4)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Pinch Q → P (h=0.08)", () => { h = h >= 0 ? 0.08 : -0.08; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Flip Left (−h)", () => { h = -Math.abs(h); ctx.sfx.pop(); render(); }, { className: "diff-btn-sky" }),
      ctx.btn("Reset Wide", () => { h = 1.4; ctx.sfx.pop(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 2.5: Linear Approximation Error Gap
  function mountLinearApproxErrorGap(ctx) {
    const svg = ctx.svg("Quadratic error scaling E(dx) = Delta y - dy", "0 0 640 400");
    ctx.stage.append(svg);

    let dx = 0.8;
    const x0 = 1.0;
    const f = (x) => Math.exp(0.7 * x);
    const df = (x) => 0.7 * Math.exp(0.7 * x);
    const d2f = (x) => 0.49 * Math.exp(0.7 * x);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hDx = ctx.handle(handleLayer, 100 + dx * 180, 326, {
      color: "#dc2626",
      r: 13,
      hitR: 24,
      label: "dx",
      pulse: true,
      attrs: { "aria-label": "Drag step size dx" },
      onDrag: {
        onMove: (px) => {
          dx = clamp(Math.round(((px - 100) / 180) * 20) / 20, 0.05, 1.2);
          ctx.sfx.tone(360 - dx * 100, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const y0 = f(x0);
      const slope = df(x0);
      const dy = slope * dx;
      const actual = f(x0 + dx);
      const lin = y0 + dy;
      const err = Math.abs(actual - lin);
      const quadPred = 0.5 * Math.abs(d2f(x0)) * dx * dx;

      // Left curve box
      ctx.shape(layer, "rect", { x: 40, y: 42, width: 280, height: 262, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      const toPxL = (x) => 66 + (x / 2.4) * 228;
      const toPyL = (y) => 286 - ((y - 1) / 4.2) * 216;

      const pts = [];
      for (let i = 0; i <= 50; i++) {
        const xv = (i / 50) * 2.3;
        pts.push([toPxL(xv), clamp(toPyL(f(xv)), 46, 298)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });
      ctx.shape(layer, "line", { x1: toPxL(x0), y1: toPyL(y0), x2: toPxL(x0 + dx), y2: toPyL(lin), stroke: "var(--d-amber)", "stroke-width": 4 });
      ctx.shape(layer, "line", { x1: toPxL(x0 + dx), y1: toPyL(lin), x2: toPxL(x0 + dx), y2: toPyL(actual), stroke: "var(--d-red)", "stroke-width": 5 });
      callout(ctx, layer, 180, 64, "Curve vs Tangent", { fontSize: 13, color: "var(--d-mint-ink)" });

      // Right error-bar comparison: dx vs E(dx)
      ctx.shape(layer, "rect", { x: 344, y: 42, width: 256, height: 262, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      callout(ctx, layer, 472, 64, "Error ~ ½|f''|·dx²", { fontSize: 13, color: "var(--d-red-ink)" });

      const stepH = clamp((dx / 1.2) * 168, 4, 168);
      const errH = clamp((err / 0.5) * 168, 2, 168);
      const halfErrH = clamp((err / 4 / 0.5) * 168, 1, 168);

      ctx.shape(layer, "rect", { x: 374, y: 274 - stepH, width: 52, height: stepH, rx: 8, fill: "var(--d-sky-soft)", stroke: "var(--d-sky)", "stroke-width": 2 });
      ctx.shape(layer, "rect", { x: 448, y: 274 - errH, width: 52, height: errH, rx: 8, fill: "var(--d-red-soft)", stroke: "var(--d-red)", "stroke-width": 2 });
      ctx.shape(layer, "rect", { x: 522, y: 274 - halfErrH, width: 52, height: halfErrH, rx: 8, fill: "var(--d-mint-soft)", stroke: "var(--d-mint)", "stroke-width": 2 });

      ctx.shape(layer, "text", { x: 400, y: 292, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--d-sky-ink)" }, "dx");
      ctx.shape(layer, "text", { x: 474, y: 292, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--d-red-ink)" }, "Gap");
      ctx.shape(layer, "text", { x: 548, y: 292, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--d-mint-ink)" }, "At dx/2");

      // Slider rail at bottom
      ctx.shape(layer, "line", { x1: 100, y1: 326, x2: 316, y2: 326, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      callout(ctx, layer, 458, 326, `dx = ${fmt(dx, 2)} → ½dx error = ¼×!`, { fontSize: 12.5, color: "var(--d-ink)" });
      moveHandle(hDx, 100 + dx * 180, 326);

      ctx.status(`At dx = ${fmt(dx, 2)}, gap = ${fmt(err, 4)}. Tap "Halve dx" and watch the gap drop to ~¼!`);
      addReadout(ctx, [
        ["Step dx", fmt(dx, 2), "var(--d-sky-ink)"],
        ["Actual Gap |Δy − dy|", fmt(err, 5), "var(--d-red-ink)"],
        ["½|f''(x₀)| dx²", fmt(quadPred, 5), "var(--d-amber-ink)"],
        ["Halving dx Gives", fmt(err / 4, 5), "var(--d-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("÷2 Halve dx", () => { dx = Math.max(0.05, Math.round((dx / 2) * 20) / 20); ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("×2 Double dx", () => { dx = Math.min(1.2, Math.round((dx * 2) * 20) / 20); ctx.sfx.pop(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 2.6: Differential Shells: x^2 & x^3
  function mountDifferentialAreaSquares(ctx) {
    const svg = ctx.svg("Differential square ribbon and cube shell geometry", "0 0 640 400");
    ctx.stage.append(svg);

    let dim = 2; // 2 | 3
    let x = 3.2;
    let dx = 0.55;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hX = ctx.handle(handleLayer, 140 + x * 48, 344, {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "x",
      attrs: { "aria-label": "Drag side length x" },
      onDrag: {
        onMove: (px) => {
          x = clamp(Math.round(((px - 140) / 48) * 10) / 10, 1.4, 4.2);
          ctx.sfx.tone(220 + x * 50, 0.05);
          render();
        },
      },
    });

    const hDx = ctx.handle(handleLayer, 440 + dx * 120, 344, {
      color: "#d97706",
      r: 12,
      hitR: 24,
      label: "dx",
      pulse: true,
      attrs: { "aria-label": "Drag shell thickness dx" },
      onDrag: {
        onMove: (px) => {
          dx = clamp(Math.round(((px - 440) / 120) * 20) / 20, 0.1, 1.0);
          ctx.sfx.tone(360 + dx * 80, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const ox = 230;
      const oy = 258;
      const sc = 36;
      const s = x * sc;
      const d = dx * sc;

      if (dim === 2) {
        const bx = ox - s / 2;
        const by = oy - s / 2;
        ctx.shape(layer, "rect", { x: bx, y: by, width: s, height: s, fill: "var(--d-mint-soft)", stroke: "var(--d-mint)", "stroke-width": 2.5 });
        ctx.shape(layer, "rect", { x: bx + s, y: by, width: d, height: s, fill: "var(--d-sky-soft)", stroke: "var(--d-sky)", "stroke-width": 2 });
        ctx.shape(layer, "rect", { x: bx, y: by - d, width: s, height: d, fill: "var(--d-amber-soft)", stroke: "var(--d-amber)", "stroke-width": 2 });
        ctx.shape(layer, "rect", { x: bx + s, y: by - d, width: d, height: d, fill: "var(--d-red-soft)", stroke: "var(--d-red)", "stroke-width": 2 });
        callout(ctx, layer, 470, 118, `d(x²) = 2x dx = ${fmt(2 * x * dx, 2)}`, { fontSize: 13.5, color: "var(--d-mint-ink)" });
        callout(ctx, layer, 470, 158, `Corner (dx)² = ${fmt(dx * dx, 3)}`, { fontSize: 12.5, color: "var(--d-red-ink)" });
      } else {
        // Isometric cube + 3 outer face slabs
        const iso = (u, v, w) => [246 + (u - w) * 26, 250 + (u + w) * 13 - v * 28];
        const drawQuad = (pts, fill, stroke) =>
          ctx.shape(layer, "polygon", { points: pts.map((p) => p.join(",")).join(" "), fill, stroke, "stroke-width": 2, "fill-opacity": 0.88 });
        // Base cube [0..x]^3
        drawQuad([iso(0, 0, x), iso(x, 0, x), iso(x, x, x), iso(0, x, x)], "var(--d-mint-soft)", "var(--d-mint)");
        drawQuad([iso(x, 0, 0), iso(x, 0, x), iso(x, x, x), iso(x, x, 0)], "var(--d-mint-soft)", "var(--d-mint)");
        drawQuad([iso(0, x, 0), iso(x, x, 0), iso(x, x, x), iso(0, x, x)], "var(--d-mint-soft)", "var(--d-mint)");
        // 3 differential slabs of thickness dx
        drawQuad([iso(0, x, 0), iso(x, x, 0), iso(x, x + dx, 0), iso(0, x + dx, 0)], "var(--d-amber-soft)", "var(--d-amber)");
        drawQuad([iso(0, x + dx, 0), iso(x, x + dx, 0), iso(x, x + dx, x), iso(0, x + dx, x)], "var(--d-amber-soft)", "var(--d-amber)");
        drawQuad([iso(x, 0, 0), iso(x + dx, 0, 0), iso(x + dx, x, 0), iso(x, x, 0)], "var(--d-sky-soft)", "var(--d-sky)");
        drawQuad([iso(x, 0, x), iso(x + dx, 0, x), iso(x + dx, x, x), iso(x, x, x)], "var(--d-sky-soft)", "var(--d-sky)");
        drawQuad([iso(0, 0, x), iso(x, 0, x), iso(x, x, x + dx), iso(0, x, x + dx)], "var(--d-violet-soft)", "var(--d-violet)");

        callout(ctx, layer, 480, 118, `d(x³) = 3x² dx = ${fmt(3 * x * x * dx, 2)}`, { fontSize: 13.5, color: "var(--d-mint-ink)" });
        callout(ctx, layer, 480, 158, `3 edges + corner = ${fmt(3 * x * dx * dx + dx * dx * dx, 3)}`, { fontSize: 12.5, color: "var(--d-red-ink)" });
      }

      ctx.shape(layer, "line", { x1: 140, y1: 344, x2: 350, y2: 344, stroke: "var(--d-line)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: 440, y1: 344, x2: 568, y2: 344, stroke: "var(--d-line)", "stroke-width": 4, "stroke-linecap": "round" });
      moveHandle(hX, 140 + x * 48, 344);
      moveHandle(hDx, 440 + dx * 120, 344);

      const firstOrder = dim === 2 ? 2 * x * dx : 3 * x * x * dx;
      const exact = dim === 2 ? (x + dx) ** 2 - x ** 2 : (x + dx) ** 3 - x ** 3;
      ctx.status(dim === 2 ? `2D square adds 2 edge strips (2x·dx = ${fmt(firstOrder, 2)})!` : `3D cube adds 3 face slabs (3x²·dx = ${fmt(firstOrder, 2)})!`);
      addReadout(ctx, [
        ["Side x, Step dx", `${fmt(x, 1)}, ${fmt(dx, 2)}`],
        [dim === 2 ? "d(x²) = 2x dx" : "d(x³) = 3x² dx", fmt(firstOrder, 3), "var(--d-mint-ink)"],
        ["Higher-Order Peel", fmt(exact - firstOrder, 4), "var(--d-red-ink)"],
        ["Exact Δ", fmt(exact, 3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "2D Square x²" },
          { value: "3", label: "3D Cube x³" },
        ],
        String(dim),
        (v) => { dim = Number(v); ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 2.7: Expanding Balloon Rates
  function mountRelatedRatesBalloon(ctx) {
    const svg = ctx.svg("Expanding spherical balloon radius rate dr/dt", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 1.6;
    let dVdt = 16.0;
    let inflating = false;
    let rafId = 0;
    let lastTs = 0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bx = 246;
    const by = 188;
    const pxPerR = 46;

    const hR = ctx.handle(handleLayer, bx + r * pxPerR, by, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "r",
      pulse: true,
      attrs: { "aria-label": "Drag balloon radius r" },
      onDrag: {
        onMove: (px) => {
          inflating = false;
          r = clamp(Math.round(((px - bx) / pxPerR) * 10) / 10, 0.7, 3.0);
          ctx.sfx.tone(240 + r * 60, 0.05);
          render();
        },
      },
    });

    const hFlow = ctx.handle(handleLayer, 440 + dVdt * 4, 326, {
      color: "#d97706",
      r: 12,
      hitR: 24,
      label: "dV",
      attrs: { "aria-label": "Drag pump air rate dV/dt" },
      onDrag: {
        onMove: (px) => {
          dVdt = clamp(Math.round(((px - 440) / 4) * 2) / 2, 4, 30);
          ctx.sfx.tone(300 + dVdt * 8, 0.05);
          render();
        },
      },
    });

    function tick(ts) {
      if (!inflating) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const drdt = safeDiv(dVdt, 4 * Math.PI * r * r, 0);
      r += drdt * dt;
      if (r >= 3.0) {
        r = 3.0;
        inflating = false;
        ctx.sfx.chime();
      }
      render();
      if (inflating) rafId = requestAnimationFrame(tick);
      else rafId = 0;
    }

    ctx.onCleanup(() => {
      inflating = false;
      if (rafId) cancelAnimationFrame(rafId);
    });

    function render() {
      layer.replaceChildren();
      const surf = 4 * Math.PI * r * r;
      const vol = (4 / 3) * Math.PI * r * r * r;
      const drdt = safeDiv(dVdt, surf, 0);
      const radPx = r * pxPerR;

      // Balloon + next shell
      ctx.shape(layer, "circle", { cx: bx, cy: by, r: radPx + clamp(drdt * 14, 3, 24), fill: "var(--d-amber-soft)", stroke: "var(--d-amber)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "circle", { cx: bx, cy: by, r: radPx, fill: "var(--d-sky-soft)", stroke: "var(--d-sky)", "stroke-width": 3.5 });
      ctx.shape(layer, "line", { x1: bx, y1: by, x2: bx + radPx, y2: by, stroke: "var(--d-sky-ink)", "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: bx, y: by - 6, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--d-sky-ink)" }, `r = ${fmt(r, 1)}`);

      // Pump & rate card on right
      ctx.shape(layer, "rect", { x: 422, y: 66, width: 186, height: 184, rx: 16, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(layer, "text", { x: 515, y: 98, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--d-muted)" }, "Surface 4πr²");
      ctx.shape(layer, "text", { x: 515, y: 126, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--d-mint-ink)" }, fmt(surf, 1));
      ctx.shape(layer, "text", { x: 515, y: 164, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--d-muted)" }, "Radius Rate dr/dt");
      ctx.shape(layer, "text", { x: 515, y: 196, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "var(--d-amber-ink)" }, `${fmt(drdt, 2)}/s`);

      ctx.shape(layer, "line", { x1: 456, y1: 326, x2: 560, y2: 326, stroke: "var(--d-line)", "stroke-width": 4, "stroke-linecap": "round" });
      callout(ctx, layer, 508, 294, `Pump dV/dt = ${fmt(dVdt, 1)}`, { fontSize: 12.5, color: "var(--d-amber-ink)" });

      moveHandle(hR, bx + radPx, by);
      moveHandle(hFlow, 440 + dVdt * 4, 326);

      ctx.status(r < 1.2 ? `💨 Small balloon: air blasts r outward fast at ${fmt(drdt, 2)}/s!` : `🎈 Big surface ${fmt(surf, 1)} spreads the air thin — dr/dt slows to ${fmt(drdt, 2)}/s!`);
      addReadout(ctx, [
        ["Radius r", fmt(r, 2), "var(--d-sky-ink)"],
        ["Volume V = 4/3 πr³", fmt(vol, 1)],
        ["Pump Flow dV/dt", fmt(dVdt, 1), "var(--d-amber-ink)"],
        ["Radius Rate dr/dt", fmt(drdt, 3), "var(--d-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Pump Balloon", () => {
        if (r >= 2.95) r = 0.7;
        inflating = !inflating;
        if (inflating) { lastTs = 0; ctx.sfx.whoosh(); rafId = requestAnimationFrame(tick); }
      }, { primary: true }),
      ctx.btn("↺ Small r=0.8", () => { inflating = false; r = 0.8; ctx.sfx.pop(); render(); }, { className: "diff-btn-sky" }),
    ]);

    render();
  }

  // 2.8: Chain Rule Gear Train
  function mountChainRuleGearTrain(ctx) {
    const svg = ctx.svg("Chain rule coupled differential gears", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 1.0;
    let dx = 0.25;
    let mode = "quad"; // quad: u=2x, y=u^2 | trig: u=x^2, y=sin(u)

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hX = ctx.handle(handleLayer, 118, 200, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "dx",
      pulse: true,
      attrs: { "aria-label": "Drag input crank around gear 1" },
      onDrag: {
        onMove: (px, py) => {
          const ang = Math.atan2(py - 200, px - 118);
          x = clamp(Math.round((1.5 + Math.cos(ang) * 0.9) * 20) / 20, 0.4, 2.4);
          ctx.sfx.tone(240 + x * 80, 0.05);
          render();
        },
      },
    });

    function drawGear(cx, cy, r, angle, color, inkColor, title, valText) {
      const teeth = 10;
      const pts = [];
      for (let i = 0; i < teeth * 2; i++) {
        const a = angle + (i / (teeth * 2)) * Math.PI * 2;
        const rad = i % 2 === 0 ? r + 9 : r - 3;
        pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
      }
      ctx.shape(layer, "polygon", { points: pts.map((p) => p.join(",")).join(" "), fill: "var(--d-card)", stroke: color, "stroke-width": 3 });
      ctx.shape(layer, "circle", { cx, cy, r: r * 0.56, fill: "var(--d-panel)", stroke: color, "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: cx, y: cy - 3, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: inkColor }, title);
      ctx.shape(layer, "text", { x: cx, y: cy + 16, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--d-ink)" }, valText);
    }

    function render() {
      layer.replaceChildren();
      const u = mode === "quad" ? 2 * x : x * x;
      const dudx = mode === "quad" ? 2 : 2 * x;
      const y = mode === "quad" ? u * u : Math.sin(u);
      const dydu = mode === "quad" ? 2 * u : Math.cos(u);
      const dydx = dydu * dudx;
      const du = dudx * dx;
      const dy = dydx * dx;

      drawGear(118, 200, 56, x * 2.2, "var(--d-mint)", "var(--d-mint-ink)", "Input x", fmt(x, 2));
      drawGear(320, 200, 62, u * 1.6, "var(--d-sky)", "var(--d-sky-ink)", "Mid u", fmt(u, 2));
      drawGear(522, 200, 56, y * 1.1, "var(--d-amber)", "var(--d-amber-ink)", "Out y", fmt(y, 2));

      // Coupling arrows
      callout(ctx, layer, 218, 102, `× du/dx = ${fmt(dudx, 2)}`, { fontSize: 12.5, color: "var(--d-sky-ink)" });
      callout(ctx, layer, 422, 102, `× dy/du = ${fmt(dydu, 2)}`, { fontSize: 12.5, color: "var(--d-amber-ink)" });
      callout(ctx, layer, 320, 316, `Chain: dy = (${fmt(dydu, 2)})·(${fmt(dudx, 2)})·dx = ${fmt(dy, 3)}`, { fontSize: 13.5, color: "var(--d-ink)" });

      moveHandle(hX, 118 + Math.cos((x - 1.5) * 1.2) * 58, 200 + Math.sin((x - 1.5) * 1.2) * 58);

      ctx.status(`Spin x by dx=${fmt(dx, 2)} → u nudges by ${fmt(du, 2)} → y nudges by ${fmt(dy, 3)}!`);
      addReadout(ctx, [
        ["du/dx (Gear 1→2)", fmt(dudx, 2), "var(--d-sky-ink)"],
        ["dy/du (Gear 2→3)", fmt(dydu, 2), "var(--d-amber-ink)"],
        ["Product dy/dx", fmt(dydx, 2), "var(--d-mint-ink)"],
        [`Step dy (dx=${fmt(dx, 2)})`, fmt(dy, 3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "quad", label: "y = (2x)²" },
          { value: "trig", label: "y = sin(x²)" },
        ],
        mode,
        (v) => { mode = v; ctx.sfx.pop(); render(); },
      ),
      ctx.btn("Nudge +0.1", () => { x = x > 2.2 ? 0.6 : Math.round((x + 0.1) * 10) / 10; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 2.9: Quotient Rule Ratio Balance
  function mountQuotientBalanceBeam(ctx) {
    const svg = ctx.svg("Quotient rule sensitivity to numerator and denominator nudges", "0 0 640 400");
    ctx.stage.append(svg);

    let u = 6.0;
    let v = 3.0;
    let du = 0.5;
    let dv = 0.5;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hU = ctx.handle(handleLayer, 140 + u * 28, 128, {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "u",
      pulse: true,
      attrs: { "aria-label": "Drag numerator u" },
      onDrag: {
        onMove: (px) => {
          u = clamp(Math.round(((px - 140) / 28) * 10) / 10, 1.5, 10.0);
          ctx.sfx.tone(240 + u * 25, 0.05);
          render();
        },
      },
    });

    const hV = ctx.handle(handleLayer, 140 + v * 28, 206, {
      color: "#dc2626",
      r: 12,
      hitR: 24,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag denominator v" },
      onDrag: {
        onMove: (px) => {
          v = clamp(Math.round(((px - 140) / 28) * 10) / 10, 1.2, 8.0);
          ctx.sfx.tone(420 - v * 30, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const q = safeDiv(u, v, 0);
      const termU = safeDiv(du, v, 0);
      const termV = -safeDiv(u * dv, v * v, 0);
      const dQ = termU + termV;
      const exactDQ = safeDiv(u + du, v + dv, q) - q;

      // Bars for u and v
      ctx.shape(layer, "rect", { x: 52, y: 46, width: 536, height: 296, rx: 16, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(layer, "line", { x1: 140, y1: 128, x2: 430, y2: 128, stroke: "var(--d-line)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: 140, y1: 206, x2: 430, y2: 206, stroke: "var(--d-line)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: 140, y1: 128, x2: 140 + u * 28, y2: 128, stroke: "var(--d-mint)", "stroke-width": 8, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: 140, y1: 206, x2: 140 + v * 28, y2: 206, stroke: "var(--d-red)", "stroke-width": 8, "stroke-linecap": "round" });

      callout(ctx, layer, 514, 128, `u = ${fmt(u, 1)} (+${fmt(du, 1)})`, { fontSize: 12.5, color: "var(--d-mint-ink)" });
      callout(ctx, layer, 514, 206, `v = ${fmt(v, 1)} (+${fmt(dv, 1)})`, { fontSize: 12.5, color: "var(--d-red-ink)" });

      // Tug-of-war contribution meter at bottom
      const mid = 320;
      const barScale = 160;
      const posW = clamp(termU * barScale, 0, 220);
      const negW = clamp(Math.abs(termV) * barScale, 0, 220);
      ctx.shape(layer, "line", { x1: 88, y1: 282, x2: 552, y2: 282, stroke: "var(--d-line)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: mid, y1: 256, x2: mid, y2: 310, stroke: "var(--d-axis)", "stroke-width": 2 });
      ctx.shape(layer, "rect", { x: mid, y: 264, width: posW, height: 18, rx: 5, fill: "var(--d-mint-soft)", stroke: "var(--d-mint)", "stroke-width": 2 });
      ctx.shape(layer, "rect", { x: mid - negW, y: 288, width: negW, height: 18, rx: 5, fill: "var(--d-red-soft)", stroke: "var(--d-red)", "stroke-width": 2 });
      callout(ctx, layer, 174, 250, `−u dv / v² = ${fmt(termV, 3)}`, { fontSize: 12, color: "var(--d-red-ink)" });
      callout(ctx, layer, 466, 250, `+du / v = +${fmt(termU, 3)}`, { fontSize: 12, color: "var(--d-mint-ink)" });

      moveHandle(hU, 140 + u * 28, 128);
      moveHandle(hV, 140 + v * 28, 206);

      ctx.status(`Growing top u pushes u/v UP (+${fmt(termU, 2)}), growing bottom v pulls u/v DOWN (${fmt(termV, 2)})!`);
      addReadout(ctx, [
        ["Ratio u / v", fmt(q, 3), "var(--d-sky-ink)"],
        ["Top Push +du/v", `+${fmt(termU, 3)}`, "var(--d-mint-ink)"],
        ["Bottom Pull −u dv/v²", fmt(termV, 3), "var(--d-red-ink)"],
        ["d(u/v) vs Exact Δ", `${fmt(dQ, 3)} vs ${fmt(exactDQ, 3)}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Nudge Top Only (dv=0)", () => { du = 0.6; dv = 0; ctx.sfx.chime(); render(); }, { className: "diff-btn-mint" }),
      ctx.btn("Nudge Bottom Only (du=0)", () => { du = 0; dv = 0.6; ctx.sfx.pop(); render(); }, { className: "diff-btn-amber" }),
      ctx.btn("Both (+0.5, +0.5)", () => { du = 0.5; dv = 0.5; ctx.sfx.whoosh(); render(); }, { primary: true }),
    ]);

    render();
  }

  S.registerUnit("differentials", "u2-linear-approximation", [
    {
      id: "selectable-curves",
      tier: "7-12",
      icon: "📈",
      title: "Selectable Curves Lab",
      prompt: "Compare tangent guesses dy vs true jumps Δy across x², sin x, eˣ, and √x!",
      speech: {
        en: "Switch between parabola, sine wave, exponential, and square root to test tangent guesses!",
        fr: "Passe de la parabole au sinus, à l'exponentielle et à la racine carrée pour tester chaque tangente !",
        zh: "在平方、正弦、指数和平方根曲线之间切换，检验切线微分有多准确！",
        yue: "喺平方、正弦、指數同平方根曲線之間切換，試下切線近似有幾準！",
      },
      biggerIdea: {
        summary: "Every smooth function has its own local rate of change f'(x₀). Multiplying that slope by dx gives the differential dy.",
        formula: "d(sin x) = cos(x) dx,   d(eˣ) = eˣ dx",
        note: "Notice where curves bend gently (inflection of sin x) — there the error shrinks almost to zero!",
      },
      mount: (ctx) => mountSelectableCurves(wrapCtx(ctx)),
    },
    {
      id: "error-propagation-box",
      tier: "7-12",
      icon: "📦",
      title: "Error Propagation Box",
      prompt: "Drag tolerances dx and dy — watch dA = y dx + x dy and the tiny corner (dx)(dy)!",
      speech: {
        en: "Measure a rectangle with small errors dx and dy, and watch where the area error hides!",
        fr: "Mesure un rectangle avec de petites erreurs dx et dy, et observe les bandes d'erreur !",
        zh: "给长方形的宽和高加上微小的误差，看看面积误差主要来自两条边和角落小方块！",
        yue: "幫長方形嘅闊同高加少少誤差，睇下面積誤差點樣來自兩條邊同角落仔！",
      },
      biggerIdea: {
        summary: "When width grows by dx and height by dy, two strips (y dx + x dy) form the first-order differential dA, while the red corner (dx)(dy) is tiny when tolerances are small.",
        formula: "Δ(xy) = y dx + x dy + (dx)(dy) ≈ dA",
        note: "This geometric picture is the product rule of calculus!",
      },
      mount: (ctx) => mountErrorPropagationBox(wrapCtx(ctx)),
    },
    {
      id: "average-vs-instant-zoom",
      tier: "7-12",
      icon: "⏱️",
      title: "Average vs Instant Zoom",
      prompt: "Pinch the time window Δt toward t₀ and watch average speed lock onto the tangent slope!",
      speech: {
        en: "Shrink the trip time window toward zero and watch the average speed match the instant speedometer!",
        fr: "Rétrécis l'intervalle de temps vers zéro et vois la vitesse moyenne rejoindre la vitesse instantanée !",
        zh: "把时间窗口慢慢缩小，平均速度就会紧紧贴合瞬时切线斜率！",
        yue: "將時間區間越收越細，平均速度就會貼實瞬時切線斜率！",
      },
      biggerIdea: {
        summary: "Average speed divides distance jump Δs by time jump Δt. As Δt shrinks to an instant, the secant chord turns into the tangent line ds/dt.",
        formula: "v_avg = Δs/Δt → v(t₀) = ds/dt",
        note: "Even on a curving sprint, a tiny enough window reveals steady instant speed.",
      },
      mount: (ctx) => mountAverageVsInstantZoom(wrapCtx(ctx)),
    },
    {
      id: "secant-to-tangent-pinch",
      tier: "7-12",
      icon: "🤏",
      title: "Secant-to-Tangent Pinch",
      prompt: "Drag point Q right up to P along the curve — watch the secant line pivot into the tangent!",
      speech: {
        en: "Pinch point Q closer and closer to P and watch the secant line spin neatly onto the tangent!",
        fr: "Rapproche le point Q du point P et regarde la sécante pivoter vers la tangente !",
        zh: "把点 Q 一步步捏向点 P，割线就会像指针一样旋转贴合成切线！",
        yue: "將點 Q 一步步拉近點 P，割線就會慢慢轉成切線！",
      },
      biggerIdea: {
        summary: "You cannot divide 0 by 0 directly at h = 0, so we watch the secant slope [f(x₀ + h) − f(x₀)] / h as Q approaches P from either side.",
        formula: "f'(x₀) = lim_{h→0} [f(x₀ + h) − f(x₀)] / h",
        note: "Tap Flip Left (−h) to verify both left and right secants aim at the same tangent!",
      },
      mount: (ctx) => mountSecantToTangentPinch(wrapCtx(ctx)),
    },
    {
      id: "linear-approx-error-gap",
      tier: "7-12",
      icon: "📏",
      title: "Linear Approximation Error Gap",
      prompt: "Tap Halve dx repeatedly — see why cutting step size in half shrinks the gap to one quarter!",
      speech: {
        en: "Cut the step size in half and watch the leftover error bar collapse four times faster!",
        fr: "Divise le pas par deux et regarde l'erreur diminuer quatre fois plus vite !",
        zh: "把步长砍半，切线误差柱居然立刻缩成原来的四分之一！",
        yue: "將步長減半，切線誤差條柱即刻縮細到四分之一！",
      },
      biggerIdea: {
        summary: "Because the tangent matches both value and slope at x₀, the leftover error comes from curvature f''(x₀) and scales like (dx)².",
        formula: "Δy − dy ≈ ½ f''(x₀) (dx)²",
        note: "Quadratic error decay O(dx²) is why differentials work so well even for modest steps!",
      },
      mount: (ctx) => mountLinearApproxErrorGap(wrapCtx(ctx)),
    },
    {
      id: "differential-area-squares",
      tier: "7-12",
      icon: "🧊",
      title: "Differential Shells: x² & x³",
      prompt: "Switch between 2D Square x² and 3D Cube x³ — count the new boundary slabs as x grows by dx!",
      speech: {
        en: "Compare growing a square's two edges with peeling three bright slabs onto a cube!",
        fr: "Compare les deux bordures d'un carré aux trois couches ajoutées sur un cube !",
        zh: "对比正方形两条边长和立方体三片外壳，直观看到 x² 和 x³ 的微分公式！",
        yue: "比較正方形兩條邊同立方體三塊外殼，一眼睇明 x² 同 x³ 嘅微分！",
      },
      biggerIdea: {
        summary: "Each dimension adds one boundary face of area x^{n−1} per unit growth: 2 edges of length x for a square, 3 faces of area x² for a cube.",
        formula: "d(xⁿ) = n xⁿ⁻¹ dx",
        note: "Higher-order edge strips and corners shrink like (dx)² and (dx)³.",
      },
      mount: (ctx) => mountDifferentialAreaSquares(wrapCtx(ctx)),
    },
    {
      id: "related-rates-balloon",
      tier: "7-12",
      icon: "🎈",
      title: "Expanding Balloon Rates",
      prompt: "Pump air into the balloon or drag radius r — see why big balloons grow outward much more slowly!",
      speech: {
        en: "Pump steady air into a balloon and watch its radius grow fast at first, then slow way down!",
        fr: "Gonfle le ballon à débit constant et vois son rayon grandir vite au début puis ralentir !",
        zh: "以恒定流速往气球里吹气，气球越大，半径向外涨得越慢！",
        yue: "用固定速度吹脹氣球，氣球越大，半徑向外脹得越慢！",
      },
      biggerIdea: {
        summary: "A thin shell of new volume dV = 4πr² dr must coat the entire surface area 4πr². Double the radius gives four times the surface, so dr/dt drops to one quarter!",
        formula: "dV/dt = 4πr² (dr/dt)",
        note: "Drag the pump rate dV/dt or tap Pump Balloon to watch the shell shrink.",
      },
      mount: (ctx) => mountRelatedRatesBalloon(wrapCtx(ctx)),
    },
    {
      id: "chain-rule-gear-train",
      tier: "7-12",
      icon: "⚙️",
      title: "Chain Rule Gear Train",
      prompt: "Turn input x and watch two geared functions multiply their tiny differential ratios!",
      speech: {
        en: "Spin the input gear and watch each linked gear multiply the tiny step along the chain!",
        fr: "Fais tourner la première roue et vois les rapports différentiels se multiplier en chaîne !",
        zh: "转动输入齿轮，中间变量放大一步，输出齿轮再按比例放大一次！",
        yue: "轉動輸入齒輪，睇下鏈式法則點樣將每級齒輪比率乘埋一齊！",
      },
      biggerIdea: {
        summary: "When y depends on u and u depends on x, a nudge dx turns into du = (du/dx)dx, which then turns into dy = (dy/du)du.",
        formula: "dy = (dy/du)(du/dx) dx",
        note: "Differential ratios cancel just like gear ratios: dy/dx = (dy/du)·(du/dx)!",
      },
      mount: (ctx) => mountChainRuleGearTrain(wrapCtx(ctx)),
    },
    {
      id: "quotient-balance-beam",
      tier: "7-12",
      icon: "⚖️",
      title: "Quotient Rule Ratio Balance",
      prompt: "Drag top u and bottom v — watch +du/v pull the fraction up while −u dv/v² pulls it down!",
      speech: {
        en: "Nudge the numerator and denominator and watch their opposite effects battle inside the quotient rule!",
        fr: "Modifie le numérateur et le dénominateur et observe leurs effets opposés dans la règle du quotient !",
        zh: "分别推动分子和分母，感受除法微分公式里一正一负的拔河力量！",
        yue: "分別郁下分子同分母，睇下商數微分入面一正一負嘅拉鋸！",
      },
      biggerIdea: {
        summary: "Growing the numerator increases u/v, while growing the denominator divides the whole quantity among more parts and shrinks it—explaining the minus sign!",
        formula: "d(u/v) = (v du − u dv) / v² = du/v − (u/v²) dv",
        note: "Test Nudge Top Only vs Nudge Bottom Only to isolate each half of the formula.",
      },
      mount: (ctx) => mountQuotientBalanceBeam(wrapCtx(ctx)),
    },
  ]);
})();
