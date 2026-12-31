/* Unit 7 (PhD): Doctoral Resilience, Stochastic PDEs, Ecology & Inference Frontiers (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabySurvKit;
  const EC = window.StemEngines?.common;
  const FE = window.StemEngines?.fields;
  const GW = window.StemEngines?.graph;
  const { clamp, lerp, safeDiv, fmt, playWin, wrapCtx, wrapCtxLight, moveHandle, addReadout, ctrlRow, callout, makeStageBtn } = K;

  // 7.1 (Preserved + Drone Thermal SAR mode): Bayesian Search-and-Rescue (SAR)
  function mountBayesianSAR(ctx) {
    const svg = ctx.svg("Bayesian search and rescue posterior map", "0 0 640 400");
    ctx.stage.append(svg);

    const sectorDefs = [
      { id: 0, name: "A · North Ridge", k: 0.72, kDrone: 0.95, prior: 0.40, x: 25, y: 55, w: 285, h: 150 },
      { id: 1, name: "B · Creek Bed", k: 0.45, kDrone: 0.62, prior: 0.30, x: 330, y: 55, w: 285, h: 150 },
      { id: 2, name: "C · Pine Forest", k: 0.28, kDrone: 0.38, prior: 0.20, x: 25, y: 222, w: 285, h: 150 },
      { id: 3, name: "D · Old Trail", k: 0.88, kDrone: 1.15, prior: 0.10, x: 330, y: 222, w: 285, h: 150 },
    ];

    let poa = sectorDefs.map((s) => s.prior);
    let efforts = [0, 0, 0, 0];
    let selectedSector = 0;
    let totalHours = 0;
    let posTotal = 0;
    let found = false;
    let trueSector = 1;
    let assetMode = "ground"; // "ground" | "drone"

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#f0fdf4", stroke: "#15803d", "stroke-width": 2 });
    const mapLayer = ctx.shape(svg, "g", {});

    function podFor(idx, hrs) {
      const k = assetMode === "drone" ? sectorDefs[idx].kDrone : sectorDefs[idx].k;
      return 1 - Math.exp(-k * hrs);
    }

    function dispatchSweep(hours) {
      if (found) return;
      const j = selectedSector;
      const pod = podFor(j, hours);
      efforts[j] += hours;
      totalHours += hours;

      const cumPod = podFor(j, efforts[j]);
      if (j === trueSector && (cumPod > 0.72 || Math.random() < pod)) {
        found = true;
        posTotal = 1;
        playWin(ctx);
        ctx.status(`Hiker located in ${sectorDefs[j].name} after ${totalHours} hr!`, "good");
        render();
        return;
      }

      const denom = 1 - poa[j] * pod;
      posTotal = 1 - (1 - posTotal) * denom;
      poa = poa.map((p, i) => (i === j ? (p * (1 - pod)) / denom : p / denom));
      ctx.sfx.pop();
      ctx.status(`Negative sweep in ${sectorDefs[j].name} (POD ${(pod * 100).toFixed(0)}%). Posterior shifted!`);
      render();
    }

    function render() {
      mapLayer.replaceChildren();
      ctx.shape(mapLayer, "text", {
        x: 320,
        y: 38,
        "text-anchor": "middle",
        "font-size": 15.5,
        "font-weight": 800,
        text: "Tap Sector -> Dispatch Ground/Drone IR -> Bayesian Posterior Update",
      });

      sectorDefs.forEach((sec, idx) => {
        const p = poa[idx];
        const isSel = idx === selectedSector;
        const fillAlpha = clamp(0.12 + p * 0.75, 0.1, 0.85);
        const kShow = assetMode === "drone" ? sec.kDrone : sec.k;
        const g = ctx.shape(mapLayer, "g", {
          role: "button",
          tabindex: "0",
          "aria-label": `${sec.name} POA ${(p * 100).toFixed(1)}%`,
          style: "cursor:pointer",
          onclick: () => {
            selectedSector = idx;
            ctx.sfx.pop();
            render();
          },
        });
        ctx.shape(g, "rect", {
          x: sec.x,
          y: sec.y,
          width: sec.w,
          height: sec.h,
          rx: 16,
          fill: found && idx === trueSector ? "#bbf7d0" : `rgba(234, 88, 12, ${fillAlpha.toFixed(2)})`,
          stroke: isSel ? "#0f172a" : "#64748b",
          "stroke-width": isSel ? 4 : 2,
        });
        ctx.shape(g, "text", { x: sec.x + 16, y: sec.y + 30, "font-size": 15, "font-weight": 800, text: sec.name });
        ctx.shape(g, "text", {
          x: sec.x + 16,
          y: sec.y + 68,
          "font-size": 28,
          "font-weight": 900,
          text: found && idx === trueSector ? "🏕️ FOUND!" : `POA ${(p * 100).toFixed(1)}%`,
        });
        ctx.shape(g, "text", {
          x: sec.x + 16,
          y: sec.y + 102,
          "font-size": 13,
          "font-weight": 700,
          text: `Vis k=${kShow} · Effort: ${efforts[idx]} hr`,
        });
        ctx.shape(g, "text", {
          x: sec.x + 16,
          y: sec.y + 126,
          "font-size": 12.5,
          "font-weight": 700,
          fill: "#1e293b",
          text: `Next 2h POD: ${(podFor(idx, 2) * 100).toFixed(0)}%`,
        });
      });

      const bestIdx = poa.indexOf(Math.max(...poa));
      addReadout(ctx, [
        ["Selected Sector", sectorDefs[selectedSector].name],
        ["Highest Posterior", `${sectorDefs[bestIdx].name} (${(poa[bestIdx] * 100).toFixed(1)}%)`],
        ["Cumulative POS", `${(posTotal * 100).toFixed(1)}%`],
        ["Total Hours", `${totalHours} hr (${assetMode})`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([["ground", "🥾 Ground Team"], ["drone", "🚁 Thermal Drone IR"]], assetMode, (v) => { assetMode = v; render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🔍 Search 1 hr", () => dispatchSweep(1)),
      ctx.btn("🔎 Search 2 hr", () => dispatchSweep(2), { primary: true }),
      ctx.btn("↺ New Mission", () => {
        poa = sectorDefs.map((s) => s.prior);
        efforts = [0, 0, 0, 0];
        totalHours = 0;
        posTotal = 0;
        found = false;
        trueSector = Math.floor(Math.random() * 4);
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 7.2: Stochastic Heat-Wave Survivability Frontier PDE (<canvas>) (PhD)
  function mountHeatwavePDE(ctx) {
    const W = 640, H = 400;
    const wrap = ctx.E("div", { class: "surv-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: W, height: H, "aria-label": "2D urban-canopy heatwave survivability PDE canvas" });
    const svg = ctx.svg("Heatwave PDE hotspot handle", "0 0 640 400");
    svg.classList.add("surv-canvas-overlay");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const rows = 28, cols = 44;
    let grid = new Float64Array(rows * cols);
    let shadeTree = true;
    let src = { x: 0.35, y: 0.5 };

    function seed() {
      const sx = Math.round(src.x * (cols - 1));
      const sy = Math.round(src.y * (rows - 1));
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const d2 = (x - sx) * (x - sx) + (y - sy) * (y - sy);
          grid[y * cols + x] = 0.25 + 0.72 * Math.exp(-d2 / 48);
        }
      }
    }
    seed();

    const handleLayer = ctx.shape(svg, "g", {});
    const srcHandle = ctx.handle(handleLayer, src.x * W, src.y * H, {
      color: "#be123c",
      r: 12,
      hitR: 26,
      label: "🔥",
      pulse: true,
      attrs: { "aria-label": "Drag heatwave hotspot peak" },
      onDrag: (px, py) => {
        src = { x: clamp(px / W, 0.1, 0.9), y: clamp(py / H, 0.12, 0.88) };
        seed();
      },
    });

    function stepFrame() {
      // 2D heat diffusion + shaded cool oasis on right half
      const next = new Float64Array(rows * cols);
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const i = y * cols + x;
          if (x === 0 || x === cols - 1 || y === 0 || y === rows - 1) {
            next[i] = grid[i];
            continue;
          }
          const lap = grid[i - 1] + grid[i + 1] + grid[i - cols] + grid[i + cols] - 4 * grid[i];
          const sink = shadeTree && x > cols * 0.58 ? -0.025 : 0.008;
          const noise = (Math.random() - 0.5) * 0.012;
          next[i] = clamp(grid[i] + 0.16 * lap + sink + noise, 0.05, 1.0);
        }
      }
      grid = next;

      const g2 = canvas.getContext("2d");
      if (g2) {
        const cw = W / cols, ch = H / rows;
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const v = grid[y * cols + x];
            const r = Math.round(lerp(20, 239, v));
            const g = Math.round(lerp(90, 68, v));
            const b = Math.round(lerp(180, 48, v));
            g2.fillStyle = `rgb(${r},${g},${b})`;
            g2.fillRect(x * cw, y * ch, Math.ceil(cw), Math.ceil(ch));
          }
        }
        g2.fillStyle = "rgba(15, 23, 42, 0.72)";
        g2.fillRect(22, 16, 330, 30);
        g2.fillStyle = "#f8fafc";
        g2.font = "bold 13px sans-serif";
        g2.fillText(shadeTree ? "Left: Asphalt Heat | Right: Cool Canopy Oasis" : "All Concrete: Heat Island Persists!", 32, 36);
      }

      moveHandle(srcHandle, src.x * W, src.y * H);
      const maxVal = Math.max(...grid);
      const minVal = Math.min(...grid);
      const peakTw = 24 + maxVal * 14;
      const coolTw = 24 + minVal * 14;
      ctx.status(`Peak Wet-Bulb: ${fmt(peakTw, 1)}°C | Shaded Oasis: ${fmt(coolTw, 1)}°C`, peakTw >= 35 ? "warn" : "good");
      addReadout(ctx, [
        ["Peak Tw", `${fmt(peakTw, 1)} °C`],
        ["Canopy Tw", `${fmt(coolTw, 1)} °C`],
        ["Tree Cooling", shadeTree ? "Active (-5°C)" : "Disabled"],
      ]);
    }

    const timer = setInterval(stepFrame, 90);
    ctx.onCleanup(() => clearInterval(timer));

    ctrlRow(ctx, [
      ctx.btn("🌳 Toggle Canopy Oasis", () => { shadeTree = !shadeTree; ctx.sfx.pop(); }),
      ctx.btn("↺ Reset Thermal Pulse", () => { seed(); ctx.sfx.pop(); }),
    ]);
    stepFrame();
  }

  // 7.3: Inverse Thermal-Signature Infrared Stealth & Shelter Emissivity (PhD)
  function mountIRStealth(ctx) {
    let eps = 0.08; // Mylar 0.04..0.95
    const wb = GW.create(ctx, {
      ariaLabel: "Planck blackbody radiance vs wavelength for shelter emissivity",
      domain: [3, 20],
      range: [0, 38],
      axesOpts: { xLabel: "Wavelength λ (µm)", yLabel: "Radiance (W/m²·µm)" },
      handles: [{ id: "eps", x: 10, y: 12, color: "#0369a1", label: "📡", pulse: true }],
      fns: [
        {
          color: "var(--surv-svg-coral)",
          fn: (lam) => {
            // 305K human skin reference (eps=0.98)
            const c1 = 37418, c2 = 14388;
            return clamp(0.98 * safeDiv(c1, Math.pow(lam, 5) * (Math.exp(c2 / (lam * 305)) - 1), 0), 0, 38);
          },
        },
        {
          color: "var(--surv-svg-blue)",
          fn: (lam) => {
            const c1 = 37418, c2 = 14388;
            return clamp(eps * safeDiv(c1, Math.pow(lam, 5) * (Math.exp(c2 / (lam * 288)) - 1), 0), 0, 38);
          },
        },
      ],
      onEval: (s) => {
        // Map handle x in [3,20] to emissivity [0.04, 0.96]
        eps = clamp(Number((((s.handles.eps.x - 3) / 17) * 0.92 + 0.04).toFixed(2)), 0.04, 0.96);
        const radW = eps * 5.67e-8 * Math.pow(288, 4);
        const skinW = 0.98 * 5.67e-8 * Math.pow(305, 4);
        const lamPeak = 2898 / 288;
        return {
          status: eps <= 0.12 ? `Mylar ε=${eps} reflects internal heat & masks 9.5 µm IR glow!` : `High emissivity ε=${eps} radiates ${Math.round(radW)} W/m²!`,
          tone: eps <= 0.12 ? "good" : "warn",
          readout: [
            ["Surface ε", fmt(eps, 2)],
            ["Shelter Radiance", `${Math.round(radW)} W/m²`],
            ["Bare Skin (305K)", `${Math.round(skinW)} W/m²`],
            ["Wien Peak λ", `${fmt(lamPeak, 2)} µm`],
          ],
        };
      },
    });
    ctrlRow(ctx, [
      ctx.btn("✨ Mylar Foil (ε=0.05)", () => { wb.getState().handles.eps.x = 3.2; playWin(ctx); wb.render(); }),
      ctx.btn("⛺ Canvas (ε=0.90)", () => { wb.getState().handles.eps.x = 18.8; ctx.sfx.pop(); wb.render(); }),
    ]);
    wb.render();
  }

  // 7.4: Coupled Human-Ecosystem Lotka-Volterra Foraging Carrying Capacity (PhD)
  function mountLotkaForaging(ctx) {
    let harvestRate = 0.28; // over-harvest >= 0.65 collapses prey!
    const pp = FE.createPhasePortrait(ctx, {
      ariaLabel: "Lotka-Volterra prey and forager carrying capacity phase portrait",
      domain: [0.1, 3.0],
      range: [0.1, 2.5],
      x0: 1.5,
      y0: 0.9,
      axesOpts: { xLabel: "Prey Biomass x", yLabel: "Foragers y" },
      field: (x, y) => {
        const r = 1.2, Kcap = 2.8, alpha = 0.75, beta = 0.55, delta = 0.6;
        return {
          dx: r * x * (1 - x / Kcap) - (alpha + harvestRate) * x * y,
          dy: beta * x * y - delta * y,
        };
      },
      onEval: (s) => {
        const eqX = 0.6 / 0.55;
        const sustainable = harvestRate < 0.45;
        return {
          status: sustainable ? `Sustainable cycle around carrying capacity K=2.8!` : `Over-harvesting collapses prey trajectory toward 0!`,
          tone: sustainable ? "good" : "danger",
          readout: [
            ["Initial (x₀, y₀)", `(${fmt(s.x0, 2)}, ${fmt(s.y0, 2)})`],
            ["Extra Harvest", `${fmt(harvestRate, 2)} /yr`],
            ["Equilibrium x*", fmt(eqX, 2)],
          ],
        };
      },
    });
    ctrlRow(ctx, [
      ctx.chipGroup([[0.15, "🌿 Rotational (0.15)"], [0.35, "⚖️ Steady (0.35)"], [0.75, "⚠️ Over-Harvest (0.75)"]], String(harvestRate), (v) => {
        harvestRate = Number(v);
        pp.render();
      }),
    ]);
    pp.render();
  }

  // 7.5: Game-Theoretic Tragedy-of-the-Commons Watershed Allocation (PhD)
  function mountCommonsGame(ctx) {
    const svg = ctx.svg("Watershed tragedy of the commons Nash vs Pareto payoff", "0 0 640 400");
    ctx.stage.append(svg);

    let q1 = 6; // Camp 1 draw (1..12)
    let q2 = 6; // Camp 2 draw (1..12)
    let coop = false;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const qHandle = ctx.handle(handleLayer, 320, 326, {
      color: "#0284c7",
      r: 13,
      hitR: 26,
      label: "💧",
      pulse: true,
      attrs: { "aria-label": "Drag Camp 1 water withdrawal q1" },
      onDrag: (px) => {
        q1 = clamp(Math.round(((px - 90) / 460) * 11 + 1), 1, 12);
        if (coop) q2 = q1;
        else q2 = clamp(Math.round((20 - q1) / 2), 1, 12); // Best-response q2*(q1)
        render();
      },
    });

    function payoff(a, b) {
      // U_i = 20 q_i - (q_1 + q_2)^2
      const tot = a + b;
      return 20 * a - tot * tot;
    }

    function render() {
      layer.replaceChildren();
      moveHandle(qHandle, 90 + ((q1 - 1) / 11) * 460, 326);

      const u1 = payoff(q1, q2);
      const u2 = payoff(q2, q1);
      const social = u1 + u2;
      // Pareto optimum: max 20(q1+q2) - 2(q1+q2)^2 => q1+q2 = 5 => q1=2.5, q2=2.5 (social=50)
      // Nash equilibrium: 20 - 2(q1+q2) = 0 => q1+q2 = 10 => q1=3.33? Wait: U_1 = 20q1 - (q1+q2)^2 -> dU1/dq1 = 20 - 2q1 - 2q2 = 0 -> q1+q2 = 10 -> q1=q2=5? Wait: 20*5 - 10^2 = 0! Let's use 24q - (q1+q2)^2 -> Nash q=4+4=8 (u=32, soc=64) vs Pareto q1+q2=6 -> q=3+3=6 (soc=72)
      const uu1 = 24 * q1 - Math.pow(q1 + q2, 2);
      const uu2 = 24 * q2 - Math.pow(q1 + q2, 2);
      const totSoc = uu1 + uu2;
      const totDraw = q1 + q2;

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      callout(ctx, layer, 320, 42, `Total Aquifer Draw: ${totDraw} kL/d · Social Welfare = ${totSoc} (Max Pareto = 72)`, {
        color: totDraw <= 7 ? "var(--surv-svg-green)" : "var(--surv-svg-coral)",
        fontSize: 12.5,
      });

      const bars = [
        { title: "Camp A Payoff", val: uu1, x: 72, col: "var(--surv-svg-blue)" },
        { title: "Camp B Payoff", val: uu2, x: 250, col: "var(--surv-svg-violet)" },
        { title: "Joint Welfare", val: totSoc, x: 428, col: totSoc >= 70 ? "var(--surv-svg-green)" : "var(--surv-svg-amber)" },
      ];
      bars.forEach((b) => {
        const h = clamp(b.val * 0.95, 8, 122);
        ctx.shape(layer, "rect", { x: b.x, y: 84, width: 140, height: 204, rx: 14, fill: "var(--surv-svg-panel-alt)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: b.x + 70, y: 108, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: b.title });
        ctx.shape(layer, "rect", { x: b.x + 36, y: 256 - h, width: 68, height: h, rx: 8, fill: b.col });
        ctx.shape(layer, "text", { x: b.x + 70, y: 276, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: b.col, text: String(Math.round(b.val)) });
      });

      ctx.shape(layer, "line", { x1: 90, y1: 326, x2: 550, y2: 326, stroke: "var(--surv-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 365, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Drag 💧 Camp A Draw: ${q1} kL/d (Camp B = ${q2} kL/d)` });

      ctx.status(totSoc >= 70 ? "Cooperative treaty hits Pareto optimum (q=3+3, welfare 72)!" : "Selfish Nash best-response over-pumps the shared aquifer!", totSoc >= 70 ? "good" : "warn");
      addReadout(ctx, [
        ["Camp A / B Draw", `${q1} / ${q2} kL/d`],
        ["Joint Welfare", `${Math.round(totSoc)} (Max 72)`],
        ["Regime", coop ? "Cooperative Treaty ✅" : "Nash Best-Response"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🤝 Enforce Treaty (3+3)", () => { coop = true; q1 = 3; q2 = 3; playWin(ctx); render(); }, { primary: true }),
      ctx.btn("⚔️ Selfish Nash (4+4)", () => { coop = false; q1 = 4; q2 = 4; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 7.6: Non-Stationary Extreme-Value GEV Drought & Flash-Flood Design (PhD)
  function mountExtremeValueGEV(ctx) {
    let shiftMu = 1.2; // climate trend shift
    const wb = GW.create(ctx, {
      ariaLabel: "Non-stationary GEV flood return level vs return period",
      domain: [2, 100],
      range: [40, 260],
      axesOpts: { xLabel: "Return Period T (yr)", yLabel: "Peak Flow (m³/s)" },
      handles: [{ id: "T", x: 50, y: 150, color: "#0369a1", label: "⛈️", pulse: true }],
      fns: [
        {
          color: "var(--surv-svg-muted)",
          dash: "6 4",
          fn: (T) => {
            const p = 1 - 1 / Math.max(1.05, T);
            const xi = 0.18, sig = 18, mu = 80;
            return clamp(mu - (sig / xi) * (1 - Math.pow(-Math.log(p), -xi)), 40, 260);
          },
        },
        {
          color: "var(--surv-svg-coral)",
          fn: (T) => {
            const p = 1 - 1 / Math.max(1.05, T);
            const xi = 0.18, sig = 24, mu = 80 + shiftMu * 22;
            return clamp(mu - (sig / xi) * (1 - Math.pow(-Math.log(p), -xi)), 40, 260);
          },
        },
      ],
      onEval: (s) => {
        const T = s.handles.T.x;
        const p = 1 - 1 / Math.max(1.05, T);
        const xi = 0.18;
        const qHist = 80 - (18 / xi) * (1 - Math.pow(-Math.log(p), -xi));
        const qNew = 80 + shiftMu * 22 - (24 / xi) * (1 - Math.pow(-Math.log(p), -xi));
        return {
          status: `Non-stationary trend lifts ${Math.round(T)}-yr flood from ${Math.round(qHist)} to ${Math.round(qNew)} m³/s!`,
          readout: [
            ["Return Period T", `${Math.round(T)} yr`],
            ["Historic Q_T", `${Math.round(qHist)} m³/s`],
            ["Shifted Q_T(t)", `${Math.round(qNew)} m³/s`],
          ],
        };
      },
    });
    ctrlRow(ctx, [
      ctx.chipGroup([[0.0, "Stationary (0)"], [1.2, "Warming (+1.2)"], [2.2, "Severe (+2.2)"]], String(shiftMu), (v) => { shiftMu = Number(v); wb.render(); }),
    ]);
    wb.render();
  }

  // 7.7: Electro-Osmotic Soil/Clay Decontamination & Remediation (PhD)
  function mountElectroOsmotic(ctx) {
    const svg = ctx.svg("Electro-osmotic Helmholtz-Smoluchowski clay soil remediation", "0 0 640 400");
    ctx.stage.append(svg);

    let volts = 36; // 5..60 V across 1 m
    let phBuffer = true;
    let phase = 0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const vHandle = ctx.handle(handleLayer, 320, 326, {
      color: "#d97706",
      r: 13,
      hitR: 26,
      label: "⚡",
      pulse: true,
      attrs: { "aria-label": "Drag DC voltage gradient V/m" },
      onDrag: (px) => {
        volts = clamp(Math.round(((px - 90) / 460) * 55 + 5), 5, 60);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      moveHandle(vHandle, 90 + ((volts - 5) / 55) * 460, 326);

      const zetaMv = phBuffer ? -42 : -14; // mV (acid front shrinks zeta without buffer!)
      const kEo = Math.abs(zetaMv) * 1.1e-6; // m2/(V s)
      const vMmHr = kEo * volts * 3600 * 1000; // mm/hr pore velocity

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      callout(ctx, layer, 320, 42, `Field E = ${volts} V/m · ζ = ${zetaMv} mV · Electro-Osmotic Flow = ${fmt(vMmHr, 1)} mm/h`, {
        color: phBuffer ? "var(--surv-svg-green)" : "var(--surv-svg-amber)",
        fontSize: 12.5,
      });

      // Anode (+) left, Clay soil bed, Cathode (-) well right
      ctx.shape(layer, "rect", { x: 48, y: 92, width: 32, height: 175, rx: 8, fill: "#b91c1c" });
      ctx.shape(layer, "text", { x: 64, y: 185, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#ffffff", text: "+" });

      ctx.shape(layer, "rect", { x: 88, y: 92, width: 464, height: 175, rx: 10, fill: "#78350f", opacity: 0.78 });
      for (let i = 0; i < 6; i++) {
        const px = 110 + ((phase * (vMmHr * 0.25 + 3) + i * 74) % 410);
        const py = 122 + (i % 3) * 48;
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 7, fill: "#38bdf8", stroke: "#ffffff", "stroke-width": 1.5 });
      }

      ctx.shape(layer, "rect", { x: 560, y: 92, width: 32, height: 175, rx: 8, fill: "#0369a1" });
      ctx.shape(layer, "text", { x: 576, y: 185, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#ffffff", text: "−" });

      ctx.shape(layer, "line", { x1: 90, y1: 326, x2: 550, y2: 326, stroke: "var(--surv-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 365, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Drag ⚡ DC Field: ${volts} V/m` });

      ctx.status(phBuffer ? "Cathode pH buffering keeps clay ζ=-42 mV for steady toxin flushing!" : "Acid front neutralizes clay zeta potential—enable cathode buffer!", phBuffer ? "good" : "warn");
      addReadout(ctx, [
        ["Field Gradient E", `${volts} V/m`],
        ["Zeta Potential ζ", `${zetaMv} mV`],
        ["Flush Speed v_eo", `${fmt(vMmHr, 1)} mm/hr`],
      ]);
    }

    const timer = setInterval(() => {
      phase += 0.35;
      render();
    }, 100);
    ctx.onCleanup(() => clearInterval(timer));

    ctrlRow(ctx, [
      ctx.btn("⚗️ Toggle pH Buffer", () => { phBuffer = !phBuffer; ctx.sfx.pop(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 7.8: Planetary-Habitat Closed Biosphere (Biosphere-2 O2/CO2 Concrete Sink) (PhD)
  function mountBiosphereSink(ctx) {
    let sealedConcrete = true;
    const wb = GW.create(ctx, {
      ariaLabel: "Biosphere 2 closed habitat O2 percent over 500 days",
      domain: [0, 500],
      range: [12, 22],
      axesOpts: { xLabel: "Days Sealed", yLabel: "Dome O₂ (%)" },
      handles: [{ id: "day", x: 320, y: 15.5, color: "#0d7a5f", label: "🌐", pulse: true }],
      fns: [
        {
          color: "var(--surv-svg-green)",
          fn: (d) => {
            // Raw concrete absorbs CO2 via carbonation Ca(OH)2 + CO2 -> CaCO3, permanently trapping respired O2!
            const rate = sealedConcrete ? 0.00025 : 0.0032;
            return clamp(20.9 - 7.8 * (1 - Math.exp(-rate * d)), 12, 21.5);
          },
        },
      ],
      onEval: (s) => {
        const d = s.handles.day.x;
        const rate = sealedConcrete ? 0.00025 : 0.0032;
        const o2Pct = clamp(20.9 - 7.8 * (1 - Math.exp(-rate * d)), 12, 21.5);
        return {
          status: o2Pct < 15.5 ? `Day ${Math.round(d)}: Unsealed concrete carbonation dropped O₂ to ${fmt(o2Pct, 1)}% (Hypoxia!)` : `Day ${Math.round(d)}: Sealed concrete preserves breathable O₂ = ${fmt(o2Pct, 1)}% ✅`,
          tone: o2Pct < 15.5 ? "danger" : "good",
          readout: [
            ["Concrete Walls", sealedConcrete ? "Epoxy Sealed ✅" : "Raw Unsealed ⚠️"],
            ["Elapsed Day", `${Math.round(d)} / 500 d`],
            ["Habitat O₂", `${fmt(o2Pct, 2)} %`],
          ],
        };
      },
    });
    ctrlRow(ctx, [
      ctx.chipGroup([["raw", "🧱 Raw Concrete (Sink)"], ["sealed", "🛡️ Sealed Walls"]], sealedConcrete ? "sealed" : "raw", (v) => {
        sealedConcrete = v === "sealed";
        wb.render();
      }),
    ]);
    wb.render();
  }

  const chapters = [
    {
      id: "bayesian-sar",
      tier: "phd",
      icon: "🗺️",
      title: "Bayesian Search Theory",
      prompt: "Select a terrain sector and allocate ground or thermal drone hours to update POA.",
      speech: {
        en: "Search high-probability sectors with ground teams or thermal drones and watch Bayes update the map!",
        fr: "Explore les zones probables à pied ou par drone thermique et observe la mise à jour bayésienne !",
        zh: "派遣地面或热成像无人机搜救，观察贝叶斯定理如何实时更新概率地图！",
        yue: "派地面隊或者熱成像無人機搜尋，觀察貝葉斯定理點樣更新概率地圖！",
      },
      biggerIdea: {
        summary: "Koopman search theory models POD = 1 − exp(−k·E). A negative sweep lowers that sector's posterior POA and shifts belief toward unsearched sectors.",
        formula: "P(S_i | ¬D_j) = P(S_i)(1 − δ_ij·POD_j) / (1 − P(S_j)·POD_j)",
        note: "Thermal IR drones raise visibility k in open ridges yet still struggle beneath dense conifer canopy.",
      },
      mount: (ctx) => mountBayesianSAR(wrapCtxLight(ctx)),
    },
    {
      id: "heatwave-stochastic-pde",
      tier: "phd",
      icon: "🔥",
      title: "Heat-Wave Survivability PDE",
      prompt: "Drag the heatwave hotspot on the 2D PDE canvas and compare concrete vs canopy oasis!",
      speech: {
        en: "Watch heat diffuse across asphalt blocks while shaded tree canopies cool a life-saving oasis!",
        fr: "Observe la chaleur diffuser sur l'asphalte tandis que les arbres créent une oasis fraîche !",
        zh: "观察热浪在二维网格扩散，绿荫树冠能形成低于致命湿球温度的避难绿洲！",
        yue: "睇下熱浪點樣喺二維網格擴散，而大樹綠蔭可以降溫成為救命綠洲！",
      },
      biggerIdea: {
        summary: "Coupled 2D parabolic heat diffusion with stochastic microclimate fluctuations shows how urban canopy cooling drops local wet-bulb temperature below 35°C.",
        formula: "∂T/∂t = D∇²T + S_solar − S_transpiration + σ dW_t",
        note: "Evapotranspirative cooling from mature shade trees drops radiant load dramatically.",
      },
      mount: (ctx) => mountHeatwavePDE(wrapCtx(ctx)),
    },
    {
      id: "ir-stealth-emissivity",
      tier: "phd",
      icon: "📡",
      title: "IR Emissivity & Stealth",
      prompt: "Slide shelter surface emissivity ε to suppress 9.5 µm Planck thermal infrared radiation!",
      speech: {
        en: "Shiny low-emissivity mylar reflects body heat inward and hides your thermal glow in infrared!",
        fr: "Le mylar à faible émissivité retient la chaleur interne et réduit la signature infrarouge !",
        zh: "低发射率铝箔毯能把体温反射回体内，同时大幅压低红外热成像辐射！",
        yue: "低發射率鋁箔毯將體溫反射返體內，同時大幅壓低紅外熱像輻射！",
      },
      biggerIdea: {
        summary: "By Stefan-Boltzmann (M = εσT⁴) and Kirchhoff's law (ε = α = 1 − ρ), reflective metalized Mylar (ε ≈ 0.05) cuts thermal radiation by ~95%.",
        formula: "M_bb = ε σ T⁴   |   λ_peak ≈ 2898 µm·K / T",
        note: "Keep an insulating air gap inside Mylar so body conduction doesn't warm its outer surface.",
      },
      mount: (ctx) => mountIRStealth(wrapCtx(ctx)),
    },
    {
      id: "lotka-volterra-foraging",
      tier: "phd",
      icon: "🦌",
      title: "Foraging Lotka-Volterra",
      prompt: "Drag initial wildlife-forager state x₀ and test rotational vs over-harvest regimes!",
      speech: {
        en: "Taking more wildlife than ecosystem carrying capacity lets recover pushes the phase spiral to zero!",
        fr: "Prélever plus que la capacité de charge entraîne l'effondrement de la spirale proie-chasseur !",
        zh: "过度索取会打破逻辑斯蒂承载力平衡，让相轨线盘旋崩塌归零！",
        yue: "過度索取會打破生態承載力平衡，令相軌線一路螺旋跌到零！",
      },
      biggerIdea: {
        summary: "Adding logistic carrying capacity K stabilizes predator-prey oscillations into a damped focus—until excessive harvest rate pushes equilibrium below collapse.",
        formula: "ẋ = r x (1 − x/K) − (α + h) x y,   ẏ = β x y − δ y",
        note: "Maximum Sustainable Yield occurs near x = K / 2.",
      },
      mount: (ctx) => mountLotkaForaging(wrapCtx(ctx)),
    },
    {
      id: "commons-watershed-game",
      tier: "phd",
      icon: "💧",
      title: "Watershed Commons Game",
      prompt: "Drag Camp A's aquifer pumping rate and compare selfish Nash vs cooperative Pareto!",
      speech: {
        en: "When each camp optimizes alone, both over-pump the aquifer—cooperation raises total welfare!",
        fr: "Si chaque camp pompe seul au mieux, la nappe s'épuise : coopérer augmente le bien commun !",
        zh: "各营地自私追求最优会陷入公地悲剧抽干水源，合作配额才能帕累托最优！",
        yue: "各營地自私抽水會陷入公地悲劇抽乾水源，合作限額先至雙贏！",
      },
      biggerIdea: {
        summary: "In a shared aquifer game U_i = 24q_i − (q₁+q₂)², Nash best-response ignores the negative externality imposed on neighbors, wasting welfare vs Pareto.",
        formula: "q_Nash = 4 + 4 = 8 (Welfare 64) vs q_Pareto = 3 + 3 = 6 (Welfare 72)",
        note: "Binding watershed treaties align individual incentives with shared resource survival.",
      },
      mount: (ctx) => mountCommonsGame(wrapCtx(ctx)),
    },
    {
      id: "extreme-value-flood-drought",
      tier: "phd",
      icon: "⛈️",
      title: "Non-Stationary GEV Floods",
      prompt: "Drag return period T and shift climate trend μ(t) to see 100-year flood design grow!",
      speech: {
        en: "Under a shifting climate trend, yesterday's rare hundred-year flood strikes far more often!",
        fr: "Avec une tendance climatique non stationnaire, la crue centennale devient bien plus fréquente !",
        zh: "在非平稳气候趋势下，过去百年一遇的特大洪水如今会频繁出现！",
        yue: "喺非平穩氣候趨勢下，以前百年一遇嘅大洪水而家會密好多出現！",
      },
      biggerIdea: {
        summary: "Extreme Value Theory fits block maxima via the Generalized Extreme Value (GEV) family. Non-stationary location μ(t) and scale σ(t) lift return levels exponentially in heavy-tail ξ > 0 rivers.",
        formula: "Q_T(t) = μ(t) − (σ/ξ) [1 − (−ln(1 − 1/T))^{−ξ}]",
        note: "Designing culverts and camp elevations on stationary 1970 records under-sizes modern flash floods.",
      },
      mount: (ctx) => mountExtremeValueGEV(wrapCtx(ctx)),
    },
    {
      id: "electro-osmotic-remediation",
      tier: "phd",
      icon: "⚡",
      title: "Electro-Osmotic Soil Clean",
      prompt: "Drag DC electric field E across tight clay soil to flush toxins via zeta potential!",
      speech: {
        en: "Even when clay blocks water pressure, a steady DC field drags charged pore fluid out cleanly!",
        fr: "Même dans l'argile imperméable, un champ électrique continu entraîne l'eau polluée par électro-osmose !",
        zh: "高压水泵冲不动的致密黏土，可以用直流电场靠电动渗流把毒素排出来！",
        yue: "水泵壓唔通嘅密實黏土，可以用直流電場靠電滲流將毒素推走！",
      },
      biggerIdea: {
        summary: "Negatively charged clay surfaces form an electric double layer (zeta potential ζ). An applied DC gradient E drags mobile counter-ions and bulk pore water uniformly regardless of tiny pore size.",
        formula: "v_eo = −(ε ζ / η) E",
        note: "Buffering cathode OH⁻ / anode H⁺ prevents acid fronts from collapsing ζ.",
      },
      mount: (ctx) => mountElectroOsmotic(wrapCtx(ctx)),
    },
    {
      id: "biosphere-o2-co2-sink",
      tier: "phd",
      icon: "🌐",
      title: "Biosphere-2 O₂/CO₂ Sink",
      prompt: "Scrub through 500 sealed days to solve the mystery of Biosphere-2's vanishing oxygen!",
      speech: {
        en: "Unsealed concrete absorbed carbon dioxide and locked away oxygen inside limestone walls!",
        fr: "Le béton brut a piégé le CO2 en calcaire, faisant lentement chuter l'oxygène du dôme !",
        zh: "生物圈二号未密封的混凝土墙把二氧化碳变成碳酸钙，悄悄锁死了呼吸氧气！",
        yue: "生物圈二號未封好嘅水泥牆將二氧化碳變成石塊，偷偷鎖死咗氧氣！",
      },
      biggerIdea: {
        summary: "In Biosphere 2 (1991), soil microbes respired O₂ into CO₂, which reacted with bare concrete Ca(OH)₂ + CO₂ → CaCO₃ + H₂O—sequestering oxygen in stone.",
        formula: "Ca(OH)₂ + CO₂ → CaCO₃ + H₂O   (O₂ Sink via Carbonation)",
        note: "Sealing structural concrete with epoxy prevents chemical sinks from starving closed habitats.",
      },
      mount: (ctx) => mountBiosphereSink(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("survival", "u7-phd-frontiers", chapters);
})();
