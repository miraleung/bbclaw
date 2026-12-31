/* Unit 7 · Memristors, Superconductors & Quantum Frontiers (PhD, 8 chapters) */
(() => {
  const S = window.StemStudio;
  const H = window.CircuitsShared;
  const {
    C,
    clamp,
    lerp,
    safeDiv,
    fmt,
    wrapCtx,
    addReadout,
    ctrlRow,
    panelBox,
    moveHandle,
    createCanvasStage,
  } = H;

  // 7.1 Memristor Pinched Hysteresis Loop
  function mountMemristorHysteresis(ctx) {
    const svg = ctx.svg("Memristor pinched I-V hysteresis loop", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { freqHz: 1.5, vAmp: 2.0 }; // freq in 0.4..8 Hz
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    const fHandle = ctx.handle(handleLayer, 320, 180, {
      color: "#7c3aed",
      r: 12,
      hitR: 25,
      label: "ω",
      pulse: true,
      attrs: { "aria-label": "Drag memristor drive frequency" },
      onDrag: {
        onMove(px, py) {
          if (!map) return;
          state.vAmp = clamp(Math.abs(map.toDataX(px)), 0.8, 2.8);
          const iTarget = clamp(Math.abs(map.toDataY(py)), 0.2, 16);
          state.freqHz = clamp(safeDiv(2.8, iTarget * 0.2, 1.5), 0.4, 8.0);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 0.6, label: "Slow (0.6 Hz)" },
          { value: 1.5, label: "Mid (1.5 Hz)" },
          { value: 6.0, label: "Fast (6.0 Hz)" },
        ],
        state.freqHz,
        (v) => {
          state.freqHz = Number(v);
          render();
        },
      ),
    ]);

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [-3.0, 3.0], y: [-18, 18] },
        { xLabel: "Voltage v(t) (V)", yLabel: "Current i(t) (mA)" },
      );

      // Integrate Strukov-Williams HP memristor: R(w) = Ron*w + Roff*(1-w), dw/dt = mu * Ron * i(t) * window(w)
      const rOn = 100;
      const rOff = 1600;
      const muScale = 18;
      let w = 0.25;
      const steps = 280;
      const T = 1 / state.freqHz;
      const dt = (2 * T) / steps;
      const pts = [];
      let wMin = 1, wMax = 0;

      for (let k = 0; k <= steps; k++) {
        const t = k * dt;
        const v = state.vAmp * Math.sin(2 * Math.PI * state.freqHz * t);
        const R = rOn * w + rOff * (1 - w);
        const iA = v / R;
        const win = 4 * w * (1 - w); // Biolek/Joglekar boundary window
        w = clamp(w + muScale * iA * win * dt, 0.02, 0.98);
        if (k > steps / 2) {
          pts.push({ v, iMa: iA * 1000 });
          if (w < wMin) wMin = w;
          if (w > wMax) wMax = w;
        }
      }

      const d = pts
        .map((p, idx) => `${idx === 0 ? "M" : "L"}${map.toSvgX(p.v).toFixed(1)},${map.clampSvgY(map.toSvgY(p.iMa)).toFixed(1)}`)
        .join(" ");
      ctx.shape(layer, "path", { d, fill: "none", stroke: "#7c3aed", "stroke-width": 3.2 });
      ctx.shape(layer, "circle", { cx: map.toSvgX(0), cy: map.toSvgY(0), r: 6, fill: "#16a34a", stroke: "#ffffff", "stroke-width": 2 });

      const peakPt = pts.reduce((a, b) => (b.v > a.v ? b : a), pts[0]);
      moveHandle(fHandle, map.toSvgX(peakPt.v), map.clampSvgY(map.toSvgY(peakPt.iMa)));

      const dW = wMax - wMin;
      C.callout(ctx, layer, 594, 326, `Pinched at (0,0) ✓ · Δw = ${(dW * 100).toFixed(1)}%`, { anchor: "end", fontSize: 12, bg: "var(--cir-svg-panel)" });

      ctx.status(`Memristor @ ${state.freqHz.toFixed(1)} Hz · State swing Δw = ${(dW * 100).toFixed(1)}%`, dW > 0.15 ? "good" : "warn");
      addReadout(ctx, [
        ["Drive f / V₀", `${state.freqHz.toFixed(1)} Hz / ${state.vAmp.toFixed(1)} V`],
        ["R_on / R_off", `${rOn} Ω / ${rOff} Ω`],
        ["State Swing Δw", `${(dW * 100).toFixed(1)}%`, "var(--violet)"],
        ["Pinch Condition", "i(0)=0 when v=0 ✓"],
      ]);
    }

    render();
  }

  // 7.2 Josephson Junction RSJ Superconducting Flux
  function mountJosephsonRSJ(ctx) {
    const svg = ctx.svg("Josephson junction RSJ I-V curve", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { iNorm: 1.35, shapiro: false }; // I / Ic in [0, 2.5]
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    const iHandle = ctx.handle(handleLayer, 320, 180, {
      color: "#0ea5e9",
      r: 12,
      hitR: 25,
      label: "I",
      pulse: true,
      attrs: { "aria-label": "Drag normalized bias current I/Ic" },
      onDrag: {
        onMove(_, py) {
          if (!map) return;
          state.iNorm = clamp(map.toDataY(py), 0, 2.5);
          render();
        },
      },
    });

    const btnShap = ctx.btn("RF Shapiro: OFF", () => {
      state.shapiro = !state.shapiro;
      ctx.sfx.pop();
      render();
    }, { primary: true });
    ctrlRow(ctx, [
      btnShap,
      ctx.btn("Zero-V State (0.7 Ic)", () => {
        state.iNorm = 0.7;
        ctx.sfx.win();
        render();
      }),
      ctx.btn("Resistive (1.6 Ic)", () => {
        state.iNorm = 1.6;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function vNorm(iBias) {
      if (state.shapiro) {
        // Discrete voltage plateaus at n * V_step (V_step = 0.45)
        const base = iBias <= 0.75 ? 0 : Math.sqrt(Math.max(0, iBias * iBias - 0.75 * 0.75));
        const step = 0.45;
        const nearest = Math.round(base / step) * step;
        return Math.abs(base - nearest) < 0.14 ? nearest : base;
      }
      return iBias <= 1.0 ? 0 : Math.sqrt(iBias * iBias - 1.0);
    }

    function render() {
      layer.replaceChildren();
      btnShap.textContent = "RF Shapiro: " + (state.shapiro ? "ON ✓" : "OFF");
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [0, 2.4], y: [0, 2.6] },
        { xLabel: "Normalized Voltage V / (Ic R)", yLabel: "Bias Current I / Ic" },
      );

      // Normal ohmic line I = V/(Ic*R) -> I/Ic = V_norm
      ctx.shape(layer, "line", { x1: map.toSvgX(0), y1: map.toSvgY(0), x2: map.toSvgX(2.4), y2: map.toSvgY(2.4), stroke: "var(--line-strong)", "stroke-width": 1.8, "stroke-dasharray": "5 4" });

      let pathD = "";
      for (let k = 0; k <= 120; k++) {
        const iB = (k / 120) * 2.5;
        const vN = vNorm(iB);
        pathD += `${k === 0 ? "M" : "L"}${map.toSvgX(vN).toFixed(1)},${map.clampSvgY(map.toSvgY(iB)).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: pathD, fill: "none", stroke: "#0ea5e9", "stroke-width": 3.4 });

      const vCur = vNorm(state.iNorm);
      moveHandle(iHandle, map.toSvgX(vCur), map.clampSvgY(map.toSvgY(state.iNorm)));

      const superCond = vCur < 0.001;
      C.callout(ctx, layer, 440, 62, superCond ? "Zero-Resistance Supercurrent!" : `AC Josephson f_J = 483.6 GHz/mV`, { fontSize: 12, bg: "var(--cir-svg-panel)" });

      ctx.status(
        superCond ? `❄️ Zero Voltage (V = 0) at I = ${state.iNorm.toFixed(2)} I_c — Cooper pairs tunnel freely!` : `Resistive RSJ: V/(IcR) = ${vCur.toFixed(2)} · Phase φ slips!`,
        superCond ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Bias Current I/Ic", state.iNorm.toFixed(2)],
        ["Voltage V/(IcR)", vCur.toFixed(3), superCond ? "var(--success)" : "var(--sky)"],
        ["Regime", superCond ? "DC Supercurrent (V=0)" : state.shapiro ? "Shapiro Step" : "AC Phase Slip"],
        ["2e/h Constant", "483.6 GHz / mV"],
      ]);
    }

    render();
  }

  // 7.3 Single-Electron Transistor Coulomb Blockade Diamond (<canvas> + SVG handle)
  function mountCoulombBlockadeSET(ctx) {
    const { g2d, svg } = createCanvasStage(ctx, "Single-electron transistor Coulomb blockade diamonds");

    const state = { vgNorm: 0.0, vdsNorm: 0.4 }; // vg in [-1.5, 1.5], vds in [-1.0, 1.0]
    const mapX = (vg) => 56 + ((vg + 1.5) / 3.0) * 528;
    const mapY = (vds) => 200 - vds * 155;
    const invX = (px) => clamp(((px - 56) / 528) * 3.0 - 1.5, -1.45, 1.45);
    const invY = (py) => clamp((200 - py) / 155, -0.95, 0.95);

    const setHandle = ctx.handle(svg, mapX(state.vgNorm), mapY(state.vdsNorm), {
      color: "#f59e0b",
      r: 12,
      hitR: 25,
      label: "e⁻",
      pulse: true,
      attrs: { "aria-label": "Drag SET gate and drain bias" },
      onDrag: {
        onMove(px, py) {
          state.vgNorm = invX(px);
          state.vdsNorm = invY(py);
          drawDiamonds();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Blockade Diamond (N=0)", () => {
        state.vgNorm = 0.0;
        state.vdsNorm = 0.35;
        ctx.sfx.win();
        drawDiamonds();
      }, { primary: true }),
      ctx.btn("Degeneracy Peak (N↔N+1)", () => {
        state.vgNorm = 0.5;
        state.vdsNorm = 0.08;
        ctx.sfx.pop();
        drawDiamonds();
      }),
      ctx.btn("High Bias Conduct", () => {
        state.vgNorm = 0.0;
        state.vdsNorm = 0.85;
        ctx.sfx.pop();
        drawDiamonds();
      }),
    ]);

    function diamondGap(vg) {
      // Periodic Coulomb blockade threshold |Vds| < Ec*(1 - 2*|(vg mod 1) - 0.5|)
      const frac = Math.abs((((vg + 0.5) % 1) + 1) % 1 - 0.5); // 0 at integer vg, 0.5 at half-integer
      return Math.max(0, 1 - 2 * frac) * 0.85;
    }

    function drawDiamonds() {
      moveHandle(setHandle, mapX(state.vgNorm), mapY(state.vdsNorm));

      g2d.fillStyle = "#090e1a";
      g2d.fillRect(0, 0, 640, 400);

      // Draw periodic Coulomb diamond conductance map
      for (let ix = 56; ix <= 584; ix += 4) {
        const vg = invX(ix);
        const gap = diamondGap(vg);
        for (let iy = 45; iy <= 355; iy += 4) {
          const vds = Math.abs(invY(iy));
          const cond = vds <= gap ? 0 : clamp((vds - gap) * 1.35, 0, 1);
          if (cond > 0.01) {
            const b = Math.round(45 + cond * 195);
            g2d.fillStyle = `rgb(${Math.round(cond * 30)}, ${Math.round(b * 0.72)}, ${b})`;
            g2d.fillRect(ix, iy, 4, 4);
          }
        }
      }

      // Axes & labels
      g2d.strokeStyle = "rgba(226, 232, 240, 0.35)";
      g2d.lineWidth = 1.5;
      g2d.beginPath();
      g2d.moveTo(56, 200);
      g2d.lineTo(584, 200);
      g2d.moveTo(320, 45);
      g2d.lineTo(320, 355);
      g2d.stroke();

      g2d.fillStyle = "#e2e8f0";
      g2d.font = "800 12.5px system-ui, sans-serif";
      g2d.fillText("SET Coulomb Blockade Diamonds (dI/dV_DS)", 56, 30);
      g2d.fillText("Gate Charge n_g = C_g V_G / e", 390, 382);

      const gapNow = diamondGap(state.vgNorm);
      const blocked = Math.abs(state.vdsNorm) <= gapNow;
      const nDot = Math.round(state.vgNorm);
      const curScale = blocked ? 0 : clamp((Math.abs(state.vdsNorm) - gapNow) * 12, 0, 15);

      ctx.status(
        blocked ? `💎 Coulomb Blockade! N = ${nDot} electrons frozen on island (I ≈ 0 nA)` : `Single Electrons Tunneling! I ≈ ${curScale.toFixed(1)} nA`,
        blocked ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Gate Charge n_g", `${state.vgNorm.toFixed(2)} e`],
        ["Drain Bias V_DS/Ec", `${state.vdsNorm.toFixed(2)}`],
        ["Island State", blocked ? `Blockade (N = ${nDot})` : "Tunneling Active", blocked ? "var(--success)" : "var(--sky)"],
        ["Tunnel Current", `${curScale.toFixed(2)} nA`],
      ]);
    }

    drawDiamonds();
  }

  // 7.4 Spintronic MTJ STT-MRAM Switching
  function mountSTTMRAMSpintronics(ctx) {
    const svg = ctx.svg("STT-MRAM magnetic tunnel junction switching", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { iWrite: 0.85, mz: -1.0, freeAngle: 180 }; // mz=-1 (AP, high R), mz=+1 (P, low R)
    const ix0 = 70, ix1 = 285, iy = 338;
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    // Left: MTJ Stack (Pinned Layer -> MgO Tunnel Barrier -> Free Layer)
    panelBox(ctx, svg, 36, 40, 264, 256, { rx: 16, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "text", { x: 168, y: 66, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--cir-svg-ink)", text: "MTJ Nanopillar Stack" });

    // Pinned layer (always right →)
    ctx.shape(svg, "rect", { x: 60, y: 196, width: 216, height: 42, rx: 8, fill: "#1e293b", stroke: "#475569", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 168, y: 222, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "#38bdf8", text: "Pinned Ferromagnet →" });
    // MgO tunnel barrier
    ctx.shape(svg, "rect", { x: 60, y: 168, width: 216, height: 22, rx: 4, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 1.8 });
    ctx.shape(svg, "text", { x: 168, y: 183, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "#78350f", text: "MgO Tunnel Barrier (1 nm)" });
    // Free layer
    const freeBox = ctx.shape(svg, "rect", { x: 60, y: 112, width: 216, height: 48, rx: 8, fill: "#fee2e2", stroke: "#dc2626", "stroke-width": 2.4 });
    const freeTxt = ctx.shape(svg, "text", { x: 168, y: 141, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#7f1d1d", text: "Free ← (AP · Bit 1)" });

    // Right: R(I) hysteresis loop & track layer BEFORE handleLayer so iHandle receives pointerdown cleanly
    const plotLayer = ctx.shape(svg, "g", {});
    const trackLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.shape(trackLayer, "text", { x: ix0, y: 318, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Write Current I / Ic0 (−1.5 .. +1.5)" });
    ctx.shape(trackLayer, "line", { x1: ix0, y1: iy, x2: ix1, y2: iy, stroke: "var(--line-strong)", "stroke-width": 7, "stroke-linecap": "round" });
    const iHandle = ctx.handle(handleLayer, lerp(ix0, ix1, (state.iWrite + 1.5) / 3.0), iy, {
      color: "#dc2626",
      r: 12,
      hitR: 25,
      label: "Iw",
      pulse: true,
      attrs: { "aria-label": "Drag STT-MRAM write current" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - ix0) / (ix1 - ix0), 0, 1);
          state.iWrite = Math.round((-1.5 + t * 3.0) * 20) / 20;
          if (state.iWrite >= 1.0 && state.mz < 0) {
            state.mz = 1.0;
            ctx.sfx.win();
          } else if (state.iWrite <= -1.0 && state.mz > 0) {
            state.mz = -1.0;
            ctx.sfx.chime();
          }
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Write '0' (+1.2 Ic0)", () => {
        state.iWrite = 1.2;
        state.mz = 1.0;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Read (0.2 Ic0)", () => {
        state.iWrite = 0.2;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Write '1' (−1.2 Ic0)", () => {
        state.iWrite = -1.2;
        state.mz = -1.0;
        ctx.sfx.chime();
        render();
      }),
    ]);

    function render() {
      plotLayer.replaceChildren();
      moveHandle(iHandle, lerp(ix0, ix1, (state.iWrite + 1.5) / 3.0), iy);

      const isP = state.mz > 0;
      const rP = 2.0, rAP = 5.0; // kOhm => TMR = (5-2)/2 = 150%
      const rNow = isP ? rP : rAP;

      freeBox.setAttribute("fill", isP ? "#dcfce7" : "#fee2e2");
      freeBox.setAttribute("stroke", isP ? "#16a34a" : "#dc2626");
      freeTxt.setAttribute("fill", isP ? "#14532d" : "#7f1d1d");
      freeTxt.textContent = isP ? "Free → (P · Bit 0)" : "Free ← (AP · Bit 1)";

      const map = C.axes(
        ctx,
        plotLayer,
        { x: 332, y: 46, w: 268, h: 312 },
        { x: [-1.6, 1.6], y: [0, 6.5] },
        { xLabel: "I / Ic0", yLabel: "R_MTJ (kΩ)" },
      );

      // Hysteresis box loop
      ctx.shape(plotLayer, "path", {
        d: `M${map.toSvgX(-1.5)},${map.toSvgY(rAP)} L${map.toSvgX(1.0)},${map.toSvgY(rAP)} L${map.toSvgX(1.0)},${map.toSvgY(rP)} L${map.toSvgX(1.5)},${map.toSvgY(rP)} M${map.toSvgX(1.5)},${map.toSvgY(rP)} L${map.toSvgX(-1.0)},${map.toSvgY(rP)} L${map.toSvgX(-1.0)},${map.toSvgY(rAP)} L${map.toSvgX(-1.5)},${map.toSvgY(rAP)}`,
        fill: "none",
        stroke: "#0284c7",
        "stroke-width": 3,
      });
      ctx.shape(plotLayer, "circle", { cx: map.toSvgX(state.iWrite), cy: map.toSvgY(rNow), r: 8, fill: "#dc2626", stroke: "#ffffff", "stroke-width": 2.2 });

      ctx.status(
        `MTJ State: ${isP ? "Parallel (Bit 0 · 2.0 kΩ)" : "Anti-Parallel (Bit 1 · 5.0 kΩ)"} · TMR = 150%`,
        isP ? "good" : "warn",
      );
      addReadout(ctx, [
        ["MTJ State", isP ? "Parallel (P · Bit 0)" : "Anti-Parallel (AP · Bit 1)"],
        ["Resistance", `${rNow.toFixed(1)} kΩ`],
        ["TMR Ratio", "150% ((R_AP−R_P)/R_P)", "var(--sky)"],
        ["Write I / Ic0", state.iWrite.toFixed(2)],
      ]);
    }

    render();
  }

  // 7.5 Silicon Photonics Mach-Zehnder Modulator
  function mountPhotonicsMZM(ctx) {
    const svg = ctx.svg("Silicon photonics Mach-Zehnder modulator", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { vNorm: 0.35, pushPull: true }; // V / V_pi in [0, 2.0]
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    const vHandle = ctx.handle(handleLayer, 320, 180, {
      color: "#ec4899",
      r: 12,
      hitR: 25,
      label: "V",
      pulse: true,
      attrs: { "aria-label": "Drag MZM phase voltage" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          state.vNorm = clamp(map.toDataX(px), 0, 2.0);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: true, label: "Push-Pull (2× Δφ)" },
          { value: false, label: "Single Arm" },
        ],
        state.pushPull,
        (v) => {
          state.pushPull = v === true || v === "true";
          render();
        },
      ),
      ctx.btn("Quadrature (0.5 Vπ)", () => {
        state.vNorm = 0.5;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    function render() {
      layer.replaceChildren();

      // Top waveguide interferometer schematic
      panelBox(ctx, layer, 36, 24, 568, 114, { rx: 14, fill: "var(--cir-svg-panel)" });
      const mult = state.pushPull ? 1.0 : 0.5;
      const dPhi = Math.PI * state.vNorm * mult;
      const pOut = Math.pow(Math.cos(dPhi / 2), 2);

      ctx.shape(layer, "path", {
        d: "M 70 80 L 145 80 L 210 52 L 420 52 L 485 80 L 560 80 M 145 80 L 210 108 L 420 108 L 485 80",
        fill: "none",
        stroke: "#ec4899",
        "stroke-width": 4.5,
        "stroke-linejoin": "round",
      });
      ctx.shape(layer, "rect", { x: 255, y: 38, width: 120, height: 26, rx: 6, fill: "#ede9fe", stroke: "#7c3aed", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 315, y: 55, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#5b21b6", text: "+V/2 Phase Shifter" });
      if (state.pushPull) {
        ctx.shape(layer, "rect", { x: 255, y: 95, width: 120, height: 26, rx: 6, fill: "#e0f2fe", stroke: "#0284c7", "stroke-width": 1.8 });
        ctx.shape(layer, "text", { x: 315, y: 112, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#075985", text: "−V/2 Push-Pull" });
      }
      ctx.shape(layer, "circle", { cx: 560, cy: 80, r: 12, fill: `rgba(236, 72, 153, ${clamp(0.12 + pOut * 0.88, 0.12, 1)})`, stroke: "#be185d", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 88, y: 66, "font-size": 11, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "1550 nm" });

      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 152, w: 548, h: 214 },
        { x: [0, 2.05], y: [0, 1.1] },
        { xLabel: "Drive V / V_π", yLabel: "P_out / P_in" },
      );

      let pathD = "";
      for (let i = 0; i <= 100; i++) {
        const v = (i / 100) * 2.0;
        const p = Math.pow(Math.cos((Math.PI * v * mult) / 2), 2);
        pathD += `${i === 0 ? "M" : "L"}${map.toSvgX(v).toFixed(1)},${map.toSvgY(p).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: pathD, fill: "none", stroke: "#ec4899", "stroke-width": 3.4 });

      moveHandle(vHandle, map.toSvgX(state.vNorm), map.toSvgY(pOut));

      ctx.status(`MZM Drive = ${state.vNorm.toFixed(2)} V_π · Δφ = ${(dPhi / Math.PI).toFixed(2)}π · P_out = ${(pOut * 100).toFixed(1)}%`, "good");
      addReadout(ctx, [
        ["Drive V / V_π", state.vNorm.toFixed(2)],
        ["Phase Shift Δφ", `${(dPhi / Math.PI).toFixed(2)} π rad`],
        ["Transmission", `${(pOut * 100).toFixed(1)}%`, "var(--sky)"],
        ["Mode", state.pushPull ? "Push-Pull (Low V_π)" : "Single-Arm"],
      ]);
    }

    render();
  }

  // 7.6 Stochastic Resonance in Noisy Comparators (<canvas> + SVG handle)
  function mountStochasticResonance(ctx) {
    const { g2d, svg } = createCanvasStage(ctx, "Stochastic resonance SNR vs noise sigma");

    const state = { sigma: 0.35 }; // noise std in 0..1.1
    const sx0 = 56, sx1 = 276, sy = 362;
    panelBox(ctx, svg, 24, 326, 286, 56, { rx: 14, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "text", { x: sx0, y: 344, "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Thermal Noise σ (0.00 – 1.00 V)" });
    ctx.shape(svg, "line", { x1: sx0, y1: sy, x2: sx1, y2: sy, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });

    const sHandle = ctx.handle(svg, lerp(sx0, sx1, state.sigma), sy, {
      color: "#f59e0b",
      r: 12,
      hitR: 25,
      label: "σ",
      pulse: true,
      attrs: { "aria-label": "Drag comparator thermal noise sigma" },
      onDrag: {
        onMove(px) {
          state.sigma = Math.round(clamp((px - sx0) / (sx1 - sx0), 0, 1) * 100) / 100;
          drawSR();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Zero Noise (σ=0)", () => {
        state.sigma = 0;
        ctx.sfx.boing();
        drawSR();
      }),
      ctx.btn("Optimal SR (σ=0.35)", () => {
        state.sigma = 0.35;
        ctx.sfx.win();
        drawSR();
      }, { primary: true }),
      ctx.btn("Swamped (σ=0.95)", () => {
        state.sigma = 0.95;
        ctx.sfx.pop();
        drawSR();
      }),
    ]);

    // Deterministic PRNG noise array so SNR curve & waveform are crisp and jitter-free
    const N = 256;
    const gauss = Array.from({ length: N }, (_, i) => {
      const u1 = ((i * 73 + 19) % 251 + 1) / 252;
      const u2 = ((i * 137 + 43) % 251 + 1) / 252;
      return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    });

    function evalCorrelation(sig) {
      const thresh = 0.55;
      const amp = 0.35; // strictly sub-threshold!
      let corr = 0;
      const out = new Array(N);
      const inp = new Array(N);
      for (let i = 0; i < N; i++) {
        const s = amp * Math.sin((2 * Math.PI * 4 * i) / N);
        const x = s + sig * gauss[i];
        const y = x >= thresh ? 1 : 0;
        inp[i] = x;
        out[i] = y;
        corr += y * Math.sin((2 * Math.PI * 4 * i) / N);
      }
      return { inp, out, snrScore: clamp((corr / (N * 0.28)) * 100, 0, 100) };
    }

    function drawSR() {
      moveHandle(sHandle, lerp(sx0, sx1, state.sigma), sy);
      const res = evalCorrelation(state.sigma);

      g2d.fillStyle = "#090e1a";
      g2d.fillRect(0, 0, 640, 400);

      // Top panel: sub-threshold signal + noise crossing threshold
      g2d.fillStyle = "#cbd5e1";
      g2d.font = "700 12.5px system-ui, sans-serif";
      g2d.fillText("Sub-Threshold Signal (0.35 V) + Noise vs. Threshold (0.55 V)", 28, 28);

      g2d.strokeStyle = "#ef4444";
      g2d.setLineDash([5, 4]);
      g2d.beginPath();
      g2d.moveTo(32, 82);
      g2d.lineTo(608, 82);
      g2d.stroke();
      g2d.setLineDash([]);

      // Input + noise waveform
      g2d.strokeStyle = "#38bdf8";
      g2d.lineWidth = 1.8;
      g2d.beginPath();
      for (let i = 0; i < N; i++) {
        const x = 32 + (i / (N - 1)) * 576;
        const y = clamp(120 - res.inp[i] * 68, 36, 178);
        if (i === 0) g2d.moveTo(x, y);
        else g2d.lineTo(x, y);
      }
      g2d.stroke();

      // Output comparator pulses
      g2d.fillStyle = "rgba(74, 222, 128, 0.72)";
      for (let i = 0; i < N; i++) {
        if (res.out[i]) {
          g2d.fillRect(32 + (i / N) * 576, 184, 2.5, 22);
        }
      }

      // Bottom right: Bell-shaped Stochastic Resonance curve (SNR vs sigma)
      const bx0 = 338, bx1 = 602, by0 = 232, by1 = 368;
      g2d.strokeStyle = "#334155";
      g2d.lineWidth = 1.5;
      g2d.strokeRect(bx0, by0, bx1 - bx0, by1 - by0);
      g2d.fillStyle = "#cbd5e1";
      g2d.fillText("Stochastic Resonance Peak (SNR vs σ)", bx0 + 8, by0 + 18);

      g2d.strokeStyle = "#facc15";
      g2d.lineWidth = 3;
      g2d.beginPath();
      for (let k = 0; k <= 50; k++) {
        const sig = k / 50;
        const score = evalCorrelation(sig).snrScore;
        const px = bx0 + 12 + sig * (bx1 - bx0 - 24);
        const py = by1 - 12 - (score / 100) * (by1 - by0 - 38);
        if (k === 0) g2d.moveTo(px, py);
        else g2d.lineTo(px, py);
      }
      g2d.stroke();

      const curX = bx0 + 12 + state.sigma * (bx1 - bx0 - 24);
      const curY = by1 - 12 - (res.snrScore / 100) * (by1 - by0 - 38);
      g2d.fillStyle = "#f59e0b";
      g2d.beginPath();
      g2d.arc(curX, curY, 6, 0, Math.PI * 2);
      g2d.fill();

      ctx.status(
        state.sigma === 0 ? "Silent! Sub-threshold signal never trips comparator without noise." : `Noise σ = ${state.sigma.toFixed(2)} V · Recovery SNR = ${res.snrScore.toFixed(0)}%`,
        res.snrScore >= 45 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Noise Std σ", `${state.sigma.toFixed(2)} V`],
        ["Signal / Thresh", "0.35 V / 0.55 V"],
        ["Recovered SNR", `${res.snrScore.toFixed(1)}%`, res.snrScore >= 45 ? "var(--success)" : "var(--coral)"],
        ["Phenomenon", res.snrScore >= 45 ? "Stochastic Resonance ✓" : state.sigma === 0 ? "Dead Zone" : "Noise Swamped"],
      ]);
    }

    drawSR();
  }

  // 7.7 Quantum-Dot Readout RF Reflectometry
  function mountQuantumDotReflectometry(ctx) {
    const svg = ctx.svg("RF quantum-dot reflectometry tank readout", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { detuneMv: 0.0 }; // detuning epsilon in [-2.5, 2.5] mV
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    // Quantum capacitance Cq(eps) = Cq0 * sech^2(eps / (2 * tc)) shifts resonance fr and changes |Gamma|
    function cqShift(eps) {
      const tc = 0.45;
      const s = 1 / Math.cosh(clamp(eps / (2 * tc), -10, 10));
      return s * s; // 0..1
    }

    function gammaMagAtF(fMhz, eps) {
      const f0 = 320 - 4.5 * cqShift(eps); // MHz resonance dip
      const q = 45;
      const df = (fMhz - f0) / f0;
      const x = 2 * q * df;
      return Math.hypot(0.15, x) / Math.hypot(1.15, x);
    }

    const epsHandle = ctx.handle(handleLayer, 320, 180, {
      color: "#0284c7",
      r: 12,
      hitR: 25,
      label: "ε",
      pulse: true,
      attrs: { "aria-label": "Drag double-quantum-dot detuning" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          state.detuneMv = Math.round(clamp(map.toDataX(px), -2.5, 2.5) * 20) / 20;
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Blockaded (ε=−2mV)", () => {
        state.detuneMv = -2.0;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Charge Peak (ε=0)", () => {
        state.detuneMv = 0.0;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Blockaded (+2mV)", () => {
        state.detuneMv = 2.0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [-2.6, 2.6], y: [0, 1.05] },
        { xLabel: "Dot Detuning ε (mV)", yLabel: "|Γ| & C_q (norm)" },
      );

      let dCq = "", dGam = "";
      const fProbe = 320;
      for (let i = 0; i <= 100; i++) {
        const eps = lerp(-2.5, 2.5, i / 100);
        const cq = cqShift(eps);
        const gm = gammaMagAtF(fProbe, eps);
        const sx = map.toSvgX(eps);
        dCq += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${map.toSvgY(cq).toFixed(1)} `;
        dGam += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${map.toSvgY(gm).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: dCq, fill: "none", stroke: "#7c3aed", "stroke-width": 2.8, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "path", { d: dGam, fill: "none", stroke: "#0ea5e9", "stroke-width": 3.4 });

      const cqNow = cqShift(state.detuneMv);
      const gmNow = gammaMagAtF(fProbe, state.detuneMv);
      const frMhz = 320 - 4.5 * cqNow;
      moveHandle(epsHandle, map.toSvgX(state.detuneMv), map.toSvgY(gmNow));

      C.callout(ctx, layer, 455, 62, `f_r = ${frMhz.toFixed(2)} MHz · |Γ| = ${gmNow.toFixed(2)}`, { fontSize: 12, bg: "var(--cir-svg-panel)" });

      ctx.status(`ε = ${state.detuneMv.toFixed(2)} mV · C_q shifts f_r → ${frMhz.toFixed(2)} MHz · |Γ| = ${gmNow.toFixed(2)}`, cqNow > 0.5 ? "good" : "warn");
      addReadout(ctx, [
        ["Detuning ε", `${state.detuneMv.toFixed(2)} mV`],
        ["Quantum Cap C_q", `${(cqNow * 12).toFixed(2)} fF`, "var(--violet)"],
        ["Tank Freq f_r", `${frMhz.toFixed(2)} MHz`],
        ["RF Reflection |Γ|", gmNow.toFixed(3), "var(--sky)"],
      ]);
    }

    render();
  }

  // 7.8 Adiabatic Reversible Energy-Recovery Logic
  function mountAdiabaticReversibleLogic(ctx) {
    const svg = ctx.svg("Adiabatic reversible computing energy dissipation", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { tNorm: 8.0 }; // T / (RC) in 0.2..20
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    function eDissNorm(tOverRc) {
      // Exact exponential-ramp / linear-ramp energy ratio E_diss / (C*V^2):
      // Conventional step: 0.5; Adiabatic linear ramp of duration T: (2*RC/T)*(1 - ...)
      const u = Math.max(0.15, tOverRc);
      return clamp((2 / u) * (1 - (1 / u) * (1 - Math.exp(-u))), 0.02, 0.5);
    }

    const tHandle = ctx.handle(handleLayer, 320, 180, {
      color: "#16a34a",
      r: 12,
      hitR: 25,
      label: "T",
      pulse: true,
      attrs: { "aria-label": "Drag clock ramp time T/RC" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          state.tNorm = Math.round(clamp(map.toDataX(px), 0.2, 20) * 10) / 10;
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Abrupt Step (T=0.5 RC)", () => {
        state.tNorm = 0.5;
        ctx.sfx.boing();
        render();
      }),
      ctx.btn("Adiabatic (T=10 RC)", () => {
        state.tNorm = 10;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Ultra-Slow (T=18 RC)", () => {
        state.tNorm = 18;
        ctx.sfx.chime();
        render();
      }),
    ]);

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [0, 20.5], y: [0, 0.62] },
        { xLabel: "Clock Ramp Duration T / (R·C)", yLabel: "E_diss / (C·V²)" },
      );

      ctx.shape(layer, "line", { x1: map.rect.x, y1: map.toSvgY(0.5), x2: map.rect.x + map.rect.w, y2: map.toSvgY(0.5), stroke: "#ef4444", "stroke-width": 2, "stroke-dasharray": "6 5" });
      ctx.shape(layer, "text", { x: map.toSvgX(14), y: map.toSvgY(0.525), "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-coral)", text: "Conventional ½ C V² Floor" });

      let pathD = "";
      for (let i = 0; i <= 90; i++) {
        const t = 0.2 + (i / 90) * 19.8;
        pathD += `${i === 0 ? "M" : "L"}${map.toSvgX(t).toFixed(1)},${map.toSvgY(eDissNorm(t)).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: pathD, fill: "none", stroke: "#16a34a", "stroke-width": 3.4 });

      const eNow = eDissNorm(state.tNorm);
      const savedPct = (1 - eNow / 0.5) * 100;
      moveHandle(tHandle, map.toSvgX(state.tNorm), map.toSvgY(eNow));

      C.callout(ctx, layer, 450, 128, `Energy Saved: ${savedPct.toFixed(0)}% vs ½CV²`, { fontSize: 12, bg: "var(--cir-svg-panel)" });

      ctx.status(`T = ${state.tNorm.toFixed(1)} RC · E_diss = ${eNow.toFixed(3)} CV² (${savedPct.toFixed(0)}% recovered!)`, savedPct >= 60 ? "good" : "warn");
      addReadout(ctx, [
        ["Ramp Time T / RC", `${state.tNorm.toFixed(1)}×`],
        ["Dissipated Heat", `${eNow.toFixed(3)} C·V²`, savedPct >= 60 ? "var(--success)" : "var(--coral)"],
        ["Conventional CMOS", "0.500 C·V²"],
        ["Energy Recovered", `${savedPct.toFixed(1)}%`],
      ]);
    }

    render();
  }

  const U7_CHAPTERS = [
    {
      id: "memristor-hysteresis",
      tier: "phd",
      icon: "♾️",
      title: "Memristor Pinched Loop",
      prompt: "Sweep frequency and voltage amplitude to trace the pinched I–V hysteresis bow-tie!",
      speech: {
        en: "Change frequency to watch the memristor's pinched bow-tie loop expand at slow speeds and collapse toward a linear resistor at high speeds.",
        fr: "Fais varier la fréquence pour voir la boucle pincée du memristor s'élargir à basse fréquence.",
        zh: "改变激励频率，观察忆阻器紧缩磁滞回线在低频张开、高频退化为线性电阻的特性。",
        yue: "改變頻率，睇下憶阻器緊縮磁滯迴線點樣喺低頻打開、喺高頻收窄成直線電阻。",
      },
      biggerIdea: {
        summary: "Leon Chua's fourth fundamental passive element links flux and charge! Current moves oxygen vacancies inside a TiO₂ nanolayer, changing resistance—so v(t)=0 always implies i(t)=0 (pinched at origin).",
        formula: "v(t) = R(w)·i(t)   ·   dw/dt = μ_v (R_on / D) i(t) · f(w)",
        note: "Try 0.6 Hz vs 6.0 Hz: ions can't keep up with fast AC, shrinking the memory loop!",
      },
      mount: (ctx) => mountMemristorHysteresis(wrapCtx(ctx)),
    },
    {
      id: "josephson-rsj-flux",
      tier: "phd",
      icon: "❄️",
      title: "Josephson RSJ Junction",
      prompt: "Push bias current past I_c to snap from 0 V supercurrent onto Shapiro voltage steps!",
      speech: {
        en: "Drag bias current past critical current Ic to switch from zero-voltage supercurrent into phase-slipping voltage, or turn on RF Shapiro steps.",
        fr: "Dépasse le courant critique Ic pour passer du supercourant à tension nulle aux marches de Shapiro.",
        zh: "把偏置电流推过临界电流 Ic，观察超导约瑟夫森结从零电压超导态跃迁到夏皮罗电压台阶。",
        yue: "將偏置電流推過臨界電流 Ic，睇下超導約瑟夫森結由零電壓超導態跳去夏皮羅台階。",
      },
      biggerIdea: {
        summary: "Two superconductors separated by a 1 nm oxide barrier carry Cooper pairs at strictly V = 0 up to I_c! Past I_c, quantum phase φ slips at 483.6 GHz per millivolt—powering SQUIDs and superconducting qubits.",
        formula: "I = I_c sin(φ) + (ℏ / 2eR) dφ/dt   ·   V = R √(I² − I_c²)",
        note: "Toggle RF Shapiro to lock quantized voltage steps used as international volt standards!",
      },
      mount: (ctx) => mountJosephsonRSJ(wrapCtx(ctx)),
    },
    {
      id: "coulomb-blockade-set",
      tier: "phd",
      icon: "💎",
      title: "SET Coulomb Diamonds",
      prompt: "Drag (V_G, V_DS) inside a Coulomb blockade diamond where single electrons freeze!",
      speech: {
        en: "Move gate and drain bias inside the dark diamond zones where electrostatic charging energy locks an exact integer number of electrons onto the island.",
        fr: "Place la polarisation dans les losanges sombres où le blocage de Coulomb fige un nombre entier d'électrons.",
        zh: "在栅压与漏压平面拖动工作点进入黑色库仑菱形区，单个电子被静电能锁定无法隧穿。",
        yue: "喺柵壓同漏壓平面拖動工作點入去黑色庫侖鑽石區，單粒電子畀靜電能鎖死唔可以穿隧。",
      },
      biggerIdea: {
        summary: "When a metallic island is attofarad-tiny, adding one extra electron costs charging energy E_C = e²/(2C_Σ) >> k_B T. Inside the diamond, current stops cold; at degeneracy vertices, electrons tunnel one-by-one!",
        formula: "E_C = e² / (2 C_Σ) >> k_B T   ·   Δn_g = C_g ΔV_G / e = 1",
        note: "Single-electron transistors are the world's most sensitive electrometers (< 10⁻⁵ e/√Hz).",
      },
      mount: (ctx) => mountCoulombBlockadeSET(wrapCtx(ctx)),
    },
    {
      id: "stt-mram-spintronics",
      tier: "phd",
      icon: "🧲",
      title: "STT-MRAM Spin Torque",
      prompt: "Pulse write current past I_c0 to flip the MTJ free layer between P and AP resistance!",
      speech: {
        en: "Push spin-polarized current past the critical threshold to flip the magnetic free layer and store a non-volatile bit.",
        fr: "Fais passer le courant polarisé en spin au-delà du seuil pour basculer la couche magnétique libre.",
        zh: "把自旋极化写电流推过临界阈值，翻转自由磁层方向实现非易失磁阻存储。",
        yue: "將自旋極化寫電流推過臨界閾值，翻轉自由磁層方向嚟儲存非揮發性位元。",
      },
      biggerIdea: {
        summary: "An STT-MRAM cell sandwiches a 1 nm MgO barrier between a pinned magnet and a switchable free magnet. Spin-polarized electrons transfer angular momentum directly to flip the bit—surviving power-off for 10+ years!",
        formula: "TMR = (R_AP − R_P) / R_P   ·   I_c0 ∝ α · M_s · V_vol",
        note: "Notice the clean hysteresis loop: dropping current back to 0.2 Ic0 reads the bit nondestructively!",
      },
      mount: (ctx) => mountSTTMRAMSpintronics(wrapCtx(ctx)),
    },
    {
      id: "photonics-mzm",
      tier: "phd",
      icon: "🌈",
      title: "Silicon Photonics MZM",
      prompt: "Drag phase-shifter drive voltage V_π to modulate laser interference at 50 Gbps!",
      speech: {
        en: "Shift optical phase along one or both silicon waveguides to switch laser light from bright constructive output to dark cancellation.",
        fr: "Décale la phase optique dans les guides d'ondes en silicium pour moduler la lumière laser.",
        zh: "调节硅光波导调制臂上的电压改变光程相位差，通过相长与相消干涉实现高速光调制。",
        yue: "調節矽光波導調制臂上面嘅電壓改變相位差，利用相長同相消干涉控制激光輸出。",
      },
      biggerIdea: {
        summary: "Inside AI data centers, copper runs out of reach—so silicon chips split 1550 nm laser light into two waveguide arms! Shifting one arm by π radians causes destructive interference (zero light out).",
        formula: "P_out / P_in = cos²(π · V / (2 V_π))",
        note: "Push-pull driving applies +V/2 and −V/2 to opposite arms, cutting the required drive voltage V_π in half!",
      },
      mount: (ctx) => mountPhotonicsMZM(wrapCtx(ctx)),
    },
    {
      id: "stochastic-resonance",
      tier: "phd",
      icon: "🎲",
      title: "Stochastic Resonance",
      prompt: "Add just enough thermal noise σ to lift a sub-threshold signal over the comparator!",
      speech: {
        en: "Add an optimal pinch of random noise so a faint sub-threshold wave peaks above the detector threshold.",
        fr: "Ajoute une dose optimale de bruit aléatoire pour révéler un signal faible sous le seuil du comparateur.",
        zh: "向低于阈值的微弱信号注入适量随机噪声，见证输出信噪比在最佳噪声处出现随机共振峰值。",
        yue: "向低過閾值嘅微弱訊號加入啱啱好嘅隨機雜訊，睇住輸出信噪比喺最佳雜訊度升到頂峰。",
      },
      biggerIdea: {
        summary: "Normally engineers fight noise—yet in nonlinear threshold systems, zero noise leaves a faint 0.35 V wave completely invisible below a 0.55 V trip point! Optimal noise σ_opt ≈ 0.35 V lifts the peaks cleanly across.",
        formula: "SNR(σ) peaks at σ_opt > 0  (Stochastic Resonance)",
        note: "Biological sensory neurons and dithered ADCs both exploit this exact physics!",
      },
      mount: (ctx) => mountStochasticResonance(wrapCtx(ctx)),
    },
    {
      id: "quantum-dot-reflectometry",
      tier: "phd",
      icon: "📡",
      title: "RF Quantum-Dot Readout",
      prompt: "Tune dot detuning ε so quantum capacitance C_q shifts tank resonance and flips |Γ|!",
      speech: {
        en: "Sweep double-quantum-dot detuning across zero to see single-electron tunneling add quantum capacitance and shift the RF tank reflection.",
        fr: "Fais varier le désaccord du point quantique pour observer le décalage de résonance RF dû à la capacité quantique.",
        zh: "调节双量子点失谐电压，观察单电子隧穿产生的量子电容如何拉偏谐振槽路并改变射频反射系数。",
        yue: "調節雙量子點失諧電壓，睇下單電子穿隧產生嘅量子電容點樣拉偏諧振頻率同反射係數。",
      },
      biggerIdea: {
        summary: "Reading a spin qubit in microseconds requires RF reflectometry: an LC tank at 320 MHz reflects a radio tone off the quantum dot. Near ε = 0, coherent charge tunneling adds parametric capacitance C_q!",
        formula: "f_r(ε) = 1 / (2π √(L(C_p + C_q(ε)))),   C_q ∝ sech²(ε / 2t_c)",
        note: "Because spin-blocked and unblocked states have different C_q, a single RF pulse reads out the qubit!",
      },
      mount: (ctx) => mountQuantumDotReflectometry(wrapCtx(ctx)),
    },
    {
      id: "adiabatic-reversible-logic",
      tier: "phd",
      icon: "♻️",
      title: "Adiabatic Energy Recovery",
      prompt: "Stretch clock ramp T >> RC to beat the ½ C V² switching floor via charge recovery!",
      speech: {
        en: "Slow down the trapezoidal power-clock ramp so charges return gently to the supply instead of burning half C V squared as heat.",
        fr: "Ralentis la rampe d'horloge adiabatique pour récupérer l'énergie capacitive au lieu de la dissiper.",
        zh: "把梯形电源时钟上升时间拉长到远大于 RC，让电容上的电荷平稳回收，打破二分之一 CV 平方功耗下限。",
        yue: "拉長電源時鐘斜坡時間遠大過 RC，將電容電荷溫柔回收，打破傳統二分一 CV 平方功耗極限。",
      },
      biggerIdea: {
        summary: "Conventional CMOS slams a capacitor straight from 0 to V_DD, inevitably burning ½ C V² in the pull-up channel! Ramping the clock gently over T >> RC keeps I = C·V/T tiny, slashing I²RT heat toward zero.",
        formula: "E_diss ≈ (2 R C / T) · C V²  →  0 as T / RC → ∞",
        note: "Combined with logically reversible gates, adiabatic circuits approach the Landauer thermodynamic limit.",
      },
      mount: (ctx) => mountAdiabaticReversibleLogic(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("circuits", "u7-phd-quantum-frontiers", U7_CHAPTERS);
})();
