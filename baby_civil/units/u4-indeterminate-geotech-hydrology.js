/* Unit 4 (Undergraduate): Indeterminate Beams, RC Whitney, Steel LTB, Terzaghi, Bishop, Hardy-Cross & Hydrology (9 chapters). */
(() => {
  const S = window.StemStudio;
  const EC = window.StemEngines?.common;
  const K = window.BabyCivilKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout, svgBtn, drawSupport } = K;

  // 4.1: Continuous Beam (Clapeyron 3-Moment Equation)
  function mountContinuousBeam3Moment(ctx) {
    const svg = ctx.svg("Two-span continuous beam solved with Clapeyron 3-moment equation", "0 0 640 400");
    ctx.stage.append(svg);

    let L1 = 6.0; // m (3.5 .. 8.5)
    const Ltot = 12.0; // m
    let xLoad = 3.0; // m (0.8 .. 11.2)
    let P_kN = 60; // kN
    const w_kNm = 18; // uniform dead load kN/m

    ctx.shape(svg, "rect", { x: 20, y: 16, width: 600, height: 120, rx: 14, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const beamLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const xL = 70, xR = 570, beamY = 88;
    const toPxX = (xm) => lerp(xL, xR, xm / Ltot);
    const toM = (px) => clamp(((px - xL) / (xR - xL)) * Ltot, 0.8, Ltot - 0.8);

    const pierHandle = ctx.handle(svg, toPxX(L1), beamY + 26, {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "B",
      pulse: true,
      attrs: { "aria-label": "Drag middle support pier B horizontally" },
      onDrag: {
        onMove(x) {
          L1 = clamp(toM(x), 3.2, 8.8);
          render();
        },
      },
    });
    const loadHandle = ctx.handle(svg, toPxX(xLoad), 42, {
      color: "#be123c",
      r: 12,
      hitR: 25,
      label: "P",
      attrs: { "aria-label": "Drag point load P horizontally along continuous beam" },
      onDrag: {
        onMove(x) {
          xLoad = clamp(toM(x), 0.6, Ltot - 0.6);
          render();
        },
      },
    });

    function render() {
      beamLayer.replaceChildren();
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      const L2 = Ltot - L1;
      // 3-moment equation (M_A = M_C = 0): 2 M_B (L1 + L2) = -6 (A1 a1 / L1 + A2 b2 / L2)
      let rhs = -0.25 * w_kNm * (Math.pow(L1, 3) + Math.pow(L2, 3));
      if (xLoad <= L1) {
        const a1 = xLoad;
        rhs -= (P_kN * a1 * (L1 * L1 - a1 * a1)) / L1;
      } else {
        const b2 = Ltot - xLoad;
        rhs -= (P_kN * b2 * (L2 * L2 - b2 * b2)) / L2;
      }
      const MB = rhs / (2 * (L1 + L2)); // negative (hogging over pier B)

      // End reactions by statics on each span
      let R_A = 0.5 * w_kNm * L1 + MB / L1;
      let R_C = 0.5 * w_kNm * L2 + MB / L2;
      let R_B1 = 0.5 * w_kNm * L1 - MB / L1;
      let R_B2 = 0.5 * w_kNm * L2 - MB / L2;
      if (xLoad <= L1) {
        R_A += P_kN * ((L1 - xLoad) / L1);
        R_B1 += P_kN * (xLoad / L1);
      } else {
        const x2 = xLoad - L1;
        R_B2 += P_kN * ((L2 - x2) / L2);
        R_C += P_kN * (x2 / L2);
      }
      const R_B = R_B1 + R_B2;

      // Sample M(x)
      const pts = [];
      let mMin = MB, mMax = 0;
      for (let i = 0; i <= 80; i++) {
        const x = (i / 80) * Ltot;
        let M = 0;
        if (x <= L1) {
          M = R_A * x - 0.5 * w_kNm * x * x - (xLoad <= L1 && x > xLoad ? P_kN * (x - xLoad) : 0);
        } else {
          const xr = Ltot - x;
          M = R_C * xr - 0.5 * w_kNm * xr * xr - (xLoad > L1 && x < xLoad ? P_kN * (xLoad - x) : 0);
        }
        pts.push([x, M]);
        mMin = Math.min(mMin, M);
        mMax = Math.max(mMax, M);
      }

      // Draw top beam + supports
      drawSupport(ctx, beamLayer, xL, beamY + 6, "pin");
      drawSupport(ctx, beamLayer, toPxX(L1), beamY + 6, "roller");
      drawSupport(ctx, beamLayer, xR, beamY + 6, "roller");
      ctx.shape(beamLayer, "line", { x1: xL, y1: beamY, x2: xR, y2: beamY, stroke: "var(--civ-svg-ink)", "stroke-width": 7, "stroke-linecap": "round" });
      const lx = toPxX(xLoad);
      drawArrow(ctx, beamLayer, lx, 46, lx, beamY - 5, "var(--civ-svg-coral)", { width: 4 });

      const yLim = Math.max(80, Math.ceil(Math.max(Math.abs(mMin), Math.abs(mMax)) * 1.25));
      const map = EC.axes(ctx, axesLayer, { x: 52, y: 146, w: 562, h: 232 }, { x: [0, Ltot], y: [-yLim, yLim] }, { xLabel: "x (m)", yLabel: "M(x) (kN·m)", yTicks: 5 });

      const y0 = map.toSvgY(0);
      const d = `M ${map.toSvgX(0).toFixed(1)} ${y0.toFixed(1)} ` + pts.map((p) => `L ${map.toSvgX(p[0]).toFixed(1)} ${map.toSvgY(p[1]).toFixed(1)}`).join(" ") + ` L ${map.toSvgX(Ltot).toFixed(1)} ${y0.toFixed(1)} Z`;
      ctx.shape(plotLayer, "path", { d, fill: "var(--civ-svg-blue-soft)", stroke: "var(--civ-svg-blue)", "stroke-width": 2.8 });
      const bx = map.toSvgX(L1);
      ctx.shape(plotLayer, "line", { x1: bx, y1: 148, x2: bx, y2: 376, stroke: "var(--civ-svg-green)", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
      callout(ctx, plotLayer, bx, map.toSvgY(MB) - 20, `M_B = ${MB.toFixed(0)} kN·m`, { fontSize: 11.5, color: "var(--civ-svg-coral)" });

      moveHandle(pierHandle, toPxX(L1), beamY + 26);
      moveHandle(loadHandle, lx, 42);

      addReadout(ctx, [
        ["Spans L₁ / L₂", `${L1.toFixed(1)} m / ${L2.toFixed(1)} m`],
        ["Pier Moment M_B", `${MB.toFixed(1)} kN·m (Hogging)`, "var(--civ-svg-coral)"],
        ["Max Sagging +M", `${mMax.toFixed(1)} kN·m`, "var(--civ-svg-blue)"],
        ["Center Pier R_B", `${R_B.toFixed(1)} kN`],
      ]);
      ctx.status(`〰️ Negative hogging M_B=${MB.toFixed(0)} kN·m over Pier B cuts mid-span sagging!`, "good");
    }

    const eqBtn = ctx.btn("Equal Spans (6m / 6m)", () => {
      L1 = 6.0;
      ctx.sfx.pop();
      render();
    }, { primary: true });
    const loadBtn = ctx.btn("Point Load: 60 kN", () => {
      P_kN = P_kN === 60 ? 110 : 60;
      loadBtn.textContent = `Point Load: ${P_kN} kN`;
      ctx.sfx.pop();
      render();
    });
    ctrlRow(ctx, [eqBtn, loadBtn]);
    render();
  }

  // 4.2: Influence Lines for Moving Truck Loads
  function mountInfluenceLines(ctx) {
    const svg = ctx.svg("Moving truck load across girder bending moment influence line", "0 0 640 400");
    ctx.stage.append(svg);

    const L = 12.0; // m
    let xCut = 5.0; // m section C
    let xTruck = 5.0; // m rear heavy axle position (0 .. L + 2.5)
    const P_rear = 140, P_front = 40, axleGap = 2.6;

    ctx.shape(svg, "rect", { x: 20, y: 16, width: 600, height: 120, rx: 14, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const bridgeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const xL = 70, xR = 570, deckY = 98;
    const toPx = (xm) => lerp(xL, xR, xm / L);

    const truckHandle = ctx.handle(svg, toPx(xTruck), 54, {
      color: "#9a4708",
      r: 13,
      hitR: 26,
      label: "🚛",
      pulse: true,
      attrs: { "aria-label": "Drive design truck horizontally across bridge" },
      onDrag: {
        onMove(x) {
          xTruck = clamp(((x - xL) / (xR - xL)) * L, 0, L);
          render();
        },
      },
    });
    const cutHandle = ctx.handle(svg, toPx(xCut), deckY + 20, {
      color: "#6d28d9",
      r: 11,
      hitR: 24,
      label: "C",
      attrs: { "aria-label": "Drag inspection section C along girder" },
      onDrag: {
        onMove(x) {
          xCut = clamp(((x - xL) / (xR - xL)) * L, 1.5, L - 1.5);
          render();
        },
      },
    });

    function etaM(x) {
      if (x < 0 || x > L) return 0;
      return x <= xCut ? (x * (L - xCut)) / L : (xCut * (L - x)) / L;
    }

    function render() {
      bridgeLayer.replaceChildren();
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      drawSupport(ctx, bridgeLayer, xL, deckY + 6, "pin");
      drawSupport(ctx, bridgeLayer, xR, deckY + 6, "roller");
      ctx.shape(bridgeLayer, "line", { x1: xL, y1: deckY, x2: xR, y2: deckY, stroke: "var(--civ-svg-ink)", "stroke-width": 7, "stroke-linecap": "round" });

      const xRear = xTruck;
      const xFront = xTruck + axleGap;
      const pxRear = toPx(xRear);
      const pxFront = toPx(Math.min(L + 0.5, xFront));
      // Truck cab & trailer
      ctx.shape(bridgeLayer, "rect", { x: pxRear - 14, y: deckY - 34, width: Math.max(40, pxFront - pxRear + 16), height: 22, rx: 4, fill: "#d97706", stroke: "#0f172a", "stroke-width": 2 });
      ctx.shape(bridgeLayer, "circle", { cx: pxRear, cy: deckY - 8, r: 6, fill: "#0f172a" });
      if (xFront <= L) ctx.shape(bridgeLayer, "circle", { cx: pxFront, cy: deckY - 8, r: 5, fill: "#0f172a" });

      // Section C marker
      const pxCut = toPx(xCut);
      ctx.shape(bridgeLayer, "line", { x1: pxCut, y1: deckY - 12, x2: pxCut, y2: deckY + 14, stroke: "var(--civ-svg-violet)", "stroke-width": 3, "stroke-dasharray": "4 3" });

      const map = EC.axes(ctx, axesLayer, { x: 54, y: 146, w: 560, h: 232 }, { x: [0, L], y: [0, 3.6] }, { xLabel: "Truck Pos x (m)", yLabel: "η_M(x) (m)" });
      const peakVal = etaM(xCut);
      const yBase = map.toSvgY(0);
      ctx.shape(plotLayer, "polygon", {
        points: `${map.toSvgX(0)},${yBase} ${map.toSvgX(xCut)},${map.toSvgY(peakVal)} ${map.toSvgX(L)},${yBase}`,
        fill: "var(--civ-svg-violet-soft)",
        stroke: "var(--civ-svg-violet)",
        "stroke-width": 2.8,
      });

      const eRear = etaM(xRear);
      const eFront = etaM(xFront);
      const M_C = P_rear * eRear + P_front * eFront;

      ctx.shape(plotLayer, "circle", { cx: map.toSvgX(xRear), cy: map.toSvgY(eRear), r: 6, fill: "var(--civ-svg-coral)", stroke: "#ffffff", "stroke-width": 1.5 });
      if (xFront <= L) {
        ctx.shape(plotLayer, "circle", { cx: map.toSvgX(xFront), cy: map.toSvgY(eFront), r: 5, fill: "var(--civ-svg-amber)", stroke: "#ffffff", "stroke-width": 1.5 });
      }
      callout(ctx, plotLayer, map.toSvgX(xCut), map.toSvgY(peakVal) - 20, `Peak η_M = ${peakVal.toFixed(2)} m`, { fontSize: 11.5, color: "var(--civ-svg-violet)" });

      moveHandle(truckHandle, pxRear, 54);
      moveHandle(cutHandle, pxCut, deckY + 20);

      addReadout(ctx, [
        ["Section Cut C", `x_C = ${xCut.toFixed(1)} m`],
        ["Axle Ordinates", `η₁=${eRear.toFixed(2)} · η₂=${eFront.toFixed(2)} m`],
        ["Moment M_C", `${M_C.toFixed(0)} kN·m`, "var(--civ-svg-violet)"],
      ]);
      ctx.status(`🚛 M_C = 140·η₁ + 40·η₂ = ${M_C.toFixed(0)} kN·m — peak occurs when heavy axle hits C!`, "good");
    }

    const snapBtn = ctx.btn("Snap Peak M_C", () => {
      xTruck = xCut;
      ctx.sfx.win();
      render();
    }, { primary: true });
    ctrlRow(ctx, [snapBtn]);
    render();
  }

  // 4.3: Reinforced Concrete Whitney Stress Block (M_n)
  function mountWhitneyStressBlock(ctx) {
    const svg = ctx.svg("Reinforced concrete Whitney rectangular stress block and strain compatibility", "0 0 640 400");
    ctx.stage.append(svg);

    const b = 350, h = 600, fc = 30, fy = 420, beta1 = 0.85, Es = 200000;
    let As = 1800; // mm^2 (600 .. 4600)
    let d_mm = 520; // mm (400 .. 560)

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const secLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const diagLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const sx = 86, sy = 54, sw = 156, sh = 290;
    const scaleY = sh / h;

    const dHandle = ctx.handle(svg, sx + sw / 2, sy + d_mm * scaleY, {
      color: "#9a4708",
      r: 12,
      hitR: 25,
      label: "d",
      pulse: true,
      attrs: { "aria-label": "Drag steel rebar effective depth d" },
      onDrag: {
        onMove(_x, y) {
          d_mm = Math.round(clamp((y - sy) / scaleY, 400, 560));
          render();
        },
      },
    });
    const asHandle = ctx.handle(svg, 510, 314, {
      color: "#0369a1",
      r: 14,
      hitR: 26,
      label: "As",
      attrs: { "aria-label": "Drag tensile steel area As" },
      onDrag: {
        onMove(x) {
          As = Math.round(clamp(((x - 410) / 170) * 4000 + 600, 600, 4600));
          render();
        },
      },
    });

    function render() {
      secLayer.replaceChildren();
      diagLayer.replaceChildren();

      const a = (As * fy) / (0.85 * fc * b);
      const c = a / beta1;
      const epsT = 0.003 * ((d_mm - c) / Math.max(10, c));
      const epsY = fy / Es;
      const phi = epsT >= 0.005 ? 0.9 : epsT <= epsY ? 0.65 : 0.65 + (0.25 * (epsT - epsY)) / Math.max(1e-4, 0.005 - epsY);
      const Mn_kNm = (As * fy * (d_mm - a / 2)) / 1e6;
      const phiMn = phi * Mn_kNm;
      const ductile = epsT >= 0.005;

      // Cross-section box
      ctx.shape(secLayer, "rect", { x: sx, y: sy, width: sw, height: sh, rx: 6, fill: "var(--civ-svg-concrete)", stroke: "var(--civ-svg-concrete-stroke)", "stroke-width": 2.4 });
      const aPx = Math.min(sh, a * scaleY);
      const cPx = Math.min(sh, c * scaleY);
      ctx.shape(secLayer, "rect", { x: sx, y: sy, width: sw, height: aPx, fill: "var(--civ-svg-blue)", opacity: 0.35 });
      ctx.shape(secLayer, "line", { x1: sx - 12, y1: sy + cPx, x2: sx + sw + 12, y2: sy + cPx, stroke: "var(--civ-svg-violet)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });

      // Rebar dots (flanking centered dHandle at sx + 78)
      const barY = sy + d_mm * scaleY;
      const barR = clamp(Math.sqrt(As / 400) * 3.6, 5, 10);
      for (const bx of [sx + 24, sx + 50, sx + 106, sx + 132]) {
        ctx.shape(secLayer, "circle", { cx: bx, cy: barY, r: barR, fill: "#9a4708", stroke: "#0f172a", "stroke-width": 2 });
      }

      // Strain diagram & Whitney block in middle
      const stX = 304;
      ctx.shape(diagLayer, "line", { x1: stX, y1: sy, x2: stX, y2: sy + sh, stroke: "var(--civ-svg-axis)", "stroke-width": 2 });
      const topStrX = stX - 38;
      const botStrX = stX + clamp((epsT / 0.003) * 38, 8, 85);
      ctx.shape(diagLayer, "polygon", { points: `${stX},${sy} ${topStrX},${sy} ${stX},${sy + cPx}`, fill: "var(--civ-svg-blue-soft)", stroke: "var(--civ-svg-blue)", "stroke-width": 2 });
      ctx.shape(diagLayer, "polygon", { points: `${stX},${sy + cPx} ${botStrX},${barY} ${stX},${barY}`, fill: ductile ? "var(--civ-svg-green-soft)" : "var(--civ-svg-coral-soft)", stroke: ductile ? "var(--civ-svg-green)" : "var(--civ-svg-coral)", "stroke-width": 2 });
      callout(ctx, diagLayer, stX, 34, "Strain ε(y)", { fontSize: 11.5 });

      // Whitney Stress Block & As slider bar on right
      const wbX = 436;
      ctx.shape(diagLayer, "line", { x1: wbX, y1: sy, x2: wbX, y2: sy + sh, stroke: "var(--civ-svg-axis)", "stroke-width": 2 });
      ctx.shape(diagLayer, "rect", { x: wbX, y: sy, width: 78, height: aPx, fill: "var(--civ-svg-blue)", opacity: 0.72, stroke: "#0f172a", "stroke-width": 1.8 });
      drawArrow(ctx, diagLayer, wbX + 86, sy + aPx / 2, wbX + 126, sy + aPx / 2, "var(--civ-svg-blue)", { width: 4 });
      drawArrow(ctx, diagLayer, wbX + 46, barY, wbX, barY, "var(--civ-svg-amber)", { width: 4 });
      callout(ctx, diagLayer, wbX + 68, sy + aPx + 18, `a = ${a.toFixed(0)} mm`, { fontSize: 11 });

      // Steel area bar at bottom right
      ctx.shape(diagLayer, "rect", { x: 410, y: 308, width: 170, height: 12, rx: 6, fill: "var(--civ-svg-panel-stroke)" });
      const asX = 410 + ((As - 600) / 4000) * 170;
      ctx.shape(diagLayer, "rect", { x: 410, y: 308, width: asX - 410, height: 12, rx: 6, fill: "var(--civ-svg-blue)" });
      callout(ctx, diagLayer, 495, 348, `Steel A_s = ${As} mm²`, { fontSize: 11 });

      moveHandle(dHandle, sx + sw / 2, barY);
      moveHandle(asHandle, asX, 314);

      addReadout(ctx, [
        ["Steel A_s / d", `${As} mm² · d=${d_mm} mm`],
        ["Whitney Depth a", `${a.toFixed(0)} mm (c=${c.toFixed(0)} mm)`],
        ["Steel Strain ε_t", `${epsT.toFixed(4)} (${ductile ? "Tension-Ctrl" : "Transition"})`, ductile ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
        ["Design φM_n", `${phiMn.toFixed(0)} kN·m (φ=${phi.toFixed(2)})`, "var(--civ-svg-blue)"],
      ]);
      ctx.status(ductile ? `🧱 Tension-controlled ductile failure (ε_t ≥ 0.005) · φM_n = ${phiMn.toFixed(0)} kN·m` : "⚠️ Over-reinforced! Lower A_s or increase d so steel yields first!", ductile ? "good" : "warn");
    }

    const optBtn = ctx.btn("Ductile Design (A_s=1800)", () => {
      As = 1800;
      d_mm = 530;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [optBtn]);
    render();
  }

  // 4.4: Steel Lateral-Torsional Buckling & Plastic Hinge Z_x
  function mountSteelLTB(ctx) {
    const svg = ctx.svg("Steel beam lateral-torsional buckling curve Mn(Lb)", "0 0 640 400");
    ctx.stage.append(svg);

    const Mp = 320, Mr = 195, Lp = 2.4, Lr = 7.2;
    let Lb = 4.2; // m (0.8 .. 11.5)
    let Cb = 1.0; // 1.0 (uniform) | 1.32 (point load)

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function calcMn(L) {
      let mn = Mp;
      if (L <= Lp) mn = Mp;
      else if (L <= Lr) mn = Math.min(Mp, Cb * (Mp - (Mp - Mr) * ((L - Lp) / (Lr - Lp))));
      else mn = Math.min(Mp, Cb * Mr * Math.pow(Lr / L, 1.35));
      return mn;
    }

    const lbHandle = ctx.handle(svg, 260, 140, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "Lb",
      pulse: true,
      attrs: { "aria-label": "Drag unbraced lateral length Lb" },
      onDrag: {
        onMove(x) {
          Lb = clamp(((x - 58) / 538) * 11.5 + 0.5, 0.5, 11.8);
          render();
        },
      },
    });

    function render() {
      axesLayer.replaceChildren();
      curveLayer.replaceChildren();

      const map = EC.axes(ctx, axesLayer, { x: 58, y: 34, w: 538, h: 320 }, { x: [0, 12], y: [0, 380] }, { xLabel: "Unbraced Length L_b (m)", yLabel: "M_n (kN·m)" });
      // Zone bands
      ctx.shape(curveLayer, "rect", { x: map.toSvgX(0), y: 34, width: map.toSvgX(Lp) - map.toSvgX(0), height: 320, fill: "var(--civ-svg-green-soft)" });
      ctx.shape(curveLayer, "rect", { x: map.toSvgX(Lp), y: 34, width: map.toSvgX(Lr) - map.toSvgX(Lp), height: 320, fill: "var(--civ-svg-amber-soft)" });
      ctx.shape(curveLayer, "rect", { x: map.toSvgX(Lr), y: 34, width: map.toSvgX(12) - map.toSvgX(Lr), height: 320, fill: "var(--civ-svg-coral-soft)" });

      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const L = lerp(0.5, 12, i / 60);
        pts.push([map.toSvgX(L), map.toSvgY(calcMn(L))]);
      }
      ctx.shape(curveLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--civ-svg-blue)", "stroke-width": 3.5 });

      const mn = calcMn(Lb);
      const px = map.toSvgX(Lb);
      const py = map.toSvgY(mn);
      const zone = Lb <= Lp ? "Plastic Hinge (M_p)" : Lb <= Lr ? "Inelastic LTB" : "Elastic LTB";

      // Inset twisted I-beam preview at top right
      ctx.shape(curveLayer, "rect", { x: 432, y: 50, width: 146, height: 96, rx: 10, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-panel-stroke)" });
      const twistDeg = Lb <= Lp ? 0 : clamp((Lb - Lp) * 3.8, 2, 28);
      ctx.shape(curveLayer, "path", {
        d: "M 488 70 H 522 V 77 H 509 V 117 H 522 V 124 H 488 V 117 H 501 V 77 H 488 Z",
        fill: Lb <= Lp ? "var(--civ-svg-green)" : "var(--civ-svg-coral)",
        stroke: "#0f172a",
        "stroke-width": 1.6,
        transform: `rotate(${twistDeg.toFixed(1)} 505 97)`,
      });
      ctx.shape(curveLayer, "text", { x: 505, y: 138, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800 }, `Twist ${twistDeg.toFixed(0)}°`);

      callout(ctx, curveLayer, px, py - 24, `${zone}: ${mn.toFixed(0)} kN·m`, { fontSize: 11.5 });
      moveHandle(lbHandle, px, py);

      addReadout(ctx, [
        ["Unbraced L_b", `${Lb.toFixed(2)} m (C_b=${Cb.toFixed(2)})`],
        ["Buckling Zone", zone, Lb <= Lp ? "var(--civ-svg-green)" : Lb <= Lr ? "var(--civ-svg-amber)" : "var(--civ-svg-coral)"],
        ["Moment Capacity M_n", `${mn.toFixed(0)} / ${Mp} kN·m`],
      ]);
      ctx.status(Lb <= Lp ? `🔩 Plastic Hinge! Full M_p = F_y Z_x = ${Mp} kN·m achieved!` : `⚠️ ${zone}: add lateral floor bracing so L_b ≤ ${Lp} m!`, Lb <= Lp ? "good" : "warn");
    }

    const cbChips = ctx.chipGroup(
      [
        { value: "1.0", label: "Uniform M (Cb=1.0)" },
        { value: "1.32", label: "Point Load (Cb=1.32)" },
      ],
      "1.0",
      (v) => {
        Cb = Number(v);
        render();
      },
    );
    ctrlRow(ctx, [cbChips]);
    render();
  }

  // 4.5: Terzaghi 1D Soil Consolidation Settlement
  function mountTerzaghiConsolidation(ctx) {
    const svg = ctx.svg("Terzaghi 1D clay consolidation pore-pressure isochrones and settlement", "0 0 640 400");
    ctx.stage.append(svg);

    let timeYr = 0.6; // 0.05 .. 6.0 years
    let doubleDrain = true;
    let surchargeKpa = 120; // 60 .. 200 kPa
    const cv = 2.4; // m^2/yr
    const H_clay = 6.0; // m total clay thickness

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const clayLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const timeHandle = ctx.handle(svg, 150, 120, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag consolidation time t in years" },
      onDrag: {
        onMove(x) {
          timeYr = clamp(((x - 56) / 200) * 6.0, 0.05, 6.0);
          render();
        },
      },
    });

    function porePressureRatio(zNorm, Tv) {
      let sum = 0;
      for (let m = 0; m < 14; m++) {
        const M = 0.5 * Math.PI * (2 * m + 1);
        sum += (2 / M) * Math.sin(M * zNorm) * Math.exp(-M * M * Tv);
      }
      return clamp(sum, 0, 1);
    }

    function render() {
      clayLayer.replaceChildren();
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();

      const Hdr = doubleDrain ? H_clay / 2 : H_clay;
      const Tv = (cv * timeYr) / (Hdr * Hdr);
      // Average consolidation U
      let uSum = 0;
      for (let m = 0; m < 14; m++) {
        const M = 0.5 * Math.PI * (2 * m + 1);
        uSum += (2 / (M * M)) * Math.exp(-M * M * Tv);
      }
      const U = clamp(1 - uSum, 0, 0.999);
      const S_ult = surchargeKpa * 1.4; // mm
      const S_now = S_ult * U;
      const sinkPx = (S_now / 280) * 40;

      // Left: Clay column with sand drainage blankets
      ctx.shape(clayLayer, "rect", { x: 56, y: 84 + sinkPx, width: 200, height: 18, rx: 4, fill: "var(--civ-svg-amber)" });
      ctx.shape(clayLayer, "rect", { x: 56, y: 102 + sinkPx, width: 200, height: 200 - sinkPx, rx: 6, fill: "var(--civ-svg-soil)", opacity: 0.72 });
      if (doubleDrain) {
        ctx.shape(clayLayer, "rect", { x: 56, y: 302, width: 200, height: 20, rx: 4, fill: "#b45309", stroke: "#0f172a", "stroke-width": 1.5 });
      } else {
        ctx.shape(clayLayer, "rect", { x: 56, y: 302, width: 200, height: 20, rx: 4, fill: "var(--civ-svg-slate)" });
      }
      callout(ctx, clayLayer, 156, 54, `Δσ = ${surchargeKpa} kPa · t = ${timeYr.toFixed(2)} yr`, { fontSize: 12 });

      // Right: Pore-pressure isochrone u(z)
      const map = EC.axes(ctx, axesLayer, { x: 306, y: 40, w: 290, h: 280 }, { x: [0, 1], y: [H_clay, 0] }, { xLabel: "u / Δσ", yLabel: "Depth z (m)" });
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const z = (i / 40) * H_clay;
        const zNorm = doubleDrain ? (z <= Hdr ? z / Hdr : (H_clay - z) / Hdr) : z / Hdr;
        const uRatio = porePressureRatio(zNorm, Tv);
        pts.push([map.toSvgX(uRatio), map.toSvgY(z)]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--civ-svg-blue)", "stroke-width": 3.5 });

      const tx = 56 + (timeYr / 6.0) * 200;
      ctx.shape(clayLayer, "line", { x1: 56, y1: 350, x2: 256, y2: 350, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(timeHandle, tx, 350);

      addReadout(ctx, [
        ["Drainage Path H_dr", `${Hdr.toFixed(1)} m (${doubleDrain ? "2-Way" : "1-Way"})`],
        ["Time Factor T_v", Tv.toFixed(2)],
        ["Consolidation U(t)", `${(U * 100).toFixed(0)}%`, U > 0.85 ? "var(--civ-svg-green)" : "var(--civ-svg-blue)"],
        ["Settlement S(t)", `${S_now.toFixed(0)} / ${S_ult.toFixed(0)} mm`],
      ]);
      ctx.status(`⏳ Double drainage cuts H_dr in half, speeding consolidation 4×! U = ${(U * 100).toFixed(0)}%`, "good");
    }

    const drainChips = ctx.chipGroup(
      [
        { value: "double", label: "Double Drain (H/2)" },
        { value: "single", label: "Single Drain (H)" },
      ],
      "double",
      (v) => {
        doubleDrain = v === "double";
        render();
      },
    );
    ctrlRow(ctx, [drainChips]);
    render();
  }

  // 4.6: Bishop Slope-Stability Slip Circle
  function mountBishopSlope(ctx) {
    const svg = ctx.svg("Bishop simplified slip-circle slope stability analyzer", "0 0 640 400");
    ctx.stage.append(svg);

    let xc_m = 13.0; // slip center x in m (8 .. 20)
    let yc_m = 16.5; // slip center y in m (11 .. 22)
    let ru = 0.15;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const slopeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    // Ground profile y(x) in m: x <= 10 -> y=10; 10<x<22 -> linear slope down to y=2; x>=22 -> y=2
    const yGround = (x) => (x <= 10 ? 10 : x >= 22 ? 2 : 10 - ((x - 10) / 12) * 8);
    const toPx = (xm, ym) => [60 + xm * 18, 354 - ym * 15];

    const centerHandle = ctx.handle(svg, toPx(xc_m, yc_m)[0], toPx(xc_m, yc_m)[1], {
      color: "#be123c",
      r: 12,
      hitR: 25,
      label: "O",
      pulse: true,
      attrs: { "aria-label": "Drag slip circle center O" },
      onDrag: {
        onMove(x, y) {
          xc_m = clamp((x - 60) / 18, 8, 21);
          yc_m = clamp((354 - y) / 15, 11.5, 22);
          render();
        },
      },
    });

    function computeBishop(cx, cy) {
      // Circle passes near toe (22, 2)
      const R = Math.hypot(22 - cx, 2 - cy);
      const xStart = Math.max(2, cx - Math.sqrt(Math.max(1, R * R - Math.pow(cy - 10, 2))));
      const xEnd = 22;
      const nSlices = 8;
      const b = (xEnd - xStart) / nSlices;
      const phiRad = (26 * Math.PI) / 180;
      const c = 14; // kPa
      const gamma = 19; // kN/m^3

      const slices = [];
      for (let i = 0; i < nSlices; i++) {
        const xm = xStart + (i + 0.5) * b;
        const yt = yGround(xm);
        const inside = R * R - Math.pow(xm - cx, 2);
        const yb = inside > 0 ? cy - Math.sqrt(inside) : yt;
        const h = Math.max(0.2, yt - yb);
        const W = gamma * b * h;
        const sinA = clamp((xm - cx) / R, -0.85, 0.85);
        const cosA = Math.sqrt(Math.max(0.1, 1 - sinA * sinA));
        slices.push({ xm, yt, yb, b, h, W, sinA, cosA });
      }

      let fs = 1.4;
      for (let it = 0; it < 6; it++) {
        let num = 0, den = 0;
        for (const s of slices) {
          const mA = Math.max(0.25, s.cosA + (s.sinA * Math.tan(phiRad)) / fs);
          const u = ru * 19 * s.h;
          num += (c * s.b + Math.max(0, s.W - u * s.b) * Math.tan(phiRad)) / mA;
          den += s.W * s.sinA;
        }
        fs = clamp(safeDiv(num, Math.max(1, den), 1.5), 0.35, 4.5);
      }
      return { fs, R, xStart, slices };
    }

    function render() {
      slopeLayer.replaceChildren();
      labelLayer.replaceChildren();

      // Slope polygon
      const pts = [[0, 0], [0, 10], [10, 10], [22, 2], [29, 2], [29, 0]].map((p) => toPx(p[0], p[1]).map((v) => v.toFixed(1)).join(",")).join(" ");
      ctx.shape(slopeLayer, "polygon", { points: pts, fill: "var(--civ-svg-soil)", opacity: 0.55, stroke: "var(--civ-svg-ink)", "stroke-width": 2.2 });

      const { fs, R, xStart, slices } = computeBishop(xc_m, yc_m);
      const unsafe = fs < 1.25;

      // Draw slices
      for (const s of slices) {
        const [x0, yTop] = toPx(s.xm - s.b * 0.45, s.yt);
        const [x1, yBot] = toPx(s.xm + s.b * 0.45, s.yb);
        ctx.shape(slopeLayer, "rect", {
          x: x0,
          y: yTop,
          width: Math.max(2, x1 - x0),
          height: Math.max(2, yBot - yTop),
          fill: unsafe ? "var(--civ-svg-coral-soft)" : "var(--civ-svg-green-soft)",
          stroke: unsafe ? "var(--civ-svg-coral)" : "var(--civ-svg-green)",
          "stroke-width": 1.2,
        });
      }

      // Slip arc
      const arcPts = [];
      for (let i = 0; i <= 24; i++) {
        const x = lerp(xStart, 22, i / 24);
        const inside = R * R - Math.pow(x - xc_m, 2);
        const y = inside > 0 ? yc_m - Math.sqrt(inside) : yGround(x);
        arcPts.push(toPx(x, y));
      }
      ctx.shape(slopeLayer, "path", { d: pathFromPoints(arcPts), fill: "none", stroke: unsafe ? "var(--civ-svg-coral)" : "var(--civ-svg-green)", "stroke-width": 3.5 });

      const [ox, oy] = toPx(xc_m, yc_m);
      ctx.shape(slopeLayer, "line", { x1: ox, y1: oy, x2: toPx(22, 2)[0], y2: toPx(22, 2)[1], stroke: "var(--civ-svg-muted)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
      callout(ctx, labelLayer, 495, 58, `Bishop FS = ${fs.toFixed(2)}`, { fontSize: 13, color: unsafe ? "var(--civ-svg-coral)" : "var(--civ-svg-green)" });

      moveHandle(centerHandle, ox, oy);

      addReadout(ctx, [
        ["Slip Center", `(${xc_m.toFixed(1)}, ${yc_m.toFixed(1)}) m`],
        ["Radius R", `${R.toFixed(1)} m (8 Slices)`],
        ["Pore Ratio r_u", ru.toFixed(2)],
        ["Bishop FS", fs.toFixed(2), unsafe ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(unsafe ? `⚠️ Critical Slip Circle FS = ${fs.toFixed(2)} < 1.25!` : `⛰️ Slope Stable · Bishop FS = ${fs.toFixed(2)}`, unsafe ? "danger" : "good");
    }

    const critBtn = ctx.btn("Find Critical Circle", () => {
      xc_m = 14.5;
      yc_m = 14.2;
      ctx.sfx.whoosh();
      render();
    }, { primary: true });
    const poreBtn = ctx.btn("Rain Pore r_u: 0.15", () => {
      ru = ru < 0.25 ? 0.35 : 0.15;
      poreBtn.textContent = `Rain Pore r_u: ${ru.toFixed(2)}`;
      ctx.sfx.pop();
      render();
    });
    ctrlRow(ctx, [critBtn, poreBtn]);
    render();
  }

  // 4.7: Pipe-Network Hardy-Cross Loop Balance
  function mountHardyCross(ctx) {
    const svg = ctx.svg("Hardy-Cross pipe network loop head-loss balancer", "0 0 640 400");
    ctx.stage.append(svg);

    // Loop: A(160,100) -> B(480,100) -> C(480,300) -> D(160,300) -> A
    // Inflow 120 L/s at A. Outflows: B=30, C=demandC, D=90-demandC
    let demandC = 50; // L/s (20 .. 80)
    const Kpipe = [0.0022, 0.0035, 0.0028, 0.0030]; // h = K * Q * |Q|
    let Q = [75, 45, -5, -45]; // initial clockwise guess (A->B, B->C, C->D, D->A)
    let iters = 0;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const netLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function resetGuess() {
      const dB = 30, dD = 90 - demandC;
      const qAB = 75;
      const qBC = qAB - dB;
      const qCD = qBC - demandC;
      const qDA = qCD - dD;
      Q = [qAB, qBC, qCD, qDA];
      iters = 0;
    }

    const demHandle = ctx.handle(svg, 520, 300, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "Qc",
      pulse: true,
      attrs: { "aria-label": "Drag node C water demand" },
      onDrag: {
        onMove(x) {
          demandC = Math.round(clamp((x - 490) * 0.8 + 20, 20, 80));
          resetGuess();
          render();
        },
      },
    });

    function stepHardyCross() {
      let sumKQ2 = 0, sum2KQ = 0;
      for (let i = 0; i < 4; i++) {
        sumKQ2 += Kpipe[i] * Q[i] * Math.abs(Q[i]);
        sum2KQ += 2 * Kpipe[i] * Math.abs(Q[i]);
      }
      const dQ = -sumKQ2 / Math.max(1e-6, sum2KQ);
      for (let i = 0; i < 4; i++) Q[i] += dQ;
      iters++;
    }

    function render() {
      netLayer.replaceChildren();
      labelLayer.replaceChildren();

      const coords = [
        [170, 110, 470, 110, "A→B"],
        [470, 110, 470, 290, "B→C"],
        [470, 290, 170, 290, "C→D"],
        [170, 290, 170, 110, "D→A"],
      ];

      let loopErr = 0;
      coords.forEach(([x1, y1, x2, y2, tag], i) => {
        const q = Q[i];
        const hf = Kpipe[i] * q * Math.abs(q);
        loopErr += hf;
        const w = clamp(4 + Math.abs(q) * 0.08, 4, 13);
        ctx.shape(netLayer, "line", { x1, y1, x2, y2, stroke: "var(--civ-svg-blue)", "stroke-width": w, "stroke-linecap": "round" });
        const mx = (x1 + x2) * 0.5;
        const my = (y1 + y2) * 0.5;
        callout(ctx, labelLayer, mx, my, `${tag}: ${q.toFixed(1)} L/s`, { fontSize: 11 });
      });

      // Nodes
      const nodes = [
        [170, 110, "A (+120)"],
        [470, 110, "B (−30)"],
        [470, 290, `C (−${demandC})`],
        [170, 290, `D (−${90 - demandC})`],
      ];
      for (const [nx, ny, lbl] of nodes) {
        ctx.shape(netLayer, "circle", { cx: nx, cy: ny, r: 11, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-ink)", "stroke-width": 2.5 });
        callout(ctx, labelLayer, nx, ny + (ny < 200 ? -24 : 26), lbl, { fontSize: 11 });
      }

      const hx = 490 + ((demandC - 20) / 0.8);
      moveHandle(demHandle, hx, 300);

      const balanced = Math.abs(loopErr) < 0.2;
      addReadout(ctx, [
        ["Iterations", `${iters}`],
        ["Loop Σh_f", `${loopErr.toFixed(2)} m`, balanced ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
        ["Pipe A→B / B→C", `${Q[0].toFixed(1)} / ${Q[1].toFixed(1)} L/s`],
      ]);
      ctx.status(balanced ? `🚰 Loop Balanced! Σh_f = ${loopErr.toFixed(2)} m ≈ 0 after ${iters} pass(es)!` : `Tap Step ΔQ to close loop head-loss error (Σh_f = ${loopErr.toFixed(2)} m)!`, balanced ? "good" : "warn");
    }

    const stepBtn = ctx.btn("Step Hardy-Cross ΔQ", () => {
      stepHardyCross();
      ctx.sfx.pop();
      render();
    }, { primary: true });
    const resetBtn = ctx.btn("Reset Guess", () => {
      resetGuess();
      ctx.sfx.whoosh();
      render();
    });
    ctrlRow(ctx, [stepBtn, resetBtn]);
    render();
  }

  // 4.8: Urban Storm Rational-Method IDF Runoff
  function mountUrbanIdfRunoff(ctx) {
    const svg = ctx.svg("Rational method urban storm IDF curve and peak runoff hydrograph", "0 0 640 400");
    ctx.stage.append(svg);

    let tcMin = 25; // 10 .. 80 min
    let impPct = 65; // 15 .. 95 % impervious
    let stormYr = 10; // 10 | 100
    const areaHa = 18; // hectares

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const axesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const townLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function intensityMmHr(t, yr) {
      const a = yr === 100 ? 2900 : 1850;
      return a / Math.pow(t + 12, 0.78);
    }

    const tcHandle = ctx.handle(svg, 150, 140, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "tc",
      pulse: true,
      attrs: { "aria-label": "Drag storm duration tc along IDF curve" },
      onDrag: {
        onMove(x) {
          tcMin = Math.round(clamp(((x - 58) / 280) * 75 + 10, 10, 85));
          render();
        },
      },
    });
    const impHandle = ctx.handle(svg, 510, 290, {
      color: "#9a4708",
      r: 12,
      hitR: 25,
      label: "%",
      attrs: { "aria-label": "Drag urban impervious surface percentage" },
      onDrag: {
        onMove(x) {
          impPct = Math.round(clamp(((x - 410) / 180) * 80 + 15, 15, 95));
          render();
        },
      },
    });

    function render() {
      axesLayer.replaceChildren();
      plotLayer.replaceChildren();
      townLayer.replaceChildren();

      const map = EC.axes(ctx, axesLayer, { x: 58, y: 40, w: 300, h: 310 }, { x: [5, 90], y: [0, 300] }, { xLabel: "Duration t_c (min)", yLabel: "i (mm/hr)" });
      for (const yr of [10, 100]) {
        const pts = [];
        for (let t = 8; t <= 88; t += 4) pts.push([map.toSvgX(t), map.toSvgY(intensityMmHr(t, yr))]);
        ctx.shape(plotLayer, "path", {
          d: pathFromPoints(pts),
          fill: "none",
          stroke: yr === 100 ? "var(--civ-svg-coral)" : "var(--civ-svg-blue)",
          "stroke-width": yr === stormYr ? 3.5 : 1.8,
          "stroke-dasharray": yr === stormYr ? null : "5 4",
        });
      }

      const iNow = intensityMmHr(tcMin, stormYr);
      const C_runoff = 0.22 + (impPct / 100) * 0.72; // 0.33 .. 0.90
      // Q (m^3/s) = C * i(mm/hr) * A(ha) / 360
      const Q_peak = (C_runoff * iNow * areaHa) / 360;

      const px = map.toSvgX(tcMin);
      const py = map.toSvgY(iNow);
      callout(ctx, plotLayer, px + 36, py - 24, `i = ${iNow.toFixed(0)} mm/hr`, { fontSize: 11 });

      // Right card: Watershed & Detention Peak
      ctx.shape(townLayer, "rect", { x: 382, y: 40, width: 222, height: 310, rx: 14, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-panel-stroke)" });
      ctx.shape(townLayer, "text", { x: 493, y: 66, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `Watershed (${areaHa} ha)`);
      // Impervious pavement vs park green strip
      const impW = (impPct / 100) * 180;
      ctx.shape(townLayer, "rect", { x: 403, y: 84, width: impW, height: 48, rx: 4, fill: "#475569" });
      ctx.shape(townLayer, "rect", { x: 403 + impW, y: 84, width: 180 - impW, height: 48, rx: 4, fill: "#0f6e56" });
      ctx.shape(townLayer, "text", { x: 493, y: 152, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, `Paved ${impPct}% · C = ${C_runoff.toFixed(2)}`);

      // Peak runoff bar
      const qBarH = clamp((Q_peak / 8) * 110, 8, 120);
      ctx.shape(townLayer, "rect", { x: 460, y: 280 - qBarH, width: 66, height: qBarH, rx: 6, fill: Q_peak > 4.2 ? "var(--civ-svg-coral)" : "var(--civ-svg-blue)" });
      callout(ctx, townLayer, 493, 188, `Q = ${Q_peak.toFixed(2)} m³/s`, { fontSize: 12 });

      const impX = 410 + ((impPct - 15) / 80) * 180;
      ctx.shape(townLayer, "line", { x1: 410, y1: 318, x2: 590, y2: 318, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(tcHandle, px, py);
      moveHandle(impHandle, impX, 318);

      addReadout(ctx, [
        ["Return Period", `${stormYr}-Year Storm (t_c=${tcMin}m)`],
        ["Rain Intensity i", `${iNow.toFixed(1)} mm/hr`],
        ["Runoff Coeff C", `${C_runoff.toFixed(2)} (${impPct}% paved)`],
        ["Peak Q = C·i·A", `${Q_peak.toFixed(2)} m³/s`, Q_peak > 4.2 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(`🌧️ Q_peak = C·i·A = ${Q_peak.toFixed(2)} m³/s — green parks cut runoff coeff C!`, Q_peak > 4.2 ? "warn" : "good");
    }

    const stormChips = ctx.chipGroup(
      [
        { value: "10", label: "10-yr Storm" },
        { value: "100", label: "100-yr Storm" },
      ],
      "10",
      (v) => {
        stormYr = Number(v);
        render();
      },
    );
    ctrlRow(ctx, [stormChips]);
    render();
  }

  // 4.9: Precast Prestressed Camber Tendon
  function mountPrestressedCamber(ctx) {
    const svg = ctx.svg("Prestressed concrete girder camber and stress profile", "0 0 640 400");
    ctx.stage.append(svg);

    let ecc_mm = 220; // 0 .. 340 mm downward tendon eccentricity
    let P_kN = 1000; // 300 .. 1700 kN jacking force
    const h = 900, b = 360, M_dead = 420; // kN·m
    const A = b * h; // 324,000 mm^2
    const I = (b * Math.pow(h, 3)) / 12; // 2.187e10 mm^4
    const S = I / (h / 2); // 4.86e7 mm^3

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const beamLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const stressLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const xL = 70, xR = 390, midY = 200;

    const eccHandle = ctx.handle(svg, 230, midY + 40, {
      color: "#9a4708",
      r: 12,
      hitR: 25,
      label: "e",
      pulse: true,
      attrs: { "aria-label": "Drag parabolic prestress tendon eccentricity e" },
      onDrag: {
        onMove(_x, y) {
          ecc_mm = Math.round(clamp((y - midY) * 5.2, 0, 340));
          render();
        },
      },
    });
    const pHandle = ctx.handle(svg, 500, 318, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "P",
      attrs: { "aria-label": "Drag prestress jacking force P" },
      onDrag: {
        onMove(x) {
          P_kN = Math.round(clamp(((x - 426) / 160) * 1400 + 300, 300, 1700));
          render();
        },
      },
    });

    function render() {
      beamLayer.replaceChildren();
      stressLayer.replaceChildren();

      // Stresses in MPa (N/mm^2), compression positive
      const sigAxial = (P_kN * 1000) / A;
      const sigPreBend = (P_kN * 1000 * ecc_mm) / S;
      const sigDead = (M_dead * 1e6) / S;
      const sigTop = sigAxial - sigPreBend + sigDead;
      const sigBot = sigAxial + sigPreBend - sigDead;

      // Net camber (mm upward)
      const camberMm = ((P_kN * 1000 * ecc_mm - M_dead * 1e6 * 0.9) / 1e8) * 14;
      const camPx = clamp(camberMm * 0.6, -24, 24);

      drawSupport(ctx, beamLayer, xL, midY + 48, "pin");
      drawSupport(ctx, beamLayer, xR, midY + 48, "roller");

      // Cambered girder polygon
      const ptsTop = [], ptsBot = [];
      for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        const x = lerp(xL, xR, u);
        const dy = -camPx * 4 * u * (1 - u);
        ptsTop.push([x, midY - 46 + dy]);
        ptsBot.push([x, midY + 46 + dy]);
      }
      ctx.shape(beamLayer, "polygon", {
        points: [...ptsTop, ...ptsBot.reverse()].map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
        fill: "var(--civ-svg-concrete)",
        stroke: "var(--civ-svg-concrete-stroke)",
        "stroke-width": 2.2,
      });

      // Parabolic prestress tendon
      const ePx = ecc_mm / 5.2;
      const tendPts = [];
      for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        const x = lerp(xL, xR, u);
        const dy = (-camPx + ePx) * 4 * u * (1 - u);
        tendPts.push([x, midY + dy]);
      }
      ctx.shape(beamLayer, "path", { d: pathFromPoints(tendPts), fill: "none", stroke: "#9a4708", "stroke-width": 4.5 });

      // Right card: Mid-span stress diagram
      ctx.shape(stressLayer, "rect", { x: 416, y: 40, width: 188, height: 320, rx: 14, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-panel-stroke)" });
      ctx.shape(stressLayer, "text", { x: 510, y: 66, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Mid-Span Stress (MPa)");
      const sx0 = 492, syT = 92, syB = 260;
      ctx.shape(stressLayer, "line", { x1: sx0, y1: syT, x2: sx0, y2: syB, stroke: "var(--civ-svg-axis)", "stroke-width": 2 });
      const dxT = clamp(sigTop * 4.5, -55, 78);
      const dxB = clamp(sigBot * 4.5, -55, 78);
      ctx.shape(stressLayer, "polygon", {
        points: `${sx0},${syT} ${sx0 + dxT},${syT} ${sx0 + dxB},${syB} ${sx0},${syB}`,
        fill: sigBot < 0 ? "var(--civ-svg-coral-soft)" : "var(--civ-svg-green-soft)",
        stroke: sigBot < 0 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)",
        "stroke-width": 2.4,
      });
      callout(ctx, stressLayer, 510, 282, `Bot: ${sigBot.toFixed(1)} MPa`, { fontSize: 11.5, color: sigBot < 0 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)" });

      const pX = 426 + ((P_kN - 300) / 1400) * 160;
      ctx.shape(stressLayer, "line", { x1: 426, y1: 326, x2: 586, y2: 326, stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(eccHandle, 230, midY - camPx + ePx);
      moveHandle(pHandle, pX, 326);

      const safe = sigBot >= 0 && sigTop >= -1.5 && sigBot <= 24 && sigTop <= 24;
      addReadout(ctx, [
        ["Force P / Ecc e", `${P_kN} kN · e=${ecc_mm} mm`],
        ["Top Stress σ_top", `${sigTop.toFixed(1)} MPa`],
        ["Bot Stress σ_bot", `${sigBot.toFixed(1)} MPa`, sigBot < 0 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
        ["Net Camber", `${camberMm >= 0 ? "+" : ""}${camberMm.toFixed(1)} mm`],
      ]);
      ctx.status(safe ? `🏹 Precompression prevents bottom tension cracks (σ_bot=${sigBot.toFixed(1)} MPa ≥ 0)!` : sigBot < 0 ? "⚠️ Bottom tension crack! Increase P or drape tendon e lower!" : "⚠️ Over-compressed concrete! Reduce P or e!", safe ? "good" : "warn");
    }

    const optBtn = ctx.btn("Optimal Prestress", () => {
      P_kN = 1050;
      ecc_mm = 260;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [optBtn]);
    render();
  }

  const chapters = [
    {
      id: "continuous-beam-3moment",
      tier: "ug",
      icon: "〰️",
      title: "Continuous Beam (3-Moment)",
      prompt: "Drag middle support pier B and point load P to solve the indeterminate 3-moment equation!",
      speech: {
        en: "Slide the middle pier and moving load to solve Clapeyron's three-moment equation for continuous beams!",
        fr: "Déplace l’appui central et la charge pour résoudre l’équation des trois moments sur poutre continue !",
        zh: "移动中间支墩和集中荷载，求解超静定连续梁的三弯矩方程！",
        yue: "移動中間橋墩同集中荷載，解超靜定連續樑嘅三彎矩方程！",
      },
      biggerIdea: {
        summary: "A continuous beam across three supports is statically indeterminate! Compatibility of slope continuity at middle pier B gives Clapeyron's 3-moment equation, creating negative hogging moment that lowers mid-span peaks.",
        formula: "M_A L₁ + 2M_B(L₁+L₂) + M_C L₂ = −6(A₁a₁/L₁ + A₂b₂/L₂)",
        note: "Making spans equal (6m / 6m) balances negative pier moment against positive span moments.",
      },
      mount: (ctx) => mountContinuousBeam3Moment(wrapCtx(ctx)),
    },
    {
      id: "influence-lines-truck",
      tier: "ug",
      icon: "🚛",
      title: "Moving-Truck Influence Lines",
      prompt: "Drive the two-axle design truck across the girder to map peak reaction and moment!",
      speech: {
        en: "Drive the truck across the bridge and move section C to find the maximum bending moment on the influence line!",
        fr: "Conduis le camion sur le pont et déplace la section C pour lire le moment maximal sur la ligne d’influence !",
        zh: "开着双轴卡车驶过桥梁并拖动截面C，观察弯矩影响线及最不利荷载位置！",
        yue: "揸住雙軸貨車行過橋面再郁截面C，睇下彎矩影響線同最大彎矩點！",
      },
      biggerIdea: {
        summary: "An influence line η_M(x) shows the moment at fixed section C caused by a unit 1 kN load at moving coordinate x. Multiplying axle weights by influence ordinates gives exact live moment M_C = Σ P_i η_M(x_i)!",
        formula: "M_C = Σ P_i · η_M(x_i)",
        note: "By Müller-Breslau's principle, the influence line for moment has a triangular kink at cut C.",
      },
      mount: (ctx) => mountInfluenceLines(wrapCtx(ctx)),
    },
    {
      id: "whitney-stress-block",
      tier: "ug",
      icon: "🧱",
      title: "RC Whitney Stress Block M_n",
      prompt: "Drag steel rebar area A_s and depth d to check under-reinforced ductility & φM_n!",
      speech: {
        en: "Adjust rebar area and depth to inspect Whitney's compression block and ensure ductile steel yielding!",
        fr: "Ajuste la section d’acier et la hauteur utile pour vérifier le bloc de Whitney et la ductilité !",
        zh: "调节钢筋面积与有效高度，计算混凝土受压惠特尼矩形应力块与抗弯承载力！",
        yue: "調較鋼筋面積同有效深度，計算惠特尼受壓應力塊同抗彎承載力！",
      },
      biggerIdea: {
        summary: "At ultimate bending strength, concrete's nonlinear parabolic compression zone simplifies to Whitney's equivalent rectangular block of depth a = A_s f_y / (0.85 f'_c b). Keeping ε_t ≥ 0.005 guarantees ductile warning!",
        formula: "a = A_s f_y / (0.85 f'_c b),   M_n = A_s f_y (d − a/2)",
        note: "Over-reinforcing makes brittle concrete crush before steel yields, dropping ACI φ from 0.90 to 0.65.",
      },
      mount: (ctx) => mountWhitneyStressBlock(wrapCtx(ctx)),
    },
    {
      id: "steel-ltb-plastic-hinge",
      tier: "ug",
      icon: "🔩",
      title: "Steel LTB & Plastic Hinge Z_x",
      prompt: "Drag unbraced span L_b to move between Plastic M_p, Inelastic LTB, and Elastic Buckling!",
      speech: {
        en: "Slide the unbraced beam length across the buckling curve to see when steel reaches full plastic hinge capacity!",
        fr: "Fais glisser la longueur non contreventée pour passer de la rotule plastique au déversement !",
        zh: "沿屈曲曲线拖动无支撑长度，比较塑性铰弯矩与弹性侧向扭转屈曲！",
        yue: "沿屈曲曲線拖動無支撐跨度，睇下塑性鉸同側向扭轉屈曲嘅分界！",
      },
      biggerIdea: {
        summary: "Short braced steel I-beams (L_b ≤ L_p) yield across their entire cross-section into a plastic hinge M_p = F_y Z_x. Long unbraced compression flanges buckle sideways and twist (LTB) before yielding!",
        formula: "M_p = F_y Z_x,   M_cr ∝ C_b (π/L_b)√(E I_y G J + …)",
        note: "Floor deck joists act as lateral braces that keep L_b below L_p so beams deliver 100% plastic strength.",
      },
      mount: (ctx) => mountSteelLTB(wrapCtx(ctx)),
    },
    {
      id: "terzaghi-consolidation",
      tier: "ug",
      icon: "⏳",
      title: "Terzaghi 1D Consolidation",
      prompt: "Drag time t and switch drainage paths to watch clay pore pressure drain into settlement!",
      speech: {
        en: "Advance consolidation time and compare single vs double sand drainage to watch clay settle!",
        fr: "Fais avancer le temps de consolidation pour observer la dissipation de pression interstitielle et le tassement !",
        zh: "推进固结时间并对比单面与双面排水，观察超孔隙水压消散与沉降进程！",
        yue: "推前固結時間再對比單面同雙面排水，睇下孔隙水壓消散同沉降！",
      },
      biggerIdea: {
        summary: "Saturated clay squeezes out pore water slowly via 1D diffusion ∂u/∂t = c_v ∂²u/∂z². Because time factor T_v = c_v t / H_dr² scales inversely with H_dr², double drainage speeds settlement by 4×!",
        formula: "∂u/∂t = c_v ∂²u/∂z²,   T_v = c_v t / H_dr²",
        note: "Prefabricated vertical drains (wick drains) shorten H_dr so soft clay settles in months instead of decades.",
      },
      mount: (ctx) => mountTerzaghiConsolidation(wrapCtx(ctx)),
    },
    {
      id: "bishop-slope-stability",
      tier: "ug",
      icon: "⛰️",
      title: "Bishop Slip-Circle Stability",
      prompt: "Drag slip-circle center O to search for the critical minimum Factor of Safety!",
      speech: {
        en: "Drag the slip-circle center across the slope to search for the lowest Bishop Factor of Safety!",
        fr: "Déplace le centre du cercle de glissement pour trouver le facteur de sécurité minimal de Bishop !",
        zh: "拖动滑动圆弧圆心位置，用毕肖普条分法搜寻最危险滑裂面安全系数！",
        yue: "拖動滑動圓弧圓心位置，用畢肖普條分法搵出最危險安全系數！",
      },
      biggerIdea: {
        summary: "Slope engineers slice potential cylindrical landslides into vertical wedges and iterate Bishop's moment equilibrium equation until resisting shear strength balances driving gravity.",
        formula: "FS = Σ [c'b + (W − ub)tanφ'] / [m_α Σ W sinα]",
        note: "Rising groundwater pore pressure (r_u) reduces effective friction and shrinks FS rapidly.",
      },
      mount: (ctx) => mountBishopSlope(wrapCtx(ctx)),
    },
    {
      id: "hardy-cross-pipe-loop",
      tier: "ug",
      icon: "🚰",
      title: "Hardy-Cross Pipe Network",
      prompt: "Step Hardy-Cross ΔQ iterations and adjust demand draw until loop head loss closes to zero!",
      speech: {
        en: "Step Hardy-Cross flow corrections until head loss around the city water pipe loop balances to zero!",
        fr: "Itère la correction de Hardy-Cross jusqu’à annuler la somme des pertes de charge dans la boucle !",
        zh: "逐步迭代哈代-克罗斯流量修正值，使城市供水环网闭合水头损失趋零！",
        yue: "逐步迭代哈代-克羅斯流量修正，令供水環網閉合水頭損失歸零！",
      },
      biggerIdea: {
        summary: "Around any closed water main loop, Kirchhoff's potential law demands Σ h_f = 0. Hardy-Cross linearizes Darcy/Hazen-Williams friction h_f = K Q|Q| to converge loop flows in just a few passes!",
        formula: "ΔQ = −Σ K Q|Q| / (2 Σ K|Q|)",
        note: "Modern EPANET solvers extend Hardy-Cross to thousands of city pipe loops using sparse Newton-Raphson.",
      },
      mount: (ctx) => mountHardyCross(wrapCtx(ctx)),
    },
    {
      id: "urban-idf-runoff",
      tier: "ug",
      icon: "🌧️",
      title: "Urban Storm IDF & Rational Q",
      prompt: "Drag watershed impervious cover % and storm duration t_c on the IDF curve to size runoff!",
      speech: {
        en: "Slide storm duration on the IDF curve and adjust paved area to compute peak urban flood runoff!",
        fr: "Ajuste la durée d’averse sur la courbe IDF et l’imperméabilisation pour calculer le débit de pointe !",
        zh: "沿暴雨IDF曲线拖动历时并调节不透水面积率，计算城市径流洪峰流量！",
        yue: "沿暴雨IDF曲線拖動歷時同調較路面不透水率，計出城市洪峰流量！",
      },
      biggerIdea: {
        summary: "Short intense bursts deliver higher rainfall intensity i(t_c, T), while roofs and asphalt raise runoff coefficient C. Green parks soak up rain and shave peak storm sewer demand!",
        formula: "Q_peak = C · i(t_c, T) · A",
        note: "Design engineers balance 10-year storm pipes against 100-year overland flood safety channels.",
      },
      mount: (ctx) => mountUrbanIdfRunoff(wrapCtx(ctx)),
    },
    {
      id: "prestressed-camber-tendon",
      tier: "ug",
      icon: "🏹",
      title: "Prestressed Camber Tendon",
      prompt: "Drag parabolic tendon eccentricity e and jacking force P to cancel dead-load sag!",
      speech: {
        en: "Drape the prestressing tendon lower and dial jacking force P to arch the girder upward and prevent cracks!",
        fr: "Abaisse le câble de précontrainte et règle la tension P pour créer une contre-flèche sans fissuration !",
        zh: "下弯预应力钢束并调节张拉力，产生向上反拱抵消自重拉应力避免开裂！",
        yue: "拉低預應力鋼索偏心距同調較張拉力，產生反拱抵消自重避免裂縫！",
      },
      biggerIdea: {
        summary: "Pulling a draped high-strength steel tendon puts the concrete beam under axial compression P/A plus upward bending moment P·e, canceling downward dead-load tension at the bottom fiber!",
        formula: "σ = P/A ± P e y / I ∓ M y / I",
        note: "Prestressing lets slender highway bridge girders span twice as far as ordinary reinforced concrete.",
      },
      mount: (ctx) => mountPrestressedCamber(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("civil", "u4-indeterminate-geotech-hydrology", chapters);
  }
})();
