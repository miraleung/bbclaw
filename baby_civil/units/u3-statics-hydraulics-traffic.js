/* Unit 3 (High School): Statics, Beam Diagrams, Hydraulics & Traffic (9 chapters). */
(() => {
  const S = window.StemStudio;
  const EC = window.StemEngines?.common;
  const EF = window.StemEngines?.fields;
  const K = window.BabyCivilKit;
  const { clamp, lerp, safeDiv, fmt, solveLinear, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout, svgBtn, drawSupport } = K;

  // 3.1: Method of Joints Truss Solver
  function mountMethodOfJoints(ctx) {
    const svg = ctx.svg("5-joint truss solver with method of joints free-body inspector", "0 0 640 400");
    ctx.stage.append(svg);

    let apexLoadY = 80; // kN down
    let apexLoadX = 0; // kN right
    let selectedJoint = 2; // 0:L, 1:MidBot, 2:Top, 3:R, 4:TopR? Use 5-joint symmetrical roof truss (0=L(0,0), 1=BotMid(4,0), 2=R(8,0), 3=TopL(2,2.5), 4=TopR(6,2.5))

    //Wait: use clean 5-joint Howe/Warren roof truss:
    // Joints (m): J0=(0,0) pin, J1=(4,0), J2=(8,0) roller, J3=(2,2.6), J4=(6,2.6)
    // Members (7 = 2*5 - 3): [0,1], [1,2], [0,3], [3,1], [3,4], [1,4], [4,2]
    const nodesM = [
      [0, 0],
      [4, 0],
      [8, 0],
      [2, 2.6],
      [6, 2.6],
    ];
    const members = [
      [0, 1],
      [1, 2],
      [0, 3],
      [3, 1],
      [3, 4],
      [1, 4],
      [4, 2],
    ];

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const trussLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const jointLayer = ctx.shape(svg, "g", {});
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const toPx = (xm, ym) => [110 + xm * 52, 286 - ym * 56];

    const loadHandle = ctx.handle(svg, toPx(2, 2.6)[0], toPx(2, 2.6)[1] - 58, {
      color: "#be123c",
      r: 12,
      hitR: 25,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag joint 3 load magnitude and lateral push" },
      onDrag: {
        onMove(x, y) {
          const [jx, jy] = toPx(2, 2.6);
          apexLoadX = Math.round(clamp((x - jx) * 0.7, -45, 45));
          apexLoadY = Math.round(clamp((jy - y) * 1.4, 20, 120));
          render();
        },
      },
    });

    function solveTruss() {
      // Unknowns: 7 bar axial forces + Rx0, Ry0, Ry2 = 10 unknowns -> 10 eqs (2 per joint)
      const A = Array.from({ length: 10 }, () => new Array(10).fill(0));
      const b = new Array(10).fill(0);

      members.forEach(([i, j], mIdx) => {
        const dx = nodesM[j][0] - nodesM[i][0];
        const dy = nodesM[j][1] - nodesM[i][1];
        const L = Math.hypot(dx, dy);
        const cx = dx / L, cy = dy / L;
        // Tension pulls joint i toward j, and pulls joint j toward i
        A[2 * i][mIdx] += cx;
        A[2 * i + 1][mIdx] += cy;
        A[2 * j][mIdx] -= cx;
        A[2 * j + 1][mIdx] -= cy;
      });
      // Reactions: Rx0 (col 7), Ry0 (col 8), Ry2 (col 9)
      A[0][7] = 1;
      A[1][8] = 1;
      A[2 * 2 + 1][9] = 1;

      // External load at Joint 3 (Top-Left): Fx = apexLoadX, Fy = -apexLoadY
      b[2 * 3] = -apexLoadX;
      b[2 * 3 + 1] = apexLoadY;

      const sol = solveLinear(A, b);
      return {
        forces: sol.slice(0, 7),
        Rx0: sol[7],
        Ry0: sol[8],
        Ry2: sol[9],
      };
    }

    function render() {
      trussLayer.replaceChildren();
      jointLayer.replaceChildren();
      labelLayer.replaceChildren();

      const { forces, Rx0, Ry0, Ry2 } = solveTruss();

      // Supports
      const p0 = toPx(...nodesM[0]);
      const p2 = toPx(...nodesM[2]);
      drawSupport(ctx, trussLayer, p0[0], p0[1], "pin");
      drawSupport(ctx, trussLayer, p2[0], p2[1], "roller");

      members.forEach(([i, j], idx) => {
        const [x1, y1] = toPx(...nodesM[i]);
        const [x2, y2] = toPx(...nodesM[j]);
        const N = forces[idx];
        const col = Math.abs(N) < 0.8 ? "var(--civ-svg-muted)" : N > 0 ? "var(--civ-svg-amber)" : "var(--civ-svg-blue)";
        const w = clamp(4 + Math.abs(N) * 0.06, 4, 12);
        ctx.shape(trussLayer, "line", { x1, y1, x2, y2, stroke: col, "stroke-width": w, "stroke-linecap": "round" });
        const mx = (x1 + x2) * 0.5;
        const my = (y1 + y2) * 0.5;
        const tag = Math.abs(N) < 0.8 ? "0" : `${N > 0 ? "+" : ""}${N.toFixed(0)}`;
        callout(ctx, labelLayer, mx, my, tag, { fontSize: 10.5, padX: 5, padY: 2, color: col });
      });

      // Joint buttons + highlight selected joint FBD circle
      nodesM.forEach((pt, idx) => {
        const [jx, jy] = toPx(...pt);
        const sel = idx === selectedJoint;
        const g = svgBtn(ctx, jointLayer, `Inspect joint J${idx + 1} equilibrium`, () => {
          selectedJoint = idx;
          ctx.sfx.pop();
          render();
        });
        ctx.shape(g, "circle", { cx: jx, cy: jy, r: 22, fill: "transparent" });
        if (sel) {
          ctx.shape(g, "circle", { cx: jx, cy: jy, r: 17, fill: "none", stroke: "var(--civ-svg-violet)", "stroke-width": 3, "stroke-dasharray": "4 3" });
        }
        ctx.shape(g, "circle", { cx: jx, cy: jy, r: 10, fill: sel ? "#6d28d9" : "var(--civ-svg-panel)", stroke: "var(--civ-svg-ink)", "stroke-width": 2.4 });
        ctx.shape(g, "text", { x: jx, y: jy + 4, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: sel ? "#ffffff" : "var(--civ-svg-ink)" }, `J${idx + 1}`);
      });

      // Load vector at Joint 3
      const [l3x, l3y] = toPx(...nodesM[3]);
      const hx = l3x + apexLoadX / 0.7;
      const hy = l3y - apexLoadY / 1.4;
      drawArrow(ctx, labelLayer, hx, hy, l3x, l3y - 12, "var(--civ-svg-coral)", { width: 4.5 });
      moveHandle(loadHandle, hx, hy);

      // Selected joint member summary
      const inc = [];
      members.forEach(([a, b], mIdx) => {
        if (a === selectedJoint || b === selectedJoint) {
          const other = a === selectedJoint ? b : a;
          inc.push(`J${other + 1}:${forces[mIdx] >= 0 ? "+" : ""}${forces[mIdx].toFixed(0)}`);
        }
      });

      addReadout(ctx, [
        ["Selected Joint", `J${selectedJoint + 1} (${inc.join(", ")})`],
        ["Reactions", `Ry1=${Ry0.toFixed(0)} · Ry3=${Ry2.toFixed(0)} kN`],
        ["Applied Load", `Px=${apexLoadX} · Py=${apexLoadY} kN`],
      ]);
      ctx.status(`📐 Method of Joints at J${selectedJoint + 1}: ΣFx=0, ΣFy=0 · Orange=+Tension, Blue=−Comp`, "good");
    }

    const resetBtn = ctx.btn("Vertical Load Only", () => {
      apexLoadX = 0;
      apexLoadY = 80;
      ctx.sfx.pop();
      render();
    }, { primary: true });
    ctrlRow(ctx, [resetBtn]);
    render();
  }

  // 3.2: Shear-Force & Bending-Moment Diagrams (StemEngines.fields.beamBending)
  function mountShearMomentDiagrams(ctx) {
    const svg = ctx.svg("Shear force V(x) and bending moment M(x) diagram workbench", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "simply-supported";
    let loadFrac = 0.55;
    let loadKN = 40;
    const spanM = 6;

    ctx.shape(svg, "rect", { x: 20, y: 16, width: 600, height: 112, rx: 14, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const beamLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const vAxesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const mAxesLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const xL = 76, xR = 564, beamY = 84;

    const loadHandle = ctx.handle(svg, lerp(xL, xR, loadFrac), 44, {
      color: "#be123c",
      r: 12,
      hitR: 25,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag point load along beam" },
      onDrag: {
        onMove(x, y) {
          loadFrac = clamp((x - xL) / (xR - xL), 0.12, 0.88);
          loadKN = Math.round(clamp((beamY - y) * 1.3, 15, 70));
          render();
        },
      },
    });

    function render() {
      beamLayer.replaceChildren();
      vAxesLayer.replaceChildren();
      mAxesLayer.replaceChildren();
      plotLayer.replaceChildren();

      const lx = lerp(xL, xR, loadFrac);
      const hy = clamp(beamY - loadKN / 1.3, 28, 68);

      if (mode === "simply-supported") {
        drawSupport(ctx, beamLayer, xL, beamY + 6, "pin");
        drawSupport(ctx, beamLayer, xR, beamY + 6, "roller");
      } else {
        ctx.shape(beamLayer, "rect", { x: xL - 18, y: beamY - 26, width: 18, height: 56, rx: 3, fill: "var(--civ-svg-slate)" });
      }
      ctx.shape(beamLayer, "line", { x1: xL, y1: beamY, x2: xR, y2: beamY, stroke: "var(--civ-svg-ink)", "stroke-width": 8, "stroke-linecap": "round" });
      drawArrow(ctx, beamLayer, lx, hy, lx, beamY - 6, "var(--civ-svg-coral)", { width: 4.5 });
      moveHandle(loadHandle, lx, hy);

      const samples = 60;
      const vPts = [], mPts = [];
      let vMax = 1, mMax = 1, vPeak = 0, mPeak = 0, wMax = 0;

      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const res = EF.beamBending(u, loadFrac, loadKN * 1000, spanM, 2e6, mode);
        const vKN = res.shear / 1000;
        const mKNm = res.moment / 1000;
        vPts.push([u * spanM, vKN]);
        mPts.push([u * spanM, mKNm]);
        vMax = Math.max(vMax, Math.abs(vKN) * 1.2);
        mMax = Math.max(mMax, Math.abs(mKNm) * 1.2);
        vPeak = Math.max(vPeak, Math.abs(vKN));
        if (Math.abs(mKNm) > Math.abs(mPeak)) mPeak = mKNm;
        wMax = Math.max(wMax, Math.abs(res.deflection) * 1000);
      }

      const vMap = EC.axes(ctx, vAxesLayer, { x: 48, y: 136, w: 266, h: 242 }, { x: [0, spanM], y: [-vMax, vMax] }, { xLabel: "x (m)", yLabel: "V (kN)", yTicks: 4, xTicks: 4 });
      const mMap = EC.axes(ctx, mAxesLayer, { x: 338, y: 136, w: 274, h: 242 }, { x: [0, spanM], y: [-mMax, mMax] }, { xLabel: "x (m)", yLabel: "M (kN·m)", yTicks: 4, xTicks: 4 });

      const vy0 = vMap.toSvgY(0);
      const vD = `M ${vMap.toSvgX(0).toFixed(1)} ${vy0.toFixed(1)} ` + vPts.map((p) => `L ${vMap.toSvgX(p[0]).toFixed(1)} ${vMap.toSvgY(p[1]).toFixed(1)}`).join(" ") + ` L ${vMap.toSvgX(spanM).toFixed(1)} ${vy0.toFixed(1)} Z`;
      ctx.shape(plotLayer, "path", { d: vD, fill: "var(--civ-svg-blue-soft)", stroke: "var(--civ-svg-blue)", "stroke-width": 2.6 });

      const my0 = mMap.toSvgY(0);
      const mD = `M ${mMap.toSvgX(0).toFixed(1)} ${my0.toFixed(1)} ` + mPts.map((p) => `L ${mMap.toSvgX(p[0]).toFixed(1)} ${mMap.toSvgY(p[1]).toFixed(1)}`).join(" ") + ` L ${mMap.toSvgX(spanM).toFixed(1)} ${my0.toFixed(1)} Z`;
      ctx.shape(plotLayer, "path", { d: mD, fill: "var(--civ-svg-amber-soft)", stroke: "var(--civ-svg-amber)", "stroke-width": 2.6 });

      addReadout(ctx, [
        ["Load Pos a", `${(loadFrac * spanM).toFixed(2)} m (P=${loadKN} kN)`],
        ["Peak Shear |V|", `${vPeak.toFixed(1)} kN`, "var(--civ-svg-blue)"],
        ["Peak Moment M", `${mPeak.toFixed(1)} kN·m`, "var(--civ-svg-amber)"],
        ["Mid/Tip Defl.", `${wMax.toFixed(1)} mm`],
      ]);
      ctx.status(`📊 V(x) jumps by P=${loadKN} kN at x=${(loadFrac * spanM).toFixed(1)} m where M(x) peaks!`, "good");
    }

    const modeChips = ctx.chipGroup(
      [
        { value: "simply-supported", label: "Simply Supported" },
        { value: "cantilever", label: "Cantilever" },
      ],
      "simply-supported",
      (v) => {
        mode = v;
        render();
      },
    );
    ctrlRow(ctx, [modeChips]);
    render();
  }

  // 3.3: Centroid & Second Moment of Area I_xx (I-Beam & T-Beam)
  function mountCentroidMomentInertia(ctx) {
    const svg = ctx.svg("Steel I-beam and T-beam centroid and I_xx parallel axis calculator", "0 0 640 400");
    ctx.stage.append(svg);

    let secType = "ibeam"; // "ibeam" | "tbeam"
    let bf_mm = 180; // 90 .. 260 mm flange width
    let hw_mm = 200; // 100 .. 280 mm web clear height
    const tf = 20; // mm flange thickness
    const tw = 16; // mm web thickness

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    // Right card appended BEFORE chartLayer so bars & labels are 100% visible!
    ctx.shape(svg, "rect", { x: 382, y: 40, width: 218, height: 320, rx: 14, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "text", { x: 491, y: 66, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Parallel-Axis I_xx");
    const secLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const chartLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const cx = 200, botY = 340, scale = 0.85; // 1 mm -> 0.85 px

    const bfHandle = ctx.handle(svg, cx + (bf_mm * scale) / 2, botY - (hw_mm + 2 * tf) * scale, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "bf",
      pulse: true,
      attrs: { "aria-label": "Drag flange width bf" },
      onDrag: {
        onMove(x) {
          bf_mm = Math.round(clamp(((x - cx) * 2) / scale, 90, 260));
          render();
        },
      },
    });
    const hwHandle = ctx.handle(svg, cx, botY - (hw_mm + 2 * tf) * scale, {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "hw",
      attrs: { "aria-label": "Drag web height hw" },
      onDrag: {
        onMove(_x, y) {
          const totalH = (botY - y) / scale;
          hw_mm = Math.round(clamp(totalH - (secType === "ibeam" ? 2 * tf : tf), 100, 270));
          render();
        },
      },
    });

    function render() {
      secLayer.replaceChildren();
      chartLayer.replaceChildren();

      // Build rectangles from bottom (y=0 upward in mm)
      const rects = [];
      if (secType === "ibeam") {
        rects.push({ name: "Bot Flange", b: bf_mm, h: tf, yc: tf / 2 });
        rects.push({ name: "Web", b: tw, h: hw_mm, yc: tf + hw_mm / 2 });
        rects.push({ name: "Top Flange", b: bf_mm, h: tf, yc: tf + hw_mm + tf / 2 });
      } else {
        rects.push({ name: "Web", b: tw, h: hw_mm, yc: hw_mm / 2 });
        rects.push({ name: "Top Flange", b: bf_mm, h: tf, yc: hw_mm + tf / 2 });
      }

      const totH = secType === "ibeam" ? hw_mm + 2 * tf : hw_mm + tf;
      let sumA = 0, sumAy = 0;
      for (const r of rects) {
        r.A = r.b * r.h;
        sumA += r.A;
        sumAy += r.A * r.yc;
      }
      const yBar = sumAy / sumA;
      let I0Sum = 0, Ad2Sum = 0;
      for (const r of rects) {
        r.I0 = (r.b * Math.pow(r.h, 3)) / 12;
        r.d = r.yc - yBar;
        r.Ad2 = r.A * r.d * r.d;
        I0Sum += r.I0;
        Ad2Sum += r.Ad2;
      }
      const Ixx = I0Sum + Ad2Sum; // mm^4
      const cMax = Math.max(yBar, totH - yBar);
      const Sx = Ixx / cMax; // mm^3

      for (const r of rects) {
        const wPx = r.b * scale;
        const hPx = r.h * scale;
        const yTopPx = botY - (r.yc + r.h / 2) * scale;
        ctx.shape(secLayer, "rect", {
          x: cx - wPx / 2,
          y: yTopPx,
          width: wPx,
          height: hPx,
          rx: 2,
          fill: "var(--civ-svg-blue)",
          stroke: "#0f172a",
          "stroke-width": 2,
        });
      }

      // Neutral axis dashed line
      const naY = botY - yBar * scale;
      ctx.shape(secLayer, "line", { x1: 60, y1: naY, x2: 350, y2: naY, stroke: "var(--civ-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "7 4" });
      callout(ctx, secLayer, 92, naY - 14, `ȳ = ${yBar.toFixed(0)} mm`, { fontSize: 11, color: "var(--civ-svg-coral)" });

      // Parallel-axis bar chart
      const pctAd2 = (Ad2Sum / Ixx) * 100;
      const pctI0 = 100 - pctAd2;
      const barBaseY = 306;
      const hAd2 = (pctAd2 / 100) * 180;
      const hI0 = (pctI0 / 100) * 180;
      ctx.shape(chartLayer, "rect", { x: 422, y: barBaseY - hAd2, width: 54, height: hAd2, rx: 6, fill: "var(--civ-svg-green)" });
      ctx.shape(chartLayer, "rect", { x: 506, y: barBaseY - hI0, width: 54, height: hI0, rx: 6, fill: "var(--civ-svg-amber)" });
      ctx.shape(chartLayer, "text", { x: 449, y: 326, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, `ΣAd² (${pctAd2.toFixed(0)}%)`);
      ctx.shape(chartLayer, "text", { x: 533, y: 326, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, `ΣI₀ (${pctI0.toFixed(0)}%)`);

      const topYpx = botY - totH * scale;
      moveHandle(bfHandle, cx + (bf_mm * scale) / 2, topYpx + (tf * scale) / 2);
      moveHandle(hwHandle, cx, topYpx);

      addReadout(ctx, [
        ["Area A", `${(sumA / 100).toFixed(1)} cm²`],
        ["Centroid ȳ", `${yBar.toFixed(1)} mm`],
        ["I_xx", `${(Ixx / 1e4).toFixed(0)} cm⁴`, "var(--civ-svg-green)"],
        ["Section Mod S_x", `${(Sx / 1e3).toFixed(0)} cm³`],
      ]);
      ctx.status(`🔩 ${pctAd2.toFixed(0)}% of I_xx comes from the flanges' distance d² from ȳ!`, "good");
    }

    const secChips = ctx.chipGroup(
      [
        { value: "ibeam", label: "I-Beam" },
        { value: "tbeam", label: "T-Beam" },
      ],
      "ibeam",
      (v) => {
        secType = v;
        render();
      },
    );
    ctrlRow(ctx, [secChips]);
    render();
  }

  // 3.4 (Preserved): Dams & Hydrostatic Pressure
  function mountDamHydrostatics(ctx) {
    const svg = ctx.svg("Hydrostatic gravity dam stability simulator", "0 0 640 400");
    ctx.stage.append(svg);

    const baseY = 326;
    const heelX = 270;
    const damH_m = 20;
    const pxPerM = 11;
    let waterM = 15;
    let baseM = 12;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 20, y: baseY, width: 600, height: 54, rx: 8, fill: "var(--civ-svg-slate)" });
    const waterRect = ctx.shape(svg, "rect", { x: 20, y: baseY - 160, width: heelX - 20, height: 160, fill: "var(--civ-svg-water)", "fill-opacity": 0.48 });
    const pressureTri = ctx.shape(svg, "polygon", { fill: "var(--civ-svg-blue)", "fill-opacity": 0.35, stroke: "var(--civ-svg-blue)", "stroke-width": 2 });
    const damPoly = ctx.shape(svg, "polygon", { fill: "var(--civ-svg-concrete)", stroke: "var(--civ-svg-concrete-stroke)", "stroke-width": 2.5 });
    const thrustVec = ctx.shape(svg, "line", { stroke: "var(--civ-svg-coral)", "stroke-width": 4.5, "stroke-linecap": "round" });
    const weightVec = ctx.shape(svg, "line", { stroke: "var(--civ-svg-green)", "stroke-width": 4.5, "stroke-linecap": "round" });

    const waterHandle = ctx.handle(svg, 120, baseY - waterM * pxPerM, {
      color: "#0369a1",
      r: 12,
      hitR: 26,
      label: "H",
      pulse: true,
      attrs: { "aria-label": "Drag reservoir water level" },
      onDrag: {
        onMove(_x, y) {
          waterM = clamp((baseY - y) / pxPerM, 3, 19.5);
          render();
        },
      },
    });
    const toeHandle = ctx.handle(svg, heelX + baseM * pxPerM, baseY, {
      color: "#9a4708",
      r: 12,
      hitR: 26,
      label: "↔",
      attrs: { "aria-label": "Drag concrete dam toe width" },
      onDrag: {
        onMove(x) {
          baseM = clamp((x - heelX) / pxPerM, 5.5, 22);
          render();
        },
      },
    });

    function render() {
      const topW = 3.0;
      const damTopY = baseY - damH_m * pxPerM;
      const toeX = heelX + baseM * pxPerM;
      const crestX = heelX + topW * pxPerM;
      const waterY = baseY - waterM * pxPerM;

      waterRect.setAttribute("y", waterY);
      waterRect.setAttribute("height", baseY - waterY);

      const triW = waterM * 5.2;
      pressureTri.setAttribute("points", `${heelX},${waterY} ${heelX},${baseY} ${heelX - triW},${baseY}`);

      const rhoW = 9.81, rhoC = 23.5;
      const Fh = 0.5 * rhoW * waterM * waterM;
      const M_over = Fh * (waterM / 3);
      const W1 = topW * damH_m * rhoC;
      const x1 = baseM - topW / 2;
      const W2 = 0.5 * (baseM - topW) * damH_m * rhoC;
      const x2 = ((baseM - topW) * 2) / 3;
      const Wtot = W1 + W2;
      const M_resist = W1 * x1 + W2 * x2;

      const sfOver = M_resist / Math.max(1, M_over);
      const sfSlide = (0.65 * Wtot) / Math.max(1, Fh);
      const minSF = Math.min(sfOver, sfSlide);
      const unsafe = minSF < 1.5;

      const tipAngle = unsafe ? clamp((1.5 - minSF) * 14, 2, 12) : 0;
      damPoly.setAttribute("points", `${heelX},${damTopY} ${crestX},${damTopY} ${toeX},${baseY} ${heelX},${baseY}`);
      damPoly.setAttribute("transform", tipAngle ? `rotate(${tipAngle.toFixed(1)} ${toeX} ${baseY})` : "");
      damPoly.setAttribute("fill", unsafe ? "#fecaca" : "var(--civ-svg-concrete)");

      const fhY = baseY - (waterM / 3) * pxPerM;
      thrustVec.setAttribute("x1", heelX - clamp(Fh / 35, 18, 85));
      thrustVec.setAttribute("y1", fhY);
      thrustVec.setAttribute("x2", heelX - 4);
      thrustVec.setAttribute("y2", fhY);

      const cgX = heelX + baseM * 0.42 * pxPerM;
      weightVec.setAttribute("x1", cgX);
      weightVec.setAttribute("y1", baseY - 95);
      weightVec.setAttribute("x2", cgX);
      weightVec.setAttribute("y2", baseY - 22);

      moveHandle(waterHandle, 120, waterY);
      moveHandle(toeHandle, toeX, baseY);

      addReadout(ctx, [
        ["Water Depth H", `${waterM.toFixed(1)} m`],
        ["Hydro Thrust F_H", `${Fh.toFixed(0)} kN/m`, "var(--civ-svg-blue)"],
        ["Overturning SF", sfOver.toFixed(2), sfOver >= 1.5 ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
        ["Sliding SF", sfSlide.toFixed(2), sfSlide >= 1.5 ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
      ]);
      ctx.status(unsafe ? `⚠️ Dam Unsafe! SF = ${minSF.toFixed(2)} < 1.50 — widen base!` : `🌊 Stable Gravity Dam · SF = ${minSF.toFixed(2)} ≥ 1.50`, unsafe ? "danger" : "good");
    }

    const floodBtn = ctx.btn("Flash Flood (19m)", () => {
      waterM = 19;
      ctx.sfx.whoosh();
      render();
    });
    const widenBtn = ctx.btn("Safe Toe (16m)", () => {
      baseM = 16;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [widenBtn, floodBtn]);
    render();
  }

  // 3.5: Darcy's Law Groundwater Seepage
  function mountDarcySeepage(ctx) {
    const svg = ctx.svg("Darcy's law groundwater seepage through soil aquifer", "0 0 640 400");
    ctx.stage.append(svg);

    const SOILS = {
      clay: { name: "Clay", K: 0.02, color: "#7c4a1d" },
      sand: { name: "Silty Sand", K: 1.8, color: "#b45309" },
      gravel: { name: "Gravel", K: 24.0, color: "#64748b" },
    };
    let soilKey = "sand";
    let h1 = 14; // m upstream head
    let h2 = 5; // m downstream head
    const L_m = 40; // m seepage path

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const baseY = 340, xL = 136, xR = 504, pxPerM = 14;

    const upWater = ctx.shape(svg, "rect", { x: 30, width: xL - 30, fill: "var(--civ-svg-water)", opacity: 0.55 });
    const dnWater = ctx.shape(svg, "rect", { x: xR, width: 610 - xR, fill: "var(--civ-svg-water)", opacity: 0.55 });
    const soilBlock = ctx.shape(svg, "rect", { x: xL, y: 248, width: xR - xL, height: baseY - 248, rx: 6, stroke: "#0f172a", "stroke-width": 2 });
    const flowLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const h1Handle = ctx.handle(svg, 84, baseY - h1 * pxPerM, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "h₁",
      pulse: true,
      attrs: { "aria-label": "Drag upstream water head h1" },
      onDrag: {
        onMove(_x, y) {
          h1 = clamp((baseY - y) / pxPerM, 2, 19);
          render();
        },
      },
    });
    const h2Handle = ctx.handle(svg, 556, baseY - h2 * pxPerM, {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "h₂",
      attrs: { "aria-label": "Drag downstream water head h2" },
      onDrag: {
        onMove(_x, y) {
          h2 = clamp((baseY - y) / pxPerM, 2, 19);
          render();
        },
      },
    });

    function render() {
      const soil = SOILS[soilKey];
      const y1 = baseY - h1 * pxPerM;
      const y2 = baseY - h2 * pxPerM;
      upWater.setAttribute("y", y1);
      upWater.setAttribute("height", baseY - y1);
      dnWater.setAttribute("y", y2);
      dnWater.setAttribute("height", baseY - y2);
      soilBlock.setAttribute("fill", soil.color);

      flowLayer.replaceChildren();
      // Hydraulic gradient line + 3 piezometer standpipes
      ctx.shape(flowLayer, "line", { x1: xL, y1, x2: xR, y2, stroke: "var(--civ-svg-blue)", "stroke-width": 3, "stroke-dasharray": "7 4" });
      for (const frac of [0.25, 0.5, 0.75]) {
        const px = lerp(xL, xR, frac);
        const hLoc = lerp(h1, h2, frac);
        const py = baseY - hLoc * pxPerM;
        ctx.shape(flowLayer, "rect", { x: px - 6, y: 66, width: 12, height: 184, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-panel-stroke)", "stroke-width": 1.5 });
        ctx.shape(flowLayer, "rect", { x: px - 4, y: Math.min(250, py), width: 8, height: Math.max(0, 250 - py), fill: "var(--civ-svg-water)", opacity: 0.75 });
      }

      const iGrad = (h1 - h2) / L_m;
      const vDarcy = soil.K * iGrad; // m/day
      const dir = iGrad >= 0 ? 1 : -1;
      const aLen = clamp(Math.abs(vDarcy) * 14, 14, 70);
      if (Math.abs(iGrad) > 0.005) {
        for (const fy of [276, 308]) {
          drawArrow(ctx, flowLayer, 320 - dir * aLen * 0.5, fy, 320 + dir * aLen * 0.5, fy, "#38bdf8", { width: 4 });
        }
      }
      callout(ctx, flowLayer, 320, 48, `${soil.name} (K=${soil.K} m/d) · i = ${iGrad.toFixed(3)}`, { fontSize: 12 });

      moveHandle(h1Handle, 84, y1);
      moveHandle(h2Handle, 556, y2);

      addReadout(ctx, [
        ["Aquifer Soil", `${soil.name} (K=${soil.K} m/d)`],
        ["Gradient i = Δh/L", iGrad.toFixed(3)],
        ["Darcy Flux q", `${vDarcy.toFixed(2)} m/day`, "var(--civ-svg-blue)"],
      ]);
      ctx.status(`💧 Darcy seepage q = K·i = ${vDarcy.toFixed(2)} m/day through ${soil.name}!`, "good");
    }

    const soilChips = ctx.chipGroup(
      [
        { value: "clay", label: "Clay" },
        { value: "sand", label: "Sand" },
        { value: "gravel", label: "Gravel" },
      ],
      "sand",
      (v) => {
        soilKey = v;
        render();
      },
    );
    ctrlRow(ctx, [soilChips]);
    render();
  }

  // 3.6 (Preserved): Water Tower & HGL
  function mountWaterTower(ctx) {
    const svg = ctx.svg("Water tower and Hydraulic Grade Line simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let tankH_m = 26;
    let valves = [true, true, true];

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 20, y: 318, width: 600, height: 62, rx: 8, fill: "var(--civ-svg-green-soft)" });

    const towerLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const pipeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hglLine = ctx.shape(svg, "path", { fill: "none", stroke: "var(--civ-svg-blue)", "stroke-width": 3.5, "stroke-dasharray": "7 4" });
    const houseLayer = ctx.shape(svg, "g", {});

    const groundY = 318, pxPerM = 6.2;

    const tankHandle = ctx.handle(svg, 108, groundY - tankH_m * pxPerM, {
      color: "#0369a1",
      r: 13,
      hitR: 28,
      label: "↕",
      pulse: true,
      attrs: { "aria-label": "Drag water tower elevation" },
      onDrag: {
        onMove(_x, y) {
          tankH_m = clamp((groundY - y) / pxPerM, 10, 38);
          render();
        },
      },
    });

    function render() {
      const tankY = groundY - tankH_m * pxPerM;
      towerLayer.replaceChildren();
      ctx.shape(towerLayer, "line", { x1: 82, y1: tankY + 40, x2: 72, y2: groundY, stroke: "var(--civ-svg-slate)", "stroke-width": 5 });
      ctx.shape(towerLayer, "line", { x1: 134, y1: tankY + 40, x2: 144, y2: groundY, stroke: "var(--civ-svg-slate)", "stroke-width": 5 });
      ctx.shape(towerLayer, "line", { x1: 108, y1: tankY + 40, x2: 108, y2: groundY + 18, stroke: "#0369a1", "stroke-width": 8 });
      ctx.shape(towerLayer, "rect", { x: 70, y: tankY - 22, width: 76, height: 62, rx: 10, fill: "#0369a1", stroke: "#0f172a", "stroke-width": 2.5 });
      ctx.shape(towerLayer, "text", { x: 108, y: tankY + 30, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#ffffff" }, `${tankH_m.toFixed(0)} m`);

      moveHandle(tankHandle, 108, tankY - 22);

      const hxList = [240, 390, 540];
      pipeLayer.replaceChildren();
      ctx.shape(pipeLayer, "line", { x1: 108, y1: groundY + 18, x2: 540, y2: groundY + 18, stroke: "#0369a1", "stroke-width": 10, "stroke-linecap": "round" });

      const qSeg = [
        (valves[0] ? 1 : 0) + (valves[1] ? 1 : 0) + (valves[2] ? 1 : 0),
        (valves[1] ? 1 : 0) + (valves[2] ? 1 : 0),
        valves[2] ? 1 : 0,
      ];
      const kLoss = 2.1;
      const heads = [tankH_m];
      for (let i = 0; i < 3; i++) heads.push(Math.max(0, heads[i] - kLoss * qSeg[i] * qSeg[i]));

      const hglPts = [
        [108, groundY - heads[0] * pxPerM],
        [240, groundY - heads[1] * pxPerM],
        [390, groundY - heads[2] * pxPerM],
        [540, groundY - heads[3] * pxPerM],
      ];
      hglLine.setAttribute("d", pathFromPoints(hglPts));

      houseLayer.replaceChildren();
      hxList.forEach((hx, idx) => {
        const hAvail = heads[idx + 1];
        const open = valves[idx];
        const g = svgBtn(ctx, houseLayer, `Toggle house ${idx + 1} valve`, () => {
          valves[idx] = !valves[idx];
          ctx.sfx.pop();
          render();
        });
        ctx.shape(g, "line", { x1: hx, y1: groundY + 18, x2: hx, y2: groundY - 6, stroke: "#0369a1", "stroke-width": 6 });
        ctx.shape(g, "line", { x1: hx, y1: groundY - 8, x2: hx, y2: groundY - hAvail * pxPerM, stroke: "var(--civ-svg-blue)", "stroke-width": 3, "stroke-dasharray": "3 3" });
        ctx.shape(g, "rect", { x: hx - 26, y: groundY - 46, width: 52, height: 40, rx: 4, fill: open ? "#fef3c7" : "#e2e8f0", stroke: "#0f172a", "stroke-width": 2 });
        ctx.shape(g, "polygon", { points: `${hx - 32},${groundY - 44} ${hx},${groundY - 70} ${hx + 32},${groundY - 44}`, fill: open ? "#be123c" : "#64748b" });
        ctx.shape(g, "circle", { cx: hx, cy: groundY + 18, r: 12, fill: open ? "#0f6e56" : "#be123c", stroke: "#ffffff", "stroke-width": 2 });
        ctx.shape(g, "text", { x: hx, y: groundY + 22, "text-anchor": "middle", "font-size": 9.5, "font-weight": 800, fill: "#ffffff" }, open ? "ON" : "OFF");
        ctx.shape(g, "text", { x: hx, y: groundY - 22, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#0f172a" }, `${hAvail.toFixed(1)}m`);
      });

      const totalLoss = tankH_m - heads[3];
      const pressureEnd = heads[3] * 9.81;
      addReadout(ctx, [
        ["Tower Head H₀", `${tankH_m.toFixed(1)} m`],
        ["Friction Loss h_f", `${totalLoss.toFixed(1)} m`, "var(--civ-svg-amber)"],
        ["End House Head", `${heads[3].toFixed(1)} m (${pressureEnd.toFixed(0)} kPa)`, heads[3] < 4 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(heads[3] < 4 ? "⚠️ Low end-line pressure! Raise tower or close valves." : `🗼 HGL flowing cleanly · End Pressure = ${pressureEnd.toFixed(0)} kPa`, heads[3] < 4 ? "warn" : "good");
    }

    const allOnBtn = ctx.btn("Open All Valves", () => {
      valves = [true, true, true];
      ctx.sfx.pop();
      render();
    }, { primary: true });
    const shutFarBtn = ctx.btn("Close House 3", () => {
      valves[2] = false;
      ctx.sfx.pop();
      render();
    });
    ctrlRow(ctx, [allOnBtn, shutFarBtn]);
    render();
  }

  // 3.7: Manning's Open-Channel Culvert Sizing
  function mountManningCulvert(ctx) {
    const svg = ctx.svg("Manning's open-channel circular culvert sizing simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let diamM = 1.2; // 0.6 .. 2.4 m
    let slopePct = 1.0; // 0.2 .. 3.5 %
    let mat = "concrete"; // "concrete" (n=0.013) | "cmp" (n=0.024)
    const qDesign = 3.2; // m^3/s storm runoff

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const culvertLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const cx = 195, cy = 205, pxPerM = 62;

    const diamHandle = ctx.handle(svg, cx + (diamM / 2) * pxPerM, cy, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "D",
      pulse: true,
      attrs: { "aria-label": "Drag circular culvert diameter D" },
      onDrag: {
        onMove(x) {
          diamM = clamp(((x - cx) * 2) / pxPerM, 0.6, 2.4);
          render();
        },
      },
    });
    const slopeHandle = ctx.handle(svg, 560, 260, {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "S",
      attrs: { "aria-label": "Drag channel slope S" },
      onDrag: {
        onMove(_x, y) {
          slopePct = clamp((y - 210) / 30, 0.2, 3.5);
          render();
        },
      },
    });

    function render() {
      culvertLayer.replaceChildren();
      labelLayer.replaceChildren();

      const n = mat === "concrete" ? 0.013 : 0.024;
      const S0 = slopePct / 100;
      const A_full = (Math.PI * diamM * diamM) / 4;
      const R_full = diamM / 4;
      const Q_cap = (1 / n) * A_full * Math.pow(R_full, 2 / 3) * Math.sqrt(S0);
      const fillRatio = clamp(qDesign / Math.max(0.05, Q_cap), 0.1, 1.35);
      const surcharged = fillRatio > 0.92;

      const rPx = (diamM / 2) * pxPerM;
      // Culvert ring
      ctx.shape(culvertLayer, "circle", { cx, cy, r: rPx + 10, fill: "var(--civ-svg-slate)" });
      ctx.shape(culvertLayer, "circle", { cx, cy, r: rPx, fill: "var(--civ-svg-panel)" });

      // Water fill inside circle using clip
      const clipId = "culv-clip-" + Math.round(diamM * 100);
      const defs = ctx.shape(culvertLayer, "defs", {});
      const cp = ctx.shape(defs, "clipPath", { id: clipId });
      ctx.shape(cp, "circle", { cx, cy, r: rPx });
      const waterH = clamp(fillRatio, 0, 1) * (2 * rPx);
      ctx.shape(culvertLayer, "rect", {
        x: cx - rPx - 2,
        y: cy + rPx - waterH,
        width: 2 * rPx + 4,
        height: waterH + 2,
        fill: surcharged ? "var(--civ-svg-coral)" : "var(--civ-svg-water)",
        opacity: 0.72,
        "clip-path": `url(#${clipId})`,
      });
      ctx.shape(culvertLayer, "circle", { cx, cy, r: rPx, fill: "none", stroke: "var(--civ-svg-ink)", "stroke-width": 3 });

      // Right: Side slope profile
      ctx.shape(culvertLayer, "rect", { x: 356, y: 66, width: 236, height: 266, rx: 12, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-panel-stroke)" });
      ctx.shape(culvertLayer, "text", { x: 474, y: 92, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Channel Slope Profile");
      const syL = 210, syR = 210 + slopePct * 30;
      ctx.shape(culvertLayer, "line", { x1: 388, y1: syL, x2: 560, y2: syR, stroke: "var(--civ-svg-green)", "stroke-width": 8, "stroke-linecap": "round" });
      callout(ctx, labelLayer, 474, 150, `Q_cap = ${Q_cap.toFixed(2)} m³/s`, { fontSize: 12.5, color: surcharged ? "var(--civ-svg-coral)" : "var(--civ-svg-green)" });
      callout(ctx, labelLayer, 474, 182, `Design Storm = ${qDesign.toFixed(1)} m³/s`, { fontSize: 11.5 });

      moveHandle(diamHandle, cx + rPx, cy);
      moveHandle(slopeHandle, 560, syR);

      addReadout(ctx, [
        ["Diameter / n", `D=${diamM.toFixed(2)} m · n=${n}`],
        ["Slope S₀", `${slopePct.toFixed(1)}%`],
        ["Full Capacity Q", `${Q_cap.toFixed(2)} m³/s`, surcharged ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
        ["Storm Fill", `${Math.round(Math.min(100, fillRatio * 100))}% ${surcharged ? "(SURCHARGE!)" : ""}`],
      ]);
      ctx.status(surcharged ? `⚠️ Culvert surcharging! Increase D or slope S₀ above ${qDesign} m³/s!` : `🚇 Smooth gravity flow! Q_cap = ${Q_cap.toFixed(2)} ≥ ${qDesign.toFixed(1)} m³/s`, surcharged ? "danger" : "good");
    }

    const matChips = ctx.chipGroup(
      [
        { value: "concrete", label: "Concrete (n=0.013)" },
        { value: "cmp", label: "Corrugated (n=0.024)" },
      ],
      "concrete",
      (v) => {
        mat = v;
        render();
      },
    );
    ctrlRow(ctx, [matChips]);
    render();
  }

  // 3.8 (Preserved): Banked Curves & Traffic Shockwaves
  function mountTrafficBanking(ctx) {
    const svg = ctx.svg("Highway curve banking and traffic shockwave simulator", "0 0 640 400");
    ctx.stage.append(svg);

    const R_m = 180;
    let speedKmh = 90;
    let bankDeg = 12;
    let rampMeter = false;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 292, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "text", { x: 166, y: 44, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Banked Curve (R = 180 m)");
    const roadG = ctx.shape(svg, "g", { transform: "translate(166, 225)", "pointer-events": "none" });
    ctx.shape(roadG, "rect", { x: -105, y: 0, width: 210, height: 18, rx: 4, fill: "var(--civ-svg-slate)" });
    const carBox = ctx.shape(roadG, "rect", { x: -26, y: -26, width: 52, height: 24, rx: 6, fill: "#0369a1", stroke: "#0f172a", "stroke-width": 2 });
    ctx.shape(roadG, "line", { x1: 0, y1: -14, x2: 0, y2: -74, stroke: "var(--civ-svg-green)", "stroke-width": 4 });
    const frictionArrow = ctx.shape(roadG, "line", { x1: 0, y1: -4, x2: 0, y2: -4, stroke: "var(--civ-svg-coral)", "stroke-width": 4 });

    ctx.shape(svg, "rect", { x: 324, y: 20, width: 296, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "text", { x: 472, y: 44, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Ring-Road Traffic Flow");
    ctx.shape(svg, "circle", { cx: 472, cy: 205, r: 108, fill: "none", stroke: "#334155", "stroke-width": 24 });
    ctx.shape(svg, "circle", { cx: 472, cy: 205, r: 108, fill: "none", stroke: "#fef3c7", "stroke-width": 2, "stroke-dasharray": "8 8" });

    const N_CARS = 14;
    const cars = Array.from({ length: N_CARS }, (_, i) => ({
      s: (i / N_CARS) * Math.PI * 2,
      v: i === 0 ? 0.008 : 0.025,
    }));
    const carDots = cars.map(() => ctx.shape(svg, "circle", { r: 7.5, stroke: "#0f172a", "stroke-width": 1.5 }));

    const bankHandle = ctx.handle(svg, 260, 195, {
      color: "#9a4708",
      r: 12,
      hitR: 25,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag road bank angle" },
      onDrag: {
        onMove(_x, y) {
          bankDeg = Math.round(clamp((245 - y) / 4.2, 0, 28));
          renderCurve();
        },
      },
    });

    function renderCurve() {
      const vMs = speedKmh / 3.6;
      const idealRad = Math.atan((vMs * vMs) / (9.81 * R_m));
      const idealDeg = (idealRad * 180) / Math.PI;
      const bankRad = (bankDeg * Math.PI) / 180;
      const muReq = Math.abs((vMs * vMs) / (9.81 * R_m) - Math.tan(bankRad)) / (1 + ((vMs * vMs) / (9.81 * R_m)) * Math.tan(bankRad));
      const skid = muReq > 0.35;

      roadG.setAttribute("transform", `translate(166, 225) rotate(${-bankDeg})`);
      carBox.setAttribute("fill", skid ? "#be123c" : "#0369a1");

      const latErr = (vMs * vMs) / (9.81 * R_m) - Math.tan(bankRad);
      frictionArrow.setAttribute("x2", clamp(-latErr * 120, -65, 65));

      moveHandle(bankHandle, 260, 245 - bankDeg * 4.2);

      addReadout(ctx, [
        ["Speed / Bank", `${speedKmh} km/h · θ=${bankDeg}°`],
        ["Ideal Bank θ*", `${idealDeg.toFixed(1)}°`, "var(--civ-svg-blue)"],
        ["Friction μ_req", muReq.toFixed(2), skid ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
        ["Ramp Meter", rampMeter ? "ON (Smooth)" : "OFF (Shockwave)"],
      ]);
      ctx.status(skid ? `⚠️ Skidding risk! Ideal bank = ${idealDeg.toFixed(1)}°` : `🚗 Smooth Cornering · ${rampMeter ? "Traffic Smooth" : "Phantom Jam Active"}`, skid ? "danger" : "good");
    }

    let raf = 0;
    const loop = () => {
      const targetSpd = 0.026;
      const minGap = (Math.PI * 2) / (N_CARS * 1.45);
      for (let i = 0; i < N_CARS; i++) {
        const lead = cars[(i + 1) % N_CARS];
        const gap = (((lead.s - cars[i].s) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
        const desiredV = gap < minGap ? 0.002 : clamp((gap - 0.16) * 0.085, 0.002, targetSpd);
        const gain = rampMeter ? 0.18 : 0.045;
        cars[i].v += (desiredV - cars[i].v) * gain;
      }
      for (let i = 0; i < N_CARS; i++) {
        cars[i].s = (cars[i].s + cars[i].v) % (Math.PI * 2);
        const cx = 472 + 108 * Math.cos(cars[i].s);
        const cy = 205 + 108 * Math.sin(cars[i].s);
        carDots[i].setAttribute("cx", cx.toFixed(1));
        carDots[i].setAttribute("cy", cy.toFixed(1));
        carDots[i].setAttribute("fill", cars[i].v < 0.012 ? "#fb7185" : "#34d399");
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    ctx.onCleanup(() => cancelAnimationFrame(raf));

    const spdBtn = ctx.btn("Speed: 90 km/h", () => {
      speedKmh = speedKmh === 90 ? 120 : speedKmh === 120 ? 60 : 90;
      spdBtn.textContent = `Speed: ${speedKmh} km/h`;
      ctx.sfx.pop();
      renderCurve();
    });
    const meterBtn = ctx.btn("Ramp Metering: OFF", () => {
      rampMeter = !rampMeter;
      meterBtn.textContent = rampMeter ? "Ramp Metering: ON" : "Ramp Metering: OFF";
      meterBtn.classList.toggle("is-active", rampMeter);
      if (rampMeter) cars.forEach((c) => { c.v = 0.02; });
      else cars[0].v = 0.001;
      ctx.sfx.chime();
      renderCurve();
    }, { primary: true });
    ctrlRow(ctx, [meterBtn, spdBtn]);
    renderCurve();
  }

  // 3.9: Retaining Wall Rankine Earth Pressure
  function mountRankineRetainingWall(ctx) {
    const svg = ctx.svg("Rankine active earth pressure retaining wall stability simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let H_m = 5.5; // 3.0 .. 8.0 m backfill height
    let phiDeg = 30; // 20 .. 44 deg soil friction angle
    let heelW = 3.2; // 1.5 .. 5.0 m wall footing base

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const baseY = 326, wallX = 250, pxPerM = 28;
    ctx.shape(svg, "rect", { x: 20, y: baseY, width: 600, height: 54, rx: 8, fill: "var(--civ-svg-slate)" });

    const wallLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const hHandle = ctx.handle(svg, 460, baseY - H_m * pxPerM, {
      color: "#9a4708",
      r: 12,
      hitR: 25,
      label: "H",
      pulse: true,
      attrs: { "aria-label": "Drag backfill height H" },
      onDrag: {
        onMove(_x, y) {
          H_m = clamp((baseY - y) / pxPerM, 3.0, 8.0);
          render();
        },
      },
    });
    const baseHandle = ctx.handle(svg, wallX - heelW * pxPerM * 0.4, baseY, {
      color: "#0369a1",
      r: 11,
      hitR: 25,
      label: "B",
      attrs: { "aria-label": "Drag retaining wall base width" },
      onDrag: {
        onMove(x) {
          heelW = clamp((wallX + 40 - x) / pxPerM, 1.8, 5.4);
          render();
        },
      },
    });

    function render() {
      wallLayer.replaceChildren();
      labelLayer.replaceChildren();

      const hPx = H_m * pxPerM;
      const topY = baseY - hPx;
      const Ka = Math.pow(Math.tan(((45 - phiDeg / 2) * Math.PI) / 180), 2);
      const gamma = 18.5; // kN/m^3
      const Pa = 0.5 * gamma * H_m * H_m * Ka;
      const M_over = Pa * (H_m / 3);

      // Wall concrete weight (stem + base slab)
      const W_wall = (0.5 * H_m + heelW * 0.65) * 24;
      const M_resist = W_wall * (heelW * 0.58);
      const sfOver = M_resist / Math.max(1, M_over);
      const unsafe = sfOver < 1.5;

      // Backfill soil behind wall
      ctx.shape(wallLayer, "rect", { x: wallX + 18, y: topY, width: 610 - wallX - 18, height: hPx, fill: "var(--civ-svg-soil)", opacity: 0.55 });
      // Rankine 45 + phi/2 failure wedge line
      const wedgeAng = ((45 + phiDeg / 2) * Math.PI) / 180;
      const wedgeDx = clamp(hPx / Math.tan(wedgeAng), 40, 260);
      ctx.shape(wallLayer, "line", { x1: wallX + 18, y1: baseY, x2: wallX + 18 + wedgeDx, y2: topY, stroke: "var(--civ-svg-amber)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });

      // Active pressure triangle
      const triW = clamp(Pa * 0.42, 16, 110);
      ctx.shape(wallLayer, "polygon", {
        points: `${wallX + 18},${topY} ${wallX + 18},${baseY} ${wallX + 18 + triW},${baseY}`,
        fill: "var(--civ-svg-coral)",
        opacity: 0.35,
        stroke: "var(--civ-svg-coral)",
        "stroke-width": 2,
      });

      // Retaining wall stem + base
      const toeX = wallX + 40 - heelW * pxPerM;
      ctx.shape(wallLayer, "polygon", {
        points: `${wallX},${topY - 12} ${wallX + 18},${topY - 12} ${wallX + 18},${baseY} ${toeX},${baseY} ${toeX},${baseY - 18} ${wallX},${baseY - 18}`,
        fill: unsafe ? "#fecaca" : "var(--civ-svg-concrete)",
        stroke: "var(--civ-svg-concrete-stroke)",
        "stroke-width": 2.2,
      });

      drawArrow(ctx, labelLayer, wallX + 18 + triW + 20, baseY - hPx / 3, wallX + 22, baseY - hPx / 3, "var(--civ-svg-coral)", { width: 4.5 });
      callout(ctx, labelLayer, 480, 60, `K_a = ${Ka.toFixed(3)} · φ = ${phiDeg}°`, { fontSize: 12 });

      moveHandle(hHandle, 460, topY);
      moveHandle(baseHandle, toeX, baseY);

      addReadout(ctx, [
        ["Soil φ / K_a", `${phiDeg}° · K_a = ${Ka.toFixed(3)}`],
        ["Active Thrust P_a", `${Pa.toFixed(0)} kN/m`, "var(--civ-svg-coral)"],
        ["Overturning SF", sfOver.toFixed(2), unsafe ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(unsafe ? `⚠️ Wall SF = ${sfOver.toFixed(2)} < 1.50 — widen base B or choose stronger φ!` : `🧱 Stable Retaining Wall · P_a = ${Pa.toFixed(0)} kN/m, SF = ${sfOver.toFixed(2)}`, unsafe ? "danger" : "good");
    }

    const soilChips = ctx.chipGroup(
      [
        { value: "24", label: "Clay φ=24°" },
        { value: "30", label: "Sand φ=30°" },
        { value: "38", label: "Gravel φ=38°" },
      ],
      "30",
      (v) => {
        phiDeg = Number(v);
        render();
      },
    );
    ctrlRow(ctx, [soilChips]);
    render();
  }

  const chapters = [
    {
      id: "method-of-joints-truss",
      tier: "hs",
      icon: "📐",
      title: "Method of Joints Truss Solver",
      prompt: "Drag roof apex load P and tap truss joints J1–J5 to solve axial bar forces!",
      speech: {
        en: "Drag the load handle and tap any truss pin joint to solve tension and compression forces with equilibrium!",
        fr: "Déplace la charge et touche les nœuds pour résoudre la méthode des nœuds et les efforts axiaux !",
        zh: "拖动荷载箭头并点击桁架铰节点，利用结点法求解各杆轴力！",
        yue: "拖動荷載箭咀再點桁架鉸節點，用節點法計出每條桿嘅軸力！",
      },
      biggerIdea: {
        summary: "Isolating each pin joint gives two scalar equations ΣF_x = 0 and ΣF_y = 0. Solving joint by joint reveals every member's tension (+) or compression (−) force!",
        formula: "ΣF_x = 0,   ΣF_y = 0   (at each pin joint)",
        note: "Statically determinate plane trusses satisfy m + 3 = 2j (here 7 + 3 = 10).",
      },
      mount: (ctx) => mountMethodOfJoints(wrapCtx(ctx)),
    },
    {
      id: "shear-moment-diagrams",
      tier: "hs",
      icon: "📊",
      title: "Shear V(x) & Moment M(x)",
      prompt: "Drag load position and magnitude to trace exact beam shear V(x) and moment M(x)!",
      speech: {
        en: "Slide the heavy load along the beam to watch shear force V and bending moment M diagrams update live!",
        fr: "Déplace la charge le long de la poutre pour tracer en direct les diagrammes V(x) et M(x) !",
        zh: "沿着梁移动荷载，实时绘制剪力图V(x)和弯矩图M(x)！",
        yue: "沿住條樑移動荷載，即時畫出剪力圖V(x)同彎矩圖M(x)！",
      },
      biggerIdea: {
        summary: "Shear V(x) is the integral of distributed loads and jumps by −P at point loads; bending moment M(x) is the area under the shear diagram, peaking where V(x) crosses zero!",
        formula: "dM/dx = V(x),   dV/dx = −w(x)",
        note: "Powered by StemEngines.fields.beamBending for exact Euler-Bernoulli mechanics.",
      },
      mount: (ctx) => mountShearMomentDiagrams(wrapCtx(ctx)),
    },
    {
      id: "centroid-moment-inertia",
      tier: "hs",
      icon: "🔩",
      title: "Centroid & I-Beam I_xx",
      prompt: "Drag flange width b_f and web height h_w to maximize I_xx via the parallel-axis theorem!",
      speech: {
        en: "Stretch the I-beam flanges wider and taller to watch the parallel-axis theorem multiply bending inertia!",
        fr: "Élargis les semelles et allonge l’âme pour voir le théorème de Huygens amplifier l’inertie I_xx !",
        zh: "拉宽翼缘并拉高腹板，看看平行轴定理A d方项怎样主导工字梁惯性矩！",
        yue: "拉闊翼緣同拉高腹板，睇下平行軸定理點樣令抗彎慣性矩暴升！",
      },
      biggerIdea: {
        summary: "Putting steel flanges far from the neutral axis adds A·d² to second moment of area I_xx—often over 85% of a steel I-beam's entire bending stiffness!",
        formula: "ȳ = Σ(A_i y_i) / ΣA_i,   I_xx = Σ(b_i h_i³/12 + A_i d_i²)",
        note: "Compare I-Beam (symmetric ȳ = H/2) vs asymmetric T-Beam where ȳ shifts toward the top flange.",
      },
      mount: (ctx) => mountCentroidMomentInertia(wrapCtx(ctx)),
    },
    {
      id: "dam-hydrostatics",
      tier: "hs",
      icon: "🌊",
      title: "Dams & Water Pressure",
      prompt: "Drag reservoir water height & concrete dam toe width to test overturning & sliding!",
      speech: {
        en: "Raise the water level and widen the dam base so water pressure cannot tip or slide it!",
        fr: "Monte le niveau d’eau et élargis la base du barrage pour résister au renversement et au glissement !",
        zh: "调节水库水位和重力坝底宽，检验抗倾覆和抗滑移安全系数！",
        yue: "調較水庫水位同大壩底闊，測試抗傾覆同抗滑移安全系數！",
      },
      biggerIdea: {
        summary: "Water pressure grows linearly with depth P = ρgh, forming a triangular load with resultant F_H = ½ρgH² acting at H/3 above the base. A wider toe shifts the weight centroid to resist tipping.",
        formula: "F_H = ½ ρ g H²   (at z = H/3)     SF_over ≥ 1.5",
        note: "Assumes concrete γ = 23.5 kN/m³, water γ = 9.81 kN/m³, and base friction μ = 0.65.",
      },
      mount: (ctx) => mountDamHydrostatics(wrapCtx(ctx)),
    },
    {
      id: "darcy-seepage-flow",
      tier: "hs",
      icon: "💧",
      title: "Darcy Groundwater Seepage",
      prompt: "Drag upstream and downstream water heads across Clay, Sand, or Gravel aquifers!",
      speech: {
        en: "Raise the water head difference and switch soil permeability to measure Darcy groundwater flow!",
        fr: "Modifie la différence de charge et la perméabilité du sol pour mesurer le débit de Darcy !",
        zh: "拖动上下游水头并切换黏土、砂土与砾石含水层，测定达西渗流速度！",
        yue: "拖動上下游水頭再切換黏土、砂土同礫石含水層，量度達西滲流速度！",
      },
      biggerIdea: {
        summary: "Water creeps through porous soil grains proportionally to hydraulic gradient i = Δh/L and hydraulic conductivity K, which spans orders of magnitude from clay to gravel.",
        formula: "q = −K (dh / dL) = K (h₁ − h₂) / L",
        note: "Piezometer standpipes trace the straight-line Hydraulic Grade Line dropping across the aquifer.",
      },
      mount: (ctx) => mountDarcySeepage(wrapCtx(ctx)),
    },
    {
      id: "water-tower",
      tier: "hs",
      icon: "🗼",
      title: "Water Tower & HGL",
      prompt: "Drag the water tank higher and tap house valves to trace the Hydraulic Grade Line!",
      speech: {
        en: "Lift the water tower and open house valves to see friction steal pressure along the pipe!",
        fr: "Monte le château d’eau et ouvre les vannes pour observer la ligne piézométrique et les pertes de charge !",
        zh: "调高水塔高度并开关房屋阀门，观察沿程水头损失与水力坡度线！",
        yue: "升高水塔同開關屋企水掣，睇下沿途摩擦水頭損失同水力坡度線！",
      },
      biggerIdea: {
        summary: "Water towers store gravitational head H₀. As water flows through mains, pipe wall friction drops the Hydraulic Grade Line (HGL) downstream by Darcy-Weisbach head loss h_f.",
        formula: "H = z + P/(ρg)     h_f = f (L/D) (v² / 2g)",
        note: "Opening more downstream valves raises flow Q and velocity v, steepening the HGL slope proportionally to v².",
      },
      mount: (ctx) => mountWaterTower(wrapCtx(ctx)),
    },
    {
      id: "manning-culvert-sizing",
      tier: "hs",
      icon: "🚇",
      title: "Manning Open-Channel Culvert",
      prompt: "Drag culvert diameter D and channel slope S to keep storm flow below crown height!",
      speech: {
        en: "Resize the storm culvert diameter and slope to pass floodwater without surcharging!",
        fr: "Dimensionne le diamètre et la pente de la buse avec la formule de Manning pour évacuer l’orage !",
        zh: "调节涵管直径和坡度，用曼宁公式确保暴雨流量不发生满管顶托！",
        yue: "調較排水涵管直徑同斜度，用曼寧公式確保暴雨流量唔會頂爆！",
      },
      biggerIdea: {
        summary: "Manning's empirical formula balances gravity driving flow down slope S^(1/2) against wall roughness n and wetted perimeter via hydraulic radius R_h = A / P.",
        formula: "Q = (1/n) A R_h^{2/3} S^{1/2}",
        note: "Smooth precast concrete (n=0.013) carries nearly twice the storm flow of corrugated metal (n=0.024).",
      },
      mount: (ctx) => mountManningCulvert(wrapCtx(ctx)),
    },
    {
      id: "traffic-banking",
      tier: "hs",
      icon: "🚗",
      title: "Banked Curves & Traffic",
      prompt: "Drag road bank angle θ for highway speed, and toggle Ramp Metering on the ring road!",
      speech: {
        en: "Bank the curve to match speed without skidding, and use ramp metering to stop phantom traffic jams!",
        fr: "Incline le virage pour la vitesse de croisière et active la régulation pour dissoudre les embouteillages !",
        zh: "调节弯道超高倾角匹配车速，并开启匝道控制消除幽灵堵车波！",
        yue: "調較彎道傾斜角配合車速，開埋匝道控制消除幽靈塞車波！",
      },
      biggerIdea: {
        summary: "A banked curve tilts the road normal force inward so gravity supplies centripetal acceleration v²/R without tire friction. Ramp metering damps phantom stop-and-go traffic waves.",
        formula: "tan(θ_ideal) = v² / (g R),   w = Δq / Δk",
        note: "Ring road runs a 14-vehicle car-following model demonstrating backward-propagating congestion waves.",
      },
      mount: (ctx) => mountTrafficBanking(wrapCtx(ctx)),
    },
    {
      id: "rankine-retaining-wall",
      tier: "hs",
      icon: "🧱",
      title: "Rankine Retaining Wall",
      prompt: "Drag wall backfill height H and switch soil friction angle φ to compute active thrust P_a!",
      speech: {
        en: "Raise the soil backfill height and widen the concrete base to resist Rankine active earth thrust!",
        fr: "Ajuste la hauteur de remblai et l’angle de frottement pour équilibrer la poussée active de Rankine !",
        zh: "调节挡土墙填土高度与内摩擦角，校核朗肯主动土压力与抗倾覆稳定！",
        yue: "調較擋土牆填土高度同內摩擦角，計出朗肯主動土壓力同安全系數！",
      },
      biggerIdea: {
        summary: "Retained soil wants to slide along a Rankine shear wedge angled at 45° + φ/2! Higher-friction gravel (φ=38°) exerts less than half the lateral push of soft clay (φ=24°).",
        formula: "K_a = tan²(45° − φ/2),   P_a = ½ γ H² K_a",
        note: "Weep holes behind retaining walls drain groundwater so hydrostatic water pressure never adds to soil thrust.",
      },
      mount: (ctx) => mountRankineRetainingWall(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("civil", "u3-statics-hydraulics-traffic", chapters);
  }
})();
