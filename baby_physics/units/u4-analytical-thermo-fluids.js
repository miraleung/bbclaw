/* Unit 4 (Undergraduate): Analytical Mechanics, Maxwell, Thermo & Fluids (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyPhysKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout } = K;

  // 4.1 (Preserved): Lagrangian Least Action Path
  function mountLagrangianAction(ctx) {
    const svg = ctx.svg("Tossed ball trajectory comparing true Euler-Lagrange path against perturbed path", "0 0 640 400");
    ctx.stage.append(svg);

    let deltaY = 0.9;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const T = 2.0;
    const g = 9.8;
    const v0 = (g * T) / 2;

    const trueY = (t) => v0 * t - 0.5 * g * t * t;
    const testY = (t) => trueY(t) + deltaY * 4 * (t / T) * (1 - t / T) * 2.5;

    const toPxX = (t) => 84 + (t / T) * 472;
    const toPxY = (y) => clamp(326 - y * 28, 52, 344);
    const pyToDelta = (py) => {
      const yMid = (326 - py) / 28;
      return clamp(Math.round(((yMid - trueY(T / 2)) / 2.5) * 20) / 20, -1.4, 1.4);
    };

    const knotHandle = ctx.handle(handleLayer, toPxX(T / 2), toPxY(testY(T / 2)), {
      color: "#b45309",
      r: 13,
      hitR: 26,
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
      let Sval = 0;
      for (let i = 0; i < steps; i++) {
        const t1 = i * dt;
        const t2 = (i + 1) * dt;
        const ym = yFn((t1 + t2) / 2);
        const vy = (yFn(t2) - yFn(t1)) / dt;
        Sval += (0.5 * vy * vy - g * ym) * dt;
      }
      return Sval;
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: 72, y1: 326, x2: 568, y2: 326, stroke: "var(--phys-svg-ink)", "stroke-width": 2.5 });
      const truePts = [];
      const testPts = [];
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * T;
        truePts.push([toPxX(t), toPxY(trueY(t))]);
        testPts.push([toPxX(t), toPxY(testY(t))]);
      }

      ctx.shape(layer, "path", { d: pathFromPoints(truePts), fill: "none", stroke: "var(--phys-svg-green)", "stroke-width": 3.5, "stroke-dasharray": "6 4" });
      const sTrue = computeAction(trueY);
      const sTest = computeAction(testY);
      const isMin = Math.abs(deltaY) < 0.06;

      ctx.shape(layer, "path", { d: pathFromPoints(testPts), fill: "none", stroke: isMin ? "var(--phys-svg-green)" : "var(--phys-svg-amber)", "stroke-width": 4 });
      ctx.shape(layer, "text", { x: 84, y: 66, "text-anchor": "start", "font-size": 12.5, "font-weight": 800, fill: "var(--phys-svg-green)" }, `True Path S* = ${fmt(sTrue, 2)} J·s`);
      ctx.shape(layer, "text", { x: 556, y: 66, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: isMin ? "var(--phys-svg-green)" : "var(--phys-svg-amber)" }, `Your Path S = ${fmt(sTest, 2)} J·s`);

      moveHandle(knotHandle, toPxX(T / 2), toPxY(testY(T / 2)), isMin ? "#0f6e56" : "#b45309");

      ctx.status(
        isMin
          ? "🌟 Minimum action! True path has δS = 0."
          : `δy ≠ 0 raises S (${fmt(sTest)} > ${fmt(sTrue)}). Drag δy to green!`,
        isMin ? "good" : "",
      );
      addReadout(ctx, [
        ["Path Bend (δy)", fmt(deltaY)],
        ["Your Action S", `${fmt(sTest, 3)} J·s`, isMin ? "var(--phys-svg-green)" : "var(--phys-svg-amber)"],
        ["True Min Action S*", `${fmt(sTrue, 3)} J·s`, "var(--phys-svg-green)"],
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

  // 4.2: Coupled Oscillators & Normal Modes
  function mountCoupledOscillators(ctx) {
    const svg = ctx.svg("Two coupled spring-mass oscillators showing energy beats and normal modes", "0 0 640 400");
    ctx.stage.append(svg);

    let x1 = 1.0;
    let x2 = 0.0;
    let v1 = 0;
    let v2 = 0;
    let kc = 0.35; // coupling strength
    const kWall = 3.0;
    let running = true;
    let rafId = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const eq1 = 220;
    const eq2 = 420;
    const sc = 48;

    const h1 = ctx.handle(handleLayer, eq1 + x1 * sc, 200, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "m₁",
      pulse: true,
      attrs: { "aria-label": "Drag mass 1 left or right" },
      onDrag: {
        onMove: (px) => {
          x1 = clamp((px - eq1) / sc, -1.2, 1.2);
          v1 = 0;
          v2 = 0;
        },
      },
    });
    const h2 = ctx.handle(handleLayer, eq2 + x2 * sc, 200, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "m₂",
      attrs: { "aria-label": "Drag mass 2 left or right" },
      onDrag: {
        onMove: (px) => {
          x2 = clamp((px - eq2) / sc, -1.2, 1.2);
          v1 = 0;
          v2 = 0;
        },
      },
    });

    function drawSpring(px0, px1, y, col) {
      const pts = [[px0, y]];
      for (let i = 1; i < 8; i++) {
        pts.push([px0 + (i / 8) * (px1 - px0), y + (i % 2 ? -10 : 10)]);
      }
      pts.push([px1, y]);
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: col, "stroke-width": 2.6 });
    }

    function tick() {
      if (running) {
        const dt = 0.024;
        for (let s = 0; s < 3; s++) {
          const h = dt / 3;
          const a1 = -kWall * x1 + kc * (x2 - x1);
          const a2 = -kWall * x2 + kc * (x1 - x2);
          v1 += a1 * h;
          v2 += a2 * h;
          x1 += v1 * h;
          x2 += v2 * h;
        }
      }

      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 60, y: 148, width: 14, height: 104, rx: 4, fill: "var(--phys-svg-ink)" });
      ctx.shape(layer, "rect", { x: 566, y: 148, width: 14, height: 104, rx: 4, fill: "var(--phys-svg-ink)" });

      const p1 = eq1 + x1 * sc;
      const p2 = eq2 + x2 * sc;
      drawSpring(74, p1 - 24, 200, "var(--phys-svg-blue)");
      drawSpring(p1 + 24, p2 - 24, 200, "var(--phys-svg-amber)");
      drawSpring(p2 + 24, 566, 200, "var(--phys-svg-violet)");

      ctx.shape(layer, "rect", { x: p1 - 24, y: 174, width: 48, height: 52, rx: 10, fill: "var(--phys-svg-blue)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "rect", { x: p2 - 24, y: 174, width: 48, height: 52, rx: 10, fill: "var(--phys-svg-violet)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });

      const e1 = 0.5 * kWall * x1 * x1 + 0.5 * v1 * v1;
      const e2 = 0.5 * kWall * x2 * x2 + 0.5 * v2 * v2;
      const eTot = Math.max(0.05, e1 + e2);
      ctx.shape(layer, "rect", { x: 140, y: 296, width: 160 * clamp(e1 / eTot, 0, 1), height: 18, rx: 6, fill: "var(--phys-svg-blue)" });
      ctx.shape(layer, "rect", { x: 340, y: 296, width: 160 * clamp(e2 / eTot, 0, 1), height: 18, rx: 6, fill: "var(--phys-svg-violet)" });
      ctx.shape(layer, "text", { x: 140, y: 288, "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-blue)" }, `E₁: ${Math.round((e1 / eTot) * 100)}%`);
      ctx.shape(layer, "text", { x: 340, y: 288, "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-violet)" }, `E₂: ${Math.round((e2 / eTot) * 100)}%`);

      moveHandle(h1, p1, 200);
      moveHandle(h2, p2, 200);

      const wSym = Math.sqrt(kWall);
      const wAnti = Math.sqrt(kWall + 2 * kc);
      ctx.status("Notice energy slosh between m₁ and m₂ unless you launch a pure Normal Mode!");
      addReadout(ctx, [
        ["Symmetric ω₁", `${fmt(wSym, 2)} rad/s`, "var(--phys-svg-blue)"],
        ["Anti-Phase ω₂", `${fmt(wAnti, 2)} rad/s`, "var(--phys-svg-violet)"],
        ["Coupling k_c", fmt(kc, 2), "var(--phys-svg-amber)"],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("Symmetric (+,+)", () => { x1 = 0.9; x2 = 0.9; v1 = 0; v2 = 0; ctx.sfx.chime(); }, { className: "phys-btn-sky" }),
      ctx.btn("Anti-Phase (+,−)", () => { x1 = 0.9; x2 = -0.9; v1 = 0; v2 = 0; ctx.sfx.chime(); }, { className: "phys-btn-violet" }),
      ctx.btn("Energy Beats (+,0)", () => { x1 = 1.0; x2 = 0; v1 = 0; v2 = 0; ctx.sfx.whoosh(); }, { primary: true }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("▶ Pause / Go", () => { running = !running; ctx.sfx.pop(); }),
      ctx.btn("Coupling Weak ↔ Strong", () => { kc = kc < 0.8 ? 1.4 : 0.35; ctx.sfx.pop(); }, { className: "phys-btn-amber" }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 4.3: Rigid-Body Inertia Tensor & Euler Top
  function mountEulerTop(ctx) {
    const svg = ctx.svg("Spinning gyroscope top precessing around vertical axis", "0 0 640 400");
    ctx.stage.append(svg);

    let tiltDeg = 28; // 10..55
    let spinOmega = 12; // 4..20 rad/s
    let precAngle = 0;
    let rafId = null;

    const pivotX = 320;
    const pivotY = 278;
    const stemLen = 145;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    function topTip(phi) {
      const th = (tiltDeg * Math.PI) / 180;
      const dx = stemLen * Math.sin(th) * Math.cos(phi);
      const dy = -stemLen * Math.cos(th);
      return [pivotX + dx, pivotY + dy];
    }

    const tiltHandle = ctx.handle(handleLayer, pivotX + 60, 145, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag top tilt angle" },
      onDrag: {
        onMove: (px, py) => {
          const dx = Math.abs(px - pivotX);
          const dy = Math.max(40, pivotY - py);
          tiltDeg = clamp(Math.round((Math.atan2(dx, dy) * 180) / Math.PI), 10, 55);
          ctx.sfx.tone(240 + tiltDeg * 3, 0.04);
        },
      },
    });

    function tick() {
      const precOmega = 36 / Math.max(4, spinOmega); // mgr / (I * omega)
      precAngle = (precAngle + precOmega * 0.012) % (Math.PI * 2);

      layer.replaceChildren();
      const th = (tiltDeg * Math.PI) / 180;
      const rOrbit = stemLen * Math.sin(th);
      const yOrbit = pivotY - stemLen * Math.cos(th);

      // Floor & vertical axis
      ctx.shape(layer, "line", { x1: 120, y1: pivotY, x2: 520, y2: pivotY, stroke: "var(--phys-svg-ink)", "stroke-width": 3 });
      ctx.shape(layer, "line", { x1: pivotX, y1: 68, x2: pivotX, y2: pivotY, stroke: "var(--phys-svg-muted)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });

      // Precession cone ellipse
      ctx.shape(layer, "ellipse", { cx: pivotX, cy: yOrbit, rx: Math.max(10, rOrbit), ry: Math.max(4, rOrbit * 0.28), fill: "none", stroke: "var(--phys-svg-violet)", "stroke-width": 2, "stroke-dasharray": "5 3" });

      const [tx, ty] = topTip(precAngle);
      const midX = pivotX + (tx - pivotX) * 0.62;
      const midY = pivotY + (ty - pivotY) * 0.62;

      // Top axle & flywheel disk
      ctx.shape(layer, "line", { x1: pivotX, y1: pivotY, x2: tx, y2: ty, stroke: "var(--phys-svg-ink)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "ellipse", {
        cx: midX,
        cy: midY,
        rx: 48,
        ry: 16,
        fill: "var(--phys-svg-blue-soft)",
        stroke: "var(--phys-svg-blue)",
        "stroke-width": 3.5,
        transform: `rotate(${((tx - pivotX) * 0.35).toFixed(1)} ${midX} ${midY})`,
      });

      // Torque arrow & Angular momentum L arrow
      drawArrow(ctx, layer, pivotX, pivotY, tx, ty, "var(--phys-svg-green)", { width: 3 });

      moveHandle(tiltHandle, clamp(tx, 90, 550), clamp(ty, 64, 240));

      ctx.status(`Spin ω = ${spinOmega} rad/s → Precession Ω_p = τ / L = ${fmt(precOmega, 2)} rad/s! Faster spin = steadier top!`);
      addReadout(ctx, [
        ["Tilt Angle θ", `${tiltDeg}°`],
        ["Flywheel Spin ω₃", `${spinOmega} rad/s`, "var(--phys-svg-blue)"],
        ["Precession Ω_p", `${fmt(precOmega, 2)} rad/s`, "var(--phys-svg-violet)"],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "6", label: "Slow (6)" },
          { value: "12", label: "Med (12)" },
          { value: "20", label: "Fast (20)" },
        ],
        String(spinOmega),
        (v) => {
          spinOmega = Number(v);
          ctx.sfx.chime();
        },
      ),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 4.4 (Preserved): Special Relativity Minkowski & Twin Paradox
  function mountRelativity(ctx) {
    const svg = ctx.svg("Minkowski spacetime light cone and moving light clock", "0 0 640 400");
    ctx.stage.append(svg);

    let beta = 0.6;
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
      color: "#b45309",
      r: 13,
      hitR: 26,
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

    const gamma = () => 1 / Math.sqrt(1 - beta * beta);

    function updateReadout() {
      const g = gamma();
      ctx.status(`Rocket speed v = ${fmt(beta)}c: Twin ages ${fmt(10 / g, 2)} yr vs Earth's 10.00 yr!`);
      addReadout(ctx, [
        ["Velocity (v/c)", `${fmt(beta)} c`, "var(--phys-svg-amber)"],
        ["Lorentz Factor (γ)", fmt(g), "var(--phys-svg-violet)"],
        ["Moving Clock Rate", `${fmt(1 / g)}× (Slower!)`, "var(--phys-svg-green)"],
        ["Twin 10yr Trip", `${fmt(10 / g, 2)} yr aged`],
      ]);
    }

    function drawFrame() {
      layer.replaceChildren();
      const g = gamma();
      const ox = 192;
      const oy = 210;
      const rad = 132;
      ctx.shape(layer, "line", { x1: ox - rad, y1: oy, x2: ox + rad, y2: oy, stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: ox, y1: oy - rad, x2: ox, y2: oy + rad, stroke: "var(--phys-svg-ink)", "stroke-width": 2 });

      ctx.shape(layer, "polygon", {
        points: `${ox},${oy} ${ox - rad},${oy - rad} ${ox + rad},${oy - rad}`,
        fill: "rgba(250, 204, 21, 0.22)",
      });
      ctx.shape(layer, "line", { x1: ox - rad, y1: oy - rad, x2: ox + rad, y2: oy + rad, stroke: "#eab308", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "line", { x1: ox - rad, y1: oy + rad, x2: ox + rad, y2: oy - rad, stroke: "#eab308", "stroke-width": 2.5, "stroke-dasharray": "5 4" });

      ctx.shape(layer, "line", { x1: ox - beta * rad, y1: oy + rad, x2: ox + beta * rad, y2: oy - rad, stroke: "var(--phys-svg-violet)", "stroke-width": 3.5 });
      ctx.shape(layer, "line", { x1: ox - rad, y1: oy + beta * rad, x2: ox + rad, y2: oy - beta * rad, stroke: "var(--phys-svg-violet)", "stroke-width": 3.5 });
      ctx.shape(layer, "text", { x: ox + beta * rad + 12, y: oy - rad + 14, "font-size": 12, "font-weight": 900, fill: "var(--phys-svg-violet)" }, "ct'");
      ctx.shape(layer, "text", { x: ox + rad - 8, y: oy - beta * rad - 10, "font-size": 12, "font-weight": 900, fill: "var(--phys-svg-violet)" }, "x'");

      ctx.shape(layer, "rect", { x: 374, y: 58, width: 204, height: 228, rx: 18, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 476, y: 82, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--phys-svg-ink)" }, "Light Clocks (Stay vs Move)");

      const pingPong = (u) => {
        const m = u % 2;
        return m <= 1 ? m : 2 - m;
      };
      const yA = 114 + pingPong(clockPhase) * 124;
      const yB = 114 + pingPong(clockPhase / g) * 124;

      ctx.shape(layer, "line", { x1: 428, y1: 112, x2: 428, y2: 242, stroke: "var(--phys-svg-blue)", "stroke-width": 2.5 });
      ctx.shape(layer, "circle", { cx: 428, cy: yA, r: 8, fill: "#eab308", stroke: "#0f172a", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 428, y: 266, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-blue)" }, "Stay (1.0×)");

      ctx.shape(layer, "line", { x1: 524, y1: 112, x2: 524, y2: 242, stroke: "var(--phys-svg-violet)", "stroke-width": 2.5 });
      ctx.shape(layer, "circle", { cx: 524, cy: yB, r: 8, fill: "#eab308", stroke: "#0f172a", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 524, y: 266, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-violet)" }, `Move (${fmt(1 / g)}×)`);

      ctx.shape(layer, "line", { x1: 380, y1: 328, x2: 570, y2: 328, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 475, y: 356, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Slide v/c = ${fmt(beta)}c`);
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

  // 4.5: Maxwell Faraday Induction & Poynting Flux
  function mountFaradayPoynting(ctx) {
    const svg = ctx.svg("Moving magnet inducing EMF in a copper coil and lighting a bulb", "0 0 640 400");
    ctx.stage.append(svg);

    let magX = 180; // 110 .. 430
    let prevX = magX;
    let emf = 0;
    let autoSweep = false;
    let sweepT = 0;
    let rafId = null;

    const coilX = 320;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const magHandle = ctx.handle(handleLayer, magX, 220, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "🧲",
      pulse: true,
      attrs: { "aria-label": "Drag magnet left or right through the coil" },
      onDrag: {
        onMove: (px) => {
          autoSweep = false;
          magX = clamp(px, 110, 430);
        },
      },
    });

    function fluxAt(x) {
      const dx = (x - coilX) / 56;
      return 12 * Math.exp(-dx * dx);
    }

    function tick() {
      if (autoSweep) {
        sweepT += 0.065;
        magX = 270 + 130 * Math.sin(sweepT);
      }
      const dFlux = fluxAt(magX) - fluxAt(prevX);
      prevX = magX;
      emf = emf * 0.72 + (-dFlux * 22) * 0.28;

      layer.replaceChildren();
      const phi = fluxAt(magX);
      const glow = clamp(Math.abs(emf) / 8, 0, 1);

      // Coil loops at x = 320
      for (let i = -2; i <= 2; i++) {
        ctx.shape(layer, "ellipse", { cx: coilX + i * 11, cy: 220, rx: 16, ry: 66, fill: "none", stroke: "var(--phys-svg-amber)", "stroke-width": 4 });
      }
      // Wires up to bulb
      ctx.shape(layer, "polyline", { points: "300,154 300,90 480,90", fill: "none", stroke: "var(--phys-svg-ink)", "stroke-width": 3 });
      ctx.shape(layer, "polyline", { points: "340,154 340,114 480,114", fill: "none", stroke: "var(--phys-svg-ink)", "stroke-width": 3 });

      // Light bulb
      ctx.shape(layer, "circle", { cx: 506, cy: 102, r: 26, fill: `rgba(250, 204, 21, ${(0.15 + glow * 0.85).toFixed(2)})`, stroke: "var(--phys-svg-amber)", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: 506, y: 108, "text-anchor": "middle", "font-size": 18 }, "💡");

      // Bar magnet [N | S]
      ctx.shape(layer, "rect", { x: magX - 46, y: 200, width: 46, height: 40, rx: 6, fill: "var(--phys-svg-blue)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "rect", { x: magX, y: 200, width: 46, height: 40, rx: 6, fill: "var(--phys-svg-coral)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: magX - 23, y: 226, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, "S");
      ctx.shape(layer, "text", { x: magX + 23, y: 226, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, "N");

      // Poynting flux arrow along wire when lit
      if (glow > 0.15) {
        drawArrow(ctx, layer, 360, 74, 456, 74, "var(--phys-svg-green)", { width: 3.5 });
        ctx.shape(layer, "text", { x: 408, y: 64, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-green)" }, "Poynting S = E×B/μ₀");
      }

      moveHandle(magHandle, magX, 220);

      ctx.status("Slide the magnet fast through the coil: changing flux −dΦ_B/dt sparks EMF & Poynting power!");
      addReadout(ctx, [
        ["Magnetic Flux Φ_B", `${fmt(phi, 2)} Wb`, "var(--phys-svg-blue)"],
        ["Induced EMF ℰ", `${fmt(emf, 2)} V`, Math.abs(emf) > 1 ? "var(--phys-svg-green)" : "var(--phys-svg-muted)"],
        ["Poynting Power", `${fmt(emf * emf * 0.4, 1)} W`, "var(--phys-svg-amber)"],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Auto Sweep Magnet", () => {
        autoSweep = !autoSweep;
        ctx.sfx.whoosh();
      }, { primary: true }),
      ctx.btn("↺ Stop at Center", () => {
        autoSweep = false;
        magX = 320;
        prevX = 320;
        emf = 0;
        ctx.sfx.pop();
      }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 4.6 (Preserved): Carnot Cycle & Entropy dS (Ideal Gas Piston)
  function mountIdealGas(ctx) {
    const svg = ctx.svg("Ideal gas piston chamber with bouncing molecules and P-V indicator", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "iso";
    let vol = 2.4;
    let baseTemp = 300;
    let rafId = null;

    const particles = Array.from({ length: 18 }, (_, i) => ({
      x: 0.1 + ((i * 37) % 80) / 100,
      y: 0.1 + ((i * 53) % 80) / 100,
      vx: (i % 2 ? 1 : -1) * (0.4 + ((i * 19) % 10) * 0.07),
      vy: (i % 3 ? 1 : -1) * (0.4 + ((i * 23) % 10) * 0.07),
    }));

    const chamberLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const pvLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const curTemp = () => (mode === "iso" ? baseTemp : baseTemp * Math.pow(2.4 / vol, 2 / 3));
    const curPressure = () => (curTemp() / 300) * (2.4 / vol);

    const pistonToX = (v) => 110 + (v / 4.0) * 210;
    const xToVol = (px) => clamp(Math.round(((px - 110) / 210) * 4.0 * 10) / 10, 1.0, 4.0);

    const pistonHandle = ctx.handle(handleLayer, pistonToX(vol), 200, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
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
      const eta = Math.max(0, 1 - 260 / Math.max(261, T));
      ctx.status(
        mode === "adi"
          ? "Adiabatic stroke (dS = 0): Work heats the molecules up directly!"
          : "Isothermal stroke: Entropy shifts ΔS = nR ln(V/V₀) as pressure climbs!",
      );
      addReadout(ctx, [
        ["Process", mode === "iso" ? "Isothermal (T const)" : "Adiabatic (dS = 0)"],
        ["Volume (V)", `${fmt(vol, 1)} L`, "var(--phys-svg-blue)"],
        ["Pressure (P)", `${fmt(P)} atm`, "var(--phys-svg-coral)"],
        ["Temp / Carnot η", `${Math.round(T)} K · ${Math.round(eta * 100)}%`, "var(--phys-svg-amber)"],
      ]);
    }

    function drawFrame() {
      chamberLayer.replaceChildren();
      pvLayer.replaceChildren();

      const T = curTemp();
      const P = curPressure();
      const speedScale = Math.sqrt(T / 300) * 0.016;
      const rightX = pistonToX(vol);

      ctx.shape(chamberLayer, "rect", { x: 64, y: 88, width: 280, height: 224, rx: 14, fill: "var(--phys-svg-panel-alt)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(chamberLayer, "rect", { x: 64, y: 88, width: rightX - 64, height: 224, rx: 12, fill: T > 380 ? "var(--phys-svg-coral-soft)" : "var(--phys-svg-blue-soft)" });
      ctx.shape(chamberLayer, "rect", { x: rightX - 6, y: 88, width: 16, height: 224, rx: 6, fill: "#475569" });

      particles.forEach((pt) => {
        pt.x += pt.vx * speedScale;
        pt.y += pt.vy * speedScale;
        if (pt.x < 0.04) { pt.x = 0.04; pt.vx = Math.abs(pt.vx); }
        if (pt.x > 0.96) { pt.x = 0.96; pt.vx = -Math.abs(pt.vx); }
        if (pt.y < 0.04) { pt.y = 0.04; pt.vy = Math.abs(pt.vy); }
        if (pt.y > 0.96) { pt.y = 0.96; pt.vy = -Math.abs(pt.vy); }

        const mx = 74 + pt.x * (rightX - 92);
        const my = 98 + pt.y * 204;
        ctx.shape(chamberLayer, "circle", { cx: mx, cy: my, r: 6, fill: T > 370 ? "var(--phys-svg-coral)" : "var(--phys-svg-blue)" });
      });

      ctx.shape(pvLayer, "rect", { x: 372, y: 88, width: 224, height: 224, rx: 18, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(pvLayer, "text", { x: 484, y: 112, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--phys-svg-ink)" }, "P–V Diagram");
      const pvX = (v) => 398 + ((v - 0.8) / 3.4) * 180;
      const pvY = (p) => clamp(292 - (p / 3.6) * 165, 118, 294);
      const isoPts = [];
      const adiPts = [];
      for (let i = 0; i <= 24; i++) {
        const vv = 1.0 + (i / 24) * 3.0;
        isoPts.push([pvX(vv), pvY((baseTemp / 300) * (2.4 / vv))]);
        adiPts.push([pvX(vv), pvY((baseTemp / 300) * Math.pow(2.4 / vv, 5 / 3))]);
      }
      ctx.shape(pvLayer, "path", { d: pathFromPoints(isoPts), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 2.5, "stroke-dasharray": mode === "iso" ? "none" : "5 4" });
      ctx.shape(pvLayer, "path", { d: pathFromPoints(adiPts), fill: "none", stroke: "var(--phys-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": mode === "adi" ? "none" : "5 4" });
      ctx.shape(pvLayer, "circle", { cx: pvX(vol), cy: pvY(P), r: 7, fill: "var(--phys-svg-amber)", stroke: "var(--phys-svg-panel)", "stroke-width": 2 });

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
      ctx.btn("🔥 Heat (+100K)", () => { baseTemp = clamp(baseTemp + 100, 200, 600); ctx.sfx.chime(); updateReadout(); }, { className: "phys-btn-amber" }),
      ctx.btn("❄️ Cool (−100K)", () => { baseTemp = clamp(baseTemp - 100, 200, 600); ctx.sfx.pop(); updateReadout(); }, { className: "phys-btn-sky" }),
    ]);

    updateReadout();
    rafId = requestAnimationFrame(drawFrame);
  }

  // 4.7 (Preserved + Thin-Film): Thin-Film & Double-Slit Diffraction
  function mountWavesInterference(ctx) {
    const svg = ctx.svg("Double-slit interference, thin-film reflections, and standing harmonics", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "slit"; // slit | film | standing
    let slitD = 48;
    let filmNm = 320; // 150 .. 600 nm
    let harmonic = 2;
    let phase = 0;
    let rafId = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const dHandle = ctx.handle(handleLayer, 148, 200 - slitD, {
      color: "#6d28d9",
      r: 12,
      hitR: 26,
      label: "d",
      pulse: true,
      attrs: { "aria-label": "Drag slit spacing, film thickness, or harmonic node" },
      onDrag: {
        onMove: (px, py) => {
          if (mode === "slit") {
            slitD = clamp(Math.round(200 - py), 24, 88);
          } else if (mode === "film") {
            filmNm = clamp(Math.round(150 + ((py - 120) / 140) * 450), 150, 600);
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
        const s1 = 200 - slitD;
        const s2 = 200 + slitD;
        ctx.shape(layer, "line", { x1: 148, y1: 52, x2: 148, y2: s1 - 10, stroke: "var(--phys-svg-ink)", "stroke-width": 6 });
        ctx.shape(layer, "line", { x1: 148, y1: s1 + 10, x2: 148, y2: s2 - 10, stroke: "var(--phys-svg-ink)", "stroke-width": 6 });
        ctx.shape(layer, "line", { x1: 148, y1: s2 + 10, x2: 148, y2: 348, stroke: "var(--phys-svg-ink)", "stroke-width": 6 });

        for (let r = 36; r <= 320; r += 44) {
          ctx.shape(layer, "path", { d: `M 148 ${s1 - r * 0.4} A ${r} ${r} 0 0 1 148 ${s1 + r * 0.4}`, fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 1.6, opacity: 0.28 });
          ctx.shape(layer, "path", { d: `M 148 ${s2 - r * 0.4} A ${r} ${r} 0 0 1 148 ${s2 + r * 0.4}`, fill: "none", stroke: "var(--phys-svg-violet)", "stroke-width": 1.6, opacity: 0.28 });
        }

        const lambda = 36;
        const scrX = 510;
        const pts = [];
        for (let py = 56; py <= 344; py += 4) {
          const d1 = Math.hypot(scrX - 148, py - s1);
          const d2 = Math.hypot(scrX - 148, py - s2);
          const intensity = Math.pow(Math.cos((Math.PI * (d1 - d2)) / lambda), 2);
          pts.push([scrX + intensity * 68, py]);
          ctx.shape(layer, "rect", { x: 492, y: py - 2, width: 14, height: 4, fill: "var(--phys-svg-blue)", opacity: 0.1 + 0.9 * intensity });
        }
        ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 3 });
        ctx.shape(layer, "text", { x: 544, y: 44, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, "Fringe I(y)");

        moveHandle(dHandle, 148, s1);
        ctx.status(`Slit spacing d = ${slitD} μm — wider slits squeeze bright fringes closer together!`);
        addReadout(ctx, [
          ["Mode", "Double-Slit Interference"],
          ["Slit Spacing (d)", `${slitD} μm`, "var(--phys-svg-violet)"],
          ["Fringe Spacing ∝ λ/d", fmt(1800 / slitD, 1)],
        ]);
      } else if (mode === "film") {
        const thickPx = 36 + ((filmNm - 150) / 450) * 110;
        const nFilm = 1.38;
        ctx.shape(layer, "rect", { x: 90, y: 170, width: 460, height: thickPx, rx: 6, fill: "var(--phys-svg-blue-soft)", stroke: "var(--phys-svg-blue)", "stroke-width": 2.5 });
        ctx.shape(layer, "rect", { x: 90, y: 170 + thickPx, width: 460, height: 50, rx: 6, fill: "var(--phys-svg-panel-alt)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 1.8 });

        // Top reflection (phase pi shift) & bottom reflection (2 n t)
        drawArrow(ctx, layer, 170, 82, 260, 170, "var(--phys-svg-amber)", { width: 3.5 });
        drawArrow(ctx, layer, 260, 170, 350, 82, "var(--phys-svg-coral)", { width: 3.5 });
        drawArrow(ctx, layer, 260, 170, 305, 170 + thickPx, "var(--phys-svg-blue)", { width: 3 });
        drawArrow(ctx, layer, 305, 170 + thickPx, 355, 170, "var(--phys-svg-blue)", { width: 3 });
        drawArrow(ctx, layer, 355, 170, 445, 82, "var(--phys-svg-green)", { width: 3.5 });

        const peakLambda = Math.round(4 * nFilm * filmNm); // m=0 constructive 2nt = lambda/2 => lambda = 4nt
        const m1Lambda = Math.round((4 * nFilm * filmNm) / 3);
        moveHandle(dHandle, 320, 120 + ((filmNm - 150) / 450) * 140);
        ctx.status(`Soap film t = ${filmNm} nm: constructive boost near ${m1Lambda} nm!`);
        addReadout(ctx, [
          ["Mode", "Thin-Film Soap Layer"],
          ["Film Thickness t", `${filmNm} nm`, "var(--phys-svg-blue)"],
          ["Reflected Boost λ", `${m1Lambda} nm`, "var(--phys-svg-green)"],
        ]);
      } else {
        const x0 = 80;
        const x1 = 560;
        const y0 = 200;
        ctx.shape(layer, "line", { x1: x0, y1: y0, x2: x1, y2: y0, stroke: "var(--phys-svg-grid)", "stroke-width": 1.6 });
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
        ctx.shape(layer, "path", { d: pathFromPoints(pts2), fill: "none", stroke: "var(--phys-svg-violet)", "stroke-width": 2, "stroke-dasharray": "4 4", opacity: 0.4 });
        ctx.shape(layer, "path", { d: pathFromPoints(pts1), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 4 });
        for (let k = 0; k <= harmonic; k++) {
          ctx.shape(layer, "circle", { cx: x0 + (k / harmonic) * (x1 - x0), cy: y0, r: 6.5, fill: "var(--phys-svg-coral)" });
        }
        moveHandle(dHandle, x0 + ((harmonic - 1) / 3) * (x1 - x0), y0);
        ctx.status(`Harmonic n = ${harmonic}: ${harmonic + 1} quiet nodes and ${harmonic} vibrating antinodes!`);
        addReadout(ctx, [
          ["Mode", "Standing String Wave"],
          ["Harmonic (n)", `n = ${harmonic}`, "var(--phys-svg-blue)"],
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
          { value: "film", label: "Thin Film" },
          { value: "standing", label: "Standing" },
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

  // 4.8: Navier-Stokes Bernoulli & Poiseuille
  function mountBernoulliVenturi(ctx) {
    const svg = ctx.svg("Venturi pipe showing faster flow and lower pressure at narrow throat", "0 0 640 400");
    ctx.stage.append(svg);

    let throatR = 28; // 18 .. 64 px (wide r1 = 68 px)
    let viscous = false;
    let phase = 0;
    let rafId = null;

    const r1 = 68;
    const pipeCy = 225;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const throatHandle = ctx.handle(handleLayer, 320, pipeCy - throatR, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "↕",
      pulse: true,
      attrs: { "aria-label": "Drag pipe throat radius up or down" },
      onDrag: {
        onMove: (_, py) => {
          throatR = clamp(Math.round(pipeCy - py), 18, 66);
          ctx.sfx.tone(240 + (70 - throatR) * 4, 0.04);
        },
      },
    });

    function halfHeightAt(px) {
      const d = (px - 320) / 86;
      return r1 - (r1 - throatR) * Math.exp(-d * d);
    }

    function tick() {
      phase = (phase + 0.045) % 1;
      layer.replaceChildren();

      const topPts = [];
      const botPts = [];
      for (let px = 70; px <= 570; px += 12) {
        const hh = halfHeightAt(px);
        topPts.push([px, pipeCy - hh]);
        botPts.unshift([px, pipeCy + hh]);
      }

      ctx.shape(layer, "path", {
        d: pathFromPoints([...topPts, ...botPts]) + " Z",
        fill: "var(--phys-svg-blue-soft)",
        stroke: "var(--phys-svg-blue)",
        "stroke-width": 3,
      });

      // Pressure standpipes at inlet (x=130) & throat (x=320)
      const v1 = 2.0;
      const areaRatio = Math.pow(r1 / throatR, 2);
      const v2 = viscous ? v1 * Math.pow(r1 / throatR, 1.3) : v1 * areaRatio;
      const p1 = 100;
      const p2 = clamp(p1 - 0.5 * (v2 * v2 - v1 * v1) * 4.5, 12, 100);

      for (const [mx, pVal, col, lbl] of [
        [130, p1, "var(--phys-svg-green)", "P₁"],
        [320, p2, "var(--phys-svg-coral)", "P₂"],
      ]) {
        const pipeTop = pipeCy - halfHeightAt(mx);
        ctx.shape(layer, "rect", { x: mx - 12, y: 58, width: 24, height: pipeTop - 58, rx: 4, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 1.6 });
        const fillH = ((pipeTop - 64) * pVal) / 100;
        ctx.shape(layer, "rect", { x: mx - 9, y: pipeTop - fillH, width: 18, height: fillH, rx: 3, fill: col, opacity: 0.78 });
        ctx.shape(layer, "text", { x: mx, y: 48, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: col }, `${lbl}: ${Math.round(pVal)} kPa`);
      }

      // Streamline tracer beads
      for (let lane = -0.6; lane <= 0.61; lane += 0.4) {
        const speedMul = viscous ? 1 - lane * lane : 1;
        for (let k = 0; k < 5; k++) {
          const u = (k / 5 + phase * speedMul) % 1;
          const px = 80 + u * 480;
          const py = pipeCy + lane * halfHeightAt(px) * 0.85;
          ctx.shape(layer, "circle", { cx: px, cy: py, r: 4.5, fill: "var(--phys-svg-blue)" });
        }
      }

      moveHandle(throatHandle, 320, pipeCy - throatR);

      ctx.status(
        viscous
          ? "Poiseuille viscous flow: center moves fastest in a parabola while flow Q ∝ r⁴!"
          : `Continuity A₁v₁ = A₂v₂ speeds flow to ${fmt(v2, 1)} m/s and drops throat pressure P₂!`,
      );
      addReadout(ctx, [
        ["Model", viscous ? "Poiseuille Viscous" : "Bernoulli Ideal"],
        ["Throat Speed v₂", `${fmt(v2, 1)} m/s`, "var(--phys-svg-blue)"],
        ["Static Pressure P₂", `${Math.round(p2)} kPa`, "var(--phys-svg-coral)"],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "bernoulli", label: "Bernoulli (Ideal)" },
          { value: "poiseuille", label: "Poiseuille (Viscous)" },
        ],
        viscous ? "poiseuille" : "bernoulli",
        (v) => {
          viscous = v === "poiseuille";
          ctx.sfx.pop();
        },
      ),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 4.9: Blackbody Planck vs Rayleigh-Jeans UV Catastrophe
  function mountBlackbodyPlanck(ctx) {
    const svg = ctx.svg("Blackbody radiation spectrum comparing quantum Planck curve with classical UV catastrophe", "0 0 640 400");
    ctx.stage.append(svg);

    let tempK = 5200; // 2600 .. 7600 K
    let showClassical = true;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tToX = (t) => 120 + ((t - 2600) / 5000) * 400;
    const tHandle = ctx.handle(handleLayer, tToX(tempK), 332, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "T",
      pulse: true,
      attrs: { "aria-label": "Drag blackbody temperature K" },
      onDrag: {
        onMove: (px) => {
          tempK = clamp(Math.round((2600 + ((px - 120) / 400) * 5000) / 100) * 100, 2600, 7600);
          ctx.sfx.tone(240 + ((tempK - 2600) / 5000) * 260, 0.04);
          render();
        },
      },
    });

    // Planck radiance scaled in arbitrary plotting units for wavelength lambda in [0.2 .. 2.2 um]
    function planck(lamUm, T) {
      const c2 = 14388; // hc/k in um*K
      const x = c2 / (lamUm * T);
      if (x > 40) return 0;
      return safeDiv(1 / Math.pow(lamUm, 5), Math.exp(x) - 1, 0);
    }

    function rayleighJeans(lamUm, T) {
      const c2 = 14388;
      return (T / c2) / Math.pow(lamUm, 4);
    }

    function starColor(T) {
      if (T < 3600) return "#ea580c";
      if (T < 5000) return "#eab308";
      if (T < 6200) return "#f8fafc";
      return "#38bdf8";
    }

    function render() {
      layer.replaceChildren();
      const baseX = 76;
      const rightX = 568;
      const baseY = 282;
      const topY = 58;

      // Axes
      ctx.shape(layer, "line", { x1: baseX, y1: baseY, x2: rightX, y2: baseY, stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: baseX, y1: topY, x2: baseX, y2: baseY, stroke: "var(--phys-svg-ink)", "stroke-width": 2 });

      // Visible light rainbow band [0.4 .. 0.7 um]
      const lamToX = (l) => baseX + ((l - 0.2) / 2.0) * (rightX - baseX);
      ctx.shape(layer, "rect", {
        x: lamToX(0.4),
        y: topY,
        width: lamToX(0.7) - lamToX(0.4),
        height: baseY - topY,
        fill: "var(--phys-svg-amber-soft)",
      });
      callout(ctx, layer, (lamToX(0.4) + lamToX(0.7)) * 0.5, topY + 20, "Visible", {
        color: "var(--phys-svg-amber)",
        fontSize: 11,
      });

      // Normalize to 7600K peak ~ 31
      const norm = 31;
      const pPts = [];
      const rjPts = [];
      for (let i = 0; i <= 80; i++) {
        const lam = 0.2 + (i / 80) * 2.0;
        const px = lamToX(lam);
        const py = clamp(baseY - (planck(lam, tempK) / norm) * (baseY - topY), topY, baseY);
        pPts.push([px, py]);
        const rjy = baseY - (rayleighJeans(lam, tempK) / norm) * (baseY - topY);
        if (rjy >= topY - 4) rjPts.push([px, clamp(rjy, topY, baseY)]);
      }

      if (showClassical && rjPts.length > 2) {
        ctx.shape(layer, "path", { d: pathFromPoints(rjPts), fill: "none", stroke: "var(--phys-svg-coral)", "stroke-width": 2.6, "stroke-dasharray": "6 4" });
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pPts), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 4 });

      // Glowing star swatch
      ctx.shape(layer, "circle", { cx: 520, cy: 108, r: 22, fill: starColor(tempK), stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 520, y: 146, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `${tempK} K`);

      // Temperature rail
      ctx.shape(layer, "line", { x1: 120, y1: 332, x2: 520, y2: 332, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Cavity Temperature T = ${tempK} K`);
      moveHandle(tHandle, tToX(tempK), 332);

      const wienNm = Math.round(2898000 / tempK);
      ctx.status(`Wien Peak λ_max = ${wienNm} nm! Quantum E = hf photons stop the classical UV divergence!`);
      addReadout(ctx, [
        ["Temperature T", `${tempK} K`, "var(--phys-svg-amber)"],
        ["Wien Peak λ_max", `${wienNm} nm`, "var(--phys-svg-blue)"],
        ["Classical UV Curve", showClassical ? "Diverges (Shown)" : "Hidden", "var(--phys-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Toggle Rayleigh-Jeans UV", () => {
        showClassical = !showClassical;
        ctx.sfx.pop();
        render();
      }, { className: "phys-btn-coral" }),
      ctx.btn("Sun (5800 K)", () => {
        tempK = 5800;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "lagrangian-action",
      tier: "ug",
      icon: "🎯",
      title: "Lagrangian L = T − V & Action",
      prompt: "Drag the middle knot δy to bend the trajectory—prove the true parabola minimizes Action S!",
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
      id: "coupled-oscillators-modes",
      tier: "ug",
      icon: "🔗",
      title: "Coupled Oscillators & Normal Modes",
      prompt: "Drag two carts and watch energy beat back and forth, or excite pure symmetric/antisymmetric modes!",
      speech: {
        en: "Pull the coupled masses to compare beating energy transfer with pure symmetric and anti-phase normal modes!",
        fr: "Écarte les deux masses couplées pour voir les battements d’énergie et les modes propres purs !",
        zh: "拉动两个耦合振子，观察能量来回拍频传递和纯粹对称/反对称简正模！",
        yue: "拉動兩個耦合振子，觀察能量來回傳遞同純粹對稱/反對稱簡正模！",
      },
      biggerIdea: {
        summary: "Any jiggle of two coupled carts is a mixture of two clean normal modes: moving together (ω₁) or moving opposite (ω₂). Mixing them creates beats where energy sloshes back and forth!",
        formula: "ω₁ = √(k / m),  ω₂ = √((k + 2k_c) / m)",
        note: "Normal modes diagonalize molecule vibrations, bridge sway, and crystal phonons!",
      },
      mount: (ctx) => mountCoupledOscillators(wrapCtx(ctx)),
    },
    {
      id: "rigid-body-inertia-top",
      tier: "ug",
      icon: "🪀",
      title: "Inertia Tensor & Euler Top",
      prompt: "Tilt the spinning top's axis and adjust spin ω to balance gravity torque against precession!",
      speech: {
        en: "Tilt the spinning top and change its spin speed to see how angular momentum drives steady precession!",
        fr: "Incline la toupie et change sa vitesse de rotation pour observer la précession gyroscopique !",
        zh: "倾斜旋转陀螺并改变转速，观察角动量怎样抵抗重力矩并引起进动！",
        yue: "傾斜旋轉陀螺再改變轉速，觀察角動量點樣抵抗重力矩引起進動！",
      },
      biggerIdea: {
        summary: "Instead of tipping over under gravity's torque τ = r × mg, a fast flywheel sweeps its spin angular momentum L sideways around a cone at precession rate Ω_p = τ / L!",
        formula: "τ = dL/dt = Ω_p × L ⇒ Ω_p = m g r / (I₃ ω₃)",
        note: "Faster spin ω₃ gives a larger L, making the gyroscope precess more slowly and stand steadier.",
      },
      mount: (ctx) => mountEulerTop(wrapCtx(ctx)),
    },
    {
      id: "relativity-minkowski",
      tier: "ug",
      icon: "🚀",
      title: "Spacetime Minkowski & Twin Paradox",
      prompt: "Slide rocket speed v/c toward 0.9c—watch Minkowski axes scissor and the moving clock slow!",
      speech: {
        en: "Slide the rocket velocity close to light speed to tilt spacetime axes and slow down the moving light clock!",
        fr: "Fais glisser la vitesse vers celle de la lumière pour incliner les axes de Minkowski et ralentir l’horloge !",
        zh: "把火箭速度滑向光速，看看闵可夫斯基时空轴如何倾斜，运动时钟如何变慢！",
        yue: "將火箭速度推近光速，睇下閔可夫斯基時空軸點樣傾斜，移動時鐘點樣變慢！",
      },
      biggerIdea: {
        summary: "Because light ALWAYS travels at speed c for every observer, a photon bouncing inside a fast rocket travels a longer diagonal path — forcing the moving clock to tick slower by the Lorentz factor γ!",
        formula: "γ = 1 / √(1 − v²/c²) · Δτ = Δt / γ",
        note: "In the Twin Paradox, the traveling twin turns around across two inertial frames and returns measurably younger!",
      },
      mount: (ctx) => mountRelativity(wrapCtx(ctx)),
    },
    {
      id: "maxwell-faraday-poynting",
      tier: "ug",
      icon: "⚡",
      title: "Faraday Induction & Poynting Flux",
      prompt: "Drag the magnet through the coil fast or slow to spike EMF = −dΦ_B/dt and light the bulb!",
      speech: {
        en: "Slide the magnet rapidly through the copper coil to generate voltage and send Poynting energy to the bulb!",
        fr: "Fais glisser l’aimant rapidement dans la bobine pour induire une tension et allumer l’ampoule !",
        zh: "快速把磁铁推进或拉出铜线圈，产生感应电动势点亮灯泡并观察坡印亭能流！",
        yue: "快速將磁石推入或者拉出銅線圈，產生感應電動勢點亮燈泡並觀察坡印亭能流！",
      },
      biggerIdea: {
        summary: "A stationary magnet next to a coil generates zero voltage. Only CHANGING magnetic flux induces an electric loop ℰ = −dΦ_B/dt, pushing power along the wires via the Poynting vector S = (E × B)/μ₀!",
        formula: "ℰ = −dΦ_B / dt · Poynting S = (E × B) / μ₀",
        note: "Every wind turbine, hydro dam, and bike dynamo converts mechanical motion into electricity with Faraday's law.",
      },
      mount: (ctx) => mountFaradayPoynting(wrapCtx(ctx)),
    },
    {
      id: "ideal-gas-carnot",
      tier: "ug",
      icon: "🔥",
      title: "Carnot Cycle & Entropy dS",
      prompt: "Drag the piston to squeeze molecules and watch P, V, T dance on the Carnot P–V diagram!",
      speech: {
        en: "Squeeze the piston! Watch faster molecules raise pressure and heat up during adiabatic compression!",
        fr: "Pousse le piston ! Regarde les molécules accélérer et la pression grimper sur le diagramme P–V !",
        zh: "推拉活塞压缩气体，看看分子运动速度和压强体积温度曲线怎样变化！",
        yue: "推拉活塞壓縮氣體，睇下分子速度同埋壓力體積溫度曲線點樣變化！",
      },
      biggerIdea: {
        summary: "Temperature measures average molecular kinetic energy, while pressure counts how hard and often molecules bounce off the walls. Reversible Carnot engines run between isothermal (dQ = T dS) and adiabatic (dS = 0) strokes.",
        formula: "PV = nRT · Adiabatic P V^γ = const · η_Carnot = 1 − T_c / T_h",
        note: "No heat engine operating between T_h and T_c can exceed Carnot efficiency without violating the Second Law.",
      },
      mount: (ctx) => mountIdealGas(wrapCtx(ctx)),
    },
    {
      id: "standing-double-slit",
      tier: "ug",
      icon: "🌊",
      title: "Thin-Film & Double-Slit Diffraction",
      prompt: "Drag slit spacing d or film thickness to shift constructive bright fringes and rainbow interference!",
      speech: {
        en: "Drag the slit spacing, inspect soap thin-film reflections, or switch to standing wave harmonics!",
        fr: "Modifie l’écartement des fentes, l’épaisseur du film de savon ou les harmoniques d’onde !",
        zh: "拖动双缝间距、肥皂膜厚度或切换到驻波，观察波的相长和相消干涉！",
        yue: "拖動雙縫間距、番梘泡膜厚度或者切換駐波，觀察波嘅相長同相消干涉！",
      },
      biggerIdea: {
        summary: "When waves from two slits or two soap-film faces arrive in step, they reinforce brightly; half a wavelength out of step cancels to darkness! Thin soap bubbles shimmer because thickness selects which color reinforces.",
        formula: "Double slit: d sin θ = mλ · Thin film: 2 n t = (m + ½) λ",
        note: "Anti-reflective coatings on camera lenses use destructive thin-film interference.",
      },
      mount: (ctx) => mountWavesInterference(wrapCtx(ctx)),
    },
    {
      id: "navier-stokes-bernoulli",
      tier: "ug",
      icon: "💧",
      title: "Bernoulli Venturi & Poiseuille Flow",
      prompt: "Squeeze the pipe throat to accelerate fluid velocity and watch static pressure drop!",
      speech: {
        en: "Pinch the Venturi pipe narrower to speed up the water stream and watch pressure drop in the throat!",
        fr: "Resserre le col du tube de Venturi pour accélérer le fluide et voir chuter la pression statique !",
        zh: "把文丘里管喉部捏窄，看水流加速的同时静压水柱明显下降！",
        yue: "將文丘里管喉部捏窄，睇水流加速同時靜壓水柱明顯下降！",
      },
      biggerIdea: {
        summary: "Steady incompressible fluid must speed up through a narrower pipe (A₁v₁ = A₂v₂). Energy conservation forces static pressure P to drop where kinetic energy ½ρv² climbs! With viscosity, shear creates a parabolic Poiseuille profile.",
        formula: "P + ½ ρ v² = const · Poiseuille: Q = π r⁴ ΔP / (8 η L)",
        note: "Notice Q ∝ r⁴: halving an artery's radius cuts blood flow by 16× at the same pressure!",
      },
      mount: (ctx) => mountBernoulliVenturi(wrapCtx(ctx)),
    },
    {
      id: "blackbody-planck-ultraviolet",
      tier: "ug",
      icon: "☀️",
      title: "Blackbody Planck vs UV Catastrophe",
      prompt: "Drag cavity temperature T from 2600 K to 7600 K—watch Wien's peak climb while Rayleigh-Jeans blows up!",
      speech: {
        en: "Heat the glowing star hotter to shift Planck’s spectrum toward blue and avoid the classical UV catastrophe!",
        fr: "Chauffe l’étoile pour déplacer le pic de Planck vers le bleu et éviter la catastrophe ultraviolette !",
        zh: "升高黑体温度，看普朗克光谱峰值向蓝光移动并消除经典紫外灾变！",
        yue: "升高黑體溫度，睇普朗克光譜峰值移向藍光並消除經典紫外災變！",
      },
      biggerIdea: {
        summary: "Classical equipartition predicted infinite energy at short ultraviolet wavelengths! Max Planck solved the crisis in 1900 by quantizing light oscillators into energy packets E = hf, birthing quantum physics.",
        formula: "B_λ(T) = (2hc²/λ⁵) / (e^{hc/(λkT)} − 1) · λ_max T = 2898 μm·K",
        note: "Hotter stars glow blue-white (~7500 K) while cooler stars glow deep red (~3000 K).",
      },
      mount: (ctx) => mountBlackbodyPlanck(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("physics", "u4-analytical-thermo-fluids", chapters);
})();
