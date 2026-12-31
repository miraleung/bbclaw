/* Calculus · Change Playground — 12 interactive chapters from Ages 3–6 to PhD. */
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
    const row = ctx.E("div", { class: "calc-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function pathFromPoints(pts) {
    if (!pts.length) return "";
    return pts
      .map((p, i) => (i === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1))
      .join(" ");
  }

  // 1. 3-6: Toy Car Speedometer & Ramp
  function mountCarSpeedometer(ctx) {
    const svg = ctx.svg("Toy car climbing a curved distance ramp with live speedometer", "0 0 640 400");
    ctx.stage.append(svg);

    let t = 2.2;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;

    const toPx = (x) => 76 + x * 88; // t in [0, 4] -> [76, 428]
    const toPy = (y) => 338 - y * 34; // s in [0, 8] -> [338, 66]

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const carHandle = ctx.handle(handleLayer, toPx(t), toPy((t * t) / 2), {
      color: "#d97706",
      r: 14,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag time t to drive the toy car" },
      onDrag: {
        onMove: (px) => {
          playing = false;
          const next = clamp(Math.round(((px - 76) / 88) * 10) / 10, 0, 4);
          if (next !== t) {
            t = next;
            ctx.sfx.tone(220 + t * 90, 0.05);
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
      t += dt * 1.1;
      if (t >= 4) {
        t = 4;
        playing = false;
        ctx.sfx.win();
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
      plotLayer.replaceChildren();
      // Left plot box
      ctx.shape(plotLayer, "rect", { x: 64, y: 50, width: 376, height: 294, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      for (let i = 0; i <= 4; i++) {
        ctx.shape(plotLayer, "line", { x1: toPx(i), y1: 58, x2: toPx(i), y2: 338, stroke: "var(--line)", "stroke-width": 1 });
        ctx.shape(plotLayer, "text", { x: toPx(i), y: 360, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `${i}s`);
      }

      // Curve s(t) = t^2 / 2
      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const tv = (i / 80) * 4;
        pts.push([toPx(tv), toPy((tv * tv) / 2)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 4.5 });

      const s = (t * t) / 2;
      const v = t;
      const x1 = Math.max(0, t - 0.65);
      const x2 = Math.min(4, t + 0.65);
      ctx.shape(plotLayer, "line", {
        x1: toPx(x1),
        y1: clamp(toPy(s + v * (x1 - t)), 54, 342),
        x2: toPx(x2),
        y2: clamp(toPy(s + v * (x2 - t)), 54, 342),
        stroke: "#d97706",
        "stroke-width": 5,
        "stroke-linecap": "round",
      });

      const cx = toPx(t);
      const cy = toPy(s);
      ctx.shape(plotLayer, "text", { x: cx, y: clamp(cy - 18, 66, 330), "text-anchor": "middle", "font-size": 24 }, "🚗");

      // Speedometer dial on right [460..594]
      const dx = 528;
      const dy = 186;
      const dr = 64;
      ctx.shape(plotLayer, "circle", { cx: dx, cy: dy, r: dr + 8, fill: "var(--surface-lowest)", stroke: "#0284c7", "stroke-width": 3 });
      ctx.shape(plotLayer, "path", {
        d: `M ${dx - dr + 8} ${dy + 16} A ${dr - 8} ${dr - 8} 0 1 1 ${dx + dr - 8} ${dy + 16}`,
        fill: "none",
        stroke: "var(--line-strong)",
        "stroke-width": 8,
        "stroke-linecap": "round",
      });
      const ang = (-140 + (v / 4) * 280) * (Math.PI / 180) - Math.PI / 2;
      ctx.shape(plotLayer, "line", {
        x1: dx,
        y1: dy,
        x2: dx + Math.cos(ang) * 44,
        y2: dy + Math.sin(ang) * 44,
        stroke: "#dc2626",
        "stroke-width": 4.5,
        "stroke-linecap": "round",
      });
      ctx.shape(plotLayer, "circle", { cx: dx, cy: dy, r: 7, fill: "#0284c7" });
      ctx.shape(plotLayer, "text", { x: dx, y: dy + 42, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--cat-numbers)" }, `${fmt(v, 1)} m/s`);
      ctx.shape(plotLayer, "text", { x: dx, y: dy - 84, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--muted)" }, "Speedometer");

      moveHandle(carHandle, cx, cy);

      ctx.status(
        v === 0
          ? "🚗 Parked at t = 0: flat slope means speed = 0!"
          : v < 2
            ? `Gentle hill slope at t = ${fmt(t, 1)}s → cruising at ${fmt(v, 1)} m/s`
            : `Steep ramp at t = ${fmt(t, 1)}s → zooming at ${fmt(v, 1)} m/s!`,
      );
      addReadout(ctx, [
        ["Time t", `${fmt(t, 1)} s`],
        ["Distance s(t) = t²/2", `${fmt(s, 2)} m`, "#0f6e56"],
        ["Slope = Speed v(t)", `${fmt(v, 1)} m/s`, "#d97706"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Drive Car", () => {
        if (t >= 3.95) t = 0;
        playing = !playing;
        if (playing) {
          lastTs = 0;
          ctx.sfx.whoosh();
          rafId = requestAnimationFrame(tick);
        }
      }, { primary: true }),
      ctx.btn("↺ Start Line (t=0)", () => {
        playing = false;
        t = 0;
        ctx.sfx.pop();
        render();
      }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 2. 3-6: Rain-Bucket Integrator (fill Riemann bars to measure distance)
  function mountRainBuckets(ctx) {
    const svg = ctx.svg("Rain buckets measuring total distance under a speed curve", "0 0 640 400");
    ctx.stage.append(svg);

    let T = 4.0;
    let n = 6;

    const toPx = (x) => 86 + x * 116; // t in [0, 4] -> [86, 550]
    const toPy = (y) => 332 - y * 60; // v in [0, 4.5] -> [332, 62]

    const barLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const endHandle = ctx.handle(handleLayer, toPx(T), 332, {
      color: "#0284c7",
      r: 13,
      label: "T",
      pulse: true,
      attrs: { "aria-label": "Drag time horizon T" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 86) / 116) * 10) / 10, 1.0, 4.0);
          if (next !== T) {
            T = next;
            ctx.sfx.tone(240 + T * 70, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      barLayer.replaceChildren();
      ctx.shape(barLayer, "rect", { x: 76, y: 52, width: 492, height: 286, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line)" });

      const dt = T / n;
      let sum = 0;
      for (let i = 0; i < n; i++) {
        const tm = (i + 0.5) * dt;
        const h = tm; // v(t) = t
        sum += h * dt;
        const bx = toPx(i * dt);
        const bw = dt * 116;
        const by = toPy(h);
        ctx.shape(barLayer, "rect", {
          x: bx + 1,
          y: by,
          width: Math.max(4, bw - 2),
          height: 332 - by,
          rx: 4,
          fill: "#93c5fd",
          "fill-opacity": 0.78,
          stroke: "#0284c7",
          "stroke-width": 1.8,
        });
      }

      // Speed line v(t) = t
      ctx.shape(barLayer, "line", { x1: toPx(0), y1: toPy(0), x2: toPx(4), y2: toPy(4), stroke: "#0f6e56", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(barLayer, "line", { x1: 86, y1: 332, x2: 556, y2: 332, stroke: "var(--ink)", "stroke-width": 2.2 });
      for (let i = 0; i <= 4; i++) {
        ctx.shape(barLayer, "text", { x: toPx(i), y: 356, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `${i}s`);
      }

      ctx.shape(barLayer, "text", { x: 102, y: 78, "font-size": 15, "font-weight": 900, fill: "var(--cat-numbers)" }, `💧 ${n} Rain Buckets  ·  Width Δt = ${fmt(dt, 2)}s`);

      moveHandle(endHandle, toPx(T), 332);

      const exact = (T * T) / 2;
      ctx.status(`Add more buckets (${n}) to fill every corner under the speed ramp!`);
      addReadout(ctx, [
        ["Time Horizon T", `${fmt(T, 1)} s`],
        ["Buckets (n)", String(n), "#0284c7"],
        ["Bucket Total", fmt(sum, 2), "#0284c7"],
        ["Exact Area T²/2", fmt(exact, 2), "#0f6e56"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "2 Buckets" },
          { value: "4", label: "4" },
          { value: "8", label: "8" },
          { value: "16", label: "16" },
        ],
        String(n),
        (v) => {
          n = Number(v);
          ctx.sfx.chime();
          render();
        },
      ),
    ]);

    render();
  }

  // 3. 7-12: Secant-to-Tangent Limit (h -> 0)
  function mountSecantLimit(ctx) {
    const svg = ctx.svg("Secant line snapping into tangent line as h shrinks to zero", "0 0 640 400");
    ctx.stage.append(svg);

    const t0 = 1.4;
    let h = 1.4;
    const f = (x) => 0.35 * x * x + 0.5;
    const df = (x) => 0.7 * x;

    const toPx = (x) => 90 + x * 130; // x in [0, 3.6]
    const toPy = (y) => 334 - y * 48; // y in [0, 5.5]

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hHandle = ctx.handle(handleLayer, toPx(t0 + h), toPy(f(t0 + h)), {
      color: "#d97706",
      r: 13,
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
      ctx.shape(plotLayer, "rect", { x: 74, y: 48, width: 492, height: 294, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line)" });

      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const xv = (i / 80) * 3.6;
        pts.push([toPx(xv), clamp(toPy(f(xv)), 50, 340)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 4.5 });

      const y0 = f(t0);
      const y1 = f(t0 + h);
      const secant = (y1 - y0) / h;
      const tangent = df(t0);

      // True tangent line (dashed mint)
      ctx.shape(plotLayer, "line", {
        x1: toPx(0.2),
        y1: clamp(toPy(y0 + tangent * (0.2 - t0)), 50, 340),
        x2: toPx(3.4),
        y2: clamp(toPy(y0 + tangent * (3.4 - t0)), 50, 340),
        stroke: "#0f6e56",
        "stroke-width": 2.5,
        "stroke-dasharray": "6 5",
        opacity: 0.7,
      });

      // Live secant chord
      ctx.shape(plotLayer, "line", {
        x1: toPx(0.2),
        y1: clamp(toPy(y0 + secant * (0.2 - t0)), 50, 340),
        x2: toPx(3.4),
        y2: clamp(toPy(y0 + secant * (3.4 - t0)), 50, 340),
        stroke: "#d97706",
        "stroke-width": 4,
      });

      ctx.shape(plotLayer, "circle", { cx: toPx(t0), cy: toPy(y0), r: 8, fill: "#0f6e56", stroke: "#fff", "stroke-width": 2 });
      moveHandle(hHandle, toPx(t0 + h), clamp(toPy(y1), 50, 340));

      const close = Math.abs(h) <= 0.15;
      ctx.status(
        close
          ? `✨ At h = ${fmt(h, 2)}, the secant slope ${fmt(secant, 3)} locks onto tangent ${fmt(tangent, 3)}!`
          : `Slide t+h toward the green dot so h → 0!`,
        close ? "good" : "",
      );
      addReadout(ctx, [
        ["Gap h", fmt(h, 2), "#d97706"],
        ["Secant [f(t+h)−f(t)]/h", fmt(secant, 3), "#d97706"],
        ["True Tangent f'(t)", fmt(tangent, 3), "#0f6e56"],
        ["Slope Error", fmt(Math.abs(secant - tangent), 4), close ? "#15803d" : "#dc2626"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("h = 1.4", () => {
        h = 1.4;
        ctx.sfx.pop();
        render();
      }, { className: "calc-btn-amber" }),
      ctx.btn("h = 0.5", () => {
        h = 0.5;
        ctx.sfx.pop();
        render();
      }, { className: "calc-btn-sky" }),
      ctx.btn("h = 0.05 (Limit!)", () => {
        h = 0.05;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 4. 7-12: Area Under a Changing Rate (s(t) = t^2 / 2)
  function mountAreaChangingRate(ctx) {
    const svg = ctx.svg("Shaded triangle area under speed rate v(t) = t", "0 0 640 400");
    ctx.stage.append(svg);

    let T = 3.0;
    const toPx = (x) => 86 + x * 116;
    const toPy = (y) => 332 - y * 60;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tHandle = ctx.handle(handleLayer, toPx(T), toPy(T), {
      color: "#0f6e56",
      r: 13,
      label: "T",
      pulse: true,
      attrs: { "aria-label": "Drag time T along the speed line" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 86) / 116) * 10) / 10, 0.2, 4.0);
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
      ctx.shape(plotLayer, "rect", { x: 76, y: 52, width: 492, height: 286, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line)" });

      // Shaded triangle under v(t) = t
      ctx.shape(plotLayer, "polygon", {
        points: `${toPx(0)},${toPy(0)} ${toPx(T)},${toPy(0)} ${toPx(T)},${toPy(T)}`,
        fill: "var(--success-soft)",
        "fill-opacity": 0.85,
        stroke: "var(--accent)",
        "stroke-width": 2,
      });

      ctx.shape(plotLayer, "line", { x1: toPx(0), y1: toPy(0), x2: toPx(4), y2: toPy(4), stroke: "#0f6e56", "stroke-width": 4.5 });
      ctx.shape(plotLayer, "line", { x1: 86, y1: 332, x2: 556, y2: 332, stroke: "var(--ink)", "stroke-width": 2 });

      const area = 0.5 * T * T;
      ctx.shape(plotLayer, "text", { x: toPx(T * 0.65), y: toPy(T * 0.24), "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--success-ink)" }, `½·${fmt(T, 1)}·${fmt(T, 1)} = ${fmt(area, 2)}`);

      moveHandle(tHandle, toPx(T), toPy(T));

      ctx.status(`Area = ½ × base T × height T = ${fmt(area, 2)} — that's why ∫ t dt = t²/2!`);
      addReadout(ctx, [
        ["Base T", `${fmt(T, 1)} s`],
        ["Top Speed v(T)", `${fmt(T, 1)} m/s`, "#0284c7"],
        ["Triangle Area ∫₀ᵀ t dt", `${fmt(area, 2)} m`, "#0f6e56"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("T = 2.0", () => {
        T = 2.0;
        ctx.sfx.pop();
        render();
      }, { className: "calc-btn-sky" }),
      ctx.btn("T = 3.0", () => {
        T = 3.0;
        ctx.sfx.pop();
        render();
      }, { className: "calc-btn-mint" }),
      ctx.btn("T = 4.0", () => {
        T = 4.0;
        ctx.sfx.chime();
        render();
      }, { className: "calc-btn-amber" }),
    ]);

    render();
  }

  // 5. HS: Chain Rule Nested Gears
  function mountChainRuleGears(ctx) {
    const svg = ctx.svg("Chain rule nested rotating gears multiplying rates", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 1.0;
    let gPrime = 2.0; // inner gear ratio du/dx
    let fPrime = 1.5; // outer gear ratio df/du

    const gearLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function drawGear(cx, cy, r, angleRad, color, label) {
      const teeth = 10;
      const pts = [];
      for (let i = 0; i < teeth * 2; i++) {
        const a = angleRad + (i / (teeth * 2)) * Math.PI * 2;
        const rad = i % 2 === 0 ? r + 9 : r - 5;
        pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]);
      }
      ctx.shape(gearLayer, "polygon", { points: pts.map((p) => p.join(",")).join(" "), fill: color, "fill-opacity": 0.24, stroke: color, "stroke-width": 3 });
      ctx.shape(gearLayer, "circle", { cx, cy, r: r * 0.42, fill: "var(--surface-lowest)", stroke: color, "stroke-width": 2.5 });
      // Pointer spoke
      ctx.shape(gearLayer, "line", { x1: cx, y1: cy, x2: cx + Math.cos(angleRad) * (r - 6), y2: cy + Math.sin(angleRad) * (r - 6), stroke: color, "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(gearLayer, "text", { x: cx, y: cy + r + 32, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: color }, label);
    }

    const xHandle = ctx.handle(handleLayer, 140 + Math.cos(x) * 58, 178 + Math.sin(x) * 58, {
      color: "#0284c7",
      r: 13,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Spin input gear x" },
      onDrag: {
        onMove: (px, py) => {
          x = Math.atan2(py - 178, px - 140);
          ctx.sfx.tone(260 + ((x + Math.PI) / (2 * Math.PI)) * 180, 0.05);
          render();
        },
      },
    });

    function render() {
      gearLayer.replaceChildren();
      const u = gPrime * x;
      const y = fPrime * u;
      const chainRate = fPrime * gPrime;

      drawGear(140, 178, 56, x, "#0284c7", `Input x`);
      drawGear(320, 178, 52, u, "#d97706", `u = g(x)  (×${fmt(gPrime, 1)})`);
      drawGear(500, 178, 58, y, "#0f6e56", `f(u)  (×${fmt(fPrime, 1)})`);

      ctx.shape(gearLayer, "text", { x: 230, y: 120, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--cat-words-ink)" }, `g' = ${fmt(gPrime, 1)}`);
      ctx.shape(gearLayer, "text", { x: 410, y: 120, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--accent)" }, `f' = ${fmt(fPrime, 1)}`);
      ctx.shape(gearLayer, "text", { x: 320, y: 338, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--violet)" }, `Total Gear Ratio df/dx = ${fmt(fPrime, 1)} × ${fmt(gPrime, 1)} = ${fmt(chainRate, 2)}`);

      moveHandle(xHandle, 140 + Math.cos(x) * 58, 178 + Math.sin(x) * 58);

      ctx.status(`Spin gear x: middle turns ${fmt(gPrime, 1)}× faster, output turns ${fmt(chainRate, 2)}× faster!`);
      addReadout(ctx, [
        ["Inner Rate g'(x)", `${fmt(gPrime, 1)}×`, "#d97706"],
        ["Outer Rate f'(u)", `${fmt(fPrime, 1)}×`, "#0f6e56"],
        ["Chain Product f'·g'", `${fmt(chainRate, 2)}×`, "#6d28d9"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("g' = 2, f' = 1.5", () => {
        gPrime = 2.0;
        fPrime = 1.5;
        ctx.sfx.pop();
        render();
      }, { className: "calc-btn-sky" }),
      ctx.btn("g' = 3, f' = 2", () => {
        gPrime = 3.0;
        fPrime = 2.0;
        ctx.sfx.chime();
        render();
      }, { className: "calc-btn-amber" }),
      ctx.btn("↺ Spin +30°", () => {
        x += Math.PI / 6;
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 6. HS: Optimization Arena (Snell's Law Beach Rescue & Fenced Pen)
  function mountOptimizationArena(ctx) {
    const svg = ctx.svg("Optimization arena minimizing lifeguard rescue time", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 2.2; // beach crossing point in [0, 6]
    const vRun = 4.0;
    const vSwim = 1.5;
    const aDist = 2.5;
    const bDist = 2.5;
    const totalW = 6.0;

    // Optimal x where x / (vRun sqrt(a^2+x^2)) = (6-x) / (vSwim sqrt(b^2+(6-x)^2))
    function timeAt(xv) {
      const d1 = Math.hypot(xv, aDist);
      const d2 = Math.hypot(totalW - xv, bDist);
      return d1 / vRun + d2 / vSwim;
    }
    function dTimeAt(xv) {
      const d1 = Math.hypot(xv, aDist);
      const d2 = Math.hypot(totalW - xv, bDist);
      return xv / (vRun * d1) - (totalW - xv) / (vSwim * d2);
    }

    // Find numerical minimum
    let optX = 0;
    let minT = Infinity;
    for (let k = 0; k <= 600; k++) {
      const xv = (k / 600) * totalW;
      const tv = timeAt(xv);
      if (tv < minT) {
        minT = tv;
        optX = xv;
      }
    }

    const toPx = (xv) => 86 + (xv / totalW) * 468;
    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const shoreY = 198;
    const guardPt = [toPx(0), 76];
    const swimmerPt = [toPx(totalW), 314];

    const crossHandle = ctx.handle(handleLayer, toPx(x), shoreY, {
      color: "#d97706",
      r: 14,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag shoreline crossing point x to minimize travel time" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((((px - 86) / 468) * totalW) * 20) / 20, 0, totalW);
          if (next !== x) {
            x = next;
            const nearOpt = Math.abs(x - optX) < 0.15;
            if (nearOpt) ctx.sfx.win();
            else ctx.sfx.tone(240 + Math.abs(dTimeAt(x)) * 220, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      // Sand & Ocean halves
      ctx.shape(sceneLayer, "rect", { x: 56, y: 48, width: 528, height: 150, rx: 12, fill: "#fef3c7" });
      ctx.shape(sceneLayer, "rect", { x: 56, y: shoreY, width: 528, height: 152, rx: 12, fill: "#bae6fd" });
      ctx.shape(sceneLayer, "line", { x1: 56, y1: shoreY, x2: 584, y2: shoreY, stroke: "#0284c7", "stroke-width": 3.5 });

      const cx = toPx(x);
      // Optimal dashed guide
      ctx.shape(sceneLayer, "circle", { cx: toPx(optX), cy: shoreY, r: 7, fill: "#15803d", opacity: 0.45 });

      // Run path + Swim path
      ctx.shape(sceneLayer, "line", { x1: guardPt[0], y1: guardPt[1], x2: cx, y2: shoreY, stroke: "#d97706", "stroke-width": 4.5 });
      ctx.shape(sceneLayer, "line", { x1: cx, y1: shoreY, x2: swimmerPt[0], y2: swimmerPt[1], stroke: "#0284c7", "stroke-width": 4.5 });

      ctx.shape(sceneLayer, "text", { x: guardPt[0], y: guardPt[1] - 12, "text-anchor": "middle", "font-size": 22 }, "🏃");
      ctx.shape(sceneLayer, "text", { x: swimmerPt[0], y: swimmerPt[1] + 24, "text-anchor": "middle", "font-size": 22 }, "🛟");
      ctx.shape(sceneLayer, "text", { x: 136, y: 74, "font-size": 13, "font-weight": 800, fill: "#92400e" }, `Sand Run (${vRun} m/s)`);
      ctx.shape(sceneLayer, "text", { x: 136, y: 334, "font-size": 13, "font-weight": 800, fill: "#075985" }, `Ocean Swim (${vSwim} m/s)`);

      moveHandle(crossHandle, cx, shoreY);

      const T = timeAt(x);
      const dT = dTimeAt(x);
      const nearOpt = Math.abs(x - optX) < 0.15;

      ctx.status(
        nearOpt
          ? `🏆 Fastest rescue! At x ≈ ${fmt(optX, 2)}, dT/dx = 0 (Snell's Law optimum)!`
          : `Drag crossing x along the shore until dT/dx hits 0 — faster sand run beats straight line!`,
        nearOpt ? "good" : "",
      );
      addReadout(ctx, [
        ["Crossing x", `${fmt(x, 2)} m (best ${fmt(optX, 2)})`],
        ["Total Time T(x)", `${fmt(T, 3)} s`, nearOpt ? "#15803d" : "#0284c7"],
        ["Derivative dT/dx", fmt(dT, 3), nearOpt ? "#15803d" : "#d97706"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Straight Line", () => {
        x = 3.0;
        ctx.sfx.pop();
        render();
      }, { className: "calc-btn-sky" }),
      ctx.btn("✨ Snap Optimum (dT/dx=0)", () => {
        x = Math.round(optX * 20) / 20;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 6b. HS: Compound Growth & Euler's e
  function mountEulerCompoundE(ctx) {
    const svg = ctx.svg("Compound interest jar converging to e and exponential tangent slope equal to height", "0 0 640 400");
    ctx.stage.append(svg);

    let nVal = "4"; // "1" | "2" | "4" | "12" | "52" | "365" | "inf"
    let x = 1.0;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    // Right plot [276..604], x in [-1.4, 1.6], y in [0, 5.2]
    const toPx = (xv) => 296 + ((xv + 1.4) / 3.0) * 290;
    const toPy = (yv) => 332 - (yv / 5.2) * 264;

    const xHandle = ctx.handle(handleLayer, toPx(x), toPy(Math.exp(x)), {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 24,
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

      // Left Card: 100% Growth Jar + Discrete Compounding Staircase [32..256, y: 36..362]
      ctx.shape(plotLayer, "rect", { x: 32, y: 36, width: 224, height: 326, rx: 18, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "text", { x: 144, y: 62, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--calc-ink)" }, isInf ? "Continuous Growth (∞)" : `Compound n = ${nVal}× / yr`);

      // Jar bar [x: 78..210, y base 322, max height 216 for y=3.0]
      const jarX = 88;
      const jarW = 112;
      const jarBaseY = 322;
      const jarHScale = 72; // 1 unit = 72px -> 3.0 = 216px -> top at 106
      ctx.shape(plotLayer, "rect", { x: jarX, y: 102, width: jarW, height: 220, rx: 12, fill: "var(--calc-panel-alt)", stroke: "var(--calc-line-strong)", "stroke-width": 2 });

      // e target dashed line
      const eY = jarBaseY - Math.E * jarHScale;
      ctx.shape(plotLayer, "line", { x1: jarX - 10, y1: eY, x2: jarX + jarW + 10, y2: eY, stroke: "var(--calc-ink-teal)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
      ctx.shape(plotLayer, "text", { x: jarX + jarW + 14, y: eY + 4, "font-size": 11.5, "font-weight": 900, fill: "var(--calc-ink-teal)" }, "e");

      // Principal $1.00 base
      ctx.shape(plotLayer, "rect", { x: jarX + 4, y: jarBaseY - jarHScale, width: jarW - 8, height: jarHScale, rx: 6, fill: "var(--calc-sky-bg)", stroke: "var(--calc-ink-blue)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "text", { x: jarX + jarW / 2, y: jarBaseY - jarHScale / 2 + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--calc-sky-fg)" }, "Start: 1.00");

      // Compounding steps stacked above 1.00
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

      // Right Card: y = e^x and live slope = height triangle [274..606, y: 36..362]
      ctx.shape(plotLayer, "rect", { x: 274, y: 36, width: 332, height: 326, rx: 18, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "line", { x1: 292, y1: toPy(0), x2: 590, y2: toPy(0), stroke: "var(--calc-ink)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "line", { x1: toPx(0), y1: 58, x2: toPx(0), y2: 340, stroke: "var(--calc-line-strong)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "text", { x: 440, y: 62, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--calc-ink)" }, "y = eˣ : Slope = Height!");

      // Discrete staircase vs e^x on [0, 1] when finite
      if (!isInf && nNum <= 12) {
        const stairPts = [];
        for (let k = 0; k < nNum; k++) {
          const xL = k / nNum;
          const xR = (k + 1) / nNum;
          const yStep = Math.pow(1 + 1 / nNum, k);
          stairPts.push([toPx(xL), toPy(yStep)], [toPx(xR), toPy(yStep)]);
        }
        ctx.shape(plotLayer, "path", { d: pathFromPoints(stairPts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 2.4 });
      }

      // Curve y = e^x
      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const xv = -1.35 + (i / 80) * 2.9;
        const yv = Math.exp(xv);
        if (yv <= 5.05) pts.push([toPx(xv), toPy(yv)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4, "stroke-linecap": "round" });

      // Marker at x=1 showing (1 + 1/n)^n approaching e
      ctx.shape(plotLayer, "circle", { cx: toPx(1), cy: toPy(amount), r: 6, fill: "var(--calc-ink-blue)", stroke: "var(--calc-panel)", "stroke-width": 2 });

      // Live tangent & height bar at x
      const yx = Math.exp(x);
      const px = toPx(x);
      const py = toPy(yx);
      ctx.shape(plotLayer, "line", { x1: px, y1: toPy(0), x2: px, y2: py, stroke: "var(--calc-ink-teal)", "stroke-width": 3, "stroke-dasharray": "4 3" });

      // Tangent segment with slope yx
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

      moveHandle(xHandle, px, clamp(py, 58, 330));

      ctx.status(
        isInf
          ? `Continuous compounding hits e ≈ 2.71828 — and on y = eˣ, height (${fmt(yx, 2)}) ALWAYS equals slope!`
          : `At n = ${nVal}, (1 + 1/${nVal})^${nVal} = ${amount.toFixed(5)} climbing toward e ≈ 2.71828!`,
        isInf ? "good" : "",
      );
      addReadout(ctx, [
        ["(1 + 1/n)ⁿ", `${amount.toFixed(5)}`, isInf ? "var(--calc-ink-teal)" : "var(--calc-ink-blue)"],
        ["Height eˣ", fmt(yx, 3), "var(--calc-ink-teal)"],
        ["Slope d/dx(eˣ)", fmt(yx, 3), "var(--calc-ink-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "n=1" },
          { value: "2", label: "2" },
          { value: "4", label: "4" },
          { value: "12", label: "12" },
          { value: "52", label: "52" },
          { value: "365", label: "365" },
          { value: "inf", label: "∞ (e)" },
        ],
        nVal,
        (v) => {
          nVal = v;
          if (v === "inf") ctx.sfx.win();
          else ctx.sfx.chime();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("x = 0 (slope 1)", () => {
        x = 0;
        ctx.sfx.pop();
        render();
      }, { className: "calc-btn-sky" }),
      ctx.btn("x = 1 (slope e)", () => {
        x = 1;
        ctx.sfx.chime();
        render();
      }, { className: "calc-btn-mint" }),
    ]);

    render();
  }

  // 7. UG: Fundamental Theorem of Calculus (F(x) = ∫_0^x f(t) dt)
  function mountFundamentalTheorem(ctx) {
    const svg = ctx.svg("Fundamental Theorem of Calculus syncing area f(t) and slope F'(x)", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 2.6;
    let fnKey = "sine"; // sine | linear

    const f = (t) => (fnKey === "sine" ? Math.sin(t) : t - 2.0);
    const F = (t) => (fnKey === "sine" ? 1 - Math.cos(t) : 0.5 * t * t - 2.0 * t);

    const toPx = (t) => 84 + (t / 6.0) * 484;
    const topY = (y) => 118 - y * 44;
    const botY = (y) => 294 - y * 24;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const xHandle = ctx.handle(handleLayer, toPx(x), botY(F(x)), {
      color: "#d97706",
      r: 13,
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
      // Top card: rate f(t), Bottom card: integral F(x)
      ctx.shape(plotLayer, "rect", { x: 64, y: 40, width: 518, height: 152, rx: 12, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(plotLayer, "rect", { x: 64, y: 204, width: 518, height: 154, rx: 12, fill: "var(--surface-lowest)", stroke: "var(--line)" });

      ctx.shape(plotLayer, "line", { x1: 84, y1: topY(0), x2: 568, y2: topY(0), stroke: "var(--line-strong)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "line", { x1: 84, y1: botY(0), x2: 568, y2: botY(0), stroke: "var(--line-strong)", "stroke-width": 1.5 });

      // Shaded area polygon under f(t) from 0 to x
      const areaPts = [[toPx(0), topY(0)]];
      for (let i = 0; i <= 50; i++) {
        const tv = (i / 50) * x;
        areaPts.push([toPx(tv), clamp(topY(f(tv)), 46, 186)]);
      }
      areaPts.push([toPx(x), topY(0)]);
      ctx.shape(plotLayer, "polygon", { points: areaPts.map((p) => p.join(",")).join(" "), fill: "#a7f3d0", "fill-opacity": 0.72 });

      // Full f(t) and F(x) curves
      const fPts = [];
      const FPts = [];
      for (let i = 0; i <= 80; i++) {
        const tv = (i / 80) * 6.0;
        fPts.push([toPx(tv), clamp(topY(f(tv)), 46, 186)]);
        FPts.push([toPx(tv), clamp(botY(F(tv)), 210, 352)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(fPts), fill: "none", stroke: "#0f6e56", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "path", { d: pathFromPoints(FPts), fill: "none", stroke: "#0284c7", "stroke-width": 3.5 });

      // Live tangent segment on F(x) with slope f(x)
      const Fx = F(x);
      const fx = f(x);
      ctx.shape(plotLayer, "line", {
        x1: toPx(Math.max(0.1, x - 0.5)),
        y1: clamp(botY(Fx - fx * 0.5), 210, 352),
        x2: toPx(Math.min(5.9, x + 0.5)),
        y2: clamp(botY(Fx + fx * 0.5), 210, 352),
        stroke: "#d97706",
        "stroke-width": 4.5,
      });

      ctx.shape(plotLayer, "line", { x1: toPx(x), y1: 48, x2: toPx(x), y2: 350, stroke: "#d97706", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
      ctx.shape(plotLayer, "text", { x: 96, y: 64, "font-size": 13, "font-weight": 900, fill: "var(--accent)" }, `Rate f(t) = ${fnKey === "sine" ? "sin t" : "t − 2"}`);
      ctx.shape(plotLayer, "text", { x: 96, y: 226, "font-size": 13, "font-weight": 900, fill: "var(--cat-numbers)" }, `Area Accumulator F(x) = ∫₀ˣ f(t) dt`);

      moveHandle(xHandle, toPx(x), clamp(botY(Fx), 212, 348));

      ctx.status(`FTC Sync: Height f(x) = ${fmt(fx, 2)} on top equals slope F'(x) = ${fmt(fx, 2)} below!`);
      addReadout(ctx, [
        ["Upper Bound x", fmt(x, 1)],
        ["Height f(x)", fmt(fx, 3), "#0f6e56"],
        ["Area F(x)", fmt(Fx, 3), "#0284c7"],
        ["Slope F'(x)", fmt(fx, 3), "#d97706"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "sine", label: "sin t" },
          { value: "linear", label: "t − 2" },
        ],
        fnKey,
        (k) => {
          fnKey = k;
          render();
        },
      ),
    ]);

    render();
  }

  // 8. UG: Left / Midpoint / Trapezoid / Simpson Comparator
  function mountQuadratureComparator(ctx) {
    const svg = ctx.svg("Numerical integration quadrature rule comparison", "0 0 640 400");
    ctx.stage.append(svg);

    let rule = "trap"; // left | mid | trap | simpson
    let n = 4;

    const f = (x) => 0.45 * x * x + 0.6;
    const exact = (0.45 / 3) * 64 + 0.6 * 4; // integral on [0, 4] = 12.0

    const toPx = (x) => 86 + x * 116;
    const toPy = (y) => 334 - y * 32;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function approx() {
      const h = 4.0 / n;
      let sum = 0;
      if (rule === "left") {
        for (let i = 0; i < n; i++) sum += f(i * h) * h;
      } else if (rule === "mid") {
        for (let i = 0; i < n; i++) sum += f((i + 0.5) * h) * h;
      } else if (rule === "trap") {
        for (let i = 0; i < n; i++) sum += 0.5 * (f(i * h) + f((i + 1) * h)) * h;
      } else {
        // Composite Simpson (2 sub-panels per pair)
        for (let i = 0; i < n; i += 2) {
          const x0 = i * h;
          const x1 = (i + 1) * h;
          const x2 = (i + 2) * h;
          sum += (h / 3) * (f(x0) + 4 * f(x1) + f(x2));
        }
      }
      return sum;
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 76, y: 50, width: 492, height: 292, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line)" });

      const h = 4.0 / n;
      for (let i = 0; i < n; i++) {
        const x0 = i * h;
        const x1 = (i + 1) * h;
        if (rule === "left" || rule === "mid") {
          const sampleX = rule === "left" ? x0 : (x0 + x1) / 2;
          const yv = f(sampleX);
          ctx.shape(plotLayer, "rect", {
            x: toPx(x0) + 1,
            y: toPy(yv),
            width: h * 116 - 2,
            height: toPy(0) - toPy(yv),
            fill: "#bae6fd",
            "fill-opacity": 0.72,
            stroke: "#0284c7",
            "stroke-width": 1.8,
          });
        } else if (rule === "trap") {
          ctx.shape(plotLayer, "polygon", {
            points: `${toPx(x0)},${toPy(0)} ${toPx(x0)},${toPy(f(x0))} ${toPx(x1)},${toPy(f(x1))} ${toPx(x1)},${toPy(0)}`,
            fill: "#fde68a",
            "fill-opacity": 0.72,
            stroke: "#d97706",
            "stroke-width": 1.8,
          });
        }
      }

      if (rule === "simpson") {
        // Parabolic panels match quadratic f(x) exactly!
        const pts = [[toPx(0), toPy(0)]];
        for (let i = 0; i <= 60; i++) {
          const xv = (i / 60) * 4.0;
          pts.push([toPx(xv), toPy(f(xv))]);
        }
        pts.push([toPx(4), toPy(0)]);
        ctx.shape(plotLayer, "polygon", { points: pts.map((p) => p.join(",")).join(" "), fill: "#a7f3d0", "fill-opacity": 0.75, stroke: "#0f6e56", "stroke-width": 2 });
      }

      const curvePts = [];
      for (let i = 0; i <= 80; i++) {
        const xv = (i / 80) * 4.0;
        curvePts.push([toPx(xv), toPy(f(xv))]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(curvePts), fill: "none", stroke: "#0f6e56", "stroke-width": 4 });
      ctx.shape(plotLayer, "line", { x1: 86, y1: toPy(0), x2: 556, y2: toPy(0), stroke: "var(--ink)", "stroke-width": 2 });

      const est = approx();
      const err = Math.abs(est - exact);
      if (err < 1e-6) ctx.sfx.win();

      ctx.status(
        err < 1e-6
          ? `🎯 Simpson's Rule nails quadratic curves with ZERO error (12.0000)!`
          : `${rule.toUpperCase()} with n=${n}: estimate ${fmt(est, 4)} vs exact 12.0000`,
        err < 1e-6 ? "good" : "",
      );
      addReadout(ctx, [
        ["Rule / Slices", `${rule.toUpperCase()} (n=${n})`, "#0284c7"],
        ["Approx Area", fmt(est, 4)],
        ["Exact ∫₀⁴ f(x)dx", fmt(exact, 4), "#0f6e56"],
        ["Error |Est−Exact|", err < 1e-6 ? "0.0000" : fmt(err, 4), err < 1e-6 ? "#15803d" : "#dc2626"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "left", label: "Left" },
          { value: "mid", label: "Midpoint" },
          { value: "trap", label: "Trapezoid" },
          { value: "simpson", label: "Simpson" },
        ],
        rule,
        (r) => {
          rule = r;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "n=2" },
          { value: "4", label: "n=4" },
          { value: "8", label: "n=8" },
          { value: "16", label: "n=16" },
        ],
        String(n),
        (v) => {
          n = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 8b. UG: Mean Value Theorem Hunter
  function mountMeanValueTheoremCar(ctx) {
    const svg = ctx.svg("Mean Value Theorem matching tangent slope f'(c) to secant slope", "0 0 640 400");
    ctx.stage.append(svg);

    let curveKey = "hill"; // hill | cubic | wave
    let a = 0.8;
    let b = 4.2;
    let c = 1.8;

    const curves = {
      hill: {
        name: "Arch Hill",
        f: (x) => -0.36 * (x - 2.5) * (x - 2.5) + 3.6,
        df: (x) => -0.72 * (x - 2.5),
      },
      cubic: {
        name: "Cubic S-Bend",
        f: (x) => 0.24 * Math.pow(x - 2.5, 3) - 0.65 * (x - 2.5) + 2.3,
        df: (x) => 0.72 * Math.pow(x - 2.5, 2) - 0.65,
      },
      wave: {
        name: "Sine Canyon",
        f: (x) => 2.3 + 1.15 * Math.sin(1.25 * x),
        df: (x) => 1.15 * 1.25 * Math.cos(1.25 * x),
      },
    };

    const toPx = (x) => 68 + (x / 5.0) * 504;
    const toPy = (y) => 332 - (y / 4.4) * 268;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function findExactMvtPoint() {
      const sp = curves[curveKey];
      const mSec = (sp.f(b) - sp.f(a)) / Math.max(0.1, b - a);
      let bestC = (a + b) / 2;
      let bestErr = Infinity;
      const steps = 400;
      for (let i = 1; i < steps; i++) {
        const xc = a + (i / steps) * (b - a);
        const err = Math.abs(sp.df(xc) - mSec);
        if (err < bestErr) {
          bestErr = err;
          bestC = xc;
        }
      }
      return clamp(bestC, a + 0.08, b - 0.08);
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
      hitR: 24,
      label: "c",
      pulse: true,
      attrs: { "aria-label": "Drag tangent point c between a and b" },
      onDrag: {
        onMove: (px) => {
          const nextC = clamp(Math.round(((px - 68) / 504) * 5.0 * 40) / 40, a + 0.08, b - 0.08);
          if (nextC !== c) {
            c = nextC;
            const sp = curves[curveKey];
            const mSec = (sp.f(b) - sp.f(a)) / Math.max(0.1, b - a);
            if (Math.abs(sp.df(c) - mSec) <= 0.06) ctx.sfx.win();
            else ctx.sfx.tone(320 - Math.min(180, Math.abs(sp.df(c) - mSec) * 80), 0.05);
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

      // Shaded interval [a, b]
      ctx.shape(plotLayer, "rect", { x: toPx(a), y: 52, width: Math.max(8, toPx(b) - toPx(a)), height: toPy(0) - 52, fill: "var(--calc-sky-bg)", opacity: 0.35 });

      // Curve
      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const xv = (i / 100) * 5.0;
        pts.push([toPx(xv), clamp(toPy(sp.f(xv)), 48, 344)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4.2, "stroke-linecap": "round" });

      const fa = sp.f(a);
      const fb = sp.f(b);
      const fc = sp.f(c);
      const mSec = (fb - fa) / Math.max(0.1, b - a);
      const mTan = sp.df(c);
      const diff = Math.abs(mTan - mSec);
      const parallel = diff <= 0.06;

      // Secant chord (extended slightly)
      ctx.shape(plotLayer, "line", {
        x1: toPx(a),
        y1: clamp(toPy(fa), 48, 344),
        x2: toPx(b),
        y2: clamp(toPy(fb), 48, 344),
        stroke: "var(--calc-ink-blue)",
        "stroke-width": 3.5,
        "stroke-dasharray": "7 5",
      });

      // Tangent line at c
      const tSpan = 0.85;
      const tx1 = clamp(c - tSpan, 0.1, 4.9);
      const tx2 = clamp(c + tSpan, 0.1, 4.9);
      ctx.shape(plotLayer, "line", {
        x1: toPx(tx1),
        y1: clamp(toPy(fc + mTan * (tx1 - c)), 48, 344),
        x2: toPx(tx2),
        y2: clamp(toPy(fc + mTan * (tx2 - c)), 48, 344),
        stroke: parallel ? "var(--calc-ink-green)" : "var(--calc-ink-amber)",
        "stroke-width": 4.5,
        "stroke-linecap": "round",
      });

      // Car icon riding at c
      const cx = toPx(c);
      const cy = clamp(toPy(fc), 54, 336);
      ctx.shape(plotLayer, "text", { x: cx, y: clamp(cy - 18, 66, 320), "text-anchor": "middle", "font-size": 21 }, parallel ? "🌟" : "🚗");

      // Top match meter pill inside SVG
      ctx.shape(plotLayer, "rect", { x: 186, y: 48, width: 268, height: 30, rx: 14, fill: parallel ? "var(--calc-mint-bg)" : "var(--calc-amber-bg)", stroke: parallel ? "var(--calc-ink-green)" : "var(--calc-ink-amber)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "text", { x: 320, y: 68, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: parallel ? "var(--calc-mint-fg)" : "var(--calc-amber-fg)" }, parallel ? "✨ PARALLEL LOCKED! f'(c) = Secant" : `Slope Gap |f'(c) − Secant| = ${fmt(diff, 2)}`);

      moveHandle(aHandle, toPx(a), clamp(toPy(fa), 54, 336));
      moveHandle(bHandle, toPx(b), clamp(toPy(fb), 54, 336));
      moveHandle(cHandle, cx, cy, parallel ? "var(--calc-ink-green)" : "var(--calc-ink-amber)");

      ctx.status(
        parallel
          ? `✨ MVT Match at c = ${fmt(c, 2)}: f'(c) = ${fmt(mTan, 2)}!`
          : `Drag car c until tangent matches secant (${fmt(mSec, 2)})!`,
        parallel ? "good" : "",
      );
      addReadout(ctx, [
        ["Average Slope", fmt(mSec, 3), "var(--calc-ink-blue)"],
        ["Tangent f'(c)", fmt(mTan, 3), parallel ? "var(--calc-ink-green)" : "var(--calc-ink-amber)"],
        ["Point c ∈ (a,b)", `${fmt(c, 2)} in (${fmt(a, 1)}, ${fmt(b, 1)})`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "hill", label: "Arch Hill" },
          { value: "cubic", label: "Cubic S" },
          { value: "wave", label: "Sine Wave" },
        ],
        curveKey,
        (v) => {
          curveKey = v;
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🎯 Snap MVT Point c", () => {
        c = findExactMvtPoint();
        ctx.sfx.win();
        render();
      }, { className: "calc-btn-mint" }),
      ctx.btn("⚖️ Rolle's Level (f(a)=f(b))", () => {
        curveKey = "hill";
        a = 1.0;
        b = 4.0;
        c = 1.6;
        ctx.sfx.chime();
        render();
      }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 9. MS: Integration by Parts Rectangle Swap (∫ u dv = uv - ∫ v du)
  function mountIntegrationByParts(ctx) {
    const svg = ctx.svg("Integration by parts rectangle area swap u dv and v du", "0 0 640 400");
    ctx.stage.append(svg);

    let b = 3.2; // parameter t in [1, 4]
    const uFn = (t) => t;
    const vFn = (t) => 0.35 * t * t;

    const ox = 112;
    const oy = 326;
    const ux = 96; // u in [0, 4.5]
    const vy = 42; // v in [0, 6]

    const boxLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ptHandle = ctx.handle(handleLayer, ox + uFn(b) * ux, oy - vFn(b) * vy, {
      color: "#d97706",
      r: 13,
      label: "●",
      pulse: true,
      attrs: { "aria-label": "Drag corner (u, v) along the curve" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - ox) / ux) * 10) / 10, 1.2, 4.0);
          if (next !== b) {
            b = next;
            ctx.sfx.tone(240 + b * 60, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      boxLayer.replaceChildren();
      const uEnd = uFn(b);
      const vEnd = vFn(b);

      // u dv region (below curve, mint)
      const belowPts = [[ox, oy]];
      for (let i = 0; i <= 50; i++) {
        const t = (i / 50) * b;
        belowPts.push([ox + uFn(t) * ux, oy - vFn(t) * vy]);
      }
      belowPts.push([ox + uEnd * ux, oy]);
      ctx.shape(boxLayer, "polygon", { points: belowPts.map((p) => p.join(",")).join(" "), fill: "var(--success-soft)", "fill-opacity": 0.85, stroke: "var(--accent)", "stroke-width": 2 });

      // v du region (above curve inside uv rectangle, sky)
      const abovePts = [[ox, oy], [ox, oy - vEnd * vy], [ox + uEnd * ux, oy - vEnd * vy]];
      for (let i = 50; i >= 0; i--) {
        const t = (i / 50) * b;
        abovePts.push([ox + uFn(t) * ux, oy - vFn(t) * vy]);
      }
      ctx.shape(boxLayer, "polygon", { points: abovePts.map((p) => p.join(",")).join(" "), fill: "var(--sky-soft)", "fill-opacity": 0.85, stroke: "var(--cat-numbers)", "stroke-width": 2 });

      // Rectangle outline u*v
      ctx.shape(boxLayer, "rect", {
        x: ox,
        y: oy - vEnd * vy,
        width: uEnd * ux,
        height: vEnd * vy,
        fill: "none",
        stroke: "var(--ink)",
        "stroke-width": 2.5,
      });

      ctx.shape(boxLayer, "text", { x: ox + uEnd * ux * 0.65, y: oy - vEnd * vy * 0.2, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--success-ink)" }, "∫ v du");
      ctx.shape(boxLayer, "text", { x: ox + uEnd * ux * 0.35, y: oy - vEnd * vy * 0.68, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--cat-numbers-ink)" }, "∫ u dv");

      moveHandle(ptHandle, ox + uEnd * ux, oy - vEnd * vy);
      ctx.shape(
        boxLayer,
        "text",
        {
          x: ox + uEnd * ux - 28,
          y: oy - vEnd * vy + Math.min(22, Math.max(14, vEnd * vy - 6)),
          "text-anchor": "end",
          "font-size": 12,
          "font-weight": 800,
          fill: "var(--cat-numbers-ink)",
        },
        "(u,v)",
      );

      const uvArea = uEnd * vEnd;
      // v = 0.35 u^2 => int v du = 0.35/3 * u^3, int u dv = 0.7/3 * u^3
      const intVdu = (0.35 / 3) * uEnd ** 3;
      const intUdv = uvArea - intVdu;

      ctx.status(`Rectangle u·v (${fmt(uvArea, 2)}) splits cleanly into ∫ u dv + ∫ v du!`);
      addReadout(ctx, [
        ["Box Area u·v", fmt(uvArea, 3)],
        ["Blue ∫ u dv", fmt(intUdv, 3), "#0284c7"],
        ["Green ∫ v du", fmt(intVdu, 3), "#0f6e56"],
        ["Sum Check", fmt(intUdv + intVdu, 3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Small Box (u=2)", () => {
        b = 2.0;
        ctx.sfx.pop();
        render();
      }, { className: "calc-btn-sky" }),
      ctx.btn("Wide Box (u=3.8)", () => {
        b = 3.8;
        ctx.sfx.chime();
        render();
      }, { className: "calc-btn-mint" }),
    ]);

    render();
  }

  // 10. MS: Infinite Series & Convergence Tests
  function mountInfiniteSeries(ctx) {
    const svg = ctx.svg("Partial sums of harmonic, p-series, and alternating series", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "p2"; // harmonic | p2 | alt
    let N = 12;

    const specs = {
      harmonic: { label: "Σ 1/n (Diverges → ∞)", term: (n) => 1 / n, limit: null, yMax: 4.0 },
      p2: { label: "Σ 1/n² (Converges → π²/6 ≈ 1.645)", term: (n) => 1 / (n * n), limit: (Math.PI * Math.PI) / 6, yMax: 2.2 },
      alt: { label: "Σ (−1)ⁿ⁻¹/n (Converges → ln 2 ≈ 0.693)", term: (n) => (n % 2 === 1 ? 1 : -1) / n, limit: Math.log(2), yMax: 1.4 },
    };

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (k) => 84 + ((k - 1) / 23) * 484; // k in 1..24

    const nHandle = ctx.handle(handleLayer, toPx(N), 344, {
      color: "#0284c7",
      r: 12,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag number of summed terms N" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 84) / 484) * 23) + 1, 1, 24);
          if (next !== N) {
            N = next;
            ctx.sfx.tone(240 + N * 14, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const s = specs[mode];
      const toPy = (y) => 316 - (y / s.yMax) * 240;

      ctx.shape(plotLayer, "rect", { x: 64, y: 46, width: 518, height: 282, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(plotLayer, "line", { x1: 84, y1: 316, x2: 568, y2: 316, stroke: "var(--ink)", "stroke-width": 1.8 });

      if (s.limit !== null) {
        const ly = toPy(s.limit);
        ctx.shape(plotLayer, "line", { x1: 84, y1: ly, x2: 568, y2: ly, stroke: "#0f6e56", "stroke-width": 2.5, "stroke-dasharray": "7 5" });
        ctx.shape(plotLayer, "text", { x: 560, y: ly - 8, "text-anchor": "end", "font-size": 12.5, "font-weight": 900, fill: "var(--accent)" }, `Limit ≈ ${fmt(s.limit, 3)}`);
      }

      let sum = 0;
      const pts = [];
      for (let k = 1; k <= N; k++) {
        const a = s.term(k);
        sum += a;
        const px = toPx(k);
        const py = clamp(toPy(sum), 54, 316);
        pts.push([px, py]);
        ctx.shape(plotLayer, "rect", {
          x: px - 7,
          y: py,
          width: 14,
          height: Math.max(2, 316 - py),
          rx: 3,
          fill: mode === "harmonic" ? "#fecaca" : "#bae6fd",
          stroke: mode === "harmonic" ? "#dc2626" : "#0284c7",
          "stroke-width": 1.4,
        });
      }
      if (pts.length > 1) {
        ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#d97706", "stroke-width": 3 });
      }

      ctx.shape(plotLayer, "line", { x1: 84, y1: 344, x2: 568, y2: 344, stroke: "var(--line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(plotLayer, "text", { x: 88, y: 70, "font-size": 14, "font-weight": 900, fill: mode === "harmonic" ? "var(--warn-ink)" : "var(--accent)" }, s.label);

      moveHandle(nHandle, toPx(N), 344);

      ctx.status(
        mode === "harmonic"
          ? `Harmonic Σ 1/n keeps climbing slowly forever — even though 1/n → 0!`
          : `Partial sum S_${N} = ${fmt(sum, 4)} settles toward ${fmt(s.limit, 4)}!`,
      );
      addReadout(ctx, [
        ["Terms N", `${N} / 24`],
        ["Last Term aₙ", fmt(s.term(N), 4)],
        ["Partial Sum Sₙ", fmt(sum, 4), mode === "harmonic" ? "#dc2626" : "#0284c7"],
        ["Limit", s.limit === null ? "+∞ (Diverges)" : fmt(s.limit, 4), "#0f6e56"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "harmonic", label: "Σ 1/n" },
          { value: "p2", label: "Σ 1/n²" },
          { value: "alt", label: "Σ (−1)ⁿ⁻¹/n" },
        ],
        mode,
        (m) => {
          mode = m;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("+ 4 Terms", () => {
        N = Math.min(24, N + 4);
        ctx.sfx.chime();
        render();
      }, { className: "calc-btn-mint" }),
      ctx.btn("Reset N=4", () => {
        N = 4;
        ctx.sfx.pop();
        render();
      }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 10b. MS: Disk & Washer Solids of Revolution
  function mountDiskWasherRevolution(ctx) {
    const svg = ctx.svg("3D isometric disk and washer solids of revolution", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "disk"; // disk | washer
    let N = 8;
    let probeX = 1.65;

    // Outer radius R(x) and inner radius r(x) on [0, 3], strictly R(x) > r(x) >= 0
    const Rfn = (x) => 0.72 + 0.42 * x;
    const rfn = (x) => (mode === "washer" ? 0.34 + 0.18 * x : 0);

    const solidLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    // Axis along x in [0, 3]: tilted slightly for 3D depth
    const ox = 112;
    const oy = 232;
    const xPx = 136; // 3 units -> 408px
    const yTilt = -12; // slight upward perspective
    const rScale = 52; // 1 radius unit -> 52px vertical semi-axis
    const ellipX = 0.34; // foreshortening ratio for horizontal radius of ellipse

    const axisPt = (x) => [ox + x * xPx, oy + x * yTilt];

    const xHandle = ctx.handle(handleLayer, ...axisPt(probeX), {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag slice position x along the axis of revolution" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - ox) / xPx) * 20) / 20, 0.1, 2.9);
          if (next !== probeX) {
            probeX = next;
            ctx.sfx.tone(220 + probeX * 70, 0.05);
            render();
          }
        },
      },
    });

    function exactVolume() {
      // Exact integral of pi*(R(x)^2 - r(x)^2) on [0, 3] via fine Simpson
      const steps = 120;
      const h = 3.0 / steps;
      let sum = 0;
      for (let i = 0; i <= steps; i++) {
        const xv = i * h;
        const w = i === 0 || i === steps ? 1 : i % 2 === 1 ? 4 : 2;
        const val = Math.PI * (Math.pow(Rfn(xv), 2) - Math.pow(rfn(xv), 2));
        sum += w * val;
      }
      return (h / 3) * sum;
    }

    function render() {
      solidLayer.replaceChildren();

      ctx.shape(solidLayer, "rect", { x: 32, y: 34, width: 576, height: 330, rx: 18, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.8 });

      // Central revolution axis line
      const [ax0, ay0] = axisPt(-0.2);
      const [ax1, ay1] = axisPt(3.2);
      ctx.shape(solidLayer, "line", { x1: ax0, y1: ay0, x2: ax1, y2: ay1, stroke: "var(--calc-line-strong)", "stroke-width": 2, "stroke-dasharray": "6 4" });

      const dx = 3.0 / N;
      const activeIdx = clamp(Math.floor(probeX / dx), 0, N - 1);
      let riemannVol = 0;

      for (let i = 0; i < N; i++) {
        const xLeft = i * dx;
        const xMid = (i + 0.5) * dx;
        const xRight = (i + 1) * dx;
        const R = Rfn(xMid);
        const r = rfn(xMid);
        riemannVol += Math.PI * Math.max(0, R * R - r * r) * dx;

        const isSel = i === activeIdx;
        const [cxL, cyL] = axisPt(xLeft);
        const [cxR, cyR] = axisPt(xRight);
        const ry = Math.max(4, R * rScale);
        const rx = Math.max(2, ry * ellipX);

        const bodyFill = isSel ? "var(--calc-amber-bg)" : i % 2 === 0 ? "var(--calc-sky-bg)" : "var(--calc-mint-bg)";
        const rimStroke = isSel ? "var(--calc-ink-amber)" : "var(--calc-ink-blue)";

        // Cylinder side shell connecting left & right ellipse top/bottom tangents
        ctx.shape(solidLayer, "polygon", {
          points: `${cxL},${cyL - ry} ${cxR},${cyR - ry} ${cxR},${cyR + ry} ${cxL},${cyL + ry}`,
          fill: bodyFill,
          "fill-opacity": isSel ? 0.92 : 0.65,
          stroke: rimStroke,
          "stroke-width": isSel ? 2 : 1.1,
        });

        // Front cap ellipse at xRight
        ctx.shape(solidLayer, "ellipse", {
          cx: cxR,
          cy: cyR,
          rx,
          ry,
          fill: isSel ? "var(--calc-amber-bg)" : "var(--calc-sky-bg)",
          "fill-opacity": isSel ? 0.95 : 0.72,
          stroke: rimStroke,
          "stroke-width": isSel ? 2.4 : 1.3,
        });

        // Inner hole ellipse in Washer mode
        if (mode === "washer" && r > 0.02) {
          const iry = Math.max(2, r * rScale);
          const irx = Math.max(1.5, iry * ellipX);
          ctx.shape(solidLayer, "ellipse", {
            cx: cxR,
            cy: cyR,
            rx: irx,
            ry: iry,
            fill: "var(--calc-panel)",
            stroke: isSel ? "var(--calc-ink-crimson)" : "var(--calc-ink-violet)",
            "stroke-width": isSel ? 2 : 1.2,
          });
        }
      }

      // Highlight R and r radius indicators on active slice
      const midSel = (activeIdx + 0.5) * dx;
      const Rsel = Rfn(midSel);
      const rsel = rfn(midSel);
      const [sx, sy] = axisPt((activeIdx + 1) * dx);
      ctx.shape(solidLayer, "line", { x1: sx, y1: sy, x2: sx, y2: sy - Rsel * rScale, stroke: "var(--calc-ink-teal)", "stroke-width": 3 });
      ctx.shape(solidLayer, "text", { x: sx + 8, y: sy - Rsel * rScale * 0.65, "font-size": 12.5, "font-weight": 900, fill: "var(--calc-ink-teal)" }, `R=${fmt(Rsel, 2)}`);
      if (mode === "washer") {
        ctx.shape(solidLayer, "line", { x1: sx - 5, y1: sy, x2: sx - 5, y2: sy - rsel * rScale, stroke: "var(--calc-ink-crimson)", "stroke-width": 2.8 });
        ctx.shape(solidLayer, "text", { x: sx - 44, y: sy - rsel * rScale * 0.55, "font-size": 12, "font-weight": 900, fill: "var(--calc-ink-crimson)" }, `r=${fmt(rsel, 2)}`);
      }

      const sliceVol = Math.PI * Math.max(0, Rsel * Rsel - rsel * rsel) * dx;
      const exactVol = exactVolume();
      ctx.shape(solidLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--calc-ink)" }, mode === "disk" ? `Disk Method: Σ π·R(x)² Δx  (${N} slices)` : `Washer Method: Σ π·(R(x)² − r(x)²) Δx  (${N} slices)`);

      moveHandle(xHandle, ...axisPt(probeX));

      ctx.status(
        mode === "disk"
          ? `${N} solid disks sum to ${fmt(riemannVol, 2)} (exact cone frustum ${fmt(exactVol, 2)})!`
          : `${N} hollow washers subtract πr² out of each slice → sum ${fmt(riemannVol, 2)} (exact ${fmt(exactVol, 2)})!`,
      );
      addReadout(ctx, [
        ["Active Slice ΔV", fmt(sliceVol, 3), "var(--calc-ink-amber)"],
        [`Sum (${N} slices)`, fmt(riemannVol, 3), "var(--calc-ink-blue)"],
        ["Exact ∫ π(R²−r²)dx", fmt(exactVol, 3), "var(--calc-ink-teal)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "disk", label: "Disk (y=0)" },
          { value: "washer", label: "Washer (Hole)" },
        ],
        mode,
        (v) => {
          mode = v;
          ctx.sfx.whoosh();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "4", label: "4 Slices" },
          { value: "8", label: "8" },
          { value: "16", label: "16" },
          { value: "32", label: "32" },
        ],
        String(N),
        (v) => {
          N = Number(v);
          ctx.sfx.chime();
          render();
        },
      ),
    ]);

    render();
  }

  // 11. PhD: Riemann vs Lebesgue Horizontal Slicing
  function mountRiemannVsLebesgue(ctx) {
    const svg = ctx.svg("Riemann vertical slicing versus Lebesgue horizontal measure slicing", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "lebesgue"; // riemann | lebesgue
    let probeY = 1.6;

    // Two-hump smooth function on [0, 4]
    const f = (x) => 1.5 + 1.1 * Math.sin(x * 1.6) + 0.4 * Math.cos(x * 3.1);
    const toPx = (x) => 84 + (x / 4.0) * 476;
    const toPy = (y) => 332 - (y / 3.4) * 260;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const yHandle = ctx.handle(handleLayer, 84, toPy(probeY), {
      color: "#6d28d9",
      r: 13,
      label: "",
      pulse: true,
      attrs: { "aria-label": "Drag horizontal slice height y" },
      onDrag: {
        onMove: (_, py) => {
          const next = clamp(Math.round(((332 - py) / 260) * 3.4 * 10) / 10, 0.2, 3.0);
          if (next !== probeY) {
            probeY = next;
            ctx.sfx.tone(260 + probeY * 90, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 74, y: 50, width: 496, height: 288, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line)" });

      // Samples for both slices and level set measure
      const samples = 240;
      let riemannSum = 0;
      if (mode === "riemann") {
        const n = 10;
        const dx = 4.0 / n;
        for (let i = 0; i < n; i++) {
          const ym = f((i + 0.5) * dx);
          riemannSum += ym * dx;
          ctx.shape(plotLayer, "rect", {
            x: toPx(i * dx) + 1,
            y: toPy(ym),
            width: (dx / 4.0) * 476 - 2,
            height: 332 - toPy(ym),
            fill: "#bae6fd",
            "fill-opacity": 0.72,
            stroke: "#0284c7",
            "stroke-width": 1.6,
          });
        }
      } else {
        // Horizontal Lebesgue strips
        const levels = 10;
        const dy = 3.1 / levels;
        for (let k = 0; k < levels; k++) {
          const yLow = k * dy;
          const yMid = (k + 0.5) * dy;
          // Find intervals where f(x) >= yMid
          let inRun = false;
          let runStart = 0;
          for (let i = 0; i <= samples; i++) {
            const x = (i / samples) * 4.0;
            const above = i < samples && f(x) >= yMid;
            if (above && !inRun) {
              inRun = true;
              runStart = x;
            } else if (!above && inRun) {
              inRun = false;
              ctx.shape(plotLayer, "rect", {
                x: toPx(runStart),
                y: toPy(yLow + dy),
                width: Math.max(2, toPx(x) - toPx(runStart)),
                height: (dy / 3.4) * 260 - 1,
                fill: "#ddd6fe",
                "fill-opacity": 0.78,
                stroke: "#6d28d9",
                "stroke-width": 1.2,
              });
            }
          }
        }
      }

      // Compute exact integral & level set measure mu({f > probeY})
      let exactInt = 0;
      let levelMeasure = 0;
      const step = 4.0 / samples;
      for (let i = 0; i < samples; i++) {
        const yv = f((i + 0.5) * step);
        exactInt += yv * step;
        if (yv > probeY) levelMeasure += step;
      }

      // Curve
      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const xv = (i / 100) * 4.0;
        pts.push([toPx(xv), toPy(f(xv))]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 4 });

      // Probe level line at y = probeY
      const pyProbe = toPy(probeY);
      ctx.shape(plotLayer, "line", { x1: 84, y1: pyProbe, x2: 560, y2: pyProbe, stroke: "#6d28d9", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
      ctx.shape(plotLayer, "text", { x: 54, y: pyProbe + 4, "text-anchor": "end", "font-size": 12.5, "font-weight": 900, fill: "var(--violet)" }, "y");
      ctx.shape(plotLayer, "rect", { x: 356, y: 58, width: 204, height: 28, rx: 10, fill: "var(--surface)", stroke: "#6d28d9", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "text", { x: 458, y: 76, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--violet)" }, `μ({f > ${fmt(probeY, 1)}}) = ${fmt(levelMeasure, 2)}`);

      moveHandle(yHandle, 84, pyProbe);

      ctx.status(
        mode === "lebesgue"
          ? `Lebesgue slices horizontally by y — measuring {x : f(x) > y}!`
          : `Riemann slices vertically along x (sum ≈ ${fmt(riemannSum, 2)}).`,
      );
      addReadout(ctx, [
        ["Slicing Style", mode === "lebesgue" ? "Lebesgue (dy)" : "Riemann (dx)", "#6d28d9"],
        ["Probe Level y", fmt(probeY, 1)],
        ["Measure μ({f > y})", fmt(levelMeasure, 2), "#6d28d9"],
        ["Integral ∫ f", fmt(exactInt, 2), "#0f6e56"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "riemann", label: "Riemann (dx)" },
          { value: "lebesgue", label: "Lebesgue (dy)" },
        ],
        mode,
        (m) => {
          mode = m;
          render();
        },
      ),
    ]);

    render();
  }

  // 12. PhD: Euler-Lagrange Brachistochrone / Variational Path
  function mountEulerLagrange(ctx) {
    const svg = ctx.svg("Variational calculus brachistochrone curve minimizing gravity descent time", "0 0 640 400");
    ctx.stage.append(svg);

    // Start (0, 3.0) -> End (4.0, 0.0), drag midpoint control (xm, ym)
    let xm = 1.6;
    let ym = 1.2;

    const toPx = (x) => 92 + x * 116;
    const toPy = (y) => 332 - y * 86;

    // Straight line baseline time from (0,3) to (4,0): L=5, avg speed -> 2*5 / sqrt(2*9.8*3)
    const g = 9.8;
    function pathPoints(mx, my) {
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const s = i / 40;
        const x = (1 - s) ** 2 * 0 + 2 * (1 - s) * s * mx + s ** 2 * 4.0;
        const y = (1 - s) ** 2 * 3.0 + 2 * (1 - s) * s * my + s ** 2 * 0.0;
        pts.push([x, clamp(y, 0.0, 3.0)]);
      }
      return pts;
    }

    function descentTime(pts) {
      let totalT = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[i + 1];
        const ds = Math.hypot(x2 - x1, y2 - y1);
        const drop1 = Math.max(0.01, 3.0 - y1);
        const drop2 = Math.max(0.01, 3.0 - y2);
        const vAvg = 0.5 * (Math.sqrt(2 * g * drop1) + Math.sqrt(2 * g * drop2));
        totalT += ds / Math.max(0.25, vAvg);
      }
      return totalT;
    }

    const straightPts = pathPoints(2.0, 1.5);
    const straightTime = descentTime(straightPts);
    // Approximate cycloid control point
    const cycloPts = pathPoints(1.15, 0.45);
    const cycloTime = descentTime(cycloPts);

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const midHandle = ctx.handle(handleLayer, toPx(xm), toPy(ym), {
      color: "#d97706",
      r: 14,
      label: "✦",
      pulse: true,
      attrs: { "aria-label": "Drag path bend handle to minimize descent time" },
      onDrag: {
        onMove: (px, py) => {
          xm = clamp(Math.round(((px - 92) / 116) * 20) / 20, 0.6, 3.2);
          ym = clamp(Math.round(((332 - py) / 86) * 20) / 20, 0.25, 2.6);
          const T = descentTime(pathPoints(xm, ym));
          ctx.sfx.tone(520 - T * 180, 0.05);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 76, y: 50, width: 492, height: 292, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line)" });

      // Straight ramp reference
      ctx.shape(plotLayer, "line", { x1: toPx(0), y1: toPy(3), x2: toPx(4), y2: toPy(0), stroke: "#94a3b8", "stroke-width": 2.5, "stroke-dasharray": "6 5" });
      // Cycloid reference
      ctx.shape(plotLayer, "path", {
        d: pathFromPoints(cycloPts.map(([x, y]) => [toPx(x), toPy(y)])),
        fill: "none",
        stroke: "#0f6e56",
        "stroke-width": 2.5,
        "stroke-dasharray": "4 4",
        opacity: 0.7,
      });

      const curPts = pathPoints(xm, ym);
      const curT = descentTime(curPts);
      const beatStraight = curT < straightTime - 0.02;

      ctx.shape(plotLayer, "path", {
        d: pathFromPoints(curPts.map(([x, y]) => [toPx(x), toPy(y)])),
        fill: "none",
        stroke: beatStraight ? "#0f6e56" : "#dc2626",
        "stroke-width": 5,
        "stroke-linecap": "round",
      });

      ctx.shape(plotLayer, "circle", { cx: toPx(0), cy: toPy(3), r: 7, fill: "#0284c7" });
      ctx.shape(plotLayer, "circle", { cx: toPx(4), cy: toPy(0), r: 7, fill: "#15803d" });

      moveHandle(midHandle, toPx(xm), toPy(ym));
      const bendY = toPy(ym);
      ctx.shape(
        plotLayer,
        "text",
        {
          x: toPx(xm),
          y: bendY > 290 ? bendY - 30 : bendY + 34,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          fill: "#b45309",
        },
        "bend",
      );

      ctx.status(
        beatStraight
          ? `⚡ Steep early dip wins! Curve beats line (${fmt(curT, 2)}s < ${fmt(straightTime, 2)}s)!`
          : `Drag gold bend down-left — steep drop beats straight!`,
        beatStraight ? "good" : "",
      );
      addReadout(ctx, [
        ["Your Path Time", `${fmt(curT, 3)} s`, beatStraight ? "#15803d" : "#dc2626"],
        ["Straight Line", `${fmt(straightTime, 3)} s`],
        ["Cycloid Target", `${fmt(cycloTime, 3)} s`, "#0f6e56"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Straight Line", () => {
        xm = 2.0;
        ym = 1.5;
        ctx.sfx.pop();
        render();
      }, { className: "calc-btn-sky" }),
      ctx.btn("⚡ Cycloid Curve", () => {
        xm = 1.15;
        ym = 0.45;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  StemStudio.create({
    id: "calculus",
    title: "Calculus · Change Playground",
    icon: "🎢",
    subtitle: "From toy car speeds to Fundamental Theorem, series, and variational paths.",
    help: "Drag curves, fill rain buckets, spin nested chain-rule gears, and reshape a brachistochrone curve!",
    chapters: [
      {
        id: "car-speedometer",
        tier: "3-6",
        icon: "🚗",
        title: "Toy Car Speedometer",
        prompt: "Drag the toy car along the hill — watch the slope and speedometer climb together!",
        speech: {
          en: "Drive the car up the curved road and watch the speedometer climb as the hill gets steeper!",
          fr: "Fais grimper la voiture sur la pente et regarde le compteur accélérer quand la colline devient raide !",
          zh: "沿着弯曲的斜坡开动小汽车，山坡越陡，速度表指针转得越快！",
          yue: "沿住彎曲嘅斜坡推郁架車仔，山坡越斜，速度錶就會跳得越快！",
        },
        biggerIdea: {
          summary:
            "On a distance-versus-time graph s(t) = t²/2, how steep the curve tilts at any instant is the car's exact speed v(t) = t.",
          formula: "ds/dt = v(t) = t",
          note: "Flat curve means parked (0 m/s); steep curve means zooming fast!",
        },
        mount: (ctx) => mountCarSpeedometer(wrapCtx(ctx)),
      },
      {
        id: "rain-bucket-integrator",
        tier: "3-6",
        icon: "💧",
        title: "Rain-Bucket Integrator",
        prompt: "Add rain buckets under the speed line and drag T to measure total distance!",
        speech: {
          en: "Stack narrow rain buckets under the speed ramp to add up the total distance traveled!",
          fr: "Empile des seaux de pluie sous la courbe de vitesse pour mesurer toute la distance parcourue !",
          zh: "在速度曲线下面摆满小雨桶，把每一小段路程加起来就是总距离！",
          yue: "喺速度曲線下面放滿細雨桶，將每一小段路程加埋一齊就係總距離！",
        },
        biggerIdea: {
          summary:
            "Distance equals speed × time. When speed changes steadily, slicing time into many thin buckets and summing their areas recovers exact distance.",
          formula: "Distance ≈ Σ v(tᵢ) Δt",
          note: "Try switching from 2 buckets to 16 buckets and watch the corners fill in cleanly.",
        },
        mount: (ctx) => mountRainBuckets(wrapCtx(ctx)),
      },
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
          summary:
            "Average speed over [t, t+h] is the secant slope [f(t+h) − f(t)]/h. Taking the limit as h → 0 defines the instantaneous derivative f'(t).",
          formula: "f'(t) = lim_{h→0} [f(t + h) − f(t)] / h",
          note: "Notice you can approach from either h > 0 or h < 0!",
        },
        mount: (ctx) => mountSecantLimit(wrapCtx(ctx)),
      },
      {
        id: "area-changing-rate",
        tier: "7-12",
        icon: "📐",
        title: "Area Under a Changing Rate",
        prompt: "Drag time T along v(t) = t — see why triangular area equals T²/2!",
        speech: {
          en: "Pull the time handle across and watch the shaded speed triangle grow into half of T squared!",
          fr: "Déplace le curseur du temps et regarde l'aire du triangle de vitesse grandir comme T²/2 !",
          zh: "拖动时间 T，速度曲线下的三角形面积正好等于二分之一 T 的平方！",
          yue: "拉動時間 T，速度線下面個三角形面積啱啱等於一半 T 平方！",
        },
        biggerIdea: {
          summary:
            "Because the triangle has base T and height T, its shaded area is ½·T·T = T²/2 — giving the antiderivative of t directly from geometry!",
          formula: "∫₀ᵀ t dt = T² / 2",
          note: "Differentiating T²/2 gives T right back!",
        },
        mount: (ctx) => mountAreaChangingRate(wrapCtx(ctx)),
      },
      {
        id: "chain-rule-gears",
        tier: "hs",
        icon: "⚙️",
        title: "Chain Rule Nested Gears",
        prompt: "Spin input gear x — watch inner rate g'(x) and outer rate f'(u) multiply!",
        speech: {
          en: "Turn the first gear and watch how nested gear ratios multiply through the chain rule!",
          fr: "Fais tourner le premier engrenage et regarde les rapports de vitesse se multiplier par la règle en chaîne !",
          zh: "转动第一个齿轮，嵌套齿轮的转速比相乘，这就是微积分的链式法则！",
          yue: "轉動第一個齒輪，嵌套齒輪嘅轉速比例相乘，呢個就係微積分嘅鏈式法則！",
        },
        biggerIdea: {
          summary:
            "When u = g(x) drives y = f(u), a tiny nudge dx changes u by g'(x)dx, which in turn changes y by f'(u)·g'(x)dx.",
          formula: "(f ∘ g)'(x) = f'(g(x)) · g'(x)",
          note: "Try doubling either gear ratio and watch the total output speed double instantly.",
        },
        mount: (ctx) => mountChainRuleGears(wrapCtx(ctx)),
      },
      {
        id: "optimization-arena",
        tier: "hs",
        icon: "🛟",
        title: "Optimization Arena (Snell's Law)",
        prompt: "Drag shoreline crossing x to rescue the swimmer fastest — watch dT/dx reach 0!",
        speech: {
          en: "Find the quickest path across fast sand and slow water by balancing the crossing angle!",
          fr: "Trouve le trajet le plus rapide entre le sable rapide et l'eau lente en annulant la dérivée !",
          zh: "拖动海滩入水点，在跑得快的沙滩和游得慢的海水之间找到耗时最短的最佳路线！",
          yue: "拖動沙灘落水點，喺跑得快嘅沙灘同游得慢嘅海水之間搵出最快救人路線！",
        },
        biggerIdea: {
          summary:
            "Running farther on fast sand saves more time than cutting straight into slow water — up to the exact point where dT/dx = 0, which reproduces Snell's Law of refraction!",
          formula: "sin θ₁ / v₁ = sin θ₂ / v₂   (dT/dx = 0)",
          note: "Light rays bend at glass and water surfaces for the exact same time-minimizing reason!",
        },
        mount: (ctx) => mountOptimizationArena(wrapCtx(ctx)),
      },
      {
        id: "euler-compound-e",
        tier: "hs",
        icon: "🌱",
        title: "Compound Growth & Euler's e",
        prompt: "Step compounding periods n → ∞ on the 100% growth jar and drag x on y = eˣ!",
        speech: {
          en: "Compound your growth faster and faster until it settles at Euler's number e, where height always equals slope!",
          fr: "Compose la croissance de plus en plus souvent jusqu'à découvrir le nombre e d'Euler, où la pente égale la hauteur !",
          zh: "把复利次数不断调细，见证增长率趋近欧拉常数 e，而且曲线高度永远等于斜率！",
          yue: "將複利次數越分越細，睇住增長逼近歐拉常數 e，而且曲線高度永遠等於斜率！",
        },
        biggerIdea: {
          summary:
            "Doubling your money once a year gives 2, but splitting that 100% interest into smaller and smaller moments climbs smoothly toward e ≈ 2.71828 — the unique base whose curve grows at its own height.",
          formula: "e = lim_{n→∞} (1 + 1/n)ⁿ ≈ 2.71828,   d/dx (eˣ) = eˣ",
          note: "Drag x along y = eˣ to check that the amber tangent slope always matches the teal height!",
        },
        mount: (ctx) => mountEulerCompoundE(wrapCtx(ctx)),
      },
      {
        id: "ftc-live",
        tier: "ug",
        icon: "🔗",
        title: "Fundamental Theorem of Calculus",
        prompt: "Drag x — watch height f(x) above equal tangent slope F'(x) below!",
        speech: {
          en: "Watch area accumulation and differentiation undo each other in real time!",
          fr: "Observe l'aire cumulée et la dérivée s'inverser exactement en temps réel !",
          zh: "同时观察上方积分面积和下方函数斜率，见证微积分基本定理把它们连成一体！",
          yue: "同時睇住上面積分面積同下面函數斜率，見證微積分基本定理點樣將兩者連埋一齊！",
        },
        biggerIdea: {
          summary:
            "The rate at which accumulated area F(x) = ∫₀ˣ f(t)dt grows at x equals the height f(x) of the new slice being added: F'(x) = f(x).",
          formula: "d/dx ∫₀ˣ f(t) dt = f(x)",
          note: "Notice where f(t) dips negative: area cancels and F(x) slopes downward!",
        },
        mount: (ctx) => mountFundamentalTheorem(wrapCtx(ctx)),
      },
      {
        id: "quadrature-comparator",
        tier: "ug",
        icon: "📏",
        title: "Quadrature Comparator",
        prompt: "Compare Left, Midpoint, Trapezoid, and Simpson rules on a curved integral!",
        speech: {
          en: "Compare rectangles, trapezoids, and parabolas to see why Simpson's rule hits quadratic areas exactly!",
          fr: "Compare rectangles, trapèzes et paraboles pour voir pourquoi la méthode de Simpson est exacte ici !",
          zh: "比较左端点、中点、梯形和辛普森抛物线求积法，看高精度数值积分如何消除误差！",
          yue: "比較左端點、中點、梯形同辛普森法，睇下高階數值積分點樣消滅誤差！",
        },
        biggerIdea: {
          summary:
            "Left sums converge as O(1/n); Midpoint and Trapezoid reach O(1/n²); Simpson fits quadratics across triples and reaches O(1/n⁴) — exact for every parabola!",
          formula: "S = (h/3)[f(x₀) + 4f(x₁) + f(x₂)]",
          note: "Switch to Simpson even at n = 2 and inspect the zero-error readout!",
        },
        mount: (ctx) => mountQuadratureComparator(wrapCtx(ctx)),
      },
      {
        id: "mean-value-theorem-car",
        tier: "ug",
        icon: "🚗",
        title: "Mean Value Theorem Hunter",
        prompt: "Drive car c along the road between a and b until its tangent matches the average secant slope!",
        speech: {
          en: "Slide the car along the smooth hill until its speedometer slope runs perfectly parallel to the secant line!",
          fr: "Déplace la voiture sur la courbe jusqu'à ce que sa tangente soit parallèle à la sécante !",
          zh: "在端点之间移动小汽车，找到瞬间斜率恰好等于平均斜率的中值点！",
          yue: "喺兩個端點之間推郁架車仔，搵出瞬時斜率啱啱等於平均斜率嘅中值點！",
        },
        biggerIdea: {
          summary:
            "If you drive smoothly from a to b with some average speed, at least one moment c in between MUST have your exact speedometer reading equal to that average speed.",
          formula: "∃ c ∈ (a, b) :  f'(c) = [f(b) − f(a)] / (b − a)",
          note: "Try Rolle's Level on the Arch Hill: when f(a) = f(b), the car finds a flat peak where f'(c) = 0!",
        },
        mount: (ctx) => mountMeanValueTheoremCar(wrapCtx(ctx)),
      },
      {
        id: "integration-by-parts",
        tier: "ms",
        icon: "🧩",
        title: "Integration by Parts Swap",
        prompt: "Drag (u, v) along the curve — split rectangle u·v into ∫ u dv and ∫ v du!",
        speech: {
          en: "Split a rectangle cleanly along a curve to see why integration by parts trades one integral for an easier one!",
          fr: "Partage le rectangle le long d'une courbe pour voir l'intégration par parties échanger deux aires !",
          zh: "沿曲线把矩形分成蓝绿两块，一眼看懂分部积分公式其实就是面积拼图！",
          yue: "沿住曲線將長方形分成藍綠兩塊，一眼睇明分部積分其實係面積拼圖！",
        },
        biggerIdea: {
          summary:
            "Tracing a smooth path (u(t), v(t)) from (0,0) divides the bounding rectangle of area u·v into two complementary regions: ∫ u dv and ∫ v du.",
          formula: "∫ u dv = u·v − ∫ v du",
          note: "This geometric area identity needs zero memorization once you see the rectangle!",
        },
        mount: (ctx) => mountIntegrationByParts(wrapCtx(ctx)),
      },
      {
        id: "infinite-series",
        tier: "ms",
        icon: "♾️",
        title: "Infinite Series & Convergence",
        prompt: "Add terms up to N = 24 — contrast divergent Σ 1/n with convergent Σ 1/n² and alternating Σ (−1)ⁿ⁻¹/n!",
        speech: {
          en: "Watch the harmonic series climb forever while the p-series and alternating series settle smoothly to a limit!",
          fr: "Regarde la série harmonique diverger pendant que la série 1/n² et la série alternée convergent !",
          zh: "对比发散的调和级数与收敛的平方倒数级数、交错级数，看无穷项如何决定总和命运！",
          yue: "對比發散嘅調和級數同收斂嘅平方倒數級數、交錯級數，睇下無窮項點樣決定總和！",
        },
        biggerIdea: {
          summary:
            "Terms shrinking to zero (aₙ → 0) is necessary for convergence, but NOT sufficient: Σ 1/n diverges logarithmically, while Σ 1/n² converges to π²/6 and alternating Σ (−1)ⁿ⁻¹/n converges to ln 2.",
          formula: "Σ 1/n = ∞,   Σ 1/n² = π²/6,   Σ (−1)ⁿ⁻¹/n = ln 2",
          note: "Notice how alternating terms bounce above and below ln 2 in tightening brackets!",
        },
        mount: (ctx) => mountInfiniteSeries(wrapCtx(ctx)),
      },
      {
        id: "disk-washer-revolution",
        tier: "ms",
        icon: "🥣",
        title: "Disk & Washer Solids of Revolution",
        prompt: "Spin a curve into 3D disks or hollow washers — drag x to inspect a slice and add more slices!",
        speech: {
          en: "Spin the curves around the axis to build 3D disks and hollow washers, then sum every slice's volume!",
          fr: "Fais tourner les courbes autour de l'axe pour empiler des disques ou des rondelles et calculer le volume !",
          zh: "把曲线绕轴旋转成三维圆盘和空心垫圈，累加切片体积逼近旋转体体积！",
          yue: "將曲線圍住軸心轉出立體圓盤同空心墊圈，將每一片體積加埋逼近旋轉體體積！",
        },
        biggerIdea: {
          summary:
            "Spinning a curve around an axis turns every thin vertical strip into a flat coin (a disk) or a ring with a hole (a washer). Adding up π(R² − r²)Δx slices gives the full 3D volume!",
          formula: "V = ∫₀³ π (R(x)² − r(x)²) dx",
          note: "Increase N from 4 to 32 slices to watch the stepped stack smooth out toward the exact integral!",
        },
        mount: (ctx) => mountDiskWasherRevolution(wrapCtx(ctx)),
      },
      {
        id: "riemann-vs-lebesgue",
        tier: "phd",
        icon: "📊",
        title: "Riemann vs Lebesgue Slicing",
        prompt: "Toggle vertical dx vs horizontal dy slicing and drag y to measure {x : f(x) > y}!",
        speech: {
          en: "Flip between vertical domain slices and horizontal level-set slices in Lebesgue integration!",
          fr: "Bascule entre le découpage vertical de Riemann et les tranches horizontales de Lebesgue !",
          zh: "在黎曼竖直切分和勒贝格水平值域分层之间切换，测量水平集的测度长度！",
          yue: "喺黎曼豎直切分同勒貝格水平分層之間切換，量度水平集嘅測度長度！",
        },
        biggerIdea: {
          summary:
            "Riemann partitions the x-domain; Lebesgue partitions the y-range and integrates level-set measures ∫₀^∞ μ({x : f(x) > y}) dy — unlocking integration over arbitrary measure spaces.",
          formula: "∫ f dμ = ∫₀^∞ μ({x : f(x) > y}) dy",
          note: "Notice how high y-slices break into two disjoint intervals across the double hump!",
        },
        mount: (ctx) => mountRiemannVsLebesgue(wrapCtx(ctx)),
      },
      {
        id: "euler-lagrange-path",
        tier: "phd",
        icon: "🎢",
        title: "Euler-Lagrange Brachistochrone",
        prompt: "Drag the path bend to beat the straight ramp — discover the fastest gravity descent curve!",
        speech: {
          en: "Bend the slide downward early to build speed fast and beat the straight line in the brachistochrone race!",
          fr: "Courbe la glissière vers le bas au départ pour gagner de la vitesse et battre la ligne droite !",
          zh: "把滑道起点弯得更陡峭，让小球提前加速，在最速降线竞赛中击败直线坡道！",
          yue: "將滑梯起點彎得更斜，等波仔提早加速，喺最速降線比賽入面贏過直線！",
        },
        biggerIdea: {
          summary:
            "Minimizing descent time T[y] = ∫ √(1 + y'²) / √(2g(y₀ − y)) dx via the Euler-Lagrange equation yields an inverted cycloid — NOT a straight line!",
          formula: "d/dx (∂L/∂y') − ∂L/∂y = 0  ⇒  Cycloid",
          note: "This variational principle launched classical mechanics and optimal control!",
        },
        mount: (ctx) => mountEulerLagrange(wrapCtx(ctx)),
      },
    ],
  });

  document.title = "Calculus · Change Playground · Baby Apps";
})();
