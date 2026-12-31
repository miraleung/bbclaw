/* Unit 7 (PhD): Doctoral Vehicle Autonomy & Electrochemistry (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCarsKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, setReadout, ctrlRow, pathFromPoints, drawArrow, callout, makeSvgButton } = K;

  // 7.1 (Preserved): EV Octovalve Thermal Loop
  function mountEvThermalLoop(ctx) {
    const svg = ctx.svg("EV Octovalve Thermal Loop and Battery Preconditioning");
    ctx.stage.append(svg);

    let route = "radiator";
    let tBatt = -15;
    let tAmb = -15;
    let pumpOn = true;
    let timer = null;

    ctx.shape(svg, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 320, y: 38, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Ambient: -15°C · Click Octovalve or Route Chips");

    const battBox = ctx.shape(svg, "rect", { x: 44, y: 74, width: 170, height: 96, rx: 14, fill: "#0369a1", stroke: "var(--ink)", "stroke-width": 2 });
    const battTxt = ctx.shape(svg, "text", { x: 129, y: 116, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#fff" }, "Battery: -15°C");
    const chargeTxt = ctx.shape(svg, "text", { x: 129, y: 142, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#e0f2fe" }, "Limit: 25 kW");

    ctx.shape(svg, "rect", { x: 426, y: 74, width: 170, height: 96, rx: 14, fill: "#c2410c", stroke: "var(--ink)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 511, y: 116, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#fff" }, "Inverter (+4 kW)");
    ctx.shape(svg, "text", { x: 511, y: 140, "text-anchor": "middle", "font-size": 12, fill: "#ffffff" }, "Waste Heat");

    ctx.shape(svg, "rect", { x: 30, y: 248, width: 198, height: 96, rx: 14, fill: "#6d28d9", stroke: "var(--ink)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 129, y: 290, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "#fff" }, "Heat Pump (COP 2.8)");
    ctx.shape(svg, "text", { x: 129, y: 314, "text-anchor": "middle", "font-size": 12, fill: "#ede9fe" }, "+10 kW Thermal");

    ctx.shape(svg, "rect", { x: 426, y: 248, width: 170, height: 96, rx: 14, fill: "#475569", stroke: "var(--ink)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 511, y: 290, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#fff" }, "Front Radiator");
    ctx.shape(svg, "text", { x: 511, y: 314, "text-anchor": "middle", "font-size": 12, fill: "#e2e8f0" }, "Rejects to -15°C");

    const pipeBattInv = ctx.shape(svg, "path", { d: "M 214 122 L 284 180 M 426 122 L 356 180", fill: "none", stroke: "#cbd5e1", "stroke-width": 10, "stroke-linecap": "round" });
    const pipeBattHP = ctx.shape(svg, "path", { d: "M 129 170 L 129 248 M 228 286 L 284 226", fill: "none", stroke: "#cbd5e1", "stroke-width": 10, "stroke-linecap": "round" });
    const pipeRad = ctx.shape(svg, "path", { d: "M 426 286 L 356 226", fill: "none", stroke: "#cbd5e1", "stroke-width": 10, "stroke-linecap": "round" });

    const valveG = ctx.shape(svg, "g", { style: "cursor:pointer" });
    ctx.shape(valveG, "circle", { cx: 320, cy: 204, r: 44, fill: "var(--surface)", stroke: "var(--accent)", "stroke-width": 4 });
    const valveTxt = ctx.shape(valveG, "text", { x: 320, y: 208, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Octovalve");
    makeSvgButton(valveG, "Cycle octovalve thermal routing", () => {
      const order = ["radiator", "scavenge", "heatpump"];
      route = order[(order.indexOf(route) + 1) % 3];
      routeChips.setValue(route);
      ctx.sfx.pop();
      render();
    });

    timer = setInterval(() => {
      if (!pumpOn) return;
      const qNet = route === "heatpump" ? 13.5 : route === "scavenge" ? 4.2 : -2.5;
      const loss = (tBatt - tAmb) * 0.08;
      tBatt = clamp(tBatt + (qNet - loss) * 0.14, -15, 45);
      render();
    }, 180);
    ctx.onCleanup(() => clearInterval(timer));

    function render() {
      const maxKw = tBatt < 0 ? 25 : tBatt < 20 ? Math.round(25 + (tBatt / 20) * 165) : tBatt <= 38 ? 250 : 140;
      const warm = tBatt >= 20 && tBatt <= 38;
      battBox.setAttribute("fill", tBatt < 0 ? "#0369a1" : warm ? "#047857" : tBatt > 38 ? "#b91c1c" : "#b45309");
      battTxt.textContent = `Battery: ${tBatt.toFixed(1)}°C`;
      chargeTxt.textContent = `DCFC Max: ${maxKw} kW`;

      pipeBattInv.setAttribute("stroke", route === "scavenge" || route === "heatpump" ? "#f97316" : "#cbd5e1");
      pipeBattHP.setAttribute("stroke", route === "heatpump" ? "#a855f7" : "#cbd5e1");
      pipeRad.setAttribute("stroke", route === "radiator" ? "#38bdf8" : "#cbd5e1");
      valveTxt.textContent = route === "heatpump" ? "Heat Pump" : route === "scavenge" ? "Scavenge" : "Radiator";

      if (warm) ctx.status("Optimal 25°C preconditioning window! 250 kW DC Fast-Charge ready!", "good");
      else if (route === "radiator" && tBatt < 10) ctx.status("Radiator dumps heat to -15°C air — switch to Heat Pump!", "warn");
      else ctx.status(`Preconditioning: ${tBatt.toFixed(1)}°C · Max Charge ${maxKw} kW`);

      setReadout(ctx, [
        ["Battery Temp", `${tBatt.toFixed(1)} °C (Target 20–35°C)`],
        ["Octovalve", route === "heatpump" ? "HP + Scavenge (+14kW)" : route === "scavenge" ? "Inverter Only (+4kW)" : "Radiator Reject"],
        ["Fast Charge", `${maxKw} kW`],
      ]);
    }

    const routeChips = ctx.chipGroup(
      [
        { value: "radiator", label: "Radiator" },
        { value: "scavenge", label: "Inverter Scavenge" },
        { value: "heatpump", label: "Heat Pump Boost" },
      ],
      "radiator",
      (v) => { route = v; render(); },
    );

    ctrlRow(ctx, [
      routeChips,
      ctx.btn("↺ Cold Reset", () => { tBatt = -15; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 7.2 (Preserved): Battery EKF & Torque Vectoring
  function mountEkfTorqueVector(ctx) {
    const svg = ctx.svg("Battery Extended Kalman Filter and Split-Mu Torque Vectoring");
    ctx.stage.append(svg);

    let qrTrust = 0.65;
    let torqueVector = false;
    let steerDeg = 22;

    ctx.shape(svg, "rect", { x: 16, y: 14, width: 608, height: 176, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 32, y: 36, "font-size": 13, "font-weight": 800 }, "1. Extended Kalman Filter SOC (True vs. Drifted Coulomb vs. EKF)");

    const trueLine = ctx.shape(svg, "path", { fill: "none", stroke: "#10b981", "stroke-width": 3 });
    const driftLine = ctx.shape(svg, "path", { fill: "none", stroke: "#ef4444", "stroke-width": 2, "stroke-dasharray": "5 4" });
    const ekfLine = ctx.shape(svg, "path", { fill: "none", stroke: "#7c3aed", "stroke-width": 3.5 });

    ctx.shape(svg, "rect", { x: 430, y: 42, width: 172, height: 12, rx: 6, fill: "#cbd5e1" });
    ctx.shape(svg, "text", { x: 516, y: 74, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "EKF Trust (Coulomb ↔ OCV)");
    const ekfHandle = ctx.handle(svg, 0, 0, {
      color: "#7c3aed",
      r: 12,
      hitR: 24,
      attrs: { "aria-label": "Adjust EKF Q/R Kalman gain trust" },
      onDrag: {
        onMove(x) {
          qrTrust = clamp((x - 430) / 172, 0, 1);
          render();
        },
      },
    });

    ctx.shape(svg, "rect", { x: 16, y: 202, width: 608, height: 184, rx: 16, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 32, y: 224, "font-size": 13, "font-weight": 800 }, "2. Split-μ Corner (Left Ice μ=0.15 / Right Dry μ=0.85)");

    ctx.shape(svg, "rect", { x: 32, y: 240, width: 280, height: 58, rx: 8, fill: "#38bdf8", opacity: 0.45 });
    ctx.shape(svg, "rect", { x: 32, y: 298, width: 280, height: 58, rx: 8, fill: "#475569", opacity: 0.45 });

    ctx.shape(svg, "path", { d: "M 64 298 Q 184 296 296 258", fill: "none", stroke: "#10b981", "stroke-width": 4, "stroke-dasharray": "6 5" });
    const actualArc = ctx.shape(svg, "path", { fill: "none", stroke: "#f97316", "stroke-width": 4 });
    const carIcon = ctx.shape(svg, "rect", { x: 118, y: 278, width: 52, height: 28, rx: 8, fill: "var(--accent)", stroke: "#fff", "stroke-width": 2 });

    ctx.shape(svg, "rect", { x: 372, y: 274, width: 210, height: 12, rx: 6, fill: "#cbd5e1" });
    const steerTxt = ctx.shape(svg, "text", { x: 477, y: 312, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Corner Steer: 22°");
    const steerHandle = ctx.handle(svg, 0, 0, {
      color: "var(--accent)",
      r: 12,
      hitR: 24,
      attrs: { "aria-label": "Drag corner steering angle" },
      onDrag: {
        onMove(x) {
          steerDeg = Math.round(clamp((x - 372) / 210, 0, 1) * 35);
          render();
        },
      },
    });

    function render() {
      ekfHandle.setAttribute("transform", `translate(${(430 + qrTrust * 172).toFixed(1)},48)`);
      steerHandle.setAttribute("transform", `translate(${(372 + (steerDeg / 35) * 210).toFixed(1)},280)`);

      const pTrue = [], pDrift = [], pEkf = [];
      let sumSq = 0;
      for (let i = 0; i <= 20; i++) {
        const t = i / 20;
        const x = 36 + t * 370;
        const socTrue = 82 - t * 36;
        const socDrift = socTrue + t * 14;
        const noise = Math.sin(i * 2.1) * (qrTrust * 2.2);
        const socEkf = socDrift * (1 - qrTrust) + socTrue * qrTrust + (qrTrust > 0.85 ? noise : noise * 0.4);
        sumSq += Math.pow(socEkf - socTrue, 2);
        const mapY = (s) => 170 - ((s - 35) / 60) * 114;
        pTrue.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${mapY(socTrue).toFixed(1)}`);
        pDrift.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${mapY(socDrift).toFixed(1)}`);
        pEkf.push(`${i === 0 ? "M" : "L"} ${x.toFixed(1)} ${mapY(socEkf).toFixed(1)}`);
      }
      trueLine.setAttribute("d", pTrue.join(" "));
      driftLine.setAttribute("d", pDrift.join(" "));
      ekfLine.setAttribute("d", pEkf.join(" "));
      const rmse = Math.sqrt(sumSq / 21);

      const deltaMz = torqueVector ? Math.round(steerDeg * 42) : 0;
      const understeer = torqueVector ? 0 : steerDeg * 1.45;
      const endY = 258 + understeer;
      actualArc.setAttribute("d", `M 64 298 Q 184 ${296 + understeer * 0.4} 296 ${endY.toFixed(1)}`);
      actualArc.setAttribute("stroke", torqueVector ? "#10b981" : "#f97316");
      carIcon.setAttribute("transform", `rotate(${(-steerDeg * 0.45 + understeer * 0.25).toFixed(1)} 144 292)`);
      steerTxt.textContent = `Corner Steer: ${steerDeg}° · ΔM_z = ${deltaMz} N·m`;

      const goodEkf = rmse < 1.8;
      if (goodEkf && torqueVector) ctx.status(`EKF RMSE ${rmse.toFixed(1)}% & Active Yaw ΔM_z=${deltaMz} N·m holding icy apex!`, "good");
      else ctx.status(`EKF RMSE: ${rmse.toFixed(1)}% · ${torqueVector ? "Vectoring ON" : "Open 50/50 Understeering"}`);

      setReadout(ctx, [
        ["EKF SOC RMSE", `${rmse.toFixed(2)}% (K=${qrTrust.toFixed(2)})`],
        ["Torque Split", torqueVector ? "22% Left / 78% Right" : "50% Left / 50% Right"],
        ["Yaw Moment ΔMz", `${deltaMz} N·m`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎯 Optimal EKF", () => { qrTrust = 0.72; ctx.sfx.pop(); render(); }),
      ctx.btn("⚡ Torque Vector", () => { torqueVector = !torqueVector; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 7.3 14-DOF Full-Vehicle Coupled Multibody Yaw-Roll-Pitch Stability
  function mountMultibody14Dof(ctx) {
    const svg = ctx.svg("14-DOF full-vehicle coupled yaw, roll, pitch and 4-wheel spin dynamics");
    ctx.stage.append(svg);

    let speedKmh = 115; // 40..180
    let windKn = 3.2; // 0..6 kN lateral gust
    let rollBar = 1.0; // 0.3..1.8 anti-roll stiffness

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const spHandle = ctx.handle(ctrlLayer, 140 + ((speedKmh - 40) / 140) * 360, 338, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "V",
      pulse: true,
      attrs: { "aria-label": "Drag vehicle speed km/h" },
      onDrag: {
        onMove(x) {
          speedKmh = clamp(Math.round(40 + ((x - 140) / 360) * 140), 40, 180);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const v = speedKmh / 3.6;
      const rollDeg = clamp((windKn * 1.45 * (v / 30)) / rollBar, 0, 12);
      const yawOsc = clamp((windKn * 2.1 * (v / 30)) / Math.sqrt(rollBar), 0, 18);
      const margin = clamp(100 - (rollDeg * 4.5 + yawOsc * 2.8), 0, 100);

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      // Rear-view Roll + Coupled Time Traces
      ctx.shape(scene, "rect", { x: 34, y: 36, width: 224, height: 260, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 146, y: 60, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `Body Roll φ = ${rollDeg.toFixed(1)}°`);
      ctx.shape(scene, "rect", { x: 54, y: 244, width: 184, height: 14, rx: 4, fill: "var(--car-svg-asphalt)" });
      const cgG = ctx.shape(scene, "g", { transform: `rotate(${rollDeg.toFixed(1)} 146 210)` });
      ctx.shape(cgG, "rect", { x: 84, y: 138, width: 124, height: 70, rx: 14, fill: "#0369a1", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(cgG, "rect", { x: 102, y: 108, width: 88, height: 36, rx: 10, fill: "#bae6fd" });
      ctx.shape(scene, "rect", { x: 82, y: 204, width: 22, height: 42, rx: 5, fill: "#0f172a" });
      ctx.shape(scene, "rect", { x: 188, y: 204, width: 22, height: 42, rx: 5, fill: "#0f172a" });
      drawArrow(ctx, scene, 46, 150, 82, 150, "#be123c", { width: 4 });

      // Right: Coupled Yaw-Roll Impulse Response
      const map = StemEngines.common.axes(ctx, scene, { x: 288, y: 40, w: 306, h: 256 }, { x: [0, 3], y: [-12, 14] }, { xLabel: "Time (s)", yLabel: "Yaw/Roll (°)" });
      const yawPts = [], rollPts = [];
      const zeta = clamp(0.55 - (v - 20) * 0.008 + (rollBar - 1) * 0.15, 0.08, 0.8);
      for (let t = 0; t <= 3; t += 0.05) {
        const yv = yawOsc * Math.exp(-zeta * 4.5 * t) * Math.sin(5.2 * t);
        const rv = rollDeg * Math.exp(-zeta * 4.0 * t) * Math.sin(4.4 * t + 0.4);
        yawPts.push([map.toSvgX(t), map.toSvgY(yv)]);
        rollPts.push([map.toSvgX(t), map.toSvgY(rv)]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(yawPts), fill: "none", stroke: "#6d28d9", "stroke-width": 3 });
      ctx.shape(scene, "path", { d: pathFromPoints(rollPts), fill: "none", stroke: "#047857", "stroke-width": 2.6, "stroke-dasharray": "5 4" });

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Speed ${speedKmh} km/h · Anti-Roll Bar ${rollBar.toFixed(1)}× · Stability Margin ${Math.round(margin)}%`);

      moveHandle(spHandle, 140 + ((speedKmh - 40) / 140) * 360, 338);
      ctx.status(margin < 35 ? "Coupled roll-steer oscillation near rollover/spin boundary!" : `14-DOF multibody states settle cleanly (${Math.round(margin)}% margin)`, margin < 35 ? "warn" : "good");
      setReadout(ctx, [
        ["Body Roll φ", `${rollDeg.toFixed(1)}°`],
        ["Peak Yaw Rate", `${yawOsc.toFixed(1)} °/s`],
        ["Stability Margin", `${Math.round(margin)}%`],
      ]);
    }

    const bChips = ctx.chipGroup(
      [
        { value: 0.4, label: "Soft ARB (0.4×)" },
        { value: 1.0, label: "Stock ARB (1.0×)" },
        { value: 1.7, label: "Track ARB (1.7×)" },
      ],
      1.0,
      (v) => { rollBar = Number(v); render(); },
    );
    ctx.controls.append(bChips);

    render();
  }

  // 7.4 Nonlinear MPC Drift & g-g-v Envelope Obstacle Avoidance
  function mountNmpcGgv(ctx) {
    const svg = ctx.svg("Nonlinear MPC receding horizon path planning inside g-g-v envelope");
    ctx.stage.append(svg);

    let obsY = 200; // 130..270 obstacle lane shift
    let vTarget = 26; // m/s (15..36)

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const obsHandle = ctx.handle(ctrlLayer, 360, obsY, {
      color: "#be123c",
      r: 14,
      hitR: 26,
      label: "🚧",
      pulse: true,
      attrs: { "aria-label": "Drag road obstacle laterally" },
      onDrag: {
        onMove(_, y) {
          obsY = clamp(Math.round(y), 120, 280);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const dodgeUp = obsY >= 200;
      const clearY = dodgeUp ? obsY - 82 : obsY + 82;
      const reqLatG = Math.abs(200 - clearY) * 0.0085 * (vTarget / 22) ** 2;
      const muMax = 0.92;
      const feasible = reqLatG <= muMax;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      // Road lanes
      ctx.shape(scene, "rect", { x: 34, y: 92, width: 400, height: 216, rx: 14, fill: "var(--car-svg-asphalt)" });
      ctx.shape(scene, "line", { x1: 34, y1: 200, x2: 434, y2: 200, stroke: "#facc15", "stroke-width": 2.5, "stroke-dasharray": "12 10" });

      // NMPC receding-horizon trajectory
      const d = `M 86 200 C 180 200 240 ${clearY} 360 ${clearY} S 410 200 426 200`;
      ctx.shape(scene, "path", { d, fill: "none", stroke: feasible ? "#4ade80" : "#fb7185", "stroke-width": 4.5 });
      ctx.shape(scene, "rect", { x: 64, y: 186, width: 42, height: 28, rx: 6, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 2 });

      // Right: g-g-v Friction Diamond
      ctx.shape(scene, "rect", { x: 448, y: 54, width: 158, height: 254, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 527, y: 78, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "g-g-v Boundary");
      ctx.shape(scene, "circle", { cx: 527, cy: 192, r: 58, fill: feasible ? "rgba(4,120,87,0.14)" : "rgba(190,18,60,0.16)", stroke: feasible ? "#047857" : "#be123c", "stroke-width": 2.5 });
      const ptX = 527 + clamp((reqLatG / muMax) * 56, 0, 72) * (dodgeUp ? -1 : 1);
      ctx.shape(scene, "circle", { cx: ptX, cy: 192, r: 6.5, fill: feasible ? "#047857" : "#be123c" });
      callout(ctx, scene, 320, 48, feasible ? `NMPC Feasible: ${reqLatG.toFixed(2)} g ≤ ${muMax} g` : `EXCEEDS g-g-v (${reqLatG.toFixed(2)} g > ${muMax} g) — Slow Down!`, {
        fontSize: 12.5,
        stroke: feasible ? "#047857" : "#be123c",
      });

      moveHandle(obsHandle, 356, obsY);
      ctx.status(feasible ? `NMPC steers clean horizon inside g-g-v friction circle (${reqLatG.toFixed(2)}g)!` : "Requested dodge exceeds tire friction — reduce entry speed!", feasible ? "good" : "warn");
      setReadout(ctx, [
        ["Entry Speed", `${Math.round(vTarget * 3.6)} km/h`],
        ["Peak Lateral g", `${reqLatG.toFixed(2)} g (Max ${muMax}g)`],
        ["NMPC Status", feasible ? "Feasible Horizon" : "Infeasible!"],
      ]);
    }

    const vChips = ctx.chipGroup(
      [
        { value: 20, label: "72 km/h Safe" },
        { value: 28, label: "100 km/h Limit" },
        { value: 36, label: "130 km/h Over" },
      ],
      26,
      (v) => { vTarget = Number(v); render(); },
    );
    ctx.controls.append(vChips);

    render();
  }

  // 7.5 Electrochemical Doyle-Fuller-Newman (DFN) P2D Battery PDE (<canvas> + SVG)
  function mountDfnP2dPde(ctx) {
    const W = 640, H = 400;
    const wrap = ctx.E("div", { class: "car-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: W, height: H });
    const svg = ctx.svg("Doyle-Fuller-Newman P2D electrochemical battery concentration PDE", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const Nx = 48;
    let ce = new Float64Array(Nx);
    let cs = new Float64Array(Nx);
    let cRate = 3.0; // 0.5..6.0 C
    let running = true;

    function resetDfn() {
      for (let i = 0; i < Nx; i++) { ce[i] = 1.0; cs[i] = 0.65; }
    }
    resetDfn();

    const ctrlLayer = ctx.shape(svg, "g", {});
    const cHandle = ctx.handle(ctrlLayer, 140 + ((cRate - 0.5) / 5.5) * 360, 344, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "C",
      pulse: true,
      attrs: { "aria-label": "Drag charge/discharge C-rate" },
      onDrag: {
        onMove(x) {
          cRate = clamp(0.5 + ((x - 140) / 360) * 5.5, 0.5, 6.0);
          moveHandle(cHandle, 140 + ((cRate - 0.5) / 5.5) * 360, 344);
        },
      },
    });

    const overlay = ctx.shape(svg, "g", { "pointer-events": "none" });
    ctx.shape(overlay, "rect", { x: 140, y: 338, width: 360, height: 12, rx: 6, fill: "rgba(148,163,184,0.35)" });
    callout(ctx, overlay, 320, 34, "DFN Pseudo-2D PDE: Anode | Separator | Cathode", { fontSize: 12 });

    const g2d = canvas.getContext("2d");
    let rafId = null;

    function tick() {
      if (running) {
        const nextCe = new Float64Array(Nx);
        const D = 0.22;
        for (let i = 0; i < Nx; i++) {
          const left = i > 0 ? ce[i - 1] : ce[0];
          const right = i < Nx - 1 ? ce[i + 1] : ce[Nx - 1];
          const src = i < 16 ? 0.0045 * cRate : i > 31 ? -0.0045 * cRate : 0;
          nextCe[i] = clamp(ce[i] + D * (left - 2 * ce[i] + right) + src, 0.12, 1.88);
          if (i < 16) cs[i] = clamp(cs[i] - 0.0005 * cRate, 0.05, 0.98);
          if (i > 31) cs[i] = clamp(cs[i] + 0.0005 * cRate, 0.05, 0.98);
        }
        ce = nextCe;
      }

      if (g2d) {
        g2d.clearRect(0, 0, W, H);
        g2d.fillStyle = "#0f172a";
        g2d.fillRect(0, 0, W, H);

        // Zone backgrounds
        g2d.fillStyle = "rgba(3,105,161,0.18)"; g2d.fillRect(50, 66, 180, 232);
        g2d.fillStyle = "rgba(148,163,184,0.14)"; g2d.fillRect(230, 66, 180, 232);
        g2d.fillStyle = "rgba(4,120,87,0.18)"; g2d.fillRect(410, 66, 180, 232);

        // Electrolyte c_e(x) curve
        g2d.beginPath();
        for (let i = 0; i < Nx; i++) {
          const px = 50 + (i / (Nx - 1)) * 540;
          const py = 260 - (ce[i] / 1.9) * 160;
          if (i === 0) g2d.moveTo(px, py);
          else g2d.lineTo(px, py);
        }
        g2d.strokeStyle = "#38bdf8";
        g2d.lineWidth = 4;
        g2d.stroke();

        // Particle lithium fraction dots
        for (let i = 2; i < Nx; i += 4) {
          if (i >= 16 && i <= 31) continue;
          const px = 50 + (i / (Nx - 1)) * 540;
          g2d.fillStyle = i < 16 ? "#f59e0b" : "#4ade80";
          g2d.beginPath();
          g2d.arc(px, 280 - cs[i] * 50, 7, 0, Math.PI * 2);
          g2d.fill();
        }
      }

      const dCe = ce[0] - ce[Nx - 1];
      const depleted = ce[Nx - 1] < 0.28;
      ctx.status(depleted ? "Cathode electrolyte depleted! Concentration overpotential spikes!" : `P2D Δc_e = ${dCe.toFixed(2)} M @ ${cRate.toFixed(1)}C`, depleted ? "warn" : "good");
      setReadout(ctx, [
        ["Rate", `${cRate.toFixed(1)} C`],
        ["Electrolyte Δc_e", `${dCe.toFixed(2)} mol/L`],
        ["Cathode c_e,min", `${ce[Nx - 1].toFixed(2)} M ${depleted ? "(Depleted!)" : ""}`],
      ]);
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    ctrlRow(ctx, [
      ctx.btn("1C Gentle", () => { cRate = 1.0; moveHandle(cHandle, 140 + ((cRate - 0.5) / 5.5) * 360, 344); ctx.sfx.pop(); }),
      ctx.btn("5.5C Extreme", () => { cRate = 5.5; moveHandle(cHandle, 140 + ((cRate - 0.5) / 5.5) * 360, 344); ctx.sfx.boing(); }),
      ctx.btn("↺ Reset DFN", () => { resetDfn(); ctx.sfx.pop(); }, { primary: true }),
    ]);
  }

  // 7.6 Tire-Snow / Hydroplaning FSI Wedge (<canvas> + SVG)
  function mountHydroplaningFsi(ctx) {
    const W = 640, H = 400;
    const wrap = ctx.E("div", { class: "car-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: W, height: H });
    const svg = ctx.svg("Reynolds lubrication fluid-structure wedge tire hydroplaning", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    let speedKmh = 85; // 40..145
    let treadMm = 6.0; // 1..8 mm
    let psi = 32; // 24..40

    const ctrlLayer = ctx.shape(svg, "g", {});
    const vHandle = ctx.handle(ctrlLayer, 140 + ((speedKmh - 40) / 105) * 360, 344, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "V",
      pulse: true,
      attrs: { "aria-label": "Drag highway speed in standing water" },
      onDrag: {
        onMove(x) {
          speedKmh = clamp(Math.round(40 + ((x - 140) / 360) * 105), 40, 145);
          moveHandle(vHandle, 140 + ((speedKmh - 40) / 105) * 360, 344);
        },
      },
    });

    const overlay = ctx.shape(svg, "g", { "pointer-events": "none" });
    ctx.shape(overlay, "rect", { x: 140, y: 338, width: 360, height: 12, rx: 6, fill: "rgba(148,163,184,0.35)" });
    callout(ctx, overlay, 320, 34, "Tire Hydroplaning FSI Wedge (Horne's V_p = 10.35√P)", { fontSize: 12 });

    const g2d = canvas.getContext("2d");
    let phase = 0, rafId = null;

    function tick() {
      phase = (phase + speedKmh * 0.06) % 40;
      const vHorne = 10.35 * Math.sqrt(psi) * (0.72 + treadMm * 0.045) * 1.609; // km/h adjusted for tread drainage
      const liftFrac = clamp(Math.pow(speedKmh / vHorne, 2), 0.08, 1.15);
      const hydroplaning = liftFrac >= 0.98;

      if (g2d) {
        g2d.clearRect(0, 0, W, H);
        g2d.fillStyle = "#0f172a";
        g2d.fillRect(0, 0, W, H);

        // Asphalt & Standing Water Film
        g2d.fillStyle = "#334155";
        g2d.fillRect(40, 260, 560, 34);
        g2d.fillStyle = "rgba(56,189,248,0.55)";
        g2d.fillRect(40, 246, 560, 14);

        // Tire lifted by hydrodynamic pressure wedge
        const liftPx = liftFrac * 18;
        const tireCy = 166 - liftPx;
        g2d.fillStyle = "#1e293b";
        g2d.strokeStyle = hydroplaning ? "#fb7185" : "#cbd5e1";
        g2d.lineWidth = 4;
        g2d.beginPath();
        g2d.arc(320, tireCy, 86, 0, Math.PI * 2);
        g2d.fill();
        g2d.stroke();

        // Hydrodynamic pressure bow wave
        g2d.fillStyle = "rgba(56,189,248,0.75)";
        g2d.beginPath();
        g2d.moveTo(210, 250);
        g2d.quadraticCurveTo(280, 246 - liftPx * 0.9, 390, 250);
        g2d.lineTo(390, 258);
        g2d.lineTo(210, 258);
        g2d.fill();
      }

      ctx.status(hydroplaning ? `HYDROPLANING! Water wedge lifts tire off asphalt (V > ${Math.round(vHorne)} km/h)!` : `Tread drains water · Liftoff threshold V_p ≈ ${Math.round(vHorne)} km/h`, hydroplaning ? "warn" : "good");
      setReadout(ctx, [
        ["Speed / V_p", `${speedKmh} / ${Math.round(vHorne)} km/h`],
        ["Tread Depth", `${treadMm.toFixed(1)} mm`],
        ["Contact Patch", hydroplaning ? "0% (Floating!)" : `${Math.round((1 - liftFrac * 0.7) * 100)}% Rubber`],
      ]);
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    const tChips = ctx.chipGroup(
      [
        { value: 1.5, label: "1.5mm Bald" },
        { value: 4.5, label: "4.5mm Worn" },
        { value: 8.0, label: "8mm New" },
      ],
      6.0,
      (v) => { treadMm = Number(v); },
    );
    ctx.controls.append(tChips);
  }

  // 7.7 Autonomous Racing Minimum-Time Pontryagin Control
  function mountPontryaginMinTime(ctx) {
    const svg = ctx.svg("Pontryagin minimum-time speed profile across a hairpin corner");
    ctx.stage.append(svg);

    let apexKappa = 0.045; // 0.015 .. 0.08 1/m
    let mu = 1.15;

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const kHandle = ctx.handle(ctrlLayer, 140 + ((apexKappa - 0.015) / 0.065) * 360, 338, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "κ",
      pulse: true,
      attrs: { "aria-label": "Drag corner apex curvature kappa" },
      onDrag: {
        onMove(x) {
          apexKappa = clamp(0.015 + ((x - 140) / 360) * 0.065, 0.015, 0.08);
          render();
        },
      },
    });

    function solveSpeedProfile() {
      const N = 60, ds = 4; // 240 m segment
      const vCap = new Array(N);
      for (let i = 0; i < N; i++) {
        const sNorm = (i - N * 0.5) / 8;
        const kap = apexKappa * Math.exp(-sNorm * sNorm);
        vCap[i] = kap > 1e-4 ? Math.min(72, Math.sqrt((mu * 9.81) / kap)) : 72;
      }
      // Forward pass (max accel)
      const vFwd = [...vCap];
      for (let i = 1; i < N; i++) {
        const aMax = 8.5;
        vFwd[i] = Math.min(vCap[i], Math.sqrt(vFwd[i - 1] ** 2 + 2 * aMax * ds));
      }
      // Backward pass (max braking)
      const vOpt = [...vFwd];
      for (let i = N - 2; i >= 0; i--) {
        const aBrk = mu * 9.81;
        vOpt[i] = Math.min(vOpt[i], Math.sqrt(vOpt[i + 1] ** 2 + 2 * aBrk * ds));
      }
      let lapTime = 0;
      for (let i = 0; i < N; i++) lapTime += ds / Math.max(4, vOpt[i]);
      return { vCap, vOpt, lapTime, vApex: Math.min(...vOpt) };
    }

    function render() {
      scene.replaceChildren();
      const { vCap, vOpt, lapTime, vApex } = solveSpeedProfile();

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      const map = StemEngines.common.axes(ctx, scene, { x: 68, y: 38, w: 512, h: 256 }, { x: [0, 240], y: [0, 80] }, { xLabel: "Track s (m)", yLabel: "Speed (m/s)" });

      ctx.shape(scene, "path", { d: pathFromPoints(vCap.map((v, i) => [map.toSvgX(i * 4), map.toSvgY(v)])), fill: "none", stroke: "#64748b", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(scene, "path", { d: pathFromPoints(vOpt.map((v, i) => [map.toSvgX(i * 4), map.toSvgY(v)])), fill: "none", stroke: "#047857", "stroke-width": 3.5 });
      callout(ctx, scene, 320, 66, `Bang-Bang Brake → Apex ${Math.round(vApex * 3.6)} km/h → Full Throttle · Sector ${lapTime.toFixed(2)} s`, { fontSize: 11.5 });

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Apex Curvature κ = ${apexKappa.toFixed(3)} m⁻¹ (Radius R = ${Math.round(1 / apexKappa)} m)`);

      moveHandle(kHandle, 140 + ((apexKappa - 0.015) / 0.065) * 360, 338);
      ctx.status(`Pontryagin Min-Time sector: ${lapTime.toFixed(2)} s · Apex ${Math.round(vApex * 3.6)} km/h`);
      setReadout(ctx, [
        ["Sector Time", `${lapTime.toFixed(2)} s`],
        ["Apex Speed", `${Math.round(vApex * 3.6)} km/h`],
        ["Corner Radius R", `${Math.round(1 / apexKappa)} m (μ=${mu})`],
      ]);
    }

    const mChips = ctx.chipGroup(
      [
        { value: 0.75, label: "Wet μ=0.75" },
        { value: 1.15, label: "Slick μ=1.15" },
        { value: 1.75, label: "Aero Downforce" },
      ],
      1.15,
      (v) => { mu = Number(v); render(); },
    );
    ctx.controls.append(mChips);

    render();
  }

  // 7.8 Multi-Motor Pareto, Dynamic Inductive Road Charging & Active Maglev
  function mountWirelessMaglevPareto(ctx) {
    const svg = ctx.svg("Multi-motor Pareto torque, dynamic inductive road coils, and active maglev");
    ctx.stage.append(svg);

    let mode = "pareto"; // pareto, inductive, maglev
    let param = 0.55; // 0..1

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const pHandle = ctx.handle(ctrlLayer, 140 + param * 360, 338, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "u",
      pulse: true,
      attrs: { "aria-label": "Adjust optimization or air-gap parameter" },
      onDrag: {
        onMove(x) {
          param = clamp((x - 140) / 360, 0, 1);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      if (mode === "pareto") {
        const map = StemEngines.common.axes(ctx, scene, { x: 74, y: 40, w: 500, h: 256 }, { x: [0, 1], y: [82, 98] }, { xLabel: "Front/Rear Split α", yLabel: "System Eff %" });
        const pts = [];
        let bestAlpha = 0, bestEff = 0;
        for (let a = 0; a <= 1; a += 0.025) {
          const eff = 95.5 - 11 * Math.pow(a - 0.68, 2) - 4 * Math.sin(a * Math.PI) * 0.4;
          if (eff > bestEff) { bestEff = eff; bestAlpha = a; }
          pts.push([map.toSvgX(a), map.toSvgY(eff)]);
        }
        ctx.shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "#047857", "stroke-width": 3.5 });
        const curEff = 95.5 - 11 * Math.pow(param - 0.68, 2) - 4 * Math.sin(param * Math.PI) * 0.4;
        ctx.shape(scene, "circle", { cx: map.toSvgX(param), cy: map.toSvgY(curEff), r: 6.5, fill: "#6d28d9" });
        callout(ctx, scene, 320, 68, `Dual-Motor Pareto Optimal Split α*=${bestAlpha.toFixed(2)} (${bestEff.toFixed(1)}% Eff)`, { fontSize: 12 });
        ctx.status(`Front/Rear motor split ${Math.round(param * 100)}%/${Math.round((1 - param) * 100)}% → ${curEff.toFixed(1)}% total efficiency`);
        setReadout(ctx, [["Mode", "Multi-Motor Pareto"], ["Split Front/Rear", `${Math.round(param * 100)}% / ${Math.round((1 - param) * 100)}%`], ["Drivetrain Eff", `${curEff.toFixed(2)}%`]]);
      } else if (mode === "inductive") {
        const alignErrMm = Math.round((param - 0.5) * 240);
        const coupling = clamp(0.45 * Math.exp(-Math.pow(alignErrMm / 115, 2)), 0.05, 0.45);
        const pRx = Math.round(110 * (coupling / 0.45));
        ctx.shape(scene, "rect", { x: 84, y: 244, width: 472, height: 28, rx: 8, fill: "#334155" });
        ctx.shape(scene, "rect", { x: 260, y: 230, width: 120, height: 16, rx: 6, fill: "#0369a1" });
        ctx.shape(scene, "rect", { x: 260 + alignErrMm, y: 128, width: 120, height: 28, rx: 8, fill: "#047857", stroke: "#ffffff", "stroke-width": 2 });
        for (let f = -1; f <= 1; f++) {
          ctx.shape(scene, "path", { d: `M ${320 + f * 30} 230 Q ${320 + alignErrMm * 0.5 + f * 24} 190 ${320 + alignErrMm + f * 30} 156`, fill: "none", stroke: "#facc15", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
        }
        callout(ctx, scene, 320, 68, `85 kHz Dynamic Road Coil · k = ${coupling.toFixed(2)} · Power ${pRx} kW`, { fontSize: 12.5 });
        ctx.status(`Offset ${alignErrMm} mm → Inductive coupling k=${coupling.toFixed(2)}, ${pRx} kW wireless transfer!`);
        setReadout(ctx, [["Mode", "Inductive Highway"], ["Lateral Offset", `${alignErrMm} mm`], ["Rx Power", `${pRx} kW (k=${coupling.toFixed(2)})`]]);
      } else {
        const gapMm = Math.round(8 + param * 26);
        const curA = (gapMm * 2.4).toFixed(1);
        const fMag = Math.round(4500 * Math.pow(16 / gapMm, 1.4));
        ctx.shape(scene, "rect", { x: 110, y: 256, width: 420, height: 28, rx: 8, fill: "#475569" });
        ctx.shape(scene, "rect", { x: 160, y: 204 - gapMm * 1.4, width: 320, height: 52, rx: 12, fill: "#6d28d9", stroke: "#ffffff", "stroke-width": 2 });
        ctx.shape(scene, "text", { x: 320, y: 235 - gapMm * 1.4, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ffffff" }, `Active Maglev Chassis · Gap ${gapMm} mm`);
        callout(ctx, scene, 320, 68, `Earnshaw PID Stabilizer: F_mag = B²A/(2μ₀) = ${fMag} N`, { fontSize: 12.5 });
        ctx.status(`Maglev air gap ${gapMm} mm requires ${curA} A closed-loop current feedback!`);
        setReadout(ctx, [["Mode", "Active Maglev"], ["Air Gap", `${gapMm} mm`], ["Coil Current", `${curA} A (${fMag} N)`]]);
      }

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, mode === "pareto" ? "Drag Motor Split α" : mode === "inductive" ? "Drag Coil Lateral Alignment" : "Drag Active Air Gap");

      moveHandle(pHandle, 140 + param * 360, 338);
    }

    const mChips = ctx.chipGroup(
      [
        { value: "pareto", label: "Pareto Split" },
        { value: "inductive", label: "Inductive Road" },
        { value: "maglev", label: "Active Maglev" },
      ],
      "pareto",
      (v) => { mode = v; render(); },
    );
    ctx.controls.append(mChips);

    render();
  }

  const chapters = [
    {
      id: "ev-thermal-loop",
      tier: "phd",
      icon: "🌡️",
      title: "EV Octovalve Heat Pump",
      prompt: "Route the 4-way octovalve at -15°C to warm the battery to 25°C for 250 kW fast charging!",
      speech: {
        en: "Route the octovalve and heat pump at minus fifteen degrees to warm the battery to twenty-five degrees for fast charging.",
        fr: "Oriente l'octovalve et la pompe à chaleur à moins quinze degrés pour préchauffer la batterie à vingt-cinq degrés.",
        zh: "在零下十五度下切换八通阀与热泵管路，将电池预热至二十五度以开启250千瓦快充。",
        yue: "喺零下十五度切換多路閥同熱泵管路，將電池預熱到二十五度去支援二百五十千瓦快充。",
      },
      biggerIdea: {
        summary: "Charging a cold (<0°C) Li-ion battery rapidly causes metallic lithium plating on the anode. An octovalve + heat pump scavenges inverter heat and ambient enthalpy to precondition the pack.",
        formula: "C_th · dT_b/dt = Q_scavenge + COP·P_comp − hA(T_b − T_amb)\nSafe 250 kW DCFC requires T_batt ≥ 20°C",
        note: "When T_batt reaches >38°C during high-rate charging, the octovalve switches to Radiator Cooling.",
      },
      mount: (ctx) => mountEvThermalLoop(wrapCtx(ctx)),
    },
    {
      id: "ekf-torque-vector",
      tier: "phd",
      icon: "🧭",
      title: "Battery EKF & Vectoring",
      prompt: "Drag the EKF Q/R trust handle to defeat drift, and enable torque vectoring on split-μ ice!",
      speech: {
        en: "Tune the Extended Kalman Filter gain to eliminate current sensor drift, and activate dual-motor torque vectoring on split ice.",
        fr: "Règle le filtre de Kalman étendu pour corriger la dérive du capteur, puis active la vectorisation du couple sur glace.",
        zh: "调节扩展卡尔曼滤波信任度消除电流漂移误差，并在对称冰雪弯道启用双电机扭矩矢量控制。",
        yue: "調較卡爾曼濾波比例消除電流飄移誤差，再喺冰面彎路開雙摩打扭力矢量控制。",
      },
      biggerIdea: {
        summary: "An EKF fuses noisy Coulomb counting (integral of I·dt) with nonlinear OCV(SOC) voltage updates via Kalman gain K, while dual-motor torque vectoring creates a stabilizing yaw moment ΔMz.",
        formula: "x_k = x_{k-1} − (ηΔt/C)I_k + w_k,  K_k = P_k H^T (H P_k H^T + R)^{-1}\nYaw Moment: ΔM_z = (T_R − T_L) · track / (2 R_w)",
        note: "Trusting raw current alone (R→∞) causes unbounded drift; tuning Q/R balances smooth tracking with OCV correction.",
      },
      mount: (ctx) => mountEkfTorqueVector(wrapCtx(ctx)),
    },
    {
      id: "multibody-14dof-stability",
      tier: "phd",
      icon: "🕸️",
      title: "14-DOF Multibody Stability",
      prompt: "Inject crosswind yaw/roll disturbance and speed to test 14-DOF coupled stability margin!",
      speech: {
        en: "Test how highway speed and anti-roll bar stiffness govern coupled fourteen-degree-of-freedom yaw and roll stability.",
        fr: "Observe comment la vitesse et la barre antiroulis gouvernent la stabilité couplée à quatorze degrés de liberté.",
        zh: "改变车速与防倾杆刚度，观察十四自由度多体车辆动力学中侧倾与横摆的耦合稳定性。",
        yue: "改變車速同防傾桿硬度，睇吓十四自由度多體模型入面側傾同轉向嘅耦合穩定性。",
      },
      biggerIdea: {
        summary: "Full-vehicle fidelity tracks 14 states: 6-DOF sprung body (x, y, z, roll φ, pitch θ, yaw ψ), 4 wheel bounce modes z_u,i, and 4 wheel spins ω_i—capturing roll-steer and load transfer coupling.",
        formula: "6-DOF Sprung + 4 Unsprung z_u,i + 4 Wheel Spin ω_i = 14 DOF",
        note: "Stiffer anti-roll bars curb body roll φ and delay coupled fish-tailing at autobahn speeds.",
      },
      mount: (ctx) => mountMultibody14Dof(wrapCtx(ctx)),
    },
    {
      id: "nmpc-ggv-obstacle",
      tier: "phd",
      icon: "🚧",
      title: "NMPC & g-g-v Envelope",
      prompt: "Drag the obstacle cone and speed to watch NMPC steer along the g-g-v friction boundary!",
      speech: {
        en: "Drag the road obstacle across lanes and test whether nonlinear model predictive control stays inside the g-g-v friction envelope.",
        fr: "Déplace l'obstacle sur la route pour vérifier si le contrôle prédictif non linéaire reste dans l'enveloppe d'adhérence g-g-v.",
        zh: "横向拖动路面障碍物并调节车速，测试非线性模型预测控制能否在g-g-v摩擦包络线内安全避障。",
        yue: "橫向拖動路面障礙物同調較車速，測試非線性MPC可唔可以喺g-g-v極限內安全避障。",
      },
      biggerIdea: {
        summary: "Nonlinear Model Predictive Control (NMPC) optimizes a receding steering/braking horizon subject to obstacle avoidance tubes and the speed-dependent g-g-v combined acceleration envelope.",
        formula: "min Σ (||x_k − x_ref||_Q² + ||Δu_k||_R²)   s.t.  √(a_x² + a_y²) ≤ μ(v) g",
        note: "Downforce expands the g-g-v circle quadratically with speed, letting race cars pull >3g at high V!",
      },
      mount: (ctx) => mountNmpcGgv(wrapCtx(ctx)),
    },
    {
      id: "dfn-p2d-battery-pde",
      tier: "phd",
      icon: "⚛️",
      title: "Doyle-Fuller-Newman P2D PDE",
      prompt: "Crank C-rate on the P2D electrochemical PDE canvas to observe electrolyte & particle gradients!",
      speech: {
        en: "Increase fast-charge current on the Doyle-Fuller-Newman PDE solver to observe electrolyte depletion and solid diffusion limits.",
        fr: "Augmente le courant dans le solveur PDE Doyle-Fuller-Newman pour observer l'appauvrissement de l'électrolyte.",
        zh: "调高Doyle-Fuller-Newman准二维电池偏微分方程模型的倍率，观察电解液浓度极化与固相扩散梯度。",
        yue: "調高Doyle-Fuller-Newman電池偏微分方程倍率，睇吓電解液濃度極化同固相擴散限制。",
      },
      biggerIdea: {
        summary: "The physics-based DFN Pseudo-2D model couples 1D Li⁺ transport across the porous separator c_e(x,t) with radial solid-state diffusion c_s(r,t) inside active electrode particles.",
        formula: "ε ∂c_e/∂t = ∂/∂x(D_eff ∂c_e/∂x) + a(1 − t_+) j(x,t)",
        note: "When cathode electrolyte concentration drops near zero at extreme C-rates, fast-charging hits a diffusion wall.",
      },
      mount: (ctx) => mountDfnP2dPde(wrapCtx(ctx)),
    },
    {
      id: "tire-hydroplaning-fsi",
      tier: "phd",
      icon: "🌊",
      title: "Tire Hydroplaning FSI",
      prompt: "Drag speed past Horne's liftoff Vp = 10.35√P and deepen tread grooves on the FSI wedge!",
      speech: {
        en: "Push vehicle speed past Horne's hydroplaning threshold and compare worn bald rubber against deep tread grooves.",
        fr: "Dépasse le seuil d'aquaplanage de Horne et compare un pneu lisse à des rainures profondes.",
        zh: "将车速推高超过霍恩滑水临界速度，在流固耦合水膜模型上对比光头胎与深花纹胎的浮起现象。",
        yue: "將車速推高超過滑水臨界速度，喺流固耦合水膜模型比較光頭胎同深坑紋胎嘅浮起現象。",
      },
      biggerIdea: {
        summary: "Fluid-Structure Interaction (FSI) couples Reynolds hydrodynamic lubrication under the tire bow wave with rubber carcass deformation—when water pressure equals tire inflation P, the tire floats completely!",
        formula: "∂/∂x (h³ ∂p/∂x) = 6 η U ∂h/∂x,   V_p ≈ 10.35 √P_psi (mph)",
        note: "NASA discovered Horne's √P law while landing heavy jets on flooded runways!",
      },
      mount: (ctx) => mountHydroplaningFsi(wrapCtx(ctx)),
    },
    {
      id: "pontryagin-min-time-race",
      tier: "phd",
      icon: "🏁",
      title: "Pontryagin Min-Time Line",
      prompt: "Drag hairpin apex curvature κ to solve backward-forward bang-bang throttle/brake switching!",
      speech: {
        en: "Tighten the hairpin curvature and watch Pontryagin's maximum principle compute the fastest braking and acceleration profile.",
        fr: "Resserre la courbure du virage et observe le principe du maximum de Pontryagin calculer le profil temps minimal.",
        zh: "加大发卡弯道曲率，观察庞特里亚金极小值原理如何求解前后向切换的最短时间车速曲线。",
        yue: "拉緊髮夾彎曲率，睇吓龐特里亞金原理點樣計出最快圈速嘅煞車同加速切換線。",
      },
      biggerIdea: {
        summary: "By Pontryagin's Maximum Principle, minimum-time cornering rides the tire friction boundary: braking at maximum deceleration down to the curvature limit √(μg/κ), then slamming full throttle out.",
        formula: "v_max(s) = √(μ g / |κ(s)|),   H = 1 + λ^T f(x, u)",
        note: "Backward-forward integration guarantees the fastest exit without sliding off the apex!",
      },
      mount: (ctx) => mountPontryaginMinTime(wrapCtx(ctx)),
    },
    {
      id: "wireless-maglev-pareto",
      tier: "phd",
      icon: "🧲",
      title: "Pareto, Inductive & Maglev",
      prompt: "Switch Multi-Motor Pareto, Dynamic Inductive Road Coils, and Active Maglev Gap control!",
      speech: {
        en: "Explore multi-motor Pareto torque efficiency, wireless inductive highway coils, and closed-loop magnetic levitation suspension.",
        fr: "Explore l'optimisation Pareto multi-moteurs, la recharge inductive routière et la suspension magnétique active.",
        zh: "切换探索多电机帕累托效率最优分配、公路动态无线感应充电线圈和主动电磁悬浮气隙控制。",
        yue: "切換探索多摩打帕累托最優分配、動態無線充電公路同主動磁浮懸架控制。",
      },
      biggerIdea: {
        summary: "Electrified highways unify three frontier controls: Pareto motor loss minimization, resonant 85 kHz inductive power transfer across an air gap, and feedback-stabilized electromagnetic levitation.",
        formula: "k = M / √(L_1 L_2),   F_mag = B² A / (2 μ_0)",
        note: "By Earnshaw's Theorem, static magnets cannot levitate stably alone—requiring kHz feedback current control.",
      },
      mount: (ctx) => mountWirelessMaglevPareto(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("cars", "u7-phd-autonomy-electrochem", chapters);
})();
