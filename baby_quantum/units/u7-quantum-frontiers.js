/* Unit 7 (PhD · Doctoral): Path Integrals & Topology (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyQuantumKit;
  const {
    clamp,
    lerp,
    fmt,
    wrapCtx,
    setStatus,
    moveHandle,
    addReadout,
    ctrlRow,
    drawArrow,
    drawPanel,
  } = K;

  // 7.1: Path Integral Feynman Sum-Over-Histories Phasors
  function mountFeynmanPhasors(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Feynman path integral showing paths from A to B and summed phasor arrows", "0 0 640 400");
    ctx.stage.append(svg);

    let bend = 0.0; // -1.8 .. 1.8 deviation from classical straight path
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pathHandle = ctx.handle(handleLayer, 185, 200, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag path midpoint deviation away from classical path" },
      onDrag: {
        onMove: (_px, py) => {
          bend = clamp((200 - py) / 76, -1.8, 1.8);
          ctx.sfx.tone(240 + Math.exp(-bend * bend * 2) * 260, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const xA = 64;
      const xB = 310;
      const yMid = 200;

      ctx.shape(drawLayer, "text", { x: 187, y: 46, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "Sum Over Histories x(t)");

      // Draw 9 neighboring paths around `bend`
      const phasors = [];
      for (let k = -4; k <= 4; k++) {
        const b = bend + k * 0.22;
        // Free action S ~ integral (dx/dt)^2 dt = S_cl + c * b^2
        const action = 4.2 * b * b;
        phasors.push({ b, action });
        const midY = yMid - b * 76;
        const isMain = k === 0;
        ctx.shape(drawLayer, "path", {
          d: `M ${xA} ${yMid} Q ${(xA + xB) / 2} ${midY.toFixed(1)} ${xB} ${yMid}`,
          fill: "none",
          stroke: isMain ? "var(--qm-gold-stroke)" : "var(--qm-blue)",
          "stroke-width": isMain ? 3.5 : 1.5,
          opacity: isMain ? 1 : 0.48,
        });
      }
      ctx.shape(drawLayer, "circle", { cx: xA, cy: yMid, r: 6, fill: "var(--qm-mint)" });
      ctx.shape(drawLayer, "circle", { cx: xB, cy: yMid, r: 6, fill: "var(--qm-mint)" });
      moveHandle(pathHandle, (xA + xB) / 2, yMid - bend * 76, "var(--qm-gold-stroke)");

      // Right card: Tip-to-tail Feynman phasor sum
      ctx.shape(drawLayer, "rect", { x: 344, y: 44, width: 258, height: 312, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 473, y: 74, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "Phasor Sum Σ exp(iS[x]/ℏ)");

      let sx = 398;
      let sy = 216;
      const stepLen = 22;
      for (const p of phasors) {
        const nx = sx + stepLen * Math.cos(p.action);
        const ny = sy - stepLen * Math.sin(p.action);
        drawArrow(ctx, drawLayer, sx, sy, nx, ny, "var(--qm-blue)", 2.2);
        sx = nx;
        sy = ny;
      }
      drawArrow(ctx, drawLayer, 398, 216, sx, sy, "var(--qm-mint)", 4);

      const ampMag = Math.hypot(sx - 398, sy - 216) / (9 * stepLen);
      ctx.shape(drawLayer, "text", { x: 473, y: 314, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: ampMag > 0.6 ? "var(--qm-mint)" : "var(--qm-coral)" },
        `Coherent Sum |K| = ${(ampMag * 100).toFixed(0)}%`,
      );

      addReadout(ctx, [
        ["Path Bend δx", fmt(bend, 2)],
        ["Action S/ℏ (center)", fmt(4.2 * bend * bend, 2)],
        ["Phasor Coherence |K|", `${(ampMag * 100).toFixed(0)}%`, ampMag > 0.6 ? "var(--qm-mint)" : "var(--qm-coral)"],
      ]);

      setStatus(ctx, Math.abs(bend) < 0.15 ? "Stationary action δS = 0! All nearby phasors align!" : "Off classical path: rapidly spinning phasors cancel!", Math.abs(bend) < 0.15 ? "good" : "warn");
    }

    ctrlRow(ctx, [
      ctx.btn("🎯 Classical δS = 0", () => { bend = 0; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("🌀 Curved Flank", () => { bend = 1.25; ctx.sfx.pop(); render(); }, { className: "qm-btn-amber" }),
    ]);

    render();
  }

  // 7.2: Quantum Hall Chern Number & Edge States
  function mountQuantumHallChern(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Integer quantum Hall plateaus and chiral edge highways", "0 0 640 400");
    ctx.stage.append(svg);

    let ef = 2.1; // Fermi energy in units of hbar omega_c (0.2 .. 4.2)
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const efHandle = ctx.handle(handleLayer, 350 + (ef / 4.2) * 230, 200, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "E_F",
      pulse: true,
      attrs: { "aria-label": "Drag Fermi energy E_F across Landau levels" },
      onDrag: {
        onMove: (px) => {
          ef = clamp(((px - 350) / 230) * 4.2, 0.1, 4.2);
          const chern = countLandau();
          ctx.sfx.tone(220 + chern * 85, 0.04);
          render();
        },
      },
    });

    function countLandau() {
      // Landau levels at 0.5, 1.5, 2.5, 3.5
      let c = 0;
      for (let n = 0; n < 4; n++) if (ef > n + 0.5) c++;
      return c;
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const chern = countLandau();

      // Left Hall bar with chiral edge states
      ctx.shape(drawLayer, "rect", { x: 46, y: 74, width: 254, height: 226, rx: 16, fill: "var(--qm-panel-alt)", stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: 173, y: 54, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, `2D Hall Bar (Chern C = ${chern})`);

      // Cyclotron bulk loops (insulating bulk)
      for (const [lx, ly] of [[136, 154], [210, 154], [136, 220], [210, 220]]) {
        ctx.shape(drawLayer, "circle", { cx: lx, cy: ly, r: 18, fill: "none", stroke: "var(--qm-grid)", "stroke-width": 2 });
      }

      // Chiral edge highways (top right-going, bottom left-going)
      for (let i = 0; i < chern; i++) {
        const off = 10 + i * 7;
        drawArrow(ctx, drawLayer, 62, 74 + off, 286, 74 + off, "var(--qm-mint)", 2.8);
        drawArrow(ctx, drawLayer, 286, 300 - off, 62, 300 - off, "var(--qm-blue)", 2.8);
      }

      // Right: Staircase Hall conductance sigma_xy = C * e^2/h
      const gx0 = 350;
      const gx1 = 580;
      const gy0 = 312;
      ctx.shape(drawLayer, "text", { x: 465, y: 54, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "Hall Conductance σ_xy (e²/h)");
      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: gx0, y1: 74, x2: gx0, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });

      let dStep = `M ${gx0} ${gy0}`;
      for (let i = 1; i <= 100; i++) {
        const e = (i / 100) * 4.2;
        let c = 0;
        for (let n = 0; n < 4; n++) if (e > n + 0.5) c++;
        const px = lerp(gx0, gx1, i / 100);
        const py = gy0 - c * 52;
        dStep += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dStep, fill: "none", stroke: "var(--qm-violet)", "stroke-width": 3.2 });

      const curX = lerp(gx0, gx1, ef / 4.2);
      const curY = gy0 - chern * 52;
      ctx.shape(drawLayer, "line", { x1: curX, y1: 74, x2: curX, y2: gy0, stroke: "var(--qm-gold-stroke)", "stroke-width": 2, "stroke-dasharray": "4 3" });
      ctx.shape(drawLayer, "circle", { cx: curX, cy: curY, r: 6, fill: "var(--qm-gold-stroke)" });
      moveHandle(efHandle, curX, gy0, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Fermi Energy E_F", `${fmt(ef, 2)} ℏω_c`],
        ["Chern Invariant C", String(chern), "var(--qm-mint)"],
        ["Hall Conductance", `${chern} e²/h`],
      ]);

      setStatus(ctx, `Plateau ν = ${chern}: ${chern} lossless chiral edge lane(s)!`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup([[0.3, "C=0"], [1.0, "C=1"], [2.0, "C=2"], [3.0, "C=3"], [4.0, "C=4"]], 2.0, (v) => { ef = Number(v); ctx.sfx.chime(); render(); }),
    ]);

    render();
  }

  // 7.3: Majorana Zero Modes & Kitaev Chain
  function mountMajoranaKitaev(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Kitaev 1D p-wave chain showing trivial bulk pairing vs topological unpaired edge Majoranas", "0 0 640 400");
    ctx.stage.append(svg);

    let mu = 0.6; // chemical potential |mu| < 2t is topological (t = 1.0)
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const muToX = (m) => lerp(96, 544, m / 3.2);
    const xToMu = (x) => clamp(((x - 96) / 448) * 3.2, 0, 3.2);

    const muHandle = ctx.handle(handleLayer, muToX(mu), 322, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "μ",
      pulse: true,
      attrs: { "aria-label": "Drag chemical potential mu across topological transition 2t" },
      onDrag: {
        onMove: (px) => {
          mu = xToMu(px);
          ctx.sfx.tone(mu < 2 ? 420 : 240, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const t = 1.0;
      const topo = mu < 2.0 * t;
      const bulkGap = Math.abs(2 * t - mu);

      ctx.shape(drawLayer, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" },
        topo ? "Topological Phase (|μ| < 2t): Unpaired Edge Majoranas γ₁ & γ₂N!" : "Trivial Phase (|μ| > 2t): All Majoranas Paired Locally",
      );

      // 5 complex fermion sites -> 10 Majorana half-circles
      const sites = 5;
      for (let j = 0; j < sites; j++) {
        const sx = 96 + j * 112;
        ctx.shape(drawLayer, "rect", { x: sx - 32, y: 126, width: 64, height: 68, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
        // Two Majorana nodes per site
        const m1x = sx - 15;
        const m2x = sx + 15;
        const y = 160;
        if (!topo) {
          ctx.shape(drawLayer, "line", { x1: m1x, y1: y, x2: m2x, y2: y, stroke: "var(--qm-blue)", "stroke-width": 4.5 });
        } else if (j < sites - 1) {
          const nextM1x = sx + 112 - 15;
          ctx.shape(drawLayer, "line", { x1: m2x, y1: y, x2: nextM1x, y2: y, stroke: "var(--qm-mint)", "stroke-width": 4.5 });
        }
        const leftFree = topo && j === 0;
        const rightFree = topo && j === sites - 1;
        ctx.shape(drawLayer, "circle", { cx: m1x, cy: y, r: 9, fill: leftFree ? "var(--qm-gold-stroke)" : "var(--qm-blue)" });
        ctx.shape(drawLayer, "circle", { cx: m2x, cy: y, r: 9, fill: rightFree ? "var(--qm-gold-stroke)" : "var(--qm-blue)" });
      }

      if (topo) {
        ctx.shape(drawLayer, "text", { x: 81, y: 218, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-gold)" }, "γ₁ (E=0)");
        ctx.shape(drawLayer, "text", { x: 559, y: 218, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-gold)" }, "γ₂N (E=0)");
      }

      // Transition slider at bottom
      ctx.shape(drawLayer, "line", { x1: 96, y1: 322, x2: 544, y2: 322, stroke: "var(--qm-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      const critX = muToX(2.0);
      ctx.shape(drawLayer, "line", { x1: critX, y1: 300, x2: critX, y2: 344, stroke: "var(--qm-coral)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "text", { x: critX, y: 290, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--qm-coral)" }, "|μ| = 2t");
      moveHandle(muHandle, muToX(mu), 322, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Chemical Potential μ", `${fmt(mu, 2)} t`],
        ["Bulk Gap |2t − μ|", fmt(bulkGap, 2)],
        ["Edge Zero Modes", topo ? "2 Majoranas (Non-local Qubit)" : "0 (Trivial Insulator)", topo ? "var(--qm-mint)" : "var(--qm-coral)"],
      ]);

      setStatus(ctx, topo ? "Topological! Unpaired γ₁ and γ₂N encode a non-local zero mode!" : "Trivial phase (μ > 2t): edge Majoranas recombine into gapped bulk.", "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup([[0.4, "Topo (0.4t)"], [2.0, "Critical (2t)"], [2.8, "Trivial (2.8t)"]], 0.6, (v) => { mu = Number(v); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 7.4: Matrix Product States (MPS) Bond-Dimension Entanglement
  function mountMpsBondDimension(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Matrix Product State tensor train comparing bond dimension chi against 2^N", "0 0 640 400");
    ctx.stage.append(svg);

    let N = 10;
    let chi = 4; // continuous integer 1 .. 16

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const chiToX = (c) => lerp(120, 520, (c - 1) / 15);
    const xToChi = (px) => clamp(Math.round(1 + ((px - 120) / 400) * 15), 1, 16);

    const chiHandle = ctx.handle(handleLayer, chiToX(chi), 320, {
      color: "var(--qm-violet)",
      r: 12,
      hitR: 26,
      label: "χ",
      pulse: true,
      attrs: { "aria-label": "Drag MPS bond dimension chi" },
      onDrag: {
        onMove: (px) => {
          const picked = xToChi(px);
          if (picked !== chi) {
            chi = picked;
            ctx.sfx.tone(220 + chi * 18, 0.03);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const mpsParams = 2 * N * chi * chi;
      const fullStr = N === 30 ? "1.07B" : N === 20 ? "1.05M" : "1024";
      const maxS = Math.log2(chi);
      const fidelity = clamp(1 - Math.exp(-0.95 * chi), 0.5, 0.9999);

      ctx.shape(drawLayer, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, `MPS Tensor Train (N = ${N} qubits, Bond χ = ${chi})`);

      // Draw 6 representative MPS tensors linked by thick bond legs of thickness ~ log2(chi)+1
      const count = 6;
      const bondW = 2 + Math.log2(chi) * 2.2;
      for (let i = 0; i < count; i++) {
        const tx = 110 + i * 84;
        const ty = 134;
        if (i < count - 1) {
          ctx.shape(drawLayer, "line", { x1: tx + 18, y1: ty, x2: tx + 66, y2: ty, stroke: "var(--qm-violet)", "stroke-width": bondW });
        }
        ctx.shape(drawLayer, "line", { x1: tx, y1: ty + 18, x2: tx, y2: ty + 52, stroke: "var(--qm-blue)", "stroke-width": 3 });
        ctx.shape(drawLayer, "rect", { x: tx - 20, y: ty - 20, width: 40, height: 40, rx: 10, fill: "var(--qm-violet-fill)", stroke: "var(--qm-violet)", "stroke-width": 2.2 });
        ctx.shape(drawLayer, "text", { x: tx, y: ty + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-violet-ink)" }, `A${i + 1}`);
      }

      // Compression comparison
      ctx.shape(drawLayer, "rect", { x: 42, y: 214, width: 556, height: 74, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 320, y: 242, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-ink)" },
        `MPS: ${mpsParams} vs Full 2^${N}: ${fullStr} · Max S_cut = ${fmt(maxS, 1)} bits`,
      );
      ctx.shape(drawLayer, "text", { x: 320, y: 268, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--qm-mint)" },
        `Area-Law Ground-State Fidelity ≈ ${(fidelity * 100).toFixed(2)}%`,
      );

      // Drag rail for chi
      ctx.shape(drawLayer, "line", { x1: 120, y1: 320, x2: 520, y2: 320, stroke: "var(--qm-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      for (const tick of [1, 4, 8, 12, 16]) {
        const px = chiToX(tick);
        ctx.shape(drawLayer, "text", { x: px, y: 352, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--qm-muted)" }, `χ=${tick}`);
      }
      moveHandle(chiHandle, chiToX(chi), 320, "var(--qm-violet)");

      addReadout(ctx, [
        ["Bond Dimension χ", `${chi} (Max S = ${fmt(maxS, 1)} bits)`],
        ["MPS vs Dense 2^N", `${mpsParams} vs ${fullStr}`],
        ["Area-Law Fidelity", `${(fidelity * 100).toFixed(2)}%`, "var(--qm-mint)"],
      ]);

      setStatus(ctx, chi === 1 ? "χ=1 is an unentangled product state!" : `χ=${chi} captures up to ${fmt(maxS, 1)} bits across every cut!`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup([[10, "N=10"], [20, "N=20 (1M)"], [30, "N=30 (1B)"]], N, (v) => { N = Number(v); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 7.5: Quantum Zeno Freeze & Weak Measurement
  function mountQuantumZeno(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Quantum Zeno effect survival probability rising toward 1 as check count N increases", "0 0 640 400");
    ctx.stage.append(svg);

    let checksN = 6; // 1 .. 24 projective checks during pi rotation (T = pi/Omega)
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 76;
    const gx1 = 584;
    const gy0 = 316;
    const nToX = (n) => lerp(gx0, gx1, (n - 1) / 23);

    const nHandle = ctx.handle(handleLayer, nToX(checksN), gy0, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag number of Zeno measurements N" },
      onDrag: {
        onMove: (px) => {
          checksN = clamp(Math.round(1 + ((px - gx0) / (gx1 - gx0)) * 23), 1, 24);
          const pSurv = Math.pow(Math.cos(Math.PI / (2 * checksN)), 2 * checksN);
          ctx.sfx.tone(240 + pSurv * 260, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const pSurv = Math.pow(Math.cos(Math.PI / (2 * checksN)), 2 * checksN);

      ctx.shape(drawLayer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" }, `Quantum Zeno Freeze: P₀(T) = cos^{2N}(π/2N) = ${(pSurv * 100).toFixed(1)}%`);

      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: gx0, y1: 72, x2: gx0, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });

      // Unchecked Rabi curve (cos^2(t/2) drops from 100% -> 0% at t=pi)
      let dFree = `M ${gx0} ${gy0 - 216}`;
      for (let i = 1; i <= 100; i++) {
        const th = (i / 100) * Math.PI;
        const p = Math.cos(th / 2) ** 2;
        dFree += ` L ${lerp(gx0, gx1, i / 100).toFixed(1)} ${(gy0 - p * 216).toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dFree, fill: "none", stroke: "var(--qm-coral)", "stroke-width": 2.4, "stroke-dasharray": "5 4" });

      // Stepped Zeno survival across checksN steps
      let dZeno = `M ${gx0} ${gy0 - 216}`;
      let curP = 1.0;
      const stepCos2 = Math.cos(Math.PI / (2 * checksN)) ** 2;
      for (let k = 1; k <= checksN; k++) {
        curP *= stepCos2;
        const px = lerp(gx0, gx1, k / checksN);
        const py = gy0 - curP * 216;
        dZeno += ` L ${px.toFixed(1)} ${py.toFixed(1)}`;
        ctx.shape(drawLayer, "circle", { cx: px, cy: py, r: 4, fill: "var(--qm-mint)" });
      }
      ctx.shape(drawLayer, "path", { d: dZeno, fill: "none", stroke: "var(--qm-mint)", "stroke-width": 3.2 });
      moveHandle(nHandle, nToX(checksN), gy0, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Z-Check Pulses N", `${checksN} checks in π-flip`],
        ["Unchecked Survival", "0.0% (full flip to |1⟩)"],
        ["Zeno Survival P₀", `${(pSurv * 100).toFixed(1)}%`, "var(--qm-mint)"],
      ]);

      setStatus(ctx, checksN >= 16 ? `Frozen! ${checksN} fast checks trap ${(pSurv * 100).toFixed(0)}% in |0⟩!` : "Increase checks N to freeze the qubit in |0⟩!", "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup([[1, "N=1 (0%)"], [4, "N=4 (51%)"], [12, "N=12 (81%)"], [24, "N=24 (90%)"]], checksN, (v) => { checksN = Number(v); ctx.sfx.chime(); render(); }),
    ]);

    render();
  }

  // 7.6: Holevo Bound & Quantum Channel Capacity
  function mountHolevoCapacity(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Holevo information bound curve versus state overlap angle theta", "0 0 640 400");
    ctx.stage.append(svg);

    let thetaDeg = 45; // angle between |psi0> and |psi1>, 0 .. 90 -> |<psi0|psi1>| = cos(theta)
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 286;
    const gx1 = 588;
    const gy0 = 316;
    const thToX = (deg) => lerp(gx0, gx1, deg / 90);

    const thHandle = ctx.handle(handleLayer, thToX(thetaDeg), gy0, {
      color: "var(--qm-violet)",
      r: 12,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag signal state angle theta" },
      onDrag: {
        onMove: (px) => {
          thetaDeg = clamp(Math.round(((px - gx0) / (gx1 - gx0)) * 90), 0, 90);
          const chi = holevo(thetaDeg);
          ctx.sfx.tone(240 + chi * 240, 0.03);
          render();
        },
      },
    });

    function binH(p) {
      if (p <= 1e-6 || p >= 1 - 1e-6) return 0;
      return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
    }

    function holevo(deg) {
      // Equal prior 50/50 pure states with overlap cos(deg): eigenvalues of rho are (1 +- cos(deg))/2
      const c = Math.cos((deg * Math.PI) / 180);
      return binH(0.5 * (1 + c));
    }

    function helstromSuccess(deg) {
      // Helstrom bound: 0.5 * (1 + sqrt(1 - |<0|1>|^2)) = 0.5 * (1 + sin(deg))
      return 0.5 * (1 + Math.sin((deg * Math.PI) / 180));
    }

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const chi = holevo(thetaDeg);
      const pHel = helstromSuccess(thetaDeg);
      const overlap = Math.cos((thetaDeg * Math.PI) / 180);

      // Left: Two signal vectors in 2D Hilbert space
      const cx = 146;
      const cy = 200;
      const R = 96;
      ctx.shape(drawLayer, "text", { x: cx, y: 54, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "Signal States |ψ₀⟩, |ψ₁⟩");
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--qm-sphere-fill)", stroke: "var(--qm-grid)", "stroke-width": 1.5 });
      const rad = (thetaDeg * Math.PI) / 180;
      drawArrow(ctx, drawLayer, cx, cy, cx + R, cy, "var(--qm-blue)", 4);
      drawArrow(ctx, drawLayer, cx, cy, cx + R * Math.cos(rad), cy - R * Math.sin(rad), "var(--qm-gold-stroke)", 4);
      ctx.shape(drawLayer, "text", { x: cx, y: 332, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--qm-muted)" }, `|⟨ψ₀|ψ₁⟩| = ${fmt(overlap, 2)}`);

      // Right: Holevo chi(theta) curve
      ctx.shape(drawLayer, "text", { x: 437, y: 54, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--qm-ink)" }, "Holevo Bound χ(θ) ≤ 1 bit");
      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: gx0, y1: 84, x2: gx0, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });

      let dChi = `M ${gx0} ${gy0}`;
      for (let d = 1; d <= 90; d += 2) {
        dChi += ` L ${thToX(d).toFixed(1)} ${(gy0 - holevo(d) * 210).toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dChi, fill: "none", stroke: "var(--qm-violet)", "stroke-width": 3.2 });

      const px = thToX(thetaDeg);
      const py = gy0 - chi * 210;
      ctx.shape(drawLayer, "circle", { cx: px, cy: py, r: 6.5, fill: "var(--qm-gold-stroke)" });
      moveHandle(thHandle, px, gy0, "var(--qm-violet)");

      addReadout(ctx, [
        ["State Separation θ", `${thetaDeg}° (⟨ψ₀|ψ₁⟩=${fmt(overlap, 2)})`],
        ["Holevo Bound χ", `${fmt(chi, 3)} bits`, "var(--qm-violet)"],
        ["Helstrom Guess Prob", `${(pHel * 100).toFixed(1)}%`],
      ]);

      setStatus(ctx, thetaDeg === 90 ? "Orthogonal! Full χ = 1.000 classical bit per qubit." : `Non-orthogonal states limit accessible information to χ = ${fmt(chi, 2)} bits.`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup([[0, "0° (Identical)"], [30, "30°"], [45, "45°"], [90, "90° (1 bit)"]], thetaDeg, (v) => { thetaDeg = Number(v); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 7.7: Kitaev Honeycomb & Topological Braiding
  function mountKitaevBraiding(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Topological anyon braiding phase around stationary partner", "0 0 640 400");
    ctx.stage.append(svg);

    let pairKind = "em"; // "em" (mutual semion -> -1) | "ee" (+1) | "tau" (Fibonacci fusion)
    let braidAngle = 90; // 0 .. 360 deg

    const cx = 210;
    const cy = 200;
    const R = 96;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const moveA = ctx.handle(handleLayer, cx + R, cy, {
      color: "var(--qm-gold-stroke)",
      r: 13,
      hitR: 26,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag mobile anyon around stationary partner" },
      onDrag: {
        onMove: (px, py) => {
          const deg = Math.round((Math.atan2(cy - py, px - cx) * 180) / Math.PI);
          braidAngle = ((deg % 360) + 360) % 360;
          if (braidAngle > 345) braidAngle = 360;
          ctx.sfx.tone(240 + (braidAngle / 360) * 240, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      // Subtle honeycomb background hints
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--qm-violet)", "stroke-width": 2.2, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "circle", { cx, cy, r: 22, fill: "var(--qm-coral-fill)", stroke: "var(--qm-coral)", "stroke-width": 2.8 });
      ctx.shape(drawLayer, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-coral-ink)" },
        pairKind === "em" ? "m" : pairKind === "ee" ? "e" : "τ",
      );

      const rad = (braidAngle * Math.PI) / 180;
      const ax = cx + R * Math.cos(rad);
      const ay = cy - R * Math.sin(rad);
      // Swept braid arc
      if (braidAngle > 5) {
        const largeArc = braidAngle > 180 ? 1 : 0;
        const endX = braidAngle >= 359 ? cx + R - 0.1 : ax;
        const endY = braidAngle >= 359 ? cy + 0.1 : ay;
        ctx.shape(drawLayer, "path", {
          d: `M ${cx + R} ${cy} A ${R} ${R} 0 ${largeArc} 0 ${endX.toFixed(1)} ${endY.toFixed(1)}`,
          fill: "none",
          stroke: "var(--qm-mint)",
          "stroke-width": 4.5,
        });
      }
      moveHandle(moveA, ax, ay, "var(--qm-gold-stroke)");

      const fullLoop = braidAngle >= 355;
      const phaseTxt = pairKind === "em" ? (fullLoop ? "−1 (π Phase!)" : "+1 → −1 at 360°") : pairKind === "ee" ? "+1 (Trivial Boson)" : (fullLoop ? "Unitary Matrix (1 ⊕ τ)" : "Non-Abelian Twist");

      ctx.shape(drawLayer, "rect", { x: 356, y: 44, width: 244, height: 312, rx: 14, fill: "var(--qm-panel-alt)", stroke: "var(--qm-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 478, y: 76, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--qm-ink)" }, "Topological Braiding");
      ctx.shape(drawLayer, "text", { x: 478, y: 122, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--qm-violet)" },
        pairKind === "em" ? "Braid e around m" : pairKind === "ee" ? "Braid e around e" : "Braid Fibonacci τ × τ",
      );
      ctx.shape(drawLayer, "text", { x: 478, y: 172, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: fullLoop && pairKind !== "ee" ? "var(--qm-mint)" : "var(--qm-ink)" }, phaseTxt);
      ctx.shape(drawLayer, "text", { x: 478, y: 222, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--qm-muted)" }, `Loop Sweep: ${braidAngle}°`);
      ctx.shape(drawLayer, "text", { x: 478, y: 268, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--qm-muted)" }, "Path wobbles don't matter—");
      ctx.shape(drawLayer, "text", { x: 478, y: 288, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--qm-muted)" }, "only topology counts!");

      addReadout(ctx, [
        ["Anyon Pair", pairKind === "em" ? "e around m" : pairKind === "ee" ? "e around e" : "Fibonacci τ"],
        ["Braid Sweep", `${braidAngle}°`],
        ["Topological Result", phaseTxt, "var(--qm-mint)"],
      ]);

      setStatus(ctx, fullLoop ? `Full 360° braid complete: ${phaseTxt}!` : "Drag the mobile anyon a full 360° loop around its partner!", fullLoop ? "good" : "");
    }

    ctrlRow(ctx, [
      ctx.chipGroup([["em", "e × m (−1)"], ["ee", "e × e (+1)"], ["tau", "Fibonacci τ"]], pairKind, (v) => { pairKind = v; ctx.sfx.pop(); render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🌀 Complete 360° Braid", () => { braidAngle = 360; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 7.8: Quantum Fisher Information & Heisenberg Metrology 1/N
  function mountQuantumFisher(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Quantum Fisher information comparing 1/sqrt(N) shot noise versus 1/N Heisenberg metrology", "0 0 640 400");
    ctx.stage.append(svg);

    let N = 6; // 1 .. 16 qubits
    let stateKind = "ghz"; // "product" | "ghz"

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 76;
    const gx1 = 584;
    const gy0 = 316;
    const nToX = (n) => lerp(gx0, gx1, (n - 1) / 15);

    const nHandle = ctx.handle(handleLayer, nToX(N), gy0, {
      color: "var(--qm-gold-stroke)",
      r: 12,
      hitR: 26,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag qubit sensor count N" },
      onDrag: {
        onMove: (px) => {
          N = clamp(Math.round(1 + ((px - gx0) / (gx1 - gx0)) * 15), 1, 16);
          ctx.sfx.tone(240 + N * 22, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPanel(ctx, drawLayer);

      const dPhiShot = 1 / Math.sqrt(N);
      const dPhiHeis = 1 / N;
      const activeFq = stateKind === "ghz" ? N * N : N;
      const activeDphi = 1 / Math.sqrt(activeFq);

      ctx.shape(drawLayer, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--qm-ink)" },
        `Quantum Cramér-Rao: Δφ ≥ 1/√F_Q  (N = ${N} Probes)`,
      );

      ctx.shape(drawLayer, "line", { x1: gx0, y1: gy0, x2: gx1, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: gx0, y1: 72, x2: gx0, y2: gy0, stroke: "var(--qm-axis)", "stroke-width": 2 });

      let dShot = "";
      let dHeis = "";
      for (let i = 1; i <= 16; i++) {
        const px = nToX(i);
        const pyS = gy0 - (1 / Math.sqrt(i)) * 210;
        const pyH = gy0 - (1 / i) * 210;
        dShot += (i === 1 ? "M " : " L ") + `${px.toFixed(1)} ${pyS.toFixed(1)}`;
        dHeis += (i === 1 ? "M " : " L ") + `${px.toFixed(1)} ${pyH.toFixed(1)}`;
      }
      ctx.shape(drawLayer, "path", { d: dShot, fill: "none", stroke: "var(--qm-blue)", "stroke-width": 2.8 });
      ctx.shape(drawLayer, "path", { d: dHeis, fill: "none", stroke: "var(--qm-mint)", "stroke-width": 3.2 });

      const cx = nToX(N);
      ctx.shape(drawLayer, "circle", { cx, cy: gy0 - dPhiShot * 210, r: 5.5, fill: "var(--qm-blue)" });
      ctx.shape(drawLayer, "circle", { cx, cy: gy0 - dPhiHeis * 210, r: 6.5, fill: "var(--qm-mint)" });
      moveHandle(nHandle, cx, gy0, "var(--qm-gold-stroke)");

      addReadout(ctx, [
        ["Probe State", stateKind === "ghz" ? `GHZ / NOON (F_Q = N² = ${N * N})` : `Product |+⟩^⊗N (F_Q = N = ${N})`],
        ["Shot-Noise 1/√N", `${fmt(dPhiShot, 3)} rad`],
        ["Heisenberg 1/N", `${fmt(dPhiHeis, 3)} rad`, "var(--qm-mint)"],
      ]);

      setStatus(ctx, `N=${N}: GHZ F_Q=${N * N} reaches ${fmt(activeDphi, 3)} rad (${fmt(Math.sqrt(N), 1)}× sharper than classical)!`, "good");
    }

    ctrlRow(ctx, [
      ctx.chipGroup([["product", "Product (1/√N)"], ["ghz", "GHZ NOON (1/N)"]], stateKind, (v) => { stateKind = v; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "feynman-path-integral-phasors",
      tier: "phd",
      icon: "🌀",
      title: "Feynman Path Integral Phasors",
      prompt: "Bend the path away from the straight classical line to watch nearby quantum phasors spin wildly and cancel out!",
      speech: {
        en: "Bend the trajectory away from the classical path! Near stationary action, little quantum phasor arrows line up constructively.",
        fr: "Courbe la trajectoire loin du chemin classique pour voir les phaseurs de Feynman s'annuler hors de l'action stationnaire.",
        zh: "把路径弯离经典直线，观察费曼路径积分中的小相位箭头怎样在驻定作用量处同向叠加、在远处相互抵消！",
        yue: "將路徑彎離經典直線，睇下費曼路徑積分入面嘅小相位箭嘴點樣喺駐定作用量同向疊加、遠處互相抵銷！",
      },
      biggerIdea: {
        summary: "A quantum particle samples every possible path at once, stamping each with a clock arrow e^{iS/ℏ}. Only along the classical stationary-action path do neighbor arrows point the same way!",
        formula: "K(b, a) = ∫ 𝒟x(t) exp(i S[x] / ℏ),  δS = 0 (classical path)",
        note: "As ℏ → 0, rapid phase oscillations outside δS = 0 recover Hamilton's principle of least action.",
      },
      mount: mountFeynmanPhasors,
    },
    {
      id: "quantum-hall-chern-edge",
      tier: "phd",
      icon: "⚡",
      title: "Quantum Hall Chern & Edge States",
      prompt: "Drag Fermi energy E_F across quantized Landau levels to step Hall conductance plateaus σ_xy = C·e²/h!",
      speech: {
        en: "Drag Fermi energy E_F across Landau levels! Each filled band adds one lossless chiral edge highway and one integer Chern plateau.",
        fr: "Glisse l'énergie de Fermi à travers les niveaux de Landau pour compter les canaux de bord chiraux et le nombre de Chern.",
        zh: "拖动费米能 E_F 穿过朗道能级！每填满一个能级，就会多出一条无损耗的手性边缘通道和整数陈数平台。",
        yue: "拖動費米能 E_F 穿過朗道能級！每填滿一個能級，就會多一條無損耗嘅手性邊緣通道同整數陳數平台。",
      },
      biggerIdea: {
        summary: "In a strong magnetic field, electrons in the middle spin in tight trapped circles—forcing current onto one-way boundary highways whose conductance locks to exact integer multiples of e²/h!",
        formula: "E_n = ℏω_c(n + ½),  σ_xy = C · e²/h  (C ∈ ℤ Chern number)",
        note: "Integer quantum Hall resistance is quantized to parts per billion, serving as the international SI ohm standard.",
      },
      mount: mountQuantumHallChern,
    },
    {
      id: "majorana-kitaev-chain",
      tier: "phd",
      icon: "🔗",
      title: "Majorana Modes & Kitaev Chain",
      prompt: "Drag chemical potential μ across the |μ| = 2t critical line to split bulk pairings and free two zero-energy edge Majoranas!",
      speech: {
        en: "Slide chemical potential mu past two t! Inside the topological phase, two unpaired Majorana zero modes emerge at opposite ends of the chain.",
        fr: "Glisse le potentiel chimique mu sous deux t pour faire apparaître deux modes de Majorana aux extrémités de la chaîne de Kitaev.",
        zh: "把化学势 μ 拖过 2t 临界点！在拓扑相中，链条两端会各自孤立出一个零能马约拉纳模式。",
        yue: "將化學勢 μ 拖過 2t 臨界點！喺拓撲相入面，鏈條兩端會各自孤立出一個零能馬約拉納模式。",
      },
      biggerIdea: {
        summary: "Splitting each electron into two Majorana halves lets neighbors pair up along a 1D wire, leaving two lonely halves at opposite ends that form one non-local, noise-resistant qubit!",
        formula: "H = −μΣc†c − tΣ(c_j†c_{j+1}+h.c.) + ΔΣ(c_j c_{j+1}+h.c.),  Topo: |μ| < 2t",
        note: "Local perturbations at one end cannot disturb the non-local fermion parity shared by γ₁ and γ₂N.",
      },
      mount: mountMajoranaKitaev,
    },
    {
      id: "mps-bond-dimension",
      tier: "phd",
      icon: "🧶",
      title: "Matrix Product States & Bond χ",
      prompt: "Drag bond dimension χ from 1 to 16 to compare O(Nχ²) MPS tensor compression against exponential 2^N statevectors!",
      speech: {
        en: "Drag bond dimension chi! Matrix product states compress gapped area-law quantum chains from exponential two to the N down to polynomial N chi squared.",
        fr: "Glisse la dimension de lien chi pour comparer la compression MPS en N chi carré face à l'espace exponentiel deux puissance N.",
        zh: "拖动键维 χ！矩阵乘积态把遵循面积律的量子链从指数级的 2^N 压缩到多项式级的 O(Nχ²)。",
        yue: "拖動鍵維 χ！矩陣乘積態將跟隨面積律嘅量子鏈由指數級 2^N 壓縮到多項式級 O(Nχ²)。",
      },
      biggerIdea: {
        summary: "Full quantum states grow impossibly big—billions of numbers for just 30 qubits! Because real ground states mostly entangle nearby neighbors, MPS stitches small χ×χ bridges in linear time!",
        formula: "|ψ⟩ = Σ Tr(A^{s₁}…A^{s_N})|s₁…s_N⟩,  S_cut ≤ log₂(χ)",
        note: "DMRG and TEBD algorithms run on MPS tensor networks to solve strongly correlated 1D quantum matter.",
      },
      mount: mountMpsBondDimension,
    },
    {
      id: "quantum-zeno-weak-meas",
      tier: "phd",
      icon: "⏱️",
      title: "Quantum Zeno & Weak Measurement",
      prompt: "Drag check count N up to 24 during a qubit flip—frequent checks freeze the qubit in |0⟩ (the watched pot never boils)!",
      speech: {
        en: "Increase measurement checks N! Repeated projective checks reset quadratic short-time decay and freeze the quantum state in zero.",
        fr: "Augmente le nombre de mesures N ! Des projections fréquentes figent l'évolution quantique par effet Zénon.",
        zh: "增加测量次数 N！频繁投影测量利用短时间二次演化规律，把量子态死死冻在初态 |0⟩。",
        yue: "增加測量次數 N！頻繁投影測量利用短時間二次演化規律，將量子態死死凍喺初態 |0⟩。",
      },
      biggerIdea: {
        summary: "Over a tiny slice δt, a quantum flip only moves by δt² rather than δt. Checking the qubit N times resets that tiny step again and again—freezing evolution completely as N → ∞!",
        formula: "P_0(T) = cos^{2N}(π / 2N) ≈ 1 − π²/(4N) → 1",
        note: "Weak continuous measurements smoothly interpolate between coherent Rabi oscillation and the projective Zeno freeze.",
      },
      mount: mountQuantumZeno,
    },
    {
      id: "holevo-channel-capacity",
      tier: "phd",
      icon: "📡",
      title: "Holevo Bound & Channel Capacity",
      prompt: "Drag separation angle θ between |ψ₀⟩ and |ψ₁⟩ to see Holevo's upper limit χ(θ) on classical bits extractable from a qubit!",
      speech: {
        en: "Drag state angle theta! Holevo's bound proves one qubit carries at most one classical bit, shrinking sharply when signal states overlap.",
        fr: "Glisse l'angle thêta entre les états signaux pour mesurer la borne de Holevo sur la capacité d'un canal quantique.",
        zh: "拖动信号态夹角 θ！霍勒沃界证明单量子比特最多提取一比特经典信息，信号重叠越强，容量越小。",
        yue: "拖動信號態夾角 θ！霍勒沃界證明單量子位元最多提取一粒經典位元，信號重疊越強，容量越細。",
      },
      biggerIdea: {
        summary: "Even though a qubit holds an entire sphere of continuous angles (θ, φ), you can never pull more than 1 classical bit out of it—and overlapping states leak even less!",
        formula: "χ = S(ρ) − Σ p_i S(ρ_i) = H₂((1 + cos θ)/2) ≤ 1 bit",
        note: "With two non-orthogonal pure states, Helstrom's optimal POVM succeeds with probability ½(1 + sin θ).",
      },
      mount: mountHolevoCapacity,
    },
    {
      id: "kitaev-honeycomb-braiding",
      tier: "phd",
      icon: "🪢",
      title: "Kitaev Braiding & Anyon Phase",
      prompt: "Drag mobile anyon a full 360° around its stationary partner to observe mutual semion phase −1 vs +1!",
      speech: {
        en: "Drag the mobile anyon around its partner! Braiding an electric e-anyon around a magnetic m-anyon yields a topological minus-one phase.",
        fr: "Fais tourner l'anyon mobile autour de son partenaire pour observer la phase topologique de tressage moins un ou plus un.",
        zh: "拖动可移动任意子绕伙伴转一圈！让电任意子 e 绕磁任意子 m 编织一圈，就会收获拓扑相位 −1。",
        yue: "拖動可移動任意子繞夥伴轉一圈！等電任意子 e 繞磁任意子 m 編織一圈，就會得到拓撲相位 −1。",
      },
      biggerIdea: {
        summary: "In 3D, looping one particle around another can always be unhooked—but in flat 2D planes, braids remember! Winding an e-anyon around an m-anyon flips the wavefunction by −1 regardless of path wobbles.",
        formula: "R_{em}² = −1 (mutual semion),  τ × τ = 1 ⊕ τ (Fibonacci non-Abelian)",
        note: "Topological quantum computers store qubits in fusion channels of non-Abelian anyons immune to local noise.",
      },
      mount: mountKitaevBraiding,
    },
    {
      id: "quantum-fisher-metrology",
      tier: "phd",
      icon: "🔬",
      title: "Quantum Fisher & 1/N Metrology",
      prompt: "Drag probe count N and switch Product vs GHZ NOON states to compare 1/√N Shot-Noise against 1/N Heisenberg precision!",
      speech: {
        en: "Drag sensor qubit count N and compare uncorrelated product probes against entangled GHZ states reaching the one-over-N Heisenberg limit.",
        fr: "Glisse le nombre de sondes N pour comparer la limite classique en un sur racine de N et la limite de Heisenberg en un sur N.",
        zh: "拖动探针数量 N，对比无纠缠直积态的 1/√N 散粒噪声极限与 GHZ 纠缠态的 1/N 海森堡极限！",
        yue: "拖動探針數量 N，對比無糾纏直積態嘅 1/√N 散粒雜訊極限同 GHZ 糾纏態嘅 1/N 海森堡極限！",
      },
      biggerIdea: {
        summary: "Measuring a tiny phase shift with N separate sensors improves only as 1/√N. Locking all N sensors into one GHZ Schrödinger-cat state spins N× faster, hitting the 1/N Heisenberg limit!",
        formula: "Δφ ≥ 1 / √F_Q;  F_Q(Product) = N  vs  F_Q(GHZ) = N²",
        note: "Squeezed-light interferometers like LIGO and entangled atomic clocks harness quantum Fisher enhancement.",
      },
      mount: mountQuantumFisher,
    },
  ];

  S.registerUnit("quantum", "u7-quantum-frontiers", chapters);
})();
