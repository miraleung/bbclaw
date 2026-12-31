/* Unit 4 (UG · Undergraduate): Schrödinger & Operators (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyQuantumKit;
  const {
    clamp,
    lerp,
    safeDiv,
    fmt,
    fmtSigned,
    fmtComplex,
    wrapCtx,
    setStatus,
    moveHandle,
    addReadout,
    ctrlRow,
    drawArrow,
    drawPanel,
    callout,
    engines,
  } = K;

  // 4.1: Time-Dependent Schrodinger Packet (StemEngines.fields normalized!)
  function mountTdsePacket(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const wrap = ctx.E("div", { class: "qm-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: 640, height: 400 });
    const svg = ctx.svg("Time-dependent Schrodinger wavepacket evolving across potential V(x)", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const N = 128;
    const dx = 0.22;
    const dt = 0.014;
    let potKind = "barrier"; // "free" | "harmonic" | "barrier" | "double"
    let x0Frac = 0.28;
    let k0 = 1.6; // -2.8 .. 2.8
    let running = true;
    let steps = 0;

    let re = new Float64Array(N);
    let im = new Float64Array(N);
    let V = new Float64Array(N);

    function buildPotential() {
      V = new Float64Array(N);
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1);
        const xc = u - 0.5;
        if (potKind === "harmonic") {
          V[i] = 4.2 * xc * xc;
        } else if (potKind === "barrier") {
          V[i] = u >= 0.48 && u <= 0.56 ? 1.65 : 0;
        } else if (potKind === "double") {
          V[i] = 6.0 * Math.pow(xc * xc - 0.07, 2) * 14;
        }
      }
    }

    function seedPacket() {
      buildPotential();
      steps = 0;
      const cx = x0Frac * (N - 1);
      const sigma = 8.5;
      for (let i = 0; i < N; i++) {
        const d = i - cx;
        const env = Math.exp(-(d * d) / (2 * sigma * sigma));
        re[i] = env * Math.cos(k0 * d * dx);
        im[i] = env * Math.sin(k0 * d * dx);
      }
      let norm = 0;
      for (let i = 0; i < N; i++) norm += re[i] * re[i] + im[i] * im[i];
      const inv = norm > 1e-12 ? 1 / Math.sqrt(norm) : 1;
      for (let i = 0; i < N; i++) {
        re[i] *= inv;
        im[i] *= inv;
      }
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const launchHandle = ctx.handle(handleLayer, lerp(48, 592, x0Frac), 292 - k0 * 24, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "k₀",
      pulse: true,
      attrs: { "aria-label": "Drag initial wavepacket position x0 and momentum k0" },
      onDrag: {
        onMove: (px, py) => {
          x0Frac = clamp((px - 48) / 544, 0.14, 0.86);
          k0 = clamp((292 - py) / 24, -2.6, 2.6);
          seedPacket();
          ctx.sfx.tone(240 + Math.abs(k0) * 70, 0.03);
          drawFrame();
        },
      },
    });

    function computeStats() {
      let norm = 0;
      let meanX = 0;
      for (let i = 0; i < N; i++) {
        const p = re[i] * re[i] + im[i] * im[i];
        norm += p;
        meanX += (i / (N - 1)) * p;
      }
      return { norm, meanX: safeDiv(meanX, Math.max(1e-9, norm), 0.5) };
    }

    function drawFrame() {
      const schrodingerStep = engines.fields?.schrodinger1dStep;
      if (running && schrodingerStep) {
        for (let s = 0; s < 3; s++) {
          const out = schrodingerStep(re, im, V, dt, dx);
          re = out.re;
          im = out.im;
          steps++;
        }
      }

      const g2d = canvas.getContext("2d");
      if (g2d) {
        const dark = document.documentElement.dataset.theme === "dark";
        g2d.clearRect(0, 0, 640, 400);
        g2d.fillStyle = dark ? "#131c26" : "#ffffff";
        g2d.fillRect(0, 0, 640, 400);

        const xL = 48;
        const xR = 592;
        const baseY = 330;

        // Potential V(x)
        g2d.beginPath();
        g2d.moveTo(xL, baseY);
        for (let i = 0; i < N; i++) {
          const px = lerp(xL, xR, i / (N - 1));
          const py = baseY - clamp(V[i], 0, 2.5) * 95;
          g2d.lineTo(px, py);
        }
        g2d.lineTo(xR, baseY);
        g2d.closePath();
        g2d.fillStyle = dark ? "rgba(253,164,175,0.22)" : "rgba(190,18,60,0.16)";
        g2d.fill();
        g2d.strokeStyle = dark ? "#fda4af" : "#be123c";
        g2d.lineWidth = 2;
        g2d.stroke();

        // Probability density |psi|^2
        g2d.beginPath();
        g2d.moveTo(xL, baseY);
        for (let i = 0; i < N; i++) {
          const px = lerp(xL, xR, i / (N - 1));
          const prob = re[i] * re[i] + im[i] * im[i];
          const py = baseY - clamp(prob * 2600, 0, 240);
          g2d.lineTo(px, py);
        }
        g2d.lineTo(xR, baseY);
        g2d.closePath();
        g2d.fillStyle = dark ? "rgba(56,189,248,0.28)" : "rgba(3,105,161,0.24)";
        g2d.fill();
        g2d.strokeStyle = dark ? "#38bdf8" : "#0369a1";
        g2d.lineWidth = 2.8;
        g2d.stroke();

        // Real part Re(psi)
        g2d.beginPath();
        for (let i = 0; i < N; i++) {
          const px = lerp(xL, xR, i / (N - 1));
          const py = baseY - 68 - clamp(re[i] * 240, -56, 56);
          if (i === 0) g2d.moveTo(px, py);
          else g2d.lineTo(px, py);
        }
        g2d.strokeStyle = dark ? "#34d399" : "#0a5c47";
        g2d.lineWidth = 1.6;
        g2d.stroke();
      }

      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 14, fill: "none", stroke: "var(--qm-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "line", { x1: 48, y1: 330, x2: 592, y2: 330, stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--qm-ink)" }, "Normalized 1D TDSE: |ψ(x,t)|² (Blue) & Re ψ (Green)");

      const { norm, meanX } = computeStats();
      moveHandle(launchHandle, lerp(48, 592, x0Frac), clamp(292 - k0 * 24, 68, 340), "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Potential V(x)", potKind],
        ["Conserved Norm ∫|ψ|²", fmt(norm, 4), "var(--qm-mint)"],
        ["⟨x⟩ / Steps", `${fmt(meanX, 2)} · t=${steps}`],
      ]);
      setStatus(ctx, `Norm = ${fmt(norm, 3)} conserved! Drag k₀ or switch V(x).`, "good");
    }

    seedPacket();
    drawFrame();
    if (K.common?.rafLoop) K.common.rafLoop(ctx, drawFrame);

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["free", "Free"],
          ["harmonic", "Harmonic"],
          ["barrier", "Barrier"],
          ["double", "Double Well"],
        ],
        potKind,
        (v) => {
          potKind = v;
          seedPacket();
          ctx.sfx.pop();
          drawFrame();
        },
      ),
    ]);
    const playBtn = ctx.btn("⏸ Pause", () => {
      running = !running;
      playBtn.textContent = running ? "⏸ Pause" : "▶ Play";
      ctx.sfx.pop();
    }, { primary: true });
    ctrlRow(ctx, [
      playBtn,
      ctx.btn("↺ Relaunch Packet", () => {
        seedPacket();
        ctx.sfx.whoosh();
        drawFrame();
      }, { className: "qm-btn-sky" }),
    ]);
  }

  // 4.2: Harmonic Oscillator Hermite Ladder a, a^dagger
  function mountHarmonicLadder(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Quantum harmonic oscillator parabola and Hermite eigenstate wavefunctions", "0 0 640 400");
    ctx.stage.append(svg);

    let n = 0;
    let mixWeight = 0; // 0 = pure |n>, >0 = mixed with |n+1>
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function hermite(k, x) {
      if (k === 0) return 1;
      if (k === 1) return 2 * x;
      let h0 = 1;
      let h1 = 2 * x;
      for (let i = 2; i <= k; i++) {
        const h2 = 2 * x * h1 - 2 * (i - 1) * h0;
        h0 = h1;
        h1 = h2;
      }
      return h1;
    }

    function fact(k) {
      let r = 1;
      for (let i = 2; i <= k; i++) r *= i;
      return r;
    }

    function psiN(k, x) {
      const norm = 1 / Math.sqrt(Math.pow(2, k) * fact(k) * Math.sqrt(Math.PI));
      return norm * hermite(k, x) * Math.exp(-0.5 * x * x);
    }

    const levelHandle = ctx.handle(handleLayer, 512, 300, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag energy ladder level n" },
      onDrag: {
        onMove: (_px, py) => {
          const picked = clamp(Math.round((336 - py) / 48 - 0.5), 0, 5);
          if (picked !== n) {
            n = picked;
            ctx.sfx.tone(240 + n * 75, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const cx = 320;
      const baseY = 336;
      const sx = 54; // px per unit x
      const sy = 48; // px per unit energy (E_n = n + 0.5)

      // Parabola V(x) = 0.5 * x^2
      let pD = "";
      for (let i = 0; i <= 80; i++) {
        const x = lerp(-3.8, 3.8, i / 80);
        const px = cx + x * sx;
        const py = clamp(baseY - 0.5 * x * x * sy, 46, baseY);
        pD += (i === 0 ? "M " : " L ") + `${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: pD, fill: "none", stroke: "var(--qm-axis)", "stroke-width": 2.6 });

      // All energy rungs 0..5
      for (let k = 0; k <= 5; k++) {
        const ek = k + 0.5;
        const yk = baseY - ek * sy;
        const xTurn = Math.sqrt(2 * ek);
        const active = k === n;
        ctx.shape(drawLayer, "line", {
          x1: cx - xTurn * sx,
          y1: yk,
          x2: cx + xTurn * sx,
          y2: yk,
          stroke: active ? "var(--qm-blue)" : "var(--qm-grid)",
          "stroke-width": active ? 2.6 : 1.4,
          "stroke-dasharray": active ? null : "4 3",
        });
        ctx.shape(drawLayer, "text", { x: 46, y: yk + 4, "font-size": 11.5, "font-weight": 800, fill: active ? "var(--qm-blue)" : "var(--qm-muted)" }, `E_${k}=${fmt(ek, 1)}ℏω`);
      }

      // Plot psi_n (or superposition) centered at E_n
      const eCur = n + 0.5 + (mixWeight > 0 && n < 5 ? mixWeight * 1.0 : 0);
      const yCur = baseY - eCur * sy;
      let wD = "";
      for (let i = 0; i <= 110; i++) {
        const x = lerp(-3.8, 3.8, i / 110);
        const c0 = Math.sqrt(1 - mixWeight);
        const c1 = Math.sqrt(mixWeight);
        const val = c0 * psiN(n, x) + (n < 5 ? c1 * psiN(n + 1, x) : 0);
        const px = cx + x * sx;
        const py = yCur - val * 58;
        wD += (i === 0 ? "M " : " L ") + `${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: wD, fill: "none", stroke: "var(--qm-mint)", "stroke-width": 3.2 });

      // Classical turning point dots
      const xt = Math.sqrt(2 * (n + 0.5));
      for (const sgn of [-1, 1]) {
        ctx.shape(drawLayer, "circle", { cx: cx + sgn * xt * sx, cy: yCur, r: 5, fill: "var(--qm-coral)" });
      }

      moveHandle(levelHandle, cx + xt * sx + 22, baseY - (n + 0.5) * sy, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Eigenstate", mixWeight > 0 && n < 5 ? `Mix |${n}⟩ + |${n + 1}⟩` : `|${n}⟩ (H_${n} Hermite)`],
        ["Energy ⟨H⟩", `${fmt(eCur, 2)} ℏω`],
        ["Nodes / Turning x_t", `${n} nodes · ±${fmt(xt, 2)}`],
      ]);

      setStatus(ctx, `Level n=${n}: E = ${fmt(n + 0.5, 1)}ℏω — notice tails leak past red turning dots!`, "good");
    }

    ctrlRow(ctx, [
      ctx.btn("⬆ Raise a†", () => { n = clamp(n + 1, 0, 5); ctx.sfx.tone(260 + n * 75, 0.06); render(); }, { primary: true }),
      ctx.btn("⬇ Lower a", () => { n = clamp(n - 1, 0, 5); ctx.sfx.tone(260 + n * 75, 0.06); render(); }, { className: "qm-btn-sky" }),
      ctx.btn("✨ Mix n & n+1", () => { mixWeight = mixWeight > 0 ? 0 : 0.5; ctx.sfx.chime(); render(); }, { className: "qm-btn-violet" }),
    ]);

    render();
  }

  // 4.3: Bra-Ket Dirac Hilbert Inner Product
  function mountDiracBraket(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Dirac bra-ket vectors in 2D Hilbert space showing inner product and projection", "0 0 640 400");
    ctx.stage.append(svg);

    let angPsi = Math.PI / 6;
    let angPhi = Math.PI / 2;
    let phiPhaseDeg = 0;

    const cx = 210;
    const cy = 200;
    const R = 122;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const psiHandle = ctx.handle(handleLayer, cx + R * Math.cos(angPsi), cy - R * Math.sin(angPsi), {
      color: "var(--qm-blue)",
      r: 12,
      hitR: 26,
      label: "ψ",
      pulse: true,
      attrs: { "aria-label": "Drag ket vector |psi>" },
      onDrag: {
        onMove: (px, py) => {
          angPsi = Math.atan2(cy - py, px - cx);
          ctx.sfx.tone(240 + Math.cos(angPsi - angPhi) ** 2 * 260, 0.03);
          render();
        },
      },
    });

    const phiHandle = ctx.handle(handleLayer, cx + R * Math.cos(angPhi), cy - R * Math.sin(angPhi), {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "φ",
      pulse: false,
      attrs: { "aria-label": "Drag bra vector <phi|" },
      onDrag: {
        onMove: (px, py) => {
          angPhi = Math.atan2(cy - py, px - cx);
          ctx.sfx.tone(240 + Math.cos(angPsi - angPhi) ** 2 * 260, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const phaseRad = (phiPhaseDeg * Math.PI) / 180;
      const psi0 = Math.cos(angPsi);
      const psi1 = Math.sin(angPsi);
      const phi0 = Math.cos(angPhi);
      const phi1 = Math.sin(angPhi);

      // <phi|psi> = phi0*psi0 + (phi1 e^{-i phase})*psi1
      const re = phi0 * psi0 + phi1 * psi1 * Math.cos(phaseRad);
      const im = -phi1 * psi1 * Math.sin(phaseRad);
      const prob = clamp(re * re + im * im, 0, 1);

      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--qm-sphere-fill)", stroke: "var(--qm-grid)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: cx - R - 14, y1: cy, x2: cx + R + 14, y2: cy, stroke: "var(--qm-grid)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "line", { x1: cx, y1: cy - R - 14, x2: cx, y2: cy + R + 14, stroke: "var(--qm-grid)", "stroke-width": 1.4 });

      const px = cx + R * psi0;
      const py = cy - R * psi1;
      const qx = cx + R * phi0;
      const qy = cy - R * phi1;

      // Real projection line
      const proj = psi0 * phi0 + psi1 * phi1;
      const prx = cx + R * proj * phi0;
      const pry = cy - R * proj * phi1;
      ctx.shape(drawLayer, "line", { x1: px, y1: py, x2: prx, y2: pry, stroke: "var(--qm-mint)", "stroke-width": 2, "stroke-dasharray": "4 3" });

      drawArrow(ctx, drawLayer, cx, cy, px, py, "var(--qm-blue)", 4.5);
      drawArrow(ctx, drawLayer, cx, cy, qx, qy, "var(--qm-gold-stroke)", 4.5);
      moveHandle(psiHandle, px, py, "var(--qm-blue)");
      moveHandle(phiHandle, qx, qy, "var(--qm-gold-stroke)");

      ctx.shape(drawLayer, "rect", { x: 372, y: 48, width: 228, height: 304, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 486, y: 80, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, "Dirac Bracket ⟨φ|ψ⟩");
      ctx.shape(drawLayer, "text", { x: 486, y: 120, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-violet)" }, `⟨φ|ψ⟩ = ${fmtComplex(re, im)}`);
      ctx.shape(drawLayer, "text", { x: 486, y: 158, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-mint)" }, `|⟨φ|ψ⟩|² = ${(prob * 100).toFixed(1)}%`);

      ctx.shape(drawLayer, "rect", { x: 396, y: 178, width: 180, height: 18, rx: 9, fill: "var(--qm-panel)", stroke: "var(--qm-panel-stroke)" });
      if (prob > 0.004) {
        ctx.shape(drawLayer, "rect", { x: 396, y: 178, width: Math.max(4, 180 * prob), height: 18, rx: 9, fill: "var(--qm-mint)" });
      }
      ctx.shape(drawLayer, "text", { x: 486, y: 242, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: prob < 0.01 ? "var(--qm-coral)" : "var(--qm-muted)" },
        prob < 0.01 ? "Orthogonal! ⟨φ|ψ⟩ = 0" : prob > 0.99 ? "Parallel! |⟨φ|ψ⟩|² = 1" : "Partial Hilbert overlap",
      );

      addReadout(ctx, [
        ["Inner Product ⟨φ|ψ⟩", fmtComplex(re, im)],
        ["Transition |⟨φ|ψ⟩|²", `${(prob * 100).toFixed(1)}%`, "var(--qm-mint)"],
        ["Bra Phase Offset", `${phiPhaseDeg}°`],
      ]);

      setStatus(ctx, prob < 0.01 ? "Orthogonal states! Zero transition probability." : `Overlap |⟨φ|ψ⟩|² = ${(prob * 100).toFixed(1)}%`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0, "φ=0°"],
          [90, "φ=90°"],
          [180, "φ=180°"],
        ],
        phiPhaseDeg,
        (v) => {
          phiPhaseDeg = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⊥ Make Orthogonal", () => { angPhi = angPsi + Math.PI / 2; phiPhaseDeg = 0; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("∥ Align Equal", () => { angPhi = angPsi; phiPhaseDeg = 0; ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
    ]);

    render();
  }

  // 4.4: Commutators [x, p] = i*hbar & Robertson Uncertainty
  function mountCommutatorsRobertson(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Robertson uncertainty rectangle versus commutator lower bound curve", "0 0 640 400");
    ctx.stage.append(svg);

    let pair = "sigxy"; // "sigxy" | "xp" | "commute"
    let theta = Math.PI / 5; // 0 .. pi/2 for qubit or sigma for xp

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 76;
    const gy0 = 330;
    const tHandle = ctx.handle(handleLayer, gx0 + 180, gy0 - 150, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag state parameter theta" },
      onDrag: {
        onMove: (px) => {
          theta = clamp(((px - gx0) / 480) * Math.PI, 0.08, Math.PI - 0.08);
          ctx.sfx.tone(240 + Math.sin(theta) * 200, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      let dA = 0;
      let dB = 0;
      let bound = 0;
      let labelA = "Δσ_x";
      let labelB = "Δσ_y";
      let commTxt = "[σ_x, σ_y] = 2iσ_z";

      if (pair === "sigxy") {
        // State cos(t/2)|0> + sin(t/2)|1>: <X>=sin t, <Y>=0, <Z>=cos t
        dA = Math.sqrt(Math.max(0, 1 - Math.sin(theta) ** 2)); // |cos t|
        dB = 1.0;
        bound = Math.abs(Math.cos(theta)); // 0.5 * |<[X,Y]>| = |<Z>|
      } else if (pair === "xp") {
        labelA = "Δx";
        labelB = "Δp";
        commTxt = "[x, p] = iℏ";
        const s = lerp(0.35, 2.2, theta / Math.PI);
        dA = s;
        dB = 0.5 / s;
        bound = 0.5;
      } else {
        labelA = "ΔH";
        labelB = "ΔL²";
        commTxt = "[H, L²] = 0";
        dA = 0;
        dB = 0;
        bound = 0;
      }

      ctx.shape(drawLayer, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, `Robertson Bound: ${labelA} · ${labelB} ≥ ½|⟨${commTxt.split("=")[0]}⟩|`);

      // Hyperbola plot on left
      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: 350, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: gx0, y1: 84, x2: gx0, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });

      if (bound > 0.01) {
        let hD = "";
        for (let i = 0; i <= 50; i++) {
          const xVal = lerp(0.25, 2.4, i / 50);
          const yVal = bound / xVal;
          const sx = gx0 + xVal * 105;
          const sy = clamp(gy0 - yVal * 105, 84, gy0);
          hD += (i === 0 ? "M " : " L ") + `${sx.toFixed(1)} ${sy.toFixed(1)}`;
        }
        ctx.shape(drawLayer, "path", { d: hD, fill: "none", stroke: "var(--qm-coral)", "stroke-width": 2.6, "stroke-dasharray": "5 3" });
      }

      const rectW = clamp(dA * 105, 6, 240);
      const rectH = clamp(dB * 105, 6, 220);
      ctx.shape(drawLayer, "rect", { x: gx0, y: gy0 - rectH, width: rectW, height: rectH, fill: pair === "commute" ? "var(--qm-mint-fill)" : "var(--qm-blue-fill)", stroke: pair === "commute" ? "var(--qm-mint)" : "var(--qm-blue)", "stroke-width": 2.4 });

      // Right commutator card
      ctx.shape(drawLayer, "rect", { x: 366, y: 78, width: 238, height: 252, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 485, y: 112, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-violet)" }, commTxt);
      ctx.shape(drawLayer, "text", { x: 485, y: 158, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-ink)" }, `${labelA} = ${fmt(dA, 2)} · ${labelB} = ${fmt(dB, 2)}`);
      ctx.shape(drawLayer, "text", { x: 485, y: 196, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-mint)" }, `Product = ${fmt(dA * dB, 2)}`);
      ctx.shape(drawLayer, "text", { x: 485, y: 230, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-coral)" }, `Bound ≥ ${fmt(bound, 2)}`);
      ctx.shape(drawLayer, "text", { x: 485, y: 282, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--qm-muted)" },
        pair === "commute" ? "Shared eigenstates: both 0!" : "Non-zero [A,B] forbids 0!",
      );

      // Drag rail at bottom
      ctx.shape(drawLayer, "line", { x1: gx0, y1: 356, x2: gx0 + 480, y2: 356, stroke: "var(--qm-grid)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(tHandle, gx0 + (theta / Math.PI) * 480, 356, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Operators", commTxt],
        [`${labelA} · ${labelB}`, fmt(dA * dB, 3)],
        ["Robertson Bound", `≥ ${fmt(bound, 3)}`, "var(--qm-mint)"],
      ]);

      setStatus(ctx, pair === "commute" ? "[H, L²]=0: simultaneous exact eigenstate (0·0)!" : `${labelA}·${labelB} = ${fmt(dA * dB, 2)} ≥ ${fmt(bound, 2)} satisfied!`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["sigxy", "σ_x, σ_y"],
          ["xp", "x, p"],
          ["commute", "H, L² (=0)"],
        ],
        pair,
        (v) => {
          pair = v;
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  // 4.5: Angular Momentum L^2, Lz & Spherical Harmonics
  function mountAngularHarmonics(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Spherical harmonic polar lobe plot and quantized angular momentum cone", "0 0 640 400");
    ctx.stage.append(svg);

    let l = 2;
    let m = 0;
    let probeTheta = Math.PI / 4;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 202;
    const cy = 200;
    const R = 114;

    function assocLegendre(ell, em, x) {
      const am = Math.abs(em);
      const s = Math.sqrt(Math.max(0, 1 - x * x));
      if (ell === 0) return 1;
      if (ell === 1) return am === 0 ? x : s;
      if (ell === 2) {
        if (am === 0) return 0.5 * (3 * x * x - 1);
        if (am === 1) return 3 * x * s;
        return 3 * (1 - x * x);
      }
      if (am === 0) return 0.5 * (5 * x * x * x - 3 * x);
      if (am === 1) return 1.5 * (5 * x * x - 1) * s;
      if (am === 2) return 15 * x * (1 - x * x);
      return 15 * Math.pow(s, 3);
    }

    function fact(k) {
      let r = 1;
      for (let i = 2; i <= k; i++) r *= i;
      return r;
    }

    function ylmSq(ell, em, theta) {
      const am = Math.abs(em);
      const pre = ((2 * ell + 1) / (4 * Math.PI)) * (fact(ell - am) / fact(ell + am));
      const p = assocLegendre(ell, am, Math.cos(theta));
      return pre * p * p;
    }

    const thHandle = ctx.handle(handleLayer, cx + R * Math.sin(probeTheta), cy - R * Math.cos(probeTheta), {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag polar probe angle theta" },
      onDrag: {
        onMove: (px, py) => {
          probeTheta = clamp(Math.atan2(Math.abs(px - cx), cy - py), 0, Math.PI);
          ctx.sfx.tone(240 + ylmSq(l, m, probeTheta) * 900, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      // Find max for clean scaling
      let maxVal = 1e-4;
      for (let i = 0; i <= 120; i++) {
        const v = ylmSq(l, m, (i / 120) * Math.PI);
        if (v > maxVal) maxVal = v;
      }

      // Polar lobe curve (mirrored left & right around z axis)
      let pts = [];
      for (let i = 0; i <= 180; i++) {
        const th = (i / 180) * Math.PI * 2;
        const val = ylmSq(l, m, th <= Math.PI ? th : 2 * Math.PI - th);
        const rad = R * (val / maxVal);
        const px = cx + rad * Math.sin(th);
        const py = cy - rad * Math.cos(th);
        pts.push(`${i === 0 ? "M" : "L"} ${px.toFixed(1)} ${py.toFixed(1)}`);
      }
      ctx.shape(drawLayer, "path", { d: pts.join(" ") + " Z", fill: "var(--qm-violet-fill)", stroke: "var(--qm-violet)", "stroke-width": 2.8 });
      ctx.shape(drawLayer, "line", { x1: cx, y1: 60, x2: cx, y2: 340, stroke: "var(--qm-axis)", "stroke-width": 1.6 });

      // Probe ray
      const probeVal = ylmSq(l, m, probeTheta);
      const pr = R * (probeVal / maxVal);
      const hx = cx + R * Math.sin(probeTheta);
      const hy = cy - R * Math.cos(probeTheta);
      ctx.shape(drawLayer, "line", { x1: cx, y1: cy, x2: hx, y2: hy, stroke: "var(--qm-gold-stroke)", "stroke-width": 1.8, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "circle", { cx: cx + pr * Math.sin(probeTheta), cy: cy - pr * Math.cos(probeTheta), r: 5.5, fill: "var(--qm-gold-stroke)" });
      moveHandle(thHandle, hx, hy, "var(--qm-gold-stroke)");

      // Right: Vector cone L_z = m hbar inside |L| = hbar sqrt(l(l+1))
      const rx = 486;
      const ry = 200;
      const lMag = Math.sqrt(l * (l + 1));
      const coneR = 96;
      ctx.shape(drawLayer, "rect", { x: 374, y: 42, width: 224, height: 316, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: rx, y: 72, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, `|Y_${l}^{${m}}(θ)|² & L Cone`);
      ctx.shape(drawLayer, "circle", { cx: rx, cy: ry, r: coneR, fill: "none", stroke: "var(--qm-grid)", "stroke-width": 1.4, "stroke-dasharray": "4 4" });
      ctx.shape(drawLayer, "line", { x1: rx, y1: ry - coneR - 8, x2: rx, y2: ry + coneR + 8, stroke: "var(--qm-axis)", "stroke-width": 1.5 });

      if (l > 0) {
        const cosCone = m / lMag;
        const sinCone = Math.sqrt(Math.max(0, 1 - cosCone * cosCone));
        const tipY = ry - coneR * cosCone;
        const tipX = rx + coneR * sinCone;
        ctx.shape(drawLayer, "ellipse", { cx: rx, cy: tipY, rx: Math.max(4, coneR * sinCone), ry: 12, fill: "var(--qm-blue-fill)", stroke: "var(--qm-blue)", "stroke-width": 1.6 });
        drawArrow(ctx, drawLayer, rx, ry, tipX, tipY, "var(--qm-blue)", 3.5);
      } else {
        ctx.shape(drawLayer, "circle", { cx: rx, cy: ry, r: 8, fill: "var(--qm-blue)" });
      }
      ctx.shape(drawLayer, "text", { x: rx, y: 332, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-blue)" }, `|L| = √${l * (l + 1)} ℏ · L_z = ${m}ℏ`);

      addReadout(ctx, [
        ["Quantum Numbers", `ℓ = ${l}, m = ${m}`],
        ["L² / L_z Eigenvalues", `${l * (l + 1)}ℏ² / ${m}ℏ`],
        ["|Y_ℓ^m(θ)|² at θ", `${fmt(probeVal, 3)} (${Math.round((probeTheta * 180) / Math.PI)}°)`],
      ]);

      setStatus(ctx, `ℓ=${l}, m=${m}: ${l - Math.abs(m)} polar node(s), L_z=${m}ℏ!`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0, "s (ℓ=0)"],
          [1, "p (ℓ=1)"],
          [2, "d (ℓ=2)"],
          [3, "f (ℓ=3)"],
        ],
        l,
        (v) => {
          l = Number(v);
          m = clamp(m, -l, l);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("m − 1", () => { m = clamp(m - 1, -l, l); ctx.sfx.pop(); render(); }, { className: "qm-btn-sky" }),
      ctx.btn("m = 0", () => { m = 0; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("m + 1", () => { m = clamp(m + 1, -l, l); ctx.sfx.pop(); render(); }, { className: "qm-btn-violet" }),
    ]);

    render();
  }

  // 4.6: Hydrogen Radial Orbitals
  function mountHydrogenRadial(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Hydrogen radial wavefunction and probability density P(r) = r^2 |R(r)|^2", "0 0 640 400");
    ctx.stage.append(svg);

    let orb = "2s";
    let rBohr = 3.0; // 0.2 .. 15 a0

    const specs = {
      "1s": { n: 1, l: 0, R: (r) => 2 * Math.exp(-r) },
      "2s": { n: 2, l: 0, R: (r) => (1 / Math.SQRT2) * (1 - 0.5 * r) * Math.exp(-0.5 * r) },
      "2p": { n: 2, l: 1, R: (r) => (1 / (2 * Math.sqrt(6))) * r * Math.exp(-0.5 * r) },
      "3s": { n: 3, l: 0, R: (r) => (2 / (3 * Math.sqrt(3))) * (1 - (2 * r) / 3 + (2 * r * r) / 27) * Math.exp(-r / 3) },
      "3p": { n: 3, l: 1, R: (r) => (8 / (27 * Math.sqrt(6))) * (1 - r / 6) * (r / 3) * Math.exp(-r / 3) },
      "3d": { n: 3, l: 2, R: (r) => (4 / (81 * Math.sqrt(30))) * r * r * Math.exp(-r / 3) },
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 72;
    const gx1 = 592;
    const gy0 = 318;
    const rToX = (r) => lerp(gx0, gx1, r / 16);
    const xToR = (x) => ((x - gx0) / (gx1 - gx0)) * 16;

    const rHandle = ctx.handle(handleLayer, rToX(rBohr), gy0, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "r",
      pulse: true,
      attrs: { "aria-label": "Drag radial distance probe r in Bohr radii" },
      onDrag: {
        onMove: (px) => {
          rBohr = clamp(xToR(px), 0.1, 15.8);
          const s = specs[orb];
          const p = rBohr * rBohr * s.R(rBohr) ** 2;
          ctx.sfx.tone(220 + p * 600, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const s = specs[orb];
      const nodes = s.n - s.l - 1;
      ctx.shape(drawLayer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, `Hydrogen ${orb} Radial Density P(r) = r²|R_{${s.n}${s.l}}(r)|² (${nodes} node${nodes === 1 ? "" : "s"})`);

      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2.2 });
      ctx.shape(drawLayer, "line", { x1: gx0, y1: 68, x2: gx0, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2.2 });

      for (let r = 0; r <= 16; r += 4) {
        const tx = rToX(r);
        ctx.shape(drawLayer, "text", { x: tx, y: gy0 + 20, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--qm-muted)" }, `${r}a₀`);
      }

      let maxP = 1e-4;
      for (let i = 0; i <= 160; i++) {
        const r = (i / 160) * 16;
        const p = r * r * s.R(r) ** 2;
        if (p > maxP) maxP = p;
      }

      let dP = `M ${gx0} ${gy0}`;
      for (let i = 1; i <= 160; i++) {
        const r = (i / 160) * 16;
        const p = r * r * s.R(r) ** 2;
        const px = rToX(r);
        const py = gy0 - (p / maxP) * 226;
        dP += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      dP += ` L ${gx1} ${gy0} Z`;
      ctx.shape(drawLayer, "path", { d: dP, fill: "var(--qm-blue-fill)", stroke: "var(--qm-blue)", "stroke-width": 3 });

      const curP = rBohr * rBohr * s.R(rBohr) ** 2;
      const cx = rToX(rBohr);
      const cy = gy0 - (curP / maxP) * 226;
      ctx.shape(drawLayer, "line", { x1: cx, y1: 68, x2: cx, y2: gy0, stroke: "var(--qm-gold-stroke)", "stroke-width": 2, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "circle", { cx, cy, r: 6.5, fill: "var(--qm-gold-stroke)" });
      moveHandle(rHandle, cx, gy0, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Orbital (n, ℓ)", `${orb} (n=${s.n}, ℓ=${s.l})`],
        ["Radial Nodes", `${nodes} (n − ℓ − 1)`],
        ["P(r) at r", `${fmt(curP, 3)} / a₀ at ${fmt(rBohr, 1)}a₀`, "var(--qm-blue)"],
      ]);

      setStatus(ctx, `${orb}: ${nodes} radial node(s). Drag r in Bohr radii a₀!`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["1s", "1s"],
          ["2s", "2s"],
          ["2p", "2p"],
          ["3s", "3s"],
          ["3p", "3p"],
          ["3d", "3d"],
        ],
        orb,
        (v) => {
          orb = v;
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  // 4.7: Pauli Spin-1/2 Matrices & Larmor Precession
  function mountPauliLarmor(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Spin-1/2 Larmor precession around magnetic field B on Bloch sphere", "0 0 640 400");
    ctx.stage.append(svg);

    let tiltDeg = 45; // spin tilt angle from +Z
    let bField = 1.4; // omega_L = bField rad/s
    let phi = 0;
    let running = true;

    const cx = 210;
    const cy = 200;
    const R = 132;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function project(x, y, z) {
      return { sx: cx + R * (0.9 * y - 0.32 * x), sy: cy - R * (0.92 * z - 0.18 * x) };
    }

    const tiltHandle = ctx.handle(handleLayer, 490, 200, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag spin tilt angle theta" },
      onDrag: {
        onMove: (_px, py) => {
          tiltDeg = clamp(Math.round(((py - 84) / 232) * 180), 5, 175);
          ctx.sfx.tone(240 + (180 - tiltDeg) * 1.4, 0.03);
          drawFrame();
        },
      },
    });

    function drawFrame() {
      drawLayer.replaceChildren();
      const th = (tiltDeg * Math.PI) / 180;
      const sx = Math.sin(th) * Math.cos(phi);
      const sy = Math.sin(th) * Math.sin(phi);
      const sz = Math.cos(th);

      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--qm-sphere-fill)", stroke: "var(--qm-blue)", "stroke-width": 2 });
      // Precession cone circle at z = cos(th)
      const centerZ = project(0, 0, sz);
      ctx.shape(drawLayer, "ellipse", { cx: centerZ.sx, cy: centerZ.sy, rx: Math.max(4, R * Math.sin(th) * 0.92), ry: Math.max(2, R * Math.sin(th) * 0.28), fill: "none", stroke: "var(--qm-mint)", "stroke-width": 1.8, "stroke-dasharray": "4 3" });

      // Magnetic field B along +Z
      drawArrow(ctx, drawLayer, cx, cy + 40, cx, cy - R - 18, "var(--qm-coral)", 3.5);
      ctx.shape(drawLayer, "text", { x: cx + 14, y: cy - R - 6, "font-size": 13, "font-weight": 800, fill: "var(--qm-coral)" }, "B (+Z)");

      const tip = project(sx, sy, sz);
      drawArrow(ctx, drawLayer, cx, cy, tip.sx, tip.sy, "var(--qm-gold-stroke)", 5);

      // Right card: Pauli expectations + tilt rail
      ctx.shape(drawLayer, "rect", { x: 378, y: 44, width: 224, height: 312, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 490, y: 72, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "Pauli Spin Precession");

      ctx.shape(drawLayer, "line", { x1: 416, y1: 84, x2: 416, y2: 316, stroke: "var(--qm-grid)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(tiltHandle, 416, 84 + (tiltDeg / 180) * 232, "var(--qm-gold-stroke)");

      ctx.shape(drawLayer, "text", { x: 512, y: 126, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-mint)" }, `⟨σ_x⟩ = ${fmtSigned(sx)}`);
      ctx.shape(drawLayer, "text", { x: 512, y: 162, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-violet)" }, `⟨σ_y⟩ = ${fmtSigned(sy)}`);
      ctx.shape(drawLayer, "text", { x: 512, y: 198, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-blue)" }, `⟨σ_z⟩ = ${fmtSigned(sz)}`);
      ctx.shape(drawLayer, "text", { x: 512, y: 248, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-coral)" }, `ω_L = ${fmt(bField, 1)} γB₀`);

      addReadout(ctx, [
        ["Tilt θ / Larmor ω_L", `${tiltDeg}° · ${fmt(bField, 1)} rad/s`],
        ["⟨σ_x⟩, ⟨σ_y⟩, ⟨σ_z⟩", `${fmtSigned(sx)}, ${fmtSigned(sy)}, ${fmtSigned(sz)}`],
      ]);
      setStatus(ctx, `Precessing around B along Z at ω_L = ${fmt(bField, 1)}!`, "good");
    }

    if (K.common?.rafLoop) {
      K.common.rafLoop(ctx, (dt) => {
        if (running) phi = (phi + dt * bField * 1.4) % (Math.PI * 2);
        drawFrame();
      });
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          [0.6, "Weak B"],
          [1.4, "Mid B"],
          [2.8, "Strong B"],
        ],
        bField,
        (v) => {
          bField = Number(v);
          ctx.sfx.pop();
          drawFrame();
        },
      ),
    ]);
    const pBtn = ctx.btn("⏸ Pause", () => {
      running = !running;
      pBtn.textContent = running ? "⏸ Pause" : "▶ Play";
      ctx.sfx.pop();
    }, { primary: true });
    ctrlRow(ctx, [pBtn]);

    drawFrame();
  }

  // 4.8: Variational Ground-State Upper Bound
  function mountVariationalBound(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Variational principle trial energy curve E(alpha) above exact ground state E0", "0 0 640 400");
    ctx.stage.append(svg);

    let pot = "harmonic"; // "harmonic" | "quartic"
    let alpha = 0.9; // 0.2 .. 1.6

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 76;
    const gx1 = 588;
    const gy0 = 318;
    const gyTop = 64;
    const aToX = (a) => lerp(gx0, gx1, (a - 0.15) / 1.55);
    const xToA = (x) => 0.15 + ((x - gx0) / (gx1 - gx0)) * 1.55;

    function energies(a) {
      // psi(x) = (2a/pi)^(1/4) exp(-a x^2) -> <T> = a/2, <x^2> = 1/(4a), <x^4> = 3/(16 a^2)
      const T = 0.5 * a;
      if (pot === "harmonic") {
        // H = -0.5 d^2/dx^2 + 0.5 x^2 -> exact E0 = 0.5 at a = 0.5
        const V = 0.5 * (1 / (4 * a));
        return { T, V, E: T + V, exact: 0.5, optA: 0.5 };
      }
      // Quartic V = 0.5 x^4 -> exact E0 ≈ 0.53018, optimal Gaussian a ≈ 0.9086
      const V = 0.5 * (3 / (16 * a * a));
      return { T, V, E: T + V, exact: 0.5302, optA: 0.9086 };
    }

    const aHandle = ctx.handle(handleLayer, aToX(alpha), gy0, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag variational parameter alpha" },
      onDrag: {
        onMove: (px) => {
          alpha = clamp(xToA(px), 0.18, 1.65);
          const { E, exact } = energies(alpha);
          ctx.sfx.tone(240 + (1 / Math.max(0.2, E - exact + 0.2)) * 40, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const cur = energies(alpha);
      const eMax = 1.6;
      const eToY = (e) => clamp(gy0 - (e / eMax) * (gy0 - gyTop), gyTop, gy0);

      ctx.shape(drawLayer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" },
        pot === "harmonic" ? "Harmonic Well: E_trial(α) ≥ E₀ = 0.500" : "Quartic Anharmonic V=½x⁴: E_trial(α) ≥ E₀ ≈ 0.530",
      );

      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: gx0, y1: gyTop, x2: gx0, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });

      // Exact ground state line
      const yExact = eToY(cur.exact);
      ctx.shape(drawLayer, "line", { x1: gx0, y1: yExact, x2: gx1, y2: yExact, stroke: "var(--qm-mint)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      callout(ctx, drawLayer, 514, yExact + 16, `Exact E₀ = ${fmt(cur.exact, 3)}`, { fontSize: 11, color: "var(--qm-mint)", stroke: "var(--qm-mint)" });

      // Trial curve E(alpha)
      let dE = "";
      for (let i = 0; i <= 80; i++) {
        const a = lerp(0.18, 1.65, i / 80);
        const e = energies(a).E;
        const px = aToX(a);
        const py = eToY(e);
        dE += (i === 0 ? "M " : " L ") + `${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dE, fill: "none", stroke: "var(--qm-blue)", "stroke-width": 3.2 });

      const cx = aToX(alpha);
      const cy = eToY(cur.E);
      ctx.shape(drawLayer, "circle", { cx, cy, r: 7, fill: "var(--qm-gold-stroke)" });
      moveHandle(aHandle, cx, gy0, "var(--qm-gold-stroke)");

      const gap = cur.E - cur.exact;
      addReadout(ctx, [
        ["Trial Width α", fmt(alpha, 2)],
        ["⟨T⟩ + ⟨V⟩ = E_trial", `${fmt(cur.T, 3)} + ${fmt(cur.V, 3)} = ${fmt(cur.E, 3)}`],
        ["Upper Bound Gap", `+${fmt(gap, 4)} above E₀`, gap < 0.02 ? "var(--qm-mint)" : "var(--qm-gold)"],
      ]);

      setStatus(ctx, Math.abs(alpha - cur.optA) < 0.06 ? `Minimized! E_trial = ${fmt(cur.E, 3)} (gap ${fmt(gap, 3)})!` : "Drag α to slide down the valley to minimum energy!", gap < 0.02 ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["harmonic", "Harmonic ½x²"],
          ["quartic", "Quartic ½x⁴"],
        ],
        pot,
        (v) => {
          pot = v;
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🎯 Snap to Optimal α", () => {
        alpha = energies(alpha).optA;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 4.9: WKB Tunneling Transmission
  function mountWkbTunneling(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("WKB semiclassical tunneling through curved barrier with turning points", "0 0 640 400");
    ctx.stage.append(svg);

    let shape = "gaussian"; // "gaussian" | "triangle" | "parabola"
    let energy = 0.55; // 0.15 .. 0.95 of Vmax = 1.0

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 64;
    const gx1 = 584;
    const gy0 = 326;
    const gyTop = 76;
    const eToY = (e) => gy0 - e * (gy0 - gyTop);
    const yToE = (y) => (gy0 - y) / (gy0 - gyTop);

    function vAt(u) {
      // u in [-2, 2]
      if (shape === "gaussian") return Math.exp(-2.2 * u * u);
      if (shape === "triangle") return u < 0 ? 0 : clamp(1 - u / 1.4, 0, 1);
      return clamp(1 - 0.65 * u * u, 0, 1);
    }

    const eHandle = ctx.handle(handleLayer, 108, eToY(energy), {
      color: "var(--qm-blue)",
      r: 12,
      hitR: 26,
      label: "E",
      pulse: true,
      attrs: { "aria-label": "Drag incident energy E" },
      onDrag: {
        onMove: (_px, py) => {
          energy = clamp(yToE(py), 0.12, 0.96);
          ctx.sfx.tone(220 + energy * 240, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      // Compute WKB action integral int sqrt(V(u) - E) du
      let integral = 0;
      let x1 = null;
      let x2 = null;
      const steps = 160;
      const du = 4 / steps;
      const forbidPts = [];
      for (let i = 0; i <= steps; i++) {
        const u = lerp(-2, 2, i / steps);
        const vu = vAt(u);
        const px = lerp(gx0, gx1, i / steps);
        if (vu > energy) {
          if (x1 === null) x1 = u;
          x2 = u;
          integral += Math.sqrt(vu - energy) * du;
          forbidPts.push(`${px.toFixed(1)},${eToY(vu).toFixed(1)}`);
        }
      }
      const scaleGamma = 4.6;
      const gamma = scaleGamma * integral;
      const T = clamp(Math.exp(-2 * gamma), 1e-5, 1);

      ctx.shape(drawLayer, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, "WKB Forbidden Action Integral & Turning Points");

      // Shaded forbidden region V(x) > E
      if (forbidPts.length >= 2) {
        const firstX = forbidPts[0].split(",")[0];
        const lastX = forbidPts[forbidPts.length - 1].split(",")[0];
        const yE = eToY(energy).toFixed(1);
        ctx.shape(drawLayer, "polygon", {
          points: `${firstX},${yE} ${forbidPts.join(" ")} ${lastX},${yE}`,
          fill: "var(--qm-coral-fill)",
        });
      }

      // Potential curve V(x)
      let dV = `M ${gx0} ${gy0}`;
      for (let i = 0; i <= steps; i++) {
        const u = lerp(-2, 2, i / steps);
        dV += ` L ${lerp(gx0, gx1, i / steps).toFixed(1)} ${eToY(vAt(u)).toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dV, fill: "none", stroke: "var(--qm-coral)", "stroke-width": 3 });
      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });

      const yE = eToY(energy);
      ctx.shape(drawLayer, "line", { x1: gx0, y1: yE, x2: gx1, y2: yE, stroke: "var(--qm-blue)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
      moveHandle(eHandle, 92, yE, "var(--qm-blue)");

      if (x1 !== null && x2 !== null) {
        for (const uTurn of [x1, x2]) {
          const tx = lerp(gx0, gx1, (uTurn + 2) / 4);
          ctx.shape(drawLayer, "circle", { cx: tx, cy: yE, r: 5.5, fill: "var(--qm-gold-stroke)" });
        }
      }

      addReadout(ctx, [
        ["Barrier Shape", shape],
        ["Energy E / V_max", fmt(energy, 2)],
        ["WKB Action γ", fmt(gamma, 2)],
        ["Transmission e^{−2γ}", `${(T * 100).toFixed(2)}%`, "var(--qm-mint)"],
      ]);

      setStatus(ctx, `Turning points [${fmt(x1 ?? 0, 2)}, ${fmt(x2 ?? 0, 2)}]: T_WKB = ${(T * 100).toFixed(2)}%`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          ["gaussian", "Gaussian"],
          ["triangle", "Fowler-Nordheim"],
          ["parabola", "Inverted Parabola"],
        ],
        shape,
        (v) => {
          shape = v;
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  const chapters = [
    {
      id: "tdse-schrodinger-packet",
      tier: "ug",
      icon: "🌊",
      title: "Time-Dependent Schrödinger Packet",
      prompt: "Drag k₀ to launch a normalized wavepacket against harmonic wells and barriers while total probability stays 1.000!",
      speech: {
        en: "Drag initial momentum k zero and switch potentials to watch a normalized Schrodinger wavepacket scatter and tunnel in real time.",
        fr: "Glisse l'impulsion k zéro et change de potentiel pour observer un paquet d'ondes normalisé diffuser et franchir la barrière.",
        zh: "拖动初动量 k₀ 并切换势场，实时观察归一化薛定谔波包怎样演化、反射与隧穿，总概率始终守恒。",
        yue: "拖動初動量 k₀ 並切換勢場，實時睇住歸一化薛定諤波包點樣演化、反射同穿隧，總概率永遠守恆。",
      },
      biggerIdea: {
        summary: "Like ripples racing across a tank, a quantum wavepacket spreads and splits when it hits a barrier—yet the total chance of finding the particle somewhere stays locked at 100%!",
        formula: "iℏ ∂ψ/∂t = [−(ℏ²/2m)∂²/∂x² + V(x)]ψ,  ∫|ψ(x,t)|² dx = 1",
        note: "Unitary time evolution U(t)=e^{−iHt/ℏ} preserves the L² norm strictly at every step.",
      },
      mount: mountTdsePacket,
    },
    {
      id: "harmonic-oscillator-hermite",
      tier: "ug",
      icon: "🔔",
      title: "Harmonic Oscillator Ladder a, a†",
      prompt: "Tap raising a† and lowering a (or drag n) to climb Hermite eigenstates and see tails leak outside classical bounds!",
      speech: {
        en: "Tap the raising and lowering ladder operators to climb harmonic oscillator levels and inspect Hermite wavefunctions.",
        fr: "Utilise les opérateurs échelle a et a croix pour grimper les niveaux de l'oscillateur harmonique et voir les polynômes d'Hermite.",
        zh: "点击升降算符或拖动能级，攀登量子谐振子阶梯，观察厄米本征态怎样渗入经典禁区。",
        yue: "撳升降算符或者拖動能級，行上量子諧振子樓梯，睇下厄米本徵態點樣滲入經典禁區。",
      },
      biggerIdea: {
        summary: "Every spring-like trap in nature—from vibrating molecules to laser light modes—climbs an evenly spaced ladder separated by ℏω steps, never dipping below ½ℏω zero-point energy.",
        formula: "a†|n⟩ = √(n+1)|n+1⟩,  a|n⟩ = √n|n−1⟩,  E_n = ℏω(n + ½)",
        note: "Superposing |n⟩ + |n+1⟩ creates an oscillating probability centroid at frequency ω.",
      },
      mount: mountHarmonicLadder,
    },
    {
      id: "dirac-braket-hilbert",
      tier: "ug",
      icon: "📐",
      title: "Bra-Ket Dirac Inner Product",
      prompt: "Drag ket |ψ⟩ and bra ⟨φ| in Hilbert space to watch their complex inner product ⟨φ|ψ⟩ and overlap |⟨φ|ψ⟩|²!",
      speech: {
        en: "Drag state vectors psi and phi in Hilbert space to measure their Dirac inner product and transition probability.",
        fr: "Glisse les vecteurs psi et phi dans l'espace de Hilbert pour mesurer leur produit scalaire de Dirac.",
        zh: "在希尔伯特空间拖动右矢 |ψ⟩ 和左矢 ⟨φ|，测量狄拉克内积和跃迁概率。",
        yue: "喺希爾伯特空間拖動右矢 |ψ⟩ 同左矢 ⟨φ|，測量狄拉克內積同躍遷概率。",
      },
      biggerIdea: {
        summary: "Dirac's bra ⟨φ| and ket |ψ⟩ act like a gentle shadow-caster: they ask how much of one quantum wave points along another, giving the probability amplitude for a state transition.",
        formula: "⟨φ|ψ⟩ = Σ_i φ_i* ψ_i,  P(φ | ψ) = |⟨φ|ψ⟩|²",
        note: "Notice the complex conjugation in the bra ⟨φ|: ⟨φ|ψ⟩ = ⟨ψ|φ⟩*, ensuring ⟨ψ|ψ⟩ ≥ 0.",
      },
      mount: mountDiracBraket,
    },
    {
      id: "commutators-robertson-uncertainty",
      tier: "ug",
      icon: "⚖️",
      title: "Commutators [x,p]=iℏ & Robertson",
      prompt: "Drag θ across σ_x/σ_y, x/p, and commuting H/L² to see when non-zero commutators enforce an uncertainty floor!",
      speech: {
        en: "Test commuting versus non-commuting operators! Whenever [A, B] is nonzero, Robertson's bound forbids shrinking both uncertainties to zero.",
        fr: "Compare les opérateurs qui commutent et ceux qui ne commutent pas selon l'inégalité de Robertson.",
        zh: "对比对易与不对易算符！只要对易子不为零，罗伯逊不确定性关系就禁止两者同时精确为零。",
        yue: "對比對易同唔對易算符！只要對易子唔係零，羅伯遜不確定性關係就唔准兩者同時精確為零。",
      },
      biggerIdea: {
        summary: "Asking two questions in reverse order—measure position then momentum vs momentum then position—gives different results when [A,B] ≠ 0, forcing nature's minimum uncertainty rectangle!",
        formula: "ΔA ΔB ≥ ½ |⟨[A, B]⟩|,  [x, p] = iℏ,  [σ_x, σ_y] = 2iσ_z",
        note: "Commuting observables ([H, L²] = 0) share simultaneous eigenstates where both ΔA and ΔB vanish.",
      },
      mount: mountCommutatorsRobertson,
    },
    {
      id: "angular-momentum-harmonics",
      tier: "ug",
      icon: "🌐",
      title: "Angular Momentum L², L_z & Y_ℓ^m",
      prompt: "Pick (ℓ, m) and drag θ on the polar lobe plot to see spherical harmonic orbitals and quantized L_z vector cones!",
      speech: {
        en: "Choose orbital quantum numbers ell and m and drag angle theta to inspect spherical harmonics and quantized angular momentum cones.",
        fr: "Choisis ell et m et fais glisser thêta pour explorer les harmoniques sphériques et les cônes quantifiés de moment cinétique.",
        zh: "选择角动量量子数 ℓ 和 m 并拖动极角 θ，观察球谐函数花瓣和量子化角动量圆锥。",
        yue: "揀角動量量子數 ℓ 同 m 並拖動極角 θ，觀察球諧函數花瓣同量子化角動量圓錐。",
      },
      biggerIdea: {
        summary: "A spinning quantum electron never lines its arrow completely upright along Z: its total length √(ℓ(ℓ+1))ℏ always exceeds its Z-shadow mℏ, tracing out an uncertain cone!",
        formula: "L² Y_ℓ^m = ℏ²ℓ(ℓ+1) Y_ℓ^m,  L_z Y_ℓ^m = mℏ Y_ℓ^m",
        note: "Atomic s, p, d, f orbital shapes in chemistry are literally the angular lobes of Y_ℓ^m(θ, φ).",
      },
      mount: mountAngularHarmonics,
    },
    {
      id: "hydrogen-radial-orbitals",
      tier: "ug",
      icon: "⚛️",
      title: "Hydrogen Radial Orbitals R_{nℓ}",
      prompt: "Switch 1s through 3d and drag radial probe r in Bohr radii a₀ to locate radial nodes n − ℓ − 1!",
      speech: {
        en: "Switch between hydrogen orbitals one s through three d and drag radius r to find peak shell probabilities and radial nodes.",
        fr: "Passe des orbitales 1s à 3d et glisse le rayon r pour repérer les pics de probabilité radiale et les nœuds.",
        zh: "在 1s 到 3d 氢原子轨道间切换，拖动半径 r 找到径向概率峰值与 n−ℓ−1 个径向节点。",
        yue: "喺 1s 到 3d 氫原子軌道之間切換，拖動半徑 r 搵出徑向概率峰值同 n−ℓ−1 個徑向節點。",
      },
      biggerIdea: {
        summary: "Hydrogen's radial shells nest like Russian dolls separated by quiet spherical nodes. Higher angular momentum ℓ flings the wave outward away from the nucleus!",
        formula: "P_{nℓ}(r) = r² |R_{nℓ}(r)|²,  # radial nodes = n − ℓ − 1",
        note: "For 1s, P(r) peaks at exactly 1 a₀ (Bohr radius); 3d has 0 radial nodes and peaks at 9 a₀.",
      },
      mount: mountHydrogenRadial,
    },
    {
      id: "pauli-spin-larmor",
      tier: "ug",
      icon: "🧭",
      title: "Pauli Spin-1/2 & Larmor Precession",
      prompt: "Drag spin tilt θ and adjust magnetic field B to watch the spin vector precess around Z at Larmor frequency ω_L!",
      speech: {
        en: "Drag the spin tilt angle and change magnetic field strength B to watch Pauli spin expectations precess in Larmor motion.",
        fr: "Glisse l'angle de spin et règle le champ magnétique B pour observer la précession de Larmor.",
        zh: "拖动自旋倾角并调节磁场强度 B，观察泡利自旋矢量怎样以拉莫尔频率进动。",
        yue: "拖動自旋傾角並調節磁場強度 B，睇住泡利自旋矢量點樣以拉莫爾頻率進動。",
      },
      biggerIdea: {
        summary: "Like a tilted spinning top wobbling gently in gravity, a magnetic spin-1/2 qubit circles steadily around an applied magnetic field at speed proportional to B!",
        formula: "H = −(ℏω_L/2) σ_z  ⇒  ⟨σ_x(t)⟩ = sinθ cos(ω_L t)",
        note: "Larmor precession is the physical heart of NMR, MRI medical imaging, and microwave qubit Z/X/Y gates.",
      },
      mount: mountPauliLarmor,
    },
    {
      id: "variational-ground-bound",
      tier: "ug",
      icon: "⛰️",
      title: "Variational Ground-State Bound",
      prompt: "Drag trial width α of a Gaussian ansatz to slide down the energy valley—any guess always stays above exact E₀!",
      speech: {
        en: "Drag trial width alpha to minimize kinetic plus potential energy! The variational theorem guarantees your energy never drops below the true ground state.",
        fr: "Glisse le paramètre d'essai alpha pour minimiser l'énergie ! Le principe variationnel garantit qu'elle reste au-dessus de E zéro.",
        zh: "拖动试探波函数宽度参数 α 寻找能量谷底！变分原理保证试探能量永远高于真实基态能量 E₀。",
        yue: "拖動試探波函數寬度參數 α 搵出能量谷底！變分原理保證試探能量永遠高於真實基態 E₀。",
      },
      biggerIdea: {
        summary: "Because the true ground state is the lowest possible energy any wave can have, every trial guess forms an upper ceiling—squeezing the trial knob pulls us right toward nature's answer!",
        formula: "E_trial(α) = ⟨ψ(α)|H|ψ(α)⟩ / ⟨ψ(α)|ψ(α)⟩ ≥ E₀",
        note: "Even for anharmonic V=½x⁴ with no closed-form solution, a single-parameter Gaussian gets within 2.5% of E₀.",
      },
      mount: mountVariationalBound,
    },
    {
      id: "wkb-tunneling-transmission",
      tier: "ug",
      icon: "🧱",
      title: "WKB Tunneling Transmission",
      prompt: "Drag particle energy E below curved barriers to locate classical turning points and integrate the forbidden WKB area!",
      speech: {
        en: "Drag particle energy E below curved potential barriers to see classical turning points and the WKB exponential tunneling integral.",
        fr: "Glisse l'énergie E sous les barrières courbes pour voir les points de retournement et l'intégrale tunnel WKB.",
        zh: "拖动粒子能量 E 穿过弯曲势垒，观察经典转折点并计算 WKB 禁区隧穿作用量积分。",
        yue: "拖動粒子能量 E 穿過彎曲勢壘，睇下經典轉折點並計算 WKB 禁區穿隧作用量積分。",
      },
      biggerIdea: {
        summary: "Real barriers—from alpha particles escaping nuclei to electrons leaving silicon chips—aren't flat rectangles. WKB adds up tiny slices of decay across the forbidden mountain!",
        formula: "T_WKB ≈ exp(−2γ),  γ = (1/ℏ) ∫_{x₁}^{x₂} √(2m(V(x) − E)) dx",
        note: "WKB connects seamlessly between classical oscillatory regions (E > V) and evanescent exponential decay (E < V).",
      },
      mount: mountWkbTunneling,
    },
  ];

  S.registerUnit("quantum", "u4-wave-mechanics", chapters);
})();
