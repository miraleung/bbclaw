/* Unit 4 (Undergraduate): CLT, Confidence Intervals, MLE, t-Test, ROC, ANOVA, Bootstrap, Fisher & Shrinkage — 10 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const L = () => window.StatisticsLab;

  // 4.1: Central Limit Theorem Live <canvas> Sampler
  function mountCltSampler(ctx) {
    const { clamp, fmt, addReadout, ctrlRow, pathFromPoints, normPdf, randNorm, createCanvasStage, cssVar } = L();
    const { canvas, g2d, svg, w, h } = createCanvasStage(ctx, "Central Limit Theorem canvas sampler with source urn inset and sample-mean histogram");

    let popShape = "skewed";
    let sampleN = 5;
    let means = [];

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function drawOnePopValue() {
      if (popShape === "uniform") return Math.random();
      if (popShape === "bimodal") {
        return Math.random() < 0.5
          ? clamp(0.2 + randNorm() * 0.08, 0.02, 0.98)
          : clamp(0.8 + randNorm() * 0.08, 0.02, 0.98);
      }
      return 1 - Math.pow(Math.random(), 1 / 3);
    }

    function popStats() {
      if (popShape === "uniform") return { mu: 0.5, sd: 1 / Math.sqrt(12) };
      if (popShape === "bimodal") return { mu: 0.5, sd: Math.sqrt(0.09 + 0.0064) };
      return { mu: 0.25, sd: Math.sqrt(0.0375) };
    }

    function addSamples(k) {
      for (let i = 0; i < k; i++) {
        let s = 0;
        for (let j = 0; j < sampleN; j++) s += drawOnePopValue();
        means.push(s / sampleN);
      }
      if (means.length > 800) means = means.slice(-800);
      ctx.sfx.chime();
      render();
    }

    function render() {
      plotLayer.replaceChildren();

      const minX = 74;
      const maxX = 574;
      const baseY = 336;
      const chartH = 216;
      const bins = 22;
      const counts = Array(bins).fill(0);
      means.forEach((m) => {
        const b = clamp(Math.floor(m * bins), 0, bins - 1);
        counts[b]++;
      });
      const maxC = Math.max(1, ...counts);
      const bw = (maxX - minX) / bins;

      if (g2d) {
        g2d.clearRect(0, 0, w, h);
        const barColor = cssVar(canvas, "--stat-svg-blue", "#0369a1");
        g2d.fillStyle = barColor;
        g2d.globalAlpha = 0.78;
        counts.forEach((c, i) => {
          if (!c) return;
          const bh = (c / maxC) * chartH;
          g2d.fillRect(minX + i * bw + 1.5, baseY - bh, bw - 3, bh);
        });
        g2d.globalAlpha = 1;
      }

      ctx.shape(plotLayer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.5 });
      for (let t = 0; t <= 10; t += 2) {
        const tx = minX + (t / 10) * (maxX - minX);
        ctx.shape(plotLayer, "text", { x: tx, y: baseY + 22, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, fmt(t / 10, 1));
      }

      const { mu, sd } = popStats();
      const se = sd / Math.sqrt(sampleN);
      const peakPdf = normPdf(mu, mu, se);
      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const x = i / 80;
        const yNorm = normPdf(x, mu, se) / peakPdf;
        pts.push([minX + x * (maxX - minX), baseY - yNorm * chartH * 0.92]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--stat-svg-amber)", "stroke-width": 3.5 });

      // Mini population urn inset
      ctx.shape(plotLayer, "rect", { x: 42, y: 34, width: 168, height: 68, rx: 14, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "text", { x: 126, y: 51, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-muted)" }, `Population (${popShape})`);
      const urnPts = [];
      for (let i = 0; i <= 24; i++) {
        const x = i / 24;
        let dens = 0.5;
        if (popShape === "skewed") dens = 0.9 * Math.pow(1 - x, 2);
        else if (popShape === "bimodal") dens = 0.45 * Math.exp(-((x - 0.2) ** 2) / 0.012) + 0.45 * Math.exp(-((x - 0.8) ** 2) / 0.012);
        urnPts.push([58 + x * 136, 94 - dens * 36]);
      }
      ctx.shape(plotLayer, "path", { d: pathFromPoints([[58, 94], ...urnPts, [194, 94]]) + " Z", fill: "var(--stat-svg-mint-fill)", stroke: "var(--stat-svg-mint)", "stroke-width": 2 });

      ctx.shape(plotLayer, "text", { x: 572, y: 58, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: "var(--stat-svg-amber)" }, `— CLT Bell N(${fmt(mu)}, ${fmt(se, 3)}²)`);
      ctx.shape(plotLayer, "text", { x: 572, y: 78, "text-anchor": "end", "font-size": 12, "font-weight": 700, fill: "var(--stat-svg-blue)" }, `Canvas Bars: Sample Means (n = ${sampleN})`);

      const empMean = means.length ? means.reduce((a, b) => a + b, 0) / means.length : 0;
      const empSd = means.length > 1 ? Math.sqrt(means.reduce((s, v) => s + (v - empMean) ** 2, 0) / means.length) : 0;

      ctx.status(
        sampleN === 30 && means.length >= 25
          ? "Notice! Even from a wild population, n=30 sample means hug the amber Gaussian bell!"
          : `Draw samples of size n=${sampleN} and compare to the amber N(μ, σ²/n) curve.`,
      );
      addReadout(ctx, [
        ["Population / n", `${popShape} · n = ${sampleN}`],
        ["Samples Drawn", String(means.length)],
        ["Mean of Means", means.length ? fmt(empMean, 3) : "—", "var(--stat-svg-blue)"],
        ["SE (σ/√n vs Emp)", `${fmt(se, 3)} vs ${means.length > 1 ? fmt(empSd, 3) : "—"}`, "var(--stat-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "skewed", label: "Skewed" },
          { value: "bimodal", label: "Bimodal" },
          { value: "uniform", label: "Uniform" },
        ],
        popShape,
        (v) => {
          popShape = v;
          means = [];
          addSamples(40);
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "n = 1" },
          { value: "5", label: "n = 5" },
          { value: "30", label: "n = 30" },
        ],
        String(sampleN),
        (v) => {
          sampleN = Number(v);
          means = [];
          addSamples(40);
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🧪 +1 Sample", () => addSamples(1), { className: "stat-btn-sky" }),
      ctx.btn("🧪 +100 Samples", () => addSamples(100), { primary: true }),
      ctx.btn("↺ Clear", () => {
        means = [];
        ctx.sfx.pop();
        render();
      }),
    ]);

    addSamples(40);
  }

  // 4.2: Confidence Intervals Coverage Rain
  function mountConfidenceIntervals(ctx) {
    const { clamp, fmt, addReadout, ctrlRow, randNorm } = L();
    const svg = ctx.svg("20 confidence intervals raining around true population mean", "0 0 640 400");
    ctx.stage.append(svg);

    const trueMu = 50;
    const popSd = 12;
    let level = "95";
    let sampleN = 25;
    let intervals = [];

    const zMap = { "90": 1.645, "95": 1.96, "99": 2.576 };
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function dropIntervals(count) {
      const z = zMap[level];
      const se = popSd / Math.sqrt(sampleN);
      const margin = z * se;
      const batch = [];
      for (let i = 0; i < count; i++) {
        let sum = 0;
        for (let k = 0; k < sampleN; k++) sum += trueMu + popSd * randNorm();
        const xbar = sum / sampleN;
        const lo = xbar - margin;
        const hi = xbar + margin;
        batch.push({ xbar, lo, hi, hit: lo <= trueMu && trueMu <= hi });
      }
      intervals = count >= 20 ? batch.slice(-20) : [...intervals, ...batch].slice(-20);
      ctx.sfx.chime();
      render();
    }

    function render() {
      layer.replaceChildren();
      const minV = 30;
      const maxV = 70;
      const toPx = (v) => 64 + ((clamp(v, minV, maxV) - minV) / (maxV - minV)) * 512;

      ctx.shape(layer, "line", { x1: 64, y1: 344, x2: 576, y2: 344, stroke: "var(--stat-svg-ink)", "stroke-width": 2.5 });
      for (let v = 30; v <= 70; v += 10) {
        const px = toPx(v);
        ctx.shape(layer, "text", { x: px, y: 364, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, v);
      }

      const muX = toPx(trueMu);
      ctx.shape(layer, "line", { x1: muX, y1: 54, x2: muX, y2: 344, stroke: "var(--stat-svg-blue)", "stroke-width": 3, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "text", { x: muX, y: 42, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-blue)" }, `True μ = ${trueMu}`);

      intervals.forEach((iv, idx) => {
        const yy = 68 + idx * 13.5;
        const x1 = toPx(iv.lo);
        const x2 = toPx(iv.hi);
        const xm = toPx(iv.xbar);
        const col = iv.hit ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)";
        ctx.shape(layer, "line", { x1, y1: yy, x2, y2: yy, stroke: col, "stroke-width": 3.5, "stroke-linecap": "round" });
        ctx.shape(layer, "circle", { cx: xm, cy: yy, r: 3.5, fill: col });
        if (!iv.hit) {
          ctx.shape(layer, "text", { x: Math.min(604, x2 + 12), y: yy + 4, "font-size": 11, "font-weight": 900, fill: "var(--stat-svg-coral)" }, "✗");
        }
      });

      const hits = intervals.filter((iv) => iv.hit).length;
      const pct = intervals.length ? Math.round((hits / intervals.length) * 100) : 0;

      ctx.status(
        `${hits} of ${intervals.length} (${pct}%) caught true μ = ${trueMu}! Notice some misses happen naturally.`,
        hits === intervals.length ? "good" : "",
      );
      addReadout(ctx, [
        ["Confidence Level", `${level}% (z* = ${zMap[level]})`],
        ["Sample Size (n)", String(sampleN)],
        ["Catch Rate", `${hits} / ${intervals.length} (${pct}%)`, "var(--stat-svg-mint)"],
        ["Half-Width (±ME)", `±${fmt((zMap[level] * popSd) / Math.sqrt(sampleN))}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "90", label: "90% CI" },
          { value: "95", label: "95% CI" },
          { value: "99", label: "99% CI" },
        ],
        level,
        (v) => {
          level = v;
          dropIntervals(20);
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🌧️ Drop 20 CIs", () => dropIntervals(20), { primary: true }),
      ctx.btn("n=10 vs n=40", () => {
        sampleN = sampleN === 40 ? 10 : 40;
        dropIntervals(20);
      }, { className: "stat-btn-sky" }),
    ]);

    dropIntervals(20);
  }

  // 4.3: Birthday Paradox & Law of Large Numbers
  function mountBirthdayParadoxLln(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints } = L();
    const svg = ctx.svg("Birthday paradox theoretical probability curve and live room collision simulator", "0 0 640 400");
    ctx.stage.append(svg);

    function birthdayProb(k) {
      let pNo = 1;
      for (let i = 0; i < k; i++) pNo *= (365 - i) / 365;
      return 1 - pNo;
    }

    const theo = [];
    for (let k = 0; k <= 60; k++) theo.push(k < 2 ? 0 : birthdayProb(k));

    let n = 23;
    let trials = 0;
    let hits = 0;
    let lastRoom = [];
    let lastMatchCount = 0;
    let history = [];

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cX0 = 64;
    const cX1 = 398;
    const cY0 = 50;
    const cY1 = 324;
    const toPx = (k) => cX0 + ((k - 2) / 58) * (cX1 - cX0);
    const toPy = (p) => cY1 - clamp(p, 0, 1) * (cY1 - cY0);
    const pxToN = (px) => clamp(Math.round(2 + ((px - cX0) / (cX1 - cX0)) * 58), 2, 60);

    function runTrials(count) {
      const counts = new Int16Array(365);
      let latestDays = null;
      let latestMatched = null;
      for (let t = 0; t < count; t++) {
        counts.fill(0);
        let hasMatch = false;
        const days = t === count - 1 ? new Array(n) : null;
        for (let g = 0; g < n; g++) {
          const d = Math.floor(Math.random() * 365);
          counts[d]++;
          if (counts[d] >= 2) hasMatch = true;
          if (days) days[g] = d;
        }
        trials++;
        if (hasMatch) hits++;
        if (days) {
          latestDays = days;
          latestMatched = new Set();
          for (let g = 0; g < n; g++) if (counts[days[g]] >= 2) latestMatched.add(days[g]);
        }
        if (trials <= 25 || t === count - 1 || trials % Math.max(1, Math.floor(count / 12)) === 0) {
          history.push(hits / trials);
          if (history.length > 60) history = history.slice(-60);
        }
      }
      if (latestDays) {
        lastRoom = latestDays.map((d) => ({ day: d, dup: latestMatched.has(d) }));
        lastMatchCount = latestMatched.size;
      }
    }

    const nHandle = ctx.handle(handleLayer, toPx(n), toPy(theo[n]), {
      color: "var(--stat-svg-blue)",
      r: 12,
      hitR: 26,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag party size n from 2 to 60 along the probability curve" },
      onDrag: {
        onMove: (px) => {
          const next = pxToN(px);
          if (next !== n) {
            n = next;
            trials = 0;
            hits = 0;
            lastRoom = [];
            lastMatchCount = 0;
            history = [];
            ctx.sfx.tone(240 + theo[n] * 320, 0.04);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();

      ctx.shape(plotLayer, "rect", { x: 24, y: 20, width: 390, height: 356, rx: 16, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "text", { x: 222, y: 39, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "P(≥ 1 Shared Birthday) = 1 − Π (365−k)/365");

      ctx.shape(plotLayer, "line", { x1: cX0, y1: cY1, x2: cX1, y2: cY1, stroke: "var(--stat-svg-ink)", "stroke-width": 2 });
      ctx.shape(plotLayer, "line", { x1: cX0, y1: cY0, x2: cX0, y2: cY1, stroke: "var(--stat-svg-ink)", "stroke-width": 2 });

      for (const pct of [0, 25, 50, 75, 100]) {
        const py = toPy(pct / 100);
        ctx.shape(plotLayer, "line", {
          x1: cX0,
          y1: py,
          x2: cX1,
          y2: py,
          stroke: pct === 50 ? "var(--stat-svg-amber)" : "var(--stat-svg-grid)",
          "stroke-width": pct === 50 ? 1.8 : 1,
          "stroke-dasharray": pct === 50 ? "5 4" : null,
        });
        ctx.shape(plotLayer, "text", { x: cX0 - 8, y: py + 4, "text-anchor": "end", "font-size": 10.5, "font-weight": 700, fill: "var(--stat-svg-muted)" }, `${pct}%`);
      }

      for (const k of [2, 10, 23, 35, 50, 60]) {
        const px = toPx(k);
        ctx.shape(plotLayer, "text", { x: px, y: cY1 + 18, "text-anchor": "middle", "font-size": 11, "font-weight": k === 23 ? 900 : 700, fill: k === 23 ? "var(--stat-svg-amber)" : "var(--stat-svg-muted)" }, k);
      }
      ctx.shape(plotLayer, "text", { x: 230, y: 362, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-muted)" }, "Party Size n (drag handle n)");

      const curvePts = [];
      for (let k = 2; k <= 60; k++) curvePts.push([toPx(k), toPy(theo[k])]);
      ctx.shape(plotLayer, "path", { d: pathFromPoints(curvePts), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3.5 });

      const curX = toPx(n);
      const theoP = theo[n];
      ctx.shape(plotLayer, "line", { x1: curX, y1: cY0, x2: curX, y2: cY1, stroke: "var(--stat-svg-grid)", "stroke-width": 1.6, "stroke-dasharray": "4 3" });

      const empP = trials > 0 ? hits / trials : null;
      if (empP !== null) {
        ctx.shape(plotLayer, "circle", { cx: curX, cy: toPy(empP), r: 6.5, fill: "var(--stat-svg-amber)", stroke: "var(--stat-svg-panel)", "stroke-width": 2 });
      }

      ctx.shape(plotLayer, "rect", { x: 426, y: 20, width: 190, height: 196, rx: 16, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "text", { x: 521, y: 40, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Latest Room (${n} Guests)`);

      const rX0 = 444;
      const rY0 = 58;
      for (let i = 0; i < n; i++) {
        const col = i % 10;
        const row = Math.floor(i / 10);
        const guest = lastRoom[i];
        const isDup = guest?.dup;
        ctx.shape(plotLayer, "circle", {
          cx: rX0 + col * 17,
          cy: rY0 + row * 20,
          r: isDup ? 6.5 : 5,
          fill: guest ? (isDup ? "var(--stat-svg-coral)" : "var(--stat-svg-tp-fill)") : "var(--stat-svg-tn-fill)",
          stroke: isDup ? "var(--stat-svg-ink)" : "none",
          "stroke-width": isDup ? 1.5 : 0,
        });
      }

      const pairs = (n * (n - 1)) / 2;
      ctx.shape(
        plotLayer,
        "text",
        { x: 521, y: 188, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: lastRoom.length ? (lastMatchCount > 0 ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)") : "var(--stat-svg-muted)" },
        lastRoom.length ? (lastMatchCount > 0 ? `🎂 Match! (${lastMatchCount} shared)` : "All unique birthdays") : "Tap +1 or +100 Trials!",
      );
      ctx.shape(plotLayer, "text", { x: 521, y: 205, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: "var(--stat-svg-muted)" }, `Guest pairs: C(${n},2) = ${pairs}`);

      ctx.shape(plotLayer, "rect", { x: 426, y: 226, width: 190, height: 150, rx: 16, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "text", { x: 521, y: 246, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "Theory vs Live Frequency");

      const bX = 442;
      const bW = 158;
      ctx.shape(plotLayer, "text", { x: bX, y: 266, "font-size": 10.5, "font-weight": 800, fill: "var(--stat-svg-blue)" }, `Exact Theory: ${fmt(theoP * 100, 1)}%`);
      ctx.shape(plotLayer, "rect", { x: bX, y: 271, width: bW, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(plotLayer, "rect", { x: bX, y: 271, width: Math.max(4, bW * theoP), height: 10, rx: 5, fill: "var(--stat-svg-blue)" });

      ctx.shape(plotLayer, "text", { x: bX, y: 298, "font-size": 10.5, "font-weight": 800, fill: "var(--stat-svg-amber)" }, trials > 0 ? `Empirical: ${fmt(empP * 100, 1)}% (${hits}/${trials})` : "Empirical: — (0 trials)");
      ctx.shape(plotLayer, "rect", { x: bX, y: 303, width: bW, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      if (trials > 0) ctx.shape(plotLayer, "rect", { x: bX, y: 303, width: Math.max(3, bW * empP), height: 10, rx: 5, fill: "var(--stat-svg-amber)" });

      const sY0 = 324;
      const sY1 = 364;
      const theoSparkY = sY1 - theoP * (sY1 - sY0);
      ctx.shape(plotLayer, "line", { x1: bX, y1: theoSparkY, x2: bX + bW, y2: theoSparkY, stroke: "var(--stat-svg-blue)", "stroke-width": 1.4, "stroke-dasharray": "4 3" });
      if (history.length >= 2) {
        const sparkPts = history.map((val, i) => [bX + (i / (history.length - 1)) * bW, sY1 - clamp(val, 0, 1) * (sY1 - sY0)]);
        ctx.shape(plotLayer, "path", { d: pathFromPoints(sparkPts), fill: "none", stroke: "var(--stat-svg-amber)", "stroke-width": 2.2 });
      }

      moveHandle(nHandle, curX, toPy(theoP));

      ctx.status(
        trials === 0 ? `n=${n} (${pairs} pairs): ${fmt(theoP * 100, 1)}% match. Run trials!` : `n=${n}, ${trials} rooms: ${fmt(empP * 100, 1)}% vs ${fmt(theoP * 100, 1)}% theory`,
        trials >= 100 && Math.abs((empP || 0) - theoP) < 0.05 ? "good" : "",
      );

      addReadout(ctx, [
        ["Party Size / Pairs", `n = ${n} · ${pairs} pairs`, "var(--stat-svg-blue)"],
        ["Theory 1−Π(365−k)/365", `${fmt(theoP * 100, 1)}%`, "var(--stat-svg-blue)"],
        ["Empirical Collisions", trials > 0 ? `${fmt(empP * 100, 1)}% (${hits}/${trials})` : "0 / 0 (—)", "var(--stat-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("+1 Trial", () => { runTrials(1); ctx.sfx.pop(); render(); }, { className: "stat-btn-sky" }),
      ctx.btn("+100 Trials", () => { runTrials(100); ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    ctrlRow(ctx, [
      ctx.btn("+1000 Trials", () => { runTrials(1000); ctx.sfx.win(); render(); }, { className: "stat-btn-mint" }),
      ctx.btn("↺ Reset", () => { trials = 0; hits = 0; lastRoom = []; lastMatchCount = 0; history = []; ctx.sfx.pop(); render(); }, { className: "stat-btn-coral" }),
    ]);

    render();
  }

  // 4.4: Maximum Likelihood Estimation (MLE) Log-Likelihood Curves (UG)
  function mountMleLogLikelihood(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints } = L();
    const svg = ctx.svg("Log-likelihood curve with draggable parameter handle climbing to MLE peak where score is zero", "0 0 640 400");
    ctx.stage.append(svg);

    let family = "binom"; // binom | normal
    let theta = 0.35; // p in [0.08..0.92] or mu in [1..9]
    const kHeads = 14;
    const nFlips = 20; // MLE = 0.70
    const normSamples = [3.8, 4.9, 5.4, 5.9, 6.2, 6.8]; // mean = 5.5

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const minX = 76;
    const maxX = 564;
    const baseY = 316;
    const topY = 58;

    function logLik(val) {
      if (family === "binom") {
        const p = clamp(val, 0.03, 0.97);
        return kHeads * Math.log(p) + (nFlips - kHeads) * Math.log(1 - p);
      }
      let s = 0;
      for (const x of normSamples) s -= 0.5 * (x - val) ** 2;
      return s;
    }

    function score(val) {
      if (family === "binom") {
        const p = clamp(val, 0.03, 0.97);
        return kHeads / p - (nFlips - kHeads) / (1 - p);
      }
      return normSamples.reduce((s, x) => s + (x - val), 0);
    }

    function domain() {
      return family === "binom" ? [0.08, 0.92] : [2.0, 9.0];
    }

    const toPxX = (v) => {
      const [lo, hi] = domain();
      return minX + ((v - lo) / (hi - lo)) * (maxX - minX);
    };
    const pxToVal = (px) => {
      const [lo, hi] = domain();
      const raw = lo + ((px - minX) / (maxX - minX)) * (hi - lo);
      return clamp(Math.round(raw * 50) / 50, lo, hi);
    };

    const mleHandle = ctx.handle(handleLayer, toPxX(theta), 160, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag candidate parameter along log-likelihood curve" },
      onDrag: {
        onMove: (px) => {
          theta = pxToVal(px);
          ctx.sfx.tone(240 + (1 - Math.min(1, Math.abs(score(theta)) / 30)) * 220, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const [lo, hi] = domain();
      const mleVal = family === "binom" ? kHeads / nFlips : 5.5;
      const maxL = logLik(mleVal);
      const minL = Math.min(logLik(lo), logLik(hi));
      const spanL = Math.max(1, maxL - minL);
      const toPxY = (ll) => clamp(topY + ((maxL - ll) / spanL) * (baseY - topY - 22), topY, baseY);

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });

      const pts = [];
      for (let i = 0; i <= 90; i++) {
        const v = lo + (i / 90) * (hi - lo);
        pts.push([toPxX(v), toPxY(logLik(v))]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--stat-svg-violet)", "stroke-width": 3.5 });

      // MLE dashed vertical
      const mx = toPxX(mleVal);
      ctx.shape(layer, "line", { x1: mx, y1: topY, x2: mx, y2: baseY, stroke: "var(--stat-svg-mint)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "text", { x: mx, y: 40, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `MLE Peak θ̂ = ${fmt(mleVal, 2)}`);

      // Tangent line at current theta
      const cx = toPxX(theta);
      const curL = logLik(theta);
      const cy = toPxY(curL);
      const sc = score(theta);
      const d = (hi - lo) * 0.14;
      const t1 = toPxY(curL - sc * d);
      const t2 = toPxY(curL + sc * d);
      ctx.shape(layer, "line", { x1: toPxX(theta - d), y1: t1, x2: toPxX(theta + d), y2: t2, stroke: "var(--stat-svg-amber)", "stroke-width": 3 });

      for (let i = 0; i <= 4; i++) {
        const tv = lo + (i / 4) * (hi - lo);
        ctx.shape(layer, "text", { x: toPxX(tv), y: baseY + 22, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, fmt(tv, 2));
      }
      ctx.shape(layer, "text", { x: 320, y: 368, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-muted)" }, family === "binom" ? "Data: 14 Heads in 20 Flips" : "Data: [3.8, 4.9, 5.4, 5.9, 6.2, 6.8]");

      moveHandle(mleHandle, cx, cy);

      const atPeak = Math.abs(theta - mleVal) <= 0.04 || (family === "normal" && Math.abs(theta - mleVal) <= 0.15);
      ctx.status(
        atPeak
          ? `Peak reached! Score ℓ'(θ) ≈ 0 at MLE θ̂ = ${fmt(mleVal, 2)}!`
          : `Drag θ until the amber tangent slope ℓ'(θ) = ${fmt(sc, 1)} flattens to 0!`,
        atPeak ? "good" : "",
      );
      addReadout(ctx, [
        ["Model", family === "binom" ? "Binomial (14/20)" : "Normal μ (σ=1)"],
        ["Candidate θ", fmt(theta, 2), "var(--stat-svg-amber)"],
        ["Log-Likelihood ℓ(θ)", fmt(curL, 2), "var(--stat-svg-violet)"],
        ["Score ℓ'(θ)", fmt(sc, 2), atPeak ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "binom", label: "Coin p (14/20)" },
          { value: "normal", label: "Normal Mean μ" },
        ],
        family,
        (v) => {
          family = v;
          theta = v === "binom" ? 0.35 : 3.5;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⛰️ Snap to MLE Peak", () => {
        theta = family === "binom" ? 0.7 : 5.5;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 4.5: Student's t-Tests & p-Value Curves (UG)
  function mountTTestPValues(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints, normPdf, studentTPdf, studentTCdf } = L();
    const svg = ctx.svg("Student's t distribution vs Standard Normal with shaded two-sided p-value tails", "0 0 640 400");
    ctx.stage.append(svg);

    let df = 3; // 2 | 3 | 10 | 100
    let tStat = 2.1;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const minX = 64;
    const maxX = 576;
    const baseY = 312;
    const toPx = (x) => 320 + clamp(x, -4.5, 4.5) * 56;
    const pxToT = (px) => clamp(Math.round(((px - 320) / 56) * 20) / 20, 0.2, 4.2);

    const tHandle = ctx.handle(handleLayer, toPx(tStat), baseY, {
      color: "#b91c1c",
      r: 13,
      hitR: 26,
      label: "|t|",
      pulse: true,
      attrs: { "aria-label": "Drag t-statistic cutoff along horizontal axis" },
      onDrag: {
        onMove: (px) => {
          tStat = pxToT(px);
          ctx.sfx.tone(240 + tStat * 50, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const scaleH = 440;
      const pVal = 2 * (1 - studentTCdf(tStat, df));

      // Two-sided tail shading under t_df
      for (const sign of [-1, 1]) {
        const pts = [[toPx(sign * tStat), baseY]];
        for (let i = 0; i <= 30; i++) {
          const x = sign === 1 ? tStat + (i / 30) * (4.5 - tStat) : -4.5 + (i / 30) * (4.5 - tStat);
          pts.push([toPx(x), baseY - studentTPdf(x, df) * scaleH]);
        }
        pts.push([toPx(sign * 4.5), baseY]);
        if (sign === -1) {
          // ensure closed polygon along baseline
          const negPts = [[toPx(-4.5), baseY]];
          for (let i = 0; i <= 30; i++) {
            const x = -4.5 + (i / 30) * (4.5 - tStat);
            negPts.push([toPx(x), baseY - studentTPdf(x, df) * scaleH]);
          }
          negPts.push([toPx(-tStat), baseY]);
          ctx.shape(layer, "path", { d: pathFromPoints(negPts) + " Z", fill: "var(--stat-svg-coral-fill)" });
        } else {
          ctx.shape(layer, "path", { d: pathFromPoints(pts) + " Z", fill: "var(--stat-svg-coral-fill)" });
        }
      }

      // Reference Normal N(0,1) dashed curve + Student t curve
      const zPts = [];
      const tPts = [];
      for (let i = 0; i <= 100; i++) {
        const x = -4.5 + (i / 100) * 9.0;
        zPts.push([toPx(x), baseY - normPdf(x, 0, 1) * scaleH]);
        tPts.push([toPx(x), baseY - studentTPdf(x, df) * scaleH]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(zPts), fill: "none", stroke: "var(--stat-svg-muted)", "stroke-width": 2.2, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "path", { d: pathFromPoints(tPts), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3.5 });

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      for (let x = -4; x <= 4; x++) {
        const px = toPx(x);
        ctx.shape(layer, "text", { x: px, y: baseY + 29, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, x);
      }

      // Vertical cutoffs ±tStat
      ctx.shape(layer, "line", { x1: toPx(-tStat), y1: 72, x2: toPx(-tStat), y2: baseY, stroke: "var(--stat-svg-coral)", "stroke-width": 2, "stroke-dasharray": "4 3" });
      ctx.shape(layer, "line", { x1: toPx(tStat), y1: 72, x2: toPx(tStat), y2: baseY, stroke: "var(--stat-svg-coral)", "stroke-width": 2.4 });

      ctx.shape(layer, "text", { x: 320, y: 42, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: pVal < 0.05 ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)" }, `t_${df} = ±${fmt(tStat)} · Two-Sided p-value = ${pVal < 0.001 ? "<0.001" : fmt(pVal, 3)}`);
      ctx.shape(layer, "text", { x: 320, y: 62, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--stat-svg-muted)" }, "Dashed: Normal Z · Solid Blue: Student's t (Fatter Tails!)");

      moveHandle(tHandle, toPx(tStat), baseY);

      ctx.status(
        pVal < 0.05
          ? `p = ${fmt(pVal, 3)} < 0.05! Note how small df (${df}) widens tails vs Normal Z.`
          : `p = ${fmt(pVal, 3)} ≥ 0.05 — drag |t| farther out or increase df!`,
        pVal < 0.05 ? "good" : "",
      );
      addReadout(ctx, [
        ["Degrees of Freedom (ν)", df === 100 ? "100 (≈ Z)" : String(df)],
        ["Observed |t|", fmt(tStat), "var(--stat-svg-blue)"],
        ["Two-Sided p-value", pVal < 0.001 ? "< 0.001" : fmt(pVal, 3), pVal < 0.05 ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "df = 2" },
          { value: "5", label: "df = 5" },
          { value: "15", label: "df = 15" },
          { value: "100", label: "df = 100" },
        ],
        String(df),
        (v) => {
          df = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 4.6: ROC / AUC & Type I / Type II Trade-Offs (UG)
  function mountRocAuc(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints, normPdf, normCdf } = L();
    const svg = ctx.svg("ROC curve and score distributions with draggable decision threshold", "0 0 640 400");
    ctx.stage.append(svg);

    let sep = 1.8;
    let tau = 0.0;

    const minX = 48;
    const maxX = 376;
    const baseY = 324;
    const chartH = 228;
    const toPxScore = (s) => minX + ((clamp(s, -3.5, 3.5) + 3.5) / 7.0) * (maxX - minX);
    const pxToTau = (px) => clamp(Math.round((-3.5 + ((px - minX) / (maxX - minX)) * 7.0) * 20) / 20, -3.0, 3.0);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tHandle = ctx.handle(handleLayer, toPxScore(tau), 200, {
      color: "#991b1b",
      r: 12,
      hitR: 26,
      label: "τ",
      pulse: true,
      attrs: { "aria-label": "Drag classifier decision threshold tau" },
      onDrag: {
        onMove: (px) => {
          tau = pxToTau(px);
          ctx.sfx.tone(240 + (tau + 3) * 35, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const mu0 = -sep * 0.5;
      const mu1 = sep * 0.5;
      const sigma = 0.9;
      const peak = normPdf(0, 0, sigma);

      // Left panel: H0 & H1 score distributions
      ctx.shape(layer, "rect", { x: 24, y: 24, width: 374, height: 348, rx: 16, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(layer, "text", { x: 211, y: 46, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "Negative (Blue) vs Positive (Green) Scores");
      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2 });

      const c0 = [], c1 = [];
      for (let i = 0; i <= 80; i++) {
        const s = -3.5 + (i / 80) * 7.0;
        c0.push([toPxScore(s), baseY - (normPdf(s, mu0, sigma) / peak) * chartH]);
        c1.push([toPxScore(s), baseY - (normPdf(s, mu1, sigma) / peak) * chartH]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(c0), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3 });
      ctx.shape(layer, "path", { d: pathFromPoints(c1), fill: "none", stroke: "var(--stat-svg-mint)", "stroke-width": 3 });

      const tx = toPxScore(tau);
      ctx.shape(layer, "line", { x1: tx, y1: 68, x2: tx, y2: baseY, stroke: "var(--stat-svg-coral)", "stroke-width": 2.6 });
      ctx.shape(layer, "text", { x: 211, y: 350, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-muted)" }, "Drag τ left/right to shift classification cutoff");

      // Right panel: ROC Curve [0,1] x [0,1]
      const rX0 = 438, rX1 = 594, rY0 = 90, rY1 = 246;
      ctx.shape(layer, "rect", { x: 410, y: 24, width: 206, height: 348, rx: 16, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(layer, "text", { x: 513, y: 46, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "ROC Curve (TPR vs FPR)");

      ctx.shape(layer, "rect", { x: rX0, y: rY0, width: rX1 - rX0, height: rY1 - rY0, fill: "none", stroke: "var(--stat-svg-ink)", "stroke-width": 1.6 });
      ctx.shape(layer, "line", { x1: rX0, y1: rY1, x2: rX1, y2: rY0, stroke: "var(--stat-svg-grid)", "stroke-width": 1.6, "stroke-dasharray": "4 3" });
      ctx.shape(layer, "text", { x: 516, y: rY1 + 22, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-ink)" }, "False Pos Rate (FPR)");
      ctx.shape(layer, "text", { x: rX0, y: rY0 - 12, "text-anchor": "start", "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-ink)" }, "TPR (Recall)");

      const rocPts = [];
      for (let i = 0; i <= 60; i++) {
        const th = -3.8 + (i / 60) * 7.6;
        const fpr = 1 - normCdf(th, mu0, sigma);
        const tpr = 1 - normCdf(th, mu1, sigma);
        rocPts.push([rX0 + fpr * (rX1 - rX0), rY1 - tpr * (rY1 - rY0)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(rocPts), fill: "none", stroke: "var(--stat-svg-violet)", "stroke-width": 3 });

      const curFpr = 1 - normCdf(tau, mu0, sigma);
      const curTpr = 1 - normCdf(tau, mu1, sigma);
      const auc = normCdf((mu1 - mu0) / (Math.SQRT2 * sigma), 0, 1);
      ctx.shape(layer, "circle", { cx: rX0 + curFpr * (rX1 - rX0), cy: rY1 - curTpr * (rY1 - rY0), r: 6.5, fill: "#991b1b", stroke: "#ffffff", "stroke-width": 2 });

      ctx.shape(layer, "text", { x: 513, y: 306, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--stat-svg-violet)" }, `AUC = ${fmt(auc, 3)}`);
      ctx.shape(layer, "text", { x: 513, y: 330, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--stat-svg-muted)" }, `TPR ${Math.round(curTpr * 100)}% · FPR ${Math.round(curFpr * 100)}%`);

      moveHandle(tHandle, tx, 200);

      ctx.status(`Threshold τ=${fmt(tau, 2)} · TPR=${Math.round(curTpr * 100)}% · FPR=${Math.round(curFpr * 100)}% · AUC=${fmt(auc, 3)}`);
      addReadout(ctx, [
        ["TPR (Recall)", `${fmt(curTpr * 100, 1)}%`, "var(--stat-svg-mint)"],
        ["FPR (Type I)", `${fmt(curFpr * 100, 1)}%`, "var(--stat-svg-coral)"],
        ["AUC", fmt(auc, 3), "var(--stat-svg-violet)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.8", label: "Noisy (AUC≈0.73)" },
          { value: "1.8", label: "Good (AUC≈0.92)" },
          { value: "2.8", label: "Sharp (AUC≈0.98)" },
        ],
        String(sep),
        (v) => {
          sep = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 4.7: ANOVA F-Ratio Variance Split (UG)
  function mountAnovaFRatio(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, meanOf } = L();
    const svg = ctx.svg("Three treatment groups showing between-group separation vs within-group spread for ANOVA F-ratio", "0 0 640 400");
    ctx.stage.append(svg);

    let gap = 1.8; // separation of Group A and Group C from Group B
    let noise = 0.8; // within-group spread
    const offsets = [-1.1, -0.5, 0, 0.5, 1.1];

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gTrackX0 = 96;
    const gTrackX1 = 544;
    const gTrackY = 354;
    const gapToPx = (g) => gTrackX0 + (g / 3.2) * (gTrackX1 - gTrackX0);
    const pxToGap = (px) => clamp(Math.round(((px - gTrackX0) / (gTrackX1 - gTrackX0)) * 3.2 * 10) / 10, 0, 3.2);

    const gapHandle = ctx.handle(handleLayer, gapToPx(gap), gTrackY, {
      color: "#0f6e56",
      r: 12,
      hitR: 26,
      label: "Δ",
      pulse: true,
      attrs: { "aria-label": "Drag between-group separation delta" },
      onDrag: {
        onMove: (px) => {
          gap = pxToGap(px);
          ctx.sfx.tone(240 + gap * 80, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const means = [5.0 - gap, 5.0, 5.0 + gap];
      const groups = means.map((m) => offsets.map((o) => m + o * noise));
      const all = groups.flat();
      const grandMean = meanOf(all);

      const nPer = 5;
      const k = 3;
      const ssBetween = groups.reduce((s, grp) => s + nPer * (meanOf(grp) - grandMean) ** 2, 0);
      const ssWithin = groups.reduce((s, grp) => {
        const gm = meanOf(grp);
        return s + grp.reduce((sg, v) => sg + (v - gm) ** 2, 0);
      }, 0);
      const msBetween = ssBetween / (k - 1);
      const msWithin = Math.max(1e-6, ssWithin / (all.length - k));
      const fRatio = msBetween / msWithin;

      // Vertical value axis [0..10]
      const minY = 290;
      const topY = 58;
      const toPy = (val) => minY - (clamp(val, 0, 10) / 10) * (minY - topY);

      ctx.shape(layer, "line", { x1: 76, y1: topY, x2: 76, y2: minY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.2 });
      ctx.shape(layer, "line", { x1: 76, y1: toPy(grandMean), x2: 564, y2: toPy(grandMean), stroke: "var(--stat-svg-muted)", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "text", { x: 564, y: toPy(grandMean) - 8, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-muted)" }, `Grand Mean = ${fmt(grandMean, 1)}`);

      const colors = ["#0369a1", "#6d28d9", "#0f6e56"];
      const names = ["Group A", "Group B", "Group C"];
      groups.forEach((grp, gIdx) => {
        const gx = 176 + gIdx * 144;
        const gm = meanOf(grp);
        const my = toPy(gm);
        ctx.shape(layer, "line", { x1: gx - 34, y1: my, x2: gx + 34, y2: my, stroke: colors[gIdx], "stroke-width": 4 });
        grp.forEach((val, pIdx) => {
          const jx = gx + (pIdx - 2) * 12;
          const py = toPy(val);
          ctx.shape(layer, "line", { x1: jx, y1: py, x2: jx, y2: my, stroke: colors[gIdx], "stroke-width": 1.6, opacity: 0.6 });
          ctx.shape(layer, "circle", { cx: jx, cy: py, r: 6.5, fill: colors[gIdx], stroke: "#ffffff", "stroke-width": 1.5 });
        });
        ctx.shape(layer, "text", { x: gx, y: minY + 22, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--stat-svg-ink)" }, names[gIdx]);
      });

      ctx.shape(layer, "text", { x: 320, y: 38, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: fRatio >= 3.89 ? "var(--stat-svg-mint)" : "var(--stat-svg-amber)" }, `F-Ratio = MS_Between / MS_Within = ${fmt(fRatio, 2)} (Cutoff F₀.₀₅ ≈ 3.89)`);

      ctx.shape(layer, "rect", { x: gTrackX0, y: gTrackY - 5, width: gTrackX1 - gTrackX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(layer, "rect", { x: gTrackX0, y: gTrackY - 5, width: Math.max(8, gapToPx(gap) - gTrackX0), height: 10, rx: 5, fill: "var(--stat-svg-mint)" });
      ctx.shape(layer, "text", { x: 320, y: gTrackY - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-mint)" }, `Drag Between-Group Separation Δ = ${fmt(gap, 1)}`);
      moveHandle(gapHandle, gapToPx(gap), gTrackY);

      ctx.status(
        fRatio >= 3.89
          ? `F = ${fmt(fRatio, 2)} > 3.89! Between-group signal clearly towers over within-group noise!`
          : `F = ${fmt(fRatio, 2)} ≤ 3.89 — group differences look drowned out by within-group noise.`,
        fRatio >= 3.89 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["MS_Between (df=2)", fmt(msBetween, 2), "var(--stat-svg-mint)"],
        ["MS_Within (df=12)", fmt(msWithin, 2), "var(--stat-svg-amber)"],
        ["F-Ratio", fmt(fRatio, 2), fRatio >= 3.89 ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)"],
        ["η² (Var Explained)", `${Math.round((ssBetween / Math.max(1e-6, ssBetween + ssWithin)) * 100)}%`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.4", label: "Tight σ=0.4" },
          { value: "0.8", label: "Medium σ=0.8" },
          { value: "1.6", label: "Noisy σ=1.6" },
        ],
        String(noise),
        (v) => {
          noise = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 4.8: Bootstrap <canvas> Resampling Lab (UG)
  function mountBootstrapCanvas(ctx) {
    const { clamp, fmt, addReadout, ctrlRow, createCanvasStage, cssVar, meanOf, medianOf } = L();
    const { canvas, g2d, svg, w, h } = createCanvasStage(ctx, "Bootstrap resampling canvas building an empirical sampling distribution");

    const sample = [12, 14, 15, 16, 18, 19, 22, 27, 34, 43];
    let statKind = "mean"; // mean | median
    let boots = [];

    const overlay = ctx.shape(svg, "g", { "pointer-events": "none" });

    function resample(B) {
      const n = sample.length;
      for (let b = 0; b < B; b++) {
        const draw = Array.from({ length: n }, () => sample[Math.floor(Math.random() * n)]);
        boots.push(statKind === "mean" ? meanOf(draw) : medianOf(draw));
      }
      if (boots.length > 1000) boots = boots.slice(-1000);
      ctx.sfx.chime();
      render();
    }

    function render() {
      overlay.replaceChildren();
      const minX = 62;
      const maxX = 578;
      const baseY = 332;
      const chartH = 210;
      const loVal = 10;
      const hiVal = 38;
      const bins = 28;
      const counts = Array(bins).fill(0);
      for (const v of boots) {
        const b = clamp(Math.floor(((v - loVal) / (hiVal - loVal)) * bins), 0, bins - 1);
        counts[b]++;
      }
      const maxC = Math.max(1, ...counts);
      const bw = (maxX - minX) / bins;

      if (g2d) {
        g2d.clearRect(0, 0, w, h);
        const col = cssVar(canvas, "--stat-svg-mint", "#0f6e56");
        g2d.fillStyle = col;
        g2d.globalAlpha = 0.8;
        counts.forEach((c, i) => {
          if (!c) return;
          const bh = (c / maxC) * chartH;
          g2d.fillRect(minX + i * bw + 1.5, baseY - bh, bw - 3, bh);
        });
        g2d.globalAlpha = 1;
      }

      ctx.shape(overlay, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      for (let v = 10; v <= 38; v += 4) {
        const px = minX + ((v - loVal) / (hiVal - loVal)) * (maxX - minX);
        ctx.shape(overlay, "text", { x: px, y: baseY + 22, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, v);
      }

      // Raw sample dots strip at top
      ctx.shape(overlay, "rect", { x: 48, y: 26, width: 544, height: 54, rx: 14, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(overlay, "text", { x: 66, y: 48, "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-muted)" }, "Original Sample (n=10):");
      sample.forEach((v, i) => {
        ctx.shape(overlay, "text", { x: 224 + i * 34, y: 48, "font-size": 12, "font-weight": 900, fill: "var(--stat-svg-blue)" }, v);
      });

      const sorted = [...boots].sort((a, b) => a - b);
      const ciLo = sorted.length >= 20 ? sorted[Math.floor(0.025 * sorted.length)] : null;
      const ciHi = sorted.length >= 20 ? sorted[Math.floor(0.975 * sorted.length)] : null;
      const est = statKind === "mean" ? meanOf(sample) : medianOf(sample);

      if (ciLo !== null && ciHi !== null) {
        const x1 = minX + ((clamp(ciLo, loVal, hiVal) - loVal) / (hiVal - loVal)) * (maxX - minX);
        const x2 = minX + ((clamp(ciHi, loVal, hiVal) - loVal) / (hiVal - loVal)) * (maxX - minX);
        ctx.shape(overlay, "line", { x1, y1: 100, x2: x1, y2: baseY, stroke: "var(--stat-svg-amber)", "stroke-width": 2.5, "stroke-dasharray": "5 3" });
        ctx.shape(overlay, "line", { x1: x2, y1: 100, x2: x2, y2: baseY, stroke: "var(--stat-svg-amber)", "stroke-width": 2.5, "stroke-dasharray": "5 3" });
        ctx.shape(overlay, "text", { x: 320, y: 70, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--stat-svg-amber)" }, `95% Bootstrap CI: [${fmt(ciLo, 1)}, ${fmt(ciHi, 1)}] · Point θ̂ = ${fmt(est, 1)}`);
      }

      const seBoot = boots.length > 1 ? Math.sqrt(L().varianceOf(boots, 1)) : 0;
      ctx.status(`Built ${boots.length} bootstrap ${statKind}s — no bell-curve formula needed!`);
      addReadout(ctx, [
        ["Statistic", statKind === "mean" ? `Mean (${fmt(est, 1)})` : `Median (${fmt(est, 1)})`],
        ["Resamples (B)", String(boots.length)],
        ["Bootstrap SE", fmt(seBoot, 2), "var(--stat-svg-mint)"],
        ["95% Percentile CI", ciLo !== null ? `[${fmt(ciLo, 1)}, ${fmt(ciHi, 1)}]` : "Need ≥ 20", "var(--stat-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "mean", label: "Mean" },
          { value: "median", label: "Median" },
        ],
        statKind,
        (v) => {
          statKind = v;
          boots = [];
          resample(200);
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🥾 +50 Resamples", () => resample(50), { className: "stat-btn-sky" }),
      ctx.btn("⚡ +500 Resamples", () => resample(500), { primary: true }),
    ]);

    resample(200);
  }

  // 4.9: Fisher Information & Cramér-Rao Bound (UG)
  function mountFisherCramerRao(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints } = L();
    const svg = ctx.svg("Cramér-Rao variance lower bound curve 1/I_n(p) = p(1-p)/n with draggable p handle", "0 0 640 400");
    ctx.stage.append(svg);

    let p = 0.5;
    let n = 20;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const minX = 78;
    const maxX = 562;
    const baseY = 316;
    const topY = 64;
    const toPx = (pv) => minX + ((pv - 0.05) / 0.90) * (maxX - minX);
    const pxToP = (px) => clamp(Math.round((0.05 + ((px - minX) / (maxX - minX)) * 0.90) * 50) / 50, 0.05, 0.95);

    const pHandle = ctx.handle(handleLayer, toPx(p), 160, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "p",
      pulse: true,
      attrs: { "aria-label": "Drag Bernoulli probability p along Cramér-Rao bound" },
      onDrag: {
        onMove: (px) => {
          p = pxToP(px);
          ctx.sfx.tone(240 + p * 260, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const infoN = n / Math.max(1e-6, p * (1 - p));
      const crlb = 1 / infoN; // p(1-p)/n
      const maxVar = 0.25 / 10; // scale nicely to n=10 peak (0.025)

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      ctx.shape(layer, "line", { x1: minX, y1: topY, x2: minX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });

      const curvePts = [];
      const toPy = (v) => clamp(baseY - (v / maxVar) * (baseY - topY), topY, baseY);
      for (let i = 0; i <= 90; i++) {
        const pv = 0.05 + (i / 90) * 0.90;
        const v = (pv * (1 - pv)) / n;
        curvePts.push([toPx(pv), toPy(v)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(curvePts), fill: "none", stroke: "var(--stat-svg-violet)", "stroke-width": 3.5 });

      // Shaded achievable unbiased estimator region above the CRLB curve
      const shadePts = [...curvePts, [maxX, topY], [minX, topY]];
      ctx.shape(layer, "path", { d: pathFromPoints(shadePts) + " Z", fill: "var(--stat-svg-violet-fill)", opacity: 0.35 });

      for (const pv of [0.1, 0.3, 0.5, 0.7, 0.9]) {
        ctx.shape(layer, "text", { x: toPx(pv), y: baseY + 22, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, fmt(pv, 1));
      }

      ctx.shape(layer, "text", { x: 320, y: 40, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-violet)" }, `Cramér-Rao Variance Floor: Var(p̂) ≥ 1/I_n(p) = p(1−p)/n`);
      if (window.StemEngines?.common?.callout) {
        window.StemEngines.common.callout(ctx, layer, 320, 103, "Achievable Unbiased Region (Above Curve)", {
          fontSize: 12,
          fontWeight: 800,
          bg: "var(--stat-svg-panel)",
          stroke: "var(--stat-svg-mint)",
          color: "var(--stat-svg-mint)",
          rx: 10,
        });
      } else {
        ctx.shape(layer, "rect", { x: 162, y: 90, width: 316, height: 26, rx: 10, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-mint)", "stroke-width": 1.4 });
        ctx.shape(layer, "text", { x: 320, y: 107, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-mint)" }, "Achievable Unbiased Region (Above Curve)");
      }

      moveHandle(pHandle, toPx(p), toPy(crlb));

      ctx.status(`At p=${fmt(p, 2)}, n=${n}: Fisher Info I_n = ${fmt(infoN, 1)}, so NO unbiased estimator beats Var ≥ ${fmt(crlb, 4)}!`);
      addReadout(ctx, [
        ["True Prob (p) · n", `${fmt(p, 2)} · n = ${n}`],
        ["Fisher Info I_n(p)", fmt(infoN, 1), "var(--stat-svg-blue)"],
        ["CRLB Floor 1/I_n(p)", fmt(crlb, 4), "var(--stat-svg-violet)"],
        ["Min Possible SE", fmt(Math.sqrt(crlb), 3), "var(--stat-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "10", label: "n = 10" },
          { value: "20", label: "n = 20" },
          { value: "50", label: "n = 50" },
        ],
        String(n),
        (v) => {
          n = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  // 4.10: Ridge (L2) vs Lasso (L1) Shrinkage Geometry (UG)
  function mountRidgeLassoShrinkage(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow } = L();
    const svg = ctx.svg("Ridge L2 circle vs Lasso L1 diamond constraint meeting OLS loss ellipses", "0 0 640 400");
    ctx.stage.append(svg);

    let normType = "l1"; // l1 | l2
    let radius = 1.4; // constraint budget ||beta||_q <= radius
    let ols = [1.8, 2.2]; // unconstrained OLS center

    const cx = 320;
    const cy = 216;
    const scale = 60;
    const toPx = (b1, b2) => [cx + b1 * scale, cy - b2 * scale];
    const toBeta = (px, py) => [
      clamp(Math.round(((px - cx) / scale) * 10) / 10, -3.2, 3.2),
      clamp(Math.round(((cy - py) / scale) * 10) / 10, -2.2, 2.2),
    ];

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const [hx0, hy0] = toPx(ols[0], ols[1]);
    const olsHandle = ctx.handle(handleLayer, hx0, hy0, {
      color: "#b45309",
      r: 12,
      hitR: 26,
      label: "β̂",
      pulse: true,
      attrs: { "aria-label": "Drag unconstrained OLS peak around coefficient plane" },
      onDrag: {
        onMove: (px, py) => {
          ols = toBeta(px, py);
          ctx.sfx.tone(260 + Math.hypot(ols[0], ols[1]) * 40, 0.04);
          render();
        },
      },
    });

    // Solve constrained argmin_b (b1 - o1)^2 + 1.8*(b2 - o2)^2 + 0.6*(b1-o1)*(b2-o2) subject to ||b||_q <= radius via fine boundary/interior search
    function solveConstrained() {
      const loss = (b1, b2) => {
        const d1 = b1 - ols[0];
        const d2 = b2 - ols[1];
        return d1 * d1 + 2.2 * d2 * d2 + 0.7 * d1 * d2;
      };
      const inBall = normType === "l1" ? Math.abs(ols[0]) + Math.abs(ols[1]) <= radius : Math.hypot(ols[0], ols[1]) <= radius;
      if (inBall) return ols;

      let best = [0, 0];
      let bestL = Infinity;
      const steps = 360;
      for (let i = 0; i < steps; i++) {
        let b1 = 0;
        let b2 = 0;
        if (normType === "l2") {
          const ang = (i / steps) * Math.PI * 2;
          b1 = radius * Math.cos(ang);
          b2 = radius * Math.sin(ang);
        } else {
          const u = (i / steps) * 4;
          if (u < 1) { b1 = radius * (1 - u); b2 = radius * u; }
          else if (u < 2) { b1 = -radius * (u - 1); b2 = radius * (2 - u); }
          else if (u < 3) { b1 = -radius * (3 - u); b2 = -radius * (u - 2); }
          else { b1 = radius * (u - 3); b2 = -radius * (4 - u); }
        }
        const lv = loss(b1, b2);
        if (lv < bestL) {
          bestL = lv;
          best = [b1, b2];
        }
      }
      return best;
    }

    function render() {
      layer.replaceChildren();
      // Axes beta1, beta2
      ctx.shape(layer, "line", { x1: 72, y1: cy, x2: 568, y2: cy, stroke: "var(--stat-svg-grid)", "stroke-width": 1.8 });
      ctx.shape(layer, "line", { x1: cx, y1: 36, x2: cx, y2: 372, stroke: "var(--stat-svg-grid)", "stroke-width": 1.8 });
      ctx.shape(layer, "text", { x: 562, y: cy - 8, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-muted)" }, "β₁");
      ctx.shape(layer, "text", { x: cx + 10, y: 48, "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-muted)" }, "β₂");

      // Constraint region
      const rPx = radius * scale;
      if (normType === "l2") {
        ctx.shape(layer, "circle", { cx, cy, r: rPx, fill: "var(--stat-svg-blue-fill)", stroke: "var(--stat-svg-blue)", "stroke-width": 3 });
      } else {
        ctx.shape(layer, "polygon", {
          points: `${cx},${cy - rPx} ${cx + rPx},${cy} ${cx},${cy + rPx} ${cx - rPx},${cy}`,
          fill: "var(--stat-svg-mint-fill)",
          stroke: "var(--stat-svg-mint)",
          "stroke-width": 3,
        });
      }

      // Tilted OLS error contours around ols
      const [ox, oy] = toPx(ols[0], ols[1]);
      for (const s of [0.45, 0.9, 1.45, 2.1]) {
        ctx.shape(layer, "ellipse", {
          cx: ox,
          cy: oy,
          rx: s * scale,
          ry: s * 0.62 * scale,
          transform: `rotate(-18 ${ox} ${oy})`,
          fill: "none",
          stroke: "var(--stat-svg-coral)",
          "stroke-width": 1.6,
          "stroke-dasharray": "5 4",
        });
      }

      // Constrained solution dot
      const sol = solveConstrained();
      const [sx, sy] = toPx(sol[0], sol[1]);
      ctx.shape(layer, "circle", { cx: sx, cy: sy, r: 8, fill: "#b91c1c", stroke: "#ffffff", "stroke-width": 2.2 });

      const sparse = Math.abs(sol[0]) < 0.06 || Math.abs(sol[1]) < 0.06;
      ctx.shape(layer, "text", { x: 320, y: 28, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: sparse ? "var(--stat-svg-mint)" : "var(--stat-svg-blue)" }, `${normType === "l1" ? "Lasso L₁ Diamond" : "Ridge L₂ Circle"} Solution: (${fmt(sol[0], 2)}, ${fmt(sol[1], 2)})${sparse ? " · Exact Zero!" : ""}`);

      moveHandle(olsHandle, ox, oy);

      ctx.status(
        sparse
          ? "Corner hit! Lasso's pointy L₁ diamond forces one coefficient to exact 0 (feature selection)!"
          : "Drag β̂ around or shrink budget t to compare L₁ diamond corners vs smooth L₂ circle!",
        sparse ? "good" : "",
      );
      addReadout(ctx, [
        ["Penalty", normType === "l1" ? "Lasso L₁ (|β₁|+|β₂| ≤ t)" : "Ridge L₂ (β₁²+β₂² ≤ t²)"],
        ["Budget (t)", fmt(radius, 1)],
        ["OLS β̂", `(${fmt(ols[0], 1)}, ${fmt(ols[1], 1)})`, "var(--stat-svg-amber)"],
        ["Shrunk β*", `(${fmt(sol[0], 2)}, ${fmt(sol[1], 2)})`, sparse ? "var(--stat-svg-mint)" : "var(--stat-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "l1", label: "Lasso (L₁ Diamond)" },
          { value: "l2", label: "Ridge (L₂ Circle)" },
        ],
        normType,
        (v) => {
          normType = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.8", label: "Tight t=0.8" },
          { value: "1.4", label: "Med t=1.4" },
          { value: "2.2", label: "Loose t=2.2" },
        ],
        String(radius),
        (v) => {
          radius = Number(v);
          render();
        },
      ),
    ]);

    render();
  }

  const chapters = [
    {
      id: "clt-sampler",
      tier: "ug",
      icon: "🧪",
      title: "Central Limit Theorem Live Sampler",
      prompt: "Draw sample means (n=1, 5, 30) from skewed or bimodal urns — watch them turn Gaussian!",
      speech: {
        en: "Draw samples of size thirty from a skewed or bimodal urn and watch their means form a bell curve!",
        fr: "Tire des échantillons de taille trente d’une urne asymétrique et regarde leurs moyennes former une courbe en cloche !",
        zh: "从偏态或双峰总体中抽取样本容量为三十的样本，看看样本均值怎么变成正态钟形！",
        yue: "由偏態或者雙峰總體抽樣，睇下三十個樣本嘅平均值點樣變成正態鐘形！",
      },
      biggerIdea: {
        summary: "The Central Limit Theorem (CLT) explains why bell curves appear everywhere: no matter how skewed or two-humped the population is, the distribution of sample means converges to Normal(μ, σ²/n).",
        formula: "x̄ ~ approx N(μ, σ²/n) · Standard Error SE = σ / √n",
        note: "Notice how increasing n from 1 to 30 narrows the bell by √30 ≈ 5.5×!",
      },
      mount: (ctx) => mountCltSampler(L().wrapCtx(ctx)),
    },
    {
      id: "confidence-intervals",
      tier: "ug",
      icon: "🌧️",
      title: "Confidence Intervals Coverage Rain",
      prompt: "Drop 20 confidence intervals around true μ — see roughly 19 out of 20 catch the blue line!",
      speech: {
        en: "Drop twenty ninety-five percent confidence intervals and count how many catch the true mean line!",
        fr: "Laisse tomber vingt intervalles de confiance à quatre-vingt-quinze pour cent et compte combien attrapent la vraie moyenne !",
        zh: "投下二十个百分之九十五置信区间，看看大概有多少个抓住了真实的总体均值线！",
        yue: "跌二十個百分之九十五置信區間落嚟，數下有幾多個捉得住真實平均值條線！",
      },
      biggerIdea: {
        summary: "A 95% confidence interval does NOT mean μ jumps around—the parameter μ is fixed while random intervals rain around it. About 95% of repeated intervals cover true μ.",
        formula: "x̄ ± z* · (σ / √n) · z* = 1.645 (90%), 1.96 (95%), 2.576 (99%)",
        note: "Quadrupling sample size n halves the interval half-width!",
      },
      mount: (ctx) => mountConfidenceIntervals(L().wrapCtx(ctx)),
    },
    {
      id: "birthday-paradox-lln",
      tier: "ug",
      icon: "🎂",
      title: "Birthday Paradox & Law of Large Numbers",
      prompt: "Drag party size n along the curve and run +100 or +1000 rooms — watch 23 guests cross 50% matches!",
      speech: {
        en: "Drag party size to twenty-three and run hundreds of simulated rooms to watch collision odds converge past fifty percent!",
        fr: "Fais glisser la taille du groupe à vingt-trois et lance cent ou mille essais pour voir la fréquence converger au-delà de cinquante pour cent !",
        zh: "把聚会人数拖到二十三人，运行上百或上千次房间模拟，看看大数定律下生日碰撞率怎样稳稳超过百分之五十！",
        yue: "將派對人數拉去二十三人，模擬幾百或一千個房間，睇下大數定律點樣令撞生日機會穩穩超過百分之五十！",
      },
      biggerIdea: {
        summary: "Why do only 23 people give a 50.7% chance of a shared birthday? Because 23 guests create 23×22/2 = 253 pairs to check! By the Law of Large Numbers, empirical room matches converge to the exact curve as trials grow.",
        formula: "P(match) = 1 − ∏_{k=0}^{n−1} (365 − k)/365,   Pairs = n(n−1)/2",
        note: "At n = 23, P(match) ≈ 50.73%; by n = 50, it climbs above 97%!",
      },
      mount: (ctx) => mountBirthdayParadoxLln(L().wrapCtx(ctx)),
    },
    {
      id: "mle-log-likelihood",
      tier: "ug",
      icon: "⛰️",
      title: "MLE & Log-Likelihood Curves",
      prompt: "Drag θ along the log-likelihood hill until the tangent score ℓ'(θ) = 0 hits the exact MLE peak!",
      speech: {
        en: "Drag theta along the log-likelihood curve until the tangent flattens to zero at the maximum likelihood peak!",
        fr: "Fais glisser thêta sur la courbe de log-vraisemblance jusqu’au sommet où la dérivée s’annule !",
        zh: "沿着对数似然曲线拖动参数 θ，爬到切线斜率为零的最大似然山峰！",
        yue: "沿住對數似然曲線拉動參數 θ，爬到切線斜率等於零嘅最大似然山頂！",
      },
      biggerIdea: {
        summary: "Maximum Likelihood Estimation (MLE) asks: which parameter θ makes the observed data most probable? Taking logs turns products of probabilities into smooth sums whose peak sits where the score derivative ℓ'(θ) = 0.",
        formula: "ℓ(θ) = ∑ log p(xᵢ | θ) · Score ℓ'(θ̂) = 0",
        note: "For 14 Heads in 20 flips, MLE simply recovers the observed proportion 14/20 = 0.70!",
      },
      mount: (ctx) => mountMleLogLikelihood(L().wrapCtx(ctx)),
    },
    {
      id: "t-test-p-value-tails",
      tier: "ug",
      icon: "🏔️",
      title: "Student's t-Tests & p-Value Curves",
      prompt: "Drag |t| along the axis and change df ν to compare heavy-tailed t_ν curves against Normal Z!",
      speech: {
        en: "Drag the t-statistic and switch degrees of freedom to see how Student's t adds extra probability in the tails!",
        fr: "Déplace la statistique t et change les degrés de liberté pour voir les queues plus lourdes de la loi de Student !",
        zh: "拖动 t 统计量并切换自由度，看看小样本下 t 分布比正态分布更厚的尾部！",
        yue: "拉動 t 統計量同切換自由度，睇下小樣本時 t 分佈點樣有更厚嘅尾巴！",
      },
      biggerIdea: {
        summary: "When we estimate standard deviation s from a small sample instead of knowing true σ, extra uncertainty puts heavier tails in t_ν. As degrees of freedom ν grow, Student's t converges to the dashed Normal Z.",
        formula: "t = (x̄ − μ₀) / (s / √n) ~ t_{n−1} · p = 2 P(T ≥ |t|)",
        note: "William Gosset published Student's t under a pen name while testing barley quality at Guinness!",
      },
      mount: (ctx) => mountTTestPValues(L().wrapCtx(ctx)),
    },
    {
      id: "roc-auc-tradeoff",
      tier: "ug",
      icon: "📡",
      title: "ROC/AUC & Type I/II Trade-Offs",
      prompt: "Drag classifier cutoff τ to trade True Positive Recall against False Positive alarms along the ROC curve!",
      speech: {
        en: "Slide the decision threshold tau and watch the live operating point trace out the purple ROC curve!",
        fr: "Fais glisser le seuil de décision tau pour tracer le compromis sensibilité contre faux positifs sur la courbe ROC !",
        zh: "拖动分类阈值 τ，观察真阳性率与假阳性率如何沿着紫色 ROC 曲线互相权衡！",
        yue: "拉動分類門檻 τ，睇下真陽性率同假陽性率點樣沿住紫色 ROC 曲線互相權衡！",
      },
      biggerIdea: {
        summary: "Every classifier threshold τ trades false alarms (FPR) against true detections (TPR). Sweeping τ from −∞ to +∞ traces the ROC curve, whose area AUC equals the probability a random positive outscores a random negative.",
        formula: "TPR = P(S > τ | Y=1), FPR = P(S > τ | Y=0), AUC ∈ [0.5, 1]",
        note: "An AUC of 0.50 is coin-flip guessing; 1.00 means perfect separation.",
      },
      mount: (ctx) => mountRocAuc(L().wrapCtx(ctx)),
    },
    {
      id: "anova-f-ratio",
      tier: "ug",
      icon: "🎼",
      title: "ANOVA F-Ratio Variance Split",
      prompt: "Drag separation Δ and toggle within-group noise σ to watch F = MS_Between / MS_Within jump!",
      speech: {
        en: "Pull the three group means apart and tune within-group noise to watch the ANOVA F-ratio compare signal to noise!",
        fr: "Écarte les moyennes des trois groupes et ajuste le bruit interne pour voir le ratio F comparer signal et bruit !",
        zh: "拉开三组均值的距离并调节组内噪声，看看方差分析 F 比率如何比较组间信号与组内噪声！",
        yue: "拉開三組平均值距離同調校組內雜訊，睇下方差分析 F 比率點樣比較組間訊號同雜訊！",
      },
      biggerIdea: {
        summary: "Analysis of Variance (ANOVA) tests whether multiple group means differ by splitting total variation into Between-Group signal and Within-Group noise. High F means group means stand well above random scatter.",
        formula: "SS_Total = SS_Between + SS_Within · F = MS_Between / MS_Within",
        note: "With k = 3 groups and n = 15 total points, F > 3.89 rejects equal means at α = 0.05.",
      },
      mount: (ctx) => mountAnovaFRatio(L().wrapCtx(ctx)),
    },
    {
      id: "bootstrap-resampling",
      tier: "ug",
      icon: "🥾",
      title: "Bootstrap Resampling Canvas",
      prompt: "Resample with replacement on the canvas to build 95% confidence intervals without assuming normality!",
      speech: {
        en: "Run hundreds of bootstrap resamples with replacement on the canvas to estimate uncertainty directly from your sample!",
        fr: "Lance des centaines de rééchantillonnages bootstrap avec remise pour estimer l’incertitude sans hypothèse normale !",
        zh: "在画布上执行几百次有放回自助法重采样，不用假设正态分布就能构造置信区间！",
        yue: "喺畫布上做幾百次有放回自助重抽樣，唔使假設正態分佈都可以計出置信區間！",
      },
      biggerIdea: {
        summary: "Bradley Efron's Bootstrap treats your sample like a mini-population and draws B new samples of size n with replacement. The middle 95% of those resampled statistics forms a distribution-free confidence interval!",
        formula: "SE_boot = SD(θ̂*₁, …, θ̂*_B) · 95% CI = [q₀.₀₂₅, q₀.₉₇₅]",
        note: "The Bootstrap works effortlessly for medians, ratios, and skewed data where textbook formulas struggle.",
      },
      mount: (ctx) => mountBootstrapCanvas(L().wrapCtx(ctx)),
    },
    {
      id: "fisher-info-cramer-rao",
      tier: "ug",
      icon: "💎",
      title: "Fisher Information & Cramér-Rao Bound",
      prompt: "Drag probability p along the Cramér-Rao variance floor — no unbiased estimator can dip below 1/I_n(p)!",
      speech: {
        en: "Drag probability p along the Cramér-Rao curve to see the exact speed limit on how precise any unbiased estimator can be!",
        fr: "Fais glisser p sur la borne de Cramér-Rao pour voir la limite fondamentale de variance de tout estimateur sans biais !",
        zh: "沿着克拉美-罗下界曲线拖动概率 p，看看任何无偏估计量都无法突破的方差下限！",
        yue: "沿住克拉美-羅下界曲線拉動概率 p，睇下任何無偏估計都突破唔到嘅方差下限！",
      },
      biggerIdea: {
        summary: "Fisher Information I_n(θ) = −E[ℓ''(θ)] measures how sharply curved the log-likelihood peak is. The Cramér-Rao Lower Bound proves that every unbiased estimator has variance at least 1 / I_n(θ).",
        formula: "Var(θ̂) ≥ 1 / I_n(θ) = p(1 − p) / n (Bernoulli)",
        note: "An unbiased estimator whose variance hits 1 / I_n(θ) is called statistically efficient!",
      },
      mount: (ctx) => mountFisherCramerRao(L().wrapCtx(ctx)),
    },
    {
      id: "ridge-lasso-shrinkage",
      tier: "ug",
      icon: "💠",
      title: "Ridge vs Lasso Shrinkage Geometry",
      prompt: "Drag OLS β̂ and flip L₁ diamond vs L₂ circle — see why Lasso corners snap weights to exact zero!",
      speech: {
        en: "Drag the least-squares peak and switch between the L1 diamond and L2 circle to see why Lasso produces exact zeros!",
        fr: "Déplace le sommet des moindres carrés et compare le losange L1 au cercle L2 pour voir pourquoi le Lasso met des poids à zéro !",
        zh: "拖动最小二乘中心点并切换 L1 菱形与 L2 圆形约束，看看为什么 Lasso 更容易切到坐标轴产生稀疏零解！",
        yue: "拉動最小二乘中心點同切換 L1 菱形同 L2 圓形約束，睇下點解 Lasso 會切中座標軸變零！",
      },
      biggerIdea: {
        summary: "Adding an L₁ penalty constrains weights inside a diamond whose sharp tips sit right on the axes, so expanding loss ellipses tend to hit a corner where one coordinate is zero. Ridge's smooth L₂ circle shrinks both weights without zeroing them.",
        formula: "Lasso: min ||y − Xβ||² + λ||β||₁ · Ridge: min ||y − Xβ||² + λ||β||₂²",
        note: "Lasso performs automatic variable selection while Ridge excels when many correlated predictors matter.",
      },
      mount: (ctx) => mountRidgeLassoShrinkage(L().wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("statistics", "u4-ug-estimation", chapters);
  }
})();
