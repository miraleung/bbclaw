/* Unit 6 (MS / PhD): Decoherence, QEC & Bands (8 chapters). */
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

  // 6.1: Kraus CPTP Decoherence Channels
  function mountKrausChannels(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Bloch sphere deformation under Kraus CPTP noise channels", "0 0 640 400");
    ctx.stage.append(svg);

    let channel = "dephase"; // "dephase" | "bitflip" | "ampdamp"
    let pNoise = 0.35;
    let initTheta = Math.PI / 3;

    const cx = 204;
    const cy = 200;
    const R = 122;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pHandle = ctx.handle(handleLayer, 370 + pNoise * 210, 326, {
      color: "var(--qm-coral)",
      r: 12,
      hitR: 26,
      label: "p",
      pulse: true,
      attrs: { "aria-label": "Drag noise probability p" },
      onDrag: {
        onMove: (px) => {
          pNoise = clamp((px - 370) / 210, 0, 1);
          ctx.sfx.tone(240 + (1 - pNoise) * 200, 0.03);
          render();
        },
      },
    });

    const thHandle = ctx.handle(handleLayer, cx + R * Math.sin(initTheta), cy - R * Math.cos(initTheta), {
      color: "var(--qm-blue)",
      r: 11,
      hitR: 25,
      label: "ψ",
      pulse: false,
      attrs: { "aria-label": "Drag initial pure state on Bloch circle" },
      onDrag: {
        onMove: (px, py) => {
          initTheta = Math.atan2(px - cx, cy - py);
          ctx.sfx.tone(260 + Math.cos(initTheta) * 100, 0.03);
          render();
        },
      },
    });

    function mapVec(rx, rz) {
      if (channel === "dephase") {
        // Z-dephasing with prob p/2: x -> (1-p)x, z -> z
        return { x: (1 - pNoise) * rx, z: rz };
      }
      if (channel === "bitflip") {
        // X-bitflip with prob p/2: x -> x, z -> (1-p)z
        return { x: rx, z: (1 - pNoise) * rz };
      }
      // Amplitude damping gamma = pNoise: x -> sqrt(1-p) x, z -> p + (1-p) z
      return { x: Math.sqrt(Math.max(0, 1 - pNoise)) * rx, z: pNoise + (1 - pNoise) * rz };
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      // Original pure Bloch circle
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--qm-grid)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "line", { x1: cx - R, y1: cy, x2: cx + R, y2: cy, stroke: "var(--qm-grid)", "stroke-width": 1.2 });
      ctx.shape(drawLayer, "line", { x1: cx, y1: cy - R, x2: cx, y2: cy + R, stroke: "var(--qm-grid)", "stroke-width": 1.2 });

      // Mapped ellipsoid of Bloch states
      let eD = "";
      for (let i = 0; i <= 72; i++) {
        const th = (i / 72) * Math.PI * 2;
        const m = mapVec(Math.sin(th), Math.cos(th));
        const px = cx + m.x * R;
        const py = cy - m.z * R;
        eD += (i === 0 ? "M " : " L ") + `${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: eD + " Z", fill: "var(--qm-violet-fill)", stroke: "var(--qm-violet)", "stroke-width": 2.6 });

      const inX = Math.sin(initTheta);
      const inZ = Math.cos(initTheta);
      const out = mapVec(inX, inZ);
      drawArrow(ctx, drawLayer, cx, cy, cx + inX * R, cy - inZ * R, "var(--qm-blue)", 2.4, "4 3");
      drawArrow(ctx, drawLayer, cx, cy, cx + out.x * R, cy - out.z * R, "var(--qm-gold-stroke)", 4.5);

      moveHandle(thHandle, cx + inX * R, cy - inZ * R, "var(--qm-blue)");

      // Right panel: Kraus operators & noise bar
      ctx.shape(drawLayer, "rect", { x: 350, y: 44, width: 252, height: 312, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 476, y: 74, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" },
        channel === "dephase" ? "Phase-Damping Channel" : channel === "bitflip" ? "Bit-Flip Channel" : "Amplitude Damping (T₁)",
      );
      ctx.shape(drawLayer, "text", { x: 476, y: 112, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--qm-violet)" },
        channel === "dephase" ? "K₀=√(1−p/2)I, K₁=√(p/2)Z" : channel === "bitflip" ? "K₀=√(1−p/2)I, K₁=√(p/2)X" : "K₀=|0⟩⟨0|+√(1−γ)|1⟩⟨1|, K₁=√γ|0⟩⟨1|",
      );

      const purity = 0.5 * (1 + out.x * out.x + out.z * out.z);
      ctx.shape(drawLayer, "text", { x: 476, y: 168, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-mint)" }, `Output Purity Tr(ρ²) = ${fmt(purity, 3)}`);
      ctx.shape(drawLayer, "text", { x: 476, y: 204, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--qm-ink)" }, `r_out = (${fmtSigned(out.x)}, ${fmtSigned(out.z)})`);

      ctx.shape(drawLayer, "text", { x: 476, y: 294, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-coral)" }, `Noise Strength: ${Math.round(pNoise * 100)}%`);
      ctx.shape(drawLayer, "line", { x1: 370, y1: 326, x2: 580, y2: 326, stroke: "var(--qm-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(pHandle, 370 + pNoise * 210, 326, "var(--qm-coral)");

      addReadout(ctx, [
        ["CPTP Channel", channel],
        ["Noise Parameter", `${fmt(pNoise, 2)} (Σ K_k†K_k = I)`],
        ["Output Purity", fmt(purity, 3), purity > 0.9 ? "var(--qm-mint)" : "var(--qm-coral)"],
      ]);

      setStatus(ctx, channel === "ampdamp" ? "Amplitude damping shrinks & pulls all states toward |0⟩!" : "Kraus maps preserve positivity & trace (Σ K†K = I)!", "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["dephase", "Dephasing (Z)"],
          ["bitflip", "Bit-Flip (X)"],
          ["ampdamp", "Decay (T₁)"],
        ],
        channel,
        (v) => {
          channel = v;
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  // 6.2: Lindblad Master Equation Open Dynamics
  function mountLindbladDynamics(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Lindblad Bloch trajectory spiraling inward under T1 relaxation and T2 dephasing", "0 0 640 400");
    ctx.stage.append(svg);

    let gamma1 = 0.25; // T1 relaxation rate 0.05 .. 1.0
    let gammaPhi = 0.35; // pure dephasing 0 .. 1.0
    let timeT = 3.0; // time cursor 0 .. 6

    const cx = 196;
    const cy = 200;
    const R = 120;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tHandle = ctx.handle(handleLayer, 370 + (timeT / 6) * 216, 200, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag evolution time t" },
      onDrag: {
        onMove: (px) => {
          timeT = clamp(((px - 370) / 216) * 6, 0, 6);
          ctx.sfx.tone(240 + Math.exp(-gamma1 * timeT) * 200, 0.03);
          render();
        },
      },
    });

    function blochAt(t) {
      const g2 = 0.5 * gamma1 + gammaPhi;
      const rxy = Math.exp(-g2 * t);
      const rz = 1 - Math.exp(-gamma1 * t); // starts at |+> (x=1, z=0) -> decays to |0> (z=1)
      const omega = 2.6;
      return { x: rxy * Math.cos(omega * t), y: rxy * Math.sin(omega * t), z: rz, rxy };
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      // Left: 2D XZ spiral projection
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--qm-sphere-fill)", stroke: "var(--qm-blue)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: cx, y: 54, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-blue)" }, "|0⟩ (Steady State)");

      let spD = "";
      for (let i = 0; i <= 120; i++) {
        const t = (i / 120) * 6;
        const b = blochAt(t);
        const px = cx + b.x * R;
        const py = cy - b.z * R;
        spD += (i === 0 ? "M " : " L ") + `${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: spD, fill: "none", stroke: "var(--qm-violet)", "stroke-width": 2.4 });

      const cur = blochAt(timeT);
      const tipX = cx + cur.x * R;
      const tipY = cy - cur.z * R;
      drawArrow(ctx, drawLayer, cx, cy, tipX, tipY, "var(--qm-gold-stroke)", 4.2);

      // Right: Exponential decay curves P(|1>) and Coherence |rho_01|
      const gx0 = 370;
      const gx1 = 586;
      const gy0 = 312;
      ctx.shape(drawLayer, "rect", { x: 346, y: 44, width: 258, height: 312, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 475, y: 72, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-ink)" }, "Decay: Coherence vs Pop");
      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });

      let dCoh = `M ${gx0} ${gy0 - 200}`;
      let dPop = `M ${gx0} ${gy0 - 100}`;
      for (let i = 1; i <= 80; i++) {
        const t = (i / 80) * 6;
        const b = blochAt(t);
        const px = lerp(gx0, gx1, i / 80);
        const pyC = gy0 - b.rxy * 200;
        const pyP = gy0 - ((1 - b.z) * 0.5) * 200;
        dCoh += ` L ${px.toFixed(1)} ${pyC.toFixed(1)}`;
        dPop += ` L ${px.toFixed(1)} ${pyP.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dCoh, fill: "none", stroke: "var(--qm-mint)", "stroke-width": 2.8 });
      ctx.shape(drawLayer, "path", { d: dPop, fill: "none", stroke: "var(--qm-blue)", "stroke-width": 2.8 });

      const curPx = lerp(gx0, gx1, timeT / 6);
      ctx.shape(drawLayer, "line", { x1: curPx, y1: 94, x2: curPx, y2: gy0, stroke: "var(--qm-gold-stroke)", "stroke-width": 2, "stroke-dasharray": "4 3" });
      moveHandle(tHandle, curPx, gy0, "var(--qm-gold-stroke)");

      const T1 = 1 / gamma1;
      const T2 = 1 / (0.5 * gamma1 + gammaPhi);
      addReadout(ctx, [
        ["Rates (γ₁, γ_φ)", `${fmt(gamma1, 2)}, ${fmt(gammaPhi, 2)} (T₂ ≤ 2T₁)`],
        ["Coherence |r_xy(t)|", fmt(cur.rxy, 3), "var(--qm-mint)"],
        ["T₁ / T₂ Times", `${fmt(T1, 2)} / ${fmt(T2, 2)}`],
      ]);

      setStatus(ctx, `Lindblad decay: T₂ = ${fmt(T2, 2)} ≤ 2T₁ = ${fmt(2 * T1, 2)}!`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0.05, "Low γ_φ"],
          [0.35, "Mid γ_φ"],
          [0.95, "Fast Dephase"],
        ],
        gammaPhi,
        (v) => {
          gammaPhi = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0.1, "Long T₁"],
          [0.3, "Mid T₁"],
          [0.8, "Fast T₁"],
        ],
        gamma1,
        (v) => {
          gamma1 = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  // 6.3 (PRESERVED + Shor 9-qubit toggle): 3-Qubit & Shor Error Codes
  function mountBitFlipCode(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("3-qubit bit-flip and Shor 9-qubit stabilizer error correction", "0 0 640 400");
    ctx.stage.append(svg);

    let initKind = "plus";
    let flips = [false, false, false];
    let zFlipBlock = -1; // for Shor 9-qubit mode: -1 or 0,1,2
    let shorMode = false;
    let syndromeMeasured = false;
    let corrected = false;

    function baseCoeffs() {
      if (initKind === "zero") return [1, 0];
      if (initKind === "one") return [0, 1];
      if (initKind === "tilt") return [Math.cos(Math.PI / 6), Math.sin(Math.PI / 6)];
      return [Math.SQRT1_2, Math.SQRT1_2];
    }

    function computeSyndrome() {
      const b0 = flips[0] ? 1 : 0;
      const b1 = flips[1] ? 1 : 0;
      const b2 = flips[2] ? 1 : 0;
      const z01 = b0 === b1 ? "+1" : "−1";
      const z12 = b1 === b2 ? "+1" : "−1";
      let guess = -1;
      if (z01 === "−1" && z12 === "+1") guess = 0;
      else if (z01 === "−1" && z12 === "−1") guess = 1;
      else if (z01 === "+1" && z12 === "−1") guess = 2;
      return { z01, z12, guess };
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitLayer = ctx.shape(svg, "g", {});

    function toggleFlip(q) {
      flips[q] = !flips[q];
      syndromeMeasured = false;
      corrected = false;
      ctx.sfx.boing();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      hitLayer.replaceChildren();

      const [a, b] = baseCoeffs();
      const s0 = flips.map((f) => (f ? "1" : "0")).join("");
      const s1 = flips.map((f) => (f ? "0" : "1")).join("");
      const syn = computeSyndrome();
      const flipCount = flips.filter(Boolean).length;
      const hasZ = shorMode && zFlipBlock >= 0;
      const cleanState = flipCount === 0 && !hasZ;

      ctx.shape(drawLayer, "rect", { x: 18, y: 20, width: 604, height: 360, rx: 16, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });

      // Mode pill on stage (click to toggle 3-Qubit vs Shor 9-Qubit X+Z)
      ctx.shape(drawLayer, "rect", { x: 432, y: 30, width: 174, height: 30, rx: 15, fill: shorMode ? "var(--qm-violet-fill)" : "var(--qm-blue-fill)", stroke: shorMode ? "var(--qm-violet)" : "var(--qm-blue)", "stroke-width": 1.8 });
      ctx.shape(drawLayer, "text", { x: 519, y: 50, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: shorMode ? "var(--qm-violet-ink)" : "var(--qm-blue-ink)" }, shorMode ? "Mode: Shor 9-Qubit ⇄" : "Mode: 3-Qubit Code ⇄");
      const modeHit = ctx.shape(hitLayer, "rect", { x: 430, y: 28, width: 178, height: 36, fill: "transparent", class: "qm-clickable", "aria-label": "Switch between 3-Qubit and Shor 9-Qubit code" });
      modeHit.addEventListener("click", () => {
        shorMode = !shorMode;
        zFlipBlock = -1;
        syndromeMeasured = false;
        corrected = false;
        ctx.sfx.pop();
        render();
      });

      const ys = [104, 178, 252];
      ys.forEach((y, q) => {
        ctx.shape(drawLayer, "line", { x1: 96, y1: y, x2: 534, y2: y, stroke: "var(--qm-axis)", "stroke-width": 2.6 });
        ctx.shape(drawLayer, "text", { x: 52, y: y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" },
          shorMode ? `B${q} (3q)` : q === 0 ? "|ψ⟩" : "|0⟩",
        );

        const flipped = flips[q];
        const zErr = shorMode && zFlipBlock === q;
        ctx.shape(drawLayer, "rect", {
          x: 214,
          y: y - 22,
          width: 112,
          height: 44,
          rx: 12,
          fill: flipped || zErr ? "var(--qm-coral-fill)" : "var(--qm-panel-alt)",
          stroke: flipped || zErr ? "var(--qm-coral)" : "var(--qm-grid)",
          "stroke-width": 2.4,
        });
        ctx.shape(drawLayer, "text", {
          x: 270,
          y: y + 5,
          "text-anchor": "middle",
          "font-size": 13,
          "font-weight": 800,
          fill: flipped || zErr ? "var(--qm-coral-ink)" : "var(--qm-muted)",
        }, zErr ? `⚡ Z on B${q}` : flipped ? `⚡ X on q${q}` : shorMode ? `B${q}: Clean` : `q${q}: Clean`);

        const hit = ctx.shape(hitLayer, "rect", { x: 210, y: y - 24, width: 120, height: 48, fill: "transparent", class: "qm-clickable", "aria-label": `Toggle bit flip noise on qubit ${q}` });
        hit.addEventListener("click", () => {
          if (shorMode && flips[q]) {
            flips[q] = false;
            zFlipBlock = q;
            syndromeMeasured = false;
            corrected = false;
            ctx.sfx.boing();
            render();
          } else {
            toggleFlip(q);
          }
        });
      });

      ctx.shape(drawLayer, "rect", { x: 106, y: 74, width: 72, height: 206, rx: 12, fill: "var(--qm-blue-fill)", stroke: "var(--qm-blue)", "stroke-width": 2.2 });
      ctx.shape(drawLayer, "text", { x: 142, y: 182, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-blue-ink)" }, shorMode ? "Shor [[9,1]]" : "Encode");

      ctx.shape(drawLayer, "rect", { x: 364, y: 74, width: 216, height: 206, rx: 14, fill: syndromeMeasured ? "var(--qm-violet-fill)" : "var(--qm-panel-alt)", stroke: syndromeMeasured ? "var(--qm-violet)" : "var(--qm-panel-stroke)", "stroke-width": 2.2 });
      ctx.shape(drawLayer, "text", { x: 472, y: 112, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-violet)" }, "Syndrome Parity");
      ctx.shape(drawLayer, "text", { x: 472, y: 152, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, syndromeMeasured ? `Z₀Z₁ = ${syn.z01}` : "Z₀Z₁ = ?");
      ctx.shape(drawLayer, "text", { x: 472, y: 184, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, syndromeMeasured ? `Z₁Z₂ = ${syn.z12}` : "Z₁Z₂ = ?");
      ctx.shape(drawLayer, "text", { x: 472, y: 234, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: syn.guess >= 0 || hasZ ? "var(--qm-coral)" : "var(--qm-mint)" },
        syndromeMeasured ? (hasZ ? `Phase Z on B${zFlipBlock}` : syn.guess >= 0 ? `Suspect: q${syn.guess}` : "No single flip") : "Tap Syndrome Check",
      );

      ctx.shape(drawLayer, "rect", { x: 40, y: 298, width: 560, height: 62, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 320, y: 324, "text-anchor": "middle", "font-size": shorMode ? 12.5 : 14, "font-weight": 800, fill: cleanState ? "var(--qm-mint)" : "var(--qm-coral)" },
        shorMode
          ? `Shor 9-Qubit: ${fmt(a)}|0_L⟩ + ${hasZ ? "−" : "+"}${fmt(b)}|1_L⟩  (|0/1_L⟩=(|000⟩±|111⟩)^⊗3/2√2)`
          : `Physical State: ${fmt(a)}|${s0}⟩ + ${fmt(b)}|${s1}⟩`,
      );
      ctx.shape(drawLayer, "text", { x: 320, y: 346, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--qm-muted)" },
        cleanState ? "Encoded logical state intact (Fidelity 100%)!" : flipCount === 3 ? "Logical X error (000↔111)! >1 flips fooled distance-3 code." : "Single Pauli error active — superposition preserved!",
      );

      addReadout(ctx, [
        ["Encoded State", shorMode ? "Shor [[9,1,3]] (X & Z)" : `${fmt(a)}|${s0}⟩ + ${fmt(b)}|${s1}⟩`],
        ["Syndrome (Z₀Z₁, Z₁Z₂)", syndromeMeasured ? `(${syn.z01}, ${syn.z12})` : "Unmeasured"],
        ["Logical Fidelity", cleanState ? "100.0%" : "0.0% (needs fix)", cleanState ? "var(--qm-mint)" : "var(--qm-coral)"],
      ]);

      if (corrected && cleanState) setStatus(ctx, "Recovered logical state without peeking at α or β!", "good");
      else if (flipCount >= 2) setStatus(ctx, `${flipCount} flips active — distance-3 code fixes 1 flip cleanly.`, "warn");
      else if (flipCount === 1 || hasZ) setStatus(ctx, "Error injected! Run Syndrome check, then Correct Flip.", "warn");
      else setStatus(ctx, "Tap q₀/q₁/q₂ to inject noise, then check Syndrome!", "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup([["plus", "|+⟩"], ["zero", "|0⟩"], ["one", "|1⟩"], ["tilt", "30°"]], initKind, (v) => {
        initKind = v;
        flips = [false, false, false];
        zFlipBlock = -1;
        syndromeMeasured = false;
        corrected = false;
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⚡ Flip q₀", () => toggleFlip(0), { className: "qm-btn-coral" }),
      ctx.btn("⚡ Flip q₁", () => toggleFlip(1), { className: "qm-btn-coral" }),
      ctx.btn("⚡ Flip q₂", () => toggleFlip(2), { className: "qm-btn-coral" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🔎 Syndrome", () => { syndromeMeasured = true; ctx.sfx.pop(); render(); }, { className: "qm-btn-violet" }),
      ctx.btn("🛠️ Correct Flip", () => {
        syndromeMeasured = true;
        const { guess } = computeSyndrome();
        if (guess >= 0) flips[guess] = !flips[guess];
        zFlipBlock = -1;
        corrected = true;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("↺ Reset", () => { flips = [false, false, false]; zFlipBlock = -1; syndromeMeasured = false; corrected = false; ctx.sfx.pop(); render(); }, { className: "qm-btn-mint" }),
    ]);

    render();
  }

  // 6.4: Surface Code Toric Stabilizers & Anyon Syndromes
  function mountSurfaceCodeToric(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Toric surface code 3x3 lattice showing X data errors and Z plaquette anyon syndromes", "0 0 640 400");
    ctx.stage.append(svg);

    // 3x3 periodic grid of plaquettes, 18 edges (9 horizontal, 9 vertical)
    const L = 3;
    let hErr = Array.from({ length: L }, () => Array(L).fill(false));
    let vErr = Array.from({ length: L }, () => Array(L).fill(false));

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitLayer = ctx.shape(svg, "g", {});

    const x0 = 136;
    const y0 = 64;
    const cell = 84;

    function plaquetteParity(r, c) {
      // Z_p touches top hErr[r][c], bottom hErr[(r+1)%L][c], left vErr[r][c], right vErr[r][(c+1)%L]
      const sum =
        (hErr[r][c] ? 1 : 0) +
        (hErr[(r + 1) % L][c] ? 1 : 0) +
        (vErr[r][c] ? 1 : 0) +
        (vErr[r][(c + 1) % L] ? 1 : 0);
      return sum % 2;
    }

    function countAnyons() {
      let n = 0;
      for (let r = 0; r < L; r++) for (let c = 0; c < L; c++) n += plaquetteParity(r, c);
      return n;
    }

    function render() {
      drawLayer.replaceChildren();
      hitLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      ctx.shape(drawLayer, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--qm-ink)" }, "Toric Surface Code: Tap Edges to Inject X-Errors (Red Dots = e-Anyons)");

      // Plaquettes
      for (let r = 0; r < L; r++) {
        for (let c = 0; c < L; c++) {
          const px = x0 + c * cell;
          const py = y0 + r * cell;
          const anyon = plaquetteParity(r, c) === 1;
          ctx.shape(drawLayer, "rect", {
            x: px + 4,
            y: py + 4,
            width: cell - 8,
            height: cell - 8,
            rx: 10,
            fill: anyon ? "var(--qm-coral-fill)" : "var(--qm-panel-alt)",
            stroke: anyon ? "var(--qm-coral)" : "var(--qm-grid)",
            "stroke-width": anyon ? 2.4 : 1.2,
          });
          if (anyon) {
            ctx.shape(drawLayer, "circle", { cx: px + cell / 2, cy: py + cell / 2, r: 14, fill: "var(--qm-coral)" });
            ctx.shape(drawLayer, "text", { x: px + cell / 2, y: py + cell / 2 + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ffffff" }, "e");
          }
        }
      }

      // Horizontal edges
      for (let r = 0; r < L; r++) {
        for (let c = 0; c < L; c++) {
          const x1 = x0 + c * cell;
          const y1 = y0 + r * cell;
          const err = hErr[r][c];
          ctx.shape(drawLayer, "line", { x1, y1, x2: x1 + cell, y2: y1, stroke: err ? "var(--qm-gold-stroke)" : "var(--qm-axis)", "stroke-width": err ? 7 : 3, "stroke-linecap": "round" });
          const hit = ctx.shape(hitLayer, "rect", { x: x1 + 12, y: y1 - 16, width: cell - 24, height: 32, fill: "transparent", class: "qm-clickable", "aria-label": `Toggle horizontal edge (${r},${c})` });
          hit.addEventListener("click", () => { hErr[r][c] = !hErr[r][c]; ctx.sfx.pop(); render(); });
        }
      }

      // Vertical edges
      for (let r = 0; r < L; r++) {
        for (let c = 0; c < L; c++) {
          const x1 = x0 + c * cell;
          const y1 = y0 + r * cell;
          const err = vErr[r][c];
          ctx.shape(drawLayer, "line", { x1, y1, x2: x1, y2: y1 + cell, stroke: err ? "var(--qm-gold-stroke)" : "var(--qm-axis)", "stroke-width": err ? 7 : 3, "stroke-linecap": "round" });
          const hit = ctx.shape(hitLayer, "rect", { x: x1 - 16, y: y1 + 12, width: 32, height: cell - 24, fill: "transparent", class: "qm-clickable", "aria-label": `Toggle vertical edge (${r},${c})` });
          hit.addEventListener("click", () => { vErr[r][c] = !vErr[r][c]; ctx.sfx.pop(); render(); });
        }
      }

      // Logical non-contractible loop check (sum of col 0 horizontal errors mod 2)
      const logX = (hErr[0][0] ? 1 : 0) + (hErr[1][0] ? 1 : 0) + (hErr[2][0] ? 1 : 0);
      const anyons = countAnyons();
      const errCount = hErr.flat().filter(Boolean).length + vErr.flat().filter(Boolean).length;

      ctx.shape(drawLayer, "rect", { x: 422, y: 80, width: 174, height: 224, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 509, y: 114, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "Syndrome Summary");
      ctx.shape(drawLayer, "text", { x: 509, y: 152, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: anyons ? "var(--qm-coral)" : "var(--qm-mint)" }, `e-Anyons: ${anyons}`);
      ctx.shape(drawLayer, "text", { x: 509, y: 186, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--qm-ink)" }, `Flipped Edges: ${errCount}`);
      ctx.shape(drawLayer, "text", { x: 509, y: 230, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: anyons === 0 && errCount > 0 ? "var(--qm-violet)" : "var(--qm-muted)" },
        anyons === 0 && errCount > 0 ? (logX % 2 === 1 ? "Logical X Loop!" : "Closed Stabilizer") : "Pairs at endpoints",
      );

      addReadout(ctx, [
        ["Active X Errors", `${errCount} edge(s)`],
        ["Z-Plaquette Anyons", `${anyons} (always even!)`, anyons ? "var(--qm-coral)" : "var(--qm-mint)"],
        ["Code Distance", "d = 3 toric patch"],
      ]);

      setStatus(ctx, anyons > 0 ? `${anyons} e-anyons mark chain endpoints! Connect or heal.` : errCount > 0 ? "0 anyons! Closed loop is either harmless stabilizer or logical gate." : "Tap lattice edges to inject X errors and spawn anyon pairs!", anyons === 0 ? "good" : "warn");
    }

    ctrlRow(ctx, [
      ctx.btn("⚡ Single X Error", () => { hErr = Array.from({ length: L }, () => Array(L).fill(false)); vErr = Array.from({ length: L }, () => Array(L).fill(false)); hErr[1][1] = true; ctx.sfx.boing(); render(); }, { className: "qm-btn-coral" }),
      ctx.btn("🔁 Logical Loop", () => { hErr = Array.from({ length: L }, () => Array(L).fill(false)); vErr = Array.from({ length: L }, () => Array(L).fill(false)); hErr[0][0] = hErr[1][0] = hErr[2][0] = true; ctx.sfx.chime(); render(); }, { className: "qm-btn-violet" }),
      ctx.btn("🛠️ Heal All", () => { hErr = Array.from({ length: L }, () => Array(L).fill(false)); vErr = Array.from({ length: L }, () => Array(L).fill(false)); ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 6.5: Adiabatic Quantum & Landau-Zener Crossings
  function mountAdiabaticLZ(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Landau-Zener avoided crossing diagram with draggable sweep speed and gap", "0 0 640 400");
    ctx.stage.append(svg);

    let gapDelta = 1.0; // 0.2 .. 2.2
    let speedV = 1.0; // 0.2 .. 3.0

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 240;
    const cy = 200;
    const gapHandle = ctx.handle(handleLayer, cx, cy - gapDelta * 44, {
      color: "var(--qm-mint)",
      r: 12,
      hitR: 26,
      label: "Δ",
      pulse: true,
      attrs: { "aria-label": "Drag minimum energy gap Delta" },
      onDrag: {
        onMove: (_px, py) => {
          gapDelta = clamp((cy - py) / 44, 0.2, 2.2);
          const plz = Math.exp((-Math.PI * gapDelta * gapDelta) / (2 * speedV));
          ctx.sfx.tone(240 + (1 - plz) * 240, 0.03);
          render();
        },
      },
    });

    const vHandle = ctx.handle(handleLayer, 430 + (speedV / 3.0) * 150, 314, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "v",
      pulse: false,
      attrs: { "aria-label": "Drag sweep speed v" },
      onDrag: {
        onMove: (px) => {
          speedV = clamp(((px - 430) / 150) * 3.0, 0.2, 3.0);
          const plz = Math.exp((-Math.PI * gapDelta * gapDelta) / (2 * speedV));
          ctx.sfx.tone(240 + (1 - plz) * 240, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const plz = clamp(Math.exp((-Math.PI * gapDelta * gapDelta) / (2 * speedV)), 0, 1);
      const pAdiab = 1 - plz;

      ctx.shape(drawLayer, "text", { x: 240, y: 46, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--qm-ink)" }, "Avoided Crossing E_±(t)");

      // Diabatic asymptotes
      ctx.shape(drawLayer, "line", { x1: 60, y1: 86, x2: 400, y2: 314, stroke: "var(--qm-grid)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "line", { x1: 60, y1: 314, x2: 400, y2: 86, stroke: "var(--qm-grid)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });

      // Upper and lower hyperbola branches
      let dUp = "";
      let dDn = "";
      for (let i = 0; i <= 80; i++) {
        const u = lerp(-1.8, 1.8, i / 80);
        const px = lerp(60, 400, i / 80);
        const e = 0.5 * Math.sqrt(u * u * 1.4 + gapDelta * gapDelta);
        const pyUp = cy - e * 88;
        const pyDn = cy + e * 88;
        dUp += (i === 0 ? "M " : " L ") + `${px.toFixed(1)} ${pyUp.toFixed(1)}`;
        dDn += (i === 0 ? "M " : " L ") + `${px.toFixed(1)} ${pyDn.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dUp, fill: "none", stroke: "var(--qm-coral)", "stroke-width": 3 });
      ctx.shape(drawLayer, "path", { d: dDn, fill: "none", stroke: "var(--qm-blue)", "stroke-width": 3 });
      moveHandle(gapHandle, cx, cy - gapDelta * 44, "var(--qm-mint)");

      // Right card: Adiabatic vs Diabatic probabilities + speed rail
      ctx.shape(drawLayer, "rect", { x: 416, y: 44, width: 186, height: 312, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 509, y: 76, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "Crossing Odds");
      ctx.shape(drawLayer, "text", { x: 509, y: 122, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-blue)" }, `Adiabatic: ${(pAdiab * 100).toFixed(1)}%`);
      ctx.shape(drawLayer, "text", { x: 509, y: 158, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-coral)" }, `LZ Jump: ${(plz * 100).toFixed(1)}%`);

      ctx.shape(drawLayer, "text", { x: 509, y: 274, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-gold)" }, `Sweep Speed v = ${fmt(speedV, 2)}`);
      ctx.shape(drawLayer, "line", { x1: 430, y1: 314, x2: 580, y2: 314, stroke: "var(--qm-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(vHandle, 430 + (speedV / 3.0) * 150, 314, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Min Gap Δ / Speed v", `${fmt(gapDelta, 2)} / ${fmt(speedV, 2)}`],
        ["Diabatic Jump P_LZ", `${(plz * 100).toFixed(1)}%`, "var(--qm-coral)"],
        ["Adiabatic Stay", `${(pAdiab * 100).toFixed(1)}%`, "var(--qm-mint)"],
      ]);

      setStatus(ctx, pAdiab > 0.9 ? "Slow sweep & wide gap: stays smoothly in ground state!" : "Fast sweep! State jumps diabatically across the gap!", pAdiab > 0.9 ? "good" : "warn");
    }

    ctrlRow(ctx, [
      ctx.btn("🐢 Slow Adiabatic", () => { speedV = 0.25; gapDelta = 1.4; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("⚡ Fast Diabatic", () => { speedV = 2.8; gapDelta = 0.5; ctx.sfx.pop(); render(); }, { className: "qm-btn-coral" }),
    ]);

    render();
  }

  // 6.6: Berry Geometric Phase on Parameter Loop
  function mountBerryPhase(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Parameter sphere loop enclosing solid angle Omega and Berry geometric phase", "0 0 640 400");
    ctx.stage.append(svg);

    let coneDeg = 60; // 10 .. 170
    const cx = 204;
    const cy = 200;
    const R = 128;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const thHandle = ctx.handle(handleLayer, cx + R * Math.sin((coneDeg * Math.PI) / 180), cy - R * Math.cos((coneDeg * Math.PI) / 180), {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag cone latitude theta on parameter sphere" },
      onDrag: {
        onMove: (px, py) => {
          const deg = Math.round((Math.atan2(Math.abs(px - cx), cy - py) * 180) / Math.PI);
          coneDeg = clamp(deg, 5, 175);
          const omega = 2 * Math.PI * (1 - Math.cos((coneDeg * Math.PI) / 180));
          ctx.sfx.tone(240 + (omega / (4 * Math.PI)) * 280, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const th = (coneDeg * Math.PI) / 180;
      const omega = 2 * Math.PI * (1 - Math.cos(th)); // solid angle 0..4pi
      const gamma = -0.5 * omega; // Berry phase = -Omega/2
      const rxLoop = R * Math.sin(th);
      const yLoop = cy - R * Math.cos(th);

      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--qm-sphere-fill)", stroke: "var(--qm-blue)", "stroke-width": 2 });
      ctx.shape(drawLayer, "ellipse", { cx, cy: yLoop, rx: Math.max(4, rxLoop), ry: Math.max(2, rxLoop * 0.28), fill: "var(--qm-violet-fill)", stroke: "var(--qm-violet)", "stroke-width": 3 });
      drawArrow(ctx, drawLayer, cx, cy, cx + rxLoop, yLoop, "var(--qm-gold-stroke)", 3.5);
      moveHandle(thHandle, cx + rxLoop, yLoop, "var(--qm-gold-stroke)");

      // Right phase dial showing Berry phase -Omega/2
      ctx.shape(drawLayer, "rect", { x: 368, y: 44, width: 234, height: 312, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 485, y: 74, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--qm-ink)" }, "Berry Phase γ = −Ω / 2");
      ctx.shape(drawLayer, "circle", { cx: 485, cy: 176, r: 58, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.6 });
      drawArrow(ctx, drawLayer, 485, 176, 485 + 54 * Math.cos(gamma), 176 - 54 * Math.sin(gamma), "var(--qm-mint)", 4.5);

      ctx.shape(drawLayer, "text", { x: 485, y: 274, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-violet)" }, `Solid Angle Ω = ${fmt(omega / Math.PI, 2)}π sr`);
      ctx.shape(drawLayer, "text", { x: 485, y: 306, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-mint)" }, `Berry Phase γ = ${fmt(gamma / Math.PI, 2)}π rad`);

      addReadout(ctx, [
        ["Loop Latitude θ", `${coneDeg}°`],
        ["Enclosed Solid Angle Ω", `${fmt(omega / Math.PI, 2)}π sr`],
        ["Geometric Phase γ", `${fmt(gamma / Math.PI, 2)}π rad`, "var(--qm-mint)"],
      ]);

      setStatus(ctx, coneDeg === 90 ? "Equator loop (Ω=2π)! Berry phase γ = −π (a full sign flip)!" : `Solid angle ${fmt(omega / Math.PI, 2)}π gives Berry phase ${fmt(gamma / Math.PI, 2)}π!`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [30, "30° Cap"],
          [60, "60°"],
          [90, "90° Equator (γ=−π)"],
          [120, "120°"],
        ],
        coneDeg,
        (v) => {
          coneDeg = Number(v);
          ctx.sfx.chime();
          render();
        },
      ),
    ]);

    render();
  }

  // 6.7: Tight-Binding Bloch Bands & Dirac Cones
  function mountTightBindingDirac(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Tight-binding Bloch energy bands and Dirac cone gap closing", "0 0 640 400");
    ctx.stage.append(svg);

    let ratio = 1.0; // t2/t1 in [0.2 .. 1.8]; at 1.0 gap closes into Dirac linear cone!
    let kProbe = Math.PI; // -pi .. pi

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 76;
    const gx1 = 584;
    const cy = 200;
    const kToX = (k) => lerp(gx0, gx1, (k + Math.PI) / (2 * Math.PI));
    const xToK = (x) => clamp(((x - gx0) / (gx1 - gx0)) * 2 * Math.PI - Math.PI, -Math.PI, Math.PI);

    const kHandle = ctx.handle(handleLayer, kToX(kProbe), cy, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "k",
      pulse: true,
      attrs: { "aria-label": "Drag crystal momentum k across Brillouin zone" },
      onDrag: {
        onMove: (px) => {
          kProbe = xToK(px);
          const ek = Math.sqrt(1 + ratio * ratio + 2 * ratio * Math.cos(kProbe));
          ctx.sfx.tone(240 + ek * 120, 0.03);
          render();
        },
      },
    });

    function bandE(k) {
      return Math.sqrt(Math.max(0, 1 + ratio * ratio + 2 * ratio * Math.cos(k)));
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const gap = 2 * Math.abs(1 - ratio);
      const isDirac = gap < 0.06;

      ctx.shape(drawLayer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" },
        isDirac ? "Dirac Cone Crossing at k = ±π (Massless Linear Dispersion!)" : `SSH Tight-Binding Bands (t₂/t₁ = ${fmt(ratio, 2)}, Gap = ${fmt(gap, 2)})`,
      );

      ctx.shape(drawLayer, "line", { x1: gx0, y1: cy, x2: gx1, y2: cy, stroke: "var(--qm-axis)", "stroke-width": 1.6, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "line", { x1: (gx0 + gx1) / 2, y1: 68, x2: (gx0 + gx1) / 2, y2: 332, stroke: "var(--qm-grid)", "stroke-width": 1.4 });

      let dPlus = "";
      let dMinus = "";
      const scY = 48;
      for (let i = 0; i <= 120; i++) {
        const k = lerp(-Math.PI, Math.PI, i / 120);
        const e = bandE(k);
        const px = kToX(k);
        dPlus += (i === 0 ? "M " : " L ") + `${px.toFixed(1)} ${(cy - e * scY).toFixed(1)}`;
        dMinus += (i === 0 ? "M " : " L ") + `${px.toFixed(1)} ${(cy + e * scY).toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dPlus, fill: "none", stroke: "var(--qm-blue)", "stroke-width": 3.2 });
      ctx.shape(drawLayer, "path", { d: dMinus, fill: "none", stroke: "var(--qm-coral)", "stroke-width": 3.2 });

      const ek = bandE(kProbe);
      const kx = kToX(kProbe);
      ctx.shape(drawLayer, "circle", { cx: kx, cy: cy - ek * scY, r: 5.5, fill: "var(--qm-blue)" });
      ctx.shape(drawLayer, "circle", { cx: kx, cy: cy + ek * scY, r: 5.5, fill: "var(--qm-coral)" });
      moveHandle(kHandle, kx, cy, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Hopping Ratio t₂/t₁", `${fmt(ratio, 2)} (${ratio > 1 ? "Topological" : ratio < 1 ? "Trivial" : "Dirac Critical"})`],
        ["Band Gap 2|t₁−t₂|", fmt(gap, 2), isDirac ? "var(--qm-mint)" : "var(--qm-blue)"],
        ["Energy ±E(k)", `±${fmt(ek, 2)} t₁ at k=${fmt(kProbe / Math.PI, 2)}π`],
      ]);

      setStatus(ctx, isDirac ? "Gap closed! E ≈ ±v_F|q| Dirac cone!" : ratio > 1 ? "Topological band inversion (t₂ > t₁)!" : "Trivial insulator band gap open.", "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0.5, "Trivial (0.5)"],
          [1.0, "Dirac Cone (1.0)"],
          [1.5, "Topo (1.5)"],
        ],
        ratio,
        (v) => {
          ratio = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  // 6.8: Second Quantization Fock Bosons vs Fermions
  function mountSecondQuantization(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Fock space mode occupations comparing Bosons vs Pauli-excluded Fermions", "0 0 640 400");
    ctx.stage.append(svg);

    let kind = "boson"; // "boson" | "fermion"
    let nA = 1;
    let nB = 1;
    let homMode = false;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const hitLayer = ctx.shape(svg, "g", {});

    function addMode(which) {
      homMode = false;
      if (which === "A") {
        if (kind === "fermion" && nA >= 1) {
          ctx.sfx.boing();
          setStatus(ctx, "Pauli Exclusion! Two identical fermions cannot share Mode A!", "warn");
          return;
        }
        nA = clamp(nA + 1, 0, 5);
      } else {
        if (kind === "fermion" && nB >= 1) {
          ctx.sfx.boing();
          setStatus(ctx, "Pauli Exclusion! Two identical fermions cannot share Mode B!", "warn");
          return;
        }
        nB = clamp(nB + 1, 0, 5);
      }
      ctx.sfx.pop();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      hitLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      ctx.shape(drawLayer, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" },
        kind === "boson" ? "Boson Fock Space: [a, a†] = 1 (Unlimited Bunching)" : "Fermion Fock Space: {c, c†} = 1 (Pauli Exclusion n ≤ 1)",
      );

      const modes = [
        { x: 96, title: "Mode A (Tap +a†)", n: nA, key: "A", col: "var(--qm-blue)", fill: "var(--qm-blue-fill)" },
        { x: 354, title: "Mode B (Tap +b†)", n: nB, key: "B", col: "var(--qm-gold-stroke)", fill: "var(--qm-gold-fill)" },
      ];

      for (const m of modes) {
        ctx.shape(drawLayer, "rect", { x: m.x, y: 74, width: 190, height: 190, rx: 16, fill: "var(--qm-panel-alt)", stroke: m.col, "stroke-width": 2.4 });
        ctx.shape(drawLayer, "text", { x: m.x + 95, y: 102, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-ink)" }, m.title);
        for (let i = 0; i < m.n; i++) {
          const px = m.x + 50 + (i % 3) * 45;
          const py = 152 + Math.floor(i / 3) * 52;
          ctx.shape(drawLayer, "circle", { cx: px, cy: py, r: 16, fill: m.fill, stroke: m.col, "stroke-width": 2.4 });
          ctx.shape(drawLayer, "text", { x: px, y: py + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-ink)" }, kind === "boson" ? "b" : "f");
        }
        ctx.shape(drawLayer, "text", { x: m.x + 95, y: 248, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-muted)" }, `n_${m.key} = ${m.n}`);
        const hit = ctx.shape(hitLayer, "rect", { x: m.x, y: 74, width: 190, height: 190, fill: "transparent", class: "qm-clickable", "aria-label": `Add particle to Mode ${m.key}` });
        hit.addEventListener("click", () => addMode(m.key));
      }

      // Bottom Hong-Ou-Mandel summary box
      ctx.shape(drawLayer, "rect", { x: 56, y: 286, width: 528, height: 74, rx: 14, fill: homMode ? "var(--qm-mint-fill)" : "var(--qm-panel-alt)", stroke: homMode ? "var(--qm-mint)" : "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 320, y: 316, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" },
        homMode
          ? (kind === "boson" ? "HOM Beamsplitter: Bosons Bunch → (|2,0⟩ + |0,2⟩)/√2 (0% coincidence!)" : "HOM Beamsplitter: Fermions Anti-Bunch → |1,1⟩ (100% split!)")
          : `Fock Ket: |${nA}, ${nB}⟩  ·  Total Quanta N = ${nA + nB}`,
      );
      ctx.shape(drawLayer, "text", { x: 320, y: 342, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--qm-muted)" },
        kind === "boson" ? "Symmetric exchange (+1) enhances bunching by √(n+1)." : "Antisymmetric exchange (−1) cancels |2,0⟩ and |0,2⟩!",
      );

      addReadout(ctx, [
        ["Statistics", kind === "boson" ? "Bosonic [a, a†]=1" : "Fermionic {c, c†}=1"],
        ["Fock State", `|n_A=${nA}, n_B=${nB}⟩`],
        ["HOM Outcome", kind === "boson" ? "100% Bunching (|2,0⟩+|0,2⟩)" : "100% Split (|1,1⟩)"],
      ]);

      if (!homMode) setStatus(ctx, "Tap boxes or creation buttons, then test HOM Beamsplitter!", "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup([["boson", "Bosons"], ["fermion", "Fermions"]], kind, (v) => {
        kind = v;
        if (kind === "fermion") {
          nA = Math.min(1, nA);
          nB = Math.min(1, nB);
        }
        homMode = false;
        ctx.sfx.pop();
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("+a† Mode A", () => addMode("A"), { className: "qm-btn-sky" }),
      ctx.btn("+b† Mode B", () => addMode("B"), { className: "qm-btn-amber" }),
      ctx.btn("💎 Run HOM 1+1", () => {
        homMode = true;
        if (kind === "boson") {
          if (Math.random() < 0.5) { nA = 2; nB = 0; } else { nA = 0; nB = 2; }
        } else {
          nA = 1; nB = 1;
        }
        ctx.sfx.win();
        setStatus(ctx, kind === "boson" ? "Bosons bunched together in one exit port!" : "Fermions anti-bunched into separate ports!", "good");
        render();
      }, { primary: true }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "kraus-cptp-channels",
      tier: "ms",
      icon: "💧",
      title: "Kraus CPTP Decoherence Channels",
      prompt: "Drag noise strength p and initial state ψ across Dephasing, Bit-Flip, and Amplitude-Damping channels!",
      speech: {
        en: "Drag noise probability p to deform the Bloch sphere! Dephasing squashes the equator, bit-flip squashes the poles, and amplitude damping pulls every state toward zero.",
        fr: "Glisse la probabilité de bruit p pour déformer la sphère de Bloch sous l'effet des opérateurs de Kraus.",
        zh: "拖动噪声强度 p，观察退相位、比特翻转和振幅阻尼三种克劳斯量子通道怎样压缩布洛赫球！",
        yue: "拖動雜訊強度 p，睇下退相位、位元翻轉同振幅阻尼三種克勞斯量子通道點樣壓縮布洛赫球！",
      },
      biggerIdea: {
        summary: "When a qubit bumps into stray photons or warm atoms, its Bloch sphere gently shrinks—yet Kraus operators guarantee probabilities always stay positive and add up to 1!",
        formula: "ℰ(ρ) = Σ_k K_k ρ K_k†,  Σ_k K_k† K_k = I  (CPTP map)",
        note: "Amplitude damping is non-unital: it models spontaneous emission relaxing |1⟩ → |0⟩.",
      },
      mount: mountKrausChannels,
    },
    {
      id: "lindblad-open-dynamics",
      tier: "ms",
      icon: "⏳",
      title: "Lindblad Open Quantum Dynamics",
      prompt: "Adjust T₁ relaxation and pure dephasing γ_φ, then drag time t to watch coherence spiral inward!",
      speech: {
        en: "Adjust relaxation and dephasing rates and drag time t to watch a qubit spiral inward along the Lindblad master equation.",
        fr: "Ajuste les taux de relaxation et de déphasage puis glisse le temps t pour suivre la spirale de Lindblad.",
        zh: "调节弛豫率和纯退相位率并拖动时间 t，观察开放量子系统沿林德布拉德主方程向内螺旋衰减。",
        yue: "調節弛豫率同純退相位率再拖動時間 t，睇住開放量子系統沿林德布拉德主方程向內螺旋衰減。",
      },
      biggerIdea: {
        summary: "Unlike isolated unitary orbits that spin forever, open qubits lose phase memory at rate 1/T₂ and relax energy at rate 1/T₁—always obeying nature's speed limit T₂ ≤ 2T₁!",
        formula: "ρ̇ = −i[H,ρ] + γ₁ 𝒟[σ₋]ρ + (γ_φ/2) 𝒟[σ_z]ρ,  1/T₂ = 1/(2T₁) + γ_φ",
        note: "The Gorini-Kossakowski-Sudarshan-Lindblad generator guarantees completely positive Markovian time evolution.",
      },
      mount: mountLindbladDynamics,
    },
    {
      id: "bit-flip-error-code",
      tier: "phd",
      icon: "🛡️",
      title: "3-Qubit & Shor Error Codes",
      prompt: "Spread one qubit across redundant rails, zap any rail with noise, and fix it using parity checks without peeking!",
      speech: {
        en: "Encode one qubit across three rails or Shor's nine-qubit blocks, inject noise, check the parity syndrome, and heal the state without collapsing it.",
        fr: "Encode un qubit sur trois rails ou le code de Shor à neuf qubits, simule une erreur, mesure le syndrome et corrige sans détruire la superposition.",
        zh: "把一个量子比特编码成三量子比特或肖尔九量子比特，注入噪声，测量伴随子并完美纠错而不破坏叠加态。",
        yue: "將一個量子位元編碼成三個或肖爾九個量子位元，注入雜訊，測量伴隨子並完美糾錯，唔會破壞疊加態。",
      },
      biggerIdea: {
        summary: "We must never look directly at α or β, or the wave collapses. Instead, we ask neighbors 'Do you match?' (Z₀Z₁ and Z₁Z₂) to spot and heal the lone flipped twin!",
        formula: "α|0⟩+β|1⟩ → α|000⟩+β|111⟩;  Shor [[9,1,3]] protects against arbitrary X, Y, Z errors",
        note: "Stabilizer measurements project errors onto a discrete syndrome without extracting logical information about α/β.",
      },
      mount: mountBitFlipCode,
    },
    {
      id: "surface-code-toric",
      tier: "phd",
      icon: "🕸️",
      title: "Surface Code Toric Stabilizers",
      prompt: "Tap lattice edges to inject X errors—watch red e-anyon syndromes pop up at chain endpoints, or wrap a logical loop!",
      speech: {
        en: "Tap data edges on the toric surface code lattice! Pauli X error chains create red e-anyon syndromes strictly at their endpoints.",
        fr: "Touche les arêtes du code torique pour injecter des erreurs X et voir apparaître des paires d'anyons aux extrémités.",
        zh: "点击环面表面码格点边线注入 X 误差！红色 e 任意子伴随子总是在误差链两端成对出现。",
        yue: "撳環面表面碼格點邊線注入 X 誤差！紅色 e 任意子伴隨子總係喺誤差鏈兩端成對出現。",
      },
      biggerIdea: {
        summary: "Surface codes weave quantum information across a 2D quilt. Local errors only leave noisy footprints at the ends of a chain—until a chain wraps all the way around the torus!",
        formula: "A_v = Π_{e∈v} X_e,  B_p = Π_{e∈p} Z_e,  [[2L², 2, L]] toric code",
        note: "Minimum-weight perfect matching pairs e-anyons together to cancel errors without changing the homology class.",
      },
      mount: mountSurfaceCodeToric,
    },
    {
      id: "adiabatic-landau-zener",
      tier: "ms",
      icon: "🔀",
      title: "Adiabatic & Landau-Zener Crossings",
      prompt: "Drag minimum gap Δ and sweep speed v on the avoided crossing to see when a qubit tracks the ground state vs jumps!",
      speech: {
        en: "Drag the energy gap Delta and sweep speed v! Moving slowly across a wide gap keeps the state safely on the lower adiabatic curve.",
        fr: "Glisse le gap minimal Delta et la vitesse v pour voir quand le système suit l'état fondamental adiabatique.",
        zh: "拖动最小能隙 Δ 和扫描速度 v！当扫描足够慢、能隙足够大时，系统会绝热停留在基态。",
        yue: "拖動最小能隙 Δ 同掃描速度 v！當掃描夠慢、能隙夠大時，系統會絕熱停留喺基態。",
      },
      biggerIdea: {
        summary: "When two energy levels almost touch and veer apart, a patient, slow sweep glides smoothly along the lower track; rushing too fast flings the state across the gap!",
        formula: "E_±(t) = ±½√((vt)² + Δ²),  P_LZ = exp(−πΔ² / (2ℏv))",
        note: "Adiabatic quantum computing relies on keeping sweep speed slow compared to Δ²/ℏ.",
      },
      mount: mountAdiabaticLZ,
    },
    {
      id: "berry-geometric-phase",
      tier: "phd",
      icon: "🧭",
      title: "Berry Geometric Phase Loop",
      prompt: "Drag latitude θ on the parameter sphere to sweep a closed loop and measure geometric phase γ = −Ω/2!",
      speech: {
        en: "Drag the parameter loop latitude theta! Sweeping a spin slowly around a closed loop imprints a geometric Berry phase equal to minus half the solid angle.",
        fr: "Glisse la latitude thêta sur la sphère des paramètres pour mesurer la phase géométrique de Berry égale à moins un demi de l'angle solide.",
        zh: "拖动参数球面上的闭合回路倾角 θ！绝热绕行一圈后，量子态会记住等于立体角负一半的贝里几何相位。",
        yue: "拖動參數球面上嘅閉合迴路傾角 θ！絕熱繞行一圈之後，量子態會記住等於立體角負一半嘅貝里幾何相位。",
      },
      biggerIdea: {
        summary: "Carry a spinning arrow smoothly around a curved globe and come home—it returns twisted by the area of the loop! Quantum waves remember geometry just the same way.",
        formula: "γ_n(C) = ∮ i⟨n(R)|∇_R n(R)⟩·dR = −Ω/2  (spin-½)",
        note: "At the equator (θ = 90°, Ω = 2π), Berry phase is −π, giving a measurable sign flip in interference.",
      },
      mount: mountBerryPhase,
    },
    {
      id: "tight-binding-dirac-cones",
      tier: "phd",
      icon: "💎",
      title: "Tight-Binding Bands & Dirac Cones",
      prompt: "Switch hopping ratio t₂/t₁ to close the insulator gap into a massless Dirac cone, and drag momentum k across [-π, π]!",
      speech: {
        en: "Change the dimerized hopping ratio t two over t one and drag crystal momentum k across the Brillouin zone to watch Dirac cones form.",
        fr: "Ajuste le rapport de saut t2 sur t1 et glisse le moment cristallin k pour fermer le gap en cône de Dirac.",
        zh: "调节跃迁比 t₂/t₁ 并拖动晶格动量 k 穿过布里渊区，观察能隙怎样闭合形成无质量狄拉克锥。",
        yue: "調節躍遷比 t₂/t₁ 並拖動晶格動量 k 穿過布里淵區，睇下能隙點樣閉合形成無質量狄拉克錐。",
      },
      biggerIdea: {
        summary: "Electrons hopping along alternating crystal bonds split into upper and lower energy bands. When both bonds balance (t₁ = t₂), the gap snaps shut into a sharp relativistic Dirac cone!",
        formula: "E(k) = ±√(t₁² + t₂² + 2t₁t₂ cos k),  E(π+q) ≈ ±t₁|q| at t₂=t₁",
        note: "In the SSH model, t₂ > t₁ produces topologically protected mid-gap edge states with winding number 1.",
      },
      mount: mountTightBindingDirac,
    },
    {
      id: "second-quantization-fock",
      tier: "ms",
      icon: "🎭",
      title: "Fock Space: Bosons vs Fermions",
      prompt: "Add particles to Mode A or B to test Pauli exclusion, then run the Hong-Ou-Mandel beamsplitter to watch bunching!",
      speech: {
        en: "Compare bosons and fermions in Fock space! Fermions obey Pauli exclusion with at most one per mode, while bosons bunch together at a beamsplitter.",
        fr: "Compare bosons et fermions dans l'espace de Fock ! Les fermions obéissent à l'exclusion de Pauli tandis que les bosons se regroupent.",
        zh: "对比福克空间里的玻色子与费米子！费米子受泡利不相容原理限制，而玻色子在分束器处会成双聚集。",
        yue: "對比福克空間入面嘅玻色子同費米子！費米子受泡利不相容原理限制，而玻色子喺分束器會成雙聚集。",
      },
      biggerIdea: {
        summary: "Identical quantum particles aren't tiny labeled marbles—their swap symmetry rules everything! Bosons love crowding into the same state, while fermions refuse to share a seat.",
        formula: "[a_i, a_j†] = δ_{ij} (Bosons),  {c_i, c_j†} = δ_{ij} (Fermions, c†² = 0)",
        note: "The Hong-Ou-Mandel dip cancels |1,1⟩ coincidence amplitude by destructive two-photon exchange interference.",
      },
      mount: mountSecondQuantization,
    },
  ];

  S.registerUnit("quantum", "u6-open-systems-qec", chapters);
})();
