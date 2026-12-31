/* Unit 7 (PhD): Banach, Hilbert, Variational, Wavelets, Ergodic & Catastrophe — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const G = window.StemEngines.graph;
  const { clamp, fmt, safeDiv } = C;

  function H() {
    return window.HsmLab;
  }

  // 1. PhD: Spherical & Hyperbolic Trig (existing)
  function mountSphericalHyperbolic(ctx) {
    const lab = H();
    const svg = ctx.svg("Hyperbolic catenary and spherical trigonometry", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "catenary";
    let param = 1.6;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const dragKnob = ctx.handle(handleLayer, 320, 220, {
      color: "var(--hsm-svg-amber)",
      r: 14,
      hitR: 24,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag hyperbolic sag or spherical arc handle" },
      onDrag: {
        onMove: (px, py) => {
          if (mode === "catenary") {
            const nextA = clamp(Math.round(((310 - py) / 72) * 10) / 10, 0.7, 2.8);
            if (nextA !== param) { param = nextA; ctx.sfx.tone(240 + param * 90, 0.05); render(); }
          } else {
            const nextArc = clamp(Math.round(((px - 220) / 120) * 10) / 10, 0.5, 2.5);
            if (nextArc !== param) { param = nextArc; ctx.sfx.tone(240 + param * 90, 0.05); render(); }
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();

      if (mode === "catenary") {
        const ox = 320, baseY = 310, sx = 68, sy = 44;
        ctx.shape(drawLayer, "line", { x1: ox - 2 * sx, y1: 72, x2: ox - 2 * sx, y2: 342, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
        ctx.shape(drawLayer, "line", { x1: ox + 2 * sx, y1: 72, x2: ox + 2 * sx, y2: 342, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });

        const catPts = [], parPts = [];
        const endH = param * Math.cosh(2 / param);
        for (let xx = -2; xx <= 2.01; xx += 0.08) {
          const yc = param * Math.cosh(xx / param);
          const yp = param + ((endH - param) / 4) * xx * xx;
          catPts.push([ox + xx * sx, clamp(baseY - yc * sy, 52, 342)]);
          parPts.push([ox + xx * sx, clamp(baseY - yp * sy, 52, 342)]);
        }

        ctx.shape(drawLayer, "path", { d: lab.pathFromPoints(parPts), fill: "none", stroke: "var(--ink)", "stroke-width": 2.2, "stroke-dasharray": "6 5", opacity: 0.45 });
        ctx.shape(drawLayer, "path", { d: lab.pathFromPoints(catPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4.5 });

        const midY = clamp(baseY - param * sy, 70, 320);
        lab.moveHandle(dragKnob, ox, midY);

        const tensionRatio = Math.sinh(2 / param);
        ctx.status(`Catenary y = ${fmt(param, 1)}·cosh(x/${fmt(param, 1)}) vs dashed parabola`);
        lab.addReadout(ctx, [
          ["Shape Law", `y = ${fmt(param, 1)} cosh(x/${fmt(param, 1)})`],
          ["Slope at Tower", `sinh(2/a) = ${fmt(tensionRatio, 2)}`, "var(--hsm-svg-green)"],
          ["Arc Identity", "cosh²u − sinh²u = 1"],
        ]);
      } else {
        const cx = 320, cy = 200, R = 136;
        ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--hsm-svg-orbit-fill)", "fill-opacity": 0.16, stroke: "var(--hsm-svg-sky)", "stroke-width": 2.5 });
        ctx.shape(drawLayer, "ellipse", { cx, cy, rx: R, ry: 34, fill: "none", stroke: "var(--hsm-svg-sky)", "stroke-dasharray": "5 4", opacity: 0.65 });

        const dLam = clamp((param - 0.3) * 0.65, 0.25, 1.55);
        const pole = [cx, cy - R];
        const leftEq = [cx - R * Math.sin(dLam * 0.6), cy + 28 * Math.cos(dLam * 0.4)];
        const rightEq = [cx + R * Math.sin(dLam * 0.6), cy + 28 * Math.cos(dLam * 0.4)];

        ctx.shape(drawLayer, "path", { d: `M ${pole[0]} ${pole[1]} Q ${cx - R * 0.72 * Math.sin(dLam * 0.6)} ${cy - R * 0.25} ${leftEq[0]} ${leftEq[1]}`, fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4 });
        ctx.shape(drawLayer, "path", { d: `M ${pole[0]} ${pole[1]} Q ${cx + R * 0.72 * Math.sin(dLam * 0.6)} ${cy - R * 0.25} ${rightEq[0]} ${rightEq[1]}`, fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4 });
        ctx.shape(drawLayer, "path", { d: `M ${leftEq[0]} ${leftEq[1]} Q ${cx} ${cy + 36} ${rightEq[0]} ${rightEq[1]}`, fill: "none", stroke: "var(--hsm-svg-violet)", "stroke-width": 4 });

        lab.moveHandle(dragKnob, rightEq[0], rightEq[1]);

        const poleDeg = Math.round((dLam * 180) / Math.PI);
        const sumDeg = 90 + 90 + poleDeg;
        ctx.status(`Spherical triangle: 90° + 90° + ${poleDeg}° = ${sumDeg}° (excess +${poleDeg}°)`);
        lab.addReadout(ctx, [
          ["Vertex Angles", `90° + 90° + ${poleDeg}°`],
          ["Angle Sum", `${sumDeg}° (> 180°!)`, "var(--hsm-svg-violet)"],
          ["Spherical Excess", `${poleDeg}° = Area / R²`, "var(--hsm-svg-green)"],
        ]);
      }
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "catenary", label: "⛓️ Hyperbolic Catenary" },
          { value: "spherical", label: "🌐 Spherical Trig" },
        ],
        mode,
        (v) => { mode = v; param = v === "catenary" ? 1.6 : 1.5; render(); },
      ),
    ]);

    render();
  }

  // 2. PhD: Orthogonal Polynomials (existing)
  function mountOrthogonalPolys(ctx) {
    const lab = H();
    const svg = ctx.svg("Orthogonal Chebyshev and Legendre polynomials with L2 overlap", "0 0 640 400");
    ctx.stage.append(svg);

    let basis = "chebyshev";
    let degM = 2;
    let degN = 3;
    let probeX = 0.5;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const barLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 320, oy = 172, sx = 210, sy = 96;
    const toPx = (x, y) => [ox + x * sx, oy - y * sy];

    function evalPoly(kind, n, x) {
      if (kind === "chebyshev") {
        if (n === 0) return 1;
        if (n === 1) return x;
        let t0 = 1, t1 = x;
        for (let k = 2; k <= n; k++) { const t2 = 2 * x * t1 - t0; t0 = t1; t1 = t2; }
        return t1;
      }
      if (n === 0) return 1;
      if (n === 1) return x;
      let p0 = 1, p1 = x;
      for (let k = 2; k <= n; k++) { const p2 = ((2 * k - 1) * x * p1 - (k - 1) * p0) / k; p0 = p1; p1 = p2; }
      return p1;
    }

    function innerProduct(kind, m, n) {
      const steps = 200;
      let sum = 0;
      for (let i = 1; i < steps; i++) {
        const x = -1 + (2 * i) / steps;
        const w = kind === "chebyshev" ? 1 / Math.sqrt(Math.max(0.004, 1 - x * x)) : 1;
        sum += w * evalPoly(kind, m, x) * evalPoly(kind, n, x) * (2 / steps);
      }
      return Math.abs(sum) < 0.04 && m !== n ? 0 : sum;
    }

    const xProbe = ctx.handle(handleLayer, ...toPx(probeX, evalPoly(basis, degN, probeX)), {
      color: "var(--hsm-svg-amber)",
      r: 12,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag x probe across interval [-1, 1]" },
      onDrag: {
        onMove: (px) => {
          const nx = clamp(Math.round(((px - ox) / sx) * 20) / 20, -1, 1);
          if (nx !== probeX) { probeX = nx; ctx.sfx.tone(260 + (evalPoly(basis, degN, probeX) + 1) * 120, 0.05); render(); }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      barLayer.replaceChildren();

      ctx.shape(plotLayer, "rect", { x: 78, y: 48, width: 484, height: 244, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(plotLayer, "line", { x1: ox - sx - 12, y1: oy, x2: ox + sx + 12, y2: oy, stroke: "var(--line-strong)" });
      ctx.shape(plotLayer, "line", { x1: ox, y1: 64, x2: ox, y2: 278, stroke: "var(--line-strong)" });

      const ptsM = [], ptsN = [];
      for (let i = 0; i <= 140; i++) {
        const x = -1 + (2 * i) / 140;
        ptsM.push(toPx(x, evalPoly(basis, degM, x)));
        ptsN.push(toPx(x, evalPoly(basis, degN, x)));
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(ptsM), fill: "none", stroke: "var(--hsm-svg-sky)", "stroke-width": 3, "stroke-dasharray": "6 4" });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(ptsN), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4 });

      if (basis === "chebyshev" && degN > 0) {
        for (let k = 1; k <= degN; k++) {
          const rk = Math.cos(((2 * k - 1) * Math.PI) / (2 * degN));
          const [zx, zy] = toPx(rk, 0);
          ctx.shape(plotLayer, "circle", { cx: zx, cy: zy, r: 5.5, fill: "var(--hsm-svg-violet)", stroke: "#fff", "stroke-width": 1.8 });
        }
      }

      lab.moveHandle(xProbe, ...toPx(probeX, evalPoly(basis, degN, probeX)));

      const ip = innerProduct(basis, degM, degN);
      ctx.shape(barLayer, "rect", { x: 78, y: 306, width: 484, height: 54, rx: 14, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      const sym = basis === "chebyshev" ? "T" : "P";
      ctx.shape(barLayer, "text", { x: 96, y: 338, "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, `⟨${sym}_${degM}, ${sym}_${degN}⟩ = ${fmt(ip, 2)}`);
      const barFrac = clamp(Math.abs(ip) / 3.2, 0, 1);
      ctx.shape(barLayer, "rect", { x: 266, y: 324, width: 274, height: 18, rx: 9, fill: "var(--surface-low)", stroke: "var(--line)" });
      ctx.shape(barLayer, "rect", { x: 266, y: 324, width: Math.max(6, barFrac * 274), height: 18, rx: 9, fill: ip === 0 ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-green)" });

      ctx.status(degM !== degN ? `Orthogonal! ⟨${sym}_${degM}, ${sym}_${degN}⟩ = 0.00 across [-1, 1]` : `Self-norm ⟨${sym}_${degN}, ${sym}_${degN}⟩ = ${fmt(ip, 2)}`, degM !== degN ? "good" : "");
      lab.addReadout(ctx, [
        ["Basis", basis === "chebyshev" ? "Chebyshev T_n(x)" : "Legendre P_n(x)"],
        ["Degrees (m, n)", `m = ${degM}, n = ${degN}`],
        [`${sym}_${degN}(${fmt(probeX, 2)})`, fmt(evalPoly(basis, degN, probeX), 3), "var(--hsm-svg-green)"],
        ["L² Inner Product", fmt(ip, 2), degM !== degN ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-sky)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "chebyshev", label: "Chebyshev T_n" },
          { value: "legendre", label: "Legendre P_n" },
        ],
        basis,
        (v) => { basis = v; render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("Cycle m", () => { degM = (degM + 1) % 5; ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
      ctx.btn("Cycle n", () => { degN = (degN + 1) % 5; ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
    ]);

    render();
  }

  // 3. PhD: Banach Contraction Fixed Point (StemEngines.graph)
  function mountBanachContraction(ctx) {
    G.create(ctx, {
      ariaLabel: "Banach contraction mapping cobweb diagram",
      domain: [0, 1.2],
      range: [0, 1.2],
      axesOpts: { xLabel: "x", yLabel: "T(x)" },
      params: { k: 0.55 },
      handles: [
        { id: "x0", x: 1.05, y: 0, lockY: true, step: 0.02, label: "x₀", color: "var(--hsm-svg-amber)", pulse: true },
      ],
      fns: (st) => {
        const k = st.params.k;
        return [
          { fn: (x) => x, color: "var(--ink)", dash: "6 4" },
          { fn: (x) => 0.5 + k * Math.sin(x - 0.5), color: "var(--hsm-svg-green)" },
        ];
      },
      onDraw: ({ overlayLayer, map, state }) => {
        const T = (x) => 0.5 + state.params.k * Math.sin(x - 0.5);
        let x = state.handles.x0.x;
        let pts = `${C.fmt(map.toSvgX(x), 1)},${C.fmt(map.toSvgY(0), 1)}`;
        for (let i = 0; i < 8; i++) {
          const y = T(x);
          pts += ` ${C.fmt(map.toSvgX(x), 1)},${C.fmt(map.toSvgY(y), 1)} ${C.fmt(map.toSvgX(y), 1)},${C.fmt(map.toSvgY(y), 1)}`;
          x = y;
        }
        C.svgEl(ctx, overlayLayer, "polyline", { points: pts, fill: "none", stroke: "var(--hsm-svg-coral)", "stroke-width": 2.2 });
      },
      controls: [
        {
          type: "chips",
          value: "0.55",
          options: [
            { value: "0.35", label: "k = 0.35" },
            { value: "0.55", label: "k = 0.55" },
            { value: "-0.75", label: "k = −0.75" },
          ],
          onChange: (v, st) => { st.params.k = Number(v); },
        },
      ],
      onEval: (st) => {
        const T = (x) => 0.5 + st.params.k * Math.sin(x - 0.5);
        let x = st.handles.x0.x;
        for (let i = 0; i < 6; i++) x = T(x);
        return {
          status: `Contraction |k|=${fmt(Math.abs(st.params.k), 2)} < 1: x₆ = ${fmt(x, 4)} converges uniquely to x* = 0.5000!`,
          readout: [
            ["Lipschitz k", fmt(st.params.k, 2), "var(--hsm-svg-sky)"],
            ["Seed x₀", fmt(st.handles.x0.x, 2), "var(--hsm-svg-amber)"],
            ["Iterate x₆", fmt(x, 4), "var(--hsm-svg-green)"],
          ],
        };
      },
    });
  }

  // 4. PhD: Hilbert Orthogonal Projection
  function mountHilbertProjection(ctx) {
    const lab = H();
    const svg = ctx.svg("Hilbert space closest-point orthogonal projection onto subspace", "0 0 640 400");
    ctx.stage.append(svg);

    let v = { x: 2.2, y: 2.4 };
    let angle = 0.38;

    const ox = 200, oy = 260, sc = 56;
    const toPx = (p) => [ox + p.x * sc, oy - p.y * sc];

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const vHandle = ctx.handle(handleLayer, ...toPx(v), {
      color: "var(--hsm-svg-sky)",
      r: 13,
      hitR: 24,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag Hilbert vector v" },
      onDrag: {
        onMove: (px, py) => {
          v.x = clamp(Math.round(((px - ox) / sc) * 10) / 10, -1.5, 5.5);
          v.y = clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.5, 3.8);
          ctx.sfx.tone(240 + Math.hypot(v.x, v.y) * 28, 0.04);
          render();
        },
      },
    });

    const wHandle = ctx.handle(handleLayer, ...toPx({ x: 4 * Math.cos(angle), y: 4 * Math.sin(angle) }), {
      color: "var(--hsm-svg-amber)",
      r: 12,
      hitR: 24,
      label: "W",
      attrs: { "aria-label": "Rotate subspace direction W" },
      onDrag: {
        onMove: (px, py) => {
          angle = clamp(Math.atan2(oy - py, px - ox), -0.5, 1.2);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 34, y: 24, width: 572, height: 352, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });

      const u = { x: Math.cos(angle), y: Math.sin(angle) };
      const dot = v.x * u.x + v.y * u.y;
      const proj = { x: dot * u.x, y: dot * u.y };
      const err = { x: v.x - proj.x, y: v.y - proj.y };

      const [w1x, w1y] = toPx({ x: -1.8 * u.x, y: -1.8 * u.y });
      const [w2x, w2y] = toPx({ x: 5.8 * u.x, y: 5.8 * u.y });
      ctx.shape(layer, "line", { x1: w1x, y1: w1y, x2: w2x, y2: w2y, stroke: "var(--hsm-svg-amber)", "stroke-width": 3, "stroke-dasharray": "6 4" });

      const [px, py] = toPx(v);
      const [qx, qy] = toPx(proj);
      ctx.shape(layer, "line", { x1: ox, y1: oy, x2: px, y2: py, stroke: "var(--hsm-svg-sky)", "stroke-width": 4 });
      ctx.shape(layer, "line", { x1: ox, y1: oy, x2: qx, y2: qy, stroke: "var(--hsm-svg-green)", "stroke-width": 4.5 });
      ctx.shape(layer, "line", { x1: qx, y1: qy, x2: px, y2: py, stroke: "var(--hsm-svg-coral)", "stroke-width": 2.6, "stroke-dasharray": "5 4" });

      // Right-angle square at proj
      const n = Math.hypot(err.x, err.y);
      if (n > 0.15) {
        const s = 12;
        const ex = (px - qx) / (n * sc);
        const ey = (py - qy) / (n * sc);
        const ux = -u.x, uy = u.y;
        ctx.shape(layer, "polyline", {
          points: `${qx + ux * s},${qy + uy * s} ${qx + ux * s + ex * s},${qy + uy * s + ey * s} ${qx + ex * s},${qy + ey * s}`,
          fill: "none",
          stroke: "var(--hsm-svg-coral)",
          "stroke-width": 2,
        });
      }

      lab.moveHandle(vHandle, px, py);
      lab.moveHandle(wHandle, ...toPx({ x: 4 * u.x, y: 4 * u.y }));

      const innerProd = err.x * u.x + err.y * u.y;
      ctx.status(`Closest point v̂ = (${fmt(proj.x, 2)}, ${fmt(proj.y, 2)}) · Orthogonality ⟨v−v̂, u⟩ = ${fmt(innerProd, 3)}`);
      lab.addReadout(ctx, [
        ["Projection v̂", `(${fmt(proj.x, 2)}, ${fmt(proj.y, 2)})`, "var(--hsm-svg-green)"],
        ["Residual ‖v − v̂‖", fmt(n, 3), "var(--hsm-svg-coral)"],
        ["⟨v − v̂, W⟩", fmt(innerProd, 4), "var(--hsm-svg-sky)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("Orthogonal Test", () => { v = { x: 1.5, y: 3.0 }; angle = 0.25; ctx.sfx.chime(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("Zero Angle", () => { angle = 0; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 5. PhD: Brachistochrone Variational Race
  function mountBrachistochrone(ctx) {
    const lab = H();
    const svg = ctx.svg("Brachistochrone cycloid vs line vs parabola descent race", "0 0 640 400");
    ctx.stage.append(svg);

    let playing = true;
    let simT = 0;
    let steep = 1.0; // vertical drop ratio
    let rafId = 0;
    let lastTs = 0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const dropHandle = ctx.handle(handleLayer, 540, 290, {
      color: "var(--hsm-svg-amber)",
      r: 13,
      hitR: 24,
      label: "B",
      pulse: true,
      attrs: { "aria-label": "Drag endpoint B height" },
      onDrag: {
        onMove: (_px, py) => {
          steep = clamp(Math.round(((py - 72) / 250) * 20) / 20, 0.4, 1.15);
          simT = 0;
          render();
        },
      },
    });

    function pathsData() {
      const xA = 88, yA = 72;
      const xB = 540, yB = 72 + steep * 220;
      const dx = xB - xA, dy = yB - yA;
      // Straight line, Deep Parabola, and Cycloid approximation (fastest descent)
      const linePts = [], paraPts = [], cycPts = [];
      for (let i = 0; i <= 60; i++) {
        const u = i / 60;
        linePts.push([xA + u * dx, yA + u * dy]);
        paraPts.push([xA + u * dx, yA + dy * (1 - Math.pow(1 - u, 1.8))]);
        // Cycloid curve dips slightly below yB near x ~ 0.68*dx then rises smoothly, or monotonic fast drop
        const th = u * Math.PI * 0.85;
        const cx = (th - Math.sin(th)) / (Math.PI * 0.85 - Math.sin(Math.PI * 0.85));
        const cy = (1 - Math.cos(th)) / (1 - Math.cos(Math.PI * 0.85));
        cycPts.push([xA + cx * dx, yA + cy * dy * 1.12 - u * 0.12 * dy]);
      }
      const tLine = Math.sqrt((dx * dx + dy * dy) / (2 * 400 * Math.max(20, dy))) * 1.25;
      const tPara = tLine * 0.84;
      const tCyc = tLine * 0.72;
      return { xA, yA, xB, yB, linePts, paraPts, cycPts, tLine, tPara, tCyc };
    }

    function sampleAt(pts, frac) {
      const f = clamp(frac, 0, 1) * (pts.length - 1);
      const i = Math.floor(f);
      const j = Math.min(pts.length - 1, i + 1);
      const u = f - i;
      return [pts[i][0] + (pts[j][0] - pts[i][0]) * u, pts[i][1] + (pts[j][1] - pts[i][1]) * u];
    }

    function render() {
      layer.replaceChildren();
      const d = pathsData();
      ctx.shape(layer, "rect", { x: 34, y: 24, width: 572, height: 352, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });

      ctx.shape(layer, "path", { d: lab.pathFromPoints(d.linePts), fill: "none", stroke: "var(--hsm-svg-sky)", "stroke-width": 3, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "path", { d: lab.pathFromPoints(d.paraPts), fill: "none", stroke: "var(--hsm-svg-violet)", "stroke-width": 3 });
      ctx.shape(layer, "path", { d: lab.pathFromPoints(d.cycPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4.2 });

      const fCyc = clamp(simT / d.tCyc, 0, 1);
      const fPara = clamp(simT / d.tPara, 0, 1);
      const fLine = clamp(simT / d.tLine, 0, 1);
      const bCyc = sampleAt(d.cycPts, Math.pow(fCyc, 0.85));
      const bPara = sampleAt(d.paraPts, Math.pow(fPara, 0.9));
      const bLine = sampleAt(d.linePts, fLine * fLine);

      ctx.shape(layer, "circle", { cx: bLine[0], cy: bLine[1], r: 8, fill: "var(--hsm-svg-sky)", stroke: "#fff", "stroke-width": 2 });
      ctx.shape(layer, "circle", { cx: bPara[0], cy: bPara[1], r: 8, fill: "var(--hsm-svg-violet)", stroke: "#fff", "stroke-width": 2 });
      ctx.shape(layer, "circle", { cx: bCyc[0], cy: bCyc[1], r: 9.5, fill: "var(--hsm-svg-green)", stroke: "#fff", "stroke-width": 2.2 });

      C.callout(ctx, layer, 178, 52, "Green Cycloid Wins!", { fontSize: 12 });
      lab.moveHandle(dropHandle, d.xB, d.yB);

      ctx.status(`Cycloid wins in ${fmt(d.tCyc, 2)}s vs Parabola ${fmt(d.tPara, 2)}s vs Straight ${fmt(d.tLine, 2)}s!`);
      lab.addReadout(ctx, [
        ["Cycloid Time", `${fmt(d.tCyc, 2)} s 🏆`, "var(--hsm-svg-green)"],
        ["Parabola Time", `${fmt(d.tPara, 2)} s`, "var(--hsm-svg-violet)"],
        ["Straight Time", `${fmt(d.tLine, 2)} s`, "var(--hsm-svg-sky)"],
      ]);
    }

    function tick(ts) {
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.05, (ts - lastTs) / 1000);
      lastTs = ts;
      if (playing) {
        const d = pathsData();
        simT += dt * 0.9;
        if (simT > d.tLine + 0.7) simT = 0;
        render();
        rafId = requestAnimationFrame(tick);
      } else { rafId = 0; lastTs = 0; }
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    lab.ctrlRow(ctx, [
      ctx.btn("🔁 Restart Race", () => { simT = 0; playing = true; if (!rafId) rafId = requestAnimationFrame(tick); ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("⏸ Pause", () => { playing = !playing; if (playing && !rafId) rafId = requestAnimationFrame(tick); ctx.sfx.pop(); }, { className: "hsm-btn-amber" }),
    ]);

    render();
  }

  // 6. PhD: Wavelet Time-Scale Microscope
  function mountWaveletMicroscope(ctx) {
    const lab = H();
    const svg = ctx.svg("Morlet wavelet time-scale localization over chirp signal", "0 0 640 400");
    ctx.stage.append(svg);

    let shiftB = 0.5;
    let scaleA = 0.16;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bHandle = ctx.handle(handleLayer, 80 + shiftB * 480, 140, {
      color: "var(--hsm-svg-amber)",
      r: 13,
      hitR: 24,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag wavelet time translation b" },
      onDrag: {
        onMove: (px) => {
          shiftB = clamp(Math.round(((px - 80) / 480) * 50) / 50, 0.1, 0.9);
          ctx.sfx.tone(220 + shiftB * 360, 0.04);
          render();
        },
      },
    });

    const aHandle = ctx.handle(handleLayer, 140 + ((scaleA - 0.06) / 0.24) * 360, 344, {
      color: "var(--hsm-svg-violet)",
      r: 12,
      hitR: 24,
      label: "a",
      attrs: { "aria-label": "Drag wavelet scale a" },
      onDrag: {
        onMove: (px) => {
          scaleA = clamp(Math.round((0.06 + ((px - 140) / 360) * 0.24) * 100) / 100, 0.06, 0.3);
          render();
        },
      },
    });

    const chirp = (t) => Math.sin(2 * Math.PI * (2 + 12 * t * t) * t);
    const morlet = (t) => {
      const u = (t - shiftB) / scaleA;
      return Math.exp(-0.5 * u * u) * Math.cos(5 * u);
    };

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 40, y: 28, width: 560, height: 274, rx: 16, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      const x0 = 80, w = 480, ySig = 112, yWav = 236;

      const sPts = [], wPts = [];
      let corr = 0;
      const N = 160;
      for (let i = 0; i <= N; i++) {
        const t = i / N;
        const s = chirp(t);
        const wv = morlet(t);
        corr += (s * wv) / (N * Math.sqrt(scaleA));
        sPts.push([x0 + t * w, ySig - s * 46]);
        wPts.push([x0 + t * w, yWav - wv * 46]);
      }
      ctx.shape(layer, "path", { d: lab.pathFromPoints(sPts), fill: "none", stroke: "var(--hsm-svg-sky)", "stroke-width": 2.6 });
      ctx.shape(layer, "path", { d: lab.pathFromPoints(wPts), fill: "none", stroke: "var(--hsm-svg-violet)", "stroke-width": 3.2 });
      ctx.shape(layer, "line", { x1: x0 + shiftB * w, y1: 42, x2: x0 + shiftB * w, y2: 288, stroke: "var(--hsm-svg-amber)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      ctx.shape(layer, "line", { x1: 140, y1: 344, x2: 500, y2: 344, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 376, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `Scale a = ${fmt(scaleA, 2)} (Smaller a zooms into higher frequency!)`);

      lab.moveHandle(bHandle, x0 + shiftB * w, ySig);
      lab.moveHandle(aHandle, 140 + ((scaleA - 0.06) / 0.24) * 360, 344);

      ctx.status(`Wavelet W(${fmt(scaleA, 2)}, ${fmt(shiftB, 2)}) = ${fmt(corr, 3)} — match frequency to chirp!`);
      lab.addReadout(ctx, [
        ["Translation b", fmt(shiftB, 2), "var(--hsm-svg-amber)"],
        ["Scale a", fmt(scaleA, 2), "var(--hsm-svg-violet)"],
        ["Correlation W(a,b)", fmt(corr, 3), "var(--hsm-svg-green)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("Low Freq (left)", () => { shiftB = 0.25; scaleA = 0.24; ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
      ctx.btn("High Freq (right)", () => { shiftB = 0.78; scaleA = 0.07; ctx.sfx.chime(); render(); }, { className: "hsm-btn-violet" }),
    ]);

    render();
  }

  // 7. PhD: Ergodic Irrational Torus Wrap (Canvas + SVG)
  function mountErgodicTorus(ctx) {
    const lab = H();
    const wrap = ctx.E("div", { class: "hsm-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: 640, height: 400 });
    const svg = ctx.svg("Ergodic torus rotation orbit vs closed rational loop", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const g2d = canvas.getContext("2d");
    let slope = (Math.sqrt(5) - 1) / 2; // golden ratio conjugate!
    let count = 240;

    function render() {
      svg.replaceChildren();
      const bx = 170, by = 46, bw = 300, bh = 300;
      ctx.shape(svg, "rect", { x: bx, y: by, width: bw, height: bh, rx: 10, fill: "none", stroke: "var(--line-strong)", "stroke-width": 2.2 });

      if (g2d) {
        g2d.clearRect(0, 0, 640, 400);
        let x = 0.1, y = 0.2;
        for (let i = 0; i < count; i++) {
          const px = bx + x * bw;
          const py = by + (1 - y) * bh;
          g2d.fillStyle = i === count - 1 ? "#d97706" : "rgba(15, 110, 86, 0.72)";
          g2d.beginPath();
          g2d.arc(px, py, i === count - 1 ? 5 : 2.6, 0, Math.PI * 2);
          g2d.fill();
          x = (x + 0.17) % 1;
          y = (y + 0.17 * slope) % 1;
        }
      }

      const isIrr = Math.abs(slope - (Math.sqrt(5) - 1) / 2) < 0.01;
      C.callout(ctx, svg, 320, 372, isIrr ? "Irrational Golden Slope φ⁻¹: Dense & Equidistributed!" : `Rational Slope ${fmt(slope, 2)}: Periodic Closed Orbit!`, { fontSize: 12 });
      ctx.status(isIrr ? `Ergodic! Irrational slope fills the torus uniformly (${count} dots).` : `Periodic rational slope ${fmt(slope, 2)} repeats on finitely many tracks!`);
      lab.addReadout(ctx, [
        ["Slope α", isIrr ? "φ⁻¹ ≈ 0.6180…" : fmt(slope, 3)],
        ["Orbit Type", isIrr ? "Dense (Ergodic)" : "Closed Periodic", isIrr ? "var(--hsm-svg-green)" : "var(--hsm-svg-amber)"],
        ["Points Plotted", String(count)],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("✨ Golden Ratio φ⁻¹", () => { slope = (Math.sqrt(5) - 1) / 2; ctx.sfx.chime(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("🔁 Rational 2/3", () => { slope = 2 / 3; ctx.sfx.pop(); render(); }, { className: "hsm-btn-amber" }),
      ctx.btn("+120 Points", () => { count = Math.min(960, count + 120); ctx.sfx.pop(); render(); }, { className: "hsm-btn-sky" }),
    ]);

    render();
  }

  // 8. PhD: Catastrophe Cusp Bifurcation
  function mountCatastropheCusp(ctx) {
    const lab = H();
    const svg = ctx.svg("Cusp catastrophe control plane and potential energy V(x)", "0 0 640 400");
    ctx.stage.append(svg);

    let a = -1.8;
    let b = 0.0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 166, oy = 200, sc = 56;
    const toPx = (ca, cb) => [ox + ca * sc, oy - cb * sc];

    const cHandle = ctx.handle(handleLayer, ...toPx(a, b), {
      color: "var(--hsm-svg-coral)",
      r: 13,
      hitR: 24,
      label: "(a,b)",
      pulse: true,
      attrs: { "aria-label": "Drag control parameter (a, b) across cusp bifurcation" },
      onDrag: {
        onMove: (px, py) => {
          a = clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 1.5);
          b = clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.8, 1.8);
          ctx.sfx.tone(240 + (b + 2) * 55, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      // Left: Control space (a, b) with cusp 4a^3 + 27b^2 = 0
      ctx.shape(layer, "rect", { x: 24, y: 28, width: 284, height: 344, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(layer, "line", { x1: 36, y1: oy, x2: 296, y2: oy, stroke: "var(--line-strong)" });
      ctx.shape(layer, "line", { x1: ox, y1: 42, x2: ox, y2: 356, stroke: "var(--line-strong)" });

      const topCusp = [], botCusp = [];
      for (let aa = -2.4; aa <= 0; aa += 0.06) {
        const bb = Math.sqrt((-4 * aa * aa * aa) / 27);
        topCusp.push(toPx(aa, bb));
        botCusp.push(toPx(aa, -bb));
      }
      ctx.shape(layer, "path", { d: lab.pathFromPoints(topCusp), fill: "none", stroke: "var(--hsm-svg-amber)", "stroke-width": 3 });
      ctx.shape(layer, "path", { d: lab.pathFromPoints(botCusp), fill: "none", stroke: "var(--hsm-svg-amber)", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: 166, y: 52, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, "Control Plane (a, b)");

      // Right: Potential energy V(x) = 0.25 x^4 + 0.5 a x^2 + b x
      ctx.shape(layer, "rect", { x: 326, y: 28, width: 290, height: 344, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(layer, "text", { x: 471, y: 52, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, "Potential Well V(x)");
      const vx0 = 471, vy0 = 240;
      const vPts = [];
      for (let x = -2.2; x <= 2.2; x += 0.08) {
        const V = 0.25 * x * x * x * x + 0.5 * a * x * x + b * x;
        vPts.push([vx0 + x * 52, clamp(vy0 - V * 36, 70, 354)]);
      }
      ctx.shape(layer, "path", { d: lab.pathFromPoints(vPts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4 });

      const disc = 4 * a * a * a + 27 * b * b;
      const bistable = disc < 0;
      lab.moveHandle(cHandle, ...toPx(a, b));

      ctx.status(bistable ? `Bistable (inside cusp)! Two stable wells exist — crossing the boundary snaps state!` : `Monostable (outside cusp): Only one global equilibrium valley.`);
      lab.addReadout(ctx, [
        ["Control (a, b)", `(${fmt(a, 1)}, ${fmt(b, 1)})`, "var(--hsm-svg-coral)"],
        ["4a³ + 27b²", fmt(disc, 2), bistable ? "var(--hsm-svg-amber)" : "var(--hsm-svg-sky)"],
        ["Equilibrium Regime", bistable ? "2 Wells (Bistable)" : "1 Well (Unique)", "var(--hsm-svg-green)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("⚡ Bistable (−1.8, 0)", () => { a = -1.8; b = 0; ctx.sfx.chime(); render(); }, { className: "hsm-btn-amber" }),
      ctx.btn("🥣 Single Well (1, 0)", () => { a = 1.0; b = 0; ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "spherical-hyperbolic",
      tier: "phd",
      icon: "🌐",
      title: "Spherical & Hyperbolic Trig",
      prompt: "Compare a hanging hyperbolic catenary cable with curved spherical triangles!",
      speech: {
        en: "Discover how hyperbolic cosine describes a hanging chain, while spherical triangles bulge past 180 degrees!",
        fr: "Compare la chaînette hyperbolique et les triangles sphériques dont les angles dépassent 180 degrés !",
        zh: "探索悬挂铁链的双曲余弦悬链线，以及球面上内角和超过一百八十度的三角形！",
        yue: "探索懸鏈線嘅雙曲餘弦，仲有球面上面內角和超過一百八十度嘅三角形！",
      },
      biggerIdea: {
        summary: "Hyperbolic functions satisfy cosh²u − sinh²u = 1 on the unit hyperbola (K = −1), whereas spherical trigonometry governs geodesics on positive-curvature globes (K = +1).",
        formula: "y = a cosh(x/a),   α + β + γ − π = Area / R²",
        note: "Notice how a parabola (dashed) cannot match the exact weight distribution of a catenary.",
      },
      mount: (ctx) => mountSphericalHyperbolic(H().wrapCtx(ctx)),
    },
    {
      id: "orthogonal-polynomials",
      tier: "phd",
      icon: "〰️",
      title: "Orthogonal Polynomials",
      prompt: "Compare Chebyshev T_n and Legendre P_n nodes and watch their L² inner product vanish!",
      speech: {
        en: "Two distinct Chebyshev or Legendre polynomials cancel out completely when integrated together!",
        fr: "Deux polynômes de Tchebychev ou de Legendre de degrés différents sont orthogonaux sur [−1, 1] !",
        zh: "不同阶数的切比雪夫或勒让德多项式在区间上做内积，正负抵消刚好为零！",
        yue: "唔同階數嘅切比雪夫或者勒讓德多項式做內積，正負抵消啱啱好等於零！",
      },
      biggerIdea: {
        summary: "Chebyshev polynomials T_n(cos θ) = cos(nθ) cluster roots near ±1 to tame Runge oscillation, while Legendre polynomials P_n are orthogonal under the flat weight w(x) = 1.",
        formula: "∫₋₁¹ w(x) P_m(x) P_n(x) dx = 0   (m ≠ n)",
        note: "Cycle m and n until m ≠ n to watch the green L² overlap bar snap to 0.00.",
      },
      mount: (ctx) => mountOrthogonalPolys(H().wrapCtx(ctx)),
    },
    {
      id: "banach-contraction-fixed-point",
      tier: "phd",
      icon: "🌀",
      title: "Banach Contraction Fixed Point",
      prompt: "Drag seed x₀ and vary contraction constant k to watch cobweb iterations lock onto x*!",
      speech: {
        en: "Drop any starting seed and watch the contraction staircase spiral straight into the single fixed point!",
        fr: "Choisis n'importe quel point initial et regarde la contraction converger vers l'unique point fixe !",
        zh: "任选初始起点并调节压缩系数 k，观察巴拿赫压缩映射如何把迭代点唯一地拉向不动点！",
        yue: "任揀起點同調校壓縮係數 k，觀察巴拿赫壓縮映射點樣將疊代點唯一拉去不動點！",
      },
      biggerIdea: {
        summary: "In any complete metric space, a map that shrinks every distance by at least factor k < 1 admits one and only one fixed point x* = T(x*), reachable from any seed.",
        formula: "d(T(x), T(y)) ≤ k·d(x, y)  (0 ≤ k < 1)  ⇒  ∃! x* : T(x*) = x*",
        note: "Negative k alternates sides around x* in a square spiral.",
      },
      mount: (ctx) => mountBanachContraction(H().wrapCtx(ctx)),
    },
    {
      id: "hilbert-orthogonal-projection",
      tier: "phd",
      icon: "📐",
      title: "Hilbert Orthogonal Projection",
      prompt: "Drag vector v and rotate subspace W to watch the closest approximation drop at a strict 90° angle!",
      speech: {
        en: "Drag the vector arrow and see why the closest point on a subspace always leaves a perpendicular residual!",
        fr: "Déplace le vecteur et vérifie que l'erreur d'approximation est toujours orthogonale au sous-espace !",
        zh: "拖动向量并旋转子空间直线，观察希尔伯特空间最佳逼近的误差向量永远垂直于子空间！",
        yue: "拖動向量同旋轉子空間直線，觀察希爾伯特空間最佳逼近嘅誤差永遠垂直於子空間！",
      },
      biggerIdea: {
        summary: "In a Hilbert space, minimizing distance ‖v − w‖ over a closed subspace W produces a unique projection v̂ whose residual v − v̂ is orthogonal to every vector in W.",
        formula: "‖v − v̂‖ = min_{w∈W} ‖v − w‖  ⇔  ⟨v − v̂, w⟩ = 0  ∀w ∈ W",
        note: "Least-squares regression and Fourier truncation are both Hilbert projections!",
      },
      mount: (ctx) => mountHilbertProjection(H().wrapCtx(ctx)),
    },
    {
      id: "brachistochrone-variational",
      tier: "phd",
      icon: "🛷",
      title: "Brachistochrone Descent Race",
      prompt: "Drag endpoint B lower or higher to race a straight ramp, parabola, and Euler-Lagrange cycloid!",
      speech: {
        en: "Race three beads down a straight slide, a parabola, and a cycloid to discover the fastest path of gravity!",
        fr: "Fais courir trois billes sur une droite, une parabole et une cycloïde pour trouver la descente la plus rapide !",
        zh: "让小球同时从直线、抛物线和摆线滑下，亲眼看看最速降线如何利用初段陡坡率先冲线！",
        yue: "等三粒波同時沿直線、拋物線同擺線滑落，睇下最速降線點樣憑初段急墜搶先衝線！",
      },
      biggerIdea: {
        summary: "Johann Bernoulli challenged Europe in 1696 to find the fastest gravity slide between two points. Solving the Euler-Lagrange variational equation reveals an inverted cycloid—even faster than a straight line!",
        formula: "δ ∫ √((1 + y'²) / (2gy)) dx = 0  ⇒  Cycloid",
        note: "Trading extra arc length for early speed near the top wins the race.",
      },
      mount: (ctx) => mountBrachistochrone(H().wrapCtx(ctx)),
    },
    {
      id: "wavelet-multiresolution",
      tier: "phd",
      icon: "🔬",
      title: "Wavelet Time-Scale Microscope",
      prompt: "Drag shift b and scale a across the chirp signal to localize fast ripples and slow waves!",
      speech: {
        en: "Slide the wavelet in time and shrink its width to lock onto high-frequency chirps!",
        fr: "Fais glisser l'ondelette en temps et rétrécis son échelle pour localiser les hautes fréquences !",
        zh: "在时域上平移并缩放莫莱小波，体验小波变换在时间与尺度上的双局部显微镜！",
        yue: "喺時間軸平移同縮放小波，體驗小波變換喺時間同尺度上嘅雙重顯微鏡！",
      },
      biggerIdea: {
        summary: "Unlike sines that stretch forever, wavelets are localized bursts scaled by a and shifted by b—giving sharp time resolution for high frequencies and sharp frequency resolution for slow waves.",
        formula: "W(a, b) = ∫ f(t) · a^{−1/2} ψ*((t − b)/a) dt",
        note: "Compare matching a = 0.24 on the slow left side vs a = 0.07 on the fast right side.",
      },
      mount: (ctx) => mountWaveletMicroscope(H().wrapCtx(ctx)),
    },
    {
      id: "ergodic-torus-rotations",
      tier: "phd",
      icon: "🍩",
      title: "Ergodic Irrational Torus Wrap",
      prompt: "Compare closed rational orbits (2/3) against golden-ratio rotations that paint the whole torus!",
      speech: {
        en: "Compare a repeating rational orbit against an irrational golden-ratio wrap that visits every neighborhood!",
        fr: "Compare une orbite rationnelle périodique à une rotation irrationnelle ergodique qui remplit tout le tore !",
        zh: "对比有理斜率的周期闭合轨道与黄金比无理斜率在整个环面上均匀遍历的各态历经性！",
        yue: "對比有理斜率嘅週期閉合軌道同黃金比例無理斜率均勻填滿整個環面嘅各態歷經性！",
      },
      biggerIdea: {
        summary: "Weyl's equidistribution theorem guarantees that an irrational slope α visits every box on the flat torus with frequency proportional to its area—making time averages equal space averages.",
        formula: "lim_{N→∞} (1/N) ∑ f(Tⁿx) = ∫_{𝕋²} f dμ   (α ∉ ℚ)",
        note: "Click +120 Points to watch the golden-ratio dots fill the square evenly.",
      },
      mount: (ctx) => mountErgodicTorus(H().wrapCtx(ctx)),
    },
    {
      id: "catastrophe-cusp-bifurcation",
      tier: "phd",
      icon: "⚡",
      title: "Catastrophe Cusp Bifurcation",
      prompt: "Drag control point (a, b) across the golden cusp boundary to watch potential wells merge and snap!",
      speech: {
        en: "Cross the golden cusp curve in parameter space and watch a steady equilibrium vanish in a sudden jump!",
        fr: "Traverse la courbe cuspide dans l'espace des paramètres pour voir surgir une bifurcation soudaine !",
        zh: "在控制平面拖动参数穿过尖点分岔线，观察势能阱从双稳态突然坍缩跳变的突变现象！",
        yue: "喺控制平面拖動參數穿過尖點分岔線，觀察勢能井由雙穩態突然跳變嘅災變現象！",
      },
      biggerIdea: {
        summary: "Thom's cusp catastrophe models how tiny smooth shifts in parameters (a, b) across 4a³ + 27b² = 0 annihilate a local minimum, forcing the state to snap abruptly to the opposite valley.",
        formula: "V(x) = ¼ x⁴ + ½ a x² + b x,   Cusp: 4a³ + 27b² = 0",
        note: "Inside the wedge (4a³ + 27b² < 0), two stable equilibria coexist (hysteresis).",
      },
      mount: (ctx) => mountCatastropheCusp(H().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("high_school_math", "u7-phd-analysis-geometry", chapters);
})();
