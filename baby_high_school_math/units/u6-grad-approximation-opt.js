/* Unit 6 (Master's): Functional Approximation, Optimization, Spectral & Stochastics — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const G = window.StemEngines.graph;
  const P = window.StemEngines.prob;
  const { clamp, fmt, safeDiv } = C;

  function H() {
    return window.HsmLab;
  }

  // 1. MS: Weierstrass & Bernstein Polynomials (StemEngines.graph)
  function mountWeierstrassBernstein(ctx) {
    function targetFn(x, kind) {
      if (kind === "step") return x < 0.48 ? 0.2 : 0.85;
      if (kind === "tent") return 1 - Math.abs(2 * x - 1);
      return Math.abs(2 * x - 1);
    }
    function bernstein(n, x, kind) {
      let sum = 0;
      for (let k = 0; k <= n; k++) {
        const w = P.binomialPmf(k, n, clamp(x, 0, 1));
        sum += targetFn(k / n, kind) * w;
      }
      return sum;
    }

    G.create(ctx, {
      ariaLabel: "Weierstrass uniform approximation via Bernstein polynomials",
      domain: [0, 1],
      range: [-0.08, 1.12],
      axesOpts: { xLabel: "x", yLabel: "B_n(f; x)" },
      params: { n: 6, kind: "vee" },
      handles: [
        {
          id: "probe",
          x: 0.5,
          y: 0.2,
          lockY: true,
          label: "x",
          color: "var(--hsm-svg-amber)",
          pulse: true,
          snapY: (x, st) => bernstein(st.params.n, x, st.params.kind),
        },
      ],
      fns: (st) => [
        { fn: (x) => targetFn(x, st.params.kind), color: "var(--ink)", dash: "6 4" },
        { fn: (x) => bernstein(st.params.n, x, st.params.kind), color: "var(--hsm-svg-green)" },
      ],
      controls: [
        {
          type: "chips",
          value: "vee",
          options: [
            { value: "vee", label: "|2x−1| Corner" },
            { value: "tent", label: "Tent Peak" },
            { value: "step", label: "Heaviside Step" },
          ],
          onChange: (v, st) => { st.params.kind = v; },
        },
        {
          type: "chips",
          value: "6",
          options: [
            { value: "4", label: "n = 4" },
            { value: "10", label: "n = 10" },
            { value: "24", label: "n = 24" },
            { value: "48", label: "n = 48" },
          ],
          onChange: (v, st) => { st.params.n = Number(v); },
        },
      ],
      onEval: (st) => {
        const x = st.handles.probe.x;
        const bVal = bernstein(st.params.n, x, st.params.kind);
        const fVal = targetFn(x, st.params.kind);
        return {
          status: `Bernstein degree n = ${st.params.n}: |B_n(x) − f(x)| = ${fmt(Math.abs(bVal - fVal), 3)}`,
          readout: [
            ["Degree n", String(st.params.n), "var(--hsm-svg-green)"],
            ["B_n(f; x)", fmt(bVal, 3)],
            ["Target f(x)", fmt(fVal, 3)],
            ["Gap |B_n − f|", fmt(Math.abs(bVal - fVal), 3), "var(--hsm-svg-amber)"],
          ],
        };
      },
    });
  }

  // 2. MS: Sturm-Liouville Eigenmodes
  function mountSturmLiouville(ctx) {
    const lab = H();
    const svg = ctx.svg("Sturm-Liouville vibrating eigenmodes and node zeros", "0 0 640 400");
    ctx.stage.append(svg);

    let modeN = 2;
    let stiffness = 0.0; // weight variation w(x) = 1 + stiffness * x
    let phase = 0.6;
    let rafId = 0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const kHandle = ctx.handle(handleLayer, 320 + stiffness * 140, 332, {
      color: "var(--hsm-svg-amber)",
      r: 13,
      hitR: 24,
      label: "w",
      pulse: true,
      attrs: { "aria-label": "Drag density gradient stiffness" },
      onDrag: {
        onMove: (px) => {
          stiffness = clamp(Math.round(((px - 320) / 140) * 10) / 10, -0.8, 0.8);
          ctx.sfx.tone(240 + modeN * 60 + stiffness * 40, 0.04);
          render();
        },
      },
    });

    function evalMode(u) {
      // Phase-warped eigenfunction on [0, 1] approximating -(y'') = lambda*(1 + stiffness*(u-0.5))*y
      const warp = u + 0.16 * stiffness * u * (1 - u);
      return Math.sin(modeN * Math.PI * warp);
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 44, y: 36, width: 552, height: 246, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      const x0 = 74;
      const w = 492;
      const cy = 158;
      ctx.shape(layer, "line", { x1: x0, y1: cy, x2: x0 + w, y2: cy, stroke: "var(--line-strong)", "stroke-dasharray": "4 4" });

      const envAmp = 82 * Math.cos(phase);
      const pts = [];
      const envPtsTop = [];
      const envPtsBot = [];
      for (let i = 0; i <= 120; i++) {
        const u = i / 120;
        const y = evalMode(u);
        pts.push([x0 + u * w, cy - envAmp * y]);
        envPtsTop.push([x0 + u * w, cy - 82 * y]);
        envPtsBot.push([x0 + u * w, cy + 82 * y]);
      }
      ctx.shape(layer, "path", { d: lab.pathFromPoints(envPtsTop), fill: "none", stroke: "var(--hsm-svg-sky)", "stroke-width": 1.6, "stroke-dasharray": "4 4", opacity: 0.55 });
      ctx.shape(layer, "path", { d: lab.pathFromPoints(envPtsBot), fill: "none", stroke: "var(--hsm-svg-sky)", "stroke-width": 1.6, "stroke-dasharray": "4 4", opacity: 0.55 });
      ctx.shape(layer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4.2 });

      // Interior zero nodes = n - 1
      for (let k = 1; k < modeN; k++) {
        const target = k / modeN;
        let lo = 0, hi = 1;
        for (let it = 0; it < 16; it++) {
          const mid = (lo + hi) * 0.5;
          if (mid + 0.16 * stiffness * mid * (1 - mid) < target) lo = mid;
          else hi = mid;
        }
        const nx = x0 + (lo + hi) * 0.5 * w;
        ctx.shape(layer, "circle", { cx: nx, cy, r: 6, fill: "var(--hsm-svg-coral)", stroke: "#ffffff", "stroke-width": 2 });
      }

      ctx.shape(layer, "line", { x1: 180, y1: 332, x2: 460, y2: 332, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 368, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `Density Skew w = ${fmt(stiffness, 1)} (Nodes always = n − 1 = ${modeN - 1})`);
      lab.moveHandle(kHandle, 320 + stiffness * 140, 332);

      const lambda = modeN * modeN * Math.PI * Math.PI * (1 - 0.1 * stiffness);
      ctx.status(`Mode n = ${modeN}: λ_${modeN} ≈ ${fmt(lambda, 1)} · Exactly ${modeN - 1} interior zeros!`);
      lab.addReadout(ctx, [
        ["Eigenmode n", String(modeN), "var(--hsm-svg-green)"],
        ["Eigenvalue λₙ", fmt(lambda, 2), "var(--hsm-svg-sky)"],
        ["Interior Nodes", `${modeN - 1} (Sturm Oscillation)`, "var(--hsm-svg-coral)"],
      ]);
    }

    let last = 0;
    function tick(ts) {
      if (!last) last = ts;
      const dt = Math.min(0.05, (ts - last) / 1000);
      last = ts;
      phase = (phase + dt * (1.8 + modeN * 0.7)) % (Math.PI * 2);
      render();
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
    ctx.onCleanup(() => cancelAnimationFrame(rafId));

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `n = ${n}` })),
        String(modeN),
        (v) => { modeN = Number(v); ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 3. MS: Convex Optimization Duality (StemEngines.graph)
  function mountConvexDuality(ctx) {
    // Primal: min (x - 2)^2 + 1 subject to x <= 1 -> x* = 1, p* = 2.
    // Lagrangian L(x, lam) = (x - 2)^2 + 1 + lam*(x - 1) -> min_x at x = 2 - lam/2, g(lam) = 1 + lam - lam^2/4 -> max at lam* = 2, d* = 2.
    G.create(ctx, {
      ariaLabel: "Convex Lagrangian relaxation and strong duality",
      domain: [-1.5, 4.5],
      range: [-1, 6],
      axesOpts: { xLabel: "x", yLabel: "L(x, λ)" },
      handles: [
        { id: "lam", x: 1.0, y: 1.75, label: "λ", color: "var(--hsm-svg-amber)", pulse: true, lockX: false, stepY: 0.1 },
      ],
      fns: (st) => {
        const lam = clamp(st.handles.lam.y, 0, 4.5);
        return [
          { fn: (x) => (x - 2) * (x - 2) + 1, color: "var(--hsm-svg-green)" },
          { fn: (x) => (x - 2) * (x - 2) + 1 + lam * (x - 1), color: "var(--hsm-svg-sky)", dash: "6 4" },
          { fn: () => 1 + lam - 0.25 * lam * lam, color: "var(--hsm-svg-amber)" },
        ];
      },
      markers: (st) => {
        const lam = clamp(st.handles.lam.y, 0, 4.5);
        const xMin = 2 - 0.5 * lam;
        const gVal = 1 + lam - 0.25 * lam * lam;
        if (Math.abs(xMin - 1) < 0.45 && Math.abs(gVal - 2) < 0.45) {
          return [{ x: 1, y: 2, color: "var(--hsm-svg-green-strong)", label: `p*=d*=${fmt(gVal, 2)}` }];
        }
        return [
          { x: 1, y: 2, color: "var(--hsm-svg-coral)", label: "p*=2 (x≤1)" },
          { x: xMin, y: gVal, color: "var(--hsm-svg-sky)", label: `g(λ)=${fmt(gVal, 2)}` },
        ];
      },
      controls: [
        {
          type: "button",
          label: "🎯 Optimal Dual λ* = 2",
          opts: { className: "hsm-btn-mint" },
          onClick: (st) => { st.handles.lam = { x: 1.0, y: 2.0 }; },
        },
      ],
      onEval: (st) => {
        const lam = clamp(st.handles.lam.y, 0, 4.5);
        const gVal = 1 + lam - 0.25 * lam * lam;
        const gap = Math.max(0, 2 - gVal);
        return {
          status: gap < 0.03 ? "✅ Strong duality! Dual peak d* = 2.00 equals primal p* = 2.00!" : `Dual lower bound g(${fmt(lam, 2)}) = ${fmt(gVal, 2)} ≤ p* = 2.00`,
          readout: [
            ["Dual Price λ ≥ 0", fmt(lam, 2), "var(--hsm-svg-amber)"],
            ["Dual Value g(λ)", fmt(gVal, 3), "var(--hsm-svg-sky)"],
            ["Duality Gap p* − g(λ)", fmt(gap, 3), gap < 0.03 ? "var(--hsm-svg-green-strong)" : "var(--hsm-svg-coral)"],
          ],
        };
      },
    });
  }

  // 4. MS: Spectral Graph & Fiedler Cut
  function mountSpectralGraph(ctx) {
    const lab = H();
    const svg = ctx.svg("6-node graph with interactive edges and Fiedler spectral cut", "0 0 640 400");
    ctx.stage.append(svg);

    const nodes = [
      { id: 0, x: 150, y: 120 },
      { id: 1, x: 120, y: 260 },
      { id: 2, x: 250, y: 190 },
      { id: 3, x: 390, y: 190 },
      { id: 4, x: 520, y: 120 },
      { id: 5, x: 490, y: 260 },
    ];
    const edges = [
      { u: 0, v: 1, on: true },
      { u: 0, v: 2, on: true },
      { u: 1, v: 2, on: true },
      { u: 2, v: 3, on: true }, // bridge!
      { u: 0, v: 4, on: false },
      { u: 3, v: 4, on: true },
      { u: 3, v: 5, on: true },
      { u: 4, v: 5, on: true },
    ];

    const layer = ctx.shape(svg, "g", {});

    function computeFiedler() {
      const n = nodes.length;
      const L = Array.from({ length: n }, () => new Float64Array(n));
      for (const e of edges) {
        if (!e.on) continue;
        L[e.u][e.u] += 1; L[e.v][e.v] += 1;
        L[e.u][e.v] -= 1; L[e.v][e.u] -= 1;
      }
      // Power iteration on (maxDeg*I - L) orthogonal to all-ones to estimate Fiedler vector & lambda2
      const shift = 6;
      let v = [-1, -1, -0.5, 0.5, 1, 1];
      let lambda2 = 0;
      for (let it = 0; it < 40; it++) {
        const w = new Array(n).fill(0);
        for (let i = 0; i < n; i++) {
          let sum = shift * v[i];
          for (let j = 0; j < n; j++) sum -= L[i][j] * v[j];
          w[i] = sum;
        }
        const mean = w.reduce((a, b) => a + b, 0) / n;
        for (let i = 0; i < n; i++) w[i] -= mean;
        const norm = Math.hypot(...w) || 1;
        for (let i = 0; i < n; i++) v[i] = w[i] / norm;
      }
      let lv = 0;
      for (let i = 0; i < n; i++) {
        let row = 0;
        for (let j = 0; j < n; j++) row += L[i][j] * v[j];
        lv += v[i] * row;
      }
      lambda2 = Math.max(0, lv);
      return { fiedler: v, lambda2 };
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 28, y: 28, width: 584, height: 344, rx: 20, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      const { fiedler, lambda2 } = computeFiedler();

      edges.forEach((e, idx) => {
        const a = nodes[e.u];
        const b = nodes[e.v];
        const g = ctx.shape(layer, "g", {
          class: "hsm-svg-btn",
          role: "button",
          tabindex: 0,
          "aria-label": `Toggle edge ${e.u + 1}-${e.v + 1}`,
        });
        ctx.shape(g, "line", { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: "transparent", "stroke-width": 22 });
        ctx.shape(g, "line", {
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          stroke: e.on ? (e.u === 2 && e.v === 3 ? "var(--hsm-svg-amber)" : "var(--ink)") : "var(--line)",
          "stroke-width": e.on ? 4 : 2,
          "stroke-dasharray": e.on ? null : "6 5",
          opacity: e.on ? 0.85 : 0.45,
        });
        const toggle = () => { e.on = !e.on; ctx.sfx.pop(); render(); };
        g.addEventListener("click", toggle);
        g.addEventListener("keydown", (ev) => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); toggle(); } });
      });

      nodes.forEach((nd, i) => {
        const sign = fiedler[i] >= 0;
        ctx.shape(layer, "circle", { cx: nd.x, cy: nd.y, r: 24, fill: sign ? "var(--hsm-svg-sky)" : "var(--hsm-svg-green)", stroke: "#ffffff", "stroke-width": 2.5 });
        ctx.shape(layer, "text", { x: nd.x, y: nd.y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--hsm-svg-on-accent)" }, String(i + 1));
        ctx.shape(layer, "text", { x: nd.x, y: nd.y + 40, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--ink)" }, `v₂=${fmt(fiedler[i], 2)}`);
      });

      ctx.status(lambda2 < 0.05 ? "⚠️ λ₂ = 0: Graph disconnected into two separate components!" : `Fiedler Algebraic Connectivity λ₂ = ${fmt(lambda2, 3)} (tap any edge to toggle!)`);
      lab.addReadout(ctx, [
        ["Spectral Gap λ₂", fmt(lambda2, 3), lambda2 < 0.05 ? "var(--hsm-svg-crimson)" : "var(--hsm-svg-green)"],
        ["Active Edges", String(edges.filter((e) => e.on).length)],
        ["Cluster Split", fiedler.map((v, i) => (v >= 0 ? `+${i + 1}` : `−${i + 1}`)).join(" ")],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("✂️ Cut Bridge 3–4", () => { edges[3].on = false; edges[4].on = false; ctx.sfx.whoosh(); render(); }, { className: "hsm-btn-amber" }),
      ctx.btn("🔗 Add Cross-Link", () => { edges[3].on = true; edges[4].on = true; ctx.sfx.chime(); render(); }, { className: "hsm-btn-mint" }),
    ]);

    render();
  }

  // 5. MS: Bézier & De Casteljau Splines
  function mountBezierSplines(ctx) {
    const lab = H();
    const svg = ctx.svg("Cubic Bezier spline with De Casteljau construction handles", "0 0 640 400");
    ctx.stage.append(svg);

    let pts = [
      { x: 96, y: 310, lbl: "P₀", col: "#0284c7" },
      { x: 180, y: 74, lbl: "P₁", col: "#6d28d9" },
      { x: 460, y: 74, lbl: "P₂", col: "#6d28d9" },
      { x: 544, y: 310, lbl: "P₃", col: "#0284c7" },
    ];
    let t = 0.5;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pHandles = pts.map((p, i) =>
      ctx.handle(handleLayer, p.x, p.y, {
        color: p.col,
        r: 12,
        hitR: 24,
        label: p.lbl,
        onDrag: {
          onMove: (px, py) => {
            p.x = clamp(px, 44, 596);
            p.y = clamp(py, 36, 336);
            ctx.sfx.tone(240 + i * 40, 0.04);
            render();
          },
        },
      }),
    );

    const tHandle = ctx.handle(handleLayer, 140 + t * 360, 362, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Slide De Casteljau parameter t" },
      onDrag: {
        onMove: (px) => {
          t = clamp(Math.round(((px - 140) / 360) * 20) / 20, 0, 1);
          render();
        },
      },
    });

    const lerpPt = (a, b, u) => ({ x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u });

    function evalBezier(u) {
      const q0 = lerpPt(pts[0], pts[1], u);
      const q1 = lerpPt(pts[1], pts[2], u);
      const q2 = lerpPt(pts[2], pts[3], u);
      const r0 = lerpPt(q0, q1, u);
      const r1 = lerpPt(q1, q2, u);
      const b = lerpPt(r0, r1, u);
      return { q0, q1, q2, r0, r1, b };
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 26, y: 20, width: 588, height: 320, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });

      // Control polygon
      ctx.shape(layer, "polyline", { points: pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" "), fill: "none", stroke: "var(--line-strong)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      const curve = [];
      for (let i = 0; i <= 80; i++) {
        const pt = evalBezier(i / 80).b;
        curve.push([pt.x, pt.y]);
      }
      ctx.shape(layer, "path", { d: lab.pathFromPoints(curve), fill: "none", stroke: "var(--hsm-svg-green)", "stroke-width": 4.2 });

      const dc = evalBezier(t);
      ctx.shape(layer, "polyline", { points: `${dc.q0.x},${dc.q0.y} ${dc.q1.x},${dc.q1.y} ${dc.q2.x},${dc.q2.y}`, fill: "none", stroke: "var(--hsm-svg-sky)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: dc.r0.x, y1: dc.r0.y, x2: dc.r1.x, y2: dc.r1.y, stroke: "var(--hsm-svg-amber)", "stroke-width": 2.6 });
      ctx.shape(layer, "circle", { cx: dc.b.x, cy: dc.b.y, r: 7, fill: "var(--hsm-svg-coral)", stroke: "#ffffff", "stroke-width": 2 });

      ctx.shape(layer, "line", { x1: 140, y1: 362, x2: 500, y2: 362, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 320, y: 390, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--ink)" }, `De Casteljau Parameter t = ${fmt(t, 2)}`);

      pts.forEach((p, i) => lab.moveHandle(pHandles[i], p.x, p.y));
      lab.moveHandle(tHandle, 140 + t * 360, 362);

      ctx.status(`B(${fmt(t, 2)}) = (${Math.round(dc.b.x)}, ${Math.round(dc.b.y)}) along tangent segment R₀R₁!`);
      lab.addReadout(ctx, [
        ["Parameter t", fmt(t, 2), "var(--hsm-svg-amber)"],
        ["Curve Point B(t)", `(${Math.round(dc.b.x)}, ${Math.round(dc.b.y)})`, "var(--hsm-svg-green)"],
        ["Tangent Vector", `(${Math.round(dc.r1.x - dc.r0.x)}, ${Math.round(dc.r1.y - dc.r0.y)})`],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("⌒ Arch", () => { pts[1].y = 66; pts[2].y = 66; ctx.sfx.pop(); render(); }, { className: "hsm-btn-mint" }),
      ctx.btn("∿ S-Curve", () => { pts[1].y = 66; pts[2].y = 310; ctx.sfx.pop(); render(); }, { className: "hsm-btn-violet" }),
    ]);

    render();
  }

  // 6. MS: Newton vs Secant Convergence (StemEngines.graph)
  function mountNewtonSecant(ctx) {
    const f = (x) => x * x * x - 2 * x - 2;
    const fp = (x) => 3 * x * x - 2;
    G.create(ctx, {
      ariaLabel: "Newton vs Secant root finding iteration steps",
      domain: [-1.5, 3.2],
      range: [-4, 8],
      axesOpts: { xLabel: "x", yLabel: "f(x)" },
      params: { method: "newton" },
      handles: [
        { id: "x0", x: 2.6, y: 0, lockY: true, step: 0.05, label: "x₀", color: "var(--hsm-svg-amber)", pulse: true },
      ],
      fns: [{ fn: f, color: "var(--hsm-svg-green)" }],
      onDraw: ({ overlayLayer, map, state }) => {
        let x = state.handles.x0.x;
        let prevX = x - 0.35;
        for (let k = 0; k < 4; k++) {
          const y = f(x);
          const sx = map.clampSvgX(map.toSvgX(x));
          const sy = map.clampSvgY(map.toSvgY(y));
          const zy = map.toSvgY(0);
          C.svgEl(ctx, overlayLayer, "line", { x1: C.fmt(sx, 1), y1: C.fmt(zy, 1), x2: C.fmt(sx, 1), y2: C.fmt(sy, 1), stroke: "var(--hsm-svg-sky)", "stroke-width": 1.6, "stroke-dasharray": "4 3" });
          let nextX = x;
          if (state.params.method === "newton") {
            const d = fp(x);
            nextX = Math.abs(d) > 0.05 ? x - y / d : x;
          } else {
            const denom = f(x) - f(prevX);
            nextX = Math.abs(denom) > 1e-4 ? x - (y * (x - prevX)) / denom : x;
            prevX = x;
          }
          const nx = map.clampSvgX(map.toSvgX(nextX));
          C.svgEl(ctx, overlayLayer, "line", { x1: C.fmt(sx, 1), y1: C.fmt(sy, 1), x2: C.fmt(nx, 1), y2: C.fmt(zy, 1), stroke: "var(--hsm-svg-coral)", "stroke-width": 2 });
          C.svgEl(ctx, overlayLayer, "circle", { cx: C.fmt(nx, 1), cy: C.fmt(zy, 1), r: 4, fill: "var(--hsm-svg-coral)" });
          x = nextX;
        }
      },
      controls: [
        {
          type: "chips",
          value: "newton",
          options: [
            { value: "newton", label: "Newton Tangent" },
            { value: "secant", label: "Secant Chord" },
          ],
          onChange: (v, st) => { st.params.method = v; },
        },
      ],
      onEval: (st) => {
        let x = st.handles.x0.x;
        let prevX = x - 0.35;
        for (let k = 0; k < 4; k++) {
          const y = f(x);
          if (st.params.method === "newton") {
            const d = fp(x);
            x = Math.abs(d) > 0.05 ? x - y / d : x;
          } else {
            const denom = y - f(prevX);
            const nx = Math.abs(denom) > 1e-4 ? x - (y * (x - prevX)) / denom : x;
            prevX = x;
            x = nx;
          }
        }
        return {
          status: `4 ${st.params.method} steps from x₀ = ${fmt(st.handles.x0.x, 2)} reach x₄ = ${fmt(x, 5)} (true root ≈ 1.76929)`,
          readout: [
            ["Initial Seed x₀", fmt(st.handles.x0.x, 2), "var(--hsm-svg-amber)"],
            ["After 4 Steps x₄", fmt(x, 5), "var(--hsm-svg-green)"],
            ["Residual |f(x₄)|", fmt(Math.abs(f(x)), 5), "var(--hsm-svg-coral)"],
          ],
        };
      },
    });
  }

  // 7. MS: Sobolev Smoothness Norms H1 (StemEngines.graph)
  function mountSobolevNorms(ctx) {
    G.create(ctx, {
      ariaLabel: "Sobolev L2 vs H1 derivative energy norms",
      domain: [-1.5, 1.5],
      range: [-0.2, 1.4],
      axesOpts: { xLabel: "x", yLabel: "u(x)" },
      params: { shape: "smooth" },
      handles: [
        { id: "w", x: 0.65, y: 0.5, lockY: true, step: 0.05, label: "w", color: "var(--hsm-svg-amber)", pulse: true },
      ],
      fns: (st) => {
        const w = clamp(Math.abs(st.handles.w.x), 0.15, 1.2);
        const fn =
          st.params.shape === "smooth"
            ? (x) => Math.exp(-(x * x) / (w * w))
            : st.params.shape === "kink"
              ? (x) => Math.max(0, 1 - Math.abs(x) / w)
              : (x) => Math.pow(Math.max(0, 1 - Math.abs(x) / w), 0.5);
        return [
          { fn, color: "var(--hsm-svg-green)" },
          { fn: (x) => clamp(Math.abs(G.finiteDiff(fn, x, 0.01)) * 0.25, 0, 1.3), color: "var(--hsm-svg-coral)", dash: "5 4" },
        ];
      },
      controls: [
        {
          type: "chips",
          value: "smooth",
          options: [
            { value: "smooth", label: "Gaussian C∞" },
            { value: "kink", label: "Hat Spike H¹" },
            { value: "cusp", label: "Sharp Cusp" },
          ],
          onChange: (v, st) => { st.params.shape = v; },
        },
      ],
      onEval: (st) => {
        const w = clamp(Math.abs(st.handles.w.x), 0.15, 1.2);
        const fn =
          st.params.shape === "smooth"
            ? (x) => Math.exp(-(x * x) / (w * w))
            : st.params.shape === "kink"
              ? (x) => Math.max(0, 1 - Math.abs(x) / w)
              : (x) => Math.pow(Math.max(0, 1 - Math.abs(x) / w), 0.5);
        let l2 = 0, h1grad = 0;
        const n = 120, dx = 3 / n;
        for (let i = 0; i < n; i++) {
          const x = -1.5 + (i + 0.5) * dx;
          const u = fn(x);
          const du = G.finiteDiff(fn, x, 0.01);
          l2 += u * u * dx;
          h1grad += du * du * dx;
        }
        const h1 = Math.sqrt(l2 + h1grad);
        return {
          status: `Width w = ${fmt(w, 2)} · ‖u‖_L² = ${fmt(Math.sqrt(l2), 2)} · ‖u‖_H¹ = ${fmt(h1, 2)}`,
          readout: [
            ["Width w", fmt(w, 2), "var(--hsm-svg-amber)"],
            ["L² Norm ‖u‖", fmt(Math.sqrt(l2), 3), "var(--hsm-svg-green)"],
            ["Gradient Energy ∫|u'|²", fmt(h1grad, 2), "var(--hsm-svg-coral)"],
            ["Sobolev ‖u‖_H¹", fmt(h1, 3), "var(--hsm-svg-sky)"],
          ],
        };
      },
    });
  }

  // 8. MS: Martingale Fair-Game Walks (Canvas ensemble + SVG axes)
  function mountMartingaleFairGames(ctx) {
    const lab = H();
    const wrap = ctx.E("div", { class: "hsm-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: 640, height: 400 });
    const svg = ctx.svg("Martingale random walk ensemble", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const g2d = canvas.getContext("2d");
    const steps = 40;
    let paths = [];
    let drift = 0; // 0 = fair martingale, +0.15 = submartingale

    function simulate() {
      paths = [];
      for (let p = 0; p < 24; p++) {
        const arr = [0];
        let val = 0;
        for (let t = 1; t <= steps; t++) {
          val += (Math.random() < 0.5 ? 1 : -1) * 0.8 + drift;
          arr.push(val);
        }
        paths.push(arr);
      }
      render();
    }

    function render() {
      svg.replaceChildren();
      const x0 = 56, x1 = 604, yMid = 200, ySc = 18;
      ctx.shape(svg, "rect", { x: x0, y: 26, width: x1 - x0, height: 348, rx: 14, fill: "none", stroke: "var(--line)" });
      ctx.shape(svg, "line", { x1: x0, y1: yMid, x2: x1, y2: yMid, stroke: "var(--ink)", "stroke-width": 1.6, "stroke-dasharray": "5 4", opacity: 0.6 });

      const meanEnd = paths.reduce((acc, p) => acc + p[steps], 0) / Math.max(1, paths.length);
      if (g2d) {
        g2d.clearRect(0, 0, 640, 400);
        g2d.lineWidth = 1.6;
        paths.forEach((arr, idx) => {
          g2d.strokeStyle = idx % 2 === 0 ? "rgba(15, 110, 86, 0.42)" : "rgba(2, 132, 199, 0.42)";
          g2d.beginPath();
          arr.forEach((v, t) => {
            const px = x0 + (t / steps) * (x1 - x0);
            const py = clamp(yMid - v * ySc, 30, 370);
            if (t === 0) g2d.moveTo(px, py);
            else g2d.lineTo(px, py);
          });
          g2d.stroke();
        });
        // Empirical mean path
        g2d.strokeStyle = "#d97706";
        g2d.lineWidth = 3.5;
        g2d.beginPath();
        for (let t = 0; t <= steps; t++) {
          const m = paths.reduce((acc, p) => acc + p[t], 0) / paths.length;
          const px = x0 + (t / steps) * (x1 - x0);
          const py = clamp(yMid - m * ySc, 30, 370);
          if (t === 0) g2d.moveTo(px, py);
          else g2d.lineTo(px, py);
        }
        g2d.stroke();
      }

      C.callout(ctx, svg, 470, 54, `Sample Mean at t=${steps}: ${fmt(meanEnd, 2)}`, { fontSize: 12 });
      ctx.status(drift === 0 ? `Fair Martingale: E[X_${steps}] = 0.00 (sample mean = ${fmt(meanEnd, 2)})` : `Drifted Submartingale (+${fmt(drift, 2)}/step): sample mean = ${fmt(meanEnd, 2)}`);
      lab.addReadout(ctx, [
        ["Process Type", drift === 0 ? "Martingale (Fair)" : "Submartingale (+Drift)"],
        ["Sample Paths", String(paths.length)],
        ["Empirical Mean", fmt(meanEnd, 2), "var(--hsm-svg-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0", label: "Fair Game (0)" },
          { value: "0.18", label: "Submartingale (+)" },
        ],
        "0",
        (v) => { drift = Number(v); simulate(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("🎲 Re-Roll 24 Walks", () => { ctx.sfx.pop(); simulate(); }, { className: "hsm-btn-mint" }),
    ]);

    simulate();
  }

  const chapters = [
    {
      id: "weierstrass-bernstein",
      tier: "ms",
      icon: "🎛️",
      title: "Weierstrass & Bernstein Polys",
      prompt: "Step degree n up to 48 and watch smooth Bernstein polynomials hug sharp corners!",
      speech: {
        en: "Increase the degree and watch smooth Bernstein polynomials creep closer to sharp corners and steps!",
        fr: "Augmente le degré des polynômes de Bernstein pour épouser uniformément n'importe quelle fonction continue !",
        zh: "提高伯恩斯坦多项式的阶数，直观见证魏尔斯特拉斯一致逼近定理！",
        yue: "提高伯恩斯坦多項式嘅階數，親眼見證魏爾斯特拉斯一致逼近定理！",
      },
      biggerIdea: {
        summary: "Weierstrass proved every continuous curve on a closed interval can be hugged arbitrarily closely by a single polynomial—and Bernstein built them explicitly using binomial coin-flip weights.",
        formula: "B_n(f; x) = ∑_{k=0}^n f(k/n) C(n, k) xᵏ (1 − x)^{n−k}",
        note: "Notice how B_n preserves shapes smoothly without Runge wiggles.",
      },
      mount: (ctx) => mountWeierstrassBernstein(H().wrapCtx(ctx)),
    },
    {
      id: "sturm-liouville-eigenmodes",
      tier: "ms",
      icon: "🎻",
      title: "Sturm-Liouville Eigenmodes",
      prompt: "Step mode n = 1..5 and skew string density w to count exact zero-crossings!",
      speech: {
        en: "Switch vibrating string modes and tilt density to see Sturm's oscillation theorem count nodes!",
        fr: "Change de mode propre et modifie la densité pour vérifier le théorème d'oscillation de Sturm !",
        zh: "切换振弦本征模态并改变密度分布，验证斯图姆-刘维尔定理中节点个数永远等于阶数减一！",
        yue: "切換振弦本征模態同埋改變密度分佈，驗證施圖姆-劉維爾定理入面節點數目永遠等於階數減一！",
      },
      biggerIdea: {
        summary: "Even when a violin string varies in thickness along its length, Sturm-Liouville theory guarantees discrete eigenvalues λ₁ < λ₂ < … where the n-th mode crosses zero exactly n − 1 times.",
        formula: "−(p(x)y')' + q(x)y = λ w(x) y",
        note: "Red dots mark the stationary nodal points that never move.",
      },
      mount: (ctx) => mountSturmLiouville(H().wrapCtx(ctx)),
    },
    {
      id: "convex-optimization-duality",
      tier: "ms",
      icon: "⚖️",
      title: "Convex Optimization Duality",
      prompt: "Drag dual price λ ≥ 0 to lift the dashed Lagrange relaxation right up to primal optimum p*!",
      speech: {
        en: "Raise the dual price lambda until the relaxed curve's lowest valley touches the constrained optimum!",
        fr: "Ajuste le multiplicateur de Lagrange lambda pour hisser la borne duale jusqu'au coût primal !",
        zh: "拖动对偶乘子 λ，抬升拉格朗日松弛下界直到与原问题最优值强对偶重合！",
        yue: "拖動對偶乘子 λ，抬高拉格朗日鬆弛下界直到同原問題最優值強對偶重合！",
      },
      biggerIdea: {
        summary: "Lagrange duality replaces hard walls (x ≤ 1) with a soft penalty price λ(x − 1). For convex problems, maximizing the lowest point g(λ) closes the duality gap completely.",
        formula: "g(λ) = inf_x L(x, λ) ≤ p*,   d* = max_{λ≥0} g(λ) = p*",
        note: "Watch the gap shrink to 0.000 at λ* = 2.",
      },
      mount: (ctx) => mountConvexDuality(H().wrapCtx(ctx)),
    },
    {
      id: "spectral-graph-eigenvalues",
      tier: "ms",
      icon: "🕸️",
      title: "Spectral Graph & Fiedler Cut",
      prompt: "Tap edges to cut or link the network and watch Fiedler vector v₂ cluster the graph!",
      speech: {
        en: "Click edges to snip bridges and watch the Laplacian's second eigenvector split the graph cleanly!",
        fr: "Clique sur les arêtes pour couper le pont et observer le vecteur de Fiedler séparer le graphe !",
        zh: "点击增删网络连边，观察图拉普拉斯矩阵的菲德勒特征向量如何自动识别社团划分！",
        yue: "點擊增刪網絡連線，觀察圖拉普拉斯矩陣嘅菲德勒特徵向量點樣自動分割社群！",
      },
      biggerIdea: {
        summary: "The graph Laplacian L = D − A always has smallest eigenvalue λ₁ = 0. Its second eigenvalue λ₂ (the Fiedler value) measures bottleneck connectivity, and its eigenvector's ± signs partition clusters.",
        formula: "L = D − A,   λ₂ = min_{x ⊥ 1} (xᵀLx)/(xᵀx)",
        note: "Cut the amber bridge 3–4 (and 1–5) to watch λ₂ drop to 0.",
      },
      mount: (ctx) => mountSpectralGraph(H().wrapCtx(ctx)),
    },
    {
      id: "bezier-spline-variational",
      tier: "ms",
      icon: "✒️",
      title: "Bézier & De Casteljau Splines",
      prompt: "Drag control corners P₀..P₃ and slide t to watch nested segments draw smooth CAD curves!",
      speech: {
        en: "Move the four control corners and slide t to watch De Casteljau's nested triangles sculpt a curve!",
        fr: "Déplace les quatre points de contrôle et fais glisser t pour construire la courbe de Bézier !",
        zh: "拖动四个控制点并滑动参数 t，观察德卡斯特里奥算法如何用嵌套线段画出光滑贝塞尔曲线！",
        yue: "拖動四個控制點同拉動參數 t，觀察德卡斯特里奧算法點樣用嵌套線段畫出光滑貝茲曲線！",
      },
      biggerIdea: {
        summary: "Cubic Bézier curves blend four anchor handles with Bernstein polynomials—and De Casteljau's recursive midpoint rule computes any point on the spline with pure straight lines.",
        formula: "B(t) = (1−t)³P₀ + 3(1−t)²t P₁ + 3(1−t)t² P₂ + t³P₃",
        note: "The orange inner segment R₀R₁ is always tangent to the curve at B(t).",
      },
      mount: (ctx) => mountBezierSplines(H().wrapCtx(ctx)),
    },
    {
      id: "newton-secant-basins",
      tier: "ms",
      icon: "🎯",
      title: "Newton vs Secant Convergence",
      prompt: "Drag seed x₀ along the axis to race quadratic Newton tangents against superlinear Secant chords!",
      speech: {
        en: "Slide the starting guess x zero and watch tangent slides zoom into the root in just four steps!",
        fr: "Déplace le point de départ x zéro et compare la vitesse des tangentes de Newton à la sécante !",
        zh: "拖动初始猜测点 x₀，对比牛顿切线法的二次收敛与割线法的超线性收敛！",
        yue: "拖動初始猜測點 x₀，對比牛頓切線法嘅二次收斂同割線法嘅超線性收斂！",
      },
      biggerIdea: {
        summary: "Newton's method rides the tangent line down to the x-axis, roughly doubling accurate digits each step (order 2). Secant replaces the derivative with two recent points (golden ratio order ≈ 1.618).",
        formula: "x_{k+1} = x_k − f(x_k) / f'(x_k)",
        note: "Notice what happens if x₀ starts near the flat local extremum where f'(x) ≈ 0!",
      },
      mount: (ctx) => mountNewtonSecant(H().wrapCtx(ctx)),
    },
    {
      id: "sobolev-smoothness-norms",
      tier: "ms",
      icon: "📏",
      title: "Sobolev Smoothness Norms H¹",
      prompt: "Narrow width w and switch between Gaussian, Hat Spike, and Cusp to measure derivative energy!",
      speech: {
        en: "Squeeze the bump narrower and compare its flat area against its steep derivative energy!",
        fr: "Rétrécis la bosse et compare son énergie L² à l'énergie de sa dérivée dans l'espace de Sobolev H¹ !",
        zh: "收窄波峰宽度并切换尖点形状，对比普通 L² 范数与包含导数能量的索伯列夫 H¹ 范数！",
        yue: "收窄波峰闊度同切換尖點形狀，對比普通 L² 範數同包含導數能量嘅索伯列夫 H¹ 範數！",
      },
      biggerIdea: {
        summary: "Two functions can look tiny in L² area while hiding wild spikes in their slopes. Sobolev spaces H¹ measure both height and slope energy together, taming PDE solutions.",
        formula: "‖u‖_{H¹}² = ∫ |u(x)|² dx + ∫ |u'(x)|² dx",
        note: "Watch the dashed coral slope curve shoot upward as w shrinks or at cusps.",
      },
      mount: (ctx) => mountSobolevNorms(H().wrapCtx(ctx)),
    },
    {
      id: "martingale-fair-games",
      tier: "ms",
      icon: "🎲",
      title: "Martingale Fair-Game Walks",
      prompt: "Launch 24 random walks and compare a fair zero-drift martingale against a biased upward drift!",
      speech: {
        en: "Roll twenty-four random coin walks at once and watch the average stay balanced in a fair game!",
        fr: "Lance vingt-quatre marches aléatoires à la fois et observe la moyenne rester stable dans un jeu équitable !",
        zh: "一次模拟二十四条随机游走路径，对比零漂移的公平鞅过程与带正漂移的下鞅！",
        yue: "一次模擬二十四條隨機遊走路徑，對比零漂移嘅公平鞅過程同帶正漂移嘅下鞅！",
      },
      biggerIdea: {
        summary: "A martingale models a completely fair game: knowing the entire past gives zero edge for predicting the next step, so tomorrow's expected value equals today's position.",
        formula: "E[X_{n+1} | ℱ_n] = X_n",
        note: "Individual paths wander far, yet the golden sample mean hugs 0 in a fair game.",
      },
      mount: (ctx) => mountMartingaleFairGames(H().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("high_school_math", "u6-grad-approximation-opt", chapters);
})();
