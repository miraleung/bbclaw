/* Unit 6 (MS / PhD): Advanced Mechatronics & Powertrain (7 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCarsKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, setReadout, ctrlRow, pathFromPoints, drawArrow, callout } = K;

  // 6.1 Aero Wake Vortex & Diffuser Stall
  function mountAeroWakeDiffuser(ctx) {
    const svg = ctx.svg("Underbody Venturi diffuser ride height and airflow stall");
    ctx.stage.append(svg);

    let rideMm = 65; // 18..110 mm
    let diffDeg = 12; // 4..24 deg

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const hHandle = ctx.handle(ctrlLayer, 320, 260 - rideMm, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "h",
      pulse: true,
      attrs: { "aria-label": "Drag rear floor ride height" },
      onDrag: {
        onMove(_, y) {
          rideMm = clamp(Math.round(280 - y), 16, 110);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const stalled = rideMm < 28 || diffDeg > 18;
      const clFloor = stalled ? 0.55 : clamp(3.2 * (55 / Math.max(25, rideMm)) * (diffDeg / 14), 0.6, 3.6);
      const downKn = (clFloor * 0.5 * 1.225 * (240 / 3.6) ** 2 * 1.8) / 1000;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
      // Road
      ctx.shape(scene, "rect", { x: 34, y: 288, width: 572, height: 22, rx: 5, fill: "#334155" });

      // Car Underfloor & Diffuser Ramp
      const floorY = 288 - rideMm * 0.95;
      const kickY = floorY - Math.tan((diffDeg * Math.PI) / 180) * 145;
      ctx.shape(scene, "path", {
        d: `M 90 ${floorY - 68} H 440 L 535 ${floorY - 38} L 535 ${kickY} L 390 ${floorY} H 110 L 90 ${floorY - 20} Z`,
        fill: "#0284c7",
        stroke: "#ffffff",
        "stroke-width": 2,
      });

      // Venturi Streamlines + Wake Vortex
      for (let i = 0; i < 3; i++) {
        const sy = lerp(floorY + 6, 282, (i + 1) / 4);
        const col = stalled ? "#fb7185" : "#38bdf8";
        ctx.shape(scene, "path", {
          d: `M 54 ${sy} H 390 Q 465 ${lerp(sy, kickY + 8, 0.7)} 586 ${stalled ? 245 + i * 16 : kickY + 8 + i * 10}`,
          fill: "none",
          stroke: col,
          "stroke-width": 2.4,
          "stroke-dasharray": stalled ? "7 5" : "",
        });
      }
      if (stalled) {
        ctx.shape(scene, "circle", { cx: 470, cy: 256, r: 22, fill: "none", stroke: "#fb7185", "stroke-width": 3, "stroke-dasharray": "8 4" });
      }
      callout(ctx, scene, 320, 56, stalled ? `DIFFUSER STALL! Wake Vortex Separation` : `Venturi Ground Effect: ${downKn.toFixed(1)} kN @ 240 km/h`, {
        fontSize: 13,
        stroke: stalled ? "#be123c" : "#047857",
      });

      ctx.shape(scene, "text", { x: 320, y: 356, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc" }, `Ride Height h = ${rideMm} mm · Diffuser Angle = ${diffDeg}°`);

      moveHandle(hHandle, 320, 280 - rideMm);
      ctx.status(stalled ? "Boundary layer choked/separated! Raise ride height >28mm or lower diffuser angle." : `Venturi tunnel accelerates air for ${downKn.toFixed(1)} kN suction!`, stalled ? "warn" : "good");
      setReadout(ctx, [
        ["Ride Height h", `${rideMm} mm`],
        ["Diffuser Angle", `${diffDeg}°`],
        ["Floor Downforce", `${downKn.toFixed(1)} kN (${stalled ? "STALLED" : "Attached"})`],
      ]);
    }

    const dChips = ctx.chipGroup(
      [
        { value: 8, label: "8° Mild" },
        { value: 13, label: "13° Optimal" },
        { value: 21, label: "21° Stall" },
      ],
      12,
      (v) => { diffDeg = Number(v); render(); },
    );
    ctx.controls.append(dChips);

    render();
  }

  // 6.2 Nonlinear Drift Equilibrium & Countersteering (StemEngines.fields.createPhasePortrait)
  function mountDriftPhasePortrait(ctx) {
    let counterSteerDeg = -18; // -30..+15 deg (negative = countersteer!)

    const portrait = StemEngines.fields.createPhasePortrait(ctx, {
      ariaLabel: "Sideslip beta vs yaw rate r nonlinear drift phase portrait",
      domain: [-0.8, 0.8], // beta (rad)
      range: [-1.4, 1.4], // r (rad/s)
      x0: 0.42,
      y0: 0.72,
      params: { delta: (counterSteerDeg * Math.PI) / 180 },
      axesOpts: { xLabel: "Sideslip β (rad)", yLabel: "Yaw r (rad/s)" },
      field: (beta, r, p) => {
        const delta = p.delta ?? -0.3;
        const fyf = 1.6 * Math.atan(4.5 * (delta - beta - 0.18 * r));
        const fyr = 1.8 * Math.atan(5.0 * (-beta + 0.18 * r));
        const dBeta = (fyf + fyr) * 0.42 - r;
        const dr = (fyf * 1.15 - fyr * 1.25) * 1.3;
        return { dx: dBeta, dy: dr };
      },
      onEval(state, eq) {
        const stable = Math.abs(state.x0) < 0.6 && counterSteerDeg < -8;
        return {
          status: stable ? `Countersteer ${counterSteerDeg}° holds controlled drift equilibrium!` : "Too little countersteer — trajectory spirals into spinout!",
          tone: stable ? "good" : "warn",
          readout: [
            ["Initial (β₀, r₀)", `(${state.x0.toFixed(2)} rad, ${state.y0.toFixed(2)} rad/s)`],
            ["Countersteer δ", `${counterSteerDeg}°`],
            ["Equilibrium Type", eq.kind],
          ],
        };
      },
    });

    const csChips = ctx.chipGroup(
      [
        { value: 6, label: "+6° Into Turn (Spin)" },
        { value: -18, label: "-18° Countersteer" },
        { value: -28, label: "-28° Deep Drift" },
      ],
      -18,
      (v) => {
        counterSteerDeg = Number(v);
        portrait.getState().params.delta = (counterSteerDeg * Math.PI) / 180;
        portrait.render();
      },
    );
    ctrlRow(ctx, [csChips]);
  }

  // 6.3 Torque-Vectoring Quadratic Programming (QP) Allocation
  function mountTorqueVectoringQp(ctx) {
    const svg = ctx.svg("4-wheel independent motor QP torque allocation within friction circles");
    ctx.stage.append(svg);

    let fxCmd = 4000; // -4000..+6000 N
    let mzCmd = 2800; // -4500..+4500 N*m
    let iceLeft = false;

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const wHandle = ctx.handle(ctrlLayer, 490 + (mzCmd / 4500) * 90, 200 - (fxCmd / 6000) * 110, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "u*",
      pulse: true,
      attrs: { "aria-label": "Drag target Fx and yaw moment Mz wrench" },
      onDrag: {
        onMove(px, py) {
          mzCmd = clamp(Math.round(((px - 490) / 90) * 4500), -4500, 4500);
          fxCmd = clamp(Math.round(((200 - py) / 110) * 6000), -4000, 6000);
          render();
        },
      },
    });

    function solveQpAllocation(fx, mz, muL, muR) {
      // 4 wheels: FL, FR, RL, RR; track half-width tw = 0.8 m; normal load N = 4000 N each
      const tw = 0.8;
      const lim = [muL * 4000, muR * 4000, muL * 4000, muR * 4000];
      // Unconstrained min-norm: Fi = Fx/4 + s_i * Mz / (4*tw)
      let f = [
        fx / 4 - mz / (4 * tw),
        fx / 4 + mz / (4 * tw),
        fx / 4 - mz / (4 * tw),
        fx / 4 + mz / (4 * tw),
      ];
      // Projected iterative QP redistribution when wheels saturate friction limits
      for (let it = 0; it < 6; it++) {
        f = f.map((v, i) => clamp(v, -lim[i], lim[i]));
        const curFx = f[0] + f[1] + f[2] + f[3];
        const curMz = ((f[1] + f[3]) - (f[0] + f[2])) * tw;
        const dFx = (fx - curFx) * 0.25;
        const dMz = (mz - curMz) / (4 * tw);
        f[0] += dFx - dMz; f[1] += dFx + dMz; f[2] += dFx - dMz; f[3] += dFx + dMz;
      }
      f = f.map((v, i) => clamp(v, -lim[i], lim[i]));
      return { f, lim };
    }

    function render() {
      scene.replaceChildren();
      const muL = iceLeft ? 0.25 : 0.9, muR = 0.9;
      const { f, lim } = solveQpAllocation(fxCmd, mzCmd, muL, muR);
      const actFx = f[0] + f[1] + f[2] + f[3];
      const actMz = ((f[1] + f[3]) - (f[0] + f[2])) * 0.8;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      // Left: Top-down 4-wheel torque vector allocation
      ctx.shape(scene, "rect", { x: 34, y: 36, width: 320, height: 328, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "rect", { x: 140, y: 92, width: 108, height: 216, rx: 18, fill: "var(--car-sky)", stroke: "#0369a1", "stroke-width": 2.5 });
      const coords = [
        { name: "FL", x: 132, y: 128, i: 0 },
        { name: "FR", x: 256, y: 128, i: 1 },
        { name: "RL", x: 132, y: 272, i: 2 },
        { name: "RR", x: 256, y: 272, i: 3 },
      ];
      coords.forEach((w) => {
        const sat = Math.abs(f[w.i]) >= lim[w.i] - 30;
        ctx.shape(scene, "rect", { x: w.x - 14, y: w.y - 24, width: 28, height: 48, rx: 6, fill: "#0f172a", stroke: sat ? "#be123c" : "#047857", "stroke-width": 2.5 });
        const len = (f[w.i] / 3600) * 56;
        drawArrow(ctx, scene, w.x, w.y, w.x, w.y - len, f[w.i] >= 0 ? "#047857" : "#be123c", { width: 4 });
        ctx.shape(scene, "text", { x: w.x + (w.i % 2 === 0 ? -46 : 46), y: w.y + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, `${w.name}: ${Math.round(f[w.i])}N`);
      });

      // Right: (Mz, Fx) Wrench Target Pad
      ctx.shape(scene, "rect", { x: 374, y: 36, width: 232, height: 328, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 490, y: 62, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Drag Target (Mz, Fx)");
      ctx.shape(scene, "line", { x1: 394, y1: 200, x2: 586, y2: 200, stroke: "var(--car-svg-grid)", "stroke-width": 2 });
      ctx.shape(scene, "line", { x1: 490, y1: 84, x2: 490, y2: 316, stroke: "var(--car-svg-grid)", "stroke-width": 2 });
      callout(ctx, scene, 490, 342, `Achieved: Fx=${Math.round(actFx)}N, Mz=${Math.round(actMz)}N·m`, { fontSize: 11 });

      moveHandle(wHandle, 490 + (mzCmd / 4500) * 90, 200 - (fxCmd / 6000) * 110);
      ctx.status(`QP Allocator tracks Fx=${Math.round(actFx)} N & Mz=${Math.round(actMz)} N·m within tire limits!`);
      setReadout(ctx, [
        ["Cmd (Fx, Mz)", `${fxCmd} N, ${mzCmd} N·m`],
        ["QP Actual", `${Math.round(actFx)} N, ${Math.round(actMz)} N·m`],
        ["Left Track μ", iceLeft ? "0.25 (Ice)" : "0.90 (Dry)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("❄️ Split-μ Ice Left", () => { iceLeft = !iceLeft; ctx.sfx.pop(); render(); }),
      ctx.btn("↗ Corner Boost", () => { fxCmd = 3600; mzCmd = 2600; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 6.4 Solid-State Dendrite & Butler-Volmer SEI Aging
  function mountSolidStateButlerVolmer(ctx) {
    const svg = ctx.svg("Butler-Volmer electrochemical kinetics and solid-state Li dendrite suppression");
    ctx.stage.append(svg);

    let overpotMv = 95; // -200 .. +200 mV
    let stackMpa = 5.0; // 0.5 .. 12 MPa

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const etaHandle = ctx.handle(ctrlLayer, 320, 180, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "η",
      pulse: true,
      attrs: { "aria-label": "Drag overpotential eta" },
      onDrag: {
        onMove(x) {
          overpotMv = clamp(Math.round(-180 + ((x - 74) / 500) * 360), -180, 180);
          render();
        },
      },
    });

    const bvCurrent = (mv) => {
      const eta = mv / 1000;
      const fRT = 38.9; // F / RT at 298K
      return 12 * (Math.exp(0.5 * fRT * eta) - Math.exp(-0.5 * fRT * eta));
    };

    function render() {
      scene.replaceChildren();
      const j = bvCurrent(overpotMv);
      const critStress = stackMpa * 1.4; // MPa suppression threshold
      const dendriteRisk = overpotMv > 115 && stackMpa < 6;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      const map = StemEngines.common.axes(ctx, scene, { x: 74, y: 40, w: 500, h: 254 }, { x: [-180, 180], y: [-180, 180] }, { xLabel: "Overpotential η (mV)", yLabel: "Current j (mA/cm²)" });

      const pts = [];
      for (let mv = -180; mv <= 180; mv += 6) {
        pts.push([map.toSvgX(mv), map.toSvgY(clamp(bvCurrent(mv), -178, 178))]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0369a1", "stroke-width": 3.5 });

      const hx = map.toSvgX(overpotMv), hy = map.toSvgY(clamp(j, -178, 178));
      callout(ctx, scene, 320, 344, dendriteRisk ? `DENDRITE FILAMENT RISK! Raise Stack Pressure > 6 MPa` : `Stack Pressure ${stackMpa.toFixed(1)} MPa · j = ${j.toFixed(1)} mA/cm²`, {
        fontSize: 12,
        stroke: dendriteRisk ? "#be123c" : "#047857",
      });

      moveHandle(etaHandle, hx, hy, dendriteRisk ? "#be123c" : "#6d28d9");
      ctx.status(dendriteRisk ? "High plating overpotential pierces solid electrolyte pores!" : `Butler-Volmer exchange current j = ${j.toFixed(1)} mA/cm² safely clamped!`, dendriteRisk ? "warn" : "good");
      setReadout(ctx, [
        ["Overpotential η", `${overpotMv} mV`],
        ["Butler-Volmer j", `${j.toFixed(1)} mA/cm²`],
        ["Stack Pressure", `${stackMpa.toFixed(1)} MPa (${dendriteRisk ? "Dendrite!" : "Dense"})`],
      ]);
    }

    const pChips = ctx.chipGroup(
      [
        { value: 1.5, label: "1.5 MPa Loose" },
        { value: 5.0, label: "5 MPa Std" },
        { value: 10.0, label: "10 MPa Clamped" },
      ],
      5.0,
      (v) => { stackMpa = Number(v); render(); },
    );
    ctx.controls.append(pChips);

    render();
  }

  // 6.5 Coupled Tire-Brush Thermo-Mechanical Grip (WLF)
  function mountTireBrushThermo(ctx) {
    const svg = ctx.svg("WLF viscoelastic tire rubber temperature vs peak friction grip");
    ctx.stage.append(svg);

    let tempC = 78; // 15..135 C
    let slipDeg = 7;

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const tHandle = ctx.handle(ctrlLayer, 320, 180, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "T°",
      pulse: true,
      attrs: { "aria-label": "Drag tire tread temperature" },
      onDrag: {
        onMove(x) {
          tempC = clamp(Math.round(15 + ((x - 74) / 500) * 120), 15, 135);
          render();
        },
      },
    });

    const gripVsTemp = (t) => 0.62 + 0.56 * Math.exp(-Math.pow((t - 82) / 36, 2));

    function render() {
      scene.replaceChildren();
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      const map = StemEngines.common.axes(ctx, scene, { x: 74, y: 40, w: 500, h: 256 }, { x: [15, 135], y: [0.5, 1.3] }, { xLabel: "Tread Temp (°C)", yLabel: "Peak μ(T)" });

      // Optimal Operating Window 65..98 C
      ctx.shape(scene, "rect", { x: map.toSvgX(65), y: 40, width: map.toSvgX(98) - map.toSvgX(65), height: 256, fill: "#10b981", opacity: 0.16 });
      const pts = [];
      for (let t = 15; t <= 135; t += 2) pts.push([map.toSvgX(t), map.toSvgY(gripVsTemp(t))]);
      ctx.shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#b45309", "stroke-width": 3.5 });

      const mu = gripVsTemp(tempC);
      const hx = map.toSvgX(tempC), hy = map.toSvgY(mu);
      const stateTxt = tempC < 50 ? "Cold Glassy Rubber (Low Hysteresis)" : tempC <= 102 ? "Optimal Viscoelastic Window!" : "Overheated Blister (Grip Drop!)";
      callout(ctx, scene, 320, 344, `${tempC}°C → μ = ${mu.toFixed(2)} · ${stateTxt}`, {
        fontSize: 12,
        stroke: tempC >= 65 && tempC <= 98 ? "#047857" : "#be123c",
      });

      moveHandle(tHandle, hx, hy);
      ctx.status(stateTxt, tempC >= 65 && tempC <= 98 ? "good" : "warn");
      setReadout(ctx, [
        ["Tread Temp", `${tempC} °C`],
        ["Peak Grip μ(T)", mu.toFixed(2)],
        ["Window", tempC < 50 ? "Cold" : tempC <= 102 ? "Peak Window" : "Overheated"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("❄️ 25°C Cold Outlap", () => { tempC = 25; ctx.sfx.pop(); render(); }),
      ctx.btn("🏁 82°C Peak Slick", () => { tempC = 82; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("🔥 128°C Blistered", () => { tempC = 128; ctx.sfx.boing(); render(); }),
    ]);

    render();
  }

  // 6.6 Crashworthiness Explicit FEA Honeycomb Crush (<canvas> + SVG handle)
  function mountCrashFeaHoneycomb(ctx) {
    const W = 640, H = 400;
    const wrap = ctx.E("div", { class: "car-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: W, height: H });
    const svg = ctx.svg("Explicit 1D-2D FEA honeycomb crash-box progressive buckling", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const N = 16;
    let u = new Float64Array(N);
    let v = new Float64Array(N);
    let impactV = 16; // m/s (58 km/h)
    let running = false;

    function resetFea() {
      u.fill(0);
      v.fill(0);
      v[0] = impactV;
      running = false;
    }
    resetFea();

    const ctrlLayer = ctx.shape(svg, "g", {});
    const vHandle = ctx.handle(ctrlLayer, 140 + ((impactV - 8) / 18) * 360, 344, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "V₀",
      pulse: true,
      attrs: { "aria-label": "Drag crash impact speed V0" },
      onDrag: {
        onMove(x) {
          impactV = clamp(Math.round(8 + ((x - 140) / 360) * 18), 8, 26);
          moveHandle(vHandle, 140 + ((impactV - 8) / 18) * 360, 344);
          if (!running) v[0] = impactV;
        },
      },
    });

    const overlay = ctx.shape(svg, "g", { "pointer-events": "none" });
    ctx.shape(overlay, "rect", { x: 140, y: 338, width: 360, height: 12, rx: 6, fill: "rgba(148,163,184,0.35)" });
    callout(ctx, overlay, 175, 34, "Explicit FEA Honeycomb Buckling", { fontSize: 12.5 });

    const g2d = canvas.getContext("2d");
    let rafId = null;

    function stepFea() {
      const dt = 0.004;
      const kElas = 3200;
      const fYield = 240;
      const nextA = new Float64Array(N);
      for (let i = 0; i < N - 1; i++) {
        const comp = Math.max(0, u[i] - u[i + 1]);
        const fSpring = Math.min(fYield, comp * kElas); // elastic-perfectly plastic honeycomb plateau!
        const m = i === 0 ? 12 : 1.0;
        nextA[i] -= fSpring / m;
        nextA[i + 1] += fSpring / (i + 1 === N - 1 ? 1e6 : 1.0); // rigid wall at N-1
      }
      for (let i = 0; i < N - 1; i++) {
        v[i] = Math.max(0, v[i] + nextA[i] * dt);
        u[i] = clamp(u[i] + v[i] * dt, 0, 220);
        if (i > 0 && u[i] > u[i - 1] - 4) u[i] = Math.max(0, u[i - 1] - 4);
      }
      if (v[0] <= 0.15) running = false;
    }

    function tick() {
      if (running) {
        for (let s = 0; s < 3; s++) stepFea();
      }

      if (g2d) {
        g2d.clearRect(0, 0, W, H);
        g2d.fillStyle = "#0f172a";
        g2d.fillRect(0, 0, W, H);

        // Rigid barrier wall at x=560
        g2d.fillStyle = "#64748b";
        g2d.fillRect(556, 80, 32, 210);

        // Draw honeycomb crash cells
        const baseL = 24;
        for (let i = 0; i < N - 1; i++) {
          const x0 = 130 + i * baseL + u[i];
          const x1 = 130 + (i + 1) * baseL + u[i + 1];
          const w = Math.max(6, x1 - x0);
          const strain = 1 - w / baseL;
          const r = Math.round(lerp(56, 239, clamp(strain * 1.4, 0, 1)));
          const g = Math.round(lerp(189, 68, clamp(strain * 1.4, 0, 1)));
          const b = Math.round(lerp(248, 68, clamp(strain * 1.4, 0, 1)));
          g2d.fillStyle = `rgb(${r},${g},${b})`;
          g2d.strokeStyle = "#f8fafc";
          g2d.lineWidth = 2;
          const bulge = strain * 28;
          g2d.fillRect(x0, 130 - bulge * 0.5, w, 110 + bulge);
          g2d.strokeRect(x0, 130 - bulge * 0.5, w, 110 + bulge);
        }

        // Moving rigid cabin mass block
        g2d.fillStyle = "#0284c7";
        g2d.fillRect(56 + u[0], 116, 74, 138);
      }

      const crushPct = Math.round((u[0] / 200) * 100);
      ctx.status(`Impact V₀=${impactV} m/s · Crush ${crushPct}% · Residual Speed ${v[0].toFixed(1)} m/s`);
      setReadout(ctx, [
        ["Impact V₀", `${impactV} m/s (${Math.round(impactV * 3.6)} km/h)`],
        ["Honeycomb Crush", `${crushPct}%`],
        ["Cabin Speed", `${v[0].toFixed(1)} m/s`],
      ]);
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    ctrlRow(ctx, [
      ctx.btn("▶ Run Explicit FEA", () => { resetFea(); running = true; ctx.sfx.whoosh(); }, { primary: true }),
      ctx.btn("↺ Reset Mesh", () => { resetFea(); ctx.sfx.pop(); }),
    ]);
  }

  // 6.7 Hydrogen PEM Fuel-Cell ECMS Power Split
  function mountPemFuelCell(ctx) {
    const svg = ctx.svg("Hydrogen PEM fuel cell hybrid ECMS power split optimization");
    ctx.stage.append(svg);

    let eqFactor = 2.4; // 1.2 .. 3.8 Pontryagin s
    let loadKw = 55; // 15..110 kW

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const sHandle = ctx.handle(ctrlLayer, 140 + ((eqFactor - 1.2) / 2.6) * 360, 338, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "s",
      pulse: true,
      attrs: { "aria-label": "Drag ECMS equivalence factor s" },
      onDrag: {
        onMove(x) {
          eqFactor = clamp(1.2 + ((x - 140) / 360) * 2.6, 1.2, 3.8);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      // Optimal FC power shifts up as equivalence factor s increases (preserving battery SoC)
      const pFcOpt = clamp(loadKw * (0.45 + (eqFactor - 1.2) * 0.22), 12, 85);
      const pBatt = loadKw - pFcOpt;
      const fcEff = 0.62 - 0.14 * Math.pow((pFcOpt - 32) / 55, 2);
      const h2GramsPerSec = (pFcOpt / (120 * Math.max(0.35, fcEff)));

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `ECMS Power Split @ ${loadKw} kW Road Demand`);

      // Fuel Cell & Battery bars
      ctx.shape(scene, "rect", { x: 64, y: 84, width: 220, height: 150, rx: 14, fill: "var(--car-sky)", stroke: "#0369a1", "stroke-width": 2 });
      ctx.shape(scene, "text", { x: 174, y: 120, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--car-sky-ink)" }, "H₂ PEM Fuel Cell");
      ctx.shape(scene, "text", { x: 174, y: 162, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--car-sky-ink)" }, `${pFcOpt.toFixed(1)} kW`);
      ctx.shape(scene, "text", { x: 174, y: 198, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--car-sky-ink)" }, `Eff: ${Math.round(fcEff * 100)}% · ${h2GramsPerSec.toFixed(2)} g H₂/s`);

      ctx.shape(scene, "rect", { x: 356, y: 84, width: 220, height: 150, rx: 14, fill: pBatt >= 0 ? "var(--car-mint)" : "var(--car-amber)", stroke: pBatt >= 0 ? "#047857" : "#b45309", "stroke-width": 2 });
      ctx.shape(scene, "text", { x: 466, y: 120, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--car-svg-ink)" }, "Buffer Battery");
      ctx.shape(scene, "text", { x: 466, y: 162, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--car-svg-ink)" }, `${pBatt >= 0 ? "+" : ""}${pBatt.toFixed(1)} kW`);
      ctx.shape(scene, "text", { x: 466, y: 198, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--car-svg-ink)" }, pBatt >= 0 ? "Discharging Assist" : "Recharging Buffer!");

      callout(ctx, scene, 320, 276, `Equivalence Costate s = ${eqFactor.toFixed(2)} · Total Wheel = ${(pFcOpt + pBatt).toFixed(0)} kW`, { fontSize: 12 });

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Pontryagin Equivalence Factor s = ${eqFactor.toFixed(2)}`);

      moveHandle(sHandle, 140 + ((eqFactor - 1.2) / 2.6) * 360, 338);
      ctx.status(`ECMS runs PEM stack near peak ${Math.round(fcEff * 100)}% efficiency while battery absorbs transients!`);
      setReadout(ctx, [
        ["PEM Fuel Cell", `${pFcOpt.toFixed(1)} kW (${Math.round(fcEff * 100)}%)`],
        ["Buffer Battery", `${pBatt >= 0 ? "+" : ""}${pBatt.toFixed(1)} kW`],
        ["H₂ Rate", `${h2GramsPerSec.toFixed(2)} g/s`],
      ]);
    }

    const lChips = ctx.chipGroup(
      [
        { value: 25, label: "25 kW City" },
        { value: 55, label: "55 kW Highway" },
        { value: 95, label: "95 kW Climb" },
      ],
      55,
      (v) => { loadKw = Number(v); render(); },
    );
    ctx.controls.append(lChips);

    render();
  }

  const chapters = [
    {
      id: "aero-wake-diffuser",
      tier: "ms",
      icon: "🌪️",
      title: "Aero Wake & Diffuser Stall",
      prompt: "Drop rear ride height h and steepen diffuser angle until Venturi suction stalls!",
      speech: {
        en: "Lower the car's rear diffuser toward the asphalt to build Venturi ground-effect suction without stalling.",
        fr: "Abaisse le diffuseur arrière vers l'asphalte pour générer de l'effet de sol Venturi sans décrocher.",
        zh: "降低车尾扩散器离地高度并调节角度，体验文丘里地面效应与临界失速分离。",
        yue: "降低車尾擴散器離地高度同調較角度，睇吓文丘里地面效應同氣流失速。",
      },
      biggerIdea: {
        summary: "An underbody Venturi tunnel speeds up airflow under the car to create low-pressure suction with far less drag than tall wings—but slamming too low chokes and stalls the wake!",
        formula: "C_p = 1 − (V_floor / V_∞)² · Stall if h < h_crit",
        note: "Smooth vortex strakes along diffuser fences seal the low-pressure floor against side air leaks.",
      },
      mount: (ctx) => mountAeroWakeDiffuser(wrapCtx(ctx)),
    },
    {
      id: "drift-phase-portrait",
      tier: "ms",
      icon: "🌀",
      title: "Drift Phase Portrait",
      prompt: "Drag initial (β, r) sideslip-yaw state on the nonlinear phase portrait and countersteer!",
      speech: {
        en: "Drag the starting sideslip and yaw state on the phase portrait and switch steering into a stabilizing countersteer.",
        fr: "Déplace l'état initial dérive-lacet sur le portrait de phase et contre-braque pour stabiliser la glisse.",
        zh: "在非线性侧偏角与横摆角速度相图上拖动初始状态，体验反打方向稳定漂移平衡点。",
        yue: "喺側偏角同橫擺角速度相圖拖動初始狀態，睇吓反打軚點樣穩定飄移。",
      },
      biggerIdea: {
        summary: "Sustained drifting rides right near an unstable saddle equilibrium in the (β, r) phase plane! Countersteering shifts the vector field equilibrium to match the driver's curve.",
        formula: "β̇ = (F_yf + F_yr) / (m V) − r,   I_z ṙ = a F_yf − b F_yr",
        note: "Without timely countersteer, the trajectory shoots across the separatrix into a spinout.",
      },
      mount: (ctx) => mountDriftPhasePortrait(wrapCtx(ctx)),
    },
    {
      id: "torque-vectoring-qp",
      tier: "ms",
      icon: "🎛️",
      title: "QP Torque Vectoring",
      prompt: "Drag target (Fx, Mz) wrench and watch QP allocate 4 wheel torques inside friction limits!",
      speech: {
        en: "Drag the target drive force and yaw moment and watch quadratic programming distribute torque across four motors.",
        fr: "Déplace la force et le moment de lacet cibles pour voir l'optimisation quadratique répartir les couples aux quatre roues.",
        zh: "拖动目标纵向推力与横摆力矩，观察二次规划如何在四轮摩擦极限内最优分配电机扭矩。",
        yue: "拉動目標推力同轉向力矩，睇吓二次規劃點樣喺四輪抓地極限內分配扭力。",
      },
      biggerIdea: {
        summary: "With 4 independent hub motors, an EV has 4 actuators for 2 wrench targets (F_x, M_z)—an over-actuated system solved every millisecond via constrained Quadratic Programming.",
        formula: "min ½ τ^T W τ   s.t.  B τ = [F_x, M_z]^T,  |τ_i| ≤ μ_i N_i R",
        note: "When left wheels hit ice, QP automatically shifts torque demand onto the high-grip right wheels!",
      },
      mount: (ctx) => mountTorqueVectoringQp(wrapCtx(ctx)),
    },
    {
      id: "solid-state-butler-volmer",
      tier: "phd",
      icon: "🔋",
      title: "Solid-State Butler-Volmer",
      prompt: "Tune stack pressure & overpotential η to suppress Li dendrite growth through SEI pores!",
      speech: {
        en: "Adjust plating overpotential and mechanical stack pressure to prevent lithium dendrites from piercing the solid electrolyte.",
        fr: "Ajuste la surtension et la pression d'empilement pour bloquer la croissance des dendrites de lithium.",
        zh: "调节电化学过电位与电堆夹紧压力，探索抑制固态电池锂枝晶生长的巴特勒-福尔默动力学。",
        yue: "調節過電位同電池堆壓力，睇吓點樣抑制固態電池鋰枝晶穿透。",
      },
      biggerIdea: {
        summary: "Butler-Volmer kinetics govern how fast Li⁺ ions plate onto the anode under overpotential η. High external stack pressure suppresses void formation and metallic dendrite filaments.",
        formula: "j = j_0 [exp(α F η / RT) − exp(−(1−α) F η / RT)]",
        note: "Solid-state ceramic separators (LLZO) offer high shear modulus to resist dendrite crack propagation.",
      },
      mount: (ctx) => mountSolidStateButlerVolmer(wrapCtx(ctx)),
    },
    {
      id: "coupled-tire-brush-thermo",
      tier: "phd",
      icon: "🔥",
      title: "Thermo-Mechanical Tire Brush",
      prompt: "Sweep carcass temperature T from cold glass to blistered hot to trace WLF peak grip!",
      speech: {
        en: "Sweep tire tread temperature from cold pavement to blistered overheating to see the viscoelastic peak grip window.",
        fr: "Fais varier la température de gomme du froid glacial à la surchauffe pour trouver la fenêtre d'adhérence WLF.",
        zh: "将轮胎胎面温度从低温玻璃态扫过最佳工作窗口至过热起泡区，观察粘弹摩擦峰值。",
        yue: "將車胎溫度由凍胎拉去最佳工作區再到過熱起泡，睇吓黏彈抓地力變化。",
      },
      biggerIdea: {
        summary: "Tire rubber friction is a viscoelastic hysteresis loss governed by the Williams-Landel-Ferry (WLF) frequency-temperature equivalence: too cold is glassy and slick; too hot softens and tears.",
        formula: "log₁₀ a_T = −C_1 (T − T_r) / (C_2 + T − T_r)",
        note: "Formula tires target a tight 75–95°C core window—too cold on safety car restarts causes sudden snap oversteer.",
      },
      mount: (ctx) => mountTireBrushThermo(wrapCtx(ctx)),
    },
    {
      id: "crash-fea-honeycomb",
      tier: "ms",
      icon: "💥",
      title: "Explicit FEA Honeycomb Crush",
      prompt: "Launch the impactor into the 2D FEA honeycomb mesh and watch progressive plastic buckling!",
      speech: {
        en: "Run the explicit finite-element impact simulation to watch progressive plastic folding absorb kinetic energy.",
        fr: "Lance la simulation éléments finis explicite pour voir le flambage progressif absorber l'énergie cinétique.",
        zh: "运行显式有限元碰撞仿真，观察蜂窝吸能盒如何以逐级塑性屈曲平稳吸收动能。",
        yue: "運行顯式有限元撞擊模擬，睇吓蜂巢結構點樣逐級屈曲吸走動能。",
      },
      biggerIdea: {
        summary: "Explicit Finite Element Analysis integrates F = ma across tiny CFL time steps Δt ≤ L_min / c. An ideal crash rail folds at a constant plateau force without spiking cabin acceleration.",
        formula: "M ü + F_int(u) = F_ext,   Δt ≤ L_min / √(E / ρ)",
        note: "Aluminum extrusions and carbon-fiber crush cones achieve high specific energy absorption (J/kg).",
      },
      mount: (ctx) => mountCrashFeaHoneycomb(wrapCtx(ctx)),
    },
    {
      id: "pem-fuel-cell-hybrid",
      tier: "phd",
      icon: "💧",
      title: "H₂ PEM Fuel-Cell ECMS",
      prompt: "Tune Pontryagin equivalence s to split highway climbs between H₂ stack and buffer battery!",
      speech: {
        en: "Slide the Pontryagin equivalence factor to balance hydrogen fuel-cell power against buffer battery assist.",
        fr: "Règle le facteur d'équivalence de Pontryagin pour optimiser le partage entre pile à hydrogène et batterie.",
        zh: "调节庞特里亚金等效因子，在氢燃料电池栈效率甜区与缓冲电池之间实现实时最优功率分配。",
        yue: "調較龐特里亞金等效因子，令氫燃料電池同緩衝電池達到最慳氫氣嘅功率分配。",
      },
      biggerIdea: {
        summary: "Equivalent Consumption Minimization Strategy (ECMS) converts battery electric power into equivalent hydrogen mass flow via costate s, letting the fuel cell cruise in its 60% peak efficiency zone.",
        formula: "min (ṁ_H2(P_fc) + s · P_batt / Q_LHV)",
        note: "Heavy trucks and long-haul coaches pair PEM fuel cells with small high-power Li-ion buffers for regenerative braking.",
      },
      mount: (ctx) => mountPemFuelCell(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("cars", "u6-advanced-mechatronics", chapters);
})();
