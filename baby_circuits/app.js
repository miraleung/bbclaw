/* Circuit Studio — 69 interactive chapters across 8 units (Ages 3–6 to PhD + Extra). */
(() => {
  const S = window.StemStudio;
  const E = window.StemEngines || {};
  const C = E.common;
  const CS = E.circuits;
  const GW = E.graph;
  const FE = E.fields;

  const clamp = (v, lo, hi) => (C ? C.clamp(v, lo, hi) : Math.max(lo, Math.min(hi, v)));
  const lerp = (a, b, t) => (C ? C.lerp(a, b, t) : a + (b - a) * t);
  const safeDiv = (n, d, fb = 0) =>
    C ? C.safeDiv(n, d, fb) : !Number.isFinite(n) || !Number.isFinite(d) || d === 0 ? fb : n / d;
  const fmt = (v, d = 2, fb = "0") => (C ? C.fmt(v, d, fb) : Number.isFinite(v) ? v.toFixed(d) : fb);

  function wrapCtx(ctx) {
    if (ctx._cirWrapped) return ctx;
    const origStatus = ctx.status;
    ctx.status = (msg, tone = "") => {
      const s = String(msg || "");
      origStatus(s.length > 76 ? s.slice(0, 75) + "…" : s, tone);
    };
    ctx._cirWrapped = true;
    return ctx;
  }

  function addReadout(ctx, rows) {
    if (C && typeof C.readout === "function") {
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
    for (const n of nodes) {
      if (n && n.tagName === "BUTTON") {
        n.style.flex = "1 1 auto";
        n.style.whiteSpace = "normal";
        n.style.lineHeight = "1.15";
      }
    }
    const row = ctx.E("div", { class: "cir-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function panelBox(ctx, parent, x, y, w, h, opts = {}) {
    return ctx.shape(parent, "rect", {
      x,
      y,
      width: w,
      height: h,
      rx: opts.rx ?? 18,
      fill: opts.fill || "var(--cir-svg-panel-alt)",
      stroke: opts.stroke || "var(--cir-svg-panel-stroke)",
      "stroke-width": opts.strokeWidth ?? 1.8,
      ...(opts.attrs || {}),
    });
  }

  function makeClickable(el, label, fn) {
    if (!el) return el;
    el.classList.add("cir-clickable");
    el.setAttribute("role", "button");
    el.setAttribute("tabindex", "0");
    if (label) el.setAttribute("aria-label", label);
    el.addEventListener("click", fn);
    el.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        fn(e);
      }
    });
    return el;
  }

  function moveHandle(g, x, y, color = null, label = undefined) {
    if (!g || !Number.isFinite(x) || !Number.isFinite(y)) return;
    if (C && typeof C.updateHandle === "function") {
      C.updateHandle(g, x, y, { color, label });
      return;
    }
    g.querySelectorAll("circle").forEach((c) => {
      c.setAttribute("cx", fmt(x, 1));
      c.setAttribute("cy", fmt(y, 1));
    });
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", fmt(x, 1));
      t.setAttribute("y", fmt(y + 5, 1));
      if (label !== undefined) t.textContent = String(label);
    }
  }

  function rafLoop(ctx, fn) {
    if (C && typeof C.rafLoop === "function") return C.rafLoop(ctx, fn);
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

  function solveLinear(A, b) {
    if (CS && typeof CS.solveLinear === "function") return CS.solveLinear(A, b);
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
    return M.map((row) => row[n]);
  }

  function drawBattery(ctx, parent, x, y, label = "6 V") {
    const g = ctx.shape(parent, "g", {});
    ctx.shape(g, "rect", {
      x: x - 9,
      y: y - 30,
      width: 18,
      height: 7,
      rx: 2,
      fill: "var(--cir-svg-ink)",
    });
    ctx.shape(g, "rect", {
      x: x - 20,
      y: y - 24,
      width: 40,
      height: 48,
      rx: 7,
      fill: "var(--cir-svg-panel)",
      stroke: "var(--cir-svg-ink)",
      "stroke-width": 2.4,
    });
    ctx.shape(g, "rect", { x: x - 18, y: y - 22, width: 36, height: 20, rx: 4, fill: "#dc2626" });
    ctx.shape(g, "rect", { x: x - 18, y: y + 4, width: 36, height: 18, rx: 4, fill: "#f59e0b" });
    ctx.shape(g, "text", {
      x,
      y: y - 7,
      "text-anchor": "middle",
      "font-size": 15,
      "font-weight": 900,
      fill: "#ffffff",
      text: "+",
    });
    ctx.shape(g, "text", {
      x,
      y: y + 18,
      "text-anchor": "middle",
      "font-size": 16,
      "font-weight": 900,
      fill: "#0f172a",
      text: "−",
    });
    if (label) {
      ctx.shape(g, "text", {
        x: x + 28,
        y: y + 4,
        "text-anchor": "start",
        "font-size": 12,
        "font-weight": 800,
        fill: "var(--cir-svg-muted)",
        text: label,
      });
    }
    return g;
  }

  function drawBulb(ctx, parent, x, y, brightness = 0, label = "", broken = false) {
    const g = ctx.shape(parent, "g", {});
    const b = clamp(brightness, 0, 1.4);
    const halo = ctx.shape(g, "circle", {
      cx: x,
      cy: y - 8,
      r: 24 + b * 14,
      fill: "#facc15",
      opacity: b > 0.02 ? clamp(b * 0.38, 0.05, 0.55) : 0,
    });
    const rays = ctx.shape(g, "g", { opacity: b > 0.1 ? clamp(b, 0, 1) : 0 });
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      ctx.shape(rays, "line", {
        x1: x + Math.cos(a) * 28,
        y1: y - 8 + Math.sin(a) * 28,
        x2: x + Math.cos(a) * (35 + b * 10),
        y2: y - 8 + Math.sin(a) * (35 + b * 10),
        stroke: "#eab308",
        "stroke-width": 3,
        "stroke-linecap": "round",
      });
    }
    const glass = ctx.shape(g, "circle", {
      cx: x,
      cy: y - 8,
      r: 21,
      fill: b > 0.04 ? `rgba(253, 224, 71, ${clamp(0.25 + b * 0.65, 0.25, 0.95)})` : "var(--cir-svg-panel)",
      stroke: broken ? "var(--cir-svg-coral)" : b > 0.04 ? "#ca8a04" : "var(--cir-svg-ink)",
      "stroke-width": 2.5,
      "stroke-dasharray": broken ? "4 3" : "none",
    });
    ctx.shape(g, "path", {
      d: `M ${x - 7} ${y + 6} L ${x - 4} ${y - 10} L ${x} ${y - 4} L ${x + 4} ${y - 10} L ${x + 7} ${y + 6}`,
      fill: "none",
      stroke: b > 0.05 ? "#92400e" : "var(--cir-svg-muted)",
      "stroke-width": 2.4,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    });
    ctx.shape(g, "rect", {
      x: x - 11,
      y: y + 11,
      width: 22,
      height: 11,
      rx: 3,
      fill: "#94a3b8",
      stroke: "var(--cir-svg-ink)",
      "stroke-width": 1.8,
    });
    if (label) {
      ctx.shape(g, "text", {
        x,
        y: y + 45,
        "text-anchor": "middle",
        "font-size": 12,
        "font-weight": 800,
        fill: "var(--cir-svg-ink)",
        text: label,
      });
    }
    return { g, halo, rays, glass };
  }

  function createCanvasStage(ctx, ariaLabel = "Circuit simulation") {
    const wrap = ctx.E("div", { class: "cir-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: "640", height: "400", "aria-label": ariaLabel });
    const svg = ctx.svg(ariaLabel, "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);
    return { wrap, canvas, g2d: canvas.getContext("2d"), svg };
  }

  window.CircuitsShared = {
    C,
    CS,
    GW,
    FE,
    clamp,
    lerp,
    safeDiv,
    fmt,
    wrapCtx,
    addReadout,
    ctrlRow,
    panelBox,
    makeClickable,
    moveHandle,
    rafLoop,
    solveLinear,
    drawBattery,
    drawBulb,
    createCanvasStage,
  };

  // =========================================================================
  // UNIT 1 (3–6): Early Circuits & Switches (8 chapters, synchronous)
  // =========================================================================

  // 1.1 Complete the Loop (Preserved Ch.0)
  function mountCompleteLoop(ctx) {
    const svg = ctx.svg("Complete the circuit loop", "0 0 640 400");
    ctx.stage.append(svg);

    const state = {
      wires: [true, false, false],
      switchClosed: false,
      phase: 0,
    };

    panelBox(ctx, svg, 24, 24, 592, 352, { rx: 22 });

    const segDefs = [
      {
        id: 0,
        label: "Wire 1",
        d: "M 135 200 L 135 88 L 285 88",
        trayX: 195,
        trayY: 332,
        hit: { x: 120, y: 72, w: 175, h: 125 },
      },
      {
        id: 1,
        label: "Wire 2",
        d: "M 365 88 L 505 88 L 505 170",
        trayX: 320,
        trayY: 332,
        hit: { x: 355, y: 72, w: 168, h: 112 },
      },
      {
        id: 2,
        label: "Wire 3",
        d: "M 505 245 L 505 296 L 135 296 L 135 225",
        trayX: 445,
        trayY: 332,
        hit: { x: 125, y: 245, w: 395, h: 65 },
      },
    ];

    const slotGuides = [];
    const wirePaths = [];
    const trayTokens = [];

    for (const s of segDefs) {
      slotGuides.push(
        ctx.shape(svg, "path", {
          d: s.d,
          fill: "none",
          stroke: "var(--line-strong)",
          "stroke-width": 9,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
          "stroke-dasharray": "10 10",
        }),
      );
      const wp = ctx.shape(svg, "path", {
        d: s.d,
        fill: "none",
        stroke: "#d97706",
        "stroke-width": 9,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: 0,
      });
      wirePaths.push(wp);

      const hit = ctx.shape(svg, "rect", {
        x: s.hit.x,
        y: s.hit.y,
        width: s.hit.w,
        height: s.hit.h,
        fill: "transparent",
      });
      makeClickable(hit, `Toggle ${s.label}`, () => toggleWire(s.id));

      const token = ctx.shape(svg, "g", { class: "stem-draggable", style: "cursor: grab" });
      ctx.shape(token, "rect", {
        x: s.trayX - 50,
        y: s.trayY - 19,
        width: 100,
        height: 38,
        rx: 19,
        fill: "var(--cir-svg-panel)",
        stroke: "#d97706",
        "stroke-width": 2.4,
      });
      ctx.shape(token, "line", {
        x1: s.trayX - 34,
        y1: s.trayY,
        x2: s.trayX - 2,
        y2: s.trayY,
        stroke: "#d97706",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });
      ctx.shape(token, "text", {
        x: s.trayX + 20,
        y: s.trayY + 4,
        "text-anchor": "middle",
        "font-size": 11.5,
        "font-weight": 800,
        fill: "var(--cir-svg-ink)",
        text: s.label,
      });
      ctx.drag(token, {
        onStart() {
          ctx.sfx.pop();
        },
        onMove(px, py) {
          token.setAttribute("transform", `translate(${px - s.trayX}, ${py - s.trayY})`);
        },
        onEnd(px, py) {
          token.setAttribute("transform", "translate(0,0)");
          const distToTray = Math.hypot(px - s.trayX, py - s.trayY);
          if (distToTray < 28) {
            toggleWire(s.id);
          } else if (py < 305) {
            state.wires[s.id] = true;
            ctx.sfx.chime();
            update();
          }
        },
      });
      trayTokens.push(token);
    }

    const switchGroup = ctx.shape(svg, "g", {});
    ctx.shape(switchGroup, "circle", { cx: 285, cy: 88, r: 7, fill: "var(--cir-svg-ink)" });
    ctx.shape(switchGroup, "circle", { cx: 365, cy: 88, r: 7, fill: "var(--cir-svg-ink)" });
    const switchArm = ctx.shape(switchGroup, "line", {
      x1: 285,
      y1: 88,
      x2: 355,
      y2: 48,
      stroke: "#0284c7",
      "stroke-width": 7,
      "stroke-linecap": "round",
    });
    const switchKnob = ctx.shape(switchGroup, "circle", {
      cx: 355,
      cy: 48,
      r: 10,
      fill: "#0284c7",
      stroke: "#ffffff",
      "stroke-width": 2,
    });
    ctx.shape(switchGroup, "rect", { x: 268, y: 32, width: 112, height: 88, fill: "transparent" });
    const switchLbl = ctx.shape(switchGroup, "text", {
      x: 325,
      y: 114,
      "text-anchor": "middle",
      "font-size": 12,
      "font-weight": 800,
      fill: "var(--cir-svg-muted)",
      text: "Switch: OPEN",
    });
    makeClickable(switchGroup, "Toggle flashlight switch", () => {
      state.switchClosed = !state.switchClosed;
      ctx.sfx.pop();
      update();
    });

    drawBattery(ctx, svg, 135, 200, "3.0 V");
    const bulb = drawBulb(ctx, svg, 505, 195, 0, "Lamp");

    const dotsLayer = ctx.shape(svg, "g", { opacity: 0 });
    const dots = Array.from({ length: 14 }, () =>
      ctx.shape(dotsLayer, "circle", {
        r: 5,
        fill: "#fde047",
        stroke: "#ca8a04",
        "stroke-width": 1.5,
      }),
    );

    const loopPts = [
      [135, 200],
      [135, 88],
      [505, 88],
      [505, 296],
      [135, 296],
      [135, 200],
    ];
    const segLens = [];
    let totalLen = 0;
    for (let i = 0; i < loopPts.length - 1; i++) {
      const l = Math.hypot(loopPts[i + 1][0] - loopPts[i][0], loopPts[i + 1][1] - loopPts[i][1]);
      segLens.push(l);
      totalLen += l;
    }
    function sampleLoop(t) {
      let d = (((t % 1) + 1) % 1) * totalLen;
      for (let i = 0; i < segLens.length; i++) {
        if (d <= segLens[i]) {
          const u = d / segLens[i];
          return [
            loopPts[i][0] + (loopPts[i + 1][0] - loopPts[i][0]) * u,
            loopPts[i][1] + (loopPts[i + 1][1] - loopPts[i][1]) * u,
          ];
        }
        d -= segLens[i];
      }
      return loopPts[0];
    }

    function toggleWire(idx) {
      state.wires[idx] = !state.wires[idx];
      ctx.sfx.pop();
      update();
    }

    const btnSwitch = ctx.btn("Close Switch", () => {
      state.switchClosed = !state.switchClosed;
      ctx.sfx.pop();
      update();
    }, { primary: true });
    const btnAll = ctx.btn("Snap All", () => {
      state.wires = [true, true, true];
      state.switchClosed = true;
      ctx.sfx.win();
      update();
    });
    const btnReset = ctx.btn("Reset", () => {
      state.wires = [true, false, false];
      state.switchClosed = false;
      ctx.sfx.pop();
      update();
    });
    ctrlRow(ctx, [btnSwitch, btnAll, btnReset]);

    let wasLit = false;
    function update() {
      const wiredCount = state.wires.filter(Boolean).length;
      const isClosed = wiredCount === 3 && state.switchClosed;

      wirePaths.forEach((p, i) => p.setAttribute("opacity", state.wires[i] ? "1" : "0"));
      slotGuides.forEach((g, i) => g.setAttribute("opacity", state.wires[i] ? "0.18" : "1"));
      trayTokens.forEach((t, i) => t.setAttribute("opacity", state.wires[i] ? "0.35" : "1"));

      const tipX = state.switchClosed ? 365 : 355;
      const tipY = state.switchClosed ? 88 : 48;
      switchArm.setAttribute("x2", String(tipX));
      switchArm.setAttribute("y2", String(tipY));
      switchKnob.setAttribute("cx", String(tipX));
      switchKnob.setAttribute("cy", String(tipY));
      switchLbl.textContent = "Switch: " + (state.switchClosed ? "CLOSED" : "OPEN");

      bulb.halo.setAttribute("opacity", isClosed ? "0.42" : "0");
      bulb.rays.setAttribute("opacity", isClosed ? "1" : "0");
      bulb.glass.setAttribute("fill", isClosed ? "#fde047" : "var(--cir-svg-panel)");
      bulb.glass.setAttribute("stroke", isClosed ? "#ca8a04" : "var(--cir-svg-ink)");
      dotsLayer.setAttribute("opacity", isClosed ? "1" : "0");

      if (isClosed && !wasLit) ctx.sfx.win();
      wasLit = isClosed;

      btnSwitch.textContent = state.switchClosed ? "Open Switch" : "Close Switch";
      ctx.status(
        isClosed
          ? "💡 Complete Loop! Current is flowing!"
          : `Wires snapped: ${wiredCount}/3 · Switch ${state.switchClosed ? "Closed" : "Open"}`,
        isClosed ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Circuit State", isClosed ? "Closed Loop ✓" : "Open Gap", isClosed ? "var(--success)" : "var(--coral)"],
        ["Wires Snapped", `${wiredCount} / 3`],
        ["Current Flow", isClosed ? "0.30 A" : "0.00 A"],
        ["Bulb", isClosed ? "Shining Bright" : "Off"],
      ]);
    }

    rafLoop(ctx, (dt) => {
      if (state.wires.every(Boolean) && state.switchClosed) {
        state.phase = (state.phase + dt * 0.25) % 1;
        dots.forEach((d, i) => {
          const [x, y] = sampleLoop(state.phase + i / dots.length);
          d.setAttribute("cx", x.toFixed(1));
          d.setAttribute("cy", y.toFixed(1));
        });
      }
    });

    update();
  }

  // 1.2 Series vs Parallel Bulbs (Preserved ID)
  function mountSeriesParallel(ctx) {
    const svg = ctx.svg("Series and parallel circuits", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { mode: "parallel", bulbA: true, bulbB: true, phase: 0 };
    panelBox(ctx, svg, 24, 24, 592, 352, { rx: 22 });

    const wireLayer = ctx.shape(svg, "g", {});
    const dotsLayer = ctx.shape(svg, "g", {});
    const bulbLayer = ctx.shape(svg, "g", {});

    drawBattery(ctx, svg, 110, 200, "9 V");

    const modeChips = ctx.chipGroup(
      [
        { value: "series", label: "Series Chain" },
        { value: "parallel", label: "Parallel" },
      ],
      state.mode,
      (v) => {
        state.mode = v;
        render();
      },
    );
    const btnA = ctx.btn("Bulb A: In", () => {
      state.bulbA = !state.bulbA;
      ctx.sfx.pop();
      render();
    });
    const btnB = ctx.btn("Bulb B: In", () => {
      state.bulbB = !state.bulbB;
      ctx.sfx.pop();
      render();
    });
    ctrlRow(ctx, [modeChips]);
    ctrlRow(ctx, [btnA, btnB]);

    const dotsA = Array.from({ length: 8 }, () =>
      ctx.shape(dotsLayer, "circle", { r: 4.5, fill: "#fde047", stroke: "#ca8a04", "stroke-width": 1.2 }),
    );
    const dotsB = Array.from({ length: 6 }, () =>
      ctx.shape(dotsLayer, "circle", { r: 4.5, fill: "#38bdf8", stroke: "#0284c7", "stroke-width": 1.2 }),
    );

    function render() {
      wireLayer.replaceChildren();
      bulbLayer.replaceChildren();

      const R = 10;
      let bA = 0, bB = 0, iTotal = 0, iA = 0, iB = 0;

      if (state.mode === "series") {
        ctx.shape(wireLayer, "path", {
          d: "M 110 180 L 110 92 L 520 92 L 520 308 L 110 308 L 110 220",
          fill: "none",
          stroke: "#d97706",
          "stroke-width": 7,
          "stroke-linejoin": "round",
        });
        const closed = state.bulbA && state.bulbB;
        if (closed) {
          iTotal = 9 / (2 * R);
          iA = iTotal;
          iB = iTotal;
          bA = 0.52;
          bB = 0.52;
        }
        const gA = drawBulb(ctx, bulbLayer, 285, 92, bA, "Bulb A (Tap)", !state.bulbA);
        const gB = drawBulb(ctx, bulbLayer, 455, 92, bB, "Bulb B (Tap)", !state.bulbB);
        makeClickable(gA.g, "Toggle Bulb A", () => {
          state.bulbA = !state.bulbA;
          ctx.sfx.pop();
          render();
        });
        makeClickable(gB.g, "Toggle Bulb B", () => {
          state.bulbB = !state.bulbB;
          ctx.sfx.pop();
          render();
        });
      } else {
        ctx.shape(wireLayer, "path", {
          d: "M 110 180 L 110 92 L 490 92 M 110 220 L 110 308 L 490 308",
          fill: "none",
          stroke: "#d97706",
          "stroke-width": 7,
          "stroke-linejoin": "round",
        });
        ctx.shape(wireLayer, "line", { x1: 310, y1: 92, x2: 310, y2: 308, stroke: "#d97706", "stroke-width": 7 });
        ctx.shape(wireLayer, "line", { x1: 490, y1: 92, x2: 490, y2: 308, stroke: "#d97706", "stroke-width": 7 });

        if (state.bulbA) {
          iA = 9 / R;
          bA = 1.0;
        }
        if (state.bulbB) {
          iB = 9 / R;
          bB = 1.0;
        }
        iTotal = iA + iB;

        const gA = drawBulb(ctx, bulbLayer, 310, 198, bA, "", !state.bulbA);
        const gB = drawBulb(ctx, bulbLayer, 490, 198, bB, "", !state.bulbB);
        const lblA = C.callout(ctx, bulbLayer, 310, 260, "Bulb A (Tap)", {
          fontSize: 11.5,
          bg: "var(--cir-svg-panel)",
          stroke: "var(--cir-svg-panel-stroke)",
          color: "var(--cir-svg-ink)",
          pointerEvents: "auto",
        });
        const lblB = C.callout(ctx, bulbLayer, 490, 260, "Bulb B (Tap)", {
          fontSize: 11.5,
          bg: "var(--cir-svg-panel)",
          stroke: "var(--cir-svg-panel-stroke)",
          color: "var(--cir-svg-ink)",
          pointerEvents: "auto",
        });
        const toggleA = () => {
          state.bulbA = !state.bulbA;
          ctx.sfx.pop();
          render();
        };
        const toggleB = () => {
          state.bulbB = !state.bulbB;
          ctx.sfx.pop();
          render();
        };
        makeClickable(gA.g, "Toggle Bulb A", toggleA);
        makeClickable(lblA.g, "Toggle Bulb A", toggleA);
        makeClickable(gB.g, "Toggle Bulb B", toggleB);
        makeClickable(lblB.g, "Toggle Bulb B", toggleB);

        ctx.shape(wireLayer, "text", {
          x: 310,
          y: 74,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          fill: "var(--cir-svg-blue)",
          text: `I_A = ${iA.toFixed(2)} A`,
        });
        ctx.shape(wireLayer, "text", {
          x: 490,
          y: 74,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          fill: "var(--cir-svg-blue)",
          text: `I_B = ${iB.toFixed(2)} A`,
        });
      }

      btnA.textContent = "Bulb A: " + (state.bulbA ? "In" : "Out");
      btnB.textContent = "Bulb B: " + (state.bulbB ? "In" : "Out");

      ctx.status(
        state.mode === "series"
          ? state.bulbA && state.bulbB
            ? "Series: bulbs share 9 V (4.5 V each — dimmer)."
            : "Series broken! Unscrewing one turns BOTH off."
          : `Parallel: ${[state.bulbA && "A", state.bulbB && "B"].filter(Boolean).join(" & ") || "None"} shining bright at 9 V!`,
        iTotal > 0 ? "good" : "warn",
      );

      addReadout(ctx, [
        ["Topology", state.mode === "series" ? "Series" : "Parallel"],
        ["Source Current", iTotal.toFixed(2) + " A"],
        ["Branch A / B", `${iA.toFixed(2)} A / ${iB.toFixed(2)} A`],
        ["Bulb Voltage", state.mode === "series" ? (iTotal > 0 ? "4.5 V" : "0 V") : "9.0 V"],
      ]);
    }

    const seriesPts = [[110, 200], [110, 92], [520, 92], [520, 308], [110, 308], [110, 200]];
    const parAPts = [[110, 200], [110, 92], [310, 92], [310, 308], [110, 308], [110, 200]];
    const parBPts = [[110, 200], [110, 92], [490, 92], [490, 308], [110, 308], [110, 200]];

    function placeDots(list, pts, phase) {
      list.forEach((d, i) => {
        const t = (phase + i / list.length) % 1;
        const seg = Math.floor(t * (pts.length - 1));
        const u = (t * (pts.length - 1)) % 1;
        const p0 = pts[seg];
        const p1 = pts[seg + 1];
        d.setAttribute("cx", (p0[0] + (p1[0] - p0[0]) * u).toFixed(1));
        d.setAttribute("cy", (p0[1] + (p1[1] - p0[1]) * u).toFixed(1));
      });
    }

    rafLoop(ctx, (dt) => {
      state.phase = (state.phase + dt * 0.25) % 1;
      if (state.mode === "series") {
        const on = state.bulbA && state.bulbB;
        dotsA.forEach((d) => d.setAttribute("opacity", on ? "1" : "0"));
        dotsB.forEach((d) => d.setAttribute("opacity", "0"));
        if (on) placeDots(dotsA, seriesPts, state.phase * 0.7);
      } else {
        dotsA.forEach((d) => d.setAttribute("opacity", state.bulbA ? "1" : "0"));
        dotsB.forEach((d) => d.setAttribute("opacity", state.bulbB ? "1" : "0"));
        if (state.bulbA) placeDots(dotsA, parAPts, state.phase);
        if (state.bulbB) placeDots(dotsB, parBPts, state.phase);
      }
    });

    render();
  }

  // 1.3 Buzzer & Motor Switches
  function mountBuzzerMotorSwitches(ctx) {
    const svg = ctx.svg("Buzzer and fan motor switches", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { master: true, fanSw: true, buzzSw: false, angle: 0, buzzPhase: 0 };
    panelBox(ctx, svg, 24, 24, 592, 352, { rx: 22 });

    // Power rails
    ctx.shape(svg, "path", { d: "M 110 170 L 110 88 L 510 88 M 110 230 L 110 316 L 510 316", fill: "none", stroke: "#d97706", "stroke-width": 7, "stroke-linejoin": "round" });
    ctx.shape(svg, "line", { x1: 315, y1: 88, x2: 315, y2: 316, stroke: "#d97706", "stroke-width": 6 });
    ctx.shape(svg, "line", { x1: 510, y1: 88, x2: 510, y2: 316, stroke: "#d97706", "stroke-width": 6 });
    drawBattery(ctx, svg, 110, 200, "6 V");

    // Master switch at (165..225, y=88)
    const masterG = ctx.shape(svg, "g", {});
    ctx.shape(masterG, "rect", { x: 155, y: 50, width: 82, height: 60, fill: "var(--cir-svg-panel-alt)" });
    ctx.shape(masterG, "circle", { cx: 164, cy: 88, r: 6, fill: "var(--cir-svg-ink)" });
    ctx.shape(masterG, "circle", { cx: 228, cy: 88, r: 6, fill: "var(--cir-svg-ink)" });
    const masterArm = ctx.shape(masterG, "line", { x1: 164, y1: 88, x2: 228, y2: 88, stroke: "#0284c7", "stroke-width": 6.5, "stroke-linecap": "round" });
    ctx.shape(masterG, "text", { x: 196, y: 118, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Master Switch" });
    makeClickable(masterG, "Toggle Master Switch", () => {
      state.master = !state.master;
      ctx.sfx.pop();
      render();
    });

    // Branch switches
    function makeBranchSw(x, y, label, key) {
      const g = ctx.shape(svg, "g", {});
      ctx.shape(g, "rect", { x: x - 34, y: y - 34, width: 68, height: 68, rx: 14, fill: "var(--cir-svg-panel)", stroke: "var(--cir-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(g, "circle", { cx: x, cy: y - 22, r: 5, fill: "var(--cir-svg-ink)" });
      ctx.shape(g, "circle", { cx: x, cy: y + 22, r: 5, fill: "var(--cir-svg-ink)" });
      const arm = ctx.shape(g, "line", { x1: x, y1: y + 22, x2: x, y2: y - 22, stroke: "#0f766e", "stroke-width": 6, "stroke-linecap": "round" });
      const txt = ctx.shape(g, "text", { x: x - 44, y: y + 4, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: label });
      makeClickable(g, `Toggle ${label}`, () => {
        state[key] = !state[key];
        if (key === "buzzSw" && state.master && state.buzzSw) ctx.sfx.chime();
        else ctx.sfx.pop();
        render();
      });
      return { arm, txt };
    }
    const fanSwUI = makeBranchSw(315, 138, "Fan Sw", "fanSw");
    const buzzSwUI = makeBranchSw(510, 138, "Bell Sw", "buzzSw");

    // Fan motor at (315, 248)
    const fanG = ctx.shape(svg, "g", {});
    ctx.shape(fanG, "circle", { cx: 315, cy: 248, r: 42, fill: "var(--cir-svg-panel)", stroke: "#0284c7", "stroke-width": 3 });
    const fanRotor = ctx.shape(fanG, "g", { transform: "translate(315 248)" });
    for (let i = 0; i < 3; i++) {
      ctx.shape(fanRotor, "ellipse", {
        cx: 0,
        cy: -18,
        rx: 9,
        ry: 18,
        fill: "#38bdf8",
        stroke: "#0369a1",
        "stroke-width": 1.8,
        transform: `rotate(${i * 120})`,
      });
    }
    ctx.shape(fanRotor, "circle", { cx: 0, cy: 0, r: 7, fill: "var(--cir-svg-ink)" });
    ctx.shape(svg, "text", { x: 315, y: 306, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Fan Motor (Tap)" });
    makeClickable(fanG, "Toggle Fan Motor", () => {
      state.fanSw = !state.fanSw;
      ctx.sfx.pop();
      render();
    });

    // Buzzer bell at (510, 248)
    const buzzG = ctx.shape(svg, "g", {});
    const buzzRing1 = ctx.shape(buzzG, "circle", { cx: 510, cy: 248, r: 46, fill: "none", stroke: "#f59e0b", "stroke-width": 3, opacity: 0 });
    const buzzRing2 = ctx.shape(buzzG, "circle", { cx: 510, cy: 248, r: 58, fill: "none", stroke: "#f59e0b", "stroke-width": 2.5, opacity: 0 });
    const buzzBody = ctx.shape(buzzG, "circle", { cx: 510, cy: 248, r: 34, fill: "var(--cir-svg-panel)", stroke: "#d97706", "stroke-width": 3 });
    ctx.shape(buzzG, "text", { x: 510, y: 256, "text-anchor": "middle", "font-size": 24, text: "🔔" });
    ctx.shape(svg, "text", { x: 510, y: 306, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Buzzer (Tap)" });
    makeClickable(buzzG, "Toggle Buzzer", () => {
      state.buzzSw = !state.buzzSw;
      if (state.master && state.buzzSw) ctx.sfx.chime();
      else ctx.sfx.pop();
      render();
    });

    const btnMaster = ctx.btn("Master: ON", () => {
      state.master = !state.master;
      ctx.sfx.pop();
      render();
    }, { primary: true });
    const btnFan = ctx.btn("Fan: ON", () => {
      state.fanSw = !state.fanSw;
      ctx.sfx.pop();
      render();
    });
    const btnBuzz = ctx.btn("Bell: OFF", () => {
      state.buzzSw = !state.buzzSw;
      if (state.master && state.buzzSw) ctx.sfx.chime();
      else ctx.sfx.pop();
      render();
    });
    ctrlRow(ctx, [btnMaster, btnFan, btnBuzz]);

    function render() {
      const fanOn = state.master && state.fanSw;
      const buzzOn = state.master && state.buzzSw;

      masterArm.setAttribute("x2", state.master ? "228" : "216");
      masterArm.setAttribute("y2", state.master ? "88" : "58");
      fanSwUI.arm.setAttribute("x2", state.fanSw ? "315" : "336");
      fanSwUI.arm.setAttribute("y2", state.fanSw ? "116" : "122");
      buzzSwUI.arm.setAttribute("x2", state.buzzSw ? "510" : "531");
      buzzSwUI.arm.setAttribute("y2", state.buzzSw ? "116" : "122");

      buzzBody.setAttribute("fill", buzzOn ? "#fef3c7" : "var(--cir-svg-panel)");

      btnMaster.textContent = "Master: " + (state.master ? "ON" : "OFF");
      btnFan.textContent = "Fan: " + (state.fanSw ? "ON" : "OFF");
      btnBuzz.textContent = "Bell: " + (state.buzzSw ? "ON" : "OFF");

      const parts = [fanOn && "Fan spinning", buzzOn && "Bell ringing"].filter(Boolean);
      ctx.status(
        !state.master
          ? "Master Switch is OFF — both gadgets rest quietly."
          : parts.length
            ? `⚡ ${parts.join(" & ")}!`
            : "Master is ON — tap Fan or Bell switch to start!",
        parts.length ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Master Switch", state.master ? "Closed ✓" : "Open", state.master ? "var(--success)" : "var(--coral)"],
        ["Motor Fan", fanOn ? "Spinning" : "Stopped"],
        ["Buzzer Bell", buzzOn ? "Ringing ♪" : "Silent"],
        ["Total Current", ((fanOn ? 0.35 : 0) + (buzzOn ? 0.15 : 0)).toFixed(2) + " A"],
      ]);
    }

    rafLoop(ctx, (dt) => {
      if (state.master && state.fanSw) {
        state.angle = (state.angle + dt * 420) % 360;
        fanRotor.setAttribute("transform", `translate(315 248) rotate(${state.angle.toFixed(1)})`);
      }
      if (state.master && state.buzzSw) {
        state.buzzPhase = (state.buzzPhase + dt * 3.2) % 1;
        const p1 = state.buzzPhase;
        const p2 = (state.buzzPhase + 0.5) % 1;
        buzzRing1.setAttribute("r", (36 + p1 * 24).toFixed(1));
        buzzRing1.setAttribute("opacity", (1 - p1).toFixed(2));
        buzzRing2.setAttribute("r", (36 + p2 * 24).toFixed(1));
        buzzRing2.setAttribute("opacity", (1 - p2).toFixed(2));
      } else {
        buzzRing1.setAttribute("opacity", "0");
        buzzRing2.setAttribute("opacity", "0");
      }
    });

    render();
  }

  // 1.4 Conductor vs Insulator Bridge
  function mountConductorInsulator(ctx) {
    const svg = ctx.svg("Conductor vs insulator bridge tester", "0 0 640 400");
    ctx.stage.append(svg);

    const materials = [
      { id: "key", icon: "🔑", name: "Brass Key", conducts: 1.0, note: "Metal lets charges glide!" },
      { id: "clip", icon: "📎", name: "Steel Clip", conducts: 0.95, note: "Steel carries current fast!" },
      { id: "pencil", icon: "✏️", name: "Graphite", conducts: 0.45, note: "Carbon conducts weakly!" },
      { id: "wood", icon: "🪵", name: "Wood Spoon", conducts: 0, note: "Wood blocks electric flow." },
      { id: "eraser", icon: "🧽", name: "Rubber", conducts: 0, note: "Rubber insulates safely!" },
      { id: "brick", icon: "🧱", name: "Clay Brick", conducts: 0, note: "Ceramic holds back charge." },
    ];
    let selected = materials[0];
    let phase = 0;

    panelBox(ctx, svg, 24, 24, 592, 352, { rx: 22 });

    // Circuit loop with gap at top center (x=250..390, y=95)
    ctx.shape(svg, "path", {
      d: "M 130 175 L 130 95 L 248 95 M 392 95 L 510 95 L 510 278 L 130 278 L 130 225",
      fill: "none",
      stroke: "#d97706",
      "stroke-width": 7,
      "stroke-linejoin": "round",
    });
    drawBattery(ctx, svg, 130, 200, "4.5 V");
    const bulb = drawBulb(ctx, svg, 510, 185, 1.0, "Tester Bulb");

    // Bridge gap slot
    ctx.shape(svg, "rect", {
      x: 248,
      y: 66,
      width: 144,
      height: 58,
      rx: 14,
      fill: "var(--cir-svg-panel)",
      stroke: "#0284c7",
      "stroke-width": 2.5,
      "stroke-dasharray": "6 5",
    });
    ctx.shape(svg, "circle", { cx: 248, cy: 95, r: 7, fill: "var(--cir-svg-ink)" });
    ctx.shape(svg, "circle", { cx: 392, cy: 95, r: 7, fill: "var(--cir-svg-ink)" });
    const bridgeIcon = ctx.shape(svg, "text", { x: 282, y: 103, "text-anchor": "middle", "font-size": 24, text: selected.icon });
    const bridgeName = ctx.shape(svg, "text", { x: 342, y: 100, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: selected.name });

    const dotsLayer = ctx.shape(svg, "g", {});
    const dots = Array.from({ length: 10 }, () =>
      ctx.shape(dotsLayer, "circle", { r: 4.5, fill: "#fde047", stroke: "#ca8a04", "stroke-width": 1.2 }),
    );

    // Tray of 6 draggable/clickable objects at bottom (y=328)
    const cardEls = new Map();
    materials.forEach((m, i) => {
      const cx = 78 + i * 96;
      const cy = 330;
      const g = ctx.shape(svg, "g", {});
      const box = ctx.shape(g, "rect", {
        x: cx - 42,
        y: cy - 28,
        width: 84,
        height: 56,
        rx: 14,
        fill: "var(--cir-svg-panel)",
        stroke: "var(--cir-svg-panel-stroke)",
        "stroke-width": 2.2,
      });
      ctx.shape(g, "text", { x: cx, y: cy - 2, "text-anchor": "middle", "font-size": 21, text: m.icon });
      ctx.shape(g, "text", { x: cx, y: cy + 19, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: m.name.split(" ")[0] });
      makeClickable(g, `Test ${m.name}`, () => pick(m));
      cardEls.set(m.id, box);
    });

    const row1 = materials.slice(0, 3).map((m) =>
      ctx.btn(`${m.icon} ${m.name.split(" ")[0]}`, () => pick(m)),
    );
    const row2 = materials.slice(3).map((m) =>
      ctx.btn(`${m.icon} ${m.name.split(" ")[0]}`, () => pick(m)),
    );
    ctrlRow(ctx, row1);
    ctrlRow(ctx, row2);

    function pick(m) {
      selected = m;
      if (m.conducts > 0.6) ctx.sfx.win();
      else if (m.conducts > 0) ctx.sfx.chime();
      else ctx.sfx.pop();
      render();
    }

    function render() {
      bridgeIcon.textContent = selected.icon;
      bridgeName.textContent = selected.name;
      for (const [id, box] of cardEls.entries()) {
        const isSel = id === selected.id;
        box.setAttribute("stroke", isSel ? "#0d7a5f" : "var(--cir-svg-panel-stroke)");
        box.setAttribute("stroke-width", isSel ? "3.2" : "2.2");
      }
      const b = selected.conducts;
      bulb.halo.setAttribute("opacity", b > 0 ? (0.4 * b).toFixed(2) : "0");
      bulb.rays.setAttribute("opacity", b > 0 ? b.toFixed(2) : "0");
      bulb.glass.setAttribute("fill", b > 0 ? `rgba(253, 224, 71, ${clamp(0.3 + b * 0.65, 0.3, 0.95)})` : "var(--cir-svg-panel)");
      dotsLayer.setAttribute("opacity", b > 0 ? "1" : "0");

      ctx.status(
        `${selected.icon} ${selected.name}: ${selected.note}`,
        b >= 0.8 ? "good" : b > 0 ? "warn" : "danger",
      );
      addReadout(ctx, [
        ["Test Material", `${selected.icon} ${selected.name}`],
        ["Type", b >= 0.8 ? "Conductor ✓" : b > 0 ? "Weak Conductor" : "Insulator ✗", b > 0 ? "var(--success)" : "var(--coral)"],
        ["Lamp Glow", `${Math.round(b * 100)}%`],
        ["Current", `${(b * 0.45).toFixed(2)} A`],
      ]);
    }

    const pts = [[130, 200], [130, 95], [510, 95], [510, 278], [130, 278], [130, 200]];
    rafLoop(ctx, (dt) => {
      if (selected.conducts > 0) {
        phase = (phase + dt * 0.28 * selected.conducts) % 1;
        dots.forEach((d, i) => {
          const t = (phase + i / dots.length) % 1;
          const seg = Math.floor(t * 5);
          const u = (t * 5) % 1;
          const p0 = pts[seg];
          const p1 = pts[seg + 1];
          d.setAttribute("cx", (p0[0] + (p1[0] - p0[0]) * u).toFixed(1));
          d.setAttribute("cy", (p0[1] + (p1[1] - p0[1]) * u).toFixed(1));
        });
      }
    });

    render();
  }

  // 1.5 Short-Circuit Fuse (Preserved ID)
  function mountShortFuse(ctx) {
    const svg = ctx.svg("Short circuit and fuse protection", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { switchOn: true, bypassOn: false, fuseBlown: false, phase: 0 };
    panelBox(ctx, svg, 24, 24, 592, 352, { rx: 22 });

    const mainWire = ctx.shape(svg, "path", {
      d: "M 130 200 L 130 92 L 510 92 L 510 298 L 130 298 L 130 200",
      fill: "none",
      stroke: "#d97706",
      "stroke-width": 8,
      "stroke-linejoin": "round",
    });

    const bypassGroup = ctx.shape(svg, "g", {});
    const bypassLine = ctx.shape(bypassGroup, "line", {
      x1: 330,
      y1: 92,
      x2: 330,
      y2: 298,
      stroke: "var(--line-strong)",
      "stroke-width": 8,
      "stroke-dasharray": "9 8",
    });
    ctx.shape(bypassGroup, "rect", { x: 266, y: 110, width: 128, height: 170, fill: "transparent" });
    const bypassTag = ctx.shape(bypassGroup, "rect", {
      x: 264,
      y: 176,
      width: 132,
      height: 36,
      rx: 18,
      fill: "var(--cir-svg-panel)",
      stroke: "var(--cir-svg-panel-stroke)",
      "stroke-width": 2,
    });
    const bypassTxt = ctx.shape(bypassGroup, "text", {
      x: 330,
      y: 199,
      "text-anchor": "middle",
      "font-size": 12,
      "font-weight": 800,
      fill: "var(--cir-svg-ink)",
      text: "Bypass: OFF",
    });
    makeClickable(bypassGroup, "Toggle bypass short wire", () => {
      state.bypassOn = !state.bypassOn;
      ctx.sfx.pop();
      evaluate();
    });

    const fuseGroup = ctx.shape(svg, "g", {});
    ctx.shape(fuseGroup, "rect", {
      x: 185,
      y: 74,
      width: 80,
      height: 36,
      rx: 14,
      fill: "var(--cir-svg-panel)",
      stroke: "#0284c7",
      "stroke-width": 2.5,
    });
    ctx.shape(fuseGroup, "rect", { x: 185, y: 74, width: 14, height: 36, rx: 4, fill: "#94a3b8" });
    ctx.shape(fuseGroup, "rect", { x: 251, y: 74, width: 14, height: 36, rx: 4, fill: "#94a3b8" });
    const fuseIntact = ctx.shape(fuseGroup, "line", { x1: 199, y1: 92, x2: 251, y2: 92, stroke: "#eab308", "stroke-width": 4 });
    const fuseBroken = ctx.shape(fuseGroup, "path", {
      d: "M 199 92 L 218 84 M 232 100 L 251 92",
      fill: "none",
      stroke: "#ef4444",
      "stroke-width": 4,
      "stroke-linecap": "round",
      opacity: 0,
    });
    const fuseLabel = ctx.shape(fuseGroup, "text", {
      x: 225,
      y: 62,
      "text-anchor": "middle",
      "font-size": 12,
      "font-weight": 800,
      fill: "var(--cir-svg-ink)",
      text: "2 A Fuse (OK)",
    });
    makeClickable(fuseGroup, "Replace fuse", () => {
      if (state.fuseBlown) {
        state.fuseBlown = false;
        ctx.sfx.chime();
        evaluate();
      }
    });

    const swGroup = ctx.shape(svg, "g", {});
    ctx.shape(swGroup, "rect", { x: 382, y: 52, width: 80, height: 55, fill: "var(--cir-svg-panel-alt)" });
    ctx.shape(swGroup, "circle", { cx: 388, cy: 92, r: 6, fill: "var(--cir-svg-ink)" });
    ctx.shape(swGroup, "circle", { cx: 452, cy: 92, r: 6, fill: "var(--cir-svg-ink)" });
    const swArm = ctx.shape(swGroup, "line", {
      x1: 388,
      y1: 92,
      x2: 452,
      y2: 92,
      stroke: "#0284c7",
      "stroke-width": 6,
      "stroke-linecap": "round",
    });
    ctx.shape(swGroup, "text", { x: 420, y: 62, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Switch" });
    makeClickable(swGroup, "Toggle circuit switch", () => {
      state.switchOn = !state.switchOn;
      ctx.sfx.pop();
      evaluate();
    });

    drawBattery(ctx, svg, 130, 200, "6 V");
    const bulb = drawBulb(ctx, svg, 510, 198, 1, "Lamp (12 Ω)");

    const spark = ctx.shape(svg, "text", {
      x: 225,
      y: 138,
      "text-anchor": "middle",
      "font-size": 22,
      "font-weight": 900,
      fill: "var(--cir-svg-coral)",
      opacity: 0,
      text: "⚡ POP!",
    });

    const dotsLayer = ctx.shape(svg, "g", {});
    const dots = Array.from({ length: 10 }, () =>
      ctx.shape(dotsLayer, "circle", { r: 4.5, fill: "#fde047", stroke: "#ca8a04", "stroke-width": 1.2 }),
    );

    const btnSwitch = ctx.btn("Switch: ON", () => {
      state.switchOn = !state.switchOn;
      ctx.sfx.pop();
      evaluate();
    });
    const btnBypass = ctx.btn("Bypass: OFF", () => {
      state.bypassOn = !state.bypassOn;
      ctx.sfx.pop();
      evaluate();
    });
    const btnFuse = ctx.btn("New Fuse", () => {
      state.fuseBlown = false;
      ctx.sfx.chime();
      evaluate();
    }, { primary: true });
    ctrlRow(ctx, [btnSwitch, btnBypass, btnFuse]);

    function evaluate() {
      if (state.switchOn && state.bypassOn && !state.fuseBlown) {
        state.fuseBlown = true;
        ctx.sfx.boing();
      }
      const flowing = state.switchOn && !state.fuseBlown && !state.bypassOn;
      const overHot = state.bypassOn && state.fuseBlown;

      swArm.setAttribute("x2", state.switchOn ? "452" : "442");
      swArm.setAttribute("y2", state.switchOn ? "92" : "60");
      btnSwitch.textContent = "Switch: " + (state.switchOn ? "ON" : "OFF");

      bypassLine.setAttribute("stroke", state.bypassOn ? "#ef4444" : "var(--line-strong)");
      bypassLine.setAttribute("stroke-dasharray", state.bypassOn ? "none" : "9 8");
      bypassTag.setAttribute("stroke", state.bypassOn ? "#ef4444" : "var(--cir-svg-panel-stroke)");
      bypassTxt.textContent = "Bypass: " + (state.bypassOn ? "SHORT!" : "OFF");
      btnBypass.textContent = "Bypass: " + (state.bypassOn ? "SHORT" : "OFF");

      mainWire.setAttribute("stroke", overHot ? "#ef4444" : "#d97706");
      fuseIntact.setAttribute("opacity", state.fuseBlown ? "0" : "1");
      fuseBroken.setAttribute("opacity", state.fuseBlown ? "1" : "0");
      fuseLabel.textContent = state.fuseBlown ? "POPPED! Tap" : "2 A Fuse (OK)";
      spark.setAttribute("opacity", state.fuseBlown ? "1" : "0");
      btnFuse.disabled = !state.fuseBlown;

      bulb.halo.setAttribute("opacity", flowing ? "0.42" : "0");
      bulb.rays.setAttribute("opacity", flowing ? "1" : "0");
      bulb.glass.setAttribute("fill", flowing ? "#fde047" : "var(--cir-svg-panel)");
      dotsLayer.setAttribute("opacity", flowing ? "1" : "0");

      if (state.fuseBlown) {
        ctx.status("🔥 Fuse popped! Open Bypass, then tap New Fuse.", "danger");
      } else if (flowing) {
        ctx.status("✅ Safe current flowing through lamp (0.50 A).", "good");
      } else {
        ctx.status("Switch is OFF — safe, no current flowing.", "warn");
      }

      addReadout(ctx, [
        ["Fuse Status", state.fuseBlown ? "BLOWN (Open)" : "Intact (2 A)", state.fuseBlown ? "var(--coral)" : "var(--success)"],
        ["Current", flowing ? "0.50 A" : state.fuseBlown ? "0 A (Tripped)" : "0.00 A"],
        ["Bypass Path", state.bypassOn ? "Shorted (0.1 Ω)" : "Open"],
        ["Lamp", flowing ? "Glowing" : "Off"],
      ]);
    }

    const pathPts = [[130, 200], [130, 92], [510, 92], [510, 298], [130, 298], [130, 200]];
    rafLoop(ctx, (dt) => {
      if (state.switchOn && !state.fuseBlown && !state.bypassOn) {
        state.phase = (state.phase + dt * 0.28) % 1;
        dots.forEach((d, i) => {
          const t = (state.phase + i / dots.length) % 1;
          const seg = Math.floor(t * 5);
          const u = (t * 5) % 1;
          const p0 = pathPts[seg];
          const p1 = pathPts[seg + 1];
          d.setAttribute("cx", (p0[0] + (p1[0] - p0[0]) * u).toFixed(1));
          d.setAttribute("cy", (p0[1] + (p1[1] - p0[1]) * u).toFixed(1));
        });
      }
    });

    evaluate();
  }

  // 1.6 Dimmer Resistance Slide
  function mountDimmerResistance(ctx) {
    const svg = ctx.svg("Graphite dimmer resistance slider", "0 0 640 400");
    ctx.stage.append(svg);

    const x0 = 200, x1 = 440, yTrack = 96;
    const state = { t: 0.35, phase: 0 }; // t in [0,1]: 0=min R (bright), 1=max R (dim)
    panelBox(ctx, svg, 24, 24, 592, 352, { rx: 22 });

    ctx.shape(svg, "path", {
      d: `M 120 170 L 120 ${yTrack} L ${x0} ${yTrack} M ${x1} 296 L 120 296 L 120 230`,
      fill: "none",
      stroke: "#d97706",
      "stroke-width": 7,
      "stroke-linejoin": "round",
    });
    drawBattery(ctx, svg, 120, 200, "6.0 V");

    // Graphite dimmer bar
    ctx.shape(svg, "rect", { x: x0 - 8, y: yTrack - 14, width: x1 - x0 + 16, height: 28, rx: 14, fill: "#334155", stroke: "var(--cir-svg-ink)", "stroke-width": 2.2 });
    const activeBar = ctx.shape(svg, "rect", { x: x0, y: yTrack - 8, width: 90, height: 16, rx: 8, fill: "#f59e0b" });
    ctx.shape(svg, "text", { x: (x0 + x1) / 2, y: 66, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Dimmer Wiper (Longer = Dimmer)" });

    const wiperWire = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#d97706", "stroke-width": 7, "stroke-linejoin": "round" });
    const bulb = drawBulb(ctx, svg, 520, 200, 0.8, "Night Lamp");

    const wiperHandle = ctx.handle(svg, lerp(x0, x1, state.t), yTrack, {
      color: "#0284c7",
      r: 17,
      hitR: 26,
      label: "↔",
      pulse: true,
      attrs: { "aria-label": "Drag dimmer slider" },
      onDrag: {
        onMove(px) {
          state.t = clamp((px - x0) / (x1 - x0), 0, 1);
          render();
        },
      },
    });

    const dotsLayer = ctx.shape(svg, "g", {});
    const dots = Array.from({ length: 10 }, () =>
      ctx.shape(dotsLayer, "circle", { r: 4.5, fill: "#fde047", stroke: "#ca8a04", "stroke-width": 1.2 }),
    );

    ctrlRow(ctx, [
      ctx.btn("Bright (0 Ω)", () => {
        state.t = 0;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Cozy (15 Ω)", () => {
        state.t = 0.5;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Dim (30 Ω)", () => {
        state.t = 1;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      const hx = lerp(x0, x1, state.t);
      const rDim = state.t * 30;
      const rLamp = 10;
      const cur = 6.0 / (rDim + rLamp);
      const bright = clamp(cur / 0.6, 0.12, 1.15);

      moveHandle(wiperHandle, hx, yTrack);
      activeBar.setAttribute("width", Math.max(8, hx - x0).toFixed(1));
      wiperWire.setAttribute("d", `M ${hx.toFixed(1)} ${yTrack + 12} L ${hx.toFixed(1)} 148 L 520 148 L 520 296 L 440 296`);

      bulb.halo.setAttribute("opacity", (bright * 0.44).toFixed(2));
      bulb.rays.setAttribute("opacity", clamp(bright, 0.1, 1).toFixed(2));
      bulb.glass.setAttribute("fill", `rgba(253, 224, 71, ${clamp(0.2 + bright * 0.72, 0.2, 0.95)})`);

      ctx.status(
        rDim < 3 ? "☀️ Short graphite path — lamp glows super bright!" : rDim > 22 ? "🌙 Long graphite path — gentle cozy glow!" : "✨ Medium dimmer glow!",
        "good",
      );
      addReadout(ctx, [
        ["Dimmer Length", `${Math.round(state.t * 100)}%`],
        ["Dimmer Ohms", `${rDim.toFixed(1)} Ω`],
        ["Current", `${cur.toFixed(2)} A`],
        ["Brightness", `${Math.round(bright * 100)}%`],
      ]);
    }

    rafLoop(ctx, (dt) => {
      const rDim = state.t * 30;
      const speed = 0.42 * (10 / (rDim + 10));
      state.phase = (state.phase + dt * speed) % 1;
      const hx = lerp(x0, x1, state.t);
      const pts = [[120, 200], [120, yTrack], [hx, yTrack], [hx, 148], [520, 148], [520, 296], [120, 296], [120, 200]];
      dots.forEach((d, i) => {
        const t = (state.phase + i / dots.length) % 1;
        const seg = Math.floor(t * (pts.length - 1));
        const u = (t * (pts.length - 1)) % 1;
        const p0 = pts[seg];
        const p1 = pts[seg + 1];
        d.setAttribute("cx", (p0[0] + (p1[0] - p0[0]) * u).toFixed(1));
        d.setAttribute("cy", (p0[1] + (p1[1] - p0[1]) * u).toFixed(1));
      });
    });

    render();
  }

  // 1.7 Battery Stack Voltage
  function mountBatteryStack(ctx) {
    const svg = ctx.svg("Battery stack voltage", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { cells: [1, 1, 0, 0], phase: 0 }; // 1 = forward (+1.5V), -1 = backwards (-1.5V), 0 = empty
    panelBox(ctx, svg, 24, 24, 592, 352, { rx: 22 });

    ctx.shape(svg, "path", {
      d: "M 70 120 L 540 120 L 540 292 L 70 292 L 70 120",
      fill: "none",
      stroke: "#d97706",
      "stroke-width": 7,
      "stroke-linejoin": "round",
    });

    const holderLayer = ctx.shape(svg, "g", {});
    const bulb = drawBulb(ctx, svg, 540, 200, 0.5, "Train Lamp");
    const dotsLayer = ctx.shape(svg, "g", {});
    const dots = Array.from({ length: 12 }, () =>
      ctx.shape(dotsLayer, "circle", { r: 4.5, fill: "#fde047", stroke: "#ca8a04", "stroke-width": 1.2 }),
    );

    ctx.shape(svg, "text", {
      x: 270,
      y: 72,
      "text-anchor": "middle",
      "font-size": 13,
      "font-weight": 800,
      fill: "var(--cir-svg-ink)",
      text: "Tap any slot to add, flip (−/+), or remove a 1.5 V cell!",
    });

    ctrlRow(ctx, [
      ctx.btn("+ Add Cell", () => {
        const idx = state.cells.indexOf(0);
        if (idx >= 0) state.cells[idx] = 1;
        else state.cells = [1, 1, 1, 1];
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("Stack 4 (6V)", () => {
        state.cells = [1, 1, 1, 1];
        ctx.sfx.win();
        render();
      }),
      ctx.btn("Flip One!", () => {
        state.cells = [1, 1, -1, 0];
        ctx.sfx.boing();
        render();
      }),
    ]);

    function netVolts() {
      return state.cells.reduce((acc, c) => acc + c * 1.5, 0);
    }

    function render() {
      holderLayer.replaceChildren();
      ctx.shape(holderLayer, "rect", {
        x: 92,
        y: 92,
        width: 356,
        height: 56,
        rx: 14,
        fill: "var(--cir-svg-panel)",
        stroke: "var(--cir-svg-panel-stroke)",
        "stroke-width": 2.2,
      });

      state.cells.forEach((c, i) => {
        const sx = 104 + i * 86;
        const sy = 102;
        const g = ctx.shape(holderLayer, "g", {});
        ctx.shape(g, "rect", {
          x: sx,
          y: sy,
          width: 76,
          height: 36,
          rx: 9,
          fill: c === 0 ? "var(--cir-svg-panel-alt)" : c > 0 ? "#dc2626" : "#2563eb",
          stroke: "var(--cir-svg-ink)",
          "stroke-width": 2,
          "stroke-dasharray": c === 0 ? "5 4" : "none",
        });
        if (c !== 0) {
          ctx.shape(g, "rect", {
            x: c > 0 ? sx + 42 : sx + 4,
            y: sy + 3,
            width: 30,
            height: 30,
            rx: 6,
            fill: "#f59e0b",
          });
          ctx.shape(g, "text", {
            x: sx + 38,
            y: sy + 23,
            "text-anchor": "middle",
            "font-size": 12.5,
            "font-weight": 900,
            fill: "#ffffff",
            text: c > 0 ? "+1.5V ▶" : "◀ −1.5V",
          });
        } else {
          ctx.shape(g, "text", {
            x: sx + 38,
            y: sy + 23,
            "text-anchor": "middle",
            "font-size": 11.5,
            "font-weight": 800,
            fill: "var(--cir-svg-muted)",
            text: "Empty",
          });
        }
        makeClickable(g, `Battery slot ${i + 1}`, () => {
          state.cells[i] = state.cells[i] === 0 ? 1 : state.cells[i] === 1 ? -1 : 0;
          ctx.sfx.pop();
          render();
        });
      });

      const v = netVolts();
      const mag = Math.abs(v);
      const bright = clamp(mag / 6.0, 0, 1.2);
      const activeCount = state.cells.filter((c) => c !== 0).length;

      bulb.halo.setAttribute("opacity", mag > 0.1 ? (bright * 0.45).toFixed(2) : "0");
      bulb.rays.setAttribute("opacity", mag > 0.1 ? clamp(bright, 0.2, 1).toFixed(2) : "0");
      bulb.glass.setAttribute("fill", mag > 0.1 ? `rgba(253, 224, 71, ${clamp(0.25 + bright * 0.7, 0.25, 0.96)})` : "var(--cir-svg-panel)");
      dotsLayer.setAttribute("opacity", mag > 0.1 ? "1" : "0");

      const hasFlip = state.cells.includes(-1) && state.cells.includes(1);
      ctx.status(
        hasFlip
          ? `Backwards cell cancels a forward cell! Net = ${v.toFixed(1)} V`
          : mag >= 5.9
            ? "🚂 Full 6.0 V stack — lamp shining super bright!"
            : mag > 0
              ? `Stacked ${activeCount} cells for ${v.toFixed(1)} V!`
              : "Zero push (0.0 V) — tap a slot to pop in a cell!",
        mag >= 3 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Net Voltage", `${v.toFixed(1)} V`, mag >= 3 ? "var(--success)" : "var(--coral)"],
        ["Cells Used", `${activeCount} / 4`],
        ["Lamp Glow", `${Math.round(clamp(bright, 0, 1) * 100)}%`],
        ["Direction", v >= 0 ? "Forward (+)" : "Reversed (−)"],
      ]);
    }

    const pts = [[70, 292], [70, 120], [540, 120], [540, 292], [70, 292]];
    rafLoop(ctx, (dt) => {
      const v = netVolts();
      if (Math.abs(v) > 0.1) {
        const dir = v >= 0 ? 1 : -1;
        state.phase = (state.phase + dir * dt * 0.08 * Math.abs(v) + 1) % 1;
        dots.forEach((d, i) => {
          const t = (state.phase + i / dots.length) % 1;
          const seg = Math.floor(t * 4);
          const u = (t * 4) % 1;
          const p0 = pts[seg];
          const p1 = pts[seg + 1];
          d.setAttribute("cx", (p0[0] + (p1[0] - p0[0]) * u).toFixed(1));
          d.setAttribute("cy", (p0[1] + (p1[1] - p0[1]) * u).toFixed(1));
        });
      }
    });

    render();
  }

  // 1.8 Night-Light Sensor
  function mountNightLightSensor(ctx) {
    const svg = ctx.svg("Automatic night-light sensor", "0 0 640 400");
    ctx.stage.append(svg);

    const sx0 = 88, sx1 = 552, sy = 76;
    const state = { sunLevel: 0.72 }; // 1 = bright noon, 0 = dark midnight
    panelBox(ctx, svg, 24, 24, 592, 352, { rx: 22 });

    // Sky window box
    const skyRect = ctx.shape(svg, "rect", { x: 64, y: 42, width: 512, height: 112, rx: 18, fill: "#bae6fd", stroke: "var(--cir-svg-panel-stroke)", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: sx0, y1: sy, x2: sx1, y2: sy, stroke: "rgba(255,255,255,0.5)", "stroke-width": 4, "stroke-linecap": "round" });
    C.callout(ctx, svg, 80, 134, "🌙 Midnight", {
      anchor: "start",
      fontSize: 12,
      bg: "#0f172a",
      color: "#f8fafc",
      stroke: "#475569",
      padX: 10,
      padY: 4,
    });
    C.callout(ctx, svg, 560, 134, "☀️ Sunny Noon", {
      anchor: "end",
      fontSize: 12,
      bg: "#fef3c7",
      color: "#78350f",
      stroke: "#d97706",
      padX: 10,
      padY: 4,
    });

    // Circuit below window
    ctx.shape(svg, "path", {
      d: "M 130 225 L 130 185 L 505 185 L 505 322 L 130 322 L 130 278",
      fill: "none",
      stroke: "#d97706",
      "stroke-width": 7,
      "stroke-linejoin": "round",
    });
    drawBattery(ctx, svg, 130, 250, "5 V");

    // LDR light sensor at (300, 185)
    ctx.shape(svg, "rect", { x: 245, y: 162, width: 110, height: 46, rx: 14, fill: "var(--cir-svg-panel)", stroke: "#7c3aed", "stroke-width": 2.5 });
    const ldrTxt = ctx.shape(svg, "text", { x: 300, y: 190, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "LDR Sensor" });
    ctx.shape(svg, "text", { x: 300, y: 228, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-muted)", text: "Turns ON below 35% light" });

    const porchBulb = drawBulb(ctx, svg, 505, 245, 0, "Porch Lamp");

    const skyHandle = ctx.handle(svg, lerp(sx0, sx1, state.sunLevel), sy, {
      color: "#f59e0b",
      r: 14,
      hitR: 26,
      label: "☀️",
      pulse: true,
      attrs: { "aria-label": "Drag sun or moon across sky" },
      onDrag: {
        onMove(px) {
          state.sunLevel = clamp((px - sx0) / (sx1 - sx0), 0, 1);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("☀️ Daytime (80%)", () => {
        state.sunLevel = 0.8;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("🌆 Dusk (30%)", () => {
        state.sunLevel = 0.3;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("🌙 Midnight (5%)", () => {
        state.sunLevel = 0.05;
        ctx.sfx.win();
        render();
      }),
    ]);

    let wasOn = false;
    function render() {
      const lux = Math.round(state.sunLevel * 100);
      const isNight = state.sunLevel < 0.35;
      const hx = lerp(sx0, sx1, state.sunLevel);

      moveHandle(skyHandle, hx, sy, isNight ? "#6366f1" : "#f59e0b", isNight ? "🌙" : "☀️");

      const bg = isNight ? "#0f172a" : state.sunLevel < 0.55 ? "#38bdf8" : "#bae6fd";
      skyRect.setAttribute("fill", bg);
      ldrTxt.textContent = isNight ? "LDR: Dark ✓" : "LDR: Sunny";

      porchBulb.halo.setAttribute("opacity", isNight ? "0.48" : "0");
      porchBulb.rays.setAttribute("opacity", isNight ? "1" : "0");
      porchBulb.glass.setAttribute("fill", isNight ? "#fde047" : "var(--cir-svg-panel)");

      if (isNight && !wasOn) ctx.sfx.win();
      wasOn = isNight;

      ctx.status(
        isNight ? "🌙 Dark outside! Night-light sensor switched the porch lamp ON!" : "☀️ Plenty of daylight — porch lamp sleeps to save battery.",
        isNight ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Daylight", `${lux}%`],
        ["LDR Resistance", `${Math.round(1 + (1 - state.sunLevel) * 99)} kΩ`],
        ["Night Trigger", isNight ? "ON (< 35%)" : "OFF (Day)", isNight ? "var(--success)" : "var(--cir-svg-muted)"],
        ["Porch Lamp", isNight ? "Glowing Bright" : "Resting"],
      ]);
    }

    render();
  }

  const U1_CHAPTERS = [
    {
      id: "complete-loop",
      tier: "3-6",
      icon: "💡",
      title: "Complete the Loop",
      prompt: "Snap all wires and close the switch to light the bulb!",
      speech: {
        en: "Snap the wires and close the switch to make a complete circle for electricity.",
        fr: "Branche les fils et ferme l'interrupteur pour allumer l'ampoule.",
        zh: "把电线接好并合上开关，让电流形成完整的回路，小灯泡就会亮起来。",
        yue: "將啲電線駁好再冚埋開關，電流行到成個圈，燈泡就會著燈啦。",
      },
      biggerIdea: {
        summary: "Electric charges only flow steadily when they have an unbroken conducting loop from the battery's positive side, through the lamp, and back home.",
        formula: "Closed Loop = Continuous Charge Flow (I > 0)",
        note: "An open switch or missing wire leaves an air gap that stops current.",
      },
      mount: (ctx) => mountCompleteLoop(wrapCtx(ctx)),
    },
    {
      id: "series-parallel",
      tier: "3-6",
      icon: "🔀",
      title: "Series vs. Parallel",
      prompt: "Switch wiring modes and tap either bulb to unscrew it!",
      speech: {
        en: "In series, one unscrewed bulb breaks the whole chain. In parallel, each branch keeps its own full voltage.",
        fr: "En série, dévisser une ampoule éteint tout. En parallèle, chaque branche garde sa tension.",
        zh: "在串联电路中，拧掉一个灯泡全部都会熄灭；在并联电路中，每条支路保持满电压，另一个依然明亮。",
        yue: "串聯電路擰甩一個燈泡就會全部熄晒；並聯電路每條支路各自有電，另一個依然咁光。",
      },
      biggerIdea: {
        summary: "Series bulbs share one single path so they shine dimmer and both turn off if one is unscrewed. Parallel branches each get their own direct path to the battery!",
        formula: "Series: R_eq = R1 + R2   |   Parallel: 1/R_eq = 1/R1 + 1/R2",
        note: "Home lamps are wired in parallel so switching off one room never turns off the kitchen.",
      },
      mount: (ctx) => mountSeriesParallel(wrapCtx(ctx)),
    },
    {
      id: "buzzer-motor-switches",
      tier: "3-6",
      icon: "🔔",
      title: "Buzzer & Motor Switches",
      prompt: "Flip the master, fan, and bell switches to run gadgets separately!",
      speech: {
        en: "Use the fan switch and bell switch to spin the fan or ring the buzzer, or cut power with the master switch.",
        fr: "Utilise les interrupteurs pour faire tourner le ventilateur ou sonner la cloche, ou coupe tout avec l'interrupteur principal.",
        zh: "用风扇开关和电铃开关分别控制转动与响铃，也可以用总开关一键断电。",
        yue: "用風扇開關同電鈴開關分別控制轉動同響鈴，亦可以用總開關一齊熄晒。",
      },
      biggerIdea: {
        summary: "A master switch sits on the main trunk wire so it controls everything, while branch switches sit on their own side paths so you can run just the fan, just the bell, or both!",
        formula: "I_total = I_fan + I_bell  (when Master = ON)",
        note: "Notice how each gadget still gets the full 6 V when its branch switch closes.",
      },
      mount: (ctx) => mountBuzzerMotorSwitches(wrapCtx(ctx)),
    },
    {
      id: "conductor-insulator",
      tier: "3-6",
      icon: "🔑",
      title: "Conductor Bridge",
      prompt: "Test keys, clips, wood, and rubber across the gap to light the bulb!",
      speech: {
        en: "Try bridging the gap with metal keys, pencil lead, wood, or rubber to see which materials conduct electricity.",
        fr: "Teste la clé en métal, le bois ou la gomme sur le pont pour voir quels matériaux conduisent le courant.",
        zh: "把金属钥匙、铅笔芯、木勺或橡皮放到电路缺口上，看看哪些材料能导电。",
        yue: "將金屬鎖匙、鉛筆芯、木匙或者擦膠放上電路缺口，睇下邊啲材料通到電。",
      },
      biggerIdea: {
        summary: "Metals like brass and steel have loose electrons that glide easily (conductors). Wood, rubber, and clay hold electrons tight (insulators) to keep our fingers safe.",
        formula: "Conductor: R ≈ 0 Ω  |  Insulator: R → ∞",
        note: "Graphite pencil lead sits in between—it conducts, but makes the bulb glow softly!",
      },
      mount: (ctx) => mountConductorInsulator(wrapCtx(ctx)),
    },
    {
      id: "short-fuse",
      tier: "3-6",
      icon: "🔥",
      title: "Switches & Short Fuse",
      prompt: "Keep current safe through the lamp—bypassing it pops the fuse!",
      speech: {
        en: "A short circuit skips the lamp and makes too much heat, so the glass fuse pops to keep wires safe.",
        fr: "Un court-circuit contourne la lampe, chauffe trop fort et fait sauter le fusible pour protéger les fils.",
        zh: "短路会绕过灯泡让电流猛增，玻璃保险丝会熔断来保护电线安全。",
        yue: "短路會飛起個燈泡令電流過大，玻璃保險絲就會燒斷嚟保護電線安全。",
      },
      biggerIdea: {
        summary: "A fuse holds a thin safety wire designed to melt when current jumps too high. Skipping the lamp drops resistance near zero, popping the fuse before wires overheat!",
        formula: "I = V / R  (Short Circuit: R → 0  ⇒  I >> I_fuse)",
        note: "Open the bypass wire first, then tap the blown glass fuse to swap in a fresh one.",
      },
      mount: (ctx) => mountShortFuse(wrapCtx(ctx)),
    },
    {
      id: "dimmer-resistance",
      tier: "3-6",
      icon: "🎚️",
      title: "Dimmer Resistance Slide",
      prompt: "Slide the dimmer handle along the dark graphite bar to soften the lamp!",
      speech: {
        en: "Slide the dimmer knob farther along the bar to add resistance and gently dim the night lamp.",
        fr: "Fais glisser le curseur sur la barre pour ajouter de la résistance et tamiser la lampe.",
        zh: "拖动调光滑块改变电流经过的石墨长度，让小夜灯变亮或变柔和。",
        yue: "拖動調光掣改變電流經過石墨條嘅長度，令小夜燈變光或者變柔和。",
      },
      biggerIdea: {
        summary: "Pushing electricity through a longer strip of graphite squeezes the flow like a narrow garden hose. More resistance slows the charges and dims the lamp gently!",
        formula: "R = ρ·L/A   ·   I = V / (R_dimmer + R_lamp)",
        note: "Sliding all the way left gives a short 0 Ω path and maximum brightness.",
      },
      mount: (ctx) => mountDimmerResistance(wrapCtx(ctx)),
    },
    {
      id: "battery-stack",
      tier: "3-6",
      icon: "🔋",
      title: "Battery Stack Voltage",
      prompt: "Tap slots to stack 1.5 V cells end-to-end—or flip one backwards!",
      speech: {
        en: "Line up batteries plus to minus to add their pushes together, or flip one around to see them fight.",
        fr: "Aligne les piles plus contre moins pour additionner leurs tensions, ou retourne-en une pour voir l'effet.",
        zh: "把电池正负极首尾相连让电压叠加，再试着反装一节看看会抵消多少电压。",
        yue: "將電池正負極首尾駁埋令電壓疊加，再試下倒轉一粒睇下會點樣互相抵消。",
      },
      biggerIdea: {
        summary: "Each AA battery gives a gentle 1.5 V push. Lining cells up (+ to −) adds their pushes together (3 V, 4.5 V, 6 V), while flipping one backwards pushes the opposite way!",
        formula: "V_total = V₁ + V₂ + V₃ + V₄  (signed!)",
        note: "Two forward (+3 V) plus one backwards (−1.5 V) leaves only 1.5 V!",
      },
      mount: (ctx) => mountBatteryStack(wrapCtx(ctx)),
    },
    {
      id: "night-light-sensor",
      tier: "3-6",
      icon: "🌙",
      title: "Night-Light Sensor",
      prompt: "Drag the sun down into starry night to wake up the porch lamp!",
      speech: {
        en: "Slide the sun across the sky toward night and watch the light sensor turn the porch lamp on automatically.",
        fr: "Fais glisser le soleil vers la nuit et regarde le capteur allumer automatiquement la lampe du porche.",
        zh: "把太阳滑向黑夜，观察光敏电阻感应到天黑后如何自动点亮门廊小灯。",
        yue: "將太陽拖向夜晚，睇下光敏電阻感應到天黑之後點樣自動著起門口盞燈。",
      },
      biggerIdea: {
        summary: "A light-dependent resistor (LDR) changes its resistance with sunlight! When dusk falls below 35% light, the sensor circuit wakes up the porch lamp automatically.",
        formula: "Darkness ↑  ⇒  R_LDR ↑  ⇒  Comparator Triggers Lamp ON",
        note: "Streetlights use this exact trick so nobody has to flip a switch at sunset.",
      },
      mount: (ctx) => mountNightLightSensor(wrapCtx(ctx)),
    },
  ];

  window.CircuitsU1Chapters = U1_CHAPTERS;

  // =========================================================================
  // 8-UNIT CURRICULUM MANIFEST (69 distinct chapters across 6 tiers + Extra)
  // =========================================================================
  const UNITS = [
    {
      id: "u1-early-circuits",
      level: "3-6",
      course: "Early Circuits",
      title: "Unit 1 · Switches, Loops & Bulbs",
      shortTitle: "Unit 1 · Loops",
      icon: "💡",
      isExtra: false,
      script: "units/u1-early-circuits.js",
      chapters: U1_CHAPTERS.map((ch) => ({
        id: ch.id,
        tier: ch.tier,
        title: ch.title,
        icon: ch.icon,
        prompt: ch.prompt,
        formula: ch.biggerIdea?.formula || "",
        keywords: `${ch.title} ${ch.biggerIdea?.summary || ""}`,
      })),
    },
    {
      id: "u2-ohms-components",
      level: "7-12",
      course: "DC Circuits & Components",
      title: "Unit 2 · Ohm's Law, Dividers & Relays",
      shortTitle: "Unit 2 · Ohm's Law",
      icon: "📏",
      isExtra: false,
      script: "units/u2-ohms-components.js",
      chapters: [
        { id: "ohms-law-vi", tier: "7-12", icon: "⚡", title: "Ohm's Law V = I·R", prompt: "Drag Voltage and Resistance handles to watch current flow live!", formula: "V = I · R", keywords: "ohms law voltage current resistance" },
        { id: "series-resistor-ladder", tier: "7-12", icon: "📶", title: "Series Resistor Ladder", prompt: "Tap steps on the resistor ladder to add R_eq and measure each drop!", formula: "R_eq = R1 + R2 + R3", keywords: "series resistor ladder voltage drop" },
        { id: "parallel-current-split", tier: "7-12", icon: "🔀", title: "Parallel Current Split", prompt: "Adjust branch resistors to watch source current split inversely with R!", formula: "1/R_eq = 1/R1 + 1/R2", keywords: "parallel current divider branch" },
        { id: "ohms-divider", tier: "7-12", icon: "📏", title: "Ohm's Law & Divider", prompt: "Tap R1 & R2 color bands and drag the oscilloscope probe to test nodes!", formula: "Vout = Vin · R2 / (R1 + R2)", keywords: "voltage divider potentiometer probe" },
        { id: "diode-polarity", tier: "7-12", icon: "🔺", title: "LED Polarity & Diodes", prompt: "Align both the 1N4007 diode and LED arrows, and pick a safe resistor!", formula: "I_LED = (V_s − V_d − V_LED) / R", keywords: "led diode polarity current limiting resistor" },
        { id: "capacitor-bucket", tier: "7-12", icon: "💧", title: "Capacitor Charge Tank", prompt: "Flip Charge/Drain and resize plate area to fill the electric charge tank!", formula: "Q = C · V", keywords: "capacitor charge storage tank plates" },
        { id: "electromagnet-coil", tier: "7-12", icon: "🧲", title: "Electromagnet Coil Turns", prompt: "Drag coil turns and current to lift heavier steel paperclips!", formula: "B ≈ μ₀ · (N / L) · I", keywords: "electromagnet coil turns solenoid magnetic" },
        { id: "relay-switch-logic", tier: "7-12", icon: "🔘", title: "Relay Switch Logic", prompt: "Use tiny 5 V coil buttons to snap heavy 24 V relays in AND/OR logic!", formula: "Relay Coil (5 V) → Heavy Contacts (24 V)", keywords: "electromechanical relay switch isolation logic" },
        { id: "multimeter-continuity", tier: "7-12", icon: "📟", title: "Multimeter Probe Lab", prompt: "Drag red and black meter probes to hunt down open wires and hidden ohms!", formula: "Beep if R < 10 Ω · V = V+ − V−", keywords: "multimeter continuity buzzer probe resistance" },
      ],
    },
    {
      id: "u3-kirchhoff-rlc-opamp",
      level: "hs",
      course: "Analog Foundations",
      title: "Unit 3 · Kirchhoff, RLC, Diodes & Op-Amps",
      shortTitle: "Unit 3 · RLC & OpAmp",
      icon: "⚖️",
      isExtra: false,
      script: "units/u3-kirchhoff-rlc-opamp.js",
      chapters: [
        { id: "kirchhoff-loops", tier: "hs", icon: "🔁", title: "Kirchhoff KCL & KVL Puzzles", prompt: "Drag node current arrows and step around mesh loops so ΣI = 0 and ΣV = 0!", formula: "Σ I_in = Σ I_out  ·  Σ V_loop = 0", keywords: "kirchhoff kcl kvl mesh node loop" },
        { id: "wheatstone-bridge", tier: "hs", icon: "⚖️", title: "Wheatstone Bridge", prompt: "Tap the bridge resistor arms until R1·R4 = R2·R3 and the meter reads 0.00 mA!", formula: "Balanced: R1·R4 = R2·R3", keywords: "wheatstone bridge null balance strain" },
        { id: "rc-transient", tier: "hs", icon: "⏱️", title: "RC Charging & Tau", prompt: "Flip Charge/Discharge and adjust R & C to watch the τ = RC curve!", formula: "τ = R·C  ·  V(t) = V₀(1 − e^(−t/τ))", keywords: "rc time constant charging exponential" },
        { id: "rl-kickback", tier: "hs", icon: "⚡", title: "RL Inductive Kickback", prompt: "Snap open the inductor switch with and without a flyback diode to tame the spike!", formula: "V_L = L · dI/dt", keywords: "inductor kickback flyback diode rl" },
        { id: "rlc-resonance", tier: "hs", icon: "🌀", title: "RLC Resonance & Phasors", prompt: "Drag the frequency marker on the Bode plot to cancel L and C reactances!", formula: "f₀ = 1 / (2π√(LC))", keywords: "rlc resonance phasor impedance" },
        { id: "diode-shockley-knee", tier: "hs", icon: "📈", title: "Shockley Diode I–V Knee", prompt: "Drag voltage Vd along the exponential knee and test Silicon, Schottky & LED!", formula: "I_D = I_s (e^(V_D / nV_T) − 1)", keywords: "shockley diode exponential knee iv curve" },
        { id: "bridge-rectifier", tier: "hs", icon: "🌊", title: "Full-Wave Bridge Rectifier", prompt: "Switch Half vs Bridge diodes and toggle the smoothing capacitor on AC!", formula: "V_ripple ≈ I_load / (2·f·C)", keywords: "half wave full wave bridge rectifier ripple" },
        { id: "opamp-feedback", tier: "hs", icon: "📐", title: "Op-Amp Feedback", prompt: "Switch Inverting / Non-Inverting and drag input amplitude to test rail clipping!", formula: "Av = −Rf/Rin  |  Av = 1 + Rf/Rin", keywords: "opamp inverting noninverting virtual short clipping" },
        { id: "timer-555-astable", tier: "hs", icon: "⏲️", title: "555 Astable Oscillator", prompt: "Drag RA, RB, and C thresholds to sculpt square-wave frequency and duty cycle!", formula: "f = 1.44 / ((RA + 2RB)·C)", keywords: "555 timer astable oscillator duty cycle" },
      ],
    },
    {
      id: "u4-mna-analog-devices",
      level: "ug",
      course: "Circuit Analysis & Devices",
      title: "Unit 4 · MNA, AC Bode, BJT & MOSFET",
      shortTitle: "Unit 4 · MNA & FET",
      icon: "🔬",
      isExtra: false,
      script: "units/u4-mna-analog-devices.js",
      chapters: [
        { id: "mna-spice", tier: "ug", icon: "🔬", title: "MNA SPICE & Diode NR", prompt: "Click circuit branches on the 4-node breadboard to run Newton-Raphson MNA!", formula: "[G + J_D(v^k)] · v^(k+1) = i + I_eq", keywords: "mna spice nodal matrix newton raphson diode" },
        { id: "thevenin-norton", tier: "ug", icon: "🔄", title: "Thévenin & Norton Eq.", prompt: "Drag load RL to maximize power transfer while matching Thévenin & Norton sources!", formula: "V_th = I_N · R_th  ·  P_max at R_L = R_th", keywords: "thevenin norton equivalent max power transfer" },
        { id: "ac-phasors-impedance", tier: "ug", icon: "🧭", title: "AC Phasors & Impedance Z", prompt: "Drag the complex Z vector to watch voltage and current sine waves lead or lag!", formula: "Z = R + j(ωL − 1/ωC)", keywords: "ac phasor complex impedance leading lagging" },
        { id: "bode-mag-phase", tier: "ug", icon: "📊", title: "Bode Mag & Phase Plots", prompt: "Drag pole and zero frequencies to shape dB roll-off and phase margin!", formula: "20 log₁₀|H(jω)|  ·  ∠H(jω)", keywords: "bode magnitude phase pole zero db decade" },
        { id: "sallen-key-butterworth", tier: "ug", icon: "🎛️", title: "Sallen-Key Butterworth", prompt: "Drag Q damping to shift between Bessel, flat Butterworth, and peaking Chebyshev!", formula: "H(s) = ω₀² / (s² + (ω₀/Q)s + ω₀²)", keywords: "sallen key butterworth active filter biquad" },
        { id: "bjt-common-emitter", tier: "ug", icon: "🔺", title: "BJT Common-Emitter Bias", prompt: "Drag V_BB along the Q-point load line and watch small-signal g_m amplify!", formula: "g_m = I_C / V_T  ·  A_v ≈ −g_m(R_C ∥ r_o)", keywords: "bjt npn common emitter load line gm" },
        { id: "mosfet-sat-triode", tier: "ug", icon: "💠", title: "MOSFET Sat vs. Triode", prompt: "Drag (V_DS, V_GS) across the pinch-off parabola V_DS = V_GS − V_th!", formula: "I_D = ½ k (V_GS − V_th)² (1 + λV_DS)", keywords: "mosfet saturation triode pinch off channel" },
        { id: "transistor-gates", tier: "ug", icon: "🖥️", title: "Transistor Logic Gates", prompt: "Toggle inputs A and B to steer current through the NPN/MOSFET gate!", formula: "NOT: ¬A  |  NAND: ¬(AB)  |  NOR: ¬(A+B)", keywords: "transistor logic gates nand nor not truth table" },
        { id: "diff-pair-mirror", tier: "ug", icon: "♊", title: "Diff Pair & Current Mirror", prompt: "Drag ΔV_in to steer tail current I_SS smoothly between left and right branches!", formula: "I₁ − I₂ = I_SS · tanh(ΔV_in / (2 n V_T))", keywords: "differential pair current mirror tail cmrr" },
        { id: "miller-compensation", tier: "ug", icon: "🎯", title: "Miller Compensation Poles", prompt: "Grow Miller capacitor C_C to split poles apart and rescue 60° phase margin!", formula: "f_p1 ≈ 1/(2π g_m R₁ R₂ C_C)  ·  C_in = C_C(1−A)", keywords: "miller effect pole splitting phase margin stability" },
      ],
    },
    {
      id: "u5-rf-power-mixed-signal",
      level: "ms",
      course: "RF, Power & Mixed-Signal",
      title: "Unit 5 · T-Lines, SMPS, PLL & Data Converters",
      shortTitle: "Unit 5 · RF & Mixed",
      icon: "📡",
      isExtra: false,
      script: "units/u5-rf-power-mixed-signal.js",
      chapters: [
        { id: "cmos-tline", tier: "ms", icon: "📡", title: "CMOS & T-Line TDR", prompt: "Drag the W/L ratio handle on the VTC and test coax termination ZL!", formula: "Γ = (ZL − Z0)/(ZL + Z0)", keywords: "cmos vtc transmission line tdr reflection" },
        { id: "smith-chart-matching", tier: "ms", icon: "🎯", title: "Smith Chart Impedance", prompt: "Drag the normalized load Z on the Smith Chart to minimize |Γ| and VSWR!", formula: "Γ = (Z − Z₀)/(Z + Z₀)  ·  VSWR = (1+|Γ|)/(1−|Γ|)", keywords: "smith chart impedance matching vswr reflection" },
        { id: "buck-boost-converter", tier: "ms", icon: "🔋", title: "Buck & Boost SMPS", prompt: "Drag duty cycle D to step voltage down or boost it up via inductor flux balance!", formula: "Buck: Vout = D·Vin  |  Boost: Vout = Vin/(1−D)", keywords: "buck boost converter pwm duty cycle inductor" },
        { id: "pll-lock-transient", tier: "ms", icon: "🔒", title: "PLL Lock Transient", prompt: "Disturb phase or tune loop damping ζ to watch the VCO lock cleanly onto f_ref!", formula: "H(s) = (2ζωₙs + ωₙ²) / (s² + 2ζωₙs + ωₙ²)", keywords: "pll phase locked loop vco damping lock" },
        { id: "bandgap-reference", tier: "ms", icon: "🌡️", title: "Bandgap Reference 1.2V", prompt: "Sweep temperature from −40 °C to 125 °C and balance CTAT V_BE with PTAT ΔV_BE!", formula: "V_ref = V_BE + K·(kT/q)·ln(N) ≈ 1.22 V", keywords: "bandgap voltage reference ctat ptat temperature" },
        { id: "sigma-delta-adc", tier: "ms", icon: "🎚️", title: "Sigma-Delta ΔΣ ADC", prompt: "Drag DC input and oversampling OSR to push quantization noise out of band!", formula: "NTF(z) = (1 − z⁻¹)^L  ·  SNR + 9 dB/oct", keywords: "sigma delta adc noise shaping oversampling fft" },
        { id: "switched-cap-filter", tier: "ms", icon: "⏱️", title: "Switched-Cap Resistor", prompt: "Step two-phase clocks Φ₁/Φ₂ and drag clock rate f_clk to emulate R_eq = 1/(f·C)!", formula: "R_eq = 1 / (f_clk · C_s)", keywords: "switched capacitor charge transfer two phase clock" },
        { id: "thermal-flicker-noise", tier: "ms", icon: "🌫️", title: "Thermal & 1/f Noise PSD", prompt: "Resize resistor R and temperature T to see Johnson 4kTR and 1/f corner shift!", formula: "S_v(f) = 4kTR + K_f / f", keywords: "johnson nyquist thermal noise flicker 1/f psd" },
      ],
    },
    {
      id: "u6-nanoscale-highspeed",
      level: "phd",
      course: "High-Speed & Nanoscale IC",
      title: "Unit 6 · S-Params, Chaos & Nanoscale CMOS",
      shortTitle: "Unit 6 · High-Speed",
      icon: "🌀",
      isExtra: false,
      script: "units/u6-nanoscale-highspeed.js",
      chapters: [
        { id: "s-parameters-2port", tier: "ms", icon: "🔀", title: "2-Port S-Parameters", prompt: "Sweep GHz frequency and tune shunt/series mismatch to inspect S11 and S21!", formula: "|S₁₁|² + |S₂₁|² = 1 (lossless 2-port)", keywords: "s parameters scattering matrix s11 s21 2 port" },
        { id: "elmore-delay-trees", tier: "ms", icon: "🌳", title: "Elmore Delay & Repeaters", prompt: "Tap wire length and insert mid-span CMOS buffers to beat quadratic RC delay!", formula: "τ_D ≈ R_wire·C_wire / 2  (scales O(L²) → O(L))", keywords: "elmore delay distributed rc repeater buffer tree" },
        { id: "harmonic-ip3-distortion", tier: "ms", icon: "📶", title: "IP3 Intermodulation", prompt: "Drag two-tone RF power up and watch 3rd-order IMD3 climb at 3:1 slope toward IIP3!", formula: "P_IMD3 = 3·P_in − 2·IIP3", keywords: "ip3 intermodulation third order nonlinearity" },
        { id: "chua-chaos-attractor", tier: "phd", icon: "🦋", title: "Chua Chaos Attractor", prompt: "Drag Chua conductance α across the bifurcation to birth a double-scroll attractor!", formula: "C₁ dv₁/dt = G(v₂−v₁) − g(v₁)", keywords: "chua circuit chaos double scroll attractor" },
        { id: "subthreshold-neuromorphic", tier: "phd", icon: "🧠", title: "Subthreshold Neuromorphic", prompt: "Nudge gate voltage below V_th to spike a silicon integrate-and-fire neuron!", formula: "I_D = I₀ exp(κ V_G / V_T) · C_mem dV/dt = I_syn", keywords: "subthreshold cmos exponential neuromorphic synapse" },
        { id: "cryo-4k-cmos", tier: "phd", icon: "❄️", title: "Cryogenic 4 K CMOS", prompt: "Cool the chip from 300 K down to 4 K and watch subthreshold swing sharpen 75×!", formula: "SS = ln(10)·(n kT / q)  ·  ΔV_th ≈ +0.25 V", keywords: "cryogenic 4k cmos quantum controller subthreshold swing" },
        { id: "finfet-gaa-dibl", tier: "phd", icon: "🧱", title: "FinFET & GAA Nanosheet", prompt: "Shrink gate length L_g and switch Planar, FinFET & GAA to suppress DIBL leakage!", formula: "V_th(V_DS) = V_th0 − η_DIBL · V_DS", keywords: "finfet gaa nanosheet dibl short channel" },
        { id: "serdes-eye-equalization", tier: "phd", icon: "👁️", title: "SerDes Eye & CTLE/DFE", prompt: "Open a collapsed 28 Gbps channel eye using CTLE peaking and 1-tap DFE!", formula: "y_k = x_k − α·sign(y_{k−1})", keywords: "serdes eye diagram isi equalization ctle dfe" },
      ],
    },
    {
      id: "u7-phd-quantum-frontiers",
      level: "phd",
      course: "Quantum & Emerging Devices",
      title: "Unit 7 · Memristors, Superconductors & Quantum",
      shortTitle: "Unit 7 · PhD Frontier",
      icon: "⚛️",
      isExtra: false,
      script: "units/u7-phd-quantum-frontiers.js",
      chapters: [
        { id: "memristor-hysteresis", tier: "phd", icon: "♾️", title: "Memristor Pinched Loop", prompt: "Sweep frequency and voltage amplitude to trace the pinched I–V hysteresis bow-tie!", formula: "v(t) = R(w)·i(t)  ·  dw/dt = μ_v (R_on/D) i(t)", keywords: "memristor pinched hysteresis loop reram" },
        { id: "josephson-rsj-flux", tier: "phd", icon: "❄️", title: "Josephson RSJ Junction", prompt: "Push bias current past I_c to snap from 0 V supercurrent onto Shapiro voltage steps!", formula: "I = I_c sin(φ) + (ℏ/2eR) dφ/dt", keywords: "josephson junction rsj squid superconducting flux" },
        { id: "coulomb-blockade-set", tier: "phd", icon: "💎", title: "SET Coulomb Diamonds", prompt: "Drag (V_G, V_DS) inside a Coulomb blockade diamond where single electrons freeze!", formula: "E_C = e² / (2 C_Σ) >> k_B T", keywords: "single electron transistor coulomb blockade diamond" },
        { id: "stt-mram-spintronics", tier: "phd", icon: "🧲", title: "STT-MRAM Spin Torque", prompt: "Pulse write current past I_c0 to flip the MTJ free layer between P and AP resistance!", formula: "TMR = (R_AP − R_P) / R_P", keywords: "stt mram mtj spintronic magnetic tunnel junction" },
        { id: "photonics-mzm", tier: "phd", icon: "🌈", title: "Silicon Photonics MZM", prompt: "Drag phase-shifter drive voltage V_π to modulate laser interference at 50 Gbps!", formula: "P_out = P_in · cos²(π V / (2 V_π))", keywords: "silicon photonics mach zehnder modulator mzm" },
        { id: "stochastic-resonance", tier: "phd", icon: "🎲", title: "Stochastic Resonance", prompt: "Add just enough thermal noise σ to lift a sub-threshold signal over the comparator!", formula: "SNR peaks at optimal noise σ_opt > 0", keywords: "stochastic resonance noisy comparator threshold" },
        { id: "quantum-dot-reflectometry", tier: "phd", icon: "📡", title: "RF Quantum-Dot Readout", prompt: "Tune tank frequency and quantum capacitance C_q to read qubit charge state via Γ!", formula: "f_r = 1 / (2π√(L(C_p + C_q)))", keywords: "quantum dot rf reflectometry tank resonator" },
        { id: "adiabatic-reversible-logic", tier: "phd", icon: "♻️", title: "Adiabatic Energy Recovery", prompt: "Stretch clock ramp T >> RC to beat the ½ C V² switching floor via charge recovery!", formula: "E_diss = (2 R C / T) · C V²  →  0", keywords: "adiabatic reversible computing charge recovery" },
      ],
    },
    {
      id: "u8-extra-labs",
      level: "phd",
      course: "Extra Material",
      title: "Unit 8 · Real-World Engineering & Challenges",
      shortTitle: "Unit 8 · Extra Labs",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-extra-labs.js",
      chapters: [
        { id: "nfc-wireless-power", tier: "3-6", isExtra: true, icon: "📱", title: "NFC Wireless Tap Power", prompt: "Drag the NFC badge closer and line up coils to glow wirelessly!", formula: "M = k√(L₁L₂)  ·  V₂ = jω M I₁", keywords: "nfc wireless power inductive coupling coil" },
        { id: "guitar-fuzz-clipper", tier: "7-12", isExtra: true, icon: "🎸", title: "Guitar Fuzz Diode Clipper", prompt: "Crank overdrive gain into antiparallel diodes and sculpt tone on the Bode EQ!", formula: "V_clip ≈ ±n V_T ln(I/I_s)", keywords: "guitar fuzz pedal diode clipper distortion eq" },
        { id: "defibrillator-rc-pulse", tier: "hs", isExtra: true, icon: "⚡", title: "Defibrillator RC Pulse", prompt: "Charge the 200 J capacitor bank and deliver a biphasic pulse across chest ohms!", formula: "E = ½ C V²  ·  τ = R_chest · C", keywords: "defibrillator rc discharge energy joules biphasic" },
        { id: "tesla-coil-q", tier: "hs", isExtra: true, icon: "🌩️", title: "Tesla Coil Coupled Q", prompt: "Tune primary tap until f₁ = f₂ and watch energy beat into 100 kV sparks!", formula: "V₂/V₁ = √(C₁/C₂) · η(Q, k)", keywords: "tesla coil resonant transformer q factor" },
        { id: "solar-mppt-tracker", tier: "ug", isExtra: true, icon: "☀️", title: "Solar MPPT Tracker", prompt: "Drag load R or run Perturb & Observe to hunt the sunlit panel's maximum power!", formula: "dP/dV = 0 at V_mpp", keywords: "solar pv mppt perturb observe maximum power" },
        { id: "strain-gauge-challenge", tier: "ug", isExtra: true, icon: "🏆", title: "Challenge: < 0.1 mV Bridge", prompt: "Balance the flexing strain-gauge Wheatstone bridge within 0.10 mV using fine trim!", formula: "|ΔV_out| < 0.10 mV  ⇒  R_trim = R₂·R₃/R₁", keywords: "challenge wheatstone strain gauge null balance" },
        { id: "ecg-ina-cmrr", tier: "ms", isExtra: true, icon: "💓", title: "ECG 60 Hz CMRR Filter", prompt: "Match differential resistors to reject huge 60 Hz hum and reveal the clean QRS beat!", formula: "CMRR_dB = 20 log₁₀(A_d / A_cm)", keywords: "ecg instrumentation amplifier cmrr 60hz" },
        { id: "class-d-pwm-bridge", tier: "ms", isExtra: true, icon: "🔊", title: "Class-D PWM Audio Amp", prompt: "Compare high-frequency triangle PWM switching against LC speaker reconstruction!", formula: "η_ClassD > 90%  ·  f_c = 1/(2π√(LC))", keywords: "class d pwm h bridge audio amplifier lc filter" },
        { id: "usb-pd-buck-thermal", tier: "phd", isExtra: true, icon: "🌡️", title: "USB-PD Thermal Budget", prompt: "Trade off RDS(on), switching f_sw, and copper plane to stay under 85 °C at 100 W!", formula: "T_j = T_amb + (P_cond + P_sw)·R_θJA", keywords: "usb pd 100w buck converter thermal junction temperature" },
      ],
    },
  ];

  S.create({
    id: "circuits",
    title: "Circuit Studio",
    icon: "⚡",
    subtitle: "Wire loops, test diodes, balance bridges, and solve SPICE circuits!",
    help: "Tap and drag wires, switches, probes, and handles directly on the circuit board. Use the unit selector or All Chapters to explore 69 interactive labs from Ages 3–6 to PhD + Extra!",
    units: UNITS,
    initialChapters: U1_CHAPTERS,
  });

  document.title = "Circuit Studio · Baby Apps";
})();
