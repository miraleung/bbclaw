/* Unit 8 (Extra Material: 3-6 to PhD): Motorsport, Case Studies & Challenge Labs (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCarsKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, setReadout, ctrlRow, pathFromPoints, drawArrow, callout } = K;

  // 8.1 (3-6 Extra): Dakar Rally Sand-Tire Deflation Footprint
  function mountDakarSand(ctx) {
    const svg = ctx.svg("Dakar rally tire pressure deflation spreading sand footprint");
    ctx.stage.append(svg);

    let psi = 36; // 12..40 PSI
    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const pHandle = ctx.handle(ctrlLayer, 140 + ((psi - 12) / 28) * 360, 338, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "PSI",
      pulse: true,
      attrs: { "aria-label": "Deflate or inflate desert tire pressure" },
      onDrag: {
        onMove(x) {
          psi = clamp(Math.round(12 + ((x - 140) / 360) * 28), 12, 40);
          render();
        },
      },
    });
    pHandle.querySelector("text")?.setAttribute("font-size", "10");

    function render() {
      scene.replaceChildren();
      const loadN = 5200;
      const areaCm2 = Math.round((loadN / (psi * 6895)) * 10000);
      const sinkMm = Math.round(clamp((psi - 10) * 3.8, 8, 120));
      const floating = psi <= 18;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "#fef3c7", stroke: "#d97706", "stroke-width": 2 });
      ctx.shape(scene, "rect", { x: 34, y: 230, width: 572, height: 84, rx: 14, fill: "#f59e0b" });

      // Side-view Tire sinking into sand
      const tireY = 178 + sinkMm * 0.45;
      const rx = 56 + (40 - psi) * 0.65;
      const ry = 56 - (40 - psi) * 0.42;
      ctx.shape(scene, "ellipse", { cx: 180, cy: tireY, rx, ry, fill: "#1e293b", stroke: "#0f172a", "stroke-width": 4 });
      ctx.shape(scene, "circle", { cx: 180, cy: tireY, r: 22, fill: "#cbd5e1" });

      // Right: Sand Contact Footprint
      ctx.shape(scene, "rect", { x: 334, y: 54, width: 256, height: 156, rx: 14, fill: "#ffffff", stroke: "#d97706", "stroke-width": 2 });
      ctx.shape(scene, "text", { x: 462, y: 78, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0f172a" }, "Sand Contact Patch");
      const patchW = clamp(areaCm2 * 0.28, 44, 150);
      const patchH = clamp(areaCm2 * 0.16, 30, 82);
      ctx.shape(scene, "rect", { x: 462 - patchW / 2, y: 140 - patchH / 2, width: patchW, height: patchH, rx: 10, fill: floating ? "#047857" : "#be123c" });
      ctx.shape(scene, "text", { x: 462, y: 145, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "#ffffff" }, `${areaCm2} cm²`);

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "#fde68a", stroke: "#b45309" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#0f172a" }, `Pressure: ${psi} PSI · Sand Sink: ${sinkMm} mm`);

      moveHandle(pHandle, 140 + ((psi - 12) / 28) * 360, 338);
      ctx.status(floating ? "Wide snowshoe footprint floats over soft Dakar dunes!" : "Too firm! Narrow tire digs deep ruts in soft sand — air down below 18 PSI!", floating ? "good" : "warn");
      setReadout(ctx, [
        ["Tire Pressure", `${psi} PSI`],
        ["Contact Area", `${areaCm2} cm²`],
        ["Sand Traction", floating ? "Floating (Go!)" : `Bogged (${sinkMm}mm sink)`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🏜️ Air Down (14 PSI)", () => { psi = 14; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("🛣️ Highway (36 PSI)", () => { psi = 36; ctx.sfx.boing(); render(); }),
    ]);

    render();
  }

  // 8.2 (7-12 Extra): Baja Trophy Truck Long-Travel Bump Stop
  function mountBajaBumpStop(ctx) {
    const svg = ctx.svg("Baja trophy truck 600mm long-travel suspension and hydraulic bump stop");
    ctx.stage.append(svg);

    let bumpPsi = 180; // 40..300 PSI
    let dropM = 2.4; // 0.8..3.8 m jump height

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const bHandle = ctx.handle(ctrlLayer, 140 + ((bumpPsi - 40) / 260) * 360, 338, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Tune hydraulic bump stop nitrogen PSI" },
      onDrag: {
        onMove(x) {
          bumpPsi = clamp(Math.round(40 + ((x - 140) / 360) * 260), 40, 300);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const mass = 2200;
      const eLand = mass * 9.81 * dropM; // J
      const maxTravel = 0.62; // m
      const eSpring = 0.5 * 46000 * maxTravel * maxTravel;
      const eBump = (bumpPsi / 200) * 38000;
      const totalCap = eSpring + eBump;
      const bottomed = eLand > totalCap;
      const usedM = clamp((eLand / totalCap) * maxTravel, 0.12, maxTravel);
      const peakG = bottomed ? 14.5 : (dropM / usedM) + 1;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `Baja Jump ${dropM.toFixed(1)} m · Travel Used: ${(usedM * 1000).toFixed(0)} / 620 mm`);

      // Truck corner + Coilover + Hydraulic Bump Stop
      ctx.shape(scene, "rect", { x: 74, y: 260, width: 220, height: 18, rx: 6, fill: "#d97706" });
      const bodyY = 120 + usedM * 130;
      ctx.shape(scene, "rect", { x: 94, y: bodyY, width: 180, height: 54, rx: 12, fill: "#0369a1", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(scene, "circle", { cx: 184, cy: 230, r: 34, fill: "#0f172a", stroke: "#cbd5e1", "stroke-width": 4 });
      ctx.shape(scene, "line", { x1: 152, y1: bodyY + 54, x2: 152, y2: 228, stroke: "#b45309", "stroke-width": 7 });
      ctx.shape(scene, "rect", { x: 204, y: bodyY + 54, width: 18, height: 36, rx: 4, fill: bottomed ? "#be123c" : "#047857" });

      // Energy Absorption Bar on right
      ctx.shape(scene, "rect", { x: 344, y: 78, width: 242, height: 214, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      const needH = clamp((eLand / 95000) * 140, 14, 145);
      const capH = clamp((totalCap / 95000) * 140, 14, 145);
      ctx.shape(scene, "rect", { x: 392, y: 240 - needH, width: 48, height: needH, rx: 6, fill: "#0369a1" });
      ctx.shape(scene, "rect", { x: 482, y: 240 - capH, width: 48, height: capH, rx: 6, fill: bottomed ? "#be123c" : "#047857" });
      ctx.shape(scene, "text", { x: 416, y: 262, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "Impact J");
      ctx.shape(scene, "text", { x: 506, y: 262, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "Capacity");

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Hydraulic Bump Stop: ${bumpPsi} PSI · Peak Landing ${peakG.toFixed(1)} G`);

      moveHandle(bHandle, 140 + ((bumpPsi - 40) / 260) * 360, 338);
      ctx.status(bottomed ? "FRAME SLAM! Raise bump-stop PSI to cushion final 150 mm travel!" : `Smooth plush landing at ${peakG.toFixed(1)} G without bottoming out!`, bottomed ? "warn" : "good");
      setReadout(ctx, [
        ["Jump Drop", `${dropM.toFixed(1)} m (${(eLand / 1000).toFixed(1)} kJ)`],
        ["Bump Stop", `${bumpPsi} PSI`],
        ["Landing Peak", `${peakG.toFixed(1)} G ${bottomed ? "(Bottomed!)" : "(Cushioned)"}`],
      ]);
    }

    const jChips = ctx.chipGroup(
      [
        { value: 1.4, label: "1.4m Whoop" },
        { value: 2.4, label: "2.4m Dune" },
        { value: 3.4, label: "3.4m Cliff" },
      ],
      2.4,
      (v) => { dropM = Number(v); render(); },
    );
    ctx.controls.append(jChips);

    render();
  }

  // 8.3 (HS Extra): Le Mans Pit-Stop 1000V Fast-Charge vs Fuel Flow
  function mountLeMansPit(ctx) {
    const svg = ctx.svg("Le Mans 24h endurance pit stop 1000V megawatt charging vs fuel flow");
    ctx.stage.append(svg);

    let busV = 1000; // 400..1200 V
    let maxCurrentA = 650; // 300..1000 A

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const vHandle = ctx.handle(ctrlLayer, 140 + ((busV - 400) / 800) * 360, 338, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "V",
      pulse: true,
      attrs: { "aria-label": "Drag pit charger DC voltage" },
      onDrag: {
        onMove(x) {
          busV = clamp(Math.round(400 + ((x - 140) / 360) * 800), 400, 1200);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const chgKw = (busV * maxCurrentA * 0.94) / 1000;
      const evKwh = 48; // wheel energy needed per stint
      const evPitSec = (evKwh / (chgKw / 3600));
      const fuelSec = 32; // 1.4 L/s fuel rig for 45 L stint

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, `Le Mans Stint Refuel: ${chgKw.toFixed(0)} kW EV vs Fuel Rig`);

      // EV vs Fuel Pit Time Bars
      ctx.shape(scene, "text", { x: 56, y: 102, "font-size": 13.5, "font-weight": 800 }, `Hyper-EV (${busV}V × ${maxCurrentA}A = ${chgKw.toFixed(0)} kW)`);
      ctx.shape(scene, "text", { x: 564, y: 102, "text-anchor": "end", "font-size": 12.5, "font-weight": 800 }, `${evPitSec.toFixed(0)} s for 48 kWh`);
      ctx.shape(scene, "rect", { x: 56, y: 114, width: 510, height: 34, rx: 8, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "rect", { x: 58, y: 116, width: clamp((evPitSec / 700) * 506, 18, 506), height: 30, rx: 6, fill: evPitSec < 180 ? "#047857" : "#0369a1" });

      ctx.shape(scene, "text", { x: 56, y: 192, "font-size": 13.5, "font-weight": 800 }, `LMDh Fuel (1.4 L/s ≈ 49 MW chem)`);
      ctx.shape(scene, "text", { x: 564, y: 192, "text-anchor": "end", "font-size": 12.5, "font-weight": 800 }, `${fuelSec} s for 45 L`);
      ctx.shape(scene, "rect", { x: 56, y: 204, width: 510, height: 34, rx: 8, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "rect", { x: 58, y: 206, width: clamp((fuelSec / 700) * 506, 20, 506), height: 30, rx: 6, fill: "#b45309" });

      callout(ctx, scene, 320, 276, `Cable I²R Loss scales as 1/V²: ${busV}V saves ${Math.round((1 - (400 / busV) ** 2) * 100)}% cable heat!`, { fontSize: 12 });

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Charger Voltage: ${busV} V · Current: ${maxCurrentA} A`);

      moveHandle(vHandle, 140 + ((busV - 400) / 800) * 360, 338);
      ctx.status(`1000V+ architecture slashes pit cable weight & delivers ${chgKw.toFixed(0)} kW!`);
      setReadout(ctx, [
        ["Charger Power", `${chgKw.toFixed(0)} kW`],
        ["48 kWh Pit Time", `${evPitSec.toFixed(0)} s`],
        ["Fuel Pit Time", `${fuelSec} s (49 MW chem)`],
      ]);
    }

    const aChips = ctx.chipGroup(
      [
        { value: 350, label: "350A Air-Cooled" },
        { value: 650, label: "650A Liquid" },
        { value: 1000, label: "1000A Megawatt" },
      ],
      650,
      (v) => { maxCurrentA = Number(v); render(); },
    );
    ctx.controls.append(aChips);

    render();
  }

  // 8.4 (HS Challenge Lab): Tune ABS + Brake Bias so Wet Downhill Stop Beats Barrier by 10m
  function mountChallengeWetDownhill(ctx) {
    const svg = ctx.svg("Challenge lab: tune brake bias and ABS slip to beat barrier by 10 meters");
    ctx.stage.append(svg);

    let frontBiasPct = 52; // 40..85%
    let absSlip = 0.28; // 0.05..0.40

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const bHandle = ctx.handle(ctrlLayer, 140 + ((frontBiasPct - 40) / 45) * 360, 338, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "Bias",
      pulse: true,
      attrs: { "aria-label": "Tune front brake bias percentage" },
      onDrag: {
        onMove(x) {
          frontBiasPct = clamp(Math.round(40 + ((x - 140) / 360) * 45), 40, 85);
          render();
        },
      },
    });
    bHandle.querySelector("text")?.setAttribute("font-size", "9.5");

    function render() {
      scene.replaceChildren();
      // Wet downhill (-7% slope, v0 = 26 m/s = 93.6 km/h, barrier at 95 m, goal <= 85 m!)
      const v0 = 26, g = 9.81, sinT = -0.07;
      const muSlip = 0.62 * Math.exp(-Math.pow((absSlip - 0.14) / 0.16, 2)) + 0.12;
      // Optimal front brake bias under wet downhill weight transfer is ~70-76%
      const biasPenalty = Math.abs(frontBiasPct - 73) * 0.008;
      const muEff = clamp(muSlip - biasPenalty, 0.22, 0.74);
      const decel = Math.max(1.2, (muEff + sinT) * g);
      const dStop = (v0 * v0) / (2 * decel);
      const clearance = 95 - dStop;
      const won = clearance >= 10;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `Challenge: Stop ≥10 m Before Barrier (95 m) on Wet -7% Grade!`);

      // Downhill road slope
      ctx.shape(scene, "path", { d: "M 48 120 L 570 218", fill: "none", stroke: "#1e3a5f", "stroke-width": 26, "stroke-linecap": "round" });
      // Barrier at 95 m -> x=530
      ctx.shape(scene, "rect", { x: 528, y: 162, width: 18, height: 56, rx: 4, fill: "#dc2626", stroke: "#ffffff", "stroke-width": 2 });
      // 10m safety line at 85 m -> x=480
      ctx.shape(scene, "line", { x1: 480, y1: 146, x2: 480, y2: 220, stroke: "#047857", "stroke-width": 2.5, "stroke-dasharray": "5 4" });

      const stopX = clamp(56 + (dStop / 95) * 474, 90, 524);
      const stopY = lerp(120, 218, (stopX - 48) / 522) - 22;
      ctx.shape(scene, "rect", { x: stopX - 28, y: stopY, width: 56, height: 22, rx: 6, fill: won ? "#047857" : "#be123c", stroke: "#ffffff", "stroke-width": 2, transform: `rotate(10.6 ${stopX} ${stopY + 11})` });

      callout(ctx, scene, 320, 272, won ? `CHALLENGE CLEARED! Stopped at ${dStop.toFixed(1)} m (${clearance.toFixed(1)} m spare)` : `Stopped at ${dStop.toFixed(1)} m — need ≤ 85.0 m!`, {
        fontSize: 12.5,
        stroke: won ? "#047857" : "#be123c",
      });

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Front Brake Bias: ${frontBiasPct}% · ABS Target Slip λ = ${absSlip.toFixed(2)}`);

      moveHandle(bHandle, 140 + ((frontBiasPct - 40) / 45) * 360, 338);
      if (won) ctx.sfx.win();
      ctx.status(won ? `Victory! Front bias ${frontBiasPct}% + ABS λ=${absSlip.toFixed(2)} stops ${clearance.toFixed(1)} m short!` : `Tune Front Bias near 73% & ABS λ near 0.14 to beat the barrier by 10 m!`, won ? "good" : "warn");
      setReadout(ctx, [
        ["Stop Distance", `${dStop.toFixed(1)} m (Goal ≤85m)`],
        ["Barrier Margin", `${clearance.toFixed(1)} m`],
        ["Bias / ABS λ", `${frontBiasPct}% / ${absSlip.toFixed(2)}`],
      ]);
    }

    const sChips = ctx.chipGroup(
      [
        { value: 0.06, label: "λ=0.06 Gentle" },
        { value: 0.14, label: "λ=0.14 Peak" },
        { value: 0.34, label: "λ=0.34 Skid" },
      ],
      0.28,
      (v) => { absSlip = Number(v); render(); },
    );
    ctx.controls.append(sChips);

    render();
  }

  // 8.5 (UG Extra): F1 DRS & Ground-Effect Porpoising Oscillator
  function mountF1DrsPorpoising(ctx) {
    const svg = ctx.svg("Formula 1 DRS rear wing flap and ground-effect porpoising oscillator");
    ctx.stage.append(svg);

    let drsOpen = false;
    let rideK = 140; // 80..260 N/mm floor spring stiffness
    let t = 0;
    let last = performance.now();

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const kHandle = ctx.handle(ctrlLayer, 140 + ((rideK - 80) / 180) * 360, 338, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "k",
      pulse: true,
      attrs: { "aria-label": "Drag suspension heave stiffness k" },
      onDrag: {
        onMove(x) {
          rideK = clamp(Math.round(80 + ((x - 140) / 360) * 180), 80, 260);
          render();
        },
      },
    });

    let rafId = null;
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      t += dt * 7;
      render();
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      scene.replaceChildren();
      const porpoiseAmp = rideK < 175 ? (175 - rideK) * 0.24 : 2.5;
      const heavePx = Math.sin(t) * porpoiseAmp;
      const topSpeed = drsOpen ? 342 : 316;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
      ctx.shape(scene, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "#f8fafc" }, `F1 DRS ${drsOpen ? "OPEN (+26 km/h)" : "CLOSED"} · Top Speed ${topSpeed} km/h`);

      // Track & F1 Chassis bouncing
      ctx.shape(scene, "rect", { x: 36, y: 266, width: 568, height: 14, rx: 4, fill: "#475569" });
      const cy = 224 + heavePx;
      ctx.shape(scene, "path", { d: `M 120 ${cy + 20} H 480 L 450 ${cy - 12} H 240 L 120 ${cy + 8} Z`, fill: "#dc2626", stroke: "#ffffff", "stroke-width": 2 });
      // DRS Rear Wing Flap
      ctx.shape(scene, "rect", { x: 118, y: cy - 34, width: 42, height: 10, rx: 3, fill: drsOpen ? "#4ade80" : "#facc15", transform: `rotate(${drsOpen ? 2 : -24} 140 ${cy - 28})` });
      ctx.shape(scene, "circle", { cx: 192, cy: 244, r: 24, fill: "#020617", stroke: "#cbd5e1", "stroke-width": 3 });
      ctx.shape(scene, "circle", { cx: 416, cy: 244, r: 24, fill: "#020617", stroke: "#cbd5e1", "stroke-width": 3 });

      callout(ctx, scene, 320, 92, porpoiseAmp > 8 ? `PORPOISING! Floor stalls & bounces ±${porpoiseAmp.toFixed(0)} mm` : "Stiff Floor Stable — Zero Porpoising!", {
        fontSize: 12.5,
        stroke: porpoiseAmp > 8 ? "#be123c" : "#047857",
      });

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "#334155" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#f8fafc" }, `Floor Stiffness k = ${rideK} N/mm`);

      moveHandle(kHandle, 140 + ((rideK - 80) / 180) * 360, 338);
      ctx.status(porpoiseAmp > 8 ? "Ground-effect limit-cycle oscillation! Stiffen suspension > 175 N/mm." : `DRS ${drsOpen ? "Open" : "Closed"} · Stable ${topSpeed} km/h!`, porpoiseAmp > 8 ? "warn" : "good");
      setReadout(ctx, [
        ["DRS Wing", drsOpen ? "OPEN (342 km/h)" : "CLOSED (316 km/h)"],
        ["Heave Stiffness", `${rideK} N/mm`],
        ["Porpoise Bounce", `±${porpoiseAmp.toFixed(1)} mm`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🪽 Toggle DRS Flap", () => { drsOpen = !drsOpen; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("🔩 Stiff Track (220)", () => { rideK = 220; ctx.sfx.chime(); render(); }),
    ]);

    render();
  }

  // 8.6 (UG Extra): Land-Speed Supersonic Wheel-Centrifugal Stress
  function mountLandspeedWheel(ctx) {
    const svg = ctx.svg("Supersonic land-speed wheel hoop stress at Mach 1");
    ctx.stage.append(svg);

    let speedKmh = 950; // 300..1600 km/h
    let material = "al7075"; // rubber (45 MPa), al7075 (500 MPa), ti64 (950 MPa)

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const spHandle = ctx.handle(ctrlLayer, 140 + ((speedKmh - 300) / 1300) * 360, 338, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "M",
      pulse: true,
      attrs: { "aria-label": "Drag land-speed car velocity" },
      onDrag: {
        onMove(x) {
          speedKmh = clamp(Math.round(300 + ((x - 140) / 360) * 1300), 300, 1600);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const mats = {
        rubber: { name: "Rubber Tire", rho: 1150, yieldMpa: 28 },
        al7075: { name: "Forged Al-7075", rho: 2810, yieldMpa: 505 },
        ti64: { name: "Forged Ti-6Al-4V", rho: 4430, yieldMpa: 950 },
      };
      const m = mats[material];
      const vMs = speedKmh / 3.6;
      const mach = vMs / 343;
      const hoopMpa = (m.rho * vMs * vMs) / 1e6; // rho * (omega*r)^2
      const sf = m.yieldMpa / Math.max(0.1, hoopMpa);
      const burst = sf < 1.0;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `${m.name} @ ${speedKmh} km/h (Mach ${mach.toFixed(2)})`);

      // Wheel cross-section with hoop stress glow
      ctx.shape(scene, "circle", { cx: 184, cy: 190, r: 94, fill: "#1e293b", stroke: burst ? "#be123c" : "#047857", "stroke-width": 10 });
      ctx.shape(scene, "circle", { cx: 184, cy: 190, r: 34, fill: "#94a3b8" });
      ctx.shape(scene, "text", { x: 184, y: 194, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "#0f172a" }, `${Math.round(vMs * 60 / (2 * Math.PI * 0.45))} RPM`);

      // Stress vs Yield Gauge
      ctx.shape(scene, "rect", { x: 344, y: 84, width: 242, height: 194, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      const stH = clamp((hoopMpa / 1000) * 130, 8, 135);
      const yH = clamp((m.yieldMpa / 1000) * 130, 8, 135);
      ctx.shape(scene, "rect", { x: 392, y: 240 - stH, width: 48, height: stH, rx: 6, fill: burst ? "#be123c" : "#0369a1" });
      ctx.shape(scene, "rect", { x: 482, y: 240 - yH, width: 48, height: yH, rx: 6, fill: "#047857" });
      ctx.shape(scene, "text", { x: 416, y: 262, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, `${Math.round(hoopMpa)} MPa`);
      ctx.shape(scene, "text", { x: 506, y: 262, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, `Yield ${m.yieldMpa}`);

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Centrifugal Hoop Stress σ_θ = ρω²r² = ${Math.round(hoopMpa)} MPa (SF = ${sf.toFixed(2)})`);

      moveHandle(spHandle, 140 + ((speedKmh - 300) / 1300) * 360, 338);
      ctx.status(burst ? "CENTRIFUGAL BURST! Hoop stress exceeds material yield!" : `Safe! Safety Factor ${sf.toFixed(2)} at Mach ${mach.toFixed(2)}`, burst ? "danger" : "good");
      setReadout(ctx, [
        ["Speed", `${speedKmh} km/h (Mach ${mach.toFixed(2)})`],
        ["Hoop Stress σ_θ", `${Math.round(hoopMpa)} MPa`],
        ["Safety Factor", `${sf.toFixed(2)}× (${m.name})`],
      ]);
    }

    const mChips = ctx.chipGroup(
      [
        { value: "rubber", label: "Rubber" },
        { value: "al7075", label: "Forged Al-7075" },
        { value: "ti64", label: "Ti-6Al-4V" },
      ],
      "al7075",
      (v) => { material = v; render(); },
    );
    ctx.controls.append(mChips);

    render();
  }

  // 8.7 (MS Extra): EV 800V SiC Range vs Winter Cabin Heat Pump
  function mountEv800vWinter(ctx) {
    const svg = ctx.svg("800V Silicon Carbide EV range vs resistive PTC heater and winter heat pump");
    ctx.stage.append(svg);

    let ambC = -15; // -25..+25 C
    let heater = "heatpump"; // ptc, heatpump
    let bus = "800V"; // 400V, 800V

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const tHandle = ctx.handle(ctrlLayer, 140 + ((ambC + 25) / 50) * 360, 338, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "°C",
      pulse: true,
      attrs: { "aria-label": "Drag winter ambient temperature" },
      onDrag: {
        onMove(x) {
          ambC = clamp(Math.round(-25 + ((x - 140) / 360) * 50), -25, 25);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const cop = heater === "ptc" ? 1.0 : clamp(3.2 - Math.max(0, 10 - ambC) * 0.04, 1.8, 3.4);
      const qCabKw = Math.max(0, (21 - ambC) * 0.14);
      const pCabKw = qCabKw / cop;
      const driveEff = bus === "800V" ? 0.96 : 0.91;
      const speedKmh = 100;
      const pDriveKw = 18.5 / driveEff;
      const totalKw = pDriveKw + pCabKw;
      const rangeKm = (75 / totalKw) * speedKmh;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, `75 kWh EV @ ${ambC}°C · ${bus} SiC + ${heater === "ptc" ? "PTC (COP=1)" : `Heat Pump (COP=${cop.toFixed(1)})`}`);

      // Range Comparison Bar
      ctx.shape(scene, "rect", { x: 56, y: 96, width: 528, height: 48, rx: 10, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "rect", { x: 58, y: 98, width: clamp((rangeKm / 420) * 524, 24, 524), height: 44, rx: 8, fill: heater === "heatpump" ? "#047857" : "#be123c" });
      callout(ctx, scene, 320, 120, `Estimated Range: ${Math.round(rangeKm)} km`, { fontSize: 13.5 });

      // Power split cards
      ctx.shape(scene, "rect", { x: 74, y: 178, width: 224, height: 108, rx: 14, fill: "var(--car-sky)", stroke: "#0369a1", "stroke-width": 2 });
      ctx.shape(scene, "text", { x: 186, y: 214, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--car-sky-ink)" }, `${bus} Traction Draw`);
      ctx.shape(scene, "text", { x: 186, y: 248, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--car-sky-ink)" }, `${pDriveKw.toFixed(1)} kW`);

      ctx.shape(scene, "rect", { x: 342, y: 178, width: 224, height: 108, rx: 14, fill: "var(--car-amber)", stroke: "#b45309", "stroke-width": 2 });
      ctx.shape(scene, "text", { x: 454, y: 214, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--car-amber-ink)" }, `Cabin Heating (${heater.toUpperCase()})`);
      ctx.shape(scene, "text", { x: 454, y: 248, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--car-amber-ink)" }, `${pCabKw.toFixed(2)} kW`);

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Outside Air Temp: ${ambC} °C`);

      moveHandle(tHandle, 140 + ((ambC + 25) / 50) * 360, 338);
      ctx.status(`Heat pump (COP ${cop.toFixed(1)}) + 800V SiC saves ${Math.round((qCabKw - pCabKw) * 10) / 10} kW in winter!`);
      setReadout(ctx, [
        ["Winter Range", `${Math.round(rangeKm)} km`],
        ["Cabin Heat Draw", `${pCabKw.toFixed(2)} kW (COP ${cop.toFixed(1)})`],
        ["800V vs 400V", `${bus} (${Math.round(driveEff * 100)}% eff.)`],
      ]);
    }

    const hChips = ctx.chipGroup(
      [
        { value: "ptc", label: "PTC Heater" },
        { value: "heatpump", label: "Heat Pump" },
      ],
      "heatpump",
      (v) => { heater = v; render(); },
    );
    const bChips = ctx.chipGroup(
      [
        { value: "400V", label: "400V IGBT" },
        { value: "800V", label: "800V SiC" },
      ],
      "800V",
      (v) => { bus = v; render(); },
    );
    ctrlRow(ctx, [hChips, bChips]);

    render();
  }

  // 8.8 (PhD Extra): Nürburgring Brake-Rotor Glowing Thermal Fade
  function mountNurburgringFade(ctx) {
    const svg = ctx.svg("Nurburgring brake rotor temperature rise and carbon-ceramic vs iron thermal fade");
    ctx.stage.append(svg);

    let rotorType = "iron"; // iron, ccm
    let rotorTempC = 220;
    let coolingDuct = 0.6; // 0.2..1.0
    let braking = false;

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const dHandle = ctx.handle(ctrlLayer, 140 + ((coolingDuct - 0.2) / 0.8) * 360, 338, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "💨",
      pulse: true,
      attrs: { "aria-label": "Adjust brake cooling duct airflow" },
      onDrag: {
        onMove(x) {
          coolingDuct = clamp(0.2 + ((x - 140) / 360) * 0.8, 0.2, 1.0);
          render();
        },
      },
    });

    const timer = setInterval(() => {
      const cap = rotorType === "ccm" ? 1.45 : 1.0;
      const pHeat = braking ? 52 / cap : 0;
      const pCool = (rotorTempC - 25) * (0.042 * coolingDuct) + Math.pow(rotorTempC / 600, 4) * 6;
      rotorTempC = clamp(rotorTempC + (pHeat - pCool) * 0.28, 35, 1150);
      render();
    }, 100);
    ctx.onCleanup(() => clearInterval(timer));

    function render() {
      scene.replaceChildren();
      const fadeStart = rotorType === "ccm" ? 950 : 620;
      const muDrop = rotorTempC > fadeStart ? clamp(1 - (rotorTempC - fadeStart) / 380, 0.35, 1) : 1.0;
      const glow = clamp((rotorTempC - 420) / 550, 0, 1);

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
      ctx.shape(scene, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "#f8fafc" }, `${rotorType === "ccm" ? "Carbon-Ceramic (Fade >950°C)" : "Cast Iron Rotor (Fade >620°C)"}`);

      // Glowing Rotor
      const rCol = `rgb(${Math.round(lerp(120, 255, glow))},${Math.round(lerp(130, 110, glow))},${Math.round(lerp(145, 25, glow))})`;
      ctx.shape(scene, "circle", { cx: 196, cy: 188, r: 92, fill: rCol, stroke: "#e2e8f0", "stroke-width": 4 });
      ctx.shape(scene, "circle", { cx: 196, cy: 188, r: 38, fill: "#1e293b", stroke: "#94a3b8", "stroke-width": 2 });
      ctx.shape(scene, "rect", { x: 244, y: 122, width: 52, height: 132, rx: 10, fill: "#dc2626", stroke: "#ffffff", "stroke-width": 2 });

      // Temp & Friction Gauge
      ctx.shape(scene, "rect", { x: 344, y: 84, width: 242, height: 196, rx: 14, fill: "#1e293b", stroke: "#475569" });
      ctx.shape(scene, "text", { x: 465, y: 124, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: glow > 0.5 ? "#fb923c" : "#4ade80" }, `${Math.round(rotorTempC)} °C`);
      ctx.shape(scene, "text", { x: 465, y: 162, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: muDrop < 0.9 ? "#fb7185" : "#4ade80" }, `Friction Grip: ${Math.round(muDrop * 100)}%`);
      callout(ctx, scene, 465, 224, muDrop < 0.9 ? "BRAKE FADE! Release Pedal to Cool" : "Peak Bite Ready", { fontSize: 12 });

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "#334155" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#f8fafc" }, `Cooling Duct Flow: ${Math.round(coolingDuct * 100)}%`);

      moveHandle(dHandle, 140 + ((coolingDuct - 0.2) / 0.8) * 360, 338);
      ctx.status(muDrop < 0.9 ? "Thermal fade! Resin/pad outgassing slashes brake friction!" : `Rotor ${Math.round(rotorTempC)}°C · ${Math.round(muDrop * 100)}% stopping bite`, muDrop < 0.9 ? "warn" : "good");
      setReadout(ctx, [
        ["Rotor Temp", `${Math.round(rotorTempC)} °C`],
        ["Stopping Bite", `${Math.round(muDrop * 100)}%`],
        ["Material", rotorType === "ccm" ? "Carbon-Ceramic" : "Cast Iron"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🛑 Hammer Brakes", () => { braking = !braking; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("🔄 Iron / Ceramic", () => { rotorType = rotorType === "iron" ? "ccm" : "iron"; ctx.sfx.pop(); render(); }),
      ctx.btn("❄️ Cool Lap", () => { braking = false; rotorTempC = 180; ctx.sfx.chime(); render(); }),
    ]);

    render();
  }

  // 8.9 (PhD Extra): Solar Car Nuna Drag-Area CdA = 0.07
  function mountSolarNuna(ctx) {
    const svg = ctx.svg("World solar challenge car optimizing CdA to 0.07 m squared");
    ctx.stage.append(svg);

    let cdA = 0.12; // 0.065 .. 0.30 m^2
    let solarW = 1150; // 600..1400 W

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const cHandle = ctx.handle(ctrlLayer, 140 + ((cdA - 0.065) / 0.235) * 360, 338, {
      color: "#047857",
      r: 13,
      hitR: 26,
      label: "CdA",
      pulse: true,
      attrs: { "aria-label": "Sculpt solar car aerodynamic drag area CdA" },
      onDrag: {
        onMove(x) {
          cdA = clamp(0.065 + ((x - 140) / 360) * 0.235, 0.065, 0.3);
          render();
        },
      },
    });
    cHandle.querySelector("text")?.setAttribute("font-size", "9");

    function solveMaxSolarCruise() {
      // Solve 0.5 * rho * cdA * v^3 + c_rr * m * g * v = solarW * 0.88
      const pAvail = solarW * 0.88;
      const m = 220, crr = 0.0045;
      let v = 10;
      for (let it = 0; it < 20; it++) {
        const f = 0.5 * 1.225 * cdA * v * v * v + crr * m * 9.81 * v - pAvail;
        const df = 1.5 * 1.225 * cdA * v * v + crr * m * 9.81;
        v = clamp(v - f / df, 5, 50);
      }
      return v * 3.6;
    }

    function render() {
      scene.replaceChildren();
      const cruiseKmh = solveMaxSolarCruise();
      const ultraAero = cdA <= 0.075;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `Solar Cruiser (${solarW} W Sun) · Max Zero-Drain Speed: ${cruiseKmh.toFixed(1)} km/h`);

      // Sleek Solar Catamaran Silhouette morphing with CdA
      const thick = (cdA - 0.06) * 180;
      ctx.shape(scene, "path", {
        d: `M 86 226 Q 210 ${186 - thick} 320 ${178 - thick} Q 460 ${186 - thick} 554 226 Z`,
        fill: "#0369a1",
        stroke: "#facc15",
        "stroke-width": 3,
      });
      ctx.shape(scene, "ellipse", { cx: 280, cy: 186 - thick * 0.65, rx: 46, ry: 12 + thick * 0.3, fill: "#bae6fd", stroke: "#0f172a", "stroke-width": 2 });
      ctx.shape(scene, "circle", { cx: 186, cy: 230, r: 16, fill: "#0f172a" });
      ctx.shape(scene, "circle", { cx: 454, cy: 230, r: 16, fill: "#0f172a" });

      callout(ctx, scene, 320, 276, ultraAero ? `CdA = ${cdA.toFixed(3)} m² — Nuna World Record Aero! (${cruiseKmh.toFixed(0)} km/h)` : `CdA = ${cdA.toFixed(3)} m² — Sculpt sleeker toward 0.070 m²!`, {
        fontSize: 12,
        stroke: ultraAero ? "#047857" : "#0369a1",
      });

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Drag Area Cd·A = ${cdA.toFixed(3)} m² (Typical SUV ≈ 0.85 m²)`);

      moveHandle(cHandle, 140 + ((cdA - 0.065) / 0.235) * 360, 338);
      ctx.status(ultraAero ? `Nuna target CdA=${cdA.toFixed(3)} m² cruises ${cruiseKmh.toFixed(1)} km/h on pure sunshine!` : `Lower CdA toward 0.070 m² to cruise > 100 km/h on ${solarW} W!`, ultraAero ? "good" : "");
      setReadout(ctx, [
        ["Drag Area CdA", `${cdA.toFixed(3)} m²`],
        ["Solar Input", `${solarW} W`],
        ["Solar Cruise", `${cruiseKmh.toFixed(1)} km/h`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("☀️ Nuna Target (0.07)", () => { cdA = 0.07; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("🚗 Compact EV (0.55)", () => { cdA = 0.29; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "dakar-sand-deflation",
      tier: "3-6",
      isExtra: true,
      icon: "🏜️",
      title: "Case Study: Dakar Sand Tires",
      prompt: "Deflate tire PSI from 36 down to 14 PSI so the wider footprint floats across soft desert sand!",
      speech: {
        en: "Let air out of the desert rally tires down to fourteen PSI so the wide footprint floats over soft sand.",
        fr: "Dégonfle les pneus du rallye Dakar jusqu'à quatorze PSI pour flotter sur le sable mou.",
        zh: "把达喀尔拉力赛车的轮胎放气到14 PSI，让更宽大的接地面积像雪鞋一样浮在沙面上。",
        yue: "將達喀爾拉力賽車胎放氣到十四PSI，令闊大胎印好似雪鞋咁浮喺沙面行駛。",
      },
      biggerIdea: {
        summary: "Lowering tire air pressure lets the sidewall flatten out like a snowshoe, spreading car weight over a much larger patch so the wheel stays on top of soft dunes.",
        formula: "Contact Area ≈ Load / P_tire  ⇒  Lower PSI → Wider Footprint",
        note: "Remember to air back up before returning to paved highways so sidewalls don't overheat!",
      },
      mount: (ctx) => mountDakarSand(wrapCtx(ctx)),
    },
    {
      id: "baja-bump-stop",
      tier: "7-12",
      isExtra: true,
      icon: "🏜️",
      title: "Case Study: Baja Trophy Truck",
      prompt: "Tune hydraulic bump-stop pressure so landing a huge desert jump never bottoms out!",
      speech: {
        en: "Tune hydraulic bump-stop nitrogen pressure so the trophy truck absorbs huge desert jumps without slamming its frame.",
        fr: "Ajuste la pression des butées hydrauliques pour absorber les sauts du désert sans talonner.",
        zh: "调节巴哈越野卡车液压限位器氮气压力，使车身飞跃大沙丘落地时不打底。",
        yue: "調較巴哈越野貨車液壓防撞筒氣壓，令飛躍沙丘落地時唔會撞底。",
      },
      biggerIdea: {
        summary: "Baja trucks pack over 600 mm of wheel travel plus nitrogen hydraulic bump stops that ramp up damping sharply in the final 150 mm to catch massive jump landings.",
        formula: "E_landing = m g h = ∫ F_spring(z) dz + E_bumpstop",
        note: "Bypass shock tubes change damping smoothly based on piston position.",
      },
      mount: (ctx) => mountBajaBumpStop(wrapCtx(ctx)),
    },
    {
      id: "lemans-pit-energy",
      tier: "hs",
      isExtra: true,
      icon: "⏱️",
      title: "Case Study: Le Mans Pit Energy",
      prompt: "Compare 1000V hyper-charging vs high-flow fuel stops over a 24-hour endurance stint!",
      speech: {
        en: "Compare thousand-volt megawatt pit charging against high-flow gasoline refueling in endurance racing.",
        fr: "Compare la recharge mégawatt à mille volts et le ravitaillement carburant aux 24 Heures du Mans.",
        zh: "对比勒芒24小时耐力赛中1000伏兆瓦级超级快充与高速燃油加注的能量补给速度。",
        yue: "比較勒芒耐力賽中一千伏兆瓦級快充同高速入油嘅補能時間。",
      },
      biggerIdea: {
        summary: "Raising EV pack voltage from 400 V to 1000+ V cuts cable current I = P/V by 2.5× and slashes resistive cable heating I²R by 6.25×!",
        formula: "P = V · I,   P_loss = I² R = (P / V)² R",
        note: "Liquid-cooled pit cables carry 650–1000 A safely while automated interlocks verify ground.",
      },
      mount: (ctx) => mountLeMansPit(wrapCtx(ctx)),
    },
    {
      id: "challenge-wet-downhill-abs",
      tier: "hs",
      isExtra: true,
      icon: "🏆",
      title: "Challenge: Wet Downhill ABS",
      prompt: "Tune front/rear brake bias and ABS target slip so the car stops 10m before the barrier!",
      speech: {
        en: "Challenge Lab: tune front brake bias and ABS slip ratio on a wet downhill slope to stop ten meters clear of the barrier.",
        fr: "Défi : règle la répartition de freinage et le glissement ABS en descente mouillée pour t'arrêter dix mètres avant la barrière.",
        zh: "挑战实验：在湿滑下坡路段调节前后制动力分配与ABS目标滑移率，使车辆在撞墙前10米稳稳停住。",
        yue: "挑戰實驗：喺濕滑落斜調節前後迫力比例同ABS目標滑移率，趕喺撞欄前十米停低。",
      },
      biggerIdea: {
        summary: "Downhill gravity (−mg sin θ) fights your brakes while forward weight transfer loads the front axle (~73%). Pairing front-heavy bias with peak ABS slip λ ≈ 0.14 minimizes wet stopping distance.",
        formula: "d_stop = v₀² / (2 g (μ_eff cos θ − sin θ))",
        note: "Too much rear brake bias locks the light rear tires early, risking a spin!",
      },
      mount: (ctx) => mountChallengeWetDownhill(wrapCtx(ctx)),
    },
    {
      id: "f1-drs-porpoising",
      tier: "ug",
      isExtra: true,
      icon: "🏎️",
      title: "Case Study: F1 DRS & Porpoising",
      prompt: "Pop open the DRS wing flap on straights and tune Venturi floor stiffness to stop porpoising!",
      speech: {
        en: "Open the DRS rear wing on straights and stiffen suspension heave springs to cure ground-effect porpoising.",
        fr: "Ouvre l'aileron DRS en ligne droite et durcis la suspension pour stopper le marsouinage.",
        zh: "在直道打开F1可变尾翼DRS减阻提速，并调高底板悬架刚度消除海豚跳振荡。",
        yue: "喺直路打開F1 DRS尾翼減阻加速，並調硬懸架消除地面效應海豚跳。",
      },
      biggerIdea: {
        summary: "When ground-effect suction pulls the F1 floor onto the asphalt, airflow chokes and stalls—releasing downforce so the car springs up, re-attaches, and repeats a violent porpoising cycle!",
        formula: "F_z = ½ ρ C_L(h) A v²  ⇒  Stall limit cycle if k < k_crit",
        note: "Opening the Drag Reduction System (DRS) flap drops rear drag instantly on straights.",
      },
      mount: (ctx) => mountF1DrsPorpoising(wrapCtx(ctx)),
    },
    {
      id: "landspeed-centrifugal-stress",
      tier: "ug",
      isExtra: true,
      icon: "🚀",
      title: "Frontier: Supersonic Wheel Stress",
      prompt: "Spin solid forged aluminum wheels toward Mach 1 and watch hoop stress σ_θ = ρω²r² climb!",
      speech: {
        en: "Accelerate toward Mach one and compare rubber, forged aluminum, and titanium wheels under extreme centrifugal stress.",
        fr: "Accélère vers Mach un et compare la contrainte centrifuge dans le caoutchouc, l'aluminium et le titane.",
        zh: "向一马赫地面极速加速，对比橡胶轮胎、锻造铝合金和钛合金车轮承受的离心环向应力。",
        yue: "向一馬赫地面極速加速，比較橡膠、鍛造鋁合金同鈦合金車轆承受嘅離心應力。",
      },
      biggerIdea: {
        summary: "At 1,225 km/h (Mach 1), the outer rim of a 0.9 m wheel experiences >30,000 G of radial acceleration! Only solid aerospace alloys (Al-7075 or Ti-6Al-4V) survive hoop stress σ_θ = ρ v².",
        formula: "σ_θ ≈ ρ ω² r² = ρ v² ≤ σ_yield / SF",
        note: "Notice hoop stress depends on density ρ and speed v²—which is why Bloodhound LSR chose forged aerospace aluminum.",
      },
      mount: (ctx) => mountLandspeedWheel(wrapCtx(ctx)),
    },
    {
      id: "ev-800v-winter-heatpump",
      tier: "ms",
      isExtra: true,
      icon: "❄️",
      title: "Case Study: 800V Winter Range",
      prompt: "Switch Resistive PTC vs Heat Pump at -20°C and 800V SiC inverter to rescue winter EV range!",
      speech: {
        en: "Test an electric car at minus twenty degrees with resistive heating versus a heat pump and 800-volt silicon carbide inverter.",
        fr: "Teste une voiture électrique à moins vingt degrés avec chauffage résistif contre pompe à chaleur et onduleur 800V SiC.",
        zh: "在零下二十度严寒下对比电阻加热器与热泵空调，以及800伏碳化硅逆变器对电动车续航的提升。",
        yue: "喺零下二十度比較電阻暖氣同熱泵空調，加埋八百伏碳化矽逆變器對續航嘅影響。",
      },
      biggerIdea: {
        summary: "Resistive PTC heaters burn 1 kW of battery for 1 kW of cabin warmth (COP=1), whereas a vapor-compression heat pump moves 2–3× more heat per watt while 800V SiC cuts inverter switching loss.",
        formula: "P_cabin = Q̇_loss / COP,   η_SiC(800V) ≈ 96%",
        note: "Preconditioning while still plugged into the wall charger saves even more highway winter range.",
      },
      mount: (ctx) => mountEv800vWinter(wrapCtx(ctx)),
    },
    {
      id: "nurburgring-brake-fade",
      tier: "phd",
      isExtra: true,
      icon: "🔥",
      title: "Frontier: Nürburgring Rotor Fade",
      prompt: "Hammer repeated 280 km/h braking zones and cool carbon-ceramic vs iron rotors before fade!",
      speech: {
        en: "Hammer repeated high-speed stops on cast iron versus carbon-ceramic brake rotors to test thermal fade limits.",
        fr: "Enchaîne les freinages à haute vitesse sur disques fonte contre carbone-céramique pour tester le fading thermique.",
        zh: "连续进行高强度制动测试，对比铸铁刹车盘与碳陶瓷刹车盘在高温热衰减与散热辐射上的差异。",
        yue: "連續重煞車測試鑄鐵碟同碳陶瓷煞車碟，睇吓高溫熱衰減同輻射散熱嘅分別。",
      },
      biggerIdea: {
        summary: "Stopping a 1.7-ton car from 280 km/h dumps >5 MJ of heat into four brake discs in 4 seconds! Cast iron pads outgas and fade above 620°C, whereas carbon-ceramic stays rock solid past 950°C.",
        formula: "C_rotor dT/dt = P_brake − h A (T − T_∞) − ε σ A (T⁴ − T_∞⁴)",
        note: "Above 700°C, blackbody T⁴ thermal radiation glows orange-red and dominates rotor cooling!",
      },
      mount: (ctx) => mountNurburgringFade(wrapCtx(ctx)),
    },
    {
      id: "solar-nuna-cda",
      tier: "phd",
      isExtra: true,
      icon: "☀️",
      title: "Case Study: Solar Nuna CdA=0.07",
      prompt: "Sculpt canopy camber & wheel fairings toward CdA = 0.07 m² to cruise at 100 km/h on 1 kW!",
      speech: {
        en: "Sculpt the solar race car drag area toward zero-point-zero-seven square meters so it cruises at highway speed on one kilowatt of sunlight.",
        fr: "Sculpte l'aérodynamique de la voiture solaire vers 0,07 mètre carré pour rouler à cent kilomètres-heure avec mille watts.",
        zh: "把太阳能赛车的风阻面积压低至0.07平方米，实现仅靠1千瓦阳光功率在高速巡航。",
        yue: "將太陽能賽車風阻面積減低到零點零七平方米，做到淨靠一千瓦太陽光就可以高速巡航。",
      },
      biggerIdea: {
        summary: "A typical passenger car needs ~18,000 W to cruise at 100 km/h. By shrinking drag area C_d·A below 0.07 m² (comparable to a side mirror!) and ultra-low rolling tires, solar racers cruise on <1,100 W.",
        formula: "P_cruise = (½ ρ C_d A v² + C_rr m g) v ≤ P_solar",
        note: "Laminar airfoil body shells delay boundary-layer transition to turbulent wake.",
      },
      mount: (ctx) => mountSolarNuna(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("cars", "u8-extra-motorsport-challenges", chapters);
})();
