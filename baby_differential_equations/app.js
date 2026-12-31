/* Differential Equations · Growing Garden — 12 interactive chapters from Ages 3–6 to PhD. */
(() => {
  const S = window.StemStudio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmt = (v, d = 2) => {
    if (!Number.isFinite(v)) return "0.00";
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  };

  function wrapCtx(ctx) {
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
    const clean = String(msg || "").trim();
    const text = clean.length <= 56 ? clean : clean.slice(0, 55).trimEnd() + "…";
    ctx.status(text, tone);
  }

  function moveHandle(g, x, y, color = null) {
    if (!g) return;
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", x.toFixed(2));
      c.setAttribute("cy", y.toFixed(2));
      if (color) {
        if (c.classList.contains("stem-handle-halo")) c.setAttribute("fill", color);
        if (c.classList.contains("stem-handle-core")) c.setAttribute("stroke", color);
      }
    }
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", x.toFixed(2));
      t.setAttribute("y", (Number(y) + 4).toFixed(2));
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

  function rk4Step(fn, t, state, dt) {
    const k1 = fn(t, state);
    const s2 = state.map((v, i) => v + 0.5 * dt * k1[i]);
    const k2 = fn(t + 0.5 * dt, s2);
    const s3 = state.map((v, i) => v + 0.5 * dt * k2[i]);
    const k3 = fn(t + 0.5 * dt, s3);
    const s4 = state.map((v, i) => v + dt * k3[i]);
    const k4 = fn(t + dt, s4);
    return state.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
  }

  // 1. 3-6: Growing Garden Rule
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

      // Garden sky & soil ground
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

      // Left history trail of mini sprouts (steps 0..8)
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

      // Right side-by-side comparison bars: Stepped Sprout vs Smooth Model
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

  // 2. 3-6: Leaky Bucket Balance
  function mountLeakyBucketBalance(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Water tank with draggable inflow faucet and drain hole handles", "0 0 640 400");
    ctx.stage.append(svg);

    let inflow = 1.8; // L/s in [0.4, 3.0]
    let drainK = 0.35; // 1/s in [0.20, 0.70]
    let h = 1.5; // water height in [0, 10]
    let t = 0;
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
      t += dt;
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

      // Left faucet slider track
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

      // Pipe from faucet into tub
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

      // Water tub (x: 224..416, y: 112..332 -> height 220px for h in 0..10)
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

      // Equilibrium dashed line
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

      // Outflow stream out the right bottom drain
      const outW = clamp(outflow * 4.5, 1.5, 16);
      ctx.shape(drawLayer, "path", {
        d: `M ${tubX + tubW} 314 L 462 314 Q 478 314 484 344`,
        fill: "none",
        stroke: "var(--de-amber)",
        "stroke-width": outW.toFixed(1),
        "stroke-linecap": "round",
        opacity: 0.78,
      });

      // Right drain slider track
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

      // Balance card top-right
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
      t = 0;
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [playBtn, stepBtn, resetBtn]);
    render();
  }

  // 3. 7-12: Doubling Time & Half-Life
  function mountCompoundDoublingTime(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Timeline showing constant doubling time and half-life markers", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "double"; // "double" | "half"
    let ratePct = 14; // % in [6, 30]
    let tCursor = 5.0; // time in [0, 14]

    const plot = { x0: 54, y0: 92, w: 548, h: 248 };
    const tMax = 14;

    const rToX = (r) => 176 + ((r - 6) / 24) * 340;
    const xToR = (px) => clamp(Math.round(6 + ((px - 176) / 340) * 24), 6, 30);
    const tToX = (t) => plot.x0 + (t / tMax) * plot.w;
    const xToT = (px) => clamp(Math.round(((px - plot.x0) / plot.w) * tMax * 5) / 5, 0, tMax);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hRate = ctx.handle(handleLayer, rToX(ratePct), 46, {
      color: "var(--de-amber)",
      r: 13,
      hitR: 26,
      label: "r%",
      pulse: true,
      attrs: { "aria-label": "Drag growth or decay rate percent" },
      onDrag: {
        onMove: (px) => {
          ratePct = xToR(px);
          ctx.sfx.tone(240 + ratePct * 12, 0.05);
          render();
        },
      },
    });

    const hTime = ctx.handle(handleLayer, tToX(tCursor), plot.y0 + plot.h, {
      color: "var(--de-blue)",
      r: 13,
      hitR: 26,
      label: "t",
      attrs: { "aria-label": "Scrub time t along timeline" },
      onDrag: {
        onMove: (px) => {
          tCursor = xToT(px);
          ctx.sfx.tone(220 + tCursor * 22, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const r = ratePct / 100;
      const t2 = Math.LN2 / r;
      const rule70 = 70 / ratePct;
      const isGrow = mode === "double";
      const yMax = isGrow ? 8.5 : 64;
      const y0 = isGrow ? 1 : 64;
      const valAt = (t) => (isGrow ? y0 * Math.exp(r * t) : y0 * Math.exp(-r * t));
      const valToY = (v) => plot.y0 + plot.h - (clamp(v, 0, yMax) / yMax) * (plot.h - 14);

      // Top rate slider card
      ctx.shape(drawLayer, "rect", {
        x: 54,
        y: 20,
        width: 548,
        height: 52,
        rx: 14,
        fill: "var(--de-panel)",
        stroke: "var(--de-panel-stroke)",
        "stroke-width": 1.3,
      });
      ctx.shape(drawLayer, "text", {
        x: 72,
        y: 51,
        "font-size": 13,
        "font-weight": 800,
        fill: "var(--de-amber)",
      }, `Rate r = ${ratePct}%`);
      ctx.shape(drawLayer, "line", {
        x1: 176,
        y1: 46,
        x2: 516,
        y2: 46,
        stroke: "var(--de-grid)",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });
      ctx.shape(drawLayer, "text", {
        x: 586,
        y: 51,
        "text-anchor": "end",
        "font-size": 12.5,
        "font-weight": 800,
        fill: "var(--de-mint)",
      }, isGrow ? `T₂ ≈ ${fmt(t2, 2)}` : `T½ ≈ ${fmt(t2, 2)}`);

      drawPlotAxes(ctx, drawLayer, plot, {
        xCols: 7,
        yRows: 4,
        xLabel: "Time t",
        yLabel: isGrow ? "Bunnies (× start)" : "Atoms remaining",
      });

      // Vertical doubling/halving gridlines
      for (let m = 1; m <= 4; m++) {
        const tm = m * t2;
        if (tm > tMax) break;
        const mx = tToX(tm);
        const mv = valAt(tm);
        if (isGrow && mv > yMax + 0.01) break;
        const my = valToY(mv);
        ctx.shape(drawLayer, "line", {
          x1: mx.toFixed(1),
          y1: plot.y0 + 10,
          x2: mx.toFixed(1),
          y2: plot.y0 + plot.h,
          stroke: "var(--de-mint)",
          "stroke-width": 1.8,
          "stroke-dasharray": "5 4",
        });
        ctx.shape(drawLayer, "circle", {
          cx: mx.toFixed(1),
          cy: my.toFixed(1),
          r: 5,
          fill: "var(--de-mint)",
        });
        ctx.shape(drawLayer, "text", {
          x: mx.toFixed(1),
          y: Math.max(plot.y0 + 24, my - 10).toFixed(1),
          "text-anchor": "middle",
          "font-size": 11.5,
          "font-weight": 800,
          fill: "var(--de-mint)",
        }, isGrow ? `${2 ** m}×` : `${Math.round(64 / 2 ** m)}`);
      }

      // Exponential curve clipped to plot box
      const pts = [];
      for (let i = 0; i <= 140; i++) {
        const ti = (i / 140) * tMax;
        pts.push([tToX(ti), valToY(valAt(ti))]);
      }
      const d = buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h);
      if (d) {
        ctx.shape(drawLayer, "path", {
          d,
          fill: "none",
          stroke: isGrow ? "var(--de-mint)" : "var(--de-coral)",
          "stroke-width": 3.5,
          "stroke-linecap": "round",
        });
      }

      // Current time marker
      const curX = tToX(tCursor);
      const curV = valAt(tCursor);
      const curY = clamp(valToY(curV), plot.y0 + 6, plot.y0 + plot.h);
      ctx.shape(drawLayer, "line", {
        x1: curX.toFixed(1),
        y1: plot.y0,
        x2: curX.toFixed(1),
        y2: plot.y0 + plot.h,
        stroke: "var(--de-blue)",
        "stroke-width": 2,
      });
      ctx.shape(drawLayer, "circle", {
        cx: curX.toFixed(1),
        cy: curY.toFixed(1),
        r: 7,
        fill: "var(--de-blue)",
        stroke: "var(--de-panel)",
        "stroke-width": 2,
      });
      const pillX = clamp(curX, plot.x0 + 68, plot.x0 + plot.w - 68);
      ctx.shape(drawLayer, "rect", {
        x: (pillX - 66).toFixed(1),
        y: plot.y0 + plot.h + 27,
        width: 132,
        height: 22,
        rx: 11,
        fill: "var(--de-panel)",
        stroke: "var(--de-blue)",
        "stroke-width": 1.3,
      });
      ctx.shape(drawLayer, "text", {
        x: pillX.toFixed(1),
        y: plot.y0 + plot.h + 42,
        "text-anchor": "middle",
        "font-size": 12,
        "font-weight": 800,
        fill: "var(--de-blue)",
      }, `t = ${fmt(tCursor, 1)} · ${isGrow ? "🐇" : "⚛️"} ${fmt(curV, 2)}`);

      moveHandle(hRate, rToX(ratePct), 46);
      moveHandle(hTime, curX, plot.y0 + plot.h);

      addReadout(ctx, [
        [isGrow ? "Exact Doubling T₂" : "Exact Half-Life T½", fmt(t2, 2), "var(--de-mint)"],
        ["Rule of 70 (70/r%)", fmt(rule70, 2), "var(--de-amber)"],
        ["Value at t", fmt(curV, 2), "var(--de-blue)"],
        [isGrow ? "Doublings (t/T₂)" : "Half-lives (t/T½)", fmt(tCursor / t2, 2)],
      ]);

      setStatus(
        ctx,
        `${isGrow ? "Doubles" : "Halves"} every ${fmt(t2, 2)} (70/${ratePct} ≈ ${fmt(rule70, 2)})`,
      );
    }

    const modeChips = ctx.chipGroup(
      [
        ["double", "🐇 Doubling (+r)"],
        ["half", "⚛️ Half-Life (−r)"],
      ],
      mode,
      (v) => {
        mode = v;
        render();
      },
    );

    const resetBtn = ctx.btn("↺ Reset", () => {
      ratePct = 14;
      tCursor = 5.0;
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [modeChips]);
    ctrlRow(ctx, [resetBtn]);
    render();
  }

  // 4. 7-12: Newton's Cooling Cocoa
  function mountCoolingCocoa(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Newton cooling curve from cocoa start temperature T0 toward room temperature", "0 0 640 400");
    ctx.stage.append(svg);

    let T0 = 88; // °C in [10, 98]
    let Tenv = 22; // °C in [5, 45]
    let k = 0.28; // /min

    const plot = { x0: 158, y0: 42, w: 438, h: 298 };
    const tMax = 12;
    const tempToY = (T) => plot.y0 + plot.h - (clamp(T, 0, 100) / 100) * plot.h;
    const yToTemp = (py) => clamp(Math.round(((plot.y0 + plot.h - py) / plot.h) * 100), 5, 98);
    const tToX = (t) => plot.x0 + (t / tMax) * plot.w;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hT0 = ctx.handle(handleLayer, plot.x0, tempToY(T0), {
      color: "var(--de-coral)",
      r: 13,
      hitR: 26,
      label: "T₀",
      pulse: true,
      attrs: { "aria-label": "Drag starting cocoa temperature T0" },
      onDrag: {
        onMove: (_, py) => {
          T0 = yToTemp(py);
          ctx.sfx.tone(200 + T0 * 3.5, 0.05);
          render();
        },
      },
    });

    const hEnv = ctx.handle(handleLayer, plot.x0 + plot.w, tempToY(Tenv), {
      color: "var(--de-blue)",
      r: 13,
      hitR: 26,
      label: "Air",
      attrs: { "aria-label": "Drag room ambient temperature" },
      onDrag: {
        onMove: (_, py) => {
          Tenv = clamp(yToTemp(py), 5, 45);
          ctx.sfx.tone(180 + Tenv * 4, 0.05);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const gap0 = T0 - Tenv;
      const tHalf = Math.LN2 / k;
      const tempAt = (t) => Tenv + gap0 * Math.exp(-k * t);

      // Left cozy mug thermometer panel
      ctx.shape(drawLayer, "rect", {
        x: 16,
        y: 42,
        width: 130,
        height: 298,
        rx: 16,
        fill: "var(--de-panel)",
        stroke: "var(--de-panel-stroke)",
        "stroke-width": 1.3,
      });
      ctx.shape(drawLayer, "text", {
        x: 81,
        y: 70,
        "text-anchor": "middle",
        "font-size": 13,
        "font-weight": 800,
        fill: "var(--de-ink)",
      }, "Cocoa Mug");
      ctx.shape(drawLayer, "text", {
        x: 81,
        y: 138,
        "text-anchor": "middle",
        "font-size": 46,
      }, "☕");
      // Steam lines scaled by hot gap
      if (gap0 > 12) {
        const op = clamp(gap0 / 70, 0.25, 0.95);
        for (const sx of [66, 81, 96]) {
          ctx.shape(drawLayer, "path", {
            d: `M ${sx} 96 Q ${sx - 5} 86 ${sx} 78`,
            fill: "none",
            stroke: "var(--de-coral)",
            "stroke-width": 2.4,
            "stroke-linecap": "round",
            opacity: op.toFixed(2),
          });
        }
      }
      ctx.shape(drawLayer, "text", {
        x: 81,
        y: 186,
        "text-anchor": "middle",
        "font-size": 13,
        "font-weight": 800,
        fill: "var(--de-coral)",
      }, `Start: ${T0}°C`);
      ctx.shape(drawLayer, "text", {
        x: 81,
        y: 214,
        "text-anchor": "middle",
        "font-size": 13,
        "font-weight": 800,
        fill: "var(--de-blue)",
      }, `Room: ${Tenv}°C`);
      ctx.shape(drawLayer, "text", {
        x: 81,
        y: 256,
        "text-anchor": "middle",
        "font-size": 11.5,
        "font-weight": 700,
        fill: "var(--de-muted)",
      }, "Gap halves every");
      ctx.shape(drawLayer, "text", {
        x: 81,
        y: 278,
        "text-anchor": "middle",
        "font-size": 14,
        "font-weight": 800,
        fill: "var(--de-mint)",
      }, `${fmt(tHalf, 2)} min`);

      drawPlotAxes(ctx, drawLayer, plot, {
        xCols: 6,
        yRows: 5,
        xLabel: "Minutes t",
        yLabel: "Temp (°C)",
      });

      // Ambient line
      const envY = tempToY(Tenv);
      ctx.shape(drawLayer, "line", {
        x1: plot.x0,
        y1: envY.toFixed(1),
        x2: plot.x0 + plot.w,
        y2: envY.toFixed(1),
        stroke: "var(--de-blue)",
        "stroke-width": 2.2,
        "stroke-dasharray": "7 5",
      });

      // Curve
      const pts = [];
      for (let i = 0; i <= 120; i++) {
        const ti = (i / 120) * tMax;
        pts.push([tToX(ti), tempToY(tempAt(ti))]);
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none",
        stroke: "var(--de-coral)",
        "stroke-width": 3.5,
        "stroke-linecap": "round",
      });

      // Halving dots at tHalf, 2 tHalf, 3 tHalf
      for (let m = 1; m <= 3; m++) {
        const tm = m * tHalf;
        if (tm > tMax) break;
        const tx = tToX(tm);
        const tv = tempAt(tm);
        const ty = tempToY(tv);
        ctx.shape(drawLayer, "line", {
          x1: tx.toFixed(1),
          y1: ty.toFixed(1),
          x2: tx.toFixed(1),
          y2: envY.toFixed(1),
          stroke: "var(--de-mint)",
          "stroke-width": 1.8,
          "stroke-dasharray": "3 3",
        });
        ctx.shape(drawLayer, "circle", {
          cx: tx.toFixed(1),
          cy: ty.toFixed(1),
          r: 5,
          fill: "var(--de-mint)",
        });
        ctx.shape(drawLayer, "text", {
          x: tx.toFixed(1),
          y: (ty + (gap0 >= 0 ? -10 : 18)).toFixed(1),
          "text-anchor": "middle",
          "font-size": 11.5,
          "font-weight": 800,
          fill: "var(--de-mint)",
        }, `${fmt(tv, 0)}°`);
      }

      moveHandle(hT0, plot.x0, tempToY(T0));
      moveHandle(hEnv, plot.x0 + plot.w, envY);

      addReadout(ctx, [
        ["Start T₀ / Room", `${T0}°C / ${Tenv}°C`],
        ["Initial Gap ΔT₀", `${gap0 >= 0 ? "+" : ""}${gap0}°C`, "var(--de-coral)"],
        ["Gap Half-Time", `${fmt(tHalf, 2)} min`, "var(--de-mint)"],
        ["After 6 min", `${fmt(tempAt(6), 1)}°C`],
      ]);

      setStatus(ctx, `Gap ${gap0}°C halves every ${fmt(tHalf, 2)} min toward ${Tenv}°C`);
    }

    const kChips = ctx.chipGroup(
      [
        ["0.18", "Insulated k=0.18"],
        ["0.28", "Breeze k=0.28"],
        ["0.50", "Fan k=0.50"],
      ],
      "0.28",
      (v) => {
        k = Number(v);
        render();
      },
    );

    const resetBtn = ctx.btn("↺ Reset", () => {
      T0 = 88;
      Tenv = 22;
      k = 0.28;
      kChips.setValue("0.28");
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [kChips]);
    ctrlRow(ctx, [resetBtn]);
    render();
  }

  // 5. HS: Euler Step Size Δt
  function mountEulerStepAccuracy(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Comparison of jagged Euler tangent steps against exact exponential curve", "0 0 640 400");
    ctx.stage.append(svg);

    let dt = 0.5;
    let k = 0.6;
    let y0 = 1.0;

    const plot = { x0: 66, y0: 32, w: 536, h: 312 };
    const tMax = 3.0;
    const tToX = (t) => plot.x0 + (t / tMax) * plot.w;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const getYMax = () => Math.max(3.0, Math.ceil(y0 * Math.exp(Math.max(0.4, k) * tMax) * 1.12));

    const hY0 = ctx.handle(handleLayer, plot.x0, plot.y0 + plot.h * 0.7, {
      color: "var(--de-mint)",
      r: 13,
      hitR: 26,
      label: "y₀",
      pulse: true,
      attrs: { "aria-label": "Drag initial value y0" },
      onDrag: {
        onMove: (_, py) => {
          const yMax = getYMax();
          const raw = ((plot.y0 + plot.h - py) / (plot.h - 14)) * yMax;
          y0 = clamp(Math.round(raw * 10) / 10, 0.4, 2.2);
          ctx.sfx.tone(240 + y0 * 80, 0.05);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const yMax = getYMax();
      const yToPy = (y) => plot.y0 + plot.h - (clamp(y, 0, yMax) / yMax) * (plot.h - 14);

      drawPlotAxes(ctx, drawLayer, plot, {
        xCols: 6,
        yRows: 5,
        xLabel: "t ∈ [0, 3]",
        yLabel: "y(t)",
      });

      // Exact curve
      const exactPts = [];
      for (let i = 0; i <= 120; i++) {
        const ti = (i / 120) * tMax;
        exactPts.push([tToX(ti), yToPy(y0 * Math.exp(k * ti))]);
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(exactPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none",
        stroke: "var(--de-mint)",
        "stroke-width": 3.5,
      });

      // Euler steps
      const nSteps = Math.round(tMax / dt);
      const eulerPts = [[tToX(0), yToPy(y0)]];
      let yn = y0;
      for (let n = 1; n <= nSteps; n++) {
        yn = yn + k * yn * dt;
        eulerPts.push([tToX(n * dt), yToPy(yn)]);
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(eulerPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none",
        stroke: "var(--de-coral)",
        "stroke-width": 3,
        "stroke-dasharray": "6 3",
      });
      for (const [ex, ey] of eulerPts) {
        ctx.shape(drawLayer, "circle", {
          cx: ex.toFixed(1),
          cy: ey.toFixed(1),
          r: dt >= 0.5 ? 5 : 3.5,
          fill: "var(--de-coral)",
          stroke: "var(--de-panel)",
          "stroke-width": 1.5,
        });
      }

      const exactEnd = y0 * Math.exp(k * tMax);
      const err = Math.abs(exactEnd - yn);

      // Legend badge inside top-left
      ctx.shape(drawLayer, "rect", {
        x: plot.x0 + 14,
        y: plot.y0 + 28,
        width: 196,
        height: 54,
        rx: 10,
        fill: "var(--de-panel-alt)",
        stroke: "var(--de-panel-stroke)",
        "stroke-width": 1.2,
      });
      ctx.shape(drawLayer, "text", {
        x: plot.x0 + 26,
        y: plot.y0 + 49,
        "font-size": 12.5,
        "font-weight": 800,
        fill: "var(--de-mint)",
      }, `━ Exact: y₀e^(kt) = ${fmt(exactEnd, 2)}`);
      ctx.shape(drawLayer, "text", {
        x: plot.x0 + 26,
        y: plot.y0 + 70,
        "font-size": 12.5,
        "font-weight": 800,
        fill: "var(--de-coral)",
      }, `╍ Euler (Δt=${dt}): ${fmt(yn, 2)}`);

      moveHandle(hY0, plot.x0, yToPy(y0));

      addReadout(ctx, [
        ["Step Size Δt", `${dt} (${nSteps} steps)`],
        ["Euler y(3)", fmt(yn, 3), "var(--de-coral)"],
        ["Exact y(3)", fmt(exactEnd, 3), "var(--de-mint)"],
        ["Error |Δy|", fmt(err, 3), err < 0.3 ? "var(--de-mint)" : "var(--de-amber)"],
      ]);

      setStatus(
        ctx,
        `Δt = ${dt} · Error at t=3 is ${fmt(err, 3)}`,
        err < 0.25 ? "good" : "",
      );
    }

    const dtChips = ctx.chipGroup(
      [
        ["1", "Δt = 1.0"],
        ["0.5", "Δt = 0.5"],
        ["0.25", "Δt = 0.25"],
        ["0.1", "Δt = 0.1"],
      ],
      "0.5",
      (v) => {
        dt = Number(v);
        render();
      },
    );

    const kChips = ctx.chipGroup(
      [
        ["0.5", "k = +0.5"],
        ["0.6", "k = +0.6"],
        ["-0.6", "k = −0.6"],
      ],
      "0.6",
      (v) => {
        k = Number(v);
        render();
      },
    );

    const resetBtn = ctx.btn("↺ Reset", () => {
      dt = 0.5;
      k = 0.6;
      y0 = 1.0;
      dtChips.setValue("0.5");
      kChips.setValue("0.6");
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [dtChips]);
    ctrlRow(ctx, [kChips, resetBtn]);
    render();
  }

  // 6. HS: Logistic S-Curve & Capacity K
  function mountLogisticCarryingCap(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Logistic S-curve with draggable carrying capacity K and start population P0", "0 0 640 400");
    ctx.stage.append(svg);

    let K = 100; // capacity in [40, 125]
    let P0 = 8; // initial in [4, 130]
    let r = 0.7;

    const plot = { x0: 66, y0: 32, w: 516, h: 312 };
    const tMax = 10;
    const pMax = 140;
    const pToY = (p) => plot.y0 + plot.h - (clamp(p, 0, pMax) / pMax) * (plot.h - 14);
    const yToP = (py) => clamp(Math.round(((plot.y0 + plot.h - py) / (plot.h - 14)) * pMax), 4, 132);
    const tToX = (t) => plot.x0 + (t / tMax) * plot.w;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hP0 = ctx.handle(handleLayer, plot.x0, pToY(P0), {
      color: "var(--de-mint)",
      r: 13,
      hitR: 26,
      label: "P₀",
      pulse: true,
      attrs: { "aria-label": "Drag initial population P0" },
      onDrag: {
        onMove: (_, py) => {
          P0 = yToP(py);
          ctx.sfx.tone(240 + P0 * 2, 0.05);
          render();
        },
      },
    });

    const hK = ctx.handle(handleLayer, plot.x0 + plot.w, pToY(K), {
      color: "var(--de-amber)",
      r: 13,
      hitR: 26,
      label: "K",
      attrs: { "aria-label": "Drag carrying capacity K" },
      onDrag: {
        onMove: (_, py) => {
          K = clamp(yToP(py), 40, 125);
          ctx.sfx.tone(200 + K * 2, 0.05);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const popAt = (t) => K / (1 + ((K - P0) / P0) * Math.exp(-r * t));

      drawPlotAxes(ctx, drawLayer, plot, {
        xCols: 5,
        yRows: 5,
        xLabel: "Years t",
        yLabel: "🐟 Fish P(t)",
      });

      const yK = pToY(K);
      const yHalf = pToY(K / 2);

      // Carrying capacity ceiling K
      ctx.shape(drawLayer, "line", {
        x1: plot.x0,
        y1: yK.toFixed(1),
        x2: plot.x0 + plot.w,
        y2: yK.toFixed(1),
        stroke: "var(--de-amber)",
        "stroke-width": 2.4,
        "stroke-dasharray": "8 5",
      });
      ctx.shape(drawLayer, "text", {
        x: plot.x0 + plot.w - 10,
        y: (yK - 8).toFixed(1),
        "text-anchor": "end",
        "font-size": 12.5,
        "font-weight": 800,
        fill: "var(--de-amber)",
      }, `Ceiling K = ${K}`);

      // Half-capacity line K/2
      ctx.shape(drawLayer, "line", {
        x1: plot.x0,
        y1: yHalf.toFixed(1),
        x2: plot.x0 + plot.w,
        y2: yHalf.toFixed(1),
        stroke: "var(--de-violet)",
        "stroke-width": 1.6,
        "stroke-dasharray": "4 4",
      });
      ctx.shape(drawLayer, "text", {
        x: plot.x0 + 12,
        y: (yHalf - 6).toFixed(1),
        "font-size": 11.5,
        "font-weight": 800,
        fill: "var(--de-violet)",
      }, `K/2 = ${fmt(K / 2, 0)} (fastest growth!)`);

      // S-curve
      const pts = [];
      for (let i = 0; i <= 140; i++) {
        const ti = (i / 140) * tMax;
        pts.push([tToX(ti), pToY(popAt(ti))]);
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none",
        stroke: "var(--de-mint)",
        "stroke-width": 3.8,
        "stroke-linecap": "round",
      });

      // Inflection point when P0 < K/2
      let tInflect = null;
      if (P0 < K / 2) {
        tInflect = Math.log((K - P0) / P0) / r;
        if (tInflect >= 0 && tInflect <= tMax) {
          const ix = tToX(tInflect);
          const iy = yHalf;
          ctx.shape(drawLayer, "circle", {
            cx: ix.toFixed(1),
            cy: iy.toFixed(1),
            r: 7,
            fill: "var(--de-violet)",
            stroke: "var(--de-panel)",
            "stroke-width": 2,
          });
          ctx.shape(drawLayer, "text", {
            x: clamp(ix + 10, plot.x0 + 10, plot.x0 + plot.w - 95).toFixed(1),
            y: (iy + 18).toFixed(1),
            "font-size": 12,
            "font-weight": 800,
            fill: "var(--de-violet)",
          }, `Peak @ t=${fmt(tInflect, 1)}`);
        }
      }

      moveHandle(hP0, plot.x0, pToY(P0));
      moveHandle(hK, plot.x0 + plot.w, yK);

      const peakSpeed = (r * K) / 4;
      addReadout(ctx, [
        ["Capacity K / Start P₀", `${K} / ${P0}`],
        ["Max Speed (at K/2)", `${fmt(peakSpeed, 1)} /yr`, "var(--de-violet)"],
        ["Inflection Time", tInflect !== null ? `t = ${fmt(tInflect, 2)}` : P0 > K ? "Overshoot ⬇" : "Past K/2"],
        ["End P(10)", fmt(popAt(10), 1), "var(--de-mint)"],
      ]);

      setStatus(
        ctx,
        P0 > K
          ? `Overshoot P₀=${P0} > K=${K}: pond shrinks back to K`
          : `Peak speed ${fmt(peakSpeed, 1)}/yr hits right at K/2 = ${fmt(K / 2, 0)}`,
      );
    }

    const rChips = ctx.chipGroup(
      [
        ["0.4", "r = 0.4"],
        ["0.7", "r = 0.7"],
        ["1.1", "r = 1.1"],
      ],
      "0.7",
      (v) => {
        r = Number(v);
        render();
      },
    );

    const resetBtn = ctx.btn("↺ Reset", () => {
      K = 100;
      P0 = 8;
      r = 0.7;
      rChips.setValue("0.7");
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [rChips, resetBtn]);
    render();
  }

  // 7. UG (dragChapter): Slope Field Explorer
  function mountSlopeFieldExplorer(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Direction slope field with draggable initial dot (t0, y0) and live curve", "0 0 640 400");
    ctx.stage.append(svg);

    const FIELDS = {
      y: { label: "dy/dt = y", fn: (t, y) => y },
      negY: { label: "dy/dt = −y", fn: (t, y) => -y },
      tMinusY: { label: "dy/dt = t − y", fn: (t, y) => t - y },
      logistic: { label: "dy/dt = y(1−y)", fn: (t, y) => y * (1 - y) },
    };

    let fieldKey = "tMinusY";
    let t0 = 0.0;
    let y0 = 1.0;

    const plot = { x0: 60, y0: 28, w: 520, h: 332 };
    const tMin = -3;
    const tMax = 3;
    const yMin = -3;
    const yMax = 3;

    const tToX = (t) => plot.x0 + ((t - tMin) / (tMax - tMin)) * plot.w;
    const yToPy = (y) => plot.y0 + plot.h - ((y - yMin) / (yMax - yMin)) * plot.h;
    const xToT = (px) => clamp(Math.round((tMin + ((px - plot.x0) / plot.w) * (tMax - tMin)) * 10) / 10, tMin + 0.1, tMax - 0.1);
    const pyToY = (py) => clamp(Math.round((yMin + ((plot.y0 + plot.h - py) / plot.h) * (yMax - yMin)) * 10) / 10, yMin + 0.1, yMax - 0.1);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hSeed = ctx.handle(handleLayer, tToX(t0), yToPy(y0), {
      color: "var(--de-amber)",
      r: 13,
      hitR: 26,
      label: "P₀",
      pulse: true,
      attrs: { "aria-label": "Drag initial point (t0, y0) across the slope field" },
      onDrag: {
        onMove: (px, py) => {
          t0 = xToT(px);
          y0 = pyToY(py);
          ctx.sfx.tone(240 + (y0 + 3) * 38, 0.04);
          render();
        },
      },
    });

    function integrateCurve(fn, dir) {
      const dt = 0.03 * dir;
      const pts = [[t0, y0]];
      let t = t0;
      let y = y0;
      for (let i = 0; i < 240; i++) {
        if ((dir > 0 && t >= tMax) || (dir < 0 && t <= tMin)) break;
        if (!Number.isFinite(y) || Math.abs(y) > 12) break;
        const next = rk4Step((tt, s) => [fn(tt, s[0])], t, [y], dt)[0];
        t += dt;
        y = next;
        pts.push([t, y]);
      }
      return pts;
    }

    function render() {
      drawLayer.replaceChildren();
      const field = FIELDS[fieldKey];

      drawPlotAxes(ctx, drawLayer, plot, {
        xCols: 6,
        yRows: 6,
        xLabel: "t",
        yLabel: "y",
      });

      // Zero axes inside plot
      ctx.shape(drawLayer, "line", {
        x1: plot.x0,
        y1: yToPy(0).toFixed(1),
        x2: plot.x0 + plot.w,
        y2: yToPy(0).toFixed(1),
        stroke: "var(--de-axis)",
        "stroke-width": 1.6,
      });
      ctx.shape(drawLayer, "line", {
        x1: tToX(0).toFixed(1),
        y1: plot.y0,
        x2: tToX(0).toFixed(1),
        y2: plot.y0 + plot.h,
        stroke: "var(--de-axis)",
        "stroke-width": 1.6,
      });

      // Direction ticks (13 x 9)
      for (let ix = 0; ix <= 12; ix++) {
        const ti = tMin + (ix / 12) * (tMax - tMin);
        const cx = tToX(ti);
        for (let iy = 0; iy <= 8; iy++) {
          const yi = yMin + (iy / 8) * (yMax - yMin);
          const cy = yToPy(yi);
          const slope = field.fn(ti, yi);
          const angle = Math.atan(slope);
          const len = 10;
          // Note SVG y points downward while math y points upward
          const dx = Math.cos(angle) * len;
          const dy = -Math.sin(angle) * len;
          ctx.shape(drawLayer, "line", {
            x1: (cx - dx).toFixed(1),
            y1: (cy - dy).toFixed(1),
            x2: (cx + dx).toFixed(1),
            y2: (cy + dy).toFixed(1),
            stroke: slope > 0.05 ? "var(--de-mint)" : slope < -0.05 ? "var(--de-blue)" : "var(--de-slope-tick)",
            "stroke-width": 1.8,
            "stroke-linecap": "round",
            opacity: 0.72,
          });
        }
      }

      // Solution curve forward and backward
      const backPts = integrateCurve(field.fn, -1).reverse();
      const fwdPts = integrateCurve(field.fn, 1).slice(1);
      const allPx = [...backPts, ...fwdPts].map(([t, y]) => [tToX(t), yToPy(y)]);
      const d = buildClippedPath(allPx, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h, 90);
      if (d) {
        ctx.shape(drawLayer, "path", {
          d,
          fill: "none",
          stroke: "var(--de-amber)",
          "stroke-width": 3.8,
          "stroke-linecap": "round",
        });
      }

      const slopeHere = field.fn(t0, y0);
      moveHandle(hSeed, tToX(t0), yToPy(y0));

      addReadout(ctx, [
        ["ODE Field", field.label],
        ["Seed (t₀, y₀)", `(${fmt(t0, 1)}, ${fmt(y0, 1)})`, "var(--de-amber)"],
        ["Slope at Seed", fmt(slopeHere, 2), slopeHere >= 0 ? "var(--de-mint)" : "var(--de-blue)"],
      ]);

      setStatus(ctx, `${field.label} · At (${fmt(t0, 1)}, ${fmt(y0, 1)}), slope = ${fmt(slopeHere, 2)}`);
    }

    const fieldChips = ctx.chipGroup(
      [
        ["y", "y' = y"],
        ["negY", "y' = −y"],
        ["tMinusY", "y' = t − y"],
        ["logistic", "y' = y(1−y)"],
      ],
      fieldKey,
      (v) => {
        fieldKey = v;
        render();
      },
    );

    const resetBtn = ctx.btn("↺ Reset", () => {
      t0 = 0.0;
      y0 = 1.0;
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [fieldChips]);
    ctrlRow(ctx, [resetBtn]);
    render();
  }

  // 8. UG: Damped Spring Oscillator
  function mountDampedSpringOscillator(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Mass-spring animation and damped displacement curve across under, critical, and overdamped regimes", "0 0 640 400");
    ctx.stage.append(svg);

    let zeta = 0.25; // damping ratio in [0.05, 1.9]
    let x0 = 0.7; // initial displacement in [-1.0, 1.0]
    let tNow = 0;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;
    const omega = 2.6;
    const tMax = 6.5;

    const plot = { x0: 196, y0: 40, w: 410, h: 256 };
    const springTrackY = (x) => 170 - x * 92; // x in [-1, 1] -> [262, 78]
    const zetaToX = (z) => 228 + ((z - 0.05) / 1.85) * 356;
    const xToZeta = (px) => {
      const raw = clamp(0.05 + ((px - 228) / 356) * 1.85, 0.05, 1.9);
      if (Math.abs(raw - 1.0) < 0.05) return 1.0;
      return Math.round(raw * 20) / 20;
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hPull = ctx.handle(handleLayer, 102, springTrackY(x0), {
      color: "var(--de-mint)",
      r: 13,
      hitR: 26,
      label: "x₀",
      pulse: true,
      attrs: { "aria-label": "Drag initial spring displacement x0" },
      onDrag: {
        onMove: (_, py) => {
          x0 = clamp(Math.round(((170 - py) / 92) * 10) / 10, -1.0, 1.0);
          if (Math.abs(x0) < 0.2) x0 = x0 >= 0 ? 0.2 : -0.2;
          tNow = 0;
          ctx.sfx.tone(220 + Math.abs(x0) * 140, 0.05);
          render();
        },
      },
    });

    const hZeta = ctx.handle(handleLayer, zetaToX(zeta), 344, {
      color: "var(--de-amber)",
      r: 13,
      hitR: 26,
      label: "ζ",
      attrs: { "aria-label": "Drag damping ratio zeta" },
      onDrag: {
        onMove: (px) => {
          zeta = xToZeta(px);
          ctx.sfx.tone(200 + zeta * 120, 0.05);
          render();
        },
      },
    });

    function evalSpring(t) {
      if (Math.abs(zeta - 1) < 0.015) {
        return x0 * (1 + omega * t) * Math.exp(-omega * t);
      }
      if (zeta < 1) {
        const wd = omega * Math.sqrt(1 - zeta * zeta);
        return x0 * Math.exp(-zeta * omega * t) * (Math.cos(wd * t) + ((zeta * omega) / wd) * Math.sin(wd * t));
      }
      const sq = Math.sqrt(zeta * zeta - 1);
      const s1 = -omega * (zeta - sq);
      const s2 = -omega * (zeta + sq);
      return x0 * (s2 * Math.exp(s1 * t) - s1 * Math.exp(s2 * t)) / (s2 - s1);
    }

    function regimeInfo() {
      if (Math.abs(zeta - 1) < 0.015) return { name: "Critical (ζ = 1)", color: "var(--de-mint)" };
      if (zeta < 1) return { name: "Underdamped (ζ < 1)", color: "var(--de-blue)" };
      return { name: "Overdamped (ζ > 1)", color: "var(--de-coral)" };
    }

    function tick(ts) {
      if (!playing) {
        rafId = 0;
        return;
      }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      tNow += dt * 1.4;
      if (tNow >= tMax) {
        tNow = tMax;
        playing = false;
        playBtn.textContent = "▶ Animate";
        playBtn.setAttribute("aria-pressed", "false");
        render();
        rafId = 0;
        return;
      }
      render();
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Animate";
      playBtn.setAttribute("aria-pressed", String(playing));
      if (playing && !rafId) {
        if (tNow >= tMax) tNow = 0;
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
      const reg = regimeInfo();
      const xAtT = evalSpring(tNow);
      const massY = springTrackY(playing ? xAtT : x0);

      // Left spring enclosure
      ctx.shape(drawLayer, "rect", {
        x: 24,
        y: 40,
        width: 152,
        height: 256,
        rx: 16,
        fill: "var(--de-panel)",
        stroke: "var(--de-panel-stroke)",
        "stroke-width": 1.3,
      });
      ctx.shape(drawLayer, "line", {
        x1: 58,
        y1: 58,
        x2: 146,
        y2: 58,
        stroke: "var(--de-axis)",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });
      // Equilibrium line in spring box
      ctx.shape(drawLayer, "line", {
        x1: 42,
        y1: 170,
        x2: 162,
        y2: 170,
        stroke: "var(--de-grid)",
        "stroke-width": 1.5,
        "stroke-dasharray": "4 4",
      });
      // Zigzag spring coils from y=58 to massY-20
      const coils = 8;
      const topCoil = 62;
      const botCoil = Math.max(78, massY - 18);
      let springPath = `M 102 58 L 102 ${topCoil}`;
      for (let i = 0; i < coils; i++) {
        const yA = topCoil + ((i + 0.25) / coils) * (botCoil - topCoil);
        const yB = topCoil + ((i + 0.75) / coils) * (botCoil - topCoil);
        springPath += ` L ${i % 2 === 0 ? 118 : 86} ${yA.toFixed(1)} L ${i % 2 === 0 ? 86 : 118} ${yB.toFixed(1)}`;
      }
      springPath += ` L 102 ${botCoil.toFixed(1)}`;
      ctx.shape(drawLayer, "path", {
        d: springPath,
        fill: "none",
        stroke: "var(--de-axis)",
        "stroke-width": 2.6,
        "stroke-linejoin": "round",
      });
      ctx.shape(drawLayer, "rect", {
        x: 78,
        y: (massY - 18).toFixed(1),
        width: 48,
        height: 36,
        rx: 10,
        fill: reg.color,
        opacity: 0.85,
      });

      // Right plot
      drawPlotAxes(ctx, drawLayer, plot, {
        xCols: 6,
        yRows: 4,
        xLabel: "Time t (s)",
        yLabel: "x(t)",
      });
      const yMid = plot.y0 + plot.h / 2;
      const xToPy = (x) => yMid - x * (plot.h * 0.42);
      const tToPx = (t) => plot.x0 + (t / tMax) * plot.w;

      ctx.shape(drawLayer, "line", {
        x1: plot.x0,
        y1: yMid,
        x2: plot.x0 + plot.w,
        y2: yMid,
        stroke: "var(--de-axis)",
        "stroke-width": 1.5,
      });

      // Envelope for underdamped
      if (zeta < 0.985) {
        const envTop = [];
        const envBot = [];
        for (let i = 0; i <= 90; i++) {
          const ti = (i / 90) * tMax;
          const env = Math.abs(x0) * Math.exp(-zeta * omega * ti) / Math.sqrt(1 - zeta * zeta);
          envTop.push([tToPx(ti), xToPy(env)]);
          envBot.push([tToPx(ti), xToPy(-env)]);
        }
        for (const arr of [envTop, envBot]) {
          const ed = buildClippedPath(arr, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h);
          if (ed) {
            ctx.shape(drawLayer, "path", {
              d: ed,
              fill: "none",
              stroke: "var(--de-muted)",
              "stroke-width": 1.3,
              "stroke-dasharray": "4 4",
              opacity: 0.6,
            });
          }
        }
      }

      const curvePts = [];
      for (let i = 0; i <= 150; i++) {
        const ti = (i / 150) * tMax;
        curvePts.push([tToPx(ti), xToPy(evalSpring(ti))]);
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(curvePts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none",
        stroke: reg.color,
        "stroke-width": 3.5,
        "stroke-linecap": "round",
      });

      if (tNow > 0) {
        const pxNow = tToPx(tNow);
        const pyNow = xToPy(xAtT);
        ctx.shape(drawLayer, "circle", {
          cx: pxNow.toFixed(1),
          cy: pyNow.toFixed(1),
          r: 6.5,
          fill: "var(--de-amber)",
          stroke: "var(--de-panel)",
          "stroke-width": 2,
        });
      }

      // Bottom damping track
      ctx.shape(drawLayer, "rect", {
        x: 24,
        y: 316,
        width: 582,
        height: 56,
        rx: 14,
        fill: "var(--de-panel)",
        stroke: "var(--de-panel-stroke)",
        "stroke-width": 1.3,
      });
      ctx.shape(drawLayer, "text", {
        x: 42,
        y: 349,
        "font-size": 13,
        "font-weight": 800,
        fill: "var(--de-amber)",
      }, `Damping ζ = ${fmt(zeta, 2)}`);
      ctx.shape(drawLayer, "line", {
        x1: 228,
        y1: 344,
        x2: 584,
        y2: 344,
        stroke: "var(--de-grid)",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });
      // Critical marker tick at zeta = 1
      ctx.shape(drawLayer, "line", {
        x1: zetaToX(1.0).toFixed(1),
        y1: 332,
        x2: zetaToX(1.0).toFixed(1),
        y2: 356,
        stroke: "var(--de-mint)",
        "stroke-width": 2.4,
      });

      moveHandle(hPull, 102, springTrackY(x0));
      moveHandle(hZeta, zetaToX(zeta), 344);

      addReadout(ctx, [
        ["Regime", reg.name, reg.color],
        ["Damping ζ / Pull x₀", `${fmt(zeta, 2)} / ${fmt(x0, 1)}`],
        ["Live x(t)", fmt(xAtT, 3), reg.color],
      ]);

      setStatus(
        ctx,
        `${reg.name} · Pull x₀ = ${fmt(x0, 1)}`,
        Math.abs(zeta - 1) < 0.02 ? "good" : "",
      );
    }

    const playBtn = ctx.btn("▶ Animate", () => {
      ctx.sfx.pop();
      setPlaying(!playing);
    }, { primary: true, pressed: false });

    const regimeChips = ctx.chipGroup(
      [
        ["0.25", "Bounce ζ=0.25"],
        ["1", "Critical ζ=1.0"],
        ["1.6", "Ooze ζ=1.6"],
      ],
      "0.25",
      (v) => {
        zeta = Number(v);
        tNow = 0;
        render();
      },
    );

    const resetBtn = ctx.btn("↺ Reset", () => {
      setPlaying(false);
      zeta = 0.25;
      x0 = 0.7;
      tNow = 0;
      regimeChips.setValue("0.25");
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [regimeChips]);
    ctrlRow(ctx, [playBtn, resetBtn]);
    render();
  }

  // 9. MS: Lotka-Volterra Phase Orbit
  function mountPredatorPreyPhase(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Lotka-Volterra rabbit-fox phase portrait and synchronized time plot", "0 0 640 400");
    ctx.stage.append(svg);

    const alpha = 1.1;
    const beta = 0.4;
    const delta = 0.1;
    const gamma = 0.4;
    const rStar = gamma / delta; // 4.0
    const fStar = alpha / beta; // 2.75

    let r0 = 7.0;
    let f0 = 2.0;
    let animIdx = 0;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;

    const phaseBox = { x0: 44, y0: 40, w: 286, h: 314 };
    const timeBox = { x0: 356, y0: 40, w: 258, h: 314 };
    const rMax = 12;
    const fMax = 8;

    const rToX = (r) => phaseBox.x0 + (clamp(r, 0, rMax) / rMax) * phaseBox.w;
    const fToY = (f) => phaseBox.y0 + phaseBox.h - (clamp(f, 0, fMax) / fMax) * phaseBox.h;
    const xToR = (px) => clamp(Math.round(((px - phaseBox.x0) / phaseBox.w) * rMax * 10) / 10, 0.6, 10.8);
    const yToF = (py) => clamp(Math.round(((phaseBox.y0 + phaseBox.h - py) / phaseBox.h) * fMax * 10) / 10, 0.5, 7.2);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hInit = ctx.handle(handleLayer, rToX(r0), fToY(f0), {
      color: "var(--de-amber)",
      r: 13,
      hitR: 26,
      label: "P₀",
      pulse: true,
      attrs: { "aria-label": "Drag initial Rabbit and Fox populations (R0, F0)" },
      onDrag: {
        onMove: (px, py) => {
          r0 = xToR(px);
          f0 = yToF(py);
          animIdx = 0;
          ctx.sfx.tone(220 + r0 * 24, 0.04);
          render();
        },
      },
    });

    function integrateLV() {
      const dt = 0.05;
      const steps = 360; // T = 18
      const traj = [{ t: 0, r: r0, f: f0 }];
      let r = r0;
      let f = f0;
      for (let i = 1; i <= steps; i++) {
        [r, f] = rk4Step(
          (_, [rr, ff]) => [alpha * rr - beta * rr * ff, delta * rr * ff - gamma * ff],
          0,
          [r, f],
          dt,
        );
        r = clamp(r, 0.02, 25);
        f = clamp(f, 0.02, 20);
        traj.push({ t: i * dt, r, f });
      }
      return traj;
    }

    function tick(ts) {
      if (!playing) {
        rafId = 0;
        return;
      }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      animIdx = (animIdx + Math.max(1, Math.round(dt * 90))) % 361;
      render();
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Trace Orbit";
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
      const traj = integrateLV();

      // Left phase portrait
      drawPlotAxes(ctx, drawLayer, phaseBox, {
        xCols: 6,
        yRows: 4,
        xLabel: "🐇 Rabbits R",
        yLabel: "🦊 Foxes F",
      });

      // Phase quiver ticks (8 x 6)
      for (let ix = 1; ix <= 7; ix++) {
        const rr = (ix / 8) * rMax;
        for (let iy = 1; iy <= 5; iy++) {
          const ff = (iy / 6) * fMax;
          const dr = alpha * rr - beta * rr * ff;
          const df = delta * rr * ff - gamma * ff;
          const px = rToX(rr);
          const py = fToY(ff);
          const vx = (dr / rMax) * phaseBox.w;
          const vy = -(df / fMax) * phaseBox.h;
          const norm = Math.hypot(vx, vy) || 1;
          const len = 8.5;
          ctx.shape(drawLayer, "line", {
            x1: (px - (vx / norm) * len).toFixed(1),
            y1: (py - (vy / norm) * len).toFixed(1),
            x2: (px + (vx / norm) * len).toFixed(1),
            y2: (py + (vy / norm) * len).toFixed(1),
            stroke: "var(--de-slope-tick)",
            "stroke-width": 1.5,
            opacity: 0.6,
          });
        }
      }

      // Equilibrium center
      ctx.shape(drawLayer, "circle", {
        cx: rToX(rStar).toFixed(1),
        cy: fToY(fStar).toFixed(1),
        r: 5,
        fill: "var(--de-mint)",
      });
      ctx.shape(drawLayer, "text", {
        x: (rToX(rStar) + 8).toFixed(1),
        y: (fToY(fStar) - 6).toFixed(1),
        "font-size": 11.5,
        "font-weight": 800,
        fill: "var(--de-mint)",
      }, "Eq (4, 2.75)");

      const phasePts = traj.map((p) => [rToX(p.r), fToY(p.f)]);
      const pd = buildClippedPath(phasePts, phaseBox.x0, phaseBox.y0, phaseBox.x0 + phaseBox.w, phaseBox.y0 + phaseBox.h);
      if (pd) {
        ctx.shape(drawLayer, "path", {
          d: pd,
          fill: "none",
          stroke: "var(--de-amber)",
          "stroke-width": 3,
        });
      }

      // Right synchronized time series
      drawPlotAxes(ctx, drawLayer, timeBox, {
        xCols: 6,
        yRows: 4,
        xLabel: "Time t",
        yLabel: "Populations",
      });

      const tMax = 18;
      const tToPx = (t) => timeBox.x0 + (t / tMax) * timeBox.w;
      const popToPy = (val) => timeBox.y0 + timeBox.h - (clamp(val, 0, rMax) / rMax) * (timeBox.h - 14);

      const rPts = traj.map((p) => [tToPx(p.t), popToPy(p.r)]);
      const fPts = traj.map((p) => [tToPx(p.t), popToPy(p.f)]);
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(rPts, timeBox.x0, timeBox.y0, timeBox.x0 + timeBox.w, timeBox.y0 + timeBox.h),
        fill: "none",
        stroke: "var(--de-mint)",
        "stroke-width": 2.8,
      });
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(fPts, timeBox.x0, timeBox.y0, timeBox.x0 + timeBox.w, timeBox.y0 + timeBox.h),
        fill: "none",
        stroke: "var(--de-coral)",
        "stroke-width": 2.8,
      });
      ctx.shape(drawLayer, "text", {
        x: timeBox.x0 + timeBox.w - 10,
        y: timeBox.y0 + 20,
        "text-anchor": "end",
        "font-size": 11.5,
        "font-weight": 800,
        fill: "var(--de-mint)",
      }, "━ 🐇 Rabbits");
      ctx.shape(drawLayer, "text", {
        x: timeBox.x0 + timeBox.w - 10,
        y: timeBox.y0 + 36,
        "text-anchor": "end",
        "font-size": 11.5,
        "font-weight": 800,
        fill: "var(--de-coral)",
      }, "━ 🦊 Foxes");

      const cur = traj[animIdx] || traj[0];
      if (playing || animIdx > 0) {
        ctx.shape(drawLayer, "circle", {
          cx: rToX(cur.r).toFixed(1),
          cy: fToY(cur.f).toFixed(1),
          r: 6.5,
          fill: "var(--de-blue)",
          stroke: "var(--de-panel)",
          "stroke-width": 2,
        });
        ctx.shape(drawLayer, "line", {
          x1: tToPx(cur.t).toFixed(1),
          y1: timeBox.y0,
          x2: tToPx(cur.t).toFixed(1),
          y2: timeBox.y0 + timeBox.h,
          stroke: "var(--de-blue)",
          "stroke-width": 1.6,
        });
      }

      moveHandle(hInit, rToX(r0), fToY(f0));

      const rPeak = Math.max(...traj.map((p) => p.r));
      const fPeak = Math.max(...traj.map((p) => p.f));
      addReadout(ctx, [
        ["Start (R₀, F₀)", `(${fmt(r0, 1)}, ${fmt(f0, 1)})`, "var(--de-amber)"],
        ["Max Rabbits / Foxes", `${fmt(rPeak, 1)} / ${fmt(fPeak, 1)}`],
        ["Steady Center", `(${fmt(rStar, 1)}, ${fmt(fStar, 2)})`, "var(--de-mint)"],
      ]);

      const nearEq = Math.hypot(r0 - rStar, f0 - fStar) < 0.45;
      setStatus(
        ctx,
        nearEq
          ? "Near equilibrium (4, 2.75): gentle steady coexistence!"
          : `Closed orbit from (${fmt(r0, 1)}, ${fmt(f0, 1)})`,
        nearEq ? "good" : "",
      );
    }

    const playBtn = ctx.btn("▶ Trace Orbit", () => {
      ctx.sfx.pop();
      setPlaying(!playing);
    }, { primary: true, pressed: false });

    const eqBtn = ctx.btn("Equilibrium", () => {
      r0 = rStar;
      f0 = fStar;
      animIdx = 0;
      ctx.sfx.chime();
      render();
    });

    const resetBtn = ctx.btn("↺ Reset", () => {
      setPlaying(false);
      r0 = 7.0;
      f0 = 2.0;
      animIdx = 0;
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [playBtn, eqBtn, resetBtn]);
    render();
  }

  // 10. MS: RK4 vs Midpoint vs Euler
  function mountRk4VsEuler(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Phase orbit comparison of Euler, Midpoint, and 4th-order Runge-Kutta", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "osc"; // "osc" | "stiff"
    let dt = 0.25; // in [0.05, 0.65]

    const plot = { x0: 46, y0: 28, w: 320, h: 274 };
    const dtToX = (d) => 166 + ((d - 0.05) / 0.60) * 412;
    const xToDt = (px) => clamp(Math.round((0.05 + ((px - 166) / 412) * 0.60) * 20) / 20, 0.05, 0.65);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hDt = ctx.handle(handleLayer, dtToX(dt), 344, {
      color: "var(--de-amber)",
      r: 13,
      hitR: 26,
      label: "Δt",
      pulse: true,
      attrs: { "aria-label": "Drag solver step size delta t" },
      onDrag: {
        onMove: (px) => {
          dt = xToDt(px);
          ctx.sfx.tone(220 + dt * 240, 0.04);
          render();
        },
      },
    });

    function integrateMethod(fn, init, tEnd, h, method) {
      const n = Math.max(1, Math.round(tEnd / h));
      const pts = [[0, ...init]];
      let t = 0;
      let s = [...init];
      for (let i = 1; i <= n; i++) {
        if (method === "euler") {
          const k1 = fn(t, s);
          s = s.map((v, idx) => v + h * k1[idx]);
        } else if (method === "midpoint") {
          const k1 = fn(t, s);
          const mid = s.map((v, idx) => v + 0.5 * h * k1[idx]);
          const k2 = fn(t + 0.5 * h, mid);
          s = s.map((v, idx) => v + h * k2[idx]);
        } else {
          s = rk4Step(fn, t, s, h);
        }
        t += h;
        s = s.map((v) => clamp(v, -25, 25));
        pts.push([t, ...s]);
      }
      return pts;
    }

    function render() {
      drawLayer.replaceChildren();
      const isOsc = mode === "osc";
      const tEnd = isOsc ? 9.5 : 2.6;
      const fn = isOsc
        ? (_, [y, v]) => [v, -y]
        : (_, [y]) => [-4 * y];
      const init = isOsc ? [1, 0] : [1];

      const euler = integrateMethod(fn, init, tEnd, dt, "euler");
      const mid = integrateMethod(fn, init, tEnd, dt, "midpoint");
      const rk4 = integrateMethod(fn, init, tEnd, dt, "rk4");

      drawPlotAxes(ctx, drawLayer, plot, {
        xCols: 6,
        yRows: 5,
        xLabel: isOsc ? "Position y" : "Time t",
        yLabel: isOsc ? "Velocity y'" : "y(t)",
      });

      if (isOsc) {
        const cx = plot.x0 + plot.w / 2;
        const cy = plot.y0 + plot.h / 2;
        const sc = 64;
        const toPx = ([_, y, v]) => [cx + y * sc, cy - v * sc];

        // Exact unit circle
        ctx.shape(drawLayer, "circle", {
          cx: cx.toFixed(1),
          cy: cy.toFixed(1),
          r: sc,
          fill: "none",
          stroke: "var(--de-mint)",
          "stroke-width": 2.4,
          "stroke-dasharray": "6 4",
        });

        for (const [arr, color, w] of [
          [euler, "var(--de-coral)", 2.5],
          [mid, "var(--de-amber)", 2.7],
          [rk4, "var(--de-blue)", 3.2],
        ]) {
          const d = buildClippedPath(arr.map(toPx), plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h);
          if (d) {
            ctx.shape(drawLayer, "path", { d, fill: "none", stroke: color, "stroke-width": w });
          }
        }
      } else {
        const tToPx = (t) => plot.x0 + (t / tEnd) * plot.w;
        const yToPy = (y) => plot.y0 + plot.h * 0.62 - y * 115;

        ctx.shape(drawLayer, "line", {
          x1: plot.x0,
          y1: yToPy(0).toFixed(1),
          x2: plot.x0 + plot.w,
          y2: yToPy(0).toFixed(1),
          stroke: "var(--de-axis)",
          "stroke-width": 1.3,
        });

        const exPts = [];
        for (let i = 0; i <= 100; i++) {
          const ti = (i / 100) * tEnd;
          exPts.push([tToPx(ti), yToPy(Math.exp(-4 * ti))]);
        }
        ctx.shape(drawLayer, "path", {
          d: buildClippedPath(exPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
          fill: "none",
          stroke: "var(--de-mint)",
          "stroke-width": 2.6,
          "stroke-dasharray": "6 4",
        });

        for (const [arr, color, w] of [
          [euler, "var(--de-coral)", 2.6],
          [mid, "var(--de-amber)", 2.6],
          [rk4, "var(--de-blue)", 3.2],
        ]) {
          const d = buildClippedPath(
            arr.map(([t, y]) => [tToPx(t), yToPy(y)]),
            plot.x0,
            plot.y0,
            plot.x0 + plot.w,
            plot.y0 + plot.h,
          );
          if (d) {
            ctx.shape(drawLayer, "path", { d, fill: "none", stroke: color, "stroke-width": w });
          }
        }
      }

      // Error comparison right panel
      const errOf = (arr) => {
        const last = arr[arr.length - 1];
        const t = last[0];
        if (isOsc) {
          return Math.hypot(last[1] - Math.cos(t), last[2] + Math.sin(t));
        }
        return Math.abs(last[1] - Math.exp(-4 * t));
      };
      const eEuler = errOf(euler);
      const eMid = errOf(mid);
      const eRk4 = errOf(rk4);

      ctx.shape(drawLayer, "rect", {
        x: 382,
        y: 28,
        width: 230,
        height: 274,
        rx: 16,
        fill: "var(--de-panel)",
        stroke: "var(--de-panel-stroke)",
        "stroke-width": 1.3,
      });
      ctx.shape(drawLayer, "text", {
        x: 497,
        y: 54,
        "text-anchor": "middle",
        "font-size": 13.5,
        "font-weight": 800,
        fill: "var(--de-ink)",
      }, "Final Error vs Exact");

      const bars = [
        ["Euler (1st)", eEuler, "var(--de-coral)", 92],
        ["Midpoint (2nd)", eMid, "var(--de-amber)", 162],
        ["RK4 (4th)", eRk4, "var(--de-blue)", 232],
      ];
      for (const [lbl, errVal, color, by] of bars) {
        const bw = clamp((errVal / 1.5) * 188, 3, 188);
        ctx.shape(drawLayer, "text", {
          x: 400,
          y: by,
          "font-size": 12.5,
          "font-weight": 800,
          fill: color,
        }, `${lbl}: ${fmt(errVal, 4)}`);
        ctx.shape(drawLayer, "rect", {
          x: 400,
          y: by + 10,
          width: 192,
          height: 16,
          rx: 6,
          fill: "var(--de-panel-alt)",
        });
        ctx.shape(drawLayer, "rect", {
          x: 400,
          y: by + 10,
          width: bw.toFixed(1),
          height: 16,
          rx: 6,
          fill: color,
        });
      }

      // Bottom Δt slider
      ctx.shape(drawLayer, "rect", {
        x: 46,
        y: 316,
        width: 566,
        height: 56,
        rx: 14,
        fill: "var(--de-panel)",
        stroke: "var(--de-panel-stroke)",
        "stroke-width": 1.3,
      });
      ctx.shape(drawLayer, "text", {
        x: 64,
        y: 349,
        "font-size": 13,
        "font-weight": 800,
        fill: "var(--de-amber)",
      }, `Step Δt = ${fmt(dt, 2)}`);
      ctx.shape(drawLayer, "line", {
        x1: 166,
        y1: 344,
        x2: 578,
        y2: 344,
        stroke: "var(--de-grid)",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });

      moveHandle(hDt, dtToX(dt), 344);

      addReadout(ctx, [
        ["Euler Error", fmt(eEuler, 4), "var(--de-coral)"],
        ["Midpoint Error", fmt(eMid, 4), "var(--de-amber)"],
        ["RK4 Error", fmt(eRk4, 5), "var(--de-blue)"],
      ]);

      setStatus(
        ctx,
        !isOsc && dt >= 0.5
          ? `Stiff instability! Euler blows up at Δt=${fmt(dt, 2)}`
          : `Δt=${fmt(dt, 2)} · RK4 error ${fmt(eRk4, 4)} vs Euler ${fmt(eEuler, 3)}`,
      );
    }

    const modeChips = ctx.chipGroup(
      [
        ["osc", "y'' = −y Orbit"],
        ["stiff", "y' = −4y Stiff"],
      ],
      mode,
      (v) => {
        mode = v;
        render();
      },
    );

    const dtChips = ctx.chipGroup(
      [
        ["0.1", "Δt 0.1"],
        ["0.25", "Δt 0.25"],
        ["0.55", "Δt 0.55"],
      ],
      "0.25",
      (v) => {
        dt = Number(v);
        render();
      },
    );

    const resetBtn = ctx.btn("↺ Reset", () => {
      mode = "osc";
      dt = 0.25;
      modeChips.setValue("osc");
      dtChips.setValue("0.25");
      ctx.sfx.whoosh();
      render();
    });

    ctrlRow(ctx, [modeChips]);
    ctrlRow(ctx, [dtChips, resetBtn]);
    render();
  }

  // 11. PhD: 1D Heat Equation Diffusion
  function mountHeatPdeDiffusion(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("1D metal rod heat bar and temperature curve u(x,t) under diffusion", "0 0 640 400");
    ctx.stage.append(svg);

    const N = 33;
    const rCFL = 0.36; // strictly <= 0.40 for FTCS stability
    let bc = "zero"; // "zero" | "insulated" | "ramp"
    let u = new Array(N).fill(0);
    let simTime = 0;
    let playing = false;
    let rafId = 0;
    let lastTs = 0;

    const plot = { x0: 48, y0: 112, w: 544, h: 244 };

    function initSpike() {
      u = new Array(N).fill(0);
      for (let i = 0; i < N; i++) {
        const x = i / (N - 1);
        u[i] = 86 * Math.exp(-((x - 0.5) ** 2) / 0.006);
      }
      applyBC();
      simTime = 0;
    }

    function applyBC() {
      if (bc === "zero") {
        u[0] = 0;
        u[N - 1] = 0;
      } else if (bc === "ramp") {
        u[0] = 85;
        u[N - 1] = 10;
      } else {
        u[0] = u[1];
        u[N - 1] = u[N - 2];
      }
    }

    function stepHeat(iters = 1) {
      for (let k = 0; k < iters; k++) {
        const next = u.slice();
        for (let i = 1; i < N - 1; i++) {
          next[i] = u[i] + rCFL * (u[i - 1] - 2 * u[i] + u[i + 1]);
        }
        u = next;
        applyBC();
        simTime += rCFL * 0.01;
      }
    }

    function addBumpAtPx(px) {
      const frac = clamp((px - plot.x0) / plot.w, 0.04, 0.96);
      for (let i = 1; i < N - 1; i++) {
        const xi = i / (N - 1);
        u[i] = clamp(u[i] + 42 * Math.exp(-((xi - frac) ** 2) / 0.0045), 0, 100);
      }
      applyBC();
    }

    function heatColor(temp) {
      const t = clamp(temp / 100, 0, 1);
      const r = Math.round(35 + t * 210);
      const g = Math.round(130 + (1 - Math.abs(t - 0.5) * 2) * 75 - t * 35);
      const b = Math.round(220 - t * 185);
      return `rgb(${r},${g},${b})`;
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const paintPad = ctx.shape(svg, "rect", {
      x: plot.x0,
      y: 34,
      width: plot.w,
      height: plot.y0 + plot.h - 34,
      fill: "transparent",
      class: "de-clickable",
    });

    ctx.drag(paintPad, {
      onStart: (px) => {
        addBumpAtPx(px);
        ctx.sfx.tone(280, 0.05);
        render();
      },
      onMove: (px) => {
        addBumpAtPx(px);
        render();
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
      stepHeat(Math.max(1, Math.round(dt * 90)));
      render();
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Diffuse";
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

      // Metal rod thermal strip at top
      ctx.shape(drawLayer, "text", {
        x: plot.x0,
        y: 32,
        "font-size": 12.5,
        "font-weight": 800,
        fill: "var(--de-ink)",
      }, "Click or drag along the rod or chart to add heat! 🔥");

      const segW = plot.w / N;
      for (let i = 0; i < N; i++) {
        ctx.shape(drawLayer, "rect", {
          x: (plot.x0 + i * segW).toFixed(1),
          y: 44,
          width: (segW + 0.8).toFixed(1),
          height: 34,
          fill: heatColor(u[i]),
        });
      }
      ctx.shape(drawLayer, "rect", {
        x: plot.x0,
        y: 44,
        width: plot.w,
        height: 34,
        rx: 8,
        fill: "none",
        stroke: "var(--de-axis)",
        "stroke-width": 2,
      });

      drawPlotAxes(ctx, drawLayer, plot, {
        xCols: 8,
        yRows: 5,
        xLabel: "Rod position x ∈ [0, 1]",
        yLabel: "Temp u(x,t) °C",
      });

      // Target equilibrium line
      if (bc === "ramp") {
        ctx.shape(drawLayer, "line", {
          x1: plot.x0,
          y1: (plot.y0 + plot.h - 0.85 * (plot.h - 14)).toFixed(1),
          x2: plot.x0 + plot.w,
          y2: (plot.y0 + plot.h - 0.10 * (plot.h - 14)).toFixed(1),
          stroke: "var(--de-mint)",
          "stroke-width": 2,
          "stroke-dasharray": "6 5",
        });
      } else if (bc === "insulated") {
        const avg = u.reduce((a, b) => a + b, 0) / N;
        const ay = plot.y0 + plot.h - (avg / 100) * (plot.h - 14);
        ctx.shape(drawLayer, "line", {
          x1: plot.x0,
          y1: ay.toFixed(1),
          x2: plot.x0 + plot.w,
          y2: ay.toFixed(1),
          stroke: "var(--de-mint)",
          "stroke-width": 2,
          "stroke-dasharray": "6 5",
        });
      }

      const pts = u.map((val, i) => [
        plot.x0 + (i / (N - 1)) * plot.w,
        plot.y0 + plot.h - (clamp(val, 0, 100) / 100) * (plot.h - 14),
      ]);
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
        fill: "none",
        stroke: "var(--de-coral)",
        "stroke-width": 3.8,
        "stroke-linecap": "round",
      });

      const peak = Math.max(...u);
      const mean = u.reduce((a, b) => a + b, 0) / N;
      addReadout(ctx, [
        ["Peak / Mean Temp", `${fmt(peak, 1)}° / ${fmt(mean, 1)}°`, "var(--de-coral)"],
        ["FTCS CFL r", `${rCFL} (≤ 0.50)`, "var(--de-mint)"],
        ["Time αt", fmt(simTime, 3)],
      ]);

      setStatus(ctx, `Peak ${fmt(peak, 1)}°C · CFL r=${rCFL} stable diffusion`);
    }

    const playBtn = ctx.btn("▶ Diffuse", () => {
      ctx.sfx.pop();
      setPlaying(!playing);
    }, { primary: true, pressed: false });

    const stepBtn = ctx.btn("🔥 Step +10", () => {
      setPlaying(false);
      stepHeat(10);
      ctx.sfx.tone(260, 0.06);
      render();
    });

    const bcChips = ctx.chipGroup(
      [
        ["zero", "Cold Ends 0°"],
        ["insulated", "Insulated"],
        ["ramp", "85° → 10°"],
      ],
      bc,
      (v) => {
        bc = v;
        applyBC();
        render();
      },
    );

    const resetBtn = ctx.btn("↺ Spike", () => {
      setPlaying(false);
      initSpike();
      ctx.sfx.whoosh();
      render();
    });

    initSpike();
    ctrlRow(ctx, [bcChips]);
    ctrlRow(ctx, [playBtn, stepBtn, resetBtn]);
    render();
  }

  // 12. PhD: Lorenz Butterfly Chaos
  function mountLorenzButterflyChaos(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Two diverging Lorenz butterfly trajectories projected in 3D", "0 0 640 400");
    ctx.stage.append(svg);

    const sigma = 10;
    const rho = 28;
    const beta = 8 / 3;
    let dx0 = 0.01; // in [0.001, 0.05]
    let yawDeg = 22;
    let maxIdx = 1400; // out of 2200 (dt = 0.01 -> t = 22)
    let playing = false;
    let rafId = 0;
    let lastTs = 0;

    const totalSteps = 2200;
    const dt = 0.01;

    const mainBox = { x0: 28, y0: 24, w: 396, h: 274 };
    const divBox = { x0: 440, y0: 24, w: 174, h: 274 };
    const dxToX = (d) => 236 + ((d - 0.001) / 0.049) * 352;
    const xToDx = (px) => clamp(Math.round((0.001 + ((px - 236) / 352) * 0.049) * 1000) / 1000, 0.001, 0.05);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hDx = ctx.handle(handleLayer, dxToX(dx0), 344, {
      color: "var(--de-amber)",
      r: 13,
      hitR: 26,
      label: "Δx₀",
      pulse: true,
      attrs: { "aria-label": "Drag initial separation delta x0" },
      onDrag: {
        onMove: (px) => {
          dx0 = xToDx(px);
          ctx.sfx.tone(240 + dx0 * 3200, 0.04);
          recompute();
          render();
        },
      },
    });

    let trajA = [];
    let trajB = [];
    let dists = [];

    function lorenzDer(_, [x, y, z]) {
      return [sigma * (y - x), x * (rho - z) - y, x * y - beta * z];
    }

    function recompute() {
      trajA = [[1, 1, 1]];
      trajB = [[1 + dx0, 1, 1]];
      dists = [dx0];
      let a = [1, 1, 1];
      let b = [1 + dx0, 1, 1];
      for (let i = 1; i <= totalSteps; i++) {
        a = rk4Step(lorenzDer, 0, a, dt);
        b = rk4Step(lorenzDer, 0, b, dt);
        trajA.push(a);
        trajB.push(b);
        dists.push(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
      }
    }

    function project3D([x, y, z]) {
      const th = (yawDeg * Math.PI) / 180;
      const u = x * Math.cos(th) + y * Math.sin(th);
      const px = mainBox.x0 + mainBox.w / 2 + u * 6.8;
      const py = mainBox.y0 + mainBox.h - 16 - (z / 52) * (mainBox.h - 30);
      return [px, py];
    }

    function tick(ts) {
      if (!playing) {
        rafId = 0;
        return;
      }
      if (!lastTs) lastTs = ts;
      const elap = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      maxIdx = Math.min(totalSteps, maxIdx + Math.max(4, Math.round(elap * 360)));
      render();
      if (maxIdx >= totalSteps) {
        playing = false;
        playBtn.textContent = "▶ Play";
        playBtn.setAttribute("aria-pressed", "false");
        rafId = 0;
        return;
      }
      rafId = requestAnimationFrame(tick);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ Play";
      playBtn.setAttribute("aria-pressed", String(playing));
      if (playing && !rafId) {
        if (maxIdx >= totalSteps) maxIdx = 120;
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
      drawPlotAxes(ctx, drawLayer, mainBox, {
        xCols: 6,
        yRows: 4,
        xLabel: "Wing projection (x, y)",
        yLabel: "Vertical z",
      });

      const subA = trajA.slice(0, maxIdx + 1).map(project3D);
      const subB = trajB.slice(0, maxIdx + 1).map(project3D);
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(subA, mainBox.x0, mainBox.y0, mainBox.x0 + mainBox.w, mainBox.y0 + mainBox.h),
        fill: "none",
        stroke: "var(--de-blue)",
        "stroke-width": 1.8,
        opacity: 0.85,
      });
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(subB, mainBox.x0, mainBox.y0, mainBox.x0 + mainBox.w, mainBox.y0 + mainBox.h),
        fill: "none",
        stroke: "var(--de-coral)",
        "stroke-width": 1.8,
        opacity: 0.85,
      });

      const tipA = subA[subA.length - 1];
      const tipB = subB[subB.length - 1];
      ctx.shape(drawLayer, "circle", { cx: tipA[0].toFixed(1), cy: tipA[1].toFixed(1), r: 5.5, fill: "var(--de-blue)" });
      ctx.shape(drawLayer, "circle", { cx: tipB[0].toFixed(1), cy: tipB[1].toFixed(1), r: 5.5, fill: "var(--de-coral)" });

      // Divergence trace on right
      drawPlotAxes(ctx, drawLayer, divBox, {
        xCols: 4,
        yRows: 4,
        xLabel: "Time t",
        yLabel: "Gap |Δr(t)|",
      });
      const divPts = [];
      for (let i = 0; i <= maxIdx; i += 4) {
        const px = divBox.x0 + (i / totalSteps) * divBox.w;
        const py = divBox.y0 + divBox.h - (clamp(dists[i], 0, 48) / 48) * (divBox.h - 24);
        divPts.push([px, py]);
      }
      ctx.shape(drawLayer, "path", {
        d: buildClippedPath(divPts, divBox.x0, divBox.y0, divBox.x0 + divBox.w, divBox.y0 + divBox.h),
        fill: "none",
        stroke: "var(--de-amber)",
        "stroke-width": 2.6,
      });

      // Bottom Δx0 track
      ctx.shape(drawLayer, "rect", {
        x: 28,
        y: 316,
        width: 586,
        height: 56,
        rx: 14,
        fill: "var(--de-panel)",
        stroke: "var(--de-panel-stroke)",
        "stroke-width": 1.3,
      });
      ctx.shape(drawLayer, "text", {
        x: 42,
        y: 349,
        "font-size": 12.5,
        "font-weight": 800,
        fill: "var(--de-amber-ink)",
      }, `Start Gap Δx₀ = ${dx0.toFixed(3)}`);
      ctx.shape(drawLayer, "line", {
        x1: 236,
        y1: 344,
        x2: 588,
        y2: 344,
        stroke: "var(--de-grid)",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });

      moveHandle(hDx, dxToX(dx0), 344);

      const curGap = dists[maxIdx] || 0;
      const tCur = maxIdx * dt;
      const splitIdx = dists.findIndex((d) => d > 5);
      const splitT = splitIdx >= 0 ? splitIdx * dt : null;

      addReadout(ctx, [
        ["Start Gap Δx₀", dx0.toFixed(3), "var(--de-amber)"],
        ["Time / Gap |Δr|", `t=${fmt(tCur, 1)} / ${fmt(curGap, 1)}`, curGap > 5 ? "var(--de-coral)" : "var(--de-mint)"],
        ["Diverge (>5)", splitT !== null ? `t ≈ ${fmt(splitT, 1)}` : "Still together"],
      ]);

      setStatus(
        ctx,
        curGap > 5
          ? `Split wings! Gap grew from ${dx0.toFixed(3)} to ${fmt(curGap, 1)}`
          : `t=${fmt(tCur, 1)} · Twin butterflies still shadowing together`,
      );
    }

    const playBtn = ctx.btn("▶ Play", () => {
      ctx.sfx.pop();
      setPlaying(!playing);
    }, { primary: true, pressed: false });

    const dxChips = ctx.chipGroup(
      [
        ["0.001", "Δx₀ 0.001"],
        ["0.01", "Δx₀ 0.010"],
        ["0.05", "Δx₀ 0.050"],
      ],
      "0.01",
      (v) => {
        dx0 = Number(v);
        recompute();
        render();
      },
    );

    const spinBtn = ctx.btn("↻ Rotate 3D", () => {
      yawDeg = (yawDeg + 30) % 180;
      ctx.sfx.pop();
      render();
    });

    const resetBtn = ctx.btn("↺ Reset", () => {
      setPlaying(false);
      dx0 = 0.01;
      maxIdx = 900;
      dxChips.setValue("0.01");
      recompute();
      ctx.sfx.whoosh();
      render();
    });

    recompute();
    ctrlRow(ctx, [dxChips]);
    ctrlRow(ctx, [playBtn, spinBtn, resetBtn]);
    render();
  }

  S.create({
    id: "differential_equations",
    title: "Differential Equations · Growing Garden",
    icon: "🌿",
    subtitle: "Rates of change, equilibrium flows, oscillators, PDEs & chaos.",
    help: "Every chapter connects how something changes right now to the path it traces over time. Drag handles directly on the stage, swap presets, or open The Bigger Idea whenever you want the exact equations.",
    chapters: [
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
          summary:
            "Imagine a tiny sprout that grows by a steady fraction of its own height every morning. When it is short, it adds just a pinch; once it is tall, each morning adds a great green leap!",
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
          summary:
            "Water pours in at the top while deeper water pushes faster out the bottom hole. Whenever pouring in equals leaking out, the water stops rising and rests in peaceful balance.",
          formula: "dh/dt = inflow − k · h   ⇒   equilibrium h* = inflow / k",
          note: "If inflow exceeds k · h_max, the tank overflows before reaching steady state.",
        },
        mount: mountLeakyBucketBalance,
      },
      {
        id: "compound-doubling-time",
        tier: "7-12",
        icon: "🐇",
        title: "Doubling Time & Half-Life",
        prompt: "Drag rate r and scrub time t! See why doubling time stays locked like clockwork.",
        speech: {
          en: "Drag the rate and scrub time! Watch doubling time stay constant across every step.",
          fr: "Fais glisser le taux et le temps ! Le temps de doublement reste constant.",
          zh: "拖动增长率并滑动时间！看看翻倍或减半的时间为什么一直不变。",
          yue: "拖動增長率同滑動時間！睇下翻倍或者減半嘅時間點解一直唔變。",
        },
        biggerIdea: {
          summary:
            "In steady proportional growth, it takes the very same wait to grow from 1 bunny to 2 as it does from 4 bunnies to 8. Half-life works the same clockwork way in reverse!",
          formula: "y(t) = y₀ e^{±rt},   T₂ = T_{1/2} = ln(2)/r ≈ 70 / r%",
          note: "Because ln(2) ≈ 0.693, dividing 70 by the percentage rate r% gives a fast mental estimate.",
        },
        mount: mountCompoundDoublingTime,
      },
      {
        id: "cooling-cocoa",
        tier: "7-12",
        icon: "☕",
        title: "Newton's Cooling Cocoa",
        prompt: "Drag cocoa start temp and room air! Watch the warm gap halve step by step.",
        speech: {
          en: "Drag the hot cocoa and room temperature! Watch the heat gap shrink toward the room.",
          fr: "Fais glisser la température du chocolat chaud et de la pièce !",
          zh: "拖动热可可和室温！看看温差怎样一步步减半，慢慢接近室温。",
          yue: "拖動熱朱古力同室溫！睇下溫差點樣一步步減半，慢慢接近室溫。",
        },
        biggerIdea: {
          summary:
            "A steaming mug of cocoa cools fastest when it is much hotter than the cozy room around it. As its warmth leaks out, the temperature gap shrinks softly toward room temperature.",
          formula: "dT/dt = −k(T − T_env)   ⇒   T(t) = T_env + (T₀ − T_env)e^{−kt}",
          note: "Every cooling half-time T_{1/2} = ln(2)/k cuts the remaining temperature difference (T − T_env) in half.",
        },
        mount: mountCoolingCocoa,
      },
      {
        id: "euler-step-accuracy",
        tier: "hs",
        icon: "📈",
        title: "Euler Step Size Δt",
        prompt: "Shrink step Δt and drag y₀! Watch jagged tangent stairs hug the smooth curve.",
        speech: {
          en: "Shrink step size delta t and drag y zero! Watch Euler steps hug the smooth curve.",
          fr: "Réduis le pas delta t et observe la courbe d'Euler suivre la courbe exacte.",
          zh: "调小步长 Δt 并拖动初值 y₀，看看欧拉折线怎样越来越贴近光滑曲线。",
          yue: "調細步長 Δt 同拖動初值 y₀，睇下歐拉折線點樣越嚟越貼近光滑曲線。",
        },
        biggerIdea: {
          summary:
            "Euler's method walks along straight tangent planks, checking the compass only once per step. Shorter planks mean checking directions more often—so the path bends closely with the true river!",
          formula: "y_{n+1} = y_n + f(t_n, y_n) Δt,   global error O(Δt)",
          note: "For dy/dt = ky with k > 0, Euler underestimates the upward-curving exponential because tangent lines sit below convex curves.",
        },
        mount: mountEulerStepAccuracy,
      },
      {
        id: "logistic-carrying-cap",
        tier: "hs",
        icon: "🐟",
        title: "Logistic S-Curve & Capacity K",
        prompt: "Drag the capacity ceiling K and start P₀! Spot where the S-curve grows fastest.",
        speech: {
          en: "Drag carrying capacity K and start P zero! Find where the S-curve grows fastest.",
          fr: "Fais glisser la capacité limite K et le départ P zéro sur la courbe en S.",
          zh: "拖动环境承载力 K 和起始数量 P₀，找出 S 形曲线增长最快的拐点。",
          yue: "拖動環境承載力 K 同起始數量 P₀，搵出 S 形曲線增長最快嘅拐點。",
        },
        biggerIdea: {
          summary:
            "Fish in a woodland pond multiply swiftly while the water is roomy, then gently slow down as food and space fill up. Growth is liveliest right at half the pond's capacity!",
          formula: "dP/dt = rP(1 − P/K),   max dP/dt = rK/4 at P = K/2",
          note: "If P₀ starts above K, the factor (1 − P/K) turns negative and population declines down toward K.",
        },
        mount: mountLogisticCarryingCap,
      },
      {
        id: "slope-field-explorer",
        tier: "ug",
        icon: "🧭",
        title: "Slope Field Explorer",
        prompt: "Drag the seed dot (t₀, y₀) anywhere! Watch your curve surf the slope arrows.",
        speech: {
          en: "Drag the seed dot across the slope field! Watch your solution curve follow every arrow.",
          fr: "Fais glisser le point de départ dans le champ de pentes !",
          zh: "把起点小圆点拖到斜率场的任何位置，看看解曲线怎样顺着方向线穿过。",
          yue: "將起點小圓點拖到斜率場嘅任何位置，睇下解曲線點樣順住方向線穿過。",
        },
        biggerIdea: {
          summary:
            "A slope field lays down tiny compass needles at every spot on the map, whispering which way to tilt next. Drop a leaf anywhere and it surfs smoothly from needle to needle.",
          formula: "dy/dt = f(t, y),   y(t₀) = y₀",
          note: "By Picard-Lindelöf, smooth f(t, y) guarantees a unique solution curve through every initial point (t₀, y₀).",
        },
        mount: mountSlopeFieldExplorer,
      },
      {
        id: "damped-spring-oscillator",
        tier: "ug",
        icon: "🪀",
        title: "Damped Spring Oscillator",
        prompt: "Drag damping ζ and pull x₀! Feel underdamped bounce turn into smooth critical stop.",
        speech: {
          en: "Drag damping zeta and pull x zero! Compare bouncy, critical, and slow overdamped motion.",
          fr: "Fais glisser l'amortissement zêta et compare les trois régimes du ressort.",
          zh: "拖动阻尼系数 ζ 和初始拉长 x₀，感受欠阻尼、临界阻尼和过阻尼的区别。",
          yue: "拖動阻尼係數 ζ 同初始拉長 x₀，感受欠阻尼、臨界阻尼同過阻尼嘅分別。",
        },
        biggerIdea: {
          summary:
            "A toy on a spring loves to bounce back and forth, while friction tries to hush it down. At the golden balance called critical damping, it settles home as fast as possible without overshooting once!",
          formula: "x'' + 2ζω x' + ω² x = 0   (ζ < 1 under, ζ = 1 critical, ζ > 1 over)",
          note: "Characteristic roots r = ω(−ζ ± √(ζ² − 1)) switch from complex conjugates to repeated real to distinct negative reals at ζ = 1.",
        },
        mount: mountDampedSpringOscillator,
      },
      {
        id: "predator-prey-phase",
        tier: "ms",
        icon: "🦊",
        title: "Lotka-Volterra Phase Orbit",
        prompt: "Drag starting Rabbits & Foxes! Watch both populations chase in a closed loop.",
        speech: {
          en: "Drag starting rabbits and foxes in the phase plane! Watch their endless cycle loop.",
          fr: "Fais glisser les lapins et renards initiaux dans le plan de phase !",
          zh: "在相平面里拖动兔子和狐狸的初始数量，看看它们怎样画出闭合循环。",
          yue: "喺相平面入面拖動兔仔同狐狸嘅初始數量，睇下佢哋點樣畫出閉合循環。",
        },
        biggerIdea: {
          summary:
            "Lush clover feeds more rabbits; plentiful rabbits feed more foxes; too many foxes thin the rabbits; hungry foxes dwindle—and the meadow blooms anew in an endless silent waltz.",
          formula: "dR/dt = αR − βRF,   dF/dt = δRF − γF",
          note: "The conserved quantity V(R, F) = δR − γ ln(R) + βF − α ln(F) keeps trajectories closed around (γ/δ, α/β).",
        },
        mount: mountPredatorPreyPhase,
      },
      {
        id: "rk4-vs-euler",
        tier: "ms",
        icon: "🏎️",
        title: "RK4 vs Midpoint vs Euler",
        prompt: "Push step size Δt larger! Watch Euler spin out while RK4 stays on track.",
        speech: {
          en: "Increase step size delta t! Watch Euler drift outward while RK4 hugs the true orbit.",
          fr: "Augmente le pas delta t et compare Euler, point milieu et RK4.",
          zh: "调大步长 Δt，看看欧拉法怎样漂移甚至发散，而四阶龙格库塔稳稳贴合轨道。",
          yue: "調大步長 Δt，睇下歐拉法點樣漂移甚至發散，而四階龍格庫塔穩穩貼合軌道。",
        },
        biggerIdea: {
          summary:
            "Euler peeks only at the start of a step, so curves push him off the track. Midpoint peeks halfway across, while 4th-order Runge-Kutta blends four smart peeks to glide right along the orbit!",
          formula: "RK4: y_{n+1} = y_n + (Δt/6)(k₁ + 2k₂ + 2k₃ + k₄),   error O(Δt⁴)",
          note: "For y' = −4y, Forward Euler requires |1 − 4Δt| ≤ 1 (Δt ≤ 0.5) for stability; beyond 0.5 it oscillates and diverges.",
        },
        mount: mountRk4VsEuler,
      },
      {
        id: "heat-pde-diffusion",
        tier: "phd",
        icon: "🔥",
        title: "1D Heat Equation Diffusion",
        prompt: "Paint heat bumps along the metal rod! Watch sharp spikes melt into a smooth line.",
        speech: {
          en: "Click or drag heat bumps on the metal rod! Watch sharp peaks diffuse smoothly away.",
          fr: "Ajoute des points chauds sur la barre métallique et observe la diffusion thermique.",
          zh: "点击或拖动金属棒添加热点！看看尖锐的温度高峰怎样随着热传导方程慢慢抹平。",
          yue: "撳一下或者拖動金屬棒加入熱點！睇下尖銳嘅溫度高峰點樣隨住熱傳導方程慢慢抹平。",
        },
        biggerIdea: {
          summary:
            "Warmth never likes sharp corners. Every hot peak shares heat with its cooler neighbors until the whole metal bar relaxes into the smoothest possible line between its two ends.",
          formula: "∂u/∂t = α ∂²u/∂x²,   FTCS: u_i^{n+1} = u_i^n + r(u_{i−1}^n − 2u_i^n + u_{i+1}^n)",
          note: "Explicit FTCS is Von Neumann stable for r = α Δt / Δx² ≤ 0.5 (clamped here at r = 0.36).",
        },
        mount: mountHeatPdeDiffusion,
      },
      {
        id: "lorenz-butterfly-chaos",
        tier: "phd",
        icon: "🦋",
        title: "Lorenz Butterfly Chaos",
        prompt: "Set the tiny gap Δx₀ and hit Play! Watch twin paths hug together then split wings.",
        speech: {
          en: "Set a tiny initial gap and press Play! Watch twin trajectories diverge across butterfly wings.",
          fr: "Choisis un petit écart initial et regarde les deux ailes du papillon de Lorenz.",
          zh: "设一个微小的初值差距并点击播放！看看两条轨迹怎样先重合，再飞向蝴蝶的不同翅膀。",
          yue: "設一個微小嘅初值差距再撳播放！睇下兩條軌跡點樣先重合，再飛向蝴蝶嘅唔同翅膀。",
        },
        biggerIdea: {
          summary:
            "Two tiny snowflakes starting a hair's breadth apart ride the very same swirl at first—until one tips left and the other tips right onto opposite wings of the butterfly!",
          formula: "x' = σ(y−x),   y' = x(ρ−z)−y,   z' = xy−βz   (σ=10, ρ=28, β=8/3)",
          note: "Positive maximal Lyapunov exponent λ₁ ≈ 0.9056 causes tiny differences |Δr| ~ Δx₀ e^{λ₁ t} to grow exponentially until bounded by the attractor.",
        },
        mount: mountLorenzButterflyChaos,
      },
    ],
  });
})();
