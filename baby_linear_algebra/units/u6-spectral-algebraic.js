/* Unit 6 (MS/PhD): Spectral Graph Laplacian, Randomized SVD, Circulant FFT, L1 Recovery, Schur Complement, Wedge Algebra, Polar & Matrix Exponential (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyLAKit;
  const EF = window.StemEngines?.fields;
  const {
    clamp,
    safeDiv,
    fmt,
    wrapCtx,
    moveHandle,
    addReadout,
    ctrlRow,
    drawGrid,
    drawArrow,
    placeLabel,
    callout,
    drawMatrixCard,
    mul2,
  } = K;

  // 6.1: Spectral Graph Laplacian & Fiedler Cut
  function mountSpectralGraphLaplacian(ctx) {
    const svg = ctx.svg("Graph Laplacian L = D - A with Fiedler vector v2 partitioning graph into two clusters", "0 0 640 400");
    ctx.stage.append(svg);

    // 6-node barbell-like graph: left triangle (0,1,2) & right triangle (3,4,5), bridge (2,3), optional extra bridge (1,4)
    const nodes = [
      { id: 0, x: 108, y: 112 },
      { id: 1, x: 108, y: 268 },
      { id: 2, x: 224, y: 190 },
      { id: 3, x: 416, y: 190 },
      { id: 4, x: 532, y: 268 },
      { id: 5, x: 532, y: 112 },
    ];
    let bridges = 1; // 0 (disconnected!), 1 (single bridge 2-3), 2 (two bridges 2-3 & 1-4)
    let cutView = true;

    function computeFiedler() {
      const n = 6;
      const edges = [
        [0, 1], [1, 2], [0, 2],
        [3, 4], [4, 5], [3, 5],
      ];
      if (bridges >= 1) edges.push([2, 3]);
      if (bridges >= 2) edges.push([1, 4]);

      const L = Array.from({ length: n }, () => Array(n).fill(0));
      for (const [u, v] of edges) {
        L[u][u] += 1; L[v][v] += 1;
        L[u][v] -= 1; L[v][u] -= 1;
      }

      // Symmetric Jacobi for 6x6
      const M = L.map((r) => [...r]);
      const V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (__, j) => (i === j ? 1 : 0)));
      for (let it = 0; it < 40; it++) {
        for (let p = 0; p < n; p++) {
          for (let q = p + 1; q < n; q++) {
            const apq = M[p][q];
            if (Math.abs(apq) < 1e-9) continue;
            const tau = (M[q][q] - M[p][p]) / (2 * apq);
            const t = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
            const c = 1 / Math.sqrt(1 + t * t), s = t * c;
            M[p][p] -= t * apq;
            M[q][q] += t * apq;
            M[p][q] = M[q][p] = 0;
            for (let r = 0; r < n; r++) {
              if (r !== p && r !== q) {
                const arp = M[r][p], arq = M[r][q];
                M[r][p] = M[p][r] = c * arp - s * arq;
                M[r][q] = M[q][r] = s * arp + c * arq;
              }
              const vrp = V[r][p], vrq = V[r][q];
              V[r][p] = c * vrp - s * vrq;
              V[r][q] = s * vrp + c * vrq;
            }
          }
        }
      }
      const pairs = M.map((row, idx) => ({ lam: Math.max(0, row[idx]), vec: V.map((r) => r[idx]) })).sort((a, b) => a.lam - b.lam);
      return { edges, lam2: pairs[1].lam, fiedler: pairs[1].vec };
    }

    const drawLayer = ctx.shape(svg, "g", {});

    function render() {
      drawLayer.replaceChildren();
      const { edges, lam2, fiedler } = computeFiedler();
      const sgn = fiedler[0] >= 0 ? -1 : 1;
      const v2 = fiedler.map((val) => val * sgn);

      if (cutView) {
        ctx.shape(drawLayer, "line", { x1: 320, y1: 56, x2: 320, y2: 332, stroke: "var(--la-svg-violet)", "stroke-width": 3, "stroke-dasharray": "7 5" });
        placeLabel(ctx, drawLayer, 320, 44, "Fiedler Cut (v₂ = 0)", "var(--la-svg-violet)", "middle", 12.5);
      }

      for (const [u, v] of edges) {
        const across = v2[u] * v2[v] < 0;
        ctx.shape(drawLayer, "line", {
          x1: nodes[u].x,
          y1: nodes[u].y,
          x2: nodes[v].x,
          y2: nodes[v].y,
          stroke: across ? "var(--la-svg-coral)" : "var(--la-svg-muted)",
          "stroke-width": across ? 4.5 : 2.8,
          "stroke-dasharray": across ? "6 4" : "",
        });
      }

      nodes.forEach((nd, i) => {
        const val = v2[i];
        const pos = val >= 0;
        const g = ctx.shape(drawLayer, "g", {
          class: "la-clickable",
          role: "button",
          tabindex: 0,
          "aria-label": `Node ${i + 1} Fiedler value ${fmt(val, 2)}`,
        });
        ctx.shape(g, "circle", {
          cx: nd.x,
          cy: nd.y,
          r: 26,
          fill: pos ? "var(--la-svg-amber-fill)" : "var(--la-svg-blue-fill)",
          stroke: pos ? "var(--la-svg-amber)" : "var(--la-svg-blue)",
          "stroke-width": 3.5,
        });
        ctx.shape(g, "text", { x: nd.x, y: nd.y - 3, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--la-svg-ink)", "pointer-events": "none" }, `N${i + 1}`);
        ctx.shape(g, "text", { x: nd.x, y: nd.y + 14, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: pos ? "var(--la-svg-amber-ink)" : "var(--la-svg-blue-ink)", "pointer-events": "none" }, fmt(val, 2));
        g.addEventListener("click", () => { bridges = (bridges + 1) % 3; ctx.sfx.pop(); render(); });
      });

      ctx.status(
        bridges === 0
          ? "Disconnected! Algebraic connectivity λ₂ = 0.000 (2 components)!"
          : `Algebraic connectivity λ₂ = ${fmt(lam2, 3)}: sign(v₂) finds the min-cut across ${bridges} bridge(s)!`,
        bridges === 0 ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Fiedler Value λ₂", fmt(lam2, 3), bridges === 0 ? "var(--la-svg-coral)" : "var(--la-svg-mint)"],
        ["Bridge Edges", String(bridges)],
        ["Cut Sign Pattern", v2.map((x) => (x >= 0 ? "+" : "−")).join(" "), "var(--la-svg-violet)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "0", label: "0 Bridges (Split)" }, { value: "1", label: "1 Bridge" }, { value: "2", label: "2 Bridges" }], "1", (v) => { bridges = Number(v); ctx.sfx.chime(); render(); }),
      ctx.btn("Toggle Cut Line", () => { cutView = !cutView; ctx.sfx.pop(); render(); }, { className: "la-btn-violet" }),
    ]);
    render();
  }

  // 6.2: Randomized SVD Sketching
  function mountRandomizedSvdSketching(ctx) {
    const svg = ctx.svg("Randomized SVD sketching matrix A through random projections Omega to capture top subspace", "0 0 640 400");
    ctx.stage.append(svg);

    // Anisotropic 2D point cloud (true principal axis at 28 deg)
    const angTrue = (28 * Math.PI) / 180;
    const uTrue = [Math.cos(angTrue), Math.sin(angTrue)];
    const uOrtho = [-Math.sin(angTrue), Math.cos(angTrue)];
    const cloud = [];
    for (let i = -6; i <= 6; i++) {
      const s = i * 0.34;
      const n = ((i * 7) % 5 - 2) * 0.1;
      cloud.push([s * uTrue[0] + n * uOrtho[0], s * uTrue[1] + n * uOrtho[1]]);
    }

    let sketchSamples = 2;
    let seed = 1;
    let omegaAngle = 72;

    const ox = 250, oy = 205, sc = 76;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hOmega = ctx.handle(handleLayer, toPx(1.8 * Math.cos((omegaAngle * Math.PI) / 180)), toPy(1.8 * Math.sin((omegaAngle * Math.PI) / 180)), {
      color: "var(--la-svg-amber)",
      r: 12,
      hitR: 25,
      label: "Ω",
      pulse: true,
      attrs: { "aria-label": "Drag random sketch vector Omega" },
      onDrag: {
        onMove: (px, py) => {
          omegaAngle = Math.round(((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360);
          render();
        },
      },
    });

    function computeSketch() {
      // Combine user probe Ω + (sketchSamples - 1) deterministic pseudo-random probes -> Y = A * Ω
      const omegas = [[Math.cos((omegaAngle * Math.PI) / 180), Math.sin((omegaAngle * Math.PI) / 180)]];
      for (let k = 1; k < sketchSamples; k++) {
        const th = ((seed * 53 + k * 97) % 360) * (Math.PI / 180);
        omegas.push([Math.cos(th), Math.sin(th)]);
      }
      // Compute A*w where A is covariance/data Gram matrix C = Σ x x^T
      let bestDir = [0, 0];
      let bestNorm = -1;
      for (const w of omegas) {
        let sx = 0, sy = 0;
        for (const [x, y] of cloud) {
          const dot = x * w[0] + y * w[1];
          sx += dot * x;
          sy += dot * y;
        }
        const n = Math.hypot(sx, sy);
        if (n > bestNorm) {
          bestNorm = n;
          bestDir = n > 1e-6 ? [sx / n, sy / n] : [1, 0];
        }
      }
      const align = Math.abs(bestDir[0] * uTrue[0] + bestDir[1] * uTrue[1]);
      return { omegas, qHat: bestDir, align };
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: -2, yMax: 2 });

      for (const [x, y] of cloud) {
        ctx.shape(drawLayer, "circle", { cx: toPx(x), cy: toPy(y), r: 4.5, fill: "var(--la-svg-blue)", opacity: 0.75 });
      }

      // True principal axis
      ctx.shape(drawLayer, "line", { x1: toPx(-2.3 * uTrue[0]), y1: toPy(-2.3 * uTrue[1]), x2: toPx(2.3 * uTrue[0]), y2: toPy(2.3 * uTrue[1]), stroke: "var(--la-svg-grid)", "stroke-width": 3, "stroke-dasharray": "6 4" });

      const { omegas, qHat, align } = computeSketch();
      for (let i = 0; i < omegas.length; i++) {
        const w = omegas[i];
        drawArrow(ctx, drawLayer, ox, oy, toPx(1.8 * w[0]), toPy(1.8 * w[1]), i === 0 ? "var(--la-svg-amber)" : "var(--la-svg-violet)", { width: i === 0 ? 3.5 : 2, dash: "4 3", opacity: 0.75 });
      }
      drawArrow(ctx, drawLayer, ox, oy, toPx(2.1 * qHat[0]), toPy(2.1 * qHat[1]), "var(--la-svg-mint)", { width: 5.5 });

      const w0 = omegas[0];
      moveHandle(hOmega, toPx(1.8 * w0[0]), toPy(1.8 * w0[1]));

      callout(ctx, drawLayer, 505, 58, `Range Alignment: ${fmt(align * 100, 1)}%`, { color: align > 0.96 ? "var(--la-svg-mint)" : "var(--la-svg-amber)", stroke: align > 0.96 ? "var(--la-svg-mint)" : "var(--la-svg-amber)" });

      ctx.status(`Random sketch Y = AΩ snaps green Q onto true range (${fmt(align * 100, 1)}% alignment)!`, align > 0.96 ? "good" : "");
      addReadout(ctx, [
        ["Sketch Probes k", String(sketchSamples), "var(--la-svg-violet)"],
        ["True Axis u₁", "28°", "var(--la-svg-blue)"],
        ["Range Alignment", `${fmt(align * 100, 1)}%`, align > 0.96 ? "var(--la-svg-mint)" : "var(--la-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "1", label: "k = 1 Probe" }, { value: "2", label: "k = 2 Probes" }, { value: "4", label: "k = 4 Oversampled" }], String(sketchSamples), (v) => { sketchSamples = Number(v); ctx.sfx.chime(); render(); }),
      ctx.btn("🎲 New Random Ω", () => { seed++; omegaAngle = (seed * 73) % 360; ctx.sfx.whoosh(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 6.3: Toeplitz & Circulant FFT Diagonalization
  function mountToeplitzCirculantFft(ctx) {
    const svg = ctx.svg("4x4 Circulant convolution matrix C diagonalized by the Discrete Fourier Transform", "0 0 640 400");
    ctx.stage.append(svg);

    let kernel = [2, 1, 0, 1]; // symmetric cyclic kernel [c0, c1, c2, c3]
    const palette = ["var(--la-svg-mint-fill)", "var(--la-svg-blue-fill)", "var(--la-svg-grid)", "var(--la-svg-amber-fill)"];

    const drawLayer = ctx.shape(svg, "g", {});

    function dftSpectrum(c) {
      // Exact 4-point DFT eigenvalues λ_k = Σ c_j e^{-i 2π jk / 4}
      const out = [];
      for (let k = 0; k < 4; k++) {
        let re = 0, im = 0;
        for (let j = 0; j < 4; j++) {
          const ang = (-2 * Math.PI * j * k) / 4;
          re += c[j] * Math.cos(ang);
          im += c[j] * Math.sin(ang);
        }
        out.push({ re, im, mag: Math.hypot(re, im) });
      }
      return out;
    }

    function render() {
      drawLayer.replaceChildren();
      // Left: 4x4 Circulant Matrix C (tap bottom-left or top row to adjust kernel)
      ctx.shape(drawLayer, "rect", { x: 28, y: 36, width: 284, height: 284, rx: 16, class: "la-svg-panel", "stroke-width": 1.5 });
      placeLabel(ctx, drawLayer, 170, 62, "Circulant C (Tap Col 1 to edit)", "var(--la-svg-blue)", "middle", 13);

      const cell = 52, gap = 6, sx = 58, sy = 78;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const idx = (r - c + 4) % 4;
          const val = kernel[idx];
          const x = sx + c * (cell + gap);
          const y = sy + r * (cell + gap);
          const g = ctx.shape(drawLayer, "g", c === 0 ? { class: "la-clickable", role: "button", tabindex: 0, "aria-label": `Adjust kernel c${r}` } : {});
          ctx.shape(g, "rect", { x, y, width: cell, height: cell, rx: 8, fill: palette[idx], stroke: c === 0 ? "var(--la-svg-ink)" : "none", "stroke-width": 1.5 });
          ctx.shape(g, "text", { x: x + cell * 0.5, y: y + cell * 0.5 + 5, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--la-svg-ink)", "pointer-events": "none" }, String(val));
          if (c === 0) {
            g.addEventListener("click", () => { kernel[r] = ((kernel[r] + 2) % 5) - 1; ctx.sfx.pop(); render(); });
          }
        }
      }

      // Right: Fourier Eigenvalue Spectrum λ_k = (Fc)_k
      const spec = dftSpectrum(kernel);
      ctx.shape(drawLayer, "rect", { x: 330, y: 36, width: 282, height: 284, rx: 16, class: "la-svg-panel", "stroke-width": 1.5 });
      placeLabel(ctx, drawLayer, 471, 62, "FFT Eigenvalues λₖ = (F c)ₖ", "var(--la-svg-violet)", "middle", 13);

      const cx = 471, cy = 190, rad = 82;
      ctx.shape(drawLayer, "line", { x1: cx - 110, y1: cy, x2: cx + 110, y2: cy, stroke: "var(--la-svg-grid)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "line", { x1: cx, y1: cy - 102, x2: cx, y2: cy + 102, stroke: "var(--la-svg-grid)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "circle", { cx, cy, r: rad, fill: "none", stroke: "var(--la-svg-grid)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });

      const scaleSpec = rad / Math.max(2, ...spec.map((s) => s.mag));
      const placed = [];
      spec.forEach((ev, k) => {
        const px = cx + ev.re * scaleSpec;
        const py = cy - ev.im * scaleSpec;
        const match = placed.find((p) => Math.hypot(p.px - px, p.py - py) < 8);
        if (match) {
          match.labels.push(`λ${k}`);
        } else {
          placed.push({ px, py, labels: [`λ${k}`] });
        }
      });
      placed.forEach((p, idx) => {
        ctx.shape(drawLayer, "circle", { cx: p.px, cy: p.py, r: 7.5, fill: "var(--la-svg-mint)", stroke: "var(--la-svg-panel)", "stroke-width": 2 });
        const dy = idx % 2 === 0 ? -10 : 18;
        placeLabel(ctx, drawLayer, p.px + 10, p.py + dy, p.labels.join(","), "var(--la-svg-mint)", "start", 11.5);
      });

      placeLabel(ctx, drawLayer, 320, 354, "Every circulant matrix shares the EXACT SAME Fourier eigenvectors F!", "var(--la-svg-mint)", "middle", 12.5);

      ctx.status(`C = Fᴴ diag(Fc) F — diagonalized in O(N log N) by FFT!`, "good");
      addReadout(ctx, [
        ["Kernel c", `[${kernel.join(", ")}]`, "var(--la-svg-blue)"],
        ["FFT Eigenvalues", spec.map((e) => (Math.abs(e.im) < 1e-6 ? fmt(e.re, 1) : `${fmt(e.re, 1)}${e.im >= 0 ? "+" : ""}${fmt(e.im, 1)}i`)).join(", "), "var(--la-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Smooth Blur [2,1,0,1]", () => { kernel = [2, 1, 0, 1]; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Shift [0,1,0,0]", () => { kernel = [0, 1, 0, 0]; ctx.sfx.whoosh(); render(); }, { className: "la-btn-sky" }),
      ctx.btn("Derivative [0,1,0,−1]", () => { kernel = [0, 1, 0, -1]; ctx.sfx.pop(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 6.4: Compressed Sensing L1 Sparse Recovery
  function mountCompressedSensingL1(ctx) {
    const svg = ctx.svg("L1 diamond versus L2 circle intersecting an underdetermined line Ax = b", "0 0 640 400");
    ctx.stage.append(svg);

    // Line: cos(theta)*x + sin(theta)*y = c -> normal angle theta
    let theta = 28;
    const rhs = 1.3;
    let normType = "both"; // l1 | l2 | both

    const ox = 260, oy = 205, sc = 76;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hLine = ctx.handle(handleLayer, toPx(1.5), toPy(1.0), {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 25,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Tilt underdetermined constraint line Ax = b" },
      onDrag: {
        onMove: (px, py) => {
          theta = Math.round(((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -2, xMax: 3, yMin: -2, yMax: 2 });

      const rad = (theta * Math.PI) / 180;
      const a1 = Math.cos(rad);
      const a2 = Math.sin(rad);

      // L2 solution: minimum Euclidean norm on a1*x + a2*y = rhs => (rhs*a1, rhs*a2)
      const x2 = [rhs * a1, rhs * a2];
      const r2 = rhs;

      // L1 solution: hits axis intercept with smaller |rhs / a_i|
      const cands = [];
      if (Math.abs(a1) > 1e-4) cands.push([rhs / a1, 0, Math.abs(rhs / a1)]);
      if (Math.abs(a2) > 1e-4) cands.push([0, rhs / a2, Math.abs(rhs / a2)]);
      cands.sort((p, q) => p[2] - q[2]);
      const x1 = [cands[0][0], cands[0][1]];
      const r1 = cands[0][2];

      // Draw L2 circle
      if (normType === "l2" || normType === "both") {
        ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: r2 * sc, fill: "var(--la-svg-amber-fill)", stroke: "var(--la-svg-amber)", "stroke-width": 2.4 });
      }
      // Draw L1 diamond |x| + |y| = r1
      if (normType === "l1" || normType === "both") {
        ctx.shape(drawLayer, "polygon", {
          points: `${toPx(r1)},${oy} ${ox},${toPy(r1)} ${toPx(-r1)},${oy} ${ox},${toPy(-r1)}`,
          fill: "var(--la-svg-mint-fill)",
          stroke: "var(--la-svg-mint)",
          "stroke-width": 2.8,
        });
      }

      // Draw constraint line a1*x + a2*y = rhs through (x2) with direction (-a2, a1)
      const pL = [x2[0] - 3 * (-a2), x2[1] - 3 * a1];
      const pR = [x2[0] + 3 * (-a2), x2[1] + 3 * a1];
      ctx.shape(drawLayer, "line", { x1: toPx(pL[0]), y1: toPy(pL[1]), x2: toPx(pR[0]), y2: toPy(pR[1]), stroke: "var(--la-svg-blue)", "stroke-width": 3.5 });

      ctx.shape(drawLayer, "circle", { cx: toPx(x1[0]), cy: toPy(x1[1]), r: 7.5, fill: "var(--la-svg-mint)", stroke: "var(--la-svg-panel)", "stroke-width": 2 });
      ctx.shape(drawLayer, "circle", { cx: toPx(x2[0]), cy: toPy(x2[1]), r: 6.5, fill: "var(--la-svg-amber)", stroke: "var(--la-svg-panel)", "stroke-width": 2 });

      moveHandle(hLine, toPx(x2[0]), toPy(x2[1]));
      callout(ctx, drawLayer, 502, 56, `L₁ Corner = (${fmt(x1[0], 2)}, ${fmt(x1[1], 2)})`, { color: "var(--la-svg-mint)", stroke: "var(--la-svg-mint)" });

      ctx.status(`L₁ diamond touches the line right on an axis corner — exact sparse solution!`, "good");
      addReadout(ctx, [
        ["L₁ Sparse Sol", `(${fmt(x1[0], 2)}, ${fmt(x1[1], 2)})`, "var(--la-svg-mint)"],
        ["L₂ Dense Sol", `(${fmt(x2[0], 2)}, ${fmt(x2[1], 2)})`, "var(--la-svg-amber)"],
        ["Line Normal θ", `${theta}°`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "both", label: "Compare L₁ & L₂" }, { value: "l1", label: "L₁ Diamond" }, { value: "l2", label: "L₂ Circle" }], normType, (v) => { normType = v; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 6.5: Schur Complement & Saddle Points
  function mountSchurComplementSaddle(ctx) {
    const svg = ctx.svg("Block elimination and Schur complement S = C - B^T A^{-1} B controlling saddle inertia", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 2.0, b = 1.2, c = 0.5;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hb = ctx.handle(handleLayer, 320 + b * 60, 336, {
      color: "var(--la-svg-amber)",
      r: 12,
      hitR: 25,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag coupling block entry b" },
      onDrag: {
        onMove: (px) => {
          b = clamp(Math.round(((px - 320) / 60) * 10) / 10, -2.2, 2.2);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const schur = c - (b * b) / a;
      const inertia = schur > 0.02 ? "(2+, 0−) SPD Bowl" : schur < -0.02 ? "(1+, 1−) Saddle!" : "(1+, 0−, 1 zero)";

      drawMatrixCard(ctx, drawLayer, 36, 46, 232, 180, "Block Matrix M = [A B; Bᵀ C]", [[a, b], [b, c]], { digits: 2, accent: "var(--la-svg-blue)" });
      drawMatrixCard(ctx, drawLayer, 364, 46, 240, 180, "Block Elimination (U_block)", [[a, b], [0, schur]], {
        digits: 2,
        accent: schur > 0 ? "var(--la-svg-mint)" : "var(--la-svg-coral)",
        cellColorFn: (r, col) => (r === 1 && col === 1 ? (schur > 0 ? "var(--la-svg-mint-fill)" : "var(--la-svg-coral-fill)") : "var(--la-svg-blue-fill)"),
      });

      placeLabel(ctx, drawLayer, 318, 138, "──▶", "var(--la-svg-violet)", "middle", 22);
      placeLabel(ctx, drawLayer, 484, 246, `Schur S = c − b²/a = ${fmt(schur, 2)}`, schur > 0 ? "var(--la-svg-mint)" : "var(--la-svg-coral)", "middle", 13);

      // Rail for b
      ctx.shape(drawLayer, "rect", { x: 112, y: 278, width: 416, height: 92, rx: 14, class: "la-svg-panel", "stroke-width": 1.4 });
      placeLabel(ctx, drawLayer, 320, 306, `Coupling b = ${fmt(b, 1)} · Inertia: ${inertia}`, "var(--la-svg-ink)", "middle", 12.5);
      ctx.shape(drawLayer, "line", { x1: 184, y1: 336, x2: 456, y2: 336, stroke: "var(--la-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(hb, 320 + b * 60, 336);

      ctx.status(`det(M) = det(A)·det(S) = ${fmt(a * schur, 2)} — Schur complement controls definiteness!`, schur > 0 ? "good" : "warn");
      addReadout(ctx, [
        ["Schur S = C−BᵀA⁻¹B", fmt(schur, 2), schur > 0 ? "var(--la-svg-mint)" : "var(--la-svg-coral)"],
        ["Inertia", inertia],
        ["det(M) = a·S", fmt(a * schur, 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Positive C = 1.5", () => { c = 1.5; b = 0.8; ctx.sfx.win(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("KKT Saddle (C = 0)", () => { c = 0; b = 1.2; ctx.sfx.whoosh(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 6.6: Exterior Wedge Algebra Λ^k V
  function mountExteriorWedgeAlgebra(ctx) {
    const svg = ctx.svg("Exterior algebra wedge product bivector u wedge v showing oriented area", "0 0 640 400");
    ctx.stage.append(svg);

    let u = [2.0, 0.4];
    let v = [0.6, 1.8];
    const ox = 280, oy = 232, sc = 60;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hu = ctx.handle(handleLayer, toPx(u[0]), toPy(u[1]), {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 25,
      label: "u",
      pulse: true,
      attrs: { "aria-label": "Drag vector u" },
      onDrag: {
        onMove: (px, py) => {
          u = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 3.0), clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.8, 2.4)];
          render();
        },
      },
    });
    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--la-svg-amber)",
      r: 12,
      hitR: 25,
      label: "v",
      attrs: { "aria-label": "Drag vector v" },
      onDrag: {
        onMove: (px, py) => {
          v = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 3.0), clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.8, 2.4)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 4, yMin: -2, yMax: 3 });

      const wedge = u[0] * v[1] - u[1] * v[0];
      const pos = wedge >= 0;
      const fill = Math.abs(wedge) < 0.08 ? "var(--la-svg-grid)" : pos ? "var(--la-svg-mint-fill)" : "var(--la-svg-coral-fill)";
      const stroke = Math.abs(wedge) < 0.08 ? "var(--la-svg-muted)" : pos ? "var(--la-svg-mint)" : "var(--la-svg-coral)";

      ctx.shape(drawLayer, "polygon", {
        points: `${ox},${oy} ${toPx(u[0])},${toPy(u[1])} ${toPx(u[0] + v[0])},${toPy(u[1] + v[1])} ${toPx(v[0])},${toPy(v[1])}`,
        fill,
        stroke,
        "stroke-width": 2.8,
      });

      drawArrow(ctx, drawLayer, ox, oy, toPx(u[0]), toPy(u[1]), "var(--la-svg-blue)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--la-svg-amber)", { width: 4.5 });

      const cx = (ox + toPx(u[0] + v[0])) / 2;
      const cy = (oy + toPy(u[1] + v[1])) / 2;
      ctx.shape(drawLayer, "text", { x: cx, y: cy + 8, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: stroke }, Math.abs(wedge) < 0.08 ? "0" : pos ? "↺" : "↻");

      moveHandle(hu, toPx(u[0]), toPy(u[1]));
      moveHandle(hv, toPx(v[0]), toPy(v[1]));

      ctx.status(`u ∧ v = (${fmt(wedge, 2)}) e₁∧e₂ — alternating: swapping u ↔ v negates the bivector!`, pos ? "good" : "warn");
      addReadout(ctx, [
        ["2-Blade u∧v", `${fmt(wedge, 2)} (e₁∧e₂)`, stroke],
        ["Spin", Math.abs(wedge) < 0.08 ? "Zero (u∥v)" : pos ? "CCW (+)" : "CW (−)"],
        ["Identity", "u ∧ v = −(v ∧ u)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Swap u ↔ v (Flip Sign!)", () => { [u, v] = [v, u]; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("Test u ∧ u = 0", () => { v = [u[0], u[1]]; ctx.sfx.boing(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 6.7: Polar & Clifford Decomposition (A = U P)
  function mountPolarCliffordDecomp(ctx) {
    const svg = ctx.svg("Polar decomposition factoring A into symmetric stretch P followed by rotation U", "0 0 640 400");
    ctx.stage.append(svg);

    let stage = 2; // 0 = circle, 1 = P (symmetric stretch), 2 = U*P = A
    let rotDeg = 35;
    let s1 = 1.7, s2 = 0.75;

    const ox = 250, oy = 205, sc = 74;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hRot = ctx.handle(handleLayer, toPx(1.7 * Math.cos((rotDeg * Math.PI) / 180)), toPy(1.7 * Math.sin((rotDeg * Math.PI) / 180)), {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 25,
      label: "U",
      pulse: true,
      attrs: { "aria-label": "Rotate orthogonal polar factor U" },
      onDrag: {
        onMove: (px, py) => {
          rotDeg = Math.round(((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: -2, yMax: 2 });

      const rad = (rotDeg * Math.PI) / 180;
      const U = [Math.cos(rad), -Math.sin(rad), Math.sin(rad), Math.cos(rad)];
      // P tilted symmetric SPD matrix at 20 deg
      const tp = (20 * Math.PI) / 180;
      const cp = Math.cos(tp), sp = Math.sin(tp);
      const P = [
        s1 * cp * cp + s2 * sp * sp,
        (s1 - s2) * cp * sp,
        (s1 - s2) * cp * sp,
        s1 * sp * sp + s2 * cp * cp,
      ];
      const A = mul2(U, P);
      const M = stage === 0 ? [1, 0, 0, 1] : stage === 1 ? P : A;

      const pts = [];
      for (let i = 0; i <= 72; i++) {
        const t = (i / 72) * Math.PI * 2;
        const x = Math.cos(t), y = Math.sin(t);
        pts.push(`${toPx(M[0] * x + M[1] * y)},${toPy(M[2] * x + M[3] * y)}`);
      }
      ctx.shape(drawLayer, "polygon", {
        points: pts.join(" "),
        fill: stage === 1 ? "var(--la-svg-amber-fill)" : stage === 2 ? "var(--la-svg-mint-fill)" : "var(--la-svg-grid)",
        stroke: stage === 1 ? "var(--la-svg-amber)" : stage === 2 ? "var(--la-svg-mint)" : "var(--la-svg-muted)",
        "stroke-width": 3,
      });

      drawArrow(ctx, drawLayer, ox, oy, toPx(M[0]), toPy(M[2]), "var(--la-svg-blue)", { width: 4 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(M[1]), toPy(M[3]), "var(--la-svg-amber)", { width: 4 });

      moveHandle(hRot, toPx(1.7 * Math.cos(rad)), toPy(1.7 * Math.sin(rad)));
      drawMatrixCard(ctx, drawLayer, 444, 34, 174, 120, stage === 1 ? "Symmetric P > 0" : "Polar A = U P", [[M[0], M[1]], [M[2], M[3]]], { digits: 2, accent: "var(--la-svg-mint)" });

      ctx.status(`Polar A = U P: first stretch symmetrically (P), then rigid-rotate by ${rotDeg}° (U)!`, "good");
      addReadout(ctx, [
        ["Polar Stage", stage === 0 ? "0: Identity" : stage === 1 ? "1: Stretch P" : "2: Rotate U·P"],
        ["Rotation U", `${rotDeg}° (UᵀU = I)`, "var(--la-svg-blue)"],
        ["Stretch P", `σ = (${s1}, ${s2})`, "var(--la-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "0", label: "0: Circle" }, { value: "1", label: "1: Symmetric P" }, { value: "2", label: "2: A = UP" }], String(stage), (v) => { stage = Number(v); ctx.sfx.whoosh(); render(); }),
    ]);
    render();
  }

  // 6.8: Matrix Exponential e^{tA} Flows (integrates StemEngines.fields)
  function mountMatrixExponentialFlows(ctx) {
    const svg = ctx.svg("Matrix exponential e^{tA} flow trajectories in 2D phase space", "0 0 640 400");
    ctx.stage.append(svg);

    let x0 = [1.8, 0.8];
    let flowKind = "spiral"; // spiral | saddle | center

    const flows = {
      spiral: { label: "Stable Spiral", A: [-0.35, -1.2, 1.2, -0.35] },
      saddle: { label: "Hyperbolic Saddle", A: [0.8, 0.0, 0.0, -0.9] },
      center: { label: "Pure Spin Center", A: [0.0, -1.2, 1.2, 0.0] },
    };

    const ox = 320, oy = 200, sc = 64;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h0 = ctx.handle(handleLayer, toPx(x0[0]), toPy(x0[1]), {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 25,
      label: "x₀",
      pulse: true,
      attrs: { "aria-label": "Drag initial state x0" },
      onDrag: {
        onMove: (px, py) => {
          x0 = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 2.5), clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.0, 2.0)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -2, yMax: 2 });

      const A = flows[flowKind].A;
      const rhs = (x, y) => ({ dx: A[0] * x + A[1] * y, dy: A[2] * x + A[3] * y });

      // Subtle vector field arrows
      for (let gx = -3; gx <= 3; gx += 1) {
        for (let gy = -2; gy <= 2; gy += 1) {
          const d = rhs(gx, gy);
          const mag = Math.hypot(d.dx, d.dy);
          if (mag < 1e-4) continue;
          const scLen = 0.28 / Math.max(0.6, mag);
          drawArrow(ctx, drawLayer, toPx(gx), toPy(gy), toPx(gx + d.dx * scLen), toPy(gy + d.dy * scLen), "var(--la-svg-grid)", { width: 1.5, headSize: 6 });
        }
      }

      const pts = EF?.integrateTrajectory
        ? EF.integrateTrajectory(rhs, x0[0], x0[1], 0.05, 130, "rk4", {}, 5)
        : [{ x: x0[0], y: x0[1] }];
      const poly = pts.map((p) => `${toPx(p.x).toFixed(1)},${toPy(p.y).toFixed(1)}`).join(" ");
      ctx.shape(drawLayer, "polyline", { points: poly, fill: "none", stroke: "var(--la-svg-mint)", "stroke-width": 3.5, "stroke-linecap": "round" });

      const endPt = pts[pts.length - 1];
      ctx.shape(drawLayer, "circle", { cx: toPx(endPt.x), cy: toPy(endPt.y), r: 6, fill: "var(--la-svg-mint)" });

      moveHandle(h0, toPx(x0[0]), toPy(x0[1]));
      const info = EF?.classifyJacobian ? EF.classifyJacobian(rhs, 0, 0) : { tr: A[0] + A[3], det: A[0] * A[3] - A[1] * A[2], kind: flows[flowKind].label };

      ctx.status(`Flow x(t) = e^{tA}x₀ (${info.kind}): tr=${fmt(info.tr, 2)}, det=${fmt(info.det, 2)}`, "good");
      addReadout(ctx, [
        ["Regime", info.kind, "var(--la-svg-mint)"],
        ["Trace / Det", `${fmt(info.tr, 2)} / ${fmt(info.det, 2)}`],
        ["Start x₀", `(${fmt(x0[0], 1)}, ${fmt(x0[1], 1)})`, "var(--la-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "spiral", label: "Spiral (Re λ<0)" }, { value: "saddle", label: "Saddle (det<0)" }, { value: "center", label: "Pure Spin (Re λ=0)" }], flowKind, (v) => { flowKind = v; ctx.sfx.whoosh(); render(); }),
    ]);
    render();
  }

  const chapters = [
    {
      id: "spectral-graph-laplacian",
      tier: "ms",
      icon: "🕸️",
      title: "Graph Laplacian & Fiedler Cut",
      prompt: "Switch bridge counts and inspect Fiedler eigenvector v₂ cutting the graph along its weakest seam!",
      speech: {
        en: "Use the second smallest eigenvector of the graph Laplacian to discover the cleanest bottleneck cut in a network!",
        fr: "Utilise le vecteur propre de Fiedler du laplacien de graphe pour révéler la coupe minimale d'un réseau !",
        zh: "利用图拉普拉斯矩阵的第二小特征向量——菲德勒向量，找到网络最脆弱的瓶颈割集！",
        yue: "用圖拉普拉斯矩陣嘅第二細特徵向量——菲德勒向量，搵出網絡最弱嘅分割線！",
      },
      biggerIdea: {
        summary: "For graph Laplacian L = D − A, λ₁ = 0 always; λ₂ > 0 measures connectivity, and the signs of eigenvector v₂ partition the graph cleanly across its bottleneck!",
        formula: "L = D − A,   xᵀ L x = Σ_{(i,j)∈E} (xᵢ − xⱼ)²",
        note: "Spectral clustering powers community detection, image segmentation, and mesh partitioning.",
      },
      mount: (ctx) => mountSpectralGraphLaplacian(wrapCtx(ctx)),
    },
    {
      id: "randomized-svd-sketching",
      tier: "ms",
      icon: "🎲",
      title: "Randomized SVD Sketching",
      prompt: "Drag random sketch vector Ω and oversample k = 1..4 probes to lock onto the dominant subspace fast!",
      speech: {
        en: "Multiply a big matrix by a few random Gaussian vectors to sketch its dominant column space in a flash!",
        fr: "Multiplie une grande matrice par quelques vecteurs aléatoires pour esquisser rapidement son espace colonne dominant !",
        zh: "把大矩阵乘以几个随机高斯探测向量，瞬间草图捕捉出它的主要列空间方向！",
        yue: "將大矩陣乘以幾個隨機向量，一瞬間草圖捕捉出佢最主要嘅列空間方向！",
      },
      biggerIdea: {
        summary: "Randomized SVD sketches Y = A Ω with a thin random matrix Ω, builds Q = qr(Y), and runs exact SVD on tiny B = Qᵀ A—scaling to billions of entries!",
        formula: "Y = A Ω,   Q = qr(Y),   A ≈ Q (Qᵀ A)",
        note: "Adding just 1–2 oversampling probes drives subspace approximation error down exponentially!",
      },
      mount: (ctx) => mountRandomizedSvdSketching(wrapCtx(ctx)),
    },
    {
      id: "toeplitz-circulant-fft",
      tier: "ms",
      icon: "〰️",
      title: "Toeplitz & Circulant FFT",
      prompt: "Tap column 1 of circulant matrix C to edit its cyclic kernel — watch FFT eigenvalues update instantly!",
      speech: {
        en: "Edit a cyclic convolution kernel and watch the Discrete Fourier Transform diagonalize every circulant matrix!",
        fr: "Modifie le noyau cyclique et observe la transformée de Fourier discrète diagonaliser toute matrice circulante !",
        zh: "编辑循环卷积核，看离散傅里叶变换矩阵 F 怎样一步对角化所有循环矩阵！",
        yue: "編輯循環卷積核，睇下離散傅里葉變換矩陣 F 點樣一步對角化所有循環矩陣！",
      },
      biggerIdea: {
        summary: "Every circulant matrix represents cyclic convolution and shares the exact same Fourier basis F—so its eigenvalues are simply the FFT of its first column!",
        formula: "C = Fᴴ diag(F c) F",
        note: "That turns O(N²) matrix-vector multiplies into O(N log N) Fast Fourier Transforms!",
      },
      mount: (ctx) => mountToeplitzCirculantFft(wrapCtx(ctx)),
    },
    {
      id: "compressed-sensing-l1",
      tier: "ms",
      icon: "💠",
      title: "Compressed Sensing L₁ Recovery",
      prompt: "Tilt the constraint line Ax = b and see why the sharp L₁ diamond corners recover exact zeros!",
      speech: {
        en: "Compare the pointy L1 diamond against the smooth L2 circle to see why L1 recovery finds sparse signals!",
        fr: "Compare le diamant pointu L1 au cercle lisse L2 pour comprendre pourquoi la norme L1 retrouve les signaux parcimonieux !",
        zh: "对比尖角 L1 菱形和光滑 L2 圆球，明白为什么 L1 最小化总能精确恢复稀疏解！",
        yue: "對比尖角 L1 菱形同光滑 L2 圓形，明白點解 L1 最小化總係可以搵返稀疏解！",
      },
      biggerIdea: {
        summary: "Underdetermined Ax = b has infinitely many solutions. Minimizing ‖x‖₁ inflates a pointy cross-polytope whose corners sit directly on sparse coordinate axes!",
        formula: "min ‖x‖₁  subject to  A x = b",
        note: "Compressed sensing enables fast MRI scans and sparse signal recovery far below Nyquist sampling!",
      },
      mount: (ctx) => mountCompressedSensingL1(wrapCtx(ctx)),
    },
    {
      id: "schur-complement-saddle",
      tier: "phd",
      icon: "🏔️",
      title: "Schur Complement & Saddles",
      prompt: "Drag coupling b to watch Schur complement S = C − BᵀA⁻¹B flip block matrix inertia from bowl to saddle!",
      speech: {
        en: "Eliminate the top-left block to reveal the Schur complement and see how it controls saddle points and inertia!",
        fr: "Élimine le bloc supérieur gauche pour révéler le complément de Schur et son rôle sur l'inertie et les cols !",
        zh: "对分块矩阵做消元得到舒尔补 S，看它怎样直接决定系统是正定极值还是马鞍点！",
        yue: "對分塊矩陣做消元得到舒爾補 S，睇下佢點樣直接決定系統係極值定馬鞍點！",
      },
      biggerIdea: {
        summary: "Block Gaussian elimination factors [A B; Bᵀ C] using Schur complement S = C − Bᵀ A⁻¹ B, preserving determinant product det(M) = det(A)det(S) and eigenvalue signs (Sylvester's Inertia)!",
        formula: "S = C − Bᵀ A⁻¹ B,   det(M) = det(A) det(S)",
        note: "Schur complements are central to KKT constrained optimization, domain decomposition, and Gaussian conditioning.",
      },
      mount: (ctx) => mountSchurComplementSaddle(wrapCtx(ctx)),
    },
    {
      id: "exterior-wedge-algebra",
      tier: "phd",
      icon: "⚔️",
      title: "Exterior Wedge Λᵏ V",
      prompt: "Drag u and v to form bivector u ∧ v — swap them to flip its sign and collapse to 0 when parallel!",
      speech: {
        en: "Build an oriented area blade using the wedge product, and swap vectors to flip its orientation sign!",
        fr: "Construis un bivecteur orienté avec le produit extérieur et échange les vecteurs pour inverser le signe !",
        zh: "用外积构造有向面积二维叶片 u∧v，交换两个向量方向立刻反号，共线则归零！",
        yue: "用外積構造有向面積二維葉片 u∧v，調換兩個向量方向即刻反號，共線就變零！",
      },
      biggerIdea: {
        summary: "The exterior algebra Λ(V) encodes k-dimensional oriented volumes cleanly via antisymmetric wedge multiplication: u ∧ v = −v ∧ u and u ∧ u = 0.",
        formula: "u ∧ v = (u₁v₂ − u₂v₁) (e₁ ∧ e₂)",
        note: "Determinants arise naturally as the top exterior power: T(v₁) ∧ … ∧ T(vₙ) = det(T) (v₁ ∧ … ∧ vₙ)!",
      },
      mount: (ctx) => mountExteriorWedgeAlgebra(wrapCtx(ctx)),
    },
    {
      id: "polar-clifford-decomp",
      tier: "phd",
      icon: "🧭",
      title: "Polar & Clifford Decomposition",
      prompt: "Rotate orthogonal factor U and step from circle → symmetric stretch P → full matrix A = U P!",
      speech: {
        en: "Factor any invertible matrix into symmetric positive stretch P followed by pure orthogonal rotation U!",
        fr: "Décompose toute matrice inversible en un étirement symétrique P suivi d'une rotation orthogonale U !",
        zh: "把任意可逆矩阵极分解为纯对称拉伸 P 和正交旋转 U，就像复数的模长乘以相位角！",
        yue: "將任意可逆矩陣極分解成對稱拉伸 P 同正交旋轉 U，就好似複數嘅模長乘相位角！",
      },
      biggerIdea: {
        summary: "Polar decomposition A = U P generalizes complex polar form z = r e^{iθ} to matrices: P = (AᵀA)^{1/2} = VΣVᵀ stretches along perpendicular axes and U = UVᵀ rotates rigidly.",
        formula: "A = U P,   P = √(Aᵀ A),   Uᵀ U = I",
        note: "Continuum mechanics uses polar decomposition to separate pure material strain (P) from rigid body rotation (U)!",
      },
      mount: (ctx) => mountPolarCliffordDecomp(wrapCtx(ctx)),
    },
    {
      id: "matrix-exponential-flows",
      tier: "phd",
      icon: "🌊",
      title: "Matrix Exponential e^{tA} Flows",
      prompt: "Drag initial state x₀ across spiral, saddle, and pure spin phase portraits generated by x(t) = e^{tA}x₀!",
      speech: {
        en: "Drag initial state x0 across phase space and watch matrix exponential trajectories spiral, spin, or saddle!",
        fr: "Déplace l'état initial x0 dans le portrait de phase pour suivre les trajectoires de l'exponentielle matricielle e^{tA} !",
        zh: "拖动相平面上的初始状态 x0，观察矩阵指数流 e^{tA}x0 走出螺旋收敛、纯旋转或鞍点发散轨线！",
        yue: "拖動相平面上嘅初始狀態 x0，觀察矩陣指數流 e^{tA}x0 行出螺旋收斂、純旋轉或者鞍點發散軌跡！",
      },
      biggerIdea: {
        summary: "Linear differential equations x'(t) = Ax(t) solve exactly via the matrix exponential e^{tA} = Σ (tA)^k / k!, whose eigenvalues determine stability (Re λ < 0 decays, Re λ > 0 grows).",
        formula: "x(t) = e^{tA} x₀ = P e^{tΛ} P⁻¹ x₀",
        note: "Matrix exponentials connect Lie algebras (infinitesimal generators A) to Lie groups (rotations e^{tA})!",
      },
      mount: (ctx) => mountMatrixExponentialFlows(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("linear_algebra", "u6-spectral-algebraic", chapters);
  }
})();
