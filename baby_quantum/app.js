/* Quantum Physics · Quantum Garden — 68 interactive chapters across 8 units from Ages 3–6 to PhD + Extra Material. */
(() => {
  const S = window.StemStudio;
  const E = window.StemEngines || {};
  const C = E.common || {};

  const clamp = (v, lo, hi) => {
    const min = Math.min(lo, hi);
    const max = Math.max(lo, hi);
    return !Number.isFinite(v) ? min : Math.max(min, Math.min(max, v));
  };
  const lerp = (a, b, t) => (!Number.isFinite(a) || !Number.isFinite(b) || !Number.isFinite(t) ? (Number.isFinite(a) ? a : 0) : a + (b - a) * t);
  const safeDiv = (n, d, fb = 0) => (!Number.isFinite(n) || !Number.isFinite(d) || Math.abs(d) < 1e-12 ? fb : n / d);
  const fmt = (v, d = 2) => {
    if (!Number.isFinite(v)) return (0).toFixed(d);
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  };
  const fmtSigned = (v, d = 2) => {
    if (!Number.isFinite(v)) return "+" + (0).toFixed(d);
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return (n < 0 ? "−" : "+") + Math.abs(n).toFixed(d);
  };
  const fmtComplex = (re, im, d = 2) => {
    const r = !Number.isFinite(re) || Math.abs(re) < 1e-9 ? 0 : re;
    const i = !Number.isFinite(im) || Math.abs(im) < 1e-9 ? 0 : im;
    return `${fmt(r, d)} ${i < 0 ? "−" : "+"} ${fmt(Math.abs(i), d)}i`;
  };

  const mag2 = (z) => z[0] * z[0] + z[1] * z[1];
  const cAbs = (z) => Math.hypot(z[0], z[1]);
  const cArg = (z) => Math.atan2(z[1], z[0]);
  const cAdd = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const cSub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const cMul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
  const cConj = (a) => [a[0], -a[1]];

  function wrapCtx(ctx) {
    if (ctx._qmWrapped) return ctx;
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--qm-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    ctx._qmWrapped = true;
    return ctx;
  }

  function setStatus(ctx, msg, tone = "") {
    const clean = String(msg || "").replace(/\b(?:NaN|Infinity|-Infinity|undefined)\b/g, "0").trim();
    const text = clean.length <= 56 ? clean : clean.slice(0, 55).trimEnd() + "…";
    ctx.status(text, tone);
  }

  function moveHandle(g, x, y, color = null) {
    if (!g) return;
    const fx = Number.isFinite(x) ? x : 320;
    const fy = Number.isFinite(y) ? y : 200;
    for (const c of g.querySelectorAll("circle")) {
      c.setAttribute("cx", fx.toFixed(2));
      c.setAttribute("cy", fy.toFixed(2));
      if (color) {
        if (c.classList.contains("stem-handle-halo")) c.setAttribute("fill", color);
        if (c.classList.contains("stem-handle-core")) c.setAttribute("stroke", color);
      }
    }
    const t = g.querySelector("text");
    if (t) {
      t.setAttribute("x", fx.toFixed(2));
      t.setAttribute("y", (fy + 4).toFixed(2));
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
    const row = ctx.E("div", { class: "qm-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function drawArrow(ctx, parent, x1, y1, x2, y2, color, width = 4, dash = null) {
    if (![x1, y1, x2, y2].every(Number.isFinite)) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    const attrs = {
      x1: x1.toFixed(1),
      y1: y1.toFixed(1),
      x2: x2.toFixed(1),
      y2: y2.toFixed(1),
      stroke: color,
      "stroke-width": width,
      "stroke-linecap": "round",
    };
    if (dash) attrs["stroke-dasharray"] = dash;
    ctx.shape(parent, "line", attrs);
    if (len >= 10) {
      const ux = dx / len;
      const uy = dy / len;
      const head = Math.min(11, len * 0.36);
      const wing = head * 0.56;
      const bx = x2 - ux * head;
      const by = y2 - uy * head;
      ctx.shape(parent, "polygon", {
        points: `${x2.toFixed(1)},${y2.toFixed(1)} ${(bx - uy * wing).toFixed(1)},${(by + ux * wing).toFixed(1)} ${(bx + uy * wing).toFixed(1)},${(by - ux * wing).toFixed(1)}`,
        fill: color,
      });
    }
  }

  function callout(ctx, parent, x, y, text, opts = {}) {
    if (C.callout) {
      return C.callout(ctx, parent, x, y, text, {
        bg: "var(--qm-panel)",
        stroke: "var(--qm-panel-stroke)",
        color: "var(--qm-ink)",
        ...opts,
      });
    }
    return ctx.shape(parent, "text", { x, y, "font-size": opts.fontSize || 12, fill: opts.color || "var(--qm-ink)" }, text);
  }

  function drawPanel(ctx, parent, x = 18, y = 20, w = 604, h = 360, opts = {}) {
    return ctx.shape(parent, "rect", {
      x,
      y,
      width: w,
      height: h,
      rx: opts.rx ?? 16,
      fill: opts.fill || "var(--qm-panel)",
      stroke: opts.stroke || "var(--qm-panel-stroke)",
      "stroke-width": opts.strokeWidth ?? 1.5,
    });
  }

  function wavelengthColor(nm) {
    if (nm < 450) return "var(--qm-violet)";
    if (nm < 495) return "var(--qm-blue)";
    if (nm < 570) return "var(--qm-mint)";
    if (nm < 615) return "var(--qm-gold)";
    return "var(--qm-coral)";
  }

  window.BabyQuantumKit = {
    clamp,
    lerp,
    safeDiv,
    fmt,
    fmtSigned,
    fmtComplex,
    mag2,
    cAbs,
    cArg,
    cAdd,
    cSub,
    cMul,
    cConj,
    wrapCtx,
    setStatus,
    moveHandle,
    addReadout,
    ctrlRow,
    drawArrow,
    callout,
    drawPanel,
    wavelengthColor,
    common: C,
    engines: E,
  };

  // =========================================================================
  // UNIT 1 (3-6 · Ages 3–6): Quantum Toybox (Synchronous in initialChapters)
  // =========================================================================

  // 1.1 (PRESERVED Ch.0): Mix Waves & Quantum Coin
  function mountCoinVsWaveMix(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const wrap = ctx.E("div", { class: "qm-coin-wrap" });
    const svg = ctx.svg("Blue and gold quantum wave dials with phase arrows", "0 0 640 315");
    const probBars = ctx.E("div", { class: "qm-prob-bars" });
    wrap.append(svg, probBars);
    ctx.stage.append(wrap);

    let alpha = [1, 0];
    let beta = [0, 0];
    let turnDeg = 180;
    let counts = [0, 0];
    let history = ["|0⟩"];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitLayer = ctx.shape(svg, "g", {});

    const blueHit = ctx.shape(hitLayer, "circle", {
      cx: 175,
      cy: 168,
      r: 96,
      fill: "transparent",
      class: "qm-clickable",
      "aria-label": "Tap blue wave to mix",
    });
    blueHit.addEventListener("click", () => mix());

    const goldHandle = ctx.handle(hitLayer, 545, 168, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "φ",
      pulse: false,
      attrs: { "aria-label": "Drag gold wave phase arrow" },
      onDrag: {
        onMove: (px, py) => {
          const bMag = Math.sqrt(mag2(beta));
          if (bMag < 1e-6) {
            setStatus(ctx, "Mix waves (H) first to wake the gold wave!", "warn");
            return;
          }
          const ang = Math.atan2(168 - py, px - 465);
          beta = [bMag * Math.cos(ang), bMag * Math.sin(ang)];
          ctx.sfx.tone(280 + ((ang + Math.PI) / (2 * Math.PI)) * 180, 0.04);
          render();
        },
        onEnd: () => {
          if (Math.sqrt(mag2(beta)) >= 1e-6) {
            history.push("Aim");
            render();
          }
        },
      },
    });

    function mix() {
      const nextA = [
        (alpha[0] + beta[0]) / Math.SQRT2,
        (alpha[1] + beta[1]) / Math.SQRT2,
      ];
      const nextB = [
        (alpha[0] - beta[0]) / Math.SQRT2,
        (alpha[1] - beta[1]) / Math.SQRT2,
      ];
      alpha = nextA;
      beta = nextB;
      history.push("H");
      counts = [0, 0];
      ctx.sfx.chime();
      render();
    }

    function turnGold() {
      const rad = (turnDeg * Math.PI) / 180;
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      beta = [beta[0] * c - beta[1] * s, beta[0] * s + beta[1] * c];
      history.push(turnDeg + "°");
      counts = [0, 0];
      ctx.sfx.pop();
      render();
    }

    function peekOnce() {
      const p0 = mag2(alpha);
      const hit = Math.random() < p0 ? 0 : 1;
      counts[hit]++;
      if (hit === 0) {
        alpha = [1, 0];
        beta = [0, 0];
      } else {
        alpha = [0, 0];
        beta = [1, 0];
      }
      history.push("Peek");
      ctx.sfx.win();
      render(hit === 0 ? "Peeked: Blue |0⟩! Now blue is 100% certain." : "Peeked: Gold |1⟩! Now gold is 100% certain.");
    }

    function peek100() {
      const p0 = mag2(alpha);
      counts = [0, 0];
      for (let i = 0; i < 100; i++) counts[Math.random() < p0 ? 0 : 1]++;
      ctx.sfx.whoosh();
      render(`100 fresh copies: ${counts[0]} blue |0⟩, ${counts[1]} gold |1⟩.`);
    }

    function reset() {
      alpha = [1, 0];
      beta = [0, 0];
      counts = [0, 0];
      history = ["|0⟩"];
      ctx.sfx.pop();
      render();
    }

    function render(customStatus = null) {
      drawLayer.replaceChildren();
      probBars.replaceChildren();

      const p0 = clamp(mag2(alpha), 0, 1);
      const p1 = clamp(mag2(beta), 0, 1);
      const dials = [
        { cx: 175, cy: 168, amp: alpha, p: p0, color: "var(--qm-blue)", fill: "var(--qm-blue-fill)", title: "🔵 Blue wave |0⟩", sub: "Tap to Mix (H)" },
        { cx: 465, cy: 168, amp: beta, p: p1, color: "var(--qm-gold-stroke)", fill: "var(--qm-gold-fill)", title: "🟡 Gold wave |1⟩", sub: "Drag tip to turn" },
      ];

      dials.forEach((d, idx) => {
        const rMax = 80;
        const rAmp = rMax * Math.sqrt(d.p);
        const ang = Math.atan2(d.amp[1], d.amp[0]);
        const deg = Math.round((ang * 180) / Math.PI);

        ctx.shape(drawLayer, "circle", {
          cx: d.cx,
          cy: d.cy,
          r: rMax + 10,
          fill: "var(--qm-panel)",
          stroke: "var(--qm-panel-stroke)",
          "stroke-width": 1.6,
        });
        ctx.shape(drawLayer, "circle", {
          cx: d.cx,
          cy: d.cy,
          r: rMax,
          fill: d.p > 1e-6 ? d.fill : "none",
          stroke: idx === 0 && p1 < 1e-6 ? "var(--qm-blue)" : "var(--qm-grid)",
          "stroke-width": idx === 0 && p1 < 1e-6 ? 2.6 : 1.5,
          "stroke-dasharray": idx === 0 && p1 < 1e-6 ? null : "4 4",
        });
        if (d.p > 1e-6) {
          ctx.shape(drawLayer, "circle", {
            cx: d.cx,
            cy: d.cy,
            r: Math.max(8, rAmp),
            fill: "none",
            stroke: d.color,
            "stroke-width": 2.4,
            opacity: 0.75,
          });
          const tx = d.cx + Math.max(14, rAmp) * Math.cos(ang);
          const ty = d.cy - Math.max(14, rAmp) * Math.sin(ang);
          drawArrow(ctx, drawLayer, d.cx, d.cy, tx, ty, d.color, 4.5);
          if (idx === 1) {
            moveHandle(goldHandle, tx, ty, "var(--qm-gold-stroke)");
          }
        } else if (idx === 1) {
          moveHandle(goldHandle, d.cx + rMax, d.cy, "var(--qm-gold-stroke)");
        }

        ctx.shape(drawLayer, "text", {
          x: d.cx,
          y: 34,
          "text-anchor": "middle",
          "font-size": 16,
          "font-weight": 800,
          fill: idx === 0 ? "var(--qm-blue)" : "var(--qm-gold)",
        }, d.title);
        ctx.shape(drawLayer, "text", {
          x: d.cx,
          y: 54,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 700,
          fill: "var(--qm-muted)",
        }, d.p < 1e-6 ? "Quiet wave (0%)" : `${Math.round(d.p * 100)}% chance · ${deg}°`);
        ctx.shape(drawLayer, "text", {
          x: d.cx,
          y: 288,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 700,
          fill: "var(--qm-muted)",
        }, d.sub);

        probBars.append(
          ctx.E("div", { class: "probability-row", "data-state": String(idx) }, [
            ctx.E("span", { text: idx === 0 ? "🔵 Blue |0⟩" : "🟡 Gold |1⟩" }),
            ctx.E("div", { class: "probability-track" }, [
              ctx.E("div", { class: "probability-fill", style: `width:${(d.p * 100).toFixed(1)}%` }),
            ]),
            ctx.E("span", { text: `${Math.round(d.p * 100)}%` }),
          ]),
        );
      });

      ctx.shape(drawLayer, "rect", {
        x: 280,
        y: 146,
        width: 80,
        height: 44,
        rx: 14,
        fill: "var(--qm-panel)",
        stroke: "var(--qm-panel-stroke)",
        "stroke-width": 1.5,
      });
      ctx.shape(drawLayer, "text", {
        x: 320,
        y: 165,
        "text-anchor": "middle",
        "font-size": 12,
        "font-weight": 800,
        fill: "var(--qm-muted)",
      }, "GATE");
      ctx.shape(drawLayer, "text", {
        x: 320,
        y: 183,
        "text-anchor": "middle",
        "font-size": 15,
        "font-weight": 800,
        fill: "var(--qm-ink)",
      }, "H ↔ φ");

      goldHandle.style.display = p1 < 1e-6 ? "none" : "";
      goldHandle.querySelector(".stem-handle-halo")?.classList.toggle("is-pulsing", Math.sqrt(p1) > 0.05);

      addReadout(ctx, [
        ["α (|0⟩)", fmtComplex(alpha[0], alpha[1])],
        ["β (|1⟩)", fmtComplex(beta[0], beta[1])],
        ["P(|0⟩) / P(|1⟩)", `${(p0 * 100).toFixed(0)}% / ${(p1 * 100).toFixed(0)}%`],
        ["Path", history.slice(-5).join(" → ")],
      ]);

      if (customStatus) {
        setStatus(ctx, customStatus, "good");
      } else if (p1 > 0.999) {
        setStatus(ctx, "100% Gold |1⟩! Opposite waves cancelled Blue.", "good");
      } else if (p0 > 0.999 && history.length > 2) {
        setStatus(ctx, "100% Blue |0⟩! Two H mixes brought it back.", "good");
      } else {
        setStatus(ctx, "Mix waves (H), turn Gold 180°, and mix again!", "");
      }
    }

    ctrlRow(ctx, [
      ctx.btn("🌊 Mix waves (H)", mix, { primary: true }),
      ctx.btn("↻ Turn gold wave", turnGold, { className: "qm-btn-amber" }),
    ]);
    const stepChips = ctx.chipGroup(
      [
        [45, "45°"],
        [90, "90°"],
        [180, "180°"],
      ],
      turnDeg,
      (v) => {
        turnDeg = Number(v);
        setStatus(ctx, `Gold turn step set to ${turnDeg}°. Tap Turn gold wave!`, "");
      },
    );
    ctrlRow(ctx, [stepChips]);
    ctrlRow(ctx, [
      ctx.btn("👀 Peek 1", peekOnce, { className: "qm-btn-mint" }),
      ctx.btn("🎲 Peek 100", peek100, { className: "qm-btn-sky" }),
      ctx.btn("↺ Reset to blue", reset, { className: "qm-btn-violet" }),
    ]);

    render();
  }

  // 1.2: Rainbow Photon Steps
  function mountRainbowPhotonSteps(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Rainbow quantized energy steps with draggable marble", "0 0 640 400");
    ctx.stage.append(svg);

    const steps = [
      { n: 1, name: "Red Glow", color: "#be123c", fill: "var(--qm-coral-fill)", ink: "var(--qm-coral-ink)", nm: 650, freq: 330 },
      { n: 2, name: "Gold Glow", color: "#b45309", fill: "var(--qm-gold-fill)", ink: "var(--qm-gold-ink)", nm: 580, freq: 415 },
      { n: 3, name: "Green Glow", color: "#0a5c47", fill: "var(--qm-mint-fill)", ink: "var(--qm-mint-ink)", nm: 520, freq: 523 },
      { n: 4, name: "Violet Glow", color: "#5b21b6", fill: "var(--qm-violet-fill)", ink: "var(--qm-violet-ink)", nm: 410, freq: 660 },
    ];
    let level = 2;
    let emitted = false;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const stepX = (n) => 84 + (n - 1) * 92;
    const stepY = (n) => 332 - n * 62;

    const climbHandle = ctx.handle(handleLayer, stepX(level) + 42, stepY(level) - 20, {
      color: "var(--qm-gold-stroke)",
      r: 14,
      hitR: 26,
      label: "E",
      pulse: true,
      attrs: { "aria-label": "Drag marble up or down quantized stairs" },
      onDrag: {
        onMove: (_px, py) => {
          const snapped = clamp(Math.round((332 - (py + 20)) / 62), 1, 4);
          if (snapped !== level) {
            level = snapped;
            emitted = false;
            ctx.sfx.tone(steps[level - 1].freq, 0.06);
            render();
          }
        },
      },
    });

    function dropPhoton() {
      emitted = true;
      ctx.sfx.chime();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      hitLayer.querySelectorAll(".qm-step-hit").forEach((n) => n.remove());
      drawPanel(ctx, drawLayer);

      ctx.shape(drawLayer, "text", { x: 42, y: 48, "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, "Quantum Energy Stairs (Only Whole Steps!)");

      // Ground floor
      ctx.shape(drawLayer, "line", { x1: 42, y1: 344, x2: 452, y2: 344, stroke: "var(--qm-axis)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "text", { x: 48, y: 364, "font-size": 12, "font-weight": 700, fill: "var(--qm-muted)" }, "Ground n = 0");

      steps.forEach((st) => {
        const x = stepX(st.n);
        const y = stepY(st.n);
        const active = st.n === level;
        ctx.shape(drawLayer, "rect", {
          x,
          y,
          width: 84,
          height: 344 - y,
          rx: 10,
          fill: active ? st.fill : "var(--qm-panel-alt)",
          stroke: active ? st.color : "var(--qm-panel-stroke)",
          "stroke-width": active ? 2.6 : 1.4,
        });
        ctx.shape(drawLayer, "text", {
          x: x + 42,
          y: y + 24,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: active ? st.ink : "var(--qm-muted)",
        }, `Step ${st.n}`);

        const hit = ctx.shape(hitLayer, "rect", {
          x,
          y: y - 24,
          width: 84,
          height: 368 - y,
          fill: "transparent",
          class: "qm-clickable qm-step-hit",
          "aria-label": `Snap to step ${st.n}`,
        });
        hit.addEventListener("click", () => {
          level = st.n;
          emitted = true;
          ctx.sfx.tone(st.freq, 0.08);
          render();
        });
      });

      const cur = steps[level - 1];
      moveHandle(climbHandle, stepX(level) + 42, stepY(level) - 20, cur.color);

      // Right lamp lantern showing emitted photon color
      ctx.shape(drawLayer, "rect", { x: 472, y: 74, width: 130, height: 268, rx: 16, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "circle", { cx: 537, cy: 170, r: 44, fill: emitted ? cur.fill : "var(--qm-panel)", stroke: cur.color, "stroke-width": 3 });
      ctx.shape(drawLayer, "text", { x: 537, y: 176, "text-anchor": "middle", "font-size": 24, fill: cur.ink }, emitted ? "✨" : "💡");
      ctx.shape(drawLayer, "text", { x: 537, y: 244, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: cur.ink }, cur.name);
      ctx.shape(drawLayer, "text", { x: 537, y: 266, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--qm-muted)" }, `${cur.nm} nm`);

      if (emitted) {
        let waveD = `M ${stepX(level) + 64} ${stepY(level) - 10}`;
        for (let i = 1; i <= 14; i++) {
          const wx = lerp(stepX(level) + 64, 492, i / 14);
          const wy = lerp(stepY(level) - 10, 170, i / 14) + Math.sin(i * level * 0.9) * 8;
          waveD += ` L ${wx.toFixed(1)} ${wy.toFixed(1)}`;
        }
        ctx.shape(drawLayer, "path", { d: waveD, fill: "none", stroke: cur.color, "stroke-width": 3, "stroke-linecap": "round" });
      }

      addReadout(ctx, [
        ["Stair Step", `n = ${level} (no half-steps!)`],
        ["Photon Color", `${cur.name} (${cur.nm} nm)`],
        ["Energy Packet", `${level} quantum hop(s)`],
      ]);

      setStatus(ctx, emitted ? `${cur.name} photon released from Step ${level}!` : `On Step ${level}! Tap Drop Photon or climb higher.`, emitted ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        steps.map((s) => [s.n, `Step ${s.n}`]),
        level,
        (v) => {
          level = Number(v);
          emitted = true;
          ctx.sfx.tone(steps[level - 1].freq, 0.08);
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("✨ Drop Photon", dropPhoton, { primary: true }),
      ctx.btn("⬆ Climb +1", () => {
        level = level >= 4 ? 1 : level + 1;
        emitted = false;
        ctx.sfx.tone(steps[level - 1].freq, 0.06);
        render();
      }, { className: "qm-btn-violet" }),
    ]);

    render();
  }

  // 1.3 (PRESERVED Ch.1): Double-Slit Pond Ripples
  function mountDoubleSlitRipples(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Double-slit pond ripples with draggable screen probe", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "2-slits";
    let probeY = 200;
    let hits = [];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const probeHandle = ctx.handle(handleLayer, 492, probeY, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "y",
      pulse: true,
      attrs: { "aria-label": "Drag detector probe along the back screen" },
      onDrag: {
        onMove: (_px, py) => {
          probeY = clamp(Math.round(py), 48, 352);
          const inten = intensityAt(probeY);
          ctx.sfx.tone(220 + inten * 380, 0.04);
          render();
        },
      },
    });

    function intensityAt(y) {
      const dy = y - 200;
      const env = Math.exp(-(dy * dy) / (108 * 108));
      if (mode === "1-slit") return clamp(Math.exp(-(dy * dy) / (86 * 86)), 0, 1);
      if (mode === "which-way") return clamp(0.5 * env, 0, 1);
      const phase = dy * 0.092;
      const c = Math.cos(phase);
      return clamp(env * c * c, 0, 1);
    }

    function firePhotons() {
      let added = 0;
      let guard = 0;
      while (added < 80 && guard < 1200) {
        guard++;
        const ry = 48 + Math.random() * 304;
        if (Math.random() < intensityAt(ry)) {
          hits.push({ x: 500 + Math.random() * 14, y: ry, slit: Math.random() < 0.5 ? 0 : 1 });
          added++;
        }
      }
      if (hits.length > 180) hits = hits.slice(-180);
      ctx.sfx.whoosh();
      render();
    }

    function render() {
      drawLayer.replaceChildren();

      ctx.shape(drawLayer, "rect", {
        x: 22,
        y: 26,
        width: 596,
        height: 348,
        rx: 18,
        fill: "var(--qm-panel)",
        stroke: "var(--qm-panel-stroke)",
        "stroke-width": 1.6,
      });

      ctx.shape(drawLayer, "circle", { cx: 64, cy: 200, r: 14, fill: "var(--qm-blue)" });
      ctx.shape(drawLayer, "text", { x: 64, y: 234, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--qm-muted)" }, "Wave");

      for (let r = 34; r <= 145; r += 28) {
        ctx.shape(drawLayer, "path", {
          d: `M ${(64 + r * 0.55).toFixed(1)} ${(200 - r * 0.83).toFixed(1)} A ${r} ${r} 0 0 1 ${(64 + r * 0.55).toFixed(1)} ${(200 + r * 0.83).toFixed(1)}`,
          fill: "none",
          stroke: "var(--qm-blue)",
          "stroke-width": 2,
          opacity: 0.45,
        });
      }

      const topSlitY = 152;
      const botSlitY = 248;
      if (mode === "1-slit") {
        ctx.shape(drawLayer, "rect", { x: 220, y: 36, width: 10, height: 146, rx: 4, fill: "var(--qm-axis)" });
        ctx.shape(drawLayer, "rect", { x: 220, y: 218, width: 10, height: 146, rx: 4, fill: "var(--qm-axis)" });
      } else {
        ctx.shape(drawLayer, "rect", { x: 220, y: 36, width: 10, height: 102, rx: 4, fill: "var(--qm-axis)" });
        ctx.shape(drawLayer, "rect", { x: 220, y: 166, width: 10, height: 68, rx: 4, fill: "var(--qm-axis)" });
        ctx.shape(drawLayer, "rect", { x: 220, y: 262, width: 10, height: 102, rx: 4, fill: "var(--qm-axis)" });
      }

      const sources = mode === "1-slit" ? [200] : [topSlitY, botSlitY];
      sources.forEach((sy, idx) => {
        const col = mode === "which-way" && idx === 1 ? "var(--qm-gold-stroke)" : "var(--qm-blue)";
        for (let r = 34; r <= 240; r += 34) {
          const arcTopY = Math.max(40, sy - r * 0.72);
          const arcBotY = Math.min(360, sy + r * 0.72);
          const endX = Math.min(482, 230 + r);
          ctx.shape(drawLayer, "path", {
            d: `M ${(230 + r * 0.35).toFixed(1)} ${arcTopY.toFixed(1)} Q ${endX.toFixed(1)} ${sy} ${(230 + r * 0.35).toFixed(1)} ${arcBotY.toFixed(1)}`,
            fill: "none",
            stroke: col,
            "stroke-width": 1.8,
            opacity: mode === "which-way" ? 0.34 : 0.45,
            "stroke-dasharray": mode === "which-way" ? "5 4" : null,
          });
        }
      });

      if (mode === "which-way") {
        ctx.shape(drawLayer, "circle", { cx: 256, cy: topSlitY, r: 13, fill: "var(--qm-coral-fill)", stroke: "var(--qm-coral)", "stroke-width": 2 });
        ctx.shape(drawLayer, "text", { x: 256, y: topSlitY + 5, "text-anchor": "middle", "font-size": 14 }, "👁️");
        ctx.shape(drawLayer, "text", { x: 256, y: 128, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--qm-coral)" }, "Peek!");
      }

      ctx.shape(drawLayer, "line", { x1: 492, y1: 40, x2: 492, y2: 360, stroke: "var(--qm-axis)", "stroke-width": 2.5 });
      let pathD = "M 504 46";
      for (let y = 46; y <= 354; y += 4) {
        const barX = 504 + intensityAt(y) * 94;
        pathD += ` L ${barX.toFixed(1)} ${y}`;
      }
      pathD += " L 504 354 Z";
      ctx.shape(drawLayer, "path", {
        d: pathD,
        fill: mode === "2-slits" ? "var(--qm-mint-fill)" : "var(--qm-blue-fill)",
        stroke: mode === "2-slits" ? "var(--qm-mint)" : "var(--qm-blue)",
        "stroke-width": 2.4,
      });

      for (const h of hits) {
        ctx.shape(drawLayer, "circle", {
          cx: h.x.toFixed(1),
          cy: h.y.toFixed(1),
          r: 2.3,
          fill: mode === "which-way" && h.slit === 1 ? "var(--qm-gold-stroke)" : "var(--qm-ink)",
          opacity: 0.72,
        });
      }

      const val = intensityAt(probeY);
      ctx.shape(drawLayer, "line", {
        x1: 460,
        y1: probeY,
        x2: 604,
        y2: probeY,
        stroke: "var(--qm-gold-stroke)",
        "stroke-width": 2,
        "stroke-dasharray": "4 3",
      });
      moveHandle(probeHandle, 492, probeY, "var(--qm-gold-stroke)");

      ctx.shape(drawLayer, "text", {
        x: 612,
        y: 370,
        "text-anchor": "end",
        "font-size": 12,
        "font-weight": 800,
        fill: "var(--qm-muted)",
      }, mode === "2-slits" ? "Bright & Dark Fringes" : "Smooth Mound (No Fringes)");

      const zone = val > 0.65 ? "Bright peak" : val < 0.12 ? "Dark cancel!" : "Medium ripple";
      addReadout(ctx, [
        ["Slit Setup", mode === "1-slit" ? "1 Slit Open" : mode === "2-slits" ? "2 Slits (Interference)" : "Which-Way Peek ON"],
        ["Probe Position", `y = ${Math.round(200 - probeY)} px`],
        ["Brightness", `${Math.round(val * 100)}% (${zone})`, val < 0.12 ? "var(--qm-coral)" : "var(--qm-mint)"],
        ["Photon Dots", String(hits.length)],
      ]);

      if (mode === "2-slits" && val < 0.1) {
        setStatus(ctx, "Dark fringe! Ripples from both slits cancel here.", "good");
      } else if (mode === "which-way") {
        setStatus(ctx, "Peeking at which slit broke the fringes!", "warn");
      } else {
        setStatus(ctx, "Drag probe y along the screen or switch slits!", "");
      }
    }

    const modeChips = ctx.chipGroup(
      [
        ["1-slit", "1 Slit"],
        ["2-slits", "2 Slits"],
        ["which-way", "Which-Way Detector"],
      ],
      mode,
      (v) => {
        mode = v;
        hits = [];
        render();
      },
    );
    ctrlRow(ctx, [modeChips]);
    ctrlRow(ctx, [
      ctx.btn("🔥 Fire Photons", firePhotons, { primary: true }),
      ctx.btn("↺ Clear Dots", () => {
        hits = [];
        ctx.sfx.pop();
        render();
      }, { className: "qm-btn-sky" }),
    ]);

    render();
  }

  // 1.4: Peek-a-Boo Box Detector
  function mountPeekabooBox(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Two peek-a-boo boxes sharing one glowing quantum firefly", "0 0 640 400");
    ctx.stage.append(svg);

    let pLeft = 0.5;
    let foundBox = null; // null | "L" | "R"
    let tally = { L: 0, R: 0 };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitLayer = ctx.shape(svg, "g", {});

    const splitHandle = ctx.handle(hitLayer, 320, 82, {
      color: "var(--qm-violet)",
      r: 13,
      hitR: 26,
      label: "↔",
      pulse: true,
      attrs: { "aria-label": "Drag wave balance between left and right box" },
      onDrag: {
        onMove: (px) => {
          pLeft = clamp(1 - (px - 180) / 280, 0.05, 0.95);
          foundBox = null;
          ctx.sfx.tone(260 + pLeft * 200, 0.04);
          render();
        },
      },
    });

    for (const [bx, side] of [[110, "L"], [390, "R"]]) {
      const boxHit = ctx.shape(hitLayer, "rect", {
        x: bx,
        y: 150,
        width: 140,
        height: 150,
        rx: 18,
        fill: "transparent",
        class: "qm-clickable",
        "aria-label": `Peek inside ${side === "L" ? "Left" : "Right"} box`,
      });
      boxHit.addEventListener("click", () => peek());
    }

    function peek() {
      foundBox = Math.random() < pLeft ? "L" : "R";
      tally[foundBox]++;
      ctx.sfx.win();
      render();
    }

    function resetWave() {
      foundBox = null;
      ctx.sfx.pop();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      // Balance slider track
      ctx.shape(drawLayer, "line", { x1: 180, y1: 82, x2: 460, y2: 82, stroke: "var(--qm-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "text", { x: 168, y: 86, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-blue)" }, `${Math.round(pLeft * 100)}% Left`);
      ctx.shape(drawLayer, "text", { x: 472, y: 86, "text-anchor": "start", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-gold)" }, `${Math.round((1 - pLeft) * 100)}% Right`);
      const hx = 180 + (1 - pLeft) * 280;
      moveHandle(splitHandle, hx, 82, "var(--qm-violet)");

      // Connecting wave cloud when unpeeked
      if (!foundBox) {
        let waveD = "M 180 220";
        for (let i = 1; i <= 20; i++) {
          const wx = lerp(180, 460, i / 20);
          const wy = 220 + Math.sin(i * 1.1) * 16;
          waveD += ` L ${wx.toFixed(1)} ${wy.toFixed(1)}`;
        }
        ctx.shape(drawLayer, "path", { d: waveD, fill: "none", stroke: "var(--qm-violet)", "stroke-width": 3.5, "stroke-dasharray": "6 4" });
      }

      const boxes = [
        { side: "L", x: 110, label: "Left Box", prob: pLeft, col: "var(--qm-blue)", fill: "var(--qm-blue-fill)", ink: "var(--qm-blue-ink)" },
        { side: "R", x: 390, label: "Right Box", prob: 1 - pLeft, col: "var(--qm-gold-stroke)", fill: "var(--qm-gold-fill)", ink: "var(--qm-gold-ink)" },
      ];

      boxes.forEach((b) => {
        const hasFirefly = foundBox === b.side;
        const empty = foundBox && foundBox !== b.side;
        ctx.shape(drawLayer, "rect", {
          x: b.x,
          y: 152,
          width: 140,
          height: 144,
          rx: 18,
          fill: hasFirefly ? b.fill : empty ? "var(--qm-panel-alt)" : "var(--qm-violet-fill)",
          stroke: hasFirefly ? b.col : empty ? "var(--qm-grid)" : "var(--qm-violet)",
          "stroke-width": hasFirefly ? 3.2 : 2,
          opacity: empty ? 0.65 : 1,
        });
        ctx.shape(drawLayer, "text", {
          x: b.x + 70,
          y: 184,
          "text-anchor": "middle",
          "font-size": 14,
          "font-weight": 800,
          fill: hasFirefly ? b.ink : "var(--qm-ink)",
        }, b.label);
        ctx.shape(drawLayer, "text", {
          x: b.x + 70,
          y: 236,
          "text-anchor": "middle",
          "font-size": 30,
          fill: b.ink,
        }, hasFirefly ? "✨" : empty ? "—" : "📦");
        ctx.shape(drawLayer, "text", {
          x: b.x + 70,
          y: 278,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: "var(--qm-muted)",
        }, hasFirefly ? "Found Here!" : empty ? "Empty!" : `${Math.round(b.prob * 100)}% cloud`);
      });

      ctx.shape(drawLayer, "text", { x: 320, y: 344, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-ink)" },
        `Peeks: Left ${tally.L} · Right ${tally.R}`,
      );

      addReadout(ctx, [
        ["Cloud Balance", `${Math.round(pLeft * 100)}% L / ${Math.round((1 - pLeft) * 100)}% R`],
        ["Box State", foundBox ? `Collapsed in ${foundBox === "L" ? "Left" : "Right"}` : "In Both Boxes (Wave)"],
        ["Score Tally", `L: ${tally.L} · R: ${tally.R}`],
      ]);

      setStatus(ctx, foundBox ? `Pop! Firefly chose the ${foundBox === "L" ? "Left" : "Right"} box when you peeked!` : "Tap a box to peek—or slide the cloud balance!", foundBox ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.btn("👀 Peek Inside!", peek, { primary: true }),
      ctx.btn("✨ Hide Again", resetWave, { className: "qm-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🎲 Peek 20×", () => {
        for (let i = 0; i < 19; i++) tally[Math.random() < pLeft ? "L" : "R"]++;
        peek();
      }, { className: "qm-btn-sky" }),
      ctx.btn("↺ Clear Score", () => {
        tally = { L: 0, R: 0 };
        resetWave();
      }, { className: "qm-btn-mint" }),
    ]);

    render();
  }

  // 1.5: Standing Jump-Rope Modes
  function mountStandingJumpRope(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Standing jump-rope wave modes between two posts", "0 0 640 400");
    ctx.stage.append(svg);

    let freq = 2.0;
    let phase = 0;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const speedHandle = ctx.handle(handleLayer, 260, 74, {
      color: "var(--qm-mint)",
      r: 13,
      hitR: 26,
      label: "f",
      pulse: true,
      attrs: { "aria-label": "Drag jump-rope wiggle speed" },
      onDrag: {
        onMove: (px) => {
          freq = clamp(0.6 + ((px - 100) / 440) * 3.8, 0.6, 4.4);
          const nearest = Math.round(freq);
          if (Math.abs(freq - nearest) < 0.09) freq = nearest;
          ctx.sfx.tone(180 + freq * 90, 0.03);
          render();
        },
      },
    });

    function drawRope() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      // Speed slider bar at top
      ctx.shape(drawLayer, "line", { x1: 100, y1: 74, x2: 540, y2: 74, stroke: "var(--qm-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      for (const n of [1, 2, 3, 4]) {
        const nx = 100 + ((n - 0.6) / 3.8) * 440;
        ctx.shape(drawLayer, "circle", { cx: nx, cy: 74, r: 6, fill: "var(--qm-blue-fill)", stroke: "var(--qm-blue)", "stroke-width": 1.6 });
        ctx.shape(drawLayer, "text", { x: nx, y: 50, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--qm-blue)" }, `${n} loop${n > 1 ? "s" : ""}`);
      }
      const hx = 100 + ((freq - 0.6) / 3.8) * 440;
      moveHandle(speedHandle, hx, 74, "var(--qm-mint)");

      // Posts at x=76 and x=564
      const x0 = 76;
      const x1 = 564;
      const cy = 228;
      ctx.shape(drawLayer, "line", { x1: x0, y1: 132, x2: x0, y2: 324, stroke: "var(--qm-axis)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: x1, y1: 132, x2: x1, y2: 324, stroke: "var(--qm-axis)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: x0, y1: cy, x2: x1, y2: cy, stroke: "var(--qm-grid)", "stroke-width": 1.4, "stroke-dasharray": "4 4" });

      const nearest = clamp(Math.round(freq), 1, 4);
      const detune = Math.abs(freq - nearest);
      const resonant = detune < 0.14;
      const amp = resonant ? 82 : clamp(18 / (detune + 0.22), 14, 52);

      // Envelope + live oscillating rope
      let dTop = `M ${x0} ${cy}`;
      let dBot = `M ${x0} ${cy}`;
      let dWave = `M ${x0} ${cy}`;
      const pts = 72;
      for (let i = 1; i <= pts; i++) {
        const u = i / pts;
        const x = lerp(x0, x1, u);
        const env = Math.sin(freq * Math.PI * u) * (resonant ? 1 : 0.72);
        const yEnv = amp * Math.abs(env);
        const yCur = amp * Math.sin(freq * Math.PI * u) * Math.cos(phase);
        dTop += ` L ${x.toFixed(1)} ${(cy - yEnv).toFixed(1)}`;
        dBot += ` L ${x.toFixed(1)} ${(cy + yEnv).toFixed(1)}`;
        dWave += ` L ${x.toFixed(1)} ${(cy - yCur).toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dTop, fill: "none", stroke: resonant ? "var(--qm-mint)" : "var(--qm-muted)", "stroke-width": 1.8, "stroke-dasharray": "4 4", opacity: 0.6 });
      ctx.shape(drawLayer, "path", { d: dBot, fill: "none", stroke: resonant ? "var(--qm-mint)" : "var(--qm-muted)", "stroke-width": 1.8, "stroke-dasharray": "4 4", opacity: 0.6 });
      ctx.shape(drawLayer, "path", { d: dWave, fill: "none", stroke: resonant ? "var(--qm-blue)" : "var(--qm-gold-stroke)", "stroke-width": 4.5, "stroke-linecap": "round" });

      if (resonant) {
        for (let k = 0; k <= nearest; k++) {
          const nx = lerp(x0, x1, k / nearest);
          ctx.shape(drawLayer, "circle", { cx: nx, cy, r: 6.5, fill: "var(--qm-coral)" });
        }
      }

      ctx.shape(drawLayer, "text", { x: 320, y: 356, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: resonant ? "var(--qm-mint)" : "var(--qm-gold)" },
        resonant ? `Steady Standing Mode n = ${nearest}! (${nearest + 1} quiet pinch knots)` : `Wobbly speed ${fmt(freq, 2)} — aim for a whole number (1, 2, 3, 4)!`,
      );
    }

    function render() {
      drawRope();
      const nearest = clamp(Math.round(freq), 1, 4);
      const resonant = Math.abs(freq - nearest) < 0.14;
      addReadout(ctx, [
        ["Wiggle Speed", fmt(freq, 2)],
        ["Rope Mode", resonant ? `${nearest} bright loop${nearest > 1 ? "s" : ""}` : "Fuzzy (Off-beat)", resonant ? "var(--qm-mint)" : "var(--qm-gold)"],
        ["Quiet Knots (Nodes)", resonant ? String(nearest + 1) : "Shifting"],
      ]);
      setStatus(ctx, resonant ? `Harmony! Mode n = ${nearest} locks into steady loops.` : "Slide speed f to 1, 2, 3, or 4 to catch a steady wave!", resonant ? "good" : "");
    }

    if (C.rafLoop) {
      C.rafLoop(ctx, (dt) => {
        phase += dt * (3 + freq * 2.2);
        drawRope();
      });
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [1, "1 Loop"],
          [2, "2 Loops"],
          [3, "3 Loops"],
          [4, "4 Loops"],
        ],
        Math.round(freq),
        (v) => {
          freq = Number(v);
          ctx.sfx.chime();
          render();
        },
      ),
    ]);

    render();
  }

  // 1.6: Color-Filter Sunglasses (Malus!)
  function mountColorFilterSunglasses(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Polarized sunbeam passing through rotatable sunglasses", "0 0 640 400");
    ctx.stage.append(svg);

    let thetaDeg = 30;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 320;
    const cy = 178;
    const R = 74;

    const tiltHandle = ctx.handle(handleLayer, cx + R * Math.sin((thetaDeg * Math.PI) / 180), cy - R * Math.cos((thetaDeg * Math.PI) / 180), {
      color: "var(--qm-gold-stroke)",
      r: 13,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag sunglasses angle theta" },
      onDrag: {
        onMove: (px, py) => {
          const deg = Math.round((Math.atan2(px - cx, cy - py) * 180) / Math.PI);
          thetaDeg = clamp(Math.abs(deg), 0, 90);
          ctx.sfx.tone(240 + Math.cos((thetaDeg * Math.PI) / 180) ** 2 * 260, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const rad = (thetaDeg * Math.PI) / 180;
      const trans = Math.cos(rad) ** 2;

      // Incoming beam (vertical polarization 0°)
      ctx.shape(drawLayer, "circle", { cx: 74, cy, r: 26, fill: "var(--qm-gold-fill)", stroke: "var(--qm-gold-stroke)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "text", { x: 74, y: cy + 8, "text-anchor": "middle", "font-size": 24 }, "☀️");
      ctx.shape(drawLayer, "line", { x1: 104, y1: cy, x2: 244, y2: cy, stroke: "var(--qm-gold-stroke)", "stroke-width": 14, opacity: 0.85 });
      drawArrow(ctx, drawLayer, 162, cy + 28, 162, cy - 28, "var(--qm-blue)", 3.5);
      ctx.shape(drawLayer, "text", { x: 162, y: cy + 48, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--qm-blue)" }, "Up-Down Wave");

      // Outgoing beam scaled by Malus cos^2(theta)
      ctx.shape(drawLayer, "line", {
        x1: 396,
        y1: cy,
        x2: 530,
        y2: cy,
        stroke: trans > 0.02 ? "var(--qm-mint)" : "var(--qm-grid)",
        "stroke-width": Math.max(2, 14 * Math.sqrt(trans)),
        opacity: clamp(0.2 + trans * 0.8, 0.2, 1),
      });

      // Output star/eye receiver
      ctx.shape(drawLayer, "circle", {
        cx: 562,
        cy,
        r: 30,
        fill: trans > 0.1 ? "var(--qm-mint-fill)" : "var(--qm-panel-alt)",
        stroke: trans > 0.1 ? "var(--qm-mint)" : "var(--qm-grid)",
        "stroke-width": 2.4,
      });
      ctx.shape(drawLayer, "text", { x: 562, y: cy + 6, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, `${Math.round(trans * 100)}%`);

      // Sunglasses lens at center
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--qm-blue-fill)", stroke: "var(--qm-blue)", "stroke-width": 3 });
      const dx = Math.sin(rad);
      const dy = -Math.cos(rad);
      for (let off = -42; off <= 42; off += 21) {
        const px = -dy * off;
        const py = dx * off;
        const span = Math.sqrt(Math.max(80, (R - 10) ** 2 - off * off));
        ctx.shape(drawLayer, "line", {
          x1: (cx + px - dx * span).toFixed(1),
          y1: (cy + py - dy * span).toFixed(1),
          x2: (cx + px + dx * span).toFixed(1),
          y2: (cy + py + dy * span).toFixed(1),
          stroke: "var(--qm-blue)",
          "stroke-width": 2.4,
          opacity: 0.55,
        });
      }
      ctx.shape(drawLayer, "line", {
        x1: (cx - dx * (R - 8)).toFixed(1),
        y1: (cy - dy * (R - 8)).toFixed(1),
        x2: (cx + dx * (R - 8)).toFixed(1),
        y2: (cy + dy * (R - 8)).toFixed(1),
        stroke: "var(--qm-gold-stroke)",
        "stroke-width": 4.5,
        "stroke-linecap": "round",
      });

      const hx = cx + R * Math.sin(rad);
      const hy = cy - R * Math.cos(rad);
      moveHandle(tiltHandle, hx, hy, "var(--qm-gold-stroke)");

      // Brightness bar at bottom
      ctx.shape(drawLayer, "rect", { x: 80, y: 300, width: 480, height: 50, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 100, y: 330, "font-size": 13.5, "font-weight": 800, fill: "var(--qm-ink)" }, `Sunlight Passing Through: ${Math.round(trans * 100)}%`);
      ctx.shape(drawLayer, "rect", { x: 320, y: 315, width: 220, height: 20, rx: 10, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)" });
      if (trans > 0.005) {
        ctx.shape(drawLayer, "rect", { x: 320, y: 315, width: Math.max(4, 220 * trans), height: 20, rx: 10, fill: "var(--qm-mint)" });
      }

      addReadout(ctx, [
        ["Sunglasses Tilt θ", `${thetaDeg}°`],
        ["Brightness cos²θ", `${Math.round(trans * 100)}%`, trans > 0.1 ? "var(--qm-mint)" : "var(--qm-coral)"],
        ["Blocked Shade", `${Math.round((1 - trans) * 100)}%`],
      ]);

      setStatus(ctx, thetaDeg === 90 ? "90° crossed! Sunglasses block 100% of glare." : thetaDeg === 0 ? "0° lined up! Full light zips right through." : `Tilted ${thetaDeg}°: ${Math.round(trans * 100)}% light gets through!`, thetaDeg === 90 || thetaDeg === 0 ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0, "0° Open"],
          [30, "30°"],
          [45, "45° Half"],
          [60, "60°"],
          [90, "90° Shade"],
        ],
        thetaDeg,
        (v) => {
          thetaDeg = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  // 1.7: Magic Teleport Coin Pair (Twin Spinners)
  function mountMagicTwinPair(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Two entangled twin gift boxes sharing matching star or moon outcomes", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "same"; // "same" | "opp"
    let tiltDeg = 0; // tilt angle between analyzers -> P(same) = cos^2(tilt) or sin^2(tilt)
    let leftOut = null;
    let rightOut = null;
    let streak = 0;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitLayer = ctx.shape(svg, "g", {});

    const tiltHandle = ctx.handle(hitLayer, 320, 74, {
      color: "var(--qm-violet)",
      r: 13,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag twin box alignment angle" },
      onDrag: {
        onMove: (px) => {
          tiltDeg = clamp(Math.round(((px - 170) / 300) * 90), 0, 90);
          leftOut = rightOut = null;
          ctx.sfx.tone(260 + (1 - tiltDeg / 90) * 200, 0.04);
          render();
        },
      },
    });

    for (const bx of [86, 404]) {
      const hit = ctx.shape(hitLayer, "rect", {
        x: bx,
        y: 136,
        width: 150,
        height: 156,
        rx: 18,
        fill: "transparent",
        class: "qm-clickable",
        "aria-label": "Tap box to open twin pair",
      });
      hit.addEventListener("click", openTwin);
    }

    function openTwin() {
      const a = Math.random() < 0.5 ? "★" : "☽";
      const matchProb = mode === "same" ? Math.cos((tiltDeg * Math.PI) / 180) ** 2 : Math.sin((tiltDeg * Math.PI) / 180) ** 2;
      const same = Math.random() < matchProb;
      leftOut = a;
      rightOut = same ? a : a === "★" ? "☽" : "★";
      if (same) streak++;
      else streak = 0;
      ctx.sfx.win();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      ctx.shape(drawLayer, "line", { x1: 170, y1: 74, x2: 470, y2: 74, stroke: "var(--qm-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "text", { x: 156, y: 78, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--qm-muted)" }, "0°");
      ctx.shape(drawLayer, "text", { x: 484, y: 78, "text-anchor": "start", "font-size": 12, "font-weight": 800, fill: "var(--qm-muted)" }, "90°");
      moveHandle(tiltHandle, 170 + (tiltDeg / 90) * 300, 74, "var(--qm-violet)");

      // Sparkle bridge
      ctx.shape(drawLayer, "line", {
        x1: 236,
        y1: 214,
        x2: 404,
        y2: 214,
        stroke: leftOut ? "var(--qm-mint)" : "var(--qm-violet)",
        "stroke-width": 3.5,
        "stroke-dasharray": leftOut ? "6 4" : null,
      });
      ctx.shape(drawLayer, "text", { x: 320, y: 198, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-violet)" }, mode === "same" ? "Twin Match Magic" : "Twin Opposite Magic");

      const cards = [
        { x: 86, title: "Box A", val: leftOut },
        { x: 404, title: "Box B", val: rightOut },
      ];
      for (const c of cards) {
        const isStar = c.val === "★";
        const col = !c.val ? "var(--qm-violet)" : isStar ? "var(--qm-gold-stroke)" : "var(--qm-blue)";
        const fill = !c.val ? "var(--qm-violet-fill)" : isStar ? "var(--qm-gold-fill)" : "var(--qm-blue-fill)";
        const ink = !c.val ? "var(--qm-violet-ink)" : isStar ? "var(--qm-gold-ink)" : "var(--qm-blue-ink)";
        ctx.shape(drawLayer, "rect", { x: c.x, y: 136, width: 150, height: 156, rx: 18, fill, stroke: col, "stroke-width": 3 });
        ctx.shape(drawLayer, "text", { x: c.x + 75, y: 168, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, c.title);
        ctx.shape(drawLayer, "text", { x: c.x + 75, y: 234, "text-anchor": "middle", "font-size": 40, fill: ink }, c.val || "🎁");
        ctx.shape(drawLayer, "text", { x: c.x + 75, y: 274, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: ink }, c.val ? (isStar ? "Star!" : "Moon!") : "Spinning…");
      }

      const matchPct = Math.round((mode === "same" ? Math.cos((tiltDeg * Math.PI) / 180) ** 2 : Math.sin((tiltDeg * Math.PI) / 180) ** 2) * 100);
      ctx.shape(drawLayer, "text", { x: 320, y: 344, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-ink)" },
        `Twin Match Chance: ${matchPct}% · Match Streak: ${streak}`,
      );

      addReadout(ctx, [
        ["Twin Link", mode === "same" ? "Same Twins" : "Opposite Twins"],
        ["Tilt Angle θ", `${tiltDeg}° (${matchPct}% match)`],
        ["Box A / Box B", leftOut ? `${leftOut} / ${rightOut}` : "Hidden Spin"],
      ]);

      setStatus(ctx, leftOut ? `Opened ${leftOut} & ${rightOut}! Twin magic linked them instantly.` : "Tap either gift box to snap both twins at once!", leftOut ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["same", "Same Twins"],
          ["opp", "Opposite Twins"],
        ],
        mode,
        (v) => {
          mode = v;
          leftOut = rightOut = null;
          streak = 0;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🎁 Open Twin Boxes", openTwin, { primary: true }),
      ctx.btn("↺ Wrap Fresh Pair", () => {
        leftOut = rightOut = null;
        ctx.sfx.pop();
        render();
      }, { className: "qm-btn-sky" }),
    ]);

    render();
  }

  // 1.8: Bouncy Wall Tunnel
  function mountBouncyWallTunnel(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Quantum bouncy ball tunneling through a thin jelly wall", "0 0 640 400");
    ctx.stage.append(svg);

    let ballE = 0.55; // fraction of barrier height V0=1
    let wallW = 28; // px width 14..78
    let lastOutcome = null; // null | "tunnel" | "bounce"

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const wallX = 310;
    const floorY = 324;
    const wallTop = 104;

    const eHandle = ctx.handle(handleLayer, 64, floorY - ballE * 200, {
      color: "var(--qm-blue)",
      r: 13,
      hitR: 26,
      label: "E",
      pulse: true,
      attrs: { "aria-label": "Drag ball jump height E" },
      onDrag: {
        onMove: (_px, py) => {
          ballE = clamp((floorY - py) / 200, 0.15, 1.15);
          lastOutcome = null;
          ctx.sfx.tone(220 + ballE * 260, 0.04);
          render();
        },
      },
    });

    const wHandle = ctx.handle(handleLayer, wallX + wallW, 134, {
      color: "var(--qm-coral)",
      r: 12,
      hitR: 26,
      label: "W",
      pulse: false,
      attrs: { "aria-label": "Drag jelly wall thickness" },
      onDrag: {
        onMove: (px) => {
          wallW = clamp(Math.round(px - wallX), 14, 86);
          lastOutcome = null;
          ctx.sfx.tone(360 - wallW * 2, 0.04);
          render();
        },
      },
    });

    function tunnelProb() {
      if (ballE >= 1.0) return 0.96;
      const kappa = Math.sqrt(Math.max(0.02, 1 - ballE));
      return clamp(Math.exp(-0.075 * wallW * kappa), 0.01, 0.95);
    }

    function launch() {
      const p = tunnelProb();
      lastOutcome = Math.random() < p ? "tunnel" : "bounce";
      if (lastOutcome === "tunnel") ctx.sfx.win();
      else ctx.sfx.boing();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const p = tunnelProb();
      const by = floorY - ballE * 200;

      // Floor
      ctx.shape(drawLayer, "line", { x1: 42, y1: floorY, x2: 598, y2: floorY, stroke: "var(--qm-axis)", "stroke-width": 2.5 });

      // Jelly wall
      ctx.shape(drawLayer, "rect", {
        x: wallX,
        y: wallTop,
        width: wallW,
        height: floorY - wallTop,
        rx: 8,
        fill: "var(--qm-coral-fill)",
        stroke: "var(--qm-coral)",
        "stroke-width": 2.4,
      });
      ctx.shape(drawLayer, "text", { x: wallX + wallW / 2, y: 90, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-coral)" }, `Wall (${wallW} nm)`);

      // Wave entering, decaying inside wall, and emerging on right
      let waveL = `M 84 ${by.toFixed(1)}`;
      for (let x = 84; x <= wallX; x += 6) {
        const y = by + Math.sin((x - 84) * 0.14) * 16;
        waveL += ` L ${x} ${y.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: waveL, fill: "none", stroke: "var(--qm-blue)", "stroke-width": 3.2 });

      // Decay inside wall
      const decayPts = `M ${wallX} ${(by - 16).toFixed(1)} L ${wallX + wallW} ${(by - 16 * Math.sqrt(p)).toFixed(1)}`;
      ctx.shape(drawLayer, "path", { d: decayPts, fill: "none", stroke: "var(--qm-violet)", "stroke-width": 2.5, "stroke-dasharray": "4 3" });

      // Emergent ripple on right
      const ampR = 16 * Math.sqrt(p);
      let waveR = `M ${wallX + wallW} ${by.toFixed(1)}`;
      for (let x = wallX + wallW; x <= 576; x += 6) {
        const y = by + Math.sin((x - wallX) * 0.14) * ampR;
        waveR += ` L ${x} ${y.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: waveR, fill: "none", stroke: "var(--qm-mint)", "stroke-width": Math.max(1.8, 3.2 * Math.sqrt(p)), opacity: clamp(0.25 + Math.sqrt(p), 0.25, 1) });

      // Ball position
      const ballCx = lastOutcome === "tunnel" ? 520 : lastOutcome === "bounce" ? 210 : 136;
      ctx.shape(drawLayer, "circle", { cx: ballCx, cy: by, r: 16, fill: lastOutcome === "tunnel" ? "var(--qm-mint-fill)" : "var(--qm-blue-fill)", stroke: lastOutcome === "tunnel" ? "var(--qm-mint)" : "var(--qm-blue)", "stroke-width": 3 });
      ctx.shape(drawLayer, "text", { x: ballCx, y: by + 6, "text-anchor": "middle", "font-size": 16 }, "🏀");

      ctx.shape(drawLayer, "line", { x1: 64, y1: 92, x2: 64, y2: floorY, stroke: "var(--qm-grid)", "stroke-width": 4, "stroke-linecap": "round" });
      moveHandle(eHandle, 64, by, "var(--qm-blue)");
      moveHandle(wHandle, wallX + wallW, 134, "var(--qm-coral)");

      addReadout(ctx, [
        ["Ball Height / Wall", `${Math.round(ballE * 100)}% of wall`],
        ["Jelly Thickness", `${wallW} nm`],
        ["Tunnel Chance", `${(p * 100).toFixed(1)}%`, "var(--qm-mint)"],
        ["Last Bounce", lastOutcome === "tunnel" ? "Sneaked Through!" : lastOutcome === "bounce" ? "Bounced Back" : "Ready"],
      ]);

      setStatus(ctx, lastOutcome === "tunnel" ? "Whoosh! Quantum wave sneaked right through the wall!" : lastOutcome === "bounce" ? "Boing! Try making the jelly wall thinner or jumping higher." : "Drag E (height) & W (wall width), then launch!", lastOutcome === "tunnel" ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.btn("🚀 Launch Ball", launch, { primary: true }),
      ctx.btn("Thin Wall", () => { wallW = 16; lastOutcome = null; ctx.sfx.pop(); render(); }, { className: "qm-btn-mint" }),
      ctx.btn("Thick Wall", () => { wallW = 74; lastOutcome = null; ctx.sfx.pop(); render(); }, { className: "qm-btn-amber" }),
    ]);

    render();
  }

  const unit1Chapters = [
    {
      id: "coin-vs-wave-mix",
      tier: "3-6",
      icon: "✨",
      title: "Mix Waves & Quantum Coin",
      prompt: "Mix the blue and gold waves! Turn the gold arrow halfway around and mix again to see blue disappear.",
      speech: {
        en: "Mix the blue and gold waves! Turn the gold wave one hundred eighty degrees, then mix again to make blue cancel out.",
        fr: "Mélange les vagues bleue et dorée ! Tourne la vague dorée d'un demi-tour, puis mélange encore pour annuler le bleu.",
        zh: "把蓝色波浪和金色波浪混在一起！把金色波浪转半圈，再混一次，看看蓝色怎样互相抵消。",
        yue: "將藍色波浪同金色波浪溝埋一齊！將金色波浪轉半圈，再溝多一次，睇下藍色點樣互相抵銷。",
      },
      biggerIdea: {
        summary: "A gentle coin only lands heads or tails, but a tiny quantum wave carries both blue and gold arrows at once. When opposite arrows meet, they hush each other into silence!",
        formula: "H = (1/√2)[[1, 1], [1, -1]],  H|0⟩ = (|0⟩+|1⟩)/√2,  P(|0⟩)=|α|², P(|1⟩)=|β|²",
        note: "Two Hadamard mixes (H, H) return 100% |0⟩; adding a 180° phase flip (H, Z, H) lands 100% on |1⟩.",
      },
      mount: mountCoinVsWaveMix,
    },
    {
      id: "rainbow-photon-steps",
      tier: "3-6",
      icon: "🌈",
      title: "Rainbow Photon Steps",
      prompt: "Climb the marble up whole energy steps! Notice it never stops between steps—each drop shines one pure color!",
      speech: {
        en: "Drag the marble up the rainbow energy stairs! Quantum steps only allow whole stairs, and dropping down shines one pure photon color.",
        fr: "Fais grimper la bille sur les marches arc-en-ciel ! Elle ne s'arrête jamais entre deux marches et libère une couleur pure.",
        zh: "把小球沿着彩虹能量台阶往上拖！量子台阶不允许停在半格，落下来就会发出一束纯色光子。",
        yue: "將粒波仔沿住彩虹能量樓梯向上拖！量子樓梯唔可以停喺半級，跌落嚟就會放出一粒純色光子。",
      },
      biggerIdea: {
        summary: "Tiny atoms live on invisible staircases rather than smooth ramps. Jumping down one big stair releases a bright violet hop; a smaller step glows warm red!",
        formula: "E_n ∈ {E₁, E₂, E₃, E₄},  ΔE = hν = hc/λ",
        note: "Discrete energy levels are why neon signs and stars glow in sharp, pure colors instead of muddy smears.",
      },
      mount: mountRainbowPhotonSteps,
    },
    {
      id: "double-slit-ripples",
      tier: "3-6",
      icon: "🌊",
      title: "Double-Slit Pond Ripples",
      prompt: "Open two pond slits to see bright and dark stripes—then turn on the peek detector and watch them vanish!",
      speech: {
        en: "Open two pond slits to watch ripples make bright and dark stripes, then peek at which slit to see the stripes vanish.",
        fr: "Ouvre deux fentes dans l'étang pour voir des franges claires et sombres, puis regarde par quelle fente passe l'onde.",
        zh: "打开两个池塘小缝，看波纹画出明暗条纹；再打开偷看探测器，看条纹怎样消失。",
        yue: "打開兩個池塘小縫，睇波紋畫出光暗條紋；再開著偷睇探測器，睇條紋點樣消失。",
      },
      biggerIdea: {
        summary: "Two ripples from two slits race across the pond. Where crest meets crest, a bright spot glows; where crest meets trough, the water goes flat and dark!",
        formula: "I(y) ∝ cos²(Δφ/2) (2 slits coherent) vs  I₁(y) + I₂(y) (which-way measured)",
        note: "Gaining which-path information entangles the particle with the detector and destroys the relative phase.",
      },
      mount: mountDoubleSlitRipples,
    },
    {
      id: "peekaboo-box-detector",
      tier: "3-6",
      icon: "📦",
      title: "Peek-a-Boo Box Detector",
      prompt: "Slide the cloud between two boxes, then tap a box to peek! Before you look, the firefly wave lives in both.",
      speech: {
        en: "Slide the glowing cloud between left and right boxes, then peek inside to see the quantum firefly snap into one box!",
        fr: "Glisse le nuage lumineux entre les deux boîtes, puis regarde dedans pour voir la luciole choisir une seule boîte !",
        zh: "拖动两个盒子之间的发光云雾，再打开盒子偷看，小萤火虫会立刻落进其中一个盒子里！",
        yue: "拖動兩個盒之間嘅發光雲霧，再打開盒偷睇，小螢火蟲會即刻跳入其中一個盒入面！",
      },
      biggerIdea: {
        summary: "While nobody peeks, the quantum firefly spreads like a gentle mist across both boxes at once. The instant a detector peeks, it must pick one cozy home!",
        formula: "|ψ⟩ = √p_L |L⟩ + √p_R |R⟩  →  Measurement projects to |L⟩ or |R⟩",
        note: "Superposition describes a single coherent state over multiple outcomes until projective measurement collapses it.",
      },
      mount: mountPeekabooBox,
    },
    {
      id: "standing-jump-rope-modes",
      tier: "3-6",
      icon: "🪢",
      title: "Standing Jump-Rope Modes",
      prompt: "Slide the wiggle speed f until the jump rope locks into 1, 2, 3, or 4 big steady loops with quiet knots!",
      speech: {
        en: "Slide the wiggle speed until the jump rope locks into one, two, three, or four steady loops with quiet pinched knots.",
        fr: "Ajuste la vitesse jusqu'à ce que la corde à sauter forme une, deux, trois ou quatre grandes boucles stables !",
        zh: "滑动摆动速度，直到跳绳锁定成一、二、三或四个稳定大波浪，中间还有静止的绳结！",
        yue: "滑動擺動速度，直到跳繩鎖定成一、二、三或者四個穩定大波浪，中間仲有唔郁嘅繩結！",
      },
      biggerIdea: {
        summary: "Because both ends of the rope are tied tight, only special wiggle speeds fit cleanly between the posts! Electrons inside atoms lock into standing waves the very same way.",
        formula: "λ_n = 2L/n,  f_n = n f₁  (n = 1, 2, 3, …)",
        note: "Boundary conditions quantize allowed spatial modes: half-integer waves destructively cancel against the fixed endpoints.",
      },
      mount: mountStandingJumpRope,
    },
    {
      id: "color-filter-sunglasses",
      tier: "3-6",
      icon: "🕶️",
      title: "Color-Filter Sunglasses",
      prompt: "Twist the sunglasses handle θ from 0° to 90° and watch the sunbeam smoothly dim down to total shade!",
      speech: {
        en: "Twist the sunglasses angle from zero to ninety degrees and watch how much polarized sunlight sneaks through.",
        fr: "Fais pivoter les lunettes de soleil de zéro à quatre-vingt-dix degrés et observe la lumière diminuer doucement.",
        zh: "把墨镜角度从零度转到九十度，看看偏振阳光怎样慢慢变暗直到完全遮住。",
        yue: "將太陽眼鏡角度由零度轉到九十度，睇下偏振陽光點樣慢慢變暗直到完全遮住。",
      },
      biggerIdea: {
        summary: "Sunglasses have tiny invisible stripes! When the stripes line up with the light wiggle, light breezes through; twist them sideways and the waves bounce away.",
        formula: "I(θ) = I₀ cos²(θ)  (Malus's Law)",
        note: "Each photon passes with probability cos²(θ) and emerges freshly polarized along the filter angle θ.",
      },
      mount: mountColorFilterSunglasses,
    },
    {
      id: "magic-teleport-coin-pair",
      tier: "3-6",
      icon: "🔗",
      title: "Magic Twin Spinners",
      prompt: "Open either twin gift box! Even across the room, both spinners match stars or moons every time when aligned.",
      speech: {
        en: "Open either twin gift box to see both entangled spinners land on matching stars or moons across the garden!",
        fr: "Ouvre l'une des boîtes jumelles pour voir les deux étoiles ou lunes s'accorder instantanément à distance !",
        zh: "打开任意一个双胞胎礼盒！即使隔着花园，配对好的星星和月亮也会同时停在一致的结果上。",
        yue: "打開任何一個孖生禮盒！就算隔住成個花園，配對好嘅星星同月亮都會同時停喺一致嘅結果。",
      },
      biggerIdea: {
        summary: "Neither box knows whether it is Star or Moon ahead of time—yet because they were born as quantum twins, opening one instantly settles its partner too!",
        formula: "P(match | θ) = cos²(θ) for |Φ⁺⟩,  sin²(θ) for |Ψ⁺⟩",
        note: "Tilt angle θ smoothly reduces classical correlation along cos²(θ), foreshadowing Bell's inequality.",
      },
      mount: mountMagicTwinPair,
    },
    {
      id: "bouncy-wall-tunnel",
      tier: "3-6",
      icon: "🏀",
      title: "Bouncy Wall Tunnel",
      prompt: "Drag the ball's jump height E and the jelly wall's width W—then launch to watch waves sneak right through!",
      speech: {
        en: "Drag the ball height E and jelly wall width W, then launch to watch a quantum wave tunnel through a thin wall!",
        fr: "Glisse la hauteur E et l'épaisseur du mur W, puis lance la balle pour voir l'onde traverser un mur mince !",
        zh: "拖动弹跳高度 E 和果冻墙厚度 W，发射小球，看量子波怎样悄悄穿过薄薄的果冻墙！",
        yue: "拖動彈跳高度 E 同啫喱牆厚度 W，發射波仔，睇量子波點樣悄悄穿過薄薄嘅啫喱牆！",
      },
      biggerIdea: {
        summary: "A normal basketball can never hop over a wall taller than its jump. A tiny quantum wave shrinks gently inside a thin jelly wall and wakes up on the other side!",
        formula: "T ≈ exp(−2κW),  κ = √(2m(V₀ − E))/ℏ",
        note: "Exponential tunneling transmission governs radioactive alpha decay, flash memory, and scanning tunneling microscopes.",
      },
      mount: mountBouncyWallTunnel,
    },
  ];

  window.BabyQuantumUnit1Chapters = unit1Chapters;

  // =========================================================================
  // 8-UNIT MANIFEST (68 Distinct Chapters across 3-6 .. PhD + Extra)
  // =========================================================================
  const units = [
    {
      id: "u1-quantum-playground",
      level: "3-6",
      course: "Early Quantum",
      title: "Unit 1 · Quantum Toybox",
      shortTitle: "Unit 1 · Toybox",
      icon: "✨",
      isExtra: false,
      script: "units/u1-quantum-playground.js",
      chapters: unit1Chapters.map((c) => ({
        id: c.id,
        tier: c.tier,
        icon: c.icon,
        title: c.title,
        prompt: c.prompt,
        formula: c.biggerIdea.formula,
      })),
    },
    {
      id: "u2-wave-quanta",
      level: "7-12",
      course: "Wave Quanta",
      title: "Unit 2 · Waves, Clouds & Jumps",
      shortTitle: "Unit 2 · Quanta",
      icon: "🎯",
      isExtra: false,
      script: "units/u2-wave-quanta.js",
      chapters: [
        { id: "probability-amplitudes", tier: "7-12", icon: "🎯", title: "Amplitudes Add Before Squaring", prompt: "Spin Path B's arrow φ so the two arrows add tip-to-tail—watch them reach 4× brightness or cancel to zero!", formula: "P = |α + βe^{iφ}|²" },
        { id: "quantized-stair-step-energy", tier: "7-12", icon: "📶", title: "Quantized Stair-Step Energy", prompt: "Slide the energy level between classical smooth ramps and quantum rungs to emit exact photon hops!", formula: "ΔE = E_m − E_n = hν" },
        { id: "atomic-neon-spectra", tier: "7-12", icon: "🎆", title: "Discrete Atomic Neon Spectra", prompt: "Switch elements and drag the electron between orbits to light up each atom's unique spectral barcode!", formula: "1/λ = R_∞ (1/n₁² − 1/n₂²)" },
        { id: "polarizer-paradox", tier: "7-12", icon: "🕶️", title: "Three-Polarizer Paradox", prompt: "Crossed 0° and 90° sunglasses block every drop of light—slide a 45° filter between them and light streams out!", formula: "I_out = 0.5 cos²θ sin²θ" },
        { id: "born-probability-clouds", tier: "7-12", icon: "☁️", title: "Born Probability Clouds", prompt: "Drag the shell probe ring across 1s, 2s, and 2p electron clouds to see where the dot density peaks!", formula: "P(r) = 4πr²|ψ(r)|²" },
        { id: "heisenberg-squish-tradeoff", tier: "7-12", icon: "⚖️", title: "Heisenberg Squish Trade-Off", prompt: "Squeeze the position packet tighter—watch momentum arrows spread wider so Δx·Δp stays above ℏ/2!", formula: "σ_x σ_p ≥ ℏ/2" },
        { id: "stern-gerlach-magnet-split", tier: "7-12", icon: "🧲", title: "Stern-Gerlach Magnet Split", prompt: "Rotate the second magnet angle θ to split silver atoms into two crisp spin spots instead of a smear!", formula: "P(↑) = cos²(θ/2)" },
        { id: "quantum-tunneling-barrier", tier: "7-12", icon: "🧱", title: "Quantum Tunneling Barrier", prompt: "Drag barrier height V₀ and width L to watch exponential decay inside the wall and live tunneling odds!", formula: "T ≈ 1 / (1 + (V₀²sinh²κL)/(4E(V₀−E)))" },
      ],
    },
    {
      id: "u3-quantum-foundations",
      level: "hs",
      course: "Quantum Foundations",
      title: "Unit 3 · Photons, Bohr & Qubits",
      shortTitle: "Unit 3 · Foundations",
      icon: "⚛️",
      isExtra: false,
      script: "units/u3-quantum-foundations.js",
      chapters: [
        { id: "photoelectric-threshold", tier: "hs", icon: "💡", title: "Photoelectric Threshold hν − φ", prompt: "Slide light frequency ν across the cutoff threshold—below ν₀ zero electrons escape, no matter the brightness!", formula: "K_max = hν − φ" },
        { id: "de-broglie-wavelength", tier: "hs", icon: "〰️", title: "de Broglie Wavelength λ = h/p", prompt: "Drag momentum p to stretch matter waves and wrap an integer number of wavelengths around a Bohr ring!", formula: "λ = h / p" },
        { id: "bohr-hydrogen-balmer", tier: "hs", icon: "⚛️", title: "Bohr Orbits & Balmer Lines", prompt: "Drag initial and final orbit numbers n_i → n_f on the Bohr atom to compute Lyman, Balmer, and Paschen colors!", formula: "E_n = −13.6 eV / n²" },
        { id: "particle-in-a-box-1d", tier: "hs", icon: "📦", title: "1D Particle-in-a-Box Nodes", prompt: "Drag box width L and pick quantum number n to inspect standing nodes, |ψ_n|², and n²/L² energy scaling!", formula: "ψ_n(x) = √(2/L) sin(nπx/L)" },
        { id: "bloch-sphere-explorer", tier: "hs", icon: "🌐", title: "Bloch Sphere Explorer", prompt: "Drag ψ anywhere around the 3D Bloch globe to watch ⟨X⟩, ⟨Y⟩, and ⟨Z⟩ tilt, then measure in Z or X!", formula: "|ψ⟩ = cos(θ/2)|0⟩ + e^{iφ}sin(θ/2)|1⟩" },
        { id: "quantum-gates-x-z-h", tier: "hs", icon: "🎛️", title: "1-Qubit Gates: X, Z, H, S", prompt: "Tap X, Z, H, and S gates to flip amplitudes and twist phases, or drag the purple relative phase dial.", formula: "H = (X + Z)/√2" },
        { id: "born-rule-normalization", tier: "hs", icon: "📐", title: "Born Rule |α|² + |β|² = 1", prompt: "Drag the quantum vector on the unit circle to see automatic normalization, probabilities, and 100-shot flips!", formula: "|α|² + |β|² = 1" },
        { id: "mach-zehnder-interferometer", tier: "hs", icon: "💎", title: "Mach-Zehnder Interferometer", prompt: "Slide the phase crystal φ to steer 100% of photons into D₀ or D₁—then block one arm to break the magic.", formula: "P(D₀) = cos²(φ/2)" },
        { id: "bell-entanglement-pairs", tier: "hs", icon: "🔗", title: "Bell Entangled Pairs", prompt: "Measure Alice's qubit and watch Bob's distant twin snap into step 100% of the time—even light-years away!", formula: "|Φ⁺⟩ = (|00⟩ + |11⟩)/√2" },
      ],
    },
    {
      id: "u4-wave-mechanics",
      level: "ug",
      course: "Wave Mechanics",
      title: "Unit 4 · Schrödinger & Operators",
      shortTitle: "Unit 4 · Wave Mech",
      icon: "🌊",
      isExtra: false,
      script: "units/u4-wave-mechanics.js",
      chapters: [
        { id: "tdse-schrodinger-packet", tier: "ug", icon: "🌊", title: "Time-Dependent Schrödinger Packet", prompt: "Drag initial momentum k₀ and launch a normalized Gaussian wavepacket against wells and barriers!", formula: "iℏ ∂ψ/∂t = [−(ℏ²/2m)∂²/∂x² + V(x)]ψ" },
        { id: "harmonic-oscillator-hermite", tier: "ug", icon: "🔔", title: "Harmonic Oscillator Ladder a, a†", prompt: "Tap ladder operators a† and a to climb Hermite eigenstates ψ_n(x) and watch tunneling beyond turning points!", formula: "E_n = ℏω(n + ½)" },
        { id: "dirac-braket-hilbert", tier: "ug", icon: "📐", title: "Bra-Ket Dirac Inner Product", prompt: "Drag |ψ⟩ and |φ⟩ in Hilbert space to measure ⟨φ|ψ⟩, overlap probability |⟨φ|ψ⟩|², and orthogonality!", formula: "⟨φ|ψ⟩ = Σ φ_i* ψ_i" },
        { id: "commutators-robertson-uncertainty", tier: "ug", icon: "⚖️", title: "Commutators [x,p]=iℏ & Robertson", prompt: "Drag state angle θ or packet width σ to compare uncertainty area ΔA·ΔB against ½|⟨[A,B]⟩|!", formula: "ΔA ΔB ≥ ½|⟨[A,B]⟩|" },
        { id: "angular-momentum-harmonics", tier: "ug", icon: "🌐", title: "Angular Momentum L², L_z & Y_ℓ^m", prompt: "Pick (ℓ, m) and drag the polar angle probe θ to inspect spherical harmonic lobes and L_z cone quantization!", formula: "L²Y_ℓ^m = ℏ²ℓ(ℓ+1)Y_ℓ^m" },
        { id: "hydrogen-radial-orbitals", tier: "ug", icon: "⚛️", title: "Hydrogen Radial Orbitals R_{nℓ}", prompt: "Drag radial probe r in Bohr radii a₀ across 1s–3d orbitals to locate radial nodes n − ℓ − 1 and peak radius!", formula: "P_{nℓ}(r) = r²|R_{nℓ}(r)|²" },
        { id: "pauli-spin-larmor", tier: "ug", icon: "🧭", title: "Pauli Spin-1/2 & Larmor Precession", prompt: "Drag magnetic field tilt and strength B to steer spin-1/2 Larmor precession around the Bloch sphere!", formula: "H = −γ B·S = −(ℏω_L/2) σ_n" },
        { id: "variational-ground-bound", tier: "ug", icon: "⛰️", title: "Variational Ground-State Bound", prompt: "Drag trial width α of e^{−αx²} to minimize ⟨H⟩ = ⟨T⟩ + ⟨V⟩ and squeeze down toward exact ground energy E₀!", formula: "E_trial(α) = ⟨ψ(α)|H|ψ(α)⟩ ≥ E₀" },
        { id: "wkb-tunneling-transmission", tier: "ug", icon: "🧱", title: "WKB Tunneling Transmission", prompt: "Drag particle energy E below curved barriers to measure turning points x₁, x₂ and WKB action suppression!", formula: "T_WKB ≈ exp(−2∫√(2m(V−E))/ℏ dx)" },
      ],
    },
    {
      id: "u5-quantum-info-algo",
      level: "ms",
      course: "Quantum Information",
      title: "Unit 5 · Density Matrices & Algorithms",
      shortTitle: "Unit 5 · Info & Algo",
      icon: "🌀",
      isExtra: false,
      script: "units/u5-quantum-info-algo.js",
      chapters: [
        { id: "density-matrix-purity", tier: "ms", icon: "🎯", title: "Density Matrices ρ & Purity", prompt: "Drag state vector r inside the Bloch disk to watch mixedness shrink coherences ρ₀₁ and lower Tr(ρ²)!", formula: "Tr(ρ²) = ½(1 + |r|²)" },
        { id: "partial-trace-entanglement", tier: "ms", icon: "🔗", title: "Partial Trace & Entropy S(ρ_A)", prompt: "Drag Schmidt angle θ of cosθ|00⟩ + sinθ|11⟩ to watch reduced matrix ρ_A and entanglement entropy peak at 1 bit!", formula: "S(ρ_A) = −Tr(ρ_A log₂ ρ_A)" },
        { id: "bell-chsh-game", tier: "ms", icon: "🎲", title: "Bell CHSH 2√2 Correlation", prompt: "Drag Alice and Bob's analyzer angles to break Bell's classical ceiling 2.0 and hit Tsirelson's 2√2!", formula: "|S| ≤ 2 (classical) vs 2√2 (quantum)" },
        { id: "qft-phase-estimation", tier: "ms", icon: "🌀", title: "QFT & Phase Estimation", prompt: "Drag hidden eigenphase φ around the unit circle and increase precision qubits m to sharpen the QFT peak!", formula: "QFT|x⟩ = N^{-1/2} Σ e^{2πixk/N}|k⟩" },
        { id: "grover-amplitude-amp", tier: "ms", icon: "🔍", title: "Grover Search Amplification", prompt: "Flip the secret item's sign with the Oracle, then reflect everyone around the mean μ to tower toward 100%!", formula: "k_opt ≈ (π/4)√N" },
        { id: "deutsch-jozsa-oracle", tier: "ms", icon: "⚡", title: "Deutsch-Jozsa One-Shot Oracle", prompt: "Hide any constant or balanced rule inside U_f and discover which kind it is in just ONE quantum query!", formula: "U_f(|+⟩|−⟩) → |f(0)⊕f(1)⟩" },
        { id: "shor-period-finding", tier: "ms", icon: "🌊", title: "Shor Period-Finding Wave", prompt: "Pick modulus N and base a, then scan the QFT modular wave peaks to extract period r and factor N!", formula: "a^r ≡ 1 (mod N) → gcd(a^{r/2}±1, N)" },
        { id: "coherent-glauber-states", tier: "ms", icon: "🎈", title: "Harmonic Coherent States |α⟩", prompt: "Drag complex amplitude α in phase space to watch the Poisson photon distribution shift while ΔxΔp stays minimal!", formula: "P(n) = e^{−|α|²}|α|^{2n}/n!" },
        { id: "fermi-golden-rabi", tier: "ms", icon: "📡", title: "Fermi's Golden Rule & Rabi Flops", prompt: "Drag detuning Δ and drive Ω to compare coherent Rabi flops against golden-rule continuum decay!", formula: "Γ = (2π/ℏ)|V_fi|²ρ(E)" },
      ],
    },
    {
      id: "u6-open-systems-qec",
      level: "ms",
      course: "Open Systems & QEC",
      title: "Unit 6 · Decoherence, QEC & Bands",
      shortTitle: "Unit 6 · QEC & Open",
      icon: "🛡️",
      isExtra: false,
      script: "units/u6-open-systems-qec.js",
      chapters: [
        { id: "kraus-cptp-channels", tier: "ms", icon: "💧", title: "Kraus CPTP Decoherence Channels", prompt: "Drag noise strength p across Bit-Flip, Dephasing, and Amplitude-Damping channels to deform the Bloch ball!", formula: "ℰ(ρ) = Σ K_k ρ K_k†" },
        { id: "lindblad-open-dynamics", tier: "ms", icon: "⏳", title: "Lindblad Open Quantum Dynamics", prompt: "Drag relaxation γ₁ and dephasing γ_φ rates to watch a qubit spiral smoothly into thermal equilibrium!", formula: "ρ̇ = −i[H,ρ] + Σ γ_k 𝒟[L_k]ρ" },
        { id: "bit-flip-error-code", tier: "phd", icon: "🛡️", title: "3-Qubit & Shor Error Codes", prompt: "Spread one qubit across redundant rails, inject noise, and heal bit or phase flips via syndromes without peeking!", formula: "Syndromes (Z₀Z₁, Z₁Z₂) & 9-qubit Shor" },
        { id: "surface-code-toric", tier: "phd", icon: "🕸️", title: "Surface Code Toric Stabilizers", prompt: "Tap lattice edges to inject X/Z errors, watch e/m anyon syndromes pop at endpoints, and pair-match to heal!", formula: "A_v = Π X_e,  B_p = Π Z_e" },
        { id: "adiabatic-landau-zener", tier: "ms", icon: "🔀", title: "Adiabatic & Landau-Zener Crossings", prompt: "Drag sweep speed v and minimum gap Δ to see when a quantum state tracks the ground curve or jumps across!", formula: "P_LZ = exp(−πΔ² / 2ℏv)" },
        { id: "berry-geometric-phase", tier: "phd", icon: "🧭", title: "Berry Geometric Phase Loop", prompt: "Drag cone angle θ on the parameter sphere to sweep a closed loop and measure geometric phase γ = −Ω/2!", formula: "γ = ∮ i⟨n|∇_R n⟩·dR = −Ω/2" },
        { id: "tight-binding-dirac-cones", tier: "phd", icon: "💎", title: "Tight-Binding Bands & Dirac Cones", prompt: "Drag hopping ratio t₂/t₁ and momentum k across the Brillouin zone to watch band gaps close into Dirac cones!", formula: "E(k) = ±√(t₁² + t₂² + 2t₁t₂cos k)" },
        { id: "second-quantization-fock", tier: "ms", icon: "🎭", title: "Fock Space: Bosons vs Fermions", prompt: "Add particles into modes to test Pauli exclusion and watch Hong-Ou-Mandel bosonic bunching at a beamsplitter!", formula: "[a, a†] = 1  vs  {c, c†} = 1" },
      ],
    },
    {
      id: "u7-quantum-frontiers",
      level: "phd",
      course: "Quantum Frontiers",
      title: "Unit 7 · Path Integrals & Topology",
      shortTitle: "Unit 7 · Frontiers",
      icon: "🔬",
      isExtra: false,
      script: "units/u7-quantum-frontiers.js",
      chapters: [
        { id: "feynman-path-integral-phasors", tier: "phd", icon: "🌀", title: "Feynman Path Integral Phasors", prompt: "Bend the trial trajectory away from the classical path to watch quantum phasors e^{iS/ℏ} spin and cancel!", formula: "K = ∫ 𝒟x exp(iS[x]/ℏ)" },
        { id: "quantum-hall-chern-edge", tier: "phd", icon: "⚡", title: "Quantum Hall Chern & Edge States", prompt: "Drag Fermi energy E_F across quantized Landau levels to step Hall plateaus σ_xy = νe²/h and light edge lanes!", formula: "σ_xy = C · e²/h" },
        { id: "majorana-kitaev-chain", tier: "phd", icon: "🔗", title: "Majorana Modes & Kitaev Chain", prompt: "Drag chemical potential μ past |μ| = 2t to split bulk fermions into paired chains with zero-energy edge Majoranas!", formula: "H = −μΣc†c − tΣc†c + ΔΣ(c_j c_{j+1} + h.c.)" },
        { id: "mps-bond-dimension", tier: "phd", icon: "🧶", title: "Matrix Product States & Bond χ", prompt: "Drag bond dimension χ and cut position on an entangled chain to compare O(Nχ²) MPS compression vs 2^N!", formula: "|ψ⟩ = Σ Tr(A^{s₁}…A^{s_N})|s₁…s_N⟩" },
        { id: "quantum-zeno-weak-meas", tier: "phd", icon: "⏱️", title: "Quantum Zeno & Weak Measurement", prompt: "Drag measurement pulse count N to freeze a rotating qubit in |0⟩ via frequent checks (watched pot effect)!", formula: "P_0(T) = cos^{2N}(π/2N) → 1" },
        { id: "holevo-channel-capacity", tier: "phd", icon: "📡", title: "Holevo Bound & Channel Capacity", prompt: "Drag overlap angle θ between signal states |ψ₀⟩ and |ψ₁⟩ to compute Holevo capacity χ vs Helstrom error!", formula: "χ(ℰ) = S(ρ) − Σ p_i S(ρ_i) ≤ 1 bit" },
        { id: "kitaev-honeycomb-braiding", tier: "phd", icon: "🪢", title: "Kitaev Braiding & Anyon Phase", prompt: "Drag an e-anyon around an m-anyon or another e-anyon to observe topological braiding phase (−1 vs +1)!", formula: "R_{em}² = −1  (Abelian mutual semion)" },
        { id: "quantum-fisher-metrology", tier: "phd", icon: "🔬", title: "Quantum Fisher & 1/N Metrology", prompt: "Drag qubit number N and switch Product vs GHZ NOON states to compare 1/√N Shot-Noise vs 1/N Heisenberg bounds!", formula: "Δφ ≥ 1/√(F_Q) = 1/N (Heisenberg)" },
      ],
    },
    {
      id: "u8-quantum-extra",
      level: "phd",
      course: "Extra Material · Quantum Tech",
      title: "Unit 8 · Extra Material: Devices & Challenges",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-quantum-extra.js",
      chapters: [
        { id: "bb84-quantum-key", tier: "ms", isExtra: true, icon: "🔐", title: "BB84 Quantum Key & Eve", prompt: "Send 12 random Z/X photons to build a secret key—then turn on Eve the spy and catch her ~25% error trail!", formula: "QBER_Eve = 25% on sifted bits" },
        { id: "mri-spin-echo", tier: "ug", isExtra: true, icon: "🏥", title: "MRI Nuclear Spin Echo", prompt: "Let proton spins fan out in an uneven magnet, then trigger the 180° π-pulse to refocus a crisp spin echo!", formula: "π/2 → τ → π → τ (Spin Echo)" },
        { id: "flash-memory-tunneling", tier: "hs", isExtra: true, icon: "💾", title: "Flash Memory Fowler-Nordheim", prompt: "Drag gate voltage V_g to tilt the oxide barrier into a thin triangle so electrons tunnel onto the floating gate!", formula: "J ∝ E² exp(−B/E)" },
        { id: "quantum-dot-led-confinement", tier: "3-6", isExtra: true, icon: "🌈", title: "Quantum Dot & LED Color Box", prompt: "Squeeze the tiny crystal box from 7 nm down to 2 nm—smaller boxes make higher jumps and bluer LED light!", formula: "E_gap(L) ≈ E_bulk + h²/(8m*L²)" },
        { id: "laser-population-inversion", tier: "7-12", isExtra: true, icon: "🔦", title: "Laser Population Inversion", prompt: "Drag pump power to lift atoms into the upper level (N₂ > N₁), then spark a marching chain of identical photons!", formula: "Gain > Loss when N₂ > N₁" },
        { id: "bell-chsh-challenge-lab", tier: "ug", isExtra: true, icon: "🏆", title: "Challenge: Beat Bell's 2.0 Bound", prompt: "Hunt for the magic four angles (a, a', b, b') that beat classical limit 2.0 and unlock the 2.828 Tsirelson trophy!", formula: "Target: S > 2.000 (max 2.828)" },
        { id: "quantum-teleportation-circuit", tier: "ms", isExtra: true, icon: "🛰️", title: "Quantum Teleportation Circuit", prompt: "Dial any secret state |ψ⟩ for Alice, step through Bell entanglement and 2 classical bits, and rebuild |ψ⟩ at Bob!", formula: "|ψ⟩_A|Φ⁺⟩_{AB} → (m₁,m₂) → Z^{m₁}X^{m₂}|ψ⟩_B" },
        { id: "solar-cell-exciton-bandgap", tier: "hs", isExtra: true, icon: "☀️", title: "Solar-Cell Exciton Bandgap", prompt: "Drag semiconductor bandgap E_g across the sunlight spectrum to balance missed photons vs wasted thermal heat!", formula: "η_SQ(1.34 eV) ≈ 33.7%" },
        { id: "atomic-clock-ramsey", tier: "phd", isExtra: true, icon: "⏱️", title: "Atomic Clock Ramsey Fringes", prompt: "Drag microwave detuning δ and free time T between two π/2 pulses to lock onto the sharp central clock fringe!", formula: "P₁(δ) ≈ cos²(δT/2), Δν ≈ 1/(2T)" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "quantum",
    title: "Quantum Physics · Quantum Garden",
    icon: "✨",
    subtitle: "68 interactive labs from quantum toys to topological frontiers.",
    help: "Drag handles on the stage, mix waves, explore Schrödinger packets, test Bell inequalities, and repair quantum errors across 8 units.",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
