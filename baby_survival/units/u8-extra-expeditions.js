/* Unit 8 (Extra Material, 3–6 to PhD): Historical Expeditions & Challenge Labs (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabySurvKit;
  const EC = window.StemEngines?.common;
  const GW = window.StemEngines?.graph;
  const { clamp, lerp, safeDiv, fmt, dist, playWin, wrapCtx, moveHandle, addReadout, ctrlRow, drawArrow, callout, makeStageBtn } = K;

  // 8.1 (3-6, Extra): Shackleton Endurance Weddell Sea Celestial Navigation
  function mountShackletonCaird(ctx) {
    const svg = ctx.svg("James Caird lifeboat navigating Southern Ocean swells to South Georgia", "0 0 640 400");
    ctx.stage.append(svg);

    let boatX = 120, boatY = 275;
    let sunSightDone = false;
    const target = { x: 520, y: 112 }; // South Georgia

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const boatHandle = ctx.handle(handleLayer, boatX, boatY, {
      color: "#d97706",
      r: 15,
      hitR: 26,
      label: "⛵",
      pulse: true,
      attrs: { "aria-label": "Steer the James Caird lifeboat toward South Georgia" },
      onDrag: (px, py) => {
        boatX = clamp(px, 55, 585);
        boatY = clamp(py, 55, 345);
        if (dist(boatX, boatY, target.x, target.y) < 42) playWin(ctx);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      moveHandle(boatHandle, boatX, boatY);

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "#0c4a6e", stroke: "#38bdf8", "stroke-width": 2 });
      // Latitude target corridor (54° S)
      ctx.shape(layer, "rect", { x: 14, y: 92, width: 612, height: 42, fill: "rgba(52, 211, 153, 0.16)" });
      ctx.shape(layer, "line", { x1: 14, y1: 112, x2: 626, y2: 112, stroke: "#34d399", "stroke-width": 2, "stroke-dasharray": "7 5" });
      ctx.shape(layer, "text", { x: 118, y: 108, "font-size": 12, "font-weight": 800, fill: "#a7f3d0", text: "54° S Latitude Line" });

      // South Georgia island
      ctx.shape(layer, "ellipse", { cx: target.x, cy: target.y, rx: 38, ry: 20, fill: "#cbd5e1", stroke: "#ffffff", "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: target.x, y: target.y - 26, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#fde047", text: "⛰️ South Georgia" });

      // Course line
      ctx.shape(layer, "line", { x1: boatX, y1: boatY, x2: target.x, y2: target.y, stroke: "#fde047", "stroke-width": 2.5, "stroke-dasharray": "5 5" });

      const lat = 54 + (boatY - 112) * 0.04;
      const distNm = Math.round(dist(boatX, boatY, target.x, target.y) * 1.9);
      const arrived = dist(boatX, boatY, target.x, target.y) < 42;

      callout(
        ctx,
        layer,
        320,
        345,
        arrived ? "Landfall at South Georgia! All 28 Saved! ✅" : `Current Lat: ${fmt(lat, 1)}° S · ${distNm} nm to Island`,
        { bg: "#1e293b", stroke: "#38bdf8", color: arrived ? "#34d399" : "#fde047", fontSize: 13.5 },
      );

      ctx.status(
        arrived ? "Worsley's sextant sights guided the tiny boat across 800 miles of storm!" : "Sight the noon sun, then steer ⛵ up onto the green 54°S latitude corridor!",
        arrived ? "good" : "",
      );
      addReadout(ctx, [
        ["Estimated Lat", `${fmt(lat, 1)}° S (Goal 54.0° S)`],
        ["Noon Sun Sight", sunSightDone ? "Locked ✅" : "Tap Sight Sun"],
        ["Distance Left", `${distNm} nm`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("☀️ Sight Noon Sun", () => {
        sunSightDone = true;
        boatY = lerp(boatY, 112, 0.5);
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("↺ Sail from Elephant Is.", () => {
        boatX = 120;
        boatY = 275;
        sunSightDone = false;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 8.2 (7-12, Extra): Apollo 13 Square-to-Round LiOH CO2 Scrubber Adapter
  function mountApollo13Scrubber(ctx) {
    const svg = ctx.svg("Apollo 13 square canister to round port LiOH adapter build", "0 0 640 400");
    ctx.stage.append(svg);

    const parts = [
      { id: "card", label: "1. Flight Manual Cover", icon: "📘" },
      { id: "bag", label: "2. Plastic Suit Bag", icon: "🛍️" },
      { id: "hose", label: "3. Lunar Suit Hose", icon: "〰️" },
      { id: "tape", label: "4. Gray Duct Tape Seal", icon: "🧻" },
    ];
    let step = 0;

    const layer = ctx.shape(svg, "g", {});

    function addPart(idx) {
      if (idx === step) {
        step++;
        if (step === 4) playWin(ctx);
        else ctx.sfx.pop();
      } else if (idx > step) {
        ctx.status(`Add ${parts[step].label} next so the seal holds!`, "warn");
      }
      render();
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "#0f172a", stroke: "#38bdf8", "stroke-width": 2 });

      const co2MmHg = step === 4 ? 1.8 : 14.5 - step * 1.4;
      callout(ctx, layer, 320, 42, `LM Cabin CO₂: ${fmt(co2MmHg, 1)} mmHg (${step === 4 ? "Safe Scrubbing! ✅" : "Danger >15 mmHg!"})`, {
        bg: "#1e293b",
        stroke: "#38bdf8",
        color: step === 4 ? "#34d399" : "#fb7185",
        fontSize: 13.5,
      });

      // Square CM canister (left) + Round LM port (right)
      ctx.shape(layer, "rect", { x: 75, y: 112, width: 120, height: 120, rx: 10, fill: "#cbd5e1", stroke: "#f8fafc", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: 135, y: 168, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#0f172a", text: "Square CM" });
      ctx.shape(layer, "text", { x: 135, y: 188, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "#0f172a", text: "LiOH Box" });

      ctx.shape(layer, "circle", { cx: 505, cy: 172, r: 58, fill: "#334155", stroke: "#38bdf8", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: 505, y: 176, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#f8fafc", text: "Round LM Port" });

      // Adapter assembly stages in center
      if (step >= 1) ctx.shape(layer, "rect", { x: 205, y: 122, width: 70, height: 100, rx: 8, fill: "#2563eb", stroke: "#ffffff", "stroke-width": 2 });
      if (step >= 2) ctx.shape(layer, "polygon", { points: "275,126 365,148 365,196 275,218", fill: "rgba(56, 189, 248, 0.45)", stroke: "#bae6fd", "stroke-width": 2.5 });
      if (step >= 3) ctx.shape(layer, "rect", { x: 365, y: 158, width: 88, height: 28, rx: 10, fill: "#94a3b8", stroke: "#f8fafc", "stroke-width": 2 });
      if (step >= 4) {
        ctx.shape(layer, "rect", { x: 194, y: 122, width: 16, height: 100, fill: "#64748b", stroke: "#e2e8f0", "stroke-width": 2 });
        ctx.shape(layer, "rect", { x: 438, y: 150, width: 18, height: 44, fill: "#64748b", stroke: "#e2e8f0", "stroke-width": 2 });
      }

      // Clickable part cards along bottom
      parts.forEach((p, idx) => {
        const px = 38 + idx * 145;
        const done = idx < step;
        const next = idx === step;
        const btn = makeStageBtn(ctx, layer, p.label, () => addPart(idx));
        ctx.shape(btn, "rect", {
          x: px,
          y: 266,
          width: 130,
          height: 92,
          rx: 14,
          fill: done ? "#064e3b" : next ? "#1e3a8a" : "#1e293b",
          stroke: done ? "#34d399" : next ? "#fbbf24" : "#475569",
          "stroke-width": next ? 3 : 2,
        });
        ctx.shape(btn, "text", { x: px + 65, y: 306, "text-anchor": "middle", "font-size": 24, text: done ? "✅" : p.icon });
        ctx.shape(btn, "text", { x: px + 65, y: 338, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#f8fafc", text: p.label.slice(3, 18) });
      });

      ctx.status(step === 4 ? "CO₂ dropping rapidly! Square pegs fit round holes with duct tape!" : `Tap ${parts[step].label} to assemble the 'mailbox' adapter!`, step === 4 ? "good" : "");
      addReadout(ctx, [
        ["Adapter Steps", `${step} / 4`],
        ["Cabin CO₂", `${fmt(co2MmHg, 1)} mmHg`],
        ["Airflow Seal", step === 4 ? "Airtight ✅" : "Leaking ⚠️"],
      ]);
    }

    ctrlRow(ctx, [
      ...parts.slice(0, 2).map((p, i) => ctx.btn(`${p.icon} ${p.label}`, () => addPart(i))),
    ]);
    ctrlRow(ctx, [
      ...parts.slice(2, 4).map((p, i) => ctx.btn(`${p.icon} ${p.label}`, () => addPart(i + 2))),
      ctx.btn("↺ Reset", () => { step = 0; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 8.3 (HS, Extra): Thai Cave Rescue Diver Buoyancy & O2 Budget
  function mountThaiCaveDive(ctx) {
    const svg = ctx.svg("Flooded cave dive tank pressure, depth bar, and buoyancy trim", "0 0 640 400");
    ctx.stage.append(svg);

    let depthM = 12; // 2..28 m
    let rmvLmin = 18; // 12..30 L/min
    let leadKg = 6; // 2..10 kg

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const dHandle = ctx.handle(handleLayer, 320, 195, {
      color: "#0284c7",
      r: 13,
      hitR: 26,
      label: "🤿",
      pulse: true,
      attrs: { "aria-label": "Drag diver depth inside flooded cave sump" },
      onDrag: (_, py) => {
        depthM = clamp(Math.round(((py - 70) / 230) * 26 + 2), 2, 28);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      const dy = 70 + ((depthM - 2) / 26) * 230;
      moveHandle(dHandle, 320, dy);

      const ata = 1 + depthM / 10;
      const tankLiters = 200 * 12; // 200 bar * 12 L cylinder = 2400 L surface equiv
      const airMins = tankLiters / (rmvLmin * ata);
      const netBuoyancy = 6 - leadKg; // neutral at 6 kg
      const ok = airMins >= 45 && Math.abs(netBuoyancy) <= 1.5;

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "#0c4a6e", stroke: "#38bdf8", "stroke-width": 2 });
      // Cave ceiling rock
      ctx.shape(layer, "polygon", { points: "14,14 626,14 626,95 440,68 230,105 14,72", fill: "#334155" });
      ctx.shape(layer, "line", { x1: 48, y1: dy, x2: 590, y2: dy, stroke: "#facc15", "stroke-width": 2, "stroke-dasharray": "6 6" });

      callout(ctx, layer, 320, 344, `Depth ${depthM}m (${fmt(ata, 1)} ATA) · Gas Time: ${Math.round(airMins)} min · Trim: ${netBuoyancy === 0 ? "Neutral ✅" : netBuoyancy > 0 ? "Positive ↑" : "Heavy ↓"}`, {
        bg: "#1e293b",
        stroke: "#38bdf8",
        color: ok ? "#34d399" : "#fbbf24",
        fontSize: 12.5,
      });

      ctx.status(ok ? "Calm breathing & neutral trim conserve air safely through the sump!" : "Deep depth multiplies air burn by (1 + d/10) ATA!", ok ? "good" : "warn");
      addReadout(ctx, [
        ["Cave Depth", `${depthM} m (${fmt(ata, 1)} ATA)`],
        ["Gas Endurance", `${Math.round(airMins)} min`],
        ["Lead Trim", `${leadKg} kg (${netBuoyancy === 0 ? "Neutral ✅" : "Off-Trim"})`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🫁 Calm 14 vs Stress 26 L/m", () => { rmvLmin = rmvLmin === 18 ? 14 : rmvLmin === 14 ? 26 : 18; ctx.sfx.pop(); render(); }),
      ctx.btn("⚖️ Weights: 4 / 6 / 8 kg", () => { leadKg = leadKg === 6 ? 8 : leadKg === 8 ? 4 : 6; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 8.4 (HS, Extra): Challenge Lab — Survive 72h Freezing Rainstorm
  function mountChallenge72h(ctx) {
    const svg = ctx.svg("72-hour freezing rainstorm survival challenge lab", "0 0 640 400");
    ctx.stage.append(svg);

    let tarpLow = true;
    let woolDry = true;
    let fireMode = "shelter"; // "open" | "shelter" | "none"
    let waterDose = 1.5; // L/day (4.5 L total limit)

    const layer = ctx.shape(svg, "g", {});

    function evaluate72h() {
      const shelterR = (tarpLow ? 1.4 : 0.7) + (woolDry ? 1.5 : 0.25);
      const fireW = fireMode === "shelter" ? 130 : fireMode === "open" ? 55 : 0;
      const lossW = (37 - 1) / (shelterR * 0.14);
      const netCore = clamp(37 + (95 + fireW - lossW) * 0.015, 29, 37.2);
      const hydPct = Math.round(clamp((waterDose / 1.4) * 100, 40, 115));
      const survived = netCore >= 35.5 && hydPct >= 85;
      return { netCore, hydPct, survived, shelterR };
    }

    function render() {
      layer.replaceChildren();
      const sim = evaluate72h();
      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: sim.survived ? "var(--surv-svg-green)" : "var(--surv-svg-coral)", "stroke-width": 2.5 });
      callout(ctx, layer, 320, 44, `72h Challenge (+1°C Freezing Rain): ${sim.survived ? "SURVIVED! ✅" : "HYPOTHERMIA / DEHYDRATION ⚠️"}`, {
        color: sim.survived ? "var(--surv-svg-green)" : "var(--surv-svg-coral)",
        fontSize: 13,
      });

      const metrics = [
        { title: "Core Temp (72h)", val: `${fmt(sim.netCore, 1)} °C`, ok: sim.netCore >= 35.5, x: 52 },
        { title: "Hydration (4.5L)", val: `${sim.hydPct} %`, ok: sim.hydPct >= 85, x: 245 },
        { title: "Shelter R-Value", val: `${fmt(sim.shelterR, 2)} clo`, ok: sim.shelterR >= 2.2, x: 438 },
      ];
      metrics.forEach((m) => {
        ctx.shape(layer, "rect", { x: m.x, y: 92, width: 150, height: 132, rx: 16, fill: "var(--surv-svg-panel-alt)", stroke: m.ok ? "var(--surv-svg-green)" : "var(--surv-svg-coral)", "stroke-width": 3 });
        ctx.shape(layer, "text", { x: m.x + 75, y: 130, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: m.title });
        ctx.shape(layer, "text", { x: m.x + 75, y: 178, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: m.ok ? "var(--surv-svg-green)" : "var(--surv-svg-coral)", text: m.val });
      });

      // Clickable storm prep tiles
      const tiles = [
        { label: tarpLow ? "⛺ Low Tarp ✅" : "⛺ High Tarp ⚠️", fn: () => { tarpLow = !tarpLow; } },
        { label: woolDry ? "🧣 Dry Wool ✅" : "💧 Wet Layer ⚠️", fn: () => { woolDry = !woolDry; } },
        { label: `🔥 Fire: ${fireMode}`, fn: () => { fireMode = fireMode === "shelter" ? "open" : fireMode === "open" ? "none" : "shelter"; } },
      ];
      tiles.forEach((t, i) => {
        const bx = 52 + i * 193;
        const btn = makeStageBtn(ctx, layer, t.label, () => {
          t.fn();
          if (evaluate72h().survived) playWin(ctx);
          else ctx.sfx.pop();
          render();
        });
        ctx.shape(btn, "rect", { x: bx, y: 266, width: 150, height: 64, rx: 14, fill: "var(--surv-svg-panel-alt)", stroke: "var(--surv-svg-blue)", "stroke-width": 2.5 });
        ctx.shape(btn, "text", { x: bx + 75, y: 304, "text-anchor": "middle", "font-size": 13, "font-weight": 800, text: t.label });
      });

      ctx.status(sim.survived ? "Challenge Passed! Low windproof tarp + dry wool + 1.5 L/d beats the storm!" : "Adjust shelter, dry insulation, and ration water to hold Core T ≥ 35.5°C!", sim.survived ? "good" : "warn");
      addReadout(ctx, [
        ["72h Core Temp", `${fmt(sim.netCore, 1)} °C`],
        ["Hydration", `${sim.hydPct} %`],
        ["Status", sim.survived ? "72h Survived ✅" : "Needs Adjustment"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⛺ Low/High Tarp", () => { tarpLow = !tarpLow; ctx.sfx.pop(); render(); }),
      ctx.btn("🧣 Dry/Wet Wool", () => { woolDry = !woolDry; ctx.sfx.pop(); render(); }),
      ctx.btn("💧 Ration: 1.0/1.5L", () => { waterDose = waterDose === 1.5 ? 1.0 : 1.5; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 8.5 (UG, Extra): Mount Everest Death-Zone Oxygen Flow Rate Optimization
  function mountEverestO2(ctx) {
    let flowLmin = 3.0; // 0..6 L/min
    const wb = GW.create(ctx, {
      ariaLabel: "Everest summit SpO2 vs bottled O2 flow rate",
      domain: [0, 6],
      range: [40, 100],
      axesOpts: { xLabel: "O₂ Flow (L/min)", yLabel: "Summit SpO₂ (%)" },
      handles: [{ id: "q", x: 3.0, y: 84, color: "#0369a1", label: "🏔️", pulse: true }],
      fns: [
        {
          color: "var(--surv-svg-blue)",
          fn: (q) => {
            const fio2 = Math.min(0.65, 0.21 + (q / 45) * 0.79);
            const pao2 = fio2 * (253 - 47) - 18 / 0.85;
            return clamp(100 * (Math.pow(Math.max(1, pao2), 2.7) / (Math.pow(Math.max(1, pao2), 2.7) + Math.pow(27, 2.7))), 40, 100);
          },
        },
      ],
      onEval: (s) => {
        flowLmin = s.handles.q.x;
        const fio2 = Math.min(0.65, 0.21 + (flowLmin / 45) * 0.79);
        const pao2 = fio2 * (253 - 47) - 18 / 0.85;
        const spo2 = clamp(100 * (Math.pow(Math.max(1, pao2), 2.7) / (Math.pow(Math.max(1, pao2), 2.7) + Math.pow(27, 2.7))), 40, 100);
        const bottleHrs = safeDiv(1200, Math.max(0.2, flowLmin) * 60, 99);
        const optimal = spo2 >= 80 && bottleHrs >= 6.0;
        return {
          status: optimal ? `Optimal 8848m Flow: SpO₂ ${Math.round(spo2)}% for ${fmt(bottleHrs, 1)}h! ✅` : spo2 < 80 ? "Hypoxic (<80% SpO₂)! Increase O₂ flow!" : "Tank empties too fast (<6h)! Dial down slightly!",
          tone: optimal ? "good" : "warn",
          readout: [
            ["O₂ Flow Rate", `${fmt(flowLmin, 2)} L/min`],
            ["Summit SpO₂", `${Math.round(spo2)} %`],
            ["1200L Bottle Time", `${fmt(bottleHrs, 1)} hr`],
          ],
        };
      },
    });
    ctrlRow(ctx, [
      ctx.btn("🏔️ Set 3.0 L/min Optimal", () => { wb.getState().handles.q.x = 3.0; playWin(ctx); wb.render(); }, { primary: true }),
      ctx.btn("⚠️ Zero O₂ (0 L/m)", () => { wb.getState().handles.q.x = 0.0; ctx.sfx.pop(); wb.render(); }),
    ]);
    wb.render();
  }

  // 8.6 (MS, Extra): Polynesian Wayfinding Star Compass & Ocean-Swell Refraction
  function mountPolynesianWayfinding(ctx) {
    const svg = ctx.svg("Polynesian star compass and island ocean swell refraction", "0 0 640 400");
    ctx.stage.append(svg);

    let canoeHeading = 45; // deg
    const starTarget = 38; // Hikule'o / rising star azimuth

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hHandle = ctx.handle(handleLayer, 320, 140, {
      color: "#d97706",
      r: 13,
      hitR: 26,
      label: "⛵",
      pulse: true,
      attrs: { "aria-label": "Steer double-hulled wa'a canoe heading on star compass" },
      onDrag: (px, py) => {
        const ang = (Math.atan2(px - 320, 210 - py) * 180) / Math.PI;
        canoeHeading = (Math.round(ang) + 360) % 360;
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      const rad = (canoeHeading * Math.PI) / 180;
      moveHandle(hHandle, 320 + Math.sin(rad) * 115, 210 - Math.cos(rad) * 115);

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "#0f172a", stroke: "#38bdf8", "stroke-width": 2 });
      // Star compass ring
      ctx.shape(layer, "circle", { cx: 320, cy: 210, r: 125, fill: "none", stroke: "#38bdf8", "stroke-width": 2.5, "stroke-dasharray": "6 6" });
      // Ocean swells refracting around atoll
      for (let i = -2; i <= 2; i++) {
        ctx.shape(layer, "path", {
          d: `M 40 ${160 + i * 28} Q 200 ${140 + i * 22} 320 ${160 + i * 28} T 600 ${160 + i * 28}`,
          fill: "none",
          stroke: "#0ea5e9",
          "stroke-width": 2,
          opacity: 0.38,
        });
      }

      const sRad = (starTarget * Math.PI) / 180;
      const sx = 320 + Math.sin(sRad) * 155;
      const sy = 210 - Math.cos(sRad) * 155;
      ctx.shape(layer, "text", { x: sx, y: sy, "text-anchor": "middle", "font-size": 24, text: "⭐" });
      ctx.shape(layer, "line", { x1: 320, y1: 210, x2: 320 + Math.sin(rad) * 115, y2: 210 - Math.cos(rad) * 115, stroke: "#facc15", "stroke-width": 4 });

      const err = Math.abs(((canoeHeading - starTarget + 540) % 360) - 180);
      const locked = err <= 6;
      callout(ctx, layer, 320, 40, `Waʻa Heading ${canoeHeading}° · Rising Star Azimuth ${starTarget}° ${locked ? "✅" : ""}`, {
        bg: "#1e293b",
        stroke: "#38bdf8",
        color: locked ? "#34d399" : "#fde047",
        fontSize: 13,
      });

      ctx.status(locked ? "Locked onto rising star & steady swell pitch!" : "Steer ⛵ toward the rising star (38° NE) on the star compass!", locked ? "good" : "");
      addReadout(ctx, [
        ["Canoe Heading", `${canoeHeading}°`],
        ["Star House", "Manu / ʻĀina (38° NE)"],
        ["Heading Error", `${err}°`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⭐ Align to Rising Star (38°)", () => { canoeHeading = starTarget; playWin(ctx); render(); }, { primary: true }),
    ]);
    render();
  }

  // 8.7 (MS, Extra): Atacama Fog-Harp Mesh Droplet-Capture Engineering
  function mountAtacamaFogHarp(ctx) {
    let wireD_mm = 0.6; // 0.2..2.5 mm
    const wb = GW.create(ctx, {
      ariaLabel: "Fog harp Stokes droplet capture efficiency vs wire diameter",
      domain: [0.2, 2.5],
      range: [0, 85],
      axesOpts: { xLabel: "Wire Diameter D (mm)", yLabel: "Capture η (%)" },
      handles: [{ id: "d", x: 0.6, y: 50, color: "#0369a1", label: "🌫️", pulse: true }],
      fns: [
        {
          color: "var(--surv-svg-blue)",
          fn: (d) => {
            // Stokes Stk = (rho_w d_drop^2 U) / (18 mu D_wire)
            const stk = safeDiv(1.4, d, 0);
            const eff = (stk / (stk + 0.7)) * (stk / (stk + 0.7));
            // Penalty for ultra-thin wires < 0.35 mm clogging/shedding
            const drain = d < 0.35 ? d / 0.35 : 1.0;
            return clamp(eff * drain * 80, 0, 85);
          },
        },
      ],
      onEval: (s) => {
        wireD_mm = s.handles.d.x;
        const stk = safeDiv(1.4, wireD_mm, 0);
        const eff = Math.pow(stk / (stk + 0.7), 2) * (wireD_mm < 0.35 ? wireD_mm / 0.35 : 1.0) * 80;
        const lM2Day = eff * 0.28;
        return {
          status: eff >= 45 ? `High Stokes capture (${Math.round(eff)}%) harvests ${fmt(lM2Day, 1)} L/m²·d from coastal fog!` : "Thick wires push streamlines around droplets—use finer vertical harp wires!",
          tone: eff >= 45 ? "good" : "warn",
          readout: [
            ["Wire Diameter D", `${fmt(wireD_mm, 2)} mm`],
            ["Stokes Number Stk", fmt(stk, 2)],
            ["Capture Eff η", `${Math.round(eff)} %`],
            ["Fog Harvest", `${fmt(lM2Day, 1)} L/m²·d`],
          ],
        };
      },
    });
    ctrlRow(ctx, [
      ctx.btn("🕸️ Raschel Mesh (1.8 mm)", () => { wb.getState().handles.d.x = 1.8; ctx.sfx.pop(); wb.render(); }),
      ctx.btn("🎻 Fog Harp (0.4 mm)", () => { wb.getState().handles.d.x = 0.4; playWin(ctx); wb.render(); }, { primary: true }),
    ]);
    wb.render();
  }

  // 8.8 (PhD, Extra): Radiation Inverse-Square Shielding & Half-Life Decay
  function mountRadiationShielding(ctx) {
    let distM = 3.0; // 1..10 m
    let shieldCm = 4.0; // Pb HVL ~ 1.2 cm
    const wb = GW.create(ctx, {
      ariaLabel: "Gamma dose rate vs distance with lead shielding HVL",
      domain: [1, 10],
      range: [0, 120],
      axesOpts: { xLabel: "Distance r (m)", yLabel: "Dose (mSv/h)" },
      handles: [{ id: "r", x: 3.0, y: 40, color: "#be123c", label: "☢️", pulse: true }],
      fns: [
        {
          color: "var(--surv-svg-coral)",
          fn: (r) => {
            const hvl = 1.2;
            const d0 = 400; // mSv/h at 1m unshielded
            return clamp((d0 / (r * r)) * Math.pow(0.5, shieldCm / hvl), 0, 120);
          },
        },
      ],
      onEval: (s) => {
        distM = s.handles.r.x;
        const hvl = 1.2;
        const dose = (400 / (distM * distM)) * Math.pow(0.5, shieldCm / hvl);
        return {
          status: dose <= 2.0 ? `ALARA safe! Distance 1/r² + ${shieldCm}cm Pb cuts dose to ${fmt(dose, 2)} mSv/h!` : `Dose ${fmt(dose, 1)} mSv/h! Step back or add Half-Value Layers!`,
          tone: dose <= 2.0 ? "good" : "warn",
          readout: [
            ["Distance r", `${fmt(distM, 2)} m`],
            ["Lead Shield", `${shieldCm} cm (${fmt(shieldCm / 1.2, 1)} HVL)`],
            ["Dose Rate", `${fmt(dose, 2)} mSv/h`],
          ],
        };
      },
    });
    ctrlRow(ctx, [
      ctx.chipGroup([[0, "No Shield (0cm)"], [3.6, "3.6cm Pb (3 HVL)"], [7.2, "7.2cm Pb (6 HVL)"]], String(shieldCm), (v) => {
        shieldCm = Number(v);
        wb.render();
      }),
    ]);
    wb.render();
  }

  // 8.9 (PhD, Extra): Antarctic McMurdo Whiteout GPS-Denied Dead-Reckoning
  function mountMcMurdoWhiteout(ctx) {
    const svg = ctx.svg("McMurdo whiteout dead reckoning with sastrugi wind ridges", "0 0 640 400");
    ctx.stage.append(svg);

    let estAngle = 15; // rover heading offset deg
    let crossDrift = 12; // deg crosswind slip
    let windFix = false;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hHandle = ctx.handle(handleLayer, 430, 195, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "🧭",
      pulse: true,
      attrs: { "aria-label": "Adjust sled heading angle against sastrugi ridges" },
      onDrag: (px, py) => {
        estAngle = clamp(Math.round((Math.atan2(py - 200, px - 95) * 180) / Math.PI), -40, 40);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      const netAng = estAngle + (windFix ? 0 : crossDrift);
      const rad = (netAng * Math.PI) / 180;
      const hx = 95 + Math.cos((estAngle * Math.PI) / 180) * 320;
      const hy = 200 + Math.sin((estAngle * Math.PI) / 180) * 320;
      moveHandle(hHandle, clamp(hx, 140, 560), clamp(hy, 60, 340));

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "#e2e8f0", stroke: "#64748b", "stroke-width": 2 });
      // Parallel sastrugi wind ridges (constant 0° reference!)
      for (let y = 75; y <= 330; y += 52) {
        ctx.shape(layer, "line", { x1: 35, y1: y, x2: 590, y2: y, stroke: "#94a3b8", "stroke-width": 3, "stroke-dasharray": "18 10" });
      }
      // Base target at (535, 200)
      ctx.shape(layer, "circle", { cx: 535, cy: 200, r: 24, fill: "#bbf7d0", stroke: "#15803d", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: 535, y: 206, "text-anchor": "middle", "font-size": 20, text: "⛺" });

      const endX = 95 + Math.cos(rad) * 440;
      const endY = 200 + Math.sin(rad) * 440;
      drawArrow(ctx, layer, 95, 200, clamp(endX, 120, 585), clamp(endY, 45, 355), Math.abs(netAng) <= 4 ? "#15803d" : "#be123c", { width: 4 });

      const missM = Math.round(Math.abs(endY - 200) * 18);
      const hit = Math.abs(netAng) <= 4;

      callout(ctx, layer, 320, 42, hit ? "On-Target Arrival at McMurdo Fuel Cache! ✅" : `Whiteout Track Error: ${missM} m Cross-Track`, {
        bg: "#ffffff",
        stroke: hit ? "#15803d" : "#be123c",
        color: hit ? "#15803d" : "#be123c",
        fontSize: 13,
      });

      ctx.status(hit ? "Crabbing into wind + sastrugi alignment nails dead-reckoning!" : "Compensate cross-wind slip by steering upwind relative to sastrugi ridges!", hit ? "good" : "warn");
      addReadout(ctx, [
        ["Steered Heading", `${estAngle}°`],
        ["Cross-Wind Slip", windFix ? "Compensated (0°)" : `+${crossDrift}° Drift`],
        ["Miss Distance", `${missM} m`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🌬️ Sastrugi Wind Crab", () => { estAngle = -crossDrift; windFix = true; playWin(ctx); render(); }, { primary: true }),
      ctx.btn("↺ Reset Drift", () => { estAngle = 15; windFix = false; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  const chapters = [
    {
      id: "shackleton-weddell-nav",
      tier: "3-6",
      isExtra: true,
      icon: "⛵",
      title: "Case Study: Shackleton's James Caird",
      prompt: "Sight the noon sun and steer the lifeboat along the 54°S line to South Georgia!",
      speech: {
        en: "Sight the noon sun to measure latitude and sail straight east to reach South Georgia Island!",
        fr: "Vise le soleil à midi pour trouver ta latitude et atteindre la Géorgie du Sud !",
        zh: "正午太阳高度定出南纬五十四度航线，驾着小艇驶向南乔治亚岛！",
        yue: "正午太陽高度定出南緯五十四度航線，駛向南喬治亞島救返全部隊員！",
      },
      biggerIdea: {
        summary: "In 1916, Shackleton and navigator Frank Worsley sailed 800 nautical miles across freezing Southern Ocean gales by holding latitude 54°S using brief sextant glimpses.",
        formula: "φ = 90° − h_noon + δ_sun",
        note: "Running down a known latitude line lets sailors hit a tiny island even when cloudy longitude is uncertain.",
      },
      mount: (ctx) => mountShackletonCaird(wrapCtx(ctx)),
    },
    {
      id: "apollo13-lioh-scrubber",
      tier: "7-12",
      isExtra: true,
      icon: "🚀",
      title: "Case Study: Apollo 13 CO₂ Adapter",
      prompt: "Tap materials in order to adapt square Command Module filters onto round Lunar ports!",
      speech: {
        en: "Build the makeshift duct-tape adapter so square CO2 filters fit the round lunar port!",
        fr: "Construis l'adaptateur avec du ruban adhésif pour brancher les filtres carrés sur le port rond !",
        zh: "用飞行手册封面、塑料袋、软管和胶带把方形滤芯接上圆形接口拯救宇航员！",
        yue: "用封套、膠袋、喉管同牛皮膠紙將方形濾芯接去圓形接口救返太空人！",
      },
      biggerIdea: {
        summary: "Apollo 13's Lunar Module only carried round lithium hydroxide canisters while CO₂ climbed toward toxic levels. Ground engineers built an airtight square-to-round adapter using items onboard.",
        formula: "2 LiOH + CO₂ → Li₂CO₃ + H₂O",
        note: "Improvisation succeeds when you respect airflow sealing and chemical stoichiometry.",
      },
      mount: (ctx) => mountApollo13Scrubber(wrapCtx(ctx)),
    },
    {
      id: "thai-cave-dive-budget",
      tier: "hs",
      isExtra: true,
      icon: "🤿",
      title: "Case Study: Tham Luang Cave Dive",
      prompt: "Drag cave depth and adjust weights & breathing rate to keep gas and buoyancy safe!",
      speech: {
        en: "Breathe calmly and keep neutral buoyancy so deep cave water pressure doesn't drain your air!",
        fr: "Respire calmement à flottabilité neutre pour économiser ton air sous la pression de la grotte !",
        zh: "保持平静呼吸与中性浮力，深水高压会成倍消耗气瓶余量！",
        yue: "保持平靜呼吸同中性浮力，深水高壓會倍增消耗氧氣樽！",
      },
      biggerIdea: {
        summary: "Under Boyle's Law, breathing compressed air at depth d consumes (1 + d/10) atmospheres of surface-equivalent gas per breath.",
        formula: "t_air = (P_tank · V_cyl) / (RMV · (1 + d / 10))",
        note: "Trimming weights to neutral buoyancy prevents silt kick-up and panic exertion.",
      },
      mount: (ctx) => mountThaiCaveDive(wrapCtx(ctx)),
    },
    {
      id: "challenge-72h-ice-storm",
      tier: "hs",
      isExtra: true,
      icon: "🏆",
      title: "Challenge: 72h Freezing Rainstorm",
      prompt: "Survive 72 hours of +1°C freezing rain with limited tarp, dry layers, fuel, and water!",
      speech: {
        en: "Pitch a low windproof tarp, keep dry wool on, and ration water across seventy-two stormy hours!",
        fr: "Tends une bâche basse, garde la laine sèche et rationne l'eau pendant 72 heures d'orage !",
        zh: "搭低矮挡风天幕、保护干羊毛衣物并合理配给饮水，挺过七十二小时冻雨！",
        yue: "搭低矮防風篷布、保持羊毛衫乾爽同配給飲水，撐過七十二小時凍雨！",
      },
      biggerIdea: {
        summary: "Cold +1°C rainstorms trigger faster hypothermia than dry sub-zero snow because wet gear destroys clo insulation while wind accelerates evaporative cooling.",
        formula: "Survive 72h ⟺ T_core ≥ 35.5°C ∧ Hydration ≥ 85%",
        note: "Prevention (staying dry from hour 0) outperforms trying to rewarm after soaking.",
      },
      mount: (ctx) => mountChallenge72h(wrapCtx(ctx)),
    },
    {
      id: "everest-death-zone-o2",
      tier: "ug",
      isExtra: true,
      icon: "🏔️",
      title: "Case Study: Everest Death-Zone O₂",
      prompt: "Drag O₂ regulator flow L/min to keep summit SpO₂ ≥ 80% without draining the tank early!",
      speech: {
        en: "Optimize oxygen flow at 8,848 meters—too low starves your brain, too high empties the bottle!",
        fr: "Optimise le débit d'oxygène à 8848 m entre hypoxie cérébrale et autonomie de bouteille !",
        zh: "在八千八百米死亡地带优化供氧流量，既防止缺氧又保证下撤余气！",
        yue: "喺八千八百米死亡地帶優化供氧流量，既防缺氧又唔會半路斷氣！",
      },
      biggerIdea: {
        summary: "Supplemental oxygen boosts effective inspired fraction F_IO₂,eff ≈ 0.21 + (Q_O₂ / V̇_E)·0.79, lowering physiological altitude from 8,848 m toward ~6,500 m.",
        formula: "t_bottle = V_O₂ / Q_O₂   |   F_IO₂,eff ≈ 0.21 + (Q_O₂/V̇_E)·0.79",
        note: "Turnaround time discipline is mandatory so climbers never run out descending the Hillary Step.",
      },
      mount: (ctx) => mountEverestO2(wrapCtx(ctx)),
    },
    {
      id: "polynesian-star-swell",
      tier: "ms",
      isExtra: true,
      icon: "⭐",
      title: "Case Study: Polynesian Wayfinding",
      prompt: "Steer the double-hulled waʻa canoe on the star compass using rising stars and refracted swells!",
      speech: {
        en: "Master navigators steer by rising star houses and feel island-bent ocean swells beneath the hull!",
        fr: "Les navigateurs polynésiens guident la pirogue par les étoiles levantes et la houle réfractée !",
        zh: "波利尼西亚航海家凭星盘升起方位与岛屿折射涌浪盲航跨越太平洋！",
        yue: "波利尼西亞航海家靠星盤方位同島嶼折射海浪，無儀器橫渡太平洋！",
      },
      biggerIdea: {
        summary: "Non-instrument wayfinders memorize rising/setting star azimuths and feel ocean swell trains refracting around distant invisible islands via Snell's wave law.",
        formula: "sin θ₂ / c₂ = sin θ₁ / c₁   |   c(h) = √(gh)",
        note: "Intersecting reflected swell patterns reveal an atoll beyond the visual horizon.",
      },
      mount: (ctx) => mountPolynesianWayfinding(wrapCtx(ctx)),
    },
    {
      id: "atacama-fog-harp",
      tier: "ms",
      isExtra: true,
      icon: "🌫️",
      title: "Frontier: Atacama Fog-Harp",
      prompt: "Drag wire diameter D to maximize Stokes inertial droplet capture without drainage clogging!",
      speech: {
        en: "Vertical fog harps shed tiny desert droplets rapidly while thin wires catch mist by inertia!",
        fr: "Les harpes à brouillard verticales drainent vite les gouttes capturées par inertie de Stokes !",
        zh: "竖直雾琴细丝靠斯托克斯惯性撞击捕雾，且没有横网交点堵水损耗！",
        yue: "豎直霧琴幼絲靠斯托克斯慣性捕獲霧滴，又唔會有橫網積水堵塞！",
      },
      biggerIdea: {
        summary: "Air streamlines bend smoothly around cylinders, yet dense fog droplets deviate via Stokes number Stk = ρ_w d² U / (18 μ D) and impact thin vertical wires.",
        formula: "η_capture ≈ Stk² / (Stk + 0.7)²",
        note: "Replacing woven Raschel mesh with vertical harp wires triples daily desert water yield.",
      },
      mount: (ctx) => mountAtacamaFogHarp(wrapCtx(ctx)),
    },
    {
      id: "radiation-shielding-decay",
      tier: "phd",
      isExtra: true,
      icon: "☢️",
      title: "Case Study: Radiation Shielding",
      prompt: "Step distance r back and stack lead Half-Value Layers to drop dose via 1/r² and 2^{-x/HVL}!",
      speech: {
        en: "Time, distance squared, and dense shielding work together to slash gamma radiation exposure!",
        fr: "Temps réduit, distance au carré et blindage dense réduisent ensemble la dose gamma !",
        zh: "缩短停留时间、拉大距离平方反比与叠加半值层屏蔽是核应急防护三要素！",
        yue: "縮短時間、拉遠距離平方反比同加厚半值層屏蔽係核防護三寶！",
      },
      biggerIdea: {
        summary: "Point-source gamma intensity obeys geometric inverse-square dilution (1/r²) multiplied by exponential Beer-Lambert attenuation through lead Half-Value Layers.",
        formula: "D(r, x) = D₀ (r₀/r)² · 2^{−x / HVL} · e^{−λt}",
        note: "Doubling distance cuts dose by 4× immediately even without heavy shielding.",
      },
      mount: (ctx) => mountRadiationShielding(wrapCtx(ctx)),
    },
    {
      id: "mcmurdo-whiteout-dr",
      tier: "phd",
      isExtra: true,
      icon: "🧭",
      title: "Frontier: McMurdo Whiteout DR",
      prompt: "Crab sled heading into crosswind drift using snow-sculpted sastrugi ridges without GPS!",
      speech: {
        en: "In a total polar whiteout, wind-carved sastrugi snow ridges preserve a steady compass reference!",
        fr: "Dans le blanc polaire sans GPS, les crêtes de sastrugi sculptées par le vent donnent le cap !",
        zh: "在无GPS的南极白化暴雪中，盛行风吹出的雪脊方向就是天然航向基准！",
        yue: "喺無GPS嘅南極白矇天，盛行風吹出嘅雪脊紋路就係天然航向基準！",
      },
      biggerIdea: {
        summary: "Polar dead-reckoning fuses wheel odometry with steady prevailing-wind sastrugi orientation and applies a wind-drift crab angle correction.",
        formula: "x_{k+1} = x_k + v_k Δt cos(ψ_k + β_drift)",
        note: "Even 10° uncompensated cross-track drift misses a depot by kilometers over a polar march.",
      },
      mount: (ctx) => mountMcMurdoWhiteout(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("survival", "u8-extra-expeditions", chapters);
})();
