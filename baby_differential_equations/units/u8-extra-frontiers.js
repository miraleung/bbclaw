/* Unit 8 (Extra Material: Ages 3–6 to PhD): Bridges, Neurons, Rockets, BZ Spirals, Kapitza & Black-Scholes — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const D = window.DiffEqLab;
  const { clamp, fmt, wrapCtx, setStatus, moveHandle, addReadout, ctrlRow, buildClippedPath, drawPlotAxes, rk4Step, canvasStage } = D;

  // 1. Extra (3-6): Climate Daisyworld Albedo Feedback
  function mountDaisyworldAlbedo(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Daisyworld planet with white and black daisies balancing temperature under changing sun", "0 0 640 400");
    ctx.stage.append(svg);

    let sunL = 1.0; // solar luminosity in [0.65, 1.45]
    let aw = 0.25, ab = 0.25; // white & black daisy area fractions
    const ag = () => Math.max(0, 1 - aw - ab);
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const sunToX = (l) => 176 + ((l - 0.65) / 0.80) * 380;
    const xToSun = (px) => clamp(Math.round((0.65 + ((px - 176) / 380) * 0.80) * 20) / 20, 0.65, 1.45);

    const hSun = ctx.handle(handleLayer, sunToX(sunL), 52, {
      color: "var(--de-amber)", r: 14, hitR: 28, label: "☀️", pulse: true,
      attrs: { "aria-label": "Drag Sun brightness L" },
      onDrag: { onMove: (px) => { sunL = xToSun(px); stepDaisies(28); ctx.sfx.tone(220 + sunL * 140, 0.04); render(); } },
    });

    function computeState() {
      const bare = ag();
      const albedo = aw * 0.75 + ab * 0.25 + bare * 0.50;
      const Tplanet = 58 * sunL * (1 - albedo) - 2; // cozy Earth-like scaling ~22C at L=1
      const Tw = Tplanet - 18 * (0.75 - albedo);
      const Tb = Tplanet + 18 * (albedo - 0.25);
      const beta = (T) => Math.max(0, 1 - ((22.5 - T) / 17.5) ** 2);
      return { albedo, Tplanet, Tw, Tb, bw: beta(Tw), bb: beta(Tb) };
    }

    function stepDaisies(iters = 20) {
      const gamma = 0.25, dt = 0.2;
      for (let i = 0; i < iters; i++) {
        const { bw, bb } = computeState();
        const empty = Math.max(0.02, 1 - aw - ab);
        aw = clamp(aw + dt * aw * (empty * bw - gamma), 0.01, 0.85);
        ab = clamp(ab + dt * ab * (empty * bb - gamma), 0.01, 0.85);
        if (aw + ab > 0.92) {
          const s = 0.92 / (aw + ab);
          aw *= s; ab *= s;
        }
      }
    }

    function render() {
      stepDaisies(24);
      const st = computeState();
      const bareT = 58 * sunL * 0.50 - 2;
      drawLayer.replaceChildren();

      ctx.shape(drawLayer, "rect", { x: 24, y: 20, width: 592, height: 356, rx: 18, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "text", { x: 46, y: 57, "font-size": 13, "font-weight": 800, fill: "var(--de-amber)" }, `Sun: ${Math.round(sunL * 100)}%`);
      ctx.shape(drawLayer, "line", { x1: 176, y1: 52, x2: 556, y2: 52, stroke: "var(--de-grid)", "stroke-width": 6, "stroke-linecap": "round" });

      // Planet circle
      const cx = 210, cy = 228, R = 104;
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--de-mint-fill)", stroke: "var(--de-mint)", "stroke-width": 3 });
      const nW = Math.round(aw * 24), nB = Math.round(ab * 24);
      for (let i = 0; i < nW; i++) {
        const ang = (i / Math.max(1, nW)) * Math.PI * 2;
        const rr = 28 + (i % 3) * 24;
        ctx.shape(drawLayer, "circle", { cx: (cx + Math.cos(ang) * rr).toFixed(1), cy: (cy + Math.sin(ang) * rr).toFixed(1), r: 8, fill: "#ffffff", stroke: "var(--de-axis)", "stroke-width": 1.5 });
      }
      for (let i = 0; i < nB; i++) {
        const ang = (i / Math.max(1, nB)) * Math.PI * 2 + 0.4;
        const rr = 20 + ((i + 1) % 3) * 25;
        ctx.shape(drawLayer, "circle", { cx: (cx + Math.cos(ang) * rr).toFixed(1), cy: (cy + Math.sin(ang) * rr).toFixed(1), r: 8, fill: "#1e293b", stroke: "var(--de-amber)", "stroke-width": 1.5 });
      }

      // Right temperature meter bars: With Daisies vs Dead Planet
      const barBase = 330;
      const tToH = (T) => clamp((T / 50) * 190, 12, 190);
      for (const [bx, T, lbl, col] of [
        [410, st.Tplanet, "With Daisies", "var(--de-mint)"],
        [520, bareT, "No Daisies", bareT > 30 || bareT < 14 ? "var(--de-coral)" : "var(--de-blue)"],
      ]) {
        const bh = tToH(T);
        ctx.shape(drawLayer, "rect", { x: bx - 30, y: (barBase - bh).toFixed(1), width: 60, height: bh.toFixed(1), rx: 10, fill: col });
        ctx.shape(drawLayer, "text", { x: bx, y: (barBase - bh - 10).toFixed(1), "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: col }, `${Math.round(T)}°C`);
        ctx.shape(drawLayer, "text", { x: bx, y: barBase + 22, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--de-ink)" }, lbl);
      }

      moveHandle(hSun, sunToX(sunL), 52);
      addReadout(ctx, [
        ["Planet Temp", `${fmt(st.Tplanet, 1)}°C (Bare: ${fmt(bareT, 1)}°C)`, "var(--de-mint)"],
        ["White / Black Daisies", `${Math.round(aw * 100)}% / ${Math.round(ab * 100)}%`],
      ]);
      setStatus(ctx, `Living daisies regulate planet at ${fmt(st.Tplanet, 1)}°C (bare rock would be ${fmt(bareT, 1)}°C)!`);
    }

    const whiteBtn = ctx.btn("🌼 +White Daisies", () => { aw = clamp(aw + 0.15, 0.01, 0.8); ctx.sfx.pop(); render(); });
    const blackBtn = ctx.btn("🌻 +Black Daisies", () => { ab = clamp(ab + 0.15, 0.01, 0.8); ctx.sfx.pop(); render(); });
    const resetBtn = ctx.btn("↺ Reset", () => { sunL = 1.0; aw = 0.25; ab = 0.25; ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [whiteBtn, blackBtn, resetBtn]);
    render();
  }

  // 2. Extra (7-12): Tacoma Narrows Bridge Aeroelastic Flutter
  function mountBridgeFlutter(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Bridge deck twisting under wind aeroelastic flutter past critical wind speed", "0 0 640 400");
    ctx.stage.append(svg);

    let windU = 1.15; // critical threshold U_crit = 1.0 when damper=0
    let damper = 0.0;
    let th = 0.14, om = 0, t = 0, playing = true, rafId = 0, lastTs = 0, hist = [];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const uToX = (u) => 176 + ((u - 0.3) / 1.3) * 380;
    const xToU = (px) => clamp(Math.round((0.3 + ((px - 176) / 380) * 1.3) * 20) / 20, 0.3, 1.6);

    const hWind = ctx.handle(handleLayer, uToX(windU), 48, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "💨", pulse: true,
      attrs: { "aria-label": "Drag wind speed U" },
      onDrag: { onMove: (px) => { windU = xToU(px); ctx.sfx.tone(200 + windU * 140, 0.04); render(); } },
    });

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      const cEff = 0.55 + damper - 0.55 * windU; // negative damping past U > 1 + damper/0.55
      const sub = dt / 4;
      for (let i = 0; i < 4; i++) {
        // cubic nonlinear stiffening keeps amplitude bounded smoothly on screen
        [th, om] = rk4Step((_, [a, b]) => [b, -9.0 * a - 12 * a * a * a - cEff * b], 0, [th, om], sub);
      }
      th = clamp(th, -0.75, 0.75);
      t += dt;
      hist.push(th);
      if (hist.length > 140) hist.shift();
      render();
      rafId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 20, width: 592, height: 356, rx: 18, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "text", { x: 46, y: 53, "font-size": 13, "font-weight": 800, fill: "var(--de-amber)" }, `Wind U = ${fmt(windU, 2)}`);
      ctx.shape(drawLayer, "line", { x1: 176, y1: 48, x2: 556, y2: 48, stroke: "var(--de-grid)", "stroke-width": 6, "stroke-linecap": "round" });

      const cEff = 0.55 + damper - 0.55 * windU;
      const flutter = cEff < 0;

      // Cross-section of bridge deck twisting at angle th
      const bx = 170, by = 225;
      const deg = (th * 180) / Math.PI;
      ctx.shape(drawLayer, "rect", {
        x: bx - 95, y: by - 12, width: 190, height: 24, rx: 6,
        fill: flutter ? "var(--de-coral-fill)" : "var(--de-mint-fill)",
        stroke: flutter ? "var(--de-coral)" : "var(--de-mint)", "stroke-width": 3,
        transform: `rotate(${deg.toFixed(1)} ${bx} ${by})`,
      });
      ctx.shape(drawLayer, "circle", { cx: bx, cy: by, r: 5, fill: "var(--de-axis)" });

      const plot = { x0: 310, y0: 84, w: 286, h: 256 };
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 5, yRows: 4, xLabel: "Time", yLabel: "Twist θ(t)" });
      const mid = plot.y0 + plot.h / 2;
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: mid, x2: plot.x0 + plot.w, y2: mid, stroke: "var(--de-axis)", "stroke-width": 1.2 });
      if (hist.length > 1) {
        const pts = hist.map((val, i) => [plot.x0 + (i / 140) * plot.w, mid - val * 145]);
        ctx.shape(drawLayer, "path", {
          d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h),
          fill: "none", stroke: flutter ? "var(--de-coral)" : "var(--de-mint)", "stroke-width": 3,
        });
      }

      moveHandle(hWind, uToX(windU), 48);
      addReadout(ctx, [
        ["Wind U / Damper", `${fmt(windU, 2)} / ${fmt(damper, 2)}`],
        ["Effective Damping", fmt(cEff, 2), flutter ? "var(--de-coral)" : "var(--de-mint)"],
        ["Bridge State", flutter ? "Aeroelastic Flutter! ⚠️" : "Calm & Safe ✓"],
      ]);
      setStatus(ctx, flutter ? "Negative damping c_eff < 0: wind feeds twisting flutter!" : "Bridge deck damped safely!");
    }

    const dampBtn = ctx.btn("🛡️ Toggle Tuned Damper", () => {
      damper = damper > 0 ? 0 : 0.45;
      if (Math.abs(th) < 0.05) th = 0.14;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    const resetBtn = ctx.btn("↺ Gust Tap", () => { th = 0.18; om = 0.4; hist = []; ctx.sfx.whoosh(); render(); });

    ctrlRow(ctx, [dampBtn, resetBtn]);
    rafId = requestAnimationFrame(tick);
    render();
  }

  // 3. Extra (HS): Traffic Jam Shockwave Formation
  function mountTrafficJamShockwave(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Ring-road car-following ODE showing backward-moving phantom traffic shockwave", "0 0 640 400");
    ctx.stage.append(svg);

    const N = 18;
    const L = 18; // ring circumference
    let sens = 1.6; // driver reaction sensitivity a
    let x = [], v = [];
    let playing = true, rafId = 0, lastTs = 0;

    const cx = 320, cy = 200, R = 140;

    function initCars() {
      x = Array.from({ length: N }, (_, i) => (i / N) * L);
      v = Array.from({ length: N }, () => 0.72);
      v[0] = 0.25; // tiny brake tap perturbation!
    }

    function stepCars(dt) {
      const nextX = x.slice(), nextV = v.slice();
      for (let i = 0; i < N; i++) {
        const front = (i + 1) % N;
        const gap = ((x[front] - x[i]) % L + L) % L;
        const vOpt = Math.tanh(gap - 0.65) + Math.tanh(0.65);
        const acc = sens * (clamp(vOpt * 0.65, 0, 1.3) - v[i]);
        nextV[i] = clamp(v[i] + dt * acc, 0.05, 1.4);
        nextX[i] = (x[i] + dt * nextV[i]) % L;
      }
      x = nextX; v = nextV;
    }

    const drawLayer = ctx.shape(svg, "g", { class: "de-clickable" });
    drawLayer.addEventListener("click", () => { v[0] = 0.1; ctx.sfx.pop(); render(); });

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      stepCars(dt * 1.4);
      render();
      rafId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx, cy, r: R + 22, fill: "none", stroke: "var(--de-grid)", "stroke-width": 2 });
      ctx.shape(drawLayer, "circle", { cx, cy, r: R - 22, fill: "none", stroke: "var(--de-grid)", "stroke-width": 2 });
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--de-panel-stroke)", "stroke-width": 36, opacity: 0.45 });

      let minV = 2, maxV = 0;
      for (let i = 0; i < N; i++) {
        minV = Math.min(minV, v[i]);
        maxV = Math.max(maxV, v[i]);
        const ang = (x[i] / L) * Math.PI * 2 - Math.PI / 2;
        const px = cx + Math.cos(ang) * R, py = cy + Math.sin(ang) * R;
        const col = v[i] < 0.42 ? "var(--de-coral)" : v[i] < 0.72 ? "var(--de-amber)" : "var(--de-mint)";
        ctx.shape(drawLayer, "circle", { cx: px.toFixed(1), cy: py.toFixed(1), r: 10, fill: col, stroke: "var(--de-panel)", "stroke-width": 2 });
      }
      D.callout(ctx, drawLayer, cx, cy, `Min Speed: ${fmt(minV, 2)}`, { fontSize: 13 });

      addReadout(ctx, [
        ["Sensitivity a", fmt(sens, 1), "var(--de-amber)"],
        ["Slowest / Fastest", `${fmt(minV, 2)} / ${fmt(maxV, 2)}`],
        ["Wave", minV < 0.45 ? "Jam Traveling Backward! 🔴" : "Smooth Ring Flow 🟢"],
      ]);
      setStatus(ctx, minV < 0.45 ? "Phantom jam! Red slow zone marches backward around ring." : "Tap Brake Tap or road to trigger a stop-and-go jam wave!");
    }

    const brakeBtn = ctx.btn("🛑 Brake Tap!", () => { v[0] = 0.08; ctx.sfx.pop(); render(); }, { primary: true });
    const sensChips = ctx.chipGroup([["0.8", "Calm a=0.8"], ["1.6", "Sharp a=1.6"], ["2.4", "Tailgate a=2.4"]], "1.6", (val) => { sens = Number(val); render(); });
    const resetBtn = ctx.btn("↺ Smooth Ring", () => { initCars(); ctx.sfx.whoosh(); render(); });

    initCars();
    ctrlRow(ctx, [sensChips]);
    ctrlRow(ctx, [brakeBtn, resetBtn]);
    rafId = requestAnimationFrame(tick);
    render();
  }

  // 4. Extra (HS): RLC Nonlinear Chua Chaos Circuit
  function mountRlcChuaChaos(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const { g2d, svg, cssVar } = canvasStage(ctx, "Chua RLC nonlinear diode double-scroll chaotic attractor canvas");

    let alpha = 9.2; // conductance ratio C2/C1 (~alpha in dimensionless Chua)
    const beta = 14.3, m0 = -1.143, m1 = -0.714;
    const box = { x0: 46, y0: 32, w: 548, h: 322 };
    const aToX = (a) => box.x0 + ((a - 7.5) / 3.0) * box.w;
    const xToA = (px) => clamp(Math.round((7.5 + ((px - box.x0) / box.w) * 3.0) * 10) / 10, 7.5, 10.5);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hAlpha = ctx.handle(handleLayer, aToX(alpha), box.y0 + box.h, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "G", pulse: true,
      attrs: { "aria-label": "Drag Chua conductance parameter" },
      onDrag: { onMove: (px) => { alpha = xToA(px); ctx.sfx.tone(220 + (alpha - 7) * 60, 0.04); render(); } },
    });

    const chuaF = (x) => m1 * x + 0.5 * (m0 - m1) * (Math.abs(x + 1) - Math.abs(x - 1));

    function render() {
      let x = 0.7, y = 0.0, z = 0.0;
      const dt = 0.015, pts = [];
      for (let i = 0; i < 2400; i++) {
        [x, y, z] = rk4Step((_, [xx, yy, zz]) => [alpha * (yy - xx - chuaF(xx)), xx - yy + zz, -beta * yy], 0, [x, y, z], dt);
        x = clamp(x, -4, 4); y = clamp(y, -2, 2); z = clamp(z, -6, 6);
        if (i > 400) pts.push([box.x0 + box.w / 2 + x * 96, box.y0 + box.h / 2 - y * 220]);
      }

      if (g2d) {
        g2d.clearRect(0, 0, 640, 400);
        g2d.save();
        g2d.beginPath();
        g2d.rect(box.x0, box.y0, box.w, box.h);
        g2d.clip();
        g2d.beginPath();
        pts.forEach(([px, py], i) => { if (i === 0) g2d.moveTo(px, py); else g2d.lineTo(px, py); });
        g2d.strokeStyle = cssVar("--de-violet", "#5b21b6");
        g2d.lineWidth = 1.6;
        g2d.globalAlpha = 0.85;
        g2d.stroke();
        g2d.restore();
      }

      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, box, { xCols: 6, yRows: 4, xLabel: "Capacitor v₁", yLabel: "Capacitor v₂" });
      moveHandle(hAlpha, aToX(alpha), box.y0 + box.h);

      addReadout(ctx, [
        ["Conductance α", fmt(alpha, 1), "var(--de-amber)"],
        ["Regime", alpha < 8.4 ? "Period-1/2 Orbit" : "Double-Scroll Chaos! 🌀"],
        ["Components", "2 Caps, 1 Inductor, Chua Diode"],
      ]);
      setStatus(ctx, alpha < 8.4 ? `α=${fmt(alpha, 1)}: single-scroll loop before chaos` : `α=${fmt(alpha, 1)}: Chua double-scroll chaotic attractor!`);
    }

    const aChips = ctx.chipGroup([["8", "Single Loop (8.0)"], ["8.6", "Period-Double (8.6)"], ["9.5", "Double Scroll (9.5)"]], "9.2", (v) => { alpha = Number(v); render(); });
    ctrlRow(ctx, [aChips]);
    render();
  }

  // 5. Extra (UG): Hodgkin-Huxley / FitzHugh-Nagumo Neuron Action Potential Spike
  function mountHodgkinHuxleyNeuron(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("FitzHugh-Nagumo excitable neuron voltage spike and recovery variable", "0 0 640 400");
    ctx.stage.append(svg);

    let Iext = 0.42; // stimulus current
    const plot = { x0: 56, y0: 42, w: 540, h: 294 };
    const iToX = (val) => plot.x0 + (val / 0.9) * plot.w;
    const xToI = (px) => clamp(Math.round(((px - plot.x0) / plot.w) * 0.9 * 50) / 50, 0.0, 0.9);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hCur = ctx.handle(handleLayer, iToX(Iext), plot.y0 + plot.h, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "I", pulse: true,
      attrs: { "aria-label": "Drag stimulus current I" },
      onDrag: { onMove: (px) => { Iext = xToI(px); ctx.sfx.tone(220 + Iext * 280, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 4, xLabel: "Time (ms)", yLabel: "Membrane Potential v(t)" });
      const yMid = plot.y0 + plot.h * 0.56;
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: yMid, x2: plot.x0 + plot.w, y2: yMid, stroke: "var(--de-axis)", "stroke-width": 1.2 });

      const tMax = 100, dt = 0.25, steps = Math.round(tMax / dt);
      let v = -1.1, w = -0.6;
      const vPts = [], wPts = [];
      let spikes = 0, prevV = v;
      for (let i = 0; i <= steps; i++) {
        const t = i * dt;
        const px = plot.x0 + (t / tMax) * plot.w;
        vPts.push([px, yMid - clamp(v, -2.5, 2.5) * 48]);
        wPts.push([px, yMid - clamp(w, -2.5, 2.5) * 48]);
        if (prevV < 0.8 && v >= 0.8) spikes++;
        prevV = v;
        [v, w] = rk4Step((_, [vv, ww]) => [vv - (vv ** 3) / 3 - ww + Iext, 0.08 * (vv + 0.7 - 0.8 * ww)], t, [v, w], dt);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(wPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 2.4, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(vPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-coral)", "stroke-width": 3.2 });

      moveHandle(hCur, iToX(Iext), plot.y0 + plot.h);
      addReadout(ctx, [
        ["Stimulus Current I", fmt(Iext, 2), "var(--de-amber)"],
        ["Action Potentials", String(spikes), spikes > 0 ? "var(--de-coral)" : "var(--de-muted)"],
        ["Threshold", Iext >= 0.33 ? "Firing Spikes! ⚡" : "Sub-threshold Resting"],
      ]);
      setStatus(ctx, spikes > 0 ? `I=${fmt(Iext, 2)} crosses Hopf threshold: ${spikes} action potential spikes!` : `I=${fmt(Iext, 2)} below threshold: neuron stays quiet.`);
    }

    const iChips = ctx.chipGroup([["0.18", "Quiet (0.18)"], ["0.42", "Train (0.42)"], ["0.75", "Fast Spike (0.75)"]], "0.42", (v) => { Iext = Number(v); render(); });
    ctrlRow(ctx, [iChips]);
    render();
  }

  // 6. Extra (UG): Rocket Orbital Rendezvous (Clohessy-Wiltshire)
  function mountOrbitalRendezvous(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Clohessy-Wiltshire relative orbital docking trajectory around space station", "0 0 640 400");
    ctx.stage.append(svg);

    let x0 = -1.6, y0 = -0.8; // x=radial, y=along-track
    let dvx = 0, dvy = 0; // thruster burn impulse
    const plot = { x0: 56, y0: 32, w: 540, h: 330 };
    const dom = 3.0;
    const toPx = (y, x) => [
      plot.x0 + ((-y + dom) / (2 * dom)) * plot.w,
      plot.y0 + plot.h - ((x + dom) / (2 * dom)) * plot.h,
    ];
    const toData = (px, py) => [
      clamp(Math.round((-dom + ((plot.y0 + plot.h - py) / plot.h) * 2 * dom) * 10) / 10, -2.5, 2.5),
      clamp(Math.round(-(-dom + ((px - plot.x0) / plot.w) * 2 * dom) * 10) / 10, -2.5, 2.5),
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hShip = ctx.handle(handleLayer, ...toPx(y0, x0), {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "🚀", pulse: true,
      attrs: { "aria-label": "Drag chaser spacecraft initial offset" },
      onDrag: { onMove: (px, py) => { [x0, y0] = toData(px, py); ctx.sfx.tone(240 + (x0 + 3) * 35, 0.04); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 6, xLabel: "← Ahead (Along-Track y) Behind →", yLabel: "Radial Altitude x" });
      const [sx, sy] = toPx(0, 0);
      ctx.shape(drawLayer, "line", { x1: plot.x0, y1: sy, x2: plot.x0 + plot.w, y2: sy, stroke: "var(--de-axis)", "stroke-width": 1.2 });
      ctx.shape(drawLayer, "line", { x1: sx, y1: plot.y0, x2: sx, y2: plot.y0 + plot.h, stroke: "var(--de-axis)", "stroke-width": 1.2 });

      // Integrate Clohessy-Wiltshire with n = 1
      let x = x0, y = y0, vx = dvx, vy = dvy;
      const pts = [];
      let minDist = Math.hypot(x, y);
      for (let i = 0; i < 240; i++) {
        pts.push(toPx(y, x));
        minDist = Math.min(minDist, Math.hypot(x, y));
        [x, y, vx, vy] = rk4Step((_, [xx, yy, vxx, vyy]) => [vxx, vyy, 2 * vyy + 3 * xx, -2 * vxx], 0, [x, y, vx, vy], 0.03);
        if (Math.hypot(x, y) > 8) break;
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(pts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-blue)", "stroke-width": 3.2 });
      ctx.shape(drawLayer, "circle", { cx: sx, cy: sy, r: 9, fill: "var(--de-mint)", stroke: "var(--de-panel)", "stroke-width": 2 });
      ctx.shape(drawLayer, "text", { x: sx + 12, y: sy - 10, "font-size": 12, "font-weight": 800, fill: "var(--de-mint)" }, "🛰️ Station");

      moveHandle(hShip, ...toPx(y0, x0));
      addReadout(ctx, [
        ["Burn Δv", `(ẋ=${fmt(dvx, 2)}, ẏ=${fmt(dvy, 2)})`, "var(--de-amber)"],
        ["Closest Approach", fmt(minDist, 2), minDist < 0.4 ? "var(--de-mint)" : "var(--de-blue)"],
        ["Coriolis Rule", "Forward burn lifts orbit!"],
      ]);
      setStatus(ctx, `CW Orbital Frame · Closest pass ${fmt(minDist, 2)} (tap burns to steer!)`);
    }

    const burnChips = ctx.chipGroup(
      [
        ["0|0", "Drift Δv=0"],
        ["0.45|0.25", "🔥 Radial + Up"],
        ["0|0.65", "🔥 Prograde"],
        ["0|-0.55", "🔥 Retrograde"],
      ],
      "0|0",
      (v) => { const [a, b] = v.split("|").map(Number); dvx = a; dvy = b; render(); },
    );
    const resetBtn = ctx.btn("↺ Reset", () => { x0 = -1.6; y0 = -0.8; dvx = 0; dvy = 0; burnChips.setValue("0|0"); ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [burnChips, resetBtn]);
    render();
  }

  // 7. Extra (MS): Chemical Belousov-Zhabotinsky Spiral Clock (<canvas>)
  function mountBzSpiralClock(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const { g2d, svg } = canvasStage(ctx, "2D Belousov-Zhabotinsky chemical reaction spiral wave canvas");

    const W = 52, H = 34;
    let u = new Float32Array(W * H), v = new Float32Array(W * H);
    let uN = new Float32Array(W * H), vN = new Float32Array(W * H);
    let playing = true, rafId = 0, steps = 0;
    const box = { x0: 44, y0: 26, w: 552, h: 348 };

    function seedSpirals() {
      steps = 0;
      u.fill(0); v.fill(0);
      // Asymmetric half-plane excitation nucleates clean rotating spiral waves!
      for (let y = 0; y < H; y++) {
        for (let x = 0; x < W; x++) {
          if (y === 16 && x > 14 && x < 34) u[y * W + x] = 0.9;
          if (y === 15 && x > 14 && x < 34) v[y * W + x] = 0.65;
        }
      }
      stepBZ(18);
    }

    function stepBZ(iters = 3) {
      const eps = 0.04, a = 0.84, b = 0.07, du = 0.18, dv = 0.04, dt = 0.025;
      for (let it = 0; it < iters; it++) {
        for (let y = 0; y < H; y++) {
          const ym = y === 0 ? H - 1 : y - 1, yp = y === H - 1 ? 0 : y + 1;
          for (let x = 0; x < W; x++) {
            const xm = x === 0 ? W - 1 : x - 1, xp = x === W - 1 ? 0 : x + 1;
            const i = y * W + x;
            const ui = u[i], vi = v[i];
            const lapU = u[y * W + xm] + u[y * W + xp] + u[ym * W + x] + u[yp * W + x] - 4 * ui;
            const lapV = v[y * W + xm] + v[y * W + xp] + v[ym * W + x] + v[yp * W + x] - 4 * vi;
            const fTerm = (1 / eps) * ui * (1 - ui) * (ui - (vi + b) / a);
            uN[i] = clamp(ui + dt * (du * lapU + fTerm), 0, 1);
            vN[i] = clamp(vi + dt * (dv * lapV + ui - vi), 0, 1);
          }
        }
        [u, uN] = [uN, u];
        [v, vN] = [vN, v];
        steps++;
      }
    }

    const pad = ctx.shape(svg, "rect", { x: box.x0, y: box.y0, width: box.w, height: box.h, fill: "transparent", class: "de-clickable" });
    pad.addEventListener("click", (ev) => {
      const ctm = svg.getScreenCTM();
      if (!ctm) return;
      const pt = new DOMPoint(ev.clientX, ev.clientY).matrixTransform(ctm.inverse());
      const gx = clamp(Math.floor(((pt.x - box.x0) / box.w) * W), 2, W - 3);
      const gy = clamp(Math.floor(((pt.y - box.y0) / box.h) * H), 2, H - 3);
      for (let dx = -3; dx <= 3; dx++) u[gy * W + ((gx + dx + W) % W)] = 0.95;
      ctx.sfx.tone(280, 0.04);
      render();
    });

    function tick() {
      if (!playing) { rafId = 0; return; }
      stepBZ(2);
      render();
      rafId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      if (g2d) {
        g2d.clearRect(0, 0, 640, 400);
        const cw = box.w / W, ch = box.h / H;
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const uu = clamp(u[y * W + x], 0, 1), vv = clamp(v[y * W + x], 0, 1);
            const r = Math.round(28 + uu * 195);
            const g = Math.round(45 + vv * 145);
            const b = Math.round(135 + uu * 100 - vv * 50);
            g2d.fillStyle = `rgb(${r},${g},${b})`;
            g2d.fillRect(box.x0 + x * cw, box.y0 + y * ch, Math.ceil(cw), Math.ceil(ch));
          }
        }
      }
      addReadout(ctx, [
        ["Reaction Clock", "Barkley Excitable BZ"],
        ["Time Steps", String(steps)],
        ["Tip", "Tap petri dish to nucleate waves!"],
      ]);
      setStatus(ctx, "Rotating Belousov-Zhabotinsky spiral waves! Tap dish to spark a new wave.");
    }

    const playBtn = ctx.btn("⏸ Pause", () => {
      playing = !playing;
      playBtn.textContent = playing ? "⏸ Pause" : "▶ React";
      if (playing && !rafId) rafId = requestAnimationFrame(tick);
    }, { primary: true });
    const resetBtn = ctx.btn("↺ New Spiral", () => { seedSpirals(); ctx.sfx.whoosh(); render(); });

    seedSpirals();
    ctrlRow(ctx, [playBtn, resetBtn]);
    rafId = requestAnimationFrame(tick);
    render();
  }

  // 8. Extra (MS): Challenge Lab: Stabilize an Inverted Kapitza Pendulum
  function mountKapitzaPendulum(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Inverted Kapitza pendulum stabilized upside down by high-frequency pivot vibration", "0 0 640 400");
    ctx.stage.append(svg);

    let shakeAmp = 0.28; // dimensionless a/L
    let shakeOmega = 18; // high-frequency drive omega (crit ~ sqrt(2)/(a/L) ≈ 5.1, so > 6 stabilizes!)
    let th = Math.PI - 0.24; // near upright pi = 180 deg!
    let om = 0, t = 0;
    let playing = true, rafId = 0, lastTs = 0;

    const potBox = { x0: 320, y0: 44, w: 288, h: 292 };
    const omToX = (w) => 176 + ((w - 2) / 22) * 380;
    const xToOm = (px) => clamp(Math.round(2 + ((px - 176) / 380) * 22), 2, 24);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hOm = ctx.handle(handleLayer, omToX(shakeOmega), 358, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "ω", pulse: true,
      attrs: { "aria-label": "Drag vertical shake frequency omega" },
      onDrag: { onMove: (px) => { shakeOmega = xToOm(px); ctx.sfx.tone(180 + shakeOmega * 15, 0.04); render(); } },
    });

    function tick(ts) {
      if (!playing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.04, (ts - lastTs) / 1000);
      lastTs = ts;
      const sub = dt / 10;
      for (let i = 0; i < 10; i++) {
        // Exact fast-pivot equation: th'' + (1 + a*omega^2*cos(omega*t))*sin(th) + 0.35*th' = 0
        [th, om] = rk4Step((tt, [a, b]) => [b, -(1 + shakeAmp * shakeOmega * shakeOmega * Math.cos(shakeOmega * tt)) * Math.sin(a) - 0.35 * b], t, [th, om], sub);
        t += sub;
      }
      render();
      rafId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { playing = false; if (rafId) cancelAnimationFrame(rafId); });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 24, width: 276, height: 312, rx: 16, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)", "stroke-width": 1.3 });

      const pivX = 162, pivY = 190 + Math.cos(shakeOmega * t) * 16;
      const L = 104;
      const bobX = pivX + L * Math.sin(th), bobY = pivY + L * Math.cos(th);
      const kapK = 0.5 * (shakeAmp * shakeOmega) ** 2;
      const uprightStable = kapK > 1.0;

      ctx.shape(drawLayer, "line", { x1: pivX, y1: pivY, x2: bobX.toFixed(1), y2: bobY.toFixed(1), stroke: "var(--de-axis)", "stroke-width": 4 });
      ctx.shape(drawLayer, "circle", { cx: pivX, cy: pivY.toFixed(1), r: 7, fill: "var(--de-amber)" });
      ctx.shape(drawLayer, "circle", { cx: bobX.toFixed(1), cy: bobY.toFixed(1), r: 16, fill: uprightStable ? "var(--de-mint)" : "var(--de-coral)" });

      // Right effective potential V_eff(theta) = -cos(th) + 0.5 * (a*omega*sin(th))^2 / 2
      drawPlotAxes(ctx, drawLayer, potBox, { xCols: 6, yRows: 4, xLabel: "Angle θ (π = Up!)", yLabel: "Effective V_eff(θ)" });
      const potPts = [];
      for (let i = 0; i <= 100; i++) {
        const a = (i / 100) * Math.PI * 2;
        const vEff = -Math.cos(a) + 0.5 * kapK * Math.sin(a) ** 2;
        potPts.push([potBox.x0 + (a / (Math.PI * 2)) * potBox.w, potBox.y0 + potBox.h - 24 - clamp((vEff + 1.2) / 5.5, 0, 1) * (potBox.h - 40)]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(potPts, potBox.x0, potBox.y0, potBox.x0 + potBox.w, potBox.y0 + potBox.h), fill: "none", stroke: "var(--de-blue)", "stroke-width": 3 });
      const normTh = ((th % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      const curV = -Math.cos(normTh) + 0.5 * kapK * Math.sin(normTh) ** 2;
      ctx.shape(drawLayer, "circle", {
        cx: (potBox.x0 + (normTh / (Math.PI * 2)) * potBox.w).toFixed(1),
        cy: (potBox.y0 + potBox.h - 24 - clamp((curV + 1.2) / 5.5, 0, 1) * (potBox.h - 40)).toFixed(1),
        r: 6, fill: "var(--de-amber)",
      });

      ctx.shape(drawLayer, "rect", { x: 24, y: 342, width: 584, height: 34, rx: 10, fill: "var(--de-panel)", stroke: "var(--de-panel-stroke)" });
      ctx.shape(drawLayer, "text", { x: 40, y: 363, "font-size": 12.5, "font-weight": 800, fill: "var(--de-amber)" }, `Shake ω = ${shakeOmega}`);
      ctx.shape(drawLayer, "line", { x1: 176, y1: 358, x2: 556, y2: 358, stroke: "var(--de-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(hOm, omToX(shakeOmega), 358);

      const deg = Math.round((normTh * 180) / Math.PI);
      addReadout(ctx, [
        ["Shake Freq ω", String(shakeOmega), "var(--de-amber)"],
        ["½(aω)² (> 1 = Stable!)", fmt(kapK, 2), uprightStable ? "var(--de-mint)" : "var(--de-coral)"],
        ["Angle θ (180°=Up)", `${deg}°`],
      ]);
      setStatus(ctx, uprightStable ? `½(aω)² = ${fmt(kapK, 2)} > 1: Inverted state at 180° is a stable valley!` : "Too slow! Pendulum falls down until ½(aω)² > 1.", uprightStable ? "good" : "");
    }

    const nudgeBtn = ctx.btn("👆 Nudge Near Top", () => { th = Math.PI - 0.28; om = 0.2; ctx.sfx.pop(); render(); }, { primary: true });
    const wChips = ctx.chipGroup([["3", "Slow ω=3 (Falls)"], ["12", "Fast ω=12"], ["20", "Turbo ω=20"]], "18", (v) => { shakeOmega = Number(v); th = Math.PI - 0.24; om = 0; render(); });
    ctrlRow(ctx, [wChips, nudgeBtn]);
    rafId = requestAnimationFrame(tick);
    render();
  }

  // 9. Extra (PhD): Black-Scholes Heat-Equation Transform
  function mountBlackScholesHeat(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Black-Scholes call option price diffusing smoothly above intrinsic payoff kink", "0 0 640 400");
    ctx.stage.append(svg);

    let sigma = 0.35; // volatility
    let T = 0.8; // time to expiry
    const K = 50, r = 0.04;
    const plot = { x0: 56, y0: 42, w: 540, h: 294 };
    const sMin = 20, sMax = 80;
    const sToPx = (S) => plot.x0 + ((S - sMin) / (sMax - sMin)) * plot.w;
    const cToPy = (C) => plot.y0 + plot.h - 14 - (clamp(C, 0, 35) / 35) * (plot.h - 24);
    const sigToX = (s) => plot.x0 + ((s - 0.05) / 0.65) * plot.w;
    const xToSig = (px) => clamp(Math.round((0.05 + ((px - plot.x0) / plot.w) * 0.65) * 20) / 20, 0.05, 0.70);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const hSig = ctx.handle(handleLayer, sigToX(sigma), plot.y0 + plot.h, {
      color: "var(--de-amber)", r: 13, hitR: 26, label: "σ", pulse: true,
      attrs: { "aria-label": "Drag volatility sigma" },
      onDrag: { onMove: (px) => { sigma = xToSig(px); ctx.sfx.tone(240 + sigma * 220, 0.04); render(); } },
    });

    function normCdf(x) {
      const sign = x >= 0 ? 1 : -1;
      const ax = Math.abs(x) / Math.SQRT2;
      const t = 1 / (1 + 0.3275911 * ax);
      const erf = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-ax * ax);
      return 0.5 * (1 + sign * erf);
    }

    function callPrice(S) {
      if (T <= 1e-4) return Math.max(0, S - K);
      const volRootT = sigma * Math.sqrt(T);
      const d1 = (Math.log(S / K) + (r + 0.5 * sigma * sigma) * T) / volRootT;
      const d2 = d1 - volRootT;
      return S * normCdf(d1) - K * Math.exp(-r * T) * normCdf(d2);
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlotAxes(ctx, drawLayer, plot, { xCols: 6, yRows: 5, xLabel: "Stock Price S", yLabel: "Option Price V(S, t)" });

      const kinkPts = [], bsPts = [];
      for (let i = 0; i <= 120; i++) {
        const S = sMin + (i / 120) * (sMax - sMin);
        kinkPts.push([sToPx(S), cToPy(Math.max(0, S - K))]);
        bsPts.push([sToPx(S), cToPy(callPrice(S))]);
      }
      ctx.shape(drawLayer, "path", { d: buildClippedPath(kinkPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-grid)", "stroke-width": 2.6, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "path", { d: buildClippedPath(bsPts, plot.x0, plot.y0, plot.x0 + plot.w, plot.y0 + plot.h), fill: "none", stroke: "var(--de-mint)", "stroke-width": 3.6 });

      const atm = callPrice(K);
      ctx.shape(drawLayer, "circle", { cx: sToPx(K), cy: cToPy(atm), r: 5.5, fill: "var(--de-amber)" });
      moveHandle(hSig, sigToX(sigma), plot.y0 + plot.h);

      addReadout(ctx, [
        ["Volatility σ / Expiry T", `${fmt(sigma, 2)} / ${fmt(T, 1)} yr`, "var(--de-amber)"],
        ["Heat Time τ = ½σ²T", fmt(0.5 * sigma * sigma * T, 3), "var(--de-mint)"],
        ["At-the-Money V(50)", `$${fmt(atm, 2)}`],
      ]);
      setStatus(ctx, `Diffusion time τ = ½σ²T = ${fmt(0.5 * sigma * sigma * T, 3)} melts the payoff kink!`);
    }

    const tChips = ctx.chipGroup([["0.1", "T=0.1 yr"], ["0.8", "T=0.8 yr"], ["2", "T=2.0 yr"]], "0.8", (v) => { T = Number(v); render(); });
    const resetBtn = ctx.btn("↺ Reset", () => { sigma = 0.35; T = 0.8; tChips.setValue("0.8"); ctx.sfx.whoosh(); render(); });
    ctrlRow(ctx, [tChips, resetBtn]);
    render();
  }

  S.registerUnit("differential_equations", "u8-extra-frontiers", [
    {
      id: "extra-daisyworld-albedo",
      tier: "3-6",
      isExtra: true,
      icon: "🌼",
      title: "Daisyworld Climate Balance",
      prompt: "Drag sun brightness! White daisies cool and black daisies warm to keep Earth cozy.",
      speech: {
        en: "Drag the bright sun! White daisies bounce sunlight away to cool the planet, while black daisies soak up heat.",
        fr: "Fais glisser la luminosité du soleil ! Les marguerites blanches refroidissent la planète et les noires la réchauffent.",
        zh: "拖动太阳亮度！白雏菊反射阳光给地球降温，黑雏菊吸收阳光保暖，生命一起稳住气候！",
        yue: "拖動太陽亮度！白雛菊反射陽光幫地球降溫，黑雛菊吸收陽光保暖，生命一齊穩住氣候！",
      },
      biggerIdea: {
        summary: "James Lovelock's Daisyworld shows how life and temperature form a self-regulating differential feedback loop: cool early sun favors dark daisies that warm the globe; hot sun favors bright daisies that cool it!",
        formula: "dA_w/dt = A_w ((1 − A_w − A_b) β(T_w) − γ)",
        note: "Without daisies, the barren planet temperature swings wildly with solar luminosity.",
      },
      mount: mountDaisyworldAlbedo,
    },
    {
      id: "extra-bridge-flutter",
      tier: "7-12",
      isExtra: true,
      icon: "🌉",
      title: "Tacoma Bridge Wind Flutter",
      prompt: "Drag wind speed U past critical flutter! Negative damping twists the deck unless damped.",
      speech: {
        en: "Drag wind speed higher and toggle the tuned damper! Past critical wind, negative damping pumps energy into wild twisting.",
        fr: "Augmente la vitesse du vent pour voir le flottement aéroélastique du pont, puis active l'amortisseur !",
        zh: "把风速拖高并试试阻尼器！风速超过临界值后，气动负阻尼会不断往桥面扭转注入能量。",
        yue: "將風速拖高再試下阻尼器！風速超過臨界值之後，氣動負阻尼會不斷往橋面扭轉注入能量。",
      },
      biggerIdea: {
        summary: "In 1940, wind eddies matched the Tacoma Narrows bridge's twisting rhythm, turning air resistance into negative damping (c_eff < 0) so small twists grew into violent flutter!",
        formula: "θ'' + (c − γU) θ' + ω₀² θ = 0   (flutter when γU > c)",
        note: "Modern suspension bridges use open trusses and tuned mass dampers to keep c_eff positive.",
      },
      mount: mountBridgeFlutter,
    },
    {
      id: "extra-traffic-jam-shockwave",
      tier: "hs",
      isExtra: true,
      icon: "🚗",
      title: "Phantom Traffic Shockwave",
      prompt: "Tap Brake Tap on one car! Watch a tiny slow-down ripple backward into a jam wave.",
      speech: {
        en: "Tap Brake Tap to slow one car slightly! Watch a red traffic jam ripple backward around the circular highway.",
        fr: "Freine brièvement une voiture pour voir une onde de bouchon se propager à contre-sens sur l'anneau !",
        zh: "点一下轻踩刹车！哪怕只有一辆车稍微减速，整条环形公路都会传出一列向后退的幽灵堵车波。",
        yue: "撳一下輕踩煞車！就算只係一架車稍微減速，成條環形公路都會傳出向後退嘅幽靈塞車波。",
      },
      biggerIdea: {
        summary: "Each driver adjusts speed toward a spacing-dependent target V(Δx_i). Above critical density and reaction sharpness, tiny taps amplify into backward-traveling stop-and-go shockwaves!",
        formula: "v̇_i = a (V(Δx_i) − v_i)",
        note: "Notice individual cars drive clockwise while the red traffic jam travels counter-clockwise!",
      },
      mount: mountTrafficJamShockwave,
    },
    {
      id: "extra-rlc-chua-chaos",
      tier: "hs",
      isExtra: true,
      icon: "🔌",
      title: "Chua RLC Chaos Circuit",
      prompt: "Drag circuit conductance G! Watch voltage loops split into Chua's double-scroll chaos.",
      speech: {
        en: "Drag conductance alpha! A simple nonlinear resistor inside an RLC circuit produces Chua's double-scroll chaotic attractor.",
        fr: "Fais glisser la conductance alpha pour voir apparaître le double rouleau chaotique du circuit de Chua !",
        zh: "拖动电路电导参数 α！仅靠电容、电感和一只非线性蔡氏二极管，就能产生著名的双涡旋混沌吸引子。",
        yue: "拖動電路電導參數 α！淨係靠電容、電感同一隻非線性蔡氏二極管，就可以產生著名嘅雙渦旋混沌吸引子。",
      },
      biggerIdea: {
        summary: "Leon Chua built the simplest electronic circuit capable of true chaos in 1983 using just linear capacitors, an inductor, a resistor, and one piecewise-linear active Chua diode.",
        formula: "C₁ v̇₁ = G(v₂ − v₁) − f(v₁),   C₂ v̇₂ = G(v₁ − v₂) + i_L,   L i̇_L = −v₂",
        note: "As α rises, the circuit undergoes period-doubling bifurcations before jumping between two scrolls.",
      },
      mount: mountRlcChuaChaos,
    },
    {
      id: "extra-hodgkin-huxley-neuron",
      tier: "ug",
      isExtra: true,
      icon: "🧠",
      title: "Neuron Action Potential Spike",
      prompt: "Drag stimulus current I past threshold! Watch the excitable nerve fire a sharp action spike.",
      speech: {
        en: "Drag stimulus current I past threshold! Below threshold the neuron rests quietly; above it, sodium and potassium currents fire rhythmic action potentials.",
        fr: "Augmente le courant I au-delà du seuil pour déclencher un train de potentiels d'action neuronaux !",
        zh: "把刺激电流 I 拖过阈值！低于阈值时神经元保持静息，超过阈值立刻爆发出清脆的动作电位脉冲。",
        yue: "將刺激電流 I 拖過閾值！低過閾值嗰陣神經元保持靜息，超過閾值即刻爆發出清脆嘅動作電位脈衝。",
      },
      biggerIdea: {
        summary: "The FitzHugh–Nagumo model distills Hodgkin–Huxley's Nobel-winning nerve equations into fast voltage excitation v and slow refractory recovery w—capturing all-or-nothing brain spikes!",
        formula: "v̇ = v − v³/3 − w + I,   ẇ = ε(v + a − b w)",
        note: "Each spike resets via a slow recovery loop before the neuron can fire again (refractory period).",
      },
      mount: mountHodgkinHuxleyNeuron,
    },
    {
      id: "extra-orbital-rendezvous",
      tier: "ug",
      isExtra: true,
      icon: "🚀",
      title: "Rocket Clohessy-Wiltshire",
      prompt: "Drag spacecraft start and fire thrusters! Discover why Coriolis forces curve orbital docking.",
      speech: {
        en: "Drag the spacecraft and test Radial vs Prograde burns! In orbit, pushing forward makes you climb higher and fall behind!",
        fr: "Déplace le vaisseau et teste les poussées : en orbite, accélérer vers l'avant fait monter et ralentir !",
        zh: "拖动飞船位置并测试径向与顺行点火！在轨道力学里，往前加速反而会抬高轨道并落后！",
        yue: "拖動飛船位置同測試徑向同順行點火！喺軌道力學入面，向前加速反而會抬高軌道同落後！",
      },
      biggerIdea: {
        summary: "Linearizing Newton's gravity in a rotating frame yields the Clohessy–Wiltshire equations. Because higher orbits move slower, firing forward lifts you up and drifts you backward!",
        formula: "ẍ − 2n ẏ − 3n² x = F_x,   ÿ + 2n ẋ = F_y",
        note: "Astronauts use two-impulse Hohmann transfers rather than pointing the nose straight at the station.",
      },
      mount: mountOrbitalRendezvous,
    },
    {
      id: "extra-bz-spiral-clock",
      tier: "ms",
      isExtra: true,
      icon: "🌀",
      title: "Belousov-Zhabotinsky Spirals",
      prompt: "Tap the petri dish to break a chemical wave! Watch self-healing rotating spirals sweep out.",
      speech: {
        en: "Tap anywhere in the chemical dish to spark new wavefronts! Excitable Belousov-Zhabotinsky waves heal into rotating spirals.",
        fr: "Touche la boîte pour briser le front chimique : des spirales auto-entretenues tournent sans fin !",
        zh: "点一下培养皿激发新的化学波！B-Z 振荡反应会自动卷曲成永不停歇的旋转螺旋波。",
        yue: "撳一下培養皿激發新嘅化學波！B-Z 振盪反應會自動捲曲成永不停歇嘅旋轉螺旋波。",
      },
      biggerIdea: {
        summary: "Once thought impossible by thermodynamics, the Belousov–Zhabotinsky chemical clock oscillates vividly—and in 2D spatial dishes, broken wavefronts curl into rotating spiral pacemakers!",
        formula: "u_t = D_u∇²u + ε⁻¹ u(1−u)(u − (v+b)/a),   v_t = D_v∇²v + u − v",
        note: "The very same spiral-wave PDE dynamics govern arrhythmias in human heart muscle!",
      },
      mount: mountBzSpiralClock,
    },
    {
      id: "extra-kapitza-pendulum",
      tier: "ms",
      isExtra: true,
      icon: "🙃",
      title: "Challenge: Kapitza Pendulum",
      prompt: "Shake the pivot super fast! Balance the pendulum upside down at θ = 180°!",
      speech: {
        en: "Drag shake frequency omega higher! Fast vertical vibration creates an upside-down effective valley that balances the pendulum straight up!",
        fr: "Secoue le pivot très vite en augmentant oméga : le pendule inversé de Kapitza tient debout à l'envers !",
        zh: "把垂直振动频率 ω 调高！当上下抖动足够快时，等效势能在倒立的 180 度处居然变成了一个稳定的山谷！",
        yue: "將垂直振動頻率 ω 調高！當上下抖動夠快嗰陣，等效勢能喺倒立嘅 180 度竟然變成一個穩定嘅山谷！",
      },
      biggerIdea: {
        summary: "Pyotr Kapitza discovered in 1951 that rapidly oscillating a pendulum's pivot adds a dynamic potential ¼(aω)² sin²θ, turning the unstable upside-down top into a stable minimum when ½(aω)² > gL!",
        formula: "V_eff(θ) = −gL cos θ + ¼(aω)² sin²θ",
        note: "The same ponderomotive stabilization principle traps ions in Paul RF quadrupole traps!",
      },
      mount: mountKapitzaPendulum,
    },
    {
      id: "extra-black-scholes-heat",
      tier: "phd",
      isExtra: true,
      icon: "📈",
      title: "Black-Scholes Heat Transform",
      prompt: "Drag volatility σ and expiry T! See option prices diffuse just like the 1D heat equation.",
      speech: {
        en: "Drag volatility sigma and expiry T! Changing variables transforms the Black-Scholes PDE straight into the 1D heat equation.",
        fr: "Fais glisser la volatilité sigma et l'échéance T : le prix d'option diffuse exactement comme la chaleur !",
        zh: "拖动波动率 σ 和到期时间 T！做一次对数与时间变换后，布莱克-斯科尔斯期权方程就变成了一维热传导方程！",
        yue: "拖動波動率 σ 同到期時間 T！做一次對數同時間變換之後，布萊克-斯科爾斯期權方程就變成咗一維熱傳導方程！",
      },
      biggerIdea: {
        summary: "Substituting x = ln(S/K) and τ = ½σ²(T − t) converts the backward Black–Scholes PDE into ∂_τ u = ∂_{xx} u—so uncertainty and time diffuse the sharp hockey-stick payoff exactly like heat!",
        formula: "V_t + ½σ²S² V_{SS} + rS V_S − rV = 0   ⇔   u_τ = u_{xx}",
        note: "The Green's function of the heat equation immediately yields the famous Black–Scholes Gaussian formula.",
      },
      mount: mountBlackScholesHeat,
    },
  ]);
})();
