/* Unit 6 (MS / PhD): Analytic Combinatorics, G(n,p), Alteration, Steiner STS(7), Ehrhart, Zaslavsky, Associahedra & Flag Algebras. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp } = C;

  function helpers() {
    return window.ComboLab;
  }

  // 1. ms: Analytic Combinatorics Singularity Transfer
  function mountAnalyticSingularityTransfer(ctx) {
    const H = helpers();
    let rho = 0.75; // dominant pole in [0.5, 1.3]
    let alpha = 1; // 1 = simple pole, 2 = double pole

    const svg = ctx.svg("Analytic combinatorics singularity transfer", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    // Map rho on complex disk panel (left: cx=155, cy=185, unit circle R=88)
    const cx = 155;
    const cy = 185;
    const unitR = 88;

    const poleHandle = ctx.handle(handleLayer, cx + rho * unitR, cy, {
      color: "var(--cb-svg-coral)",
      r: 12,
      hitR: 24,
      label: "ρ",
      pulse: true,
      attrs: { "aria-label": "Drag dominant singularity pole rho" },
      onDrag: {
        onMove: (px) => {
          rho = clamp((px - cx) / unitR, 0.55, 1.35);
          render();
        },
      },
    });

    function coeff(n) {
      const base = Math.pow(1 / rho, n);
      return alpha === 1 ? base : (n + 1) * base;
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      // Left z-plane with |z|=1 and |z|=rho circle
      ctx.shape(layer, "text", { x: 155, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "ℂ-Plane: Pole z = ρ");
      ctx.shape(layer, "line", { x1: 30, y1: cy, x2: 280, y2: cy, stroke: "var(--cb-svg-grid)", "stroke-width": 1.6 });
      ctx.shape(layer, "line", { x1: cx, y1: 60, x2: cx, y2: 310, stroke: "var(--cb-svg-grid)", "stroke-width": 1.6 });
      ctx.shape(layer, "circle", { cx, cy, r: unitR, fill: "none", stroke: "var(--cb-svg-blue)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "circle", { cx, cy, r: rho * unitR, fill: "var(--cb-svg-mint-fill)", opacity: 0.45, stroke: "var(--cb-svg-mint)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: cx + unitR + 6, y: cy - 8, "font-size": 11, "font-weight": 800, fill: "var(--cb-svg-blue)" }, "|z|=1");
      H.moveHandle(poleHandle, cx + rho * unitR, cy);

      ctx.shape(layer, "text", { x: 155, y: 344, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: rho < 1 ? "var(--cb-svg-coral)" : "var(--cb-svg-mint)" }, rho < 1 ? `ρ=${H.fmt(rho, 2)} < 1 ⇒ Exponential Growth!` : rho > 1.02 ? `ρ=${H.fmt(rho, 2)} > 1 ⇒ Exponential Decay` : "ρ ≈ 1 ⇒ Polynomial Growth");

      // Right bar chart for [z^n](1 - z/ρ)^{-α} for n=0..6
      const vals = Array.from({ length: 7 }, (_, n) => coeff(n));
      const maxV = Math.max(1, ...vals);
      const plotRect = { x: 350, y: 56, w: 254, h: 248 };
      ctx.shape(layer, "rect", {
        x: plotRect.x,
        y: plotRect.y,
        width: plotRect.w,
        height: plotRect.h,
        rx: 8,
        fill: "var(--surface-lowest, var(--cb-svg-panel-soft))",
        stroke: "var(--cb-svg-panel-stroke)",
        "stroke-width": 1.2,
      });

      const xMin = -0.55;
      const xMax = 6.55;
      const yMax = maxV * 1.15;
      const map = C.axes(
        ctx,
        layer,
        plotRect,
        { x: [xMin, xMax], y: [0, yMax] },
        { frame: false, ticks: false },
      );

      // Draw y-ticks cleanly to the left of plotRect so they never overlap the n=0 bar
      const yStep = C.niceStep(yMax, 5);
      const yDec = yStep < 1 ? Math.min(2, Math.ceil(-Math.log10(yStep))) : 0;
      for (let ty = yStep; ty <= yMax + 1e-9; ty += yStep) {
        const sy = map.toSvgY(ty);
        if (sy < plotRect.y + 8 || sy > plotRect.y + plotRect.h - 4) continue;
        ctx.shape(
          layer,
          "text",
          {
            x: plotRect.x - 6,
            y: sy + 3.5,
            "text-anchor": "end",
            "font-size": 10.5,
            "font-weight": 700,
            fill: "var(--muted)",
          },
          H.fmt(ty, yDec),
        );
      }
      ctx.shape(
        layer,
        "text",
        { x: plotRect.x, y: plotRect.y - 8, "text-anchor": "start", "font-size": 11.5, "font-weight": 800 },
        "[zⁿ]f(z)",
      );
      ctx.shape(
        layer,
        "text",
        { x: plotRect.x + plotRect.w + 6, y: plotRect.y + plotRect.h + 4, "text-anchor": "start", "font-size": 11.5, "font-weight": 800 },
        "n",
      );

      const yZero = map.toSvgY(0);
      for (let n = 0; n <= 6; n++) {
        const v = vals[n];
        const sx = map.toSvgX(n);
        const sy = map.toSvgY(v);
        ctx.shape(layer, "rect", {
          x: sx - 12,
          y: sy,
          width: 24,
          height: Math.max(2, yZero - sy),
          rx: 5,
          fill: "var(--cb-svg-mint-fill)",
          opacity: 0.85,
          stroke: "var(--cb-svg-mint)",
          "stroke-width": 1.8,
        });
        ctx.shape(
          layer,
          "text",
          { x: sx, y: plotRect.y + plotRect.h + 15, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--muted)" },
          String(n),
        );
      }

      ctx.shape(layer, "text", { x: 460, y: 344, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `[z⁶]f(z) = ${H.fmt(vals[6], 2)} ~ ρ⁻⁶ · n^(${alpha - 1})`);

      H.addReadout(ctx, [
        ["Pole ρ", H.fmt(rho, 2)],
        ["Growth Base 1/ρ", H.fmt(1 / rho, 2), rho < 1 ? "var(--cb-svg-coral)" : "var(--cb-svg-mint)"],
        ["[z⁶] Coeff", H.fmt(vals[6], 2)],
      ]);
      ctx.status(`Singularity ρ=${H.fmt(rho, 2)} ⇒ base (1/ρ)=${H.fmt(1 / rho, 2)}`, rho < 1 ? "warn" : "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "Simple Pole (α=1)" },
          { value: "2", label: "Double Pole (α=2)" },
        ],
        "1",
        (v) => {
          alpha = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 2. ms: Random Graphs G(n,p) Giant Component Phase Transition
  function mountRandomGraphPhaseTransition(ctx) {
    const H = helpers();
    const N = 48;
    let c = 1.4; // expected degree c = n*p
    let seedEdges = [];

    // Pre-generate deterministic random edge weights u in [0,1] for all pairs so increasing c adds edges monotonically!
    for (let i = 0; i < N; i++) {
      for (let j = i + 1; j < N; j++) {
        // Pseudo-random deterministic threshold
        const h = Math.sin((i + 1) * 12.9898 + (j + 1) * 78.233) * 43758.5453;
        const u = h - Math.floor(h);
        seedEdges.push({ i, j, thr: u * N });
      }
    }

    const wrap = ctx.E("div", { class: "cb-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: 640, height: 400 });
    const svg = ctx.svg("Random graph G(n,p) phase transition", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const g2d = canvas.getContext("2d");
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 56;
    const x1 = 360;
    const yTrack = 358;
    const cHandle = ctx.handle(handleLayer, x0 + ((c - 0.2) / 2.8) * (x1 - x0), yTrack, {
      color: "var(--cb-svg-amber)",
      r: 13,
      hitR: 24,
      label: "c",
      pulse: true,
      attrs: { "aria-label": "Drag mean degree c = np across 1" },
      onDrag: {
        onMove: (px) => {
          c = clamp(0.2 + ((px - x0) / (x1 - x0)) * 2.8, 0.2, 3.0);
          render();
        },
      },
    });

    function survivalTheta(cVal) {
      if (cVal <= 1) return 0;
      let th = 0.8;
      for (let it = 0; it < 20; it++) th = 1 - Math.exp(-cVal * th);
      return th;
    }

    function render() {
      layer.replaceChildren();
      const active = seedEdges.filter((e) => e.thr <= c);
      const parent = Array.from({ length: N }, (_, i) => i);
      const size = Array(N).fill(1);
      const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
      for (const e of active) {
        const ra = find(e.i);
        const rb = find(e.j);
        if (ra !== rb) {
          parent[rb] = ra;
          size[ra] += size[rb];
        }
      }
      let giantRoot = 0;
      let giantSize = 0;
      for (let i = 0; i < N; i++) {
        const r = find(i);
        if (size[r] > giantSize) {
          giantSize = size[r];
          giantRoot = r;
        }
      }

      const cx = 208;
      const cy = 176;
      const R = 132;
      const pts = Array.from({ length: N }, (_, i) => {
        const ang = (i * 2 * Math.PI) / N;
        const rad = i % 2 === 0 ? R : R * 0.72;
        return [cx + rad * Math.cos(ang), cy + rad * Math.sin(ang)];
      });

      if (g2d) {
        const cs = getComputedStyle(canvas);
        const mint = cs.getPropertyValue("--cb-svg-mint").trim() || "#0f6e56";
        const muted = cs.getPropertyValue("--cb-svg-grid").trim() || "#cbd5e1";
        const blue = cs.getPropertyValue("--cb-svg-blue").trim() || "#0369a1";
        g2d.clearRect(0, 0, 640, 400);
        for (const e of active) {
          const inGiant = find(e.i) === giantRoot;
          g2d.strokeStyle = inGiant ? mint : muted;
          g2d.lineWidth = inGiant ? 2.2 : 1.1;
          g2d.beginPath();
          g2d.moveTo(pts[e.i][0], pts[e.i][1]);
          g2d.lineTo(pts[e.j][0], pts[e.j][1]);
          g2d.stroke();
        }
        for (let i = 0; i < N; i++) {
          const inGiant = find(i) === giantRoot;
          g2d.fillStyle = inGiant ? mint : blue;
          g2d.beginPath();
          g2d.arc(pts[i][0], pts[i][1], inGiant ? 4.8 : 3.2, 0, Math.PI * 2);
          g2d.fill();
        }
      }

      ctx.shape(layer, "line", { x1: x0, y1: yTrack, x2: x1, y2: yTrack, stroke: "var(--cb-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      // c=1 threshold tick
      const c1X = x0 + ((1.0 - 0.2) / 2.8) * (x1 - x0);
      ctx.shape(layer, "line", { x1: c1X, y1: yTrack - 14, x2: c1X, y2: yTrack + 14, stroke: "var(--cb-svg-coral)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: c1X, y: yTrack - 18, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cb-svg-coral)" }, "c=1");
      H.moveHandle(cHandle, x0 + ((c - 0.2) / 2.8) * (x1 - x0), yTrack);

      const theta = survivalTheta(c);
      const frac = giantSize / N;

      ctx.shape(layer, "rect", { x: 386, y: 28, width: 234, height: 344, rx: 18, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 503, y: 60, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `G(${N}, c/${N}), c = ${H.fmt(c, 2)}`);
      ctx.shape(layer, "text", { x: 503, y: 98, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: c > 1 ? "var(--cb-svg-mint)" : "var(--cb-svg-blue)" }, c > 1 ? "Supercritical (c > 1): Giant!" : "Subcritical (c ≤ 1): Dust");
      ctx.shape(layer, "text", { x: 503, y: 146, "text-anchor": "middle", "font-size": 15, "font-weight": 800 }, `|C₁| = ${giantSize}/${N} (${Math.round(frac * 100)}%)`);
      ctx.shape(layer, "text", { x: 503, y: 184, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--cb-svg-muted)" }, `Theory θ = ${Math.round(theta * 100)}%`);
      ctx.shape(layer, "text", { x: 503, y: 232, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `Edges = ${active.length}`);
      ctx.shape(layer, "text", { x: 503, y: 286, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Erdős-Rényi 1960:");
      ctx.shape(layer, "text", { x: 503, y: 308, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "O(log n) → Θ(n) jump at c=1");

      H.addReadout(ctx, [
        ["Mean Degree c", H.fmt(c, 2)],
        ["Giant |C₁|/n", `${Math.round(frac * 100)}%`, c > 1 ? "var(--cb-svg-mint)" : null],
        ["Theory θ", `${Math.round(theta * 100)}%`],
      ]);
      ctx.status(`c=${H.fmt(c, 2)} · Giant component ${giantSize}/${N} (${Math.round(frac * 100)}%)`, c > 1 ? "good" : "");
    }

    H.ctrlRow(ctx, [
      ctx.btn("c = 0.6 (Subcritical)", () => {
        c = 0.6;
        ctx.sfx.pop();
        render();
      }, { className: "cb-btn-sky" }),
      ctx.btn("c = 1.0 (Critical)", () => {
        c = 1.0;
        ctx.sfx.pop();
        render();
      }, { className: "cb-btn-amber" }),
      ctx.btn("c = 2.2 (Giant!)", () => {
        c = 2.2;
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-mint" }),
    ]);

    render();
  }

  // 3. ms: Probabilistic Method (Alteration & 2nd Moment)
  function mountProbabilisticAlteration(ctx) {
    const H = helpers();
    let n = 12;
    let p = 0.28;
    let removed = new Set();

    const svg = ctx.svg("Probabilistic alteration and second moment", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 56;
    const x1 = 336;
    const pHandle = ctx.handle(handleLayer, x0 + ((p - 0.05) / 0.55) * (x1 - x0), 344, {
      color: "var(--cb-svg-amber)",
      r: 13,
      hitR: 24,
      label: "p",
      pulse: true,
      attrs: { "aria-label": "Drag edge probability p" },
      onDrag: {
        onMove: (px) => {
          p = clamp(0.05 + ((px - x0) / (x1 - x0)) * 0.55, 0.05, 0.6);
          removed.clear();
          render();
        },
      },
    });

    function sampleEdges() {
      const edges = [];
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          const h = Math.sin((i + 3) * 19.13 + (j + 7) * 41.7) * 10000;
          const u = h - Math.floor(h);
          if (u < p) edges.push([i, j]);
        }
      }
      return edges;
    }

    function render() {
      layer.replaceChildren();
      const edges = sampleEdges();
      const expEdges = H.comb(n, 2) * p;
      const expAlpha = n - expEdges;
      const survivingEdges = edges.filter(([u, v]) => !removed.has(u) && !removed.has(v));
      const indepSize = n - removed.size;

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      const cx = 196;
      const cy = 166;
      const R = 114;
      const pts = Array.from({ length: n }, (_, i) => {
        const ang = (i * 2 * Math.PI) / n - Math.PI / 2;
        return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
      });

      for (const [u, v] of edges) {
        const active = !removed.has(u) && !removed.has(v);
        ctx.shape(layer, "line", {
          x1: pts[u][0],
          y1: pts[u][1],
          x2: pts[v][0],
          y2: pts[v][1],
          stroke: active ? "var(--cb-svg-coral)" : "var(--cb-svg-grid)",
          "stroke-width": active ? 2.6 : 1.1,
          opacity: active ? 0.85 : 0.35,
        });
      }

      pts.forEach(([x, y], i) => {
        const del = removed.has(i);
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "circle", { cx: x, cy: y, r: 15, fill: del ? "var(--cb-svg-panel-soft)" : "var(--cb-svg-mint-fill)", stroke: del ? "var(--cb-svg-grid)" : "var(--cb-svg-mint)", "stroke-width": 2.2 });
        ctx.shape(g, "text", { x, y: y + 4.5, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: del ? "var(--cb-svg-muted)" : "var(--cb-svg-mint-ink)" }, del ? "×" : String(i + 1));
        H.makeClickable(
          g,
          () => {
            if (removed.has(i)) removed.delete(i);
            else removed.add(i);
            ctx.sfx.pop();
            render();
          },
          `Delete or restore vertex ${i + 1}`,
        );
      });

      ctx.shape(layer, "text", { x: 196, y: 314, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `Edge probability p = ${H.fmt(p, 2)}`);
      ctx.shape(layer, "line", { x1: x0, y1: 344, x2: x1, y2: 344, stroke: "var(--cb-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      H.moveHandle(pHandle, x0 + ((p - 0.05) / 0.55) * (x1 - x0), 344);

      ctx.shape(layer, "rect", { x: 374, y: 42, width: 228, height: 310, rx: 18, fill: survivingEdges.length === 0 ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)", stroke: survivingEdges.length === 0 ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 488, y: 76, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Alteration Bound");
      ctx.shape(layer, "text", { x: 488, y: 118, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `E[|S|] = ${n},  E[edges] = ${H.fmt(expEdges, 1)}`);
      ctx.shape(layer, "text", { x: 488, y: 152, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cb-svg-violet)" }, `E[n − |E|] = ${H.fmt(expAlpha, 1)}`);
      ctx.shape(layer, "text", { x: 488, y: 204, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `Surviving Edges: ${survivingEdges.length}`);
      ctx.shape(layer, "text", { x: 488, y: 236, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cb-svg-mint-ink)" }, `Remaining |S'| = ${indepSize}`);
      ctx.shape(layer, "text", { x: 488, y: 288, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Delete 1 vertex per bad edge");
      ctx.shape(layer, "text", { x: 488, y: 310, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "to obtain an Independent Set!");

      H.addReadout(ctx, [
        ["Remaining Vertices", `${indepSize}`],
        ["Bad Edges Left", `${survivingEdges.length}`, survivingEdges.length === 0 ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
        ["Expected α ≥", H.fmt(Math.max(0, expAlpha), 1)],
      ]);
      ctx.status(survivingEdges.length === 0 ? `🌟 Independent set of size ${indepSize} isolated!` : `${survivingEdges.length} edges left — delete endpoints!`, survivingEdges.length === 0 ? "good" : "");
    }

    H.ctrlRow(ctx, [
      ctx.btn("✂️ Auto-Alter (Delete Edges)", () => {
        removed.clear();
        for (const [u, v] of sampleEdges()) {
          if (!removed.has(u) && !removed.has(v)) removed.add(u);
        }
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-mint" }),
      ctx.btn("↺ Restore All", () => {
        removed.clear();
        ctx.sfx.whoosh();
        render();
      }),
    ]);

    render();
  }

  // 4. ms: Steiner Triple Systems STS(7) Fano Plane
  function mountSteinerTripleSystems(ctx) {
    const H = helpers();
    // 7 points in Fano plane: 0=Top, 1=MidL, 2=MidR, 3=BotL, 4=BotM, 5=BotR, 6=Center
    const pts = [
      [210, 62],
      [140, 184],
      [280, 184],
      [70, 306],
      [210, 306],
      [350, 306],
      [210, 224],
    ];
    // 7 Fano lines (each a triple of point indices)
    const triples = [
      { id: 0, pts: [0, 1, 3], type: "line" },
      { id: 1, pts: [0, 2, 5], type: "line" },
      { id: 2, pts: [3, 4, 5], type: "line" },
      { id: 3, pts: [0, 6, 4], type: "line" },
      { id: 4, pts: [3, 6, 2], type: "line" },
      { id: 5, pts: [5, 6, 1], type: "line" },
      { id: 6, pts: [1, 2, 4], type: "circle" },
    ];
    let selectedPts = [0, 1];
    let activeTriple = 0;

    const svg = ctx.svg("Steiner triple system STS(7) Fano plane", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function findTripleForPair(a, b) {
      return triples.findIndex((t) => t.pts.includes(a) && t.pts.includes(b));
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      // Draw Fano lines and circle
      triples.forEach((tr) => {
        const on = tr.id === activeTriple;
        if (tr.type === "circle") {
          ctx.shape(layer, "circle", {
            cx: 210,
            cy: 224,
            r: 82,
            fill: "none",
            stroke: on ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
            "stroke-width": on ? 5 : 2.5,
          });
        } else {
          ctx.shape(layer, "line", {
            x1: pts[tr.pts[0]][0],
            y1: pts[tr.pts[0]][1],
            x2: pts[tr.pts[2]][0],
            y2: pts[tr.pts[2]][1],
            stroke: on ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
            "stroke-width": on ? 5 : 2.5,
          });
        }
      });

      // Points
      pts.forEach(([x, y], i) => {
        const isSel = selectedPts.includes(i);
        const inActive = triples[activeTriple]?.pts.includes(i);
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "circle", {
          cx: x,
          cy: y,
          r: 20,
          fill: isSel ? "var(--cb-svg-amber-fill)" : inActive ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)",
          stroke: isSel ? "var(--cb-svg-amber)" : inActive ? "var(--cb-svg-mint)" : "var(--cb-svg-blue)",
          "stroke-width": isSel ? 3.2 : 2.2,
        });
        ctx.shape(g, "text", { x, y: y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, String(i + 1));
        H.makeClickable(
          g,
          () => {
            if (selectedPts.length >= 2) selectedPts = [i];
            else if (!selectedPts.includes(i)) selectedPts.push(i);
            if (selectedPts.length === 2) {
              activeTriple = findTripleForPair(selectedPts[0], selectedPts[1]);
              ctx.sfx.chime();
            } else {
              ctx.sfx.pop();
            }
            render();
          },
          `Select point ${i + 1}`,
          isSel,
        );
      });

      // Right 7 blocks panel
      ctx.shape(layer, "rect", { x: 400, y: 36, width: 204, height: 326, rx: 18, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 502, y: 66, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "STS(7) Fano Blocks");
      triples.forEach((tr, idx) => {
        const on = idx === activeTriple;
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "rect", {
          x: 420,
          y: 84 + idx * 34,
          width: 164,
          height: 28,
          rx: 9,
          fill: on ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel)",
          stroke: on ? "var(--cb-svg-mint)" : "var(--cb-svg-grid)",
          "stroke-width": on ? 2.2 : 1.2,
        });
        ctx.shape(g, "text", { x: 502, y: 103 + idx * 34, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, `Block ${idx + 1}: {${tr.pts.map((p) => p + 1).join(", ")}}`);
        H.makeClickable(
          g,
          () => {
            activeTriple = idx;
            selectedPts = tr.pts.slice(0, 2);
            ctx.sfx.pop();
            render();
          },
          `Inspect block ${idx + 1}`,
          on,
        );
      });
      ctx.shape(layer, "text", { x: 502, y: 344, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "C(7,2)/3 = 7 unique blocks");

      const blk = triples[activeTriple];
      H.addReadout(ctx, [
        ["Parameters", "v=7, k=3, λ=1"],
        ["Unique Triple", blk ? `{${blk.pts.map((p) => p + 1).join(", ")}}` : "—", "var(--cb-svg-mint)"],
        ["Total Blocks", "7"],
      ]);
      ctx.status(`Every pair meets in 1 unique triple: {${blk.pts.map((p) => p + 1).join(",")}}`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.btn("Cycle Fano Lines", () => {
        activeTriple = (activeTriple + 1) % 7;
        selectedPts = triples[activeTriple].pts.slice(0, 2);
        ctx.sfx.pop();
        render();
      }, { className: "cb-btn-mint" }),
    ]);

    render();
  }

  // 5. phd: Ehrhart Lattice-Point Polynomials
  function mountEhrhartLatticePolynomials(ctx) {
    const H = helpers();
    let t = 2; // dilation t in 1..4
    let polyKind = "tri"; // "tri" right triangle (0,0)-(2,0)-(0,1) Area=1 | "sq" unit square (0,0)-(1,1) Area=1

    const svg = ctx.svg("Ehrhart lattice point polynomials", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function countPoints(kind, scale) {
      const pts = [];
      let interior = 0;
      let boundary = 0;
      const maxC = kind === "tri" ? 2 * scale : scale;
      for (let x = 0; x <= maxC; x++) {
        for (let y = 0; y <= scale; y++) {
          let inside = false;
          let onB = false;
          if (kind === "tri") {
            // x >= 0, y >= 0, x + 2y <= 2*scale
            if (x + 2 * y <= 2 * scale) {
              inside = true;
              onB = x === 0 || y === 0 || x + 2 * y === 2 * scale;
            }
          } else {
            if (x <= scale && y <= scale) {
              inside = true;
              onB = x === 0 || y === 0 || x === scale || y === scale;
            }
          }
          if (inside) {
            pts.push({ x, y, onB });
            if (onB) boundary++;
            else interior++;
          }
        }
      }
      return { pts, interior, boundary, total: interior + boundary };
    }

    function render() {
      layer.replaceChildren();
      const { pts, interior, boundary, total } = countPoints(polyKind, t);

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      const ox = 64;
      const oy = 326;
      const step = 30;
      const maxX = 8;
      const maxY = 5;

      // Grid lines
      for (let x = 0; x <= maxX; x++) {
        ctx.shape(layer, "line", { x1: ox + x * step, y1: oy, x2: ox + x * step, y2: oy - maxY * step, stroke: "var(--cb-svg-grid)", "stroke-width": 1 });
      }
      for (let y = 0; y <= maxY; y++) {
        ctx.shape(layer, "line", { x1: ox, y1: oy - y * step, x2: ox + maxX * step, y2: oy - y * step, stroke: "var(--cb-svg-grid)", "stroke-width": 1 });
      }

      // Dilated polygon tP
      const polyPts =
        polyKind === "tri"
          ? `${ox},${oy} ${ox + 2 * t * step},${oy} ${ox},${oy - t * step}`
          : `${ox},${oy} ${ox + t * step},${oy} ${ox + t * step},${oy - t * step} ${ox},${oy - t * step}`;
      ctx.shape(layer, "polygon", { points: polyPts, fill: "var(--cb-svg-mint-fill)", stroke: "var(--cb-svg-mint)", "stroke-width": 3 });

      for (const p of pts) {
        ctx.shape(layer, "circle", {
          cx: ox + p.x * step,
          cy: oy - p.y * step,
          r: 5.2,
          fill: p.onB ? "var(--cb-svg-amber)" : "var(--cb-svg-violet)",
        });
      }

      ctx.shape(layer, "text", { x: 184, y: 46, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, `Dilated Polytope ${t}·P (t = ${t})`);
      ctx.shape(layer, "text", { x: 184, y: 362, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "🟣 Interior points   🟠 Boundary points");

      const polyFormula = polyKind === "tri" ? "t² + 2t + 1" : "t² + 2t + 1";
      ctx.shape(layer, "rect", { x: 354, y: 44, width: 248, height: 308, rx: 18, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 478, y: 78, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Ehrhart Polynomial L_P(t)");
      ctx.shape(layer, "text", { x: 478, y: 114, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--cb-svg-violet)" }, `L_P(t) = ${polyFormula}`);
      ctx.shape(layer, "text", { x: 478, y: 162, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `Total Lattice Points = ${total}`);
      ctx.shape(layer, "text", { x: 478, y: 194, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cb-svg-violet)" }, `Interior I(${t}P) = ${interior}`);
      ctx.shape(layer, "text", { x: 478, y: 222, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cb-svg-amber-ink)" }, `Boundary B(${t}P) = ${boundary}`);
      ctx.shape(layer, "text", { x: 478, y: 274, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, `Pick: I + B/2 − 1 = ${interior + boundary / 2 - 1} = Area`);
      ctx.shape(layer, "text", { x: 478, y: 314, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, `Reciprocity: L_P(−${t}) = I(${t}P) = ${interior}`);

      H.addReadout(ctx, [
        ["Dilation t", `${t}`],
        [`Lattice Count L(${t})`, `${total}`, "var(--cb-svg-mint)"],
        ["Interior / Boundary", `${interior} / ${boundary}`],
      ]);
      ctx.status(`L_P(${t}) = ${total} lattice points (interior ${interior})`, "good");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "t = 1" },
          { value: "2", label: "t = 2" },
          { value: "3", label: "t = 3" },
          { value: "4", label: "t = 4" },
        ],
        "2",
        (v) => {
          t = Number(v);
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "tri", label: "Triangle (Area 1)" },
          { value: "sq", label: "Square (Area 1)" },
        ],
        "tri",
        (v) => {
          polyKind = v;
          render();
        },
      ),
    ]);

    render();
  }

  // 6. phd: Hyperplane Arrangements & Zaslavsky Regions
  function mountHyperplaneZaslavsky(ctx) {
    const H = helpers();
    let offset = 62; // offset of 3rd line from center (0 => concurrent!)

    const svg = ctx.svg("Hyperplane arrangement and Zaslavsky regions", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 200;
    const cy = 200;
    const lineHandle = ctx.handle(handleLayer, cx + offset, cy, {
      color: "var(--cb-svg-amber)",
      r: 13,
      hitR: 24,
      label: "L₃",
      pulse: true,
      attrs: { "aria-label": "Drag hyperplane L3 to test general vs concurrent intersection" },
      onDrag: {
        onMove: (px) => {
          const raw = clamp(px - cx, -90, 90);
          offset = Math.abs(raw) < 10 ? 0 : raw;
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const concurrent = Math.abs(offset) < 10;
      const regions = concurrent ? 6 : 7;
      const bounded = concurrent ? 0 : 1;

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      // Clip box for lines: [36, 364] x [36, 364]
      ctx.shape(layer, "rect", { x: 36, y: 36, width: 328, height: 328, rx: 16, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      // Shade bounded triangle when not concurrent
      if (!concurrent) {
        // L1: y = cy - 0.8*(x-cx), L2: y = cy + 0.8*(x-cx), L3: x = cx + offset
        const x3 = cx + offset;
        const yTop = cy - 0.8 * offset;
        const yBot = cy + 0.8 * offset;
        ctx.shape(layer, "polygon", { points: `${cx},${cy} ${x3},${yTop} ${x3},${yBot}`, fill: "var(--cb-svg-mint-fill)", opacity: 0.7 });
      }

      // L1 & L2
      ctx.shape(layer, "line", { x1: 48, y1: cy + 0.8 * 152, x2: 352, y2: cy - 0.8 * 152, stroke: "var(--cb-svg-blue)", "stroke-width": 3.5 });
      ctx.shape(layer, "line", { x1: 48, y1: cy - 0.8 * 152, x2: 352, y2: cy + 0.8 * 152, stroke: "var(--cb-svg-violet)", "stroke-width": 3.5 });
      // L3 vertical at cx + offset
      ctx.shape(layer, "line", { x1: cx + offset, y1: 44, x2: cx + offset, y2: 356, stroke: "var(--cb-svg-amber)", "stroke-width": 4 });
      H.moveHandle(lineHandle, cx + offset, cy);

      ctx.shape(layer, "rect", { x: 384, y: 42, width: 220, height: 312, rx: 18, fill: concurrent ? "var(--cb-svg-amber-fill)" : "var(--cb-svg-mint-fill)", stroke: concurrent ? "var(--cb-svg-amber)" : "var(--cb-svg-mint)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 494, y: 78, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Zaslavsky's Theorem");
      ctx.shape(layer, "text", { x: 494, y: 120, "text-anchor": "middle", "font-size": 22, "font-weight": 800 }, `Regions r(𝒜) = ${regions}`);
      ctx.shape(layer, "text", { x: 494, y: 158, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `Bounded b(𝒜) = ${bounded}`);
      ctx.shape(layer, "text", { x: 494, y: 204, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, concurrent ? "Concurrent (Central):" : "General Position:");
      ctx.shape(layer, "text", { x: 494, y: 228, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, concurrent ? "χ(t) = t² − 3t + 2" : "χ(t) = t² − 3t + 3");
      ctx.shape(layer, "text", { x: 494, y: 266, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-violet)" }, `|χ(−1)| = ${regions}`);
      ctx.shape(layer, "text", { x: 494, y: 294, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-blue)" }, `|χ(+1)| = ${bounded}`);

      H.addReadout(ctx, [
        ["Arrangement", concurrent ? "Concurrent (Central)" : "General Position"],
        ["Regions r(𝒜)", `${regions}`, "var(--cb-svg-mint)"],
        ["Bounded b(𝒜)", `${bounded}`],
      ]);
      ctx.status(concurrent ? "Concurrent lines: 6 regions, 0 bounded!" : "General position: 7 regions, 1 bounded triangle!", "good");
    }

    H.ctrlRow(ctx, [
      ctx.btn("Snap Concurrent (6)", () => {
        offset = 0;
        ctx.sfx.chime();
        render();
      }, { className: "cb-btn-amber" }),
      ctx.btn("General Position (7)", () => {
        offset = 68;
        ctx.sfx.win();
        render();
      }, { className: "cb-btn-mint" }),
    ]);

    render();
  }

  // 7. phd: Cluster Algebras & Associahedra
  function mountClusterAssociahedron(ctx) {
    const H = helpers();
    // Pentagon (5 vertices 0..4), 2 internal diagonals -> 5 triangulations forming K_4 cycle!
    let diags = [
      [0, 2],
      [0, 3],
    ];
    let flips = 0;

    const svg = ctx.svg("Associahedron diagonal flips and cluster mutation", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function flipDiagonal(dIdx) {
      const [a, b] = diags[dIdx];
      const other = diags[1 - dIdx];
      // All 5 vertices 0..4; find the two vertices forming the quad around [a,b]
      const quadVerts = [0, 1, 2, 3, 4].filter((v) => {
        if (v === a || v === b) return false;
        // Not separated from [a,b] by the other diagonal
        const [oa, ob] = other;
        const onSide1 = (x) => (x > oa && x < ob);
        return true;
      });
      // For pentagon, the unused vertex is opposite the triangle shared with `other`!
      // Specifically, find the two vertices adjacent to BOTH a and b or separated by a,b without crossing `other`
      const all = [0, 1, 2, 3, 4];
      const sharedWithOther = all.filter((v) => v !== a && v !== b && (v === other[0] || v === other[1]));
      // Simply enumerate the 5 valid pentagon triangulations and move to the one sharing `other`!
      const validTris = [
        [[0, 2], [0, 3]],
        [[0, 2], [2, 4]],
        [[1, 3], [1, 4]],
        [[1, 3], [3, 0]],
        [[1, 4], [2, 4]],
      ];
      const eq = (p, q) => (p[0] === q[0] && p[1] === q[1]) || (p[0] === q[1] && p[1] === q[0]);
      const match = validTris.find(
        (tri) =>
          (eq(tri[0], other) && !eq(tri[1], [a, b])) ||
          (eq(tri[1], other) && !eq(tri[0], [a, b])),
      );
      if (match) {
        diags = match.map((d) => [...d]);
        flips++;
        ctx.sfx.chime();
        render();
      }
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });

      const cx = 200;
      const cy = 204;
      const R = 132;
      const pts = Array.from({ length: 5 }, (_, i) => {
        const ang = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
      });

      ctx.shape(layer, "polygon", { points: pts.map((p) => p.join(",")).join(" "), fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-ink)", "stroke-width": 3 });

      diags.forEach(([u, v], idx) => {
        const g = ctx.shape(layer, "g", { class: "cb-clickable" });
        ctx.shape(g, "line", { x1: pts[u][0], y1: pts[u][1], x2: pts[v][0], y2: pts[v][1], stroke: idx === 0 ? "var(--cb-svg-mint)" : "var(--cb-svg-amber)", "stroke-width": 5, "stroke-linecap": "round" });
        ctx.shape(g, "line", { x1: pts[u][0], y1: pts[u][1], x2: pts[v][0], y2: pts[v][1], stroke: "transparent", "stroke-width": 22 });
        H.makeClickable(g, () => flipDiagonal(idx), `Flip diagonal ${u + 1}-${v + 1}`);
      });

      pts.forEach(([x, y], i) => {
        ctx.shape(layer, "circle", { cx: x, cy: y, r: 18, fill: "var(--cb-svg-blue-fill)", stroke: "var(--cb-svg-blue)", "stroke-width": 2.4 });
        ctx.shape(layer, "text", { x, y: y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, `v${i + 1}`);
      });

      // Right Associahedron K_4 pentagon of triangulations
      ctx.shape(layer, "rect", { x: 374, y: 42, width: 230, height: 312, rx: 18, fill: "var(--cb-svg-panel-soft)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 489, y: 74, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Associahedron K₄ (C₃ = 5)");
      const states = [
        "13,14",
        "13,25",
        "24,25",
        "24,35",
        "14,35",
      ];
      // Canonical active label using 1-based vertices
      const activeStr = diags
        .map(([a, b]) => {
          const lo = Math.min(a, b) + 1;
          const hi = Math.max(a, b) + 1;
          return `${lo}${hi}`;
        })
        .sort()
        .join(",");

      const kCx = 489;
      const kCy = 186;
      const kR = 72;
      for (let i = 0; i < 5; i++) {
        const a1 = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const a2 = ((i + 1) * 2 * Math.PI) / 5 - Math.PI / 2;
        ctx.shape(layer, "line", { x1: kCx + kR * Math.cos(a1), y1: kCy + kR * Math.sin(a1), x2: kCx + kR * Math.cos(a2), y2: kCy + kR * Math.sin(a2), stroke: "var(--cb-svg-violet)", "stroke-width": 2.4 });
      }
      // Map each of 5 triangulations cleanly:
      const triOrder = [
        { k: "13,14", label: "{13,14}" },
        { k: "13,35", label: "{13,35}" },
        { k: "24,45", label: "{24,45}" }, // note: [0,3],[1,3] => 14,24; [1,3],[1,4]=>24,25; [1,4],[2,4]=>25,35; [0,2],[2,4]=>13,35
      ];
      const fiveNodes = [
        { k: "13,14", lbl: "13,14" },
        { k: "13,35", lbl: "13,35" },
        { k: "25,35", lbl: "25,35" },
        { k: "24,25", lbl: "24,25" },
        { k: "14,24", lbl: "14,24" },
      ];
      fiveNodes.forEach((nd, i) => {
        const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        const nx = kCx + kR * Math.cos(a);
        const ny = kCy + kR * Math.sin(a);
        const isCur = nd.k === activeStr;
        ctx.shape(layer, "circle", { cx: nx, cy: ny, r: 21, fill: isCur ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel)", stroke: isCur ? "var(--cb-svg-mint)" : "var(--cb-svg-violet)", "stroke-width": isCur ? 3 : 1.6 });
        ctx.shape(layer, "text", { x: nx, y: ny + 4, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800 }, nd.lbl);
      });
      ctx.shape(layer, "text", { x: 489, y: 304, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Ptolemy Exchange:");
      ctx.shape(layer, "text", { x: 489, y: 326, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cb-svg-violet)" }, "xᵢ · x'ᵢ = xₐx_c + x_b x_d");

      H.addReadout(ctx, [
        ["Triangulation", `{${activeStr}}`],
        ["Flips Performed", `${flips}`],
        ["Catalan C₃", "5 vertices in K₄"],
      ]);
      ctx.status("Tap either diagonal to flip along the associahedron!", "good");
    }

    H.ctrlRow(ctx, [
      ctx.btn("Flip Diagonal 1", () => flipDiagonal(0), { className: "cb-btn-mint" }),
      ctx.btn("Flip Diagonal 2", () => flipDiagonal(1), { className: "cb-btn-amber" }),
    ]);

    render();
  }

  // 8. phd: Flag Algebras & Cauchy-Schwarz Mantel Density
  function mountFlagAlgebrasMantel(ctx) {
    const H = helpers();
    let p = 0.5; // edge density in K_{a, 1-a} vs G(n,p)
    let mode = "bipartite"; // "bipartite" (K_{p,1-p} triangle-free) | "random" (G(n,p))

    const svg = ctx.svg("Flag algebras and homomorphism densities", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 66;
    const x1 = 356;
    const pHandle = ctx.handle(handleLayer, x0 + p * (x1 - x0), 330, {
      color: "var(--cb-svg-violet)",
      r: 13,
      hitR: 24,
      label: "p",
      pulse: true,
      attrs: { "aria-label": "Drag density parameter p" },
      onDrag: {
        onMove: (px) => {
          p = clamp((px - x0) / (x1 - x0), 0.05, 0.95);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const edgeD = mode === "bipartite" ? 2 * p * (1 - p) : p;
      const cherryD = mode === "bipartite" ? p * (1 - p) * (1 - p) + (1 - p) * p * p : p * p;
      const triD = mode === "bipartite" ? 0 : p * p * p;

      ctx.shape(layer, "rect", { x: 16, y: 14, width: 608, height: 372, rx: 22, fill: "var(--cb-svg-panel)", stroke: "var(--cb-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 212, y: 46, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, mode === "bipartite" ? `Balanced Split (α=${H.fmt(p, 2)}, 1−α=${H.fmt(1 - p, 2)})` : `Erdős-Rényi Graphon W ≡ ${H.fmt(p, 2)}`);

      // Density bars
      const bars = [
        { label: "Edge t(K₂)", val: edgeD, col: "var(--cb-svg-blue)" },
        { label: "Cherry t(P₃)", val: cherryD, col: "var(--cb-svg-amber)" },
        { label: "Triangle t(K₃)", val: triD, col: "var(--cb-svg-coral)" },
      ];
      bars.forEach((b, i) => {
        const bx = 68 + i * 102;
        const bh = Math.max(4, b.val * 190);
        ctx.shape(layer, "rect", { x: bx, y: 266 - bh, width: 66, height: bh, rx: 8, fill: b.col, opacity: 0.78 });
        ctx.shape(layer, "text", { x: bx + 33, y: 266 - bh - 8, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, H.fmt(b.val, 3));
        ctx.shape(layer, "text", { x: bx + 33, y: 286, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cb-svg-muted)" }, b.label);
      });

      ctx.shape(layer, "line", { x1: x0, y1: 330, x2: x1, y2: 330, stroke: "var(--cb-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      H.moveHandle(pHandle, x0 + p * (x1 - x0), 330);

      // Right Razborov Flag Inequality box
      ctx.shape(layer, "rect", { x: 386, y: 42, width: 218, height: 312, rx: 18, fill: triD === 0 ? "var(--cb-svg-mint-fill)" : "var(--cb-svg-panel-soft)", stroke: triD === 0 ? "var(--cb-svg-mint)" : "var(--cb-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 495, y: 78, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800 }, "Flag Cauchy-Schwarz");
      ctx.shape(layer, "text", { x: 495, y: 122, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `Edge Density: ${H.fmt(edgeD, 3)}`);
      ctx.shape(layer, "text", { x: 495, y: 156, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, `Max K₃-free: 0.500`);
      ctx.shape(layer, "text", { x: 495, y: 196, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: triD === 0 ? "var(--cb-svg-mint-ink)" : "var(--cb-svg-coral-ink)" }, `Triangle t(K₃) = ${H.fmt(triD, 3)}`);
      ctx.shape(layer, "text", { x: 495, y: 248, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--cb-svg-muted)" }, "Sum-of-Squares Certificate:");
      ctx.shape(layer, "text", { x: 495, y: 270, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cb-svg-violet)" }, "⟦(2deg − 1)²⟧ ≥ 0 ⇒ t(K₂) ≤ ½");

      H.addReadout(ctx, [
        ["Edge t(K₂)", H.fmt(edgeD, 3)],
        ["Triangle t(K₃)", H.fmt(triD, 3), triD === 0 ? "var(--cb-svg-mint)" : "var(--cb-svg-coral)"],
      ]);
      ctx.status(`t(K₂)=${H.fmt(edgeD, 3)}, t(K₃)=${H.fmt(triD, 3)}`, triD === 0 ? "good" : "");
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "bipartite", label: "Bipartite (K₃-free)" },
          { value: "random", label: "Random G(n, p)" },
        ],
        "bipartite",
        (v) => {
          mode = v;
          render();
        },
      ),
    ]);

    render();
  }

  const chapters = [
    {
      id: "analytic-singularity-transfer",
      tier: "ms",
      icon: "🌀",
      title: "Analytic Singularity Transfer",
      prompt: "Drag dominant pole ρ in ℂ to watch coefficient asymptotics [zⁿ]f(z) ~ C·ρ⁻ⁿ·n^{α−1}!",
      speech: {
        en: "The closest singularity of a generating function to the origin dictates the exponential growth rate of its coefficients!",
        fr: "La singularité la plus proche de l'origine dicte le taux de croissance exponentiel des coefficients !",
        zh: "母函数在复平面上离原点最近的奇点，直接决定了组合数列系数的指数增长率！",
        yue: "生成函數喺複平面上距離原點最近嘅奇點，直接決定咗係數嘅指數增長率！",
      },
      biggerIdea: {
        summary: "Flajolet-Odlyzko singularity transfer reads coefficient asymptotics directly from local power-law behavior around the dominant pole ρ.",
        formula: "[zⁿ](1 − z/ρ)^{−α} ~ ρ⁻ⁿ · n^{α−1} / Γ(α)",
        note: "Drag ρ inside |z| = 1 for exponential blowup, or outside for decay.",
      },
      mount: (ctx) => mountAnalyticSingularityTransfer(helpers().wrapCtx(ctx)),
    },
    {
      id: "random-graph-phase-transition",
      tier: "ms",
      icon: "🌐",
      title: "Random Graphs G(n,p) Giant Component",
      prompt: "Drag mean degree c = np past c = 1 to watch the giant component snap into existence!",
      speech: {
        en: "Push average degree past one and tiny islands suddenly fuse into a giant connected component spanning the graph!",
        fr: "Dès que le degré moyen dépasse un, les petits îlots fusionnent brusquement en une composante géante !",
        zh: "当随机图的平均度数 c 跨过 1 时，零散小岛会瞬间相变融合成覆盖全图的巨型连通分量！",
        yue: "當隨機圖平均度數 c 跨過 1 時，細小孤島會突然相變融合成巨型連通分量！",
      },
      biggerIdea: {
        summary: "Below c = 1, components stay logarithmic O(log n). At c = 1, a sharp phase transition births a linear Θ(n) giant component of fraction θ = 1 − e^{−cθ}.",
        formula: "c = np > 1  ⇒  θ = 1 − e^{−cθ} > 0",
        note: "Contrast c = 0.6, c = 1.0, and c = 2.2 on the canvas graph.",
      },
      mount: (ctx) => mountRandomGraphPhaseTransition(helpers().wrapCtx(ctx)),
    },
    {
      id: "probabilistic-alteration-moment",
      tier: "ms",
      icon: "🧪",
      title: "Probabilistic Alteration & 2nd Moment",
      prompt: "Tune edge probability p to delete bad edges and isolate a large independent set!",
      speech: {
        en: "Sample a random subset and delete one vertex from each bad edge—expectation proves a huge independent set survives!",
        fr: "Échantillonne au hasard puis supprime un sommet par mauvaise arête : il reste un grand ensemble indépendant !",
        zh: "随机采样后再从每条冲突边里删去一个端点，期望值立刻保证了大独立集的存在！",
        yue: "先隨機抽樣再從每條衝突邊刪走一個頂點，期望值立刻證明咗大獨立集存在！",
      },
      biggerIdea: {
        summary: "Erdős's alteration method creates a slightly imperfect random structure, then surgically removes defects while keeping E[|S| − |E|] strictly large.",
        formula: "α(G) ≥ max_p (n·p − |E|·p²)",
        note: "Tap Auto-Alter or click vertices manually to clear all coral edges.",
      },
      mount: (ctx) => mountProbabilisticAlteration(helpers().wrapCtx(ctx)),
    },
    {
      id: "steiner-triple-systems",
      tier: "ms",
      icon: "🌟",
      title: "Steiner Triple Systems STS(7)",
      prompt: "Tap points or blocks on the Fano plane PG(2,2) so every pair meets in a unique triple!",
      speech: {
        en: "In the seven-point Fano plane, every pair of points determines a unique three-point line!",
        fr: "Dans le plan de Fano à sept points, toute paire de points appartient à une unique droite de trois points !",
        zh: "在七点法诺平面中，任意两个点都恰好落在唯一一条三点构成的直线上！",
        yue: "喺七點 Fano 平面入面，任意兩點都啱啱好只屬於唯一一條三點直線！",
      },
      biggerIdea: {
        summary: "A Steiner Triple System STS(v) covers all C(v,2) pairs once using 3-element blocks. Necessary conditions v ≡ 1 or 3 (mod 6) are also sufficient (Kirkman 1847).",
        formula: "b = v(v − 1) / 6   (STS(7): b = 7 blocks)",
        note: "Pick any two points on the left to light up their unique block.",
      },
      mount: (ctx) => mountSteinerTripleSystems(helpers().wrapCtx(ctx)),
    },
    {
      id: "ehrhart-lattice-polynomials",
      tier: "phd",
      icon: "📐",
      title: "Ehrhart Lattice Polynomials",
      prompt: "Dilate a lattice polygon by t = 1..4 and verify L_P(t) = Area·t² + ½∂·t + 1!",
      speech: {
        en: "Scaling any lattice polytope by integer t makes its integer-point count an exact polynomial in t!",
        fr: "Dilater un polytope entier par t donne un nombre de points entiers exactement polynomial en t !",
        zh: "将整点多胞形放大整数倍 t，内部与边界包含的整点数恰好是关于 t 的埃尔哈特多项式！",
        yue: "將整點多胞形放大 t 倍，入面同邊界包含嘅整點數啱啱好係關於 t 嘅 Ehrhart 多項式！",
      },
      biggerIdea: {
        summary: "Ehrhart's Theorem extends Pick's Theorem to all dimensions d: L_P(t) is a degree-d polynomial whose leading term is Euclidean volume and constant term is 1.",
        formula: "L_P(t) = Vol(P)·tᵈ + … + 1   and   L_P(−t) = (−1)ᵈ I(tP)",
        note: "Verify both Area = 1 and Ehrhart-Macdonald reciprocity I(tP) = L_P(−t).",
      },
      mount: (ctx) => mountEhrhartLatticePolynomials(helpers().wrapCtx(ctx)),
    },
    {
      id: "hyperplane-zaslavsky-regions",
      tier: "phd",
      icon: "✂️",
      title: "Hyperplanes & Zaslavsky Regions",
      prompt: "Drag arrangement lines into concurrency to watch regions drop per Zaslavsky's χ_A(−1)!",
      speech: {
        en: "Zaslavsky's theorem counts every region cut by hyperplanes simply by evaluating the characteristic polynomial at minus one!",
        fr: "Le théorème de Zaslavsky compte les régions d'un arrangement en évaluant son polynôme caractéristique en moins un !",
        zh: "扎斯拉夫斯基定理表明：超平面分割出的区域数恰好等于特征多项式在负一处的取值！",
        yue: "Zaslavsky 定理指出：超平面切割出嚟嘅區域數等於特徵多項式喺負一嘅數值！",
      },
      biggerIdea: {
        summary: "When 3 lines meet at one point, the tiny bounded triangle vanishes—dropping total regions from 7 to 6 and changing the intersection poset's Möbius polynomial χ_𝒜(t)!",
        formula: "r(𝒜) = (−1)ⁿ χ_𝒜(−1),   b(𝒜) = (−1)^{rank} χ_𝒜(1)",
        note: "Drag L₃ right across the center intersection to see the region count jump.",
      },
      mount: (ctx) => mountHyperplaneZaslavsky(helpers().wrapCtx(ctx)),
    },
    {
      id: "cluster-associahedron",
      tier: "phd",
      icon: "💠",
      title: "Cluster Algebras & Associahedra",
      prompt: "Flip polygon diagonals to walk the Stasheff associahedron via Ptolemy's cluster exchange!",
      speech: {
        en: "Flipping a diagonal inside a polygon walks one edge of the associahedron polytope and mutates cluster coordinates!",
        fr: "Basculer une diagonale fait marcher le long d'une arête de l'associaèdre via la relation de Ptolémée !",
        zh: "翻转多边形的对角线对应在结合多面体的棱上行走，并触发簇代数的托勒密变量突变！",
        yue: "翻轉多邊形嘅對角線等同喺結合多面體嘅邊度行，仲會觸發簇代數嘅托勒密變換！",
      },
      biggerIdea: {
        summary: "Polygon triangulations form vertices of the Stasheff associahedron K_{n}. Each diagonal flip implements Fomin-Zelevinsky's cluster exchange relation xᵢ x'ᵢ = xₐx_c + x_b x_d.",
        formula: "xᵢ · x'ᵢ = xₐ x_c + x_b x_d",
        note: "Flip either diagonal to walk around all 5 vertices of K₄.",
      },
      mount: (ctx) => mountClusterAssociahedron(helpers().wrapCtx(ctx)),
    },
    {
      id: "flag-algebras-mantel",
      tier: "phd",
      icon: "🚩",
      title: "Flag Algebras & Cauchy-Schwarz",
      prompt: "Tune edge density and compare bipartite vs random graphons via Razborov's flag bounds!",
      speech: {
        en: "Flag algebras turn extremal graph inequalities into semidefinite sums of squares over small subgraph densities!",
        fr: "Les algèbres de drapeaux transforment les bornes extrémales en sommes de carrés sur les densités de petits graphes !",
        zh: "旗代数把极值图论不等式转化为小图密度上的半正定平方和证明！",
        yue: "旗代數將極值圖論不等式轉化成細圖密度嘅半正定平方和證明！",
      },
      biggerIdea: {
        summary: "Razborov's flag algebra framework proves t(K₂) ≤ 1/2 for K₃-free limits by writing 1/2 − t(K₂) as a positive linear combination of squared labeled-flag differences and t(K₃).",
        formula: "t(K₃, G) = 0  ⇒  t(K₂, G) ≤ 1/2",
        note: "Notice how balanced bipartite (p = 0.50) hits t(K₂) = 0.500 with t(K₃) = 0.",
      },
      mount: (ctx) => mountFlagAlgebrasMantel(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("combinatorics", "u6-ms-phd-probabilistic", chapters);
})();
