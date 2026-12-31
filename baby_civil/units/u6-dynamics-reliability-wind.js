/* Unit 6 (MS/PhD): Den Hartog TMD, SSI, Arch Shells, Reliability Pareto, Creep/ASR, Biot, Wind & PSHA (8 chapters). */
(() => {
  const S = window.StemStudio;
  const EC = window.StemEngines?.common;
  const K = window.BabyCivilKit;
  const { clamp, lerp, safeDiv, fmt, normCdf, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, makeClip, drawArrow, callout } = K;

  // 6.1: Tuned Mass Damper (TMD) Den Hartog Tuning
  function mountTmdDenHartog(ctx) {
    const svg = ctx.svg("Den Hartog tuned mass damper frequency response curve", "0 0 640 400");
    ctx.stage.append(svg);

    const mu = 0.05; // mass ratio m_d / m_s
    let fRatio = 0.88; // w_d / w_s (0.75 .. 1.15)
    let zetaD = 0.06; // 0.01 .. 0.30

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const clipUrl = makeClip(ctx, svg, "tmd-frf-clip", 58, 34, 540, 256, 4);
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function frfAmp(g, f, z) {
      // Undamped primary structure + damped TMD magnification |X_s / X_st|
      const a = f * f - g * g;
      const b = 2 * z * f * g;
      const c1 = (1 - g * g) * (f * f - g * g) - mu * f * f * g * g;
      const c2 = 2 * z * f * g * (1 - (1 + mu) * g * g);
      const num = Math.hypot(a, b);
      const den = Math.max(1e-4, Math.hypot(c1, c2));
      return clamp(num / den, 0, 14.5);
    }

    const fHandle = ctx.handle(svg, 240, 322, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "f",
      pulse: true,
      attrs: { "aria-label": "Drag TMD frequency ratio f" },
      onDrag: {
        onMove(x) {
          fRatio = clamp(((x - 80) / 210) * 0.4 + 0.75, 0.75, 1.15);
          render();
        },
      },
    });
    const zHandle = ctx.handle(svg, 460, 322, {
      color: "#6d28d9",
      r: 12,
      hitR: 25,
      label: "ζ",
      attrs: { "aria-label": "Drag TMD damping ratio zeta" },
      onDrag: {
        onMove(x) {
          zetaD = clamp(((x - 360) / 210) * 0.29 + 0.01, 0.01, 0.30);
          render();
        },
      },
    });

    function render() {
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      const map = EC.axes(ctx, axesLayer, { x: 58, y: 34, w: 540, h: 256 }, { x: [0.5, 1.5], y: [0, 15] }, { xLabel: "Forcing Ratio g = ω / ω_s", yLabel: "|H(g)|" });
      const pts = [];
      let peakH = 0;
      for (let i = 0; i <= 120; i++) {
        const g = lerp(0.5, 1.5, i / 120);
        const h = frfAmp(g, fRatio, zetaD);
        if (h > peakH) peakH = h;
        pts.push([map.toSvgX(g), map.toSvgY(h)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--civ-svg-blue)", "stroke-width": 3.2, "clip-path": clipUrl });

      const fOpt = 1 / (1 + mu);
      const zOpt = Math.sqrt((3 * mu) / (8 * (1 + mu)));
      const hOpt = Math.sqrt(1 + 2 / mu); // Den Hartog theoretical optimal peak ≈ 6.4

      ctx.shape(plotLayer, "line", { x1: 58, y1: map.toSvgY(hOpt), x2: 598, y2: map.toSvgY(hOpt), stroke: "var(--civ-svg-green)", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
      callout(ctx, plotLayer, 490, map.toSvgY(hOpt) - 18, `Den Hartog Min = ${hOpt.toFixed(2)}`, { fontSize: 11, color: "var(--civ-svg-green)" });

      // Slider tracks at bottom
      ctx.shape(plotLayer, "line", { x1: 80, y1: 336, x2: 290, y2: 336, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(plotLayer, "line", { x1: 360, y1: 336, x2: 570, y2: 336, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      callout(ctx, plotLayer, 185, 362, `Freq Ratio f = ${fRatio.toFixed(3)}`, { fontSize: 11 });
      callout(ctx, plotLayer, 465, 362, `Damping ζ_d = ${zetaD.toFixed(3)}`, { fontSize: 11 });

      moveHandle(fHandle, 80 + ((fRatio - 0.75) / 0.4) * 210, 336);
      moveHandle(zHandle, 360 + ((zetaD - 0.01) / 0.29) * 210, 336);

      const tuned = Math.abs(fRatio - fOpt) < 0.025 && Math.abs(zetaD - zOpt) < 0.03;
      addReadout(ctx, [
        ["Mass Ratio μ", `${mu.toFixed(2)} (5% Roof Mass)`],
        ["f / f_opt", `${fRatio.toFixed(3)} / ${fOpt.toFixed(3)}`],
        ["ζ_d / ζ_opt", `${zetaD.toFixed(3)} / ${zOpt.toFixed(3)}`],
        ["Peak |H(g)|", peakH.toFixed(2), peakH <= hOpt + 0.6 ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
      ]);
      ctx.status(tuned ? `🎛️ Den Hartog Equal-Peak Optimal! Peak |H| = ${peakH.toFixed(2)}!` : "Tune f* = 1/(1+μ) ≈ 0.952 & ζ* ≈ 0.134 to equalize twin resonance peaks!", tuned ? "good" : "warn");
    }

    const optBtn = ctx.btn("Snap Den Hartog Optimal", () => {
      fRatio = 1 / (1 + mu);
      zetaD = Math.sqrt((3 * mu) / (8 * (1 + mu)));
      ctx.sfx.win();
      render();
    }, { primary: true });
    ctrlRow(ctx, [optBtn]);
    render();
  }

  // 6.2: Soil-Structure Interaction (SSI) Impedance
  function mountSsiImpedance(ctx) {
    const svg = ctx.svg("Soil-structure interaction period lengthening and design spectrum", "0 0 640 400");
    ctx.stage.append(svg);

    let Vs = 180; // m/s shear-wave velocity (70 .. 600)
    const T_fixed = 0.45; // s

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const fndLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const vsHandle = ctx.handle(svg, 150, 326, {
      color: "#9a4708",
      r: 12,
      hitR: 25,
      label: "Vs",
      pulse: true,
      attrs: { "aria-label": "Drag soil shear-wave velocity Vs" },
      onDrag: {
        onMove(x) {
          Vs = Math.round(clamp(((x - 60) / 200) * 530 + 70, 70, 600));
          render();
        },
      },
    });

    function saSpectrum(T, siteMult) {
      const T0 = 0.15, Ts = 0.65;
      const peak = 1.0 * siteMult;
      if (T < T0) return peak * (0.4 + 0.6 * (T / T0));
      if (T <= Ts) return peak;
      return (peak * Ts) / T;
    }

    function render() {
      fndLayer.replaceChildren();
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      // SSI period lengthening: T_tilde / T_fixed = sqrt(1 + (300/Vs)^2 * 0.25)
      const stiffRatio = Math.pow(240 / Vs, 2);
      const T_ssi = T_fixed * Math.sqrt(1 + 0.45 * stiffRatio);
      const zetaRad = clamp(0.05 + 0.14 * Math.min(1.5, stiffRatio * 0.5), 0.05, 0.24);
      const dampFactor = Math.sqrt(0.1 / (0.05 + zetaRad)); // ASCE damping reduction
      const siteMult = Vs < 180 ? 1.35 : Vs < 360 ? 1.15 : 0.95;

      const Sa_fix = saSpectrum(T_fixed, siteMult);
      const Sa_ssi = saSpectrum(T_ssi, siteMult) * dampFactor;

      // Left visual: Building rocking on soil springs
      const rockDeg = clamp(stiffRatio * 1.4, 0.2, 6);
      ctx.shape(fndLayer, "rect", { x: 46, y: 266, width: 220, height: 42, rx: 6, fill: "var(--civ-svg-soil)", opacity: 0.65 });
      ctx.shape(fndLayer, "rect", {
        x: 110,
        y: 110,
        width: 92,
        height: 152,
        rx: 6,
        fill: "var(--civ-svg-blue)",
        stroke: "#0f172a",
        "stroke-width": 2.2,
        transform: `rotate(${rockDeg.toFixed(1)} 156 266)`,
      });
      ctx.shape(fndLayer, "line", { x1: 60, y1: 336, x2: 260, y2: 336, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      callout(ctx, fndLayer, 156, 62, `V_s = ${Vs} m/s`, { fontSize: 12.5 });

      const map = EC.axes(ctx, axesLayer, { x: 308, y: 46, w: 292, h: 294 }, { x: [0, 2.0], y: [0, 1.5] }, { xLabel: "Period T (s)", yLabel: "S_a (g)" });
      const pts = [];
      for (let t = 0.02; t <= 2.0; t += 0.04) pts.push([map.toSvgX(t), map.toSvgY(saSpectrum(t, siteMult))]);
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--civ-svg-amber)", "stroke-width": 3 });

      ctx.shape(plotLayer, "circle", { cx: map.toSvgX(T_fixed), cy: map.toSvgY(Sa_fix), r: 6.5, fill: "var(--civ-svg-coral)", stroke: "#ffffff", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "circle", { cx: map.toSvgX(T_ssi), cy: map.toSvgY(Sa_ssi), r: 7.5, fill: "var(--civ-svg-green)", stroke: "#ffffff", "stroke-width": 2 });
      callout(ctx, plotLayer, map.toSvgX(T_ssi) + 28, map.toSvgY(Sa_ssi) - 24, `T̃ = ${T_ssi.toFixed(2)} s`, { fontSize: 11, color: "var(--civ-svg-green)" });

      moveHandle(vsHandle, 60 + ((Vs - 70) / 530) * 200, 336);

      addReadout(ctx, [
        ["Soil Velocity V_s", `${Vs} m/s (${Vs < 180 ? "Soft Clay" : Vs < 360 ? "Stiff Soil" : "Rock"})`],
        ["Period T → T̃", `${T_fixed.toFixed(2)} s → ${T_ssi.toFixed(2)} s`],
        ["Effective Damping", `${(zetaRad * 100).toFixed(1)}%`],
        ["Spectral S_a", `${Sa_ssi.toFixed(2)}g (Fixed ${Sa_fix.toFixed(2)}g)`, Sa_ssi < Sa_fix ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
      ]);
      ctx.status(`🏛️ Flexible soil lengthens T̃ to ${T_ssi.toFixed(2)} s & adds radiation damping!`, "good");
    }

    const rockBtn = ctx.btn("Rock Site (500 m/s)", () => { Vs = 500; ctx.sfx.pop(); render(); });
    const clayBtn = ctx.btn("Soft Clay (110 m/s)", () => { Vs = 110; ctx.sfx.pop(); render(); }, { primary: true });
    ctrlRow(ctx, [clayBtn, rockBtn]);
    render();
  }

  // 6.3: Arch-Dam Shell Membrane vs Bending
  function mountArchDamShell(ctx) {
    const svg = ctx.svg("Double-curvature arch dam membrane thrust vs cantilever bending", "0 0 640 400");
    ctx.stage.append(svg);

    let archDeg = 96; // 30 .. 130 deg central angle
    let thickRatio = 0.12; // t/H (0.04 .. 0.25)

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const planLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const barLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const angHandle = ctx.handle(svg, 210, 120, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag canyon arch angle" },
      onDrag: {
        onMove(_x, y) {
          archDeg = Math.round(clamp((210 - y) * 1.1 + 30, 30, 130));
          render();
        },
      },
    });
    const tHandle = ctx.handle(svg, 460, 316, {
      color: "#9a4708",
      r: 12,
      hitR: 25,
      label: "t",
      attrs: { "aria-label": "Drag concrete shell thickness ratio" },
      onDrag: {
        onMove(x) {
          thickRatio = clamp(((x - 360) / 210) * 0.21 + 0.04, 0.04, 0.25);
          render();
        },
      },
    });

    function render() {
      planLayer.replaceChildren();
      barLayer.replaceChildren();

      const spanW = 220;
      const halfRad = ((archDeg / 2) * Math.PI) / 180;
      const R = (spanW / 2) / Math.max(0.2, Math.sin(halfRad));
      const cy = 220 + R * Math.cos(halfRad);
      const cx = 175;
      const crownY = cy - R;

      // Canyon rock walls + reservoir water in plan view
      ctx.shape(planLayer, "rect", { x: 40, y: 120, width: 42, height: 180, rx: 6, fill: "var(--civ-svg-slate)" });
      ctx.shape(planLayer, "rect", { x: 268, y: 120, width: 42, height: 180, rx: 6, fill: "var(--civ-svg-slate)" });

      // Arch rib
      const pts = [];
      for (let i = 0; i <= 24; i++) {
        const a = lerp(-halfRad, halfRad, i / 24);
        pts.push([cx + R * Math.sin(a), cy - R * Math.cos(a)]);
      }
      ctx.shape(planLayer, "path", {
        d: pathFromPoints(pts),
        fill: "none",
        stroke: "var(--civ-svg-concrete-stroke)",
        "stroke-width": clamp(thickRatio * 90, 6, 22),
        "stroke-linecap": "round",
      });
      callout(ctx, planLayer, cx, 56, `Plan Arch Angle 2θ = ${archDeg}°`, { fontSize: 12 });

      // Membrane share vs Cantilever bending share
      const membraneShare = clamp((Math.sin(halfRad) * 0.85) / (1 + 2.5 * thickRatio), 0.18, 0.92);
      const bendShare = 1 - membraneShare;
      const pWater = 1.0; // normalized hydrostatic load
      const hoopForce = (pWater * R) / 110;

      // Right bar chart
      ctx.shape(barLayer, "rect", { x: 344, y: 44, width: 252, height: 244, rx: 14, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-panel-stroke)" });
      ctx.shape(barLayer, "text", { x: 470, y: 70, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Shell Load Sharing");
      const hMem = membraneShare * 150, hBend = bendShare * 150;
      ctx.shape(barLayer, "rect", { x: 386, y: 242 - hMem, width: 62, height: hMem, rx: 6, fill: "var(--civ-svg-blue)" });
      ctx.shape(barLayer, "rect", { x: 492, y: 242 - hBend, width: 62, height: hBend, rx: 6, fill: "var(--civ-svg-amber)" });
      ctx.shape(barLayer, "text", { x: 417, y: 264, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, `Arch ${Math.round(membraneShare * 100)}%`);
      ctx.shape(barLayer, "text", { x: 523, y: 264, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, `Bend ${Math.round(bendShare * 100)}%`);

      ctx.shape(barLayer, "line", { x1: 360, y1: 326, x2: 570, y2: 326, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      callout(ctx, barLayer, 465, 354, `Thickness t/H = ${thickRatio.toFixed(2)}`, { fontSize: 11 });

      moveHandle(angHandle, cx, clamp(crownY, 80, 210));
      moveHandle(tHandle, 360 + ((thickRatio - 0.04) / 0.21) * 210, 326);

      addReadout(ctx, [
        ["Arch Angle 2θ", `${archDeg}° (t/H=${thickRatio.toFixed(2)})`],
        ["Membrane Hoop N_θ", `${Math.round(membraneShare * 100)}% (Rel. Thrust ${hoopForce.toFixed(2)})`, "var(--civ-svg-blue)"],
        ["Cantilever Bending", `${Math.round(bendShare * 100)}%`, "var(--civ-svg-amber)"],
      ]);
      ctx.status(`🏞️ Thin curved shell (2θ≈100°) carries ${Math.round(membraneShare * 100)}% of water load via arch hoop compression!`, "good");
    }

    const thinBtn = ctx.btn("Thin Arch (2θ=110°)", () => {
      archDeg = 110;
      thickRatio = 0.07;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [thinBtn]);
    render();
  }

  // 6.4 (Preserved): Reliability Index & Carbon Pareto Frontier
  function mountReliabilityPareto(ctx) {
    const svg = ctx.svg("Structural reliability index and carbon Pareto frontier", "0 0 640 400");
    ctx.stage.append(svg);

    let muR = 320;
    let highHazard = false;
    let lowCarbon = false;

    ctx.shape(svg, "rect", { x: 20, y: 22, width: 298, height: 356, rx: 14, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "text", { x: 169, y: 46, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Load (S) vs Resistance (R)");
    const ox1 = 40, oy1 = 330, pw1 = 258, ph1 = 225;
    ctx.shape(svg, "line", { x1: ox1, y1: oy1, x2: ox1 + pw1, y2: oy1, stroke: "var(--civ-svg-ink)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: ox1 + pw1 / 2, y: 356, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, "Stress / Capacity (MPa)");

    const sPath = ctx.shape(svg, "path", { fill: "var(--civ-svg-coral-soft)", stroke: "var(--civ-svg-coral)", "stroke-width": 2.5 });
    const rPath = ctx.shape(svg, "path", { fill: "var(--civ-svg-blue-soft)", stroke: "var(--civ-svg-blue)", "stroke-width": 2.5 });
    const pfFill = ctx.shape(svg, "path", { fill: "var(--civ-svg-violet)", "fill-opacity": 0.45 });

    ctx.shape(svg, "rect", { x: 330, y: 22, width: 290, height: 356, rx: 14, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "text", { x: 475, y: 46, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Carbon vs Risk Pareto");
    const ox2 = 376, oy2 = 330, pw2 = 222, ph2 = 235;
    ctx.shape(svg, "line", { x1: ox2, y1: oy2, x2: ox2 + pw2, y2: oy2, stroke: "var(--civ-svg-ink)", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: ox2, y1: oy2, x2: ox2, y2: oy2 - ph2, stroke: "var(--civ-svg-ink)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: ox2 + pw2 / 2, y: 356, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, "Reliability Index β (Safer →)");
    ctx.shape(svg, "text", { x: 348, y: oy2 - ph2 / 2, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, transform: `rotate(-90 348 ${oy2 - ph2 / 2})` }, "Embodied Carbon (tCO₂)");

    const paretoCurve = ctx.shape(svg, "path", { fill: "none", stroke: "var(--civ-svg-green)", "stroke-width": 3, "stroke-dasharray": "6 4" });
    const codeLine = ctx.shape(svg, "line", { y1: oy2 - ph2, y2: oy2, stroke: "var(--civ-svg-amber)", "stroke-width": 2, "stroke-dasharray": "4 4" });
    const designDot = ctx.shape(svg, "circle", { r: 8, fill: "#0369a1", stroke: "#ffffff", "stroke-width": 2.5 });

    const capHandle = ctx.handle(svg, 180, 120, {
      color: "#0369a1",
      r: 12,
      hitR: 26,
      label: "μR",
      pulse: true,
      attrs: { "aria-label": "Drag mean resistance capacity" },
      onDrag: {
        onMove(x) {
          muR = Math.round(clamp(((x - ox1) / pw1) * 460 + 40, 200, 460));
          render();
        },
      },
    });

    function gauss(x, mu, sig) {
      return Math.exp(-0.5 * Math.pow((x - mu) / sig, 2)) / (sig * Math.sqrt(2 * Math.PI));
    }

    function calcMetrics(cap) {
      const muS = highHazard ? 215 : 175;
      const sigS = highHazard ? 36 : 24;
      const sigR = 26;
      const beta = (cap - muS) / Math.hypot(sigR, sigS);
      const pf = normCdf(-beta);
      const carbBase = 120 + Math.pow((cap - 160) / 14, 1.55) * 4.5;
      const carbon = carbBase * (lowCarbon ? 0.68 : 1.0);
      return { muS, sigS, sigR, beta, pf, carbon };
    }

    function render() {
      const { muS, sigS, sigR, beta, pf, carbon } = calcMetrics(muR);
      const xMin = 40, xMax = 500;
      const toX1 = (val) => ox1 + ((val - xMin) / (xMax - xMin)) * pw1;
      const toY1 = (pdf) => oy1 - clamp(pdf * 11500, 0, ph1);

      let dS = `M ${ox1} ${oy1}`, dR = `M ${ox1} ${oy1}`, dOv = `M ${ox1} ${oy1}`;
      for (let i = 0; i <= 90; i++) {
        const xVal = lerp(xMin, xMax, i / 90);
        const px = toX1(xVal).toFixed(1);
        const pS = gauss(xVal, muS, sigS);
        const pR = gauss(xVal, muR, sigR);
        dS += ` L ${px} ${toY1(pS).toFixed(1)}`;
        dR += ` L ${px} ${toY1(pR).toFixed(1)}`;
        dOv += ` L ${px} ${toY1(Math.min(pS, pR)).toFixed(1)}`;
      }
      sPath.setAttribute("d", `${dS} L ${ox1 + pw1} ${oy1} Z`);
      rPath.setAttribute("d", `${dR} L ${ox1 + pw1} ${oy1} Z`);
      pfFill.setAttribute("d", `${dOv} L ${ox1 + pw1} ${oy1} Z`);

      moveHandle(capHandle, toX1(muR), toY1(gauss(muR, muR, sigR)));

      const bToX = (b) => ox2 + clamp(((b - 0.5) / 5.5) * pw2, 0, pw2);
      const cToY = (c) => oy2 - clamp(((c - 80) / 420) * ph2, 0, ph2);

      let dPar = "";
      for (let i = 0; i <= 30; i++) {
        const cap = lerp(200, 460, i / 30);
        const m = calcMetrics(cap);
        dPar += `${i === 0 ? "M" : "L"} ${bToX(m.beta).toFixed(1)} ${cToY(m.carbon).toFixed(1)} `;
      }
      paretoCurve.setAttribute("d", dPar);

      const xCode = bToX(3.0);
      codeLine.setAttribute("x1", xCode);
      codeLine.setAttribute("x2", xCode);

      designDot.setAttribute("cx", bToX(beta));
      designDot.setAttribute("cy", cToY(carbon));
      const safe = beta >= 3.0;
      designDot.setAttribute("fill", safe ? "#0f6e56" : "#be123c");

      addReadout(ctx, [
        ["Capacity μ_R", `${muR} MPa`],
        ["Reliability β", `${beta.toFixed(2)} (target ≥ 3.0)`, safe ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
        ["Fail Prob. P_f", pf < 1e-4 ? pf.toExponential(1) : `${(pf * 100).toFixed(2)}%`],
        ["Embodied CO₂", `${carbon.toFixed(0)} tCO₂`, lowCarbon ? "var(--civ-svg-green)" : "var(--civ-svg-amber)"],
      ]);
      ctx.status(safe ? `✅ Safe Code Target (β=${beta.toFixed(2)} ≥ 3.0) · ${carbon.toFixed(0)} tCO₂` : `⚠️ Below Code Safety (β=${beta.toFixed(2)} < 3.0) — increase μ_R!`, safe ? "good" : "warn");
    }

    const hazBtn = ctx.btn("Hazard: Standard", () => {
      highHazard = !highHazard;
      hazBtn.textContent = highHazard ? "Hazard: Severe" : "Hazard: Standard";
      hazBtn.classList.toggle("is-active", highHazard);
      ctx.sfx.pop();
      render();
    });
    const carbBtn = ctx.btn("Low-Carbon Mix: OFF", () => {
      lowCarbon = !lowCarbon;
      carbBtn.textContent = lowCarbon ? "Low-Carbon Mix: ON" : "Low-Carbon Mix: OFF";
      carbBtn.classList.toggle("is-active", lowCarbon);
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [carbBtn, hazBtn]);
    render();
  }

  // 6.5: Concrete Creep, Shrinkage & ASR Chemo-Mechanics
  function mountConcreteCreepAsr(ctx) {
    const svg = ctx.svg("Concrete creep, drying shrinkage, and ASR expansion over time", "0 0 640 400");
    ctx.stage.append(svg);

    let ageDays = 730; // 10 .. 3650 days
    let rhPct = 55; // 35 .. 95 %
    let asrActive = false;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const timeHandle = ctx.handle(svg, 240, 140, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag concrete structural age t" },
      onDrag: {
        onMove(x) {
          ageDays = Math.round(clamp(((x - 58) / 536) * 3640 + 10, 10, 3650));
          render();
        },
      },
    });
    const rhHandle = ctx.handle(svg, 200, 336, {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "RH",
      attrs: { "aria-label": "Drag ambient relative humidity RH" },
      onDrag: {
        onMove(x) {
          rhPct = Math.round(clamp(((x - 90) / 220) * 60 + 35, 35, 95));
          render();
        },
      },
    });

    function strainsAt(t) {
      const epsElast = 320; // microstrain
      const phi = (1 + 1.8 * (1 - rhPct / 100)) * Math.pow(t / (t + 65), 0.6);
      const epsCreep = epsElast * phi;
      const epsShrink = 620 * (1 - Math.pow(rhPct / 100, 1.4)) * (t / (t + 120));
      const epsAsr = asrActive ? 1100 * (rhPct / 80) * (1 - Math.exp(-t / 900)) : 0;
      return { epsCreep, epsShrink, epsAsr, net: epsElast + epsCreep + epsShrink - epsAsr };
    }

    function render() {
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      const map = EC.axes(ctx, axesLayer, { x: 58, y: 34, w: 536, h: 256 }, { x: [0, 3650], y: [0, 1800] }, { xLabel: "Age t (days)", yLabel: "Strain (με)" });
      const ptsCr = [], ptsSh = [], ptsAsr = [];
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * 3650;
        const s = strainsAt(t);
        ptsCr.push([map.toSvgX(t), map.toSvgY(s.epsCreep)]);
        ptsSh.push([map.toSvgX(t), map.toSvgY(s.epsShrink)]);
        if (asrActive) ptsAsr.push([map.toSvgX(t), map.toSvgY(s.epsAsr)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(ptsCr), fill: "none", stroke: "var(--civ-svg-blue)", "stroke-width": 3 });
      ctx.shape(plotLayer, "path", { d: pathFromPoints(ptsSh), fill: "none", stroke: "var(--civ-svg-amber)", "stroke-width": 3 });
      if (asrActive) ctx.shape(plotLayer, "path", { d: pathFromPoints(ptsAsr), fill: "none", stroke: "var(--civ-svg-coral)", "stroke-width": 3 });

      const cur = strainsAt(ageDays);
      const px = map.toSvgX(ageDays);
      const py = map.toSvgY(cur.epsCreep);
      ctx.shape(plotLayer, "line", { x1: px, y1: 34, x2: px, y2: 290, stroke: "var(--civ-svg-muted)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });
      ctx.shape(plotLayer, "line", { x1: 90, y1: 336, x2: 310, y2: 336, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      callout(ctx, plotLayer, 200, 362, `Ambient RH = ${rhPct}%`, { fontSize: 11 });
      callout(ctx, plotLayer, 470, 344, asrActive ? "⚠️ ASR Gel Expansion Active" : "Creep (Blue) · Shrink (Amber)", { fontSize: 11, color: asrActive ? "var(--civ-svg-coral)" : "var(--civ-svg-ink)" });

      moveHandle(timeHandle, px, py);
      moveHandle(rhHandle, 90 + ((rhPct - 35) / 60) * 220, 336);

      addReadout(ctx, [
        ["Age / RH", `${(ageDays / 365).toFixed(1)} yr · RH ${rhPct}%`],
        ["Creep / Shrink", `${cur.epsCreep.toFixed(0)} / ${cur.epsShrink.toFixed(0)} με`, "var(--civ-svg-blue)"],
        ["ASR Swelling", `${cur.epsAsr.toFixed(0)} με`, asrActive ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(asrActive ? `🧪 Moisture feeds ASR gel cracking (+${cur.epsAsr.toFixed(0)} με expansion)!` : `🧪 Dry air (RH=${rhPct}%) accelerates drying shrinkage & creep!`, asrActive ? "warn" : "good");
    }

    const asrBtn = ctx.btn("ASR Gel: OFF", () => {
      asrActive = !asrActive;
      asrBtn.textContent = asrActive ? "ASR Gel: ON" : "ASR Gel: OFF";
      asrBtn.classList.toggle("is-active", asrActive);
      ctx.sfx.pop();
      render();
    }, { primary: true });
    ctrlRow(ctx, [asrBtn]);
    render();
  }

  // 6.6: Biot Coupled Poroelasticity
  function mountBiotPoroelasticity(ctx) {
    const svg = ctx.svg("Biot poroelasticity coupled skeleton strain and pore pressure diffusion", "0 0 640 400");
    ctx.stage.append(svg);

    let biotB = 0.85; // Skempton B (0.2 .. 0.98)
    let permK = 1.0; // relative permeability (0.2 .. 2.5)

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const bHandle = ctx.handle(svg, 220, 336, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "B",
      pulse: true,
      attrs: { "aria-label": "Drag Skempton coefficient B" },
      onDrag: {
        onMove(x) {
          biotB = clamp(((x - 80) / 210) * 0.78 + 0.2, 0.2, 0.98);
          render();
        },
      },
    });
    const kHandle = ctx.handle(svg, 460, 336, {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "κ",
      attrs: { "aria-label": "Drag porous permeability kappa" },
      onDrag: {
        onMove(x) {
          permK = clamp(((x - 360) / 210) * 2.3 + 0.2, 0.2, 2.5);
          render();
        },
      },
    });

    function poreHistory(t) {
      // Mandel-Cryer effect: instantaneous p0 = B, brief rise above B before diffusive decay exp(-permK * t)
      const mandelBoost = 0.24 * biotB * (Math.exp(-0.5 * permK * t) - Math.exp(-3.5 * permK * t));
      return clamp((biotB + mandelBoost) * Math.exp(-0.42 * permK * t), 0, 1.25);
    }

    function render() {
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      const map = EC.axes(ctx, axesLayer, { x: 58, y: 34, w: 536, h: 256 }, { x: [0, 6], y: [0, 1.2] }, { xLabel: "Dimensionless Time τ", yLabel: "p(τ) / Δσ" });
      const ptsP = [], ptsEps = [];
      for (let i = 0; i <= 70; i++) {
        const t = (i / 70) * 6;
        const p = poreHistory(t);
        const eps = 0.35 + 0.65 * (1 - p / Math.max(0.2, biotB));
        ptsP.push([map.toSvgX(t), map.toSvgY(p)]);
        ptsEps.push([map.toSvgX(t), map.toSvgY(clamp(eps, 0, 1.2))]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(ptsP), fill: "none", stroke: "var(--civ-svg-blue)", "stroke-width": 3.4 });
      ctx.shape(plotLayer, "path", { d: pathFromPoints(ptsEps), fill: "none", stroke: "var(--civ-svg-green)", "stroke-width": 2.8, "stroke-dasharray": "6 4" });
      callout(ctx, plotLayer, 468, 66, "Mandel-Cryer p(τ) vs Strain ε(τ)", { fontSize: 11.5 });

      ctx.shape(plotLayer, "line", { x1: 80, y1: 336, x2: 290, y2: 336, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(plotLayer, "line", { x1: 360, y1: 336, x2: 570, y2: 336, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      callout(ctx, plotLayer, 185, 362, `Skempton B = ${biotB.toFixed(2)}`, { fontSize: 11 });
      callout(ctx, plotLayer, 465, 362, `Permeability κ = ${permK.toFixed(2)}`, { fontSize: 11 });

      moveHandle(bHandle, 80 + ((biotB - 0.2) / 0.78) * 210, 336);
      moveHandle(kHandle, 360 + ((permK - 0.2) / 2.3) * 210, 336);

      const tPeak = Math.max(0, poreHistory(0.35 / permK));
      addReadout(ctx, [
        ["Undrained Jump p₀", `${(biotB * 100).toFixed(0)}% of Δσ`],
        ["Mandel-Cryer Peak", `${(tPeak * 100).toFixed(0)}% of Δσ`, "var(--civ-svg-blue)"],
        ["Drained Time τ_90", `${(5.4 / permK).toFixed(1)}`],
      ]);
      ctx.status(`💧 Coupled Biot poroelasticity: Mandel-Cryer effect briefly raises center pore pressure above B!`, "good");
    }

    const satBtn = ctx.btn("Saturated Clay (B=0.95)", () => {
      biotB = 0.95;
      permK = 0.45;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [satBtn]);
    render();
  }

  // 6.7: Wind-Tunnel Vortex-Shedding Lock-In
  function mountVortexShedding(ctx) {
    const svg = ctx.svg("Wind-tunnel Karman vortex shedding and lock-in resonance", "0 0 640 400");
    ctx.stage.append(svg);

    let windU = 22; // m/s (6 .. 45)
    let fairingsOn = false;
    let phase = 0;

    const D = 2.8, fn = 1.25;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const tunnelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const uHandle = ctx.handle(svg, 200, 150, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "U",
      pulse: true,
      attrs: { "aria-label": "Drag wind tunnel speed U" },
      onDrag: {
        onMove(x) {
          windU = clamp(((x - 320) / 260) * 39 + 6, 6, 45);
          renderFrame();
        },
      },
    });

    function lockAmp(U) {
      const St = fairingsOn ? 0.19 : 0.14;
      const fv = (St * U) / D;
      const detune = (fv - fn) / 0.18;
      const base = fairingsOn ? 0.28 : 1.0;
      return clamp(0.1 + base * Math.exp(-detune * detune), 0.08, 1.15);
    }

    function renderFrame() {
      tunnelLayer.replaceChildren();
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      const St = fairingsOn ? 0.19 : 0.14;
      const fv = (St * windU) / D;
      const U_crit = (fn * D) / St;
      const amp = lockAmp(windU);
      const locked = amp > 0.68;
      const deckDy = Math.sin(phase) * amp * 24;

      // Left: Wind-tunnel deck cross-section + shedding vortices
      ctx.shape(tunnelLayer, "rect", { x: 34, y: 40, width: 256, height: 316, rx: 14, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-panel-stroke)" });
      const dx = 104, dy = 198 + deckDy;
      if (fairingsOn) {
        ctx.shape(tunnelLayer, "polygon", { points: `${dx - 34},${dy} ${dx - 18},${dy - 11} ${dx + 18},${dy - 11} ${dx + 34},${dy} ${dx + 18},${dy + 11} ${dx - 18},${dy + 11}`, fill: "var(--civ-svg-green)", stroke: "#0f172a", "stroke-width": 2 });
      } else {
        ctx.shape(tunnelLayer, "rect", { x: dx - 28, y: dy - 13, width: 56, height: 26, rx: 3, fill: "var(--civ-svg-slate)", stroke: "#0f172a", "stroke-width": 2 });
      }
      // Alternating Karman vortices downstream
      for (let i = 0; i < 6; i++) {
        const vx = 152 + ((i * 22 + phase * 18) % 124);
        const sign = i % 2 === 0 ? -1 : 1;
        const vy = 198 + sign * (16 + amp * 12) + Math.sin(phase + i) * 5;
        ctx.shape(tunnelLayer, "circle", { cx: vx, cy: vy, r: 7, fill: "none", stroke: locked ? "var(--civ-svg-coral)" : "var(--civ-svg-blue)", "stroke-width": 2.2 });
      }
      callout(ctx, tunnelLayer, 162, 68, `f_v = ${fv.toFixed(2)} Hz vs f_n = ${fn} Hz`, { fontSize: 11.5, color: locked ? "var(--civ-svg-coral)" : "var(--civ-svg-ink)" });

      // Right: Lock-in resonance band
      const map = EC.axes(ctx, axesLayer, { x: 320, y: 46, w: 260, h: 294 }, { x: [0, 48], y: [0, 1.3] }, { xLabel: "Wind Speed U (m/s)", yLabel: "Heave Amplitude" });
      const pts = [];
      for (let u = 6; u <= 45; u += 1) pts.push([map.toSvgX(u), map.toSvgY(lockAmp(u))]);
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--civ-svg-coral)", "stroke-width": 3.2 });
      const px = map.toSvgX(windU);
      const py = map.toSvgY(amp);
      moveHandle(uHandle, px, py);

      addReadout(ctx, [
        ["Wind Speed U", `${windU.toFixed(1)} m/s (U_crit=${U_crit.toFixed(1)} m/s)`],
        ["Shedding f_v", `${fv.toFixed(2)} Hz (St=${St})`],
        ["Deck Vibration", `${(amp * 100).toFixed(0)}%`, locked ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(locked ? `🌀 VORTEX LOCK-IN at U≈${U_crit.toFixed(0)} m/s! Add wind fairings to break vortices!` : `🌬️ ${fairingsOn ? "Streamlined edge fairings cut vortex lift by >70%!" : "Outside lock-in resonance band"}`, locked ? "danger" : "good");
    }

    let raf = 0;
    const loop = () => {
      phase += 0.12 * (windU / 22);
      renderFrame();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    ctx.onCleanup(() => cancelAnimationFrame(raf));

    const fairBtn = ctx.btn("Edge Fairings: OFF", () => {
      fairingsOn = !fairingsOn;
      fairBtn.textContent = fairingsOn ? "Edge Fairings: ON" : "Edge Fairings: OFF";
      fairBtn.classList.toggle("is-active", fairingsOn);
      ctx.sfx.chime();
    }, { primary: true });
    ctrlRow(ctx, [fairBtn]);
    renderFrame();
  }

  // 6.8: Seismic Hazard PSHA Deaggregation
  function mountPshaDeaggregation(ctx) {
    const svg = ctx.svg("Probabilistic seismic hazard analysis (M, R) deaggregation", "0 0 640 400");
    ctx.stage.append(svg);

    let retYr = 475; // 100 .. 2475 yr
    let softSoil = false;

    const mags = [5.5, 6.2, 6.8, 7.4, 8.0];
    const dists = [15, 35, 65, 105];

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const trHandle = ctx.handle(svg, 250, 338, {
      color: "#6d28d9",
      r: 12,
      hitR: 25,
      label: "T_R",
      pulse: true,
      attrs: { "aria-label": "Drag PSHA return period TR" },
      onDrag: {
        onMove(x) {
          retYr = Math.round(clamp(((x - 80) / 480) * 2375 + 100, 100, 2475));
          render();
        },
      },
    });

    function render() {
      gridLayer.replaceChildren();
      labelLayer.replaceChildren();

      // Target PGA grows with return period T_R and soft soil amplification
      const pga = (0.14 + 0.14 * Math.log(retYr / 72)) * (softSoil ? 1.32 : 1.0);

      // Compute relative contribution P(M=m, R=r | Sa > target)
      const cells = [];
      let sumW = 0;
      for (let mi = 0; mi < mags.length; mi++) {
        for (let ri = 0; ri < dists.length; ri++) {
          const M = mags[mi], R = dists[ri];
          // GMPE median PGA ~ exp(0.85*(M-6)) / (R + 12)
          const medPga = (1.9 * Math.exp(0.75 * (M - 6.0))) / (R + 12) * (softSoil ? 1.3 : 1.0);
          const z = Math.log(pga / Math.max(0.02, medPga)) / 0.55;
          const pExceed = 1 - normCdf(z);
          // Gutenberg-Richter annual rate ~ 10^(-0.85*(M-5.5)) * area ring weight
          const rate = Math.pow(10, -0.82 * (M - 5.5)) * (0.6 + ri * 0.45);
          const w = rate * pExceed;
          cells.push({ mi, ri, M, R, w });
          sumW += w;
        }
      }

      let mBar = 0, rBar = 0, maxCell = cells[0];
      for (const c of cells) {
        c.frac = safeDiv(c.w, sumW, 0);
        mBar += c.M * c.frac;
        rBar += c.R * c.frac;
        if (c.frac > maxCell.frac) maxCell = c;
      }

      // Draw 5x4 deaggregation bars with >= 7:1 contrast in Light & Dark
      const x0 = 96, y0 = 64, cw = 96, ch = 56;
      for (const c of cells) {
        const bx = x0 + c.mi * cw;
        const by = y0 + c.ri * ch;
        const pct = c.frac * 100;
        const high = pct >= 4.0;
        const fillCol = pct > 12 ? "#9f1239" : pct > 6 ? "#9a3412" : high ? "#075985" : "var(--civ-svg-panel)";
        const strokeCol = pct > 12 ? "#9f1239" : pct > 6 ? "#9a3412" : "#075985";
        ctx.shape(gridLayer, "rect", { x: bx + 4, y: by + 4, width: cw - 8, height: ch - 8, rx: 8, fill: fillCol, stroke: strokeCol, "stroke-width": high ? 2 : 1.5 });
        ctx.shape(gridLayer, "text", { x: bx + cw / 2, y: by + ch / 2 + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: high ? "#ffffff" : "var(--civ-svg-ink)" }, `${pct.toFixed(1)}%`);
      }

      mags.forEach((m, i) => ctx.shape(labelLayer, "text", { x: x0 + (i + 0.5) * cw, y: 52, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `M ${m.toFixed(1)}`));
      dists.forEach((r, i) => ctx.shape(labelLayer, "text", { x: 84, y: y0 + (i + 0.5) * ch + 4, "text-anchor": "end", "font-size": 11.5, "font-weight": 800 }, `${r} km`));

      ctx.shape(gridLayer, "line", { x1: 80, y1: 338, x2: 560, y2: 338, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      callout(ctx, labelLayer, 320, 364, `Return Period T_R = ${retYr} yr · Design PGA = ${pga.toFixed(2)} g`, { fontSize: 11.5 });
      moveHandle(trHandle, 80 + ((retYr - 100) / 2375) * 480, 338);

      addReadout(ctx, [
        ["Return Period T_R", `${retYr} yr (PGA ${pga.toFixed(2)} g)`],
        ["Mean (M̄, R̄)", `M ${mBar.toFixed(2)} at ${rBar.toFixed(0)} km`, "var(--civ-svg-violet)"],
        ["Modal Scenario", `M ${maxCell.M.toFixed(1)} @ ${maxCell.R} km (${(maxCell.frac * 100).toFixed(1)}%)`],
      ]);
      ctx.status(`📍 Rare ${retYr}-yr hazard shifts deaggregation toward larger/closer M̄=${mBar.toFixed(1)}, R̄=${rBar.toFixed(0)} km!`, "good");
    }

    const r475 = ctx.btn("475-yr (10%/50y)", () => { retYr = 475; ctx.sfx.pop(); render(); });
    const r2475 = ctx.btn("2475-yr (2%/50y)", () => { retYr = 2475; ctx.sfx.pop(); render(); }, { primary: true });
    const soilBtn = ctx.btn("Site: Rock", () => {
      softSoil = !softSoil;
      soilBtn.textContent = softSoil ? "Site: Soft Soil" : "Site: Rock";
      ctx.sfx.chime();
      render();
    });
    ctrlRow(ctx, [r475, r2475, soilBtn]);
    render();
  }

  const chapters = [
    {
      id: "tmd-den-hartog",
      tier: "ms",
      icon: "🎛️",
      title: "TMD Den Hartog Tuning",
      prompt: "Drag damper frequency ratio f and damping ζ_d to equalize the twin resonance peaks!",
      speech: {
        en: "Adjust damper frequency ratio and damping to minimize peak resonance using Den Hartog's fixed-point theorem!",
        fr: "Ajuste le rapport de fréquence et l’amortissement pour égaliser les deux pics selon Den Hartog !",
        zh: "调节阻尼器频率比和阻尼比，利用邓哈托定点理论压平双共振峰！",
        yue: "調較阻尼器頻率比同阻尼比，用鄧哈托定點理論壓平雙共振峰！",
      },
      biggerIdea: {
        summary: "Adding a tuned mass damper splits one tall structural resonance peak into two lower peaks! Den Hartog proved every curve passes through two fixed points P & Q, minimized when f* = 1/(1+μ) and ζ* = √(3μ/8(1+μ)).",
        formula: "f_opt = 1/(1+μ),   ζ_opt = √(3μ / (8(1+μ)))",
        note: "Too little damping creates sharp twin spikes; too much damping locks the damper rigidly to the roof.",
      },
      mount: (ctx) => mountTmdDenHartog(wrapCtx(ctx)),
    },
    {
      id: "ssi-impedance",
      tier: "ms",
      icon: "🏛️",
      title: "Soil-Structure Impedance",
      prompt: "Drag shear-wave velocity V_s to see flexible soil lengthen period T̃ and add radiation damping!",
      speech: {
        en: "Soften the soil beneath the building to see foundation rocking lengthen natural period and radiate wave energy!",
        fr: "Assouplis le sol pour voir le balancement de la fondation allonger la période T̃ et dissiper l’énergie !",
        zh: "降低地基土剪切波速，观察土结相互作用导致的周期延长与辐射阻尼效应！",
        yue: "降低地基剪切波速，觀察土結相互作用令週期拉長同輻射阻尼！",
      },
      biggerIdea: {
        summary: "Real foundations rest on deformable soil springs and dashpots, not rigid rock! Soil flexibility lengthens the system period T̃ > T and radiates seismic waves outward into the half-space.",
        formula: "T̃ / T = √(1 + k/K_x + k h²/K_θ)",
        note: "On soft clay, period lengthening can either reduce spectral demand or amplify it near site resonance!",
      },
      mount: (ctx) => mountSsiImpedance(wrapCtx(ctx)),
    },
    {
      id: "arch-dam-shell",
      tier: "ms",
      icon: "🏞️",
      title: "Arch-Dam Membrane vs Bending",
      prompt: "Drag canyon arch angle 2θ and crown thickness to shift load from cantilever bending to arch hoop!",
      speech: {
        en: "Curve the concrete dam shell deeper into the canyon walls so water thrust flows cleanly into hoop compression!",
        fr: "Accentue la courbure du barrage-voûte pour transférer la poussée vers la compression en arc !",
        zh: "增大拱坝中心角并减薄坝体，将水推力从悬臂弯曲转移到高效拱圈薄膜受压！",
        yue: "增大拱壩中心角同減薄壩身，將水推力由懸臂彎曲轉為高效拱圈受壓！",
      },
      biggerIdea: {
        summary: "A narrow curved shell dam acts like a thin eggshell in a rocky V-canyon, transferring hydrostatic water pressure horizontally as pure arch compression N_θ = pR rather than heavy vertical bending!",
        formula: "N_θ = p R  (membrane)   vs   M_z  (cantilever bending)",
        note: "Hoover Dam and Vaiont Dam carry massive lake forces with a fraction of a gravity dam's concrete.",
      },
      mount: (ctx) => mountArchDamShell(wrapCtx(ctx)),
    },
    {
      id: "reliability-pareto",
      tier: "phd",
      icon: "📊",
      title: "Reliability & Carbon Pareto",
      prompt: "Drag steel capacity μ_R and toggle Low-Carbon Mix to optimize safety β vs CO₂!",
      speech: {
        en: "Balance structural reliability index beta against embodied carbon on the Pareto frontier!",
        fr: "Optimise l’indice de fiabilité bêta face à l’empreinte carbone sur la frontière de Pareto !",
        zh: "拖动结构抗力均值与低碳材料选项，在可靠性指标与隐含碳帕累托前沿间权衡设计！",
        yue: "拖動結構抗力均值同低碳材料選項，喺可靠度指標同碳排放柏拉圖前沿之間尋優！",
      },
      biggerIdea: {
        summary: "Civil structures face uncertain loads S and resistances R. Hasofer-Lind reliability index β measures safety in standard deviations; low-carbon SCM mixes shift the Pareto frontier downward!",
        formula: "β = (μ_R − μ_S) / √(σ_R² + σ_S²)     P_f = Φ(−β)",
        note: "Code targets typically require β ≥ 3.0–3.5 (P_f ≤ 10⁻³).",
      },
      mount: (ctx) => mountReliabilityPareto(wrapCtx(ctx)),
    },
    {
      id: "concrete-creep-asr",
      tier: "phd",
      icon: "🧪",
      title: "Concrete Creep, Shrinkage & ASR",
      prompt: "Scrub structural age t and humidity RH to forecast viscoelastic creep & ASR expansion!",
      speech: {
        en: "Advance structural age and change humidity to track long-term concrete creep, shrinkage, and ASR swelling!",
        fr: "Fais évoluer l’âge du béton et l’humidité pour prévoir le fluage, le retrait et la réaction alcali-granulat !",
        zh: "调节混凝土龄期与环境湿度，预测徐变、干缩及碱骨料膨胀长期应变！",
        yue: "調較混凝土齡期同濕度，預測潛變、乾縮同鹼骨料反應膨脹！",
      },
      biggerIdea: {
        summary: "Concrete slowly deforms for decades under sustained compression (viscoelastic creep), shrinks as pore water evaporates, and can swell internally if alkali-silica reaction (ASR) gel absorbs moisture!",
        formula: "ε(t) = (σ/E₀)[1 + φ(t,t₀)] + ε_sh(t) + ε_ASR(t)",
        note: "Long-span prestressed bridges lose ~15–25% of tendon force over 30 years from creep + shrinkage.",
      },
      mount: (ctx) => mountConcreteCreepAsr(wrapCtx(ctx)),
    },
    {
      id: "biot-poroelasticity",
      tier: "phd",
      icon: "💧",
      title: "Biot Coupled Poroelasticity",
      prompt: "Drag Skempton B and permeability κ to step coupled skeleton strain & fluid pressure!",
      speech: {
        en: "Adjust Skempton pore coefficient and permeability to observe Biot's Mandel-Cryer pressure peak!",
        fr: "Modifie le coefficient de Skempton et la perméabilité pour observer l’effet Mandel-Cryer de Biot !",
        zh: "调节斯科姆普顿孔压系数与渗透率，观察比奥耦合多孔弹性中的曼德尔-克莱尔效应！",
        yue: "調較史坎普頓孔壓系數同滲透率，觀察比奧耦合孔隙彈性中嘅曼德爾-克萊爾峰值！",
      },
      biggerIdea: {
        summary: "In Biot's full 3D poroelasticity, squeezing a saturated porous solid triggers an immediate undrained pressure jump p₀ = B Δσ, followed by a counter-intuitive Mandel-Cryer pressure rise as outer edges drain first!",
        formula: "σ = C:ε − α p I,   α ∂ε_v/∂t + S_ε ∂p/∂t = ∇·(κ∇p)",
        note: "Pure 1D Terzaghi diffusion misses this coupled 3D Mandel-Cryer stress transfer.",
      },
      mount: (ctx) => mountBiotPoroelasticity(wrapCtx(ctx)),
    },
    {
      id: "vortex-shedding-lockin",
      tier: "phd",
      icon: "🌀",
      title: "Wind Vortex Shedding Lock-In",
      prompt: "Drag wind speed U across the Strouhal lock-in band where f_v matches bridge frequency f_n!",
      speech: {
        en: "Sweep wind speed across the critical Strouhal lock-in band and attach deck fairings to tame vortex lift!",
        fr: "Fais varier la vitesse du vent dans la zone d’accrochage de Strouhal et teste des carénages de tablier !",
        zh: "扫掠风速穿越斯特劳哈尔涡激共振锁定区，加装风嘴导流板抑制桥梁抖振！",
        yue: "掃掠風速穿過史特勞哈爾渦激鎖定區，裝上氣動導流翼壓低振動！",
      },
      biggerIdea: {
        summary: "Bluff bridge decks shed alternating Karman vortices at frequency f_v = St·U/D. When f_v approaches a vertical bending mode f_n, vortex shedding locks onto structural motion and amplifies heave!",
        formula: "f_v = St · U / D   (lock-in when f_v ≈ f_n)",
        note: "Streamlined trapezoidal box girders raise Strouhal number and cut vortex-induced amplitude by >70%.",
      },
      mount: (ctx) => mountVortexShedding(wrapCtx(ctx)),
    },
    {
      id: "psha-deaggregation",
      tier: "phd",
      icon: "📍",
      title: "Seismic PSHA Deaggregation",
      prompt: "Drag target return period T_R to inspect Magnitude–Distance (M, R) hazard contributions!",
      speech: {
        en: "Slide the target return period to see which earthquake magnitudes and distances dominate seismic risk!",
        fr: "Fais glisser la période de retour pour décomposer le risque sismique par magnitude M et distance R !",
        zh: "拖动重现期观察不同震级与震中距对场地地震危险性解耦的贡献占比！",
        yue: "拖動重現期睇下唔同震級同震央距離對地震危險性分解嘅貢獻！",
      },
      biggerIdea: {
        summary: "Probabilistic Seismic Hazard Analysis integrates all fault magnitudes and distances weighted by recurrence rate; deaggregation extracts the dominant (M̄, R̄) scenarios driving design ground motion!",
        formula: "λ(IM > x) = Σ ν_i ∬ P(IM > x | m,r) f(m,r) dm dr",
        note: "Longer return periods (2,475 yr) pull modal contributions toward closer, higher-magnitude ruptures.",
      },
      mount: (ctx) => mountPshaDeaggregation(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("civil", "u6-dynamics-reliability-wind", chapters);
  }
})();
