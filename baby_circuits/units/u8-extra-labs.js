/* Unit 8 · Real-World Engineering & Challenge Labs (Extra Material, 3–6 to PhD, 9 chapters) */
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
    makeClickable,
    moveHandle,
    rafLoop,
    drawBulb,
  } = H;

  // 8.1 NFC Wireless Tap Power (3-6, isExtra)
  function mountNFCWirelessPower(ctx) {
    const svg = ctx.svg("NFC wireless inductive power transfer", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { bx: 320, by: 132, phase: 0 }; // phone coil fixed at (320, 290)
    panelBox(ctx, svg, 22, 22, 596, 356, { rx: 22 });

    // Phone transmitter pad at bottom center (320, 290)
    ctx.shape(svg, "rect", { x: 200, y: 266, width: 240, height: 84, rx: 18, fill: "#1e293b", stroke: "#475569", "stroke-width": 2.5 });
    for (let r = 1; r <= 3; r++) {
      ctx.shape(svg, "ellipse", { cx: 320, cy: 296, rx: 35 + r * 14, ry: 10 + r * 4, fill: "none", stroke: "#38bdf8", "stroke-width": 2 });
    }
    ctx.shape(svg, "text", { x: 320, y: 336, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "13.56 MHz Phone Coil" });

    // Magnetic flux field rings
    const fluxRings = [0, 1, 2].map(() =>
      ctx.shape(svg, "ellipse", { cx: 320, cy: 250, rx: 56, ry: 18, fill: "none", stroke: "#38bdf8", "stroke-width": 2.2, opacity: 0.5 }),
    );

    // Draggable NFC Badge
    const badgeG = ctx.shape(svg, "g", {});
    ctx.shape(badgeG, "line", { x1: 0, y1: -62, x2: 0, y2: -44, stroke: "#0284c7", "stroke-width": 3 });
    const badgeCard = ctx.shape(badgeG, "rect", { x: -80, y: -44, width: 160, height: 88, rx: 16, fill: "var(--cir-svg-panel)", stroke: "#0284c7", "stroke-width": 2.6 });
    const badgeLed = drawBulb(ctx, badgeG, 36, 4, 0, "");
    ctx.shape(badgeG, "text", { x: -34, y: 6, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--cir-svg-ink)", text: "NFC Tag" });

    const dragHandle = ctx.handle(svg, state.bx, state.by - 62, {
      color: "#0284c7",
      r: 14,
      hitR: 28,
      label: "📱",
      pulse: true,
      attrs: { "aria-label": "Drag NFC tag closer to phone pad" },
      onDrag: {
        onMove(px, py) {
          state.bx = clamp(px, 120, 520);
          state.by = clamp(py + 62, 102, 224);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Tap Close (100%)", () => {
        state.bx = 320;
        state.by = 215;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Move Far Away", () => {
        state.bx = 320;
        state.by = 104;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function couplingK() {
      const dx = Math.abs(state.bx - 320) / 140;
      const dy = Math.max(0, 232 - state.by) / 135;
      return clamp(Math.exp(-(dx * dx * 2.2 + dy * dy * 1.9)), 0.02, 0.98);
    }

    let wasLit = false;
    function render() {
      badgeG.setAttribute("transform", `translate(${state.bx.toFixed(1)} ${state.by.toFixed(1)})`);
      moveHandle(dragHandle, state.bx, state.by - 62);

      const k = couplingK();
      const vRx = 5.0 * k;
      const lit = vRx >= 2.2;
      const bright = lit ? clamp((vRx - 1.5) / 3.5, 0.2, 1.15) : 0;

      badgeLed.halo.setAttribute("opacity", lit ? (bright * 0.45).toFixed(2) : "0");
      badgeLed.rays.setAttribute("opacity", lit ? clamp(bright, 0.2, 1).toFixed(2) : "0");
      badgeLed.glass.setAttribute("fill", lit ? "#fde047" : "var(--cir-svg-panel)");
      badgeCard.setAttribute("stroke", lit ? "#16a34a" : "#0284c7");

      if (lit && !wasLit) ctx.sfx.win();
      wasLit = lit;

      ctx.status(
        lit ? `📱 Wireless Power ON! Coupling k = ${k.toFixed(2)} · Badge lit!` : `Move badge closer & centered! (k = ${k.toFixed(2)})`,
        lit ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Coupling k", k.toFixed(2), lit ? "var(--success)" : undefined],
        ["Induced V_2", `${vRx.toFixed(2)} V`],
        ["Badge LED", lit ? "Glowing Wirelessly ✓" : "Too Far"],
        ["Carrier", "13.56 MHz RF"],
      ]);
    }

    rafLoop(ctx, (dt) => {
      state.phase = (state.phase + dt * 1.4) % 1;
      fluxRings.forEach((r, idx) => {
        const u = (state.phase + idx / 3) % 1;
        r.setAttribute("cy", (275 - u * 115).toFixed(1));
        r.setAttribute("rx", (46 + u * 44).toFixed(1));
        r.setAttribute("opacity", ((1 - u) * 0.75).toFixed(2));
      });
    });

    render();
  }

  // 8.2 Guitar Fuzz Diode Clipper + Bode EQ (7-12, isExtra)
  function mountGuitarFuzzClipper(ctx) {
    const svg = ctx.svg("Guitar fuzz diode clipper and Bode tone EQ", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { gain: 3.5, diode: "silicon", toneCut: false };
    const gx0 = 70, gx1 = 275, gy = 338;
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    // Top scope: Clean vs Fuzz Clipped guitar wave
    const wx0 = 56, wx1 = 588, wyMid = 128;
    ctx.shape(svg, "rect", { x: 36, y: 34, width: 568, height: 180, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "Guitar Waveform: Clean (dashed cyan) vs. Fuzz Clipped (gold)" });
    ctx.shape(svg, "line", { x1: wx0, y1: wyMid, x2: wx1, y2: wyMid, stroke: "#334155", "stroke-width": 1.4 });
    const cleanPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 1.8, "stroke-dasharray": "4 4", opacity: 0.7 });
    const fuzzPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#facc15", "stroke-width": 3.2 });

    // Bottom-right: Bode EQ curve
    const eqLayer = ctx.shape(svg, "g", {});

    ctx.shape(svg, "text", { x: gx0, y: 316, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Overdrive Gain (1× – 10×)" });
    ctx.shape(svg, "line", { x1: gx0, y1: gy, x2: gx1, y2: gy, stroke: "var(--line-strong)", "stroke-width": 7, "stroke-linecap": "round" });
    const gHandle = ctx.handle(svg, lerp(gx0, gx1, (state.gain - 1) / 9), gy, {
      color: "#d97706",
      r: 12,
      hitR: 25,
      label: "⚡",
      pulse: true,
      attrs: { "aria-label": "Drag fuzz overdrive gain" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - gx0) / (gx1 - gx0), 0, 1);
          state.gain = Math.round((1 + t * 9) * 10) / 10;
          render();
        },
      },
    });

    const btnTone = ctx.btn("Tone EQ: Bright", () => {
      state.toneCut = !state.toneCut;
      ctx.sfx.pop();
      render();
    });
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "silicon", label: "Silicon (±0.7V)" },
          { value: "led", label: "LED (±1.8V)" },
          { value: "clean", label: "Bypass" },
        ],
        state.diode,
        (v) => {
          state.diode = v;
          render();
        },
      ),
      btnTone,
    ]);

    function render() {
      eqLayer.replaceChildren();
      moveHandle(gHandle, lerp(gx0, gx1, (state.gain - 1) / 9), gy);
      btnTone.textContent = "Tone EQ: " + (state.toneCut ? "Warm Cut" : "Bright");

      const clipV = state.diode === "silicon" ? 0.7 : state.diode === "led" ? 1.8 : 99;
      let dC = "", dF = "";
      let clippedSamples = 0;
      for (let i = 0; i <= 120; i++) {
        const u = i / 120;
        const raw = 0.5 * Math.sin(u * Math.PI * 4) + 0.15 * Math.sin(u * Math.PI * 8);
        const boosted = state.gain * raw;
        const out = state.diode === "clean" ? clamp(boosted, -2.5, 2.5) : clipV * Math.tanh(boosted / clipV);
        if (Math.abs(boosted) > clipV) clippedSamples++;
        const sx = wx0 + u * (wx1 - wx0);
        dC += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${(wyMid - raw * 48).toFixed(1)} `;
        dF += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${(wyMid - clamp(out, -2.2, 2.2) * 28).toFixed(1)} `;
      }
      cleanPath.setAttribute("d", dC);
      fuzzPath.setAttribute("d", dF);

      // Bode EQ mini-plot
      const map = C.axes(
        ctx,
        eqLayer,
        { x: 332, y: 226, w: 272, h: 134 },
        { x: [2, 4.3], y: [-18, 3] },
        { xLabel: "log₁₀(f Hz)", yLabel: "EQ dB" },
      );
      const fc = state.toneCut ? 900 : 6000;
      let dEq = "";
      for (let i = 0; i <= 50; i++) {
        const lf = lerp(2, 4.3, i / 50);
        const f = Math.pow(10, lf);
        const db = -10 * Math.log10(1 + (f / fc) * (f / fc));
        dEq += `${i === 0 ? "M" : "L"}${map.toSvgX(lf).toFixed(1)},${map.clampSvgY(map.toSvgY(db)).toFixed(1)} `;
      }
      ctx.shape(eqLayer, "path", { d: dEq, fill: "none", stroke: "#16a34a", "stroke-width": 3 });

      const thdEst = state.diode === "clean" ? 0.5 : clamp((clippedSamples / 121) * 45, 2, 42);
      ctx.status(`Gain ${state.gain.toFixed(1)}× · ${state.diode.toUpperCase()} Clipper · Harmonic THD ≈ ${thdEst.toFixed(0)}%`, "good");
      addReadout(ctx, [
        ["Drive Gain", `${state.gain.toFixed(1)}×`],
        ["Clipper", state.diode === "clean" ? "Clean Bypass" : `±${clipV} V`],
        ["Harmonic Fuzz", `${thdEst.toFixed(0)}% THD`, "var(--sky)"],
        ["Tone Cutoff", `${fc} Hz`],
      ]);
    }

    render();
  }

  // 8.3 Defibrillator RC Discharge Pulse (hs, isExtra)
  function mountDefibrillatorRCPulse(ctx) {
    const svg = ctx.svg("Defibrillator 200 J RC discharge pulse", "0 0 640 400");
    ctx.stage.append(svg);

    const Cdefib = 100e-6; // 100 uF
    const state = { vCharge: 2000, rChest: 50, pulseT: 99, pulsing: false };
    const rx0 = 70, rx1 = 275, ry = 338;
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    // Scope plot
    const gx0 = 330, gx1 = 588, gyMid = 215;
    ctx.shape(svg, "rect", { x: 306, y: 38, width: 298, height: 322, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 455, y: 62, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "Biphasic RC Pulse V(t) across Chest" });
    ctx.shape(svg, "line", { x1: gx0, y1: gyMid, x2: gx1, y2: gyMid, stroke: "#334155", "stroke-width": 1.5 });
    const pulsePath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#4ade80", "stroke-width": 3.4 });
    const progressDot = ctx.shape(svg, "circle", { cx: gx0, cy: gyMid, r: 6, fill: "#facc15" });

    // Left bank gauge
    panelBox(ctx, svg, 34, 38, 256, 258, { rx: 16, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "text", { x: 162, y: 66, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--cir-svg-ink)", text: "100 µF HV Capacitor Bank" });
    ctx.shape(svg, "rect", { x: 96, y: 92, width: 132, height: 146, rx: 12, fill: "var(--cir-svg-panel-alt)", stroke: "var(--cir-svg-panel-stroke)", "stroke-width": 2 });
    const bankFill = ctx.shape(svg, "rect", { x: 98, y: 94, width: 128, height: 142, rx: 10, fill: "rgba(34, 197, 94, 0.38)" });
    const bankTxt = ctx.shape(svg, "text", { x: 162, y: 170, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--cir-svg-ink)", text: "200 J" });

    ctx.shape(svg, "text", { x: rx0, y: 318, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Chest Impedance (35 – 120 Ω)" });
    ctx.shape(svg, "line", { x1: rx0, y1: ry, x2: rx1, y2: ry, stroke: "var(--line-strong)", "stroke-width": 7, "stroke-linecap": "round" });
    const rHandle = ctx.handle(svg, lerp(rx0, rx1, (state.rChest - 35) / 85), ry, {
      color: "#0284c7",
      r: 12,
      hitR: 25,
      label: "R",
      pulse: true,
      attrs: { "aria-label": "Drag chest impedance" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - rx0) / (rx1 - rx0), 0, 1);
          state.rChest = Math.round(35 + t * 85);
          renderCurve();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("⚡ Deliver Pulse", () => {
        state.pulseT = 0;
        state.pulsing = true;
        ctx.sfx.chime();
      }, { primary: true }),
      ctx.chipGroup([1500, 2000, 2500].map((v) => ({ value: v, label: `${Math.round(0.5 * Cdefib * v * v)} J` })), state.vCharge, (v) => {
        state.vCharge = Number(v);
        renderCurve();
      }),
    ]);

    function renderCurve() {
      moveHandle(rHandle, lerp(rx0, rx1, (state.rChest - 35) / 85), ry);
      const tauMs = state.rChest * Cdefib * 1000;
      const energy = 0.5 * Cdefib * state.vCharge * state.vCharge;
      const iPeak = state.vCharge / state.rChest;

      bankTxt.textContent = `${energy.toFixed(0)} J`;
      const fillH = clamp((energy / 320) * 140, 20, 140);
      bankFill.setAttribute("y", (236 - fillH).toFixed(1));
      bankFill.setAttribute("height", fillH.toFixed(1));

      let d = "";
      const tMaxMs = 20;
      for (let i = 0; i <= 100; i++) {
        const tMs = (i / 100) * tMaxMs;
        // Biphasic truncated exponential: positive 0..10ms, inverted 10..16ms
        let v = 0;
        if (tMs <= 10) v = state.vCharge * Math.exp(-tMs / tauMs);
        else if (tMs <= 16) v = -0.65 * state.vCharge * Math.exp(-(tMs - 10) / tauMs) * Math.exp(-10 / tauMs);
        const x = gx0 + (tMs / tMaxMs) * (gx1 - gx0);
        const y = gyMid - (v / 2600) * 115;
        d += `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)} `;
      }
      pulsePath.setAttribute("d", d);

      ctx.status(`E = ${energy.toFixed(0)} J · τ = ${tauMs.toFixed(1)} ms · Peak I = ${iPeak.toFixed(1)} A`, "good");
      addReadout(ctx, [
        ["Stored Energy ½CV²", `${energy.toFixed(0)} J`, "var(--success)"],
        ["Chest Impedance", `${state.rChest} Ω`],
        ["Time Constant τ", `${tauMs.toFixed(2)} ms`],
        ["Peak Current", `${iPeak.toFixed(1)} A`],
      ]);
    }

    rafLoop(ctx, (dt) => {
      if (state.pulsing) {
        state.pulseT += dt * 1.2;
        if (state.pulseT >= 1) {
          state.pulsing = false;
          state.pulseT = 0;
        }
        const tMs = state.pulseT * 20;
        const tauMs = state.rChest * Cdefib * 1000;
        let v = 0;
        if (tMs <= 10) v = state.vCharge * Math.exp(-tMs / tauMs);
        else if (tMs <= 16) v = -0.65 * state.vCharge * Math.exp(-(tMs - 10) / tauMs) * Math.exp(-10 / tauMs);
        progressDot.setAttribute("cx", (gx0 + state.pulseT * (gx1 - gx0)).toFixed(1));
        progressDot.setAttribute("cy", (gyMid - (v / 2600) * 115).toFixed(1));
      }
    });

    renderCurve();
  }

  // 8.4 Tesla Coil Coupled-Resonator Q (hs, isExtra)
  function mountTeslaCoilQ(ctx) {
    const svg = ctx.svg("Tesla coil coupled LC resonance", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { f1Khz: 210, qFactor: 40 }; // f2 fixed at 250 kHz
    const f2 = 250;
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    function secVoltageKv(f1) {
      const df = (f1 - f2) / f2;
      return clamp(120 / Math.hypot(1, 2 * state.qFactor * 0.35 * df), 8, 120);
    }

    const fHandle = ctx.handle(handleLayer, 320, 180, {
      color: "#7c3aed",
      r: 12,
      hitR: 25,
      label: "f₁",
      pulse: true,
      attrs: { "aria-label": "Drag primary coil frequency f1" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          state.f1Khz = Math.round(clamp(map.toDataX(px), 150, 350));
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Tune f₁ = f₂ (250 kHz)", () => {
        state.f1Khz = 250;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.chipGroup([20, 40, 80].map((q) => ({ value: q, label: `Q=${q}` })), state.qFactor, (v) => {
        state.qFactor = Number(v);
        render();
      }),
    ]);

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [145, 355], y: [0, 135] },
        { xLabel: "Primary Tank f₁ (kHz)", yLabel: "Secondary Toroid (kV)" },
      );

      let pathD = "";
      for (let i = 0; i <= 100; i++) {
        const f = lerp(150, 350, i / 100);
        pathD += `${i === 0 ? "M" : "L"}${map.toSvgX(f).toFixed(1)},${map.toSvgY(secVoltageKv(f)).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: pathD, fill: "none", stroke: "#7c3aed", "stroke-width": 3.4 });

      const vKv = secVoltageKv(state.f1Khz);
      moveHandle(fHandle, map.toSvgX(state.f1Khz), map.toSvgY(vKv));

      const arc = vKv >= 90;
      C.callout(ctx, layer, 455, 62, arc ? `⚡ ${vKv.toFixed(0)} kV Corona Breakout!` : `f₁=${state.f1Khz} kHz · ${vKv.toFixed(0)} kV`, { fontSize: 12, bg: "var(--cir-svg-panel)" });

      ctx.status(arc ? `🌩️ Resonant Match! ${vKv.toFixed(0)} kV sparks leaping from toroid!` : `Detuned: f₁=${state.f1Khz} vs f₂=250 kHz → ${vKv.toFixed(0)} kV`, arc ? "good" : "warn");
      addReadout(ctx, [
        ["Primary f₁", `${state.f1Khz} kHz`],
        ["Secondary f₂", "250 kHz"],
        ["Q-Factor", String(state.qFactor)],
        ["Peak Output", `${vKv.toFixed(1)} kV`, arc ? "var(--violet)" : undefined],
      ]);
    }

    render();
  }

  // 8.5 Solar MPPT Perturb & Observe Tracker (ug, isExtra)
  function mountSolarMPPTTracker(ctx) {
    const svg = ctx.svg("Solar panel P-V curve and MPPT tracker", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { vOp: 10.0, sun: 1.0 }; // V in 0..22 V
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    function pvPower(v, sun) {
      const voc = 21.5;
      const isc = 5.5 * sun;
      if (v <= 0 || v >= voc) return 0;
      const i = isc * (1 - Math.exp((v - voc) / 1.8));
      return Math.max(0, v * i);
    }

    function findMpp(sun) {
      let bestV = 17, bestP = 0;
      for (let v = 1; v < 21.5; v += 0.1) {
        const p = pvPower(v, sun);
        if (p > bestP) {
          bestP = p;
          bestV = v;
        }
      }
      return { bestV, bestP };
    }

    const vHandle = ctx.handle(handleLayer, 320, 180, {
      color: "#f59e0b",
      r: 12,
      hitR: 25,
      label: "V",
      pulse: true,
      attrs: { "aria-label": "Drag solar operating voltage" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          state.vOp = Math.round(clamp(map.toDataX(px), 0.5, 21.2) * 10) / 10;
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Step P&O MPPT", () => {
        const { bestV } = findMpp(state.sun);
        state.vOp = Math.round((state.vOp + clamp(bestV - state.vOp, -2.2, 2.2)) * 10) / 10;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.chipGroup(
        [
          { value: 1.0, label: "☀️ 1000 W/m²" },
          { value: 0.6, label: "⛅ 600 W/m²" },
        ],
        state.sun,
        (v) => {
          state.sun = Number(v);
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
        { x: [0, 22.5], y: [0, 105] },
        { xLabel: "Panel Voltage V (V)", yLabel: "Power P (W)" },
      );

      let pathD = "";
      for (let i = 0; i <= 100; i++) {
        const v = (i / 100) * 21.5;
        pathD += `${i === 0 ? "M" : "L"}${map.toSvgX(v).toFixed(1)},${map.toSvgY(pvPower(v, state.sun)).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: pathD, fill: "none", stroke: "#f59e0b", "stroke-width": 3.4 });

      const { bestV, bestP } = findMpp(state.sun);
      ctx.shape(layer, "circle", { cx: map.toSvgX(bestV), cy: map.toSvgY(bestP), r: 6, fill: "#16a34a" });

      const pNow = pvPower(state.vOp, state.sun);
      moveHandle(vHandle, map.toSvgX(state.vOp), map.toSvgY(pNow));
      const pct = (pNow / bestP) * 100;

      ctx.status(
        pct >= 97 ? `☀️ MPPT Locked! ${pNow.toFixed(1)} W (${pct.toFixed(0)}% of peak)` : `V = ${state.vOp.toFixed(1)} V · P = ${pNow.toFixed(1)} W (Peak ${bestP.toFixed(1)} W @ ${bestV.toFixed(1)} V)`,
        pct >= 97 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Panel Voltage", `${state.vOp.toFixed(1)} V`],
        ["Harvested Power", `${pNow.toFixed(1)} W`, pct >= 97 ? "var(--success)" : undefined],
        ["Peak MPP", `${bestP.toFixed(1)} W @ ${bestV.toFixed(1)} V`],
        ["Tracking Eff.", `${pct.toFixed(1)}%`],
      ]);
    }

    render();
  }

  // 8.6 Challenge Lab: Balance Wheatstone Strain Gauge to < 0.1 mV (ug, isExtra)
  function mountStrainGaugeChallenge(ctx) {
    const svg = ctx.svg("Challenge Lab balance Wheatstone strain gauge", "0 0 640 400");
    ctx.stage.append(svg);

    // Bridge: Vs = 5.0 V; R1 = 120, R2 = 120, R3_strain = 120 + strainDelta, R4_trim = coarse + fine
    const state = { strain: 1.85, coarse: 120, fine: 0.0 };
    const cx0 = 60, cx1 = 270, cyCoarse = 304, cyFine = 352;
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    // Diamond bridge graphic
    ctx.shape(svg, "polygon", { points: "440,56 575,165 440,274 305,165", fill: "none", stroke: "#d97706", "stroke-width": 5, "stroke-linejoin": "round" });
    ctx.shape(svg, "line", { x1: 305, y1: 165, x2: 575, y2: 165, stroke: "#0284c7", "stroke-width": 3.5 });
    ctx.shape(svg, "text", { x: 440, y: 44, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--cir-svg-coral)", text: "+5.000 V" });
    ctx.shape(svg, "text", { x: 440, y: 294, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-muted)", text: "GND" });

    // Meter badge in center of diamond
    const meterRect = ctx.shape(svg, "rect", { x: 382, y: 144, width: 116, height: 42, rx: 12, fill: "var(--cir-svg-panel)", stroke: "var(--cir-svg-ink)", "stroke-width": 2.4 });
    const meterTxt = ctx.shape(svg, "text", { x: 440, y: 170, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--cir-svg-ink)", text: "" });

    // Labels for arms
    ctx.shape(svg, "rect", { x: 325, y: 86, width: 80, height: 30, rx: 8, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 365, y: 106, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "#78350f", text: "R1: 120 Ω" });
    ctx.shape(svg, "rect", { x: 475, y: 86, width: 80, height: 30, rx: 8, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 515, y: 106, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "#78350f", text: "R2: 120 Ω" });
    ctx.shape(svg, "rect", { x: 316, y: 212, width: 98, height: 32, rx: 8, fill: "#fee2e2", stroke: "#dc2626", "stroke-width": 2 });
    const strainTxt = ctx.shape(svg, "text", { x: 365, y: 232, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "#7f1d1d", text: "" });
    ctx.shape(svg, "rect", { x: 466, y: 212, width: 98, height: 32, rx: 8, fill: "#dcfce7", stroke: "#16a34a", "stroke-width": 2 });
    const trimTxt = ctx.shape(svg, "text", { x: 515, y: 232, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "#14532d", text: "" });

    // Left panel: Challenge Goal + sliders
    panelBox(ctx, svg, 36, 42, 250, 214, { rx: 16, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "text", { x: 161, y: 70, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--cir-svg-ink)", text: "🏆 Challenge Goal" });
    ctx.shape(svg, "text", { x: 161, y: 98, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cir-svg-blue)", text: "Null |ΔV_out| < 0.10 mV" });
    const goalBadge = ctx.shape(svg, "text", { x: 161, y: 152, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--cir-svg-coral)", text: "UNBALANCED" });
    const errTxt = ctx.shape(svg, "text", { x: 161, y: 192, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-muted)", text: "" });

    ctx.shape(svg, "text", { x: cx0, y: cyCoarse - 16, "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Coarse R4 Trim (118–125 Ω)" });
    ctx.shape(svg, "line", { x1: cx0, y1: cyCoarse, x2: cx1, y2: cyCoarse, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
    ctx.shape(svg, "text", { x: cx0, y: cyFine - 16, "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Fine R4 Trim (−0.50 .. +0.50 Ω)" });
    ctx.shape(svg, "line", { x1: cx0, y1: cyFine, x2: cx1, y2: cyFine, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });

    const coarseH = ctx.handle(svg, lerp(cx0, cx1, (state.coarse - 118) / 7), cyCoarse, {
      color: "#0284c7",
      r: 11,
      hitR: 24,
      label: "C",
      pulse: true,
      attrs: { "aria-label": "Drag coarse trim resistor" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - cx0) / (cx1 - cx0), 0, 1);
          state.coarse = Math.round((118 + t * 7) * 10) / 10;
          render();
        },
      },
    });
    const fineH = ctx.handle(svg, lerp(cx0, cx1, (state.fine + 0.5) / 1.0), cyFine, {
      color: "#16a34a",
      r: 11,
      hitR: 24,
      label: "F",
      pulse: true,
      attrs: { "aria-label": "Drag fine trim resistor" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - cx0) / (cx1 - cx0), 0, 1);
          state.fine = Math.round((-0.5 + t * 1.0) * 1000) / 1000;
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("New Load Strain", () => {
        state.strain = Math.round((0.8 + Math.random() * 2.8) * 100) / 100;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Auto-Null Check", () => {
        const target = 120 + state.strain;
        state.coarse = Math.round(target * 10) / 10;
        state.fine = Number((target - state.coarse).toFixed(3));
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    let wasSolved = false;
    function render() {
      moveHandle(coarseH, lerp(cx0, cx1, (state.coarse - 118) / 7), cyCoarse);
      moveHandle(fineH, lerp(cx0, cx1, (state.fine + 0.5) / 1.0), cyFine);

      const r3 = 120 + state.strain;
      const r4 = state.coarse + state.fine;
      const va = 5.0 * (r3 / (120 + r3));
      const vb = 5.0 * (r4 / (120 + r4));
      const dvMv = (va - vb) * 1000;
      const solved = Math.abs(dvMv) < 0.1;

      strainTxt.textContent = `Gauge: ${r3.toFixed(2)}Ω`;
      trimTxt.textContent = `Trim: ${r4.toFixed(3)}Ω`;
      meterTxt.textContent = `${dvMv >= 0 ? "+" : ""}${dvMv.toFixed(3)} mV`;
      meterRect.setAttribute("stroke", solved ? "#16a34a" : "#dc2626");
      goalBadge.textContent = solved ? "BALANCED ✓" : "OFF-NULL";
      goalBadge.setAttribute("fill", solved ? "var(--cir-svg-green)" : "var(--cir-svg-coral)");
      errTxt.textContent = `ΔR = ${(r4 - r3).toFixed(3)} Ω`;

      if (solved && !wasSolved) ctx.sfx.win();
      wasSolved = solved;

      ctx.status(
        solved ? `🏆 Challenge Solved! |ΔV| = ${Math.abs(dvMv).toFixed(3)} mV < 0.10 mV!` : `Balance R_trim (${r4.toFixed(2)} Ω) to R_gauge (${r3.toFixed(2)} Ω)!`,
        solved ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Strain Gauge R3", `${r3.toFixed(3)} Ω`],
        ["Trim Pot R4", `${r4.toFixed(3)} Ω`],
        ["Bridge ΔV_out", `${dvMv.toFixed(3)} mV`, solved ? "var(--success)" : "var(--coral)"],
        ["Challenge (<0.1mV)", solved ? "PASSED 🏆" : "Keep Trimming"],
      ]);
    }

    render();
  }

  // 8.7 ECG Instrumentation Amp 60 Hz CMRR Rejection (ms, isExtra)
  function mountECGINACMRR(ctx) {
    const svg = ctx.svg("ECG instrumentation amplifier 60 Hz CMRR rejection", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { mismatchPct: 1.5 }; // 0.00% .. 5.00%
    const mx0 = 70, mx1 = 285, my = 338;
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    const wx0 = 56, wx1 = 588, wyMid = 175;
    ctx.shape(svg, "rect", { x: 36, y: 36, width: 568, height: 254, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "INA Output: 1 mV ECG Heartbeat + 1.5 V 60 Hz Mains Hum" });
    ctx.shape(svg, "line", { x1: wx0, y1: wyMid, x2: wx1, y2: wyMid, stroke: "#334155", "stroke-width": 1.4 });
    const ecgPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#4ade80", "stroke-width": 2.8 });

    ctx.shape(svg, "text", { x: mx0, y: 318, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Resistor Mismatch (0.00% – 5.0%)" });
    ctx.shape(svg, "line", { x1: mx0, y1: my, x2: mx1, y2: my, stroke: "var(--line-strong)", "stroke-width": 7, "stroke-linecap": "round" });
    const mHandle = ctx.handle(svg, lerp(mx0, mx1, state.mismatchPct / 5.0), my, {
      color: "#16a34a",
      r: 12,
      hitR: 25,
      label: "ΔR",
      pulse: true,
      attrs: { "aria-label": "Drag bridge resistor mismatch" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - mx0) / (mx1 - mx0), 0, 1);
          state.mismatchPct = Math.round(t * 500) / 100;
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Laser-Trimmed (0.01%)", () => {
        state.mismatchPct = 0.01;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("5% Tolerance", () => {
        state.mismatchPct = 5.0;
        ctx.sfx.boing();
        render();
      }),
    ]);

    function qrsBeat(u) {
      // Synthetic P-QRS-T complex across 2 beats
      const p = (u * 2) % 1;
      const g = (c, w, a) => a * Math.exp(-Math.pow((p - c) / w, 2));
      return g(0.22, 0.035, 0.14) - g(0.37, 0.012, 0.18) + g(0.40, 0.015, 1.0) - g(0.43, 0.013, 0.25) + g(0.62, 0.055, 0.26);
    }

    function render() {
      moveHandle(mHandle, lerp(mx0, mx1, state.mismatchPct / 5.0), my);
      const eps = Math.max(1e-4, state.mismatchPct / 100);
      const cmrrDb = 20 * Math.log10(4 / eps);
      const humLeak = 2.4 * (state.mismatchPct / 1.5); // visible 60 Hz hum leak

      let d = "";
      for (let i = 0; i <= 220; i++) {
        const u = i / 220;
        const ecg = qrsBeat(u);
        const hum = humLeak * Math.sin(u * Math.PI * 2 * 36);
        const y = clamp(wyMid + 22 - (ecg * 82 + hum * 26), 70, 276);
        const x = wx0 + u * (wx1 - wx0);
        d += `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)} `;
      }
      ecgPath.setAttribute("d", d);

      ctx.status(
        cmrrDb >= 80 ? `💓 Crisp ECG! CMRR = ${cmrrDb.toFixed(1)} dB wipes out 60 Hz hum!` : `60 Hz Hum Swamping ECG! Trim mismatch below 0.05% (CMRR=${cmrrDb.toFixed(0)} dB)`,
        cmrrDb >= 80 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Resistor Mismatch", `${state.mismatchPct.toFixed(2)}%`],
        ["CMRR (dB)", `${cmrrDb.toFixed(1)} dB`, cmrrDb >= 80 ? "var(--success)" : "var(--coral)"],
        ["60 Hz Leakage", `${(humLeak * 0.5).toFixed(2)} mV`],
        ["QRS Signal", "1.00 mV"],
      ]);
    }

    render();
  }

  // 8.8 Class-D PWM Audio Bridge (ms, isExtra)
  function mountClassDPWMBridge(ctx) {
    const svg = ctx.svg("Class-D H-bridge PWM audio amplifier", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { amp: 0.75, lcFilter: true };
    const ax0 = 70, ax1 = 275, ay = 338;
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    const wx0 = 56, wx1 = 588, wyMid = 168;
    ctx.shape(svg, "rect", { x: 36, y: 36, width: 568, height: 254, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "H-Bridge PWM Switching (cyan) & LC Reconstructed Audio (gold)" });
    ctx.shape(svg, "line", { x1: wx0, y1: wyMid, x2: wx1, y2: wyMid, stroke: "#334155", "stroke-width": 1.4 });
    const pwmPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 1.8, opacity: 0.7 });
    const audioPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#facc15", "stroke-width": 3.4 });

    ctx.shape(svg, "text", { x: ax0, y: 318, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Audio Modulation (10% – 95%)" });
    ctx.shape(svg, "line", { x1: ax0, y1: ay, x2: ax1, y2: ay, stroke: "var(--line-strong)", "stroke-width": 7, "stroke-linecap": "round" });
    const aHandle = ctx.handle(svg, lerp(ax0, ax1, (state.amp - 0.1) / 0.85), ay, {
      color: "#0284c7",
      r: 12,
      hitR: 25,
      label: "A",
      pulse: true,
      attrs: { "aria-label": "Drag Class-D audio amplitude" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - ax0) / (ax1 - ax0), 0, 1);
          state.amp = Math.round((0.1 + t * 0.85) * 100) / 100;
          render();
        },
      },
    });

    const btnLc = ctx.btn("LC Filter: ON ✓", () => {
      state.lcFilter = !state.lcFilter;
      ctx.sfx.pop();
      render();
    }, { primary: true });
    ctrlRow(ctx, [
      btnLc,
      ctx.btn("Full Volume (90%)", () => {
        state.amp = 0.9;
        ctx.sfx.win();
        render();
      }),
    ]);

    function render() {
      moveHandle(aHandle, lerp(ax0, ax1, (state.amp - 0.1) / 0.85), ay);
      btnLc.textContent = "LC Filter: " + (state.lcFilter ? "ON ✓" : "OFF");

      let dPwm = "", dAud = "";
      const nPts = 280;
      let lp = 0;
      for (let i = 0; i <= nPts; i++) {
        const u = i / nPts;
        const sig = state.amp * Math.sin(u * Math.PI * 2);
        const tri = 2 * Math.abs(2 * ((u * 18) % 1) - 1) - 1;
        const pwm = sig >= tri ? 1 : -1;
        lp += (pwm - lp) * 0.12;
        const out = state.lcFilter ? lp : pwm;
        const x = wx0 + u * (wx1 - wx0);
        dPwm += `${i === 0 ? "M" : "L"}${x.toFixed(1)},${(wyMid - pwm * 82).toFixed(1)} `;
        dAud += `${i === 0 ? "M" : "L"}${x.toFixed(1)},${(wyMid - out * 82).toFixed(1)} `;
      }
      pwmPath.setAttribute("d", dPwm);
      audioPath.setAttribute("d", dAud);

      const pOutW = 25 * state.amp * state.amp;
      ctx.status(`Class-D Mod=${Math.round(state.amp * 100)}% · P_speaker=${pOutW.toFixed(1)} W · η ≈ 93%`, "good");
      addReadout(ctx, [
        ["Modulation Index", `${Math.round(state.amp * 100)}%`],
        ["LC Output Filter", state.lcFilter ? "Active (Clean Sine)" : "Bypassed (Raw PWM)"],
        ["Speaker Power", `${pOutW.toFixed(1)} W`, "var(--sky)"],
        ["Amp Efficiency", "93% (vs 50% Class-AB)"],
      ]);
    }

    render();
  }

  // 8.9 USB-PD 100W Synchronous Buck Thermal Budget (phd, isExtra)
  function mountUSBPDBuckThermal(ctx) {
    const svg = ctx.svg("USB-PD 100W synchronous buck thermal budget", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { fSwKhz: 350, gan: false, rTheta: 32 }; // 100W = 20V @ 5A
    const fx0 = 60, fx1 = 275, fy = 338;
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    function losses(fKhz, isGan) {
      const iOut = 5.0;
      const rds = isGan ? 0.012 : 0.022;
      const qg = isGan ? 4e-9 : 18e-9;
      const pCond = iOut * iOut * rds;
      const pSw = 0.5 * 28 * iOut * (isGan ? 6e-9 : 16e-9) * (fKhz * 1000) + qg * 5 * fKhz * 1000;
      const pTot = pCond + pSw;
      const tj = 25 + pTot * state.rTheta;
      return { pCond, pSw, pTot, tj };
    }

    const fHandle = ctx.handle(handleLayer, 320, 180, {
      color: "#dc2626",
      r: 12,
      hitR: 25,
      label: "f",
      pulse: true,
      attrs: { "aria-label": "Drag switching frequency f_sw" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          state.fSwKhz = Math.round(clamp(map.toDataX(px), 100, 1000) / 10) * 10;
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: false, label: "Silicon MOSFET" },
          { value: true, label: "GaN FET (Fast)" },
        ],
        state.gan,
        (v) => {
          state.gan = v === true || v === "true";
          render();
        },
      ),
      ctx.chipGroup(
        [
          { value: 38, label: "Small PCB" },
          { value: 24, label: "2oz Copper" },
        ],
        state.rTheta,
        (v) => {
          state.rTheta = Number(v);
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
        { x: [100, 1020], y: [25, 130] },
        { xLabel: "Switching Freq f_sw (kHz)", yLabel: "Junction Temp T_j (°C)" },
      );

      ctx.shape(layer, "line", { x1: map.rect.x, y1: map.toSvgY(85), x2: map.rect.x + map.rect.w, y2: map.toSvgY(85), stroke: "#ef4444", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "text", { x: map.toSvgX(840), y: map.toSvgY(88), "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-coral)", text: "Max 85 °C Limit" });

      let dSi = "", dGan = "";
      for (let i = 0; i <= 60; i++) {
        const f = lerp(100, 1000, i / 60);
        dSi += `${i === 0 ? "M" : "L"}${map.toSvgX(f).toFixed(1)},${map.clampSvgY(map.toSvgY(losses(f, false).tj)).toFixed(1)} `;
        dGan += `${i === 0 ? "M" : "L"}${map.toSvgX(f).toFixed(1)},${map.clampSvgY(map.toSvgY(losses(f, true).tj)).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: dSi, fill: "none", stroke: state.gan ? "#94a3b8" : "#dc2626", "stroke-width": state.gan ? 2 : 3.4 });
      ctx.shape(layer, "path", { d: dGan, fill: "none", stroke: state.gan ? "#16a34a" : "#94a3b8", "stroke-width": state.gan ? 3.4 : 2 });

      const res = losses(state.fSwKhz, state.gan);
      const eff = (100 / (100 + res.pTot)) * 100;
      const safe = res.tj <= 85;
      moveHandle(fHandle, map.toSvgX(state.fSwKhz), map.clampSvgY(map.toSvgY(res.tj)));

      C.callout(ctx, layer, 220, 62, `100W PD: T_j = ${res.tj.toFixed(1)} °C · η = ${eff.toFixed(1)}%`, {
        fontSize: 12,
        color: safe ? "var(--cir-svg-green)" : "var(--cir-svg-coral)",
        bg: "var(--cir-svg-panel)",
      });

      ctx.status(
        safe ? `🌡️ Safe Thermal Budget! T_j = ${res.tj.toFixed(1)} °C ≤ 85 °C (${eff.toFixed(1)}% eff.)` : `🔥 Overheating (${res.tj.toFixed(1)} °C > 85 °C)! Switch to GaN or 2oz Copper!`,
        safe ? "good" : "danger",
      );
      addReadout(ctx, [
        ["FET Tech", state.gan ? "GaN (Low Q_g)" : "Silicon MOSFET"],
        ["Switch Freq", `${state.fSwKhz} kHz`],
        ["Total Loss", `${res.pTot.toFixed(2)} W (${eff.toFixed(1)}% eff.)`],
        ["Junction T_j", `${res.tj.toFixed(1)} °C`, safe ? "var(--success)" : "var(--coral)"],
      ]);
    }

    render();
  }

  const U8_CHAPTERS = [
    {
      id: "nfc-wireless-power",
      tier: "3-6",
      isExtra: true,
      icon: "📱",
      title: "NFC Wireless Tap Power",
      prompt: "Drag the NFC badge closer and line up coils to glow wirelessly!",
      speech: {
        en: "Slide the NFC badge close to the phone's glowing coil to send electric power right through the air!",
        fr: "Approche le badge NFC de la bobine du téléphone pour transmettre de l'énergie sans fil !",
        zh: "把 NFC 卡片贴近手机发射线圈，看磁场穿过空气无线点亮小灯！",
        yue: "將 NFC 卡片貼近手機發射線圈，睇住磁場穿過空氣無線點亮粒燈！",
      },
      biggerIdea: {
        summary: "Invisible magnetic waves hop from the phone's copper spiral coil into the badge's coil! Moving closer or lining up the centers boosts coupling k so the badge LED lights up without any plug.",
        formula: "M = k √(L₁ L₂)   ·   V₂ = j ω M I₁",
        note: "Contactless transit cards and wireless phone chargers use this exact magnetic induction.",
      },
      mount: (ctx) => mountNFCWirelessPower(wrapCtx(ctx)),
    },
    {
      id: "guitar-fuzz-clipper",
      tier: "7-12",
      isExtra: true,
      icon: "🎸",
      title: "Guitar Fuzz Diode Clipper",
      prompt: "Crank overdrive gain into antiparallel diodes and sculpt tone on the Bode EQ!",
      speech: {
        en: "Crank overdrive gain so back-to-back diodes clip smooth guitar waves into gritty rock fuzz.",
        fr: "Pousse le gain pour que les diodes écrêtent le signal de guitare en distorsion rock.",
        zh: "推大过载增益，让反向并联二极管把圆润的吉他波形削平，产生摇滚失真音色并调节音调均衡。",
        yue: "推大過載增益，等反向並聯二極管將圓滑嘅結他波形削平變成搖滾破音，再調高低音均衡。",
      },
      biggerIdea: {
        summary: "Classic rock fuzz pedals push a loud guitar signal into two opposite-facing diodes! Once voltage hits ±0.7 V (Silicon) or ±1.8 V (LED), the diodes flatten the peaks, adding rich odd harmonics.",
        formula: "V_clip ≈ ±n V_T ln(I / I_s)   ·   Tone EQ: |H| = 1 / √(1 + (f/fc)²)",
        note: "LED clippers compress more gently than silicon diodes, giving louder crunchy overdrive.",
      },
      mount: (ctx) => mountGuitarFuzzClipper(wrapCtx(ctx)),
    },
    {
      id: "defibrillator-rc-pulse",
      tier: "hs",
      isExtra: true,
      icon: "⚡",
      title: "Defibrillator RC Pulse",
      prompt: "Charge the 200 J capacitor bank and deliver a biphasic pulse across chest ohms!",
      speech: {
        en: "Charge the high-voltage capacitor bank and trigger a timed biphasic RC discharge pulse across chest resistance.",
        fr: "Charge le banc de condensateurs haute tension et déclenche une impulsion biphasique à travers le thorax.",
        zh: "给高压储能电容充入两百焦耳能量，并触发跨胸腔电阻的双相指数放电脉冲。",
        yue: "幫高壓電容組充入兩百焦耳能量，再觸發橫跨胸腔電阻嘅雙相指數放電脈衝。",
      },
      biggerIdea: {
        summary: "An emergency defibrillator stores 150–200 J at ~2000 V on a 100 µF capacitor, then delivers a 10 ms positive pulse followed by a polarity-reversed tail to reset heart rhythm cleanly.",
        formula: "E = ½ C V²   ·   τ = R_chest · C   ·   V(t) = V₀ e^(−t/τ)",
        note: "Higher chest impedance stretches out τ = R·C and reduces peak current.",
      },
      mount: (ctx) => mountDefibrillatorRCPulse(wrapCtx(ctx)),
    },
    {
      id: "tesla-coil-q",
      tier: "hs",
      isExtra: true,
      icon: "🌩️",
      title: "Tesla Coil Coupled Q",
      prompt: "Tune primary tap until f₁ = f₂ and watch energy beat into 100 kV sparks!",
      speech: {
        en: "Tune the primary LC tank frequency to match the secondary tower at 250 kilohertz and launch hundred-kilovolt sparks.",
        fr: "Accorde le circuit primaire sur la tour secondaire à 250 kilohertz pour déclencher des éclairs.",
        zh: "调节初级谐振槽路频率与次级线圈在两百五十千赫兹完美谐振，把电压放大到十万伏特以上。",
        yue: "調準初級諧振頻率同次級線圈喺二百五十千赫茲共振，將電壓放大到超過十萬伏特。",
      },
      biggerIdea: {
        summary: "Nikola Tesla's air-core resonant transformer stacks energy across cycles! When primary f₁ matches secondary f₂ and Q is high, energy sloshes smoothly into the top toroid to exceed air's 30 kV/cm breakdown.",
        formula: "f₁ = 1/(2π√(L₁C₁)) = f₂   ·   V₂/V₁ ≈ √(C₁/C₂)",
        note: "Even a 10 kHz mismatch drops output voltage dramatically when Q = 80!",
      },
      mount: (ctx) => mountTeslaCoilQ(wrapCtx(ctx)),
    },
    {
      id: "solar-mppt-tracker",
      tier: "ug",
      isExtra: true,
      icon: "☀️",
      title: "Solar MPPT Tracker",
      prompt: "Drag panel voltage or run Perturb & Observe to hunt the maximum power point!",
      speech: {
        en: "Walk along the solar panel power curve or step the Perturb-and-Observe controller to harvest peak watts.",
        fr: "Parcours la courbe puissance-tension du panneau solaire pour verrouiller le point de puissance maximale.",
        zh: "沿着光伏板功率-电压曲线移动或运行扰动观察法，自动追踪并锁定最大功率点。",
        yue: "沿住太陽能板功率曲線移動或者行擾動觀察演算法，自動追蹤最大功率點。",
      },
      biggerIdea: {
        summary: "Neither short-circuit (V=0, P=0) nor open-circuit (I=0, P=0) extracts power from a solar cell! An MPPT DC–DC converter nudges voltage up or down ('Perturb & Observe') until dP/dV = 0 at the knee.",
        formula: "P = V · I(V)   ·   MPPT Target: dP / dV = 0",
        note: "Switch to 600 W/m² clouds and watch the tracker re-lock cleanly onto the new peak.",
      },
      mount: (ctx) => mountSolarMPPTTracker(wrapCtx(ctx)),
    },
    {
      id: "strain-gauge-challenge",
      tier: "ug",
      isExtra: true,
      icon: "🏆",
      title: "Challenge: < 0.1 mV Bridge",
      prompt: "Balance the flexing strain-gauge Wheatstone bridge within 0.10 mV using fine trim!",
      speech: {
        en: "Use the coarse and fine trim pots to null the strain-gauge Wheatstone bridge below zero-point-one millivolts!",
        fr: "Utilise les réglages grossier et fin pour équilibrer le pont de jauge sous zéro virgule un millivolt !",
        zh: "先粗调再微调平衡电位器，把应变片惠斯通电桥的失衡电压精准归零到零点一毫伏以内！",
        yue: "先粗調再微調電位器，將應變片惠斯通電橋失衡電壓精準歸零到零點一毫伏以內！",
      },
      biggerIdea: {
        summary: "Bridge strain gauges change by fractions of an ohm under load! Engineers pair a coarse resistor with a multi-turn fine potentiometer to zero out bridge offset before amplifying microvolt signals.",
        formula: "|ΔV_out| < 0.10 mV   ⇔   R_trim ≈ R_gauge",
        note: "Dial Coarse within 0.5 Ω first, then sweep the green Fine trim handle into the bullseye!",
      },
      mount: (ctx) => mountStrainGaugeChallenge(wrapCtx(ctx)),
    },
    {
      id: "ecg-ina-cmrr",
      tier: "ms",
      isExtra: true,
      icon: "💓",
      title: "ECG 60 Hz CMRR Filter",
      prompt: "Match differential resistors to reject huge 60 Hz hum and reveal the clean QRS beat!",
      speech: {
        en: "Trim differential resistor mismatch down toward zero percent to boost CMRR above 80 decibels and uncover the clean heartbeat.",
        fr: "Réduis le déséquilibre des résistances pour porter le CMRR au-delà de 80 décibels et révéler l'ECG.",
        zh: "把差分放大器电阻失配压低到接近百分之零，将共模抑制比拉高到八十分贝以上以滤除六十赫兹工频干扰。",
        yue: "將差分放大器電阻失配壓到接近零，拉高共模抑制比過八十分貝嚟濾走六十赫茲交流電干擾。",
      },
      biggerIdea: {
        summary: "Room wiring couples huge 60 Hz common-mode hum onto a patient's skin—1000× bigger than a 1 mV ECG! An instrumentation amplifier rejects common signals, but even a 1% resistor mismatch ruins CMRR.",
        formula: "CMRR_dB = 20 log₁₀(A_d / A_cm) ≈ 20 log₁₀(4 / (ΔR/R))",
        note: "That's why medical ECG chips use laser-trimmed thin-film resistors matched to < 0.01%!",
      },
      mount: (ctx) => mountECGINACMRR(wrapCtx(ctx)),
    },
    {
      id: "class-d-pwm-bridge",
      tier: "ms",
      isExtra: true,
      icon: "🔊",
      title: "Class-D PWM Audio Amp",
      prompt: "Modulate H-bridge PWM switching and toggle the LC filter to drive a speaker at 93% eff.!",
      speech: {
        en: "Compare high-frequency pulse-width modulation against the smooth speaker sine wave recovered by the output LC filter.",
        fr: "Compare le signal PWM haute fréquence à l'onde audio lissée par le filtre LC de sortie.",
        zh: "对比高频脉宽调制方波与经过 LC 低通滤波器还原的平滑音频正弦波，体验九成以上高效率功放。",
        yue: "對比高頻脈寬調制方波同經過 LC 濾波器還原嘅平滑音響正弦波，體驗超高效率功放。",
      },
      biggerIdea: {
        summary: "Instead of running transistors half-on like hot space heaters, Class-D amplifiers slam MOSFETs purely ON or OFF (PWM), then let a lossless LC filter average out the ultrasonic carrier at the speaker!",
        formula: "D(t) = ½ (1 + m·sin(ωt))   ·   f_LC = 1/(2π√(LC)) << f_PWM",
        note: "Phone speakers, Bluetooth boomboxes, and EV subwoofers all run Class-D for cool battery life.",
      },
      mount: (ctx) => mountClassDPWMBridge(wrapCtx(ctx)),
    },
    {
      id: "usb-pd-buck-thermal",
      tier: "phd",
      isExtra: true,
      icon: "🌡️",
      title: "USB-PD Thermal Budget",
      prompt: "Trade off f_sw, GaN vs. Silicon FETs, and copper area to stay under 85 °C at 100 W!",
      speech: {
        en: "Balance switching frequency, gallium-nitride gate charge, and copper heatsink area to deliver 100 watts without overheating.",
        fr: "Équilibre fréquence de découpage, transistors GaN et dissipation thermique pour tenir 100 watts sous 85 degrés.",
        zh: "在百瓦 USB-PD 快充设计中权衡开关频率、氮化镓低栅电荷与铜箔散热，把结温压在八十五度安全线以下。",
        yue: "喺百瓦 USB-PD 快充設計入面權衡開關頻率、氮化鎵同散熱銅箔，將結溫壓喺八十五度安全線以下。",
      },
      biggerIdea: {
        summary: "Shrinking a 100 W laptop brick requires faster switching f_sw to shrink inductors—but switching losses P_sw ∝ Q_g·f_sw cook standard Silicon! GaN FETs slash gate charge 4×, keeping junction temperature cool.",
        formula: "T_j = T_amb + (I² R_DS(on) + P_sw(f_sw)) · R_θJA ≤ 85 °C",
        note: "Try toggling GaN FET and 2oz Copper at 700 kHz to watch T_j drop by over 40 °C!",
      },
      mount: (ctx) => mountUSBPDBuckThermal(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("circuits", "u8-extra-labs", U8_CHAPTERS);
})();
