/* Unit 3 (High School): Normal, Regression, Bayes, Z-Scores, Anscombe, Chi-Square & Simpson's Paradox — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const L = () => window.StatisticsLab;

  // 3.1: Normal, Binomial & Poisson Explorer
  function mountDistributions(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints, normPdf } = L();
    const svg = ctx.svg("Normal bell curve with 68-95-99.7 bands, Binomial, and Poisson distributions", "0 0 640 400");
    ctx.stage.append(svg);

    let dist = "normal";
    let mu = 0;
    let sigma = 1.0;
    let binN = 12;
    let binP = 0.5;
    let lam = 4;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const minX = 66;
    const maxX = 574;
    const baseY = 322;
    const normToPx = (x) => 320 + x * 62;
    const pxToMu = (px) => clamp(Math.round(((px - 320) / 62) * 10) / 10, -2, 2);
    const sigToY = (s) => clamp(baseY - normPdf(0, 0, s) * 290, 56, 260);
    const yToSig = (py) => clamp(Math.round((1 / (Math.max(0.08, (baseY - py) / 290) * Math.sqrt(2 * Math.PI))) * 10) / 10, 0.5, 1.8);

    const peakHandle = ctx.handle(handleLayer, normToPx(mu), sigToY(sigma), {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "μ",
      pulse: true,
      attrs: { "aria-label": "Drag bell peak to change mean and standard deviation" },
      onDrag: {
        onMove: (px, py) => {
          if (dist === "normal") {
            mu = pxToMu(px);
            sigma = yToSig(py);
          } else if (dist === "binomial") {
            binP = clamp(Math.round(((px - minX) / (maxX - minX)) * 10) / 10, 0.1, 0.9);
          } else {
            lam = clamp(Math.round(((px - minX) / (maxX - minX)) * 11 + 1), 1, 12);
          }
          ctx.sfx.tone(260 + (mu + 2) * 40, 0.05);
          render();
        },
      },
    });

    function choose(n, k) {
      let res = 1;
      for (let i = 1; i <= k; i++) res = (res * (n - i + 1)) / i;
      return res;
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.5 });

      if (dist === "normal") {
        const bands = [
          [3, "rgba(2, 132, 199, 0.14)"],
          [2, "rgba(2, 132, 199, 0.24)"],
          [1, "rgba(2, 132, 199, 0.38)"],
        ];
        bands.forEach(([k, fill]) => {
          const pts = [];
          const xLo = clamp(mu - k * sigma, -4, 4);
          const xHi = clamp(mu + k * sigma, -4, 4);
          pts.push([normToPx(xLo), baseY]);
          for (let i = 0; i <= 40; i++) {
            const x = xLo + (i / 40) * (xHi - xLo);
            pts.push([normToPx(x), Math.max(44, baseY - normPdf(x, mu, sigma) * 290)]);
          }
          pts.push([normToPx(xHi), baseY]);
          ctx.shape(plotLayer, "path", { d: pathFromPoints(pts) + " Z", fill });
        });

        const curve = [];
        for (let i = 0; i <= 100; i++) {
          const x = -4 + (i / 100) * 8;
          curve.push([normToPx(x), Math.max(44, baseY - normPdf(x, mu, sigma) * 290)]);
        }
        ctx.shape(plotLayer, "path", { d: pathFromPoints(curve), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3.5 });

        for (let x = -4; x <= 4; x++) {
          const px = normToPx(x);
          ctx.shape(plotLayer, "line", { x1: px, y1: baseY - 5, x2: px, y2: baseY + 5, stroke: "var(--stat-svg-ink)", "stroke-width": 1.5 });
          ctx.shape(plotLayer, "text", { x: px, y: baseY + 24, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, x);
        }

        ctx.shape(
          plotLayer,
          "text",
          { x: 320, y: 40, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--stat-svg-blue)" },
          "Empirical Rule: 68% (±1σ) · 95% (±2σ) · 99.7% (±3σ)",
        );

        moveHandle(peakHandle, normToPx(mu), sigToY(sigma), "#0369a1");
        const lbl = peakHandle.querySelector("text");
        if (lbl) lbl.textContent = "μ";

        ctx.status(`Drag the peak left/right for μ (${fmt(mu, 1)}) and up/down for σ (${fmt(sigma, 1)})!`);
        addReadout(ctx, [
          ["Distribution", `Normal N(${fmt(mu, 1)}, ${fmt(sigma, 1)}²)`],
          ["68% Band (±1σ)", `[${fmt(mu - sigma, 1)}, ${fmt(mu + sigma, 1)}]`, "var(--stat-svg-blue)"],
          ["95% Band (±2σ)", `[${fmt(mu - 2 * sigma, 1)}, ${fmt(mu + 2 * sigma, 1)}]`],
        ]);
      } else if (dist === "binomial") {
        const probs = Array.from({ length: binN + 1 }, (_, k) => choose(binN, k) * Math.pow(binP, k) * Math.pow(1 - binP, binN - k));
        const maxP = Math.max(0.15, ...probs);
        const w = (maxX - minX) / (binN + 1);
        probs.forEach((p, k) => {
          const h = (p / maxP) * 230;
          const bx = minX + k * w + 3;
          ctx.shape(plotLayer, "rect", {
            x: bx,
            y: baseY - h,
            width: Math.max(8, w - 6),
            height: h,
            rx: 5,
            fill: "#059669",
            stroke: "var(--stat-svg-ink)",
            "stroke-width": 1.2,
          });
          if (binN <= 12 || k % 2 === 0) {
            ctx.shape(plotLayer, "text", { x: bx + Math.max(4, (w - 6) / 2), y: baseY + 22, "text-anchor": "middle", "font-size": 11.5, fill: "var(--stat-svg-ink)" }, k);
          }
        });
        const mean = binN * binP;
        const sd = Math.sqrt(binN * binP * (1 - binP));
        const hx = minX + binP * (maxX - minX);
        moveHandle(peakHandle, hx, baseY, "#0f6e56");
        const lbl = peakHandle.querySelector("text");
        if (lbl) lbl.textContent = "p";
        ctx.status(`Binomial(${binN}, p=${fmt(binP, 1)}): drag p along the axis to tilt coin odds!`);
        addReadout(ctx, [
          ["Distribution", `Binomial(n=${binN}, p=${fmt(binP, 1)})`],
          ["Mean (np)", fmt(mean), "var(--stat-svg-mint)"],
          ["Std Dev √(npq)", fmt(sd)],
        ]);
      } else {
        const maxK = 18;
        const probs = [];
        let fact = 1;
        for (let k = 0; k <= maxK; k++) {
          if (k > 1) fact *= k;
          probs.push((Math.pow(lam, k) * Math.exp(-lam)) / fact);
        }
        const maxP = Math.max(0.15, ...probs);
        const w = (maxX - minX) / (maxK + 1);
        probs.forEach((p, k) => {
          const h = (p / maxP) * 230;
          const bx = minX + k * w + 2;
          ctx.shape(plotLayer, "rect", {
            x: bx,
            y: baseY - h,
            width: Math.max(8, w - 4),
            height: h,
            rx: 5,
            fill: "#7c3aed",
            stroke: "var(--stat-svg-ink)",
            "stroke-width": 1.2,
          });
          if (k % 2 === 0) {
            ctx.shape(plotLayer, "text", { x: bx + Math.max(4, (w - 4) / 2), y: baseY + 22, "text-anchor": "middle", "font-size": 11, fill: "var(--stat-svg-ink)" }, k);
          }
        });
        const hx = minX + ((lam - 1) / 11) * (maxX - minX);
        moveHandle(peakHandle, hx, baseY, "#6d28d9");
        const lbl = peakHandle.querySelector("text");
        if (lbl) lbl.textContent = "λ";
        ctx.status(`Poisson(λ=${lam}): drag λ right — notice Mean = Variance = ${lam}!`);
        addReadout(ctx, [
          ["Distribution", `Poisson(λ = ${lam})`],
          ["Mean (λ)", String(lam), "var(--stat-svg-violet)"],
          ["Std Dev (√λ)", fmt(Math.sqrt(lam))],
        ]);
      }
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "normal", label: "Bell (Normal)" },
          { value: "binomial", label: "Coins (Binom)" },
          { value: "poisson", label: "Drops (Pois)" },
        ],
        dist,
        (v) => {
          dist = v;
          render();
        },
      ),
    ]);

    ctrlRow(ctx, [
      ctx.btn("Reset Center", () => {
        mu = 0;
        sigma = 1.0;
        binN = 12;
        binP = 0.5;
        lam = 4;
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-sky" }),
      ctx.btn("Toggle n (8 ↔ 16)", () => {
        dist = "binomial";
        binN = binN === 16 ? 8 : 16;
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-mint" }),
    ]);

    render();
  }

  // 3.2: Correlation & OLS Regression Dragger
  function mountOlsRegression(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow } = L();
    const svg = ctx.svg("Scatter plot with ordinary least squares line, R squared, and residual squares", "0 0 640 400");
    ctx.stage.append(svg);

    const fixedPts = [
      [1.2, 1.8],
      [2.1, 2.7],
      [3.0, 3.2],
      [4.2, 4.4],
      [5.1, 5.0],
      [6.2, 6.4],
      [7.4, 7.1],
    ];
    let dragPt = [8.5, 8.2];
    let showSquares = true;

    const minX = 96;
    const maxX = 544;
    const maxY = 336;
    const minY = 56;
    const toPx = (x, y) => [minX + (x / 10) * (maxX - minX), maxY - (y / 10) * (maxY - minY)];
    const toData = (px, py) => [
      clamp(Math.round(((px - minX) / (maxX - minX)) * 10 * 5) / 5, 0.5, 9.5),
      clamp(Math.round(((maxY - py) / (maxY - minY)) * 10 * 5) / 5, 0.5, 9.5),
    ];

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const [hx0, hy0] = toPx(dragPt[0], dragPt[1]);
    const ptHandle = ctx.handle(handleLayer, hx0, hy0, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag scatter point to tilt regression line" },
      onDrag: {
        onMove: (px, py) => {
          dragPt = toData(px, py);
          ctx.sfx.tone(280 + dragPt[1] * 25, 0.05);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const pts = [...fixedPts, dragPt];

      ctx.shape(plotLayer, "line", { x1: minX, y1: maxY, x2: maxX, y2: maxY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.5 });
      ctx.shape(plotLayer, "line", { x1: minX, y1: minY, x2: minX, y2: maxY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.5 });
      for (let t = 0; t <= 10; t += 2) {
        const [tx] = toPx(t, 0);
        const [, ty] = toPx(0, t);
        ctx.shape(plotLayer, "text", { x: tx, y: maxY + 22, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, t);
        ctx.shape(plotLayer, "text", { x: minX - 18, y: ty + 4, "text-anchor": "end", "font-size": 12, fill: "var(--stat-svg-ink)" }, t);
      }

      const n = pts.length;
      const mx = pts.reduce((s, p) => s + p[0], 0) / n;
      const my = pts.reduce((s, p) => s + p[1], 0) / n;
      let sxx = 0;
      let syy = 0;
      let sxy = 0;
      for (const [x, y] of pts) {
        sxx += (x - mx) ** 2;
        syy += (y - my) ** 2;
        sxy += (x - mx) * (y - my);
      }
      const slope = sxx > 1e-9 ? sxy / sxx : 0;
      const intercept = my - slope * mx;
      const r = sxx > 1e-9 && syy > 1e-9 ? sxy / Math.sqrt(sxx * syy) : 0;
      const r2 = r * r;
      let sse = 0;

      pts.forEach(([x, y]) => {
        const yhat = slope * x + intercept;
        const err = y - yhat;
        sse += err * err;
        const [px, py] = toPx(x, y);
        const [, pyhat] = toPx(x, yhat);
        const side = Math.abs(py - pyhat);
        if (showSquares && side > 2) {
          const sqX = clamp(px, minX, maxX - side);
          const sqY = Math.min(py, pyhat);
          ctx.shape(plotLayer, "rect", {
            x: sqX,
            y: sqY,
            width: side,
            height: side,
            fill: "var(--stat-svg-coral-fill)",
            stroke: "var(--stat-svg-coral)",
            "stroke-width": 1.4,
          });
        }
        ctx.shape(plotLayer, "line", { x1: px, y1: py, x2: px, y2: pyhat, stroke: "var(--stat-svg-coral)", "stroke-width": 2 });
      });

      const xStart = slope !== 0 && intercept < 0 ? clamp(-intercept / slope, 0, 10) : slope !== 0 && intercept > 10 ? clamp((10 - intercept) / slope, 0, 10) : 0;
      const xEnd = slope !== 0 && slope * 10 + intercept < 0 ? clamp(-intercept / slope, 0, 10) : slope !== 0 && slope * 10 + intercept > 10 ? clamp((10 - intercept) / slope, 0, 10) : 10;
      const [lx1, ly1] = toPx(xStart, clamp(slope * xStart + intercept, 0, 10));
      const [lx2, ly2] = toPx(xEnd, clamp(slope * xEnd + intercept, 0, 10));
      ctx.shape(plotLayer, "line", { x1: lx1, y1: ly1, x2: lx2, y2: ly2, stroke: "var(--stat-svg-mint)", "stroke-width": 4 });

      fixedPts.forEach(([x, y]) => {
        const [px, py] = toPx(x, y);
        ctx.shape(plotLayer, "circle", { cx: px, cy: py, r: 7.5, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 2 });
      });

      const [hx, hy] = toPx(dragPt[0], dragPt[1]);
      moveHandle(ptHandle, hx, hy);

      ctx.status(
        r2 >= 0.9
          ? `Strong linear fit (R² = ${fmt(r2)}) — tiny red residual squares!`
          : `Watch the red squared errors grow as point (${fmt(dragPt[0], 1)}, ${fmt(dragPt[1], 1)}) pulls the line!`,
        r2 >= 0.9 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["OLS Line", `ŷ = ${fmt(slope)}x ${intercept >= 0 ? "+" : "−"} ${fmt(Math.abs(intercept))}`, "var(--stat-svg-mint)"],
        ["Correlation (r)", fmt(r), "var(--stat-svg-blue)"],
        ["Fit (R²)", `${Math.round(r2 * 100)}% (${fmt(r2)})`],
        ["Sum Squared Errors", fmt(sse), "var(--stat-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🟥 Residual Squares", () => {
        showSquares = !showSquares;
        ctx.sfx.pop();
        render();
      }, { pressed: showSquares, className: "stat-btn-coral" }),
      ctx.btn("↺ Snap to Line", () => {
        dragPt = [8.5, 8.2];
        ctx.sfx.chime();
        render();
      }, { className: "stat-btn-mint" }),
      ctx.btn("📉 Pull Leverage Down", () => {
        dragPt = [9.0, 1.5];
        ctx.sfx.boing();
        render();
      }, { className: "stat-btn-amber" }),
    ]);

    render();
  }

  // 3.3: Bayes' Theorem 1000-Person Grid & Medical Tree
  function mountBayesMedicalTree(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow } = L();
    const svg = ctx.svg("Bayes Theorem 1000-person block grid, probability tree, and positive predictive value", "0 0 640 400");
    ctx.stage.append(svg);

    let prevalence = 0.01;
    let fpr = 0.05;
    let sensitivity = 0.95;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pTrackX0 = 50;
    const pTrackX1 = 290;
    const pTrackY = 356;

    const fTrackX0 = 350;
    const fTrackX1 = 590;
    const fTrackY = 356;

    const prevToPx = (p) => pTrackX0 + ((p - 0.005) / (0.20 - 0.005)) * (pTrackX1 - pTrackX0);
    const pxToPrev = (px) => clamp(Math.round((0.005 + ((px - pTrackX0) / (pTrackX1 - pTrackX0)) * (0.20 - 0.005)) * 200) / 200, 0.005, 0.20);

    const fprToPx = (f) => fTrackX0 + ((f - 0.01) / (0.25 - 0.01)) * (fTrackX1 - fTrackX0);
    const pxToFpr = (px) => clamp(Math.round((0.01 + ((px - fTrackX0) / (fTrackX1 - fTrackX0)) * (0.25 - 0.01)) * 100) / 100, 0.01, 0.25);

    const prevHandle = ctx.handle(handleLayer, prevToPx(prevalence), pTrackY, {
      color: "var(--stat-svg-mint)",
      r: 12,
      hitR: 26,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag base rate prevalence percentage" },
      onDrag: {
        onMove: (px) => {
          const next = pxToPrev(px);
          if (next !== prevalence) {
            prevalence = next;
            ctx.sfx.tone(240 + prevalence * 1200, 0.04);
            render();
          }
        },
      },
    });

    const fprHandle = ctx.handle(handleLayer, fprToPx(fpr), fTrackY, {
      color: "var(--stat-svg-amber)",
      r: 12,
      hitR: 26,
      label: "FP",
      pulse: true,
      attrs: { "aria-label": "Drag false-positive rate percentage" },
      onDrag: {
        onMove: (px) => {
          const next = pxToFpr(px);
          if (next !== fpr) {
            fpr = next;
            ctx.sfx.tone(220 + fpr * 900, 0.04);
            render();
          }
        },
      },
    });

    function allocateBlocks(counts) {
      const exact = counts.map((c) => c / 10);
      const floors = exact.map((v) => Math.floor(v));
      let rem = 100 - floors.reduce((a, b) => a + b, 0);
      const order = exact.map((v, i) => ({ i, frac: v - floors[i] })).sort((a, b) => b.frac - a.frac);
      for (let k = 0; k < rem; k++) floors[order[k].i]++;
      if (counts[0] >= 1 && floors[0] === 0 && floors[3] > 0) {
        floors[0] = 1;
        floors[3] -= 1;
      }
      return floors;
    }

    function render() {
      drawLayer.replaceChildren();

      const nTrait = 1000 * prevalence;
      const nNoTrait = 1000 - nTrait;
      const tp = nTrait * sensitivity;
      const fn = nTrait * (1 - sensitivity);
      const fp = nNoTrait * fpr;
      const tn = nNoTrait * (1 - fpr);
      const posTotal = tp + fp;
      const ppv = posTotal > 1e-9 ? tp / posTotal : 0;

      ctx.shape(drawLayer, "rect", { x: 24, y: 20, width: 282, height: 292, rx: 16, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 165, y: 42, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "100 Blocks = 1,000 People (10 each)");

      const blocks = allocateBlocks([tp, fn, fp, tn]);
      const cellColors = ["var(--stat-svg-tp-fill)", "var(--stat-svg-fn-fill)", "var(--stat-svg-fp-fill)", "var(--stat-svg-tn-fill)"];

      let cursor = 0;
      const gX0 = 42;
      const gY0 = 54;
      const pitch = 25;
      for (let idx = 0; idx < 100; idx++) {
        while (cursor < 3 && idx >= blocks.slice(0, cursor + 1).reduce((a, b) => a + b, 0)) cursor++;
        const row = Math.floor(idx / 10);
        const col = idx % 10;
        ctx.shape(drawLayer, "rect", { x: gX0 + col * pitch, y: gY0 + row * pitch, width: 21, height: 21, rx: 5, fill: cellColors[cursor] });
      }

      ctx.shape(drawLayer, "rect", { x: 318, y: 20, width: 298, height: 292, rx: 16, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 467, y: 42, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "1,000-Person Probability Tree");

      const rootX = 340;
      const rootY = 114;
      const midX = 436;
      const topY = 74;
      const botY = 154;
      const leafX = 532;

      ctx.shape(drawLayer, "line", { x1: rootX + 20, y1: rootY - 6, x2: 386, y2: topY, stroke: "var(--stat-svg-mint)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "line", { x1: rootX + 20, y1: rootY + 6, x2: 386, y2: botY, stroke: "var(--stat-svg-muted)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "line", { x1: 486, y1: topY - 4, x2: leafX - 20, y2: 64, stroke: "var(--stat-svg-mint)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "line", { x1: 486, y1: topY + 6, x2: leafX - 20, y2: 96, stroke: "var(--stat-svg-violet)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: 486, y1: botY - 6, x2: leafX - 20, y2: 134, stroke: "var(--stat-svg-amber)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "line", { x1: 486, y1: botY + 4, x2: leafX - 20, y2: 168, stroke: "var(--stat-svg-muted)", "stroke-width": 2 });

      ctx.shape(drawLayer, "rect", { x: rootX - 18, y: rootY - 14, width: 42, height: 28, rx: 8, fill: "var(--stat-svg-blue-fill)", stroke: "var(--stat-svg-blue)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: rootX + 3, y: rootY + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--stat-svg-blue)" }, "1,000");

      ctx.shape(drawLayer, "text", { x: midX, y: topY - 4, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-mint)" }, `Trait (${fmt(nTrait, 0)})`);
      ctx.shape(drawLayer, "text", { x: midX, y: topY + 11, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "var(--stat-svg-muted)" }, `${fmt(prevalence * 100, 1)}%`);

      ctx.shape(drawLayer, "text", { x: midX, y: botY - 2, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-ink)" }, `No Trait (${fmt(nNoTrait, 0)})`);
      ctx.shape(drawLayer, "text", { x: midX, y: botY + 13, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "var(--stat-svg-muted)" }, `${fmt((1 - prevalence) * 100, 1)}%`);

      ctx.shape(drawLayer, "text", { x: leafX - 14, y: 68, "font-size": 11.5, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `+ TP: ${fmt(tp, 1)}`);
      ctx.shape(drawLayer, "text", { x: leafX - 14, y: 100, "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-violet)" }, `− FN: ${fmt(fn, 1)}`);
      ctx.shape(drawLayer, "text", { x: leafX - 14, y: 138, "font-size": 11.5, "font-weight": 900, fill: "var(--stat-svg-amber)" }, `+ FP: ${fmt(fp, 1)}`);
      ctx.shape(drawLayer, "text", { x: leafX - 14, y: 172, "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-muted)" }, `− TN: ${fmt(tn, 0)}`);

      ctx.shape(drawLayer, "line", { x1: 336, y1: 192, x2: 598, y2: 192, stroke: "var(--stat-svg-grid)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 467, y: 214, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-ink)" }, `All Positive Tests (+): ${fmt(posTotal, 1)} people`);

      const barX = 338;
      const barW = 258;
      const tpW = barW * ppv;
      ctx.shape(drawLayer, "rect", { x: barX, y: 224, width: barW, height: 28, rx: 8, fill: "var(--stat-svg-fp-fill)" });
      if (tpW > 1) {
        ctx.shape(drawLayer, "rect", { x: barX, y: 224, width: Math.max(4, tpW), height: 28, rx: 8, fill: "var(--stat-svg-tp-fill)" });
      }

      ctx.shape(drawLayer, "text", { x: 467, y: 276, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: ppv >= 0.5 ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)" }, `P(Trait | +) = ${fmt(ppv * 100, 1)}%`);
      ctx.shape(drawLayer, "text", { x: 467, y: 296, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--stat-svg-muted)" }, `${fmt(tp, 1)} true ÷ (${fmt(tp, 1)} + ${fmt(fp, 1)}) positives`);

      ctx.shape(drawLayer, "rect", { x: 24, y: 320, width: 282, height: 64, rx: 14, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 165, y: 338, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-mint)" }, `Base Rate Prevalence: ${fmt(prevalence * 100, 1)}%`);
      ctx.shape(drawLayer, "rect", { x: pTrackX0, y: pTrackY - 5, width: pTrackX1 - pTrackX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(drawLayer, "rect", { x: pTrackX0, y: pTrackY - 5, width: Math.max(8, prevToPx(prevalence) - pTrackX0), height: 10, rx: 5, fill: "var(--stat-svg-tp-fill)" });

      ctx.shape(drawLayer, "rect", { x: 318, y: 320, width: 298, height: 64, rx: 14, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 467, y: 338, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-amber)" }, `False-Positive Rate: ${Math.round(fpr * 100)}%`);
      ctx.shape(drawLayer, "rect", { x: fTrackX0, y: fTrackY - 5, width: fTrackX1 - fTrackX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(drawLayer, "rect", { x: fTrackX0, y: fTrackY - 5, width: Math.max(8, fprToPx(fpr) - fTrackX0), height: 10, rx: 5, fill: "var(--stat-svg-fp-fill)" });

      moveHandle(prevHandle, prevToPx(prevalence), pTrackY);
      moveHandle(fprHandle, fprToPx(fpr), fTrackY);

      ctx.status(
        ppv < 0.25
          ? `PPV ${fmt(ppv * 100, 1)}%: ${fmt(tp, 1)} true vs ${fmt(fp, 1)} false alarms`
          : `PPV P(Trait|+) = ${fmt(ppv * 100, 1)}% (${fmt(tp, 1)} / ${fmt(posTotal, 1)} pos)`,
        ppv >= 0.5 ? "good" : "warn",
      );

      addReadout(ctx, [
        ["Base Rate P(Trait)", `${fmt(prevalence * 100, 1)}% (${fmt(nTrait, 0)}/1000)`, "var(--stat-svg-mint)"],
        ["True / False Pos", `${fmt(tp, 1)} TP · ${fmt(fp, 1)} FP`, "var(--stat-svg-amber)"],
        ["Posterior P(Trait|+)", `${fmt(ppv * 100, 1)}%`, ppv >= 0.5 ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)"],
      ]);
    }

    const sensGroup = ctx.chipGroup(
      [
        { value: "0.85", label: "Sens 85%" },
        { value: "0.95", label: "Sens 95%" },
        { value: "0.99", label: "Sens 99%" },
      ],
      String(sensitivity),
      (v) => {
        sensitivity = Number(v);
        render();
      },
    );
    ctrlRow(ctx, [sensGroup]);

    ctrlRow(ctx, [
      ctx.btn("Rare 1% / 5% FP", () => {
        prevalence = 0.01;
        fpr = 0.05;
        sensitivity = 0.95;
        sensGroup.setValue("0.95");
        ctx.sfx.chime();
        render();
      }, { className: "stat-btn-amber" }),
      ctx.btn("Common 15%", () => {
        prevalence = 0.15;
        fpr = 0.05;
        sensitivity = 0.95;
        sensGroup.setValue("0.95");
        ctx.sfx.win();
        render();
      }, { className: "stat-btn-mint" }),
      ctx.btn("Sharp 1% FP", () => {
        prevalence = 0.01;
        fpr = 0.01;
        sensitivity = 0.99;
        sensGroup.setValue("0.99");
        ctx.sfx.win();
        render();
      }, { className: "stat-btn-sky" }),
    ]);

    render();
  }

  // 3.4: Z-Scores & Standardized Curves (HS)
  function mountZScores(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints, normPdf, normCdf } = L();
    const svg = ctx.svg("Standardized z-score curve comparing Exam A and Exam B scores on a shared N(0,1) scale", "0 0 640 400");
    ctx.stage.append(svg);

    let z = 1.2;
    let examMode = "compare"; // compare | single
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const minX = 68;
    const maxX = 572;
    const baseY = 276;
    const zToPx = (zv) => 320 + clamp(zv, -3.5, 3.5) * 68;
    const pxToZ = (px) => clamp(Math.round(((px - 320) / 68) * 20) / 20, -3.2, 3.2);

    const zHandle = ctx.handle(handleLayer, zToPx(z), baseY, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag z-score handle left or right along standard normal curve" },
      onDrag: {
        onMove: (px) => {
          z = pxToZ(px);
          ctx.sfx.tone(250 + (z + 3) * 40, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();

      // Shaded area up to z
      const areaPts = [[zToPx(-3.5), baseY]];
      for (let i = 0; i <= 70; i++) {
        const zv = -3.5 + (i / 70) * (z + 3.5);
        areaPts.push([zToPx(zv), baseY - normPdf(zv, 0, 1) * 440]);
      }
      areaPts.push([zToPx(z), baseY]);
      ctx.shape(layer, "path", { d: pathFromPoints(areaPts) + " Z", fill: "var(--stat-svg-blue-fill)" });

      // Bell curve
      const curvePts = [];
      for (let i = 0; i <= 90; i++) {
        const zv = -3.5 + (i / 90) * 7.0;
        curvePts.push([zToPx(zv), baseY - normPdf(zv, 0, 1) * 440]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(curvePts), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3.5 });

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      for (let zv = -3; zv <= 3; zv++) {
        const px = zToPx(zv);
        ctx.shape(layer, "line", { x1: px, y1: baseY - 5, x2: px, y2: baseY + 5, stroke: "var(--stat-svg-ink)", "stroke-width": 1.6 });
        ctx.shape(layer, "text", { x: px, y: baseY + 29, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-ink)" }, `${zv}σ`);
      }

      // Raw scales beneath: Math (μ=72, σ=8) and SAT-style (μ=520, σ=90)
      const scoreA = 72 + z * 8;
      const scoreB = 520 + z * 90;
      const pct = normCdf(z, 0, 1) * 100;

      ctx.shape(layer, "line", { x1: zToPx(z), y1: 56, x2: zToPx(z), y2: baseY, stroke: "var(--stat-svg-amber)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "text", { x: clamp(zToPx(z), 110, 530), y: 42, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-amber)" }, `z = ${fmt(z)} · Percentile ${fmt(pct, 1)}%`);

      ctx.shape(layer, "rect", { x: 48, y: 312, width: 544, height: 64, rx: 14, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(layer, "text", { x: 185, y: 338, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--stat-svg-mint)" }, `Quiz A ~ N(72, 8²): x = ${fmt(scoreA, 1)}`);
      ctx.shape(layer, "text", { x: 455, y: 338, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--stat-svg-violet)" }, `Test B ~ N(520, 90²): x = ${fmt(scoreB, 0)}`);
      ctx.shape(layer, "text", { x: 320, y: 362, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--stat-svg-muted)" }, examMode === "compare" ? "Same standardized z means identical standing on both tests!" : `z = (${fmt(scoreA, 1)} − 72) / 8 = ${fmt(z)}`);

      moveHandle(zHandle, zToPx(z), baseY);

      ctx.status(`z = ${fmt(z)} puts a score at the ${fmt(pct, 1)}th percentile across any Normal scale!`);
      addReadout(ctx, [
        ["Z-Score", fmt(z), "var(--stat-svg-blue)"],
        ["Percentile", `${fmt(pct, 1)}%`, "var(--stat-svg-amber)"],
        ["Quiz A (μ=72, σ=8)", fmt(scoreA, 1), "var(--stat-svg-mint)"],
        ["Test B (μ=520, σ=90)", fmt(scoreB, 0), "var(--stat-svg-violet)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("z = −1.5", () => { z = -1.5; ctx.sfx.pop(); render(); }, { className: "stat-btn-coral" }),
      ctx.btn("z = 0 (Mean)", () => { z = 0; ctx.sfx.pop(); render(); }, { className: "stat-btn-sky" }),
      ctx.btn("z = +1.96", () => { z = 1.96; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 3.5: Anscombe's Quartet Trap (HS)
  function mountAnscombesQuartet(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, olsFit } = L();
    const svg = ctx.svg("Anscombe's Quartet showing four datasets with nearly identical summary statistics", "0 0 640 400");
    ctx.stage.append(svg);

    const datasets = {
      I: [[10, 8.04], [8, 6.95], [13, 7.58], [9, 8.81], [11, 8.33], [14, 9.96], [6, 7.24], [4, 4.26], [12, 10.84], [7, 4.82], [5, 5.68]],
      II: [[10, 9.14], [8, 8.14], [13, 8.74], [9, 8.77], [11, 9.26], [14, 8.10], [6, 6.13], [4, 3.10], [12, 9.13], [7, 7.26], [5, 4.74]],
      III: [[10, 7.46], [8, 6.77], [13, 12.74], [9, 7.11], [11, 7.81], [14, 8.84], [6, 6.08], [4, 5.39], [12, 8.15], [7, 6.42], [5, 5.73]],
      IV: [[8, 6.58], [8, 5.76], [8, 7.71], [8, 8.84], [8, 8.47], [8, 7.04], [8, 5.25], [19, 12.50], [8, 5.56], [8, 7.91], [8, 6.89]],
    };
    const rogueIdx = { I: 5, II: 5, III: 2, IV: 7 };
    let setKey = "III";
    let pts = datasets[setKey].map((p) => [...p]);

    const minX = 86;
    const maxX = 564;
    const minY = 50;
    const maxY = 336;
    const toPx = (x, y) => [minX + ((x - 2) / 18) * (maxX - minX), maxY - ((y - 2) / 12) * (maxY - minY)];
    const toData = (px, py) => [
      clamp(Math.round((2 + ((px - minX) / (maxX - minX)) * 18) * 5) / 5, 3, 19.5),
      clamp(Math.round((2 + ((maxY - py) / (maxY - minY)) * 12) * 5) / 5, 2.5, 13.5),
    ];

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rIdx0 = rogueIdx[setKey];
    const [hx0, hy0] = toPx(pts[rIdx0][0], pts[rIdx0][1]);
    const rogueHandle = ctx.handle(handleLayer, hx0, hy0, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "★",
      pulse: true,
      attrs: { "aria-label": "Drag highlighted point to see how summary stats mislead" },
      onDrag: {
        onMove: (px, py) => {
          const ri = rogueIdx[setKey];
          pts[ri] = toData(px, py);
          ctx.sfx.tone(240 + pts[ri][1] * 25, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const fit = olsFit(pts);
      const mx = pts.reduce((s, p) => s + p[0], 0) / pts.length;
      const my = pts.reduce((s, p) => s + p[1], 0) / pts.length;

      ctx.shape(layer, "line", { x1: minX, y1: maxY, x2: maxX, y2: maxY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      ctx.shape(layer, "line", { x1: minX, y1: minY, x2: minX, y2: maxY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      for (let x = 4; x <= 20; x += 4) {
        const [px] = toPx(x, 2);
        ctx.shape(layer, "text", { x: px, y: maxY + 22, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, x);
      }
      for (let y = 2; y <= 14; y += 3) {
        const [, py] = toPx(2, y);
        ctx.shape(layer, "text", { x: minX - 14, y: py + 4, "text-anchor": "end", "font-size": 12, fill: "var(--stat-svg-ink)" }, y);
      }

      // Regression line
      const [lx1, ly1] = toPx(3, clamp(fit.slope * 3 + fit.intercept, 2, 14));
      const [lx2, ly2] = toPx(19, clamp(fit.slope * 19 + fit.intercept, 2, 14));
      ctx.shape(layer, "line", { x1: lx1, y1: ly1, x2: lx2, y2: ly2, stroke: "var(--stat-svg-mint)", "stroke-width": 3.5 });

      const ri = rogueIdx[setKey];
      pts.forEach(([x, y], idx) => {
        if (idx === ri) return;
        const [px, py] = toPx(x, y);
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 7, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 1.8 });
      });

      const [hx, hy] = toPx(pts[ri][0], pts[ri][1]);
      moveHandle(rogueHandle, hx, hy);

      const notes = {
        I: "Clean linear cloud around ŷ = 3 + 0.5x.",
        II: "Smooth parabola! Linear r = 0.82 misses the curve.",
        III: "One outlier tilts slope! Drag ★ onto the line.",
        IV: "10 points at x=8; ONE leverage point sets slope!",
      };
      ctx.shape(layer, "text", { x: 320, y: 34, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Dataset ${setKey}: ${notes[setKey]}`);

      ctx.status(`Dataset ${setKey}: x̄=${fmt(mx, 1)}, ȳ=${fmt(my, 1)}, r=${fmt(fit.r, 3)} — always plot your data!`);
      addReadout(ctx, [
        ["Dataset", `Anscombe ${setKey}`],
        ["OLS Line", `ŷ = ${fmt(fit.intercept)} + ${fmt(fit.slope)}x`, "var(--stat-svg-mint)"],
        ["Correlation (r)", fmt(fit.r, 3), "var(--stat-svg-blue)"],
        ["Means (x̄, ȳ)", `(${fmt(mx, 1)}, ${fmt(my, 1)})`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "I", label: "I · Linear" },
          { value: "II", label: "II · Curve" },
          { value: "III", label: "III · Outlier" },
          { value: "IV", label: "IV · Leverage" },
        ],
        setKey,
        (v) => {
          setKey = v;
          pts = datasets[v].map((p) => [...p]);
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("↺ Restore Original Quartet", () => {
        pts = datasets[setKey].map((p) => [...p]);
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-sky" }),
    ]);

    render();
  }

  // 3.6: Binomial vs Poisson Rare-Event Bridge (HS)
  function mountBinomialPoissonBridge(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow } = L();
    const svg = ctx.svg("Side-by-side Binomial(n, lambda/n) bars converging onto Poisson(lambda) markers", "0 0 640 400");
    ctx.stage.append(svg);

    let lam = 4;
    let n = 10;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tX0 = 96;
    const tX1 = 544;
    const tY = 356;
    const nToPx = (nv) => tX0 + ((nv - 6) / 94) * (tX1 - tX0);
    const pxToN = (px) => clamp(Math.round(6 + ((px - tX0) / (tX1 - tX0)) * 94), 6, 100);

    const nHandle = ctx.handle(handleLayer, nToPx(n), tY, {
      color: "#0369a1",
      r: 12,
      hitR: 26,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag sample size n from 6 to 100 while keeping lambda fixed" },
      onDrag: {
        onMove: (px) => {
          const next = pxToN(px);
          if (next !== n) {
            n = next;
            ctx.sfx.tone(240 + n * 3, 0.03);
            render();
          }
        },
      },
    });

    function binomPmf(k, nn, pp) {
      if (k < 0 || k > nn) return 0;
      let logP = 0;
      for (let i = 1; i <= k; i++) logP += Math.log((nn - i + 1) / i);
      logP += k * Math.log(Math.max(1e-9, pp)) + (nn - k) * Math.log(Math.max(1e-9, 1 - pp));
      return Math.exp(logP);
    }

    function poisPmf(k, l) {
      let fact = 1;
      for (let i = 2; i <= k; i++) fact *= i;
      return (Math.pow(l, k) * Math.exp(-l)) / fact;
    }

    function render() {
      layer.replaceChildren();
      const p = clamp(lam / n, 0, 1);
      const maxK = 14;
      const minX = 62;
      const maxX = 578;
      const baseY = 296;
      const chartH = 216;
      const bw = (maxX - minX) / (maxK + 1);

      const bProbs = Array.from({ length: maxK + 1 }, (_, k) => binomPmf(k, n, p));
      const pProbs = Array.from({ length: maxK + 1 }, (_, k) => poisPmf(k, lam));
      const maxP = Math.max(0.24, ...bProbs, ...pProbs);

      let tvDist = 0;
      for (let k = 0; k <= maxK; k++) tvDist += 0.5 * Math.abs(bProbs[k] - pProbs[k]);

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      for (let k = 0; k <= maxK; k++) {
        const cx = minX + (k + 0.5) * bw;
        const bh = (bProbs[k] / maxP) * chartH;
        const py = baseY - (pProbs[k] / maxP) * chartH;

        ctx.shape(layer, "rect", {
          x: cx - bw * 0.36,
          y: baseY - bh,
          width: bw * 0.72,
          height: bh,
          rx: 4,
          fill: "var(--stat-svg-blue-fill)",
          stroke: "var(--stat-svg-blue)",
          "stroke-width": 1.6,
        });
        ctx.shape(layer, "circle", { cx, cy: py, r: 5.5, fill: "#b45309", stroke: "#ffffff", "stroke-width": 1.5 });
        ctx.shape(layer, "text", { x: cx, y: baseY + 20, "text-anchor": "middle", "font-size": 11.5, fill: "var(--stat-svg-ink)" }, k);
      }

      ctx.shape(layer, "text", { x: 320, y: 38, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Blue Bars: Bin(n=${n}, p=${fmt(p, 3)}) · Amber Dots: Poisson(λ=${lam})`);

      // Bottom slider-free track
      ctx.shape(layer, "rect", { x: tX0, y: tY - 5, width: tX1 - tX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(layer, "rect", { x: tX0, y: tY - 5, width: Math.max(8, nToPx(n) - tX0), height: 10, rx: 5, fill: "var(--stat-svg-blue)" });
      ctx.shape(layer, "text", { x: 320, y: tY - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-blue)" }, `Drag n = ${n} (p = λ/n = ${fmt(p, 3)})`);
      moveHandle(nHandle, nToPx(n), tY);

      ctx.status(`At n=${n}, p=${fmt(p, 3)}, Total Variation gap from Poisson(${lam}) is only ${fmt(tvDist, 3)}!`);
      addReadout(ctx, [
        ["Fixed Rate (λ = np)", String(lam)],
        ["Binomial (n, p)", `n = ${n} · p = ${fmt(p, 3)}`, "var(--stat-svg-blue)"],
        ["TV Distance to Poisson", fmt(tvDist, 3), tvDist < 0.03 ? "var(--stat-svg-mint)" : "var(--stat-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "λ = 2" },
          { value: "4", label: "λ = 4" },
          { value: "7", label: "λ = 7" },
        ],
        String(lam),
        (v) => {
          lam = Number(v);
          n = Math.max(n, lam + 4);
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("n = 8 (Skewed)", () => { n = Math.max(8, lam + 3); ctx.sfx.pop(); render(); }, { className: "stat-btn-amber" }),
      ctx.btn("n = 100 (Poisson Lock!)", () => { n = 100; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 3.7: Chi-Square Goodness of Fit (HS)
  function mountChiSquareGoodness(ctx) {
    const { fmt, addReadout, ctrlRow, svgBtn } = L();
    const svg = ctx.svg("Chi-Square goodness of fit bars comparing observed vs expected candy colors", "0 0 640 400");
    ctx.stage.append(svg);

    const expected = [25, 25, 25, 25];
    let observed = [26, 24, 25, 25];
    const labels = ["Red", "Gold", "Mint", "Blue"];
    const colors = ["#b91c1c", "#b45309", "#0f6e56", "#0369a1"];

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const btnLayer = ctx.shape(svg, "g", {});

    function nudge(idx, delta) {
      const other = (idx + 1) % 4;
      if (observed[idx] + delta < 2 || observed[other] - delta < 2) return;
      observed[idx] += delta;
      observed[other] -= delta;
      ctx.sfx.tone(240 + observed[idx] * 8, 0.06);
      render();
    }

    function render() {
      layer.replaceChildren();
      btnLayer.replaceChildren();

      let chi2 = 0;
      for (let i = 0; i < 4; i++) chi2 += ((observed[i] - expected[i]) ** 2) / expected[i];
      // Approximate df=3 survival p-value via Wilson-Hilferty normal transform
      const k = 3;
      const zWH = (Math.pow(chi2 / k, 1 / 3) - (1 - 2 / (9 * k))) / Math.sqrt(2 / (9 * k));
      const pVal = chi2 < 1e-6 ? 1.0 : Math.max(0.0001, 1 - L().normCdf(zWH, 0, 1));

      const baseY = 304;
      const maxH = 216;
      const maxCnt = 50;
      const startX = 124;
      const stepX = 130;

      ctx.shape(layer, "line", { x1: 58, y1: baseY, x2: 582, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.5 });
      const expY = baseY - (25 / maxCnt) * maxH;
      ctx.shape(layer, "line", { x1: 58, y1: expY, x2: 582, y2: expY, stroke: "var(--stat-svg-ink)", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "text", { x: 320, y: 34, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--stat-svg-muted)" }, "Dashed Line = Expected 25 Each (Tap Bars to Skew)");

      observed.forEach((obs, i) => {
        const cx = startX + i * stepX;
        const h = (obs / maxCnt) * maxH;
        const contrib = ((obs - expected[i]) ** 2) / expected[i];

        const g = svgBtn(ctx, btnLayer, `Add +3 to ${labels[i]} count`, () => nudge(i, 3));
        ctx.shape(g, "rect", { x: cx - 44, y: 56, width: 88, height: 278, rx: 14, fill: "transparent" });

        ctx.shape(layer, "rect", { x: cx - 32, y: baseY - h, width: 64, height: h, rx: 10, fill: colors[i] });
        ctx.shape(layer, "text", { x: cx, y: Math.max(46, baseY - h - 10), "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `${obs}`);
        ctx.shape(layer, "text", { x: cx, y: baseY + 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--stat-svg-ink)" }, labels[i]);
        ctx.shape(layer, "text", { x: cx, y: baseY + 42, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--stat-svg-muted)" }, `+${fmt(contrib, 1)}`);
      });

      const reject = chi2 > 7.815;
      ctx.status(
        reject
          ? `χ² = ${fmt(chi2)} > 7.82 (p = ${fmt(pVal, 3)}) — bag looks significantly biased!`
          : `χ² = ${fmt(chi2)} ≤ 7.82 (p = ${fmt(pVal, 3)}) — consistent with fair 25/25/25/25 shares!`,
        reject ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Observed (N=100)", observed.join(" · ")],
        ["χ² Statistic (df=3)", fmt(chi2), reject ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)"],
        ["Approx p-value", pVal < 0.001 ? "< 0.001" : fmt(pVal, 3)],
        ["α = 0.05 Cutoff", "7.82"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎲 Fair Sample", () => { observed = [26, 23, 27, 24]; ctx.sfx.chime(); render(); }, { className: "stat-btn-mint" }),
      ctx.btn("🚨 Skewed Bag", () => { observed = [42, 18, 22, 18]; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("↺ Exact 25s", () => { observed = [25, 25, 25, 25]; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 3.8: Simpson's Paradox Reversal (HS)
  function mountSimpsonsParadox(ctx) {
    const { fmt, addReadout, ctrlRow } = L();
    const svg = ctx.svg("Simpson's paradox bar chart showing aggregated trend reversing when stratified by case difficulty", "0 0 640 400");
    ctx.stage.append(svg);

    let splitMode = "pooled"; // pooled | split
    let hardShareA = 0.8; // Treatment A gets mostly hard cases (80%), B gets mostly easy (20%)

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      layer.replaceChildren();
      // Within each stratum, Treatment A ALWAYS beats Treatment B:
      // Easy cases: A = 93%, B = 87%; Hard cases: A = 73%, B = 68%
      const nA = 100;
      const nB = 100;
      const aHard = Math.round(nA * hardShareA);
      const aEasy = nA - aHard;
      const bHard = Math.round(nB * (1 - hardShareA));
      const bEasy = nB - bHard;

      const rateAEasy = 0.93;
      const rateBEasy = 0.87;
      const rateAHard = 0.73;
      const rateBHard = 0.68;

      const pooledA = (aEasy * rateAEasy + aHard * rateAHard) / nA;
      const pooledB = (bEasy * rateBEasy + bHard * rateBHard) / nB;

      const baseY = 314;
      const barH = 200;

      if (splitMode === "pooled") {
        ctx.shape(layer, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "Pooled Overall Recovery Rate (Hiding Case Mix!)");
        const bars = [
          ["Treatment A", pooledA, 180, "#0f6e56", `${aHard}% hard cases`],
          ["Treatment B", pooledB, 380, "#0369a1", `${bHard}% hard cases`],
        ];
        bars.forEach(([lbl, rate, bx, col, sub]) => {
          const h = rate * barH;
          ctx.shape(layer, "rect", { x: bx, y: baseY - h, width: 88, height: h, rx: 12, fill: col });
          ctx.shape(layer, "text", { x: bx + 44, y: baseY - h - 12, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `${fmt(rate * 100, 1)}%`);
          ctx.shape(layer, "text", { x: bx + 44, y: baseY + 24, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--stat-svg-ink)" }, lbl);
          ctx.shape(layer, "text", { x: bx + 44, y: baseY + 44, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--stat-svg-muted)" }, sub);
        });
      } else {
        ctx.shape(layer, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--stat-svg-mint)" }, "Split by Severity: Treatment A Wins in BOTH Groups!");
        const groups = [
          ["Easy Cases", rateAEasy, rateBEasy, 110],
          ["Hard Cases", rateAHard, rateBHard, 370],
        ];
        groups.forEach(([gLbl, rA, rB, gx]) => {
          const hA = rA * barH;
          const hB = rB * barH;
          ctx.shape(layer, "rect", { x: gx, y: baseY - hA, width: 64, height: hA, rx: 10, fill: "#0f6e56" });
          ctx.shape(layer, "rect", { x: gx + 82, y: baseY - hB, width: 64, height: hB, rx: 10, fill: "#0369a1" });
          ctx.shape(layer, "text", { x: gx + 32, y: baseY - hA - 10, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `A ${Math.round(rA * 100)}%`);
          ctx.shape(layer, "text", { x: gx + 114, y: baseY - hB - 10, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-blue)" }, `B ${Math.round(rB * 100)}%`);
          ctx.shape(layer, "text", { x: gx + 73, y: baseY + 26, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--stat-svg-ink)" }, gLbl);
        });
      }

      const paradoxActive = pooledB > pooledA;
      ctx.status(
        paradoxActive
          ? `Paradox! Pooled B (${fmt(pooledB * 100, 1)}%) beats A (${fmt(pooledA * 100, 1)}%) — even though A wins BOTH Easy (93%>87%) and Hard (73%>68%)!`
          : `Balanced mix! Both pooled and stratified views agree that Treatment A is better.`,
        paradoxActive ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Pooled (A vs B)", `${fmt(pooledA * 100, 1)}% vs ${fmt(pooledB * 100, 1)}%`, paradoxActive ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)"],
        ["Easy Cases (A vs B)", "93% vs 87% (A wins)", "var(--stat-svg-mint)"],
        ["Hard Cases (A vs B)", "73% vs 68% (A wins)", "var(--stat-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "pooled", label: "Pooled Total" },
          { value: "split", label: "Split by Severity" },
        ],
        splitMode,
        (v) => {
          splitMode = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🎭 Skewed Mix (Paradox!)", () => { hardShareA = 0.8; ctx.sfx.whoosh(); render(); }, { className: "stat-btn-coral" }),
      ctx.btn("⚖️ Fair 50/50 Trial", () => { hardShareA = 0.5; ctx.sfx.chime(); render(); }, { className: "stat-btn-mint" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "normal-binomial-poisson",
      tier: "hs",
      icon: "🔔",
      title: "Normal, Binomial & Poisson Explorer",
      prompt: "Drag the bell peak (μ, σ) or switch to Binomial & Poisson distributions!",
      speech: {
        en: "Drag the bell curve peak to shift its center and stretch its spread!",
        fr: "Fais glisser le sommet de la cloche pour déplacer sa moyenne et changer son écart-type !",
        zh: "拖动钟形曲线的顶点来改变均值和标准差，也可以切换二项分布和泊松分布！",
        yue: "拖動鐘形曲線個頂點嚟改平均值同標準差，仲可以轉去二項同泊松分佈！",
      },
      biggerIdea: {
        summary: "Three workhorse probability families: Normal curves describe continuous measurements (68–95–99.7% within 1, 2, 3σ); Binomial counts successes in n coin flips; Poisson counts rare events arriving at rate λ.",
        formula: "Normal N(μ, σ²) · Binomial(n, p): μ=np · Poisson(λ): μ=σ²=λ",
        note: "For large n and moderate p, Binomial shapes smoothly approach the Normal bell curve.",
      },
      mount: (ctx) => mountDistributions(L().wrapCtx(ctx)),
    },
    {
      id: "ols-regression-dragger",
      tier: "hs",
      icon: "📈",
      title: "Correlation & OLS Regression Dragger",
      prompt: "Drag the orange P dot to tilt the best-fit line and watch squared residuals shrink or grow!",
      speech: {
        en: "Drag the orange point and watch how ordinary least squares minimizes the red error squares!",
        fr: "Déplace le point orange et observe comment la droite des moindres carrés minimise les carrés rouges !",
        zh: "拖动橙色数据点，看看最小二乘直线如何让红色误差正方形总面积最小！",
        yue: "拖動橙色點，睇下最小二乘直線點樣令紅色誤差正方形面積最細！",
      },
      biggerIdea: {
        summary: "Ordinary Least Squares (OLS) picks the unique slope and intercept that minimize the total area of the red vertical residual squares. High-leverage points at the edges tug the slope strongly!",
        formula: "slope = ∑(xᵢ−x̄)(yᵢ−ȳ) / ∑(xᵢ−x̄)² · R² = 1 − SSE / SST",
        note: "Correlation r measures linear tightness in [−1, +1]; R² gives the fraction of variance explained.",
      },
      mount: (ctx) => mountOlsRegression(L().wrapCtx(ctx)),
    },
    {
      id: "bayes-medical-tree",
      tier: "hs",
      icon: "🧪",
      title: "Bayes' Theorem 1000-Person Grid",
      prompt: "Drag Prevalence and False-Positive handles — see why a 95% test on a rare 1% trait only means 16%!",
      speech: {
        en: "Drag the prevalence and false positive handles across a thousand people to see why rare traits trigger so many false alarms!",
        fr: "Fais glisser la prévalence et les faux positifs sur mille personnes pour voir pourquoi un test à 95% ne donne que 16% sur un trait rare !",
        zh: "拖动患病率和假阳性率手柄，在一千人的方格图里看看为什么稀有特征的阳性结果多数是虚惊一场！",
        yue: "拖動發病率同假陽性率手柄，喺一千人方格入面睇下點解罕見情況嘅陽性多數係假警報！",
      },
      biggerIdea: {
        summary: "When a trait is rare (1%, just 10 in 1,000 people), even a tiny 5% false-positive rate among the 990 unaffected people creates ~50 false alarms that outnumber the ~10 true positives!",
        formula: "P(Trait | +) = [P(+ | Trait) · P(Trait)] / [P(+ | Trait)·P(Trait) + P(+ | No)·P(No)]",
        note: "At 1% prevalence, 95% sensitivity, and 5% false-positive rate: P(Trait | +) = 9.5 / (9.5 + 49.5) ≈ 16.1%.",
      },
      mount: (ctx) => mountBayesMedicalTree(L().wrapCtx(ctx)),
    },
    {
      id: "z-scores-standardizer",
      tier: "hs",
      icon: "📐",
      title: "Z-Scores & Standardized Curves",
      prompt: "Drag the z-score handle along N(0, 1) to compare raw scores across completely different test scales!",
      speech: {
        en: "Drag the z-score marker along the standard normal curve to compare scores from two different tests!",
        fr: "Fais glisser le score z sur la courbe normale centrée réduite pour comparer deux examens différents !",
        zh: "沿着标准正态曲线拖动 z 分数，看看不同满分和标准差的考试如何公平比较！",
        yue: "沿住標準正態曲線拖動 z 分數，比較唔同滿分同標準差嘅考試成績！",
      },
      biggerIdea: {
        summary: "A z-score measures how many standard deviations a score sits above or below its mean. Subtracting μ and dividing by σ puts apples and oranges on one universal ruler.",
        formula: "z = (x − μ) / σ · Standard Normal Z ~ N(0, 1)",
        note: "A score of 88 on Quiz A (μ=72, σ=8) has z = +2.0, matching 700 on Test B (μ=520, σ=90)!",
      },
      mount: (ctx) => mountZScores(L().wrapCtx(ctx)),
    },
    {
      id: "anscombes-quartet-trap",
      tier: "hs",
      icon: "🎭",
      title: "Anscombe's Quartet Trap",
      prompt: "Switch Datasets I–IV and drag ★ — identical means, variances, r, and regression lines hide wild shapes!",
      speech: {
        en: "Switch across Anscombe's four datasets! Identical summary numbers hide curves, outliers, and vertical lines!",
        fr: "Passe d’un jeu de données d’Anscombe à l’autre : mêmes statistiques, mais quatre formes très différentes !",
        zh: "切换安斯库姆四重奏的四组数据：相同的均值、相关系数和回归线背后藏着完全不同的图形！",
        yue: "切換安斯庫姆四重奏四組數據：一樣嘅平均值、相關係數同直線，背後圖形完全唔同！",
      },
      biggerIdea: {
        summary: "Francis Anscombe crafted four datasets in 1973 with identical mean, variance, correlation r = 0.816, and regression line ŷ = 3 + 0.5x to prove that graphs reveal patterns summary statistics conceal.",
        formula: "x̄ = 9, ȳ = 7.5, s_x² = 11, r = 0.816, ŷ = 3 + 0.5x",
        note: "Always inspect residual plots and scatterplots before trusting summary metrics!",
      },
      mount: (ctx) => mountAnscombesQuartet(L().wrapCtx(ctx)),
    },
    {
      id: "binomial-poisson-bridge",
      tier: "hs",
      icon: "💧",
      title: "Binomial vs Poisson Counts",
      prompt: "Keep rate λ = n·p fixed and drag n from 6 to 100 — watch Binomial bars lock onto Poisson dots!",
      speech: {
        en: "Slide sample size n up while keeping the average rate lambda fixed, and watch Binomial converge to Poisson!",
        fr: "Augmente n en gardant lambda constant pour voir la loi binomiale converger vers la loi de Poisson !",
        zh: "保持平均速率 λ 不变，把试验次数 n 拖大，看看二项分布柱子怎么严丝合缝地贴近泊松分布！",
        yue: "保持平均速率 λ 唔變，將試驗次數 n 拉大，睇下二項分佈點樣貼近泊松分佈！",
      },
      biggerIdea: {
        summary: "When many independent trials each have a tiny chance p = λ/n of firing, the Binomial(n, λ/n) distribution converges smoothly to the Poisson(λ) law of rare events.",
        formula: "lim_{n→∞} C(n,k)(λ/n)^k(1 − λ/n)^{n−k} = (λ^k e^{−λ}) / k!",
        note: "Poisson models raindrops on a tile, photons hitting a sensor, and website arrivals per minute.",
      },
      mount: (ctx) => mountBinomialPoissonBridge(L().wrapCtx(ctx)),
    },
    {
      id: "chi-square-goodness-fit",
      tier: "hs",
      icon: "🍬",
      title: "Chi-Square Goodness of Fit",
      prompt: "Tap candy bars to skew observed counts away from expected 25s and watch χ² = ∑(O − E)²/E climb!",
      speech: {
        en: "Tap the candy bars to shift observed counts away from expected values and watch chi-square jump!",
        fr: "Touche les barres pour éloigner les effectifs observés des valeurs attendues et voir le chi-deux grimper !",
        zh: "点一点糖果颜色柱子改变观测频数，看看卡方统计量如何衡量偏离程度！",
        yue: "撳一撳糖果顏色柱改變觀測次數，睇下卡方統計量點樣跳升！",
      },
      biggerIdea: {
        summary: "Pearson's Chi-Square test sums the squared gap (O − E)² divided by expected count E across every category. Small random wiggles give small χ², while systematic bias drives χ² past the critical threshold.",
        formula: "χ² = ∑ (Oᵢ − Eᵢ)² / Eᵢ,   df = k − 1",
        note: "Notice that dividing by E scales each discrepancy relative to how many counts were expected.",
      },
      mount: (ctx) => mountChiSquareGoodness(L().wrapCtx(ctx)),
    },
    {
      id: "simpsons-paradox-reversal",
      tier: "hs",
      icon: "🔀",
      title: "Simpson's Paradox Reversal",
      prompt: "Toggle Pooled Total vs Split by Severity — see how a winning treatment flips when groups are pooled!",
      speech: {
        en: "Switch between pooled totals and split groups to see how an unequal case mix reverses the apparent winner!",
        fr: "Passe du total agrégé aux sous-groupes pour voir un mélange inégal inverser le gagnant apparent !",
        zh: "切换合并汇总与分组对比，看看混杂的病例难度比例怎样让胜负完全反转！",
        yue: "切換合併總數同分組對比，睇下唔均衡嘅難度比例點樣令贏家反轉！",
      },
      biggerIdea: {
        summary: "Simpson's Paradox happens when a confounding variable (like case severity) is unbalanced across groups. Treatment A beats B for both Easy and Hard patients, yet loses overall because A took mostly Hard cases!",
        formula: "P(Y|A,Z=z) > P(Y|B,Z=z) for all z, yet P(Y|A) < P(Y|B)",
        note: "Always stratify or randomize before crowning a winner from observational aggregates!",
      },
      mount: (ctx) => mountSimpsonsParadox(L().wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("statistics", "u3-hs-inference", chapters);
  }
})();
