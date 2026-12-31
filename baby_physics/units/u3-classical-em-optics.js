/* Unit 3 (High School): Classical Mechanics, Waves, Optics & Electromagnetism (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyPhysKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout } = K;

  // 3.1: Projectile Drag vs Vacuum
  function mountProjectileDrag(ctx) {
    const svg = ctx.svg("Cannon launch comparing vacuum parabola against quadratic air drag trajectory", "0 0 640 400");
    ctx.stage.append(svg);

    let v0 = 28; // m/s
    let angleDeg = 45;
    let dragCoeff = 0.022; // 0.01 .. 0.05

    const ox = 76;
    const oy = 326;
    const scale = 5.6; // px per m

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function handleCoords() {
      const rad = (angleDeg * Math.PI) / 180;
      return [ox + v0 * 3.4 * Math.cos(rad), oy - v0 * 3.4 * Math.sin(rad)];
    }

    const aimHandle = ctx.handle(handleLayer, ...handleCoords(), {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "🎯",
      pulse: true,
      attrs: { "aria-label": "Drag cannon launch velocity and angle handle" },
      onDrag: {
        onMove: (px, py) => {
          const dx = Math.max(12, px - ox);
          const dy = Math.max(12, oy - py);
          v0 = clamp(Math.round(Math.hypot(dx, dy) / 3.4), 14, 34);
          angleDeg = clamp(Math.round((Math.atan2(dy, dx) * 180) / Math.PI), 15, 78);
          ctx.sfx.tone(240 + angleDeg * 2.5, 0.04);
          render();
        },
      },
    });

    function simPath(useDrag) {
      const g = 9.81;
      const rad = (angleDeg * Math.PI) / 180;
      let x = 0;
      let y = 0;
      let vx = v0 * Math.cos(rad);
      let vy = v0 * Math.sin(rad);
      const dt = 0.03;
      const pts = [[ox, oy]];
      let maxH = 0;
      for (let i = 0; i < 400; i++) {
        const sp = Math.hypot(vx, vy);
        const k = useDrag ? dragCoeff : 0;
        const ax = -k * sp * vx;
        const ay = -g - k * sp * vy;
        vx += ax * dt;
        vy += ay * dt;
        x += vx * dt;
        y += vy * dt;
        if (y > maxH) maxH = y;
        if (y < 0 && i > 0) {
          pts.push([clamp(ox + x * scale, 42, 598), oy]);
          break;
        }
        pts.push([clamp(ox + x * scale, 42, 598), clamp(oy - y * scale, 36, oy)]);
      }
      return { pts, range: x, maxH };
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: 52, y1: oy, x2: 598, y2: oy, stroke: "var(--phys-svg-ink)", "stroke-width": 3 });

      const vac = simPath(false);
      const air = simPath(true);

      ctx.shape(layer, "path", { d: pathFromPoints(vac.pts), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 2.8, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "path", { d: pathFromPoints(air.pts), fill: "none", stroke: "var(--phys-svg-coral)", "stroke-width": 3.8 });

      const [hx, hy] = handleCoords();
      drawArrow(ctx, layer, ox, oy, hx, hy, "var(--phys-svg-amber)", { width: 4 });
      moveHandle(aimHandle, hx, hy);

      callout(ctx, layer, 455, 64, `Vacuum ${fmt(vac.range, 1)}m vs Air ${fmt(air.range, 1)}m`, {
        color: "var(--phys-svg-ink)",
        fontSize: 12.5,
      });

      ctx.status(`Angle ${angleDeg}°: Air drag cuts range from ${fmt(vac.range, 1)} m to ${fmt(air.range, 1)} m!`);
      addReadout(ctx, [
        ["Launch (v₀, θ)", `${v0} m/s @ ${angleDeg}°`],
        ["Vacuum Range", `${fmt(vac.range, 1)} m`, "var(--phys-svg-blue)"],
        ["Air Drag Range", `${fmt(air.range, 1)} m`, "var(--phys-svg-coral)"],
        ["Drag Loss", `−${fmt(Math.max(0, vac.range - air.range), 1)} m`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.008", label: "Thin Air" },
          { value: "0.022", label: "Normal Air" },
          { value: "0.045", label: "Thick Drag" },
        ],
        String(dragCoeff),
        (v) => {
          dragCoeff = Number(v);
          ctx.sfx.pop();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Optimal Vacuum (45°)", () => { angleDeg = 45; ctx.sfx.pop(); render(); }, { className: "phys-btn-sky" }),
      ctx.btn("Optimal Drag (~37°)", () => { angleDeg = 37; ctx.sfx.chime(); render(); }, { className: "phys-btn-coral" }),
    ]);

    render();
  }

  // 3.2: Kepler Ellipses & Equal Areas
  function mountKeplerAreas(ctx) {
    const svg = ctx.svg("Keplerian elliptical orbit sweeping equal areas in equal times", "0 0 640 400");
    ctx.stage.append(svg);

    let ecc = 0.52; // 0 .. 0.72
    let meanAnomaly = 0.4;
    let running = true;
    let rafId = null;

    const cx = 320;
    const cy = 200;
    const aPx = 195;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    function solveKepler(M, e) {
      let E = M;
      for (let i = 0; i < 6; i++) {
        E = E - (E - e * Math.sin(E) - M) / Math.max(0.05, 1 - e * Math.cos(E));
      }
      return E;
    }

    function planetPos(M, e) {
      const E = solveKepler(M, e);
      const bPx = aPx * Math.sqrt(1 - e * e);
      const sunX = cx + aPx * e;
      return {
        x: cx + aPx * Math.cos(E),
        y: cy - bPx * Math.sin(E),
        sunX,
        r: Math.hypot(cx + aPx * Math.cos(E) - sunX, bPx * Math.sin(E)) / aPx,
      };
    }

    const eccHandle = ctx.handle(handleLayer, cx + aPx * ecc, cy, {
      color: "#d97706",
      r: 13,
      hitR: 26,
      label: "☀",
      pulse: true,
      attrs: { "aria-label": "Drag Sun focus to adjust orbital eccentricity e" },
      onDrag: {
        onMove: (px) => {
          ecc = clamp(Math.round(((px - cx) / aPx) * 20) / 20, 0, 0.72);
          ctx.sfx.tone(240 + ecc * 220, 0.04);
          render();
        },
      },
    });

    function wedgePath(M0, dM, sunX) {
      const pts = [[sunX, cy]];
      for (let i = 0; i <= 16; i++) {
        const p = planetPos(M0 + (i / 16) * dM, ecc);
        pts.push([p.x, p.y]);
      }
      return pathFromPoints(pts) + " Z";
    }

    function render() {
      layer.replaceChildren();
      const bPx = aPx * Math.sqrt(1 - ecc * ecc);
      const sunX = cx + aPx * ecc;

      ctx.shape(layer, "ellipse", { cx, cy, rx: aPx, ry: bPx, fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 2.8, "stroke-dasharray": "6 4" });

      // Two equal-time ΔM = 0.55 wedges: near perihelion (M=0) and near aphelion (M=π)
      ctx.shape(layer, "path", { d: wedgePath(-0.27, 0.54, sunX), fill: "var(--phys-svg-amber-soft)", stroke: "var(--phys-svg-amber)", "stroke-width": 1.6 });
      ctx.shape(layer, "path", { d: wedgePath(Math.PI - 0.27, 0.54, sunX), fill: "var(--phys-svg-green-soft)", stroke: "var(--phys-svg-green)", "stroke-width": 1.6 });

      const cur = planetPos(meanAnomaly, ecc);
      ctx.shape(layer, "line", { x1: sunX, y1: cy, x2: cur.x, y2: cur.y, stroke: "var(--phys-svg-muted)", "stroke-width": 2 });
      ctx.shape(layer, "circle", { cx: cur.x, cy: cur.y, r: 12, fill: "var(--phys-svg-blue)", stroke: "var(--phys-svg-panel)", "stroke-width": 2.2 });

      moveHandle(eccHandle, sunX, cy);

      const vRatio = safeDiv(1 + ecc, 1 - ecc, 1);
      ctx.status(`Eccentricity e = ${fmt(ecc, 2)}: Planet sweeps equal orange & green areas in equal Δt!`);
      addReadout(ctx, [
        ["Eccentricity (e)", fmt(ecc, 2), "var(--phys-svg-amber)"],
        ["Radius r / a", fmt(cur.r, 2)],
        ["Peri/Aphelion Speed", `${fmt(vRatio, 2)} ×`, "var(--phys-svg-green)"],
      ]);
    }

    function tick() {
      if (running) {
        meanAnomaly = (meanAnomaly + 0.028) % (Math.PI * 2);
        render();
      }
      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Pause / Orbit", () => { running = !running; ctx.sfx.pop(); }, { primary: true }),
      ctx.btn("Circle (e=0)", () => { ecc = 0; ctx.sfx.pop(); render(); }, { className: "phys-btn-sky" }),
      ctx.btn("Comet (e=0.7)", () => { ecc = 0.7; ctx.sfx.chime(); render(); }, { className: "phys-btn-amber" }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 3.3: Angular Momentum & Spinning Skater
  function mountSkaterSpin(ctx) {
    const svg = ctx.svg("Spinning ice skater conserving angular momentum L = I omega", "0 0 640 400");
    ctx.stage.append(svg);

    let armR = 0.75; // 0.25 .. 1.0 m
    let theta = 0;
    let rafId = null;

    const L = 12.0; // conserved angular momentum kg·m²/s
    const iBody = 1.2;
    const mHand = 3.0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const inertia = () => iBody + 2 * mHand * armR * armR;

    const armHandle = ctx.handle(handleLayer, 320 + armR * 130, 178, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "↔",
      pulse: true,
      attrs: { "aria-label": "Drag skater hand weights inward or outward" },
      onDrag: {
        onMove: (px) => {
          armR = clamp(Math.round(((px - 320) / 130) * 20) / 20, 0.25, 1.0);
          ctx.sfx.tone(220 + (1.1 - armR) * 320, 0.04);
        },
      },
    });

    function tick() {
      const I = inertia();
      const omega = L / I;
      const ke = 0.5 * I * omega * omega;
      theta += omega * 0.045;

      layer.replaceChildren();
      const cx = 320;
      const cy = 178;
      const pxR = armR * 130;

      // Ice rink ellipse
      ctx.shape(layer, "ellipse", { cx, cy: 292, rx: 185, ry: 44, fill: "var(--phys-svg-blue-soft)", stroke: "var(--phys-svg-blue)", "stroke-width": 2 });

      // Rotating arm bar projected
      const projX = Math.cos(theta) * pxR;
      const projY = Math.sin(theta) * pxR * 0.26;
      ctx.shape(layer, "line", { x1: cx - projX, y1: cy - projY, x2: cx + projX, y2: cy + projY, stroke: "var(--phys-svg-violet)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "circle", { cx: cx - projX, cy: cy - projY, r: 12, fill: "var(--phys-svg-amber)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "circle", { cx: cx + projX, cy: cy + projY, r: 12, fill: "var(--phys-svg-amber)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });

      // Skater core
      ctx.shape(layer, "ellipse", { cx, cy: cy + 36, rx: 22, ry: 52, fill: "var(--phys-svg-blue)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "circle", { cx, cy: cy - 34, r: 18, fill: "var(--phys-svg-amber)", stroke: "var(--phys-svg-ink)", "stroke-width": 2 });

      // Arm radius guide rail
      ctx.shape(layer, "line", { x1: cx + 32, y1: 178, x2: cx + 130, y2: 178, stroke: "var(--phys-svg-grid)", "stroke-width": 4 });
      moveHandle(armHandle, cx + pxR, 178);

      ctx.status(`Arm radius r = ${fmt(armR, 2)} m → Spin speed ω = ${fmt(omega, 2)} rad/s (L = Iω stays ${L}!)`);
      addReadout(ctx, [
        ["Arm Radius r", `${fmt(armR, 2)} m`],
        ["Inertia I = I₀+2mr²", `${fmt(I, 2)} kg·m²`, "var(--phys-svg-blue)"],
        ["Angular Speed ω", `${fmt(omega, 2)} rad/s`, "var(--phys-svg-violet)"],
        ["Rotational KE", `${fmt(ke, 1)} J`, "var(--phys-svg-coral)"],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("Arms Out (r=1.0m)", () => { armR = 1.0; ctx.sfx.pop(); }, { className: "phys-btn-sky" }),
      ctx.btn("Tuck Tight (r=0.25m)", () => { armR = 0.25; ctx.sfx.chime(); }, { primary: true }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 3.4 (Preserved): Conservation of Energy + Heat (Energy Skate Track)
  function mountEnergySkate(ctx) {
    const svg = ctx.svg("Parabolic energy skate track with PE, KE, and Thermal bars", "0 0 640 400");
    ctx.stage.append(svg);

    let startX = -0.88;
    let posX = startX;
    let vel = 0;
    let thermal = 0;
    let hasFriction = false;
    let rafId = null;
    let lastTs = 0;

    const minPx = 74;
    const maxPx = 434;
    const botY = 328;
    const topY = 92;
    const trackX = (u) => (minPx + maxPx) / 2 + u * ((maxPx - minPx) / 2);
    const trackY = (u) => botY - u * u * (botY - topY);

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const skaterHandle = ctx.handle(handleLayer, trackX(posX), trackY(posX), {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "🛹",
      pulse: true,
      attrs: { "aria-label": "Drag skater to starting height on track" },
      onDrag: {
        onMove: (px) => {
          if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
          startX = clamp((px - (minPx + maxPx) / 2) / ((maxPx - minPx) / 2), -0.95, 0.95);
          posX = startX;
          vel = 0;
          thermal = 0;
          ctx.sfx.tone(240 + Math.abs(startX) * 180, 0.05);
          render();
        },
      },
    });

    const totalE = () => startX * startX * 100;

    function ride() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = null;
        render();
        return;
      }
      posX = startX;
      vel = 0;
      thermal = 0;
      lastTs = 0;
      ctx.sfx.whoosh();
      const step = (now) => {
        if (!lastTs) lastTs = now;
        const dt = Math.min((now - lastTs) / 1000, 0.03);
        lastTs = now;
        const subSteps = 4;
        const h = dt / subSteps;
        const k = 9.0;
        for (let i = 0; i < subSteps; i++) {
          const damp = hasFriction ? 0.55 * vel : 0;
          const acc = -k * posX - damp;
          vel += acc * h;
          posX += vel * h;
        }
        const tot = totalE();
        const pe = posX * posX * 100;
        const rawKe = 0.5 * ((vel * vel) / k) * 100 * 2;
        thermal = hasFriction ? clamp(tot - pe - rawKe, 0, tot) : 0;
        render();
        rafId = requestAnimationFrame(step);
      };
      rafId = requestAnimationFrame(step);
    }

    function render() {
      sceneLayer.replaceChildren();
      const pts = [];
      for (let i = 0; i <= 50; i++) {
        const u = -1 + (i / 50) * 2;
        pts.push([trackX(u), trackY(u)]);
      }
      ctx.shape(sceneLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--phys-svg-green)", "stroke-width": 7, "stroke-linecap": "round" });

      ctx.shape(sceneLayer, "rect", { x: 462, y: 54, width: 144, height: 286, rx: 18, fill: "var(--phys-svg-panel)", stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(sceneLayer, "text", { x: 534, y: 78, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--phys-svg-ink)" }, "Energy (Joules)");

      const tot = Math.max(1, totalE());
      const pe = clamp(posX * posX * 100, 0, tot);
      const ke = hasFriction ? clamp(tot - pe - thermal, 0, tot) : clamp(tot - pe, 0, tot);
      const barBase = 304;
      const barMax = 190;

      [
        ["PE", pe, "var(--phys-svg-blue)", 482],
        ["KE", ke, "var(--phys-svg-green)", 522],
        ["Heat", thermal, "var(--phys-svg-coral)", 562],
      ].forEach(([lbl, val, col, bx]) => {
        const bh = (val / 100) * barMax;
        ctx.shape(sceneLayer, "rect", { x: bx, y: barBase - bh, width: 26, height: bh, rx: 5, fill: col });
        ctx.shape(sceneLayer, "text", { x: bx + 13, y: barBase + 20, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--phys-svg-ink)" }, lbl);
      });

      moveHandle(skaterHandle, trackX(posX), trackY(posX));

      ctx.status("Drag the skater up the ramp and tap ▶ Ride to watch PE ↔ KE trade smoothly!");
      addReadout(ctx, [
        ["Potential (PE)", `${fmt(pe, 1)} J`, "var(--phys-svg-blue)"],
        ["Kinetic (KE)", `${fmt(ke, 1)} J`, "var(--phys-svg-green)"],
        ["Thermal Heat", `${fmt(thermal, 1)} J`, "var(--phys-svg-coral)"],
        ["Total Energy", `${fmt(tot, 1)} J`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("▶ Ride / Pause", ride, { primary: true }),
      ctx.btn("🔥 Track Friction", () => {
        hasFriction = !hasFriction;
        ctx.sfx.pop();
        render();
      }, { className: "phys-btn-coral" }),
      ctx.btn("↺ Reset", () => {
        if (rafId) cancelAnimationFrame(rafId);
        rafId = null;
        posX = startX;
        vel = 0;
        thermal = 0;
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 3.5: Standing String Harmonics
  function mountStringHarmonics(ctx) {
    const svg = ctx.svg("Vibrating string showing harmonic modes, nodes, and antinodes", "0 0 640 400");
    ctx.stage.append(svg);

    let n = 2; // 1..5
    let tension = 100; // 50..200 N
    let phase = 0;
    let rafId = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const fBase = () => Math.round(110 * Math.sqrt(tension / 100));

    const tHandle = ctx.handle(handleLayer, 160 + ((tension - 50) / 150) * 320, 326, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "T",
      pulse: true,
      attrs: { "aria-label": "Drag tension peg along bottom rail" },
      onDrag: {
        onMove: (px) => {
          tension = clamp(Math.round(50 + ((px - 160) / 320) * 150), 50, 200);
          ctx.sfx.tone(fBase() * n * 0.5, 0.05);
        },
      },
    });

    function tick() {
      phase += 0.14 * Math.sqrt(tension / 100) * n * 0.6;
      layer.replaceChildren();

      const x0 = 80;
      const x1 = 560;
      const y0 = 178;
      const amp = 82 * Math.cos(phase);
      const pts1 = [];
      const envTop = [];
      const envBot = [];

      ctx.shape(layer, "line", { x1: x0, y1: y0, x2: x1, y2: y0, stroke: "var(--phys-svg-grid)", "stroke-width": 1.6 });

      for (let i = 0; i <= 90; i++) {
        const u = i / 90;
        const px = x0 + u * (x1 - x0);
        const s = Math.sin(n * Math.PI * u);
        pts1.push([px, y0 - amp * s]);
        envTop.push([px, y0 - 82 * Math.abs(s)]);
        envBot.push([px, y0 + 82 * Math.abs(s)]);
      }

      ctx.shape(layer, "path", { d: pathFromPoints(envTop), fill: "none", stroke: "var(--phys-svg-violet)", "stroke-width": 1.8, "stroke-dasharray": "4 4", opacity: 0.65 });
      ctx.shape(layer, "path", { d: pathFromPoints(envBot), fill: "none", stroke: "var(--phys-svg-violet)", "stroke-width": 1.8, "stroke-dasharray": "4 4", opacity: 0.65 });
      ctx.shape(layer, "path", { d: pathFromPoints(pts1), fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 4 });

      for (let k = 0; k <= n; k++) {
        const nx = x0 + (k / n) * (x1 - x0);
        ctx.shape(layer, "circle", { cx: nx, cy: y0, r: 6.5, fill: "var(--phys-svg-coral)" });
      }

      // Tension rail
      ctx.shape(layer, "line", { x1: 160, y1: 326, x2: 480, y2: 326, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 358, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `String Tension T = ${tension} N`);
      moveHandle(tHandle, 160 + ((tension - 50) / 150) * 320, 326);

      const freq = n * fBase();
      ctx.status(`Harmonic n = ${n}: ${n + 1} quiet nodes · Frequency f_${n} = ${freq} Hz!`);
      addReadout(ctx, [
        ["Harmonic Mode", `n = ${n}`],
        ["Frequency", `${freq} Hz`, "var(--phys-svg-blue)"],
        ["Wavelength λ", `2L / ${n}`, "var(--phys-svg-violet)"],
        ["Nodes / Antinodes", `${n + 1} / ${n}`],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "n=1" },
          { value: "2", label: "n=2" },
          { value: "3", label: "n=3" },
          { value: "4", label: "n=4" },
          { value: "5", label: "n=5" },
        ],
        String(n),
        (v) => {
          n = Number(v);
          ctx.sfx.tone(fBase() * n * 0.5, 0.14);
        },
      ),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 3.6: Doppler Shift Wavefronts
  function mountDopplerWavefronts(ctx) {
    const svg = ctx.svg("Moving sound source emitting bunched wavefronts and Mach shock cone", "0 0 640 400");
    ctx.stage.append(svg);

    let mach = 0.55; // v_s / v_sound in [0, 1.35]
    let t = 0;
    let rafId = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const mToX = (m) => 120 + (m / 1.35) * 400;
    const speedHandle = ctx.handle(handleLayer, mToX(mach), 332, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag source speed Mach number along rail" },
      onDrag: {
        onMove: (px) => {
          mach = clamp(Math.round(((px - 120) / 400) * 1.35 * 20) / 20, 0, 1.35);
          ctx.sfx.tone(240 + mach * 200, 0.04);
        },
      },
    });

    function tick() {
      t = (t + 0.03) % 1.0;
      layer.replaceChildren();

      const cSpeed = 95; // px per unit time
      const sx = 355 + mach * 65;
      const sy = 178;

      // Emitted circular wavefronts at discrete ages
      for (let k = 0; k < 8; k++) {
        const age = k * 0.34 + t * 0.34;
        const cx = sx - mach * cSpeed * age;
        const r = cSpeed * age;
        if (cx - r > 36 && cx + r < 604 && sy - r > 22 && sy + r < 306) {
          ctx.shape(layer, "circle", { cx, cy: sy, r, fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 2, opacity: clamp(1 - age / 3.0, 0.2, 0.9) });
        }
      }

      if (mach > 1.0) {
        const sinAlpha = 1 / mach;
        const alpha = Math.asin(sinAlpha);
        const len = 180;
        const dx = len * Math.cos(alpha);
        const dy = len * Math.sin(alpha);
        ctx.shape(layer, "line", { x1: sx, y1: sy, x2: clamp(sx - dx, 48, 592), y2: clamp(sy - dy, 30, 300), stroke: "var(--phys-svg-coral)", "stroke-width": 3.5 });
        ctx.shape(layer, "line", { x1: sx, y1: sy, x2: clamp(sx - dx, 48, 592), y2: clamp(sy + dy, 30, 300), stroke: "var(--phys-svg-coral)", "stroke-width": 3.5 });
      }

      ctx.shape(layer, "circle", { cx: sx, cy: sy, r: 11, fill: "var(--phys-svg-coral)", stroke: "var(--phys-svg-panel)", "stroke-width": 2 });
      callout(ctx, layer, sx, sy - 28, "🚑 Siren", { color: "var(--phys-svg-coral)", fontSize: 11.5 });

      ctx.shape(layer, "line", { x1: 120, y1: 332, x2: 520, y2: 332, stroke: "var(--phys-svg-panel-stroke)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Source Speed M = v/c = ${fmt(mach, 2)}`);
      moveHandle(speedHandle, mToX(mach), 332);

      const fAhead = mach < 0.98 ? 1 / (1 - mach) : Infinity;
      const fBehind = 1 / (1 + mach);
      ctx.status(
        mach >= 1.0
          ? `Supersonic Mach ${fmt(mach, 2)}! Wavefronts pile into a sonic boom cone!`
          : `Waves bunch ahead (${fmt(fAhead, 2)}× pitch) and stretch behind (${fmt(fBehind, 2)}× pitch)!`,
        mach >= 1.0 ? "warn" : "",
      );
      addReadout(ctx, [
        ["Speed Ratio (v/c)", fmt(mach, 2), mach >= 1 ? "var(--phys-svg-coral)" : "var(--phys-svg-blue)"],
        ["Pitch Ahead", Number.isFinite(fAhead) ? `${fmt(fAhead, 2)} f₀` : "Sonic Shock!", "var(--phys-svg-green)"],
        ["Pitch Behind", `${fmt(fBehind, 2)} f₀`],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.btn("Still (M=0)", () => { mach = 0; ctx.sfx.pop(); }),
      ctx.btn("Fast (M=0.6)", () => { mach = 0.6; ctx.sfx.pop(); }, { className: "phys-btn-sky" }),
      ctx.btn("Supersonic (M=1.25)", () => { mach = 1.25; ctx.sfx.boing(); }, { className: "phys-btn-coral" }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  // 3.7: Snell's Refraction & Total Internal Reflection
  function mountSnellRefraction(ctx) {
    const svg = ctx.svg("Laser beam refracting across glass-air boundary showing critical angle TIR", "0 0 640 400");
    ctx.stage.append(svg);

    let theta1Deg = 35; // 5 .. 80
    let glassToAir = true; // true: n1=1.5 -> n2=1.0 (TIR possible); false: n1=1.0 -> n2=1.5

    const cx = 320;
    const cy = 200;
    const rayLen = 155;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function handlePos() {
      const r = (theta1Deg * Math.PI) / 180;
      return [cx - rayLen * Math.sin(r), cy - rayLen * Math.cos(r)];
    }

    const laserHandle = ctx.handle(handleLayer, ...handlePos(), {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "🔦",
      pulse: true,
      attrs: { "aria-label": "Drag incident laser angle" },
      onDrag: {
        onMove: (px, py) => {
          const dx = Math.max(8, cx - px);
          const dy = Math.max(8, cy - py);
          theta1Deg = clamp(Math.round((Math.atan2(dx, dy) * 180) / Math.PI), 5, 80);
          ctx.sfx.tone(240 + theta1Deg * 3.5, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const n1 = glassToAir ? 1.5 : 1.0;
      const n2 = glassToAir ? 1.0 : 1.5;

      // Top & bottom media
      ctx.shape(layer, "rect", { x: 48, y: 40, width: 544, height: 160, rx: 10, fill: glassToAir ? "var(--phys-svg-blue-soft)" : "transparent" });
      ctx.shape(layer, "rect", { x: 48, y: 200, width: 544, height: 160, rx: 10, fill: glassToAir ? "transparent" : "var(--phys-svg-blue-soft)" });
      ctx.shape(layer, "line", { x1: 48, y1: cy, x2: 592, y2: cy, stroke: "var(--phys-svg-ink)", "stroke-width": 2.5 });
      ctx.shape(layer, "line", { x1: cx, y1: 46, x2: cx, y2: 354, stroke: "var(--phys-svg-muted)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });

      ctx.shape(layer, "text", { x: 74, y: 66, "font-size": 12.5, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Top: ${glassToAir ? "Glass (n=1.50)" : "Air (n=1.00)"}`);
      ctx.shape(layer, "text", { x: 74, y: 344, "font-size": 12.5, "font-weight": 800, fill: "var(--phys-svg-ink)" }, `Bottom: ${glassToAir ? "Air (n=1.00)" : "Glass (n=1.50)"}`);

      const r1 = (theta1Deg * Math.PI) / 180;
      const [ix, iy] = handlePos();
      drawArrow(ctx, layer, ix, iy, cx, cy, "var(--phys-svg-coral)", { width: 4 });

      const sin2 = (n1 / n2) * Math.sin(r1);
      const isTir = sin2 >= 1.0;

      // Reflected ray (always faint, 100% solid on TIR)
      const rx = cx + rayLen * Math.sin(r1);
      const ry = cy - rayLen * Math.cos(r1);
      drawArrow(ctx, layer, cx, cy, rx, ry, "var(--phys-svg-amber)", { width: isTir ? 4.2 : 2, opacity: isTir ? 1 : 0.45 });

      let theta2Deg = 0;
      if (!isTir) {
        const r2 = Math.asin(sin2);
        theta2Deg = (r2 * 180) / Math.PI;
        const tx = cx + rayLen * Math.sin(r2);
        const ty = cy + rayLen * Math.cos(r2);
        drawArrow(ctx, layer, cx, cy, tx, ty, "var(--phys-svg-green)", { width: 4 });
      } else {
        callout(ctx, layer, 470, 118, "TOTAL INTERNAL REFLECTION!", { color: "var(--phys-svg-amber)", fontSize: 12.5 });
      }

      moveHandle(laserHandle, ix, iy);

      const critDeg = glassToAir ? (Math.asin(1 / 1.5) * 180) / Math.PI : null;
      ctx.status(
        isTir
          ? `Angle ${theta1Deg}° > θ_c (${fmt(critDeg, 1)}°)! Fiber-optic total internal reflection!`
          : `Snell's Law: n₁ sin ${theta1Deg}° = n₂ sin ${fmt(theta2Deg, 1)}°!`,
        isTir ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Incident Angle θ₁", `${theta1Deg}°`, "var(--phys-svg-coral)"],
        ["Refracted θ₂", isTir ? "Trapped (TIR!)" : `${fmt(theta2Deg, 1)}°`, isTir ? "var(--phys-svg-amber)" : "var(--phys-svg-green)"],
        ["Critical Angle θ_c", critDeg ? `${fmt(critDeg, 1)}°` : "None (n₁ < n₂)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "g2a", label: "Glass → Air" },
          { value: "a2g", label: "Air → Glass" },
        ],
        glassToAir ? "g2a" : "a2g",
        (v) => {
          glassToAir = v === "g2a";
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  // 3.8 (Preserved + Gauss Loop): Gauss Flux & Coulomb Dipole
  function mountElectricField(ctx) {
    const svg = ctx.svg("Electric dipole field vector grid with draggable test charge and Gauss loop", "0 0 640 400");
    ctx.stage.append(svg);

    let testPos = [320, 124];
    let qSign = 1;
    let gaussR = 66; // enclosed loop around +Q
    const srcPlus = [204, 200];
    const srcMinus = [436, 200];

    const fieldLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function eField(x, y) {
      const calc = (sx, sy, q) => {
        const dx = x - sx;
        const dy = y - sy;
        const r2 = Math.max(900, dx * dx + dy * dy);
        const r = Math.sqrt(r2);
        const mag = (q * 18000) / r2;
        return [(mag * dx) / r, (mag * dy) / r];
      };
      const [ex1, ey1] = calc(srcPlus[0], srcPlus[1], 1);
      const [ex2, ey2] = calc(srcMinus[0], srcMinus[1], -1);
      return [ex1 + ex2, ey1 + ey2];
    }

    const probeHandle = ctx.handle(handleLayer, testPos[0], testPos[1], {
      color: "#0f6e56",
      r: 13,
      hitR: 26,
      label: "+q",
      pulse: true,
      attrs: { "aria-label": "Drag test charge inside electric dipole field" },
      onDrag: {
        onMove: (px, py) => {
          testPos = [clamp(Math.round(px), 64, 576), clamp(Math.round(py), 56, 344)];
          ctx.sfx.tone(240 + (344 - testPos[1]) * 0.8, 0.05);
          render();
        },
      },
    });

    const gaussHandle = ctx.handle(handleLayer, srcPlus[0], srcPlus[1] + gaussR, {
      color: "#6d28d9",
      r: 11,
      hitR: 24,
      label: "Φ",
      attrs: { "aria-label": "Drag Gauss surface loop radius" },
      onDrag: {
        onMove: (_, py) => {
          gaussR = clamp(Math.round(py - srcPlus[1]), 42, 165);
          ctx.sfx.tone(280 + gaussR, 0.04);
          render();
        },
      },
    });

    function render() {
      fieldLayer.replaceChildren();

      for (let gx = 72; gx <= 568; gx += 62) {
        for (let gy = 68; gy <= 332; gy += 66) {
          if (Math.hypot(gx - srcPlus[0], gy - srcPlus[1]) < 36) continue;
          if (Math.hypot(gx - srcMinus[0], gy - srcMinus[1]) < 36) continue;
          const [ex, ey] = eField(gx, gy);
          const mag = Math.hypot(ex, ey);
          if (mag < 1e-4) continue;
          const len = clamp(mag * 18, 10, 26);
          const x2 = gx + (ex / mag) * len;
          const y2 = gy + (ey / mag) * len;
          ctx.shape(fieldLayer, "line", { x1: gx, y1: gy, x2, y2, stroke: "var(--phys-svg-muted)", "stroke-width": 1.8, opacity: 0.65 });
          ctx.shape(fieldLayer, "circle", { cx: x2, cy: y2, r: 2.5, fill: "var(--phys-svg-muted)", opacity: 0.75 });
        }
      }

      // Gauss surface centered at +Q (if gaussR > 232? No, max 165 -> encloses +Q only)
      ctx.shape(fieldLayer, "circle", {
        cx: srcPlus[0],
        cy: srcPlus[1],
        r: gaussR,
        fill: "var(--phys-svg-violet-soft)",
        stroke: "var(--phys-svg-violet)",
        "stroke-width": 2.4,
        "stroke-dasharray": "6 4",
      });

      ctx.shape(fieldLayer, "circle", { cx: srcPlus[0], cy: srcPlus[1], r: 22, fill: "var(--phys-svg-coral)", stroke: "var(--phys-svg-panel)", "stroke-width": 2.5 });
      ctx.shape(fieldLayer, "text", { x: srcPlus[0], y: srcPlus[1] + 6, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, "+Q");

      ctx.shape(fieldLayer, "circle", { cx: srcMinus[0], cy: srcMinus[1], r: 22, fill: "var(--phys-svg-blue)", stroke: "var(--phys-svg-panel)", "stroke-width": 2.5 });
      ctx.shape(fieldLayer, "text", { x: srcMinus[0], y: srcMinus[1] + 6, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--phys-svg-on-accent)" }, "−Q");

      const [ex, ey] = eField(testPos[0], testPos[1]);
      const fx = qSign * ex;
      const fy = qSign * ey;
      const fMag = Math.hypot(fx, fy);
      const arrowLen = clamp(fMag * 30, 18, 86);
      const ax = testPos[0] + safeDiv(fx, fMag, 0) * arrowLen;
      const ay = testPos[1] + safeDiv(fy, fMag, 0) * arrowLen;

      drawArrow(ctx, fieldLayer, testPos[0], testPos[1], clamp(ax, 36, 604), clamp(ay, 36, 364), "var(--phys-svg-amber)", { width: 4.5 });

      moveHandle(probeHandle, testPos[0], testPos[1], qSign > 0 ? "#be123c" : "#0369a1");
      moveHandle(gaussHandle, srcPlus[0], srcPlus[1] + gaussR);
      const lbl = probeHandle.querySelector("text");
      if (lbl) lbl.textContent = qSign > 0 ? "+q" : "−q";

      ctx.status("Drag +q to feel Coulomb force F=qE, or resize Φ loop: enclosed flux stays +Q/ε₀!");
      addReadout(ctx, [
        ["Test Charge", qSign > 0 ? "+1.0 μC" : "−1.0 μC", qSign > 0 ? "var(--phys-svg-coral)" : "var(--phys-svg-blue)"],
        ["Field |E|", `${fmt(Math.hypot(ex, ey) * 10, 1)} N/C`],
        ["Gauss Flux Φ_E", "+Q / ε₀ (Const!)", "var(--phys-svg-violet)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "Test +q" },
          { value: "-1", label: "Test −q" },
        ],
        String(qSign),
        (v) => {
          qSign = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 3.9: Lorentz Force q(v × B) Cyclotron
  function mountLorentzCyclotron(ctx) {
    const svg = ctx.svg("Charged particle curving in a uniform magnetic field B", "0 0 640 400");
    ctx.stage.append(svg);

    let speed = 1.4; // 0.6 .. 2.4
    let bField = 1.2; // 0.6 .. 2.0 T
    let qSign = 1; // +1 or -1
    let simT = 0;
    let rafId = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    ctx.onCleanup(() => {
      if (rafId) cancelAnimationFrame(rafId);
    });

    const vHandle = ctx.handle(handleLayer, 140 + speed * 42, 200, {
      color: "#0f6e56",
      r: 13,
      hitR: 26,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag initial particle velocity arrow" },
      onDrag: {
        onMove: (px) => {
          speed = clamp(Math.round(((px - 140) / 42) * 10) / 10, 0.6, 2.2);
          simT = 0;
          ctx.sfx.tone(240 + speed * 120, 0.04);
        },
      },
    });

    function tick() {
      simT = (simT + 0.03) % (Math.PI * 2);
      layer.replaceChildren();

      // Magnetic field B crosses (into page), keeping clear of y=200 velocity rail and B_in callout
      for (let gx = 190; gx <= 560; gx += 62) {
        for (const gy of [88, 146, 254, 314]) {
          if (gy === 88 && gx >= 470) continue;
          ctx.shape(layer, "text", { x: gx, y: gy + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--phys-svg-muted)", opacity: 0.55 }, "×");
        }
      }
      ctx.shape(layer, "rect", { x: 158, y: 42, width: 432, height: 316, rx: 14, fill: "none", stroke: "var(--phys-svg-blue)", "stroke-width": 2, "stroke-dasharray": "6 4" });
      callout(ctx, layer, 530, 68, `B_in = ${fmt(bField, 1)} T`, { color: "var(--phys-svg-blue)", fontSize: 12 });

      const rPx = clamp((speed / bField) * 68, 28, 125);
      const cyCenter = qSign > 0 ? 200 - rPx : 200 + rPx;
      const cxCenter = 195;

      // Incoming line
      ctx.shape(layer, "line", { x1: 88, y1: 200, x2: cxCenter, y2: 200, stroke: "var(--phys-svg-green)", "stroke-width": 3 });
      // Cyclotron circle
      ctx.shape(layer, "circle", { cx: cxCenter, cy: cyCenter, r: rPx, fill: "none", stroke: qSign > 0 ? "var(--phys-svg-coral)" : "var(--phys-svg-blue)", "stroke-width": 3.5 });

      const ang = qSign > 0 ? Math.PI * 0.5 - simT : -Math.PI * 0.5 + simT;
      const px = cxCenter + rPx * Math.cos(ang);
      const py = cyCenter + rPx * Math.sin(ang);
      ctx.shape(layer, "circle", { cx: px, cy: py, r: 9, fill: qSign > 0 ? "var(--phys-svg-coral)" : "var(--phys-svg-blue)", stroke: "var(--phys-svg-panel)", "stroke-width": 2 });
      drawArrow(ctx, layer, px, py, px + (cxCenter - px) * 0.35, py + (cyCenter - py) * 0.35, "var(--phys-svg-amber)", { width: 3 });

      moveHandle(vHandle, 140 + speed * 42, 200);

      ctx.status(`Lorentz force F = q(v × B) bends ${qSign > 0 ? "+q upward" : "−q downward"} with radius r = mv/(|q|B)!`);
      addReadout(ctx, [
        ["Charge Sign", qSign > 0 ? "+q (Up Loop)" : "−q (Down Loop)", qSign > 0 ? "var(--phys-svg-coral)" : "var(--phys-svg-blue)"],
        ["Speed v", `${fmt(speed, 1)} Mm/s`],
        ["Magnetic Field B", `${fmt(bField, 1)} T`],
        ["Cyclotron Radius r", `${fmt(speed / bField, 2)} m`, "var(--phys-svg-green)"],
      ]);

      rafId = requestAnimationFrame(tick);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "Charge +q" },
          { value: "-1", label: "Charge −q" },
        ],
        String(qSign),
        (v) => {
          qSign = Number(v);
          ctx.sfx.pop();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Weak B (0.7 T)", () => { bField = 0.7; ctx.sfx.pop(); }, { className: "phys-btn-sky" }),
      ctx.btn("Strong B (1.8 T)", () => { bField = 1.8; ctx.sfx.chime(); }, { className: "phys-btn-violet" }),
    ]);

    rafId = requestAnimationFrame(tick);
  }

  const chapters = [
    {
      id: "projectile-drag-vacuum",
      tier: "hs",
      icon: "🎯",
      title: "Projectile Drag vs Vacuum",
      prompt: "Aim the cannon velocity handle and compare vacuum parabolas with air-drag arcs!",
      speech: {
        en: "Aim the cannon handle and watch how quadratic air drag bends and shortens a projectile arc!",
        fr: "Oriente le canon et observe comment la traînée de l’air raccourcit la parabole du projectile !",
        zh: "拖动炮口速度手柄，对比真空抛物线和空气阻力下的弹道轨迹！",
        yue: "拖動大炮速度手柄，對比真空拋物線同空氣阻力下嘅彈道軌跡！",
      },
      biggerIdea: {
        summary: "In a vacuum, horizontal speed stays constant and 45° gives maximum range. In real air, drag opposes motion quadratically (F_d ∝ v²), making the descent steeper and lowering the best launch angle below 45°!",
        formula: "F_drag = −½ ρ C_d A v² v̂ · Vacuum Range = v₀² sin(2θ) / g",
        note: "Baseballs and golf balls travel roughly half as far in air as they would on an airless Moon.",
      },
      mount: (ctx) => mountProjectileDrag(wrapCtx(ctx)),
    },
    {
      id: "kepler-ellipses-areas",
      tier: "hs",
      icon: "🪐",
      title: "Kepler Ellipses & Equal Areas",
      prompt: "Drag planet eccentricity e and sweep equal time wedges—fast near perihelion!",
      speech: {
        en: "Drag the Sun off-center to stretch the orbit and see planets speed up close to the Sun!",
        fr: "Déplace le Soleil hors du centre pour allonger l’ellipse et voir la planète accélérer au périhélie !",
        zh: "把太阳焦点拖偏中心拉长椭圆，看行星靠近太阳时怎样加速并扫过相等面积！",
        yue: "將太陽焦點拖偏中心拉長橢圓，睇行星靠近太陽時點樣加速並掃過相等面積！",
      },
      biggerIdea: {
        summary: "Planets move in ellipses with the Sun at one focus. Because angular momentum L is conserved, the line from Sun to planet sweeps out equal triangular areas in equal time intervals!",
        formula: "dA/dt = L / (2m) = const · Kepler III: T² = (4π² / GM) a³",
        note: "Try e = 0.70: the narrow green wedge near aphelion has the exact same area as the wide orange wedge near perihelion!",
      },
      mount: (ctx) => mountKeplerAreas(wrapCtx(ctx)),
    },
    {
      id: "angular-momentum-skater",
      tier: "hs",
      icon: "⛸️",
      title: "Angular Momentum & Skater",
      prompt: "Pull the skater's weights inward to shrink inertia I and watch spin speed ω soar!",
      speech: {
        en: "Pull the skater’s arms inward to cut rotational inertia and send her spin speed soaring!",
        fr: "Rapproche les bras du patineur pour réduire son inertie et faire exploser sa vitesse de rotation !",
        zh: "把滑冰选手的手臂往里收紧减小转动惯量，转速立刻飙升！",
        yue: "將溜冰選手雙手收埋減細轉動慣量，轉速即刻飆升！",
      },
      biggerIdea: {
        summary: "With zero external twist, angular momentum L = Iω stays locked. Pulling mass closer to the spin axis cuts inertia I ∝ r², forcing angular speed ω to jump higher!",
        formula: "L = I ω = const · I = I_body + 2 m r² · KE_rot = L² / (2I)",
        note: "Notice kinetic energy actually increases when pulling inward—the skater's muscles do positive radial work!",
      },
      mount: (ctx) => mountSkaterSpin(wrapCtx(ctx)),
    },
    {
      id: "energy-skate-track",
      tier: "hs",
      icon: "🛹",
      title: "Conservation of Energy + Heat",
      prompt: "Drag the skater up the U-track and tap ▶ Ride to watch PE ↔ KE ↔ Thermal bars!",
      speech: {
        en: "Drag the skater high on the track and ride to watch potential energy trade into kinetic energy!",
        fr: "Place le skateur en haut de la rampe et regarde l’énergie potentielle se transformer en énergie cinétique !",
        zh: "把滑板手拖到U形槽高处再出发，看看势能和动能怎样来回转换！",
        yue: "將滑板手拖上U形道高處再出發，睇下勢能同動能點樣互相轉換！",
      },
      biggerIdea: {
        summary: "At the highest point, speed is zero and all energy is Potential (mgh). At the bottom, speed peaks and energy is Kinetic (½mv²). Friction turns motion smoothly into Thermal heat.",
        formula: "E_total = mgh + ½mv² + E_thermal = constant",
        note: "Without friction, the skater climbs back to the exact same height on the opposite wall.",
      },
      mount: (ctx) => mountEnergySkate(wrapCtx(ctx)),
    },
    {
      id: "standing-string-harmonics",
      tier: "hs",
      icon: "🎸",
      title: "Standing String Harmonics",
      prompt: "Pluck the string and pinch harmonic nodes n = 1..5 to hear pure overtone frequencies!",
      speech: {
        en: "Choose harmonic numbers and pull string tension to see standing nodes and overtone pitches!",
        fr: "Choisis un harmonique et règle la tension de la corde pour observer nœuds et fréquences !",
        zh: "切换泛音阶数并拖动琴弦张力，观察驻波波节与倍频音高！",
        yue: "切換泛音階數再拖動琴弦張力，觀察駐波波節同倍頻音高！",
      },
      biggerIdea: {
        summary: "Both ends of a guitar string are pinned still, so only wavelengths that fit an exact whole number of half-loops can survive! Higher tension raises wave speed v = √(T/μ) and pitch.",
        formula: "f_n = (n / 2L) √(T / μ),  λ_n = 2L / n",
        note: "Touching a string lightly at its midpoint kills odd harmonics and leaves the octave n = 2 ringing!",
      },
      mount: (ctx) => mountStringHarmonics(wrapCtx(ctx)),
    },
    {
      id: "doppler-shift-wavefronts",
      tier: "hs",
      icon: "🚑",
      title: "Doppler Shift Wavefronts",
      prompt: "Drag siren speed v/v_sound toward Mach 1 to bunch wavefronts ahead and stretch behind!",
      speech: {
        en: "Slide the moving siren faster toward sound speed to bunch waves ahead and form a Mach cone!",
        fr: "Accélère la sirène vers la vitesse du son pour comprimer les ondes devant elle !",
        zh: "把声源速度拖向音速，观察前方波前挤压变高音和超音速马赫锥！",
        yue: "將聲源速度推近音速，觀察前方波前擠壓高音同超音速馬赫錐！",
      },
      biggerIdea: {
        summary: "As a siren chases its own sound waves, crests pile closer together in front (higher pitch) and stretch apart behind (lower pitch). Faster than sound (M > 1), circles overlap into a trailing V-shaped shock cone!",
        formula: "f_obs = f_s · v / (v ∓ v_s) · Mach cone sin α = v / v_s",
        note: "Astronomers measure galaxy speeds using the exact same wave-stretching redshift for light!",
      },
      mount: (ctx) => mountDopplerWavefronts(wrapCtx(ctx)),
    },
    {
      id: "snell-refraction-tir",
      tier: "hs",
      icon: "💎",
      title: "Snell's Law & Total Reflection",
      prompt: "Drag the laser angle past the critical angle θ_c to trap light completely inside glass!",
      speech: {
        en: "Tilt the laser beam past the critical angle to watch light bounce completely inside glass!",
        fr: "Incline le faisceau laser au-delà de l’angle critique pour piéger la lumière par réflexion totale !",
        zh: "拖动激光角度超过临界角，看光线在玻璃内部发生全反射！",
        yue: "拖動激光角度超過臨界角，睇光線喺玻璃入面完全反射！",
      },
      biggerIdea: {
        summary: "Light bends away from the normal when speeding up from glass into air. Past the critical angle θ_c = arcsin(n₂/n₁) ≈ 41.8°, no ray can escape—creating 100% lossless reflection!",
        formula: "n₁ sin θ₁ = n₂ sin θ₂ · Total Internal Reflection when sin θ₁ ≥ n₂ / n₁",
        note: "Transoceanic fiber-optic internet cables trap laser pulses for thousands of kilometers using TIR.",
      },
      mount: (ctx) => mountSnellRefraction(wrapCtx(ctx)),
    },
    {
      id: "em-dipole-field",
      tier: "hs",
      icon: "⚡",
      title: "Gauss Flux & Coulomb Dipole",
      prompt: "Drag the test charge and resize the Gauss loop to measure enclosed charge flux!",
      speech: {
        en: "Drag the test charge around the dipole and stretch the Gauss loop to verify enclosed flux stays constant!",
        fr: "Déplace la charge test et élargis la boucle de Gauss pour vérifier que le flux reste constant !",
        zh: "拖动试探电荷并缩放高斯闭合面，验证包围同一电荷时电通量始终不变！",
        yue: "拖動試探電荷再縮放高斯閉合面，驗證包圍同一電荷時電通量永遠不變！",
      },
      biggerIdea: {
        summary: "Electric field lines burst out from +Q and sink into −Q. No matter how big you stretch a closed Gauss surface around +Q alone, the exact same number of field lines pierce it outward!",
        formula: "∮ E · dA = Q_enclosed / ε₀ · Force F = q E",
        note: "Gauss's law turns messy 3D vector integrals into effortless symmetry calculations.",
      },
      mount: (ctx) => mountElectricField(wrapCtx(ctx)),
    },
    {
      id: "lorentz-force-cyclotron",
      tier: "hs",
      icon: "🧲",
      title: "Lorentz Force q(v × B)",
      prompt: "Drag injection speed v and magnetic field B to bend particle spirals into tight cyclotron rings!",
      speech: {
        en: "Adjust particle speed and magnetic field to curve charges into tight cyclotron circles!",
        fr: "Règle la vitesse et le champ magnétique pour courber la trajectoire en cercle cyclotron !",
        zh: "调节粒子速度和磁场强度，观察洛伦兹力怎样把带电粒子弯成回旋圆周！",
        yue: "調節粒子速度同磁場強度，觀察洛倫茲力點樣將帶電粒子屈成迴旋圓周！",
      },
      biggerIdea: {
        summary: "Magnetic force F = q(v × B) always pushes perpendicular to velocity! That means a magnetic field never speeds a particle up or slows it down—it only steers it around a circle of radius r = mv/(|q|B).",
        formula: "F = q (v × B) · r_c = m v / (|q| B) · ω_c = |q| B / m",
        note: "Notice cyclotron frequency ω_c doesn't even depend on speed—the principle behind particle cyclotrons!",
      },
      mount: (ctx) => mountLorentzCyclotron(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("physics", "u3-classical-em-optics", chapters);
})();
