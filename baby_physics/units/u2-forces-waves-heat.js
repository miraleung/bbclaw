/* Unit 2 (Ages 7–12): Forces, Waves, Heat & Lenses (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyPhysKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout } = K;

  // 2.1: Newton's F = ma Cart
  function mountNewtonCart(ctx) {
    const svg = ctx.svg("Cart on horizontal track with draggable push force F and selectable mass m", "0 0 640 400");
    ctx.stage.append(svg);

    let forceN = 12; // -20 .. 20
    let massKg = 3; // 1, 2, 3, 4
    let posM = 2.0; // 0 .. 10 m
    let vel = 0;
    let running = false;
    let rafId = null;
    let lastTs = 0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const mToPx = (m) => 84 + (m / 10) * 472;
    const fHandle = ctx.handle(handleLayer, mToPx(posM) + forceN * 4, 212, {
      color: "#0f6e56",
      r: 13,
      hitR: 26,
      label: "F",
      pulse: true,
      attrs: { "aria-label": "Drag force arrow tip left or right" },
      onDrag: {
        onMove: (px) => {
          const cx = mToPx(posM);
          forceN = clamp(Math.round((px - cx) / 4), -20, 20);
          ctx.sfx.tone(240 + Math.abs(forceN) * 10, 0.04);
          render();
        },
      },
    });

    function tick(now) {
      if (!lastTs) lastTs = now;
      const dt = Math.min((now - lastTs) / 1000, 0.04);
      lastTs = now;
      if (running) {
        const a = forceN / massKg;
        vel += a * dt;
        posM += vel * dt;
        if (posM >= 10) {
          posM = 10;
          vel = 0;
          running = false;
          ctx.sfx.win();
        } else if (posM <= 0) {
          posM = 0;
          vel = 0;
          running = false;
          ctx.sfx.boing();
        }
      }
      render();
      if (running) rafId = requestAnimationFrame(tick);
      else rafId = null;
    }

    function render() {
      layer.replaceChildren();
      const a = forceN / massKg;
      const cx = mToPx(posM);

      // Track
      ctx.shape(layer, "line", { x1: 68, y1: 268, x2: 572, y2: 268, stroke: "var(--phys-svg-ink)", "stroke-width": 4 });
      for (let m = 0; m <= 10; m += 2) {
        const tx = mToPx(m);
        ctx.shape(layer, "line", { x1: tx, y1: 268, x2: tx, y2: 278, stroke: "var(--phys-svg-muted)", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: tx, y: 294, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--phys-svg-muted)" }, `${m}m`);
      }

      // Cart & stacked crates
      ctx.shape(layer, "rect", { x: cx - 34, y: 220, width: 68, height: 34, rx: 8, fill: "var(--phys-svg-blue)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "circle", { cx: cx - 20, cy: 260, r: 8, fill: "var(--phys-svg-ink)" });
      ctx.shape(layer, "circle", { cx: cx + 20, cy: 260, r: 8, fill: "var(--phys-svg-ink)" });
      for (let i = 0; i < massKg; i++) {
        ctx.shape(layer, "rect", {
          x: cx - 22,
          y: 196 - i * 22,
          width: 44,
          height: 20,
          rx: 5,
          fill: "var(--phys-svg-amber)",
          stroke: "var(--phys-svg-ink)",
          "stroke-width": 1.6,
        });
      }
      ctx.shape(layer, "text", { x: cx, y: 242, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, `${massKg} kg`);

      // Force arrow
      const fx = clamp(cx + forceN * 4, 48, 592);
      if (Math.abs(forceN) >= 1) {
        drawArrow(ctx, layer, cx, 212, fx, 212, forceN > 0 ? "var(--phys-svg-green)" : "var(--phys-svg-coral)", { width: 4.5 });
      }
      callout(ctx, layer, 320, 74, `a = F / m = ${fmt(forceN, 0)} / ${massKg} = ${fmt(a, 2)} m/s²`, {
        color: "var(--phys-svg-green)",
        fontSize: 13.5,
      });

      moveHandle(fHandle, fx, 212, forceN >= 0 ? "#0f6e56" : "#be123c");

      ctx.status("Drag the F handle to change push force, add crates, and tap ▶ Push Cart!");
      addReadout(ctx, [
        ["Net Force (F)", `${forceN > 0 ? "+" : ""}${forceN} N`, forceN >= 0 ? "var(--phys-svg-green)" : "var(--phys-svg-coral)"],
        ["Total Mass (m)", `${massKg} kg`],
        ["Acceleration (a)", `${fmt(a, 2)} m/s²`, "var(--phys-svg-blue)"],
        ["Speed (v)", `${fmt(vel, 2)} m/s`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "1 kg" },
          { value: "2", label: "2 kg" },
          { value: "3", label: "3 kg" },
          { value: "4", label: "4 kg" },
        ],
        String(massKg),
        (v) => {
          massKg = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("▶ Push Cart", () => {
        if (posM >= 9.9 || posM <= 0.1) {
          posM = 2.0;
          vel = 0;
        }
        running = !running;
        if (running && !rafId) {
          lastTs = 0;
          ctx.sfx.whoosh();
          rafId = requestAnimationFrame(tick);
        }
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        posM = 2.0;
        vel = 0;
        forceN = 12;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 2.2: Friction vs Ice Braking
  function mountFrictionIce(ctx) {
    const svg = ctx.svg("Crate sliding to a stop on ice, wood, or asphalt showing heat generated", "0 0 640 400");
    ctx.stage.append(svg);

    let v0 = 6.0; // 2..10 m/s
    let surface = "ice";
    let posM = 0;
    let vel = v0;
    let heatPct = 0;
    let running = false;
    let rafId = null;
    let lastTs = 0;

    const surfaces = {
      ice: { label: "Ice (μ=0.08)", mu: 0.08, color: "#38bdf8" },
      wood: { label: "Wood (μ=0.28)", mu: 0.28, color: "#d97706" },
      asphalt: { label: "Asphalt (μ=0.65)", mu: 0.65, color: "#475569" },
    };

    const g = 9.8;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const vToPx = (v) => 110 + (v / 10) * 160;
    const vHandle = ctx.handle(handleLayer, vToPx(v0), 192, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "v₀",
      pulse: true,
      attrs: { "aria-label": "Drag launch velocity arrow" },
      onDrag: {
        onMove: (px) => {
          running = false;
          if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
          v0 = clamp(Math.round(((px - 110) / 160) * 10 * 2) / 2, 2.0, 10.0);
          posM = 0;
          vel = v0;
          heatPct = 0;
          ctx.sfx.tone(220 + v0 * 28, 0.04);
          render();
        },
      },
    });

    function tick(now) {
      if (!lastTs) lastTs = now;
      const dt = Math.min((now - lastTs) / 1000, 0.04);
      lastTs = now;
      if (running) {
        const decel = surfaces[surface].mu * g;
        const nextV = Math.max(0, vel - decel * dt);
        posM += 0.5 * (vel + nextV) * dt;
        vel = nextV;
        heatPct = clamp(100 * (1 - (vel * vel) / (v0 * v0)), 0, 100);
        if (vel <= 0.01) {
          vel = 0;
          heatPct = 100;
          running = false;
          ctx.sfx.chime();
        }
      }
      render();
      if (running) rafId = requestAnimationFrame(tick);
      else rafId = null;
    }

    function render() {
      layer.replaceChildren();
      const surf = surfaces[surface];
      const stopDist = (v0 * v0) / (2 * surf.mu * g);
      const maxScale = 28; // meters on 480px track
      const cx = clamp(96 + (posM / maxScale) * 460, 96, 560);

      // Road strip
      ctx.shape(layer, "rect", { x: 64, y: 262, width: 512, height: 26, rx: 8, fill: surf.color });
      ctx.shape(layer, "rect", { x: cx - 26, y: 214, width: 52, height: 48, rx: 8, fill: "var(--phys-svg-amber)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: cx, y: 243, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, `${fmt(vel, 1)}m/s`);

      // Friction arrow opposing motion
      if (vel > 0.05) {
        drawArrow(ctx, layer, cx - 28, 244, cx - 28 - surf.mu * 60, 244, "var(--phys-svg-coral)", { width: 3.5 });
      }

      // Heat bar at top
      ctx.shape(layer, "rect", { x: 96, y: 74, width: 448, height: 34, rx: 10, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 1.8 });
      ctx.shape(layer, "rect", { x: 102, y: 80, width: (436 * heatPct) / 100, height: 22, rx: 7, fill: "var(--phys-svg-coral)", opacity: 0.78 });
      ctx.shape(layer, "text", { x: 320, y: 96, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Friction Heat Generated: ${Math.round(heatPct)}%`);

      moveHandle(vHandle, running ? cx + vel * 12 : vToPx(v0), 192);

      ctx.status(`Stopping distance d = v₀²/(2μg) = ${fmt(stopDist, 1)} m on ${surf.label}!`);
      addReadout(ctx, [
        ["Surface", surf.label],
        ["Launch Speed v₀", `${fmt(v0, 1)} m/s`],
        ["Predicted Stop d", `${fmt(stopDist, 1)} m`, "var(--phys-svg-blue)"],
        ["Kinetic → Heat", `${Math.round(heatPct)}%`, "var(--phys-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "ice", label: "🧊 Ice" },
          { value: "wood", label: "🪵 Wood" },
          { value: "asphalt", label: "🛣️ Asphalt" },
        ],
        surface,
        (v) => {
          surface = v;
          running = false;
          if (rafId) cancelAnimationFrame(rafId);
          rafId = null;
          posM = 0;
          vel = v0;
          heatPct = 0;
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("▶ Launch Crate", () => {
        posM = 0;
        vel = v0;
        heatPct = 0;
        running = true;
        lastTs = 0;
        ctx.sfx.whoosh();
        if (!rafId) rafId = requestAnimationFrame(tick);
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        posM = 0;
        vel = v0;
        heatPct = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 2.3 (Preserved): Elastic & Inelastic Collisions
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
    const handleLayer = ctx.shape(svg, "g", {});
    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    function postVelocities() {
      const e = elastic ? 1 : 0;
      const v1 = ((m1 - e * m2) * u1 + (1 + e) * m2 * u2) / (m1 + m2);
      const v2 = ((m2 - e * m1) * u2 + (1 + e) * m1 * u1) / (m1 + m2);
      return [v1, v2];
    }

    const tHit = 1.1;

    function positionsAt(sec) {
      const [v1, v2] = postVelocities();
      if (sec <= tHit) {
        return [320 - 24 - u1 * 36 * (tHit - sec), 320 + 24 - u2 * 36 * (tHit - sec), u1, u2];
      }
      const dt = sec - tHit;
      return [320 - 24 + v1 * 36 * dt, 320 + 24 + v2 * 36 * dt, v1, v2];
    }

    const speedHandle = ctx.handle(handleLayer, 140 + u1 * 18, 282, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "u₁",
      pulse: true,
      attrs: { "aria-label": "Drag blue cart initial speed u1" },
      onDrag: {
        onMove: (px) => {
          if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
          playing = false;
          t = 0;
          u1 = clamp(Math.round(((px - 140) / 18) * 2) / 2, 1.5, 6.0);
          ctx.sfx.tone(240 + u1 * 35, 0.04);
          render();
        },
      },
    });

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

      ctx.shape(layer, "line", { x1: 48, y1: 230, x2: 592, y2: 230, stroke: "var(--phys-svg-ink)", "stroke-width": 4 });

      const w1 = 42 + m1 * 7;
      const w2 = 42 + m2 * 7;
      ctx.shape(layer, "rect", { x: x1 - w1 / 2, y: 174, width: w1, height: 48, rx: 10, fill: "var(--phys-svg-blue)", stroke: "var(--phys-svg-panel)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: x1, y: 204, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, `${m1}kg`);

      ctx.shape(layer, "rect", { x: x2 - w2 / 2, y: 174, width: w2, height: 48, rx: 10, fill: "var(--phys-svg-amber)", stroke: "var(--phys-svg-panel)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: x2, y: 204, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, `${m2}kg`);

      ctx.shape(layer, "text", { x: clamp(x1, 70, 560), y: 158, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--phys-svg-blue)" }, `v₁=${fmt(curV1)}m/s`);
      ctx.shape(layer, "text", { x: clamp(x2, 70, 560), y: 158, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--phys-svg-amber)" }, `v₂=${fmt(curV2)}m/s`);

      const pInit = m1 * u1 + m2 * u2;
      const keInit = 0.5 * m1 * u1 * u1 + 0.5 * m2 * u2 * u2;
      const [vf1, vf2] = postVelocities();
      const pFinal = m1 * vf1 + m2 * vf2;
      const keFinal = 0.5 * m1 * vf1 * vf1 + 0.5 * m2 * vf2 * vf2;

      ctx.shape(layer, "rect", { x: 48, y: 50, width: 258, height: 54, rx: 14, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 177, y: 73, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-green)" }, `p = ${fmt(pInit, 1)} → ${fmt(pFinal, 1)} kg·m/s`);
      ctx.shape(layer, "text", { x: 177, y: 92, "text-anchor": "middle", "font-size": 11, fill: "var(--phys-svg-muted)" }, "Momentum always conserved!");

      ctx.shape(layer, "rect", { x: 334, y: 50, width: 258, height: 54, rx: 14, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 463, y: 73, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: elastic ? "var(--phys-svg-green)" : "var(--phys-svg-coral)" }, `KE = ${fmt(keInit, 1)} → ${fmt(keFinal, 1)} J`);
      ctx.shape(layer, "text", { x: 463, y: 92, "text-anchor": "middle", "font-size": 11, fill: "var(--phys-svg-muted)" }, elastic ? "Elastic: KE conserved!" : "Sticky: KE lost to heat!");

      // Speed slider rail
      ctx.shape(layer, "line", { x1: 167, y1: 282, x2: 248, y2: 282, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 208, y: 312, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Slide u₁ = ${fmt(u1, 1)} m/s`);
      moveHandle(speedHandle, 140 + u1 * 18, 282);

      if (!playing) {
        ctx.status(t > tHit ? (elastic ? "Bounced cleanly! Both p and KE stayed equal." : "Stuck together! Momentum p held, while KE turned into heat.") : "Choose Elastic vs Sticky and tap ▶ Collide!");
      }
      addReadout(ctx, [
        ["Collision", elastic ? "Elastic (e = 1)" : "Sticky Inelastic (e = 0)"],
        ["Momentum p", `${fmt(pInit)} = ${fmt(pFinal)}`, "var(--phys-svg-green)"],
        ["Kinetic Energy", `${fmt(keInit)} J → ${fmt(keFinal)} J`, elastic ? "var(--phys-svg-green)" : "var(--phys-svg-coral)"],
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

  // 2.4: Pulley Mechanical Advantage
  function mountPulleyAdvantage(ctx) {
    const svg = ctx.svg("Pulley system lifting a heavy crate with selectable rope strands", "0 0 640 400");
    ctx.stage.append(svg);

    let ropes = 2; // 1, 2, 3, 4
    let liftH = 0.4; // 0 .. 1.0 m
    const weightN = 120;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pullY = () => 130 + liftH * 140;
    const ropeHandle = ctx.handle(handleLayer, 440, pullY(), {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "↓",
      pulse: true,
      attrs: { "aria-label": "Pull rope handle down to lift treasure crate" },
      onDrag: {
        onMove: (_, py) => {
          liftH = clamp(Math.round(((py - 130) / 140) * 20) / 20, 0, 1.0);
          ctx.sfx.tone(220 + liftH * 180, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const forceN = weightN / ropes;
      const ropePulled = liftH * ropes;
      const crateY = 265 - liftH * 95;

      // Overhead beam
      ctx.shape(layer, "rect", { x: 110, y: 42, width: 420, height: 18, rx: 6, fill: "var(--phys-svg-ink)" });
      // Top pulley wheel
      ctx.shape(layer, "circle", { cx: 260, cy: 84, r: 22, fill: "var(--phys-svg-panel-alt)", stroke: "var(--phys-svg-blue)", "stroke-width": 4 });

      // Supporting rope strands
      for (let i = 0; i < ropes; i++) {
        const rx = 240 + (i - (ropes - 1) / 2) * 16;
        ctx.shape(layer, "line", { x1: rx, y1: 84, x2: rx, y2: crateY - 22, stroke: "var(--phys-svg-amber)", "stroke-width": 3.5 });
      }
      if (ropes > 1) {
        ctx.shape(layer, "circle", { cx: 260, cy: crateY - 22, r: 16, fill: "var(--phys-svg-panel-alt)", stroke: "var(--phys-svg-green)", "stroke-width": 3.5 });
      }

      // Pull strand to right
      const py = pullY();
      ctx.shape(layer, "line", { x1: 280, y1: 78, x2: 440, y2: py, stroke: "var(--phys-svg-amber)", "stroke-width": 3.5 });

      // Crate
      ctx.shape(layer, "rect", { x: 215, y: crateY, width: 90, height: 56, rx: 10, fill: "var(--phys-svg-blue)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 260, y: crateY + 34, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, `${weightN} N`);

      moveHandle(ropeHandle, 440, py);

      ctx.status(`${ropes} supporting ropes cut pull force to ${fmt(forceN, 0)} N, while you pull ${fmt(ropePulled, 2)} m of rope!`);
      addReadout(ctx, [
        ["Supporting Ropes", `${ropes}× Advantage`],
        ["Pull Force Needed", `${fmt(forceN, 1)} N`, "var(--phys-svg-green)"],
        ["Rope Pulled", `${fmt(ropePulled, 2)} m`, "var(--phys-svg-amber)"],
        ["Work Done (F·d)", `${fmt(forceN * ropePulled, 1)} J`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "1 Rope" },
          { value: "2", label: "2 Ropes" },
          { value: "3", label: "3 Ropes" },
          { value: "4", label: "4 Ropes" },
        ],
        String(ropes),
        (v) => {
          ropes = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("↺ Lower Crate", () => {
        liftH = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 2.5: Hooke's Spring Stretch
  function mountHookeSpring(ctx) {
    const svg = ctx.svg("Vertical Hooke spring with draggable mass and force-extension graph", "0 0 640 400");
    ctx.stage.append(svg);

    let k = 40; // N/m (20, 40, 80)
    let stretchX = 1.2; // m [-1.5 .. 2.0]
    let vel = 0;
    let oscillating = false;
    let rafId = null;
    let lastTs = 0;

    const eqY = 175;
    const pxPerM = 62;
    const massKg = 2.0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const bobHandle = ctx.handle(handleLayer, 190, eqY + stretchX * pxPerM, {
      color: "#6d28d9",
      r: 14,
      hitR: 26,
      label: "↕",
      pulse: true,
      attrs: { "aria-label": "Drag mass up or down to stretch or compress spring" },
      onDrag: {
        onMove: (_, py) => {
          oscillating = false;
          if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
          stretchX = clamp(Math.round(((py - eqY) / pxPerM) * 20) / 20, -1.2, 2.0);
          vel = 0;
          ctx.sfx.tone(240 + Math.abs(stretchX) * 110, 0.04);
          render();
        },
      },
    });

    function tick(now) {
      if (!lastTs) lastTs = now;
      const dt = Math.min((now - lastTs) / 1000, 0.03);
      lastTs = now;
      if (oscillating) {
        const sub = 4;
        const h = dt / sub;
        for (let i = 0; i < sub; i++) {
          const acc = (-k * stretchX - 0.35 * vel) / massKg;
          vel += acc * h;
          stretchX += vel * h;
        }
      }
      render();
      if (oscillating) rafId = requestAnimationFrame(tick);
      else rafId = null;
    }

    function render() {
      layer.replaceChildren();
      const bobY = eqY + stretchX * pxPerM;
      const force = -k * stretchX;
      const energy = 0.5 * k * stretchX * stretchX;

      // Ceiling & equilibrium dashed line
      ctx.shape(layer, "line", { x1: 110, y1: 48, x2: 270, y2: 48, stroke: "var(--phys-svg-ink)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: 100, y1: eqY, x2: 280, y2: eqY, stroke: "var(--phys-svg-muted)", "stroke-width": 1.5, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "text", { x: 94, y: eqY + 4, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--phys-svg-muted)" }, "x=0");

      // Zig-zag spring coils from y=48 to bobY-20
      const topY = 48;
      const botY = bobY - 20;
      const coils = 10;
      const pts = [[190, topY]];
      for (let i = 1; i < coils; i++) {
        const yy = topY + (i / coils) * (botY - topY);
        pts.push([190 + (i % 2 === 0 ? -18 : 18), yy]);
      }
      pts.push([190, botY]);
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 3.2, "stroke-linejoin": "round" });

      // Mass block & restoring arrow
      ctx.shape(layer, "rect", { x: 162, y: bobY - 20, width: 56, height: 40, rx: 8, fill: "var(--phys-svg-violet)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      if (Math.abs(force) > 2) {
        const ay = clamp(bobY + (force > 0 ? 55 : -55), 60, 360);
        drawArrow(ctx, layer, 242, bobY, 242, ay, "var(--phys-svg-green)", { width: 4 });
      }

      // Right inset: Potential Energy parabola U(x) = 1/2 k x^2
      ctx.shape(layer, "rect", { x: 334, y: 60, width: 256, height: 270, rx: 16, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 462, y: 84, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--phys-svg-ink)" }, "Spring Energy U = ½ k x²");
      const ux = (x) => 462 + x * 46;
      const uy = (u) => clamp(304 - u * 1.35, 96, 306);
      const uPts = [];
      for (let i = -15; i <= 20; i++) {
        const xv = i * 0.1;
        uPts.push([ux(xv), uy(0.5 * k * xv * xv)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(uPts), fill: "none", stroke: "var(--phys-svg-violet)", "stroke-width": 3 });
      ctx.shape(layer, "circle", { cx: ux(stretchX), cy: uy(energy), r: 7, fill: "var(--phys-svg-amber)", stroke: "var(--phys-svg-panel)", "stroke-width": 2 });

      moveHandle(bobHandle, 190, bobY);

      ctx.status(`Stretch x = ${fmt(stretchX, 2)} m → Spring pulls back with F = −kx = ${fmt(force, 1)} N!`);
      addReadout(ctx, [
        ["Stiffness k", `${k} N/m`],
        ["Displacement x", `${fmt(stretchX, 2)} m`],
        ["Spring Force F", `${fmt(force, 1)} N`, "var(--phys-svg-green)"],
        ["Potential Energy", `${fmt(energy, 1)} J`, "var(--phys-svg-violet)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "20", label: "Soft (20)" },
          { value: "40", label: "Med (40)" },
          { value: "80", label: "Stiff (80)" },
        ],
        String(k),
        (v) => {
          k = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("▶ Bounce / Stop", () => {
        oscillating = !oscillating;
        if (oscillating && !rafId) {
          lastTs = 0;
          ctx.sfx.boing();
          rafId = requestAnimationFrame(tick);
        }
      }, { primary: true }),
      ctx.btn("↺ Reset", () => {
        oscillating = false;
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        stretchX = 1.2;
        vel = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 2.6: Wave Crests & Interference
  function mountWaveSuperposition(ctx) {
    const svg = ctx.svg("Two overlapping waves adding constructively or destructively", "0 0 640 400");
    ctx.stage.append(svg);

    let phaseDeg = 0; // 0 .. 360
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pToX = (deg) => 120 + (deg / 360) * 400;
    const phaseHandle = ctx.handle(handleLayer, pToX(phaseDeg), 196, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "φ",
      pulse: true,
      attrs: { "aria-label": "Drag wave 2 phase shift horizontally" },
      onDrag: {
        onMove: (px) => {
          phaseDeg = clamp(Math.round(((px - 120) / 400) * 360 / 15) * 15, 0, 360);
          ctx.sfx.tone(240 + Math.abs(180 - phaseDeg), 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const phi = (phaseDeg * Math.PI) / 180;
      const pts1 = [];
      const pts2 = [];
      const ptsSum = [];
      const y1Base = 96;
      const y2Base = 196;
      const y3Base = 304;

      [y1Base, y2Base, y3Base].forEach((yb) => {
        ctx.shape(layer, "line", { x1: 68, y1: yb, x2: 572, y2: yb, stroke: "var(--phys-svg-grid)", "stroke-width": 1.6 });
      });

      for (let i = 0; i <= 100; i++) {
        const u = i / 100;
        const px = 68 + u * 504;
        const th = u * 4 * Math.PI;
        const v1 = Math.sin(th);
        const v2 = Math.sin(th + phi);
        pts1.push([px, y1Base - v1 * 28]);
        pts2.push([px, y2Base - v2 * 28]);
        ptsSum.push([px, y3Base - (v1 + v2) * 28]);
      }

      ctx.shape(layer, "path", { d: pathFromPoints(pts1), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 3 });
      ctx.shape(layer, "path", { d: pathFromPoints(pts2), fill: "none", stroke: "var(--phys-svg-violet)", "stroke-width": 3 });
      ctx.shape(layer, "path", { d: pathFromPoints(ptsSum), fill: "none", stroke: "var(--phys-svg-green)", "stroke-width": 4.2 });

      ctx.shape(layer, "text", { x: 76, y: 60, "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-blue)" }, "Wave 1");
      ctx.shape(layer, "text", { x: 76, y: 160, "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-violet)" }, `Wave 2 (shift ${phaseDeg}°)`);
      ctx.shape(layer, "text", { x: 76, y: 266, "font-size": 12.5, "font-weight": 900, fill: "var(--phys-svg-green)" }, "Combined y₁ + y₂");

      moveHandle(phaseHandle, pToX(phaseDeg), 196);

      const ampSum = 2 * Math.abs(Math.cos(phi / 2));
      const modeText = ampSum > 1.85 ? "Constructive! Double peak!" : ampSum < 0.25 ? "Destructive! Waves cancel out!" : "Partial Interference";
      ctx.status(`${modeText} Drag φ to 0° (build) or 180° (cancel)!`, ampSum > 1.85 ? "good" : ampSum < 0.25 ? "warn" : "");
      addReadout(ctx, [
        ["Phase Shift φ", `${phaseDeg}°`],
        ["Sum Amplitude", `${fmt(ampSum, 2)} ×`, "var(--phys-svg-green)"],
        ["Interference", modeText],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("In-Phase (0°)", () => { phaseDeg = 0; ctx.sfx.win(); render(); }, { className: "phys-btn-mint" }),
      ctx.btn("Cancel (180°)", () => { phaseDeg = 180; ctx.sfx.boing(); render(); }, { className: "phys-btn-coral" }),
      ctx.btn("90° Shift", () => { phaseDeg = 90; ctx.sfx.pop(); render(); }, { className: "phys-btn-violet" }),
    ]);

    render();
  }

  // 2.7: Thermal Conduction Particles
  function mountThermalConduction(ctx) {
    const svg = ctx.svg("Vibrating atoms conducting heat along a metal or wood bar", "0 0 640 400");
    ctx.stage.append(svg);

    let hotT = 520; // 320 .. 620 K
    let mat = "copper"; // copper | glass | wood
    let phase = 0;
    let rafId = null;

    const mats = {
      copper: { label: "Copper (k=400)", alpha: 0.92 },
      glass: { label: "Glass (k=1.1)", alpha: 0.42 },
      wood: { label: "Wood (k=0.15)", alpha: 0.16 },
    };

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const tToY = (t) => 280 - ((t - 320) / 300) * 160;
    const tHandle = ctx.handle(handleLayer, 88, tToY(hotT), {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "🔥",
      pulse: true,
      attrs: { "aria-label": "Drag heater temperature up or down" },
      onDrag: {
        onMove: (_, py) => {
          hotT = clamp(Math.round(320 + ((280 - py) / 160) * 300), 320, 620);
          ctx.sfx.tone(240 + (hotT - 300) * 0.6, 0.04);
        },
      },
    });

    function tick() {
      phase += 0.24;
      layer.replaceChildren();
      const alpha = mats[mat].alpha;
      const coldT = 295;
      const cols = 12;

      // Bar background
      ctx.shape(layer, "rect", { x: 120, y: 150, width: 440, height: 96, rx: 14, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 2 });

      for (let i = 0; i < cols; i++) {
        const u = i / (cols - 1);
        const localT = coldT + (hotT - coldT) * Math.exp(-u * (1.8 / alpha - 1.2) * 0.75) * (1 - u * (1 - alpha) * 0.55);
        const norm = clamp((localT - 295) / 325, 0, 1);
        const jiggle = (2 + norm * 9) * Math.sin(phase * (1 + norm * 1.4) + i * 1.7);
        const ax = 148 + u * 384;
        const ay = 198 + jiggle;
        const col = norm > 0.6 ? "var(--phys-svg-coral)" : norm > 0.3 ? "var(--phys-svg-amber)" : "var(--phys-svg-blue)";
        ctx.shape(layer, "circle", { cx: ax, cy: ay, r: 10, fill: col, stroke: "var(--phys-svg-ink)", "stroke-width": 1.4 });
      }

      // Heater rail on left
      ctx.shape(layer, "line", { x1: 88, y1: 120, x2: 88, y2: 280, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 88, y: 310, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-coral)" }, `${hotT} K`);
      ctx.shape(layer, "text", { x: 540, y: 274, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-blue)" }, `Right End: ${Math.round(coldT + (hotT - coldT) * alpha * 0.72)} K`);

      moveHandle(tHandle, 88, tToY(hotT));

      ctx.status(`Atoms bump neighbors down the bar! ${mats[mat].label} conducts heat ${alpha > 0.7 ? "fast!" : "slowly!"}`);
      addReadout(ctx, [
        ["Material", mats[mat].label],
        ["Left Heater", `${hotT} K`, "var(--phys-svg-coral)"],
        ["Right End", `${Math.round(coldT + (hotT - coldT) * alpha * 0.72)} K`, "var(--phys-svg-blue)"],
      ]);
      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "copper", label: "Copper" },
          { value: "glass", label: "Glass" },
          { value: "wood", label: "Wood" },
        ],
        mat,
        (v) => {
          mat = v;
          ctx.sfx.pop();
        },
      ),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 2.8: Simple Electric Field Lines
  function mountSimpleElectric(ctx) {
    const svg = ctx.svg("Electric charges with field lines and draggable compass probe", "0 0 640 400");
    ctx.stage.append(svg);

    let probe = [320, 118];
    let secondSign = -1; // -1 dipole | +1 same-sign repulsion

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pHandle = ctx.handle(handleLayer, probe[0], probe[1], {
      color: "#0f6e56",
      r: 13,
      hitR: 26,
      label: "🧭",
      pulse: true,
      attrs: { "aria-label": "Drag electric compass sensor around charges" },
      onDrag: {
        onMove: (px, py) => {
          probe = [clamp(Math.round(px), 64, 576), clamp(Math.round(py), 56, 344)];
          ctx.sfx.tone(240 + (344 - probe[1]) * 0.7, 0.04);
          render();
        },
      },
    });

    function fieldAt(x, y) {
      const add = (sx, sy, q) => {
        const dx = x - sx;
        const dy = y - sy;
        const r2 = Math.max(900, dx * dx + dy * dy);
        const r = Math.sqrt(r2);
        const m = (q * 16000) / r2;
        return [(m * dx) / r, (m * dy) / r];
      };
      const [e1x, e1y] = add(210, 200, 1);
      const [e2x, e2y] = add(430, 200, secondSign);
      return [e1x + e2x, e1y + e2y];
    }

    function render() {
      layer.replaceChildren();
      for (let gx = 80; gx <= 560; gx += 60) {
        for (let gy = 68; gy <= 332; gy += 66) {
          if (Math.hypot(gx - 210, gy - 200) < 34 || Math.hypot(gx - 430, gy - 200) < 34) continue;
          const [ex, ey] = fieldAt(gx, gy);
          const mag = Math.hypot(ex, ey);
          if (mag < 1e-4) continue;
          const len = clamp(mag * 18, 10, 24);
          drawArrow(ctx, layer, gx, gy, gx + (ex / mag) * len, gy + (ey / mag) * len, "var(--phys-svg-muted)", { width: 1.8, headSize: 6, opacity: 0.7 });
        }
      }

      ctx.shape(layer, "circle", { cx: 210, cy: 200, r: 22, fill: "var(--phys-svg-coral)", stroke: "var(--phys-svg-panel)", "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: 210, y: 206, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, "+Q");

      ctx.shape(layer, "circle", { cx: 430, cy: 200, r: 22, fill: secondSign < 0 ? "var(--phys-svg-blue)" : "var(--phys-svg-coral)", stroke: "var(--phys-svg-panel)", "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: 430, y: 206, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, secondSign < 0 ? "−Q" : "+Q");

      const [ex, ey] = fieldAt(probe[0], probe[1]);
      const mag = Math.hypot(ex, ey);
      const len = clamp(mag * 32, 18, 76);
      drawArrow(ctx, layer, probe[0], probe[1], clamp(probe[0] + safeDiv(ex, mag, 0) * len, 40, 600), clamp(probe[1] + safeDiv(ey, mag, 0) * len, 40, 360), "var(--phys-svg-green)", { width: 4.5 });

      moveHandle(pHandle, probe[0], probe[1]);

      ctx.status(secondSign < 0 ? "Arrows flow out of +Q and into −Q! Drag 🧭 to map field strength!" : "Two +Q charges push field lines away from the middle null spot!");
      addReadout(ctx, [
        ["Pair Mode", secondSign < 0 ? "+Q and −Q Dipole" : "+Q and +Q Repel"],
        ["Field |E|", `${fmt(mag * 10, 1)} N/C`, "var(--phys-svg-green)"],
        ["Angle", `${Math.round((Math.atan2(-ey, ex) * 180) / Math.PI)}°`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "-1", label: "+Q and −Q" },
          { value: "1", label: "+Q and +Q" },
        ],
        String(secondSign),
        (v) => {
          secondSign = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  // 2.9 (Preserved): Thin Lens & Focal Points
  function mountThinLens(ctx) {
    const svg = ctx.svg("Convex converging thin lens ray diagram with draggable candle", "0 0 640 400");
    ctx.stage.append(svg);

    const lensX = 320;
    const axisY = 205;
    const fPx = 92;
    let objDist = 175;
    const objH = 68;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const candleHandle = ctx.handle(handleLayer, lensX - objDist, axisY - objH, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "🕯️",
      pulse: true,
      attrs: { "aria-label": "Drag candle closer or farther from lens" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(lensX - px), 44, 248);
          objDist = Math.abs(next - fPx) < 6 ? (next >= fPx ? fPx + 6 : fPx - 6) : next;
          ctx.sfx.tone(240 + (260 - objDist) * 1.2, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: 42, y1: axisY, x2: 598, y2: axisY, stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "path", {
        d: `M ${lensX} 68 Q ${lensX + 26} ${axisY} ${lensX} 342 Q ${lensX - 26} ${axisY} ${lensX} 68 Z`,
        fill: "var(--phys-svg-blue-soft)",
        stroke: "var(--phys-svg-blue)",
        "stroke-width": 3,
      });

      for (const [fx, lbl] of [
        [lensX - fPx, "F"],
        [lensX + fPx, "F'"],
        [lensX - 2 * fPx, "2F"],
        [lensX + 2 * fPx, "2F'"],
      ]) {
        if (fx >= 44 && fx <= 596) {
          ctx.shape(layer, "circle", { cx: fx, cy: axisY, r: 5, fill: "var(--phys-svg-blue)" });
          ctx.shape(layer, "text", { x: fx, y: axisY + 22, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-blue)" }, lbl);
        }
      }

      const ox = lensX - objDist;
      const oy = axisY - objH;
      ctx.shape(layer, "line", { x1: ox, y1: axisY, x2: ox, y2: oy, stroke: "var(--phys-svg-amber)", "stroke-width": 6, "stroke-linecap": "round" });

      const vDist = (objDist * fPx) / (objDist - fPx);
      const mag = -vDist / objDist;
      const rawIx = lensX + vDist;
      const rawIy = axisY - objH * mag;
      const isReal = vDist > 0;

      ctx.shape(layer, "line", { x1: ox, y1: oy, x2: lensX, y2: oy, stroke: "var(--phys-svg-coral)", "stroke-width": 2.4 });
      const slope1 = (axisY - oy) / fPx;
      const endX1 = 594;
      const endY1 = clamp(oy + slope1 * (endX1 - lensX), 36, 366);
      ctx.shape(layer, "line", { x1: lensX, y1: oy, x2: endX1, y2: endY1, stroke: "var(--phys-svg-coral)", "stroke-width": 2.4 });

      const slope2 = (axisY - oy) / (lensX - ox);
      const endY2 = clamp(axisY + slope2 * (endX1 - lensX), 36, 366);
      ctx.shape(layer, "line", { x1: ox, y1: oy, x2: endX1, y2: endY2, stroke: "var(--phys-svg-green)", "stroke-width": 2.4 });

      if (!isReal) {
        const vx = clamp(rawIx, 48, lensX - 10);
        const vy = clamp(rawIy, 38, 366);
        ctx.shape(layer, "line", { x1: lensX, y1: oy, x2: vx, y2: vy, stroke: "var(--phys-svg-coral)", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(layer, "line", { x1: lensX, y1: axisY, x2: vx, y2: vy, stroke: "var(--phys-svg-green)", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(layer, "line", { x1: vx, y1: axisY, x2: vx, y2: vy, stroke: "var(--phys-svg-violet)", "stroke-width": 5, "stroke-dasharray": "5 3" });
        ctx.shape(layer, "text", { x: clamp(vx, 82, lensX - 42), y: Math.max(30, vy - 10), "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--phys-svg-violet)" }, "Virtual Upright!");
      } else if (rawIx <= 604) {
        const ix = clamp(rawIx, lensX + 12, 588);
        const iy = clamp(rawIy, 40, 356);
        ctx.shape(layer, "line", { x1: ix, y1: axisY, x2: ix, y2: iy, stroke: "var(--phys-svg-green)", "stroke-width": 5, "stroke-linecap": "round" });
        ctx.shape(layer, "text", { x: clamp(ix, lensX + 54, 558), y: iy + 18, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--phys-svg-green)" }, "Real Inverted");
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
        ["Image Distance (v)", `${fmt(vDist / fPx)} f`, isReal ? "var(--phys-svg-green)" : "var(--phys-svg-violet)"],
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

  const chapters = [
    {
      id: "newton-fma-cart",
      tier: "7-12",
      icon: "🛒",
      title: "Newton's F = ma Cart",
      prompt: "Pull the rocket cart force handle and stack crates to test a = F / m!",
      speech: {
        en: "Drag the push force arrow and add crates to see how force and mass control acceleration!",
        fr: "Tire la flèche de force et empile des caisses pour voir comment F et m fixent l’accélération !",
        zh: "拖动推力箭头并增减木箱质量，验证加速度 a 等于 F 除以 m！",
        yue: "拖動推力箭嘴再加木箱重量，睇下加速度 a 點樣等於 F 除以 m！",
      },
      biggerIdea: {
        summary: "Push twice as hard and a cart speeds up twice as fast! Stack twice as many heavy crates and the same push gives half the acceleration.",
        formula: "F_net = m · a  ⇒  a = F_net / m",
        note: "Newton's Second Law connects force (Newtons), mass (kg), and acceleration (m/s²).",
      },
      mount: (ctx) => mountNewtonCart(wrapCtx(ctx)),
    },
    {
      id: "friction-vs-ice",
      tier: "7-12",
      icon: "🧊",
      title: "Friction vs Ice Braking",
      prompt: "Launch the crate across Ice, Asphalt, or Sandpaper to see friction stop motion into heat!",
      speech: {
        en: "Drag launch speed and slide the crate across ice, wood, or asphalt to watch friction turn speed into heat!",
        fr: "Règle la vitesse et lance la caisse sur glace, bois ou asphalte pour voir le frottement la freiner en chaleur !",
        zh: "拖动初速度并切换冰面、木板或沥青，看摩擦力怎样把动能变成热量让木箱停下来！",
        yue: "拖動初速度再轉冰面、木板或者瀝青，睇下摩擦力點樣將動能變熱令木箱停低！",
      },
      biggerIdea: {
        summary: "Rough asphalt grabs the crate hard and stops it quickly, turning all kinetic energy into friction heat! Slippery ice barely pushes back, letting the crate glide far.",
        formula: "f_k = μ_k N · Stopping distance d = v₀² / (2 μ_k g)",
        note: "Because stopping distance grows with v₀², doubling your speed quadruples your braking distance!",
      },
      mount: (ctx) => mountFrictionIce(wrapCtx(ctx)),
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
      id: "pulley-advantage",
      tier: "7-12",
      icon: "🏗️",
      title: "Pulley Mechanical Advantage",
      prompt: "Add pulley ropes and pull down to lift heavy treasure with a fraction of the force!",
      speech: {
        en: "Add extra pulley ropes and pull down to lift heavy crates with less force over a longer rope!",
        fr: "Ajoute des brins de poulie et tire vers le bas pour soulever la caisse avec moins d’effort !",
        zh: "增加滑轮绳子股数，用更小的力拉动更长的绳子把重箱吊起来！",
        yue: "加多幾條滑輪繩，用細啲嘅力拉長啲嘅繩將重箱吊起！",
      },
      biggerIdea: {
        summary: "Each rope holding up the crate shares the weight! Four ropes cut your pull force to one-fourth, but you must pull four times as much rope—so total work stays the same!",
        formula: "F_pull = W / N · Work W = F_pull · (N · h) = Weight · h",
        note: "Simple machines trade force for distance without creating free energy.",
      },
      mount: (ctx) => mountPulleyAdvantage(wrapCtx(ctx)),
    },
    {
      id: "hooke-spring-stretch",
      tier: "7-12",
      icon: "🌀",
      title: "Hooke's Spring Stretch",
      prompt: "Drag the hanging mass down to stretch the spring and watch restoring force F = −kx!",
      speech: {
        en: "Stretch or squash the spring and watch its restoring force pull back toward the center!",
        fr: "Étire ou comprime le ressort et observe la force de rappel le ramener au centre !",
        zh: "拉长或压缩弹簧，看弹力 F 怎样按拉伸长度成正比地拉回平衡位置！",
        yue: "拉長或者壓縮彈簧，睇下彈力 F 點樣同伸長量成正比拉返去中間！",
      },
      biggerIdea: {
        summary: "Stretch a spring twice as far and it pulls back twice as hard! Release it and the stored spring energy trades smoothly with motion in simple harmonic bounces.",
        formula: "F = −k x · Potential Energy U = ½ k x²",
        note: "Hooke's law works for everything from trampoline springs to vibrating chemical bonds.",
      },
      mount: (ctx) => mountHookeSpring(wrapCtx(ctx)),
    },
    {
      id: "wave-crests-interference",
      tier: "7-12",
      icon: "🌊",
      title: "Wave Crests & Superposition",
      prompt: "Drag wave B sideways to line up crests (double tall!) or cancel crests with troughs!",
      speech: {
        en: "Slide wave two sideways to stack crests double high or cancel crests with valleys to zero!",
        fr: "Décale la deuxième onde pour additionner les crêtes ou les annuler complètement !",
        zh: "左右拖动第二列波，看看波峰叠加变高和波峰碰波谷互相抵消！",
        yue: "左右拖動第二條波，睇下波峰疊加變高同埋波峰撞波谷互相抵消！",
      },
      biggerIdea: {
        summary: "When two waves meet, their heights simply add! Crest + crest builds a giant wave (constructive), while crest + trough erases both waves to flat calm (destructive).",
        formula: "y_total(x) = y₁(x) + y₂(x) = 2A cos(φ/2) sin(kx + φ/2)",
        note: "Noise-canceling headphones listen to room sound and play the exact upside-down wave!",
      },
      mount: (ctx) => mountWaveSuperposition(wrapCtx(ctx)),
    },
    {
      id: "thermal-conduction-particles",
      tier: "7-12",
      icon: "🔥",
      title: "Thermal Conduction Particles",
      prompt: "Heat the left rod end and watch vibrating atoms pass kinetic jiggles across Metal vs Wood!",
      speech: {
        en: "Drag the heater hotter and compare how fast jiggling atoms pass warmth through copper, glass, and wood!",
        fr: "Monte le chauffage et compare la vitesse des atomes vibrants dans le cuivre, le verre et le bois !",
        zh: "调高左端温度，比较铜、玻璃和木头里振动原子传递热量的快慢！",
        yue: "調高左邊溫度，比較銅、玻璃同木頭入面震動原子傳熱嘅快慢！",
      },
      biggerIdea: {
        summary: "Hot atoms jiggle wildly! They bump their cooler neighbors, passing jiggles down the bar. Copper has free electrons that carry jiggles fast, while wood traps warmth on one side.",
        formula: "Heat flux q = −k (dT / dx)",
        note: "That's why a metal spoon in hot soup feels burning hot while a wooden spoon stays cool!",
      },
      mount: (ctx) => mountThermalConduction(wrapCtx(ctx)),
    },
    {
      id: "simple-electric-field",
      tier: "7-12",
      icon: "⚡",
      title: "Simple Electric Field Lines",
      prompt: "Drag the compass sensor around + and − charges to trace field strength and direction!",
      speech: {
        en: "Move the electric sensor around positive and negative charges to map the invisible force field!",
        fr: "Déplace le capteur électrique autour des charges positives et négatives pour cartographier le champ !",
        zh: "在正负电荷周围移动传感器，探测无形电场的方向和强弱！",
        yue: "喺正負電荷周圍移動感應器，探測無形電場嘅方向同強弱！",
      },
      biggerIdea: {
        summary: "Every electric charge fills the space around it with invisible arrows pointing the way a tiny +1 charge would be pushed—away from +Q and toward −Q.",
        formula: "E = k q / r² · Superposition E_total = E₁ + E₂",
        note: "Move twice as far away and the electric field drops to one-quarter strength!",
      },
      mount: (ctx) => mountSimpleElectric(wrapCtx(ctx)),
    },
    {
      id: "thin-lens-optics",
      tier: "7-12",
      icon: "🔍",
      title: "Thin Lens & Focal Points",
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
  ];

  S.registerUnit("physics", "u2-forces-waves-heat", chapters);
})();
