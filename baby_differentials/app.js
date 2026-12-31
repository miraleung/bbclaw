/* Differentials · Tiny Steps — 12 interactive chapters from Ages 3–6 to PhD. */
(() => {
  const S = window.StemStudio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmt = (v, d = 2) => {
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  };

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--ink)", ...(attrs || {}) } : attrs,
        text,
      );
    return ctx;
  }

  function moveHandle(g, x, y, color = null) {
    if (!g) return;
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", x);
      c.setAttribute("cy", y);
      if (color) {
        if (c.classList.contains("stem-handle-halo")) c.setAttribute("fill", color);
        if (c.classList.contains("stem-handle-core")) c.setAttribute("stroke", color);
      }
    }
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", x);
      t.setAttribute("y", Number(y) + 4);
    }
  }

  function addReadout(ctx, rows) {
    ctx.readout.replaceChildren(
      ...rows.map(([label, val, color]) => {
        const vNode = ctx.E("span", { class: "stem-readout-val", text: String(val) });
        if (color) vNode.style.color = color;
        return ctx.E("div", { class: "stem-readout-row" }, [
          ctx.E("span", { class: "stem-readout-label", text: label }),
          vNode,
        ]);
      }),
    );
  }

  function ctrlRow(ctx, nodes) {
    for (const n of nodes) {
      if (n && n.tagName === "BUTTON") {
        n.style.flex = "1 1 auto";
        n.style.whiteSpace = "normal";
        n.style.lineHeight = "1.15";
      }
    }
    const row = ctx.E("div", { class: "diff-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function pathFromPoints(pts) {
    if (!pts.length) return "";
    return pts
      .map((p, i) => (i === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1))
      .join(" ");
  }

  // 1. 3-6: Tiny Steps on a Hill (drag x0 & dx on y = x^2)
  function mountTinyStepsHill(ctx) {
    const svg = ctx.svg("Tiny tangent steps on a curved hill", "0 0 640 400");
    ctx.stage.append(svg);

    let x0 = 1.4;
    let dx = 0.65;

    const toPx = (x) => 96 + x * 160; // x in [0, 3] -> [96, 576]
    const toPy = (y) => 348 - y * 34; // y in [0, 9] -> [348, 42]

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hX0 = ctx.handle(handleLayer, toPx(x0), toPy(x0 * x0), {
      color: "#0f6e56",
      r: 13,
      label: "x₀",
      pulse: true,
      attrs: { "aria-label": "Drag starting point x0 along the hill" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 96) / 160) * 20) / 20, 0.4, 2.2);
          if (next !== x0) {
            x0 = next;
            dx = clamp(dx, 0.1 - x0, 2.85 - x0);
            ctx.sfx.tone(240 + x0 * 90, 0.06);
            render();
          }
        },
      },
    });

    const hDx = ctx.handle(handleLayer, toPx(x0 + dx), toPy((x0 + dx) ** 2), {
      color: "#d97706",
      r: 13,
      label: "dx",
      pulse: true,
      attrs: { "aria-label": "Drag step size handle dx" },
      onDrag: {
        onMove: (px) => {
          const x1 = clamp(Math.round(((px - 96) / 160) * 20) / 20, 0.1, 2.85);
          const nextDx = clamp(Math.round((x1 - x0) * 20) / 20, -1.0, 1.1);
          if (nextDx !== dx && x0 + nextDx >= 0.1 && x0 + nextDx <= 2.85) {
            dx = nextDx;
            ctx.sfx.tone(360 + Math.abs(dx) * 140, 0.06);
            render();
          }
        },
      },
    });

    function render() {
      gridLayer.replaceChildren();
      curveLayer.replaceChildren();

      for (let gx = 0; gx <= 3; gx += 0.5) {
        const xx = toPx(gx);
        ctx.shape(gridLayer, "line", {
          x1: xx,
          y1: 42,
          x2: xx,
          y2: 348,
          stroke: "var(--line)",
          "stroke-width": gx % 1 === 0 ? 1.5 : 1,
        });
        if (gx % 1 === 0) {
          ctx.shape(gridLayer, "text", { x: xx, y: 368, "text-anchor": "middle", "font-size": 12, "font-weight": 700 }, gx);
        }
      }
      for (let gy = 0; gy <= 8; gy += 2) {
        const yy = toPy(gy);
        ctx.shape(gridLayer, "line", { x1: 80, y1: yy, x2: 584, y2: yy, stroke: "var(--line)", "stroke-width": 1 });
        ctx.shape(gridLayer, "text", { x: 64, y: yy + 4, "text-anchor": "end", "font-size": 12, "font-weight": 700 }, gy);
      }
      ctx.shape(gridLayer, "line", { x1: 80, y1: 348, x2: 584, y2: 348, stroke: "var(--ink)", "stroke-width": 2.2 });
      ctx.shape(gridLayer, "line", { x1: 96, y1: 42, x2: 96, y2: 348, stroke: "var(--ink)", "stroke-width": 2.2 });

      // Curve y = x^2
      const pts = [];
      for (let i = 0; i <= 75; i++) {
        const xv = (i / 75) * 2.95;
        pts.push([toPx(xv), clamp(toPy(xv * xv), 42, 348)]);
      }
      ctx.shape(curveLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 4.5, "stroke-linecap": "round" });

      const y0 = x0 * x0;
      const dy = 2 * x0 * dx;
      const est = y0 + dy;
      const x1 = x0 + dx;
      const actual = x1 * x1;
      const err = actual - est;

      // Step triangle (dx horizontal, dy vertical)
      ctx.shape(curveLayer, "line", {
        x1: toPx(x0),
        y1: toPy(y0),
        x2: toPx(x1),
        y2: toPy(y0),
        stroke: "#0284c7",
        "stroke-width": 3,
        "stroke-dasharray": "6 4",
      });
      ctx.shape(curveLayer, "line", {
        x1: toPx(x1),
        y1: toPy(y0),
        x2: toPx(x1),
        y2: clamp(toPy(est), 42, 348),
        stroke: "#0284c7",
        "stroke-width": 3,
        "stroke-dasharray": "6 4",
      });

      // Gold tangent clue line
      ctx.shape(curveLayer, "line", {
        x1: toPx(x0),
        y1: toPy(y0),
        x2: toPx(x1),
        y2: clamp(toPy(est), 42, 348),
        stroke: "#d97706",
        "stroke-width": 5,
        "stroke-linecap": "round",
      });

      // Coral error gap (dx)^2
      ctx.shape(curveLayer, "line", {
        x1: toPx(x1),
        y1: clamp(toPy(est), 42, 348),
        x2: toPx(x1),
        y2: clamp(toPy(actual), 42, 348),
        stroke: "#dc2626",
        "stroke-width": 5.5,
        "stroke-linecap": "round",
      });
      ctx.shape(curveLayer, "circle", { cx: toPx(x1), cy: clamp(toPy(est), 42, 348), r: 6.5, fill: "#d97706", stroke: "#fff", "stroke-width": 2 });

      // Labels
      ctx.shape(curveLayer, "text", { x: (toPx(x0) + toPx(x1)) / 2, y: clamp(toPy(y0) + 18, 50, 342), "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cat-numbers)" }, `dx = ${fmt(dx, 2)}`);
      ctx.shape(curveLayer, "text", { x: clamp(toPx(x1) + 12, 120, 560), y: clamp((toPy(est) + toPy(actual)) / 2 + 4, 48, 340), "font-size": 12.5, "font-weight": 800, fill: "var(--warn-ink)" }, `gap = ${fmt(err, 3)}`);

      moveHandle(hX0, toPx(x0), toPy(y0));
      moveHandle(hDx, toPx(x1), clamp(toPy(actual), 42, 348));

      const tiny = Math.abs(dx) <= 0.25;
      ctx.status(
        tiny
          ? "🐾 A tiny step! The straight gold guess almost hugs the green hill."
          : "Drag the gold dx handle closer to x₀ and watch the red gap shrink fast!",
        tiny ? "good" : "",
      );

      addReadout(ctx, [
        ["Start (x₀, y₀)", `(${fmt(x0, 2)}, ${fmt(y0, 2)})`, "#0f6e56"],
        ["Step dx", fmt(dx, 2), "#0284c7"],
        ["Tangent Guess (y₀ + dy)", fmt(est, 3), "#d97706"],
        ["True Hill (y₀ + Δy)", fmt(actual, 3), "#0f6e56"],
        ["Curvature Gap (dx)²", fmt(err, 4), "#dc2626"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Tiny Step (0.15)", () => {
        dx = 0.15;
        ctx.sfx.chime();
        render();
      }, { className: "diff-btn-mint" }),
      ctx.btn("Medium Step (0.50)", () => {
        dx = 0.5;
        ctx.sfx.pop();
        render();
      }, { className: "diff-btn-sky" }),
      ctx.btn("Big Step (0.95)", () => {
        dx = 0.95;
        ctx.sfx.pop();
        render();
      }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 2. 3-6: Zoom-In Straightener (1x -> 16x magnification)
  function mountZoomStraightener(ctx) {
    const svg = ctx.svg("Microscope zoom straightening a curved path", "0 0 640 400");
    ctx.stage.append(svg);

    let zoom = 1;
    let x0 = 1.1;

    const f = (x) => 0.45 * x * x + Math.sin(x * 1.4);
    const df = (x) => 0.9 * x + 1.4 * Math.cos(x * 1.4);

    const lensLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 320;
    const cy = 200;
    const radius = 148;

    const probeHandle = ctx.handle(handleLayer, 140 + x0 * 140, 354, {
      color: "#0284c7",
      r: 12,
      label: "x₀",
      pulse: true,
      attrs: { "aria-label": "Slide point x0 along the curve" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 140) / 140) * 10) / 10, -0.4, 2.2);
          if (next !== x0) {
            x0 = next;
            ctx.sfx.tone(250 + (x0 + 0.5) * 80, 0.06);
            render();
          }
        },
      },
    });

    function render() {
      lensLayer.replaceChildren();
      const y0 = f(x0);
      const slope = df(x0);
      const halfSpan = 2.0 / zoom;
      const pxPerUnit = radius / halfSpan;

      // Circular microscope frame
      ctx.shape(lensLayer, "circle", { cx, cy, r: radius + 8, fill: "var(--surface-lowest)", stroke: "#0f6e56", "stroke-width": 4 });
      ctx.shape(lensLayer, "circle", { cx, cy, r: radius, fill: "none", stroke: "var(--line)", "stroke-width": 1 });

      // Grid inside circle
      for (let k = -2; k <= 2; k++) {
        const off = (k / 2) * (radius * 0.85);
        ctx.shape(lensLayer, "line", { x1: cx + off, y1: cy - radius * 0.72, x2: cx + off, y2: cy + radius * 0.72, stroke: "var(--line)", "stroke-width": 1 });
        ctx.shape(lensLayer, "line", { x1: cx - radius * 0.72, y1: cy + off, x2: cx + radius * 0.72, y2: cy + off, stroke: "var(--line)", "stroke-width": 1 });
      }

      // Curve and tangent clipped manually inside radius
      const cPts = [];
      const tPts = [];
      let maxBend = 0;
      for (let i = 0; i <= 80; i++) {
        const u = -halfSpan + (i / 80) * (2 * halfSpan);
        const xv = x0 + u;
        const dyCurve = (f(xv) - y0) * pxPerUnit;
        const dyTan = slope * u * pxPerUnit;
        const sx = cx + u * pxPerUnit;
        const syC = cy - dyCurve;
        const syT = cy - dyTan;
        if (Math.hypot(sx - cx, syC - cy) <= radius - 3) cPts.push([sx, syC]);
        if (Math.hypot(sx - cx, syT - cy) <= radius - 3) tPts.push([sx, syT]);
        maxBend = Math.max(maxBend, Math.abs(f(xv) - (y0 + slope * u)));
      }

      if (tPts.length > 1) {
        ctx.shape(lensLayer, "path", { d: pathFromPoints(tPts), fill: "none", stroke: "#d97706", "stroke-width": 6, "stroke-linecap": "round", opacity: 0.75 });
      }
      if (cPts.length > 1) {
        ctx.shape(lensLayer, "path", { d: pathFromPoints(cPts), fill: "none", stroke: "#0f6e56", "stroke-width": 3.5, "stroke-linecap": "round" });
      }
      ctx.shape(lensLayer, "circle", { cx, cy, r: 6.5, fill: "#0f6e56", stroke: "#fff", "stroke-width": 2 });

      // Zoom badge & x0 slider track at bottom
      ctx.shape(lensLayer, "text", { x: 52, y: 54, "font-size": 16, "font-weight": 900, fill: "var(--accent)" }, `🔍 ${zoom}× Zoom`);
      ctx.shape(lensLayer, "text", { x: 588, y: 54, "text-anchor": "end", "font-size": 13, "font-weight": 800, fill: "var(--cat-words-ink)" }, `Slope = ${fmt(slope, 2)}`);
      ctx.shape(lensLayer, "line", { x1: 84, y1: 354, x2: 448, y2: 354, stroke: "var(--line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(lensLayer, "text", { x: 530, y: 358, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `x₀ = ${fmt(x0, 1)}`);

      moveHandle(probeHandle, 140 + x0 * 140, 354);

      ctx.status(
        zoom >= 8
          ? `🔍 At ${zoom}× zoom, the curve looks completely straight — that straight line IS the differential!`
          : `Zoom in from ${zoom}× to 16× to watch the bend flatten into a straight line!`,
        zoom >= 8 ? "good" : "",
      );

      addReadout(ctx, [
        ["Magnification", `${zoom}×`, "#0f6e56"],
        ["Window Width", `±${fmt(halfSpan, 3)}`, "#0284c7"],
        ["Local Slope f'(x₀)", fmt(slope, 3), "#d97706"],
        ["Max Bend in Lens", fmt(maxBend, 4), maxBend < 0.03 ? "#15803d" : "#dc2626"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "1×" },
          { value: "2", label: "2×" },
          { value: "4", label: "4×" },
          { value: "8", label: "8×" },
          { value: "16", label: "16×" },
        ],
        String(zoom),
        (val) => {
          zoom = Number(val);
          ctx.sfx.whoosh();
          render();
        },
      ),
    ]);

    render();
  }

  // 3. 7-12: Selectable Curves (x^2, sin x, e^x, sqrt(x))
  function mountSelectableCurves(ctx) {
    const svg = ctx.svg("Tangent differential across four classic curves", "0 0 640 400");
    ctx.stage.append(svg);

    const curves = {
      sq: {
        name: "x²",
        fn: (x) => x * x,
        df: (x) => 2 * x,
        formula: "dy = 2x dx",
        xMin: -1.5,
        xMax: 2.5,
        yMin: -0.5,
        yMax: 6.5,
        x0: 1.2,
        dx: 0.6,
      },
      sin: {
        name: "sin x",
        fn: (x) => Math.sin(x),
        df: (x) => Math.cos(x),
        formula: "dy = cos(x) dx",
        xMin: -0.4,
        xMax: 6.4,
        yMin: -1.5,
        yMax: 1.6,
        x0: 0.8,
        dx: 0.7,
      },
      exp: {
        name: "eˣ",
        fn: (x) => Math.exp(x),
        df: (x) => Math.exp(x),
        formula: "dy = eˣ dx",
        xMin: -1.0,
        xMax: 2.1,
        yMin: 0,
        yMax: 8.2,
        x0: 0.8,
        dx: 0.55,
      },
      sqrt: {
        name: "√x",
        fn: (x) => Math.sqrt(Math.max(0.01, x)),
        df: (x) => 0.5 / Math.sqrt(Math.max(0.01, x)),
        formula: "dy = (1 / 2√x) dx",
        xMin: 0,
        xMax: 5.5,
        yMin: 0,
        yMax: 2.8,
        x0: 1.0,
        dx: 1.2,
      },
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

      // Frame & zero lines
      ctx.shape(plotLayer, "rect", { x: 76, y: 52, width: 504, height: 290, rx: 10, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      if (c.yMin <= 0 && c.yMax >= 0) {
        ctx.shape(plotLayer, "line", { x1: 76, y1: toPy(0), x2: 580, y2: toPy(0), stroke: "var(--line-strong)", "stroke-width": 1.6 });
      }
      if (c.xMin <= 0 && c.xMax >= 0) {
        ctx.shape(plotLayer, "line", { x1: toPx(0), y1: 52, x2: toPx(0), y2: 342, stroke: "var(--line-strong)", "stroke-width": 1.6 });
      }

      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const xv = c.xMin + (i / 100) * (c.xMax - c.xMin);
        if (activeKey === "sqrt" && xv < 0.01) continue;
        pts.push([toPx(xv), clamp(toPy(c.fn(xv)), 52, 342)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 4 });

      const y0 = c.fn(x0);
      const slope = c.df(x0);
      const dy = slope * dx;
      const est = y0 + dy;
      const x1 = x0 + dx;
      const actual = c.fn(x1);
      const deltaY = actual - y0;
      const err = actual - est;

      // Tangent segment & full subtle tangent line
      const span = (c.xMax - c.xMin) * 0.35;
      ctx.shape(plotLayer, "line", {
        x1: clamp(toPx(x0 - span), 76, 580),
        y1: clamp(toPy(y0 - slope * span), 52, 342),
        x2: clamp(toPx(x0 + span), 76, 580),
        y2: clamp(toPy(y0 + slope * span), 52, 342),
        stroke: "#d97706",
        "stroke-width": 2,
        "stroke-dasharray": "5 5",
        opacity: 0.55,
      });

      ctx.shape(plotLayer, "line", {
        x1: toPx(x0),
        y1: clamp(toPy(y0), 52, 342),
        x2: toPx(x1),
        y2: clamp(toPy(est), 52, 342),
        stroke: "#d97706",
        "stroke-width": 4.5,
      });
      ctx.shape(plotLayer, "line", {
        x1: toPx(x1),
        y1: clamp(toPy(est), 52, 342),
        x2: toPx(x1),
        y2: clamp(toPy(actual), 52, 342),
        stroke: "#dc2626",
        "stroke-width": 4.5,
      });
      ctx.shape(plotLayer, "circle", { cx: toPx(x1), cy: clamp(toPy(est), 52, 342), r: 5.5, fill: "#d97706" });

      ctx.shape(plotLayer, "text", { x: 92, y: 74, "font-size": 15, "font-weight": 900, fill: "var(--accent)" }, `f(x) = ${c.name}  ·  ${c.formula}`);

      const h1x = toPx(x1);
      const h1y = clamp(toPy(actual), 52, 342);
      moveHandle(h0, toPx(x0), clamp(toPy(y0), 52, 342));
      moveHandle(h1, h1x, h1y);
      const lblY = h1y > 296 ? h1y - 28 : h1y + 34;
      ctx.shape(plotLayer, "text", { x: clamp(h1x, 108, 548), y: lblY, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#b45309" }, "x+dx");

      ctx.status(`Curve ${c.name}: dy = ${fmt(dy, 3)} vs true Δy = ${fmt(deltaY, 3)} (gap ${fmt(err, 4)})`);
      addReadout(ctx, [
        ["Curve", `y = ${c.name}`, "#0f6e56"],
        ["Point x₀, dx", `${fmt(x0, 2)}, ${fmt(dx, 2)}`],
        ["Slope f'(x₀)", fmt(slope, 3), "#d97706"],
        ["Differential dy", fmt(dy, 3), "#0284c7"],
        ["Actual Δy", fmt(deltaY, 3), "#0f6e56"],
        ["Error Δy − dy", fmt(err, 4), "#dc2626"],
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
        (key) => {
          activeKey = key;
          x0 = curves[key].x0;
          dx = curves[key].dx;
          render();
        },
      ),
    ]);

    render();
  }

  // 4. 7-12: Error Propagation Box (dA ≈ y dx + x dy + dx dy corner)
  function mountErrorPropagationBox(ctx) {
    const svg = ctx.svg("Error propagation rectangle showing first-order strips and corner error", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 5.0;
    let y = 3.5;
    let dx = 1.2;
    let dy = 0.9;

    const ox = 92;
    const oy = 326;
    const sc = 46; // 0..10 -> 460px

    const boxLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cornerBase = ctx.handle(handleLayer, ox + x * sc, oy - y * sc, {
      color: "#0f6e56",
      r: 12,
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

      // Axes
      ctx.shape(boxLayer, "line", { x1: ox, y1: oy, x2: 586, y2: oy, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(boxLayer, "line", { x1: ox, y1: oy, x2: ox, y2: 38, stroke: "var(--ink)", "stroke-width": 2 });

      // Main rectangle x * y
      ctx.shape(boxLayer, "rect", {
        x: ox,
        y: oy - hBase,
        width: wBase,
        height: hBase,
        fill: "var(--success-soft)",
        stroke: "var(--accent)",
        "stroke-width": 2.5,
      });
      ctx.shape(boxLayer, "text", { x: ox + wBase / 2, y: oy - hBase / 2 + 5, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--success-ink)" }, `A = x·y = ${fmt(x * y, 2)}`);

      // Right strip y * dx
      ctx.shape(boxLayer, "rect", {
        x: ox + wBase,
        y: oy - hBase,
        width: wDx,
        height: hBase,
        fill: "var(--sky-soft)",
        stroke: "#0284c7",
        "stroke-width": 2,
      });
      if (wDx > 24) {
        ctx.shape(boxLayer, "text", { x: ox + wBase + wDx / 2, y: oy - hBase / 2 + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cat-numbers-ink)" }, `y·dx`);
      }

      // Top strip x * dy
      ctx.shape(boxLayer, "rect", {
        x: ox,
        y: oy - hBase - hDy,
        width: wBase,
        height: hDy,
        fill: "var(--yellow-soft)",
        stroke: "#d97706",
        "stroke-width": 2,
      });
      if (hDy > 20) {
        ctx.shape(boxLayer, "text", { x: ox + wBase / 2, y: oy - hBase - hDy / 2 + 4, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--yellow-ink)" }, `x·dy`);
      }

      // Corner dx * dy
      ctx.shape(boxLayer, "rect", {
        x: ox + wBase,
        y: oy - hBase - hDy,
        width: wDx,
        height: hDy,
        fill: "#fecaca",
        stroke: "#dc2626",
        "stroke-width": 2.5,
      });

      ctx.shape(boxLayer, "text", { x: ox + wBase / 2, y: oy + 22, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--accent)" }, `x = ${fmt(x, 1)}`);
      ctx.shape(boxLayer, "text", { x: ox + wBase + wDx / 2, y: oy + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cat-numbers)" }, `+${fmt(dx, 2)}`);
      ctx.shape(boxLayer, "text", { x: ox - 12, y: oy - hBase / 2 + 4, "text-anchor": "end", "font-size": 13, "font-weight": 800, fill: "var(--accent)" }, `y=${fmt(y, 1)}`);
      ctx.shape(boxLayer, "text", { x: ox - 12, y: oy - hBase - hDy / 2 + 4, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--cat-words-ink)" }, `+${fmt(dy, 2)}`);

      moveHandle(cornerBase, ox + wBase, oy - hBase);
      moveHandle(cornerTol, ox + wBase + wDx, oy - hBase - hDy);
      ctx.shape(boxLayer, "text", { x: ox + wBase - 28, y: oy - hBase + 26, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--success-ink)" }, "(x,y)");
      ctx.shape(boxLayer, "text", { x: ox + wBase + wDx + 28, y: oy - hBase - hDy - 10, "text-anchor": "start", "font-size": 12, "font-weight": 800, fill: "#dc2626" }, "+tol");

      const dA = y * dx + x * dy;
      const cornerErr = dx * dy;
      const deltaA = dA + cornerErr;

      ctx.status(`First-order dA = ${fmt(dA, 2)} · Tiny red corner (dx)(dy) = ${fmt(cornerErr, 3)}`);
      addReadout(ctx, [
        ["Area A = xy", fmt(x * y, 2), "#0f6e56"],
        ["Linear dA = y dx + x dy", fmt(dA, 3), "#0284c7"],
        ["Corner (dx)(dy)", fmt(cornerErr, 4), "#dc2626"],
        ["Exact ΔA", fmt(deltaA, 3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Tight Tolerance (0.2)", () => {
        dx = 0.2;
        dy = 0.2;
        ctx.sfx.chime();
        render();
      }, { className: "diff-btn-mint" }),
      ctx.btn("Wide Tolerance (1.2)", () => {
        dx = 1.2;
        dy = 0.9;
        ctx.sfx.pop();
        render();
      }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 5. HS: Newton-Raphson Root Hopper
  function mountNewtonRaphson(ctx) {
    const svg = ctx.svg("Newton-Raphson tangent root finder", "0 0 640 400");
    ctx.stage.append(svg);

    const targets = {
      sqrt2: {
        label: "x² − 2",
        fn: (x) => x * x - 2,
        df: (x) => 2 * x,
        root: Math.SQRT2,
        xMin: 0.2,
        xMax: 3.1,
        yMin: -2.2,
        yMax: 7.6,
        start: 2.7,
      },
      cubic: {
        label: "x³ − 2x − 1",
        fn: (x) => x * x * x - 2 * x - 1,
        df: (x) => 3 * x * x - 2,
        root: (1 + Math.sqrt(5)) / 2,
        xMin: 0.6,
        xMax: 2.6,
        yMin: -2.6,
        yMax: 8.5,
        start: 2.4,
      },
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

      ctx.shape(plotLayer, "rect", { x: 76, y: 52, width: 504, height: 290, rx: 10, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(plotLayer, "line", { x1: 76, y1: zeroY, x2: 580, y2: zeroY, stroke: "var(--ink)", "stroke-width": 2 });

      // Curve
      const pts = [];
      for (let i = 0; i <= 90; i++) {
        const xv = t.xMin + (i / 90) * (t.xMax - t.xMin);
        pts.push([toPx(xv), clamp(toPy(t.fn(xv)), 52, 342)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 4 });

      // True root marker
      ctx.shape(plotLayer, "circle", { cx: toPx(t.root), cy: zeroY, r: 6.5, fill: "#15803d", stroke: "#fff", "stroke-width": 2 });

      // Draw tangent hops
      for (let i = 0; i < history.length; i++) {
        const xk = history[i];
        const yk = t.fn(xk);
        const px = toPx(xk);
        const py = clamp(toPy(yk), 52, 342);
        ctx.shape(plotLayer, "line", { x1: px, y1: zeroY, x2: px, y2: py, stroke: "#0284c7", "stroke-width": 2, "stroke-dasharray": "4 4" });
        ctx.shape(plotLayer, "circle", { cx: px, cy: py, r: 5, fill: "#0284c7" });
        if (i + 1 < history.length) {
          const xNext = history[i + 1];
          ctx.shape(plotLayer, "line", {
            x1: px,
            y1: py,
            x2: toPx(xNext),
            y2: zeroY,
            stroke: i === history.length - 2 ? "#d97706" : "#94a3b8",
            "stroke-width": i === history.length - 2 ? 3.5 : 2,
          });
        }
      }

      const xCurr = history[history.length - 1];
      const err = Math.abs(xCurr - t.root);
      moveHandle(startHandle, toPx(history[0]), zeroY);

      ctx.shape(plotLayer, "text", { x: 92, y: 74, "font-size": 15, "font-weight": 900, fill: "var(--accent)" }, `f(x) = ${t.label}  ·  True root ≈ ${fmt(t.root, 5)}`);

      ctx.status(
        err < 0.001
          ? `🎯 Hop ${history.length - 1}: x = ${fmt(xCurr, 5)} nailed the root!`
          : `Tap "Step Tangent" to ride the slope down to the x-axis!`,
        err < 0.001 ? "good" : "",
      );

      addReadout(ctx, [
        ["Hops Taken", String(history.length - 1), "#0284c7"],
        ["Current xₙ", fmt(xCurr, 5), "#0f6e56"],
        ["f(xₙ)", fmt(t.fn(xCurr), 5)],
        ["Error |xₙ − r|", err < 1e-5 ? "< 0.00001" : fmt(err, 5), err < 0.001 ? "#15803d" : "#dc2626"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚡ Step Tangent", stepTangent, { primary: true }),
      ctx.btn("↺ Reset x₀", () => {
        history = [history[0]];
        ctx.sfx.pop();
        render();
      }, { className: "diff-btn-sky" }),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "sqrt2", label: "√2 (x²−2)" },
          { value: "cubic", label: "φ (x³−2x−1)" },
        ],
        activeKey,
        (key) => {
          activeKey = key;
          history = [targets[key].start];
          render();
        },
      ),
    ]);

    render();
  }

  // 6. HS: Related Rates Ladder Slider
  function mountRelatedRatesLadder(ctx) {
    const svg = ctx.svg("Sliding ladder related rates geometry", "0 0 640 400");
    ctx.stage.append(svg);

    const L = 10; // 10 ft ladder
    let x = 4.5; // base distance from wall
    const dxdt = 2.0; // ft/s outward speed
    let playing = false;
    let rafId = 0;
    let lastTs = 0;

    const ox = 156;
    const oy = 336;
    const sc = 27; // 10 units -> 270px

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const baseHandle = ctx.handle(handleLayer, ox + x * sc, oy, {
      color: "#d97706",
      r: 14,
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
      if (!playing) {
        rafId = 0;
        return;
      }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      x += dxdt * dt;
      if (x >= 9.7) {
        x = 9.7;
        playing = false;
        ctx.sfx.boing();
      }
      render();
      if (playing) rafId = requestAnimationFrame(tick);
      else rafId = 0;
    }

    ctx.onCleanup(() => {
      playing = false;
      if (rafId) cancelAnimationFrame(rafId);
    });

    function render() {
      sceneLayer.replaceChildren();
      const y = Math.sqrt(Math.max(0.01, L * L - x * x));
      const dydt = -(x / y) * dxdt;

      // Wall and floor
      ctx.shape(sceneLayer, "rect", { x: ox - 28, y: 48, width: 28, height: oy - 48, fill: "#cbd5e1", stroke: "#64748b", "stroke-width": 2 });
      ctx.shape(sceneLayer, "line", { x1: ox - 28, y1: oy, x2: 560, y2: oy, stroke: "var(--ink)", "stroke-width": 3.5 });

      const wx = ox;
      const wy = oy - y * sc;
      const fx = ox + x * sc;
      const fy = oy;

      // Ladder rails + rungs
      ctx.shape(sceneLayer, "line", { x1: wx, y1: wy, x2: fx, y2: fy, stroke: "#d97706", "stroke-width": 10, "stroke-linecap": "round" });
      for (let k = 1; k <= 6; k++) {
        const t = k / 7;
        const rx = wx + (fx - wx) * t;
        const ry = wy + (fy - wy) * t;
        ctx.shape(sceneLayer, "circle", { cx: rx, cy: ry, r: 3.5, fill: "#fef3c7" });
      }

      // Velocity arrows (dx/dt right, dy/dt down)
      ctx.shape(sceneLayer, "line", { x1: fx + 18, y1: fy - 18, x2: fx + 62, y2: fy - 18, stroke: "#0284c7", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(sceneLayer, "polygon", { points: `${fx + 70},${fy - 18} ${fx + 56},${fy - 25} ${fx + 56},${fy - 11}`, fill: "#0284c7" });
      ctx.shape(sceneLayer, "text", { x: fx + 42, y: fy - 28, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cat-numbers)" }, `dx/dt = +${fmt(dxdt, 1)}`);

      const arrowLen = clamp(Math.abs(dydt) * 14, 18, 120);
      ctx.shape(sceneLayer, "line", { x1: wx + 22, y1: wy, x2: wx + 22, y2: wy + arrowLen, stroke: "#dc2626", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(sceneLayer, "polygon", { points: `${wx + 22},${wy + arrowLen + 8} ${wx + 15},${wy + arrowLen - 6} ${wx + 29},${wy + arrowLen - 6}`, fill: "#dc2626" });
      ctx.shape(sceneLayer, "text", { x: wx + 32, y: wy + arrowLen / 2 + 4, "font-size": 12.5, "font-weight": 900, fill: "var(--warn-ink)" }, `dy/dt = ${fmt(dydt, 2)}`);

      // Pythagorean gauge box on the right
      ctx.shape(sceneLayer, "rect", { x: 438, y: 66, width: 156, height: 118, rx: 16, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 1.8 });
      ctx.shape(sceneLayer, "text", { x: 516, y: 92, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--muted)" }, "x² + y² = 100");
      ctx.shape(sceneLayer, "text", { x: 516, y: 120, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--accent)" }, `x=${fmt(x, 1)}, y=${fmt(y, 2)}`);
      ctx.shape(sceneLayer, "text", { x: 516, y: 150, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--warn-ink)" }, `|dy/dt| = ${fmt(Math.abs(dydt), 2)}`);
      ctx.shape(sceneLayer, "text", { x: 516, y: 170, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--muted)" }, "ft/s");

      moveHandle(baseHandle, fx, fy);

      ctx.status(
        Math.abs(dydt) > 4
          ? `⚡ Danger! Near the floor, the top slams down at ${fmt(Math.abs(dydt), 2)} ft/s!`
          : `Slide the ladder foot right at +2.0 ft/s — watch the top speed up!`,
        Math.abs(dydt) > 4 ? "warn" : "",
      );

      addReadout(ctx, [
        ["Ladder Length L", "10.0 ft"],
        ["Base x / Height y", `${fmt(x, 2)} / ${fmt(y, 2)} ft`, "#0f6e56"],
        ["Floor Speed dx/dt", `+${fmt(dxdt, 1)} ft/s`, "#0284c7"],
        ["Wall Speed dy/dt", `${fmt(dydt, 2)} ft/s`, "#dc2626"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Auto-Slide Ladder", () => {
        if (x >= 9.6) x = 2.5;
        playing = !playing;
        if (playing) {
          lastTs = 0;
          ctx.sfx.whoosh();
          rafId = requestAnimationFrame(tick);
        }
      }, { primary: true }),
      ctx.btn("↺ Reset x = 3", () => {
        playing = false;
        x = 3.0;
        ctx.sfx.pop();
        render();
      }, { className: "diff-btn-sky" }),
    ]);

    render();
  }

  // 7. UG: Taylor Polynomial Builder (n = 0..8)
  function mountTaylorPolynomial(ctx) {
    const svg = ctx.svg("Interactive Taylor polynomial approximation builder", "0 0 640 400");
    ctx.stage.append(svg);

    let fnKey = "sin"; // sin | cos | exp
    let degree = 3;
    let probeX = 1.8;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => 320 + x * 66; // x in [-3.8, 3.8]
    const toPy = (y) => 220 - y * 48; // y in [-2.6, 3.6]

    function fact(k) {
      let res = 1;
      for (let i = 2; i <= k; i++) res *= i;
      return res;
    }

    function taylorCoeff(key, k) {
      if (key === "exp") return 1 / fact(k);
      if (key === "sin") {
        if (k % 2 === 0) return 0;
        return ((k - 1) / 2) % 2 === 0 ? 1 / fact(k) : -1 / fact(k);
      }
      if (k % 2 === 1) return 0;
      return (k / 2) % 2 === 0 ? 1 / fact(k) : -1 / fact(k);
    }

    function evalTrue(key, x) {
      if (key === "exp") return Math.exp(x);
      if (key === "sin") return Math.sin(x);
      return Math.cos(x);
    }

    function evalTaylor(key, n, x) {
      let sum = 0;
      for (let k = 0; k <= n; k++) sum += taylorCoeff(key, k) * Math.pow(x, k);
      return sum;
    }

    const probeHandle = ctx.handle(handleLayer, toPx(probeX), toPy(evalTrue(fnKey, probeX)), {
      color: "#dc2626",
      r: 12,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag evaluation point x to inspect Taylor remainder" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 320) / 66) * 10) / 10, -3.5, 3.5);
          if (next !== probeX) {
            probeX = next;
            ctx.sfx.tone(280 + Math.abs(probeX) * 50, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 56, y: 44, width: 528, height: 306, rx: 12, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(plotLayer, "line", { x1: 56, y1: toPy(0), x2: 584, y2: toPy(0), stroke: "var(--line-strong)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: toPx(0), y1: 44, x2: toPx(0), y2: 350, stroke: "var(--line-strong)", "stroke-width": 1.6 });

      const truePts = [];
      const polyPts = [];
      for (let i = 0; i <= 110; i++) {
        const x = -3.8 + (i / 110) * 7.6;
        const yt = evalTrue(fnKey, x);
        const yp = evalTaylor(fnKey, degree, x);
        if (yt >= -2.7 && yt <= 3.6) truePts.push([toPx(x), toPy(yt)]);
        if (yp >= -2.7 && yp <= 3.6) polyPts.push([toPx(x), toPy(yp)]);
      }

      if (truePts.length > 1) {
        ctx.shape(plotLayer, "path", { d: pathFromPoints(truePts), fill: "none", stroke: "#0f6e56", "stroke-width": 4.5 });
      }
      if (polyPts.length > 1) {
        ctx.shape(plotLayer, "path", { d: pathFromPoints(polyPts), fill: "none", stroke: "#d97706", "stroke-width": 3.5, "stroke-dasharray": "7 4" });
      }

      const yTrue = evalTrue(fnKey, probeX);
      const yPoly = evalTaylor(fnKey, degree, probeX);
      const rem = Math.abs(yTrue - yPoly);

      const px = toPx(probeX);
      const pyT = clamp(toPy(yTrue), 46, 348);
      const pyP = clamp(toPy(yPoly), 46, 348);
      ctx.shape(plotLayer, "line", { x1: px, y1: pyT, x2: px, y2: pyP, stroke: "#dc2626", "stroke-width": 4.5 });
      ctx.shape(plotLayer, "circle", { cx: px, cy: pyP, r: 5.5, fill: "#d97706" });

      ctx.shape(plotLayer, "text", { x: 74, y: 68, "font-size": 14, "font-weight": 900, fill: "var(--accent)" }, `True: ${fnKey === "exp" ? "eˣ" : fnKey + "(x)"}`);
      ctx.shape(plotLayer, "text", { x: 220, y: 68, "font-size": 14, "font-weight": 900, fill: "var(--cat-words-ink)" }, `Taylor P_${degree}(x)`);

      moveHandle(probeHandle, px, pyT);

      ctx.status(
        rem < 0.02
          ? `✨ Degree n=${degree} hugs ${fnKey} closely at x=${fmt(probeX, 1)} (gap ${fmt(rem, 4)})!`
          : `Tap "+ Term" to raise Taylor degree n (currently ${degree}) and shrink the red gap!`,
        rem < 0.02 ? "good" : "",
      );

      addReadout(ctx, [
        ["Degree n", `${degree} / 8`, "#d97706"],
        ["Probe x", fmt(probeX, 1)],
        ["True f(x)", fmt(yTrue, 4), "#0f6e56"],
        ["Taylor Pₙ(x)", fmt(yPoly, 4), "#d97706"],
        ["Remainder |Rₙ|", fmt(rem, 4), rem < 0.02 ? "#15803d" : "#dc2626"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("− Term", () => {
        degree = Math.max(0, degree - 1);
        ctx.sfx.pop();
        render();
      }, { className: "diff-btn-sky" }),
      ctx.btn("+ Term", () => {
        degree = Math.min(8, degree + 1);
        ctx.sfx.chime();
        render();
      }, { primary: true }),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "sin", label: "sin x" },
          { value: "cos", label: "cos x" },
          { value: "exp", label: "eˣ" },
        ],
        fnKey,
        (key) => {
          fnKey = key;
          render();
        },
      ),
    ]);

    render();
  }

  // 8. UG: Total Differential & Tangent Plane (3D isometric projection)
  function mountTangentPlane(ctx) {
    const svg = ctx.svg("3D projected surface and tangent plane patch", "0 0 640 400");
    ctx.stage.append(svg);

    let surface = "bowl"; // bowl | saddle
    let x0 = 1.0;
    let y0 = 0.8;

    const surfaceLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function f(x, y) {
      if (surface === "bowl") return 3.4 - 0.28 * (x * x + y * y);
      return 1.8 + 0.32 * (x * x - y * y);
    }
    function grad(x, y) {
      if (surface === "bowl") return [-0.56 * x, -0.56 * y];
      return [0.64 * x, -0.64 * y];
    }

    function iso(x, y, z) {
      return [320 + (x - y) * 44, 272 + (x + y) * 18 - z * 42];
    }

    const ptHandle = ctx.handle(handleLayer, 320, 180, {
      color: "#d97706",
      r: 13,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag base point (x0, y0) across the surface" },
      onDrag: {
        onMove: (px, py) => {
          // Approximate inverse projection on z=2 plane
          const dxIso = (px - 320) / 44;
          const dyIso = (py - 188) / 18;
          const nx = clamp(Math.round(((dxIso + dyIso) * 0.5) * 10) / 10, -2.0, 2.0);
          const ny = clamp(Math.round(((dyIso - dxIso) * 0.5) * 10) / 10, -2.0, 2.0);
          if (nx !== x0 || ny !== y0) {
            x0 = nx;
            y0 = ny;
            ctx.sfx.tone(260 + Math.abs(x0 + y0) * 45, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      surfaceLayer.replaceChildren();
      // Draw surface wireframe [-2.4..2.4]
      const vals = [-2.4, -1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8, 2.4];
      for (const u of vals) {
        const p1 = vals.map((v) => iso(u, v, f(u, v)));
        const p2 = vals.map((v) => iso(v, u, f(v, u)));
        ctx.shape(surfaceLayer, "path", { d: pathFromPoints(p1), fill: "none", stroke: "#0f6e56", "stroke-width": 1.6, opacity: 0.48 });
        ctx.shape(surfaceLayer, "path", { d: pathFromPoints(p2), fill: "none", stroke: "#0f6e56", "stroke-width": 1.6, opacity: 0.48 });
      }

      const z0 = f(x0, y0);
      const [fx, fy] = grad(x0, y0);
      const r = 0.85;
      const corners = [
        [x0 - r, y0 - r],
        [x0 + r, y0 - r],
        [x0 + r, y0 + r],
        [x0 - r, y0 + r],
      ].map(([cx, cy]) => {
        const zTan = z0 + fx * (cx - x0) + fy * (cy - y0);
        return iso(cx, cy, zTan);
      });

      ctx.shape(surfaceLayer, "polygon", {
        points: corners.map((p) => p.join(",")).join(" "),
        fill: "#fde68a",
        "fill-opacity": 0.72,
        stroke: "#d97706",
        "stroke-width": 3,
      });

      // Normal vector arrow from P
      const [px0, py0] = iso(x0, y0, z0);
      const [nxP, nyP] = iso(x0 - fx * 0.6, y0 - fy * 0.6, z0 + 0.9);
      ctx.shape(surfaceLayer, "line", { x1: px0, y1: py0, x2: nxP, y2: nyP, stroke: "#dc2626", "stroke-width": 3.5, "stroke-linecap": "round" });

      ctx.shape(surfaceLayer, "text", { x: 46, y: 54, "font-size": 14, "font-weight": 900, fill: "var(--accent)" }, surface === "bowl" ? "z = 3.4 − 0.28(x² + y²)" : "z = 1.8 + 0.32(x² − y²)");

      moveHandle(ptHandle, px0, py0);

      const dx = 0.2;
      const dy = -0.1;
      const dz = fx * dx + fy * dy;

      ctx.status(`Tangent plane hugs (${fmt(x0, 1)}, ${fmt(y0, 1)}): dz = ${fmt(fx, 2)} dx + ${fmt(fy, 2)} dy`);
      addReadout(ctx, [
        ["Point (x₀, y₀)", `(${fmt(x0, 1)}, ${fmt(y0, 1)})`, "#0f6e56"],
        ["Partial ∂z/∂x", fmt(fx, 2), "#d97706"],
        ["Partial ∂z/∂y", fmt(fy, 2), "#0284c7"],
        ["Step (0.2, −0.1) dz", fmt(dz, 3), "#dc2626"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "bowl", label: "Hill Bowl" },
          { value: "saddle", label: "Saddle" },
        ],
        surface,
        (v) => {
          surface = v;
          render();
        },
      ),
      ctx.btn("Center (0,0)", () => {
        x0 = 0;
        y0 = 0;
        ctx.sfx.chime();
        render();
      }, { className: "diff-btn-mint" }),
    ]);

    render();
  }

  // 9. MS: 2x2 Jacobian Grid Warper
  function mountJacobianWarper(ctx) {
    const svg = ctx.svg("2x2 Jacobian local linearization of polar warp", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 1.8;
    let theta = 0.65; // radians

    const leftOx = 112;
    const leftOy = 290;
    const leftSc = 54; // r in [0.5, 3], theta in [0, 1.5]
    const rightOx = 380;
    const rightOy = 304;
    const rightSc = 68;

    const mapLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const uvHandle = ctx.handle(handleLayer, leftOx + r * leftSc, leftOy - theta * 120, {
      color: "#d97706",
      r: 13,
      label: "(r,θ)",
      pulse: true,
      attrs: { "aria-label": "Drag (r, theta) point in parameter box" },
      onDrag: {
        onMove: (px, py) => {
          const nr = clamp(Math.round(((px - leftOx) / leftSc) * 10) / 10, 0.5, 2.8);
          const nt = clamp(Math.round(((leftOy - py) / 120) * 20) / 20, 0.15, 1.4);
          if (nr !== r || nt !== theta) {
            r = nr;
            theta = nt;
            ctx.sfx.tone(240 + r * 80, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      mapLayer.replaceChildren();

      // Left parameter grid (r, theta)
      ctx.shape(mapLayer, "rect", { x: 64, y: 58, width: 212, height: 276, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line-strong)" });
      ctx.shape(mapLayer, "text", { x: 170, y: 82, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--cat-numbers)" }, "Parameter Box (r, θ)");

      for (let rr = 0.5; rr <= 2.5; rr += 0.5) {
        ctx.shape(mapLayer, "line", { x1: leftOx + rr * leftSc, y1: 112, x2: leftOx + rr * leftSc, y2: 292, stroke: "var(--line)", "stroke-width": 1.2 });
      }
      for (let tt = 0; tt <= 1.5; tt += 0.3) {
        ctx.shape(mapLayer, "line", { x1: 112, y1: leftOy - tt * 120, x2: 256, y2: leftOy - tt * 120, stroke: "var(--line)", "stroke-width": 1.2 });
      }

      // Highlight dr x dtheta cell on left
      const dr = 0.4;
      const dt = 0.25;
      const lx = leftOx + r * leftSc;
      const ly = leftOy - theta * 120;
      ctx.shape(mapLayer, "rect", {
        x: lx,
        y: ly - dt * 120,
        width: dr * leftSc,
        height: dt * 120,
        fill: "#fde68a",
        stroke: "#d97706",
        "stroke-width": 2.5,
      });

      // Right warped (x, y) = (r cos theta, r sin theta)
      ctx.shape(mapLayer, "rect", { x: 320, y: 58, width: 272, height: 276, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line-strong)" });
      ctx.shape(mapLayer, "text", { x: 456, y: 82, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--accent)" }, "Warped (x, y) = (r cos θ, r sin θ)");

      // Polar arcs and rays
      for (let rr = 0.5; rr <= 2.8; rr += 0.5) {
        const arcPts = [];
        for (let i = 0; i <= 30; i++) {
          const ang = (i / 30) * 1.55;
          arcPts.push([rightOx + rr * Math.cos(ang) * rightSc, rightOy - rr * Math.sin(ang) * rightSc]);
        }
        ctx.shape(mapLayer, "path", { d: pathFromPoints(arcPts), fill: "none", stroke: "var(--line)", "stroke-width": 1.2 });
      }
      for (let ang = 0; ang <= 1.55; ang += 0.3) {
        ctx.shape(mapLayer, "line", { x1: rightOx, y1: rightOy, x2: rightOx + 2.8 * Math.cos(ang) * rightSc, y2: rightOy - 2.8 * Math.sin(ang) * rightSc, stroke: "var(--line)", "stroke-width": 1.2 });
      }

      // Jacobian tangent parallelogram at (r, theta)
      const x = r * Math.cos(theta);
      const y = r * Math.sin(theta);
      const j1 = [Math.cos(theta) * dr, Math.sin(theta) * dr];
      const j2 = [-r * Math.sin(theta) * dt, r * Math.cos(theta) * dt];
      const p0 = [rightOx + x * rightSc, rightOy - y * rightSc];
      const pA = [rightOx + (x + j1[0]) * rightSc, rightOy - (y + j1[1]) * rightSc];
      const pAB = [rightOx + (x + j1[0] + j2[0]) * rightSc, rightOy - (y + j1[1] + j2[1]) * rightSc];
      const pB = [rightOx + (x + j2[0]) * rightSc, rightOy - (y + j2[1]) * rightSc];

      ctx.shape(mapLayer, "polygon", {
        points: [p0, pA, pAB, pB].map((p) => p.join(",")).join(" "),
        fill: "#d4f3e5",
        "fill-opacity": 0.85,
        stroke: "#0f6e56",
        "stroke-width": 3,
      });

      moveHandle(uvHandle, lx, ly);

      const detJ = r;
      ctx.status(`det J = r = ${fmt(detJ, 2)}: small r shrinks area; large r stretches arc length!`);
      addReadout(ctx, [
        ["Params (r, θ)", `(${fmt(r, 1)}, ${fmt(theta, 2)} rad)`, "#d97706"],
        ["Image (x, y)", `(${fmt(x, 2)}, ${fmt(y, 2)})`, "#0f6e56"],
        ["Jacobian det J = r", fmt(detJ, 2), "#0284c7"],
        ["Local Area Scale", `${fmt(detJ * dr * dt, 3)} vs ${fmt(dr * dt, 3)}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Inner Core (r=0.7)", () => {
        r = 0.7;
        ctx.sfx.pop();
        render();
      }, { className: "diff-btn-sky" }),
      ctx.btn("Outer Rim (r=2.5)", () => {
        r = 2.5;
        ctx.sfx.chime();
        render();
      }, { className: "diff-btn-mint" }),
    ]);

    render();
  }

  // 10. MS: Implicit Function & Level Curve Tangent
  function mountImplicitTangent(ctx) {
    const svg = ctx.svg("Implicit level curve tangent and orthogonal gradient", "0 0 640 400");
    ctx.stage.append(svg);

    // F(x, y) = x^2 + 0.6*x*y + y^2 = c^2  (tilted ellipse)
    let angle = 0.8;
    let levelC = 2.2;

    const ox = 320;
    const oy = 200;
    const sc = 56;

    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function pointAt(ang, c) {
      const denom = Math.sqrt(1 + 0.6 * Math.cos(ang) * Math.sin(ang));
      const rad = c / denom;
      return [rad * Math.cos(ang), rad * Math.sin(ang)];
    }

    const ptHandle = ctx.handle(handleLayer, ox, oy, {
      color: "#d97706",
      r: 13,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag point P around the implicit level curve" },
      onDrag: {
        onMove: (px, py) => {
          angle = Math.atan2(oy - py, px - ox);
          ctx.sfx.tone(280 + Math.sin(angle) * 60, 0.05);
          render();
        },
      },
    });

    function render() {
      curveLayer.replaceChildren();
      ctx.shape(curveLayer, "line", { x1: 80, y1: oy, x2: 560, y2: oy, stroke: "var(--line-strong)", "stroke-width": 1.6 });
      ctx.shape(curveLayer, "line", { x1: ox, y1: 44, x2: ox, y2: 356, stroke: "var(--line-strong)", "stroke-width": 1.6 });

      // Nested level contours
      for (const c of [1.2, 1.7, 2.2, 2.7]) {
        const pts = [];
        for (let i = 0; i <= 90; i++) {
          const a = (i / 90) * Math.PI * 2;
          const [vx, vy] = pointAt(a, c);
          pts.push([ox + vx * sc, oy - vy * sc]);
        }
        const isActive = Math.abs(c - levelC) < 0.05;
        ctx.shape(curveLayer, "path", {
          d: pathFromPoints(pts) + " Z",
          fill: "none",
          stroke: isActive ? "#0f6e56" : "var(--line)",
          "stroke-width": isActive ? 4 : 1.5,
        });
      }

      const [x, y] = pointAt(angle, levelC);
      const Fx = 2 * x + 0.6 * y;
      const Fy = 0.6 * x + 2 * y;
      const gLen = Math.hypot(Fx, Fy) || 1;
      const tx = -Fy / gLen;
      const ty = Fx / gLen;

      const px = ox + x * sc;
      const py = oy - y * sc;

      // Tangent line (Fy dy + Fx dx = 0)
      ctx.shape(curveLayer, "line", {
        x1: px - tx * 92,
        y1: py + ty * 92,
        x2: px + tx * 92,
        y2: py - ty * 92,
        stroke: "#d97706",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });

      // Orthogonal gradient vector ∇F
      const gx = px + (Fx / gLen) * 68;
      const gy = py - (Fy / gLen) * 68;
      ctx.shape(curveLayer, "line", {
        x1: px,
        y1: py,
        x2: gx,
        y2: gy,
        stroke: "#6d28d9",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });
      ctx.shape(curveLayer, "text", { x: gx + 10, y: gy - 6, "font-size": 13, "font-weight": 900, fill: "var(--violet)" }, "∇F");

      moveHandle(ptHandle, px, py);

      const dydx = Math.abs(Fy) > 1e-4 ? -Fx / Fy : Infinity;
      ctx.status(
        Math.abs(Fy) < 0.25
          ? "⚠️ Vertical tangent! ∂F/∂y ≈ 0 so y cannot locally be written as y(x)."
          : `Implicit slope dy/dx = −Fx/Fy = ${fmt(dydx, 2)} (always ⟂ to ∇F!)`,
        Math.abs(Fy) < 0.25 ? "warn" : "",
      );

      addReadout(ctx, [
        ["Level Curve", `x² + 0.6xy + y² = ${fmt(levelC * levelC, 2)}`, "#0f6e56"],
        ["Point (x, y)", `(${fmt(x, 2)}, ${fmt(y, 2)})`],
        ["Gradient (Fx, Fy)", `(${fmt(Fx, 2)}, ${fmt(Fy, 2)})`, "#6d28d9"],
        ["Implicit dy/dx", Number.isFinite(dydx) ? fmt(dydx, 2) : "∞ (Vertical)", "#d97706"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1.7", label: "Inner c²=2.9" },
          { value: "2.2", label: "Mid c²=4.8" },
          { value: "2.7", label: "Outer c²=7.3" },
        ],
        String(levelC),
        (v) => {
          levelC = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 11. PhD: Differential Forms dx ∧ dy (oriented area & sign flip)
  function mountDifferentialForms(ctx) {
    const svg = ctx.svg("Exterior 2-form dx wedge dy oriented parallelogram", "0 0 640 400");
    ctx.stage.append(svg);

    let u = [2.2, 0.7];
    let v = [0.6, 2.0];

    const ox = 280;
    const oy = 270;
    const sc = 56;

    const formLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hU = ctx.handle(handleLayer, ox + u[0] * sc, oy - u[1] * sc, {
      color: "#0284c7",
      r: 13,
      label: "u",
      pulse: true,
      attrs: { "aria-label": "Drag first vector u" },
      onDrag: {
        onMove: (px, py) => {
          u = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 4.2),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.3, 3.6),
          ];
          ctx.sfx.tone(240 + (u[0] * v[1] - u[1] * v[0]) * 20, 0.05);
          render();
        },
      },
    });

    const hV = ctx.handle(handleLayer, ox + v[0] * sc, oy - v[1] * sc, {
      color: "#d97706",
      r: 13,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag second vector v" },
      onDrag: {
        onMove: (px, py) => {
          v = [
            clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 4.2),
            clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.3, 3.6),
          ];
          ctx.sfx.tone(240 + (u[0] * v[1] - u[1] * v[0]) * 20, 0.05);
          render();
        },
      },
    });

    function render() {
      formLayer.replaceChildren();
      ctx.shape(formLayer, "line", { x1: 68, y1: oy, x2: 572, y2: oy, stroke: "var(--line-strong)", "stroke-width": 1.6 });
      ctx.shape(formLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 356, stroke: "var(--line-strong)", "stroke-width": 1.6 });

      const omega = u[0] * v[1] - u[1] * v[0];
      const pos = omega > 0.05;
      const neg = omega < -0.05;
      const fillCol = pos ? "#a7f3d0" : neg ? "#fecaca" : "#fde68a";
      const strokeCol = pos ? "#0f6e56" : neg ? "#dc2626" : "#d97706";

      const p0 = [ox, oy];
      const pU = [ox + u[0] * sc, oy - u[1] * sc];
      const pV = [ox + v[0] * sc, oy - v[1] * sc];
      const pSum = [ox + (u[0] + v[0]) * sc, oy - (u[1] + v[1]) * sc];

      ctx.shape(formLayer, "polygon", {
        points: [p0, pU, pSum, pV].map((p) => p.join(",")).join(" "),
        fill: fillCol,
        "fill-opacity": 0.72,
        stroke: strokeCol,
        "stroke-width": 2.5,
      });

      // Orientation swirl badge at center of parallelogram
      const midX = (p0[0] + pSum[0]) / 2;
      const midY = (p0[1] + pSum[1]) / 2;
      ctx.shape(formLayer, "text", { x: midX, y: midY + 6, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: strokeCol }, pos ? "↺ +" : neg ? "↻ −" : "0");

      // Vectors u and v
      ctx.shape(formLayer, "line", { x1: ox, y1: oy, x2: pU[0], y2: pU[1], stroke: "#0284c7", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(formLayer, "line", { x1: ox, y1: oy, x2: pV[0], y2: pV[1], stroke: "#d97706", "stroke-width": 4.5, "stroke-linecap": "round" });

      // Projection shadows onto dx and dy axes
      ctx.shape(formLayer, "line", { x1: pU[0], y1: pU[1], x2: pU[0], y2: oy, stroke: "#0284c7", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
      ctx.shape(formLayer, "line", { x1: pV[0], y1: pV[1], x2: ox, y2: pV[1], stroke: "#d97706", "stroke-width": 1.5, "stroke-dasharray": "4 4" });

      moveHandle(hU, pU[0], pU[1]);
      moveHandle(hV, pV[0], pV[1]);

      ctx.status(
        pos
          ? `↺ Positive orientation (+${fmt(omega, 2)}): u sweeps counter-clockwise to v!`
          : neg
            ? `↻ Flipped orientation (${fmt(omega, 2)}): u × v reversed sign!`
            : `Collinear! dx ∧ dy (u, u) = 0 — alternating 2-forms vanish on parallel vectors.`,
        pos ? "good" : neg ? "warn" : "",
      );

      addReadout(ctx, [
        ["Vector u", `(${fmt(u[0], 1)}, ${fmt(u[1], 1)})`, "#0284c7"],
        ["Vector v", `(${fmt(v[0], 1)}, ${fmt(v[1], 1)})`, "#d97706"],
        ["(dx ∧ dy)(u, v)", fmt(omega, 2), strokeCol],
        ["Orientation", pos ? "CCW (+)" : neg ? "CW (−)" : "Degenerate (0)", strokeCol],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⇄ Swap u ↔ v (Flip Sign!)", () => {
        const tmp = u;
        u = v;
        v = tmp;
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
      ctx.btn("Collapse u ∥ v", () => {
        v = [u[0] * 1.2, u[1] * 1.2];
        ctx.sfx.pop();
        render();
      }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 12. PhD: Stokes' Boundary Cancellation
  function mountStokesCancellation(ctx) {
    const svg = ctx.svg("Stokes theorem interior curl cancellation leaving outer boundary", "0 0 640 400");
    ctx.stage.append(svg);

    const N = 3;
    let active = Array(N * N).fill(true);

    const gridLayer = ctx.shape(svg, "g", {});
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const x0 = 176;
    const y0 = 64;
    const cell = 92;

    function render() {
      gridLayer.replaceChildren();
      labelLayer.replaceChildren();

      // Count oriented edges: key "x1,y1->x2,y2"
      const edgeNet = new Map();
      const addEdge = (ax, ay, bx, by) => {
        const fwd = `${ax},${ay}->${bx},${by}`;
        const rev = `${bx},${by}->${ax},${ay}`;
        if (edgeNet.has(rev)) {
          edgeNet.set(rev, edgeNet.get(rev) - 1);
          if (edgeNet.get(rev) === 0) edgeNet.delete(rev);
        } else {
          edgeNet.set(fwd, (edgeNet.get(fwd) || 0) + 1);
        }
      };

      let activeCount = 0;
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const idx = r * N + c;
          const on = active[idx];
          const rx = x0 + c * cell;
          const ry = y0 + r * cell;
          const tile = ctx.shape(gridLayer, "g", {
            class: "diff-clickable",
            role: "button",
            tabindex: 0,
            "aria-label": `Toggle curl tile row ${r + 1} col ${c + 1}`,
          });
          ctx.shape(tile, "rect", {
            x: rx + 3,
            y: ry + 3,
            width: cell - 6,
            height: cell - 6,
            rx: 12,
            fill: on ? "var(--success-soft)" : "var(--surface-lowest)",
            stroke: on ? "var(--accent)" : "var(--line)",
            "stroke-width": 2,
          });
          ctx.shape(
            tile,
            "text",
            { x: rx + cell / 2, y: ry + cell / 2 + 8, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: on ? "var(--success-ink)" : "var(--muted)", "pointer-events": "none" },
            on ? "↺" : "○",
          );
          tile.addEventListener("click", () => {
            active[idx] = !active[idx];
            ctx.sfx.pop();
            render();
          });

          if (on) {
            activeCount++;
            // CCW edges around tile (c,r)
            addEdge(c, r + 1, c + 1, r + 1); // bottom
            addEdge(c + 1, r + 1, c + 1, r); // right
            addEdge(c + 1, r, c, r); // top
            addEdge(c, r, c, r + 1); // left
          }
        }
      }

      // Draw surviving boundary edges vs cancelled interior lines
      let boundaryEdges = 0;
      for (const [k, count] of edgeNet.entries()) {
        if (count <= 0) continue;
        boundaryEdges++;
        const [aStr, bStr] = k.split("->");
        const [ax, ay] = aStr.split(",").map(Number);
        const [bx, by] = bStr.split(",").map(Number);
        const px1 = x0 + ax * cell;
        const py1 = y0 + ay * cell;
        const px2 = x0 + bx * cell;
        const py2 = y0 + by * cell;
        ctx.shape(labelLayer, "line", { x1: px1, y1: py1, x2: px2, y2: py2, stroke: "#d97706", "stroke-width": 6, "stroke-linecap": "round" });
        // Midpoint directional arrow
        const mx = (px1 + px2) / 2;
        const my = (py1 + py2) / 2;
        const dx = bx - ax;
        const dy = by - ay;
        const ang = (Math.atan2(dy, dx) * 180) / Math.PI;
        ctx.shape(labelLayer, "polygon", {
          points: "8,0 -5,-5 -5,5",
          fill: "#b45309",
          transform: `translate(${mx.toFixed(1)}, ${my.toFixed(1)}) rotate(${ang.toFixed(1)})`,
        });
      }

      const interiorCancelled = activeCount * 4 - boundaryEdges;
      ctx.status(
        activeCount === 9
          ? "✨ All 24 interior arrows cancelled pairwise — only the 12 gold outer edges survive!"
          : `Tap tiles to carve holes! ${boundaryEdges} gold boundary edges remain.`,
        activeCount === 9 ? "good" : "",
      );

      addReadout(ctx, [
        ["Active Curl Cells", `${activeCount} / 9`, "#0f6e56"],
        ["Total Local Arrows", String(activeCount * 4)],
        ["Interior Cancelled", String(interiorCancelled), "#0284c7"],
        ["Boundary Edges ∂Ω", String(boundaryEdges), "#d97706"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Fill All 9 Tiles", () => {
        active = Array(9).fill(true);
        ctx.sfx.chime();
        render();
      }, { className: "diff-btn-mint" }),
      ctx.btn("Carve Center Hole", () => {
        active = Array(9).fill(true);
        active[4] = false;
        ctx.sfx.whoosh();
        render();
      }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  StemStudio.create({
    id: "differentials",
    title: "Differentials · Tiny Steps",
    icon: "🐾",
    subtitle: "From tiny tangent guesses to Taylor polynomials and exterior calculus.",
    help: "Drag handles on the curve, zoom into smoothness, build Taylor terms, warp Jacobian grids, and see Stokes' boundary cancellation!",
    chapters: [
      {
        id: "tiny-steps-hill",
        tier: "3-6",
        icon: "🐾",
        title: "Tiny Steps on a Hill",
        prompt: "Drag x₀ and dx on the curve — make dx tiny and watch the red error gap vanish!",
        speech: {
          en: "Take a tiny step along the straight gold tangent line and watch how close it stays to the green hill!",
          fr: "Fais un tout petit pas sur la ligne dorée tangente et regarde comme elle reste proche de la colline verte !",
          zh: "沿着金色切线迈出一小步，看看它和绿色山坡有多接近！",
          yue: "沿住金色切線行細細一步，睇下佢同綠色山坡有幾接近！",
        },
        biggerIdea: {
          summary:
            "A curve bends, but over a tiny horizontal step dx the straight tangent line dy = 2x dx predicts the height Δy within an error of just (dx)².",
          formula: "dy = 2x dx,   Δy − dy = (dx)²",
          note: "Halving the step dx cuts the curvature error down to one quarter!",
        },
        mount: (ctx) => mountTinyStepsHill(wrapCtx(ctx)),
      },
      {
        id: "zoom-straightener",
        tier: "3-6",
        icon: "🔍",
        title: "Zoom-In Straightener",
        prompt: "Zoom from 1× to 16× — watch any smooth curve straighten into a line!",
        speech: {
          en: "Zoom in closer and closer until the bumpy curve looks completely straight like a ruler!",
          fr: "Zoome de plus en plus près jusqu'à ce que la courbe devienne droite comme une règle !",
          zh: "把放大镜一倍倍拉近，弯曲的曲线最终会变成一条笔直的线！",
          yue: "將放大鏡越放越大，原本彎曲嘅線最後會變到好似間尺咁直！",
        },
        biggerIdea: {
          summary:
            "Local linearity is the heart of differential calculus: smooth curves have no sharp corners, so zooming in far enough always reveals a straight line.",
          formula: "f(x₀ + dx) ≈ f(x₀) + f'(x₀) dx",
          note: "Slide x₀ to inspect peaks, valleys, and steep slopes at 16× magnification.",
        },
        mount: (ctx) => mountZoomStraightener(wrapCtx(ctx)),
      },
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
          summary:
            "Every smooth function has its own local rate of change f'(x₀). Multiplying that slope by dx gives the differential dy.",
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
          summary:
            "When width grows by dx and height by dy, two strips (y dx + x dy) form the first-order differential dA, while the red corner (dx)(dy) is tiny when tolerances are small.",
          formula: "Δ(xy) = y dx + x dy + (dx)(dy) ≈ dA",
          note: "This geometric picture is the product rule of calculus!",
        },
        mount: (ctx) => mountErrorPropagationBox(wrapCtx(ctx)),
      },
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
          summary:
            "To solve f(x) = 0, replace f by its tangent line at xₙ and find where that line hits zero: xₙ₊₁ = xₙ − f(xₙ)/f'(xₙ).",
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
          summary:
            "Because x² + y² = 100 stays fixed, differentiating with respect to time links the two speeds: 2x(dx/dt) + 2y(dy/dt) = 0.",
          formula: "dy/dt = −(x / y) · dx/dt",
          note: "As y shrinks near the floor, dividing by tiny y sends |dy/dt| soaring!",
        },
        mount: (ctx) => mountRelatedRatesLadder(wrapCtx(ctx)),
      },
      {
        id: "taylor-polynomial",
        tier: "ug",
        icon: "🌀",
        title: "Taylor Polynomial Builder",
        prompt: "Add polynomial terms n = 0..8 and drag x to inspect the live remainder gap!",
        speech: {
          en: "Stack higher-order derivatives one term at a time until the dashed polynomial hugs the wave!",
          fr: "Ajoute des termes de degré supérieur un par un jusqu'à ce que le polynôme épouse la courbe !",
          zh: "逐阶叠加泰勒展开项，让虚线多项式越来越贴合真实曲线！",
          yue: "逐項加上泰勒多項式，睇下條虛線點樣越嚟越貼合真正曲線！",
        },
        biggerIdea: {
          summary:
            "Matching not just slope f'(0), but curvature f''(0) and higher derivatives builds a polynomial Pₙ(x) whose error shrinks factorially inside its convergence window.",
          formula: "Pₙ(x) = Σₖ₌₀ⁿ [f⁽ᵏ⁾(0) / k!] xᵏ",
          note: "Drag the red x probe outward to see where low-degree approximations peel away.",
        },
        mount: (ctx) => mountTaylorPolynomial(wrapCtx(ctx)),
      },
      {
        id: "tangent-plane",
        tier: "ug",
        icon: "🏔️",
        title: "Total Differential & Tangent Plane",
        prompt: "Glide point P across a 3D surface — tilt the golden tangent patch with ∂z/∂x and ∂z/∂y!",
        speech: {
          en: "Move across a smooth 3D hill or saddle and watch the flat tangent tile tilt along both slopes!",
          fr: "Déplace le point sur une surface 3D et observe le plan tangent s'incliner selon les deux dérivées partielles !",
          zh: "在三维曲面或马鞍面上移动点 P，看金色切平面如何跟着两个偏导数一起倾斜！",
          yue: "喺三維曲面或者馬鞍面移動點 P，睇下金色切平面點樣跟住兩個偏導數一齊傾斜！",
        },
        biggerIdea: {
          summary:
            "In two variables, zooming in turns a smooth surface into a flat tilted plane governed by the total differential dz = (∂z/∂x)dx + (∂z/∂y)dy.",
          formula: "dz = fₓ(x₀, y₀) dx + fᵧ(x₀, y₀) dy",
          note: "At a peak or saddle center (0, 0), both partial derivatives vanish and the tangent tile sits flat!",
        },
        mount: (ctx) => mountTangentPlane(wrapCtx(ctx)),
      },
      {
        id: "jacobian-warp",
        tier: "ms",
        icon: "🕸️",
        title: "2×2 Jacobian Grid Warper",
        prompt: "Drag (r, θ) in the box — watch the local parallelogram scale by det J = r!",
        speech: {
          en: "Move a tiny rectangle from parameter space into polar coordinates and watch the Jacobian scale its area!",
          fr: "Déplace un petit rectangle vers les coordonnées polaires et vois le jacobien dilater son aire !",
          zh: "把参数空间的小方格映射到极坐标平面，看雅可比行列式如何放大局部面积！",
          yue: "將參數空間嘅小方格映去極坐標平面，睇下雅可比行列式點樣放大局部面積！",
        },
        biggerIdea: {
          summary:
            "Every smooth coordinate warp looks locally like a linear 2×2 matrix J (the Jacobian). Its determinant |det J| tells you exact area stretch.",
          formula: "dx dy = |det J| dr dθ = r dr dθ",
          note: "Notice why polar cells near r = 0 shrink into narrow wedges while outer cells stretch wide.",
        },
        mount: (ctx) => mountJacobianWarper(wrapCtx(ctx)),
      },
      {
        id: "implicit-level-tangent",
        tier: "ms",
        icon: "⭕",
        title: "Implicit Function & Tangent",
        prompt: "Drag P along F(x,y) = c — see ∇F stay perpendicular to every implicit tangent!",
        speech: {
          en: "Slide along a tilted contour curve and notice the gradient arrow always stands perpendicular to the tangent!",
          fr: "Glisse le long d'une courbe de niveau et remarque que le gradient reste toujours perpendiculaire à la tangente !",
          zh: "沿着隐函数等值线滑动点 P，梯度向量永远垂直于切线方向！",
          yue: "沿住隱函數等高線滑動點 P，梯度箭咀永遠垂直於切線方向！",
        },
        biggerIdea: {
          summary:
            "Along a constant level F(x,y) = c, dF = Fₓ dx + Fᵧ dy = 0, so the tangent vector (dx, dy) is orthogonal to ∇F and slope equals −Fₓ / Fᵧ whenever Fᵧ ≠ 0.",
          formula: "dy/dx = −Fₓ / Fᵧ   (Fᵧ ≠ 0)",
          note: "Where Fᵧ = 0, the curve turns straight vertical and the Implicit Function Theorem stops writing y = g(x).",
        },
        mount: (ctx) => mountImplicitTangent(wrapCtx(ctx)),
      },
      {
        id: "differential-forms",
        tier: "phd",
        icon: "💎",
        title: "Differential Forms dx ∧ dy",
        prompt: "Drag vectors u and v — watch oriented area (dx ∧ dy)(u,v) flip sign when u crosses v!",
        speech: {
          en: "Sweep vector u past vector v and watch the two-form flip sign from emerald plus to coral minus!",
          fr: "Fais passer le vecteur u de l'autre côté de v et observe la 2-forme changer de signe !",
          zh: "拖动两个向量交换先后顺序，感受外微分二形式 dx∧dy 的反对称正负号翻转！",
          yue: "拖動兩個向量調換次序，感受外微分二形式 dx∧dy 嘅反對稱正負號翻轉！",
        },
        biggerIdea: {
          summary:
            "A 2-form dx ∧ dy is a signed area meter: swapping its two vector inputs reverses orientation, and feeding two parallel vectors always outputs zero.",
          formula: "(dx ∧ dy)(u, v) = u₁v₂ − u₂v₁ = −(dx ∧ dy)(v, u)",
          note: "Tap Swap u ↔ v to test antisymmetry immediately!",
        },
        mount: (ctx) => mountDifferentialForms(wrapCtx(ctx)),
      },
      {
        id: "stokes-cancellation",
        tier: "phd",
        icon: "🌊",
        title: "Stokes' Boundary Cancellation",
        prompt: "Tap tiles to carve holes — watch interior curl edges cancel leaving only the outer loop!",
        speech: {
          en: "Add tiny swirling tiles side by side: every shared inner wall cancels out, leaving only the outer boundary!",
          fr: "Assemble des tuiles tourbillonnantes : chaque bord intérieur s'annule deux à deux, ne laissant que le contour !",
          zh: "把一个个旋转小方块拼在一起，内部相邻的反向箭头两两抵消，只留下外边界环流！",
          yue: "將一個個旋轉小方格砌埋一齊，入面相鄰嘅反向箭咀會互相抵消，只係淨低外邊界環流！",
        },
        biggerIdea: {
          summary:
            "Generalized Stokes' Theorem unifies Green, Stokes, and Fundamental Theorems: summing local curl dω over every tiny cell cancels opposite interior edges, leaving ∮_∂Ω ω.",
          formula: "∬_Ω dω = ∮_∂Ω ω",
          note: "Tap the center tile to carve an inner hole and watch a new opposite-oriented inner boundary appear!",
        },
        mount: (ctx) => mountStokesCancellation(wrapCtx(ctx)),
      },
    ],
  });

  document.title = "Differentials · Tiny Steps · Baby Apps";
})();
