/* Unit 6 (MS / PhD): HVDC MMC, PN Junction + SiC/GaN dv/dt, SSR+PSS, SOCP AC-OPF, Metasurface, PT-Symmetric WPT, Chance-Constrained Dispatch, SAR (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyElectricalKit;
  const { clamp, fmt, safeDiv, addReadout, ctrlRow, rafLoop, moveHandle, svgBtn, wrapCtx, C } = K;

  // 6.1 HVDC Modular Multilevel Converter (MMC)
  function mountHvdcMmc(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("HVDC Modular Multilevel Converter staircase waveform", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { levels: 8, modIndex: 0.92 };
    const gx0 = 64, gx1 = 584, gyMid = 195, ampPx = 115;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#f8fafc", text: "HVDC MMC Staircase Voltage (±400 kV DC Bus)" });
    ctx.shape(svg, "line", { x1: gx0, y1: gyMid, x2: gx1, y2: gyMid, stroke: "#475569", "stroke-width": 1.6 });

    const refPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#64748b", "stroke-width": 2, "stroke-dasharray": "5 4" });
    const mmcPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.5 });

    const mToY = (m) => gyMid - clamp(m, 0.3, 1.05) * ampPx;
    const yToM = (py) => clamp((gyMid - py) / ampPx, 0.3, 1.05);
    const mHandle = ctx.handle(svg, gx0 + (gx1 - gx0) * 0.25, mToY(state.modIndex), {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "m",
      pulse: true,
      onDrag: {
        onMove(_, py) {
          state.modIndex = yToM(py);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 4, label: "4 Submodules" },
          { value: 8, label: "8 Submodules" },
          { value: 16, label: "16 Submodules" },
          { value: 32, label: "32 Levels" },
        ],
        state.levels,
        (v) => {
          state.levels = Number(v);
          render();
        },
      ),
    ]);

    function render() {
      let dRef = "", dMmc = "";
      let errSq = 0, sigSq = 0;
      const samples = 240;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const th = u * Math.PI * 2;
        const vRef = state.modIndex * Math.sin(th);
        const vQuant = Math.round(vRef * (state.levels * 0.5)) / (state.levels * 0.5);
        errSq += (vQuant - vRef) * (vQuant - vRef);
        sigSq += vRef * vRef;
        const px = gx0 + u * (gx1 - gx0);
        const yr = gyMid - vRef * ampPx;
        const yq = gyMid - vQuant * ampPx;
        dRef += (i === 0 ? "M " : " L ") + `${fmt(px, 1)} ${fmt(yr, 1)}`;
        dMmc += (i === 0 ? "M " : " L ") + `${fmt(px, 1)} ${fmt(yq, 1)}`;
      }
      refPath.setAttribute("d", dRef);
      mmcPath.setAttribute("d", dMmc);
      moveHandle(mHandle, gx0 + (gx1 - gx0) * 0.25, mToY(state.modIndex));

      const thd = Math.sqrt(safeDiv(errSq, sigSq, 0)) * 100;
      const stepKv = 800 / state.levels;
      ctx.status(`N = ${state.levels} submodules/arm · Step = ${fmt(stepKv, 1)} kV · Staircase THD = ${fmt(thd, 2)}%`, thd < 5 ? "good" : "warn");
      addReadout(ctx, [
        ["Submodules N", String(state.levels)],
        ["Step Size", fmt(stepKv, 1) + " kV"],
        ["Modulation Index", fmt(state.modIndex, 2)],
        ["Waveform THD", fmt(thd, 2) + "%", thd < 5 ? "var(--el-svg-green)" : "var(--el-svg-amber)"],
      ]);
    }
    render();
  }

  // 6.2 (Preserved + Wide-Bandgap SiC/GaN Mode) PN Junction, Bands & SiC/GaN dv/dt
  function mountPnJunction(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Semiconductor PN junction bands and wide-bandgap SiC GaN switching", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { va: 0.45, doping: "med", mat: "Si" };
    const matSpecs = {
      Si: { eg: 1.12, vbiBase: 0.76, isBase: 1e-9, dvdt: 15, qrr: 120, color: "#7c3aed" },
      SiC: { eg: 3.26, vbiBase: 2.7, isBase: 1e-14, dvdt: 85, qrr: 14, color: "#0ea5e9" },
      GaN: { eg: 3.4, vbiBase: 2.85, isBase: 5e-15, dvdt: 140, qrr: 0, color: "#16a34a" },
    };

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });

    ctx.shape(svg, "rect", { x: 32, y: 34, width: 326, height: 112, rx: 14, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 46, y: 54, width: 149, height: 68, rx: 8, fill: "#fee2e2", stroke: "#ef4444", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 195, y: 54, width: 149, height: 68, rx: 8, fill: "#dbeafe", stroke: "#2563eb", "stroke-width": 2 });
    const depZone = ctx.shape(svg, "rect", { x: 170, y: 54, width: 50, height: 68, fill: "#94a3b8", opacity: 0.65 });
    ctx.shape(svg, "text", { x: 80, y: 92, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#991b1b", text: "P-Type" });
    ctx.shape(svg, "text", { x: 310, y: 92, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#1e40af", text: "N-Type" });
    const wLbl = ctx.shape(svg, "text", { x: 195, y: 138, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, text: "Depletion W = 0.50 µm" });

    ctx.shape(svg, "rect", { x: 32, y: 158, width: 326, height: 206, rx: 14, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 195, y: 180, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "Energy Band Bending (Ec, Ef, Ev)" });
    const ecPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3 });
    const evPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#f97316", "stroke-width": 3 });
    const efP = ctx.shape(svg, "line", { x1: 50, y1: 270, x2: 185, y2: 270, stroke: "#4ade80", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
    const efN = ctx.shape(svg, "line", { x1: 205, y1: 270, x2: 340, y2: 270, stroke: "#4ade80", "stroke-width": 1.8, "stroke-dasharray": "5 4" });

    const ix0 = 392, ix1 = 592, iy0 = 64, iy1 = 330;
    const iZeroX = 515, iZeroY = 278;
    ctx.shape(svg, "rect", { x: 372, y: 34, width: 236, height: 330, rx: 14, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 490, y: 54, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Shockley I-V (Drag Bias Va)" });
    ctx.shape(svg, "line", { x1: ix0, y1: iZeroY, x2: ix1, y2: iZeroY, stroke: "var(--el-svg-ink)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: iZeroX, y1: iy0, x2: iZeroX, y2: iy1, stroke: "var(--el-svg-ink)", "stroke-width": 1.8 });
    const ivPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#7c3aed", "stroke-width": 3.5 });

    const vaToX = (v) => (v < 0 ? iZeroX + (v / 3.0) * (iZeroX - ix0) : iZeroX + (v / 3.2) * (ix1 - iZeroX));
    const xToVa = (x) => (x < iZeroX ? clamp(((x - iZeroX) / (iZeroX - ix0)) * 3.0, -3.0, 0) : clamp(((x - iZeroX) / (ix1 - iZeroX)) * 3.2, 0, 3.2));

    function currentMa(v) {
      const sp = matSpecs[state.mat];
      const mult = state.doping === "light" ? 0.25 : state.doping === "med" ? 1.0 : 4.0;
      const vtScale = state.mat === "Si" ? 0.042 : 0.14;
      const arg = clamp(v / vtScale, -40, 26);
      return sp.isBase * mult * (Math.exp(arg) - 1) * 1000;
    }

    const vaHandle = ctx.handle(svg, vaToX(state.va), iZeroY, {
      color: "#7c3aed",
      r: 12,
      hitR: 26,
      pulse: true,
      onDrag: {
        onMove(px) {
          state.va = xToVa(px);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "Si", label: "Si (1.1 eV)" },
          { value: "SiC", label: "SiC (3.3 eV)" },
          { value: "GaN", label: "GaN (3.4 eV)" },
        ],
        state.mat,
        (v) => {
          state.mat = v;
          state.va = v === "Si" ? 0.65 : 2.6;
          render();
        },
      ),
      ctx.chipGroup(
        [
          { value: "light", label: "Light Doping" },
          { value: "med", label: "Medium" },
          { value: "heavy", label: "Heavy" },
        ],
        state.doping,
        (v) => {
          state.doping = v;
          render();
        },
      ),
    ]);

    function render() {
      const sp = matSpecs[state.mat];
      const vbi = sp.vbiBase + (state.doping === "light" ? -0.08 : state.doping === "heavy" ? 0.08 : 0);
      const dopScale = state.doping === "light" ? 1.4 : state.doping === "med" ? 1.0 : 0.68;
      const barrier = Math.max(0.04, vbi - state.va);
      const wUm = 0.45 * dopScale * Math.sqrt(barrier / vbi);
      const wPx = clamp(wUm * 76, 12, 130);

      depZone.setAttribute("x", fmt(195 - wPx / 2, 1));
      depZone.setAttribute("width", fmt(wPx, 1));
      wLbl.textContent = `${state.mat} Depletion W = ${fmt(wUm, 2)} µm`;

      const gapPx = sp.eg * 19;
      const drop = clamp(barrier * (state.mat === "Si" ? 42 : 16), 4, 110);
      const yMid = 268;
      const ecLeft = yMid - gapPx / 2 - drop / 2;
      const ecRight = yMid - gapPx / 2 + drop / 2;
      const evLeft = ecLeft + gapPx;
      const evRight = ecRight + gapPx;

      ecPath.setAttribute("d", `M 50 ${fmt(ecLeft, 1)} L 155 ${fmt(ecLeft, 1)} C 195 ${fmt(ecLeft, 1)}, 195 ${fmt(ecRight, 1)}, 235 ${fmt(ecRight, 1)} L 340 ${fmt(ecRight, 1)}`);
      evPath.setAttribute("d", `M 50 ${fmt(evLeft, 1)} L 155 ${fmt(evLeft, 1)} C 195 ${fmt(evLeft, 1)}, 195 ${fmt(evRight, 1)}, 235 ${fmt(evRight, 1)} L 340 ${fmt(evRight, 1)}`);
      efP.setAttribute("y1", fmt(evLeft - 10, 1));
      efP.setAttribute("y2", fmt(evLeft - 10, 1));
      efN.setAttribute("y1", fmt(ecRight + 10, 1));
      efN.setAttribute("y2", fmt(ecRight + 10, 1));

      let dIv = "";
      for (let i = 0; i <= 70; i++) {
        const v = -3.0 + (i / 70) * 6.2;
        const im = clamp(currentMa(v), -2, 80);
        const x = vaToX(v);
        const y = iZeroY - (im / 80) * (iZeroY - iy0);
        dIv += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(y, 1)}`;
      }
      ivPath.setAttribute("d", dIv);
      ivPath.setAttribute("stroke", sp.color);

      const iNow = currentMa(state.va);
      const hx = vaToX(state.va);
      const hy = iZeroY - (clamp(iNow, -2, 80) / 80) * (iZeroY - iy0);
      moveHandle(vaHandle, hx, hy);

      const eSwUj = 800 * 10 * (1 / sp.dvdt) * 0.4 + sp.qrr * 0.8;
      ctx.status(
        `${state.mat} (Eg=${sp.eg} eV, dv/dt=${sp.dvdt} V/ns) · Va=${fmt(state.va, 2)} V · E_sw=${fmt(eSwUj, 1)} µJ`,
        iNow > 5 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Semiconductor", `${state.mat} (Eg = ${sp.eg} eV)`],
        ["Barrier / W", `${fmt(barrier, 2)} eV / ${fmt(wUm, 2)} µm`],
        ["dv/dt & E_sw", `${sp.dvdt} V/ns · ${fmt(eSwUj, 1)} µJ`],
        ["Diode Current", fmt(iNow, 2) + " mA", iNow > 5 ? "var(--el-svg-green)" : undefined],
      ]);
    }
    render();
  }

  // 6.3 Subsynchronous Resonance & PSS Damping
  function mountSubsynchronousPss(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Subsynchronous resonance and PSS damping", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { compPct: 55, pssGain: 0.0 };
    const gx0 = 64, gx1 = 584, gyMid = 195;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Turbine Shaft Torsional Torque ΔT(t) (Critical Resonance ~55% Xc)" });
    ctx.shape(svg, "line", { x1: gx0, y1: gyMid, x2: gx1, y2: gyMid, stroke: "#475569", "stroke-width": 1.6 });
    const wavePath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.4 });

    const cToX = (c) => 120 + ((c - 10) / 70) * 400;
    const xToC = (px) => clamp(10 + ((px - 120) / 400) * 70, 10, 80);
    ctx.shape(svg, "line", { x1: 120, y1: 332, x2: 520, y2: 332, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const cHandle = ctx.handle(svg, cToX(state.compPct), 332, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "Xc",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.compPct = xToC(px);
          render();
        },
      },
    });
    const cTxt = ctx.shape(svg, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#fde047", text: "Series Compensation = 55%" });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 0, label: "PSS: OFF" },
          { value: 0.4, label: "PSS: Mild" },
          { value: 1.0, label: "PSS: Strong ✓" },
        ],
        state.pssGain,
        (v) => {
          state.pssGain = Number(v);
          render();
        },
      ),
    ]);

    function render() {
      moveHandle(cHandle, cToX(state.compPct), 332);
      const fElec = 60 * Math.sqrt((state.compPct / 100) / 0.85);
      const fRes = 60 - fElec; // complement frequency seen on shaft
      const fMech = 18.0; // 18 Hz torsional mode
      const detune = Math.abs(fRes - fMech);
      const negDamp = 0.65 * Math.exp(-(detune * detune) / 14);
      const netDamp = 0.12 + state.pssGain * 0.85 - negDamp;

      let d = "";
      let endAmp = 0;
      for (let i = 0; i <= 160; i++) {
        const t = (i / 160) * 3.5;
        const env = clamp(Math.exp(-netDamp * t), 0, 2.2);
        if (i === 160) endAmp = env;
        const val = 0.55 * env * Math.sin(2 * Math.PI * 5 * t);
        const px = gx0 + (i / 160) * (gx1 - gx0);
        const py = clamp(gyMid - val * 105, 62, 305);
        d += (i === 0 ? "M " : " L ") + `${fmt(px, 1)} ${fmt(py, 1)}`;
      }
      wavePath.setAttribute("d", d);
      wavePath.setAttribute("stroke", netDamp > 0.08 ? "#4ade80" : "#ef4444");
      cTxt.textContent = `Series Compensation: ${fmt(state.compPct, 0)}% · Complement f_r = ${fmt(fRes, 1)} Hz (Shaft 18 Hz)`;

      ctx.status(
        netDamp > 0.08 ? `✅ Damped! Net damping σ = +${fmt(netDamp, 2)} s⁻¹ · Shaft safe!` : `🔥 SSR Instability! f_r (${fmt(fRes, 1)} Hz) locks onto 18 Hz shaft mode—turn ON PSS!`,
        netDamp > 0.08 ? "good" : "danger",
      );
      addReadout(ctx, [
        ["Series Comp %", fmt(state.compPct, 0) + "%"],
        ["Complement f_r", fmt(fRes, 1) + " Hz"],
        ["Net Damping σ", fmt(netDamp, 2) + " /s", netDamp > 0.08 ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
        ["3.5 s Decay Ratio", fmt(endAmp, 2) + "×"],
      ]);
    }
    render();
  }

  // 6.4 Convex SOCP Relaxation of AC-OPF
  function mountSocpAcOpf(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Convex SOCP relaxation cone of AC-OPF", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 220, cy = 205, rCone = 135;
    const state = { pFlow: 0.55, qFlow: 0.45, exact: true };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

    ctx.shape(svg, "circle", { cx, cy, r: rCone, fill: "rgba(56, 189, 248, 0.14)", stroke: "#38bdf8", "stroke-width": 3 });
    ctx.shape(svg, "circle", { cx, cy, r: rCone, fill: "none", stroke: "#4ade80", "stroke-width": 2, "stroke-dasharray": "6 5" });
    ctx.shape(svg, "line", { x1: cx - rCone - 18, y1: cy, x2: cx + rCone + 18, y2: cy, stroke: "#475569", "stroke-width": 1.6 });
    ctx.shape(svg, "line", { x1: cx, y1: cy - rCone - 18, x2: cx, y2: cy + rCone + 18, stroke: "#475569", "stroke-width": 1.6 });
    ctx.shape(svg, "text", { x: cx, y: 46, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "SOCP Cone: P² + Q² ≤ v_i · ℓ_ij (Boundary = Exact)" });

    // Right status box
    ctx.shape(svg, "rect", { x: 400, y: 66, width: 204, height: 268, rx: 16, fill: "#1e293b", stroke: "#334155", "stroke-width": 2 });
    const rhsTxt = ctx.shape(svg, "text", { x: 502, y: 120, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#38bdf8", text: "Cone Radius = 1.00" });
    const lhsTxt = ctx.shape(svg, "text", { x: 502, y: 162, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#facc15", text: "√(P²+Q²) = 0.71" });
    const gapTxt = ctx.shape(svg, "text", { x: 502, y: 215, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "#f87171", text: "Relaxation Gap" });
    const costTxt = ctx.shape(svg, "text", { x: 502, y: 268, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "Convex Lower Bound" });

    const pqHandle = ctx.handle(svg, cx + state.pFlow * rCone, cy - state.qFlow * rCone, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "S",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          let p = (px - cx) / rCone;
          let q = (cy - py) / rCone;
          const m = Math.hypot(p, q);
          if (m > 1.0) {
            p /= m;
            q /= m;
          }
          state.pFlow = p;
          state.qFlow = q;
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Project onto Exact Boundary (Gap = 0)", () => {
        const m = Math.max(0.1, Math.hypot(state.pFlow, state.qFlow));
        state.pFlow /= m;
        state.qFlow /= m;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Interior Slack Point", () => {
        state.pFlow = 0.45;
        state.qFlow = 0.35;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      const sMag = Math.hypot(state.pFlow, state.qFlow);
      const gap = Math.max(0, 1.0 - sMag * sMag);
      moveHandle(pqHandle, cx + state.pFlow * rCone, cy - state.qFlow * rCone);

      rhsTxt.textContent = "v_i · ℓ_ij = 1.000 pu²";
      lhsTxt.textContent = `P² + Q² = ${fmt(sMag * sMag, 3)} pu²`;
      gapTxt.textContent = gap < 0.04 ? "EXACT AC-OPF ✓" : `Gap = ${fmt(gap, 3)} pu²`;
      gapTxt.setAttribute("fill", gap < 0.04 ? "#4ade80" : "#facc15");
      costTxt.textContent = gap < 0.04 ? "Zero Relaxation Gap!" : "Strict Interior (Loose)";

      ctx.status(
        gap < 0.04 ? "✅ Exact SOCP Recovery! P² + Q² = v_i·ℓ_ij on the cone boundary!" : `Interior point has relaxation gap ${fmt(gap, 3)} — push S onto the green cone rim!`,
        gap < 0.04 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["(P, Q) Flow", `(${fmt(state.pFlow, 2)}, ${fmt(state.qFlow, 2)}) pu`],
        ["P² + Q²", fmt(sMag * sMag, 3) + " pu²"],
        ["SOCP Gap", fmt(gap, 3), gap < 0.04 ? "var(--el-svg-green)" : "var(--el-svg-amber)"],
      ]);
    }
    render();
  }

  // 6.5 Metamaterial Phased-Array Metasurface (Generalized Snell's Law)
  function mountMetamaterialMetasurface(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Reconfigurable intelligent metasurface generalized Snell law", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { thetaInDeg: -30, thetaOutDeg: 45 };
    const cx = 320, surfY = 260;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: cx, y1: 60, x2: cx, y2: surfY, stroke: "#475569", "stroke-width": 1.6, "stroke-dasharray": "5 4" });

    // Metasurface unit cells
    const cellRects = Array.from({ length: 12 }, (_, i) => {
      const x = 110 + i * 36;
      return ctx.shape(svg, "rect", { x, y: surfY - 8, width: 30, height: 22, rx: 4, fill: "#38bdf8", stroke: "#ffffff", "stroke-width": 1.2 });
    });
    const phaseTxt = ctx.shape(svg, "text", { x: 320, y: 318, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "Cell Phase Gradient dφ/dx" });

    const inRay = ctx.shape(svg, "line", { x1: 200, y1: 80, x2: cx, y2: surfY, stroke: "#facc15", "stroke-width": 4 });
    const outRay = ctx.shape(svg, "line", { x1: cx, y1: surfY, x2: 460, y2: 80, stroke: "#4ade80", "stroke-width": 4.5 });

    const outHandle = ctx.handle(svg, 460, 100, {
      color: "#4ade80",
      r: 13,
      hitR: 26,
      label: "θr",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          state.thetaOutDeg = clamp((Math.atan2(px - cx, Math.max(20, surfY - py)) * 180) / Math.PI, -65, 65);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Anomalous Reflect (+55°)", () => {
        state.thetaOutDeg = 55;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("Retro-Reflect (−30°)", () => {
        state.thetaOutDeg = -30;
        ctx.sfx.chime();
        render();
      }),
      ctx.btn("Specular Mirror (+30°)", () => {
        state.thetaOutDeg = 30;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      const thI = (state.thetaInDeg * Math.PI) / 180;
      const thR = (state.thetaOutDeg * Math.PI) / 180;
      const ix = cx + Math.sin(thI) * 195;
      const iy = surfY - Math.cos(thI) * 195;
      inRay.setAttribute("x1", fmt(ix, 1));
      inRay.setAttribute("y1", fmt(iy, 1));

      const ox = cx + Math.sin(thR) * 195;
      const oy = surfY - Math.cos(thR) * 195;
      outRay.setAttribute("x2", fmt(ox, 1));
      outRay.setAttribute("y2", fmt(oy, 1));
      moveHandle(outHandle, ox, oy);

      const grad = Math.sin(thR) + Math.sin(thI); // generalized reflection k0*(sin thR - sin thI_neg)
      cellRects.forEach((r, idx) => {
        const phi = (((idx * grad * 0.7) % 1) + 1) % 1;
        const hue = Math.round(190 + phi * 130);
        r.setAttribute("fill", `hsl(${hue}, 82%, 58%)`);
      });
      phaseTxt.textContent = `Programmed Metasurface Gradient: dφ/dx = ${fmt(grad, 2)} k₀`;

      ctx.status(`Generalized Snell's Law: θ_in = ${state.thetaInDeg}° → Anomalous θ_r = ${fmt(state.thetaOutDeg, 1)}°`, "good");
      addReadout(ctx, [
        ["Incident Angle", `${state.thetaInDeg}°`],
        ["Steered Angle θ_r", `${fmt(state.thetaOutDeg, 1)}°`],
        ["Phase Slope dφ/dx", `${fmt(grad, 2)} · k₀`],
      ]);
    }
    render();
  }

  // 6.6 Wireless Power Transfer Parity-Time (PT) Symmetry
  function mountPtSymmetricWpt(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Parity-time symmetric wireless power transfer", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { dist: 0.45 }; // normalized distance -> coupling kappa = exp(-dist*1.8)
    const gx0 = 64, gx1 = 584, gy0 = 64, gy1 = 310;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "PT-Symmetric WPT: Constant Efficiency Across Exceptional Point!" });
    ctx.shape(svg, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "#475569", "stroke-width": 2 });

    const stdPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#64748b", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
    const ptPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#4ade80", "stroke-width": 3.8 });
    const epLine = ctx.shape(svg, "line", { x1: 350, y1: gy0, x2: 350, y2: gy1, stroke: "#facc15", "stroke-width": 2, "stroke-dasharray": "4 4" });
    void epLine;
    ctx.shape(svg, "text", { x: 355, y: 78, "font-size": 11, "font-weight": 800, fill: "#facc15", text: "Exceptional Point (κ = γ/2)" });

    const dToX = (d) => gx0 + (d / 1.2) * (gx1 - gx0);
    const xToD = (px) => clamp(((px - gx0) / (gx1 - gx0)) * 1.2, 0.08, 1.18);
    const dHandle = ctx.handle(svg, dToX(state.dist), 140, {
      color: "#38bdf8",
      r: 12,
      hitR: 26,
      label: "d",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.dist = xToD(px);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Exact PT Regime (d = 0.40 m)", () => {
        state.dist = 0.4;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Past EP (Broken PT, d = 0.95 m)", () => {
        state.dist = 0.95;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function ptEff(d) {
      const kappa = Math.exp(-d * 1.8);
      const gamma = 0.48; // receiver loss
      if (kappa >= gamma * 0.5) return 0.91; // exact PT-symmetric plateau!
      const ratio = kappa / (gamma * 0.5);
      return 0.91 * ratio * ratio;
    }

    function stdEff(d) {
      const kappa = Math.exp(-d * 1.8);
      return clamp((kappa * kappa) / (kappa * kappa + 0.09) * 0.91, 0, 1);
    }

    function render() {
      let dPt = "", dStd = "";
      for (let i = 0; i <= 80; i++) {
        const dist = 0.08 + (i / 80) * 1.1;
        const x = dToX(dist);
        dPt += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(gy1 - ptEff(dist) * (gy1 - gy0), 1)}`;
        dStd += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(gy1 - stdEff(dist) * (gy1 - gy0), 1)}`;
      }
      ptPath.setAttribute("d", dPt);
      stdPath.setAttribute("d", dStd);

      const effNow = ptEff(state.dist);
      const hx = dToX(state.dist);
      const hy = gy1 - effNow * (gy1 - gy0);
      moveHandle(dHandle, hx, hy);

      const kappa = Math.exp(-state.dist * 1.8);
      const inPt = kappa >= 0.24;
      ctx.status(
        inPt ? `✅ Exact PT-Symmetry! Efficiency locked flat at ${fmt(effNow * 100, 1)}% despite motion!` : `⚠️ Past Exceptional Point (Broken PT): efficiency drops to ${fmt(effNow * 100, 1)}%`,
        inPt ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Air Gap d", fmt(state.dist, 2) + " m"],
        ["Coupling κ", fmt(kappa, 3) + (inPt ? " ≥ γ/2 (PT ✓)" : " < γ/2 (Broken)")],
        ["PT Transfer η", fmt(effNow * 100, 1) + "%", inPt ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
        ["Fixed-Freq η", fmt(stdEff(state.dist) * 100, 1) + "%"],
      ]);
    }
    render();
  }

  // 6.7 Stochastic Wind/Solar Chance-Constrained Dispatch
  function mountChanceConstrained(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Chance-constrained wind dispatch Gaussian tail", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { reserveMw: 35, windStd: 22 };
    const gx0 = 64, gx1 = 584, gy1 = 310, gy0 = 72;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Line Flow Distribution under Wind Forecast Error (Limit = 100 MW)" });
    ctx.shape(svg, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "#475569", "stroke-width": 2 });

    const safePoly = ctx.shape(svg, "polygon", { points: "", fill: "rgba(74, 222, 128, 0.28)" });
    const tailPoly = ctx.shape(svg, "polygon", { points: "", fill: "rgba(239, 68, 68, 0.45)" });
    const pdfPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.2 });
    ctx.shape(svg, "line", { x1: 420, y1: gy0, x2: 420, y2: gy1, stroke: "#ef4444", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
    ctx.shape(svg, "text", { x: 426, y: 84, "font-size": 11.5, "font-weight": 800, fill: "#f87171", text: "Limit 100 MW" });

    const rToX = (r) => 120 + (r / 70) * 380;
    const xToR = (px) => clamp(((px - 120) / 380) * 70, 0, 70);
    const rHandle = ctx.handle(svg, rToX(state.reserveMw), 220, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "R",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.reserveMw = xToR(px);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 14, label: "Calm Forecast (σ=14)" },
          { value: 22, label: "Gusty (σ=22)" },
          { value: 32, label: "Storm Front (σ=32)" },
        ],
        state.windStd,
        (v) => {
          state.windStd = Number(v);
          render();
        },
      ),
      ctx.btn("95% Confidence (ε ≤ 5%)", () => {
        state.reserveMw = 1.645 * state.windStd;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    function erfApprox(x) {
      const s = x >= 0 ? 1 : -1;
      const a = Math.abs(x);
      const t = 1 / (1 + 0.3275911 * a);
      const y = 1 - (((((1.0614054 * t - 1.453152) * t + 1.4214137) * t - 0.2844967) * t + 0.2548296) * t) * Math.exp(-a * a);
      return s * y;
    }

    function render() {
      const mu = 100 - state.reserveMw; // mean flow shifted back by reserve margin R
      const sig = state.windStd;
      const fToX = (f) => gx0 + (f / 140) * (gx1 - gx0);
      const limitX = fToX(100);
      const z = (100 - mu) / sig;
      const probSafe = 0.5 * (1 + erfApprox(z / Math.SQRT2));
      const eps = 1 - probSafe;

      let d = "";
      const sPts = [], tPts = [];
      for (let i = 0; i <= 100; i++) {
        const f = (i / 100) * 140;
        const pdf = Math.exp(-0.5 * Math.pow((f - mu) / sig, 2));
        const px = fToX(f);
        const py = gy1 - pdf * 210;
        d += (i === 0 ? "M " : " L ") + `${fmt(px, 1)} ${fmt(py, 1)}`;
        if (f <= 100) sPts.push(`${fmt(px, 1)},${fmt(py, 1)}`);
        else tPts.push(`${fmt(px, 1)},${fmt(py, 1)}`);
      }
      pdfPath.setAttribute("d", d);
      if (sPts.length) safePoly.setAttribute("points", `${gx0},${gy1} ${sPts.join(" ")} ${fmt(limitX, 1)},${gy1}`);
      if (tPts.length) tailPoly.setAttribute("points", `${fmt(limitX, 1)},${gy1} ${tPts.join(" ")} ${gx1},${gy1}`);
      moveHandle(rHandle, rToX(state.reserveMw), 220);

      const pass = eps <= 0.05;
      ctx.status(
        pass ? `✅ Chance Constraint Held! Overflow risk ε = ${fmt(eps * 100, 1)}% ≤ 5%` : `⚠️ Too risky! Overflow tail ε = ${fmt(eps * 100, 1)}% > 5% — raise Reserve Margin R!`,
        pass ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Reserve Margin R", fmt(state.reserveMw, 1) + " MW"],
        ["Wind Std Dev σ", fmt(sig, 0) + " MW"],
        ["Overflow Risk ε", fmt(eps * 100, 2) + "%", pass ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
      ]);
    }
    render();
  }

  // 6.8 Radar SAR Range-Doppler Ambiguity
  function mountSarRangeDoppler(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Synthetic aperture radar range-Doppler resolution", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { bwMhz: 150, apertureM: 250 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "SAR 2D Point-Spread Function: Range (c/2B) × Azimuth (λR/2L)" });

    // Left: 2D SAR Image Pixel Box (2 targets separated by 1.2 m)
    ctx.shape(svg, "rect", { x: 46, y: 66, width: 320, height: 260, rx: 14, fill: "#1e293b", stroke: "#334155", "stroke-width": 2 });
    const blob1 = ctx.shape(svg, "ellipse", { cx: 185, cy: 196, rx: 32, ry: 28, fill: "#38bdf8", opacity: 0.55 });
    const blob2 = ctx.shape(svg, "ellipse", { cx: 235, cy: 196, rx: 32, ry: 28, fill: "#4ade80", opacity: 0.55 });
    ctx.shape(svg, "circle", { cx: 185, cy: 196, r: 4, fill: "#ffffff" });
    ctx.shape(svg, "circle", { cx: 235, cy: 196, r: 4, fill: "#ffffff" });
    ctx.shape(svg, "text", { x: 206, y: 310, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#cbd5e1", text: "2 Ships 1.2 m Apart" });

    // Right: Sliders for Bandwidth B and Aperture L_a
    const bToY = (b) => 295 - ((b - 30) / 270) * 190;
    const yToB = (py) => clamp(30 + ((295 - py) / 190) * 270, 30, 300);
    const lToY = (l) => 295 - ((l - 40) / 460) * 190;
    const yToL = (py) => clamp(40 + ((295 - py) / 190) * 460, 40, 500);

    ctx.shape(svg, "line", { x1: 445, y1: 105, x2: 445, y2: 295, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    ctx.shape(svg, "line", { x1: 545, y1: 105, x2: 545, y2: 295, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    ctx.shape(svg, "text", { x: 445, y: 320, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#38bdf8", text: "Bandwidth B" });
    ctx.shape(svg, "text", { x: 545, y: 320, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#4ade80", text: "Aperture La" });

    const bHandle = ctx.handle(svg, 445, bToY(state.bwMhz), {
      color: "#38bdf8",
      r: 12,
      hitR: 26,
      label: "B",
      pulse: true,
      onDrag: {
        onMove(_, py) {
          state.bwMhz = yToB(py);
          render();
        },
      },
    });
    const lHandle = ctx.handle(svg, 545, lToY(state.apertureM), {
      color: "#4ade80",
      r: 12,
      hitR: 26,
      label: "L",
      onDrag: {
        onMove(_, py) {
          state.apertureM = yToL(py);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("High-Res SAR (300 MHz, 450 m)", () => {
        state.bwMhz = 300;
        state.apertureM = 450;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Blurry Low-BW (40 MHz)", () => {
        state.bwMhz = 40;
        state.apertureM = 80;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      const dr = 150 / state.bwMhz; // c/(2B) with c=3e8, B in MHz -> 150/B meters
      const daz = (0.03 * 10000) / (2 * state.apertureM); // lambda=3cm, R=10km -> 150/La meters
      const rxPx = clamp(dr * 28, 6, 86);
      const ryPx = clamp(daz * 24, 6, 86);

      blob1.setAttribute("rx", fmt(rxPx, 1));
      blob1.setAttribute("ry", fmt(ryPx, 1));
      blob2.setAttribute("rx", fmt(rxPx, 1));
      blob2.setAttribute("ry", fmt(ryPx, 1));
      moveHandle(bHandle, 445, bToY(state.bwMhz));
      moveHandle(lHandle, 545, lToY(state.apertureM));

      const resolved = dr < 1.0 && daz < 1.0;
      ctx.status(
        resolved ? `✅ Both targets resolved! ΔR = ${fmt(dr, 2)} m × ΔAz = ${fmt(daz, 2)} m` : `Blurred! Increase Chirp Bandwidth B or Synthetic Aperture La to separate targets!`,
        resolved ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Chirp Bandwidth B", fmt(state.bwMhz, 0) + " MHz"],
        ["Synthetic Aperture", fmt(state.apertureM, 0) + " m"],
        ["Range Res ΔR", fmt(dr, 2) + " m"],
        ["Azimuth Res ΔAz", fmt(daz, 2) + " m", resolved ? "var(--el-svg-green)" : "var(--el-svg-amber)"],
      ]);
    }
    render();
  }

  S.registerUnit("electrical", "u6-advanced-power-rf", [
    {
      id: "hvdc-mmc-converter",
      tier: "ms",
      icon: "🗼",
      title: "HVDC Modular Multilevel (MMC)",
      prompt: "Switch submodule count N = 4..32 and drag modulation index m to watch staircase THD drop!",
      speech: {
        en: "Increase the number of modular multilevel converter submodules and watch the high-voltage staircase smooth into a pure sine wave.",
        fr: "Augmente le nombre de sous-modules MMC pour voir l'onde en escalier s'adoucir et réduire la distorsion harmonique.",
        zh: "增加模块化多电平换流器子模块数量，观察阶梯波如何逼近光滑正弦波并大幅降低谐波畸变率。",
        yue: "增加模組化多電平換流器子模組數量，睇吓階梯波點樣變滑並大幅減低諧波。",
      },
      biggerIdea: {
        summary: "Instead of switching ±400 kV with one giant transistor, an MMC stacks dozens of small capacitor half-bridges in series! Each extra level cuts voltage step size and harmonic distortion.",
        formula: "V_arm = Σ S_k V_c   |   THD ≈ O(1 / N)",
        note: "Modern offshore wind HVDC links run 200+ submodules per arm with sub-1% THD and zero bulky filters.",
      },
      mount: mountHvdcMmc,
    },
    {
      id: "pn-junction",
      tier: "phd",
      icon: "🔬",
      title: "PN Junction, Bands & SiC/GaN",
      prompt: "Drag bias voltage Va to bend Ec/Ev bands—or switch to SiC/GaN wide-bandgap dv/dt mode!",
      speech: {
        en: "Drag bias voltage to bend semiconductor energy bands and compare silicon against wide-bandgap silicon carbide and gallium nitride.",
        fr: "Fais glisser la tension de polarisation pour courber les bandes d'énergie et comparer silicium, SiC et GaN.",
        zh: "拖动偏置电压观察能带弯曲与耗尽层变化，并对比硅与宽禁带碳化硅、氮化镓器件的开关速度。",
        yue: "拖動偏壓睇能帶彎曲同耗盡層變化，再對比矽同寬禁帶碳化矽、氮化鎵器件。",
      },
      biggerIdea: {
        summary: "At zero bias, built-in potential Vbi creates a depletion barrier W. Wide-bandgap SiC (3.3 eV) and GaN (3.4 eV) withstand 10× higher electric fields and switch at >100 V/ns with tiny switching loss!",
        formula: "W(Va) = √(2ε(Vbi−Va)(Na+Nd)/(q·Na·Nd))   |   I = Is(e^{Va/nVt} − 1)",
        note: "Switching from Si to GaN cuts Q_rr reverse-recovery losses to zero.",
      },
      mount: mountPnJunction,
    },
    {
      id: "subsynchronous-resonance-pss",
      tier: "ms",
      icon: "〰️",
      title: "Subsynchronous Resonance & PSS",
      prompt: "Drag series compensation %X_C and enable PSS damping to quell 18 Hz torsional shaft oscillations!",
      speech: {
        en: "Sweep series capacitor compensation near the turbine shaft torsional frequency and turn on the power system stabilizer to restore damping.",
        fr: "Fais varier la compensation série près de la résonance mécanique et active le stabilisateur PSS pour amortir l'oscillation.",
        zh: "调节串补度接近汽轮机轴系扭振频率，观察次同步谐振发散，并开启 PSS 阻尼控制器稳住轴系。",
        yue: "調校串補度去到汽輪機軸系諧振頻率，再開啟 PSS 阻尼控制器壓住次同步振盪。",
      },
      biggerIdea: {
        summary: "Series capacitors boost line capacity, but create an electrical LC resonance below 60 Hz! When 60 Hz − f_elec hits a turbine shaft's mechanical torsional mode (~18 Hz), self-excited oscillations grow unless damped by a PSS.",
        formula: "f_elec = f₀ √(X_C / X_total),   f_shaft ≈ f₀ − f_elec",
        note: "Famous Mohave 1970 shaft failure revealed subsynchronous resonance—solved today by PSS & FACTS damping.",
      },
      mount: mountSubsynchronousPss,
    },
    {
      id: "socp-ac-opf-relaxation",
      tier: "phd",
      icon: "🟢",
      title: "Convex SOCP AC-OPF Relaxation",
      prompt: "Drag the reactive load point inside the rotated second-order cone c² + s² ≤ v_i v_j!",
      speech: {
        en: "Move the complex power flow inside the second-order cone relaxation and project onto the boundary for exact AC-OPF recovery.",
        fr: "Déplace le flux complexe dans le cône du second ordre et projette sur la frontière pour une relaxation exacte.",
        zh: "在二阶锥松弛区域内拖动复功率点，观察锥边界零松弛间隙时如何精确恢复非凸交流最优潮流解。",
        yue: "喺二階錐鬆弛區入面拖動複功率點，睇吓點樣喺錐邊界精確恢復交流最優潮流解。",
      },
      biggerIdea: {
        summary: "AC Optimal Power Flow is non-convex and NP-hard in general, but relaxing P² + Q² = v_i·ℓ_ij into the convex rotated cone P² + Q² ≤ v_i·ℓ_ij solves in milliseconds—and is exact on radial trees when the gap hits zero!",
        formula: "P_ij² + Q_ij² ≤ v_i · ℓ_ij   (Exact AC solution iff Gap = 0)",
        note: "Jabr's SOCP relaxation powers modern distribution-grid optimization solvers worldwide.",
      },
      mount: mountSocpAcOpf,
    },
    {
      id: "metamaterial-metasurface",
      tier: "ms",
      icon: "🔮",
      title: "Metamaterial RIS Metasurface",
      prompt: "Drag anomalous reflection angle θ_r to program cell phases φ_n across the smart metasurface!",
      speech: {
        en: "Drag the reflected beam away from the mirror angle to program subwavelength phase shifts across a reconfigurable metasurface.",
        fr: "Déplace le faisceau réfléchi hors de l'angle miroir pour programmer le gradient de phase sur la métasurface.",
        zh: "拖动异常反射角，看智能超表面如何通过亚波长单元相位梯度打破常规反射定律任意偏折电磁波。",
        yue: "拖動異常反射角，睇吓智能超表面點樣靠單元相位梯度打破鏡面反射定律偏折電波。",
      },
      biggerIdea: {
        summary: "A flat metal mirror always reflects θ_r = −θ_i. Adding a linear phase gradient dφ/dx across subwavelength metasurface cells kicks the reflected wave sideways by Generalized Snell's Law!",
        formula: "sin θ_r − sin θ_i = (1 / k₀) dφ/dx",
        note: "6G Reconfigurable Intelligent Surfaces (RIS) bounce dead-zone signals around buildings passively.",
      },
      mount: mountMetamaterialMetasurface,
    },
    {
      id: "pt-symmetric-wpt",
      tier: "ms",
      icon: "⚡",
      title: "PT-Symmetric Wireless Power",
      prompt: "Drag receiver distance d across the Exceptional Point (EP) to lock constant coupling efficiency!",
      speech: {
        en: "Drag the receiver coil across the parity-time exceptional point to see self-oscillating gain hold wireless charging efficiency flat.",
        fr: "Déplace la bobine réceptrice au-delà du point exceptionnel PT pour observer le plateau de rendement constant.",
        zh: "在宇称-时间对称奇异点两侧拖动无线充电接收线圈距离，对比恒定高效率平台与失锁衰减。",
        yue: "喺 PT 對稱奇異點兩邊拖動無線充電線圈距離，睇吓奇異點以內點樣鎖定高效率平台。",
      },
      biggerIdea: {
        summary: "Standard resonant wireless chargers lose efficiency fast as coils separate! Parity-Time (PT) symmetric nonlinear gain-loss oscillators lock into split eigenmodes that keep transfer efficiency flat up to the Exceptional Point!",
        formula: "κ > γ/2 (Exact PT Phase ⇒ η = const)   |   κ = γ/2 (Exceptional Point)",
        note: "Demonstrated at Stanford for moving electric vehicles charging wirelessly while driving!",
      },
      mount: mountPtSymmetricWpt,
    },
    {
      id: "chance-constrained-dispatch",
      tier: "phd",
      icon: "🎲",
      title: "Chance-Constrained Wind Dispatch",
      prompt: "Drag confidence ε and reserve margin R to bound wind-forecast line overflow risk ≤ ε!",
      speech: {
        en: "Adjust spinning reserve margin against wind forecast uncertainty to keep transmission line overload probability below five percent.",
        fr: "Ajuste la marge de réserve face à l'incertitude éolienne pour maintenir le risque de surcharge sous cinq pour cent.",
        zh: "在风电预测高斯误差分布下调节备用裕度，使输电线路越限尾部概率严格低于 5%。",
        yue: "喺風電預測誤差分佈下調節備用裕度，確保輸電線過載風險低過百分之五。",
      },
      biggerIdea: {
        summary: "Deterministic OPF assumes wind forecasts are exact. Chance-Constrained OPF converts probabilistic overflow risk P(Flow > F_max) ≤ ε into a crisp convex safety margin z_{1−ε} · σ!",
        formula: "μ_flow + Φ⁻¹(1 − ε) · σ ≤ F_max",
        note: "For 95% confidence (ε = 5%), the Gaussian quantile is z = 1.645.",
      },
      mount: mountChanceConstrained,
    },
    {
      id: "sar-range-doppler",
      tier: "phd",
      icon: "🛰️",
      title: "Radar SAR Range-Doppler",
      prompt: "Drag chirp bandwidth B and aperture length L_a to sharpen 2D radar target resolution!",
      speech: {
        en: "Increase chirp bandwidth and synthetic aperture length to sharpen two-dimensional radar imaging and resolve closely spaced ships.",
        fr: "Augmente la bande passante et l'ouverture synthétique pour affiner la résolution radar 2D.",
        zh: "增大线性调频带宽并拉长合成孔径基线，同步提升距离向与方位向二维雷达成像分辨率。",
        yue: "拉闊線性調頻帶寬同合成孔徑長度，同時提升距離向同方位向雷達分辨力。",
      },
      biggerIdea: {
        summary: "Synthetic Aperture Radar stitches thousands of pulses along a moving satellite's flight path into a giant virtual dish! Wide chirp bandwidth B sharpens range ΔR, while long flight aperture L_a sharpens cross-range ΔAz.",
        formula: "ΔR = c / (2B)   |   Δx_az = λ R / (2 L_a)",
        note: "Remarkably, focused SAR azimuth resolution Δx_az = d_ant/2 is independent of satellite altitude R!",
      },
      mount: mountSarRangeDoppler,
    },
  ]);
})();
