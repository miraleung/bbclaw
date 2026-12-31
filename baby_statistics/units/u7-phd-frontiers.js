/* Unit 7 (PhD): Optimal Transport, Fisher-Rao Geometry, Conformal, Le Cam, U-Stats, Privacy, RMT & DML — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const L = () => window.StatisticsLab;

  // 7.1: Wasserstein Optimal Transport Distance (PhD)
  function mountWassersteinOt(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints, normPdf, invNormCdf } = L();
    const svg = ctx.svg("Wasserstein-1 optimal transport gap vs KL divergence between shifted Gaussians P and Q", "0 0 640 400");
    ctx.stage.append(svg);

    let muQ = 1.6;
    let sig = 0.55; // small sigma highlights support separation!
    const muP = -1.2;

    const minX = 64;
    const maxX = 576;
    const baseY = 304;
    const chartH = 210;
    const toPx = (x) => 320 + clamp(x, -4.5, 4.5) * 56;
    const pxToMu = (px) => clamp(Math.round(((px - 320) / 56) * 10) / 10, -2.5, 3.2);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const qHandle = ctx.handle(handleLayer, toPx(muQ), baseY, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "μ_Q",
      pulse: true,
      attrs: { "aria-label": "Drag distribution Q mean left or right" },
      onDrag: {
        onMove: (px) => {
          muQ = pxToMu(px);
          ctx.sfx.tone(240 + (muQ + 3) * 40, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const peak = normPdf(0, 0, sig);
      const kl = ((muP - muQ) ** 2) / (2 * sig * sig);
      const w1 = Math.abs(muQ - muP); // exact for same-scale shifted distributions!

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });

      const pPts = [];
      const qPts = [];
      for (let i = 0; i <= 100; i++) {
        const x = -4.5 + (i / 100) * 9.0;
        pPts.push([toPx(x), baseY - (normPdf(x, muP, sig) / peak) * chartH]);
        qPts.push([toPx(x), baseY - (normPdf(x, muQ, sig) / peak) * chartH]);
      }

      ctx.shape(layer, "path", { d: pathFromPoints([[minX, baseY], ...pPts, [maxX, baseY]]) + " Z", fill: "var(--stat-svg-blue-fill)" });
      ctx.shape(layer, "path", { d: pathFromPoints(pPts), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3.2 });

      ctx.shape(layer, "path", { d: pathFromPoints([[minX, baseY], ...qPts, [maxX, baseY]]) + " Z", fill: "var(--stat-svg-amber-fill)" });
      ctx.shape(layer, "path", { d: pathFromPoints(qPts), fill: "none", stroke: "var(--stat-svg-amber)", "stroke-width": 3.2 });

      // Optimal transport quantile arrows connecting P quantiles to Q quantiles
      for (const u of [0.15, 0.35, 0.5, 0.65, 0.85]) {
        const z = invNormCdf(u);
        const x1 = toPx(muP + sig * z);
        const x2 = toPx(muQ + sig * z);
        const y = baseY - (0.2 + (0.5 - Math.abs(u - 0.5)) * 1.1) * chartH;
        ctx.shape(layer, "line", { x1, y1: y, x2, y2: y, stroke: "var(--stat-svg-mint)", "stroke-width": 2.2, "stroke-dasharray": "4 3" });
        ctx.shape(layer, "circle", { cx: x1, cy: y, r: 3.5, fill: "var(--stat-svg-blue)" });
        ctx.shape(layer, "circle", { cx: x2, cy: y, r: 3.5, fill: "var(--stat-svg-amber)" });
      }

      ctx.shape(layer, "text", { x: 320, y: 38, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Wasserstein W₁(P,Q) = ${fmt(w1, 2)} · KL(P || Q) = ${fmt(kl, 2)}`);
      ctx.shape(layer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--stat-svg-mint)" }, "Green transport paths move earth smoothly even when supports separate!");

      moveHandle(qHandle, toPx(muQ), baseY);

      ctx.status(
        kl > 12
          ? `Disjoint support trap! KL blew up to ${fmt(kl, 1)}, while Wasserstein W₁ = ${fmt(w1, 2)} gives a clean gradient!`
          : `Slide Q right to watch KL explode quadratically while Earth-Mover W₁ grows linearly!`,
        kl > 12 ? "good" : "",
      );
      addReadout(ctx, [
        ["Shift |μ_Q − μ_P|", fmt(w1, 2)],
        ["Wasserstein W₁", fmt(w1, 2), "var(--stat-svg-mint)"],
        ["KL(P || Q)", fmt(kl, 2), kl > 10 ? "var(--stat-svg-coral)" : "var(--stat-svg-blue)"],
        ["Width (σ)", fmt(sig, 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.35", label: "Sharp σ=0.35" },
          { value: "0.55", label: "Med σ=0.55" },
          { value: "0.90", label: "Wide σ=0.90" },
        ],
        String(sig),
        (v) => {
          sig = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 7.2: Information Geometry & Fisher-Rao Geodesics (PhD)
  function mountFisherRaoGeometry(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints } = L();
    const svg = ctx.svg("Poincaré upper half-plane (mu, sigma) showing curved Fisher-Rao geodesic vs straight Euclidean line", "0 0 640 400");
    ctx.stage.append(svg);

    const p1 = [-1.5, 0.8]; // fixed Gaussian N(-1.5, 0.8^2)
    let p2 = [1.8, 1.0]; // draggable Gaussian N(mu2, sig2^2)

    const minX = 76;
    const maxX = 564;
    const baseY = 336;
    const topY = 54;
    const toPx = (mu, sig) => [320 + clamp(mu, -3.5, 3.5) * 68, baseY - (clamp(sig, 0.25, 2.8) / 2.8) * (baseY - topY)];
    const pxToData = (px, py) => [
      clamp(Math.round(((px - 320) / 68) * 10) / 10, -3.2, 3.2),
      clamp(Math.round((((baseY - py) / (baseY - topY)) * 2.8) * 10) / 10, 0.35, 2.6),
    ];

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h2 = ctx.handle(handleLayer, ...toPx(p2[0], p2[1]), {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "P₂",
      pulse: true,
      attrs: { "aria-label": "Drag distribution P2 in (mu, sigma) half-plane" },
      onDrag: {
        onMove: (px, py) => {
          p2 = pxToData(px, py);
          ctx.sfx.tone(240 + p2[1] * 90, 0.04);
          render();
        },
      },
    });

    function fisherRaoDist(a, b) {
      // Exact hyperbolic distance on (mu, sqrt(2)*sigma) half-plane: sqrt(2) * arccosh(1 + ((mu1-mu2)^2 + 2*(s1-s2)^2) / (4*s1*s2))
      const dm = a[0] - b[0];
      const ds = a[1] - b[1];
      const arg = 1 + (dm * dm + 2 * ds * ds) / (4 * a[1] * b[1]);
      return Math.SQRT2 * Math.acosh(Math.max(1, arg));
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      ctx.shape(layer, "text", { x: 320, y: baseY + 24, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-muted)" }, "Mean μ (Boundary σ = 0 at ∞ distance)");
      ctx.shape(layer, "text", { x: minX - 8, y: 74, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-muted)" }, "σ");

      // Straight Euclidean chord
      const [x1, y1] = toPx(p1[0], p1[1]);
      const [x2, y2] = toPx(p2[0], p2[1]);
      ctx.shape(layer, "line", { x1, y1, x2, y2, stroke: "var(--stat-svg-muted)", "stroke-width": 2.2, "stroke-dasharray": "6 4" });

      // Hyperbolic geodesic in (mu, sqrt(2)*sigma) plane: semicircle perpendicular to sigma = 0
      const u1 = p1[0];
      const v1 = Math.SQRT2 * p1[1];
      const u2 = p2[0];
      const v2 = Math.SQRT2 * p2[1];
      const geoPts = [];
      if (Math.abs(u1 - u2) < 0.05) {
        geoPts.push([x1, y1], [x2, y2]);
      } else {
        const centerU = (u2 * u2 + v2 * v2 - (u1 * u1 + v1 * v1)) / (2 * (u2 - u1));
        const R = Math.hypot(u1 - centerU, v1);
        const a1 = Math.atan2(v1, u1 - centerU);
        const a2 = Math.atan2(v2, u2 - centerU);
        for (let i = 0; i <= 48; i++) {
          const ang = a1 + (i / 48) * (a2 - a1);
          const mu = centerU + R * Math.cos(ang);
          const sig = (R * Math.sin(ang)) / Math.SQRT2;
          geoPts.push(toPx(mu, sig));
        }
      }
      ctx.shape(layer, "path", { d: pathFromPoints(geoPts), fill: "none", stroke: "var(--stat-svg-violet)", "stroke-width": 3.5 });

      ctx.shape(layer, "circle", { cx: x1, cy: y1, r: 9, fill: "#0369a1", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: x1, y: y1 - 15, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--stat-svg-blue)" }, "P₁");

      const dFR = fisherRaoDist(p1, p2);
      const dEuc = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]);
      ctx.shape(layer, "text", { x: 320, y: 34, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-violet)" }, `Fisher-Rao Geodesic d_FR = ${fmt(dFR, 2)} (Curves Upward to Larger σ!)`);

      moveHandle(h2, x2, y2);

      ctx.status(`Geodesic arches through higher σ where distributions overlap better — shorter in KL/Fisher metric than the straight line!`);
      addReadout(ctx, [
        ["P₁ (Fixed)", `N(${fmt(p1[0], 1)}, ${fmt(p1[1], 1)}²)`],
        ["P₂ (Drag)", `N(${fmt(p2[0], 1)}, ${fmt(p2[1], 1)}²)`, "var(--stat-svg-violet)"],
        ["Fisher-Rao Distance", fmt(dFR, 3), "var(--stat-svg-violet)"],
        ["Euclidean (μ,σ) Gap", fmt(dEuc, 3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Same Mean (Vertical)", () => { p2 = [-1.5, 2.2]; ctx.sfx.chime(); render(); }, { className: "stat-btn-sky" }),
      ctx.btn("Wide Mean Shift", () => { p2 = [2.4, 0.6]; ctx.sfx.whoosh(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 7.3: Conformal Prediction Distribution-Free Intervals (PhD)
  function mountConformalPrediction(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow } = L();
    const svg = ctx.svg("Conformal prediction band around base predictor using calibration residual quantiles", "0 0 640 400");
    ctx.stage.append(svg);

    // 20 calibration points (xi, yi) so ceil(0.95 * (20 + 1)) = 20 <= 20 genuinely certifies >= 95% coverage
    const calPts = [
      [0.7, 2.2], [1.1, 3.1], [1.5, 2.7], [1.9, 3.6], [2.4, 3.2],
      [2.8, 4.3], [3.2, 3.7], [3.6, 5.0], [4.1, 4.1], [4.5, 5.3],
      [5.0, 5.9], [5.4, 4.9], [5.8, 5.1], [6.2, 6.6], [6.6, 7.1],
      [7.0, 6.0], [7.4, 6.2], [7.9, 7.7], [8.3, 8.2], [8.8, 7.2],
    ];
    let alpha = 0.10; // 90% coverage
    let xNew = 5.4;

    const minX = 72;
    const maxX = 568;
    const baseY = 326;
    const topY = 56;
    const toPx = (x, y) => [minX + (x / 10) * (maxX - minX), baseY - (clamp(y, 0, 10) / 10) * (baseY - topY)];
    const pxToX = (px) => clamp(Math.round(((px - minX) / (maxX - minX)) * 10 * 10) / 10, 0.8, 9.2);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const fhat = (x) => 2.0 + 0.65 * x;
    const xHandle = ctx.handle(handleLayer, toPx(xNew, fhat(xNew))[0], baseY, {
      color: "#0f6e56",
      r: 12,
      hitR: 26,
      label: "X*",
      pulse: true,
      attrs: { "aria-label": "Drag new test point X* along horizontal axis" },
      onDrag: {
        onMove: (px) => {
          xNew = pxToX(px);
          ctx.sfx.tone(240 + xNew * 28, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const resids = calPts.map(([x, y]) => Math.abs(y - fhat(x))).sort((a, b) => a - b);
      const n = resids.length;
      const kRank = Math.ceil((1 - alpha) * (n + 1));
      const kIdx = clamp(kRank - 1, 0, n - 1);
      const qHat = resids[kIdx];

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.2 });
      ctx.shape(layer, "line", { x1: minX, y1: topY, x2: minX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.2 });

      // Conformal band [fhat(x) - qHat, fhat(x) + qHat]
      const [p0x, p0yTop] = toPx(0, fhat(0) + qHat);
      const [p1x, p1yTop] = toPx(10, fhat(10) + qHat);
      const [, p0yBot] = toPx(0, fhat(0) - qHat);
      const [, p1yBot] = toPx(10, fhat(10) - qHat);
      ctx.shape(layer, "polygon", {
        points: `${p0x},${p0yTop} ${p1x},${p1yTop} ${p1x},${p1yBot} ${p0x},${p0yBot}`,
        fill: "var(--stat-svg-mint-fill)",
      });

      const [lx0, ly0] = toPx(0, fhat(0));
      const [lx1, ly1] = toPx(10, fhat(10));
      ctx.shape(layer, "line", { x1: lx0, y1: ly0, x2: lx1, y2: ly1, stroke: "var(--stat-svg-blue)", "stroke-width": 3 });

      let covered = 0;
      calPts.forEach(([x, y]) => {
        const inside = Math.abs(y - fhat(x)) <= qHat + 1e-9;
        if (inside) covered++;
        const [px, py] = toPx(x, y);
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 6.5, fill: inside ? "#0284c7" : "#b91c1c", stroke: "#ffffff", "stroke-width": 1.6 });
      });

      // Prediction interval bar at xNew
      const yPred = fhat(xNew);
      const [nx, nyTop] = toPx(xNew, yPred + qHat);
      const [, nyBot] = toPx(xNew, yPred - qHat);
      const [, nyMid] = toPx(xNew, yPred);
      ctx.shape(layer, "line", { x1: nx, y1: nyTop, x2: nx, y2: nyBot, stroke: "var(--stat-svg-mint)", "stroke-width": 4.5 });
      ctx.shape(layer, "circle", { cx: nx, cy: nyMid, r: 6, fill: "#0f6e56" });

      moveHandle(xHandle, nx, baseY);

      ctx.shape(layer, "text", { x: 320, y: 36, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `Conformal ${Math.round((1 - alpha) * 100)}% Band (Rank ${kRank}/${n}): f̂(X*) ± ${fmt(qHat, 2)}`);

      ctx.status(`Guaranteed finite-sample coverage ≥ ${Math.round((1 - alpha) * 100)}% via rank ⌈(1−α)(n+1)⌉ = ${kRank} of ${n}!`);
      addReadout(ctx, [
        ["Target Coverage (1−α)", `${Math.round((1 - alpha) * 100)}% (rank ${kRank}/${n})`],
        ["Quantile Radius (q̂)", `±${fmt(qHat, 2)}`, "var(--stat-svg-mint)"],
        ["Prediction at X*=" + fmt(xNew, 1), `[${fmt(yPred - qHat, 2)}, ${fmt(yPred + qHat, 2)}]`, "var(--stat-svg-blue)"],
        ["Calib Points Inside", `${covered} / ${n}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.2", label: "80% (α=0.20)" },
          { value: "0.1", label: "90% (α=0.10)" },
          { value: "0.05", label: "95% (α=0.05)" },
        ],
        String(alpha),
        (v) => {
          alpha = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 7.4: Minimax Lower Bounds — Le Cam Two-Point (PhD)
  function mountMinimaxLeCam(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints, normPdf, normCdf } = L();
    const svg = ctx.svg("Le Cam two-point hypothesis testing overlap 1 - TV(P0^n, P1^n) bounding minimax error", "0 0 640 400");
    ctx.stage.append(svg);

    let delta = 0.35; // separation between two hypotheses theta0=0 and theta1=delta
    let n = 25;

    const minX = 64;
    const maxX = 576;
    const baseY = 304;
    const chartH = 212;
    const toPx = (x) => 320 + clamp(x, -1.2, 1.8) * 160;
    const pxToDelta = (px) => clamp(Math.round(((px - 320) / 160) * 20) / 20, 0.05, 1.2);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const dHandle = ctx.handle(handleLayer, toPx(delta), baseY, {
      color: "#b91c1c",
      r: 13,
      hitR: 26,
      label: "θ₁",
      pulse: true,
      attrs: { "aria-label": "Drag alternative hypothesis theta 1 closer or farther from theta 0" },
      onDrag: {
        onMove: (px) => {
          delta = pxToDelta(px);
          ctx.sfx.tone(240 + delta * 180, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const se = 1 / Math.sqrt(n); // sample mean distribution N(theta, 1/n)
      const peak = normPdf(0, 0, se);
      // Exact TV between N(0, 1/n) and N(delta, 1/n): 2 * Phi(sqrt(n)*delta/2) - 1
      const tv = 2 * normCdf((Math.sqrt(n) * delta) / 2, 0, 1) - 1;
      const lowerBound = (delta / 2) * (1 - tv);

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });

      const p0Pts = [];
      const p1Pts = [];
      const minPts = [[toPx(-1.2), baseY]];
      for (let i = 0; i <= 100; i++) {
        const x = -1.2 + (i / 100) * 3.0;
        const d0 = normPdf(x, 0, se) / peak;
        const d1 = normPdf(x, delta, se) / peak;
        p0Pts.push([toPx(x), baseY - d0 * chartH]);
        p1Pts.push([toPx(x), baseY - d1 * chartH]);
        minPts.push([toPx(x), baseY - Math.min(d0, d1) * chartH]);
      }
      minPts.push([toPx(1.8), baseY]);

      ctx.shape(layer, "path", { d: pathFromPoints(minPts) + " Z", fill: "var(--stat-svg-violet-fill)" });
      ctx.shape(layer, "path", { d: pathFromPoints(p0Pts), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3.2 });
      ctx.shape(layer, "path", { d: pathFromPoints(p1Pts), fill: "none", stroke: "var(--stat-svg-coral)", "stroke-width": 3.2 });

      ctx.shape(layer, "text", { x: 320, y: 38, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Overlap 1 − TV = ${fmt(1 - tv, 3)} ⇒ Minimax Risk ≥ ${fmt(lowerBound, 3)}`);
      ctx.shape(layer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--stat-svg-violet)" }, `Peak Difficulty Δ* ≈ 1/√n = ${fmt(1 / Math.sqrt(n), 3)}`);

      moveHandle(dHandle, toPx(delta), baseY);

      ctx.status(`Le Cam's Two-Point Lemma: no estimator can tell P₀ from P₁ reliably when Δ ≲ 1/√n!`);
      addReadout(ctx, [
        ["Hypothesis Gap (Δ)", fmt(delta, 2), "var(--stat-svg-coral)"],
        ["Sample Size (n)", String(n)],
        ["Total Variation (TV)", fmt(tv, 3), "var(--stat-svg-blue)"],
        ["Le Cam Lower Bound", fmt(lowerBound, 4), "var(--stat-svg-violet)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "10", label: "n = 10" },
          { value: "25", label: "n = 25" },
          { value: "100", label: "n = 100" },
        ],
        String(n),
        (v) => {
          n = Number(v);
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🎯 Hit Max Lower Bound (1/√n)", () => { delta = Number((1 / Math.sqrt(n)).toFixed(2)); ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 7.5: U-Statistics & Jackknife Asymptotics (PhD)
  function mountUStatsJackknife(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, meanOf } = L();
    const svg = ctx.svg("Jackknife leave-one-out pseudovalues with draggable sample points on the number line", "0 0 640 400");
    ctx.stage.append(svg);

    let sample = [1.8, 2.5, 3.1, 4.9, 7.7]; // n = 5
    const axX0 = 56;
    const axX1 = 356;
    const axY = 326;
    const toAxPx = (v) => axX0 + (clamp(v, 0.5, 9.5) / 10) * (axX1 - axX0);
    const pxToAxVal = (px) => clamp(Math.round(((px - axX0) / (axX1 - axX0)) * 10 * 10) / 10, 0.5, 9.5);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const handles = sample.map((val, idx) =>
      ctx.handle(handleLayer, toAxPx(val), axY, {
        color: idx === 4 ? "#b45309" : "#0369a1",
        r: 10,
        hitR: 24,
        label: `x${idx + 1}`,
        pulse: idx === 4,
        attrs: { "aria-label": `Drag sample point x${idx + 1} along number line` },
        onDrag: {
          onMove: (px) => {
            sample[idx] = pxToAxVal(px);
            ctx.sfx.tone(240 + sample[idx] * 28, 0.04);
            render();
          },
        },
      }),
    );

    function resampleData() {
      sample = Array.from({ length: 5 }, () => Number((1.5 + Math.random() * 6.5).toFixed(1))).sort((a, b) => a - b);
      ctx.sfx.chime();
      render();
    }

    function render() {
      layer.replaceChildren();
      const n = sample.length;
      const mu = meanOf(sample);
      const pluginVar = sample.reduce((s, x) => s + (x - mu) ** 2, 0) / n;

      // Pairwise U-statistic for variance: avg of 0.5*(x_i - x_j)^2 over i < j
      let pairSum = 0;
      let pairCnt = 0;
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          pairSum += 0.5 * (sample[i] - sample[j]) ** 2;
          pairCnt++;
        }
      }
      const uStatVar = pairSum / pairCnt;

      // Jackknife bias removal on biased plug-in variance
      const loo = sample.map((_, dropIdx) => {
        const sub = sample.filter((_, j) => j !== dropIdx);
        const sm = meanOf(sub);
        return sub.reduce((s, x) => s + (x - sm) ** 2, 0) / sub.length;
      });
      const jackEst = n * pluginVar - (n - 1) * meanOf(loo);
      const pseudos = loo.map((thLoo) => n * pluginVar - (n - 1) * thLoo);
      const jackSe = Math.sqrt(pseudos.reduce((s, p) => s + (p - jackEst) ** 2, 0) / (n * (n - 1)));

      // Left top panel: Leave-one-out pseudovalues
      ctx.shape(layer, "rect", { x: 26, y: 30, width: 356, height: 242, rx: 18, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 204, y: 54, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "Jackknife Leave-One-Out Pseudovalues");

      const maxBar = Math.max(12, ...pseudos, uStatVar * 1.4);
      pseudos.forEach((pv, i) => {
        const y = 74 + i * 38;
        const w = (Math.max(0.2, pv) / maxBar) * 184;
        ctx.shape(layer, "text", { x: 40, y: y + 17, "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-ink)" }, `Drop x${i + 1} (${fmt(sample[i], 1)})`);
        ctx.shape(layer, "rect", { x: 142, y, width: w, height: 22, rx: 6, fill: "#0369a1" });
        ctx.shape(layer, "text", { x: 142 + w + 7, y: y + 16, "font-size": 11.5, "font-weight": 900, fill: "var(--stat-svg-blue)" }, fmt(pv, 2));
      });

      // Left bottom panel: Draggable sample number line [0..10]
      ctx.shape(layer, "rect", { x: 26, y: 282, width: 356, height: 92, rx: 16, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(layer, "text", { x: 204, y: 300, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-muted)" }, "Drag Sample Dots x₁..x₅ Along [0, 10]");
      ctx.shape(layer, "line", { x1: axX0, y1: axY, x2: axX1, y2: axY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      for (let v = 0; v <= 10; v += 2) {
        const tx = toAxPx(v);
        ctx.shape(layer, "text", { x: tx, y: axY + 34, "text-anchor": "middle", "font-size": 11, fill: "var(--stat-svg-ink)" }, v);
      }
      sample.forEach((val, idx) => moveHandle(handles[idx], toAxPx(val), axY));

      // Right panel: Estimator comparison
      ctx.shape(layer, "rect", { x: 398, y: 30, width: 216, height: 344, rx: 18, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 506, y: 54, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "Debiasing Variance");

      const bBase = 324;
      const maxV = Math.max(uStatVar * 1.3, 6);
      const specs = [
        ["Plug-in", pluginVar, 420, "#b91c1c"],
        ["U-Stat", uStatVar, 484, "#0f6e56"],
        ["Jack", jackEst, 548, "#6d28d9"],
      ];
      specs.forEach(([lbl, val, bx, col]) => {
        const bh = (val / maxV) * 210;
        ctx.shape(layer, "rect", { x: bx, y: bBase - bh, width: 44, height: bh, rx: 7, fill: col });
        ctx.shape(layer, "text", { x: bx + 22, y: bBase - bh - 8, "text-anchor": "middle", "font-size": 11.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, fmt(val, 2));
        ctx.shape(layer, "text", { x: bx + 22, y: bBase + 22, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-ink)" }, lbl);
      });

      ctx.status(`Drag any xᵢ dot! Jackknife strips O(1/n) bias (${fmt(pluginVar, 2)} → ${fmt(jackEst, 2)}), matching exact U-stat ${fmt(uStatVar, 2)}!`);
      addReadout(ctx, [
        ["Biased Plug-in (÷n)", fmt(pluginVar, 3), "var(--stat-svg-coral)"],
        ["Pairwise U-Statistic", fmt(uStatVar, 3), "var(--stat-svg-mint)"],
        ["Jackknife Debiased", fmt(jackEst, 3), "var(--stat-svg-violet)"],
        ["Jackknife SE", fmt(jackSe, 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎲 New Sample (n=5)", () => resampleData(), { primary: true }),
    ]);

    render();
  }

  // 7.6: Differential Privacy Laplace Mechanism (PhD)
  function mountDifferentialPrivacy(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints } = L();
    const svg = ctx.svg("Neighboring Laplace mechanism densities M(D) and M(D') bounded by exp(epsilon)", "0 0 640 400");
    ctx.stage.append(svg);

    let eps = 1.0; // privacy budget
    const fD = 10.0;
    const fDp = 11.0; // sensitivity Delta f = 1

    const minX = 64;
    const maxX = 576;
    const baseY = 296;
    const chartH = 212;
    const toPx = (y) => minX + ((y - 6) / 9) * (maxX - minX);

    const eX0 = 120;
    const eX1 = 520;
    const eY = 354;
    const epsToPx = (e) => eX0 + ((e - 0.25) / 2.75) * (eX1 - eX0);
    const pxToEps = (px) => clamp(Math.round((0.25 + ((px - eX0) / (eX1 - eX0)) * 2.75) * 20) / 20, 0.25, 3.0);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const eHandle = ctx.handle(handleLayer, epsToPx(eps), eY, {
      color: "#6d28d9",
      r: 12,
      hitR: 26,
      label: "ε",
      pulse: true,
      attrs: { "aria-label": "Drag differential privacy budget epsilon" },
      onDrag: {
        onMove: (px) => {
          eps = pxToEps(px);
          ctx.sfx.tone(240 + eps * 90, 0.04);
          render();
        },
      },
    });

    function lapPdf(y, center, b) {
      return (1 / (2 * b)) * Math.exp(-Math.abs(y - center) / b);
    }

    function render() {
      layer.replaceChildren();
      const b = 1 / eps; // sensitivity 1 / epsilon
      const rmse = Math.SQRT2 * b;
      const maxRatio = Math.exp(eps);
      const peak = 1 / (2 * b);

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      for (let y = 7; y <= 14; y++) {
        ctx.shape(layer, "text", { x: toPx(y), y: baseY + 20, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, y);
      }

      const dPts = [];
      const dpPts = [];
      for (let i = 0; i <= 110; i++) {
        const y = 6 + (i / 110) * 9;
        dPts.push([toPx(y), baseY - (lapPdf(y, fD, b) / peak) * chartH]);
        dpPts.push([toPx(y), baseY - (lapPdf(y, fDp, b) / peak) * chartH]);
      }

      ctx.shape(layer, "path", { d: pathFromPoints([[minX, baseY], ...dPts, [maxX, baseY]]) + " Z", fill: "var(--stat-svg-blue-fill)" });
      ctx.shape(layer, "path", { d: pathFromPoints(dPts), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3.2 });
      ctx.shape(layer, "path", { d: pathFromPoints(dpPts), fill: "none", stroke: "var(--stat-svg-amber)", "stroke-width": 3, "stroke-dasharray": "6 4" });

      ctx.shape(layer, "text", { x: 320, y: 38, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `ε = ${fmt(eps, 2)} · Max Likelihood Ratio e^ε = ${fmt(maxRatio, 2)}× · Noise RMSE = ±${fmt(rmse, 2)}`);

      ctx.shape(layer, "rect", { x: eX0, y: eY - 5, width: eX1 - eX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(layer, "rect", { x: eX0, y: eY - 5, width: Math.max(8, epsToPx(eps) - eX0), height: 10, rx: 5, fill: "var(--stat-svg-violet)" });
      ctx.shape(layer, "text", { x: 320, y: eY - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-violet)" }, `Drag Privacy Budget ε = ${fmt(eps, 2)} (Smaller = Stronger Privacy)`);
      moveHandle(eHandle, epsToPx(eps), eY);

      ctx.status(`Neighboring databases D (10) and D' (11) stay indistinguishable up to factor e^ε = ${fmt(maxRatio, 2)}!`);
      addReadout(ctx, [
        ["Privacy Budget (ε)", fmt(eps, 2), "var(--stat-svg-violet)"],
        ["Max Odds Ratio (e^ε)", `${fmt(maxRatio, 2)}×`, "var(--stat-svg-blue)"],
        ["Laplace Scale (b=1/ε)", fmt(b, 2)],
        ["Expected Noise RMSE", `±${fmt(rmse, 2)}`, "var(--stat-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🔒 Strong Privacy (ε=0.3)", () => { eps = 0.3; ctx.sfx.pop(); render(); }, { className: "stat-btn-violet" }),
      ctx.btn("⚖️ Balanced (ε=1.0)", () => { eps = 1.0; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("🎯 High Utility (ε=2.5)", () => { eps = 2.5; ctx.sfx.pop(); render(); }, { className: "stat-btn-sky" }),
    ]);

    render();
  }

  // 7.7: High-Dimensional Marchenko-Pastur Covariance Spectra (<canvas> + Jacobi Eigensolver) (PhD)
  function mountMarchenkoPastur(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints, randNorm, createCanvasStage, cssVar } = L();
    const { canvas, g2d, svg, w, h } = createCanvasStage(ctx, "Marchenko-Pastur eigenvalue spectrum of high-dimensional random covariance matrix");

    let gamma = 0.40; // aspect ratio p / n
    let eigvals = [];

    const minX = 64;
    const maxX = 576;
    const baseY = 300;
    const chartH = 212;
    const maxLam = 4.2;
    const toPx = (lam) => minX + (clamp(lam, 0, maxLam) / maxLam) * (maxX - minX);

    const gX0 = 120;
    const gX1 = 520;
    const gY = 354;
    const gToPx = (g) => gX0 + ((g - 0.08) / 0.87) * (gX1 - gX0);
    const pxToG = (px) => clamp(Math.round((0.08 + ((px - gX0) / (gX1 - gX0)) * 0.87) * 20) / 20, 0.08, 0.95);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gHandle = ctx.handle(handleLayer, gToPx(gamma), gY, {
      color: "#0369a1",
      r: 12,
      hitR: 26,
      label: "γ",
      pulse: true,
      attrs: { "aria-label": "Drag high-dimensional ratio gamma = p/n" },
      onDrag: {
        onMove: (px) => {
          const next = pxToG(px);
          if (next !== gamma) {
            gamma = next;
            sampleSpectrum();
            ctx.sfx.tone(240 + gamma * 220, 0.04);
          }
        },
      },
    });

    // Symmetric Jacobi eigenvalue solver for p=24 sample covariance matrix
    function jacobiEigenvalues(M) {
      const p = M.length;
      const A = M.map((r) => r.slice());
      for (let sweep = 0; sweep < 28; sweep++) {
        let maxOff = 0, ip = 0, iq = 1;
        for (let i = 0; i < p; i++) {
          for (let j = i + 1; j < p; j++) {
            const v = Math.abs(A[i][j]);
            if (v > maxOff) { maxOff = v; ip = i; iq = j; }
          }
        }
        if (maxOff < 1e-6) break;
        const app = A[ip][ip], aqq = A[iq][iq], apq = A[ip][iq];
        const tau = (aqq - app) / (2 * apq);
        const t = tau >= 0 ? 1 / (tau + Math.sqrt(1 + tau * tau)) : -1 / (-tau + Math.sqrt(1 + tau * tau));
        const c = 1 / Math.sqrt(1 + t * t);
        const s = t * c;
        A[ip][ip] = app - t * apq;
        A[iq][iq] = aqq + t * apq;
        A[ip][iq] = 0;
        A[iq][ip] = 0;
        for (let k = 0; k < p; k++) {
          if (k === ip || k === iq) continue;
          const akp = A[k][ip], akq = A[k][iq];
          A[k][ip] = A[ip][k] = c * akp - s * akq;
          A[k][iq] = A[iq][k] = s * akp + c * akq;
        }
      }
      return Array.from({ length: p }, (_, i) => A[i][i]).sort((a, b) => a - b);
    }

    function sampleSpectrum() {
      const p = 24;
      const n = Math.max(p + 1, Math.round(p / gamma));
      const X = Array.from({ length: n }, () => Array.from({ length: p }, () => randNorm()));
      const Smat = Array.from({ length: p }, () => Array(p).fill(0));
      for (let i = 0; i < p; i++) {
        for (let j = i; j < p; j++) {
          let sum = 0;
          for (let r = 0; r < n; r++) sum += X[r][i] * X[r][j];
          Smat[i][j] = Smat[j][i] = sum / n;
        }
      }
      eigvals = jacobiEigenvalues(Smat);
      render();
    }

    function mpDensity(lam, g) {
      const lp = (1 + Math.sqrt(g)) ** 2;
      const lm = (1 - Math.sqrt(g)) ** 2;
      if (lam <= lm || lam >= lp) return 0;
      return Math.sqrt((lp - lam) * (lam - lm)) / (2 * Math.PI * g * lam);
    }

    function render() {
      layer.replaceChildren();
      const lp = (1 + Math.sqrt(gamma)) ** 2;
      const lm = (1 - Math.sqrt(gamma)) ** 2;

      const bins = 24;
      const counts = Array(bins).fill(0);
      for (const ev of eigvals) {
        const b = clamp(Math.floor((ev / maxLam) * bins), 0, bins - 1);
        counts[b]++;
      }
      const binW = maxLam / bins;
      const empDens = counts.map((c) => c / (eigvals.length * binW));

      let peakD = 0.6;
      for (let i = 1; i < 120; i++) peakD = Math.max(peakD, mpDensity((i / 120) * maxLam, gamma));
      peakD = Math.max(peakD, ...empDens);

      const bw = (maxX - minX) / bins;
      if (g2d) {
        g2d.clearRect(0, 0, w, h);
        const col = cssVar(canvas, "--stat-svg-blue", "#0369a1");
        g2d.fillStyle = col;
        g2d.globalAlpha = 0.55;
        empDens.forEach((d, i) => {
          if (!d) return;
          const bh = (d / peakD) * chartH;
          g2d.fillRect(minX + i * bw + 1, baseY - bh, bw - 2, bh);
        });
        g2d.globalAlpha = 1;
      }

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      for (let l = 0; l <= 4; l++) {
        ctx.shape(layer, "text", { x: toPx(l), y: baseY + 20, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, l);
      }
      ctx.shape(layer, "line", { x1: toPx(1), y1: 68, x2: toPx(1), y2: baseY, stroke: "var(--stat-svg-mint)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      const mpPts = [];
      for (let i = 0; i <= 140; i++) {
        const lam = (i / 140) * maxLam;
        mpPts.push([toPx(lam), baseY - (mpDensity(lam, gamma) / peakD) * chartH]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(mpPts), fill: "none", stroke: "var(--stat-svg-amber)", "stroke-width": 3.5 });

      ctx.shape(layer, "text", { x: 320, y: 36, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `True Σ = I (All λ = 1) · Sample Spread [λ₋=${fmt(lm, 2)}, λ₊=${fmt(lp, 2)}]`);

      ctx.shape(layer, "rect", { x: gX0, y: gY - 5, width: gX1 - gX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(layer, "rect", { x: gX0, y: gY - 5, width: Math.max(8, gToPx(gamma) - gX0), height: 10, rx: 5, fill: "var(--stat-svg-blue)" });
      ctx.shape(layer, "text", { x: 320, y: gY - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-blue)" }, `Drag Aspect Ratio γ = p/n = ${fmt(gamma, 2)} (n ≈ ${Math.round(24 / gamma)})`);
      moveHandle(gHandle, gToPx(gamma), gY);

      ctx.status(`Even when true Σ = I, high-dimensional sample eigenvalues smear across [${fmt(lm, 2)}, ${fmt(lp, 2)}]!`);
      addReadout(ctx, [
        ["Aspect Ratio (γ = p/n)", fmt(gamma, 2), "var(--stat-svg-blue)"],
        ["MP Bulk [λ₋, λ₊]", `[${fmt(lm, 2)}, ${fmt(lp, 2)}]`, "var(--stat-svg-amber)"],
        ["Sample Min/Max λ", `${fmt(eigvals[0], 2)} .. ${fmt(eigvals[eigvals.length - 1], 2)}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎲 New Matrix (p=24)", () => { sampleSpectrum(); ctx.sfx.chime(); }, { primary: true }),
      ctx.btn("Low Dim γ=0.10", () => { gamma = 0.10; sampleSpectrum(); ctx.sfx.pop(); }, { className: "stat-btn-mint" }),
      ctx.btn("High Dim γ=0.85", () => { gamma = 0.85; sampleSpectrum(); ctx.sfx.whoosh(); }, { className: "stat-btn-coral" }),
    ]);

    sampleSpectrum();
  }

  // 7.8: Double Machine Learning (DML) Neyman Orthogonality (PhD)
  function mountDoubleMl(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow } = L();
    const svg = ctx.svg("Residualized scatter plot comparing biased naive ML plugin vs Neyman-orthogonal Double ML", "0 0 640 400");
    ctx.stage.append(svg);

    const trueTheta = 1.5;
    let regBias = 0.55; // shrinkage bias in nuisance estimator ghat(Z)
    let mode = "dml"; // dml | naive

    // Synthetic confounded data: Z -> W, Z -> Y, true W -> Y slope = 1.5
    const rows = Array.from({ length: 18 }, (_, i) => {
      const z = -1.7 + (i / 17) * 3.4;
      const wTil = (((i * 29) % 13) - 6) * 0.22;
      const w = 0.85 * z + wTil;
      const eps = (((i * 19) % 11) - 5) * 0.12;
      const y = trueTheta * w + 1.4 * z + eps;
      return { z, w, y, wTil, eps };
    });

    const bX0 = 120;
    const bX1 = 520;
    const bY = 354;
    const bToPx = (b) => bX0 + (b / 0.9) * (bX1 - bX0);
    const pxToB = (px) => clamp(Math.round(((px - bX0) / (bX1 - bX0)) * 0.9 * 20) / 20, 0, 0.9);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bHandle = ctx.handle(handleLayer, bToPx(regBias), bY, {
      color: "#b45309",
      r: 12,
      hitR: 26,
      label: "λ",
      pulse: true,
      attrs: { "aria-label": "Drag ML nuisance regularization bias lambda" },
      onDrag: {
        onMove: (px) => {
          regBias = pxToB(px);
          ctx.sfx.tone(240 + regBias * 260, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      // Left plot: Residualized W_tilde vs Y_tilde (when DML) or Y - ghat(Z) vs W (when Naive)
      const pts = rows.map((r) => {
        const gHat = (1 - regBias) * (trueTheta * 0.85 + 1.4) * r.z;
        const mHat = (1 - regBias) * 0.85 * r.z;
        if (mode === "naive") {
          return [r.w, r.y - gHat];
        }
        return [r.w - mHat, r.y - gHat];
      });

      const num = pts.reduce((s, p) => s + p[0] * p[1], 0);
      const den = Math.max(1e-6, pts.reduce((s, p) => s + p[0] * p[0], 0));
      const estTheta = num / den;

      const minX = 78;
      const maxX = 562;
      const minY = 58;
      const maxY = 298;
      const toPx = (x, y) => [320 + clamp(x, -2.5, 2.5) * 90, 178 - clamp(y, -4.5, 4.5) * 26];

      ctx.shape(layer, "line", { x1: minX, y1: 178, x2: maxX, y2: 178, stroke: "var(--stat-svg-grid)", "stroke-width": 1.6 });
      ctx.shape(layer, "line", { x1: 320, y1: minY, x2: 320, y2: maxY, stroke: "var(--stat-svg-grid)", "stroke-width": 1.6 });

      // True slope 1.5 vs Estimated slope
      const [tx1, ty1] = toPx(-2.0, -2.0 * trueTheta);
      const [tx2, ty2] = toPx(2.0, 2.0 * trueTheta);
      ctx.shape(layer, "line", { x1: tx1, y1: ty1, x2: tx2, y2: ty2, stroke: "var(--stat-svg-mint)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });

      const [ex1, ey1] = toPx(-2.0, -2.0 * estTheta);
      const [ex2, ey2] = toPx(2.0, 2.0 * estTheta);
      ctx.shape(layer, "line", { x1: ex1, y1: ey1, x2: ex2, y2: ey2, stroke: mode === "dml" ? "var(--stat-svg-blue)" : "var(--stat-svg-coral)", "stroke-width": 3.5 });

      pts.forEach(([x, y]) => {
        const [px, py] = toPx(x, y);
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 5.5, fill: mode === "dml" ? "#0369a1" : "#b91c1c", stroke: "#ffffff", "stroke-width": 1.5 });
      });

      const bias = estTheta - trueTheta;
      ctx.shape(layer, "text", { x: 320, y: 36, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: Math.abs(bias) < 0.18 ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)" }, `${mode === "dml" ? "DML Orthogonal" : "Naive Plugin"} θ̂ = ${fmt(estTheta, 2)} (True θ = 1.50)`);

      ctx.shape(layer, "rect", { x: bX0, y: bY - 5, width: bX1 - bX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(layer, "rect", { x: bX0, y: bY - 5, width: Math.max(8, bToPx(regBias) - bX0), height: 10, rx: 5, fill: "var(--stat-svg-amber)" });
      ctx.shape(layer, "text", { x: 320, y: bY - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-amber)" }, `Drag ML Regularization Shrinkage λ = ${fmt(regBias, 2)}`);
      moveHandle(bHandle, bToPx(regBias), bY);

      ctx.status(
        mode === "dml"
          ? `Orthogonalizing BOTH Ỹ and W̃ cancels first-order ML bias (error = ${fmt(bias, 2)})!`
          : `Naive plugin leaves nuisance bias ${fmt(bias, 2)} from regularized ĝ(Z)! Switch to Double ML!`,
        Math.abs(bias) < 0.18 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Estimator", mode === "dml" ? "Double ML (Ỹ ~ W̃)" : "Naive Plugin (Y−ĝ ~ W)"],
        ["Estimated θ̂", fmt(estTheta, 3), Math.abs(bias) < 0.18 ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)"],
        ["True Causal θ", "1.500", "var(--stat-svg-mint)"],
        ["Regularization Bias", `${bias >= 0 ? "+" : ""}${fmt(bias, 3)}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "dml", label: "Double ML (Orthogonal)" },
          { value: "naive", label: "Naive ML Plugin" },
        ],
        mode,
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
      id: "wasserstein-optimal-transport",
      tier: "phd",
      icon: "🚚",
      title: "Wasserstein Optimal Transport",
      prompt: "Slide distribution Q away from P — watch KL explode to ∞ while Earth-Mover W₁ grows smoothly!",
      speech: {
        en: "Slide distribution Q away from P to see why Wasserstein optimal transport gives smooth distances even when supports do not overlap!",
        fr: "Fais glisser la loi Q loin de P pour voir la distance de Wasserstein rester lisse quand KL explose !",
        zh: "把分布 Q 拖离 P，看看当支撑集不重叠时 KL 散度如何爆炸，而 Wasserstein 推土机距离保持平滑！",
        yue: "將分佈 Q 拉離 P，睇下支撐唔重疊時 KL 點樣爆炸，而 Wasserstein 距離依然平滑！",
      },
      biggerIdea: {
        summary: "Kullback-Leibler divergence compares log density ratios pointwise, blowing up when P and Q barely overlap. Optimal Transport (Wasserstein-1) measures the minimum work to slide P's mass horizontally onto Q's mass.",
        formula: "W₁(P, Q) = ∫₀¹ |F_P⁻¹(u) − F_Q⁻¹(u)| du",
        note: "Smooth Wasserstein gradients power generative modeling (WGANs) and distributional robustness.",
      },
      mount: (ctx) => mountWassersteinOt(L().wrapCtx(ctx)),
    },
    {
      id: "fisher-rao-info-geometry",
      tier: "phd",
      icon: "🌐",
      title: "Information Geometry & Fisher-Rao",
      prompt: "Drag P₂ in the (μ, σ) half-plane — see why the shortest Fisher-Rao geodesic arches up into wider σ!",
      speech: {
        en: "Drag Gaussian P2 across the upper half-plane to watch the hyperbolic Fisher-Rao geodesic bend upward!",
        fr: "Déplace P2 dans le demi-plan de Poincaré pour voir la géodésique de Fisher-Rao s’incurver vers les grands écarts-types !",
        zh: "在均值-标准差上半平面拖动高斯分布 P2，观察双曲空间中向上拱起的 Fisher-Rao 测地线！",
        yue: "喺上半平面拉動高斯分佈 P2，睇下雙曲空間入面向上彎曲嘅 Fisher-Rao 測地線！",
      },
      biggerIdea: {
        summary: "Equipped with the Fisher information metric gᵢⱼ = E[∂ᵢℓ ∂ⱼℓ], the Normal family N(μ, σ²) is a negatively curved Poincaré hyperbolic plane. Moving horizontally across means is cheaper after first widening σ!",
        formula: "ds² = (dμ² + 2 dσ²) / σ²",
        note: "Natural gradient descent follows Fisher-Rao geodesics instead of naive Euclidean parameter steps.",
      },
      mount: (ctx) => mountFisherRaoGeometry(L().wrapCtx(ctx)),
    },
    {
      id: "conformal-prediction",
      tier: "phd",
      icon: "🎁",
      title: "Conformal Prediction Intervals",
      prompt: "Drag test point X* and step coverage 1−α — get guaranteed intervals without assuming Normal noise!",
      speech: {
        en: "Drag test point X star and adjust target coverage to see conformal prediction build distribution-free error bands!",
        fr: "Déplace le point de test et choisis la couverture pour voir la prédiction conforme sans hypothèse paramétrique !",
        zh: "拖动测试点 X* 并切换覆盖率，看看保形预测如何在不做分布假设下给出有限样本覆盖保证！",
        yue: "拉動測試點 X* 同切換覆蓋率，睇下保形預測點樣唔靠參數假設都保證覆蓋率！",
      },
      biggerIdea: {
        summary: "Split Conformal Prediction ranks calibration residuals |Yᵢ − f̂(Xᵢ)| and uses their (1−α)(1 + 1/n) quantile q̂. By exchangeability, the new test point falls inside f̂(X*) ± q̂ with probability at least 1 − α!",
        formula: "P(Y_{n+1} ∈ f̂(X_{n+1}) ± q̂_{1−α}) ≥ 1 − α",
        note: "Works on top of linear models, random forests, or deep neural networks!",
      },
      mount: (ctx) => mountConformalPrediction(L().wrapCtx(ctx)),
    },
    {
      id: "minimax-le-cam",
      tier: "phd",
      icon: "⚔️",
      title: "Minimax Lower Bounds (Le Cam)",
      prompt: "Slide hypothesis θ₁ toward θ₀ — when overlap 1 − TV is large, NO estimator can avoid minimax error!",
      speech: {
        en: "Slide hypothesis theta one close to theta zero to see how distribution overlap enforces a fundamental minimax error floor!",
        fr: "Rapproche l’hypothèse thêta un de thêta zéro pour voir le recouvrement imposer une borne minimax infranchissable !",
        zh: "把备择假设 θ₁ 拖向 θ₀，看看两个分布的重叠面积如何强迫任何估计量都无法逃避的极小极大下界！",
        yue: "將假設 θ₁ 拉近 θ₀，睇下兩個分佈重疊點樣設下極小極大誤差下限！",
      },
      biggerIdea: {
        summary: "Le Cam's Two-Point Method reduces estimation to testing two close models P₀ⁿ vs P₁ⁿ separated by Δ. Any estimator must suffer worst-case risk at least (Δ/2)(1 − TV(P₀ⁿ, P₁ⁿ)), pinning the optimal 1/√n parametric rate.",
        formula: "inf_θ̂ sup_P E|θ̂ − θ| ≥ (Δ / 2)(1 − TV(P₀ⁿ, P₁ⁿ))",
        note: "Choosing Δ ~ 1/√n balances separation Δ against statistical distinguishability 1 − TV!",
      },
      mount: (ctx) => mountMinimaxLeCam(L().wrapCtx(ctx)),
    },
    {
      id: "u-statistics-jackknife",
      tier: "phd",
      icon: "🔪",
      title: "U-Statistics & Jackknife Asymptotics",
      prompt: "Compare biased plug-in variance against pairwise U-statistics and leave-one-out Jackknife pseudovalues!",
      speech: {
        en: "Inspect leave-one-out jackknife pseudovalues and see how they strip bias from plug-in estimators to match U-statistics!",
        fr: "Observe les pseudo-valeurs jackknife qui éliminent le biais d’ordre un sur n des estimateurs empiriques !",
        zh: "观察留一法刀切伪值如何消除插件估计量的偏差，从而与对称 U 统计量完全吻合！",
        yue: "睇下留一法刀切偽值點樣消除偏差，令結果同 U 統計量一致！",
      },
      biggerIdea: {
        summary: "Hoeffding's U-statistics average a symmetric kernel over all subsets (like ½(Xᵢ − Xⱼ)² for variance). Quenouille's Jackknife achieves the same O(1/n) bias cancellation automatically via leave-one-out resampling.",
        formula: "θ̂_jack = n θ̂ − (n − 1) θ̄_{(·)} · U_n = C(n,2)⁻¹ ∑ ½(Xᵢ − Xⱼ)²",
        note: "Pseudovalues also furnish a distribution-free standard error estimate!",
      },
      mount: (ctx) => mountUStatsJackknife(L().wrapCtx(ctx)),
    },
    {
      id: "differential-privacy-laplace",
      tier: "phd",
      icon: "🔒",
      title: "Differential Privacy (ε-Laplace)",
      prompt: "Drag privacy budget ε to trade query accuracy against indistinguishable Laplace curves for D vs D'!",
      speech: {
        en: "Drag privacy budget epsilon to watch the Laplace noise curves overlap and protect every individual row!",
        fr: "Fais glisser le budget de confidentialité epsilon pour équilibrer bruit de Laplace et précision de requête !",
        zh: "拖动隐私预算 ε，看看拉普拉斯噪声机制如何在保护单个样本隐私与保持查询精度之间权衡！",
        yue: "拉動私隱預算 ε，睇下 Laplace 雜訊點樣喺保護個人紀錄同準確度之間取捨！",
      },
      biggerIdea: {
        summary: "An algorithm M is ε-differentially private if adding or removing any single person shifts output probabilities by at most e^ε. Adding Laplace(Δf / ε) noise guarantees privacy without hiding population trends.",
        formula: "P(M(D) ∈ S) ≤ e^ε P(M(D') ∈ S) · Scale b = Δf / ε",
        note: "Halving ε doubles privacy strength and doubles expected noise scale b.",
      },
      mount: (ctx) => mountDifferentialPrivacy(L().wrapCtx(ctx)),
    },
    {
      id: "marchenko-pastur-spectra",
      tier: "phd",
      icon: "🌈",
      title: "High-Dim Marchenko-Pastur Spectra",
      prompt: "Drag aspect ratio γ = p/n toward 1 — watch isotropic Σ = I sample eigenvalues smear across [λ₋, λ₊]!",
      speech: {
        en: "Drag the dimension-to-sample ratio gamma toward one to watch random covariance eigenvalues spread across the Marchenko-Pastur bulk!",
        fr: "Fais glisser le ratio p sur n vers un pour voir le spectre empirique s’étaler selon la loi de Marchenko-Pastur !",
        zh: "把维数样本比 γ = p/n 拖向 1，观察高维纯噪声协方差矩阵的特征值如何按 Marchenko-Pastur 律铺开！",
        yue: "將維數樣本比 γ = p/n 拉向 1，睇下高維協方差特徵值點樣按 Marchenko-Pastur 律擴散！",
      },
      biggerIdea: {
        summary: "When dimension p grows alongside sample size n (γ = p/n), the sample covariance matrix S = XᵀX/n is NOT close to true Σ = I! Its eigenvalues spread smoothly across [(1−√γ)², (1+√γ)²] according to the Marchenko-Pastur law.",
        formula: "λ_± = σ² (1 ± √γ)²,   γ = p / n ∈ (0, 1)",
        note: "Only eigenvalues popping outside λ₊ signal true spiked structure above high-dimensional noise!",
      },
      mount: (ctx) => mountMarchenkoPastur(L().wrapCtx(ctx)),
    },
    {
      id: "double-machine-learning",
      tier: "phd",
      icon: "⚖️",
      title: "Double Machine Learning Orthogonality",
      prompt: "Drag ML shrinkage λ and toggle Double ML vs Naive Plugin — see why residualizing both Y and W kills bias!",
      speech: {
        en: "Drag machine learning shrinkage and compare naive plugin estimation against Neyman-orthogonal Double Machine Learning!",
        fr: "Compare l’estimateur naïf au Double Machine Learning orthogonal de Neyman sous biais de régularisation !",
        zh: "拖动机器学习正则化偏差并对比朴素代入与双重机器学习，看看双向残差正交化为何能消除偏差！",
        yue: "拉動正則化偏差同比較雙重機器學習，睇下點解雙向殘差正交化可以消除偏差！",
      },
      biggerIdea: {
        summary: "Plugging regularized ML predictions ĝ(Z) naively into Y − ĝ(Z) ≈ θW leaks first-order regularization bias into θ̂. Partialling out BOTH Ỹ = Y − ĝ(Z) and W̃ = W − m̂(Z) satisfies Neyman orthogonality, making θ̂_DML √n-consistent!",
        formula: "θ̂_DML = (∑ W̃ᵢ Ỹᵢ) / (∑ W̃ᵢ²) · Error ∝ ||ĝ − g|| · ||m̂ − m||",
        note: "Multiplying two o(n^{−1/4}) ML errors yields o(n^{−1/2}) causal inference error!",
      },
      mount: (ctx) => mountDoubleMl(L().wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("statistics", "u7-phd-frontiers", chapters);
  }
})();
