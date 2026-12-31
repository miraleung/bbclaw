/* Unit 3 (High School): Differentials, Error Bars & Curvature (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyDiffKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, callout } = K;

  // 3.1 (Preserved): Newton-Raphson Root Hopper
  function mountNewtonRaphson(ctx) {
    const svg = ctx.svg("Newton-Raphson tangent root finder", "0 0 640 400");
    ctx.stage.append(svg);

    const targets = {
      sqrt2: { label: "x² − 2", fn: (x) => x * x - 2, df: (x) => 2 * x, root: Math.SQRT2, xMin: 0.2, xMax: 3.1, yMin: -2.2, yMax: 7.6, start: 2.7 },
      cubic: { label: "x³ − 2x − 1", fn: (x) => x * x * x - 2 * x - 1, df: (x) => 3 * x * x - 2, root: (1 + Math.sqrt(5)) / 2, xMin: 0.6, xMax: 2.6, yMin: -2.6, yMax: 8.5, start: 2.4 },
    };

    let activeKey = "sqrt2";
    let history = [targets[activeKey].start];

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function mapping() {
      const t = targets[activeKey];
      return {
        toPx: (x) => 76 + ((x - t.xMin) / (t.xMax - t.xMin)) * 504,
        toPy: (y) => 342 - ((y - t.yMin) / (t.yMax - t.yMin)) * 290,
        fromPx: (px) => t.xMin + ((px - 76) / 504) * (t.xMax - t.xMin),
      };
    }

    const startHandle = ctx.handle(handleLayer, 450, 260, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "x₀",
      pulse: true,
      attrs: { "aria-label": "Drag initial guess x0 along x-axis" },
      onDrag: {
        onMove: (px) => {
          const t = targets[activeKey];
          const { fromPx } = mapping();
          const x0 = clamp(Math.round(fromPx(px) * 20) / 20, t.xMin + 0.15, t.xMax - 0.1);
          history = [x0];
          ctx.sfx.tone(250 + x0 * 80, 0.06);
          render();
        },
      },
    });

    function stepTangent() {
      const t = targets[activeKey];
      const xk = history[history.length - 1];
      const slope = t.df(xk);
      if (Math.abs(slope) < 1e-4) {
        ctx.sfx.boing();
        ctx.status("Flat tangent! Slide x₀ away from the horizontal turning point.", "warn");
        return;
      }
      const next = xk - t.fn(xk) / slope;
      history.push(clamp(next, t.xMin, t.xMax));
      const err = Math.abs(next - t.root);
      if (err < 1e-4) ctx.sfx.win();
      else ctx.sfx.chime();
      render();
    }

    function render() {
      plotLayer.replaceChildren();
      const t = targets[activeKey];
      const { toPx, toPy } = mapping();
      const zeroY = toPy(0);

      ctx.shape(plotLayer, "rect", { x: 76, y: 52, width: 504, height: 290, rx: 10, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(plotLayer, "line", { x1: 76, y1: zeroY, x2: 580, y2: zeroY, stroke: "var(--d-axis)", "stroke-width": 2 });

      const pts = [];
      for (let i = 0; i <= 90; i++) {
        const xv = t.xMin + (i / 90) * (t.xMax - t.xMin);
        pts.push([toPx(xv), clamp(toPy(t.fn(xv)), 52, 342)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });
      ctx.shape(plotLayer, "circle", { cx: toPx(t.root), cy: zeroY, r: 6.5, fill: "var(--d-mint)", stroke: "var(--d-card)", "stroke-width": 2 });

      for (let i = 0; i < history.length; i++) {
        const xk = history[i];
        const yk = t.fn(xk);
        const px = toPx(xk);
        const py = clamp(toPy(yk), 52, 342);
        ctx.shape(plotLayer, "line", { x1: px, y1: zeroY, x2: px, y2: py, stroke: "var(--d-sky)", "stroke-width": 2, "stroke-dasharray": "4 4" });
        ctx.shape(plotLayer, "circle", { cx: px, cy: py, r: 5, fill: "var(--d-sky)" });
        if (i + 1 < history.length) {
          const xNext = history[i + 1];
          ctx.shape(plotLayer, "line", {
            x1: px,
            y1: py,
            x2: toPx(xNext),
            y2: zeroY,
            stroke: i === history.length - 2 ? "var(--d-amber)" : "var(--d-muted)",
            "stroke-width": i === history.length - 2 ? 3.5 : 2,
          });
        }
      }

      const xCurr = history[history.length - 1];
      const err = Math.abs(xCurr - t.root);
      moveHandle(startHandle, toPx(history[0]), zeroY);
      ctx.shape(plotLayer, "text", { x: 92, y: 74, "font-size": 15, "font-weight": 900, fill: "var(--d-mint-ink)" }, `f(x) = ${t.label}  ·  True root ≈ ${fmt(t.root, 5)}`);

      ctx.status(
        err < 0.001 ? `🎯 Hop ${history.length - 1}: x = ${fmt(xCurr, 5)} nailed the root!` : `Tap "Step Tangent" to ride the slope down to the x-axis!`,
        err < 0.001 ? "good" : "",
      );

      addReadout(ctx, [
        ["Hops Taken", String(history.length - 1), "var(--d-sky-ink)"],
        ["Current xₙ", fmt(xCurr, 5), "var(--d-mint-ink)"],
        ["f(xₙ)", fmt(t.fn(xCurr), 5)],
        ["Error |xₙ − r|", err < 1e-5 ? "< 0.00001" : fmt(err, 5), err < 0.001 ? "var(--d-mint-ink)" : "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚡ Step Tangent", stepTangent, { primary: true }),
      ctx.btn("↺ Reset x₀", () => { history = [history[0]]; ctx.sfx.pop(); render(); }, { className: "diff-btn-sky" }),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "sqrt2", label: "√2 (x²−2)" },
          { value: "cubic", label: "φ (x³−2x−1)" },
        ],
        activeKey,
        (key) => { activeKey = key; history = [targets[key].start]; render(); },
      ),
    ]);

    render();
  }

  // 3.2 (Preserved): Related Rates Ladder Slider
  function mountRelatedRatesLadder(ctx) {
    const svg = ctx.svg("Sliding ladder related rates geometry", "0 0 640 400");
    ctx.stage.append(svg);

    const L = 10;
    let x = 4.5;
    const dxdt = 2.0;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;

    const ox = 156;
    const oy = 336;
    const sc = 27;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const baseHandle = ctx.handle(handleLayer, ox + x * sc, oy, {
      color: "#d97706",
      r: 14,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Slide ladder foot away from the wall" },
      onDrag: {
        onMove: (px) => {
          playing = false;
          const next = clamp(Math.round(((px - ox) / sc) * 10) / 10, 1.5, 9.7);
          if (next !== x) {
            x = next;
            ctx.sfx.tone(480 - x * 24, 0.05);
            render();
          }
        },
      },
    });

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      x += dxdt * dt;
      if (x >= 9.7) { x = 9.7; playing = false; ctx.sfx.boing(); }
      render();
      if (playing) rafId = requestAnimationFrame(tick);
      else rafId = 0;
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      sceneLayer.replaceChildren();
      const y = Math.sqrt(Math.max(0.01, L * L - x * x));
      const dydt = -(x / y) * dxdt;

      ctx.shape(sceneLayer, "rect", { x: ox - 28, y: 48, width: 28, height: oy - 48, fill: "var(--d-panel)", stroke: "var(--d-line)", "stroke-width": 2 });
      ctx.shape(sceneLayer, "line", { x1: ox - 28, y1: oy, x2: 560, y2: oy, stroke: "var(--d-axis)", "stroke-width": 3.5 });

      const wx = ox;
      const wy = oy - y * sc;
      const fx = ox + x * sc;
      const fy = oy;

      ctx.shape(sceneLayer, "line", { x1: wx, y1: wy, x2: fx, y2: fy, stroke: "var(--d-amber)", "stroke-width": 10, "stroke-linecap": "round" });
      for (let k = 1; k <= 6; k++) {
        const t = k / 7;
        ctx.shape(sceneLayer, "circle", { cx: wx + (fx - wx) * t, cy: wy + (fy - wy) * t, r: 3.5, fill: "var(--d-card)" });
      }

      ctx.shape(sceneLayer, "line", { x1: fx + 18, y1: fy - 18, x2: fx + 62, y2: fy - 18, stroke: "var(--d-sky)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(sceneLayer, "polygon", { points: `${fx + 70},${fy - 18} ${fx + 56},${fy - 25} ${fx + 56},${fy - 11}`, fill: "var(--d-sky)" });
      ctx.shape(sceneLayer, "text", { x: fx + 42, y: fy - 28, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--d-sky-ink)" }, `dx/dt = +${fmt(dxdt, 1)}`);

      const arrowLen = clamp(Math.abs(dydt) * 14, 18, 120);
      ctx.shape(sceneLayer, "line", { x1: wx + 22, y1: wy, x2: wx + 22, y2: wy + arrowLen, stroke: "var(--d-red)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(sceneLayer, "polygon", { points: `${wx + 22},${wy + arrowLen + 8} ${wx + 15},${wy + arrowLen - 6} ${wx + 29},${wy + arrowLen - 6}`, fill: "var(--d-red)" });
      ctx.shape(sceneLayer, "text", { x: wx + 32, y: wy + arrowLen / 2 + 4, "font-size": 12.5, "font-weight": 900, fill: "var(--d-red-ink)" }, `dy/dt = ${fmt(dydt, 2)}`);

      ctx.shape(sceneLayer, "rect", { x: 438, y: 66, width: 156, height: 118, rx: 16, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(sceneLayer, "text", { x: 516, y: 92, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--d-muted)" }, "x² + y² = 100");
      ctx.shape(sceneLayer, "text", { x: 516, y: 120, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--d-mint-ink)" }, `x=${fmt(x, 1)}, y=${fmt(y, 2)}`);
      ctx.shape(sceneLayer, "text", { x: 516, y: 150, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--d-red-ink)" }, `|dy/dt| = ${fmt(Math.abs(dydt), 2)}`);
      ctx.shape(sceneLayer, "text", { x: 516, y: 170, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--d-muted)" }, "ft/s");

      moveHandle(baseHandle, fx, fy);

      ctx.status(
        Math.abs(dydt) > 4
          ? `⚡ Danger! Near the floor, the top slams down at ${fmt(Math.abs(dydt), 2)} ft/s!`
          : `Slide the ladder foot right at +2.0 ft/s — watch the top speed up!`,
        Math.abs(dydt) > 4 ? "warn" : "",
      );

      addReadout(ctx, [
        ["Ladder Length L", "10.0 ft"],
        ["Base x / Height y", `${fmt(x, 2)} / ${fmt(y, 2)} ft`, "var(--d-mint-ink)"],
        ["Floor Speed dx/dt", `+${fmt(dxdt, 1)} ft/s`, "var(--d-sky-ink)"],
        ["Wall Speed dy/dt", `${fmt(dydt, 2)} ft/s`, "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Auto-Slide Ladder", () => {
        if (x >= 9.6) x = 2.5;
        playing = !playing;
        if (playing) { lastTs = 0; ctx.sfx.whoosh(); rafId = requestAnimationFrame(tick); }
      }, { primary: true }),
      ctx.btn("↺ Reset x = 3", () => { playing = false; x = 3.0; ctx.sfx.pop(); render(); }, { className: "diff-btn-sky" }),
    ]);

    render();
  }

  // 3.3: Differential Error Bars
  function mountDyErrorBars(ctx) {
    const svg = ctx.svg("Measurement uncertainty box amplified by slope", "0 0 640 400");
    ctx.stage.append(svg);

    let x0 = 1.2;
    let dx = 0.25;
    let fnKey = "cubic"; // cubic | tan

    const fnMap = {
      cubic: { label: "0.3x³ − x + 2.2", f: (x) => 0.3 * x * x * x - x + 2.2, df: (x) => 0.9 * x * x - 1 },
      tan: { label: "2.2 + 1.4 sin(1.5x)", f: (x) => 2.2 + 1.4 * Math.sin(1.5 * x), df: (x) => 2.1 * Math.cos(1.5 * x) },
    };

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => 320 + x * 90;
    const toPy = (y) => 316 - y * 50;

    const hX = ctx.handle(handleLayer, toPx(x0), toPy(fnMap[fnKey].f(x0)), {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "x₀",
      pulse: true,
      attrs: { "aria-label": "Drag measurement center x0" },
      onDrag: {
        onMove: (px) => {
          x0 = clamp(Math.round(((px - 320) / 90) * 20) / 20, -2.0, 2.0);
          ctx.sfx.tone(240 + Math.abs(fnMap[fnKey].df(x0)) * 60, 0.05);
          render();
        },
      },
    });

    const hBand = ctx.handle(handleLayer, toPx(x0 + dx), 344, {
      color: "#d97706",
      r: 12,
      hitR: 24,
      label: "±dx",
      attrs: { "aria-label": "Drag input error bar dx" },
      onDrag: {
        onMove: (px) => {
          dx = clamp(Math.round((Math.abs(px - toPx(x0)) / 90) * 20) / 20, 0.08, 0.6);
          ctx.sfx.tone(360 - dx * 90, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const cur = fnMap[fnKey];
      ctx.shape(layer, "rect", { x: 64, y: 40, width: 512, height: 318, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      const pts = [];
      for (let i = 0; i <= 90; i++) {
        const xv = -2.6 + (i / 90) * 5.2;
        pts.push([toPx(xv), clamp(toPy(cur.f(xv)), 44, 354)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });

      const y0 = cur.f(x0);
      const slope = cur.df(x0);
      const dy = Math.abs(slope) * dx;
      const px = toPx(x0);
      const py = clamp(toPy(y0), 48, 350);
      const halfW = dx * 90;
      const halfH = clamp(dy * 50, 2, 130);

      // Input uncertainty band (vertical slab) and output error band (horizontal slab)
      ctx.shape(layer, "rect", { x: px - halfW, y: 44, width: halfW * 2, height: 310, fill: "var(--d-sky-soft)", opacity: 0.35 });
      ctx.shape(layer, "rect", { x: 68, y: clamp(py - halfH, 44, 350), width: 504, height: Math.min(halfH * 2, 306), fill: "var(--d-amber-soft)", opacity: 0.45 });
      ctx.shape(layer, "rect", { x: px - halfW, y: clamp(py - halfH, 44, 350), width: halfW * 2, height: Math.min(halfH * 2, 306), fill: "none", stroke: "var(--d-amber)", "stroke-width": 2.5 });

      ctx.shape(layer, "line", {
        x1: px - halfW,
        y1: clamp(toPy(y0 - slope * dx), 44, 354),
        x2: px + halfW,
        y2: clamp(toPy(y0 + slope * dx), 44, 354),
        stroke: "var(--d-red)",
        "stroke-width": 4,
      });

      callout(ctx, layer, 174, 66, cur.label, { fontSize: 12.5, color: "var(--d-mint-ink)" });
      callout(ctx, layer, 480, 66, `|dy| = |f'|·dx = ${fmt(dy, 3)}`, { fontSize: 12.5, color: "var(--d-amber-ink)" });

      moveHandle(hX, px, py);
      moveHandle(hBand, px + halfW, 344);

      ctx.status(Math.abs(slope) < 0.35 ? "😌 Near a flat turning point! Output error shrinks almost to zero!" : `Steep slope |f'|=${fmt(Math.abs(slope), 2)} stretches ±${fmt(dx, 2)} into ±${fmt(dy, 3)}!`);
      addReadout(ctx, [
        ["Center x₀", fmt(x0, 2), "var(--d-mint-ink)"],
        ["Input Error ±dx", `±${fmt(dx, 2)}`, "var(--d-sky-ink)"],
        ["Slope |f'(x₀)|", fmt(Math.abs(slope), 2)],
        ["Output Band ±dy", `±${fmt(dy, 3)}`, "var(--d-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "cubic", label: "Cubic (Flat Spot)" },
          { value: "tan", label: "Sine Wave" },
        ],
        fnKey,
        (v) => { fnKey = v; ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 3.4: Implicit Circle & Hyperbola Tangents
  function mountImplicitCircleTangents(ctx) {
    const svg = ctx.svg("Implicit circle and hyperbola tangents", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "circle"; // circle: x^2+y^2=R^2 | hyper: x^2-y^2=a^2
    let theta = 0.72;
    const R = 2.4;

    const ox = 320;
    const oy = 200;
    const sc = 52;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hP = ctx.handle(handleLayer, ox, oy, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag point P along the implicit curve" },
      onDrag: {
        onMove: (px, py) => {
          if (mode === "circle") {
            theta = Math.atan2(oy - py, px - ox);
          } else {
            theta = clamp((oy - py) / 110, -1.05, 1.05);
          }
          ctx.sfx.tone(260 + Math.abs(theta) * 90, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: 72, y1: oy, x2: 568, y2: oy, stroke: "var(--d-line)", "stroke-width": 1.6 });
      ctx.shape(layer, "line", { x1: ox, y1: 38, x2: ox, y2: 362, stroke: "var(--d-line)", "stroke-width": 1.6 });

      let x, y, dydx;
      if (mode === "circle") {
        ctx.shape(layer, "circle", { cx: ox, cy: oy, r: R * sc, fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });
        x = R * Math.cos(theta);
        y = R * Math.sin(theta);
        dydx = Math.abs(y) > 0.08 ? -x / y : Infinity;
      } else {
        const a = 1.5;
        const ptsR = [];
        const ptsL = [];
        for (let i = 0; i <= 60; i++) {
          const t = -1.15 + (i / 60) * 2.3;
          const vx = a * Math.cosh(t);
          const vy = a * Math.sinh(t);
          ptsR.push([ox + vx * sc, oy - vy * sc]);
          ptsL.push([ox - vx * sc, oy - vy * sc]);
        }
        ctx.shape(layer, "path", { d: pathFromPoints(ptsR), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });
        ctx.shape(layer, "path", { d: pathFromPoints(ptsL), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });
        x = a * Math.cosh(theta);
        y = a * Math.sinh(theta);
        dydx = Math.abs(y) > 0.08 ? x / y : Infinity;
      }

      const px = ox + x * sc;
      const py = oy - y * sc;
      // Tangent vector (dx, dy) proportional to (-y, x) for circle or (y, x) for hyperbola
      const tx = mode === "circle" ? -y : y;
      const ty = x;
      const len = Math.hypot(tx, ty) || 1;
      const ux = (tx / len) * 90;
      const uy = (ty / len) * 90;

      ctx.shape(layer, "line", { x1: ox, y1: oy, x2: px, y2: py, stroke: "var(--d-sky)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "line", { x1: px - ux, y1: py + uy, x2: px + ux, y2: py - uy, stroke: "var(--d-amber)", "stroke-width": 4, "stroke-linecap": "round" });

      callout(ctx, layer, 138, 62, mode === "circle" ? "x² + y² = r²  (2x dx + 2y dy = 0)" : "x² − y² = a²  (2x dx − 2y dy = 0)", { fontSize: 12.5, color: "var(--d-mint-ink)" });
      moveHandle(hP, px, py);

      ctx.status(
        !Number.isFinite(dydx)
          ? "Vertical tangent! y = 0 makes dy/dx undefined, yet x dx = 0 still holds!"
          : `Implicit slope dy/dx = ${mode === "circle" ? "−x/y" : "+x/y"} = ${fmt(dydx, 2)}`,
      );
      addReadout(ctx, [
        ["Point (x, y)", `(${fmt(x, 2)}, ${fmt(y, 2)})`, "var(--d-mint-ink)"],
        ["Slope Formula", mode === "circle" ? "−x / y" : "+x / y", "var(--d-sky-ink)"],
        ["dy / dx", Number.isFinite(dydx) ? fmt(dydx, 2) : "Vertical (∞)", "var(--d-amber-ink)"],
        ["Differential Eq", mode === "circle" ? "x dx + y dy = 0" : "x dx − y dy = 0"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "circle", label: "Circle x²+y²" },
          { value: "hyper", label: "Hyperbola x²−y²" },
        ],
        mode,
        (v) => { mode = v; theta = v === "circle" ? 0.72 : 0.55; ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 3.5: Logarithmic Differentials d(ln x) = dx / x
  function mountLogDifferentialRelative(ctx) {
    const svg = ctx.svg("Logarithmic differential turning absolute step into relative change", "0 0 640 400");
    ctx.stage.append(svg);

    let x0 = 2.0;
    let dx = 0.4;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => 76 + (x / 5.5) * 488;
    const toPy = (y) => 242 - y * 92;

    const hX = ctx.handle(handleLayer, toPx(x0), toPy(Math.log(x0)), {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "x₀",
      pulse: true,
      attrs: { "aria-label": "Drag x0 along ln(x)" },
      onDrag: {
        onMove: (px) => {
          x0 = clamp(Math.round(((px - 76) / 488) * 5.5 * 20) / 20, 0.5, 4.5);
          ctx.sfx.tone(240 + x0 * 50, 0.05);
          render();
        },
      },
    });

    const hDx = ctx.handle(handleLayer, toPx(x0 + dx), toPy(Math.log(x0 + dx)), {
      color: "#d97706",
      r: 12,
      hitR: 24,
      label: "dx",
      attrs: { "aria-label": "Drag step dx" },
      onDrag: {
        onMove: (px) => {
          const x1 = clamp(Math.round(((px - 76) / 488) * 5.5 * 20) / 20, x0 + 0.05, 5.3);
          dx = clamp(Math.round((x1 - x0) * 20) / 20, 0.05, 1.5);
          ctx.sfx.tone(360 - dx * 60, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 64, y: 40, width: 512, height: 312, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(layer, "line", { x1: 76, y1: toPy(0), x2: 564, y2: toPy(0), stroke: "var(--d-axis)", "stroke-width": 1.6 });

      const pts = [];
      for (let i = 1; i <= 80; i++) {
        const xv = 0.25 + (i / 80) * 5.1;
        pts.push([toPx(xv), clamp(toPy(Math.log(xv)), 46, 344)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });

      const y0 = Math.log(x0);
      const dln = dx / x0;
      const actual = Math.log(x0 + dx) - y0;

      ctx.shape(layer, "line", { x1: toPx(x0), y1: toPy(y0), x2: toPx(x0 + dx), y2: toPy(y0), stroke: "var(--d-sky)", "stroke-width": 3, "stroke-dasharray": "5 3" });
      ctx.shape(layer, "line", { x1: toPx(x0 + dx), y1: toPy(y0), x2: toPx(x0 + dx), y2: toPy(y0 + dln), stroke: "var(--d-amber)", "stroke-width": 4.5 });
      ctx.shape(layer, "line", { x1: toPx(x0), y1: toPy(y0), x2: toPx(x0 + dx), y2: toPy(y0 + dln), stroke: "var(--d-amber)", "stroke-width": 3.5 });

      callout(ctx, layer, 456, 72, `d(ln x) = dx/x = ${fmt(dln * 100, 1)}%`, { fontSize: 13, color: "var(--d-amber-ink)" });
      moveHandle(hX, toPx(x0), clamp(toPy(y0), 48, 344));
      moveHandle(hDx, toPx(x0 + dx), clamp(toPy(Math.log(x0 + dx)), 48, 344));

      ctx.status(`At x=${fmt(x0, 2)}, step dx=${fmt(dx, 2)} is a ${fmt(dln * 100, 1)}% relative jump, matching Δln(x) = ${fmt(actual, 3)}!`);
      addReadout(ctx, [
        ["Base x₀, Step dx", `${fmt(x0, 2)}, ${fmt(dx, 2)}`],
        ["Relative Jump dx/x₀", `${fmt(dln * 100, 2)}%`, "var(--d-amber-ink)"],
        ["d(ln x) = dx/x", fmt(dln, 4), "var(--d-sky-ink)"],
        ["Exact Δ(ln x)", fmt(actual, 4), "var(--d-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("2× Both x & dx", () => {
        if (x0 * 2 + dx * 2 <= 5.2) { x0 *= 2; dx *= 2; }
        else { x0 = 1.0; dx = 0.2; }
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("Reset (x=2, dx=0.4)", () => { x0 = 2.0; dx = 0.4; ctx.sfx.pop(); render(); }, { className: "diff-btn-sky" }),
    ]);

    render();
  }

  // 3.6: Power-Law Sensitivity df/f = n dx/x
  function mountSensitivityRelativeError(ctx) {
    const svg = ctx.svg("Power-law relative sensitivity amplifier", "0 0 640 400");
    ctx.stage.append(svg);

    let pctErr = 3.0; // % error in x
    let powerN = 3; // 1 | 2 | 3

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hPct = ctx.handle(handleLayer, 140 + pctErr * 36, 326, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "%",
      pulse: true,
      attrs: { "aria-label": "Drag input percentage error dx/x" },
      onDrag: {
        onMove: (px) => {
          pctErr = clamp(Math.round(((px - 140) / 36) * 10) / 10, 0.5, 10.0);
          ctx.sfx.tone(240 + pctErr * 28, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const relIn = pctErr / 100;
      const relLin = powerN * relIn;
      const relExact = Math.pow(1 + relIn, powerN) - 1;

      ctx.shape(layer, "rect", { x: 56, y: 44, width: 528, height: 250, rx: 16, fill: "var(--d-card)", stroke: "var(--d-line)" });
      callout(ctx, layer, 320, 72, `f(x) = x^${powerN}  →  df/f = ${powerN}·(dx/x)`, { fontSize: 15, color: "var(--d-mint-ink)" });

      // Side-by-side meters: Input % vs Output %
      const barMaxW = 360;
      const inW = clamp((pctErr / 30) * barMaxW, 8, barMaxW);
      const outW = clamp(((relLin * 100) / 30) * barMaxW, 8, barMaxW);

      ctx.shape(layer, "text", { x: 84, y: 134, "font-size": 13, "font-weight": 800, fill: "var(--d-sky-ink)" }, `Input Error dx/x: +${fmt(pctErr, 1)}%`);
      ctx.shape(layer, "rect", { x: 84, y: 146, width: barMaxW, height: 28, rx: 8, fill: "var(--d-panel)" });
      ctx.shape(layer, "rect", { x: 84, y: 146, width: inW, height: 28, rx: 8, fill: "var(--d-sky-soft)", stroke: "var(--d-sky)", "stroke-width": 2 });

      ctx.shape(layer, "text", { x: 84, y: 212, "font-size": 13, "font-weight": 800, fill: "var(--d-red-ink)" }, `Output Error df/f: +${fmt(relLin * 100, 1)}% (Exact: +${fmt(relExact * 100, 2)}%)`);
      ctx.shape(layer, "rect", { x: 84, y: 224, width: barMaxW, height: 28, rx: 8, fill: "var(--d-panel)" });
      ctx.shape(layer, "rect", { x: 84, y: 224, width: outW, height: 28, rx: 8, fill: "var(--d-red-soft)", stroke: "var(--d-red)", "stroke-width": 2 });

      ctx.shape(layer, "line", { x1: 140, y1: 326, x2: 500, y2: 326, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hPct, 140 + pctErr * 36, 326);

      ctx.status(`A ${fmt(pctErr, 1)}% wiggle in x causes a ${fmt(relLin * 100, 1)}% error in x^${powerN} (${powerN}× sensitivity)!`);
      addReadout(ctx, [
        ["Exponent n", `x^${powerN}`, "var(--d-mint-ink)"],
        ["Input Error dx/x", `${fmt(pctErr, 1)}%`, "var(--d-sky-ink)"],
        ["Linear df/f = n dx/x", `${fmt(relLin * 100, 2)}%`, "var(--d-amber-ink)"],
        ["Exact Δf/f", `${fmt(relExact * 100, 2)}%`, "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "Length (x¹)" },
          { value: "2", label: "Area (x²)" },
          { value: "3", label: "Volume (x³)" },
        ],
        String(powerN),
        (v) => { powerN = Number(v); ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 3.7: Parametric Velocity Vectors
  function mountParametricVelocityVectors(ctx) {
    const svg = ctx.svg("Parametric curve and tangent velocity vector", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "lissajous"; // lissajous | cycloid
    let t = 1.1;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function pos(tv) {
      if (mode === "lissajous") return [2.4 * Math.sin(tv), 1.6 * Math.sin(2 * tv)];
      return [0.75 * (tv - Math.sin(tv)) - 2.3, 0.75 * (1 - Math.cos(tv)) - 0.7];
    }
    function vel(tv) {
      if (mode === "lissajous") return [2.4 * Math.cos(tv), 3.2 * Math.cos(2 * tv)];
      return [0.75 * (1 - Math.cos(tv)), 0.75 * Math.sin(tv)];
    }

    const toPx = (x) => 320 + x * 82;
    const toPy = (y) => 190 - y * 70;

    const hT = ctx.handle(handleLayer, 140 + t * 62, 344, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag parameter t along the curve" },
      onDrag: {
        onMove: (px) => {
          t = clamp(Math.round(((px - 140) / 62) * 20) / 20, 0, 6.28);
          ctx.sfx.tone(240 + Math.hypot(...vel(t)) * 45, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 56, y: 36, width: 528, height: 280, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const tv = (i / 100) * Math.PI * 2;
        const [x, y] = pos(tv);
        pts.push([toPx(x), toPy(y)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });

      const [x, y] = pos(t);
      const [vx, vy] = vel(t);
      const px = toPx(x);
      const py = toPy(y);
      const tipX = px + vx * 34;
      const tipY = py - vy * 34;

      // Component arrows dx/dt and dy/dt + velocity vector dr/dt
      ctx.shape(layer, "line", { x1: px, y1: py, x2: tipX, y2: py, stroke: "var(--d-sky)", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
      ctx.shape(layer, "line", { x1: tipX, y1: py, x2: tipX, y2: tipY, stroke: "var(--d-amber)", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
      ctx.shape(layer, "line", { x1: px, y1: py, x2: tipX, y2: tipY, stroke: "var(--d-red)", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(layer, "circle", { cx: px, cy: py, r: 7, fill: "var(--d-mint)", stroke: "var(--d-card)", "stroke-width": 2 });

      ctx.shape(layer, "line", { x1: 140, y1: 344, x2: 530, y2: 344, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hT, 140 + t * 62, 344);

      const speed = Math.hypot(vx, vy);
      ctx.status(speed < 0.15 ? "🛑 Cusp stop! Cycloid velocity (x', y') momentarily hits (0, 0)!" : `Velocity dr/dt = (${fmt(vx, 2)}, ${fmt(vy, 2)}), speed = ${fmt(speed, 2)}`, speed < 0.15 ? "warn" : "");
      addReadout(ctx, [
        ["Parameter t", `${fmt(t, 2)} rad`, "var(--d-amber-ink)"],
        ["Position (x, y)", `(${fmt(x, 2)}, ${fmt(y, 2)})`, "var(--d-mint-ink)"],
        ["Velocity (x', y')", `(${fmt(vx, 2)}, ${fmt(vy, 2)})`, "var(--d-red-ink)"],
        ["Speed |dr/dt|", fmt(speed, 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "lissajous", label: "Figure-8 Loop" },
          { value: "cycloid", label: "Cycloid Cusp" },
        ],
        mode,
        (v) => { mode = v; t = v === "cycloid" ? 0.0 : 1.1; ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 3.8: Curvature & Osculating Circle
  function mountCurvatureOsculatingCircle(ctx) {
    const svg = ctx.svg("Osculating kissing circle matching curvature", "0 0 640 400");
    ctx.stage.append(svg);

    let x0 = 0.25;
    let fnKey = "parabola"; // parabola | sine

    const fns = {
      parabola: { f: (x) => 0.45 * x * x + 0.6, df: (x) => 0.9 * x, d2f: () => 0.9, label: "y = 0.45x² + 0.6" },
      sine: { f: (x) => 1.6 + 0.85 * Math.cos(x * 1.4), df: (x) => -1.19 * Math.sin(x * 1.4), d2f: (x) => -1.666 * Math.cos(x * 1.4), label: "y = 1.6 + 0.85 cos(1.4x)" },
    };

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => 320 + x * 88;
    const toPy = (y) => 324 - y * 70;

    const hX = ctx.handle(handleLayer, toPx(x0), toPy(fns[fnKey].f(x0)), {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag point P to fit the kissing circle" },
      onDrag: {
        onMove: (px) => {
          x0 = clamp(Math.round(((px - 320) / 88) * 20) / 20, -2.1, 2.1);
          ctx.sfx.tone(240 + Math.abs(fns[fnKey].d2f(x0)) * 90, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const cur = fns[fnKey];
      ctx.shape(layer, "rect", { x: 56, y: 38, width: 528, height: 324, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      const pts = [];
      for (let i = 0; i <= 90; i++) {
        const xv = -2.6 + (i / 90) * 5.2;
        pts.push([toPx(xv), clamp(toPy(cur.f(xv)), 42, 358)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4.5 });

      const y0 = cur.f(x0);
      const yp = cur.df(x0);
      const ypp = cur.d2f(x0);
      const denom = Math.pow(1 + yp * yp, 1.5);
      const kappa = Math.abs(ypp) / denom;
      const R = kappa > 0.04 ? Math.min(18, 1 / kappa) : 18;

      // Unit normal pointing toward center of curvature
      const sign = ypp >= 0 ? 1 : -1;
      const nLen = Math.hypot(-yp, 1);
      const nx = (-yp / nLen) * sign;
      const ny = (1 / nLen) * sign;
      const cx = x0 + nx * R;
      const cy = y0 + ny * R;

      if (kappa > 0.05 && R < 8) {
        ctx.shape(layer, "circle", { cx: toPx(cx), cy: toPy(cy), r: R * 78, fill: "var(--d-sky-soft)", "fill-opacity": 0.25, stroke: "var(--d-sky)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
        ctx.shape(layer, "line", { x1: toPx(x0), y1: toPy(y0), x2: toPx(cx), y2: toPy(cy), stroke: "var(--d-amber)", "stroke-width": 2.2 });
        ctx.shape(layer, "circle", { cx: toPx(cx), cy: toPy(cy), r: 4.5, fill: "var(--d-sky)" });
      }
      callout(ctx, layer, 174, 62, cur.label, { fontSize: 12.5, color: "var(--d-mint-ink)" });
      moveHandle(hX, toPx(x0), clamp(toPy(y0), 46, 354));

      ctx.status(kappa < 0.08 ? "📏 Inflection! Curvature κ ≈ 0 so the osculating circle flattens into a straight line!" : `Curvature κ = ${fmt(kappa, 2)} · Kissing circle radius R = ${fmt(R, 2)}`);
      addReadout(ctx, [
        ["Point x₀", fmt(x0, 2), "var(--d-amber-ink)"],
        ["Second Deriv f''", fmt(ypp, 2)],
        ["Curvature κ", fmt(kappa, 3), "var(--d-sky-ink)"],
        ["Radius R = 1/κ", kappa > 0.05 ? fmt(R, 2) : "∞ (Flat)", "var(--d-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "parabola", label: "Parabola" },
          { value: "sine", label: "Cosine Wave" },
        ],
        fnKey,
        (v) => { fnKey = v; x0 = 0.0; ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  S.registerUnit("differentials", "u3-one-variable-differentials", [
    {
      id: "newton-raphson",
      tier: "hs",
      icon: "🎯",
      title: "Newton-Raphson Root Hopper",
      prompt: "Drag x₀ and tap Step Tangent — ride linearizations straight onto the root!",
      speech: {
        en: "Follow each tangent line down to the axis and watch Newton's method lock onto the root in just a few hops!",
        fr: "Suis chaque tangente jusqu'à l'axe et regarde la méthode de Newton trouver la racine en quelques sauts !",
        zh: "顺着每一步切线滑到横轴，牛顿迭代法只需几步就能精准锁定方程的根！",
        yue: "跟住每一步切線落到橫軸，牛頓法好快就可以鎖定方程式嘅根！",
      },
      biggerIdea: {
        summary: "To solve f(x) = 0, replace f by its tangent line at xₙ and find where that line hits zero: xₙ₊₁ = xₙ − f(xₙ)/f'(xₙ).",
        formula: "xₙ₊₁ = xₙ − f(xₙ) / f'(xₙ)",
        note: "Near a simple root, correct digits roughly double on every single hop (quadratic convergence)!",
      },
      mount: (ctx) => mountNewtonRaphson(wrapCtx(ctx)),
    },
    {
      id: "related-rates-ladder",
      tier: "hs",
      icon: "📐",
      title: "Related Rates Ladder Slider",
      prompt: "Slide the ladder foot away from the wall — watch dy/dt speed up as height drops!",
      speech: {
        en: "Pull the bottom of a ten-foot ladder out steadily and watch the top speed up faster and faster!",
        fr: "Écarte le pied de l'échelle à vitesse constante et regarde le sommet tomber de plus en plus vite !",
        zh: "匀速向外拉动梯子底部，你会发现梯子顶端向下滑落的速度越来越快！",
        yue: "勻速向外面拉開梯底，你會見到梯頂向下跌嘅速度越嚟越快！",
      },
      biggerIdea: {
        summary: "Because x² + y² = 100 stays fixed, differentiating with respect to time links the two speeds: 2x(dx/dt) + 2y(dy/dt) = 0.",
        formula: "dy/dt = −(x / y) · dx/dt",
        note: "As y shrinks near the floor, dividing by tiny y sends |dy/dt| soaring!",
      },
      mount: (ctx) => mountRelatedRatesLadder(wrapCtx(ctx)),
    },
    {
      id: "dy-error-bars",
      tier: "hs",
      icon: "📊",
      title: "Differential Error Bars",
      prompt: "Drag x₀ and error bar ±dx — see steep slopes stretch tiny input errors wide while flat peaks silence them!",
      speech: {
        en: "Slide an input error band along the curve and watch steep slopes magnify uncertainty while flat spots calm it down!",
        fr: "Déplace une barre d'erreur le long de la courbe et vois les pentes raides amplifier l'incertitude !",
        zh: "把误差带沿着曲线滑动，陡峭处误差被放大，而波峰波谷处误差几乎归零！",
        yue: "將誤差帶沿住曲線滑動，斜坡位會放大誤差，而平緩位誤差就會縮細！",
      },
      biggerIdea: {
        summary: "A small measurement uncertainty ±dx propagates through f(x) multiplied by the local derivative magnitude: |dy| ≈ |f'(x₀)|·|dx|.",
        formula: "dy = f'(x₀) dx   ⇒   σ_y ≈ |f'(x₀)| σ_x",
        note: "Engineers pick operating points near flat derivatives (f' ≈ 0) so sensor jitter hardly affects the output!",
      },
      mount: (ctx) => mountDyErrorBars(wrapCtx(ctx)),
    },
    {
      id: "implicit-circle-tangents",
      tier: "hs",
      icon: "⭕",
      title: "Implicit Circle & Hyperbola Tangents",
      prompt: "Drag point P around x² + y² = r² or x² − y² = a² — watch implicit tangents follow dy/dx = ∓x/y!",
      speech: {
        en: "Glide around a circle or hyperbola and watch implicit differentials tilt the tangent without solving for y!",
        fr: "Glisse sur un cercle ou une hyperbole et vois la différentiation implicite tracer chaque tangente !",
        zh: "沿着圆或双曲线拖动点 P，不用解出 y(x) 也能直接算出切线斜率！",
        yue: "沿住圓形或者雙曲線拖動點 P，唔使解出 y(x) 都直接搵到切線斜率！",
      },
      biggerIdea: {
        summary: "Taking differentials of both sides of x² + y² = r² gives 2x dx + 2y dy = 0 immediately, telling us dy/dx = −x/y everywhere y ≠ 0.",
        formula: "x dx ± y dy = 0   ⇒   dy/dx = ∓x / y",
        note: "Notice how the tangent to a circle is always perpendicular to its radius vector (x, y)!",
      },
      mount: (ctx) => mountImplicitCircleTangents(wrapCtx(ctx)),
    },
    {
      id: "log-differential-relative",
      tier: "hs",
      icon: "🔬",
      title: "Logarithmic Differential d(ln x)",
      prompt: "Drag x₀ and step dx on ln(x) — double both together and watch d(ln x) = dx/x stay identical!",
      speech: {
        en: "Explore the logarithm curve and discover why its differential equals relative percentage change dx over x!",
        fr: "Explore le logarithme et découvre pourquoi sa différentielle vaut la variation relative dx sur x !",
        zh: "拖动对数曲线上的点和步长，同时把 x 和 dx 翻倍，相对变化率 dx/x 竟然纹丝不动！",
        yue: "拖動對數曲線上嘅點同步長，一齊將 x 同 dx 乘二，相對變化率 dx/x 完全唔變！",
      },
      biggerIdea: {
        summary: "Because the slope of ln(x) is 1/x, a change dx shifts ln(x) by dx/x — turning absolute steps into scale-free fractional growth.",
        formula: "d(ln x) = dx / x",
        note: "Economists and biologists plot data on log scales so equal vertical ticks mean equal percent growth!",
      },
      mount: (ctx) => mountLogDifferentialRelative(wrapCtx(ctx)),
    },
    {
      id: "sensitivity-relative-error",
      tier: "hs",
      icon: "🎚️",
      title: "Power-Law Sensitivity df/f",
      prompt: "Drag % error in x and switch x¹, x², x³ — watch volume triple every tiny measurement error!",
      speech: {
        en: "Compare length, area, and volume to see why a tiny measurement error triples in three dimensions!",
        fr: "Compare longueur, aire et volume pour voir une petite erreur tripler en trois dimensions !",
        zh: "切换一次方、二次方和三次方，感受为什么体积对半径误差的敏感度是三倍！",
        yue: "切換一次方、二次方同三次方，睇下點解體積對半徑誤差嘅敏感度係三倍！",
      },
      biggerIdea: {
        summary: "Taking logarithmic differentials of f = xⁿ gives ln f = n ln x, so df/f = n (dx/x): the exponent n multiplies relative error directly.",
        formula: "df / f = n · (dx / x)",
        note: "For products xᵃ yᵇ, relative errors add weighted by their exponents: a(dx/x) + b(dy/y)!",
      },
      mount: (ctx) => mountSensitivityRelativeError(wrapCtx(ctx)),
    },
    {
      id: "parametric-velocity-vectors",
      tier: "hs",
      icon: "🚀",
      title: "Parametric Velocity Vectors",
      prompt: "Drag time t along a Figure-8 or Cycloid — watch velocity vector dr/dt = (x'(t), y'(t)) steer the path!",
      speech: {
        en: "Slide along a glowing parametric loop and watch the velocity vector point tangent at every instant!",
        fr: "Glisse le long d'une courbe paramétrique et regarde le vecteur vitesse diriger le mouvement !",
        zh: "沿着参数曲线拖动时间 t，观察速度矢量如何时刻指明前进的切线方向！",
        yue: "沿住參數曲線拖動時間 t，睇下速度向量點樣時刻指住切線方向！",
      },
      biggerIdea: {
        summary: "A parametric differential dr = (dx, dy) = (x'(t), y'(t)) dt gives both direction and speed |dr/dt| = √(x'² + y'²).",
        formula: "dr/dt = (x'(t), y'(t)),   dy/dx = y'(t) / x'(t)",
        note: "On the Cycloid cusp at t = 0, both x' and y' hit zero simultaneously, letting a smooth formula make a sharp corner!",
      },
      mount: (ctx) => mountParametricVelocityVectors(wrapCtx(ctx)),
    },
    {
      id: "curvature-osculating-circle",
      tier: "hs",
      icon: "🎡",
      title: "Curvature & Osculating Circle",
      prompt: "Slide point P along the curve — watch the kissing osculating circle shrink at sharp bends!",
      speech: {
        en: "Slide along the wave and watch the kissing circle grow huge on straight stretches and shrink at tight bends!",
        fr: "Glisse le long de la courbe et vois le cercle osculateur rapetisser dans les virages serrés !",
        zh: "沿着曲线滑动点 P，越弯的地方吻切圆越小，拐点处吻切圆则舒展成直线！",
        yue: "沿住曲線滑動點 P，越彎嘅位吻切圓就越細，拐點處會伸展成直線！",
      },
      biggerIdea: {
        summary: "The osculating circle matches position, slope f', and second derivative f'' at P. Its radius R = 1/κ measures how sharply the tangent turns.",
        formula: "κ = |f''(x)| / (1 + f'(x)²)^{3/2},   R = 1/κ",
        note: "At an inflection point on Cosine Wave where f'' = 0, curvature vanishes and R → ∞.",
      },
      mount: (ctx) => mountCurvatureOsculatingCircle(wrapCtx(ctx)),
    },
  ]);
})();
