/* Unit 5 (Master's): Hamiltonian Dynamics, Stat Mech, Ising & Relativity (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyPhysKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout } = K;

  // 5.1: Hamiltonian Phase Space & Liouville Theorem
  function mountHamiltonianLiouville(ctx) {
    const svg = ctx.svg("Phase space ensemble flowing under Hamiltonian vs damped dynamics", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "anharmonic"; // harmonic | anharmonic | damped
    let tFlow = 0;
    let cx0 = 1.4;
    let cy0 = 0.6;
    let running = true;
    let rafId = null;

    const ox = 320;
    const oy = 200;
    const sc = 76;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const cloudHandle = ctx.handle(handleLayer, ox + cx0 * sc, oy - cy0 * sc, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "Ω₀",
      pulse: true,
      attrs: { "aria-label": "Drag initial phase space patch center (q0, p0)" },
      onDrag: {
        onMove: (px, py) => {
          cx0 = clamp((px - ox) / sc, -2.4, 2.4);
          cy0 = clamp((oy - py) / sc, -1.6, 1.6);
          tFlow = 0;
          ctx.sfx.tone(240 + Math.hypot(cx0, cy0) * 60, 0.04);
        },
      },
    });

    function stepPt(q, p, dt) {
      const k1q = p;
      const force = (qq, pp) => {
        if (mode === "harmonic") return -qq;
        if (mode === "anharmonic") return -qq - 0.55 * qq * qq * qq;
        return -qq - 0.45 * pp;
      };
      const k1p = force(q, p);
      const qm = q + 0.5 * dt * k1q;
      const pm = p + 0.5 * dt * k1p;
      const k2q = pm;
      const k2p = force(qm, pm);
      return [q + dt * k2q, p + dt * k2p];
    }

    function polyArea(pts) {
      let a = 0;
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[(i + 1) % pts.length];
        a += x1 * y2 - x2 * y1;
      }
      return Math.abs(a) * 0.5;
    }

    function tick() {
      if (running) {
        tFlow = (tFlow + 0.03) % 8.0;
      }
      layer.replaceChildren();

      // Phase grid
      ctx.shape(layer, "line", { x1: 64, y1: oy, x2: 576, y2: oy, stroke: "var(--phys-svg-axis)", "stroke-width": 1.8 });
      ctx.shape(layer, "line", { x1: ox, y1: 36, x2: ox, y2: 364, stroke: "var(--phys-svg-axis)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 568, y: oy - 8, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, "q");
      ctx.shape(layer, "text", { x: ox + 10, y: 50, "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, "p");

      // Initial patch (circle of 24 boundary points, radius 0.42)
      const r0 = 0.42;
      const nPts = 28;
      const steps = Math.round(tFlow / 0.03);
      const initPoly = [];
      const curPoly = [];
      for (let i = 0; i < nPts; i++) {
        const a = (i / nPts) * Math.PI * 2;
        let q = cx0 + r0 * Math.cos(a);
        let p = cy0 + r0 * Math.sin(a);
        initPoly.push([q, p]);
        for (let s = 0; s < steps; s++) {
          [q, p] = stepPt(q, p, 0.03);
        }
        curPoly.push([q, p]);
      }

      const area0 = polyArea(initPoly);
      const areaT = polyArea(curPoly);

      const toSvg = (pts) => pts.map(([q, p]) => [clamp(ox + q * sc, 44, 596), clamp(oy - p * sc, 24, 376)]);

      ctx.shape(layer, "path", {
        d: pathFromPoints(toSvg(initPoly)) + " Z",
        fill: "var(--phys-svg-blue-soft)",
        stroke: "var(--phys-svg-blue)",
        "stroke-width": 2,
        "stroke-dasharray": "4 4",
      });
      ctx.shape(layer, "path", {
        d: pathFromPoints(toSvg(curPoly)) + " Z",
        fill: mode === "damped" ? "var(--phys-svg-coral-soft)" : "var(--phys-svg-green-soft)",
        stroke: mode === "damped" ? "var(--phys-svg-coral)" : "var(--phys-svg-green)",
        "stroke-width": 3,
      });

      moveHandle(cloudHandle, ox + cx0 * sc, oy - cy0 * sc);

      const ratio = safeDiv(areaT, area0, 1);
      ctx.status(
        mode === "damped"
          ? `Friction shrinks phase volume (${Math.round(ratio * 100)}%) — Liouville fails when non-Hamiltonian!`
          : `Hamiltonian flow shears shape yet preserves phase area (${fmt(ratio, 3)}×)!`,
        mode === "damped" ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Dynamics", mode === "harmonic" ? "Harmonic H" : mode === "anharmonic" ? "Anharmonic H" : "Damped (Non-H)"],
        ["Initial Area A₀", fmt(area0, 3)],
        ["Evolved Area A(t)", fmt(areaT, 3), mode === "damped" ? "var(--phys-svg-coral)" : "var(--phys-svg-green)"],
        ["Area Ratio A/A₀", `${fmt(ratio, 3)} ×`],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "harmonic", label: "Harmonic" },
          { value: "anharmonic", label: "Anharmonic" },
          { value: "damped", label: "Damped" },
        ],
        mode,
        (v) => {
          mode = v;
          tFlow = 0;
          ctx.sfx.pop();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("▶ Pause / Flow", () => { running = !running; ctx.sfx.pop(); }, { primary: true }),
      ctx.btn("↺ Reset t=0", () => { tFlow = 0; ctx.sfx.pop(); }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 5.2: Action-Angle Adiabatic Invariants
  function mountAdiabaticInvariant(ctx) {
    const svg = ctx.svg("Oscillator phase ellipse preserving action J = E / omega under slow length change", "0 0 640 400");
    ctx.stage.append(svg);

    let lenL = 1.6; // 0.6 .. 2.4 m
    const Jconst = 2.4; // adiabatic action invariant J = E / omega
    let phase = 0;
    let rafId = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const lToX = (l) => 120 + ((l - 0.6) / 1.8) * 400;
    const lenHandle = ctx.handle(handleLayer, lToX(lenL), 332, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "L",
      pulse: true,
      attrs: { "aria-label": "Drag string length slowly to test adiabatic invariance" },
      onDrag: {
        onMove: (px) => {
          lenL = clamp(Math.round((0.6 + ((px - 120) / 400) * 1.8) * 20) / 20, 0.6, 2.4);
          ctx.sfx.tone(220 + (2.6 - lenL) * 120, 0.04);
        },
      },
    });

    function tick() {
      const g = 9.8;
      const omega = Math.sqrt(g / lenL);
      const E = Jconst * omega;
      const qMax = Math.sqrt((2 * E) / (omega * omega));
      const pMax = Math.sqrt(2 * E);
      phase += omega * 0.025;

      layer.replaceChildren();

      // Left: Pendulum visual
      const pivX = 165;
      const pivY = 66;
      const qNow = qMax * Math.cos(phase);
      const pNow = -pMax * Math.sin(phase);
      const rPx = lenL * 82;
      const bx = pivX + rPx * Math.sin(qNow * 0.42);
      const by = pivY + rPx * Math.cos(qNow * 0.42);
      ctx.shape(layer, "line", { x1: 90, y1: pivY, x2: 240, y2: pivY, stroke: "var(--phys-svg-ink)", "stroke-width": 5 });
      ctx.shape(layer, "line", { x1: pivX, y1: pivY, x2: bx, y2: by, stroke: "var(--phys-svg-violet)", "stroke-width": 3.5 });
      ctx.shape(layer, "circle", { cx: bx, cy: by, r: 14, fill: "var(--phys-svg-violet)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });

      // Right: Phase ellipse (q, p) whose enclosed area pi * qMax * pMax = 2 pi J stays constant!
      const ex = 445;
      const ey = 178;
      const rx = clamp(qMax * 48, 22, 118);
      const ry = clamp(pMax * 30, 22, 112);
      ctx.shape(layer, "rect", { x: 300, y: 48, width: 290, height: 256, rx: 16, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 1.8 });
      ctx.shape(layer, "line", { x1: 315, y1: ey, x2: 575, y2: ey, stroke: "var(--phys-svg-grid)", "stroke-width": 1.5 });
      ctx.shape(layer, "line", { x1: ex, y1: 64, x2: ex, y2: 290, stroke: "var(--phys-svg-grid)", "stroke-width": 1.5 });
      ctx.shape(layer, "ellipse", { cx: ex, cy: ey, rx, ry, fill: "var(--phys-svg-green-soft)", stroke: "var(--phys-svg-green)", "stroke-width": 3 });
      ctx.shape(layer, "circle", { cx: ex + (qNow / qMax) * rx, cy: ey - (pNow / pMax) * ry, r: 7, fill: "var(--phys-svg-amber)", stroke: "var(--phys-svg-panel)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: ex, y: 74, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-green)" }, `Area ∮ p dq = ${fmt(2 * Math.PI * Jconst, 2)} (Const!)`);

      ctx.shape(layer, "line", { x1: 120, y1: 332, x2: 520, y2: 332, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Slowly Drag Length L = ${fmt(lenL, 2)} m`);
      moveHandle(lenHandle, lToX(lenL), 332);

      ctx.status(`Shortening L raises both ω and energy E, keeping adiabatic invariant J = E/ω = ${fmt(Jconst, 2)} locked!`);
      addReadout(ctx, [
        ["Length L", `${fmt(lenL, 2)} m`],
        ["Frequency ω", `${fmt(omega, 2)} rad/s`, "var(--phys-svg-violet)"],
        ["Energy E = Jω", `${fmt(E, 2)} J`, "var(--phys-svg-amber)"],
        ["Action J = ∮p dq/2π", fmt(Jconst, 2), "var(--phys-svg-green)"],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("Short (L=0.7m)", () => { lenL = 0.7; ctx.sfx.chime(); }, { className: "phys-btn-violet" }),
      ctx.btn("Long (L=2.2m)", () => { lenL = 2.2; ctx.sfx.pop(); }, { className: "phys-btn-sky" }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 5.3: Relativistic 4-Momentum & Compton Scattering
  function mountComptonScattering(ctx) {
    const svg = ctx.svg("X-ray photon scattering off an electron conserving relativistic 4-momentum", "0 0 640 400");
    ctx.stage.append(svg);

    let thetaDeg = 75; // 10 .. 175
    let eGammaMeV = 0.511; // photon energy in units of electron rest mass m_e c^2 (0.2, 0.511, 1.5)

    const cx = 290;
    const cy = 200;
    const rayR = 140;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function handleCoords() {
      const r = (thetaDeg * Math.PI) / 180;
      return [cx + rayR * Math.cos(r), cy - rayR * Math.sin(r)];
    }

    const angleHandle = ctx.handle(handleLayer, ...handleCoords(), {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "γ'",
      pulse: true,
      attrs: { "aria-label": "Drag scattered photon angle theta" },
      onDrag: {
        onMove: (px, py) => {
          const dx = px - cx;
          const dy = Math.max(8, cy - py);
          thetaDeg = clamp(Math.round((Math.atan2(dy, dx) * 180) / Math.PI), 10, 175);
          ctx.sfx.tone(240 + thetaDeg * 1.4, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const mec2 = 0.511;
      const th = (thetaDeg * Math.PI) / 180;
      const alpha = eGammaMeV / mec2;
      const ePrime = eGammaMeV / (1 + alpha * (1 - Math.cos(th)));
      const keElectron = eGammaMeV - ePrime;
      const lambdaC = 2.426; // pm
      const dLambda = lambdaC * (1 - Math.cos(th));

      // Recoil angle phi: tan phi = cot(th/2)/(1 + alpha)
      const pxOut = ePrime * Math.cos(th);
      const pyOut = ePrime * Math.sin(th);
      const pEx = eGammaMeV - pxOut;
      const pEy = -pyOut;
      const recoilAng = Math.atan2(pEy, pEx);

      // Horizontal reference
      ctx.shape(layer, "line", { x1: 72, y1: cy, x2: 560, y2: cy, stroke: "var(--phys-svg-grid)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });

      // Incoming photon wavy line
      const wPts = [];
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        wPts.push([90 + u * (cx - 90), cy + 10 * Math.sin(u * 8 * Math.PI)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(wPts), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: 170, y: cy - 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--phys-svg-blue)" }, `γ in (${fmt(eGammaMeV, 2)} MeV)`);

      // Electron target
      ctx.shape(layer, "circle", { cx, cy, r: 10, fill: "var(--phys-svg-green)", stroke: "var(--phys-svg-panel)", "stroke-width": 2 });

      // Scattered photon arrow
      const [hx, hy] = handleCoords();
      drawArrow(ctx, layer, cx, cy, hx, hy, "var(--phys-svg-amber)", { width: 3.8 });

      // Recoil electron arrow
      const eLen = clamp((keElectron / eGammaMeV) * 165 + 42, 42, 165);
      const ex = clamp(cx + eLen * Math.cos(recoilAng), 60, 580);
      const ey = clamp(cy - eLen * Math.sin(recoilAng), 48, 352);
      drawArrow(ctx, layer, cx, cy, ex, ey, "var(--phys-svg-coral)", { width: 4 });
      ctx.shape(layer, "text", { x: clamp(ex + 12, 80, 540), y: clamp(ey + 18, 60, 368), "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-coral)" }, `e⁻ (${fmt(keElectron, 3)} MeV)`);

      moveHandle(angleHandle, hx, hy);

      ctx.status(`At θ = ${thetaDeg}°, Compton shift Δλ = ${fmt(dLambda, 2)} pm proves photons carry momentum p = E/c!`);
      addReadout(ctx, [
        ["Scatter Angle θ", `${thetaDeg}°`, "var(--phys-svg-amber)"],
        ["Shift Δλ", `${fmt(dLambda, 2)} pm`, "var(--phys-svg-blue)"],
        ["Scattered E_γ'", `${fmt(ePrime, 3)} MeV`],
        ["Electron KE", `${fmt(keElectron, 3)} MeV`, "var(--phys-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.2", label: "0.2 MeV" },
          { value: "0.511", label: "0.51 MeV" },
          { value: "1.5", label: "1.5 MeV" },
        ],
        String(eGammaMeV),
        (v) => {
          eGammaMeV = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Backscatter (180°)", () => { thetaDeg = 175; ctx.sfx.chime(); render(); }, { className: "phys-btn-amber" }),
    ]);

    render();
  }

  // 5.4: Waveguide Cutoff & Plasma Dispersion
  function mountWaveguideDispersion(ctx) {
    const svg = ctx.svg("Waveguide dispersion curve showing propagating vs evanescent regimes", "0 0 640 400");
    ctx.stage.append(svg);

    let omega = 1.45; // normalized to omega_c = 1.0 (range 0.4 .. 2.2)
    let phase = 0;
    let rafId = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const wToY = (w) => 300 - ((w - 0.4) / 1.8) * 210;
    const freqHandle = ctx.handle(handleLayer, 88, wToY(omega), {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "ω",
      pulse: true,
      attrs: { "aria-label": "Drag signal frequency omega above or below cutoff" },
      onDrag: {
        onMove: (_, py) => {
          omega = clamp(Math.round((0.4 + ((300 - py) / 210) * 1.8) * 20) / 20, 0.4, 2.2);
          ctx.sfx.tone(180 + omega * 180, 0.04);
        },
      },
    });

    function tick() {
      phase += 0.12;
      layer.replaceChildren();

      const wc = 1.0;
      const prop = omega > wc;
      const kVal = prop ? Math.sqrt(omega * omega - wc * wc) : 0;
      const kappa = prop ? 0 : Math.sqrt(wc * wc - omega * omega);

      // Left dispersion plot [70..280] x [76..300]
      ctx.shape(layer, "rect", { x: 112, y: 76, width: 178, height: 224, rx: 12, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 1.8 });
      const cutY = wToY(wc);
      ctx.shape(layer, "line", { x1: 112, y1: cutY, x2: 290, y2: cutY, stroke: "var(--phys-svg-coral)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "text", { x: 282, y: cutY - 6, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--phys-svg-coral)" }, "Cutoff ω_c");

      const dispPts = [];
      for (let i = 0; i <= 30; i++) {
        const kv = (i / 30) * 1.95;
        const wv = Math.sqrt(wc * wc + kv * kv);
        if (wv <= 2.2) dispPts.push([124 + (kv / 2.0) * 156, wToY(wv)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(dispPts), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 3 });
      if (prop) {
        ctx.shape(layer, "circle", { cx: clamp(124 + (kVal / 2.0) * 156, 120, 285), cy: wToY(omega), r: 6.5, fill: "var(--phys-svg-green)" });
      }

      // Right waveguide pipe [324..584] x [112..264]
      ctx.shape(layer, "rect", { x: 324, y: 112, width: 260, height: 152, rx: 12, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-ink)", "stroke-width": 3 });
      const wavePts = [];
      for (let i = 0; i <= 60; i++) {
        const u = i / 60;
        const px = 330 + u * 248;
        const val = prop
          ? Math.sin(kVal * u * 11 - phase * omega)
          : Math.exp(-kappa * u * 6.5) * Math.sin(phase * 1.5);
        wavePts.push([px, 188 - val * 44]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(wavePts), fill: "none", stroke: prop ? "var(--phys-svg-green)" : "var(--phys-svg-coral)", "stroke-width": 3.5 });
      ctx.shape(layer, "text", { x: 454, y: 96, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: prop ? "var(--phys-svg-green)" : "var(--phys-svg-coral)" }, prop ? "Propagating Mode (v_g < c)" : "Evanescent Decay (e^{−κz})");

      // Frequency rail
      ctx.shape(layer, "line", { x1: 88, y1: 90, x2: 88, y2: 300, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(freqHandle, 88, wToY(omega), prop ? "#0f6e56" : "#be123c");

      const vg = prop ? kVal / omega : 0;
      const vp = prop ? omega / kVal : Infinity;
      ctx.status(prop ? `ω > ω_c: Wave travels down the pipe with group speed v_g = ${fmt(vg, 2)} c!` : `ω < ω_c: Below cutoff! Wave decays exponentially without propagating!`);
      addReadout(ctx, [
        ["Frequency ω / ω_c", fmt(omega, 2), prop ? "var(--phys-svg-green)" : "var(--phys-svg-coral)"],
        ["Group Speed v_g/c", prop ? fmt(vg, 2) : "0 (Evanescent)"],
        ["Phase Speed v_p/c", prop ? fmt(vp, 2) : "∞"],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("Below Cutoff (0.7 ω_c)", () => { omega = 0.7; ctx.sfx.boing(); }, { className: "phys-btn-coral" }),
      ctx.btn("Propagating (1.5 ω_c)", () => { omega = 1.5; ctx.sfx.chime(); }, { primary: true }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 5.5: Statistical Mechanics Partition Function & Ising Phase Transition (<canvas>)
  function mountIsingCanvas(ctx) {
    const W = 640;
    const H = 400;
    const wrap = ctx.E("div", { class: "phys-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: W, height: H });
    const svg = ctx.svg("2D Ising spin lattice phase transition across critical temperature Tc", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const N = 28;
    const spins = new Int8Array(N * N);
    for (let i = 0; i < N * N; i++) spins[i] = Math.random() < 0.5 ? 1 : -1;

    let temp = 2.1; // Tc ≈ 2.269 (range 0.8 .. 4.0)
    let hField = 0.0;
    let rafId = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const g2d = canvas.getContext("2d");

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const tToX = (t) => 120 + ((t - 0.8) / 3.2) * 400;
    const tempHandle = ctx.handle(handleLayer, tToX(temp), 350, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "T",
      pulse: true,
      attrs: { "aria-label": "Drag Ising temperature T across critical point Tc" },
      onDrag: {
        onMove: (px) => {
          temp = clamp(Math.round((0.8 + ((px - 120) / 400) * 3.2) * 20) / 20, 0.8, 4.0);
          ctx.sfx.tone(220 + temp * 60, 0.04);
        },
      },
    });

    function sweepMetropolis(sweeps) {
      const beta = 1 / Math.max(0.2, temp);
      for (let k = 0; k < sweeps; k++) {
        const i = Math.floor(Math.random() * N);
        const j = Math.floor(Math.random() * N);
        const s = spins[i * N + j];
        const nb =
          spins[((i + 1) % N) * N + j] +
          spins[((i - 1 + N) % N) * N + j] +
          spins[i * N + ((j + 1) % N)] +
          spins[i * N + ((j - 1 + N) % N)];
        const dE = 2 * s * (nb + hField);
        if (dE <= 0 || Math.random() < Math.exp(-beta * dE)) {
          spins[i * N + j] = -s;
        }
      }
    }

    function tick() {
      sweepMetropolis(340);

      let mSum = 0;
      for (let i = 0; i < N * N; i++) mSum += spins[i];
      const mag = Math.abs(mSum) / (N * N);

      if (g2d) {
        g2d.clearRect(0, 0, W, H);
        const boxSize = 260;
        const x0 = 190;
        const y0 = 36;
        const cell = boxSize / N;
        for (let r = 0; r < N; r++) {
          for (let c = 0; c < N; c++) {
            g2d.fillStyle = spins[r * N + c] > 0 ? "#0369a1" : "#f59e0b";
            g2d.fillRect(x0 + c * cell, y0 + r * cell, Math.ceil(cell), Math.ceil(cell));
          }
        }
      }

      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 188, y: 34, width: 264, height: 264, rx: 6, fill: "none", stroke: "var(--phys-svg-ink)", "stroke-width": 2.5 });

      // Temperature rail + critical marker Tc = 2.27
      const tcX = tToX(2.269);
      ctx.shape(layer, "line", { x1: 120, y1: 350, x2: 520, y2: 350, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: tcX, y1: 332, x2: tcX, y2: 368, stroke: "var(--phys-svg-coral)", "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: tcX, y: 324, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-coral)" }, "T_c ≈ 2.27");
      ctx.shape(layer, "text", { x: 320, y: 382, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `T = ${fmt(temp, 2)} J/k_B · |M| = ${fmt(mag, 2)}`);

      moveHandle(tempHandle, tToX(temp), 350);

      const ordered = temp < 2.269;
      ctx.status(ordered ? `Ordered Ferromagnet (T < T_c): Spins align into giant domains (|M|=${fmt(mag, 2)})!` : `Disordered Paramagnet (T > T_c): Thermal fluctuations melt spin order!`);
      addReadout(ctx, [
        ["Temp T / J", fmt(temp, 2), ordered ? "var(--phys-svg-blue)" : "var(--phys-svg-coral)"],
        ["Critical Point T_c", "2.27 J/k_B"],
        ["Magnetization |M|", fmt(mag, 2), "var(--phys-svg-green)"],
        ["External Field h", `${hField > 0 ? "+" : ""}${fmt(hField, 1)}`],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("Cold (T=1.2)", () => { temp = 1.2; ctx.sfx.chime(); }, { className: "phys-btn-sky" }),
      ctx.btn("Critical (T=2.27)", () => { temp = 2.27; ctx.sfx.pop(); }, { primary: true }),
      ctx.btn("Hot (T=3.6)", () => { temp = 3.6; ctx.sfx.boing(); }, { className: "phys-btn-coral" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Bias Field h (0 ↔ +0.4)", () => { hField = hField === 0 ? 0.4 : 0; ctx.sfx.pop(); }, { className: "phys-btn-amber" }),
      ctx.btn("↺ Align All +1", () => { spins.fill(1); ctx.sfx.pop(); }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 5.6: Bose-Einstein vs Fermi-Dirac Gases
  function mountBoseFermi(ctx) {
    const svg = ctx.svg("Quantum statistical occupation n(E) for fermions, bosons, and classical gas", "0 0 640 400");
    ctx.stage.append(svg);

    let temp = 0.25; // kT / E_F in [0.05 .. 1.0]
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tToX = (t) => 120 + ((t - 0.05) / 0.95) * 400;
    const tHandle = ctx.handle(handleLayer, tToX(temp), 336, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "T",
      pulse: true,
      attrs: { "aria-label": "Drag quantum gas temperature kT/E_F" },
      onDrag: {
        onMove: (px) => {
          temp = clamp(Math.round((0.05 + ((px - 120) / 400) * 0.95) * 20) / 20, 0.05, 1.0);
          ctx.sfx.tone(240 + (1.0 - temp) * 200, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const x0 = 84;
      const x1 = 564;
      const yBot = 282;
      const yTop = 58;

      ctx.shape(layer, "line", { x1: x0, y1: yBot, x2: x1, y2: yBot, stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: x0, y1: yTop, x2: x0, y2: yBot, stroke: "var(--phys-svg-ink)", "stroke-width": 2 });

      const eToX = (e) => x0 + (e / 2.2) * (x1 - x0);
      const nToY = (n) => clamp(yBot - (n / 2.2) * (yBot - yTop), yTop, yBot);

      // E = E_F reference line
      const efX = eToX(1.0);
      ctx.shape(layer, "line", { x1: efX, y1: yTop, x2: efX, y2: yBot, stroke: "var(--phys-svg-muted)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "text", { x: efX, y: yBot + 18, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-muted)" }, "E = E_F");

      const fdPts = [];
      const bePts = [];
      const mbPts = [];
      const muBose = -0.18 * temp; // mu <= 0 for Bose gas

      for (let i = 0; i <= 80; i++) {
        const e = 0.03 + (i / 80) * 2.17;
        const fd = 1 / (Math.exp(clamp((e - 1.0) / temp, -30, 30)) + 1);
        const be = 1 / Math.max(0.08, Math.exp(clamp((e - muBose) / temp, -30, 30)) - 1);
        const mb = Math.exp(clamp(-(e - 1.0) / temp, -30, 30));
        fdPts.push([eToX(e), nToY(fd)]);
        bePts.push([eToX(e), nToY(be)]);
        mbPts.push([eToX(e), nToY(mb)]);
      }

      ctx.shape(layer, "path", { d: pathFromPoints(mbPts), fill: "none", stroke: "var(--phys-svg-amber)", "stroke-width": 2.4, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "path", { d: pathFromPoints(bePts), fill: "none", stroke: "var(--phys-svg-violet)", "stroke-width": 3.5 });
      ctx.shape(layer, "path", { d: pathFromPoints(fdPts), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 3.8 });

      callout(ctx, layer, 468, 86, "Blue: Fermi-Dirac (≤1)", { color: "var(--phys-svg-blue)", fontSize: 12 });
      callout(ctx, layer, 468, 120, "Violet: Bose-Einstein (BEC)", { color: "var(--phys-svg-violet)", fontSize: 12 });

      ctx.shape(layer, "line", { x1: 120, y1: 336, x2: 520, y2: 336, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 368, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Temperature k_B T / E_F = ${fmt(temp, 2)}`);
      moveHandle(tHandle, tToX(temp), 336);

      ctx.status(temp < 0.2 ? "Near T→0: Fermions lock into a sharp Fermi sea (n≤1) while bosons condense at E=0!" : "At high T, Fermi-Dirac and Bose-Einstein merge into classical Maxwell-Boltzmann!");
      addReadout(ctx, [
        ["Temp k_B T / E_F", fmt(temp, 2)],
        ["Fermi Occupation (E=0)", fmt(1 / (Math.exp(-1 / temp) + 1), 3), "var(--phys-svg-blue)"],
        ["Bose Peak (Low E)", fmt(1 / Math.max(0.08, Math.exp((0.03 - muBose) / temp) - 1), 2), "var(--phys-svg-violet)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Degenerate Cold (0.08)", () => { temp = 0.08; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Classical Hot (0.90)", () => { temp = 0.9; ctx.sfx.pop(); render(); }, { className: "phys-btn-amber" }),
    ]);

    render();
  }

  // 5.7: Nonlinear Chaos Double Pendulum
  function mountDoublePendulum(ctx) {
    const svg = ctx.svg("Twin double pendulums diverging exponentially from tiny initial difference", "0 0 640 400");
    ctx.stage.append(svg);

    let startDeg = 125; // 20 .. 165 deg
    const eps = 0.015; // 0.85 deg separation
    let s1 = [0, 0, 0, 0]; // th1, w1, th2, w2
    let s2 = [0, 0, 0, 0];
    let trail1 = [];
    let running = true;
    let rafId = null;

    const pivX = 320;
    const pivY = 175;
    const Lpx = 78;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    function resetState() {
      const r = (startDeg * Math.PI) / 180;
      s1 = [r, 0, r * 0.9, 0];
      s2 = [r + eps, 0, r * 0.9, 0];
      trail1 = [];
    }
    resetState();

    const startHandle = ctx.handle(handleLayer, pivX + Lpx * Math.sin((startDeg * Math.PI) / 180), pivY + Lpx * Math.cos((startDeg * Math.PI) / 180), {
      color: "#be123c",
      r: 12,
      hitR: 25,
      label: "θ₁",
      pulse: true,
      attrs: { "aria-label": "Drag initial pendulum release angle" },
      onDrag: {
        onMove: (px, py) => {
          startDeg = clamp(Math.round((Math.atan2(Math.abs(px - pivX), py - pivY) * 180) / Math.PI), 20, 165);
          resetState();
          ctx.sfx.tone(240 + startDeg, 0.04);
        },
      },
    });

    function deriv([t1, w1, t2, w2]) {
      const g = 9.81;
      const d = t1 - t2;
      const den = 2 - Math.cos(2 * d);
      const a1 = (-g * 3 * Math.sin(t1) - g * Math.sin(t1 - 2 * t2) - 2 * Math.sin(d) * (w2 * w2 + w1 * w1 * Math.cos(d))) / den;
      const a2 = (2 * Math.sin(d) * (2 * w1 * w1 + 2 * g * Math.cos(t1) + w2 * w2 * Math.cos(d))) / den;
      return [w1, a1, w2, a2];
    }

    function rk4(st, dt) {
      const k1 = deriv(st);
      const k2 = deriv(st.map((v, i) => v + 0.5 * dt * k1[i]));
      const k3 = deriv(st.map((v, i) => v + 0.5 * dt * k2[i]));
      const k4 = deriv(st.map((v, i) => v + dt * k3[i]));
      return st.map((v, i) => v + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    }

    function coords([t1, , t2]) {
      const x1 = pivX + Lpx * Math.sin(t1);
      const y1 = pivY + Lpx * Math.cos(t1);
      const x2 = x1 + Lpx * Math.sin(t2);
      const y2 = y1 + Lpx * Math.cos(t2);
      return [x1, y1, x2, y2];
    }

    function tick() {
      if (running) {
        for (let i = 0; i < 2; i++) {
          s1 = rk4(s1, 0.014);
          s2 = rk4(s2, 0.014);
        }
      }
      const p1 = coords(s1);
      const p2 = coords(s2);
      trail1.push([p1[2], p1[3]]);
      if (trail1.length > 75) trail1.shift();

      layer.replaceChildren();
      if (trail1.length > 2) {
        ctx.shape(layer, "path", { d: pathFromPoints(trail1), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 2, opacity: 0.45 });
      }

      // Twin 2 (coral ghost)
      ctx.shape(layer, "polyline", { points: `${pivX},${pivY} ${p2[0]},${p2[1]} ${p2[2]},${p2[3]}`, fill: "none", stroke: "var(--phys-svg-coral)", "stroke-width": 3, opacity: 0.72 });
      ctx.shape(layer, "circle", { cx: p2[2], cy: p2[3], r: 9, fill: "var(--phys-svg-coral)" });

      // Twin 1 (blue main)
      ctx.shape(layer, "polyline", { points: `${pivX},${pivY} ${p1[0]},${p1[1]} ${p1[2]},${p1[3]}`, fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 4 });
      ctx.shape(layer, "circle", { cx: p1[0], cy: p1[1], r: 8, fill: "var(--phys-svg-blue)" });
      ctx.shape(layer, "circle", { cx: p1[2], cy: p1[3], r: 10, fill: "var(--phys-svg-blue)", stroke: "var(--phys-svg-panel)", "stroke-width": 2 });

      const sr = (startDeg * Math.PI) / 180;
      moveHandle(startHandle, pivX + Lpx * Math.sin(sr), pivY + Lpx * Math.cos(sr));

      const diffDeg = Math.round(((Math.abs(s1[2] - s2[2]) % (2 * Math.PI)) * 180) / Math.PI);
      ctx.status(
        startDeg < 45
          ? "Low-energy swing stays quasi-periodic: twins stay locked together!"
          : `Chaotic regime! Tiny 0.8° gap explodes to ${diffDeg}° separation!`,
        diffDeg > 35 ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Release Angle", `${startDeg}° (Δ = 0.8°)`],
        ["Regime", startDeg < 45 ? "Quasi-Periodic" : "Chaotic Butterfly", startDeg < 45 ? "var(--phys-svg-green)" : "var(--phys-svg-coral)"],
        ["Tip Divergence", `${diffDeg}°`],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("Gentle (30°)", () => { startDeg = 30; resetState(); ctx.sfx.pop(); }, { className: "phys-btn-mint" }),
      ctx.btn("Chaotic (145°)", () => { startDeg = 145; resetState(); ctx.sfx.whoosh(); }, { className: "phys-btn-coral" }),
      ctx.btn("▶ Pause / Go", () => { running = !running; ctx.sfx.pop(); }, { primary: true }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 5.8 (Preserved): General Relativity Schwarzschild Orbit & Lensing
  function mountGrLensing(ctx) {
    const svg = ctx.svg("Gravitational lensing of photon geodesics past a massive Schwarzschild star", "0 0 640 400");
    ctx.stage.append(svg);

    let impactB = 3.2;
    const starX = 330;
    const starY = 230;
    const rsPx = 22;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bToY = (b) => clamp(starY - b * rsPx, 52, starY - 1.6 * rsPx);
    const yToB = (py) => clamp(Math.round(((starY - py) / rsPx) * 10) / 10, 1.8, 6.5);

    const photonHandle = ctx.handle(handleLayer, 88, bToY(impactB), {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "γ",
      pulse: true,
      attrs: { "aria-label": "Drag incoming photon impact parameter b" },
      onDrag: {
        onMove: (_, py) => {
          impactB = yToB(py);
          ctx.sfx.tone(300 + (7 - impactB) * 55, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const bCrit = 2.598;
      const captured = impactB <= bCrit;

      ctx.shape(layer, "circle", { cx: starX, cy: starY, r: 1.5 * rsPx, fill: "none", stroke: "var(--phys-svg-gold)", "stroke-width": 2, "stroke-dasharray": "4 4" });
      ctx.shape(layer, "circle", { cx: starX, cy: starY, r: rsPx, fill: "#0f172a", stroke: "#f97316", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: starX, y: starY + rsPx + 24, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, "Event Horizon R_s");

      const startY = bToY(impactB);
      ctx.shape(layer, "line", { x1: 88, y1: startY, x2: 560, y2: startY, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 1.5, "stroke-dasharray": "5 5" });

      const deflRad = captured
        ? 2.8
        : 2 / impactB + (15 * Math.PI) / (16 * impactB * impactB) + 0.35 / Math.max(0.25, impactB - bCrit);
      const pts = [];
      for (let i = 0; i <= 70; i++) {
        const u = i / 70;
        if (captured && u > 0.56) {
          const ang = (u - 0.56) * 8.5;
          const rad = (1.5 - (u - 0.56) * 1.1) * rsPx;
          pts.push([starX - rad * Math.sin(ang), starY - rad * Math.cos(ang)]);
        } else {
          const px = 88 + u * 490;
          const relX = (px - starX) / 90;
          const bend = relX > 0 ? Math.min(130, Math.tan(Math.min(1.2, deflRad * 0.55)) * (px - starX)) : 0;
          const smoothCurve = 12 * Math.exp(-relX * relX);
          pts.push([clamp(px, 40, 598), clamp(startY + bend + smoothCurve * (1 / impactB) * 2, 42, 360)]);
        }
      }

      ctx.shape(layer, "path", {
        d: pathFromPoints(pts),
        fill: "none",
        stroke: captured ? "var(--phys-svg-coral)" : "var(--phys-svg-gold)",
        "stroke-width": 4,
      });

      moveHandle(photonHandle, 88, startY);

      const deg = (deflRad * 180) / Math.PI;
      ctx.status(
        captured
          ? "Inside critical b = 2.60 R_s! Spacetime curvature traps the photon at the photon sphere!"
          : `Light bends ${fmt(deg, 1)}° around curved spacetime — drag γ closer to test capture!`,
        captured ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Impact Parameter (b)", `${fmt(impactB, 1)} R_s`, "var(--phys-svg-amber)"],
        ["Critical Capture", "2.60 R_s (Photon Sphere)"],
        ["Deflection Angle", captured ? "Captured!" : `${fmt(deg, 1)}°`, captured ? "var(--phys-svg-coral)" : "var(--phys-svg-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Grazing (b = 2.8 R_s)", () => { impactB = 2.8; ctx.sfx.chime(); render(); }, { className: "phys-btn-amber" }),
      ctx.btn("Capture (b = 2.2 R_s)", () => { impactB = 2.2; ctx.sfx.boing(); render(); }, { className: "phys-btn-coral" }),
      ctx.btn("Weak Field (b = 5.5 R_s)", () => { impactB = 5.5; ctx.sfx.pop(); render(); }, { className: "phys-btn-sky" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "hamiltonian-liouville-phase",
      tier: "ms",
      icon: "🔄",
      title: "Hamiltonian Phase & Liouville",
      prompt: "Drag a phase-space cloud in (q, p) and watch Hamiltonian flow stretch shape while keeping area exact!",
      speech: {
        en: "Drag the phase-space cloud and watch Hamiltonian motion stretch its shape while preserving total area!",
        fr: "Déplace le nuage dans l’espace des phases et vois le flot hamiltonien préserver son aire exacte !",
        zh: "拖动相空间初始云团，看哈密顿演化怎样拉伸形状却严格保持相体积不变！",
        yue: "拖動相空間初始雲團，睇哈密頓演化點樣拉長形狀但嚴格保持相面積不變！",
      },
      biggerIdea: {
        summary: "In Hamiltonian mechanics, phase space flows like an incompressible fluid! An ensemble of trajectories can twist into long filaments, yet its area stays strictly constant unless friction steals energy.",
        formula: "q̇ = ∂H/∂p,  ṗ = −∂H/∂q ⇒ ∇·(q̇, ṗ) = 0 ⇒ dA/dt = 0",
        note: "Liouville's theorem underpins classical statistical mechanics and symplectic numerical integrators.",
      },
      mount: (ctx) => mountHamiltonianLiouville(wrapCtx(ctx)),
    },
    {
      id: "action-angle-adiabatic",
      tier: "ms",
      icon: "🎻",
      title: "Action-Angle Adiabatic Invariant",
      prompt: "Slowly shorten the pendulum string while oscillating—watch E/ω = J stay almost constant!",
      speech: {
        en: "Slowly drag the pendulum length shorter and watch energy E rise alongside frequency ω to keep action J constant!",
        fr: "Raccourcis lentement le pendule et vois l’énergie monter avec la fréquence pour garder l’action constante !",
        zh: "缓慢缩短摆长，看能量随频率同比例上升，从而保持绝热不变量作用量不变！",
        yue: "慢慢縮短擺長，睇能量跟住頻率同比例上升，保持絕熱不變量作用量不變！",
      },
      biggerIdea: {
        summary: "When a pendulum's string is shortened slowly compared to its swing period, neither energy E nor frequency ω stays constant—yet their ratio J = E/ω (the area of the phase-space loop) remains conserved!",
        formula: "J = (1/2π) ∮ p dq = E / ω = const",
        note: "Magnetic mirrors trap fusion plasma particles using the exact same adiabatic invariance of magnetic moment μ!",
      },
      mount: (ctx) => mountAdiabaticInvariant(wrapCtx(ctx)),
    },
    {
      id: "relativistic-compton-4momentum",
      tier: "ms",
      icon: "☄️",
      title: "4-Momentum & Compton Scattering",
      prompt: "Drag scattered photon angle θ to measure Compton wavelength shift Δλ = λ_C(1 − cos θ)!",
      speech: {
        en: "Sweep the scattered X-ray photon angle and watch its wavelength stretch while knocking the electron forward!",
        fr: "Fais varier l’angle du photon diffusé pour mesurer le décalage Compton et le recul de l’électron !",
        zh: "拖动散射光子的角度，观察波长变长并把静止电子撞飞的康普顿散射！",
        yue: "拖動散射光子角度，觀察波長拉長並將靜止電子撞飛嘅康普頓散射！",
      },
      biggerIdea: {
        summary: "By treating light as a massless relativistic 4-momentum particle P_γ = (E/c, p), energy and momentum conservation predict an exact wavelength stretch Δλ depending only on scatter angle θ!",
        formula: "λ' − λ = (h / m_e c)(1 − cos θ) · λ_C = 2.426 pm",
        note: "Arthur Compton's 1923 X-ray experiment proved photons carry real momentum.",
      },
      mount: (ctx) => mountComptonScattering(wrapCtx(ctx)),
    },
    {
      id: "waveguide-plasma-dispersion",
      tier: "ms",
      icon: "📡",
      title: "Waveguide Cutoff & Plasma Dispersion",
      prompt: "Drag signal frequency ω below cutoff ω_c to see traveling waves turn evanescent!",
      speech: {
        en: "Slide signal frequency across cutoff to watch waves switch between propagating freely and decaying exponentially!",
        fr: "Fais passer la fréquence sous la coupure pour voir l’onde devenir évanescente dans le guide !",
        zh: "把信号频率拖过截止频率，观察电磁波在波导中从传播模变成指数衰减的倏逝模！",
        yue: "將信號頻率拖過截止頻率，觀察電磁波喺波導由傳播模變成指數衰減嘅倏逝模！",
      },
      biggerIdea: {
        summary: "Confining waves inside a metal waveguide (or ionized plasma) adds a minimum cutoff frequency ω_c. Above ω_c, waves travel with group velocity v_g < c; below ω_c, k turns imaginary and waves die out!",
        formula: "ω² = ω_c² + c² k² · v_g = dω/dk = c² k / ω · v_g v_p = c²",
        note: "The same dispersion relation explains why AM radio bounces off Earth's ionosphere plasma!",
      },
      mount: (ctx) => mountWaveguideDispersion(wrapCtx(ctx)),
    },
    {
      id: "ising-partition-phase",
      tier: "ms",
      icon: "🧲",
      title: "Ising Model & Phase Transition",
      prompt: "Tune temperature T across critical T_c ≈ 2.27 on the live spin canvas to melt magnetic domains!",
      speech: {
        en: "Slide temperature across the critical point to watch aligned magnetic domains shatter into random spins!",
        fr: "Fais passer la température au point critique pour voir les domaines magnétiques fondre dans le désordre !",
        zh: "滑动温度跨越临界点，看二维伊辛自旋晶格从整齐磁畴融化成无序顺磁相！",
        yue: "滑動溫度跨過臨界點，睇二維伊辛自旋晶格由整齊磁疇融化成無序順磁相！",
      },
      biggerIdea: {
        summary: "Each tiny spin prefers to match its 4 neighbors (lowering energy), while temperature T promotes randomness (raising entropy). At Onsager's exact critical temperature T_c = 2J / ln(1+√2), fractal domains span every scale!",
        formula: "Z = Σ exp(−β H),  H = −J Σ sᵢ sⱼ − h Σ sᵢ · T_c ≈ 2.269 J/k_B",
        note: "Continuous phase transitions exhibit universal critical exponents shared across magnets and boiling fluids!",
      },
      mount: (ctx) => mountIsingCanvas(wrapCtx(ctx)),
    },
    {
      id: "bose-fermi-gases",
      tier: "ms",
      icon: "❄️",
      title: "Bose-Einstein vs Fermi-Dirac Gases",
      prompt: "Cool temperature T toward zero—watch fermions stack a Fermi sea while bosons condense at E=0!",
      speech: {
        en: "Cool the quantum gas toward absolute zero to see fermions stack below the Fermi surface while bosons crowd ground energy!",
        fr: "Refroidis le gaz quantique vers zéro pour voir les fermions remplir la mer de Fermi et les bosons condenser !",
        zh: "把量子气体冷却到接近绝对零度，对比费米子填满费米海和玻色子向基态凝聚！",
        yue: "將量子氣體冷卻到接近絕對零度，對比費米子填滿費米海同玻色子凝聚去基態！",
      },
      biggerIdea: {
        summary: "Identical quantum particles obey two starkly different rules: Fermions (electrons) forbid sharing states (n ≤ 1), building Fermi pressure that supports white dwarf stars; Bosons love sharing the lowest state (BEC)!",
        formula: "n_FD(E) = 1 / (e^{(E−μ)/kT} + 1) · n_BE(E) = 1 / (e^{(E−μ)/kT} − 1)",
        note: "At high temperature or low density, both quantum curves converge to classical Maxwell-Boltzmann.",
      },
      mount: (ctx) => mountBoseFermi(wrapCtx(ctx)),
    },
    {
      id: "chaos-double-pendulum",
      tier: "ms",
      icon: "🌀",
      title: "Double Pendulum Chaos & Lyapunov",
      prompt: "Launch two twin double pendulums differing by 0.8° and watch butterfly divergence explode!",
      speech: {
        en: "Drop two nearly identical double pendulums from high angle and watch tiny errors explode into chaos!",
        fr: "Lâche deux pendules doubles presque identiques d’en haut et observe l’effet papillon chaotique !",
        zh: "把初始角度仅差0.8度的双胞胎双摆从高处放下，看微小差异指数级放大成混沌！",
        yue: "將初始角度只差0.8度嘅雙胞胎雙擺由高處放下，睇微小差異指數放大成混沌！",
      },
      biggerIdea: {
        summary: "A double pendulum follows completely deterministic equations—yet at high energy, neighboring trajectories diverge exponentially at the Lyapunov rate λ, making long-term prediction impossible!",
        formula: "|δθ(t)| ≈ |δθ(0)| exp(λ t)",
        note: "Try Gentle (30°): at low energy the motion stays tame and quasi-periodic!",
      },
      mount: (ctx) => mountDoublePendulum(wrapCtx(ctx)),
    },
    {
      id: "gr-schwarzschild-lensing",
      tier: "ms",
      icon: "🌌",
      title: "Schwarzschild Precession & Lensing",
      prompt: "Drag photon impact parameter b toward the 1.5 R_s photon sphere to watch spacetime bend light!",
      speech: {
        en: "Drag the incoming photon closer to the black hole and watch curved spacetime bend or capture light!",
        fr: "Rapproche le photon du trou noir pour voir l’espace-temps courbé dévier ou capturer la lumière !",
        zh: "把入射光子拖向黑洞，看看弯曲时空怎样偏折光线甚至把它捕获在光子球里！",
        yue: "將入射光子拖近黑洞，睇下彎曲時空點樣屈曲光線甚至將佢捉入光子球！",
      },
      biggerIdea: {
        summary: "In Einstein's Schwarzschild metric, mass curves spacetime geometry itself. Photons follow null geodesics, deflecting twice as much as Newtonian predictions and spiraling into capture inside impact parameter b_crit = (3√3 / 2) R_s ≈ 2.60 R_s!",
        formula: "ds² = −(1 − R_s/r)c²dt² + (1 − R_s/r)⁻¹dr² + r²dΩ² · Δφ ≈ 2R_s / b",
        note: "Eddington's 1919 eclipse measurement of bent starlight made General Relativity famous worldwide.",
      },
      mount: (ctx) => mountGrLensing(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("physics", "u5-grad-statmech-chaos", chapters);
})();
