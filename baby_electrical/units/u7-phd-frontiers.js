/* Unit 7 (PhD): Hopf Bifurcation, Lyapunov Energy, Mean-Field EV Game, Topological Hall, Rydberg Quantum, Optimal Transport, Inverse Tomography, THz Graphene (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyElectricalKit;
  const { clamp, fmt, safeDiv, addReadout, ctrlRow, rafLoop, moveHandle, svgBtn, wrapCtx, C } = K;

  // 7.1 Eigenvalue Participation Factors & Hopf Grid Bifurcation
  function mountHopfBifurcation(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Grid Hopf bifurcation eigenvalue locus", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { lambda: 0.72 }; // critical loading lambda_c = 1.0
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

    // Left: Complex eigenvalue plane
    const ox = 195, oy = 195;
    ctx.shape(svg, "rect", { x: 34, y: 40, width: 270, height: 270, rx: 14, fill: "#1e293b", stroke: "#334155", "stroke-width": 1.8 });
    ctx.shape(svg, "rect", { x: ox, y: 40, width: 109, height: 270, fill: "rgba(239, 68, 68, 0.14)" });
    ctx.shape(svg, "line", { x1: 42, y1: oy, x2: 296, y2: oy, stroke: "#475569", "stroke-width": 1.5 });
    ctx.shape(svg, "line", { x1: ox, y1: 48, x2: ox, y2: 302, stroke: "#ef4444", "stroke-width": 2, "stroke-dasharray": "4 4" });
    ctx.shape(svg, "text", { x: 169, y: 64, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#f8fafc", text: "Critical Mode μ = σ ± jω" });
    const eig1 = ctx.shape(svg, "text", { x: ox - 40, y: oy - 45, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "#4ade80", text: "×" });
    const eig2 = ctx.shape(svg, "text", { x: ox - 40, y: oy + 55, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "#4ade80", text: "×" });

    // Right: Phase portrait (delta, omega) showing spiral vs limit cycle
    const px0 = 324, py0 = 40, pw = 282, ph = 270;
    const pcx = px0 + pw / 2, pcy = py0 + ph / 2;
    ctx.shape(svg, "rect", { x: px0, y: py0, width: pw, height: ph, rx: 14, fill: "#1e293b", stroke: "#334155", "stroke-width": 1.8 });
    ctx.shape(svg, "text", { x: pcx, y: 64, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#f8fafc", text: "Phase Portrait (δ, ω)" });
    const orbitPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 2.6 });

    const lToX = (l) => 120 + ((l - 0.3) / 1.0) * 400;
    const xToL = (px) => clamp(0.3 + ((px - 120) / 400) * 1.0, 0.3, 1.3);
    ctx.shape(svg, "line", { x1: 120, y1: 342, x2: 520, y2: 342, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const lHandle = ctx.handle(svg, lToX(state.lambda), 342, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "λ",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.lambda = xToL(px);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Subcritical (λ = 0.70)", () => {
        state.lambda = 0.7;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("At Hopf λ_c = 1.00", () => {
        state.lambda = 1.0;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("Limit Cycle (λ = 1.18)", () => {
        state.lambda = 1.18;
        ctx.sfx.boing();
        render();
      }),
    ]);

    function render() {
      moveHandle(lHandle, lToX(state.lambda), 342);
      const sigma = (state.lambda - 1.0) * 1.8;
      const omega = 2.6;
      const ex = clamp(ox + sigma * 110, 50, 290);
      const ey1 = oy - omega * 24;
      const ey2 = oy + omega * 24;
      const col = sigma < -0.02 ? "#4ade80" : sigma < 0.03 ? "#facc15" : "#f87171";
      eig1.setAttribute("x", fmt(ex, 1));
      eig1.setAttribute("y", fmt(ey1 + 6, 1));
      eig1.setAttribute("fill", col);
      eig2.setAttribute("x", fmt(ex, 1));
      eig2.setAttribute("y", fmt(ey2 + 6, 1));
      eig2.setAttribute("fill", col);

      // Integrate Stuart-Landau normal form r' = sigma*r - r^3
      let x = 0.72, y = 0.0, d = "";
      const dt = 0.04;
      for (let i = 0; i <= 200; i++) {
        const r2 = x * x + y * y;
        const dx = sigma * x - omega * y - r2 * x;
        const dy = omega * x + sigma * y - r2 * y;
        x += dx * dt;
        y += dy * dt;
        const px = pcx + clamp(x * 82, -120, 120);
        const py = pcy - clamp(y * 82, -92, 92);
        d += (i === 0 ? "M " : " L ") + `${fmt(px, 1)} ${fmt(py, 1)}`;
      }
      orbitPath.setAttribute("d", d);
      orbitPath.setAttribute("stroke", col);

      ctx.status(
        sigma < 0 ? `✅ Stable Focus (Re μ = ${fmt(sigma, 2)} < 0) · Participation Gen-2 = 68%` : `🌀 Supercritical Hopf Bifurcation! Self-sustained oscillation radius r = √(${fmt(sigma, 2)})`,
        sigma < 0 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Grid Loading λ", fmt(state.lambda, 2) + " pu"],
        ["Eigenvalue μ", `${fmt(sigma, 2)} ± j${fmt(omega, 2)}`, sigma < 0 ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
        ["Participation Factor", "p_Gen2 = 0.68, p_Gen1 = 0.32"],
      ]);
    }
    render();
  }

  // 7.2 Lyapunov Energy Functions for Multi-Machine Grids
  function mountLyapunovEnergy(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Lyapunov energy level sets V(delta, omega)", "0 0 640 400");
    ctx.stage.append(svg);

    const Pm = 0.7, Pe = 1.4;
    const d0 = Math.asin(Pm / Pe);
    const dUep = Math.PI - d0;
    const vFn = (d, w) => 0.5 * w * w - Pm * (d - d0) - Pe * (Math.cos(d) - Math.cos(d0));
    const vCrit = vFn(dUep, 0);

    const state = { delta: 0.9, omega: 0.6 };
    const gx0 = 64, gx1 = 584, gy0 = 48, gy1 = 342;
    const dToX = (d) => gx0 + ((d + 0.5) / 3.8) * (gx1 - gx0);
    const xToD = (px) => clamp(-0.5 + ((px - gx0) / (gx1 - gx0)) * 3.8, -0.3, 3.0);
    const wToY = (w) => (gy0 + gy1) / 2 - (w / 2.2) * ((gy1 - gy0) / 2);
    const yToW = (py) => clamp((((gy0 + gy1) / 2 - py) / ((gy1 - gy0) / 2)) * 2.2, -1.9, 1.9);

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 38, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Lyapunov Region of Attraction V(δ, ω) < V_crit (Green Separatrix)" });
    ctx.shape(svg, "line", { x1: gx0, y1: (gy0 + gy1) / 2, x2: gx1, y2: (gy0 + gy1) / 2, stroke: "#475569", "stroke-width": 1.5 });

    // Draw critical separatrix V(d,w) = vCrit
    const sepPts = [];
    for (let i = 0; i <= 80; i++) {
      const d = -0.35 + (i / 80) * (dUep + 0.35);
      const w2 = 2 * (vCrit + Pm * (d - d0) + Pe * (Math.cos(d) - Math.cos(d0)));
      if (w2 >= 0) sepPts.push({ d, w: Math.sqrt(w2) });
    }
    if (sepPts.length) {
      const top = sepPts.map((p, i) => `${i === 0 ? "M" : "L"} ${fmt(dToX(p.d), 1)} ${fmt(wToY(p.w), 1)}`).join(" ");
      const bot = [...sepPts].reverse().map((p) => `L ${fmt(dToX(p.d), 1)} ${fmt(wToY(-p.w), 1)}`).join(" ");
      ctx.shape(svg, "path", { d: top + " " + bot + " Z", fill: "rgba(74, 222, 128, 0.14)", stroke: "#4ade80", "stroke-width": 2.5 });
    }

    const trajPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#facc15", "stroke-width": 3 });
    const sHandle = ctx.handle(svg, dToX(state.delta), wToY(state.omega), {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "x₀",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          state.delta = xToD(px);
          state.omega = yToW(py);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Safe Interior State", () => {
        state.delta = 0.85;
        state.omega = 0.55;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Outside Separatrix (Unstable)", () => {
        state.delta = 1.6;
        state.omega = 1.2;
        ctx.sfx.boing();
        render();
      }),
    ]);

    function render() {
      moveHandle(sHandle, dToX(state.delta), wToY(state.omega));
      const v0 = vFn(state.delta, state.omega);
      const inside = state.delta < dUep && v0 < vCrit;

      let d = state.delta, w = state.omega, pathStr = "";
      const dt = 0.05;
      for (let i = 0; i <= 140; i++) {
        pathStr += (i === 0 ? "M " : " L ") + `${fmt(dToX(clamp(d, -0.45, 3.25)), 1)} ${fmt(wToY(clamp(w, -2.0, 2.0)), 1)}`;
        const dw = Pm - Pe * Math.sin(d) - 0.18 * w;
        w += dw * dt;
        d += w * dt;
        if (d > 3.25) break;
      }
      trajPath.setAttribute("d", pathStr);
      trajPath.setAttribute("stroke", inside ? "#38bdf8" : "#f87171");

      ctx.status(
        inside ? `✅ V(x₀) = ${fmt(v0, 3)} < V_crit (${fmt(vCrit, 3)}) · Guaranteed Stable Attraction!` : `💥 V(x₀) = ${fmt(v0, 3)} ≥ V_crit · Trajectory escapes Separatrix!`,
        inside ? "good" : "danger",
      );
      addReadout(ctx, [
        ["Energy V(δ₀, ω₀)", fmt(v0, 3) + " pu"],
        ["Critical V_crit", fmt(vCrit, 3) + " pu"],
        ["Stability Cert", inside ? "Certified Stable ✓" : "Escaping ⚠️", inside ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
      ]);
    }
    render();
  }

  // 7.3 Mean-Field EV Charging Game Equilibrium
  function mountMeanFieldEv(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Mean-field EV valley-filling Nash equilibrium", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { evFleetMw: 45, policy: "nash" };
    // Base non-EV load over 24 hours (duck/evening peak at h=19, valley at h=3)
    const baseLoad = Array.from({ length: 24 }, (_, h) => 50 + 28 * Math.exp(-Math.pow((h - 19) / 3.2, 2)) + 14 * Math.exp(-Math.pow((h - 10) / 3.5, 2)) - 15 * Math.exp(-Math.pow((h - 3.5) / 2.5, 2)));

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "10,000 EVs Mean-Field Charging (00:00 → 23:00)" });
    const barsLayer = ctx.shape(svg, "g", {});

    const fToX = (f) => 120 + ((f - 10) / 70) * 400;
    const xToF = (px) => clamp(10 + ((px - 120) / 400) * 70, 10, 80);
    ctx.shape(svg, "line", { x1: 120, y1: 332, x2: 520, y2: 332, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const fHandle = ctx.handle(svg, fToX(state.evFleetMw), 332, {
      color: "#38bdf8",
      r: 12,
      hitR: 26,
      label: "EV",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.evFleetMw = xToF(px);
          render();
        },
      },
    });
    const fTxt = ctx.shape(svg, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#38bdf8", text: "EV Fleet Daily Energy" });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "dumb", label: "Uncoordinated (6 PM Spike)" },
          { value: "nash", label: "Mean-Field Nash (Valley Fill ✓)" },
        ],
        state.policy,
        (v) => {
          state.policy = v;
          render();
        },
      ),
    ]);

    function render() {
      moveHandle(fHandle, fToX(state.evFleetMw), 332);
      const totalEvEnergy = state.evFleetMw * 4.5; // MWh scaled across 24h
      const evProfile = new Array(24).fill(0);

      if (state.policy === "dumb") {
        // Everyone plugs in at 18:00-21:00
        const weights = Array.from({ length: 24 }, (_, h) => Math.exp(-Math.pow((h - 19) / 1.8, 2)));
        const wSum = weights.reduce((a, b) => a + b, 0);
        for (let h = 0; h < 24; h++) evProfile[h] = (weights[h] / wSum) * totalEvEnergy;
      } else {
        // Exact water-filling / valley-filling Nash: total[h] = max(base[h], waterLevel)
        let lo = Math.min(...baseLoad), hi = Math.max(...baseLoad) + totalEvEnergy;
        for (let it = 0; it < 40; it++) {
          const mid = 0.5 * (lo + hi);
          const used = baseLoad.reduce((s, b) => s + Math.max(0, mid - b), 0);
          if (used < totalEvEnergy) lo = mid;
          else hi = mid;
        }
        const level = 0.5 * (lo + hi);
        for (let h = 0; h < 24; h++) evProfile[h] = Math.max(0, level - baseLoad[h]);
      }

      barsLayer.replaceChildren();
      const gx0 = 52, bw = 20, gap = 2.2, yBase = 295, sc = 2.0;
      let peakMw = 0;
      for (let h = 0; h < 24; h++) {
        const x = gx0 + h * (bw + gap);
        const bh = baseLoad[h] * sc;
        const eh = evProfile[h] * sc;
        peakMw = Math.max(peakMw, baseLoad[h] + evProfile[h]);
        ctx.shape(barsLayer, "rect", { x: fmt(x, 1), y: fmt(yBase - bh, 1), width: bw, height: fmt(bh, 1), rx: 3, fill: "#475569" });
        ctx.shape(barsLayer, "rect", { x: fmt(x, 1), y: fmt(yBase - bh - eh, 1), width: bw, height: fmt(eh, 1), rx: 3, fill: state.policy === "nash" ? "#4ade80" : "#f87171" });
      }
      fTxt.textContent = `EV Fleet Demand: ${fmt(totalEvEnergy, 0)} MWh · Peak Load = ${fmt(peakMw, 1)} MW`;

      ctx.status(
        state.policy === "nash" ? `✅ Mean-Field Nash flattens overnight valley! Peak = ${fmt(peakMw, 1)} MW` : `🔥 Evening Rush! Uncoordinated charging spikes peak to ${fmt(peakMw, 1)} MW!`,
        state.policy === "nash" ? "good" : "danger",
      );
      addReadout(ctx, [
        ["Equilibrium Mode", state.policy === "nash" ? "Valley-Filling Nash" : "Uncoordinated"],
        ["EV Energy Fleet", fmt(totalEvEnergy, 0) + " MWh"],
        ["Grid Peak Load", fmt(peakMw, 1) + " MW", peakMw < 85 ? "var(--el-svg-green)" : "var(--el-svg-coral)"],
      ]);
    }
    render();
  }

  // 7.4 Topological Hall-Effect Isolators & Non-Reciprocity
  function mountTopologicalHall(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Topological quantum Hall non-reciprocal RF isolator", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { bias: 1, inputPort: 1, phase: 0 };
    const cx = 320, cy = 200, R = 105;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Chiral Topological Edge Waveguide (Broken Time-Reversal Symmetry)" });

    // Ports 1 (Left) and 2 (Right) and 3 (Bottom Dump)
    ctx.shape(svg, "line", { x1: 60, y1: cy, x2: cx - R, y2: cy, stroke: "#38bdf8", "stroke-width": 8 });
    ctx.shape(svg, "line", { x1: cx + R, y1: cy, x2: 580, y2: cy, stroke: "#4ade80", "stroke-width": 8 });
    ctx.shape(svg, "circle", { cx, cy, r: R, fill: "#1e293b", stroke: "#c084fc", "stroke-width": 4 });
    ctx.shape(svg, "circle", { cx, cy, r: R - 26, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

    const edgeDots = Array.from({ length: 10 }, () =>
      ctx.shape(svg, "circle", { cx, cy: cy - R + 12, r: 6, fill: "#facc15" }),
    );
    const biasTxt = ctx.shape(svg, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#c084fc", text: "B ⊙ (+Z)" });

    svgBtn(ctx, svg, "Flip B-field chirality", () => {
      state.bias *= -1;
      ctx.sfx.chime();
    }, (g) => {
      ctx.shape(g, "circle", { cx, cy, r: R - 26, fill: "transparent" });
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 1, label: "Excite Port 1 (Left →)" },
          { value: 2, label: "Excite Port 2 (← Right)" },
        ],
        state.inputPort,
        (v) => {
          state.inputPort = Number(v);
        },
      ),
      ctx.btn("Flip Magnetic Bias B ±Z", () => {
        state.bias *= -1;
        ctx.sfx.chime();
      }, { primary: true }),
    ]);

    rafLoop(ctx, (dt) => {
      state.phase = (state.phase + dt * 2.2) % (Math.PI * 2);
      biasTxt.textContent = state.bias > 0 ? "B ⊙ (+Z)" : "B ⊗ (−Z)";
      const forwardPass = (state.inputPort === 1 && state.bias > 0) || (state.inputPort === 2 && state.bias < 0);
      const s21 = state.bias > 0 ? -0.4 : -34.0;
      const s12 = state.bias > 0 ? -34.0 : -0.4;

      edgeDots.forEach((dot, i) => {
        const u = (i / 10 + state.phase / (Math.PI * 2)) % 1;
        const ang = state.bias > 0 ? Math.PI - u * Math.PI : -u * Math.PI;
        const x = cx + Math.cos(ang) * (R - 12);
        const y = cy - Math.sin(ang) * (R - 12);
        dot.setAttribute("cx", fmt(x, 1));
        dot.setAttribute("cy", fmt(y, 1));
        dot.setAttribute("fill", forwardPass ? "#4ade80" : "#f87171");
      });

      ctx.status(
        forwardPass ? `✅ Chiral Edge Mode guides wave cleanly! |S₂₁| = ${fmt(s21, 1)} dB` : `🛡️ Non-Reciprocal Isolation! Reverse wave blocked (${fmt(state.inputPort === 2 ? s12 : s21, 1)} dB)`,
        "good",
      );
      addReadout(ctx, [
        ["Magnetic Bias", state.bias > 0 ? "+Z (Top-Edge 1→2)" : "−Z (Top-Edge 2→1)"],
        ["Forward S₂₁", `${fmt(s21, 1)} dB`],
        ["Reverse S₁₂", `${fmt(s12, 1)} dB`, "var(--el-svg-green)"],
      ]);
    });
  }

  // 7.5 Quantum-Limited Rydberg Electric-Field Sensing
  function mountRydbergQuantum(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Rydberg atom EIT Autler-Townes electric field sensor", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { eFieldVm: 1.8 }; // V/m -> Autler-Townes splitting
    const gx0 = 64, gx1 = 584, gy0 = 60, gy1 = 315;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Rydberg EIT Probe Transmission vs Coupling Laser Detuning Δ_c (MHz)" });
    ctx.shape(svg, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "#475569", "stroke-width": 2 });
    const eitPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.8 });
    const splitArrow = ctx.shape(svg, "line", { x1: 280, y1: 115, x2: 360, y2: 115, stroke: "#facc15", "stroke-width": 3 });
    const splitTxt = ctx.shape(svg, "text", { x: 320, y: 102, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#facc15", text: "Δf_AT = 36 MHz" });

    const eToX = (e) => 120 + (e / 4.0) * 400;
    const xToE = (px) => clamp(((px - 120) / 400) * 4.0, 0, 4.0);
    ctx.shape(svg, "line", { x1: 120, y1: 344, x2: 520, y2: 344, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const eHandle = ctx.handle(svg, eToX(state.eFieldVm), 344, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "E",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.eFieldVm = xToE(px);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Zero RF Field (Single EIT Peak)", () => {
        state.eFieldVm = 0;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Strong RF (E = 2.5 V/m)", () => {
        state.eFieldVm = 2.5;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
    ]);

    function render() {
      moveHandle(eHandle, eToX(state.eFieldVm), 344);
      const splitMhz = state.eFieldVm * 22; // Autler-Townes splitting proportional to E_RF
      const half = splitMhz * 0.5;
      const w = 8.0;

      let d = "";
      for (let i = 0; i <= 160; i++) {
        const det = -70 + (i / 160) * 140;
        const p1 = Math.exp(-Math.pow((det - half) / w, 2));
        const p2 = Math.exp(-Math.pow((det + half) / w, 2));
        const trans = clamp(0.12 + (state.eFieldVm < 0.2 ? 0.78 * p1 : 0.72 * (p1 + p2)), 0, 0.95);
        const px = gx0 + (i / 160) * (gx1 - gx0);
        const py = gy1 - trans * (gy1 - gy0);
        d += (i === 0 ? "M " : " L ") + `${fmt(px, 1)} ${fmt(py, 1)}`;
      }
      eitPath.setAttribute("d", d);

      const xL = gx0 + ((70 - half) / 140) * (gx1 - gx0);
      const xR = gx0 + ((70 + half) / 140) * (gx1 - gx0);
      splitArrow.setAttribute("x1", fmt(xL, 1));
      splitArrow.setAttribute("x2", fmt(xR, 1));
      splitArrow.setAttribute("opacity", state.eFieldVm > 0.4 ? "1" : "0");
      splitTxt.textContent = state.eFieldVm > 0.4 ? `Δf_AT = ${fmt(splitMhz, 1)} MHz` : "Single EIT Peak (E_RF ≈ 0)";

      ctx.status(`SI-Traceable Rydberg Atom Sensor: E_RF = ${fmt(state.eFieldVm, 2)} V/m → Δf_AT = ${fmt(splitMhz, 1)} MHz`, "good");
      addReadout(ctx, [
        ["Applied E_RF", fmt(state.eFieldVm, 2) + " V/m"],
        ["Splitting Δf_AT", fmt(splitMhz, 1) + " MHz", "var(--el-svg-green)"],
        ["Calibration", "Planck h / d_RF (No Metal Antenna!)"],
      ]);
    }
    render();
  }

  // 7.6 Optimal Transport Power-Grid Resilience
  function mountOptimalTransport(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Wasserstein optimal transport mobile microgrid dispatch", "0 0 640 400");
    ctx.stage.append(svg);

    const depots = [
      { x: 160, y: 120, cap: 2, color: "#38bdf8" },
      { x: 460, y: 270, cap: 2, color: "#38bdf8" },
    ];
    const outages = [
      { x: 140, y: 280, name: "Hospital" },
      { x: 300, y: 110, name: "Water Pump" },
      { x: 490, y: 115, name: "Shelter" },
      { x: 340, y: 285, name: "Substation" },
    ];

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    const linesLayer = ctx.shape(svg, "g", {});

    outages.forEach((o) => {
      ctx.shape(svg, "circle", { cx: o.x, cy: o.y, r: 16, fill: "#ef4444", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(svg, "text", { x: o.x, y: o.y + 32, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#f8fafc", text: o.name });
    });

    const dHandles = depots.map((d, idx) =>
      ctx.handle(svg, d.x, d.y, {
        color: "#38bdf8",
        r: 15,
        hitR: 28,
        label: `D${idx + 1}`,
        pulse: true,
        onDrag: {
          onMove(px, py) {
            d.x = clamp(px, 60, 580);
            d.y = clamp(py, 60, 340);
            render();
          },
        },
      }),
    );

    ctrlRow(ctx, [
      ctx.btn("Optimal Centroid Placement", () => {
        depots[0].x = 220;
        depots[0].y = 195;
        depots[1].x = 415;
        depots[1].y = 200;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Reset Depots", () => {
        depots[0].x = 160;
        depots[0].y = 120;
        depots[1].x = 460;
        depots[1].y = 270;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      depots.forEach((d, idx) => moveHandle(dHandles[idx], d.x, d.y));
      // Evaluate all C(4,2) = 6 exact 2-vs-2 optimal transport pairings
      const combos = [
        [[0, 1], [2, 3]],
        [[0, 2], [1, 3]],
        [[0, 3], [1, 2]],
        [[2, 3], [0, 1]],
        [[1, 3], [0, 2]],
        [[1, 2], [0, 3]],
      ];
      let bestCost = Infinity, bestPlan = combos[0];
      for (const plan of combos) {
        let cost = 0;
        for (const i of plan[0]) cost += Math.pow(Math.hypot(outages[i].x - depots[0].x, outages[i].y - depots[0].y), 2);
        for (const i of plan[1]) cost += Math.pow(Math.hypot(outages[i].x - depots[1].x, outages[i].y - depots[1].y), 2);
        if (cost < bestCost) {
          bestCost = cost;
          bestPlan = plan;
        }
      }

      linesLayer.replaceChildren();
      bestPlan[0].forEach((i) => ctx.shape(linesLayer, "line", { x1: depots[0].x, y1: depots[0].y, x2: outages[i].x, y2: outages[i].y, stroke: "#4ade80", "stroke-width": 4, "stroke-dasharray": "6 4" }));
      bestPlan[1].forEach((i) => ctx.shape(linesLayer, "line", { x1: depots[1].x, y1: depots[1].y, x2: outages[i].x, y2: outages[i].y, stroke: "#38bdf8", "stroke-width": 4, "stroke-dasharray": "6 4" }));

      const w2Km = Math.sqrt(bestCost / 4) / 25;
      ctx.status(`Wasserstein W₂ Optimal Dispatch Distance = ${fmt(w2Km, 2)} km across 4 outage sites`, w2Km < 5.5 ? "good" : "warn");
      addReadout(ctx, [
        ["Wasserstein W₂", fmt(w2Km, 2) + " km", w2Km < 5.5 ? "var(--el-svg-green)" : "var(--el-svg-amber)"],
        ["Depot 1 Serves", bestPlan[0].map((i) => outages[i].name).join(" + ")],
        ["Depot 2 Serves", bestPlan[1].map((i) => outages[i].name).join(" + ")],
      ]);
    }
    render();
  }

  // 7.7 Inverse Scattering Microwave Tomography
  function mountInverseTomography(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Inverse scattering microwave tomography", "0 0 640 400");
    ctx.stage.append(svg);

    const N = 8; // 8x8 reconstruction grid
    const state = { targetX: 0.62, targetY: 0.45, regAlpha: 0.25, iter: 3 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Microwave Imaging Ring (Drag Hidden Target & Tune Regularizer α)" });

    const cx = 225, cy = 205, boxS = 192;
    const gridLayer = ctx.shape(svg, "g", {});
    for (let k = 0; k < 12; k++) {
      const a = (k / 12) * Math.PI * 2;
      ctx.shape(svg, "circle", { cx: fmt(cx + Math.cos(a) * 136, 1), cy: fmt(cy + Math.sin(a) * 136, 1), r: 6, fill: "#facc15" });
    }

    // Right: Tikhonov L-curve / Error gauge
    ctx.shape(svg, "rect", { x: 405, y: 72, width: 198, height: 262, rx: 16, fill: "#1e293b", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 504, y: 102, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#f8fafc", text: "Born-Tikhonov Solver" });
    const peakTxt = ctx.shape(svg, "text", { x: 504, y: 162, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#4ade80", text: "ε_r ≈ 4.20" });
    const errTxt = ctx.shape(svg, "text", { x: 504, y: 215, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#38bdf8", text: "Residual = 4.1%" });
    const alphaTxt = ctx.shape(svg, "text", { x: 504, y: 265, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#facc15", text: "α = 0.25" });

    const tHandle = ctx.handle(svg, cx - boxS / 2 + state.targetX * boxS, cy - boxS / 2 + state.targetY * boxS, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "εr",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          state.targetX = clamp((px - (cx - boxS / 2)) / boxS, 0.15, 0.85);
          state.targetY = clamp((py - (cy - boxS / 2)) / boxS, 0.15, 0.85);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 0.02, label: "Noisy α=0.02" },
          { value: 0.25, label: "Optimal α=0.25" },
          { value: 1.2, label: "Over-Smooth α=1.2" },
        ],
        state.regAlpha,
        (v) => {
          state.regAlpha = Number(v);
          render();
        },
      ),
      ctx.btn("Run Born Step", () => {
        state.iter = (state.iter % 6) + 1;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
    ]);

    function render() {
      const gx = cx - boxS / 2, gy = cy - boxS / 2, cell = boxS / N;
      moveHandle(tHandle, gx + state.targetX * boxS, gy + state.targetY * boxS);
      gridLayer.replaceChildren();

      const blur = 0.025 + state.regAlpha * 0.055 + Math.max(0, (4 - state.iter) * 0.012);
      const noise = state.regAlpha < 0.08 ? 0.32 : 0.04;
      let maxVal = 0;
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const u = (c + 0.5) / N, v = (r + 0.5) / N;
          const d2 = (u - state.targetX) ** 2 + (v - state.targetY) ** 2;
          const val = clamp(Math.exp(-d2 / blur) + noise * Math.sin(r * 5.3 + c * 7.1), 0, 1);
          maxVal = Math.max(maxVal, val);
          ctx.shape(gridLayer, "rect", {
            x: fmt(gx + c * cell, 1),
            y: fmt(gy + r * cell, 1),
            width: fmt(cell - 1, 1),
            height: fmt(cell - 1, 1),
            rx: 3,
            fill: `rgba(56, 189, 248, ${fmt(0.1 + val * 0.85, 2)})`,
          });
        }
      }

      const estEps = 1 + maxVal * 3.5 / (1 + state.regAlpha * 0.3);
      const resid = 0.03 + Math.abs(state.regAlpha - 0.25) * 0.14;
      peakTxt.textContent = `Peak ε_r ≈ ${fmt(estEps, 2)}`;
      errTxt.textContent = `Data Residual: ${fmt(resid * 100, 1)}%`;
      alphaTxt.textContent = `Tikhonov α = ${state.regAlpha} · Iter ${state.iter}`;

      ctx.status(
        state.regAlpha === 0.25 ? `✅ Balanced Tikhonov α = 0.25 cleanly images target ε_r ≈ ${fmt(estEps, 2)}!` : state.regAlpha < 0.1 ? "⚠️ Under-regularized! Noise speckles dominate!" : "Over-smoothed α = 1.2 blurs target edges!",
        state.regAlpha === 0.25 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["True Target (x,y)", `(${fmt(state.targetX, 2)}, ${fmt(state.targetY, 2)})`],
        ["Peak Permittivity", fmt(estEps, 2)],
        ["Tikhonov α", String(state.regAlpha)],
      ]);
    }
    render();
  }

  // 7.8 Terahertz Graphene Plasmonic Waveguides
  function mountThzGraphene(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Terahertz graphene surface plasmon polariton", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { fermiEv: 0.45, freqThz: 5.0, phase: 0 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Graphene Sheet Surface Plasmon (THz Subwavelength Confinement)" });

    // Graphene sheet at y=210
    ctx.shape(svg, "rect", { x: 42, y: 214, width: 556, height: 110, rx: 10, fill: "#1e293b", stroke: "#334155" });
    ctx.shape(svg, "text", { x: 320, y: 274, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#94a3b8", text: "SiO₂ / Si Back-Gate Substrate (Tune Fermi E_F)" });
    ctx.shape(svg, "line", { x1: 42, y1: 212, x2: 598, y2: 212, stroke: "#c084fc", "stroke-width": 5 });

    const plasmonPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.5 });

    const eToX = (e) => 120 + ((e - 0.1) / 0.9) * 400;
    const xToE = (px) => clamp(0.1 + ((px - 120) / 400) * 0.9, 0.1, 1.0);
    ctx.shape(svg, "line", { x1: 120, y1: 348, x2: 520, y2: 348, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const efHandle = ctx.handle(svg, eToX(state.fermiEv), 348, {
      color: "#c084fc",
      r: 12,
      hitR: 26,
      label: "Ef",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.fermiEv = xToE(px);
          moveHandle(efHandle, eToX(state.fermiEv), 348);
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 3, label: "3 THz" },
          { value: 5, label: "5 THz" },
          { value: 10, label: "10 THz" },
        ],
        state.freqThz,
        (v) => {
          state.freqThz = Number(v);
        },
      ),
      ctx.btn("Max Gate Bias (Ef = 0.9 eV)", () => {
        state.fermiEv = 0.9;
        moveHandle(efHandle, eToX(0.9), 348);
        ctx.sfx.chime();
      }, { primary: true }),
    ]);

    rafLoop(ctx, (dt) => {
      state.phase += dt * 4.0;
      const lambda0Um = 300 / state.freqThz;
      // lambda_sp scales ~ E_F / (f^2) * constant -> compressed by 20x..120x
      const conf = clamp(30 * (state.freqThz / 5) / state.fermiEv, 12, 140);
      const lambdaSpUm = lambda0Um / conf;

      let d = "";
      const kVis = clamp(conf * 0.45, 8, 55);
      for (let i = 0; i <= 180; i++) {
        const u = i / 180;
        const x = 48 + u * 544;
        const amp = Math.exp(-u * 1.1) * 75;
        const y = 140 - amp * Math.sin(u * kVis - state.phase);
        d += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(y, 1)}`;
      }
      plasmonPath.setAttribute("d", d);

      ctx.status(`E_F = ${fmt(state.fermiEv, 2)} eV · λ_0 = ${fmt(lambda0Um, 0)} µm squeezed to λ_sp = ${fmt(lambdaSpUm, 2)} µm (${fmt(conf, 0)}×)!`, "good");
      addReadout(ctx, [
        ["Fermi Level E_F", fmt(state.fermiEv, 2) + " eV"],
        ["Free-Space λ₀", fmt(lambda0Um, 1) + " µm"],
        ["Plasmon λ_sp", fmt(lambdaSpUm, 2) + " µm", "var(--el-svg-green)"],
        ["Confinement λ₀/λ_sp", fmt(conf, 0) + "×"],
      ]);
    });
  }

  S.registerUnit("electrical", "u7-phd-frontiers", [
    {
      id: "hopf-bifurcation-grid",
      tier: "phd",
      icon: "🦋",
      title: "Eigenvalues & Hopf Bifurcation",
      prompt: "Drag grid loading λ toward λ_c to watch complex eigenvalues cross Re(μ)=0 into limit cycles!",
      speech: {
        en: "Drag grid loading toward the critical threshold to watch complex conjugate eigenvalues cross the imaginary axis into a Hopf limit cycle.",
        fr: "Pousse la charge vers le seuil critique pour voir les valeurs propres traverser l'axe imaginaire vers un cycle limite de Hopf.",
        zh: "把电网负荷拖向临界值，观察共轭复特征值穿过虚轴触发霍普夫分岔并产生持续极限环振荡。",
        yue: "將電網負荷推向臨界值，睇吓共軛複特徵值穿過虛軸點樣觸發霍普夫分岔振盪。",
      },
      biggerIdea: {
        summary: "Small-signal stability tracks the linearized Jacobian eigenvalues μ = σ ± jω. When heavy power transfer pushes a conjugate pair across σ = 0, damping vanishes and nonlinear oscillations lock onto a limit cycle!",
        formula: "μ_{1,2}(λ_c) = ±jω₀   |   ṙ = σ(λ)r − r³",
        note: "Participation factors p_ki = v_ki w_ik pinpoint exactly which generator excites the unstable mode.",
      },
      mount: mountHopfBifurcation,
    },
    {
      id: "lyapunov-energy-grid",
      tier: "phd",
      icon: "⛰️",
      title: "Multi-Machine Lyapunov Energy",
      prompt: "Drag initial rotor state (δ₀, ω₀) inside the Lyapunov level set V(δ,ω) < V_cr to verify stability!",
      speech: {
        en: "Drag the post-fault initial rotor state inside or outside the Lyapunov energy separatrix to certify transient stability without full integration.",
        fr: "Place l'état initial du rotor à l'intérieur ou à l'extérieur de la séparatrice d'énergie de Liapounov.",
        zh: "在相平面拖动故障后转子初值，利用李雅普诺夫能量函数等值面判定是否处于吸引域内部。",
        yue: "喺相平面拖動故障後轉子初值，用李雅普諾夫能量函數等值面判斷係咪穩態收斂。",
      },
      biggerIdea: {
        summary: "A Lyapunov energy function V(δ, ω) combines rotor kinetic energy ½Mω² with magnetic potential energy! If post-fault energy V(x₀) stays below the controlling unstable equilibrium V_crit, trajectories are guaranteed to settle back!",
        formula: "V(δ,ω) = ½Mω² − P_m(δ−δ₀) − P_e(cos δ − cos δ₀) < V_crit",
        note: "Direct energy methods assess thousands of contingencies orders of magnitude faster than time-domain simulation.",
      },
      mount: mountLyapunovEnergy,
    },
    {
      id: "mean-field-ev-charging",
      tier: "phd",
      icon: "🚗",
      title: "Mean-Field EV Charging Game",
      prompt: "Toggle Nash Valley-Filling vs Uncoordinated charging as 10,000 EVs flatten the overnight duck curve!",
      speech: {
        en: "Compare uncoordinated evening EV charging against a mean-field Nash equilibrium that fills the overnight electricity valley flat.",
        fr: "Compare la recharge non coordonnée du soir à l'équilibre de Nash à champ moyen qui lisse le creux nocturne.",
        zh: "对比无序晚高峰充电与一万台电动车的平均场纳什博弈填谷充电均衡。",
        yue: "比較無序晚高峰充電同埋一萬架電動車嘅平均場納什博弈填谷均衡。",
      },
      biggerIdea: {
        summary: "When electricity prices rise convexly with total load, each self-interested EV shifts charging into cheaper midnight hours until every active charging hour costs the exact same—producing a flat valley-filling Nash equilibrium!",
        formula: "p(t) = c'(D₀(t) + μ(t)) = const  ∀ t with μ(t) > 0",
        note: "Mean-field game theory turns millions of selfish agents into a remarkably smooth grid helper.",
      },
      mount: mountMeanFieldEv,
    },
    {
      id: "topological-hall-isolator",
      tier: "phd",
      icon: "🌀",
      title: "Topological Hall Non-Reciprocal",
      prompt: "Switch Chiral Edge Mode direction B_bias to route RF power Port 1→2 while isolating Port 2→1!",
      speech: {
        en: "Flip the magnetic bias across a topological Hall cavity to guide microwave power one way along chiral edge modes while blocking reverse reflections.",
        fr: "Inverse le champ magnétique sur une cavité topologique pour guider l'onde dans un seul sens le long du bord chiral.",
        zh: "翻转拓扑霍尔器件的磁场偏置方向，让微波沿手性边界态单向无反射传输并隔离反向回波。",
        yue: "翻轉拓撲霍爾器件磁偏置方向，令微波沿手性邊界態單向傳輸同時隔離反向回波。",
      },
      biggerIdea: {
        summary: "Magnetic bias breaks time-reversal symmetry and opens a topological bandgap with one-way chiral edge states! Signals travel cleanly Port 1→2 around corners while reverse waves Port 2→1 are completely blocked.",
        formula: "C = (1/2π) ∬ F d²k ∈ ℤ   |   S₂₁ ≈ 0 dB,  S₁₂ < −30 dB",
        note: "Non-reciprocal isolators protect fragile quantum superconducting qubits from amplifier noise.",
      },
      mount: mountTopologicalHall,
    },
    {
      id: "rydberg-quantum-sensing",
      tier: "phd",
      icon: "⚛️",
      title: "Rydberg Quantum E-Field Sensor",
      prompt: "Drag RF field amplitude E_RF to split the EIT transmission peak by Autler-Townes Δf_AT!",
      speech: {
        en: "Vary the radio-frequency electric field on excited Rydberg atoms to split the optical transmission peak via the Autler-Townes effect.",
        fr: "Fais varier le champ RF sur des atomes de Rydberg pour dédoubler le pic EIT par effet Autler-Townes.",
        zh: "改变施加在里德堡原子气室上的射频电场强度，利用奥特勒-汤斯劈裂直接量子标定电场强度。",
        yue: "改變射頻電場強度，睇吓里德堡原子嘅 EIT 透射峰點樣分裂成雙峰並直接定標電場。",
      },
      biggerIdea: {
        summary: "Rydberg atoms puff electrons to huge orbits (n ≈ 50–100) with giant electric dipole moments! External RF fields split an Electromagnetically Induced Transparency (EIT) laser peak by Δf_AT = d·E / h—an SI-traceable quantum ruler!",
        formula: "E_RF = h · Δf_AT / |d_RF|",
        note: "Because atomic dipole moments d_RF are universal constants, Rydberg sensors never drift or disturb the field with metal!",
      },
      mount: mountRydbergQuantum,
    },
    {
      id: "optimal-transport-resilience",
      tier: "phd",
      icon: "🚛",
      title: "Optimal Transport Grid Resilience",
      prompt: "Drag mobile battery depots to minimize Wasserstein W₂ transport distance to hurricane outages!",
      speech: {
        en: "Drag mobile battery depots to minimize Wasserstein-2 optimal transport cost to critical hurricane power outages.",
        fr: "Déplace les dépôts de batteries mobiles pour minimiser le coût de transport optimal de Wasserstein vers les pannes.",
        zh: "拖动应急移动储能车库位置，实时求解向医院与水泵等停电负荷分配的最优传输瓦瑟斯坦距离。",
        yue: "拖動流動儲能車庫位置，實時求解去醫院同水泵停電點嘅最優傳輸 Wasserstein 距離。",
      },
      biggerIdea: {
        summary: "After severe storms, mobile battery trucks restore hospitals and water pumps faster than repairing broken towers. Optimal Transport pairs mobile energy supply μ to outage demand ν at minimum Wasserstein-2 cost!",
        formula: "W₂²(μ, ν) = min_{π ∈ Π(μ,ν)} ∫ ‖x − y‖² dπ(x, y)",
        note: "Try clicking Optimal Centroid Placement to see k-means geometry emerge naturally from W₂!",
      },
      mount: mountOptimalTransport,
    },
    {
      id: "inverse-scattering-tomography",
      tier: "phd",
      icon: "🩻",
      title: "Microwave Inverse Tomography",
      prompt: "Drag the hidden dielectric target and step Born/Tikhonov iterations to reconstruct ε_r(x,y)!",
      speech: {
        en: "Move the hidden dielectric object inside the antenna ring and tune Tikhonov regularization to reconstruct its permittivity image.",
        fr: "Déplace la cible diélectrique dans l'anneau d'antennes et ajuste la régularisation de Tikhonov pour reconstruire sa permittivité.",
        zh: "在环形天线阵列内移动隐藏介质目标并调节吉洪诺夫正则化参数，重构二维介电常数层析图像。",
        yue: "喺環形天線陣列入面郁動隱藏介質目標並調校正則化參數，重建二維介電常數影像。",
      },
      biggerIdea: {
        summary: "Inverse electromagnetic scattering is severely ill-posed: tiny measurement noise can blow up reconstructions! Adding a Tikhonov penalty α‖χ‖² stabilizes Born iterations into a clean dielectric image.",
        formula: "min_χ ‖E_scat − G χ E‖₂² + α ‖χ‖₂²",
        note: "Used in non-invasive biomedical microwave imaging, airport scanners, and subsurface radar.",
      },
      mount: mountInverseTomography,
    },
    {
      id: "terahertz-graphene-plasmonics",
      tier: "phd",
      icon: "💎",
      title: "THz Graphene Plasmonic Guide",
      prompt: "Drag gate Fermi energy E_F (eV) to shrink surface plasmon wavelength λ_sp ≪ λ₀ at Terahertz!",
      speech: {
        en: "Tune the electrostatic gate voltage and Fermi energy on graphene to squeeze terahertz waves down to nanoscale plasmon wavelengths.",
        fr: "Règle le niveau de Fermi du graphène pour confiner les ondes térahertz à des longueurs d'onde plasmoniques nanométriques.",
        zh: "拖动栅压调控石墨烯费米能级，把太赫兹自由空间波长高度压缩成深亚波长表面等离激元。",
        yue: "拖動柵極調節石墨烯費米能級，將太赫茲電波壓縮成幾十倍細嘅表面等離激元。",
      },
      biggerIdea: {
        summary: "A single atom-thick sheet of graphene acts like a gate-tunable 2D metal at Terahertz frequencies! Lowering Fermi energy E_F squeezes surface plasmon wavelength λ_sp up to 100× smaller than free space λ₀!",
        formula: "k_spp ≈ (2 ε_eff ℏ² ω²) / (e² E_F / π)   ⇒   λ_sp ≪ λ₀",
        note: "Electrostatic gating tunes plasmon resonators live without changing physical geometry.",
      },
      mount: mountThzGraphene,
    },
  ]);
})();
