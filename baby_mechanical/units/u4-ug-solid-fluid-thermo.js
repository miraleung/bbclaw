/* Unit 4 (Undergraduate): Strength of Materials, Machine Elements & Thermofluids (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMechKit;
  const EF = window.StemEngines?.fields;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout, gearPath } = K;

  // 4.1 (Preserved): Mohr's Circle & Von Mises Yield
  function mountMohrsCircle(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Mohrs circle and Von Mises yield criterion", "0 0 640 400");
    ctx.stage.append(root);

    const SIG_YIELD = 250;
    let sx = 120, sy = -40, txy = 70;

    shape(root, "rect", { x: 20, y: 22, width: 248, height: 356, rx: 16, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(root, "text", { x: 144, y: 46, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Stress Element (MPa)");
    const elemBox = shape(root, "rect", { x: 104, y: 158, width: 80, height: 80, rx: 6, fill: "#fef3c7", stroke: "#0f172a", "stroke-width": 2.5 });
    const sxLine = shape(root, "line", { x1: 184, y1: 198, x2: 230, y2: 198, stroke: "#0369a1", "stroke-width": 4 });
    const syLine = shape(root, "line", { x1: 144, y1: 158, x2: 144, y2: 110, stroke: "#047857", "stroke-width": 4 });
    const tLine = shape(root, "line", { x1: 194, y1: 198, x2: 194, y2: 158, stroke: "#b45309", "stroke-width": 3.5 });

    shape(root, "rect", { x: 280, y: 22, width: 340, height: 356, rx: 16, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    const cx0 = 450, cy0 = 198, scale = 0.44;
    shape(root, "line", { x1: 294, y1: cy0, x2: 606, y2: cy0, stroke: "var(--mech-svg-axis)", "stroke-width": 1.8 });
    shape(root, "line", { x1: cx0, y1: 42, x2: cx0, y2: 342, stroke: "var(--mech-svg-axis)", "stroke-width": 1.8 });
    shape(root, "text", { x: 595, y: cy0 - 6, "text-anchor": "end", "font-size": 11.5, "font-weight": 800 }, "+σ");
    shape(root, "text", { x: cx0 + 8, y: 54, "font-size": 11.5, "font-weight": 800 }, "τ");

    shape(root, "circle", { cx: cx0, cy: cy0, r: SIG_YIELD * scale, fill: "#047857", "fill-opacity": 0.08, stroke: "var(--mech-svg-green)", "stroke-dasharray": "5 4", "stroke-width": 1.8 });
    const mohrCircle = shape(root, "circle", { cx: cx0, cy: cy0, r: 40, fill: "#0369a1", "fill-opacity": 0.16, stroke: "var(--mech-svg-blue)", "stroke-width": 3 });
    const diamLine = shape(root, "line", { stroke: "var(--mech-svg-amber)", "stroke-width": 2.5 });
    const ptA = shape(root, "circle", { r: 6, fill: "#0369a1" });
    const ptB = shape(root, "circle", { r: 6, fill: "#047857" });
    const p1Dot = shape(root, "circle", { r: 5.5, fill: "#be123c" });
    const p2Dot = shape(root, "circle", { r: 5.5, fill: "#be123c" });

    const hSx = handle(root, 240, 198, {
      color: "#0369a1", r: 11, hitR: 25, label: "σx", pulse: true,
      attrs: { "aria-label": "Drag normal stress sigma x" },
      onDrag: { onMove(x) { sx = Math.round(clamp((x - 226) * 8.0, -220, 220)); render(); } },
    });
    const hSy = handle(root, 144, 112, {
      color: "#047857", r: 11, hitR: 25, label: "σy",
      attrs: { "aria-label": "Drag normal stress sigma y" },
      onDrag: { onMove(_x, y) { sy = Math.round(clamp((108 - y) * 6.0, -220, 220)); render(); } },
    });
    const hTau = handle(root, 194, 158, {
      color: "#b45309", r: 11, hitR: 25, label: "τ",
      attrs: { "aria-label": "Drag shear stress tau xy" },
      onDrag: { onMove(_x, y) { txy = Math.round(clamp((198 - y) * 3.2, -160, 160)); render(); } },
    });

    function render() {
      const avg = (sx + sy) / 2;
      const R = Math.hypot((sx - sy) / 2, txy);
      const s1 = avg + R, s2 = avg - R;
      const svm = Math.sqrt(Math.max(0, s1 * s1 - s1 * s2 + s2 * s2));
      const safe = svm <= SIG_YIELD;

      const hx = clamp(226 + sx / 8.0, 198, 254);
      const hy = clamp(108 - sy / 6.0, 70, 144);
      const ty = clamp(198 - txy / 3.2, 146, 248);
      moveHandle(hSx, hx, 198);
      moveHandle(hSy, 144, hy);
      moveHandle(hTau, 194, ty);

      sxLine.setAttribute("x2", hx); syLine.setAttribute("y2", hy); tLine.setAttribute("y2", ty);
      elemBox.setAttribute("fill", safe ? "#fef3c7" : "#fecaca");

      const mCx = cx0 + avg * scale;
      const mR = Math.max(2, R * scale);
      mohrCircle.setAttribute("cx", mCx); mohrCircle.setAttribute("r", mR);
      mohrCircle.setAttribute("stroke", safe ? "var(--mech-svg-blue)" : "var(--mech-svg-coral)");

      const ax = cx0 + sx * scale, ay = cy0 - txy * scale;
      const bx = cx0 + sy * scale, by = cy0 + txy * scale;
      diamLine.setAttribute("x1", ax); diamLine.setAttribute("y1", ay);
      diamLine.setAttribute("x2", bx); diamLine.setAttribute("y2", by);
      ptA.setAttribute("cx", ax); ptA.setAttribute("cy", ay);
      ptB.setAttribute("cx", bx); ptB.setAttribute("cy", by);
      p1Dot.setAttribute("cx", cx0 + s1 * scale); p1Dot.setAttribute("cy", cy0);
      p2Dot.setAttribute("cx", cx0 + s2 * scale); p2Dot.setAttribute("cy", cy0);

      addReadout(ctx, [
        ["Input (σₓ, σᵧ, τ)", `${sx}, ${sy}, ${txy} MPa`],
        ["Principal σ₁, σ₂", `${s1.toFixed(0)}, ${s2.toFixed(0)} MPa`, "var(--mech-svg-blue)"],
        ["Max Shear τ_max", `${R.toFixed(0)} MPa`],
        ["Von Mises σ_vM", `${svm.toFixed(0)} / ${SIG_YIELD} MPa`, safe ? "var(--mech-svg-green)" : "var(--mech-svg-coral)"],
      ]);
      ctx.status(safe ? `✅ Safe (σ_vM = ${svm.toFixed(0)} ≤ ${SIG_YIELD} MPa)` : `⚠️ YIELDING! σ_vM = ${svm.toFixed(0)} > ${SIG_YIELD} MPa`, safe ? "good" : "danger");
    }

    ctrlRow(ctx, [
      btn("Uniaxial", () => { sx = 160; sy = 0; txy = 0; sfx.pop(); render(); }),
      btn("Pure Shear", () => { sx = 0; sy = 0; txy = 120; sfx.pop(); render(); }),
      btn("Hydrostatic", () => { sx = 150; sy = 150; txy = 0; sfx.pop(); render(); }),
    ]);
    render();
  }

  // 4.2: Beam Bending Moment & Deflection (uses StemEngines.fields.beamBending)
  function mountBeamBending(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx } = ctx;
    const root = svg("Euler-Bernoulli beam bending shear, moment and deflection", "0 0 640 400");
    ctx.stage.append(root);

    let mode = "simply-supported"; // "simply-supported" | "cantilever"
    let loadPos = 0.55;
    let loadN = 4500;
    const spanM = 4.0;
    const EI = 1.6e5;

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});
    const x0 = 76, x1 = 564, beamY = 104;

    const loadH = handle(hLayer, lerp(x0, x1, loadPos), 56, {
      color: "#be123c", r: 13, hitR: 26, label: "P", pulse: true,
      attrs: { "aria-label": "Drag beam load position and magnitude" },
      onDrag: {
        onMove(px, py) {
          loadPos = clamp((px - x0) / (x1 - x0), 0.1, 0.92);
          loadN = clamp(Math.round((102 - py) * 90), 1500, 7000);
          render();
        },
      },
    });

    function evalBeam(xn) {
      if (EF && typeof EF.beamBending === "function") {
        return EF.beamBending(xn, loadPos, loadN, spanM, EI, mode);
      }
      return { deflection: 0, moment: 0, shear: 0 };
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 16, width: 592, height: 368, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Top beam & supports
      if (mode === "simply-supported") {
        shape(scene, "polygon", { points: `${x0},${beamY + 6} ${x0 - 12},${beamY + 26} ${x0 + 12},${beamY + 26}`, fill: "#475569" });
        shape(scene, "polygon", { points: `${x1},${beamY + 6} ${x1 - 12},${beamY + 26} ${x1 + 12},${beamY + 26}`, fill: "#475569" });
      } else {
        shape(scene, "rect", { x: x0 - 18, y: beamY - 26, width: 18, height: 54, rx: 4, fill: "#475569" });
      }

      const bPts = [];
      const vPts = [];
      const mPts = [];
      let maxM = 0, maxW = 0, maxV = 0;

      const vBase = 215, mBase = 326;
      for (let i = 0; i <= 64; i++) {
        const xn = i / 64;
        const bx = lerp(x0, x1, xn);
        const r = evalBeam(xn);
        maxM = Math.max(maxM, Math.abs(r.moment));
        maxW = Math.max(maxW, Math.abs(r.deflection));
        maxV = Math.max(maxV, Math.abs(r.shear));
        bPts.push([bx, beamY + clamp(r.deflection * 260, -4, 48)]);
        vPts.push([bx, vBase - clamp(r.shear * 0.0052, -34, 34)]);
        mPts.push([bx, mBase - clamp(r.moment * 0.0068, -42, 42)]);
      }

      shape(scene, "line", { x1: x0, y1: beamY, x2: x1, y2: beamY, stroke: "var(--mech-svg-muted)", "stroke-dasharray": "4 4" });
      shape(scene, "path", { d: pathFromPoints(bPts), fill: "none", stroke: "#0369a1", "stroke-width": 7, "stroke-linecap": "round" });

      const lx = lerp(x0, x1, loadPos);
      const lyTop = clamp(102 - loadN / 90, 28, 76);
      drawArrow(ctx, scene, lx, lyTop, lx, beamY - 4, "#be123c", { width: 4 });
      moveHandle(loadH, lx, lyTop);

      // Shear V(x) diagram
      shape(scene, "line", { x1: x0, y1: vBase, x2: x1, y2: vBase, stroke: "var(--mech-svg-axis)", "stroke-width": 1.5 });
      shape(scene, "text", { x: x0, y: vBase - 38, "font-size": 11.5, "font-weight": 800, fill: "var(--mech-svg-amber)" }, "Shear V(x)");
      shape(scene, "path", { d: `M ${x0} ${vBase} ` + pathFromPoints(vPts).replace(/^M/, "L") + ` L ${x1} ${vBase} Z`, fill: "#d97706", "fill-opacity": 0.2, stroke: "var(--mech-svg-amber)", "stroke-width": 2.5 });

      // Moment M(x) diagram
      shape(scene, "line", { x1: x0, y1: mBase, x2: x1, y2: mBase, stroke: "var(--mech-svg-axis)", "stroke-width": 1.5 });
      shape(scene, "text", { x: x0, y: mBase - 44, "font-size": 11.5, "font-weight": 800, fill: "var(--mech-svg-violet)" }, "Bending Moment M(x)");
      shape(scene, "path", { d: `M ${x0} ${mBase} ` + pathFromPoints(mPts).replace(/^M/, "L") + ` L ${x1} ${mBase} Z`, fill: "#6d28d9", "fill-opacity": 0.22, stroke: "var(--mech-svg-violet)", "stroke-width": 2.5 });

      addReadout(ctx, [
        ["Load P @ x/L", `${(loadN / 1000).toFixed(2)} kN @ ${(loadPos * 100).toFixed(0)}%`],
        ["Max Shear |V|", `${(maxV / 1000).toFixed(2)} kN`, "var(--mech-svg-amber)"],
        ["Max Moment |M|", `${(maxM / 1000).toFixed(2)} kN·m`, "var(--mech-svg-violet)"],
        ["Max Deflect w", `${(maxW * 1000).toFixed(1)} mm`, "var(--mech-svg-blue)"],
      ]);
      ctx.status(`🌉 ${mode === "cantilever" ? "Cantilever" : "Simply Supported"} · M_max = ${(maxM / 1000).toFixed(2)} kN·m, w_max = ${(maxW * 1000).toFixed(1)} mm`, "good");
    }

    const modeChips = chipGroup(
      [
        { value: "simply-supported", label: "Simply Supported" },
        { value: "cantilever", label: "Cantilever" },
      ],
      "simply-supported",
      (v) => { mode = v; sfx.pop(); render(); },
    );
    ctrlRow(ctx, [modeChips]);
    render();
  }

  // 4.3: Column Euler Buckling P_cr
  function mountEulerColumnBuckling(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx } = ctx;
    const root = svg("Euler column buckling simulator", "0 0 640 400");
    ctx.stage.append(root);

    let endMode = "pinned"; // pinned (K=1), fixed-pinned (K=0.7), fixed-fixed (K=0.5), cantilever (K=2)
    let loadKN = 45; // 10..200 kN
    const K_VAL = { pinned: 1.0, "fixed-pinned": 0.7, "fixed-fixed": 0.5, cantilever: 2.0 };
    const EI_kNm2 = 160; // kN·m^2
    const L_m = 4.0;

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const loadH = handle(hLayer, 195, 100, {
      color: "#be123c", r: 13, hitR: 26, label: "↓", pulse: true,
      attrs: { "aria-label": "Drag axial compressive load" },
      onDrag: {
        onMove(_x, py) {
          loadKN = clamp(Math.round((py - 46) * 1.4), 10, 210);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      const K_eff = K_VAL[endMode];
      const Pcr = (Math.PI * Math.PI * EI_kNm2) / Math.pow(K_eff * L_m, 2);
      const ratio = loadKN / Pcr;
      const buckled = ratio >= 1.0;
      const bowPx = buckled ? clamp(Math.sqrt(ratio - 1) * 54 + 14, 14, 72) : 0;

      // Left: Column visualization
      const cx = 195, yBot = 338, yTop = 88 + (buckled ? 12 : 0);
      shape(scene, "rect", { x: cx - 44, y: yBot, width: 88, height: 18, rx: 4, fill: "#475569" });
      if (endMode === "pinned") {
        shape(scene, "polygon", { points: `${cx},${yBot} ${cx - 12},${yBot - 12} ${cx + 12},${yBot - 12}`, fill: "#64748b" });
      }
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const s = i / 40;
        const yy = lerp(yBot, yTop, s);
        let shapeFn = Math.sin(Math.PI * s);
        if (endMode === "fixed-fixed") shapeFn = 0.5 * (1 - Math.cos(2 * Math.PI * s));
        else if (endMode === "cantilever") shapeFn = 1 - Math.cos((Math.PI * s) / 2);
        else if (endMode === "fixed-pinned") shapeFn = Math.sin(Math.PI * s) * Math.sin(Math.PI * 0.5 * s + 0.3);
        pts.push([cx + bowPx * shapeFn, yy]);
      }
      shape(scene, "line", { x1: cx, y1: yBot, x2: cx, y2: yTop, stroke: "var(--mech-svg-muted)", "stroke-dasharray": "4 4" });
      shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: buckled ? "#be123c" : "#0369a1", "stroke-width": 10, "stroke-linecap": "round" });

      const topPt = pts[pts.length - 1];
      const hy = clamp(46 + loadKN / 1.4, 52, 195);
      drawArrow(ctx, scene, topPt[0], hy - 22, topPt[0], topPt[1] - 4, "#be123c", { width: 4.5 });
      moveHandle(loadH, topPt[0], hy);

      // Right: Critical load bar chart across K modes
      shape(scene, "rect", { x: 342, y: 48, width: 252, height: 300, rx: 14, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "text", { x: 468, y: 74, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Load P vs Euler P_cr");
      const maxP = 420;
      const barH_P = clamp((loadKN / maxP) * 195, 6, 195);
      const barH_C = clamp((Pcr / maxP) * 195, 6, 195);
      shape(scene, "rect", { x: 388, y: 306 - barH_P, width: 52, height: barH_P, rx: 8, fill: buckled ? "#be123c" : "#0369a1" });
      shape(scene, "rect", { x: 486, y: 306 - barH_C, width: 52, height: barH_C, rx: 8, fill: "#047857" });
      shape(scene, "text", { x: 414, y: 326, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `P=${loadKN} kN`);
      shape(scene, "text", { x: 512, y: 326, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--mech-svg-green)" }, `P_cr=${Pcr.toFixed(0)}`);

      addReadout(ctx, [
        ["End Support (K)", `${endMode} (K=${K_eff})`],
        ["Applied Load P", `${loadKN} kN`, buckled ? "var(--mech-svg-coral)" : "var(--mech-svg-blue)"],
        ["Critical P_cr", `${Pcr.toFixed(1)} kN`, "var(--mech-svg-green)"],
        ["Safety Factor", `${safeDiv(Pcr, loadKN, 1).toFixed(2)}×`],
      ]);
      ctx.status(
        buckled ? `💥 BUCKLED! P = ${loadKN} kN ≥ P_cr = ${Pcr.toFixed(1)} kN` : `🏛️ Straight Column (P = ${loadKN} < P_cr = ${Pcr.toFixed(1)} kN)`,
        buckled ? "danger" : "good",
      );
    }

    const kChips = chipGroup(
      [
        { value: "cantilever", label: "Cantilever (K=2)" },
        { value: "pinned", label: "Pinned (K=1)" },
        { value: "fixed-fixed", label: "Fixed (K=0.5)" },
      ],
      "pinned",
      (v) => { endMode = v; sfx.pop(); render(); },
    );
    ctrlRow(ctx, [kChips]);
    render();
  }

  // 4.4: Planetary Epicyclic Sun-Planet-Ring Gears
  function mountPlanetaryEpicyclicGears(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx, onCleanup } = ctx;
    const root = svg("Planetary epicyclic gearset sun planet ring", "0 0 640 400");
    ctx.stage.append(root);

    let lockMode = "ring"; // "ring" | "sun" | "carrier"
    let nSun = 16; // 12..24
    const nPlanet = 16;
    let thetaIn = 0;

    shape(root, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    const stageG = shape(root, "g", { transform: "translate(235, 200)" });
    const infoG = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const sunH = handle(hLayer, 515, 200, {
      color: "#b45309", r: 13, hitR: 26, label: "Ns", pulse: true,
      attrs: { "aria-label": "Drag sun gear tooth count" },
      onDrag: {
        onMove(_x, py) {
          nSun = clamp(Math.round((310 - py) / 10), 12, 26);
          if (nSun % 2 !== 0) nSun += 1;
          moveHandle(sunH, 515, 310 - nSun * 10);
          rebuildInfo();
        },
      },
    });

    function computeSpeeds() {
      // N_ring = N_sun + 2 * N_planet
      const nRing = nSun + 2 * nPlanet;
      let wSun = 0, wCarrier = 0, wRing = 0;
      const wIn = 1.0;
      if (lockMode === "ring") {
        // Ring fixed (wR=0), Sun input (wS=1) -> wC = wS * Ns / (Ns + Nr)
        wRing = 0;
        wSun = wIn;
        wCarrier = wSun * (nSun / (nSun + nRing));
      } else if (lockMode === "sun") {
        // Sun fixed (wS=0), Ring input (wR=1) -> wC = wR * Nr / (Ns + Nr)
        wSun = 0;
        wRing = wIn;
        wCarrier = wRing * (nRing / (nSun + nRing));
      } else {
        // Carrier fixed (wC=0), Sun input (wS=1) -> wR = -wS * Ns / Nr
        wCarrier = 0;
        wSun = wIn;
        wRing = -wSun * (nSun / nRing);
      }
      // Planet spin relative to carrier: wP_rel = -(wSun - wCarrier) * Ns / Np
      const wPlanetSpin = wCarrier - (wSun - wCarrier) * (nSun / nPlanet);
      return { nRing, wSun, wCarrier, wRing, wPlanetSpin };
    }

    function rebuildInfo() {
      infoG.replaceChildren();
      const { nRing, wSun, wCarrier, wRing } = computeSpeeds();
      const ratio = lockMode === "ring" ? (nSun + nRing) / nSun : lockMode === "sun" ? (nSun + nRing) / nRing : -nRing / nSun;
      shape(infoG, "rect", { x: 432, y: 48, width: 164, height: 304, rx: 14, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(infoG, "text", { x: 514, y: 74, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `Sun Teeth: ${nSun}T`);
      shape(infoG, "line", { x1: 515, y1: 92, x2: 515, y2: 280, stroke: "var(--mech-svg-axis)", "stroke-width": 4 });
      shape(infoG, "text", { x: 514, y: 310, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--mech-svg-blue)" }, `Ring: ${nRing}T`);
      shape(infoG, "text", { x: 514, y: 332, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--mech-svg-green)" }, `Ratio: ${ratio.toFixed(2)}×`);

      addReadout(ctx, [
        ["Teeth (S / P / R)", `${nSun} / ${nPlanet} / ${nRing}`],
        ["Held Fixed", lockMode.toUpperCase()],
        ["ω_Sun / ω_Car / ω_Ring", `${wSun.toFixed(2)} / ${wCarrier.toFixed(2)} / ${wRing.toFixed(2)}`, "var(--mech-svg-blue)"],
        ["Torque Ratio", `${Math.abs(ratio).toFixed(2)}×`, "var(--mech-svg-green)"],
      ]);
      ctx.status(`🪐 Held: ${lockMode} · Speed ratio = 1 : ${(1 / Math.abs(ratio)).toFixed(2)}`, "good");
    }

    let raf = 0;
    const loop = () => {
      thetaIn += 0.035;
      const { nRing, wSun, wCarrier, wRing, wPlanetSpin } = computeSpeeds();
      const mod = 2.4;
      const rS = nSun * mod;
      const rP = nPlanet * mod;
      const rR = nRing * mod;

      stageG.replaceChildren();
      // Outer Ring gear
      const ringG = shape(stageG, "g", { transform: `rotate(${((thetaIn * wRing * 180) / Math.PI).toFixed(1)})` });
      shape(ringG, "circle", { cx: 0, cy: 0, r: rR + 14, fill: "none", stroke: lockMode === "ring" ? "#be123c" : "#047857", "stroke-width": 16, "stroke-dasharray": "10 6" });
      shape(ringG, "circle", { cx: 0, cy: 0, r: rR + 22, fill: "none", stroke: "#0f172a", "stroke-width": 2.5 });

      // Carrier arm
      const carG = shape(stageG, "g", { transform: `rotate(${((thetaIn * wCarrier * 180) / Math.PI).toFixed(1)})` });
      for (let i = 0; i < 3; i++) {
        const a = (i * Math.PI * 2) / 3;
        const px = Math.cos(a) * (rS + rP);
        const py = Math.sin(a) * (rS + rP);
        shape(carG, "line", { x1: 0, y1: 0, x2: px, y2: py, stroke: lockMode === "carrier" ? "#be123c" : "#475569", "stroke-width": 8, "stroke-linecap": "round" });
        const pG = shape(carG, "g", { transform: `translate(${px.toFixed(1)}, ${py.toFixed(1)}) rotate(${((thetaIn * (wPlanetSpin - wCarrier) * 180) / Math.PI).toFixed(1)})` });
        shape(pG, "path", { d: gearPath(nPlanet, rP, mod), fill: "#0369a1", stroke: "#0f172a", "stroke-width": 1.8 });
        shape(pG, "circle", { cx: 0, cy: 0, r: 6, fill: "#ffffff" });
      }

      // Sun gear
      const sunG = shape(stageG, "g", { transform: `rotate(${((thetaIn * wSun * 180) / Math.PI).toFixed(1)})` });
      shape(sunG, "path", { d: gearPath(nSun, rS, mod), fill: lockMode === "sun" ? "#be123c" : "#d97706", stroke: "#0f172a", "stroke-width": 2 });
      shape(sunG, "circle", { cx: 0, cy: 0, r: 8, fill: "#0f172a" });

      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    const lockChips = chipGroup(
      [
        { value: "ring", label: "Hold Ring" },
        { value: "sun", label: "Hold Sun" },
        { value: "carrier", label: "Hold Carrier" },
      ],
      "ring",
      (v) => { lockMode = v; sfx.pop(); rebuildInfo(); },
    );
    ctrlRow(ctx, [lockChips]);
    moveHandle(sunH, 515, 310 - nSun * 10);
    rebuildInfo();
  }

  // 4.5: Vibration Resonance & Transmissibility
  function mountVibrationResonanceTransmissibility(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx } = ctx;
    const root = svg("Vibration base transmissibility TR vs frequency ratio r", "0 0 640 400");
    ctx.stage.append(root);

    let r = 0.9; // 0.2..2.8
    let zeta = 0.18;

    const ox = 84, oy = 330, pw = 504, ph = 264;
    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const rH = handle(hLayer, 200, 330, {
      color: "#be123c", r: 13, hitR: 26, label: "r", pulse: true,
      attrs: { "aria-label": "Drag frequency ratio r = omega / omega_n" },
      onDrag: {
        onMove(px) {
          r = clamp(0.1 + ((px - ox) / pw) * 2.9, 0.1, 3.0);
          render();
        },
      },
    });

    function trVal(rr, z) {
      const num = Math.sqrt(1 + Math.pow(2 * z * rr, 2));
      const den = Math.sqrt(Math.pow(1 - rr * rr, 2) + Math.pow(2 * z * rr, 2));
      return safeDiv(num, den, 1);
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 362, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Frequency Ratio r = ω / ωₙ");
      shape(scene, "text", { x: 46, y: oy - ph / 2, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, transform: `rotate(-90 46 ${oy - ph / 2})` }, "Transmissibility TR");

      const toX = (rr) => ox + ((rr - 0.1) / 2.9) * pw;
      const toY = (tr) => oy - clamp((tr / 4.2) * ph, 0, ph);

      // TR = 1 isolation line & r = sqrt(2) line
      const yOne = toY(1.0);
      const xRt2 = toX(Math.SQRT2);
      shape(scene, "line", { x1: ox, y1: yOne, x2: ox + pw, y2: yOne, stroke: "var(--mech-svg-green)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      shape(scene, "line", { x1: xRt2, y1: oy - ph, x2: xRt2, y2: oy, stroke: "var(--mech-svg-amber)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      shape(scene, "text", { x: xRt2 + 6, y: oy - ph + 16, "font-size": 11.5, "font-weight": 800, fill: "var(--mech-svg-amber)" }, "√2 Isolation Crossover");

      const pts = [];
      for (let i = 0; i <= 120; i++) {
        const rr = lerp(0.1, 3.0, i / 120);
        pts.push([toX(rr), toY(trVal(rr, zeta))]);
      }
      shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3.5 });

      const curTR = trVal(r, zeta);
      const cx = toX(r), cy = toY(curTR);
      shape(scene, "line", { x1: cx, y1: oy, x2: cx, y2: cy, stroke: "var(--mech-svg-coral)", "stroke-width": 2.5 });
      shape(scene, "circle", { cx, cy, r: 6.5, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });
      moveHandle(rH, cx, oy);

      const zone = r > Math.SQRT2 ? "Isolation (TR < 1)" : Math.abs(r - 1) < 0.2 ? "RESONANCE PEAK!" : "Amplification (TR > 1)";
      addReadout(ctx, [
        ["Freq Ratio r", r.toFixed(2)],
        ["Damping ζ", zeta.toFixed(2)],
        ["Transmissibility TR", `${curTR.toFixed(2)}×`, curTR < 1 ? "var(--mech-svg-green)" : "var(--mech-svg-coral)"],
        ["Regime", zone],
      ]);
      ctx.status(`📡 r = ${r.toFixed(2)} · TR = ${curTR.toFixed(2)}× (${zone})`, curTR < 1 ? "good" : "warn");
    }

    const zChips = chipGroup(
      [
        { value: "0.08", label: "Light ζ=0.08" },
        { value: "0.22", label: "Med ζ=0.22" },
        { value: "0.55", label: "Heavy ζ=0.55" },
      ],
      "0.18",
      (v) => { zeta = Number(v); sfx.pop(); render(); },
    );
    ctrlRow(ctx, [zChips]);
    render();
  }

  // 4.6: Reynolds Laminar-to-Turbulent Moody Friction
  function mountReynoldsMoodyFriction(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx } = ctx;
    const root = svg("Pipe velocity profile and Moody friction factor", "0 0 640 400");
    ctx.stage.append(root);

    let re = 1600; // 400 .. 80000 (log scale)
    let rough = 0.002; // 0.0001 .. 0.02

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const reH = handle(hLayer, 200, 340, {
      color: "#0369a1", r: 13, hitR: 26, label: "Re", pulse: true,
      attrs: { "aria-label": "Drag Reynolds number along Moody chart" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - 80) / 480, 0, 1);
          re = Math.round(Math.pow(10, lerp(2.5, 5.2, t)));
          render();
        },
      },
    });

    function moodyF(Re, epsD) {
      if (Re < 2300) return 64 / Math.max(100, Re);
      // Haaland explicit Colebrook approximation
      const invSqrt = -1.8 * Math.log10(Math.pow(epsD / 3.7, 1.11) + 6.9 / Re);
      return 1 / (invSqrt * invSqrt);
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Top: Pipe velocity profile
      shape(scene, "rect", { x: 56, y: 36, width: 528, height: 96, rx: 10, fill: "var(--mech-svg-panel-alt)", stroke: "#475569", "stroke-width": 3 });
      const turb = re >= 2300;
      for (let i = -3; i <= 3; i++) {
        const y = 84 + i * 11;
        const rNorm = Math.abs(i) / 3.5;
        const len = turb ? 140 * Math.pow(1 - rNorm, 1 / 7) : 160 * (1 - rNorm * rNorm);
        drawArrow(ctx, scene, 120, y, 120 + len, y, turb ? "#b45309" : "#0369a1", { width: 3 });
      }
      callout(ctx, scene, 446, 84, turb ? "Turbulent Flat Profile (1/7 Power)" : "Laminar Parabolic Poiseuille", {
        stroke: turb ? "var(--mech-svg-amber)" : "var(--mech-svg-blue)",
        fontSize: 12,
      });

      // Bottom: Moody curve f vs log10(Re)
      const ox = 80, oy = 338, pw = 480, ph = 175;
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Reynolds Number Re (log scale)");

      const toX = (R) => ox + clamp((Math.log10(R) - 2.5) / 2.7, 0, 1) * pw;
      const toY = (f) => oy - clamp((f / 0.1) * ph, 0, ph);

      // Critical Re = 2300 line
      const xCrit = toX(2300);
      shape(scene, "line", { x1: xCrit, y1: oy - ph, x2: xCrit, y2: oy, stroke: "var(--mech-svg-coral)", "stroke-dasharray": "5 4", "stroke-width": 2 });
      shape(scene, "text", { x: xCrit + 6, y: oy - ph + 16, "font-size": 11, "font-weight": 800, fill: "var(--mech-svg-coral)" }, "Re=2300 Transition");

      const lamPts = [], turbPts = [];
      for (let i = 0; i <= 40; i++) {
        const R = Math.pow(10, lerp(2.5, 3.36, i / 40));
        lamPts.push([toX(R), toY(64 / R)]);
      }
      for (let i = 0; i <= 60; i++) {
        const R = Math.pow(10, lerp(3.37, 5.2, i / 60));
        turbPts.push([toX(R), toY(moodyF(R, rough))]);
      }
      shape(scene, "path", { d: pathFromPoints(lamPts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3 });
      shape(scene, "path", { d: pathFromPoints(turbPts), fill: "none", stroke: "var(--mech-svg-amber)", "stroke-width": 3 });

      const fCur = moodyF(re, rough);
      const cx = toX(re), cy = toY(fCur);
      shape(scene, "circle", { cx, cy, r: 6.5, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });
      moveHandle(reH, cx, oy);

      addReadout(ctx, [
        ["Reynolds Re", re.toLocaleString()],
        ["Flow Regime", turb ? "Turbulent" : "Laminar", turb ? "var(--mech-svg-amber)" : "var(--mech-svg-blue)"],
        ["Roughness ε/D", rough.toFixed(4)],
        ["Friction Factor f", fCur.toFixed(4), "var(--mech-svg-coral)"],
      ]);
      ctx.status(`💧 Re = ${re.toLocaleString()} (${turb ? "Turbulent" : "Laminar"}) · Darcy f = ${fCur.toFixed(4)}`, turb ? "warn" : "good");
    }

    const rChips = chipGroup(
      [
        { value: "0.0001", label: "Smooth ε/D=0.0001" },
        { value: "0.004", label: "Steel ε/D=0.004" },
        { value: "0.015", label: "Rough ε/D=0.015" },
      ],
      "0.002",
      (v) => { rough = Number(v); sfx.pop(); render(); },
    );
    ctrlRow(ctx, [rChips]);
    render();
  }

  // 4.7: Heat Conduction Fin & Thermal Resistance
  function mountHeatConductionFin(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx } = ctx;
    const root = svg("1D heat conduction cooling fin temperature profile", "0 0 640 400");
    ctx.stage.append(root);

    let finL = 0.14; // 0.04 .. 0.24 m
    let kMat = 385; // 385 Copper, 205 Aluminum, 45 Steel

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const lenH = handle(hLayer, 410, 108, {
      color: "#b45309", r: 13, hitR: 26, label: "L", pulse: true,
      attrs: { "aria-label": "Drag cooling fin length" },
      onDrag: {
        onMove(px) {
          finL = clamp(lerp(0.04, 0.24, (px - 140) / 400), 0.04, 0.24);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Hot CPU base wall
      shape(scene, "rect", { x: 64, y: 52, width: 42, height: 110, rx: 8, fill: "#be123c" });
      shape(scene, "text", { x: 85, y: 112, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#ffffff" }, "100°C");

      // m = sqrt(hP / kA), assume h=45 W/m^2K, P/A = 2/t = 400 1/m
      const h = 45, PoverA = 400;
      const m = Math.sqrt((h * PoverA) / kMat);
      const mL = m * finL;
      const eta = safeDiv(Math.tanh(mL), mL, 1);
      const tTip = 25 + 75 / Math.cosh(mL);

      const lenPx = lerp(66, 400, (finL - 0.04) / 0.2);
      // Draw fin segments colored by temperature
      const N = 24;
      for (let i = 0; i < N; i++) {
        const xn = i / N;
        const x = finL * xn;
        const theta = Math.cosh(m * (finL - x)) / Math.cosh(mL);
        const rCol = Math.round(lerp(56, 220, theta));
        const bCol = Math.round(lerp(248, 38, theta));
        shape(scene, "rect", {
          x: (106 + xn * lenPx).toFixed(1),
          y: 94,
          width: (lenPx / N + 1).toFixed(1),
          height: 28,
          fill: `rgb(${rCol}, 90, ${bCol})`,
        });
      }
      moveHandle(lenH, 106 + lenPx, 108);

      // Temperature decay plot T(x)
      const ox = 106, oy = 336, pw = 450, ph = 154;
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 362, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Distance along Fin x (cm)");

      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const xn = i / 40;
        const x = finL * xn;
        const temp = 25 + (75 * Math.cosh(m * (finL - x))) / Math.cosh(mL);
        pts.push([ox + (x / 0.24) * pw, oy - ((temp - 20) / 85) * ph]);
      }
      shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--mech-svg-coral)", "stroke-width": 3.5 });

      const matName = kMat > 300 ? "Copper (k=385)" : kMat > 150 ? "Aluminum (k=205)" : "Steel (k=45)";
      addReadout(ctx, [
        ["Material", matName],
        ["Fin Length L", `${(finL * 100).toFixed(1)} cm`],
        ["Tip Temp T(L)", `${tTip.toFixed(1)} °C`, "var(--mech-svg-blue)"],
        ["Fin Efficiency η_f", `${(eta * 100).toFixed(1)}%`, "var(--mech-svg-green)"],
      ]);
      ctx.status(`🌡️ ${matName} · L = ${(finL * 100).toFixed(1)} cm → η_f = ${(eta * 100).toFixed(1)}%`, "good");
    }

    const mChips = chipGroup(
      [
        { value: "385", label: "Copper (385)" },
        { value: "205", label: "Aluminum (205)" },
        { value: "45", label: "Steel (45)" },
      ],
      "385",
      (v) => { kMat = Number(v); sfx.pop(); render(); },
    );
    ctrlRow(ctx, [mChips]);
    render();
  }

  // 4.8: Brayton & Rankine Thermo Cycles
  function mountBraytonRankineCycles(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx } = ctx;
    const root = svg("Brayton gas turbine and Rankine steam T-s cycles", "0 0 640 400");
    ctx.stage.append(root);

    let mode = "brayton"; // "brayton" | "rankine"
    let rp = 12; // pressure ratio 4..26 (Brayton) or Boiler P 2..16 MPa (Rankine)

    const ox = 84, oy = 332, pw = 490, ph = 264;
    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const rpH = handle(hLayer, 320, 120, {
      color: "#be123c", r: 14, hitR: 26, label: "r_p", pulse: true,
      attrs: { "aria-label": "Drag pressure ratio" },
      onDrag: {
        onMove(_x, py) {
          rp = clamp(Math.round(lerp(26, 4, (py - 84) / 210)), 4, 26);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 362, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Entropy s (kJ/kg·K)");
      shape(scene, "text", { x: 48, y: oy - ph / 2, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, transform: `rotate(-90 48 ${oy - ph / 2})` }, "Temperature T (K)");

      if (mode === "brayton") {
        const gamma = 1.4;
        const T1 = 300, T3 = 1450;
        const T2 = T1 * Math.pow(rp, (gamma - 1) / gamma);
        const T4 = T3 / Math.pow(rp, (gamma - 1) / gamma);
        const eta = 1 - Math.pow(rp, -(gamma - 1) / gamma);
        const wNet = (T3 - T4) - (T2 - T1); // cp=1 normalized

        const toX = (s) => ox + s * pw;
        const toY = (T) => oy - clamp(((T - 200) / 1400) * ph, 0, ph);

        const p1 = [toX(0.22), toY(T1)];
        const p2 = [toX(0.22), toY(T2)];
        const p3 = [toX(0.76), toY(T3)];
        const p4 = [toX(0.76), toY(T4)];

        shape(scene, "polygon", {
          points: `${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p3[0]},${p3[1]} ${p4[0]},${p4[1]}`,
          fill: "#d97706", "fill-opacity": 0.2, stroke: "var(--mech-svg-coral)", "stroke-width": 3.5,
        });
        [p1, p2, p3, p4].forEach((pt, idx) => {
          shape(scene, "circle", { cx: pt[0], cy: pt[1], r: 5.5, fill: "#0369a1" });
          const dx = idx === 1 ? -26 : idx < 2 ? -16 : 12;
          shape(scene, "text", { x: pt[0] + dx, y: pt[1] + 4, "font-size": 12, "font-weight": 800 }, `${idx + 1}`);
        });
        moveHandle(rpH, p2[0], p2[1]);

        addReadout(ctx, [
          ["Cycle", `Brayton Jet (r_p=${rp})`],
          ["T₂ / T₄", `${T2.toFixed(0)} K / ${T4.toFixed(0)} K`],
          ["Efficiency η", `${(eta * 100).toFixed(1)}%`, "var(--mech-svg-green)"],
          ["Work Index", `${wNet.toFixed(0)} kJ/kg`, "var(--mech-svg-blue)"],
        ]);
        ctx.status(`⚡ Brayton Gas Turbine · r_p = ${rp} → η = ${(eta * 100).toFixed(1)}%`, "good");
      } else {
        // Rankine steam dome & cycle
        const domePts = [];
        for (let i = 0; i <= 40; i++) {
          const s = lerp(0.18, 0.82, i / 40);
          const T = 310 + 340 * Math.sin(Math.PI * ((s - 0.18) / 0.64));
          domePts.push([ox + s * pw, oy - ((T - 260) / 560) * ph]);
        }
        shape(scene, "path", { d: pathFromPoints(domePts), fill: "var(--mech-sky)", "fill-opacity": 0.35, stroke: "var(--mech-svg-blue)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });

        const boilerT = 460 + rp * 11;
        const eta = clamp(0.24 + (rp / 26) * 0.21, 0.22, 0.45);
        const toX = (s) => ox + s * pw;
        const toY = (T) => oy - clamp(((T - 260) / 560) * ph, 0, ph);

        const p1 = [toX(0.22), toY(310)];
        const p2 = [toX(0.22), toY(325)];
        const p2b = [toX(0.36), toY(boilerT)];
        const p3 = [toX(0.75), toY(boilerT + 70)];
        const p4 = [toX(0.75), toY(310)];
        shape(scene, "polygon", {
          points: `${p1[0]},${p1[1]} ${p2[0]},${p2[1]} ${p2b[0]},${p2b[1]} ${p3[0]},${p3[1]} ${p4[0]},${p4[1]}`,
          fill: "#047857", "fill-opacity": 0.2, stroke: "var(--mech-svg-green)", "stroke-width": 3.5,
        });
        moveHandle(rpH, p3[0], p3[1]);

        addReadout(ctx, [
          ["Cycle", `Rankine Steam (${(rp * 0.6).toFixed(1)} MPa)`],
          ["Boiler Temp", `${boilerT.toFixed(0)} K`],
          ["Thermal η", `${(eta * 100).toFixed(1)}%`, "var(--mech-svg-green)"],
          ["Steam Dome", "2-Phase Vapor Loop"],
        ]);
        ctx.status(`⚡ Rankine Steam Plant · P_boiler = ${(rp * 0.6).toFixed(1)} MPa → η = ${(eta * 100).toFixed(1)}%`, "good");
      }
    }

    const cChips = chipGroup(
      [
        { value: "brayton", label: "Brayton (Jet)" },
        { value: "rankine", label: "Rankine (Steam)" },
      ],
      "brayton",
      (v) => { mode = v; sfx.pop(); render(); },
    );
    ctrlRow(ctx, [cChips]);
    render();
  }

  // 4.9: Fatigue S-N & Miner's Rule
  function mountFatigueSnMiner(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Wohler S-N fatigue curve and Miner cumulative damage", "0 0 640 400");
    ctx.stage.append(root);

    let sigA = 320; // 180 .. 520 MPa
    let nCycles = 12000;
    let damage = 0.28; // accumulated D = sum(n_i / N_i)
    const S_e = 210; // endurance limit for Steel

    const ox = 88, oy = 326, pw = 480, ph = 250;
    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const snH = handle(hLayer, 280, 180, {
      color: "#be123c", r: 13, hitR: 26, label: "σ", pulse: true,
      attrs: { "aria-label": "Drag cyclic stress amplitude" },
      onDrag: {
        onMove(_x, py) {
          sigA = clamp(Math.round(lerp(520, 180, (py - 84) / 220)), 180, 520);
          render();
        },
      },
    });

    function lifeCycles(S) {
      if (S <= S_e) return Infinity;
      // Basquin law: N = 1e6 * (S_e / S)^(-1/b), b = -0.105
      return Math.round(1e6 * Math.pow(S_e / S, 1 / 0.105));
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 356, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Cycles to Failure N (log₁₀ scale: 10³ → 10⁷)");
      shape(scene, "text", { x: 46, y: oy - ph / 2, "text-anchor": "middle", "font-size": 12, "font-weight": 800, transform: `rotate(-90 46 ${oy - ph / 2})` }, "Stress Amplitude σ_a (MPa)");

      const toX = (N) => ox + clamp((Math.log10(N) - 3) / 4, 0, 1) * pw;
      const toY = (S) => oy - clamp(((S - 150) / 400) * ph, 0, ph);

      // Endurance limit knee
      const yKnee = toY(S_e);
      shape(scene, "line", { x1: ox, y1: yKnee, x2: ox + pw, y2: yKnee, stroke: "var(--mech-svg-green)", "stroke-dasharray": "5 4", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw - 6, y: yKnee - 8, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: "var(--mech-svg-green)" }, `Endurance Limit S_e = ${S_e} MPa (∞ life)`);

      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const S = lerp(520, S_e, i / 40);
        pts.push([toX(lifeCycles(S)), toY(S)]);
      }
      pts.push([toX(1e7), toY(S_e)]);
      shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3.5 });

      const N_f = lifeCycles(sigA);
      const px = Number.isFinite(N_f) ? toX(N_f) : toX(1e7);
      const py = toY(sigA);
      shape(scene, "circle", { cx: px, cy: py, r: 6.5, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });
      moveHandle(snH, px, py);

      // Miner's Damage gauge bar at top-right (label above bar for clean contrast)
      const failed = damage >= 1.0;
      shape(scene, "text", { x: 466, y: 40, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: failed ? "var(--mech-svg-coral)" : "var(--mech-svg-ink)" }, `Miner Damage D = ${damage.toFixed(2)} / 1.00`);
      shape(scene, "rect", { x: 354, y: 48, width: 224, height: 24, rx: 8, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "rect", { x: 358, y: 52, width: clamp(damage * 216, 4, 216), height: 16, rx: 6, fill: failed ? "#be123c" : damage > 0.7 ? "#d97706" : "#047857" });

      addReadout(ctx, [
        ["Stress σ_a", `${sigA} MPa`],
        ["Life N_f", Number.isFinite(N_f) ? N_f.toLocaleString() : "∞ (Safe)", "var(--mech-svg-blue)"],
        ["Miner Sum D", `${damage.toFixed(2)} / 1.00`, failed ? "var(--mech-svg-coral)" : "var(--mech-svg-green)"],
        ["Status", failed ? "CRACK FAILURE!" : "Intact"],
      ]);
      ctx.status(failed ? "💥 Miner's Damage D ≥ 1.0 — Fatigue Crack!" : `📉 σ_a = ${sigA} MPa → N_f = ${Number.isFinite(N_f) ? N_f.toLocaleString() : "∞"}`, failed ? "danger" : "good");
    }

    const addBtn = btn("+ Add 10k Cycles", () => {
      const N_f = lifeCycles(sigA);
      if (Number.isFinite(N_f)) damage += nCycles / N_f;
      sfx.pop();
      render();
    }, { primary: true });
    const resetBtn = btn("New Part (D=0)", () => {
      damage = 0;
      sfx.chime();
      render();
    });
    ctrlRow(ctx, [addBtn, resetBtn]);
    render();
  }

  S.registerUnit("mechanical", "u4-ug-solid-fluid-thermo", [
    {
      id: "mohrs-circle",
      tier: "ug",
      icon: "🎯",
      title: "Mohr's Circle & Von Mises",
      prompt: "Drag σₓ, σᵧ, and τₓᵧ handles on the element to rotate Mohr's Circle & test Von Mises!",
      speech: {
        en: "Drag normal and shear stresses to find principal stresses and test the Von Mises yield limit!",
        fr: "Modifie les contraintes pour lire le cercle de Mohr et tester le critère de Von Mises !",
        zh: "拖动正应力与剪应力手柄，实时观察莫尔圆主应力与冯·米塞斯屈服判据！",
        yue: "拖動正應力同剪應力手柄，即時睇莫爾圓主應力同馮·米塞斯屈服準則！",
      },
      biggerIdea: {
        summary: "Stress components depend on coordinate orientation, tracing Mohr's Circle of radius R. Ductile metals yield when distortion energy reaches σ_vM ≥ σ_y.",
        formula: "σ₁,₂ = (σₓ+σᵧ)/2 ± √[((σₓ−σᵧ)/2)² + τₓᵧ²]     σ_vM = √(σ₁² − σ₁σ₂ + σ₂²)",
        note: "Assumes plane stress (σ₃ = 0) with yield strength σ_y = 250 MPa.",
      },
      mount: mountMohrsCircle,
    },
    {
      id: "beam-bending-deflection",
      tier: "ug",
      icon: "🌉",
      title: "Beam Bending M(x) & w(x)",
      prompt: "Drag the load along the beam to inspect Shear V(x), Bending Moment M(x), and deflection!",
      speech: {
        en: "Slide the load across the beam and compare simply supported versus cantilever bending!",
        fr: "Déplace la charge sur la poutre pour comparer les diagrammes d’effort tranchant et de moment !",
        zh: "沿梁拖动荷载位置，实时观察剪力图、弯矩图与挠度曲线的变化！",
        yue: "沿住條樑拖動荷載位置，即時睇剪力圖、彎矩圖同埋撓度曲線點變！",
      },
      biggerIdea: {
        summary: "Shear V(x) is the slope of Bending Moment M(x), and M(x) drives curvature w''(x) = M/EI. Cantilever beams carry huge moment at the clamped wall!",
        formula: "EI w''''(x) = q(x),   V(x) = dM/dx",
        note: "Powered by StemEngines.fields.beamBending Euler-Bernoulli closed-form beam solver.",
      },
      mount: mountBeamBending,
    },
    {
      id: "euler-column-buckling",
      tier: "ug",
      icon: "🏛️",
      title: "Column Euler Buckling P_cr",
      prompt: "Push axial compression down past P_cr and swap Pinned vs Fixed end supports!",
      speech: {
        en: "Push down on the slender column until it snaps sideways at Euler's critical buckling load!",
        fr: "Comprime la colonne jusqu’à ce qu’elle flambe latéralement à la charge critique d’Euler !",
        zh: "增大轴向压力直到超过欧拉临界荷载，对比铰支与固支边界的抗屈曲能力！",
        yue: "加大軸向壓力直到超過歐拉臨界荷載，對比唔同支承邊界幾時屈曲！",
      },
      biggerIdea: {
        summary: "Slender columns fail by sudden sideways buckling long before the metal crushes! Clamping both ends (K = 0.5) quadruples buckling strength over pinned ends.",
        formula: "P_cr = π² E I / (K L)²",
        note: "Elastic Euler column theory for slender bars (L/r ≫ 1) without initial geometric imperfection.",
      },
      mount: mountEulerColumnBuckling,
    },
    {
      id: "planetary-epicyclic-gears",
      tier: "ug",
      icon: "🪐",
      title: "Planetary Epicyclic Gears",
      prompt: "Hold Sun, Carrier, or Ring fixed and resize sun teeth to explore Willis gear ratios!",
      speech: {
        en: "Lock different parts of the planetary gearset to switch reduction, overdrive, or reverse!",
        fr: "Bloque la couronne, le solaire ou le porte-satellites pour explorer les trains épicycloïdaux !",
        zh: "分别锁止太阳轮、行星架或齿圈，体验行星齿轮系的多种传动比和反转！",
        yue: "分別鎖住太陽輪、行星架或齒圈，體驗行星齒輪組點樣變速同反轉！",
      },
      biggerIdea: {
        summary: "A planetary gearset packs huge torque into a compact ring by sharing load across three planet gears. Choosing which member to hold yields different gear ratios!",
        formula: "(ω_R − ω_C) / (ω_S − ω_C) = −N_S / N_R,   N_R = N_S + 2 N_P",
        note: "Basis of automatic transmissions, hybrid EV e-CVTs, and wind-turbine gearboxes.",
      },
      mount: mountPlanetaryEpicyclicGears,
    },
    {
      id: "vibration-resonance-transmissibility",
      tier: "ug",
      icon: "📡",
      title: "Resonance & Transmissibility",
      prompt: "Sweep frequency ratio r = ω/ωₙ past √2 to cross from resonance amplification into isolation!",
      speech: {
        en: "Sweep motor frequency past square root of two to isolate vibrations instead of amplifying them!",
        fr: "Balaie le rapport de fréquence au-delà de √2 pour passer de la résonance à l’isolation !",
        zh: "把激振频率比扫过根号2，体验从共振放大跨入减振隔振区！",
        yue: "將頻率比掃過開方2，睇下點樣由共振放大變成隔振！",
      },
      biggerIdea: {
        summary: "Soft rubber mounts only isolate machine shake when excitation frequency ω exceeds √2 ωₙ! Below √2, springs actually amplify floor vibration.",
        formula: "TR = √[(1 + (2ζr)²) / ((1 − r²)² + (2ζr)²)]",
        note: "Note that heavy damping ζ cuts the r=1 peak but slightly reduces high-frequency isolation above √2.",
      },
      mount: mountVibrationResonanceTransmissibility,
    },
    {
      id: "reynolds-moody-friction",
      tier: "ug",
      icon: "💧",
      title: "Reynolds & Moody Friction",
      prompt: "Drag flow speed past Re = 2300 and roughen pipe walls to read the Moody friction factor!",
      speech: {
        en: "Push pipe flow past Reynolds 2300 to watch smooth laminar streaks turn turbulent!",
        fr: "Augmente le nombre de Reynolds au-delà de 2300 pour passer du régime laminaire au turbulent !",
        zh: "拖动雷诺数跨越2300临界点，观察层流抛物线剖面转变为湍流与莫迪图摩擦系数！",
        yue: "拖動雷諾數越過2300臨界點，睇層流變湍流同莫迪圖摩擦係數點變！",
      },
      biggerIdea: {
        summary: "Below Re = 2300, viscosity keeps fluid gliding in smooth parabolic layers (f = 64/Re). Above Re ≈ 4000, eddies mix momentum and wall roughness dominates!",
        formula: "Re = ρ V D / μ,   ΔP = f (L/D) (½ ρ V²)",
        note: "Turbulent friction factor evaluated via Haaland's explicit Colebrook-White approximation.",
      },
      mount: mountReynoldsMoodyFriction,
    },
    {
      id: "heat-conduction-fin",
      tier: "ug",
      icon: "🌡️",
      title: "Heat Conduction Fin & R_th",
      prompt: "Drag cooling fin length L and pick Copper vs Steel to watch temperature decay & efficiency!",
      speech: {
        en: "Stretch the cooling fin and compare copper versus steel to see how far heat travels!",
        fr: "Allonge l’ailette et compare le cuivre à l’acier pour voir l’efficacité de refroidissement !",
        zh: "拖动散热翅片长度并对比铜、铝、钢的热导率，观察温度衰减与翅片效率！",
        yue: "拖長散熱片並對比銅、鋁、鋼，睇下溫度點樣沿住散熱片降落！",
      },
      biggerIdea: {
        summary: "Long fins cool well only if heat conducts along the metal faster than air carries it away. High-conductivity copper keeps the tip hot so the whole fin works!",
        formula: "θ(x)/θ₀ = cosh(m(L−x)) / cosh(mL),   η_f = tanh(mL)/(mL)",
        note: "1D steady fin equation with insulated tip boundary condition and h = 45 W/(m²·K).",
      },
      mount: mountHeatConductionFin,
    },
    {
      id: "brayton-rankine-cycles",
      tier: "ug",
      icon: "⚡",
      title: "Brayton & Rankine Cycles",
      prompt: "Drag compressor pressure ratio r_p or switch between jet Brayton and steam Rankine T-s loops!",
      speech: {
        en: "Raise compressor pressure ratio on the temperature-entropy chart to boost turbine efficiency!",
        fr: "Augmente le taux de compression sur le diagramme T-s pour améliorer le rendement !",
        zh: "在温熵图上调节压气机压比，对比布雷顿燃气轮机与朗肯蒸汽动力循环！",
        yue: "喺溫熵圖上面調節壓縮比，對比噴射機布雷頓循環同蒸汽朗肯循環！",
      },
      biggerIdea: {
        summary: "Jet turbines (Brayton) stay single-phase gas and gain efficiency with higher pressure ratio r_p, while steam power plants (Rankine) boil and condense inside the vapor dome!",
        formula: "η_Brayton = 1 − r_p^{−(γ−1)/γ}",
        note: "Ideal air-standard Brayton cycle (γ = 1.4) compared with ideal superheated Rankine vapor loop.",
      },
      mount: mountBraytonRankineCycles,
    },
    {
      id: "fatigue-sn-miner",
      tier: "ug",
      icon: "📉",
      title: "Fatigue S-N & Miner's Rule",
      prompt: "Drag cyclic stress on the S-N curve and stack load blocks to watch Miner's damage reach 1!",
      speech: {
        en: "Test repeated stress cycles on the Wöhler curve until cumulative Miner damage cracks the part!",
        fr: "Cumule les cycles de contrainte sur la courbe S-N jusqu’à ce que le dommage de Miner atteigne 1 !",
        zh: "在S-N疲劳曲线上拖动交变应力幅值并叠加循环次数，观察迈纳损伤何时达到1！",
        yue: "喺S-N疲勞曲線拖動應力幅值並累加循環次數，睇下邁納損傷幾時爆表！",
      },
      biggerIdea: {
        summary: "Metals fail below their yield strength if shaken millions of times! Keep steel below its endurance limit S_e for infinite life, or track linear damage fractions n_i / N_i.",
        formula: "D = Σ (nᵢ / Nᵢ) ≥ 1,   σ_a = σ'_f (2N)^b",
        note: "Palmgren-Miner linear damage accumulation rule paired with Basquin S-N curve.",
      },
      mount: mountFatigueSnMiner,
    },
  ]);
})();
