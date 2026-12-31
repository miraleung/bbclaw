/* Unit 4 (HS / UG): Limits, Matrices, Rational Functions & 3D Projections — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const G = window.StemEngines.graph;
  const Geo = window.StemEngines.geometry;
  const P = window.StemEngines.prob;
  const { clamp, fmt, safeDiv } = C;

  function H() {
    return window.HsmLab;
  }

  // 1. UG: Exponentials & Log Mirror (existing)
  function mountExpLogMirror(ctx) {
    const lab = H();
    const svg = ctx.svg("Exponential y = b^x mirrored across y = x to log_b(x)", "0 0 640 400");
    ctx.stage.append(svg);

    const ox = 250;
    const oy = 250;
    const scale = 34;
    const toPx = (x, y) => [ox + x * scale, oy - y * scale];

    let base = 2;
    let u = 1.5;

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ptHandle = ctx.handle(handleLayer, ...toPx(u, Math.pow(base, u)), {
      color: "var(--hsm-svg-green)",
      r: 13,
      hitR: 24,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag exponential sample point along y = b^x" },
      onDrag: {
        onMove: (px) => {
          const nextU = clamp(Math.round(((px - ox) / scale) * 4) / 4, -2, 2.5);
          if (nextU !== u) { u = nextU; ctx.sfx.tone(240 + Math.pow(base, u) * 35, 0.06); render(); }
        },
      },
    });

    function render() {
      gridLayer.replaceChildren();
      curveLayer.replaceChildren();

      for (let gx = -5; gx <= 9; gx++) {
        const [px] = toPx(gx, 0);
        if (px < 40 || px > 600) continue;
        ctx.shape(gridLayer, "line", { x1: px, y1: 36, x2: px, y2: 362, stroke: gx === 0 ? "var(--ink)" : "var(--line)", "stroke-width": gx === 0 ? 2 : 1, opacity: gx === 0 ? 0.5 : 0.65 });
      }
      for (let gy = -3; gy <= 6; gy++) {
        const [, py] = toPx(0, gy);
        if (py < 36 || py > 362) continue;
        ctx.shape(gridLayer, "line", { x1: 40, y1: py, x2: 600, y2: py, stroke: gy === 0 ? "var(--ink)" : "var(--line)", "stroke-width": gy === 0 ? 2 : 1, opacity: gy === 0 ? 0.5 : 0.65 });
      }

      ctx.shape(curveLayer, "line", { x1: toPx(-3, -3)[0], y1: toPx(-3, -3)[1], x2: toPx(6, 6)[0], y2: toPx(6, 6)[1], stroke: "var(--ink)", "stroke-width": 2, "stroke-dasharray": "6 5", opacity: 0.55 });
      ctx.shape(curveLayer, "text", { x: toPx(5.2, 5.6)[0], y: toPx(5.2, 5.6)[1], "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, "y = x mirror");

      const expPts = [];
      for (let xx = -4.5; xx <= 4.5; xx += 0.08) {
        const yy = Math.pow(base, xx);
        if (yy <= 6.2) expPts.push(toPx(xx, yy));
      }
      ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(expPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4 });

      const logPts = [];
      for (let xx = 0.06; xx <= 9.5; xx += 0.1) {
        const yy = Math.log(xx) / Math.log(base);
        if (yy >= -3.1 && yy <= 6.2) logPts.push(toPx(xx, yy));
      }
      ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(logPts), fill: "none", stroke: "var(--hsm-svg-violet)", "stroke-width": 4 });

      const yVal = Math.pow(base, u);
      const [px1, py1] = toPx(u, clamp(yVal, -3, 6));
      const [px2, py2] = toPx(clamp(yVal, -4, 9.5), u);

      ctx.shape(curveLayer, "line", { x1: px1, y1: py1, x2: px2, y2: py2, stroke: "var(--hsm-svg-amber)", "stroke-width": 2, "stroke-dasharray": "4 4" });
      ctx.shape(curveLayer, "circle", { cx: px2, cy: py2, r: 7, fill: "var(--hsm-svg-violet)", stroke: "#fff", "stroke-width": 2 });
      ctx.shape(curveLayer, "text", { x: clamp(px2 + 10, 44, 520), y: clamp(py2 + 4, 42, 360), "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-violet)" }, `(${fmt(yVal, 2)}, ${fmt(u, 2)})`);

      lab.moveHandle(ptHandle, px1, py1);

      ctx.status(`P = (${fmt(u, 2)}, ${fmt(yVal, 2)}) on bˣ  ↔  (${fmt(yVal, 2)}, ${fmt(u, 2)}) on log_b(x)`);
      lab.addReadout(ctx, [
        ["Base (b)", base === Math.E ? "e ≈ 2.72" : fmt(base, 1)],
        ["Exponential bˣ", `(${fmt(u, 2)}, ${fmt(yVal, 2)})`, "var(--hsm-svg-green)"],
        ["Logarithm log_b", `(${fmt(yVal, 2)}, ${fmt(u, 2)})`, "var(--hsm-svg-violet)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1.5", label: "b = 1.5" },
          { value: "2", label: "b = 2" },
          { value: String(Math.E), label: "b = e" },
          { value: "3", label: "b = 3" },
        ],
        String(base),
        (v) => { base = Number(v); render(); },
      ),
    ]);

    render();
  }

  // 2. UG: Polar Roses & Lissajous (existing)
  function mountPolarLissajous(ctx) {
    const lab = H();
    const svg = ctx.svg("Polar rose and Lissajous parametric curves", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 320;
    const cy = 200;
    const R = 148;

    let mode = "rose";
    let paramK = 3;
    let phase = Math.PI / 4;

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tunerHandle = ctx.handle(handleLayer, cx + R * Math.cos(phase), cy - R * Math.sin(phase), {
      color: "var(--hsm-svg-violet)",
      r: 13,
      hitR: 24,
      label: "φ",
      pulse: true,
      attrs: { "aria-label": "Drag phase and petal parameter handle" },
      onDrag: {
        onMove: (px, py) => {
          phase = Math.atan2(cy - py, px - cx);
          ctx.sfx.tone(260 + (Math.cos(phase) + 1) * 120, 0.05);
          render();
        },
      },
    });

    function render() {
      bgLayer.replaceChildren();
      curveLayer.replaceChildren();

      for (const ring of [0.33, 0.66, 1]) {
        ctx.shape(bgLayer, "circle", { cx, cy, r: R * ring, fill: "none", stroke: "var(--line)", "stroke-dasharray": ring < 1 ? "4 4" : "" });
      }
      ctx.shape(bgLayer, "line", { x1: cx - R - 18, y1: cy, x2: cx + R + 18, y2: cy, stroke: "var(--line-strong)" });
      ctx.shape(bgLayer, "line", { x1: cx, y1: cy - R - 18, x2: cx, y2: cy + R + 18, stroke: "var(--line-strong)" });

      const pts = [];
      if (mode === "rose") {
        const steps = 260;
        for (let i = 0; i <= steps; i++) {
          const t = (i / steps) * Math.PI * 2;
          const rVal = R * Math.cos(paramK * (t - phase));
          pts.push([cx + rVal * Math.cos(t), cy - rVal * Math.sin(t)]);
        }
        ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(pts), fill: "var(--hsm-svg-green)", "fill-opacity": 0.14, stroke: "var(--hsm-svg-green)", "stroke-width": 3.5 });
        const petals = paramK % 2 === 0 ? paramK * 2 : paramK;
        ctx.status(`Polar Rose r = cos(${paramK}(θ − φ)) → ${petals} petals!`);
        lab.addReadout(ctx, [
          ["Equation", `r = cos(${paramK}(θ − φ))`],
          ["Petals", `${petals} petals`],
          ["Rotation φ", `${Math.round((phase * 180) / Math.PI)}°`, "var(--hsm-svg-violet)"],
        ]);
      } else {
        const aFreq = paramK;
        const bFreq = paramK === 2 ? 3 : paramK === 3 ? 4 : paramK === 4 ? 5 : 2;
        for (let i = 0; i <= 280; i++) {
          const t = (i / 280) * Math.PI * 2;
          pts.push([cx + R * Math.sin(aFreq * t + phase), cy - R * Math.sin(bFreq * t)]);
        }
        ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--hsm-svg-sky)", "stroke-width": 3.5 });
        ctx.status(`Lissajous (${aFreq}:${bFreq}) phase δ = ${Math.round((phase * 180) / Math.PI)}°`);
        lab.addReadout(ctx, [
          ["Parametric", `x = sin(${aFreq}t + δ), y = sin(${bFreq}t)`],
          ["Freq Ratio", `${aFreq} : ${bFreq}`],
          ["Phase δ", `${Math.round((phase * 180) / Math.PI)}°`, "var(--hsm-svg-violet)"],
        ]);
      }

      lab.moveHandle(tunerHandle, cx + R * Math.cos(phase), cy - R * Math.sin(phase));
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "rose", label: "🌸 Polar Rose" },
          { value: "lissajous", label: "〰 Lissajous" },
        ],
        mode,
        (v) => { mode = v; render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "k = 2" },
          { value: "3", label: "k = 3" },
          { value: "4", label: "k = 4" },
          { value: "5", label: "k = 5" },
        ],
        String(paramK),
        (v) => { paramK = Number(v); render(); },
      ),
    ]);

    render();
  }

  // 3. UG: Hyperbola Asymptotes & Eccentricity (existing)
  function mountHyperbolaAsymptotes(ctx) {
    const lab = H();
    const svg = ctx.svg("Hyperbola branches, asymptotes, focal difference, and eccentricity gauge", "0 0 640 400");
    ctx.stage.append(svg);

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "hsm-hyper-clip" });
    ctx.shape(clip, "rect", { x: 30, y: 20, width: 580, height: 302, rx: 14 });

    const ox = 320;
    const oy = 171;
    const sc = 34;
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];

    let a = 2.0;
    let b = 1.6;
    let t = 0.75;
    let branch = 1;

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "clip-path": "url(#hsm-hyper-clip)", "pointer-events": "none" });
    const gaugeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function clampTForBounds(candT) {
      const lim = Math.min(1.5, Math.acosh(Math.max(1, 7.4 / a)), Math.asinh(3.8 / b));
      return clamp(candT, -lim, lim);
    }

    function nudgePFromSmallAxes() {
      if (branch === 1 && (a <= 0.9 || b <= 0.9) && Math.abs(t) < 0.65) {
        t = clampTForBounds(t >= 0 ? 0.72 : -0.72);
      }
    }

    const aHandle = ctx.handle(handleLayer, ...toPx(a, 0), {
      color: "var(--hsm-svg-green)",
      r: 12,
      hitR: 24,
      label: "a",
      attrs: { "aria-label": "Drag hyperbola vertex a" },
      onDrag: {
        onMove: (px) => {
          const nextA = clamp(Math.round(((px - ox) / sc) * 10) / 10, 0.5, 4.0);
          if (nextA !== a) { a = nextA; t = clampTForBounds(t); nudgePFromSmallAxes(); ctx.sfx.tone(240 + a * 45, 0.05); render(); }
        },
      },
    });

    const bHandle = ctx.handle(handleLayer, ...toPx(0, b), {
      color: "var(--hsm-svg-violet)",
      r: 12,
      hitR: 24,
      label: "b",
      attrs: { "aria-label": "Drag hyperbola co-vertex b" },
      onDrag: {
        onMove: (_px, py) => {
          const nextB = clamp(Math.round(((oy - py) / sc) * 10) / 10, 0.5, 3.6);
          if (nextB !== b) { b = nextB; t = clampTForBounds(t); nudgePFromSmallAxes(); ctx.sfx.tone(260 + b * 45, 0.05); render(); }
        },
      },
    });

    const pHandle = ctx.handle(handleLayer, ...toPx(branch * a * Math.cosh(t), b * Math.sinh(t)), {
      color: "var(--hsm-svg-amber)",
      r: 13,
      hitR: 24,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag point P along hyperbola branch" },
      onDrag: {
        onMove: (px, py) => {
          branch = px >= ox ? 1 : -1;
          t = clampTForBounds(Math.asinh((oy - py) / (b * sc)));
          ctx.sfx.tone(290 + Math.abs(t) * 80, 0.04);
          render();
        },
      },
    });

    function render() {
      bgLayer.replaceChildren();
      curveLayer.replaceChildren();
      gaugeLayer.replaceChildren();

      t = clampTForBounds(t);
      const c = Math.hypot(a, b);
      const e = c / a;

      ctx.shape(bgLayer, "rect", { x: 30, y: 20, width: 580, height: 302, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(bgLayer, "line", { x1: 36, y1: oy, x2: 604, y2: oy, stroke: "var(--line-strong)", opacity: 0.7 });
      ctx.shape(bgLayer, "line", { x1: ox, y1: 24, x2: ox, y2: 318, stroke: "var(--line-strong)", opacity: 0.7 });

      ctx.shape(curveLayer, "rect", { x: ox - a * sc, y: oy - b * sc, width: 2 * a * sc, height: 2 * b * sc, fill: "none", stroke: "var(--ink)", "stroke-width": 1.6, "stroke-dasharray": "5 4", opacity: 0.55 });

      const xSpan = 9;
      const ySlope = (b / a) * xSpan;
      ctx.shape(curveLayer, "line", { x1: toPx(-xSpan, -ySlope)[0], y1: toPx(-xSpan, -ySlope)[1], x2: toPx(xSpan, ySlope)[0], y2: toPx(xSpan, ySlope)[1], stroke: "var(--hsm-svg-violet)", "stroke-width": 2, "stroke-dasharray": "6 5" });
      ctx.shape(curveLayer, "line", { x1: toPx(-xSpan, ySlope)[0], y1: toPx(-xSpan, ySlope)[1], x2: toPx(xSpan, -ySlope)[0], y2: toPx(xSpan, -ySlope)[1], stroke: "var(--hsm-svg-violet)", "stroke-width": 2, "stroke-dasharray": "6 5" });

      const rightPts = [];
      const leftPts = [];
      for (let u = -2.2; u <= 2.2; u += 0.08) {
        const xx = a * Math.cosh(u);
        const yy = b * Math.sinh(u);
        rightPts.push(toPx(xx, yy));
        leftPts.push(toPx(-xx, yy));
      }
      ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(rightPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4 });
      ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(leftPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4 });

      const [f1x, f1y] = toPx(-c, 0);
      const [f2x, f2y] = toPx(c, 0);
      ctx.shape(curveLayer, "circle", { cx: f1x, cy: f1y, r: 6, fill: "var(--hsm-svg-coral)", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(curveLayer, "circle", { cx: f2x, cy: f2y, r: 6, fill: "var(--hsm-svg-coral)", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(curveLayer, "text", { x: f1x, y: f1y + 18, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--hsm-svg-coral)" }, "F₁");
      ctx.shape(curveLayer, "text", { x: f2x, y: f2y + 18, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--hsm-svg-coral)" }, "F₂");

      const pxMath = branch * a * Math.cosh(t);
      const pyMath = b * Math.sinh(t);
      const [px, py] = toPx(pxMath, pyMath);
      const d1 = Math.hypot(pxMath + c, pyMath);
      const d2 = Math.hypot(pxMath - c, pyMath);
      ctx.shape(curveLayer, "line", { x1: f1x, y1: f1y, x2: px, y2: py, stroke: "var(--hsm-svg-amber)", "stroke-width": 2.6 });
      ctx.shape(curveLayer, "line", { x1: f2x, y1: f2y, x2: px, y2: py, stroke: "var(--hsm-svg-sky)", "stroke-width": 2.6 });

      ctx.shape(gaugeLayer, "rect", { x: 30, y: 330, width: 580, height: 52, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(gaugeLayer, "line", { x1: 60, y1: 356, x2: 580, y2: 356, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      for (const [mx, lbl, col] of [
        [82, "e=0 Circle", "var(--hsm-svg-green)"],
        [176, "e<1 Ellipse", "var(--hsm-svg-sky)"],
        [274, "e=1 Parabola", "var(--hsm-svg-amber)"],
        [454, "e>1 Hyperbola", "var(--hsm-svg-violet)"],
      ]) {
        ctx.shape(gaugeLayer, "circle", { cx: mx, cy: 356, r: 4.5, fill: col });
        ctx.shape(gaugeLayer, "text", { x: mx, y: 374, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: col }, lbl);
      }
      const markerX = clamp(274 + (e - 1) * 90, 282, 574);
      ctx.shape(gaugeLayer, "circle", { cx: markerX, cy: 356, r: 8, fill: "var(--hsm-svg-coral)", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(gaugeLayer, "text", { x: markerX, y: 344, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--hsm-svg-coral)" }, `e = ${fmt(e, 2)}`);

      lab.moveHandle(aHandle, ...toPx(a, 0));
      lab.moveHandle(bHandle, ...toPx(0, b));
      lab.moveHandle(pHandle, px, py);

      ctx.status(`||PF₁| − |PF₂|| = |${fmt(d1, 2)} − ${fmt(d2, 2)}| = ${fmt(Math.abs(d1 - d2), 2)} = 2a`);
      lab.addReadout(ctx, [
        ["||PF₁| − |PF₂||", `${fmt(Math.abs(d1 - d2), 2)} (= 2a)`, "var(--hsm-svg-green)"],
        ["Asymptotes", `y = ±(${fmt(b / a, 2)})x`, "var(--hsm-svg-violet)"],
        ["Eccentricity e=c/a", `${fmt(e, 2)} (> 1)`, "var(--hsm-svg-coral)"],
        ["Semi-axes (a, b)", `a = ${fmt(a, 2)}, b = ${fmt(b, 2)}`],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("⚖️ Rectangular (a=b)", () => { a = 2.0; b = 2.0; t = clampTForBounds(0.65); ctx.sfx.pop(); render(); }, { className: "hsm-btn-violet" }),
      ctx.btn("↔ Wide (a=3, b=1)", () => { a = 3.0; b = 1.0; t = clampTForBounds(0.65); ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("↕ Steep (a=1, b=2.5)", () => { a = 1.0; b = 2.5; t = clampTForBounds(0.65); ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 4. UG: Domain Lock & Inverse Mirror across y = x (existing)
  function mountPiecewiseInverseMirror(ctx) {
    const lab = H();
    const svg = ctx.svg("Domain restriction [L, R] and inverse reflection across y = x", "0 0 640 400");
    ctx.stage.append(svg);

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "hsm-inv-clip" });
    ctx.shape(clip, "rect", { x: 32, y: 20, width: 576, height: 360, rx: 14 });

    const ox = 286;
    const oy = 242;
    const sc = 36;
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];

    let preset = "quad";
    let domL = -2.0;
    let domR = 2.0;
    let xP = 1.5;

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "clip-path": "url(#hsm-inv-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function evalF(x) {
      if (preset === "cubic") return 0.5 * x * x * x - 1.5 * x;
      if (preset === "wave") return 2.2 * Math.sin(x);
      return x * x;
    }

    function isOneToOne(L, R) {
      const steps = 100;
      let hasPos = false;
      let hasNeg = false;
      for (let i = 0; i < steps; i++) {
        const x1 = L + ((R - L) * i) / steps;
        const x2 = L + ((R - L) * (i + 1)) / steps;
        const dy = evalF(x2) - evalF(x1);
        if (dy > 1e-4) hasPos = true;
        if (dy < -1e-4) hasNeg = true;
        if (hasPos && hasNeg) return false;
      }
      return hasPos || hasNeg;
    }

    const lHandle = ctx.handle(handleLayer, ...toPx(domL, 0), {
      color: "var(--hsm-svg-sky)",
      r: 12,
      hitR: 24,
      label: "L",
      attrs: { "aria-label": "Drag left domain boundary L" },
      onDrag: {
        onMove: (px) => {
          const nextL = clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, Number((domR - 0.4).toFixed(1)));
          if (nextL !== domL) { domL = nextL; xP = clamp(xP, domL, domR); ctx.sfx.tone(240 + (domL + 3) * 35, 0.05); render(); }
        },
      },
    });

    const rHandle = ctx.handle(handleLayer, ...toPx(domR, 0), {
      color: "var(--hsm-svg-sky)",
      r: 12,
      hitR: 24,
      label: "R",
      attrs: { "aria-label": "Drag right domain boundary R" },
      onDrag: {
        onMove: (px) => {
          const nextR = clamp(Math.round(((px - ox) / sc) * 10) / 10, Number((domL + 0.4).toFixed(1)), 2.5);
          if (nextR !== domR) { domR = nextR; xP = clamp(xP, domL, domR); ctx.sfx.tone(260 + (domR + 3) * 35, 0.05); render(); }
        },
      },
    });

    const pHandle = ctx.handle(handleLayer, ...toPx(xP, evalF(xP)), {
      color: "var(--hsm-svg-green)",
      r: 13,
      hitR: 24,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag point P along locked domain" },
      onDrag: {
        onMove: (px) => {
          const nextX = clamp(Math.round(((px - ox) / sc) * 10) / 10, domL, domR);
          if (nextX !== xP) { xP = nextX; ctx.sfx.tone(280 + Math.abs(evalF(xP)) * 35, 0.04); render(); }
        },
      },
    });

    function render() {
      bgLayer.replaceChildren();
      curveLayer.replaceChildren();

      xP = clamp(xP, domL, domR);
      const oneToOne = isOneToOne(domL, domR);

      ctx.shape(bgLayer, "rect", { x: 32, y: 20, width: 576, height: 360, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      for (let gx = -6; gx <= 8; gx++) {
        const [px] = toPx(gx, 0);
        if (px < 36 || px > 604) continue;
        ctx.shape(bgLayer, "line", { x1: px, y1: 22, x2: px, y2: 378, stroke: gx === 0 ? "var(--ink)" : "var(--line)", opacity: gx === 0 ? 0.55 : 0.65 });
      }
      for (let gy = -3; gy <= 6; gy++) {
        const [, py] = toPx(0, gy);
        if (py < 22 || py > 378) continue;
        ctx.shape(bgLayer, "line", { x1: 34, y1: py, x2: 606, y2: py, stroke: gy === 0 ? "var(--ink)" : "var(--line)", opacity: gy === 0 ? 0.55 : 0.65 });
      }

      const [lx] = toPx(domL, 0);
      const [rx] = toPx(domR, 0);
      ctx.shape(curveLayer, "rect", { x: lx, y: 22, width: Math.max(4, rx - lx), height: 356, fill: oneToOne ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-crimson)", "fill-opacity": 0.14 });

      const [m1x, m1y] = toPx(-4, -4);
      const [m2x, m2y] = toPx(7, 7);
      ctx.shape(curveLayer, "line", { x1: m1x, y1: m1y, x2: m2x, y2: m2y, stroke: "var(--ink)", "stroke-width": 2.2, "stroke-dasharray": "6 5", opacity: 0.55 });
      ctx.shape(curveLayer, "text", { x: toPx(5.1, 5.4)[0], y: toPx(5.1, 5.4)[1], "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, "y = x");

      const ghostPts = [];
      for (let xx = -3.2; xx <= 3.2; xx += 0.08) ghostPts.push(toPx(xx, evalF(xx)));
      ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(ghostPts), fill: "none", stroke: "var(--ink)", "stroke-width": 2, "stroke-dasharray": "4 4", opacity: 0.35 });

      const fPts = [];
      const invPts = [];
      for (let i = 0; i <= 80; i++) {
        const xx = domL + ((domR - domL) * i) / 80;
        const yy = evalF(xx);
        fPts.push(toPx(xx, yy));
        invPts.push(toPx(yy, xx));
      }
      ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(fPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(invPts), fill: "none", stroke: oneToOne ? "var(--hsm-svg-violet)" : "var(--hsm-svg-crimson)", "stroke-width": 4, "stroke-linecap": "round" });

      const yP = evalF(xP);
      const [px, py] = toPx(xP, yP);
      const [qx, qy] = toPx(yP, xP);
      if (!oneToOne) {
        ctx.shape(curveLayer, "line", { x1: qx, y1: 24, x2: qx, y2: 376, stroke: "var(--hsm-svg-crimson)", "stroke-width": 1.8, "stroke-dasharray": "4 4", opacity: 0.75 });
      }
      ctx.shape(curveLayer, "line", { x1: px, y1: py, x2: qx, y2: qy, stroke: "var(--hsm-svg-amber)", "stroke-width": 2.2, "stroke-dasharray": "4 4" });
      ctx.shape(curveLayer, "circle", { cx: qx, cy: qy, r: 7, fill: oneToOne ? "var(--hsm-svg-violet)" : "var(--hsm-svg-crimson)", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(curveLayer, "text", { x: clamp(qx + 10, 44, 520), y: clamp(qy - 8, 38, 366), "font-size": 12, "font-weight": 800, fill: oneToOne ? "var(--hsm-svg-violet)" : "var(--hsm-svg-crimson)" }, `(${fmt(yP, 2)}, ${fmt(xP, 2)})`);

      lab.moveHandle(lHandle, lx, oy);
      lab.moveHandle(rHandle, rx, oy);
      lab.moveHandle(pHandle, px, py);

      const invName = preset === "quad" ? (domL >= 0 ? "f⁻¹(x) = √x" : domR <= 0 ? "f⁻¹(x) = −√x" : "±√x (2 outputs!)") : preset === "wave" ? (oneToOne ? "arcsin(x/2.2)" : "Multi-valued wave!") : oneToOne ? "Single-valued inverse!" : "Turns back (not 1-to-1)!";

      ctx.status(
        oneToOne
          ? `✅ 1-to-1 on [${fmt(domL, 1)}, ${fmt(domR, 1)}]! Reflection is a true function: ${invName}`
          : `⚠️ Fails Horizontal/Vertical Line Test on [${fmt(domL, 1)}, ${fmt(domR, 1)}] — drag L or R!`,
        oneToOne ? "good" : "warn",
      );

      lab.addReadout(ctx, [
        ["Domain Lock [L, R]", `[${fmt(domL, 1)}, ${fmt(domR, 1)}]`, "var(--hsm-svg-sky)"],
        ["Point (x, f(x))", `(${fmt(xP, 2)}, ${fmt(yP, 2)})`, "var(--hsm-svg-green)"],
        ["Reflected (y, x)", `(${fmt(yP, 2)}, ${fmt(xP, 2)})`, oneToOne ? "var(--hsm-svg-violet)" : "var(--hsm-svg-crimson)"],
        ["Inverse Status", oneToOne ? `✅ ${invName}` : `❌ ${invName}`, oneToOne ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-crimson)"],
      ]);
    }

    function applyLock() {
      if (preset === "quad") { domL = 0; domR = 2.2; }
      else if (preset === "cubic") { domL = 1.0; domR = 2.4; }
      else { domL = -1.5; domR = 1.5; }
      xP = Number(((domL + domR) / 2).toFixed(1));
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "quad", label: "x²" },
          { value: "cubic", label: "0.5x³−1.5x" },
          { value: "wave", label: "2.2 sin(x)" },
        ],
        preset,
        (v) => { preset = v; domL = -2.0; domR = 2.0; xP = 1.2; render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("🔒 Lock 1-to-1", () => { applyLock(); ctx.sfx.chime(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("🔓 Full [−2, 2]", () => { domL = -2.0; domR = 2.0; xP = 1.2; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 5. HS: Precalc Limits & Continuity (StemEngines.graph)
  function mountPrecalcLimits(ctx) {
    G.create(ctx, {
      ariaLabel: "Precalculus limits and continuity explorer",
      domain: [-3, 5],
      range: [-3, 6],
      axesOpts: { xLabel: "x", yLabel: "f(x)" },
      params: { kind: "hole" },
      handles: [
        {
          id: "probe",
          x: 0.4,
          y: 2,
          lockY: true,
          label: "x",
          color: "var(--hsm-svg-sky)",
          pulse: true,
          snapY: (x, st) => {
            if (st.params.kind === "hole") return x + 1.5;
            if (st.params.kind === "jump") return x < 1 ? 1.5 : 3.5;
            return Math.abs(x - 1) < 0.08 ? 5.8 : clamp(1 / (x - 1) + 2, -2.8, 5.8);
          },
        },
      ],
      fns: (st) => {
        if (st.params.kind === "hole") {
          return [{ fn: (x) => (Math.abs(x - 1) < 0.04 ? NaN : x + 1.5), color: "var(--hsm-svg-green)" }];
        }
        if (st.params.kind === "jump") {
          return [{ fn: (x) => (Math.abs(x - 1) < 0.04 ? NaN : x < 1 ? 1.5 + 0.3 * x : 3.5 + 0.3 * (x - 1)), color: "var(--hsm-svg-green)" }];
        }
        return [{ fn: (x) => (Math.abs(x - 1) < 0.05 ? NaN : 1 / (x - 1) + 2), detectAsymptotes: true, color: "var(--hsm-svg-green)" }];
      },
      markers: (st) => {
        if (st.params.kind === "hole") return [{ x: 1, y: 2.5, color: "var(--hsm-svg-amber)", label: "Hole (1, 2.5)" }];
        if (st.params.kind === "jump") return [{ x: 1, y: 1.8, color: "var(--hsm-svg-sky)", label: "L⁻=1.8" }, { x: 1, y: 3.5, color: "var(--hsm-svg-coral)", label: "L⁺=3.5" }];
        return [];
      },
      controls: [
        {
          type: "chips",
          value: "hole",
          options: [
            { value: "hole", label: "🕳️ Hole" },
            { value: "jump", label: "⚡ Jump" },
            { value: "pole", label: "♾️ Pole" },
          ],
          onChange: (v, st) => { st.params.kind = v; },
        },
      ],
      onEval: (st) => {
        const x = st.handles.probe.x;
        const k = st.params.kind;
        const limStatus = k === "hole" ? "Two-sided limit exists (= 2.5), even with hole!" : k === "jump" ? "Left ≠ Right: Limit DNE!" : "Unbounded ±∞ asymptote: Limit DNE!";
        return {
          status: `${limStatus} (x = ${fmt(x, 2)})`,
          readout: [
            ["Probe x → 1", fmt(x, 3), "var(--hsm-svg-sky)"],
            ["Left Limit", k === "hole" ? "2.50" : k === "jump" ? "1.80" : "−∞"],
            ["Right Limit", k === "hole" ? "2.50" : k === "jump" ? "3.50" : "+∞"],
          ],
        };
      },
    });
  }

  // 6. UG: Matrices, Shears & SVD (StemEngines.geometry)
  function mountMatrices2DShears(ctx) {
    const lab = H();
    const geom = Geo.create(ctx, {
      ariaLabel: "2x2 matrix linear transform, shear, and SVD ellipse",
      mode: "transform",
      matrix: [1.3, 0.7, 0.0, 1.0],
    });
    lab.ctrlRow(ctx, [
      ctx.btn("↗ Shear", () => { geom.setState({ matrix: [1.0, 0.9, 0.0, 1.0] }); }, { className: "hsm-btn-mint" }),
      ctx.btn("🔄 Rotate 45°", () => { const c = Math.SQRT1_2; geom.setState({ matrix: [c, -c, c, c] }); }, { className: "hsm-btn-sky" }),
      ctx.btn("🔁 Reflect", () => { geom.setState({ matrix: [-1.0, 0.0, 0.0, 1.0] }); }, { className: "hsm-btn-amber" }),
    ]);
  }

  // 7. HS: Rational Asymptotes & Holes (StemEngines.graph)
  function mountRationalAsymptotesHoles(ctx) {
    G.create(ctx, {
      ariaLabel: "Rational function asymptotes and removable holes",
      domain: [-5, 5],
      range: [-6, 6],
      axesOpts: { xLabel: "x", yLabel: "f(x)" },
      handles: [
        { id: "z", x: -1.5, y: 0, lockY: true, step: 0.2, label: "z", color: "var(--hsm-svg-green)", pulse: true },
        { id: "p1", x: 1.5, y: 0, lockY: true, step: 0.2, label: "p₁", color: "var(--hsm-svg-coral)" },
        { id: "p2", x: -3.0, y: 0, lockY: true, step: 0.2, label: "p₂", color: "var(--hsm-svg-violet)" },
      ],
      fns: (st) => {
        const z = st.handles.z.x;
        const p1 = st.handles.p1.x;
        const p2 = st.handles.p2.x;
        return [
          {
            detectAsymptotes: true,
            fn: (x) => {
              const d = (x - p1) * (x - p2);
              if (Math.abs(d) < 0.03) return NaN;
              return (2.5 * (x - z)) / d;
            },
            color: "var(--hsm-svg-green)",
          },
        ];
      },
      onEval: (st) => {
        const z = st.handles.z.x;
        const p1 = st.handles.p1.x;
        const p2 = st.handles.p2.x;
        const hole1 = Math.abs(z - p1) < 0.25;
        const hole2 = Math.abs(z - p2) < 0.25;
        const holes = (hole1 ? 1 : 0) + (hole2 ? 1 : 0);
        return {
          status: holes ? `🕳️ Factor canceled! Removable hole at x ≈ ${fmt(z, 1)}` : `Vertical asymptotes at x = ${fmt(p1, 1)} and x = ${fmt(p2, 1)}`,
          readout: [
            ["Zero z", fmt(z, 1), "var(--hsm-svg-green)"],
            ["Poles (p₁, p₂)", `${fmt(p1, 1)}, ${fmt(p2, 1)}`, "var(--hsm-svg-coral)"],
            ["Removable Holes", String(holes)],
          ],
        };
      },
    });
  }

  // 8. HS: Binomial Theorem & Pascal (StemEngines.prob)
  function mountBinomialPascal(ctx) {
    P.createCombinatoricsWorkbench(ctx, { mode: "pascal" });
  }

  // 9. UG: Vectors in 3D Projection
  function mountVectors3DProjection(ctx) {
    const lab = H();
    const svg = ctx.svg("3D vector projection onto xy, xz, and yz coordinate planes", "0 0 640 400");
    ctx.stage.append(svg);

    let vec = { x: 2.4, y: 2.0, z: 2.2 };
    let yaw = 0.65;
    let pitch = 0.42;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 310;
    const oy = 228;
    const sc = 42;

    function proj(p) {
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const x1 = p.x * cy - p.y * sy;
      const y1 = p.x * sy + p.y * cy;
      const z1 = p.z;
      const sx = ox + x1 * sc;
      const sy2 = oy - (z1 * cp - y1 * sp) * sc;
      return [sx, sy2];
    }

    const camHandle = ctx.handle(handleLayer, 540, 86, {
      color: "#6d28d9",
      r: 12,
      hitR: 24,
      label: "👁",
      attrs: { "aria-label": "Drag camera orbit angle" },
      onDrag: {
        onMove: (px, py) => {
          yaw = clamp(((px - 440) / 160) * 1.4, -1.4, 1.4);
          pitch = clamp((160 - py) / 160, 0.12, 0.95);
          render();
        },
      },
    });

    const tipHandle = ctx.handle(handleLayer, ...proj(vec), {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag 3D vector tip" },
      onDrag: {
        onMove: (px, py) => {
          vec.x = clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 3.2);
          vec.z = clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.5, 3.2);
          ctx.sfx.tone(240 + Math.hypot(vec.x, vec.y, vec.z) * 32, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const [oX, oY] = proj({ x: 0, y: 0, z: 0 });
      const [xE, xEy] = proj({ x: 3.2, y: 0, z: 0 });
      const [yE, yEy] = proj({ x: 0, y: 3.2, z: 0 });
      const [zE, zEy] = proj({ x: 0, y: 0, z: 3.2 });

      ctx.shape(layer, "line", { x1: oX, y1: oY, x2: xE, y2: xEy, stroke: "var(--hsm-svg-coral)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: oX, y1: oY, x2: yE, y2: yEy, stroke: "var(--hsm-svg-sky)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: oX, y1: oY, x2: zE, y2: zEy, stroke: "var(--hsm-svg-violet)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: xE + 8, y: xEy, "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-coral)" }, "x");
      ctx.shape(layer, "text", { x: yE + 8, y: yEy, "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-sky)" }, "y");
      ctx.shape(layer, "text", { x: zE, y: zEy - 8, "font-size": 12, "font-weight": 800, fill: "var(--hsm-svg-violet)" }, "z");

      const pTip = proj(vec);
      const pXY = proj({ x: vec.x, y: vec.y, z: 0 });
      const pX = proj({ x: vec.x, y: 0, z: 0 });
      const pY = proj({ x: 0, y: vec.y, z: 0 });
      const pZ = proj({ x: 0, y: 0, z: vec.z });

      // Box edges
      for (const [a, b] of [[pX, pXY], [pY, pXY], [pXY, pTip], [pZ, pTip]]) {
        ctx.shape(layer, "line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], stroke: "var(--line-strong)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });
      }
      ctx.shape(layer, "line", { x1: oX, y1: oY, x2: pXY[0], y2: pXY[1], stroke: "var(--hsm-svg-amber)", "stroke-width": 2.4 });
      ctx.shape(layer, "line", { x1: oX, y1: oY, x2: pTip[0], y2: pTip[1], stroke: "var(--hsm-svg-green)", "stroke-width": 4.2 });

      lab.moveHandle(tipHandle, pTip[0], pTip[1]);
      lab.moveHandle(camHandle, 440 + (yaw / 1.4) * 160, 160 - pitch * 160);

      const mag = Math.hypot(vec.x, vec.y, vec.z);
      ctx.status(`v = (${fmt(vec.x, 1)}, ${fmt(vec.y, 1)}, ${fmt(vec.z, 1)})  |  ‖v‖ = ${fmt(mag, 2)}`);
      lab.addReadout(ctx, [
        ["Vector v", `(${fmt(vec.x, 1)}, ${fmt(vec.y, 1)}, ${fmt(vec.z, 1)})`, "var(--hsm-svg-green)"],
        ["xy Shadow", `(${fmt(vec.x, 1)}, ${fmt(vec.y, 1)}, 0)`, "var(--hsm-svg-amber)"],
        ["Norm ‖v‖", fmt(mag, 3), "var(--hsm-svg-sky)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("− y Depth", () => { vec.y = clamp(vec.y - 0.5, -2.5, 3.0); ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
      ctx.btn("+ y Depth", () => { vec.y = clamp(vec.y + 0.5, -2.5, 3.0); ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("↺ Reset View", () => { yaw = 0.65; pitch = 0.42; vec = { x: 2.4, y: 2.0, z: 2.2 }; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "exp-log-mirror",
      tier: "ug",
      icon: "🦋",
      title: "Exponentials & Log Mirror",
      prompt: "Drag P along bˣ and watch its inverse mirror across the y = x line!",
      speech: {
        en: "Exponentials and logarithms are mirror twins across the diagonal line y equals x!",
        fr: "L'exponentielle et le logarithme sont symétriques par rapport à la droite y = x !",
        zh: "指数函数与对数函数关于直线 y 等于 x 完美对称！",
        yue: "指數函數同對數函數關於直線 y 等於 x 完美對稱！",
      },
      biggerIdea: {
        summary: "Raising base b to exponent x multiplies rapidly; taking log_b swaps input and output, reflecting every point (u, bᵘ) into (bᵘ, u) across y = x.",
        formula: "y = bˣ  ⇔  x = log_b(y)",
        note: "Notice how bˣ passes through (0, 1) while log_b(x) always passes through (1, 0).",
      },
      mount: (ctx) => mountExpLogMirror(H().wrapCtx(ctx)),
    },
    {
      id: "polar-lissajous",
      tier: "ug",
      icon: "🌸",
      title: "Polar Roses & Lissajous",
      prompt: "Drag φ and tune k to bloom polar roses and Lissajous frequency knots!",
      speech: {
        en: "Spin radius and phase together to bloom geometric flowers and harmonic knots!",
        fr: "Fais varier la fréquence et la phase pour tracer des roses polaires et des courbes de Lissajous !",
        zh: "调节频率与相位角，在极坐标与参数平面中画出玫瑰线和李萨如图形！",
        yue: "調校頻率同相位角，畫出極座標玫瑰線同李薩如曲線！",
      },
      biggerIdea: {
        summary: "Odd k in r = cos(kθ) traces k petals once around π radians; even k creates 2k petals. Lissajous figures compare two perpendicular oscillations at integer frequency ratios.",
        formula: "r = cos(kθ),   x(t) = sin(a t + δ), y(t) = sin(b t)",
        note: "Drag the purple φ handle around the rim to rotate roses or shift Lissajous phase.",
      },
      mount: (ctx) => mountPolarLissajous(H().wrapCtx(ctx)),
    },
    {
      id: "hyperbola-asymptotes",
      tier: "ug",
      icon: "⏳",
      title: "Hyperbola Asymptotes & Eccentricity",
      prompt: "Stretch the box corners a and b to steer twin wings hugging the dashed asymptote X!",
      speech: {
        en: "Stretch a and b to bend the twin hyperbola wings and watch the distance difference stay locked at two a!",
        fr: "Étire a et b pour guider les deux branches le long des asymptotes et garder la différence des distances constante !",
        zh: "拖动实轴 a 和虚轴 b，看双曲线两翼贴紧渐近线，到两焦点的距离差始终等于二 a！",
        yue: "拖動實軸 a 同虛軸 b，睇住雙曲線兩翼貼緊漸近線，同兩個焦點嘅距離差永遠等於二 a！",
      },
      biggerIdea: {
        summary: "Instead of adding two string lengths like an ellipse, a hyperbola subtracts them—and as its twin wings race far out into space, they snuggle ever closer to two straight diagonal rails without ever touching.",
        formula: "x²/a² − y²/b² = 1,   y = ±(b/a)x,   ||PF₁| − |PF₂|| = 2a,   e = c/a > 1",
        note: "Since c = √(a² + b²) > a, eccentricity e = c/a is always strictly greater than 1.",
      },
      mount: (ctx) => mountHyperbolaAsymptotes(H().wrapCtx(ctx)),
    },
    {
      id: "piecewise-inverse-mirror",
      tier: "ug",
      icon: "🔁",
      title: "Domain Lock & Inverse Mirror",
      prompt: "Slide fences L and R across the curve until the diagonal reflection becomes a true function!",
      speech: {
        en: "Slide the left and right fences to lock a one-to-one piece so its reflection across y equals x is a true function!",
        fr: "Déplace les bornes L et R pour rendre la courbe bijective afin que son symétrique soit une vraie fonction !",
        zh: "滑动左右边界 L 和 R 锁住单调区间，让关于 y 等于 x 的镜像曲线变成真正的单值函数！",
        yue: "移動左右邊界 L 同 R 鎖住單調區間，令關於 y 等於 x 嘅鏡像曲線變成真正嘅單值函數！",
      },
      biggerIdea: {
        summary: "A U-shaped curve visits the same height twice—on the left hill and on the right hill. Flip it sideways across y = x and it stacks two answers on top of each other until you politely shut one gate with a domain fence!",
        formula: "f(x) = x² on [0, ∞)  ⇔  f⁻¹(x) = √x   (1-to-1 passes Horizontal Line Test)",
        note: "Restricting f(x) to a strictly monotonic interval [L, R] guarantees the reflected inverse passes the Vertical Line Test everywhere.",
      },
      mount: (ctx) => mountPiecewiseInverseMirror(H().wrapCtx(ctx)),
    },
    {
      id: "precalc-limits-continuity",
      tier: "hs",
      icon: "🔬",
      title: "Precalc Limits & Continuity",
      prompt: "Drag x toward x = 1 from both sides to compare a removable hole, a jump, and an infinite pole!",
      speech: {
        en: "Slide the dot close to the break from both sides to tell holes, jumps, and infinite walls apart!",
        fr: "Approche le point des deux côtés de la coupure pour distinguer trou, saut et asymptote infinie !",
        zh: "从左右两侧把点推向断点，区分可去间断点、跳跃间断点和无穷极点！",
        yue: "由左右兩邊推近斷點，分辨可去洞點、跳躍斷點同無窮極點！",
      },
      biggerIdea: {
        summary: "A limit asks where the curve is heading as you walk toward x = 1, ignoring whether the bridge at x = 1 itself has a missing plank.",
        formula: "lim_{x→1} f(x) = L  ⇔  lim_{x→1⁻} f(x) = lim_{x→1⁺} f(x) = L",
        note: "Holes preserve limits; jumps and poles break them.",
      },
      mount: (ctx) => mountPrecalcLimits(H().wrapCtx(ctx)),
    },
    {
      id: "matrices-2d-shears",
      tier: "ug",
      icon: "🔷",
      title: "Matrices, Shears & SVD",
      prompt: "Drag basis arrows e₁ and e₂ to shear, rotate, or reflect the unit circle into an SVD ellipse!",
      speech: {
        en: "Pull the blue and red basis arrows to stretch, shear, and spin the entire coordinate grid!",
        fr: "Déplace les vecteurs de base pour cisailler, tourner ou inverser tout le plan !",
        zh: "拖动两个基向量箭头，观察二维矩阵如何对单位圆做剪切、旋转、反射和奇异值变形！",
        yue: "拖動兩個基向量箭嘴，觀察二維矩陣點樣對單位圓做剪切、旋轉、反射同奇異值變形！",
      },
      biggerIdea: {
        summary: "A 2×2 matrix is completely captured by where it sends the two unit axes e₁ and e₂. Its determinant tracks signed area scaling, while singular values σ₁, σ₂ measure the ellipse semi-axes.",
        formula: "det(A) = ad − bc,   A = U Σ Vᵀ",
        note: "Try making e₁ and e₂ parallel so det(A) = 0 and space collapses onto a line!",
      },
      mount: (ctx) => mountMatrices2DShears(H().wrapCtx(ctx)),
    },
    {
      id: "rational-asymptotes-holes",
      tier: "hs",
      icon: "🕳️",
      title: "Rational Asymptotes & Holes",
      prompt: "Drag zero z right onto pole p₁ or p₂ to watch an infinite wall collapse into a tiny hole!",
      speech: {
        en: "Slide the numerator root onto a denominator pole and watch the infinite cliff vanish into a single hole!",
        fr: "Fais coïncider un zéro avec un pôle pour voir l'asymptote disparaître en un simple trou !",
        zh: "把分子零点拖到分母极点上，看看无穷渐近线是如何相消变成一个可去空洞的！",
        yue: "將分子零點拖去分母極點上面，睇下無窮漸近線點樣約簡成一個可去空洞！",
      },
      biggerIdea: {
        summary: "Zeros of the denominator create vertical asymptotes—unless the numerator shares the exact same factor (x − a), which cancels out everywhere except right at x = a.",
        formula: "f(x) = 2.5(x − z) / ((x − p₁)(x − p₂))",
        note: "Notice how the curve flips sign across simple poles.",
      },
      mount: (ctx) => mountRationalAsymptotesHoles(H().wrapCtx(ctx)),
    },
    {
      id: "binomial-pascal-explorer",
      tier: "hs",
      icon: "🔺",
      title: "Binomial Theorem & Pascal",
      prompt: "Explore Pascal's triangle rows and highlight mod-k patterns hidden inside (a + b)ⁿ!",
      speech: {
        en: "Inspect Pascal's triangle and highlight divisibility patterns to reveal fractal triangles!",
        fr: "Explore le triangle de Pascal et révèle ses motifs fractals modulo k !",
        zh: "探索帕斯卡三角形中的二项式系数，并用取模染色发现隐藏的分形图案！",
        yue: "探索巴斯卡三角形入面嘅二項式係數，仲可以用取模染色發現隱藏嘅分形圖案！",
      },
      biggerIdea: {
        summary: "Each number in Pascal's triangle is the sum of the two shoulders above it—and row n lists every coefficient in the expansion of (a + b)ⁿ.",
        formula: "(a + b)ⁿ = ∑_{k=0}^n C(n, k) aⁿ⁻ᵏ bᵏ",
        note: "Switch between Ramsey K₆, Pascal mod k, and Venn views right on the stage.",
      },
      mount: (ctx) => mountBinomialPascal(H().wrapCtx(ctx)),
    },
    {
      id: "vectors-3d-projection",
      tier: "ug",
      icon: "🧊",
      title: "Vectors in 3D Projection",
      prompt: "Drag the 3D vector tip and orbit the camera eye to see its shadows on the floor and axes!",
      speech: {
        en: "Orbit around the 3D coordinate axes and drag the green arrow to watch its floor shadow move!",
        fr: "Fais tourner la caméra 3D et déplace le vecteur pour observer ses projections orthogonales !",
        zh: "旋转三维视角并拖动空间向量，观察它在 xy 平面和坐标轴上的正交投影！",
        yue: "旋轉三維視角同拖動空間向量，觀察佢喺 xy 平面同坐標軸上面嘅正交投影！",
      },
      biggerIdea: {
        summary: "A 3D vector (x, y, z) casts an orthogonal shadow (x, y, 0) onto the floor. Applying Pythagoras twice—first on the floor, then vertically—gives 3D length √(x² + y² + z²).",
        formula: "‖v‖ = √(x² + y² + z²),   proj_{xy}(v) = (x, y, 0)",
        note: "Use − y / + y Depth buttons to move toward or away from the viewer.",
      },
      mount: (ctx) => mountVectors3DProjection(H().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("high_school_math", "u4-advanced-precalc-linalg", chapters);
})();
