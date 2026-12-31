/* Quantum Physics · Quantum Garden — 12 interactive chapters from Ages 3–6 to PhD. */
(() => {
  const S = window.StemStudio;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const fmt = (v, d = 2) => {
    if (!Number.isFinite(v)) return "0.00";
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  };
  const fmtSigned = (v, d = 2) => {
    if (!Number.isFinite(v)) return "+0.00";
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return (n < 0 ? "−" : "+") + Math.abs(n).toFixed(d);
  };
  const fmtComplex = (re, im, d = 2) => {
    const r = Math.abs(re) < 1e-9 ? 0 : re;
    const i = Math.abs(im) < 1e-9 ? 0 : im;
    return `${fmt(r, d)} ${i < 0 ? "−" : "+"} ${fmt(Math.abs(i), d)}i`;
  };
  const mag2 = (z) => z[0] * z[0] + z[1] * z[1];
  const cAdd = (a, b) => [a[0] + b[0], a[1] + b[1]];
  const cSub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const cMul = (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];

  function wrapCtx(ctx) {
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--qm-ink)", ...(attrs || {}) } : attrs,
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
    const row = ctx.E("div", { class: "qm-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function drawArrow(ctx, parent, x1, y1, x2, y2, color, width = 4, dash = null) {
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

  // 1. 3-6: Mix Waves & Quantum Coin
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
          stroke: "var(--qm-grid)",
          "stroke-width": 1.5,
          "stroke-dasharray": "4 4",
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
          moveHandle(goldHandle, d.cx + rMax, d.cy, "var(--qm-muted)");
        }

        ctx.shape(drawLayer, "text", {
          x: d.cx,
          y: 34,
          "text-anchor": "middle",
          "font-size": 16,
          "font-weight": 800,
          fill: d.color,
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

      // Center mix connector badge
      ctx.shape(drawLayer, "rect", {
        x: 282,
        y: 146,
        width: 76,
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

      goldHandle.style.opacity = p1 < 1e-6 ? "0.45" : "1";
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

  // 2. 3-6: Double-Slit Pond Ripples
  function mountDoubleSlitRipples(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Double-slit pond ripples with draggable screen probe", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "2-slits"; // "1-slit" | "2-slits" | "which-way"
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
      if (mode === "1-slit") {
        return clamp(Math.exp(-(dy * dy) / (86 * 86)), 0, 1);
      }
      if (mode === "which-way") {
        return clamp(0.5 * env, 0, 1);
      }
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
          hits.push({
            x: 500 + Math.random() * 14,
            y: ry,
            slit: Math.random() < 0.5 ? 0 : 1,
          });
          added++;
        }
      }
      if (hits.length > 180) hits = hits.slice(-180);
      ctx.sfx.whoosh();
      render();
    }

    function render() {
      drawLayer.replaceChildren();

      // Pond water basin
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

      // Source emitter on left
      ctx.shape(drawLayer, "circle", {
        cx: 64,
        cy: 200,
        r: 14,
        fill: "var(--qm-blue)",
      });
      ctx.shape(drawLayer, "text", {
        x: 64,
        y: 234,
        "text-anchor": "middle",
        "font-size": 12,
        "font-weight": 800,
        fill: "var(--qm-muted)",
      }, "Wave");

      // Incoming concentric wavefronts
      for (let r = 34; r <= 145; r += 28) {
        ctx.shape(drawLayer, "path", {
          d: `M ${(64 + r * 0.55).toFixed(1)} ${(200 - r * 0.83).toFixed(1)} A ${r} ${r} 0 0 1 ${(64 + r * 0.55).toFixed(1)} ${(200 + r * 0.83).toFixed(1)}`,
          fill: "none",
          stroke: "var(--qm-blue)",
          "stroke-width": 2,
          opacity: 0.45,
        });
      }

      // Slit wall at x = 224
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

      // Ripples after the slits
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

      // Intensity pattern curve along back screen (x = 505..602)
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

      // Photon dot hits
      for (const h of hits) {
        ctx.shape(drawLayer, "circle", {
          cx: h.x.toFixed(1),
          cy: h.y.toFixed(1),
          r: 2.3,
          fill: mode === "which-way" && h.slit === 1 ? "var(--qm-gold-stroke)" : "var(--qm-ink)",
          opacity: 0.72,
        });
      }

      // Probe indicator line & brightness readout at probeY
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

  // 3. 7-12: Amplitudes Add Before Squaring
  function mountProbabilityAmplitudes(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Two quantum path arrows adding tip-to-tail before squaring", "0 0 640 400");
    ctx.stage.append(svg);

    let phiDeg = 0; // Phase of Path B relative to Path A
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bDialCx = 148;
    const bDialCy = 298;
    const bR = 46;

    const phiHandle = ctx.handle(handleLayer, bDialCx + bR, bDialCy, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "φ",
      pulse: true,
      attrs: { "aria-label": "Drag phase arrow phi of Path B" },
      onDrag: {
        onMove: (px, py) => {
          const deg = Math.round((Math.atan2(bDialCy - py, px - bDialCx) * 180) / Math.PI);
          phiDeg = ((deg % 360) + 360) % 360;
          ctx.sfx.tone(240 + (1 + Math.cos((phiDeg * Math.PI) / 180)) * 160, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const phi = (phiDeg * Math.PI) / 180;
      const a = [0.5, 0];
      const b = [0.5 * Math.cos(phi), 0.5 * Math.sin(phi)];
      const sum = cAdd(a, b);
      const pQuantum = clamp(mag2(sum), 0, 1);
      const pClassical = mag2(a) + mag2(b); // 0.25 + 0.25 = 0.50

      // Left cards: Path A & Path B
      const leftCards = [
        { cx: 148, cy: 114, title: "Path A (α = 0.50)", vec: a, deg: 0, col: "var(--qm-blue)", fill: "var(--qm-blue-fill)" },
        { cx: bDialCx, cy: bDialCy, title: `Path B (φ = ${phiDeg}°)`, vec: b, deg: phiDeg, col: "var(--qm-gold-stroke)", fill: "var(--qm-gold-fill)" },
      ];
      leftCards.forEach((c, idx) => {
        ctx.shape(drawLayer, "rect", {
          x: 24,
          y: idx === 0 ? 22 : 196,
          width: 246,
          height: 170,
          rx: 16,
          fill: "var(--qm-panel)",
          stroke: "var(--qm-panel-stroke)",
          "stroke-width": 1.5,
        });
        ctx.shape(drawLayer, "text", {
          x: c.cx,
          y: idx === 0 ? 45 : 219,
          "text-anchor": "middle",
          "font-size": 14,
          "font-weight": 800,
          fill: c.col,
        }, c.title);
        ctx.shape(drawLayer, "circle", {
          cx: c.cx,
          cy: c.cy,
          r: bR,
          fill: c.fill,
          stroke: "var(--qm-grid)",
          "stroke-width": 1.5,
        });
        const ang = (c.deg * Math.PI) / 180;
        const tx = c.cx + bR * Math.cos(ang);
        const ty = c.cy - bR * Math.sin(ang);
        drawArrow(ctx, drawLayer, c.cx, c.cy, tx, ty, c.col, 4.5);
        if (idx === 1) moveHandle(phiHandle, tx, ty, "var(--qm-gold-stroke)");
      });

      // Right card: Tip-to-Tail Sum & Probability Comparison
      ctx.shape(drawLayer, "rect", {
        x: 288,
        y: 22,
        width: 328,
        height: 344,
        rx: 16,
        fill: "var(--qm-panel)",
        stroke: "var(--qm-panel-stroke)",
        "stroke-width": 1.5,
      });
      ctx.shape(drawLayer, "text", {
        x: 452,
        y: 46,
        "text-anchor": "middle",
        "font-size": 15,
        "font-weight": 800,
        fill: "var(--qm-ink)",
      }, "Add Arrows First: α + βe^{iφ}");

      const sc = 110;
      const sx0 = 452 - 55;
      const sy0 = 152;
      ctx.shape(drawLayer, "circle", {
        cx: 452,
        cy: sy0,
        r: sc * 0.92,
        fill: "none",
        stroke: "var(--qm-grid)",
        "stroke-width": 1.4,
        "stroke-dasharray": "4 4",
      });
      const ax = sx0 + a[0] * sc;
      const ay = sy0 - a[1] * sc;
      const bx = ax + b[0] * sc;
      const by = ay - b[1] * sc;
      drawArrow(ctx, drawLayer, sx0, sy0, ax, ay, "var(--qm-blue)", 4);
      drawArrow(ctx, drawLayer, ax, ay, bx, by, "var(--qm-gold-stroke)", 4);
      if (Math.hypot(bx - sx0, by - sy0) > 4) {
        drawArrow(ctx, drawLayer, sx0, sy0, bx, by, "var(--qm-mint)", 5);
      } else {
        ctx.shape(drawLayer, "circle", { cx: sx0, cy: sy0, r: 7, fill: "var(--qm-coral)" });
      }

      // Probability bars at bottom of right panel
      const barX = 316;
      const barMaxW = 220;
      ctx.shape(drawLayer, "text", { x: barX, y: 266, "font-size": 12.5, "font-weight": 800, fill: "var(--qm-mint)" }, `Quantum |α + β|² = ${(pQuantum * 100).toFixed(0)}% (${(pQuantum / 0.25).toFixed(1)}× single)`);
      ctx.shape(drawLayer, "rect", { x: barX, y: 274, width: barMaxW, height: 18, rx: 9, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "rect", { x: barX, y: 274, width: Math.max(2, barMaxW * pQuantum), height: 18, rx: 9, fill: "var(--qm-mint)" });

      ctx.shape(drawLayer, "text", { x: barX, y: 318, "font-size": 12.5, "font-weight": 800, fill: "var(--qm-muted)" }, `Classical |α|² + |β|² = ${(pClassical * 100).toFixed(0)}% (2× single)`);
      ctx.shape(drawLayer, "rect", { x: barX, y: 326, width: barMaxW, height: 18, rx: 9, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "rect", { x: barX, y: 326, width: barMaxW * pClassical, height: 18, rx: 9, fill: "var(--qm-axis)" });

      addReadout(ctx, [
        ["Phase Difference φ", `${phiDeg}°`],
        ["Quantum |α + βe^{iφ}|²", `${(pQuantum * 100).toFixed(1)}%`, "var(--qm-mint)"],
        ["Classical |α|² + |β|²", "50.0%"],
        ["Single-Path |α|²", "25.0%"],
      ]);

      if (pQuantum > 0.96) {
        setStatus(ctx, "Arrows align! |α + β|² = 4× single path!", "good");
      } else if (pQuantum < 0.04) {
        setStatus(ctx, "Arrows oppose! |α − β|² = 0 — total cancel!", "warn");
      } else {
        setStatus(ctx, "Drag φ to see arrows add before squaring!", "");
      }
    }

    const phaseChips = ctx.chipGroup(
      [
        [0, "0° (4×)"],
        [90, "90° (2×)"],
        [180, "180° (0)"],
        [270, "270° (2×)"],
      ],
      phiDeg,
      (v) => {
        phiDeg = Number(v);
        render();
      },
    );
    ctrlRow(ctx, [phaseChips]);

    render();
  }

  // 4. 7-12: Three-Polarizer Paradox
  function mountPolarizerParadox(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Three polarizing filters showing 0 degree, middle angle theta, and 90 degree transmission", "0 0 640 400");
    ctx.stage.append(svg);

    let middleOn = true;
    let thetaDeg = 45;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const midCx = 320;
    const midCy = 180;
    const dialR = 66;

    const thetaHandle = ctx.handle(handleLayer, midCx + dialR * Math.sin(Math.PI / 4), midCy - dialR * Math.cos(Math.PI / 4), {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag middle polarizer angle theta" },
      onDrag: {
        onMove: (px, py) => {
          if (!middleOn) {
            middleOn = true;
          }
          const ang = (Math.atan2(px - midCx, midCy - py) * 180) / Math.PI;
          thetaDeg = clamp(Math.round(ang), 0, 90);
          const trans = Math.pow(Math.cos((thetaDeg * Math.PI) / 180), 2) * Math.pow(Math.sin((thetaDeg * Math.PI) / 180), 2);
          ctx.sfx.tone(240 + trans * 2200, 0.04);
          render();
        },
      },
    });

    function drawPolarizerPlate(cx, cy, deg, label, sub, active, highlightColor) {
      ctx.shape(drawLayer, "circle", {
        cx,
        cy,
        r: dialR,
        fill: active ? "var(--qm-panel)" : "var(--qm-panel-alt)",
        stroke: active ? highlightColor : "var(--qm-grid)",
        "stroke-width": active ? 3 : 1.5,
        "stroke-dasharray": active ? null : "5 4",
        opacity: active ? 1 : 0.45,
      });
      if (active) {
        const rad = (deg * Math.PI) / 180;
        const dx = Math.sin(rad);
        const dy = -Math.cos(rad);
        // Slit lines showing transmission axis
        for (let off = -36; off <= 36; off += 18) {
          const px = -dy * off;
          const py = dx * off;
          const span = Math.sqrt(Math.max(100, (dialR - 10) ** 2 - off * off));
          ctx.shape(drawLayer, "line", {
            x1: (cx + px - dx * span).toFixed(1),
            y1: (cy + py - dy * span).toFixed(1),
            x2: (cx + px + dx * span).toFixed(1),
            y2: (cy + py + dy * span).toFixed(1),
            stroke: highlightColor,
            "stroke-width": 2,
            opacity: 0.45,
          });
        }
        ctx.shape(drawLayer, "line", {
          x1: (cx - dx * (dialR - 6)).toFixed(1),
          y1: (cy - dy * (dialR - 6)).toFixed(1),
          x2: (cx + dx * (dialR - 6)).toFixed(1),
          y2: (cy + dy * (dialR - 6)).toFixed(1),
          stroke: highlightColor,
          "stroke-width": 4.5,
          "stroke-linecap": "round",
        });
      }
      ctx.shape(drawLayer, "text", { x: cx, y: 84, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: active ? highlightColor : "var(--qm-muted)" }, label);
      ctx.shape(drawLayer, "text", { x: cx, y: 274, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--qm-muted)" }, sub);
    }

    function render() {
      drawLayer.replaceChildren();
      const rad = (thetaDeg * Math.PI) / 180;
      const iAfter1 = 0.50;
      const iAfter2 = middleOn ? 0.50 * Math.cos(rad) ** 2 : 0.50;
      const iOut = middleOn ? 0.50 * Math.cos(rad) ** 2 * Math.sin(rad) ** 2 : 0;

      // Beam path before filter 1 -> 2 -> 3 -> detector
      const beams = [
        [28, 128, 1.0, "var(--qm-blue)"],
        [128, 320, iAfter1, "var(--qm-blue)"],
        [320, 512, iAfter2, "var(--qm-gold-stroke)"],
        [512, 608, iOut, "var(--qm-mint)"],
      ];
      for (const [x1, x2, inten, col] of beams) {
        ctx.shape(drawLayer, "line", {
          x1,
          y1: 180,
          x2,
          y2: 180,
          stroke: inten > 0.002 ? col : "var(--qm-grid)",
          "stroke-width": Math.max(2, 16 * Math.sqrt(inten)),
          opacity: inten > 0.002 ? clamp(0.28 + inten * 0.72, 0.28, 1) : 0.35,
        });
      }

      drawPolarizerPlate(128, 180, 0, "Filter 1 (0°)", "50% pass", true, "var(--qm-blue)");
      drawPolarizerPlate(midCx, midCy, thetaDeg, middleOn ? `Middle (${thetaDeg}°)` : "Middle (Removed)", middleOn ? `${(iAfter2 * 100).toFixed(1)}% pass` : "Bypassed", middleOn, "var(--qm-gold-stroke)");
      drawPolarizerPlate(512, 180, 90, "Filter 3 (90°)", `${(iOut * 100).toFixed(1)}% out`, true, "var(--qm-mint)");

      const hx = midCx + dialR * Math.sin(rad);
      const hy = midCy - dialR * Math.cos(rad);
      moveHandle(thetaHandle, hx, hy, middleOn ? "var(--qm-gold-stroke)" : "var(--qm-muted)");
      thetaHandle.style.opacity = middleOn ? "1" : "0.45";

      // Output meter bar at bottom
      const meterW = iOut > 0.001 ? Math.max(4, clamp(256 * (iOut / 0.125), 0, 256)) : 0;
      ctx.shape(drawLayer, "rect", { x: 80, y: 314, width: 480, height: 52, rx: 14, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 100, y: 345, "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, `Output Light: ${(iOut * 100).toFixed(1)}%`);
      ctx.shape(drawLayer, "rect", { x: 280, y: 329, width: 256, height: 22, rx: 11, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "rect", { x: 280, y: 329, width: meterW, height: 22, rx: 11, fill: "var(--qm-mint)" });

      addReadout(ctx, [
        ["Middle Filter", middleOn ? `ON at θ = ${thetaDeg}°` : "OFF (0° & 90° crossed)"],
        ["0.5·cos²θ·sin²θ", `${(iOut * 100).toFixed(1)}%`, iOut > 0.01 ? "var(--qm-mint)" : "var(--qm-coral)"],
        ["After Filter 1 (0°)", "50.0% (unpolarized)"],
        ["Peak at 45°", "12.5% (vs 0% without!)"],
      ]);

      if (!middleOn) {
        setStatus(ctx, "0% light! Crossed 0° & 90° filters block everything.", "warn");
      } else if (thetaDeg === 45) {
        setStatus(ctx, "45° filter passes 12.5% light! Crossed alone: 0%.", "good");
      } else if (iOut < 0.005) {
        setStatus(ctx, "Aligned with 0° or 90° — 0% gets through.", "");
      } else {
        setStatus(ctx, `Middle ${thetaDeg}° lets ${(iOut * 100).toFixed(1)}% light pass!`, "good");
      }
    }

    const toggleBtn = ctx.btn("🕶️ Middle Filter: ON", () => {
      middleOn = !middleOn;
      toggleBtn.textContent = middleOn ? "🕶️ Middle Filter: ON" : "🕶️ Middle Filter: OFF";
      toggleBtn.setAttribute("aria-pressed", String(middleOn));
      ctx.sfx.pop();
      render();
    }, { primary: true, pressed: true });
    ctrlRow(ctx, [toggleBtn]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0, "0°"],
          [30, "30°"],
          [45, "45° (Max)"],
          [60, "60°"],
          [90, "90°"],
        ],
        thetaDeg,
        (v) => {
          thetaDeg = Number(v);
          middleOn = true;
          toggleBtn.textContent = "🕶️ Middle Filter: ON";
          toggleBtn.setAttribute("aria-pressed", "true");
          render();
        },
      ),
    ]);

    render();
  }

  // 5. HS: 1-Qubit Gates: X, Z, H, S
  function mountQuantumGates(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Single qubit state arrows and relative phase dial controlled by X, Z, H, and S gates", "0 0 640 400");
    ctx.stage.append(svg);

    let alpha = [1, 0];
    let beta = [0, 0];
    let trail = ["|0⟩"];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitLayer = ctx.shape(svg, "g", {});

    const phaseDialCx = 496;
    const phaseDialCy = 175;
    const phaseDialR = 68;
    const phaseHandle = ctx.handle(hitLayer, phaseDialCx + phaseDialR, phaseDialCy, {
      color: "var(--qm-violet)",
      r: 12,
      hitR: 26,
      label: "φ",
      pulse: true,
      attrs: { "aria-label": "Drag relative phase angle between |0> and |1>" },
      onDrag: {
        onMove: (px, py) => {
          const bMag = Math.sqrt(mag2(beta));
          if (bMag < 1e-6) {
            setStatus(ctx, "Apply H or X first so |1⟩ has amplitude!", "warn");
            return;
          }
          const rel = Math.atan2(phaseDialCy - py, px - phaseDialCx);
          const aAng = Math.atan2(alpha[1], alpha[0]);
          const targetAng = aAng + rel;
          beta = [bMag * Math.cos(targetAng), bMag * Math.sin(targetAng)];
          ctx.sfx.tone(260 + ((rel + Math.PI) / (2 * Math.PI)) * 200, 0.04);
          render();
        },
      },
    });

    function applyGate(name) {
      if (name === "X") {
        [alpha, beta] = [beta, alpha];
      } else if (name === "Z") {
        beta = [-beta[0], -beta[1]];
      } else if (name === "H") {
        const na = [(alpha[0] + beta[0]) / Math.SQRT2, (alpha[1] + beta[1]) / Math.SQRT2];
        const nb = [(alpha[0] - beta[0]) / Math.SQRT2, (alpha[1] - beta[1]) / Math.SQRT2];
        alpha = na;
        beta = nb;
      } else if (name === "S") {
        beta = [-beta[1], beta[0]];
      } else if (name === "RESET") {
        alpha = [1, 0];
        beta = [0, 0];
        trail = ["|0⟩"];
        ctx.sfx.pop();
        render();
        return;
      }
      trail.push(name);
      ctx.sfx.chime();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      const p0 = clamp(mag2(alpha), 0, 1);
      const p1 = clamp(mag2(beta), 0, 1);

      const dials = [
        { cx: 122, cy: 175, amp: alpha, p: p0, col: "var(--qm-blue)", fill: "var(--qm-blue-fill)", title: "α · |0⟩" },
        { cx: 306, cy: 175, amp: beta, p: p1, col: "var(--qm-gold-stroke)", fill: "var(--qm-gold-fill)", title: "β · |1⟩" },
      ];
      for (const d of dials) {
        const r = 68;
        ctx.shape(drawLayer, "rect", { x: d.cx - 82, y: 50, width: 164, height: 222, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });
        ctx.shape(drawLayer, "text", { x: d.cx, y: 78, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: d.col }, d.title);
        ctx.shape(drawLayer, "circle", { cx: d.cx, cy: d.cy, r, fill: d.p > 1e-6 ? d.fill : "none", stroke: "var(--qm-grid)", "stroke-width": 1.5 });
        if (d.p > 1e-6) {
          const ang = Math.atan2(d.amp[1], d.amp[0]);
          const len = Math.max(14, r * Math.sqrt(d.p));
          drawArrow(ctx, drawLayer, d.cx, d.cy, d.cx + len * Math.cos(ang), d.cy - len * Math.sin(ang), d.col, 4.5);
        }
        ctx.shape(drawLayer, "text", { x: d.cx, y: 260, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-ink)" }, `${Math.round(d.p * 100)}%`);
      }

      // Relative phase dial
      ctx.shape(drawLayer, "rect", { x: 406, y: 50, width: 204, height: 222, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: phaseDialCx, y: 78, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-violet)" }, "Relative Phase φ");
      ctx.shape(drawLayer, "circle", { cx: phaseDialCx, cy: phaseDialCy, r: phaseDialR, fill: "var(--qm-violet-fill)", stroke: "var(--qm-grid)", "stroke-width": 1.5 });
      const relRad = Math.atan2(beta[1], beta[0]) - Math.atan2(alpha[1], alpha[0]);
      const relDeg = ((Math.round((relRad * 180) / Math.PI) % 360) + 360) % 360;
      const hasBoth = p0 > 1e-6 && p1 > 1e-6;
      const px = phaseDialCx + phaseDialR * Math.cos(hasBoth ? relRad : 0);
      const py = phaseDialCy - phaseDialR * Math.sin(hasBoth ? relRad : 0);
      if (hasBoth) {
        drawArrow(ctx, drawLayer, phaseDialCx, phaseDialCy, px, py, "var(--qm-violet)", 4.5);
      }
      moveHandle(phaseHandle, px, py, hasBoth ? "var(--qm-violet)" : "var(--qm-muted)");
      phaseHandle.style.opacity = hasBoth ? "1" : "0.45";
      ctx.shape(drawLayer, "text", { x: phaseDialCx, y: 260, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-ink)" }, hasBoth ? `φ = ${relDeg}°` : "Single basis state");

      // Gate sequence pill strip at bottom
      ctx.shape(drawLayer, "rect", { x: 40, y: 298, width: 570, height: 68, rx: 14, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 325, y: 324, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-ink)" }, `State: (${fmtComplex(alpha[0], alpha[1])})|0⟩ + (${fmtComplex(beta[0], beta[1])})|1⟩`);
      ctx.shape(drawLayer, "text", { x: 325, y: 350, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--qm-muted)" }, `Circuit: ${trail.slice(-8).join(" → ")}`);

      addReadout(ctx, [
        ["α (|0⟩)", fmtComplex(alpha[0], alpha[1])],
        ["β (|1⟩)", fmtComplex(beta[0], beta[1])],
        ["P(|0⟩) / P(|1⟩)", `${Math.round(p0 * 100)}% / ${Math.round(p1 * 100)}%`],
        ["Relative Phase", hasBoth ? `${relDeg}°` : "—"],
      ]);

      setStatus(ctx, `Last gate: ${trail[trail.length - 1]}. Try H → Z → H or H → S → S → H!`, "");
    }

    ctrlRow(ctx, [
      ctx.btn("X (Flip)", () => applyGate("X"), { className: "qm-btn-sky" }),
      ctx.btn("Z (180°)", () => applyGate("Z"), { className: "qm-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("H (Mix)", () => applyGate("H"), { primary: true }),
      ctx.btn("S (90°)", () => applyGate("S"), { className: "qm-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("↺ Reset |0⟩", () => applyGate("RESET"), { className: "qm-btn-mint" }),
    ]);

    render();
  }

  // 6. HS: Mach-Zehnder Interferometer
  function mountMachZehnder(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Mach-Zehnder optical interferometer with draggable phase shifter and path blocker", "0 0 640 400");
    ctx.stage.append(svg);

    let phiDeg = 0;
    let blocker = "none"; // "none" | "upper" | "lower"
    let shots = [0, 0, 0]; // D0, D1, Absorbed

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const phaseBoxX = 300;
    const phaseBoxY = 98;
    const phaseHandle = ctx.handle(handleLayer, phaseBoxX, phaseBoxY - 34, {
      color: "var(--qm-violet)",
      r: 12,
      hitR: 26,
      label: "φ",
      pulse: true,
      attrs: { "aria-label": "Drag phase shifter phi on upper interferometer arm" },
      onDrag: {
        onMove: (px, _py) => {
          phiDeg = clamp(Math.round(((px - (phaseBoxX - 72)) / 144) * 360), 0, 360);
          ctx.sfx.tone(260 + (phiDeg / 360) * 240, 0.04);
          render();
        },
      },
    });

    function probs() {
      const phi = (phiDeg * Math.PI) / 180;
      if (blocker === "none") {
        const p0 = Math.cos(phi / 2) ** 2;
        const p1 = Math.sin(phi / 2) ** 2;
        return { p0, p1, pAbs: 0 };
      }
      return { p0: 0.25, p1: 0.25, pAbs: 0.5 };
    }

    function fire100() {
      const { p0, p1 } = probs();
      shots = [0, 0, 0];
      for (let i = 0; i < 100; i++) {
        const r = Math.random();
        if (r < p0) shots[0]++;
        else if (r < p0 + p1) shots[1]++;
        else shots[2]++;
      }
      ctx.sfx.whoosh();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      const { p0, p1, pAbs } = probs();

      // Background card
      ctx.shape(drawLayer, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 18, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });

      // Source laser at bottom-left
      ctx.shape(drawLayer, "rect", { x: 38, y: 274, width: 64, height: 34, rx: 10, fill: "var(--qm-blue-fill)", stroke: "var(--qm-blue)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 70, y: 296, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-blue-ink)" }, "Laser");

      // Beams: Source -> BS1 (170, 291)
      ctx.shape(drawLayer, "line", { x1: 102, y1: 291, x2: 170, y2: 291, stroke: "var(--qm-beam)", "stroke-width": 5 });

      // Upper arm: (170,291) -> (170,98) -> (430,98)
      const upEnd = blocker === "upper" ? 245 : 430;
      ctx.shape(drawLayer, "line", { x1: 170, y1: 291, x2: 170, y2: 98, stroke: "var(--qm-beam)", "stroke-width": 3.2, opacity: 0.78 });
      ctx.shape(drawLayer, "line", { x1: 170, y1: 98, x2: upEnd, y2: 98, stroke: "var(--qm-beam)", "stroke-width": 3.2, opacity: 0.78 });
      if (blocker === "upper") {
        ctx.shape(drawLayer, "line", { x1: 245, y1: 98, x2: 430, y2: 98, stroke: "var(--qm-grid)", "stroke-width": 2, "stroke-dasharray": "4 4" });
        ctx.shape(drawLayer, "rect", { x: 235, y: 76, width: 20, height: 44, rx: 4, fill: "var(--qm-coral)" });
        ctx.shape(drawLayer, "text", { x: 245, y: 138, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--qm-coral)" }, "Blocked!");
      }

      // Lower arm: (170,291) -> (430,291) -> (430,98)
      const loEnd = blocker === "lower" ? 290 : 430;
      ctx.shape(drawLayer, "line", { x1: 170, y1: 291, x2: loEnd, y2: 291, stroke: "var(--qm-beam)", "stroke-width": 3.2, opacity: 0.78 });
      if (blocker === "lower") {
        ctx.shape(drawLayer, "line", { x1: 290, y1: 291, x2: 430, y2: 291, stroke: "var(--qm-grid)", "stroke-width": 2, "stroke-dasharray": "4 4" });
        ctx.shape(drawLayer, "line", { x1: 430, y1: 291, x2: 430, y2: 98, stroke: "var(--qm-grid)", "stroke-width": 2, "stroke-dasharray": "4 4" });
        ctx.shape(drawLayer, "rect", { x: 282, y: 269, width: 20, height: 44, rx: 4, fill: "var(--qm-coral)" });
        ctx.shape(drawLayer, "text", { x: 292, y: 331, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--qm-coral)" }, "Blocked!");
      } else {
        ctx.shape(drawLayer, "line", { x1: 430, y1: 291, x2: 430, y2: 98, stroke: "var(--qm-beam)", "stroke-width": 3.2, opacity: 0.78 });
      }

      // Phase slider rail above upper arm
      ctx.shape(drawLayer, "rect", { x: phaseBoxX - 42, y: phaseBoxY - 14, width: 84, height: 28, rx: 8, fill: "var(--qm-violet-fill)", stroke: "var(--qm-violet)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: phaseBoxX, y: phaseBoxY + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-violet)" }, `φ = ${phiDeg}°`);
      ctx.shape(drawLayer, "line", { x1: phaseBoxX - 72, y1: 52, x2: phaseBoxX + 72, y2: 52, stroke: "var(--qm-grid)", "stroke-width": 4, "stroke-linecap": "round" });
      const hx = phaseBoxX - 72 + (phiDeg / 360) * 144;
      moveHandle(phaseHandle, hx, 52, "var(--qm-violet)");

      // Mirrors M1 (170,98) and M2 (430,291)
      ctx.shape(drawLayer, "line", { x1: 152, y1: 114, x2: 188, y2: 82, stroke: "var(--qm-ink)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: 412, y1: 307, x2: 448, y2: 275, stroke: "var(--qm-ink)", "stroke-width": 5, "stroke-linecap": "round" });

      // Beam splitters BS1 (170,291) and BS2 (430,98)
      for (const [bx, by, lbl] of [[170, 291, "BS₁"], [430, 98, "BS₂"]]) {
        ctx.shape(drawLayer, "rect", { x: bx - 16, y: by - 16, width: 32, height: 32, rx: 6, fill: "var(--qm-sky-bg, var(--qm-blue-fill))", stroke: "var(--qm-blue)", "stroke-width": 2, transform: `rotate(45 ${bx} ${by})` });
        ctx.shape(drawLayer, "text", { x: bx - 28, y: by + 28, "font-size": 11.5, "font-weight": 800, fill: "var(--qm-muted)" }, lbl);
      }

      // Output beams & detectors D0 (right) & D1 (down/top -> let's put D1 at bottom? No, BS2 is at (430,98): beam goes right to D0 (548,98) and up? Up is close to 20, so put D1 at (430, 38) or move BS2 down to (430, 125)? Wait: D1 above (430, 46) fits!)
      // Let's draw D0 at (532, 98) and D1 at (430, 36) -> wait, y=36 is very close to y=20 border! Better: move upper arm to y=126 and D1 to y=52! Let's check: phase rail is at y=52, x=228..372, so D1 at (430, 50) doesn't overlap! Even cleaner: put D0 at (542, 98) and D1 at (542, 200)? No, physical beam goes straight up at (430, 44). Wait: upper arm at y=118 and phase rail at y=56 (x=228..372), D1 at (430, 48) has zero overlap!
      ctx.shape(drawLayer, "line", { x1: 430, y1: 98, x2: 520, y2: 98, stroke: "var(--qm-mint)", "stroke-width": Math.max(2, 10 * Math.sqrt(p0)), opacity: Math.max(0.2, p0) });
      ctx.shape(drawLayer, "line", { x1: 430, y1: 98, x2: 430, y2: 56, stroke: "var(--qm-gold-stroke)", "stroke-width": Math.max(2, 10 * Math.sqrt(p1)), opacity: Math.max(0.2, p1) });

      // D0 detector badge
      ctx.shape(drawLayer, "rect", { x: 520, y: 72, width: 86, height: 52, rx: 12, fill: "var(--qm-mint-fill)", stroke: "var(--qm-mint)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 563, y: 94, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-mint)" }, "D₀");
      ctx.shape(drawLayer, "text", { x: 563, y: 114, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, `${Math.round(p0 * 100)}%`);

      // D1 detector badge
      ctx.shape(drawLayer, "rect", { x: 386, y: 26, width: 88, height: 34, rx: 10, fill: "var(--qm-gold-fill)", stroke: "var(--qm-gold-stroke)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 430, y: 48, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-gold)" }, `D₁ ${Math.round(p1 * 100)}%`);

      // Bottom summary card
      ctx.shape(drawLayer, "rect", { x: 460, y: 210, width: 146, height: 152, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 533, y: 236, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-ink)" }, "100-Photon Shots");
      ctx.shape(drawLayer, "text", { x: 533, y: 268, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-mint)" }, `D₀: ${shots[0]}`);
      ctx.shape(drawLayer, "text", { x: 533, y: 296, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-gold)" }, `D₁: ${shots[1]}`);
      ctx.shape(drawLayer, "text", { x: 533, y: 324, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--qm-coral)" }, `Blocked: ${shots[2]}`);

      addReadout(ctx, [
        ["Phase / Blocker", `φ=${phiDeg}° (${blocker === "none" ? "Open" : blocker})`],
        ["D₀ / D₁ / Abs", `${Math.round(p0 * 100)}% / ${Math.round(p1 * 100)}% / ${Math.round(pAbs * 100)}%`],
        ["Detected Split", blocker === "none" ? `${Math.round(p0 * 100)} / ${Math.round(p1 * 100)}` : "50 / 50 (No fringes)"],
      ]);

      if (blocker !== "none") {
        setStatus(ctx, "Path blocked! Detected photons split 50/50 — no interference!", "warn");
      } else if (phiDeg === 0 || phiDeg === 360) {
        setStatus(ctx, "100% D₀! Both arms interfere constructively into D₀.", "good");
      } else if (phiDeg === 180) {
        setStatus(ctx, "100% D₁! 180° phase flips the dark & bright port.", "good");
      } else {
        setStatus(ctx, "Drag φ or add a blocker to test wave vs particle path!", "");
      }
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["none", "Open"],
          ["upper", "Block Upper"],
          ["lower", "Block Lower"],
        ],
        blocker,
        (v) => {
          blocker = v;
          shots = [0, 0, 0];
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0, "0°"],
          [90, "90°"],
          [180, "180°"],
        ],
        phiDeg,
        (v) => {
          phiDeg = Number(v);
          shots = [0, 0, 0];
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [ctx.btn("🔥 Fire 100 Photons", fire100, { primary: true })]);

    render();
  }

  // 7. UG (dragChapter): Bloch Sphere Explorer
  function mountBlochSphere(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("3D projected Bloch sphere with draggable quantum state handle", "0 0 640 400");
    ctx.stage.append(svg);

    let theta = Math.PI / 3;
    let phi = Math.PI / 5;
    let lastShot = "";

    const cx = 212;
    const cy = 200;
    const R = 136;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function project(t, p) {
      const x = Math.sin(t) * Math.cos(p);
      const y = Math.sin(t) * Math.sin(p);
      const z = Math.cos(t);
      const sx = cx + R * (0.90 * y - 0.34 * x);
      const sy = cy - R * (0.92 * z - 0.18 * x);
      return { x, y, z, sx, sy };
    }

    let dragState = null;
    const blochHandle = ctx.handle(handleLayer, cx, cy, {
      color: "var(--qm-gold-stroke)",
      r: 13,
      hitR: 26,
      label: "ψ",
      pulse: true,
      className: "drag-handle",
      attrs: { "aria-label": "Drag state vector on Bloch sphere" },
      onDrag: {
        onStart: (px, py) => {
          dragState = { x: px, y: py, theta, phi };
        },
        onMove: (px, py) => {
          if (!dragState) return;
          const dx = px - dragState.x;
          const dy = py - dragState.y;
          theta = clamp(dragState.theta + dy * 0.013, 0, Math.PI);
          phi = ((dragState.phi + dx * 0.018) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
          lastShot = "";
          ctx.sfx.tone(240 + (1 + Math.cos(theta)) * 180, 0.04);
          render();
        },
        onEnd: () => {
          dragState = null;
        },
      },
    });

    function measureBasis(basis) {
      const { x, z } = project(theta, phi);
      const pPlus = basis === "Z" ? (1 + z) / 2 : (1 + x) / 2;
      const gotZero = Math.random() < pPlus;
      if (basis === "Z") {
        theta = gotZero ? 0 : Math.PI;
        phi = 0;
        lastShot = gotZero ? "Measured Z → |0⟩" : "Measured Z → |1⟩";
      } else {
        theta = Math.PI / 2;
        phi = gotZero ? 0 : Math.PI;
        lastShot = gotZero ? "Measured X → |+⟩" : "Measured X → |−⟩";
      }
      ctx.sfx.win();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      const st = project(theta, phi);

      // Sphere background & equator ellipse
      ctx.shape(drawLayer, "circle", {
        cx,
        cy,
        r: R,
        fill: "var(--qm-sphere-fill)",
        stroke: "var(--qm-blue)",
        "stroke-width": 2.2,
      });
      ctx.shape(drawLayer, "ellipse", {
        cx,
        cy,
        rx: R,
        ry: 40,
        fill: "none",
        stroke: "var(--qm-axis)",
        "stroke-width": 1.6,
        "stroke-dasharray": "5 4",
        opacity: 0.75,
      });

      // Axes +X, +Y, +Z
      const pZero = project(0, 0);
      const pOne = project(Math.PI, 0);
      const pPlus = project(Math.PI / 2, 0);
      const pMinus = project(Math.PI / 2, Math.PI);
      const pI = project(Math.PI / 2, Math.PI / 2);
      const pMi = project(Math.PI / 2, (3 * Math.PI) / 2);

      ctx.shape(drawLayer, "line", { x1: pZero.sx, y1: pZero.sy, x2: pOne.sx, y2: pOne.sy, stroke: "var(--qm-grid)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: pMinus.sx, y1: pMinus.sy, x2: pPlus.sx, y2: pPlus.sy, stroke: "var(--qm-grid)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: pMi.sx, y1: pMi.sy, x2: pI.sx, y2: pI.sy, stroke: "var(--qm-grid)", "stroke-width": 1.6 });

      ctx.shape(drawLayer, "text", { x: cx, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-blue)" }, "|0⟩ (+Z)");
      ctx.shape(drawLayer, "text", { x: cx, y: 374, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-blue)" }, "|1⟩ (−Z)");
      ctx.shape(drawLayer, "text", { x: pPlus.sx - 18, y: pPlus.sy + 18, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-mint)" }, "|+⟩ (+X)");
      ctx.shape(drawLayer, "text", { x: pI.sx + 20, y: pI.sy + 28, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-violet)" }, "|i⟩ (+Y)");

      // Bloch vector arrow
      drawArrow(ctx, drawLayer, cx, cy, st.sx, st.sy, "var(--qm-gold-stroke)", 5);
      moveHandle(blochHandle, st.sx, st.sy, "var(--qm-gold-stroke)");

      // Right card: <X>, <Y>, <Z> expectation bars & state formula
      ctx.shape(drawLayer, "rect", { x: 386, y: 34, width: 230, height: 332, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 501, y: 64, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, "Expectation Values");

      const bars = [
        ["⟨X⟩ = sinθ cosφ", st.x, "var(--qm-mint)", 108],
        ["⟨Y⟩ = sinθ sinφ", st.y, "var(--qm-violet)", 186],
        ["⟨Z⟩ = cosθ", st.z, "var(--qm-blue)", 264],
      ];
      for (const [lbl, val, col, by] of bars) {
        ctx.shape(drawLayer, "text", { x: 406, y: by, "font-size": 12.5, "font-weight": 800, fill: "var(--qm-ink)" }, `${lbl}: ${fmtSigned(val)}`);
        ctx.shape(drawLayer, "rect", { x: 406, y: by + 10, width: 190, height: 16, rx: 8, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
        ctx.shape(drawLayer, "line", { x1: 501, y1: by + 8, x2: 501, y2: by + 28, stroke: "var(--qm-axis)", "stroke-width": 1.5 });
        const w = Math.abs(val) * 95;
        ctx.shape(drawLayer, "rect", {
          x: val >= 0 ? 501 : 501 - w,
          y: by + 11,
          width: Math.max(2, w),
          height: 14,
          rx: 7,
          fill: col,
        });
      }

      const cosHalf = Math.cos(theta / 2);
      const sinHalf = Math.sin(theta / 2);
      const thetaDeg = Math.round((theta * 180) / Math.PI);
      const phiDeg = Math.round((phi * 180) / Math.PI);
      ctx.shape(drawLayer, "text", { x: 501, y: 344, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-muted)" }, `θ=${thetaDeg}° · φ=${phiDeg}°`);

      addReadout(ctx, [
        ["Angles (θ, φ)", `${thetaDeg}°, ${phiDeg}°`],
        ["|ψ⟩", `${fmt(cosHalf)}|0⟩ + (${fmtComplex(sinHalf * Math.cos(phi), sinHalf * Math.sin(phi))})|1⟩`],
        ["⟨X⟩, ⟨Y⟩, ⟨Z⟩", `${fmtSigned(st.x)}, ${fmtSigned(st.y)}, ${fmtSigned(st.z)}`],
        ["P(|0⟩) / P(|1⟩)", `${Math.round(cosHalf * cosHalf * 100)}% / ${Math.round(sinHalf * sinHalf * 100)}%`],
      ]);

      setStatus(ctx, lastShot || `Bloch θ=${thetaDeg}°, φ=${phiDeg}° — drag ψ or measure!`, lastShot ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.btn("|0⟩", () => { theta = 0; phi = 0; lastShot = ""; ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
      ctx.btn("|1⟩", () => { theta = Math.PI; phi = 0; lastShot = ""; ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
      ctx.btn("|+⟩", () => { theta = Math.PI / 2; phi = 0; lastShot = ""; ctx.sfx.pop(); render(); }, { className: "qm-btn-mint" }),
      ctx.btn("|i⟩", () => { theta = Math.PI / 2; phi = Math.PI / 2; lastShot = ""; ctx.sfx.pop(); render(); }, { className: "qm-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("📏 Measure Z", () => measureBasis("Z"), { primary: true }),
      ctx.btn("📏 Measure X", () => measureBasis("X"), { className: "qm-btn-amber" }),
    ]);

    render();
  }

  // 8. UG: Bell Entangled Pairs
  function mountBellPairs(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Alice and Bob sharing entangled Bell pair qubits across distance", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "phi+"; // "phi+" | "psi+" | "classical"
    let farApart = false;
    let alice = null;
    let bob = null;
    let tallies = { same: 0, diff: 0, total: 0 };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function measurePair(recordOnly = false) {
      let a = Math.random() < 0.5 ? 0 : 1;
      let b;
      if (mode === "phi+") b = a;
      else if (mode === "psi+") b = 1 - a;
      else b = Math.random() < 0.5 ? 0 : 1;

      if (!recordOnly) {
        alice = a;
        bob = b;
      }
      if (a === b) tallies.same++;
      else tallies.diff++;
      tallies.total++;
    }

    function render() {
      drawLayer.replaceChildren();
      const gap = farApart ? 205 : 130;
      const ax = 320 - gap;
      const bx = 320 + gap;
      const cy = 185;

      ctx.shape(drawLayer, "rect", { x: 20, y: 24, width: 600, height: 352, rx: 18, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });

      // Connection bridge
      if (mode !== "classical") {
        let waveD = `M ${ax + 48} ${cy}`;
        const steps = 16;
        for (let i = 1; i <= steps; i++) {
          const x = ax + 48 + ((bx - ax - 96) * i) / steps;
          const y = cy + Math.sin(i * 1.4) * (alice === null ? 14 : 4);
          waveD += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
        }
        ctx.shape(drawLayer, "path", {
          d: waveD,
          fill: "none",
          stroke: alice === null ? "var(--qm-violet)" : "var(--qm-mint)",
          "stroke-width": 3,
          "stroke-dasharray": alice === null ? null : "6 4",
        });
      } else {
        ctx.shape(drawLayer, "line", { x1: ax + 48, y1: cy, x2: bx - 48, y2: cy, stroke: "var(--qm-grid)", "stroke-width": 2, "stroke-dasharray": "5 5" });
      }

      ctx.shape(drawLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" },
        mode === "phi+" ? "Bell State |Φ⁺⟩ = (|00⟩ + |11⟩)/√2"
          : mode === "psi+" ? "Bell State |Ψ⁺⟩ = (|01⟩ + |10⟩)/√2"
          : "Classical Independent Coins",
      );
      ctx.shape(drawLayer, "text", { x: 320, y: 148, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-muted)" }, farApart ? "10 light-years apart" : "Lab table (1 m)");

      const nodes = [
        { x: ax, name: "Alice", val: alice },
        { x: bx, name: "Bob", val: bob },
      ];
      for (const n of nodes) {
        const col = n.val === null ? "var(--qm-violet)" : n.val === 0 ? "var(--qm-blue)" : "var(--qm-gold-stroke)";
        const textCol = n.val === null ? "var(--qm-violet-ink)" : n.val === 0 ? "var(--qm-blue-ink)" : "var(--qm-gold-ink)";
        const fill = n.val === null ? "var(--qm-violet-fill)" : n.val === 0 ? "var(--qm-blue-fill)" : "var(--qm-gold-fill)";
        ctx.shape(drawLayer, "circle", { cx: n.x, cy, r: 48, fill, stroke: col, "stroke-width": 3.5 });
        ctx.shape(drawLayer, "text", { x: n.x, y: cy - 60, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, n.name);
        ctx.shape(drawLayer, "text", { x: n.x, y: cy + 10, "text-anchor": "middle", "font-size": 26, "font-weight": 800, fill: textCol }, n.val === null ? "|?⟩" : `|${n.val}⟩`);
      }

      // Correlation stats bar
      const pctSame = tallies.total ? Math.round((tallies.same / tallies.total) * 100) : 0;
      ctx.shape(drawLayer, "rect", { x: 90, y: 274, width: 460, height: 76, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 320, y: 304, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" },
        tallies.total ? `Runs: ${tallies.total} · Same: ${tallies.same} (${pctSame}%) · Opposite: ${tallies.diff} (${100 - pctSame}%)` : "Click Measure Alice to collapse the pair!",
      );
      ctx.shape(drawLayer, "text", { x: 320, y: 332, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--qm-muted)" },
        mode === "classical" ? "No entanglement: outcomes match only ~50% by chance." : "Instant 100% correlation (though random locally — no FTL messaging!)",
      );

      addReadout(ctx, [
        ["Alice / Bob", alice === null ? "Superposition" : `|${alice}⟩ / |${bob}⟩`],
        ["Same / Opp", tallies.total ? `${pctSame}% / ${100 - pctSame}%` : "—"],
        ["Separation", farApart ? "10 light-years" : "1 meter"],
      ]);

      if (alice !== null && mode === "phi+") {
        setStatus(ctx, `Alice got |${alice}⟩ and Bob snapped to |${bob}⟩ (100% match)!`, "good");
      } else if (alice !== null && mode === "psi+") {
        setStatus(ctx, `Alice got |${alice}⟩ and Bob snapped to |${bob}⟩ (opposite)!`, "good");
      } else if (alice !== null) {
        setStatus(ctx, `Classical coins: Alice=${alice}, Bob=${bob} (uncorrelated).`, "");
      } else {
        setStatus(ctx, "Prepare a Bell pair and click Measure Alice!", "");
      }
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["phi+", "|Φ⁺⟩"],
          ["psi+", "|Ψ⁺⟩"],
          ["classical", "Coins"],
        ],
        mode,
        (v) => {
          mode = v;
          alice = bob = null;
          tallies = { same: 0, diff: 0, total: 0 };
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("📏 Measure Alice", () => {
        measurePair(false);
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("🎲 100 Pairs", () => {
        for (let i = 0; i < 99; i++) measurePair(true);
        measurePair(false);
        ctx.sfx.whoosh();
        render();
      }, { className: "qm-btn-sky" }),
    ]);
    const distBtn = ctx.btn("🌌 1 m", () => {
      farApart = !farApart;
      distBtn.textContent = farApart ? "🌌 10 ly" : "🌌 1 m";
      ctx.sfx.pop();
      render();
    }, { className: "qm-btn-violet" });
    ctrlRow(ctx, [
      distBtn,
      ctx.btn("↺ Fresh Pair", () => {
        alice = bob = null;
        ctx.sfx.pop();
        render();
      }, { className: "qm-btn-mint" }),
      ctx.btn("↺ Reset Tally", () => {
        alice = bob = null;
        tallies = { same: 0, diff: 0, total: 0 };
        ctx.sfx.pop();
        render();
      }, { className: "qm-btn-amber" }),
    ]);

    render();
  }

  // 9. MS: BB84 Quantum Key & Eve
  function mountBB84(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("BB84 quantum key distribution 12-photon grid with optional Eve eavesdropper", "0 0 640 400");
    ctx.stage.append(svg);

    let eveOn = false;
    let photons = [];

    function sendBatch() {
      photons = [];
      for (let i = 0; i < 12; i++) {
        const aBit = Math.random() < 0.5 ? 0 : 1;
        const aBasis = Math.random() < 0.5 ? "Z" : "X";
        const bBasis = Math.random() < 0.5 ? "Z" : "X";
        let stateBit = aBit;
        let stateBasis = aBasis;
        let eBasis = null;
        if (eveOn) {
          eBasis = Math.random() < 0.5 ? "Z" : "X";
          if (eBasis !== stateBasis) {
            stateBit = Math.random() < 0.5 ? 0 : 1;
            stateBasis = eBasis;
          }
        }
        const bBit = bBasis === stateBasis ? stateBit : Math.random() < 0.5 ? 0 : 1;
        const sifted = aBasis === bBasis;
        const err = sifted && aBit !== bBit;
        photons.push({ aBit, aBasis, eBasis, bBasis, bBit, sifted, err });
      }
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 18, y: 20, width: 604, height: 360, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });

      const rows = [
        { y: 78, lbl: "Alice Bit" },
        { y: 124, lbl: "Alice Basis" },
        { y: 170, lbl: "Eve" },
        { y: 216, lbl: "Bob Basis" },
        { y: 262, lbl: "Bob Bit" },
        { y: 316, lbl: "Sifted Key" },
      ];
      for (const r of rows) {
        ctx.shape(drawLayer, "text", { x: 30, y: r.y + 5, "font-size": 12.5, "font-weight": 800, fill: "var(--qm-muted)" }, r.lbl);
        ctx.shape(drawLayer, "line", { x1: 26, y1: r.y + 22, x2: 610, y2: r.y + 22, stroke: "var(--qm-grid)", "stroke-width": 1 });
      }

      const startX = 128;
      const colW = 40;
      photons.forEach((p, idx) => {
        const x = startX + idx * colW;
        ctx.shape(drawLayer, "text", { x, y: 44, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--qm-muted)" }, `#${idx + 1}`);
        ctx.shape(drawLayer, "text", { x, y: 83, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, String(p.aBit));
        ctx.shape(drawLayer, "text", { x, y: 129, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: p.aBasis === "Z" ? "var(--qm-blue)" : "var(--qm-violet)" }, p.aBasis === "Z" ? "+" : "×");
        ctx.shape(drawLayer, "text", { x, y: 175, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: p.eBasis ? "var(--qm-coral)" : "var(--qm-muted)" }, p.eBasis ? (p.eBasis === "Z" ? "🕵️+" : "🕵️×") : "—");
        ctx.shape(drawLayer, "text", { x, y: 221, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: p.bBasis === "Z" ? "var(--qm-blue)" : "var(--qm-violet)" }, p.bBasis === "Z" ? "+" : "×");
        ctx.shape(drawLayer, "text", { x, y: 267, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: p.err ? "var(--qm-coral)" : "var(--qm-ink)" }, String(p.bBit));

        if (p.sifted) {
          ctx.shape(drawLayer, "rect", {
            x: x - 14,
            y: 298,
            width: 28,
            height: 28,
            rx: 8,
            fill: p.err ? "var(--qm-coral-fill)" : "var(--qm-mint-fill)",
            stroke: p.err ? "var(--qm-coral)" : "var(--qm-mint)",
            "stroke-width": 1.8,
          });
          ctx.shape(drawLayer, "text", {
            x,
            y: 317,
            "text-anchor": "middle",
            "font-size": 13,
            "font-weight": 800,
            fill: p.err ? "var(--qm-coral)" : "var(--qm-mint)",
          }, p.err ? "!" : String(p.bBit));
        } else {
          ctx.shape(drawLayer, "text", { x, y: 317, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--qm-muted)" }, "·");
        }
      });

      const sifted = photons.filter((p) => p.sifted);
      const errors = sifted.filter((p) => p.err);
      const qber = sifted.length ? (errors.length / sifted.length) * 100 : 0;

      ctx.shape(drawLayer, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: errors.length ? "var(--qm-coral)" : "var(--qm-mint)" },
        `Sifted Bits: ${sifted.length}/12 · Errors: ${errors.length} · QBER = ${qber.toFixed(1)}% (${errors.length ? "Eve Caught!" : eveOn ? "Eve Lucky — Send Again!" : "Safe Key"})`,
      );

      addReadout(ctx, [
        ["Eve Eavesdropper", eveOn ? "ON (Spying!)" : "OFF (Quiet)"],
        ["Sifted Key Length", `${sifted.length} of 12 bits`],
        ["Bit Errors", String(errors.length), errors.length ? "var(--qm-coral)" : "var(--qm-mint)"],
        ["QBER", `${qber.toFixed(1)}%`, errors.length ? "var(--qm-coral)" : "var(--qm-mint)"],
      ]);

      if (errors.length > 0) {
        setStatus(ctx, `QBER = ${qber.toFixed(0)}%! Eve disturbed the photons — abort key!`, "danger");
      } else if (eveOn) {
        setStatus(ctx, "Eve is listening (~25% expected QBER). Send another batch!", "warn");
      } else {
        setStatus(ctx, "QBER = 0%! Matching bases form a safe secret key.", "good");
      }
    }

    const eveBtn = ctx.btn("🕵️ Eve: OFF", () => {
      eveOn = !eveOn;
      eveBtn.textContent = eveOn ? "🕵️ Eve: ON" : "🕵️ Eve: OFF";
      eveBtn.setAttribute("aria-pressed", String(eveOn));
      sendBatch();
      ctx.sfx.pop();
      render();
    }, { className: "qm-btn-coral", pressed: false });

    ctrlRow(ctx, [
      ctx.btn("📡 Send Batch (12)", () => {
        sendBatch();
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      eveBtn,
    ]);

    sendBatch();
    render();
  }

  // 10. MS: Deutsch-Jozsa One-Shot Oracle
  function mountDeutschOracle(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Deutsch-Jozsa 2-qubit quantum circuit solving constant vs balanced oracle in 1 query", "0 0 640 400");
    ctx.stage.append(svg);

    let oracle = "bal01"; // "const0" | "const1" | "bal01" | "bal10"
    let step = 3; // 0: init, 1: H, 2: Oracle, 3: H_final

    function oracleFn(x) {
      if (oracle === "const0") return 0;
      if (oracle === "const1") return 1;
      if (oracle === "bal01") return x;
      return 1 - x;
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 18, y: 20, width: 604, height: 360, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });

      const f0 = oracleFn(0);
      const f1 = oracleFn(1);
      const isBalanced = f0 !== f1;
      const s0 = f0 === 0 ? "+1" : "−1";
      const s1 = f1 === 0 ? "+1" : "−1";

      // Qubit wires
      const y0 = 132;
      const y1 = 238;
      ctx.shape(drawLayer, "line", { x1: 76, y1: y0, x2: 530, y2: y0, stroke: "var(--qm-axis)", "stroke-width": 2.6 });
      ctx.shape(drawLayer, "line", { x1: 76, y1: y1, x2: 530, y2: y1, stroke: "var(--qm-axis)", "stroke-width": 2.6 });
      ctx.shape(drawLayer, "text", { x: 46, y: y0 + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-blue)" }, "|0⟩");
      ctx.shape(drawLayer, "text", { x: 46, y: y1 + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-gold)" }, "|1⟩");

      // Step 1: H gates
      for (const y of [y0, y1]) {
        ctx.shape(drawLayer, "rect", {
          x: 132,
          y: y - 24,
          width: 48,
          height: 48,
          rx: 10,
          fill: step >= 1 ? "var(--qm-sky-bg, var(--qm-blue-fill))" : "var(--qm-panel-alt)",
          stroke: step >= 1 ? "var(--qm-blue)" : "var(--qm-grid)",
          "stroke-width": 2.4,
        });
        ctx.shape(drawLayer, "text", { x: 156, y: y + 6, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--qm-ink)" }, "H");
      }

      // Step 2: Oracle U_f box spanning both wires
      ctx.shape(drawLayer, "rect", {
        x: 248,
        y: y0 - 30,
        width: 112,
        height: y1 - y0 + 60,
        rx: 14,
        fill: step >= 2 ? "var(--qm-violet-fill)" : "var(--qm-panel-alt)",
        stroke: step >= 2 ? "var(--qm-violet)" : "var(--qm-grid)",
        "stroke-width": 2.6,
      });
      ctx.shape(drawLayer, "text", { x: 304, y: 176, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "var(--qm-violet)" }, "Oracle U_f");
      ctx.shape(drawLayer, "text", { x: 304, y: 200, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-ink)" }, step >= 2 ? `Kickback (${s0}, ${s1})` : "Hidden f(x)");

      // Step 3: Final H on q0 + Measurement meter
      ctx.shape(drawLayer, "rect", {
        x: 416,
        y: y0 - 24,
        width: 48,
        height: 48,
        rx: 10,
        fill: step >= 3 ? "var(--qm-mint-fill)" : "var(--qm-panel-alt)",
        stroke: step >= 3 ? "var(--qm-mint)" : "var(--qm-grid)",
        "stroke-width": 2.4,
      });
      ctx.shape(drawLayer, "text", { x: 440, y: y0 + 6, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--qm-ink)" }, "H");

      // Detector badge on q0
      const outState = step < 3 ? "|?⟩" : isBalanced ? "|1⟩" : "|0⟩";
      const outCol = step < 3 ? "var(--qm-muted)" : isBalanced ? "var(--qm-gold)" : "var(--qm-mint)";
      ctx.shape(drawLayer, "rect", {
        x: 500,
        y: y0 - 28,
        width: 96,
        height: 56,
        rx: 14,
        fill: step >= 3 ? (isBalanced ? "var(--qm-gold-fill)" : "var(--qm-mint-fill)") : "var(--qm-panel-alt)",
        stroke: outCol,
        "stroke-width": 2.4,
      });
      ctx.shape(drawLayer, "text", { x: 548, y: y0 + 6, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: outCol }, outState);

      // Slice annotation at bottom
      const desc =
        step === 0 ? "Start: |0⟩ ⊗ |1⟩"
          : step === 1 ? "After H⊗H: (|0⟩+|1⟩)/√2 ⊗ (|0⟩−|1⟩)/√2"
          : step === 2 ? `After U_f: (${s0}|0⟩ ${s1}|1⟩)/√2 ⊗ |−⟩`
          : isBalanced ? "100% |1⟩ → BALANCED in 1 quantum query!" : "100% |0⟩ → CONSTANT in 1 quantum query!";

      ctx.shape(drawLayer, "rect", { x: 56, y: 298, width: 528, height: 60, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 320, y: 334, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: step >= 3 ? outCol : "var(--qm-ink)" }, desc);

      addReadout(ctx, [
        ["Secret Oracle", `f(0)=${f0}, f(1)=${f1}`],
        ["Oracle Type", isBalanced ? "Balanced (f(0)≠f(1))" : "Constant (f(0)=f(1))"],
        ["Queries Used", step >= 2 ? "1 quantum query (vs 2 classical!)" : "0"],
        ["Measured q₀", step >= 3 ? (isBalanced ? "100% |1⟩" : "100% |0⟩") : "Pending H"],
      ]);

      setStatus(ctx, step >= 3 ? (isBalanced ? "Measured |1⟩! Oracle is Balanced in ONE shot!" : "Measured |0⟩! Oracle is Constant in ONE shot!") : "Step through H → Oracle → H!", step >= 3 ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["const0", "Const 0"],
          ["const1", "Const 1"],
          ["bal01", "Bal (x)"],
          ["bal10", "Bal (1−x)"],
        ],
        oracle,
        (v) => {
          oracle = v;
          step = 3;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⚡ Run 1-Shot", () => { step = 3; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Step ▶", () => { step = (step + 1) % 4; ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
      ctx.btn("↺ Reset", () => { step = 0; ctx.sfx.pop(); render(); }, { className: "qm-btn-mint" }),
    ]);

    render();
  }

  // 11. PhD: Grover Search Amplification
  function mountGroverSearch(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Grover amplitude amplification bar chart with oracle flip and diffusion about the mean", "0 0 640 400");
    ctx.stage.append(svg);

    let N = 4;
    let target = 2;
    let amps = [];
    let nextPhase = "oracle"; // "oracle" | "diffusion"
    let iters = 0;

    function resetUniform() {
      const val = 1 / Math.sqrt(N);
      amps = Array.from({ length: N }, () => val);
      nextPhase = "oracle";
      iters = 0;
    }

    function stepOracle() {
      amps[target] = -amps[target];
      nextPhase = "diffusion";
      ctx.sfx.pop();
    }

    function stepDiffusion() {
      const mean = amps.reduce((s, v) => s + v, 0) / N;
      amps = amps.map((v) => 2 * mean - v);
      nextPhase = "oracle";
      iters++;
      ctx.sfx.chime();
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitLayer = ctx.shape(svg, "g", {});

    function render() {
      drawLayer.replaceChildren();
      hitLayer.replaceChildren();

      ctx.shape(drawLayer, "rect", { x: 18, y: 20, width: 604, height: 360, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });

      const zeroY = 232;
      const barScale = 148;
      ctx.shape(drawLayer, "line", { x1: 52, y1: zeroY, x2: 590, y2: zeroY, stroke: "var(--qm-axis)", "stroke-width": 2 });

      const mean = amps.reduce((s, v) => s + v, 0) / N;
      const meanY = zeroY - mean * barScale;
      ctx.shape(drawLayer, "line", { x1: 52, y1: meanY, x2: 590, y2: meanY, stroke: "var(--qm-violet)", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "line", { x1: 448, y1: 42, x2: 472, y2: 42, stroke: "var(--qm-violet)", "stroke-width": 2.4, "stroke-dasharray": "5 3" });
      ctx.shape(drawLayer, "text", { x: 478, y: 46, "text-anchor": "start", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-violet)" }, `Mean μ = ${fmt(mean)}`);

      const spanW = 504;
      const slotW = spanW / N;
      const barW = Math.min(64, slotW * 0.62);

      amps.forEach((a, i) => {
        const bx = 68 + i * slotW + (slotW - barW) / 2;
        const h = Math.abs(a) * barScale;
        const by = a >= 0 ? zeroY - h : zeroY;
        const isTarget = i === target;
        const col = isTarget ? "var(--qm-gold-stroke)" : "var(--qm-blue)";
        const fill = isTarget ? "var(--qm-gold-fill)" : "var(--qm-blue-fill)";

        ctx.shape(drawLayer, "rect", {
          x: bx,
          y: by,
          width: barW,
          height: Math.max(2, h),
          rx: 6,
          fill: isTarget ? "var(--qm-gold-stroke)" : col,
          opacity: isTarget ? 0.92 : 0.72,
        });
        ctx.shape(drawLayer, "rect", {
          x: bx - 4,
          y: 44,
          width: barW + 8,
          height: 312,
          rx: 8,
          fill: isTarget ? fill : "transparent",
          opacity: 0.25,
        });
        ctx.shape(drawLayer, "text", {
          x: bx + barW / 2,
          y: a >= 0 ? by - 8 : by + h + 16,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          fill: isTarget ? "var(--qm-gold)" : "var(--qm-ink)",
        }, `${Math.round(a * a * 100)}%`);
        ctx.shape(drawLayer, "text", {
          x: bx + barW / 2,
          y: 356,
          "text-anchor": "middle",
          "font-size": 12.5,
          "font-weight": 800,
          fill: isTarget ? "var(--qm-gold)" : "var(--qm-muted)",
        }, isTarget ? `★|${i}⟩` : `|${i}⟩`);

        const hit = ctx.shape(hitLayer, "rect", {
          x: bx - 6,
          y: 44,
          width: barW + 12,
          height: 316,
          fill: "transparent",
          class: "qm-clickable",
          "aria-label": `Select target item ${i}`,
        });
        hit.addEventListener("click", () => {
          target = i;
          resetUniform();
          ctx.sfx.pop();
          render();
        });
      });

      const pTarget = clamp(amps[target] * amps[target], 0, 1);
      const optIters = N === 4 ? 1 : 2;
      addReadout(ctx, [
        ["Search Space", `N = ${N} items (target ★|${target}⟩)`],
        ["Iterations Done", `${iters} (optimal ≈ ${optIters})`],
        ["Target Probability", `${(pTarget * 100).toFixed(1)}%`, "var(--qm-gold)"],
        ["Next Step", nextPhase === "oracle" ? "Oracle Flip (−1)" : "Diffusion (Reflect μ)"],
      ]);

      if (pTarget > 0.94) {
        setStatus(ctx, `Target ★|${target}⟩ boosted to ${(pTarget * 100).toFixed(1)}% in ${iters} step(s)!`, "good");
      } else {
        setStatus(ctx, "Tap Oracle Flip then Diffusion Reflect (or tap any bar)!", "");
      }
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [4, "N = 4"],
          [8, "N = 8"],
        ],
        N,
        (v) => {
          N = Number(v);
          if (target >= N) target = N - 1;
          resetUniform();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("① Oracle Flip", () => { stepOracle(); render(); }, { className: "qm-btn-amber" }),
      ctx.btn("② Diffusion Reflect", () => { stepDiffusion(); render(); }, { className: "qm-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⚡ Full Step (O+D)", () => {
        if (nextPhase === "oracle") stepOracle();
        stepDiffusion();
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => { resetUniform(); ctx.sfx.pop(); render(); }, { className: "qm-btn-mint" }),
    ]);

    resetUniform();
    render();
  }

  // 12. PhD: 3-Qubit Bit-Flip Error Code
  function mountBitFlipCode(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("3-qubit bit-flip repetition code with syndrome parity check and recovery", "0 0 640 400");
    ctx.stage.append(svg);

    let initKind = "plus"; // "plus" | "zero" | "one" | "tilt"
    let flips = [false, false, false];
    let syndromeMeasured = false;
    let corrected = false;

    function baseCoeffs() {
      if (initKind === "zero") return [1, 0];
      if (initKind === "one") return [0, 1];
      if (initKind === "tilt") return [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
      return [Math.SQRT1_2, Math.SQRT1_2];
    }

    function computeSyndrome() {
      const b0 = flips[0] ? 1 : 0;
      const b1 = flips[1] ? 1 : 0;
      const b2 = flips[2] ? 1 : 0;
      const z01 = b0 === b1 ? "+1" : "−1";
      const z12 = b1 === b2 ? "+1" : "−1";
      let guess = -1;
      if (z01 === "−1" && z12 === "+1") guess = 0;
      else if (z01 === "−1" && z12 === "−1") guess = 1;
      else if (z01 === "+1" && z12 === "−1") guess = 2;
      return { z01, z12, guess };
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitLayer = ctx.shape(svg, "g", {});

    function toggleFlip(q) {
      flips[q] = !flips[q];
      syndromeMeasured = false;
      corrected = false;
      ctx.sfx.boing();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      hitLayer.replaceChildren();

      const [a, b] = baseCoeffs();
      const s0 = flips.map((f) => (f ? "1" : "0")).join("");
      const s1 = flips.map((f) => (f ? "0" : "1")).join("");
      const syn = computeSyndrome();
      const flipCount = flips.filter(Boolean).length;
      const cleanState = flipCount === 0;

      ctx.shape(drawLayer, "rect", { x: 18, y: 20, width: 604, height: 360, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });

      // 3 physical qubit rails
      const ys = [104, 178, 252];
      ys.forEach((y, q) => {
        ctx.shape(drawLayer, "line", { x1: 96, y1: y, x2: 534, y2: y, stroke: "var(--qm-axis)", "stroke-width": 2.6 });
        ctx.shape(drawLayer, "text", { x: 52, y: y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, q === 0 ? "|ψ⟩" : "|0⟩");

        // Error X block (tap directly to inject/clear bit flip!)
        const flipped = flips[q];
        ctx.shape(drawLayer, "rect", {
          x: 214,
          y: y - 22,
          width: 96,
          height: 44,
          rx: 12,
          fill: flipped ? "var(--qm-coral-fill)" : "var(--qm-panel-alt)",
          stroke: flipped ? "var(--qm-coral)" : "var(--qm-grid)",
          "stroke-width": 2.4,
        });
        ctx.shape(drawLayer, "text", {
          x: 262,
          y: y + 5,
          "text-anchor": "middle",
          "font-size": 13.5,
          "font-weight": 800,
          fill: flipped ? "var(--qm-coral)" : "var(--qm-muted)",
        }, flipped ? `⚡ X on q${q}` : `q${q}: Clean`);

        const hit = ctx.shape(hitLayer, "rect", {
          x: 210,
          y: y - 24,
          width: 104,
          height: 48,
          fill: "transparent",
          class: "qm-clickable",
          "aria-label": `Toggle bit flip noise on qubit ${q}`,
        });
        hit.addEventListener("click", () => toggleFlip(q));
      });

      // Encoder gate on left
      ctx.shape(drawLayer, "rect", { x: 106, y: 74, width: 72, height: 206, rx: 12, fill: "var(--qm-blue-fill)", stroke: "var(--qm-blue)", "stroke-width": 2.2 });
      ctx.shape(drawLayer, "text", { x: 142, y: 182, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-blue-ink)" }, "Encode");

      // Syndrome & Corrector box on right
      ctx.shape(drawLayer, "rect", {
        x: 364,
        y: 74,
        width: 216,
        height: 206,
        rx: 14,
        fill: syndromeMeasured ? "var(--qm-violet-fill)" : "var(--qm-panel-alt)",
        stroke: syndromeMeasured ? "var(--qm-violet)" : "var(--qm-panel-stroke)",
        "stroke-width": 2.2,
      });
      ctx.shape(drawLayer, "text", { x: 472, y: 112, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-violet)" }, "Syndrome Parity");
      ctx.shape(drawLayer, "text", { x: 472, y: 152, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, syndromeMeasured ? `Z₀Z₁ = ${syn.z01}` : "Z₀Z₁ = ?");
      ctx.shape(drawLayer, "text", { x: 472, y: 184, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, syndromeMeasured ? `Z₁Z₂ = ${syn.z12}` : "Z₁Z₂ = ?");
      ctx.shape(drawLayer, "text", { x: 472, y: 234, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: syn.guess >= 0 ? "var(--qm-coral)" : "var(--qm-mint)" },
        syndromeMeasured ? (syn.guess >= 0 ? `Suspect: q${syn.guess}` : "No single flip") : "Tap Syndrome Check",
      );

      // Physical state display at bottom
      ctx.shape(drawLayer, "rect", { x: 40, y: 298, width: 560, height: 62, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: cleanState ? "var(--qm-mint)" : "var(--qm-coral)" },
        `Physical State: ${fmt(a)}|${s0}⟩ + ${fmt(b)}|${s1}⟩`,
      );
      ctx.shape(drawLayer, "text", { x: 320, y: 346, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--qm-muted)" },
        cleanState ? "Encoded α|000⟩ + β|111⟩ intact (Fidelity 100%)!" : flipCount === 3 ? "Logical X error (000↔111)! >1 flips fooled distance-3 code." : `${flipCount} bit-flip(s) active — superposition preserved!`,
      );

      addReadout(ctx, [
        ["Encoded State", `${fmt(a)}|${s0}⟩ + ${fmt(b)}|${s1}⟩`],
        ["Syndrome (Z₀Z₁, Z₁Z₂)", syndromeMeasured ? `(${syn.z01}, ${syn.z12})` : "Unmeasured"],
        ["Logical Fidelity", cleanState ? "100.0%" : "0.0% (needs fix)", cleanState ? "var(--qm-mint)" : "var(--qm-coral)"],
      ]);

      if (corrected && cleanState) {
        setStatus(ctx, "Recovered α|000⟩ + β|111⟩ without peeking at α or β!", "good");
      } else if (flipCount >= 2) {
        setStatus(ctx, `${flipCount} flips active — distance-3 code fixes 1 flip cleanly.`, "warn");
      } else if (flipCount === 1) {
        setStatus(ctx, "1 bit flipped! Run Syndrome check, then Correct Flip.", "warn");
      } else {
        setStatus(ctx, "Tap q₀/q₁/q₂ to inject noise, then check Syndrome!", "");
      }
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["plus", "|+⟩"],
          ["zero", "|0⟩"],
          ["one", "|1⟩"],
          ["tilt", "30°"],
        ],
        initKind,
        (v) => {
          initKind = v;
          flips = [false, false, false];
          syndromeMeasured = false;
          corrected = false;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⚡ Flip q₀", () => toggleFlip(0), { className: "qm-btn-coral" }),
      ctx.btn("⚡ Flip q₁", () => toggleFlip(1), { className: "qm-btn-coral" }),
      ctx.btn("⚡ Flip q₂", () => toggleFlip(2), { className: "qm-btn-coral" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🔎 Syndrome", () => { syndromeMeasured = true; ctx.sfx.pop(); render(); }, { className: "qm-btn-violet" }),
      ctx.btn("🛠️ Correct Flip", () => {
        syndromeMeasured = true;
        const { guess } = computeSyndrome();
        if (guess >= 0) flips[guess] = !flips[guess];
        corrected = true;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        flips = [false, false, false];
        syndromeMeasured = false;
        corrected = false;
        ctx.sfx.pop();
        render();
      }, { className: "qm-btn-mint" }),
    ]);

    render();
  }

  S.create({
    id: "quantum",
    title: "Quantum Physics · Quantum Garden",
    icon: "✨",
    subtitle: "Waves, interference, entanglement, and quantum computing.",
    help: "Mix blue and gold waves, slide detectors across pond ripples, drag arrows on the Bloch sphere, catch Eve in BB84, and fix qubit errors.",
    chapters: [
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
        id: "probability-amplitudes",
        tier: "7-12",
        icon: "🎯",
        title: "Amplitudes Add Before Squaring",
        prompt: "Spin Path B's arrow φ so the two arrows add tip-to-tail—watch them reach 4× brightness or cancel to zero!",
        speech: {
          en: "Drag Path B's arrow! In quantum physics, arrows add tip to tail before we square their length.",
          fr: "Fais tourner la flèche du chemin B ! En physique quantique, on additionne les flèches avant de mettre au carré.",
          zh: "拖动路径B的相位箭头！在量子力学里，先让箭头首尾相加，再平方算概率。",
          yue: "拖動路徑 B 嘅相位箭嘴！喺量子力學入面，要先將箭嘴首尾相加，再平方計概率。",
        },
        biggerIdea: {
          summary: "Classical odds only ever add up bigger and bigger. Quantum probability arrows can point opposite ways and erase each other before you ever measure!",
          formula: "P = |α + βe^{iφ}|² = |α|² + |β|² + 2|α||β|cos φ  ∈ [0, 4|α|²]",
          note: "The cross term 2|α||β|cos φ is pure interference—positive at φ=0°, zero at 90°, negative at 180°.",
        },
        mount: mountProbabilityAmplitudes,
      },
      {
        id: "polarizer-paradox",
        tier: "7-12",
        icon: "🕶️",
        title: "Three-Polarizer Paradox",
        prompt: "Crossed 0° and 90° sunglasses block every drop of light—slide a 45° filter between them and light streams out!",
        speech: {
          en: "Crossed zero and ninety degree filters block all light, yet slipping a forty-five degree filter between them lets twelve point five percent shine through!",
          fr: "Deux filtres croisés à zéro et quatre-vingt-dix degrés bloquent toute lumière, mais un filtre à quarante-cinq degrés entre les deux la laisse passer !",
          zh: "垂直交叉的偏振片会挡住所有光，但在中间插一片四十五度偏振片，竟然会有百分之十二点五的光穿过去！",
          yue: "垂直交叉嘅偏振片會擋晒所有光，但喺中間插一片四十五度偏振片，竟然會有百分之十二點五嘅光穿過！",
        },
        biggerIdea: {
          summary: "Adding an extra filter sounds like it should block even more light, yet it gently tilts the photon's arrow halfway so part of it can step through the final gate.",
          formula: "I₁ = 50% (Filter 1),  I_out = 0.5·cos²(θ)·sin²(θ) = (1/8)sin²(2θ),  max = 12.5% at θ = 45°",
          note: "Each polarizer projects the state onto its axis (Malus's Law), changing the photon state rather than merely filtering hidden labels.",
        },
        mount: mountPolarizerParadox,
      },
      {
        id: "quantum-gates-x-z-h",
        tier: "hs",
        icon: "🎛️",
        title: "1-Qubit Gates: X, Z, H, S",
        prompt: "Tap X, Z, H, and S gates to flip amplitudes and twist phases, or drag the purple relative phase dial.",
        speech: {
          en: "Tap X, Z, H, and S gates to flip a qubit between zero and one or twist its relative phase dial.",
          fr: "Appuie sur les portes X, Z, H et S pour retourner un qubit ou faire tourner sa phase relative.",
          zh: "点击 X、Z、H 和 S 量子门，翻转比特或旋转相对相位盘。",
          yue: "撳 X、Z、H 同 S 量子門，翻轉位元或者旋轉相對相位盤。",
        },
        biggerIdea: {
          summary: "Quantum gates are tidy, reversible dances on a qubit's two arrows. X swaps who is who, Z turns the gold arrow backwards, and H blends them evenly.",
          formula: "X|0⟩=|1⟩,  Z(α|0⟩+β|1⟩)=α|0⟩−β|1⟩,  S|1⟩=i|1⟩,  HZH = X",
          note: "Every single-qubit gate is a 2×2 unitary matrix (U†U = I) preserving |α|² + |β|² = 1.",
        },
        mount: mountQuantumGates,
      },
      {
        id: "mach-zehnder-interferometer",
        tier: "hs",
        icon: "💎",
        title: "Mach-Zehnder Interferometer",
        prompt: "Slide the phase crystal φ to steer 100% of photons into D₀ or D₁—then block one arm to break the magic.",
        speech: {
          en: "Slide the phase crystal phi to steer photons to detector zero or one, then block one path to watch interference vanish.",
          fr: "Glisse le cristal de phase phi pour diriger tous les photons vers D zéro ou D un, puis bloque un bras pour casser l'interférence.",
          zh: "拖动相位晶体，把光子全部送到零号或一号探测器；再挡住一条路，看干涉怎样消失。",
          yue: "拖動相位晶體，將光子全部送到零號或一號探測器；再擋住一條路，睇干涉點樣消失。",
        },
        biggerIdea: {
          summary: "Inside the diamond of mirrors, a single photon takes both paths like a quiet whisper. Blocking either arm forces it to pick a side, turning a sure outcome into a coin toss.",
          formula: "P(D₀) = cos²(φ/2),  P(D₁) = sin²(φ/2)  (unblocked);  25% D₀, 25% D₁, 50% blocked",
          note: "Conditional on surviving the blocker, photons split 50/50 at BS₂ regardless of φ.",
        },
        mount: mountMachZehnder,
      },
      {
        id: "bloch-sphere-explorer",
        tier: "ug",
        icon: "🌐",
        title: "Bloch Sphere Explorer",
        prompt: "Drag ψ anywhere around the 3D Bloch globe to watch ⟨X⟩, ⟨Y⟩, and ⟨Z⟩ tilt, then measure in Z or X!",
        speech: {
          en: "Drag the state arrow around the Bloch sphere to watch expectation bars tilt, then measure along Z or X.",
          fr: "Fais glisser la flèche sur la sphère de Bloch pour voir les barres X, Y, Z bouger, puis mesure selon Z ou X.",
          zh: "在布洛赫球面上拖动量子态箭头，观察 X、Y、Z 期望值变化，再用 Z 基或 X 基测量。",
          yue: "喺布洛赫球面拖動量子態箭嘴，睇住 X、Y、Z 期望值變化，再用 Z 基或 X 基測量。",
        },
        biggerIdea: {
          summary: "Every pure single-qubit state lives on the surface of a snow-globe compass! North is |0⟩, South is |1⟩, and the equator holds every equal blend at different phase longitudes.",
          formula: "|ψ⟩ = cos(θ/2)|0⟩ + e^{iφ}sin(θ/2)|1⟩,  (⟨X⟩,⟨Y⟩,⟨Z⟩) = (sinθ cosφ, sinθ sinφ, cosθ)",
          note: "Global phase drops out; orthogonal states like |0⟩ and |1⟩ sit at antipodal points 180° apart on the sphere.",
        },
        mount: mountBlochSphere,
      },
      {
        id: "bell-entanglement-pairs",
        tier: "ug",
        icon: "🔗",
        title: "Bell Entangled Pairs",
        prompt: "Measure Alice's qubit and watch Bob's distant twin snap into step 100% of the time—even light-years away!",
        speech: {
          en: "Measure Alice's entangled qubit and watch Bob's distant twin match one hundred percent, even ten light-years apart.",
          fr: "Mesure le qubit d'Alice et regarde le jumeau lointain de Bob s'aligner instantanément à cent pour cent.",
          zh: "测量爱丽丝的纠缠量子比特，看远在光年之外的鲍勃也会百分之百瞬间关联。",
          yue: "測量愛麗絲嘅糾纏量子位元，睇住遠在光年之外嘅鮑勃都會百分百瞬間關聯。",
        },
        biggerIdea: {
          summary: "Entangled qubits share one joint secret rather than two separate coins. Alice's flip looks totally random on its own, yet Bob's twin always agrees—no matter how far apart they sit.",
          formula: "|Φ⁺⟩ = (|00⟩+|11⟩)/√2,  |Ψ⁺⟩ = (|01⟩+|10⟩)/√2  (non-factorizable Bell states)",
          note: "Because Alice's marginal distribution is 50/50 regardless of basis choice, entanglement creates correlation without faster-than-light signaling.",
        },
        mount: mountBellPairs,
      },
      {
        id: "bb84-quantum-key",
        tier: "ms",
        icon: "🔐",
        title: "BB84 Quantum Key & Eve",
        prompt: "Send 12 random Z/X photons to build a secret key—then turn on Eve the spy and catch her ~25% error trail!",
        speech: {
          en: "Send twelve random Z or X photons to build a sifted key, then switch on Eve the eavesdropper to catch her twenty-five percent error rate.",
          fr: "Envoie douze photons Z ou X pour créer une clé secrète, puis active Ève l'espionne pour repérer ses erreurs.",
          zh: "发送十二个随机 Z 基或 X 基光子生成筛选密钥，再打开窃听者伊芙，用百分之二十五的误码率把她抓出来。",
          yue: "發送十二粒隨機 Z 基或 X 基光子整篩選密鑰，再開著偷聽者伊芙，靠大約兩成半誤碼率捉住佢。",
        },
        biggerIdea: {
          summary: "If a spy peeks at a photon in the wrong orientation, she unknowingly scrambles it. Alice and Bob spot her footprints in their error rate and toss out the compromised key.",
          formula: "P(Eve wrong basis) = ½ × P(Bob bit flips) = ½ · ½ = 25% QBER",
          note: "No-cloning prevents Eve from copying unknown non-orthogonal states {|0⟩,|1⟩,|+⟩,|−⟩} without leaving statistical disturbance.",
        },
        mount: mountBB84,
      },
      {
        id: "deutsch-jozsa-oracle",
        tier: "ms",
        icon: "⚡",
        title: "Deutsch-Jozsa One-Shot Oracle",
        prompt: "Hide any constant or balanced rule inside U_f and discover which kind it is in just ONE quantum query!",
        speech: {
          en: "Pick a secret constant or balanced oracle and run H, Oracle, H to identify it in a single quantum query via phase kickback.",
          fr: "Choisis un oracle constant ou équilibré et exécute H, Oracle, H pour le reconnaître en une seule requête quantique.",
          zh: "选一个秘密的常函数或平衡函数黑盒，通过相位反冲，只需一次量子查询就能百分百分辨。",
          yue: "揀一個秘密常數或者平衡函數黑盒，靠相位反衝，只需要一次量子查詢就可以百分百分辨。",
        },
        biggerIdea: {
          summary: "A classical helper must check both 0 and 1 to tell if a rule is constant or balanced. Quantum phase kickback evaluates both inputs in superposition and reads their difference in one shot.",
          formula: "U_f(|+⟩|−⟩) = ((-1)^{f(0)}|0⟩ + (-1)^{f(1)}|1⟩)/√2 ⊗ |−⟩  →  H maps to |f(0)⊕f(1)⟩",
          note: "Measured q₀ is deterministically |0⟩ for constant f(0)=f(1) and |1⟩ for balanced f(0)≠f(1).",
        },
        mount: mountDeutschOracle,
      },
      {
        id: "grover-amplitude-amp",
        tier: "phd",
        icon: "🔍",
        title: "Grover Search Amplification",
        prompt: "Flip the secret item's sign with the Oracle, then reflect everyone around the mean μ to tower toward 100%!",
        speech: {
          en: "Flip the marked item upside down with the oracle, then reflect every bar across the mean to amplify the target in square root of N steps.",
          fr: "Inverse le signe de l'élément caché avec l'oracle, puis reflète toutes les barres autour de la moyenne pour amplifier la cible.",
          zh: "先用神谕把目标振幅翻负，再围绕平均值做扩散反射，在根号 N 步内把目标概率放大到接近百分百。",
          yue: "先用神諭將目標振幅反轉為負，再圍繞平均值做擴散反射，喺開方 N 步內將目標概率放大到接近百分百。",
        },
        biggerIdea: {
          summary: "Flipping one bar upside down pulls the average down just a hair—so reflecting every bar over that lowered average vaults the marked item high into the sky!",
          formula: "G = (2|s⟩⟨s| − I) O,  k_opt ≈ (π/4)√N  (100% at k=1 for N=4; 94.5% at k=2 for N=8)",
          note: "Amplitude amplification achieves the provably optimal O(√N) quadratic speedup over unstructured O(N) classical search.",
        },
        mount: mountGroverSearch,
      },
      {
        id: "bit-flip-error-code",
        tier: "phd",
        icon: "🛡️",
        title: "3-Qubit Bit-Flip Error Code",
        prompt: "Spread one qubit across three rails, zap any rail with noise, and fix it using parity checks without peeking!",
        speech: {
          en: "Encode one qubit across three rails, flip any qubit with noise, check the Z parity syndrome, and heal the state without collapsing it.",
          fr: "Encode un qubit sur trois rails, simule une erreur, mesure le syndrome de parité et corrige le bit sans détruire la superposition.",
          zh: "把一个量子比特编码成三量子比特，给任意一条轨道加翻转噪声，测量奇偶伴随子并完美纠错，同时不破坏叠加态。",
          yue: "將一個量子位元編碼成三個量子位元，喺任何一條軌加翻轉雜訊，測量奇偶伴隨子並完美糾錯，唔會破壞疊加態。",
        },
        biggerIdea: {
          summary: "We must never look directly at α or β, or the wave collapses. Instead, we ask neighbors 'Do you match?' (Z₀Z₁ and Z₁Z₂) to spot and heal the lone flipped twin!",
          formula: "α|0⟩+β|1⟩ → α|000⟩+β|111⟩;  Syndromes (Z₀Z₁, Z₁Z₂): (+,+)=OK, (−,+)=q₀, (−,−)=q₁, (+,−)=q₂",
          note: "Stabilizer measurements project errors onto a discrete syndrome without extracting logical information about α/β.",
        },
        mount: mountBitFlipCode,
      },
    ],
  });
})();
