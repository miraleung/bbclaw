/* Unit 8 (Extra Material · 3-6 to PhD): Real-World Quantum Devices & Challenge Labs (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyQuantumKit;
  const {
    clamp,
    lerp,
    fmt,
    fmtComplex,
    wrapCtx,
    setStatus,
    moveHandle,
    addReadout,
    ctrlRow,
    drawArrow,
    drawPanel,
    wavelengthColor,
  } = K;

  // 8.1 (PRESERVED): BB84 Quantum Key & Eve
  function mountBB84(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("BB84 quantum key distribution 12-photon grid with optional Eve eavesdropper", "0 0 640 400");
    ctx.stage.append(svg);

    let eveOn = false;
    let photons = [];

    function sendBatch() {
      photons = [];
      for (let i = 0; i < 12; i++) {
        const aBit = Math.random() < 0.5 ? 0 : 1;
        const aBasis = Math.random() < 0.5 ? "Z" : "X";
        const bBasis = Math.random() < 0.5 ? "Z" : "X";
        let stateBit = aBit;
        let stateBasis = aBasis;
        let eBasis = null;
        if (eveOn) {
          eBasis = Math.random() < 0.5 ? "Z" : "X";
          if (eBasis !== stateBasis) {
            stateBit = Math.random() < 0.5 ? 0 : 1;
            stateBasis = eBasis;
          }
        }
        const bBit = bBasis === stateBasis ? stateBit : Math.random() < 0.5 ? 0 : 1;
        const sifted = aBasis === bBasis;
        const err = sifted && aBit !== bBit;
        photons.push({ aBit, aBasis, eBasis, bBasis, bBit, sifted, err });
      }
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 18, y: 20, width: 604, height: 360, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });

      const rows = [
        { y: 78, lbl: "Alice Bit" },
        { y: 124, lbl: "Alice Basis" },
        { y: 170, lbl: "Eve" },
        { y: 216, lbl: "Bob Basis" },
        { y: 262, lbl: "Bob Bit" },
        { y: 316, lbl: "Sifted Key" },
      ];
      for (const r of rows) {
        ctx.shape(drawLayer, "text", { x: 30, y: r.y + 5, "font-size": 12.5, "font-weight": 800, fill: "var(--qm-muted)" }, r.lbl);
        ctx.shape(drawLayer, "line", { x1: 26, y1: r.y + 22, x2: 610, y2: r.y + 22, stroke: "var(--qm-grid)", "stroke-width": 1 });
      }

      const startX = 128;
      const colW = 40;
      photons.forEach((p, idx) => {
        const x = startX + idx * colW;
        ctx.shape(drawLayer, "text", { x, y: 44, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--qm-muted)" }, `#${idx + 1}`);
        ctx.shape(drawLayer, "text", { x, y: 83, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, String(p.aBit));
        ctx.shape(drawLayer, "text", { x, y: 129, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: p.aBasis === "Z" ? "var(--qm-blue)" : "var(--qm-violet)" }, p.aBasis === "Z" ? "+" : "×");
        ctx.shape(drawLayer, "text", { x, y: 175, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: p.eBasis ? "var(--qm-coral)" : "var(--qm-muted)" }, p.eBasis ? (p.eBasis === "Z" ? "🕵️+" : "🕵️×") : "—");
        ctx.shape(drawLayer, "text", { x, y: 221, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: p.bBasis === "Z" ? "var(--qm-blue)" : "var(--qm-violet)" }, p.bBasis === "Z" ? "+" : "×");
        ctx.shape(drawLayer, "text", { x, y: 267, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: p.err ? "var(--qm-coral)" : "var(--qm-ink)" }, String(p.bBit));

        if (p.sifted) {
          ctx.shape(drawLayer, "rect", { x: x - 14, y: 298, width: 28, height: 28, rx: 8, fill: p.err ? "var(--qm-coral-fill)" : "var(--qm-mint-fill)", stroke: p.err ? "var(--qm-coral)" : "var(--qm-mint)", "stroke-width": 1.8 });
          ctx.shape(drawLayer, "text", { x, y: 317, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: p.err ? "var(--qm-coral-ink)" : "var(--qm-mint-ink)" }, p.err ? "!" : String(p.bBit));
        } else {
          ctx.shape(drawLayer, "text", { x, y: 317, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--qm-muted)" }, "·");
        }
      });

      const sifted = photons.filter((p) => p.sifted);
      const errors = sifted.filter((p) => p.err);
      const qber = sifted.length ? (errors.length / sifted.length) * 100 : 0;

      ctx.shape(drawLayer, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: errors.length ? "var(--qm-coral)" : "var(--qm-mint)" },
        `Sifted Bits: ${sifted.length}/12 · Errors: ${errors.length} · QBER = ${qber.toFixed(1)}% (${errors.length ? "Eve Caught!" : eveOn ? "Eve Lucky — Send Again!" : "Safe Key"})`,
      );

      addReadout(ctx, [
        ["Eve Eavesdropper", eveOn ? "ON (Spying!)" : "OFF (Quiet)"],
        ["Sifted Key Length", `${sifted.length} of 12 bits`],
        ["Bit Errors", String(errors.length), errors.length ? "var(--qm-coral)" : "var(--qm-mint)"],
        ["QBER", `${qber.toFixed(1)}%`, errors.length ? "var(--qm-coral)" : "var(--qm-mint)"],
      ]);

      if (errors.length > 0) setStatus(ctx, `QBER = ${qber.toFixed(0)}%! Eve disturbed the photons — abort key!`, "danger");
      else if (eveOn) setStatus(ctx, "Eve is listening (~25% expected QBER). Send another batch!", "warn");
      else setStatus(ctx, "QBER = 0%! Matching bases form a safe secret key.", "good");
    }

    const eveBtn = ctx.btn("🕵️ Eve: OFF", () => {
      eveOn = !eveOn;
      eveBtn.textContent = eveOn ? "🕵️ Eve: ON" : "🕵️ Eve: OFF";
      eveBtn.setAttribute("aria-pressed", String(eveOn));
      sendBatch();
      ctx.sfx.pop();
      render();
    }, { className: "qm-btn-coral", pressed: false });

    ctrlRow(ctx, [
      ctx.btn("📡 Send Batch (12)", () => { sendBatch(); ctx.sfx.chime(); render(); }, { primary: true }),
      eveBtn,
    ]);

    sendBatch();
    render();
  }

  // 8.2: MRI Nuclear Spin Echo Refocusing
  function mountMriSpinEcho(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Hahn spin echo refocusing fanned proton spins after a 180 degree pi pulse", "0 0 640 400");
    ctx.stage.append(svg);

    // t in [0 .. 2*tau], tau = 1.0 -> pi pulse flips phase across X axis at t = 1.0!
    let t = 0.7;
    let piPulseOn = true;

    const cx = 200;
    const cy = 200;
    const R = 114;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tHandle = ctx.handle(handleLayer, 368 + (t / 2) * 210, 314, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag evolution time t across pi pulse and spin echo" },
      onDrag: {
        onMove: (px) => {
          t = clamp(((px - 368) / 210) * 2.0, 0, 2.0);
          const mag = echoSignal(t);
          ctx.sfx.tone(240 + mag * 260, 0.03);
          render();
        },
      },
    });

    const omegas = [-2.2, -1.3, -0.5, 0, 0.5, 1.3, 2.2];
    function spinAngles(time) {
      return omegas.map((w) => {
        if (!piPulseOn || time < 1.0) return w * time;
        // At t=1.0, pi-pulse around X flips angle phi -> -phi, then continues +w*(t-1)
        return -w * 1.0 + w * (time - 1.0);
      });
    }

    function echoSignal(time) {
      const angs = spinAngles(time);
      let sx = 0, sy = 0;
      for (const a of angs) {
        sx += Math.cos(a);
        sy += Math.sin(a);
      }
      return Math.hypot(sx, sy) / angs.length;
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const angs = spinAngles(t);
      const sig = echoSignal(t);

      ctx.shape(drawLayer, "text", { x: cx, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "Transverse XY Proton Spins");
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--qm-sphere-fill)", stroke: "var(--qm-blue)", "stroke-width": 1.8 });
      ctx.shape(drawLayer, "line", { x1: cx - R, y1: cy, x2: cx + R, y2: cy, stroke: "var(--qm-grid)", "stroke-width": 1.2 });

      angs.forEach((a, idx) => {
        const col = idx === 3 ? "var(--qm-mint)" : omegas[idx] > 0 ? "var(--qm-blue)" : "var(--qm-coral)";
        drawArrow(ctx, drawLayer, cx, cy, cx + R * 0.9 * Math.cos(a), cy - R * 0.9 * Math.sin(a), col, 2.5);
      });

      // Right: MRI Echo signal vs time
      const gx0 = 368;
      const gx1 = 578;
      const gy0 = 314;
      ctx.shape(drawLayer, "rect", { x: 344, y: 44, width: 258, height: 312, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 473, y: 74, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "MRI Signal |M_xy(t)|");
      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });

      let dSig = "";
      for (let i = 0; i <= 100; i++) {
        const tt = (i / 100) * 2.0;
        const px = lerp(gx0, gx1, tt / 2.0);
        const py = gy0 - echoSignal(tt) * 190;
        dSig += (i === 0 ? "M " : " L ") + `${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dSig, fill: "none", stroke: "var(--qm-mint)", "stroke-width": 3 });
      if (piPulseOn) {
        const pX = lerp(gx0, gx1, 0.5);
        ctx.shape(drawLayer, "line", { x1: pX, y1: 100, x2: pX, y2: gy0, stroke: "var(--qm-violet)", "stroke-width": 2, "stroke-dasharray": "4 3" });
        ctx.shape(drawLayer, "text", { x: pX, y: 94, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--qm-violet)" }, "180° π-Pulse");
      }

      const curPx = lerp(gx0, gx1, t / 2.0);
      ctx.shape(drawLayer, "circle", { cx: curPx, cy: gy0 - sig * 190, r: 6, fill: "var(--qm-gold-stroke)" });
      moveHandle(tHandle, curPx, gy0, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Time t / τ", `${fmt(t, 2)} τ (${t >= 1 && piPulseOn ? "Refocusing" : "Dephasing"})`],
        ["180° Refocus Pulse", piPulseOn ? "ON at t = 1.0τ" : "OFF (FID decay)"],
        ["Spin Echo Signal", `${Math.round(sig * 100)}%`, sig > 0.85 ? "var(--qm-mint)" : "var(--qm-blue)"],
      ]);

      setStatus(ctx, piPulseOn && Math.abs(t - 2.0) < 0.08 ? "100% Hahn Spin Echo! All spins re-aligned at t = 2τ!" : "Drag t across t=1τ (π-pulse) to 2τ to watch spins refocus!", sig > 0.85 ? "good" : "");
    }

    const piBtn = ctx.btn("🧲 180° Pulse: ON", () => {
      piPulseOn = !piPulseOn;
      piBtn.textContent = piPulseOn ? "🧲 180° Pulse: ON" : "🧲 180° Pulse: OFF";
      ctx.sfx.pop();
      render();
    }, { className: "qm-btn-violet" });
    ctrlRow(ctx, [
      ctx.btn("⏱️ Jump to Echo (2τ)", () => { t = 2.0; piPulseOn = true; piBtn.textContent = "🧲 180° Pulse: ON"; ctx.sfx.win(); render(); }, { primary: true }),
      piBtn,
    ]);

    render();
  }

  // 8.3: Flash Memory Fowler-Nordheim Tunneling
  function mountFlashMemory(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Flash memory floating gate Fowler-Nordheim triangular tunneling barrier", "0 0 640 400");
    ctx.stage.append(svg);

    let vg = 12.0; // gate voltage -16 .. +18 V
    let trappedBit = 1; // 1 = erased (empty), 0 = programmed (electrons trapped)

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const vHandle = ctx.handle(handleLayer, 320, 120, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "V_g",
      pulse: true,
      attrs: { "aria-label": "Drag programming gate voltage Vg" },
      onDrag: {
        onMove: (_px, py) => {
          vg = clamp(((220 - py) / 140) * 18, -16, 18);
          ctx.sfx.tone(240 + Math.abs(vg) * 12, 0.03);
          render();
        },
      },
    });

    function fnCurrent() {
      const absV = Math.abs(vg);
      if (absV < 4) return 0;
      // Triangular barrier transmission ~ exp(-B / |V|)
      return clamp(Math.exp(-26 / absV) * 4.5, 0, 1);
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const cur = fnCurrent();
      const tilt = (vg / 18) * 110; // downward tilt on right when Vg > 0

      ctx.shape(drawLayer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" },
        `Flash Cell: Fowler-Nordheim Tunneling (Gate V_g = ${fmt(vg, 1)} V)`,
      );

      // Silicon substrate -> Oxide triangular barrier -> Floating Gate
      const oxL = 210;
      const oxR = 390;
      const baseTop = 128;
      const floorY = 304;

      ctx.shape(drawLayer, "rect", { x: 54, y: 224, width: 156, height: 80, fill: "var(--qm-blue-fill)", stroke: "var(--qm-blue)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 132, y: 268, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-blue-ink)" }, "Silicon Channel");

      // Tilted Oxide Barrier polygon
      ctx.shape(drawLayer, "polygon", {
        points: `${oxL},${baseTop} ${oxR},${(baseTop + tilt).toFixed(1)} ${oxR},${floorY} ${oxL},${floorY}`,
        fill: "var(--qm-coral-fill)",
        stroke: "var(--qm-coral)",
        "stroke-width": 2.4,
      });

      // Floating Gate well on right
      const fgY = 224 + tilt * 0.65;
      ctx.shape(drawLayer, "rect", { x: oxR, y: clamp(fgY, 130, 290), width: 184, height: 80, rx: 10, fill: trappedBit === 0 ? "var(--qm-gold-fill)" : "var(--qm-panel-alt)", stroke: "var(--qm-gold-stroke)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "text", { x: oxR + 92, y: clamp(fgY, 130, 290) + 34, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-ink)" }, trappedBit === 0 ? "Bit = 0 (Trapped e⁻)" : "Bit = 1 (Erased)");

      if (cur > 0.08) {
        if (vg > 0) drawArrow(ctx, drawLayer, 180, 224, 420, 224, "var(--qm-mint)", 4);
        else drawArrow(ctx, drawLayer, 420, 224, 180, 224, "var(--qm-violet)", 4);
      }

      moveHandle(vHandle, oxR + 92, clamp(220 - (vg / 18) * 140, 72, 340), "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Gate Voltage V_g", `${fmt(vg, 1)} V`],
        ["Tunneling Current J", `${(cur * 100).toFixed(1)}%`, cur > 0.2 ? "var(--qm-mint)" : "var(--qm-muted)"],
        ["Stored Memory Bit", trappedBit === 0 ? "0 (Programmed)" : "1 (Erased)"],
      ]);

      setStatus(ctx, cur > 0.25 ? (vg > 0 ? "High +V_g thins the triangle — electrons tunnel onto gate!" : "High −V_g erases trapped electrons back out!") : "Low voltage: wide barrier locks data safely for years!", "good");
    }

    ctrlRow(ctx, [
      ctx.btn("💾 Write 0 (+16V)", () => { vg = 16; trappedBit = 0; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("🧹 Erase 1 (−15V)", () => { vg = -15; trappedBit = 1; ctx.sfx.chime(); render(); }, { className: "qm-btn-violet" }),
      ctx.btn("🔒 Hold (0V)", () => { vg = 0; ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
    ]);

    render();
  }

  // 8.4 (3-6 Extra): Quantum Dot & LED Color Confinement
  function mountQuantumDotLed(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Quantum dot nanoparticle size changing emitted LED rainbow color", "0 0 640 400");
    ctx.stage.append(svg);

    let sizeNm = 4.2; // 2.2 .. 6.8 nm
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const boxCx = 200;
    const boxCy = 200;
    const pxSize = () => sizeNm * 26;

    const sHandle = ctx.handle(handleLayer, boxCx + pxSize() / 2, boxCy, {
      color: "var(--qm-gold-stroke)",
      r: 13,
      hitR: 26,
      label: "L",
      pulse: true,
      attrs: { "aria-label": "Drag quantum dot crystal size L" },
      onDrag: {
        onMove: (px) => {
          sizeNm = clamp((Math.abs(px - boxCx) * 2) / 26, 2.2, 6.8);
          const nm = dotWavelength(sizeNm);
          ctx.sfx.tone(780 - nm * 0.65, 0.04);
          render();
        },
      },
    });

    function dotWavelength(L) {
      // E_gap = 1.65 + 16 / L^2 eV -> lambda = 1240 / E_gap
      const eGap = 1.65 + 16 / (L * L);
      return clamp(Math.round(1240 / eGap), 410, 670);
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const nm = dotWavelength(sizeNm);
      const col = wavelengthColor(nm);
      const half = pxSize() / 2;

      ctx.shape(drawLayer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, "Squeeze the Tiny Quantum Dot Box to Change Its Glow!");

      // Crystal dot box
      ctx.shape(drawLayer, "rect", { x: boxCx - half, y: boxCy - half, width: half * 2, height: half * 2, rx: 18, fill: "var(--qm-panel-alt)", stroke: col, "stroke-width": 4 });
      // Standing wave inside dot
      let wD = `M ${(boxCx - half + 8).toFixed(1)} ${boxCy}`;
      for (let i = 1; i <= 24; i++) {
        const u = i / 24;
        const wx = lerp(boxCx - half + 8, boxCx + half - 8, u);
        const wy = boxCy - Math.sin(Math.PI * u) * (half * 0.55);
        wD += ` L ${wx.toFixed(1)} ${wy.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: wD, fill: "none", stroke: col, "stroke-width": 3.5 });
      moveHandle(sHandle, boxCx + half, boxCy, col);

      // Glowing LED bulb on right
      ctx.shape(drawLayer, "rect", { x: 374, y: 74, width: 220, height: 254, rx: 16, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "circle", { cx: 484, cy: 174, r: 52, fill: col, opacity: 0.24 });
      ctx.shape(drawLayer, "circle", { cx: 484, cy: 174, r: 38, fill: "var(--qm-panel)", stroke: col, "stroke-width": 4 });
      ctx.shape(drawLayer, "text", { x: 484, y: 182, "text-anchor": "middle", "font-size": 24, fill: col }, "💡");
      ctx.shape(drawLayer, "text", { x: 484, y: 254, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: col }, `${nm} nm LED Glow`);
      ctx.shape(drawLayer, "text", { x: 484, y: 282, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--qm-muted)" }, `Dot Width: ${fmt(sizeNm, 1)} nm`);

      addReadout(ctx, [
        ["Quantum Dot Size L", `${fmt(sizeNm, 1)} nm`],
        ["LED Photon Color", `${nm} nm`],
        ["Energy Gap E_gap", `${fmt(1240 / nm, 2)} eV`],
      ]);

      setStatus(ctx, sizeNm < 3.0 ? "Tiny box! Big jump glows bright blue-violet!" : sizeNm > 5.6 ? "Big box! Gentle jump glows warm red!" : `Medium ${fmt(sizeNm, 1)} nm dot shines ${nm} nm!`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [2.4, "Tiny Blue (2.4nm)"],
          [3.6, "Mid Green (3.6nm)"],
          [6.2, "Big Red (6.2nm)"],
        ],
        4.2,
        (v) => {
          sizeNm = Number(v);
          ctx.sfx.chime();
          render();
        },
      ),
    ]);

    render();
  }

  // 8.5 (7-12 Extra): Laser Population Inversion Cavity
  function mountLaserCavity(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Optical laser cavity with population inversion meter and stimulated photons", "0 0 640 400");
    ctx.stage.append(svg);

    let pump = 0.68; // 0.1 .. 0.95 -> N2 = pump, N1 = 1 - pump
    let pulseReady = true;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pHandle = ctx.handle(handleLayer, 80 + pump * 480, 326, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag laser pump power" },
      onDrag: {
        onMove: (px) => {
          pump = clamp((px - 80) / 480, 0.1, 0.95);
          ctx.sfx.tone(240 + pump * 260, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const n2 = Math.round(pump * 10);
      const n1 = 10 - n2;
      const inverted = n2 > n1;

      ctx.shape(drawLayer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" },
        inverted ? `Population Inversion! N₂=${n2} > N₁=${n1} — Lasing Active!` : `Absorption Dominates (N₂=${n2} ≤ N₁=${n1}) — Pump Harder!`,
      );

      // Left energy level population diagram
      ctx.shape(drawLayer, "rect", { x: 46, y: 68, width: 224, height: 214, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "line", { x1: 72, y1: 118, x2: 244, y2: 118, stroke: "var(--qm-coral)", "stroke-width": 3 });
      ctx.shape(drawLayer, "line", { x1: 72, y1: 232, x2: 244, y2: 232, stroke: "var(--qm-blue)", "stroke-width": 3 });
      ctx.shape(drawLayer, "text", { x: 158, y: 98, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-coral)" }, `Excited N₂ = ${n2}`);
      ctx.shape(drawLayer, "text", { x: 158, y: 262, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-blue)" }, `Ground N₁ = ${n1}`);

      for (let i = 0; i < n2; i++) ctx.shape(drawLayer, "circle", { cx: 82 + i * 16, cy: 118, r: 5.5, fill: "var(--qm-coral)" });
      for (let i = 0; i < n1; i++) ctx.shape(drawLayer, "circle", { cx: 82 + i * 16, cy: 232, r: 5.5, fill: "var(--qm-blue)" });

      // Right optical cavity & coherent laser beam
      ctx.shape(drawLayer, "rect", { x: 294, y: 68, width: 300, height: 214, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "rect", { x: 312, y: 96, width: 10, height: 158, rx: 3, fill: "var(--qm-axis)" });
      ctx.shape(drawLayer, "rect", { x: 486, y: 96, width: 8, height: 158, rx: 3, fill: "var(--qm-blue)", opacity: 0.65 });

      const beamGain = inverted ? clamp((pump - 0.5) * 2.1, 0.15, 1) : 0.08;
      for (const yOff of [-22, 0, 22]) {
        ctx.shape(drawLayer, "line", { x1: 322, y1: 175 + yOff, x2: inverted && pulseReady ? 586 : 486, y2: 175 + yOff, stroke: inverted ? "var(--qm-coral)" : "var(--qm-grid)", "stroke-width": inverted ? 3 + beamGain * 4 : 2, opacity: inverted ? 0.9 : 0.4 });
      }
      ctx.shape(drawLayer, "text", { x: 444, y: 266, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: inverted ? "var(--qm-coral)" : "var(--qm-muted)" }, inverted ? "Coherent Laser Beam →" : "Below Threshold");

      // Pump rail at bottom
      ctx.shape(drawLayer, "line", { x1: 80, y1: 326, x2: 560, y2: 326, stroke: "var(--qm-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: 320, y1: 310, x2: 320, y2: 342, stroke: "var(--qm-mint)", "stroke-width": 2.4 });
      moveHandle(pHandle, 80 + pump * 480, 326, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Pump Fraction", `${Math.round(pump * 100)}%`],
        ["Populations (N₂, N₁)", `${n2} / ${n1}`],
        ["Cavity Gain", inverted ? "LASING (N₂ > N₁)" : "Lossy (N₂ ≤ N₁)", inverted ? "var(--qm-mint)" : "var(--qm-coral)"],
      ]);

      setStatus(ctx, inverted ? "Stimulated emission cascades in lockstep phase!" : "Pump past 50% (N₂ > N₁) to achieve laser gain!", inverted ? "good" : "warn");
    }

    ctrlRow(ctx, [
      ctx.btn("⚡ Pump to Inversion", () => { pump = 0.8; pulseReady = true; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Low Pump (30%)", () => { pump = 0.3; ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
    ]);

    render();
  }

  // 8.6 (UG Extra Challenge): Beat Bell's Classical Bound 2.0 up to 2.828
  function mountBellChallengeLab(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Challenge Lab to beat Bell classical bound 2.0 up to 2.828", "0 0 640 400");
    ctx.stage.append(svg);

    let a1 = 0;
    let a2 = 90;
    let b1 = 15;
    let b2 = 15;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 176;
    const cy = 190;
    const R = 104;

    const b1Handle = ctx.handle(handleLayer, cx + R * Math.sin((b1 * Math.PI) / 180), cy - R * Math.cos((b1 * Math.PI) / 180), {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag Bob angle b" },
      onDrag: {
        onMove: (px, py) => {
          b1 = Math.round((Math.atan2(px - cx, cy - py) * 180) / Math.PI);
          ctx.sfx.tone(240 + Math.abs(scoreS()) * 90, 0.03);
          render();
        },
      },
    });

    const b2Handle = ctx.handle(handleLayer, cx + R * Math.sin((b2 * Math.PI) / 180), cy - R * Math.cos((b2 * Math.PI) / 180), {
      color: "var(--qm-violet)",
      r: 12,
      hitR: 26,
      label: "b'",
      pulse: false,
      attrs: { "aria-label": "Drag Bob second angle b prime" },
      onDrag: {
        onMove: (px, py) => {
          b2 = Math.round((Math.atan2(px - cx, cy - py) * 180) / Math.PI);
          ctx.sfx.tone(240 + Math.abs(scoreS()) * 90, 0.03);
          render();
        },
      },
    });

    function corr(d1, d2) {
      return Math.cos(((d1 - d2) * Math.PI) / 180);
    }

    function scoreS() {
      return Math.abs(corr(a1, b1) + corr(a1, b2) + corr(a2, b1) - corr(a2, b2));
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const s = scoreS();
      const won = s >= 2.8;
      const beat2 = s > 2.001;

      ctx.shape(drawLayer, "text", { x: cx, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "Hunt for |S| = 2.828!");
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--qm-sphere-fill)", stroke: "var(--qm-grid)", "stroke-width": 1.6 });

      for (const [deg, _lbl, col] of [[a1, "a", "var(--qm-blue)"], [a2, "a'", "var(--qm-mint)"], [b1, "b", "var(--qm-gold-stroke)"], [b2, "b'", "var(--qm-violet)"]]) {
        const rad = (deg * Math.PI) / 180;
        drawArrow(ctx, drawLayer, cx, cy, cx + R * Math.sin(rad), cy - R * Math.cos(rad), col, 3.5);
      }
      ctx.shape(drawLayer, "text", { x: cx, y: 334, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--qm-muted)" }, `a=${a1}° · a'=${a2}° · b=${b1}° · b'=${b2}°`);

      moveHandle(b1Handle, cx + R * Math.sin((b1 * Math.PI) / 180), cy - R * Math.cos((b1 * Math.PI) / 180), "var(--qm-gold-stroke)");
      moveHandle(b2Handle, cx + R * Math.sin((b2 * Math.PI) / 180), cy - R * Math.cos((b2 * Math.PI) / 180), "var(--qm-violet)");

      // Right Trophy & Scoreboard
      ctx.shape(drawLayer, "rect", { x: 340, y: 44, width: 262, height: 312, rx: 14, fill: won ? "var(--qm-mint-fill)" : "var(--qm-panel-alt)", stroke: won ? "var(--qm-mint)" : "var(--qm-panel-stroke)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 471, y: 110, "text-anchor": "middle", "font-size": 42 }, won ? "🏆" : beat2 ? "✨" : "🎯");
      ctx.shape(drawLayer, "text", { x: 471, y: 162, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: beat2 ? "var(--qm-mint)" : "var(--qm-ink)" }, `|S| = ${fmt(s, 3)}`);
      ctx.shape(drawLayer, "text", { x: 471, y: 198, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-muted)" }, "Classical Limit: 2.000");
      ctx.shape(drawLayer, "text", { x: 471, y: 224, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-mint)" }, "Quantum Trophy: 2.828");

      const barW = 210;
      ctx.shape(drawLayer, "rect", { x: 366, y: 256, width: barW, height: 20, rx: 10, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "rect", { x: 366, y: 256, width: clamp((s / 2.8285) * barW, 4, barW), height: 20, rx: 10, fill: beat2 ? "var(--qm-mint)" : "var(--qm-blue)" });
      ctx.shape(drawLayer, "line", { x1: 366 + (2 / 2.8285) * barW, y1: 248, x2: 366 + (2 / 2.8285) * barW, y2: 284, stroke: "var(--qm-coral)", "stroke-width": 2.4 });

      addReadout(ctx, [
        ["Alice (a, a')", `${a1}°, ${a2}°`],
        ["Bob (b, b')", `${b1}°, ${b2}°`],
        ["CHSH Score |S|", fmt(s, 3), beat2 ? "var(--qm-mint)" : "var(--qm-coral)"],
      ]);

      setStatus(ctx, won ? "Trophy Unlocked! |S| ≈ 2.828 Tsirelson Bound!" : beat2 ? `Beat 2.0! Keep tuning b & b' toward 2.828!` : "Drag b and b' (or toggle a'=90°) to beat 2.000!", won ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.btn("Set a'=90°", () => { a2 = 90; ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
      ctx.btn("🏆 Solve 45°/−45°", () => { a1 = 0; a2 = 90; b1 = 45; b2 = -45; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 8.7 (MS Extra): Quantum Teleportation 3-Step Circuit
  function mountTeleportation(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("3-qubit quantum teleportation circuit transferring unknown state psi from Alice to Bob", "0 0 640 400");
    ctx.stage.append(svg);

    let thetaDeg = 55;
    let step = 3; // 0: start, 1: Bell+CNOT+H, 2: Alice measures (m1,m2), 3: Bob Z^m1 X^m2 recovery
    let m1 = 1;
    let m2 = 0;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const dialCx = 92;
    const dialCy = 104;
    const dialR = 38;
    const psiHandle = ctx.handle(handleLayer, dialCx + dialR * Math.sin((thetaDeg * Math.PI) / 180), dialCy - dialR * Math.cos((thetaDeg * Math.PI) / 180), {
      color: "var(--qm-gold-stroke)",
      r: 11,
      hitR: 25,
      label: "ψ",
      pulse: true,
      attrs: { "aria-label": "Drag unknown state angle theta on Alice input qubit" },
      onDrag: {
        onMove: (px, py) => {
          thetaDeg = clamp(Math.round((Math.atan2(px - dialCx, dialCy - py) * 180) / Math.PI), 0, 180);
          ctx.sfx.tone(240 + thetaDeg, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const rad = (thetaDeg * Math.PI) / 180;
      const a = Math.cos(rad / 2);
      const b = Math.sin(rad / 2);

      // Unknown input dial at top-left
      ctx.shape(drawLayer, "circle", { cx: dialCx, cy: dialCy, r: dialR, fill: "var(--qm-gold-fill)", stroke: "var(--qm-gold-stroke)", "stroke-width": 2 });
      drawArrow(ctx, drawLayer, dialCx, dialCy, dialCx + dialR * Math.sin(rad), dialCy - dialR * Math.cos(rad), "var(--qm-gold-stroke)", 3.5);
      moveHandle(psiHandle, dialCx + dialR * Math.sin(rad), dialCy - dialR * Math.cos(rad), "var(--qm-gold-stroke)");
      ctx.shape(drawLayer, "text", { x: dialCx, y: 54, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-ink)" }, `Alice |ψ⟩ (${thetaDeg}°)`);

      // 3-qubit circuit wires
      const ys = [120, 200, 280];
      const names = ["q₀ (Alice |ψ⟩)", "q₁ (Alice EPR)", "q₂ (Bob EPR)"];
      ys.forEach((y, idx) => {
        ctx.shape(drawLayer, "line", { x1: 152, y1: y, x2: 560, y2: y, stroke: "var(--qm-axis)", "stroke-width": 2.4 });
        ctx.shape(drawLayer, "text", { x: 152, y: y - 10, "font-size": 11.5, "font-weight": 800, fill: idx === 2 ? "var(--qm-mint)" : "var(--qm-blue)" }, names[idx]);
      });

      // Step 1: Entangle q1-q2 + CNOT q0->q1 + H on q0
      ctx.shape(drawLayer, "rect", { x: 204, y: 184, width: 46, height: 112, rx: 10, fill: step >= 1 ? "var(--qm-violet-fill)" : "var(--qm-panel-alt)", stroke: step >= 1 ? "var(--qm-violet)" : "var(--qm-grid)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 227, y: 244, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--qm-violet)" }, "Bell");

      ctx.shape(drawLayer, "line", { x1: 286, y1: 120, x2: 286, y2: 200, stroke: step >= 1 ? "var(--qm-blue)" : "var(--qm-grid)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "circle", { cx: 286, cy: 120, r: 6, fill: "var(--qm-blue)" });
      ctx.shape(drawLayer, "circle", { cx: 286, cy: 200, r: 12, fill: "none", stroke: "var(--qm-blue)", "stroke-width": 2.4 });

      ctx.shape(drawLayer, "rect", { x: 318, y: 100, width: 36, height: 40, rx: 8, fill: step >= 1 ? "var(--qm-blue-fill)" : "var(--qm-panel-alt)", stroke: "var(--qm-blue)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 336, y: 126, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, "H");

      // Step 2: Classical 2-bit measurement
      ctx.shape(drawLayer, "rect", { x: 370, y: 98, width: 68, height: 124, rx: 10, fill: step >= 2 ? "var(--qm-gold-fill)" : "var(--qm-panel-alt)", stroke: step >= 2 ? "var(--qm-gold-stroke)" : "var(--qm-grid)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 404, y: 152, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--qm-ink)" }, step >= 2 ? `m=(${m1},${m2})` : "Meas");

      // Step 3: Bob conditional correction Z^m1 X^m2
      ctx.shape(drawLayer, "rect", { x: 462, y: 256, width: 84, height: 48, rx: 10, fill: step >= 3 ? "var(--qm-mint-fill)" : "var(--qm-panel-alt)", stroke: step >= 3 ? "var(--qm-mint)" : "var(--qm-grid)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "text", { x: 504, y: 285, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: step >= 3 ? "var(--qm-mint-ink)" : "var(--qm-muted)" }, step >= 3 ? `Z^${m1} X^${m2}` : "Fix");

      ctx.shape(drawLayer, "text", { x: 320, y: 350, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: step >= 3 ? "var(--qm-mint)" : "var(--qm-ink)" },
        step >= 3 ? `Bob Recovered |ψ⟩ = ${fmt(a)}|0⟩ + ${fmt(b)}|1⟩ (100% Fidelity!)` : `Step ${step}/3 — Tap Next Step to send 2 classical bits!`,
      );

      addReadout(ctx, [
        ["Alice Input |ψ⟩", `${fmt(a)}|0⟩ + ${fmt(b)}|1⟩`],
        ["2 Classical Bits", step >= 2 ? `m₁=${m1}, m₂=${m2}` : "Unmeasured"],
        ["Bob Fidelity", step >= 3 ? "100.0% (Cloned? No—Alice collapsed!)" : "Needs Z^{m₁}X^{m₂}", step >= 3 ? "var(--qm-mint)" : "var(--qm-gold)"],
      ]);

      setStatus(ctx, step >= 3 ? "Teleported! Bob holds exact |ψ⟩ after 2 classical bits." : "Step through Bell → Measure → Bob Correction!", step >= 3 ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.btn("⚡ Full Teleport", () => { m1 = Math.random() < 0.5 ? 0 : 1; m2 = Math.random() < 0.5 ? 0 : 1; step = 3; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Step ▶", () => {
        step = (step + 1) % 4;
        if (step === 2) { m1 = Math.random() < 0.5 ? 0 : 1; m2 = Math.random() < 0.5 ? 0 : 1; }
        ctx.sfx.pop();
        render();
      }, { className: "qm-btn-sky" }),
    ]);

    render();
  }

  // 8.8 (HS Extra): Solar-Cell Exciton Bandgap
  function mountSolarBandgap(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Solar cell efficiency versus semiconductor bandgap across Shockley-Queisser curve", "0 0 640 400");
    ctx.stage.append(svg);

    let eg = 1.34; // eV (0.5 .. 3.2 eV)
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 76;
    const gx1 = 584;
    const gy0 = 316;
    const eToX = (e) => lerp(gx0, gx1, (e - 0.5) / 2.7);
    const xToE = (x) => clamp(0.5 + ((x - gx0) / (gx1 - gx0)) * 2.7, 0.5, 3.2);

    // Smooth single-junction Shockley-Queisser envelope peaking ~33.7% at 1.34 eV
    function sqEfficiency(e) {
      const x = (e - 1.34) / 0.85;
      return clamp(0.337 * Math.exp(-x * x * (e < 1.34 ? 1.5 : 0.9)), 0.02, 0.34);
    }

    const egHandle = ctx.handle(handleLayer, eToX(eg), gy0, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "E_g",
      pulse: true,
      attrs: { "aria-label": "Drag semiconductor bandgap Eg" },
      onDrag: {
        onMove: (px) => {
          eg = xToE(px);
          ctx.sfx.tone(240 + sqEfficiency(eg) * 700, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const eta = sqEfficiency(eg);
      // Approximate solar loss breakdown
      const transmittedLoss = clamp((eg - 0.5) / 3.0, 0.05, 0.78);
      const thermalLoss = clamp(0.88 - transmittedLoss - eta, 0.05, 0.78);

      ctx.shape(drawLayer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, `Shockley-Queisser Solar Limit (E_g = ${fmt(eg, 2)} eV → η = ${(eta * 100).toFixed(1)}%)`);

      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: gx0, y1: 72, x2: gx0, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });

      let dSq = "";
      for (let i = 0; i <= 100; i++) {
        const e = lerp(0.5, 3.2, i / 100);
        const px = eToX(e);
        const py = gy0 - sqEfficiency(e) * 560;
        dSq += (i === 0 ? "M " : " L ") + `${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dSq, fill: "none", stroke: "var(--qm-mint)", "stroke-width": 3.4 });

      // Material markers: Silicon 1.12 eV, GaAs 1.42 eV, Perovskite 1.55 eV
      for (const [mE, mName] of [[1.12, "Si"], [1.42, "GaAs"], [2.2, "Wide"]]) {
        const mx = eToX(mE);
        ctx.shape(drawLayer, "line", { x1: mx, y1: 94, x2: mx, y2: gy0, stroke: "var(--qm-grid)", "stroke-width": 1.4, "stroke-dasharray": "4 3" });
        ctx.shape(drawLayer, "text", { x: mx, y: 88, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--qm-muted)" }, mName);
      }

      const cx = eToX(eg);
      const cy = gy0 - eta * 560;
      ctx.shape(drawLayer, "circle", { cx, cy, r: 7, fill: "var(--qm-gold-stroke)" });
      moveHandle(egHandle, cx, gy0, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Bandgap E_g", `${fmt(eg, 2)} eV`],
        ["Solar Efficiency η", `${(eta * 100).toFixed(1)}% (Peak 33.7%)`, "var(--qm-mint)"],
        ["Sub-Gap / Heat Loss", `${Math.round(transmittedLoss * 100)}% / ${Math.round(thermalLoss * 100)}%`],
      ]);

      setStatus(ctx, Math.abs(eg - 1.34) < 0.14 ? "Goldilocks ~1.34 eV! Best balance of missed IR vs thermal heat!" : eg < 1.0 ? "Too narrow! High-energy blue photons waste excess heat." : "Too wide! Too many infrared photons slip through unabsorbed.", "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup([[1.12, "Silicon (1.12eV)"], [1.34, "Peak (1.34eV)"], [1.55, "Perovskite (1.55eV)"]], 1.34, (v) => { eg = Number(v); ctx.sfx.chime(); render(); }),
    ]);

    render();
  }

  // 8.9 (PhD Extra): Atomic Clock Ramsey Interferometry
  function mountAtomicClockRamsey(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Atomic clock Ramsey fringes narrowing as free-evolution time T increases", "0 0 640 400");
    ctx.stage.append(svg);

    let detune = 0.0; // -4.0 .. 4.0
    let freeT = 2.0; // 0.6 .. 4.0

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 76;
    const gx1 = 584;
    const gy0 = 316;
    const dToX = (d) => lerp(gx0, gx1, (d + 4) / 8);
    const xToD = (x) => clamp(((x - gx0) / (gx1 - gx0)) * 8 - 4, -4, 4);

    const dHandle = ctx.handle(handleLayer, dToX(detune), gy0, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "δ",
      pulse: true,
      attrs: { "aria-label": "Drag microwave detuning delta" },
      onDrag: {
        onMove: (px) => {
          detune = xToD(px);
          const p = Math.cos((detune * freeT) / 2) ** 2;
          ctx.sfx.tone(240 + p * 260, 0.03);
          render();
        },
      },
    });

    function ramseyP(d) {
      // Envelope sinc^2(d * 0.25) * cos^2(d * T / 2)
      const env = Math.abs(d) < 1e-4 ? 1 : (Math.sin(d * 0.35) / (d * 0.35)) ** 2;
      return clamp(env * Math.cos((d * freeT) / 2) ** 2, 0, 1);
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const p1 = ramseyP(detune);
      const linewidth = Math.PI / freeT;

      ctx.shape(drawLayer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" },
        `Ramsey Fringes: π/2 → Free T=${fmt(freeT, 1)} → π/2  (Δω ≈ ${fmt(linewidth, 2)})`,
      );

      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: (gx0 + gx1) / 2, y1: 72, x2: (gx0 + gx1) / 2, y2: gy0, stroke: "var(--qm-grid)", "stroke-width": 1.4 });

      let dFringe = "";
      for (let i = 0; i <= 180; i++) {
        const d = lerp(-4, 4, i / 180);
        const px = dToX(d);
        const py = gy0 - ramseyP(d) * 212;
        dFringe += (i === 0 ? "M " : " L ") + `${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dFringe, fill: "none", stroke: "var(--qm-blue)", "stroke-width": 3 });

      const cx = dToX(detune);
      const cy = gy0 - p1 * 212;
      ctx.shape(drawLayer, "circle", { cx, cy, r: 6.5, fill: "var(--qm-gold-stroke)" });
      moveHandle(dHandle, cx, gy0, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Detuning δ", fmt(detune, 2)],
        ["Free Time T", `${fmt(freeT, 1)} (Δν ∝ 1/T)`],
        ["Clock Transition P₁", `${(p1 * 100).toFixed(1)}%`, p1 > 0.9 ? "var(--qm-mint)" : "var(--qm-blue)"],
      ]);

      setStatus(ctx, Math.abs(detune) < 0.12 ? "Clock locked on central Ramsey peak! Longer T sharpens precision." : `Detuned δ=${fmt(detune, 2)}: signal drops along Ramsey fringe!`, Math.abs(detune) < 0.12 ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup([[0.8, "Short T=0.8"], [2.0, "Mid T=2.0"], [3.8, "Long T=3.8"]], freeT, (v) => { freeT = Number(v); ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⏱️ Lock Center (δ=0)", () => { detune = 0; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "bb84-quantum-key",
      tier: "ms",
      isExtra: true,
      icon: "🔐",
      title: "BB84 Quantum Key & Eve",
      prompt: "Send 12 random Z/X photons to build a secret key—then turn on Eve the spy and catch her ~25% error trail!",
      speech: {
        en: "Send twelve random Z or X photons to build a sifted key, then switch on Eve the eavesdropper to catch her twenty-five percent error rate.",
        fr: "Envoie douze photons Z ou X pour créer une clé secrète, puis active Ève l'espionne pour repérer ses erreurs.",
        zh: "发送十二个随机 Z 基或 X 基光子生成筛选密钥，再打开窃听者伊芙，用百分之二十五的误码率把她抓出来。",
        yue: "發送十二粒隨機 Z 基或 X 基光子整篩選密鑰，再開著偷聽者伊芙，靠大約兩成半誤碼率捉住佢。",
      },
      biggerIdea: {
        summary: "If a spy peeks at a photon in the wrong orientation, she unknowingly scrambles it. Alice and Bob spot her footprints in their error rate and toss out the compromised key.",
        formula: "P(Eve wrong basis) = ½ × P(Bob bit flips) = ½ · ½ = 25% QBER",
        note: "No-cloning prevents Eve from copying unknown non-orthogonal states {|0⟩,|1⟩,|+⟩,|−⟩} without leaving statistical disturbance.",
      },
      mount: mountBB84,
    },
    {
      id: "mri-spin-echo",
      tier: "ug",
      isExtra: true,
      icon: "🏥",
      title: "MRI Nuclear Spin Echo",
      prompt: "Drag time t across the 180° π-pulse at t=τ to watch fanned-out proton spins reverse and snap into a 100% spin echo!",
      speech: {
        en: "Drag time t past the one hundred eighty degree pi pulse! Fast and slow proton spins reverse direction and refocus into a crisp MRI spin echo.",
        fr: "Glisse le temps t après l'impulsion pi pour voir les spins de protons se refocaliser en un écho de spin IRM.",
        zh: "拖动时间 t 越过 180 度 π 脉冲！散开的质子自旋会倒转方向，在 2τ 时刻重新聚集成清晰的核磁共振自旋回波。",
        yue: "拖動時間 t 過 180 度 π 脈衝！散開嘅質子自旋會調頭，喺 2τ 時刻重新聚焦成清晰嘅核磁共振自旋回波。",
      },
      biggerIdea: {
        summary: "Imagine fast and slow runners spreading around a track—if everyone turns around at halfway τ and runs home at their same speeds, every single runner crosses the finish line together at 2τ!",
        formula: "π/2 → τ (dephase) → π (invert φ → −φ) → τ (refocus at 2τ)",
        note: "Erwin Hahn's 1950 spin-echo trick cancels static field inhomogeneity T₂*, enabling sharp hospital MRI scans.",
      },
      mount: mountMriSpinEcho,
    },
    {
      id: "flash-memory-tunneling",
      tier: "hs",
      isExtra: true,
      icon: "💾",
      title: "Flash Memory Fowler-Nordheim",
      prompt: "Drag gate voltage V_g to tilt the oxide wall into a thin triangle so electrons tunnel onto your USB drive's floating gate!",
      speech: {
        en: "Drag gate voltage V_g high to bend the insulator into a sharp triangle! Electrons quantum-tunnel onto the floating gate to store each bit.",
        fr: "Monte la tension de grille pour amincir la barrière triangulaire et faire passer les électrons par effet tunnel Fowler-Nordheim.",
        zh: "拖动栅极电压 V_g 把绝缘势垒拉成尖三角形！电子通过福勒-诺德海姆量子隧穿进入浮栅保存数据。",
        yue: "拖動柵極電壓 V_g 將絕緣勢壘拉成尖三角形！電子靠福勒-諾德海姆量子穿隧進入浮柵儲存數據。",
      },
      biggerIdea: {
        summary: "Every solid-state drive and phone chip locks bits behind a glass insulator wall. Applying strong voltage tilts that wall into a sharp wedge thin enough for electrons to tunnel inside!",
        formula: "J_FN = A E² exp(−B / E),  E = V_g / d_ox",
        note: "At 0 V, the full rectangular oxide barrier traps electrons for over 10 years without power.",
      },
      mount: mountFlashMemory,
    },
    {
      id: "quantum-dot-led-confinement",
      tier: "3-6",
      isExtra: true,
      icon: "🌈",
      title: "Quantum Dot & LED Color Box",
      prompt: "Squeeze the glowing crystal dot from 6.5 nm down to 2.2 nm—tiny boxes make big jumps and shine blue QLED light!",
      speech: {
        en: "Drag the crystal dot smaller and smaller! Squeezing an electron wave into a tinier box makes its LED color shift from red to green to blue.",
        fr: "Rétrécis la boîte quantique ! Plus le cristal est petit, plus la lumière LED passe du rouge au vert puis au bleu.",
        zh: "把发光量子点挤得越来越小！更小的晶体盒子让电子能级跳得更高，LED 光色从红变绿再变蓝。",
        yue: "將發光量子點擠得越嚟越細！更細嘅晶體盒令電子能級跳得更高，LED 光色由紅變綠再變藍。",
      },
      biggerIdea: {
        summary: "QLED televisions paint pure colors using one single recipe—only changing the size of tiny crystal boxes! Small boxes squeeze waves tight for blue; larger boxes relax into warm red.",
        formula: "E_emit(L) ≈ E_bulk + h² / (8 m* L²),  λ = hc / E_emit",
        note: "The 2023 Nobel Prize in Chemistry celebrated the discovery and synthesis of size-tunable quantum dots.",
      },
      mount: mountQuantumDotLed,
    },
    {
      id: "laser-population-inversion",
      tier: "7-12",
      isExtra: true,
      icon: "🔦",
      title: "Laser Population Inversion",
      prompt: "Drag pump power P past 50% so more atoms sit upstairs (N₂ > N₁)—then watch coherent laser photons march in step!",
      speech: {
        en: "Drag the pump knob past fifty percent to build population inversion N two greater than N one and ignite a coherent laser beam!",
        fr: "Pousse le pompage au-delà de cinquante pour cent pour inverser la population et allumer le faisceau laser cohérent !",
        zh: "把泵浦功率推过百分之五十实现粒子数反转，触发受激辐射，射出步调完全一致的激光束！",
        yue: "將泵浦功率推過百分之五十實現粒子數反轉，觸發受激輻射，射出步調完全一致嘅激光束！",
      },
      biggerIdea: {
        summary: "Normally, atoms sit downstairs and swallow passing photons. Pumping more atoms upstairs than downstairs (N₂ > N₁) flips the table—one photon triggers a marching army of twin copies!",
        formula: "Net Gain ∝ (N₂ − N₁) · σ_stim > Cavity Loss",
        note: "Stimulated emission clones frequency, phase, polarization, and direction simultaneously.",
      },
      mount: mountLaserCavity,
    },
    {
      id: "bell-chsh-challenge-lab",
      tier: "ug",
      isExtra: true,
      icon: "🏆",
      title: "Challenge: Beat Bell's 2.0 Bound",
      prompt: "Drag Bob's dials b and b' (and set Alice a'=90°) to push CHSH score |S| past 2.000 and unlock the 2.828 trophy!",
      speech: {
        en: "Challenge Lab! Drag Bob's polarizer angles b and b prime to beat Bell's classical two point zero limit and unlock the two point eight two eight trophy.",
        fr: "Défi ! Ajuste les angles b et b prime pour dépasser la limite classique de 2 et décrocher le trophée 2,828.",
        zh: "挑战实验室！拖动鲍勃的角度 b 和 b'，打破 2.0 经典极限，解锁 2.828 量子满分奖杯！",
        yue: "挑戰實驗室！拖動鮑勃嘅角度 b 同 b'，打破 2.0 經典極限，解鎖 2.828 量子滿分獎盃！",
      },
      biggerIdea: {
        summary: "Can you find the sweet-spot angle offset between Alice and Bob? Classical strategies stall at 2.000, while tilting Bob halfway between Alice's axes unlocks 2√2 ≈ 2.828!",
        formula: "|S| = |E(a,b) + E(a,b') + E(a',b) − E(a',b')| ≤ 2√2 ≈ 2.828",
        note: "Angles (0°, 90°, 45°, −45°) give 3·cos(45°) − cos(135°) = 2√2 ≈ 2.828 vs classical ≤ 2.000.",
      },
      mount: mountBellChallengeLab,
    },
    {
      id: "quantum-teleportation-circuit",
      tier: "ms",
      isExtra: true,
      icon: "🛰️",
      title: "Quantum Teleportation Circuit",
      prompt: "Dial any unknown state |ψ⟩ on Alice's sphere, step through Bell entanglement + 2 classical bits, and rebuild |ψ⟩ at Bob!",
      speech: {
        en: "Dial any unknown qubit state for Alice and step through quantum teleportation! Two classical bits plus shared entanglement recreate psi at Bob.",
        fr: "Choisis un état inconnu pour Alice et suis la téléportation quantique jusqu'à la reconstruction exacte chez Bob.",
        zh: "旋转爱丽丝的未知量子态，逐步完成纠缠分发、联合测量和两位经典比特传递，在鲍勃处百分百重建原态！",
        yue: "旋轉愛麗絲嘅未知量子態，逐步完成糾纏分發、聯合測量同兩粒經典位元傳遞，喺鮑勃度百分百重建原態！",
      },
      biggerIdea: {
        summary: "Teleportation sends an unknown quantum state without moving the particle or breaking no-cloning: Alice's original state vanishes as Bob applies Z^{m₁} X^{m₂} from two ordinary bits!",
        formula: "|ψ⟩_A |Φ⁺⟩_{AB} → ½ Σ_{m₁,m₂} |Φ_{m₁m₂}⟩ ⊗ (X^{m₂}Z^{m₁}|ψ⟩_B)",
        note: "Because Bob needs Alice's 2 random classical bits before correcting, teleportation obeys relativistic causality.",
      },
      mount: mountTeleportation,
    },
    {
      id: "solar-cell-exciton-bandgap",
      tier: "hs",
      isExtra: true,
      icon: "☀️",
      title: "Solar-Cell Exciton Bandgap",
      prompt: "Drag semiconductor bandgap E_g across the Shockley-Queisser peak to trade unabsorbed IR photons against thermal heat loss!",
      speech: {
        en: "Drag bandgap energy E_g across the Shockley-Queisser solar curve! Around one point three four electron-volts balances missed photons and heat loss.",
        fr: "Glisse la bande interdite E_g sur la courbe de Shockley-Queisser pour trouver le rendement solaire maximal vers 1,34 électron-volt.",
        zh: "沿着肖克利-奎塞尔曲线拖动半导体带隙 E_g！在 1.34 电子伏附近，光电转换效率达到单结太阳电池的最高点。",
        yue: "沿住肖克利-奎塞爾曲線拖動半導體帶隙 E_g！喺 1.34 電子伏附近，光電轉換效率達到單結太陽能電池嘅最高點。",
      },
      biggerIdea: {
        summary: "Sunlight brings a rainbow of photon energies. Too narrow a bandgap wastes blue photon energy as heat; too wide lets red and infrared photons pass right through—peaking at 1.34 eV!",
        formula: "η_SQ(1.34 eV) ≈ 33.7%  (single-junction 1-sun limit)",
        note: "Silicon (1.12 eV, ~32% limit) and GaAs (1.42 eV) sit right beside the Shockley-Queisser sweet spot.",
      },
      mount: mountSolarBandgap,
    },
    {
      id: "atomic-clock-ramsey",
      tier: "phd",
      isExtra: true,
      icon: "⏱️",
      title: "Atomic Clock Ramsey Fringes",
      prompt: "Drag microwave detuning δ and lengthen free time T between π/2 pulses to sharpen the central atomic clock fringe!",
      speech: {
        en: "Drag microwave detuning delta and increase free evolution time T! Longer interrogation sharpens the central Ramsey interference fringe as one over T.",
        fr: "Glisse le désaccord delta et allonge le temps libre T pour affiner la frange centrale d'interférométrie de Ramsey.",
        zh: "拖动微波失谐 δ 并延长自由演化时间 T！两束 π/2 脉冲间隔越长，中心拉姆齐条纹就越尖锐，精度按 1/T 提高。",
        yue: "拖動微波失諧 δ 並延長自由演化時間 T！兩束 π/2 脈衝間隔越長，中心拉姆齊條紋就越尖銳，精度按 1/T 提升。",
      },
      biggerIdea: {
        summary: "Norman Ramsey split one long microwave pulse into two brief π/2 taps separated by quiet waiting time T—making atoms interfere like a razor-sharp pendulum accurate to 1 second in 15 billion years!",
        formula: "P₁(δ) ≈ cos²(δ T / 2),  Δν_FWHM ≈ 1 / (2T)",
        note: "Ramsey interferometry underpins GPS cesium clocks, optical strontium lattice clocks, and precision qubit T₂* calibration.",
      },
      mount: mountAtomicClockRamsey,
    },
  ];

  S.registerUnit("quantum", "u8-quantum-extra", chapters);
})();
