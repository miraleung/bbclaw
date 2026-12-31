/* Unit 6 (Master's / PhD): Coupled Transport, Koopman SAR, ECLSS & Grid Resilience (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabySurvKit;
  const EC = window.StemEngines?.common;
  const GW = window.StemEngines?.graph;
  const { clamp, lerp, safeDiv, fmt, dist, playWin, wrapCtx, moveHandle, addReadout, ctrlRow, callout, makeStageBtn } = K;

  // 6.1: Coupled Heat-Mass Transfer in Breathable Membranes (MS)
  function mountBreathableMembrane(ctx) {
    const svg = ctx.svg("Coupled heat and vapor transport across microporous membrane", "0 0 640 400");
    ctx.stage.append(svg);

    let poreUm = 0.25; // 0.05..2.0 um
    let outRH = 50; // 20..98 %
    let sweatRate = 320; // g/m2h

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pHandle = ctx.handle(handleLayer, 320, 328, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "🔬",
      pulse: true,
      attrs: { "aria-label": "Drag membrane pore diameter micrometers" },
      onDrag: (px) => {
        poreUm = clamp(Number((((px - 90) / 460) * 1.95 + 0.05).toFixed(2)), 0.05, 2.0);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      moveHandle(pHandle, 90 + ((poreUm - 0.05) / 1.95) * 460, 328);

      // Rain entry pressure Young-Laplace (hydrophobic PTFE theta ~ 115 deg, gamma=0.072 N/m)
      const rM = (poreUm * 1e-6) / 2;
      const dP_bar = Math.abs((-2 * 0.072 * Math.cos((115 * Math.PI) / 180)) / rM) / 1e5;
      const rainHeadM = dP_bar * 10.2;
      const mvtr = clamp(1800 * Math.sqrt(poreUm / 0.2) * ((100 - outRH) / 60), 40, 2600);
      const waterproof = rainHeadM >= 20;
      const dryInside = mvtr >= sweatRate;

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      callout(ctx, layer, 320, 42, `Pore ${fmt(poreUm, 2)} µm · Rain Head ${fmt(rainHeadM, 1)} m · MVTR ${Math.round(mvtr)} g/m²h`, {
        color: waterproof && dryInside ? "var(--surv-svg-green)" : "var(--surv-svg-amber)",
        fontSize: 12.5,
      });

      // Inside body microclimate (left) -> Membrane (center) -> Storm outside (right)
      ctx.shape(layer, "rect", { x: 46, y: 78, width: 225, height: 196, rx: 16, fill: "var(--surv-amber)" });
      ctx.shape(layer, "text", { x: 158, y: 125, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--surv-amber-ink)", text: "Body Microclimate" });
      ctx.shape(layer, "text", { x: 158, y: 165, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: dryInside ? "var(--surv-amber-ink)" : "var(--surv-coral-ink)", text: dryInside ? "Sweat Vapor Escapes ✅" : "Clammy Condensation ⚠️" });

      ctx.shape(layer, "rect", { x: 288, y: 78, width: 64, height: 196, rx: 10, fill: "#e2e8f0", stroke: "#0369a1", "stroke-width": 3, "stroke-dasharray": poreUm > 0.8 ? "10 8" : "none" });
      ctx.shape(layer, "text", { x: 320, y: 180, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#0f172a", text: "ePTFE" });

      ctx.shape(layer, "rect", { x: 369, y: 78, width: 225, height: 196, rx: 16, fill: "var(--surv-sky)" });
      ctx.shape(layer, "text", { x: 482, y: 125, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--surv-sky-ink)", text: `Storm Air (RH ${outRH}%)` });
      ctx.shape(layer, "text", { x: 482, y: 165, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: waterproof ? "var(--surv-sky-ink)" : "var(--surv-coral-ink)", text: waterproof ? "Rain Blocked ✅" : "Water Leaks In! 🌧️" });

      ctx.shape(layer, "line", { x1: 90, y1: 328, x2: 550, y2: 328, stroke: "var(--surv-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Drag 🔬 Pore Size (0.15–0.30 µm = Sweet Spot)` });

      ctx.status(
        waterproof && dryInside ? "Optimal microporous sweet spot: blocks rain droplets while breathing vapor!" : !waterproof ? "Pores too large—hydrostatic rain breaches jacket!" : "High outdoor RH chokes vapor gradient—open pit zips!",
        waterproof && dryInside ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Pore Diameter", `${fmt(poreUm, 2)} µm`],
        ["Waterproof Head", `${fmt(rainHeadM, 1)} m`],
        ["Vapor Flux MVTR", `${Math.round(mvtr)} g/m²·h`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🌦️ Storm RH: 50% / 95%", () => { outRH = outRH === 50 ? 95 : 50; ctx.sfx.pop(); render(); }),
      ctx.btn("🥾 Sweet Spot (0.20 µm)", () => { poreUm = 0.20; outRH = 50; playWin(ctx); render(); }, { primary: true }),
    ]);
    render();
  }

  // 6.2: Optimal SAR Multi-Agent Sweep Path Allocation (Koopman Search Theory) (MS)
  function mountKoopmanSweep(ctx) {
    const svg = ctx.svg("Koopman optimal search-and-rescue effort allocation", "0 0 640 400");
    ctx.stage.append(svg);

    const sectors = [
      { name: "Ridge", p: 0.48, k: 0.55, hrs: 2 },
      { name: "Valley", p: 0.32, k: 0.75, hrs: 2 },
      { name: "Forest", p: 0.20, k: 0.30, hrs: 0 },
    ];
    const maxBudget = 8;

    const layer = ctx.shape(svg, "g", {});

    function globalPOS() {
      return sectors.reduce((acc, s) => acc + s.p * (1 - Math.exp(-s.k * s.hrs)), 0);
    }

    function solveKoopman() {
      // Water-filling KKT solution: p_i k_i exp(-k_i E_i) = lambda
      sectors.forEach((s) => (s.hrs = 0));
      for (let step = 0; step < maxBudget * 2; step++) {
        let bestIdx = 0;
        let bestGain = -1;
        sectors.forEach((s, i) => {
          const mg = s.p * s.k * Math.exp(-s.k * s.hrs);
          if (mg > bestGain) { bestGain = mg; bestIdx = i; }
        });
        sectors[bestIdx].hrs += 0.5;
      }
      playWin(ctx);
      render();
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      const used = sectors.reduce((a, s) => a + s.hrs, 0);
      const pos = globalPOS();

      callout(ctx, layer, 320, 42, `Budget: ${used}/${maxBudget} Team-Hrs · Global POS = ${fmt(pos * 100, 1)}%`, {
        color: pos >= 0.72 ? "var(--surv-svg-green)" : "var(--surv-svg-blue)",
        fontSize: 13.5,
      });

      sectors.forEach((s, idx) => {
        const bx = 42 + idx * 190;
        const mg = s.p * s.k * Math.exp(-s.k * s.hrs);
        const pod = 1 - Math.exp(-s.k * s.hrs);
        ctx.shape(layer, "rect", { x: bx, y: 76, width: 174, height: 228, rx: 16, fill: "var(--surv-svg-panel-alt)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: bx + 87, y: 102, "text-anchor": "middle", "font-size": 15, "font-weight": 800, text: s.name });
        ctx.shape(layer, "text", { x: bx + 87, y: 126, "text-anchor": "middle", "font-size": 12, "font-weight": 700, text: `POA ${(s.p * 100).toFixed(0)}% · k=${s.k}` });
        ctx.shape(layer, "text", { x: bx + 87, y: 168, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--surv-svg-green)", text: `${s.hrs} hr` });
        ctx.shape(layer, "text", { x: bx + 87, y: 196, "text-anchor": "middle", "font-size": 12, "font-weight": 700, text: `POD: ${(pod * 100).toFixed(0)}%` });
        ctx.shape(layer, "text", { x: bx + 87, y: 218, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--surv-svg-blue)", text: `Marginal: ${fmt(mg, 3)}` });

        const plus = makeStageBtn(ctx, layer, `Add 1 hr to ${s.name}`, () => {
          if (used + 1 <= maxBudget) { s.hrs += 1; ctx.sfx.pop(); render(); }
        });
        ctx.shape(plus, "rect", { x: bx + 94, y: 244, width: 64, height: 42, rx: 10, fill: "var(--surv-svg-green)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 1.5 });
        ctx.shape(plus, "text", { x: bx + 126, y: 270, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--surv-svg-on-accent)", text: "+1h" });

        const minus = makeStageBtn(ctx, layer, `Remove 1 hr from ${s.name}`, () => {
          if (s.hrs >= 1) { s.hrs -= 1; ctx.sfx.pop(); render(); }
        });
        ctx.shape(minus, "rect", { x: bx + 16, y: 244, width: 64, height: 42, rx: 10, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
        ctx.shape(minus, "text", { x: bx + 48, y: 270, "text-anchor": "middle", "font-size": 15, "font-weight": 900, text: "-1h" });
      });

      ctx.status("Equalize marginal gain p·k·e^(-kE) across searched sectors (Koopman Water-Filling)!");
      addReadout(ctx, [
        ["Allocation", sectors.map((s) => `${s.name}:${s.hrs}h`).join(" ")],
        ["Global POS", `${fmt(pos * 100, 1)} %`],
        ["Hours Used", `${used} / ${maxBudget} hr`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚡ Solve Optimal Koopman", solveKoopman, { primary: true }),
      ctx.btn("↺ Clear Effort", () => { sectors.forEach((s) => (s.hrs = 0)); ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 6.3: Closed-Loop ECLSS Space/Submarine CO2 Sabatier Scrubbing (MS)
  function mountEclssSabatier(ctx) {
    const svg = ctx.svg("Closed-loop ECLSS Sabatier CO2 reduction and O2 recovery", "0 0 640 400");
    ctx.stage.append(svg);

    let crew = 4; // 1..8
    let sabatierOn = true;
    let h2Supply = 1.0; // 0.5..1.5x stoichiometric

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const crewHandle = ctx.handle(handleLayer, 90 + ((crew - 1) / 7) * 460, 326, {
      color: "#0284c7",
      r: 13,
      hitR: 26,
      label: "👨‍🚀",
      pulse: true,
      attrs: { "aria-label": "Drag crew count from 1 to 8" },
      onDrag: (px) => {
        crew = clamp(Math.round(((px - 90) / 460) * 7 + 1), 1, 8);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      moveHandle(crewHandle, 90 + ((crew - 1) / 7) * 460, 326);

      const co2KgD = crew * 1.0;
      const o2NeedKgD = crew * 0.84;
      const recovEff = sabatierOn ? Math.min(1.0, h2Supply) * 0.5 : 0; // Sabatier recovers 50% of O2 from CO2 without methane pyrolysis
      const o2RecovKgD = o2NeedKgD * recovEff * 1.9; // up to ~95% loop with full H2
      const netO2Deficit = Math.max(0, o2NeedKgD - o2RecovKgD);
      const co2Ppm = sabatierOn ? Math.round(450 + crew * 180) : Math.round(450 + crew * 1650);

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "#0f172a", stroke: "#38bdf8", "stroke-width": 2 });
      callout(ctx, layer, 320, 42, `ECLSS Loop · Crew: ${crew} · Cabin CO₂: ${co2Ppm} ppm`, {
        bg: "#1e293b",
        stroke: "#38bdf8",
        color: co2Ppm > 5000 ? "#fb7185" : "#34d399",
        fontSize: 13.5,
      });

      const nodes = [
        { x: 52, title: "👨‍🚀 Cabin", line: `CO₂ +${fmt(co2KgD, 1)} kg/d` },
        { x: 245, title: "⚗️ Sabatier", line: sabatierOn ? "CO₂+4H₂→2H₂O ✅" : "BYPASSED ⚠️" },
        { x: 438, title: "⚡ Electrolysis", line: `O₂ +${fmt(o2RecovKgD, 2)} kg/d` },
      ];
      nodes.forEach((n) => {
        ctx.shape(layer, "rect", { x: n.x, y: 112, width: 150, height: 118, rx: 16, fill: "#1e293b", stroke: "#38bdf8", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: n.x + 75, y: 152, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#f8fafc", text: n.title });
        ctx.shape(layer, "text", { x: n.x + 75, y: 192, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#38bdf8", text: n.line });
      });

      ctx.shape(layer, "line", { x1: 90, y1: 326, x2: 550, y2: 326, stroke: "#475569", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 365, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: `Drag 👨‍🚀 Crew Size: ${crew} Astronauts` });

      ctx.status(sabatierOn ? `Sabatier cuts O₂ resupply by ${Math.round(safeDiv(o2RecovKgD, o2NeedKgD, 0) * 100)}%!` : "Sabatier OFF — CO₂ climbs rapidly!", sabatierOn ? "good" : "danger");
      addReadout(ctx, [
        ["Crew Demand", `${fmt(o2NeedKgD, 2)} kg O₂/d`],
        ["O₂ Recovered", `${fmt(o2RecovKgD, 2)} kg/d`],
        ["Resupply Deficit", `${fmt(netO2Deficit, 2)} kg/d`],
        ["Cabin CO₂", `${co2Ppm} ppm`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚗️ Toggle Sabatier", () => { sabatierOn = !sabatierOn; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("💧 H₂ Feed: 0.5× / 1×", () => { h2Supply = h2Supply === 1.0 ? 0.5 : 1.0; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 6.4: Epidemic SIR + Quarantine Vector Control in Camps (MS)
  function mountCampSIR(ctx) {
    const svg = ctx.svg("Camp epidemic SIR ODE with quarantine intervention", "0 0 640 400");
    ctx.stage.append(svg);

    let r0 = 3.2; // 1.2..5.0
    let qRate = 0.25; // 0..0.6

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const qHandle = ctx.handle(handleLayer, 320, 326, {
      color: "#0d7a5f",
      r: 13,
      hitR: 26,
      label: "🏥",
      pulse: true,
      attrs: { "aria-label": "Drag quarantine isolation rate" },
      onDrag: (px) => {
        qRate = clamp(Number((((px - 90) / 460) * 0.6).toFixed(2)), 0, 0.6);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      moveHandle(qHandle, 90 + (qRate / 0.6) * 460, 326);

      const gamma = 0.14;
      const beta = r0 * gamma;
      const rEff = safeDiv(beta, gamma + qRate, 0);

      let S = 0.98, I = 0.02, R = 0;
      const ptsI = [], ptsS = [];
      let peakI = I;
      for (let d = 0; d <= 90; d++) {
        ptsI.push({ d, v: I });
        ptsS.push({ d, v: S });
        if (I > peakI) peakI = I;
        const dS = -beta * S * I;
        const dI = beta * S * I - (gamma + qRate) * I;
        const dR = (gamma + qRate) * I;
        S = clamp(S + dS * 0.8, 0, 1);
        I = clamp(I + dI * 0.8, 0, 1);
        R = clamp(R + dR * 0.8, 0, 1);
      }

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      const map = EC.axes(ctx, layer, { x: 66, y: 42, w: 510, h: 244 }, { x: [0, 90], y: [0, 1] }, { xLabel: "Days", yLabel: "Pop. Share" });

      const draw = (pts, col) => {
        const d = pts.map((p, i) => `${i === 0 ? "M" : "L"}${fmt(map.toSvgX(p.d), 1)},${fmt(map.toSvgY(p.v), 1)}`).join(" ");
        ctx.shape(layer, "path", { d, fill: "none", stroke: col, "stroke-width": 3.2 });
      };
      draw(ptsS, "var(--surv-svg-blue)");
      draw(ptsI, "var(--surv-svg-coral)");

      callout(ctx, layer, 420, 68, `R_eff = ${fmt(rEff, 2)} · Peak Infected: ${(peakI * 100).toFixed(0)}%`, {
        color: rEff < 1 ? "var(--surv-svg-green)" : "var(--surv-svg-coral)",
        fontSize: 13,
      });

      ctx.shape(layer, "line", { x1: 90, y1: 326, x2: 550, y2: 326, stroke: "var(--surv-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 365, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Drag 🏥 Quarantine Rate γ_q = ${fmt(qRate, 2)} / day` });

      ctx.status(rEff < 1 ? "R_eff < 1! Outbreak dies out before overwhelming camp!" : "R_eff ≥ 1! Raise sanitation or quarantine speed!", rEff < 1 ? "good" : "warn");
      addReadout(ctx, [
        ["Base R₀", fmt(r0, 1)],
        ["Quarantine γ_q", `${fmt(qRate, 2)} /d`],
        ["Effective R_eff", `${fmt(rEff, 2)} ${rEff < 1 ? "✅" : "⚠️"}`],
        ["Peak Active", `${(peakI * 100).toFixed(1)} %`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([[1.8, "🧼 Clean WASH (R₀ 1.8)"], [3.2, "💧 Standard (R₀ 3.2)"], [4.8, "⚠️ Dense (R₀ 4.8)"]], String(r0), (v) => { r0 = Number(v); render(); }),
    ]);
    render();
  }

  // 6.5: Structural Snow-Load & Improvised Igloo Catenary Arch Stress (PhD)
  function mountIglooArch(ctx) {
    const svg = ctx.svg("Igloo catenary arch compression stress vs thickness", "0 0 640 400");
    ctx.stage.append(svg);

    let spanM = 3.0; // 2.0..4.5 m
    let heightM = 1.9; // 1.0..2.8 m
    let wallCm = 25; // 12..45 cm

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const apexHandle = ctx.handle(handleLayer, 320, 120, {
      color: "#0284c7",
      r: 13,
      hitR: 26,
      label: "❄️",
      pulse: true,
      attrs: { "aria-label": "Drag igloo dome height and half-span" },
      onDrag: (px, py) => {
        heightM = clamp(Number((((290 - py) / 190) * 1.8 + 1.0).toFixed(2)), 1.0, 2.8);
        spanM = clamp(Number(((Math.abs(px - 320) / 180) * 2.5 + 2.0).toFixed(2)), 2.0, 4.5);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      const halfPx = ((spanM - 2.0) / 2.5) * 140 + 80;
      const topPy = 290 - ((heightM - 1.0) / 1.8) * 185;
      moveHandle(apexHandle, 320 + halfPx * 0.35, topPy);

      const rCurv = (spanM * spanM) / (8 * heightM) + heightM / 2;
      const snowLoadKpa = 4.2; // heavy wet snow + block self-weight
      const stressKpa = (snowLoadKpa * rCurv) / (2 * (wallCm / 100));
      const yieldKpa = 38; // sintered snow block compressive limit
      const sf = safeDiv(yieldKpa, stressKpa, 1);

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-sky)", stroke: "var(--surv-svg-blue)", "stroke-width": 2 });
      ctx.shape(layer, "rect", { x: 14, y: 290, width: 612, height: 96, rx: 14, fill: "#e2e8f0" });

      // Catenary-like arch shell
      ctx.shape(layer, "path", {
        d: `M ${320 - halfPx} 290 Q 320 ${topPy - (290 - topPy) * 0.65} ${320 + halfPx} 290`,
        fill: sf >= 1.2 ? "#ffffff" : "#fecdd3",
        stroke: sf >= 1.2 ? "#0284c7" : "#be123c",
        "stroke-width": clamp(wallCm * 0.45, 5, 22),
      });

      callout(ctx, layer, 320, 44, `Arch σ_c = ${fmt(stressKpa, 1)} kPa (Limit ${yieldKpa} kPa) · FS = ${fmt(sf, 2)}`, {
        color: sf >= 1.2 ? "var(--surv-svg-green)" : "var(--surv-svg-coral)",
        fontSize: 13,
      });

      ctx.status(
        sf >= 1.2 ? "Steep catenary curve channels roof load cleanly into compression!" : "Flat roof arch has huge curvature R—raise dome height or thicken snow blocks!",
        sf >= 1.2 ? "good" : "danger",
      );
      addReadout(ctx, [
        ["Span / Height", `${fmt(spanM, 1)}m / ${fmt(heightM, 1)}m`],
        ["Block Thickness", `${wallCm} cm`],
        ["Compressive σ_c", `${fmt(stressKpa, 1)} kPa`],
        ["Safety Factor", `${fmt(sf, 2)} ${sf >= 1.2 ? "✅" : "⚠️"}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🧱 Wall: 15 / 25 / 40cm", () => { wallCm = wallCm === 25 ? 40 : wallCm === 40 ? 15 : 25; ctx.sfx.pop(); render(); }),
      ctx.btn("❄️ Optimal Catenary", () => { spanM = 2.8; heightM = 2.2; wallCm = 30; playWin(ctx); render(); }, { primary: true }),
    ]);
    render();
  }

  // 6.6: Atmospheric Water-Harvesting MOF Adsorption Thermodynamics (PhD)
  function mountMofWater(ctx) {
    let nightRH = 35; // 15..85 %
    const wb = GW.create(ctx, {
      ariaLabel: "MOF-801 S-shaped water sorption isotherm vs relative humidity",
      domain: [0, 100],
      range: [0, 0.42],
      axesOpts: { xLabel: "Relative Humidity (%)", yLabel: "Water Uptake (kg/kg)" },
      handles: [{ id: "rh", x: 35, y: 0.30, color: "#0d7a5f", label: "💧", pulse: true }],
      fns: [
        {
          color: "var(--surv-svg-green)",
          fn: (rh, s) => {
            const p0 = s.params.stepRh ?? 22;
            return clamp(0.36 / (1 + Math.exp(-(rh - p0) / 4.2)), 0, 0.4);
          },
        },
      ],
      onEval: (s) => {
        nightRH = s.handles.rh.x;
        const p0 = s.params.stepRh ?? 22;
        const qNight = 0.36 / (1 + Math.exp(-(nightRH - p0) / 4.2));
        const qDay = 0.36 / (1 + Math.exp(-(8 - p0) / 4.2)); // 65°C solar heating drops local RH to ~8%
        const yieldKg = Math.max(0, qNight - qDay);
        return {
          status: yieldKg > 0.18 ? `Desert night harvest: ${fmt(yieldKg, 2)} L per kg MOF!` : "Night RH below MOF inflection step—lower step threshold or wait for cooler dawn!",
          tone: yieldKg > 0.18 ? "good" : "warn",
          readout: [
            ["Night RH", `${Math.round(nightRH)} %`],
            ["Night Uptake", `${fmt(qNight, 3)} kg/kg`],
            ["Day Desorbed", `${fmt(yieldKg, 3)} L/kg`],
          ],
        };
      },
    });
    const st = wb.getState();
    st.params.stepRh = 22;
    ctrlRow(ctx, [
      ctx.chipGroup([[22, "MOF-801 (22% Step)"], [45, "Silica Gel (45%)"]], "22", (v) => { st.params.stepRh = Number(v); wb.render(); }),
    ]);
    wb.render();
  }

  // 6.7: Tsunami / Storm-Surge Wave Shoaling & Evacuation Timing (PhD)
  function mountTsunamiShoaling(ctx) {
    const svg = ctx.svg("Tsunami Green's Law wave shoaling and coastal evacuation", "0 0 640 400");
    ctx.stage.append(svg);

    let shelfDepthM = 20; // 4..200 m
    const deepH_m = 0.8; // open ocean amplitude
    const deepDepth_m = 4000;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const dHandle = ctx.handle(handleLayer, 440, 220, {
      color: "#0284c7",
      r: 13,
      hitR: 26,
      label: "🌊",
      pulse: true,
      attrs: { "aria-label": "Drag wave probe toward shallow shoreline" },
      onDrag: (px) => {
        const t = clamp((px - 110) / 440, 0, 1);
        shelfDepthM = Math.round(lerp(4000, 4, t * t));
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      const t = Math.sqrt(clamp((4000 - shelfDepthM) / 3996, 0, 1));
      const wx = 110 + t * 440;
      moveHandle(dHandle, wx, 155);

      const cSpeed = Math.sqrt(9.81 * shelfDepthM); // m/s
      const ampM = deepH_m * Math.pow(deepDepth_m / Math.max(2, shelfDepthM), 0.25);
      const kmh = cSpeed * 3.6;

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-sky)", stroke: "var(--surv-svg-blue)", "stroke-width": 2 });
      // Seabed sloping up to right shore
      ctx.shape(layer, "polygon", { points: "14,386 14,350 220,340 480,235 626,165 626,386", fill: "#92400e" });
      // Water polygon
      ctx.shape(layer, "polygon", { points: "14,175 565,175 480,235 220,340 14,350", fill: "#0284c7", opacity: 0.52 });
      // Wave crest peak
      const crestH = clamp(ampM * 18, 12, 115);
      ctx.shape(layer, "path", {
        d: `M ${wx - 36} 175 Q ${wx} ${175 - crestH} ${wx + 36} 175`,
        fill: "#38bdf8",
        stroke: "#0369a1",
        "stroke-width": 3,
      });

      ctx.shape(layer, "text", { x: 585, y: 158, "text-anchor": "middle", "font-size": 26, text: "⛰️" });
      callout(ctx, layer, 260, 48, `Depth ${shelfDepthM} m · Speed ${Math.round(kmh)} km/h · Height ${fmt(ampM, 1)} m`, {
        color: ampM > 3 ? "var(--surv-svg-coral)" : "var(--surv-svg-blue)",
        fontSize: 13,
      });

      ctx.status("As water shallows, wave speed drops c=√(gh) while energy bunches height by Green's Law h^{-1/4}!");
      addReadout(ctx, [
        ["Water Depth h", `${shelfDepthM} m`],
        ["Wave Speed c", `${Math.round(kmh)} km/h`],
        ["Shoaled Height", `${fmt(ampM, 2)} m`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🌊 Deep Trench (4000m)", () => { shelfDepthM = 4000; ctx.sfx.pop(); render(); }),
      ctx.btn("🏖️ Shallow Cove (5m)", () => { shelfDepthM = 5; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 6.8: Resilience Graph Percolation for Community Water/Power Grids (PhD)
  function mountGridPercolation(ctx) {
    const svg = ctx.svg("Community lifeline network bond percolation simulator", "0 0 640 400");
    ctx.stage.append(svg);

    // 3x3 grid of nodes
    const nodes = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        nodes.push({ id: r * 3 + c, x: 170 + c * 150, y: 95 + r * 108, label: r === 0 && c === 0 ? "⚡" : r === 2 && c === 2 ? "🏥" : String(r * 3 + c + 1) });
      }
    }
    const edges = [];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const u = r * 3 + c;
        if (c < 2) edges.push({ u, v: u + 1, alive: true });
        if (r < 2) edges.push({ u, v: u + 3, alive: true });
      }
    }

    const layer = ctx.shape(svg, "g", {});

    function reachableFromZero() {
      const seen = new Set([0]);
      const q = [0];
      while (q.length) {
        const cur = q.shift();
        for (const e of edges) {
          if (!e.alive) continue;
          if (e.u === cur && !seen.has(e.v)) { seen.add(e.v); q.push(e.v); }
          else if (e.v === cur && !seen.has(e.u)) { seen.add(e.u); q.push(e.u); }
        }
      }
      return seen;
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      const reach = reachableFromZero();
      const hospOk = reach.has(8);
      const aliveCount = edges.filter((e) => e.alive).length;
      const pBond = aliveCount / edges.length;

      callout(ctx, layer, 320, 40, `Tap Links to Simulate Storm Outages · p = ${fmt(pBond, 2)} (p_c = 0.50)`, {
        color: hospOk ? "var(--surv-svg-green)" : "var(--surv-svg-coral)",
        fontSize: 12.5,
      });

      edges.forEach((e, idx) => {
        const a = nodes[e.u], b = nodes[e.v];
        const btn = makeStageBtn(ctx, layer, `Toggle lifeline link ${idx + 1}`, () => {
          e.alive = !e.alive;
          ctx.sfx.pop();
          render();
        });
        ctx.shape(btn, "line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "transparent", "stroke-width": 24 });
        ctx.shape(btn, "line", {
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          stroke: e.alive ? "var(--surv-svg-green)" : "var(--surv-svg-coral)",
          "stroke-width": e.alive ? 6 : 3,
          "stroke-dasharray": e.alive ? "none" : "6 6",
        });
      });

      nodes.forEach((n) => {
        const lit = reach.has(n.id);
        ctx.shape(layer, "circle", { cx: n.x, cy: n.y, r: 22, fill: lit ? "var(--surv-mint)" : "var(--surv-svg-panel-alt)", stroke: lit ? "var(--surv-svg-green)" : "var(--surv-svg-panel-stroke)", "stroke-width": 3 });
        ctx.shape(layer, "text", { x: n.x, y: n.y + 6, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: lit ? "var(--surv-mint-ink)" : "var(--surv-svg-ink)", text: n.label });
      });

      ctx.status(hospOk ? `Clinic connected! Giant component covers ${reach.size}/9 nodes.` : "Clinic disconnected! Network fell below percolation threshold!", hospOk ? "good" : "danger");
      addReadout(ctx, [
        ["Active Links p", `${aliveCount}/${edges.length} (${fmt(pBond, 2)})`],
        ["Powered Nodes", `${reach.size} / 9`],
        ["Clinic Status", hospOk ? "Online ✅" : "Isolated ⚠️"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⛈️ Random 50% Failure", () => {
        edges.forEach((e) => (e.alive = Math.random() < 0.55));
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("🔧 Restore All Links", () => {
        edges.forEach((e) => (e.alive = true));
        playWin(ctx);
        render();
      }, { primary: true }),
    ]);
    render();
  }

  const chapters = [
    {
      id: "vapor-membrane-transfer",
      tier: "ms",
      icon: "🧥",
      title: "Breathable Membrane Flux",
      prompt: "Slide pore diameter µm to balance waterproof rain pressure against vapor breathing!",
      speech: {
        en: "Micropores stop big raindrops by surface tension while letting tiny water vapor molecules escape!",
        fr: "Les micropores bloquent la pluie par capillarité tout en laissant sortir la vapeur d'eau !",
        zh: "微孔防水透气膜靠表面张力挡住雨水，同时让水蒸气分子顺利扩散出去！",
        yue: "微孔防水透氣膜靠表面張力擋住雨水，同時俾水蒸氣分子散走！",
      },
      biggerIdea: {
        summary: "Laplace capillary entry pressure ΔP = −2γ cosθ / r_pore blocks liquid water when pores stay sub-micron, while Knudsen + Fick diffusion vents vapor.",
        formula: "J_v = −D_eff ∂C/∂x   |   ΔP_entry = −2γ cosθ / r_pore",
        note: "When outside humidity nears 100%, ΔC vanishes—mechanical pit zips become essential.",
      },
      mount: (ctx) => mountBreathableMembrane(wrapCtx(ctx)),
    },
    {
      id: "koopman-sar-sweep",
      tier: "ms",
      icon: "🚁",
      title: "Koopman Multi-Agent SAR",
      prompt: "Allocate 8 team-hours across Ridge, Valley, and Forest to maximize global POS!",
      speech: {
        en: "Allocate search teams where each extra hour yields the highest marginal detection gain!",
        fr: "Répartis les équipes là où chaque heure ajoutée maximise la probabilité de détection !",
        zh: "把搜救时间优先投向边际探测收益最高的区域，使全局发现概率最大！",
        yue: "將搜救時間優先放喺邊際發現概率最高嘅區域，令整體尋獲率最大！",
      },
      biggerIdea: {
        summary: "Koopman optimal search theory maximizes Σ p_i (1 − e^{−k_i E_i}) via water-filling KKT conditions: equalize marginal gain p_i k_i e^{−k_i E_i} = λ.",
        formula: "max Σ p_i (1 − e^{−k_i E_i})   ⇒   p_i k_i e^{−k_i E_i} = λ",
        note: "Even high-POA forests lose marginal priority once dense canopy slows k_i.",
      },
      mount: (ctx) => mountKoopmanSweep(wrapCtx(ctx)),
    },
    {
      id: "eclss-sabatier-co2",
      tier: "ms",
      icon: "🛸",
      title: "ECLSS Sabatier Loop",
      prompt: "Drag crew count and toggle the Sabatier reactor to close the spacecraft O₂–H₂O loop!",
      speech: {
        en: "The Sabatier reactor turns crew CO2 and hydrogen back into breathable water and oxygen!",
        fr: "Le réacteur Sabatier recycle le CO2 et l'hydrogène en eau puis en oxygène respirable !",
        zh: "萨巴蒂尔反应器把宇航员呼出的二氧化碳和氢气合成水再电解回氧气！",
        yue: "薩巴蒂爾反應器將二氧化碳同氫氣變返水再電解成氧氣！",
      },
      biggerIdea: {
        summary: "Sabatier methanation (CO₂ + 4H₂ → CH₄ + 2H₂O) paired with water electrolysis closes most of the oxygen loop on space stations and submarines.",
        formula: "CO₂ + 4 H₂ → CH₄ + 2 H₂O   |   2 H₂O → 2 H₂ + O₂",
        note: "Without methane pyrolysis, half the hydrogen exits as CH₄ unless replenished.",
      },
      mount: (ctx) => mountEclssSabatier(wrapCtx(ctx)),
    },
    {
      id: "camp-sir-quarantine",
      tier: "ms",
      icon: "🏥",
      title: "Camp SIR & Quarantine",
      prompt: "Drag quarantine isolation speed γ_q to drive effective reproduction R_eff below 1!",
      speech: {
        en: "Fast clean-water sanitation and quick isolation push R-effective below one to halt outbreaks!",
        fr: "L'eau propre et l'isolement rapide font passer R effectif sous 1 pour stopper l'épidémie !",
        zh: "洁净饮水与快速隔离把有效再生数降到一以下，就能迅速平息营地疫情！",
        yue: "乾淨食水同快速隔離將有效傳播數降到一以下，就可以煞停疫情！",
      },
      biggerIdea: {
        summary: "In the SIR compartmental model, quarantine increases removal rate (γ + γ_q), reducing R_eff = β / (γ + γ_q) and flattening the active peak.",
        formula: "dS/dt = −βSI,  dI/dt = βSI − (γ + γ_q)I   |   R_eff < 1",
        note: "Clean WASH infrastructure lowers transmission β directly before cases appear.",
      },
      mount: (ctx) => mountCampSIR(wrapCtx(ctx)),
    },
    {
      id: "igloo-arch-snowload",
      tier: "phd",
      icon: "❄️",
      title: "Igloo Catenary Arch Stress",
      prompt: "Shape snow-dome height and span to keep shell compressive stress below snow yield!",
      speech: {
        en: "A tall catenary dome turns heavy snowpack weight into pure compressive strength instead of bending!",
        fr: "Un dôme en chaînette transforme le poids de la neige en compression pure sans flexion !",
        zh: "高拱悬链线雪屋把顶雪重力转为纯压力，避免扁平屋顶受弯塌陷！",
        yue: "高拱懸鏈線冰屋將積雪重量化為純壓力，唔會好似平頂咁受彎冧落嚟！",
      },
      biggerIdea: {
        summary: "An inverted catenary eliminates bending moments under uniform load. Flattening the dome increases radius of curvature R and amplifies hoop/meridional stress σ_c = wR / 2t.",
        formula: "y(x) = a cosh(x/a)   |   σ_c = w R / (2 t) < σ_yield",
        note: "Sintering cold snow blocks for an hour triples compressive shear strength.",
      },
      mount: (ctx) => mountIglooArch(wrapCtx(ctx)),
    },
    {
      id: "mof-atmospheric-water",
      tier: "phd",
      icon: "🏜️",
      title: "MOF Desert Air Harvesting",
      prompt: "Slide night humidity across the S-shaped MOF-801 sorption isotherm to harvest desert dew!",
      speech: {
        en: "Metal-organic frameworks pull water molecules from dry 25% desert air at night for solar release!",
        fr: "Les MOF capturent la vapeur d'eau même à 25% d'humidité nocturne avant la désorption solaire !",
        zh: "金属有机框架材料可在两成五湿度的荒漠夜晚吸湿，白天靠阳光释放纯水！",
        yue: "金屬有機框架材料可以喺極乾沙漠夜晚吸濕，日頭再用太陽能釋放淡水！",
      },
      biggerIdea: {
        summary: "Unlike silica gel, MOF-801 has a steep S-shaped Type-IV/V isotherm step near 20% RH, maximizing working capacity Δq between cool desert night and warm solar day.",
        formula: "Δq = q(RH_night, T_cool) − q(RH_day, T_solar)",
        note: "Steep isotherm steps allow passive solar thermal swings to desorb near-100% of captured water.",
      },
      mount: (ctx) => mountMofWater(wrapCtx(ctx)),
    },
    {
      id: "tsunami-wave-shoaling",
      tier: "phd",
      icon: "🌊",
      title: "Tsunami Wave Shoaling",
      prompt: "Drag the wave probe from 4,000 m abyss to 4 m shore to watch Green's Law surge!",
      speech: {
        en: "In deep ocean a tsunami glides unnoticed at jet speed, then slows and towers near shallow shores!",
        fr: "En haute mer le tsunami file à la vitesse d'un jet, puis ralentit et grandit près des côtes !",
        zh: "海啸在深海以喷气机速度悄然前行，到浅水近岸减速并急剧抬高浪峰！",
        yue: "海嘯喺深海好似噴射機咁快但好矮，一到淺灘減速浪峰就急劇升高！",
      },
      biggerIdea: {
        summary: "Shallow-water wave speed c = √(gh) slows from ~700 km/h to ~30 km/h near beaches; energy flux conservation F = E·c yields Green's Law amplitude scaling.",
        formula: "c = √(g h),   H₂ / H₁ = (h₁ / h₂)^{1/4}",
        note: "Drawback of coastal water before the crest is an urgent warning to climb high ground immediately.",
      },
      mount: (ctx) => mountTsunamiShoaling(wrapCtx(ctx)),
    },
    {
      id: "grid-resilience-percolation",
      tier: "phd",
      icon: "🔗",
      title: "Grid Resilience Percolation",
      prompt: "Tap network links to drop below the 2D square-lattice percolation threshold p_c = 0.5!",
      speech: {
        en: "Redundant mesh loops keep clinics powered until link failures cross the percolation threshold!",
        fr: "Les boucles redondantes maintiennent la clinique alimentée au-dessus du seuil de percolation !",
        zh: "冗余网格能在部分线路损毁时继续供电，一旦跌破渗流阈值网络就会碎裂！",
        yue: "冗餘網格喺部分線路斷裂時仍可通電，但低過滲流門檻就會成個網斷開！",
      },
      biggerIdea: {
        summary: "On a 2D square bond lattice, global connectivity undergoes a sharp phase transition at critical bond probability p_c = 1/2.",
        formula: "p > p_c = 0.50 ⇒ Giant Connected Component Percolates",
        note: "Tree networks fail on a single cut (p_c = 1), whereas meshed microgrids survive multiple faults.",
      },
      mount: (ctx) => mountGridPercolation(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("survival", "u6-coupled-resilience", chapters);
})();
