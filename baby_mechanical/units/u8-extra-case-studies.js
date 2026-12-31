/* Unit 8 (Extra Material): Engineering Case Studies, Frontiers & Challenge Labs (9 chapters, isExtra: true). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMechKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout, gearPath } = K;

  // 8.1 (3-6, Extra): Clockwork Swiss Escapement Anchor
  function mountSwissEscapementAnchor(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx, onCleanup } = ctx;
    const root = svg("Swiss anchor escapement clockwork mechanism", "0 0 640 400");
    ctx.stage.append(root);

    let pendLen = 140; // 80 .. 200 px
    let phase = 0;
    let running = true;
    let ticks = 0;
    let lastSide = 1;

    shape(root, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    const escWheel = shape(root, "g", { transform: "translate(320, 185)" });
    const anchorG = shape(root, "g", { transform: "translate(320, 96)" });
    const pendRod = shape(anchorG, "line", { x1: 0, y1: 0, x2: 0, y2: pendLen, stroke: "#475569", "stroke-width": 5, "stroke-linecap": "round" });
    const pendBob = shape(anchorG, "circle", { cx: 0, cy: pendLen, r: 22, fill: "#b45309", stroke: "#0f172a", "stroke-width": 2.5 });
    // Anchor fork arms
    shape(anchorG, "path", { d: "M -62 56 L 0 0 L 62 56", fill: "none", stroke: "#0369a1", "stroke-width": 8, "stroke-linecap": "round", "stroke-linejoin": "round" });
    shape(anchorG, "circle", { cx: 0, cy: 0, r: 9, fill: "#0f172a" });

    shape(escWheel, "path", { d: gearPath(15, 68, 4.2), fill: "#d97706", "fill-opacity": 0.85, stroke: "#0f172a", "stroke-width": 2 });
    shape(escWheel, "circle", { cx: 0, cy: 0, r: 14, fill: "#0f172a" });

    const lenH = handle(root, 495, 220, {
      color: "#b45309", r: 13, hitR: 26, label: "L", pulse: true,
      attrs: { "aria-label": "Slide pendulum bob up or down" },
      onDrag: {
        onMove(_x, py) {
          pendLen = clamp(Math.round(py - 96), 80, 210);
          moveHandle(lenH, 495, 96 + pendLen);
        },
      },
    });

    let wheelAngle = 0;
    let lastT = performance.now();
    let raf = 0;
    const loop = (now) => {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      // Period T ~ sqrt(L)
      const lenM = pendLen / 160;
      const period = 2 * Math.PI * Math.sqrt(lenM / 9.81);
      const omega = (Math.PI * 2) / period;
      if (running) {
        phase += omega * dt;
        const swing = Math.sin(phase);
        const side = swing >= 0 ? 1 : -1;
        if (side !== lastSide) {
          lastSide = side;
          ticks++;
          wheelAngle = (wheelAngle + 12) % 360;
        }
        anchorG.setAttribute("transform", `translate(320, 96) rotate(${(swing * 18).toFixed(1)})`);
        escWheel.setAttribute("transform", `translate(320, 185) rotate(${wheelAngle.toFixed(1)})`);
        pendRod.setAttribute("y2", pendLen);
        pendBob.setAttribute("cy", pendLen);
      }

      const bpm = 60 / (period * 0.5);
      addReadout(ctx, [
        ["Pendulum Length L", `${(lenM * 100).toFixed(0)} cm`],
        ["Tick Period T", `${period.toFixed(2)} s`, "var(--mech-svg-blue)"],
        ["Tick-Tock Rate", `${bpm.toFixed(0)} beats/min`, "var(--mech-svg-amber)"],
        ["Wheel Steps", `${ticks} teeth`],
      ]);
      ctx.status(Math.abs(bpm - 60) < 4 ? "🕰️ Spot on! 1 tick per second (60 BPM)!" : `🕰️ Shorten L to tick faster, lengthen L to slow down (${bpm.toFixed(0)} BPM)`, Math.abs(bpm - 60) < 4 ? "good" : "");
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    ctrlRow(ctx, [
      btn("1-Second Tick (25 cm)", () => { pendLen = 200; sfx.chime(); moveHandle(lenH, 495, 96 + pendLen); }, { primary: true }),
      btn("Fast Tick (12 cm)", () => { pendLen = 90; sfx.pop(); moveHandle(lenH, 495, 96 + pendLen); }),
    ]);
    moveHandle(lenH, 495, 96 + pendLen);
  }

  // 8.2 (7-12, Extra): Jet-Engine Turbofan Bypass & Turbine Blade Cooling
  function mountTurbofanBypassCooling(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("High-bypass turbofan and film-cooled turbine blades", "0 0 640 400");
    ctx.stage.append(root);

    let bpr = 8.0; // Bypass ratio 1 .. 12
    let bleedPct = 10; // Cooling air bleed 0 .. 20%

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const bprH = handle(hLayer, 260, 120, {
      color: "#0369a1", r: 15, hitR: 28, label: "BPR", pulse: true,
      attrs: { "aria-label": "Drag turbofan bypass ratio" },
      onDrag: { onMove(px) { bpr = clamp(lerp(1.0, 12.0, (px - 120) / 340), 1.0, 12.0); render(); } },
    });
    const coolH = handle(hLayer, 360, 290, {
      color: "#047857", r: 13, hitR: 26, label: "❄",
      attrs: { "aria-label": "Drag turbine film-cooling bleed air" },
      onDrag: { onMove(px) { bleedPct = clamp(Math.round(lerp(0, 20, (px - 140) / 360)), 0, 20); render(); } },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Fan cowl sized by BPR
      const fanR = lerp(42, 92, (bpr - 1) / 11);
      shape(scene, "rect", { x: 96, y: 144 - fanR, width: 320, height: fanR * 2, rx: 24, fill: "var(--mech-sky)", "fill-opacity": 0.28, stroke: "#475569", "stroke-width": 3 });
      // Hot core
      shape(scene, "rect", { x: 140, y: 112, width: 256, height: 64, rx: 14, fill: "#b45309", "fill-opacity": 0.35, stroke: "#78350f", "stroke-width": 2.5 });
      shape(scene, "text", { x: 268, y: 149, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `Core + ${bpr.toFixed(1)}:1 Bypass Fan`);

      // Thrust & blade temperature physics
      const bladeTempC = 1480 - bleedPct * 26; // Ni-superalloy melts/creeps > 1280 C
      const thrustKN = 80 + bpr * 14 - bleedPct * 0.9;
      const fuelBurn = 1.0 - 0.032 * bpr + bleedPct * 0.004;
      const melt = bladeTempC > 1280;

      // Cooling meter bar
      shape(scene, "rect", { x: 100, y: 274, width: 440, height: 34, rx: 10, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "line", { x1: 140, y1: 291, x2: 500, y2: 291, stroke: "var(--mech-svg-axis)", "stroke-width": 4 });
      moveHandle(bprH, 120 + ((bpr - 1) / 11) * 340, 144 - fanR);
      moveHandle(coolH, 140 + (bleedPct / 20) * 360, 291);

      callout(ctx, scene, 320, 340, `Blade Temp = ${bladeTempC}°C (Limit 1280°C) · Thrust = ${thrustKN.toFixed(0)} kN`, {
        stroke: melt ? "var(--mech-svg-coral)" : "var(--mech-svg-green)", fontSize: 12,
      });

      addReadout(ctx, [
        ["Bypass Ratio", `${bpr.toFixed(1)} : 1`],
        ["Cooling Bleed", `${bleedPct}% compressor air`],
        ["Blade Temp", `${bladeTempC}°C`, melt ? "var(--mech-svg-coral)" : "var(--mech-svg-green)"],
        ["Thrust / Fuel", `${thrustKN.toFixed(0)} kN (${(fuelBurn * 100).toFixed(0)}% SFC)`, "var(--mech-svg-blue)"],
      ]);
      ctx.status(melt ? `🔥 ${bladeTempC}°C > 1280°C! Add film-cooling air!` : `✈️ Cool blades (${bladeTempC}°C) & quiet high-bypass thrust!`, melt ? "danger" : "good");
    }

    ctrlRow(ctx, [
      btn("Modern Airliner (10:1, 12%)", () => { bpr = 10; bleedPct = 12; sfx.chime(); render(); }, { primary: true }),
      btn("Fighter Jet (1.5:1, 14%)", () => { bpr = 1.5; bleedPct = 14; sfx.pop(); render(); }),
    ]);
    render();
  }

  // 8.3 (HS, Extra): Formula-1 Front-Wing Ground Effect & Downforce
  function mountF1FrontWingGroundEffect(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Formula 1 front wing ground effect downforce", "0 0 640 400");
    ctx.stage.append(root);

    let rideHeightMm = 28; // 5 .. 80 mm

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const hH = handle(hLayer, 200, 170, {
      color: "#be123c", r: 13, hitR: 26, label: "h", pulse: true,
      attrs: { "aria-label": "Lower or raise F1 front wing ride height" },
      onDrag: { onMove(_x, py) { rideHeightMm = clamp(Math.round(lerp(80, 5, (py - 90) / 110)), 5, 80); render(); } },
    });

    function downforceKN(h) {
      // Ground effect Venturi suction climbs as 1/h until viscous boundary choke below 14 mm
      const stallFactor = h < 14 ? Math.pow(h / 14, 1.6) : 1.0;
      return clamp((14 / (h * 0.08 + 0.7)) * stallFactor, 1.2, 16.5);
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Asphalt track & inverted wing
      shape(scene, "rect", { x: 56, y: 205, width: 250, height: 20, rx: 4, fill: "#334155" });
      const hPx = lerp(6, 72, (rideHeightMm - 5) / 75);
      const wingY = 205 - hPx;
      const stalled = rideHeightMm < 14;
      shape(scene, "path", {
        d: `M 76 ${wingY - 22} Q 180 ${wingY + 6} 276 ${wingY - 34} L 276 ${wingY - 20} Q 170 ${wingY + 18} 76 ${wingY - 12} Z`,
        fill: stalled ? "#be123c" : "#0369a1", stroke: "#0f172a", "stroke-width": 2,
      });
      moveHandle(hH, 180, wingY - 14);

      const df = downforceKN(rideHeightMm);
      drawArrow(ctx, scene, 180, wingY - 72, 180, wingY - 24, "#047857", { width: 4.5 });

      // Right: Downforce vs Ride Height plot
      const ox = 336, oy = 332, pw = 250, ph = 250;
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 360, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Ride Height h (5 → 80 mm)");

      const toX = (h) => ox + ((h - 5) / 75) * pw;
      const toY = (d) => oy - clamp((d / 12) * ph, 0, ph);
      const pts = [];
      for (let i = 0; i <= 50; i++) {
        const h = lerp(5, 80, i / 50);
        pts.push([toX(h), toY(downforceKN(h))]);
      }
      shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3.5 });
      shape(scene, "circle", { cx: toX(rideHeightMm), cy: toY(df), r: 6.5, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });

      addReadout(ctx, [
        ["Ride Height h", `${rideHeightMm} mm`],
        ["Downforce", `${df.toFixed(1)} kN`, stalled ? "var(--mech-svg-coral)" : "var(--mech-svg-green)"],
        ["Underwing Flow", stalled ? "CHOKED STALL!" : "Venturi Suction Peak"],
      ]);
      ctx.status(stalled ? "💥 Porpoising / Choked Stall (h < 14 mm)! Raise wing slightly!" : `🏎️ h = ${rideHeightMm} mm → ${df.toFixed(1)} kN Ground-Effect Downforce!`, stalled ? "danger" : "good");
    }

    ctrlRow(ctx, [
      btn("Sweet Spot (16 mm)", () => { rideHeightMm = 16; sfx.chime(); render(); }, { primary: true }),
      btn("Too Low (6 mm)", () => { rideHeightMm = 6; sfx.boing(); render(); }),
    ]);
    render();
  }

  // 8.4 (HS, Extra Challenge Lab): Lighten a Cantilever I-Beam by 40% while keeping stress <= yield
  function mountChallengeLightenIBeam(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Challenge Lab: Optimize cantilever I-beam cross section", "0 0 640 400");
    ctx.stage.append(root);

    // Baseline solid/heavy I-beam: H=140 mm, bf=120 mm, tf=22 mm, tw=18 mm
    // Area0 = 2*(120*22) + (140-44)*18 = 5280 + 1728 = 7008 mm^2
    const AREA0 = 7008;
    const M_MOMENT = 24e6; // N·mm (24 kN·m)
    const SIG_Y = 250; // MPa yield limit

    let H = 140; // 100 .. 220 mm
    let bf = 120; // 60 .. 160 mm
    let tw = 18; // 6 .. 24 mm
    const tf = 11; // flange thickness (halved to help hit 40% lightening via tall web!)
    let won = false;

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const hHeight = handle(hLayer, 200, 90, {
      color: "#0369a1", r: 12, hitR: 25, label: "H", pulse: true,
      attrs: { "aria-label": "Drag I-beam total height H" },
      onDrag: { onMove(_x, py) { H = clamp(Math.round(lerp(220, 100, (py - 56) / 110)), 100, 220); render(); } },
    });
    const hWidth = handle(hLayer, 270, 180, {
      color: "#047857", r: 12, hitR: 25, label: "b",
      attrs: { "aria-label": "Drag I-beam flange width bf" },
      onDrag: { onMove(px) { bf = clamp(Math.round(lerp(50, 160, (px - 225) / 80)), 50, 160); render(); } },
    });
    const hWeb = handle(hLayer, 210, 205, {
      color: "#b45309", r: 11, hitR: 24, label: "tw",
      attrs: { "aria-label": "Drag I-beam web thickness tw" },
      onDrag: { onMove(px) { tw = clamp(Math.round(lerp(6, 26, (px - 188) / 40)), 6, 26); render(); } },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      const hw = Math.max(10, H - 2 * tf);
      const area = 2 * bf * tf + hw * tw;
      const massPct = (area / AREA0) * 100;
      const massSaved = 100 - massPct;

      // Second moment of area I = (bf * H^3 - (bf - tw) * hw^3) / 12
      const Ixx = (bf * Math.pow(H, 3) - Math.max(0, bf - tw) * Math.pow(hw, 3)) / 12;
      const sigMax = (M_MOMENT * (H / 2)) / Math.max(1, Ixx);

      const passMass = massPct <= 60.0;
      const passStress = sigMax <= SIG_Y;
      const pass = passMass && passStress;
      if (pass && !won) { won = true; sfx.win(); }
      else if (!pass) { won = false; }

      // Draw I-beam cross section centered at (185, 200)
      const cx = 185, cy = 200, sc = 1.15;
      const hPx = H * sc, bPx = bf * sc, tfPx = tf * sc, twPx = tw * sc;
      const col = pass ? "#047857" : passStress ? "#0369a1" : "#be123c";
      shape(scene, "rect", { x: cx - bPx / 2, y: cy - hPx / 2, width: bPx, height: tfPx, rx: 3, fill: col, stroke: "#0f172a", "stroke-width": 2 });
      shape(scene, "rect", { x: cx - bPx / 2, y: cy + hPx / 2 - tfPx, width: bPx, height: tfPx, rx: 3, fill: col, stroke: "#0f172a", "stroke-width": 2 });
      shape(scene, "rect", { x: cx - twPx / 2, y: cy - hPx / 2 + tfPx, width: twPx, height: hPx - 2 * tfPx, fill: col, stroke: "#0f172a", "stroke-width": 2 });

      moveHandle(hHeight, cx, cy - hPx / 2);
      moveHandle(hWidth, cx + bPx / 2, cy - hPx / 2 + tfPx / 2);
      moveHandle(hWeb, cx + twPx / 2, cy + 16);

      // Right: Target Challenge Bars
      shape(scene, "rect", { x: 344, y: 48, width: 260, height: 300, rx: 14, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "text", { x: 474, y: 74, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Challenge Targets");

      // Mass bar
      shape(scene, "text", { x: 362, y: 112, "font-size": 11.5, "font-weight": 800 }, `Mass: ${massPct.toFixed(0)}% (Goal ≤ 60%)`);
      shape(scene, "rect", { x: 362, y: 122, width: 224, height: 24, rx: 6, fill: "#cbd5e1" });
      shape(scene, "rect", { x: 362, y: 122, width: clamp((massPct / 100) * 224, 6, 224), height: 24, rx: 6, fill: passMass ? "#047857" : "#d97706" });
      shape(scene, "line", { x1: 362 + 0.6 * 224, y1: 116, x2: 362 + 0.6 * 224, y2: 152, stroke: "#0f172a", "stroke-width": 2.5 });

      // Stress bar
      shape(scene, "text", { x: 362, y: 204, "font-size": 11.5, "font-weight": 800 }, `Stress: ${sigMax.toFixed(0)} MPa (Goal ≤ ${SIG_Y})`);
      shape(scene, "rect", { x: 362, y: 214, width: 224, height: 24, rx: 6, fill: "#cbd5e1" });
      shape(scene, "rect", { x: 362, y: 214, width: clamp((sigMax / 400) * 224, 6, 224), height: 24, rx: 6, fill: passStress ? "#047857" : "#be123c" });
      shape(scene, "line", { x1: 362 + (250 / 400) * 224, y1: 208, x2: 362 + (250 / 400) * 224, y2: 244, stroke: "#0f172a", "stroke-width": 2.5 });

      callout(ctx, scene, 474, 304, pass ? "🏆 CHALLENGE PASSED!" : "Make beam taller + thinner web!", {
        stroke: pass ? "var(--mech-svg-green)" : "var(--mech-svg-amber)", fontSize: 12,
      });

      addReadout(ctx, [
        ["Dimensions", `H=${H}, b=${bf}, tw=${tw} mm`],
        ["Mass Saved", `${massSaved.toFixed(0)}% (Mass ${massPct.toFixed(0)}%)`, passMass ? "var(--mech-svg-green)" : "var(--mech-svg-amber)"],
        ["Max Stress σ", `${sigMax.toFixed(0)} / ${SIG_Y} MPa`, passStress ? "var(--mech-svg-green)" : "var(--mech-svg-coral)"],
        ["Challenge", pass ? "PASSED! (≥40% lighter & safe)" : "Keep Optimizing"],
      ]);
      ctx.status(pass ? `🏆 Victory! Lightened by ${massSaved.toFixed(0)}% with σ = ${sigMax.toFixed(0)} MPa ≤ 250 MPa!` : `🏆 Drag H taller & trim web/flanges until Mass ≤ 60% & σ ≤ 250 MPa`, pass ? "good" : "warn");
    }

    ctrlRow(ctx, [
      btn("Baseline Heavy", () => { H = 140; bf = 120; tw = 18; sfx.pop(); render(); }),
      btn("Tall Thin-Web Solution", () => { H = 198; bf = 94; tw = 8; sfx.chime(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 8.5 (UG, Extra): SpaceX Grid-Fin Supersonic Aerodynamic Drag
  function mountSpacexGridFinAerodynamics(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("SpaceX titanium grid fin supersonic aerodynamic curve", "0 0 640 400");
    ctx.stage.append(root);

    let mach = 1.4; // 0.3 .. 4.0
    let tiltDeg = 14; // -25 .. +25

    const ox = 86, oy = 330, pw = 486, ph = 188;
    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const machH = handle(hLayer, 260, 330, {
      color: "#0369a1", r: 13, hitR: 26, label: "M", pulse: true,
      attrs: { "aria-label": "Drag booster descent Mach number" },
      onDrag: { onMove(px) { mach = clamp(lerp(0.3, 4.0, (px - ox) / pw), 0.3, 4.0); render(); } },
    });
    const tiltH = handle(hLayer, 185, 86, {
      color: "#be123c", r: 12, hitR: 25, label: "δ",
      attrs: { "aria-label": "Drag grid fin steering deflection angle" },
      onDrag: { onMove(_x, py) { tiltDeg = clamp(Math.round(lerp(24, -24, (py - 46) / 76)), -24, 24); render(); } },
    });

    function dragCoeff(M) {
      // Transonic shock choking inside grid cells peaks C_D near M = 1.05
      const transonicBump = 1.35 * Math.exp(-Math.pow((M - 1.05) / 0.32, 2));
      return 0.55 + transonicBump + 0.12 * Math.min(M, 2.5);
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Top: Titanium waffle grid fin
      const finG = shape(scene, "g", { transform: `translate(185, 84) rotate(${tiltDeg})` });
      shape(finG, "rect", { x: -58, y: -26, width: 116, height: 52, rx: 6, fill: "var(--mech-sky)", "fill-opacity": 0.35, stroke: "#334155", "stroke-width": 3 });
      for (let gx = -42; gx <= 42; gx += 21) shape(finG, "line", { x1: gx, y1: -26, x2: gx, y2: 26, stroke: "#475569", "stroke-width": 2 });
      shape(finG, "line", { x1: -58, y1: 0, x2: 58, y2: 0, stroke: "#475569", "stroke-width": 2 });
      moveHandle(tiltH, 260, lerp(46, 122, (24 - tiltDeg) / 48));

      // Shock wave bow if M >= 1
      if (mach >= 1.0) {
        const ang = Math.asin(1 / mach);
        const dx = 75, dy = Math.tan(ang) * dx;
        shape(scene, "polyline", { points: `${390 + dx},${84 - dy} 390,84 ${390 + dx},${84 + dy}`, fill: "none", stroke: "#be123c", "stroke-width": 3, "stroke-dasharray": "5 3" });
        shape(scene, "text", { x: 465, y: 88, "font-size": 12, "font-weight": 800, fill: "var(--mech-svg-coral)" }, `Mach Cone μ=${((ang * 180) / Math.PI).toFixed(0)}°`);
      }

      // Bottom C_D vs Mach curve
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 360, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Mach Number M (0.3 → 4.0)");

      const toX = (m) => ox + ((m - 0.3) / 3.7) * pw;
      const toY = (cd) => oy - clamp((cd / 2.4) * ph, 0, ph);
      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const m = lerp(0.3, 4.0, i / 60);
        pts.push([toX(m), toY(dragCoeff(m))]);
      }
      shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3.5 });

      const cdCur = dragCoeff(mach);
      const steerForce = cdCur * Math.sin((tiltDeg * Math.PI) / 180) * mach * 18;
      shape(scene, "circle", { cx: toX(mach), cy: toY(cdCur), r: 6.5, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });
      moveHandle(machH, toX(mach), oy);

      addReadout(ctx, [
        ["Descent Mach M", mach.toFixed(2)],
        ["Fin Tilt δ", `${tiltDeg}°`],
        ["Drag Coeff C_D", cdCur.toFixed(2), mach > 0.9 && mach < 1.25 ? "var(--mech-svg-coral)" : "var(--mech-svg-blue)"],
        ["Control Torque", `${steerForce.toFixed(1)} kN·m`],
      ]);
      ctx.status(mach > 0.9 && mach < 1.25 ? "🔥 Transonic Cell Choking Peak C_D near Mach 1!" : `🚀 Mach ${mach.toFixed(2)} · Titanium Grid Fin Steering ${steerForce.toFixed(1)} kN·m`, mach > 0.9 && mach < 1.25 ? "warn" : "good");
    }

    ctrlRow(ctx, [
      btn("Hypersonic Reentry (M=3.5)", () => { mach = 3.5; sfx.pop(); render(); }),
      btn("Transonic Peak (M=1.05)", () => { mach = 1.05; sfx.boing(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 8.6 (UG, Extra): Origami Compliant Bistable Flexure
  function mountOrigamiCompliantFlexure(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Bistable origami compliant flexure mechanism", "0 0 640 400");
    ctx.stage.append(root);

    let yPos = -0.82; // -1.1 .. +1.1 normalized bistable displacement

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const actH = handle(hLayer, 175, 110, {
      color: "#6d28d9", r: 13, hitR: 26, label: "↕", pulse: true,
      attrs: { "aria-label": "Snap compliant origami flexure up or down" },
      onDrag: {
        onMove(_x, py) {
          yPos = clamp(lerp(-1.15, 1.15, (py - 84) / 210), -1.15, 1.15);
          render();
        },
      },
    });

    function potentialU(y) {
      // Double-well elastic buckling potential U(y) = (1 - y^2)^2 + 0.12*y^2
      return Math.pow(1 - y * y, 2);
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Left: Compliant V-hinge flexure
      const py = lerp(84, 294, (yPos + 1.15) / 2.3);
      const midY = 189;
      shape(scene, "rect", { x: 56, y: midY - 22, width: 22, height: 44, rx: 4, fill: "#475569" });
      shape(scene, "rect", { x: 266, y: midY - 22, width: 22, height: 44, rx: 4, fill: "#475569" });
      shape(scene, "polyline", { points: `78,${midY} 172,${py} 266,${midY}`, fill: "none", stroke: "#0369a1", "stroke-width": 8, "stroke-linecap": "round", "stroke-linejoin": "round" });
      moveHandle(actH, 172, py);

      // Right: Double-well strain energy landscape U(y)
      const ox = 336, oy = 330, pw = 250, ph = 240;
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 360, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Flexure State y (−1 ← 0 → +1)");

      const toX = (y) => ox + ((y + 1.2) / 2.4) * pw;
      const toY = (u) => oy - clamp((u / 1.4) * ph, 0, ph);
      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const y = lerp(-1.2, 1.2, i / 60);
        pts.push([toX(y), toY(potentialU(y))]);
      }
      shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--mech-svg-violet)", "stroke-width": 3.5 });

      const uCur = potentialU(yPos);
      shape(scene, "circle", { cx: toX(yPos), cy: toY(uCur), r: 6.5, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });

      const stateName = Math.abs(yPos) < 0.35 ? "Unstable Snap Barrier!" : yPos < 0 ? "Stable Well A (Up)" : "Stable Well B (Down)";
      addReadout(ctx, [
        ["Displacement y", yPos.toFixed(2)],
        ["Strain Energy U", `${uCur.toFixed(2)} mJ`, "var(--mech-svg-violet)"],
        ["Equilibrium", stateName, Math.abs(yPos) < 0.35 ? "var(--mech-svg-coral)" : "var(--mech-svg-green)"],
      ]);
      ctx.status(`🦢 ${stateName} · Zero-power latch at y = ±1!`, Math.abs(yPos) < 0.35 ? "warn" : "good");
    }

    ctrlRow(ctx, [
      btn("Snap Up (y=−1)", () => { yPos = -1.0; sfx.boing(); render(); }, { primary: true }),
      btn("Snap Down (y=+1)", () => { yPos = 1.0; sfx.boing(); render(); }),
    ]);
    render();
  }

  // 8.7 (MS, Extra): Wind-Turbine Blade Betz 16/27 Limit
  function mountWindTurbineBetzLimit(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Actuator disk streamtube and Betz 16/27 limit", "0 0 640 400");
    ctx.stage.append(root);

    let a = 0.333; // axial induction factor 0.0 .. 0.49

    const ox = 86, oy = 336, pw = 480, ph = 148;
    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const aH = handle(hLayer, 320, 336, {
      color: "#047857", r: 13, hitR: 26, label: "a", pulse: true,
      attrs: { "aria-label": "Drag axial induction factor a" },
      onDrag: { onMove(px) { a = clamp(lerp(0.02, 0.49, (px - ox) / pw), 0.02, 0.49); render(); } },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Top actuator disk expanding streamtube: r1 = sqrt(1-a), r_disk = 1, r2 = sqrt((1-a)/(1-2a))
      const rDisk = 44;
      const rIn = rDisk * Math.sqrt(1 - a);
      const rOut = clamp(rDisk * Math.sqrt((1 - a) / Math.max(0.08, 1 - 2 * a)), rDisk, 82);
      const yMid = 104;
      shape(scene, "path", {
        d: `M 90 ${yMid - rIn} C 200 ${yMid - rIn}, 240 ${yMid - rDisk}, 310 ${yMid - rDisk} C 380 ${yMid - rDisk}, 430 ${yMid - rOut}, 550 ${yMid - rOut} L 550 ${yMid + rOut} C 430 ${yMid + rOut}, 380 ${yMid + rDisk}, 310 ${yMid + rDisk} C 240 ${yMid + rDisk}, 200 ${yMid + rIn}, 90 ${yMid + rIn} Z`,
        fill: "var(--mech-sky)", "fill-opacity": 0.35, stroke: "var(--mech-svg-blue)", "stroke-width": 2.5,
      });
      shape(scene, "line", { x1: 310, y1: yMid - rDisk - 6, x2: 310, y2: yMid + rDisk + 6, stroke: "#be123c", "stroke-width": 6, "stroke-linecap": "round" });

      // Cp = 4 a (1 - a)^2 plot
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 364, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Axial Induction Factor a (0 → 0.5)");

      const toX = (aa) => ox + (aa / 0.5) * pw;
      const toY = (cp) => oy - clamp((cp / 0.7) * ph, 0, ph);
      const pts = [];
      for (let i = 0; i <= 50; i++) {
        const aa = lerp(0, 0.5, i / 50);
        pts.push([toX(aa), toY(4 * aa * Math.pow(1 - aa, 2))]);
      }
      shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--mech-svg-green)", "stroke-width": 3.5 });

      const cp = 4 * a * Math.pow(1 - a, 2);
      const ct = 4 * a * (1 - a);
      shape(scene, "circle", { cx: toX(a), cy: toY(cp), r: 6.5, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });
      moveHandle(aH, toX(a), oy);

      const nearBetz = Math.abs(a - 1 / 3) < 0.025;
      addReadout(ctx, [
        ["Induction Factor a", a.toFixed(3)],
        ["Power Coeff C_p", `${(cp * 100).toFixed(2)}% (Max 59.26%)`, nearBetz ? "var(--mech-svg-green)" : "var(--mech-svg-blue)"],
        ["Thrust Coeff C_T", ct.toFixed(2)],
        ["Wake Speed v₂/v₁", `${(1 - 2 * a).toFixed(2)}×`],
      ]);
      ctx.status(nearBetz ? "🌬️ Exact Betz Optimum a = ⅓ → C_p = 16/27 = 59.26%!" : `🌬️ a = ${a.toFixed(2)} → C_p = ${(cp * 100).toFixed(1)}% (Peak at a = ⅓)`, nearBetz ? "good" : "");
    }

    ctrlRow(ctx, [
      btn("Betz Optimum (a = ⅓)", () => { a = 1 / 3; sfx.win(); render(); }, { primary: true }),
      btn("Over-Braked (a = 0.46)", () => { a = 0.46; sfx.pop(); render(); }),
    ]);
    render();
  }

  // 8.8 (MS, Extra): Watchmaker Involute Gear Tooth Undercutting
  function mountInvoluteGearUndercutting(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx } = ctx;
    const root = svg("Involute gear tooth undercutting vs pressure angle", "0 0 640 400");
    ctx.stage.append(root);

    let nTeeth = 14; // 8 .. 32
    let phiDeg = 20; // 14.5, 20, 25

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const nH = handle(hLayer, 260, 342, {
      color: "#0369a1", r: 13, hitR: 26, label: "N", pulse: true,
      attrs: { "aria-label": "Drag pinion tooth count N" },
      onDrag: { onMove(px) { nTeeth = clamp(Math.round(lerp(8, 32, (px - 100) / 440)), 8, 32); render(); } },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      const phiRad = (phiDeg * Math.PI) / 180;
      const nMin = 2 / Math.pow(Math.sin(phiRad), 2);
      const undercut = nTeeth < nMin;

      // Zoomed involute tooth & base circle
      const cx = 320, cy = 225, rPitch = 110;
      const rBase = rPitch * Math.cos(phiRad);
      const rDed = rPitch * (1 - 2.5 / nTeeth); // dedendum shrinks sharply when N is small!

      shape(scene, "circle", { cx, cy, r: rPitch, fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      shape(scene, "circle", { cx, cy, r: rBase, fill: "none", stroke: "var(--mech-svg-green)", "stroke-width": 2.5 });
      shape(scene, "circle", { cx, cy, r: Math.max(24, rDed), fill: "none", stroke: undercut ? "var(--mech-svg-coral)" : "var(--mech-svg-amber)", "stroke-width": 2.5 });

      // Tooth silhouette highlighting root neck pinch when undercut
      const pinch = undercut ? clamp((nMin - nTeeth) * 1.4, 2, 16) : 0;
      const baseRootY = cy - Math.max(24, rDed);
      const pitchY = cy - rPitch;
      const tipY = cy - rPitch - 28;
      shape(scene, "path", {
        d: `M ${cx - 46} ${baseRootY} L ${cx - 32 + pinch} ${cy - rBase} Q ${cx - 26} ${pitchY} ${cx - 12} ${tipY} L ${cx + 12} ${tipY} Q ${cx + 26} ${pitchY} ${cx + 32 - pinch} ${cy - rBase} L ${cx + 46} ${baseRootY} Z`,
        fill: undercut ? "#be123c" : "#0369a1", "fill-opacity": 0.25, stroke: undercut ? "var(--mech-svg-coral)" : "var(--mech-svg-blue)", "stroke-width": 3,
      });

      shape(scene, "line", { x1: 100, y1: 342, x2: 540, y2: 342, stroke: "var(--mech-svg-axis)", "stroke-width": 4 });
      moveHandle(nH, lerp(100, 540, (nTeeth - 8) / 24), 342);

      callout(ctx, scene, 320, 48, `N = ${nTeeth}T vs N_min = ${Math.ceil(nMin)}T (φ = ${phiDeg}°)`, {
        stroke: undercut ? "var(--mech-svg-coral)" : "var(--mech-svg-green)", fontSize: 12.5,
      });

      addReadout(ctx, [
        ["Pinion Teeth N", `${nTeeth}T`],
        ["Pressure Angle φ", `${phiDeg}°`],
        ["Min Safe Teeth", `${Math.ceil(nMin)}T (2/sin²φ)`, "var(--mech-svg-green)"],
        ["Tooth Root", undercut ? "UNDERCUT WEAKENED!" : "Clean Involute"],
      ]);
      ctx.status(undercut ? `⚠️ UNDERCUT! ${nTeeth}T < ${Math.ceil(nMin)}T weakens tooth root!` : `⌚ Clean Involute! ${nTeeth}T ≥ ${Math.ceil(nMin)}T`, undercut ? "danger" : "good");
    }

    ctrlRow(ctx, [
      chipGroup(
        [
          { value: "14.5", label: "φ = 14.5° (N_min=32)" },
          { value: "20", label: "φ = 20° (N_min=18)" },
          { value: "25", label: "φ = 25° (N_min=12)" },
        ],
        "20",
        (v) => { phiDeg = Number(v); sfx.pop(); render(); },
      ),
    ]);
    render();
  }

  // 8.9 (PhD, Extra): Deep-Sea Alvin Titanium Sphere Buckling
  function mountAlvinSphereBuckling(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Deep-sea Alvin titanium sphere hull buckling and yield", "0 0 640 400");
    ctx.stage.append(root);

    let depthM = 4500; // 500 .. 11000 m
    let tOverR = 0.052; // 0.015 .. 0.090 (R = 1.05 m, t = 55 mm)
    const E_Ti = 114000; // MPa
    const nu = 0.33;
    const sigY = 830; // Ti-6Al-4V ELI yield MPa

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const depH = handle(hLayer, 214, 200, {
      color: "#0369a1", r: 13, hitR: 26, label: "D", pulse: true,
      attrs: { "aria-label": "Drag ocean dive depth" },
      onDrag: { onMove(_x, py) { depthM = clamp(Math.round(lerp(500, 11000, (py - 60) / 270)), 500, 11000); render(); } },
    });
    const thickH = handle(hLayer, 420, 336, {
      color: "#b45309", r: 15, hitR: 28, label: "t/R",
      attrs: { "aria-label": "Drag titanium hull thickness ratio t/R" },
      onDrag: { onMove(px) { tOverR = clamp(lerp(0.015, 0.09, (px - 280) / 280), 0.015, 0.09); render(); } },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Ocean pressure P = rho * g * depth (MPa), seawater rho = 1025 kg/m^3
      const pExtMPa = (1025 * 9.81 * depthM) / 1e6;
      // Zoelly-Timoshenko critical elastic buckling with NASA knockdown factor 0.65 for real spheres
      const pBuckleIdeal = (2 * E_Ti * tOverR * tOverR) / Math.sqrt(3 * (1 - nu * nu));
      const pBuckleKnock = 0.65 * pBuckleIdeal;
      // Membrane compressive stress sigma_m = P * R / (2 * t)
      const sigMem = pExtMPa / (2 * tOverR);

      const failBuckle = pExtMPa >= pBuckleKnock;
      const failYield = sigMem >= sigY;
      const imploded = failBuckle || failYield;

      // Left: Ocean depth column + Alvin sphere (handle offset to right side so Alvin label stays clear)
      shape(scene, "rect", { x: 48, y: 46, width: 204, height: 304, rx: 14, fill: "#0c4a6e" });
      const sy = lerp(60, 330, (depthM - 500) / 10500);
      const wallPx = clamp(tOverR * 220, 4, 22);
      shape(scene, "line", { x1: 184, y1: sy, x2: 214, y2: sy, stroke: "#bae6fd", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
      shape(scene, "circle", { cx: 142, cy: sy, r: 40, fill: imploded ? "#be123c" : "#cbd5e1", stroke: "#ffffff", "stroke-width": wallPx });
      shape(scene, "text", { x: 142, y: sy + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a" }, imploded ? "💥" : "Alvin");
      moveHandle(depH, 214, sy);

      // Right: Pressure vs Depth / Thickness margin bars
      shape(scene, "rect", { x: 274, y: 46, width: 318, height: 304, rx: 14, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "text", { x: 433, y: 74, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Titanium Hull Margins (MPa)");

      const maxP = 220;
      const bExt = clamp((pExtMPa / maxP) * 240, 6, 240);
      const bBuck = clamp((pBuckleKnock / maxP) * 240, 6, 240);
      const pYieldMax = 2 * tOverR * sigY;
      const bYld = clamp((pYieldMax / maxP) * 240, 6, 240);

      shape(scene, "text", { x: 294, y: 112, "font-size": 12, "font-weight": 800 }, `Ocean P_ext: ${pExtMPa.toFixed(1)} MPa`);
      shape(scene, "rect", { x: 294, y: 120, width: bExt, height: 22, rx: 6, fill: imploded ? "#be123c" : "#0369a1" });

      shape(scene, "text", { x: 294, y: 178, "font-size": 12, "font-weight": 800 }, `Shell Buckling P_cr: ${pBuckleKnock.toFixed(1)} MPa`);
      shape(scene, "rect", { x: 294, y: 186, width: bBuck, height: 22, rx: 6, fill: "#047857" });

      shape(scene, "text", { x: 294, y: 244, "font-size": 12, "font-weight": 800 }, `Yield Limit P_y: ${pYieldMax.toFixed(1)} MPa`);
      shape(scene, "rect", { x: 294, y: 252, width: bYld, height: 22, rx: 6, fill: "#b45309" });

      shape(scene, "line", { x1: 280, y1: 336, x2: 560, y2: 336, stroke: "var(--mech-svg-axis)", "stroke-width": 4 });
      moveHandle(thickH, lerp(280, 560, (tOverR - 0.015) / 0.075), 336);

      addReadout(ctx, [
        ["Ocean Depth", `${depthM.toLocaleString()} m (${pExtMPa.toFixed(1)} MPa)`],
        ["Hull Ratio t/R", `${(tOverR * 100).toFixed(1)}% (${(tOverR * 1050).toFixed(0)} mm)`],
        ["Buckling P_cr", `${pBuckleKnock.toFixed(1)} MPa`, failBuckle ? "var(--mech-svg-coral)" : "var(--mech-svg-green)"],
        ["Hull Stress σ", `${sigMem.toFixed(0)} / ${sigY} MPa`, failYield ? "var(--mech-svg-coral)" : "var(--mech-svg-blue)"],
      ]);
      ctx.status(imploded ? `💥 IMPLOSION! (${failBuckle ? "Shell Buckled" : "Yielded"}) — Increase t/R!` : `🌊 Safe at ${depthM.toLocaleString()} m · Safety Factor ${(Math.min(pBuckleKnock, pYieldMax) / pExtMPa).toFixed(2)}×`, imploded ? "danger" : "good");
    }

    ctrlRow(ctx, [
      btn("Alvin 6,500 m Spec", () => { depthM = 6500; tOverR = 0.068; sfx.chime(); render(); }, { primary: true }),
      btn("Mariana 10,900 m", () => { depthM = 10900; tOverR = 0.088; sfx.pop(); render(); }),
    ]);
    render();
  }

  S.registerUnit("mechanical", "u8-extra-case-studies", [
    {
      id: "swiss-escapement-anchor",
      tier: "3-6",
      isExtra: true,
      icon: "🕰️",
      title: "Case Study: Swiss Escapement",
      prompt: "Slide the clock pendulum bob up or down to make the Swiss anchor tick once every second!",
      speech: {
        en: "Slide the clock pendulum bob to change how fast the Swiss escapement wheel ticks!",
        fr: "Déplace le balancier pour régler le tic-tac de l’échappement à ancre suisse !",
        zh: "上下调节钟摆摆球的长度，让瑞士锚式擒纵机构滴答准时走动！",
        yue: "上下調較鐘擺長度，令瑞士擒縱輪準時滴答行！",
      },
      biggerIdea: {
        summary: "A mechanical watch uses an anchor escapement to release one gear tooth per pendulum swing! Shorter pendulums swing faster; longer pendulums swing slower.",
        formula: "T = 2π √(L / g)",
        note: "Small-angle simple pendulum period coupled to a 15-tooth escape wheel.",
      },
      mount: mountSwissEscapementAnchor,
    },
    {
      id: "turbofan-bypass-cooling",
      tier: "7-12",
      isExtra: true,
      icon: "✈️",
      title: "Case Study: Turbofan Cooling",
      prompt: "Drag bypass ratio & blade film-cooling air to boost thrust without melting the turbine!",
      speech: {
        en: "Balance giant bypass fans with cool air jets so turbine blades stay safe inside fiery jet exhaust!",
        fr: "Ajuste le taux de dilution et l’air de refroidissement pour protéger les aubes de turbine !",
        zh: "调节涡扇发动机涵道比与涡轮叶片气膜冷却流量，兼顾高推力、低油耗与叶片耐温极限！",
        yue: "調較渦扇引擎涵道比同埋冷卻氣流，保住渦輪葉片唔好熔化！",
      },
      biggerIdea: {
        summary: "Modern airliners use huge front fans (10:1 bypass) to push lots of cool air gently for quiet fuel efficiency, while sneaking cool bleed air through tiny blade holes!",
        formula: "F = ṁ_bypass Δv_b + ṁ_core Δv_c",
        note: "Illustrative turbofan cycle trade-off between bypass propulsive efficiency and turbine metal temperature.",
      },
      mount: mountTurbofanBypassCooling,
    },
    {
      id: "f1-front-wing-ground-effect",
      tier: "hs",
      isExtra: true,
      icon: "🏎️",
      title: "Case Study: F1 Ground Effect",
      prompt: "Lower the Formula-1 front wing toward the asphalt for massive downforce—without stalling!",
      speech: {
        en: "Lower the race-car front wing close to the track to maximize Venturi suction before it stalls!",
        fr: "Abaisse l’aileron avant près du sol pour maximiser l’appui aérodynamique sans décrocher !",
        zh: "把F1赛车前翼贴近地面以增强地面效应文丘里吸力，但小心过低导致气流阻塞失速！",
        yue: "將F1前翼貼近地面增強下壓力，但小心太貼地會失速！",
      },
      biggerIdea: {
        summary: "Squeezing airflow between an inverted wing and the asphalt speeds the air up (Bernoulli suction), gluing the tires to corners—unless it gets too low and chokes!",
        formula: "C_L ∝ 1 / (h/c + 0.08)   (pre-choke)",
        note: "Explains why Formula-1 cars suffer 'porpoising' when ground-effect suction slams the floor down and stalls.",
      },
      mount: mountF1FrontWingGroundEffect,
    },
    {
      id: "challenge-lighten-ibeam",
      tier: "hs",
      isExtra: true,
      icon: "🏆",
      title: "Challenge: Lighten I-Beam 40%",
      prompt: "Trim web & flange dimensions to drop mass by ≥ 40% while keeping bending stress ≤ 250 MPa!",
      speech: {
        en: "Design an ultra-light I-beam that cuts weight by 40 percent without bending past yield!",
        fr: "Allège la poutre en I d’au moins 40 % tout en gardant la contrainte sous la limite élastique !",
        zh: "挑战任务：调整工字梁高度、翼缘宽和腹板厚，在减重40%以上的同时保证最大弯曲应力不屈服！",
        yue: "挑戰任務：調節工字樑高度同厚度，減重40%以上同時唔好超過屈服應力！",
      },
      biggerIdea: {
        summary: "Material near the center axis carries almost zero bending stress! Putting thin flanges far apart (tall H) boosts stiffness as H³ while slashing weight!",
        formula: "σ_max = M c / I ≤ 250 MPa,   Mass ≤ 0.60 M₀",
        note: "Baseline M₀ has area 7,008 mm² under M = 24 kN·m bending moment.",
      },
      mount: mountChallengeLightenIBeam,
    },
    {
      id: "spacex-grid-fin-aerodynamics",
      tier: "ug",
      isExtra: true,
      icon: "🚀",
      title: "Case Study: SpaceX Grid Fins",
      prompt: "Steer the titanium lattice fin across Mach 0.5 → 4.0 to see transonic shock choking!",
      speech: {
        en: "Fly the reusable booster's titanium waffle fins from Mach 4 down through the transonic shock peak!",
        fr: "Pilote les ailerons en treillis de titane à travers le pic de traînée transsonique vers Mach 1 !",
        zh: "控制钛合金栅格翼从4倍音速再入减速，观察跨音速马赫1附近激波壅塞带来的阻力峰值！",
        yue: "操控鈦合金柵格翼由4倍音速穿過音障，睇下跨音速阻力峰值！",
      },
      biggerIdea: {
        summary: "Waffle-shaped grid fins pack huge steering area into a tiny hinge moment—except right around Mach 1, where normal shocks choke inside each tiny cell and spike drag!",
        formula: "C_D(M) peak near M ≈ 1.05,   L = ½ρv² S C_N sin δ",
        note: "Cast titanium withstands reentry plasma heating better than earlier aluminum fins.",
      },
      mount: mountSpacexGridFinAerodynamics,
    },
    {
      id: "origami-compliant-flexure",
      tier: "ug",
      isExtra: true,
      icon: "🦢",
      title: "Frontier: Origami Flexure",
      prompt: "Drag the compliant actuator to snap a bistable origami flexure hinge between two stable wells!",
      speech: {
        en: "Snap the compliant origami flexure past its energy peak into a second zero-power stable position!",
        fr: "Fais basculer la charnière souple par-dessus sa barrière d’énergie entre deux états stables !",
        zh: "推动柔性折纸机构越过弹性势垒，体验无需持续供电的双稳态自锁跳跃！",
        yue: "推動柔性摺紙結構越過能量山峰，喺兩個穩態之間啪一聲切換！",
      },
      biggerIdea: {
        summary: "Compliant mechanisms replace metal pins and bearings with bendable elastic flexures! Snap-through buckling creates two stable latched positions with zero friction or wear.",
        formula: "U(y) ∝ (1 − y²)²",
        note: "Double-well strain energy landscape typical of von Mises truss & bistable origami switches.",
      },
      mount: mountOrigamiCompliantFlexure,
    },
    {
      id: "wind-turbine-betz-limit",
      tier: "ms",
      isExtra: true,
      icon: "🌬️",
      title: "Case Study: Betz 16/27 Limit",
      prompt: "Drag axial induction factor a toward 1/3 to hit the exact 59.3% Betz wind power ceiling!",
      speech: {
        en: "Tune how much wind the turbine slows down to hit Albert Betz's exact 16 over 27 power limit!",
        fr: "Ajuste le ralentissement du vent pour atteindre exactement la limite de Betz de 16/27 !",
        zh: "拖动轴向诱导因子a逼近1/3，亲手验证风力机风能利用系数的理论极限——贝茨极限59.26%！",
        yue: "拖動軸向誘導因子a去到1/3，驗證風力發電機最高59.26%嘅貝茨極限！",
      },
      biggerIdea: {
        summary: "If a turbine stopped the wind completely (a = 0.5), air would pile up and flow around the blades! Slowing wind by one-third at the disk extracts the absolute maximum 16/27 ≈ 59.26%.",
        formula: "C_p = 4 a (1 − a)²,   C_{p,max} = 16/27 ≈ 59.26%",
        note: "1D actuator-disk momentum theory (Albert Betz, 1920).",
      },
      mount: mountWindTurbineBetzLimit,
    },
    {
      id: "involute-gear-undercutting",
      tier: "ms",
      isExtra: true,
      icon: "⌚",
      title: "Frontier: Involute Undercutting",
      prompt: "Shrink pinion tooth count N below 2/sin²φ across 14.5°, 20°, and 25° pressure angles!",
      speech: {
        en: "Shrink a watch gear below its minimum tooth count to see cutter interference undercut the tooth root!",
        fr: "Réduis le nombre de dents sous 2/sin²φ pour observer l’interférence de taillage au pied de dent !",
        zh: "减小齿轮齿数至2/sin²φ以下，对比14.5°、20°和25°压力角何时会发生根切削弱齿根！",
        yue: "減細齒輪齒數去到2/sin²φ以下，睇下邊幾時會發生根切令齒根變弱！",
      },
      biggerIdea: {
        summary: "When a pinion has too few teeth, the mating rack tip digs below the base circle and carves away the tooth root! Raising pressure angle φ from 14.5° to 20° or 25° allows smaller pinions.",
        formula: "N_min = 2 / sin²(φ)   (18T at 20°, 12T at 25°)",
        note: "Standard full-depth involute gear geometry (addendum = 1·m) without profile shift.",
      },
      mount: mountInvoluteGearUndercutting,
    },
    {
      id: "alvin-sphere-buckling",
      tier: "phd",
      isExtra: true,
      icon: "🌊",
      title: "Case Study: Alvin Titanium Sphere",
      prompt: "Dive Alvin down to 6,500 m and tune wall thickness t/R against yield & shell buckling!",
      speech: {
        en: "Dive a titanium deep-sea submersible down kilometers of ocean and balance wall thickness against shell buckling!",
        fr: "Fais plonger le sous-marin Alvin et dimensionne sa sphère en titane contre le flambage hydrostatique !",
        zh: "驾驶阿尔文号深潜器下潜数千米深海，调节钛合金球壳厚径比t/R以对抗屈服与球壳屈曲失稳！",
        yue: "駕駛阿爾文號深潛器落深海，調較鈦合金球殼厚度去抵抗屈服同屈曲失穩！",
      },
      biggerIdea: {
        summary: "Deep-sea submersibles use spherical titanium hulls because spheres carry pressure evenly—yet real imperfections knock elastic buckling down to ~65% of ideal Zoelly theory!",
        formula: "P_cr = 0.65 × 2 E (t/R)² / √(3(1 − ν²))",
        note: "Ti-6Al-4V ELI (E = 114 GPa, σ_y = 830 MPa) under seawater pressure P = ρgz.",
      },
      mount: mountAlvinSphereBuckling,
    },
  ]);
})();
