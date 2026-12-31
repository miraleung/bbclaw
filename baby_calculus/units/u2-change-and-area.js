/* Unit 2 (Ages 7–12): Rates, Tangents, FTC, Exponentials & Optimization (9 chapters). */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp, fmt, safeDiv } = C;

  function K() {
    return window.CalcLab;
  }

  // 2.1: Secant-to-Tangent Limit (Preserved)
  function mountSecantLimit(ctx) {
    const lab = K();
    const svg = ctx.svg("Secant line snapping into tangent line as h shrinks to zero", "0 0 640 400");
    ctx.stage.append(svg);

    const t0 = 1.4;
    let h = 1.4;
    const f = (x) => 0.35 * x * x + 0.5;
    const df = (x) => 0.7 * x;

    const toPx = (x) => 90 + x * 130;
    const toPy = (y) => 334 - y * 48;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hHandle = ctx.handle(handleLayer, toPx(t0 + h), toPy(f(t0 + h)), {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "t+h",
      pulse: true,
      attrs: { "aria-label": "Slide second point t+h toward t" },
      onDrag: {
        onMove: (px) => {
          let nextH = Math.round(((px - 90) / 130 - t0) * 20) / 20;
          if (Math.abs(nextH) < 0.05) nextH = nextH >= 0 ? 0.05 : -0.05;
          h = clamp(nextH, -1.1, 1.8);
          ctx.sfx.tone(420 - Math.abs(h) * 100, 0.05);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 66, y: 44, width: 508, height: 298, rx: 14, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const xv = (i / 80) * 3.6;
        pts.push([toPx(xv), clamp(toPy(f(xv)), 50, 338)]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4.5 });

      const y0 = f(t0);
      const y1 = f(t0 + h);
      const secant = safeDiv(y1 - y0, h, df(t0));
      const tangent = df(t0);

      ctx.shape(plotLayer, "line", {
        x1: toPx(0.2),
        y1: clamp(toPy(y0 + tangent * (0.2 - t0)), 50, 338),
        x2: toPx(3.4),
        y2: clamp(toPy(y0 + tangent * (3.4 - t0)), 50, 338),
        stroke: "var(--calc-ink-teal)",
        "stroke-width": 2.5,
        "stroke-dasharray": "6 5",
        opacity: 0.72,
      });

      ctx.shape(plotLayer, "line", {
        x1: toPx(0.2),
        y1: clamp(toPy(y0 + secant * (0.2 - t0)), 50, 338),
        x2: toPx(3.4),
        y2: clamp(toPy(y0 + secant * (3.4 - t0)), 50, 338),
        stroke: "var(--calc-ink-amber)",
        "stroke-width": 4,
      });

      ctx.shape(plotLayer, "circle", { cx: toPx(t0), cy: toPy(y0), r: 8, fill: "var(--calc-ink-teal)", stroke: "var(--calc-panel)", "stroke-width": 2 });
      lab.moveHandle(hHandle, toPx(t0 + h), clamp(toPy(y1), 50, 338));

      const close = Math.abs(h) <= 0.15;
      ctx.status(
        close
          ? `✨ At h = ${fmt(h, 2)}, the secant slope ${fmt(secant, 3)} locks onto tangent ${fmt(tangent, 3)}!`
          : `Slide t+h toward the green dot so h → 0!`,
        close ? "good" : "",
      );
      lab.addReadout(ctx, [
        ["Gap h", fmt(h, 2), "var(--calc-ink-amber)"],
        ["Secant [f(t+h)−f(t)]/h", fmt(secant, 3), "var(--calc-ink-amber)"],
        ["True Tangent f'(t)", fmt(tangent, 3), "var(--calc-ink-teal)"],
        ["Slope Error", fmt(Math.abs(secant - tangent), 4), close ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("h = 1.4", () => { h = 1.4; ctx.sfx.pop(); render(); }, { className: "calc-btn-amber" }),
      ctx.btn("h = 0.5", () => { h = 0.5; ctx.sfx.pop(); render(); }, { className: "calc-btn-sky" }),
      ctx.btn("h = 0.05 (Limit!)", () => { h = 0.05; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 2.2: Riemann Staircase & Area Under Changing Rate (Preserved + Riemann Staircase toggle)
  function mountAreaChangingRate(ctx) {
    const lab = K();
    const svg = ctx.svg("Riemann staircase rectangles and shaded triangle area under v(t) = t", "0 0 640 400");
    ctx.stage.append(svg);

    let T = 3.0;
    let stairMode = "exact"; // exact | riemann
    let n = 6;

    const toPx = (x) => 86 + x * 116;
    const toPy = (y) => 332 - y * 60;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tHandle = ctx.handle(handleLayer, toPx(T), toPy(T), {
      color: "var(--calc-ink-teal)",
      r: 13,
      hitR: 25,
      label: "T",
      pulse: true,
      attrs: { "aria-label": "Drag time T along the speed line" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 86) / 116) * 10) / 10, 0.4, 4.0);
          if (next !== T) {
            T = next;
            ctx.sfx.tone(240 + T * 70, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 66, y: 46, width: 508, height: 292, rx: 14, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const exact = 0.5 * T * T;
      let sum = exact;
      if (stairMode === "riemann") {
        sum = 0;
        const dt = T / n;
        for (let i = 0; i < n; i++) {
          const xr = (i + 1) * dt;
          const h = xr;
          sum += h * dt;
          ctx.shape(plotLayer, "rect", {
            x: toPx(i * dt) + 1,
            y: toPy(h),
            width: Math.max(3, (dt * 116) - 2),
            height: toPy(0) - toPy(h),
            rx: 3,
            fill: "var(--calc-sky-bg)",
            "fill-opacity": 0.78,
            stroke: "var(--calc-ink-blue)",
            "stroke-width": 1.6,
          });
        }
      }

      ctx.shape(plotLayer, "polygon", {
        points: `${toPx(0)},${toPy(0)} ${toPx(T)},${toPy(0)} ${toPx(T)},${toPy(T)}`,
        fill: "var(--calc-mint-bg)",
        "fill-opacity": stairMode === "exact" ? 0.85 : 0.42,
        stroke: "var(--calc-ink-teal)",
        "stroke-width": 2,
      });

      ctx.shape(plotLayer, "line", { x1: toPx(0), y1: toPy(0), x2: toPx(4), y2: toPy(4), stroke: "var(--calc-ink-teal)", "stroke-width": 4.5 });
      ctx.shape(plotLayer, "line", { x1: 86, y1: 332, x2: 556, y2: 332, stroke: "var(--calc-ink)", "stroke-width": 2 });

      lab.callout(ctx, plotLayer, 230, 74, stairMode === "exact" ? `½·${fmt(T, 1)}·${fmt(T, 1)} = ${fmt(exact, 2)}` : `Staircase (${n} steps) = ${fmt(sum, 2)}`, {
        bg: stairMode === "exact" ? "var(--calc-mint-bg)" : "var(--calc-sky-bg)",
        color: stairMode === "exact" ? "var(--calc-mint-fg)" : "var(--calc-sky-fg)",
        stroke: stairMode === "exact" ? "var(--calc-ink-teal)" : "var(--calc-ink-blue)",
        fontSize: 13.5,
      });

      lab.moveHandle(tHandle, toPx(T), toPy(T));

      ctx.status(
        stairMode === "exact"
          ? `Area = ½ × base T × height T = ${fmt(exact, 2)} — that's why ∫ t dt = t²/2!`
          : `Riemann staircase (${n} steps) = ${fmt(sum, 2)} approaching exact triangle ${fmt(exact, 2)}!`,
      );
      lab.addReadout(ctx, [
        ["Base T", `${fmt(T, 1)} s`],
        ["Top Speed v(T)", `${fmt(T, 1)} m/s`, "var(--calc-ink-blue)"],
        [stairMode === "exact" ? "Triangle Area ∫₀ᵀ t dt" : `Staircase (${n} rect)`, `${fmt(sum, 2)} m`, "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "exact", label: "Exact Triangle" },
          { value: "riemann", label: "Riemann Staircase" },
        ],
        stairMode,
        (m) => { stairMode = m; ctx.sfx.chime(); render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("T = 2.0", () => { T = 2.0; ctx.sfx.pop(); render(); }, { className: "calc-btn-sky" }),
      ctx.btn("T = 3.0", () => { T = 3.0; ctx.sfx.pop(); render(); }, { className: "calc-btn-mint" }),
      ctx.btn(stairMode === "riemann" ? `Step n=${n === 6 ? 12 : n === 12 ? 24 : 6}` : "T = 4.0", () => {
        if (stairMode === "riemann") n = n === 6 ? 12 : n === 12 ? 24 : 6;
        else T = 4.0;
        ctx.sfx.chime();
        render();
      }, { className: "calc-btn-amber" }),
    ]);

    render();
  }

  // 2.3: Fundamental Theorem of Calculus (Preserved)
  function mountFundamentalTheorem(ctx) {
    const lab = K();
    const svg = ctx.svg("Fundamental Theorem of Calculus syncing area f(t) and slope F'(x)", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 2.6;
    let fnKey = "sine";

    const f = (t) => (fnKey === "sine" ? Math.sin(t) : t - 2.0);
    const F = (t) => (fnKey === "sine" ? 1 - Math.cos(t) : 0.5 * t * t - 2.0 * t);

    const toPx = (t) => 84 + (t / 6.0) * 484;
    const topY = (y) => 118 - y * 44;
    const botY = (y) => 294 - y * 24;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const xHandle = ctx.handle(handleLayer, toPx(x), botY(F(x)), {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag upper bound x across [0, 6]" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((((px - 84) / 484) * 6.0) * 10) / 10, 0.2, 5.8);
          if (next !== x) {
            x = next;
            ctx.sfx.tone(260 + F(x) * 40, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 64, y: 40, width: 518, height: 152, rx: 12, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "rect", { x: 64, y: 204, width: 518, height: 154, rx: 12, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      ctx.shape(plotLayer, "line", { x1: 84, y1: topY(0), x2: 568, y2: topY(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "line", { x1: 84, y1: botY(0), x2: 568, y2: botY(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.5 });

      const areaPts = [[toPx(0), topY(0)]];
      for (let i = 0; i <= 50; i++) {
        const tv = (i / 50) * x;
        areaPts.push([toPx(tv), clamp(topY(f(tv)), 46, 186)]);
      }
      areaPts.push([toPx(x), topY(0)]);
      ctx.shape(plotLayer, "polygon", { points: areaPts.map((p) => p.join(",")).join(" "), fill: "var(--calc-mint-bg)", "fill-opacity": 0.78 });

      const fPts = [];
      const FPts = [];
      for (let i = 0; i <= 80; i++) {
        const tv = (i / 80) * 6.0;
        fPts.push([toPx(tv), clamp(topY(f(tv)), 46, 186)]);
        FPts.push([toPx(tv), clamp(botY(F(tv)), 210, 352)]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(fPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(FPts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 3.5 });

      const Fx = F(x);
      const fx = f(x);
      ctx.shape(plotLayer, "line", {
        x1: toPx(Math.max(0.1, x - 0.5)),
        y1: clamp(botY(Fx - fx * 0.5), 210, 352),
        x2: toPx(Math.min(5.9, x + 0.5)),
        y2: clamp(botY(Fx + fx * 0.5), 210, 352),
        stroke: "var(--calc-ink-amber)",
        "stroke-width": 4.5,
      });

      ctx.shape(plotLayer, "line", { x1: toPx(x), y1: 48, x2: toPx(x), y2: 350, stroke: "var(--calc-ink-amber)", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
      ctx.shape(plotLayer, "text", { x: 96, y: 64, "font-size": 13, "font-weight": 900, fill: "var(--calc-ink-teal)" }, `Rate f(t) = ${fnKey === "sine" ? "sin t" : "t − 2"}`);
      ctx.shape(plotLayer, "text", { x: 96, y: 226, "font-size": 13, "font-weight": 900, fill: "var(--calc-ink-blue)" }, `Area Accumulator F(x) = ∫₀ˣ f(t) dt`);

      lab.moveHandle(xHandle, toPx(x), clamp(botY(Fx), 212, 348));

      ctx.status(`FTC Sync: Height f(x) = ${fmt(fx, 2)} on top equals slope F'(x) = ${fmt(fx, 2)} below!`);
      lab.addReadout(ctx, [
        ["Upper Bound x", fmt(x, 1)],
        ["Height f(x)", fmt(fx, 3), "var(--calc-ink-teal)"],
        ["Area F(x)", fmt(Fx, 3), "var(--calc-ink-blue)"],
        ["Slope F'(x)", fmt(fx, 3), "var(--calc-ink-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "sine", label: "sin t" },
          { value: "linear", label: "t − 2" },
        ],
        fnKey,
        (k) => { fnKey = k; render(); },
      ),
    ]);

    render();
  }

  // 2.4: Local Maxima, Valleys & Mean Value Theorem Hunter (Preserved + Peaks & Valleys mode)
  function mountMeanValueTheoremCar(ctx) {
    const lab = K();
    const svg = ctx.svg("Mean Value Theorem matching tangent slope f'(c) and spotting local maxima and valleys", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "mvt"; // mvt | extrema
    let curveKey = "hill";
    let a = 0.8;
    let b = 4.2;
    let c = 1.8;

    const curves = {
      hill: {
        f: (x) => -0.36 * (x - 2.5) * (x - 2.5) + 3.6,
        df: (x) => -0.72 * (x - 2.5),
        d2f: () => -0.72,
      },
      cubic: {
        f: (x) => 0.24 * Math.pow(x - 2.5, 3) - 0.65 * (x - 2.5) + 2.3,
        df: (x) => 0.72 * Math.pow(x - 2.5, 2) - 0.65,
        d2f: (x) => 1.44 * (x - 2.5),
      },
      wave: {
        f: (x) => 2.3 + 1.15 * Math.sin(1.25 * x),
        df: (x) => 1.15 * 1.25 * Math.cos(1.25 * x),
        d2f: (x) => -1.15 * 1.25 * 1.25 * Math.sin(1.25 * x),
      },
    };

    const toPx = (x) => 68 + (x / 5.0) * 504;
    const toPy = (y) => 332 - (y / 4.4) * 268;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function findExactMvtPoint() {
      const sp = curves[curveKey];
      const mSec = mode === "extrema" ? 0 : safeDiv(sp.f(b) - sp.f(a), Math.max(0.1, b - a), 0);
      let bestC = (a + b) / 2;
      let bestErr = Infinity;
      const steps = 400;
      const lo = mode === "extrema" ? 0.3 : a + 0.08;
      const hi = mode === "extrema" ? 4.7 : b - 0.08;
      for (let i = 1; i < steps; i++) {
        const xc = lo + (i / steps) * (hi - lo);
        const err = Math.abs(sp.df(xc) - mSec);
        if (err < bestErr) {
          bestErr = err;
          bestC = xc;
        }
      }
      return clamp(bestC, lo, hi);
    }

    const aHandle = ctx.handle(handleLayer, toPx(a), toPy(curves[curveKey].f(a)), {
      color: "var(--calc-ink-teal)",
      r: 12,
      hitR: 24,
      label: "a",
      attrs: { "aria-label": "Drag left endpoint a" },
      onDrag: {
        onMove: (px) => {
          const nextA = clamp(Math.round(((px - 68) / 504) * 5.0 * 20) / 20, 0.3, b - 0.8);
          if (nextA !== a) {
            a = nextA;
            c = clamp(c, a + 0.08, b - 0.08);
            ctx.sfx.tone(240 + a * 35, 0.05);
            render();
          }
        },
      },
    });

    const bHandle = ctx.handle(handleLayer, toPx(b), toPy(curves[curveKey].f(b)), {
      color: "var(--calc-ink-blue)",
      r: 12,
      hitR: 24,
      label: "b",
      attrs: { "aria-label": "Drag right endpoint b" },
      onDrag: {
        onMove: (px) => {
          const nextB = clamp(Math.round(((px - 68) / 504) * 5.0 * 20) / 20, a + 0.8, 4.7);
          if (nextB !== b) {
            b = nextB;
            c = clamp(c, a + 0.08, b - 0.08);
            ctx.sfx.tone(240 + b * 35, 0.05);
            render();
          }
        },
      },
    });

    const cHandle = ctx.handle(handleLayer, toPx(c), toPy(curves[curveKey].f(c)), {
      color: "var(--calc-ink-amber)",
      r: 14,
      hitR: 25,
      label: "c",
      pulse: true,
      attrs: { "aria-label": "Drag tangent point c along the curve" },
      onDrag: {
        onMove: (px) => {
          const lo = mode === "extrema" ? 0.3 : a + 0.08;
          const hi = mode === "extrema" ? 4.7 : b - 0.08;
          const nextC = clamp(Math.round(((px - 68) / 504) * 5.0 * 40) / 40, lo, hi);
          if (nextC !== c) {
            c = nextC;
            const sp = curves[curveKey];
            const targetSlope = mode === "extrema" ? 0 : safeDiv(sp.f(b) - sp.f(a), Math.max(0.1, b - a), 0);
            if (Math.abs(sp.df(c) - targetSlope) <= 0.06) ctx.sfx.win();
            else ctx.sfx.tone(320 - Math.min(180, Math.abs(sp.df(c) - targetSlope) * 80), 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const sp = curves[curveKey];
      ctx.shape(plotLayer, "rect", { x: 42, y: 38, width: 556, height: 320, rx: 18, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "line", { x1: 62, y1: toPy(0), x2: 580, y2: toPy(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.6 });

      if (mode === "mvt") {
        ctx.shape(plotLayer, "rect", { x: toPx(a), y: 52, width: Math.max(8, toPx(b) - toPx(a)), height: toPy(0) - 52, fill: "var(--calc-sky-bg)", opacity: 0.38 });
      }

      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const xv = (i / 100) * 5.0;
        pts.push([toPx(xv), clamp(toPy(sp.f(xv)), 48, 344)]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4.2, "stroke-linecap": "round" });

      const fa = sp.f(a);
      const fb = sp.f(b);
      const fc = sp.f(c);
      const mSec = safeDiv(fb - fa, Math.max(0.1, b - a), 0);
      const mTan = sp.df(c);
      const curv = sp.d2f(c);
      const targetSlope = mode === "extrema" ? 0 : mSec;
      const diff = Math.abs(mTan - targetSlope);
      const matched = diff <= 0.06;

      if (mode === "mvt") {
        ctx.shape(plotLayer, "line", {
          x1: toPx(a),
          y1: clamp(toPy(fa), 48, 344),
          x2: toPx(b),
          y2: clamp(toPy(fb), 48, 344),
          stroke: "var(--calc-ink-blue)",
          "stroke-width": 3.5,
          "stroke-dasharray": "7 5",
        });
      }

      const tSpan = 0.85;
      const tx1 = clamp(c - tSpan, 0.1, 4.9);
      const tx2 = clamp(c + tSpan, 0.1, 4.9);
      ctx.shape(plotLayer, "line", {
        x1: toPx(tx1),
        y1: clamp(toPy(fc + mTan * (tx1 - c)), 48, 344),
        x2: toPx(tx2),
        y2: clamp(toPy(fc + mTan * (tx2 - c)), 48, 344),
        stroke: matched ? "var(--calc-ink-green)" : "var(--calc-ink-amber)",
        "stroke-width": 4.5,
        "stroke-linecap": "round",
      });

      // Car icon riding at c
      const cx = toPx(c);
      const cy = clamp(toPy(fc), 54, 336);
      ctx.shape(plotLayer, "text", { x: cx, y: clamp(cy - 24, 66, 320), "text-anchor": "middle", "font-size": 21 }, matched ? "🌟" : "🚗");

      const bannerTxt = mode === "extrema"
        ? (matched ? (curv < 0 ? "⛰️ Local Peak! f'(c)=0, f''<0" : "🏞️ Local Valley! f'(c)=0, f''>0") : `Flat Hunt: f'(c) = ${fmt(mTan, 2)} (f'' = ${fmt(curv, 2)})`)
        : (matched ? "✨ PARALLEL LOCKED! f'(c) = Secant" : `Slope Gap |f'(c) − Secant| = ${fmt(diff, 2)}`);
      lab.callout(ctx, plotLayer, 320, 62, bannerTxt, {
        bg: matched ? "var(--calc-mint-bg)" : "var(--calc-amber-bg)",
        color: matched ? "var(--calc-mint-fg)" : "var(--calc-amber-fg)",
        stroke: matched ? "var(--calc-ink-green)" : "var(--calc-ink-amber)",
        fontSize: 13,
      });

      aHandle.style.display = mode === "mvt" ? "" : "none";
      bHandle.style.display = mode === "mvt" ? "" : "none";
      lab.moveHandle(aHandle, toPx(a), clamp(toPy(fa), 54, 336));
      lab.moveHandle(bHandle, toPx(b), clamp(toPy(fb), 54, 336));
      lab.moveHandle(cHandle, cx, cy, matched ? "var(--calc-ink-green)" : "var(--calc-ink-amber)");

      ctx.status(
        mode === "extrema"
          ? (matched ? `Found flat critical point at c = ${fmt(c, 2)} (${curv < 0 ? "Local Max" : "Local Min"})!` : `Slide c to find peaks/valleys where f'(c) = 0!`)
          : (matched ? `✨ MVT Match at c = ${fmt(c, 2)}: f'(c) = ${fmt(mTan, 2)}!` : `Drag car c until tangent matches secant (${fmt(mSec, 2)})!`),
        matched ? "good" : "",
      );
      lab.addReadout(ctx, mode === "extrema"
        ? [
            ["Tangent f'(c)", fmt(mTan, 3), matched ? "var(--calc-ink-green)" : "var(--calc-ink-amber)"],
            ["Curvature f''(c)", `${fmt(curv, 2)} (${curv < -0.05 ? "Concave ∩" : curv > 0.05 ? "Convex ∪" : "Inflect"})`, "var(--calc-ink-blue)"],
            ["Position c", fmt(c, 2)],
          ]
        : [
            ["Average Slope", fmt(mSec, 3), "var(--calc-ink-blue)"],
            ["Tangent f'(c)", fmt(mTan, 3), matched ? "var(--calc-ink-green)" : "var(--calc-ink-amber)"],
            ["Point c ∈ (a,b)", `${fmt(c, 2)} in (${fmt(a, 1)}, ${fmt(b, 1)})`],
          ],
      );
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "mvt", label: "MVT Secant" },
          { value: "extrema", label: "Peaks & Valleys" },
        ],
        mode,
        (v) => { mode = v; ctx.sfx.pop(); render(); },
      ),
      ctx.chipGroup(
        [
          { value: "hill", label: "Arch" },
          { value: "cubic", label: "Cubic" },
          { value: "wave", label: "Wave" },
        ],
        curveKey,
        (v) => { curveKey = v; ctx.sfx.pop(); render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("🎯 Snap Critical / MVT", () => { c = findExactMvtPoint(); ctx.sfx.win(); render(); }, { className: "calc-btn-mint" }),
      ctx.btn("⚖️ Rolle's Level", () => { mode = "mvt"; curveKey = "hill"; a = 1.0; b = 4.0; c = 1.6; ctx.sfx.chime(); render(); }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 2.5: Related Rates — Lamppost Shadow & Conical Water Tank
  function mountRelatedRates(ctx) {
    const lab = K();
    const svg = ctx.svg("Related rates lamppost shadow walker and conical water tank", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "shadow"; // shadow | cone
    let walkerX = 4.0; // m from lamp
    let waterH = 3.0;  // m inside cone of height H=6, radius R=3

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const dragHandle = ctx.handle(handleLayer, 320, 290, {
      color: "var(--calc-ink-amber)",
      r: 14,
      hitR: 25,
      label: "↔",
      pulse: true,
      attrs: { "aria-label": "Drag walker distance or cone water level" },
      onDrag: {
        onMove: (px, py) => {
          if (mode === "shadow") {
            const next = clamp(Math.round(((px - 96) / 36) * 10) / 10, 1.2, 8.0);
            if (next !== walkerX) {
              walkerX = next;
              ctx.sfx.tone(240 + walkerX * 30, 0.05);
              render();
            }
          } else {
            const nextH = clamp(Math.round(((328 - py) / 40) * 10) / 10, 0.6, 5.8);
            if (nextH !== waterH) {
              waterH = nextH;
              ctx.sfx.tone(220 + waterH * 55, 0.05);
              render();
            }
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 40, y: 34, width: 560, height: 332, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      if (mode === "shadow") {
        const H_lamp = 6.0;
        const h_walk = 2.0;
        const vWalk = 1.5; // m/s
        // Similar triangles: s / (x + s) = h / H => s = (h / (H - h)) * x = 0.5 * x
        const shadowLen = (h_walk / (H_lamp - h_walk)) * walkerX;
        const tipX = walkerX + shadowLen;
        const dsDt = (h_walk / (H_lamp - h_walk)) * vWalk;
        const dTipDt = vWalk + dsDt;

        const baseY = 326;
        const toX = (m) => 96 + m * 36;
        const toY = (m) => baseY - m * 38;

        ctx.shape(drawLayer, "line", { x1: 68, y1: baseY, x2: 572, y2: baseY, stroke: "var(--calc-ink)", "stroke-width": 2.4 });
        // Lamppost
        ctx.shape(drawLayer, "line", { x1: toX(0), y1: baseY, x2: toX(0), y2: toY(H_lamp), stroke: "var(--calc-line-strong)", "stroke-width": 6 });
        ctx.shape(drawLayer, "circle", { cx: toX(0), cy: toY(H_lamp), r: 10, fill: "var(--calc-ink-amber)" });

        // Light beam ray
        ctx.shape(drawLayer, "polygon", {
          points: `${toX(0)},${toY(H_lamp)} ${toX(walkerX)},${toY(h_walk)} ${toX(tipX)},${baseY} ${toX(walkerX)},${baseY}`,
          fill: "var(--calc-amber-bg)",
          "fill-opacity": 0.45,
        });
        ctx.shape(drawLayer, "line", { x1: toX(0), y1: toY(H_lamp), x2: toX(tipX), y2: baseY, stroke: "var(--calc-ink-amber)", "stroke-width": 2.8, "stroke-dasharray": "6 4" });

        // Walker
        ctx.shape(drawLayer, "line", { x1: toX(walkerX), y1: baseY, x2: toX(walkerX), y2: toY(h_walk), stroke: "var(--calc-ink-blue)", "stroke-width": 6, "stroke-linecap": "round" });
        ctx.shape(drawLayer, "circle", { cx: toX(walkerX), cy: toY(h_walk) - 9, r: 8, fill: "var(--calc-ink-blue)" });

        // Shadow segment on ground
        ctx.shape(drawLayer, "line", { x1: toX(walkerX), y1: baseY + 4, x2: toX(tipX), y2: baseY + 4, stroke: "var(--calc-ink-violet)", "stroke-width": 6, "stroke-linecap": "round" });

        lab.callout(ctx, drawLayer, 355, 70, `Shadow Tip Speed = ${fmt(dTipDt, 2)} m/s (Walker = ${fmt(vWalk, 1)})`, {
          bg: "var(--calc-sky-bg)",
          color: "var(--calc-sky-fg)",
          stroke: "var(--calc-ink-blue)",
          fontSize: 13,
        });

        lab.moveHandle(dragHandle, toX(walkerX), baseY - 36);

        ctx.status(`Similar triangles link ds/dt = ½ dx/dt — shadow tip races at ${fmt(dTipDt, 2)} m/s!`);
        lab.addReadout(ctx, [
          ["Walker x (dx/dt)", `${fmt(walkerX, 1)} m (${fmt(vWalk, 1)} m/s)`, "var(--calc-ink-blue)"],
          ["Shadow s (ds/dt)", `${fmt(shadowLen, 2)} m (${fmt(dsDt, 2)} m/s)`, "var(--calc-ink-violet)"],
          ["Tip Speed d(x+s)/dt", `${fmt(dTipDt, 2)} m/s`, "var(--calc-ink-amber)"],
        ]);
      } else {
        // Conical tank: H = 6, R = 3 -> r(h) = 0.5 h. Inflow dV/dt = 6 m^3/min
        const dVdt = 6.0;
        const r = 0.5 * waterH;
        const vol = (Math.PI / 3) * r * r * waterH;
        const dhDt = safeDiv(dVdt, Math.PI * r * r, 0);

        const cx = 250;
        const tipY = 328;
        const pxPerM = 40;
        const topY = tipY - 6 * pxPerM;
        const topHalfW = 3 * pxPerM;

        // Cone outline
        ctx.shape(drawLayer, "polygon", {
          points: `${cx - topHalfW},${topY} ${cx + topHalfW},${topY} ${cx},${tipY}`,
          fill: "var(--calc-panel-alt)",
          stroke: "var(--calc-line-strong)",
          "stroke-width": 3,
        });
        // Water polygon
        const wy = tipY - waterH * pxPerM;
        const wrPx = r * pxPerM;
        ctx.shape(drawLayer, "polygon", {
          points: `${cx - wrPx},${wy} ${cx + wrPx},${wy} ${cx},${tipY}`,
          fill: "var(--calc-sky-bg)",
          stroke: "var(--calc-ink-blue)",
          "stroke-width": 2.4,
        });
        // Rate gauge bar on right [430..560]
        const barH = clamp((dhDt / 3.0) * 200, 10, 210);
        ctx.shape(drawLayer, "rect", { x: 458, y: 112, width: 44, height: 210, rx: 10, fill: "var(--calc-panel-alt)", stroke: "var(--calc-line-strong)", "stroke-width": 2 });
        ctx.shape(drawLayer, "rect", { x: 462, y: 320 - barH, width: 36, height: barH, rx: 7, fill: "var(--calc-ink-teal)" });
        ctx.shape(drawLayer, "text", { x: 480, y: 98, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--calc-ink-teal)" }, `dh/dt = ${fmt(dhDt, 2)}`);

        lab.callout(ctx, drawLayer, 320, 58, `Steady inflow dV/dt = 6  ⇒  Narrow tip rises FASTER!`, {
          bg: "var(--calc-mint-bg)",
          color: "var(--calc-mint-fg)",
          stroke: "var(--calc-ink-teal)",
          fontSize: 13,
        });

        lab.moveHandle(dragHandle, cx + wrPx, wy);

        ctx.status(`At depth h = ${fmt(waterH, 1)}m, water level rises at dh/dt = ${fmt(dhDt, 2)} m/min!`);
        lab.addReadout(ctx, [
          ["Water Depth h", `${fmt(waterH, 1)} m`, "var(--calc-ink-blue)"],
          ["Volume V = (π/12)h³", `${fmt(vol, 2)} m³`],
          ["Rise Rate dh/dt", `${fmt(dhDt, 3)} m/min`, "var(--calc-ink-teal)"],
        ]);
      }
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "shadow", label: "💡 Lamppost Shadow" },
          { value: "cone", label: "💧 Conical Tank" },
        ],
        mode,
        (v) => { mode = v; ctx.sfx.whoosh(); render(); },
      ),
    ]);

    render();
  }

  // 2.6: Position, Velocity & Acceleration Trio
  function mountVelocityAccelTrio(ctx) {
    const lab = K();
    const svg = ctx.svg("Three synchronized graphs for position x(t), velocity v(t), and acceleration a(t)", "0 0 640 400");
    ctx.stage.append(svg);

    let preset = "toss"; // toss | brake | harmonic
    let t = 1.6;

    const specs = {
      toss: {
        name: "Ball Toss",
        x: (tv) => 4.2 * tv - 0.9 * tv * tv,
        v: (tv) => 4.2 - 1.8 * tv,
        a: () => -1.8,
        xDom: [0, 4.5],
        yX: [-1, 5.5], yV: [-5, 5], yA: [-3, 3],
      },
      brake: {
        name: "Smooth Brake",
        x: (tv) => 4.5 * (1 - Math.exp(-0.9 * tv)),
        v: (tv) => 4.05 * Math.exp(-0.9 * tv),
        a: (tv) => -3.645 * Math.exp(-0.9 * tv),
        xDom: [0, 4.5],
        yX: [0, 5], yV: [-1, 4.5], yA: [-4, 1],
      },
      harmonic: {
        name: "Spring Bounce",
        x: (tv) => 2.2 * Math.sin(1.7 * tv),
        v: (tv) => 3.74 * Math.cos(1.7 * tv),
        a: (tv) => -6.358 * Math.sin(1.7 * tv),
        xDom: [0, 4.5],
        yX: [-3, 3], yV: [-4.5, 4.5], yA: [-7, 7],
      },
    };

    const toPx = (tv) => 92 + (tv / 4.5) * 476;
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tHandle = ctx.handle(handleLayer, toPx(t), 356, {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag time t across all three graphs" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 92) / 476) * 4.5 * 20) / 20, 0, 4.5);
          if (next !== t) {
            t = next;
            ctx.sfx.tone(240 + t * 50, 0.05);
            render();
          }
        },
      },
    });

    function drawPanel(yTop, h, fn, domY, color, title) {
      ctx.shape(plotLayer, "rect", { x: 54, y: yTop, width: 534, height: h, rx: 12, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.5 });
      const mapY = (val) => yTop + h - 10 - safeDiv(val - domY[0], domY[1] - domY[0], 0.5) * (h - 22);
      if (domY[0] <= 0 && domY[1] >= 0) {
        const zY = mapY(0);
        ctx.shape(plotLayer, "line", { x1: 86, y1: zY, x2: 572, y2: zY, stroke: "var(--calc-line-strong)", "stroke-width": 1.2 });
      }
      const pts = [];
      for (let i = 0; i <= 90; i++) {
        const tv = (i / 90) * 4.5;
        pts.push([toPx(tv), clamp(mapY(fn(tv)), yTop + 6, yTop + h - 6)]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: color, "stroke-width": 3.2 });
      const dotY = clamp(mapY(fn(t)), yTop + 6, yTop + h - 6);
      ctx.shape(plotLayer, "circle", { cx: toPx(t), cy: dotY, r: 5.5, fill: color, stroke: "var(--calc-panel)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "text", { x: 70, y: yTop + 20, "font-size": 12, "font-weight": 900, fill: color }, title);
    }

    function render() {
      plotLayer.replaceChildren();
      const sp = specs[preset];
      drawPanel(28, 96, sp.x, sp.yX, "var(--calc-ink-teal)", `Position x(t) = ${fmt(sp.x(t), 2)}`);
      drawPanel(134, 96, sp.v, sp.yV, "var(--calc-ink-blue)", `Velocity v(t) = x'(t) = ${fmt(sp.v(t), 2)}`);
      drawPanel(240, 96, sp.a, sp.yA, "var(--calc-ink-crimson)", `Accel a(t) = v'(t) = ${fmt(sp.a(t), 2)}`);

      ctx.shape(plotLayer, "line", { x1: toPx(t), y1: 28, x2: toPx(t), y2: 344, stroke: "var(--calc-ink-amber)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(plotLayer, "line", { x1: 92, y1: 356, x2: 568, y2: 356, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      lab.moveHandle(tHandle, toPx(t), 356);

      const xv = sp.x(t);
      const vv = sp.v(t);
      const av = sp.a(t);
      ctx.status(
        Math.abs(vv) < 0.25
          ? `At peak/turn v(t) ≈ 0 while acceleration a(t) = ${fmt(av, 2)} pulls it back!`
          : `t = ${fmt(t, 2)}s: slope of x(t) gives v(t) = ${fmt(vv, 2)}, slope of v(t) gives a(t) = ${fmt(av, 2)}!`,
      );
      lab.addReadout(ctx, [
        ["Time t", `${fmt(t, 2)} s`],
        ["Position x(t)", fmt(xv, 2), "var(--calc-ink-teal)"],
        ["Velocity v(t)", fmt(vv, 2), "var(--calc-ink-blue)"],
        ["Acceleration a(t)", fmt(av, 2), "var(--calc-ink-crimson)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "toss", label: "Ball Toss" },
          { value: "brake", label: "Car Brake" },
          { value: "harmonic", label: "Spring Bounce" },
        ],
        preset,
        (v) => { preset = v; ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 2.7: Compound Growth & Euler's e (Preserved)
  function mountEulerCompoundE(ctx) {
    const lab = K();
    const svg = ctx.svg("Compound interest jar converging to e and exponential tangent slope equal to height", "0 0 640 400");
    ctx.stage.append(svg);

    let nVal = "4";
    let x = 1.0;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (xv) => 296 + ((xv + 1.4) / 3.0) * 290;
    const toPy = (yv) => 332 - (yv / 5.2) * 264;

    const xHandle = ctx.handle(handleLayer, toPx(x), toPy(Math.exp(x)), {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag x along y = e^x" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((((px - 296) / 290) * 3.0 - 1.4) * 10) / 10, -1.2, 1.5);
          if (next !== x) {
            x = next;
            ctx.sfx.tone(220 + Math.exp(x) * 65, 0.05);
            render();
          }
        },
      },
    });

    function compoundAmount(nKey) {
      if (nKey === "inf") return Math.E;
      const n = Math.max(1, Number(nKey) || 1);
      return Math.pow(1 + 1 / n, n);
    }

    function render() {
      plotLayer.replaceChildren();
      const amount = compoundAmount(nVal);
      const isInf = nVal === "inf";
      const nNum = isInf ? Infinity : Number(nVal);

      ctx.shape(plotLayer, "rect", { x: 32, y: 36, width: 224, height: 326, rx: 18, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "text", { x: 144, y: 62, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--calc-ink)" }, isInf ? "Continuous Growth (∞)" : `Compound n = ${nVal}× / yr`);

      const jarX = 88;
      const jarW = 112;
      const jarBaseY = 322;
      const jarHScale = 72;
      ctx.shape(plotLayer, "rect", { x: jarX, y: 102, width: jarW, height: 220, rx: 12, fill: "var(--calc-panel-alt)", stroke: "var(--calc-line-strong)", "stroke-width": 2 });

      const eY = jarBaseY - Math.E * jarHScale;
      ctx.shape(plotLayer, "line", { x1: jarX - 10, y1: eY, x2: jarX + jarW + 10, y2: eY, stroke: "var(--calc-ink-teal)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
      ctx.shape(plotLayer, "text", { x: jarX + jarW + 14, y: eY + 4, "font-size": 11.5, "font-weight": 900, fill: "var(--calc-ink-teal)" }, "e");

      ctx.shape(plotLayer, "rect", { x: jarX + 4, y: jarBaseY - jarHScale, width: jarW - 8, height: jarHScale, rx: 6, fill: "var(--calc-sky-bg)", stroke: "var(--calc-ink-blue)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "text", { x: jarX + jarW / 2, y: jarBaseY - jarHScale / 2 + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--calc-sky-fg)" }, "Start: 1.00");

      const stepsToDraw = isInf ? 24 : Math.min(24, nNum);
      let prevV = 1.0;
      for (let k = 1; k <= stepsToDraw; k++) {
        const nextV = isInf ? Math.exp(k / stepsToDraw) : Math.pow(1 + 1 / nNum, (k / stepsToDraw) * nNum);
        const yBot = jarBaseY - prevV * jarHScale;
        const yTop = jarBaseY - nextV * jarHScale;
        const segH = Math.max(1.5, yBot - yTop);
        ctx.shape(plotLayer, "rect", {
          x: jarX + 4,
          y: yTop,
          width: jarW - 8,
          height: segH,
          fill: isInf ? "var(--calc-mint-bg)" : k % 2 === 0 ? "var(--calc-mint-bg)" : "var(--calc-amber-bg)",
          stroke: isInf ? "none" : "var(--calc-panel)",
          "stroke-width": isInf ? 0 : 1,
        });
        prevV = nextV;
      }
      ctx.shape(plotLayer, "text", { x: 144, y: 88, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: isInf ? "var(--calc-ink-teal)" : "var(--calc-ink-blue)" }, `≈ ${amount.toFixed(5)}`);
      ctx.shape(plotLayer, "text", { x: 144, y: 346, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--calc-muted)" }, isInf ? "e = 2.71828..." : `(1 + 1/${nVal})^${nVal}`);

      ctx.shape(plotLayer, "rect", { x: 274, y: 36, width: 332, height: 326, rx: 18, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "line", { x1: 292, y1: toPy(0), x2: 590, y2: toPy(0), stroke: "var(--calc-ink)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "line", { x1: toPx(0), y1: 58, x2: toPx(0), y2: 340, stroke: "var(--calc-line-strong)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "text", { x: 440, y: 62, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--calc-ink)" }, "y = eˣ : Slope = Height!");

      if (!isInf && nNum <= 12) {
        const stairPts = [];
        for (let k = 0; k < nNum; k++) {
          const xL = k / nNum;
          const xR = (k + 1) / nNum;
          const yStep = Math.pow(1 + 1 / nNum, k);
          stairPts.push([toPx(xL), toPy(yStep)], [toPx(xR), toPy(yStep)]);
        }
        ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(stairPts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 2.4 });
      }

      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const xv = -1.35 + (i / 80) * 2.9;
        const yv = Math.exp(xv);
        if (yv <= 5.05) pts.push([toPx(xv), toPy(yv)]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(plotLayer, "circle", { cx: toPx(1), cy: toPy(amount), r: 6, fill: "var(--calc-ink-blue)", stroke: "var(--calc-panel)", "stroke-width": 2 });

      const yx = Math.exp(x);
      const px = toPx(x);
      const py = toPy(yx);
      ctx.shape(plotLayer, "line", { x1: px, y1: toPy(0), x2: px, y2: py, stroke: "var(--calc-ink-teal)", "stroke-width": 3, "stroke-dasharray": "4 3" });

      const dxSpan = 0.55;
      const x1 = clamp(x - dxSpan, -1.35, 1.55);
      const x2 = clamp(x + dxSpan, -1.35, 1.55);
      ctx.shape(plotLayer, "line", {
        x1: toPx(x1),
        y1: clamp(toPy(yx + yx * (x1 - x)), 56, 336),
        x2: toPx(x2),
        y2: clamp(toPy(yx + yx * (x2 - x)), 56, 336),
        stroke: "var(--calc-ink-amber)",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });
      ctx.shape(plotLayer, "text", { x: 440, y: 350, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--calc-ink-amber)" }, `At x=${fmt(x, 1)}: height = ${fmt(yx, 3)}, slope = ${fmt(yx, 3)}`);

      lab.moveHandle(xHandle, px, clamp(py, 58, 330));

      ctx.status(
        isInf
          ? `Continuous compounding hits e ≈ 2.71828 — and height (${fmt(yx, 2)}) = slope!`
          : `At n = ${nVal}, (1 + 1/${nVal})^${nVal} = ${amount.toFixed(5)} climbing toward e!`,
        isInf ? "good" : "",
      );
      lab.addReadout(ctx, [
        ["(1 + 1/n)ⁿ", `${amount.toFixed(5)}`, isInf ? "var(--calc-ink-teal)" : "var(--calc-ink-blue)"],
        ["Height eˣ", fmt(yx, 3), "var(--calc-ink-teal)"],
        ["Slope d/dx(eˣ)", fmt(yx, 3), "var(--calc-ink-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "n=1" },
          { value: "4", label: "4" },
          { value: "12", label: "12" },
          { value: "52", label: "52" },
          { value: "365", label: "365" },
          { value: "inf", label: "∞ (e)" },
        ],
        nVal,
        (v) => { nVal = v; if (v === "inf") ctx.sfx.win(); else ctx.sfx.chime(); render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("x = 0 (slope 1)", () => { x = 0; ctx.sfx.pop(); render(); }, { className: "calc-btn-sky" }),
      ctx.btn("x = 1 (slope e)", () => { x = 1; ctx.sfx.chime(); render(); }, { className: "calc-btn-mint" }),
    ]);

    render();
  }

  // 2.8: Trapezoid vs Rectangle Error
  function mountTrapezoidVsRectError(ctx) {
    const lab = K();
    const svg = ctx.svg("Comparing rectangle and trapezoid integration error bars", "0 0 640 400");
    ctx.stage.append(svg);

    let n = 4;
    let rule = "trap"; // left | right | mid | trap

    const f = (x) => 0.35 * x * x + 0.45 * Math.sin(1.1 * x) + 0.6;
    // Fine Simpson ground truth on [0, 4]
    const exact = (() => {
      const m = 200;
      const h = 4.0 / m;
      let s = 0;
      for (let i = 0; i <= m; i++) {
        const w = i === 0 || i === m ? 1 : i % 2 === 1 ? 4 : 2;
        s += w * f(i * h);
      }
      return (h / 3) * s;
    })();

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => 66 + (x / 4.0) * 320;
    const toPy = (y) => 324 - (y / 7.5) * 240;

    const nHandle = ctx.handle(handleLayer, 66 + ((n - 2) / 14) * 320, 354, {
      color: "var(--calc-ink-blue)",
      r: 12,
      hitR: 24,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag strip count n from 2 to 16" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 66) / 320) * 14) + 2, 2, 16);
          if (next !== n) {
            n = next;
            ctx.sfx.tone(240 + n * 16, 0.05);
            render();
          }
        },
      },
    });

    function evalRule(rKey, count) {
      const dx = 4.0 / count;
      let sum = 0;
      for (let i = 0; i < count; i++) {
        const x0 = i * dx;
        const x1 = (i + 1) * dx;
        if (rKey === "left") sum += f(x0) * dx;
        else if (rKey === "right") sum += f(x1) * dx;
        else if (rKey === "mid") sum += f((x0 + x1) * 0.5) * dx;
        else sum += 0.5 * (f(x0) + f(x1)) * dx;
      }
      return sum;
    }

    function render() {
      plotLayer.replaceChildren();
      // Left plot [34..404]
      ctx.shape(plotLayer, "rect", { x: 34, y: 40, width: 370, height: 298, rx: 14, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const dx = 4.0 / n;
      for (let i = 0; i < n; i++) {
        const x0 = i * dx;
        const x1 = (i + 1) * dx;
        if (rule === "trap") {
          ctx.shape(plotLayer, "polygon", {
            points: `${toPx(x0)},${toPy(0)} ${toPx(x0)},${toPy(f(x0))} ${toPx(x1)},${toPy(f(x1))} ${toPx(x1)},${toPy(0)}`,
            fill: "var(--calc-mint-bg)",
            "fill-opacity": 0.78,
            stroke: "var(--calc-ink-teal)",
            "stroke-width": 1.5,
          });
        } else {
          const sx = rule === "left" ? x0 : rule === "right" ? x1 : (x0 + x1) * 0.5;
          ctx.shape(plotLayer, "rect", {
            x: toPx(x0) + 1,
            y: toPy(f(sx)),
            width: Math.max(3, (dx / 4.0) * 320 - 2),
            height: toPy(0) - toPy(f(sx)),
            fill: "var(--calc-sky-bg)",
            "fill-opacity": 0.75,
            stroke: "var(--calc-ink-blue)",
            "stroke-width": 1.5,
          });
        }
      }

      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const xv = (i / 80) * 4.0;
        pts.push([toPx(xv), toPy(f(xv))]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-amber)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "line", { x1: 66, y1: 354, x2: 386, y2: 354, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      // Right panel: Error comparison bars [420..606]
      ctx.shape(plotLayer, "rect", { x: 420, y: 40, width: 186, height: 298, rx: 14, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "text", { x: 513, y: 66, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--calc-ink)" }, `Absolute Error (n=${n})`);

      const rules = [
        ["left", "Left", "var(--calc-ink-crimson)"],
        ["right", "Right", "var(--calc-ink-amber)"],
        ["trap", "Trapezoid", "var(--calc-ink-teal)"],
        ["mid", "Midpoint", "var(--calc-ink-blue)"],
      ];
      rules.forEach(([rk, label, color], idx) => {
        const err = Math.abs(evalRule(rk, n) - exact);
        const by = 92 + idx * 58;
        const bw = clamp((err / 3.5) * 146, 4, 146);
        ctx.shape(plotLayer, "text", { x: 436, y: by, "font-size": 12, "font-weight": 800, fill: rk === rule ? color : "var(--calc-muted)" }, `${label}: ${fmt(err, 3)}`);
        ctx.shape(plotLayer, "rect", { x: 436, y: by + 8, width: 148, height: 18, rx: 6, fill: "var(--calc-panel-alt)" });
        ctx.shape(plotLayer, "rect", { x: 436, y: by + 8, width: bw, height: 18, rx: 6, fill: color });
      });

      const curEst = evalRule(rule, n);
      const curErr = Math.abs(curEst - exact);
      lab.moveHandle(nHandle, 66 + ((n - 2) / 14) * 320, 354);

      ctx.status(
        `With n=${n}, ${rule} error = ${fmt(curErr, 4)} — Midpoint & Trapezoid shrink as 1/n²!`,
        curErr < 0.08 ? "good" : "",
      );
      lab.addReadout(ctx, [
        ["Rule / Slices", `${rule.toUpperCase()} (n=${n})`, "var(--calc-ink-blue)"],
        ["Estimate", fmt(curEst, 4)],
        ["Exact Area", fmt(exact, 4), "var(--calc-ink-teal)"],
        ["Error |Est−Exact|", fmt(curErr, 4), curErr < 0.08 ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "left", label: "Left" },
          { value: "right", label: "Right" },
          { value: "mid", label: "Midpoint" },
          { value: "trap", label: "Trapezoid" },
        ],
        rule,
        (r) => { rule = r; ctx.sfx.pop(); render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("Double n", () => { n = Math.min(16, n * 2); ctx.sfx.chime(); render(); }, { className: "calc-btn-mint" }),
      ctx.btn("Reset n=2", () => { n = 2; ctx.sfx.pop(); render(); }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 2.9: Optimization Arena — Box Volume Max & Snell's Law Beach Rescue (Preserved ID)
  function mountOptimizationArena(ctx) {
    const lab = K();
    const svg = ctx.svg("Optimization maximizing 3D open-top box volume or minimizing rescue time", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "box"; // box | snell
    let cutX = 1.4; // corner square cut out of 12 x 8 sheet -> max at (20 - sqrt(112))/6 ≈ 1.57
    const W = 12.0;
    const H = 8.0;
    const optCut = (2 * (W + H) - Math.sqrt(4 * (W + H) * (W + H) - 12 * W * H)) / 12;

    let beachX = 2.2;
    const vRun = 4.0;
    const vSwim = 1.5;
    const aDist = 2.5;
    const bDist = 2.5;
    const totalW = 6.0;
    function timeAt(xv) {
      return Math.hypot(xv, aDist) / vRun + Math.hypot(totalW - xv, bDist) / vSwim;
    }
    function dTimeAt(xv) {
      return xv / (vRun * Math.hypot(xv, aDist)) - (totalW - xv) / (vSwim * Math.hypot(totalW - xv, bDist));
    }
    let optBeachX = 0;
    let minT = Infinity;
    for (let k = 0; k <= 600; k++) {
      const xv = (k / 600) * totalW;
      const tv = timeAt(xv);
      if (tv < minT) { minT = tv; optBeachX = xv; }
    }

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const mainHandle = ctx.handle(handleLayer, 200, 200, {
      color: "var(--calc-ink-amber)",
      r: 14,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag corner cut size or shoreline crossing x" },
      onDrag: {
        onMove: (px) => {
          if (mode === "box") {
            const next = clamp(Math.round(((px - 52) / 22) * 20) / 20, 0.2, 3.8);
            if (next !== cutX) {
              cutX = next;
              if (Math.abs(cutX - optCut) < 0.08) ctx.sfx.win();
              else ctx.sfx.tone(240 + cutX * 50, 0.05);
              render();
            }
          } else {
            const next = clamp(Math.round((((px - 86) / 468) * totalW) * 20) / 20, 0, totalW);
            if (next !== beachX) {
              beachX = next;
              if (Math.abs(beachX - optBeachX) < 0.15) ctx.sfx.win();
              else ctx.sfx.tone(240 + Math.abs(dTimeAt(beachX)) * 220, 0.05);
              render();
            }
          }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      if (mode === "box") {
        // Left: flat cardboard sheet 12 x 8 scaled 22px/unit [52..316, y: 112..288]
        const sx = 52;
        const sy = 112;
        const sc = 22;
        const sw = W * sc;
        const sh = H * sc;
        const cxPx = cutX * sc;

        ctx.shape(sceneLayer, "rect", { x: 32, y: 36, width: 304, height: 328, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
        ctx.shape(sceneLayer, "text", { x: 184, y: 64, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--calc-ink)" }, "12 × 8 Cardboard Sheet");

        ctx.shape(sceneLayer, "rect", { x: sx, y: sy, width: sw, height: sh, rx: 4, fill: "var(--calc-amber-bg)", stroke: "var(--calc-ink-amber)", "stroke-width": 2.2 });
        // 4 corner cutouts
        for (const [rx, ry] of [
          [sx, sy],
          [sx + sw - cxPx, sy],
          [sx, sy + sh - cxPx],
          [sx + sw - cxPx, sy + sh - cxPx],
        ]) {
          ctx.shape(sceneLayer, "rect", {
            x: rx, y: ry, width: cxPx, height: cxPx,
            fill: "var(--calc-rose-bg)", stroke: "var(--calc-ink-crimson)", "stroke-width": 1.6, "stroke-dasharray": "4 3",
          });
        }
        // Fold lines
        ctx.shape(sceneLayer, "rect", {
          x: sx + cxPx, y: sy + cxPx, width: Math.max(4, sw - 2 * cxPx), height: Math.max(4, sh - 2 * cxPx),
          fill: "var(--calc-mint-bg)", "fill-opacity": 0.65, stroke: "var(--calc-ink-teal)", "stroke-width": 2, "stroke-dasharray": "5 4",
        });

        // Right: 3D isometric box preview + Volume curve [352..608]
        ctx.shape(sceneLayer, "rect", { x: 352, y: 36, width: 256, height: 328, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

        const bx = 420;
        const by = 180;
        const bw = (W - 2 * cutX) * 11;
        const bd = (H - 2 * cutX) * 7;
        const bh = cutX * 16;
        // Bottom face
        ctx.shape(sceneLayer, "polygon", {
          points: `${bx},${by} ${bx + bw},${by} ${bx + bw + bd * 0.6},${by - bd * 0.45} ${bx + bd * 0.6},${by - bd * 0.45}`,
          fill: "var(--calc-mint-bg)", stroke: "var(--calc-ink-teal)", "stroke-width": 1.6,
        });
        // Front wall
        ctx.shape(sceneLayer, "polygon", {
          points: `${bx},${by} ${bx + bw},${by} ${bx + bw},${by - bh} ${bx},${by - bh}`,
          fill: "var(--calc-amber-bg)", "fill-opacity": 0.85, stroke: "var(--calc-ink-amber)", "stroke-width": 1.8,
        });
        // Side wall
        ctx.shape(sceneLayer, "polygon", {
          points: `${bx + bw},${by} ${bx + bw + bd * 0.6},${by - bd * 0.45} ${bx + bw + bd * 0.6},${by - bd * 0.45 - bh} ${bx + bw},${by - bh}`,
          fill: "var(--calc-sky-bg)", "fill-opacity": 0.82, stroke: "var(--calc-ink-blue)", "stroke-width": 1.8,
        });

        // V(x) curve below box [y: 226..344]
        const vFn = (xv) => xv * (W - 2 * xv) * (H - 2 * xv);
        const maxV = vFn(optCut);
        const gX = (xv) => 376 + (xv / 4.0) * 208;
        const gY = (vv) => 340 - (vv / (maxV * 1.15)) * 96;
        const pts = [];
        for (let i = 0; i <= 60; i++) {
          const xv = (i / 60) * 4.0;
          pts.push([gX(xv), gY(vFn(xv))]);
        }
        ctx.shape(sceneLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3 });
        const curV = vFn(cutX);
        const dV = (W - 2 * cutX) * (H - 2 * cutX) - 2 * cutX * (W - 2 * cutX + H - 2 * cutX);
        const nearOpt = Math.abs(cutX - optCut) < 0.08;

        ctx.shape(sceneLayer, "circle", { cx: gX(optCut), cy: gY(maxV), r: 5, fill: "var(--calc-ink-green)" });
        ctx.shape(sceneLayer, "circle", { cx: gX(cutX), cy: gY(curV), r: 6.5, fill: nearOpt ? "var(--calc-ink-green)" : "var(--calc-ink-amber)" });
        ctx.shape(sceneLayer, "text", { x: 480, y: 64, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--calc-ink)" }, `Folded Box V = ${fmt(curV, 1)}`);

        lab.moveHandle(mainHandle, sx + cxPx, sy + cxPx);

        ctx.status(
          nearOpt
            ? `🏆 Peak Box Volume V = ${fmt(curV, 2)} at cut x ≈ ${fmt(optCut, 2)} (dV/dx = 0)!`
            : `Drag the corner cut x to maximize folded box volume V(x) = x(12−2x)(8−2x)!`,
          nearOpt ? "good" : "",
        );
        lab.addReadout(ctx, [
          ["Corner Cut x", `${fmt(cutX, 2)} (best ${fmt(optCut, 2)})`],
          ["Box Volume V(x)", fmt(curV, 2), nearOpt ? "var(--calc-ink-green)" : "var(--calc-ink-teal)"],
          ["Rate dV/dx", fmt(dV, 2), nearOpt ? "var(--calc-ink-green)" : "var(--calc-ink-amber)"],
        ]);
      } else {
        const toPx = (xv) => 86 + (xv / totalW) * 468;
        const shoreY = 198;
        const guardPt = [toPx(0), 76];
        const swimmerPt = [toPx(totalW), 314];

        ctx.shape(sceneLayer, "rect", { x: 56, y: 48, width: 528, height: 150, rx: 12, fill: "var(--calc-amber-bg)" });
        ctx.shape(sceneLayer, "rect", { x: 56, y: shoreY, width: 528, height: 152, rx: 12, fill: "var(--calc-sky-bg)" });
        ctx.shape(sceneLayer, "line", { x1: 56, y1: shoreY, x2: 584, y2: shoreY, stroke: "var(--calc-ink-blue)", "stroke-width": 3.5 });

        const cx = toPx(beachX);
        ctx.shape(sceneLayer, "circle", { cx: toPx(optBeachX), cy: shoreY, r: 7, fill: "var(--calc-ink-green)", opacity: 0.55 });
        ctx.shape(sceneLayer, "line", { x1: guardPt[0], y1: guardPt[1], x2: cx, y2: shoreY, stroke: "var(--calc-ink-amber)", "stroke-width": 4.5 });
        ctx.shape(sceneLayer, "line", { x1: cx, y1: shoreY, x2: swimmerPt[0], y2: swimmerPt[1], stroke: "var(--calc-ink-blue)", "stroke-width": 4.5 });

        ctx.shape(sceneLayer, "text", { x: guardPt[0], y: guardPt[1] - 12, "text-anchor": "middle", "font-size": 22 }, "🏃");
        ctx.shape(sceneLayer, "text", { x: swimmerPt[0], y: swimmerPt[1] + 24, "text-anchor": "middle", "font-size": 22 }, "🛟");
        ctx.shape(sceneLayer, "text", { x: 136, y: 74, "font-size": 13, "font-weight": 800, fill: "var(--calc-amber-fg)" }, `Sand Run (${vRun} m/s)`);
        ctx.shape(sceneLayer, "text", { x: 136, y: 334, "font-size": 13, "font-weight": 800, fill: "var(--calc-sky-fg)" }, `Ocean Swim (${vSwim} m/s)`);

        lab.moveHandle(mainHandle, cx, shoreY);

        const T = timeAt(beachX);
        const dT = dTimeAt(beachX);
        const nearOpt = Math.abs(beachX - optBeachX) < 0.15;
        ctx.status(
          nearOpt
            ? `🏆 Fastest rescue! At x ≈ ${fmt(optBeachX, 2)}, dT/dx = 0 (Snell's Law)!`
            : `Drag crossing x along the shore until dT/dx hits 0!`,
          nearOpt ? "good" : "",
        );
        lab.addReadout(ctx, [
          ["Crossing x", `${fmt(beachX, 2)} m (best ${fmt(optBeachX, 2)})`],
          ["Total Time T(x)", `${fmt(T, 3)} s`, nearOpt ? "var(--calc-ink-green)" : "var(--calc-ink-blue)"],
          ["Derivative dT/dx", fmt(dT, 3), nearOpt ? "var(--calc-ink-green)" : "var(--calc-ink-amber)"],
        ]);
      }
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "box", label: "📦 Box Volume" },
          { value: "snell", label: "🛟 Snell's Rescue" },
        ],
        mode,
        (v) => { mode = v; ctx.sfx.pop(); render(); },
      ),
      ctx.btn("✨ Snap Optimum", () => {
        if (mode === "box") cutX = Math.round(optCut * 20) / 20;
        else beachX = Math.round(optBeachX * 20) / 20;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  S.registerUnit("calculus", "u2-change-and-area", [
    {
      id: "secant-tangent-limit",
      tier: "7-12",
      icon: "🎯",
      title: "Secant-to-Tangent Limit",
      prompt: "Slide t + h right onto t — watch the secant line snap into the tangent as h → 0!",
      speech: {
        en: "Slide the second point closer until h shrinks to zero and the secant becomes a true tangent!",
        fr: "Rapproche le second point jusqu'à ce que h tende vers zéro et que la sécante devienne tangente !",
        zh: "把第二个点慢慢推近，当间隔 h 趋近于零时，割线就变成了切线！",
        yue: "將第二點慢慢推埋嚟，當距離 h 趨近零嘅時候，割線就會變成切線！",
      },
      biggerIdea: {
        summary: "Average speed over [t, t+h] is the secant slope [f(t+h) − f(t)]/h. Taking the limit as h → 0 defines the instantaneous derivative f'(t).",
        formula: "f'(t) = lim_{h→0} [f(t + h) − f(t)] / h",
        note: "Notice you can approach from either h > 0 or h < 0!",
      },
      mount: (ctx) => mountSecantLimit(K().wrapCtx(ctx)),
    },
    {
      id: "area-changing-rate",
      tier: "7-12",
      icon: "📐",
      title: "Riemann Staircase & Area",
      prompt: "Drag time T along v(t) = t — toggle Riemann staircase rectangles vs exact triangle area!",
      speech: {
        en: "Pull the time handle across and compare stepped rectangles with the exact speed triangle!",
        fr: "Déplace le curseur du temps et compare les escaliers de Riemann à l'aire exacte du triangle !",
        zh: "拖动时间 T，对比阶梯矩形面积和速度曲线下的精确三角形面积！",
        yue: "拉動時間 T，對比階梯長方形面積同速度線下面個精確三角形面積！",
      },
      biggerIdea: {
        summary: "Because the triangle has base T and height T, its shaded area is ½·T·T = T²/2. Adding finer Riemann staircase steps squeezes right onto that exact value.",
        formula: "∫₀ᵀ t dt = T² / 2",
        note: "Differentiating T²/2 gives T right back!",
      },
      mount: (ctx) => mountAreaChangingRate(K().wrapCtx(ctx)),
    },
    {
      id: "ftc-live",
      tier: "7-12",
      icon: "🔗",
      title: "Fundamental Theorem Mirror",
      prompt: "Drag x — watch height f(x) above equal tangent slope F'(x) below!",
      speech: {
        en: "Watch area accumulation and differentiation undo each other in real time!",
        fr: "Observe l'aire cumulée et la dérivée s'inverser exactement en temps réel !",
        zh: "同时观察上方积分面积和下方函数斜率，见证微积分基本定理把它们连成一体！",
        yue: "同時睇住上面積分面積同下面函數斜率，見證微積分基本定理點樣將兩者連埋一齊！",
      },
      biggerIdea: {
        summary: "The rate at which accumulated area F(x) = ∫₀ˣ f(t)dt grows at x equals the height f(x) of the new slice being added: F'(x) = f(x).",
        formula: "d/dx ∫₀ˣ f(t) dt = f(x)",
        note: "Notice where f(t) dips negative: area cancels and F(x) slopes downward!",
      },
      mount: (ctx) => mountFundamentalTheorem(K().wrapCtx(ctx)),
    },
    {
      id: "mean-value-theorem-car",
      tier: "7-12",
      icon: "🚗",
      title: "Local Peaks, Valleys & MVT",
      prompt: "Drive car c to match the secant slope, or switch to Peaks & Valleys where f'(c) = 0!",
      speech: {
        en: "Slide the car along the hill to match the average secant slope, or hunt for flat peaks and valleys!",
        fr: "Déplace la voiture pour égaler la pente moyenne, ou cherche les sommets et vallées où f'(c) = 0 !",
        zh: "移动小汽车找到斜率等于平均斜率的中值点，或切换模式寻找斜率为零的波峰波谷！",
        yue: "推郁架車仔搵出斜率等於平均斜率嘅點，或者切換模式搵出斜率為零嘅山頂同山谷！",
      },
      biggerIdea: {
        summary: "On any smooth road from a to b, at least one moment c matches the average secant slope. When f'(c) = 0, negative f''(c) signals a peak and positive f''(c) signals a valley.",
        formula: "f'(c) = [f(b) − f(a)] / (b − a);   f'(c) = 0, f''(c) < 0 ⇒ Max",
        note: "Try Rolle's Level: when f(a) = f(b), the MVT point becomes a flat peak!",
      },
      mount: (ctx) => mountMeanValueTheoremCar(K().wrapCtx(ctx)),
    },
    {
      id: "related-rates-shadow-tank",
      tier: "7-12",
      icon: "💡",
      title: "Related Rates: Shadow & Tank",
      prompt: "Drag the walker past the lamppost or raise water in a cone to watch linked rates race!",
      speech: {
        en: "Walk away from the streetlamp or fill the conical tank to see how connected speeds change together!",
        fr: "Éloigne le marcheur du lampadaire ou remplis le cône pour voir les taux liés varier ensemble !",
        zh: "拖动路灯下的行人或调节圆锥水箱水位，观察相互关联的变化率如何同步改变！",
        yue: "拖動街燈下嘅行人或者調校圓錐水箱水位，睇下互相關聯嘅變化率點樣同步轉變！",
      },
      biggerIdea: {
        summary: "When geometry locks two quantities together—like cone volume V = (π/12)h³—differentiating with respect to time connects their speeds directly via the chain rule.",
        formula: "dV/dt = π r(h)² (dh/dt),   ds/dt = [h/(H−h)] dx/dt",
        note: "At the narrow tip of the cone, even a gentle inflow makes water height shoot upward!",
      },
      mount: (ctx) => mountRelatedRates(K().wrapCtx(ctx)),
    },
    {
      id: "velocity-accel-position",
      tier: "7-12",
      icon: "🎢",
      title: "Position, Velocity & Accel Trio",
      prompt: "Drag time t across three stacked graphs x(t), v(t), and a(t) to sync height, slope, and bend!",
      speech: {
        en: "Slide time across position, velocity, and acceleration together to watch every turnaround point!",
        fr: "Fais glisser le temps sur la position, la vitesse et l'accélération pour relier pentes et courbures !",
        zh: "拖动时间线同时观察位置、速度和加速度三条曲线，体会斜率逐层传递的关系！",
        yue: "拉動時間線同時觀察位置、速度同加速度三條曲線，睇清斜率點樣逐層傳遞！",
      },
      biggerIdea: {
        summary: "Velocity v(t) is the slope of position x(t), and acceleration a(t) is the slope of velocity—so every peak in x(t) aligns with v(t) crossing zero!",
        formula: "v(t) = dx/dt,   a(t) = dv/dt = d²x/dt²",
        note: "Try Ball Toss and watch v = 0 at the highest point while gravity pulls a = −1.8!",
      },
      mount: (ctx) => mountVelocityAccelTrio(K().wrapCtx(ctx)),
    },
    {
      id: "euler-compound-e",
      tier: "7-12",
      icon: "🌱",
      title: "Exponential eˣ Self-Slope",
      prompt: "Step compounding periods n → ∞ on the 100% growth jar and drag x on y = eˣ!",
      speech: {
        en: "Compound your growth faster and faster until it settles at Euler's number e, where height always equals slope!",
        fr: "Compose la croissance de plus en plus souvent jusqu'à découvrir le nombre e d'Euler, où la pente égale la hauteur !",
        zh: "把复利次数不断调细，见证增长率趋近欧拉常数 e，而且曲线高度永远等于斜率！",
        yue: "將複利次數越分越細，睇住增長逼近歐拉常數 e，而且曲線高度永遠等於斜率！",
      },
      biggerIdea: {
        summary: "Doubling your money once a year gives 2, but splitting 100% interest into smaller moments climbs smoothly toward e ≈ 2.71828—the unique base whose slope equals its height.",
        formula: "e = lim_{n→∞} (1 + 1/n)ⁿ ≈ 2.71828,   d/dx(eˣ) = eˣ",
        note: "Drag x along y = eˣ to check that the amber tangent slope always matches the teal height!",
      },
      mount: (ctx) => mountEulerCompoundE(K().wrapCtx(ctx)),
    },
    {
      id: "trapezoid-vs-rectangle-error",
      tier: "7-12",
      icon: "📊",
      title: "Trapezoid vs Rectangle Error",
      prompt: "Compare Left, Right, Midpoint, and Trapezoid errors as strip count n doubles!",
      speech: {
        en: "Watch how fast trapezoid and midpoint errors shrink compared to flat left or right rectangles!",
        fr: "Observe à quelle vitesse l'erreur des trapèzes et des points milieux diminue face aux rectangles !",
        zh: "比较左矩形、右矩形、中点法和梯形法在加倍条数时误差缩小的速度！",
        yue: "比較左長方形、右長方形、中點法同梯形法喺加倍條數時誤差縮小嘅速度！",
      },
      biggerIdea: {
        summary: "Doubling n cuts Left/Right rectangle error in half (O(1/n)), whereas Trapezoid and Midpoint errors drop by a factor of 4 (O(1/n²))!",
        formula: "|E_rect| ≈ C/n,   |E_trap| ≈ K/n²",
        note: "Watch the error bar on the right plunge as you tap Double n!",
      },
      mount: (ctx) => mountTrapezoidVsRectError(K().wrapCtx(ctx)),
    },
    {
      id: "optimization-arena",
      tier: "7-12",
      icon: "📦",
      title: "Optimization: Box & Rescue",
      prompt: "Cut corners to maximize 3D box volume or steer Snell's beach rescue until derivative = 0!",
      speech: {
        en: "Drag the corner cutout to fold the roomiest open-top box, or find the fastest lifeguard rescue path!",
        fr: "Ajuste la découpe des coins pour maximiser le volume de la boîte ou trouve le sauvetage le plus rapide !",
        zh: "拖动剪角大小折出最大容积的无盖纸盒，或寻找最短时间的沙滩救援路线！",
        yue: "拖動剪角大細摺出最大容量嘅無蓋紙盒，或者搵出最快時間嘅沙灘救援路線！",
      },
      biggerIdea: {
        summary: "Whether folding a cardboard box V(x) = x(12−2x)(8−2x) or crossing sand and surf, the optimal choice sits right where the derivative hits zero!",
        formula: "dV/dx = 0   or   sin θ₁ / v₁ = sin θ₂ / v₂",
        note: "Switch between 📦 Box Volume and 🛟 Snell's Rescue anytime.",
      },
      mount: (ctx) => mountOptimizationArena(K().wrapCtx(ctx)),
    },
  ]);
})();
