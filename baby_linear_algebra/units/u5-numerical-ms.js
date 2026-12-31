/* Unit 5 (Master's): Numerical Stability, Householder QR, Krylov, Lanczos, Perron-Frobenius, Cholesky, Eckart-Young, Kronecker & PCA (8 chapters). */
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

  // 5.1 (Preserved): Householder Mirror, QR & Conditioning κ(A)
  function mountQrHouseholder(ctx) {
    const svg = ctx.svg("Householder reflection hyperplane zeroing subdiagonal entry for QR factorization and conditioning", "0 0 640 400");
    ctx.stage.append(svg);

    let x = [1.5, 1.4];
    const yCol = [0.7, 1.7];
    let targetSign = 1;
    let autoMirror = true;
    let mirrorLineAng = Math.PI / 4;
    let showV = true;

    const ox = 208, oy = 204, sc = 56;
    const toPx = (vx) => ox + vx * sc;
    const toPy = (vy) => oy - vy * sc;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function clampX(nx, ny) {
      let cx = clamp(Math.round(nx * 10) / 10, -2.0, 2.0);
      let cy = clamp(Math.round(ny * 10) / 10, -1.8, 1.8);
      const len = Math.hypot(cx, cy);
      if (len < 0.4) {
        const ang = len > 1e-6 ? Math.atan2(cy, cx) : Math.PI / 4;
        cx = Math.round(0.4 * Math.cos(ang) * 10) / 10;
        cy = Math.round(0.4 * Math.sin(ang) * 10) / 10;
        if (Math.hypot(cx, cy) < 0.4) cx = cx >= 0 ? 0.4 : -0.4;
      }
      return [cx, cy];
    }

    const xHandle = ctx.handle(handleLayer, toPx(x[0]), toPy(x[1]), {
      color: "var(--la-svg-blue)",
      r: 13,
      hitR: 26,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag input vector x" },
      onDrag: {
        onMove: (px, py) => {
          x = clampX((px - ox) / sc, (oy - py) / sc);
          ctx.sfx.tone(240 + Math.hypot(x[0], x[1]) * 65, 0.05);
          render();
        },
      },
    });

    const mHandle = ctx.handle(handleLayer, ox + 100, oy - 60, {
      color: "var(--la-svg-violet)",
      r: 11,
      hitR: 24,
      label: "m",
      attrs: { "aria-label": "Drag reflection mirror hyperplane" },
      onDrag: {
        onMove: (px, py) => {
          autoMirror = false;
          mirrorLineAng = Math.atan2(oy - py, px - ox);
          ctx.sfx.tone(330, 0.04);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const normX = Math.max(0.4, Math.hypot(x[0], x[1]));
      const target = [targetSign * normX, 0];

      let v = [x[0] - target[0], x[1] - target[1]];
      let u = [0, 0];
      let vNorm = Math.hypot(v[0], v[1]);
      let H = [[1, 0], [0, 1]];

      if (autoMirror) {
        if (vNorm >= 1e-6) {
          u = [v[0] / vNorm, v[1] / vNorm];
          H = [[1 - 2 * u[0] * u[0], -2 * u[0] * u[1]], [-2 * u[0] * u[1], 1 - 2 * u[1] * u[1]]];
          mirrorLineAng = Math.atan2(u[0], -u[1]);
        } else {
          u = [0, 1];
          mirrorLineAng = 0;
        }
      } else {
        u = [-Math.sin(mirrorLineAng), Math.cos(mirrorLineAng)];
        H = [[1 - 2 * u[0] * u[0], -2 * u[0] * u[1]], [-2 * u[0] * u[1], 1 - 2 * u[1] * u[1]]];
        v = [u[0], u[1]];
        vNorm = 1;
      }

      const hx = [H[0][0] * x[0] + H[0][1] * x[1], H[1][0] * x[0] + H[1][1] * x[1]];
      const hy = [H[0][0] * yCol[0] + H[0][1] * yCol[1], H[1][0] * yCol[0] + H[1][1] * yCol[1]];
      const zeroed = Math.abs(hx[1]) < 0.03;

      // Condition number κ([x yCol]) via 2x2 SVD
      const M = [x[0], yCol[0], x[1], yCol[1]];
      const a = M[0] * M[0] + M[2] * M[2], b = M[0] * M[1] + M[2] * M[3], d = M[1] * M[1] + M[3] * M[3];
      const tr = a + d, dt = a * d - b * b;
      const disc = Math.sqrt(Math.max(0, tr * tr - 4 * dt));
      const s1 = Math.sqrt(Math.max(1e-8, 0.5 * (tr + disc)));
      const s2 = Math.sqrt(Math.max(1e-8, 0.5 * (tr - disc)));
      const kappa = clamp(s1 / Math.max(1e-4, s2), 1, 999);

      ctx.shape(plotLayer, "rect", { x: 26, y: 26, width: 368, height: 348, rx: 18, class: "la-svg-panel", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "line", { x1: 44, y1: oy, x2: 376, y2: oy, stroke: "var(--la-svg-grid)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 360, stroke: "var(--la-svg-grid)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "circle", { cx: ox, cy: oy, r: Math.min(156, normX * sc), fill: "none", stroke: "var(--la-svg-grid)", "stroke-width": 1.8, "stroke-dasharray": "5 5" });

      const mRad = 2.55;
      const mx = Math.cos(mirrorLineAng) * mRad;
      const my = Math.sin(mirrorLineAng) * mRad;
      ctx.shape(plotLayer, "line", {
        x1: clamp(toPx(-mx), 42, 378),
        y1: clamp(toPy(-my), 40, 360),
        x2: clamp(toPx(mx), 42, 378),
        y2: clamp(toPy(my), 40, 360),
        stroke: "var(--la-svg-violet)",
        "stroke-width": 4,
        "stroke-dasharray": "8 5",
      });

      ctx.shape(plotLayer, "circle", { cx: toPx(target[0]), cy: toPy(0), r: 6.5, fill: "none", stroke: "var(--la-svg-mint)", "stroke-width": 2.5 });

      if (showV && vNorm >= 1e-6 && autoMirror) {
        ctx.shape(plotLayer, "line", {
          x1: toPx(target[0]),
          y1: toPy(target[1]),
          x2: toPx(x[0]),
          y2: toPy(x[1]),
          stroke: "var(--la-svg-amber)",
          "stroke-width": 2.5,
          "stroke-dasharray": "5 4",
        });
      }
      ctx.shape(plotLayer, "line", { x1: toPx(x[0]), y1: toPy(x[1]), x2: toPx(hx[0]), y2: toPy(hx[1]), stroke: "var(--la-svg-muted)", "stroke-width": 1.8, "stroke-dasharray": "3 3" });

      drawArrow(ctx, plotLayer, ox, oy, toPx(x[0]), toPy(x[1]), "var(--la-svg-blue)", { width: 4.5 });
      drawArrow(ctx, plotLayer, ox, oy, toPx(hx[0]), toPy(hx[1]), "var(--la-svg-mint)", { width: 5 });

      const hx1Clean = Math.abs(hx[1]) < 1e-6 ? 0 : hx[1];
      placeLabel(ctx, plotLayer, clamp(toPx(hx[0]), 66, 352), clamp(toPy(hx1Clean) + (hx1Clean >= 0 ? 22 : -14), 52, 354), `Hx = (${fmt(hx[0], 1)}, ${fmt(hx1Clean, 1)})`, "var(--la-svg-mint)");

      moveHandle(xHandle, toPx(x[0]), toPy(x[1]));
      moveHandle(mHandle, clamp(toPx(Math.cos(mirrorLineAng) * 1.9), 50, 370), clamp(toPy(Math.sin(mirrorLineAng) * 1.9), 48, 352));

      ctx.shape(plotLayer, "rect", { x: 406, y: 26, width: 208, height: 348, rx: 18, class: "la-svg-panel", "stroke-width": 1.5 });
      placeLabel(ctx, plotLayer, 510, 54, "H = I − 2vvᵀ / ‖v‖²", "var(--la-svg-ink)", "middle", 13.5);

      const hCells = [[H[0][0], 462, 102], [H[0][1], 558, 102], [H[1][0], 462, 150], [H[1][1], 558, 150]];
      for (const [val, cx, cy] of hCells) {
        ctx.shape(plotLayer, "rect", { x: cx - 38, y: cy - 22, width: 76, height: 38, rx: 9, fill: "var(--la-svg-violet-fill)" });
        ctx.shape(plotLayer, "text", { x: cx, y: cy + 3, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--la-svg-ink)" }, fmt(val, 2));
      }

      placeLabel(ctx, plotLayer, 510, 208, "R = H · [ x   y ]", "var(--la-svg-ink)", "middle", 13.5);
      const rCells = [
        [hx[0], 462, 256, "var(--la-svg-mint-fill)", "var(--la-svg-mint-ink)"],
        [hy[0], 558, 256, "var(--la-svg-blue-fill)", "var(--la-svg-ink)"],
        [hx1Clean, 462, 304, zeroed ? "var(--la-svg-mint-fill)" : "var(--la-svg-coral-fill)", zeroed ? "var(--la-svg-mint-ink)" : "var(--la-svg-coral-ink)"],
        [hy[1], 558, 304, "var(--la-svg-blue-fill)", "var(--la-svg-ink)"],
      ];
      for (const [val, cx, cy, bg, fg] of rCells) {
        ctx.shape(plotLayer, "rect", { x: cx - 38, y: cy - 22, width: 76, height: 38, rx: 9, fill: bg });
        ctx.shape(plotLayer, "text", { x: cx, y: cy + 3, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: fg }, fmt(val, 2));
      }

      placeLabel(ctx, plotLayer, 510, 356, zeroed ? `✓ R₂₁=0 · κ(A)=${fmt(kappa, 1)}` : "R₂₁ ≠ 0 (tilt mirror!)", zeroed ? "var(--la-svg-mint)" : "var(--la-svg-coral)", "middle", 12);

      const isZeroV = autoMirror && vNorm < 1e-6;
      ctx.status(
        isZeroV
          ? "‖v‖ = 0: x is on target, so H = I cleanly (no 0/0)!"
          : zeroed
            ? `Mirror maps x to (${fmt(hx[0], 1)}, 0) · κ(A) = ${fmt(kappa, 1)} (Householder stays orthogonal!)`
            : `Free mirror: R₂₁ = ${fmt(hx[1], 2)}. Tap Snap Householder v!`,
        zeroed ? "good" : "warn",
      );

      addReadout(ctx, [
        ["Input x (‖x‖≥0.4)", `(${fmt(x[0], 1)}, ${fmt(x[1], 1)}) · κ=${fmt(kappa, 1)}`, "var(--la-svg-blue)"],
        ["Reflected Hx", `(${fmt(hx[0], 2)}, ${fmt(hx[1], 2)})`, zeroed ? "var(--la-svg-mint)" : "var(--la-svg-coral)"],
        ["Mirror Mode", autoMirror ? (isZeroV ? "H = I (‖v‖=0)" : "Householder v") : "Free Tilt (m)", "var(--la-svg-violet)"],
      ]);
    }

    const signGroup = ctx.chipGroup([{ value: "1", label: "Target +‖x‖e₁" }, { value: "-1", label: "Target −‖x‖e₁" }], String(targetSign), (val) => {
      targetSign = Number(val);
      autoMirror = true;
      ctx.sfx.win();
      render();
    });
    ctrlRow(ctx, [signGroup]);
    ctrlRow(ctx, [
      ctx.btn("Snap Householder v", () => { autoMirror = true; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Toggle v", () => { showV = !showV; ctx.sfx.pop(); render(); }, { className: "la-btn-amber" }),
      ctx.btn("High κ(A) Test", () => { x = [0.7, 1.65]; targetSign = 1; signGroup.setValue("1"); autoMirror = true; ctx.sfx.chime(); render(); }, { className: "la-btn-violet" }),
    ]);

    render();
  }

  // 5.2: Power Iteration & Krylov Subspaces
  function mountPowerKrylovSubspaces(ctx) {
    const svg = ctx.svg("Power iteration trajectory v_k = A^k v_0 converging toward dominant eigenvector", "0 0 640 400");
    ctx.stage.append(svg);

    const A = [1.8, 0.35, 0.35, 0.9]; // Dominant eig ~ 1.92 along ~18 deg
    let v0 = [0.2, 1.0];
    let steps = 1;

    const ox = 260, oy = 210, sc = 96;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hv = ctx.handle(handleLayer, toPx(v0[0]), toPy(v0[1]), {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 25,
      label: "v₀",
      pulse: true,
      attrs: { "aria-label": "Drag initial direction v0 on unit circle" },
      onDrag: {
        onMove: (px, py) => {
          const dx = px - ox, dy = oy - py;
          const n = Math.hypot(dx, dy) || 1;
          v0 = [dx / n, dy / n];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -2, xMax: 3, yMin: -2, yMax: 2 });
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "none", stroke: "var(--la-svg-grid)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      // Dominant eigenline
      const ang1 = 0.5 * Math.atan2(2 * A[1], A[0] - A[3]);
      const dom = [Math.cos(ang1), Math.sin(ang1)];
      ctx.shape(drawLayer, "line", { x1: toPx(-1.8 * dom[0]), y1: toPy(-1.8 * dom[1]), x2: toPx(1.8 * dom[0]), y2: toPy(1.8 * dom[1]), stroke: "var(--la-svg-mint)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });

      // Build power iteration trajectory
      let cur = [v0[0], v0[1]];
      const trail = [cur];
      for (let k = 0; k < steps; k++) {
        const nxt = [A[0] * cur[0] + A[1] * cur[1], A[2] * cur[0] + A[3] * cur[1]];
        const n = Math.hypot(nxt[0], nxt[1]) || 1;
        cur = [nxt[0] / n, nxt[1] / n];
        trail.push(cur);
      }

      trail.forEach((pt, idx) => {
        if (idx > 0) {
          ctx.shape(drawLayer, "line", { x1: toPx(trail[idx - 1][0]), y1: toPy(trail[idx - 1][1]), x2: toPx(pt[0]), y2: toPy(pt[1]), stroke: "var(--la-svg-amber)", "stroke-width": 2, "stroke-dasharray": "4 3" });
        }
        ctx.shape(drawLayer, "circle", { cx: toPx(pt[0]), cy: toPy(pt[1]), r: idx === trail.length - 1 ? 7 : 4.5, fill: idx === trail.length - 1 ? "var(--la-svg-mint)" : "var(--la-svg-amber)" });
      });

      drawArrow(ctx, drawLayer, ox, oy, toPx(v0[0]), toPy(v0[1]), "var(--la-svg-blue)", { width: 3.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(cur[0]), toPy(cur[1]), "var(--la-svg-mint)", { width: 5 });

      moveHandle(hv, toPx(v0[0]), toPy(v0[1]));

      const av = [A[0] * cur[0] + A[1] * cur[1], A[2] * cur[0] + A[3] * cur[1]];
      const rq = cur[0] * av[0] + cur[1] * av[1];
      const res = Math.hypot(av[0] - rq * cur[0], av[1] - rq * cur[1]);

      drawMatrixCard(ctx, drawLayer, 444, 34, 174, 120, `Step k = ${steps}`, [[A[0], A[1]], [A[2], A[3]]], { digits: 2, accent: "var(--la-svg-mint)" });

      ctx.status(res < 0.03 ? `Converged in ${steps} steps! Rayleigh λ ≈ ${fmt(rq, 3)}!` : `Step ${steps}: vₖ moves rapidly toward dominant direction!`, res < 0.03 ? "good" : "");
      addReadout(ctx, [
        ["Iteration k", String(steps), "var(--la-svg-amber)"],
        ["Rayleigh Quotient", fmt(rq, 3), "var(--la-svg-mint)"],
        ["Residual ‖Av−λv‖", fmt(res, 3), res < 0.03 ? "var(--la-svg-mint)" : "var(--la-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Step +1", () => { steps = Math.min(12, steps + 1); ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Step +5", () => { steps = Math.min(12, steps + 5); ctx.sfx.win(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("↺ Reset k=1", () => { steps = 1; v0 = [0.2, 1.0]; ctx.sfx.pop(); render(); }),
    ]);
    render();
  }

  // 5.3: Lanczos Tridiagonalization
  function mountLanczosTridiagonalization(ctx) {
    const svg = ctx.svg("Lanczos tridiagonalization T_k and Ritz eigenvalue convergence across k Krylov steps", "0 0 640 400");
    ctx.stage.append(svg);

    // 4x4 diagonal symmetric matrix with distinct spectrum [0.5, 1.4, 2.5, 3.8]
    const spec = [0.5, 1.4, 2.5, 3.8];
    let kStep = 2;
    let seedIdx = 0;
    const seeds = [
      [0.5, 0.5, 0.5, 0.5],
      [0.2, 0.4, 0.6, 0.66],
      [0.7, 0.5, 0.4, 0.3],
    ];

    function runLanczos(m) {
      const n = 4;
      let qPrev = [0, 0, 0, 0];
      let q = [...seeds[seedIdx]];
      const qn = Math.hypot(...q) || 1;
      q = q.map((v) => v / qn);

      const alphas = [];
      const betas = [];
      for (let j = 0; j < m; j++) {
        const w = q.map((v, i) => spec[i] * v);
        const alpha = w.reduce((s, wi, i) => s + wi * q[i], 0);
        alphas.push(alpha);
        const bPrev = j > 0 ? betas[j - 1] : 0;
        const r = w.map((wi, i) => wi - alpha * q[i] - bPrev * qPrev[i]);
        const beta = Math.hypot(...r);
        if (j < m - 1) betas.push(beta);
        if (beta < 1e-7) break;
        qPrev = q;
        q = r.map((ri) => ri / beta);
      }
      // Compute eigenvalues of small tridiagonal T_m via QR / Jacobi on m x m
      const T = Array.from({ length: m }, (_, i) =>
        Array.from({ length: m }, (_, j) => (i === j ? alphas[i] ?? 0 : Math.abs(i - j) === 1 ? betas[Math.min(i, j)] ?? 0 : 0)),
      );
      // Simple symmetric Jacobi for m <= 4
      const M = T.map((row) => [...row]);
      for (let it = 0; it < 24 && m > 1; it++) {
        for (let p = 0; p < m; p++) {
          for (let qIdx = p + 1; qIdx < m; qIdx++) {
            const apq = M[p][qIdx];
            if (Math.abs(apq) < 1e-8) continue;
            const tau = (M[qIdx][qIdx] - M[p][p]) / (2 * apq);
            const t = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
            const c = 1 / Math.sqrt(1 + t * t), s = t * c;
            const app = M[p][p], aqq = M[qIdx][qIdx];
            M[p][p] = app - t * apq;
            M[qIdx][qIdx] = aqq + t * apq;
            M[p][qIdx] = M[qIdx][p] = 0;
            for (let r = 0; r < m; r++) {
              if (r !== p && r !== qIdx) {
                const arp = M[r][p], arq = M[r][qIdx];
                M[r][p] = M[p][r] = c * arp - s * arq;
                M[r][qIdx] = M[qIdx][r] = s * arp + c * arq;
              }
            }
          }
        }
      }
      const ritz = M.map((row, i) => row[i]).sort((a, b) => a - b);
      return { T, ritz };
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      drawLayer.replaceChildren();
      const { T, ritz } = runLanczos(kStep);

      // Left: Tridiagonal T_k matrix visualization
      ctx.shape(drawLayer, "rect", { x: 24, y: 34, width: 296, height: 242, rx: 16, class: "la-svg-panel", "stroke-width": 1.5 });
      callout(ctx, drawLayer, 172, 58, `Tridiagonal T_${kStep} (0s off-band)`, { color: "var(--la-svg-violet)", stroke: "var(--la-svg-violet)", fontSize: 12 });

      const cell = 44, gap = 6;
      const startX = 172 - (kStep * (cell + gap) - gap) / 2;
      const startY = 86;
      for (let i = 0; i < kStep; i++) {
        for (let j = 0; j < kStep; j++) {
          const isTri = Math.abs(i - j) <= 1;
          const val = T[i]?.[j] ?? 0;
          ctx.shape(drawLayer, "rect", {
            x: startX + j * (cell + gap),
            y: startY + i * (cell + gap),
            width: cell,
            height: cell,
            rx: 8,
            fill: i === j ? "var(--la-svg-mint-fill)" : isTri ? "var(--la-svg-amber-fill)" : "var(--la-svg-grid)",
          });
          ctx.shape(drawLayer, "text", {
            x: startX + j * (cell + gap) + cell * 0.5,
            y: startY + i * (cell + gap) + cell * 0.5 + 5,
            "text-anchor": "middle",
            "font-size": 12.5,
            "font-weight": 800,
            fill: "var(--la-svg-ink)",
          }, isTri ? fmt(val, 2) : "0");
        }
      }

      // Right: Ritz values vs Exact eigenvalues on spectrum bar
      ctx.shape(drawLayer, "rect", { x: 334, y: 34, width: 280, height: 242, rx: 16, class: "la-svg-panel", "stroke-width": 1.5 });
      placeLabel(ctx, drawLayer, 474, 62, "Ritz Values vs Exact Spectrum", "var(--la-svg-ink)", "middle", 13);

      const barX1 = 362, barX2 = 586;
      const toBarX = (v) => barX1 + ((v - 0) / 4.2) * (barX2 - barX1);

      // Exact spectrum row
      placeLabel(ctx, drawLayer, 362, 112, "True λ:", "var(--la-svg-blue)", "start", 12);
      ctx.shape(drawLayer, "line", { x1: barX1, y1: 132, x2: barX2, y2: 132, stroke: "var(--la-svg-grid)", "stroke-width": 3 });
      for (const lam of spec) {
        ctx.shape(drawLayer, "circle", { cx: toBarX(lam), cy: 132, r: 7, fill: "var(--la-svg-blue)" });
      }

      // Ritz estimates row
      placeLabel(ctx, drawLayer, 362, 178, `Ritz θ (k=${kStep}):`, "var(--la-svg-mint)", "start", 12);
      ctx.shape(drawLayer, "line", { x1: barX1, y1: 198, x2: barX2, y2: 198, stroke: "var(--la-svg-grid)", "stroke-width": 3 });
      for (const rz of ritz) {
        ctx.shape(drawLayer, "circle", { cx: toBarX(rz), cy: 198, r: 7, fill: "var(--la-svg-mint)" });
      }

      placeLabel(ctx, drawLayer, 474, 248, kStep === 4 ? "All 4 exact eigenvalues recovered!" : "Extreme λ₁, λ₄ lock in first!", kStep === 4 ? "var(--la-svg-mint)" : "var(--la-svg-amber)", "middle", 12.5);

      ctx.status(`Lanczos step k=${kStep}: compressed 4×4 A into ${kStep}×${kStep} tridiagonal T_${kStep}!`, kStep === 4 ? "good" : "");
      addReadout(ctx, [
        ["Krylov Size k", `${kStep} / 4`, "var(--la-svg-violet)"],
        ["Ritz Estimates", ritz.map((v) => fmt(v, 2)).join(", "), "var(--la-svg-mint)"],
        ["True Spectrum", spec.join(", "), "var(--la-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "1", label: "k = 1" }, { value: "2", label: "k = 2" }, { value: "3", label: "k = 3" }, { value: "4", label: "k = 4" }], String(kStep), (v) => { kStep = Number(v); ctx.sfx.chime(); render(); }),
      ctx.btn("Cycle Seed q₁", () => { seedIdx = (seedIdx + 1) % seeds.length; ctx.sfx.pop(); render(); }, { className: "la-btn-sky" }),
    ]);
    render();
  }

  // 5.4: Perron-Frobenius Positive Matrices
  function mountPerronFrobenius(ctx) {
    const svg = ctx.svg("Perron-Frobenius positive matrix locking dominant eigenvector strictly inside positive quadrant", "0 0 640 400");
    ctx.stage.append(svg);

    let a11 = 1.4, a12 = 0.8, a21 = 0.6, a22 = 1.1;
    const ox = 240, oy = 250, sc = 76;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, toPx(a11), toPy(a21), {
      color: "var(--la-svg-blue)",
      r: 12,
      hitR: 25,
      label: "a₁",
      pulse: true,
      attrs: { "aria-label": "Drag positive column 1 inside first quadrant" },
      onDrag: {
        onMove: (px, py) => {
          a11 = clamp(Math.round(((px - ox) / sc) * 10) / 10, 0.2, 2.2);
          a21 = clamp(Math.round(((oy - py) / sc) * 10) / 10, 0.2, 2.0);
          render();
        },
      },
    });
    const h2 = ctx.handle(handleLayer, toPx(a12), toPy(a22), {
      color: "var(--la-svg-amber)",
      r: 12,
      hitR: 25,
      label: "a₂",
      attrs: { "aria-label": "Drag positive column 2 inside first quadrant" },
      onDrag: {
        onMove: (px, py) => {
          a12 = clamp(Math.round(((px - ox) / sc) * 10) / 10, 0.2, 2.2);
          a22 = clamp(Math.round(((oy - py) / sc) * 10) / 10, 0.2, 2.0);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -1, xMax: 3, yMin: -1, yMax: 3 });

      // Highlight positive quadrant cone
      ctx.shape(drawLayer, "polygon", {
        points: `${ox},${oy} ${toPx(a11 * 1.4)},${toPy(a21 * 1.4)} ${toPx(a12 * 1.4)},${toPy(a22 * 1.4)}`,
        fill: "var(--la-svg-mint-fill)",
        stroke: "var(--la-svg-mint)",
        "stroke-width": 1.8,
        "stroke-dasharray": "5 4",
      });

      const tr = a11 + a22;
      const dt = a11 * a22 - a12 * a21;
      const disc = Math.sqrt(Math.max(0, tr * tr - 4 * dt));
      const l1 = 0.5 * (tr + disc);
      const l2 = 0.5 * (tr - disc);
      // Top eigenvector v1 for l1: [a12, l1 - a11]
      const vx = a12, vy = l1 - a11;
      const vn = Math.hypot(vx, vy) || 1;
      const v1 = [vx / vn, vy / vn];

      drawArrow(ctx, drawLayer, ox, oy, toPx(a11), toPy(a21), "var(--la-svg-blue)", { width: 4 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(a12), toPy(a22), "var(--la-svg-amber)", { width: 4 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(1.8 * v1[0]), toPy(1.8 * v1[1]), "var(--la-svg-mint)", { width: 5.5 });

      moveHandle(h1, toPx(a11), toPy(a21));
      moveHandle(h2, toPx(a12), toPy(a22));

      drawMatrixCard(ctx, drawLayer, 444, 34, 174, 118, "Positive Matrix A > 0", [[a11, a12], [a21, a22]], { digits: 1, accent: "var(--la-svg-mint)" });

      ctx.status(`Perron root λ₁ = ${fmt(l1, 2)} > |λ₂| = ${fmt(Math.abs(l2), 2)}; eigenvector v₁ > 0 inside cone!`, "good");
      addReadout(ctx, [
        ["Perron Root λ₁", fmt(l1, 2), "var(--la-svg-mint)"],
        ["Subdominant |λ₂|", fmt(Math.abs(l2), 2)],
        ["Perron Vec v₁", `(${fmt(v1[0], 2)}, ${fmt(v1[1], 2)}) > 0`, "var(--la-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Balanced Growth", () => { a11 = 1.4; a12 = 0.8; a21 = 0.6; a22 = 1.1; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Skewed Dominance", () => { a11 = 2.0; a12 = 0.4; a21 = 0.3; a22 = 0.6; ctx.sfx.whoosh(); render(); }, { className: "la-btn-sky" }),
    ]);
    render();
  }

  // 5.5: Cholesky & Convex Cones
  function mountCholeskyConvexCones(ctx) {
    const svg = ctx.svg("Cholesky factorization A = L L^T inside the 2x2 symmetric positive definite convex cone", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 2.0, c = 1.8, b = 1.0; // SPD iff a > 0 and b^2 < a*c
    const ox = 250, oy = 278, sc = 54;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hb = ctx.handle(handleLayer, toPx(b), toPy(c), {
      color: "var(--la-svg-violet)",
      r: 13,
      hitR: 26,
      label: "(b,c)",
      pulse: true,
      attrs: { "aria-label": "Drag (b, c) inside or outside the SPD cone" },
      onDrag: {
        onMove: (px, py) => {
          b = clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 2.5);
          c = clamp(Math.round(((oy - py) / sc) * 10) / 10, 0.2, 3.2);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: 0, yMax: 4 });

      // Parabolic SPD cone boundary: c = b^2 / a
      const pts = [];
      for (let bx = -2.5; bx <= 2.51; bx += 0.1) {
        pts.push(`${toPx(bx)},${toPy((bx * bx) / a)}`);
      }
      pts.push(`${toPx(2.5)},${toPy(3.6)}`);
      pts.push(`${toPx(-2.5)},${toPy(3.6)}`);
      ctx.shape(drawLayer, "polygon", { points: pts.join(" "), fill: "var(--la-svg-mint-fill)", stroke: "var(--la-svg-mint)", "stroke-width": 2.5 });
      placeLabel(ctx, drawLayer, ox, toPy(2.9), "SPD Cone: b² < ac", "var(--la-svg-mint)", "middle", 12.5);

      const det = a * c - b * b;
      const spd = det > 0.02;

      moveHandle(hb, toPx(b), toPy(c));

      if (spd) {
        const l11 = Math.sqrt(a);
        const l21 = b / l11;
        const l22 = Math.sqrt(Math.max(0, c - l21 * l21));
        drawMatrixCard(ctx, drawLayer, 434, 46, 184, 128, "Cholesky L (A = LLᵀ)", [[l11, 0], [l21, l22]], { digits: 2, accent: "var(--la-svg-mint)" });
        ctx.status(`Inside SPD cone! Cholesky factor L exists with real pivots (${fmt(l11, 2)}, ${fmt(l22, 2)}).`, "good");
        addReadout(ctx, [
          ["det(A) = ac − b²", fmt(det, 2), "var(--la-svg-mint)"],
          ["Cholesky L₂₁, L₂₂", `${fmt(l21, 2)}, ${fmt(l22, 2)}`],
          ["Cone Status", "Inside (Convex SPD!)", "var(--la-svg-mint)"],
        ]);
      } else {
        callout(ctx, drawLayer, 526, 98, "Outside Cone (√neg!)", { color: "var(--la-svg-coral)", stroke: "var(--la-svg-coral)" });
        ctx.status(`Outside SPD cone (b² ≥ ac)! Cholesky fails at √(${fmt(det / a, 2)}).`, "warn");
        addReadout(ctx, [
          ["det(A) = ac − b²", fmt(det, 2), "var(--la-svg-coral)"],
          ["Cholesky Status", "Fails (Not SPD)", "var(--la-svg-coral)"],
        ]);
      }
    }

    ctrlRow(ctx, [
      ctx.btn("Deep Inside Cone", () => { b = 0.6; c = 2.0; ctx.sfx.win(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Push Outside (b=2.1)", () => { b = 2.1; c = 1.6; ctx.sfx.boing(); render(); }, { className: "la-btn-coral" }),
    ]);
    render();
  }

  // 5.6: Low-Rank Eckart-Young Compression
  function mountEckartYoungCompression(ctx) {
    const svg = ctx.svg("Eckart-Young optimal low-rank approximation A_k across singular layers", "0 0 640 400");
    ctx.stage.append(svg);

    // 4x4 structured signal matrix with singular values [10, 4, 1.2, 0.25]
    const sigmas = [10.0, 4.0, 1.2, 0.25];
    let rankK = 2;

    // Orthonormal 4x4 Walsh-Hadamard basis vectors for clean visual tile reconstruction
    const H = [
      [0.5, 0.5, 0.5, 0.5],
      [0.5, 0.5, -0.5, -0.5],
      [0.5, -0.5, -0.5, 0.5],
      [0.5, -0.5, 0.5, -0.5],
    ];

    function buildApprox(k) {
      const M = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
      for (let t = 0; t < k; t++) {
        const s = sigmas[t];
        for (let i = 0; i < 4; i++) {
          for (let j = 0; j < 4; j++) M[i][j] += s * H[t][i] * H[t][j];
        }
      }
      return M;
    }

    const drawLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const railX0 = 260;
    const railStep = 40; // 120px total rail across k = 1..4 so +-40px drag switches k cleanly
    function barX(k) {
      return railX0 + (k - 1) * railStep;
    }

    const hRank = ctx.handle(handleLayer, barX(rankK), 298, {
      color: "var(--la-svg-mint)",
      r: 10,
      hitR: 24,
      label: "k",
      pulse: true,
      attrs: { "aria-label": "Drag rank threshold k from 1 to 4" },
      onDrag: {
        onMove: (px) => {
          const nextK = clamp(Math.round((px - railX0) / railStep) + 1, 1, 4);
          if (nextK !== rankK) {
            rankK = nextK;
            ctx.sfx.chime();
            render();
          }
        },
      },
    });

    function cellFillAndText(val) {
      const norm = clamp((val + 4) / 10, 0, 1);
      // Piecewise shading avoids the mid-luminance dead zone so contrast >= 5.0:1 in both themes
      const alpha = norm < 0.5 ? 0.14 + norm * 0.36 : 0.78 + (norm - 0.5) * 0.44;
      const isDark = document.documentElement.dataset.theme === "dark";
      const bgBase = isDark ? [22, 32, 45] : [250, 248, 242];
      const fgRgb = val >= 0
        ? (isDark ? [125, 211, 252] : [3, 92, 143])
        : (isDark ? [252, 211, 77] : [146, 64, 14]);
      const lum = (rgb) => {
        const ch = rgb.map((v) => {
          const s = v / 255;
          return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
        });
        return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
      };
      const evalMix = (a) => {
        const mix = fgRgb.map((c, idx) => Math.round(c * a + bgBase[idx] * (1 - a)));
        const lBg = lum(mix);
        const cWhite = 1.05 / (lBg + 0.05);
        const cDark = (lBg + 0.05) / (lum([15, 23, 42]) + 0.05);
        return { mix, best: Math.max(cWhite, cDark), fg: cWhite >= cDark ? "#ffffff" : "#0f172a" };
      };
      let res = evalMix(alpha);
      if (res.best < 5.0) {
        const alt = evalMix(norm < 0.5 ? 0.22 : 0.88);
        if (alt.best > res.best) res = alt;
      }
      return {
        bg: `rgb(${res.mix[0]}, ${res.mix[1]}, ${res.mix[2]})`,
        fg: res.fg,
      };
    }

    function drawHeatmap(x0, y0, M, title) {
      placeLabel(ctx, drawLayer, x0 + 96, y0 - 12, title, "var(--la-svg-ink)", "middle", 13);
      const cell = 44, gap = 4;
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          const val = M[r][c];
          const colors = cellFillAndText(val);
          ctx.shape(drawLayer, "rect", {
            x: x0 + c * (cell + gap),
            y: y0 + r * (cell + gap),
            width: cell,
            height: cell,
            rx: 8,
            fill: colors.bg,
          });
          ctx.shape(drawLayer, "text", {
            x: x0 + c * (cell + gap) + cell * 0.5,
            y: y0 + r * (cell + gap) + cell * 0.5 + 5,
            "text-anchor": "middle",
            "font-size": 12,
            "font-weight": 800,
            fill: colors.fg,
          }, fmt(val, 1));
        }
      }
    }

    function render() {
      drawLayer.replaceChildren();
      const Afull = buildApprox(4);
      const Ak = buildApprox(rankK);

      drawHeatmap(48, 50, Afull, "Full Rank-4 Matrix A");
      drawHeatmap(396, 50, Ak, `Best Rank-${rankK} Approx A_${rankK}`);

      const totalF2 = sigmas.reduce((s, v) => s + v * v, 0);
      let err2 = 0;
      for (let i = rankK; i < 4; i++) err2 += sigmas[i] * sigmas[i];
      const keptPct = ((totalF2 - err2) / totalF2) * 100;

      ctx.shape(drawLayer, "rect", { x: 48, y: 256, width: 540, height: 124, rx: 14, class: "la-svg-panel", "stroke-width": 1.4 });
      placeLabel(ctx, drawLayer, 318, 276, `Eckart-Young Error ‖A − A_${rankK}‖_F = ${fmt(Math.sqrt(err2), 2)} (${fmt(keptPct, 1)}% energy)`, "var(--la-svg-mint)", "middle", 12.5);
      ctx.shape(drawLayer, "line", { x1: railX0, y1: 298, x2: railX0 + 3 * railStep, y2: 298, stroke: "var(--la-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      placeLabel(ctx, drawLayer, railX0 - 16, 302, "Rank 1", "var(--la-svg-muted)", "end", 11);
      placeLabel(ctx, drawLayer, railX0 + 3 * railStep + 16, 302, "Rank 4", "var(--la-svg-muted)", "start", 11);

      sigmas.forEach((s, i) => {
        const bx = 90 + i * 124;
        const kept = i < rankK;
        const gBar = ctx.shape(drawLayer, "g", {
          class: "la-clickable",
          role: "button",
          tabindex: 0,
          "aria-label": `Select Rank ${i + 1} (singular value ${s})`,
        });
        ctx.shape(gBar, "rect", { x: bx, y: 318, width: 76, height: 56, rx: 8, fill: "transparent" });
        ctx.shape(gBar, "rect", { x: bx, y: 352 - s * 2.4, width: 76, height: Math.max(6, s * 2.4), rx: 6, fill: kept ? "var(--la-svg-mint)" : "var(--la-svg-grid)" });
        placeLabel(ctx, gBar, bx + 38, 370, `σ${i + 1}=${s}`, kept ? "var(--la-svg-mint)" : "var(--la-svg-muted)", "middle", 11.5);
        const pick = () => { rankK = i + 1; ctx.sfx.chime(); render(); };
        gBar.addEventListener("click", pick);
        gBar.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      });

      moveHandle(hRank, barX(rankK), 298);

      ctx.status(`Rank ${rankK} keeps ${fmt(keptPct, 1)}% of Frobenius energy with ${rankK * 8}/16 numbers!`, "good");
      addReadout(ctx, [
        ["Active Rank k", `${rankK} / 4`, "var(--la-svg-mint)"],
        ["Error ‖A−A_k‖_F", fmt(Math.sqrt(err2), 2), "var(--la-svg-amber)"],
        ["Energy Kept", `${fmt(keptPct, 1)}%`, "var(--la-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "1", label: "Rank 1" }, { value: "2", label: "Rank 2" }, { value: "3", label: "Rank 3" }, { value: "4", label: "Rank 4 (Full)" }], String(rankK), (v) => { rankK = Number(v); ctx.sfx.chime(); render(); }),
    ]);
    render();
  }

  // 5.7: Kronecker Tensor Products A ⊗ B
  function mountKroneckerTensorProducts(ctx) {
    const svg = ctx.svg("Kronecker product A tensor B tiling 4x4 scaled blocks of B", "0 0 640 400");
    ctx.stage.append(svg);

    let A = [[2, -1], [0, 3]];
    const B = [[1, 2], [3, 1]];
    let activeBlock = [0, 0];

    const drawLayer = ctx.shape(svg, "g", {});

    function render() {
      drawLayer.replaceChildren();
      drawMatrixCard(ctx, drawLayer, 26, 42, 160, 146, "Matrix A (Tap block!)", A, {
        digits: 0,
        accent: "var(--la-svg-blue)",
        cellColorFn: (r, c) => (r === activeBlock[0] && c === activeBlock[1] ? "var(--la-svg-amber-fill)" : "var(--la-svg-blue-fill)"),
      });
      drawMatrixCard(ctx, drawLayer, 26, 206, 160, 146, "Template B", B, { digits: 0, accent: "var(--la-svg-mint)" });

      // Clickable cells over A
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const hit = ctx.shape(drawLayer, "rect", {
            x: 38 + c * 68,
            y: 74 + r * 52,
            width: 62,
            height: 46,
            rx: 8,
            fill: "transparent",
            class: "la-clickable",
            role: "button",
            tabindex: 0,
            "aria-label": `Select block (${r + 1},${c + 1}) of A`,
          });
          const go = () => { activeBlock = [r, c]; ctx.sfx.pop(); render(); };
          hit.addEventListener("click", go);
        }
      }

      // 4x4 Kronecker product A ⊗ B
      ctx.shape(drawLayer, "rect", { x: 214, y: 34, width: 396, height: 328, rx: 18, class: "la-svg-panel", "stroke-width": 1.6 });
      placeLabel(ctx, drawLayer, 412, 62, "4×4 Kronecker Product A ⊗ B", "var(--la-svg-violet)", "middle", 14);

      const cell = 58, gap = 6;
      const sx = 280, sy = 80;
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
          const isSel = i === activeBlock[0] && j === activeBlock[1];
          const bx = sx + j * (cell * 2 + gap * 2);
          const by = sy + i * (cell * 2 + gap * 2);
          if (isSel) {
            ctx.shape(drawLayer, "rect", { x: bx - 4, y: by - 4, width: cell * 2 + gap + 8, height: cell * 2 + gap + 8, rx: 12, fill: "none", stroke: "var(--la-svg-amber)", "stroke-width": 3 });
          }
          for (let k = 0; k < 2; k++) {
            for (let l = 0; l < 2; l++) {
              const val = A[i][j] * B[k][l];
              const cx = bx + l * (cell + gap);
              const cy = by + k * (cell + gap);
              ctx.shape(drawLayer, "rect", {
                x: cx,
                y: cy,
                width: cell,
                height: cell,
                rx: 8,
                fill: isSel ? "var(--la-svg-amber-fill)" : "var(--la-svg-violet-fill)",
              });
              ctx.shape(drawLayer, "text", {
                x: cx + cell * 0.5,
                y: cy + cell * 0.5 + 5,
                "text-anchor": "middle",
                "font-size": 15,
                "font-weight": 800,
                fill: "var(--la-svg-ink)",
              }, String(val));
            }
          }
        }
      }

      const [ar, ac] = activeBlock;
      ctx.status(`Block (${ar + 1},${ac + 1}) = A_{${ar + 1}${ac + 1}}·B = ${A[ar][ac]} · B!`, "good");
      addReadout(ctx, [
        ["Selected Block", `A_${ar + 1}${ac + 1} · B (${A[ar][ac]}×B)`, "var(--la-svg-amber)"],
        ["Dimensions", "2×2 ⊗ 2×2 = 4×4", "var(--la-svg-violet)"],
        ["det(A ⊗ B)", `${Math.pow(A[0][0] * A[1][1] - A[0][1] * A[1][0], 2) * Math.pow(B[0][0] * B[1][1] - B[0][1] * B[1][0], 2)}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Identity ⊗ B", () => { A = [[1, 0], [0, 1]]; ctx.sfx.chime(); render(); }, { className: "la-btn-mint" }),
      ctx.btn("Default A ⊗ B", () => { A = [[2, -1], [0, 3]]; ctx.sfx.pop(); render(); }, { className: "la-btn-sky" }),
      ctx.btn("Flip Sign A₁₂", () => { A[0][1] = -A[0][1]; ctx.sfx.whoosh(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  // 5.8 (Preserved): PCA Variance Ellipsoid
  function mountPcaEllipsoid(ctx) {
    const svg = ctx.svg("Principal Component Analysis projection maximizing variance", "0 0 640 400");
    ctx.stage.append(svg);

    const pts = [
      [-1.8, -1.1], [-1.5, -0.7], [-1.2, -0.9], [-0.9, -0.3], [-0.6, -0.6],
      [-0.3, -0.1], [0.1, 0.2], [0.4, 0.1], [0.7, 0.5], [1.0, 0.4],
      [1.3, 0.9], [1.6, 0.8], [1.9, 1.2], [-0.8, -0.8], [0.5, 0.7],
    ];
    let deg = 30;

    const ox = 320, oy = 200, sc = 76;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const axisHandle = ctx.handle(handleLayer, toPx(2.2), oy, {
      color: "var(--la-svg-violet)",
      r: 13,
      hitR: 26,
      label: "u",
      pulse: true,
      attrs: { "aria-label": "Rotate PCA projection axis u" },
      onDrag: {
        onMove: (px, py) => {
          deg = Math.round(((Math.atan2(oy - py, px - ox) * 180) / Math.PI + 360) % 360);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const th = (deg * Math.PI) / 180;
      const ux = Math.cos(th), uy = Math.sin(th);

      ctx.shape(plotLayer, "line", { x1: toPx(-2.6 * ux), y1: toPy(-2.6 * uy), x2: toPx(2.6 * ux), y2: toPy(2.6 * uy), stroke: "var(--la-svg-violet)", "stroke-width": 4 });

      let varProj = 0, resErr = 0;
      for (const [x, y] of pts) {
        const proj = x * ux + y * uy;
        const pxProj = proj * ux, pyProj = proj * uy;
        varProj += proj * proj;
        resErr += (x - pxProj) ** 2 + (y - pyProj) ** 2;

        ctx.shape(plotLayer, "line", { x1: toPx(x), y1: toPy(y), x2: toPx(pxProj), y2: toPy(pyProj), stroke: "var(--la-svg-coral)", "stroke-width": 1.6, opacity: 0.55 });
        ctx.shape(plotLayer, "circle", { cx: toPx(pxProj), cy: toPy(pyProj), r: 4, fill: "var(--la-svg-violet)" });
        ctx.shape(plotLayer, "circle", { cx: toPx(x), cy: toPy(y), r: 5.5, fill: "var(--la-svg-blue)" });
      }
      varProj /= pts.length;
      resErr /= pts.length;
      const totalVar = varProj + resErr;
      const capturePct = (varProj / (totalVar || 1)) * 100;

      moveHandle(axisHandle, toPx(2.3 * ux), toPy(2.3 * uy));

      ctx.status(
        capturePct > 94
          ? `PC₁ found! Axis ${deg}° captures ${fmt(capturePct, 1)}% of variance & minimizes residuals!`
          : `Rotate purple axis u to maximize projected variance (${fmt(capturePct, 1)}%)!`,
        capturePct > 94 ? "good" : "",
      );

      addReadout(ctx, [
        ["Axis Angle", `${deg}°`, "var(--la-svg-violet)"],
        ["Projected Variance", fmt(varProj, 3), "var(--la-svg-mint)"],
        ["Residual Error", fmt(resErr, 3), "var(--la-svg-coral)"],
        ["Variance Kept", `${fmt(capturePct, 1)}%`, capturePct > 94 ? "var(--la-svg-mint)" : "var(--la-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Snap Principal PC₁ (31°)", () => { deg = 31; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Orthogonal PC₂ (121°)", () => { deg = 121; ctx.sfx.pop(); render(); }, { className: "la-btn-amber" }),
    ]);
    render();
  }

  const chapters = [
    {
      id: "qr-householder-reflector",
      tier: "ms",
      icon: "💎",
      title: "Householder Mirror, QR & κ(A)",
      prompt: "Drag vector x and aim the violet mirror — zero out R₂₁ while keeping κ(A) numerical stability!",
      speech: {
        en: "Drag arrow x and bounce it across the Householder mirror straight onto the flat axis to zero out the bottom entry!",
        fr: "Déplace le vecteur x et reflète-le dans le miroir de Householder sur l'axe horizontal pour annuler R₂₁ !",
        zh: "拖动列向量 x，通过豪斯霍尔德镜面反射把它折到横轴上，并观察条件数与数值稳定性！",
        yue: "拖動列向量 x，經豪斯霍爾德鏡面反射將佢摺落橫軸，同時觀察條件數同數值穩定性！",
      },
      biggerIdea: {
        summary: "A Householder reflector H = I − 2vvᵀ/‖v‖² acts like an exact crystal mirror across v⊥. Because H is orthogonal (κ(H) = 1), Householder QR maintains machine-precision orthogonality even when condition number κ(A) is large!",
        formula: "v = x − (±‖x‖ e₁),   H = I − 2 v vᵀ / ‖v‖²,   κ(A) = σ₁ / σₙ",
        note: "Choosing sign −sign(x₁) avoids catastrophic cancellation when x is nearly aligned with +e₁; if ‖v‖ = 0 we cleanly return H = I.",
      },
      mount: (ctx) => mountQrHouseholder(wrapCtx(ctx)),
    },
    {
      id: "power-krylov-subspaces",
      tier: "ms",
      icon: "🚀",
      title: "Power Iteration & Krylov",
      prompt: "Drag starting direction v₀ and step vₖ₊₁ = Avₖ/‖Avₖ‖ toward the dominant eigenvector!",
      speech: {
        en: "Drag the starting arrow and watch power iteration rapidly lock onto the dominant eigenvalue and Krylov subspace!",
        fr: "Déplace le vecteur initial et regarde la méthode de la puissance converger vers le vecteur propre dominant !",
        zh: "拖动初始向量并不断迭代，看幂法怎样快速收敛到最大特征值对应的主特征方向！",
        yue: "拖動起始向量並逐步迭代，睇下冪法點樣好快收斂到最大特徵值方向！",
      },
      biggerIdea: {
        summary: "Repeated multiplication A^k v₀ amplifies the largest eigenvalue |λ₁| faster than |λ₂| by ratio (|λ₂/λ₁|)ᵏ, while {v₀, Av₀, …, A^{k−1}v₀} spans the Krylov subspace.",
        formula: "vₖ₊₁ = A vₖ / ‖A vₖ‖,   Kₖ(A, b) = span{b, Ab, …, A^{k−1}b}",
        note: "Krylov methods power Google PageRank, sparse linear solvers (CG/GMRES), and Lanczos!",
      },
      mount: (ctx) => mountPowerKrylovSubspaces(wrapCtx(ctx)),
    },
    {
      id: "lanczos-tridiagonalization",
      tier: "ms",
      icon: "⛓️",
      title: "Lanczos Tridiagonalization",
      prompt: "Step Krylov dimension k = 1..4 to compress symmetric A into tridiagonal Tₖ and watch Ritz values lock!",
      speech: {
        en: "Grow the Lanczos tridiagonal matrix step by step and watch Ritz eigenvalues snap onto the true spectrum!",
        fr: "Fais grandir la matrice tridiagonale de Lanczos et observe les valeurs de Ritz converger vers le vrai spectre !",
        zh: "一步步构建对称矩阵的兰佐斯三对角矩阵，看里兹特征值迅速逼近真实谱！",
        yue: "一步步構建對稱矩陣嘅蘭佐斯三對角矩陣，睇下里茲特徵值迅速逼近真實譜！",
      },
      biggerIdea: {
        summary: "Because A is symmetric, three-term recurrence orthogonality turns QᵀAQ into a tiny tridiagonal matrix Tₖ whose extreme eigenvalues (Ritz values) converge exponentially fast!",
        formula: "A qⱼ = β_{j−1} q_{j−1} + αⱼ qⱼ + βⱼ q_{j+1}",
        note: "Lanczos finds extreme eigenvalues of huge matrices using only matrix-vector products; in finite floating-point arithmetic, orthogonality among qⱼ drifts over many steps, so practical solvers use selective or full reorthogonalization!",
      },
      mount: (ctx) => mountLanczosTridiagonalization(wrapCtx(ctx)),
    },
    {
      id: "perron-frobenius",
      tier: "ms",
      icon: "🌟",
      title: "Perron-Frobenius Positive Matrices",
      prompt: "Drag positive columns a₁, a₂ inside the first quadrant — top eigenvector v₁ always stays strictly positive!",
      speech: {
        en: "Move positive matrix columns around the first quadrant and watch the Perron-Frobenius eigenvector stay inside!",
        fr: "Déplace les colonnes positives et vérifie que le vecteur propre de Perron-Frobenius reste strictement positif !",
        zh: "在第一象限拖动正矩阵的列向量，佩龙-弗罗贝尼乌斯定理保证主特征向量所有分量严格为正！",
        yue: "喺第一象限拖動正矩陣嘅列向量，佩龍-弗羅貝尼烏斯定理保證主特徵向量所有分量嚴格為正！",
      },
      biggerIdea: {
        summary: "Any entrywise positive matrix A > 0 has a unique largest positive eigenvalue r(A) > |λᵢ| whose eigenvector has strictly positive entries—the backbone of population models and rankings.",
        formula: "A > 0   ⇒   ∃ λ₁ > 0,  v₁ > 0,  λ₁ > |λᵢ| (i ≥ 2)",
        note: "Geometrically, A maps the positive quadrant strictly inside itself, forcing a fixed ray inside the cone!",
      },
      mount: (ctx) => mountPerronFrobenius(wrapCtx(ctx)),
    },
    {
      id: "cholesky-convex-cones",
      tier: "ms",
      icon: "🔺",
      title: "Cholesky & SPD Convex Cones",
      prompt: "Drag (b, c) inside the green parabola b² < ac to keep Cholesky factor A = LLᵀ real and convex!",
      speech: {
        en: "Move entries inside the symmetric positive definite cone to compute Cholesky factor L, or push outside to break it!",
        fr: "Déplace les coefficients dans le cône défini positif pour calculer la factorisation de Cholesky L Lᵀ !",
        zh: "把矩阵参数拖进绿色正定凸锥内部保持 Cholesky 分解实数存在，拖出边界则立刻失效！",
        yue: "將矩陣參數拖入綠色正定凸錐入面保持 Cholesky 分解存在，拖出邊界即刻失效！",
      },
      biggerIdea: {
        summary: "Every symmetric positive definite matrix lies in a convex cone (b² < ac, a > 0) and factors uniquely into A = L Lᵀ in half the cost of LU!",
        formula: "A = L Lᵀ   ⟺   a > 0,  ac − b² > 0",
        note: "Cholesky is the fastest, most stable solver for normal equations, Kalman filters, and Gaussian processes.",
      },
      mount: (ctx) => mountCholeskyConvexCones(wrapCtx(ctx)),
    },
    {
      id: "eckart-young-compression",
      tier: "ms",
      icon: "🗜️",
      title: "Low-Rank Eckart-Young",
      prompt: "Choose rank k = 1..4 singular layers and watch Frobenius error match the dropped singular tail!",
      speech: {
        en: "Keep only the top singular layers of a matrix and watch the Eckart-Young theorem give the closest low-rank approximation!",
        fr: "Ne garde que les premières couches singulières et vérifie le théorème d'Eckart-Young !",
        zh: "只保留前 k 个奇异层，爱克特-杨定理保证这是所有同秩矩阵中弗罗贝尼乌斯误差最小的近似！",
        yue: "只保留前 k 個奇異層，愛克特-楊定理保證呢個係所有同秩矩陣入面誤差最細嘅近似！",
      },
      biggerIdea: {
        summary: "Truncating SVD to top k singular values gives the provably closest rank-k matrix in both spectral and Frobenius norms!",
        formula: "min_{rank(B)≤k} ‖A − B‖_F = ‖A − Aₖ‖_F = √(Σ_{i>k} σᵢ²)",
        note: "Low-rank SVD compression powers recommender systems, LoRA fine-tuning, and image denoising.",
      },
      mount: (ctx) => mountEckartYoungCompression(wrapCtx(ctx)),
    },
    {
      id: "kronecker-tensor-products",
      tier: "ms",
      icon: "🧱",
      title: "Kronecker Tensor Products A⊗B",
      prompt: "Tap any block in 2×2 A to highlight how it scales a full copy of B inside 4×4 A ⊗ B!",
      speech: {
        en: "Tap blocks of A to see how the Kronecker product A tensor B tiles scaled copies of B into a bigger matrix!",
        fr: "Touche chaque bloc de A pour voir comment le produit de Kronecker A ⊗ B multiplie des copies de B !",
        zh: "点击矩阵 A 的每个元素，看克罗内克积 A⊗B 怎样把矩阵 B 按比例铺成 4×4 大矩阵！",
        yue: "撳矩陣 A 嘅每個元素，睇下克羅內克積 A⊗B 點樣將矩陣 B 按比例砌成 4×4 大矩陣！",
      },
      biggerIdea: {
        summary: "The Kronecker product A ⊗ B replaces every scalar entry A_{ij} with the entire block A_{ij} B, turning 2D grid operators and multi-qubit quantum gates into clean tensor algebra!",
        formula: "(A ⊗ B)(C ⊗ D) = (AC) ⊗ (BD),   spec(A⊗B) = {λᵢ μⱼ}",
        note: "Notice how eigenvalues multiply pairwise and determinants satisfy det(A⊗B) = det(A)ⁿ det(B)ᵐ!",
      },
      mount: (ctx) => mountKroneckerTensorProducts(wrapCtx(ctx)),
    },
    {
      id: "pca-variance",
      tier: "phd",
      icon: "📡",
      title: "PCA Variance Ellipsoid",
      prompt: "Rotate projection axis u — maximize projected variance and crush orthogonal residuals!",
      speech: {
        en: "Spin the axis through the data cloud to capture the most spread and shrink the red error bars!",
        fr: "Fais pivoter l'axe dans le nuage de points pour maximiser la variance projetée et minimiser les résidus !",
        zh: "旋转投影主轴穿过数据点云，找到投影方差最大、残差平方和最小的第一主成分！",
        yue: "轉動投影主軸穿過數據點雲，搵出保留最多變異數、誤差最小嘅主成分方向！",
      },
      biggerIdea: {
        summary: "Maximizing projected variance uᵀ C u equals minimizing orthogonal reconstruction error — solved by the top eigenvector of covariance matrix C.",
        formula: "max_{‖u‖=1} uᵀ C u = λ₁",
        note: "Projected variance + Residual error always equals total data variance (Pythagoras in ℝⁿ)!",
      },
      mount: (ctx) => mountPcaEllipsoid(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("linear_algebra", "u5-numerical-ms", chapters);
  }
})();
