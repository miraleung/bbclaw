/* Differentials · Tiny Steps — 66 interactive chapters across 8 units from Ages 3–6 to PhD + Extra Material. */
(() => {
  const S = window.StemStudio;
  const E = window.StemEngines || {};
  const C = E.common || {};

  const clamp = C.clamp || ((v, lo, hi) => Math.max(lo, Math.min(hi, v)));
  const lerp = C.lerp || ((a, b, t) => a + (b - a) * t);
  const safeDiv = C.safeDiv || ((n, d, fb = 0) => (Number.isFinite(n) && Number.isFinite(d) && d !== 0 ? n / d : fb));
  const fmt =
    C.fmt ||
    ((v, d = 2) => {
      if (!Number.isFinite(v)) return "0";
      const n = Math.abs(v) < 1e-9 ? 0 : v;
      return n.toFixed(d);
    });

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--d-ink, var(--ink))", ...(attrs || {}) } : attrs,
        text,
      );
    return ctx;
  }

  function moveHandle(g, x, y, color = null) {
    if (!g) return;
    const fx = Number.isFinite(x) ? x : 0;
    const fy = Number.isFinite(y) ? y : 0;
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", fx);
      c.setAttribute("cy", fy);
      if (color) {
        if (c.classList.contains("stem-handle-halo")) c.setAttribute("fill", color);
        if (c.classList.contains("stem-handle-core")) c.setAttribute("stroke", color);
      }
    }
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", fx);
      t.setAttribute("y", Number(fy) + 4);
    }
  }

  function addReadout(ctx, rows) {
    if (C.readout) {
      C.readout(ctx, rows);
      return;
    }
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
    if (!pts || !pts.length) return "";
    return pts
      .filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1]))
      .map((p, i) => (i === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1))
      .join(" ");
  }

  function callout(ctx, parent, x, y, text, opts = {}) {
    if (C.callout) {
      return C.callout(ctx, parent, x, y, text, {
        bg: "var(--d-card)",
        stroke: "var(--d-line)",
        color: "var(--d-ink)",
        ...opts,
      });
    }
    return ctx.shape(parent, "text", { x, y, "font-size": opts.fontSize || 12, "font-weight": 700, fill: opts.color || "var(--d-ink)" }, text);
  }

  function axes(ctx, parent, rect, domain, opts = {}) {
    if (C.axes) return C.axes(ctx, parent, rect, domain, opts);
    return null;
  }

  function createCanvasOverlay(ctx, label = "Interactive differential canvas") {
    const wrap = ctx.E("div", { class: "diff-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: 640, height: 400 });
    const svg = ctx.svg(label, "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);
    return { wrap, canvas, ctx2d: canvas.getContext("2d"), svg };
  }

  function isDark() {
    return document.documentElement.getAttribute("data-theme") === "dark";
  }

  window.BabyDiffKit = {
    clamp,
    lerp,
    safeDiv,
    fmt,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    pathFromPoints,
    callout,
    axes,
    createCanvasOverlay,
    isDark,
  };

  // =========================================================================
  // UNIT 1 (3-6 · Ages 3–6): Tiny Steps & Straightening Curves (Synchronous)
  // =========================================================================

  // 1.1 (Preserved Ch.0): Tiny Steps on a Hill
  function mountTinyStepsHill(ctx) {
    const svg = ctx.svg("Tiny tangent steps on a curved hill", "0 0 640 400");
    ctx.stage.append(svg);

    let x0 = 1.4;
    let dx = 0.65;

    const toPx = (x) => 96 + x * 160;
    const toPy = (y) => 348 - y * 34;

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hX0 = ctx.handle(handleLayer, toPx(x0), toPy(x0 * x0), {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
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
      hitR: 24,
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
          stroke: "var(--d-line)",
          "stroke-width": gx % 1 === 0 ? 1.5 : 1,
          opacity: 0.65,
        });
        if (gx % 1 === 0) {
          ctx.shape(gridLayer, "text", { x: xx, y: 368, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--d-muted)" }, gx);
        }
      }
      for (let gy = 0; gy <= 8; gy += 2) {
        const yy = toPy(gy);
        ctx.shape(gridLayer, "line", { x1: 80, y1: yy, x2: 584, y2: yy, stroke: "var(--d-line)", "stroke-width": 1, opacity: 0.65 });
        ctx.shape(gridLayer, "text", { x: 64, y: yy + 4, "text-anchor": "end", "font-size": 12, "font-weight": 700, fill: "var(--d-muted)" }, gy);
      }
      ctx.shape(gridLayer, "line", { x1: 80, y1: 348, x2: 584, y2: 348, stroke: "var(--d-axis)", "stroke-width": 2.2 });
      ctx.shape(gridLayer, "line", { x1: 96, y1: 42, x2: 96, y2: 348, stroke: "var(--d-axis)", "stroke-width": 2.2 });

      const pts = [];
      for (let i = 0; i <= 75; i++) {
        const xv = (i / 75) * 2.95;
        pts.push([toPx(xv), clamp(toPy(xv * xv), 42, 348)]);
      }
      ctx.shape(curveLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4.5, "stroke-linecap": "round" });

      const y0 = x0 * x0;
      const dy = 2 * x0 * dx;
      const est = y0 + dy;
      const x1 = x0 + dx;
      const actual = x1 * x1;
      const err = actual - est;

      ctx.shape(curveLayer, "line", {
        x1: toPx(x0),
        y1: toPy(y0),
        x2: toPx(x1),
        y2: toPy(y0),
        stroke: "var(--d-sky)",
        "stroke-width": 3,
        "stroke-dasharray": "6 4",
      });
      ctx.shape(curveLayer, "line", {
        x1: toPx(x1),
        y1: toPy(y0),
        x2: toPx(x1),
        y2: clamp(toPy(est), 42, 348),
        stroke: "var(--d-sky)",
        "stroke-width": 3,
        "stroke-dasharray": "6 4",
      });
      ctx.shape(curveLayer, "line", {
        x1: toPx(x0),
        y1: toPy(y0),
        x2: toPx(x1),
        y2: clamp(toPy(est), 42, 348),
        stroke: "var(--d-amber)",
        "stroke-width": 5,
        "stroke-linecap": "round",
      });
      ctx.shape(curveLayer, "line", {
        x1: toPx(x1),
        y1: clamp(toPy(est), 42, 348),
        x2: toPx(x1),
        y2: clamp(toPy(actual), 42, 348),
        stroke: "var(--d-red)",
        "stroke-width": 5.5,
        "stroke-linecap": "round",
      });
      ctx.shape(curveLayer, "circle", { cx: toPx(x1), cy: clamp(toPy(est), 42, 348), r: 6.5, fill: "var(--d-amber)", stroke: "var(--d-card)", "stroke-width": 2 });

      ctx.shape(curveLayer, "text", { x: (toPx(x0) + toPx(x1)) / 2, y: clamp(toPy(y0) + 18, 50, 342), "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--d-sky-ink)" }, `dx = ${fmt(dx, 2)}`);
      ctx.shape(curveLayer, "text", { x: clamp(toPx(x1) + 12, 120, 540), y: clamp((toPy(est) + toPy(actual)) / 2 + 4, 48, 340), "font-size": 12.5, "font-weight": 800, fill: "var(--d-red-ink)" }, `gap = ${fmt(err, 3)}`);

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
        ["Start (x₀, y₀)", `(${fmt(x0, 2)}, ${fmt(y0, 2)})`, "var(--d-mint-ink)"],
        ["Step dx", fmt(dx, 2), "var(--d-sky-ink)"],
        ["Tangent Guess (y₀ + dy)", fmt(est, 3), "var(--d-amber-ink)"],
        ["True Hill (y₀ + Δy)", fmt(actual, 3), "var(--d-mint-ink)"],
        ["Curvature Gap (dx)²", fmt(err, 4), "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Tiny Step (0.15)", () => { dx = 0.15; ctx.sfx.chime(); render(); }, { className: "diff-btn-mint" }),
      ctx.btn("Medium Step (0.50)", () => { dx = 0.5; ctx.sfx.pop(); render(); }, { className: "diff-btn-sky" }),
      ctx.btn("Big Step (0.95)", () => { dx = 0.95; ctx.sfx.pop(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 1.2 (Preserved Ch.2): Zoom-In Straightener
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
      hitR: 24,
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

      ctx.shape(lensLayer, "circle", { cx, cy, r: radius + 8, fill: "var(--d-card)", stroke: "var(--d-mint)", "stroke-width": 4 });
      ctx.shape(lensLayer, "circle", { cx, cy, r: radius, fill: "none", stroke: "var(--d-line)", "stroke-width": 1 });

      for (let k = -2; k <= 2; k++) {
        const off = (k / 2) * (radius * 0.85);
        ctx.shape(lensLayer, "line", { x1: cx + off, y1: cy - radius * 0.72, x2: cx + off, y2: cy + radius * 0.72, stroke: "var(--d-line)", "stroke-width": 1, opacity: 0.65 });
        ctx.shape(lensLayer, "line", { x1: cx - radius * 0.72, y1: cy + off, x2: cx + radius * 0.72, y2: cy + off, stroke: "var(--d-line)", "stroke-width": 1, opacity: 0.65 });
      }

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
        ctx.shape(lensLayer, "path", { d: pathFromPoints(tPts), fill: "none", stroke: "var(--d-amber)", "stroke-width": 6, "stroke-linecap": "round", opacity: 0.75 });
      }
      if (cPts.length > 1) {
        ctx.shape(lensLayer, "path", { d: pathFromPoints(cPts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 3.5, "stroke-linecap": "round" });
      }
      ctx.shape(lensLayer, "circle", { cx, cy, r: 6.5, fill: "var(--d-mint)", stroke: "var(--d-card)", "stroke-width": 2 });

      ctx.shape(lensLayer, "text", { x: 46, y: 54, "font-size": 16, "font-weight": 900, fill: "var(--d-mint-ink)" }, `🔍 ${zoom}× Zoom`);
      ctx.shape(lensLayer, "text", { x: 594, y: 54, "text-anchor": "end", "font-size": 13, "font-weight": 800, fill: "var(--d-amber-ink)" }, `Slope = ${fmt(slope, 2)}`);
      ctx.shape(lensLayer, "line", { x1: 84, y1: 354, x2: 448, y2: 354, stroke: "var(--d-line)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(lensLayer, "text", { x: 530, y: 358, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--d-muted)" }, `x₀ = ${fmt(x0, 1)}`);

      moveHandle(probeHandle, 140 + x0 * 140, 354);

      ctx.status(
        zoom >= 8
          ? `🔍 At ${zoom}× zoom, the curve looks completely straight — that straight line IS the differential!`
          : `Zoom in from ${zoom}× to 16× to watch the bend flatten into a straight line!`,
        zoom >= 8 ? "good" : "",
      );

      addReadout(ctx, [
        ["Magnification", `${zoom}×`, "var(--d-mint-ink)"],
        ["Window Width", `±${fmt(halfSpan, 3)}`, "var(--d-sky-ink)"],
        ["Local Slope f'(x₀)", fmt(slope, 3), "var(--d-amber-ink)"],
        ["Max Bend in Lens", fmt(maxBend, 4), maxBend < 0.03 ? "var(--d-mint-ink)" : "var(--d-red-ink)"],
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

  // 1.3: Roller Coaster Straightener
  function mountRollerCoasterZoom(ctx) {
    const svg = ctx.svg("Roller coaster track and zoom lens", "0 0 640 400");
    ctx.stage.append(svg);

    let carX = 2.6;
    let zoom = 1;
    const track = (x) => 1.8 + 0.9 * Math.sin(x * 1.15) - 0.35 * Math.cos(x * 2.1);
    const dTrack = (x) => 0.9 * 1.15 * Math.cos(x * 1.15) + 0.35 * 2.1 * Math.sin(x * 2.1);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => 48 + (x / 6) * 320;
    const toPy = (y) => 316 - y * 58;

    const carHandle = ctx.handle(handleLayer, toPx(carX), toPy(track(carX)), {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "🎢",
      pulse: true,
      attrs: { "aria-label": "Drag roller coaster car along the track" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 48) / 320) * 6 * 20) / 20, 0.4, 5.6);
          if (next !== carX) {
            carX = next;
            ctx.sfx.tone(240 + track(carX) * 80, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      // Left big coaster track
      ctx.shape(layer, "rect", { x: 28, y: 38, width: 356, height: 324, rx: 16, fill: "var(--d-card)", stroke: "var(--d-line)" });
      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const xv = (i / 80) * 6;
        pts.push([toPx(xv), toPy(track(xv))]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 5, "stroke-linecap": "round" });

      const cy0 = track(carX);
      const slope = dTrack(carX);
      const cx0 = toPx(carX);
      const cyPx = toPy(cy0);

      // Coaster pillars
      for (let gx = 0.8; gx <= 5.2; gx += 1.1) {
        ctx.shape(layer, "line", { x1: toPx(gx), y1: toPy(track(gx)), x2: toPx(gx), y2: 344, stroke: "var(--d-line)", "stroke-width": 3, "stroke-dasharray": "4 4" });
      }
      // Tangent track rail under car
      ctx.shape(layer, "line", {
        x1: cx0 - 38,
        y1: cyPx + slope * 38 * (58 / (320 / 6)),
        x2: cx0 + 38,
        y2: cyPx - slope * 38 * (58 / (320 / 6)),
        stroke: "var(--d-amber)",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });
      ctx.shape(layer, "circle", { cx: cx0, cy: cyPx, r: 22 / zoom + 6, fill: "none", stroke: "var(--d-sky)", "stroke-width": 2.2, "stroke-dasharray": "4 3" });
      callout(ctx, layer, 206, 62, "Full Roller Coaster", { fontSize: 13 });

      // Right zoom window
      const zx = 508;
      const zy = 198;
      const zr = 104;
      ctx.shape(layer, "circle", { cx: zx, cy: zy, r: zr + 8, fill: "var(--d-card)", stroke: "var(--d-sky)", "stroke-width": 4 });
      const span = 1.6 / zoom;
      const scale = zr / span;
      const zCurve = [];
      const zTan = [];
      for (let i = 0; i <= 60; i++) {
        const u = -span + (i / 60) * 2 * span;
        const px = zx + u * scale;
        const pyC = zy - (track(carX + u) - cy0) * scale;
        const pyT = zy - slope * u * scale;
        if (Math.hypot(px - zx, pyC - zy) <= zr - 3) zCurve.push([px, pyC]);
        if (Math.hypot(px - zx, pyT - zy) <= zr - 3) zTan.push([px, pyT]);
      }
      if (zTan.length > 1) ctx.shape(layer, "path", { d: pathFromPoints(zTan), fill: "none", stroke: "var(--d-amber)", "stroke-width": 6, opacity: 0.75 });
      if (zCurve.length > 1) ctx.shape(layer, "path", { d: pathFromPoints(zCurve), fill: "none", stroke: "var(--d-mint)", "stroke-width": 3.5 });
      ctx.shape(layer, "circle", { cx: zx, cy: zy, r: 6, fill: "var(--d-amber)", stroke: "var(--d-card)", "stroke-width": 2 });
      callout(ctx, layer, zx, 62, `Track Lens ${zoom}×`, { fontSize: 13, color: "var(--d-sky-ink)" });

      moveHandle(carHandle, cx0, cyPx);

      const flat = zoom >= 10;
      ctx.status(flat ? "🎢 Look! Under the magnifying glass, the curvy coaster track looks ruler-straight!" : "Drag the coaster car and tap Zoom 12× to see the curve turn straight!");
      addReadout(ctx, [
        ["Car Position x", fmt(carX, 2), "var(--d-mint-ink)"],
        ["Track Slope", fmt(slope, 2), "var(--d-amber-ink)"],
        ["Lens Zoom", `${zoom}×`, "var(--d-sky-ink)"],
        ["Feel", slope > 0.25 ? "Climbing!" : slope < -0.25 ? "Zooming Down!" : "Crest / Valley"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "1× Wide" },
          { value: "4", label: "4× Closer" },
          { value: "12", label: "12× Straight!" },
        ],
        String(zoom),
        (v) => {
          zoom = Number(v);
          ctx.sfx.whoosh();
          render();
        },
      ),
    ]);

    render();
  }

  // 1.4: Slope Steepness Slide
  function mountSlopeSteepnessSlide(ctx) {
    const svg = ctx.svg("Slide steepness with adjustable rise and run", "0 0 640 400");
    ctx.stage.append(svg);

    let run = 4.0;
    let rise = 2.4;
    let ballT = 0;
    let sliding = false;
    let rafId = 0;
    let lastTs = 0;

    const ox = 116;
    const oy = 328;
    const sc = 64;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hTop = ctx.handle(handleLayer, ox, oy - rise * sc, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "dy",
      pulse: true,
      attrs: { "aria-label": "Drag top of the slide up and down" },
      onDrag: {
        onMove: (_px, py) => {
          rise = clamp(Math.round(((oy - py) / sc) * 10) / 10, 0.4, 4.0);
          ctx.sfx.tone(240 + rise * 70, 0.05);
          render();
        },
      },
    });

    const hFoot = ctx.handle(handleLayer, ox + run * sc, oy, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "dx",
      pulse: true,
      attrs: { "aria-label": "Drag bottom of the slide left and right" },
      onDrag: {
        onMove: (px) => {
          run = clamp(Math.round(((px - ox) / sc) * 10) / 10, 1.2, 6.2);
          ctx.sfx.tone(320 - run * 20, 0.05);
          render();
        },
      },
    });

    function tick(ts) {
      if (!sliding) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const slope = rise / run;
      ballT += dt * (0.45 + slope * 0.75);
      if (ballT >= 1) {
        ballT = 1;
        sliding = false;
        ctx.sfx.win();
      }
      render();
      if (sliding) rafId = requestAnimationFrame(tick);
      else rafId = 0;
    }

    ctx.onCleanup(() => {
      sliding = false;
      if (rafId) cancelAnimationFrame(rafId);
    });

    function render() {
      layer.replaceChildren();
      const topX = ox;
      const topY = oy - rise * sc;
      const footX = ox + run * sc;
      const footY = oy;

      ctx.shape(layer, "line", { x1: 68, y1: oy, x2: 580, y2: oy, stroke: "var(--d-axis)", "stroke-width": 3.5 });
      ctx.shape(layer, "polygon", {
        points: `${topX},${topY} ${footX},${footY} ${topX},${footY}`,
        fill: "var(--d-mint-soft)",
        stroke: "var(--d-mint)",
        "stroke-width": 2.5,
      });

      // Unit step triangle (dx = 1)
      const ux1 = ox + Math.min(1, run * 0.5) * sc;
      const uy1 = topY + (rise / run) * Math.min(1, run * 0.5) * sc;
      ctx.shape(layer, "line", { x1: topX, y1: topY, x2: ux1, y2: topY, stroke: "var(--d-amber)", "stroke-width": 3.5, "stroke-dasharray": "5 3" });
      ctx.shape(layer, "line", { x1: ux1, y1: topY, x2: ux1, y2: uy1, stroke: "var(--d-red)", "stroke-width": 3.5, "stroke-dasharray": "5 3" });

      // Slide rail & rolling ball
      ctx.shape(layer, "line", { x1: topX, y1: topY, x2: footX, y2: footY, stroke: "var(--d-amber)", "stroke-width": 9, "stroke-linecap": "round" });
      const bx = lerp(topX, footX, ballT);
      const by = lerp(topY, footY, ballT) - 10;
      ctx.shape(layer, "circle", { cx: bx, cy: by, r: 12, fill: "var(--d-sky)", stroke: "var(--d-card)", "stroke-width": 2.5 });

      callout(ctx, layer, ox - 44, (topY + oy) / 2, `rise=${fmt(rise, 1)}`, { fontSize: 12, color: "var(--d-mint-ink)" });
      callout(ctx, layer, (topX + footX) / 2, oy + 26, `run=${fmt(run, 1)}`, { fontSize: 12, color: "var(--d-sky-ink)" });

      moveHandle(hTop, topX, topY);
      moveHandle(hFoot, footX, footY);

      const steepness = rise / run;
      ctx.status(
        steepness > 1.2
          ? "⚡ Super steep slide! Every sideways step drops more than 1 step down!"
          : steepness < 0.4
            ? "🐢 Gentle ramp! Tiny slope means a slow, cozy glide."
            : `Slide slope = rise / run = ${fmt(steepness, 2)}`,
      );
      addReadout(ctx, [
        ["Rise dy", fmt(rise, 1), "var(--d-mint-ink)"],
        ["Run dx", fmt(run, 1), "var(--d-sky-ink)"],
        ["Slope dy / dx", fmt(steepness, 2), "var(--d-amber-ink)"],
        ["Ride Feel", steepness > 1.2 ? "Fast Zip!" : steepness < 0.4 ? "Gentle Glide" : "Just Right"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Roll Ball Down!", () => {
        ballT = 0;
        sliding = true;
        lastTs = 0;
        ctx.sfx.whoosh();
        rafId = requestAnimationFrame(tick);
      }, { primary: true }),
      ctx.btn("Gentle (1:3)", () => { rise = 1.2; run = 3.6; ballT = 0; sliding = false; render(); }, { className: "diff-btn-mint" }),
      ctx.btn("Steep (3:1)", () => { rise = 3.6; run = 1.4; ballT = 0; sliding = false; render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 1.5: Speedometer vs Odometer
  function mountSpeedometerVsOdometer(ctx) {
    const svg = ctx.svg("Speedometer needle and odometer distance graph", "0 0 640 400");
    ctx.stage.append(svg);

    let tProbe = 2.4;
    let profile = "cruise"; // cruise | sprint | hill

    const dist = (t) => {
      if (profile === "cruise") return 1.4 * t;
      if (profile === "sprint") return 0.32 * t * t;
      return 2.5 + 1.8 * Math.sin(t * 0.9 - 1.2) + 0.55 * t;
    };
    const speed = (t) => {
      if (profile === "cruise") return 1.4;
      if (profile === "sprint") return 0.64 * t;
      return 1.8 * 0.9 * Math.cos(t * 0.9 - 1.2) + 0.55;
    };

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (t) => 56 + (t / 5) * 320;
    const toPy = (s) => 332 - clamp(s, 0, 8.5) * 30;

    const timeHandle = ctx.handle(handleLayer, toPx(tProbe), 332, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag time marker t along the road trip" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 56) / 320) * 5 * 20) / 20, 0.2, 4.8);
          if (next !== tProbe) {
            tProbe = next;
            ctx.sfx.tone(240 + Math.max(0, speed(tProbe)) * 90, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      // Left odometer chart
      ctx.shape(layer, "rect", { x: 34, y: 36, width: 362, height: 318, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(layer, "line", { x1: 56, y1: 332, x2: 376, y2: 332, stroke: "var(--d-axis)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: 56, y1: 68, x2: 56, y2: 332, stroke: "var(--d-axis)", "stroke-width": 2 });

      const pts = [];
      for (let i = 0; i <= 70; i++) {
        const tv = (i / 70) * 5;
        pts.push([toPx(tv), toPy(dist(tv))]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });

      const sVal = dist(tProbe);
      const vVal = speed(tProbe);
      const px = toPx(tProbe);
      const py = toPy(sVal);

      // Tangent segment showing instant speed = slope
      const dtSeg = 0.65;
      ctx.shape(layer, "line", {
        x1: toPx(tProbe - dtSeg),
        y1: toPy(sVal - vVal * dtSeg),
        x2: toPx(tProbe + dtSeg),
        y2: toPy(sVal + vVal * dtSeg),
        stroke: "var(--d-amber)",
        "stroke-width": 4.5,
        "stroke-linecap": "round",
      });
      ctx.shape(layer, "line", { x1: px, y1: 332, x2: px, y2: py, stroke: "var(--d-sky)", "stroke-width": 2, "stroke-dasharray": "4 4" });
      ctx.shape(layer, "circle", { cx: px, cy: py, r: 6.5, fill: "var(--d-amber)", stroke: "var(--d-card)", "stroke-width": 2 });
      callout(ctx, layer, 215, 58, "Odometer Distance s(t)", { fontSize: 13, color: "var(--d-mint-ink)" });

      // Right speedometer dial
      const dx = 514;
      const dy = 186;
      const dr = 88;
      ctx.shape(layer, "circle", { cx: dx, cy: dy, r: dr, fill: "var(--d-card)", stroke: "var(--d-line)", "stroke-width": 4 });
      ctx.shape(layer, "path", {
        d: `M ${dx - 70} ${dy + 34} A 76 76 0 1 1 ${dx + 70} ${dy + 34}`,
        fill: "none",
        stroke: "var(--d-sky-soft)",
        "stroke-width": 12,
        "stroke-linecap": "round",
      });

      const normSpeed = clamp(vVal / 3.4, 0, 1);
      const ang = lerp(-2.45, 0.72, normSpeed);
      ctx.shape(layer, "line", {
        x1: dx,
        y1: dy,
        x2: dx + Math.cos(ang) * 66,
        y2: dy + Math.sin(ang) * 66,
        stroke: "var(--d-red)",
        "stroke-width": 5,
        "stroke-linecap": "round",
      });
      ctx.shape(layer, "circle", { cx: dx, cy: dy, r: 9, fill: "var(--d-ink)" });
      callout(ctx, layer, dx, dy + 54, `${fmt(vVal, 2)} m/s`, { fontSize: 14, color: "var(--d-red-ink)" });
      callout(ctx, layer, dx, 62, "Speedometer ds/dt", { fontSize: 13, color: "var(--d-amber-ink)" });

      // Little car on bottom track
      const carPx = 428 + clamp(sVal / 8.5, 0, 1) * 168;
      ctx.shape(layer, "line", { x1: 422, y1: 332, x2: 604, y2: 332, stroke: "var(--d-axis)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: carPx, y: 322, "text-anchor": "middle", "font-size": 24 }, "🚗");

      moveHandle(timeHandle, px, 332);

      ctx.status(`At t = ${fmt(tProbe, 1)} s, odometer reads ${fmt(sVal, 2)} m while speedometer needle shows slope ${fmt(vVal, 2)} m/s!`);
      addReadout(ctx, [
        ["Time t", `${fmt(tProbe, 2)} s`, "var(--d-sky-ink)"],
        ["Odometer s(t)", `${fmt(sVal, 2)} m`, "var(--d-mint-ink)"],
        ["Speedometer ds/dt", `${fmt(vVal, 2)} m/s`, "var(--d-red-ink)"],
        ["Trip Mode", profile === "cruise" ? "Steady Cruise" : profile === "sprint" ? "Speeding Up" : "Hill & Coast"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "cruise", label: "Steady" },
          { value: "sprint", label: "Gas Pedal" },
          { value: "hill", label: "Coast Wave" },
        ],
        profile,
        (v) => {
          profile = v;
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  // 1.6: Filling Pitcher Rates (zero banned bucket emoji!)
  function mountFillingBucketRates(ctx) {
    const svg = ctx.svg("Water pitcher filling rate dh/dt", "0 0 640 400");
    ctx.stage.append(svg);

    let flow = 2.4; // liters/sec
    let width = 1.6; // cross-section area
    let time = 1.8; // sec

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hFlow = ctx.handle(handleLayer, 100 + (flow / 4) * 140, 82, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "💧",
      pulse: true,
      attrs: { "aria-label": "Drag water tap flow rate" },
      onDrag: {
        onMove: (px) => {
          flow = clamp(Math.round(((px - 100) / 140) * 4 * 10) / 10, 0.4, 4.0);
          ctx.sfx.tone(240 + flow * 90, 0.05);
          render();
        },
      },
    });

    const hWidth = ctx.handle(handleLayer, 320 + width * 52, 332, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "W",
      pulse: true,
      attrs: { "aria-label": "Drag pitcher width W" },
      onDrag: {
        onMove: (px) => {
          width = clamp(Math.round(((px - 320) / 52) * 10) / 10, 0.9, 2.8);
          ctx.sfx.tone(360 - width * 60, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const dhdt = flow / width;
      const maxH = 210;
      const fillH = clamp(dhdt * time * 26, 8, maxH);
      const halfW = width * 52;
      const jx = 320 - halfW;
      const jw = halfW * 2;
      const jyBottom = 332;
      const jyTop = jyBottom - maxH;

      // Tap pipe & stream
      ctx.shape(layer, "rect", { x: 80, y: 66, width: 250, height: 32, rx: 12, fill: "var(--d-panel)", stroke: "var(--d-line)" });
      ctx.shape(layer, "rect", { x: 312, y: 82, width: 16, height: 34, rx: 6, fill: "var(--d-axis)" });
      ctx.shape(layer, "line", { x1: 320, y1: 116, x2: 320, y2: jyBottom - fillH, stroke: "var(--d-sky)", "stroke-width": clamp(flow * 3.2, 2, 14), "stroke-linecap": "round" });

      // Water inside pitcher
      ctx.shape(layer, "rect", {
        x: jx + 3,
        y: jyBottom - fillH,
        width: jw - 6,
        height: fillH,
        rx: 6,
        fill: "var(--d-sky-soft)",
        stroke: "var(--d-sky)",
        "stroke-width": 2,
      });
      // Next 1-second strip dh
      const dhPx = clamp(dhdt * 26, 6, maxH - fillH);
      if (jyBottom - fillH - dhPx > jyTop + 2) {
        ctx.shape(layer, "rect", {
          x: jx + 5,
          y: jyBottom - fillH - dhPx,
          width: jw - 10,
          height: dhPx,
          fill: "var(--d-amber-soft)",
          stroke: "var(--d-amber)",
          "stroke-width": 2,
          "stroke-dasharray": "4 3",
        });
      }

      // Pitcher walls
      ctx.shape(layer, "path", {
        d: `M ${jx} ${jyTop} L ${jx} ${jyBottom} L ${jx + jw} ${jyBottom} L ${jx + jw} ${jyTop}`,
        fill: "none",
        stroke: "var(--d-axis)",
        "stroke-width": 4.5,
        "stroke-linejoin": "round",
      });

      callout(ctx, layer, 168, 44, `Flow dV/dt = ${fmt(flow, 1)} L/s`, { fontSize: 12.5, color: "var(--d-sky-ink)" });
      callout(ctx, layer, 514, 194, `Rise dh/dt = ${fmt(dhdt, 2)}`, { fontSize: 13, color: "var(--d-amber-ink)" });

      moveHandle(hFlow, 100 + (flow / 4) * 140, 82);
      moveHandle(hWidth, 320 + width * 52, 332);

      ctx.status(`Narrow pitcher + strong tap = fast rise (${fmt(dhdt, 2)}/s)! Wide pitcher rises gently.`);
      addReadout(ctx, [
        ["Tap Flow dV/dt", `${fmt(flow, 1)} L/s`, "var(--d-sky-ink)"],
        ["Pitcher Width A", fmt(width, 1), "var(--d-mint-ink)"],
        ["Rise Rate dh/dt", `${fmt(dhdt, 2)} u/s`, "var(--d-amber-ink)"],
        ["Water Height h", fmt(fillH / 26, 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Narrow Glass", () => { width = 1.0; ctx.sfx.pop(); render(); }, { className: "diff-btn-amber" }),
      ctx.btn("Wide Bowl", () => { width = 2.6; ctx.sfx.pop(); render(); }, { className: "diff-btn-mint" }),
      ctx.btn("+0.5s Pour", () => { time = time > 3.2 ? 0.8 : time + 0.5; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 1.7: Growing Square Ribbon
  function mountGrowingSquareRibbon(ctx) {
    const svg = ctx.svg("Growing square garden with border ribbons", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 4.0;
    let dx = 1.0;

    const ox = 166;
    const oy = 338;
    const sc = 42;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hBase = ctx.handle(handleLayer, ox + x * sc, oy - x * sc, {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "x",
      attrs: { "aria-label": "Drag main square corner x" },
      onDrag: {
        onMove: (px, py) => {
          const cand = clamp(Math.round(Math.max((px - ox) / sc, (oy - py) / sc) * 10) / 10, 1.5, 5.0);
          if (cand !== x) {
            x = cand;
            ctx.sfx.tone(240 + x * 45, 0.05);
            render();
          }
        },
      },
    });

    const hRim = ctx.handle(handleLayer, ox + (x + dx) * sc, oy - (x + dx) * sc, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "+dx",
      pulse: true,
      attrs: { "aria-label": "Drag outer ribbon width dx" },
      onDrag: {
        onMove: (px, py) => {
          const cand = clamp(Math.round((Math.max((px - ox) / sc, (oy - py) / sc) - x) * 20) / 20, 0.1, 1.6);
          if (cand !== dx) {
            dx = cand;
            ctx.sfx.tone(360 + dx * 90, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const sPx = x * sc;
      const dPx = dx * sc;

      // Main square x^2
      ctx.shape(layer, "rect", { x: ox, y: oy - sPx, width: sPx, height: sPx, fill: "var(--d-mint-soft)", stroke: "var(--d-mint)", "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: ox + sPx / 2, y: oy - sPx / 2 + 6, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--d-mint-ink)" }, `x² = ${fmt(x * x, 1)}`);

      // Right ribbon x*dx
      ctx.shape(layer, "rect", { x: ox + sPx, y: oy - sPx, width: dPx, height: sPx, fill: "var(--d-sky-soft)", stroke: "var(--d-sky)", "stroke-width": 2 });
      if (dPx > 22) {
        ctx.shape(layer, "text", { x: ox + sPx + dPx / 2, y: oy - sPx / 2 + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--d-sky-ink)" }, "x·dx");
      }

      // Top ribbon x*dx
      ctx.shape(layer, "rect", { x: ox, y: oy - sPx - dPx, width: sPx, height: dPx, fill: "var(--d-amber-soft)", stroke: "var(--d-amber)", "stroke-width": 2 });
      if (dPx > 18) {
        ctx.shape(layer, "text", { x: ox + sPx / 2, y: oy - sPx - dPx / 2 + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--d-amber-ink)" }, "x·dx");
      }

      // Tiny corner dx^2
      ctx.shape(layer, "rect", { x: ox + sPx, y: oy - sPx - dPx, width: dPx, height: dPx, fill: "var(--d-red-soft)", stroke: "var(--d-red)", "stroke-width": 2.2 });

      callout(ctx, layer, ox + sPx / 2, oy + 24, `x = ${fmt(x, 1)}`, { fontSize: 12.5, color: "var(--d-mint-ink)" });
      callout(ctx, layer, ox + sPx + Math.max(24, dPx / 2), oy + 24, `+${fmt(dx, 2)}`, { fontSize: 12, color: "var(--d-amber-ink)" });

      moveHandle(hBase, ox + sPx, oy - sPx);
      moveHandle(hRim, ox + sPx + dPx, oy - sPx - dPx);

      const twoXdx = 2 * x * dx;
      const corner = dx * dx;
      ctx.status(`Two long ribbons add ${fmt(twoXdx, 2)}, while the tiny red corner adds only ${fmt(corner, 3)}!`);
      addReadout(ctx, [
        ["Square x²", fmt(x * x, 2), "var(--d-mint-ink)"],
        ["2 Ribbons (2x·dx)", fmt(twoXdx, 2), "var(--d-sky-ink)"],
        ["Tiny Corner (dx)²", fmt(corner, 3), "var(--d-red-ink)"],
        ["Total Δ(x²)", fmt(twoXdx + corner, 3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Thin Ribbon (0.2)", () => { dx = 0.2; ctx.sfx.chime(); render(); }, { className: "diff-btn-mint" }),
      ctx.btn("Wide Ribbon (1.1)", () => { dx = 1.1; ctx.sfx.pop(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 1.8: Lamp Shadow Stretch
  function mountShadowStretchRates(ctx) {
    const svg = ctx.svg("Streetlamp shadow stretch rate", "0 0 640 400");
    ctx.stage.append(svg);

    const H = 6.0; // lamp height
    const h = 2.0; // kid height
    let x = 3.2; // kid distance from lamp
    const vWalk = 1.5;

    const ox = 92;
    const oy = 326;
    const scX = 46;
    const scY = 42;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const walkerHandle = ctx.handle(handleLayer, ox + x * scX, oy - h * scY, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "🚶",
      pulse: true,
      attrs: { "aria-label": "Drag walker away from streetlamp" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - ox) / scX) * 10) / 10, 1.2, 6.2);
          if (next !== x) {
            x = next;
            ctx.sfx.tone(260 + x * 35, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      // Similar triangles: S / H = (S - x) / h  =>  S = x * H / (H - h)
      const tipX = (x * H) / (H - h); // 1.5 * x
      const shadowLen = tipX - x;
      const dSdt = (H / (H - h)) * vWalk; // 1.5 * vWalk

      ctx.shape(layer, "line", { x1: 52, y1: oy, x2: 598, y2: oy, stroke: "var(--d-axis)", "stroke-width": 3.5 });

      // Lamp post
      const lampTopY = oy - H * scY;
      ctx.shape(layer, "line", { x1: ox, y1: oy, x2: ox, y2: lampTopY, stroke: "var(--d-axis)", "stroke-width": 7, "stroke-linecap": "round" });
      ctx.shape(layer, "circle", { cx: ox, cy: lampTopY, r: 15, fill: "var(--d-amber-soft)", stroke: "var(--d-amber)", "stroke-width": 3 });

      const wx = ox + x * scX;
      const headY = oy - h * scY;
      const tx = Math.min(590, ox + tipX * scX);

      // Light ray cone
      ctx.shape(layer, "polygon", {
        points: `${ox},${lampTopY} ${tx},${oy} ${ox},${oy}`,
        fill: "var(--d-amber-soft)",
        opacity: 0.35,
      });
      ctx.shape(layer, "line", { x1: ox, y1: lampTopY, x2: tx, y2: oy, stroke: "var(--d-amber)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });

      // Shadow strip on ground
      ctx.shape(layer, "line", { x1: wx, y1: oy, x2: tx, y2: oy, stroke: "var(--d-ink)", "stroke-width": 9, "stroke-linecap": "round", opacity: 0.8 });

      // Kid figure
      ctx.shape(layer, "line", { x1: wx, y1: oy, x2: wx, y2: headY, stroke: "var(--d-mint)", "stroke-width": 7, "stroke-linecap": "round" });

      callout(ctx, layer, (wx + tx) / 2, oy + 26, `Shadow = ${fmt(shadowLen, 2)} m`, { fontSize: 12, color: "var(--d-ink)" });
      callout(ctx, layer, 494, 72, `Tip speed = 1.5 × walk`, { fontSize: 13, color: "var(--d-amber-ink)" });

      moveHandle(walkerHandle, wx, headY);

      ctx.status(`Every 1 m step forward stretches the shadow tip ${fmt(H / (H - h), 2)} m ahead!`);
      addReadout(ctx, [
        ["Walker Distance x", `${fmt(x, 1)} m`, "var(--d-mint-ink)"],
        ["Shadow Length s", `${fmt(shadowLen, 2)} m`, "var(--d-sky-ink)"],
        ["Walk Speed dx/dt", `${fmt(vWalk, 1)} m/s`],
        ["Shadow Tip Speed", `${fmt(dSdt, 2)} m/s`, "var(--d-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Step Close (x=2)", () => { x = 2.0; ctx.sfx.pop(); render(); }, { className: "diff-btn-mint" }),
      ctx.btn("Step Far (x=5)", () => { x = 5.0; ctx.sfx.chime(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 1.9: Staircase vs Smooth Hill
  function mountStaircaseSmoothness(ctx) {
    const svg = ctx.svg("Smooth arch versus sharp staircase corner", "0 0 640 400");
    ctx.stage.append(svg);

    let shapeMode = "smooth"; // smooth | corner | stairs
    let zoom = 1;
    let probe = 0;

    const evalShape = (u) => {
      if (shapeMode === "smooth") return 1.2 - 0.55 * u * u;
      if (shapeMode === "corner") return 1.2 - 0.85 * Math.abs(u);
      return 0.4 + Math.floor((u + 2.2) * 2) * 0.35;
    };

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hProbe = ctx.handle(handleLayer, 320, 344, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "🔍",
      pulse: true,
      attrs: { "aria-label": "Slide magnifier along the path" },
      onDrag: {
        onMove: (px) => {
          probe = clamp(Math.round(((px - 320) / 140) * 1.4 * 20) / 20, -1.2, 1.2);
          ctx.sfx.tone(280 + probe * 60, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const cx = 320;
      const cy = 186;
      const r = 132;

      ctx.shape(layer, "circle", { cx, cy, r: r + 8, fill: "var(--d-card)", stroke: shapeMode === "smooth" ? "var(--d-mint)" : "var(--d-red)", "stroke-width": 4 });

      const span = 1.6 / zoom;
      const sc = r / span;
      const y0 = evalShape(probe);
      const pts = [];
      for (let i = 0; i <= 120; i++) {
        const u = -span + (i / 120) * 2 * span;
        const px = cx + u * sc;
        const py = cy - (evalShape(probe + u) - y0) * sc;
        if (Math.hypot(px - cx, py - cy) <= r - 3) pts.push([px, py]);
      }
      if (pts.length > 1) {
        ctx.shape(layer, "path", {
          d: pathFromPoints(pts),
          fill: "none",
          stroke: shapeMode === "smooth" ? "var(--d-mint)" : "var(--d-amber)",
          "stroke-width": 4.5,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        });
      }
      ctx.shape(layer, "circle", { cx, cy, r: 6.5, fill: "var(--d-sky)", stroke: "var(--d-card)", "stroke-width": 2 });

      ctx.shape(layer, "line", { x1: 140, y1: 344, x2: 500, y2: 344, stroke: "var(--d-line)", "stroke-width": 4, "stroke-linecap": "round" });
      moveHandle(hProbe, 320 + (probe / 1.4) * 140, 344);

      const atCorner = shapeMode === "corner" && Math.abs(probe) < 0.15;
      const atStep = shapeMode === "stairs";
      ctx.status(
        shapeMode === "smooth"
          ? `✨ Smooth hill at ${zoom}× zoom: zooming in turns every point into a flat line!`
          : atCorner
            ? `🔺 Sharp V-peak! Even at ${zoom}× zoom, the corner stays pointy — no single tangent line!`
            : atStep
              ? "📶 Staircase jumps stay broken into steps — corners and jumps are not smooth!"
              : "Slide 🔍 onto x = 0 to test the sharp corner!",
        shapeMode === "smooth" ? "good" : "warn",
      );

      addReadout(ctx, [
        ["Path Type", shapeMode === "smooth" ? "Smooth Arch" : shapeMode === "corner" ? "Sharp Peak |x|" : "Stair Steps"],
        ["Lens Zoom", `${zoom}×`, "var(--d-sky-ink)"],
        ["Probe x", fmt(probe, 2)],
        ["Differentiable?", shapeMode === "smooth" ? "Yes — Straightens!" : atCorner || atStep ? "No — Corner / Jump!" : "Flat Side", shapeMode === "smooth" ? "var(--d-mint-ink)" : "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "smooth", label: "Smooth Hill" },
          { value: "corner", label: "Sharp Peak" },
          { value: "stairs", label: "Staircase" },
        ],
        shapeMode,
        (v) => {
          shapeMode = v;
          if (v === "corner") probe = 0;
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "1×" },
          { value: "4", label: "4×" },
          { value: "16", label: "16× Zoom!" },
        ],
        String(zoom),
        (v) => {
          zoom = Number(v);
          ctx.sfx.whoosh();
          render();
        },
      ),
    ]);

    render();
  }

  const unit1Chapters = [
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
        summary: "A curve bends, but over a tiny horizontal step dx the straight tangent line dy = 2x dx predicts the height Δy within an error of just (dx)².",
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
        summary: "Local linearity is the heart of differential calculus: smooth curves have no sharp corners, so zooming in far enough always reveals a straight line.",
        formula: "f(x₀ + dx) ≈ f(x₀) + f'(x₀) dx",
        note: "Slide x₀ to inspect peaks, valleys, and steep slopes at 16× magnification.",
      },
      mount: (ctx) => mountZoomStraightener(wrapCtx(ctx)),
    },
    {
      id: "roller-coaster-zoom",
      tier: "3-6",
      icon: "🎢",
      title: "Roller Coaster Straightener",
      prompt: "Drag the coaster car along the loops and zoom 12× — watch curves look straight under the wheels!",
      speech: {
        en: "Slide the roller coaster car along the loops and zoom in until the curved rail looks straight!",
        fr: "Fais glisser le wagon sur les boucles et zoome jusqu'à ce que le rail paraisse tout droit !",
        zh: "沿过山车轨道拖动小车并放大镜头，你会发现弯道在脚下变成了直线！",
        yue: "沿住過山車路軌拖動架車再放大鏡頭，彎路喺輪底都會變成直線！",
      },
      biggerIdea: {
        summary: "Even the twistiest roller coaster feels like a straight plank over one tiny wheel-width! That tiny straight piece is the curve's tangent differential.",
        formula: "Δy ≈ slope · Δx   (for tiny Δx)",
        note: "Notice how the yellow tangent bar spins steeper on drops and flattens out at the top of each hill.",
      },
      mount: (ctx) => mountRollerCoasterZoom(wrapCtx(ctx)),
    },
    {
      id: "slope-steepness-slide",
      tier: "3-6",
      icon: "⛰️",
      title: "Slope Steepness Slide",
      prompt: "Drag the top dy and foot dx of the slide — then roll the ball to feel rise over run!",
      speech: {
        en: "Stretch the height and length of the slide and roll the ball to feel how steepness changes speed!",
        fr: "Ajuste la hauteur et la longueur du toboggan et fais rouler la bille pour sentir la pente !",
        zh: "调整滑梯的高度和底边长度，让小球滚下来感受坡度有多陡！",
        yue: "較好滑梯嘅高度同底邊長度，碌個波落嚟感受下斜度！",
      },
      biggerIdea: {
        summary: "Steepness compares how far down you drop (dy) for every step sideways (dx). Bigger rise over smaller run makes a thrilling steep slope!",
        formula: "slope = dy / dx = rise / run",
        note: "When rise equals run, the slope is 1 (a 45° ramp).",
      },
      mount: (ctx) => mountSlopeSteepnessSlide(wrapCtx(ctx)),
    },
    {
      id: "speedometer-vs-odometer",
      tier: "3-6",
      icon: "🚗",
      title: "Speedometer vs Odometer",
      prompt: "Drag time t along the trip — see the odometer curve slope match the live speedometer needle!",
      speech: {
        en: "Slide along the car trip and watch how the steepness of the distance graph turns the speedometer needle!",
        fr: "Glisse le long du trajet et regarde la pente de la distance faire tourner l'aiguille de vitesse !",
        zh: "沿着行车时间轴拖动滑块，看看路程曲线的坡度如何带动速度表指针！",
        yue: "沿住時間軸拖動滑塊，睇下路程曲線嘅斜度點樣帶動車速錶針！",
      },
      biggerIdea: {
        summary: "The odometer counts total meters traveled s(t), while the speedometer reads how steep that distance climbs right now: v(t) = ds/dt.",
        formula: "v(t) = ds / dt   |   Δs ≈ v(t) Δt",
        note: "Switch to Gas Pedal to watch both distance and speed climb together!",
      },
      mount: (ctx) => mountSpeedometerVsOdometer(wrapCtx(ctx)),
    },
    {
      id: "filling-bucket-rates",
      tier: "3-6",
      icon: "💧",
      title: "Filling Pitcher Rates",
      prompt: "Drag tap flow 💧 and pitcher width W — see why narrow glasses fill faster than wide bowls!",
      speech: {
        en: "Turn the water tap higher or squeeze the pitcher narrower to watch the water level climb faster!",
        fr: "Ouvre le robinet plus fort ou rétrécis le pichet pour voir le niveau monter plus vite !",
        zh: "把水龙头开大或把水壶变窄，看看水面上升的速度怎样立刻变快！",
        yue: "開大啲水喉或者將個水壺變窄，睇下水位升得有幾快！",
      },
      biggerIdea: {
        summary: "Adding water at flow rate dV/dt spreads across cross-section width A, so the height rate equals flow divided by width: dh/dt = (dV/dt) / A.",
        formula: "dh/dt = (dV/dt) / Area",
        note: "This is your very first related-rates law in fluid geometry!",
      },
      mount: (ctx) => mountFillingBucketRates(wrapCtx(ctx)),
    },
    {
      id: "growing-square-ribbon",
      tier: "3-6",
      icon: "🌱",
      title: "Growing Square Ribbon",
      prompt: "Drag square side x and outer ribbon +dx — spot the two long ribbons plus tiny corner!",
      speech: {
        en: "Grow a square garden by a thin border ribbon and spot the two long edges and tiny corner!",
        fr: "Agrandis un jardin carré d'un mince ruban et repère les deux bordures et le tout petit coin !",
        zh: "给正方形花坛包上一圈薄薄的新边，看看多出的面积来自两条长边和一个小角！",
        yue: "幫正方形花壇加一條幼邊，睇下多出嚟嘅面積來自兩條長邊同一個小角！",
      },
      biggerIdea: {
        summary: "Expanding a square of side x by dx adds two side ribbons of size x·dx and one tiny corner square dx² that almost disappears when dx is small.",
        formula: "Δ(x²) = 2x dx + (dx)²",
        note: "Ignoring the tiny corner (dx)² leaves the clean differential d(x²) = 2x dx!",
      },
      mount: (ctx) => mountGrowingSquareRibbon(wrapCtx(ctx)),
    },
    {
      id: "shadow-stretch-rates",
      tier: "3-6",
      icon: "🔦",
      title: "Lamp Shadow Stretch",
      prompt: "Drag the walker away from the streetlamp — watch the shadow tip outrun their feet!",
      speech: {
        en: "Walk away from the warm streetlamp and watch your shadow tip zoom ahead even faster than you!",
        fr: "Éloigne-toi du lampadaire et regarde le bout de ton ombre filer plus vite que tes pas !",
        zh: "离开路灯往前走，看看地上的影子尖端如何比你的脚步跑得还要快！",
        yue: "行離街燈遠啲，睇下地上嘅影尖點樣跑得比你隻腳仲快！",
      },
      biggerIdea: {
        summary: "Because light rays form similar triangles from the lamp top, moving the walker by dx moves the shadow tip by (H / (H − h)) dx — always faster than walking!",
        formula: "dS/dt = [H / (H − h)] · dx/dt",
        note: "Here H = 6 m and h = 2 m, so the shadow tip always moves 1.5× faster than the walker.",
      },
      mount: (ctx) => mountShadowStretchRates(wrapCtx(ctx)),
    },
    {
      id: "staircase-smoothness",
      tier: "3-6",
      icon: "⛰️",
      title: "Staircase vs Smooth Hill",
      prompt: "Zoom 16× onto Smooth Hill, Sharp Peak |x|, and Staircase — spot which shape turns straight!",
      speech: {
        en: "Zoom in on a smooth hill, a sharp peak, and a staircase to discover which ones flatten into a line!",
        fr: "Zoome sur une colline douce, un pic pointu et un escalier pour voir lesquels deviennent droits !",
        zh: "分别放大光滑山坡、尖角和台阶，看看哪一种形状放大后才会变成直线！",
        yue: "分別放大平滑山坡、尖角同樓梯，睇下邊一種放大之後會變成直線！",
      },
      biggerIdea: {
        summary: "Differentiable curves flatten into a single straight tangent line under strong magnification. Sharp corners stay V-shaped, and steps jump!",
        formula: "Smooth: f' exists everywhere  |  Corner: left slope ≠ right slope",
        note: "Slide the magnifying glass onto x = 0 on the Sharp Peak to see the V stay bent at 16×!",
      },
      mount: (ctx) => mountStaircaseSmoothness(wrapCtx(ctx)),
    },
  ];

  window.BabyDiffUnit1Chapters = unit1Chapters;

  const units = [
    {
      id: "u1-tiny-steps-intuition",
      level: "3-6",
      course: "Tiny Steps & Local Straightness",
      title: "Unit 1 · Tiny Steps & Straightening Curves",
      shortTitle: "Unit 1 · Tiny Steps",
      icon: "🐾",
      script: "units/u1-tiny-steps-intuition.js",
      chapters: unit1Chapters.map((c) => ({
        id: c.id,
        tier: c.tier,
        title: c.title,
        icon: c.icon,
        prompt: c.prompt,
        formula: c.biggerIdea.formula,
      })),
    },
    {
      id: "u2-linear-approximation",
      level: "7-12",
      course: "Linear Approximation & Differential Rules",
      title: "Unit 2 · Secants, Strips & Chain Gears",
      shortTitle: "Unit 2 · Linearize",
      icon: "📈",
      script: "units/u2-linear-approximation.js",
      chapters: [
        { id: "selectable-curves", tier: "7-12", title: "Selectable Curves Lab", icon: "📈", prompt: "Compare tangent guesses dy vs true jumps Δy across x², sin x, eˣ, and √x!", formula: "dy = f'(x₀) dx" },
        { id: "error-propagation-box", tier: "7-12", title: "Error Propagation Box", icon: "📦", prompt: "Drag tolerances dx and dy — watch dA = y dx + x dy and the tiny corner (dx)(dy)!", formula: "d(xy) = y dx + x dy" },
        { id: "average-vs-instant-zoom", tier: "7-12", title: "Average vs Instant Zoom", icon: "⏱️", prompt: "Shrink the trip window [t₀, t₀+Δt] to watch average speed lock onto instant speed!", formula: "Δs/Δt → ds/dt as Δt → 0" },
        { id: "secant-to-tangent-pinch", tier: "7-12", title: "Secant-to-Tangent Pinch", icon: "🤏", prompt: "Pinch point Q toward P along the curve and watch the secant chord rotate into the tangent!", formula: "m_sec = [f(x+h)−f(x)]/h → f'(x)" },
        { id: "linear-approx-error-gap", tier: "7-12", title: "Linear Approximation Error Gap", icon: "📏", prompt: "Halve dx repeatedly and watch the quadratic remainder Δy − dy shrink four times faster!", formula: "|Δy − dy| ≈ ½|f''(x)| dx²" },
        { id: "differential-area-squares", tier: "7-12", title: "Differential Shells: x² & x³", icon: "🧊", prompt: "Compare 2D square ribbon d(x²)=2x dx with 3D cube peel d(x³)=3x² dx!", formula: "d(x²) = 2x dx,  d(x³) = 3x² dx" },
        { id: "related-rates-balloon", tier: "7-12", title: "Expanding Balloon Rates", icon: "🎈", prompt: "Pump air dV/dt into a balloon — see radius rate dr/dt slow down as surface area 4πr² grows!", formula: "dV/dt = 4πr² · dr/dt" },
        { id: "chain-rule-gear-train", tier: "7-12", title: "Chain Rule Gear Train", icon: "⚙️", prompt: "Spin input step dx through two linked gears — watch differential rates multiply: dy = (dy/du)(du/dx) dx!", formula: "dy = g'(u) f'(x) dx" },
        { id: "quotient-balance-beam", tier: "7-12", title: "Quotient Rule Ratio Balance", icon: "⚖️", prompt: "Nudge numerator u and denominator v — see why d(u/v) = (v du − u dv)/v² flips sign on dv!", formula: "d(u/v) = (v du − u dv) / v²" },
      ],
    },
    {
      id: "u3-one-variable-differentials",
      level: "hs",
      course: "Single-Variable Differentials & Geometry",
      title: "Unit 3 · Differentials, Error & Curvature",
      shortTitle: "Unit 3 · Curves",
      icon: "🎯",
      script: "units/u3-one-variable-differentials.js",
      chapters: [
        { id: "newton-raphson", tier: "hs", title: "Newton-Raphson Root Hopper", icon: "🎯", prompt: "Drag x₀ and tap Step Tangent — ride linearizations straight onto the root!", formula: "xₙ₊₁ = xₙ − f(xₙ)/f'(xₙ)" },
        { id: "related-rates-ladder", tier: "hs", title: "Related Rates Ladder Slider", icon: "📐", prompt: "Slide the ladder foot away from the wall — watch dy/dt speed up as height drops!", formula: "dy/dt = −(x/y) dx/dt" },
        { id: "dy-error-bars", tier: "hs", title: "Differential Error Bars", icon: "📊", prompt: "Drag measurement uncertainty ±dx and watch the output band ±|f'(x)|dx scale with steepness!", formula: "|Δy| ≈ |f'(x)| |dx|" },
        { id: "implicit-circle-tangents", tier: "hs", title: "Implicit Circle & Hyperbola Tangents", icon: "⭕", prompt: "Glide around x² ± y² = r² — see tangent slope −x/y or +x/y follow implicit differentiation!", formula: "2x dx ± 2y dy = 0" },
        { id: "log-differential-relative", tier: "hs", title: "Logarithmic Differential d(ln x)", icon: "🔬", prompt: "Drag x and dx to see why d(ln x) = dx/x turns absolute steps into percent relative change!", formula: "d(ln x) = dx / x" },
        { id: "sensitivity-relative-error", tier: "hs", title: "Power-Law Sensitivity df/f", icon: "🎚️", prompt: "Compare r, r², and r³ — a 2% radius error causes a 6% volume error via df/f = n dr/r!", formula: "df/f = n (dx/x)" },
        { id: "parametric-velocity-vectors", tier: "hs", title: "Parametric Velocity Vectors", icon: "🚀", prompt: "Slide parameter t along a Lissajous loop or cycloid to inspect velocity vector dr/dt = (x', y')!", formula: "dr = (x'(t), y'(t)) dt" },
        { id: "curvature-osculating-circle", tier: "hs", title: "Curvature & Osculating Circle", icon: "🎡", prompt: "Slide along a parabola or sine crest and fit the kissing osculating circle of radius R = 1/κ!", formula: "κ = |f''| / (1 + f'²)^{3/2}" },
      ],
    },
    {
      id: "u4-multivariable-differentials",
      level: "ug",
      course: "Multivariable Differentials & 1-Forms",
      title: "Unit 4 · Tangent Planes, Jacobians & 1-Forms",
      shortTitle: "Unit 4 · Total Diff",
      icon: "🏔️",
      script: "units/u4-multivariable-differentials.js",
      chapters: [
        { id: "taylor-polynomial", tier: "ug", title: "Taylor Polynomial Builder", icon: "🌀", prompt: "Add polynomial terms n = 0..8 and drag x to inspect the live remainder gap!", formula: "Pₙ(x) = Σ f⁽ᵏ⁾(0) xᵏ / k!" },
        { id: "tangent-plane", tier: "ug", title: "Total Differential & Tangent Plane", icon: "🏔️", prompt: "Glide point P across a 3D surface — tilt the golden tangent patch with ∂z/∂x and ∂z/∂y!", formula: "dz = fₓ dx + fᵧ dy" },
        { id: "directional-derivative", tier: "ug", title: "Directional Derivative Compass", icon: "🧭", prompt: "Rotate unit vector u around P — find steepest ascent along ∇f and zero slope along contours!", formula: "D_u f = ∇f · u = |∇f| cos θ" },
        { id: "jacobian-warp", tier: "ug", title: "2×2 Jacobian Grid Warper", icon: "🕸️", prompt: "Drag (r, θ) in the box — watch the local parallelogram scale by det J = r!", formula: "dx dy = |det J| dr dθ" },
        { id: "implicit-level-tangent", tier: "ug", title: "Implicit Function & Tangent", icon: "⭕", prompt: "Drag P along F(x,y) = c — see ∇F stay perpendicular to every implicit tangent!", formula: "dy/dx = −Fₓ / Fᵧ  (Fᵧ ≠ 0)" },
        { id: "differential-1-forms", tier: "ug", title: "Differential 1-Forms ω = P dx + Q dy", icon: "📏", prompt: "Drag vector v through a stack of covector contour blades and count how many planes ω(v) pierces!", formula: "ω(v) = P vₓ + Q vᵧ" },
        { id: "exact-vs-inexact-forms", tier: "ug", title: "Exact vs Inexact Work Forms", icon: "🔄", prompt: "Drag a loop waypoint in a conservative vs swirling field — watch loop work ∮ ω stay 0 or grow!", formula: "Exact: ω = df ⇒ ∮ ω = 0" },
        { id: "pullback-cotangent-lines", tier: "ug", title: "Pullback f*ω & Cotangent Dual", icon: "🔀", prompt: "Warp the map f(u,v) and pull back 1-form ω onto parameter space via chain rule Jᵀ!", formula: "(f*ω)(v) = ω(Df(v))" },
      ],
    },
    {
      id: "u5-exterior-autodiff-analysis",
      level: "ms",
      course: "Exterior Calculus, Operators & Autodiff",
      title: "Unit 5 · Exterior d, Lie Drag & Autodiff",
      shortTitle: "Unit 5 · Exterior",
      icon: "💎",
      script: "units/u5-exterior-autodiff-analysis.js",
      chapters: [
        { id: "differential-forms", tier: "ms", title: "Differential Forms dx ∧ dy", icon: "💎", prompt: "Drag vectors u and v — watch oriented area (dx ∧ dy)(u,v) flip sign when u crosses v!", formula: "(dx ∧ dy)(u,v) = u₁v₂ − u₂v₁" },
        { id: "exterior-derivative-d2", tier: "ms", title: "Exterior Derivative dω & d² = 0", icon: "🌀", prompt: "Probe curl density dω = (∂Q/∂x − ∂P/∂y) dx∧dy and test why d(df) always vanishes!", formula: "d(df) = (fₓᵧ − fᵧₓ) dx∧dy = 0" },
        { id: "poincare-lemma-loops", tier: "ms", title: "Poincaré Lemma & Punctured Holes", icon: "🕳️", prompt: "Drag loop around or away from the origin singularity of dθ = (−y dx + x dy)/(x²+y²)!", formula: "Closed on star domain ⇒ Exact" },
        { id: "frechet-vs-gateaux", tier: "ms", title: "Fréchet vs Gateaux Derivatives", icon: "🦋", prompt: "Test directional slices vs curved paths y = x² to catch functions Gateaux-smooth but not Fréchet!", formula: "‖f(x+h)−f(x)−Lh‖ / ‖h‖ → 0" },
        { id: "lie-derivative-flow", tier: "ms", title: "Lie Derivative ℒ_X Y Flow Drag", icon: "🌊", prompt: "Drag time t along flow X and compare pushed-forward Y with local field Y to see [X, Y]!", formula: "ℒ_X Y = [X, Y] = (Φ₋ₜ)*Y − Y" },
        { id: "forward-dual-numbers", tier: "ms", title: "Forward-Mode Dual Numbers (ε²=0)", icon: "⚡", prompt: "Drop x + 1ε into an arithmetic tree and watch exact f(x) and f'(x) emerge in one pass!", formula: "(a + bε)(c + dε) = ac + (ad+bc)ε" },
        { id: "reverse-autodiff-adjoint", tier: "ms", title: "Reverse-Mode Autodiff Adjoints", icon: "🔙", prompt: "Toggle forward vs reverse sweep on a 3-input DAG — see one backward pass give all ∂L/∂xᵢ!", formula: "x̄ᵢ = Σⱼ (∂vⱼ/∂xᵢ) v̄ⱼ" },
        { id: "subdifferential-clarke", tier: "ms", title: "Subdifferential Corners & Clarke", icon: "📐", prompt: "Slide across the kink of |x| or Huber corner — watch the subgradient interval [−1, 1] fan out!", formula: "∂|0| = [−1, 1]" },
      ],
    },
    {
      id: "u6-geometry-stochastic-differentials",
      level: "phd",
      course: "Manifolds, Variational & Stochastic Differentials",
      title: "Unit 6 · Covariant, Symplectic & Itô Calculus",
      shortTitle: "Unit 6 · Manifolds",
      icon: "🌊",
      script: "units/u6-geometry-stochastic-differentials.js",
      chapters: [
        { id: "stokes-cancellation", tier: "phd", title: "Stokes' Boundary Cancellation", icon: "🌊", prompt: "Tap tiles to carve holes — watch interior curl edges cancel leaving only the outer loop!", formula: "∬_Ω dω = ∮_∂Ω ω" },
        { id: "covariant-derivative-sphere", tier: "phd", title: "Covariant Derivative ∇_X Y on Sphere", icon: "🌐", prompt: "Parallel-transport a tangent arrow around a spherical triangle and measure holonomy angle!", formula: "∇_V W = dW/dt + Γ(V, W)" },
        { id: "cartan-moving-frames", tier: "phd", title: "Cartan Moving Frames & Connection ω", icon: "🛸", prompt: "Slide an orthonormal frame (e₁, e₂) along a curved ridge to watch connection 1-form ω¹₂ spin!", formula: "deᵢ = Σ ωʲᵢ eⱼ,  dθ + ω ∧ θ = 0" },
        { id: "symplectic-hamiltonian-dh", tier: "phd", title: "Symplectic Hamiltonian dH", icon: "⚖️", prompt: "Drag initial state (q, p) in phase space — watch symplectic form dq ∧ dp preserve area!", formula: "ι_{X_H} ω = dH  ⇒  ℒ_{X_H} ω = 0" },
        { id: "variational-first-variation", tier: "phd", title: "Variational First Variation δJ", icon: "🧶", prompt: "Pull bump perturbation ε η(x) on a path between two pins — find δJ = 0 (Euler-Lagrange)!", formula: "δJ = ∫ (∂L/∂y − d/dx ∂L/∂y') η dx" },
        { id: "ito-stochastic-differential", tier: "phd", title: "Itô Stochastic Differential df", icon: "🎲", prompt: "Run Brownian sample paths on canvas — spot the extra ½f''dt drift when (dW)² = dt!", formula: "df = f'(W) dW + ½ f''(W) dt" },
        { id: "malliavin-pathwise-sensitivity", tier: "phd", title: "Malliavin & Pathwise Sensitivities", icon: "📡", prompt: "Nudge initial parameter θ across Monte Carlo paths to compare pathwise vs score-weight variance!", formula: "∂_θ E[g(X_θ)] = E[g'(X_θ) ∂_θ X_θ]" },
        { id: "frechet-matrix-exponential", tier: "phd", title: "Fréchet Derivative of exp(A)", icon: "🔢", prompt: "Perturb non-commuting 2×2 matrix A by E — see Duhamel integral differ from E·exp(A)!", formula: "D exp_A(E) = ∫₀¹ e^{(1−s)A} E e^{sA} ds" },
      ],
    },
    {
      id: "u7-advanced-differential-structures",
      level: "phd",
      course: "Doctoral Differential Geometry & Analysis",
      title: "Unit 7 · Jets, Hodge, Cohomology & Gauge",
      shortTitle: "Unit 7 · Doctoral",
      icon: "🔬",
      script: "units/u7-advanced-differential-structures.js",
      chapters: [
        { id: "jet-bundles-contact", tier: "phd", title: "Jet Bundles J² & Contact Planes", icon: "✈️", prompt: "Adjust slope p and curvature q in jet coordinates (x, y, p, q) to satisfy contact form dy = p dx!", formula: "θ = dy − p dx = 0" },
        { id: "kahler-differentials", tier: "phd", title: "Kähler Differentials Ω¹_{A/k}", icon: "💎", prompt: "Drag point along algebraic curve y² = x³ − x or cusp y² = x³ to see tangent dimension jump!", formula: "d(y² − x³) = 2y dy − 3x² dx = 0" },
        { id: "hodge-star-codifferential", tier: "phd", title: "Hodge Star ⋆ & Codifferential δ", icon: "✴️", prompt: "Toggle ⋆ rotation between gradient df and curl/flux ⋆df, and test harmonic Δω = (dδ + δd)ω!", formula: "δ = (−1)^{n(k+1)+1} ⋆ d ⋆" },
        { id: "de-rham-cohomology-holes", tier: "phd", title: "de Rham Cohomology H¹_{dR} Holes", icon: "🍩", prompt: "Punch 0, 1, or 2 holes in the domain and wrap loops to measure Betti dimension b₁ = dim H¹!", formula: "H¹_{dR} = ker(d¹) / im(d⁰)" },
        { id: "weak-dirac-derivatives", tier: "phd", title: "Weak & Distribution Derivatives", icon: "🔔", prompt: "Sharpen mollifier width ε → 0 on a step function to see its weak derivative converge to Dirac δ!", formula: "⟨T', φ⟩ = −⟨T, φ'⟩" },
        { id: "wasserstein-otto-calculus", tier: "phd", title: "Wasserstein Otto Calculus", icon: "🏜️", prompt: "Slide probability mass between two Gaussians and inspect tangent velocity potential ∂ₜρ + ∇·(ρ∇Φ)=0!", formula: "W₂² tangent: ∂ₜρ = −∇·(ρ∇Φ)" },
        { id: "gauge-covariant-da", tier: "phd", title: "Gauge Covariant d_A = d + A", icon: "🧲", prompt: "Rotate local gauge phase θ(x) and watch connection A shift by dθ so curvature F = dA stays invariant!", formula: "d_A s = ds + A s,   F_A = d_A²" },
        { id: "radon-nikodym-derivative", tier: "phd", title: "Radon-Nikodym Measure Derivative", icon: "⚖️", prompt: "Shrink interval B around x to measure density ratio dν/dμ = ν(B)/μ(B) and spot singular atoms!", formula: "ν(E) = ∫_E (dν / dμ) dμ" },
      ],
    },
    {
      id: "u8-differentials-extra-labs",
      level: "phd",
      course: "Extra Material · Applications & Challenges",
      title: "Unit 8 · Extra Material: Labs & Frontiers",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-differentials-extra-labs.js",
      chapters: [
        { id: "optical-caustic-envelopes", tier: "3-6", isExtra: true, title: "Optical Caustic Sunbeam Curves", icon: "☀️", prompt: "Drag the sunbeam angle inside a teacup reflector to trace the bright glowing caustic envelope!", formula: "Envelope: F(x,y,t) = 0 & ∂ₜF = 0" },
        { id: "thermo-inexact-heat-ds", tier: "7-12", isExtra: true, title: "Thermodynamics: δQ vs Exact dS", icon: "🔥", prompt: "Drag a Carnot P–V cycle box to see heat δQ depend on path while entropy dS = δQ/T closes to zero!", formula: "∮ δQ ≠ 0   |   ∮ δQ/T = ∮ dS = 0" },
        { id: "backprop-neural-chain", tier: "hs", isExtra: true, title: "Neural Net Backprop Chain", icon: "🧠", prompt: "Drag weight w₁, w₂ and target y* to watch loss gradients flow backward layer by layer!", formula: "∂L/∂w₁ = (∂L/∂ŷ)(∂ŷ/∂h)(∂h/∂w₁)" },
        { id: "gps-jacobian-dop", tier: "ug", isExtra: true, title: "GPS Satellite Jacobian & DOP", icon: "🛰️", prompt: "Drag 3 satellites around the sky — watch tight clusters blow up the Jacobian error ellipse (GDOP)!", formula: "Cov(Δx) = (HᵀH)⁻¹ σ²" },
        { id: "robotics-diff-kinematics", tier: "ug", isExtra: true, title: "Robot Arm Differential q̇ = J⁺ẋ", icon: "🤖", prompt: "Drag target velocity ẋ on a 2-link arm — watch joint rates q̇ spike near full-extension singularity!", formula: "q̇ = J⁺ ẋ,   det(J) = L₁L₂ sin θ₂" },
        { id: "black-scholes-ito-gamma", tier: "ms", isExtra: true, title: "Black-Scholes Itô Gamma Convexity", icon: "💹", prompt: "Nudge stock volatility σ and spot price S to balance time decay Θ against curvature convexity ½σ²S²Γ!", formula: "Θ + ½σ²S²Γ + rSΔ = rV" },
        { id: "financial-greeks-dashboard", tier: "ms", isExtra: true, title: "Options Greeks (Δ, Γ, Θ) Lab", icon: "📉", prompt: "Drag spot price S and time-to-expiry T to watch call value, Delta slope, and Gamma peak morph!", formula: "Δ = ∂V/∂S,  Γ = ∂²V/∂S²,  Θ = ∂V/∂t" },
        { id: "challenge-nonexact-differentiable", tier: "phd", isExtra: true, title: "Challenge: Broken Derivative vs Non-Exact 1-Form", icon: "🕵️", prompt: "Test x² sin(1/x) near 0 and loop around a vortex — prove why f'(0)=0 yet f' is discontinuous!", formula: "f'(0)=0,  lim_{x→0} f'(x) DNE" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "differentials",
    title: "Differentials · Tiny Steps",
    icon: "🐾",
    subtitle: "66 interactive labs from tiny tangent steps to Hodge, Itô & autodiff.",
    help: "Drag handles directly on curves, surfaces, frames, and phase spaces across 8 units from Ages 3–6 to PhD + Extra Material!",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
  document.title = "Differentials · Tiny Steps · Baby Apps";
})();
