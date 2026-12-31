/* Unit 6 (MS / PhD): Nonlinear Mechanics, Lubrication, Rotordynamics & Multiphysics (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMechKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout, makeCanvasStage } = K;

  // 6.1: Hyperelastic Mooney-Rivlin Rubber Stretch
  function mountMooneyRivlinHyperelastic(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx } = ctx;
    const root = svg("Mooney-Rivlin vs Neo-Hookean hyperelastic rubber stretch", "0 0 640 400");
    ctx.stage.append(root);

    let stretch = 2.1; // lambda = 1.0 .. 4.0
    let c01 = 0.25; // MPa (C10 fixed at 0.45 MPa)
    const c10 = 0.45;
    let loadMode = "uniaxial"; // "uniaxial" | "biaxial"

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const strH = handle(hLayer, 260, 88, {
      color: "#be123c", r: 13, hitR: 26, label: "λ", pulse: true,
      attrs: { "aria-label": "Drag elastomer stretch ratio lambda" },
      onDrag: {
        onMove(px) {
          stretch = clamp(lerp(1.0, 4.0, (px - 120) / 360), 1.0, 4.0);
          render();
        },
      },
    });

    function nominalStress(lam, mode, c1, c2) {
      if (mode === "uniaxial") {
        // P = 2 (lam - lam^-2) (C10 + C01 / lam)
        return 2 * (lam - 1 / (lam * lam)) * (c1 + c2 / lam);
      }
      // Equibiaxial: P = 2 (lam - lam^-5) (C10 + C01 * lam^2)
      return 2 * (lam - Math.pow(lam, -5)) * (c1 + c2 * lam * lam);
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Top rubber strip visual (incompressible: w = w0 / sqrt(lam))
      const wPx = lerp(60, 360, (stretch - 1) / 3);
      const hPx = clamp(56 / Math.sqrt(stretch), 18, 56);
      shape(scene, "rect", { x: 88, y: 56, width: 22, height: 64, rx: 4, fill: "#475569" });
      shape(scene, "rect", { x: 110, y: 88 - hPx / 2, width: wPx, height: hPx, rx: 6, fill: "#b45309", "fill-opacity": 0.85, stroke: "#0f172a", "stroke-width": 2 });
      moveHandle(strH, 110 + wPx, 88);

      // Stress-stretch curve
      const ox = 86, oy = 336, pw = 486, ph = 188;
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 364, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Stretch Ratio λ = L / L₀ (1.0 → 4.0)");

      const maxP = loadMode === "biaxial" ? 18 : 6.0;
      const toX = (l) => ox + ((l - 1) / 3) * pw;
      const toY = (p) => oy - clamp((p / maxP) * ph, 0, ph);

      const nhPts = [], mrPts = [];
      for (let i = 0; i <= 50; i++) {
        const l = lerp(1.0, 4.0, i / 50);
        nhPts.push([toX(l), toY(nominalStress(l, loadMode, c10, 0))]);
        mrPts.push([toX(l), toY(nominalStress(l, loadMode, c10, c01))]);
      }
      shape(scene, "path", { d: pathFromPoints(nhPts), fill: "none", stroke: "var(--mech-svg-muted)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
      shape(scene, "path", { d: pathFromPoints(mrPts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3.5 });

      const pCur = nominalStress(stretch, loadMode, c10, c01);
      shape(scene, "circle", { cx: toX(stretch), cy: toY(pCur), r: 6.5, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });

      const I1 = loadMode === "uniaxial" ? stretch * stretch + 2 / stretch : 2 * stretch * stretch + Math.pow(stretch, -4);
      addReadout(ctx, [
        ["Stretch λ", `${stretch.toFixed(2)}× (${loadMode})`],
        ["Invariant I₁", I1.toFixed(2)],
        ["Mooney-Rivlin P", `${pCur.toFixed(2)} MPa`, "var(--mech-svg-blue)"],
        ["Neo-Hookean P", `${nominalStress(stretch, loadMode, c10, 0).toFixed(2)} MPa`],
      ]);
      ctx.status(`🎈 λ = ${stretch.toFixed(2)}× · Mooney-Rivlin Nominal Stress = ${pCur.toFixed(2)} MPa`, "good");
    }

    ctrlRow(ctx, [
      chipGroup([{ value: "uniaxial", label: "Uniaxial" }, { value: "biaxial", label: "Equibiaxial" }], "uniaxial", (v) => { loadMode = v; sfx.pop(); render(); }),
      chipGroup([{ value: "0", label: "Neo-Hookean" }, { value: "0.25", label: "C₀₁=0.25" }], "0.25", (v) => { c01 = Number(v); sfx.pop(); render(); }),
    ]);
    render();
  }

  // 6.2: Nonlinear Duffing Hardening Oscillator & Jump
  function mountDuffingNonlinearJump(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, btn, sfx } = ctx;
    const root = svg("Duffing nonlinear hardening frequency response jump", "0 0 640 400");
    ctx.stage.append(root);

    let beta = 0.45; // hardening nonlinearity
    let omega = 1.35; // 0.4 .. 2.4
    let branch = "upper"; // "upper" (sweep up) | "lower" (sweep down)
    const zeta = 0.08, F = 0.35;

    const ox = 86, oy = 330, pw = 486, ph = 256;
    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const wH = handle(hLayer, 280, 330, {
      color: "#be123c", r: 13, hitR: 26, label: "ω", pulse: true,
      attrs: { "aria-label": "Sweep excitation frequency omega" },
      onDrag: {
        onMove(px) {
          const prevW = omega;
          omega = clamp(lerp(0.4, 2.4, (px - ox) / pw), 0.4, 2.4);
          // Automatic jump hysteresis logic
          const roots = solveDuffingAmps(omega);
          if (roots.length === 1) branch = omega > 1.3 ? "lower" : "upper";
          else if (prevW < omega && branch === "upper" && roots.length === 0) branch = "lower";
          render();
        },
      },
    });

    function solveDuffingAmps(w) {
      // Backbone: ((1 - w^2 + 0.75*beta*A^2)^2 + (2*zeta*w)^2) * A^2 = F^2
      const valid = [];
      let prevF = null;
      for (let i = 1; i <= 260; i++) {
        const A = (i / 260) * 3.2;
        const detune = 1 - w * w + 0.75 * beta * A * A;
        const val = (detune * detune + 4 * zeta * zeta * w * w) * A * A - F * F;
        if (prevF !== null && prevF * val <= 0) valid.push(A);
        prevF = val;
      }
      return valid;
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 360, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Frequency ω / ω₀");
      shape(scene, "text", { x: 46, y: oy - ph / 2, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, transform: `rotate(-90 46 ${oy - ph / 2})` }, "Amplitude A");

      const toX = (w) => ox + ((w - 0.4) / 2.0) * pw;
      const toY = (A) => oy - clamp((A / 3.0) * ph, 0, ph);

      // Backbone curve w = sqrt(1 + 0.75 * beta * A^2)
      const bbPts = [];
      for (let i = 0; i <= 40; i++) {
        const A = lerp(0, 2.8, i / 40);
        const w = Math.sqrt(1 + 0.75 * beta * A * A);
        if (w <= 2.4) bbPts.push([toX(w), toY(A)]);
      }
      shape(scene, "path", { d: pathFromPoints(bbPts), fill: "none", stroke: "var(--mech-svg-amber)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      // Plot all real amplitude branches
      for (let i = 0; i <= 90; i++) {
        const w = lerp(0.4, 2.4, i / 90);
        const amps = solveDuffingAmps(w);
        amps.forEach((A, idx) => {
          const isUnstable = amps.length === 3 && idx === 1;
          shape(scene, "circle", {
            cx: toX(w).toFixed(1),
            cy: toY(A).toFixed(1),
            r: isUnstable ? 2 : 3.2,
            fill: isUnstable ? "var(--mech-svg-muted)" : "var(--mech-svg-blue)",
          });
        });
      }

      const curAmps = solveDuffingAmps(omega);
      const curA = curAmps.length === 0 ? 0.2 : curAmps.length === 1 ? curAmps[0] : branch === "upper" ? curAmps[curAmps.length - 1] : curAmps[0];
      const cx = toX(omega), cy = toY(curA);
      shape(scene, "line", { x1: cx, y1: oy, x2: cx, y2: cy, stroke: "var(--mech-svg-coral)", "stroke-width": 2 });
      shape(scene, "circle", { cx, cy, r: 7, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });
      moveHandle(wH, cx, oy);

      const bistable = curAmps.length >= 3;
      addReadout(ctx, [
        ["Frequency ω", omega.toFixed(2)],
        ["Nonlinearity β", beta.toFixed(2)],
        ["Amplitude A", curA.toFixed(2), "var(--mech-svg-blue)"],
        ["Bistable Zone", bistable ? `YES (${branch} branch)` : "Single Solution", bistable ? "var(--mech-svg-amber)" : "var(--mech-svg-green)"],
      ]);
      ctx.status(bistable ? `〰️ Bistable hysteresis! Jump between upper & lower branches!` : `〰️ ω = ${omega.toFixed(2)} · Amplitude A = ${curA.toFixed(2)}`, bistable ? "warn" : "good");
    }

    ctrlRow(ctx, [
      chipGroup([{ value: "0", label: "Linear (β=0)" }, { value: "0.45", label: "Hardening (β=0.45)" }], "0.45", (v) => { beta = Number(v); sfx.pop(); render(); }),
      btn("Upper Branch", () => { branch = "upper"; sfx.pop(); render(); }),
      btn("Lower Branch", () => { branch = "lower"; sfx.pop(); render(); }),
    ]);
    render();
  }

  // 6.3: Elasto-Hydrodynamic Lubrication (EHL) Bearing Film
  function mountEhlBearingFilm(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, sfx } = ctx;
    const root = svg("Elasto-hydrodynamic lubrication (EHL) film and Petrusevich spike", "0 0 640 400");
    ctx.stage.append(root);

    let speedU = 2.4; // 0.5 .. 5.0 m/s
    let loadW = 1.6; // 0.8 .. 3.0 kN

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const speedH = handle(hLayer, 260, 74, {
      color: "#0369a1", r: 13, hitR: 26, label: "U", pulse: true,
      attrs: { "aria-label": "Drag shaft surface speed U" },
      onDrag: { onMove(px) { speedU = clamp(lerp(0.5, 5.0, (px - 100) / 420), 0.5, 5.0); render(); } },
    });
    const loadH = handle(hLayer, 320, 140, {
      color: "#be123c", r: 13, hitR: 26, label: "W",
      attrs: { "aria-label": "Drag bearing normal load W" },
      onDrag: { onMove(_px, py) { loadW = clamp(lerp(3.0, 0.8, (py - 110) / 70), 0.8, 3.0); render(); } },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Dowson-Higginson dimensionless minimum film thickness h_min ~ U^0.7 * W^-0.13
      const hMinUm = 0.85 * Math.pow(speedU, 0.7) * Math.pow(loadW, -0.18);
      const flatW = 85 * Math.sqrt(loadW);
      const sx = 100 + ((speedU - 0.5) / 4.5) * 420;
      const ly = lerp(110, 180, (3.0 - loadW) / 2.2);

      // Top roller flattening + oil wedge
      shape(scene, "rect", { x: 80, y: 205, width: 480, height: 22, rx: 4, fill: "#475569" });
      shape(scene, "path", {
        d: `M ${320 - flatW - 70} 120 Q 320 220 ${320 + flatW + 70} 120 Z`,
        fill: "#cbd5e1", stroke: "#0f172a", "stroke-width": 2,
      });
      // Film gap with constriction nip at outlet x=+flatW*0.7
      const filmPts = [];
      for (let i = 0; i <= 50; i++) {
        const xn = lerp(-1.5, 1.5, i / 50);
        const nip = 0.35 * Math.exp(-Math.pow((xn - 0.72) / 0.14, 2));
        const hPx = (14 * hMinUm + 38 * Math.max(0, Math.abs(xn) - 0.85) ** 2 - nip * 8);
        filmPts.push([320 + xn * 140, 205 - clamp(hPx, 3, 55)]);
      }
      shape(scene, "path", { d: pathFromPoints(filmPts), fill: "none", stroke: "#b45309", "stroke-width": 4 });
      moveHandle(speedH, sx, 74);
      moveHandle(loadH, 320, ly);

      // Bottom EHL Pressure Profile with Petrusevich Spike
      const ox = 86, oy = 352, pw = 468, ph = 112;
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      const pPts = [];
      for (let i = 0; i <= 80; i++) {
        const xn = lerp(-1.5, 1.5, i / 80);
        const hertz = xn >= -1 && xn <= 1 ? Math.sqrt(Math.max(0, 1 - xn * xn)) * (0.45 + 0.25 * loadW) : Math.exp(-Math.pow((xn + 1) * 3, 2)) * 0.25;
        const spike = (0.18 + 0.15 * speedU) * Math.exp(-Math.pow((xn - 0.74) / 0.08, 2));
        pPts.push([ox + ((xn + 1.5) / 3) * pw, oy - clamp((hertz + spike) * ph * 0.75, 0, ph)]);
      }
      shape(scene, "path", { d: pathFromPoints(pPts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3.2 });
      shape(scene, "text", { x: ox + pw * 0.74, y: oy - ph + 14, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--mech-svg-coral)" }, "Petrusevich Spike");

      addReadout(ctx, [
        ["Roll Speed U", `${speedU.toFixed(1)} m/s`],
        ["Bearing Load W", `${loadW.toFixed(1)} kN`],
        ["Min Film h_min", `${hMinUm.toFixed(2)} μm`, hMinUm < 0.7 ? "var(--mech-svg-coral)" : "var(--mech-svg-green)"],
        ["Regime", hMinUm < 0.7 ? "Boundary Wear!" : "Full EHL Film"],
      ]);
      ctx.status(hMinUm < 0.7 ? `⚠️ Thin film (${hMinUm.toFixed(2)} μm) — asperity contact!` : `🛢️ EHL Film = ${hMinUm.toFixed(2)} μm separates steel surfaces!`, hMinUm < 0.7 ? "warn" : "good");
    }

    ctrlRow(ctx, [
      K.btn ? undefined : undefined,
    ].filter(Boolean));
    ctx.controls.append(
      ctx.btn("High Speed (4.5 m/s)", () => { speedU = 4.5; loadW = 1.2; sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Heavy Crush (2.8 kN)", () => { speedU = 0.8; loadW = 2.8; sfx.pop(); render(); }),
    );
    render();
  }

  // 6.4: Acoustic-Structure Modal Coupling
  function mountAcousticStructureCoupling(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Acoustic cavity and vibrating plate modal veering", "0 0 640 400");
    ctx.stage.append(root);

    let cavityDepth = 0.42; // 0.2 .. 0.8 m
    let couplingK = 0.22; // 0.02 .. 0.45
    const fStruct = 280; // Hz uncoupled plate mode

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const depthH = handle(hLayer, 200, 145, {
      color: "#0369a1", r: 13, hitR: 26, label: "L", pulse: true,
      attrs: { "aria-label": "Drag acoustic cavity depth" },
      onDrag: { onMove(px) { cavityDepth = clamp(lerp(0.2, 0.85, (px - 70) / 190), 0.2, 0.85); render(); } },
    });

    function coupledFreqs(d, c) {
      const fAc = 343 / (2 * d); // half-wave cavity mode Hz
      const avg = 0.5 * (fStruct + fAc);
      const diff = 0.5 * (fStruct - fAc);
      const split = Math.sqrt(diff * diff + Math.pow(c * 240, 2));
      return { fAc, fMinus: avg - split, fPlus: avg + split };
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Left: Cavity box with vibrating plate
      const dPx = lerp(60, 190, (cavityDepth - 0.2) / 0.65);
      shape(scene, "rect", { x: 70, y: 74, width: dPx, height: 144, rx: 6, fill: "var(--mech-sky)", "fill-opacity": 0.45, stroke: "#475569", "stroke-width": 3 });
      shape(scene, "line", { x1: 70, y1: 74, x2: 70, y2: 218, stroke: "#be123c", "stroke-width": 6 });
      moveHandle(depthH, 70 + dPx, 145);

      // Right: Eigenvalue veering plot vs cavity depth
      const ox = 314, oy = 330, pw = 276, ph = 250;
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 360, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Cavity Depth L (m)");

      const toX = (d) => ox + ((d - 0.2) / 0.65) * pw;
      const toY = (f) => oy - clamp(((f - 100) / 700) * ph, 0, ph);

      const loPts = [], hiPts = [];
      for (let i = 0; i <= 50; i++) {
        const d = lerp(0.2, 0.85, i / 50);
        const r = coupledFreqs(d, couplingK);
        loPts.push([toX(d), toY(r.fMinus)]);
        hiPts.push([toX(d), toY(r.fPlus)]);
      }
      shape(scene, "line", { x1: ox, y1: toY(fStruct), x2: ox + pw, y2: toY(fStruct), stroke: "var(--mech-svg-muted)", "stroke-dasharray": "4 4" });
      shape(scene, "path", { d: pathFromPoints(loPts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3.5 });
      shape(scene, "path", { d: pathFromPoints(hiPts), fill: "none", stroke: "var(--mech-svg-coral)", "stroke-width": 3.5 });

      const cur = coupledFreqs(cavityDepth, couplingK);
      shape(scene, "circle", { cx: toX(cavityDepth), cy: toY(cur.fMinus), r: 6, fill: "#0369a1" });
      shape(scene, "circle", { cx: toX(cavityDepth), cy: toY(cur.fPlus), r: 6, fill: "#be123c" });

      addReadout(ctx, [
        ["Cavity Depth L", `${cavityDepth.toFixed(2)} m`],
        ["Uncoupled f_ac", `${cur.fAc.toFixed(0)} Hz`],
        ["Coupled f₋ / f₊", `${cur.fMinus.toFixed(0)} / ${cur.fPlus.toFixed(0)} Hz`, "var(--mech-svg-violet)"],
        ["Mode Split Δf", `${(cur.fPlus - cur.fMinus).toFixed(0)} Hz`],
      ]);
      ctx.status(`🔊 Mode Veering: f₋=${cur.fMinus.toFixed(0)} Hz, f₊=${cur.fPlus.toFixed(0)} Hz (Split ${(cur.fPlus - cur.fMinus).toFixed(0)} Hz)`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "0.04", label: "Weak Coupling" }, { value: "0.24", label: "Strong Coupling" }], "0.22", (v) => { couplingK = Number(v); sfx.pop(); render(); }),
      ctx.btn("Tune Resonance", () => { cavityDepth = 343 / (2 * fStruct); sfx.chime(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 6.5: Rotor-Dynamics Campbell Critical Speed Whirl
  function mountRotordynamicsCampbell(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, sfx, onCleanup } = ctx;
    const root = svg("Rotordynamics Campbell diagram forward and backward whirl", "0 0 640 400");
    ctx.stage.append(root);

    let spinRpm = 2400; // 400 .. 6000 RPM
    let gyroG = 0.28; // gyroscopic splitting factor
    const w0Hz = 52; // non-spinning natural frequency Hz
    let orbitTheta = 0;

    const ox = 290, oy = 330, pw = 300, ph = 256;
    const scene = shape(root, "g", { "pointer-events": "none" });
    const rotorDot = shape(root, "circle", { cx: 145, cy: 195, r: 10, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });
    const hLayer = shape(root, "g", {});

    const rpmH = handle(hLayer, 390, 330, {
      color: "#0369a1", r: 13, hitR: 26, label: "Ω", pulse: true,
      attrs: { "aria-label": "Drag rotor spin speed RPM" },
      onDrag: { onMove(px) { spinRpm = clamp(Math.round(lerp(400, 6000, (px - ox) / pw)), 400, 6000); renderStatic(); } },
    });

    function freqsHz(rpm) {
      const spinHz = rpm / 60;
      const fFwd = Math.sqrt(w0Hz * w0Hz + Math.pow(gyroG * spinHz, 2)) + gyroG * spinHz;
      const fBwd = Math.max(8, Math.sqrt(w0Hz * w0Hz + Math.pow(gyroG * spinHz, 2)) - gyroG * spinHz);
      return { spinHz, fFwd, fBwd };
    }

    function renderStatic() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Left: Orbit view
      shape(scene, "circle", { cx: 145, cy: 195, r: 86, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)", "stroke-width": 2 });
      shape(scene, "circle", { cx: 145, cy: 195, r: 6, fill: "#475569" });
      shape(scene, "text", { x: 145, y: 88, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Shaft Orbit (End View)");

      // Right: Campbell Diagram (Hz vs RPM)
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 360, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Shaft Speed Ω (RPM)");

      const toX = (rpm) => ox + ((rpm - 400) / 5600) * pw;
      const toY = (hz) => oy - clamp((hz / 120) * ph, 0, ph);

      const fwdPts = [], bwdPts = [], syncPts = [];
      for (let i = 0; i <= 40; i++) {
        const r = lerp(400, 6000, i / 40);
        const f = freqsHz(r);
        fwdPts.push([toX(r), toY(f.fFwd)]);
        bwdPts.push([toX(r), toY(f.fBwd)]);
        syncPts.push([toX(r), toY(f.spinHz)]);
      }
      shape(scene, "path", { d: pathFromPoints(fwdPts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3 });
      shape(scene, "path", { d: pathFromPoints(bwdPts), fill: "none", stroke: "var(--mech-svg-green)", "stroke-width": 3 });
      shape(scene, "path", { d: pathFromPoints(syncPts), fill: "none", stroke: "var(--mech-svg-coral)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
      shape(scene, "text", { x: ox + pw - 6, y: toY(100) + 12, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--mech-svg-coral)" }, "1× Spin Line");

      const { spinHz, fFwd, fBwd } = freqsHz(spinRpm);
      const cx = toX(spinRpm);
      shape(scene, "line", { x1: cx, y1: oy - ph, x2: cx, y2: oy, stroke: "var(--mech-svg-amber)", "stroke-width": 2 });
      moveHandle(rpmH, cx, oy);

      const nearCrit = Math.abs(spinHz - fFwd) < 4 || Math.abs(spinHz - fBwd) < 4;
      addReadout(ctx, [
        ["Spin Speed Ω", `${spinRpm} RPM (${spinHz.toFixed(1)} Hz)`],
        ["Forward Whirl", `${fFwd.toFixed(1)} Hz`, "var(--mech-svg-blue)"],
        ["Backward Whirl", `${fBwd.toFixed(1)} Hz`, "var(--mech-svg-green)"],
        ["Critical Status", nearCrit ? "CRITICAL WHIRL!" : "Smooth Spin", nearCrit ? "var(--mech-svg-coral)" : "var(--mech-svg-green)"],
      ]);
      ctx.status(nearCrit ? `⚠️ CRITICAL SPEED! 1× unbalance excites whirl!` : `🌪️ Ω = ${spinRpm} RPM · Forward ${fFwd.toFixed(1)} Hz, Backward ${fBwd.toFixed(1)} Hz`, nearCrit ? "danger" : "good");
    }

    let raf = 0;
    const loop = () => {
      const { spinHz, fFwd, fBwd } = freqsHz(spinRpm);
      const amp = clamp(18 / Math.max(3, Math.min(Math.abs(spinHz - fFwd), Math.abs(spinHz - fBwd))), 16, 72);
      orbitTheta += 0.06 * (spinRpm / 1500);
      rotorDot.setAttribute("cx", (145 + Math.cos(orbitTheta) * amp).toFixed(1));
      rotorDot.setAttribute("cy", (195 + Math.sin(orbitTheta) * amp).toFixed(1));
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "0.05", label: "Thin Disk" }, { value: "0.32", label: "Heavy Gyro Disk" }], "0.28", (v) => { gyroG = Number(v); sfx.pop(); renderStatic(); }),
      ctx.btn("Hit Critical!", () => { spinRpm = 4250; sfx.boing(); renderStatic(); }, { primary: true }),
    ]);
    renderStatic();
  }

  // 6.6: Plasticity Tresca vs von Mises Yield Surface
  function mountPlasticityTrescaMises(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Principal stress space Tresca hexagon vs von Mises ellipse", "0 0 640 400");
    ctx.stage.append(root);

    const sy = 240;
    let s1 = 160, s2 = 80;
    const cx0 = 320, cy0 = 200, sc = 0.56;

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const stH = handle(hLayer, cx0 + s1 * sc, cy0 - s2 * sc, {
      color: "#be123c", r: 12, hitR: 25, label: "σ", pulse: true,
      attrs: { "aria-label": "Drag principal stress point (sigma1, sigma2)" },
      onDrag: {
        onMove(px, py) {
          s1 = clamp(Math.round((px - cx0) / sc), -300, 300);
          s2 = clamp(Math.round((cy0 - py) / sc), -300, 300);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "line", { x1: 90, y1: cy0, x2: 550, y2: cy0, stroke: "var(--mech-svg-axis)", "stroke-width": 1.8 });
      shape(scene, "line", { x1: cx0, y1: 36, x2: cx0, y2: 364, stroke: "var(--mech-svg-axis)", "stroke-width": 1.8 });
      shape(scene, "text", { x: 540, y: cy0 - 8, "text-anchor": "end", "font-size": 12, "font-weight": 800 }, "σ₁ (MPa)");
      shape(scene, "text", { x: cx0 + 10, y: 50, "font-size": 12, "font-weight": 800 }, "σ₂");

      // von Mises ellipse: s1^2 - s1*s2 + s2^2 = sy^2
      const vmPts = [];
      for (let i = 0; i <= 90; i++) {
        const a = (i / 90) * Math.PI * 2;
        const den = Math.sqrt(Math.cos(a) ** 2 - Math.cos(a) * Math.sin(a) + Math.sin(a) ** 2);
        const r = sy / den;
        vmPts.push([cx0 + r * Math.cos(a) * sc, cy0 - r * Math.sin(a) * sc]);
      }
      shape(scene, "path", { d: pathFromPoints(vmPts) + " Z", fill: "#0369a1", "fill-opacity": 0.14, stroke: "var(--mech-svg-blue)", "stroke-width": 3 });

      // Tresca hexagon vertices: (sy,0), (sy,sy), (0,sy), (-sy,0), (-sy,-sy), (0,-sy)
      const hex = [[sy, 0], [sy, sy], [0, sy], [-sy, 0], [-sy, -sy], [0, -sy]].map(([a, b]) => `${(cx0 + a * sc).toFixed(1)},${(cy0 - b * sc).toFixed(1)}`).join(" ");
      shape(scene, "polygon", { points: hex, fill: "none", stroke: "var(--mech-svg-amber)", "stroke-width": 2.8, "stroke-dasharray": "6 4" });

      const vmEq = Math.sqrt(s1 * s1 - s1 * s2 + s2 * s2);
      const trEq = Math.max(Math.abs(s1), Math.abs(s2), Math.abs(s1 - s2));
      const px = cx0 + s1 * sc, py = cy0 - s2 * sc;

      // Associated Prandtl-Reuss normal plastic flow vector
      if (vmEq > sy) {
        const g1 = 2 * s1 - s2, g2 = 2 * s2 - s1;
        const gn = Math.hypot(g1, g2) || 1;
        drawArrow(ctx, scene, px, py, px + (g1 / gn) * 42, py - (g2 / gn) * 42, "#be123c", { width: 3.5 });
      }
      moveHandle(stH, px, py);

      const zone = trEq <= sy ? "Elastic (Inside Both)" : vmEq <= sy ? "Tresca Yields / Mises Safe" : "PLASTIC FLOW!";
      addReadout(ctx, [
        ["Stress (σ₁, σ₂)", `${s1}, ${s2} MPa`],
        ["von Mises σ_vM", `${vmEq.toFixed(0)} / ${sy} MPa`, vmEq > sy ? "var(--mech-svg-coral)" : "var(--mech-svg-blue)"],
        ["Tresca σ_T", `${trEq.toFixed(0)} / ${sy} MPa`, trEq > sy ? "var(--mech-svg-amber)" : "var(--mech-svg-green)"],
        ["Yield Zone", zone],
      ]);
      ctx.status(`🛡️ ${zone} · Tresca conservative by up to 15.5% in pure shear!`, vmEq > sy ? "danger" : trEq > sy ? "warn" : "good");
    }

    ctrlRow(ctx, [
      btn("Pure Shear (+130, -130)", () => { s1 = 130; s2 = -130; sfx.pop(); render(); }, { primary: true }),
      btn("Biaxial (+220, +220)", () => { s1 = 220; s2 = 220; sfx.pop(); render(); }),
    ]);
    render();
  }

  // 6.7: Lattice-Boltzmann 2D Flow (<canvas> D2Q9 Kármán Vortex Street)
  function mountLatticeBoltzmannFlow(ctx) {
    wrapCtx(ctx);
    const { shape, chipGroup, btn, sfx, onCleanup } = ctx;
    const { g2d, svg } = makeCanvasStage(ctx, "Live D2Q9 Lattice-Boltzmann 2D wind tunnel");

    const NX = 72, NY = 36;
    const cxArr = [0, 1, 0, -1, 0, 1, -1, -1, 1];
    const cyArr = [0, 0, 1, 0, -1, 1, 1, -1, -1];
    const wArr = [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36];
    const opp = [0, 3, 4, 1, 2, 7, 8, 5, 6];

    let f = new Float32Array(NX * NY * 9);
    let fNext = new Float32Array(NX * NY * 9);
    let cylX = 18, cylY = 18, cylR = 4.2;
    let omegaLbm = 1.68; // relaxation 1/tau (Re control)
    const u0 = 0.095;
    let running = true;

    function initLBM() {
      for (let y = 0; y < NY; y++) {
        for (let x = 0; x < NX; x++) {
          const pert = 0.004 * Math.sin((y / NY) * Math.PI * 2);
          const ux = u0, uy = pert;
          const u2 = ux * ux + uy * uy;
          for (let q = 0; q < 9; q++) {
            const cu = cxArr[q] * ux + cyArr[q] * uy;
            f[(y * NX + x) * 9 + q] = wArr[q] * (1 + 3 * cu + 4.5 * cu * cu - 1.5 * u2);
          }
        }
      }
    }
    initLBM();

    function stepLBM() {
      for (let y = 0; y < NY; y++) {
        for (let x = 0; x < NX; x++) {
          const idx = y * NX + x;
          const base = idx * 9;
          const isObs = (x - cylX) * (x - cylX) + (y - cylY) * (y - cylY) <= cylR * cylR;
          if (isObs) {
            for (let q = 0; q < 9; q++) fNext[base + q] = f[base + opp[q]];
            continue;
          }
          let rho = 0, ux = 0, uy = 0;
          for (let q = 0; q < 9; q++) {
            const fq = f[base + q];
            rho += fq;
            ux += cxArr[q] * fq;
            uy += cyArr[q] * fq;
          }
          rho = Math.max(0.5, rho);
          ux = clamp(ux / rho, -0.25, 0.25);
          uy = clamp(uy / rho, -0.25, 0.25);
          if (x === 0) { ux = u0; uy = 0; rho = 1.0; }
          const u2 = ux * ux + uy * uy;
          for (let q = 0; q < 9; q++) {
            const cu = cxArr[q] * ux + cyArr[q] * uy;
            const feq = wArr[q] * rho * (1 + 3 * cu + 4.5 * cu * cu - 1.5 * u2);
            const post = f[base + q] + omegaLbm * (feq - f[base + q]);
            const nx = (x + cxArr[q] + NX) % NX;
            const ny = clamp(y + cyArr[q], 0, NY - 1);
            fNext[(ny * NX + nx) * 9 + q] = clamp(post, 0, 2);
          }
        }
      }
      const tmp = f; f = fNext; fNext = tmp;
    }

    const cylH = ctx.handle(svg, (cylX / NX) * 640, (cylY / NY) * 400, {
      color: "#fbbf24", r: 14, hitR: 28, label: "●", pulse: true,
      attrs: { "aria-label": "Drag cylinder obstacle in LBM tunnel" },
      onDrag: {
        onMove(px, py) {
          cylX = clamp(Math.round((px / 640) * NX), 10, 42);
          cylY = clamp(Math.round((py / 400) * NY), 8, NY - 8);
          moveHandle(cylH, (cylX / NX) * 640, (cylY / NY) * 400);
        },
      },
    });

    let raf = 0;
    const loop = () => {
      if (running) {
        for (let s = 0; s < 3; s++) stepLBM();
      }
      if (g2d) {
        const cw = 640 / NX, ch = 400 / NY;
        for (let y = 0; y < NY; y++) {
          for (let x = 0; x < NX; x++) {
            const isObs = (x - cylX) ** 2 + (y - cylY) ** 2 <= cylR ** 2;
            if (isObs) {
              g2d.fillStyle = "#0f172a";
            } else {
              const base = (y * NX + x) * 9;
              let rho = 0, ux = 0, uy = 0;
              for (let q = 0; q < 9; q++) {
                const fq = f[base + q];
                rho += fq; ux += cxArr[q] * fq; uy += cyArr[q] * fq;
              }
              const spd = Math.hypot(ux, uy) / Math.max(0.5, rho);
              const n = clamp(spd / (u0 * 1.8), 0, 1);
              const r = Math.round(lerp(18, 245, n));
              const g = Math.round(lerp(42, 165, n));
              const b = Math.round(lerp(98, 35, 1 - n * 0.7));
              g2d.fillStyle = `rgb(${r},${g},${b})`;
            }
            g2d.fillRect(x * cw, y * ch, Math.ceil(cw), Math.ceil(ch));
          }
        }
      }
      const tau = 1 / omegaLbm;
      const nuLbm = (tau - 0.5) / 3;
      const Re = (u0 * 2 * cylR) / nuLbm;
      addReadout(ctx, [
        ["Lattice Grid", `${NX}×${NY} D2Q9`],
        ["Relaxation τ", tau.toFixed(2)],
        ["Reynolds Re", `${Math.round(Re)}`, "var(--mech-svg-blue)"],
        ["Cylinder Pos", `(${cylX}, ${cylY})`],
      ]);
      ctx.status(`🌀 Live D2Q9 LBM · Re ≈ ${Math.round(Re)} (Drag cylinder obstacle!)`, "good");
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    ctrlRow(ctx, [
      chipGroup([{ value: "1.45", label: "Low Re (Steady)" }, { value: "1.72", label: "Vortex Street" }], "1.68", (v) => { omegaLbm = Number(v); sfx.pop(); }),
      btn("↺ Reset Flow", () => { initLBM(); sfx.whoosh(); }, { primary: true }),
    ]);
  }

  // 6.8: MEMS Electrostatic Pull-In Instability
  function mountMemsElectrostaticPullin(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("MEMS parallel-plate electrostatic pull-in instability", "0 0 640 400");
    ctx.stage.append(root);

    let volt = 14.0; // 0 .. 26 V
    const V_PI = 18.5; // Pull-in voltage threshold
    const d0 = 3.0; // um initial gap

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const vH = handle(hLayer, 320, 332, {
      color: "#be123c", r: 13, hitR: 26, label: "V", pulse: true,
      attrs: { "aria-label": "Drag MEMS bias voltage V" },
      onDrag: { onMove(px) { volt = clamp(lerp(0, 26, (px - 86) / 480), 0, 26); render(); } },
    });

    function solveGap(V) {
      if (V >= V_PI) return { gap: 0.2, snapped: true };
      // Solve g/d0 - (4/27)*(V/V_PI)^2 / (1 - (d0-g)/d0)^2 -> stable branch x = disp/d0 in [0, 1/3]
      const rhs = (4 / 27) * (V / V_PI) * (V / V_PI);
      let lo = 0, hi = 1 / 3;
      for (let it = 0; it < 22; it++) {
        const mid = 0.5 * (lo + hi);
        const f = mid * (1 - mid) * (1 - mid) - rhs;
        if (f < 0) lo = mid; else hi = mid;
      }
      const xFrac = 0.5 * (lo + hi);
      return { gap: d0 * (1 - xFrac), snapped: false };
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      const { gap, snapped } = solveGap(volt);
      // Top MEMS micro-plate diagram
      shape(scene, "rect", { x: 86, y: 136, width: 468, height: 18, rx: 4, fill: "#475569" }); // bottom electrode
      const plateY = snapped ? 124 : 52 + (d0 - gap) * 64;
      shape(scene, "rect", { x: 140, y: plateY, width: 360, height: 16, rx: 4, fill: snapped ? "#be123c" : "#0369a1" });
      shape(scene, "path", { d: K.springPath(320, 26, 320, plateY, 5, 16), fill: "none", stroke: "#d97706", "stroke-width": 3.5 });

      // Bottom Voltage vs Gap equilibrium curve
      const ox = 86, oy = 336, pw = 480, ph = 148;
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 366, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Bias Voltage V (0 → 26 V)");

      const toX = (V) => ox + (V / 26) * pw;
      const toY = (g) => oy - (g / d0) * ph;
      const yPI = toY((2 / 3) * d0);
      shape(scene, "line", { x1: ox, y1: yPI, x2: ox + pw, y2: yPI, stroke: "var(--mech-svg-amber)", "stroke-dasharray": "5 4", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw - 6, y: yPI - 6, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--mech-svg-amber)" }, "Pull-in Cliff: g = ⅔ d₀");

      const cPts = [];
      for (let i = 0; i <= 40; i++) {
        const xFrac = lerp(0, 1 / 3, i / 40);
        const V = V_PI * Math.sqrt((27 / 4) * xFrac * (1 - xFrac) * (1 - xFrac));
        cPts.push([toX(V), toY(d0 * (1 - xFrac))]);
      }
      shape(scene, "path", { d: pathFromPoints(cPts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3.5 });

      const cx = toX(volt), cy = toY(gap);
      shape(scene, "circle", { cx, cy, r: 6.5, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });
      moveHandle(vH, cx, oy);

      addReadout(ctx, [
        ["Bias Voltage V", `${volt.toFixed(1)} V`],
        ["Pull-In V_PI", `${V_PI.toFixed(1)} V`, "var(--mech-svg-amber)"],
        ["Air Gap g", `${gap.toFixed(2)} / ${d0.toFixed(1)} μm`, snapped ? "var(--mech-svg-coral)" : "var(--mech-svg-green)"],
        ["State", snapped ? "SNAPPED DOWN!" : "Stable Equilibrium"],
      ]);
      ctx.status(snapped ? `⚡ SNAP-IN! V ≥ V_PI (${V_PI} V) collapsed the MEMS gap!` : `🔬 Stable Gap g = ${gap.toFixed(2)} μm (Pull-in cliff at ⅔ d₀ = 2.00 μm)`, snapped ? "danger" : "good");
    }

    ctrlRow(ctx, [
      btn("Safe 15 V", () => { volt = 15.0; sfx.pop(); render(); }, { primary: true }),
      btn("Trigger Pull-In (20 V)", () => { volt = 20.0; sfx.boing(); render(); }),
    ]);
    render();
  }

  S.registerUnit("mechanical", "u6-nonlinear-multiphysics", [
    {
      id: "mooney-rivlin-hyperelastic",
      tier: "ms",
      icon: "🎈",
      title: "Mooney-Rivlin Hyperelasticity",
      prompt: "Stretch the elastomer sample up to λ = 4× to compare Neo-Hookean vs Mooney-Rivlin upturn!",
      speech: {
        en: "Stretch rubber up to four times its length to see Mooney-Rivlin strain stiffening!",
        fr: "Étire l’élastomère jusqu’à 4× pour comparer les modèles Néo-Hookéen et Mooney-Rivlin !",
        zh: "把超弹性橡胶拉伸到4倍长，对比新胡克模型与穆尼-里夫林本构曲线！",
        yue: "將超彈性橡膠拉長到4倍，對比新胡克同穆尼-里夫林應力曲線！",
      },
      biggerIdea: {
        summary: "Unlike metals that snap at 0.2% strain, rubber stretches 400%! Mooney-Rivlin adds the second strain invariant I₂ to capture large-stretch stiffening.",
        formula: "W = C₁₀(I₁ − 3) + C₀₁(I₂ − 3)",
        note: "Incompressible isotropic hyperelastic constitutive law under uniaxial and equibiaxial tension.",
      },
      mount: mountMooneyRivlinHyperelastic,
    },
    {
      id: "duffing-nonlinear-jump",
      tier: "ms",
      icon: "〰️",
      title: "Nonlinear Duffing Jump",
      prompt: "Sweep frequency ω along the tilted curve to witness bistable hardening jump hysteresis!",
      speech: {
        en: "Sweep frequency across a stiffening nonlinear spring to trigger sudden amplitude jumps!",
        fr: "Balaie la fréquence d’un oscillateur de Duffing pour observer l’hystérésis et le saut d’amplitude !",
        zh: "扫频拖动非线性硬弹簧振子，观察骨架线右倾与双稳态跳跃滞回现象！",
        yue: "掃頻拖動非線性硬彈簧振子，睇下雙穩態跳躍同滯後效應！",
      },
      biggerIdea: {
        summary: "When spring force bends upward (k x + β x³), the resonance peak leans right! Inside the overhang zone, two stable oscillation amplitudes coexist.",
        formula: "x'' + 2ζ x' + x + β x³ = F cos(ωt)",
        note: "First-harmonic balance solution showing stable upper/lower branches and the unstable middle branch.",
      },
      mount: mountDuffingNonlinearJump,
    },
    {
      id: "ehl-bearing-film",
      tier: "ms",
      icon: "🛢️",
      title: "EHL Bearing Film Spike",
      prompt: "Drag shaft speed U and bearing load W to watch the Petrusevich pressure spike & film nip!",
      speech: {
        en: "Spin the roller bearing faster to squeeze oil into a glassy micro-film that separates steel!",
        fr: "Accélère le roulement pour former le film élasto-hydrodynamique et le pic de Petrusevich !",
        zh: "拖动滚子线速度与接触载荷，观察弹流润滑油膜颈缩与彼得鲁塞维奇压力尖峰！",
        yue: "拖動軸承轉速同載荷，睇下彈流潤滑油膜收窄同壓力尖峰！",
      },
      biggerIdea: {
        summary: "At gigapascal contact pressures, bearing steel elastically flattens while oil viscosity shoots up exponentially, forming a protective ~1 μm film with a sharp outlet pressure spike!",
        formula: "d/dx (h³/(12η) dP/dx) = u dh/dx",
        note: "Dowson-Higginson isothermal line-contact EHL scaling.",
      },
      mount: mountEhlBearingFilm,
    },
    {
      id: "acoustic-structure-coupling",
      tier: "ms",
      icon: "🔊",
      title: "Acoustic-Structure Coupling",
      prompt: "Drag cavity depth L to tune acoustic resonance against plate vibration and watch modes repel!",
      speech: {
        en: "Change the air box length until sound waves and plate vibration couple and split apart!",
        fr: "Modifie la profondeur de cavité pour observer le couplage vibro-acoustique et l’évitement de modes !",
        zh: "调节声腔深度使声学模态逼近结构模态，观察耦合作⽤下的频率排斥分裂！",
        yue: "調較聲腔深度令聲學模態同板震動耦合，睇下頻率點樣互相排斥分裂！",
      },
      biggerIdea: {
        summary: "When a vibrating panel encloses an air cavity, pressure pushes the wall and the wall squeezes the air—causing their natural frequencies to repel instead of crossing!",
        formula: "([K_s] − ω²[M_s]) u = [C] p,   ([K_a] − ω²[M_a]) p = −ω² [C]ᵀ u",
        note: "2-mode vibro-acoustic eigenvalue veering model (speed of sound c = 343 m/s).",
      },
      mount: mountAcousticStructureCoupling,
    },
    {
      id: "rotordynamics-campbell",
      tier: "phd",
      icon: "🌪️",
      title: "Rotordynamics Campbell Whirl",
      prompt: "Drag shaft spin Ω across forward & backward gyroscopic whirl lines on the Campbell chart!",
      speech: {
        en: "Spin the turbine shaft faster to see gyroscopic forces split forward and backward whirl speeds!",
        fr: "Accélère le rotor pour voir l’effet gyroscopique séparer les modes de précession directe et rétrograde !",
        zh: "提高转子转速Ω，在坎贝尔图上观察陀螺效应如何劈裂正进动与反进动临界转速！",
        yue: "加快轉子轉速Ω，喺坎貝爾圖睇陀螺效應點樣分開正反進動臨界轉速！",
      },
      biggerIdea: {
        summary: "Spinning turbine disks act like gyroscopes: stiffening forward whirl (same direction as spin) and softening backward whirl as RPM climbs.",
        formula: "M q̈ + (C + Ω G) q̇ + K q = F(Ω)",
        note: "Critical speeds occur wherever the 1× synchronous excitation line intersects whirl curves.",
      },
      mount: mountRotordynamicsCampbell,
    },
    {
      id: "plasticity-tresca-mises",
      tier: "phd",
      icon: "🛡️",
      title: "Tresca vs von Mises Yield",
      prompt: "Drag principal stress (σ₁, σ₂) outside the hexagon and ellipse to inspect yield & plastic flow!",
      speech: {
        en: "Move the stress state around principal stress space to compare Tresca's hexagon with von Mises's ellipse!",
        fr: "Déplace le point de contrainte dans le plan (σ₁, σ₂) pour comparer Tresca et von Mises !",
        zh: "在主应力平面拖动应力点，对比特雷斯卡六边形与冯·米塞斯椭圆屈服面及关联塑性流动方向！",
        yue: "喺主應力平面拖動應力點，對比屈服六邊形同橢圓面同埋塑性流動方向！",
      },
      biggerIdea: {
        summary: "Ductile metals yield by shear distortion, not hydrostatic pressure. Tresca inscribes a hexagon inside the smooth von Mises distortion-energy ellipse!",
        formula: "max|σᵢ−σⱼ| ≤ σ_y   vs   √(σ₁² − σ₁σ₂ + σ₂²) ≤ σ_y",
        note: "Normality rule directs plastic strain increment dε^p perpendicular to the smooth yield surface.",
      },
      mount: mountPlasticityTrescaMises,
    },
    {
      id: "lattice-boltzmann-flow",
      tier: "phd",
      icon: "🌀",
      title: "Lattice-Boltzmann 2D Flow",
      prompt: "Drag the cylinder inside the live D2Q9 Lattice-Boltzmann tunnel to shed Kármán vortices!",
      speech: {
        en: "Move the cylinder inside the live Lattice-Boltzmann fluid tunnel to watch vortex shedding!",
        fr: "Déplace le cylindre dans le tunnel fluide Lattice-Boltzmann pour générer une allée de Kármán !",
        zh: "拖动实时二维格子玻尔兹曼流场中的圆柱障碍物，观察尾流涡街的演化！",
        yue: "拖動實時格子玻爾茲曼流場入面嘅圓柱障礙物，睇下尾流渦街點樣形成！",
      },
      biggerIdea: {
        summary: "Instead of solving Navier-Stokes directly, the Lattice-Boltzmann Method streams and collides 9 discrete particle velocity populations on a 2D grid—fluid vortices emerge automatically!",
        formula: "fᵢ(x + cᵢ, t + 1) = fᵢ − (fᵢ − fᵢ^{eq}) / τ",
        note: "Real-time 72×36 D2Q9 BGK <canvas> fluid solver with bounce-back obstacle boundary conditions.",
      },
      mount: mountLatticeBoltzmannFlow,
    },
    {
      id: "mems-electrostatic-pullin",
      tier: "phd",
      icon: "🔬",
      title: "MEMS Electrostatic Pull-In",
      prompt: "Raise bias voltage V past V_PI to snap the micro-beam across the 2d/3 instability cliff!",
      speech: {
        en: "Raise voltage on a microscopic MEMS capacitor until electrostatic attraction overcomes the spring!",
        fr: "Monte la tension sur le micro-actionneur MEMS jusqu’à l’instabilité de collage à g = ⅔ d₀ !",
        zh: "调高微机电系统平行板偏置电压，观察静电力在间隙缩小至2/3处触发失稳吸合！",
        yue: "調高微機電平行板電壓，睇下靜電力喺間隙縮到三分二時點樣失穩吸合！",
      },
      biggerIdea: {
        summary: "Spring restoring force grows linearly with deflection, while electrostatic pull grows as 1/(d₀−x)². Once the gap shrinks by 1/3, electricity wins forever and snaps shut!",
        formula: "V_PI = √(8 k d₀³ / (27 ε₀ A)),   g_crit = ⅔ d₀",
        note: "Saddle-node bifurcation of lumped 1-DOF parallel-plate electrostatic actuator.",
      },
      mount: mountMemsElectrostaticPullin,
    },
  ]);
})();
