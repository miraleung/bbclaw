/* Physics · Motion Lab — 68 interactive chapters across 8 units from Ages 3–6 to PhD + Extra Material. */
(() => {
  const S = window.StemStudio;
  const EC = window.StemEngines?.common;
  const clamp = (v, lo, hi) => (EC ? EC.clamp(v, lo, hi) : Math.max(lo, Math.min(hi, v)));
  const lerp = (a, b, t) => (EC ? EC.lerp(a, b, t) : a + (b - a) * t);
  const safeDiv = (n, d, fb = 0) =>
    EC ? EC.safeDiv(n, d, fb) : !Number.isFinite(n) || !Number.isFinite(d) || d === 0 ? fb : n / d;
  const fmt = (v, d = 2, fb = "0") => {
    if (EC) return EC.fmt(v, d, fb);
    if (!Number.isFinite(v)) return fb;
    const n = Math.abs(v) < 1e-9 ? 0 : v;
    return n.toFixed(d);
  };
  const fmtInt = (v) => {
    if (!Number.isFinite(v)) return "0";
    const r = Math.round(v * 10) / 10;
    return Math.abs(r - Math.round(r)) < 1e-6 ? String(Math.round(r)) : r.toFixed(1);
  };

  function wrapCtx(ctx) {
    if (ctx._physWrapped) return ctx;
    const origShape = ctx.shape;
    ctx.shape = (parent, tag, attrs, text) =>
      origShape(
        parent,
        tag,
        tag === "text" ? { fill: "var(--phys-svg-ink)", ...(attrs || {}) } : attrs,
        text,
      );
    const origStatus = ctx.status;
    ctx.status = (msg, tone = "") => {
      const s = String(msg || "");
      origStatus(s.length > 78 ? s.slice(0, 77) + "…" : s, tone);
    };
    ctx._physWrapped = true;
    return ctx;
  }

  function moveHandle(g, x, y, color = null) {
    if (!g || !Number.isFinite(x) || !Number.isFinite(y)) return;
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
      t.setAttribute("y", Number(y) + 5);
    }
  }

  function addReadout(ctx, rows) {
    if (EC?.readout) {
      EC.readout(ctx, rows);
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
    const row = ctx.E("div", { class: "phys-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function pathFromPoints(pts) {
    if (!Array.isArray(pts) || !pts.length) return "";
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i];
      if (!p || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) continue;
      out.push((out.length === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1));
    }
    return out.join(" ");
  }

  function makeClip(ctx, svg, id, x = 36, y = 16, width = 568, height = 368, rx = 14) {
    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id });
    ctx.shape(clip, "rect", { x, y, width, height, rx });
    return `url(#${id})`;
  }

  function drawArrow(ctx, parent, x1, y1, x2, y2, color, opts = {}) {
    const { width = 3.5, dash = "", headSize = 11, opacity = 1 } = opts;
    if (!Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2)) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy);
    if (len < 2) {
      ctx.shape(parent, "circle", { cx: x1, cy: y1, r: 4, fill: color, opacity });
      return;
    }
    const ux = dx / len;
    const uy = dy / len;
    const hs = Math.min(headSize, len * 0.65);
    const sx = x2 - ux * (hs * 0.72);
    const sy = y2 - uy * (hs * 0.72);
    const attrs = {
      x1: fmt(x1, 1),
      y1: fmt(y1, 1),
      x2: fmt(sx, 1),
      y2: fmt(sy, 1),
      stroke: color,
      "stroke-width": width,
      "stroke-linecap": "round",
      opacity,
    };
    if (dash) attrs["stroke-dasharray"] = dash;
    ctx.shape(parent, "line", attrs);
    const ang = Math.atan2(dy, dx);
    const p1 = `${x2.toFixed(1)},${y2.toFixed(1)}`;
    const p2 = `${(x2 - hs * Math.cos(ang - 0.44)).toFixed(1)},${(y2 - hs * Math.sin(ang - 0.44)).toFixed(1)}`;
    const p3 = `${(x2 - hs * Math.cos(ang + 0.44)).toFixed(1)},${(y2 - hs * Math.sin(ang + 0.44)).toFixed(1)}`;
    ctx.shape(parent, "polygon", { points: `${p1} ${p2} ${p3}`, fill: color, opacity });
  }

  function callout(ctx, parent, x, y, text, opts = {}) {
    if (EC?.callout) {
      return EC.callout(ctx, parent, x, y, text, {
        bg: "var(--phys-svg-panel)",
        stroke: "var(--phys-svg-panel-stroke)",
        color: "var(--phys-svg-ink)",
        ...opts,
      });
    }
    return ctx.shape(parent, "text", {
      x: clamp(x, 42, 598),
      y: clamp(y, 24, 378),
      "text-anchor": "middle",
      "font-size": opts.fontSize || 12,
      "font-weight": 800,
      fill: opts.color || "var(--phys-svg-ink)",
    }, text);
  }

  window.BabyPhysKit = {
    clamp,
    lerp,
    safeDiv,
    fmt,
    fmtInt,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    pathFromPoints,
    makeClip,
    drawArrow,
    callout,
  };

  // =========================================================================
  // UNIT 1 (Ages 3–6, Synchronous): Wonder & Motion (8 chapters)
  // =========================================================================

  // 1.1 (Preserved Ch.0): Sled Ramp & Friction
  function mountSledRamp(ctx) {
    const svg = ctx.svg("Two sleds racing down adjustable friction ramps", "0 0 640 400");
    ctx.stage.append(svg);

    let angle = 24;
    let surface = "ice";
    let blueMass = 4;
    let time = 0;
    let rafId = null;
    let lastTs = 0;
    let finished = false;

    const surfaces = {
      ice: { label: "Ice (μ=0.04)", mu: 0.04, color: "#38bdf8" },
      wood: { label: "Wood (μ=0.22)", mu: 0.22, color: "#d97706" },
      grass: { label: "Grass (μ=0.48)", mu: 0.48, color: "#16a34a" },
    };

    const g = 9.8;
    const rampLen = 430;
    const rampX0 = 96;
    const laneYs = [84, 212];

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    function accel() {
      const rad = (angle * Math.PI) / 180;
      const mu = surfaces[surface].mu;
      return g * Math.max(0, Math.sin(rad) - mu * Math.cos(rad));
    }

    function dropY() {
      return clamp(150 * Math.sin((angle * Math.PI) / 180), 22, 130);
    }

    const rampHandle = ctx.handle(handleLayer, rampX0 + rampLen, laneYs[0] + dropY(), {
      color: "#d97706",
      r: 13,
      hitR: 26,
      label: "↕",
      pulse: true,
      attrs: { "aria-label": "Drag ramp end up or down to tilt angle" },
      onDrag: {
        onMove: (_, py) => {
          const d = clamp(py - laneYs[0], 22, 130);
          const next = clamp(Math.round((Math.asin(d / 150) * 180) / Math.PI), 6, 44);
          if (next !== angle) {
            angle = next;
            resetRun(false);
          }
        },
      },
    });

    function resetRun(announce = true) {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      time = 0;
      finished = false;
      if (announce) ctx.sfx.pop();
      render();
    }

    function startRace() {
      resetRun(false);
      if (accel() <= 0.01) {
        ctx.sfx.boing();
        ctx.status("Stuck! Friction holds the sleds still — drag the ramp steeper or pick Ice!", "warn");
        return;
      }
      ctx.sfx.whoosh();
      lastTs = 0;
      const tick = (now) => {
        if (!lastTs) lastTs = now;
        time += Math.min((now - lastTs) / 1000, 0.05);
        lastTs = now;
        const dist = 0.5 * accel() * time * time;
        if (dist >= 5) {
          finished = true;
          rafId = null;
          ctx.sfx.win();
          render();
          return;
        }
        render();
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    function render() {
      sceneLayer.replaceChildren();
      const a = accel();
      const dist = Math.min(5, 0.5 * a * time * time);
      const ratio = dist / 5;
      const dy = dropY();
      const endX = rampX0 + rampLen;
      const deg = (Math.atan2(dy, rampLen) * 180) / Math.PI;
      const surf = surfaces[surface];

      laneYs.forEach((y0, lane) => {
        const yEnd = y0 + dy;
        ctx.shape(sceneLayer, "line", {
          x1: rampX0,
          y1: y0,
          x2: endX,
          y2: yEnd,
          stroke: surf.color,
          "stroke-width": 10,
          "stroke-linecap": "round",
        });

        const sx = rampX0 + rampLen * ratio;
        const sy = y0 + dy * ratio;
        const sledFill = lane === 0 ? "var(--phys-svg-blue)" : "var(--phys-svg-amber)";
        ctx.shape(sceneLayer, "rect", {
          x: sx - 20,
          y: sy - 28,
          width: 40,
          height: 24,
          rx: 7,
          fill: sledFill,
          stroke: "var(--phys-svg-ink)",
          "stroke-width": 2,
          transform: `rotate(${deg.toFixed(1)} ${sx} ${sy})`,
        });
        ctx.shape(
          sceneLayer,
          "text",
          { x: sx, y: sy - 36, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--phys-svg-ink)" },
          lane === 0 ? `${blueMass} kg` : "1 kg",
        );
      });

      moveHandle(rampHandle, endX, laneYs[0] + dy);

      if (finished) {
        ctx.status("🌟 Tie finish! Both masses share the exact same acceleration a = g(sin θ − μ cos θ)!", "good");
      } else if (!rafId) {
        ctx.status("Drag the orange ↕ ramp handle to tilt, pick a surface, and tap ▶ Slide!");
      }

      addReadout(ctx, [
        ["Ramp Angle", `${angle}°`],
        ["Surface", surf.label],
        ["Acceleration", `${fmt(a)} m/s²`, a > 0 ? "var(--phys-svg-green)" : "var(--phys-svg-coral)"],
        ["Distance", `${fmt(dist)} / 5.00 m`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "ice", label: "🧊 Ice" },
          { value: "wood", label: "🪵 Wood" },
          { value: "grass", label: "🌿 Grass" },
        ],
        surface,
        (v) => {
          surface = v;
          resetRun(false);
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("▶ Slide", startRace, { primary: true }),
      ctx.btn("⚖️ Blue 4↔8 kg", () => {
        blueMass = blueMass === 4 ? 8 : 4;
        resetRun();
      }, { className: "phys-btn-sky" }),
      ctx.btn("↺ Reset", () => resetRun(true)),
    ]);

    render();
  }

  // 1.2 (Preserved): Balance Seesaw & Torques
  function mountBalanceSeesaw(ctx) {
    const svg = ctx.svg("Tilting seesaw beam with numbered peg holes at distances 1, 2, 3", "0 0 640 400");
    ctx.stage.append(svg);

    const pegs = new Map([
      [-3, 0],
      [-2, 2],
      [-1, 0],
      [1, 0],
      [2, 0],
      [3, 0],
    ]);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function netTorque() {
      let t = 0;
      for (const [pos, wt] of pegs.entries()) t += pos * wt;
      return t;
    }

    function togglePeg(pos) {
      const cur = pegs.get(pos) || 0;
      const next = (cur + 1) % 4;
      pegs.set(pos, next);
      if (netTorque() === 0) ctx.sfx.win();
      else ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();
      clickLayer.replaceChildren();

      const tau = netTorque();
      const tiltDeg = clamp(tau * 3.2, -18, 18);
      const cx = 320;
      const cy = 248;

      ctx.shape(layer, "polygon", {
        points: `${cx},${cy + 6} ${cx - 42},${cy + 88} ${cx + 42},${cy + 88}`,
        fill: "#f59e0b",
        stroke: "#92400e",
        "stroke-width": 2.5,
      });

      const beamG = ctx.shape(layer, "g", {
        transform: `rotate(${tiltDeg.toFixed(1)} ${cx} ${cy})`,
      });
      const rx = 10;
      ctx.shape(beamG, "path", {
        d: `M ${88 + rx} ${cy - 10} L ${552 - rx} ${cy - 10} A ${rx} ${rx} 0 0 1 ${552 - rx} ${cy + 10} L ${88 + rx} ${cy + 10} A ${rx} ${rx} 0 0 1 ${88 + rx} ${cy - 10} Z`,
        fill: tau === 0 ? "var(--phys-svg-green)" : "var(--phys-svg-coral)",
      });
      ctx.shape(layer, "circle", { cx, cy, r: 13, fill: "#fef3c7", stroke: "#92400e", "stroke-width": 2.5 });

      const clickG = ctx.shape(clickLayer, "g", {
        transform: `rotate(${tiltDeg.toFixed(1)} ${cx} ${cy})`,
      });

      for (const pos of [-3, -2, -1, 1, 2, 3]) {
        const px = cx + pos * 72;
        const wt = pegs.get(pos) || 0;

        const btnG = ctx.shape(clickG, "g", {
          class: "phys-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Toggle weight at position ${pos}`,
        });
        ctx.shape(btnG, "rect", { x: px - 24, y: cy - 110, width: 48, height: 125, rx: 10, fill: "transparent" });
        btnG.addEventListener("click", () => togglePeg(pos));

        ctx.shape(beamG, "circle", { cx: px, cy, r: 6, fill: "var(--phys-svg-on-accent)" });
        ctx.shape(
          beamG,
          "text",
          { x: px, y: cy + 30, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--phys-svg-ink)" },
          `${Math.abs(pos)}m`,
        );

        for (let k = 0; k < wt; k++) {
          ctx.shape(beamG, "rect", {
            x: px - 20,
            y: cy - 38 - k * 28,
            width: 40,
            height: 25,
            rx: 6,
            fill: pos < 0 ? "var(--phys-svg-blue)" : "var(--phys-svg-violet)",
            stroke: "var(--phys-svg-panel)",
            "stroke-width": 2,
          });
          ctx.shape(
            beamG,
            "text",
            { x: px, y: cy - 21 - k * 28, "text-anchor": "middle", "font-size": 11.5, "font-weight": 900, fill: "var(--phys-svg-on-accent)" },
            "1kg",
          );
        }
      }

      const leftT = Math.abs([-3, -2, -1].reduce((s, p) => s + p * (pegs.get(p) || 0), 0));
      const rightT = [1, 2, 3].reduce((s, p) => s + p * (pegs.get(p) || 0), 0);

      ctx.status(
        tau === 0 && (leftT > 0 || rightT > 0)
          ? `⚖️ Balanced! Left torque (${leftT}) equals Right torque (${rightT})!`
          : "Tap pegs on the seesaw beam to add weights (0–3 kg) until Left = Right torque!",
        tau === 0 && leftT > 0 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Left Torque (Σ r·m)", `${leftT} kg·m`, "var(--phys-svg-blue)"],
        ["Right Torque (Σ r·m)", `${rightT} kg·m`, "var(--phys-svg-violet)"],
        ["Net Torque", `${tau > 0 ? "+" : ""}${tau} kg·m`, tau === 0 ? "var(--phys-svg-green)" : "var(--phys-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚖️ Quick 2kg@2 = 1kg@?", () => {
        pegs.set(-3, 0);
        pegs.set(-2, 2);
        pegs.set(-1, 0);
        pegs.set(1, 0);
        pegs.set(2, 0);
        pegs.set(3, 0);
        ctx.sfx.pop();
        render();
      }, { className: "phys-btn-sky" }),
      ctx.btn("↺ Clear Beam", () => {
        for (const k of pegs.keys()) pegs.set(k, 0);
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 1.3 (3-6): Magnet Push-Pull
  function mountMagnetPushPull(ctx) {
    const svg = ctx.svg("Two bar magnets attracting or repelling with steel paperclips", "0 0 640 400");
    ctx.stage.append(svg);

    let rightX = 430;
    let rightFlipped = false; // false => [N|S] vs [N|S] => S faces N (Attract!)
    let leftPos = 180;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const dragHandle = ctx.handle(handleLayer, rightX, 200, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "🧲",
      pulse: true,
      attrs: { "aria-label": "Drag right magnet left or right" },
      onDrag: {
        onMove: (px) => {
          rightX = clamp(Math.round(px), 296, 540);
          ctx.sfx.tone(240 + (540 - rightX) * 0.9, 0.04);
          render();
        },
      },
    });

    function drawBarMagnet(x, y, leftColor, rightColor, leftLbl, rightLbl) {
      ctx.shape(layer, "rect", { x: x - 56, y: y - 24, width: 56, height: 48, rx: 8, fill: leftColor, stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "rect", { x, y: y - 24, width: 56, height: 48, rx: 8, fill: rightColor, stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: x - 28, y: y + 6, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, leftLbl);
      ctx.shape(layer, "text", { x: x + 28, y: y + 6, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, rightLbl);
    }

    function render() {
      layer.replaceChildren();
      const gapPx = Math.max(20, rightX - leftPos - 112);
      const attract = !rightFlipped; // Left magnet is [N | S], right is [N | S] if !flipped (S faces N => attract)
      const strength = clamp(Math.round((24000 / (gapPx * gapPx + 400)) * 10) / 10, 0.4, 9.9);

      // Field arches between facing poles
      const p1 = leftPos + 56;
      const p2 = rightX - 56;
      const midX = (p1 + p2) * 0.5;
      for (const h of [-86, -50, 50, 86]) {
        if (attract) {
          ctx.shape(layer, "path", {
            d: `M ${p1} ${200 + (h > 0 ? 12 : -12)} Q ${midX} ${200 + h} ${p2} ${200 + (h > 0 ? 12 : -12)}`,
            fill: "none",
            stroke: "var(--phys-svg-green)",
            "stroke-width": 2.2,
            "stroke-dasharray": "6 4",
            opacity: 0.75,
          });
        } else {
          ctx.shape(layer, "path", {
            d: `M ${p1} ${200 + (h > 0 ? 10 : -10)} Q ${p1 + gapPx * 0.38} ${200 + h * 0.85} ${midX - 6} ${200 + h * 1.15}`,
            fill: "none",
            stroke: "var(--phys-svg-coral)",
            "stroke-width": 2.2,
            "stroke-dasharray": "5 4",
          });
          ctx.shape(layer, "path", {
            d: `M ${p2} ${200 + (h > 0 ? 10 : -10)} Q ${p2 - gapPx * 0.38} ${200 + h * 0.85} ${midX + 6} ${200 + h * 1.15}`,
            fill: "none",
            stroke: "var(--phys-svg-coral)",
            "stroke-width": 2.2,
            "stroke-dasharray": "5 4",
          });
        }
      }

      drawBarMagnet(leftPos, 200, "var(--phys-svg-coral)", "var(--phys-svg-blue)", "N", "S");
      if (rightFlipped) {
        drawBarMagnet(rightX, 200, "var(--phys-svg-blue)", "var(--phys-svg-coral)", "S", "N");
      } else {
        drawBarMagnet(rightX, 200, "var(--phys-svg-coral)", "var(--phys-svg-blue)", "N", "S");
      }

      // Push / pull arrows
      if (attract) {
        drawArrow(ctx, layer, rightX - 64, 152, rightX - 108, 152, "var(--phys-svg-green)", { width: 4 });
        callout(ctx, layer, 320, 72, `PULL! Opposite poles (S ↔ N) attract (${fmt(strength, 1)} N)`, {
          color: "var(--phys-svg-green)",
          fontSize: 13,
        });
      } else {
        drawArrow(ctx, layer, rightX - 64, 152, rightX - 18, 152, "var(--phys-svg-coral)", { width: 4 });
        callout(ctx, layer, 320, 72, `PUSH! Same poles (S ↔ S) repel (${fmt(strength, 1)} N)`, {
          color: "var(--phys-svg-coral)",
          fontSize: 13,
        });
      }

      moveHandle(dragHandle, rightX, 200, attract ? "#0f6e56" : "#be123c");

      ctx.status(
        attract
          ? "Opposite poles pull together! Drag closer to feel the magnetic pull grow!"
          : "Same poles push away! Flip the poles or slide closer to feel the push!",
        attract ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Facing Poles", attract ? "S ↔ N (Opposite)" : "S ↔ S (Same)"],
        ["Action", attract ? "Attract (Pull)" : "Repel (Push)", attract ? "var(--phys-svg-green)" : "var(--phys-svg-coral)"],
        ["Gap Distance", `${Math.round(gapPx / 12)} cm`],
        ["Magnetic Force", `${fmt(strength, 1)} N`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🔄 Flip Right Poles", () => {
        rightFlipped = !rightFlipped;
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        rightX = 430;
        rightFlipped = false;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 1.4 (3-6): Bouncy Ball Energy
  function mountBouncyBall(ctx) {
    const svg = ctx.svg("Bouncing ball dropping from adjustable height showing rebound peaks and heat", "0 0 640 400");
    ctx.stage.append(svg);

    let dropH = 3.2; // meters [0.8..4.0]
    let surface = "rubber"; // rubber | wood | clay
    let simTime = 0;
    let running = false;
    let rafId = null;
    let lastTs = 0;

    const surfaces = {
      rubber: { label: "Super Rubber (e=0.88)", e: 0.88, color: "#0f6e56" },
      wood: { label: "Wood Floor (e=0.68)", e: 0.68, color: "#b45309" },
      clay: { label: "Soft Clay (e=0.25)", e: 0.25, color: "#be123c" },
    };

    const g = 9.8;
    const floorY = 338;
    const pxPerM = 64;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const heightHandle = ctx.handle(handleLayer, 150, floorY - dropH * pxPerM, {
      color: "#d97706",
      r: 13,
      hitR: 26,
      label: "🏀",
      pulse: true,
      attrs: { "aria-label": "Drag ball up or down to set drop height" },
      onDrag: {
        onMove: (_, py) => {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          running = false;
          simTime = 0;
          dropH = clamp(Math.round(((floorY - py) / pxPerM) * 10) / 10, 0.8, 4.0);
          ctx.sfx.tone(220 + dropH * 65, 0.04);
          render();
        },
      },
    });

    function ballStateAt(tSec) {
      const e = surfaces[surface].e;
      const t0 = Math.sqrt((2 * dropH) / g);
      if (tSec <= t0) {
        return { y: dropH - 0.5 * g * tSec * tSec, bounce: 0 };
      }
      let rem = tSec - t0;
      let vUp = Math.sqrt(2 * g * dropH) * e;
      let bounce = 1;
      for (let k = 0; k < 8; k++) {
        const dur = (2 * vUp) / g;
        if (dur < 0.04) return { y: 0, bounce };
        if (rem <= dur) {
          return { y: Math.max(0, vUp * rem - 0.5 * g * rem * rem), bounce };
        }
        rem -= dur;
        vUp *= e;
        bounce++;
      }
      return { y: 0, bounce };
    }

    function dropBall() {
      if (rafId) cancelAnimationFrame(rafId);
      simTime = 0;
      running = true;
      lastTs = 0;
      let lastBounce = 0;
      ctx.sfx.whoosh();
      const tick = (now) => {
        if (!lastTs) lastTs = now;
        simTime += Math.min((now - lastTs) / 1000, 0.04);
        lastTs = now;
        const st = ballStateAt(simTime);
        if (st.bounce > lastBounce) {
          lastBounce = st.bounce;
          ctx.sfx.boing();
        }
        if (simTime > 4.2 || (st.bounce > 1 && st.y <= 0.01 && Math.pow(surfaces[surface].e, st.bounce) < 0.08)) {
          running = false;
          rafId = null;
          render();
          return;
        }
        render();
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }

    function render() {
      layer.replaceChildren();
      const surf = surfaces[surface];
      const e = surf.e;

      // Floor slab
      ctx.shape(layer, "rect", { x: 48, y: floorY, width: 544, height: 22, rx: 8, fill: surf.color });

      // Bounce arc preview peaks for bounces 0..3
      const peakX = [150, 270, 380, 480];
      for (let b = 0; b < 4; b++) {
        const pk = dropH * Math.pow(e, 2 * b);
        const py = floorY - pk * pxPerM;
        ctx.shape(layer, "line", { x1: peakX[b] - 24, y1: py, x2: peakX[b] + 24, y2: py, stroke: "var(--phys-svg-muted)", "stroke-width": 2, "stroke-dasharray": "4 4" });
        ctx.shape(layer, "circle", { cx: peakX[b], cy: py - 14, r: 14, fill: "var(--phys-svg-amber-soft)", stroke: "var(--phys-svg-amber)", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: peakX[b], y: py - 34, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `${fmt(pk, 2)} m`);
      }

      const st = running ? ballStateAt(simTime) : { y: dropH, bounce: 0 };
      const ballX = running ? clamp(150 + simTime * 95, 150, 520) : 150;
      const ballY = floorY - st.y * pxPerM - 16;

      ctx.shape(layer, "circle", { cx: ballX, cy: ballY, r: 16, fill: "#ea580c", stroke: "var(--phys-svg-ink)", "stroke-width": 2.2 });
      moveHandle(heightHandle, 150, floorY - dropH * pxPerM);

      const keptPct = Math.round(e * e * 100);
      ctx.status(
        running
          ? `Bounce #${st.bounce}! Each bounce keeps ${keptPct}% of its height energy!`
          : "Drag the 🏀 ball high, pick a floor, and tap ▶ Drop Ball!",
      );
      addReadout(ctx, [
        ["Drop Height", `${fmt(dropH, 1)} m`],
        ["Floor Material", surf.label],
        ["Rebound #1", `${fmt(dropH * e * e, 2)} m (${keptPct}%)`, "var(--phys-svg-green)"],
        ["Lost to Heat/Sound", `${100 - keptPct}%`, "var(--phys-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "rubber", label: "Rubber" },
          { value: "wood", label: "Wood" },
          { value: "clay", label: "Clay" },
        ],
        surface,
        (v) => {
          surface = v;
          running = false;
          if (rafId) cancelAnimationFrame(rafId);
          rafId = null;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("▶ Drop Ball", dropBall, { primary: true }),
      ctx.btn("↺ Reset", () => {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        running = false;
        simTime = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 1.5 (3-6): Floating vs Sinking
  function mountFloatingSinking(ctx) {
    const svg = ctx.svg("Water tank comparing floating and sinking objects with buoyancy arrows", "0 0 640 400");
    ctx.stage.append(svg);

    const items = {
      wood: { label: "Wood Block", icon: "🪵", rho: 0.65, color: "#b45309" },
      ice: { label: "Ice Cube", icon: "🧊", rho: 0.92, color: "#0284c7" },
      apple: { label: "Red Apple", icon: "🍎", rho: 0.80, color: "#be123c" },
      anchor: { label: "Iron Anchor", icon: "⚓", rho: 3.20, color: "#475569" },
    };

    let itemKey = "wood";
    let salty = false;
    let manualY = 128;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function waterDensity() {
      return salty ? 1.15 : 1.0;
    }

    function targetCenterY() {
      const rhoObj = items[itemKey].rho;
      const rhoW = waterDensity();
      if (rhoObj > rhoW) return 296; // sinks to tank floor
      const subFrac = clamp(rhoObj / rhoW, 0.1, 1.0);
      // waterline at y=176; block height=56 -> top at 176 - (1 - subFrac)*56
      return 176 - (1 - subFrac) * 56 + 28;
    }

    const blockHandle = ctx.handle(handleLayer, 320 + 34 + 22, manualY, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "↕",
      pulse: true,
      attrs: { "aria-label": "Drag object up or down in the water tank" },
      onDrag: {
        onMove: (_, py) => {
          manualY = clamp(Math.round(py), 88, 296);
          ctx.sfx.tone(240 + (320 - manualY) * 0.8, 0.04);
          render();
        },
        onEnd: () => {
          if (items[itemKey].rho <= waterDensity()) ctx.sfx.chime();
          else ctx.sfx.boing();
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const it = items[itemKey];
      const rhoW = waterDensity();
      const floats = it.rho <= rhoW;

      // Water rise depends on how deep the block sits below y=176
      const subPixels = clamp(manualY + 28 - 176, 0, 56);
      const subPct = Math.round((subPixels / 56) * 100);
      const waterRise = (subPixels / 56) * 14;
      const waterTop = 176 - waterRise;

      // Tank walls [140..500] x [120..332]
      ctx.shape(layer, "rect", { x: 140, y: waterTop, width: 360, height: 332 - waterTop, rx: 6, fill: salty ? "rgba(45, 212, 191, 0.28)" : "rgba(56, 189, 248, 0.26)" });
      ctx.shape(layer, "polyline", {
        points: "140,120 140,332 500,332 500,120",
        fill: "none",
        stroke: "var(--phys-svg-ink)",
        "stroke-width": 4,
      });

      // Object box
      const bx = 320;
      const by = manualY;
      const blockW = 68;
      ctx.shape(layer, "rect", { x: bx - blockW / 2, y: by - 28, width: blockW, height: 56, rx: 10, fill: it.color, stroke: "var(--phys-svg-ink)", "stroke-width": 2.2 });
      ctx.shape(layer, "text", { x: bx, y: by + 8, "text-anchor": "middle", "font-size": 24 }, it.icon);

      // Weight down arrow on left, handle on side rim, Buoyancy up arrow to the right of handle
      const wtLen = clamp(it.rho * 24, 20, 74);
      const buoyLen = clamp((subPixels / 56) * rhoW * 32, 0, 68);
      drawArrow(ctx, layer, bx - 54, by, bx - 54, by + wtLen, "var(--phys-svg-coral)", { width: 4 });
      callout(ctx, layer, bx - 64, clamp(by + wtLen * 0.5, 40, 356), "Weight", {
        anchor: "end",
        color: "var(--phys-svg-coral)",
        fontSize: 12,
        opacity: 1,
      });

      const handleX = bx + blockW / 2 + 22;
      if (buoyLen > 4) {
        const buoyX = handleX + 34;
        drawArrow(ctx, layer, buoyX, by, buoyX, by - buoyLen, "var(--phys-svg-green)", { width: 4 });
        callout(ctx, layer, buoyX + 10, clamp(by - buoyLen * 0.5, 40, 356), "Float Up", {
          anchor: "start",
          color: "var(--phys-svg-green)",
          fontSize: 12,
          opacity: 1,
        });
      }

      moveHandle(blockHandle, handleX, by);

      const eqY = targetCenterY();
      const atEq = Math.abs(manualY - eqY) <= 4;
      const netPush = (subPixels / 56) * rhoW - it.rho;
      ctx.status(
        atEq
          ? (floats
            ? `🎈 ${it.label} floats! Drag ↕ up or down to test water displacement!`
            : `⚓ ${it.label} sinks! Drag ↕ up or switch to Saltwater!`)
          : netPush > 0.05
          ? `Held underwater (${subPct}% submerged): Buoyancy pushes UP!`
          : `Held above tank (${subPct}% submerged): Weight pulls DOWN!`,
        floats ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Object", `${it.icon} ${it.label} (ρ=${fmt(it.rho, 2)})`],
        ["Water", salty ? "Saltwater (ρ=1.15)" : "Freshwater (ρ=1.00)"],
        ["Submerged", `${subPct}% (+${fmt(waterRise, 1)} mm rise)`, "var(--phys-svg-blue)"],
        ["Outcome", floats ? "Floats!" : "Sinks!", floats ? "var(--phys-svg-green)" : "var(--phys-svg-coral)"],
      ]);
    }

    manualY = targetCenterY();
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "wood", label: "🪵 Wood" },
          { value: "ice", label: "🧊 Ice" },
          { value: "apple", label: "🍎 Apple" },
          { value: "anchor", label: "⚓ Anchor" },
        ],
        itemKey,
        (v) => {
          itemKey = v;
          manualY = targetCenterY();
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🌊 Fresh ↔ Saltwater", () => {
        salty = !salty;
        manualY = targetCenterY();
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
      ctx.btn("🎯 Release in Tank", () => {
        manualY = targetCenterY();
        ctx.sfx.chime();
        render();
      }, { className: "phys-btn-mint" }),
    ]);

    render();
  }

  // 1.6 (3-6): Shadow Light Rays
  function mountShadowRays(ctx) {
    const svg = ctx.svg("Flashlight shining straight rays past a toy tree onto a wall shadow", "0 0 640 400");
    ctx.stage.append(svg);

    let lampX = 120;
    let lampY = 200;
    let wideLamp = false;

    const wallX = 540;
    const objX = 330;
    const objTop = 165;
    const objBot = 245;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const lampHandle = ctx.handle(handleLayer, lampX, lampY, {
      color: "#eab308",
      r: 14,
      hitR: 26,
      label: "🔦",
      pulse: true,
      attrs: { "aria-label": "Drag flashlight closer or farther and up or down" },
      onDrag: {
        onMove: (px, py) => {
          lampX = clamp(Math.round(px), 68, 280);
          lampY = clamp(Math.round(py), 95, 305);
          ctx.sfx.tone(240 + (280 - lampX) * 0.8, 0.04);
          render();
        },
      },
    });

    function rayToWall(sx, sy, tx, ty) {
      const slope = safeDiv(ty - sy, tx - sx, 0);
      return clamp(sy + slope * (wallX - sx), 26, 374);
    }

    function render() {
      layer.replaceChildren();

      // Wall
      ctx.shape(layer, "rect", { x: wallX, y: 36, width: 22, height: 328, rx: 6, fill: "var(--phys-svg-panel-alt)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 2 });

      // Light cone rays from point (or top/bottom of wide bulb)
      const bulbR = wideLamp ? 18 : 0;
      const wTopInner = rayToWall(lampX, lampY + bulbR, objX, objTop);
      const wBotInner = rayToWall(lampX, lampY - bulbR, objX, objBot);
      const wTopOuter = rayToWall(lampX, lampY - bulbR, objX, objTop);
      const wBotOuter = rayToWall(lampX, lampY + bulbR, objX, objBot);

      const umbraTop = Math.max(wTopOuter, wTopInner);
      const umbraBot = Math.min(wBotOuter, wBotInner);
      const penTop = Math.min(wTopOuter, wTopInner);
      const penBot = Math.max(wBotOuter, wBotInner);

      // Golden beam cone
      ctx.shape(layer, "polygon", {
        points: `${lampX},${lampY - 12} ${wallX},${penTop} ${wallX},${penBot} ${lampX},${lampY + 12}`,
        fill: "rgba(250, 204, 21, 0.22)",
      });

      // Top & bottom straight rays
      ctx.shape(layer, "line", { x1: lampX, y1: lampY - bulbR, x2: wallX, y2: wTopOuter, stroke: "#eab308", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "line", { x1: lampX, y1: lampY + bulbR, x2: wallX, y2: wBotOuter, stroke: "#eab308", "stroke-width": 2.4, "stroke-dasharray": "6 4" });

      // Penumbra + Dark Umbra shadow on wall
      if (wideLamp) {
        ctx.shape(layer, "rect", { x: wallX + 2, y: penTop, width: 18, height: Math.max(4, penBot - penTop), rx: 4, fill: "#64748b", opacity: 0.55 });
      }
      if (umbraBot > umbraTop) {
        ctx.shape(layer, "rect", { x: wallX + 2, y: umbraTop, width: 18, height: umbraBot - umbraTop, rx: 4, fill: "#0f172a" });
      }

      // Toy tree blocker
      ctx.shape(layer, "rect", { x: objX - 18, y: objTop, width: 36, height: objBot - objTop, rx: 8, fill: "var(--phys-svg-green)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: objX, y: (objTop + objBot) * 0.5 + 7, "text-anchor": "middle", "font-size": 20 }, "🌲");

      moveHandle(lampHandle, lampX, lampY);

      const shadowH = Math.round(penBot - penTop);
      ctx.status("Light travels in straight lines! Move the flashlight closer to grow a giant shadow!");
      addReadout(ctx, [
        ["Lamp Distance", `${Math.round((objX - lampX) / 10)} cm`],
        ["Shadow Height", `${shadowH} px`, "var(--phys-svg-amber)"],
        ["Lamp Type", wideLamp ? "Wide Bulb (Fuzzy Edge)" : "Tiny Point (Crisp Edge)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "point", label: "Crisp Point" },
          { value: "wide", label: "Wide Fuzzy Bulb" },
        ],
        wideLamp ? "wide" : "point",
        (v) => {
          wideLamp = v === "wide";
          ctx.sfx.pop();
          render();
        },
      ),
      ctx.btn("↺ Reset", () => {
        lampX = 120;
        lampY = 200;
        wideLamp = false;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 1.7 (3-6): Rainbow Prism Bend
  function mountRainbowPrism(ctx) {
    const svg = ctx.svg("White light beam hitting a glass triangle prism and splitting into a rainbow", "0 0 640 400");
    ctx.stage.append(svg);

    let beamY = 240;
    let material = "glass"; // glass | diamond

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const beamHandle = ctx.handle(handleLayer, 84, beamY, {
      color: "#eab308",
      r: 13,
      hitR: 26,
      label: "☀️",
      pulse: true,
      attrs: { "aria-label": "Drag sunlight source up or down" },
      onDrag: {
        onMove: (_, py) => {
          beamY = clamp(Math.round(py), 115, 295);
          ctx.sfx.tone(300 + (300 - beamY) * 1.1, 0.04);
          render();
        },
      },
    });

    const spectrum = [
      { name: "Red", color: "#dc2626", bend: 0.20 },
      { name: "Orange", color: "#ea580c", bend: 0.25 },
      { name: "Yellow", color: "#eab308", bend: 0.30 },
      { name: "Green", color: "#16a34a", bend: 0.36 },
      { name: "Blue", color: "#2563eb", bend: 0.43 },
      { name: "Violet", color: "#7c3aed", bend: 0.50 },
    ];

    function render() {
      layer.replaceChildren();
      const dispScale = material === "diamond" ? 1.55 : 1.0;

      // Dark backdrop strip on right so rainbow pops in both themes
      ctx.shape(layer, "rect", { x: 430, y: 44, width: 170, height: 312, rx: 16, fill: "#0f172a" });

      // Prism triangle centered around (310, 220)
      ctx.shape(layer, "polygon", {
        points: "310,92 210,308 410,308",
        fill: material === "diamond" ? "rgba(186, 230, 253, 0.35)" : "rgba(147, 197, 253, 0.28)",
        stroke: "var(--phys-svg-blue)",
        "stroke-width": 3,
      });

      // Entry point along left edge of triangle
      const hitY = clamp(beamY - 24, 156, 286);
      const tLeft = (hitY - 92) / (308 - 92);
      const hitX = 310 - tLeft * 100;
      const exitX = 310 + tLeft * 100;

      // White incoming ray
      ctx.shape(layer, "line", { x1: 84, y1: beamY, x2: hitX, y2: hitY, stroke: "#f8fafc", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: 84, y1: beamY, x2: hitX, y2: hitY, stroke: "#eab308", "stroke-width": 2, "stroke-dasharray": "6 4" });

      spectrum.forEach((band, idx) => {
        const insideY = clamp(hitY + band.bend * dispScale * 34, 145, 298);
        const outY = clamp(insideY + band.bend * dispScale * 210 - 22, 62 + idx * 14, 340);
        ctx.shape(layer, "line", { x1: hitX, y1: hitY, x2: exitX, y2: insideY, stroke: band.color, "stroke-width": 2.4, opacity: 0.85 });
        ctx.shape(layer, "line", { x1: exitX, y1: insideY, x2: 584, y2: outY, stroke: band.color, "stroke-width": 5, "stroke-linecap": "round" });
      });

      ctx.shape(layer, "text", { x: 515, y: 342, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#f8fafc" }, "Violet bends most!");
      moveHandle(beamHandle, 84, beamY);

      ctx.status("White sunlight hides every rainbow color! Glass bends blue & violet more than red!");
      addReadout(ctx, [
        ["Prism Material", material === "diamond" ? "Diamond (High n)" : "Crown Glass"],
        ["Red Bend", `${fmt(12 * dispScale, 1)}°`, "var(--phys-svg-coral)"],
        ["Violet Bend", `${fmt(29 * dispScale, 1)}°`, "var(--phys-svg-violet)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "glass", label: "Glass Prism" },
          { value: "diamond", label: "💎 Diamond Prism" },
        ],
        material,
        (v) => {
          material = v;
          ctx.sfx.chime();
          render();
        },
      ),
    ]);

    render();
  }

  // 1.8 (3-6): Pendulum Swing
  function mountPendulumSwing(ctx) {
    const svg = ctx.svg("Swinging pendulum comparing short fast and long slow strings", "0 0 640 400");
    ctx.stage.append(svg);

    let lenM = 1.6; // 0.6 .. 2.8 m
    let ampDeg = 32;
    let time = 0;
    let running = true;
    let rafId = null;
    let lastTs = 0;

    const pivotX = 250;
    const pivotY = 58;
    const pxPerM = 95;
    const g = 9.8;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    function bobCoords(L, angRad) {
      const r = L * pxPerM;
      return [pivotX + r * Math.sin(angRad), pivotY + r * Math.cos(angRad)];
    }

    const bobHandle = ctx.handle(handleLayer, pivotX, pivotY + lenM * pxPerM, {
      color: "#6d28d9",
      r: 14,
      hitR: 26,
      label: "⏱",
      pulse: true,
      attrs: { "aria-label": "Drag pendulum bob to change string length and angle" },
      onDrag: {
        onMove: (px, py) => {
          const dx = px - pivotX;
          const dy = Math.max(40, py - pivotY);
          lenM = clamp(Math.round((Math.hypot(dx, dy) / pxPerM) * 10) / 10, 0.6, 2.8);
          ampDeg = clamp(Math.round((Math.atan2(Math.abs(dx), dy) * 180) / Math.PI), 10, 48);
          time = 0;
          ctx.sfx.tone(200 + (3 - lenM) * 90, 0.04);
          render();
        },
      },
    });

    function tick(now) {
      if (!lastTs) lastTs = now;
      const dt = Math.min((now - lastTs) / 1000, 0.05);
      lastTs = now;
      if (running) time += dt;
      render();
      rafId = requestAnimationFrame(tick);
    }

    function render() {
      layer.replaceChildren();
      const omega = Math.sqrt(g / lenM);
      const ang = ((ampDeg * Math.PI) / 180) * Math.cos(omega * time);
      const [bx, by] = bobCoords(lenM, ang);

      // Reference 1.0m clock pendulum on right
      const refX = 480;
      const refOmega = Math.sqrt(g / 1.0);
      const refAng = 0.4 * Math.cos(refOmega * time);
      const rx = refX + 95 * Math.sin(refAng);
      const ry = pivotY + 95 * Math.cos(refAng);

      // Support beam
      ctx.shape(layer, "line", { x1: 110, y1: pivotY, x2: 550, y2: pivotY, stroke: "var(--phys-svg-ink)", "stroke-width": 6, "stroke-linecap": "round" });

      // Main pendulum
      ctx.shape(layer, "line", { x1: pivotX, y1: pivotY, x2: bx, y2: by, stroke: "var(--phys-svg-violet)", "stroke-width": 4 });
      ctx.shape(layer, "circle", { cx: bx, cy: by, r: 18, fill: "var(--phys-svg-violet)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });

      // Reference 1m pendulum
      ctx.shape(layer, "line", { x1: refX, y1: pivotY, x2: rx, y2: ry, stroke: "var(--phys-svg-blue)", "stroke-width": 3, "stroke-dasharray": "5 3" });
      ctx.shape(layer, "circle", { cx: rx, cy: ry, r: 14, fill: "var(--phys-svg-blue)" });
      ctx.shape(layer, "text", { x: refX, y: 210, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-blue)" }, "Clock 1.0 m");

      moveHandle(bobHandle, bx, by);

      const period = 2 * Math.PI * Math.sqrt(lenM / g);
      ctx.status(`Length L = ${fmt(lenM, 1)} m → Swing time T = ${fmt(period, 2)} s! Shorter strings tick faster!`);
      addReadout(ctx, [
        ["String Length L", `${fmt(lenM, 1)} m`, "var(--phys-svg-violet)"],
        ["Swing Period T", `${fmt(period, 2)} s`, "var(--phys-svg-green)"],
        ["1.0 m Clock", "2.01 s", "var(--phys-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Pause / Go", () => {
        running = !running;
        ctx.sfx.pop();
      }, { primary: true }),
      ctx.btn("Short Fast (0.7m)", () => {
        lenM = 0.7;
        time = 0;
        ctx.sfx.chime();
        render();
      }, { className: "phys-btn-sky" }),
      ctx.btn("Long Slow (2.6m)", () => {
        lenM = 2.6;
        time = 0;
        ctx.sfx.pop();
        render();
      }, { className: "phys-btn-violet" }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  const unit1Chapters = [
    {
      id: "sled-ramp-friction",
      tier: "3-6",
      icon: "🛷",
      title: "Sled Ramp & Friction",
      prompt: "Drag the orange ↕ ramp handle to tilt it, pick Ice/Wood/Grass, and tap ▶ Slide!",
      speech: {
        en: "Drag the ramp end up or down, pick ice, wood, or grass, and race the two sleds!",
        fr: "Fais glisser la pente, choisis la glace, le bois ou l’herbe, et lance les deux traîneaux !",
        zh: "上下拖动斜坡末端，选择冰面、木板或草地，让两辆雪橇一起滑下！",
        yue: "上下拖動斜坡尾端，揀冰面、木板定草地，同兩隻雪橇一齊比賽！",
      },
      biggerIdea: {
        summary: "Gravity pulls both sleds down the slope while friction pushes backward. Because both gravity and friction scale with mass, heavy and light sleds tie when they share the same surface!",
        formula: "a = g (sin θ − μ cos θ)",
        note: "Try Grass (μ=0.48) at a gentle angle: static friction holds both sleds completely still.",
      },
      mount: (ctx) => mountSledRamp(wrapCtx(ctx)),
    },
    {
      id: "balance-seesaw",
      tier: "3-6",
      icon: "⚖️",
      title: "Balance Seesaw & Torques",
      prompt: "Tap numbered peg spots on the seesaw to balance left and right turning forces!",
      speech: {
        en: "Tap pegs on the seesaw to add blocks and balance distance times weight on both sides!",
        fr: "Touche les crans de la balançoire pour équilibrer distance multipliée par poids des deux côtés !",
        zh: "点击跷跷板上的刻度放置砝码，让左右两边的距离乘以重量相等！",
        yue: "撳一下搖搖板上面嘅刻度放砝碼，令左右兩邊距離乘以重量相等！",
      },
      biggerIdea: {
        summary: "A light block far from the center can balance a heavy block close to the center! Turning power (torque) equals weight times distance from the pivot.",
        formula: "Torque τ = r × F · Balanced when ∑ τ_left = ∑ τ_right",
        note: "Archimedes famously showed how a small force on a long lever arm lifts huge weights.",
      },
      mount: (ctx) => mountBalanceSeesaw(wrapCtx(ctx)),
    },
    {
      id: "magnet-push-pull",
      tier: "3-6",
      icon: "🧲",
      title: "Magnet Push & Pull",
      prompt: "Drag the magnet closer or flip its poles to feel invisible pushes and pulls!",
      speech: {
        en: "Slide the two magnets close together and flip the poles to see when they pull or push!",
        fr: "Rapproche les deux aimants et inverse les pôles pour voir quand ils s’attirent ou se repoussent !",
        zh: "把两块磁铁拖近并翻转磁极，看看什么时候相吸、什么时候相斥！",
        yue: "將兩塊磁石拖近再反轉磁極，睇下幾時相吸、幾時相斥！",
      },
      biggerIdea: {
        summary: "Every magnet has a North and South pole. Opposite poles (N and S) pull together, while matching poles (S and S) push apart without ever touching!",
        formula: "F_dipole ~ 1 / r⁴ · Opposite poles attract, like poles repel",
        note: "Magnetic field loops flow from North poles out into space and return into South poles.",
      },
      mount: (ctx) => mountMagnetPushPull(wrapCtx(ctx)),
    },
    {
      id: "bouncy-ball-energy",
      tier: "3-6",
      icon: "🏀",
      title: "Bouncy Ball Energy",
      prompt: "Lift the basketball high, pick Rubber, Wood, or Clay, and drop it to count rebounds!",
      speech: {
        en: "Drag the bouncy ball up high, choose rubber, wood, or clay, and see how high it bounces!",
        fr: "Monte le ballon, choisis caoutchouc, bois ou argile, et regarde jusqu’où il rebondit !",
        zh: "把弹力球拖到高处，选橡胶、木板或橡皮泥，看看它能弹回多高！",
        yue: "將彈力波拖上高處，揀橡膠、木板定泥膠，睇下佢彈得幾高！",
      },
      biggerIdea: {
        summary: "When a ball hits the floor, part of its bounce energy stays as motion and part turns into tiny warm vibrations and sound. Bouncy rubber keeps much more height than soft clay!",
        formula: "h_{n+1} = e² h_n (e = coefficient of restitution)",
        note: "Even the bounciest ball never rebounds higher than where you dropped it without an extra push.",
      },
      mount: (ctx) => mountBouncyBall(wrapCtx(ctx)),
    },
    {
      id: "floating-vs-sinking",
      tier: "3-6",
      icon: "⚓",
      title: "Floating vs Sinking",
      prompt: "Dip Wood, Ice, Apple, or Iron Anchor into the tank and watch water push upward!",
      speech: {
        en: "Dunk wood, ice, an apple, or an anchor in the water tank and watch what floats or sinks!",
        fr: "Plonge le bois, la glace, la pomme ou l’ancre dans l’eau pour voir ce qui flotte ou coule !",
        zh: "把木块、冰块、苹果或铁锚放进水箱，看看谁会浮起来、谁会沉下去！",
        yue: "將木塊、冰塊、蘋果或者鐵錨放入水箱，睇下邊樣浮邊樣沉！",
      },
      biggerIdea: {
        summary: "Water pushes upward on anything that pushes water aside! Light wood weighs less than the water it moves so it floats, while dense iron weighs more so it sinks.",
        formula: "F_buoyant = ρ_water · V_submerged · g",
        note: "Adding salt makes water heavier per cup, helping objects float even higher!",
      },
      mount: (ctx) => mountFloatingSinking(wrapCtx(ctx)),
    },
    {
      id: "shadow-light-rays",
      tier: "3-6",
      icon: "🔦",
      title: "Shadow Light Rays",
      prompt: "Drag the flashlight toward the tree to grow a giant shadow on the wall!",
      speech: {
        en: "Move the flashlight closer and farther from the tree to shrink or stretch its shadow!",
        fr: "Rapproche et éloigne la lampe de poche de l’arbre pour agrandir ou rétrécir son ombre !",
        zh: "把小手电筒移近或移远小树，看看墙上的影子怎样变大变小！",
        yue: "將手電筒移近或者拉遠棵樹，睇下牆上面個影子點樣變大變細！",
      },
      biggerIdea: {
        summary: "Light rays zoom in straight arrows! Blocking rays close to the lamp blocks a wide slice of the beam, casting a huge shadow behind the tree.",
        formula: "Shadow height / Object height = (d_lamp→wall) / (d_lamp→object)",
        note: "A wide lamp creates a dark center (umbra) wrapped in a soft half-shadow (penumbra).",
      },
      mount: (ctx) => mountShadowRays(wrapCtx(ctx)),
    },
    {
      id: "rainbow-prism-bend",
      tier: "3-6",
      icon: "🌈",
      title: "Rainbow Prism Bend",
      prompt: "Slide the sunbeam onto the crystal prism to split white light into a rainbow!",
      speech: {
        en: "Move the sunbeam across the glass prism and watch white light open into rainbow colors!",
        fr: "Déplace le rayon de soleil sur le prisme pour séparer la lumière blanche en arc-en-ciel !",
        zh: "移动太阳光束穿过三角棱镜，看白光散开成红橙黄绿蓝紫彩虹！",
        yue: "移動太陽光束穿過三稜鏡，睇白光分開做彩虹七隻顏色！",
      },
      biggerIdea: {
        summary: "White sunlight is a mix of every rainbow color riding together! Glass slows violet waves slightly more than red waves, bending violet deeper so the colors fan apart.",
        formula: "n_violet > n_red ⇒ θ_dev(violet) > θ_dev(red)",
        note: "Raindrops in the sky act like millions of tiny floating prisms!",
      },
      mount: (ctx) => mountRainbowPrism(wrapCtx(ctx)),
    },
    {
      id: "pendulum-swing",
      tier: "3-6",
      icon: "🕰️",
      title: "Pendulum Swing Rhythm",
      prompt: "Drag the purple pendulum bob shorter or longer and race it against the 1 m clock!",
      speech: {
        en: "Drag the pendulum weight higher or shorter and watch how string length sets the swing beat!",
        fr: "Raccourcis ou allonge le pendule pour voir comment la longueur règle le rythme !",
        zh: "把摆锤拉短或拉长，看看摆线长度怎样决定摆动的快慢节奏！",
        yue: "將鐘擺拉短或者拉長，睇下繩長點樣決定擺動快慢！",
      },
      biggerIdea: {
        summary: "A short swing rushes back and forth quickly, while a long swing glides slowly like a grandfather clock! Weight hardly matters — string length sets the rhythm.",
        formula: "T = 2π √(L / g)",
        note: "Galileo noticed swinging church chandeliers kept the same beat even as swings grew smaller.",
      },
      mount: (ctx) => mountPendulumSwing(wrapCtx(ctx)),
    },
  ];

  window.BabyPhysUnit1Chapters = unit1Chapters;

  const units = [
    {
      id: "u1-motion-play",
      level: "3-6",
      course: "Wonder & Motion",
      title: "Unit 1 · Ramps, Magnets & Rainbows",
      shortTitle: "Unit 1 · Play",
      icon: "🛷",
      script: "units/u1-motion-play.js",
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
      id: "u2-forces-waves-heat",
      level: "7-12",
      course: "Forces, Waves & Energy",
      title: "Unit 2 · Carts, Springs, Heat & Lenses",
      shortTitle: "Unit 2 · Forces",
      icon: "💥",
      script: "units/u2-forces-waves-heat.js",
      chapters: [
        { id: "newton-fma-cart", tier: "7-12", title: "Newton's F = ma Cart", icon: "🛒", prompt: "Pull the rocket cart force handle and stack crates to test a = F / m!", formula: "F = m · a" },
        { id: "friction-vs-ice", tier: "7-12", title: "Friction vs Ice Braking", icon: "🧊", prompt: "Launch the crate across Ice, Asphalt, or Sandpaper to see friction stop motion into heat!", formula: "f_k = μ_k N,  ΔKE = −f_k d" },
        { id: "collisions-lab", tier: "7-12", title: "Elastic & Inelastic Collisions", icon: "💥", prompt: "Toggle Elastic bounce vs Sticky crash and verify momentum p stays conserved!", formula: "p_before = p_after · Elastic: KE_before = KE_after" },
        { id: "pulley-advantage", tier: "7-12", title: "Pulley Mechanical Advantage", icon: "🏗️", prompt: "Add pulley ropes and pull down to lift heavy treasure with a fraction of the force!", formula: "F_pull = W / N_ropes,  d_pull = N_ropes · h" },
        { id: "hooke-spring-stretch", tier: "7-12", title: "Hooke's Spring Stretch", icon: "🌀", prompt: "Drag the hanging mass down to stretch the spring and watch restoring force F = −kx!", formula: "F = −k x,  U_s = ½ k x²" },
        { id: "wave-crests-interference", tier: "7-12", title: "Wave Crests & Superposition", icon: "🌊", prompt: "Drag wave B sideways to line up crests (double tall!) or cancel crests with troughs!", formula: "y(x) = y₁(x) + y₂(x)" },
        { id: "thermal-conduction-particles", tier: "7-12", title: "Thermal Conduction Particles", icon: "🔥", prompt: "Heat the left rod end and watch vibrating atoms pass kinetic jiggles across Metal vs Wood!", formula: "q = −k dT/dx" },
        { id: "simple-electric-field", tier: "7-12", title: "Simple Electric Field Lines", icon: "⚡", prompt: "Drag the compass sensor around + and − charges to trace field strength and direction!", formula: "E = k q / r²" },
        { id: "thin-lens-optics", tier: "7-12", title: "Thin Lens & Focal Points", icon: "🔍", prompt: "Drag the candle across focal point F to flip between real upside-down and virtual magnified images!", formula: "1/f = 1/u + 1/v · M = −v/u" },
      ],
    },
    {
      id: "u3-classical-em-optics",
      level: "hs",
      course: "Classical Mechanics, Waves & E&M",
      title: "Unit 3 · Projectiles, Orbits, Snell & Lorentz",
      shortTitle: "Unit 3 · HS Physics",
      icon: "🚀",
      script: "units/u3-classical-em-optics.js",
      chapters: [
        { id: "projectile-drag-vacuum", tier: "hs", title: "Projectile Drag vs Vacuum", icon: "🎯", prompt: "Aim the cannon velocity handle and compare vacuum parabolas with air-drag arcs!", formula: "F_drag = −½ ρ C_d A v² v̂" },
        { id: "kepler-ellipses-areas", tier: "hs", title: "Kepler Ellipses & Equal Areas", icon: "🪐", prompt: "Drag planet eccentricity e and sweep equal time wedges—fast near perihelion!", formula: "dA/dt = L / (2m) = const,  T² ∝ a³" },
        { id: "angular-momentum-skater", tier: "hs", title: "Angular Momentum & Skater", icon: "⛸️", prompt: "Pull the skater's weights inward to shrink inertia I and watch spin speed ω soar!", formula: "L = I ω = const,  KE_rot = ½ I ω²" },
        { id: "energy-skate-track", tier: "hs", title: "Conservation of Energy + Heat", icon: "🛹", prompt: "Drag the skater up the U-track and tap ▶ Ride to watch PE ↔ KE ↔ Thermal bars!", formula: "E_total = mgh + ½mv² + E_thermal = const" },
        { id: "standing-string-harmonics", tier: "hs", title: "Standing String Harmonics", icon: "🎸", prompt: "Pluck the string and pinch harmonic nodes n = 1..5 to hear pure overtone frequencies!", formula: "f_n = n (v / 2L),  λ_n = 2L / n" },
        { id: "doppler-shift-wavefronts", tier: "hs", title: "Doppler Shift Wavefronts", icon: "🚑", prompt: "Drag siren speed v/v_sound toward Mach 1 to bunch wavefronts ahead and stretch behind!", formula: "f_obs = f_s v / (v ∓ v_s)" },
        { id: "snell-refraction-tir", tier: "hs", title: "Snell's Law & Total Reflection", icon: "💎", prompt: "Drag the laser angle past the critical angle θ_c to trap light completely inside glass!", formula: "n₁ sin θ₁ = n₂ sin θ₂,  sin θ_c = n₂ / n₁" },
        { id: "em-dipole-field", tier: "hs", title: "Gauss Flux & Coulomb Dipole", icon: "⚡", prompt: "Drag the test charge and resize the Gauss loop to measure enclosed charge flux!", formula: "∮ E·dA = Q_enc / ε₀,  F = q E" },
        { id: "lorentz-force-cyclotron", tier: "hs", title: "Lorentz Force q(v × B)", icon: "🧲", prompt: "Drag injection speed v and magnetic field B to bend particle spirals into tight cyclotron rings!", formula: "F = q(v × B),  r_c = mv / (|q|B)" },
      ],
    },
    {
      id: "u4-analytical-thermo-fluids",
      level: "ug",
      course: "Analytical Mechanics, Maxwell & Thermo",
      title: "Unit 4 · Lagrangians, Maxwell, Carnot & Fluids",
      shortTitle: "Unit 4 · UG Core",
      icon: "🎯",
      script: "units/u4-analytical-thermo-fluids.js",
      chapters: [
        { id: "lagrangian-action", tier: "ug", title: "Lagrangian L = T − V & Action", icon: "🎯", prompt: "Drag the middle knot δy to bend the trajectory—prove the true parabola minimizes Action S!", formula: "S = ∫(T − V) dt,  δS = 0" },
        { id: "coupled-oscillators-modes", tier: "ug", title: "Coupled Oscillators & Normal Modes", icon: "🔗", prompt: "Drag two carts and watch energy beat back and forth, or excite pure symmetric/antisymmetric modes!", formula: "ω₁ = √(k/m),  ω₂ = √((k + 2k_c)/m)" },
        { id: "rigid-body-inertia-top", tier: "ug", title: "Inertia Tensor & Euler Top", icon: "🪀", prompt: "Tilt the spinning top's axis and adjust spin ω to balance gravity torque against precession!", formula: "Ω_p = τ / L = mgr / (I₃ ω₃)" },
        { id: "relativity-minkowski", tier: "ug", title: "Spacetime Minkowski & Twin Paradox", icon: "🚀", prompt: "Slide rocket speed v/c toward 0.9c—watch Minkowski axes scissor and the moving clock slow!", formula: "γ = 1/√(1 − v²/c²),  Δτ = Δt / γ" },
        { id: "maxwell-faraday-poynting", tier: "ug", title: "Faraday Induction & Poynting Flux", icon: "⚡", prompt: "Drag the magnet through the coil fast or slow to spike EMF = −dΦ_B/dt and light the bulb!", formula: "ℰ = −dΦ_B/dt,  S = (E × B)/μ₀" },
        { id: "ideal-gas-carnot", tier: "ug", title: "Carnot Cycle & Entropy dS", icon: "🔥", prompt: "Drag the piston to squeeze molecules and watch P, V, T dance on the Carnot P–V diagram!", formula: "PV = nRT,  η_Carnot = 1 − T_c / T_h,  dS = δQ/T" },
        { id: "standing-double-slit", tier: "ug", title: "Thin-Film & Double-Slit Diffraction", icon: "🌊", prompt: "Drag slit spacing d or film thickness to shift constructive bright fringes and rainbow interference!", formula: "d sin θ = mλ,  2nt = (m + ½)λ" },
        { id: "navier-stokes-bernoulli", tier: "ug", title: "Bernoulli Venturi & Poiseuille Flow", icon: "💧", prompt: "Squeeze the pipe throat to accelerate fluid velocity and watch static pressure drop!", formula: "P + ½ρv² = const,  Q = πr⁴ΔP / (8ηL)" },
        { id: "blackbody-planck-ultraviolet", tier: "ug", title: "Blackbody Planck vs UV Catastrophe", icon: "☀️", prompt: "Drag cavity temperature T from 2500 K to 8000 K—watch Wien's peak climb while Rayleigh-Jeans blows up!", formula: "B_λ(T) = (2hc²/λ⁵) / (e^{hc/(λkT)} − 1)" },
      ],
    },
    {
      id: "u5-grad-statmech-chaos",
      level: "ms",
      course: "Hamiltonian, Stat Mech & Relativity",
      title: "Unit 5 · Phase Space, Ising, Chaos & GR",
      shortTitle: "Unit 5 · MS Core",
      icon: "🌀",
      script: "units/u5-grad-statmech-chaos.js",
      chapters: [
        { id: "hamiltonian-liouville-phase", tier: "ms", title: "Hamiltonian Phase & Liouville", icon: "🔄", prompt: "Drag a phase-space cloud in (q, p) and watch Hamiltonian flow stretch shape while keeping area exact!", formula: "q̇ = ∂H/∂p,  ṗ = −∂H/∂q,  dA/dt = 0" },
        { id: "action-angle-adiabatic", tier: "ms", title: "Action-Angle Adiabatic Invariant", icon: "🎻", prompt: "Slowly shorten the pendulum string while oscillating—watch E/ω = J stay almost constant!", formula: "J = ∮ p dq = E / ω = const" },
        { id: "relativistic-compton-4momentum", tier: "ms", title: "4-Momentum & Compton Scattering", icon: "☄️", prompt: "Drag scattered photon angle θ to measure Compton wavelength shift Δλ = λ_C(1 − cos θ)!", formula: "λ' − λ = (h / m_e c)(1 − cos θ)" },
        { id: "waveguide-plasma-dispersion", tier: "ms", title: "Waveguide Cutoff & Plasma Dispersion", icon: "📡", prompt: "Drag signal frequency ω below cutoff ω_c to see traveling waves turn evanescent!", formula: "ω² = ω_c² + c²k²,  v_g v_p = c²" },
        { id: "ising-partition-phase", tier: "ms", title: "Ising Model & Phase Transition", icon: "🧲", prompt: "Tune temperature T across critical T_c ≈ 2.27 on the live spin canvas to melt magnetic domains!", formula: "Z = Σ e^{−βH},  T_c = 2J / (k_B ln(1+√2))" },
        { id: "bose-fermi-gases", tier: "ms", title: "Bose-Einstein vs Fermi-Dirac Gases", icon: "❄️", prompt: "Cool temperature T toward zero—watch fermions stack a Fermi sea while bosons condense at E=0!", formula: "n(E) = 1 / (e^{(E−μ)/kT} ± 1)" },
        { id: "chaos-double-pendulum", tier: "ms", title: "Double Pendulum Chaos & Lyapunov", icon: "🌀", prompt: "Launch two twin double pendulums differing by 0.1° and watch butterfly divergence explode!", formula: "|δθ(t)| ≈ |δθ(0)| e^{λ t}" },
        { id: "gr-schwarzschild-lensing", tier: "ms", title: "Schwarzschild Precession & Lensing", icon: "🌌", prompt: "Drag photon impact parameter b toward the 1.5 R_s photon sphere to watch spacetime bend light!", formula: "ds² = −(1−R_s/r)c²dt² + (1−R_s/r)⁻¹dr² + r²dΩ²" },
      ],
    },
    {
      id: "u6-field-theory-nonlinear",
      level: "ms",
      course: "Field Theory, Criticality & Nonlinear Waves",
      title: "Unit 6 · Noether, RG, Turbulence & Solitons",
      shortTitle: "Unit 6 · Fields",
      icon: "🦋",
      script: "units/u6-field-theory-nonlinear.js",
      chapters: [
        { id: "noether-symmetry-conservation", tier: "ms", title: "Noether Symmetry → Conservation", icon: "🦋", prompt: "Turn symmetry bumps on the potential—rotation keeps L exact, translation keeps p exact!", formula: "δL = dF/dt ⇒ Q = (∂L/∂q̇)δq − F = const" },
        { id: "greens-function-retarded", tier: "ms", title: "Green's Functions & Retarded Waves", icon: "📡", prompt: "Drag the oscillating charge faster and watch retarded light shells pile up at t_ret = t − r/c!", formula: "□ G(x,t) = δ⁴(x),  t_ret = t − |r − r'|/c" },
        { id: "landau-ginzburg-symmetry", tier: "ms", title: "Landau-Ginzburg Symmetry Breaking", icon: "🎩", prompt: "Cool parameter r < 0 to morph the parabolic bowl into a Mexican hat and pick a vacuum phase!", formula: "V(φ) = r|φ|² + u|φ|⁴" },
        { id: "renormalization-block-spin", tier: "phd", title: "Renormalization Block-Spin RG", icon: "🔍", prompt: "Step coarse-graining b → 2b on the spin lattice to see T_c fixed points emerge under scaling!", formula: "K' = R(K),  ξ → ξ / b" },
        { id: "kolmogorov-turbulence-cascade", tier: "phd", title: "Kolmogorov k⁻⁵/³ Turbulence", icon: "🌪️", prompt: "Dial Reynolds stirring Re to watch big eddies feed smaller eddies along the k⁻⁵/³ power law!", formula: "E(k) = C_K ε^{2/3} k^{−5/3}" },
        { id: "geometric-optics-caustics", tier: "ms", title: "Geometric Optics & Cup Caustics", icon: "✨", prompt: "Drag light beam angle onto the curved reflector cup to sharpen bright envelope cusp caustics!", formula: "|∇S|² = n(x)²,  d(n r̂)/ds = ∇n" },
        { id: "metamaterials-negative-index", tier: "phd", title: "Metamaterials Negative Index n < 0", icon: "🔮", prompt: "Switch medium index n₂ from +1.5 to −1.5 to watch Snell's ray bend backward across the normal!", formula: "n₁ sin θ₁ = n₂ sin θ₂  (n₂ < 0 ⇒ opposite side)" },
        { id: "kdv-soliton-waves", tier: "phd", title: "KdV Solitons & Elastic Collisions", icon: "🌊", prompt: "Watch a tall fast soliton overtake a short slow soliton and emerge completely unscathed!", formula: "u_t + 6 u u_x + u_{xxx} = 0" },
      ],
    },
    {
      id: "u7-phd-frontiers",
      level: "phd",
      course: "Gauge Fields, Gravity & Quantum Matter",
      title: "Unit 7 · Gauge, Curvature, Berry & Chirps",
      shortTitle: "Unit 7 · PhD",
      icon: "🔬",
      script: "units/u7-phd-frontiers.js",
      chapters: [
        { id: "yang-mills-aharonov-bohm", tier: "phd", title: "Yang-Mills & Aharonov-Bohm Phase", icon: "🌀", prompt: "Dial hidden solenoid flux Φ_B inside a field-free shield and shift electron interference fringes!", formula: "Δφ = (q/ℏ) ∮ A·dl = 2π Φ_B / Φ₀" },
        { id: "einstein-geodesic-curvature", tier: "phd", title: "Einstein Geodesic Deviation", icon: "🕳️", prompt: "Drag neighboring test particles near a mass to watch tidal Riemann curvature stretch and squeeze!", formula: "D²ξ^μ/dτ² = R^μ_{νρσ} u^ν u^ρ ξ^σ" },
        { id: "hawking-radiation-horizon", tier: "phd", title: "Hawking Radiation & Horizon T_H", icon: "🌡️", prompt: "Shrink black hole mass M to watch horizon temperature T_H ∝ 1/M soar and evaporation speed up!", formula: "T_H = ℏ c³ / (8π G M k_B),  S_BH = A / (4 l_P²)" },
        { id: "berry-phase-chern", tier: "phd", title: "Topological Berry Phase & Chern", icon: "🍩", prompt: "Drag a closed loop on the Bloch sphere—geometric phase equals half the enclosed solid angle Ω!", formula: "γ_B = −½ Ω,  C = (1/2π) ∬ F d²k ∈ ℤ" },
        { id: "anderson-localization-disorder", tier: "phd", title: "Anderson Localization in Disorder", icon: "🧱", prompt: "Increase lattice disorder W to watch extended Bloch waves freeze into exponential localization!", formula: "ψ(x) ~ e^{−|x − x₀|/ξ}" },
        { id: "kpz-surface-scaling", tier: "phd", title: "KPZ Rough Surface Growth", icon: "📈", prompt: "Watch ballistic particle rain grow rough interfaces with universal roughness w ~ t^{1/3}!", formula: "∂_t h = ν∇²h + (λ/2)(∇h)² + η" },
        { id: "ads-cft-holography", tier: "phd", title: "AdS/CFT Holographic Boundary", icon: "🌐", prompt: "Drag the boundary interval A on the Poincaré disk and watch the Ryu-Takayanagi bulk geodesic!", formula: "S_A = Area(γ_A) / (4 G_N)" },
        { id: "gravitational-wave-chirp", tier: "phd", title: "Gravitational Wave Chirp h(t)", icon: "〰️", prompt: "Dial black hole chirp mass M_c and scrub merger time to inspect strain chirp & ringdown!", formula: "ḟ ∝ M_c^{5/3} f^{11/3},  h ~ (GM_c)^{5/3} f^{2/3} / r" },
      ],
    },
    {
      id: "u8-extra-frontiers",
      level: "phd",
      course: "Extra Material · Case Studies & Challenge Labs",
      title: "Unit 8 · Extra Material: Space, Fusion & Quantum",
      shortTitle: "Unit 8 · Extra",
      icon: "🌟",
      isExtra: true,
      script: "units/u8-extra-frontiers.js",
      chapters: [
        { id: "jwst-l2-halo-orbit", tier: "3-6", isExtra: true, title: "Case Study: JWST at L2 Halo", icon: "🛰️", prompt: "Drag the Webb telescope along the Sun–Earth line to find the sweet balance spot L2!", formula: "GM_s/r² + GM_e/(r−R)² = ω² r" },
        { id: "tokamak-magnetic-bottle", tier: "7-12", isExtra: true, title: "Case Study: Tokamak Plasma Bottle", icon: "🍩", prompt: "Twist toroidal and poloidal magnets to keep sizzling plasma particles off the reactor wall!", formula: "q = (r B_t) / (R B_p)" },
        { id: "ligo-michelson-interferometer", tier: "hs", isExtra: true, title: "Case Study: LIGO Interferometer", icon: "🔦", prompt: "Stretch one 4 km arm by a tiny gravitational wave strain h and watch the dark fringe flash!", formula: "ΔL = h L / 2,  Δφ = 4π ΔL / λ" },
        { id: "challenge-slingshot-gravity-assist", tier: "hs", isExtra: true, title: "Challenge: Gravity-Assist Slingshot", icon: "🏆", prompt: "Aim probe pass-by behind moving Jupiter to steal orbital speed Δv ≥ +4 km/s!", formula: "v_out = v_in + 2 V_planet" },
        { id: "acoustic-levitation-nodes", tier: "ug", isExtra: true, title: "Frontier: Acoustic Levitation Nodes", icon: "🔊", prompt: "Tune transducer spacing H to trap tiny foam beads floating at silent pressure nodes!", formula: "p(z) = p₀ cos(kz),  z_node = (2m+1)λ/4" },
        { id: "solar-sail-radiation-pressure", tier: "ug", isExtra: true, title: "Case Study: Solar Sail Photons", icon: "⛵", prompt: "Tilt the reflective sail angle α to tack outward using pure sunlight momentum!", formula: "F = (2 I A / c) cos²α n̂" },
        { id: "meissner-flux-pinning", tier: "ms", isExtra: true, title: "Frontier: Meissner Flux Pinning", icon: "🧲", prompt: "Cool the superconductor below T_c to expel magnetic field lines and levitate the magnet!", formula: "B(x) = B₀ e^{−x/λ_L},  T < T_c" },
        { id: "fusion-lawson-triple-product", tier: "phd", isExtra: true, title: "Frontier: Fusion Lawson Ignition", icon: "☀️", prompt: "Drag plasma temperature T and confinement nτ_E into the glowing D–T ignition mountain!", formula: "n T τ_E ≥ 3×10²¹ keV·s/m³" },
        { id: "quantum-potential-well", tier: "phd", isExtra: true, title: "Quantum Well & Classical Limit", icon: "📦", prompt: "Tune n = 1..12 and Finite vs Infinite walls to watch tunneling tails & classical correspondence!", formula: "−(ℏ²/2m)ψ'' + Vψ = Eψ · n≫1 ⇒ |ψ|² → 1/L" },
      ],
    },
  ];

  const hadChapterParam = new URLSearchParams(location.search).has("chapter");
  const initialUrl = location.pathname + location.search + location.hash;

  S.create({
    id: "physics",
    title: "Physics · Motion Lab",
    icon: "🛷",
    subtitle: "68 interactive labs from sledding ramps to relativity cones & quantum horizons.",
    help: "Drag glowing handles on the physics stage, tap mode chips to test ideas, or open the bigger idea whenever you feel curious.",
    units,
    initialChapters: unit1Chapters,
  });

  if (!hadChapterParam) {
    try {
      history.replaceState(history.state, "", initialUrl);
    } catch {}
  }
})();
