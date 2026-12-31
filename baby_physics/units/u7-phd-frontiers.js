/* Unit 7 (PhD): Gauge Fields, Gravity, Topological Matter & Holography (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyPhysKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout } = K;

  // 7.1: Yang-Mills Gauge Invariance & Aharonov-Bohm
  function mountAharonovBohm(ctx) {
    const svg = ctx.svg("Electron interference shifting with shielded solenoid flux in Aharonov-Bohm effect", "0 0 640 400");
    ctx.stage.append(svg);

    let fluxPhi = 0.5; // in units of flux quantum Phi_0 = h/e (0 .. 2.0)
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const fToX = (f) => 120 + (f / 2.0) * 400;
    const fluxHandle = ctx.handle(handleLayer, fToX(fluxPhi), 344, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "Φ",
      pulse: true,
      attrs: { "aria-label": "Drag shielded solenoid magnetic flux Phi/Phi0" },
      onDrag: {
        onMove: (px) => {
          fluxPhi = clamp(Math.round(((px - 120) / 400) * 2.0 * 20) / 20, 0, 2.0);
          ctx.sfx.tone(240 + fluxPhi * 140, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const srcX = 96;
      const solX = 265;
      const scrX = 486;
      const cy = 182;

      // Top and bottom electron paths around shielded solenoid
      ctx.shape(layer, "path", { d: `M ${srcX} ${cy} Q ${solX} 68 ${scrX} ${cy}`, fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 3 });
      ctx.shape(layer, "path", { d: `M ${srcX} ${cy} Q ${solX} 296 ${scrX} ${cy}`, fill: "none", stroke: "var(--phys-svg-green)", "stroke-width": 3 });

      // Shielded solenoid (B=0 outside, B != 0 inside)
      ctx.shape(layer, "circle", { cx: solX, cy, r: 28, fill: "var(--phys-svg-violet-soft)", stroke: "var(--phys-svg-violet)", "stroke-width": 4 });
      ctx.shape(layer, "text", { x: solX, y: cy + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--phys-svg-violet)" }, "Φ_B");
      callout(ctx, layer, solX, cy - 48, `Φ = ${fmt(fluxPhi, 2)} Φ₀`, { color: "var(--phys-svg-violet)", fontSize: 12 });

      // Detector screen fringe pattern I(y) = cos^2(pi*(y/lam - fluxPhi))
      const dphi = 2 * Math.PI * fluxPhi;
      const pts = [];
      for (let py = 60; py <= 300; py += 4) {
        const yNorm = (py - cy) / 46;
        const intensity = Math.pow(Math.cos(Math.PI * yNorm + dphi * 0.5), 2);
        pts.push([scrX + 18 + intensity * 68, py]);
        ctx.shape(layer, "rect", { x: scrX, y: py - 2, width: 12, height: 4, fill: "var(--phys-svg-blue)", opacity: 0.1 + 0.9 * intensity });
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: scrX + 46, y: 48, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-ink)" }, "Shifted Fringes");

      // Flux rail
      ctx.shape(layer, "line", { x1: 120, y1: 344, x2: 520, y2: 344, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 376, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Hidden Flux Φ_B = ${fmt(fluxPhi, 2)} Φ₀ · Phase Shift = ${fmt(fluxPhi * 2, 2)}π`);
      moveHandle(fluxHandle, fToX(fluxPhi), 344);

      const flipped = Math.abs((fluxPhi % 1) - 0.5) < 0.08;
      ctx.status(
        flipped
          ? "At Φ = ½ Φ₀, bright center turns completely dark even though B = 0 on both paths!"
          : "Electrons never touch B, yet gauge connection A shifts quantum phase Δφ = (e/ℏ)∮A·dl!",
        flipped ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Solenoid Flux Φ/Φ₀", fmt(fluxPhi, 2), "var(--phys-svg-violet)"],
        ["Phase Shift Δφ", `${fmt(fluxPhi * 360, 0)}°`],
        ["Center Intensity", `${Math.round(Math.pow(Math.cos(Math.PI * fluxPhi), 2) * 100)}%`, "var(--phys-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Zero Flux (0 Φ₀)", () => { fluxPhi = 0; ctx.sfx.pop(); render(); }, { className: "phys-btn-sky" }),
      ctx.btn("Half Quantum (0.5 Φ₀)", () => { fluxPhi = 0.5; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Full Quantum (1.0 Φ₀)", () => { fluxPhi = 1.0; ctx.sfx.pop(); render(); }, { className: "phys-btn-violet" }),
    ]);

    render();
  }

  // 7.2: Einstein Field Equations Geodesic Deviation
  function mountGeodesicCurvature(ctx) {
    const svg = ctx.svg("Free-falling particle ring stretched by tidal Riemann curvature near a mass", "0 0 640 400");
    ctx.stage.append(svg);

    let radiusR = 3.2; // 2.0 .. 5.5 R_s
    const massX = 155;
    const cy = 200;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rToX = (r) => massX + r * 68;
    const ringHandle = ctx.handle(handleLayer, rToX(radiusR), cy, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "r",
      pulse: true,
      attrs: { "aria-label": "Drag free-falling test cloud closer to massive body" },
      onDrag: {
        onMove: (px) => {
          radiusR = clamp(Math.round(((px - massX) / 68) * 10) / 10, 2.0, 5.5);
          ctx.sfx.tone(240 + (6 - radiusR) * 65, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();

      // Massive central star/BH
      ctx.shape(layer, "circle", { cx: massX, cy, r: 46, fill: "var(--phys-svg-amber-soft)", stroke: "var(--phys-svg-amber)", "stroke-width": 3 });
      ctx.shape(layer, "circle", { cx: massX, cy, r: 22, fill: "#0f172a", stroke: "#f97316", "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: massX, y: cy + 68, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, "Mass M (Riemann Curvature)");

      // Tidal stretching in vacuum Ricci R_uv = 0: radial +2GM/r^3, transverse -GM/r^3 (area/volume preserving!)
      const tidal = Math.pow(3.5 / radiusR, 3);
      const rx = clamp(42 * (1 + 0.55 * tidal), 42, 92);
      const ry = clamp(42 / Math.sqrt(1 + 0.55 * tidal), 18, 42);
      const cx = rToX(radiusR);

      // Undeformed circle ghost
      ctx.shape(layer, "circle", { cx, cy, r: 42, fill: "none", stroke: "var(--phys-svg-muted)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });
      // Tidally deformed ellipse
      ctx.shape(layer, "ellipse", { cx, cy, rx, ry, fill: "var(--phys-svg-blue-soft)", stroke: "var(--phys-svg-blue)", "stroke-width": 3.5 });

      // Tidal arrows on ring
      drawArrow(ctx, layer, cx + rx, cy, clamp(cx + rx + 24, 60, 590), cy, "var(--phys-svg-coral)", { width: 3 });
      drawArrow(ctx, layer, cx - rx, cy, clamp(cx - rx - 24, 60, 590), cy, "var(--phys-svg-coral)", { width: 3 });
      drawArrow(ctx, layer, cx, cy - ry - 20, cx, cy - ry, "var(--phys-svg-green)", { width: 3 });
      drawArrow(ctx, layer, cx, cy + ry + 20, cx, cy + ry, "var(--phys-svg-green)", { width: 3 });

      moveHandle(ringHandle, cx, cy);

      ctx.status(`At r = ${fmt(radiusR, 1)} R_s: Tidal Weyl curvature (∝ 1/r³) stretches radially and squeezes sideways!`);
      addReadout(ctx, [
        ["Radial Distance r", `${fmt(radiusR, 1)} R_s`, "var(--phys-svg-blue)"],
        ["Tidal Shear ∝ 1/r³", `${fmt(tidal, 2)} ×`, "var(--phys-svg-coral)"],
        ["Vacuum Ricci R_μν", "0 (Volume Preserved!)", "var(--phys-svg-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Far Orbit (r=5.2 R_s)", () => { radiusR = 5.2; ctx.sfx.pop(); render(); }, { className: "phys-btn-sky" }),
      ctx.btn("Spaghettify (r=2.0 R_s)", () => { radiusR = 2.0; ctx.sfx.boing(); render(); }, { className: "phys-btn-coral" }),
    ]);

    render();
  }

  // 7.3: Hawking Radiation Horizon Temperature
  function mountHawkingRadiation(ctx) {
    const svg = ctx.svg("Black hole event horizon emitting thermal Hawking radiation", "0 0 640 400");
    ctx.stage.append(svg);

    let mass = 1.8; // 0.6 .. 4.0 M_0
    let phase = 0;
    let rafId = null;

    const cx = 320;
    const cy = 185;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const mToX = (m) => 120 + ((m - 0.6) / 3.4) * 400;
    const massHandle = ctx.handle(handleLayer, mToX(mass), 344, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "M",
      pulse: true,
      attrs: { "aria-label": "Drag black hole mass M" },
      onDrag: {
        onMove: (px) => {
          mass = clamp(Math.round((0.6 + ((px - 120) / 400) * 3.4) * 10) / 10, 0.6, 4.0);
          ctx.sfx.tone(220 + (4.2 - mass) * 80, 0.04);
        },
      },
    });

    function tick() {
      const tempH = 1.0 / mass;
      phase = (phase + 0.02 * Math.min(2.8, tempH)) % 1;
      layer.replaceChildren();

      const rHorizon = 24 + mass * 19;

      // Thermal glow halo inversely proportional to M
      ctx.shape(layer, "circle", {
        cx,
        cy,
        r: rHorizon + 24,
        fill: `rgba(249, 115, 22, ${clamp(0.12 + tempH * 0.25, 0.1, 0.55).toFixed(2)})`,
      });

      // Outgoing Hawking quanta & infalling negative-energy partners
      const nRays = 8;
      for (let i = 0; i < nRays; i++) {
        const ang = (i / nRays) * Math.PI * 2 + 0.2;
        const u = (phase + i * 0.13) % 1;
        const rOut = rHorizon + 6 + u * 64;
        const rIn = rHorizon - u * (rHorizon * 0.65);
        ctx.shape(layer, "circle", { cx: cx + rOut * Math.cos(ang), cy: cy + rOut * Math.sin(ang), r: 4.5, fill: "var(--phys-svg-gold)" });
        ctx.shape(layer, "circle", { cx: cx + rIn * Math.cos(ang + 0.18), cy: cy + rIn * Math.sin(ang + 0.18), r: 3.5, fill: "var(--phys-svg-blue)", opacity: 0.75 });
      }

      ctx.shape(layer, "circle", { cx, cy, r: rHorizon, fill: "#0f172a", stroke: "#f97316", "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#f8fafc" }, `R_s ∝ ${fmt(mass, 1)}M`);

      ctx.shape(layer, "line", { x1: 120, y1: 344, x2: 520, y2: 344, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 376, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Mass M = ${fmt(mass, 1)} M₀ · Horizon Temp T_H ∝ 1/M = ${fmt(tempH, 2)} T₀`);
      moveHandle(massHandle, mToX(mass), 344);

      const evapTime = Math.pow(mass, 3);
      ctx.status(`Smaller black holes glow hotter (T_H ∝ 1/M)! Mass ${fmt(mass, 1)} M₀ has lifetime ∝ ${fmt(evapTime, 1)}!`);
      addReadout(ctx, [
        ["Mass M / M₀", fmt(mass, 1)],
        ["Hawking Temp T_H", `${fmt(tempH, 2)} T₀`, "var(--phys-svg-amber)"],
        ["Entropy S_BH ∝ M²", `${fmt(mass * mass, 2)} S₀`, "var(--phys-svg-blue)"],
        ["Lifetime τ ∝ M³", `${fmt(evapTime, 1)} τ₀`],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("Micro BH (M=0.6)", () => { mass = 0.6; ctx.sfx.chime(); }, { className: "phys-btn-coral" }),
      ctx.btn("Heavy BH (M=3.6)", () => { mass = 3.6; ctx.sfx.pop(); }, { className: "phys-btn-sky" }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 7.4: Topological Berry Phase & Chern Invariants
  function mountBerryChern(ctx) {
    const svg = ctx.svg("Bloch sphere loop enclosing solid angle Omega producing geometric Berry phase", "0 0 640 400");
    ctx.stage.append(svg);

    let thetaDeg = 55; // cone colatitude 12 .. 165 deg
    let phi = 0;
    let chernMode = 1; // 1 = topological Chern C=+1, 0 = trivial C=0
    let rafId = null;

    const cx = 230;
    const cy = 200;
    const R = 128;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const thToY = (deg) => cy - R * Math.cos((deg * Math.PI) / 180);
    const thHandle = ctx.handle(handleLayer, cx + R * Math.sin((thetaDeg * Math.PI) / 180), thToY(thetaDeg), {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag Bloch sphere cone angle theta" },
      onDrag: {
        onMove: (px, py) => {
          const dy = clamp((cy - py) / R, -0.96, 0.96);
          thetaDeg = clamp(Math.round((Math.acos(dy) * 180) / Math.PI), 15, 165);
          ctx.sfx.tone(240 + thetaDeg * 1.4, 0.04);
        },
      },
    });

    function tick() {
      phi = (phi + 0.03) % (Math.PI * 2);
      layer.replaceChildren();

      const th = (thetaDeg * Math.PI) / 180;
      const loopRx = R * Math.sin(th);
      const loopY = cy - R * Math.cos(th);
      const omega = 2 * Math.PI * (1 - Math.cos(th));
      const berry = -0.5 * omega;

      // Bloch sphere
      ctx.shape(layer, "circle", { cx, cy, r: R, fill: "var(--phys-svg-blue-soft)", stroke: "var(--phys-svg-blue)", "stroke-width": 2.5 });
      ctx.shape(layer, "ellipse", { cx, cy, rx: R, ry: R * 0.28, fill: "none", stroke: "var(--phys-svg-grid)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });

      // Latitude loop swept by B(t)
      ctx.shape(layer, "ellipse", { cx, cy: loopY, rx: Math.max(8, loopRx), ry: Math.max(4, loopRx * 0.28), fill: "var(--phys-svg-violet-soft)", stroke: "var(--phys-svg-violet)", "stroke-width": 3 });

      const tipX = cx + loopRx * Math.cos(phi);
      const tipY = loopY + loopRx * 0.28 * Math.sin(phi);
      drawArrow(ctx, layer, cx, cy, tipX, tipY, "var(--phys-svg-coral)", { width: 3.5 });

      // Right inset: Geometric phase dial [416..592]
      const dx = 496;
      const dy = 186;
      ctx.shape(layer, "rect", { x: 404, y: 76, width: 186, height: 242, rx: 16, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: dx, y: 102, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--phys-svg-ink)" }, "Berry Phase γ_B");
      ctx.shape(layer, "circle", { cx: dx, cy: dy, r: 58, fill: "none", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 3 });
      drawArrow(ctx, layer, dx, dy, dx + 52 * Math.cos(berry), dy - 52 * Math.sin(berry), "var(--phys-svg-green)", { width: 4 });
      ctx.shape(layer, "text", { x: dx, y: 274, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-green)" }, `γ_B = ${fmt(berry / Math.PI, 2)} π`);
      ctx.shape(layer, "text", { x: dx, y: 296, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-violet)" }, `Chern C = ${chernMode}`);

      moveHandle(thHandle, cx + loopRx, loopY);

      ctx.status(`Berry phase γ_B = −½ Ω = ${fmt(berry, 2)} rad depends ONLY on loop geometry, not speed!`);
      addReadout(ctx, [
        ["Cone Angle θ", `${thetaDeg}°`],
        ["Solid Angle Ω", `${fmt(omega / Math.PI, 2)} π sr`],
        ["Berry Phase γ_B", `${fmt(berry / Math.PI, 2)} π rad`, "var(--phys-svg-green)"],
        ["Chern Invariant", `C = ${chernMode} ∈ ℤ`, "var(--phys-svg-violet)"],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("Equator Loop (θ=90°)", () => { thetaDeg = 90; ctx.sfx.chime(); }, { primary: true }),
      ctx.btn("Toggle Chern (C=0 ↔ 1)", () => { chernMode = chernMode ? 0 : 1; ctx.sfx.pop(); }, { className: "phys-btn-violet" }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 7.5: Anderson Localization in Disordered Lattices
  function mountAndersonLocalization(ctx) {
    const svg = ctx.svg("1D quantum lattice showing Bloch extended waves vs Anderson localization", "0 0 640 400");
    ctx.stage.append(svg);

    let disorderW = 0.4; // 0 .. 4.5
    const N = 36;
    const seedNoise = Array.from({ length: N }, (_, i) => Math.sin(i * 12.9898) * 43758.5453 % 1);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const wToX = (w) => 120 + (w / 4.5) * 400;
    const wHandle = ctx.handle(handleLayer, wToX(disorderW), 344, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "W",
      pulse: true,
      attrs: { "aria-label": "Drag lattice disorder strength W" },
      onDrag: {
        onMove: (px) => {
          disorderW = clamp(Math.round(((px - 120) / 400) * 4.5 * 10) / 10, 0, 4.5);
          ctx.sfx.tone(240 + disorderW * 55, 0.04);
          render();
        },
      },
    });

    function computeState() {
      // Envelope centered near site 17 with localization length xi ~ 16 / (0.3 + W^2)
      const xi = 22 / (0.25 + disorderW * disorderW);
      const probs = [];
      let sum = 0;
      for (let i = 0; i < N; i++) {
        const d = Math.abs(i - 17);
        const env = Math.exp(-d / xi);
        const osc = Math.pow(Math.sin(((i + 1) * Math.PI) / (N + 1) * 5 + disorderW * seedNoise[i] * 2.2), 2);
        const p = env * (0.25 + 0.75 * osc);
        probs.push(p);
        sum += p;
      }
      const norm = probs.map((p) => p / Math.max(1e-9, sum));
      const ipr = norm.reduce((s, p) => s + p * p, 0);
      return { norm, xi, ipr };
    }

    function render() {
      layer.replaceChildren();
      const { norm, xi, ipr } = computeState();
      const x0 = 68;
      const x1 = 572;
      const baseY = 282;
      const maxP = Math.max(...norm, 0.06);

      ctx.shape(layer, "line", { x1: x0, y1: baseY, x2: x1, y2: baseY, stroke: "var(--phys-svg-ink)", "stroke-width": 2 });

      const barW = (x1 - x0) / N - 2;
      for (let i = 0; i < N; i++) {
        const bx = x0 + (i / N) * (x1 - x0);
        const bh = (norm[i] / maxP) * 185;
        ctx.shape(layer, "rect", {
          x: bx,
          y: baseY - bh,
          width: barW,
          height: Math.max(2, bh),
          rx: 3,
          fill: disorderW < 0.8 ? "var(--phys-svg-blue)" : disorderW < 2.2 ? "var(--phys-svg-violet)" : "var(--phys-svg-coral)",
        });
      }

      ctx.shape(layer, "line", { x1: 120, y1: 344, x2: 520, y2: 344, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 376, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Lattice Disorder W / t = ${fmt(disorderW, 1)}`);
      moveHandle(wHandle, wToX(disorderW), 344);

      const localized = disorderW >= 1.8;
      ctx.status(
        localized
          ? `Anderson Localized! Disorder traps |ψ(x)|² inside length ξ ≈ ${fmt(xi, 1)} sites (Insulator)!`
          : "Low disorder: Quantum waves spread across the whole crystal (Metallic Bloch states)!",
        localized ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Disorder W / t", fmt(disorderW, 1)],
        ["Localization Length ξ", xi > 40 ? "Extended (∞)" : `${fmt(xi, 1)} sites`, localized ? "var(--phys-svg-coral)" : "var(--phys-svg-blue)"],
        ["Participation (1/IPR)", `${fmt(1 / ipr, 1)} sites`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Clean Crystal (W=0)", () => { disorderW = 0; ctx.sfx.chime(); render(); }, { className: "phys-btn-sky" }),
      ctx.btn("Strong Disorder (W=3.8)", () => { disorderW = 3.8; ctx.sfx.boing(); render(); }, { className: "phys-btn-coral" }),
    ]);

    render();
  }

  // 7.6: Kardar-Parisi-Zhang Rough Surface Scaling (<canvas>)
  function mountKpzSurface(ctx) {
    const W = 640;
    const H = 400;
    const wrap = ctx.E("div", { class: "phys-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: W, height: H });
    const svg = ctx.svg("Ballistic KPZ rough interface deposition compared with Edwards-Wilkinson diffusion", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const cols = 128;
    let heights = new Float64Array(cols);
    let model = "kpz"; // kpz | ew | random
    let lambdaVal = 1.2; // 0.3 .. 2.0
    let steps = 0;
    let running = true;
    let rafId = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const g2d = canvas.getContext("2d");

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    function resetSurf() {
      heights.fill(0);
      steps = 0;
    }

    const lToX = (l) => 120 + ((l - 0.3) / 1.7) * 400;
    const lamHandle = ctx.handle(handleLayer, lToX(lambdaVal), 350, {
      color: "#0f6e56",
      r: 13,
      hitR: 26,
      label: "λ",
      pulse: true,
      attrs: { "aria-label": "Drag KPZ nonlinear lateral growth parameter lambda" },
      onDrag: {
        onMove: (px) => {
          lambdaVal = clamp(Math.round((0.3 + ((px - 120) / 400) * 1.7) * 10) / 10, 0.3, 2.0);
          ctx.sfx.tone(240 + lambdaVal * 90, 0.04);
        },
      },
    });

    function stepGrowth() {
      steps++;
      if (model === "random") {
        for (let k = 0; k < 24; k++) heights[Math.floor(Math.random() * cols)] += 1;
      } else if (model === "ew") {
        for (let k = 0; k < 28; k++) {
          const i = Math.floor(Math.random() * cols);
          const l = (i - 1 + cols) % cols;
          const r = (i + 1) % cols;
          const minSite = heights[l] < heights[i] ? (heights[l] < heights[r] ? l : r) : (heights[r] < heights[i] ? r : i);
          heights[minSite] += 1;
        }
      } else {
        // Ballistic deposition (KPZ universality class: lateral sticking!)
        const stickProb = clamp(lambdaVal / 2.0, 0.15, 1.0);
        for (let k = 0; k < 28; k++) {
          const i = Math.floor(Math.random() * cols);
          const l = (i - 1 + cols) % cols;
          const r = (i + 1) % cols;
          const nbMax = Math.max(heights[l], heights[r]);
          if (Math.random() < stickProb && nbMax > heights[i]) {
            heights[i] = nbMax;
          } else {
            heights[i] += 1;
          }
        }
      }
      // Re-center mean height smoothly to keep inside frame
      let mean = 0;
      for (let i = 0; i < cols; i++) mean += heights[i];
      mean /= cols;
      if (mean > 45) {
        for (let i = 0; i < cols; i++) heights[i] -= 1;
      }
    }

    function roughness() {
      let mean = 0;
      for (let i = 0; i < cols; i++) mean += heights[i];
      mean /= cols;
      let v = 0;
      for (let i = 0; i < cols; i++) v += (heights[i] - mean) * (heights[i] - mean);
      return Math.sqrt(v / cols);
    }

    function tick() {
      if (running) stepGrowth();
      const wVal = roughness();

      if (g2d) {
        g2d.clearRect(0, 0, W, H);
        const x0 = 72;
        const dx = 496 / cols;
        const baseY = 295;
        g2d.fillStyle = model === "kpz" ? "rgba(15, 110, 86, 0.45)" : model === "ew" ? "rgba(3, 105, 161, 0.45)" : "rgba(190, 18, 60, 0.45)";
        g2d.strokeStyle = model === "kpz" ? "#0f6e56" : model === "ew" ? "#0369a1" : "#be123c";
        g2d.lineWidth = 2.5;
        g2d.beginPath();
        g2d.moveTo(x0, baseY);
        for (let i = 0; i < cols; i++) {
          g2d.lineTo(x0 + i * dx, clamp(baseY - heights[i] * 3.8, 48, baseY));
        }
        g2d.lineTo(x0 + (cols - 1) * dx, baseY);
        g2d.closePath();
        g2d.fill();
        g2d.stroke();
      }

      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: 120, y1: 350, x2: 520, y2: 350, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 382, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `KPZ Nonlinearity λ = ${fmt(lambdaVal, 1)} · Roughness w = ${fmt(wVal, 2)}`);
      moveHandle(lamHandle, lToX(lambdaVal), 350);

      const betaStr = model === "kpz" ? "β = 1/3 (KPZ)" : model === "ew" ? "β = 1/4 (Diffusive)" : "β = 1/2 (Uncorrelated)";
      ctx.status(`Interface roughness w ~ t^β (${betaStr})! Notice lateral sticking builds correlated mountain ranges!`);
      addReadout(ctx, [
        ["Growth Class", betaStr],
        ["Roughness w", fmt(wVal, 2), "var(--phys-svg-green)"],
        ["Time Steps", String(steps)],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "kpz", label: "KPZ (β=1/3)" },
          { value: "ew", label: "EW (β=1/4)" },
          { value: "random", label: "Random (β=1/2)" },
        ],
        model,
        (v) => {
          model = v;
          resetSurf();
          ctx.sfx.pop();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("▶ Pause / Grow", () => { running = !running; ctx.sfx.pop(); }, { primary: true }),
      ctx.btn("↺ Flatten Surface", () => { resetSurf(); ctx.sfx.pop(); }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 7.7: AdS/CFT Holographic Boundary Intuition
  function mountAdsCft(ctx) {
    const svg = ctx.svg("Poincare disk AdS3 bulk geodesic measuring CFT boundary entanglement entropy", "0 0 640 400");
    ctx.stage.append(svg);

    let angle1 = -0.6;
    let angle2 = 0.6;
    const cx = 320;
    const cy = 200;
    const R = 148;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ptOnCircle = (a) => [cx + R * Math.cos(a), cy + R * Math.sin(a)];

    const h1 = ctx.handle(handleLayer, ...ptOnCircle(angle1), {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "A₁",
      pulse: true,
      attrs: { "aria-label": "Drag first boundary point A1 on CFT circle" },
      onDrag: {
        onMove: (px, py) => {
          angle1 = Math.atan2(py - cy, px - cx);
          ctx.sfx.tone(240 + Math.abs(angle2 - angle1) * 70, 0.04);
          render();
        },
      },
    });
    const h2 = ctx.handle(handleLayer, ...ptOnCircle(angle2), {
      color: "#be123c",
      r: 12,
      hitR: 25,
      label: "A₂",
      attrs: { "aria-label": "Drag second boundary point A2 on CFT circle" },
      onDrag: {
        onMove: (px, py) => {
          angle2 = Math.atan2(py - cy, px - cx);
          ctx.sfx.tone(240 + Math.abs(angle2 - angle1) * 70, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "circle", { cx, cy, r: R, fill: "var(--phys-svg-blue-soft)", stroke: "var(--phys-svg-blue)", "stroke-width": 3.5 });

      // Hyperbolic tessellation rings to evoke AdS bulk
      for (const frac of [0.35, 0.68]) {
        ctx.shape(layer, "circle", { cx, cy, r: R * frac, fill: "none", stroke: "var(--phys-svg-grid)", "stroke-width": 1.4, "stroke-dasharray": "4 4" });
      }

      const [x1, y1] = ptOnCircle(angle1);
      const [x2, y2] = ptOnCircle(angle2);
      let dAng = Math.abs(angle2 - angle1);
      if (dAng > Math.PI) dAng = 2 * Math.PI - dAng;
      dAng = Math.max(0.08, dAng);

      // Orthogonal circular arc in Poincare disk (geodesic)
      const midAng = Math.atan2(Math.sin(angle1) + Math.sin(angle2), Math.cos(angle1) + Math.cos(angle2));
      const cosHalf = Math.cos(dAng / 2);
      const sinHalf = Math.sin(dAng / 2);

      // Entanglement wedge highlight + RT geodesic
      if (Math.abs(dAng - Math.PI) < 0.06) {
        ctx.shape(layer, "line", { x1, y1, x2, y2, stroke: "var(--phys-svg-green)", "stroke-width": 4 });
      } else {
        const arcR = R * Math.tan(dAng / 2);
        const sweep = ((angle2 - angle1 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI > 0 ? 0 : 1;
        ctx.shape(layer, "path", {
          d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${arcR.toFixed(1)} ${arcR.toFixed(1)} 0 0 ${sweep} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
          fill: "none",
          stroke: "var(--phys-svg-green)",
          "stroke-width": 4,
        });
      }

      // Highlight boundary arc A
      const largeArc = 0;
      const bSweep = ((angle2 - angle1 + 3 * Math.PI) % (2 * Math.PI)) - Math.PI > 0 ? 1 : 0;
      ctx.shape(layer, "path", {
        d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${R} ${R} 0 ${largeArc} ${bSweep} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
        fill: "none",
        stroke: "var(--phys-svg-amber)",
        "stroke-width": 7,
        "stroke-linecap": "round",
      });

      const depth = clamp(1 - Math.abs(safeDiv(1 - sinHalf, cosHalf, 0)), 0, 1);
      const sEnt = Math.log(Math.max(1.05, 10 * sinHalf));

      moveHandle(h1, x1, y1);
      moveHandle(h2, x2, y2);

      ctx.status(`Wider CFT boundary region Δθ=${Math.round((dAng * 180) / Math.PI)}° probes deeper into the AdS bulk!`);
      addReadout(ctx, [
        ["Boundary Arc Δθ", `${Math.round((dAng * 180) / Math.PI)}°`, "var(--phys-svg-amber)"],
        ["RT Geodesic Depth", `${Math.round(depth * 100)}% to Center`, "var(--phys-svg-green)"],
        ["Entanglement S_A", `${fmt(sEnt, 2)} (c/3)`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Small Arc (30°)", () => { angle1 = -0.26; angle2 = 0.26; ctx.sfx.pop(); render(); }, { className: "phys-btn-sky" }),
      ctx.btn("Half Disk (180°)", () => { angle1 = -Math.PI / 2; angle2 = Math.PI / 2; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 7.8: Gravitational Wave Quadrupole Strain Chirp
  function mountGwChirp(ctx) {
    const svg = ctx.svg("Binary black hole inspiral gravitational wave chirp strain h(t)", "0 0 640 400");
    ctx.stage.append(svg);

    let chirpMass = 30; // 12 .. 60 solar masses
    let cursorU = 0.72; // 0.1 .. 0.95

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const mToX = (m) => 120 + ((m - 12) / 48) * 400;
    const massHandle = ctx.handle(handleLayer, mToX(chirpMass), 344, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "M_c",
      pulse: true,
      attrs: { "aria-label": "Drag binary chirp mass Mc" },
      onDrag: {
        onMove: (px) => {
          chirpMass = clamp(Math.round(12 + ((px - 120) / 400) * 48), 12, 60);
          ctx.sfx.tone(200 + chirpMass * 4, 0.04);
          render();
        },
      },
    });

    const timeHandle = ctx.handle(handleLayer, 76 + cursorU * 488, 175, {
      color: "#be123c",
      r: 12,
      hitR: 25,
      label: "t",
      attrs: { "aria-label": "Scrub time along gravitational wave chirp" },
      onDrag: {
        onMove: (px) => {
          cursorU = clamp((px - 76) / 488, 0.1, 0.95);
          render();
        },
      },
    });

    function strainAt(u) {
      const uMerge = 0.8;
      const scaleF = Math.sqrt(30 / chirpMass);
      if (u <= uMerge) {
        const tau = Math.max(0.02, uMerge - u);
        const amp = 0.22 * Math.pow(0.18 / tau, 0.28) * Math.pow(chirpMass / 30, 0.25);
        const phase = -28 * scaleF * Math.pow(tau, 0.625);
        return clamp(amp, 0, 1.0) * Math.cos(phase);
      }
      const dt = u - uMerge;
      return Math.exp(-dt * 22) * Math.cos(dt * 120 * scaleF);
    }

    function render() {
      layer.replaceChildren();
      const x0 = 76;
      const x1 = 564;
      const cy = 175;

      ctx.shape(layer, "line", { x1: x0, y1: cy, x2: x1, y2: cy, stroke: "var(--phys-svg-grid)", "stroke-width": 1.6 });
      const mergeX = x0 + 0.8 * (x1 - x0);
      ctx.shape(layer, "line", { x1: mergeX, y1: 68, x2: mergeX, y2: 282, stroke: "var(--phys-svg-coral)", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "text", { x: mergeX, y: 58, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-coral)" }, "Merger!");

      const pts = [];
      for (let i = 0; i <= 180; i++) {
        const u = i / 180;
        pts.push([x0 + u * (x1 - x0), cy - strainAt(u) * 86]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 2.8 });

      const cx = x0 + cursorU * (x1 - x0);
      const curH = strainAt(cursorU);
      ctx.shape(layer, "line", { x1: cx, y1: 78, x2: cx, y2: 272, stroke: "var(--phys-svg-coral)", "stroke-width": 1.8 });

      ctx.shape(layer, "line", { x1: 120, y1: 344, x2: 520, y2: 344, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 376, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Chirp Mass M_c = ${chirpMass} M☉ · Peak Ringdown f ~ ${Math.round(11000 / chirpMass)} Hz`);

      moveHandle(massHandle, mToX(chirpMass), 344);
      moveHandle(timeHandle, cx, cy - curH * 86);

      ctx.status("As orbiting black holes spiral closer, frequency and amplitude chirp rapidly until ringdown!");
      addReadout(ctx, [
        ["Chirp Mass M_c", `${chirpMass} M☉`, "var(--phys-svg-violet)"],
        ["Merger Freq", `~${Math.round(11000 / chirpMass)} Hz`, "var(--phys-svg-blue)"],
        ["Strain h(t) / h_peak", fmt(curH, 2), "var(--phys-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Light NS Binary (12 M☉)", () => { chirpMass = 12; ctx.sfx.chime(); render(); }, { className: "phys-btn-sky" }),
      ctx.btn("GW150914 (28 M☉)", () => { chirpMass = 28; ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Heavy BH (58 M☉)", () => { chirpMass = 58; ctx.sfx.boing(); render(); }, { className: "phys-btn-violet" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "yang-mills-aharonov-bohm",
      tier: "phd",
      icon: "🌀",
      title: "Yang-Mills & Aharonov-Bohm Phase",
      prompt: "Dial hidden solenoid flux Φ_B inside a field-free shield and shift electron interference fringes!",
      speech: {
        en: "Turn up the hidden magnetic flux inside the shielded solenoid and watch electron fringes shift with zero force!",
        fr: "Fais varier le flux magnétique caché dans le solénoïde pour décaler les franges d’interférence sans force !",
        zh: "调节屏蔽螺线管内部的磁通量，看电子即使经过零磁场区域，干涉条纹仍会发生相位移动！",
        yue: "調節屏蔽螺線管入面嘅磁通量，睇電子就算經過零磁場區域，干涉條紋照樣會移位！",
      },
      biggerIdea: {
        summary: "Even though magnetic field B = 0 everywhere outside the shielded solenoid, the gauge vector potential A cannot vanish around the loop! Electrons sense the topological U(1) holonomy exp(i q/ℏ ∮ A·dl).",
        formula: "Δφ = (q / ℏ) ∮ A · dl = 2π Φ_B / Φ₀ · Φ₀ = h / e",
        note: "This proved gauge connections (like Yang-Mills A_μ) are physically deeper than field strengths F_μν!",
      },
      mount: (ctx) => mountAharonovBohm(wrapCtx(ctx)),
    },
    {
      id: "einstein-geodesic-curvature",
      tier: "phd",
      icon: "🕳️",
      title: "Einstein Geodesic Deviation",
      prompt: "Drag neighboring test particles near a mass to watch tidal Riemann curvature stretch and squeeze!",
      speech: {
        en: "Move the free-falling particle ring closer to the massive star to feel tidal Riemann curvature stretch it!",
        fr: "Rapproche l’anneau de particules de l’astre massif pour voir la courbure de Riemann l’étirer par effet de marée !",
        zh: "把自由落体粒子环拖近大质量天体，观察黎曼曲率张量引起的潮汐拉伸与挤压！",
        yue: "將自由落體粒子環拖近大質量天體，觀察黎曼曲率張量引起嘅潮汐拉伸同擠壓！",
      },
      biggerIdea: {
        summary: "A single falling observer feels weightless, yet nearby geodesics drift apart or converge according to the Riemann curvature tensor! In vacuum (R_μν = 0), radial stretching is exactly balanced by transverse squeezing.",
        formula: "D²ξ^μ / dτ² = R^μ_{νρσ} u^ν u^ρ ξ^σ · Tidal strain ∝ G M / r³",
        note: "That tidal stretching near compact objects is famously nicknamed spaghettification!",
      },
      mount: (ctx) => mountGeodesicCurvature(wrapCtx(ctx)),
    },
    {
      id: "hawking-radiation-horizon",
      tier: "phd",
      icon: "🌡️",
      title: "Hawking Radiation & Horizon T_H",
      prompt: "Shrink black hole mass M to watch horizon temperature T_H ∝ 1/M soar and evaporation speed up!",
      speech: {
        en: "Shrink the black hole mass and watch its event horizon heat up and glow brighter with Hawking radiation!",
        fr: "Réduis la masse du trou noir pour voir son horizon chauffer et rayonner plus intensément par effet Hawking !",
        zh: "缩小黑洞质量，看视界霍金温度反比飙升、辐射蒸发急剧加快！",
        yue: "縮細黑洞質量，睇視界霍金溫度反比飆升、輻射蒸發急劇加快！",
      },
      biggerIdea: {
        summary: "Combining quantum fields with curved horizon geometry reveals black holes aren't purely black: they emit a thermal spectrum at Hawking temperature T_H ∝ 1/M, giving them negative heat capacity!",
        formula: "T_H = ℏ c³ / (8π G M k_B) · S_BH = k_B A / (4 l_P²)",
        note: "Because T_H ∝ 1/M, stellar black holes are colder than cosmic microwaves, while tiny holes explode!",
      },
      mount: (ctx) => mountHawkingRadiation(wrapCtx(ctx)),
    },
    {
      id: "berry-phase-chern",
      tier: "phd",
      icon: "🍩",
      title: "Topological Berry Phase & Chern",
      prompt: "Drag a closed loop on the Bloch sphere—geometric phase equals half the enclosed solid angle Ω!",
      speech: {
        en: "Tilt the parameter loop on the Bloch sphere and see how geometric Berry phase tracks the enclosed solid angle!",
        fr: "Incline la boucle sur la sphère de Bloch et observe la phase géométrique de Berry liée à l’angle solide !",
        zh: "改变布洛赫球面上的绝热回路张角，看贝里几何相位恰好等于所围立体角的一半！",
        yue: "改變布洛赫球面上嘅絕熱迴路張角，睇貝里幾何相位啱啱等於所圍立體角嘅一半！",
      },
      biggerIdea: {
        summary: "When a quantum Hamiltonian slowly tours a closed parameter loop, the eigenstate picks up an extra geometric Berry phase γ_B depending purely on the curvature flux enclosed. Integrating Berry curvature across a Brillouin torus yields an integer Chern number C!",
        formula: "γ_B = −½ Ω · Chern C = (1 / 2π) ∬_BZ F(k) d²k ∈ ℤ",
        note: "Non-zero Chern numbers protect chiral edge currents in quantum Hall insulators against disorder.",
      },
      mount: (ctx) => mountBerryChern(wrapCtx(ctx)),
    },
    {
      id: "anderson-localization-disorder",
      tier: "phd",
      icon: "🧱",
      title: "Anderson Localization in Disorder",
      prompt: "Increase lattice disorder W to watch extended Bloch waves freeze into exponential localization!",
      speech: {
        en: "Add random disorder to the crystal lattice and watch conducting electron waves freeze into trapped spikes!",
        fr: "Ajoute du désordre au réseau cristallin pour voir les ondes de Bloch se figer par localisation d’Anderson !",
        zh: "增大晶格无序度，看原本铺满整块晶体的电子波函数坍缩成指数局域化尖峰！",
        yue: "增大晶格無序度，睇原本鋪滿成塊晶體嘅電子波函數坍縮成指數局域化尖峰！",
      },
      biggerIdea: {
        summary: "In a clean crystal, electrons glide forever as Bloch waves. Add random site energies (disorder W) and destructive interference from multiple scattering traps every wave into an exponential tail ψ ~ e^{−|x|/ξ}!",
        formula: "H = −t Σ (|i⟩⟨i+1| + h.c.) + Σ εᵢ |i⟩⟨i|,  εᵢ ∈ [−W/2, W/2]",
        note: "In 1D and 2D, even arbitrarily weak uncorrelated disorder localizes all states!",
      },
      mount: (ctx) => mountAndersonLocalization(wrapCtx(ctx)),
    },
    {
      id: "kpz-surface-scaling",
      tier: "phd",
      icon: "📈",
      title: "KPZ Rough Surface Growth",
      prompt: "Watch ballistic particle rain grow rough interfaces with universal roughness w ~ t^{1/3}!",
      speech: {
        en: "Compare ballistic KPZ growth against diffusive and random rain to see universal interface scaling!",
        fr: "Compare la croissance balistique KPZ au dépôt aléatoire pour observer l’exposant universel un tiers !",
        zh: "对比弹道粘附KPZ生长、扩散生长和随机堆积，观察粗糙度随时间的三分之一次方标度律！",
        yue: "對比彈道黏附KPZ生長、擴散生長同隨機堆積，觀察粗糙度隨時間嘅三分之一次方標度律！",
      },
      biggerIdea: {
        summary: "Growing interfaces—from burning paper fronts to bacterial colonies—belong to the Kardar-Parisi-Zhang (KPZ) universality class! Nonlinear slope-dependent growth (λ/2)(∇h)² gives universal growth exponent β = 1/3.",
        formula: "∂_t h = ν ∇²h + (λ/2)(∇h)² + η(x,t) · Roughness w ~ t^{1/3}",
        note: "KPZ fluctuations connect statistical physics directly to Tracy-Widom random matrix distributions!",
      },
      mount: (ctx) => mountKpzSurface(wrapCtx(ctx)),
    },
    {
      id: "ads-cft-holography",
      tier: "phd",
      icon: "🌐",
      title: "AdS/CFT Holographic Boundary",
      prompt: "Drag the boundary interval A on the Poincaré disk and watch the Ryu-Takayanagi bulk geodesic!",
      speech: {
        en: "Drag the boundary endpoints along the circle and watch the minimal bulk geodesic measure entanglement entropy!",
        fr: "Déplace les bornes sur le cercle frontière et observe la géodésique minimale mesurer l’intrication !",
        zh: "拖动边界圆周上的区间端点，看反德西特体时空中的极小测地线怎样给出量子纠缠熵！",
        yue: "拖動邊界圓周上嘅區間端點，睇反德西特體時空中嘅極小測地線點樣計出量子糾纏熵！",
      },
      biggerIdea: {
        summary: "Holographic duality maps a quantum field theory on the boundary circle (CFT) to curved gravity inside the disk (AdS). The Ryu-Takayanagi formula turns boundary quantum entanglement S_A into pure bulk geodesic length!",
        formula: "S_A = Length(γ_A) / (4 G_N) = (c / 3) ln((L / πε) sin(Δθ / 2))",
        note: "Wider boundary intervals probe deeper toward the interior of holographic spacetime!",
      },
      mount: (ctx) => mountAdsCft(wrapCtx(ctx)),
    },
    {
      id: "gravitational-wave-chirp",
      tier: "phd",
      icon: "〰️",
      title: "Gravitational Wave Chirp h(t)",
      prompt: "Dial black hole chirp mass M_c and scrub merger time to inspect strain chirp & ringdown!",
      speech: {
        en: "Change the merging black hole chirp mass and scrub time through the inspiral chirp and ringdown!",
        fr: "Modifie la masse de chirp des trous noirs et explore l’onde gravitationnelle jusqu’à la fusion !",
        zh: "调节双黑洞啁啾质量并拖动时间轴，观察引力波频率和振幅在并合瞬间急速攀升并衰减！",
        yue: "調節雙黑洞啁啾質量再拖動時間軸，觀察引力波頻率同振幅喺並合瞬間急升再衰減！",
      },
      biggerIdea: {
        summary: "As orbiting black holes radiate gravitational quadrupole energy, their orbit shrinks, spinning faster and louder in a rising 'chirp' governed by chirp mass M_c = (m₁m₂)^{3/5}/(m₁+m₂)^{1/5} before settling via damped ringdown!",
        formula: "ḟ = (96/5) π^{8/3} (G M_c / c³)^{5/3} f^{11/3}",
        note: "LIGO measured h ~ 10⁻²¹ from GW150914 by matching this exact chirp waveform!",
      },
      mount: (ctx) => mountGwChirp(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("physics", "u7-phd-frontiers", chapters);
})();
