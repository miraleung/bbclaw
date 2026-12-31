/* Unit 4 (Undergraduate): Vehicle Dynamics & Powertrains (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCarsKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, setReadout, ctrlRow, pathFromPoints, drawArrow, callout, makeSvgButton } = K;

  // 4.1 (Preserved): Gearbox, Clutch & Differential Torque
  function mountDrivetrainDiff(ctx) {
    const svg = ctx.svg("Manual Transmission, Clutch, and Open vs Limited-Slip Differential");
    ctx.stage.append(svg);

    const gears = [
      { name: "1st", ratio: 3.6 },
      { name: "2nd", ratio: 2.1 },
      { name: "3rd", ratio: 1.4 },
      { name: "4th", ratio: 1.0 },
      { name: "5th", ratio: 0.8 },
    ];
    let gearIdx = 0;
    let clutchEngaged = true;
    let lsd = false;
    let leftIce = false;
    let spinL = 0;
    let spinR = 0;
    let rafId = null;
    let last = performance.now();

    ctx.shape(svg, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });

    const leftPatch = ctx.shape(svg, "rect", { x: 400, y: 40, width: 170, height: 118, rx: 14, fill: "#334155", style: "cursor:pointer" });
    const leftPatchTxt = ctx.shape(svg, "text", { x: 485, y: 60, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff", "pointer-events": "none" }, "Dry Asphalt (μ=0.9)");
    ctx.shape(svg, "rect", { x: 400, y: 242, width: 170, height: 118, rx: 14, fill: "#334155" });
    ctx.shape(svg, "text", { x: 485, y: 348, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fff" }, "Dry Asphalt (μ=0.9)");
    makeSvgButton(leftPatch, "Toggle left wheel ice patch", () => {
      leftIce = !leftIce;
      ctx.sfx.pop();
      render();
    });

    ctx.shape(svg, "rect", { x: 46, y: 158, width: 84, height: 84, rx: 12, fill: "#c2410c", stroke: "var(--ink)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 88, y: 196, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#fff" }, "Engine");
    ctx.shape(svg, "text", { x: 88, y: 214, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "#fff" }, "200 N·m");

    const clutchLine = ctx.shape(svg, "rect", { x: 148, y: 168, width: 22, height: 64, rx: 6, fill: "#10b981", stroke: "var(--ink)", "stroke-width": 2, style: "cursor:pointer" });
    ctx.shape(svg, "text", { x: 159, y: 252, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "Clutch");
    makeSvgButton(clutchLine, "Toggle clutch engagement", () => {
      clutchEngaged = !clutchEngaged;
      ctx.sfx.pop();
      render();
    });

    ctx.shape(svg, "rect", { x: 194, y: 154, width: 124, height: 92, rx: 12, fill: "#2563eb", stroke: "var(--ink)", "stroke-width": 2 });
    const gearTxt = ctx.shape(svg, "text", { x: 256, y: 196, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#fff" }, "1st · 3.6:1");
    const axleTorqueTxt = ctx.shape(svg, "text", { x: 256, y: 218, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#ffffff" }, "2160 N·m");

    ctx.shape(svg, "line", { x1: 318, y1: 200, x2: 454, y2: 200, stroke: "#64748b", "stroke-width": 10 });
    const diffBox = ctx.shape(svg, "circle", { cx: 485, cy: 200, r: 30, fill: "#7c3aed", stroke: "#fff", "stroke-width": 2.5, style: "cursor:pointer" });
    const diffTxt = ctx.shape(svg, "text", { x: 485, y: 204, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fff", "pointer-events": "none" }, "OPEN");
    makeSvgButton(diffBox, "Toggle Open vs LSD differential", () => {
      lsd = !lsd;
      ctx.sfx.chime();
      render();
    });

    ctx.shape(svg, "line", { x1: 485, y1: 112, x2: 485, y2: 288, stroke: "#64748b", "stroke-width": 8 });
    const wheelL = ctx.shape(svg, "rect", { x: 454, y: 74, width: 62, height: 42, rx: 8, fill: "#0f172a", stroke: "#cbd5e1", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 454, y: 284, width: 62, height: 42, rx: 8, fill: "#0f172a", stroke: "#cbd5e1", "stroke-width": 2 });
    const treadL = ctx.shape(svg, "line", { x1: 460, y1: 95, x2: 510, y2: 95, stroke: "#fde047", "stroke-width": 4 });
    const treadR = ctx.shape(svg, "line", { x1: 460, y1: 305, x2: 510, y2: 305, stroke: "#fde047", "stroke-width": 4 });

    const tqL = ctx.shape(svg, "text", { x: 526, y: 100, "font-size": 12, "font-weight": 800, fill: "#fff" }, "50%");
    const tqR = ctx.shape(svg, "text", { x: 526, y: 310, "font-size": 12, "font-weight": 800, fill: "#fff" }, "50%");

    function computePhysics() {
      const r = gears[gearIdx].ratio;
      const totalRatio = r * 3.0;
      const axleTq = clutchEngaged ? Math.round(200 * totalRatio) : 0;
      let rpmL = 0, rpmR = 0, splitL = 50, splitR = 50, carKmh = 0;
      if (clutchEngaged) {
        const baseWheelRpm = Math.round(2400 / totalRatio);
        if (!leftIce) {
          rpmL = baseWheelRpm;
          rpmR = baseWheelRpm;
          carKmh = Math.round(baseWheelRpm * 0.11);
        } else if (!lsd) {
          rpmL = baseWheelRpm * 2;
          rpmR = 12;
          splitL = 50;
          splitR = 50;
          carKmh = 4;
        } else {
          rpmL = Math.round(baseWheelRpm * 0.9);
          rpmR = Math.round(baseWheelRpm * 0.9);
          splitL = 18;
          splitR = 82;
          carKmh = Math.round(baseWheelRpm * 0.095);
        }
      }
      return { r, axleTq, rpmL, rpmR, splitL, splitR, carKmh };
    }

    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const ph = computePhysics();
      spinL = (spinL + dt * ph.rpmL * 0.4) % 36;
      spinR = (spinR + dt * ph.rpmR * 0.4) % 36;
      treadL.setAttribute("y1", 80 + spinL * 0.8);
      treadL.setAttribute("y2", 80 + spinL * 0.8);
      treadR.setAttribute("y1", 290 + spinR * 0.8);
      treadR.setAttribute("y2", 290 + spinR * 0.8);
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      const ph = computePhysics();
      leftPatch.setAttribute("fill", leftIce ? "#38bdf8" : "#334155");
      leftPatchTxt.setAttribute("fill", leftIce ? "#0f172a" : "#ffffff");
      leftPatchTxt.textContent = leftIce ? "Blue Ice (μ=0.1)" : "Dry Asphalt (μ=0.9)";
      tqL.setAttribute("fill", leftIce ? "#0f172a" : "#ffffff");
      clutchLine.setAttribute("fill", clutchEngaged ? "#10b981" : "#94a3b8");
      clutchLine.setAttribute("x", clutchEngaged ? "148" : "138");
      gearTxt.textContent = `${gears[gearIdx].name} · ${ph.r}:1`;
      axleTorqueTxt.textContent = `${ph.axleTq} N·m`;
      diffBox.setAttribute("fill", lsd ? "#047857" : "#6d28d9");
      diffTxt.textContent = lsd ? "LSD" : "OPEN";
      tqL.textContent = `${ph.splitL}%`;
      tqR.textContent = `${ph.splitR}%`;
      wheelL.setAttribute("stroke", leftIce && !lsd && clutchEngaged ? "#ef4444" : "#cbd5e1");

      if (!clutchEngaged) ctx.status("Clutch disengaged — engine freewheeling, 0 N·m to wheels.");
      else if (leftIce && !lsd) ctx.status("Open Diff on Ice! Left wheel spins freely while right wheel stalls.", "warn");
      else if (leftIce && lsd) ctx.status("LSD locked torque (82%) to gripping right wheel — pulling off ice!", "good");
      else ctx.status(`${gears[gearIdx].name} gear: ${ph.axleTq} N·m axle torque · ${ph.carKmh} km/h`);

      setReadout(ctx, [
        ["Axle Torque", `${ph.axleTq} N·m (${gears[gearIdx].name})`],
        ["Differential", lsd ? "LSD (Torque Bias)" : "Open (50/50 Equal)"],
        ["Vehicle Speed", `${ph.carKmh} km/h`],
      ]);
    }

    const gearChips = ctx.chipGroup(
      gears.map((g, i) => ({ value: i, label: g.name })),
      0,
      (v) => { gearIdx = Number(v); render(); },
    );

    ctrlRow(ctx, [gearChips]);
    ctrlRow(ctx, [
      ctx.btn("🦶 Clutch", () => { clutchEngaged = !clutchEngaged; ctx.sfx.pop(); render(); }),
      ctx.btn("❄️ Ice Patch", () => { leftIce = !leftIce; ctx.sfx.pop(); render(); }),
      ctx.btn("🔒 Open / LSD", () => { lsd = !lsd; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 4.2 Bicycle Lateral Dynamics (Cf, Cr) Understeer / Oversteer
  function mountBicycleDynamics(ctx) {
    const svg = ctx.svg("Linear bicycle model showing understeer, neutral, and oversteer trajectories");
    ctx.stage.append(svg);

    let cgFrac = 0.44; // a/L in [0.30..0.70]
    let speedMs = 26; // 10..42 m/s

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const cgHandle = ctx.handle(ctrlLayer, 100 + cgFrac * 180, 196, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "CG",
      pulse: true,
      attrs: { "aria-label": "Slide center of gravity forward or rearward" },
      onDrag: {
        onMove(x) {
          cgFrac = clamp((x - 95) / 180, 0.3, 0.7);
          render();
        },
      },
    });

    const vHandle = ctx.handle(ctrlLayer, 140 + ((speedMs - 10) / 32) * 360, 340, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "V",
      attrs: { "aria-label": "Drag corner entry speed" },
      onDrag: {
        onMove(x) {
          speedMs = clamp(Math.round(10 + ((x - 140) / 360) * 32), 10, 42);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const m = 1500, L = 2.7, cf = 72000, cr = 72000;
      const a = cgFrac * L, b = (1 - cgFrac) * L;
      const kus = (m / L) * (b / cf - a / cr); // rad / (m/s^2)
      const deltaRad = 0.04; // 2.3 deg steer
      const gain = safeDiv(speedMs / L, 1 + kus * speedMs * speedMs, 0);
      const gainNeutral = speedMs / L;
      const vCrit = kus < -1e-6 ? Math.sqrt(-1 / kus) : Infinity;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      // Left: Bicycle stick chassis + CG
      ctx.shape(scene, "rect", { x: 34, y: 42, width: 270, height: 260, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 169, y: 66, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Bicycle Model & CG Split");
      ctx.shape(scene, "line", { x1: 95, y1: 196, x2: 275, y2: 196, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(scene, "rect", { x: 83, y: 172, width: 24, height: 48, rx: 5, fill: "#0f172a" });
      ctx.shape(scene, "rect", { x: 263, y: 172, width: 24, height: 48, rx: 5, fill: "#0f172a", transform: "rotate(-12 275 196)" });
      ctx.shape(scene, "text", { x: 105, y: 244, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, `Rear b=${b.toFixed(2)}m`);
      ctx.shape(scene, "text", { x: 238, y: 244, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, `Front a=${a.toFixed(2)}m`);

      const kind = Math.abs(kus) < 0.0008 ? "Neutral Steer" : kus > 0 ? "Understeer (Safe)" : speedMs > vCrit * 0.9 ? "Oversteer Spin Risk!" : "Oversteer (Tail-Happy)";
      callout(ctx, scene, 169, 108, kind, { fontSize: 12, stroke: kus < -0.0008 ? "#be123c" : "#047857" });

      // Right: Trajectory curves (Neutral dashed vs Actual)
      ctx.shape(scene, "rect", { x: 320, y: 42, width: 286, height: 260, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 463, y: 66, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Cornering Path Comparison");
      const traceArc = (rGain, col, dash) => {
        const pts = [];
        let x = 354, y = 266, psi = -0.35;
        for (let i = 0; i <= 26; i++) {
          pts.push([clamp(x, 326, 598), clamp(y, 76, 294)]);
          psi -= rGain * deltaRad * 0.08;
          x += Math.cos(psi) * 8.5;
          y += Math.sin(psi) * 8.5;
        }
        ctx.shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: col, "stroke-width": 3.2, "stroke-dasharray": dash || null });
      };
      traceArc(gainNeutral, "#64748b", "5 4");
      traceArc(clamp(gain, 0.05, 4.5), kus < -0.0008 ? "#be123c" : "#047857", "");

      ctx.shape(scene, "rect", { x: 140, y: 334, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 368, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Speed V = ${speedMs} m/s (${Math.round(speedMs * 3.6)} km/h) · K_us = ${(kus * 1000).toFixed(2)} mrad/m·s⁻²`);

      moveHandle(cgHandle, 95 + cgFrac * 180, 196);
      moveHandle(vHandle, 140 + ((speedMs - 10) / 32) * 360, 340);
      ctx.status(`${kind} · Front ${Math.round((1 - cgFrac) * 100)}% / Rear ${Math.round(cgFrac * 100)}% weight`);
      setReadout(ctx, [
        ["Understeer K_us", `${(kus * 1000).toFixed(2)} mrad/g`],
        ["Yaw Gain r/δ", `${gain.toFixed(2)} s⁻¹`],
        ["Handling", kind],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Front-Heavy (Understeer)", () => { cgFrac = 0.38; ctx.sfx.pop(); render(); }),
      ctx.btn("50/50 Neutral", () => { cgFrac = 0.5; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Rear-Heavy (Oversteer)", () => { cgFrac = 0.62; ctx.sfx.boing(); render(); }),
    ]);

    render();
  }

  // 4.3 Pacejka Magic Formula Tire Curves
  function mountPacejkaMagic(ctx) {
    const svg = ctx.svg("Pacejka Magic Formula lateral tire curve explorer");
    ctx.stage.append(svg);

    let B = 10.5, C = 1.45, D = 4400, E = -0.35;
    let probeAlpha = 7;

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const fyPacejka = (deg) => {
      const a = (deg * Math.PI) / 180;
      const x = B * a;
      return D * Math.sin(C * Math.atan(x - E * (x - Math.atan(x))));
    };

    const pHandle = ctx.handle(ctrlLayer, 320, 120, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "D",
      pulse: true,
      attrs: { "aria-label": "Drag peak grip D and slip angle alpha" },
      onDrag: {
        onMove(px, py) {
          probeAlpha = clamp(Math.round(((px - 68) / 512) * 20 * 2) / 2, 0.5, 20);
          D = clamp(Math.round(1600 + ((310 - py) / 260) * 4400), 1600, 6000);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      const map = StemEngines.common.axes(ctx, scene, { x: 68, y: 40, w: 512, h: 274 }, { x: [0, 20], y: [0, 6400] }, { xLabel: "Slip α°", yLabel: "Fy (N)" });

      const pts = [];
      let maxFy = 0, peakA = 0;
      for (let a = 0; a <= 20; a += 0.25) {
        const fy = fyPacejka(a);
        if (fy > maxFy) { maxFy = fy; peakA = a; }
        pts.push([map.toSvgX(a), map.toSvgY(fy)]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#6d28d9", "stroke-width": 3.5 });
      const curFy = fyPacejka(probeAlpha);
      const sx = map.toSvgX(probeAlpha), sy = map.toSvgY(curFy);
      ctx.shape(scene, "circle", { cx: map.toSvgX(peakA), cy: map.toSvgY(maxFy), r: 6, fill: "#047857" });
      callout(ctx, scene, 320, 352, `Cornering Stiffness C_α = B·C·D = ${Math.round(B * C * D / 57.3)} N/deg · Peak @ ${peakA.toFixed(1)}°`, { fontSize: 12 });

      moveHandle(pHandle, sx, sy);
      ctx.status(`Magic Formula: Fy(${probeAlpha.toFixed(1)}°) = ${Math.round(curFy)} N · Peak D = ${D} N`);
      setReadout(ctx, [
        ["Peak Grip D", `${D} N`],
        ["Stiffness B / C", `${B.toFixed(1)} / ${C.toFixed(2)}`],
        ["Fy @ α", `${Math.round(curFy)} N (${probeAlpha.toFixed(1)}°)`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Dry Slick", () => { B = 12; C = 1.5; D = 5200; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("All-Season", () => { B = 9.5; C = 1.4; D = 4000; ctx.sfx.pop(); render(); }),
      ctx.btn("Wet Rain", () => { B = 7; C = 1.3; D = 2400; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 4.4 Quarter-Car 2-DOF Sprung / Unsprung Resonance
  function mountQuarterCar2Dof(ctx) {
    const svg = ctx.svg("Quarter-car 2-DOF Bode magnitude showing body bounce and wheel hop");
    ctx.stage.append(svg);

    let freqHz = 1.4; // 0.4 .. 18 Hz
    let springK = 22000; // N/m
    let phase = 0;
    let last = performance.now();

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const fHandle = ctx.handle(ctrlLayer, 360, 180, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "Hz",
      pulse: true,
      attrs: { "aria-label": "Sweep road bump frequency Hz" },
      onDrag: {
        onMove(x) {
          freqHz = clamp(0.4 + ((x - 270) / 320) * 17.6, 0.4, 18);
          render();
        },
      },
    });

    function gains2Dof(f) {
      const ms = 350, mu = 42, kt = 180000, cs = 1400;
      const w = 2 * Math.PI * f;
      const wBody = Math.sqrt(springK / ms);
      const wWheel = Math.sqrt((springK + kt) / mu);
      const z1 = cs / (2 * Math.sqrt(springK * ms));
      const z2 = 0.16;
      const gBody = 1 / Math.hypot(1 - (w / wBody) ** 2, 2 * z1 * (w / wBody)) * (1 / Math.hypot(0.6, (w / wWheel) ** 2));
      const gWheel = (1 / Math.hypot(1 - (w / wWheel) ** 2, 2 * z2 * (w / wWheel))) * 0.9;
      return { gBody: clamp(gBody, 0.03, 3.6), gWheel: clamp(gWheel, 0.2, 3.8), fBody: wBody / (2 * Math.PI), fWheel: wWheel / (2 * Math.PI) };
    }

    let rafId = null;
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      phase += dt * Math.min(freqHz, 6) * Math.PI * 2;
      render();
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      scene.replaceChildren();
      const { gBody, gWheel, fBody, fWheel } = gains2Dof(freqHz);
      const roadZ = Math.sin(phase) * 10;
      const wheelZ = Math.sin(phase - 0.3) * 10 * gWheel;
      const bodyZ = Math.sin(phase - 0.7) * 10 * gBody;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      // Left: Animated 2-DOF Quarter Car
      ctx.shape(scene, "rect", { x: 32, y: 36, width: 204, height: 328, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "rect", { x: 64, y: 92 - bodyZ, width: 140, height: 52, rx: 12, fill: "#0369a1", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(scene, "text", { x: 134, y: 122 - bodyZ, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#ffffff" }, "Sprung m_s");
      ctx.shape(scene, "line", { x1: 134, y1: 144 - bodyZ, x2: 134, y2: 222 - wheelZ, stroke: "#b45309", "stroke-width": 5 });
      ctx.shape(scene, "rect", { x: 86, y: 222 - wheelZ, width: 96, height: 34, rx: 10, fill: "#1e293b", stroke: "#facc15", "stroke-width": 2 });
      ctx.shape(scene, "text", { x: 134, y: 243 - wheelZ, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#f8fafc" }, "Wheel m_u");
      ctx.shape(scene, "line", { x1: 134, y1: 256 - wheelZ, x2: 134, y2: 304 - roadZ, stroke: "#047857", "stroke-width": 4, "stroke-dasharray": "4 3" });
      ctx.shape(scene, "rect", { x: 54, y: 304 - roadZ, width: 160, height: 14, rx: 5, fill: "var(--car-svg-asphalt)" });

      // Right: Bode Plot
      const map = StemEngines.common.axes(ctx, scene, { x: 270, y: 42, w: 326, h: 272 }, { x: [0.4, 18], y: [0, 3.8] }, { xLabel: "Road Freq (Hz)", yLabel: "Gain |Z/Z₀|" });
      const bPts = [], wPts = [];
      for (let f = 0.4; f <= 18; f += 0.25) {
        const g = gains2Dof(f);
        bPts.push([map.toSvgX(f), map.toSvgY(g.gBody)]);
        wPts.push([map.toSvgX(f), map.toSvgY(g.gWheel)]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(bPts), fill: "none", stroke: "#0369a1", "stroke-width": 3 });
      ctx.shape(scene, "path", { d: pathFromPoints(wPts), fill: "none", stroke: "#be123c", "stroke-width": 2.6, "stroke-dasharray": "5 4" });
      const hx = map.toSvgX(freqHz), hy = map.toSvgY(gBody);
      ctx.shape(scene, "circle", { cx: hx, cy: map.toSvgY(gWheel), r: 5, fill: "#be123c" });
      callout(ctx, scene, 433, 350, `Body Peak ${fBody.toFixed(1)} Hz · Wheel-Hop ${fWheel.toFixed(1)} Hz`, { fontSize: 11.5 });

      moveHandle(fHandle, hx, hy);
      ctx.status(`At ${freqHz.toFixed(1)} Hz: Body gain ${gBody.toFixed(2)}× · Wheel-hop gain ${gWheel.toFixed(2)}×`);
      setReadout(ctx, [
        ["Road Freq f", `${freqHz.toFixed(1)} Hz`],
        ["Body Gain", `${gBody.toFixed(2)}×`],
        ["Wheel-Hop Gain", `${gWheel.toFixed(2)}×`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("1.3 Hz Body Bounce", () => { freqHz = 1.3; ctx.sfx.pop(); render(); }),
      ctx.btn("5 Hz Isolated", () => { freqHz = 5.0; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("11 Hz Wheel Hop", () => { freqHz = 11.0; ctx.sfx.boing(); render(); }),
    ]);

    render();
  }

  // 4.5 Li-Ion Thevenin ECM + Thermal Runaway
  function mountLiIonThevenin(ctx) {
    const svg = ctx.svg("Li-ion Thevenin RC equivalent circuit model and thermal runaway curve");
    ctx.stage.append(svg);

    let cRate = 2.5; // 0.5 .. 8 C
    let tAmb = 25; // 0 .. 75 C

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const cHandle = ctx.handle(ctrlLayer, 140 + ((cRate - 0.5) / 7.5) * 360, 336, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "C",
      pulse: true,
      attrs: { "aria-label": "Drag discharge C-rate" },
      onDrag: {
        onMove(x) {
          cRate = clamp(0.5 + ((x - 140) / 360) * 7.5, 0.5, 8.0);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const capAh = 60, r0 = 0.016, r1 = 0.012;
      const I = cRate * capAh;
      const vOcv = 3.85;
      const vSag = I * (r0 + r1) * 0.14; // scaled single-cell resistance (14 mOhm/cell eq)
      const vTerm = Math.max(2.5, vOcv - vSag);
      const qJoule = I * I * 0.0022; // W/cell equiv
      const tCell = tAmb + qJoule * 0.65 + (tAmb > 55 && cRate > 5 ? 42 : 0);
      const runaway = tCell >= 130;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      // Top: Thevenin ECM Circuit Schematic
      ctx.shape(scene, "rect", { x: 34, y: 34, width: 274, height: 244, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 171, y: 58, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Thevenin 1-RC Cell Model");
      ctx.shape(scene, "circle", { cx: 82, cy: 154, r: 24, fill: "#047857", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(scene, "text", { x: 82, y: 159, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#ffffff" }, "Vocv");
      ctx.shape(scene, "line", { x1: 82, y1: 130, x2: 82, y2: 96, stroke: "var(--car-svg-ink)", "stroke-width": 2.5 });
      ctx.shape(scene, "line", { x1: 82, y1: 96, x2: 122, y2: 96, stroke: "var(--car-svg-ink)", "stroke-width": 2.5 });
      ctx.shape(scene, "rect", { x: 122, y: 84, width: 52, height: 24, rx: 5, fill: "#b45309" });
      ctx.shape(scene, "text", { x: 148, y: 100, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#ffffff" }, "R₀");
      ctx.shape(scene, "rect", { x: 196, y: 74, width: 64, height: 44, rx: 8, fill: "#0369a1" });
      ctx.shape(scene, "text", { x: 228, y: 100, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#ffffff" }, "R₁ ‖ C₁");
      ctx.shape(scene, "line", { x1: 174, y1: 96, x2: 196, y2: 96, stroke: "var(--car-svg-ink)", "stroke-width": 2.5 });
      ctx.shape(scene, "line", { x1: 260, y1: 96, x2: 286, y2: 96, stroke: "var(--car-svg-ink)", "stroke-width": 2.5 });
      ctx.shape(scene, "line", { x1: 82, y1: 178, x2: 82, y2: 210, stroke: "var(--car-svg-ink)", "stroke-width": 2.5 });
      ctx.shape(scene, "line", { x1: 82, y1: 210, x2: 286, y2: 210, stroke: "var(--car-svg-ink)", "stroke-width": 2.5 });
      callout(ctx, scene, 171, 250, `V_term = ${vTerm.toFixed(2)} V (Sag -${vSag.toFixed(2)} V)`, { fontSize: 12 });

      // Right: Thermal Runaway Arrhenius Curve
      const map = StemEngines.common.axes(ctx, scene, { x: 348, y: 42, w: 252, h: 236 }, { x: [20, 180], y: [0, 100] }, { xLabel: "Temp °C", yLabel: "Heat (W)" });
      const pts = [];
      for (let t = 20; t <= 180; t += 4) {
        const qSei = t > 90 ? Math.exp((t - 115) * 0.065) * 14 : 0;
        pts.push([map.toSvgX(t), map.toSvgY(clamp(qJoule * 0.35 + qSei, 0, 98))]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#be123c", "stroke-width": 3 });
      ctx.shape(scene, "line", { x1: map.toSvgX(130), y1: 42, x2: map.toSvgX(130), y2: 278, stroke: "#dc2626", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(scene, "circle", { cx: map.toSvgX(clamp(tCell, 20, 180)), cy: map.toSvgY(clamp(qJoule * 0.35 + (tCell > 90 ? Math.exp((tCell - 115) * 0.065) * 14 : 0), 0, 98)), r: 6.5, fill: runaway ? "#dc2626" : "#047857" });

      ctx.shape(scene, "rect", { x: 140, y: 330, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `Discharge Rate: ${cRate.toFixed(1)}C (${Math.round(I)} A) · Ambient ${tAmb}°C`);

      moveHandle(cHandle, 140 + ((cRate - 0.5) / 7.5) * 360, 336);
      ctx.status(runaway ? "THERMAL RUNAWAY (>130°C)! SEI decomposes exothermically!" : `Cell ${tCell.toFixed(0)}°C · Terminal Voltage ${vTerm.toFixed(2)} V`, runaway ? "danger" : "good");
      setReadout(ctx, [
        ["Terminal V_t", `${vTerm.toFixed(2)} V`],
        ["I²R Heat", `${qJoule.toFixed(1)} W/cell`],
        ["Cell Temp", `${tCell.toFixed(0)} °C ${runaway ? "RUNAWAY!" : "(Safe)"}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("25°C Normal", () => { tAmb = 25; ctx.sfx.pop(); render(); }),
      ctx.btn("65°C Desert", () => { tAmb = 65; ctx.sfx.boing(); render(); }),
      ctx.btn("1C Cruise", () => { cRate = 1.0; tAmb = 25; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 4.6 3-Phase PMSM EV Inverter Drivetrain (uses StemEngines.fields.evDrivetrainStep!)
  function mountPmsmEvDrivetrain(ctx) {
    const svg = ctx.svg("3-phase PMSM EV drivetrain stepper with throttle and grade");
    ctx.stage.append(svg);

    let throttle = 0.65;
    let gradePct = 3;
    let evState = { v: 12, x: 0, soc: 0.84, massKg: 1680, maxTorqueNm: 340, wheelR: 0.33, gearRatio: 9.2, batteryKwh: 64, powerKw: 0 };
    let history = [];
    let last = performance.now();

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const thrHandle = ctx.handle(ctrlLayer, 320 + throttle * 180, 338, {
      color: "#047857",
      r: 13,
      hitR: 26,
      label: "⚡",
      pulse: true,
      attrs: { "aria-label": "Drag EV throttle or regen" },
      onDrag: {
        onMove(x) {
          throttle = clamp((x - 320) / 180, -0.9, 1.0);
          render();
        },
      },
    });

    let rafId = null;
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const gradeRad = Math.atan(gradePct / 100);
      evState = StemEngines.fields.evDrivetrainStep(evState, throttle, gradeRad, dt);
      history.push(evState.v * 3.6);
      if (history.length > 70) history.shift();
      render();
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      scene.replaceChildren();
      const kmh = evState.v * 3.6;
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      // Live Speed Plot
      const map = StemEngines.common.axes(ctx, scene, { x: 58, y: 36, w: 534, h: 204 }, { x: [0, 70], y: [0, 180] }, { xLabel: "Time", yLabel: "km/h" });
      if (history.length >= 2) {
        const pts = history.map((val, idx) => [map.toSvgX(idx), map.toSvgY(clamp(val, 0, 180))]);
        ctx.shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0369a1", "stroke-width": 3.2 });
      }
      callout(ctx, scene, 180, 66, `${kmh.toFixed(1)} km/h · ${(evState.powerKw || 0).toFixed(1)} kW`, { fontSize: 13 });
      callout(ctx, scene, 480, 66, `SoC: ${(evState.soc * 100).toFixed(2)}% · Grade: ${gradePct}%`, { fontSize: 12.5 });

      // Grade road bar
      ctx.shape(scene, "rect", { x: 158, y: 332, width: 342, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Inverter Torque Command: ${Math.round(throttle * 100)}% (${throttle < 0 ? "Regen" : "Drive"})`);

      moveHandle(thrHandle, 320 + throttle * 180, 338);
      ctx.status(`PMSM Inverter: ${Math.round(throttle * 100)}% command · ${(evState.powerKw || 0).toFixed(1)} kW`);
      setReadout(ctx, [
        ["Speed", `${kmh.toFixed(1)} km/h`],
        ["Motor Power", `${(evState.powerKw || 0).toFixed(1)} kW`],
        ["Battery SoC", `${(evState.soc * 100).toFixed(2)}%`],
      ]);
    }

    const gChips = ctx.chipGroup(
      [
        { value: -5, label: "-5% Hill" },
        { value: 0, label: "0% Flat" },
        { value: 8, label: "+8% Climb" },
      ],
      3,
      (v) => { gradePct = Number(v); render(); },
    );
    ctrlRow(ctx, [
      gChips,
      ctx.btn("↺ Reset EV", () => {
        evState = { ...evState, v: 12, x: 0, soc: 0.84 };
        history = [];
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 4.7 ABS Bang-Bang Slip-Ratio (lambda ~ 0.15)
  function mountAbsBangBang(ctx) {
    const svg = ctx.svg("ABS bang-bang slip ratio modulation vs locked wheel braking");
    ctx.stage.append(svg);

    let absOn = true;
    let targetSlip = 0.15; // 0.04..0.40
    let running = false;
    let vCar = 28; // m/s (100 km/h)
    let vWheel = 28;
    let distM = 0;
    let trace = [];
    let last = performance.now();

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const sHandle = ctx.handle(ctrlLayer, 68 + targetSlip * 500, 180, {
      color: "#047857",
      r: 13,
      hitR: 26,
      label: "λ",
      pulse: true,
      attrs: { "aria-label": "Drag target ABS slip ratio lambda" },
      onDrag: {
        onMove(x) {
          targetSlip = clamp((x - 68) / 500, 0.04, 0.5);
          render();
        },
      },
    });

    const muCurve = (lam) => {
      const l = clamp(lam, 0, 1);
      return 1.05 * Math.sin(1.55 * Math.atan(14 * l));
    };

    let rafId = null;
    function tick(now) {
      const dt = Math.min(0.03, (now - last) / 1000);
      last = now;
      if (running && vCar > 0.3) {
        const slip = safeDiv(vCar - vWheel, vCar, 0);
        const mu = muCurve(slip);
        const decel = mu * 9.81;
        vCar = Math.max(0, vCar - decel * dt);
        distM += vCar * dt;
        const brakeTq = absOn ? (slip > targetSlip ? 0.1 : 1.35) : 1.5;
        vWheel = clamp(vWheel - brakeTq * 26 * dt + mu * 18 * dt, 0, vCar);
        trace.push([distM, slip]);
        if (vCar <= 0.3) { running = false; ctx.sfx.win(); }
        render();
      }
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      scene.replaceChildren();
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      const map = StemEngines.common.axes(ctx, scene, { x: 68, y: 38, w: 500, h: 256 }, { x: [0, 1], y: [0, 1.32] }, { xLabel: "Slip Ratio λ", yLabel: "μ" });
      const pts = [];
      for (let l = 0; l <= 1.0; l += 0.02) {
        pts.push([map.toSvgX(l), map.toSvgY(muCurve(l))]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#0369a1", "stroke-width": 3.5 });
      ctx.shape(scene, "rect", { x: map.toSvgX(0.1), y: 38, width: map.toSvgX(0.22) - map.toSvgX(0.1), height: 256, fill: "#10b981", opacity: 0.14 });

      const curSlip = vCar > 0.3 ? clamp(safeDiv(vCar - vWheel, vCar, 0), 0, 1) : targetSlip;
      const curMu = muCurve(curSlip);
      ctx.shape(scene, "circle", { cx: map.toSvgX(curSlip), cy: map.toSvgY(curMu), r: 6, fill: absOn ? "#047857" : "#be123c" });
      callout(ctx, scene, 320, 342, `${absOn ? "ABS Pulsing" : "LOCKED (λ=1.0, μ drops!)"} · Stop Dist: ${distM.toFixed(1)} m`, {
        fontSize: 12.5,
        stroke: absOn ? "#047857" : "#be123c",
      });

      moveHandle(sHandle, map.toSvgX(targetSlip), map.toSvgY(muCurve(targetSlip)));
      ctx.status(absOn ? `ABS keeps slip near λ=${targetSlip.toFixed(2)} for peak μ=${muCurve(targetSlip).toFixed(2)} & steering control!` : "ABS OFF: Wheels lock at λ=1.0 — longer stop & zero steering!", absOn ? "good" : "warn");
      setReadout(ctx, [
        ["ABS Mode", absOn ? `ON (Target λ=${targetSlip.toFixed(2)})` : "OFF (Locked)"],
        ["Speed / Dist", `${(vCar * 3.6).toFixed(0)} km/h · ${distM.toFixed(1)} m`],
        ["Peak μ(λ)", muCurve(curSlip).toFixed(2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Emergency Brake", () => { vCar = 28; vWheel = 28; distM = 0; trace = []; running = true; ctx.sfx.whoosh(); }, { primary: true }),
      ctx.btn("🛑 Toggle ABS / Lock", () => { absOn = !absOn; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 4.8 Turbocharger Compressor Map & Boost Lag
  function mountTurboMap(ctx) {
    const svg = ctx.svg("Turbocharger compressor map showing surge line and boost pressure ratio");
    ctx.stage.append(svg);

    let rpm = 3800; // 1500..7000
    let wastegateBar = 1.2; // 0.3..1.9 bar boost

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const opHandle = ctx.handle(ctrlLayer, 320, 170, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "Ψ",
      pulse: true,
      attrs: { "aria-label": "Drag mass airflow and boost pressure ratio" },
      onDrag: {
        onMove(px, py) {
          rpm = clamp(Math.round(1500 + ((px - 74) / 500) * 5500), 1500, 7000);
          const pr = clamp(1.1 + ((310 - py) / 260) * 2.1, 1.1, 3.2);
          wastegateBar = clamp(pr - 1.0, 0.1, 2.2);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const pr = 1.0 + wastegateBar;
      const massFlow = (rpm / 7000) * 0.36 * (0.55 + pr * 0.25); // kg/s
      const surgeFlow = 0.04 + (pr - 1.0) * 0.09;
      const surge = massFlow < surgeFlow;
      const choke = massFlow > 0.37;
      const eff = surge || choke ? 56 : Math.round(78 - Math.abs(massFlow - 0.21) * 70 - Math.abs(pr - 2.1) * 8);

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      const map = StemEngines.common.axes(ctx, scene, { x: 74, y: 40, w: 500, h: 270 }, { x: [-0.04, 0.42], y: [0.8, 3.2] }, { xLabel: "Airflow ṁ (kg/s)", yLabel: "Pressure Ratio" });

      // Surge Line
      const sPts = [];
      for (let p = 1.0; p <= 3.2; p += 0.1) {
        sPts.push([map.toSvgX(0.04 + (p - 1.0) * 0.09), map.toSvgY(p)]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(sPts), fill: "none", stroke: "#be123c", "stroke-width": 3, "stroke-dasharray": "6 4" });
      // Efficiency Island
      ctx.shape(scene, "ellipse", { cx: map.toSvgX(0.21), cy: map.toSvgY(2.1), rx: 78, ry: 52, fill: "#10b981", opacity: 0.16, stroke: "#047857", "stroke-width": 2 });

      const hx = map.toSvgX(massFlow), hy = map.toSvgY(pr);
      callout(ctx, scene, 320, 348, surge ? "COMPRESSOR SURGE! Drop Boost or Spin Higher RPM" : choke ? "Choke Limit! Turbo Overspeed" : `Peak Island Efficiency ${eff}% · ${(wastegateBar * 14.5).toFixed(1)} PSI Boost`, {
        fontSize: 12,
        stroke: surge || choke ? "#be123c" : "#047857",
      });

      moveHandle(opHandle, hx, hy, surge ? "#be123c" : "#b45309");
      ctx.status(surge ? "Surge! Low RPM + high boost stalls compressor blades!" : `Turbo @ ${rpm} RPM · PR=${pr.toFixed(2)} (${eff}% eff.)`, surge ? "warn" : "good");
      setReadout(ctx, [
        ["Engine Speed", `${rpm} RPM`],
        ["Boost / PR", `${wastegateBar.toFixed(2)} bar (PR ${pr.toFixed(2)})`],
        ["Compressor Eff", `${eff}% ${surge ? "(SURGE)" : choke ? "(CHOKE)" : ""}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("2000 RPM Lag", () => { rpm = 2000; wastegateBar = 0.5; ctx.sfx.pop(); render(); }),
      ctx.btn("4800 Sweet Spot", () => { rpm = 4800; wastegateBar = 1.1; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("⚠ Surge Test", () => { rpm = 1800; wastegateBar = 1.9; ctx.sfx.boing(); render(); }),
    ]);

    render();
  }

  // 4.9 NVH Driveline Torsional Damper & Cabin ANC
  function mountNvhTorsional(ctx) {
    const svg = ctx.svg("Dual-mass flywheel torsional resonance and active cabin noise cancellation");
    ctx.stage.append(svg);

    let dmfStiff = 420; // 180..1200 Nm/rad
    let ancGain = 0.85; // 0..1 active noise cancellation

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const kHandle = ctx.handle(ctrlLayer, 140 + ((dmfStiff - 180) / 1020) * 360, 336, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "kt",
      pulse: true,
      attrs: { "aria-label": "Drag dual-mass flywheel stiffness kt" },
      onDrag: {
        onMove(x) {
          dmfStiff = clamp(Math.round(180 + ((x - 140) / 360) * 1020), 180, 1200);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const jEq = 0.14;
      const fnHz = Math.sqrt(dmfStiff / jEq) / (2 * Math.PI);
      const idleFireHz = 26; // 4-cyl @ 780 RPM = 26 Hz

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      const map = StemEngines.common.axes(ctx, scene, { x: 68, y: 38, w: 512, h: 256 }, { x: [4, 50], y: [0, 4.0] }, { xLabel: "Firing Freq (Hz)", yLabel: "Vibration Gain" });

      // Idle zone marker at 26 Hz
      ctx.shape(scene, "line", { x1: map.toSvgX(idleFireHz), y1: 38, x2: map.toSvgX(idleFireHz), y2: 294, stroke: "#0369a1", "stroke-width": 2, "stroke-dasharray": "5 4" });
      callout(ctx, scene, map.toSvgX(idleFireHz), 60, "Idle 26 Hz", { fontSize: 11 });

      const rawPts = [], ancPts = [];
      for (let f = 4; f <= 50; f += 0.5) {
        const r = f / fnHz;
        const g = 1 / Math.hypot(1 - r * r, 0.28 * r);
        const gAnc = g * (1 - ancGain * 0.72);
        rawPts.push([map.toSvgX(f), map.toSvgY(clamp(g, 0, 3.9))]);
        ancPts.push([map.toSvgX(f), map.toSvgY(clamp(gAnc, 0, 3.9))]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(rawPts), fill: "none", stroke: "#be123c", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
      ctx.shape(scene, "path", { d: pathFromPoints(ancPts), fill: "none", stroke: "#047857", "stroke-width": 3.5 });

      const rIdle = idleFireHz / fnHz;
      const idleGain = (1 / Math.hypot(1 - rIdle * rIdle, 0.28 * rIdle)) * (1 - ancGain * 0.72);
      const quiet = fnHz < 16 && idleGain < 0.7;

      ctx.shape(scene, "rect", { x: 140, y: 330, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `DMF Resonance f_n = ${fnHz.toFixed(1)} Hz · Cabin ANC ${Math.round(ancGain * 100)}%`);

      moveHandle(kHandle, 140 + ((dmfStiff - 180) / 1020) * 360, 336);
      ctx.status(quiet ? "Smooth cabin! DMF resonance sits safely below idle & ANC cancels boom!" : "Booming vibration near idle! Soften DMF stiffness kt below 450.", quiet ? "good" : "warn");
      setReadout(ctx, [
        ["Resonance f_n", `${fnHz.toFixed(1)} Hz`],
        ["Idle Gain (26Hz)", `${idleGain.toFixed(2)}×`],
        ["Cabin ANC", `${Math.round(ancGain * 100)}% Active`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Soft DMF (300)", () => { dmfStiff = 300; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Rigid Solid (1100)", () => { dmfStiff = 1100; ctx.sfx.boing(); render(); }),
      ctx.btn("🔇 Toggle ANC", () => { ancGain = ancGain > 0.5 ? 0 : 0.9; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "drivetrain-diff",
      tier: "ug",
      icon: "⚙️",
      title: "Gearbox & Differential",
      prompt: "Shift gears 1–5, engage the clutch, and compare Open Diff vs. LSD on blue ice!",
      speech: {
        en: "Shift gears to trade speed for torque, then switch from open differential to limited slip on ice.",
        fr: "Change de vitesse pour échanger couple et vitesse, puis compare différentiel ouvert et autobloquant sur la glace.",
        zh: "换挡体会扭矩与车速的权衡，并在冰面上对比开放式差速器与限滑差速器。",
        yue: "轉波睇吓扭力同車速嘅變化，再喺冰面比較開放式差速器同限滑差速器。",
      },
      biggerIdea: {
        summary: "Lower gears multiply torque by gear ratio r, while an Open Differential splits torque 50/50—limiting both wheels to the icy wheel's tiny traction unless an LSD locks torque across.",
        formula: "τ_axle = τ_engine · r_gear · r_final\nOpen Diff: τ_L = τ_R ≤ μ_ice · N_L · R",
        note: "Clutch slip smooths launch torque from stationary flywheel to transmission input shaft.",
      },
      mount: (ctx) => mountDrivetrainDiff(wrapCtx(ctx)),
    },
    {
      id: "bicycle-lateral-dynamics",
      tier: "ug",
      icon: "🧭",
      title: "Bicycle Lateral Dynamics",
      prompt: "Slide CG position a/L and speed V to flip Understeer vs Oversteer gradient K_us!",
      speech: {
        en: "Move the car's center of gravity forward or backward to switch between safe understeer and tail-happy oversteer.",
        fr: "Déplace le centre de gravité vers l'avant ou l'arrière pour passer du sous-virage au survirage.",
        zh: "前后移动汽车重心位置，观察车辆在不足转向、中性转向和过度转向之间的切换。",
        yue: "前後移動汽車重心位置，睇吓架車點樣由推頭轉向變成甩尾過度轉向。",
      },
      biggerIdea: {
        summary: "The 2-DOF bicycle model lumps left and right tires into one front and rear axle. When the front axle saturates first (K_us > 0), the car understeers gently; when the rear axle breaks away (K_us < 0), it can spin above critical speed.",
        formula: "K_us = (m / L) (b / C_f − a / C_r),   r / δ = (V / L) / (1 + K_us V²)",
        note: "Production cars are engineered with slight positive K_us for predictable stability at highway speeds.",
      },
      mount: (ctx) => mountBicycleDynamics(wrapCtx(ctx)),
    },
    {
      id: "pacejka-magic-formula",
      tier: "ug",
      icon: "📊",
      title: "Pacejka Magic Formula",
      prompt: "Drag stiffness B and peak D on the Magic Formula tire curve across Dry & Wet!",
      speech: {
        en: "Drag the Pacejka curve peak and slip angle to see how tire rubber stiffness and peak grip shape cornering force.",
        fr: "Fais glisser le pic d'adhérence sur la courbe de Pacejka pour comparer pneus secs et mouillés.",
        zh: "拖动魔术公式轮胎曲线的峰值与滑移角，对比干地与湿地轮胎的侧向力特性。",
        yue: "拉動魔術公式車胎曲線嘅峰值同側偏角，比較乾地同濕地抓地力。",
      },
      biggerIdea: {
        summary: "Hans Pacejka's empirical Magic Formula captures tire elasticity, peak friction D, shape factor C, and fall-off curvature E in one compact trigonometric law used across motorsport simulators.",
        formula: "F_y(α) = D sin(C arctan(Bα − E(Bα − arctan(Bα))))",
        note: "The initial slope at α = 0 equals B · C · D, known as cornering stiffness C_α.",
      },
      mount: (ctx) => mountPacejkaMagic(wrapCtx(ctx)),
    },
    {
      id: "quarter-car-2dof",
      tier: "ug",
      icon: "〰️",
      title: "Quarter-Car 2-DOF Modes",
      prompt: "Sweep road frequency f to excite 1.3 Hz body bounce and 11 Hz wheel-hop resonance!",
      speech: {
        en: "Sweep road bump frequency from one to eighteen hertz to separate soft body bounce from fast wheel hop.",
        fr: "Balaie la fréquence de la route pour observer la résonance de caisse et celle de la roue.",
        zh: "扫频改变路面激励频率，区分1.3赫兹车身共振与11赫兹车轮跳动模态。",
        yue: "掃頻改變路面震動頻率，分辨一點三赫茲車身共振同十一赫茲車轆彈跳。",
      },
      biggerIdea: {
        summary: "A car corner has two masses—the heavy sprung body on soft springs (~1.3 Hz) and the light unsprung wheel bouncing on stiff tire rubber (~11 Hz). Reducing unsprung mass improves grip over rough bumps!",
        formula: "m_s z̈_s = −k_s(z_s−z_u) − c_s(ż_s−ż_u),   m_u z̈_u = k_s(z_s−z_u) − k_t(z_u−z_r)",
        note: "Between 3 and 7 Hz, the suspension isolates the cabin smoothly from road chatter.",
      },
      mount: (ctx) => mountQuarterCar2Dof(wrapCtx(ctx)),
    },
    {
      id: "liion-thevenin-thermal",
      tier: "ug",
      icon: "🔋",
      title: "Li-Ion Thevenin & Runaway",
      prompt: "Push C-rate and ambient heat to watch RC voltage sag and SEI thermal runaway!",
      speech: {
        en: "Increase battery discharge current and ambient heat to watch voltage sag and the thermal runaway threshold.",
        fr: "Augmente le courant de décharge et la chaleur ambiante pour observer la chute de tension et l'emballement thermique.",
        zh: "提高电池放电倍率与环境温度，观察电压降落和SEI膜分解引发的热失控。",
        yue: "提高電池放電倍率同環境溫度，睇吓電壓跌落同高溫熱失控臨界點。",
      },
      biggerIdea: {
        summary: "A Thevenin Equivalent Circuit Model predicts real-time EV voltage sag using ohmic resistance R₀ and RC polarization. If cell temperature exceeds ~130°C, exothermic SEI breakdown triggers self-heating runaway.",
        formula: "V_t = V_OCV(SoC) − I R₀ − V_RC,   Q_gen = I²R + A e^{−E_a / RT}",
        note: "Liquid cold plates and thermal barriers keep adjacent cells well below the exothermic threshold.",
      },
      mount: (ctx) => mountLiIonThevenin(wrapCtx(ctx)),
    },
    {
      id: "pmsm-ev-inverter",
      tier: "ug",
      icon: "⚡",
      title: "PMSM EV Inverter Stepper",
      prompt: "Drag EV throttle and road grade % using the live PMSM drivetrain integrator!",
      speech: {
        en: "Drive the electric powertrain with throttle and hill grade to watch speed, power, and battery state of charge evolve.",
        fr: "Pilote le groupe motopropulseur électrique avec l'accélérateur et la pente en temps réel.",
        zh: "拖动电动车电门和坡度，实时观察车速、电机功率与电池电量的变化。",
        yue: "拉動電動車電門同坡度，實時觀察車速、摩打功率同電池電量變化。",
      },
      biggerIdea: {
        summary: "Every meter of driving solves Newton's longitudinal equation: motor tractive force minus aerodynamic v² drag, rolling resistance, and road grade sin θ.",
        formula: "m v̇ = (τ_m r_g / R_w) − ½ ρ C_d A v² − m g (C_rr cos θ + sin θ)",
        note: "Going downhill with negative throttle feeds kinetic potential back into battery SoC!",
      },
      mount: (ctx) => mountPmsmEvDrivetrain(wrapCtx(ctx)),
    },
    {
      id: "abs-bang-bang-slip",
      tier: "ug",
      icon: "🛑",
      title: "ABS Slip-Ratio λ ≈ 0.15",
      prompt: "Toggle ABS vs Locked Wheel and tune target slip λ to stop shortest while steering!",
      speech: {
        en: "Run an emergency stop with ABS pulsing near fifteen percent slip versus a locked skidding wheel.",
        fr: "Teste un freinage d'urgence avec l'ABS autour de quinze pour cent de glissement contre des roues bloquées.",
        zh: "运行紧急制动实验，对比ABS维持15%最佳滑移率与车轮完全抱死滑行的制动距离。",
        yue: "做緊急煞車測試，比較ABS保持一成半最佳滑移率同車轆鎖死滑行嘅距離。",
      },
      biggerIdea: {
        summary: "Peak tire braking friction happens when the wheel rolls ~15% slower than road speed (λ ≈ 0.15)—NOT when locked at 100% slip! ABS pulses hydraulic valves rapidly to stay near the peak.",
        formula: "λ = (v − ω R) / v,   Peak μ at λ ≈ 0.12–0.18",
        note: "Keeping the wheels rolling also preserves lateral cornering force so you can steer around obstacles while braking.",
      },
      mount: (ctx) => mountAbsBangBang(wrapCtx(ctx)),
    },
    {
      id: "turbocharger-compressor-map",
      tier: "ug",
      icon: "🌀",
      title: "Turbo Compressor & Surge",
      prompt: "Sweep engine RPM and boost pressure across the compressor map avoiding the Surge Line!",
      speech: {
        en: "Move engine speed and boost across the turbo compressor map without crossing the red surge boundary.",
        fr: "Déplace le point de fonctionnement sur la carte du turbocompresseur sans franchir la ligne de pompage.",
        zh: "在涡轮增压压气机图谱上移动转速和增压比，避开喘振区与堵塞区。",
        yue: "喺渦輪增壓壓氣機圖譜移動轉速同增壓比，避開喘振界線。",
      },
      biggerIdea: {
        summary: "Exhaust gas spins a turbine to pack denser air into cylinders. Asking for high pressure ratio at tiny airflow causes compressor surge (flow reversal flutter!), while excessive airflow hits sonic choke.",
        formula: "Π_c = P_2 / P_1,   η_c = (T_1 (Π_c^{(γ−1)/γ} − 1)) / (T_2 − T_1)",
        note: "Twin-scroll housings and variable-geometry vanes widen the efficient island toward low RPM.",
      },
      mount: (ctx) => mountTurboMap(wrapCtx(ctx)),
    },
    {
      id: "nvh-torsional-damper",
      tier: "ug",
      icon: "🔊",
      title: "NVH Torsional & Cabin ANC",
      prompt: "Tune Dual-Mass Flywheel stiffness k_t & ANC phase to silence driveline boom!",
      speech: {
        en: "Soften the dual-mass flywheel springs and enable active cabin noise cancellation to quiet engine boom.",
        fr: "Assouplis le volant moteur bimasse et active l'annulation active du bruit dans l'habitacle.",
        zh: "调节双质量飞轮扭转刚度并开启主动降噪，把共振频率移到怠速以下消除轰鸣。",
        yue: "調軟雙質量飛輪彈簧並開啟車廂主動降噪，將共振移去怠速以下消除轟鳴。",
      },
      biggerIdea: {
        summary: "Engine firing pulses shake the gearbox at 26 Hz during idle. A compliant Dual-Mass Flywheel lowers torsional resonance below 15 Hz, and Active Noise Cancellation emits anti-phase sound waves.",
        formula: "ω_n = √(k_t (1/J_1 + 1/J_2)),   p_cabin = p_noise + p_ANC ≈ 0",
        note: "With a rigid solid flywheel, resonance sits right on top of idle or cruise RPM, causing gear rattle.",
      },
      mount: (ctx) => mountNvhTorsional(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("cars", "u4-vehicle-dynamics", chapters);
})();
