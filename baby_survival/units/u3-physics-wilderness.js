/* Unit 3 (High School): Wilderness Physics & Orienteering (7 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabySurvKit;
  const { clamp, lerp, safeDiv, fmt, dist, playWin, wrapCtx, wrapCtxLight, moveHandle, addReadout, ctrlRow, callout, makeStageBtn } = K;

  // 3.1 (Preserved): Compass, Triangulation & Polaris Navigation + Declination
  function mountCompassNav(ctx) {
    const svg = ctx.svg("Compass triangulation and Polaris star navigation", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "compass";
    let bezelDeg = 0;
    let declDeg = 12; // Magnetic declination East (+12 deg)
    let bearing1 = null;
    let bearing2 = null;
    let polarisFound = false;
    let skyCursor = { x: 255, y: 180 };

    const camp = { x: 250, y: 290 };
    const peak1 = { x: 380, y: 95, name: "⛰️ Pine Peak", trueDeg: 35 };
    const peak2 = { x: 122, y: 135, name: "⛰️ Eagle Crag", trueDeg: 315 };

    const sceneLayer = ctx.shape(svg, "g", {});
    const dialCenter = { x: 525, y: 205 };

    const bezelHandle = ctx.handle(svg, dialCenter.x, dialCenter.y - 66, {
      color: "#b91c1c",
      r: 13,
      hitR: 26,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Rotate compass bezel or drag night-sky ray to Polaris" },
      onDrag: (x, y) => {
        if (mode === "compass") {
          const ang = (Math.atan2(x - dialCenter.x, dialCenter.y - y) * 180) / Math.PI;
          bezelDeg = (Math.round(ang) + 360) % 360;
        } else {
          skyCursor = { x: clamp(x, 40, 600), y: clamp(y, 35, 365) };
          if (dist(skyCursor.x, skyCursor.y, 455, 75) < 34) {
            if (!polarisFound) {
              polarisFound = true;
              playWin(ctx);
              ctx.status("Polaris North Star locked! 5× pointer distance from Merak→Dubhe.", "good");
            }
          }
        }
        render();
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      if (mode === "compass") {
        const hRad = (bezelDeg * Math.PI) / 180;
        const hx = dialCenter.x + Math.sin(hRad) * 62;
        const hy = dialCenter.y - Math.cos(hRad) * 62;
        moveHandle(bezelHandle, hx, hy);

        ctx.shape(sceneLayer, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#ecfdf5", stroke: "#059669", "stroke-width": 2 });
        [75, 115, 155].forEach((r) => {
          ctx.shape(sceneLayer, "ellipse", { cx: peak1.x, cy: peak1.y + 10, rx: r * 0.65, ry: r * 0.42, fill: "none", stroke: "#6ee7b7", "stroke-width": 1.6 });
          ctx.shape(sceneLayer, "ellipse", { cx: peak2.x, cy: peak2.y + 10, rx: r * 0.56, ry: r * 0.38, fill: "none", stroke: "#6ee7b7", "stroke-width": 1.6 });
        });
        ctx.shape(sceneLayer, "text", { x: peak1.x, y: peak1.y, "text-anchor": "middle", "font-size": 24, text: "⛰️" });
        ctx.shape(sceneLayer, "text", { x: peak1.x, y: peak1.y + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Pine Peak (${peak1.trueDeg}°)` });
        ctx.shape(sceneLayer, "text", { x: peak2.x, y: peak2.y, "text-anchor": "middle", "font-size": 24, text: "⛰️" });
        ctx.shape(sceneLayer, "text", { x: peak2.x, y: peak2.y + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Eagle Crag (${peak2.trueDeg}°)` });

        if (bearing1 !== null) {
          const r1 = (bearing1 * Math.PI) / 180;
          ctx.shape(sceneLayer, "line", {
            x1: peak1.x,
            y1: peak1.y,
            x2: peak1.x - Math.sin(r1) * 320,
            y2: peak1.y + Math.cos(r1) * 320,
            stroke: "#0284c7",
            "stroke-width": 2.5,
            "stroke-dasharray": "6 4",
          });
        }
        if (bearing2 !== null) {
          const r2 = (bearing2 * Math.PI) / 180;
          ctx.shape(sceneLayer, "line", {
            x1: peak2.x,
            y1: peak2.y,
            x2: peak2.x - Math.sin(r2) * 320,
            y2: peak2.y + Math.cos(r2) * 320,
            stroke: "#7c3aed",
            "stroke-width": 2.5,
            "stroke-dasharray": "6 4",
          });
        }
        if (bearing1 !== null && bearing2 !== null) {
          ctx.shape(sceneLayer, "circle", { cx: camp.x, cy: camp.y, r: 10, fill: "#ef4444", stroke: "#ffffff", "stroke-width": 2.5 });
          ctx.shape(sceneLayer, "text", { x: camp.x, y: camp.y + 26, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#b91c1c", text: "📍 Triangulated Camp!" });
        }

        ctx.shape(sceneLayer, "circle", { cx: dialCenter.x, cy: dialCenter.y, r: 78, fill: "#ffffff", stroke: "#334155", "stroke-width": 4 });
        const redInShed = bezelDeg <= 12 || bezelDeg >= 348;
        ctx.shape(sceneLayer, "path", {
          d: `M ${dialCenter.x} ${dialCenter.y - 44} L ${dialCenter.x - 10} ${dialCenter.y - 18} L ${dialCenter.x + 10} ${dialCenter.y - 18} Z`,
          fill: "none",
          stroke: redInShed ? "#16a34a" : "#dc2626",
          "stroke-width": 3,
          transform: `rotate(${bezelDeg} ${dialCenter.x} ${dialCenter.y})`,
        });
        ctx.shape(sceneLayer, "polygon", {
          points: `${dialCenter.x},${dialCenter.y - 40} ${dialCenter.x - 6},${dialCenter.y} ${dialCenter.x + 6},${dialCenter.y}`,
          fill: "#dc2626",
          transform: `rotate(${declDeg} ${dialCenter.x} ${dialCenter.y})`,
        });
        ctx.shape(sceneLayer, "polygon", {
          points: `${dialCenter.x},${dialCenter.y + 40} ${dialCenter.x - 6},${dialCenter.y} ${dialCenter.x + 6},${dialCenter.y}`,
          fill: "#94a3b8",
          transform: `rotate(${declDeg} ${dialCenter.x} ${dialCenter.y})`,
        });
        ctx.shape(sceneLayer, "text", {
          x: dialCenter.x,
          y: dialCenter.y + 102,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: redInShed ? "#15803d" : "#0f172a",
          text: redInShed ? "Red in the Shed! (0°)" : `Bezel: ${bezelDeg}° (Decl ${declDeg > 0 ? "+" : ""}${declDeg}°)`,
        });

        const magBezel = (bezelDeg - declDeg + 360) % 360;
        addReadout(ctx, [
          ["True Bezel", `${bezelDeg}°`],
          ["Mag Bearing", `${magBezel}° (Decl ${declDeg}°E)`],
          ["Pine / Eagle", `${bearing1 ?? "—"}° / ${bearing2 ?? "—"}°`],
          ["Position Fix", bearing1 !== null && bearing2 !== null ? "Triangulated ✅" : "Sight 2 peaks"],
        ]);
      } else {
        moveHandle(bezelHandle, skyCursor.x, skyCursor.y);
        ctx.shape(sceneLayer, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#0f172a", stroke: "#38bdf8", "stroke-width": 2 });
        const dipper = [
          [75, 255], [115, 245], [155, 255], [190, 272], [178, 312], [215, 315], [255, 275],
        ];
        for (let i = 0; i < dipper.length - 1; i++) {
          ctx.shape(sceneLayer, "line", { x1: dipper[i][0], y1: dipper[i][1], x2: dipper[i + 1][0], y2: dipper[i + 1][1], stroke: "#38bdf8", "stroke-width": 2, opacity: 0.7 });
        }
        ctx.shape(sceneLayer, "line", { x1: dipper[3][0], y1: dipper[3][1], x2: dipper[6][0], y2: dipper[6][1], stroke: "#38bdf8", "stroke-width": 2, opacity: 0.7 });
        dipper.forEach(([sx, sy]) => ctx.shape(sceneLayer, "circle", { cx: sx, cy: sy, r: 4.5, fill: "#fef08a" }));
        ctx.shape(sceneLayer, "text", { x: 175, y: 356, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "#93c5fd", text: "Big Dipper · Merak → Dubhe" });

        ctx.shape(sceneLayer, "circle", { cx: 455, cy: 75, r: polarisFound ? 14 : 9, fill: polarisFound ? "#fbbf24" : "#e2e8f0" });
        ctx.shape(sceneLayer, "text", { x: 455, y: 50, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "#fde047", text: polarisFound ? "⭐ Polaris · True North (000°)" : "⭐ Find North Star" });

        ctx.shape(sceneLayer, "line", { x1: 215, y1: 315, x2: 255, y2: 275, stroke: "#38bdf8", "stroke-width": 2.5, opacity: 0.9 });
        ctx.shape(sceneLayer, "line", { x1: 255, y1: 275, x2: skyCursor.x, y2: skyCursor.y, stroke: "#facc15", "stroke-width": 2.5, "stroke-dasharray": "7 5" });
        addReadout(ctx, [
          ["Mode", "Night Sky · Polaris"],
          ["Pointer Rule", "5× bowl edge distance"],
          ["True North", polarisFound ? "000° Locked ✅" : "Drag ray to Polaris"],
        ]);
      }
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["compass", "🧭 Contours"],
          ["polaris", "⭐ Polaris Sky"],
        ],
        mode,
        (val) => { mode = val; render(); },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⛰️ Sight Pine", () => {
        mode = "compass";
        bearing1 = peak1.trueDeg;
        bezelDeg = peak1.trueDeg;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("⛰️ Sight Eagle", () => {
        mode = "compass";
        bearing2 = peak2.trueDeg;
        bezelDeg = peak2.trueDeg;
        playWin(ctx);
        render();
      }),
      ctx.btn("🧭 Decl: 0° / 12°E", () => {
        declDeg = declDeg === 12 ? 0 : 12;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 3.2 (Preserved): Thermoregulation & Exposure Modeling (Fourier R-value + Core Temp ODE)
  function mountThermoregulation(ctx) {
    const svg = ctx.svg("Thermoregulation ODE and wind chill curve", "0 0 640 400");
    ctx.stage.append(svg);

    let fabric = "wool";
    let windKmh = 25;
    let ambC = -5;
    let activity = "rest";

    ctx.shape(svg, "rect", { x: 10, y: 10, width: 620, height: 380, rx: 22, fill: "#f8fafc", stroke: "#0369a1", "stroke-width": 2 });
    const plotLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 75, y0 = 64, w = 520, h = 256;
    const envHandle = ctx.handle(handleLayer, x0 + ((windKmh - 5) / 40) * w, y0 + ((5 - ambC) / 20) * h, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "🌡️",
      pulse: true,
      attrs: { "aria-label": "Drag to adjust wind speed (horizontal) and ambient temperature (vertical)" },
      onDrag: (px, py) => {
        windKmh = clamp(Math.round(((px - x0) / w) * 40 + 5), 5, 45);
        ambC = clamp(Math.round(5 - ((py - y0) / h) * 20), -15, 5);
        render();
      },
    });

    function simulateODE() {
      const cloBase = fabric === "wool" ? 2.1 : 0.25;
      const cloEff = cloBase / (1 + windKmh * 0.012);
      const R_total = cloEff * 0.155 + 0.08 / (1 + Math.sqrt(windKmh) * 0.18);
      const area = 1.85;
      const C_body = 240000;
      const M_base = activity === "walk" ? 240 : 90;

      const pts = [];
      let T = 37.0;
      const dt = 60;
      let hypoMin = null;
      let criticalMin = null;

      for (let m = 0; m <= 360; m += 1) {
        if (m % 5 === 0) pts.push({ tMin: m, T });
        if (hypoMin === null && T < 35.0) hypoMin = m;
        if (criticalMin === null && T < 30.0) criticalMin = m;

        let M_shiv = 0;
        if (T < 36.6 && T > 30.5) {
          M_shiv = 220 * Math.exp(-Math.pow((T - 34.5) / 1.8, 2));
        }
        const Q_loss = (area * (T - ambC)) / R_total;
        const dT = ((M_base + M_shiv - Q_loss) / C_body) * dt;
        T = clamp(T + dT, 24.0, 38.2);
      }
      const wc =
        windKmh >= 5 && ambC <= 10
          ? 13.12 + 0.6215 * ambC - 11.37 * Math.pow(windKmh, 0.16) + 0.3965 * ambC * Math.pow(windKmh, 0.16)
          : ambC;
      return { pts, finalT: T, hypoMin, criticalMin, wc, cloEff, R_total };
    }

    function render() {
      const sim = simulateODE();
      plotLayer.replaceChildren();
      moveHandle(envHandle, x0 + ((windKmh - 5) / 40) * w, y0 + ((5 - ambC) / 20) * h);

      ctx.shape(plotLayer, "text", {
        x: 320,
        y: 38,
        "text-anchor": "middle",
        "font-size": 14,
        "font-weight": 800,
        text: `Core Temperature ODE (6h · T_amb ${ambC}°C · Wind ${windKmh} km/h)`,
      });

      ctx.shape(plotLayer, "rect", { x: x0, y: y0, width: w, height: h, fill: "#ffffff", stroke: "#cbd5e1", "stroke-width": 2 });

      const y35 = y0 + ((38 - 35) / 12) * h;
      const y30 = y0 + ((38 - 30) / 12) * h;
      ctx.shape(plotLayer, "rect", { x: x0, y: y35, width: w, height: y30 - y35, fill: "rgba(245, 158, 11, 0.14)" });
      ctx.shape(plotLayer, "rect", { x: x0, y: y30, width: w, height: y0 + h - y30, fill: "rgba(220, 38, 38, 0.14)" });

      [38, 35, 32, 30, 26].forEach((temp) => {
        const yy = y0 + ((38 - temp) / 12) * h;
        ctx.shape(plotLayer, "line", { x1: x0, y1: yy, x2: x0 + w, y2: yy, stroke: "#e2e8f0", "stroke-width": 1 });
        ctx.shape(plotLayer, "text", { x: x0 - 8, y: yy + 4, "text-anchor": "end", "font-size": 12, "font-weight": 700, text: `${temp}°C` });
      });
      [0, 1, 2, 3, 4, 5, 6].forEach((hr) => {
        const xx = x0 + (hr / 6) * w;
        ctx.shape(plotLayer, "text", { x: xx, y: y0 + h + 20, "text-anchor": "middle", "font-size": 12, "font-weight": 700, text: `${hr}h` });
      });

      const d = sim.pts
        .map((pt, i) => {
          const px = x0 + (pt.tMin / 360) * w;
          const py = y0 + ((38 - pt.T) / 12) * h;
          return `${i === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`;
        })
        .join(" ");
      ctx.shape(plotLayer, "path", {
        d,
        fill: "none",
        stroke: sim.finalT >= 35 ? "#16a34a" : sim.finalT >= 30 ? "#d97706" : "#dc2626",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });
      ctx.shape(plotLayer, "text", { x: x0 + 12, y: y35 - 6, "font-size": 11.5, "font-weight": 800, fill: "#b45309", text: "35°C Mild Hypothermia" });
      ctx.shape(plotLayer, "text", { x: x0 + 12, y: y30 - 6, "font-size": 11.5, "font-weight": 800, fill: "#b91c1c", text: "30°C Critical (Shivering Fails)" });

      // Clickable stage toggles for fabric & activity
      const fabBtn = makeStageBtn(ctx, plotLayer, "Toggle Dry Wool vs Wet Cotton", () => {
        fabric = fabric === "wool" ? "cotton" : "wool";
        ctx.sfx.pop();
        render();
      });
      ctx.shape(fabBtn, "rect", { x: 430, y: 74, width: 152, height: 32, rx: 10, fill: fabric === "wool" ? "#dcfce7" : "#fee2e2", stroke: fabric === "wool" ? "#15803d" : "#b91c1c", "stroke-width": 2 });
      ctx.shape(fabBtn, "text", { x: 506, y: 95, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a", text: fabric === "wool" ? "🧣 Dry Wool" : "💧 Wet Cotton" });

      const actBtn = makeStageBtn(ctx, plotLayer, "Toggle Rest vs Brisk Walk", () => {
        activity = activity === "rest" ? "walk" : "rest";
        ctx.sfx.pop();
        render();
      });
      ctx.shape(actBtn, "rect", { x: 430, y: 112, width: 152, height: 32, rx: 10, fill: "#e0f2fe", stroke: "#0369a1", "stroke-width": 2 });
      ctx.shape(actBtn, "text", { x: 506, y: 133, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a", text: activity === "walk" ? "🥾 Brisk (240W)" : "🪑 Rest (90W)" });

      ctx.status(
        sim.hypoMin !== null
          ? `Hypothermia (<35°C) at ${sim.hypoMin} min! Upgrade to Dry Wool.`
          : sim.finalT < 35.5
            ? `Core temp cooled to ${sim.finalT.toFixed(1)}°C at 6h — stay active.`
            : `Dry insulation preserves core temp (${sim.finalT.toFixed(1)}°C at 6h).`,
        sim.finalT >= 35.5 ? "good" : sim.finalT >= 30 ? "warn" : "danger",
      );

      addReadout(ctx, [
        ["Insulation", `${fabric === "wool" ? "Dry Wool" : "Wet Cotton"} (R=${sim.R_total.toFixed(2)})`],
        ["Wind Chill", `${sim.wc.toFixed(1)} °C`],
        ["6-Hr Core T", `${sim.finalT.toFixed(1)} °C`],
        ["<35°C Time", sim.hypoMin !== null ? `${sim.hypoMin} min` : "Safe (>6 hr)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["wool", "🧣 Dry Wool"],
          ["cotton", "💧 Wet Cotton"],
        ],
        fabric,
        (v) => { fabric = v; render(); },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["rest", "Rest (90W)"],
          ["walk", "Brisk (240W)"],
        ],
        activity,
        (v) => { activity = v; render(); },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("💨 Wind: 5/25/45", () => {
        windKmh = windKmh === 5 ? 25 : windKmh === 25 ? 45 : 5;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("🌡️ Air: +5/-5/-15°C", () => {
        ambC = ambC === 5 ? -5 : ambC === -5 ? -15 : 5;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 3.3: Bow-Drill Ember Friction Heat (HS)
  function mountEmberFriction(ctx) {
    const svg = ctx.svg("Bow drill friction heating and ember ignition curve", "0 0 640 400");
    ctx.stage.append(svg);

    let forceN = 45; // 10..90 N
    let spinHz = 4; // 1..8 rev/s
    let wood = "cedar"; // "cedar" | "damp-oak"

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pHandle = ctx.handle(handleLayer, 320, 200, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "🔥",
      pulse: true,
      attrs: { "aria-label": "Drag force (x) and bow stroke speed (y)" },
      onDrag: (px, py) => {
        forceN = clamp(Math.round(((px - 80) / 480) * 80 + 10), 10, 90);
        spinHz = clamp(Number((8 - ((py - 60) / 260) * 7).toFixed(1)), 1, 8);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      const hx = 80 + ((forceN - 10) / 80) * 480;
      const hy = 60 + ((8 - spinHz) / 7) * 260;
      moveHandle(pHandle, hx, hy);

      const mu = wood === "cedar" ? 0.52 : 0.32;
      const rSpindle = 0.011; // 11 mm radius
      const powerW = mu * forceN * (2 * Math.PI * rSpindle * spinHz);
      const lossFactor = wood === "cedar" ? 0.036 : 0.068;
      const eqTempC = 20 + powerW / lossFactor;
      const ignited = eqTempC >= 380;

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      const map = window.StemEngines.common.axes(
        ctx,
        layer,
        { x: 66, y: 44, w: 510, h: 290 },
        { x: [10, 90], y: [1, 8] },
        { xLabel: "Down Force F (N)", yLabel: "Bow Speed (rev/s)" },
      );

      // 380°C ignition curve: F * spinHz = const
      const thresholdProd = (360 * lossFactor) / (mu * 2 * Math.PI * rSpindle);
      const pts = [];
      for (let f = 12; f <= 90; f += 2) {
        const s = clamp(thresholdProd / f, 1, 8.2);
        pts.push(`${f === 12 ? "M" : "L"}${fmt(map.toSvgX(f), 1)},${fmt(map.toSvgY(s), 1)}`);
      }
      ctx.shape(layer, "path", { d: pts.join(" "), fill: "none", stroke: "var(--surv-svg-coral)", "stroke-width": 3, "stroke-dasharray": "6 4" });
      callout(ctx, layer, 455, 72, `Ember T = ${Math.round(eqTempC)}°C (Need ≥ 380°C)`, {
        color: ignited ? "var(--surv-svg-green)" : "var(--surv-svg-coral)",
        fontSize: 12.5,
      });

      ctx.status(
        ignited ? "Glowing 380°C ember dust ignited! Transfer gently to tinder!" : "Drag handle up/right to boost friction power past the dashed 380°C curve!",
        ignited ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Wood Hearth", wood === "cedar" ? "Dry Red Cedar" : "Damp Oak"],
        ["Friction Power", `${fmt(powerW, 1)} W`],
        ["Peak Notch T", `${Math.round(eqTempC)} °C`],
        ["Char Threshold", ignited ? "Ember Lit 🔥" : "Need ≥ 380°C"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["cedar", "🌲 Dry Cedar"],
          ["damp-oak", "💧 Damp Oak"],
        ],
        wood,
        (v) => { wood = v; render(); },
      ),
    ]);
    render();
  }

  // 3.4: Rainwater Catchment & Pathogen Pore Filtration Physics (HS)
  function mountPoreFiltration(ctx) {
    const svg = ctx.svg("Microscopic filter pore diameter vs pathogen trapping", "0 0 640 400");
    ctx.stage.append(svg);

    const presets = [
      { id: "cloth", label: "Cloth", poreUm: 50 },
      { id: "sand", label: "Biosand", poreUm: 1.5 },
      { id: "hollow", label: "Hollow", poreUm: 0.1 },
      { id: "ro", label: "Ultrafilter", poreUm: 0.02 },
    ];
    // Continuous logarithmic pore diameter from 50 µm (t=0) down to 0.02 µm (t=1)
    let poreUm = 1.5;
    let roofAreaM2 = 18;
    let rainMm = 12;

    const umToT = (u) => clamp(Math.log(50 / clamp(u, 0.02, 50)) / Math.log(50 / 0.02), 0, 1);
    const tToUm = (t) => Number((50 * Math.pow(0.02 / 50, clamp(t, 0, 1))).toFixed(2));

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const stageHandle = ctx.handle(handleLayer, 90 + umToT(poreUm) * 460, 326, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "🔬",
      pulse: true,
      attrs: { "aria-label": "Drag filter pore size between 50 µm and 0.02 µm" },
      onDrag: (px) => {
        const t = clamp((px - 90) / 460, 0, 1);
        poreUm = tToUm(t);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      moveHandle(stageHandle, 90 + umToT(poreUm) * 460, 326);

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      callout(ctx, layer, 320, 40, `Filter Pore Size: ${poreUm} µm · Catchment: ${Math.round(roofAreaM2 * rainMm * 0.85)} L`, { fontSize: 13 });

      const pathogens = [
        { name: "Silt", um: 25, r: 22, x: 110, col: "#b45309" },
        { name: "Giardia", um: 10, r: 17, x: 245, col: "#15803d" },
        { name: "E. coli", um: 1.0, r: 12, x: 380, col: "#0369a1" },
        { name: "Norovirus", um: 0.03, r: 7, x: 515, col: "#b91c1c" },
      ];

      ctx.shape(layer, "line", { x1: 42, y1: 175, x2: 598, y2: 175, stroke: "var(--surv-svg-ink)", "stroke-width": 5, "stroke-dasharray": poreUm >= 10 ? "18 18" : poreUm >= 1 ? "10 8" : "4 2" });

      let trapped = 0;
      pathogens.forEach((p) => {
        const blocked = poreUm < p.um;
        if (blocked) trapped++;
        const cy = blocked ? 142 : 245;
        ctx.shape(layer, "circle", { cx: p.x, cy, r: p.r, fill: p.col, opacity: 0.85 });
        ctx.shape(layer, "text", { x: p.x, y: 100, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `${p.name} (${p.um}µm)` });
        ctx.shape(layer, "text", {
          x: p.x,
          y: 282,
          "text-anchor": "middle",
          "font-size": 12,
          "font-weight": 800,
          fill: blocked ? "var(--surv-svg-green)" : "var(--surv-svg-coral)",
          text: blocked ? "Trapped ✅" : "Slips Through!",
        });
      });

      ctx.shape(layer, "line", { x1: 90, y1: 326, x2: 550, y2: 326, stroke: "var(--surv-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 365, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: `Drag 🔬 Pore Rating: ${poreUm} µm` });

      ctx.status(
        trapped === 4 ? "0.02 µm ultrafiltration blocks protozoa, bacteria, AND tiny viruses!" : `${trapped}/4 blocked — tighten pore size or boil/UV to stop smaller viruses!`,
        trapped === 4 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Pore Rating", `${poreUm} µm`],
        ["Pathogens Stopped", `${trapped} / 4`],
        ["Rain Harvest", `${Math.round(roofAreaM2 * rainMm * 0.85)} L`],
      ]);
    }

    const activePreset = () => {
      let best = 0;
      let bestD = Infinity;
      presets.forEach((p, i) => {
        const d = Math.abs(Math.log(p.poreUm) - Math.log(poreUm));
        if (d < bestD) { bestD = d; best = i; }
      });
      return String(best);
    };

    ctrlRow(ctx, [
      ctx.chipGroup(
        presets.map((s, i) => ({ value: String(i), label: s.label })),
        activePreset(),
        (v) => { poreUm = presets[Number(v)].poreUm; render(); },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🌧️ Storm: Light / Heavy", () => {
        rainMm = rainMm === 12 ? 32 : 12;
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 3.5: Electrolyte Osmosis Balance (HS)
  function mountElectrolyteOsmosis(ctx) {
    const svg = ctx.svg("Cell membrane osmosis across hypotonic isotonic and hypertonic fluids", "0 0 640 400");
    ctx.stage.append(svg);

    let extOsm = 290; // mOsm/L (30..950)
    const intOsm = 290;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const osmHandle = ctx.handle(handleLayer, 90 + (extOsm / 1000) * 460, 326, {
      color: "#0d7a5f",
      r: 13,
      hitR: 26,
      label: "🧂",
      pulse: true,
      attrs: { "aria-label": "Drag external fluid osmolarity from pure water to seawater" },
      onDrag: (px) => {
        extOsm = clamp(Math.round(((px - 90) / 460) * 1000), 20, 1000);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      moveHandle(osmHandle, 90 + (extOsm / 1000) * 460, 326);

      const tonicity = extOsm < 240 ? "Hypotonic (Swells!)" : extOsm > 350 ? "Hypertonic (Shrinks!)" : "Isotonic ORS ✅";
      const cellR = clamp(76 * Math.pow(intOsm / Math.max(80, extOsm), 0.35), 44, 108);
      const col = extOsm < 240 ? "var(--surv-svg-blue)" : extOsm > 350 ? "var(--surv-svg-coral)" : "var(--surv-svg-green)";

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      callout(ctx, layer, 320, 42, `Fluid Osmolarity: ${extOsm} mOsm/L (${tonicity})`, { color: col, fontSize: 13.5 });

      // Red blood cell / body cell
      ctx.shape(layer, "circle", { cx: 320, cy: 172, r: cellR, fill: "var(--surv-coral)", stroke: col, "stroke-width": 4 });
      ctx.shape(layer, "text", { x: 320, y: 176, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--surv-coral-ink)", text: `${intOsm} mOsm` });
      callout(ctx, layer, 320, 282, extOsm < 240 ? "H₂O Rushes IN (Cell Swells) →" : extOsm > 350 ? "← H₂O Pulled OUT (Shrinks)" : "Isotonic: Net Water Flux = 0 ✅", { color: col, fontSize: 12.5 });

      ctx.shape(layer, "line", { x1: 90, y1: 326, x2: 550, y2: 326, stroke: "var(--surv-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 130, y: 364, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, text: "Pure H₂O (0)" });
      ctx.shape(layer, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--surv-svg-green)", text: "ORS (~290)" });
      ctx.shape(layer, "text", { x: 515, y: 364, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, text: "Seawater (1000)" });

      ctx.status(
        extOsm >= 240 && extOsm <= 350
          ? "Isotonic ORS matches blood plasma (~290 mOsm/L) for rapid safe rehydration!"
          : extOsm > 350
            ? "Hypertonic seawater dehydrates cells faster—never drink untreated ocean water!"
            : "Too much plain water during heavy sweat dilutes serum Na+!",
        extOsm >= 240 && extOsm <= 350 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["External Osm", `${extOsm} mOsm/L`],
        ["Cell Target", `${intOsm} mOsm/L`],
        ["Regime", tonicity],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("💧 Pure Water", () => { extOsm = 20; ctx.sfx.pop(); render(); }),
      ctx.btn("🥣 WHO ORS", () => { extOsm = 290; playWin(ctx); render(); }, { primary: true }),
      ctx.btn("🌊 Seawater", () => { extOsm = 1000; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 3.6: Lightning 30-30 Flash-to-Bang Acoustic Distance (HS)
  function mountLightningAcoustic(ctx) {
    const svg = ctx.svg("Lightning flash to thunder bang acoustic distance calculator", "0 0 640 400");
    ctx.stage.append(svg);

    let delayS = 18; // 1..45 s
    let airC = 20; // -10..35 C

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const boltHandle = ctx.handle(handleLayer, 140 + (delayS / 45) * 420, 185, {
      color: "#d97706",
      r: 14,
      hitR: 26,
      label: "⚡",
      pulse: true,
      attrs: { "aria-label": "Drag lightning bolt distance along storm horizon" },
      onDrag: (px) => {
        delayS = clamp(Math.round(((px - 140) / 420) * 45), 1, 45);
        render();
      },
    });

    function render() {
      layer.replaceChildren();
      const bx = 140 + (delayS / 45) * 420;
      moveHandle(boltHandle, bx, 185);

      const vSound = 331.3 + 0.606 * airC;
      const distM = vSound * delayS;
      const distKm = distM / 1000;
      const shelterNow = delayS <= 30;

      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-svg-panel)", stroke: "var(--surv-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(layer, "rect", { x: 14, y: 248, width: 612, height: 138, rx: 14, fill: "var(--surv-mint)" });

      // 30-second danger threshold zone
      const x30 = 140 + (30 / 45) * 420;
      ctx.shape(layer, "rect", { x: 14, y: 66, width: x30 - 14, height: 182, fill: "var(--surv-svg-coral-soft)" });
      ctx.shape(layer, "line", { x1: x30, y1: 66, x2: x30, y2: 248, stroke: "var(--surv-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
      callout(ctx, layer, x30, 52, "30-s Shelter Limit (~10 km)", { color: "var(--surv-svg-coral)", fontSize: 11.5 });

      // Hiker shelter on left
      ctx.shape(layer, "text", { x: 75, y: 238, "text-anchor": "middle", "font-size": 34, text: "⛺" });
      // Bolt path
      ctx.shape(layer, "path", { d: `M ${bx} 72 L ${bx - 12} 130 L ${bx + 8} 134 L ${bx} 248`, fill: "none", stroke: "#eab308", "stroke-width": 5 });
      ctx.shape(layer, "line", { x1: 95, y1: 230, x2: bx, y2: 230, stroke: "var(--surv-svg-blue)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });

      callout(ctx, layer, 320, 315, `Δt = ${delayS} s × ${fmt(vSound, 1)} m/s = ${fmt(distKm, 2)} km`, {
        color: shelterNow ? "var(--surv-svg-coral)" : "var(--surv-svg-green)",
        fontSize: 14,
      });

      ctx.status(
        shelterNow ? "Under 30 seconds (≤10 km)! Seek solid shelter & wait 30 min after last bang!" : "Beyond 30 s (~10 km), yet stay alert as storms move rapidly.",
        shelterNow ? "danger" : "good",
      );
      addReadout(ctx, [
        ["Flash–Bang Δt", `${delayS} s`],
        ["Sound Speed", `${fmt(vSound, 1)} m/s (${airC}°C)`],
        ["Strike Distance", `${fmt(distKm, 2)} km`],
        ["30–30 Action", shelterNow ? "Shelter Now ⚡" : "Watch Horizon"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🌡️ Air: -5 / +20 / +35°C", () => {
        airC = airC === 20 ? 35 : airC === 35 ? -5 : 20;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("⚡ Test 12s Bolt", () => { delayS = 12; ctx.sfx.pop(); render(); }),
      ctx.btn("🌤️ Test 36s Bolt", () => { delayS = 36; playWin(ctx); render(); }),
    ]);
    render();
  }

  // 3.7: Morse Code & Heliograph Mirror Flashes (HS)
  function mountMorseHeliograph(ctx) {
    const svg = ctx.svg("Morse code heliograph mirror signaling studio", "0 0 640 400");
    ctx.stage.append(svg);

    const presets = {
      SOS: "... --- ...",
      OK: "--- -.-",
      H2O: ".... ..--- ---",
    };

    let codeStr = "";
    let mirrorAngle = 35; // 15..65 deg (target 42 deg hits helicopter!)
    const targetAng = 42;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const mHandle = ctx.handle(handleLayer, 320, 175, {
      color: "#d97706",
      r: 14,
      hitR: 26,
      label: "✦",
      pulse: true,
      attrs: { "aria-label": "Aim heliograph mirror reflection angle" },
      onDrag: (px, py) => {
        const ang = (Math.atan2(280 - py, px - 120) * 180) / Math.PI;
        mirrorAngle = clamp(Math.round(ang), 12, 68);
        render();
      },
    });

    function addSymbol(sym) {
      if (codeStr.length >= 18) codeStr = "";
      codeStr += sym;
      ctx.sfx.tone(sym === "." ? 740 : sym === "-" ? 520 : 380, sym === "-" ? 0.18 : 0.07);
      if (codeStr.trim() === "... --- ..." && Math.abs(mirrorAngle - targetAng) <= 4) {
        playWin(ctx);
      }
      render();
    }

    function render() {
      layer.replaceChildren();
      const rad = (mirrorAngle * Math.PI) / 180;
      const beamLen = 370;
      const bx = 120 + Math.cos(rad) * beamLen;
      const by = 280 - Math.sin(rad) * beamLen;
      moveHandle(mHandle, 120 + Math.cos(rad) * 240, 280 - Math.sin(rad) * 240);

      const hit = Math.abs(mirrorAngle - targetAng) <= 4;
      ctx.shape(layer, "rect", { x: 14, y: 14, width: 612, height: 372, rx: 22, fill: "var(--surv-sky)", stroke: "var(--surv-svg-blue)", "stroke-width": 2 });
      ctx.shape(layer, "rect", { x: 14, y: 270, width: 612, height: 116, rx: 14, fill: "var(--surv-mint)" });

      // Sun & incident beam -> mirror -> reflected beam
      ctx.shape(layer, "text", { x: 540, y: 66, "text-anchor": "middle", "font-size": 32, text: "☀️" });
      ctx.shape(layer, "line", { x1: 540, y1: 60, x2: 120, y2: 280, stroke: "#fde047", "stroke-width": 3, opacity: 0.7 });
      ctx.shape(layer, "line", { x1: 120, y1: 280, x2: bx, y2: by, stroke: hit ? "#facc15" : "#fef08a", "stroke-width": 6, opacity: 0.85 });

      // Mirror plate
      ctx.shape(layer, "rect", { x: 100, y: 266, width: 40, height: 24, rx: 6, fill: "#e2e8f0", stroke: "#334155", "stroke-width": 3 });
      // Helicopter target at 42 deg (~x=395, y=32)
      const tx = 120 + Math.cos((targetAng * Math.PI) / 180) * 290;
      const ty = 280 - Math.sin((targetAng * Math.PI) / 180) * 290;
      ctx.shape(layer, "text", { x: tx, y: ty, "text-anchor": "middle", "font-size": 32, text: "🚁" });
      if (hit) ctx.shape(layer, "circle", { cx: tx, cy: ty - 10, r: 26, fill: "rgba(250,204,21,0.38)", stroke: "#ca8a04", "stroke-width": 2.5 });

      callout(ctx, layer, 320, 336, codeStr ? `Keyed: ${codeStr}` : "Aim beam at 🚁 & tap • (Dot) or — (Dash)", {
        color: hit ? "var(--surv-svg-green)" : "var(--surv-svg-ink)",
        fontSize: 13.5,
      });

      ctx.status(
        hit ? "Mirror beam aligned with helicopter! Key ... --- ... (SOS)!" : "Drag the mirror handle until the golden beam hits the helicopter!",
        hit ? "good" : "",
      );
      addReadout(ctx, [
        ["Mirror Elevation", `${mirrorAngle}° (Target ${targetAng}°)`],
        ["Target Lock", hit ? "On Rescue 🚁 ✅" : "Align Beam"],
        ["Morse Buffer", codeStr || "Empty"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("• Dot", () => addSymbol(".")),
      ctx.btn("— Dash", () => addSymbol("-")),
      ctx.btn("␣ Space", () => addSymbol(" ")),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🆘 Send SOS", () => {
        codeStr = presets.SOS;
        mirrorAngle = targetAng;
        playWin(ctx);
        render();
      }, { primary: true }),
      ctx.btn("↺ Clear", () => { codeStr = ""; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  const chapters = [
    {
      id: "compass-nav",
      tier: "hs",
      icon: "🧭",
      title: "Compass & Polaris",
      prompt: "Sight two mountain peaks to triangulate camp, adjust declination, or locate Polaris.",
      speech: {
        en: "Put red in the shed, sight two peaks, or follow the Big Dipper to Polaris.",
        fr: "Mets le rouge dans la cabane, vise deux sommets ou cherche l'Étoile Polaire.",
        zh: "红针入框测双峰交会，或在夜空用北斗星找北极星。",
        yue: "紅針對正框測雙峰交匯，或者夜晚搵北極星。",
      },
      biggerIdea: {
        summary: "Intersecting two known Lines of Position fixes your 2D coordinates on a topo map. True bearing equals Magnetic bearing plus East declination.",
        formula: "θ_true = θ_mag + δ_decl   |   p = p₁ + t₁·u(θ₁) = p₂ + t₂·u(θ₂)",
        note: "Choose landmarks separated by 60°–120° so intersection error stays tiny.",
      },
      mount: (ctx) => mountCompassNav(wrapCtxLight(ctx)),
    },
    {
      id: "thermoregulation",
      tier: "hs",
      icon: "🌡️",
      title: "Thermoregulation ODE",
      prompt: "Compare dry wool vs wet cotton R-value insulation under wind chill.",
      speech: {
        en: "Simulate core body temperature across wet cotton, dry wool, and wind chill.",
        fr: "Simule la température centrale selon l'isolation sèche ou mouillée et le vent.",
        zh: "模拟湿棉衣、干羊毛与风寒效应下的核心体温微分方程曲线。",
        yue: "模擬濕棉衫、乾羊毛同風寒效應下嘅核心體溫曲線。",
      },
      biggerIdea: {
        summary: "Core body temperature balances metabolic heat and shivering against Fourier conduction and wind convection through clothing thermal resistance R.",
        formula: "C_b · dT_c/dt = M_base + M_shiver(T_c) − A·(T_c − T_a) / R_total(clo, v)",
        note: "Wet cotton collapses R-value (~0.25 clo) and accelerates rapid hypothermia.",
      },
      mount: (ctx) => mountThermoregulation(wrapCtxLight(ctx)),
    },
    {
      id: "ember-friction-heat",
      tier: "hs",
      icon: "🔥",
      title: "Ember Friction Heat",
      prompt: "Drag downward force and bow speed to exceed the 380°C wood pyrolysis threshold!",
      speech: {
        en: "Push down steadily and spin fast—friction power heats cedar dust above 380 degrees!",
        fr: "Appuie fermement et tourne vite pour chauffer la sciure au-delà de 380 degrés !",
        zh: "稳定下压并快速拉弓旋转，摩擦生热让木屑突破三百八十度燃点！",
        yue: "穩定下壓再快速拉弓轉動，摩擦熱力令木碎超過三百八十度著火！",
      },
      biggerIdea: {
        summary: "Mechanical work turns directly into thermal energy at the spindle notch: friction power P = μ F_n v_spin must outpace conduction losses to char wood dust.",
        formula: "P_fric = μ · F_n · (2π r f)   |   T_eq = T_amb + P_fric / G_loss",
        note: "Dry softwoods like red cedar have lower thermal conductivity G_loss, letting heat spike fast.",
      },
      mount: (ctx) => mountEmberFriction(wrapCtx(ctx)),
    },
    {
      id: "filtration-pore-physics",
      tier: "hs",
      icon: "🔬",
      title: "Pore Size Filtration",
      prompt: "Slide pore diameter from 50 µm down to 0.02 µm to trap Giardia, bacteria, and viruses!",
      speech: {
        en: "A 0.1 micron filter blocks bacteria and cysts, while 0.02 microns catches tiny viruses too!",
        fr: "Un filtre à 0,1 micron bloque bactéries et kystes, et 0,02 micron arrête aussi les virus !",
        zh: "零点一微米滤芯挡住细菌与虫卵，零点零二微米超滤膜连病毒也能拦下！",
        yue: "零點一微米濾芯隔走細菌同蟲卵，零點零二微米超濾連病毒都隔到！",
      },
      biggerIdea: {
        summary: "Size-exclusion filtration traps microbes mechanically whenever membrane pores are smaller than the pathogen's minimum diameter.",
        formula: "V_harvest = A_roof · P_rain · η_catchment   |   Trap ⟺ d_pore < d_pathogen",
        note: "First-flush diverters discard early dirty roof runoff before filling clean storage tanks.",
      },
      mount: (ctx) => mountPoreFiltration(wrapCtx(ctx)),
    },
    {
      id: "electrolyte-osmosis",
      tier: "hs",
      icon: "🧂",
      title: "Electrolyte Osmosis",
      prompt: "Slide fluid osmolarity between pure water, isotonic ORS, and hypertonic seawater!",
      speech: {
        en: "Water crosses cell membranes toward higher salt—seawater pulls fluid straight out of cells!",
        fr: "L'eau traverse la membrane vers le sel : l'eau de mer déshydrate tes cellules !",
        zh: "水分跨膜流向高盐一侧，喝海水会让细胞严重脱水！",
        yue: "水分會跨膜流向高鹽一側，飲海水反而會令細胞脫水！",
      },
      biggerIdea: {
        summary: "Osmotic pressure Π = iMRT drives water across semipermeable membranes toward higher solute concentration. Isotonic ORS (~290 mOsm/L) restores both water and sodium safely.",
        formula: "Π = i M R T   |   Isotonic Plasma ≈ 280–300 mOsm/L",
        note: "Oral Rehydration Salts pair glucose + Na+ to activate SGLT1 intestinal cotransport.",
      },
      mount: (ctx) => mountElectrolyteOsmosis(wrapCtx(ctx)),
    },
    {
      id: "lightning-acoustic-range",
      tier: "hs",
      icon: "⚡",
      title: "Lightning 30-30 Range",
      prompt: "Drag the lightning distance to connect flash-to-bang delay Δt with sound speed!",
      speech: {
        en: "Light arrives instantly while thunder travels near 343 meters per second—shelter under 30 seconds!",
        fr: "La lumière arrive vite mais le tonnerre voyage à 343 mètres par seconde : abrite-toi sous 30 s !",
        zh: "闪电瞬间到达，雷声每秒走三百四十三米，间隔小于三十秒快进室内！",
        yue: "閃電即刻見到，雷聲每秒行三百四十三米，少過三十秒即刻入屋避雷！",
      },
      biggerIdea: {
        summary: "Because speed of light c ≫ speed of sound v_s(T), counting seconds between flash and thunder gives storm distance d = v_s · Δt (~1 km every 3 s).",
        formula: "d = (331.3 + 0.606 T_C) · Δt   (30 s ≈ 10 km)",
        note: "Wait 30 full minutes after the last heard thunder before leaving shelter.",
      },
      mount: (ctx) => mountLightningAcoustic(wrapCtx(ctx)),
    },
    {
      id: "morse-heliograph",
      tier: "hs",
      icon: "✦",
      title: "Morse & Heliograph",
      prompt: "Drag the mirror beam onto the rescue helicopter and key real Morse • / — signals!",
      speech: {
        en: "Reflect sunlight straight to the helicopter and tap dot-dot-dot dash-dash-dash dot-dot-dot!",
        fr: "Réfléchis le soleil vers l'hélicoptère et tape SOS en code Morse !",
        zh: "调整反光镜角度对准直升机，用长短闪光敲出莫尔斯SOS！",
        yue: "調好反光鏡角度射向直升機，再用長短閃光敲出摩斯SOS！",
      },
      biggerIdea: {
        summary: "Law of reflection (θ_i = θ_r) lets a tiny pocket mirror redirect bright solar beams across tens of kilometers. Standard Morse sets a Dash equal to 3 Dots.",
        formula: "θ_reflect = θ_incident   |   SOS = ••• ——— •••",
        note: "Even on hazy days, a flashed mirror glint cuts through scatter far better than flare smoke.",
      },
      mount: (ctx) => mountMorseHeliograph(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("survival", "u3-physics-wilderness", chapters);
})();
