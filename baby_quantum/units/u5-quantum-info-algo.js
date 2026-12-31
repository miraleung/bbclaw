/* Unit 5 (MS · Master's): Density Matrices & Algorithms (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyQuantumKit;
  const {
    clamp,
    lerp,
    fmt,
    fmtSigned,
    wrapCtx,
    setStatus,
    moveHandle,
    addReadout,
    ctrlRow,
    drawArrow,
    drawPanel,
  } = K;

  // 5.1: Density Matrices rho & Bloch-ball Purity
  function mountDensityPurity(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Bloch disk interior showing density matrix purity and off-diagonal coherence", "0 0 640 400");
    ctx.stage.append(svg);

    let rx = 0.55;
    let rz = 0.55;

    const cx = 204;
    const cy = 200;
    const R = 128;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rHandle = ctx.handle(handleLayer, cx + rx * R, cy - rz * R, {
      color: "var(--qm-violet)",
      r: 12,
      hitR: 26,
      label: "ρ",
      pulse: true,
      attrs: { "aria-label": "Drag Bloch vector inside the disk" },
      onDrag: {
        onMove: (px, py) => {
          let nx = (px - cx) / R;
          let nz = (cy - py) / R;
          const len = Math.hypot(nx, nz);
          if (len > 1) {
            nx /= len;
            nz /= len;
          }
          rx = nx;
          rz = nz;
          ctx.sfx.tone(240 + (nx * nx + nz * nz) * 200, 0.03);
          render();
        },
      },
    });

    function binaryEntropy(p) {
      if (p <= 1e-6 || p >= 1 - 1e-6) return 0;
      return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const rLen = Math.hypot(rx, rz);
      const purity = 0.5 * (1 + rLen * rLen);
      const lamPlus = 0.5 * (1 + rLen);
      const entropy = binaryEntropy(lamPlus);

      const rho00 = 0.5 * (1 + rz);
      const rho11 = 0.5 * (1 - rz);
      const rho01 = 0.5 * rx;

      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--qm-sphere-fill)", stroke: "var(--qm-blue)", "stroke-width": 2.2 });
      ctx.shape(drawLayer, "line", { x1: cx - R, y1: cy, x2: cx + R, y2: cy, stroke: "var(--qm-grid)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "line", { x1: cx, y1: cy - R, x2: cx, y2: cy + R, stroke: "var(--qm-grid)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "text", { x: cx, y: 54, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-blue)" }, "|0⟩ (Pure)");
      ctx.shape(drawLayer, "text", { x: cx, y: 356, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-blue)" }, "|1⟩ (Pure)");
      ctx.shape(drawLayer, "text", { x: cx + 10, y: cy + 16, "font-size": 11.5, "font-weight": 800, fill: "var(--qm-muted)" }, "I/2");

      const sx = cx + rx * R;
      const sy = cy - rz * R;
      drawArrow(ctx, drawLayer, cx, cy, sx, sy, "var(--qm-violet)", 4.5);
      moveHandle(rHandle, sx, sy, "var(--qm-violet)");

      // Right: 2x2 Matrix & Purity gauge
      ctx.shape(drawLayer, "rect", { x: 368, y: 44, width: 236, height: 312, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 486, y: 74, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--qm-ink)" }, "Density Matrix ρ");

      const cells = [
        [394, 96, fmt(rho00), "var(--qm-blue-fill)", "var(--qm-blue-ink)"],
        [492, 96, fmt(rho01), "var(--qm-violet-fill)", "var(--qm-violet-ink)"],
        [394, 152, fmt(rho01), "var(--qm-violet-fill)", "var(--qm-violet-ink)"],
        [492, 152, fmt(rho11), "var(--qm-gold-fill)", "var(--qm-gold-ink)"],
      ];
      for (const [bx, by, val, fill, ink] of cells) {
        ctx.shape(drawLayer, "rect", { x: bx, y: by, width: 88, height: 48, rx: 10, fill, stroke: "var(--qm-panel-stroke)" });
        ctx.shape(drawLayer, "text", { x: bx + 44, y: by + 30, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: ink }, val);
      }

      ctx.shape(drawLayer, "text", { x: 486, y: 238, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-mint)" }, `Purity Tr(ρ²) = ${fmt(purity, 3)}`);
      ctx.shape(drawLayer, "rect", { x: 394, y: 250, width: 184, height: 18, rx: 9, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "rect", { x: 394, y: 250, width: 184 * purity, height: 18, rx: 9, fill: "var(--qm-mint)" });
      ctx.shape(drawLayer, "text", { x: 486, y: 304, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-ink)" }, `Entropy S(ρ) = ${fmt(entropy, 3)} bits`);

      addReadout(ctx, [
        ["Bloch Radius |r|", fmt(rLen, 3)],
        ["Purity Tr(ρ²)", fmt(purity, 3), purity > 0.98 ? "var(--qm-mint)" : "var(--qm-gold)"],
        ["Entropy S(ρ)", `${fmt(entropy, 3)} bits`],
      ]);

      setStatus(ctx, rLen > 0.98 ? "On the surface! Pure state with Tr(ρ²) = 1.00." : rLen < 0.05 ? "Center I/2! Maximally mixed (Tr(ρ²)=0.50, 1 bit entropy)." : `Inside Bloch ball: mixed state purity = ${fmt(purity, 2)}.`, "good");
    }

    ctrlRow(ctx, [
      ctx.btn("Pure |+⟩", () => { rx = 1; rz = 0; ctx.sfx.chime(); render(); }, { className: "qm-btn-sky" }),
      ctx.btn("50% Mixed", () => { rx = 0.5; rz = 0; ctx.sfx.pop(); render(); }, { className: "qm-btn-amber" }),
      ctx.btn("Max Mixed I/2", () => { rx = 0; rz = 0; ctx.sfx.pop(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 5.2: Partial Trace & Entanglement Entropy S(rho_A)
  function mountPartialTraceEntropy(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Two-qubit Schmidt state partial trace and entanglement entropy curve", "0 0 640 400");
    ctx.stage.append(svg);

    let thetaDeg = 45; // 0 .. 90 -> cos(theta)|00> + sin(theta)|11>
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 336;
    const gx1 = 588;
    const gy0 = 310;
    const thToX = (deg) => lerp(gx0, gx1, deg / 90);
    const xToTh = (x) => clamp(Math.round(((x - gx0) / (gx1 - gx0)) * 90), 0, 90);

    const thHandle = ctx.handle(handleLayer, thToX(thetaDeg), gy0, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag Schmidt angle theta" },
      onDrag: {
        onMove: (px) => {
          thetaDeg = xToTh(px);
          ctx.sfx.tone(240 + Math.sin((thetaDeg * Math.PI) / 90) * 240, 0.03);
          render();
        },
      },
    });

    function binEnt(p) {
      if (p <= 1e-6 || p >= 1 - 1e-6) return 0;
      return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const rad = (thetaDeg * Math.PI) / 180;
      const c = Math.cos(rad);
      const s = Math.sin(rad);
      const p0 = c * c;
      const p1 = s * s;
      const S_A = binEnt(p0);
      const purityA = p0 * p0 + p1 * p1;

      // Left card: Reduced matrix rho_A = diag(cos^2, sin^2)
      ctx.shape(drawLayer, "rect", { x: 36, y: 44, width: 274, height: 312, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 173, y: 74, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-ink)" }, "Reduced State ρ_A = Tr_B(ρ_AB)");
      ctx.shape(drawLayer, "text", { x: 173, y: 100, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--qm-violet)" }, `${fmt(c)}|00⟩ + ${fmt(s)}|11⟩`);

      const mat = [
        [72, 126, fmt(p0), "var(--qm-blue-fill)", "var(--qm-blue-ink)"],
        [176, 126, "0.00", "var(--qm-panel)", "var(--qm-muted)"],
        [72, 184, "0.00", "var(--qm-panel)", "var(--qm-muted)"],
        [176, 184, fmt(p1), "var(--qm-gold-fill)", "var(--qm-gold-ink)"],
      ];
      for (const [bx, by, txt, fill, ink] of mat) {
        ctx.shape(drawLayer, "rect", { x: bx, y: by, width: 96, height: 50, rx: 10, fill, stroke: "var(--qm-panel-stroke)" });
        ctx.shape(drawLayer, "text", { x: bx + 48, y: by + 31, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: ink }, txt);
      }
      ctx.shape(drawLayer, "text", { x: 173, y: 278, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-mint)" }, `S(ρ_A) = ${fmt(S_A, 3)} bits`);
      ctx.shape(drawLayer, "text", { x: 173, y: 310, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--qm-muted)" }, `Tr(ρ_A²) = ${fmt(purityA, 3)}`);

      // Right: Entropy curve vs theta
      ctx.shape(drawLayer, "text", { x: 462, y: 66, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "Entanglement Entropy S(ρ_A)");
      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: gx0, y1: 92, x2: gx0, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });

      let dS = `M ${gx0} ${gy0}`;
      for (let deg = 0; deg <= 90; deg += 2) {
        const px = thToX(deg);
        const py = gy0 - binEnt(Math.cos((deg * Math.PI) / 180) ** 2) * 196;
        dS += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dS, fill: "none", stroke: "var(--qm-mint)", "stroke-width": 3.2 });

      const cx = thToX(thetaDeg);
      const cy = gy0 - S_A * 196;
      ctx.shape(drawLayer, "circle", { cx, cy, r: 6.5, fill: "var(--qm-gold-stroke)" });
      moveHandle(thHandle, cx, gy0, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Schmidt Angle θ", `${thetaDeg}°`],
        ["Subsystem Entropy S(ρ_A)", `${fmt(S_A, 3)} bits`, S_A > 0.98 ? "var(--qm-mint)" : "var(--qm-blue)"],
        ["Subsystem Purity", fmt(purityA, 3)],
      ]);

      setStatus(ctx, S_A < 0.02 ? "Product state! Pure A, zero entanglement." : S_A > 0.98 ? "Maximal Bell entanglement! Alice alone looks 50/50 mixed!" : `Entanglement S(ρ_A) = ${fmt(S_A, 2)} bits.`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0, "0° (Product)"],
          [22, "22°"],
          [45, "45° (Bell 1 bit)"],
          [90, "90° (Product)"],
        ],
        thetaDeg,
        (v) => {
          thetaDeg = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  // 5.3: Bell CHSH 2*sqrt(2) Game
  function mountBellChsh(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("CHSH Bell inequality angle dials for Alice and Bob reaching 2 sqrt(2)", "0 0 640 400");
    ctx.stage.append(svg);

    let a1 = 0;
    let a2 = 90;
    let b1 = 45;
    let b2 = -45;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const dialR = 64;
    const aCx = 158;
    const aCy = 156;
    const bCx = 482;
    const bCy = 156;

    const b1Handle = ctx.handle(handleLayer, bCx + dialR * Math.sin((b1 * Math.PI) / 180), bCy - dialR * Math.cos((b1 * Math.PI) / 180), {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag Bob analyzer angle b" },
      onDrag: {
        onMove: (px, py) => {
          b1 = Math.round((Math.atan2(px - bCx, bCy - py) * 180) / Math.PI);
          const Sval = computeS();
          ctx.sfx.tone(240 + Math.abs(Sval) * 90, 0.03);
          render();
        },
      },
    });

    const a2Handle = ctx.handle(handleLayer, aCx + dialR * Math.sin((a2 * Math.PI) / 180), aCy - dialR * Math.cos((a2 * Math.PI) / 180), {
      color: "var(--qm-blue)",
      r: 12,
      hitR: 26,
      label: "a'",
      pulse: false,
      attrs: { "aria-label": "Drag Alice second analyzer angle a prime" },
      onDrag: {
        onMove: (px, py) => {
          a2 = Math.round((Math.atan2(px - aCx, aCy - py) * 180) / Math.PI);
          const Sval = computeS();
          ctx.sfx.tone(240 + Math.abs(Sval) * 90, 0.03);
          render();
        },
      },
    });

    // For |Phi+> measured at angles theta_A, theta_B in XZ plane: E(a,b) = cos(a - b)
    function corr(degA, degB) {
      return Math.cos(((degA - degB) * Math.PI) / 180);
    }

    function computeS() {
      return corr(a1, b1) + corr(a1, b2) + corr(a2, b1) - corr(a2, b2);
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const Sval = computeS();
      const absS = Math.abs(Sval);
      const beatsClassical = absS > 2.001;

      const dials = [
        { cx: aCx, cy: aCy, angs: [[a1, "a", "var(--qm-mint)"], [a2, "a'", "var(--qm-blue)"]], title: "Alice Angles", summary: `a = ${a1}° · a' = ${a2}°` },
        { cx: bCx, cy: bCy, angs: [[b1, "b", "var(--qm-gold-stroke)"], [b2, "b'", "var(--qm-violet)"]], title: "Bob Angles", summary: `b = ${b1}° · b' = ${b2}°` },
      ];
      for (const d of dials) {
        ctx.shape(drawLayer, "text", { x: d.cx, y: 54, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, d.title);
        ctx.shape(drawLayer, "circle", { cx: d.cx, cy: d.cy, r: dialR, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.6 });
        for (const [deg, _lbl, col] of d.angs) {
          const rad = (deg * Math.PI) / 180;
          const tx = d.cx + dialR * Math.sin(rad);
          const ty = d.cy - dialR * Math.cos(rad);
          drawArrow(ctx, drawLayer, d.cx, d.cy, tx, ty, col, 3.8);
        }
        ctx.shape(drawLayer, "text", { x: d.cx, y: 248, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-muted)" }, d.summary);
      }

      moveHandle(a2Handle, aCx + dialR * Math.sin((a2 * Math.PI) / 180), aCy - dialR * Math.cos((a2 * Math.PI) / 180), "var(--qm-blue)");
      moveHandle(b1Handle, bCx + dialR * Math.sin((b1 * Math.PI) / 180), bCy - dialR * Math.cos((b1 * Math.PI) / 180), "var(--qm-gold-stroke)");

      // CHSH Meter at bottom (0 to 2.828)
      ctx.shape(drawLayer, "rect", { x: 38, y: 274, width: 564, height: 84, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 320, y: 300, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: beatsClassical ? "var(--qm-mint)" : "var(--qm-ink)" },
        `|S| = ${fmt(absS, 3)}  (Classical ≤ 2.000 · Tsirelson 2√2 ≈ 2.828)`,
      );
      const barW = 460;
      const barX = 90;
      ctx.shape(drawLayer, "rect", { x: barX, y: 318, width: barW, height: 20, rx: 10, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "rect", { x: barX, y: 318, width: clamp((absS / 2.8285) * barW, 4, barW), height: 20, rx: 10, fill: beatsClassical ? "var(--qm-mint)" : "var(--qm-blue)" });
      const clX = barX + (2.0 / 2.8285) * barW;
      ctx.shape(drawLayer, "line", { x1: clX, y1: 312, x2: clX, y2: 344, stroke: "var(--qm-coral)", "stroke-width": 2.6 });

      addReadout(ctx, [
        ["Alice (a, a')", `${a1}°, ${a2}°`],
        ["Bob (b, b')", `${b1}°, ${b2}°`],
        ["CHSH |S|", fmt(absS, 3), beatsClassical ? "var(--qm-mint)" : "var(--qm-blue)"],
      ]);

      setStatus(ctx, absS > 2.8 ? "2.828 Tsirelson Peak! Quantum mechanics beats local realism!" : beatsClassical ? `Bell violated! |S| = ${fmt(absS, 2)} > 2.00!` : "Drag a' and b to push |S| past the red 2.00 classical wall!", beatsClassical ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.btn("🏆 Optimal (2√2)", () => { a1 = 0; a2 = 90; b1 = 45; b2 = -45; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Classical (0°,90°,0°,0°)", () => { a1 = 0; a2 = 90; b1 = 0; b2 = 0; ctx.sfx.pop(); render(); }, { className: "qm-btn-amber" }),
    ]);

    render();
  }

  // 5.4: Quantum Fourier Transform & Phase Estimation
  function mountQftPhaseEst(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Quantum Fourier Transform phase estimation spectrum across precision qubits", "0 0 640 400");
    ctx.stage.append(svg);

    let phi = 0.375; // 0 .. 1
    let mQubits = 3; // 2, 3, 4 -> N = 4, 8, 16

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const dialCx = 132;
    const dialCy = 186;
    const dialR = 68;
    const phiHandle = ctx.handle(handleLayer, dialCx + dialR * Math.cos(2 * Math.PI * phi), dialCy - dialR * Math.sin(2 * Math.PI * phi), {
      color: "var(--qm-violet)",
      r: 12,
      hitR: 26,
      label: "φ",
      pulse: true,
      attrs: { "aria-label": "Drag eigenphase phi on unit circle" },
      onDrag: {
        onMove: (px, py) => {
          const ang = Math.atan2(dialCy - py, px - dialCx);
          phi = ((ang / (2 * Math.PI)) % 1 + 1) % 1;
          ctx.sfx.tone(240 + phi * 280, 0.03);
          render();
        },
      },
    });

    function qpeProb(k, N) {
      const diff = N * phi - k;
      if (Math.abs(Math.sin(Math.PI * diff)) < 1e-6) {
        return Math.abs(Math.round(diff) % N) === 0 ? 1 : 0;
      }
      const num = Math.sin(Math.PI * diff) ** 2;
      const den = N * N * Math.sin((Math.PI * diff) / N) ** 2;
      return clamp(num / Math.max(1e-9, den), 0, 1);
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const N = 1 << mQubits;
      const ang = 2 * Math.PI * phi;

      // Left eigenphase dial
      ctx.shape(drawLayer, "text", { x: dialCx, y: 54, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "Eigenphase e^{2πiφ}");
      ctx.shape(drawLayer, "circle", { cx: dialCx, cy: dialCy, r: dialR, fill: "var(--qm-violet-fill)", stroke: "var(--qm-violet)", "stroke-width": 2 });
      const tx = dialCx + dialR * Math.cos(ang);
      const ty = dialCy - dialR * Math.sin(ang);
      drawArrow(ctx, drawLayer, dialCx, dialCy, tx, ty, "var(--qm-violet)", 4);
      moveHandle(phiHandle, tx, ty, "var(--qm-violet)");
      ctx.shape(drawLayer, "text", { x: dialCx, y: 292, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-violet)" }, `φ = ${fmt(phi, 3)}`);

      // Right QFT output spectrum
      ctx.shape(drawLayer, "rect", { x: 244, y: 44, width: 358, height: 312, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 423, y: 72, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, `QFT⁻¹ Spectrum (${mQubits} qubits · N = ${N})`);

      const baseY = 310;
      const slotW = 318 / N;
      const barW = Math.max(8, slotW * 0.68);
      let bestK = 0;
      let bestP = -1;
      for (let k = 0; k < N; k++) {
        const p = qpeProb(k, N);
        if (p > bestP) {
          bestP = p;
          bestK = k;
        }
        const bx = 264 + k * slotW + (slotW - barW) / 2;
        const bh = Math.max(2, p * 204);
        ctx.shape(drawLayer, "rect", { x: bx, y: baseY - bh, width: barW, height: bh, rx: 4, fill: p > 0.35 ? "var(--qm-mint)" : "var(--qm-blue)", opacity: p > 0.35 ? 0.95 : 0.65 });
        if (N <= 8 || k % 2 === 0) {
          ctx.shape(drawLayer, "text", { x: bx + barW / 2, y: baseY + 18, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "var(--qm-muted)" }, String(k));
        }
      }

      addReadout(ctx, [
        ["True Phase φ", fmt(phi, 4)],
        ["Peak Register k/N", `${bestK}/${N} = ${fmt(bestK / N, 4)}`],
        ["Peak Probability", `${(bestP * 100).toFixed(1)}%`, "var(--qm-mint)"],
      ]);

      setStatus(ctx, bestP > 0.98 ? `Exact binary hit! k/N = ${bestK}/${N} with 100% peak!` : `Peak at ${bestK}/${N} (${(bestP * 100).toFixed(0)}%) — add qubits m!`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [2, "m = 2"],
          [3, "m = 3"],
          [4, "m = 4"],
        ],
        mQubits,
        (v) => {
          mQubits = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("φ = 3/8 (Exact)", () => { phi = 0.375; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("φ = 1/3 (Irrat.)", () => { phi = 1 / 3; ctx.sfx.pop(); render(); }, { className: "qm-btn-amber" }),
    ]);

    render();
  }

  // 5.5 (PRESERVED): Grover Search Amplification
  function mountGroverSearch(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Grover amplitude amplification bar chart with oracle flip and diffusion about the mean", "0 0 640 400");
    ctx.stage.append(svg);

    let N = 4;
    let target = 2;
    let amps = [];
    let nextPhase = "oracle";
    let iters = 0;

    function resetUniform() {
      const val = 1 / Math.sqrt(N);
      amps = Array.from({ length: N }, () => val);
      nextPhase = "oracle";
      iters = 0;
    }

    function stepOracle() {
      amps[target] = -amps[target];
      nextPhase = "diffusion";
      ctx.sfx.pop();
    }

    function stepDiffusion() {
      const mean = amps.reduce((s, v) => s + v, 0) / N;
      amps = amps.map((v) => 2 * mean - v);
      nextPhase = "oracle";
      iters++;
      ctx.sfx.chime();
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitLayer = ctx.shape(svg, "g", {});

    function render() {
      drawLayer.replaceChildren();
      hitLayer.replaceChildren();

      ctx.shape(drawLayer, "rect", { x: 18, y: 20, width: 604, height: 360, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });

      const zeroY = 232;
      const barScale = 148;
      ctx.shape(drawLayer, "line", { x1: 52, y1: zeroY, x2: 590, y2: zeroY, stroke: "var(--qm-axis)", "stroke-width": 2 });

      const mean = amps.reduce((s, v) => s + v, 0) / N;
      const meanY = zeroY - mean * barScale;
      ctx.shape(drawLayer, "line", { x1: 52, y1: meanY, x2: 590, y2: meanY, stroke: "var(--qm-violet)", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "line", { x1: 448, y1: 42, x2: 472, y2: 42, stroke: "var(--qm-violet)", "stroke-width": 2.4, "stroke-dasharray": "5 3" });
      ctx.shape(drawLayer, "text", { x: 478, y: 46, "text-anchor": "start", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-violet)" }, `Mean μ = ${fmt(mean)}`);

      const spanW = 504;
      const slotW = spanW / N;
      const barW = Math.min(64, slotW * 0.62);

      amps.forEach((a, i) => {
        const bx = 68 + i * slotW + (slotW - barW) / 2;
        const h = Math.abs(a) * barScale;
        const by = a >= 0 ? zeroY - h : zeroY;
        const isTarget = i === target;
        const col = isTarget ? "var(--qm-gold-stroke)" : "var(--qm-blue)";
        const fill = isTarget ? "var(--qm-gold-fill)" : "var(--qm-blue-fill)";

        ctx.shape(drawLayer, "rect", { x: bx, y: by, width: barW, height: Math.max(2, h), rx: 6, fill: col, opacity: isTarget ? 0.92 : 0.72 });
        ctx.shape(drawLayer, "rect", { x: bx - 4, y: 44, width: barW + 8, height: 312, rx: 8, fill: isTarget ? fill : "transparent", opacity: 0.25 });
        ctx.shape(drawLayer, "text", { x: bx + barW / 2, y: a >= 0 ? by - 8 : by + h + 16, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: isTarget ? "var(--qm-gold)" : "var(--qm-ink)" }, `${Math.round(a * a * 100)}%`);
        ctx.shape(drawLayer, "text", { x: bx + barW / 2, y: 352, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: isTarget ? "var(--qm-gold)" : "var(--qm-muted)" }, isTarget ? `★|${i}⟩` : `|${i}⟩`);

        const hit = ctx.shape(hitLayer, "rect", { x: bx - 6, y: 44, width: barW + 12, height: 316, fill: "transparent", class: "qm-clickable", "aria-label": `Select target item ${i}` });
        hit.addEventListener("click", () => { target = i; resetUniform(); ctx.sfx.pop(); render(); });
      });

      const pTarget = clamp(amps[target] * amps[target], 0, 1);
      const optIters = N === 4 ? 1 : 2;
      addReadout(ctx, [
        ["Search Space", `N = ${N} items (target ★|${target}⟩)`],
        ["Iterations Done", `${iters} (optimal ≈ ${optIters})`],
        ["Target Probability", `${(pTarget * 100).toFixed(1)}%`, "var(--qm-gold)"],
        ["Next Step", nextPhase === "oracle" ? "Oracle Flip (−1)" : "Diffusion (Reflect μ)"],
      ]);

      if (pTarget > 0.94) setStatus(ctx, `Target ★|${target}⟩ boosted to ${(pTarget * 100).toFixed(1)}% in ${iters} step(s)!`, "good");
      else setStatus(ctx, "Tap Oracle Flip then Diffusion Reflect (or tap any bar)!", "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup([[4, "N = 4"], [8, "N = 8"]], N, (v) => { N = Number(v); if (target >= N) target = N - 1; resetUniform(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("① Oracle Flip", () => { stepOracle(); render(); }, { className: "qm-btn-amber" }),
      ctx.btn("② Diffusion Reflect", () => { stepDiffusion(); render(); }, { className: "qm-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⚡ Full Step (O+D)", () => { if (nextPhase === "oracle") stepOracle(); stepDiffusion(); render(); }, { primary: true }),
      ctx.btn("↺ Reset", () => { resetUniform(); ctx.sfx.pop(); render(); }, { className: "qm-btn-mint" }),
    ]);

    resetUniform();
    render();
  }

  // 5.6 (PRESERVED): Deutsch-Jozsa One-Shot Oracle
  function mountDeutschOracle(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Deutsch-Jozsa 2-qubit quantum circuit solving constant vs balanced oracle in 1 query", "0 0 640 400");
    ctx.stage.append(svg);

    let oracle = "bal01";
    let step = 3;

    function oracleFn(x) {
      if (oracle === "const0") return 0;
      if (oracle === "const1") return 1;
      if (oracle === "bal01") return x;
      return 1 - x;
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 18, y: 20, width: 604, height: 360, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });

      const f0 = oracleFn(0);
      const f1 = oracleFn(1);
      const isBalanced = f0 !== f1;
      const s0 = f0 === 0 ? "+1" : "−1";
      const s1 = f1 === 0 ? "+1" : "−1";

      const y0 = 132;
      const y1 = 238;
      ctx.shape(drawLayer, "line", { x1: 76, y1: y0, x2: 530, y2: y0, stroke: "var(--qm-axis)", "stroke-width": 2.6 });
      ctx.shape(drawLayer, "line", { x1: 76, y1: y1, x2: 530, y2: y1, stroke: "var(--qm-axis)", "stroke-width": 2.6 });
      ctx.shape(drawLayer, "text", { x: 46, y: y0 + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-blue)" }, "|0⟩");
      ctx.shape(drawLayer, "text", { x: 46, y: y1 + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-gold)" }, "|1⟩");

      for (const y of [y0, y1]) {
        ctx.shape(drawLayer, "rect", { x: 132, y: y - 24, width: 48, height: 48, rx: 10, fill: step >= 1 ? "var(--qm-blue-fill)" : "var(--qm-panel-alt)", stroke: step >= 1 ? "var(--qm-blue)" : "var(--qm-grid)", "stroke-width": 2.4 });
        ctx.shape(drawLayer, "text", { x: 156, y: y + 6, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--qm-ink)" }, "H");
      }

      ctx.shape(drawLayer, "rect", { x: 234, y: y0 - 30, width: 140, height: y1 - y0 + 60, rx: 14, fill: step >= 2 ? "var(--qm-violet-fill)" : "var(--qm-panel-alt)", stroke: step >= 2 ? "var(--qm-violet)" : "var(--qm-grid)", "stroke-width": 2.6 });
      ctx.shape(drawLayer, "text", { x: 304, y: 176, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "var(--qm-violet)" }, "Oracle U_f");
      ctx.shape(drawLayer, "text", { x: 304, y: 200, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--qm-ink)" }, step >= 2 ? `Kickback (${s0}, ${s1})` : "Hidden f(x)");

      ctx.shape(drawLayer, "rect", { x: 416, y: y0 - 24, width: 48, height: 48, rx: 10, fill: step >= 3 ? "var(--qm-mint-fill)" : "var(--qm-panel-alt)", stroke: step >= 3 ? "var(--qm-mint)" : "var(--qm-grid)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "text", { x: 440, y: y0 + 6, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--qm-ink)" }, "H");

      const outState = step < 3 ? "|?⟩" : isBalanced ? "|1⟩" : "|0⟩";
      const outCol = step < 3 ? "var(--qm-muted)" : isBalanced ? "var(--qm-gold)" : "var(--qm-mint)";
      ctx.shape(drawLayer, "rect", { x: 500, y: y0 - 28, width: 96, height: 56, rx: 14, fill: step >= 3 ? (isBalanced ? "var(--qm-gold-fill)" : "var(--qm-mint-fill)") : "var(--qm-panel-alt)", stroke: outCol, "stroke-width": 2.4 });
      ctx.shape(drawLayer, "text", { x: 548, y: y0 + 6, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: outCol }, outState);

      const desc =
        step === 0 ? "Start: |0⟩ ⊗ |1⟩"
          : step === 1 ? "After H⊗H: (|0⟩+|1⟩)/√2 ⊗ (|0⟩−|1⟩)/√2"
          : step === 2 ? `After U_f: (${s0}|0⟩ ${s1}|1⟩)/√2 ⊗ |−⟩`
          : isBalanced ? "100% |1⟩ → BALANCED in 1 quantum query!" : "100% |0⟩ → CONSTANT in 1 quantum query!";

      ctx.shape(drawLayer, "rect", { x: 56, y: 298, width: 528, height: 60, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 320, y: 334, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: step >= 3 ? outCol : "var(--qm-ink)" }, desc);

      addReadout(ctx, [
        ["Secret Oracle", `f(0)=${f0}, f(1)=${f1}`],
        ["Oracle Type", isBalanced ? "Balanced (f(0)≠f(1))" : "Constant (f(0)=f(1))"],
        ["Queries Used", step >= 2 ? "1 quantum query (vs 2 classical!)" : "0"],
        ["Measured q₀", step >= 3 ? (isBalanced ? "100% |1⟩" : "100% |0⟩") : "Pending H"],
      ]);

      setStatus(ctx, step >= 3 ? (isBalanced ? "Measured |1⟩! Oracle is Balanced in ONE shot!" : "Measured |0⟩! Oracle is Constant in ONE shot!") : "Step through H → Oracle → H!", step >= 3 ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup([["const0", "Const 0"], ["const1", "Const 1"], ["bal01", "Bal (x)"], ["bal10", "Bal (1−x)"]], oracle, (v) => { oracle = v; step = 3; render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⚡ Run 1-Shot", () => { step = 3; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Step ▶", () => { step = (step + 1) % 4; ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
      ctx.btn("↺ Reset", () => { step = 0; ctx.sfx.pop(); render(); }, { className: "qm-btn-mint" }),
    ]);

    render();
  }

  // 5.7: Shor Period-Finding Modular Wave
  function mountShorPeriod(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Shor modular exponentiation a^x mod N and QFT frequency peaks", "0 0 640 400");
    ctx.stage.append(svg);

    let N = 15;
    let baseA = 7; // coprime to 15 (7 -> r=4, 2 -> r=4, 4 -> r=2)
    let cursorX = 8;

    function gcd(a, b) {
      let x = Math.abs(a), y = Math.abs(b);
      while (y) [x, y] = [y, x % y];
      return x || 1;
    }

    function modPow(a, e, m) {
      let res = 1;
      let cur = a % m;
      for (let i = 0; i < e; i++) res = (res * cur) % m;
      return res;
    }

    function findPeriod(a, m) {
      let cur = a % m;
      for (let r = 1; r <= m; r++) {
        if (cur === 1) return r;
        cur = (cur * a) % m;
      }
      return 1;
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const scanHandle = ctx.handle(handleLayer, 320, 328, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "k",
      pulse: true,
      attrs: { "aria-label": "Drag QFT frequency cursor k" },
      onDrag: {
        onMove: (px) => {
          cursorX = clamp(Math.round(((px - 60) / 520) * 15), 0, 15);
          ctx.sfx.tone(240 + cursorX * 22, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const r = findPeriod(baseA, N);
      const half = r % 2 === 0 ? modPow(baseA, r / 2, N) : 0;
      const f1 = r % 2 === 0 ? gcd(half - 1, N) : 1;
      const f2 = r % 2 === 0 ? gcd(half + 1, N) : 1;

      ctx.shape(drawLayer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--qm-ink)" }, `Modular Sequence f(x) = ${baseA}^x mod ${N} (Period r = ${r})`);

      // Top panel: f(x) dots for x=0..15
      const gx0 = 64;
      const gx1 = 576;
      const topBase = 174;
      ctx.shape(drawLayer, "line", { x1: gx0, y1: topBase, x2: gx1, y2: topBase, stroke: "var(--qm-axis)", "stroke-width": 1.8 });
      for (let x = 0; x < 16; x++) {
        const val = modPow(baseA, x, N);
        const px = lerp(gx0, gx1, x / 15);
        const py = topBase - (val / N) * 102;
        ctx.shape(drawLayer, "line", { x1: px, y1: topBase, x2: px, y2: py, stroke: "var(--qm-blue)", "stroke-width": 2.4 });
        ctx.shape(drawLayer, "circle", { cx: px, cy: py, r: 4.5, fill: x % r === 0 ? "var(--qm-gold-stroke)" : "var(--qm-blue)" });
      }

      // Bottom panel: QFT frequency spikes at multiples of M/r (M=16)
      const botBase = 328;
      ctx.shape(drawLayer, "line", { x1: gx0, y1: botBase, x2: gx1, y2: botBase, stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 320, y: 204, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-violet)" }, `QFT Spectrum Peaks at k ≈ j·(16/${r})`);

      for (let k = 0; k < 16; k++) {
        // Discrete Fourier magnitude of periodic delta train
        let re = 0, im = 0;
        for (let x = 0; x < 16; x += r) {
          const ang = (2 * Math.PI * k * x) / 16;
          re += Math.cos(ang);
          im += Math.sin(ang);
        }
        const mag = Math.hypot(re, im) / Math.ceil(16 / r);
        const px = lerp(gx0, gx1, k / 15);
        const bh = Math.max(2, mag * 96);
        ctx.shape(drawLayer, "rect", { x: px - 8, y: botBase - bh, width: 16, height: bh, rx: 4, fill: k === cursorX ? "var(--qm-gold-stroke)" : mag > 0.4 ? "var(--qm-mint)" : "var(--qm-grid)" });
      }
      moveHandle(scanHandle, lerp(gx0, gx1, cursorX / 15), botBase, "var(--qm-gold-stroke)");

      const hasFactors = f1 > 1 && f1 < N;
      addReadout(ctx, [
        ["Base & Modulus", `a = ${baseA}, N = ${N}`],
        ["Quantum Period r", `${r} (Cursor k=${cursorX})`],
        ["Factors gcd(a^{r/2}±1,N)", hasFactors ? `${f1} × ${N / f1}` : `Even r needed (r=${r})`, hasFactors ? "var(--qm-mint)" : "var(--qm-gold)"],
      ]);

      setStatus(ctx, hasFactors ? `Period r=${r} factors ${N} = ${f1} × ${N / f1}!` : `Period r=${r}: try another coprime base a!`, hasFactors ? "good" : "warn");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [7, "15 (a=7)"],
          [2, "15 (a=2)"],
          [4, "15 (a=4)"],
          [21, "21 (a=2)"],
        ],
        baseA,
        (v) => {
          const val = Number(v);
          if (val === 21) {
            N = 21;
            baseA = 2;
          } else {
            N = 15;
            baseA = val;
          }
          ctx.sfx.chime();
          render();
        },
      ),
    ]);

    render();
  }

  // 5.8: Quantum Harmonic Coherent States
  function mountCoherentStates(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Glauber coherent state in phase space and Poisson photon number bars", "0 0 640 400");
    ctx.stage.append(svg);

    let reA = 1.4;
    let imA = 0.8;

    const cx = 186;
    const cy = 200;
    const scale = 42; // px per unit alpha
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const alphaHandle = ctx.handle(handleLayer, cx + reA * scale, cy - imA * scale, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag coherent amplitude alpha in phase space" },
      onDrag: {
        onMove: (px, py) => {
          reA = clamp((px - cx) / scale, -2.5, 2.5);
          imA = clamp((cy - py) / scale, -2.5, 2.5);
          ctx.sfx.tone(240 + (reA * reA + imA * imA) * 35, 0.03);
          render();
        },
      },
    });

    function poisson(mean, n) {
      let p = Math.exp(-mean);
      for (let i = 1; i <= n; i++) p *= mean / i;
      return p;
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const meanN = reA * reA + imA * imA;

      ctx.shape(drawLayer, "text", { x: cx, y: 48, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "Phase Space (Re α, Im α)");
      ctx.shape(drawLayer, "line", { x1: cx - 120, y1: cy, x2: cx + 120, y2: cy, stroke: "var(--qm-grid)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "line", { x1: cx, y1: cy - 120, x2: cx, y2: cy + 120, stroke: "var(--qm-grid)", "stroke-width": 1.5 });

      const ax = cx + reA * scale;
      const ay = cy - imA * scale;
      // Uncertainty circle of radius 0.5 around alpha
      ctx.shape(drawLayer, "circle", { cx: ax, cy: ay, r: 0.5 * scale, fill: "var(--qm-blue-fill)", stroke: "var(--qm-blue)", "stroke-width": 2 });
      drawArrow(ctx, drawLayer, cx, cy, ax, ay, "var(--qm-gold-stroke)", 3.5);
      moveHandle(alphaHandle, ax, ay, "var(--qm-gold-stroke)");

      // Right: Poisson photon number distribution P(n)
      ctx.shape(drawLayer, "rect", { x: 344, y: 44, width: 258, height: 312, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 473, y: 72, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-ink)" }, `Photon Counts P(n) (⟨n⟩=${fmt(meanN, 2)})`);

      const baseY = 310;
      const slotW = 224 / 10;
      for (let n = 0; n < 10; n++) {
        const p = poisson(meanN, n);
        const bx = 362 + n * slotW + 2;
        const bh = Math.max(2, p * 210);
        ctx.shape(drawLayer, "rect", { x: bx, y: baseY - bh, width: slotW - 5, height: bh, rx: 4, fill: "var(--qm-mint)" });
        ctx.shape(drawLayer, "text", { x: bx + (slotW - 5) / 2, y: baseY + 18, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "var(--qm-muted)" }, String(n));
      }

      addReadout(ctx, [
        ["Amplitude α", `${fmt(reA, 2)} + ${fmt(imA, 2)}i`],
        ["Mean Photons |α|²", fmt(meanN, 2), "var(--qm-mint)"],
        ["Uncertainty Δx·Δp", "0.50 ℏ (Minimum!)"],
      ]);

      setStatus(ctx, `|α|² = ${fmt(meanN, 2)} photons! Minimum-uncertainty coherent laser blob.`, "good");
    }

    ctrlRow(ctx, [
      ctx.btn("Vacuum |0⟩", () => { reA = 0; imA = 0; ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
      ctx.btn("⟨n⟩ = 2.0", () => { reA = Math.SQRT2; imA = 0; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("⟨n⟩ = 4.0", () => { reA = 2.0; imA = 0; ctx.sfx.chime(); render(); }, { className: "qm-btn-amber" }),
    ]);

    render();
  }

  // 5.9: Fermi's Golden Rule & Rabi Oscillations
  function mountFermiRabi(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Rabi oscillations versus Fermi Golden Rule continuum decay", "0 0 640 400");
    ctx.stage.append(svg);

    let detuning = 0.0; // -2.5 .. 2.5
    let omega = 1.4; // 0.4 .. 2.6
    let mode = "rabi"; // "rabi" | "fermi"

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 72;
    const gx1 = 588;
    const gy0 = 316;
    const dHandle = ctx.handle(handleLayer, (gx0 + gx1) / 2, gy0 - 190, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "Δ",
      pulse: true,
      attrs: { "aria-label": "Drag detuning Delta and drive coupling Omega" },
      onDrag: {
        onMove: (px, py) => {
          detuning = clamp(((px - (gx0 + gx1) / 2) / 220) * 2.5, -2.5, 2.5);
          omega = clamp((gy0 - py) / 90, 0.4, 2.6);
          ctx.sfx.tone(240 + (omega / (Math.abs(detuning) + 1)) * 140, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const eff = Math.sqrt(omega * omega + detuning * detuning);
      const maxAmp = (omega * omega) / (eff * eff);
      const gamma = 0.5 * omega * omega; // golden rule rate proportional to |V|^2

      ctx.shape(drawLayer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" },
        mode === "rabi" ? `Rabi Flopping: P₁(t) = (Ω²/Ω_eff²) sin²(Ω_eff t/2)` : `Fermi's Golden Rule: P₀(t) = exp(−Γt)  (Γ ∝ |V|²)`,
      );

      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: gx0, y1: 72, x2: gx0, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });

      let dCurve = `M ${gx0} ${mode === "rabi" ? gy0 : gy0 - 210}`;
      for (let i = 1; i <= 140; i++) {
        const t = (i / 140) * 10;
        const p = mode === "rabi" ? maxAmp * Math.sin((eff * t) / 2) ** 2 : Math.exp(-gamma * t);
        const px = lerp(gx0, gx1, i / 140);
        const py = gy0 - p * 210;
        dCurve += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dCurve, fill: "none", stroke: mode === "rabi" ? "var(--qm-blue)" : "var(--qm-mint)", "stroke-width": 3.2 });

      const hx = (gx0 + gx1) / 2 + (detuning / 2.5) * 220;
      const hy = gy0 - omega * 90;
      moveHandle(dHandle, clamp(hx, gx0 + 20, gx1 - 20), clamp(hy, 80, gy0 - 20), "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Detuning Δ / Drive Ω", `${fmt(detuning, 2)} / ${fmt(omega, 2)}`],
        [mode === "rabi" ? "Peak Transfer" : "Golden Rule Rate Γ", mode === "rabi" ? `${(maxAmp * 100).toFixed(1)}%` : `${fmt(gamma, 2)} s⁻¹`, "var(--qm-mint)"],
        ["Rabi Frequency Ω_eff", fmt(eff, 2)],
      ]);

      setStatus(ctx, mode === "rabi" ? (Math.abs(detuning) < 0.15 ? "On resonance (Δ=0)! 100% Rabi population swap!" : `Detuned Δ=${fmt(detuning, 2)}: peak drops to ${(maxAmp * 100).toFixed(0)}%.`) : `Continuum bath turns Rabi flops into decay Γ=${fmt(gamma, 2)}.`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["rabi", "Rabi 2-Level"],
          ["fermi", "Golden Rule"],
        ],
        mode,
        (v) => {
          mode = v;
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🎯 Tune Resonance (Δ=0)", () => { detuning = 0; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "density-matrix-purity",
      tier: "ms",
      icon: "🎯",
      title: "Density Matrices ρ & Purity",
      prompt: "Drag the state vector inside the Bloch disk to see pure surface states vs mixed interior matrices ρ!",
      speech: {
        en: "Drag the state arrow inside the Bloch disk! Moving inward shrinks off-diagonal coherence and lowers purity Tr rho squared toward one half.",
        fr: "Glisse le vecteur à l'intérieur du disque de Bloch ! Plus on s'approche du centre, plus la pureté diminue.",
        zh: "把状态箭头拖进布洛赫圆盘内部！越靠近中心，非对角相干项越小，纯度越接近二分之一。",
        yue: "將狀態箭嘴拖入布洛赫圓盤入面！越近中心，非對角相干項越細，純度越接近二分之一。",
      },
      biggerIdea: {
        summary: "When we know a qubit's exact wave, it sits on the bright skin of the Bloch globe. When classical uncertainty or noise creeps in, the state shrinks into the foggy interior!",
        formula: "ρ = ½(I + r·σ),  Tr(ρ²) = ½(1 + |r|²) ∈ [½, 1],  S(ρ) = −Tr(ρ log₂ ρ)",
        note: "Off-diagonal elements ρ₀₁ measure quantum coherence; classical coin tosses have ρ₀₁ = 0.",
      },
      mount: mountDensityPurity,
    },
    {
      id: "partial-trace-entanglement",
      tier: "ms",
      icon: "🔗",
      title: "Partial Trace & Entropy S(ρ_A)",
      prompt: "Drag Schmidt angle θ of cosθ|00⟩ + sinθ|11⟩ to watch reduced matrix ρ_A and entanglement entropy peak at 1 bit!",
      speech: {
        en: "Drag Schmidt angle theta! Tracing out partner B turns a pure entangled pair into a mixed subsystem A with one bit of entropy at forty-five degrees.",
        fr: "Glisse l'angle de Schmidt thêta pour calculer la trace partielle et l'entropie d'intrication.",
        zh: "拖动施密特角 θ！对伙伴 B 求偏迹后，纯纠缠态的局部子系统 A 会变成最大混态，纠缠熵达到 1 比特。",
        yue: "拖動施密特角 θ！對夥伴 B 求偏跡之後，純糾纏態嘅局部子系統 A 會變成最大混態，糾纏熵達到 1 位元。",
      },
      biggerIdea: {
        summary: "Even when Alice and Bob share a single crystal-clear pure state together, ignoring Bob leaves Alice looking completely noisy! That local uncertainty measures their entanglement.",
        formula: "ρ_A = Tr_B(|ψ_AB⟩⟨ψ_AB|) = cos²θ|0⟩⟨0| + sin²θ|1⟩⟨1|,  S(ρ_A) = H₂(cos²θ)",
        note: "Von Neumann entropy of the reduced state is the canonical measure of bipartite pure-state entanglement.",
      },
      mount: mountPartialTraceEntropy,
    },
    {
      id: "bell-chsh-game",
      tier: "ms",
      icon: "🎲",
      title: "Bell CHSH 2√2 Correlation",
      prompt: "Drag Alice's and Bob's analyzer dials a' and b to push the CHSH score |S| past 2.0 up to Tsirelson's 2√2!",
      speech: {
        en: "Drag Alice and Bob's analyzer angles to violate Bell's classical two point zero bound and reach Tsirelson's two root two.",
        fr: "Fais tourner les analyseurs d'Alice et Bob pour dépasser la borne classique 2 et atteindre 2 racine de 2.",
        zh: "拖动爱丽丝和鲍勃的测量角度，突破经典贝尔不等式上限 2.0，达到量子力学极值 2 根号 2！",
        yue: "拖動愛麗絲同鮑勃嘅測量角度，衝破經典貝爾不等式上限 2.0，到達量子極值 2 開方 2！",
      },
      biggerIdea: {
        summary: "Any theory built out of pre-written secret coin instructions can never score above 2.0 in the CHSH game. Entangled quantum pairs sail right past it to 2.828!",
        formula: "S = E(a,b) + E(a,b') + E(a',b) − E(a',b'),  |S|_LHV ≤ 2 < 2√2 ≈ 2.828",
        note: "Optimal angles (0°, 90°, 45°, −45°) give 3·cos(45°) − cos(135°) = 2√2.",
      },
      mount: mountBellChsh,
    },
    {
      id: "qft-phase-estimation",
      tier: "ms",
      icon: "🌀",
      title: "QFT & Phase Estimation",
      prompt: "Drag eigenphase φ around the unit circle and increase precision qubits m to watch QFT interference sharpen!",
      speech: {
        en: "Drag the eigenphase phi and switch qubit precision m! Inverse QFT focuses interference into a sharp binary spike.",
        fr: "Glisse la phase propre phi et augmente le nombre de qubits m pour affiner le pic de la transformée de Fourier quantique.",
        zh: "拖动本征相位 φ 并增加量子比特精度 m，观察逆量子傅里叶变换怎样把概率集中到尖锐峰值！",
        yue: "拖動本徵相位 φ 並增加量子位元精度 m，睇下逆量子傅里葉變換點樣將概率集中到尖銳峰值！",
      },
      biggerIdea: {
        summary: "Phase estimation spins m clock hands at speeds 1×, 2×, 4×, 8× and passes them through an inverse Quantum Fourier Transform—making all ripples pile onto the exact binary readout!",
        formula: "QFT|x⟩ = N^{−1/2} Σ_k e^{2πixk/N} |k⟩,  P(k) = sin²(π(Nφ−k)) / (N² sin²(π(Nφ−k)/N))",
        note: "QPE is the core subroutine inside Shor's factoring algorithm and quantum chemistry eigenvalue solvers.",
      },
      mount: mountQftPhaseEst,
    },
    {
      id: "grover-amplitude-amp",
      tier: "ms",
      icon: "🔍",
      title: "Grover Search Amplification",
      prompt: "Flip the secret item's sign with the Oracle, then reflect everyone around the mean μ to tower toward 100%!",
      speech: {
        en: "Flip the marked item upside down with the oracle, then reflect every bar across the mean to amplify the target in square root of N steps.",
        fr: "Inverse le signe de l'élément caché avec l'oracle, puis reflète toutes les barres autour de la moyenne pour amplifier la cible.",
        zh: "先用神谕把目标振幅翻负，再围绕平均值做扩散反射，在根号 N 步内把目标概率放大到接近百分百。",
        yue: "先用神諭將目標振幅反轉為負，再圍繞平均值做擴散反射，喺開方 N 步內將目標概率放大到接近百分百。",
      },
      biggerIdea: {
        summary: "Flipping one bar upside down pulls the average down just a hair—so reflecting every bar over that lowered average vaults the marked item high into the sky!",
        formula: "G = (2|s⟩⟨s| − I) O,  k_opt ≈ (π/4)√N  (100% at k=1 for N=4; 94.5% at k=2 for N=8)",
        note: "Amplitude amplification achieves the provably optimal O(√N) quadratic speedup over unstructured O(N) classical search.",
      },
      mount: mountGroverSearch,
    },
    {
      id: "deutsch-jozsa-oracle",
      tier: "ms",
      icon: "⚡",
      title: "Deutsch-Jozsa One-Shot Oracle",
      prompt: "Hide any constant or balanced rule inside U_f and discover which kind it is in just ONE quantum query!",
      speech: {
        en: "Pick a secret constant or balanced oracle and run H, Oracle, H to identify it in a single quantum query via phase kickback.",
        fr: "Choisis un oracle constant ou équilibré et exécute H, Oracle, H pour le reconnaître en une seule requête quantique.",
        zh: "选一个秘密的常函数或平衡函数黑盒，通过相位反冲，只需一次量子查询就能百分百分辨。",
        yue: "揀一個秘密常數或者平衡函數黑盒，靠相位反衝，只需要一次量子查詢就可以百分百分辨。",
      },
      biggerIdea: {
        summary: "A classical helper must check both 0 and 1 to tell if a rule is constant or balanced. Quantum phase kickback evaluates both inputs in superposition and reads their difference in one shot.",
        formula: "U_f(|+⟩|−⟩) = ((-1)^{f(0)}|0⟩ + (-1)^{f(1)}|1⟩)/√2 ⊗ |−⟩  →  H maps to |f(0)⊕f(1)⟩",
        note: "Measured q₀ is deterministically |0⟩ for constant f(0)=f(1) and |1⟩ for balanced f(0)≠f(1).",
      },
      mount: mountDeutschOracle,
    },
    {
      id: "shor-period-finding",
      tier: "ms",
      icon: "🌊",
      title: "Shor Period-Finding Wave",
      prompt: "Scan the QFT frequency peaks of a^x mod N to extract the hidden period r and crack N into prime factors!",
      speech: {
        en: "Inspect the modular wave a to the x mod N and scan QFT frequency spikes to discover the period r that factors N.",
        fr: "Explore l'onde modulaire a puissance x modulo N et repère les pics de Fourier pour trouver la période r et factoriser N.",
        zh: "观察模幂波形 a^x mod N 并扫描量子傅里叶频谱峰，提取周期 r 来分解大合数 N。",
        yue: "觀察模冪波形 a^x mod N 同掃描量子傅里葉頻譜峰，抽出週期 r 來分解大合數 N。",
      },
      biggerIdea: {
        summary: "Multiplying mod N repeats in a hidden musical rhythm r. A Quantum Fourier Transform spots that rhythm in polynomial time, turning factoring into modular wave music!",
        formula: "f(x) = a^x mod N,  a^r ≡ 1 (mod N)  ⇒  factors gcd(a^{r/2} ± 1, N)",
        note: "Shor's algorithm achieves exponential speedup over known classical factoring algorithms, motivating post-quantum cryptography.",
      },
      mount: mountShorPeriod,
    },
    {
      id: "coherent-glauber-states",
      tier: "ms",
      icon: "🎈",
      title: "Harmonic Coherent States |α⟩",
      prompt: "Drag complex amplitude α in phase space to watch the Poisson photon distribution shift while ΔxΔp stays minimal!",
      speech: {
        en: "Drag complex amplitude alpha in phase space! Coherent states keep minimum uncertainty while their photon counts follow a Poisson bell curve.",
        fr: "Glisse l'amplitude complexe alpha dans l'espace des phases pour observer la distribution poissonienne des photons.",
        zh: "在相空间拖动复振幅 α！相干态保持最小不确定度，其光子数严格服从泊松分布。",
        yue: "喺相空間拖動複振幅 α！相干態保持最小不確定度，佢嘅光子數嚴格跟隨泊松分布。",
      },
      biggerIdea: {
        summary: "Coherent states |α⟩ are the closest quantum cousins to a swinging classical pendulum or steady laser beam: they glide smoothly in circles without spreading out!",
        formula: "a|α⟩ = α|α⟩,  |α⟩ = e^{−|α|²/2} Σ (α^n / √n!) |n⟩,  P(n) = e^{−|α|²}|α|^{2n}/n!",
        note: "Superpositions of |α⟩ and |−α⟩ form optical Schrödinger 'cat states' with alternating photon parity.",
      },
      mount: mountCoherentStates,
    },
    {
      id: "fermi-golden-rabi",
      tier: "ms",
      icon: "📡",
      title: "Fermi's Golden Rule & Rabi Flops",
      prompt: "Drag detuning Δ and coupling Ω to switch between reversible 2-level Rabi oscillations and irreversible Golden-Rule decay!",
      speech: {
        en: "Drag detuning Delta and drive Omega! Two discrete levels oscillate coherently, while coupling into a dense continuum decays at Fermi's Golden Rule rate.",
        fr: "Glisse le désaccord Delta et le couplage Oméga pour comparer les oscillations de Rabi et la règle d'or de Fermi.",
        zh: "拖动失谐 Δ 与耦合强度 Ω，对比二能级拉比振荡与耦合连续谱时的费米黄金规则衰减。",
        yue: "拖動失諧 Δ 同耦合強度 Ω，對比二能級拉比振盪同耦合連續譜時嘅費米黃金規則衰減。",
      },
      biggerIdea: {
        summary: "A single atom talking to one laser bounces back and forth in steady Rabi flops. When an excited atom leaks into a huge crowd of states, it never comes back—decaying at Fermi's Golden Rule!",
        formula: "P₁(t) = (Ω²/Ω_eff²) sin²(Ω_eff t/2),  Γ = (2π/ℏ) |V_{fi}|² ρ(E_f)",
        note: "Both regimes arise from time-dependent perturbation theory, differing only by discrete vs continuous density of states ρ(E).",
      },
      mount: mountFermiRabi,
    },
  ];

  S.registerUnit("quantum", "u5-quantum-info-algo", chapters);
})();
