/* Unit 8 (Extra Material, Ages 3–6 to PhD): Space, Fusion, Interferometry & Quantum Limits (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyPhysKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout } = K;

  // 8.1 (3-6 Extra): James Webb L2 Lagrange Point Halo
  function mountJwstL2(ctx) {
    const svg = ctx.svg("James Webb telescope balanced at Sun-Earth L2 point", "0 0 640 400");
    ctx.stage.append(svg);

    let distOffset = 0.0; // -1.0 .. +1.0 (0 = exact L2 sweet spot!)
    const sunX = 110;
    const earthX = 335;
    const l2X = 435;
    const cy = 200;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const jwstHandle = ctx.handle(handleLayer, l2X + distOffset * 90, cy, {
      color: "#b45309",
      r: 14,
      hitR: 26,
      label: "🛰️",
      pulse: true,
      attrs: { "aria-label": "Drag Webb telescope along Sun-Earth line to find L2 balance" },
      onDrag: {
        onMove: (px) => {
          distOffset = clamp(Math.round(((px - l2X) / 90) * 20) / 20, -0.95, 1.15);
          if (Math.abs(distOffset) < 0.08) {
            distOffset = 0;
            ctx.sfx.win();
          } else {
            ctx.sfx.tone(240 + (1 - Math.abs(distOffset)) * 160, 0.04);
          }
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: sunX, y1: cy, x2: 575, y2: cy, stroke: "var(--phys-svg-grid)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      // L2 target ring
      ctx.shape(layer, "circle", { cx: l2X, cy, r: 26, fill: "var(--phys-svg-green-soft)", stroke: "var(--phys-svg-green)", "stroke-width": 2, "stroke-dasharray": "4 4" });
      ctx.shape(layer, "text", { x: l2X, y: cy - 34, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-green)" }, "L2 Sweet Spot");

      // Sun & Earth
      ctx.shape(layer, "circle", { cx: sunX, cy, r: 40, fill: "#f59e0b", stroke: "#b45309", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: sunX, y: cy + 58, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, "Sun");

      ctx.shape(layer, "circle", { cx: earthX, cy, r: 20, fill: "var(--phys-svg-blue)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: earthX, y: cy + 40, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-blue)" }, "Earth (1 yr)");

      const wx = l2X + distOffset * 90;
      // Gravity pull left vs centrifugal push right
      const netDrift = distOffset * 42;
      if (Math.abs(distOffset) < 0.08) {
        callout(ctx, layer, 320, 74, "BALANCED! Gravity + Spin match Earth's 1-year orbit!", { color: "var(--phys-svg-green)", fontSize: 13 });
      } else {
        drawArrow(ctx, layer, wx, cy - 34, wx + (netDrift > 0 ? 46 : -46), cy - 34, "var(--phys-svg-coral)", { width: 4 });
        ctx.shape(layer, "text", { x: wx, y: cy - 48, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-coral)" }, netDrift > 0 ? "Too slow (drifts away)" : "Too fast (falls in)");
      }

      moveHandle(jwstHandle, wx, cy, Math.abs(distOffset) < 0.08 ? "#0f6e56" : "#b45309");

      const balanced = Math.abs(distOffset) < 0.08;
      ctx.status(balanced ? "🌟 Parked at L2! Webb stays tucked in Earth's shadow 1.5 million km out!" : "Slide Webb into the green L2 circle where Sun + Earth gravity matches Earth's spin!", balanced ? "good" : "");
      addReadout(ctx, [
        ["Offset from L2", `${Math.round(distOffset * 500)}k km`],
        ["Orbit Period", balanced ? "365.25 days (Synced!)" : `${Math.round(365 + distOffset * 38)} days`, balanced ? "var(--phys-svg-green)" : "var(--phys-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎯 Park at L2", () => { distOffset = 0; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Test Too Far", () => { distOffset = 0.7; ctx.sfx.pop(); render(); }, { className: "phys-btn-amber" }),
    ]);

    render();
  }

  // 8.2 (7-12 Extra): Tokamak Magnetic Plasma Bottle
  function mountTokamakBottle(ctx) {
    const svg = ctx.svg("Tokamak magnetic field twist confining hot fusion plasma inside a ring", "0 0 640 400");
    ctx.stage.append(svg);

    let twistQ = 3.0; // safety factor q in [1.0 .. 5.0]
    let phase = 0;
    let rafId = null;

    const cx = 320;
    const cy = 185;
    const R = 110;
    const r = 42;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const qToX = (q) => 120 + ((q - 1.0) / 4.0) * 400;
    const qHandle = ctx.handle(handleLayer, qToX(twistQ), 344, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "B_p",
      pulse: true,
      attrs: { "aria-label": "Drag poloidal twist factor q" },
      onDrag: {
        onMove: (px) => {
          twistQ = clamp(Math.round((1.0 + ((px - 120) / 400) * 4.0) * 10) / 10, 1.0, 5.0);
          ctx.sfx.tone(220 + twistQ * 55, 0.04);
        },
      },
    });

    function tick() {
      phase = (phase + 0.04) % (Math.PI * 2);
      layer.replaceChildren();

      // Donut chamber outer & inner walls
      ctx.shape(layer, "circle", { cx, cy, r: R + r, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-ink)", "stroke-width": 3 });
      ctx.shape(layer, "circle", { cx, cy, r: R - r, fill: "var(--phys-svg-panel-alt)", stroke: "var(--phys-svg-ink)", "stroke-width": 3 });
      // Hot plasma ring
      ctx.shape(layer, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--phys-svg-coral-soft)", "stroke-width": r * 1.45 });

      // Helical magnetic field line projected onto 2D torus
      const pts = [];
      const confined = twistQ >= 2.0 && twistQ <= 4.2;
      const amp = confined ? r * 0.65 : r * 0.92;
      for (let i = 0; i <= 140; i++) {
        const phi = (i / 140) * Math.PI * 2;
        const rad = R + amp * Math.cos(twistQ * phi + phase);
        pts.push([cx + rad * Math.cos(phi), cy + rad * Math.sin(phi)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: confined ? "var(--phys-svg-violet)" : "var(--phys-svg-coral)", "stroke-width": 3 });

      // Plasma ions riding the helical line
      for (let k = 0; k < 5; k++) {
        const phi = (phase * 0.5 + (k * Math.PI * 2) / 5) % (Math.PI * 2);
        const rad = R + amp * Math.cos(twistQ * phi + phase);
        ctx.shape(layer, "circle", { cx: cx + rad * Math.cos(phi), cy: cy + rad * Math.sin(phi), r: 5.5, fill: "var(--phys-svg-amber)" });
      }

      ctx.shape(layer, "line", { x1: 120, y1: 344, x2: 520, y2: 344, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 376, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Magnetic Safety Twist q = ${fmt(twistQ, 1)}`);
      moveHandle(qHandle, qToX(twistQ), 344);

      ctx.status(confined ? `Stable magnetic bottle (q = ${fmt(twistQ, 1)})! Twisted field keeps plasma off the walls!` : "Unstable twist! Keep q between 2.0 and 4.2 so plasma stays centered!", confined ? "good" : "warn");
      addReadout(ctx, [
        ["Safety Twist q", fmt(twistQ, 1), confined ? "var(--phys-svg-violet)" : "var(--phys-svg-coral)"],
        ["Plasma Status", confined ? "Confined (Stable)" : "Wall Scrape Risk", confined ? "var(--phys-svg-green)" : "var(--phys-svg-coral)"],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("Sweet Twist (q=3.0)", () => { twistQ = 3.0; ctx.sfx.win(); }, { primary: true }),
      ctx.btn("Low Twist (q=1.2)", () => { twistQ = 1.2; ctx.sfx.boing(); }, { className: "phys-btn-coral" }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 8.3 (HS Extra): LIGO Michelson Interferometer Arms
  function mountLigoInterferometer(ctx) {
    const svg = ctx.svg("LIGO laser interferometer with perpendicular arms measuring gravitational wave strain", "0 0 640 400");
    ctx.stage.append(svg);

    let strainPhase = 0.0; // deltaL / (lambda/2) in [0 .. 1.0]
    const bsX = 240;
    const bsY = 230;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const sToX = (s) => bsX + 130 + s * 95;
    const armHandle = ctx.handle(handleLayer, sToX(strainPhase), bsY, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "ΔL",
      pulse: true,
      attrs: { "aria-label": "Drag X-arm mirror to simulate gravitational wave stretch" },
      onDrag: {
        onMove: (px) => {
          strainPhase = clamp(Math.round(((px - (bsX + 130)) / 95) * 20) / 20, 0, 1.0);
          ctx.sfx.tone(240 + strainPhase * 220, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const xMirX = sToX(strainPhase);
      const yMirY = bsY - 145 + strainPhase * 30; // quadrupole anti-phase!

      // Laser source (left), Dark Port Detector (bottom)
      ctx.shape(layer, "rect", { x: 64, y: bsY - 16, width: 64, height: 32, rx: 8, fill: "var(--phys-svg-coral)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 96, y: bsY + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, "Laser");

      const bright = Math.pow(Math.sin(Math.PI * strainPhase), 2);
      ctx.shape(layer, "circle", { cx: bsX, cy: 332, r: 24, fill: `rgba(250, 204, 21, ${(0.08 + bright * 0.92).toFixed(2)})`, stroke: "var(--phys-svg-amber)", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: bsX + 42, y: 337, "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Port: ${Math.round(bright * 100)}%`);

      // Laser beams
      ctx.shape(layer, "line", { x1: 128, y1: bsY, x2: xMirX, y2: bsY, stroke: "var(--phys-svg-coral)", "stroke-width": 4 });
      ctx.shape(layer, "line", { x1: bsX, y1: bsY, x2: bsX, y2: yMirY, stroke: "var(--phys-svg-coral)", "stroke-width": 4 });
      ctx.shape(layer, "line", { x1: bsX, y1: bsY, x2: bsX, y2: 308, stroke: "var(--phys-svg-coral)", "stroke-width": 3, opacity: clamp(0.15 + bright * 0.85, 0.15, 1) });

      // Beam splitter 45 deg
      ctx.shape(layer, "line", { x1: bsX - 20, y1: bsY + 20, x2: bsX + 20, y2: bsY - 20, stroke: "var(--phys-svg-blue)", "stroke-width": 5 });
      // Mirrors
      ctx.shape(layer, "rect", { x: bsX - 24, y: yMirY - 8, width: 48, height: 10, rx: 3, fill: "var(--phys-svg-blue)" });
      ctx.shape(layer, "rect", { x: xMirX - 5, y: bsY - 24, width: 10, height: 48, rx: 3, fill: "var(--phys-svg-blue)" });

      moveHandle(armHandle, xMirX, bsY);

      ctx.status(bright < 0.05 ? "Dark fringe! Opposite arm phases cancel perfectly until a wave stretches space!" : `Mirror shifted ${fmt(strainPhase * 0.5, 2)} λ → Interference leaks ${Math.round(bright * 100)}% light to detector!`);
      addReadout(ctx, [
        ["Arm Stretch ΔL", `${fmt(strainPhase * 0.5, 2)} λ`, "var(--phys-svg-coral)"],
        ["Phase Diff Δφ", `${Math.round(strainPhase * 180)}°`],
        ["Detector Signal", `${Math.round(bright * 100)}%`, bright > 0.5 ? "var(--phys-svg-amber)" : "var(--phys-svg-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Locked Dark (ΔL=0)", () => { strainPhase = 0; ctx.sfx.pop(); render(); }, { className: "phys-btn-sky" }),
      ctx.btn("Wave Peak (ΔL=0.25λ)", () => { strainPhase = 0.5; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 8.4 (HS Challenge Lab): Slingshot Gravity-Assist Orbital Boost
  function mountGravityAssist(ctx) {
    const svg = ctx.svg("Spacecraft slingshot behind moving Jupiter to gain orbital boost", "0 0 640 400");
    ctx.stage.append(svg);

    let aimY = 230; // 110 .. 290 (above = ahead/brake, below = behind/boost!)
    const jupX = 330;
    const jupY = 200;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const aimHandle = ctx.handle(handleLayer, 96, aimY, {
      color: "#0f6e56",
      r: 13,
      hitR: 26,
      label: "🚀",
      pulse: true,
      attrs: { "aria-label": "Drag probe incoming aim height behind or ahead of Jupiter" },
      onDrag: {
        onMove: (_, py) => {
          aimY = clamp(Math.round(py), 105, 295);
          if (Math.abs(aimY - jupY) < 16) aimY = aimY < jupY ? jupY - 16 : jupY + 16;
          ctx.sfx.tone(240 + (aimY - 100) * 1.1, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      // Jupiter moving upward (+V_planet arrow)
      ctx.shape(layer, "circle", { cx: jupX, cy: jupY, r: 28, fill: "#d97706", stroke: "#78350f", "stroke-width": 2.5 });
      drawArrow(ctx, layer, jupX, jupY - 34, jupX, jupY - 82, "var(--phys-svg-amber)", { width: 4 });
      ctx.shape(layer, "text", { x: jupX + 12, y: jupY - 62, "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-amber)" }, "V_Jupiter ↑");

      // Hyperbolic pass-by deflection
      const signedB = (aimY - jupY) / 36; // + below (trailing!), - above (leading!)
      const turnAng = clamp(1.75 / (Math.abs(signedB) + 0.55), 0.25, 1.45) * (signedB > 0 ? -1 : 1);
      // Incoming probe moves +x at v_in = 10 km/s; trailing pass (signedB > 0) bends upward (-y) WITH Jupiter!
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const px = 96 + u * 450;
        const rel = (px - jupX) / 90;
        const bend = rel > 0 ? Math.tan(turnAng * 0.72) * (px - jupX) : 0;
        pts.push([clamp(px, 60, 586), clamp(aimY + bend, 40, 360)]);
      }

      const boost = -12 * Math.sin(turnAng) * (signedB > 0 ? 1 : -1) * (signedB > 0 ? -1 : 1);
      // Trailing pass (aimY > jupY => signedB > 0 => turnAng < 0 => bends upward WITH Jupiter => +speed!)
      const dv = signedB > 0 ? 13 * Math.sin(Math.abs(turnAng)) : -13 * Math.sin(Math.abs(turnAng));
      const vIn = 10.0;
      const vOut = Math.max(2.0, vIn + dv);
      const won = dv >= 8.0;

      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: won ? "var(--phys-svg-green)" : dv > 0 ? "var(--phys-svg-blue)" : "var(--phys-svg-coral)", "stroke-width": 4 });
      moveHandle(aimHandle, 96, aimY, won ? "#0f6e56" : "#be123c");

      ctx.status(
        won
          ? `🏆 Challenge Solved! Passing behind Jupiter boosts probe speed by +${fmt(dv, 1)} km/s!`
          : dv > 0
          ? `Good boost (+${fmt(dv, 1)} km/s) — pass slightly closer behind Jupiter for Δv ≥ +8.0 km/s!`
          : "Passing ahead brakes the probe! Drag 🚀 BELOW Jupiter to steal orbital speed!",
        won ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Approach Side", signedB > 0 ? "Trailing (Boost!)" : "Leading (Brake!)"],
        ["Speed Gain Δv", `${dv >= 0 ? "+" : ""}${fmt(dv, 1)} km/s`, won ? "var(--phys-svg-green)" : "var(--phys-svg-coral)"],
        ["Final Speed v_out", `${fmt(vOut, 1)} km/s`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎯 Optimal Boost Pass", () => { aimY = 232; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Test Gravity Brake", () => { aimY = 158; ctx.sfx.boing(); render(); }, { className: "phys-btn-coral" }),
    ]);

    render();
  }

  // 8.5 (UG Extra): Acoustic Levitation Standing Nodes
  function mountAcousticLevitation(ctx) {
    const svg = ctx.svg("Ultrasonic standing wave trapping lightweight beads at quiet pressure nodes", "0 0 640 400");
    ctx.stage.append(svg);

    let cavityH = 2.0; // in wavelengths (1.0 .. 3.0)
    let phase = 0;
    let rafId = null;

    const botY = 330;
    const pxPerLam = 84;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const topY = () => botY - cavityH * pxPerLam;
    const hHandle = ctx.handle(handleLayer, 320, topY(), {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "↕",
      pulse: true,
      attrs: { "aria-label": "Drag top acoustic reflector height" },
      onDrag: {
        onMove: (_, py) => {
          cavityH = clamp(Math.round(((botY - py) / pxPerLam) * 20) / 20, 1.0, 3.0);
          ctx.sfx.tone(260 + (3.2 - cavityH) * 90, 0.04);
        },
      },
    });

    function tick() {
      phase += 0.16;
      layer.replaceChildren();

      const ty = topY();
      const tuned = Math.abs((cavityH * 2) - Math.round(cavityH * 2)) < 0.09;
      const resonantAmp = tuned ? 1.0 : 0.35;

      // Bottom transducer & top reflector
      ctx.shape(layer, "rect", { x: 180, y: botY, width: 280, height: 20, rx: 6, fill: "var(--phys-svg-blue)" });
      ctx.shape(layer, "rect", { x: 180, y: ty - 16, width: 280, height: 16, rx: 5, fill: "var(--phys-svg-ink)" });

      // Standing pressure wave p(z) = cos(2*pi*z/lam) along center column
      const pts = [];
      const steps = 60;
      for (let i = 0; i <= steps; i++) {
        const zLam = (i / steps) * cavityH;
        const py = botY - zLam * pxPerLam;
        const pVal = Math.cos(2 * Math.PI * zLam) * Math.cos(phase) * resonantAmp;
        pts.push([320 + pVal * 72, py]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: tuned ? "var(--phys-svg-green)" : "var(--phys-svg-muted)", "stroke-width": 3 });

      // Beads trapped at pressure nodes z = (2m + 1)/4 * lam
      let nodeCount = 0;
      for (let m = 0; m < 8; m++) {
        const zNode = (2 * m + 1) * 0.25;
        if (zNode < cavityH - 0.08) {
          nodeCount++;
          const ny = botY - zNode * pxPerLam;
          ctx.shape(layer, "circle", { cx: 320, cy: ny, r: tuned ? 8 : 5, fill: tuned ? "var(--phys-svg-amber)" : "var(--phys-svg-coral)", stroke: "var(--phys-svg-ink)", "stroke-width": 1.6 });
        }
      }

      moveHandle(hHandle, 320, ty);

      ctx.status(tuned ? `Resonance! ${nodeCount} quiet pressure nodes levitate beads in mid-air!` : "Tune cavity height to a half-wavelength multiple (e.g., 1.5λ, 2.0λ, 2.5λ) for strong levitation!", tuned ? "good" : "warn");
      addReadout(ctx, [
        ["Cavity Height H", `${fmt(cavityH, 2)} λ`],
        ["Resonance Match", tuned ? "Locked (Strong!)" : "Detuned (Weak)", tuned ? "var(--phys-svg-green)" : "var(--phys-svg-coral)"],
        ["Floating Nodes", String(nodeCount)],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("Resonate (2.0 λ)", () => { cavityH = 2.0; ctx.sfx.win(); }, { primary: true }),
      ctx.btn("Resonate (2.5 λ)", () => { cavityH = 2.5; ctx.sfx.chime(); }, { className: "phys-btn-sky" }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 8.6 (UG Extra): Solar Sail Radiation Pressure
  function mountSolarSail(ctx) {
    const svg = ctx.svg("Reflective solar sail bouncing sunlight photons to create thrust", "0 0 640 400");
    ctx.stage.append(svg);

    let alphaDeg = 28; // -55 .. +55 deg
    const cx = 330;
    const cy = 200;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hPos = () => {
      const a = (alphaDeg * Math.PI) / 180;
      return [cx - 88 * Math.sin(a), cy - 88 * Math.cos(a)];
    };

    const sailHandle = ctx.handle(handleLayer, ...hPos(), {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag solar sail tilt angle alpha" },
      onDrag: {
        onMove: (px, py) => {
          alphaDeg = clamp(Math.round((Math.atan2(cx - px, cy - py) * 180) / Math.PI), -55, 55);
          ctx.sfx.tone(240 + Math.abs(alphaDeg) * 2.5, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const a = (alphaDeg * Math.PI) / 180;
      const cosA = Math.cos(a);
      const thrust = cosA * cosA; // proportional to cos^2(alpha)
      const fRadial = thrust * Math.cos(a);
      const fTangential = thrust * Math.sin(a);

      // Sun & incoming photon rays from left
      ctx.shape(layer, "circle", { cx: 88, cy, r: 36, fill: "#f59e0b", stroke: "#b45309", "stroke-width": 2.5 });
      for (const dy of [-52, 0, 52]) {
        drawArrow(ctx, layer, 138, cy + dy, cx - 22, cy + dy, "var(--phys-svg-gold)", { width: 2.8 });
      }

      // Tilted mirror sail
      const sx = 92 * Math.sin(a);
      const sy = 92 * Math.cos(a);
      ctx.shape(layer, "line", { x1: cx - sx, y1: cy - sy, x2: cx + sx, y2: cy + sy, stroke: "var(--phys-svg-blue)", "stroke-width": 8, "stroke-linecap": "round" });

      // Net normal thrust vector F = (2IA/c) cos^2(alpha) n_hat
      const fLen = 135 * thrust;
      const fx = cx + fLen * Math.cos(a);
      const fy = cy - fLen * Math.sin(a);
      drawArrow(ctx, layer, cx, cy, fx, fy, "var(--phys-svg-green)", { width: 4.5 });
      ctx.shape(layer, "text", { x: clamp(fx + 14, 140, 560), y: clamp(fy, 48, 352), "font-size": 12.5, "font-weight": 800, fill: "var(--phys-svg-green)" }, "Thrust F");

      const [hx, hy] = hPos();
      moveHandle(sailHandle, hx, hy);

      ctx.status(`Tilt α = ${alphaDeg}° gives tangential tacking force ${fmt(fTangential, 2)} F₀ to spiral between planets!`);
      addReadout(ctx, [
        ["Sail Tilt α", `${alphaDeg}°`],
        ["Net Force cos²α", `${fmt(thrust, 2)} F₀`, "var(--phys-svg-green)"],
        ["Radial / Tangential", `${fmt(fRadial, 2)} / ${fmt(fTangential, 2)}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Max Push (0°)", () => { alphaDeg = 0; ctx.sfx.pop(); render(); }, { className: "phys-btn-sky" }),
      ctx.btn("Best Spiral Tack (35°)", () => { alphaDeg = 35; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 8.7 (MS Extra): Superconducting Meissner Flux Pinning
  function mountMeissnerPinning(ctx) {
    const svg = ctx.svg("Superconductor expelling magnetic field lines below Tc to levitate a magnet", "0 0 640 400");
    ctx.stage.append(svg);

    let tempRatio = 0.65; // T / Tc in [0.4 .. 1.4]
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tToX = (t) => 120 + ((t - 0.4) / 1.0) * 400;
    const tHandle = ctx.handle(handleLayer, tToX(tempRatio), 344, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "T",
      pulse: true,
      attrs: { "aria-label": "Drag superconductor temperature T/Tc" },
      onDrag: {
        onMove: (px) => {
          tempRatio = clamp(Math.round((0.4 + ((px - 120) / 400) * 1.0) * 20) / 20, 0.4, 1.4);
          ctx.sfx.tone(240 + (1.4 - tempRatio) * 180, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const superCond = tempRatio < 1.0;
      const puckY = 236;
      const magY = superCond ? 148 : 204;

      // Magnetic field lines
      for (const off of [-64, -32, 0, 32, 64]) {
        if (superCond) {
          // Expelled around superconductor puck!
          const side = off === 0 ? 1 : Math.sign(off);
          ctx.shape(layer, "path", {
            d: `M ${320 + off} ${magY + 18} Q ${320 + off * 1.4} ${puckY - 12} ${320 + side * 125} ${puckY + 26}`,
            fill: "none",
            stroke: "var(--phys-svg-blue)",
            "stroke-width": 2.2,
            "stroke-dasharray": "5 3",
          });
        } else {
          // Pierces right through normal metal puck
          ctx.shape(layer, "line", { x1: 320 + off, y1: magY + 18, x2: 320 + off, y2: puckY + 52, stroke: "var(--phys-svg-muted)", "stroke-width": 2, "stroke-dasharray": "4 4" });
        }
      }

      // Superconductor YBCO puck
      ctx.shape(layer, "rect", { x: 220, y: puckY, width: 200, height: 34, rx: 10, fill: superCond ? "var(--phys-svg-blue)" : "var(--phys-svg-panel-alt)", stroke: "var(--phys-svg-ink)", "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: 320, y: puckY + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: superCond ? "var(--phys-svg-on-accent)" : "var(--phys-svg-ink)" }, superCond ? "Superconductor (B=0)" : "Normal Metal (T>T_c)");

      // Magnet
      ctx.shape(layer, "rect", { x: 274, y: magY - 18, width: 92, height: 36, rx: 8, fill: "var(--phys-svg-coral)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: magY + 6, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, "N / S");

      ctx.shape(layer, "line", { x1: 120, y1: 344, x2: 520, y2: 344, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      const tcX = tToX(1.0);
      ctx.shape(layer, "line", { x1: tcX, y1: 326, x2: tcX, y2: 362, stroke: "var(--phys-svg-coral)", "stroke-width": 2.2 });
      ctx.shape(layer, "text", { x: tcX, y: 316, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--phys-svg-coral)" }, "T = T_c");
      ctx.shape(layer, "text", { x: 320, y: 376, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `T / T_c = ${fmt(tempRatio, 2)}`);
      moveHandle(tHandle, tToX(tempRatio), 344);

      ctx.status(superCond ? "Meissner Effect! Cooling below T_c expels magnetic flux and levitates the magnet!" : "Above T_c: Normal resistance returns and magnetic flux drops the magnet onto the puck!", superCond ? "good" : "warn");
      addReadout(ctx, [
        ["Temp T / T_c", fmt(tempRatio, 2)],
        ["State", superCond ? "Superconducting (B=0)" : "Normal Conductor", superCond ? "var(--phys-svg-green)" : "var(--phys-svg-coral)"],
        ["Magnet Gap", superCond ? "54 mm (Levitating!)" : "0 mm (Resting)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Liquid N₂ Cold (0.6 T_c)", () => { tempRatio = 0.6; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Warm Up (1.2 T_c)", () => { tempRatio = 1.2; ctx.sfx.boing(); render(); }, { className: "phys-btn-coral" }),
    ]);

    render();
  }

  // 8.8 (PhD Extra): Fusion Lawson Triple Product
  function mountLawsonTriple(ctx) {
    const svg = ctx.svg("D-T fusion Lawson triple product ignition landscape", "0 0 640 400");
    ctx.stage.append(svg);

    let tempKev = 18; // 3 .. 50 keV
    let logNtau = 20.4; // log10(n * tau_E) in [18.5 .. 21.5]

    const x0 = 92;
    const x1 = 564;
    const yBot = 318;
    const yTop = 58;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tToPx = (t) => x0 + ((t - 3) / 47) * (x1 - x0);
    const nToPy = (nt) => yBot - ((nt - 18.5) / 3.0) * (yBot - yTop);

    const plasmaHandle = ctx.handle(handleLayer, tToPx(tempKev), nToPy(logNtau), {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "☀",
      pulse: true,
      attrs: { "aria-label": "Drag plasma temperature and confinement operating point" },
      onDrag: {
        onMove: (px, py) => {
          tempKev = clamp(Math.round(3 + ((px - x0) / (x1 - x0)) * 47), 3, 50);
          logNtau = clamp(Math.round((18.5 + ((yBot - py) / (yBot - yTop)) * 3.0) * 20) / 20, 18.5, 21.5);
          ctx.sfx.tone(220 + (logNtau - 18.5) * 90, 0.04);
          render();
        },
      },
    });

    // D-T ignition threshold n*tau_E(T) has minimum around 18-25 keV at ~1.5e20 s/m^3 -> triple product >= 3e21
    function reqLogNtau(T) {
      const opt = 20.18;
      const dev = Math.log(T / 20);
      return opt + 0.55 * dev * dev + 1.8 / Math.max(2, T);
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: x0, y1: yBot, x2: x1, y2: yBot, stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: x0, y1: yTop, x2: x0, y2: yBot, stroke: "var(--phys-svg-ink)", "stroke-width": 2 });

      const curvePts = [];
      for (let i = 0; i <= 50; i++) {
        const tv = 3 + (i / 50) * 47;
        curvePts.push([tToPx(tv), clamp(nToPy(reqLogNtau(tv)), yTop, yBot)]);
      }
      const fillPts = [[x0, yTop], ...curvePts, [x1, yTop]];
      ctx.shape(layer, "path", { d: pathFromPoints(fillPts) + " Z", fill: "var(--phys-svg-green-soft)" });
      ctx.shape(layer, "path", { d: pathFromPoints(curvePts), fill: "none", stroke: "var(--phys-svg-green)", "stroke-width": 3.5 });

      const req = reqLogNtau(tempKev);
      const ignited = logNtau >= req;
      const triple = Math.pow(10, logNtau - 21) * tempKev; // in 10^21 keV*s/m^3

      callout(ctx, layer, 345, 90, "D–T Ignition Zone (Q = ∞)", { color: "var(--phys-svg-green)", fontSize: 12.5 });
      ctx.shape(layer, "text", { x: 328, y: 352, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, "Ion Temperature T (3 – 50 keV)");

      moveHandle(plasmaHandle, tToPx(tempKev), nToPy(logNtau), ignited ? "#0f6e56" : "#be123c");

      ctx.status(ignited ? `🔥 IGNITION! Triple product ${fmt(triple, 2)}×10²¹ keV·s/m³ sustains self-heating fusion!` : `Below ignition curve! Raise nτ_E or steer temperature T near 20 keV!`, ignited ? "good" : "warn");
      addReadout(ctx, [
        ["Temperature T", `${tempKev} keV`],
        ["Confinement nτ_E", `10^${fmt(logNtau, 2)} s/m³`],
        ["Triple Product", `${fmt(triple, 2)}×10²¹`, ignited ? "var(--phys-svg-green)" : "var(--phys-svg-coral)"],
        ["Status", ignited ? "Self-Sustaining Ignition!" : "Needs Heating"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("JET Milestone (Q≈0.7)", () => { tempKev = 18; logNtau = 19.8; ctx.sfx.pop(); render(); }, { className: "phys-btn-sky" }),
      ctx.btn("ITER / Ignition!", () => { tempKev = 20; logNtau = 20.5; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 8.9 (Preserved PhD Extra): Quantum Well & Classical Correspondence Limit
  function mountQuantumWell(ctx) {
    const svg = ctx.svg("Quantum particle in potential well showing eigenstates, tunneling, and classical limit", "0 0 640 400");
    ctx.stage.append(svg);

    let levelN = 1; // 1..4, 8, 12
    let barrierType = "finite";
    let showProb = false;
    let halfL = 130; // well half-width in px [70 .. 175] => L = 2*halfL (default 260px = 1.00 L0)

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const wallHandle = ctx.handle(handleLayer, 320 + halfL, 145, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "L",
      pulse: true,
      attrs: { "aria-label": "Drag potential well right wall to widen or squeeze well" },
      onDrag: {
        onMove: (px) => {
          halfL = clamp(Math.round(px - 320), 70, 175);
          ctx.sfx.tone(220 + (200 - halfL) * 1.4, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const wallL = 320 - halfL;
      const wallR = 320 + halfL;
      const baseY = 326;
      const wellTop = 82;
      const lRatio = (2 * halfL) / 260;

      ctx.shape(layer, "rect", { x: 48, y: wellTop, width: wallL - 48, height: baseY - wellTop, fill: "var(--phys-svg-grid)" });
      ctx.shape(layer, "rect", { x: wallR, y: wellTop, width: 592 - wallR, height: baseY - wellTop, fill: "var(--phys-svg-grid)" });
      ctx.shape(layer, "polyline", {
        points: `48,${wellTop} ${wallL},${wellTop} ${wallL},${baseY} ${wallR},${baseY} ${wallR},${wellTop} 592,${wellTop}`,
        fill: "none",
        stroke: "var(--phys-svg-ink)",
        "stroke-width": 3.5,
      });

      const eRatio = (levelN * levelN) / (lRatio * lRatio);
      const midY = clamp(baseY - 22 - Math.sqrt(eRatio) * 18, 128, 290);
      ctx.shape(layer, "line", { x1: wallL, y1: midY, x2: wallR, y2: midY, stroke: "var(--phys-svg-muted)", "stroke-width": 1.5, "stroke-dasharray": "5 4" });

      const L = wallR - wallL;
      const kScale = barrierType === "infinite" ? levelN * Math.PI : Math.max(2.3, levelN * Math.PI * 0.86);
      const kappa = barrierType === "infinite" ? 10 : Math.max(0.015, 0.048 - Math.min(4, levelN) * 0.008);
      const delta = (levelN * Math.PI - kScale) / 2;
      const amp = 44;

      const pts = [];
      for (let px = 64; px <= 576; px += 3) {
        let val = 0;
        if (px < wallL) {
          if (barrierType === "finite") val = Math.sin(delta) * Math.exp(-kappa * (wallL - px));
        } else if (px > wallR) {
          if (barrierType === "finite") val = (levelN % 2 ? 1 : -1) * Math.sin(delta) * Math.exp(-kappa * (px - wallR));
        } else {
          const u = (px - wallL) / L;
          val = barrierType === "infinite" ? Math.sin(levelN * Math.PI * u) : Math.sin(kScale * u + delta);
        }
        const yOff = showProb ? -val * val * amp * 1.15 : -val * amp;
        pts.push([px, midY + yOff]);
      }

      if (showProb) {
        ctx.shape(layer, "path", { d: pathFromPoints([[64, midY], ...pts, [576, midY]]) + " Z", fill: "var(--phys-svg-violet-soft)" });
        ctx.shape(layer, "line", { x1: wallL, y1: midY - amp * 0.57, x2: wallR, y2: midY - amp * 0.57, stroke: "var(--phys-svg-amber)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: showProb ? "var(--phys-svg-violet)" : "var(--phys-svg-blue)", "stroke-width": 3.5 });

      ctx.shape(
        layer,
        "text",
        { x: 320, y: 56, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--phys-svg-ink)" },
        levelN >= 8 ? `Classical Limit n=${levelN}: Average |ψ|² → Uniform 1/L!` : barrierType === "infinite" ? "Infinite Well: ψ = 0 at walls" : "Finite Well: Quantum Tunneling Tails!",
      );

      moveHandle(wallHandle, wallR, 145);

      ctx.status(levelN >= 8 ? `High n=${levelN}: rapid quantum ripples average out to classical uniform 1/L!` : `Drag L wall to squeeze well (L=${fmt(lRatio, 2)} L₀): E_${levelN} ∝ n²/L²!`);
      addReadout(ctx, [
        ["Quantum Number", `n = ${levelN}`],
        ["Well Width L", `${fmt(lRatio, 2)} L₀`, "var(--phys-svg-blue)"],
        ["Barrier Height", barrierType === "infinite" ? "V₀ = ∞" : "Finite V₀", "var(--phys-svg-violet)"],
        ["Energy Ratio", `${fmt(eRatio, 1)} E₁`],
        ["Plotting", showProb ? "|ψ(x)|² Density" : "ψ(x) Wavefunction"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "n=1" },
          { value: "2", label: "n=2" },
          { value: "4", label: "n=4" },
          { value: "8", label: "n=8" },
          { value: "12", label: "n=12" },
        ],
        String(levelN),
        (v) => {
          levelN = Number(v);
          ctx.sfx.tone(180 + levelN * 30, 0.08);
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Infinite ↔ Finite", () => {
        barrierType = barrierType === "finite" ? "infinite" : "finite";
        ctx.sfx.whoosh();
        render();
      }, { className: "phys-btn-sky" }),
      ctx.btn("ψ(x) ↔ |ψ(x)|²", () => {
        showProb = !showProb;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "jwst-l2-halo-orbit",
      tier: "3-6",
      isExtra: true,
      icon: "🛰️",
      title: "Case Study: JWST at L2 Halo",
      prompt: "Drag the Webb telescope along the Sun–Earth line to find the sweet balance spot L2!",
      speech: {
        en: "Slide the James Webb Space Telescope into the L2 sweet spot where gravity and orbit spin balance!",
        fr: "Place le télescope James Webb au point de Lagrange L2 où gravité et rotation s’équilibrent !",
        zh: "把韦伯太空望远镜拖到L2拉格朗日平衡点，让引力与公转离心力刚好抵消！",
        yue: "將韋伯太空望遠鏡拖到去L2平衡點，令引力同公轉剛好平衡！",
      },
      biggerIdea: {
        summary: "Normally, a satellite farther from the Sun takes longer than a year to orbit. At L2, Earth's extra gravity tugs Webb along just enough to match Earth's 365-day orbit!",
        formula: "G M_sun / r² + G M_earth / (r − R)² = ω_earth² r",
        note: "Parking behind Earth keeps the Sun, Earth, and Moon all on one side of Webb's giant sunshield!",
      },
      mount: (ctx) => mountJwstL2(wrapCtx(ctx)),
    },
    {
      id: "tokamak-magnetic-bottle",
      tier: "7-12",
      isExtra: true,
      icon: "🍩",
      title: "Case Study: Tokamak Plasma Bottle",
      prompt: "Twist toroidal and poloidal magnets to keep sizzling plasma particles off the reactor wall!",
      speech: {
        en: "Adjust the helical magnetic twist inside the donut tokamak so hot fusion plasma never hits the wall!",
        fr: "Ajuste la torsion magnétique dans le tokamak torique pour confiner le plasma brûlant loin des parois !",
        zh: "调节环形托卡马克里的螺旋磁场扭转率，把高温聚变等离子体稳稳锁在磁笼中央！",
        yue: "調節環形托卡馬克入面嘅螺旋磁場扭轉率，將高溫聚變等離子體鎖穩喺磁籠中間！",
      },
      biggerIdea: {
        summary: "At 150 million degrees, no solid wall can hold fusion plasma. A tokamak combines a strong ring magnet B_t with a plasma current field B_p to wind magnetic lines into a helical cage!",
        formula: "Safety factor q = (r B_t) / (R B_p)",
        note: "If twist q drops too low, kink instabilities shake the plasma into the wall.",
      },
      mount: (ctx) => mountTokamakBottle(wrapCtx(ctx)),
    },
    {
      id: "ligo-michelson-interferometer",
      tier: "hs",
      isExtra: true,
      icon: "🔦",
      title: "Case Study: LIGO Interferometer",
      prompt: "Stretch one 4 km arm by a tiny gravitational wave strain h and watch the dark fringe flash!",
      speech: {
        en: "Stretch one interferometer arm against the other to break destructive cancellation and light up the detector!",
        fr: "Allonge un bras de l’interféromètre par rapport à l’autre pour rompre l’annulation et révéler le signal !",
        zh: "拉伸其中一条4公里激光臂，打破暗端口相消干涉，让引力波信号瞬间点亮探测器！",
        yue: "拉長其中一條激光臂，打破暗端口相消干涉，令引力波信號即刻照亮探測器！",
      },
      biggerIdea: {
        summary: "LIGO locks two 4 km laser arms so their returning waves cancel to pitch darkness at the detector port. A passing gravitational wave stretches one arm while squeezing the other, breaking cancellation!",
        formula: "ΔL = h L / 2 · Phase shift Δφ = 4π ΔL / λ",
        note: "Real LIGO detects arm length changes smaller than 1/10,000th the width of a proton!",
      },
      mount: (ctx) => mountLigoInterferometer(wrapCtx(ctx)),
    },
    {
      id: "challenge-slingshot-gravity-assist",
      tier: "hs",
      isExtra: true,
      icon: "🏆",
      title: "Challenge: Gravity-Assist Slingshot",
      prompt: "Aim probe pass-by behind moving Jupiter to steal orbital speed Δv ≥ +8.0 km/s!",
      speech: {
        en: "Aim the spacecraft behind moving Jupiter to steal giant orbital speed in a gravity-assist slingshot!",
        fr: "Vise juste derrière Jupiter en mouvement pour voler de la vitesse orbitale par fronde gravitationnelle !",
        zh: "瞄准木星后方掠过，利用引力弹弓借走木星的一点公转速度让探测器狂飙加速！",
        yue: "瞄準木星後方掠過，利用引力彈弓借走木星嘅公轉速度令探測器加速！",
      },
      biggerIdea: {
        summary: "In Jupiter's moving frame, a probe merely swings around at constant speed—but passing BEHIND Jupiter bends its path forward along Jupiter's orbital velocity, adding up to +2V_Jupiter in the Sun's frame!",
        formula: "v_out = v_in + 2 V_planet sin(θ_turn / 2)",
        note: "Voyager 1 and 2 used gravity assists from Jupiter and Saturn to escape the Solar System without extra fuel!",
      },
      mount: (ctx) => mountGravityAssist(wrapCtx(ctx)),
    },
    {
      id: "acoustic-levitation-nodes",
      tier: "ug",
      isExtra: true,
      icon: "🔊",
      title: "Frontier: Acoustic Levitation Nodes",
      prompt: "Tune transducer spacing H to trap tiny foam beads floating at silent pressure nodes!",
      speech: {
        en: "Tune the ultrasonic cavity height to lock in a standing wave and levitate beads at quiet pressure nodes!",
        fr: "Ajuste la hauteur de la cavité ultrasonore pour piéger les billes aux nœuds de pression acoustique !",
        zh: "调节超声波谐振腔高度形成驻波，把小泡沫球稳稳悬浮在声压波节上！",
        yue: "調節超聲波諧振腔高度形成駐波，將細泡膠波懸浮喺聲壓波節上面！",
      },
      biggerIdea: {
        summary: "High-intensity sound waves bouncing between a transducer and reflector create stationary pressure nodes where acoustic radiation force pushes droplets or beads toward the node from both above and below!",
        formula: "p(z, t) = p₀ cos(k z) cos(ω t) · Resonant H = m (λ / 2)",
        note: "Notice beads sit at pressure NODES (zero pressure swing) where velocity antinodes push inward!",
      },
      mount: (ctx) => mountAcousticLevitation(wrapCtx(ctx)),
    },
    {
      id: "solar-sail-radiation-pressure",
      tier: "ug",
      isExtra: true,
      icon: "⛵",
      title: "Case Study: Solar Sail Photons",
      prompt: "Tilt the reflective sail angle α to tack outward using pure sunlight momentum!",
      speech: {
        en: "Tilt the giant mirror sail to bounce sunlight photons and steer purely on radiation pressure!",
        fr: "Incline la voile solaire réfléchissante pour manœuvrer grâce à la seule pression des photons !",
        zh: "倾斜巨型太阳帆反射阳光光子，不带燃料只靠光压就能在行星间变轨航行！",
        yue: "傾斜巨型太陽帆反射陽光光子，唔使燃料淨靠光壓就可以喺行星之間航行！",
      },
      biggerIdea: {
        summary: "Even though photons have zero rest mass, each carries momentum p = E/c. Bouncing light off a mirror doubles momentum transfer, pushing perpendicular to the sail by F = (2IA/c) cos²α!",
        formula: "P_rad = 2 I / c · F = (2 I A / c) cos²α n̂",
        note: "Tilting α ≈ 35.3° maximizes sideways tangential thrust to spiral outward or inward!",
      },
      mount: (ctx) => mountSolarSail(wrapCtx(ctx)),
    },
    {
      id: "meissner-flux-pinning",
      tier: "ms",
      isExtra: true,
      icon: "🧲",
      title: "Frontier: Meissner Flux Pinning",
      prompt: "Cool the superconductor below T_c to expel magnetic field lines and levitate the magnet!",
      speech: {
        en: "Cool the superconductor below its critical temperature to expel magnetic flux and float the magnet!",
        fr: "Refroidis le supraconducteur sous T_c pour expulser le flux magnétique par effet Meissner !",
        zh: "把超导体冷却到临界温度以下，触发迈斯纳效应排斥磁力线让磁铁稳定悬浮！",
        yue: "將超導體冷卻到臨界溫度以下，觸發邁斯納效應排斥磁力線令磁石懸浮！",
      },
      biggerIdea: {
        summary: "A superconductor isn't just zero resistance—cooling below T_c actively expels magnetic fields from its interior within the London penetration depth λ_L, creating a mirror magnetic cushion!",
        formula: "B(x) = B₀ exp(−x / λ_L) · T < T_c ⇒ B_interior = 0",
        note: "In Type-II superconductors, quantized flux vortices pin the magnet firmly in 3D space!",
      },
      mount: (ctx) => mountMeissnerPinning(wrapCtx(ctx)),
    },
    {
      id: "fusion-lawson-triple-product",
      tier: "phd",
      isExtra: true,
      icon: "☀️",
      title: "Frontier: Fusion Lawson Ignition",
      prompt: "Drag plasma temperature T and confinement nτ_E into the glowing D–T ignition mountain!",
      speech: {
        en: "Steer plasma temperature and confinement triple product into the green fusion ignition zone!",
        fr: "Déplace la température et le produit de confinement dans la zone verte d’ignition par fusion !",
        zh: "拖动等离子体温度和约束时间进入劳森三乘积点火区，实现自持核聚变燃烧！",
        yue: "拖動等離子體溫度同約束時間進入勞森三乘積點火區，實現自持核聚變燃燒！",
      },
      biggerIdea: {
        summary: "For alpha-particle self-heating from D + T → ⁴He + n (17.6 MeV) to outpace bremsstrahlung radiation and heat leaks, plasma density n, temperature T, and confinement time τ_E must clear the Lawson triple product!",
        formula: "n · T · τ_E ≥ 3 × 10²¹ keV · s / m³ (Optimal T ≈ 15–25 keV)",
        note: "Too cold and nuclei can't tunnel through the Coulomb barrier; too hot and reactivity ⟨σv⟩ drops!",
      },
      mount: (ctx) => mountLawsonTriple(wrapCtx(ctx)),
    },
    {
      id: "quantum-potential-well",
      tier: "phd",
      isExtra: true,
      icon: "📦",
      title: "Quantum Well & Classical Limit",
      prompt: "Tune n = 1..12 and Finite vs Infinite walls to watch tunneling tails & classical correspondence!",
      speech: {
        en: "Switch energy levels up to n equals twelve and compare finite tunneling tails with the classical uniform limit!",
        fr: "Monte le niveau quantique jusqu’à douze pour voir les queues tunnel et la limite classique uniforme !",
        zh: "把量子数调高到12，观察有限势垒隧穿尾巴和经典均匀概率分布极限的衔接！",
        yue: "將量子數調高到12，觀察有限勢壘隧穿尾巴同經典均勻概率分佈極限嘅銜接！",
      },
      biggerIdea: {
        summary: "Confining a quantum particle quantizes energies E_n ∝ n² and lets finite-well tails tunnel into the walls. By Bohr's Correspondence Principle, as n grows large (n = 8..12), coarse-grained |ψ_n(x)|² approaches the flat classical probability 1/L!",
        formula: "−(ℏ²/2m) ψ'' + V(x)ψ = Eψ · lim_{n→∞} ⟨|ψ_n(x)|²⟩ = 1 / L",
        note: "Scanning tunneling microscopes use the exponential tail while Rydberg atoms showcase the classical limit.",
      },
      mount: (ctx) => mountQuantumWell(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("physics", "u8-extra-frontiers", chapters);
})();
