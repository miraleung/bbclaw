/* Unit 5 (Master's): Seismic, Pushover, Liquefaction Canvas, Cable-Stayed, FEM & LWR Traffic Waves (8 chapters). */
(() => {
  const S = window.StemStudio;
  const EC = window.StemEngines?.common;
  const K = window.BabyCivilKit;
  const { clamp, lerp, safeDiv, fmt, solveLinear, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout, svgBtn } = K;

  // 5.1 (Preserved): Seismic Base Isolation & TMD
  function mountSeismicIsolation(ctx) {
    const svg = ctx.svg("5-story seismic base isolation and TMD simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let isolated = false;
    let tmdOn = false;
    let quakeAmp = 26;
    let quakeT = 0;

    const u = new Array(7).fill(0);
    const v = new Array(7).fill(0);
    let peakDriftPct = 0;
    const trace = [];

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const groundBlock = ctx.shape(svg, "rect", { x: 48, y: 328, width: 280, height: 34, rx: 6, fill: "var(--civ-svg-slate)" });
    const bldgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const baseHit = svgBtn(ctx, svg, "Toggle elastomeric base isolation", () => {
      isolated = !isolated;
      isoBtn.textContent = isolated ? "Base Isolation: ON" : "Base Isolation: OFF";
      isoBtn.classList.toggle("is-active", isolated);
      ctx.sfx.chime();
    });
    ctx.shape(baseHit, "rect", { x: -54, y: 304, width: 108, height: 26, fill: "transparent" });
    const basePadA = ctx.shape(baseHit, "rect", { x: -48, y: 314, width: 24, height: 14, rx: 3, fill: "#0f6e56" });
    const basePadB = ctx.shape(baseHit, "rect", { x: 24, y: 314, width: 24, height: 14, rx: 3, fill: "#0f6e56" });
    const baseFixedBar = ctx.shape(baseHit, "rect", { x: -48, y: 320, width: 96, height: 8, fill: "#334155" });

    const roofHit = svgBtn(ctx, svg, "Toggle rooftop tuned mass damper", () => {
      tmdOn = !tmdOn;
      tmdBtn.textContent = tmdOn ? "Rooftop TMD: ON" : "Rooftop TMD: OFF";
      tmdBtn.classList.toggle("is-active", tmdOn);
      ctx.sfx.pop();
    });
    ctx.shape(roofHit, "rect", { x: -44, y: -42, width: 88, height: 44, fill: "transparent" });
    const tmdGhost = ctx.shape(roofHit, "rect", { x: -18, y: -14, width: 36, height: 12, rx: 4, fill: "none", stroke: "var(--civ-svg-violet)", "stroke-width": 1.8, "stroke-dasharray": "3 2" });
    const tmdPendG = ctx.shape(roofHit, "g", { display: "none" });
    ctx.shape(tmdPendG, "line", { x1: -20, y1: 0, x2: 0, y2: -30, stroke: "var(--civ-svg-slate)", "stroke-width": 3 });
    ctx.shape(tmdPendG, "line", { x1: 20, y1: 0, x2: 0, y2: -30, stroke: "var(--civ-svg-slate)", "stroke-width": 3 });
    const tmdRod = ctx.shape(tmdPendG, "line", { x1: 0, y1: -30, x2: 0, y2: -8, stroke: "var(--civ-svg-violet)", "stroke-width": 3 });
    const tmdBall = ctx.shape(tmdPendG, "circle", { cx: 0, cy: -8, r: 9, fill: "#6d28d9", stroke: "#ffffff", "stroke-width": 2 });

    ctx.shape(svg, "rect", { x: 356, y: 40, width: 244, height: 318, rx: 14, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "text", { x: 478, y: 66, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Roof Drift History");
    ctx.shape(svg, "line", { x1: 374, y1: 204, x2: 582, y2: 204, stroke: "var(--civ-svg-panel-stroke)", "stroke-dasharray": "4 4" });
    const tracePath = ctx.shape(svg, "path", { fill: "none", stroke: "var(--civ-svg-coral)", "stroke-width": 2.8 });
    const driftGuide = ctx.shape(svg, "text", { x: 478, y: 342, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Max Drift: 0.0%");

    function stepSim(dt) {
      let ugdd = 0;
      if (quakeAmp > 0.02) {
        quakeT += dt;
        quakeAmp *= Math.exp(-0.28 * dt);
        ugdd = quakeAmp * (Math.sin(quakeT * 10.5) * 0.7 + Math.sin(quakeT * 5.2) * 0.55);
      } else {
        quakeAmp = 0;
      }
      const m = 1.0, kFloor = 135, cFloor = 2.6;
      const kBase = isolated ? 18 : 1800;
      const cBase = isolated ? 3.2 : 18;
      const mTmd = 0.65, kTmd = 11.5, cTmd = 1.1;

      const f = new Array(7).fill(0);
      f[0] = -kBase * u[0] - cBase * v[0] + kFloor * (u[1] - u[0]) + cFloor * (v[1] - v[0]) - m * ugdd;
      for (let i = 1; i <= 4; i++) {
        f[i] = -kFloor * (u[i] - u[i - 1]) - cFloor * (v[i] - v[i - 1]) + kFloor * (u[i + 1] - u[i]) + cFloor * (v[i + 1] - v[i]) - m * ugdd;
      }
      f[5] = -kFloor * (u[5] - u[4]) - cFloor * (v[5] - v[4]) - m * ugdd;
      if (tmdOn) {
        f[5] += kTmd * (u[6] - u[5]) + cTmd * (v[6] - v[5]);
        f[6] = -kTmd * (u[6] - u[5]) - cTmd * (v[6] - v[5]) - mTmd * ugdd;
      } else {
        u[6] = u[5];
        v[6] = v[5];
      }
      for (let i = 0; i < 6; i++) {
        v[i] += (f[i] / m) * dt;
        u[i] += v[i] * dt;
      }
      if (tmdOn) {
        v[6] += (f[6] / mTmd) * dt;
        u[6] += v[6] * dt;
      }
      return ugdd;
    }

    function renderScene(ugdd) {
      const gShift = clamp(ugdd * 0.25, -14, 14);
      groundBlock.setAttribute("x", 48 + gShift);
      bldgLayer.replaceChildren();
      const cx0 = 188, floorH = 44, baseY = 328;

      const bx = cx0 + clamp(u[0] * 1.4, -38, 38);
      baseHit.setAttribute("transform", `translate(${bx.toFixed(1)}, 0)`);
      basePadA.setAttribute("display", isolated ? "inline" : "none");
      basePadB.setAttribute("display", isolated ? "inline" : "none");
      baseFixedBar.setAttribute("display", isolated ? "none" : "inline");

      let maxStoryDrift = 0;
      for (let i = 1; i <= 5; i++) {
        const xBot = cx0 + clamp(u[i - 1] * 1.4, -44, 44);
        const xTop = cx0 + clamp(u[i] * 1.4, -44, 44);
        const yBot = baseY - 14 - (i - 1) * floorH;
        const yTop = yBot - floorH;
        const drift = Math.abs(u[i] - u[i - 1]) * 0.22;
        if (drift > maxStoryDrift) maxStoryDrift = drift;
        const colColor = drift > 2.0 ? "var(--civ-svg-coral)" : drift > 1.0 ? "var(--civ-svg-amber)" : "var(--civ-svg-blue)";
        ctx.shape(bldgLayer, "line", { x1: xBot - 42, y1: yBot, x2: xTop - 42, y2: yTop, stroke: colColor, "stroke-width": 5 });
        ctx.shape(bldgLayer, "line", { x1: xBot + 42, y1: yBot, x2: xTop + 42, y2: yTop, stroke: colColor, "stroke-width": 5 });
        ctx.shape(bldgLayer, "rect", { x: xTop - 48, y: yTop - 6, width: 96, height: 10, rx: 3, fill: "var(--civ-svg-ink)" });
      }
      if (maxStoryDrift > peakDriftPct) peakDriftPct = maxStoryDrift;

      const rx = cx0 + clamp(u[5] * 1.4, -44, 44);
      const ry = baseY - 14 - 5 * floorH - 6;
      roofHit.setAttribute("transform", `translate(${rx.toFixed(1)}, ${ry.toFixed(1)})`);
      tmdGhost.setAttribute("display", tmdOn ? "none" : "inline");
      tmdPendG.setAttribute("display", tmdOn ? "inline" : "none");
      if (tmdOn) {
        const dx = clamp((u[6] - u[5]) * 1.4, -22, 22);
        tmdRod.setAttribute("x2", dx.toFixed(1));
        tmdBall.setAttribute("cx", dx.toFixed(1));
      }

      trace.push(u[5]);
      if (trace.length > 100) trace.shift();
      if (trace.length > 1) {
        const d = trace.map((val, idx) => `${idx === 0 ? "M" : "L"} ${(374 + (idx / 100) * 208).toFixed(1)} ${(204 + clamp(val * 2.5, -100, 100)).toFixed(1)}`).join(" ");
        tracePath.setAttribute("d", d);
      }
      driftGuide.textContent = `Peak Inter-Story Drift: ${peakDriftPct.toFixed(2)}%`;

      addReadout(ctx, [
        ["Foundation", isolated ? "Base Isolated" : "Fixed Base", isolated ? "var(--civ-svg-green)" : "var(--civ-svg-blue)"],
        ["Rooftop TMD", tmdOn ? "ON" : "OFF"],
        ["Peak Drift", `${peakDriftPct.toFixed(2)}%`, peakDriftPct > 2.0 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(peakDriftPct > 2.0 ? "⚠️ High Drift Damage! Try Base Isolation + TMD!" : "🌋 Low Inter-Story Drift · Structure Safe", peakDriftPct > 2.0 ? "danger" : "good");
    }

    let raf = 0;
    const loop = () => {
      let ugdd = 0;
      for (let s = 0; s < 3; s++) ugdd = stepSim(0.012);
      renderScene(ugdd);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    ctx.onCleanup(() => cancelAnimationFrame(raf));

    const triggerQuake = ctx.btn("🌋 Trigger Quake", () => {
      peakDriftPct = 0;
      quakeAmp = 48;
      quakeT = 0;
      ctx.sfx.boing();
    }, { primary: true });
    const isoBtn = ctx.btn("Base Isolation: OFF", () => {
      isolated = !isolated;
      isoBtn.textContent = isolated ? "Base Isolation: ON" : "Base Isolation: OFF";
      isoBtn.classList.toggle("is-active", isolated);
      ctx.sfx.chime();
    });
    const tmdBtn = ctx.btn("Rooftop TMD: OFF", () => {
      tmdOn = !tmdOn;
      tmdBtn.textContent = tmdOn ? "Rooftop TMD: ON" : "Rooftop TMD: OFF";
      tmdBtn.classList.toggle("is-active", tmdOn);
      ctx.sfx.pop();
    });
    ctrlRow(ctx, [triggerQuake]);
    ctrlRow(ctx, [isoBtn, tmdBtn]);
  }

  // 5.2: Pushover Nonlinear Plastic Hinge Capacity
  function mountPushoverHinge(ctx) {
    const svg = ctx.svg("Nonlinear frame pushover plastic hinge formation and capacity curve", "0 0 640 400");
    ctx.stage.append(svg);

    let roofDispMm = 90; // 0 .. 240 mm
    let ductilityCap = "special"; // "ordinary" | "special"

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const frameLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const pushHandle = ctx.handle(svg, 160, 120, {
      color: "#be123c",
      r: 12,
      hitR: 25,
      label: "Δ",
      pulse: true,
      attrs: { "aria-label": "Drag frame roof pushover displacement" },
      onDrag: {
        onMove(x) {
          roofDispMm = Math.round(clamp((x - 160) * 2.2, 0, 240));
          render();
        },
      },
    });

    function baseShear(d) {
      // Elastic up to d1=45 mm (V=420), col/beam hinge ramp up to d2=95 mm (V=560), post-yield plateau/degrade
      const dUlt = ductilityCap === "special" ? 210 : 120;
      if (d <= 45) return (d / 45) * 420;
      if (d <= 95) return 420 + ((d - 45) / 50) * 140;
      if (d <= dUlt) return 560 + ((d - 95) / (dUlt - 95)) * 25;
      return Math.max(180, 585 - (d - dUlt) * 7.5);
    }

    function render() {
      frameLayer.replaceChildren();
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      const dUlt = ductilityCap === "special" ? 210 : 120;
      const Vb = baseShear(roofDispMm);
      const swayPx = roofDispMm * 0.34;

      // 2-story frame on left
      const xL = 70, xR = 200, y0 = 330, y1 = 225, y2 = 120;
      const s1 = swayPx * 0.55, s2 = swayPx;
      ctx.shape(frameLayer, "rect", { x: 42, y: y0, width: 196, height: 18, rx: 4, fill: "var(--civ-svg-slate)" });
      for (const bx of [xL, xR]) {
        ctx.shape(frameLayer, "polyline", {
          points: `${bx},${y0} ${bx + s1},${y1} ${bx + s2},${y2}`,
          fill: "none",
          stroke: "var(--civ-svg-ink)",
          "stroke-width": 6,
          "stroke-linejoin": "round",
        });
      }
      ctx.shape(frameLayer, "line", { x1: xL + s1, y1: y1, x2: xR + s1, y2: y1, stroke: "var(--civ-svg-blue)", "stroke-width": 7 });
      ctx.shape(frameLayer, "line", { x1: xL + s2, y1: y2, x2: xR + s2, y2: y2, stroke: "var(--civ-svg-blue)", "stroke-width": 7 });

      // Plastic hinge dots
      const hinges = [];
      if (roofDispMm >= 45) hinges.push([xL + s1, y1], [xR + s1, y1]); // 1st floor beam hinges
      if (roofDispMm >= 95) hinges.push([xL, y0], [xR, y0], [xL + s2, y2], [xR + s2, y2]); // column bases + roof
      const hingeCol = roofDispMm > dUlt ? "var(--civ-svg-coral)" : "var(--civ-svg-amber)";
      for (const [hx, hy] of hinges) {
        ctx.shape(frameLayer, "circle", { cx: hx, cy: hy, r: 7.5, fill: hingeCol, stroke: "#0f172a", "stroke-width": 2 });
      }

      // Pushover capacity curve on right
      const map = EC.axes(ctx, axesLayer, { x: 300, y: 46, w: 298, h: 298 }, { x: [0, 240], y: [0, 700] }, { xLabel: "Roof Drift Δ (mm)", yLabel: "V_base (kN)" });
      const pts = [];
      for (let d = 0; d <= 240; d += 5) pts.push([map.toSvgX(d), map.toSvgY(baseShear(d))]);
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--civ-svg-blue)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "circle", { cx: map.toSvgX(roofDispMm), cy: map.toSvgY(Vb), r: 7, fill: roofDispMm > dUlt ? "var(--civ-svg-coral)" : "var(--civ-svg-green)", stroke: "#ffffff", "stroke-width": 2 });

      const perf = roofDispMm < 45 ? "IO (Elastic)" : roofDispMm <= 95 ? "LS (Beam Hinges)" : roofDispMm <= dUlt ? "CP (Ductile Plateau)" : "COLLAPSE LOSS";
      callout(ctx, plotLayer, 450, 74, perf, { fontSize: 12, color: roofDispMm > dUlt ? "var(--civ-svg-coral)" : "var(--civ-svg-green)" });

      moveHandle(pushHandle, 160 + roofDispMm / 2.2, 120);

      addReadout(ctx, [
        ["Roof Drift Δ", `${roofDispMm} mm`],
        ["Base Shear V_b", `${Vb.toFixed(0)} kN`],
        ["Plastic Hinges", `${hinges.length} / 6 formed`],
        ["Performance", perf, roofDispMm > dUlt ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(roofDispMm > dUlt ? "💥 Strength degradation! Special ductile detailing extends drift capacity!" : `📈 ${perf} · ${hinges.length} plastic hinges dissipating seismic energy!`, roofDispMm > dUlt ? "danger" : "good");
    }

    const frameChips = ctx.chipGroup(
      [
        { value: "ordinary", label: "Ordinary Frame" },
        { value: "special", label: "Special Ductile Frame" },
      ],
      "special",
      (v) => {
        ductilityCap = v;
        render();
      },
    );
    ctrlRow(ctx, [frameChips]);
    render();
  }

  // 5.3 (Preserved + Canvas Pore-Pressure Field): Soil Liquefaction
  function mountSoilLiquefaction(ctx) {
    const W = 640, H = 400;
    const wrap = ctx.E("div", { class: "civ-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: W, height: H });
    const svg = ctx.svg("Geotechnical soil liquefaction canvas and Bishop slope stability simulator", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const g2d = canvas.getContext("2d");

    let ru = 0.15;
    let drainsOn = false;
    let shaking = false;
    let shakePhase = 0;

    const slopeGroup = svgBtn(ctx, svg, "Tap slope to toggle gravel drains", () => {
      drainsOn = !drainsOn;
      drainBtn.textContent = drainsOn ? "Gravel Drains: ON" : "Gravel Drains: OFF";
      drainBtn.classList.toggle("is-active", drainsOn);
      ctx.sfx.chime();
      render();
    });

    const soilOutline = ctx.shape(slopeGroup, "path", {
      d: "M 40 130 L 240 130 L 420 290 L 600 290 L 600 365 L 40 365 Z",
      fill: "transparent",
      stroke: "#78350f",
      "stroke-width": 2.5,
    });
    const drainLayer = ctx.shape(slopeGroup, "g", { "pointer-events": "none" });
    const slipArc = ctx.shape(slopeGroup, "path", {
      d: "M 135 130 A 165 165 0 0 0 390 263",
      fill: "none",
      stroke: "var(--civ-svg-coral)",
      "stroke-width": 3.5,
      "stroke-dasharray": "8 5",
    });
    const slideBlock = ctx.shape(slopeGroup, "path", {
      d: "M 135 130 L 240 130 L 390 263 A 165 165 0 0 1 135 130 Z",
      fill: "var(--civ-svg-amber)",
      "fill-opacity": 0.3,
    });

    ctx.shape(svg, "rect", { x: 468, y: 42, width: 132, height: 220, rx: 14, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "text", { x: 534, y: 66, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Pore Ratio r_u");
    ctx.shape(svg, "rect", { x: 512, y: 82, width: 44, height: 148, rx: 8, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-concrete-stroke)", "stroke-width": 2 });
    const poreBar = ctx.shape(svg, "rect", { x: 514, y: 180, width: 40, height: 48, rx: 6, fill: "#0369a1" });
    const ruText = ctx.shape(svg, "text", { x: 534, y: 248, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "r_u = 0.15");

    function drawPoreCanvas() {
      if (!g2d) return;
      g2d.clearRect(0, 0, W, H);
      g2d.save();
      g2d.beginPath();
      g2d.moveTo(40, 130);
      g2d.lineTo(240, 130);
      g2d.lineTo(420, 290);
      g2d.lineTo(600, 290);
      g2d.lineTo(600, 365);
      g2d.lineTo(40, 365);
      g2d.closePath();
      g2d.clip();

      // Draw 2D excess pore pressure field cells inside saturated slope
      const cw = 20, ch = 16;
      const drainXs = [175, 225, 275, 325];
      for (let x = 40; x < 600; x += cw) {
        for (let y = 130; y < 365; y += ch) {
          let localRu = ru * (0.7 + 0.3 * ((y - 130) / 235));
          if (drainsOn) {
            let minD = 999;
            for (const dx of drainXs) minD = Math.min(minD, Math.abs(x + cw * 0.5 - dx));
            localRu *= clamp(minD / 28, 0.2, 1.0);
          }
          const rC = Math.round(lerp(185, 38, localRu));
          const gC = Math.round(lerp(140, 128, localRu));
          const bC = Math.round(lerp(72, 220, localRu));
          g2d.fillStyle = `rgb(${rC},${gC},${bC})`;
          g2d.fillRect(x, y, cw + 1, ch + 1);
        }
      }
      g2d.restore();
    }

    function render() {
      const sigmaTotal = 120;
      const uPore = ru * sigmaTotal;
      const sigmaEff = sigmaTotal - uPore;
      const fs = 0.12 + 1.48 * (1 - ru);
      const liquefied = fs < 1.0;

      drawPoreCanvas();

      drainLayer.replaceChildren();
      if (drainsOn) {
        for (const dx of [175, 225, 275, 325]) {
          const topY = dx <= 240 ? 130 : 130 + ((dx - 240) / 180) * 160;
          ctx.shape(drainLayer, "rect", { x: dx - 6, y: topY, width: 12, height: 345 - topY, rx: 3, fill: "#cbd5e1", stroke: "#334155", "stroke-width": 1.5, "stroke-dasharray": "4 3" });
        }
      }

      const slideShift = liquefied ? clamp((1.0 - fs) * 60, 4, 24) : 0;
      slideBlock.setAttribute("transform", `translate(${slideShift.toFixed(1)}, ${(slideShift * 0.7).toFixed(1)})`);
      slideBlock.setAttribute("fill", liquefied ? "var(--civ-svg-coral)" : "var(--civ-svg-green)");
      slideBlock.setAttribute("fill-opacity", liquefied ? "0.42" : "0.18");
      slipArc.setAttribute("stroke", liquefied ? "var(--civ-svg-coral)" : "var(--civ-svg-green)");

      const barH = clamp(ru * 144, 6, 144);
      poreBar.setAttribute("y", 228 - barH);
      poreBar.setAttribute("height", barH);
      poreBar.setAttribute("fill", ru > 0.65 ? "#be123c" : "#0369a1");
      ruText.textContent = `r_u = ${ru.toFixed(2)}`;

      const jx = shaking ? Math.sin(shakePhase * 28) * 6 : 0;
      slopeGroup.setAttribute("transform", `translate(${jx.toFixed(1)}, 0)`);

      addReadout(ctx, [
        ["Total Stress σ", `${sigmaTotal} kPa`],
        ["Pore Pressure u", `${uPore.toFixed(0)} kPa (r_u=${ru.toFixed(2)})`, "var(--civ-svg-blue)"],
        ["Effective σ' = σ−u", `${sigmaEff.toFixed(0)} kPa`, sigmaEff < 40 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
        ["Bishop FS", fs.toFixed(2), liquefied ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);

      if (liquefied) ctx.status(`💥 LIQUEFACTION! σ' = ${sigmaEff.toFixed(0)} kPa, Slope FS = ${fs.toFixed(2)} < 1.0!`, "danger");
      else ctx.status(drainsOn ? `✅ Gravel Drains Active · FS = ${fs.toFixed(2)}` : `💧 Saturated Slope · FS = ${fs.toFixed(2)} (Tap Shake to test)`, "good");
    }

    let raf = 0;
    const loop = () => {
      if (shaking) {
        shakePhase += 0.03;
        const build = drainsOn ? 0.0025 : 0.011;
        const drain = drainsOn ? 0.009 : 0.001;
        ru = clamp(ru + build - drain * ru, 0.1, 0.92);
        if (shakePhase > 2.2) shaking = false;
        render();
      } else if (drainsOn && ru > 0.14) {
        ru = Math.max(0.12, ru - 0.01);
        render();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    ctx.onCleanup(() => cancelAnimationFrame(raf));

    const shakeBtn = ctx.btn("🌋 Shake Slope (10 Cycles)", () => {
      shaking = true;
      shakePhase = 0;
      ctx.sfx.boing();
    }, { primary: true });
    const drainBtn = ctx.btn("Gravel Drains: OFF", () => {
      drainsOn = !drainsOn;
      drainBtn.textContent = drainsOn ? "Gravel Drains: ON" : "Gravel Drains: OFF";
      drainBtn.classList.toggle("is-active", drainsOn);
      ctx.sfx.chime();
      render();
    });
    const resetBtn = ctx.btn("Reset Pore Pressure", () => {
      shaking = false;
      ru = 0.15;
      ctx.sfx.pop();
      render();
    });
    ctrlRow(ctx, [shakeBtn]);
    ctrlRow(ctx, [drainBtn, resetBtn]);
    render();
  }

  // 5.4: Cable-Stayed Geometric Nonlinearity & Ernst Sag
  function mountCableStayedSag(ctx) {
    const svg = ctx.svg("Cable-stayed bridge Ernst equivalent modulus and geometric sag", "0 0 640 400");
    ctx.stage.append(svg);

    let sigmaMpa = 320; // 120 .. 700 MPa
    let spanM = 220; // 80 .. 340 m
    const gamma = 0.077; // MN/m^3
    const E_steel = 200000; // MPa

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const stayLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function ernstRatio(sig, L) {
      const denom = 1 + (gamma * gamma * L * L * E_steel) / (12 * Math.pow(Math.max(40, sig), 3));
      return 1 / denom;
    }

    const sigHandle = ctx.handle(svg, 450, 150, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "σ",
      pulse: true,
      attrs: { "aria-label": "Drag stay cable stress sigma" },
      onDrag: {
        onMove(x) {
          sigmaMpa = Math.round(clamp(((x - 320) / 270) * 580 + 120, 120, 700));
          render();
        },
      },
    });
    const spanHandle = ctx.handle(svg, 210, 260, {
      color: "#9a4708",
      r: 12,
      hitR: 25,
      label: "L",
      attrs: { "aria-label": "Drag horizontal stay span length L" },
      onDrag: {
        onMove(x) {
          spanM = Math.round(clamp(((x - 76) / 196) * 260 + 80, 80, 340));
          render();
        },
      },
    });

    function render() {
      stayLayer.replaceChildren();
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      const ratio = ernstRatio(sigmaMpa, spanM);
      const E_eq = E_steel * ratio;
      const sagM = (gamma * spanM * spanM) / (8 * sigmaMpa);

      // Left: Pylon + sagging stay cable
      ctx.shape(stayLayer, "rect", { x: 64, y: 66, width: 16, height: 224, rx: 3, fill: "var(--civ-svg-slate)" });
      const endX = 76 + ((spanM - 80) / 260) * 196;
      ctx.shape(stayLayer, "line", { x1: 54, y1: 278, x2: 282, y2: 278, stroke: "var(--civ-svg-ink)", "stroke-width": 7 });
      const sagPx = clamp(sagM * 8, 2, 46);
      ctx.shape(stayLayer, "path", {
        d: `M 76 82 Q ${(76 + endX) / 2} ${180 + sagPx} ${endX} 276`,
        fill: "none",
        stroke: ratio < 0.7 ? "var(--civ-svg-coral)" : "var(--civ-svg-amber)",
        "stroke-width": 4.5,
      });
      ctx.shape(stayLayer, "line", { x1: 76, y1: 82, x2: endX, y2: 276, stroke: "var(--civ-svg-muted)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
      callout(ctx, stayLayer, 168, 50, `Sag f = ${sagM.toFixed(2)} m`, { fontSize: 12 });

      // Right: Ernst E_eq / E curve
      const map = EC.axes(ctx, axesLayer, { x: 320, y: 46, w: 274, h: 298 }, { x: [120, 700], y: [0, 1.05] }, { xLabel: "Cable Stress σ (MPa)", yLabel: "E_eq / E" });
      const pts = [];
      for (let s = 120; s <= 700; s += 20) pts.push([map.toSvgX(s), map.toSvgY(ernstRatio(s, spanM))]);
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--civ-svg-blue)", "stroke-width": 3.5 });
      const px = map.toSvgX(sigmaMpa);
      const py = map.toSvgY(ratio);

      moveHandle(sigHandle, px, py);
      moveHandle(spanHandle, endX, 278);

      addReadout(ctx, [
        ["Span L / Stress σ", `${spanM} m · ${sigmaMpa} MPa`],
        ["Ernst Modulus E_eq", `${(E_eq / 1000).toFixed(1)} GPa (${(ratio * 100).toFixed(0)}%)`, ratio < 0.7 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
        ["Mid-Span Sag f", `${sagM.toFixed(2)} m`],
      ]);
      ctx.status(`🌉 High pre-tension σ removes stay sag and restores Ernst stiffness E_eq → ${(ratio * 100).toFixed(0)}% E!`, ratio < 0.7 ? "warn" : "good");
    }

    const tensionBtn = ctx.btn("Pre-Tension 550 MPa", () => {
      sigmaMpa = 550;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [tensionBtn]);
    render();
  }

  // 5.5: Composite Steel-Concrete Shear Studs
  function mountCompositeStuds(ctx) {
    const svg = ctx.svg("Composite steel girder and concrete deck shear-stud connector simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let nStuds = 8; // 0 .. 24 studs per half-span
    const nReq = 20;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const beamLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const studHandle = ctx.handle(svg, 240, 326, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag shear stud count" },
      onDrag: {
        onMove(x) {
          nStuds = Math.round(clamp(((x - 100) / 440) * 24, 0, 24));
          render();
        },
      },
    });

    function render() {
      beamLayer.replaceChildren();
      labelLayer.replaceChildren();

      const eta = clamp(nStuds / nReq, 0, 1);
      const I_non = 1.0, I_full = 2.65;
      const I_eff = I_non + (I_full - I_non) * Math.sqrt(eta);
      const sagPx = 38 / I_eff;
      const slipPx = (1 - eta) * 18;

      const xL = 70, xR = 570, yDeck = 176;
      // Top concrete slab & bottom steel girder bending with slip gap
      ctx.shape(beamLayer, "rect", { x: xL - slipPx, y: yDeck - 34 + sagPx * 0.4, width: xR - xL, height: 34, rx: 5, fill: "var(--civ-svg-concrete)", stroke: "var(--civ-svg-concrete-stroke)", "stroke-width": 2.2 });
      ctx.shape(beamLayer, "rect", { x: xL + slipPx, y: yDeck + 6 + sagPx * 0.4, width: xR - xL, height: 52, rx: 5, fill: "var(--civ-svg-blue)", stroke: "#0f172a", "stroke-width": 2.2 });

      // Draw headed shear studs
      const countDraw = Math.min(24, nStuds);
      for (let i = 0; i < countDraw; i++) {
        const sx = lerp(xL + 20, xR - 20, (i + 0.5) / Math.max(1, countDraw));
        ctx.shape(beamLayer, "line", { x1: sx, y1: yDeck + 6 + sagPx * 0.4, x2: sx, y2: yDeck - 16 + sagPx * 0.4, stroke: "#9a4708", "stroke-width": 4 });
        ctx.shape(beamLayer, "circle", { cx: sx, cy: yDeck - 16 + sagPx * 0.4, r: 4, fill: "#9a4708" });
      }

      // Stud count bar
      ctx.shape(beamLayer, "line", { x1: 100, y1: 326, x2: 540, y2: 326, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 7, "stroke-linecap": "round" });
      const hx = 100 + (nStuds / 24) * 440;
      moveHandle(studHandle, hx, 326);

      callout(ctx, labelLayer, 320, 70, `Composite Degree η = ${Math.round(eta * 100)}% · Slip = ${slipPx.toFixed(0)} mm`, { fontSize: 12.5 });

      addReadout(ctx, [
        ["Shear Studs", `${nStuds} / ${nReq} (full)`],
        ["Interface Slip", `${slipPx.toFixed(1)} mm`, eta >= 1 ? "var(--civ-svg-green)" : "var(--civ-svg-amber)"],
        ["Effective I_eff", `${I_eff.toFixed(2)}× Steel Alone`, "var(--civ-svg-blue)"],
      ]);
      ctx.status(eta >= 1 ? "🔩 Full Composite! Slab + steel act as one giant T-beam (2.65× stiffer)!" : `Add ${nReq - nStuds} more shear studs to lock slab slip!`, eta >= 1 ? "good" : "warn");
    }

    const fullBtn = ctx.btn("Full Studs (24)", () => {
      nStuds = 24;
      ctx.sfx.win();
      render();
    }, { primary: true });
    ctrlRow(ctx, [fullBtn]);
    render();
  }

  // 5.6 (Preserved): Matrix Structural Analysis (FEM)
  function mountStructuralFem(ctx) {
    const svg = ctx.svg("2D portal frame matrix FEM solver", "0 0 640 400");
    ctx.stage.append(svg);

    let leftSupp = "fixed";
    let rightSupp = "roller";
    let loadFrac = 0.5;
    let loadKN = 40;

    ctx.shape(svg, "rect", { x: 20, y: 18, width: 600, height: 222, rx: 14, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 20, y: 248, width: 294, height: 132, rx: 14, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 326, y: 248, width: 294, height: 132, rx: 14, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "text", { x: 167, y: 268, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Girder Shear V(x)");
    ctx.shape(svg, "text", { x: 473, y: 268, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Girder Moment M(x)");
    ctx.shape(svg, "line", { x1: 42, y1: 318, x2: 292, y2: 318, stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "line", { x1: 348, y1: 318, x2: 598, y2: 318, stroke: "var(--civ-svg-panel-stroke)" });

    const vPath = ctx.shape(svg, "path", { fill: "var(--civ-svg-blue-soft)", stroke: "var(--civ-svg-blue)", "stroke-width": 2.5 });
    const mPath = ctx.shape(svg, "path", { fill: "var(--civ-svg-coral-soft)", stroke: "var(--civ-svg-coral)", "stroke-width": 2.5 });
    const frameLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const xL = 140, xR = 500, yBot = 212, yTop = 86;

    const loadHandle = ctx.handle(svg, 320, 56, {
      color: "#be123c",
      r: 12,
      hitR: 26,
      label: "F",
      pulse: true,
      attrs: { "aria-label": "Drag frame girder load" },
      onDrag: {
        onMove(x, y) {
          loadFrac = clamp((x - xL) / (xR - xL), 0.15, 0.85);
          loadKN = Math.round(clamp((yTop - y) * 1.1, 15, 65));
          render();
        },
      },
    });

    function elemMatrix(x1, y1, x2, y2, EA, EI) {
      const dx = x2 - x1, dy = y2 - y1;
      const L = Math.hypot(dx, dy);
      const c = dx / L, s = dy / L;
      const L2 = L * L, L3 = L2 * L;
      const kA = EA / L, k1 = (12 * EI) / L3, k2 = (6 * EI) / L2, k3 = (4 * EI) / L, k4 = (2 * EI) / L;
      const kl = [
        [kA, 0, 0, -kA, 0, 0],
        [0, k1, k2, 0, -k1, k2],
        [0, k2, k3, 0, -k2, k4],
        [-kA, 0, 0, kA, 0, 0],
        [0, -k1, -k2, 0, k1, -k2],
        [0, k2, k4, 0, -k2, k3],
      ];
      const T = [
        [c, s, 0, 0, 0, 0],
        [-s, c, 0, 0, 0, 0],
        [0, 0, 1, 0, 0, 0],
        [0, 0, 0, c, s, 0],
        [0, 0, 0, -s, c, 0],
        [0, 0, 0, 0, 0, 1],
      ];
      const kt = Array.from({ length: 6 }, () => new Array(6).fill(0));
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) for (let m = 0; m < 6; m++) kt[i][j] += kl[i][m] * T[m][j];
      const kg = Array.from({ length: 6 }, () => new Array(6).fill(0));
      for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) for (let m = 0; m < 6; m++) kg[i][j] += T[m][i] * kt[m][j];
      return { kg, kl, T, L };
    }

    function solveFrame() {
      const Lm = 6.0, Hm = 3.0, xm = loadFrac * Lm;
      const nodes = [[0, 0], [0, Hm], [xm, Hm], [Lm, Hm], [Lm, 0]];
      const elems = [[0, 1], [1, 2], [2, 3], [3, 4]];
      const EA = 2e5, EI = 8e3;
      const Kmat = Array.from({ length: 15 }, () => new Array(15).fill(0));
      const f = new Array(15).fill(0);

      const eData = elems.map(([a, b]) => {
        const em = elemMatrix(nodes[a][0], nodes[a][1], nodes[b][0], nodes[b][1], EA, EI);
        const dofs = [3 * a, 3 * a + 1, 3 * a + 2, 3 * b, 3 * b + 1, 3 * b + 2];
        for (let r = 0; r < 6; r++) for (let c = 0; c < 6; c++) Kmat[dofs[r]][dofs[c]] += em.kg[r][c];
        return { ...em, dofs };
      });

      const pen = 1e10;
      Kmat[0][0] += pen; Kmat[1][1] += pen;
      if (leftSupp === "fixed") Kmat[2][2] += pen;
      Kmat[13][13] += pen;
      if (rightSupp !== "roller") Kmat[12][12] += pen;
      if (rightSupp === "fixed") Kmat[14][14] += pen;
      f[7] = -loadKN;

      const u = solveLinear(Kmat, f);
      const endForces = (ed) => {
        const ug = ed.dofs.map((d) => u[d]);
        const ul = new Array(6).fill(0);
        for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) ul[i] += ed.T[i][j] * ug[j];
        const fl = new Array(6).fill(0);
        for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) fl[i] += ed.kl[i][j] * ul[j];
        return fl;
      };
      return { u, fG1: endForces(eData[1]), fG2: endForces(eData[2]), Lm, Hm };
    }

    function render() {
      const { u, fG1, fG2, Lm, Hm } = solveFrame();
      frameLayer.replaceChildren();

      const toPx = (xm, ym, ux = 0, uy = 0) => [
        xL + (xm / Lm) * (xR - xL) + ux * 1800,
        yBot - (ym / Hm) * (yBot - yTop) - uy * 1800,
      ];
      const xm = loadFrac * Lm;
      const p0 = toPx(0, 0, u[0], u[1]), p1 = toPx(0, Hm, u[3], u[4]), p2 = toPx(xm, Hm, u[6], u[7]), p3 = toPx(Lm, Hm, u[9], u[10]), p4 = toPx(Lm, 0, u[12], u[13]);

      ctx.shape(frameLayer, "polyline", { points: `${xL},${yBot} ${xL},${yTop} ${xR},${yTop} ${xR},${yBot}`, fill: "none", stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 4, "stroke-dasharray": "5 5" });
      ctx.shape(frameLayer, "polyline", {
        points: `${p0[0].toFixed(1)},${p0[1].toFixed(1)} ${p1[0].toFixed(1)},${p1[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)} ${p3[0].toFixed(1)},${p3[1].toFixed(1)} ${p4[0].toFixed(1)},${p4[1].toFixed(1)}`,
        fill: "none",
        stroke: "var(--civ-svg-blue)",
        "stroke-width": 6,
        "stroke-linejoin": "round",
        "stroke-linecap": "round",
      });

      K.drawSupport(ctx, frameLayer, xL, yBot, leftSupp);
      K.drawSupport(ctx, frameLayer, xR, yBot, rightSupp);

      const lx = xL + loadFrac * (xR - xL);
      const hy = clamp(yTop - loadKN * 0.85, 34, 72);
      ctx.shape(frameLayer, "line", { x1: lx, y1: hy, x2: lx, y2: p2[1] - 4, stroke: "var(--civ-svg-coral)", "stroke-width": 4.5 });
      moveHandle(loadHandle, lx, hy);

      const V1 = fG1[1], V2 = fG2[1], M_left = -fG1[2], M_mid = fG1[5], M_right = fG2[5];
      const maxV = Math.max(20, Math.abs(V1), Math.abs(V2));
      const maxM = Math.max(25, Math.abs(M_left), Math.abs(M_mid), Math.abs(M_right));

      const vx0 = 42, vx1 = 292, vMid = vx0 + loadFrac * (vx1 - vx0), vy0 = 318;
      const vyA = vy0 - (V1 / maxV) * 38, vyB = vy0 - (V2 / maxV) * 38;
      vPath.setAttribute("d", `M ${vx0} ${vy0} L ${vx0} ${vyA.toFixed(1)} L ${vMid.toFixed(1)} ${vyA.toFixed(1)} L ${vMid.toFixed(1)} ${vyB.toFixed(1)} L ${vx1} ${vyB.toFixed(1)} L ${vx1} ${vy0} Z`);

      const mx0 = 348, mx1 = 598, mMid = mx0 + loadFrac * (mx1 - mx0), my0 = 318;
      const myL = my0 + (M_left / maxM) * 38, myM = my0 + (M_mid / maxM) * 38, myR = my0 + (M_right / maxM) * 38;
      mPath.setAttribute("d", `M ${mx0} ${my0} L ${mx0} ${myL.toFixed(1)} L ${mMid.toFixed(1)} ${myM.toFixed(1)} L ${mx1} ${myR.toFixed(1)} L ${mx1} ${my0} Z`);

      const peakDeflMm = Math.abs(u[7]) * 1000;
      addReadout(ctx, [
        ["Supports", `L:${leftSupp} · R:${rightSupp}`],
        ["Peak Defl. δ", `${peakDeflMm.toFixed(2)} mm`, "var(--civ-svg-blue)"],
        ["Peak Shear V", `${Math.max(Math.abs(V1), Math.abs(V2)).toFixed(1)} kN`],
        ["Mid Moment M", `${M_mid.toFixed(1)} kN·m`, "var(--civ-svg-coral)"],
      ]);
      ctx.status(`📐 [K]u=f solved · Mid-span M = ${M_mid.toFixed(1)} kN·m, δ = ${peakDeflMm.toFixed(2)} mm`, "good");
    }

    const lChips = ctx.chipGroup([{ value: "fixed", label: "L: Fixed" }, { value: "pin", label: "L: Pin" }], "fixed", (v) => { leftSupp = v; render(); });
    const rChips = ctx.chipGroup([{ value: "roller", label: "R: Roller" }, { value: "pin", label: "R: Pin" }, { value: "fixed", label: "R: Fixed" }], "roller", (v) => { rightSupp = v; render(); });
    ctrlRow(ctx, [lChips]);
    ctrlRow(ctx, [rChips]);
    render();
  }

  // 5.7: Unsteady Saint-Venant Flood Routing
  function mountSaintVenantFlood(ctx) {
    const svg = ctx.svg("Unsteady Saint-Venant Muskingum-Cunge river flood routing", "0 0 640 400");
    ctx.stage.append(svg);

    let peakQ = 620; // m^3/s (260 .. 950)
    let manningN = 0.035; // 0.02 .. 0.06
    const nCells = 30;
    const Q = new Float64Array(nCells).fill(80);
    let tHr = 0;
    let running = true;
    const inHist = [], outHist = [];

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const reachLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const qHandle = ctx.handle(svg, 200, 100, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "Qp",
      pulse: true,
      attrs: { "aria-label": "Drag upstream flood hydrograph peak Q" },
      onDrag: {
        onMove(x) {
          peakQ = Math.round(clamp(((x - 70) / 200) * 690 + 260, 260, 950));
          renderStatic();
        },
      },
    });

    function stepFlood() {
      tHr += 0.25;
      const inQ = 80 + (peakQ - 80) * Math.exp(-Math.pow((tHr - 4.0) / 2.6, 2));
      Q[0] = inQ;
      const celerity = clamp(0.18 / (manningN / 0.035), 0.12, 0.55);
      const diff = clamp(0.12 * (manningN / 0.035), 0.05, 0.35);
      const next = new Float64Array(Q);
      for (let i = 1; i < nCells; i++) {
        const adv = celerity * (Q[i - 1] - Q[i]);
        const d2 = i < nCells - 1 ? diff * (Q[i + 1] - 2 * Q[i] + Q[i - 1]) : 0;
        next[i] = clamp(Q[i] + adv + d2, 80, 1100);
      }
      Q.set(next);
      inHist.push(Q[0]);
      outHist.push(Q[nCells - 1]);
      if (inHist.length > 70) { inHist.shift(); outHist.shift(); }
    }

    function renderStatic() {
      reachLayer.replaceChildren();
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      // Top river reach strip
      for (let i = 0; i < nCells; i++) {
        const x = 60 + (i / nCells) * 520;
        const h = clamp((Q[i] / 950) * 44, 6, 48);
        ctx.shape(reachLayer, "rect", { x, y: 112 - h, width: 520 / nCells - 1, height: h, fill: Q[i] > 600 ? "var(--civ-svg-coral)" : "var(--civ-svg-water)", opacity: 0.78 });
      }
      ctx.shape(reachLayer, "line", { x1: 60, y1: 112, x2: 580, y2: 112, stroke: "var(--civ-svg-ink)", "stroke-width": 2.5 });
      const hx = 70 + ((peakQ - 260) / 690) * 200;
      ctx.shape(reachLayer, "line", { x1: 70, y1: 52, x2: 270, y2: 52, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(qHandle, hx, 52);

      const map = EC.axes(ctx, axesLayer, { x: 58, y: 136, w: 540, h: 222 }, { x: [0, 70], y: [0, 1000] }, { xLabel: "Time Steps", yLabel: "Discharge Q (m³/s)" });
      if (inHist.length > 1) {
        const ptsIn = inHist.map((v, i) => [map.toSvgX(i), map.toSvgY(v)]);
        const ptsOut = outHist.map((v, i) => [map.toSvgX(i), map.toSvgY(v)]);
        ctx.shape(plotLayer, "path", { d: pathFromPoints(ptsIn), fill: "none", stroke: "var(--civ-svg-blue)", "stroke-width": 2.8 });
        ctx.shape(plotLayer, "path", { d: pathFromPoints(ptsOut), fill: "none", stroke: "var(--civ-svg-green)", "stroke-width": 3 });
      }

      const outNow = Q[nCells - 1];
      const maxOut = outHist.length ? Math.max(...outHist) : outNow;
      addReadout(ctx, [
        ["Inflow Peak Q_in", `${peakQ} m³/s (n=${manningN})`],
        ["Downstream Peak", `${maxOut.toFixed(0)} m³/s`, "var(--civ-svg-green)"],
        ["Attenuation", `${Math.max(0, ((1 - maxOut / peakQ) * 100)).toFixed(0)}%`],
      ]);
      ctx.status(`🌊 Flood wave diffuses & lags downstream · Rougher bed n=${manningN} slows & attenuates peak!`, "good");
    }

    let raf = 0;
    const loop = () => {
      if (running) {
        stepFlood();
        renderStatic();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    ctx.onCleanup(() => cancelAnimationFrame(raf));

    const pulseBtn = ctx.btn("▶ Launch Flood Pulse", () => {
      tHr = 0;
      Q.fill(80);
      inHist.length = 0;
      outHist.length = 0;
      running = true;
      ctx.sfx.whoosh();
      renderStatic();
    }, { primary: true });
    const roughBtn = ctx.btn("Roughness n: 0.035", () => {
      manningN = manningN < 0.045 ? 0.055 : 0.025;
      roughBtn.textContent = `Roughness n: ${manningN.toFixed(3)}`;
      ctx.sfx.pop();
    });
    ctrlRow(ctx, [pulseBtn, roughBtn]);
    // Pre-seed a short trace
    for (let k = 0; k < 18; k++) stepFlood();
    renderStatic();
  }

  // 5.8: Greenshields & LWR Freeway Traffic Waves (Canvas)
  function mountGreenshieldsLWR(ctx) {
    const W = 640, H = 400;
    const wrap = ctx.E("div", { class: "civ-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: W, height: H });
    const svg = ctx.svg("LWR macroscopic traffic conservation PDE and Greenshields shockwaves", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const g2d = canvas.getContext("2d");
    const NX = 72;
    const NT = 64;
    let kCell = new Float64Array(NX).fill(0.32); // normalized density k/kj in [0..1]
    const history = [];
    let bottleneckPct = 45; // % capacity remaining at x = 0.65 (25 .. 100%)
    let running = true;

    // Greenshields flux q(rho) = rho * (1 - rho) * capFactor(x)
    const flux = (rho, cap = 1.0) => cap * rho * (1 - rho);

    const bnHandle = ctx.handle(svg, 416, 110, {
      color: "#be123c",
      r: 12,
      hitR: 25,
      label: "🚧",
      pulse: true,
      attrs: { "aria-label": "Drag freeway bottleneck capacity" },
      onDrag: {
        onMove(_x, y) {
          bottleneckPct = Math.round(clamp(((y - 40) / 140) * 75 + 25, 25, 100));
          renderOverlay();
        },
      },
    });

    function stepLWR() {
      const next = new Float64Array(NX);
      const bnIdx = Math.floor(NX * 0.65);
      const dtDx = 0.45;
      for (let i = 0; i < NX; i++) {
        const capL = Math.abs(i - 1 - bnIdx) <= 2 ? bottleneckPct / 100 : 1.0;
        const capM = Math.abs(i - bnIdx) <= 2 ? bottleneckPct / 100 : 1.0;
        const capR = Math.abs(i + 1 - bnIdx) <= 2 ? bottleneckPct / 100 : 1.0;
        const kL = i === 0 ? 0.34 : kCell[i - 1];
        const kM = kCell[i];
        const kR = i === NX - 1 ? 0.28 : kCell[i + 1];

        // Godunov / Rusanov monotone flux for concave q(k)
        const godunov = (a, b, cA, cB) => {
          if (a <= b) return Math.min(flux(a, cA), flux(b, cB));
          const mid = 0.5;
          if (a >= mid && b <= mid) return Math.min(cA, cB) * 0.25;
          return Math.max(flux(a, cA), flux(b, cB));
        };
        const fL = godunov(kL, kM, capL, capM);
        const fR = godunov(kM, kR, capM, capR);
        next[i] = clamp(kM - dtDx * (fR - fL), 0.02, 0.98);
      }
      kCell = next;
      history.push(new Float64Array(kCell));
      if (history.length > NT) history.shift();
    }

    function drawCanvas() {
      if (!g2d) return;
      g2d.clearRect(0, 0, W, H);
      const x0 = 48, y0 = 112, pw = 544, ph = 246;
      const cw = pw / NX, ch = ph / NT;

      for (let t = 0; t < history.length; t++) {
        const row = history[t];
        const py = y0 + ph - (t + 1) * ch;
        for (let i = 0; i < NX; i++) {
          const rho = row[i];
          const rC = Math.round(lerp(22, 225, rho));
          const gC = Math.round(lerp(163, 45, rho));
          const bC = Math.round(lerp(95, 68, rho));
          g2d.fillStyle = `rgb(${rC},${gC},${bC})`;
          g2d.fillRect(x0 + i * cw, py, Math.ceil(cw), Math.ceil(ch));
        }
      }
    }

    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function renderOverlay() {
      drawCanvas();
      labelLayer.replaceChildren();
      ctx.shape(labelLayer, "rect", { x: 48, y: 112, width: 544, height: 246, fill: "none", stroke: "var(--civ-svg-ink)", "stroke-width": 2 });
      ctx.shape(labelLayer, "line", { x1: 48 + 0.65 * 544, y1: 112, x2: 48 + 0.65 * 544, y2: 358, stroke: "#ffffff", "stroke-width": 2, "stroke-dasharray": "6 4" });
      callout(ctx, labelLayer, 320, 34, `LWR Space-Time Density (x, t) · Bottleneck Capacity = ${bottleneckPct}%`, { fontSize: 12 });
      const hy = 40 + ((bottleneckPct - 25) / 75) * 140;
      moveHandle(bnHandle, 48 + 0.65 * 544, hy);

      const jamCount = kCell.filter((v) => v > 0.6).length;
      const shockSpeed = bottleneckPct < 70 ? -Math.round((100 - bottleneckPct) * 0.35) : 0;
      addReadout(ctx, [
        ["Bottleneck Cap", `${bottleneckPct}%`, bottleneckPct < 65 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
        ["Queue Length", `${(jamCount / NX * 100).toFixed(0)}% of freeway`],
        ["Shockwave w", `${shockSpeed} km/h ${shockSpeed < 0 ? "(Backward!)" : "(Clear)"}`],
      ]);
      ctx.status(bottleneckPct < 65 ? `🚦 Bottleneck triggers backward red jam wave at w = ${shockSpeed} km/h!` : "🚗 Open lanes! Traffic shockwave dissolves smoothly!", bottleneckPct < 65 ? "warn" : "good");
    }

    let raf = 0;
    const loop = () => {
      if (running) {
        for (let s = 0; s < 2; s++) stepLWR();
        renderOverlay();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    ctx.onCleanup(() => cancelAnimationFrame(raf));

    const openBtn = ctx.btn("Clear Lanes (100%)", () => {
      bottleneckPct = 100;
      ctx.sfx.chime();
      renderOverlay();
    }, { primary: true });
    const crashBtn = ctx.btn("Lane Closure (35%)", () => {
      bottleneckPct = 35;
      ctx.sfx.boing();
      renderOverlay();
    });
    ctrlRow(ctx, [openBtn, crashBtn]);
    for (let k = 0; k < 24; k++) stepLWR();
    renderOverlay();
  }

  const chapters = [
    {
      id: "seismic-isolation",
      tier: "ms",
      icon: "🌋",
      title: "Seismic Isolation & TMD",
      prompt: "Trigger an earthquake and toggle Base Isolation + Rooftop TMD to protect the 5-story tower!",
      speech: {
        en: "Trigger the earthquake and switch on base isolators and a rooftop pendulum damper to cut floor sway!",
        fr: "Déclenche le séisme et active l’isolation parasismique et l’amortisseur de toit !",
        zh: "触发地震波，切换基础隔震支座与屋顶调谐质量阻尼器，对比楼层层间位移！",
        yue: "觸發地震波，切換基礎隔震支座同天台阻尼器，睇下點樣減低樓層搖晃！",
      },
      biggerIdea: {
        summary: "Elastomeric base isolators decouple the building from high-frequency ground shaking, shifting its fundamental period away from peak seismic energy while keeping upper stories rigid.",
        formula: "M x'' + C x' + K x = −M · 1 · ü_g(t)",
        note: "Integrates a real 6-DOF shear-building + base + TMD system under synthetic P-wave and S-wave shaking.",
      },
      mount: (ctx) => mountSeismicIsolation(wrapCtx(ctx)),
    },
    {
      id: "pushover-plastic-hinge",
      tier: "ms",
      icon: "📈",
      title: "Pushover Plastic Hinge Curve",
      prompt: "Drag roof pushover drift Δ_roof to form yielding plastic hinges and trace base shear V_b!",
      speech: {
        en: "Push the frame sideways to watch plastic hinges yield and trace the nonlinear pushover capacity curve!",
        fr: "Pousse le portique latéralement pour former des rotules plastiques et tracer la courbe pushover !",
        zh: "横向推动框架观察塑性铰逐次屈服，绘制结构非线性推覆能力曲线！",
        yue: "橫向推框架觀察塑性鉸逐個屈服，畫出結構非線性推覆能力曲線！",
      },
      biggerIdea: {
        summary: "Ductile seismic frames don't collapse when steel first yields—controlled plastic hinges form at beam ends first (strong-column weak-beam), creating a long energy-absorbing plateau!",
        formula: "V_b(Δ) nonlinear pushover vs seismic demand",
        note: "Compare Ordinary frames (early brittle drop) vs Special Ductile frames with confined joints.",
      },
      mount: (ctx) => mountPushoverHinge(wrapCtx(ctx)),
    },
    {
      id: "soil-liquefaction",
      tier: "ms",
      icon: "💧",
      title: "Soil Liquefaction (Canvas)",
      prompt: "Trigger seismic shaking cycles to watch pore-pressure contours spike on the live canvas!",
      speech: {
        en: "Shake saturated sand to watch pore water pressure destroy effective stress, then install gravel drains!",
        fr: "Secoue le sable saturé pour voir la pression interstitielle annuler la contrainte effective, puis installe des drains !",
        zh: "施加地震循环荷载让孔隙水压力升高导致砂土液化，然后安装碎石排水井恢复有效应力！",
        yue: "加地震搖晃令孔隙水壓升高導致砂土液化，再裝碎石排水井恢復有效應力！",
      },
      biggerIdea: {
        summary: "Terzaghi's effective stress σ' = σ − u governs soil friction. Cyclic shaking in undrained saturated sand spikes pore pressure u until σ' → 0 (liquefaction), dropping Bishop FS below 1.0.",
        formula: "σ' = σ − u     τ_f = c' + σ' tan(φ')     FS = Σ τ_f / Σ τ_drive",
        note: "Live canvas visualizes spatial pore-pressure ratio r_u; gravel drains relieve pressure around each column.",
      },
      mount: (ctx) => mountSoilLiquefaction(wrapCtx(ctx)),
    },
    {
      id: "cable-stayed-sag",
      tier: "ms",
      icon: "🌉",
      title: "Cable-Stayed Ernst Sag E_eq",
      prompt: "Drag stay cable tension σ and span length L to see sag shrink Ernst equivalent modulus!",
      speech: {
        en: "Increase stay cable tension and shorten span length to beat geometric sag and boost Ernst stiffness!",
        fr: "Augmente la tension du hauban pour réduire sa flèche et accroître son module équivalent d’Ernst !",
        zh: "提高斜拉索预应力并调整索长，削弱垂度效应并提高恩斯特等效弹性模量！",
        yue: "提高斜拉索預應力同調較索長，減低垂度效應並提升恩斯特等效模量！",
      },
      biggerIdea: {
        summary: "Long inclined bridge cables sag under their own weight γ. Pulling a stay tighter straightens the sag first before stretching the steel, giving a tension-dependent Ernst modulus E_eq!",
        formula: "E_eq = E / (1 + (γ² L² E) / (12 σ³))",
        note: "Because σ³ sits in the denominator, doubling cable stress cuts geometric sag softening by 8×!",
      },
      mount: (ctx) => mountCableStayedSag(wrapCtx(ctx)),
    },
    {
      id: "composite-shear-studs",
      tier: "ms",
      icon: "🔩",
      title: "Composite Steel-Concrete Studs",
      prompt: "Drag shear stud count N_s along the beam to switch from slippy non-composite to full composite!",
      speech: {
        en: "Add headed shear studs along the steel flange to stop slab slip and more than double beam stiffness!",
        fr: "Ajoute des goujons connecteurs pour bloquer le glissement dalle-poutre et doubler la rigidité !",
        zh: "沿钢梁上翼缘增加抗剪栓钉数量，消除滑移实现钢混完全组合作用！",
        yue: "沿鋼樑加裝抗剪栓釘，鎖住混凝土板滑移令整體剛度倍增！",
      },
      biggerIdea: {
        summary: "Without shear connectors, a concrete deck slides independently over a steel I-beam. Welded shear studs lock horizontal shear flow so concrete takes compression and steel takes tension!",
        formula: "I_comp ≫ I_steel + I_slab",
        note: "Partial composite design interpolates stiffness using degree of shear connection η = N_s / N_req.",
      },
      mount: (ctx) => mountCompositeStuds(wrapCtx(ctx)),
    },
    {
      id: "structural-fem",
      tier: "ms",
      icon: "📐",
      title: "Structural FEM & M(x)",
      prompt: "Drag the girder load and switch support pins (Fixed / Pin / Roller) to solve [K]u = f!",
      speech: {
        en: "Move the load and change support boundary conditions to solve the frame stiffness matrix and bending moments!",
        fr: "Déplace la charge et change les appuis pour résoudre la matrice de rigidité et tracer les moments fléchissants !",
        zh: "移动荷载并切换支座约束，求解框架刚度矩阵并绘制弯矩图与剪力图！",
        yue: "郁動荷載同轉支座約束，解框架剛度矩陣再畫剪力同彎矩圖！",
      },
      biggerIdea: {
        summary: "Each frame member contributes a 6×6 Euler-Bernoulli stiffness matrix [k] rotated into global coordinates. Assembling [K]u = f yields nodal deflections and exact internal V(x) and M(x).",
        formula: "[K] u = f     M(x) = E I v''(x)     V(x) = −dM/dx",
        note: "Switching base supports from Pin to Fixed prevents column-base rotation, cutting girder moment!",
      },
      mount: (ctx) => mountStructuralFem(wrapCtx(ctx)),
    },
    {
      id: "saint-venant-flood-routing",
      tier: "ms",
      icon: "🌊",
      title: "Unsteady Saint-Venant Flood",
      prompt: "Launch an upstream hydrograph pulse and watch flood wave attenuation downstream!",
      speech: {
        en: "Launch a river flood pulse and tune bed roughness to watch the downstream hydrograph lag and flatten!",
        fr: "Lance une crue en amont et ajuste la rugosité du lit pour observer l’amortissement en aval !",
        zh: "释放上游洪水过程线并调节河床糙率，观察圣维南洪水波的坦化与滞后！",
        yue: "放出一道上游洪水波再調較河床糙率，睇下聖維南洪水波點樣坦化同滯後！",
      },
      biggerIdea: {
        summary: "As a flood pulse travels down a river channel, floodplain storage and bed friction diffuse the sharp hydrograph peak downward while delaying arrival time downstream!",
        formula: "∂A/∂t + ∂Q/∂x = 0,   ∂Q/∂t + ∂(Q²/A)/∂x + gA(∂y/∂x − S₀ + S_f) = 0",
        note: "Floodplain wetlands act like natural sponges that increase effective attenuation.",
      },
      mount: (ctx) => mountSaintVenantFlood(wrapCtx(ctx)),
    },
    {
      id: "greenshields-lwr-waves",
      tier: "ms",
      icon: "🚦",
      title: "Greenshields & LWR Waves (Canvas)",
      prompt: "Drag bottleneck lane closure to watch backward traffic shockwaves on the (x, t) canvas!",
      speech: {
        en: "Pinch the freeway bottleneck and watch red congestion shockwaves crawl backward across the space-time canvas!",
        fr: "Rétrécis le goulot d’étranglement et observe l’onde de choc de congestion reculer sur le diagramme (x, t) !",
        zh: "拉低高速公路瓶颈通行能力，在时空密度画布上观察向后传播的LWR交通激波！",
        yue: "收窄高速公路樽頸通行量，喺時空密度畫布上睇到向後傳播嘅交通激波！",
      },
      biggerIdea: {
        summary: "Lighthill-Whitham-Richards (LWR) theory treats highway cars like a compressible fluid obeying ∂k/∂t + ∂q(k)/∂x = 0. When a lane closes, a sharp density shock marches upstream against traffic!",
        formula: "∂k/∂t + ∂q(k)/∂x = 0,   q(k) = v_f k (1 − k/k_j)",
        note: "Solved live on canvas with a monotone Godunov finite-volume scheme.",
      },
      mount: (ctx) => mountGreenshieldsLWR(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("civil", "u5-seismic-fem-trafficwaves", chapters);
  }
})();
