/* Unit 7 (PhD): Doctoral Continuum Mechanics, Contact & Smart Matter (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMechKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout, makeCanvasStage } = K;

  // 7.1: Cosserat Micropolar & Auxetic Metamaterials
  function mountCosseratAuxetic(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx } = ctx;
    const root = svg("Auxetic re-entrant honeycomb and Cosserat lattice", "0 0 640 400");
    ctx.stage.append(root);

    let thetaDeg = -22; // -35 (auxetic) .. +30 (conventional hex)
    let axialStretch = 0.16; // 0 .. 0.35

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const angH = handle(hLayer, 160, 330, {
      color: "#6d28d9", r: 13, hitR: 26, label: "θ", pulse: true,
      attrs: { "aria-label": "Drag honeycomb rib angle theta" },
      onDrag: { onMove(px) { thetaDeg = clamp(Math.round(lerp(-35, 30, (px - 100) / 220)), -35, 30); render(); } },
    });
    const strH = handle(hLayer, 490, 200, {
      color: "#0369a1", r: 13, hitR: 26, label: "→",
      attrs: { "aria-label": "Pull metamaterial lattice axially" },
      onDrag: { onMove(px) { axialStretch = clamp((px - 420) / 140, 0, 0.35); render(); } },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      const rad = (thetaDeg * Math.PI) / 180;
      const hL = 1.6, lL = 1.0; // aspect ratio h/l
      // Gibson-Ashby cellular Poisson's ratio: nu_12 = -sin(theta) * (h/l + sin(theta)) / cos^2(theta)
      // When theta < 0 (re-entrant bow-tie), nu < 0 (auxetic: pulling right expands top/bottom!)
      const sinT = Math.sin(rad), cosT = Math.max(0.3, Math.cos(rad));
      const nu = clamp((sinT * (hL + sinT)) / (cosT * cosT), -1.4, 1.4);
      const latStrain = -nu * axialStretch;

      // Draw 3x2 deformed unit cell lattice centered at (285, 195)
      const cx0 = 285, cy0 = 185;
      const cellW = 72 * (1 + axialStretch);
      const cellH = 58 * (1 + latStrain);
      const ribIn = sinT * 24;

      for (let row = -1; row <= 1; row++) {
        for (let col = -1; col <= 1; col++) {
          const x = cx0 + col * cellW;
          const y = cy0 + row * cellH;
          const pts = [
            [x - cellW * 0.44, y],
            [x - cellW * 0.22, y - cellH * 0.44 - ribIn],
            [x + cellW * 0.22, y - cellH * 0.44 - ribIn],
            [x + cellW * 0.44, y],
            [x + cellW * 0.22, y + cellH * 0.44 + ribIn],
            [x - cellW * 0.22, y + cellH * 0.44 + ribIn],
          ];
          shape(scene, "polygon", {
            points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
            fill: nu < 0 ? "#047857" : "#0369a1",
            "fill-opacity": 0.16,
            stroke: nu < 0 ? "var(--mech-svg-green)" : "var(--mech-svg-blue)",
            "stroke-width": 2.5,
          });
        }
      }

      // Vertical expansion / contraction indicator arrows
      drawArrow(ctx, scene, cx0, 88, cx0, nu < 0 ? 52 : 112, nu < 0 ? "#047857" : "#be123c", { width: 3.5 });
      moveHandle(angH, lerp(100, 320, (thetaDeg + 35) / 65), 330);
      moveHandle(strH, 420 + axialStretch * 140, 185);

      callout(ctx, scene, 490, 330, `Poisson ν = ${nu.toFixed(2)} ${nu < 0 ? "(Auxetic!)" : "(Conventional)"}`, {
        stroke: nu < 0 ? "var(--mech-svg-green)" : "var(--mech-svg-blue)", fontSize: 12,
      });

      addReadout(ctx, [
        ["Cell Angle θ", `${thetaDeg}° (${thetaDeg < 0 ? "Re-entrant" : "Hex"})`],
        ["Axial Stretch εₓ", `+${(axialStretch * 100).toFixed(0)}%`],
        ["Lateral Strain εᵧ", `${latStrain >= 0 ? "+" : ""}${(latStrain * 100).toFixed(1)}%`, nu < 0 ? "var(--mech-svg-green)" : "var(--mech-svg-coral)"],
        ["Poisson Ratio ν", nu.toFixed(2)],
      ]);
      ctx.status(nu < 0 ? `🧬 Auxetic ν = ${nu.toFixed(2)}! Pulling outward makes it FATTER!` : `🧬 Conventional ν = +${nu.toFixed(2)} (Pulling outward thins it)`, "good");
    }

    ctrlRow(ctx, [
      chipGroup([{ value: "-26", label: "Auxetic (−26°)" }, { value: "22", label: "Hexagon (+22°)" }], "-22", (v) => { thetaDeg = Number(v); sfx.pop(); render(); }),
    ]);
    render();
  }

  // 7.2: Homogenization of Periodic Composites
  function mountCompositeHomogenization(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, sfx } = ctx;
    const root = svg("Periodic fiber composite homogenization RVE", "0 0 640 400");
    ctx.stage.append(root);

    let vf = 0.45; // fiber volume fraction 0.05 .. 0.75
    const Ef = 230; // Carbon fiber GPa
    const Em = 3.5; // Epoxy matrix GPa

    const ox = 276, oy = 332, pw = 310, ph = 250;
    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const vfH = handle(hLayer, 410, 332, {
      color: "#0369a1", r: 13, hitR: 26, label: "v_f", pulse: true,
      attrs: { "aria-label": "Drag fiber volume fraction vf" },
      onDrag: { onMove(px) { vf = clamp(lerp(0.05, 0.75, (px - ox) / pw), 0.05, 0.75); render(); } },
    });

    function bounds(v) {
      const eVoigt = v * Ef + (1 - v) * Em; // Longitudinal E1
      const eReuss = 1 / (v / Ef + (1 - v) / Em); // Transverse lower bound
      const etaHT = (Ef / Em - 1) / (Ef / Em + 2);
      const eHalpinTsai = Em * ((1 + 2 * etaHT * v) / (1 - etaHT * v));
      return { eVoigt, eReuss, eHalpinTsai };
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Left: RVE cell with 4 fibers scaled by sqrt(vf)
      shape(scene, "rect", { x: 56, y: 92, width: 176, height: 176, rx: 12, fill: "#fef3c7", stroke: "#0f172a", "stroke-width": 2.5 });
      const rad = Math.sqrt(vf / Math.PI) * 78;
      [[102, 138], [186, 138], [102, 222], [186, 222]].forEach(([fx, fy]) => {
        shape(scene, "circle", { cx: fx, cy: fy, r: rad, fill: "#334155", stroke: "#0f172a", "stroke-width": 2 });
      });
      shape(scene, "text", { x: 144, y: 294, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `Periodic RVE (v_f = ${(vf * 100).toFixed(0)}%)`);

      // Right: Voigt, Halpin-Tsai, Reuss curves
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 360, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Fiber Volume Fraction v_f (5% → 75%)");

      const toX = (v) => ox + ((v - 0.05) / 0.7) * pw;
      const toY = (E) => oy - clamp((E / 190) * ph, 0, ph);

      const vPts = [], htPts = [], rPts = [];
      for (let i = 0; i <= 40; i++) {
        const v = lerp(0.05, 0.75, i / 40);
        const b = bounds(v);
        vPts.push([toX(v), toY(b.eVoigt)]);
        htPts.push([toX(v), toY(b.eHalpinTsai)]);
        rPts.push([toX(v), toY(b.eReuss)]);
      }
      shape(scene, "path", { d: pathFromPoints(vPts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3 });
      shape(scene, "path", { d: pathFromPoints(htPts), fill: "none", stroke: "var(--mech-svg-green)", "stroke-width": 3 });
      shape(scene, "path", { d: pathFromPoints(rPts), fill: "none", stroke: "var(--mech-svg-amber)", "stroke-width": 3 });

      const cur = bounds(vf);
      const cx = toX(vf);
      shape(scene, "circle", { cx, cy: toY(cur.eVoigt), r: 5.5, fill: "#0369a1" });
      shape(scene, "circle", { cx, cy: toY(cur.eHalpinTsai), r: 5.5, fill: "#047857" });
      shape(scene, "circle", { cx, cy: toY(cur.eReuss), r: 5.5, fill: "#b45309" });
      moveHandle(vfH, cx, oy);

      addReadout(ctx, [
        ["Fiber Fraction v_f", `${(vf * 100).toFixed(0)}%`],
        ["Voigt E₁ (Long.)", `${cur.eVoigt.toFixed(1)} GPa`, "var(--mech-svg-blue)"],
        ["Halpin-Tsai E₂", `${cur.eHalpinTsai.toFixed(1)} GPa`, "var(--mech-svg-green)"],
        ["Reuss Lower Bound", `${cur.eReuss.toFixed(1)} GPa`, "var(--mech-svg-amber)"],
      ]);
      ctx.status(`🧱 Carbon-Epoxy RVE (v_f=${(vf * 100).toFixed(0)}%) · E₁=${cur.eVoigt.toFixed(0)} GPa, E₂=${cur.eHalpinTsai.toFixed(1)} GPa`, "good");
    }

    ctrlRow(ctx, [
      ctx.btn("Aerospace CFRP (60%)", () => { vf = 0.6; sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Matrix Rich (20%)", () => { vf = 0.2; sfx.pop(); render(); }),
    ]);
    render();
  }

  // 7.3: Hertzian + Signorini Contact Complementarity
  function mountHertzianSignoriniContact(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Hertzian contact pressure and Signorini complementarity", "0 0 640 400");
    ctx.stage.append(root);

    let indent = 0.55; // 0.0 (separated) .. 1.0 (deep press)

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const indH = handle(hLayer, 320, 125, {
      color: "#0369a1", r: 13, hitR: 26, label: "↕", pulse: true,
      attrs: { "aria-label": "Press rigid cylinder into elastic foundation" },
      onDrag: { onMove(_px, py) { indent = clamp(lerp(0.0, 1.0, (py - 84) / 86), 0.0, 1.0); render(); } },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      const inContact = indent > 0.18;
      const delta = inContact ? (indent - 0.18) / 0.82 : 0; // normalized penetration
      const aPx = 110 * Math.sqrt(delta); // contact half-width a ~ sqrt(R * delta)
      const p0 = 420 * Math.sqrt(delta); // peak pressure MPa

      // Elastic half-space deformed surface
      const surfPts = [];
      for (let i = 0; i <= 60; i++) {
        const px = lerp(70, 570, i / 60);
        const dx = Math.abs(px - 320);
        const dip = inContact ? 26 * delta * Math.exp(-Math.pow(dx / Math.max(25, aPx * 1.4), 2)) : 0;
        surfPts.push([px, 206 + dip]);
      }
      shape(scene, "path", { d: pathFromPoints(surfPts) + " L 570 250 L 70 250 Z", fill: "var(--mech-sky)", "fill-opacity": 0.4, stroke: "var(--mech-svg-axis)", "stroke-width": 2.5 });

      // Rigid cylinder
      const cylY = lerp(84, 170, indent) - 42;
      shape(scene, "circle", { cx: 320, cy: cylY, r: 72, fill: "#cbd5e1", stroke: "#0f172a", "stroke-width": 2.5 });
      moveHandle(indH, 320, cylY + 40);

      // Semi-elliptical Hertz pressure distribution at bottom
      const ox = 110, oy = 342, pw = 420, ph = 78;
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      const pPts = [];
      for (let i = 0; i <= 60; i++) {
        const x = lerp(-210, 210, i / 60);
        const pNorm = inContact && Math.abs(x) < aPx ? Math.sqrt(Math.max(0, 1 - (x * x) / (aPx * aPx))) * Math.sqrt(delta) : 0;
        pPts.push([320 + x, oy - pNorm * ph]);
      }
      shape(scene, "path", { d: pathFromPoints(pPts), fill: "#be123c", "fill-opacity": 0.2, stroke: "var(--mech-svg-coral)", "stroke-width": 3 });
      shape(scene, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Signorini Complementarity: g ≥ 0,  p ≥ 0,  g·p = 0");

      addReadout(ctx, [
        ["Contact State", inContact ? "Active Contact (g=0)" : "Separated Gap (g>0, p=0)"],
        ["Half-Width a", `${(aPx * 0.1).toFixed(2)} mm`, "var(--mech-svg-blue)"],
        ["Peak Pressure p₀", `${p0.toFixed(0)} MPa`, "var(--mech-svg-coral)"],
        ["g · p", "0 (Exact Complementarity)", "var(--mech-svg-green)"],
      ]);
      ctx.status(inContact ? `🔵 Hertz Contact: a=${(aPx * 0.1).toFixed(2)} mm, p₀=${p0.toFixed(0)} MPa` : `🔵 Separated Gap g > 0 → Contact Pressure p = 0!`, "good");
    }

    ctrlRow(ctx, [
      btn("Lift Clear (g > 0)", () => { indent = 0.05; sfx.pop(); render(); }),
      btn("Deep Indent", () => { indent = 0.92; sfx.chime(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 7.4: Large-Eddy Turbulence Smagorinsky Cascade (<canvas>)
  function mountLesSmagorinsky(ctx) {
    wrapCtx(ctx);
    const { shape, handle, chipGroup, sfx, onCleanup } = ctx;
    const { g2d, svg } = makeCanvasStage(ctx, "LES Smagorinsky filtered turbulence eddy field");

    let filterDelta = 0.35; // 0.15 .. 0.85
    let cs = 0.17; // 0.08 .. 0.25
    let t = 0;

    const scene = shape(svg, "g", { "pointer-events": "none" });
    const hLayer = shape(svg, "g", {});

    const dH = handle(hLayer, 280, 344, {
      color: "#fbbf24", r: 13, hitR: 26, label: "Δ", pulse: true,
      attrs: { "aria-label": "Drag LES grid filter width Delta" },
      onDrag: { onMove(px) { filterDelta = clamp(lerp(0.12, 0.88, (px - 80) / 480), 0.12, 0.88); } },
    });

    let raf = 0;
    const loop = () => {
      t += 0.035;
      if (g2d) {
        const cols = 48, rows = 30;
        const cw = 640 / cols, ch = 400 / rows;
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const nx = x / cols, ny = y / rows;
            const large = Math.sin(nx * 9 + t) * Math.cos(ny * 7 - t * 0.8);
            const mid = Math.sin(nx * 22 - t * 1.7) * Math.cos(ny * 19 + t * 1.4) * (1 - filterDelta * 0.85);
            const fine = Math.sin(nx * 46 + t * 2.8) * Math.sin(ny * 41 - t * 2.5) * Math.max(0, 1 - filterDelta * 1.4);
            const vort = clamp(0.5 + 0.35 * (large + 0.55 * mid + 0.3 * fine), 0, 1);
            const r = Math.round(lerp(15, 238, vort));
            const g = Math.round(lerp(45, 118, vort));
            const b = Math.round(lerp(130, 48, vort));
            g2d.fillStyle = `rgb(${r},${g},${b})`;
            g2d.fillRect(x * cw, y * ch, Math.ceil(cw), Math.ceil(ch));
          }
        }
      }

      scene.replaceChildren();
      shape(scene, "rect", { x: 64, y: 318, width: 512, height: 52, rx: 12, fill: "var(--mech-svg-panel)", "fill-opacity": 0.9, stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "line", { x1: 80, y1: 344, x2: 560, y2: 344, stroke: "var(--mech-svg-axis)", "stroke-width": 4 });
      moveHandle(dH, lerp(80, 560, (filterDelta - 0.12) / 0.76), 344);

      const sgsFrac = clamp(Math.pow(filterDelta, 1.33) * 0.7, 0.04, 0.78);
      const nuT = Math.pow(cs * filterDelta * 10, 2) * 1.8;
      addReadout(ctx, [
        ["Filter Width Δ", `${(filterDelta * 10).toFixed(1)} mm`],
        ["Smagorinsky C_s", cs.toFixed(2)],
        ["Eddy Visc. ν_t", `${nuT.toFixed(2)} cm²/s`, "var(--mech-svg-amber)"],
        ["Modeled SGS Energy", `${(sgsFrac * 100).toFixed(0)}%`, "var(--mech-svg-blue)"],
      ]);
      ctx.status(`🌪️ LES Filter Δ = ${(filterDelta * 10).toFixed(1)} mm · ${(100 - sgsFrac * 100).toFixed(0)}% resolved eddies`, "good");
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    ctrlRow(ctx, [
      chipGroup([{ value: "0.10", label: "Dynamic C_s=0.10" }, { value: "0.17", label: "Standard C_s=0.17" }], "0.17", (v) => { cs = Number(v); sfx.pop(); }),
    ]);
  }

  // 7.5: Piezoelectric Energy-Harvesting Coupling
  function mountPiezoelectricHarvester(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Piezoelectric cantilever energy harvester impedance match", "0 0 640 400");
    ctx.stage.append(root);

    let rLoadKOhm = 45; // 5 .. 160 kOhm
    let freqHz = 28; // 18 .. 40 Hz (resonance at 28 Hz)
    const f0 = 28;

    const ox = 86, oy = 330, pw = 486, ph = 185;
    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const rH = handle(hLayer, 260, 330, {
      color: "#047857", r: 13, hitR: 26, label: "R", pulse: true,
      attrs: { "aria-label": "Drag load resistance R_L" },
      onDrag: { onMove(px) { rLoadKOhm = clamp(Math.round(lerp(5, 160, (px - ox) / pw)), 5, 160); render(); } },
    });

    function harvestPower(R, f) {
      // Coupled electromechanical resonance + R_L impedance match around R_opt = 48 kOhm
      const detune = (f - f0) / 3.2;
      const mechGain = 1 / (1 + detune * detune);
      const rOpt = 48;
      const impMatch = (4 * R * rOpt) / Math.pow(R + rOpt, 2);
      const pMw = 14.5 * mechGain * impMatch;
      const vPeak = Math.sqrt(pMw * R * 1e-3); // V
      return { pMw, vPeak };
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Top piezo beam
      shape(scene, "rect", { x: 64, y: 50, width: 22, height: 74, rx: 4, fill: "#475569" });
      shape(scene, "rect", { x: 86, y: 78, width: 220, height: 18, rx: 4, fill: "#0369a1" });
      shape(scene, "rect", { x: 96, y: 70, width: 120, height: 8, rx: 2, fill: "#d97706" }); // PZT patch
      shape(scene, "circle", { cx: 314, cy: 87, r: 16, fill: "#334155" });
      const { pMw, vPeak } = harvestPower(rLoadKOhm, freqHz);
      shape(scene, "circle", { cx: 486, cy: 87, r: 22, fill: pMw > 10 ? "#fde047" : "#cbd5e1", stroke: "#0f172a", "stroke-width": 2 });
      shape(scene, "text", { x: 486, y: 92, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#0f172a" }, "💡");

      // Power vs R_L plot
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 360, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Load Resistance R_L (5 → 160 kΩ)");

      const toX = (R) => ox + ((R - 5) / 155) * pw;
      const toY = (p) => oy - clamp((p / 16) * ph, 0, ph);
      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const R = lerp(5, 160, i / 60);
        pts.push([toX(R), toY(harvestPower(R, freqHz).pMw)]);
      }
      shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--mech-svg-green)", "stroke-width": 3.5 });
      const cx = toX(rLoadKOhm), cy = toY(pMw);
      shape(scene, "circle", { cx, cy, r: 6.5, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });
      moveHandle(rH, cx, oy);

      addReadout(ctx, [
        ["Base Freq", `${freqHz} Hz (f₀=28 Hz)`],
        ["Load R_L", `${rLoadKOhm} kΩ`],
        ["Output Voltage", `${vPeak.toFixed(1)} V`, "var(--mech-svg-amber)"],
        ["Harvested Power", `${pMw.toFixed(2)} mW`, "var(--mech-svg-green)"],
      ]);
      ctx.status(`⚡ R_L = ${rLoadKOhm} kΩ @ ${freqHz} Hz → Power = ${pMw.toFixed(2)} mW`, pMw > 11 ? "good" : "warn");
    }

    ctrlRow(ctx, [
      btn("Match Impedance (48 kΩ)", () => { rLoadKOhm = 48; freqHz = 28; sfx.chime(); render(); }, { primary: true }),
      btn("Off-Resonance (22 Hz)", () => { freqHz = 22; sfx.pop(); render(); }),
    ]);
    render();
  }

  // 7.6: Continuum Damage & Phase-Field Fracture (<canvas>)
  function mountPhaseFieldFracture(ctx) {
    wrapCtx(ctx);
    const { shape, handle, btn, sfx } = ctx;
    const { g2d, svg } = makeCanvasStage(ctx, "Phase-field fracture damage propagation");

    let dispU = 0.42; // 0.0 .. 1.0
    let ell = 0.14; // length scale 0.08 .. 0.24

    const uH = handle(svg, 320, 74, {
      color: "#be123c", r: 13, hitR: 26, label: "u", pulse: true,
      attrs: { "aria-label": "Pull notched plate top displacement u" },
      onDrag: { onMove(_x, py) { dispU = clamp(lerp(1.0, 0.0, (py - 46) / 70), 0.0, 1.0); render(); } },
    });

    function render() {
      // Crack length grows catastrophically once dispU > 0.35
      const crackFrac = dispU < 0.3 ? 0.22 : clamp(0.22 + Math.pow((dispU - 0.3) / 0.7, 0.75) * 0.76, 0.22, 0.98);
      if (g2d) {
        g2d.clearRect(0, 0, 640, 400);
        const ox = 110, oy = 96, pw = 420, ph = 230;
        const cols = 60, rows = 34;
        const cw = pw / cols, ch = ph / rows;
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < cols; x++) {
            const xn = x / cols, yn = y / rows;
            const dy = Math.abs(yn - 0.5);
            const tipDist = xn <= crackFrac ? dy : Math.hypot(xn - crackFrac, dy);
            // Phase field d(x) = exp(-dist / ell)
            const dVal = Math.exp(-tipDist / (ell * 0.45));
            const r = Math.round(lerp(226, 190, dVal));
            const g = Math.round(lerp(232, 24, dVal));
            const b = Math.round(lerp(240, 60, dVal));
            g2d.fillStyle = `rgb(${r},${g},${b})`;
            g2d.fillRect(ox + x * cw, oy + y * ch, Math.ceil(cw), Math.ceil(ch));
          }
        }
        g2d.strokeStyle = "#0f172a";
        g2d.lineWidth = 2.5;
        g2d.strokeRect(ox, oy, pw, ph);
      }

      const hy = lerp(116, 46, dispU);
      moveHandle(uH, 320, hy);

      const loadForce = dispU < 0.3 ? dispU * 3.0 : Math.max(0.05, (1 - crackFrac) * 1.4);
      addReadout(ctx, [
        ["Displacement u", `${(dispU * 2.0).toFixed(2)} mm`],
        ["Length Scale ℓ", `${(ell * 10).toFixed(1)} mm`],
        ["Crack Advance", `${(crackFrac * 100).toFixed(0)}%`, crackFrac > 0.6 ? "var(--mech-svg-coral)" : "var(--mech-svg-blue)"],
        ["Reaction Force", `${loadForce.toFixed(2)} kN`],
      ]);
      ctx.status(crackFrac > 0.7 ? `💥 Phase-field crack d→1 propagated ${(crackFrac * 100).toFixed(0)}% across specimen!` : `🧩 Pull handle ↑ to drive smooth diffuse crack growth d(x) ∈ [0,1]`, crackFrac > 0.7 ? "danger" : "good");
    }

    ctrlRow(ctx, [
      btn("Diffuse Width (ℓ=0.22)", () => { ell = 0.22; sfx.pop(); render(); }),
      btn("Sharp Crack (ℓ=0.09)", () => { ell = 0.09; sfx.pop(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 7.7: Shape-Memory Alloy Superelastic Hysteresis
  function mountSmaSuperelasticHysteresis(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Nitinol SMA superelastic stress-strain flag hysteresis", "0 0 640 400");
    ctx.stage.append(root);

    let tempC = 38; // 15 .. 75 C (A_f = 25 C)
    let strainPct = 4.2; // 0 .. 8 %

    const ox = 86, oy = 330, pw = 486, ph = 246;
    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const epsH = handle(hLayer, 320, 330, {
      color: "#0369a1", r: 13, hitR: 26, label: "ε", pulse: true,
      attrs: { "aria-label": "Drag Nitinol wire strain" },
      onDrag: { onMove(px) { strainPct = clamp(lerp(0, 8, (px - ox) / pw), 0, 8); render(); } },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 360, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Strain ε (0% → 8%)");
      shape(scene, "text", { x: 46, y: oy - ph / 2, "text-anchor": "middle", "font-size": 12, "font-weight": 800, transform: `rotate(-90 46 ${oy - ph / 2})` }, "Stress σ (MPa)");

      // Clausius-Clapeyron plateau shifts up by ~7 MPa/C above 20C
      const sigLoad = clamp(320 + (tempC - 20) * 6.5, 280, 680);
      const sigUnload = Math.max(90, sigLoad - 190);
      const E_A = 600 / 1.0; // MPa per % strain

      const toX = (e) => ox + (e / 8) * pw;
      const toY = (s) => oy - clamp((s / 800) * ph, 0, ph);

      const e1 = sigLoad / E_A;
      const e2 = 6.2;
      const e3 = sigUnload / E_A;
      const loadPts = [[0, 0], [e1, sigLoad], [e2, sigLoad], [7.8, sigLoad + 140]].map(([e, s]) => [toX(e), toY(s)]);
      const unloadPts = [[7.8, sigLoad + 140], [6.4, sigUnload], [e3, sigUnload], [0, 0]].map(([e, s]) => [toX(e), toY(s)]);

      shape(scene, "polygon", {
        points: [...loadPts, ...unloadPts.slice(1)].map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
        fill: "#6d28d9", "fill-opacity": 0.16,
      });
      shape(scene, "path", { d: pathFromPoints(loadPts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3.5 });
      shape(scene, "path", { d: pathFromPoints(unloadPts), fill: "none", stroke: "var(--mech-svg-coral)", "stroke-width": 3.2, "stroke-dasharray": "6 4" });

      const curSig = strainPct <= e1 ? strainPct * E_A : strainPct <= e2 ? sigLoad : sigLoad + ((strainPct - e2) / 1.6) * 140;
      shape(scene, "circle", { cx: toX(strainPct), cy: toY(curSig), r: 6.5, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });
      moveHandle(epsH, toX(strainPct), oy);

      addReadout(ctx, [
        ["Temperature T", `${tempC}°C (A_f = 25°C)`],
        ["Forward Plateau", `${sigLoad.toFixed(0)} MPa`, "var(--mech-svg-blue)"],
        ["Reverse Plateau", `${sigUnload.toFixed(0)} MPa`, "var(--mech-svg-coral)"],
        ["Recovery", "0% Permanent Set (Superelastic)", "var(--mech-svg-green)"],
      ]);
      ctx.status(`🔁 Nitinol @ ${tempC}°C: 6% strain recovers completely with ${(sigLoad - sigUnload).toFixed(0)} MPa flag hysteresis!`, "good");
    }

    ctrlRow(ctx, [
      btn("Body Temp (37°C)", () => { tempC = 37; sfx.pop(); render(); }, { primary: true }),
      btn("Hot Water (65°C)", () => { tempC = 65; sfx.chime(); render(); }),
    ]);
    render();
  }

  // 7.8: Soft Pneumatic Continuum Robot Cosserat Rod
  function mountSoftPneumaticCosseratRod(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Soft pneumatic continuum robot Cosserat rod bending", "0 0 640 400");
    ctx.stage.append(root);

    let pLeft = 40; // 0 .. 100 kPa
    let pRight = 10; // 0 .. 100 kPa
    let tipMass = 0.4; // 0 .. 1.5 N

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const pH = handle(hLayer, 175, 290, {
      color: "#0369a1", r: 13, hitR: 26, label: "ΔP", pulse: true,
      attrs: { "aria-label": "Drag pneumatic differential pressure" },
      onDrag: {
        onMove(px) {
          const diff = clamp((px - 180) / 140, -1, 1);
          pLeft = clamp(Math.round(50 + diff * 50), 0, 100);
          pRight = clamp(Math.round(50 - diff * 50), 0, 100);
          render();
        },
      },
    });
    const tipH = handle(hLayer, 430, 180, {
      color: "#be123c", r: 13, hitR: 26, label: "F",
      attrs: { "aria-label": "Drag tip payload force" },
      onDrag: { onMove(_x, py) { tipMass = clamp((py - 90) / 150, 0, 1.8); render(); } },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Integrate Cosserat planar Kirchhoff rod: dtheta/ds = kappa_pneumatic + (M_tip / EI) * (L - s)
      const baseX = 320, baseY = 322, L = 210, N = 32;
      const kappa0 = ((pLeft - pRight) / 100) * 0.011; // positive bends right
      let x = baseX, y = baseY, th = -Math.PI / 2;
      const centerPts = [[x, y]], leftWall = [], rightWall = [];
      const ds = L / N;

      for (let i = 0; i <= N; i++) {
        const nx = -Math.sin(th), ny = Math.cos(th); // normal to rod
        leftWall.push([x - nx * 16, y - ny * 16]);
        rightWall.push([x + nx * 16, y + ny * 16]);
        if (i < N) {
          const sRem = (N - i) * ds;
          const mGravity = tipMass * 0.00004 * Math.cos(th) * sRem;
          const kappa = kappa0 + mGravity;
          th += kappa * ds;
          x += Math.cos(th) * ds;
          y += Math.sin(th) * ds;
          centerPts.push([x, y]);
        }
      }

      shape(scene, "rect", { x: baseX - 44, y: baseY, width: 88, height: 22, rx: 6, fill: "#475569" });
      shape(scene, "path", {
        d: pathFromPoints(leftWall) + " L " + rightWall.slice().reverse().map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L ") + " Z",
        fill: "#047857", "fill-opacity": 0.25, stroke: "var(--mech-svg-green)", "stroke-width": 3,
      });
      shape(scene, "path", { d: pathFromPoints(centerPts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 2.5, "stroke-dasharray": "4 3" });

      // Tip payload weight
      const tip = centerPts[centerPts.length - 1];
      drawArrow(ctx, scene, tip[0], tip[1], tip[0], clamp(tip[1] + 24 + tipMass * 32, 30, 365), "#be123c", { width: 4 });
      moveHandle(tipH, tip[0], clamp(90 + tipMass * 150, 50, 360));
      moveHandle(pH, 180 + ((pLeft - pRight) / 100) * 140, 290);

      const tipAngleDeg = Math.round(((th + Math.PI / 2) * 180) / Math.PI);
      addReadout(ctx, [
        ["Chambers (P₁, P₂)", `${pLeft}, ${pRight} kPa`],
        ["Tip Payload F", `${tipMass.toFixed(2)} N`],
        ["Tip Bend Angle", `${tipAngleDeg}°`, "var(--mech-svg-green)"],
        ["Model", "Planar Kirchhoff-Cosserat"],
      ]);
      ctx.status(`🐙 ΔP = ${pLeft - pRight} kPa, Tip Load = ${tipMass.toFixed(2)} N → Tip Angle = ${tipAngleDeg}°`, "good");
    }

    ctrlRow(ctx, [
      btn("Bend Right (85/15)", () => { pLeft = 85; pRight = 15; sfx.whoosh(); render(); }, { primary: true }),
      btn("Straighten (50/50)", () => { pLeft = 50; pRight = 50; sfx.pop(); render(); }),
    ]);
    render();
  }

  S.registerUnit("mechanical", "u7-phd-continuum-frontiers", [
    {
      id: "cosserat-auxetic-metamaterials",
      tier: "phd",
      icon: "🧬",
      title: "Cosserat & Auxetic Lattice",
      prompt: "Invert the honeycomb angle θ < 0 so pulling sideways makes the metamaterial expand (ν < 0)!",
      speech: {
        en: "Flip the honeycomb ribs inward to build an auxetic metamaterial with a negative Poisson ratio!",
        fr: "Inverse les alvéoles pour obtenir un métamatériau auxétique à coefficient de Poisson négatif !",
        zh: "把六边形蜂窝折向内凹形成负泊松比超材料，观察拉伸时横向反而膨胀的奇特力学行为！",
        yue: "將蜂窩摺入去變做負泊松比超材料，睇下點解越拉反而越闊！",
      },
      biggerIdea: {
        summary: "Ordinary rubber thins when stretched (ν > 0). Re-entrant bow-tie metamaterials unfold outward when pulled, producing negative Poisson's ratio ν < 0 and Cosserat couple stresses!",
        formula: "ν₁₂ = −sin(θ)(h/ℓ + sin θ) / cos²(θ) < 0   (θ < 0)",
        note: "Gibson-Ashby cellular mechanics model of re-entrant auxetic lattices.",
      },
      mount: mountCosseratAuxetic,
    },
    {
      id: "composite-homogenization",
      tier: "phd",
      icon: "🧱",
      title: "Composite Homogenization",
      prompt: "Drag fiber volume fraction v_f across Voigt, Halpin-Tsai, and Reuss homogenization bounds!",
      speech: {
        en: "Mix stiff carbon fibers into epoxy to see effective composite stiffness between Voigt and Reuss bounds!",
        fr: "Fais varier la fraction volumique de fibres entre les bornes d’homogénéisation de Voigt et Reuss !",
        zh: "调节碳纤维体积分数，观察周期复合材料的均质化等效模量如何落在沃伊特与罗伊斯上下界之间！",
        yue: "調較碳纖維體積比例，睇下複合材料均質化剛度點樣落喺上下界之間！",
      },
      biggerIdea: {
        summary: "Periodic homogenization replaces a complex fiber-matrix microstructure with an effective stiffness tensor C_eff bounded above by Voigt (iso-strain) and below by Reuss (iso-stress).",
        formula: "E_Reuss ≤ E_Halpin-Tsai ≤ E_Voigt",
        note: "Evaluated for Carbon Fiber (230 GPa) in Epoxy Matrix (3.5 GPa).",
      },
      mount: mountCompositeHomogenization,
    },
    {
      id: "hertzian-signorini-contact",
      tier: "phd",
      icon: "🔵",
      title: "Hertz & Signorini Contact",
      prompt: "Press the rigid cylinder into the elastic half-space and inspect gap-pressure complementarity!",
      speech: {
        en: "Press the cylinder into the elastic surface to trace the semi-elliptical Hertz pressure profile!",
        fr: "Enfonce le cylindre rigide et vérifie la complémentarité de Signorini g·p = 0 !",
        zh: "下压刚性圆柱接触弹性半空间，观察赫兹半椭圆接触应力分布与西尼奥里尼互补条件！",
        yue: "壓落剛性圓柱睇赫茲半橢圓接觸壓力分佈同互補條件！",
      },
      biggerIdea: {
        summary: "Contact is nonlinear because the contact width a grows with load! Signorini complementarity enforces that either a gap exists (g > 0, p = 0) or bodies touch with pressure (g = 0, p ≥ 0).",
        formula: "p(x) = p₀ √(1 − x²/a²),   g ≥ 0,  p ≥ 0,  g · p = 0",
        note: "Frictionless 2D Hertzian line contact of a rigid roller on an elastic half-space.",
      },
      mount: mountHertzianSignoriniContact,
    },
    {
      id: "les-smagorinsky-turbulence",
      tier: "phd",
      icon: "🌪️",
      title: "LES Smagorinsky Cascade",
      prompt: "Drag filter width Δ and Smagorinsky C_s on the live eddy canvas to shift subgrid viscosity ν_t!",
      speech: {
        en: "Widen the spatial turbulence filter to trade resolved eddies for Smagorinsky subgrid viscosity!",
        fr: "Élargis le filtre LES pour modéliser les petits tourbillons via la viscosité de Smagorinsky !",
        zh: "拖动大涡模拟滤波尺度Δ与系数C_s，观察已解析涡旋与亚格子涡粘性之间的能量传递！",
        yue: "拖動大渦模擬濾波尺度Δ，睇下點樣用亞格子渦黏度代表細漩渦耗散！",
      },
      biggerIdea: {
        summary: "Large-Eddy Simulation resolves big energy-carrying vortices directly and models tiny subgrid eddies with Smagorinsky eddy viscosity ν_t = (C_s Δ)² |S̄|.",
        formula: "ν_t = (C_s Δ)² |S̄|,   τ_{ij}^d = −2 ν_t S̄_{ij}",
        note: "Live <canvas> multi-scale spectral vorticity field illustrating spatial low-pass filtering.",
      },
      mount: mountLesSmagorinsky,
    },
    {
      id: "piezoelectric-energy-harvester",
      tier: "phd",
      icon: "⚡",
      title: "Piezoelectric Harvester",
      prompt: "Tune shaker frequency & load resistor R_L to match electromechanical impedance for peak power!",
      speech: {
        en: "Match the load resistor to the vibrating piezo crystal to harvest maximum electrical power!",
        fr: "Adapte la résistance de charge à la poutre piézoélectrique pour maximiser la puissance récoltée !",
        zh: "调节负载电阻R_L与振动频率，寻找压电悬臂梁机电耦合的阻抗匹配最大功率点！",
        yue: "調較負載電阻R_L同震動頻率，搵出壓電發電最大功率點！",
      },
      biggerIdea: {
        summary: "A vibrating piezoelectric beam converts strain into voltage! Too little resistance shorts the charge; too much blocks current—peak harvested power occurs at matched impedance.",
        formula: "[M]ü + [K]u − Θ V = F,   P = V² / R_L",
        note: "Coupled 1-DOF electromechanical harmonic harvester near 28 Hz structural resonance.",
      },
      mount: mountPiezoelectricHarvester,
    },
    {
      id: "phase-field-fracture",
      tier: "phd",
      icon: "🧩",
      title: "Phase-Field Damage Fracture",
      prompt: "Pull the notched plate handle past critical load to drive smooth phase-field crack d(x)!",
      speech: {
        en: "Pull the notched plate until a smooth diffuse damage field fractures the material!",
        fr: "Tire sur l’éprouvette entaillée pour propager la fissure par champ de phase d(x) !",
        zh: "拉伸带缺口试件，观察相场损伤变量d(x)从0到1平滑演化并驱动裂纹扩展！",
        yue: "拉動帶缺口試件，睇下相場損傷變數d(x)點樣平滑擴展成斷裂！",
      },
      biggerIdea: {
        summary: "Instead of remeshing sharp cracks, phase-field fracture smears the crack over width ℓ using a smooth scalar damage field d ∈ [0, 1] governed by Griffith energy minimization!",
        formula: "Ψ(ε, d) = (1−d)² Ψ⁺ + Ψ⁻ + G_c (d²/(2ℓ) + ℓ|∇d|²/2)",
        note: "Variational AT2 phase-field crack regularization rendered live on <canvas>.",
      },
      mount: mountPhaseFieldFracture,
    },
    {
      id: "sma-superelastic-hysteresis",
      tier: "phd",
      icon: "🔁",
      title: "SMA Superelastic Hysteresis",
      prompt: "Stretch the Nitinol wire and vary temperature T above A_f to trace the superelastic flag loop!",
      speech: {
        en: "Stretch Nitinol wire to watch stress-induced martensite snap completely back on unloading!",
        fr: "Étire le fil en Nitinol au-dessus de A_f pour tracer sa boucle superélastique en drapeau !",
        zh: "在奥氏体结束温度以上拉伸镍钛记忆合金，观察应力诱发马氏体相变与超弹性旗形滞回环！",
        yue: "拉長鎳鈦形狀記憶合金，睇下超彈性相變點樣畫出旗形滯後環並完全回彈！",
      },
      biggerIdea: {
        summary: "Above austenite finish A_f, stretching Nitinol transforms its crystal lattice into martensite at constant plateau stress, absorbing shock and springing back 6–8% strain without damage!",
        formula: "σ_Ms(T) = σ₀ + C_M (T − M_s)",
        note: "Clausius-Clapeyron temperature-dependent phase-transformation superelastic loop.",
      },
      mount: mountSmaSuperelasticHysteresis,
    },
    {
      id: "soft-pneumatic-cosserat-rod",
      tier: "phd",
      icon: "🐙",
      title: "Soft Robot Cosserat Rod",
      prompt: "Inflate differential chambers ΔP & pull the tip payload to solve nonlinear Cosserat rod bending!",
      speech: {
        en: "Inflate one side of a soft pneumatic tentacle and hang weight on the tip to bend the Cosserat rod!",
        fr: "Gonfle les chambres pneumatiques pour courber la tige de Cosserat du robot souple !",
        zh: "调节软体气动机械臂左右气室压差与末端负载，求解非线性基尔霍夫-科瑟拉杆大变形弯曲！",
        yue: "調較軟體氣動臂左右氣壓差同末端載荷，求解非線性大變形彎曲！",
      },
      biggerIdea: {
        summary: "Soft continuum robots bend smoothly by integrating curvature κ(s) along arc length s using nonlinear Cosserat rod balance of moments and forces!",
        formula: "r'(s) = R e₃,   R'(s) = R û,   m'(s) + r' × n = 0",
        note: "Planar inextensible Kirchhoff-Cosserat shooting integration across 32 arc-length segments.",
      },
      mount: mountSoftPneumaticCosseratRod,
    },
  ]);
})();
