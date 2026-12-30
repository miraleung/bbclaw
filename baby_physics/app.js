/* Physics · Motion Lab — 12 interactive chapters from Ages 3–6 to PhD. */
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
      t.setAttribute("y", Number(y) + 5);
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
    const row = ctx.E("div", { class: "phys-ctrl-row" }, nodes);
    ctx.controls.append(row);
    return row;
  }

  function pathFromPoints(pts) {
    if (!pts.length) return "";
    return pts
      .map((p, i) => (i === 0 ? "M " : "L ") + p[0].toFixed(1) + " " + p[1].toFixed(1))
      .join(" ");
  }

  // 1. 3-6: Sled Ramp & Friction (dragChapter)
  function mountSledRamp(ctx) {
    const svg = ctx.svg("Two sleds racing down adjustable friction ramps", "0 0 640 400");
    ctx.stage.append(svg);

    let angle = 24;
    let surface = "ice"; // ice | wood | grass
    let blueMass = 4;
    let time = 0;
    let rafId = null;
    let lastTs = 0;
    let finished = false;

    const surfaces = {
      ice: { label: "Ice (μ=0.04)", mu: 0.04, color: "#7dd3fc" },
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
        const sledFill = lane === 0 ? "#0284c7" : "#f59e0b";
        ctx.shape(sceneLayer, "rect", {
          x: sx - 20,
          y: sy - 28,
          width: 40,
          height: 24,
          rx: 7,
          fill: sledFill,
          stroke: "#0f172a",
          "stroke-width": 2,
          transform: `rotate(${deg.toFixed(1)} ${sx} ${sy})`,
        });
        ctx.shape(
          sceneLayer,
          "text",
          { x: sx, y: sy - 36, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" },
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
        ["Acceleration", `${fmt(a)} m/s²`, a > 0 ? "#0f6e56" : "#dc2626"],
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

  // 2. 3-6: Balance Seesaw & Torques
  function mountBalanceSeesaw(ctx) {
    const svg = ctx.svg("Tilting seesaw beam with numbered peg holes at distances 1, 2, 3", "0 0 640 400");
    ctx.stage.append(svg);

    // Pegs at positions -3, -2, -1, 1, 2, 3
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
      const next = (cur + 1) % 4; // 0, 1, 2, 3 kg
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

      // Fulcrum base
      ctx.shape(layer, "polygon", {
        points: `${cx},${cy + 6} ${cx - 42},${cy + 88} ${cx + 42},${cy + 88}`,
        fill: "#f59e0b",
        stroke: "#92400e",
        "stroke-width": 2.5,
      });

      const beamG = ctx.shape(layer, "g", {
        transform: `rotate(${tiltDeg.toFixed(1)} ${cx} ${cy})`,
      });
      ctx.shape(beamG, "rect", {
        x: 88,
        y: cy - 10,
        width: 464,
        height: 20,
        rx: 10,
        fill: tau === 0 ? "#0f6e56" : "#dc5434",
      });
      ctx.shape(layer, "circle", { cx, cy, r: 13, fill: "#fef3c7", stroke: "#92400e", "stroke-width": 2.5 });

      const clickG = ctx.shape(clickLayer, "g", {
        transform: `rotate(${tiltDeg.toFixed(1)} ${cx} ${cy})`,
      });

      for (const pos of [-3, -2, -1, 1, 2, 3]) {
        const px = cx + pos * 72;
        const wt = pegs.get(pos) || 0;

        // Peg hit target
        const btnG = ctx.shape(clickG, "g", {
          class: "phys-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Toggle weight at position ${pos}`,
        });
        ctx.shape(btnG, "rect", { x: px - 24, y: cy - 110, width: 48, height: 125, rx: 10, fill: "transparent" });
        btnG.addEventListener("click", () => togglePeg(pos));

        ctx.shape(beamG, "circle", { cx: px, cy, r: 6, fill: "#ffffff" });
        ctx.shape(beamG, "text", { x: px, y: cy + 30, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, `${Math.abs(pos)}m`);

        for (let k = 0; k < wt; k++) {
          ctx.shape(beamG, "rect", {
            x: px - 20,
            y: cy - 38 - k * 28,
            width: 40,
            height: 25,
            rx: 6,
            fill: pos < 0 ? "#0284c7" : "#8b5cf6",
            stroke: "#ffffff",
            "stroke-width": 2,
          });
          ctx.shape(
            beamG,
            "text",
            { x: px, y: cy - 21 - k * 28, "text-anchor": "middle", "font-size": 11.5, "font-weight": 900, fill: "#ffffff" },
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
        ["Left Torque (Σ r·m)", `${leftT} kg·m`, "#0284c7"],
        ["Right Torque (Σ r·m)", `${rightT} kg·m`, "#7c3aed"],
        ["Net Torque", `${tau > 0 ? "+" : ""}${tau} kg·m`, tau === 0 ? "#0f6e56" : "#dc5434"],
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

  // 3. 7-12: Elastic & Inelastic Collisions
  function mountCollisions(ctx) {
    const svg = ctx.svg("Two carts colliding on an air track conserving momentum", "0 0 640 400");
    ctx.stage.append(svg);

    let m1 = 2;
    let m2 = 2;
    let u1 = 4;
    let u2 = 0;
    let elastic = true;
    let t = 0;
    let playing = false;
    let rafId = null;
    let lastTs = 0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    function postVelocities() {
      const e = elastic ? 1 : 0;
      const v1 = ((m1 - e * m2) * u1 + (1 + e) * m2 * u2) / (m1 + m2);
      const v2 = ((m2 - e * m1) * u2 + (1 + e) * m1 * u1) / (m1 + m2);
      return [v1, v2];
    }

    const tHit = 1.1; // collision happens at t = 1.1 s at x = 320

    function positionsAt(sec) {
      const [v1, v2] = postVelocities();
      if (sec <= tHit) {
        return [
          320 - 24 - u1 * 36 * (tHit - sec),
          320 + 24 - u2 * 36 * (tHit - sec),
          u1,
          u2,
        ];
      }
      const dt = sec - tHit;
      return [
        320 - 24 + v1 * 36 * dt,
        320 + 24 + v2 * 36 * dt,
        v1,
        v2,
      ];
    }

    function playRun() {
      if (rafId) cancelAnimationFrame(rafId);
      t = 0;
      playing = true;
      lastTs = 0;
      let hitBeeped = false;
      ctx.sfx.whoosh();
      const step = (now) => {
        if (!lastTs) lastTs = now;
        t += Math.min((now - lastTs) / 1000, 0.05);
        lastTs = now;
        if (t >= tHit && !hitBeeped) {
          hitBeeped = true;
          if (elastic) ctx.sfx.chime();
          else ctx.sfx.boing();
        }
        if (t >= 2.6) {
          t = 2.6;
          playing = false;
          rafId = null;
          render();
          return;
        }
        render();
        rafId = requestAnimationFrame(step);
      };
      rafId = requestAnimationFrame(step);
    }

    function render() {
      layer.replaceChildren();
      const [rawX1, rawX2, curV1, curV2] = positionsAt(t);
      const x1 = clamp(rawX1, 64, 576);
      const x2 = clamp(rawX2, 64, 576);

      // Track
      ctx.shape(layer, "line", { x1: 48, y1: 230, x2: 592, y2: 230, stroke: "var(--ink)", "stroke-width": 4 });

      const w1 = 42 + m1 * 7;
      const w2 = 42 + m2 * 7;
      ctx.shape(layer, "rect", { x: x1 - w1 / 2, y: 174, width: w1, height: 48, rx: 10, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: x1, y: 204, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#ffffff" }, `${m1}kg`);

      ctx.shape(layer, "rect", { x: x2 - w2 / 2, y: 174, width: w2, height: 48, rx: 10, fill: "#d97706", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: x2, y: 204, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#ffffff" }, `${m2}kg`);

      // Velocity arrows above carts
      ctx.shape(layer, "text", { x: x1, y: 158, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#0284c7" }, `v₁ = ${fmt(curV1)} m/s`);
      ctx.shape(layer, "text", { x: x2, y: 158, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#b45309" }, `v₂ = ${fmt(curV2)} m/s`);

      const pInit = m1 * u1 + m2 * u2;
      const keInit = 0.5 * m1 * u1 * u1 + 0.5 * m2 * u2 * u2;
      const [vf1, vf2] = postVelocities();
      const pFinal = m1 * vf1 + m2 * vf2;
      const keFinal = 0.5 * m1 * vf1 * vf1 + 0.5 * m2 * vf2 * vf2;

      // Conservation bar gauges at top
      ctx.shape(layer, "rect", { x: 64, y: 54, width: 240, height: 52, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 184, y: 76, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f6e56" }, `Momentum p = ${fmt(pInit)} → ${fmt(pFinal)} kg·m/s`);
      ctx.shape(layer, "text", { x: 184, y: 95, "text-anchor": "middle", "font-size": 11.5, fill: "var(--muted)" }, "Always conserved!");

      ctx.shape(layer, "rect", { x: 336, y: 54, width: 240, height: 52, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 456, y: 76, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: elastic ? "#0f6e56" : "#dc2626" }, `Kinetic KE = ${fmt(keInit)} → ${fmt(keFinal)} J`);
      ctx.shape(layer, "text", { x: 456, y: 95, "text-anchor": "middle", "font-size": 11.5, fill: "var(--muted)" }, elastic ? "Elastic: KE conserved!" : "Sticky: KE lost to heat!");

      if (!playing) {
        ctx.status(t > tHit ? (elastic ? "Bounced cleanly! Both p and KE stayed equal." : "Stuck together! Momentum p held, while KE turned into heat.") : "Choose Elastic vs Sticky and tap ▶ Collide!");
      }
      addReadout(ctx, [
        ["Collision", elastic ? "Elastic (e = 1)" : "Sticky Inelastic (e = 0)"],
        ["Momentum p", `${fmt(pInit)} = ${fmt(pFinal)}`, "#0f6e56"],
        ["Kinetic Energy", `${fmt(keInit)} J → ${fmt(keFinal)} J`, elastic ? "#0f6e56" : "#dc5434"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "elastic", label: "Elastic (Bounce)" },
          { value: "sticky", label: "Inelastic (Stick)" },
        ],
        elastic ? "elastic" : "sticky",
        (v) => {
          elastic = v === "elastic";
          t = 0;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("▶ Collide", playRun, { primary: true }),
      ctx.btn("Blue Mass (1↔4 kg)", () => {
        m1 = m1 === 4 ? 1 : m1 === 1 ? 2 : 4;
        t = 0;
        ctx.sfx.pop();
        render();
      }, { className: "phys-btn-sky" }),
      ctx.btn("↺ Reset", () => {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        playing = false;
        t = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 4. 7-12: Energy Skate Track
  function mountEnergySkate(ctx) {
    const svg = ctx.svg("Parabolic energy skate track with PE, KE, and Thermal bars", "0 0 640 400");
    ctx.stage.append(svg);

    let startX = -0.88; // normalized [-1, 1]
    let posX = startX;
    let vel = 0;
    let thermal = 0;
    let hasFriction = false;
    let rafId = null;
    let lastTs = 0;

    const minPx = 74;
    const maxPx = 434;
    const botY = 328;
    const topY = 92;
    const trackX = (u) => (minPx + maxPx) / 2 + u * ((maxPx - minPx) / 2);
    const trackY = (u) => botY - u * u * (botY - topY);

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const skaterHandle = ctx.handle(handleLayer, trackX(posX), trackY(posX), {
      color: "#0284c7",
      r: 13,
      label: "🛹",
      pulse: true,
      attrs: { "aria-label": "Drag skater to starting height on track" },
      onDrag: {
        onMove: (px) => {
          if (rafId) {
            cancelAnimationFrame(rafId);
            rafId = null;
          }
          startX = clamp((px - (minPx + maxPx) / 2) / ((maxPx - minPx) / 2), -0.95, 0.95);
          posX = startX;
          vel = 0;
          thermal = 0;
          ctx.sfx.tone(240 + Math.abs(startX) * 180, 0.05);
          render();
        },
      },
    });

    const totalE = () => startX * startX * 100;

    function ride() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
        render();
        return;
      }
      posX = startX;
      vel = 0;
      thermal = 0;
      lastTs = 0;
      ctx.sfx.whoosh();
      const step = (now) => {
        if (!lastTs) lastTs = now;
        const dt = Math.min((now - lastTs) / 1000, 0.03);
        lastTs = now;
        const subSteps = 4;
        const h = dt / subSteps;
        const k = 9.0;
        for (let i = 0; i < subSteps; i++) {
          const damp = hasFriction ? 0.55 * vel : 0;
          const acc = -k * posX - damp;
          vel += acc * h;
          posX += vel * h;
        }
        const tot = totalE();
        const pe = posX * posX * 100;
        const rawKe = 0.5 * (vel * vel / k) * 100 * 2;
        if (!hasFriction) {
          thermal = 0;
        } else {
          thermal = clamp(tot - pe - rawKe, 0, tot);
        }
        render();
        rafId = requestAnimationFrame(step);
      };
      rafId = requestAnimationFrame(step);
    }

    function render() {
      sceneLayer.replaceChildren();

      // Track parabola
      const pts = [];
      for (let i = 0; i <= 50; i++) {
        const u = -1 + (i / 50) * 2;
        pts.push([trackX(u), trackY(u)]);
      }
      ctx.shape(sceneLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 7, "stroke-linecap": "round" });

      // Energy bars panel [468..604]
      ctx.shape(sceneLayer, "rect", { x: 462, y: 54, width: 144, height: 286, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 2 });
      ctx.shape(sceneLayer, "text", { x: 534, y: 78, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--ink)" }, "Energy (Joules)");

      const tot = Math.max(1, totalE());
      const pe = clamp(posX * posX * 100, 0, tot);
      const ke = hasFriction ? clamp(tot - pe - thermal, 0, tot) : clamp(tot - pe, 0, tot);
      const barBase = 304;
      const barMax = 190;

      [
        ["PE", pe, "#0284c7", 482],
        ["KE", ke, "#16a34a", 522],
        ["Heat", thermal, "#dc2626", 562],
      ].forEach(([lbl, val, col, bx]) => {
        const bh = (val / 100) * barMax;
        ctx.shape(sceneLayer, "rect", { x: bx, y: barBase - bh, width: 26, height: bh, rx: 5, fill: col });
        ctx.shape(sceneLayer, "text", { x: bx + 13, y: barBase + 20, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--ink)" }, lbl);
      });

      moveHandle(skaterHandle, trackX(posX), trackY(posX));

      ctx.status("Drag the skater up the ramp and tap ▶ Ride to watch PE ↔ KE trade smoothly!");
      addReadout(ctx, [
        ["Potential (PE)", `${fmt(pe, 1)} J`, "#0284c7"],
        ["Kinetic (KE)", `${fmt(ke, 1)} J`, "#16a34a"],
        ["Thermal Heat", `${fmt(thermal, 1)} J`, "#dc2626"],
        ["Total Energy", `${fmt(tot, 1)} J`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Ride / Pause", ride, { primary: true }),
      ctx.btn("🔥 Track Friction", () => {
        hasFriction = !hasFriction;
        ctx.sfx.pop();
        render();
      }, { pressed: hasFriction, className: "phys-btn-coral" }),
      ctx.btn("↺ Reset", () => {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        posX = startX;
        vel = 0;
        thermal = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 5. HS: Thin Lens & Refraction Ray Bench
  function mountThinLens(ctx) {
    const svg = ctx.svg("Convex converging thin lens ray diagram with draggable candle", "0 0 640 400");
    ctx.stage.append(svg);

    const lensX = 320;
    const axisY = 205;
    const fPx = 92; // focal length = 92 px -> F at 228 & 412
    let objDist = 175; // u > 0 left of lens
    const objH = 68;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const candleHandle = ctx.handle(handleLayer, lensX - objDist, axisY - objH, {
      color: "#d97706",
      r: 13,
      label: "🕯️",
      pulse: true,
      attrs: { "aria-label": "Drag candle closer or farther from lens" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(lensX - px), 44, 248);
          if (Math.abs(next - fPx) < 6) {
            objDist = next >= fPx ? fPx + 6 : fPx - 6;
          } else {
            objDist = next;
          }
          ctx.sfx.tone(240 + (260 - objDist) * 1.2, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();

      // Optical axis & lens
      ctx.shape(layer, "line", { x1: 42, y1: axisY, x2: 598, y2: axisY, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(layer, "path", {
        d: `M ${lensX} 68 Q ${lensX + 26} ${axisY} ${lensX} 342 Q ${lensX - 26} ${axisY} ${lensX} 68 Z`,
        fill: "rgba(56, 189, 248, 0.25)",
        stroke: "#0284c7",
        "stroke-width": 3,
      });

      // Focal points F & 2F
      for (const [fx, lbl] of [
        [lensX - fPx, "F"],
        [lensX + fPx, "F'"],
        [lensX - 2 * fPx, "2F"],
        [lensX + 2 * fPx, "2F'"],
      ]) {
        if (fx >= 44 && fx <= 596) {
          ctx.shape(layer, "circle", { cx: fx, cy: axisY, r: 5, fill: "#0284c7" });
          ctx.shape(layer, "text", { x: fx, y: axisY + 22, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0284c7" }, lbl);
        }
      }

      const ox = lensX - objDist;
      const oy = axisY - objH;
      // Candle stem
      ctx.shape(layer, "line", { x1: ox, y1: axisY, x2: ox, y2: oy, stroke: "#d97706", "stroke-width": 6, "stroke-linecap": "round" });

      // Thin lens equation: 1/f = 1/u + 1/v => v = (u * f) / (u - f)
      const vDist = (objDist * fPx) / (objDist - fPx);
      const mag = -vDist / objDist;
      const rawIx = lensX + vDist;
      const rawIy = axisY - objH * mag;
      const isReal = vDist > 0;

      // Principal Ray 1: parallel to lens, then through F'
      ctx.shape(layer, "line", { x1: ox, y1: oy, x2: lensX, y2: oy, stroke: "#ef4444", "stroke-width": 2.4 });
      const slope1 = (axisY - oy) / fPx;
      const endX1 = 594;
      const endY1 = clamp(oy + slope1 * (endX1 - lensX), 36, 366);
      ctx.shape(layer, "line", { x1: lensX, y1: oy, x2: endX1, y2: endY1, stroke: "#ef4444", "stroke-width": 2.4 });

      // Principal Ray 2: straight through optical center
      const slope2 = (axisY - oy) / (lensX - ox);
      const endY2 = clamp(axisY + slope2 * (endX1 - lensX), 36, 366);
      ctx.shape(layer, "line", { x1: ox, y1: oy, x2: endX1, y2: endY2, stroke: "#10b981", "stroke-width": 2.4 });

      // Virtual dashed back-traces or real image arrow
      if (!isReal) {
        const vx = clamp(rawIx, 42, lensX - 10);
        const vy = clamp(rawIy, 36, 366);
        ctx.shape(layer, "line", { x1: lensX, y1: oy, x2: vx, y2: vy, stroke: "#ef4444", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(layer, "line", { x1: lensX, y1: axisY, x2: vx, y2: vy, stroke: "#10b981", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(layer, "line", { x1: vx, y1: axisY, x2: vx, y2: vy, stroke: "#7c3aed", "stroke-width": 5, "stroke-dasharray": "5 3" });
        ctx.shape(layer, "text", { x: vx, y: vy - 10, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "#7c3aed" }, "Virtual Upright!");
      } else if (rawIx <= 604) {
        const ix = clamp(rawIx, lensX + 12, 600);
        const iy = clamp(rawIy, 40, 366);
        ctx.shape(layer, "line", { x1: ix, y1: axisY, x2: ix, y2: iy, stroke: "#0f6e56", "stroke-width": 5, "stroke-linecap": "round" });
        ctx.shape(layer, "text", { x: ix, y: iy + 18, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "#0f6e56" }, "Real Inverted");
      }

      moveHandle(candleHandle, ox, oy);

      ctx.status(
        isReal
          ? "Candle outside F → Real, inverted image! Drag inside F to turn into a magnifying glass!"
          : "Inside F! Rays diverge — your eye sees a Virtual, upright, magnified image!",
        isReal ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Object / Focal (u / f)", `${fmt(objDist / fPx)} f`],
        ["Image Distance (v)", `${fmt(vDist / fPx)} f`, isReal ? "#0f6e56" : "#7c3aed"],
        ["Magnification (M)", `${fmt(mag)}×`],
        ["Image Type", isReal ? "Real · Inverted" : "Virtual · Upright"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Far (u = 2.2f)", () => {
        objDist = Math.round(2.2 * fPx);
        ctx.sfx.pop();
        render();
      }, { className: "phys-btn-mint" }),
      ctx.btn("Magnify (u = 0.65f)", () => {
        objDist = Math.round(0.65 * fPx);
        ctx.sfx.chime();
        render();
      }, { className: "phys-btn-violet" }),
    ]);

    render();
  }

  // 6. HS: Ideal Gas Piston & Carnot Cycle
  function mountIdealGas(ctx) {
    const svg = ctx.svg("Ideal gas piston chamber with bouncing molecules and P-V indicator", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "iso"; // iso (isothermal) | adi (adiabatic)
    let vol = 2.4; // 1.0 .. 4.0 L
    let baseTemp = 300; // K at vol=2.4
    let rafId = null;

    const particles = Array.from({ length: 18 }, (_, i) => ({
      x: 0.1 + ((i * 37) % 80) / 100,
      y: 0.1 + ((i * 53) % 80) / 100,
      vx: ((i % 2 ? 1 : -1) * (0.4 + ((i * 19) % 10) * 0.07)),
      vy: ((i % 3 ? 1 : -1) * (0.4 + ((i * 23) % 10) * 0.07)),
    }));

    const chamberLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const pvLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    function curTemp() {
      if (mode === "iso") return baseTemp;
      // Adiabatic monatomic: T * V^(gamma - 1) = const, gamma = 5/3 -> V^(2/3)
      return baseTemp * Math.pow(2.4 / vol, 2 / 3);
    }

    function curPressure() {
      // PV = nRT -> normalized so at V=2.4, T=300 => P = 1.0 atm
      return (curTemp() / 300) * (2.4 / vol);
    }

    const pistonToX = (v) => 110 + (v / 4.0) * 210; // [162..320]
    const xToVol = (px) => clamp(Math.round(((px - 110) / 210) * 4.0 * 10) / 10, 1.0, 4.0);

    const pistonHandle = ctx.handle(handleLayer, pistonToX(vol), 200, {
      color: "#0284c7",
      r: 13,
      label: "↔",
      pulse: true,
      attrs: { "aria-label": "Drag piston left or right to compress gas" },
      onDrag: {
        onMove: (px) => {
          vol = xToVol(px);
          updateReadout();
        },
      },
    });

    function updateReadout() {
      const T = curTemp();
      const P = curPressure();
      ctx.status(
        mode === "adi"
          ? "Adiabatic compression! Work heats the molecules up directly (no heat escape)!"
          : "Isothermal compression! Temperature stays fixed as pressure climbs P ∝ 1/V!",
      );
      addReadout(ctx, [
        ["Process", mode === "iso" ? "Isothermal (T const)" : "Adiabatic (Q = 0)"],
        ["Volume (V)", `${fmt(vol, 1)} L`, "#0284c7"],
        ["Pressure (P)", `${fmt(P)} atm`, "#dc2626"],
        ["Temperature (T)", `${Math.round(T)} K`, "#d97706"],
      ]);
    }

    function drawFrame() {
      chamberLayer.replaceChildren();
      pvLayer.replaceChildren();

      const T = curTemp();
      const P = curPressure();
      const speedScale = Math.sqrt(T / 300) * 0.016;
      const rightX = pistonToX(vol);

      // Cylinder walls [64 .. rightX] x [88 .. 312]
      ctx.shape(chamberLayer, "rect", { x: 64, y: 88, width: 280, height: 224, rx: 14, fill: "var(--surface-low)", stroke: "var(--line-strong)", "stroke-width": 2 });
      ctx.shape(chamberLayer, "rect", { x: 64, y: 88, width: rightX - 64, height: 224, rx: 12, fill: T > 380 ? "rgba(239, 68, 68, 0.14)" : "rgba(2, 132, 199, 0.12)" });
      ctx.shape(chamberLayer, "rect", { x: rightX - 6, y: 88, width: 16, height: 224, rx: 6, fill: "#475569" });

      // Animate gas molecules
      particles.forEach((pt) => {
        pt.x += pt.vx * speedScale;
        pt.y += pt.vy * speedScale;
        if (pt.x < 0.04) { pt.x = 0.04; pt.vx = Math.abs(pt.vx); }
        if (pt.x > 0.96) { pt.x = 0.96; pt.vx = -Math.abs(pt.vx); }
        if (pt.y < 0.04) { pt.y = 0.04; pt.vy = Math.abs(pt.vy); }
        if (pt.y > 0.96) { pt.y = 0.96; pt.vy = -Math.abs(pt.vy); }

        const mx = 74 + pt.x * (rightX - 92);
        const my = 98 + pt.y * 204;
        ctx.shape(chamberLayer, "circle", {
          cx: mx,
          cy: my,
          r: 6,
          fill: T > 370 ? "#ef4444" : T < 240 ? "#38bdf8" : "#0284c7",
        });
      });

      // Right inset: P-V diagram [372..596] x [88..312]
      ctx.shape(pvLayer, "rect", { x: 372, y: 88, width: 224, height: 224, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 2 });
      ctx.shape(pvLayer, "text", { x: 484, y: 112, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, "P–V Diagram");
      const pvX = (v) => 398 + ((v - 0.8) / 3.4) * 180;
      const pvY = (p) => clamp(292 - (p / 3.6) * 165, 118, 294);
      const isoPts = [];
      const adiPts = [];
      for (let i = 0; i <= 24; i++) {
        const vv = 1.0 + (i / 24) * 3.0;
        isoPts.push([pvX(vv), pvY((baseTemp / 300) * (2.4 / vv))]);
        adiPts.push([pvX(vv), pvY((baseTemp / 300) * Math.pow(2.4 / vv, 5 / 3))]);
      }
      ctx.shape(pvLayer, "path", { d: pathFromPoints(isoPts), fill: "none", stroke: "#0284c7", "stroke-width": 2.5, "stroke-dasharray": mode === "iso" ? "none" : "5 4" });
      ctx.shape(pvLayer, "path", { d: pathFromPoints(adiPts), fill: "none", stroke: "#dc2626", "stroke-width": 2.5, "stroke-dasharray": mode === "adi" ? "none" : "5 4" });
      ctx.shape(pvLayer, "circle", { cx: pvX(vol), cy: pvY(P), r: 7, fill: "#d97706", stroke: "#ffffff", "stroke-width": 2 });

      moveHandle(pistonHandle, rightX, 200);
      rafId = requestAnimationFrame(drawFrame);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "iso", label: "Isothermal" },
          { value: "adi", label: "Adiabatic" },
        ],
        mode,
        (v) => {
          mode = v;
          updateReadout();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🔥 Heat (+100K)", () => {
        baseTemp = clamp(baseTemp + 100, 200, 600);
        ctx.sfx.chime();
        updateReadout();
      }, { className: "phys-btn-amber" }),
      ctx.btn("❄️ Cool (−100K)", () => {
        baseTemp = clamp(baseTemp - 100, 200, 600);
        ctx.sfx.pop();
        updateReadout();
      }, { className: "phys-btn-sky" }),
    ]);

    updateReadout();
    rafId = requestAnimationFrame(drawFrame);
  }

  // 7. UG: E&M Electric Field & Lorentz Force
  function mountElectricField(ctx) {
    const svg = ctx.svg("Electric dipole field vector grid with draggable test charge", "0 0 640 400");
    ctx.stage.append(svg);

    let testPos = [320, 124];
    let qSign = 1; // +1 | -1
    const srcPlus = [204, 200];
    const srcMinus = [436, 200];

    const fieldLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function eField(x, y) {
      const calc = (sx, sy, q) => {
        const dx = x - sx;
        const dy = y - sy;
        const r2 = Math.max(900, dx * dx + dy * dy);
        const r = Math.sqrt(r2);
        const mag = (q * 18000) / r2;
        return [(mag * dx) / r, (mag * dy) / r];
      };
      const [ex1, ey1] = calc(srcPlus[0], srcPlus[1], 1);
      const [ex2, ey2] = calc(srcMinus[0], srcMinus[1], -1);
      return [ex1 + ex2, ey1 + ey2];
    }

    const probeHandle = ctx.handle(handleLayer, testPos[0], testPos[1], {
      color: "#0f6e56",
      r: 13,
      label: "+q",
      pulse: true,
      attrs: { "aria-label": "Drag test charge inside electric dipole field" },
      onDrag: {
        onMove: (px, py) => {
          testPos = [clamp(Math.round(px), 64, 576), clamp(Math.round(py), 56, 344)];
          ctx.sfx.tone(240 + (344 - testPos[1]) * 0.8, 0.05);
          render();
        },
      },
    });

    function render() {
      fieldLayer.replaceChildren();

      // Grid of E-field arrows
      for (let gx = 72; gx <= 568; gx += 62) {
        for (let gy = 68; gy <= 332; gy += 66) {
          if (Math.hypot(gx - srcPlus[0], gy - srcPlus[1]) < 36) continue;
          if (Math.hypot(gx - srcMinus[0], gy - srcMinus[1]) < 36) continue;
          const [ex, ey] = eField(gx, gy);
          const mag = Math.hypot(ex, ey);
          if (mag < 1e-4) continue;
          const len = clamp(mag * 18, 10, 26);
          const ux = ex / mag;
          const uy = ey / mag;
          const x2 = gx + ux * len;
          const y2 = gy + uy * len;
          ctx.shape(fieldLayer, "line", { x1: gx, y1: gy, x2, y2, stroke: "var(--muted)", "stroke-width": 1.8, opacity: 0.6 });
          ctx.shape(fieldLayer, "circle", { cx: x2, cy: y2, r: 2.5, fill: "var(--muted)", opacity: 0.7 });
        }
      }

      // Source charges +Q and -Q
      ctx.shape(fieldLayer, "circle", { cx: srcPlus[0], cy: srcPlus[1], r: 22, fill: "#dc2626", stroke: "#ffffff", "stroke-width": 3 });
      ctx.shape(fieldLayer, "text", { x: srcPlus[0], y: srcPlus[1] + 6, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "#ffffff" }, "+Q");

      ctx.shape(fieldLayer, "circle", { cx: srcMinus[0], cy: srcMinus[1], r: 22, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 3 });
      ctx.shape(fieldLayer, "text", { x: srcMinus[0], y: srcMinus[1] + 6, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "#ffffff" }, "−Q");

      // Force vector F = qE on test charge
      const [ex, ey] = eField(testPos[0], testPos[1]);
      const fx = qSign * ex;
      const fy = qSign * ey;
      const fMag = Math.hypot(fx, fy);
      const arrowLen = clamp(fMag * 30, 18, 86);
      const ax = testPos[0] + (fx / Math.max(1e-6, fMag)) * arrowLen;
      const ay = testPos[1] + (fy / Math.max(1e-6, fMag)) * arrowLen;

      ctx.shape(fieldLayer, "line", {
        x1: testPos[0],
        y1: testPos[1],
        x2: clamp(ax, 36, 604),
        y2: clamp(ay, 36, 364),
        stroke: "#d97706",
        "stroke-width": 4.5,
        "stroke-linecap": "round",
      });

      moveHandle(probeHandle, testPos[0], testPos[1], qSign > 0 ? "#dc2626" : "#0284c7");
      const lbl = probeHandle.querySelector("text");
      if (lbl) lbl.textContent = qSign > 0 ? "+q" : "−q";

      ctx.status("Drag the test charge around the +Q / −Q dipole to feel Coulomb force F = qE!");
      addReadout(ctx, [
        ["Test Charge", qSign > 0 ? "+1.0 μC" : "−1.0 μC", qSign > 0 ? "#dc2626" : "#0284c7"],
        ["Field |E|", `${fmt(Math.hypot(ex, ey) * 10, 1)} N/C`],
        ["Force Direction", `${Math.round((Math.atan2(-fy, fx) * 180) / Math.PI)}°`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "Test +q" },
          { value: "-1", label: "Test −q" },
        ],
        String(qSign),
        (v) => {
          qSign = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 8. UG: Standing Waves & Double-Slit Interference
  function mountWavesInterference(ctx) {
    const svg = ctx.svg("Double-slit wave interference fringes and standing string harmonics", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "slit"; // slit | standing
    let slitD = 48; // 24..88
    let harmonic = 2; // 1..4
    let phase = 0;
    let rafId = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const dHandle = ctx.handle(handleLayer, 148, 200 - slitD, {
      color: "#7c3aed",
      r: 12,
      label: "d",
      pulse: true,
      attrs: { "aria-label": "Drag slit spacing d or harmonic node" },
      onDrag: {
        onMove: (px, py) => {
          if (mode === "slit") {
            slitD = clamp(Math.round(200 - py), 24, 88);
          } else {
            harmonic = clamp(Math.round(((px - 80) / 480) * 3) + 1, 1, 4);
          }
          renderStatic();
        },
      },
    });

    function renderStatic() {
      layer.replaceChildren();
      if (mode === "slit") {
        // Barrier at x = 148 with two slits at 200 - slitD, 200 + slitD
        const s1 = 200 - slitD;
        const s2 = 200 + slitD;
        ctx.shape(layer, "line", { x1: 148, y1: 52, x2: 148, y2: s1 - 10, stroke: "var(--ink)", "stroke-width": 6 });
        ctx.shape(layer, "line", { x1: 148, y1: s1 + 10, x2: 148, y2: s2 - 10, stroke: "var(--ink)", "stroke-width": 6 });
        ctx.shape(layer, "line", { x1: 148, y1: s2 + 10, x2: 148, y2: 348, stroke: "var(--ink)", "stroke-width": 6 });

        // Concentric wavelets
        for (let r = 36; r <= 320; r += 44) {
          ctx.shape(layer, "path", {
            d: `M 148 ${s1 - r * 0.4} A ${r} ${r} 0 0 1 148 ${s1 + r * 0.4}`,
            fill: "none",
            stroke: "rgba(2, 132, 199, 0.25)",
            "stroke-width": 2,
          });
          ctx.shape(layer, "path", {
            d: `M 148 ${s2 - r * 0.4} A ${r} ${r} 0 0 1 148 ${s2 + r * 0.4}`,
            fill: "none",
            stroke: "rgba(124, 58, 237, 0.25)",
            "stroke-width": 2,
          });
        }

        // Detector screen intensity profile I(y) at x = 510..580
        const lambda = 36;
        const scrX = 510;
        const pts = [];
        for (let py = 56; py <= 344; py += 4) {
          const d1 = Math.hypot(scrX - 148, py - s1);
          const d2 = Math.hypot(scrX - 148, py - s2);
          const dphi = (2 * Math.PI * (d1 - d2)) / lambda;
          const intensity = Math.pow(Math.cos(dphi / 2), 2);
          pts.push([scrX + intensity * 68, py]);
          ctx.shape(layer, "rect", {
            x: 492,
            y: py - 2,
            width: 14,
            height: 4,
            fill: "#38bdf8",
            opacity: 0.1 + 0.9 * intensity,
          });
        }
        ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0284c7", "stroke-width": 3 });
        ctx.shape(layer, "text", { x: 544, y: 44, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, "Fringe I(y)");

        moveHandle(dHandle, 148, s1);
        ctx.status(`Slit spacing d = ${slitD} — wider slits squeeze bright fringes closer together!`);
        addReadout(ctx, [
          ["Mode", "Double-Slit Interference"],
          ["Slit Spacing (d)", `${slitD} μm`, "#7c3aed"],
          ["Fringe Spacing ∝ λ/d", fmt(1800 / slitD, 1)],
        ]);
      } else {
        const x0 = 80;
        const x1 = 560;
        const y0 = 200;
        ctx.shape(layer, "line", { x1, y1: y0, x2: x1, y2: y0, stroke: "var(--line-strong)", "stroke-width": 1.5, "stroke-dasharray": "5 4" });
        const amp = 92 * Math.cos(phase);
        const pts1 = [];
        const pts2 = [];
        for (let i = 0; i <= 80; i++) {
          const u = i / 80;
          const px = x0 + u * (x1 - x0);
          const env = Math.sin(harmonic * Math.PI * u);
          pts1.push([px, y0 - amp * env]);
          pts2.push([px, y0 + 92 * env]);
        }
        ctx.shape(layer, "path", { d: pathFromPoints(pts2), fill: "none", stroke: "rgba(124, 58, 237, 0.28)", "stroke-width": 2, "stroke-dasharray": "4 4" });
        ctx.shape(layer, "path", { d: pathFromPoints(pts1), fill: "none", stroke: "#0284c7", "stroke-width": 4 });
        for (let k = 0; k <= harmonic; k++) {
          ctx.shape(layer, "circle", { cx: x0 + (k / harmonic) * (x1 - x0), cy: y0, r: 6.5, fill: "#dc2626" });
        }
        moveHandle(dHandle, x0 + ((harmonic - 1) / 3) * (x1 - x0), y0);
        ctx.status(`Harmonic n = ${harmonic}: ${harmonic + 1} quiet nodes and ${harmonic} vibrating antinodes!`);
        addReadout(ctx, [
          ["Mode", "Standing String Wave"],
          ["Harmonic (n)", `n = ${harmonic}`, "#0284c7"],
          ["Nodes / Antinodes", `${harmonic + 1} / ${harmonic}`],
        ]);
      }
    }

    function animate() {
      phase += 0.14;
      if (mode === "standing") renderStatic();
      rafId = requestAnimationFrame(animate);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "slit", label: "Double Slit" },
          { value: "standing", label: "Standing String" },
        ],
        mode,
        (v) => {
          mode = v;
          renderStatic();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Harmonic n+1", () => {
        mode = "standing";
        harmonic = (harmonic % 4) + 1;
        ctx.sfx.tone(220 * harmonic, 0.14);
        renderStatic();
      }, { className: "phys-btn-violet" }),
    ]);

    renderStatic();
    rafId = requestAnimationFrame(animate);
  }

  // 9. MS: Special Relativity Light Clock & Minkowski Cone
  function mountRelativity(ctx) {
    const svg = ctx.svg("Minkowski spacetime light cone and moving light clock", "0 0 640 400");
    ctx.stage.append(svg);

    let beta = 0.6; // v/c in [0, 0.9]
    let clockPhase = 0;
    let rafId = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const bToX = (b) => 380 + (b / 0.9) * 190;
    const xToB = (px) => clamp(Math.round(((px - 380) / 190) * 0.9 * 20) / 20, 0, 0.9);

    const betaHandle = ctx.handle(handleLayer, bToX(beta), 328, {
      color: "#d97706",
      r: 13,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag rocket velocity v/c" },
      onDrag: {
        onMove: (px) => {
          beta = xToB(px);
          updateReadout();
        },
      },
    });

    function gamma() {
      return 1 / Math.sqrt(1 - beta * beta);
    }

    function updateReadout() {
      const g = gamma();
      ctx.status(`Rocket speed v = ${fmt(beta)}c: moving clock runs at ${(100 / g).toFixed(0)}% speed!`);
      addReadout(ctx, [
        ["Velocity (v/c)", `${fmt(beta)} c`, "#d97706"],
        ["Lorentz Factor (γ)", fmt(g), "#7c3aed"],
        ["Moving Clock Rate", `${fmt(1 / g)}× (Slower!)`, "#0f6e56"],
        ["Length Contraction", `${fmt(1 / g)}× L₀`],
      ]);
    }

    function drawFrame() {
      layer.replaceChildren();
      const g = gamma();

      // Left: Minkowski diagram centered at (192, 210)
      const ox = 192;
      const oy = 210;
      const rad = 132;
      ctx.shape(layer, "line", { x1: ox - rad, y1: oy, x2: ox + rad, y2: oy, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: ox, y1: oy - rad, x2: ox, y2: oy + rad, stroke: "var(--ink)", "stroke-width": 2 });

      // Light cone x = +- ct
      ctx.shape(layer, "polygon", {
        points: `${ox},${oy} ${ox - rad},${oy - rad} ${ox + rad},${oy - rad}`,
        fill: "rgba(250, 204, 21, 0.22)",
      });
      ctx.shape(layer, "line", { x1: ox - rad, y1: oy - rad, x2: ox + rad, y2: oy + rad, stroke: "#eab308", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "line", { x1: ox - rad, y1: oy + rad, x2: ox + rad, y2: oy - rad, stroke: "#eab308", "stroke-width": 2.5, "stroke-dasharray": "5 4" });

      // Primed axes ct' and x' tilted inward by beta
      ctx.shape(layer, "line", { x1: ox - beta * rad, y1: oy + rad, x2: ox + beta * rad, y2: oy - rad, stroke: "#7c3aed", "stroke-width": 3.5 });
      ctx.shape(layer, "line", { x1: ox - rad, y1: oy + beta * rad, x2: ox + rad, y2: oy - beta * rad, stroke: "#7c3aed", "stroke-width": 3.5 });
      ctx.shape(layer, "text", { x: ox + beta * rad + 12, y: oy - rad + 14, "font-size": 12, "font-weight": 900, fill: "#7c3aed" }, "ct'");
      ctx.shape(layer, "text", { x: ox + rad - 8, y: oy - beta * rad - 10, "font-size": 12, "font-weight": 900, fill: "#7c3aed" }, "x'");

      // Right: Two light clocks (Stay vs Moving) [380..570]
      ctx.shape(layer, "rect", { x: 374, y: 58, width: 204, height: 228, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line-strong)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 476, y: 82, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--ink)" }, "Light Clocks (Stay vs Move)");

      const pingPong = (u) => {
        const m = u % 2;
        return m <= 1 ? m : 2 - m;
      };
      const yA = 114 + pingPong(clockPhase) * 124;
      const yB = 114 + pingPong(clockPhase / g) * 124;

      // Stay clock
      ctx.shape(layer, "line", { x1: 428, y1: 112, x2: 428, y2: 242, stroke: "#0284c7", "stroke-width": 2.5 });
      ctx.shape(layer, "circle", { cx: 428, cy: yA, r: 8, fill: "#eab308", stroke: "#0f172a", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 428, y: 266, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#0284c7" }, "Stay (1.0×)");

      // Moving clock (diagonal photon path visually hinted)
      ctx.shape(layer, "line", { x1: 524, y1: 112, x2: 524, y2: 242, stroke: "#7c3aed", "stroke-width": 2.5 });
      ctx.shape(layer, "circle", { cx: 524, cy: yB, r: 8, fill: "#eab308", stroke: "#0f172a", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 524, y: 266, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#7c3aed" }, `Move (${fmt(1 / g)}×)`);

      // Velocity slider rail at bottom-right
      ctx.shape(layer, "line", { x1: 380, y1: 328, x2: 570, y2: 328, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 475, y: 356, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `Slide v/c = ${fmt(beta)}c`);
      moveHandle(betaHandle, bToX(beta), 328);

      clockPhase += 0.032;
      rafId = requestAnimationFrame(drawFrame);
    }

    ctrlRow(ctx, [
      ctx.btn("v = 0.0c", () => { beta = 0; ctx.sfx.pop(); updateReadout(); }),
      ctx.btn("v = 0.6c", () => { beta = 0.6; ctx.sfx.pop(); updateReadout(); }, { className: "phys-btn-sky" }),
      ctx.btn("v = 0.87c (γ=2)", () => { beta = 0.866; ctx.sfx.chime(); updateReadout(); }, { className: "phys-btn-violet" }),
    ]);

    updateReadout();
    rafId = requestAnimationFrame(drawFrame);
  }

  // 10. MS: Lagrangian Least Action Path
  function mountLagrangianAction(ctx) {
    const svg = ctx.svg("Tossed ball trajectory comparing true Euler-Lagrange path against perturbed path", "0 0 640 400");
    ctx.stage.append(svg);

    let deltaY = 0.9; // perturbation at t = T/2 (true path is deltaY = 0)
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const T = 2.0;
    const g = 9.8;
    const v0 = (g * T) / 2; // y(t) = v0*t - 0.5*g*t^2 -> y(0)=0, y(T)=0, peak = 4.9m

    const trueY = (t) => v0 * t - 0.5 * g * t * t;
    const testY = (t) => trueY(t) + deltaY * 4 * (t / T) * (1 - t / T) * 2.5;

    const toPxX = (t) => 84 + (t / T) * 472;
    const toPxY = (y) => clamp(326 - y * 28, 52, 344);
    const pyToDelta = (py) => {
      const yMid = (326 - py) / 28;
      return clamp(Math.round(((yMid - trueY(T / 2)) / 2.5) * 20) / 20, -1.4, 1.4);
    };

    const knotHandle = ctx.handle(handleLayer, toPxX(T / 2), toPxY(testY(T / 2)), {
      color: "#d97706",
      r: 13,
      label: "δy",
      pulse: true,
      attrs: { "aria-label": "Drag middle path knot to bend trajectory" },
      onDrag: {
        onMove: (_, py) => {
          deltaY = pyToDelta(py);
          ctx.sfx.tone(260 + Math.abs(deltaY) * 110, 0.05);
          render();
        },
      },
    });

    function computeAction(yFn) {
      const steps = 120;
      const dt = T / steps;
      let S = 0;
      for (let i = 0; i < steps; i++) {
        const t1 = i * dt;
        const t2 = (i + 1) * dt;
        const ym = yFn((t1 + t2) / 2);
        const vy = (yFn(t2) - yFn(t1)) / dt;
        const kin = 0.5 * vy * vy;
        const pot = g * ym;
        S += (kin - pot) * dt;
      }
      return S;
    }

    function render() {
      layer.replaceChildren();

      ctx.shape(layer, "line", { x1: 72, y1: 326, x2: 568, y2: 326, stroke: "var(--ink)", "stroke-width": 2.5 });
      const truePts = [];
      const testPts = [];
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * T;
        truePts.push([toPxX(t), toPxY(trueY(t))]);
        testPts.push([toPxX(t), toPxY(testY(t))]);
      }

      ctx.shape(layer, "path", { d: pathFromPoints(truePts), fill: "none", stroke: "#0f6e56", "stroke-width": 3.5, "stroke-dasharray": "6 4" });
      const sTrue = computeAction(trueY);
      const sTest = computeAction(testY);
      const isMin = Math.abs(deltaY) < 0.06;

      ctx.shape(layer, "path", { d: pathFromPoints(testPts), fill: "none", stroke: isMin ? "#16a34a" : "#d97706", "stroke-width": 4 });
      ctx.shape(layer, "text", { x: 164, y: 74, "font-size": 12.5, "font-weight": 800, fill: "#0f6e56" }, `True Path S* = ${fmt(sTrue, 2)} J·s`);
      ctx.shape(layer, "text", { x: 476, y: 74, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: isMin ? "#16a34a" : "#d97706" }, `Your Path S = ${fmt(sTest, 2)} J·s`);

      moveHandle(knotHandle, toPxX(T / 2), toPxY(testY(T / 2)), isMin ? "#16a34a" : "#d97706");

      ctx.status(
        isMin
          ? "🌟 Minimum action found! Nature picks the exact path where δS = 0!"
          : `Any bend δy ≠ 0 raises Action S (${fmt(sTest)} > ${fmt(sTrue)})! Drag δy onto the dashed green curve!`,
        isMin ? "good" : "",
      );
      addReadout(ctx, [
        ["Path Bend (δy)", fmt(deltaY)],
        ["Your Action S", `${fmt(sTest, 3)} J·s`, isMin ? "#15803d" : "#d97706"],
        ["True Min Action S*", `${fmt(sTrue, 3)} J·s`, "#0f6e56"],
        ["Excess ΔS", `+${fmt(Math.max(0, sTest - sTrue), 3)} J·s`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎯 Snap to Least Action", () => {
        deltaY = 0;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Bend High (+1.0)", () => {
        deltaY = 1.0;
        ctx.sfx.pop();
        render();
      }, { className: "phys-btn-amber" }),
    ]);

    render();
  }

  // 11. PhD: Quantum Infinite/Finite Potential Well
  function mountQuantumWell(ctx) {
    const svg = ctx.svg("Quantum particle in infinite and finite potential well showing wavefunction and tunneling tails", "0 0 640 400");
    ctx.stage.append(svg);

    let levelN = 1; // 1..4
    let barrierType = "finite"; // finite | infinite
    let showProb = false;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      layer.replaceChildren();

      const wallL = 190;
      const wallR = 450;
      const baseY = 326;
      const wellTop = 82;

      // Potential well walls
      ctx.shape(layer, "rect", { x: 48, y: wellTop, width: wallL - 48, height: baseY - wellTop, fill: "rgba(100, 116, 139, 0.14)" });
      ctx.shape(layer, "rect", { x: wallR, y: wellTop, width: 592 - wallR, height: baseY - wellTop, fill: "rgba(100, 116, 139, 0.14)" });
      ctx.shape(layer, "polyline", {
        points: `48,${wellTop} ${wallL},${wellTop} ${wallL},${baseY} ${wallR},${baseY} ${wallR},${wellTop} 592,${wellTop}`,
        fill: "none",
        stroke: "var(--ink)",
        "stroke-width": 3.5,
      });

      const energyY = baseY - (levelN * levelN * 14);
      const midY = clamp(energyY, 112, 290);
      ctx.shape(layer, "line", { x1: wallL, y1: midY, x2: wallR, y2: midY, stroke: "var(--muted)", "stroke-width": 1.5, "stroke-dasharray": "5 4" });

      const L = wallR - wallL;
      const kScale = barrierType === "infinite" ? levelN * Math.PI : Math.max(2.3, levelN * Math.PI * 0.82);
      const kappa = barrierType === "infinite" ? 10 : Math.max(0.018, 0.048 - levelN * 0.008);
      const delta = (levelN * Math.PI - kScale) / 2;
      const amp = 44;

      const pts = [];
      for (let px = 64; px <= 576; px += 4) {
        let val = 0;
        if (px < wallL) {
          if (barrierType === "finite") {
            val = Math.sin(delta) * Math.exp(-kappa * (wallL - px));
          }
        } else if (px > wallR) {
          if (barrierType === "finite") {
            val = (levelN % 2 ? 1 : -1) * Math.sin(delta) * Math.exp(-kappa * (px - wallR));
          }
        } else {
          const u = (px - wallL) / L;
          if (barrierType === "infinite") {
            val = Math.sin(levelN * Math.PI * u);
          } else {
            val = Math.sin(kScale * u + delta);
          }
        }
        const yOff = showProb ? -val * val * amp * 1.15 : -val * amp;
        pts.push([px, midY + yOff]);
      }

      if (showProb) {
        ctx.shape(layer, "path", { d: pathFromPoints([[64, midY], ...pts, [576, midY]]) + " Z", fill: "rgba(124, 58, 237, 0.25)" });
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: showProb ? "#7c3aed" : "#0284c7", "stroke-width": 3.5 });

      ctx.shape(
        layer,
        "text",
        { x: 320, y: 56, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--ink)" },
        barrierType === "infinite" ? "Infinite Well: ψ = 0 at walls" : "Finite Well: Quantum Tunneling Tails!",
      );

      ctx.status(`Level n = ${levelN}: ${levelN - 1} interior nodes! Notice tunneling tails leak into finite walls.`);
      addReadout(ctx, [
        ["Quantum Number", `n = ${levelN}`],
        ["Barrier Height", barrierType === "infinite" ? "V₀ = ∞" : "Finite V₀", "#7c3aed"],
        ["Energy Ratio", `E_${levelN} ∝ ${levelN * levelN} E₁`],
        ["Plotting", showProb ? "|ψ(x)|² Density" : "ψ(x) Wavefunction"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "n=1" },
          { value: "2", label: "n=2" },
          { value: "3", label: "n=3" },
          { value: "4", label: "n=4" },
        ],
        String(levelN),
        (v) => {
          levelN = Number(v);
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Infinite ↔ Finite", () => {
        barrierType = barrierType === "finite" ? "infinite" : "finite";
        ctx.sfx.whoosh();
        render();
      }, { className: "phys-btn-sky" }),
      ctx.btn("ψ(x) ↔ |ψ(x)|²", () => {
        showProb = !showProb;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 12. PhD: General Relativity Schwarzschild Orbit & Lensing
  function mountGrLensing(ctx) {
    const svg = ctx.svg("Gravitational lensing of photon geodesics past a massive Schwarzschild star", "0 0 640 400");
    ctx.stage.append(svg);

    let impactB = 3.2; // in Schwarzschild radii R_s (range 1.8 .. 6.5)
    const starX = 330;
    const starY = 230;
    const rsPx = 22;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bToY = (b) => clamp(starY - b * rsPx, 52, starY - 1.6 * rsPx);
    const yToB = (py) => clamp(Math.round(((starY - py) / rsPx) * 10) / 10, 1.8, 6.5);

    const photonHandle = ctx.handle(handleLayer, 88, bToY(impactB), {
      color: "#eab308",
      r: 13,
      label: "γ",
      pulse: true,
      attrs: { "aria-label": "Drag incoming photon impact parameter b" },
      onDrag: {
        onMove: (_, py) => {
          impactB = yToB(py);
          ctx.sfx.tone(300 + (7 - impactB) * 55, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();

      // Photon sphere r = 1.5 R_s (critical capture b_crit = 2.598 R_s)
      const bCrit = 2.598;
      const captured = impactB <= bCrit;

      ctx.shape(layer, "circle", { cx: starX, cy: starY, r: 1.5 * rsPx, fill: "none", stroke: "#eab308", "stroke-width": 2, "stroke-dasharray": "4 4" });
      ctx.shape(layer, "circle", { cx: starX, cy: starY, r: rsPx, fill: "#0f172a", stroke: "#f97316", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: starX, y: starY + rsPx + 24, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, "Event Horizon R_s");

      // Incoming horizontal reference ray
      const startY = bToY(impactB);
      ctx.shape(layer, "line", { x1: 88, y1: startY, x2: 560, y2: startY, stroke: "var(--line-strong)", "stroke-width": 1.5, "stroke-dasharray": "5 5" });

      // Geodesic deflection angle (GR weak-field + strong-field boost near 2.6 R_s)
      const deflRad = captured
        ? 2.8
        : 2 / impactB + (15 * Math.PI) / (16 * impactB * impactB) + 0.35 / Math.max(0.25, impactB - bCrit);
      const pts = [];
      for (let i = 0; i <= 70; i++) {
        const u = i / 70;
        if (captured && u > 0.56) {
          const ang = (u - 0.56) * 8.5;
          const rad = (1.5 - (u - 0.56) * 1.1) * rsPx;
          pts.push([starX - rad * Math.sin(ang), starY - rad * Math.cos(ang)]);
        } else {
          const px = 88 + u * 490;
          const relX = (px - starX) / 90;
          const bend = relX > 0 ? Math.min(130, Math.tan(Math.min(1.2, deflRad * 0.55)) * (px - starX)) : 0;
          const smoothCurve = 12 * Math.exp(-relX * relX);
          pts.push([clamp(px, 40, 598), clamp(startY + bend + smoothCurve * (1 / impactB) * 2, 42, 360)]);
        }
      }

      ctx.shape(layer, "path", {
        d: pathFromPoints(pts),
        fill: "none",
        stroke: captured ? "#dc2626" : "#eab308",
        "stroke-width": 4,
      });

      moveHandle(photonHandle, 88, startY);

      const deg = (deflRad * 180) / Math.PI;
      ctx.status(
        captured
          ? "Inside critical b = 2.60 R_s! Spacetime curvature traps the photon at the photon sphere!"
          : `Light bends ${fmt(deg, 1)}° around curved spacetime — drag γ closer to test capture!`,
        captured ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Impact Parameter (b)", `${fmt(impactB, 1)} R_s`, "#eab308"],
        ["Critical Capture", "2.60 R_s (Photon Sphere)"],
        ["Deflection Angle", captured ? "Captured!" : `${fmt(deg, 1)}°`, captured ? "#dc2626" : "#0f6e56"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Grazing (b = 2.8 R_s)", () => {
        impactB = 2.8;
        ctx.sfx.chime();
        render();
      }, { className: "phys-btn-amber" }),
      ctx.btn("Capture (b = 2.2 R_s)", () => {
        impactB = 2.2;
        ctx.sfx.boing();
        render();
      }, { className: "phys-btn-coral" }),
      ctx.btn("Weak Field (b = 5.5 R_s)", () => {
        impactB = 5.5;
        ctx.sfx.pop();
        render();
      }, { className: "phys-btn-sky" }),
    ]);

    render();
  }

  const chapters = [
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
      id: "collisions-lab",
      tier: "7-12",
      icon: "💥",
      title: "Elastic & Inelastic Collisions",
      prompt: "Toggle Elastic bounce vs Sticky crash and verify momentum p stays conserved!",
      speech: {
        en: "Collide the two carts! Total momentum always stays constant, even in sticky crashes!",
        fr: "Fais entrer les deux chariots en collision ! La quantité de mouvement totale reste toujours conservée !",
        zh: "让两辆小车相撞！不管是弹性还是粘性碰撞，总动量始终守恒！",
        yue: "畀兩架小車撞埋一齊！無論彈開定黐住，總動量永遠守恆！",
      },
      biggerIdea: {
        summary: "In an isolated collision with no outside push, total momentum p = m₁v₁ + m₂v₂ is ALWAYS conserved. Elastic bounces also preserve kinetic energy, while sticky crashes turn some kinetic energy into heat and sound.",
        formula: "p_before = p_after · Elastic: KE_before = KE_after",
        note: "Notice a light cart bouncing off a heavy cart rebounds backward!",
      },
      mount: (ctx) => mountCollisions(wrapCtx(ctx)),
    },
    {
      id: "energy-skate-track",
      tier: "7-12",
      icon: "🛹",
      title: "Energy Skate Track",
      prompt: "Drag the skater up the U-track and tap ▶ Ride to watch PE ↔ KE ↔ Thermal bars!",
      speech: {
        en: "Drag the skater high on the track and ride to watch potential energy trade into kinetic energy!",
        fr: "Place le skateur en haut de la rampe et regarde l’énergie potentielle se transformer en énergie cinétique !",
        zh: "把滑板手拖到U形槽高处再出发，看看势能和动能怎样来回转换！",
        yue: "將滑板手拖上U形道高處再出發，睇下勢能同動能點樣互相轉換！",
      },
      biggerIdea: {
        summary: "At the highest point, speed is zero and all energy is Potential (mgh). At the bottom, speed peaks and energy is Kinetic (½mv²). Friction turns motion smoothly into Thermal heat.",
        formula: "E_total = mgh + ½mv² + E_thermal = constant",
        note: "Without friction, the skater climbs back to the exact same height on the opposite wall.",
      },
      mount: (ctx) => mountEnergySkate(wrapCtx(ctx)),
    },
    {
      id: "thin-lens-optics",
      tier: "hs",
      icon: "🔍",
      title: "Thin Lens & Refraction Ray Bench",
      prompt: "Drag the candle across focal point F to flip between real upside-down and virtual magnified images!",
      speech: {
        en: "Slide the candle across the focal point to switch between a real upside-down image and a virtual magnifier!",
        fr: "Déplace la bougie devant le foyer pour passer d’une image réelle inversée à une loupe virtuelle !",
        zh: "拖动蜡烛跨过焦点，观察实像倒立和放大镜虚像正立的神奇切换！",
        yue: "拖動蠟燭跨過焦點，睇下倒立實像同放大鏡正立虛像點樣切換！",
      },
      biggerIdea: {
        summary: "Two simple rays tell the whole story: a ray parallel to the axis bends through focal point F', while a ray through the lens center goes straight. Inside F, rays diverge so your brain traces them backward to a giant upright virtual image!",
        formula: "1/f = 1/u + 1/v · Magnification M = −v / u",
        note: "Cameras and eyes use real images (u > f); magnifying glasses work inside f (u < f).",
      },
      mount: (ctx) => mountThinLens(wrapCtx(ctx)),
    },
    {
      id: "ideal-gas-carnot",
      tier: "hs",
      icon: "🔥",
      title: "Ideal Gas Piston & Carnot Cycle",
      prompt: "Drag the piston to squeeze the gas molecules and watch P, V, T dance on the P–V diagram!",
      speech: {
        en: "Squeeze the piston! Watch faster molecules raise pressure and heat up during adiabatic compression!",
        fr: "Pousse le piston ! Regarde les molécules accélérer et la pression grimper sur le diagramme P–V !",
        zh: "推拉活塞压缩气体，看看分子运动速度和压强体积温度曲线怎样变化！",
        yue: "推拉活塞壓縮氣體，睇下分子速度同埋壓力體積溫度曲線點樣變化！",
      },
      biggerIdea: {
        summary: "Temperature measures average molecular kinetic energy, while pressure counts how hard and often molecules bounce off the walls. Squeezing faster than heat can escape (adiabatic) warms the gas directly!",
        formula: "PV = nRT · Adiabatic: P V^γ = constant (γ = 5/3)",
        note: "Carnot heat engines alternate isothermal and adiabatic strokes to convert heat into work at maximum efficiency.",
      },
      mount: (ctx) => mountIdealGas(wrapCtx(ctx)),
    },
    {
      id: "em-dipole-field",
      tier: "ug",
      icon: "⚡",
      title: "E&M Electric Field & Lorentz Force",
      prompt: "Drag the test charge around the +Q / −Q dipole to map electric field vectors and force!",
      speech: {
        en: "Drag the test charge between positive and negative charges to see the electric field and force vector!",
        fr: "Déplace la charge test autour du dipôle pour observer les vecteurs de champ électrique et de force !",
        zh: "在正负电荷组成的偶极子周围拖动试探电荷，观察电场线和库仑力方向！",
        yue: "喺正負電荷組成嘅偶極子周圍拖動試探電荷，觀察電場同庫侖力方向！",
      },
      biggerIdea: {
        summary: "Electric field lines burst out from +Q and sink into −Q. Flipping the test charge from +q to −q reverses the force vector F = qE while leaving the underlying field E unchanged.",
        formula: "E = ∑ (k qᵢ / rᵢ²) r̂ᵢ · Force F = q E",
        note: "Notice the field is strongest right along the bridge between +Q and −Q.",
      },
      mount: (ctx) => mountElectricField(wrapCtx(ctx)),
    },
    {
      id: "standing-double-slit",
      tier: "ug",
      icon: "🌊",
      title: "Standing Waves & Double-Slit Interference",
      prompt: "Drag slit spacing d to shift bright/dark fringes, or switch to vibrating string harmonics!",
      speech: {
        en: "Drag the slit spacing to squeeze interference fringes together, or switch to standing wave harmonics!",
        fr: "Modifie l’écartement des fentes pour resserrer les franges d’interférence ou passe aux harmoniques !",
        zh: "拖动双缝间距观察明暗干涉条纹变化，或切换到驻波谐波模式！",
        yue: "拖動雙縫間距觀察明暗干涉條紋變化，或者切換去駐波諧波模式！",
      },
      biggerIdea: {
        summary: "When waves from two slits arrive in step (path difference mλ), they reinforce into bright peaks; half a wavelength out of step cancels to darkness! On a guitar string, reflections form stationary nodes.",
        formula: "Double slit: d sin θ = mλ · String: L = n (λ / 2)",
        note: "Thomas Young's 1801 double-slit experiment proved light behaves as a wave.",
      },
      mount: (ctx) => mountWavesInterference(wrapCtx(ctx)),
    },
    {
      id: "relativity-minkowski",
      tier: "ms",
      icon: "🚀",
      title: "Special Relativity Light Clock & Minkowski Cone",
      prompt: "Slide rocket speed v/c toward 0.9c — watch Minkowski axes scissor and the moving clock slow!",
      speech: {
        en: "Slide the rocket velocity close to light speed to tilt spacetime axes and slow down the moving light clock!",
        fr: "Fais glisser la vitesse vers celle de la lumière pour incliner les axes de Minkowski et ralentir l’horloge !",
        zh: "把火箭速度滑向光速，看看闵可夫斯基时空轴如何倾斜，运动时钟如何变慢！",
        yue: "將火箭速度推近光速，睇下閔可夫斯基時空軸點樣傾斜，移動時鐘點樣變慢！",
      },
      biggerIdea: {
        summary: "Because light ALWAYS travels at speed c for every observer, a photon bouncing inside a fast rocket travels a longer diagonal path — forcing the moving clock to tick slower by the Lorentz factor γ!",
        formula: "γ = 1 / √(1 − v²/c²) · Δt_moving = Δτ / γ",
        note: "GPS satellites must correct for both Special Relativity and General Relativity every day!",
      },
      mount: (ctx) => mountRelativity(wrapCtx(ctx)),
    },
    {
      id: "lagrangian-action",
      tier: "ms",
      icon: "🎯",
      title: "Lagrangian Least Action Path",
      prompt: "Drag the middle knot δy to bend the trajectory — prove the true parabola minimizes Action S!",
      speech: {
        en: "Bend the trajectory knot and discover why nature always chooses the exact path of least action!",
        fr: "Courbe la trajectoire et vérifie que la vraie parabole minimise toujours l’action !",
        zh: "上下弯曲抛出小球的轨迹，验证自然界总是选择作用量最小的真实抛物线！",
        yue: "上下屈曲拋物線軌跡，驗證大自然點樣永遠揀作用量最細嘅真實路徑！",
      },
      biggerIdea: {
        summary: "Instead of pushing forward step by step with F = ma, Lagrangian mechanics evaluates the whole path using Action S = ∫(T − V)dt. Every perturbed path raises S above the true Euler-Lagrange parabola!",
        formula: "S = ∫ (T − V) dt · δS = 0 ⇒ d/dt(∂L/∂q̇) − ∂L/∂q = 0",
        note: "Least Action generalizes effortlessly from mechanics to electromagnetism and quantum path integrals.",
      },
      mount: (ctx) => mountLagrangianAction(wrapCtx(ctx)),
    },
    {
      id: "quantum-potential-well",
      tier: "phd",
      icon: "📦",
      title: "Quantum Infinite/Finite Potential Well",
      prompt: "Tune energy level n = 1..4 and switch Finite vs Infinite walls to inspect tunneling tails!",
      speech: {
        en: "Switch energy levels and finite walls to see quantized standing waves and quantum tunneling tails!",
        fr: "Change le niveau d’énergie et la hauteur des parois pour voir les queues d’effet tunnel quantique !",
        zh: "切换量子能级和有限势垒高度，观察驻波波函数和量子隧穿尾巴！",
        yue: "切換量子能級同有限勢壘高度，觀察駐波波函數同量子隧穿尾巴！",
      },
      biggerIdea: {
        summary: "Confining a quantum particle quantizes its allowed wavelengths and energies (Eₙ ∝ n²). When barrier walls are finite instead of infinite, ψ(x) decays exponentially inside the classically forbidden wall — enabling quantum tunneling!",
        formula: "−(ℏ²/2m) ψ'' + V(x)ψ = Eψ · Tunneling ψ(x) ~ e^(−κx)",
        note: "Scanning tunneling microscopes and flash memory SSDs rely on this exact exponential tail.",
      },
      mount: (ctx) => mountQuantumWell(wrapCtx(ctx)),
    },
    {
      id: "gr-schwarzschild-lensing",
      tier: "phd",
      icon: "🌌",
      title: "General Relativity Schwarzschild Orbit & Lensing",
      prompt: "Drag photon impact parameter b toward the 1.5 R_s photon sphere to watch spacetime bend light!",
      speech: {
        en: "Drag the incoming photon closer to the black hole and watch curved spacetime bend or capture light!",
        fr: "Rapproche le photon du trou noir pour voir l’espace-temps courbé dévier ou capturer la lumière !",
        zh: "把入射光子拖向黑洞，看看弯曲时空怎样偏折光线甚至把它捕获在光子球里！",
        yue: "將入射光子拖近黑洞，睇下彎曲時空點樣屈曲光線甚至將佢捉入光子球！",
      },
      biggerIdea: {
        summary: "In Einstein's Schwarzschild metric, mass curves spacetime geometry itself. Photons follow null geodesics, deflecting twice as much as Newtonian predictions and spiraling into capture inside impact parameter b_crit = (3√3 / 2) R_s ≈ 2.60 R_s!",
        formula: "ds² = −(1 − R_s/r)c²dt² + (1 − R_s/r)⁻¹dr² + r²dΩ² · Δφ ≈ 2R_s / b",
        note: "Eddington's 1919 eclipse measurement of bent starlight made General Relativity famous worldwide.",
      },
      mount: (ctx) => mountGrLensing(wrapCtx(ctx)),
    },
  ];

  S.create({
    id: "physics",
    title: "Physics · Motion Lab",
    icon: "🛷",
    subtitle: "From sledding ramps to relativity cones & quantum wells.",
    help: "Tilt ramps, balance seesaws, crash carts, bend starlight near black holes, and test least action across 12 hands-on chapters from Ages 3–6 to PhD.",
    chapters,
  });
})();
