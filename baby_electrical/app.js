/* Power & Signal Lab — 68 interactive Electrical Engineering chapters across 8 units (Ages 3–6 to PhD + Extra). */
(() => {
  const S = window.StemStudio;
  const E = window.StemEngines || {};
  const C = E.common || {};

  const clamp = (v, lo, hi) => (C.clamp ? C.clamp(v, lo, hi) : Math.max(lo, Math.min(hi, v)));
  const fmt = (v, d = 2) => (C.fmt ? C.fmt(v, d) : Number.isFinite(v) ? v.toFixed(d) : "0");
  const safeDiv = (n, d, fb = 0) => (C.safeDiv ? C.safeDiv(n, d, fb) : d === 0 || !Number.isFinite(n / d) ? fb : n / d);

  function addReadout(ctx, rows) {
    if (C.readout) {
      C.readout(ctx, rows);
      return;
    }
    ctx.readout.replaceChildren();
    for (const [label, value, color] of rows) {
      const valNode = ctx.E("span", { class: "stem-readout-val", text: String(value) });
      if (color) valNode.style.color = color;
      ctx.readout.append(
        ctx.E("div", { class: "stem-readout-row" }, [
          ctx.E("span", { class: "stem-readout-label", text: label }),
          valNode,
        ]),
      );
    }
  }

  function ctrlRow(ctx, nodes) {
    const row = ctx.E("div", { class: "el-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function rafLoop(ctx, fn) {
    if (C.rafLoop) return C.rafLoop(ctx, fn);
    let id = 0;
    let last = performance.now();
    let stopped = false;
    function tick(now) {
      if (stopped) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      fn(dt, now / 1000);
      if (!stopped) id = requestAnimationFrame(tick);
    }
    id = requestAnimationFrame(tick);
    ctx.onCleanup(() => {
      stopped = true;
      cancelAnimationFrame(id);
    });
    return () => {
      stopped = true;
      cancelAnimationFrame(id);
    };
  }

  function moveHandle(g, x, y, opts = {}) {
    if (!g) return g;
    if (C.updateHandle) return C.updateHandle(g, x, y, opts);
    g.querySelectorAll("circle").forEach((c) => {
      c.setAttribute("cx", fmt(x, 1));
      c.setAttribute("cy", fmt(y, 1));
    });
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", fmt(x, 1));
      t.setAttribute("y", fmt(y + 5, 1));
      if (opts.label !== undefined) t.textContent = String(opts.label);
    }
    return g;
  }

  function svgBtn(ctx, parent, ariaLabel, onActivate, childrenBuilder) {
    const g = ctx.shape(parent, "g", {
      class: "el-svg-btn",
      role: "button",
      tabindex: "0",
      "aria-label": ariaLabel,
    });
    if (typeof childrenBuilder === "function") childrenBuilder(g);
    g.addEventListener("click", (e) => {
      e.stopPropagation();
      onActivate(e);
    });
    g.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        onActivate(e);
      }
    });
    return g;
  }

  function makeCanvasStage(ctx, ariaLabel, w = 640, h = 400) {
    const wrap = ctx.E("div", { class: "el-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: w, height: h });
    const svg = ctx.svg(ariaLabel, `0 0 ${w} ${h}`);
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);
    return { wrap, canvas, svg, g2d: canvas.getContext("2d") };
  }

  function solveLinear(A, b) {
    const n = b.length;
    const M = A.map((row, i) => [...row, b[i]]);
    for (let col = 0; col < n; col++) {
      let pivot = col;
      for (let r = col + 1; r < n; r++) {
        if (Math.abs(M[r][col]) > Math.abs(M[pivot][col])) pivot = r;
      }
      if (Math.abs(M[pivot][col]) < 1e-12) return null;
      if (pivot !== col) [M[col], M[pivot]] = [M[pivot], M[col]];
      const div = M[col][col];
      for (let j = col; j <= n; j++) M[col][j] /= div;
      for (let r = 0; r < n; r++) {
        if (r === col) continue;
        const factor = M[r][col];
        for (let j = col; j <= n; j++) M[r][j] -= factor * M[col][j];
      }
    }
    return M.map((row) => (Number.isFinite(row[n]) ? row[n] : 0));
  }

  function wrapCtx(ctx) {
    return {
      ...ctx,
      shape(parent, tag, attrs = {}, text = undefined) {
        const merged = { ...(attrs || {}) };
        if (tag === "text" && merged.fill === undefined) {
          merged.fill = "var(--el-svg-ink)";
        }
        return ctx.shape(parent, tag, merged, text);
      },
    };
  }

  window.BabyElectricalKit = {
    clamp,
    fmt,
    safeDiv,
    addReadout,
    ctrlRow,
    rafLoop,
    moveHandle,
    svgBtn,
    makeCanvasStage,
    solveLinear,
    wrapCtx,
    C,
    CS: E.circuits || {},
    OF: E.fields || {},
    GW: E.graph || {},
  };

  // =========================================================================
  // UNIT 1 (Ages 3–6, Synchronous): Everyday Electricity & Wonder
  // =========================================================================

  // 1.1 (Preserved Ch.0) Static Charge & Balloon Sparks
  function mountStaticFields(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Interactive static electric field", "0 0 640 400");
    ctx.stage.append(svg);

    const state = {
      c1: { x: 200, y: 200, q: 1 },
      c2: { x: 440, y: 200, q: -1 },
      test: { x: 320, y: 120, vx: 0, vy: 0 },
    };

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0b1523", stroke: "#1e293b", "stroke-width": 2 });

    const gridArrows = [];
    for (let gx = 65; gx <= 575; gx += 51) {
      for (let gy = 55; gy <= 345; gy += 48) {
        const line = ctx.shape(svg, "line", {
          x1: gx,
          y1: gy,
          x2: gx + 12,
          y2: gy,
          stroke: "#38bdf8",
          "stroke-width": 2,
          "stroke-linecap": "round",
          opacity: 0.7,
        });
        const head = ctx.shape(svg, "circle", { cx: gx + 12, cy: gy, r: 2.3, fill: "#bae6fd" });
        gridArrows.push({ gx, gy, line, head });
      }
    }

    const sparkPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#fde047", "stroke-width": 4, "stroke-linecap": "round", opacity: 0 });
    const testDot = ctx.shape(svg, "circle", { cx: 320, cy: 120, r: 8, fill: "#4ade80", stroke: "#ffffff", "stroke-width": 2 });

    function fieldAt(x, y) {
      let ex = 0, ey = 0;
      for (const c of [state.c1, state.c2]) {
        const dx = x - c.x;
        const dy = y - c.y;
        const r2 = Math.max(400, dx * dx + dy * dy);
        const r = Math.sqrt(r2);
        const mag = (c.q * 4800) / r2;
        ex += (mag * dx) / r;
        ey += (mag * dy) / r;
      }
      return [ex, ey];
    }

    const h1 = ctx.handle(svg, state.c1.x, state.c1.y, {
      color: "#ef4444",
      r: 20,
      hitR: 30,
      label: "+",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          state.c1.x = clamp(px, 60, 580);
          state.c1.y = clamp(py, 60, 340);
          renderField();
        },
      },
    });
    const h2 = ctx.handle(svg, state.c2.x, state.c2.y, {
      color: "#3b82f6",
      r: 20,
      hitR: 30,
      label: "−",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          state.c2.x = clamp(px, 60, 580);
          state.c2.y = clamp(py, 60, 340);
          renderField();
        },
      },
    });

    const btnFlip2 = ctx.btn("Charge 2: − (Opposite)", () => {
      state.c2.q *= -1;
      ctx.sfx.pop();
      renderField();
    });
    const btnLaunch = ctx.btn("Drop Test Charge", () => {
      state.test = { x: state.c1.x + 28, y: state.c1.y - 26, vx: 0, vy: 0 };
      ctx.sfx.whoosh();
    }, { primary: true });
    const btnReset = ctx.btn("Reset", () => {
      state.c1 = { x: 200, y: 200, q: 1 };
      state.c2 = { x: 440, y: 200, q: -1 };
      state.test = { x: 320, y: 120, vx: 0, vy: 0 };
      ctx.sfx.pop();
      renderField();
    });
    ctrlRow(ctx, [btnFlip2, btnLaunch, btnReset]);

    let wasSparking = false;
    function renderField() {
      moveHandle(h1, state.c1.x, state.c1.y);
      moveHandle(h2, state.c2.x, state.c2.y);
      const lbl2 = h2.querySelector("text");
      if (lbl2) lbl2.textContent = state.c2.q > 0 ? "+" : "−";
      h2.querySelector(".stem-handle-core")?.setAttribute("stroke", state.c2.q > 0 ? "#ef4444" : "#3b82f6");
      h2.querySelector(".stem-handle-halo")?.setAttribute("fill", state.c2.q > 0 ? "#ef4444" : "#3b82f6");
      btnFlip2.textContent = `Charge 2: ${state.c2.q > 0 ? "+ (Like)" : "− (Opposite)"}`;

      for (const a of gridArrows) {
        const [ex, ey] = fieldAt(a.gx, a.gy);
        const mag = Math.hypot(ex, ey);
        const len = clamp(8 + mag * 9, 8, 22);
        const ux = mag > 1e-5 ? ex / mag : 1;
        const uy = mag > 1e-5 ? ey / mag : 0;
        a.line.setAttribute("x1", fmt(a.gx - ux * len * 0.45, 1));
        a.line.setAttribute("y1", fmt(a.gy - uy * len * 0.45, 1));
        a.line.setAttribute("x2", fmt(a.gx + ux * len * 0.55, 1));
        a.line.setAttribute("y2", fmt(a.gy + uy * len * 0.55, 1));
        a.head.setAttribute("cx", fmt(a.gx + ux * len * 0.55, 1));
        a.head.setAttribute("cy", fmt(a.gy + uy * len * 0.55, 1));
        a.line.setAttribute("opacity", fmt(clamp(0.35 + mag * 0.35, 0.35, 1), 2));
      }

      const dist = Math.hypot(state.c2.x - state.c1.x, state.c2.y - state.c1.y);
      const opposite = state.c1.q * state.c2.q < 0;
      const sparking = opposite && dist < 96;
      if (sparking) {
        const mx = (state.c1.x + state.c2.x) / 2;
        const my = (state.c1.y + state.c2.y) / 2;
        sparkPath.setAttribute("d", `M ${fmt(state.c1.x, 1)} ${fmt(state.c1.y, 1)} L ${fmt(mx - 6, 1)} ${fmt(my - 12, 1)} L ${fmt(mx + 8, 1)} ${fmt(my + 10, 1)} L ${fmt(state.c2.x, 1)} ${fmt(state.c2.y, 1)}`);
        sparkPath.setAttribute("opacity", "1");
        if (!wasSparking) ctx.sfx.chime();
      } else {
        sparkPath.setAttribute("opacity", "0");
      }
      wasSparking = sparking;

      const forceWord = opposite ? "Attracting" : "Repelling";
      ctx.status(
        sparking
          ? "⚡ SPARK! Opposite charges jumped the air gap!"
          : `${forceWord} · Separation = ${fmt(dist / 40, 1)} cm`,
        sparking ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Charges", `+1 µC & ${state.c2.q > 0 ? "+1" : "−1"} µC`],
        ["Interaction", forceWord, opposite ? "var(--el-svg-blue)" : "var(--el-svg-coral)"],
        ["Separation", fmt(dist / 40, 2) + " cm"],
        ["Midpoint Field", fmt(Math.hypot(...fieldAt((state.c1.x + state.c2.x) / 2, (state.c1.y + state.c2.y) / 2)), 2) + " N/C"],
      ]);
    }

    rafLoop(ctx, (dt) => {
      const [ex, ey] = fieldAt(state.test.x, state.test.y);
      state.test.vx = (state.test.vx + ex * dt * 160) * 0.94;
      state.test.vy = (state.test.vy + ey * dt * 160) * 0.94;
      state.test.x += state.test.vx * dt;
      state.test.y += state.test.vy * dt;
      const d2 = Math.hypot(state.test.x - state.c2.x, state.test.y - state.c2.y);
      if (state.test.x < 35 || state.test.x > 605 || state.test.y < 35 || state.test.y > 365 || (state.c2.q < 0 && d2 < 24)) {
        state.test = { x: state.c1.x + 26, y: state.c1.y - 24, vx: 0, vy: 0 };
      }
      testDot.setAttribute("cx", fmt(state.test.x, 1));
      testDot.setAttribute("cy", fmt(state.test.y, 1));
    });

    renderField();
  }

  // 1.2 Power Grid House Lights (3-6)
  function mountPowerGridHouses(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Neighborhood power grid houses", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { substationOn: true, houses: [true, true, false], pulse: 0 };
    const houseSpecs = [
      { name: "Sunny Cottage", x: 265, y: 235, roof: "#dc2626", body: "#fee2e2" },
      { name: "Blue Bakery", x: 400, y: 235, roof: "#0284c7", body: "#dbeafe" },
      { name: "Green Library", x: 535, y: 235, roof: "#16a34a", body: "#dcfce7" },
    ];

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    // Night lawn
    ctx.shape(svg, "rect", { x: 18, y: 318, width: 604, height: 64, rx: 14, fill: "#064e3b" });

    // Overhead power lines
    const mainWire = ctx.shape(svg, "path", { d: "M 110 150 L 185 110 L 535 110", fill: "none", stroke: "#facc15", "stroke-width": 4 });
    const dropWires = houseSpecs.map((h) =>
      ctx.shape(svg, "line", { x1: h.x, y1: 110, x2: h.x, y2: h.y - 32, stroke: "#facc15", "stroke-width": 3 }),
    );
    const wireDots = houseSpecs.map((h) =>
      ctx.shape(svg, "circle", { cx: h.x, cy: 140, r: 5, fill: "#fef08a", opacity: 0 }),
    );

    // Pole & Power Station button
    ctx.shape(svg, "line", { x1: 185, y1: 110, x2: 185, y2: 318, stroke: "#94a3b8", "stroke-width": 6 });
    const subGlow = ctx.shape(svg, "rect", { x: 42, y: 152, width: 106, height: 156, rx: 14, fill: "#1e293b", stroke: "#facc15", "stroke-width": 3 });
    const subBadge = ctx.shape(svg, "text", { x: 95, y: 215, "text-anchor": "middle", "font-size": 30, text: "⚡" });
    const subLabel = ctx.shape(svg, "text", { x: 95, y: 252, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Grid ON" });
    svgBtn(ctx, svg, "Toggle Power Station", () => {
      state.substationOn = !state.substationOn;
      ctx.sfx.pop();
      render();
    }, (g) => {
      ctx.shape(g, "rect", { x: 42, y: 152, width: 106, height: 156, rx: 14, fill: "transparent" });
    });

    const houseNodes = houseSpecs.map((h, i) => {
      const grp = svgBtn(ctx, svg, `Toggle ${h.name}`, () => {
        state.houses[i] = !state.houses[i];
        ctx.sfx.chime();
        render();
      }, (g) => {
        ctx.shape(g, "polygon", { points: `${h.x - 54},${h.y - 10} ${h.x},${h.y - 54} ${h.x + 54},${h.y - 10}`, fill: h.roof, stroke: "#ffffff", "stroke-width": 2 });
        ctx.shape(g, "rect", { x: h.x - 44, y: h.y - 10, width: 88, height: 92, rx: 8, fill: h.body, stroke: "#334155", "stroke-width": 2 });
        ctx.shape(g, "rect", { x: h.x - 12, y: h.y + 38, width: 24, height: 44, rx: 4, fill: "#78350f" });
      });
      const winL = ctx.shape(grp, "rect", { x: h.x - 32, y: h.y + 4, width: 22, height: 22, rx: 4, fill: "#334155", stroke: "#475569", "stroke-width": 1.5 });
      const winR = ctx.shape(grp, "rect", { x: h.x + 10, y: h.y + 4, width: 22, height: 22, rx: 4, fill: "#334155", stroke: "#475569", "stroke-width": 1.5 });
      const swTxt = ctx.shape(grp, "text", { x: h.x, y: h.y + 104, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#f8fafc", text: "OFF" });
      return { winL, winR, swTxt };
    });

    const btnAllOn = ctx.btn("Light All Houses", () => {
      state.substationOn = true;
      state.houses = [true, true, true];
      ctx.sfx.win();
      render();
    }, { primary: true });
    const btnMain = ctx.btn("Flip Main Power", () => {
      state.substationOn = !state.substationOn;
      ctx.sfx.pop();
      render();
    });
    ctrlRow(ctx, [btnAllOn, btnMain]);

    function render() {
      const litCount = state.substationOn ? state.houses.filter(Boolean).length : 0;
      subGlow.setAttribute("stroke", state.substationOn ? "#facc15" : "#64748b");
      subBadge.textContent = state.substationOn ? "⚡" : "🔌";
      subLabel.textContent = state.substationOn ? "Grid ON" : "Grid OFF";
      mainWire.setAttribute("stroke", state.substationOn ? "#facc15" : "#475569");

      houseNodes.forEach((n, i) => {
        const lit = state.substationOn && state.houses[i];
        n.winL.setAttribute("fill", lit ? "#fde047" : "#334155");
        n.winR.setAttribute("fill", lit ? "#fde047" : "#334155");
        n.swTxt.textContent = lit ? "💡 LIT!" : state.houses[i] ? "No Grid" : "Switch OFF";
        dropWires[i].setAttribute("stroke", lit ? "#fde047" : "#475569");
        wireDots[i].setAttribute("opacity", lit ? "1" : "0");
      });

      ctx.status(
        !state.substationOn
          ? "Main power station is OFF — tap the station to send electricity!"
          : litCount === 3
            ? "🌟 Every home on the street is cozy and bright!"
            : `${litCount} of 3 houses lit — tap a house to flip its light switch!`,
        litCount === 3 ? "good" : litCount > 0 ? "" : "warn",
      );
      addReadout(ctx, [
        ["Power Station", state.substationOn ? "Sending Power ⚡" : "OFF"],
        ["Houses Lit", `${litCount} / 3`, litCount === 3 ? "var(--el-svg-green)" : undefined],
        ["Street Load", `${litCount * 2} kW`],
      ]);
    }

    rafLoop(ctx, (dt) => {
      state.pulse = (state.pulse + dt * 1.4) % 1;
      houseSpecs.forEach((h, i) => {
        const lit = state.substationOn && state.houses[i];
        if (!lit) return;
        const y = 110 + state.pulse * (h.y - 142);
        wireDots[i].setAttribute("cy", fmt(y, 1));
      });
    });

    render();
  }

  // 1.3 Spinning Dynamo Crank (3-6)
  function mountDynamoCrank(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Hand-crank spinning dynamo", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 210, cy = 205, crankR = 92;
    const state = { angle: 0, omega: 3.5, autoSpin: false };

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });

    // Dynamo wheel & magnet frame
    ctx.shape(svg, "circle", { cx, cy, r: 122, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-axis)", "stroke-width": 3 });
    ctx.shape(svg, "circle", { cx, cy, r: crankR, fill: "none", stroke: "var(--el-svg-stroke)", "stroke-width": 2, "stroke-dasharray": "6 6" });
    ctx.shape(svg, "rect", { x: cx - 142, y: cy - 32, width: 32, height: 64, rx: 8, fill: "#b91c1c" });
    ctx.shape(svg, "text", { x: cx - 126, y: cy + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#ffffff", text: "N" });
    ctx.shape(svg, "rect", { x: cx + 110, y: cy - 32, width: 32, height: 64, rx: 8, fill: "#1d4ed8" });
    ctx.shape(svg, "text", { x: cx + 126, y: cy + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#ffffff", text: "S" });

    const rotorSpokes = ctx.shape(svg, "g", { transform: `translate(${cx}, ${cy})` });
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2;
      ctx.shape(rotorSpokes, "line", { x1: 0, y1: 0, x2: Math.cos(a) * 62, y2: Math.sin(a) * 62, stroke: "#d97706", "stroke-width": 6, "stroke-linecap": "round" });
    }
    ctx.shape(rotorSpokes, "circle", { cx: 0, cy: 0, r: 14, fill: "#475569" });
    const crankArm = ctx.shape(svg, "line", { x1: cx, y1: cy, x2: cx + crankR, y2: cy, stroke: "#b45309", "stroke-width": 8, "stroke-linecap": "round" });

    // Wires to Bike Headlight on right
    ctx.shape(svg, "path", { d: `M ${cx + 122} ${cy - 45} L 490 ${cy - 45} L 490 165`, fill: "none", stroke: "#d97706", "stroke-width": 4.5 });
    ctx.shape(svg, "path", { d: `M ${cx + 122} ${cy + 45} L 490 ${cy + 45} L 490 245`, fill: "none", stroke: "#64748b", "stroke-width": 4.5 });

    const lampHalo = ctx.shape(svg, "circle", { cx: 490, cy: 200, r: 78, fill: "#fde047", opacity: 0 });
    ctx.shape(svg, "rect", { x: 432, y: 158, width: 116, height: 84, rx: 18, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-axis)", "stroke-width": 2.5 });
    const lampBulb = ctx.shape(svg, "circle", { cx: 490, cy: 200, r: 28, fill: "#334155", stroke: "#94a3b8", "stroke-width": 2.5 });
    ctx.shape(svg, "rect", { x: 388, y: 292, width: 204, height: 32, rx: 10, fill: "#0f172a", stroke: "#f59e0b", "stroke-width": 1.8 });
    const lampTxt = ctx.shape(svg, "text", { x: 490, y: 313, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#fef08a", text: "Drag Handle in a Circle!" });

    let lastAngle = state.angle;
    const crankHandle = ctx.handle(svg, cx + crankR, cy, {
      color: "#f59e0b",
      r: 18,
      hitR: 30,
      label: "↻",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          state.autoSpin = false;
          const next = Math.atan2(py - cy, px - cx);
          let diff = next - lastAngle;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          state.angle = next;
          lastAngle = next;
          state.omega = clamp(state.omega * 0.5 + diff * 26, -14, 14);
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Spin Fast!", () => {
        state.autoSpin = true;
        state.omega = 10;
        ctx.sfx.chime();
      }, { primary: true }),
      ctx.btn("Reverse Spin", () => {
        state.autoSpin = true;
        state.omega = -9;
        ctx.sfx.pop();
      }),
      ctx.btn("Brake / Stop", () => {
        state.autoSpin = false;
        state.omega = 0;
        ctx.sfx.pop();
      }),
    ]);

    rafLoop(ctx, (dt) => {
      if (state.autoSpin) {
        state.angle += state.omega * dt;
      } else {
        state.angle += state.omega * dt * 0.4;
        state.omega *= Math.pow(0.25, dt);
      }
      lastAngle = state.angle;
      const hx = cx + Math.cos(state.angle) * crankR;
      const hy = cy + Math.sin(state.angle) * crankR;
      crankArm.setAttribute("x2", fmt(hx, 1));
      crankArm.setAttribute("y2", fmt(hy, 1));
      moveHandle(crankHandle, hx, hy);
      rotorSpokes.setAttribute("transform", `translate(${cx}, ${cy}) rotate(${fmt((state.angle * 180) / Math.PI, 1)})`);

      const speed = Math.abs(state.omega);
      const glow = clamp(speed / 10, 0, 1);
      lampHalo.setAttribute("opacity", fmt(glow * 0.72, 2));
      lampBulb.setAttribute("fill", glow > 0.08 ? `rgba(253, 224, 71, ${fmt(0.25 + glow * 0.75, 2)})` : "#334155");
      lampTxt.textContent = glow > 0.6 ? "🌟 Super Bright!" : glow > 0.15 ? "💡 Glowing!" : "Drag Handle in a Circle!";

      ctx.status(
        glow > 0.5 ? `⚡ Fast crank! Dynamo makes ${fmt(speed * 1.2, 1)} V!` : "Grab the yellow handle and crank it round and round!",
        glow > 0.5 ? "good" : "",
      );
      addReadout(ctx, [
        ["Crank Speed", fmt(speed * 12, 0) + " RPM"],
        ["Dynamo Voltage", fmt(speed * 1.2, 1) + " V", glow > 0.5 ? "var(--el-svg-green)" : undefined],
        ["Headlight", fmt(glow * 100, 0) + "%"],
      ]);
    });
  }

  // 1.4 Magnet Compass Needle (3-6)
  function mountMagnetCompass(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Bar magnet and compass needles", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { mx: 200, my: 200, magDeg: 0 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });

    // Compass ring on right + mini compasses grid
    const compasses = [
      { x: 455, y: 200, r: 62, main: true },
      { x: 340, y: 95, r: 22, main: false },
      { x: 340, y: 305, r: 22, main: false },
      { x: 540, y: 95, r: 22, main: false },
      { x: 540, y: 305, r: 22, main: false },
    ].map((c) => {
      ctx.shape(svg, "circle", { cx: c.x, cy: c.y, r: c.r, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-axis)", "stroke-width": c.main ? 3.5 : 2 });
      if (c.main) {
        ctx.shape(svg, "text", { x: c.x, y: c.y - c.r - 10, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Explorer Compass" });
      }
      const g = ctx.shape(svg, "g", { transform: `translate(${c.x}, ${c.y})` });
      const s = c.r * 0.72;
      ctx.shape(g, "polygon", { points: `0,${-s} ${-s * 0.22},0 ${s * 0.22},0`, fill: "#ef4444" });
      ctx.shape(g, "polygon", { points: `0,${s} ${-s * 0.22},0 ${s * 0.22},0`, fill: "#cbd5e1", stroke: "#475569", "stroke-width": 1 });
      ctx.shape(g, "circle", { cx: 0, cy: 0, r: c.main ? 6 : 3, fill: "#0f172a" });
      return { ...c, g };
    });

    // Draggable Bar Magnet
    const magGroup = ctx.shape(svg, "g", { class: "stem-draggable", style: "cursor: grab" });
    ctx.shape(magGroup, "rect", { x: -58, y: -22, width: 58, height: 44, rx: 6, fill: "#b91c1c", stroke: "#ffffff", "stroke-width": 2 });
    ctx.shape(magGroup, "rect", { x: 0, y: -22, width: 58, height: 44, rx: 6, fill: "#1d4ed8", stroke: "#ffffff", "stroke-width": 2 });
    ctx.shape(magGroup, "text", { x: -29, y: 6, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#ffffff", text: "N" });
    ctx.shape(magGroup, "text", { x: 29, y: 6, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#ffffff", text: "S" });
    ctx.shape(magGroup, "rect", { x: -68, y: -32, width: 136, height: 64, fill: "transparent" });

    ctx.drag(magGroup, {
      onMove(px, py) {
        state.mx = clamp(px, 90, 560);
        state.my = clamp(py, 70, 330);
        render();
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Rotate Magnet 45°", () => {
        state.magDeg = (state.magDeg + 45) % 360;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("Flip N ↔ S", () => {
        state.magDeg = (state.magDeg + 180) % 360;
        ctx.sfx.chime();
        render();
      }),
    ]);

    function dipoleField(px, py) {
      const th = (state.magDeg * Math.PI) / 180;
      const mx = -Math.cos(th); // N pole points -cos, -sin locally
      const my = -Math.sin(th);
      const dx = px - state.mx;
      const dy = py - state.my;
      const r2 = Math.max(900, dx * dx + dy * dy);
      const r = Math.sqrt(r2);
      const rx = dx / r, ry = dy / r;
      const mDotR = mx * rx + my * ry;
      return {
        bx: (3 * mDotR * rx - mx) / r2,
        by: (3 * mDotR * ry - my) / r2,
      };
    }

    function render() {
      magGroup.setAttribute("transform", `translate(${fmt(state.mx, 1)}, ${fmt(state.my, 1)}) rotate(${state.magDeg})`);
      let mainAngle = 0;
      compasses.forEach((c) => {
        const { bx, by } = dipoleField(c.x, c.y);
        const deg = (Math.atan2(by, bx) * 180) / Math.PI + 90;
        c.g.setAttribute("transform", `translate(${c.x}, ${c.y}) rotate(${fmt(deg, 1)})`);
        if (c.main) mainAngle = ((deg % 360) + 360) % 360;
      });
      ctx.status(`Compass needle follows the invisible magnetic field! Angle ${fmt(mainAngle, 0)}°`, "good");
      addReadout(ctx, [
        ["Magnet Angle", `${state.magDeg}°`],
        ["Compass Heading", `${fmt(mainAngle, 0)}°`],
        ["Rule", "Red tip points along B-field!"],
      ]);
    }
    render();
  }

  // 1.5 Solar Panel Sun Angle (3-6)
  function mountSolarSunAngle(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Solar panel sun angle", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { sunAngle: 62, panelDeg: 25 }; // sunAngle in deg from left horizon (15..165)
    const skyCx = 320, skyCy = 310, skyR = 235;
    const panelCx = 320, panelCy = 262;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0c4a6e", stroke: "#0284c7", "stroke-width": 2 });
    ctx.shape(svg, "path", { d: `M ${skyCx - skyR} ${skyCy} A ${skyR} ${skyR} 0 0 1 ${skyCx + skyR} ${skyCy}`, fill: "none", stroke: "#bae6fd", "stroke-width": 2, "stroke-dasharray": "6 6", opacity: 0.55 });
    ctx.shape(svg, "rect", { x: 18, y: 318, width: 604, height: 64, rx: 14, fill: "#15803d" });

    // Sunbeams group
    const rays = [-18, 0, 18].map(() =>
      ctx.shape(svg, "line", { x1: 200, y1: 100, x2: 320, y2: 260, stroke: "#fde047", "stroke-width": 3, "stroke-dasharray": "7 5", opacity: 0.75 }),
    );

    // Cottage & Solar Panel
    ctx.shape(svg, "rect", { x: 242, y: 266, width: 156, height: 76, rx: 8, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 2 });
    const homeWin = ctx.shape(svg, "rect", { x: 298, y: 292, width: 44, height: 28, rx: 4, fill: "#fde047", stroke: "#92400e", "stroke-width": 2 });
    const panelGroup = ctx.shape(svg, "g", { transform: `translate(${panelCx}, ${panelCy})` });
    ctx.shape(panelGroup, "rect", { x: -62, y: -10, width: 124, height: 18, rx: 5, fill: "#1d4ed8", stroke: "#93c5fd", "stroke-width": 2.5 });

    // Battery meter on right
    ctx.shape(svg, "rect", { x: 525, y: 210, width: 62, height: 100, rx: 10, fill: "#0f172a", stroke: "#cbd5e1", "stroke-width": 2 });
    const batFill = ctx.shape(svg, "rect", { x: 531, y: 250, width: 50, height: 54, rx: 6, fill: "#4ade80" });
    const batTxt = ctx.shape(svg, "text", { x: 556, y: 198, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "100%" });

    const sunHandle = ctx.handle(svg, 200, 100, {
      color: "#facc15",
      r: 20,
      hitR: 30,
      label: "☀",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          const deg = clamp((Math.atan2(skyCy - py, skyCx - px) * 180) / Math.PI, 18, 162);
          state.sunAngle = deg;
          render();
        },
      },
    });

    const tiltHandle = ctx.handle(svg, panelCx + 66, panelCy, {
      color: "#38bdf8",
      r: 12,
      hitR: 26,
      label: "∠",
      onDrag: {
        onMove(px, py) {
          state.panelDeg = clamp((Math.atan2(py - panelCy, px - panelCx) * 180) / Math.PI, -48, 48);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Aim Panel at Sun!", () => {
        // Sun normal direction from vertical: sunAngle=90 -> overhead -> panelDeg=0
        state.panelDeg = clamp(state.sunAngle - 90, -48, 48);
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Move Sun to Noon", () => {
        state.sunAngle = 90;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      const sRad = (state.sunAngle * Math.PI) / 180;
      const sx = skyCx - Math.cos(sRad) * skyR;
      const sy = skyCy - Math.sin(sRad) * skyR;
      moveHandle(sunHandle, sx, sy);

      const pRad = (state.panelDeg * Math.PI) / 180;
      panelGroup.setAttribute("transform", `translate(${panelCx}, ${panelCy}) rotate(${fmt(state.panelDeg, 1)})`);
      moveHandle(tiltHandle, panelCx + Math.cos(pRad) * 68, panelCy + Math.sin(pRad) * 68);

      rays.forEach((r, idx) => {
        const off = (idx - 1) * 26;
        r.setAttribute("x1", fmt(sx, 1));
        r.setAttribute("y1", fmt(sy, 1));
        r.setAttribute("x2", fmt(panelCx + off * Math.cos(pRad), 1));
        r.setAttribute("y2", fmt(panelCy + off * Math.sin(pRad), 1));
      });

      // Panel normal vector points upward (-sin(pRad), -cos(pRad))? Wait: rotate(+d) clockwise tilts normal right (+sin d, -cos d)
      // Sun vector from panel to sun: (-cos(sRad), -sin(sRad))
      const nx = Math.sin(pRad);
      const ny = -Math.cos(pRad);
      const ux = -Math.cos(sRad);
      const uy = -Math.sin(sRad);
      const cosInc = clamp(nx * ux + ny * uy, 0, 1);
      const watts = Math.round(cosInc * 400);
      const pct = Math.round(cosInc * 100);

      const fh = Math.max(4, pct * 0.88);
      batFill.setAttribute("y", fmt(304 - fh, 1));
      batFill.setAttribute("height", fmt(fh, 1));
      batFill.setAttribute("fill", pct > 80 ? "#4ade80" : pct > 40 ? "#facc15" : "#f87171");
      batTxt.textContent = `${pct}%`;
      homeWin.setAttribute("fill", pct > 50 ? "#fde047" : "#475569");

      ctx.status(
        pct > 90
          ? `☀️ Direct hit! ${watts} W charging the home battery!`
          : `Panel collects ${pct}% sunbeams (${watts} W) — tilt panel toward the Sun!`,
        pct > 90 ? "good" : "",
      );
      addReadout(ctx, [
        ["Panel Tilt", `${fmt(state.panelDeg, 0)}°`],
        ["Sunlight Hit", `${pct}%`, pct > 90 ? "var(--el-svg-green)" : undefined],
        ["Solar Power", `${watts} W`],
      ]);
    }
    render();
  }

  // 1.6 Transformer Big & Small Coils (3-6)
  function mountTransformerCoilsPlay(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Big and small transformer coils", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { n1: 4, n2: 8 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });

    // Iron ring core
    ctx.shape(svg, "rect", { x: 200, y: 88, width: 240, height: 224, rx: 32, fill: "none", stroke: "#64748b", "stroke-width": 36 });
    const fluxRing = ctx.shape(svg, "rect", { x: 200, y: 88, width: 240, height: 224, rx: 32, fill: "none", stroke: "#38bdf8", "stroke-width": 6, "stroke-dasharray": "14 10" });

    const coilLayer = ctx.shape(svg, "g", {});
    // Left battery box & Right lamp
    ctx.shape(svg, "rect", { x: 38, y: 150, width: 100, height: 100, rx: 16, fill: "var(--el-svg-panel)", stroke: "#d97706", "stroke-width": 2.5 });
    ctx.shape(svg, "text", { x: 88, y: 196, "text-anchor": "middle", "font-size": 24, text: "🔋" });
    ctx.shape(svg, "text", { x: 88, y: 224, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: "6 V In" });

    const outHalo = ctx.shape(svg, "circle", { cx: 552, cy: 195, r: 54, fill: "#fde047", opacity: 0.35 });
    ctx.shape(svg, "rect", { x: 500, y: 150, width: 104, height: 100, rx: 16, fill: "var(--el-svg-panel)", stroke: "#16a34a", "stroke-width": 2.5 });
    const outVoltTxt = ctx.shape(svg, "text", { x: 552, y: 196, "text-anchor": "middle", "font-size": 20, "font-weight": 900, text: "12 V" });
    ctx.shape(svg, "text", { x: 552, y: 224, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--el-svg-muted)", text: "Out Glow" });

    // Clickable coil labels
    const leftCountTxt = ctx.shape(svg, "text", { x: 200, y: 356, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: "Left: 4 loops" });
    const rightCountTxt = ctx.shape(svg, "text", { x: 440, y: 356, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: "Right: 8 loops" });

    svgBtn(ctx, svg, "Cycle Left Coil Loops", () => {
      state.n1 = state.n1 >= 8 ? 2 : state.n1 + 2;
      ctx.sfx.pop();
      render();
    }, (g) => {
      ctx.shape(g, "rect", { x: 155, y: 105, width: 90, height: 190, rx: 12, fill: "transparent" });
    });

    svgBtn(ctx, svg, "Cycle Right Coil Loops", () => {
      state.n2 = state.n2 >= 12 ? 2 : state.n2 + 2;
      ctx.sfx.pop();
      render();
    }, (g) => {
      ctx.shape(g, "rect", { x: 395, y: 105, width: 90, height: 190, rx: 12, fill: "transparent" });
    });

    ctrlRow(ctx, [
      ctx.btn("Step-Up (2 → 10)", () => {
        state.n1 = 2;
        state.n2 = 10;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("Step-Down (8 → 2)", () => {
        state.n1 = 8;
        state.n2 = 2;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("+2 Right Loops", () => {
        state.n2 = state.n2 >= 12 ? 2 : state.n2 + 2;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      coilLayer.replaceChildren();
      for (let i = 0; i < state.n1; i++) {
        const y = 122 + (i + 0.5) * (156 / state.n1);
        ctx.shape(coilLayer, "rect", { x: 174, y: y - 5, width: 52, height: 10, rx: 5, fill: "#d97706", stroke: "#fef3c7", "stroke-width": 1 });
      }
      for (let i = 0; i < state.n2; i++) {
        const y = 122 + (i + 0.5) * (156 / state.n2);
        ctx.shape(coilLayer, "rect", { x: 414, y: y - 5, width: 52, height: 10, rx: 5, fill: "#0284c7", stroke: "#e0f2fe", "stroke-width": 1 });
      }
      const vOut = 6 * (state.n2 / state.n1);
      leftCountTxt.textContent = `Left: ${state.n1} loops (Tap)`;
      rightCountTxt.textContent = `Right: ${state.n2} loops (Tap)`;
      outVoltTxt.textContent = `${fmt(vOut, 1)} V`;
      outHalo.setAttribute("opacity", fmt(clamp(vOut / 30, 0.1, 0.85), 2));

      const kind = state.n2 > state.n1 ? "Step-Up (Bigger!)" : state.n2 < state.n1 ? "Step-Down (Gentler!)" : "Equal (1:1)";
      ctx.status(`${kind} · ${state.n1} loops → ${state.n2} loops gives ${fmt(vOut, 1)} V!`, "good");
      addReadout(ctx, [
        ["Input Coil", `${state.n1} turns (6 V)`],
        ["Output Coil", `${state.n2} turns`],
        ["Output Voltage", `${fmt(vOut, 1)} V`, "var(--el-svg-green)"],
      ]);
    }

    let offset = 0;
    rafLoop(ctx, (dt) => {
      offset = (offset + dt * 40) % 24;
      fluxRing.setAttribute("stroke-dashoffset", fmt(-offset, 1));
    });
    render();
  }

  // 1.7 Lightning Rod Path (3-6)
  function mountLightningRod(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Lightning rod safe ground path", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { cloudX: 320, rodTopY: 165, boltAlpha: 0, target: "rod" };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 18, y: 320, width: 604, height: 62, rx: 12, fill: "#14532d" });

    // Barn & Oak Tree
    ctx.shape(svg, "polygon", { points: "170,260 225,212 280,260", fill: "#b91c1c" });
    ctx.shape(svg, "rect", { x: 182, y: 260, width: 86, height: 62, fill: "#dc2626" });
    ctx.shape(svg, "rect", { x: 455, y: 245, width: 22, height: 76, fill: "#78350f" });
    ctx.shape(svg, "circle", { cx: 466, cy: 220, r: 44, fill: "#16a34a" });

    // Copper Lightning Rod (x=330)
    const rodShaft = ctx.shape(svg, "line", { x1: 330, y1: state.rodTopY, x2: 330, y2: 342, stroke: "#f59e0b", "stroke-width": 6, "stroke-linecap": "round" });
    ctx.shape(svg, "text", { x: 330, y: 362, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fde047", text: "⏚ Copper Ground" });

    const boltPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#fde047", "stroke-width": 5, "stroke-linecap": "round", opacity: 0 });

    // Draggable Storm Cloud (cy = 88) + clear wide callout badge above (y = 38)
    const cloudY = 88;
    const cloudGroup = ctx.shape(svg, "g", {});
    ctx.shape(cloudGroup, "ellipse", { cx: 0, cy: 0, rx: 72, ry: 24, fill: "#475569", stroke: "#94a3b8", "stroke-width": 2 });
    ctx.shape(cloudGroup, "circle", { cx: -28, cy: -12, r: 22, fill: "#64748b" });
    ctx.shape(cloudGroup, "circle", { cx: 14, cy: -14, r: 25, fill: "#64748b" });
    cloudGroup.setAttribute("transform", `translate(${state.cloudX}, ${cloudY})`);

    const cloudBadgeLayer = ctx.shape(svg, "g", {});
    function renderCloudBadge() {
      cloudBadgeLayer.replaceChildren();
      if (C.callout) {
        C.callout(ctx, cloudBadgeLayer, state.cloudX, 38, "⛈️ Storm Cloud (−)", {
          fontSize: 12,
          fontWeight: 800,
          padX: 10,
          padY: 4,
          bg: "#0f172a",
          color: "#fef08a",
          stroke: "#facc15",
          bounds: { minX: 28, maxX: 612, minY: 22, maxY: 60 },
        });
      }
    }
    renderCloudBadge();

    const cloudHandle = ctx.handle(svg, state.cloudX, cloudY, {
      color: "#94a3b8",
      r: 14,
      hitR: 28,
      pulse: true,
      onDrag: {
        onMove(px) {
          state.cloudX = clamp(px, 110, 530);
          cloudGroup.setAttribute("transform", `translate(${fmt(state.cloudX, 1)}, ${cloudY})`);
          moveHandle(cloudHandle, state.cloudX, cloudY);
          renderCloudBadge();
          updatePreview();
        },
      },
    });

    const rodHandle = ctx.handle(svg, 330, state.rodTopY, {
      color: "#f59e0b",
      r: 13,
      hitR: 28,
      label: "↑",
      onDrag: {
        onMove(_, py) {
          state.rodTopY = clamp(py, 128, 290);
          rodShaft.setAttribute("y1", fmt(state.rodTopY, 1));
          moveHandle(rodHandle, 330, state.rodTopY);
          updatePreview();
        },
      },
    });

    function triggerStrike() {
      const target = pickTarget();
      state.target = target.kind;
      state.boltAlpha = 1;
      const mx = (state.cloudX + target.x) * 0.5;
      const my = (98 + target.y) * 0.5;
      boltPath.setAttribute("d", `M ${fmt(state.cloudX, 1)} 98 L ${fmt(mx - 14, 1)} ${fmt(my - 10, 1)} L ${fmt(mx + 12, 1)} ${fmt(my + 10, 1)} L ${fmt(target.x, 1)} ${fmt(target.y, 1)}`);
      if (target.kind === "rod") ctx.sfx.chime();
      else ctx.sfx.boing();
      updatePreview();
    }

    function pickTarget() {
      const targets = [
        { kind: "rod", x: 330, y: state.rodTopY, bonus: 0.78 },
        { kind: "barn", x: 225, y: 212, bonus: 1.0 },
        { kind: "tree", x: 466, y: 176, bonus: 1.0 },
      ];
      let best = targets[0];
      let bestScore = Infinity;
      for (const t of targets) {
        const d = Math.hypot(t.x - state.cloudX, t.y - 98) * t.bonus;
        if (d < bestScore) {
          bestScore = d;
          best = t;
        }
      }
      return best;
    }

    ctrlRow(ctx, [
      ctx.btn("⚡ Zap Lightning!", triggerStrike, { primary: true }),
      ctx.btn("Raise Tall Rod", () => {
        state.rodTopY = 135;
        rodShaft.setAttribute("y1", "135");
        moveHandle(rodHandle, 330, 135);
        triggerStrike();
      }),
    ]);

    function updatePreview() {
      const best = pickTarget();
      const safe = best.kind === "rod";
      ctx.status(
        safe
          ? "✅ Tall copper rod catches the bolt safely down to Earth!"
          : `⚠️ Watch out! Bolt wants the ${best.kind} — raise the copper rod higher!`,
        safe ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Rod Tip Height", `${Math.round(320 - state.rodTopY)} px`],
        ["Shortest Path", best.kind === "rod" ? "Copper Rod (Safe ✓)" : best.kind.toUpperCase(), safe ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
      ]);
    }

    rafLoop(ctx, (dt) => {
      if (state.boltAlpha > 0) {
        state.boltAlpha = Math.max(0, state.boltAlpha - dt * 1.4);
        boltPath.setAttribute("opacity", fmt(state.boltAlpha, 2));
      }
    });
    updatePreview();
  }

  // 1.8 Windmill Generator (3-6)
  function mountWindmillGenerator(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Windmill turbine generator", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { wind: 7, pitchGood: true, angle: 0, streak: 0 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0c4a6e", stroke: "#0284c7", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 18, y: 312, width: 604, height: 70, rx: 14, fill: "#15803d" });

    // Wind streaks
    const streaks = [95, 145, 200].map((y, i) =>
      ctx.shape(svg, "line", { x1: 40 + i * 30, y1: y, x2: 120 + i * 30, y2: y, stroke: "#bae6fd", "stroke-width": 3, "stroke-linecap": "round", opacity: 0.7 }),
    );

    // Windmill tower & spinning blades
    const tx = 230, ty = 178;
    ctx.shape(svg, "polygon", { points: `${tx - 16},316 ${tx - 7},${ty} ${tx + 7},${ty} ${tx + 16},316`, fill: "#f8fafc", stroke: "#cbd5e1", "stroke-width": 2 });
    const blades = ctx.shape(svg, "g", { transform: `translate(${tx}, ${ty})` });
    for (let k = 0; k < 3; k++) {
      ctx.shape(blades, "polygon", { points: "-6,0 6,0 3,-96 -3,-96", fill: "#ffffff", stroke: "#0284c7", "stroke-width": 1.8, transform: `rotate(${k * 120})` });
    }
    ctx.shape(blades, "circle", { cx: 0, cy: 0, r: 12, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 2 });

    // Wire & 3 Village Cottages
    ctx.shape(svg, "line", { x1: tx + 10, y1: 295, x2: 560, y2: 295, stroke: "#facc15", "stroke-width": 4 });
    const cottages = [400, 475, 550].map((x) => {
      ctx.shape(svg, "polygon", { points: `${x - 28},265 ${x},235 ${x + 28},265`, fill: "#dc2626" });
      ctx.shape(svg, "rect", { x: x - 22, y: 265, width: 44, height: 48, fill: "#fef3c7", stroke: "#92400e", "stroke-width": 1.5 });
      return ctx.shape(svg, "rect", { x: x - 11, y: 278, width: 22, height: 20, rx: 3, fill: "#475569" });
    });

    // Wind gust slider handle on left
    ctx.shape(svg, "line", { x1: 68, y1: 280, x2: 68, y2: 75, stroke: "#bae6fd", "stroke-width": 6, "stroke-linecap": "round" });
    const windToY = (w) => 280 - ((w - 1) / 11) * 205;
    const yToWind = (y) => clamp(1 + ((280 - y) / 205) * 11, 1, 12);

    const windHandle = ctx.handle(svg, 68, windToY(state.wind), {
      color: "#38bdf8",
      r: 15,
      hitR: 28,
      label: "💨",
      pulse: true,
      onDrag: {
        onMove(_, py) {
          state.wind = yToWind(py);
          moveHandle(windHandle, 68, windToY(state.wind));
        },
      },
    });

    const btnPitch = ctx.btn("Blades: Angled ✓", () => {
      state.pitchGood = !state.pitchGood;
      btnPitch.textContent = state.pitchGood ? "Blades: Angled ✓" : "Blades: Flat (Feather)";
      ctx.sfx.pop();
    });
    ctrlRow(ctx, [
      ctx.btn("Big Gust! (11 m/s)", () => {
        state.wind = 11;
        state.pitchGood = true;
        btnPitch.textContent = "Blades: Angled ✓";
        moveHandle(windHandle, 68, windToY(state.wind));
        ctx.sfx.whoosh();
      }, { primary: true }),
      btnPitch,
    ]);

    rafLoop(ctx, (dt) => {
      const effWind = state.pitchGood ? state.wind : state.wind * 0.15;
      state.angle += effWind * dt * 36;
      blades.setAttribute("transform", `translate(${tx}, ${ty}) rotate(${fmt(state.angle, 1)})`);

      state.streak = (state.streak + effWind * dt * 22) % 140;
      streaks.forEach((s, i) => {
        const x1 = 42 + ((state.streak + i * 38) % 110);
        s.setAttribute("x1", fmt(x1, 1));
        s.setAttribute("x2", fmt(x1 + 38, 1));
      });

      const kw = Math.round(Math.pow(effWind / 4, 3) * 12);
      const litHomes = kw >= 120 ? 3 : kw >= 40 ? 2 : kw >= 8 ? 1 : 0;
      cottages.forEach((win, i) => {
        win.setAttribute("fill", i < litHomes ? "#fde047" : "#475569");
      });

      ctx.status(
        litHomes === 3
          ? `🌬️ Strong wind (${fmt(state.wind, 1)} m/s) lights all 3 cottages (${kw} kW)!`
          : "Drag the wind handle up to spin faster and light all 3 homes!",
        litHomes === 3 ? "good" : "",
      );
      addReadout(ctx, [
        ["Wind Speed", `${fmt(state.wind, 1)} m/s`],
        ["Turbine Power", `${kw} kW`],
        ["Homes Lit", `${litHomes} / 3`, litHomes === 3 ? "var(--el-svg-green)" : undefined],
      ]);
    });
  }

  const unit1Chapters = [
    {
      id: "static-fields",
      tier: "3-6",
      icon: "⚡",
      title: "Static Charge & Fields",
      prompt: "Drag the + and − spheres to bend electric field arrows and spark!",
      speech: {
        en: "Drag the positive and negative charges to bend the electric field arrows and watch opposite charges spark.",
        fr: "Déplace les charges positive et négative pour courber les flèches du champ électrique et créer une étincelle.",
        zh: "拖动正负电荷球，观察电场箭头如何弯曲，靠近时异种电荷还会放出电火花。",
        yue: "拖動正負電荷球，睇吓電場箭嘴點樣彎曲，行埋一齊仲會擦出電火花。",
      },
      biggerIdea: {
        summary: "Every electric charge creates an invisible force field pointing away from + and toward −. Bringing opposite charges close intensifies the field until air ionizes in a spark!",
        formula: "E = k · q / r²   (Coulomb's Law: F = q1·q2 / (4πε0·r²))",
        note: "Try toggling both charges to +/+ to watch the field push apart instead of pulling together.",
      },
      mount: mountStaticFields,
    },
    {
      id: "power-grid-house-lights",
      tier: "3-6",
      icon: "🏠",
      title: "Power Grid House Lights",
      prompt: "Tap the power station and house switches to send glowing electricity down the street!",
      speech: {
        en: "Tap the neighborhood houses and power station to watch electricity travel through overhead wires and light the windows!",
        fr: "Appuie sur les maisons et la centrale pour voir l'électricité illuminer chaque fenêtre !",
        zh: "点一点街边的小房子和变电站，看看电流怎样顺着电线点亮每一扇窗户！",
        yue: "撳一撳屋仔同變電站，睇吓電流點樣沿住電線點著每間屋嘅燈！",
      },
      biggerIdea: {
        summary: "Electricity travels from a power station along overhead wires to every house! When a house switch closes, current flows in a loop and lights the room.",
        formula: "Closed Loop = Light ON   |   Open Switch = Light OFF",
        note: "Turning off the main station cuts power to the whole street, while each house switch controls only its own room.",
      },
      mount: mountPowerGridHouses,
    },
    {
      id: "dynamo-hand-crank",
      tier: "3-6",
      icon: "🔦",
      title: "Spinning Dynamo Crank",
      prompt: "Grab the yellow crank handle and spin it in a circle to light the bike headlamp!",
      speech: {
        en: "Spin the yellow hand crank in circles—the faster you turn the dynamo, the brighter the headlight shines!",
        fr: "Tourne la manivelle jaune en rond : plus tu tournes vite, plus le phare brille !",
        zh: "握住黄色手柄转圈摇动发电机，转得越快，自行车头灯就越亮！",
        yue: "揸住黃色手柄打圈轉動發電機，轉得越快，單車頭燈就越光！",
      },
      biggerIdea: {
        summary: "Spinning coils past magnets turns your muscle motion directly into electricity! Faster spinning pushes electrons harder and makes the bulb shine brighter.",
        formula: "V_dynamo ∝ ω (spin speed)",
        note: "Real bicycle dynamos and hydroelectric dams use this exact magnetic spinning trick.",
      },
      mount: mountDynamoCrank,
    },
    {
      id: "magnet-compass-needle",
      tier: "3-6",
      icon: "🧭",
      title: "Magnet Compass Needle",
      prompt: "Drag the bar magnet around the compass to steer its red needle!",
      speech: {
        en: "Move the bar magnet around the explorer compass and watch the red needle swing to follow the magnetic lines!",
        fr: "Déplace l'aimant autour de la boussole pour voir l'aiguille rouge suivre le champ magnétique !",
        zh: "把条形磁铁拖到指南针四周，看看红色指针怎样随着看不见的磁力线转动！",
        yue: "將磁石拖去指南針四周圍，睇下紅色指針點樣跟住磁力線轉動！",
      },
      biggerIdea: {
        summary: "Magnets surround themselves with invisible loops pointing from North to South. A tiny compass needle is a magnet itself, so it twists to line up with the field!",
        formula: "τ = m × B  (Magnetic torque aligns needle with B)",
        note: "Earth acts like a giant bar magnet, which is why explorer compasses point North!",
      },
      mount: mountMagnetCompass,
    },
    {
      id: "solar-sun-angle",
      tier: "3-6",
      icon: "☀️",
      title: "Solar Panel Sun Angle",
      prompt: "Drag the sun across the sky and tilt the roof panel straight toward the sunbeams!",
      speech: {
        en: "Drag the sun and tilt the blue solar panel to catch the most sunlight and fill the battery!",
        fr: "Déplace le soleil et incline le panneau solaire face aux rayons pour charger la batterie !",
        zh: "拖动太阳并倾斜蓝色太阳能板正对阳光，把家里的小电池充得满满的！",
        yue: "拖動太陽再傾斜塊太陽能板對正陽光，將屋企粒電池充到爆滿！",
      },
      biggerIdea: {
        summary: "Solar panels catch the most sunbeams when they face the Sun head-on like a baseball glove catching a throw! Tilted sideways, beams glance off.",
        formula: "P = P_max · cos(θ_incidence)",
        note: "Sun-tracking solar farms follow the Sun from East to West all day long.",
      },
      mount: mountSolarSunAngle,
    },
    {
      id: "transformer-coils-play",
      tier: "3-6",
      icon: "🧲",
      title: "Transformer Big & Small Coils",
      prompt: "Tap the left or right copper coils to add loops and step voltage up or down!",
      speech: {
        en: "Tap the copper coils around the iron ring to compare big and small coils stepping voltage up or down!",
        fr: "Touche les bobines de cuivre autour de l'anneau de fer pour élever ou abaisser la tension !",
        zh: "点一点铁环左右两边的铜线圈，看看多几圈和少几圈怎样把电压变大或变小！",
        yue: "撳一撳鐵環左右兩邊嘅銅線圈，睇吓圈數多同少點樣令電壓升或者降！",
      },
      biggerIdea: {
        summary: "Two copper coils sharing an iron ring talk to each other through pulsing magnetism! More loops on the right side multiply the voltage higher.",
        formula: "V_out / V_in = N_right / N_left",
        note: "Phone chargers step high wall voltage down to a gentle 5 V using tiny transformers.",
      },
      mount: mountTransformerCoilsPlay,
    },
    {
      id: "lightning-rod-path",
      tier: "3-6",
      icon: "🌩️",
      title: "Lightning Rod Path",
      prompt: "Drag the storm cloud and raise the tall copper rod to catch lightning safely!",
      speech: {
        en: "Slide the storm cloud and pull the tall copper rod up so lightning strikes the rod safely into the ground!",
        fr: "Déplace le nuage d'orage et lève le paratonnerre en cuivre pour guider la foudre vers la terre !",
        zh: "拖动乌云并拉高铜制避雷针，让闪电乖乖沿着铜线安全流入大地！",
        yue: "拖動烏雲再拉高支銅避雷針，引導閃電安全流落地面！",
      },
      biggerIdea: {
        summary: "Lightning always looks for the quickest, easiest path to the ground. A tall copper lightning rod offers a superhighway into Earth so barns and trees stay safe!",
        formula: "I_bolt follows lowest-impedance breakdown path",
        note: "Benjamin Franklin invented the lightning rod in 1752—and it still protects skyscrapers today.",
      },
      mount: mountLightningRod,
    },
    {
      id: "windmill-generator",
      tier: "3-6",
      icon: "🌬️",
      title: "Windmill Generator",
      prompt: "Drag the wind speed handle up to spin the blades and light up all 3 cottages!",
      speech: {
        en: "Slide the wind gust handle higher to spin the windmill faster and light up every cozy cottage!",
        fr: "Monte le vent pour faire tourner l'éolienne plus vite et illuminer les trois maisons !",
        zh: "把风力手柄往上拖，让大风车呼呼转起来，点亮山脚下的三座小屋！",
        yue: "將風力手柄拉高啲，令大風車轉快啲，點著晒三間小屋！",
      },
      biggerIdea: {
        summary: "Moving air pushes angled windmill blades around a shaft connected to a generator! Doubling the wind speed makes eight times more electrical power!",
        formula: "P_wind = ½ ρ A v³",
        note: "That cube power (v³) is why tall wind turbines reach high into steady breezes.",
      },
      mount: mountWindmillGenerator,
    },
  ];

  window.BabyElectricalUnit1Chapters = unit1Chapters;

  const units = [
    {
      id: "u1-power-play",
      level: "3-6",
      course: "Early Power & Magnets",
      title: "Unit 1 · Sparks, Dynamos & Windmills",
      shortTitle: "Unit 1 · Wonder",
      icon: "⚡",
      script: "units/u1-power-play.js",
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
      id: "u2-circuits-grid",
      level: "7-12",
      course: "Circuits, Motors & Home Energy",
      title: "Unit 2 · AC/DC, Breakers, Packs & Grid",
      shortTitle: "Unit 2 · Circuits",
      icon: "🔌",
      script: "units/u2-circuits-grid.js",
      chapters: [
        { id: "ac-dc-waves", tier: "7-12", title: "AC vs DC Waves & Rectifier", icon: "〰️", prompt: "Compare steady DC with wiggling AC—tap Rectifier & Capacitor to smooth AC into DC!", formula: "V_rms = V_pk / √2" },
        { id: "transformers-grid", tier: "7-12", title: "Transformers & Grid", icon: "🗼", prompt: "Compare 120 V vs 12 kV step-up transmission to slash I²R heat losses!", formula: "V2 / V1 = N2 / N1 | P_loss = I² · R" },
        { id: "wire-gauge-i2r-loss", tier: "7-12", title: "Wire Gauge & I²R Heating", icon: "🧵", prompt: "Drag wire length and switch AWG gauge or Copper/Nichrome to watch voltage drop & heat!", formula: "R = ρ L / A,  P_heat = I² R" },
        { id: "three-phase-motor", tier: "7-12", title: "3-Phase AC Motor", icon: "⚙️", prompt: "Watch 3-phase coils create a spinning magnetic field—swap B↔C to reverse!", formula: "B_net = 1.5 B_max ∠ωt" },
        { id: "fuses-circuit-breakers", tier: "7-12", title: "Fuses vs Circuit Breakers", icon: "🧯", prompt: "Switch appliances ON on a 15 A line until the fuse melts or the breaker trips safely!", formula: "I_total = Σ P_i / 120 V ≤ 15 A" },
        { id: "motor-generator-reciprocity", tier: "7-12", title: "Motor ↔ Generator Reciprocity", icon: "🔄", prompt: "Flip one DC machine between Motor Drive and Hand-Crank Generator to feel E = kω!", formula: "ℰ = k_e ω,  τ = k_t I" },
        { id: "battery-series-parallel", tier: "7-12", title: "Battery Series & Parallel Packs", icon: "🔋", prompt: "Wire 3.7 V cells in Series (+V) or Parallel (+Ah) to power an LED vs an E-Bike!", formula: "Series: V = n·V_cell | Parallel: Ah = m·Ah_cell" },
        { id: "solar-battery-microgrid", tier: "7-12", title: "Solar + Battery Microgrid", icon: "🏡", prompt: "Drag the 24-hour sun clock and cloud cover to balance PV, battery SoC, and grid power!", formula: "P_net = P_solar − P_load − P_batt" },
      ],
    },
    {
      id: "u3-em-machines-rf",
      level: "hs",
      course: "Electromagnetism, Machines & RF",
      title: "Unit 3 · Faraday, Phasors, Motors & Radio",
      shortTitle: "Unit 3 · HS EM",
      icon: "🧲",
      script: "units/u3-em-machines-rf.js",
      chapters: [
        { id: "faraday-induction", tier: "hs", title: "Magnets & Induction", icon: "🧲", prompt: "Drag the bar magnet quickly through the copper coil to light the bulb!", formula: "EMF = −N · (dΦ_B / dt)" },
        { id: "maxwell-ampere-loop", tier: "hs", title: "Maxwell-Ampère Magnetic Loop", icon: "⭕", prompt: "Drag the Amperian loop radius and move wires in or out to measure ∮ B·dl = μ₀ I_enc!", formula: "∮ B·dl = μ₀(I_enc + ε₀ dΦ_E/dt)" },
        { id: "three-phase-phasors", tier: "hs", title: "3-Phase 120° Phasors", icon: "📐", prompt: "Drag Phase A, B, C load currents to unbalance the Y-load and watch neutral current I_N!", formula: "I_N = I_A + I_B + I_C" },
        { id: "transformer-impedance-reflection", tier: "hs", title: "Impedance Reflection & Matching", icon: "🔊", prompt: "Drag transformer turns ratio a = N1/N2 to match an 8 Ω speaker to a 200 Ω tube amp!", formula: "Z_in = (N1/N2)² Z_L" },
        { id: "induction-motor-slip", tier: "hs", title: "Induction Motor Slip & Torque", icon: "🏭", prompt: "Drag shaft load torque along the Kloss curve to watch slip s and breakdown torque!", formula: "s = (ω_s − ω_r)/ω_s" },
        { id: "rlc-power-factor", tier: "hs", title: "RLC Power Factor cos φ", icon: "🔺", prompt: "Drag capacitor bank Q_C on the power triangle to correct lagging power factor toward 1.00!", formula: "S = √(P² + (Q_L − Q_C)²),  PF = P / S" },
        { id: "rf-antennas", tier: "hs", title: "RF Antennas & VSWR", icon: "📡", prompt: "Drag dipole length toward 0.50λ to eliminate standing waves & focus the lobe!", formula: "VSWR = (1 + |Γ|) / (1 − |Γ|)" },
        { id: "am-fm-radio", tier: "hs", title: "AM/FM Radio Tuning", icon: "📻", prompt: "Slide the tuner needle onto a carrier peak and compare AM vs FM waves!", formula: "AM: (1+m)cos(ω_c t) | FM: cos(ω_c t + β∫m)" },
        { id: "fourier-harmonics", tier: "hs", title: "Fourier Harmonics", icon: "〰️", prompt: "Drag the f, 3f, 5f, 7f bars up and down to sculpt a square or triangle wave!", formula: "y(t) = (4/π) Σ sin((2k−1)ωt)/(2k−1)" },
      ],
    },
    {
      id: "u4-power-dsp-rf",
      level: "ug",
      course: "Undergraduate Power, DSP & Arrays",
      title: "Unit 4 · Per-Unit, dq0, SVPWM, FFT & Arrays",
      shortTitle: "Unit 4 · UG Core",
      icon: "🎓",
      script: "units/u4-power-dsp-rf.js",
      chapters: [
        { id: "per-unit-power-flow", tier: "ug", title: "Per-Unit Grid Power Flow", icon: "📏", prompt: "Drag bus angle δ across a 138 kV / 13.8 kV transformer line and see P_pu stay unified!", formula: "P_pu = (|V1||V2|/X_pu) sin δ" },
        { id: "symmetrical-components", tier: "ug", title: "Symmetrical Components (0/+/−)", icon: "🔺", prompt: "Switch Balanced, SLG, LL, and DLG faults to decompose Ia, Ib, Ic into I₀ + I₁ + I₂!", formula: "I_abc = A · I_012" },
        { id: "dq0-park-transform", tier: "ug", title: "Synchronous Machine dq0 Park", icon: "🧭", prompt: "Drag load angle δ and spin the rotor frame to watch 3-phase AC freeze into DC (id, iq)!", formula: "[id, iq]ᵀ = P(θ) [ia, ib, ic]ᵀ" },
        { id: "buck-boost-pwm", tier: "ug", title: "Buck / Boost PWM & State-Space", icon: "🔋", prompt: "Drag duty cycle D to regulate Vout and inspect average state-space A_avg, B_avg!", formula: "Buck: Vout = D·Vin | Boost: Vin/(1−D)" },
        { id: "svpwm-inverter-hexagon", tier: "ug", title: "Space-Vector PWM Hexagon", icon: "⬡", prompt: "Drag V_ref inside the 6-sector SVPWM hexagon to compute dwell times T1, T2, T0!", formula: "V_ref·Ts = T1·Vk + T2·Vk+1 + T0·V0" },
        { id: "sampling-fft-windowing", tier: "ug", title: "Sampling, Aliasing & Windowed FFT", icon: "📊", prompt: "Drag f_sig past Nyquist f_s/2 to spot aliasing, then apply Hann/Hamming FFT windows!", formula: "f_s ≥ 2 f_max,  X[k] = Σ w[n]x[n]e^{−j2πkn/N}" },
        { id: "transmission-line-sil", tier: "ug", title: "Transmission Line SIL Profile", icon: "⚡", prompt: "Drag load P above/below Surge Impedance Loading to see voltage sag vs Ferranti rise!", formula: "Z_c = √(L/C),  P_SIL = V² / Z_c" },
        { id: "phased-array-steering", tier: "ug", title: "Phased-Array Beam Steering", icon: "📡", prompt: "Drag progressive phase shift Δφ to steer the multi-element antenna beam across θ₀!", formula: "AF(θ) = Σ e^{jkd n(sin θ − sin θ₀)}" },
        { id: "bode-filter", tier: "ug", title: "Active Filters & Bode", icon: "🎚️", prompt: "Drag the cutoff handle fc on the Bode plot to clean noise off the signal!", formula: "|H(f)| = 1 / √(1 + (f/fc)²)" },
      ],
    },
    {
      id: "u5-grid-control-comms",
      level: "ms",
      course: "Graduate Power, Control & Wireless",
      title: "Unit 5 · OPF, EAC, FOC, Kalman, OFDM & FDTD",
      shortTitle: "Unit 5 · MS Core",
      icon: "⚙️",
      script: "units/u5-grid-control-comms.js",
      chapters: [
        { id: "smart-grid-opf", tier: "ms", title: "Smart Grid OPF", icon: "🌐", prompt: "Dispatch Solar, Wind, Hydro & Gas to meet 240 MW demand with zero line overloads!", formula: "min Σ c_i·P_i  s.t.  B·θ = P_gen − P_load, |P_ij| ≤ 100 MW" },
        { id: "transient-stability-eac", tier: "ms", title: "Transient Equal-Area Criterion", icon: "⚖️", prompt: "Drag fault clearing angle δ_cl on P(δ) to keep decelerating area A2 ≥ accelerating area A1!", formula: "∫_{δ0}^{δ_cl}(Pm−Pe)dδ ≤ ∫_{δ_cl}^{δ_max}(Pe−Pm)dδ" },
        { id: "foc-pmsm-control", tier: "ms", title: "FOC PMSM Motor Control", icon: "🏎️", prompt: "Drag (id*, iq*) inside the voltage-current ellipse to command torque & field weakening!", formula: "τ_e = 1.5 p (ψ_f iq + (Ld−Lq)id iq)" },
        { id: "grid-forming-droop", tier: "ms", title: "Grid-Forming vs Droop Inverters", icon: "🔋", prompt: "Toggle GFM vs GFL and drag P–f droop & virtual inertia J during a 50 MW load step!", formula: "ω = ω₀ − m_p(P − P₀)" },
        { id: "kalman-grid-estimation", tier: "ms", title: "Kalman Grid State Estimation", icon: "📡", prompt: "Tap PMU sensors to inject outages or bad data and drag noise σ to watch WLS/Kalman lock θ̂!", formula: "x̂ = (Hᵀ R⁻¹ H)⁻¹ Hᵀ R⁻¹ z" },
        { id: "ofdm-cyclic-prefix", tier: "ms", title: "OFDM & Cyclic Prefix Guard", icon: "📶", prompt: "Drag channel delay τ_max past Cyclic Prefix T_CP to watch clean QAM constellations smear!", formula: "T_CP ≥ τ_max ⇒ zero ISI/ICI" },
        { id: "mimo-svd-waterfilling", tier: "ms", title: "MIMO SVD Water-Filling", icon: "💧", prompt: "Drag transmit power P_tot to pour water across MIMO eigenchannels σ₁², σ₂², σ₃²!", formula: "P_i* = (μ − N₀/σ_i²)⁺,  C = Σ log₂(1 + P_i σ_i²/N₀)" },
        { id: "fdtd-yee-wave", tier: "ms", title: "2D FDTD Yee-Grid Waves", icon: "🌊", prompt: "Drag the dipole source on the 2D Yee canvas and test Dielectric Slab, Slit, or Waveguide!", formula: "∇×E = −μ ∂H/∂t,  ∇×H = ε ∂E/∂t" },
        { id: "pid-control", tier: "ms", title: "PID Control & s-Plane", icon: "🎯", prompt: "Drag the target setpoint and tune Kp/Kd to see step overshoot & s-plane poles!", formula: "u(t) = Kp·e + Ki∫e dt + Kd·de/dt | Re(s) < 0" },
      ],
    },
    {
      id: "u6-advanced-power-rf",
      level: "phd",
      course: "Converters, Devices, Meta-RF & Stochastic Grids",
      title: "Unit 6 · MMC, SiC/GaN, SOCP, PT-WPT & SAR",
      shortTitle: "Unit 6 · Adv",
      icon: "🔬",
      script: "units/u6-advanced-power-rf.js",
      chapters: [
        { id: "hvdc-mmc-converter", tier: "ms", title: "HVDC Modular Multilevel (MMC)", icon: "🗼", prompt: "Switch submodule count N = 4..16 and drag modulation index m to watch staircase THD drop!", formula: "V_arm = Σ S_k V_c,  THD ↓ as 1/N" },
        { id: "pn-junction", tier: "phd", title: "PN Junction, Bands & SiC/GaN", icon: "🔬", prompt: "Drag bias voltage Va to bend Ec/Ev bands—or switch to SiC/GaN wide-bandgap dv/dt mode!", formula: "W(Va) ∝ √(Vbi−Va) | I = Is(e^{Va/nVt}−1)" },
        { id: "subsynchronous-resonance-pss", tier: "ms", title: "Subsynchronous Resonance & PSS", icon: "〰️", prompt: "Drag series compensation %X_C and enable PSS damping to quell 18 Hz torsional shaft oscillations!", formula: "f_er = f₀ √(X_C / X_total)" },
        { id: "socp-ac-opf-relaxation", tier: "phd", title: "Convex SOCP AC-OPF Relaxation", icon: "🟢", prompt: "Drag the reactive load point inside the rotated second-order cone c² + s² ≤ v_i v_j!", formula: "P_ij² + Q_ij² ≤ v_i ℓ_ij  (Exact when gap = 0)" },
        { id: "metamaterial-metasurface", tier: "ms", title: "Metamaterial RIS Metasurface", icon: "🔮", prompt: "Drag anomalous reflection angle θ_r to program cell phases φ_n across the smart metasurface!", formula: "dφ/dx = k₀(sin θ_r − sin θ_i)" },
        { id: "pt-symmetric-wpt", tier: "ms", title: "PT-Symmetric Wireless Power", icon: "⚡", prompt: "Drag receiver distance d across the Exceptional Point (EP) to lock constant coupling efficiency!", formula: "κ > γ/2 ⇒ split modes keep η ≈ const" },
        { id: "chance-constrained-dispatch", tier: "phd", title: "Chance-Constrained Wind Dispatch", icon: "🎲", prompt: "Drag confidence ε and reserve margin R to bound wind-forecast line overflow risk ≤ ε!", formula: "P(aᵀw ≤ b) ≥ 1 − ε  ⇔  aᵀμ + z_{1−ε}‖Σ^{1/2}a‖ ≤ b" },
        { id: "sar-range-doppler", tier: "phd", title: "Radar SAR Range-Doppler", icon: "🛰️", prompt: "Drag chirp bandwidth B and aperture length L_a to sharpen 2D radar target resolution!", formula: "ΔR = c/(2B),  Δx_az = λR / (2 L_a)" },
      ],
    },
    {
      id: "u7-phd-frontiers",
      level: "phd",
      course: "Doctoral Power, Photonics & Quantum E&M",
      title: "Unit 7 · Bifurcations, Lyapunov, Rydberg & THz",
      shortTitle: "Unit 7 · PhD",
      icon: "🧬",
      script: "units/u7-phd-frontiers.js",
      chapters: [
        { id: "hopf-bifurcation-grid", tier: "phd", title: "Eigenvalues & Hopf Bifurcation", icon: "🦋", prompt: "Drag grid loading λ toward λ_c to watch complex eigenvalues cross Re(μ)=0 into limit cycles!", formula: "μ_{1,2}(λ_c) = ±jω₀ (Hopf Bifurcation)" },
        { id: "lyapunov-energy-grid", tier: "phd", title: "Multi-Machine Lyapunov Energy", icon: "⛰️", prompt: "Drag initial rotor state (δ₀, ω₀) inside the Lyapunov level set V(δ,ω) < V_cr to verify stability!", formula: "V(δ,ω) = ½Mω² − P_m δ − P_e cos δ" },
        { id: "mean-field-ev-charging", tier: "phd", title: "Mean-Field EV Charging Game", icon: "🚗", prompt: "Toggle Nash Valley-Filling vs Uncoordinated charging as 10,000 EVs flatten the overnight duck curve!", formula: "p(t) = c(D_0(t) + μ(t)) ⇒ Valley-Filling Nash" },
        { id: "topological-hall-isolator", tier: "phd", title: "Topological Hall Non-Reciprocal", icon: "🌀", prompt: "Switch Chiral Edge Mode direction B_bias to route RF power Port 1→2 while isolating Port 2→1!", formula: "S₂₁ ≈ 0 dB,  S₁₂ < −30 dB (Non-reciprocal)" },
        { id: "rydberg-quantum-sensing", tier: "phd", title: "Rydberg Quantum E-Field Sensor", icon: "⚛️", prompt: "Drag RF field amplitude E_RF to split the EIT transmission peak by Autler-Townes Δf_AT!", formula: "E_RF = 2πℏ Δf_AT / |d_RF|" },
        { id: "optimal-transport-resilience", tier: "phd", title: "Optimal Transport Grid Resilience", icon: "🚛", prompt: "Drag mobile battery depots to minimize Wasserstein W₂ transport distance to hurricane outages!", formula: "W₂²(μ, ν) = min_π ∫‖x − y‖² dπ(x,y)" },
        { id: "inverse-scattering-tomography", tier: "phd", title: "Microwave Inverse Tomography", icon: "🩻", prompt: "Drag the hidden dielectric target and step Born/Tikhonov iterations to reconstruct ε_r(x,y)!", formula: "min_χ ‖E_meas − G χ E‖² + α‖χ‖²" },
        { id: "terahertz-graphene-plasmonics", tier: "phd", title: "THz Graphene Plasmonic Guide", icon: "💎", prompt: "Drag gate Fermi energy E_F (eV) to shrink surface plasmon wavelength λ_sp ≪ λ₀ at Terahertz!", formula: "k_spp ≈ 2ε_eff ω² / (e² E_F / πℏ²)" },
      ],
    },
    {
      id: "u8-extra-case-studies",
      level: "phd",
      course: "Extra Material · Case Studies & Challenge Labs",
      title: "Unit 8 · Extra Material: Grids, EVs, Starlink & 5G",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-extra-case-studies.js",
      chapters: [
        { id: "hoover-dam-governor", tier: "3-6", isExtra: true, title: "Hoover Dam 60.00 Hz Governor", icon: "🌊", prompt: "Open and close the penstock water gate to hold the spinning dam generator right at 60.00 Hz!", formula: "df/dt = (P_water − P_city) / (2 H S)" },
        { id: "ev-800v-sic-inverter", tier: "7-12", isExtra: true, title: "EV 800V SiC & Regen Braking", icon: "🏎️", prompt: "Drag throttle vs regen pedal to drive 800 V SiC inverter phases and recapture hill energy!", formula: "I_line = P / 800 V (½ current vs 400 V)" },
        { id: "starlink-phased-beam", tier: "hs", isExtra: true, title: "Starlink LEO Phased Tracking", icon: "🛰️", prompt: "Drag the orbiting LEO satellite overhead as the dish steers electronic beams to hold link lock!", formula: "Δφ = (2π d / λ) sin θ_sat(t)" },
        { id: "blackout-n1-cascade", tier: "ug", isExtra: true, title: "Challenge: Stop N-1 Blackout!", icon: "🚨", prompt: "Trip Line 1–2 and rapidly shed load or re-dispatch before thermal overload cascades across all 3 buses!", formula: "N−1 Security: |F_ij^{(k)}| ≤ F_ij^max ∀ k" },
        { id: "lightning-arrester-surge", tier: "ug", isExtra: true, title: "Traveling Surge & MOV Arrester", icon: "⚡", prompt: "Fire a 400 kV traveling surge into an Open End vs MOV Surge Arrester to clamp voltage safely!", formula: "Γ_V = (Z_L − Z_0)/(Z_L + Z_0)" },
        { id: "wind-dfig-slip-power", tier: "ms", isExtra: true, title: "Wind DFIG Doubly-Fed Slip", icon: "🌬️", prompt: "Drag rotor wind speed from sub-sync to super-sync while RSC rotor power holds stator at 60 Hz!", formula: "f_stator = f_mech + f_rotor = 60 Hz" },
        { id: "submarine-hvdc-charging", tier: "ms", isExtra: true, title: "Subsea HVDC Cable Limit", icon: "🌊", prompt: "Drag undersea cable length 20→180 km in 50 Hz AC vs HVDC to beat reactive charging saturation!", formula: "I_c = ω C V L  (DC has ω = 0 ⇒ I_c = 0)" },
        { id: "microgrid-black-start", tier: "phd", isExtra: true, title: "Microgrid Black-Start Sync", icon: "🔋", prompt: "Match frequency Δf, voltage ΔV, and phase angle Δθ → 0° before closing the main synchro-breaker!", formula: "ΔV_sync = 2 V |sin(Δθ/2)|" },
        { id: "massive-mimo-nulls", tier: "phd", isExtra: true, title: "5G Massive MIMO Null Steering", icon: "📶", prompt: "Drag User & Interferer angles—activate Zero-Forcing precoding to steer deep nulls onto interferers!", formula: "W_ZF = Hᴴ(H Hᴴ)⁻¹ ⇒ h_j w_i = δ_ij" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "electrical",
    title: "Power & Signal Lab",
    icon: "🔌",
    subtitle: "68 interactive labs from static sparks & dynamos to smart grids, RF & quantum sensing.",
    help: "Drag charges, cranks, magnets, solar panels, filters, and grid controls directly on stage across 8 units from Ages 3–6 to PhD.",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
