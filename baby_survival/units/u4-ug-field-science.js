/* Unit 4 (Undergraduate): Field Engineering, Hydrology, Celestial & Medical Triage (11 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabySurvKit;
  const EC = window.StemEngines?.common;
  const GW = window.StemEngines?.graph;
  const { clamp, lerp, safeDiv, fmt, dist, playWin, playWhistleTone, wrapCtx, wrapCtxLight, moveHandle, addReadout, ctrlRow, drawArrow, callout, makeStageBtn } = K;

  // 4.1 (Preserved): Wilderness First Aid & Hypothermia
  function mountFirstAid(ctx) {
    const svg = ctx.svg("Wilderness first aid and hypothermia treatment stage", "0 0 640 400");
    ctx.stage.append(svg);

    const cases = {
      wound: {
        title: "Fracture & Deep Trail Scrape",
        steps: [
          { id: "irrigate", label: "1. Irrigate Wound", icon: "💧" },
          { id: "dress", label: "2. Sterile Dressing", icon: "⬜" },
          { id: "splint", label: "3. Splint Joints", icon: "📏" },
          { id: "pulse", label: "4. Distal Pulse", icon: "❤️" },
        ],
      },
      hypo: {
        title: "Moderate Hypothermia Rescue",
        steps: [
          { id: "shelter", label: "1. Pad & Wind Block", icon: "⛺" },
          { id: "strip", label: "2. Remove Wet Gear", icon: "👕" },
          { id: "wrap", label: "3. Wool + Vapor Wrap", icon: "🧣" },
          { id: "sip", label: "4. Warm Sweet Drink", icon: "🍲" },
        ],
      },
    };

    let caseKey = "wound";
    let stepDone = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#fff1f2", stroke: "#e11d48", "stroke-width": 2 });
    const artLayer = ctx.shape(svg, "g", {});

    function render() {
      const spec = cases[caseKey];
      artLayer.replaceChildren();
      ctx.shape(artLayer, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 17, "font-weight": 800, text: `➕ ${spec.title}` });
      ctx.shape(artLayer, "rect", { x: 55, y: 66, width: 530, height: 185, rx: 18, fill: "#ffffff", stroke: "#fda4af", "stroke-width": 2 });
      if (caseKey === "wound") {
        ctx.shape(artLayer, "rect", { x: 120, y: 132, width: 320, height: 52, rx: 24, fill: "#fed7aa", stroke: "#c2410c", "stroke-width": 2.5 });
        ctx.shape(artLayer, "ellipse", { cx: 245, cy: 158, rx: 26, ry: 12, fill: stepDone >= 1 ? "#fecaca" : "#991b1b" });
        if (stepDone >= 2) {
          ctx.shape(artLayer, "rect", { x: 210, y: 135, width: 70, height: 46, rx: 8, fill: "#f8fafc", stroke: "#0284c7", "stroke-width": 2.5 });
        }
        if (stepDone >= 3) {
          ctx.shape(artLayer, "rect", { x: 135, y: 186, width: 295, height: 16, rx: 6, fill: "#0d7a5f" });
          ctx.shape(artLayer, "text", { x: 282, y: 218, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#0d7a5f", text: "Padded Splint Immobilizing Joint" });
        }
        if (stepDone >= 4) {
          ctx.shape(artLayer, "text", { x: 475, y: 166, "font-size": 28, text: "❤️" });
          ctx.shape(artLayer, "text", { x: 515, y: 164, "font-size": 13, "font-weight": 800, fill: "#15803d", text: "Pulse OK" });
        }
      } else {
        if (stepDone >= 1) ctx.shape(artLayer, "rect", { x: 120, y: 212, width: 380, height: 18, rx: 8, fill: "#ca8a04" });
        ctx.shape(artLayer, "ellipse", {
          cx: 310,
          cy: 168,
          rx: 130,
          ry: 38,
          fill: stepDone >= 3 ? "#b91c1c" : stepDone >= 2 ? "#b45309" : "#0369a1",
          stroke: "#334155",
          "stroke-width": 3,
        });
        ctx.shape(artLayer, "circle", { cx: 175, cy: 158, r: 22, fill: "#fed7aa", stroke: "#7c2d12", "stroke-width": 2.5 });
        ctx.shape(artLayer, "text", {
          x: 310,
          y: 174,
          "text-anchor": "middle",
          "font-size": 14,
          "font-weight": 800,
          fill: "#ffffff",
          text: stepDone === 0 ? "Wet & Shivering (33.5°C)" : stepDone === 4 ? "Core Stabilized (36.2°C) ✅" : "Rewarming Safely...",
        });
      }

      spec.steps.forEach((st, idx) => {
        const bx = 42 + idx * 144;
        const done = idx < stepDone;
        const next = idx === stepDone;
        const g = ctx.shape(artLayer, "g", {
          role: "button",
          tabindex: "0",
          "aria-label": st.label,
          style: "cursor:pointer",
          onclick: () => attemptStep(idx),
        });
        ctx.shape(g, "rect", {
          x: bx,
          y: 274,
          width: 132,
          height: 92,
          rx: 14,
          fill: done ? "#dcfce7" : next ? "#fef3c7" : "#f1f5f9",
          stroke: done ? "#16a34a" : next ? "#d97706" : "#cbd5e1",
          "stroke-width": next ? 3 : 2,
        });
        ctx.shape(g, "text", { x: bx + 66, y: 312, "text-anchor": "middle", "font-size": 26, text: done ? "✅" : st.icon });
        ctx.shape(g, "text", { x: bx + 66, y: 342, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, text: st.label.slice(3, 20) });
      });

      addReadout(ctx, [
        ["Protocol", spec.title],
        ["Completed", `${stepDone} / 4 steps`],
        ["Next Care", stepDone < 4 ? spec.steps[stepDone].label : "Complete ✅"],
      ]);
    }

    function attemptStep(idx) {
      if (idx === stepDone) {
        stepDone++;
        ctx.sfx.pop();
        if (stepDone === 4) {
          playWin(ctx);
          ctx.status("All 4 care steps completed in safe clinical order!", "good");
        } else {
          ctx.status(`Good! Next: ${cases[caseKey].steps[stepDone].label}`);
        }
      } else if (idx > stepDone) {
        ctx.status(`Wait — complete "${cases[caseKey].steps[stepDone].label}" first!`, "warn");
      }
      render();
    }

    function buildControls() {
      ctx.controls.replaceChildren();
      ctrlRow(ctx, [
        ctx.chipGroup(
          [
            ["wound", "➕ Wound & Splint"],
            ["hypo", "❄️ Hypothermia"],
          ],
          caseKey,
          (val) => { caseKey = val; stepDone = 0; buildControls(); render(); },
        ),
      ]);
      ctrlRow(ctx, cases[caseKey].steps.slice(0, 2).map((st, idx) => ctx.btn(`${st.icon} ${st.label}`, () => attemptStep(idx))));
      ctrlRow(ctx, [
        ...cases[caseKey].steps.slice(2, 4).map((st, idx) => ctx.btn(`${st.icon} ${st.label}`, () => attemptStep(idx + 2))),
        ctx.btn("↺ Reset", () => { stepDone = 0; ctx.sfx.pop(); render(); }),
      ]);
    }

    buildControls();
    render();
  }

  // 4.2 (Preserved): Emergency Signaling (Mirror, Whistle, SOS)
  function mountEmergencySignal(ctx) {
    const svg = ctx.svg("Emergency signaling mirror whistle and SOS lab", "0 0 640 400");
    ctx.stage.append(svg);

    let planeX = 80;
    let planeDir = 1;
    let aim = { x: 240, y: 95 };
    let flashLock = 0;
    let sosPlaced = [false, false, false];
    let whistleTaps = [];
    let whistleDone = false;
    let waveTick = 0;

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#bae6fd", stroke: "#0284c7", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 10, y: 235, width: 620, height: 155, rx: 14, fill: "#dcfce7" });
    ctx.shape(svg, "circle", { cx: 565, cy: 58, r: 28, fill: "#fde047" });
    ctx.shape(svg, "text", { x: 565, y: 67, "text-anchor": "middle", "font-size": 28, text: "☀️" });

    const skyLayer = ctx.shape(svg, "g", {});
    const groundLayer = ctx.shape(svg, "g", {});

    const aimHandle = ctx.handle(svg, aim.x, aim.y, {
      color: "#f59e0b",
      r: 14,
      hitR: 26,
      label: "✦",
      pulse: true,
      attrs: { "aria-label": "Aim rescue mirror flash at passing plane" },
      onDrag: (x, y) => {
        aim = { x: clamp(x, 40, 600), y: clamp(y, 35, 220) };
        render();
      },
    });

    function triggerWhistle() {
      const now = Date.now();
      playWhistleTone(2800, 0.2);
      waveTick = 6;
      whistleTaps = whistleTaps.filter((t) => now - t < 4500);
      whistleTaps.push(now);
      if (whistleTaps.length >= 3) {
        whistleDone = true;
        playWin(ctx);
        ctx.status("3-Blast International Distress Whistle Signal sent!", "good");
      } else {
        ctx.status(`Whistle blast ${whistleTaps.length}/3 — tap 3 times cleanly!`);
      }
      render();
    }

    function render() {
      moveHandle(aimHandle, aim.x, aim.y);

      skyLayer.replaceChildren();
      ctx.shape(skyLayer, "line", { x1: 565, y1: 58, x2: 110, y2: 315, stroke: "#fef08a", "stroke-width": 4, opacity: 0.7 });
      ctx.shape(skyLayer, "line", { x1: 110, y1: 315, x2: aim.x, y2: aim.y, stroke: "#facc15", "stroke-width": 6, opacity: 0.75 });
      ctx.shape(skyLayer, "rect", { x: 88, y: 298, width: 44, height: 30, rx: 6, fill: "#e2e8f0", stroke: "#475569", "stroke-width": 3 });

      const hitPlane = dist(aim.x, aim.y, planeX, 82) < 42;
      ctx.shape(skyLayer, "text", { x: planeX, y: 92, "text-anchor": "middle", "font-size": 36, text: "✈️" });
      if (hitPlane) {
        ctx.shape(skyLayer, "circle", { cx: planeX, cy: 82, r: 28, fill: "rgba(250, 204, 21, 0.45)", stroke: "#ca8a04", "stroke-width": 2.5 });
      }
      if (waveTick > 0) {
        ctx.shape(skyLayer, "circle", { cx: 110, cy: 310, r: 24 + (6 - waveTick) * 18, fill: "none", stroke: "#0ea5e9", "stroke-width": 3, opacity: waveTick / 6 });
      }

      groundLayer.replaceChildren();
      ["S", "O", "S"].forEach((letter, idx) => {
        const bx = 250 + idx * 102;
        const on = sosPlaced[idx];
        const g = makeStageBtn(ctx, groundLayer, `Toggle SOS letter ${letter}`, () => {
          sosPlaced[idx] = !sosPlaced[idx];
          ctx.sfx.pop();
          render();
        });
        ctx.shape(g, "rect", {
          x: bx,
          y: 266,
          width: 82,
          height: 82,
          rx: 14,
          fill: on ? "#c2410c" : "rgba(255,255,255,0.85)",
          stroke: on ? "#7c2d12" : "#64748b",
          "stroke-width": 3,
          "stroke-dasharray": on ? "none" : "6 4",
        });
        ctx.shape(g, "text", {
          x: bx + 41,
          y: 324,
          "text-anchor": "middle",
          "font-size": 44,
          "font-weight": 900,
          fill: on ? "#ffffff" : "#475569",
          text: letter,
        });
      });

      const sosDone = sosPlaced.every(Boolean);
      addReadout(ctx, [
        ["Mirror Flash Lock", `${Math.min(100, flashLock)}%`],
        ["Whistle Cadence", whistleDone ? "3-Blast SOS ✅" : `${whistleTaps.length} / 3 blasts`],
        ["Ground SOS", sosDone ? "High Contrast ✅" : `${sosPlaced.filter(Boolean).length} / 3 letters`],
      ]);
    }

    const timer = setInterval(() => {
      planeX += planeDir * 5.2;
      if (planeX > 560) planeDir = -1;
      if (planeX < 80) planeDir = 1;
      if (dist(aim.x, aim.y, planeX, 82) < 42) {
        flashLock = Math.min(100, flashLock + 8);
        if (flashLock === 100) ctx.status("Pilot spotted your heliograph mirror flash!", "good");
      }
      if (waveTick > 0) waveTick--;
      render();
    }, 90);
    ctx.onCleanup(() => clearInterval(timer));

    ctrlRow(ctx, [
      ctx.btn("📣 Whistle (Tap 3×)", triggerWhistle, { primary: true }),
      ctx.btn("⛺ Lay SOS Markers", () => { sosPlaced = [true, true, true]; ctx.sfx.pop(); render(); }),
      ctx.btn("↺ Reset", () => { flashLock = 0; whistleTaps = []; whistleDone = false; sosPlaced = [false, false, false]; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 4.3: Penman-Monteith Evapotranspiration & Arid Water Balance (UG)
  function mountPenmanET0(ctx) {
    let canopy = "open"; // "open" | "shaded"
    const wb = GW.create(ctx, {
      ariaLabel: "Penman-Monteith evapotranspiration vs net radiation",
      domain: [5, 35],
      range: [0, 14],
      axesOpts: { xLabel: "Rn (MJ/m²·d)", yLabel: "ET₀ (mm/d)" },
      handles: [{ id: "probe", x: 22, y: 7, color: "#d97706", label: "☀️", pulse: true }],
      fns: [
        {
          color: "var(--surv-svg-green)",
          fn: (rn, s) => {
            const rh = s.params.rh ?? 25;
            const u2 = s.params.u2 ?? 3.5;
            const tC = s.params.tC ?? 32;
            const es = 0.6108 * Math.exp((17.27 * tC) / (tC + 237.3));
            const vpd = es * (1 - rh / 100);
            const delta = (4098 * es) / Math.pow(tC + 237.3, 2);
            const gamma = 0.066;
            const shadeMult = canopy === "shaded" ? 0.35 : 1.0;
            const num = 0.408 * delta * (rn * shadeMult) + gamma * (900 / (tC + 273)) * u2 * vpd;
            const den = delta + gamma * (1 + 0.34 * u2);
            return clamp(safeDiv(num, den, 0), 0, 14);
          },
        },
      ],
      onEval: (s) => {
        const rn = s.handles.probe.x;
        const rh = s.params.rh ?? 25;
        const u2 = s.params.u2 ?? 3.5;
        const tC = s.params.tC ?? 32;
        const es = 0.6108 * Math.exp((17.27 * tC) / (tC + 237.3));
        const vpd = es * (1 - rh / 100);
        const delta = (4098 * es) / Math.pow(tC + 237.3, 2);
        const gamma = 0.066;
        const shadeMult = canopy === "shaded" ? 0.35 : 1.0;
        const et0 = clamp(safeDiv(0.408 * delta * (rn * shadeMult) + gamma * (900 / (tC + 273)) * u2 * vpd, delta + gamma * (1 + 0.34 * u2), 0), 0, 14);
        const catchArea = 4; // 4 m2 tarp
        const lossLiters = et0 * catchArea;
        return {
          status: canopy === "shaded" ? `Shade cuts net radiation & ET₀ to ${fmt(et0, 2)} mm/d!` : `Open desert ET₀ = ${fmt(et0, 2)} mm/d! Drag ☀️ or add shade!`,
          readout: [
            ["Net Radiation", `${fmt(rn, 1)} MJ/m²·d`],
            ["RH / Wind u₂", `${rh}% · ${u2} m/s`],
            ["Penman ET₀", `${fmt(et0, 2)} mm/day`],
            ["4m² Basin Loss", `${fmt(lossLiters, 1)} L/day`],
          ],
        };
      },
    });
    const st = wb.getState();
    st.params.rh = 25;
    st.params.u2 = 3.5;
    st.params.tC = 32;
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["open", "☀️ Open Desert"],
          ["shaded", "⛺ Shade Cloth"],
        ],
        canopy,
        (v) => { canopy = v; wb.render(); },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("💨 Wind: 1.5 / 3.5 / 6 m/s", () => {
        st.params.u2 = st.params.u2 === 3.5 ? 6.0 : st.params.u2 === 6.0 ? 1.5 : 3.5;
        ctx.sfx.pop();
        wb.render();
      }),
      ctx.btn("💧 RH: 15% / 45% / 75%", () => {
        st.params.rh = st.params.rh === 25 ? 45 : st.params.rh === 45 ? 75 : 25;
        ctx.sfx.pop();
        wb.render();
      }),
    ]);
    wb.render();
  }

  // 4.4: Celestial Sextant Latitude & Sun-Noon Longitude (UG)
  function mountSextantFix(ctx) {
    const svg = ctx.svg("Sextant altitude horizon mirror and solar noon chronometer", "0 0 640 400");
    ctx.stage.append(svg);

    let polarisDeg = 44; // 10..80 deg -> latitude
    let utcNoonHr = 16.5; // 12..24 -> longitude = (12 - utcNoon) * 15 deg

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const sexHandle = ctx.handle(handleLayer, 260, 140, {
      color: "#d97706",
      r: 13,
      hitR: 26,
      label: "🔭",
      pulse: true,
      attrs: { "aria-label": "Drag sextant angle arc" },
      onDrag: (px, py) => {
        const ang = (Math.atan2(280 - py, px - 95) * 180) / Math.PI;
        polarisDeg = clamp(Math.round(ang), 10, 80);
        render();
      },
    });

    const clkHandle = ctx.handle(handleLayer, 495, 250, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "⏱",
      attrs: { "aria-label": "Drag UTC chronometer noon time" },
      onDrag: (px, py) => {
        const ang = Math.atan2(px - 495, 195 - py);
        const norm = (ang / (Math.PI * 2) + 1) % 1;
        utcNoonHr = Number((12 + norm * 12).toFixed(1));
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      const rad = (polarisDeg * Math.PI) / 180;
      moveHandle(sexHandle, 95 + Math.cos(rad) * 165, 280 - Math.sin(rad) * 165);
      const clkAng = ((utcNoonHr - 12) / 12) * Math.PI * 2;
      moveHandle(clkHandle, 495 + Math.sin(clkAng) * 68, 195 - Math.cos(clkAng) * 68);

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "#0f172a", stroke: "#38bdf8", "stroke-width": 2 });
      // Horizon line
      ctx.shape(layer, "line", { x1: 35, y1: 280, x2: 365, y2: 280, stroke: "#38bdf8", "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: 60, y: 300, "font-size": 12, "font-weight": 700, fill: "#93c5fd", text: "Sea Horizon (0°)" });
      // Star sighting line
      ctx.shape(layer, "line", { x1: 95, y1: 280, x2: 95 + Math.cos(rad) * 210, y2: 280 - Math.sin(rad) * 210, stroke: "#fde047", "stroke-width": 3, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "text", { x: 95 + Math.cos(rad) * 222, y: 280 - Math.sin(rad) * 222, "text-anchor": "middle", "font-size": 22, text: "⭐" });

      // Chronometer dial on right
      ctx.shape(layer, "circle", { cx: 495, cy: 195, r: 68, fill: "#1e293b", stroke: "#38bdf8", "stroke-width": 3 });
      ctx.shape(layer, "line", { x1: 495, y1: 195, x2: 495 + Math.sin(clkAng) * 48, y2: 195 - Math.cos(clkAng) * 48, stroke: "#facc15", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 495, y: 294, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#f8fafc", text: `UTC Noon: ${fmt(utcNoonHr, 1)}h` });

      const lonDeg = (12 - utcNoonHr) * 15;
      const hh = Math.floor(utcNoonHr);
      const mm = Math.round((utcNoonHr - hh) * 60);
      callout(ctx, layer, 320, 42, `Fix: ${polarisDeg}° N, ${Math.abs(lonDeg).toFixed(1)}° ${lonDeg >= 0 ? "E" : "W"}`, {
        bg: "#1e293b",
        stroke: "#38bdf8",
        color: "#fde047",
        fontSize: 14,
      });

      ctx.status("Drag 🔭 to match Polaris elevation (Latitude) and ⏱ for local Solar Noon (Longitude)!");
      addReadout(ctx, [
        ["Polaris Alt h", `${polarisDeg}° ⇒ ${polarisDeg}° N`],
        ["UTC Local Noon", `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")} UTC`],
        ["Longitude λ", `${Math.abs(lonDeg).toFixed(1)}° ${lonDeg >= 0 ? "East" : "West"}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚓ Halifax (44°N, 63°W)", () => { polarisDeg = 44; utcNoonHr = 16.2; playWin(ctx); render(); }),
      ctx.btn("🏝️ Honolulu (21°N, 158°W)", () => { polarisDeg = 21; utcNoonHr = 22.5; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 4.5: Psychrometric Wet-Bulb Heat-Stroke Boundary Tw = 35°C (UG)
  function mountWetBulbLimit(ctx) {
    const svg = ctx.svg("Psychrometric wet-bulb survivability boundary at 35C", "0 0 640 400");
    ctx.stage.append(svg);

    let dryC = 38; // 20..52 C
    let rh = 65; // 10..100 %

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function wetBulbStull(T, RH) {
      return (
        T * Math.atan(0.151977 * Math.sqrt(RH + 8.313659)) +
        Math.atan(T + RH) -
        Math.atan(RH - 1.676331) +
        0.00391838 * Math.pow(RH, 1.5) * Math.atan(0.023101 * RH) -
        4.686035
      );
    }

    const ptHandle = ctx.handle(handleLayer, 320, 200, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "🌡️",
      pulse: true,
      attrs: { "aria-label": "Drag air temperature T and relative humidity RH" },
      onDrag: (px, py) => {
        dryC = clamp(Math.round(((px - 66) / 510) * 32 + 20), 20, 52);
        rh = clamp(Math.round(100 - ((py - 44) / 290) * 90), 10, 100);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      const map = EC.axes(ctx, layer, { x: 66, y: 44, w: 510, h: 290 }, { x: [20, 52], y: [10, 100] }, { xLabel: "Dry-Bulb T (°C)", yLabel: "RH (%)" });

      moveHandle(ptHandle, map.toSvgX(dryC), map.toSvgY(rh));

      // Draw Tw = 31°C caution & Tw = 35°C lethal curves
      for (const [targetTw, col, dash] of [[31, "var(--surv-svg-amber)", "6 4"], [35, "var(--surv-svg-coral)", null]]) {
        const pts = [];
        for (let T = 31; T <= 52; T += 0.5) {
          let lo = 10, hi = 100;
          for (let it = 0; it < 14; it++) {
            const mid = 0.5 * (lo + hi);
            if (wetBulbStull(T, mid) < targetTw) lo = mid;
            else hi = mid;
          }
          const rSol = 0.5 * (lo + hi);
          if (rSol >= 10 && rSol <= 99) {
            pts.push(`${pts.length === 0 ? "M" : "L"}${fmt(map.toSvgX(T), 1)},${fmt(map.toSvgY(rSol), 1)}`);
          }
        }
        if (pts.length >= 2) ctx.shape(layer, "path", { d: pts.join(" "), fill: "none", stroke: col, "stroke-width": 3, "stroke-dasharray": dash });
      }

      const tw = wetBulbStull(dryC, rh);
      const zone = tw >= 35 ? "Lethal Limit (No Sweat Cooling!)" : tw >= 31 ? "Severe Heat-Stroke Risk" : "Sweat Evaporation Works ✅";
      callout(ctx, layer, 235, 74, `Tw = ${fmt(tw, 1)}°C · ${tw >= 35 ? "≥ 35°C LIMIT!" : tw >= 31 ? "Danger" : "Survivable"}`, {
        color: tw >= 35 ? "var(--surv-svg-coral)" : tw >= 31 ? "var(--surv-svg-amber)" : "var(--surv-svg-green)",
        fontSize: 13,
      });

      ctx.status(zone, tw >= 35 ? "danger" : tw >= 31 ? "warn" : "good");
      addReadout(ctx, [
        ["Dry-Bulb T", `${dryC} °C`],
        ["Relative Humidity", `${rh} %`],
        ["Wet-Bulb Tw", `${fmt(tw, 1)} °C`],
        ["Status", tw >= 35 ? "Uncompensable ⚠️" : "Compensable ✅"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🏜️ Dry 46°C / 15% RH", () => { dryC = 46; rh = 15; playWin(ctx); render(); }),
      ctx.btn("🌴 Humid 38°C / 85% RH", () => { dryC = 38; rh = 85; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 4.6: Avalanche Snowpack Slab Shear vs Slope Angle (UG)
  function mountAvalancheShear(ctx) {
    const svg = ctx.svg("Avalanche snowpack slab Mohr-Coulomb shear stability", "0 0 640 400");
    ctx.stage.append(svg);

    let slopeDeg = 38; // 15..55 deg
    let weakLayer = "hoar"; // "hoar" (low cohesion) | "bonded"
    let slabThickM = 0.8;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const angleHandle = ctx.handle(handleLayer, 320, 160, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "⛰",
      pulse: true,
      attrs: { "aria-label": "Drag mountain slope angle between 15 and 55 degrees" },
      onDrag: (px, py) => {
        const ang = (Math.atan2(320 - py, px - 120) * 180) / Math.PI;
        slopeDeg = clamp(Math.round(ang), 15, 55);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      const rad = (slopeDeg * Math.PI) / 180;
      const hx = 120 + Math.cos(rad) * 260;
      const hy = 320 - Math.sin(rad) * 260;
      moveHandle(angleHandle, hx, hy);

      const rho = 260; // kg/m3 slab
      const g = 9.81;
      const sigmaN = (rho * g * slabThickM * Math.cos(rad) * Math.cos(rad)) / 1000; // kPa
      const tau = (rho * g * slabThickM * Math.sin(rad) * Math.cos(rad)) / 1000; // kPa
      const c = weakLayer === "hoar" ? 0.35 : 1.15; // kPa
      const phi = (weakLayer === "hoar" ? 26 : 36) * (Math.PI / 180);
      const strength = c + sigmaN * Math.tan(phi);
      const fs = safeDiv(strength, tau, 9.9);
      const primeZone = slopeDeg >= 30 && slopeDeg <= 45;

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-sky)", stroke: "var(--surv-svg-blue)", "stroke-width": 2 });
      // Slope triangle
      ctx.shape(layer, "polygon", { points: `120,320 ${hx.toFixed(1)},${hy.toFixed(1)} ${hx.toFixed(1)},320`, fill: "#475569" });
      // Snow slab layer on slope
      const nx = -Math.sin(rad) * 26;
      const ny = -Math.cos(rad) * 26;
      ctx.shape(layer, "polygon", {
        points: `120,320 ${hx.toFixed(1)},${hy.toFixed(1)} ${(hx + nx).toFixed(1)},${(hy + ny).toFixed(1)} ${(120 + nx).toFixed(1)},${(320 + ny).toFixed(1)}`,
        fill: fs < 1.0 ? "#fecdd3" : "#ffffff",
        stroke: fs < 1.0 ? "#be123c" : "#0369a1",
        "stroke-width": 2.5,
      });

      // Skier on mid-slope
      const mx = (120 + hx) / 2 + nx * 1.1;
      const my = (320 + hy) / 2 + ny * 1.1;
      ctx.shape(layer, "text", { x: mx, y: my, "text-anchor": "middle", "font-size": 24, text: "⛷️" });

      callout(
        ctx,
        layer,
        460,
        62,
        `Slope ${slopeDeg}° · FS = ${fmt(fs, 2)} ${fs < 1.0 ? "(SLAB RELEASE!)" : primeZone ? "(Prime 30–45°)" : "(Stable ✅)"}`,
        { color: fs < 1.0 ? "var(--surv-svg-coral)" : primeZone ? "var(--surv-svg-amber)" : "var(--surv-svg-green)", fontSize: 13 },
      );

      ctx.status(
        fs < 1.0 ? "Factor of Safety < 1.0 on buried surface hoar — avalanche triggers!" : primeZone ? "30°–45° is prime avalanche terrain; avoid weak-layer slopes!" : "Lower-angle (<25°) slopes hold snowpack safely.",
        fs < 1.0 ? "danger" : primeZone ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Slope Angle θ", `${slopeDeg}°`],
        ["Driving Shear τ", `${fmt(tau, 2)} kPa`],
        ["Layer Strength", `${fmt(strength, 2)} kPa`],
        ["Factor of Safety", `${fmt(fs, 2)} ${fs < 1 ? "⚠️" : "✅"}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["hoar", "❄️ Weak Hoar Layer"],
          ["bonded", "🧊 Well-Bonded"],
        ],
        weakLayer,
        (v) => { weakLayer = v; render(); },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⛰️ Test 22° Safe", () => { slopeDeg = 22; playWin(ctx); render(); }),
      ctx.btn("⚠️ Test 38° Prime", () => { slopeDeg = 38; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 4.7: River Crossing Hydrodynamic Drag & Froude Number (UG)
  function mountRiverCrossing(ctx) {
    const svg = ctx.svg("River crossing hydrodynamic drag and Froude stability", "0 0 640 400");
    ctx.stage.append(svg);

    let depthM = 0.85; // 0.2..1.5 m
    let velMs = 1.4; // 0.3..3.0 m/s
    let formation = "solo"; // "solo" | "wedge"

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const flowHandle = ctx.handle(handleLayer, 320, 200, {
      color: "#0284c7",
      r: 13,
      hitR: 26,
      label: "🌊",
      pulse: true,
      attrs: { "aria-label": "Drag river velocity (x) and depth (y)" },
      onDrag: (px, py) => {
        velMs = clamp(Number((((px - 80) / 480) * 2.7 + 0.3).toFixed(2)), 0.3, 3.0);
        depthM = clamp(Number((((330 - py) / 240) * 1.3 + 0.2).toFixed(2)), 0.2, 1.5);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      const hx = 80 + ((velMs - 0.3) / 2.7) * 480;
      const hy = 330 - ((depthM - 0.2) / 1.3) * 240;
      moveHandle(flowHandle, hx, hy);

      const rho = 1000;
      const cd = formation === "wedge" ? 0.68 : 1.1;
      const area = 0.45 * depthM;
      const dragN = 0.5 * rho * cd * area * velMs * velMs;
      const froude = velMs / Math.sqrt(9.81 * depthM);
      const hvRule = depthM * velMs;
      const limitN = formation === "wedge" ? 480 : 280;
      const safe = dragN <= limitN && hvRule <= 1.05;

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      const map = EC.axes(ctx, layer, { x: 66, y: 44, w: 510, h: 290 }, { x: [0.3, 3.0], y: [0.2, 1.5] }, { xLabel: "Flow v (m/s)", yLabel: "Depth h (m)" });

      // Rule of thumb curve h * v = 1.0 m2/s
      const pts = [];
      for (let v = 0.68; v <= 3.0; v += 0.08) {
        const h = clamp(1.0 / v, 0.2, 1.5);
        pts.push(`${pts.length === 0 ? "M" : "L"}${fmt(map.toSvgX(v), 1)},${fmt(map.toSvgY(h), 1)}`);
      }
      ctx.shape(layer, "path", { d: pts.join(" "), fill: "none", stroke: "var(--surv-svg-coral)", "stroke-width": 3, "stroke-dasharray": "6 4" });

      callout(ctx, layer, 425, 74, `Drag = ${Math.round(dragN)} N · Fr = ${fmt(froude, 2)}`, {
        color: safe ? "var(--surv-svg-green)" : "var(--surv-svg-coral)",
        fontSize: 13,
      });

      ctx.status(
        safe ? "Safe ford! Drag stays below body friction limit." : "Sweeping flood force (v² scaling)! Use 3-person wedge or seek wider shallow braid!",
        safe ? "good" : "danger",
      );
      addReadout(ctx, [
        ["Hydro Drag F_d", `${Math.round(dragN)} N`],
        ["Froude Fr", `${fmt(froude, 2)} ${froude >= 1 ? "(Supercritical!)" : "(Subcritical)"}`],
        ["h × v Index", `${fmt(hvRule, 2)} m²/s`],
        ["Formation", formation === "wedge" ? "3-Hiker Wedge" : "Solo Hiker"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["solo", "🥾 Solo Crossing"],
          ["wedge", "🔺 3-Person Wedge"],
        ],
        formation,
        (v) => { formation = v; render(); },
      ),
    ]);
    render();
  }

  // 4.8: High-Altitude Alveolar Oxygen P_AO2 & Acclimatization (UG)
  function mountAlveolarOxygen(ctx) {
    let acclim = "unacclimated"; // "unacclimated" | "acclimated"
    const wb = GW.create(ctx, {
      ariaLabel: "Barometric pressure and alveolar oxygen curve vs altitude",
      domain: [0, 9],
      range: [0, 115],
      axesOpts: { xLabel: "Altitude (km)", yLabel: "P_AO₂ (mmHg)" },
      handles: [{ id: "alt", x: 5.4, y: 50, color: "#0369a1", label: "⛰", pulse: true }],
      fns: [
        {
          color: "var(--surv-svg-blue)",
          fn: (km) => {
            const pb = 760 * Math.exp(-km / 8.4);
            const paco2 = acclim === "acclimated" ? Math.max(16, 40 - km * 2.8) : Math.max(26, 40 - km * 1.3);
            return clamp(0.209 * (pb - 47) - paco2 / 0.85, 0, 115);
          },
        },
      ],
      onEval: (s) => {
        const km = s.handles.alt.x;
        const pb = 760 * Math.exp(-km / 8.4);
        const paco2 = acclim === "acclimated" ? Math.max(16, 40 - km * 2.8) : Math.max(26, 40 - km * 1.3);
        const pao2 = clamp(0.209 * (pb - 47) - paco2 / 0.85, 0, 115);
        const spo2 = clamp(100 * (Math.pow(pao2, 2.7) / (Math.pow(pao2, 2.7) + Math.pow(27, 2.7))), 25, 100);
        return {
          status: pao2 < 42 ? `Severe hypoxia at ${fmt(km, 1)} km! Acclimatize or descend!` : `Alveolar P_AO₂ = ${fmt(pao2, 1)} mmHg (SpO₂ ≈ ${Math.round(spo2)}%)`,
          tone: pao2 < 42 ? "danger" : pao2 < 60 ? "warn" : "good",
          readout: [
            ["Altitude", `${Math.round(km * 1000)} m`],
            ["Barometric P_B", `${Math.round(pb)} mmHg`],
            ["Alveolar P_AO₂", `${fmt(pao2, 1)} mmHg`],
            ["Arterial SpO₂", `${Math.round(spo2)} %`],
          ],
        };
      },
    });
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["unacclimated", "Unacclimated"],
          ["acclimated", "Acclimatized (Hypervent.)"],
        ],
        acclim,
        (v) => { acclim = v; wb.render(); },
      ),
    ]);
    wb.render();
  }

  // 4.9: Solar Photovoltaic + LiFePO4 Off-Grid Sizing (UG)
  function mountSolarLiFePO4(ctx) {
    const svg = ctx.svg("Off-grid solar PV and LiFePO4 battery sizing calculator", "0 0 640 400");
    ctx.stage.append(svg);

    let panelW = 200; // 50..600 W
    let sunHours = 4.5; // 1.5..7.5 PSH
    let loadWhDay = 600;
    let tiltDeg = 35;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pvHandle = ctx.handle(handleLayer, 320, 326, {
      color: "#d97706",
      r: 13,
      hitR: 26,
      label: "☀️",
      pulse: true,
      attrs: { "aria-label": "Drag solar array wattage from 50W to 600W" },
      onDrag: (px) => {
        panelW = clamp(Math.round(((px - 90) / 460) * 550 + 50), 50, 600);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      moveHandle(pvHandle, 90 + ((panelW - 50) / 550) * 460, 326);

      const tiltEff = clamp(Math.cos(((tiltDeg - 38) * Math.PI) / 180), 0.72, 1.0);
      const genWh = panelW * sunHours * 0.82 * tiltEff;
      const netWh = genWh - loadWhDay;
      const battReqWh = (loadWhDay * 2) / (0.92 * 0.8); // 2 days autonomy, 80% DoD LiFePO4
      const ok = netWh >= 0;

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      callout(ctx, layer, 320, 42, `PV ${panelW}W × ${sunHours}h = ${Math.round(genWh)} Wh/d vs Load ${loadWhDay} Wh/d`, {
        color: ok ? "var(--surv-svg-green)" : "var(--surv-svg-coral)",
        fontSize: 13,
      });

      // Solar panel tilt graphic + battery gauge
      ctx.shape(layer, "rect", { x: 90, y: 135, width: 170, height: 88, rx: 10, fill: "#1e3a8a", stroke: "#60a5fa", "stroke-width": 3, transform: `rotate(${-tiltDeg * 0.45} 175 180)` });
      ctx.shape(layer, "rect", { x: 375, y: 104, width: 155, height: 156, rx: 16, fill: "var(--surv-svg-panel-alt)", stroke: ok ? "var(--surv-svg-green)" : "var(--surv-svg-coral)", "stroke-width": 3 });
      const socPct = clamp(Math.round((genWh / loadWhDay) * 85), 15, 100);
      const fillH = Math.round((socPct / 100) * 124);
      ctx.shape(layer, "rect", { x: 388, y: 244 - fillH, width: 129, height: fillH, rx: 8, fill: ok ? "var(--surv-svg-green)" : "var(--surv-svg-amber)" });
      callout(ctx, layer, 452, 182, `${Math.round(battReqWh)} Wh`, { fontSize: 15 });
      callout(ctx, layer, 452, 212, "2-Day LiFePO4", { fontSize: 12 });

      ctx.shape(layer, "line", { x1: 90, y1: 326, x2: 550, y2: 326, stroke: "var(--surv-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Drag ☀️ Solar Array: ${panelW} W` });

      ctx.status(ok ? "Solar generation covers daily base-camp load with surplus!" : "Energy deficit! Increase solar wattage or cut load!", ok ? "good" : "warn");
      addReadout(ctx, [
        ["Daily Solar Gen", `${Math.round(genWh)} Wh/d`],
        ["Daily Load", `${loadWhDay} Wh/d`],
        ["LiFePO4 Bank", `${fmt(battReqWh / 1000, 2)} kWh (80% DoD)`],
        ["Net Balance", `${netWh >= 0 ? "+" : ""}${Math.round(netWh)} Wh/d`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("☁️ Winter PSH (2.5h)", () => { sunHours = 2.5; ctx.sfx.pop(); render(); }),
      ctx.btn("☀️ Summer PSH (5.5h)", () => { sunHours = 5.5; ctx.sfx.pop(); render(); }),
      ctx.btn("⚡ Load: 400 / 800Wh", () => { loadWhDay = loadWhDay === 600 ? 800 : loadWhDay === 800 ? 400 : 600; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 4.10: Emergency Wilderness Triage START Sorting (UG)
  function mountStartTriage(ctx) {
    const svg = ctx.svg("START mass casualty triage RPM sorting board", "0 0 640 400");
    ctx.stage.append(svg);

    const patients = [
      { id: 0, name: "Hiker A", walks: true, rr: 18, crt: 1.5, obeys: true, ans: "Green", clue: "Able to walk away safely", pick: null, checked: false },
      { id: 1, name: "Hiker B", walks: false, rr: 34, crt: 2.0, obeys: true, ans: "Red", clue: "Breathing 34/min (>30!)", pick: null, checked: false },
      { id: 2, name: "Hiker C", walks: false, rr: 22, crt: 1.8, obeys: true, ans: "Yellow", clue: "Cannot walk; RPM all normal", pick: null, checked: false },
      { id: 3, name: "Hiker D", walks: false, rr: 0, crt: 4.0, obeys: false, ans: "Black", clue: "Apneic even after airway tilt", pick: null, checked: false },
    ];
    let sel = 0;

    const layer = ctx.shape(svg, "g", {});

    function assignTag(tag) {
      const p = patients[sel];
      p.checked = true;
      p.pick = tag;
      if (patients.every((x) => x.pick === x.ans)) playWin(ctx);
      else ctx.sfx.pop();
      render();
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      callout(ctx, layer, 320, 42, "START Triage: 1. Walk? → 2. Resp >30? → 3. Perfusion >2s? → 4. Mental?", { fontSize: 12.5 });

      patients.forEach((p, idx) => {
        const px = 38 + idx * 144;
        const active = idx === sel;
        const tagColors = { Green: "#16a34a", Yellow: "#ca8a04", Red: "#dc2626", Black: "#1e293b" };
        const btn = makeStageBtn(ctx, layer, `Inspect ${p.name}`, () => {
          sel = idx;
          p.checked = true;
          ctx.sfx.pop();
          render();
        });
        ctx.shape(btn, "rect", {
          x: px,
          y: 78,
          width: 132,
          height: 158,
          rx: 14,
          fill: "var(--surv-svg-panel-alt)",
          stroke: active ? "var(--surv-svg-blue)" : "var(--surv-svg-panel-stroke)",
          "stroke-width": active ? 3.5 : 2,
        });
        ctx.shape(btn, "text", { x: px + 66, y: 104, "text-anchor": "middle", "font-size": 14, "font-weight": 800, text: p.name });
        ctx.shape(btn, "text", { x: px + 66, y: 134, "text-anchor": "middle", "font-size": 12, "font-weight": 700, text: p.checked ? `Walk: ${p.walks ? "Yes" : "No"}` : "Tap to Check" });
        ctx.shape(btn, "text", { x: px + 66, y: 156, "text-anchor": "middle", "font-size": 12, "font-weight": 700, text: p.checked ? `RR: ${p.rr}/m` : "RPM Vitals" });
        ctx.shape(btn, "text", { x: px + 66, y: 178, "text-anchor": "middle", "font-size": 12, "font-weight": 700, text: p.checked ? `CRT: ${p.crt}s` : "" });
        ctx.shape(btn, "rect", {
          x: px + 18,
          y: 194,
          width: 96,
          height: 28,
          rx: 8,
          fill: p.pick ? tagColors[p.pick] : "var(--surv-svg-panel)",
          stroke: "var(--surv-svg-panel-stroke)",
          "stroke-width": 1.5,
        });
        ctx.shape(btn, "text", {
          x: px + 66,
          y: 213,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          fill: p.pick ? "#ffffff" : "var(--surv-svg-muted)",
          text: p.pick ? `${p.pick} ${p.pick === p.ans ? "✓" : "↺"}` : "Untagged",
        });
      });

      const cur = patients[sel];
      callout(ctx, layer, 320, 286, `${cur.name}: ${cur.checked ? cur.clue : "Tap patient card to assess RPM vitals"}`, { fontSize: 13 });
      const solved = patients.filter((x) => x.pick === x.ans).length;
      ctx.status(solved === 4 ? "All 4 casualties accurately tagged under 60s!" : `Sorted ${solved}/4 accurately — tap a patient, then assign tag!`, solved === 4 ? "good" : "");
      addReadout(ctx, [
        ["Active Patient", cur.name],
        ["RPM Vitals", cur.checked ? `RR ${cur.rr}, CRT ${cur.crt}s` : "Not checked"],
        ["Correct Tags", `${solved} / 4`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🟩 Green (Minor)", () => assignTag("Green")),
      ctx.btn("🟨 Yellow (Delay)", () => assignTag("Yellow")),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🟥 Red (Immed.)", () => assignTag("Red")),
      ctx.btn("⬛ Black (Expect.)", () => assignTag("Black")),
    ]);
    render();
  }

  // 4.11: Bio-Sand & Activated-Carbon Adsorption Isotherms (UG)
  function mountCarbonIsotherm(ctx) {
    let model = "langmuir"; // "langmuir" | "freundlich"
    const wb = GW.create(ctx, {
      ariaLabel: "Activated carbon adsorption isotherm q_e vs equilibrium concentration",
      domain: [0, 100],
      range: [0, 220],
      axesOpts: { xLabel: "C_e (mg/L)", yLabel: "q_e (mg/g)" },
      handles: [{ id: "ce", x: 40, y: 120, color: "#0d7a5f", label: "⚗️", pulse: true }],
      fns: [
        {
          color: "var(--surv-svg-green)",
          fn: (ce, s) => {
            const qm = 200;
            const kL = s.params.kL ?? 0.06;
            if (model === "langmuir") return safeDiv(qm * kL * ce, 1 + kL * ce, 0);
            return clamp(22 * Math.pow(Math.max(0, ce), 0.45), 0, 220);
          },
        },
      ],
      onEval: (s) => {
        const ce = s.handles.ce.x;
        const qm = 200;
        const kL = s.params.kL ?? 0.06;
        const qe = model === "langmuir" ? safeDiv(qm * kL * ce, 1 + kL * ce, 0) : clamp(22 * Math.pow(Math.max(0, ce), 0.45), 0, 220);
        const satPct = clamp((qe / qm) * 100, 0, 100);
        return {
          status: `Carbon loading q_e = ${fmt(qe, 1)} mg/g (${Math.round(satPct)}% monolayer saturation)`,
          readout: [
            ["Isotherm Model", model === "langmuir" ? "Langmuir Monolayer" : "Freundlich Empirical"],
            ["Toxin C_e", `${fmt(ce, 1)} mg/L`],
            ["Adsorbed q_e", `${fmt(qe, 1)} mg/g`],
            ["Bed Saturation", `${Math.round(satPct)} %`],
          ],
        };
      },
    });
    const st = wb.getState();
    st.params.kL = 0.06;
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["langmuir", "Langmuir"],
          ["freundlich", "Freundlich"],
        ],
        model,
        (v) => { model = v; wb.render(); },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⚗️ Affinity K: Low / High", () => {
        st.params.kL = st.params.kL === 0.06 ? 0.14 : 0.06;
        ctx.sfx.pop();
        wb.render();
      }),
    ]);
    wb.render();
  }

  const chapters = [
    {
      id: "first-aid",
      tier: "ug",
      icon: "➕",
      title: "First Aid & Hypothermia",
      prompt: "Follow the safe clinical care order for wounds, splints, and hypothermia.",
      speech: {
        en: "Clean the wound, splint above and below the joint, and insulate gently.",
        fr: "Nettoie la plaie, pose une attelle sur les articulations et isole au sec.",
        zh: "先冲洗伤口再跨关节固定，失温时脱湿衣保暖。",
        yue: "先沖洗傷口再跨關節固定，失溫時換乾衫保暖。",
      },
      biggerIdea: {
        summary: "Irrigating debris prevents infection; splinting both adjacent joints stops fracture motion; dry insulation + vapor barriers prevent cold afterdrop.",
        formula: "Splint Span = Joint_proximal + Fracture + Joint_distal",
        note: "Never rub frostbitten tissue or give fluids to an unresponsive patient.",
      },
      mount: (ctx) => mountFirstAid(wrapCtxLight(ctx)),
    },
    {
      id: "emergency-signal",
      tier: "ug",
      icon: "📣",
      title: "Rescue Signaling",
      prompt: "Aim the mirror dot onto the plane, tap 3 whistle blasts, and set SOS.",
      speech: {
        en: "Flash the mirror at the airplane, blow three whistle blasts, and build SOS.",
        fr: "Envoie l'éclat du miroir vers l'avion, siffle trois coups et trace SOS.",
        zh: "用反光镜瞄准飞机，吹三声哨子，摆出求救标志。",
        yue: "用反光鏡射向飛機，吹三聲哨子，擺出求救標誌。",
      },
      biggerIdea: {
        summary: "A heliograph mirror reflects ~7 million candela over 30 km. Three uniform signals mark international distress.",
        formula: "θ_reflect = θ_incident   |   Distress = 3 × Signal",
        note: "Clearings with strong figure-ground contrast maximize aerial search detection.",
      },
      mount: (ctx) => mountEmergencySignal(wrapCtxLight(ctx)),
    },
    {
      id: "penman-evapotranspiration",
      tier: "ug",
      icon: "🌾",
      title: "Penman-Monteith ET₀",
      prompt: "Drag solar radiation R_n and toggle shade cloth to minimize desert water evaporation!",
      speech: {
        en: "Combine solar radiation with vapor pressure deficit to predict how fast water evaporates!",
        fr: "Combine rayonnement solaire et déficit de vapeur pour calculer l'évaporation !",
        zh: "结合太阳净辐射与水汽压差，定量计算荒漠蒸发散失水量！",
        yue: "結合太陽淨輻射同水汽壓差，計算沙漠水分蒸發損耗！",
      },
      biggerIdea: {
        summary: "The FAO-56 Penman-Monteith equation couples radiant energy supply with aerodynamic vapor-pressure transport across wind speed u₂.",
        formula: "ET₀ = [0.408 Δ(R_n−G) + γ(900/(T+273)) u₂ VPD] / [Δ + γ(1+0.34 u₂)]",
        note: "Covering open water basins with shade cloth cuts R_n by ~65%, saving liters every day.",
      },
      mount: (ctx) => mountPenmanET0(wrapCtx(ctx)),
    },
    {
      id: "sextant-celestial-fix",
      tier: "ug",
      icon: "🔭",
      title: "Celestial Sextant Fix",
      prompt: "Sight Polaris elevation with the sextant and set UTC sun-noon clock to fix position!",
      speech: {
        en: "Polaris height above the horizon equals your latitude, and sun noon vs UTC reveals longitude!",
        fr: "La hauteur de l'Étoile Polaire donne la latitude et midi solaire donne la longitude !",
        zh: "北极星仰角就是你的纬度，当地正午与世界时之差定出经度！",
        yue: "北極星仰角等於緯度，當地正午同世界時嘅時差就計到經度！",
      },
      biggerIdea: {
        summary: "Because Earth rotates 360° every 24 hours (15° per hour), every 4 minutes of local noon offset shifts longitude by 1°.",
        formula: "φ ≈ h_Polaris   |   λ = 15° · (12:00 − UTC_local_noon)",
        note: "John Harrison's marine chronometer finally solved longitude accuracy at sea.",
      },
      mount: (ctx) => mountSextantFix(wrapCtx(ctx)),
    },
    {
      id: "wet-bulb-heat-stroke",
      tier: "ug",
      icon: "🌡️",
      title: "Wet-Bulb Limit 35°C",
      prompt: "Drag temperature and relative humidity across the fatal 35°C wet-bulb boundary!",
      speech: {
        en: "When wet-bulb temperature reaches 35 degrees, sweat stops evaporating and cooling fails!",
        fr: "À 35 degrés de bulbe humide, la sueur ne s'évapore plus pour refroidir le corps !",
        zh: "当湿球温度到达三十五度，汗液无法蒸发散热，人体将失去降温能力！",
        yue: "當濕球溫度去到三十五度，汗水唔再蒸發散熱，好容易致命！",
      },
      biggerIdea: {
        summary: "Wet-bulb temperature T_w is the lowest temperature air can reach via evaporative cooling. Above T_w ≈ 35°C, a 35°C skin surface can no longer shed metabolic heat.",
        formula: "T_w ≥ 35°C ⇒ E_max → 0 (Uncompensable Heat Stress)",
        note: "Even dry-bulb 38°C at 85% RH pushes T_w past 35°C, whereas 46°C at 15% RH stays below 26°C.",
      },
      mount: (ctx) => mountWetBulbLimit(wrapCtx(ctx)),
    },
    {
      id: "avalanche-slab-shear",
      tier: "ug",
      icon: "🏔️",
      title: "Avalanche Slab Shear",
      prompt: "Tilt the mountain slope through 30°–45° to compare snow slab shear vs layer strength!",
      speech: {
        en: "Avalanches strike most between thirty and forty-five degrees when weak layers snap!",
        fr: "Les avalanches frappent surtout entre 30 et 45 degrés quand la couche fragile cède !",
        zh: "三十到四十五度雪坡最危险，一旦剪切应力超过弱层强度就会雪崩！",
        yue: "三十到四十五度雪坡最容易雪崩，弱層一斷成塊雪就會滑落！",
      },
      biggerIdea: {
        summary: "Mohr-Coulomb snowpack stability pits driving shear stress τ = ρgh sinθ cosθ against cohesive plus frictional strength c + σ_n tanφ.",
        formula: "FS = (c + ρgh cos²θ tanφ) / (ρgh sinθ cosθ)",
        note: "Below 25° shear is low; above 50° snow sluffs continuously instead of building thick slabs.",
      },
      mount: (ctx) => mountAvalancheShear(wrapCtx(ctx)),
    },
    {
      id: "river-froude-crossing",
      tier: "ug",
      icon: "🌊",
      title: "River Drag & Froude",
      prompt: "Drag depth h and velocity v to test quadratic hydrodynamic drag and Froude limits!",
      speech: {
        en: "Doubling river speed quadruples the pushing force—cross in a team wedge at shallow braids!",
        fr: "Doubler la vitesse du courant quadruple la poussée : traverse en triangle à trois !",
        zh: "水流速度翻倍会让冲击力变成四倍，过河要选浅滩并三人三角编队！",
        yue: "水流速度倍增會令推力變成四倍，過河要揀淺位同三人三角隊形！",
      },
      biggerIdea: {
        summary: "Hydrodynamic drag scales with v² and submerged area. When depth × velocity exceeds ~1.0 m²/s or Froude Fr ≥ 1, solo wading becomes unstable.",
        formula: "F_d = ½ ρ C_d A v²   |   Fr = v / √(gh)",
        note: "A 3-person wedge cuts effective drag coefficient C_d and braces upstream.",
      },
      mount: (ctx) => mountRiverCrossing(wrapCtx(ctx)),
    },
    {
      id: "altitude-alveolar-oxygen",
      tier: "ug",
      icon: "⛰️",
      title: "Alveolar O₂ P_AO2",
      prompt: "Climb from sea level to 8,848 m and compare unacclimated vs acclimatized P_AO₂!",
      speech: {
        en: "Air keeps 21% oxygen everywhere, yet falling pressure starves the lungs on high peaks!",
        fr: "L'air garde 21% d'oxygène, mais la basse pression réduit la pression alvéolaire en altitude !",
        zh: "高海拔空气仍含两成一氧气，但气压骤降让肺泡氧分压跌破安全线！",
        yue: "高山空氣依然有兩成一氧氣，但氣壓低令肺泡吸氧壓力急跌！",
      },
      biggerIdea: {
        summary: "Barometric pressure P_B decays exponentially with altitude (~8.4 km scale height), dropping inspired oxygen pressure despite constant 20.9% O₂ fraction.",
        formula: "P_AO₂ = F_IO₂(P_B(z) − 47 mmHg) − P_aCO₂ / R",
        note: "Hyperventilation during acclimatization lowers P_aCO₂, reclaiming precious alveolar O₂.",
      },
      mount: (ctx) => mountAlveolarOxygen(wrapCtx(ctx)),
    },
    {
      id: "solar-lifepo4-offgrid",
      tier: "ug",
      icon: "🔋",
      title: "Solar + LiFePO4 Sizing",
      prompt: "Drag solar array wattage across winter and summer sun hours to size off-grid power!",
      speech: {
        en: "Size solar panels for cloudy winter days and keep a two-day LiFePO4 battery reserve!",
        fr: "Dimensionne tes panneaux pour l'hiver et garde deux jours de réserve LiFePO4 !",
        zh: "按冬季最短日照来配太阳能板，并预留两天磷酸铁锂储能！",
        yue: "按冬天最少日照配太陽能板，再留兩日磷酸鐵鋰電池後備！",
      },
      biggerIdea: {
        summary: "Off-grid reliability sizes array watt-hours against worst-case Peak Sun Hours (PSH) and divides autonomy energy by Depth of Discharge (80% for LiFePO4).",
        formula: "E_gen = P_pv · PSH · η   |   C_batt = (Load · Days) / (η_inv · DoD)",
        note: "LiFePO4 cells tolerate 80% DoD for thousands of cycles without thermal runaway.",
      },
      mount: (ctx) => mountSolarLiFePO4(wrapCtx(ctx)),
    },
    {
      id: "start-wilderness-triage",
      tier: "ug",
      icon: "🚑",
      title: "START MCI Triage",
      prompt: "Tap each hiker to check Respirations, Perfusion, and Mental status, then tag START colors!",
      speech: {
        en: "Check walking, breathing, capillary refill, and commands in thirty seconds to tag casualties!",
        fr: "Évalue marche, respiration, pouls et conscience en trente secondes pour trier les blessés !",
        zh: "三十秒内依次检查行走、呼吸、毛细血管充盈和意识，快速分检伤员！",
        yue: "三十秒內檢查行路、呼吸、微血管充盈同清醒度，幫傷者分級！",
      },
      biggerIdea: {
        summary: "START (Simple Triage and Rapid Treatment) sorts mass-casualty incidents by walking status, RR > 30, capillary refill > 2 s, and following simple commands.",
        formula: "Walk → Green | (RR>30 ∨ CRT>2s ∨ !Obey) → Red | Else → Yellow",
        note: "Rapid sorting saves the most lives when rescue resources are scarce.",
      },
      mount: (ctx) => mountStartTriage(wrapCtx(ctx)),
    },
    {
      id: "carbon-biosand-isotherm",
      tier: "ug",
      icon: "⚗️",
      title: "Carbon Adsorption Isotherm",
      prompt: "Slide toxin concentration C_e to compare Langmuir saturation and Freundlich curves!",
      speech: {
        en: "Activated carbon pores trap chemical toxins until monolayer binding sites saturate!",
        fr: "Le charbon actif piège les toxines jusqu'à saturation de ses sites d'adsorption !",
        zh: "活性炭微孔吸附水中毒素，直到表面吸附位点达到饱和平台！",
        yue: "活性炭微孔吸住毒素，直到表面吸附位點飽和為止！",
      },
      biggerIdea: {
        summary: "The Langmuir isotherm models finite monolayer surface sites saturating at q_m, while Freundlich captures heterogeneous pore energy distributions.",
        formula: "q_e = (q_m K_L C_e) / (1 + K_L C_e)   |   q_e = K_F C_e^{1/n}",
        note: "Replace carbon cartridges well before breakthrough occurs at high C_e.",
      },
      mount: (ctx) => mountCarbonIsotherm(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("survival", "u4-ug-field-science", chapters);
})();
