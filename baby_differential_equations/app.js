/* Differential Equations · Growing Garden — 68 interactive chapters across 8 units (Ages 3–6 to PhD + Extra). */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines?.common;
  const clamp = C ? C.clamp : (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const safeDiv = C
    ? C.safeDiv
    : (n, d, fb = 0) => (!Number.isFinite(n) || !Number.isFinite(d) || d === 0 ? fb : n / d);
  const fmt = C
    ? C.fmt
    : (v, d = 2) => {
        if (!Number.isFinite(v)) return "0.00";
        const n = Math.abs(v) < 1e-9 ? 0 : v;
        return n.toFixed(d);
      };

  function wrapCtx(ctx) {
    if (ctx.__deWrapped) return ctx;
    ctx.__deWrapped = true;
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--de-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    return ctx;
  }

  function setStatus(ctx, msg, tone = "") {
    const clean = String(msg || "").replace(/\b(?:NaN|Infinity|-Infinity|undefined)\b/g, "0").trim();
    const text = clean.length <= 58 ? clean : clean.slice(0, 57).trimEnd() + "…";
    ctx.status(text, tone);
  }

  function moveHandle(g, x, y, color = null) {
    if (!g) return;
    const fx = Number.isFinite(x) ? x.toFixed(2) : "0";
    const fy = Number.isFinite(y) ? y.toFixed(2) : "0";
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
      t.setAttribute("y", (Number(fy) + 4).toFixed(2));
    }
  }

  function addReadout(ctx, rows) {
    if (C && typeof C.readout === "function") {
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
    const row = ctx.E("div", { class: "de-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function clipSegment(x0, y0, x1, y1, xmin, ymin, xmax, ymax) {
    let t0 = 0;
    let t1 = 1;
    const dx = x1 - x0;
    const dy = y1 - y0;
    const checks = [
      [-dx, x0 - xmin],
      [dx, xmax - x0],
      [-dy, y0 - ymin],
      [dy, ymax - y0],
    ];
    for (const [p, q] of checks) {
      if (Math.abs(p) < 1e-12) {
        if (q < 0) return null;
      } else {
        const r = q / p;
        if (p < 0) {
          if (r > t1) return null;
          if (r > t0) t0 = r;
        } else {
          if (r < t0) return null;
          if (r < t1) t1 = r;
        }
      }
    }
    return [x0 + t0 * dx, y0 + t0 * dy, x0 + t1 * dx, y0 + t1 * dy];
  }

  function buildClippedPath(pts, xmin, ymin, xmax, ymax, maxJump = Infinity) {
    let d = "";
    let prevOutX = null;
    let prevOutY = null;
    for (let i = 1; i < pts.length; i++) {
      const pA = pts[i - 1];
      const pB = pts[i];
      if (!pA || !pB) {
        prevOutX = prevOutY = null;
        continue;
      }
      const [x0, y0] = pA;
      const [x1, y1] = pB;
      if (!Number.isFinite(x0) || !Number.isFinite(y0) || !Number.isFinite(x1) || !Number.isFinite(y1)) {
        prevOutX = prevOutY = null;
        continue;
      }
      if (Math.hypot(x1 - x0, y1 - y0) > maxJump) {
        prevOutX = prevOutY = null;
        continue;
      }
      const seg = clipSegment(x0, y0, x1, y1, xmin, ymin, xmax, ymax);
      if (!seg) {
        prevOutX = prevOutY = null;
        continue;
      }
      const [cx0, cy0, cx1, cy1] = seg;
      if (prevOutX !== null && Math.hypot(cx0 - prevOutX, cy0 - prevOutY) < 0.6) {
        d += ` L ${cx1.toFixed(1)} ${cy1.toFixed(1)}`;
      } else {
        d += ` M ${cx0.toFixed(1)} ${cy0.toFixed(1)} L ${cx1.toFixed(1)} ${cy1.toFixed(1)}`;
      }
      prevOutX = cx1;
      prevOutY = cy1;
    }
    return d.trim();
  }

  function drawPlotAxes(ctx, parent, box, opts = {}) {
    const { x0, y0, w, h } = box;
    const xCols = opts.xCols || 6;
    const yRows = opts.yRows || 5;
    ctx.shape(parent, "rect", {
      x: x0,
      y: y0,
      width: w,
      height: h,
      rx: 12,
      fill: "var(--de-panel)",
      stroke: "var(--de-panel-stroke)",
      "stroke-width": 1.4,
    });
    for (let i = 1; i < xCols; i++) {
      const gx = x0 + (w * i) / xCols;
      ctx.shape(parent, "line", {
        x1: gx.toFixed(1),
        y1: y0,
        x2: gx.toFixed(1),
        y2: y0 + h,
        stroke: "var(--de-grid)",
        "stroke-width": 1,
      });
    }
    for (let j = 1; j < yRows; j++) {
      const gy = y0 + (h * j) / yRows;
      ctx.shape(parent, "line", {
        x1: x0,
        y1: gy.toFixed(1),
        x2: x0 + w,
        y2: gy.toFixed(1),
        stroke: "var(--de-grid)",
        "stroke-width": 1,
      });
    }
    if (opts.xLabel) {
      ctx.shape(parent, "text", {
        x: x0 + w - 8,
        y: y0 + h - 8,
        "text-anchor": "end",
        "font-size": 11.5,
        "font-weight": 800,
        fill: "var(--de-muted)",
      }, opts.xLabel);
    }
    if (opts.yLabel) {
      ctx.shape(parent, "text", {
        x: x0 + 10,
        y: y0 + 17,
        "font-size": 11.5,
        "font-weight": 800,
        fill: "var(--de-muted)",
      }, opts.yLabel);
    }
  }

  function callout(ctx, parent, x, y, text, opts = {}) {
    if (C && typeof C.callout === "function") {
      return C.callout(ctx, parent, x, y, text, {
        bg: "var(--de-panel)",
        stroke: "var(--de-panel-stroke)",
        color: "var(--de-ink)",
        ...opts,
      });
    }
    return null;
  }

  function rk4Step(fn, t, state, dt) {
    const k1 = fn(t, state);
    const s2 = state.map((v, i) => v + 0.5 * dt * k1[i]);
    const k2 = fn(t + 0.5 * dt, s2);
    const s3 = state.map((v, i) => v + 0.5 * dt * k2[i]);
    const k3 = fn(t + 0.5 * dt, s3);
    const s4 = state.map((v, i) => v + dt * k3[i]);
    const k4 = fn(t + dt, s4);
    return state.map((v, i) => {
      const next = v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]);
      return Number.isFinite(next) ? next : v;
    });
  }

  function canvasStage(ctx, ariaLabel) {
    const wrap = ctx.E("div", { class: "de-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: 640, height: 400 });
    const svg = ctx.svg(ariaLabel, "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);
    const g2d = canvas.getContext("2d");
    const cssVar = (name, fb) => {
      const val = getComputedStyle(canvas).getPropertyValue(name).trim();
      return val || fb;
    };
    return { wrap, canvas, g2d, svg, cssVar };
  }

  window.DiffEqLab = {
    clamp,
    safeDiv,
    fmt,
    wrapCtx,
    setStatus,
    moveHandle,
    addReadout,
    ctrlRow,
    clipSegment,
    buildClippedPath,
    drawPlotAxes,
    callout,
    rk4Step,
    canvasStage,
  };

  // --- Unit 1 (Ages 3–6): River Arrows, Sprouts & Bounces (Synchronous 0-fetch Boot) ---

  // 1. 3-6 (Ch.0 Preserved): Growing Garden Rule
  function mountGardenGrowthSteps(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Growing garden bars comparing stepped growth and smooth curve", "0 0 640 400");
    ctx.stage.append(svg);

    const RULES = {
      grow10: { label: "Grow +10%", k: 0.10, icon: "🌱", color: "var(--de-mint)" },
      grow25: { label: "Grow +25%", k: 0.25, icon: "🌿", color: "var(--de-mint)" },
      fade20: { label: "Fade −20%", k: -0.20, icon: "🍂", color: "var(--de-coral)" },
    };

    let ruleKey = "grow25";
    let step = 1;
    const maxSteps = 8;
    const y0 = 1.90;

    const drawLayer = ctx.shape(svg, "g", { class: "de-clickable" });
    drawLayer.addEventListener("click", () => {
      if (step < maxSteps) {
        step += 1;
        ctx.sfx.tone(260 + step * 35, 0.08);
        render();
      } else {
        step = 0;
        ctx.sfx.whoosh();
        render();
      }
    });

    function render() {
      drawLayer.replaceChildren();
      const rule = RULES[ruleKey];
      const approx = y0 * (1 + rule.k) ** step;
      const exact = y0 * Math.exp(rule.k * step);
      const maxVal = y0 * Math.exp(0.25 * maxSteps);
      const groundY = 338;
      const maxH = 225;
      const scale = maxH / maxVal;

      ctx.shape(drawLayer, "rect", {
        x: 24,
        y: 22,
        width: 592,
        height: 356,
        rx: 18,
        fill: "var(--de-panel)",
        stroke: "var(--de-panel-stroke)",
        "stroke-width": 1.4,
      });
      ctx.shape(drawLayer, "rect", {
        x: 24,
        y: groundY,
        width: 592,
        height: 40,
        rx: 12,
        fill: "var(--de-panel-alt)",
      });

      const histX0 = 56;
      const histW = 248;
      for (let i = 0; i <= maxSteps; i++) {
        const val = y0 * (1 + rule.k) ** i;
        const bh = clamp(val * scale * 0.85, 6, 195);
        const bx = histX0 + i * (histW / (maxSteps + 1));
        const active = i <= step;
        ctx.shape(drawLayer, "rect", {
          x: bx.toFixed(1),
          y: (groundY - bh).toFixed(1),
          width: 20,
          height: bh.toFixed(1),
          rx: 6,
          fill: active ? (rule.k >= 0 ? "var(--de-mint)" : "var(--de-coral)") : "var(--de-grid)",
          opacity: i === step ? 0.96 : active ? 0.52 : 0.35,
        });
        ctx.shape(drawLayer, "text", {
          x: (bx + 10).toFixed(1),
          y: groundY + 18,
          "text-anchor": "middle",
          "font-size": 11,
          "font-weight": 800,
          fill: i === step ? "var(--de-ink)" : "var(--de-muted)",
        }, String(i));
      }
      ctx.shape(drawLayer, "text", {
        x: 180,
        y: 50,
        "text-anchor": "middle",
        "font-size": 13,
        "font-weight": 800,
        fill: "var(--de-muted)",
      }, "Step-by-step trail (0 → 8)");

      const barSpecs = [
        {
          x: 405,
          val: approx,
          label: "Little steps",
          fill: rule.k >= 0 ? "var(--de-mint)" : "var(--de-coral)",
          textFill: rule.k >= 0 ? "var(--de-bar-mint-ink)" : "var(--de-bar-coral-ink)",
          icon: rule.icon,
        },
        {
          x: 525,
          val: exact,
          label: "Smooth curve",
          fill: "var(--de-amber)",
          textFill: "var(--de-bar-amber-ink)",
          icon: "☀️",
        },
      ];
      for (const b of barSpecs) {
        const bh = clamp(b.val * scale, 10, maxH);
        const topY = groundY - bh;
        ctx.shape(drawLayer, "rect", {
          x: b.x - 36,
          y: topY.toFixed(1),
          width: 72,
          height: bh.toFixed(1),
          rx: 12,
          fill: b.fill,
          opacity: 1,
        });
        ctx.shape(drawLayer, "text", {
          x: b.x,
          y: Math.max(46, topY - 12).toFixed(1),
          "text-anchor": "middle",
          "font-size": 24,
          fill: "var(--de-ink)",
        }, b.icon);
        ctx.shape(drawLayer, "text", {
          x: b.x,
          y: Math.min(groundY - 8, Math.max(66, topY + 22)).toFixed(1),
          "text-anchor": "middle",
          "font-size": 13.5,
          "font-weight": 800,
          fill: b.textFill,
        }, fmt(b.val, 2));
        ctx.shape(drawLayer, "text", {
          x: b.x,
          y: groundY + 22,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: "var(--de-ink)",
        }, b.label);
      }

      nextBtn.disabled = step >= maxSteps;
      backBtn.disabled = step <= 0;

      addReadout(ctx, [
        ["Step", `${step} / ${maxSteps}`],
        ["Stepped Size", fmt(approx, 2), rule.k >= 0 ? "var(--de-mint)" : "var(--de-coral)"],
        ["Smooth Model", fmt(exact, 2), "var(--de-amber)"],
        ["Rule", rule.label],
      ]);

      if (step === maxSteps) {
        setStatus(ctx, `Step ${step}/${maxSteps} · Size ${fmt(approx, 2)} (tap Reset!)`, "good");
      } else {
        setStatus(ctx, `Step ${step}/${maxSteps} · Size ${fmt(approx, 2)}`);
      }
    }

    const nextBtn = ctx.btn("🌱 Next growing step", () => {
      if (step < maxSteps) {
        step += 1;
        ctx.sfx.tone(260 + step * 35, 0.08);
        render();
      }
    }, { primary: true });

    const backBtn = ctx.btn("◀ Back", () => {
      if (step > 0) {
        step -= 1;
        ctx.sfx.pop();
        render();
      }
    });

    const resetBtn = ctx.btn("↺ Reset", () => {
      step = 0;
      ctx.sfx.whoosh();
      render();
    });

    const ruleChips = ctx.chipGroup(
      [
        ["grow10", "🌱 Grow +10%"],
        ["grow25", "🌿 Grow +25%"],
        ["fade20", "🍂 Fade −20%"],
      ],
      ruleKey,
      (val) => {
        ruleKey = val;
        step = val === "grow25" ? 1 : 0;
        render();
      },
    );

    ctrlRow(ctx, [ruleChips]);
    ctrlRow(ctx, [nextBtn, backBtn, resetBtn]);
    render();
  }

  // 2. 3-6 (Preserved): Leaky Bucket Balance
  function mountLeakyBucketBalance(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Water tank with draggable inflow faucet and drain hole handles", "0 0 640 400");
    ctx.stage.append(svg);

    let inflow = 1.8;
    let drainK = 0.35;
    let h = 1.5;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const inflowToX = (v) => 58 + ((v - 0.4) / 2.6) * 124;
    const xToInflow = (px) => clamp(Math.round((0.4 + ((px - 58) / 124) * 2.6) * 10) / 10, 0.4, 3.0);

    const kToX = (k) => 436 + ((k - 0.2) / 0.5) * 140;
    const xToK = (px) => clamp(Math.round((0.2 + ((px - 436) / 140) * 0.5) * 20) / 20, 0.2, 0.7);

    const hInflow = ctx.handle(handleLayer, inflowToX(inflow), 88, {
      color: "var(--de-blue)",
      r: 13,
      hitR: 26,
      label: "In",
      pulse: true,
      attrs: { "aria-label": "Drag faucet inflow rate" },
      onDrag: {
        onMove: (px) => {
          inflow = xToInflow(px);
          if (!playing) {
            const eq = inflow / drainK;
            h = clamp(h + (eq - h) * 0.12, 0, 10);
          }
          ctx.sfx.tone(240 + inflow * 90, 0.05);
          render();
        },
      },
    });

    const hDrain = ctx.handle(handleLayer, kToX(drainK), 334, {
      color: "var(--de-amber)",
      r: 13,
      hitR: 26,
      label: "Out",
      attrs: { "aria-label": "Drag drain hole size k" },
      onDrag: {
        onMove: (px) => {
          drainK = xToK(px);
          if (!playing) {
            const eq = inflow / drainK;
            h = clamp(h + (eq - h) * 0.12, 0, 10);
          }
          ctx.sfx.tone(180 + drainK * 220, 0.05);
          render();
        },
      },
    });

    function stepSim(dt) {
      const steps = Math.max(1, Math.round(dt / 0.05));
      const sub = dt / steps;
      for (let i = 0; i < steps; i++) {
        h = rk4Step((_, s) => [inflow - drainK * s[0]], 0, [h], sub)[0];
        h = clamp(h, 0, 10.5);
      }
    }

    function tick(ts) {
      if (!playing) {
        rafId = 0;
        return;
      }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      stepSim(dt * 1.6);
      const eq = inflow / drainK;
      if (Math.abs(h - eq) < 0.01 && eq <= 10) {
        h = eq;
        playing = false;
        playBtn.textContent = "▶ Play";
        playBtn.setAttribute("aria-pressed", "false");
        ctx.sfx.chime();
        render();
        rafId = 0;
        return;
      }
      render();
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Play";
      playBtn.setAttribute("aria-pressed", String(playing));
      if (playing && !rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      } else if (!playing && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    ctx.onCleanup(() => {
      playing = false;
      if (rafId) cancelAnimationFrame(rafId);
      rafId = 0;
    });

    function render() {
      drawLayer.replaceChildren();
      const eq = inflow / drainK;
      const outflow = drainK * h;
      const dh = inflow - outflow;

      ctx.shape(drawLayer, "rect", {
        x: 34,
        y: 36,
        width: 172,
        height: 78,
        rx: 14,
        fill: "var(--de-panel)",
        stroke: "var(--de-panel-stroke)",
        "stroke-width": 1.3,
      });
      ctx.shape(drawLayer, "text", {
        x: 120,
        y: 58,
        "text-anchor": "middle",
        "font-size": 12.5,
        "font-weight": 800,
        fill: "var(--de-blue-ink)",
      }, `Faucet Inflow: ${fmt(inflow, 1)} L/s`);
      ctx.shape(drawLayer, "line", {
        x1: 58,
        y1: 88,
        x2: 182,
        y2: 88,
        stroke: "var(--de-grid)",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });

      const streamW = 3 + inflow * 4.5;
      ctx.shape(drawLayer, "path", {
        d: "M 188 122 L 252 122 Q 266 122 266 136 L 266 146",
        fill: "none",
        stroke: "var(--de-axis)",
        "stroke-width": 10,
        "stroke-linecap": "round",
      });
      ctx.shape(drawLayer, "line", {
        x1: 266,
        y1: 148,
        x2: 266,
        y2: 330,
        stroke: "var(--de-water)",
        "stroke-width": streamW.toFixed(1),
        opacity: 0.72,
      });

      const tubX = 224;
      const tubW = 192;
      const tubTop = 112;
      const tubBot = 332;
      const tubH = tubBot - tubTop;
      const waterH = clamp(h / 10, 0, 1) * tubH;
      const waterY = tubBot - waterH;

      ctx.shape(drawLayer, "rect", {
        x: tubX,
        y: tubTop,
        width: tubW,
        height: tubH,
        rx: 10,
        fill: "var(--de-panel)",
        stroke: "var(--de-axis)",
        "stroke-width": 3,
      });
      if (waterH > 1) {
        ctx.shape(drawLayer, "rect", {
          x: tubX + 3,
          y: waterY.toFixed(1),
          width: tubW - 6,
          height: Math.max(2, waterH - 2).toFixed(1),
          rx: 6,
          fill: "var(--de-water-fill)",
          stroke: "var(--de-water)",
          "stroke-width": 1.6,
        });
      }

      if (eq <= 10) {
        const eqY = tubBot - (eq / 10) * tubH;
        ctx.shape(drawLayer, "line", {
          x1: tubX - 10,
          y1: eqY.toFixed(1),
          x2: tubX + tubW + 10,
          y2: eqY.toFixed(1),
          stroke: "var(--de-gold)",
          "stroke-width": 2.4,
          "stroke-dasharray": "6 5",
        });
        ctx.shape(drawLayer, "text", {
          x: tubX + tubW + 14,
          y: (eqY + 4).toFixed(1),
          "font-size": 12.5,
          "font-weight": 800,
          fill: "var(--de-amber-ink)",
        }, `Steady h*=${fmt(eq, 1)}`);
      } else {
        ctx.shape(drawLayer, "text", {
          x: tubX + tubW / 2,
          y: tubTop - 10,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 800,
          fill: "var(--de-coral)",
        }, `Target h*=${fmt(eq, 1)} (Above rim!)`);
      }

      const outW = clamp(outflow * 4.5, 1.5, 16);
      ctx.shape(drawLayer, "path", {
        d: `M ${tubX + tubW} 314 L 462 314 Q 478 314 484 344`,
        fill: "none",
        stroke: "var(--de-amber)",
        "stroke-width": outW.toFixed(1),
        "stroke-linecap": "round",
        opacity: 0.78,
      });

      ctx.shape(drawLayer, "rect", {
        x: 418,
        y: 282,
        width: 194,
        height: 78,
        rx: 14,
        fill: "var(--de-panel)",
        stroke: "var(--de-panel-stroke)",
        "stroke-width": 1.3,
      });
      ctx.shape(drawLayer, "text", {
        x: 515,
        y: 304,
        "text-anchor": "middle",
        "font-size": 12.5,
        "font-weight": 800,
        fill: "var(--de-amber-ink)",
      }, `Drain Hole k: ${fmt(drainK, 2)} /s`);
      ctx.shape(drawLayer, "line", {
        x1: 436,
        y1: 334,
        x2: 576,
        y2: 334,
        stroke: "var(--de-grid)",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });

      ctx.shape(drawLayer, "rect", {
        x: 432,
        y: 36,
        width: 178,
        height: 76,
        rx: 14,
        fill: "var(--de-panel)",
        stroke: "var(--de-panel-stroke)",
        "stroke-width": 1.3,
      });
      ctx.shape(drawLayer, "text", {
        x: 521,
        y: 62,
        "text-anchor": "middle",
        "font-size": 13,
        "font-weight": 800,
        fill: "var(--de-ink)",
      }, `dh/dt = ${dh >= 0 ? "+" : "−"}${fmt(Math.abs(dh), 2)}`);
      ctx.shape(drawLayer, "text", {
        x: 521,
        y: 88,
        "text-anchor": "middle",
        "font-size": 12.5,
        "font-weight": 700,
        fill: Math.abs(dh) < 0.05 ? "var(--de-mint-ink)" : dh > 0 ? "var(--de-blue-ink)" : "var(--de-amber-ink)",
      }, Math.abs(dh) < 0.05 ? "Balanced!" : dh > 0 ? "Filling up ⬆" : "Draining down ⬇");

      moveHandle(hInflow, inflowToX(inflow), 88);
      moveHandle(hDrain, kToX(drainK), 334);

      addReadout(ctx, [
        ["Water Height h", `${fmt(h, 2)} / 10`, "var(--de-blue-ink)"],
        ["Inflow − Outflow", `${fmt(inflow, 1)} − ${fmt(outflow, 2)}`],
        ["Net Rate dh/dt", fmt(dh, 2), dh >= 0 ? "var(--de-blue-ink)" : "var(--de-amber-ink)"],
        ["Steady h* = in/k", fmt(eq, 2), "var(--de-amber-ink)"],
      ]);

      if (Math.abs(dh) < 0.04) {
        setStatus(ctx, `Balanced at steady height h* = ${fmt(eq, 2)}!`, "good");
      } else {
        setStatus(ctx, `Height ${fmt(h, 2)} · Heading toward ${fmt(Math.min(10, eq), 2)}`);
      }
    }

    const playBtn = ctx.btn("▶ Play", () => {
      ctx.sfx.pop();
      setPlaying(!playing);
    }, { primary: true, pressed: false });

    const stepBtn = ctx.btn("💧 Step +1s", () => {
      setPlaying(false);
      stepSim(1.0);
      ctx.sfx.tone(280 + h * 25, 0.07);
      render();
    });

    const resetBtn = ctx.btn("↺ Reset", () => {
      setPlaying(false);
      inflow = 1.8;
      drainK = 0.35;
      h = 1.5;
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [playBtn, stepBtn, resetBtn]);
    render();
  }

  // 3. 3-6: Leaf Floating on River Arrows (Slope Field Intuition)
  function mountRiverLeafArrows(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Leaf floating along curved river slope arrows", "0 0 640 400");
    ctx.stage.append(svg);

    const STREAMS = {
      wave: { label: "Wavy Stream", fn: (x, y) => Math.cos(x * 1.1) - 0.12 * y },
      pond: { label: "Calm Middle", fn: (_, y) => -0.6 * y },
      bend: { label: "Sunny Bend", fn: (x, y) => 0.35 * x - 0.3 * y },
    };

    let streamKey = "wave";
    let leafX = -2.4;
    let leafY = 1.2;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;

    const box = { x0: 36, y0: 26, w: 568, h: 344 };
    const xMin = -3, xMax = 3, yMin = -2.2, yMax = 2.2;
    const toPx = (x, y) => [
      box.x0 + ((x - xMin) / (xMax - xMin)) * box.w,
      box.y0 + box.h - ((y - yMin) / (yMax - yMin)) * box.h,
    ];
    const toData = (px, py) => [
      clamp(xMin + ((px - box.x0) / box.w) * (xMax - xMin), -2.8, 2.8),
      clamp(yMin + ((box.y0 + box.h - py) / box.h) * (yMax - yMin), -2.0, 2.0),
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickPad = ctx.shape(svg, "rect", {
      x: box.x0, y: box.y0, width: box.w, height: box.h, fill: "transparent", class: "de-clickable",
    });
    const handleLayer = ctx.shape(svg, "g", {});

    clickPad.addEventListener("click", (ev) => {
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
      [leafX, leafY] = toData(pt.x, pt.y);
      ctx.sfx.tone(280 + (leafY + 2) * 50, 0.06);
      render();
    });

    const hLeaf = ctx.handle(handleLayer, ...toPx(leafX, leafY), {
      color: "var(--de-mint)",
      r: 14,
      hitR: 28,
      label: "🍃",
      pulse: true,
      attrs: { "aria-label": "Drag leaf onto the river arrows" },
      onDrag: {
        onMove: (px, py) => {
          [leafX, leafY] = toData(px, py);
          ctx.sfx.tone(260 + (leafY + 2) * 45, 0.04);
          render();
        },
      },
    });

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const fn = STREAMS[streamKey].fn;
      const step = dt * 1.3;
      const next = rk4Step((xx, s) => [fn(xx, s[0])], leafX, [leafY], step)[0];
      leafX += step;
      leafY = clamp(next, yMin + 0.1, yMax - 0.1);
      if (leafX > xMax - 0.15) leafX = xMin + 0.25;
      render();
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Float Leaf";
      playBtn.setAttribute("aria-pressed", String(playing));
      if (playing && !rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      } else if (!playing && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", {
        x: box.x0, y: box.y0, width: box.w, height: box.h, rx: 18,
        fill: "var(--de-water-fill)", stroke: "var(--de-water)", "stroke-width": 2,
      });

      const fn = STREAMS[streamKey].fn;
      for (let ix = 0; ix <= 10; ix++) {
        const vx = xMin + 0.28 + (ix / 10) * (xMax - xMin - 0.56);
        for (let iy = 0; iy <= 6; iy++) {
          const vy = yMin + 0.28 + (iy / 6) * (yMax - yMin - 0.56);
          const slope = fn(vx, vy);
          const ang = Math.atan(slope);
          const [cx, cy] = toPx(vx, vy);
          const dx = Math.cos(ang) * 14;
          const dy = -Math.sin(ang) * 14;
          ctx.shape(drawLayer, "line", {
            x1: (cx - dx).toFixed(1), y1: (cy - dy).toFixed(1),
            x2: (cx + dx).toFixed(1), y2: (cy + dy).toFixed(1),
            stroke: "var(--de-blue-ink)", "stroke-width": 2.4, "stroke-linecap": "round", opacity: 0.72,
          });
          ctx.shape(drawLayer, "circle", {
            cx: (cx + dx).toFixed(1), cy: (cy + dy).toFixed(1), r: 3, fill: "var(--de-blue-ink)", opacity: 0.85,
          });
        }
      }

      // Leaf stream trail forward & backward
      const trace = (dir) => {
        const pts = [[leafX, leafY]];
        let cx = leafX, cy = leafY;
        const h = 0.04 * dir;
        for (let i = 0; i < 160; i++) {
          if (cx < xMin || cx > xMax) break;
          cy = rk4Step((xx, s) => [fn(xx, s[0])], cx, [cy], h)[0];
          cx += h;
          if (!Number.isFinite(cy) || Math.abs(cy) > 5) break;
          pts.push([cx, cy]);
        }
        return pts;
      };
      const all = [...trace(-1).reverse(), ...trace(1).slice(1)].map(([x, y]) => toPx(x, y));
      const d = buildClippedPath(all, box.x0, box.y0, box.x0 + box.w, box.y0 + box.h, 80);
      if (d) {
        ctx.shape(drawLayer, "path", {
          d, fill: "none", stroke: "var(--de-amber)", "stroke-width": 4.2, "stroke-linecap": "round",
        });
      }

      const [lx, ly] = toPx(leafX, leafY);
      moveHandle(hLeaf, lx, ly);

      const s = fn(leafX, leafY);
      addReadout(ctx, [
        ["River Current", STREAMS[streamKey].label],
        ["Arrow Tilt", s > 0.15 ? "Pointing Up ↗" : s < -0.15 ? "Pointing Down ↘" : "Straight →", "var(--de-blue-ink)"],
      ]);
      setStatus(ctx, `Leaf riding ${STREAMS[streamKey].label} arrows!`);
    }

    const playBtn = ctx.btn("▶ Float Leaf", () => {
      ctx.sfx.pop();
      setPlaying(!playing);
    }, { primary: true, pressed: false });

    const streamChips = ctx.chipGroup(
      [
        ["wave", "〰️ Wavy"],
        ["pond", "🪷 Middle"],
        ["bend", "🌈 Bend"],
      ],
      streamKey,
      (v) => { streamKey = v; render(); },
    );

    const resetBtn = ctx.btn("↺ Reset", () => {
      setPlaying(false);
      leafX = -2.4;
      leafY = 1.2;
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [streamChips]);
    ctrlRow(ctx, [playBtn, resetBtn]);
    render();
  }

  // 4. 3-6: Snowball Rolling Bigger
  function mountSnowballRolling(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Snowball rolling down a hill and growing thicker every turn", "0 0 640 400");
    ctx.stage.append(svg);

    let progress = 0.25; // 0..1 down the hill
    let wetSnow = 1.0; // snow stickiness factor
    let playing = false;
    let rafId = 0;
    let lastTs = 0;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hillPoint = (p) => {
      const x = 68 + p * 490;
      const y = 96 + Math.pow(p, 1.15) * 238;
      return [x, y];
    };
    const ballRadius = (p) => 14 + 46 * Math.pow(p * wetSnow, 1.15);

    const hBall = ctx.handle(handleLayer, ...hillPoint(progress), {
      color: "var(--de-blue)",
      r: 14,
      hitR: 28,
      label: "❄️",
      pulse: true,
      attrs: { "aria-label": "Drag snowball along the snowy hill" },
      onDrag: {
        onMove: (px) => {
          progress = clamp((px - 68) / 490, 0.04, 1.0);
          ctx.sfx.tone(220 + progress * 160, 0.04);
          render();
        },
      },
    });

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      progress = Math.min(1, progress + dt * 0.28);
      render();
      if (progress >= 1) {
        playing = false;
        playBtn.textContent = "▶ Roll!";
        playBtn.setAttribute("aria-pressed", "false");
        ctx.sfx.chime();
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Roll!";
      playBtn.setAttribute("aria-pressed", String(playing));
      if (playing && !rafId) {
        if (progress >= 1) progress = 0.05;
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      } else if (!playing && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", {
        x: 24, y: 22, width: 592, height: 356, rx: 18,
        fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.4,
      });

      // Snowy mountain slope
      const slopePts = [];
      for (let i = 0; i <= 24; i++) {
        const [sx, sy] = hillPoint(i / 24);
        slopePts.push(`${i === 0 ? "M" : "L"} ${sx.toFixed(1)} ${sy.toFixed(1)}`);
      }
      const hillD = `${slopePts.join(" ")} L 592 364 L 40 364 Z`;
      ctx.shape(drawLayer, "path", {
        d: hillD, fill: "var(--de-blue-fill)", stroke: "var(--de-blue)", "stroke-width": 2.6,
      });

      // Ghost footprints at 0.2, 0.4, 0.6, 0.8
      for (const m of [0.2, 0.4, 0.6, 0.8]) {
        if (m >= progress) break;
        const [mx, my] = hillPoint(m);
        const mr = ballRadius(m);
        ctx.shape(drawLayer, "circle", {
          cx: mx.toFixed(1), cy: (my - mr * 0.78).toFixed(1), r: mr.toFixed(1),
          fill: "var(--de-panel)", stroke: "var(--de-grid)", "stroke-width": 1.5, opacity: 0.65,
        });
      }

      const [bx, by] = hillPoint(progress);
      const r = ballRadius(progress);
      ctx.shape(drawLayer, "circle", {
        cx: bx.toFixed(1), cy: (by - r * 0.8).toFixed(1), r: r.toFixed(1),
        fill: "var(--de-panel)", stroke: "var(--de-blue)", "stroke-width": 3,
      });
      // Snow rings showing new layers
      if (r > 24) {
        ctx.shape(drawLayer, "circle", {
          cx: bx.toFixed(1), cy: (by - r * 0.8).toFixed(1), r: (r * 0.64).toFixed(1),
          fill: "none", stroke: "var(--de-water)", "stroke-width": 1.5, "stroke-dasharray": "4 4",
        });
      }

      moveHandle(hBall, bx, by - r * 0.8);

      const areaGain = Math.PI * 2 * r * wetSnow * 0.08;
      addReadout(ctx, [
        ["Snowball Size", `${Math.round(r)} cm`, "var(--de-blue-ink)"],
        ["New Snow / Turn", `+${fmt(areaGain, 1)}`, "var(--de-mint)"],
      ]);
      setStatus(ctx, r > 45 ? "Giant snowball! Big surface grabs lots of snow!" : "Roll down the hill to pick up snow!");
    }

    const playBtn = ctx.btn("▶ Roll!", () => {
      ctx.sfx.pop();
      setPlaying(!playing);
    }, { primary: true, pressed: false });

    const snowChips = ctx.chipGroup(
      [
        ["0.75", "❄️ Powdery"],
        ["1", "⛄ Sticky"],
        ["1.22", "🧊 Heavy"],
      ],
      "1",
      (v) => { wetSnow = Number(v); render(); },
    );

    const resetBtn = ctx.btn("↺ Top of Hill", () => {
      setPlaying(false);
      progress = 0.08;
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [snowChips]);
    ctrlRow(ctx, [playBtn, resetBtn]);
    render();
  }

  // 5. 3-6: Hot Cocoa Cooling Down & Ice Pop Warming Up
  function mountCocoaWarmCool(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Hot cocoa mug and cold ice pop warming or cooling to room air", "0 0 640 400");
    ctx.stage.append(svg);

    let treat = "cocoa"; // "cocoa" | "ice"
    let temp = 84;
    let roomTemp = 22;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tempToY = (T) => 332 - (clamp(T, 0, 100) / 100) * 260;
    const yToTemp = (py) => clamp(Math.round(((332 - py) / 260) * 100), 2, 95);

    const hTreat = ctx.handle(handleLayer, 200, tempToY(temp), {
      color: "var(--de-coral)",
      r: 14,
      hitR: 28,
      label: "🌡️",
      pulse: true,
      attrs: { "aria-label": "Drag drink temperature" },
      onDrag: {
        onMove: (_, py) => {
          temp = yToTemp(py);
          ctx.sfx.tone(200 + temp * 3, 0.04);
          render();
        },
      },
    });

    const hRoom = ctx.handle(handleLayer, 470, tempToY(roomTemp), {
      color: "var(--de-blue)",
      r: 14,
      hitR: 28,
      label: "Air",
      attrs: { "aria-label": "Drag cozy room temperature" },
      onDrag: {
        onMove: (_, py) => {
          roomTemp = clamp(yToTemp(py), 8, 42);
          ctx.sfx.tone(180 + roomTemp * 4, 0.04);
          render();
        },
      },
    });

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      temp += (roomTemp - temp) * (1 - Math.exp(-0.9 * dt));
      if (Math.abs(temp - roomTemp) < 0.2) {
        temp = roomTemp;
        playing = false;
        playBtn.textContent = "▶ Wait & Watch";
        playBtn.setAttribute("aria-pressed", "false");
        ctx.sfx.chime();
        render();
        rafId = 0;
        return;
      }
      render();
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Wait & Watch";
      playBtn.setAttribute("aria-pressed", String(playing));
      if (playing && !rafId) { lastTs = 0; rafId = requestAnimationFrame(tick); }
      else if (!playing && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", {
        x: 24, y: 24, width: 592, height: 352, rx: 18,
        fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.4,
      });

      const roomY = tempToY(roomTemp);
      ctx.shape(drawLayer, "line", {
        x1: 72, y1: roomY.toFixed(1), x2: 568, y2: roomY.toFixed(1),
        stroke: "var(--de-blue)", "stroke-width": 2.4, "stroke-dasharray": "7 5",
      });
      ctx.shape(drawLayer, "text", {
        x: 560, y: (roomY - 10).toFixed(1), "text-anchor": "end", "font-size": 13, "font-weight": 800, fill: "var(--de-blue-ink)",
      }, `Room Air: ${Math.round(roomTemp)}°C`);

      // Thermometer tube on left
      ctx.shape(drawLayer, "rect", {
        x: 184, y: 66, width: 32, height: 274, rx: 16,
        fill: "var(--de-panel-alt)", stroke: "var(--de-axis)", "stroke-width": 2.2,
      });
      const fillY = tempToY(temp);
      const isHot = temp > roomTemp + 1;
      const isCold = temp < roomTemp - 1;
      const fillCol = isHot ? "var(--de-coral)" : isCold ? "var(--de-water)" : "var(--de-mint)";
      ctx.shape(drawLayer, "rect", {
        x: 190, y: fillY.toFixed(1), width: 20, height: Math.max(6, 334 - fillY).toFixed(1), rx: 10,
        fill: fillCol,
      });

      // Treat icon
      ctx.shape(drawLayer, "text", {
        x: 335, y: 198, "text-anchor": "middle", "font-size": 76, fill: "var(--de-ink)",
      }, treat === "cocoa" ? "☕" : "🍧");
      ctx.shape(drawLayer, "text", {
        x: 335, y: 254, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: fillCol,
      }, `${Math.round(temp)}°C`);
      ctx.shape(drawLayer, "text", {
        x: 335, y: 282, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--de-muted)",
      }, isHot ? "Cooling down toward room air!" : isCold ? "Warming up toward room air!" : "Comfy room temperature!");

      moveHandle(hTreat, 200, fillY, fillCol);
      moveHandle(hRoom, 470, roomY);

      addReadout(ctx, [
        ["Treat Temp", `${fmt(temp, 1)}°C`, fillCol],
        ["Room Air", `${Math.round(roomTemp)}°C`, "var(--de-blue-ink)"],
        ["Gap", `${fmt(Math.abs(temp - roomTemp), 1)}°C`],
      ]);
      setStatus(ctx, Math.abs(temp - roomTemp) < 1 ? "Same temperature as the room!" : `${treat === "cocoa" ? "Cocoa" : "Ice treat"} moving toward ${Math.round(roomTemp)}°C`);
    }

    const playBtn = ctx.btn("▶ Wait & Watch", () => {
      ctx.sfx.pop();
      setPlaying(!playing);
    }, { primary: true, pressed: false });

    const treatChips = ctx.chipGroup(
      [
        ["cocoa", "☕ Hot Cocoa"],
        ["ice", "🍧 Cold Treat"],
      ],
      treat,
      (v) => {
        treat = v;
        temp = v === "cocoa" ? 84 : 4;
        setPlaying(false);
        render();
      },
    );

    const stepBtn = ctx.btn("⏱ Step", () => {
      setPlaying(false);
      temp += (roomTemp - temp) * 0.35;
      ctx.sfx.tone(240 + temp * 2, 0.06);
      render();
    });

    ctrlRow(ctx, [treatChips]);
    ctrlRow(ctx, [playBtn, stepBtn]);
    render();
  }

  // 6. 3-6: Bouncing Spring Bob
  function mountBouncingSpringBob(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Bouncing toy on a spring with soft or bouncy cushion", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 0.8; // displacement down
    let v = 0;
    let damping = 0.35;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;
    let trail = [];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const restY = 185;
    const xToY = (pos) => restY + pos * 115;
    const yToX = (py) => clamp((py - restY) / 115, -0.95, 1.05);

    const hToy = ctx.handle(handleLayer, 175, xToY(x), {
      color: "var(--de-amber)",
      r: 16,
      hitR: 30,
      label: "⭐",
      pulse: true,
      attrs: { "aria-label": "Pull the bouncing toy down and let go" },
      onDrag: {
        onStart: () => { setPlaying(false); trail = []; },
        onMove: (_, py) => {
          x = yToX(py);
          v = 0;
          ctx.sfx.tone(240 - x * 60, 0.03);
          render();
        },
        onEnd: () => {
          setPlaying(true);
        },
      },
    });

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const sub = dt / 4;
      for (let i = 0; i < 4; i++) {
        [x, v] = rk4Step((_, [xx, vv]) => [vv, -14 * xx - damping * 3.2 * vv], 0, [x, v], sub);
      }
      trail.push(x);
      if (trail.length > 140) trail.shift();
      render();
      if (Math.abs(x) < 0.015 && Math.abs(v) < 0.04) {
        x = 0; v = 0;
        setPlaying(false);
        ctx.sfx.chime();
        render();
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Bounce!";
      playBtn.setAttribute("aria-pressed", String(playing));
      if (playing && !rafId) { lastTs = 0; rafId = requestAnimationFrame(tick); }
      else if (!playing && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", {
        x: 24, y: 24, width: 592, height: 352, rx: 18,
        fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.4,
      });

      // Ceiling bar & rest line
      ctx.shape(drawLayer, "line", { x1: 110, y1: 52, x2: 240, y2: 52, stroke: "var(--de-axis)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: 60, y1: restY, x2: 280, y2: restY, stroke: "var(--de-grid)", "stroke-width": 2, "stroke-dasharray": "5 5" });
      ctx.shape(drawLayer, "text", { x: 66, y: restY - 8, "font-size": 12, "font-weight": 800, fill: "var(--de-muted)" }, "Rest line");

      const toyY = xToY(x);
      let d = "M 175 52 L 175 64";
      const coils = 9;
      const bot = Math.max(84, toyY - 22);
      for (let i = 0; i < coils; i++) {
        const yA = 64 + ((i + 0.25) / coils) * (bot - 64);
        const yB = 64 + ((i + 0.75) / coils) * (bot - 64);
        d += ` L ${i % 2 === 0 ? 196 : 154} ${yA.toFixed(1)} L ${i % 2 === 0 ? 154 : 196} ${yB.toFixed(1)}`;
      }
      d += ` L 175 ${bot.toFixed(1)}`;
      ctx.shape(drawLayer, "path", { d, fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.4, "stroke-linejoin": "round" });

      // Right ribbon trail
      const plot = { x0: 300, y0: 56, w: 286, h: 282 };
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 5, yRows: 4, xLabel: "Time", yLabel: "Bounce wave" });
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: restY, x2: plot.x0 + plot.w, y2: restY, stroke: "var(--de-grid)", "stroke-width": 1.5 });
      if (trail.length > 1) {
        const pts = trail.map((val, i) => [plot.x0 + (i / 140) * plot.w, restY + val * 105]);
        ctx.shape(drawLayer, "path", {
          d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
          fill: "none", stroke: "var(--de-amber)", "stroke-width": 3.4,
        });
      }

      moveHandle(hToy, 175, toyY);

      addReadout(ctx, [
        ["Stretch", fmt(-x, 2), "var(--de-amber)"],
        ["Bounce Style", damping < 0.2 ? "Super Bouncy" : damping > 0.7 ? "Soft Pillow" : "Cozy Bounce"],
      ]);
      setStatus(ctx, playing ? "Boing! Watch the bounces calm down!" : "Pull the star down and let go!");
    }

    const playBtn = ctx.btn("▶ Bounce!", () => {
      if (Math.abs(x) < 0.05 && Math.abs(v) < 0.05) x = 0.85;
      ctx.sfx.pop();
      setPlaying(!playing);
    }, { primary: true, pressed: false });

    const dampChips = ctx.chipGroup(
      [
        ["0.12", "⚡ Super Bouncy"],
        ["0.35", "🧸 Cozy"],
        ["0.95", "☁️ Soft Pillow"],
      ],
      "0.35",
      (val) => { damping = Number(val); render(); },
    );

    const resetBtn = ctx.btn("↺ Pull Again", () => {
      setPlaying(false);
      x = 0.85; v = 0; trail = [];
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [dampChips]);
    ctrlRow(ctx, [playBtn, resetBtn]);
    render();
  }

  // 7. 3-6: Rabbit & Fox Meadow Chase
  function mountRabbitFoxChase(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Meadow with rabbits and foxes rising and falling in a loop", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 6;
    let f = 2;
    let cloverBoost = 1.0;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;
    let hist = [[r, f]];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const box = { x0: 274, y0: 44, w: 324, h: 296 };
    const rToY = (val) => box.y0 + box.h - (clamp(val, 0, 12) / 12) * (box.h - 20);
    const yToVal = (py) => clamp(Math.round(((box.y0 + box.h - py) / (box.h - 20)) * 12), 1, 11);

    const hRab = ctx.handle(handleLayer, 88, rToY(r), {
      color: "var(--de-mint)",
      r: 14,
      hitR: 28,
      label: "🐇",
      pulse: true,
      attrs: { "aria-label": "Drag rabbit count" },
      onDrag: {
        onMove: (_, py) => { r = yToVal(py); hist = [[r, f]]; ctx.sfx.tone(260 + r * 20, 0.04); render(); },
      },
    });

    const hFox = ctx.handle(handleLayer, 186, rToY(f), {
      color: "var(--de-coral)",
      r: 14,
      hitR: 28,
      label: "🦊",
      attrs: { "aria-label": "Drag fox count" },
      onDrag: {
        onMove: (_, py) => { f = yToVal(py); hist = [[r, f]]; ctx.sfx.tone(200 + f * 20, 0.04); render(); },
      },
    });

    function stepMeadow(dt) {
      const a = 1.05 * cloverBoost, b = 0.35, d = 0.11, g = 0.44;
      [r, f] = rk4Step((_, [rr, ff]) => [a * rr - b * rr * ff, d * rr * ff - g * ff], 0, [r, f], dt);
      r = clamp(r, 0.2, 11.8);
      f = clamp(f, 0.2, 11.8);
      hist.push([r, f]);
      if (hist.length > 150) hist.shift();
    }

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      stepMeadow(dt * 1.4);
      render();
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Play Meadow";
      playBtn.setAttribute("aria-pressed", String(playing));
      if (playing && !rafId) { lastTs = 0; rafId = requestAnimationFrame(tick); }
      else if (!playing && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", {
        x: 24, y: 24, width: 592, height: 352, rx: 18,
        fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.4,
      });

      // Left bar meters for Bunnies & Foxes
      for (const [bx, val, col, lbl] of [
        [88, r, "var(--de-mint)", "Bunnies"],
        [186, f, "var(--de-coral)", "Foxes"],
      ]) {
        const top = rToY(val);
        ctx.shape(drawLayer, "rect", {
          x: bx - 24, y: box.y0 + 16, width: 48, height: box.h - 16, rx: 12,
          fill: "var(--de-panel-alt)", stroke: "var(--de-grid)", "stroke-width": 1.3,
        });
        ctx.shape(drawLayer, "rect", {
          x: bx - 20, y: top.toFixed(1), width: 40, height: Math.max(6, box.y0 + box.h - top).toFixed(1), rx: 10,
          fill: col, opacity: 0.78,
        });
        ctx.shape(drawLayer, "text", {
          x: bx, y: box.y0 + box.h + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: col,
        }, `${lbl}: ${Math.round(val)}`);
      }

      drawPlotAxes(ctx, drawLayer, box, { xCols: 5, yRows: 4, xLabel: "Time", yLabel: "Meadow wave" });
      if (hist.length > 1) {
        const rPts = hist.map(([rr], i) => [box.x0 + (i / 150) * box.w, rToY(rr)]);
        const fPts = hist.map(([, ff], i) => [box.x0 + (i / 150) * box.w, rToY(ff)]);
        ctx.shape(drawLayer, "path", {
          d: buildClippedPath(rPts, box.x0, box.y0, box.x0 + box.w, box.y0 + box.h),
          fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.4,
        });
        ctx.shape(drawLayer, "path", {
          d: buildClippedPath(fPts, box.x0, box.y0, box.x0 + box.w, box.y0 + box.h),
          fill: "none", stroke: "var(--de-coral)", "stroke-width": 3.4,
        });
      }

      moveHandle(hRab, 88, rToY(r));
      moveHandle(hFox, 186, rToY(f));

      addReadout(ctx, [
        ["🐇 Rabbits", Math.round(r), "var(--de-mint)"],
        ["🦊 Foxes", Math.round(f), "var(--de-coral)"],
        ["Meadow", cloverBoost > 1 ? "Extra Clover 🍀" : "Sunny Meadow"],
      ]);
      setStatus(ctx, r > f * 2 ? "Lots of bunnies! Foxes will grow next." : "Bunnies and foxes take turns rising!");
    }

    const playBtn = ctx.btn("▶ Play Meadow", () => {
      ctx.sfx.pop();
      setPlaying(!playing);
    }, { primary: true, pressed: false });

    const cloverBtn = ctx.btn("🍀 Add Clover", () => {
      cloverBoost = cloverBoost > 1.1 ? 1.0 : 1.35;
      r = clamp(r + 1.5, 1, 11);
      ctx.sfx.chime();
      render();
    });

    const resetBtn = ctx.btn("↺ Reset", () => {
      setPlaying(false);
      r = 6; f = 2; cloverBoost = 1.0; hist = [[r, f]];
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [playBtn, cloverBtn, resetBtn]);
    render();
  }

  // 8. 3-6: Domino Chain & Pendulum Swing
  function mountDominoPendulumLab(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Domino chain cascade and swinging clock pendulum", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "domino"; // "domino" | "pendulum"
    let nDom = 9;
    let fallen = 0; // float 0..nDom
    let theta = 0.78; // rad
    let omega = 0;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;

    const drawLayer = ctx.shape(svg, "g", { class: "de-clickable" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pivot = { x: 320, y: 74, L: 185 };
    const bobXY = (th) => [pivot.x + pivot.L * Math.sin(th), pivot.y + pivot.L * Math.cos(th)];

    const hCtrl = ctx.handle(handleLayer, 120, 200, {
      color: "var(--de-amber)",
      r: 14,
      hitR: 28,
      label: "👉",
      pulse: true,
      attrs: { "aria-label": "Drag pendulum bob or domino count" },
      onDrag: {
        onStart: () => { if (mode === "pendulum") setPlaying(false); },
        onMove: (px, py) => {
          if (mode === "domino") {
            nDom = clamp(Math.round(5 + ((px - 100) / 440) * 7), 5, 12);
            fallen = Math.min(fallen, nDom);
          } else {
            theta = clamp(Math.atan2(px - pivot.x, Math.max(20, py - pivot.y)), -1.25, 1.25);
            omega = 0;
          }
          ctx.sfx.tone(240 + (mode === "domino" ? nDom * 20 : Math.abs(theta) * 140), 0.04);
          render();
        },
        onEnd: () => {
          if (mode === "pendulum" && Math.abs(theta) > 0.08) setPlaying(true);
        },
      },
    });

    drawLayer.addEventListener("click", () => {
      if (mode === "domino") {
        fallen = 0.2;
        setPlaying(true);
        ctx.sfx.pop();
      } else {
        setPlaying(!playing);
      }
    });

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (mode === "domino") {
        const prev = Math.floor(fallen);
        fallen = Math.min(nDom, fallen + dt * 5.2);
        const now = Math.floor(fallen);
        if (now > prev) ctx.sfx.tone(220 + now * 30, 0.04);
        render();
        if (fallen >= nDom) {
          setPlaying(false);
          ctx.sfx.chime();
          return;
        }
      } else {
        const sub = dt / 4;
        for (let i = 0; i < 4; i++) {
          [theta, omega] = rk4Step((_, [th, om]) => [om, -9.8 * Math.sin(th) - 0.14 * om], 0, [theta, omega], sub);
        }
        render();
      }
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : mode === "domino" ? "▶ Tip Domino!" : "▶ Swing!";
      playBtn.setAttribute("aria-pressed", String(playing));
      if (playing && !rafId) { lastTs = 0; rafId = requestAnimationFrame(tick); }
      else if (!playing && rafId) { cancelAnimationFrame(rafId); rafId = 0; }
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", {
        x: 24, y: 24, width: 592, height: 352, rx: 18,
        fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.4,
      });

      if (mode === "domino") {
        ctx.shape(drawLayer, "rect", { x: 48, y: 310, width: 544, height: 22, rx: 10, fill: "var(--de-panel-alt)" });
        const spacing = 460 / Math.max(1, nDom - 1);
        for (let i = 0; i < nDom; i++) {
          const dx = 90 + i * spacing;
          const prog = clamp(fallen - i, 0, 1);
          const ang = prog * 72;
          ctx.shape(drawLayer, "rect", {
            x: (dx - 11).toFixed(1), y: 212, width: 22, height: 98, rx: 5,
            fill: prog > 0.1 ? "var(--de-amber)" : "var(--de-mint)",
            stroke: "var(--de-axis)", "stroke-width": 1.6,
            transform: `rotate(${ang.toFixed(1)} ${dx.toFixed(1)} 310)`,
          });
        }
        const handleX = 100 + ((nDom - 5) / 7) * 440;
        ctx.shape(drawLayer, "line", { x1: 100, y1: 108, x2: 540, y2: 108, stroke: "var(--de-grid)", "stroke-width": 6, "stroke-linecap": "round" });
        ctx.shape(drawLayer, "text", { x: 320, y: 74, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--de-ink)" }, `Tap the dominoes to watch ${nDom} neighbors tip!`);
        moveHandle(hCtrl, handleX, 108);
        addReadout(ctx, [
          ["Mode", "Domino Chain"],
          ["Tipped", `${Math.floor(fallen)} / ${nDom}`, "var(--de-amber)"],
        ]);
        setStatus(ctx, fallen >= nDom ? "All dominoes tipped in a wave!" : "Drag slider for more dominoes, or tap to tip!");
      } else {
        ctx.shape(drawLayer, "path", {
          d: `M ${pivot.x - 150} ${pivot.y + 115} A 185 185 0 0 0 ${pivot.x + 150} ${pivot.y + 115}`,
          fill: "none", stroke: "var(--de-grid)", "stroke-width": 2.5, "stroke-dasharray": "6 5",
        });
        ctx.shape(drawLayer, "circle", { cx: pivot.x, cy: pivot.y, r: 7, fill: "var(--de-axis)" });
        const [bx, by] = bobXY(theta);
        ctx.shape(drawLayer, "line", { x1: pivot.x, y1: pivot.y, x2: bx.toFixed(1), y2: by.toFixed(1), stroke: "var(--de-axis)", "stroke-width": 4 });
        ctx.shape(drawLayer, "circle", { cx: bx.toFixed(1), cy: by.toFixed(1), r: 24, fill: "var(--de-blue-fill)", stroke: "var(--de-blue)", "stroke-width": 3 });
        moveHandle(hCtrl, bx, by);
        addReadout(ctx, [
          ["Mode", "Clock Pendulum"],
          ["Angle", `${Math.round((theta * 180) / Math.PI)}°`, "var(--de-blue-ink)"],
        ]);
        setStatus(ctx, playing ? "Tick-tock! Gravity pulls the bob back home." : "Pull the clock bob up and release!");
      }
    }

    const playBtn = ctx.btn("▶ Tip Domino!", () => {
      ctx.sfx.pop();
      if (mode === "domino") {
        if (fallen >= nDom || fallen === 0) fallen = 0.2;
        setPlaying(!playing);
      } else {
        if (Math.abs(theta) < 0.08 && Math.abs(omega) < 0.08) theta = 0.78;
        setPlaying(!playing);
      }
    }, { primary: true, pressed: false });

    const modeChips = ctx.chipGroup(
      [
        ["domino", "🁣 Dominoes"],
        ["pendulum", "🕰️ Pendulum"],
      ],
      mode,
      (v) => {
        setPlaying(false);
        mode = v;
        fallen = 0;
        theta = 0.78;
        omega = 0;
        render();
      },
    );

    const resetBtn = ctx.btn("↺ Reset", () => {
      setPlaying(false);
      fallen = 0;
      theta = 0.78;
      omega = 0;
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [modeChips]);
    ctrlRow(ctx, [playBtn, resetBtn]);
    render();
  }

  const initialChapters = [
    {
      id: "garden-growth-steps",
      tier: "3-6",
      icon: "🌿",
      title: "Growing Garden Rule",
      prompt: "Tap to take a growing step! Watch how bigger sprouts add even more next time.",
      speech: {
        en: "Tap to take a growing step! Bigger plants add a bigger piece each time.",
        fr: "Touche pour faire grandir la plante étape par étape !",
        zh: "点一点，让小苗一步步长高！越大的植物每次长得越多。",
        yue: "撳一下，等小苗一步步長高！越大棵嘅植物每次會長大更多。",
      },
      biggerIdea: {
        summary: "Imagine a tiny sprout that grows by a steady fraction of its own height every morning. When it is short, it adds just a pinch; once it is tall, each morning adds a great green leap!",
        formula: "y_{n+1} = y_n + r · y_n = (1 + r) · y_n   vs   y(t) = y₀ e^{rt}",
        note: "Real plants slow down when they run out of water or sun, so exponential growth is a clean starting model for short bursts.",
      },
      mount: mountGardenGrowthSteps,
    },
    {
      id: "leaky-bucket-balance",
      tier: "3-6",
      icon: "💧",
      title: "Leaky Bucket Balance",
      prompt: "Slide the tap and drain hole! Watch the water find its calm steady level.",
      speech: {
        en: "Slide the faucet and the drain hole! Watch the water find its steady balance.",
        fr: "Fais glisser le robinet et le trou ! Regarde l'eau trouver son équilibre.",
        zh: "拖动水龙头和出水口！看看水面怎样停在平衡高度。",
        yue: "拖動水龍頭同出水口！睇下水面點樣停喺平衡高度。",
      },
      biggerIdea: {
        summary: "Water pours in at the top while deeper water pushes faster out the bottom hole. Whenever pouring in equals leaking out, the water stops rising and rests in peaceful balance.",
        formula: "dh/dt = inflow − k · h   ⇒   equilibrium h* = inflow / k",
        note: "If inflow exceeds k · h_max, the tank overflows before reaching steady state.",
      },
      mount: mountLeakyBucketBalance,
    },
    {
      id: "river-leaf-arrows",
      tier: "3-6",
      icon: "🍃",
      title: "River Leaf Arrows",
      prompt: "Drag the leaf anywhere on the stream! Watch it surf along the water arrows.",
      speech: {
        en: "Drag the leaf onto the river arrows and tap Float! Each arrow shows which way the water steers.",
        fr: "Glisse la feuille sur les flèches de la rivière et regarde-la suivre le courant !",
        zh: "把小树叶拖到河面的箭头上，看看水流箭头怎样带它弯弯曲曲地飘走。",
        yue: "將小樹葉拖到河面嘅箭嘴上面，睇下水流箭嘴點樣帶佢彎彎曲曲咁飄走。",
      },
      biggerIdea: {
        summary: "Every spot in the river whispers which way to glide next. That map of tiny direction arrows is a slope field—drop a leaf anywhere and it traces its own smooth path!",
        formula: "dy/dx = f(x, y)",
        note: "Different starting spots draw different river trails without ever crossing on smooth streams.",
      },
      mount: mountRiverLeafArrows,
    },
    {
      id: "snowball-rolling",
      tier: "3-6",
      icon: "⛄",
      title: "Snowball Rolling Bigger",
      prompt: "Roll the snowball down the hill! See how a bigger ball catches a thicker coat of snow.",
      speech: {
        en: "Roll the snowball down the snowy hill! The bigger it gets, the faster it grabs fresh snow.",
        fr: "Fais rouler la boule de neige ! Plus elle est grosse, plus elle ramasse de neige.",
        zh: "把雪球滚下雪坡！雪球越大，每转一圈粘上的新雪就越多。",
        yue: "將雪球滾落雪坡！雪球越大，每轉一圈黐上去嘅新雪就越多。",
      },
      biggerIdea: {
        summary: "A tiny snowball has only a tiny skin to touch the snow. Once it grows round and wide, its big surface wraps up a huge new snowy blanket with every turn!",
        formula: "dV/dt ∝ Surface Area = 4π r²",
        note: "Growth proportional to current size or surface area creates accelerating curves.",
      },
      mount: mountSnowballRolling,
    },
    {
      id: "cocoa-warm-cool",
      tier: "3-6",
      icon: "☕",
      title: "Hot Cocoa & Ice Pop",
      prompt: "Drag the drink temperature and room air! Watch hot or icy treats meet the room.",
      speech: {
        en: "Drag the drink temperature and room air! Hot cocoa cools down while icy treats warm up.",
        fr: "Glisse la température de la boisson et de la pièce ! Tout rejoint la température ambiante.",
        zh: "拖动饮料温度和室温！热可可会慢慢变凉，冰沙会慢慢变暖，最后都和室温一样。",
        yue: "拖動飲品溫度同室溫！熱朱古力會慢慢變涼，沙冰會慢慢變暖，最後都同室溫一樣。",
      },
      biggerIdea: {
        summary: "Things always drift toward the temperature of the room around them. The bigger the difference, the faster the warmth travels until both match.",
        formula: "dT/dt = −k (T − T_room)",
        note: "Notice how cooling and warming obey the exact same rule with opposite signs.",
      },
      mount: mountCocoaWarmCool,
    },
    {
      id: "bouncing-spring-bob",
      tier: "3-6",
      icon: "⭐",
      title: "Bouncing Spring Bob",
      prompt: "Pull the star down on the spring and let go! Feel how friction hushes the bounces.",
      speech: {
        en: "Pull the star down on its spring and let go! Watch the bounces shrink softly to rest.",
        fr: "Tire l'étoile vers le bas et lâche-la ! Regarde les rebonds s'apaiser doucement.",
        zh: "把弹簧上的小星星往下拉再松手！看看它怎样上下弹跳，最后慢慢停稳。",
        yue: "將彈簧上面嘅小星星向下拉再放手！睇下佢點樣上下彈跳，最後慢慢停穩。",
      },
      biggerIdea: {
        summary: "The farther you stretch a spring, the harder it pulls back toward the center. Air and cushion friction borrow a bit of bounce each trip until the star rests quietly.",
        formula: "x'' + c x' + k x = 0",
        note: "Try Super Bouncy vs Soft Pillow to see damping change the wave!",
      },
      mount: mountBouncingSpringBob,
    },
    {
      id: "rabbit-fox-chase",
      tier: "3-6",
      icon: "🐇",
      title: "Rabbit & Fox Meadow",
      prompt: "Drag bunnies and foxes or tap Add Clover! Watch the meadow rise and fall in turns.",
      speech: {
        en: "Drag the rabbits and foxes and press Play! Watch how they rise and fall in turns.",
        fr: "Fais glisser les lapins et les renards et observe leur cycle dans la prairie !",
        zh: "拖动兔子和狐狸的数量再点击播放！看看它们在草地上怎样轮流变多又变少。",
        yue: "拖動兔仔同狐狸嘅數量再撳播放！睇下佢哋喺草地上面點樣輪流變多又變少。",
      },
      biggerIdea: {
        summary: "Lots of clover feeds happy bunnies. Lots of bunnies feed hungry foxes. When foxes get plentiful, bunnies hide away—and soon the meadow cycle starts fresh again!",
        formula: "dR/dt = aR − bRF,   dF/dt = dRF − gF",
        note: "Notice how the red fox wave always peaks a moment after the green bunny wave.",
      },
      mount: mountRabbitFoxChase,
    },
    {
      id: "domino-pendulum-lab",
      tier: "3-6",
      icon: "🕰️",
      title: "Domino Chain & Swing",
      prompt: "Tap dominoes to start a chain wave, or switch to Pendulum and pull the clock bob!",
      speech: {
        en: "Tap the dominoes to start a wave, or switch to the pendulum and pull the bob to swing!",
        fr: "Touche les dominos pour lancer la vague, ou balance le pendule de l'horloge !",
        zh: "点一下多米诺骨牌触发连锁倒下，或者切换到钟摆，拉起摆锤看看它怎样来回摆动！",
        yue: "撳一下骨牌觸發連鎖倒下，或者切換去鐘擺，拉起擺錘睇下佢點樣來回擺動！",
      },
      biggerIdea: {
        summary: "Each falling domino nudges its neighbor so a wave marches down the row. On the clock, gravity gently pulls the swinging bob back toward straight down over and over.",
        formula: "θ'' + (g/L) sin θ = 0   &   u_t + c u_x = 0",
        note: "Local pushes between neighbors create traveling waves and rhythmic swings.",
      },
      mount: mountDominoPendulumLab,
    },
  ];

  window.DiffEqUnit1Chapters = initialChapters;

  const units = [
    {
      id: "u1-river-sprouts",
      level: "3-6",
      course: "Early Change & Motion Play",
      title: "Unit 1 · River Arrows, Sprouts & Bounces",
      shortTitle: "Unit 1 · Garden Play",
      icon: "🌱",
      script: "units/u1-river-sprouts.js",
      chapters: initialChapters.map((c) => ({
        id: c.id,
        tier: c.tier,
        title: c.title,
        icon: c.icon,
        prompt: c.prompt,
        formula: c.biggerIdea.formula,
      })),
    },
    {
      id: "u2-rates-and-steps",
      level: "7-12",
      course: "Middle School Rates & Loops",
      title: "Unit 2 · Direction Fields, Steps & Cycles",
      shortTitle: "Unit 2 · Rates & Steps",
      icon: "🔭",
      script: "units/u2-rates-and-steps.js",
      chapters: [
        { id: "compound-doubling-time", tier: "7-12", title: "Doubling Time & Half-Life", icon: "🐇", prompt: "Drag rate r and scrub time t! See why doubling time stays locked like clockwork.", formula: "y(t) = y₀ e^{±rt}, T₂ = ln(2)/r" },
        { id: "cooling-cocoa", tier: "7-12", title: "Newton's Cooling Cocoa", icon: "☕", prompt: "Drag cocoa start temp and room air! Watch the warm gap halve step by step.", formula: "dT/dt = −k(T − T_env)" },
        { id: "direction-arrow-fields", tier: "7-12", title: "Direction Arrow Fields", icon: "⛵", prompt: "Drag your paper boat anywhere and tap Drop Fleet! Every arrow points the slope dy/dx.", formula: "dy/dx = f(x, y)" },
        { id: "euler-step-hops", tier: "7-12", title: "Euler Step-by-Step Hops", icon: "🐸", prompt: "Drag hop width Δx and start y₀! Watch frog tangent hops follow the smooth curve.", formula: "y_{n+1} = y_n + f(x_n, y_n) Δx" },
        { id: "logistic-carrying-cap", tier: "hs", title: "Logistic S-Curve & Capacity K", icon: "🐟", prompt: "Drag the capacity ceiling K and start P₀! Spot where the S-curve grows fastest.", formula: "dP/dt = rP(1 − P/K)" },
        { id: "damped-swing-fade", tier: "7-12", title: "Damped Swing Fade", icon: "🎢", prompt: "Pull the swing back and choose Breeze vs Mud! Watch its height shrink in an envelope.", formula: "θ(t) ≈ θ₀ e^{−bt} cos(ωt)" },
        { id: "predator-prey-loop", tier: "7-12", title: "Predator-Prey Meadow Loop", icon: "🦊", prompt: "Drag bunny birth rate and starting animals! See why fox peaks always lag behind bunnies.", formula: "R' = αR − βRF, F' = δRF − γF" },
        { id: "resonance-push-timing", tier: "7-12", title: "Resonance Push Timing", icon: "⚡", prompt: "Drag push frequency ω to match the swing's natural beat ω₀ and watch height soar!", formula: "x'' + 2ζω₀ x' + ω₀² x = F cos(ωt)" },
      ],
    },
    {
      id: "u3-ode-foundations",
      level: "hs",
      course: "High School Differential Equations",
      title: "Unit 3 · Separable, Integrating Factors & 2nd Order",
      shortTitle: "Unit 3 · HS ODEs",
      icon: "📐",
      script: "units/u3-ode-foundations.js",
      chapters: [
        { id: "euler-step-accuracy", tier: "hs", title: "Euler Step Size Δt", icon: "📈", prompt: "Shrink step Δt and drag y₀! Watch jagged tangent stairs hug the smooth curve.", formula: "y_{n+1} = y_n + f(t_n, y_n) Δt" },
        { id: "slope-field-explorer", tier: "ug", title: "Slope Field Explorer", icon: "🧭", prompt: "Drag the seed dot (t₀, y₀) anywhere! Watch your curve surf the slope arrows.", formula: "dy/dt = f(t, y), y(t₀) = y₀" },
        { id: "separable-family-curves", tier: "hs", title: "Separable Family Curves", icon: "🌊", prompt: "Drag constant C right on the chart! Separate dy/g(y) = f(x)dx to slide the curve family.", formula: "∫ dy/g(y) = ∫ f(x) dx + C" },
        { id: "integrating-factors", tier: "hs", title: "Integrating Factors μ(t)", icon: "🧩", prompt: "Drag damping p and forcing q₀! Watch μ(t)=e^{pt} collapse y'+py=q into one derivative.", formula: "(μ(t)y)' = μ(t)q(t), μ = e^{∫p dt}" },
        { id: "picard-uniqueness-funnel", tier: "hs", title: "Picard Uniqueness vs √y Funnel", icon: "🌪️", prompt: "Drag wait-time c along y=0! Smooth y'=y locks one path, while y'=2√|y| leaks infinitely many!", formula: "y'=2√|y|, y(0)=0 ⇒ y=(t−c)₊²" },
        { id: "damped-spring-oscillator", tier: "ug", title: "Damped Spring Oscillator", icon: "🪀", prompt: "Drag damping ζ and pull x₀! Feel underdamped bounce turn into smooth critical stop.", formula: "x'' + 2ζω x' + ω² x = 0" },
        { id: "forced-resonance-beats", tier: "hs", title: "Forced Resonance & Beats", icon: "🎵", prompt: "Drag driving ω toward ω₀! Watch slow pulsing beats tighten into linear resonant blowup.", formula: "x'' + ω₀² x = cos(ωt)" },
        { id: "sir-epidemic-curves", tier: "hs", title: "SIR Epidemic Curves", icon: "🩺", prompt: "Drag transmission β and recovery γ! Push R₀ = β/γ across 1.0 to flatten or ignite waves.", formula: "S'=−βSI, I'=βSI−γI, R'=γI" },
      ],
    },
    {
      id: "u4-systems-and-pdes",
      level: "ug",
      course: "Undergraduate ODEs & Classic PDEs",
      title: "Unit 4 · Linear Systems, Laplace, Heat & Waves",
      shortTitle: "Unit 4 · UG Systems & PDEs",
      icon: "🎓",
      script: "units/u4-systems-and-pdes.js",
      chapters: [
        { id: "linear-systems-trace-det", tier: "ug", title: "Linear Systems Trace–Det Zoo", icon: "🦋", prompt: "Drag (τ, Δ) across the trace–determinant parabola! Morph saddles, spirals, nodes & centers.", formula: "λ² − τλ + Δ = 0, τ=tr(A), Δ=det(A)" },
        { id: "matrix-exponential-flow", tier: "ug", title: "Matrix Exponential e^{At}", icon: "🔷", prompt: "Scrub time t and drag matrix entries! Watch a whole square deform smoothly under e^{At}.", formula: "x(t) = e^{At} x₀ = P e^{Dt} P⁻¹ x₀" },
        { id: "laplace-poles-dirac", tier: "ug", title: "Laplace Poles & Dirac Kicks", icon: "⚡", prompt: "Drag poles σ ± jω in the s-plane and tap Dirac Kick! See poles control decay & spin.", formula: "ℒ{δ(t−t₀)} = e^{−st₀}, poles Re(s)<0" },
        { id: "sturm-liouville-modes", tier: "ug", title: "Sturm-Liouville Eigenmodes", icon: "🎻", prompt: "Step mode n = 1..5 and switch boundary ends! Count nodes and compare eigenfrequencies.", formula: "−(p y')' + q y = λ w y" },
        { id: "heat-pde-diffusion", tier: "phd", title: "1D Heat Equation Diffusion", icon: "🔥", prompt: "Paint heat bumps along the metal rod! Watch sharp spikes melt into a smooth line.", formula: "∂u/∂t = α ∂²u/∂x²" },
        { id: "wave-dalembert-pde", tier: "ug", title: "1D Wave d'Alembert PDE", icon: "〰️", prompt: "Drag wave speed c and pluck the string! Watch left & right waves bounce at the ends.", formula: "u(x,t) = ½[f(x−ct)+f(x+ct)]" },
        { id: "laplace-harmonic-equilibrium", tier: "ug", title: "Laplace Harmonic Equilibrium", icon: "🧊", prompt: "Drag edge temperatures on the 2D plate! Watch ∇²u = 0 settle to the calm mean-value sheet.", formula: "∂²u/∂x² + ∂²u/∂y² = 0" },
        { id: "nonlinear-pendulum-separatrix", tier: "ug", title: "Nonlinear Pendulum Separatrix", icon: "🌀", prompt: "Drag (θ₀, ω₀) inside or outside the separatrix eye! Swing back-and-forth or spin over top.", formula: "θ'' + (g/L) sin θ = 0, E = ½ω² − cos θ" },
        { id: "van-der-pol-limit-cycle", tier: "ug", title: "Van der Pol Limit Cycle", icon: "🔋", prompt: "Drag start (x₀, y₀) inside or outside! Every orbit locks onto the self-sustained cycle.", formula: "x'' − μ(1 − x²)x' + x = 0" },
      ],
    },
    {
      id: "u5-ms-dynamics-numerics",
      level: "ms",
      course: "Graduate Dynamical Systems & Numerical ODEs",
      title: "Unit 5 · Bifurcations, Chaos, Greens & Stiff Solvers",
      shortTitle: "Unit 5 · MS Dynamics",
      icon: "⚙️",
      script: "units/u5-ms-dynamics-numerics.js",
      chapters: [
        { id: "predator-prey-phase", tier: "ms", title: "Lotka-Volterra Phase Orbit", icon: "🦊", prompt: "Drag starting Rabbits & Foxes! Watch both populations chase in a closed loop.", formula: "dR/dt = αR − βRF, dF/dt = δRF − γF" },
        { id: "rk4-vs-euler", tier: "ms", title: "RK4 vs Midpoint vs Euler", icon: "🏎️", prompt: "Push step size Δt larger! Watch Euler spin out while RK4 stays on track.", formula: "RK4 error O(Δt⁴) vs Euler O(Δt)" },
        { id: "bifurcations-hopf-pitchfork", tier: "ms", title: "Saddle-Node, Pitchfork & Hopf", icon: "🌿", prompt: "Drag control μ across 0! Watch fixed points collide, split, or bloom into a Hopf cycle.", formula: "x'=μ−x², x'=μx−x³, r'=μr−r³" },
        { id: "lorenz-butterfly-chaos", tier: "phd", title: "Lorenz Butterfly Chaos", icon: "🦋", prompt: "Set the tiny gap Δx₀ and hit Play! Watch twin paths hug together then split wings.", formula: "x'=σ(y−x), y'=x(ρ−z)−y, z'=xy−βz" },
        { id: "lyapunov-stability-functions", tier: "ms", title: "Lyapunov Energy Bowls V(x)", icon: "🥣", prompt: "Drag (x₀, y₀) onto the energy contours! Prove stability from dV/dt < 0 without solving.", formula: "V̇(x) = ∇V(x) · f(x) ≤ 0" },
        { id: "greens-functions-bvp", tier: "ms", title: "Green's Functions for BVPs", icon: "⛺", prompt: "Drag the poke point ξ along the string! See the tent G(x, ξ) build any smooth BVP solution.", formula: "u(x) = ∫₀¹ G(x, ξ) f(ξ) dξ" },
        { id: "perturbation-boundary-layers", tier: "ms", title: "Perturbation & Boundary Layers", icon: "📐", prompt: "Shrink ε toward 0.02! Watch a razor-thin boundary layer hug x = 0 via matched asymptotics.", formula: "ε y'' + y' + y = 0, y(0)=0, y(1)=1" },
        { id: "characteristics-burgers-shocks", tier: "ms", title: "Characteristics & Burgers Shocks", icon: "🌊", prompt: "Watch fast wave crests overtake slow troughs on (x, t) characteristics to form a shock!", formula: "u_t + u u_x = ν u_{xx}, s = ½(u_L+u_R)" },
        { id: "stiff-odes-backward-euler", tier: "ms", title: "Stiff ODEs & Backward Euler", icon: "🛡️", prompt: "Drag stiffness λ and step Δt! Forward Euler explodes while Implicit Backward Euler holds.", formula: "y_{n+1} = y_n + Δt f(t_{n+1}, y_{n+1})" },
        { id: "symplectic-verlet-energy", tier: "ms", title: "Symplectic Verlet Energy", icon: "🪐", prompt: "Run 400 steps! Euler blows energy up, RK4 leaks slowly, Verlet preserves orbital energy.", formula: "H(q, p) = ½p² + V(q) bounded O(Δt²)" },
      ],
    },
    {
      id: "u6-ms-phd-pdes-waves",
      level: "phd",
      course: "Advanced PDEs, Solitons & Spectral Methods",
      title: "Unit 6 · Floquet, KdV, Turing, Eikonal & DDEs",
      shortTitle: "Unit 6 · Advanced PDEs",
      icon: "🌀",
      script: "units/u6-ms-phd-pdes-waves.js",
      chapters: [
        { id: "floquet-mathieu-instability", tier: "ms", title: "Floquet & Mathieu Instability", icon: "🎢", prompt: "Drag (δ, ε) into the parametric resonance tongue! Pumping at 2ω₀ makes swings explode.", formula: "x'' + (δ + ε cos(2t))x = 0, |ρ| > 1" },
        { id: "center-manifold-normal-forms", tier: "ms", title: "Center Manifold & Normal Forms", icon: "🧲", prompt: "Drag (x₀, y₀) anywhere! Fast y snaps onto y ≈ −x² while x drifts slowly along the manifold.", formula: "x'=xy, y'=−y−x² ⇒ y = h(x) ≈ −x²" },
        { id: "solitons-kdv-waves", tier: "ms", title: "KdV Solitons & Collisions", icon: "🌊", prompt: "Drag tall soliton speed and hit Play! Watch solitons pass straight through unscathed.", formula: "u_t + 6uu_x + u_{xxx} = 0" },
        { id: "turing-reaction-diffusion", tier: "phd", title: "Reaction-Diffusion Turing Spots", icon: "🐆", prompt: "Tap the chemical dish to drop droplets! Watch activator–inhibitor PDEs grow leopard spots.", formula: "u_t = D_u∇²u − uv² + F(1−u)" },
        { id: "hamilton-jacobi-wavefronts", tier: "phd", title: "Hamilton-Jacobi Eikonal Fronts", icon: "🔦", prompt: "Drag the slow glass zone! Watch wavefronts bend around slow spots and form sharp kinks.", formula: "u_t + c(x,y)|∇u| = 0" },
        { id: "lax-friedrichs-godunov", tier: "ms", title: "Lax-Friedrichs vs Godunov", icon: "📊", prompt: "Compare Godunov upwind, Lax-Friedrichs smear, and unstable central schemes on a sharp step!", formula: "u_j^{n+1} = u_j^n − (Δt/Δx)(F_{j+½}−F_{j−½})" },
        { id: "spectral-chebyshev-pde", tier: "phd", title: "Spectral Chebyshev Accuracy", icon: "✨", prompt: "Step Chebyshev nodes N up! Watch spectral error drop exponentially faster than finite diff.", formula: "x_j = cos(jπ/N), err ~ O(e^{−cN})" },
        { id: "delay-differential-equations", tier: "phd", title: "Delay Differential Equations", icon: "⏳", prompt: "Drag memory delay τ past π/(2a)! Watch past echoes turn calm equilibria into oscillations.", formula: "y'(t) = −a y(t − τ)" },
      ],
    },
    {
      id: "u7-phd-stochastic-geometry",
      level: "phd",
      course: "Doctoral Stochastic, Variational & Chaos Theory",
      title: "Unit 7 · Fokker-Planck, Sobolev, Navier-Stokes & KAM",
      shortTitle: "Unit 7 · PhD Frontiers",
      icon: "🔬",
      script: "units/u7-phd-stochastic-geometry.js",
      chapters: [
        { id: "sde-fokker-planck", tier: "phd", title: "SDEs & Fokker-Planck Density", icon: "☁️", prompt: "Drag noise σ and trap pull θ! Watch 240 jittery paths match the smooth Fokker-Planck bell.", formula: "∂_t p = ∂_x(θx p) + ½σ² ∂_{xx}p" },
        { id: "weak-sobolev-lax-milgram", tier: "phd", title: "Weak Sobolev & Lax-Milgram", icon: "⛺", prompt: "Drag load spike and refine mesh N! Hat functions minimize Dirichlet energy in H₀¹.", formula: "a(u, v) = ∫(u'v' + αuv)dx = ⟨f, v⟩" },
        { id: "navier-stokes-vorticity", tier: "phd", title: "Navier-Stokes Vorticity & Re", icon: "🌀", prompt: "Drag Reynolds number Re and click to drop eddies! Viscous syrup blurs while high Re swirls.", formula: "ω_t + (u·∇)ω = (1/Re)∇²ω" },
        { id: "nonlinear-schrodinger-soliton", tier: "phd", title: "Nonlinear Schrödinger Dispersion", icon: "💫", prompt: "Compare spreading linear packets against focusing solitons where |ψ|² balances dispersion!", formula: "iψ_t + ½ψ_{xx} + g|ψ|²ψ = 0" },
        { id: "homogenization-multiscale", tier: "phd", title: "Multiscale Homogenization", icon: "🧱", prompt: "Shrink micro-period ε! Oscillating heat paths converge to the harmonic mean, not arithmetic.", formula: "a* = (∫₀¹ a(y)⁻¹ dy)⁻¹" },
        { id: "wasserstein-gradient-flows", tier: "phd", title: "Wasserstein Gradient Flows", icon: "🚚", prompt: "Scrub interpolation t! Compare L² teleport blending against smooth W₂ optimal transport.", formula: "∂_t ρ = ∇ · (ρ ∇(V + ln ρ))" },
        { id: "inverse-sturm-liouville", tier: "phd", title: "Inverse Sturm-Liouville", icon: "🥁", prompt: "Drag a hidden mass bump along the drum string! Watch eigenvalues λ₁..λ₄ betray its spot.", formula: "−y'' + q(x)y = λy ⇒ {λ_n} encodes q" },
        { id: "kam-tori-hamiltonian-chaos", tier: "phd", title: "KAM Tori & Hamiltonian Chaos", icon: "🪐", prompt: "Drag kick strength K across 0.97 and tap anywhere! Watch smooth tori shatter into chaos.", formula: "p' = p + K sin θ, θ' = θ + p' (mod 2π)" },
      ],
    },
    {
      id: "u8-extra-frontiers",
      level: "hs",
      isExtra: true,
      course: "Extra Material · Engineering & Science Case Studies",
      title: "Unit 8 · Bridges, Neurons, Rockets & Chaos Labs",
      shortTitle: "Unit 8 · Extra Labs",
      icon: "🌟",
      script: "units/u8-extra-frontiers.js",
      chapters: [
        { id: "extra-daisyworld-albedo", tier: "3-6", isExtra: true, title: "Daisyworld Climate Balance", icon: "🌼", prompt: "Drag sun brightness! White daisies cool and black daisies warm to keep Earth cozy.", formula: "dA_w/dt = A_w(β(T)(1−A) − γ)" },
        { id: "extra-bridge-flutter", tier: "7-12", isExtra: true, title: "Tacoma Bridge Wind Flutter", icon: "🌉", prompt: "Drag wind speed U past critical flutter! Negative damping twists the deck unless damped.", formula: "θ'' + (c − γU)θ' + ω₀² θ = 0" },
        { id: "extra-traffic-jam-shockwave", tier: "hs", isExtra: true, title: "Phantom Traffic Shockwave", icon: "🚗", prompt: "Tap Brake Tap on one car! Watch a tiny slow-down ripple backward into a jam wave.", formula: "v̇_i = a(V(Δx_i) − v_i)" },
        { id: "extra-rlc-chua-chaos", tier: "hs", isExtra: true, title: "Chua RLC Chaos Circuit", icon: "🔌", prompt: "Drag circuit conductance G! Watch voltage loops split into Chua's double-scroll chaos.", formula: "C₁v̇₁ = G(v₂−v₁) − f(v₁)" },
        { id: "extra-hodgkin-huxley-neuron", tier: "ug", isExtra: true, title: "Neuron Action Potential Spike", icon: "🧠", prompt: "Drag stimulus current I past threshold or tap Zap! Watch the excitable nerve fire a spike.", formula: "v̇ = v − v³/3 − w + I, ẇ = ε(v+a−bw)" },
        { id: "extra-orbital-rendezvous", tier: "ug", isExtra: true, title: "Rocket Clohessy-Wiltshire", icon: "🚀", prompt: "Fire Radial or Prograde thrusters! Discover why Coriolis forces curve orbital docking.", formula: "ẍ − 2nẏ − 3n²x = F_x, ÿ + 2nẋ = F_y" },
        { id: "extra-bz-spiral-clock", tier: "ms", isExtra: true, title: "Belousov-Zhabotinsky Spirals", icon: "🌀", prompt: "Tap the petri dish to break a chemical wave! Watch self-healing rotating spirals sweep out.", formula: "u_t = D_u∇²u + ε⁻¹(u(1−u) − fw)" },
        { id: "extra-kapitza-pendulum", tier: "ms", isExtra: true, title: "Challenge: Kapitza Pendulum", icon: "🙃", prompt: "Shake the pivot super fast! Balance the pendulum upside down at θ = 180°!", formula: "V_eff(θ) = −gL cos θ + ¼(aω)² sin²θ" },
        { id: "extra-black-scholes-heat", tier: "phd", isExtra: true, title: "Black-Scholes Heat Transform", icon: "📈", prompt: "Drag volatility σ and expiry T! See option prices diffuse just like the 1D heat equation.", formula: "V_t + ½σ²S²V_{SS} + rSV_S − rV = 0" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "differential_equations",
    title: "Differential Equations · Growing Garden",
    icon: "🌿",
    subtitle: "68 interactive labs across 8 units — from river leaf arrows to Fokker-Planck & chaos.",
    help: "Every chapter connects how something changes right now to the path it traces over time. Drag handles right on the stage, swap presets, and explore all 8 units from Ages 3–6 to PhD!",
    units,
    initialChapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
