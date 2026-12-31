/* Unit 2 (Ages 7–12): Forces, Turning & Energy (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCarsKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, setReadout, ctrlRow, pathFromPoints, drawArrow, callout, makeSvgButton } = K;

  // 2.1 (Preserved): Oil Dipstick & Coolant Safety
  function mountOilCoolant(ctx) {
    const svg = ctx.svg("Engine Oil Service and Coolant Safety Inspection");
    ctx.stage.append(svg);

    let dipStage = "in";
    let oilDrained = false;
    let filterNew = false;
    let oilPoured = false;
    let engineTemp = 95;
    let coolantChecked = false;
    let steamWarn = false;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 390, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 212, y: 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Engine Oil Sump & Filter");

    ctx.shape(svg, "rect", { x: 74, y: 248, width: 256, height: 84, rx: 14, fill: "#334155", stroke: "#0f172a", "stroke-width": 2 });
    const oilPool = ctx.shape(svg, "rect", { x: 80, y: 280, width: 244, height: 46, rx: 8, fill: "#292524" });

    const drainBtn = ctx.shape(svg, "g", { style: "cursor:pointer" });
    ctx.shape(drainBtn, "rect", { x: 170, y: 330, width: 64, height: 34, rx: 8, fill: "#94a3b8", stroke: "var(--ink)", "stroke-width": 2 });
    const drainTxt = ctx.shape(drainBtn, "text", { x: 202, y: 352, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a" }, "Drain");
    makeSvgButton(drainBtn, "Drain old engine oil", () => {
      if (oilDrained) return;
      oilDrained = true;
      ctx.sfx.whoosh();
      render();
    });

    const filterG = ctx.shape(svg, "g", { style: "cursor:pointer" });
    const filterBody = ctx.shape(filterG, "rect", { x: 274, y: 174, width: 54, height: 64, rx: 10, fill: "#475569", stroke: "var(--ink)", "stroke-width": 2 });
    const filterTxt = ctx.shape(filterG, "text", { x: 301, y: 210, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fff" }, "OLD");
    ctx.shape(filterG, "text", { x: 301, y: 165, "text-anchor": "middle", "font-size": 11, "font-weight": 700 }, "Oil Filter");
    makeSvgButton(filterG, "Replace oil filter", () => {
      if (!oilDrained) {
        ctx.sfx.boing();
        ctx.status("Drain the old oil first before spinning off the filter!", "warn");
        return;
      }
      if (!filterNew) {
        filterNew = true;
        ctx.sfx.chime();
        render();
      }
    });

    const pourG = ctx.shape(svg, "g", { style: "cursor:pointer" });
    ctx.shape(pourG, "rect", { x: 144, y: 74, width: 92, height: 68, rx: 12, fill: "#f59e0b", stroke: "#78350f", "stroke-width": 2 });
    ctx.shape(pourG, "text", { x: 190, y: 106, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#0f172a" }, "5W-30");
    ctx.shape(pourG, "text", { x: 190, y: 124, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#0f172a" }, "Tap Pour");
    makeSvgButton(pourG, "Pour fresh 5W-30 oil", () => {
      if (!oilDrained || !filterNew) {
        ctx.sfx.boing();
        ctx.status("Drain old oil & install new filter before pouring fresh 5W-30!", "warn");
        return;
      }
      if (!oilPoured) {
        oilPoured = true;
        ctx.sfx.chime();
        render();
      }
    });

    ctx.shape(svg, "rect", { x: 100, y: 148, width: 14, height: 142, rx: 5, fill: "#64748b" });
    const dipBlade = ctx.shape(svg, "rect", { x: 104, y: 152, width: 6, height: 125, fill: "#cbd5e1" });
    const dipOilMark = ctx.shape(svg, "rect", { x: 104, y: 245, width: 6, height: 22, fill: "#292524" });
    const dipHandle = ctx.shape(svg, "g", { style: "cursor:pointer" });
    ctx.shape(dipHandle, "circle", { cx: 107, cy: 132, r: 22, fill: "transparent" });
    ctx.shape(dipHandle, "circle", { cx: 107, cy: 132, r: 14, fill: "#eab308", stroke: "#713f12", "stroke-width": 2.5 });
    ctx.shape(dipHandle, "text", { x: 107, y: 104, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "Dipstick");
    makeSvgButton(dipHandle, "Pull or wipe dipstick", () => {
      dipStage = dipStage === "in" ? "wiped" : dipStage === "wiped" ? "read" : "in";
      ctx.sfx.pop();
      render();
    });

    ctx.shape(svg, "rect", { x: 422, y: 18, width: 200, height: 364, rx: 18, fill: "var(--surface-low)", stroke: "var(--line)" });
    ctx.shape(svg, "text", { x: 522, y: 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "Coolant Safety");
    ctx.shape(svg, "rect", { x: 468, y: 126, width: 108, height: 134, rx: 16, fill: "#e2e8f0", stroke: "#64748b", "stroke-width": 2.5 });
    const coolantFill = ctx.shape(svg, "rect", { x: 472, y: 184, width: 100, height: 72, rx: 10, fill: "#22c55e" });
    const capBtn = ctx.shape(svg, "g", { style: "cursor:pointer" });
    const capRect = ctx.shape(capBtn, "rect", { x: 474, y: 98, width: 96, height: 30, rx: 8, fill: "#dc2626", stroke: "var(--ink)", "stroke-width": 2 });
    const capTxt = ctx.shape(capBtn, "text", { x: 522, y: 117, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#fff" }, "Cap (Hot)");
    const tempTxt = ctx.shape(svg, "text", { x: 522, y: 78, "text-anchor": "middle", "font-size": 18, "font-weight": 800 }, "95 °C");
    const steamTxt = ctx.shape(svg, "text", { x: 522, y: 312, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--car-svg-coral)" }, "");

    makeSvgButton(capBtn, "Open radiator coolant cap", () => {
      if (engineTemp > 45) {
        steamWarn = true;
        ctx.sfx.boing();
        render();
        return;
      }
      coolantChecked = true;
      steamWarn = false;
      ctx.sfx.chime();
      render();
    });

    function render() {
      const pulledY = dipStage === "in" ? 0 : -46;
      dipHandle.setAttribute("transform", `translate(0,${pulledY})`);
      dipBlade.setAttribute("y", 152 + pulledY);
      const oilColor = oilPoured ? "#f59e0b" : "#292524";
      oilPool.setAttribute("fill", oilPoured ? "#f59e0b" : oilDrained ? "transparent" : "#292524");
      oilPool.setAttribute("height", oilPoured ? "48" : oilDrained ? "0" : "24");
      oilPool.setAttribute("y", oilPoured ? "278" : "302");
      dipOilMark.setAttribute("fill", dipStage === "wiped" ? "transparent" : oilColor);
      dipOilMark.setAttribute("y", (oilPoured ? 226 : 254) + pulledY);
      dipOilMark.setAttribute("height", oilPoured ? 42 : oilDrained ? 0 : 14);

      drainTxt.textContent = oilDrained ? "Plugged" : "Drain";
      filterBody.setAttribute("fill", filterNew ? "#0284c7" : "#475569");
      filterTxt.textContent = filterNew ? "NEW" : "OLD";

      tempTxt.textContent = `${engineTemp} °C`;
      tempTxt.setAttribute("fill", engineTemp > 45 ? "var(--car-svg-coral)" : "var(--car-svg-green)");
      capRect.setAttribute("fill", coolantChecked ? "#047857" : engineTemp > 45 ? "#dc2626" : "#0369a1");
      capTxt.setAttribute("fill", "#ffffff");
      capTxt.textContent = coolantChecked ? "Inspected" : engineTemp > 45 ? "Cap (Hot!)" : "Open Cap";
      coolantFill.setAttribute("opacity", coolantChecked ? "1" : "0.55");
      steamTxt.textContent = steamWarn ? "! STEAM HAZARD" : coolantChecked ? "50/50 Green OK" : "";

      const allDone = oilPoured && coolantChecked && dipStage === "read";
      if (allDone) {
        ctx.sfx.win();
        ctx.status("Fresh 5W-30 oil between Min/Max dots & coolant verified safely!", "good");
      } else if (steamWarn) {
        ctx.status("Danger! Pressurized 95°C radiator cap — cool engine below 45°C first!", "danger");
      } else {
        ctx.status(`Dipstick: ${dipStage} · Oil: ${oilPoured ? "Fresh" : oilDrained ? "Drained" : "Dirty"} · Temp: ${engineTemp}°C`);
      }

      setReadout(ctx, [
        ["Dipstick", dipStage === "read" ? (oilPoured ? "FULL (Amber)" : "LOW (Dark)") : dipStage === "wiped" ? "Wiped clean" : "Inserted"],
        ["Oil & Filter", oilPoured ? "Fresh 5W-30" : filterNew ? "New filter" : oilDrained ? "Drained" : "Due"],
        ["Coolant Cap", coolantChecked ? "Safe & Full" : `${engineTemp}°C (${engineTemp > 45 ? "Wait!" : "Safe"})`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("❄️ Cool Engine", () => {
        engineTemp = Math.max(30, engineTemp - 25);
        steamWarn = false;
        ctx.sfx.whoosh();
        render();
      }),
      ctx.btn("↺ Reset Bay", () => {
        dipStage = "in";
        oilDrained = false;
        filterNew = false;
        oilPoured = false;
        engineTemp = 95;
        coolantChecked = false;
        steamWarn = false;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 2.2 Gear Ratios & Torque Multiplier
  function mountGearTorque(ctx) {
    const svg = ctx.svg("Meshing drive and driven gears showing RPM and torque ratio");
    ctx.stage.append(svg);

    let drivenTeeth = 36; // 12..48
    const driveTeeth = 16;
    const inputRpm = 2400;
    const inputTq = 120;
    let ang1 = 0, ang2 = 0;
    let last = performance.now();

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const rScale = 1.65;
    const c1 = { x: 170, y: 196 };
    const r1 = driveTeeth * rScale;
    const handle = ctx.handle(ctrlLayer, 360, 196 - drivenTeeth * rScale, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "Z₂",
      pulse: true,
      attrs: { "aria-label": "Drag driven gear size" },
      onDrag: {
        onMove(_, y) {
          const rad = clamp(196 - y, 12 * rScale, 48 * rScale);
          drivenTeeth = clamp(Math.round(rad / rScale), 12, 48);
          render();
        },
      },
    });

    function drawGear(parent, cx, cy, teeth, rad, angleDeg, fill) {
      const g = ctx.shape(parent, "g", { transform: `rotate(${angleDeg.toFixed(1)} ${cx} ${cy})` });
      const pts = [];
      const toothH = 8;
      for (let i = 0; i < teeth * 2; i++) {
        const a = (i / (teeth * 2)) * Math.PI * 2;
        const r = i % 2 === 0 ? rad + toothH * 0.5 : rad - toothH * 0.5;
        pts.push(`${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r).toFixed(1)}`);
      }
      ctx.shape(g, "polygon", { points: pts.join(" "), fill, stroke: "#0f172a", "stroke-width": 2 });
      ctx.shape(g, "circle", { cx, cy, r: Math.max(10, rad * 0.35), fill: "var(--car-svg-panel)", stroke: "#0f172a", "stroke-width": 2 });
    }

    let rafId = null;
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const ratio = drivenTeeth / driveTeeth;
      ang1 = (ang1 + dt * 150) % 360;
      ang2 = (ang2 - (dt * 150) / ratio) % 360;
      render();
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      scene.replaceChildren();
      const r2 = drivenTeeth * rScale;
      const c2x = c1.x + r1 + r2 + 4;
      const ratio = drivenTeeth / driveTeeth;
      const outRpm = inputRpm / ratio;
      const outTq = inputTq * ratio;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, "Drag Z₂ Gear Top to Change Torque Ratio");

      drawGear(scene, c1.x, c1.y, driveTeeth, r1, ang1, "#0284c7");
      drawGear(scene, c2x, c1.y, drivenTeeth, r2, ang2, "#d97706");
      ctx.shape(scene, "text", { x: c1.x, y: c1.y + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 900 }, `${driveTeeth}T`);
      ctx.shape(scene, "text", { x: c2x, y: c1.y + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 900 }, `${drivenTeeth}T`);

      // Torque & Speed bars on right
      const barX = 480;
      ctx.shape(scene, "rect", { x: barX - 24, y: 74, width: 126, height: 278, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      const tqH = clamp((outTq / 400) * 160, 14, 160);
      const rpmH = clamp((outRpm / 3400) * 160, 14, 160);
      ctx.shape(scene, "rect", { x: barX - 4, y: 270 - tqH, width: 32, height: tqH, rx: 6, fill: "#047857" });
      ctx.shape(scene, "rect", { x: barX + 46, y: 270 - rpmH, width: 32, height: rpmH, rx: 6, fill: "#0369a1" });
      ctx.shape(scene, "text", { x: barX + 12, y: 292, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "Torque");
      ctx.shape(scene, "text", { x: barX + 62, y: 292, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "RPM");
      callout(ctx, scene, barX + 39, 326, `Ratio ${ratio.toFixed(2)} : 1`, { fontSize: 12 });

      moveHandle(handle, c2x, c1.y - r2);
      ctx.status(`Ratio ${ratio.toFixed(2)}:1 → ${Math.round(outTq)} N·m torque at ${Math.round(outRpm)} RPM`);
      setReadout(ctx, [
        ["Gear Ratio", `${ratio.toFixed(2)} : 1 (${drivenTeeth}/${driveTeeth})`],
        ["Output Torque", `${Math.round(outTq)} N·m`],
        ["Output Speed", `${Math.round(outRpm)} RPM`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("1st Low (44T)", () => { drivenTeeth = 44; ctx.sfx.pop(); render(); }),
      ctx.btn("3rd Mid (24T)", () => { drivenTeeth = 24; ctx.sfx.pop(); render(); }),
      ctx.btn("5th Overdrive (13T)", () => { drivenTeeth = 13; ctx.sfx.chime(); render(); }),
    ]);

    render();
  }

  // 2.3 Ackermann Inner-Wheel Turn Geometry
  function mountAckermannTurning(ctx) {
    const svg = ctx.svg("Ackermann steering geometry intersecting at turn center");
    ctx.stage.append(svg);

    let innerDeg = 28; // 8..42
    let parallelMode = false;

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const handle = ctx.handle(ctrlLayer, 460, 120, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "δ",
      pulse: true,
      attrs: { "aria-label": "Drag steering angle handle" },
      onDrag: {
        onMove(_, y) {
          innerDeg = clamp(Math.round((250 - y) / 4), 8, 42);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      // Car chassis top-down on right half
      const rearY = 290, frontY = 150;
      const L = rearY - frontY; // 140
      const xIn = 390, xOut = 476, w = xOut - xIn; // 86

      const dInRad = (innerDeg * Math.PI) / 180;
      const R_in = L / Math.tan(dInRad);
      const icrX = xIn - R_in; // ICR on left along rear axle line
      const outerDeg = parallelMode ? innerDeg : (Math.atan2(L, R_in + w) * 180) / Math.PI;
      const dOutRad = (outerDeg * Math.PI) / 180;

      // Rear axle & ICR line
      ctx.shape(scene, "line", { x1: clamp(icrX, 34, 480), y1: rearY, x2: xOut, y2: rearY, stroke: "#64748b", "stroke-width": 2, "stroke-dasharray": "5 4" });
      if (icrX >= 32) {
        ctx.shape(scene, "circle", { cx: icrX, cy: rearY, r: 7, fill: "#be123c" });
        callout(ctx, scene, icrX, rearY + 26, "ICR Turn Center", { fontSize: 11 });
        // Normals from front wheels
        ctx.shape(scene, "line", { x1: xIn, y1: frontY, x2: icrX, y2: rearY, stroke: "#047857", "stroke-width": 2, "stroke-dasharray": "5 4" });
        const outHitX = xOut - L / Math.tan(dOutRad);
        ctx.shape(scene, "line", { x1: xOut, y1: frontY, x2: clamp(outHitX, 32, 600), y2: rearY, stroke: parallelMode ? "#be123c" : "#0369a1", "stroke-width": 2, "stroke-dasharray": "5 4" });
      }

      // Car frame
      ctx.shape(scene, "rect", { x: xIn + 8, y: frontY - 12, width: w - 16, height: L + 24, rx: 12, fill: "var(--car-sky)", stroke: "#0369a1", "stroke-width": 2 });
      // Rear wheels
      ctx.shape(scene, "rect", { x: xIn - 8, y: rearY - 18, width: 16, height: 36, rx: 4, fill: "#0f172a" });
      ctx.shape(scene, "rect", { x: xOut - 8, y: rearY - 18, width: 16, height: 36, rx: 4, fill: "#0f172a" });
      // Front wheels steered left
      ctx.shape(scene, "rect", { x: xIn - 8, y: frontY - 18, width: 16, height: 36, rx: 4, fill: "#047857", transform: `rotate(${(-innerDeg).toFixed(1)} ${xIn} ${frontY})` });
      ctx.shape(scene, "rect", { x: xOut - 8, y: frontY - 18, width: 16, height: 36, rx: 4, fill: parallelMode ? "#be123c" : "#0369a1", transform: `rotate(${(-outerDeg).toFixed(1)} ${xOut} ${frontY})` });

      callout(ctx, scene, 320, 44, parallelMode ? "Parallel Steer: Tire Scrub!" : `Ackermann: Inner ${innerDeg}° > Outer ${outerDeg.toFixed(1)}°`, {
        fontSize: 13,
        stroke: parallelMode ? "#be123c" : "#047857",
      });

      moveHandle(handle, 540, 250 - innerDeg * 4);
      ctx.status(parallelMode ? "Parallel wheels fight each other and scrub!" : "Ackermann meets cleanly at the Turn Center — zero scrub!", parallelMode ? "warn" : "good");
      setReadout(ctx, [
        ["Inner Wheel δi", `${innerDeg}°`],
        ["Outer Wheel δo", `${outerDeg.toFixed(1)}°`],
        ["Geometry", parallelMode ? "Parallel (Scrub)" : "Ackermann (Clean)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("📐 Ackermann", () => { parallelMode = false; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("✖ Parallel Steer", () => { parallelMode = true; ctx.sfx.boing(); render(); }),
    ]);

    render();
  }

  // 2.4 Friction Circle vs Rain
  function mountFrictionCircle(ctx) {
    const svg = ctx.svg("Tire friction circle comparing acceleration, braking, and cornering grip");
    ctx.stage.append(svg);

    let fx = 0.35; // -1.1 .. 1.1 g
    let fy = 0.55;
    let surface = "dry"; // dry (0.95), rain (0.55), ice (0.2)

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const cx = 240, cy = 200, scale = 140;
    const vecHandle = ctx.handle(ctrlLayer, cx + fy * scale, cy - fx * scale, {
      color: "#047857",
      r: 13,
      hitR: 26,
      label: "F",
      pulse: true,
      attrs: { "aria-label": "Drag force demand vector Fx and Fy" },
      onDrag: {
        onMove(px, py) {
          fy = clamp((px - cx) / scale, -1.1, 1.1);
          fx = clamp((cy - py) / scale, -1.1, 1.1);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      const mu = surface === "dry" ? 0.95 : surface === "rain" ? 0.55 : 0.22;
      const rLim = mu * scale;
      const mag = Math.hypot(fx, fy);
      const skid = mag > mu;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      // Axes + Circle
      ctx.shape(scene, "line", { x1: cx - 165, y1: cy, x2: cx + 165, y2: cy, stroke: "var(--car-svg-grid)", "stroke-width": 2 });
      ctx.shape(scene, "line", { x1: cx, y1: cy - 165, x2: cx, y2: cy + 165, stroke: "var(--car-svg-grid)", "stroke-width": 2 });
      ctx.shape(scene, "circle", { cx, cy, r: rLim, fill: skid ? "rgba(190,18,60,0.12)" : "rgba(4,120,87,0.12)", stroke: skid ? "#be123c" : "#047857", "stroke-width": 3 });
      ctx.shape(scene, "text", { x: cx, y: 34, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "+Fx Accel");
      ctx.shape(scene, "text", { x: cx, y: 374, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "−Fx Brake");
      ctx.shape(scene, "text", { x: cx + 150, y: cy - 8, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, "Corner Fy");

      const hx = cx + fy * scale;
      const hy = cy - fx * scale;
      drawArrow(ctx, scene, cx, cy, hx, hy, skid ? "#be123c" : "#047857", { width: 4 });

      // Right card: Tire status & Trail-braking tip
      ctx.shape(scene, "rect", { x: 430, y: 54, width: 172, height: 292, rx: 14, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 516, y: 84, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, surface.toUpperCase());
      ctx.shape(scene, "text", { x: 516, y: 112, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700 }, `Grip Limit μ = ${mu}`);
      ctx.shape(scene, "text", { x: 516, y: 144, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: skid ? "var(--car-svg-coral)" : "var(--car-svg-green)" }, `Demand = ${mag.toFixed(2)} g`);
      callout(ctx, scene, 516, 210, skid ? "SLIDING! Ease brake/turn" : "INSIDE GRIP CIRCLE", {
        fontSize: 11.5,
        stroke: skid ? "#be123c" : "#047857",
      });

      moveHandle(vecHandle, hx, hy, skid ? "#be123c" : "#047857");
      ctx.status(skid ? "Force exceeds μN! Release brake or turn wider to regain grip." : "Combined Fx & Fy stay inside the friction circle!", skid ? "warn" : "good");
      setReadout(ctx, [
        ["Surface μ", `${mu.toFixed(2)} (${surface})`],
        ["Combined |F|/N", `${mag.toFixed(2)} g`],
        ["Grip Status", skid ? "Sliding!" : `${Math.round((1 - mag / mu) * 100)}% margin`],
      ]);
    }

    const sChips = ctx.chipGroup(
      [
        { value: "dry", label: "☀️ Dry" },
        { value: "rain", label: "🌧️ Rain" },
        { value: "ice", label: "❄️ Ice" },
      ],
      "dry",
      (v) => { surface = v; render(); },
    );
    ctx.controls.append(sChips);

    render();
  }

  // 2.5 Air Drag v² Wind Tunnel
  function mountWindTunnel(ctx) {
    const svg = ctx.svg("Wind tunnel testing air drag v squared across car shapes");
    ctx.stage.append(svg);

    let speedKmh = 90; // 20..180
    let body = "sedan"; // van (0.48), sedan (0.28), teardrop (0.16)
    let phase = 0;
    let last = performance.now();

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const speedHandle = ctx.handle(ctrlLayer, 140 + ((speedKmh - 20) / 160) * 360, 340, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "V",
      pulse: true,
      attrs: { "aria-label": "Drag wind speed" },
      onDrag: {
        onMove(x) {
          speedKmh = clamp(Math.round(20 + ((x - 140) / 360) * 160), 20, 180);
          render();
        },
      },
    });

    let rafId = null;
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      phase = (phase + dt * (speedKmh * 0.08)) % 40;
      render();
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      scene.replaceChildren();
      const cd = body === "van" ? 0.48 : body === "sedan" ? 0.28 : 0.16;
      const area = body === "van" ? 2.9 : body === "sedan" ? 2.2 : 1.9;
      const vMs = speedKmh / 3.6;
      const fDrag = 0.5 * 1.225 * cd * area * vMs * vMs;
      const pKw = (fDrag * vMs) / 1000;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
      ctx.shape(scene, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#f8fafc" }, `Wind Tunnel · Cd = ${cd} · F_drag = ${Math.round(fDrag)} N`);

      // Smoke streamlines
      for (let row = 0; row < 5; row++) {
        const y0 = 105 + row * 38;
        const bump = row >= 1 && row <= 3 ? (body === "van" ? 42 : body === "sedan" ? 28 : 16) : 6;
        const d = `M 36 ${y0} Q 220 ${y0 - bump} 320 ${y0 - bump * 0.8} T 604 ${y0}`;
        ctx.shape(scene, "path", { d, fill: "none", stroke: "#38bdf8", "stroke-width": 2.2, "stroke-dasharray": "16 14", "stroke-dashoffset": (-phase * 2).toFixed(1), opacity: 0.75 });
      }

      // Car silhouette
      if (body === "van") {
        ctx.shape(scene, "rect", { x: 210, y: 136, width: 210, height: 110, rx: 12, fill: "#f59e0b", stroke: "#fff", "stroke-width": 2 });
      } else if (body === "sedan") {
        ctx.shape(scene, "path", { d: "M 196 246 L 204 202 L 254 166 H 362 L 420 202 L 436 246 Z", fill: "#0284c7", stroke: "#fff", "stroke-width": 2 });
      } else {
        ctx.shape(scene, "path", { d: "M 186 246 Q 220 156 310 158 Q 410 162 456 246 Z", fill: "#10b981", stroke: "#fff", "stroke-width": 2 });
      }
      ctx.shape(scene, "circle", { cx: 254, cy: 250, r: 22, fill: "#020617", stroke: "#cbd5e1", "stroke-width": 3 });
      ctx.shape(scene, "circle", { cx: 382, cy: 250, r: 22, fill: "#020617", stroke: "#cbd5e1", "stroke-width": 3 });

      // Drag force arrow
      drawArrow(ctx, scene, 444, 204, 444 + clamp(fDrag * 0.09, 18, 145), 204, "#fb7185", { width: 5 });

      ctx.shape(scene, "rect", { x: 140, y: 334, width: 360, height: 12, rx: 6, fill: "#334155" });
      ctx.shape(scene, "text", { x: 320, y: 368, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc" }, `Wind Speed: ${speedKmh} km/h · Aero Power: ${pKw.toFixed(1)} kW`);

      moveHandle(speedHandle, 140 + ((speedKmh - 20) / 160) * 360, 340);
      ctx.status(`Doubling speed multiplies drag by 4×! F_drag = ${Math.round(fDrag)} N`);
      setReadout(ctx, [
        ["Shape Cd·A", `${(cd * area).toFixed(2)} m² (${body})`],
        ["Drag Force", `${Math.round(fDrag)} N`],
        ["Aero Power", `${pKw.toFixed(1)} kW`],
      ]);
    }

    const chips = ctx.chipGroup(
      [
        { value: "van", label: "Box Van" },
        { value: "sedan", label: "Sedan" },
        { value: "teardrop", label: "Aero Teardrop" },
      ],
      "sedan",
      (v) => { body = v; render(); },
    );
    ctx.controls.append(chips);

    render();
  }

  // 2.6 EV Battery vs Gas Range Bar
  function mountBatteryVsGasRange(ctx) {
    const svg = ctx.svg("EV battery efficiency vs gasoline combustion tank range comparison");
    ctx.stage.append(svg);

    let speedKmh = 100; // 50..140
    let gradePct = 0; // -4..8

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const spHandle = ctx.handle(ctrlLayer, 140 + ((speedKmh - 50) / 90) * 360, 332, {
      color: "#047857",
      r: 13,
      hitR: 26,
      label: "km/h",
      pulse: true,
      attrs: { "aria-label": "Drag highway cruise speed" },
      onDrag: {
        onMove(x) {
          speedKmh = clamp(Math.round(50 + ((x - 140) / 360) * 90), 50, 140);
          render();
        },
      },
    });
    spHandle.querySelector("text")?.setAttribute("font-size", "9.5");

    function render() {
      scene.replaceChildren();
      const v = speedKmh / 3.6;
      const fAero = 0.5 * 1.225 * 0.25 * 2.2 * v * v;
      const fRoll = 0.011 * 1700 * 9.81;
      const fGrade = 1700 * 9.81 * (gradePct / 100);
      const fTotal = Math.max(80, fAero + fRoll + fGrade);
      const whPerKmWheel = (fTotal * 1000) / 3600;

      // 60 kWh EV (88% tank-to-wheel) vs 50 L Gas (~445 kWh thermal, 25% tank-to-wheel = 111 kWh wheel)
      const evWheelKwh = 60 * 0.88;
      const gasWheelKwh = 445 * 0.25;
      const evRange = (evWheelKwh * 1000) / whPerKmWheel;
      const gasRange = (gasWheelKwh * 1000) / whPerKmWheel;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, "Where Does Stored Energy Go?");

      // EV Efficiency Bar
      ctx.shape(scene, "text", { x: 48, y: 92, "font-size": 13, "font-weight": 800 }, "60 kWh EV Battery (88% to Wheels)");
      ctx.shape(scene, "rect", { x: 48, y: 104, width: 540, height: 34, rx: 8, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "rect", { x: 50, y: 106, width: 536 * 0.88, height: 30, rx: 6, fill: "#047857" });
      ctx.shape(scene, "text", { x: 280, y: 126, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#ffffff" }, `88% Motion · Est. Range: ${Math.round(evRange)} km`);

      // Gas Efficiency Bar
      ctx.shape(scene, "text", { x: 48, y: 182, "font-size": 13, "font-weight": 800 }, "50 L Gasoline Tank (~445 kWh Chemical, 25% to Wheels)");
      ctx.shape(scene, "rect", { x: 48, y: 194, width: 540, height: 34, rx: 8, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "rect", { x: 50, y: 196, width: 536 * 0.25, height: 30, rx: 6, fill: "#0369a1" });
      ctx.shape(scene, "rect", { x: 50 + 536 * 0.25, y: 196, width: 536 * 0.74, height: 30, rx: 6, fill: "#b91c1c" });
      ctx.shape(scene, "text", { x: 118, y: 216, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#ffffff" }, "25% Move");
      ctx.shape(scene, "text", { x: 380, y: 216, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#ffffff" }, `75% Waste Heat · Range: ${Math.round(gasRange)} km`);

      callout(ctx, scene, 320, 272, `Wheel Demand: ${Math.round(whPerKmWheel)} Wh/km @ ${speedKmh} km/h, ${gradePct}% grade`, { fontSize: 12.5 });

      ctx.shape(scene, "rect", { x: 140, y: 326, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Cruise Speed: ${speedKmh} km/h`);

      moveHandle(spHandle, 140 + ((speedKmh - 50) / 90) * 360, 332);
      ctx.status(`EV wastes only 12% vs Gas losing 75% as exhaust/radiator heat!`);
      setReadout(ctx, [
        ["EV Range (60 kWh)", `${Math.round(evRange)} km (88% eff.)`],
        ["Gas Range (50 L)", `${Math.round(gasRange)} km (25% eff.)`],
        ["Wheel Energy", `${Math.round(whPerKmWheel)} Wh/km`],
      ]);
    }

    const gChips = ctx.chipGroup(
      [
        { value: -3, label: "-3% Down" },
        { value: 0, label: "0% Flat" },
        { value: 5, label: "+5% Climb" },
      ],
      0,
      (v) => { gradePct = Number(v); render(); },
    );
    ctx.controls.append(gChips);

    render();
  }

  // 2.7 Differential Cornering Split
  function mountDiffCornerSplit(ctx) {
    const svg = ctx.svg("Outer wheel spinning faster than inner wheel around a corner");
    ctx.stage.append(svg);

    let radiusM = 12; // 5..30 m
    let lockedAxle = false;
    let tPhase = 0;
    let last = performance.now();

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const rHandle = ctx.handle(ctrlLayer, 140 + ((radiusM - 5) / 25) * 360, 338, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "R",
      pulse: true,
      attrs: { "aria-label": "Drag corner radius R" },
      onDrag: {
        onMove(x) {
          radiusM = clamp(Math.round(5 + ((x - 140) / 360) * 25), 5, 30);
          render();
        },
      },
    });

    let rafId = null;
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      tPhase = (tPhase + dt * 1.4) % 1000;
      render();
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      scene.replaceChildren();
      const trackW = 1.6;
      const rIn = radiusM - trackW / 2;
      const rOut = radiusM + trackW / 2;
      const baseRpm = 200;
      const rpmIn = lockedAxle ? baseRpm : baseRpm * (rIn / radiusM);
      const rpmOut = lockedAxle ? baseRpm : baseRpm * (rOut / radiusM);

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, `Corner Radius R = ${radiusM} m · ${lockedAxle ? "Solid Locked Axle (Hop!)" : "Open Differential Split"}`);

      // Concentric corner arcs
      const arcCx = 140, arcCy = 290;
      const pxRIn = clamp(70 + rIn * 4.2, 60, 175);
      const pxROut = pxRIn + 52;
      ctx.shape(scene, "path", { d: `M ${arcCx} ${arcCy - pxROut} A ${pxROut} ${pxROut} 0 0 1 ${arcCx + pxROut} ${arcCy}`, fill: "none", stroke: "#0369a1", "stroke-width": 8 });
      ctx.shape(scene, "path", { d: `M ${arcCx} ${arcCy - pxRIn} A ${pxRIn} ${pxRIn} 0 0 1 ${arcCx + pxRIn} ${arcCy}`, fill: "none", stroke: "#047857", "stroke-width": 8 });

      // Rotating wheel gauges on right
      const drawWheelSpin = (wx, wy, rpm, col, lbl) => {
        ctx.shape(scene, "circle", { cx: wx, cy: wy, r: 44, fill: "#1e293b", stroke: col, "stroke-width": 5 });
        const ang = tPhase * (rpm / 60) * 2.4;
        ctx.shape(scene, "line", { x1: wx, y1: wy, x2: wx + Math.cos(ang) * 38, y2: wy + Math.sin(ang) * 38, stroke: "#facc15", "stroke-width": 4, "stroke-linecap": "round" });
        ctx.shape(scene, "text", { x: wx, y: wy + 64, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `${lbl}: ${Math.round(rpm)} RPM`);
      };
      drawWheelSpin(398, 160, rpmIn, "#047857", "Inner");
      drawWheelSpin(536, 160, rpmOut, "#0369a1", "Outer");

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Speed Ratio ω_out / ω_in = ${(rpmOut / rpmIn).toFixed(2)}×`);

      moveHandle(rHandle, 140 + ((radiusM - 5) / 25) * 360, 338);
      ctx.status(lockedAxle ? "Solid axle forces equal RPM — inner tire skips & chirps!" : `Outer arc is ${(rOut / rIn).toFixed(2)}× longer — spider gears spin outer wheel faster!`, lockedAxle ? "warn" : "good");
      setReadout(ctx, [
        ["Inner / Outer", `${Math.round(rpmIn)} / ${Math.round(rpmOut)} RPM`],
        ["Speed Ratio", `${(rpmOut / rpmIn).toFixed(2)}×`],
        ["Axle Type", lockedAxle ? "Locked Spool" : "Differential"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🔀 Differential (Smooth)", () => { lockedAxle = false; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("🔒 Solid Axle (Hop)", () => { lockedAxle = true; ctx.sfx.boing(); render(); }),
    ]);

    render();
  }

  // 2.8 Crumple Zone Impulse Cushion
  function mountCrumpleZone(ctx) {
    const svg = ctx.svg("Crumple zone length reducing peak deceleration Gs");
    ctx.stage.append(svg);

    let crumpleM = 0.75; // 0.12 .. 1.2 m
    let speedKmh = 56; // 30..80
    let animT = 0; // 0..1 crash replay
    let playing = false;
    let last = performance.now();

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const crHandle = ctx.handle(ctrlLayer, 140 + ((crumpleM - 0.12) / 1.08) * 360, 338, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "Δx",
      pulse: true,
      attrs: { "aria-label": "Drag crumple zone length" },
      onDrag: {
        onMove(x) {
          crumpleM = clamp(0.12 + ((x - 140) / 360) * 1.08, 0.12, 1.2);
          render();
        },
      },
    });

    let rafId = null;
    function tick(now) {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (playing) {
        animT = Math.min(1, animT + dt * 1.5);
        if (animT >= 1) playing = false;
        render();
      }
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    function render() {
      scene.replaceChildren();
      const v = speedKmh / 3.6;
      const avgAccel = (0.5 * v * v) / crumpleM;
      const avgG = avgAccel / 9.81;
      const stopMs = ((2 * crumpleM) / v) * 1000;

      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "var(--car-svg-panel)", stroke: "var(--car-svg-panel-stroke)" });

      // Barrier at x=490
      ctx.shape(scene, "rect", { x: 490, y: 74, width: 28, height: 150, rx: 4, fill: "#64748b", stroke: "#0f172a", "stroke-width": 2 });
      const crushPx = crumpleM * 110;
      const curCrush = animT * crushPx;
      const carFront = lerp(240, 490, animT);
      const cabinBack = carFront - crushPx + curCrush - 120;

      // Rigid Passenger Cell + Soft Crumple Nose
      ctx.shape(scene, "rect", { x: cabinBack, y: 120, width: 120, height: 74, rx: 12, fill: "#0369a1", stroke: "#ffffff", "stroke-width": 2.5 });
      ctx.shape(scene, "text", { x: cabinBack + 60, y: 162, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#ffffff" }, "Rigid Cabin");
      ctx.shape(scene, "rect", { x: cabinBack + 120, y: 132, width: Math.max(8, crushPx - curCrush), height: 54, rx: 6, fill: "#f59e0b", stroke: "#78350f", "stroke-width": 2 });

      const safe = avgG <= 25;
      callout(ctx, scene, 260, 66, `Avg Crash Force: ${avgG.toFixed(1)} G over ${stopMs.toFixed(0)} ms`, {
        fontSize: 13,
        stroke: safe ? "#047857" : "#be123c",
      });

      // G-force gauge bar
      ctx.shape(scene, "rect", { x: 540, y: 76, width: 34, height: 160, rx: 8, fill: "var(--car-svg-panel-alt)", stroke: "var(--car-svg-panel-stroke)" });
      const gH = clamp((avgG / 90) * 150, 8, 150);
      ctx.shape(scene, "rect", { x: 544, y: 232 - gH, width: 26, height: gH, rx: 5, fill: safe ? "#047857" : "#be123c" });
      ctx.shape(scene, "text", { x: 557, y: 256, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, `${Math.round(avgG)}G`);

      ctx.shape(scene, "rect", { x: 140, y: 332, width: 360, height: 12, rx: 6, fill: "var(--car-svg-panel-stroke)" });
      ctx.shape(scene, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Crumple Zone Length Δx = ${crumpleM.toFixed(2)} m`);

      moveHandle(crHandle, 140 + ((crumpleM - 0.12) / 1.08) * 360, 338);
      ctx.status(safe ? "Long crumple zone stretches stop time and protects cabin!" : "Too rigid! Peak G-force dangerously high (>25 G).", safe ? "good" : "warn");
      setReadout(ctx, [
        ["Crumple Δx", `${crumpleM.toFixed(2)} m`],
        ["Stop Time Δt", `${stopMs.toFixed(1)} ms`],
        ["Peak Decel", `${avgG.toFixed(1)} G`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Test Crash", () => { animT = 0; playing = true; ctx.sfx.whoosh(); }, { primary: true }),
      ctx.btn("🛡 Rigid (0.15m)", () => { crumpleM = 0.15; animT = 1; ctx.sfx.boing(); render(); }),
      ctx.btn("✨ Soft (1.0m)", () => { crumpleM = 1.0; animT = 1; ctx.sfx.chime(); render(); }),
    ]);

    render();
  }

  // 2.9 Headlight Parabolic Mirror
  function mountParabolicMirror(ctx) {
    const svg = ctx.svg("Parabolic headlight mirror focusing rays at focal length f");
    ctx.stage.append(svg);

    const f = 90; // focal length px from vertex x=130
    const vx = 130, vy = 200;
    let bulbX = vx + f; // 155..320

    const scene = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ctrlLayer = ctx.shape(svg, "g", {});

    const bulbHandle = ctx.handle(ctrlLayer, bulbX, vy, {
      color: "#a16207",
      r: 14,
      hitR: 26,
      label: "💡",
      pulse: true,
      attrs: { "aria-label": "Slide bulb along optic axis" },
      onDrag: {
        onMove(x) {
          bulbX = clamp(Math.round(x), vx + 35, vx + 185);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      ctx.shape(scene, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 18, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

      // Parabola x = vx + dy^2 / (4f)
      const mirrorPts = [];
      for (let dy = -130; dy <= 130; dy += 5) {
        mirrorPts.push([vx + (dy * dy) / (4 * f), vy + dy]);
      }
      ctx.shape(scene, "path", { d: pathFromPoints(mirrorPts), fill: "none", stroke: "#e2e8f0", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(scene, "line", { x1: 60, y1: vy, x2: 590, y2: vy, stroke: "#475569", "stroke-width": 1.5, "stroke-dasharray": "5 5" });
      ctx.shape(scene, "circle", { cx: vx + f, cy: vy, r: 5, fill: "#38bdf8" });
      ctx.shape(scene, "text", { x: vx + f, y: vy + 28, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#38bdf8" }, "Focus F");

      // Exact specular reflection for 6 rays hitting mirror at dy
      for (const dy of [-110, -76, -42, 42, 76, 110]) {
        const hx = vx + (dy * dy) / (4 * f);
        const hy = vy + dy;
        // Incident vector I = (hx - bulbX, hy - vy)
        const ix = hx - bulbX, iy = hy - vy;
        const ilen = Math.hypot(ix, iy) || 1;
        const ux = ix / ilen, uy = iy / ilen;
        // Mirror normal pointing inward (+x, -dy/(2f))
        let nx = 1, ny = -dy / (2 * f);
        const nlen = Math.hypot(nx, ny);
        nx /= nlen; ny /= nlen;
        const dot = ux * nx + uy * ny;
        const rx = ux - 2 * dot * nx;
        const ry = uy - 2 * dot * ny;
        ctx.shape(scene, "line", { x1: bulbX, y1: vy, x2: hx, y2: hy, stroke: "#fde047", "stroke-width": 2, opacity: 0.75 });
        ctx.shape(scene, "line", {
          x1: hx,
          y1: hy,
          x2: clamp(hx + rx * 420, 40, 608),
          y2: clamp(hy + ry * 420, 30, 370),
          stroke: "#fde047",
          "stroke-width": 2.4,
          opacity: 0.9,
        });
      }

      const deltaF = bulbX - (vx + f);
      const focused = Math.abs(deltaF) <= 6;
      ctx.shape(scene, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: focused ? "#4ade80" : "#fde047" }, focused ? "Bulb at Focus F → Parallel High-Reach Beam!" : deltaF < 0 ? "Bulb Too Close → Beam Diverges Wide" : "Bulb Too Far → Rays Cross & Scatter");

      moveHandle(bulbHandle, bulbX, vy);
      ctx.status(focused ? "Every ray reflects parallel down the road!" : "Slide bulb onto blue Focus F for parallel rays.", focused ? "good" : "");
      setReadout(ctx, [
        ["Bulb Position", `${bulbX - vx} px (Focus = ${f} px)`],
        ["Offset Δf", `${deltaF > 0 ? "+" : ""}${deltaF} px`],
        ["Beam Pattern", focused ? "Parallel Collimated" : deltaF < 0 ? "Diverging" : "Converging Cross"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎯 Snap to Focus F", () => { bulbX = vx + f; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("↔ Wide Spread", () => { bulbX = vx + 50; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "oil-coolant",
      tier: "7-12",
      icon: "💧",
      title: "Oil Dipstick & Coolant",
      prompt: "Check the dipstick, change oil & filter, and cool the engine before checking coolant!",
      speech: {
        en: "Pull and wipe the dipstick, drain old oil, spin on a new filter, pour fresh oil, and wait for the radiator to cool.",
        fr: "Tire et essuie la jauge, vidange l'huile, change le filtre, verse de l'huile neuve et laisse refroidir le radiateur.",
        zh: "擦拭并读取机油尺，放掉旧机油，更换机油滤芯，加注新机油，等发动机冷却后再打开水箱盖。",
        yue: "抹乾淨再睇機油尺，放走舊機油，換新機油格，倒新機油，等引擎降溫先打開水箱蓋。",
      },
      biggerIdea: {
        summary: "Fresh motor oil lubricates moving metal at high temperature, while pressurized coolant raises water's boiling point above 100°C—opening a hot cap causes flash boiling.",
        formula: "Dipstick rule: Pull → Wipe → Re-insert → Read\nCoolant safety: Open only when T < 45°C",
        note: "Viscosity grades like 5W-30 balance cold-start flow (5W) with hot film protection (30).",
      },
      mount: (ctx) => mountOilCoolant(wrapCtx(ctx)),
    },
    {
      id: "gear-torque-multiplier",
      tier: "7-12",
      icon: "⚙️",
      title: "Gear Ratios & Torque",
      prompt: "Resize the driven gear teeth to multiply axle torque and climb steep ramps!",
      speech: {
        en: "Drag the driven gear larger or smaller to trade wheel speed for pulling torque.",
        fr: "Agrandis ou réduis le pignon mené pour échanger la vitesse contre la force de traction.",
        zh: "拖动改变从动齿轮齿数，观察转速与输出扭矩之间的乘积权衡。",
        yue: "拉動改變從動齒輪齒數，睇吓轉速同輸出扭力之間嘅權衡。",
      },
      biggerIdea: {
        summary: "A big gear turned by a small gear spins slower, but every tooth pushes with multiplied leverage—just like a wrench with a longer handle.",
        formula: "r = Z_driven / Z_drive,   τ_out = r · τ_in,   ω_out = ω_in / r",
        note: "Power P = τ · ω stays conserved (minus tiny friction), so slower wheels always mean stronger push.",
      },
      mount: (ctx) => mountGearTorque(wrapCtx(ctx)),
    },
    {
      id: "ackermann-turning",
      tier: "7-12",
      icon: "📐",
      title: "Ackermann Turn Geometry",
      prompt: "Drag steering angle δ so inner and outer wheel normals meet cleanly at the turn center!",
      speech: {
        en: "Steer the front tires and watch why the inside wheel turns sharper than the outside wheel.",
        fr: "Braque les roues avant et observe pourquoi la roue intérieure tourne plus court que l'extérieure.",
        zh: "转动前轮角度，理解为什么转向时内侧车轮比外侧车轮转得更急。",
        yue: "扭動前轆角度，明白點解轉彎時內側車胎要轉得比外側更急。",
      },
      biggerIdea: {
        summary: "Because the inside wheel follows a smaller circle than the outside wheel, Ackermann linkage turns it sharper so both wheels roll cleanly without scrubbing rubber.",
        formula: "cot δ_outer − cot δ_inner = w / L",
        note: "Switch to Parallel Steer to see the two wheel lines miss the Turn Center and scrub!",
      },
      mount: (ctx) => mountAckermannTurning(wrapCtx(ctx)),
    },
    {
      id: "friction-circle-rain",
      tier: "7-12",
      icon: "🎯",
      title: "Friction Circle vs Rain",
      prompt: "Drag the traction vector (Fx, Fy) inside the μN grip circle on Dry, Rain, or Ice!",
      speech: {
        en: "Drag the tire force arrow inside the grip circle on dry road, rain, and ice.",
        fr: "Déplace le vecteur de force dans le cercle d'adhérence sur route sèche, mouillée ou verglacée.",
        zh: "在干地、雨天和冰面上拖动轮胎受力矢量，别让它超出摩擦圆边界。",
        yue: "喺乾地、落雨同冰面拖動車胎受力箭咀，唔好超出摩擦圓極限。",
      },
      biggerIdea: {
        summary: "A tire has one shared budget of grip! If you use all your grip for hard braking, none is left over for turning—causing the car to skid straight ahead.",
        formula: "√(F_x² + F_y²) ≤ μ · N",
        note: "Race drivers 'trail brake'—easing off the brake pedal smoothly as they turn into a corner.",
      },
      mount: (ctx) => mountFrictionCircle(wrapCtx(ctx)),
    },
    {
      id: "air-drag-wind-tunnel",
      tier: "7-12",
      icon: "💨",
      title: "Air Drag v² Wind Tunnel",
      prompt: "Crank wind tunnel speed v and compare Boxy Van, Sedan, and Tear-Drop Cd!",
      speech: {
        en: "Speed up the wind tunnel and test how streamlined car shapes slice through air drag.",
        fr: "Augmente la vitesse du vent en soufflerie et compare la traînée de trois carrosseries.",
        zh: "提高风洞风速，对比方正面包车、轿车和流线水滴形车身的风阻差异。",
        yue: "調高風洞風速，比較方正貨車、房車同流線水滴形車身嘅風阻。",
      },
      biggerIdea: {
        summary: "Air resistance grows with the square of speed (v²)—going twice as fast hits 4× the drag force and burns 8× the aerodynamic power!",
        formula: "F_drag = ½ ρ C_d A v²,   P_drag = F_drag · v ∝ v³",
        note: "Sleek teardrop curves keep airflow attached gently behind the car instead of leaving a turbulent wake.",
      },
      mount: (ctx) => mountWindTunnel(wrapCtx(ctx)),
    },
    {
      id: "battery-vs-gas-range",
      tier: "7-12",
      icon: "🔋",
      title: "EV Battery vs Gas Range",
      prompt: "Drag cruise speed and hill grade to compare 88% EV vs 25% Gas energy efficiency!",
      speech: {
        en: "Change highway speed and hill slope to compare electric battery efficiency against a gasoline tank.",
        fr: "Modifie la vitesse et la pente pour comparer le rendement d'une batterie électrique et de l'essence.",
        zh: "改变巡航车速和坡度，对比电动车88%与燃油车25%的能量转化效率。",
        yue: "改變車速同斜度，比較電動車八成八同汽油車兩成半嘅能量效率。",
      },
      biggerIdea: {
        summary: "Gasoline holds huge chemical energy, yet engines lose ~75% as heat! Electric motors convert ~88% of battery electricity straight into wheel motion.",
        formula: "E_wheel = η · E_stored,   η_EV ≈ 0.88 vs η_ICE ≈ 0.25",
        note: "Slowing from 130 km/h to 100 km/h cuts aerodynamic drag energy dramatically for both vehicles.",
      },
      mount: (ctx) => mountBatteryVsGasRange(wrapCtx(ctx)),
    },
    {
      id: "differential-corner-split",
      tier: "7-12",
      icon: "🔀",
      title: "Differential Corner Split",
      prompt: "Tighten corner radius R to see outer wheels spin faster along a longer arc!",
      speech: {
        en: "Make the corner tighter and watch the outer wheel spin faster than the inner wheel.",
        fr: "Resserre le virage et regarde la roue extérieure tourner plus vite que la roue intérieure.",
        zh: "把弯道半径拉小，观察差速器如何让外侧车轮比内侧车轮转得更快。",
        yue: "將彎路半徑縮細，睇吓差速器點樣令外側車轆轉得比內側更快。",
      },
      biggerIdea: {
        summary: "Like runners on an oval track, the outside tire travels a longer path in the same time! Differential gears let left and right wheels turn at different speeds.",
        formula: "ω_outer / ω_inner = (R + w/2) / (R − w/2)",
        note: "Go-karts with solid locked rear axles must lift or hop the inside tire slightly during sharp turns.",
      },
      mount: (ctx) => mountDiffCornerSplit(wrapCtx(ctx)),
    },
    {
      id: "crumple-zone-impulse",
      tier: "7-12",
      icon: "🛡️",
      title: "Crumple Zone Cushion",
      prompt: "Stretch the front crumple zone Δx to cut peak crash G-force by spreading impulse!",
      speech: {
        en: "Stretch the soft front crumple zone and run the crash test to see how extra stopping distance lowers peak G-force.",
        fr: "Allonge la zone de déformation avant et lance le test pour voir l'accélération maximale chuter.",
        zh: "拉长前部吸能溃缩区，运行碰撞测试，看看增加缓冲距离如何大幅降低峰值G值。",
        yue: "拉長車頭潰縮吸能區做撞擊測試，睇吓增加緩衝距離點樣大幅減低衝擊G力。",
      },
      biggerIdea: {
        summary: "Stopping a car in double the distance cuts the average crash force in half! Soft front rails fold smoothly while the steel safety cage stays rigid.",
        formula: "F_avg · Δx = ½ m v²   ⇒   F_avg = ½ m v² / Δx",
        note: "Seatbelts and airbags work together with crumple zones to spread your body's stop time over extra milliseconds.",
      },
      mount: (ctx) => mountCrumpleZone(wrapCtx(ctx)),
    },
    {
      id: "headlight-parabolic-mirror",
      tier: "7-12",
      icon: "🔦",
      title: "Parabolic Headlight Mirror",
      prompt: "Slide the bulb onto focal point F so every reflected ray shoots straight ahead!",
      speech: {
        en: "Slide the headlight bulb onto the focus point to aim every reflected light ray straight down the road.",
        fr: "Glisse l'ampoule au foyer de la parabole pour projeter un faisceau parfaitement parallèle.",
        zh: "把灯泡滑动到抛物面反射镜的焦点F处，让所有反射光线平行向前射出。",
        yue: "將燈膽推去拋物面鏡嘅焦點F，令所有反射光線平行向前射出。",
      },
      biggerIdea: {
        summary: "A parabola has one magic focus spot: every ray leaving Focus F bounces off the curved mirror in a straight, parallel beam down the highway.",
        formula: "x = y² / (4f)  ⇒  Rays from (f, 0) reflect along +x",
        note: "Satellite dishes use the exact same parabola geometry in reverse—capturing parallel radio waves onto one receiver!",
      },
      mount: (ctx) => mountParabolicMirror(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("cars", "u2-forces-geometry", chapters);
})();
