/* Unit 8 (Extra Material): Iconic Landmarks, Ancient Wonders & Canyon Challenge Lab (9 chapters, isExtra: true). */
(() => {
  const S = window.StemStudio;
  const EC = window.StemEngines?.common;
  const K = window.BabyCivilKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout, svgBtn } = K;

  // 8.1 (3-6, Extra): Golden Gate Suspension Cable + Tower Compression
  function mountGoldenGate(ctx) {
    const svg = ctx.svg("Golden Gate Bridge suspension cable tension and tower compression", "0 0 640 400");
    ctx.stage.append(svg);

    let cars = 3; // 1 .. 7
    let truckX = 320; // 160 .. 480

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 20, y: 318, width: 600, height: 62, rx: 8, fill: "var(--civ-svg-water)", opacity: 0.45 });
    const bridgeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const truckHandle = ctx.handle(svg, truckX, 240, {
      color: "#c2410c",
      r: 13,
      hitR: 26,
      label: "🚌",
      pulse: true,
      attrs: { "aria-label": "Drag bridge traffic load across Golden Gate span" },
      onDrag: {
        onMove(x) {
          truckX = clamp(x, 165, 475);
          render();
        },
      },
    });

    function render() {
      bridgeLayer.replaceChildren();
      labelLayer.replaceChildren();

      const t1 = 156, t2 = 484, deckY = 266, topY = 92;
      const frac = clamp((truckX - 165) / (475 - 165), 0, 1);
      const loadFactor = cars * 0.16 * (0.6 + 0.8 * 4 * frac * (1 - frac));
      const extraDip = loadFactor * 14;

      // Twin International Orange towers
      for (const tx of [t1, t2]) {
        ctx.shape(bridgeLayer, "rect", { x: tx - 14, y: 310, width: 28, height: 42, rx: 3, fill: "var(--civ-svg-slate)" });
        ctx.shape(bridgeLayer, "rect", { x: tx - 10, y: topY, width: 20, height: 222, rx: 4, fill: "#c2410c", stroke: "#0f172a", "stroke-width": 2 });
        drawArrow(ctx, labelLayer, tx, topY + 26, tx, deckY + 26, "var(--civ-svg-blue)", { width: 5 });
      }

      // Main catenary/parabolic cables
      const midY = 210 + extraDip;
      ctx.shape(bridgeLayer, "path", { d: `M 42 ${deckY} Q 100 185 ${t1} ${topY} Q 320 ${midY + 60} ${t2} ${topY} Q 540 185 598 ${deckY}`, fill: "none", stroke: "#c2410c", "stroke-width": 5 });

      // Vertical suspenders
      for (let x = t1 + 28; x < t2; x += 28) {
        const u = (x - t1) / (t2 - t1);
        const cy = lerp(topY, midY + 18, 4 * u * (1 - u));
        ctx.shape(bridgeLayer, "line", { x1: x, y1: cy, x2: x, y2: deckY, stroke: "#c2410c", "stroke-width": 2 });
      }

      // Deck
      ctx.shape(bridgeLayer, "rect", { x: 40, y: deckY, width: 560, height: 12, rx: 4, fill: "var(--civ-svg-ink)" });
      drawArrow(ctx, labelLayer, 94, deckY - 40, 48, deckY - 6, "var(--civ-svg-amber)", { width: 4 });
      drawArrow(ctx, labelLayer, 546, deckY - 40, 592, deckY - 6, "var(--civ-svg-amber)", { width: 4 });

      // Traffic cars
      for (let i = 0; i < cars; i++) {
        const cx = clamp(truckX + (i - (cars - 1) / 2) * 32, 165, 475);
        ctx.shape(bridgeLayer, "rect", { x: cx - 12, y: deckY - 14, width: 24, height: 12, rx: 3, fill: i % 2 ? "#0369a1" : "#d97706", stroke: "#0f172a", "stroke-width": 1.5 });
      }

      const tensionMN = Math.round(180 + cars * 34 * (0.85 + 0.3 * 4 * frac * (1 - frac)));
      const t1Comp = Math.round(105 + cars * 38 * (1 - frac * 0.6));
      const t2Comp = Math.round(105 + cars * 38 * (0.4 + frac * 0.6));
      callout(ctx, labelLayer, 320, 52, "Orange Cables Pull (Tension) ↔ Towers Push Down (Compression)", { fontSize: 11.5 });
      moveHandle(truckHandle, truckX, deckY - 22);

      addReadout(ctx, [
        ["Deck Traffic", `${cars} vehicles (${Math.round(frac * 100)}% span)`],
        ["Cable Tension", `${tensionMN} MN`, "var(--civ-svg-amber)"],
        ["Tower Comp L/R", `${t1Comp} / ${t2Comp} MN`, "var(--civ-svg-blue)"],
      ]);
      ctx.status("🌉 Cars pull suspender ropes down → main cables pull towers inward & push rock!", "good");
    }

    const addCar = ctx.btn("+ Traffic", () => { if (cars < 7) { cars++; ctx.sfx.pop(); render(); } }, { primary: true });
    const remCar = ctx.btn("− Traffic", () => { if (cars > 1) { cars--; ctx.sfx.whoosh(); render(); } });
    ctrlRow(ctx, [addCar, remCar]);
    render();
  }

  // 8.2 (7-12, Extra): Taipei 101 660-Ton Golden Tuned Mass Damper
  function mountTaipei101Tmd(ctx) {
    const svg = ctx.svg("Taipei 101 660-ton golden steel pendulum damper in typhoon wind", "0 0 640 400");
    ctx.stage.append(svg);

    let windKmh = 145; // 60 .. 220 km/h
    let damperActive = true;
    let t = 0;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const bldgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const zoomLayer = ctx.shape(svg, "g", {});

    const windHandle = ctx.handle(svg, 110, 140, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "💨",
      pulse: true,
      attrs: { "aria-label": "Drag typhoon wind speed" },
      onDrag: {
        onMove(x) {
          windKmh = Math.round(clamp(((x - 44) / 140) * 160 + 60, 60, 220));
          renderFrame();
        },
      },
    });

    function renderFrame() {
      bldgLayer.replaceChildren();
      zoomLayer.replaceChildren();

      const ampScale = (windKmh / 220) * (damperActive ? 0.56 : 1.0);
      const sway = Math.sin(t * 2.2) * 32 * ampScale;
      const ballSwing = damperActive ? Math.sin(t * 2.2 - 1.55) * 36 * (windKmh / 220) : sway * 0.25;

      // Taipei 101 pagoda tiers on left
      const bx = 228, baseY = 344;
      for (let tier = 0; tier < 6; tier++) {
        const u0 = tier / 6, u1 = (tier + 1) / 6;
        const y0 = lerp(baseY, 72, u0), y1 = lerp(baseY, 72, u1);
        const s0 = sway * u0 * u0, s1 = sway * u1 * u1;
        const wBot = 52 - tier * 4, wTop = 62 - tier * 4;
        ctx.shape(bldgLayer, "polygon", {
          points: `${bx + s0 - wBot / 2},${y0} ${bx + s0 + wBot / 2},${y0} ${bx + s1 + wTop / 2},${y1} ${bx + s1 - wTop / 2},${y1}`,
          fill: "var(--civ-svg-teal)",
          opacity: 0.78,
          stroke: "#0f172a",
          "stroke-width": 1.8,
        });
      }
      ctx.shape(bldgLayer, "line", { x1: bx + sway, y1: 72, x2: bx + sway, y2: 40, stroke: "var(--civ-svg-slate)", "stroke-width": 5 });

      // Right zoom window: 88th-floor 660t Golden Steel Sphere (clickable!)
      const zBtn = svgBtn(ctx, zoomLayer, "Toggle Taipei 101 660-ton golden damper lock", () => {
        damperActive = !damperActive;
        toggleBtn.textContent = damperActive ? "660t Damper: ACTIVE" : "660t Damper: PINNED";
        ctx.sfx.chime();
      });
      ctx.shape(zBtn, "rect", { x: 356, y: 52, width: 244, height: 296, rx: 16, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(zBtn, "text", { x: 478, y: 80, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "88th Floor: 660-Ton Sphere");
      ctx.shape(zBtn, "line", { x1: 478, y1: 98, x2: 478 + ballSwing, y2: 220, stroke: "var(--civ-svg-slate)", "stroke-width": 5 });
      ctx.shape(zBtn, "circle", { cx: 478 + ballSwing, cy: 220, r: 44, fill: damperActive ? "#9a4708" : "#475569", stroke: "#0f172a", "stroke-width": 2.5 });
      ctx.shape(zBtn, "text", { x: 478 + ballSwing, y: 225, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ffffff" }, "660 t");
      callout(ctx, zBtn, 478, 318, damperActive ? "Swinging Out-of-Phase!" : "Locked Rigidly", { fontSize: 11.5 });

      const wx = 44 + ((windKmh - 60) / 160) * 140;
      drawArrow(ctx, bldgLayer, wx - 28, 140, wx + 22, 140, "var(--civ-svg-blue)", { width: 4.5 });
      moveHandle(windHandle, wx, 140);

      const accelMg = Math.round(ampScale * 38);
      addReadout(ctx, [
        ["Typhoon Gust", `${windKmh} km/h`],
        ["660t Sphere", damperActive ? "Active (−44% Sway)" : "Pinned (No Damping)"],
        ["Top Sway Accel", `${accelMg} milli-g`, accelMg > 22 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(damperActive ? `🏙️ 660-ton golden sphere swings out-of-phase, keeping typhoon sway comfy!` : "⚠️ Damper pinned! Tap the golden sphere or Activate Damper!", damperActive ? "good" : "warn");
    }

    let raf = 0;
    let last = performance.now();
    const loop = (now) => {
      t += Math.min(0.05, (now - last) / 1000);
      last = now;
      renderFrame();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    ctx.onCleanup(() => cancelAnimationFrame(raf));

    const toggleBtn = ctx.btn("660t Damper: ACTIVE", () => {
      damperActive = !damperActive;
      toggleBtn.textContent = damperActive ? "660t Damper: ACTIVE" : "660t Damper: PINNED";
      ctx.sfx.chime();
    }, { primary: true });
    ctrlRow(ctx, [toggleBtn]);
    renderFrame();
  }

  // 8.3 (HS, Extra): Millau Viaduct Cable-Stayed Wind Aeroelasticity
  function mountMillauViaduct(ctx) {
    const svg = ctx.svg("Millau Viaduct tall piers and aerodynamic deck wind stability", "0 0 640 400");
    ctx.stage.append(svg);

    let windU = 38; // m/s (10 .. 65)
    let windScreen = true;
    let phase = 0;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const uHandle = ctx.handle(svg, 160, 88, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "U",
      pulse: true,
      attrs: { "aria-label": "Drag Tarn Gorge wind speed U" },
      onDrag: {
        onMove(x) {
          windU = Math.round(clamp(((x - 60) / 200) * 55 + 10, 10, 65));
          renderFrame();
        },
      },
    });

    function renderFrame() {
      sceneLayer.replaceChildren();
      labelLayer.replaceChildren();

      const uCrit = windScreen ? 68 : 42;
      const flutterRatio = clamp(windU / uCrit, 0.1, 1.4);
      const flutterAmp = flutterRatio > 0.85 ? (flutterRatio - 0.8) * 32 : flutterRatio * 5;
      const dy = Math.sin(phase) * flutterAmp;

      // Valley + 343 m tall Y-split piers
      ctx.shape(sceneLayer, "path", { d: "M 24 270 Q 320 385 616 270 L 616 376 L 24 376 Z", fill: "var(--civ-svg-green-soft)" });
      for (const px of [190, 450]) {
        ctx.shape(sceneLayer, "rect", { x: px - 9, y: 185, width: 18, height: 150, rx: 3, fill: "var(--civ-svg-concrete)", stroke: "var(--civ-svg-concrete-stroke)", "stroke-width": 1.8 });
        ctx.shape(sceneLayer, "polygon", { points: `${px - 7},185 ${px + 7},185 ${px},112`, fill: "var(--civ-svg-slate)" });
        // Cable fan
        for (const dx of [-95, -60, -28, 28, 60, 95]) {
          ctx.shape(sceneLayer, "line", { x1: px, y1: 120, x2: px + dx, y2: 185 + dy * 0.4, stroke: "var(--civ-svg-blue)", "stroke-width": 2 });
        }
      }
      ctx.shape(sceneLayer, "rect", { x: 42, y: 182 + dy * 0.5, width: 556, height: 10, rx: 3, fill: "var(--civ-svg-ink)" });

      const hx = 60 + ((windU - 10) / 55) * 200;
      drawArrow(ctx, labelLayer, hx - 32, 88, hx + 28, 88, "var(--civ-svg-blue)", { width: 4 });
      callout(ctx, labelLayer, 460, 62, `Deck Flutter Limit: ${uCrit} m/s`, { fontSize: 12 });
      moveHandle(uHandle, hx, 88);

      const safe = windU < uCrit * 0.92;
      addReadout(ctx, [
        ["Gorge Wind U", `${windU} m/s (${(windU * 3.6).toFixed(0)} km/h)`],
        ["Wind Fairings", windScreen ? "Aerodynamic Screens ON" : "Bluff Edge OFF"],
        ["Deck Heave", `${flutterAmp.toFixed(1)} cm`, safe ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
      ]);
      ctx.status(safe ? "🌬️ Trapezoidal box girder & wind screens slice Tarn Valley gales smoothly!" : "⚠️ Approaching aerodynamic flutter! Turn on Wind Screens!", safe ? "good" : "danger");
    }

    let raf = 0;
    const loop = () => {
      phase += 0.16;
      renderFrame();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    ctx.onCleanup(() => cancelAnimationFrame(raf));

    const scrBtn = ctx.btn("Wind Screens: ON", () => {
      windScreen = !windScreen;
      scrBtn.textContent = windScreen ? "Wind Screens: ON" : "Wind Screens: OFF";
      ctx.sfx.chime();
    }, { primary: true });
    ctrlRow(ctx, [scrBtn]);
    renderFrame();
  }

  // 8.4 (HS, Extra): Challenge Lab: Span 60m Canyon with Minimal Steel & Zero Buckling
  function mountChallenge60mCanyon(ctx) {
    const svg = ctx.svg("60m canyon steel truss weight and buckling optimization challenge", "0 0 640 400");
    ctx.stage.append(svg);

    let trussH = 4.5; // 2.5 .. 11.0 m depth
    let barAreaCm2 = 58; // 20 .. 120 cm^2
    const L_m = 60, nBays = 6, bayL = 10, loadKN = 500;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 20, y: 274, width: 68, height: 106, fill: "var(--civ-svg-slate)" });
    ctx.shape(svg, "rect", { x: 552, y: 274, width: 68, height: 106, fill: "var(--civ-svg-slate)" });
    ctx.shape(svg, "rect", { x: 88, y: 344, width: 464, height: 36, fill: "var(--civ-svg-water)", opacity: 0.45 });

    const trussLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const hHandle = ctx.handle(svg, 320, 175, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "H",
      pulse: true,
      attrs: { "aria-label": "Drag truss depth H" },
      onDrag: {
        onMove(_x, y) {
          trussH = clamp((274 - y) / 14, 2.5, 11.0);
          render();
        },
      },
    });
    const aHandle = ctx.handle(svg, 200, 328, {
      color: "#9a4708",
      r: 12,
      hitR: 25,
      label: "A",
      attrs: { "aria-label": "Drag steel bar cross-section area A" },
      onDrag: {
        onMove(x) {
          barAreaCm2 = Math.round(clamp(((x - 120) / 400) * 100 + 20, 20, 120));
          render();
        },
      },
    });

    function render() {
      trussLayer.replaceChildren();
      labelLayer.replaceChildren();

      const x0 = 88, x1 = 552, deckY = 274;
      const topY = deckY - trussH * 14;
      const bayPx = (x1 - x0) / nBays;

      // Mechanics: max chord compression C_max = M_mid / H = (P * L / 4) / H
      const M_mid = (loadKN * L_m) / 4; // 7500 kN·m
      const C_max = M_mid / trussH; // kN
      // Buckling P_cr = pi^2 * E * I / bayL^2; approximate hollow box/pipe I ≈ 0.08 * A^2 (in cm^4) -> m^4
      const E_kPa = 2.0e8;
      const I_m4 = 0.085 * Math.pow(barAreaCm2 / 1e4, 2) * 100; // realistic tube I ~ A*r_g^2
      const P_cr = (Math.PI * Math.PI * E_kPa * I_m4) / (bayL * bayL);
      const Fy_cap = (barAreaCm2 / 1e4) * 350000; // 350 MPa yield in kN
      const capMax = Math.min(P_cr, Fy_cap);
      const sf = capMax / Math.max(1, C_max);

      // Total steel mass (top + bottom + 7 verticals + 6 diagonals)
      const diagL = Math.hypot(bayL, trussH);
      const totLenM = 2 * L_m + 7 * trussH + 6 * diagL;
      const steelTonnes = totLenM * (barAreaCm2 / 1e4) * 7.85;

      const failed = sf < 1.5;
      const strokeW = clamp(barAreaCm2 / 12, 3, 10);
      const chordCol = failed ? "var(--civ-svg-coral)" : "var(--civ-svg-blue)";

      for (let i = 0; i < nBays; i++) {
        const bx = x0 + i * bayPx;
        ctx.shape(trussLayer, "line", { x1: bx, y1: topY, x2: bx + bayPx, y2: topY, stroke: chordCol, "stroke-width": strokeW });
        ctx.shape(trussLayer, "line", { x1: bx, y1: deckY, x2: bx + bayPx, y2: deckY, stroke: "var(--civ-svg-amber)", "stroke-width": strokeW });
        ctx.shape(trussLayer, "line", { x1: bx, y1: deckY, x2: bx, y2: topY, stroke: "var(--civ-svg-slate)", "stroke-width": strokeW * 0.7 });
        ctx.shape(trussLayer, "line", { x1: i < 3 ? bx : bx + bayPx, y1: deckY, x2: i < 3 ? bx + bayPx : bx, y2: topY, stroke: "var(--civ-svg-green)", "stroke-width": strokeW * 0.75 });
      }
      ctx.shape(trussLayer, "line", { x1: x1, y1: deckY, x2: x1, y2: topY, stroke: "var(--civ-svg-slate)", "stroke-width": strokeW * 0.7 });

      drawArrow(ctx, labelLayer, 320, Math.max(36, topY - 40), 320, topY - 4, "var(--civ-svg-coral)", { width: 5 });
      const win = !failed && steelTonnes <= 44;
      callout(ctx, labelLayer, 320, 44, win ? `🏆 Canyon Spanned! ${steelTonnes.toFixed(1)} t ≤ 44 t!` : `Mass: ${steelTonnes.toFixed(1)} t · SF = ${sf.toFixed(2)}`, { fontSize: 12, color: win ? "var(--civ-svg-green)" : failed ? "var(--civ-svg-coral)" : "var(--civ-svg-amber)" });

      ctx.shape(trussLayer, "line", { x1: 120, y1: 326, x2: 520, y2: 326, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(hHandle, 320, topY);
      moveHandle(aHandle, 120 + ((barAreaCm2 - 20) / 100) * 400, 326);

      addReadout(ctx, [
        ["Truss H / Area A", `${trussH.toFixed(1)} m · ${barAreaCm2} cm²`],
        ["Chord Comp / P_cr", `${C_max.toFixed(0)} / ${P_cr.toFixed(0)} kN`],
        ["Buckling SF", sf.toFixed(2), failed ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
        ["Steel Mass (≤44t)", `${steelTonnes.toFixed(1)} tonnes`, steelTonnes <= 44 ? "var(--civ-svg-green)" : "var(--civ-svg-amber)"],
      ]);
      ctx.status(win ? `🏆 Challenge Solved! SF=${sf.toFixed(2)} ≥ 1.50 with just ${steelTonnes.toFixed(1)} t steel!` : failed ? "⚠️ Buckling failure! Raise height H or bar area A until SF ≥ 1.50!" : "Too heavy! Raise height H so you can slim bar area A below 44 tonnes!", win ? "good" : "warn");
    }

    const hintBtn = ctx.btn("Try Tall & Slim (H=9m, A=48)", () => {
      trussH = 9.0;
      barAreaCm2 = 48;
      ctx.sfx.win();
      render();
    }, { primary: true });
    ctrlRow(ctx, [hintBtn]);
    render();
  }

  // 8.5 (UG, Extra): Roman Pantheon Unreinforced Coffered Concrete Dome
  function mountRomanPantheon(ctx) {
    const svg = ctx.svg("Roman Pantheon unreinforced concrete dome hoop tension simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let pumiceTop = true;
    let coffersOn = true;
    let oculusOpen = true;
    let stepRings = 5; // 1 .. 7 outer haunch step rings

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const domeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const ringHandle = ctx.handle(svg, 480, 240, {
      color: "#9a4708",
      r: 12,
      hitR: 25,
      label: "R",
      pulse: true,
      attrs: { "aria-label": "Drag Roman outer step-ring haunch weight" },
      onDrag: {
        onMove(_x, y) {
          stepRings = Math.round(clamp((280 - y) / 14, 0, 7));
          render();
        },
      },
    });

    function render() {
      domeLayer.replaceChildren();
      labelLayer.replaceChildren();

      const cx = 320, cy = 285, rIn = 135, rOut = 175;
      // Drum walls
      ctx.shape(domeLayer, "rect", { x: cx - rOut, y: cy, width: 42, height: 76, fill: "var(--civ-svg-slate)" });
      ctx.shape(domeLayer, "rect", { x: cx + rOut - 42, y: cy, width: 42, height: 76, fill: "var(--civ-svg-slate)" });

      // Dome arc (split left/right if oculusOpen)
      const ocAngle = oculusOpen ? 0.22 : 0;
      const drawHalf = (sign) => {
        const pts = [];
        for (let i = 0; i <= 18; i++) {
          const a = lerp(Math.PI / 2 - ocAngle, 0, i / 18);
          pts.push([cx + sign * rIn * Math.cos(a), cy - rIn * Math.sin(a)]);
        }
        for (let i = 18; i >= 0; i--) {
          const a = lerp(Math.PI / 2 - ocAngle, 0, i / 18);
          const thick = rOut - rIn - (pumiceTop ? 12 * Math.sin(a) : 0);
          pts.push([cx + sign * (rIn + thick) * Math.cos(a), cy - (rIn + thick) * Math.sin(a)]);
        }
        ctx.shape(domeLayer, "polygon", {
          points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
          fill: pumiceTop ? "var(--civ-svg-concrete)" : "#94a3b8",
          stroke: "var(--civ-svg-concrete-stroke)",
          "stroke-width": 2,
        });
      };
      drawHalf(-1);
      drawHalf(1);

      // Stepped haunch rings
      for (let s = 0; s < stepRings; s++) {
        const sy = cy - 10 - s * 11;
        ctx.shape(domeLayer, "rect", { x: cx - rOut, y: sy, width: 22, height: 10, fill: "#9a4708" });
        ctx.shape(domeLayer, "rect", { x: cx + rOut - 22, y: sy, width: 22, height: 10, fill: "#9a4708" });
      }

      // Compute hoop tension risk below phi = 51.8 deg
      let hoopTension = 2.4; // MPa
      if (pumiceTop) hoopTension -= 0.75;
      if (coffersOn) hoopTension -= 0.45;
      if (oculusOpen) hoopTension -= 0.40;
      hoopTension -= stepRings * 0.11;
      const cracked = hoopTension > 0.6;

      if (cracked) {
        ctx.shape(domeLayer, "line", { x1: cx - rIn - 2, y1: cy - 35, x2: cx - rOut + 4, y2: cy - 22, stroke: "var(--civ-svg-coral)", "stroke-width": 3.5 });
        ctx.shape(domeLayer, "line", { x1: cx + rIn + 2, y1: cy - 35, x2: cx + rOut - 4, y2: cy - 22, stroke: "var(--civ-svg-coral)", "stroke-width": 3.5 });
      }
      callout(ctx, labelLayer, 320, 52, oculusOpen ? "9m Open Oculus (Relieves Crown Weight)" : "Heavy Solid Crown", { fontSize: 12 });
      moveHandle(ringHandle, cx + rOut, cy - 10 - stepRings * 14);

      addReadout(ctx, [
        ["Roman Tricks", `${pumiceTop ? "Pumice" : "Basalt"} · ${coffersOn ? "Coffered" : "Solid"}`],
        ["Oculus / Step Rings", `${oculusOpen ? "Open 9m" : "Closed"} · ${stepRings} rings`],
        ["Hoop Tension σ_θ", `${Math.max(0, hoopTension).toFixed(2)} MPa`, cracked ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(cracked ? "⚠️ Excessive hoop tension cracks the unreinforced dome! Use pumice, coffers, oculus & rings!" : "🏛️ 2,000-Year Pantheon! Lightweight crown + heavy step rings keep hoop tension safe!", cracked ? "warn" : "good");
    }

    const pumBtn = ctx.btn("Pumice Top: ON", () => { pumiceTop = !pumiceTop; pumBtn.textContent = pumiceTop ? "Pumice Top: ON" : "Pumice Top: OFF"; ctx.sfx.pop(); render(); });
    const cofBtn = ctx.btn("Coffers: ON", () => { coffersOn = !coffersOn; cofBtn.textContent = coffersOn ? "Coffers: ON" : "Coffers: OFF"; ctx.sfx.pop(); render(); });
    const ocBtn = ctx.btn("Oculus: OPEN", () => { oculusOpen = !oculusOpen; ocBtn.textContent = oculusOpen ? "Oculus: OPEN" : "Oculus: CLOSED"; ctx.sfx.chime(); render(); }, { primary: true });
    ctrlRow(ctx, [pumBtn, cofBtn, ocBtn]);
    render();
  }

  // 8.6 (UG, Extra): Venice MOSE Seabed Flood Barriers
  function mountVeniceMose(ctx) {
    const svg = ctx.svg("Venice MOSE compressed-air buoyant floodgate barrier simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let surgeM = 1.4; // +0.4 .. +2.4 m Acqua Alta surge
    let airPct = 78; // 0 .. 100 % compressed air in flap

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const seaLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const surgeHandle = ctx.handle(svg, 110, 220, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "S",
      pulse: true,
      attrs: { "aria-label": "Drag Adriatic sea surge level" },
      onDrag: {
        onMove(_x, y) {
          surgeM = clamp((286 - y) / 60, 0.4, 2.4);
          render();
        },
      },
    });
    const airHandle = ctx.handle(svg, 470, 338, {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "Air",
      attrs: { "aria-label": "Drag compressed air fill percentage" },
      onDrag: {
        onMove(x) {
          airPct = Math.round(clamp(((x - 360) / 210) * 100, 0, 100));
          render();
        },
      },
    });

    function render() {
      seaLayer.replaceChildren();
      labelLayer.replaceChildren();

      const bedY = 308, hingeX = 290;
      const surgeY = 286 - surgeM * 60;
      const gateAngleDeg = clamp((airPct / 100) * 58 - surgeM * 8, 2, 54);
      const rad = (gateAngleDeg * Math.PI) / 180;
      const gateLen = 148;
      const tipY = bedY - gateLen * Math.sin(rad);
      const holding = tipY < surgeY - 4;
      const lagoonY = holding ? 260 : lerp(260, surgeY, 0.85);

      // Adriatic sea (left) & Venice Lagoon (right)
      ctx.shape(seaLayer, "rect", { x: 24, y: surgeY, width: hingeX - 24, height: bedY - surgeY, fill: "var(--civ-svg-water)", opacity: 0.6 });
      ctx.shape(seaLayer, "rect", { x: hingeX, y: lagoonY, width: 326, height: bedY - lagoonY, fill: holding ? "var(--civ-svg-green-soft)" : "var(--civ-svg-coral-soft)" });
      ctx.shape(seaLayer, "rect", { x: 20, y: bedY, width: 600, height: 72, rx: 8, fill: "var(--civ-svg-slate)" });

      // Hollow hinged steel flap gate
      ctx.shape(seaLayer, "rect", {
        x: hingeX,
        y: bedY - 22,
        width: gateLen,
        height: 22,
        rx: 5,
        fill: airPct > 40 ? "#d97706" : "#64748b",
        stroke: "#0f172a",
        "stroke-width": 2.2,
        transform: `rotate(${-gateAngleDeg.toFixed(1)} ${hingeX} ${bedY})`,
      });
      ctx.shape(seaLayer, "circle", { cx: hingeX, cy: bedY, r: 9, fill: "#0f172a" });

      ctx.shape(labelLayer, "line", { x1: 360, y1: 344, x2: 570, y2: 344, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      callout(ctx, labelLayer, 465, 366, `Air Buoyancy = ${airPct}%`, { fontSize: 11 });
      callout(ctx, labelLayer, 470, 68, holding ? "🏛️ St. Mark's Square Dry!" : "⚠️ Surge Overtopping Gate!", { fontSize: 12.5, color: holding ? "var(--civ-svg-green)" : "var(--civ-svg-coral)" });

      moveHandle(surgeHandle, 110, surgeY);
      moveHandle(airHandle, 360 + (airPct / 100) * 210, 344);

      addReadout(ctx, [
        ["Adriatic Surge", `+${surgeM.toFixed(2)} m`],
        ["Air Fill / Tilt θ", `${airPct}% · ${gateAngleDeg.toFixed(1)}°`],
        ["Lagoon Status", holding ? "PROTECTED" : "FLOODING", holding ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
      ]);
      ctx.status(holding ? `🌊 Compressed air floats the hollow gate to ${gateAngleDeg.toFixed(0)}°, holding back +${surgeM.toFixed(1)} m surge!` : "Pump more compressed air into the seabed gates to raise the crest above sea surge!", holding ? "good" : "warn");
    }

    const raiseBtn = ctx.btn("Pump Air (95%)", () => { airPct = 95; ctx.sfx.win(); render(); }, { primary: true });
    const sinkBtn = ctx.btn("Flood Seabed (0%)", () => { airPct = 0; ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [raiseBtn, sinkBtn]);
    render();
  }

  // 8.7 (MS, Extra): Burj Khalifa Wind-Confusing Spiral Setbacks
  function mountBurjKhalifa(ctx) {
    const svg = ctx.svg("Burj Khalifa Y-shaped spiral setbacks breaking wind vortex streets", "0 0 640 400");
    ctx.stage.append(svg);

    let spiralOn = true;
    let windU = 45; // m/s (15 .. 70)
    let t = 0;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const towerLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const wakeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const uHandle = ctx.handle(svg, 110, 160, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "U",
      pulse: true,
      attrs: { "aria-label": "Drag high-altitude wind speed U" },
      onDrag: {
        onMove(x) {
          windU = Math.round(clamp(((x - 40) / 140) * 55 + 15, 15, 70));
          renderFrame();
        },
      },
    });

    function renderFrame() {
      towerLayer.replaceChildren();
      wakeLayer.replaceChildren();

      const swayMult = spiralOn ? 0.30 : 1.0;
      const sway = Math.sin(t * 2.5) * (windU / 70) * 24 * swayMult;
      const bx = 250, baseY = 348;

      if (spiralOn) {
        for (let k = 0; k < 8; k++) {
          const u0 = k / 8, u1 = (k + 1) / 8;
          const y0 = lerp(baseY, 54, u0), y1 = lerp(baseY, 54, u1);
          const w = 86 - k * 9.5;
          const s = sway * u1 * u1;
          const offset = (k % 2 === 0 ? -1 : 1) * 4;
          ctx.shape(towerLayer, "rect", { x: bx + s + offset - w / 2, y: y1, width: w, height: y0 - y1 + 1, rx: 2, fill: "var(--civ-svg-blue)", stroke: "#0f172a", "stroke-width": 1.5 });
        }
      } else {
        ctx.shape(towerLayer, "polygon", { points: `${bx - 36},${baseY} ${bx + 36},${baseY} ${bx + sway + 34},64 ${bx + sway - 34},64`, fill: "var(--civ-svg-slate)", stroke: "#0f172a", "stroke-width": 2 });
      }

      // Downstream vortices: aligned in uniform prism vs broken/uncorrelated in Burj spiral
      for (let row = 0; row < 6; row++) {
        const vy = 82 + row * 42;
        const xShift = spiralOn ? ((row * 37 + t * 55) % 210) : ((t * 65) % 210);
        const vx = 315 + xShift;
        const r = spiralOn ? 6 : 11;
        ctx.shape(wakeLayer, "circle", { cx: vx, cy: vy + Math.sin(t * 3 + row) * 6, r, fill: "none", stroke: spiralOn ? "var(--civ-svg-green)" : "var(--civ-svg-coral)", "stroke-width": 2.2 });
      }

      const wx = 40 + ((windU - 15) / 55) * 140;
      drawArrow(ctx, wakeLayer, wx - 24, 160, wx + 24, 160, "var(--civ-svg-blue)", { width: 4 });
      callout(ctx, wakeLayer, 445, 58, spiralOn ? "Incoherent Vortices (−70% Lift!)" : "Coherent Karman Resonance!", { fontSize: 12, color: spiralOn ? "var(--civ-svg-green)" : "var(--civ-svg-coral)" });
      moveHandle(uHandle, wx, 160);

      const driftRatio = ((windU / 70) * 1.4 * swayMult).toFixed(2);
      addReadout(ctx, [
        ["Geometry", spiralOn ? "27 Spiral Setbacks" : "Uniform Prism"],
        ["Summit Wind U", `${windU} m/s`],
        ["Cross-Wind Sway", `${driftRatio} m`, spiralOn ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
      ]);
      ctx.status(spiralOn ? "🗼 Helical setbacks confuse the wind so vortices shed out of sync!" : "⚠️ Uniform tower locks into coherent vortices!", spiralOn ? "good" : "warn");
    }

    let raf = 0;
    let last = performance.now();
    const loop = (now) => {
      t += Math.min(0.05, (now - last) / 1000);
      last = now;
      renderFrame();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    ctx.onCleanup(() => cancelAnimationFrame(raf));

    const modeBtn = ctx.btn("Spiral Setbacks: ON", () => {
      spiralOn = !spiralOn;
      modeBtn.textContent = spiralOn ? "Spiral Setbacks: ON" : "Uniform Prism: ON";
      ctx.sfx.chime();
    }, { primary: true });
    ctrlRow(ctx, [modeBtn]);
    renderFrame();
  }

  // 8.8 (PhD, Extra): Gotthard Base Tunnel Rock-Burst Overburden
  function mountGotthardRockburst(ctx) {
    const svg = ctx.svg("Gotthard Base Tunnel deep rock overburden stress and rock-bolt plastic zone", "0 0 640 400");
    ctx.stage.append(svg);

    let depthM = 1800; // 400 .. 2400 m Alpine granite overburden
    let boltSupportMpa = 1.6; // 0 .. 4.0 MPa internal rock-bolt support pressure

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const rockLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const depHandle = ctx.handle(svg, 200, 338, {
      color: "#be123c",
      r: 12,
      hitR: 25,
      label: "H",
      pulse: true,
      attrs: { "aria-label": "Drag Alpine rock overburden depth H" },
      onDrag: {
        onMove(x) {
          depthM = Math.round(clamp(((x - 80) / 210) * 2000 + 400, 400, 2400));
          render();
        },
      },
    });
    const boltHandle = ctx.handle(svg, 460, 338, {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "p_i",
      attrs: { "aria-label": "Drag rock-bolt support pressure pi" },
      onDrag: {
        onMove(x) {
          boltSupportMpa = clamp(((x - 360) / 210) * 4.0, 0, 4.0);
          render();
        },
      },
    });

    function render() {
      rockLayer.replaceChildren();
      labelLayer.replaceChildren();

      const cx = 320, cy = 175, aPx = 46;
      const sigma0 = depthM * 0.027; // MPa lithostatic stress (~62 MPa at 2300m)
      const sigThetaMax = 2 * sigma0 - boltSupportMpa; // Kirsch hoop stress at wall
      const sigRock = 52; // MPa rockmass strength
      // Plastic radius ratio R_p / a
      const ratio = sigThetaMax > sigRock ? Math.pow((sigThetaMax + 15) / (sigRock + boltSupportMpa * 8 + 15), 0.75) : 1.0;
      const rpPx = clamp(aPx * ratio, aPx, 128);
      const burstRisk = ratio > 1.35;

      ctx.shape(rockLayer, "circle", { cx, cy, r: 132, fill: "var(--civ-svg-slate)", opacity: 0.4 });
      if (ratio > 1.02) {
        ctx.shape(rockLayer, "circle", { cx, cy, r: rpPx, fill: burstRisk ? "var(--civ-svg-coral)" : "var(--civ-svg-amber)", opacity: 0.48, stroke: "var(--civ-svg-coral)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      }
      // Radial rock bolts
      const nBolts = Math.round((boltSupportMpa / 4.0) * 12);
      for (let i = 0; i < nBolts; i++) {
        const ang = (i / Math.max(1, nBolts)) * Math.PI * 2;
        ctx.shape(rockLayer, "line", {
          x1: cx + aPx * Math.cos(ang),
          y1: cy + aPx * Math.sin(ang),
          x2: cx + (aPx + 36) * Math.cos(ang),
          y2: cy + (aPx + 36) * Math.sin(ang),
          stroke: "#0f6e56",
          "stroke-width": 3.5,
        });
      }
      ctx.shape(rockLayer, "circle", { cx, cy, r: aPx, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-ink)", "stroke-width": 3.5 });
      ctx.shape(rockLayer, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `${depthM} m`);

      ctx.shape(labelLayer, "line", { x1: 80, y1: 338, x2: 290, y2: 338, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(labelLayer, "line", { x1: 360, y1: 338, x2: 570, y2: 338, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      callout(ctx, labelLayer, 185, 362, `Overburden H = ${depthM} m`, { fontSize: 11 });
      callout(ctx, labelLayer, 465, 362, `Rock-Bolt p_i = ${boltSupportMpa.toFixed(1)} MPa`, { fontSize: 11 });

      moveHandle(depHandle, 80 + ((depthM - 400) / 2000) * 210, 338);
      moveHandle(boltHandle, 360 + (boltSupportMpa / 4.0) * 210, 338);

      addReadout(ctx, [
        ["In-Situ Stress σ₀", `${sigma0.toFixed(1)} MPa`],
        ["Wall Hoop σ_θ", `${sigThetaMax.toFixed(1)} MPa`],
        ["Plastic Radius R_p/a", `${ratio.toFixed(2)}×`, burstRisk ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(burstRisk ? `⚠️ High Rock-Burst Zone (R_p=${ratio.toFixed(2)}a)! Increase bolt pressure p_i!` : `⛰️ Yielded zone contained (R_p=${ratio.toFixed(2)}a) under ${depthM} m Alpine rock!`, burstRisk ? "danger" : "good");
    }

    const boltBtn = ctx.btn("Heavy Shotcrete + Bolts (3.2 MPa)", () => {
      boltSupportMpa = 3.2;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [boltBtn]);
    render();
  }

  // 8.9 (PhD, Extra): Earthquake Early-Warning P-Wave vs S-Wave Lead Time
  function mountEarlyWarning(ctx) {
    const svg = ctx.svg("Earthquake early warning P-wave vs S-wave propagation and lead time", "0 0 640 400");
    ctx.stage.append(svg);

    let distKm = 85; // 15 .. 160 km
    const Vp = 6.0, Vs = 3.4, tauProc = 2.5; // km/s & processing delay s
    let elapsed = 8; // s

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const mapLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const epiX = 110, cityY = 195, pxPerKm = 2.6;

    const cityHandle = ctx.handle(svg, epiX + distKm * pxPerKm, cityY, {
      color: "#0f6e56",
      r: 13,
      hitR: 26,
      label: "🏙️",
      pulse: true,
      attrs: { "aria-label": "Drag city distance R from fault epicenter" },
      onDrag: {
        onMove(x) {
          distKm = Math.round(clamp((x - epiX) / pxPerKm, 15, 165));
          renderFrame();
        },
      },
    });

    function renderFrame() {
      mapLayer.replaceChildren();
      labelLayer.replaceChildren();

      const cityX = epiX + distKm * pxPerKm;
      const rP = elapsed * Vp * pxPerKm;
      const rS = elapsed * Vs * pxPerKm;
      const tP = distKm / Vp;
      const tS = distKm / Vs;
      const leadTime = Math.max(0, tS - tP - tauProc);

      // P and S wavefront arcs strictly clipped within stage card [26, 614] x [26, 374]
      function drawWaveArc(radius, strokeCol, dash, fillCol = "none") {
        const pts = [];
        const nSeg = 72;
        for (let i = 0; i <= nSeg; i++) {
          const a = (i / nSeg) * Math.PI * 2;
          const wx = epiX + radius * Math.cos(a);
          const wy = cityY + radius * Math.sin(a);
          if (wx >= 26 && wx <= 614 && wy >= 26 && wy <= 374) {
            pts.push([wx, wy]);
          } else if (pts.length > 1) {
            ctx.shape(mapLayer, "path", { d: pathFromPoints(pts), fill: fillCol, stroke: strokeCol, "stroke-width": dash ? 3 : 4, "stroke-dasharray": dash || null });
            pts.length = 0;
          } else {
            pts.length = 0;
          }
        }
        if (pts.length > 1) {
          ctx.shape(mapLayer, "path", { d: pathFromPoints(pts) + (pts.length > nSeg ? " Z" : ""), fill: fillCol, stroke: strokeCol, "stroke-width": dash ? 3 : 4, "stroke-dasharray": dash || null });
        }
      }
      drawWaveArc(clamp(rP, 4, 460), "var(--civ-svg-blue)", "6 4");
      drawWaveArc(clamp(rS, 4, 460), "var(--civ-svg-coral)", null, rS < 168 ? "var(--civ-svg-coral-soft)" : "none");

      // Epicenter & City (distinct vertical callout lanes so 15 km min distance has 0 overlap)
      ctx.shape(mapLayer, "line", { x1: epiX, y1: cityY, x2: cityX, y2: cityY, stroke: "var(--civ-svg-muted)", "stroke-width": 2, "stroke-dasharray": "4 4" });
      ctx.shape(mapLayer, "circle", { cx: epiX, cy: cityY, r: 9, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });
      callout(ctx, labelLayer, epiX, cityY + 42, "Fault Epicenter", { fontSize: 11 });
      callout(ctx, labelLayer, cityX, cityY - 46, `City (${distKm} km) · Lead ${leadTime.toFixed(1)} s`, { fontSize: 11.5, color: leadTime > 5 ? "var(--civ-svg-green)" : "var(--civ-svg-coral)" });

      moveHandle(cityHandle, cityX, cityY);

      addReadout(ctx, [
        ["Epicenter Dist R", `${distKm} km (V_P=${Vp}, V_S=${Vs} km/s)`],
        ["P / S Arrival", `t_P=${tP.toFixed(1)} s · t_S=${tS.toFixed(1)} s`],
        ["Alert Lead Time", `${leadTime.toFixed(1)} s (after ${tauProc}s proc)`, leadTime > 5 ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
      ]);
      ctx.status(leadTime > 5 ? `📡 ${leadTime.toFixed(1)} s warning before S-wave hits! Automated train brakes & gas valves shut!` : "⚠️ Near-fault blind zone (<5 s lead time)!", leadTime > 5 ? "good" : "warn");
    }

    let raf = 0;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed = (elapsed + dt * 4.5) % 42;
      renderFrame();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    ctx.onCleanup(() => cancelAnimationFrame(raf));

    const replayBtn = ctx.btn("📡 Trigger Fault Rupture", () => {
      elapsed = 0.2;
      ctx.sfx.boing();
      renderFrame();
    }, { primary: true });
    ctrlRow(ctx, [replayBtn]);
    renderFrame();
  }

  const chapters = [
    {
      id: "golden-gate-suspension",
      tier: "3-6",
      isExtra: true,
      icon: "🌉",
      title: "Golden Gate Suspension Cable",
      prompt: "Drive traffic across the Golden Gate Bridge and watch cables pull while towers squeeze!",
      speech: {
        en: "Add vehicles to the Golden Gate Bridge to see red cables pull in tension while twin towers push into rock!",
        fr: "Ajoute des véhicules sur le Golden Gate pour voir les câbles tirer en traction et les pylônes comprimer le roc !",
        zh: "让车辆驶上金门大桥，看看红色主缆怎样受拉、双塔怎样把力压向海床基岩！",
        yue: "放架車上金門大橋，睇下紅色主纜點樣受拉、雙塔點樣將壓力傳落基岩！",
      },
      biggerIdea: {
        summary: "The Golden Gate's massive orange main cables carry deck traffic purely in tension, pulling twin 227 m towers straight down in compression into bedrock!",
        formula: "Deck Weight → Suspenders (T) → Main Cable (T) → Towers (C)",
        note: "Each main cable is spun from 27,572 parallel steel wires nearly 1 meter thick!",
      },
      mount: (ctx) => mountGoldenGate(wrapCtx(ctx)),
    },
    {
      id: "taipei-101-tmd",
      tier: "7-12",
      isExtra: true,
      icon: "🏙️",
      title: "Taipei 101 660-Ton Damper",
      prompt: "Blast typhoon winds and tap the 660-ton golden steel sphere inside Taipei 101!",
      speech: {
        en: "Dial typhoon wind speed and unpin the 660-ton golden sphere inside Taipei 101 to calm skyscraper sway!",
        fr: "Déchaîne le typhon et libère la sphère dorée de 660 tonnes de Taipei 101 pour amortir les oscillations !",
        zh: "调高台风风速，对比台北101内660吨金色风阻尼球锁死与摆动时的抗风效果！",
        yue: "調高颱風風速，對比台北101入面660噸金色阻尼球鎖死同擺動時嘅分別！",
      },
      biggerIdea: {
        summary: "Suspended between Taipei 101's 87th and 92nd floors, a 660-metric-ton golden steel pendulum swings opposite to typhoon gusts, absorbing building sway energy through giant hydraulic dampers!",
        formula: "M_damper = 660 t · out-of-phase swing",
        note: "Visitors can actually walk right next to this giant golden sphere inside the tower!",
      },
      mount: (ctx) => mountTaipei101Tmd(wrapCtx(ctx)),
    },
    {
      id: "millau-viaduct-aero",
      tier: "hs",
      isExtra: true,
      icon: "🌬️",
      title: "Millau Viaduct Wind Deck",
      prompt: "Drag valley wind speed U and toggle aerodynamic screens on the 343 m tall piers!",
      speech: {
        en: "Test high Tarn Gorge winds against Millau Viaduct's streamlined deck and transparent wind screens!",
        fr: "Teste les vents violents des gorges du Tarn sur le tablier profilé et les écrans du viaduc de Millau !",
        zh: "调节山谷风速并开关气动导流风障，测试世界最高桥梁米约高架桥的抗风颤振性能！",
        yue: "調較山谷風速再開關氣動風障，測試米約高架橋抗風顫振性能！",
      },
      biggerIdea: {
        summary: "Standing 343 meters above southern France, the Millau Viaduct uses a shallow trapezoidal steel box girder and perforated wind screens to push aerodynamic flutter speed well above hurricane gales!",
        formula: "F_lift = ½ ρ U² B C_L(α)",
        note: "Each tall concrete pier splits into a flexible Y-shape near the top to accommodate thermal deck expansion.",
      },
      mount: (ctx) => mountMillauViaduct(wrapCtx(ctx)),
    },
    {
      id: "challenge-60m-canyon",
      tier: "hs",
      isExtra: true,
      icon: "🏆",
      title: "Challenge: 60 m Canyon Span",
      prompt: "Drag truss depth H and bar area A to span 60 m with ≤ 44 t steel & SF ≥ 1.50!",
      speech: {
        en: "Design a 60-meter canyon steel truss that carries 500 kN safely without buckling while weighing 44 tonnes or less!",
        fr: "Conçois un treillis de 60 mètres supportant 500 kN sans flambement avec au plus 44 tonnes d’acier !",
        zh: "挑战设计跨越60米峡谷的钢桁架：在用钢量不超过44吨的前提下保证压杆抗屈曲安全系数达标！",
        yue: "挑戰設計跨越60米峽谷嘅鋼桁架：用鋼量唔超過44噸同時確保唔會屈曲！",
      },
      biggerIdea: {
        summary: "A deep truss (large H) cuts top-chord axial compression C = M/H linearly, allowing slender steel bars without Euler buckling P_cr = π²EI/L²!",
        formula: "N_max ≤ P_cr = π² E I / L_e²",
        note: "Engineering optimization balances structural depth against diagonal length and buckling safety.",
      },
      mount: (ctx) => mountChallenge60mCanyon(wrapCtx(ctx)),
    },
    {
      id: "roman-pantheon-dome",
      tier: "ug",
      isExtra: true,
      icon: "🏛️",
      title: "Roman Pantheon Coffered Dome",
      prompt: "Toggle pumice concrete, coffers, oculus & step rings to tame hoop tension cracking!",
      speech: {
        en: "Combine Roman engineering tricks—lightweight pumice, hollowed coffers, oculus, and step rings—to protect the unreinforced dome!",
        fr: "Combine béton de ponce, caissons, oculus et anneaux gradués pour protéger la coupole du Panthéon !",
        zh: "组合古罗马轻质浮石混凝土、藻井减重、穹顶天窗与阶梯压重环，消除万神殿环向拉裂！",
        yue: "結合古羅馬輕質浮石、藻井減重、穹頂天窗同階梯壓重環，保護無鋼筋萬神殿！",
      },
      biggerIdea: {
        summary: "Built in 126 AD with zero steel rebar, the 43.3 m Pantheon dome avoids tensile collapse using heavy travertine at the base, lightweight volcanic pumice near the open oculus, recessed coffers, and 7 outer step rings!",
        formula: "N_φ = −W(φ)/(2πR sin²φ),   N_θ switches sign at φ ≈ 51.8°",
        note: "Still the largest unreinforced solid concrete dome in the world nearly 1,900 years later!",
      },
      mount: (ctx) => mountRomanPantheon(wrapCtx(ctx)),
    },
    {
      id: "venice-mose-barriers",
      tier: "ug",
      isExtra: true,
      icon: "🌊",
      title: "Venice MOSE Flood Barriers",
      prompt: "Pump compressed air into seabed flap gates to float them up against an Adriatic surge!",
      speech: {
        en: "Pump compressed air into the seabed gates to float them upward and hold back Venice's storm surge!",
        fr: "Injecte de l’air comprimé dans les vannes immergées du projet MOSE pour bloquer la marée haute à Venise !",
        zh: "向威尼斯海底莫塞活动闸门充入压缩空气，靠浮力升起闸门挡住亚得里亚海风暴潮！",
        yue: "向威尼斯海底閘門泵入壓縮空氣，用浮力升起閘門擋住亞得里亞海風暴潮！",
      },
      biggerIdea: {
        summary: "Venice's 78 hollow steel MOSE gates rest invisibly inside seabed caissons. During Acqua Alta surges, compressed air displaces seawater inside each gate so buoyancy pivots it upward into equilibrium!",
        formula: "τ_buoy = τ_water_surge ⇒ Equilibrium tilt θ",
        note: "Independent hinged gates oscillate gently with waves rather than fighting them rigidly.",
      },
      mount: (ctx) => mountVeniceMose(wrapCtx(ctx)),
    },
    {
      id: "burj-khalifa-spirals",
      tier: "ms",
      isExtra: true,
      icon: "🗼",
      title: "Burj Khalifa Spiral Setbacks",
      prompt: "Switch Uniform Prism vs 27 Helical Setbacks to break coherent Karman vortex streets!",
      speech: {
        en: "Compare a uniform tower against Burj Khalifa's 27 spiral setbacks that confuse the wind and break vortex streets!",
        fr: "Compare un prisme uniforme aux 27 retraits en spirale du Burj Khalifa qui désorganisent les tourbillons !",
        zh: "对比等截面棱柱与哈利法塔27级螺旋退台，看看如何打乱卡门涡街并大幅降低横风共振！",
        yue: "對比等截面高塔同哈利法塔27級螺旋退台，睇下點樣打散卡門渦街減低搖晃！",
      },
      biggerIdea: {
        summary: "At 828 m tall, a smooth cylinder would suffer massive resonant cross-wind oscillations! Burj Khalifa's 27 setbacks spiral upward around a Y-shaped plan so vortex shedding frequencies vary continuously with height.",
        formula: "Staggered setbacks decorrelate f_v(z) = St·U(z)/D(z)",
        note: "Wind-tunnel testing reduced resonant lateral wind forces by over 70%.",
      },
      mount: (ctx) => mountBurjKhalifa(wrapCtx(ctx)),
    },
    {
      id: "gotthard-rockburst",
      tier: "phd",
      isExtra: true,
      icon: "⛰️",
      title: "Gotthard Tunnel Rock-Burst",
      prompt: "Drag Alpine overburden H up to 2,400 m and install rock-bolts to shrink the plastic zone!",
      speech: {
        en: "Increase Alpine mountain overburden up to 2,400 meters and install rock-bolts to tame squeezing rock-bursts!",
        fr: "Augmente la couverture alpine jusqu’à 2 400 m et pose des boulons d’ancrage pour contenir le claquage rocheux !",
        zh: "增加阿尔卑斯山体埋深至2400米并施加锚杆支护压力，控制圣哥达基线隧道塑性破裂圈！",
        yue: "增加阿爾卑斯山體埋深到2400米再加錨桿支護壓力，控制岩石爆裂塑性區！",
      },
      biggerIdea: {
        summary: "At 2,300 m beneath the Swiss Alps, lithostatic stress reaches ~62 MPa—amplified to >120 MPa tangential hoop stress at tunnel walls! Radial rock-bolts & steel arches confine the yielded plastic zone.",
        formula: "σ_θ(r) = σ₀(1 + a²/r²),   R_plastic = a·f(p_i, σ_cm)",
        note: "The 57 km Gotthard Base Tunnel is the world's longest and deepest rail tunnel.",
      },
      mount: (ctx) => mountGotthardRockburst(wrapCtx(ctx)),
    },
    {
      id: "early-warning-p-s-wave",
      tier: "phd",
      isExtra: true,
      icon: "📡",
      title: "Earthquake P-Wave Lead Time",
      prompt: "Drag fault epicenter distance R to compute P-wave vs S-wave alert lead time for rail & valves!",
      speech: {
        en: "Move the city farther from the fault rupture to measure precious seconds of early warning between fast P-waves and destructive S-waves!",
        fr: "Éloigne la ville de l’épicentre pour mesurer les précieuses secondes d’alerte entre l’onde P rapide et l’onde S !",
        zh: "拖动城市距震中距离，计算高速纵波P波与破坏性横波S波到达时间差提供的地震预警提前量！",
        yue: "拖動城市距離震央遠近，計出快P波同破壞性S波之間嘅寶貴地震預警時間！",
      },
      biggerIdea: {
        summary: "Primary compressional waves travel at ~6.0 km/s while destructive shear waves trail at ~3.4 km/s! Detecting P-waves near the fault gives cities 10–30 seconds to brake high-speed trains and shut gas mains.",
        formula: "Δt_lead = R (1/V_S − 1/V_P) − τ_proc",
        note: "Because light-speed radio signals outrun seismic waves, ShakeAlert warns distant cities before shaking arrives.",
      },
      mount: (ctx) => mountEarlyWarning(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("civil", "u8-extra-landmarks-labs", chapters);
  }
})();
