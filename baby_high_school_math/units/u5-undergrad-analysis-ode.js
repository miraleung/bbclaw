/* Unit 5 (UG / MS Core): Real Analysis, Fourier, Simplex, DiffEq & Distributions — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const G = window.StemEngines.graph;
  const F = window.StemEngines.fields;
  const { clamp, fmt, safeDiv } = C;

  function H() {
    return window.HsmLab;
  }

  // 1. MS: ε–δ Limit Microscope (existing)
  function mountEpsilonDelta(ctx) {
    const lab = H();
    const svg = ctx.svg("Epsilon delta limit microscope", "0 0 640 400");
    ctx.stage.append(svg);

    const ox = 80;
    const oy = 330;
    const sx = 120;
    const sy = 56;
    const toPx = (x, y) => [ox + x * sx, oy - y * sy];

    const x0 = 2.0;
    let eps = 0.8;
    let delta = 0.45;
    let jumpMode = false;

    const bandLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function f(x) {
      if (!jumpMode) return 0.55 * x * x + 0.4;
      return x < x0 ? 0.55 * x * x + 0.1 : 0.55 * x * x + 1.1;
    }

    const L = jumpMode ? 2.8 : f(x0);

    const deltaHandle = ctx.handle(handleLayer, toPx(x0 + delta, 0)[0], oy - 16, {
      color: "var(--hsm-svg-sky)",
      r: 13,
      hitR: 24,
      label: "δ",
      pulse: true,
      attrs: { "aria-label": "Drag delta half-width window" },
      onDrag: {
        onMove: (px) => {
          const nextD = clamp(Math.round(((px - ox) / sx - x0) * 20) / 20, 0.05, 1.2);
          if (nextD !== delta) { delta = nextD; ctx.sfx.tone(240 + (1.3 - delta) * 220, 0.05); render(); }
        },
      },
    });

    const epsHandle = ctx.handle(handleLayer, ox + 16, toPx(0, L + eps)[1], {
      color: "var(--hsm-svg-amber)",
      r: 12,
      hitR: 24,
      label: "ε",
      attrs: { "aria-label": "Drag epsilon target band height" },
      onDrag: {
        onMove: (_px, py) => {
          const nextE = clamp(Math.round(((oy - py) / sy - (jumpMode ? 2.8 : 2.6)) * 20) / 20, 0.2, 1.4);
          if (nextE !== eps) { eps = nextE; ctx.sfx.tone(300 + eps * 150, 0.05); render(); }
        },
      },
    });

    function render() {
      bandLayer.replaceChildren();
      curveLayer.replaceChildren();

      const LVal = jumpMode ? 2.8 : 2.6;
      ctx.shape(bandLayer, "line", { x1: ox, y1: 36, x2: ox, y2: oy, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(bandLayer, "line", { x1: ox, y1: oy, x2: 590, y2: oy, stroke: "var(--ink)", "stroke-width": 2 });

      let inside = true;
      for (let i = -30; i <= 30; i++) {
        if (i === 0) continue;
        const xx = x0 + (i / 30) * delta;
        if (Math.abs(f(xx) - LVal) >= eps) { inside = false; break; }
      }

      const [, yTop] = toPx(0, LVal + eps);
      const [, yBot] = toPx(0, Math.max(0, LVal - eps));
      ctx.shape(bandLayer, "rect", { x: ox, y: yTop, width: 500, height: Math.max(6, yBot - yTop), fill: "var(--hsm-amber)", "fill-opacity": 0.55 });

      const [xLeft] = toPx(x0 - delta, 0);
      const [xRight] = toPx(x0 + delta, 0);
      ctx.shape(bandLayer, "rect", { x: xLeft, y: 38, width: Math.max(6, xRight - xLeft), height: oy - 38, fill: inside ? "var(--hsm-svg-hit-bg)" : "var(--hsm-svg-miss-bg)", "fill-opacity": 0.55 });
      ctx.shape(bandLayer, "rect", { x: xLeft, y: yTop, width: Math.max(6, xRight - xLeft), height: Math.max(6, yBot - yTop), fill: "none", stroke: inside ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-crimson)", "stroke-width": 2.5 });

      if (!jumpMode) {
        const pts = [];
        for (let xx = 0.1; xx <= 3.8; xx += 0.06) {
          const yy = f(xx);
          if (yy <= 5.2) pts.push(toPx(xx, yy));
        }
        ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4 });
      } else {
        const leftPts = [];
        const rightPts = [];
        for (let xx = 0.1; xx < x0; xx += 0.05) leftPts.push(toPx(xx, f(xx)));
        for (let xx = x0 + 0.02; xx <= 3.8; xx += 0.05) {
          const yy = f(xx);
          if (yy <= 5.2) rightPts.push(toPx(xx, yy));
        }
        ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(leftPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4 });
        ctx.shape(curveLayer, "path", { d: lab.pathFromPoints(rightPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4 });
        const [jx, jy1] = toPx(x0, 0.55 * x0 * x0 + 0.1);
        const [, jy2] = toPx(x0, 0.55 * x0 * x0 + 1.1);
        ctx.shape(curveLayer, "circle", { cx: jx, cy: jy1, r: 5.5, fill: "var(--surface-lowest)", stroke: "var(--hsm-svg-green)", "stroke-width": 2.5 });
        ctx.shape(curveLayer, "circle", { cx: jx, cy: jy2, r: 5.5, fill: "var(--hsm-svg-green)" });
      }

      lab.moveHandle(deltaHandle, xRight, oy - 16);
      lab.moveHandle(epsHandle, ox + 16, yTop);

      ctx.status(
        inside
          ? `✅ Continuous win! Every x within δ = ${fmt(delta, 2)} stays inside ε = ${fmt(eps, 2)}!`
          : jumpMode
            ? `⚠️ Jump gap! No matter how tiny δ gets, the jump escapes small ε!`
            : `❌ Too wide! Shrink δ below ${fmt(delta, 2)} so the curve fits inside the ε box.`,
        inside ? "good" : "warn",
      );

      lab.addReadout(ctx, [
        ["Tolerance ε", fmt(eps, 2), "var(--hsm-svg-amber)"],
        ["Window δ", fmt(delta, 2), "var(--hsm-svg-sky)"],
        ["Proof Status", inside ? "Inside ε-box ✓" : "Escapes ε-box ✗", inside ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-crimson)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "smooth", label: "Smooth Curve" },
          { value: "jump", label: "Jump Gap" },
        ],
        jumpMode ? "jump" : "smooth",
        (v) => { jumpMode = v === "jump"; render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("Shrink δ ÷ 2", () => { delta = clamp(Number((delta / 2).toFixed(2)), 0.05, 1.2); ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
      ctx.btn("Tighten ε", () => { eps = clamp(Number((eps - 0.15).toFixed(2)), 0.2, 1.4); ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 2. MS: Fourier Wave Synthesizer (existing)
  function mountFourierSynth(ctx) {
    const lab = H();
    const svg = ctx.svg("Fourier harmonic wave synthesizer", "0 0 640 400");
    ctx.stage.append(svg);

    let preset = "square";
    let maxN = 5;
    let enabled = [true, false, true, false, true, false, true];
    let probeX = Math.PI * 0.5;

    const waveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const specLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 56;
    const w = 528;
    const cy = 148;
    const amp = 78;

    function coeffsFor(mode) {
      const arr = [];
      for (let n = 1; n <= 7; n++) {
        if (mode === "square") arr.push(n % 2 === 1 ? 1 / n : 0);
        else if (mode === "sawtooth") arr.push((n % 2 === 1 ? 1 : -1) / n);
        else arr.push(n % 2 === 1 ? (n % 4 === 1 ? 1 : -1) / (n * n) : 0);
      }
      return arr;
    }

    function applyPreset(mode) {
      preset = mode;
      const c = coeffsFor(mode);
      enabled = c.map((v, i) => Math.abs(v) > 1e-6 && i + 1 <= maxN);
    }

    function evalWave(t) {
      const c = coeffsFor(preset);
      let sum = 0;
      for (let i = 0; i < 7; i++) if (enabled[i]) sum += c[i] * Math.sin((i + 1) * t);
      return sum;
    }

    const probeHandle = ctx.handle(handleLayer, x0 + (probeX / (Math.PI * 2)) * w, cy - amp * evalWave(probeX), {
      color: "var(--hsm-svg-amber)",
      r: 12,
      hitR: 24,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag time probe along Fourier wave" },
      onDrag: {
        onMove: (px) => {
          probeX = clamp(((px - x0) / w) * Math.PI * 2, 0, Math.PI * 2);
          ctx.sfx.tone(240 + (evalWave(probeX) + 1) * 140, 0.05);
          render();
        },
      },
    });

    const harmonicBtns = [];
    const hGrid = ctx.E("div", { class: "hsm-harmonic-grid" });
    for (let n = 1; n <= 7; n++) {
      const b = ctx.btn(`n=${n}`, () => { enabled[n - 1] = !enabled[n - 1]; ctx.sfx.pop(); render(); });
      harmonicBtns.push(b);
      hGrid.append(b);
    }

    function render() {
      waveLayer.replaceChildren();
      specLayer.replaceChildren();

      const c = coeffsFor(preset);
      harmonicBtns.forEach((b, i) => {
        b.classList.toggle("is-active", enabled[i]);
        b.setAttribute("aria-pressed", String(enabled[i]));
      });

      ctx.shape(waveLayer, "rect", { x: x0 - 10, y: 44, width: w + 20, height: 208, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(waveLayer, "line", { x1: x0, y1: cy, x2: x0 + w, y2: cy, stroke: "var(--line-strong)" });

      const idealPts = [];
      for (let i = 0; i <= 140; i++) {
        const t = (i / 140) * Math.PI * 2;
        let ideal = preset === "square" ? (t < Math.PI ? Math.PI / 4 : -Math.PI / 4) : preset === "sawtooth" ? (Math.PI - t) * 0.35 : Math.abs(((t / Math.PI) % 2) - 1) * -1.5 + 0.75;
        idealPts.push([x0 + (i / 140) * w, cy - amp * ideal]);
      }
      ctx.shape(waveLayer, "path", { d: lab.pathFromPoints(idealPts), fill: "none", stroke: "var(--ink)", "stroke-width": 1.6, "stroke-dasharray": "5 4", opacity: 0.4 });

      const sumPts = [];
      for (let i = 0; i <= 160; i++) {
        const t = (i / 160) * Math.PI * 2;
        sumPts.push([x0 + (i / 160) * w, cy - amp * evalWave(t)]);
      }
      ctx.shape(waveLayer, "path", { d: lab.pathFromPoints(sumPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4 });

      lab.moveHandle(probeHandle, x0 + (probeX / (Math.PI * 2)) * w, cy - amp * evalWave(probeX));

      ctx.shape(specLayer, "rect", { x: x0 - 10, y: 266, width: w + 20, height: 92, rx: 16, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      for (let i = 0; i < 7; i++) {
        const bx = x0 + 28 + i * 70;
        const barH = Math.abs(c[i]) * 58;
        const active = enabled[i];
        ctx.shape(specLayer, "rect", { x: bx, y: 336 - Math.max(4, barH), width: 34, height: Math.max(4, barH), rx: 6, fill: active ? "var(--hsm-svg-violet)" : "var(--line-strong)", opacity: active ? 0.88 : 0.35 });
        ctx.shape(specLayer, "text", { x: bx + 17, y: 351, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--ink)" }, `n=${i + 1}`);
      }

      const activeList = enabled.map((on, i) => (on ? `n=${i + 1}` : null)).filter(Boolean).join(", ");
      ctx.status(`Active harmonics: ${activeList || "none"} — tap n=1..7 to sculpt the wave!`);
      lab.addReadout(ctx, [
        ["Wave Target", preset[0].toUpperCase() + preset.slice(1)],
        ["Active Modes", activeList || "None", "var(--hsm-svg-violet)"],
        ["Probe f(t)", fmt(evalWave(probeX), 3), "var(--hsm-svg-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "square", label: "Square" },
          { value: "sawtooth", label: "Sawtooth" },
          { value: "triangle", label: "Triangle" },
        ],
        preset,
        (v) => { applyPreset(v); render(); },
      ),
    ]);
    ctx.controls.append(hGrid);

    applyPreset("square");
    render();
  }

  // 3. UG: Multivariable Tangent Planes & Gradient (contour rings + gradient arrow + 1D cross-section)
  function mountMultivariableTangentPlanes(ctx) {
    const lab = H();
    const svg = ctx.svg("Multivariable contour hill with gradient vector and tangent plane slope", "0 0 640 400");
    ctx.stage.append(svg);

    let pt = { x: 1.1, y: 0.9 };
    const cx = 200;
    const cy = 200;
    const sc = 46;
    const toPx = (x, y) => [cx + x * sc, cy - y * sc];

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function f(x, y) {
      return 3.2 - 0.35 * (x * x + 1.4 * y * y);
    }
    function grad(x, y) {
      return { fx: -0.7 * x, fy: -0.98 * y };
    }

    const pHandle = ctx.handle(handleLayer, ...toPx(pt.x, pt.y), {
      color: "var(--hsm-svg-coral)",
      r: 13,
      hitR: 24,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag point P across contour hill" },
      onDrag: {
        onMove: (px, py) => {
          pt.x = clamp(Math.round(((px - cx) / sc) * 10) / 10, -2.5, 2.5);
          pt.y = clamp(Math.round(((cy - py) / sc) * 10) / 10, -2.2, 2.2);
          ctx.sfx.tone(240 + f(pt.x, pt.y) * 40, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 24, y: 24, width: 352, height: 352, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      for (const hLevel of [0.5, 1.2, 1.9, 2.5, 2.9]) {
        const rx = Math.sqrt(Math.max(0.05, (3.2 - hLevel) / 0.35)) * sc;
        const ry = Math.sqrt(Math.max(0.05, (3.2 - hLevel) / (0.35 * 1.4))) * sc;
        ctx.shape(layer, "ellipse", { cx, cy, rx, ry, fill: "var(--hsm-svg-green)", "fill-opacity": 0.08, stroke: "var(--hsm-svg-green)", "stroke-width": 1.6 });
      }
      ctx.shape(layer, "line", { x1: 36, y1: cy, x2: 364, y2: cy, stroke: "var(--line-strong)" });
      ctx.shape(layer, "line", { x1: cx, y1: 36, x2: cx, y2: 364, stroke: "var(--line-strong)" });

      const [px, py] = toPx(pt.x, pt.y);
      const g = grad(pt.x, pt.y);
      ctx.shape(layer, "line", { x1: px, y1: py, x2: clamp(px + g.fx * 32, 36, 364), y2: clamp(py - g.fy * 32, 36, 364), stroke: "var(--hsm-svg-amber)", "stroke-width": 4, "stroke-linecap": "round" });

      // Right side profile along y = pt.y with tangent line
      ctx.shape(layer, "rect", { x: 396, y: 24, width: 220, height: 352, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(layer, "text", { x: 506, y: 52, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, "Slice & Tangent Plane");

      const sx0 = 420;
      const sx1 = 592;
      const baseY = 304;
      const slicePts = [];
      for (let i = 0; i <= 40; i++) {
        const xx = -2.5 + (i / 40) * 5;
        slicePts.push([sx0 + (i / 40) * (sx1 - sx0), baseY - f(xx, pt.y) * 54]);
      }
      ctx.shape(layer, "path", { d: lab.pathFromPoints(slicePts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 3.5 });

      const curX = sx0 + ((pt.x + 2.5) / 5) * (sx1 - sx0);
      const curY = baseY - f(pt.x, pt.y) * 54;
      const tLeft = baseY - (f(pt.x, pt.y) + g.fx * (-1.0)) * 54;
      const tRight = baseY - (f(pt.x, pt.y) + g.fx * (1.0)) * 54;
      const dxPx = (1.0 / 5) * (sx1 - sx0);
      ctx.shape(layer, "line", { x1: clamp(curX - dxPx, sx0, sx1), y1: clamp(tLeft, 72, 348), x2: clamp(curX + dxPx, sx0, sx1), y2: clamp(tRight, 72, 348), stroke: "var(--hsm-svg-amber)", "stroke-width": 2.6 });
      ctx.shape(layer, "circle", { cx: curX, cy: curY, r: 5.5, fill: "var(--hsm-svg-coral)" });

      lab.moveHandle(pHandle, px, py);
      ctx.status(`At (${fmt(pt.x, 1)}, ${fmt(pt.y, 1)}): ∇f = (${fmt(g.fx, 2)}, ${fmt(g.fy, 2)}) points uphill!`);
      lab.addReadout(ctx, [
        ["Height z = f(x,y)", fmt(f(pt.x, pt.y), 2), "var(--hsm-svg-green)"],
        ["Partial ∂f/∂x", fmt(g.fx, 2), "var(--hsm-svg-sky)"],
        ["Partial ∂f/∂y", fmt(g.fy, 2), "var(--hsm-svg-violet)"],
        ["‖∇f‖ Steepness", fmt(Math.hypot(g.fx, g.fy), 2), "var(--hsm-svg-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("⛰️ Peak (0, 0)", () => { pt = { x: 0, y: 0 }; ctx.sfx.chime(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("↘ Steep Slope", () => { pt = { x: 1.6, y: 1.2 }; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 4. UG: Linear Programming Simplex Polygon
  function mountLinearProgrammingSimplex(ctx) {
    const lab = H();
    const svg = ctx.svg("Linear programming feasible polygon and simplex corner optimum", "0 0 640 400");
    ctx.stage.append(svg);

    const vertices = [
      { x: 0, y: 0 },
      { x: 5, y: 0 },
      { x: 4, y: 3 },
      { x: 2, y: 4.5 },
      { x: 0, y: 4 },
    ];
    let cVec = { x: 1.4, y: 1.1 };

    const ox = 140;
    const oy = 326;
    const sc = 56;
    const toPx = (p) => [ox + p.x * sc, oy - p.y * sc];

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cHandle = ctx.handle(handleLayer, ...toPx({ x: cVec.x + 2, y: cVec.y + 2 }), {
      color: "var(--hsm-svg-amber)",
      r: 13,
      hitR: 24,
      label: "c",
      pulse: true,
      attrs: { "aria-label": "Drag objective direction vector c" },
      onDrag: {
        onMove: (px, py) => {
          cVec.x = clamp(Math.round(((px - ox) / sc - 2) * 10) / 10, -2, 3);
          cVec.y = clamp(Math.round(((oy - py) / sc - 2) * 10) / 10, -2, 3);
          if (Math.hypot(cVec.x, cVec.y) < 0.25) cVec = { x: 1, y: 1 };
          ctx.sfx.tone(240 + Math.atan2(cVec.y, cVec.x) * 40, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 40, y: 24, width: 560, height: 352, rx: 16, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(layer, "line", { x1: ox, y1: 38, x2: ox, y2: oy + 20, stroke: "var(--line-strong)" });
      ctx.shape(layer, "line", { x1: ox - 30, y1: oy, x2: 560, y2: oy, stroke: "var(--line-strong)" });

      const polyStr = vertices.map((v) => toPx(v).map((n) => n.toFixed(1)).join(",")).join(" ");
      ctx.shape(layer, "polygon", { points: polyStr, fill: "var(--hsm-svg-green)", "fill-opacity": 0.2, stroke: "var(--hsm-svg-green)", "stroke-width": 3 });

      let best = vertices[0];
      let bestVal = -Infinity;
      for (const v of vertices) {
        const val = cVec.x * v.x + cVec.y * v.y;
        if (val > bestVal) { bestVal = val; best = v; }
      }

      for (const v of vertices) {
        const [vx, vy] = toPx(v);
        const isBest = v === best;
        ctx.shape(layer, "circle", { cx: vx, cy: vy, r: isBest ? 9 : 5, fill: isBest ? "var(--hsm-svg-coral)" : "var(--hsm-svg-sky)", stroke: "#ffffff", "stroke-width": 2 });
      }

      const [bx, by] = toPx(best);
      const norm = Math.hypot(cVec.x, cVec.y) || 1;
      const nx = -cVec.y / norm;
      const ny = cVec.x / norm;
      ctx.shape(layer, "line", { x1: clamp(bx - nx * 180, 48, 592), y1: clamp(by + ny * 180, 32, 368), x2: clamp(bx + nx * 180, 48, 592), y2: clamp(by - ny * 180, 32, 368), stroke: "var(--hsm-svg-amber)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });

      const [cx0, cy0] = toPx({ x: 2, y: 2 });
      const [cx1, cy1] = toPx({ x: 2 + cVec.x, y: 2 + cVec.y });
      ctx.shape(layer, "line", { x1: cx0, y1: cy0, x2: cx1, y2: cy1, stroke: "var(--hsm-svg-amber)", "stroke-width": 3.5 });
      C.callout(ctx, layer, bx, by - 22, `Optimal (${best.x}, ${best.y}) · Z=${fmt(bestVal, 1)}`, { fontSize: 11.5 });

      lab.moveHandle(cHandle, cx1, cy1);
      ctx.status(`Objective Z = ${fmt(cVec.x, 1)}x + ${fmt(cVec.y, 1)}y peaks at corner (${best.x}, ${best.y})!`);
      lab.addReadout(ctx, [
        ["Objective c", `(${fmt(cVec.x, 1)}, ${fmt(cVec.y, 1)})`, "var(--hsm-svg-amber)"],
        ["Optimal Vertex", `(${best.x}, ${best.y})`, "var(--hsm-svg-coral)"],
        ["Max Value Z*", fmt(bestVal, 2), "var(--hsm-svg-green)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("↗ (1, 1)", () => { cVec = { x: 1.5, y: 1.5 }; ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("→ (2, 0.2)", () => { cVec = { x: 2.0, y: 0.2 }; ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
      ctx.btn("↑ (0.2, 2)", () => { cVec = { x: 0.2, y: 2.0 }; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 5. UG: DiffEq Slope & Phase Fields (StemEngines.fields)
  function mountDiffeqSlopeFields(ctx) {
    const lab = H();
    let preset = "spiral";
    const portrait = F.createPhasePortrait(ctx, {
      ariaLabel: "ODE slope field and RK4 trajectory explorer",
      domain: [-3, 3],
      range: [-2.5, 2.5],
      x0: 2.0,
      y0: 1.0,
      allowMethodSwitch: true,
      field: (x, y) => {
        if (preset === "saddle") return { dx: x, dy: -y };
        if (preset === "center") return { dx: y, dy: -x };
        return { dx: y, dy: -x - 0.35 * y };
      },
    });
    lab.ctrlRow(ctx, [
      ctx.btn("🌀 Spiral", () => { preset = "spiral"; portrait.render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("⭕ Center", () => { preset = "center"; portrait.render(); }, { className: "hsm-btn-sky" }),
      ctx.btn("✖ Saddle", () => { preset = "saddle"; portrait.render(); }, { className: "hsm-btn-amber" }),
    ]);
  }

  // 6. UG: Probability PDF & CDF Curves (StemEngines.graph)
  function mountProbabilityDistributions(ctx) {
    G.create(ctx, {
      ariaLabel: "Normal probability density and cumulative distribution",
      domain: [-3.5, 3.5],
      range: [0, 1.05],
      axesOpts: { xLabel: "z", yLabel: "Density / CDF" },
      params: { sigma: 1.0 },
      handles: [
        { id: "a", x: -1.0, y: 0.08, lockY: true, step: 0.1, label: "a", color: "var(--hsm-svg-sky)" },
        { id: "b", x: 1.0, y: 0.08, lockY: true, step: 0.1, label: "b", color: "var(--hsm-svg-green)", pulse: true },
      ],
      fns: (st) => [{ fn: (x) => G.normalPdf(x, 0, st.params.sigma), color: "var(--hsm-svg-green)" }],
      pdfCdf: (st) => ({
        a: st.handles.a.x,
        b: st.handles.b.x,
        showCdf: true,
        cdfFn: (x) => G.normalCdf(x, 0, st.params.sigma),
      }),
      controls: [
        {
          type: "chips",
          value: "1",
          options: [
            { value: "0.7", label: "Narrow σ=0.7" },
            { value: "1", label: "Std σ=1.0" },
            { value: "1.5", label: "Wide σ=1.5" },
          ],
          onChange: (v, st) => { st.params.sigma = Number(v); },
        },
      ],
      onEval: (st) => {
        const lo = Math.min(st.handles.a.x, st.handles.b.x);
        const hi = Math.max(st.handles.a.x, st.handles.b.x);
        const prob = G.normalCdf(hi, 0, st.params.sigma) - G.normalCdf(lo, 0, st.params.sigma);
        return {
          status: `Shaded area P(${fmt(lo, 1)} ≤ Z ≤ ${fmt(hi, 1)}) = ${fmt(prob * 100, 1)}%`,
          readout: [
            ["Interval [a, b]", `[${fmt(lo, 1)}, ${fmt(hi, 1)}]`, "var(--hsm-svg-sky)"],
            ["Shaded P(a ≤ X ≤ b)", `${fmt(prob * 100, 2)}%`, "var(--hsm-svg-green)"],
            ["Dashed Curve", "CDF Φ(x)", "var(--hsm-svg-violet)"],
          ],
        };
      },
    });
  }

  // 7. UG: Projective Cross-Ratios
  function mountProjectiveCrossRatios(ctx) {
    const lab = H();
    const svg = ctx.svg("Projective invariance of the cross-ratio across perspective rays", "0 0 640 400");
    ctx.stage.append(svg);

    let pts = [-1.4, -0.5, 0.5, 1.4];
    let tilt = 0.12;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const O = { x: 320, y: 54 };
    const topY = 166;
    const botY = 304;
    const toTopX = (u) => 320 + u * 84;

    const handles = ["A", "B", "C", "D"].map((lbl, idx) =>
      ctx.handle(handleLayer, toTopX(pts[idx]), topY, {
        color: idx % 2 === 0 ? "#0284c7" : "#0f6e56",
        r: 12,
        hitR: 24,
        label: lbl,
        onDrag: {
          onMove: (px) => {
            const nu = clamp(Math.round(((px - 320) / 84) * 20) / 20, -1.7, 1.7);
            if (pts.every((v, j) => j === idx || Math.abs(v - nu) > 0.25)) {
              pts[idx] = nu;
              ctx.sfx.tone(240 + idx * 45, 0.04);
              render();
            }
          },
        },
      }),
    );

    const tiltHandle = ctx.handle(handleLayer, 540, botY - Math.tan(tilt) * 220, {
      color: "#d97706",
      r: 12,
      hitR: 24,
      label: "∠",
      pulse: true,
      attrs: { "aria-label": "Tilt perspective image line" },
      onDrag: {
        onMove: (_px, py) => {
          tilt = clamp(Math.atan2(botY - py, 220), -0.14, 0.14);
          render();
        },
      },
    });

    function intersectRay(u) {
      const tx = toTopX(u);
      const vx = tx - O.x;
      const vy = topY - O.y;
      const m = -Math.tan(tilt);
      const denom = vy - m * vx;
      if (Math.abs(denom) < 1e-4) return { x: tx, y: botY };
      const t = (botY - m * 320 - O.y + m * O.x) / denom;
      return { x: clamp(O.x + t * vx, 44, 596), y: clamp(O.y + t * vy, 200, 360) };
    }

    function crossRatio(arr) {
      const [a, b, c, d] = arr;
      return safeDiv((c - a) * (d - b), (c - b) * (d - a), 1);
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: 64, y1: topY, x2: 576, y2: topY, stroke: "var(--hsm-svg-green)", "stroke-width": 3 });
      const m = -Math.tan(tilt);
      ctx.shape(layer, "line", { x1: 64, y1: botY + m * (64 - 320), x2: 576, y2: botY + m * (576 - 320), stroke: "var(--hsm-svg-amber)", "stroke-width": 3 });

      ctx.shape(layer, "circle", { cx: O.x, cy: O.y, r: 7, fill: "var(--hsm-svg-violet)" });
      ctx.shape(layer, "text", { x: O.x, y: O.y - 14, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--hsm-svg-violet)" }, "Eye O");

      const projCoords = [];
      const labels = ["A'", "B'", "C'", "D'"];
      pts.forEach((u, i) => {
        const ip = intersectRay(u);
        const sDist = Math.hypot(ip.x - 64, ip.y - (botY + m * (64 - 320)));
        projCoords.push(sDist);
        ctx.shape(layer, "line", { x1: O.x, y1: O.y, x2: ip.x, y2: ip.y, stroke: "var(--line-strong)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });
        ctx.shape(layer, "circle", { cx: ip.x, cy: ip.y, r: 5.5, fill: "var(--hsm-svg-amber)", stroke: "#ffffff", "stroke-width": 1.6 });
        ctx.shape(layer, "text", { x: ip.x, y: ip.y + 18, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--ink)" }, labels[i]);
        lab.moveHandle(handles[i], toTopX(u), topY);
      });

      const crTop = crossRatio(pts);
      const crBot = crossRatio(projCoords);
      lab.moveHandle(tiltHandle, 540, botY - Math.tan(tilt) * 220);

      ctx.status(`Projective invariant! (A,B;C,D) = ${fmt(crTop, 3)} = (A',B';C',D') = ${fmt(crBot, 3)}`);
      lab.addReadout(ctx, [
        ["Line 1 (A,B;C,D)", fmt(crTop, 4), "var(--hsm-svg-green)"],
        ["Line 2 (A',B';C',D')", fmt(crBot, 4), "var(--hsm-svg-amber)"],
        ["Tilt Angle", `${Math.round((tilt * 180) / Math.PI)}°`],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("Harmonic (−1)", () => { pts = [-1.5, -0.5, 0.5, 1.5]; ctx.sfx.chime(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("Reset Tilt", () => { tilt = 0.12; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 8. UG: Chebyshev Equioscillation vs Runge (StemEngines.graph)
  function mountChebyshevEquioscillation(ctx) {
    function runge(x) {
      return 1 / (1 + 16 * x * x);
    }
    function lagrangeInterp(nodes, x) {
      let sum = 0;
      for (let i = 0; i < nodes.length; i++) {
        let li = 1;
        for (let j = 0; j < nodes.length; j++) {
          if (i !== j) li *= (x - nodes[j]) / (nodes[i] - nodes[j]);
        }
        sum += runge(nodes[i]) * li;
      }
      return sum;
    }

    G.create(ctx, {
      ariaLabel: "Chebyshev nodes vs uniform Runge oscillation",
      domain: [-1.05, 1.05],
      range: [-0.4, 1.4],
      axesOpts: { xLabel: "x", yLabel: "y" },
      params: { n: 7 },
      handles: [
        {
          id: "probe",
          x: 0.45,
          y: runge(0.45),
          lockY: true,
          step: 0.05,
          label: "x",
          color: "var(--hsm-svg-amber)",
          pulse: true,
          snapY: (x) => runge(x),
          ariaLabel: "Drag x probe to inspect pointwise error",
        },
      ],
      fns: (st) => {
        const n = st.params.n;
        const uni = Array.from({ length: n }, (_, k) => -1 + (2 * k) / (n - 1));
        const cheb = Array.from({ length: n }, (_, k) => Math.cos(((2 * k + 1) * Math.PI) / (2 * n)));
        return [
          { fn: runge, color: "var(--hsm-svg-green)" },
          { fn: (x) => lagrangeInterp(cheb, x), color: "var(--hsm-svg-sky)" },
          { fn: (x) => lagrangeInterp(uni, x), color: "var(--hsm-svg-coral)", dash: "5 4" },
        ];
      },
      onDraw: ({ overlayLayer, map, state }) => {
        const n = state.params.n;
        const x = clamp(state.handles.probe?.x ?? 0.45, -1, 1);
        const uni = Array.from({ length: n }, (_, k) => -1 + (2 * k) / (n - 1));
        const cheb = Array.from({ length: n }, (_, k) => Math.cos(((2 * k + 1) * Math.PI) / (2 * n)));
        const fy = runge(x);
        const cy = clamp(lagrangeInterp(cheb, x), -0.4, 1.4);
        const uy = clamp(lagrangeInterp(uni, x), -0.4, 1.4);
        const sx = map.toSvgX(x);
        C.svgEl(ctx, overlayLayer, "line", { x1: C.fmt(sx, 1), y1: C.fmt(map.toSvgY(fy), 1), x2: C.fmt(sx, 1), y2: C.fmt(map.toSvgY(uy), 1), stroke: "var(--hsm-svg-coral)", "stroke-width": 2.4 });
        C.svgEl(ctx, overlayLayer, "line", { x1: C.fmt(sx, 1), y1: C.fmt(map.toSvgY(fy), 1), x2: C.fmt(sx, 1), y2: C.fmt(map.toSvgY(cy), 1), stroke: "var(--hsm-svg-sky)", "stroke-width": 2.8 });
      },
      markers: (st) => {
        const n = st.params.n;
        return Array.from({ length: n }, (_, k) => {
          const xk = Math.cos(((2 * k + 1) * Math.PI) / (2 * n));
          return { x: xk, y: runge(xk), color: "var(--hsm-svg-sky)", r: 4.5 };
        });
      },
      controls: [
        {
          type: "chips",
          value: "7",
          options: [
            { value: "5", label: "n = 5" },
            { value: "7", label: "n = 7" },
            { value: "9", label: "n = 9" },
            { value: "11", label: "n = 11" },
          ],
          onChange: (v, st) => { st.params.n = Number(v); },
        },
      ],
      onEval: (st) => {
        const n = st.params.n;
        const x = clamp(st.handles.probe?.x ?? 0.45, -1, 1);
        const uni = Array.from({ length: n }, (_, k) => -1 + (2 * k) / (n - 1));
        const cheb = Array.from({ length: n }, (_, k) => Math.cos(((2 * k + 1) * Math.PI) / (2 * n)));
        const errC = Math.abs(runge(x) - lagrangeInterp(cheb, x));
        const errU = Math.abs(runge(x) - lagrangeInterp(uni, x));
        let maxUni = 0;
        let maxCheb = 0;
        for (let i = 0; i <= 80; i++) {
          const xi = -1 + (2 * i) / 80;
          maxUni = Math.max(maxUni, Math.abs(runge(xi) - lagrangeInterp(uni, xi)));
          maxCheb = Math.max(maxCheb, Math.abs(runge(xi) - lagrangeInterp(cheb, xi)));
        }
        return {
          status: `At x=${fmt(x, 2)} (n=${n}): Chebyshev |err|=${fmt(errC, 3)} vs Uniform |err|=${fmt(errU, 3)}!`,
          readout: [
            ["Probe x", fmt(x, 2), "var(--hsm-svg-amber)"],
            ["Pointwise Cheb |err|", fmt(errC, 4), "var(--hsm-svg-sky)"],
            ["Pointwise Unif |err|", fmt(errU, 4), "var(--hsm-svg-coral)"],
            ["Max Error (C / U)", `${fmt(maxCheb, 3)} / ${fmt(maxUni, 3)}`],
          ],
        };
      },
    });
  }

  const chapters = [
    {
      id: "epsilon-delta",
      tier: "ms",
      icon: "🔬",
      title: "ε–δ Limit Microscope",
      prompt: "Shrink the δ window inside the ε target band to prove continuity!",
      speech: {
        en: "Set any target tolerance epsilon, then squeeze delta until every point lands inside the box!",
        fr: "Choisis une tolérance epsilon, puis réduis delta pour enfermer la courbe dans le rectangle !",
        zh: "任意给定误差带 ε，缩小邻域半径 δ，让曲线完全落进目标方框！",
        yue: "先定誤差範圍 ε，再收細 δ 視窗，令曲線全部落入目標方框！",
      },
      biggerIdea: {
        summary: "Cauchy and Weierstrass turned vague 'getting close' into an exact game: for every vertical tolerance ε > 0, a continuous curve lets you find a horizontal window δ > 0.",
        formula: "∀ε > 0, ∃δ > 0 : 0 < |x − x₀| < δ ⇒ |f(x) − L| < ε",
        note: "Flip to Jump Gap to see why a break defeats small ε no matter how tiny δ becomes.",
      },
      mount: (ctx) => mountEpsilonDelta(H().wrapCtx(ctx)),
    },
    {
      id: "fourier-synthesizer",
      tier: "ms",
      icon: "🎹",
      title: "Fourier Wave Synthesizer",
      prompt: "Toggle harmonics n = 1..7 to sculpt smooth sines into sharp square & saw waves!",
      speech: {
        en: "Stack simple sine waves together to build sharp square cliffs and sawtooth ramps!",
        fr: "Additionne des harmoniques sinusoïdales pour sculpter des ondes carrées ou en dents de scie !",
        zh: "把不同频率的正弦谐波叠加起来，合成方波、锯齿波和三角波！",
        yue: "將唔同頻率嘅正弦諧波疊加埋一齊，合成方波、鋸齒波同三角波！",
      },
      biggerIdea: {
        summary: "Fourier proved any periodic signal breaks down into a sum of orthogonal sines and cosines. Higher frequencies sharpen corners while leaving tiny Gibbs ripples near jumps.",
        formula: "f(t) = Σ b_n sin(n t)   (Square: odd n, b_n = 1/n)",
        note: "Watch the purple frequency spectrum below update as you toggle modes.",
      },
      mount: (ctx) => mountFourierSynth(H().wrapCtx(ctx)),
    },
    {
      id: "multivariable-tangent-planes",
      tier: "ug",
      icon: "⛰️",
      title: "Multivariable Tangent Planes",
      prompt: "Drag point P across the contour hill to steer the gradient arrow and watch the slice tangent tilt!",
      speech: {
        en: "Walk across the contour rings to see the gradient arrow always point straight uphill!",
        fr: "Déplace le point sur les courbes de niveau pour voir le gradient pointer droit vers le sommet !",
        zh: "在等高线山坡上拖动点，观察梯度箭头永远垂直于等高线指向最陡上坡方向！",
        yue: "喺等高線山坡上面拖動點，觀察梯度箭嘴永遠垂直於等高線指住最斜上坡方向！",
      },
      biggerIdea: {
        summary: "A smooth surface looks flat when you zoom in close: that tilted window is the tangent plane, tilted by partial slopes ∂f/∂x and ∂f/∂y.",
        formula: "z ≈ f(x₀, y₀) + f_x(x − x₀) + f_y(y − y₀),   ∇f = (f_x, f_y)",
        note: "At the hilltop (0, 0), both partial derivatives vanish and the tangent plane sits flat.",
      },
      mount: (ctx) => mountMultivariableTangentPlanes(H().wrapCtx(ctx)),
    },
    {
      id: "linear-programming-simplex",
      tier: "ug",
      icon: "🔶",
      title: "Linear Programming Simplex",
      prompt: "Drag objective arrow c to spin the dashed profit line and hop the optimum across polygon corners!",
      speech: {
        en: "Spin the golden profit arrow and watch the best solution jump from corner to corner of the green polygon!",
        fr: "Fais tourner la flèche objectif et regarde l'optimum sauter d'un sommet à l'autre du polygone !",
        zh: "拖动目标方向箭头，观察线性规划的最优解如何沿着可行多边形的顶点跳动！",
        yue: "拖動目標方向箭嘴，觀察線性規劃嘅最優解點樣沿住可行多邊形嘅頂點跳動！",
      },
      biggerIdea: {
        summary: "Maximizing a linear score c·x over a flat-walled feasible polygon always reaches its peak at a vertex—never hidden in the middle.",
        formula: "max cᵀx  subject to  Ax ≤ b, x ≥ 0",
        note: "Dantzig's Simplex method walks briskly from corner to better corner.",
      },
      mount: (ctx) => mountLinearProgrammingSimplex(H().wrapCtx(ctx)),
    },
    {
      id: "diffeq-slope-fields",
      tier: "ug",
      icon: "🌀",
      title: "DiffEq Slope & Phase Fields",
      prompt: "Drag initial state x₀ across the phase arrows and switch between RK4 and Euler integrators!",
      speech: {
        en: "Drop a particle anywhere in the vector field and watch spirals, circles, and saddles guide its path!",
        fr: "Lâche une particule dans le champ de vecteurs et compare Euler et RK4 !",
        zh: "把初始点放到相平面任意位置，切换螺旋、中心和鞍点流场并对比 RK4 与欧拉法！",
        yue: "將初始點放到相平面任何位置，切換螺旋、中心同鞍點流場，仲可以比較 RK4 同歐拉法！",
      },
      biggerIdea: {
        summary: "A differential equation gives every point (x, y) a tiny velocity arrow. Following those arrows traces trajectories whose stability is governed by the Jacobian's trace and determinant.",
        formula: "dx/dt = f(x, y),   Δ = det(J),  τ = tr(J)",
        note: "Notice how Euler overshoots closed Center orbits while RK4 hugs them tightly.",
      },
      mount: (ctx) => mountDiffeqSlopeFields(H().wrapCtx(ctx)),
    },
    {
      id: "probability-distributions",
      tier: "ug",
      icon: "📊",
      title: "Probability PDF & CDF Curves",
      prompt: "Drag bounds a and b along the bell curve to integrate live probability area and watch the CDF climb!",
      speech: {
        en: "Slide the interval markers across the bell curve to measure the shaded chance between a and b!",
        fr: "Déplace les bornes sur la courbe en cloche pour mesurer l'aire de probabilité entre a et b !",
        zh: "拖动区间端点，实时计算正态分布密度曲线下的阴影概率面积，并对照累积分布函数！",
        yue: "拖動區間端點，即時計算常態分佈曲線下面嘅陰影概率面積，仲可以對照累積分佈函數！",
      },
      biggerIdea: {
        summary: "For continuous random numbers, individual points have zero width, so probability lives in the area under the density curve f(x)—and Φ(b) − Φ(a) gives that area in one subtraction.",
        formula: "P(a ≤ X ≤ b) = ∫_a^b f(x) dx = F(b) − F(a)",
        note: "The Empirical 68–95–99.7% rule appears when [a, b] spans ±1σ, ±2σ, or ±3σ.",
      },
      mount: (ctx) => mountProbabilityDistributions(H().wrapCtx(ctx)),
    },
    {
      id: "projective-cross-ratios",
      tier: "ug",
      icon: "👁️",
      title: "Projective Cross-Ratios",
      prompt: "Drag points A, B, C, D and tilt the projection line—lengths warp, yet the cross-ratio stays frozen!",
      speech: {
        en: "Tilt the perspective ray and watch distances stretch while the four-point cross-ratio refuses to budge!",
        fr: "Incline la droite perspective et vérifie que le birapport des quatre points reste absolument invariant !",
        zh: "倾斜透视投影直线，虽然线段长度和比值都变了，但四点交比却纹丝不动！",
        yue: "傾斜透視投影直線，雖然線段長度同比例都變咗，但四點交比竟然完全唔變！",
      },
      biggerIdea: {
        summary: "Cameras and shadows distort lengths and even simple ratios, yet one magical combination of four collinear points—the cross-ratio—survives every perspective projection intact.",
        formula: "(A, B; C, D) = (AC · BD) / (BC · AD) = (A', B'; C', D')",
        note: "Pappus of Alexandria discovered this invariant 1,700 years ago.",
      },
      mount: (ctx) => mountProjectiveCrossRatios(H().wrapCtx(ctx)),
    },
    {
      id: "chebyshev-equioscillation",
      tier: "ug",
      icon: "〰️",
      title: "Chebyshev Equioscillation",
      prompt: "Step node count n upward to watch Chebyshev points tame Runge's wild edge spikes!",
      speech: {
        en: "Increase the number of interpolation dots and watch even spacing explode while Chebyshev nodes stay calm!",
        fr: "Augmente le nombre de nœuds et compare l'instabilité de Runge au calme des points de Tchebychev !",
        zh: "增加插值节点个数，对比等距节点在边缘剧烈震荡的龙格现象与切比雪夫节点的平稳逼近！",
        yue: "增加插值節點數目，對比等距節點喺邊緣劇烈震盪嘅龍格現象同切比雪夫節點嘅平穩逼近！",
      },
      biggerIdea: {
        summary: "Evenly spaced dots force high-degree polynomials to wiggle wildly near ±1 (Runge's phenomenon). Clustering nodes like cos((2k−1)π/2n) near the edges crushes the worst-case error.",
        formula: "x_k = cos((2k − 1)π / 2n)",
        note: "Compare the dashed coral uniform curve against the solid blue Chebyshev curve at n = 11.",
      },
      mount: (ctx) => mountChebyshevEquioscillation(H().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("high_school_math", "u5-undergrad-analysis-ode", chapters);
})();
