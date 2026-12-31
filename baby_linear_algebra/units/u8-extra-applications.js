/* Unit 8 (Extra Material): PageRank, SVD Image Compression, Truss Ku=f, Quantum Gates, GNN AXW, Kalman Update, Hilbert Challenge, Netflix Completion & Robotics Nullspace (9 chapters across 3-6..PhD). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyLAKit;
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
  } = K;

  // 8.1 (Preserved, PhD Extra): Google PageRank Surfer
  function mountMarkovPageRank(ctx) {
    const svg = ctx.svg("3-node Markov chain and PageRank stationary eigenvector convergence", "0 0 640 400");
    ctx.stage.append(svg);

    const P = [
      [0.5, 0.3, 0.4],
      [0.3, 0.5, 0.3],
      [0.2, 0.2, 0.3],
    ];
    let dist = [1.0, 0.0, 0.0];
    let stepCount = 0;

    const nodes = [
      { label: "A", x: 174, y: 112, color: "var(--la-svg-blue)", ink: "var(--la-svg-blue-ink)" },
      { label: "B", x: 466, y: 112, color: "var(--la-svg-mint)", ink: "var(--la-svg-mint-ink)" },
      { label: "C", x: 320, y: 274, color: "var(--la-svg-amber)", ink: "var(--la-svg-amber-ink)" },
    ];

    const drawLayer = ctx.shape(svg, "g", {});

    function stepMarkov(times = 1) {
      for (let t = 0; t < times; t++) {
        const next = [0, 0, 0];
        for (let i = 0; i < 3; i++) {
          for (let j = 0; j < 3; j++) next[i] += P[i][j] * dist[j];
        }
        dist = next;
        stepCount++;
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      const pairs = [[0, 1], [1, 0], [0, 2], [2, 0], [1, 2], [2, 1]];
      for (const [j, i] of pairs) {
        const n1 = nodes[j], n2 = nodes[i];
        const dx = n2.x - n1.x, dy = n2.y - n1.y;
        const len = Math.hypot(dx, dy) || 1;
        const nx = -dy / len, ny = dx / len;
        ctx.shape(drawLayer, "line", { x1: n1.x + nx * 12, y1: n1.y + ny * 12, x2: n2.x + nx * 12, y2: n2.y + ny * 12, stroke: "var(--la-svg-grid)", "stroke-width": 2.2 });
      }

      nodes.forEach((nd, idx) => {
        const p = dist[idx];
        const rad = 24 + p * 34;
        const g = ctx.shape(drawLayer, "g", {
          class: "la-clickable",
          role: "button",
          tabindex: 0,
          "aria-label": `Start 100% probability at Node ${nd.label}`,
        });
        ctx.shape(g, "circle", { cx: nd.x, cy: nd.y, r: rad, fill: nd.color, "fill-opacity": 0.2, stroke: nd.color, "stroke-width": 3.5 });
        ctx.shape(g, "text", { x: nd.x, y: nd.y - 4, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: nd.ink, "pointer-events": "none" }, nd.label);
        ctx.shape(g, "text", { x: nd.x, y: nd.y + 16, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--la-svg-ink)", "pointer-events": "none" }, `${fmt(p * 100, 1)}%`);
        g.addEventListener("click", () => {
          dist = [idx === 0 ? 1 : 0, idx === 1 ? 1 : 0, idx === 2 ? 1 : 0];
          stepCount = 0;
          ctx.sfx.pop();
          render();
        });
      });

      const barBase = 354;
      nodes.forEach((nd, idx) => {
        const bx = 134 + idx * 142;
        const w = 96;
        ctx.shape(drawLayer, "rect", { x: bx, y: barBase - 18, width: w, height: 14, rx: 7, fill: "var(--la-svg-grid)" });
        ctx.shape(drawLayer, "rect", { x: bx, y: barBase - 18, width: w * dist[idx], height: 14, rx: 7, fill: nd.color });
      });

      const next = [0, 1, 2].map((i) => P[i][0] * dist[0] + P[i][1] * dist[1] + P[i][2] * dist[2]);
      const diff = Math.hypot(next[0] - dist[0], next[1] - dist[1], next[2] - dist[2]);

      ctx.status(
        diff < 0.002
          ? `Stationary eigenvector π = Pπ reached in ${stepCount} steps!`
          : `Tap "Step P·v" (or tap a node to restart there) to watch P^k v converge!`,
        diff < 0.002 ? "good" : "",
      );
      addReadout(ctx, [
        ["Steps k", String(stepCount), "var(--la-svg-blue)"],
        ["State v = Pᵏv₀", `[${fmt(dist[0], 2)}, ${fmt(dist[1], 2)}, ${fmt(dist[2], 2)}]`, "var(--la-svg-mint)"],
        ["Residual ‖Pv−v‖", fmt(diff, 4), diff < 0.002 ? "var(--la-svg-mint)" : "var(--la-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Step P·v", () => stepMarkov(1), { primary: true }),
      ctx.btn("×10 Steps", () => stepMarkov(10), { className: "la-btn-sky" }),
      ctx.btn("Reset [1,0,0]", () => { dist = [1, 0, 0]; stepCount = 0; ctx.sfx.pop(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 8.2 (3-6 Extra): Picture Blocks & SVD Compression (<canvas> + interactive pixel click!)
  function mountJpegEigenfaceSvd(ctx) {
    const wrap = ctx.E("div", { class: "la-canvas-wrap" });
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 400;
    const svg = ctx.svg("8x8 pixel picture compressed by rank-k SVD layers", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    // 8x8 smiley / house matrix in [0, 1]
    const pic = [
      [0.1, 0.1, 0.2, 0.9, 0.9, 0.2, 0.1, 0.1],
      [0.1, 0.2, 0.9, 0.8, 0.8, 0.9, 0.2, 0.1],
      [0.2, 0.9, 0.2, 0.2, 0.2, 0.2, 0.9, 0.2],
      [0.9, 0.2, 0.9, 0.2, 0.2, 0.9, 0.2, 0.9],
      [0.9, 0.2, 0.2, 0.2, 0.2, 0.2, 0.2, 0.9],
      [0.2, 0.9, 0.8, 0.2, 0.2, 0.8, 0.9, 0.2],
      [0.1, 0.2, 0.9, 0.9, 0.9, 0.9, 0.2, 0.1],
      [0.1, 0.1, 0.2, 0.2, 0.2, 0.2, 0.1, 0.1],
    ];
    let rankK = 2;

    // Power-deflation SVD for 8x8
    function computeSvdRankK(M, kKeep) {
      const n = 8;
      let R = M.map((row) => [...row]);
      const approx = Array.from({ length: n }, () => Array(n).fill(0));
      const sigs = [];

      for (let t = 0; t < 8; t++) {
        let v = Array.from({ length: n }, (_, i) => (i % 2 === 0 ? 0.4 : 0.3) + i * 0.02);
        let vn = Math.hypot(...v) || 1;
        v = v.map((x) => x / vn);
        let u = Array(n).fill(0);
        let sig = 0;

        for (let it = 0; it < 22; it++) {
          // u = R * v
          for (let i = 0; i < n; i++) {
            u[i] = R[i].reduce((s, val, j) => s + val * v[j], 0);
          }
          const un = Math.hypot(...u);
          if (un < 1e-8) { sig = 0; break; }
          u = u.map((x) => x / un);
          // v = R^T * u
          for (let j = 0; j < n; j++) {
            let s = 0;
            for (let i = 0; i < n; i++) s += R[i][j] * u[i];
            v[j] = s;
          }
          sig = Math.hypot(...v);
          if (sig < 1e-8) break;
          v = v.map((x) => x / sig);
        }
        sigs.push(sig);
        if (t < kKeep && sig > 1e-8) {
          for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) approx[i][j] += sig * u[i] * v[j];
          }
        }
        // Deflate
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) R[i][j] -= sig * u[i] * v[j];
        }
      }
      return { approx, sigs };
    }

    const drawLayer = ctx.shape(svg, "g", {});

    function render() {
      const g2d = canvas.getContext("2d");
      g2d.clearRect(0, 0, 640, 400);

      const { approx, sigs } = computeSvdRankK(pic, rankK);
      const cell = 28;
      const lx = 54, rx = 362, ty = 78;

      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const v1 = clamp(pic[r][c], 0, 1);
          const v2 = clamp(approx[r][c], 0, 1);
          g2d.fillStyle = `rgba(15, 110, 86, ${0.1 + v1 * 0.9})`;
          g2d.fillRect(lx + c * cell, ty + r * cell, cell - 2, cell - 2);
          g2d.fillStyle = `rgba(3, 105, 161, ${0.1 + v2 * 0.9})`;
          g2d.fillRect(rx + c * cell, ty + r * cell, cell - 2, cell - 2);
        }
      }

      drawLayer.replaceChildren();
      placeLabel(ctx, drawLayer, lx + 4 * cell, 54, "Original Picture (Tap tiles!)", "var(--la-svg-mint)", "middle", 13.5);
      placeLabel(ctx, drawLayer, rx + 4 * cell, 54, `Compressed (Rank ${rankK} of 8)`, "var(--la-svg-blue)", "middle", 13.5);

      // Clickable pixel tiles on left picture
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          const hit = ctx.shape(drawLayer, "rect", {
            x: lx + c * cell,
            y: ty + r * cell,
            width: cell - 2,
            height: cell - 2,
            fill: "transparent",
            class: "la-clickable",
            role: "button",
            tabindex: 0,
            "aria-label": `Toggle pixel (${r + 1},${c + 1})`,
          });
          hit.addEventListener("click", () => {
            pic[r][c] = pic[r][c] > 0.5 ? 0.1 : 0.95;
            ctx.sfx.pop();
            render();
          });
        }
      }

      const totalE = sigs.reduce((s, v) => s + v * v, 0) || 1;
      const keptE = sigs.slice(0, rankK).reduce((s, v) => s + v * v, 0);
      const pct = (keptE / totalE) * 100;

      placeLabel(ctx, drawLayer, 320, 344, `${rankK} SVD layer(s) save ${Math.round((1 - (rankK * 16) / 64) * 100)}% space & keep ${fmt(pct, 1)}% detail!`, "var(--la-svg-ink)", "middle", 13);

      ctx.status(`Using ${rankK} SVD layer(s) keeps ${fmt(pct, 1)}% of picture energy!`, "good");
      addReadout(ctx, [
        ["SVD Layers k", `${rankK} / 8`, "var(--la-svg-blue)"],
        ["Detail Kept", `${fmt(pct, 1)}%`, "var(--la-svg-mint)"],
        ["Numbers Stored", `${rankK * 16} vs 64`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "1", label: "1 Layer" }, { value: "2", label: "2 Layers" }, { value: "4", label: "4 Layers" }, { value: "8", label: "All 8" }], String(rankK), (v) => { rankK = Number(v); ctx.sfx.chime(); render(); }),
    ]);
    render();
  }

  // 8.3 (7-12 Extra): Truss Stiffness Ku = f
  function mountTrussStiffness(ctx) {
    const svg = ctx.svg("Two-bar structural truss solving stiffness equation K u = f", "0 0 640 400");
    ctx.stage.append(svg);

    let loadY = 1.6;
    let loadX = 0.0;
    let stiffness = 2.0;

    const L = { x: 130, y: 180 };
    const R = { x: 510, y: 180 };
    const restJ = { x: 320, y: 112 };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hLoad = ctx.handle(handleLayer, restJ.x, restJ.y + loadY * 40, {
      color: "var(--la-svg-coral)",
      r: 13,
      hitR: 26,
      label: "f",
      pulse: true,
      attrs: { "aria-label": "Pull truss load vector f" },
      onDrag: {
        onMove: (px, py) => {
          loadX = clamp(Math.round(((px - restJ.x) / 40) * 10) / 10, -1.6, 1.6);
          loadY = clamp(Math.round(((py - restJ.y) / 40) * 10) / 10, -0.8, 2.2);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      // Symmetric 2-bar stiffness matrix K = k_bar * [[2 c^2, 0], [0, 2 s^2]]
      const dx = restJ.x - L.x, dy = L.y - restJ.y;
      const len = Math.hypot(dx, dy);
      const c = dx / len, s = dy / len;
      const Kxx = stiffness * 2 * c * c;
      const Kyy = stiffness * 2 * s * s;

      // Solve Ku = f
      const ux = safeDiv(loadX, Kxx, 0);
      const uy = safeDiv(loadY, Kyy, 0);
      const defX = restJ.x + ux * 26;
      const defY = restJ.y + uy * 26;

      // Ghost rest truss
      ctx.shape(drawLayer, "polyline", { points: `${L.x},${L.y} ${restJ.x},${restJ.y} ${R.x},${R.y}`, fill: "none", stroke: "var(--la-svg-grid)", "stroke-width": 4, "stroke-dasharray": "6 5" });
      // Deformed truss bars
      ctx.shape(drawLayer, "line", { x1: L.x, y1: L.y, x2: defX, y2: defY, stroke: "var(--la-svg-blue)", "stroke-width": 8, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: R.x, y1: R.y, x2: defX, y2: defY, stroke: "var(--la-svg-amber)", "stroke-width": 8, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "circle", { cx: L.x, cy: L.y, r: 9, fill: "var(--la-svg-ink)" });
      ctx.shape(drawLayer, "circle", { cx: R.x, cy: R.y, r: 9, fill: "var(--la-svg-ink)" });
      ctx.shape(drawLayer, "circle", { cx: defX, cy: defY, r: 10, fill: "var(--la-svg-mint)", stroke: "var(--la-svg-panel)", "stroke-width": 2.5 });

      drawArrow(ctx, drawLayer, defX, defY, restJ.x + loadX * 40, restJ.y + loadY * 40, "var(--la-svg-coral)", { width: 4.5 });
      moveHandle(hLoad, restJ.x + loadX * 40, restJ.y + loadY * 40);

      drawMatrixCard(ctx, drawLayer, 206, 250, 228, 114, "Stiffness Matrix K (K u = f)", [[Kxx, 0], [0, Kyy]], { digits: 2, accent: "var(--la-svg-mint)" });

      ctx.status(`Ku = f solved! Joint sag u = (${fmt(ux, 2)}, ${fmt(uy, 2)}) under load f = (${fmt(loadX, 1)}, ${fmt(loadY, 1)})!`, "good");
      addReadout(ctx, [
        ["Applied Load f", `(${fmt(loadX, 1)}, ${fmt(loadY, 1)})`, "var(--la-svg-coral)"],
        ["Joint Sag u = K⁻¹f", `(${fmt(ux, 2)}, ${fmt(uy, 2)})`, "var(--la-svg-mint)"],
        ["Bar Stiffness k", `${fmt(stiffness, 1)}×`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "1", label: "Soft Wood (1×)" }, { value: "2", label: "Steel (2×)" }, { value: "4", label: "Titanium (4×)" }], String(stiffness), (v) => { stiffness = Number(v); ctx.sfx.chime(); render(); }),
    ]);
    render();
  }

  // 8.4 (HS Extra): Quantum Unitary Gates
  function mountQuantumUnitaryGates(ctx) {
    const svg = ctx.svg("2x2 Quantum unitary gates X, Z, H transforming real qubit amplitude vector", "0 0 640 400");
    ctx.stage.append(svg);

    let state = [1, 0]; // |0> = (1, 0), |1> = (0, 1)
    let lastGate = "Identity I";

    const ox = 230, oy = 205, sc = 112;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hPsi = ctx.handle(handleLayer, toPx(1), oy, {
      color: "var(--la-svg-violet)",
      r: 12,
      hitR: 25,
      label: "ψ",
      pulse: true,
      attrs: { "aria-label": "Drag qubit state |psi> on unit circle" },
      onDrag: {
        onMove: (px, py) => {
          const dx = px - ox, dy = oy - py;
          const n = Math.hypot(dx, dy) || 1;
          state = [dx / n, dy / n];
          lastGate = "Manual Spin";
          render();
        },
      },
    });

    function applyGate(M, name) {
      const next = [M[0] * state[0] + M[1] * state[1], M[2] * state[0] + M[3] * state[1]];
      const n = Math.hypot(next[0], next[1]) || 1;
      state = [next[0] / n, next[1] / n];
      lastGate = name;
      ctx.sfx.whoosh();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -1, xMax: 1, yMin: -1, yMax: 1 });
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "none", stroke: "var(--la-svg-violet)", "stroke-width": 2.4 });
      placeLabel(ctx, drawLayer, toPx(1.16), oy + 22, "|0⟩", "var(--la-svg-blue)", "start", 13);
      placeLabel(ctx, drawLayer, ox + 18, toPy(1.16), "|1⟩", "var(--la-svg-amber)", "start", 13);

      drawArrow(ctx, drawLayer, ox, oy, toPx(state[0]), toPy(state[1]), "var(--la-svg-violet)", { width: 5 });
      moveHandle(hPsi, toPx(state[0]), toPy(state[1]));

      const p0 = state[0] * state[0];
      const p1 = state[1] * state[1];

      // Measurement probability panel
      ctx.shape(drawLayer, "rect", { x: 404, y: 54, width: 212, height: 280, rx: 16, class: "la-svg-panel", "stroke-width": 1.5 });
      placeLabel(ctx, drawLayer, 510, 84, `Gate: ${lastGate}`, "var(--la-svg-violet)", "middle", 13.5);
      placeLabel(ctx, drawLayer, 422, 132, `P(|0⟩) = α² = ${fmt(p0 * 100, 1)}%`, "var(--la-svg-blue)", "start", 12.5);
      ctx.shape(drawLayer, "rect", { x: 422, y: 142, width: 176, height: 18, rx: 9, fill: "var(--la-svg-grid)" });
      ctx.shape(drawLayer, "rect", { x: 422, y: 142, width: 176 * p0, height: 18, rx: 9, fill: "var(--la-svg-blue)" });

      placeLabel(ctx, drawLayer, 422, 206, `P(|1⟩) = β² = ${fmt(p1 * 100, 1)}%`, "var(--la-svg-amber)", "start", 12.5);
      ctx.shape(drawLayer, "rect", { x: 422, y: 216, width: 176, height: 18, rx: 9, fill: "var(--la-svg-grid)" });
      ctx.shape(drawLayer, "rect", { x: 422, y: 216, width: 176 * p1, height: 18, rx: 9, fill: "var(--la-svg-amber)" });

      placeLabel(ctx, drawLayer, 510, 292, `‖ψ‖² = α² + β² = ${fmt(p0 + p1, 3)}`, "var(--la-svg-mint)", "middle", 13);

      ctx.status(`Applied ${lastGate}: unitary U preserves total probability |α|²+|β|² = 1.000!`, "good");
      addReadout(ctx, [
        ["Amplitudes (α, β)", `(${fmt(state[0], 2)}, ${fmt(state[1], 2)})`, "var(--la-svg-violet)"],
        ["Prob |0⟩ / |1⟩", `${fmt(p0 * 100, 1)}% / ${fmt(p1 * 100, 1)}%`, "var(--la-svg-blue)"],
        ["Norm ‖ψ‖²", "1.000 (Unitary!)", "var(--la-svg-mint)"],
      ]);
    }

    const s2 = Math.SQRT1_2;
    ctrlRow(ctx, [
      ctx.btn("H (Hadamard)", () => applyGate([s2, s2, s2, -s2], "Hadamard H"), { primary: true }),
      ctx.btn("X (NOT Flip)", () => applyGate([0, 1, 1, 0], "Pauli-X"), { className: "la-btn-sky" }),
      ctx.btn("Z (Phase Flip)", () => applyGate([1, 0, 0, -1], "Pauli-Z"), { className: "la-btn-amber" }),
      ctx.btn("Reset |0⟩", () => { state = [1, 0]; lastGate = "Reset |0⟩"; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 8.5 (UG Extra): Graph Neural Message Passing AXW
  function mountGnnMessagePassing(ctx) {
    const svg = ctx.svg("Graph neural network message passing averaging neighbor features via normalized A_hat X W", "0 0 640 400");
    ctx.stage.append(svg);

    const nodes = [
      { id: 0, x: 150, y: 120 },
      { id: 1, x: 320, y: 86 },
      { id: 2, x: 490, y: 120 },
      { id: 3, x: 220, y: 274 },
      { id: 4, x: 420, y: 274 },
    ];
    const edges = [[0, 1], [1, 2], [0, 3], [1, 3], [1, 4], [2, 4], [3, 4]];
    let feats = [1.0, 0.2, 0.0, 0.4, 0.1];
    let layer = 0;

    function passStep() {
      const deg = [1, 1, 1, 1, 1]; // self-loops included
      for (const [u, v] of edges) { deg[u]++; deg[v]++; }
      const next = feats.map((f, i) => f / deg[i]);
      for (const [u, v] of edges) {
        const w = 1 / Math.sqrt(deg[u] * deg[v]);
        next[u] += w * feats[v];
        next[v] += w * feats[u];
      }
      // Weight W = 0.9 + ReLU
      feats = next.map((v) => clamp(v * 0.9, 0, 1.5));
      layer++;
      ctx.sfx.chime();
      render();
    }

    const drawLayer = ctx.shape(svg, "g", {});

    function render() {
      drawLayer.replaceChildren();
      for (const [u, v] of edges) {
        ctx.shape(drawLayer, "line", { x1: nodes[u].x, y1: nodes[u].y, x2: nodes[v].x, y2: nodes[v].y, stroke: "var(--la-svg-grid)", "stroke-width": 3 });
      }

      nodes.forEach((nd, i) => {
        const val = feats[i];
        const g = ctx.shape(drawLayer, "g", {
          class: "la-clickable",
          role: "button",
          tabindex: 0,
          "aria-label": `Spike feature on node ${i + 1}`,
        });
        ctx.shape(g, "circle", {
          cx: nd.x,
          cy: nd.y,
          r: 24 + val * 16,
          fill: "var(--la-svg-mint)",
          "fill-opacity": 0.16 + clamp(val, 0, 1) * 0.22,
          stroke: "var(--la-svg-mint)",
          "stroke-width": 3,
        });
        ctx.shape(g, "text", { x: nd.x, y: nd.y - 3, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--la-svg-ink)", "pointer-events": "none" }, `v${i + 1}`);
        ctx.shape(g, "text", { x: nd.x, y: nd.y + 14, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--la-svg-mint-ink)", "pointer-events": "none" }, fmt(val, 2));
        g.addEventListener("click", () => { feats[i] = feats[i] > 0.8 ? 0.1 : 1.2; ctx.sfx.pop(); render(); });
      });

      placeLabel(ctx, drawLayer, 320, 354, "Tap any node to inject a signal spike, then step ÂXW!", "var(--la-svg-muted)", "middle", 12.5);
      ctx.status(`Layer ${layer}: ÂXW averages neighbor embeddings across graph edges!`, "good");
      addReadout(ctx, [
        ["GNN Layer l", String(layer), "var(--la-svg-mint)"],
        ["Node Features H", `[${feats.map((x) => fmt(x, 2)).join(", ")}]`, "var(--la-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Step ÂXW Layer ▶", passStep, { primary: true }),
      ctx.btn("↺ Reset Spike", () => { feats = [1.0, 0.2, 0.0, 0.4, 0.1]; layer = 0; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 8.6 (UG Extra): Kalman Covariance Update
  function mountKalmanCovariance(ctx) {
    const svg = ctx.svg("Kalman filter covariance update shrinking prior ellipse P- with sensor noise R", "0 0 640 400");
    ctx.stage.append(svg);

    let rNoise = 0.6; // Sensor variance
    const pPrior = [1.8, 0.6, 0.6, 1.1]; // 2x2 prior covariance
    let measPos = [0.8, 0.5];

    const ox = 260, oy = 205, sc = 74;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hMeas = ctx.handle(handleLayer, toPx(measPos[0]), toPy(measPos[1]), {
      color: "var(--la-svg-amber)",
      r: 12,
      hitR: 25,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag sensor measurement z" },
      onDrag: {
        onMove: (px, py) => {
          measPos = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.0, 2.0), clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.8, 1.8)];
          render();
        },
      },
    });

    function drawCovEllipse(M, cx, cy, fill, stroke, dash = "") {
      // M = [[a,b],[b,d]] -> draw 1-sigma ellipse x^T M^{-1} x = 1 => M^{1/2} unit circle
      const a = M[0], b = M[1], d = M[3];
      const tr = a + d, dt = a * d - b * b;
      const disc = Math.sqrt(Math.max(0, tr * tr - 4 * dt));
      const l1 = Math.max(0.02, 0.5 * (tr + disc)), l2 = Math.max(0.02, 0.5 * (tr - disc));
      const th = Math.abs(b) < 1e-6 && Math.abs(a - d) < 1e-6 ? 0 : 0.5 * Math.atan2(2 * b, a - d);
      const c = Math.cos(th), s = Math.sin(th);
      const r1 = Math.sqrt(l1), r2 = Math.sqrt(l2);
      const pts = [];
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * Math.PI * 2;
        const ux = r1 * Math.cos(t), uy = r2 * Math.sin(t);
        pts.push(`${toPx(cx + c * ux - s * uy).toFixed(1)},${toPy(cy + s * ux + c * uy).toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polygon", { points: pts.join(" "), fill, stroke, "stroke-width": 2.6, "stroke-dasharray": dash });
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: -2, yMax: 2 });

      // Kalman Update with H = I, R = rNoise * I:
      // S = P + R, K = P * S^{-1}, x_post = K * z, P_post = (I - K) * P
      const S = [pPrior[0] + rNoise, pPrior[1], pPrior[2], pPrior[3] + rNoise];
      const detS = S[0] * S[3] - S[1] * S[2];
      const Sinv = [S[3] / detS, -S[1] / detS, -S[2] / detS, S[0] / detS];
      const Kmat = [
        pPrior[0] * Sinv[0] + pPrior[1] * Sinv[2],
        pPrior[0] * Sinv[1] + pPrior[1] * Sinv[3],
        pPrior[2] * Sinv[0] + pPrior[3] * Sinv[2],
        pPrior[2] * Sinv[1] + pPrior[3] * Sinv[3],
      ];
      const xPost = [Kmat[0] * measPos[0] + Kmat[1] * measPos[1], Kmat[2] * measPos[0] + Kmat[3] * measPos[1]];
      const IK = [1 - Kmat[0], -Kmat[1], -Kmat[2], 1 - Kmat[3]];
      const Ppost = [
        IK[0] * pPrior[0] + IK[1] * pPrior[2],
        IK[0] * pPrior[1] + IK[1] * pPrior[3],
        IK[2] * pPrior[0] + IK[3] * pPrior[2],
        IK[2] * pPrior[1] + IK[3] * pPrior[3],
      ];

      drawCovEllipse(pPrior, 0, 0, "var(--la-svg-blue-fill)", "var(--la-svg-blue)", "5 4");
      drawCovEllipse([rNoise, 0, 0, rNoise], measPos[0], measPos[1], "var(--la-svg-amber-fill)", "var(--la-svg-amber)", "4 4");
      drawCovEllipse(Ppost, xPost[0], xPost[1], "var(--la-svg-mint-fill)", "var(--la-svg-mint)");

      ctx.shape(drawLayer, "circle", { cx: toPx(xPost[0]), cy: toPy(xPost[1]), r: 7, fill: "var(--la-svg-mint)", stroke: "var(--la-svg-panel)", "stroke-width": 2 });
      moveHandle(hMeas, toPx(measPos[0]), toPy(measPos[1]));

      drawMatrixCard(ctx, drawLayer, 444, 34, 174, 118, "Posterior Cov P⁺", [[Ppost[0], Ppost[1]], [Ppost[2], Ppost[3]]], { digits: 2, accent: "var(--la-svg-mint)" });

      ctx.status(`Sensor z fused with prior! Posterior ellipse P⁺ shrinks smaller than BOTH prior P⁻ and sensor R!`, "good");
      addReadout(ctx, [
        ["Posterior x⁺", `(${fmt(xPost[0], 2)}, ${fmt(xPost[1], 2)})`, "var(--la-svg-mint)"],
        ["Trace(P⁻ → P⁺)", `${fmt(pPrior[0] + pPrior[3], 2)} → ${fmt(Ppost[0] + Ppost[3], 2)}`, "var(--la-svg-blue)"],
        ["Sensor Noise R", `${fmt(rNoise, 2)} I`, "var(--la-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "0.2", label: "Sharp GPS (R=0.2)" }, { value: "0.6", label: "Normal (R=0.6)" }, { value: "1.8", label: "Noisy (R=1.8)" }], String(rNoise), (v) => { rNoise = Number(v); ctx.sfx.chime(); render(); }),
    ]);
    render();
  }

  // 8.7 (MS Extra): Challenge Lab: Break Ill-Conditioned Hilbert H_n
  function mountChallengeHilbert(ctx) {
    const svg = ctx.svg("Ill-conditioned Hilbert matrix H_n exploding solution under tiny perturbation unless Ridge-regularized", "0 0 640 400");
    ctx.stage.append(svg);

    let n = 4;
    let deltaB = 0.01;
    let ridge = 0.0;

    function solveLinear(A, b) {
      const m = A.length;
      const M = A.map((row, i) => [...row, b[i]]);
      for (let i = 0; i < m; i++) {
        let piv = i;
        for (let r = i + 1; r < m; r++) if (Math.abs(M[r][i]) > Math.abs(M[piv][i])) piv = r;
        [M[i], M[piv]] = [M[piv], M[i]];
        const div = M[i][i] || 1e-12;
        for (let c = i; c <= m; c++) M[i][c] /= div;
        for (let r = 0; r < m; r++) {
          if (r !== i) {
            const f = M[r][i];
            for (let c = i; c <= m; c++) M[r][c] -= f * M[i][c];
          }
        }
      }
      return M.map((row) => row[m]);
    }

    const kappas = { 2: 19.3, 3: 524, 4: 15514, 5: 476607 };
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      drawLayer.replaceChildren();
      const H = Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (__, j) => 1 / (i + j + 1) + (i === j ? ridge : 0)),
      );
      // True x = [1, 1, ..., 1] => b = H_clean * 1
      const bTrue = Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (__, j) => 1 / (i + j + 1)).reduce((s, v) => s + v, 0),
      );
      const bPert = bTrue.map((v, i) => v + (i % 2 === 0 ? deltaB : -deltaB));
      const xSolved = solveLinear(H, bPert);
      const relErr = Math.hypot(...xSolved.map((v) => v - 1)) / Math.sqrt(n);

      ctx.shape(drawLayer, "rect", { x: 28, y: 42, width: 282, height: 284, rx: 16, class: "la-svg-panel", "stroke-width": 1.5 });
      placeLabel(ctx, drawLayer, 169, 68, `Hilbert Matrix H_${n} (+ λ=${ridge}I)`, "var(--la-svg-blue)", "middle", 13);

      const cell = Math.floor(206 / n), gap = 4;
      const sx = 169 - (n * (cell + gap) - gap) / 2, sy = 88;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          ctx.shape(drawLayer, "rect", { x: sx + j * (cell + gap), y: sy + i * (cell + gap), width: cell, height: cell, rx: 6, fill: i === j && ridge > 0 ? "var(--la-svg-mint-fill)" : "var(--la-svg-blue-fill)" });
          ctx.shape(drawLayer, "text", { x: sx + j * (cell + gap) + cell * 0.5, y: sy + i * (cell + gap) + cell * 0.5 + 4, "text-anchor": "middle", "font-size": n >= 5 ? 10.5 : 12, "font-weight": 800, fill: "var(--la-svg-ink)" }, fmt(H[i][j], 2));
        }
      }

      // Right: Bar comparison of solved x vs true x = 1
      ctx.shape(drawLayer, "rect", { x: 326, y: 42, width: 286, height: 284, rx: 16, class: "la-svg-panel", "stroke-width": 1.5 });
      placeLabel(ctx, drawLayer, 469, 68, `Solved x (True xᵢ = 1.00)`, "var(--la-svg-ink)", "middle", 13);

      const midY = 200;
      ctx.shape(drawLayer, "line", { x1: 344, y1: midY, x2: 594, y2: midY, stroke: "var(--la-svg-grid)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "line", { x1: 344, y1: midY - 26, x2: 594, y2: midY - 26, stroke: "var(--la-svg-mint)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      const bw = Math.floor(210 / n);
      xSolved.forEach((val, i) => {
        const bx = 360 + i * (bw + 6);
        const h = clamp(val * 26, -104, 104);
        ctx.shape(drawLayer, "rect", {
          x: bx,
          y: h >= 0 ? midY - h : midY,
          width: bw - 4,
          height: Math.max(4, Math.abs(h)),
          rx: 6,
          fill: Math.abs(val - 1) > 0.5 ? "var(--la-svg-coral)" : "var(--la-svg-mint)",
        });
        placeLabel(ctx, drawLayer, bx + bw * 0.5 - 2, midY + (h >= 0 ? 18 : -10), fmt(val, 1), "var(--la-svg-ink)", "middle", 10.5);
      });

      const broken = relErr > 0.5;
      ctx.status(
        broken
          ? `Hilbert H_${n} exploded! κ=${kappas[n]} turned Δb=${deltaB} into ${fmt(relErr * 100, 0)}% error! Add Ridge λ!`
          : `Tamed! Ridge λ=${ridge} stabilizes Hilbert H_${n} (error=${fmt(relErr, 2)})!`,
        broken ? "warn" : "good",
      );
      addReadout(ctx, [
        [`κ(H_${n})`, String(kappas[n]), broken ? "var(--la-svg-coral)" : "var(--la-svg-mint)"],
        ["Noise Δb", `±${deltaB}`],
        ["Rel Error ‖Δx‖", fmt(relErr, 2), broken ? "var(--la-svg-coral)" : "var(--la-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "2", label: "H₂" }, { value: "3", label: "H₃" }, { value: "4", label: "H₄" }, { value: "5", label: "H₅ (κ=476k!)" }], String(n), (v) => { n = Number(v); ctx.sfx.whoosh(); render(); }),
      ctx.chipGroup([{ value: "0", label: "λ=0 (Raw)" }, { value: "0.01", label: "λ=0.01" }, { value: "0.1", label: "λ=0.1 Ridge" }], String(ridge), (v) => { ridge = Number(v); ctx.sfx.win(); render(); }),
    ]);
    render();
  }

  // 8.8 (MS Extra): Netflix Matrix Completion
  function mountRecommendationCompletion(ctx) {
    const svg = ctx.svg("Low-rank matrix completion predicting missing user movie ratings via UV^T", "0 0 640 400");
    ctx.stage.append(svg);

    // True rank-1/2 ratings: Action vs Comedy lovers
    const trueR = [
      [5, 5, 1, 1],
      [4, 4, 1, 1],
      [1, 1, 5, 5],
      [1, 1, 4, 4],
    ];
    let mask = [
      [1, 1, 1, 0],
      [1, 0, 1, 1],
      [1, 1, 0, 1],
      [0, 1, 1, 1],
    ];
    let alsSteps = 0;
    let pred = trueR.map((r, i) => r.map((v, j) => (mask[i][j] ? v : 2.5)));

    function runAls(steps = 1) {
      let U = [[2, 0.5], [1.8, 0.4], [0.4, 2.0], [0.3, 1.8]];
      let V = [[2, 0.4], [2, 0.4], [0.4, 2.0], [0.4, 2.0]];
      const total = alsSteps + steps;
      for (let it = 0; it < total * 6; it++) {
        // Simple gradient step on observed entries
        for (let i = 0; i < 4; i++) {
          for (let j = 0; j < 4; j++) {
            if (!mask[i][j]) continue;
            const dot = U[i][0] * V[j][0] + U[i][1] * V[j][1];
            const err = trueR[i][j] - dot;
            for (let k = 0; k < 2; k++) {
              const uk = U[i][k], vk = V[j][k];
              U[i][k] += 0.04 * err * vk;
              V[j][k] += 0.04 * err * uk;
            }
          }
        }
      }
      alsSteps = total;
      pred = Array.from({ length: 4 }, (_, i) =>
        Array.from({ length: 4 }, (__, j) => clamp(U[i][0] * V[j][0] + U[i][1] * V[j][1], 1, 5)),
      );
      ctx.sfx.chime();
      render();
    }

    const drawLayer = ctx.shape(svg, "g", {});

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 46, y: 42, width: 548, height: 296, rx: 16, class: "la-svg-panel", "stroke-width": 1.5 });
      placeLabel(ctx, drawLayer, 320, 68, "User × Movie Matrix (Tap any tile to mask/unmask ? ratings!)", "var(--la-svg-ink)", "middle", 13);

      const cell = 54, gap = 8, sx = 178, sy = 88;
      let missingErr = 0, missCnt = 0;
      for (let i = 0; i < 4; i++) {
        placeLabel(ctx, drawLayer, sx - 16, sy + i * (cell + gap) + cell * 0.5 + 4, `User ${i + 1}`, "var(--la-svg-muted)", "end", 12);
        for (let j = 0; j < 4; j++) {
          const obs = mask[i][j];
          const val = obs ? trueR[i][j] : pred[i][j];
          if (!obs) {
            missingErr += Math.abs(val - trueR[i][j]);
            missCnt++;
          }
          const x = sx + j * (cell + gap), y = sy + i * (cell + gap);
          const g = ctx.shape(drawLayer, "g", { class: "la-clickable", role: "button", tabindex: 0, "aria-label": `Toggle rating User ${i + 1} Movie ${j + 1}` });
          ctx.shape(g, "rect", {
            x,
            y,
            width: cell,
            height: cell,
            rx: 10,
            fill: obs ? "var(--la-svg-blue-fill)" : "var(--la-svg-mint-fill)",
            stroke: obs ? "var(--la-svg-blue)" : "var(--la-svg-mint)",
            "stroke-width": obs ? 1.5 : 2.5,
            "stroke-dasharray": obs ? "" : "5 3",
          });
          ctx.shape(g, "text", {
            x: x + cell * 0.5,
            y: y + cell * 0.5 + 5,
            "text-anchor": "middle",
            "font-size": 14,
            "font-weight": 900,
            fill: obs ? "var(--la-svg-ink)" : "var(--la-svg-mint)",
            "pointer-events": "none",
          }, obs ? `${val}★` : alsSteps === 0 ? "?" : `${fmt(val, 1)}★`);
          g.addEventListener("click", () => { mask[i][j] = mask[i][j] ? 0 : 1; ctx.sfx.pop(); render(); });
        }
      }

      const mae = missCnt ? missingErr / missCnt : 0;
      ctx.status(alsSteps === 0 ? "Tap 'Complete UVᵀ' to predict all missing '?' stars!" : `Rank-2 UVᵀ predicts missing ratings with MAE = ${fmt(mae, 2)}★!`, mae < 0.5 && alsSteps > 0 ? "good" : "");
      addReadout(ctx, [
        ["ALS Iterations", String(alsSteps), "var(--la-svg-mint)"],
        ["Missing Entries", String(missCnt), "var(--la-svg-blue)"],
        ["Prediction MAE", alsSteps === 0 ? "—" : `${fmt(mae, 2)}★`, "var(--la-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Complete UVᵀ (+5 steps)", () => runAls(5), { primary: true }),
      ctx.btn("↺ Reset Mask", () => {
        mask = [[1, 1, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 1, 1]];
        alsSteps = 0;
        pred = trueR.map((r, i) => r.map((v, j) => (mask[i][j] ? v : 2.5)));
        ctx.sfx.pop();
        render();
      }),
    ]);
    render();
  }

  // 8.9 (PhD Extra): Robotics Jacobian Nullspace Control
  function mountRoboticsJacobianNullspace(ctx) {
    const svg = ctx.svg("Redundant 3-link robot arm using Jacobian nullspace (I - J+ J) z to move elbow while hand stays locked", "0 0 640 400");
    ctx.stage.append(svg);

    // 3-link planar arm: L1 = 105, L2 = 95, L3 = 75
    const L1 = 105, L2 = 95, L3 = 75;
    const base = { x: 185, y: 270 };
    let q = [-0.65, 0.85, 0.55]; // joint angles

    function fk(angles) {
      const a1 = angles[0], a2 = a1 + angles[1], a3 = a2 + angles[2];
      const p1 = { x: base.x + L1 * Math.cos(a1), y: base.y + L1 * Math.sin(a1) };
      const p2 = { x: p1.x + L2 * Math.cos(a2), y: p1.y + L2 * Math.sin(a2) };
      const p3 = { x: p2.x + L3 * Math.cos(a3), y: p2.y + L3 * Math.sin(a3) };
      return { p1, p2, p3, a1, a2, a3 };
    }

    function jacobian(angles) {
      const a1 = angles[0], a2 = a1 + angles[1], a3 = a2 + angles[2];
      const j11 = -L1 * Math.sin(a1) - L2 * Math.sin(a2) - L3 * Math.sin(a3);
      const j12 = -L2 * Math.sin(a2) - L3 * Math.sin(a3);
      const j13 = -L3 * Math.sin(a3);
      const j21 = L1 * Math.cos(a1) + L2 * Math.cos(a2) + L3 * Math.cos(a3);
      const j22 = L2 * Math.cos(a2) + L3 * Math.cos(a3);
      const j23 = L3 * Math.cos(a3);
      return [[j11, j12, j13], [j21, j22, j23]];
    }

    // Nullspace vector n in R^3 satisfying J * n = 0 (cross product of rows of J!)
    function nullspaceVec(J) {
      const r1 = J[0], r2 = J[1];
      const nx = r1[1] * r2[2] - r1[2] * r2[1];
      const ny = r1[2] * r2[0] - r1[0] * r2[2];
      const nz = r1[0] * r2[1] - r1[1] * r2[0];
      const mag = Math.hypot(nx, ny, nz) || 1;
      return [nx / mag, ny / mag, nz / mag];
    }

    function nudgeNullspace(dir) {
      const target = fk(q).p3;
      for (let sub = 0; sub < 6; sub++) {
        const J = jacobian(q);
        const nVec = nullspaceVec(J);
        const step = dir * 0.04;
        q = [q[0] + step * nVec[0], q[1] + step * nVec[1], q[2] + step * nVec[2]];
        // Re-project small drift back onto exact target using J^T * err
        const cur = fk(q).p3;
        const ex = target.x - cur.x, ey = target.y - cur.y;
        const J2 = jacobian(q);
        const norm2 = J2[0][0] ** 2 + J2[0][1] ** 2 + J2[0][2] ** 2 + J2[1][0] ** 2 + J2[1][1] ** 2 + J2[1][2] ** 2 || 1;
        q[0] += ((J2[0][0] * ex + J2[1][0] * ey) / norm2) * 1.4;
        q[1] += ((J2[0][1] * ex + J2[1][1] * ey) / norm2) * 1.4;
        q[2] += ((J2[0][2] * ex + J2[1][2] * ey) / norm2) * 1.4;
      }
      ctx.sfx.whoosh();
      render();
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const initHand = fk(q).p3;
    const hHand = ctx.handle(handleLayer, initHand.x, initHand.y, {
      color: "var(--la-svg-mint)",
      r: 13,
      hitR: 26,
      label: "✦",
      pulse: true,
      attrs: { "aria-label": "Drag robot hand end-effector target" },
      onDrag: {
        onMove: (px, py) => {
          const tx = clamp(px, 120, 440), ty = clamp(py, 60, 320);
          for (let it = 0; it < 6; it++) {
            const cur = fk(q).p3;
            const ex = tx - cur.x, ey = ty - cur.y;
            const J = jacobian(q);
            const norm2 = J[0][0] ** 2 + J[0][1] ** 2 + J[0][2] ** 2 + J[1][0] ** 2 + J[1][1] ** 2 + J[1][2] ** 2 || 1;
            q[0] += ((J[0][0] * ex + J[1][0] * ey) / norm2) * 0.9;
            q[1] += ((J[0][1] * ex + J[1][1] * ey) / norm2) * 0.9;
            q[2] += ((J[0][2] * ex + J[1][2] * ey) / norm2) * 0.9;
          }
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const { p1, p2, p3 } = fk(q);

      // Base & links
      ctx.shape(drawLayer, "rect", { x: base.x - 24, y: base.y, width: 48, height: 18, rx: 6, fill: "var(--la-svg-ink)" });
      ctx.shape(drawLayer, "line", { x1: base.x, y1: base.y, x2: p1.x, y2: p1.y, stroke: "var(--la-svg-blue)", "stroke-width": 11, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, stroke: "var(--la-svg-amber)", "stroke-width": 9, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: p2.x, y1: p2.y, x2: p3.x, y2: p3.y, stroke: "var(--la-svg-violet)", "stroke-width": 7, "stroke-linecap": "round" });

      ctx.shape(drawLayer, "circle", { cx: p1.x, cy: p1.y, r: 7, fill: "var(--la-svg-panel)", stroke: "var(--la-svg-blue)", "stroke-width": 3 });
      ctx.shape(drawLayer, "circle", { cx: p2.x, cy: p2.y, r: 7, fill: "var(--la-svg-panel)", stroke: "var(--la-svg-amber)", "stroke-width": 3 });
      moveHandle(hHand, p3.x, p3.y);

      const J = jacobian(q);
      const nVec = nullspaceVec(J);
      drawMatrixCard(ctx, drawLayer, 444, 34, 174, 118, "Nullspace n ∈ N(J)", [[nVec[0], nVec[1]], [nVec[2], "J·n=0"]], { digits: 2, accent: "var(--la-svg-violet)" });

      ctx.status(`3 joints, 2D target ⇒ 1D Nullspace! Tap Elbow ± to swing elbow while hand stays pinned!`, "good");
      addReadout(ctx, [
        ["Hand Pos (x, y)", `(${Math.round(p3.x)}, ${Math.round(p3.y)})`, "var(--la-svg-mint)"],
        ["Joints q (rad)", `${fmt(q[0], 2)}, ${fmt(q[1], 2)}, ${fmt(q[2], 2)}`, "var(--la-svg-blue)"],
        ["Nullity(J)", "3 − 2 = 1D!", "var(--la-svg-violet)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("◀ Nullspace Elbow −", () => nudgeNullspace(-1), { className: "la-btn-violet" }),
      ctx.btn("Nullspace Elbow + ▶", () => nudgeNullspace(1), { primary: true }),
      ctx.btn("↺ Reset Arm", () => { q = [-0.65, 0.85, 0.55]; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  const chapters = [
    {
      id: "markov-pagerank",
      tier: "phd",
      isExtra: true,
      icon: "🕸️",
      title: "Google PageRank Surfer",
      prompt: "Step P·v or tap any node — watch probability settle to the stationary PageRank eigenvector π!",
      speech: {
        en: "Click Step P·v to watch surfers hop between nodes until the rank shares stop changing!",
        fr: "Clique sur Étape P·v pour voir la distribution converger vers le vecteur propre stationnaire de PageRank !",
        zh: "不断点击矩阵步进，马尔可夫链的状态分布会自动收敛到不动点主特征向量！",
        yue: "不斷點擊矩陣步進，馬可夫鏈嘅分佈會自動收斂到不動點特徵向量！",
      },
      biggerIdea: {
        summary: "For an irreducible aperiodic Markov matrix P, repeated power iteration vₖ₊₁ = P vₖ converges to the unique λ = 1 stationary eigenvector π regardless of starting node!",
        formula: "P π = π   (λ₁ = 1)",
        note: "Tap node A, B, or C to restart from 100% mass on any node and watch it settle to the same stationary distribution!",
      },
      mount: (ctx) => mountMarkovPageRank(wrapCtx(ctx)),
    },
    {
      id: "jpeg-eigenface-svd",
      tier: "3-6",
      isExtra: true,
      icon: "🖼️",
      title: "Picture Blocks & SVD Compression",
      prompt: "Tap tiles on the left picture to draw, then pick 1, 2, 4, or 8 SVD layers to rebuild it!",
      speech: {
        en: "Draw pixels on the picture and watch just a few singular value layers rebuild almost the whole painting!",
        fr: "Dessine sur l'image et regarde quelques couches SVD reconstruire presque tout le tableau !",
        zh: "点一点左边的像素画图，只用一两个奇异值图层就能把整幅画拼出来！",
        yue: "撳一下左邊啲像素畫圖，只用一兩個奇異值圖層就可以砌返成幅畫出嚟！",
      },
      biggerIdea: {
        summary: "Every grid picture is made of bright and dark squares. Instead of saving every single tile, we can stack just one or two big pattern layers to paint almost the whole picture clearly!",
        formula: "Picture ≈ Σ_{i=1}^k σᵢ uᵢ vᵢᵀ",
        note: "Mathematically, Singular Value Decomposition (SVD) packs the strongest shapes—like eigenfaces or JPEG image blocks—into the first few singular layers; keeping 2 of 8 layers preserves over 85% of the visual energy!",
      },
      mount: (ctx) => mountJpegEigenfaceSvd(wrapCtx(ctx)),
    },
    {
      id: "truss-stiffness-kuf",
      tier: "7-12",
      isExtra: true,
      icon: "🌉",
      title: "Truss Stiffness Ku = f",
      prompt: "Pull down on the bridge joint f and swap wood, steel, or titanium to watch Ku = f compute joint sag!",
      speech: {
        en: "Pull the bridge joint and switch materials to see how the stiffness matrix K relates force to displacement!",
        fr: "Tire sur le nœud du pont et change de matériau pour voir la matrice de rigidité K relier force et flèche !",
        zh: "拉动桥梁节点施加载荷 f，切换材料刚度矩阵 K，实时求解结构位移 Ku = f！",
        yue: "拉動橋樑節點施力 f，切換材料剛度矩陣 K，即時解出結構位移 Ku = f！",
      },
      biggerIdea: {
        summary: "Structural finite-element engineers model bridges with a symmetric positive definite stiffness matrix K: solving Ku = f predicts exact joint movement under any load f!",
        formula: "K u = f   ⇒   u = K⁻¹ f",
        note: "Doubling bar stiffness k halves displacement u—linear elasticity in action!",
      },
      mount: (ctx) => mountTrussStiffness(wrapCtx(ctx)),
    },
    {
      id: "quantum-unitary-gates",
      tier: "hs",
      isExtra: true,
      icon: "⚛️",
      title: "Quantum Unitary Gates",
      prompt: "Apply Hadamard H, Pauli-X, and Pauli-Z 2×2 unitary gates — probability α² + β² always stays 1.000!",
      speech: {
        en: "Apply quantum logic gates to rotate and flip a qubit while keeping total measurement probability equal to one!",
        fr: "Applique des portes quantiques unitaires X, Z et H tout en gardant la probabilité totale égale à un !",
        zh: "点击量子逻辑门 X、Z、H 旋转量子比特态矢量，总测量概率永远守恒为一！",
        yue: "撳量子邏輯門 X、Z、H 旋轉量子位元態矢量，總測量機率永遠守恒等於一！",
      },
      biggerIdea: {
        summary: "Every single-qubit quantum gate is a 2×2 unitary matrix U†U = I that spins state |ψ⟩ = α|0⟩ + β|1⟩ without ever losing probability norm!",
        formula: "H = (1/√2)[[1, 1], [1, −1]],   |α|² + |β|² = 1",
        note: "Applying Hadamard H twice returns any qubit right back to where it started: H² = I!",
      },
      mount: (ctx) => mountQuantumUnitaryGates(wrapCtx(ctx)),
    },
    {
      id: "gnn-message-passing-axw",
      tier: "ug",
      isExtra: true,
      icon: "🧠",
      title: "Graph Neural Net ÂXW",
      prompt: "Tap any node to spike its signal, then step ÂXW layers to watch features diffuse across neighbors!",
      speech: {
        en: "Spike a node feature and step graph neural message passing to watch information flow across connected edges!",
        fr: "Injecte un signal sur un nœud et avance les couches de réseau de neurones sur graphe ÂXW !",
        zh: "点击图节点注入特征脉冲，逐步运行图神经网络消息传递 ÂXW，观察特征如何在邻居间扩散！",
        yue: "撳圖節點注入特徵脈衝，逐步運行圖神經網絡訊息傳遞 ÂXW，觀察特徵點樣喺鄰居之間擴散！",
      },
      biggerIdea: {
        summary: "Graph Neural Networks multiply the normalized adjacency matrix Â with feature matrix X and weight matrix W—aggregating each node's neighborhood in a single matrix product!",
        formula: "H^{(l+1)} = σ( D̃^{-1/2} Ã D̃^{-1/2} H^{(l)} W )",
        note: "Too many message-passing layers over-smooth all nodes toward the same stationary graph eigenvector!",
      },
      mount: (ctx) => mountGnnMessagePassing(wrapCtx(ctx)),
    },
    {
      id: "kalman-covariance-update",
      tier: "ug",
      isExtra: true,
      icon: "🛰️",
      title: "Kalman Covariance Update",
      prompt: "Drag GPS measurement z and compare noisy vs sharp sensors — posterior ellipse P⁺ shrinks tighter than both!",
      speech: {
        en: "Drag the radar sensor measurement and watch the Kalman gain shrink uncertainty covariance!",
        fr: "Déplace la mesure capteur z et observe le gain de Kalman réduire l'ellipse d'incertitude a posteriori !",
        zh: "拖动传感器观测点 z 并切换噪声大小，卡尔曼增益矩阵 K 让融合后的不确定椭圆比先验和观测都更小！",
        yue: "拖動感應器觀測點 z 並切換噪聲大細，卡爾曼增益矩陣 K 令融合後嘅不確定橢圓比先驗同觀測都更細！",
      },
      biggerIdea: {
        summary: "The Kalman filter fuses Gaussian prior covariance P⁻ and sensor noise R via gain K = P⁻(P⁻+R)⁻¹, yielding a strictly tighter posterior covariance P⁺ = (I−K)P⁻.",
        formula: "K = P⁻ (P⁻ + R)⁻¹,   P⁺ = (I − K) P⁻",
        note: "Used in spacecraft navigation, autopilot EKF, and SLAM localization worldwide!",
      },
      mount: (ctx) => mountKalmanCovariance(wrapCtx(ctx)),
    },
    {
      id: "challenge-hilbert-conditioning",
      tier: "ms",
      isExtra: true,
      icon: "🏆",
      title: "Challenge: Break Hilbert Hₙ",
      prompt: "Watch κ(H₅)=476,607 explode a 0.01 perturbation into wild spikes — then tame it with Ridge λ!",
      speech: {
        en: "Try solving the notorious ill-conditioned Hilbert matrix and tame exploding errors using Ridge regularization!",
        fr: "Observe la matrice de Hilbert mal conditionnée exploser sous un bruit infime puis stabilise-la par régularisation Ridge !",
        zh: "挑战病态希尔伯特矩阵 Hn：微小的 0.01 扰动就能让解炸飞，试试用岭回归正则化驯服它！",
        yue: "挑戰病態希爾伯特矩陣 Hn：微小 0.01 擾動就令解爆飛，試下用嶺回歸正則化馴服佢！",
      },
      biggerIdea: {
        summary: "Hilbert matrices H_{ij} = 1/(i+j−1) have exponentially decaying singular values, so κ(H₅) > 476,000! Tiny noise Δb gets amplified catastrophically unless stabilized by Ridge λI.",
        formula: "‖Δx‖ / ‖x‖ ≤ κ(A) ‖Δb‖ / ‖b‖,   (H + λI) x = b",
        note: "Never invert ill-conditioned Vandermonde or Hilbert matrices blindly—regularize or use orthogonal polynomials!",
      },
      mount: (ctx) => mountChallengeHilbert(wrapCtx(ctx)),
    },
    {
      id: "recommendation-matrix-completion",
      tier: "ms",
      isExtra: true,
      icon: "🎬",
      title: "Netflix Matrix Completion",
      prompt: "Tap tiles to hide '?' movie ratings, then run low-rank UVᵀ completion to predict missing stars!",
      speech: {
        en: "Hide movie ratings in the table and run low-rank matrix completion to predict every missing star!",
        fr: "Masque des notes de films et lance la complétion matricielle de rang faible UVᵀ pour prédire les étoiles manquantes !",
        zh: "点击隐藏表格里的电影评分，运行低秩矩阵补全 UVᵀ 精准预测缺失的星级！",
        yue: "撳一下隱藏表格入面嘅電影評分，運行低秩矩陣補全 UVᵀ 精準預測漏咗嘅星級！",
      },
      biggerIdea: {
        summary: "Real user-preference tables are approximately low-rank because tastes cluster into a handful of latent genres. Factoring R ≈ U Vᵀ predicts unseen entries accurately!",
        formula: "min_{U, V} Σ_{(i,j)∈Ω} (R_{ij} − uᵢᵀ vⱼ)²",
        note: "Low-rank matrix completion famously powered the million-dollar Netflix Prize!",
      },
      mount: (ctx) => mountRecommendationCompletion(wrapCtx(ctx)),
    },
    {
      id: "robotics-jacobian-nullspace",
      tier: "phd",
      isExtra: true,
      icon: "🦾",
      title: "Robotics Jacobian Nullspace",
      prompt: "Drag the robot hand target ✦, then tap Nullspace Elbow ± to swing joints while the hand stays pinned!",
      speech: {
        en: "Drag the three-link robot hand and swing its elbow inside the Jacobian nullspace without moving the hand!",
        fr: "Déplace la main du robot à trois segments et fais pivoter le coude dans le noyau du jacobien sans bouger la main !",
        zh: "拖动三连杆机械臂末端，然后点击零空间手肘按钮：手肘自由摆动避障，而夹爪位置纹丝不动！",
        yue: "拖動三連桿機械臂末端，再撳零空間手肘掣：手肘自由擺動避障，但夾爪位置一動不動！",
      },
      biggerIdea: {
        summary: "A 3-DOF arm reaching a 2D target has a 2×3 Jacobian J with a 1D nullspace N(J). Adding nullspace velocity (I − J⁺J)z lets the robot avoid obstacles without moving its hand!",
        formula: "q̇ = J⁺ ẋ + (I − J⁺ J) z",
        note: "Nullspace projection is standard in humanoid balance, surgical robotics, and obstacle avoidance.",
      },
      mount: (ctx) => mountRoboticsJacobianNullspace(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("linear_algebra", "u8-extra-applications", chapters);
  }
})();
