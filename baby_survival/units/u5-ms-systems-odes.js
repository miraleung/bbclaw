/* Unit 5 (Master's): Graduate Physiological & Environmental Systems (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabySurvKit;
  const EC = window.StemEngines?.common;
  const FE = window.StemEngines?.fields;
  const GW = window.StemEngines?.graph;
  const { clamp, lerp, safeDiv, fmt, playWin, wrapCtx, wrapCtxLight, moveHandle, addReadout, ctrlRow, callout, makeStageBtn } = K;

  // 5.1 (Preserved): Weather Hazards (Flash Flood & Lightning)
  function mountWeatherHazards(ctx) {
    const svg = ctx.svg("Weather hazards barometer and terrain positioning lab", "0 0 640 400");
    ctx.stage.append(svg);

    let hikerX = 505;
    let posture = "standing";
    let simulated = false;

    const zones = [
      { id: "summit", name: "Exposed Summit Ridge", xMin: 20, xMax: 165, y: 120, hazard: "Direct Lightning Strike ⚡" },
      { id: "tree", name: "Tall Lone Tree", xMin: 165, xMax: 280, y: 215, hazard: "Side-Flash & Ground Current ⚡" },
      { id: "mid", name: "Low Mid-Slope Woods", xMin: 280, xMax: 430, y: 255, hazard: "Safe Zone ✅" },
      { id: "wash", name: "Dry Canyon Wash", xMin: 430, xMax: 615, y: 318, hazard: "Flash Flood Surge 🌊" },
    ];

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#cbd5e1", stroke: "#475569", "stroke-width": 2 });
    const skyLayer = ctx.shape(svg, "g", {});
    const terrainLayer = ctx.shape(svg, "g", {});

    function terrainY(x) {
      if (x < 165) return 115 + ((x - 20) / 145) * 95;
      if (x < 290) return 210 + ((x - 165) / 125) * 40;
      if (x < 430) return 250 + ((x - 290) / 140) * 65;
      return 315;
    }

    const hikerHandle = ctx.handle(svg, hikerX, terrainY(hikerX), {
      color: "#0d7a5f",
      r: 15,
      hitR: 26,
      label: "⛺",
      pulse: true,
      attrs: { "aria-label": "Drag hiker camp across terrain slope" },
      onDrag: (x) => {
        hikerX = clamp(x, 45, 585);
        simulated = false;
        render();
      },
    });

    function activeZone() {
      return zones.find((z) => hikerX >= z.xMin && hikerX <= z.xMax) || zones[2];
    }

    function render() {
      const hy = terrainY(hikerX);
      moveHandle(hikerHandle, hikerX, hy - 14);
      const lbl = hikerHandle.querySelector("text");
      if (lbl) lbl.textContent = posture === "crouch" ? "🛡️" : "⛺";

      skyLayer.replaceChildren();
      ctx.shape(skyLayer, "path", {
        d: "M 95 64 Q 145 18 250 32 Q 360 15 495 36 Q 585 45 550 88 L 110 88 Z",
        fill: "#475569",
      });
      ctx.shape(skyLayer, "rect", { x: 448, y: 18, width: 172, height: 68, rx: 12, fill: "#ffffff", stroke: "#334155", "stroke-width": 2 });
      ctx.shape(skyLayer, "text", { x: 534, y: 39, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: "Barometer: 989 hPa ⬇" });
      ctx.shape(skyLayer, "text", { x: 534, y: 58, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#b91c1c", text: "-4.5 hPa/hr (Storm!)" });
      ctx.shape(skyLayer, "text", { x: 534, y: 76, "text-anchor": "middle", "font-size": 11, "font-weight": 700, text: "Upstream Canyon Rain" });

      if (simulated) {
        ctx.shape(skyLayer, "path", { d: "M 105 88 L 90 112 L 104 114 L 88 140", fill: "none", stroke: "#facc15", "stroke-width": 4.5 });
        ctx.shape(skyLayer, "path", { d: "M 225 88 L 220 135 L 232 138 L 222 175", fill: "none", stroke: "#facc15", "stroke-width": 4.5 });
      }

      terrainLayer.replaceChildren();
      ctx.shape(terrainLayer, "polygon", {
        points: "10,390 10,115 165,210 290,250 430,315 630,315 630,390",
        fill: "#65a30d",
        stroke: "#365314",
        "stroke-width": 3,
      });
      ctx.shape(terrainLayer, "rect", { x: 218, y: 170, width: 10, height: 55, fill: "#78350f" });
      ctx.shape(terrainLayer, "text", { x: 223, y: 175, "text-anchor": "middle", "font-size": 44, text: "🌲" });
      ctx.shape(terrainLayer, "text", { x: 350, y: 266, "text-anchor": "middle", "font-size": 24, text: "🌱" });
      ctx.shape(terrainLayer, "rect", {
        x: 432,
        y: simulated ? 286 : 312,
        width: 196,
        height: simulated ? 32 : 8,
        rx: 6,
        fill: simulated ? "#0284c7" : "#a8a29e",
      });
      zones.forEach((z) => {
        const zx = (z.xMin + z.xMax) / 2;
        ctx.shape(terrainLayer, "rect", { x: zx - 38, y: 350, width: 76, height: 24, rx: 8, fill: "#fefce8", stroke: "#365314", "stroke-width": 1.5 });
        ctx.shape(terrainLayer, "text", {
          x: zx,
          y: 367,
          "text-anchor": "middle",
          "font-size": 11.5,
          "font-weight": 800,
          fill: "#0f172a",
          text: z.name.split(" ")[0],
        });
      });

      const z = activeZone();
      const safe = z.id === "mid" && posture === "crouch";
      addReadout(ctx, [
        ["Barometer", "989 hPa (Rapid Drop)"],
        ["Selected Site", z.name],
        ["Posture", posture === "crouch" ? "⚡ Lightning Crouch" : "Standing / Tent"],
        ["Risk", z.id === "mid" ? (safe ? "Minimal Risk ✅" : "Crouch!") : z.hazard],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚡ Toggle Crouch", () => { posture = posture === "crouch" ? "standing" : "crouch"; ctx.sfx.pop(); render(); }),
      ctx.btn("⛈️ Simulate Storm", () => {
        simulated = true;
        const z = activeZone();
        const ok = z.id === "mid" && posture === "crouch";
        if (ok) {
          playWin(ctx);
          ctx.status("Safe mid-slope + lightning crouch avoided flood & strike!", "good");
        } else {
          ctx.status(`Hazard at ${z.name}: ${z.hazard}!`, "danger");
        }
        render();
      }, { primary: true }),
    ]);
    render();
  }

  // 5.2 (Preserved): Hydration, Electrolytes & Caloric Budget
  function mountRationBudget(ctx) {
    const svg = ctx.svg("Hydration electrolytes and caloric budget simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let env = "desert";
    let waterPerDay = 2.0;
    let elecPerDay = 2;
    let kcalPerDay = 1500;
    let pace = "steady";

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#fefce8", stroke: "#ca8a04", "stroke-width": 2 });
    const artLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const waterHandle = ctx.handle(handleLayer, 90 + ((waterPerDay - 1.0) / 1.5) * 460, 344, {
      color: "#0369a1",
      r: 12,
      hitR: 26,
      label: "💧",
      pulse: true,
      attrs: { "aria-label": "Drag daily water ration between 1.0 and 2.5 liters per day" },
      onDrag: (px) => {
        waterPerDay = clamp(Number((1.0 + ((px - 90) / 460) * 1.5).toFixed(1)), 1.0, 2.5);
        render();
      },
    });

    function simulate3Days() {
      const sweatRate = (env === "desert" ? 2.4 : 1.4) * (pace === "forced" ? 1.55 : pace === "steady" ? 1.0 : 0.6);
      const energyNeed = (env === "alpine" ? 3100 : 2400) * (pace === "forced" ? 1.35 : pace === "steady" ? 1.0 : 0.72);
      const totalWaterUsed = waterPerDay * 3;
      const totalElecUsed = elecPerDay * 3;
      const totalKcalUsed = kcalPerDay * 3;
      const overLimit = totalWaterUsed > 6.0 || totalElecUsed > 6 || totalKcalUsed > 4500;
      const hydrationPct = Math.round(clamp((waterPerDay / sweatRate) * 100, 30, 125));
      const sodiumMmol = Math.round(clamp(140 + (elecPerDay - waterPerDay * 0.85) * 4.2, 124, 152));
      const kcalBalance = Math.round(kcalPerDay - energyNeed);

      let stateMsg = "Balanced 3-Day Ration ✅";
      let tone = "good";
      if (overLimit) { stateMsg = "Exceeds Pack Supply! Reduce daily allotment."; tone = "danger"; }
      else if (sodiumMmol < 135) { stateMsg = "Hyponatremia Risk (Low Na+)! Add electrolytes or slow pace."; tone = "danger"; }
      else if (hydrationPct < 75) { stateMsg = "Dehydration Risk! Slow pace or increase water."; tone = "warn"; }
      else if (kcalBalance < -1200) { stateMsg = "Severe Caloric Deficit! Slow pace or increase kcal."; tone = "warn"; }
      return { sweatRate, energyNeed, totalWaterUsed, totalElecUsed, totalKcalUsed, hydrationPct, sodiumMmol, kcalBalance, stateMsg, tone };
    }

    function drawGauge(x, y, label, pct, color, valText, onClick) {
      const card = makeStageBtn(ctx, artLayer, `Adjust ${label}`, onClick);
      ctx.shape(card, "rect", { x, y, width: 170, height: 112, rx: 14, fill: "#ffffff", stroke: "#cbd5e1", "stroke-width": 2 });
      ctx.shape(card, "text", { x: x + 85, y: y + 26, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, text: label });
      ctx.shape(card, "rect", { x: x + 16, y: y + 48, width: 138, height: 18, rx: 9, fill: "#e2e8f0" });
      ctx.shape(card, "rect", { x: x + 16, y: y + 48, width: clamp(pct * 1.38, 6, 138), height: 18, rx: 9, fill: color });
      ctx.shape(card, "text", { x: x + 85, y: y + 92, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: color, text: valText });
    }

    function render() {
      const sim = simulate3Days();
      artLayer.replaceChildren();
      moveHandle(waterHandle, 90 + ((waterPerDay - 1.0) / 1.5) * 460, 344);
      ctx.shape(artLayer, "text", {
        x: 320,
        y: 44,
        "text-anchor": "middle",
        "font-size": 17,
        "font-weight": 800,
        text: `${env === "desert" ? "☀️ Desert" : "❄️ Alpine"} · Pack: 6.0L · 6 Na+ Tabs · 4500 kcal`,
      });
      drawGauge(42, 74, "💧 Hydration", sim.hydrationPct, sim.hydrationPct >= 78 ? "#0369a1" : "#b91c1c", `${sim.hydrationPct}% (${sim.totalWaterUsed.toFixed(1)}/6L)`, () => {
        waterPerDay = waterPerDay >= 2.5 ? 1.0 : Number((waterPerDay + 0.5).toFixed(1));
        ctx.sfx.pop();
        render();
      });
      drawGauge(235, 74, "⚡ Serum Na+", ((sim.sodiumMmol - 122) / 30) * 100, sim.sodiumMmol >= 135 && sim.sodiumMmol <= 146 ? "#15803d" : "#b91c1c", `${sim.sodiumMmol} mmol/L`, () => {
        elecPerDay = (elecPerDay + 1) % 4;
        ctx.sfx.pop();
        render();
      });
      drawGauge(428, 74, "🥪 Energy", clamp((kcalPerDay / sim.energyNeed) * 100, 10, 100), sim.kcalBalance >= -1100 ? "#b45309" : "#b91c1c", `${kcalPerDay} / ${Math.round(sim.energyNeed)} kcal`, () => {
        kcalPerDay = kcalPerDay >= 2000 ? 1000 : kcalPerDay + 500;
        ctx.sfx.pop();
        render();
      });

      ctx.shape(artLayer, "rect", { x: 42, y: 208, width: 556, height: 158, rx: 16, fill: "#ffffff", stroke: "#cbd5e1", "stroke-width": 2 });
      ctx.shape(artLayer, "text", {
        x: 320,
        y: 242,
        "text-anchor": "middle",
        "font-size": 15.5,
        "font-weight": 800,
        fill: sim.tone === "good" ? "#15803d" : sim.tone === "warn" ? "#b45309" : "#b91c1c",
        text: sim.stateMsg,
      });
      ctx.shape(artLayer, "text", {
        x: 320,
        y: 274,
        "text-anchor": "middle",
        "font-size": 13,
        "font-weight": 700,
        text: `Daily: ${waterPerDay.toFixed(1)} L Water · ${elecPerDay} Na+ Tabs · ${kcalPerDay} kcal · ${pace.toUpperCase()}`,
      });
      ctx.shape(artLayer, "text", {
        x: 320,
        y: 302,
        "text-anchor": "middle",
        "font-size": 12,
        fill: "#475569",
        text: `Tap any card above or drag 💧 water scrubber (1.0–2.5 L/day)`,
      });
      ctx.shape(artLayer, "line", { x1: 90, y1: 344, x2: 550, y2: 344, stroke: "#94a3b8", "stroke-width": 4, "stroke-linecap": "round" });

      ctx.status(sim.stateMsg, sim.tone);
      addReadout(ctx, [
        ["Water / Day", `${waterPerDay.toFixed(1)} L (${sim.totalWaterUsed.toFixed(1)}/6L)`],
        ["Serum Na+", `${sim.sodiumMmol} mmol/L`],
        ["Caloric Net", `${sim.kcalBalance >= 0 ? "+" : ""}${sim.kcalBalance} kcal/d`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([["desert", "☀️ Desert"], ["alpine", "❄️ Alpine"]], env, (v) => { env = v; render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup([["rest", "Rest"], ["steady", "Steady"], ["forced", "Forced"]], pace, (v) => { pace = v; render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("💧 Water ±", () => { waterPerDay = waterPerDay >= 2.5 ? 1.0 : Number((waterPerDay + 0.5).toFixed(1)); ctx.sfx.pop(); render(); }),
      ctx.btn("⚡ Na+ Tabs ±", () => { elecPerDay = (elecPerDay + 1) % 4; ctx.sfx.pop(); render(); }),
      ctx.btn("🥪 Food ±", () => { kcalPerDay = kcalPerDay >= 2000 ? 1000 : kcalPerDay + 500; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 5.3: Two-Node Gagge Human Thermoregulatory ODE Model (<canvas> + RK4) (MS)
  function mountGaggeTwoNode(ctx) {
    const W = 640, H = 400;
    const wrap = ctx.E("div", { class: "surv-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: W, height: H, "aria-label": "Gagge two-node core and skin RK4 thermoregulation plot" });
    const svg = ctx.svg("Gagge ODE interactive controls overlay", "0 0 640 400");
    svg.classList.add("surv-canvas-overlay");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    let clo = 1.2;
    let ambC = -4;
    let workW = 180;

    const handleLayer = ctx.shape(svg, "g", {});
    const cloHandle = ctx.handle(handleLayer, 320, 355, {
      color: "#0d7a5f",
      r: 12,
      hitR: 24,
      label: "🧥",
      pulse: true,
      attrs: { "aria-label": "Drag clothing insulation clo value" },
      onDrag: (px) => {
        clo = clamp(Number((((px - 90) / 460) * 3.0 + 0.2).toFixed(2)), 0.2, 3.2);
        render();
      },
    });

    function runGaggeRK4() {
      const Cc = 210000, Cs = 28000;
      const area = 1.85;
      const Rcl = clo * 0.155 + 0.08;
      let Tc = 37.0, Ts = 33.0;
      const series = [];
      const f = (tc, ts) => {
        const sigWarm = Math.max(0, tc - 37.0);
        const sigCold = Math.max(0, 36.8 - tc);
        const kBlood = 12 + sigWarm * 35; // W/K core-skin coupling
        const qCS = kBlood * (tc - ts);
        const mShiv = sigCold > 0 ? Math.min(200, sigCold * 85) : 0;
        const eSk = Math.min(350, sigWarm * 140);
        const qDry = (area * (ts - ambC)) / Rcl;
        return {
          dx: (workW + mShiv - 0.1 * workW - qCS) / Cc,
          dy: (qCS - qDry - eSk) / Cs,
        };
      };
      for (let m = 0; m <= 240; m += 1) {
        if (m % 4 === 0) series.push({ m, Tc, Ts });
        const nxt = FE.rk4Step(f, Tc, Ts, 60);
        Tc = clamp(nxt.x, 26, 42);
        Ts = clamp(nxt.y, 12, 41);
      }
      return series;
    }

    function render() {
      moveHandle(cloHandle, 90 + ((clo - 0.2) / 3.0) * 460, 355);
      const pts = runGaggeRK4();
      const g2 = canvas.getContext("2d");
      if (g2) {
        const dark = document.documentElement.dataset.theme === "dark";
        g2.clearRect(0, 0, W, H);
        g2.fillStyle = dark ? "#0f172a" : "#ffffff";
        g2.fillRect(14, 14, W - 28, H - 28);
        g2.strokeStyle = dark ? "#334155" : "#cbd5e1";
        g2.lineWidth = 2;
        g2.strokeRect(14, 14, W - 28, H - 28);

        // Plot box
        const x0 = 68, y0 = 44, w = 524, h = 258;
        g2.strokeStyle = dark ? "#334155" : "#e2e8f0";
        g2.lineWidth = 1;
        for (let T = 20; T <= 40; T += 5) {
          const yy = y0 + ((40 - T) / 20) * h;
          g2.beginPath(); g2.moveTo(x0, yy); g2.lineTo(x0 + w, yy); g2.stroke();
          g2.fillStyle = dark ? "#94a3b8" : "#475569";
          g2.font = "bold 12px sans-serif";
          g2.fillText(`${T}°C`, 26, yy + 4);
        }

        // Core Tc curve (emerald) & Skin Ts curve (sky)
        const drawLine = (key, col) => {
          g2.beginPath();
          pts.forEach((p, idx) => {
            const px = x0 + (p.m / 240) * w;
            const py = y0 + ((40 - clamp(p[key], 20, 40)) / 20) * h;
            if (idx === 0) g2.moveTo(px, py);
            else g2.lineTo(px, py);
          });
          g2.strokeStyle = col;
          g2.lineWidth = 3.5;
          g2.stroke();
        };
        drawLine("Tc", dark ? "#34d399" : "#0d7a5f");
        drawLine("Ts", dark ? "#38bdf8" : "#0284c7");

        g2.fillStyle = dark ? "#f1f5f9" : "#0f172a";
        g2.font = "bold 13px sans-serif";
        g2.fillText(`Gagge RK4 (4h) · Core Tc (Green) & Skin Ts (Blue) · Clo = ${fmt(clo, 2)}`, 74, 34);
        g2.fillText("Drag 🧥 Insulation Clo along track (0.2 → 3.2 clo)", 168, 330);
      }

      const end = pts[pts.length - 1];
      ctx.status(end.Tc < 35 ? "Core temp falling (<35°C)! Raise clo insulation!" : `4-Hr Steady: Core ${fmt(end.Tc, 1)}°C, Skin ${fmt(end.Ts, 1)}°C`, end.Tc < 35 ? "danger" : "good");
      addReadout(ctx, [
        ["Clothing Clo", `${fmt(clo, 2)} clo`],
        ["4-Hr Core T_c", `${fmt(end.Tc, 1)} °C`],
        ["4-Hr Skin T_s", `${fmt(end.Ts, 1)} °C`],
        ["Ambient / Work", `${ambC}°C · ${workW}W`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🌡️ Air: -12 / -4 / +28°C", () => { ambC = ambC === -4 ? 28 : ambC === 28 ? -12 : -4; ctx.sfx.pop(); render(); }),
      ctx.btn("🥾 Work: 90W / 240W", () => { workW = workW === 180 ? 280 : workW === 280 ? 90 : 180; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 5.4: Desalination Reverse Osmosis Π = iMRT (MS)
  function mountRODesalination(ctx) {
    let feed = "seawater"; // "brackish" (0.1M) | "seawater" (0.6M NaCl)
    const wb = GW.create(ctx, {
      ariaLabel: "Reverse osmosis freshwater flux vs applied pump pressure",
      domain: [0, 70],
      range: [0, 45],
      axesOpts: { xLabel: "Pump ΔP (bar)", yLabel: "Flux J_w (L/m²h)" },
      handles: [{ id: "dp", x: 50, y: 20, color: "#0369a1", label: "💧", pulse: true }],
      fns: [
        {
          color: "var(--surv-svg-blue)",
          fn: (dp) => {
            const M = feed === "seawater" ? 0.6 : 0.12;
            const piBar = 2 * M * 0.08314 * 298; // i=2 for NaCl
            const Aw = 1.1;
            return Math.max(0, Aw * (dp - piBar));
          },
        },
      ],
      onEval: (s) => {
        const dp = s.handles.dp.x;
        const M = feed === "seawater" ? 0.6 : 0.12;
        const piBar = 2 * M * 0.08314 * 298;
        const flux = Math.max(0, 1.1 * (dp - piBar));
        return {
          status: dp <= piBar ? `ΔP < Π (${fmt(piBar, 1)} bar)! Forward osmosis pulls brine back!` : `Freshwater permeate flux J_w = ${fmt(flux, 1)} L/(m²·h) ✅`,
          tone: dp <= piBar ? "danger" : "good",
          readout: [
            ["Osmotic Π = iMRT", `${fmt(piBar, 1)} bar`],
            ["Applied ΔP", `${fmt(dp, 1)} bar`],
            ["Net Driving ΔP−Π", `${fmt(dp - piBar, 1)} bar`],
            ["Permeate Flux", `${fmt(flux, 1)} L/m²h`],
          ],
        };
      },
    });
    ctrlRow(ctx, [
      ctx.chipGroup([["seawater", "🌊 Seawater (0.6M)"], ["brackish", "💧 Brackish (0.12M)"]], feed, (v) => { feed = v; wb.render(); }),
    ]);
    wb.render();
  }

  // 5.5: Micro-Hydro Pelton Turbine & Penstock Head Loss (MS)
  function mountMicroHydro(ctx) {
    const svg = ctx.svg("Micro-hydro Pelton turbine and penstock Darcy-Weisbach head loss", "0 0 640 400");
    ctx.stage.append(svg);

    let grossH = 42; // 10..80 m
    let flowLps = 18; // 4..45 L/s
    let pipeDiaMm = 110; // 75 | 110 | 160

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hHandle = ctx.handle(handleLayer, 320, 200, {
      color: "#0284c7",
      r: 13,
      hitR: 26,
      label: "⚡",
      pulse: true,
      attrs: { "aria-label": "Drag flow Q (x) and elevation head H (y)" },
      onDrag: (px, py) => {
        flowLps = clamp(Math.round(((px - 66) / 510) * 41 + 4), 4, 45);
        grossH = clamp(Math.round(80 - ((py - 44) / 290) * 70), 10, 80);
        render();
      },
    });

    function calcPower(Q_lps, H_m) {
      const Q = Q_lps / 1000;
      const D = pipeDiaMm / 1000;
      const A = Math.PI * (D / 2) * (D / 2);
      const v = Q / A;
      const f = 0.022;
      const L = 120;
      const hf = f * (L / D) * ((v * v) / (2 * 9.81));
      const netH = Math.max(0, H_m - hf);
      const pW = 0.72 * 1000 * 9.81 * Q * netH;
      return { pW, hf, netH, v };
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      const map = EC.axes(ctx, layer, { x: 66, y: 44, w: 510, h: 290 }, { x: [4, 45], y: [10, 80] }, { xLabel: "Flow Q (L/s)", yLabel: "Head H (m)" });
      moveHandle(hHandle, map.toSvgX(flowLps), map.toSvgY(grossH));

      // Draw 2 kW constant power contour
      const pts = [];
      for (let q = 5; q <= 45; q += 1) {
        const res = calcPower(q, 1);
        const hNeed = safeDiv(2000, 0.72 * 9810 * (q / 1000), 85) + res.hf;
        if (hNeed <= 80 && hNeed >= 10) pts.push(`${pts.length === 0 ? "M" : "L"}${fmt(map.toSvgX(q), 1)},${fmt(map.toSvgY(hNeed), 1)}`);
      }
      if (pts.length >= 2) ctx.shape(layer, "path", { d: pts.join(" "), fill: "none", stroke: "var(--surv-svg-green)", "stroke-width": 2.8, "stroke-dasharray": "6 4" });

      const res = calcPower(flowLps, grossH);
      callout(ctx, layer, 415, 72, `Pelton Power: ${fmt(res.pW / 1000, 2)} kW (Loss h_f=${fmt(res.hf, 1)}m)`, {
        color: res.pW >= 2000 ? "var(--surv-svg-green)" : "var(--surv-svg-amber)",
        fontSize: 12.5,
      });

      ctx.status(res.hf > grossH * 0.35 ? "Small pipe choking flow with high Darcy friction! Upsize penstock!" : `Net Head = ${fmt(res.netH, 1)} m · Output = ${fmt(res.pW / 1000, 2)} kW`, res.pW >= 2000 ? "good" : "warn");
      addReadout(ctx, [
        ["Gross / Net Head", `${grossH}m / ${fmt(res.netH, 1)}m`],
        ["Friction Loss h_f", `${fmt(res.hf, 1)} m`],
        ["Pipe Diameter", `${pipeDiaMm} mm`],
        ["Pelton Output", `${fmt(res.pW / 1000, 2)} kW`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([[75, "75 mm Pipe"], [110, "110 mm Pipe"], [160, "160 mm Pipe"]], String(pipeDiaMm), (v) => { pipeDiaMm = Number(v); render(); }),
    ]);
    render();
  }

  // 5.6: Permaculture Closed-Loop Aquaponics Nitrogen Cycle (MS)
  function mountAquaponicsN(ctx) {
    const svg = ctx.svg("Aquaponics closed-loop nitrification ODE", "0 0 640 400");
    ctx.stage.append(svg);

    let feedRate = 40; // g/day
    let biofilter = 1.0; // 0.3 (undersized) .. 1.6
    let plantBeds = 1.0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const fHandle = ctx.handle(handleLayer, 90 + (feedRate / 100) * 460, 336, {
      color: "#d97706",
      r: 13,
      hitR: 26,
      label: "🐟",
      pulse: true,
      attrs: { "aria-label": "Drag daily fish feed rate g/day" },
      onDrag: (px) => {
        feedRate = clamp(Math.round(((px - 90) / 460) * 90 + 10), 10, 100);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      moveHandle(fHandle, 90 + ((feedRate - 10) / 90) * 460, 336);

      // Integrate 30-day nitrogen cycle
      let nh3 = 0.2, no2 = 0.2, no3 = 12;
      const nh3In = feedRate * 0.032;
      for (let d = 0; d < 60; d++) {
        const dt = 0.5;
        const r1 = biofilter * 0.9 * nh3;
        const r2 = biofilter * 0.85 * no2;
        const rPlant = plantBeds * 0.14 * no3;
        nh3 = Math.max(0, nh3 + (nh3In - r1) * dt);
        no2 = Math.max(0, no2 + (r1 - r2) * dt);
        no3 = Math.max(0, no3 + (r2 - rPlant) * dt);
      }

      const toxic = nh3 > 1.2 || no2 > 1.0;
      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      callout(ctx, layer, 320, 42, `Aquaponics N-Cycle · Feed ${feedRate} g/d`, { fontSize: 13.5 });

      const boxes = [
        { x: 52, y: 105, title: "🐟 Fish Tank", val: `NH₃: ${fmt(nh3, 2)} mg/L`, ok: nh3 <= 1.2 },
        { x: 245, y: 105, title: "🦠 Biofilter", val: `NO₂⁻: ${fmt(no2, 2)} mg/L`, ok: no2 <= 1.0 },
        { x: 438, y: 105, title: "🥬 Grow Beds", val: `NO₃⁻: ${fmt(no3, 1)} mg/L`, ok: no3 >= 5 && no3 <= 90 },
      ];
      boxes.forEach((b) => {
        ctx.shape(layer, "rect", { x: b.x, y: b.y, width: 150, height: 120, rx: 16, fill: "var(--surv-svg-panel-alt)", stroke: b.ok ? "var(--surv-svg-green)" : "var(--surv-svg-coral)", "stroke-width": 3 });
        ctx.shape(layer, "text", { x: b.x + 75, y: b.y + 40, "text-anchor": "middle", "font-size": 14, "font-weight": 800, text: b.title });
        ctx.shape(layer, "text", { x: b.x + 75, y: b.y + 82, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: b.ok ? "var(--surv-svg-green)" : "var(--surv-svg-coral)", text: b.val });
      });

      ctx.shape(layer, "line", { x1: 90, y1: 336, x2: 550, y2: 336, stroke: "var(--surv-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 372, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Drag 🐟 Fish Feed Rate: ${feedRate} g/day` });

      ctx.status(toxic ? "Ammonia/Nitrite toxic spike! Lower feed or expand biofilter media!" : "Balanced closed-loop nitrification feeding lush crops!", toxic ? "danger" : "good");
      addReadout(ctx, [
        ["Ammonia NH₃", `${fmt(nh3, 2)} mg/L`],
        ["Nitrite NO₂⁻", `${fmt(no2, 2)} mg/L`],
        ["Nitrate NO₃⁻", `${fmt(no3, 1)} mg/L`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🦠 Biofilter: Small / Large", () => { biofilter = biofilter === 1.0 ? 0.35 : 1.0; ctx.sfx.pop(); render(); }),
      ctx.btn("🥬 Plant Beds: 1× / 2×", () => { plantBeds = plantBeds === 1.0 ? 2.0 : 1.0; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 5.7: Wildfire Smoke-Plume Gaussian Dispersion & Spotting (MS)
  function mountWildfirePlume(ctx) {
    const svg = ctx.svg("Wildfire Gaussian smoke plume dispersion", "0 0 640 400");
    ctx.stage.append(svg);

    let windMs = 8; // 2..18 m/s
    let stab = "D"; // "B" (unstable) | "D" (neutral) | "F" (stable)
    let camp = { x: 420, y: 200 };

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const campHandle = ctx.handle(handleLayer, camp.x, camp.y, {
      color: "#0d7a5f",
      r: 13,
      hitR: 26,
      label: "⛺",
      pulse: true,
      attrs: { "aria-label": "Drag camp location out of wildfire smoke plume" },
      onDrag: (px, py) => {
        camp = { x: clamp(px, 140, 595), y: clamp(py, 50, 350) };
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      moveHandle(campHandle, camp.x, camp.y);
      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });

      const sigScale = stab === "B" ? 1.55 : stab === "D" ? 1.0 : 0.55;
      const fireX = 72, fireY = 200;
      // Draw concentric plume envelope polygons
      [3.0, 1.8, 0.9].forEach((mult, idx) => {
        const halfW = (28 + idx * 0) * mult * sigScale;
        ctx.shape(layer, "polygon", {
          points: `${fireX},${fireY} 615,${fireY - halfW * 1.4} 615,${fireY + halfW * 1.4}`,
          fill: idx === 0 ? "rgba(100,116,139,0.18)" : idx === 1 ? "rgba(234,88,12,0.22)" : "rgba(220,38,38,0.28)",
        });
      });

      ctx.shape(layer, "text", { x: fireX, y: fireY + 12, "text-anchor": "middle", "font-size": 34, text: "🔥" });

      const dxKm = Math.max(0.2, (camp.x - fireX) / 80);
      const dyKm = Math.abs(camp.y - fireY) / 80;
      const sy = 0.12 * dxKm * sigScale;
      const sz = 0.08 * dxKm * sigScale;
      const Q = 450; // g/s PM2.5
      const pm25 = clamp((Q / (Math.PI * windMs * sy * sz)) * Math.exp(-(dyKm * dyKm) / (2 * sy * sy)) * 45, 0, 999);
      const cleanAir = pm25 < 35;

      callout(ctx, layer, 340, 42, `Downwind PM2.5 at ⛺: ${Math.round(pm25)} µg/m³ (${cleanAir ? "Safe ✅" : "Hazardous Smoke!"})`, {
        color: cleanAir ? "var(--surv-svg-green)" : "var(--surv-svg-coral)",
        fontSize: 13,
      });

      ctx.status(cleanAir ? "Crosswind camp avoids toxic plume & downwind ember spotting!" : "Camp sits inside smoke plume! Drag ⛺ crosswind (up or down)!", cleanAir ? "good" : "danger");
      addReadout(ctx, [
        ["Stability Class", `${stab} (${stab === "B" ? "Unstable" : stab === "D" ? "Neutral" : "Stable"})`],
        ["Wind Speed", `${windMs} m/s`],
        ["Camp PM2.5", `${Math.round(pm25)} µg/m³`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([["B", "B · Gusty"], ["D", "D · Neutral"], ["F", "F · Inversion"]], stab, (v) => { stab = v; render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("💨 Wind: 4 / 8 / 15 m/s", () => { windMs = windMs === 8 ? 15 : windMs === 15 ? 4 : 8; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 5.8: Off-Grid Anaerobic Biodigester Methane Yield (MS)
  function mountBiodigester(ctx) {
    let regime = "meso"; // "psychro" (20C) | "meso" (37C) | "thermo" (55C)
    const wb = GW.create(ctx, {
      ariaLabel: "Anaerobic biodigester methane yield vs C:N ratio",
      domain: [10, 45],
      range: [0, 500],
      axesOpts: { xLabel: "Feedstock C:N Ratio", yLabel: "CH₄ (L/kg VS)" },
      handles: [{ id: "cn", x: 25, y: 380, color: "#0d7a5f", label: "♻️", pulse: true }],
      fns: [
        {
          color: "var(--surv-svg-green)",
          fn: (cn) => {
            const tMult = regime === "thermo" ? 1.12 : regime === "meso" ? 1.0 : 0.45;
            const peak = 420 * tMult;
            return clamp(peak * Math.exp(-Math.pow((cn - 26) / 11, 2)), 0, 500);
          },
        },
      ],
      onEval: (s) => {
        const cn = s.handles.cn.x;
        const tMult = regime === "thermo" ? 1.12 : regime === "meso" ? 1.0 : 0.45;
        const ch4 = clamp(420 * tMult * Math.exp(-Math.pow((cn - 26) / 11, 2)), 0, 500);
        const note = cn < 18 ? "NH₃ toxicity (too much N)!" : cn > 34 ? "Slow carbon-starved acid!" : "Optimal ~25:1 C:N ✅";
        return {
          status: `${note} · Yield = ${Math.round(ch4)} L CH₄/kg`,
          tone: cn >= 18 && cn <= 34 && regime !== "psychro" ? "good" : "warn",
          readout: [
            ["C:N Ratio", `${fmt(cn, 1)} : 1`],
            ["Temp Regime", regime === "thermo" ? "55°C Thermo" : regime === "meso" ? "37°C Meso" : "20°C Cold"],
            ["Methane Yield", `${Math.round(ch4)} L/kg`],
          ],
        };
      },
    });
    ctrlRow(ctx, [
      ctx.chipGroup([["psychro", "20°C Cold"], ["meso", "37°C Meso"], ["thermo", "55°C Thermo"]], regime, (v) => { regime = v; wb.render(); }),
    ]);
    wb.render();
  }

  const chapters = [
    {
      id: "weather-hazards",
      tier: "ms",
      icon: "⛈️",
      title: "Weather Hazards",
      prompt: "Read the falling barometer and move camp away from wash and ridge.",
      speech: {
        en: "Watch the falling barometer! Stay out of dry canyons and high ridges.",
        fr: "Surveille le baromètre en baisse. Évite les ravins secs et les crêtes.",
        zh: "注意气压骤降！远离干涸河谷与暴露山脊。",
        yue: "留意氣壓急跌！遠離乾涸河谷同高地山脊。",
      },
      biggerIdea: {
        summary: "Rapid pressure drops (>3 hPa/hr) signal severe convection: flash floods sweep dry canyons from distant rain, while ridges attract lightning.",
        formula: "ΔP/Δt < −3 hPa/hr  ⇒  Evacuate Wash & Ridge",
        note: "Lightning crouch on an insulated pad minimizes step-potential current.",
      },
      mount: (ctx) => mountWeatherHazards(wrapCtxLight(ctx)),
    },
    {
      id: "ration-budget",
      tier: "ms",
      icon: "🥪",
      title: "Ration & Electrolyte",
      prompt: "Balance 3 days of water, sodium tabs, and calories for your pace.",
      speech: {
        en: "Balance water, salt tablets, and food energy across three trail days.",
        fr: "Équilibre eau, électrolytes et calories sur trois jours de marche.",
        zh: "合理分配三天的饮水、电解质盐片和食物热量。",
        yue: "合理分配三日嘅飲水、電解質同食物熱量。",
      },
      biggerIdea: {
        summary: "Heavy sweating depletes both water and sodium. Drinking large volumes of plain water without electrolytes dilutes serum Na+ (<135 mmol/L).",
        formula: "[Na⁺]_serum ≈ Na_total / TBW   (Target: 135–145 mmol/L)",
        note: "Lowering pace during peak desert heat sharply cuts water loss.",
      },
      mount: (ctx) => mountRationBudget(wrapCtxLight(ctx)),
    },
    {
      id: "gagge-two-node-ode",
      tier: "ms",
      icon: "📈",
      title: "Gagge 2-Node Thermo ODE",
      prompt: "Drag clothing clo insulation to integrate Core & Skin temperature via RK4!",
      speech: {
        en: "Coupled core and skin differential equations model blood flow, shivering, and sweating!",
        fr: "Deux équations couplées noyau-peau modélisent frissons, sueur et flux sanguin !",
        zh: "用四阶龙格库塔积分核心与皮肤双节点体温耦合微分方程！",
        yue: "用核心同皮膚雙節點耦合微分方程模擬發抖、流汗同血流散熱！",
      },
      biggerIdea: {
        summary: "Gagge's 2-node physiological model couples an inner core compartment (C_c) and outer skin shell (C_s) linked by dynamically vasodilating skin blood flow.",
        formula: "C_c Ṫ_c = M − E_res − K_blood(T_c − T_s)   |   C_s Ṫ_s = K_blood(T_c − T_s) − Q_dry − E_sk",
        note: "Vasoconstriction in cold limits skin heat loss, sacrificing cold fingers to guard the 37°C core.",
      },
      mount: (ctx) => mountGaggeTwoNode(wrapCtx(ctx)),
    },
    {
      id: "ro-desalination-osmosis",
      tier: "ms",
      icon: "🌊",
      title: "RO Desalination Π = iMRT",
      prompt: "Drag pump pressure ΔP past seawater's 27 bar osmotic pressure to produce freshwater!",
      speech: {
        en: "You must push seawater harder than twenty-seven atmospheres just to overcome osmotic pressure!",
        fr: "Il faut dépasser vingt-sept bars de pression osmotique pour dessaler l'eau de mer !",
        zh: "反渗透海水淡化必须加压超过二十七个大气压的渗透压门槛！",
        yue: "反滲透海水化淡一定要加壓超過二十七個大氣壓滲透壓先出到淡水！",
      },
      biggerIdea: {
        summary: "Dissolved ions (i=2 for NaCl) create van 't Hoff osmotic pressure Π = iMRT ≈ 27 bar in seawater; reverse osmosis requires ΔP > Π.",
        formula: "J_w = A_w (ΔP − ΔΠ),   Π = i M R T",
        note: "Energy recovery exchangers recapture brine pressure to make emergency desalination viable.",
      },
      mount: (ctx) => mountRODesalination(wrapCtx(ctx)),
    },
    {
      id: "micro-hydro-pelton",
      tier: "ms",
      icon: "⚡",
      title: "Micro-Hydro Pelton Power",
      prompt: "Drag penstock head H and flow Q while watching Darcy-Weisbach pipe friction!",
      speech: {
        en: "Water power grows with head and flow, unless a narrow pipe wastes energy to friction!",
        fr: "La puissance croît avec la chute et le débit, sauf si le tuyau étroit frotte trop !",
        zh: "水电功率取决于落差和流量，但过细的水管会消耗大量沿程水头损失！",
        yue: "水電功率取決於落差同流量，但如果水管太幼會俾摩擦力蝕晒！",
      },
      biggerIdea: {
        summary: "Darcy-Weisbach head loss scales with v² / D, or 1 / D⁵ for fixed flow Q—so upsizing a penstock pipe dramatically recovers turbine pressure.",
        formula: "P = η ρ g Q (H − h_f),   h_f = f (L/D) (v² / 2g)",
        note: "High-head Pelton wheels thrive on tiny mountain streams using high-velocity jets.",
      },
      mount: (ctx) => mountMicroHydro(wrapCtx(ctx)),
    },
    {
      id: "aquaponics-nitrogen-loop",
      tier: "ms",
      icon: "🐟",
      title: "Aquaponics N-Cycle ODE",
      prompt: "Drag daily fish feed rate to balance Nitrosomonas, Nitrobacter, and plant uptake!",
      speech: {
        en: "Beneficial bacteria turn toxic fish ammonia into nitrate fertilizer that feeds camp greens!",
        fr: "Des bactéries utiles transforment l'ammoniac toxique en engrais nitrate pour les plantes !",
        zh: "硝化细菌把有毒鱼氨转化为硝酸盐肥料，在闭环中同时养鱼种菜！",
        yue: "益菌將有毒魚氨轉做硝酸鹽肥料，喺閉環系統同時養魚同種菜！",
      },
      biggerIdea: {
        summary: "Coupled first-order ODEs link fish excretion (NH₃), two-step nitrification (NH₃ → NO₂⁻ → NO₃⁻), and hydroponic plant assimilation.",
        formula: "d[NH₃]/dt = S_feed − k₁[NH₃],   d[NO₃⁻]/dt = k₂[NO₂⁻] − k_plant[NO₃⁻]",
        note: "Overfeeding crashes the biofilter first, causing lethal ammonia spikes.",
      },
      mount: (ctx) => mountAquaponicsN(wrapCtx(ctx)),
    },
    {
      id: "wildfire-gaussian-plume",
      tier: "ms",
      icon: "💨",
      title: "Wildfire Smoke Plume",
      prompt: "Drag the camp crosswind out of the Gaussian smoke plume across atmospheric stability classes!",
      speech: {
        en: "Stable night inversions trap dense smoke close to the ground—move camp crosswind!",
        fr: "Les inversions nocturnes plaquent la fumée au sol : déplace le camp perpendiculairement au vent !",
        zh: "夜间逆温层会把浓烟压在地面扩散不开，扎营要向侧风方向转移！",
        yue: "夜晚逆溫層會將濃煙壓喺地面散唔開，紮營要向橫風方向避開！",
      },
      biggerIdea: {
        summary: "Gaussian plume dispersion spreads smoke via stability-dependent standard deviations σ_y(x) and σ_z(x), peaking sharply along the downwind centerline.",
        formula: "C(x,y,0) = [Q / (π u σ_y σ_z)] exp(−y² / 2σ_y²) exp(−H² / 2σ_z²)",
        note: "Evacuating crosswind clears the plume much faster than running straight downwind.",
      },
      mount: (ctx) => mountWildfirePlume(wrapCtx(ctx)),
    },
    {
      id: "anaerobic-biodigester",
      tier: "ms",
      icon: "♻️",
      title: "Biodigester Methane Yield",
      prompt: "Drag feedstock Carbon-to-Nitrogen ratio and temperature to maximize biogas CH₄!",
      speech: {
        en: "Feed anaerobic microbes a balanced 25-to-1 carbon-nitrogen diet to brew clean cooking methane!",
        fr: "Nourris les microbes anaérobies au ratio carbone-azote 25:1 pour produire du méthane !",
        zh: "把厌氧发酵的碳氮比调到二十五比一并保持三十七度，沼气产气率最高！",
        yue: "將厭氧發酵嘅碳氮比調到二十五比一再保溫三十七度，沼氣產量最高！",
      },
      biggerIdea: {
        summary: "Anaerobic digestion couples hydrolysis, acetogenesis, and methanogenesis; extreme C:N ratios stall microbes via ammonia toxicity (low C:N) or nitrogen starvation (high C:N).",
        formula: "C₆H₁₂O₆ → 3 CH₄ + 3 CO₂   (Optimal C:N ≈ 25:1)",
        note: "Thermophilic (55°C) reactors digest faster and sanitize pathogens, at higher heat cost.",
      },
      mount: (ctx) => mountBiodigester(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("survival", "u5-ms-systems-odes", chapters);
})();
