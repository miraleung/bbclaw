/* Unit 5 (Master's): Power, Conjugacy, MCMC, EM, GLM, PCA, KDE, FDR & Survival — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const L = () => window.StatisticsLab;

  // 5.1: Hypothesis Testing, p-Value & Power
  function mountHypothesisPower(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints, normPdf, normCdf } = L();
    const svg = ctx.svg("Null H0 and Alternative H1 curves showing alpha, beta, and statistical power", "0 0 640 400");
    ctx.stage.append(svg);

    let delta = 2.2;
    let alpha = 0.05;

    const zCritTable = { "0.1": 1.282, "0.05": 1.645, "0.01": 2.326 };
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const minX = 64;
    const maxX = 576;
    const baseY = 324;
    const toPx = (z) => 220 + z * 54;
    const toDelta = (px) => clamp(Math.round(((px - 220) / 54) * 10) / 10, 0.4, 4.0);

    const h1Handle = ctx.handle(handleLayer, toPx(delta), 132, {
      color: "#0f6e56",
      r: 13,
      hitR: 26,
      label: "H₁",
      pulse: true,
      attrs: { "aria-label": "Drag Alternative distribution H1 effect size" },
      onDrag: {
        onMove: (px) => {
          const next = toDelta(px);
          if (next !== delta) {
            delta = next;
            ctx.sfx.tone(240 + delta * 50, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const zc = zCritTable[String(alpha)];
      const beta = normCdf(zc - delta, 0, 1);
      const power = 1 - beta;

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.5 });

      const aPts = [[toPx(zc), baseY]];
      for (let i = 0; i <= 30; i++) {
        const z = zc + (i / 30) * (6.2 - zc);
        aPts.push([toPx(z), baseY - normPdf(z, 0, 1) * 480]);
      }
      aPts.push([toPx(6.2), baseY]);
      ctx.shape(layer, "path", { d: pathFromPoints(aPts) + " Z", fill: "var(--stat-svg-coral-fill)" });

      const bPts = [[toPx(-2.6), baseY]];
      for (let i = 0; i <= 30; i++) {
        const z = -2.6 + (i / 30) * (zc + 2.6);
        bPts.push([toPx(z), baseY - normPdf(z, delta, 1) * 480]);
      }
      bPts.push([toPx(zc), baseY]);
      ctx.shape(layer, "path", { d: pathFromPoints(bPts) + " Z", fill: "var(--stat-svg-amber-fill)" });

      const pPts = [[toPx(zc), baseY]];
      for (let i = 0; i <= 40; i++) {
        const z = zc + (i / 40) * (6.2 - zc);
        pPts.push([toPx(z), baseY - normPdf(z, delta, 1) * 480]);
      }
      pPts.push([toPx(6.2), baseY]);
      ctx.shape(layer, "path", { d: pathFromPoints(pPts) + " Z", fill: "var(--stat-svg-mint-fill)" });

      const c0 = [];
      const c1 = [];
      for (let i = 0; i <= 90; i++) {
        const z = -2.6 + (i / 90) * 8.8;
        c0.push([toPx(z), baseY - normPdf(z, 0, 1) * 480]);
        c1.push([toPx(z), baseY - normPdf(z, delta, 1) * 480]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(c0), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3 });
      ctx.shape(layer, "path", { d: pathFromPoints(c1), fill: "none", stroke: "var(--stat-svg-mint)", "stroke-width": 3 });

      const cx = toPx(zc);
      ctx.shape(layer, "line", { x1: cx, y1: 68, x2: cx, y2: baseY, stroke: "var(--stat-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "text", { x: cx, y: 54, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--stat-svg-coral)" }, `Cutoff z* = ${fmt(zc)}`);

      ctx.shape(layer, "text", { x: toPx(0), y: 108, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-blue)" }, "H₀ (No Effect)");
      ctx.shape(layer, "text", { x: clamp(toPx(delta) + 46, 120, 490), y: 108, "text-anchor": "start", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `Power ${Math.round(power * 100)}%`);

      moveHandle(h1Handle, toPx(delta), 132);

      ctx.status(
        power >= 0.8
          ? `Great design! ${Math.round(power * 100)}% power catches real effects cleanly at α = ${alpha}.`
          : `Low power (${Math.round(power * 100)}%)! Drag H₁ right (bigger effect / sample n) to boost power ≥ 80%.`,
        power >= 0.8 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Effect Separation (δ)", `${fmt(delta, 1)} SE`],
        ["Type I Error (α)", String(alpha), "var(--stat-svg-coral)"],
        ["Type II Error (β)", fmt(beta, 2), "var(--stat-svg-amber)"],
        ["Power (1 − β)", `${Math.round(power * 100)}%`, "var(--stat-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.1", label: "α = 0.10" },
          { value: "0.05", label: "α = 0.05" },
          { value: "0.01", label: "α = 0.01" },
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

  // 5.2: Conjugate Beta-Binomial & Gamma-Poisson Updater
  function mountBayesianBeta(ctx) {
    const { clamp, fmt, addReadout, ctrlRow, pathFromPoints, betaPdf, gammaPdf } = L();
    const svg = ctx.svg("Conjugate Beta-Binomial and Gamma-Poisson prior and posterior curves", "0 0 640 400");
    ctx.stage.append(svg);

    let family = "beta"; // beta | gamma
    const priors = {
      flat: { label: "Flat (1,1)", a: 1, b: 1 },
      fair: { label: "Fair (6,6)", a: 6, b: 6 },
      skeptic: { label: "Low (2,8)", a: 2, b: 8 },
    };
    let priorId = "flat";
    let heads = 0;
    let tails = 0;
    let poisEvents = 6;
    let poisTime = 2;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const btnSlot = ctx.E("div", { class: "stat-ctrl-row" });

    function renderButtons() {
      btnSlot.replaceChildren();
      if (family === "beta") {
        btnSlot.append(
          ctx.btn("⭐ +1 Heads", () => { heads++; ctx.sfx.chime(); render(); }, { className: "stat-btn-amber" }),
          ctx.btn("🔵 +1 Tails", () => { tails++; ctx.sfx.pop(); render(); }, { className: "stat-btn-sky" }),
          ctx.btn("🎲 +10 (p=0.7)", () => {
            for (let i = 0; i < 10; i++) {
              if (Math.random() < 0.7) heads++;
              else tails++;
            }
            ctx.sfx.win();
            render();
          }, { primary: true }),
          ctx.btn("↺ Reset", () => { heads = 0; tails = 0; ctx.sfx.pop(); render(); }),
        );
      } else {
        btnSlot.append(
          ctx.btn("⚡ +4 Events / 1 hr", () => { poisEvents += 4; poisTime += 1; ctx.sfx.chime(); render(); }, { primary: true }),
          ctx.btn("🕒 +1 Quiet hr (0)", () => { poisTime += 1; ctx.sfx.pop(); render(); }, { className: "stat-btn-sky" }),
          ctx.btn("↺ Reset", () => { poisEvents = 6; poisTime = 2; ctx.sfx.pop(); render(); }),
        );
      }
    }

    function render() {
      layer.replaceChildren();
      const minX = 74;
      const maxX = 566;
      const baseY = 326;
      const chartH = 240;

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.5 });

      if (family === "beta") {
        const pr = priors[priorId];
        const postA = pr.a + heads;
        const postB = pr.b + tails;

        for (let t = 0; t <= 10; t += 2) {
          const px = minX + (t / 10) * (maxX - minX);
          ctx.shape(layer, "text", { x: px, y: baseY + 24, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, fmt(t / 10, 1));
        }

        const prPts = [];
        const poPts = [];
        let maxDens = 1.5;
        for (let i = 1; i <= 99; i++) {
          const x = i / 100;
          maxDens = Math.max(maxDens, betaPdf(x, pr.a, pr.b), betaPdf(x, postA, postB));
        }
        for (let i = 1; i <= 99; i++) {
          const x = i / 100;
          const px = minX + x * (maxX - minX);
          prPts.push([px, baseY - (betaPdf(x, pr.a, pr.b) / maxDens) * chartH]);
          poPts.push([px, baseY - (betaPdf(x, postA, postB) / maxDens) * chartH]);
        }

        ctx.shape(layer, "path", { d: pathFromPoints(prPts), fill: "none", stroke: "var(--stat-svg-muted)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
        ctx.shape(layer, "path", { d: pathFromPoints([[minX, baseY], ...poPts, [maxX, baseY]]) + " Z", fill: "var(--stat-svg-violet-fill)" });
        ctx.shape(layer, "path", { d: pathFromPoints(poPts), fill: "none", stroke: "var(--stat-svg-violet)", "stroke-width": 3.5 });

        const postMean = postA / (postA + postB);
        const meanX = minX + postMean * (maxX - minX);
        ctx.shape(layer, "line", { x1: meanX, y1: 68, x2: meanX, y2: baseY, stroke: "var(--stat-svg-violet)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
        ctx.shape(layer, "text", { x: clamp(meanX, 130, 510), y: 52, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-violet)" }, `E[θ|data] = ${fmt(postMean)}`);

        ctx.status(`Beta-Binomial: ${heads} Heads, ${tails} Tails → Posterior Beta(${postA}, ${postB})`);
        addReadout(ctx, [
          ["Prior", `Beta(${pr.a}, ${pr.b})`],
          ["Data", `${heads} H · ${tails} T`],
          ["Posterior", `Beta(${postA}, ${postB})`, "var(--stat-svg-violet)"],
          ["Posterior Mean", fmt(postMean), "var(--stat-svg-mint)"],
        ]);
      } else {
        const a0 = 2;
        const b0 = 1;
        const postA = a0 + poisEvents;
        const postB = b0 + poisTime;
        const maxLam = 8;

        for (let t = 0; t <= maxLam; t += 2) {
          const px = minX + (t / maxLam) * (maxX - minX);
          ctx.shape(layer, "text", { x: px, y: baseY + 24, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, t);
        }

        const prPts = [];
        const poPts = [];
        let maxDens = 0.4;
        for (let i = 1; i <= 96; i++) {
          const x = (i / 96) * maxLam;
          maxDens = Math.max(maxDens, gammaPdf(x, a0, b0), gammaPdf(x, postA, postB));
        }
        for (let i = 1; i <= 96; i++) {
          const x = (i / 96) * maxLam;
          const px = minX + (x / maxLam) * (maxX - minX);
          prPts.push([px, baseY - (gammaPdf(x, a0, b0) / maxDens) * chartH]);
          poPts.push([px, baseY - (gammaPdf(x, postA, postB) / maxDens) * chartH]);
        }

        ctx.shape(layer, "path", { d: pathFromPoints(prPts), fill: "none", stroke: "var(--stat-svg-muted)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
        ctx.shape(layer, "path", { d: pathFromPoints([[minX, baseY], ...poPts, [maxX, baseY]]) + " Z", fill: "var(--stat-svg-mint-fill)" });
        ctx.shape(layer, "path", { d: pathFromPoints(poPts), fill: "none", stroke: "var(--stat-svg-mint)", "stroke-width": 3.5 });

        const postMean = postA / postB;
        const meanX = minX + (clamp(postMean, 0, maxLam) / maxLam) * (maxX - minX);
        ctx.shape(layer, "line", { x1: meanX, y1: 68, x2: meanX, y2: baseY, stroke: "var(--stat-svg-mint)", "stroke-width": 2.5, "stroke-dasharray": "5 4" });
        ctx.shape(layer, "text", { x: clamp(meanX, 130, 510), y: 52, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `E[λ|data] = ${fmt(postMean)}/hr`);

        ctx.status(`Gamma-Poisson: ${poisEvents} events in ${poisTime} hrs → Gamma(${postA}, ${postB})`);
        addReadout(ctx, [
          ["Prior", `Gamma(${a0}, ${b0})`],
          ["Observed", `${poisEvents} events / ${poisTime} hrs`],
          ["Posterior", `Gamma(${postA}, ${postB})`, "var(--stat-svg-mint)"],
          ["Mean Rate λ", `${fmt(postMean)}/hr`, "var(--stat-svg-blue)"],
        ]);
      }
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "beta", label: "Beta-Binomial" },
          { value: "gamma", label: "Gamma-Poisson" },
        ],
        family,
        (v) => {
          family = v;
          renderButtons();
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "flat", label: "Flat (1,1)" },
          { value: "fair", label: "Fair (6,6)" },
          { value: "skeptic", label: "Skeptic (2,8)" },
        ],
        priorId,
        (v) => {
          priorId = v;
          render();
        },
      ),
    ]);
    ctx.controls.append(btnSlot);

    renderButtons();
    render();
  }

  // 5.3: MCMC Metropolis-Hastings <canvas> Walker
  function mountMcmcWalker(ctx) {
    const { clamp, fmt, addReadout, ctrlRow, pathFromPoints, normPdf, randNorm, createCanvasStage, cssVar } = L();
    const { canvas, g2d, svg, w, h } = createCanvasStage(ctx, "Metropolis-Hastings canvas sampler and walker across a bimodal target");

    let propSigma = 1.6;
    let x = -2.0;
    let samples = [x];
    let accepted = 0;
    let proposed = 0;
    let timer = null;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    ctx.onCleanup(() => {
      if (timer) clearInterval(timer);
    });

    function targetPdf(v) {
      return 0.45 * normPdf(v, -2.2, 0.7) + 0.55 * normPdf(v, 2.2, 0.9);
    }

    function stepOnce() {
      const cand = x + propSigma * randNorm();
      proposed++;
      const alpha = Math.min(1, targetPdf(cand) / Math.max(1e-12, targetPdf(x)));
      if (Math.random() < alpha && cand >= -5.5 && cand <= 5.5) {
        x = cand;
        accepted++;
      }
      samples.push(x);
      if (samples.length > 800) samples = samples.slice(-800);
    }

    function render() {
      layer.replaceChildren();
      const minX = 64;
      const maxX = 576;
      const baseY = 316;
      const chartH = 228;
      const toPx = (v) => 320 + (clamp(v, -5.5, 5.5) / 5.5) * 256;

      const bins = 26;
      const counts = Array(bins).fill(0);
      samples.forEach((v) => {
        const b = clamp(Math.floor(((v + 5.5) / 11) * bins), 0, bins - 1);
        counts[b]++;
      });
      const maxC = Math.max(1, ...counts);
      const bw = (maxX - minX) / bins;

      if (g2d) {
        g2d.clearRect(0, 0, w, h);
        const barCol = cssVar(canvas, "--stat-svg-blue", "#0369a1");
        g2d.fillStyle = barCol;
        g2d.globalAlpha = 0.5;
        counts.forEach((c, i) => {
          if (!c) return;
          const bh = (c / maxC) * chartH * 0.9;
          g2d.fillRect(minX + i * bw + 1, baseY - bh, bw - 2, bh);
        });
        g2d.globalAlpha = 1;
      }

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.5 });
      for (let t = -4; t <= 4; t += 2) {
        const px = toPx(t);
        ctx.shape(layer, "text", { x: px, y: baseY + 22, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, t);
      }

      const maxTarget = 0.28;
      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const v = -5.5 + (i / 100) * 11;
        pts.push([toPx(v), baseY - (targetPdf(v) / maxTarget) * chartH]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--stat-svg-amber)", "stroke-width": 3.5 });

      const wx = toPx(x);
      const wy = baseY - (targetPdf(x) / maxTarget) * chartH;
      const haloW = (propSigma / 5.5) * 256;
      ctx.shape(layer, "line", { x1: clamp(wx - haloW, minX, maxX), y1: wy, x2: clamp(wx + haloW, minX, maxX), y2: wy, stroke: "var(--stat-svg-violet)", "stroke-width": 3, "stroke-dasharray": "4 3" });
      ctx.shape(layer, "circle", { cx: wx, cy: wy, r: 8.5, fill: "#6d28d9", stroke: "#ffffff", "stroke-width": 2.5 });

      const accPct = proposed ? Math.round((accepted / proposed) * 100) : 0;
      ctx.status(`Walker at x = ${fmt(x)} · Acceptance ${accPct}% — balanced σ hops between both hills!`);
      addReadout(ctx, [
        ["Proposal Step (σ)", fmt(propSigma, 1)],
        ["Current x", fmt(x), "var(--stat-svg-violet)"],
        ["Samples", String(samples.length)],
        ["Accept Rate", `${accPct}%`, accPct >= 20 && accPct <= 60 ? "var(--stat-svg-mint)" : "var(--stat-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.3", label: "Tiny σ=0.3" },
          { value: "1.6", label: "Good σ=1.6" },
          { value: "5.5", label: "Huge σ=5.5" },
        ],
        String(propSigma),
        (v) => {
          propSigma = Number(v);
          render();
        },
      ),
    ]);

    const autoBtn = ctx.btn("▶ Auto Walk", () => {
      if (timer) {
        clearInterval(timer);
        timer = null;
        autoBtn.textContent = "▶ Auto Walk";
      } else {
        autoBtn.textContent = "⏸ Pause";
        timer = setInterval(() => {
          for (let i = 0; i < 4; i++) stepOnce();
          render();
        }, 70);
      }
      ctx.sfx.pop();
    }, { className: "stat-btn-violet" });

    ctrlRow(ctx, [
      ctx.btn("👣 Step 1", () => { stepOnce(); ctx.sfx.pop(); render(); }),
      ctx.btn("🏃 Run 50", () => { for (let i = 0; i < 50; i++) stepOnce(); ctx.sfx.chime(); render(); }, { primary: true }),
      autoBtn,
    ]);

    render();
  }

  // 5.4: Expectation-Maximization (EM) Gaussian Mixtures (MS)
  function mountEmMixtures(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, normPdf } = L();
    const svg = ctx.svg("Expectation-Maximization clustering of 1D/2D points into two soft Gaussian components", "0 0 640 400");
    ctx.stage.append(svg);

    const data = [
      [1.8, 2.2], [2.1, 2.7], [2.5, 2.1], [2.8, 2.9], [3.2, 2.4], [2.3, 1.8],
      [6.4, 6.2], [6.9, 6.8], [7.2, 5.9], [7.6, 6.7], [8.0, 6.4], [7.1, 7.2],
    ];
    let mu1 = [3.6, 5.5];
    let mu2 = [6.2, 3.0];
    let stepCount = 0;

    const minX = 76;
    const maxX = 564;
    const minY = 50;
    const maxY = 338;
    const toPx = (x, y) => [minX + (x / 10) * (maxX - minX), maxY - (y / 10) * (maxY - minY)];
    const toData = (px, py) => [
      clamp(Math.round(((px - minX) / (maxX - minX)) * 10 * 10) / 10, 0.5, 9.5),
      clamp(Math.round(((maxY - py) / (maxY - minY)) * 10 * 10) / 10, 0.5, 9.5),
    ];

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, ...toPx(mu1[0], mu1[1]), {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "μ₁",
      pulse: true,
      attrs: { "aria-label": "Drag mixture center mu 1" },
      onDrag: {
        onMove: (px, py) => {
          mu1 = toData(px, py);
          ctx.sfx.tone(260 + mu1[0] * 25, 0.04);
          render();
        },
      },
    });
    const h2 = ctx.handle(handleLayer, ...toPx(mu2[0], mu2[1]), {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "μ₂",
      pulse: true,
      attrs: { "aria-label": "Drag mixture center mu 2" },
      onDrag: {
        onMove: (px, py) => {
          mu2 = toData(px, py);
          ctx.sfx.tone(320 + mu2[0] * 25, 0.04);
          render();
        },
      },
    });

    function responsibilities() {
      const sig = 1.25;
      return data.map(([x, y]) => {
        const l1 = normPdf(x, mu1[0], sig) * normPdf(y, mu1[1], sig);
        const l2 = normPdf(x, mu2[0], sig) * normPdf(y, mu2[1], sig);
        const tot = Math.max(1e-12, l1 + l2);
        return l1 / tot; // responsibility for cluster 1
      });
    }

    function emStep() {
      const r1 = responsibilities();
      let s1 = 0, x1 = 0, y1 = 0;
      let s2 = 0, x2 = 0, y2 = 0;
      data.forEach(([x, y], i) => {
        const w1 = r1[i];
        const w2 = 1 - w1;
        s1 += w1; x1 += w1 * x; y1 += w1 * y;
        s2 += w2; x2 += w2 * x; y2 += w2 * y;
      });
      if (s1 > 1e-4) mu1 = [x1 / s1, y1 / s1];
      if (s2 > 1e-4) mu2 = [x2 / s2, y2 / s2];
      stepCount++;
      ctx.sfx.chime();
      render();
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: minX, y1: maxY, x2: maxX, y2: maxY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.2 });
      ctx.shape(layer, "line", { x1: minX, y1: minY, x2: minX, y2: maxY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.2 });

      const r1 = responsibilities();
      let logLik = 0;
      const sig = 1.25;
      data.forEach(([x, y], i) => {
        const p1 = 0.5 * normPdf(x, mu1[0], sig) * normPdf(y, mu1[1], sig);
        const p2 = 0.5 * normPdf(x, mu2[0], sig) * normPdf(y, mu2[1], sig);
        logLik += Math.log(Math.max(1e-12, p1 + p2));
        const [px, py] = toPx(x, y);
        const w1 = r1[i];
        const col = w1 > 0.65 ? "#0369a1" : w1 < 0.35 ? "#b45309" : "#6d28d9";
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 8, fill: col, stroke: "#ffffff", "stroke-width": 1.8 });
      });

      const [c1x, c1y] = toPx(mu1[0], mu1[1]);
      const [c2x, c2y] = toPx(mu2[0], mu2[1]);
      ctx.shape(layer, "circle", { cx: c1x, cy: c1y, r: 58, fill: "var(--stat-svg-blue-fill)", stroke: "var(--stat-svg-blue)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "circle", { cx: c2x, cy: c2y, r: 58, fill: "var(--stat-svg-amber-fill)", stroke: "var(--stat-svg-amber)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      moveHandle(h1, c1x, c1y);
      moveHandle(h2, c2x, c2y);

      ctx.shape(layer, "text", { x: 320, y: 34, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `EM Step ${stepCount} · Log-Likelihood ℓ = ${fmt(logLik, 2)}`);

      ctx.status(`Step EM to compute soft E-step weights and slide M-step centers μ₁, μ₂ to cluster centers!`);
      addReadout(ctx, [
        ["EM Iterations", String(stepCount)],
        ["Center μ₁", `(${fmt(mu1[0], 2)}, ${fmt(mu1[1], 2)})`, "var(--stat-svg-blue)"],
        ["Center μ₂", `(${fmt(mu2[0], 2)}, ${fmt(mu2[1], 2)})`, "var(--stat-svg-amber)"],
        ["Log-Likelihood", fmt(logLik, 2), "var(--stat-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⚡ Step EM (E + M)", () => emStep(), { primary: true }),
      ctx.btn("↺ Scramble Centers", () => {
        mu1 = [3.6, 5.5];
        mu2 = [6.2, 3.0];
        stepCount = 0;
        ctx.sfx.pop();
        render();
      }, { className: "stat-btn-sky" }),
    ]);

    render();
  }

  // 5.5: Generalized Linear Models — Logistic Link (MS)
  function mountGlmLogistic(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints } = L();
    const svg = ctx.svg("Logistic regression sigmoid curve fitting binary 0 and 1 outcomes", "0 0 640 400");
    ctx.stage.append(svg);

    const obs = [
      [1.2, 0], [2.0, 0], [2.8, 0], [3.6, 0], [4.3, 1],
      [4.7, 0], [5.4, 1], [6.2, 1], [7.1, 1], [8.3, 1],
    ];
    let xMid = 5.0; // where p = 0.5
    let slope = 1.4; // beta1

    const minX = 76;
    const maxX = 564;
    const baseY = 324;
    const topY = 64;
    const toPx = (x, p) => [minX + (x / 10) * (maxX - minX), baseY - p * (baseY - topY)];
    const pxToMid = (px) => clamp(Math.round(((px - minX) / (maxX - minX)) * 10 * 10) / 10, 1.5, 8.5);
    const pyToSlope = (py) => clamp(Math.round((0.3 + ((baseY - py) / (baseY - topY)) * 2.5) * 10) / 10, 0.3, 3.0);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const midHandle = ctx.handle(handleLayer, ...toPx(xMid, 0.5), {
      color: "#0f6e56",
      r: 13,
      hitR: 26,
      label: "x₀",
      pulse: true,
      attrs: { "aria-label": "Drag 50% sigmoid midpoint left or right" },
      onDrag: {
        onMove: (px, py) => {
          xMid = pxToMid(px);
          slope = pyToSlope(py);
          ctx.sfx.tone(240 + slope * 80, 0.04);
          render();
        },
      },
    });

    function sigmoid(z) {
      return 1 / (1 + Math.exp(-clamp(z, -20, 20)));
    }

    function render() {
      layer.replaceChildren();
      const b0 = -slope * xMid;

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      ctx.shape(layer, "line", { x1: minX, y1: topY, x2: minX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      ctx.shape(layer, "line", { x1: minX, y1: toPx(0, 0.5)[1], x2: maxX, y2: toPx(0, 0.5)[1], stroke: "var(--stat-svg-grid)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });

      for (const pv of [0, 0.5, 1]) {
        ctx.shape(layer, "text", { x: minX - 12, y: toPx(0, pv)[1] + 4, "text-anchor": "end", "font-size": 12, fill: "var(--stat-svg-ink)" }, fmt(pv, 1));
      }

      const curvePts = [];
      for (let i = 0; i <= 90; i++) {
        const x = (i / 90) * 10;
        curvePts.push(toPx(x, sigmoid(b0 + slope * x)));
      }
      ctx.shape(layer, "path", { d: pathFromPoints(curvePts), fill: "none", stroke: "var(--stat-svg-mint)", "stroke-width": 3.8 });

      let logLoss = 0;
      obs.forEach(([x, y]) => {
        const p = clamp(sigmoid(b0 + slope * x), 1e-6, 1 - 1e-6);
        logLoss += -(y * Math.log(p) + (1 - y) * Math.log(1 - p));
        const [px, py] = toPx(x, y);
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 7, fill: y === 1 ? "#0284c7" : "#b91c1c", stroke: "#ffffff", "stroke-width": 2 });
      });
      logLoss /= obs.length;

      const [hx, hy] = toPx(xMid, 0.5);
      moveHandle(midHandle, hx, hy);

      ctx.shape(layer, "text", { x: 320, y: 38, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `σ(${fmt(b0, 2)} + ${fmt(slope, 1)}x) · Cross-Entropy Loss = ${fmt(logLoss, 3)}`);

      ctx.status(`Drag x₀ left/right to shift cutoff and up/down to steepen slope β₁ (Odds Ratio e^β₁ = ${fmt(Math.exp(slope), 2)})!`);
      addReadout(ctx, [
        ["Logit Equation", `${fmt(b0, 2)} + ${fmt(slope, 1)}x`],
        ["50% Cutoff (x₀)", fmt(xMid, 1), "var(--stat-svg-mint)"],
        ["Odds Ratio (e^β₁)", fmt(Math.exp(slope), 2), "var(--stat-svg-blue)"],
        ["Log-Loss", fmt(logLoss, 3), logLoss < 0.25 ? "var(--stat-svg-mint)" : "var(--stat-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎯 Optimal MLE Fit", () => { xMid = 4.6; slope = 1.9; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("🌊 Gentle Slope", () => { xMid = 5.0; slope = 0.5; ctx.sfx.pop(); render(); }, { className: "stat-btn-sky" }),
    ]);

    render();
  }

  // 5.6: PCA & Covariance Ellipse (MS)
  function mountPcaEllipse(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow } = L();
    const svg = ctx.svg("2D point cloud with rotatable PCA axis projecting variance onto unit vector u", "0 0 640 400");
    ctx.stage.append(svg);

    // Correlated centered points (dominant direction ~ 32 degrees)
    const rawPts = [
      [-2.4, -1.3], [-1.8, -1.4], [-1.4, -0.6], [-0.9, -0.8], [-0.5, -0.1], [-0.2, -0.4],
      [0.3, 0.4], [0.7, 0.2], [1.1, 0.9], [1.5, 0.7], [2.0, 1.3], [2.4, 1.1],
    ];
    let angleDeg = 12;

    const cx = 320;
    const cy = 204;
    const scale = 68;
    const rHandle = 148;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const dirHandle = ctx.handle(handleLayer, cx + rHandle * Math.cos((angleDeg * Math.PI) / 180), cy - rHandle * Math.sin((angleDeg * Math.PI) / 180), {
      color: "#0f6e56",
      r: 13,
      hitR: 26,
      label: "u",
      pulse: true,
      attrs: { "aria-label": "Rotate projection direction vector u around origin" },
      onDrag: {
        onMove: (px, py) => {
          const rad = Math.atan2(cy - py, px - cx);
          angleDeg = Math.round((rad * 180) / Math.PI);
          ctx.sfx.tone(240 + Math.abs(angleDeg) * 2, 0.03);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const rad = (angleDeg * Math.PI) / 180;
      const ux = Math.cos(rad);
      const uy = Math.sin(rad);

      // Compute sample covariance matrix [cxx, cxy; cxy, cyy]
      const n = rawPts.length;
      let cxx = 0, cyy = 0, cxy = 0;
      for (const [x, y] of rawPts) {
        cxx += x * x; cyy += y * y; cxy += x * y;
      }
      cxx /= n - 1; cyy /= n - 1; cxy /= n - 1;
      const tr = cxx + cyy;
      const det = cxx * cyy - cxy * cxy;
      const disc = Math.sqrt(Math.max(0, tr * tr - 4 * det));
      const lam1 = 0.5 * (tr + disc);
      const lam2 = 0.5 * (tr - disc);
      const optRad = 0.5 * Math.atan2(2 * cxy, cxx - cyy);
      const optDeg = Math.round((optRad * 180) / Math.PI);

      // Projected variance u^T Sigma u
      const projVar = ux * ux * cxx + 2 * ux * uy * cxy + uy * uy * cyy;
      const capturedPct = Math.round((projVar / tr) * 100);

      // Grid axes
      ctx.shape(layer, "line", { x1: 68, y1: cy, x2: 572, y2: cy, stroke: "var(--stat-svg-grid)", "stroke-width": 1.6 });
      ctx.shape(layer, "line", { x1: cx, y1: 36, x2: cx, y2: 372, stroke: "var(--stat-svg-grid)", "stroke-width": 1.6 });

      // 1.5-SD Covariance ellipse
      ctx.shape(layer, "ellipse", {
        cx,
        cy,
        rx: 1.5 * Math.sqrt(lam1) * scale,
        ry: 1.5 * Math.sqrt(lam2) * scale,
        transform: `rotate(${(-optDeg).toFixed(1)} ${cx} ${cy})`,
        fill: "var(--stat-svg-blue-fill)",
        stroke: "var(--stat-svg-blue)",
        "stroke-width": 2,
      });

      // Projection line
      const lx1 = cx - 220 * ux;
      const ly1 = cy + 220 * uy;
      const lx2 = cx + 220 * ux;
      const ly2 = cy - 220 * uy;
      ctx.shape(layer, "line", { x1: lx1, y1: ly1, x2: lx2, y2: ly2, stroke: "var(--stat-svg-mint)", "stroke-width": 3 });

      // Points and orthogonal projection shadows
      for (const [x, y] of rawPts) {
        const px = cx + x * scale;
        const py = cy - y * scale;
        const proj = x * ux + y * uy;
        const qx = cx + proj * ux * scale;
        const qy = cy - proj * uy * scale;
        ctx.shape(layer, "line", { x1: px, y1: py, x2: qx, y2: qy, stroke: "var(--stat-svg-coral)", "stroke-width": 1.4, "stroke-dasharray": "3 2" });
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 5.5, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 1.4 });
        ctx.shape(layer, "circle", { cx: qx, cy: qy, r: 4.5, fill: "var(--stat-svg-mint)" });
      }

      const hx = cx + rHandle * ux;
      const hy = cy - rHandle * uy;
      moveHandle(dirHandle, hx, hy);

      const nearPc1 = Math.abs(((angleDeg - optDeg + 540) % 180) - 90) > 83;
      ctx.shape(layer, "text", { x: 320, y: 28, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: nearPc1 ? "var(--stat-svg-mint)" : "var(--stat-svg-ink)" }, `Projected Variance = ${fmt(projVar, 2)} (${capturedPct}% of total) · Max λ₁ = ${fmt(lam1, 2)}`);

      ctx.status(
        nearPc1
          ? `Principal Axis PC₁ locked at ${optDeg}°! Maximizing variance also minimizes red squared residuals!`
          : `Rotate u to ${optDeg}° to capture maximum variance λ₁ = ${fmt(lam1, 2)}!`,
        nearPc1 ? "good" : "",
      );
      addReadout(ctx, [
        ["Axis Angle (θ)", `${angleDeg}° (PC₁ = ${optDeg}°)`],
        ["Projected Var", fmt(projVar, 2), "var(--stat-svg-mint)"],
        ["Eigenvalues (λ₁, λ₂)", `${fmt(lam1, 2)} · ${fmt(lam2, 2)}`, "var(--stat-svg-blue)"],
        ["Variance Kept", `${capturedPct}%`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🧭 Snap to PC₁ (Max Var)", () => { angleDeg = 29; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("⊥ Rotate to PC₂ (Min Var)", () => { angleDeg = 119; ctx.sfx.pop(); render(); }, { className: "stat-btn-coral" }),
    ]);

    render();
  }

  // 5.7: Nonparametric Kernel Density Estimation (KDE) Bandwidth (MS)
  function mountKdeBandwidth(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints, normPdf } = L();
    const svg = ctx.svg("Kernel density estimate sum of Gaussian bumps with draggable bandwidth handle h", "0 0 640 400");
    ctx.stage.append(svg);

    const pts = [1.8, 2.2, 2.4, 2.9, 3.1, 6.2, 6.6, 6.8, 7.1, 7.5];
    let h = 0.55;

    const minX = 68;
    const maxX = 572;
    const baseY = 292;
    const chartH = 216;
    const toPx = (x) => minX + (x / 10) * (maxX - minX);

    const bX0 = 120;
    const bX1 = 520;
    const bY = 354;
    const hToPx = (hv) => bX0 + ((hv - 0.15) / 1.45) * (bX1 - bX0);
    const pxToH = (px) => clamp(Math.round((0.15 + ((px - bX0) / (bX1 - bX0)) * 1.45) * 20) / 20, 0.15, 1.6);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hHandle = ctx.handle(handleLayer, hToPx(h), bY, {
      color: "#6d28d9",
      r: 12,
      hitR: 26,
      label: "h",
      pulse: true,
      attrs: { "aria-label": "Drag KDE kernel bandwidth h" },
      onDrag: {
        onMove: (px) => {
          h = pxToH(px);
          ctx.sfx.tone(240 + (1.6 - h) * 140, 0.04);
          render();
        },
      },
    });

    function kde(x) {
      let s = 0;
      for (const xi of pts) s += normPdf(x, xi, h);
      return s / pts.length;
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });

      let maxD = 0.25;
      for (let i = 0; i <= 100; i++) maxD = Math.max(maxD, kde((i / 100) * 10));

      // Individual subtle kernels
      pts.forEach((xi) => {
        const kPts = [];
        for (let i = 0; i <= 36; i++) {
          const x = clamp(xi - 3 * h + (i / 36) * 6 * h, 0, 10);
          const y = normPdf(x, xi, h) / pts.length;
          kPts.push([toPx(x), baseY - (y / maxD) * chartH]);
        }
        ctx.shape(layer, "path", { d: pathFromPoints(kPts), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 1.3, opacity: 0.45 });
        ctx.shape(layer, "line", { x1: toPx(xi), y1: baseY - 6, x2: toPx(xi), y2: baseY + 8, stroke: "var(--stat-svg-coral)", "stroke-width": 2.6 });
      });

      const sumPts = [];
      for (let i = 0; i <= 110; i++) {
        const x = (i / 110) * 10;
        sumPts.push([toPx(x), baseY - (kde(x) / maxD) * chartH]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints([[minX, baseY], ...sumPts, [maxX, baseY]]) + " Z", fill: "var(--stat-svg-violet-fill)" });
      ctx.shape(layer, "path", { d: pathFromPoints(sumPts), fill: "none", stroke: "var(--stat-svg-violet)", "stroke-width": 3.5 });

      const regime = h < 0.28 ? "Spiky Overfit (High Variance)" : h > 1.05 ? "Oversmoothed (Merges Two Peaks!)" : "Balanced Bimodal KDE ✓";
      ctx.shape(layer, "text", { x: 320, y: 38, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: h >= 0.28 && h <= 1.05 ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)" }, `h = ${fmt(h, 2)} · ${regime}`);

      ctx.shape(layer, "rect", { x: bX0, y: bY - 5, width: bX1 - bX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(layer, "rect", { x: bX0, y: bY - 5, width: Math.max(8, hToPx(h) - bX0), height: 10, rx: 5, fill: "var(--stat-svg-violet)" });
      ctx.shape(layer, "text", { x: 320, y: bY - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-violet)" }, `Drag Bandwidth h = ${fmt(h, 2)}`);
      moveHandle(hHandle, hToPx(h), bY);

      ctx.status(`Bandwidth h = ${fmt(h, 2)}: tiny h creates noisy needles; huge h blurs separate hills together!`);
      addReadout(ctx, [
        ["Bandwidth (h)", fmt(h, 2), "var(--stat-svg-violet)"],
        ["Sample Points", String(pts.length)],
        ["Bias–Variance", regime],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Spiky h=0.20", () => { h = 0.2; ctx.sfx.pop(); render(); }, { className: "stat-btn-coral" }),
      ctx.btn("Balanced h=0.55", () => { h = 0.55; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Flat h=1.40", () => { h = 1.4; ctx.sfx.pop(); render(); }, { className: "stat-btn-sky" }),
    ]);

    render();
  }

  // 5.8: Multiple Testing & FDR Benjamini-Hochberg (MS)
  function mountMultipleTestingFdr(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow } = L();
    const svg = ctx.svg("Sorted p-values plotted against Benjamini-Hochberg FDR line (k/m)*q", "0 0 640 400");
    ctx.stage.append(svg);

    const pVals = [0.002, 0.006, 0.013, 0.024, 0.039, 0.065, 0.14, 0.28, 0.45, 0.62, 0.79, 0.93];
    let q = 0.10; // target FDR

    const minX = 76;
    const maxX = 564;
    const baseY = 304;
    const topY = 56;
    const m = pVals.length;
    const toPx = (k, p) => [minX + ((k - 0.5) / m) * (maxX - minX), baseY - clamp(p, 0, 1) * (baseY - topY)];

    const qX0 = 120;
    const qX1 = 520;
    const qY = 354;
    const qToPx = (qv) => qX0 + ((qv - 0.02) / 0.28) * (qX1 - qX0);
    const pxToQ = (px) => clamp(Math.round((0.02 + ((px - qX0) / (qX1 - qX0)) * 0.28) * 100) / 100, 0.02, 0.30);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const qHandle = ctx.handle(handleLayer, qToPx(q), qY, {
      color: "#0f6e56",
      r: 12,
      hitR: 26,
      label: "q",
      pulse: true,
      attrs: { "aria-label": "Drag target false discovery rate q" },
      onDrag: {
        onMove: (px) => {
          q = pxToQ(px);
          ctx.sfx.tone(240 + q * 500, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      ctx.shape(layer, "line", { x1: minX, y1: topY, x2: minX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });

      // BH step-up cutoff: largest k with p_(k) <= (k/m)*q
      let bhK = 0;
      for (let k = 1; k <= m; k++) {
        if (pVals[k - 1] <= (k / m) * q) bhK = k;
      }
      const bonfCut = 0.05 / m;
      const bonfK = pVals.filter((p) => p <= bonfCut).length;

      // BH slope line (k/m)*q
      const [bx1, by1] = toPx(1, (1 / m) * q);
      const [bx2, by2] = toPx(m, q);
      ctx.shape(layer, "line", { x1: bx1, y1: by1, x2: bx2, y2: by2, stroke: "var(--stat-svg-mint)", "stroke-width": 3 });

      // Bonferroni flat line
      const bonfY = toPx(1, bonfCut)[1];
      ctx.shape(layer, "line", { x1: minX, y1: bonfY, x2: maxX, y2: bonfY, stroke: "var(--stat-svg-coral)", "stroke-width": 2, "stroke-dasharray": "6 4" });

      pVals.forEach((p, idx) => {
        const k = idx + 1;
        const [px, py] = toPx(k, p);
        const rejected = k <= bhK;
        ctx.shape(layer, "circle", { cx: px, cy: py, r: rejected ? 7.5 : 5.5, fill: rejected ? "#0f6e56" : "#64748b", stroke: "#ffffff", "stroke-width": 1.6 });
        ctx.shape(layer, "text", { x: px, y: baseY + 18, "text-anchor": "middle", "font-size": 11, fill: "var(--stat-svg-ink)" }, k);
      });

      ctx.shape(layer, "text", { x: 320, y: 36, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `BH Discoveries: ${bhK} / ${m} (at q=${fmt(q, 2)}) · Bonferroni: ${bonfK}`);

      ctx.shape(layer, "rect", { x: qX0, y: qY - 5, width: qX1 - qX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(layer, "rect", { x: qX0, y: qY - 5, width: Math.max(8, qToPx(q) - qX0), height: 10, rx: 5, fill: "var(--stat-svg-mint)" });
      ctx.shape(layer, "text", { x: 320, y: qY - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-mint)" }, `Drag Target FDR q = ${fmt(q, 2)}`);
      moveHandle(qHandle, qToPx(q), qY);

      ctx.status(`Benjamini-Hochberg flags ${bhK} tests (FDR ≤ ${Math.round(q * 100)}%) vs ${bonfK} under strict Bonferroni!`);
      addReadout(ctx, [
        ["FDR Target (q)", fmt(q, 2), "var(--stat-svg-mint)"],
        ["BH Discoveries", `${bhK} / ${m}`, "var(--stat-svg-mint)"],
        ["Bonferroni (0.05/12)", `${bonfK} / ${m}`, "var(--stat-svg-coral)"],
        ["Naive p ≤ 0.05", `${pVals.filter((p) => p <= 0.05).length} / ${m}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Strict q=0.05", () => { q = 0.05; ctx.sfx.pop(); render(); }, { className: "stat-btn-sky" }),
      ctx.btn("Standard q=0.10", () => { q = 0.10; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Exploratory q=0.25", () => { q = 0.25; ctx.sfx.pop(); render(); }, { className: "stat-btn-amber" }),
    ]);

    render();
  }

  // 5.9: Survival Analysis: Kaplan-Meier Censoring (MS)
  function mountKaplanMeier(ctx) {
    const { fmt, addReadout, ctrlRow, svgBtn } = L();
    const svg = ctx.svg("Kaplan-Meier step survival curve with clickable patient event and censoring markers", "0 0 640 400");
    ctx.stage.append(svg);

    // 10 patients: time, event (1=event, 0=censored) — clickable on stage!
    const patients = [
      { t: 2, e: 1 }, { t: 3, e: 0 }, { t: 4, e: 1 }, { t: 5, e: 0 }, { t: 6, e: 1 },
      { t: 7, e: 0 }, { t: 8, e: 1 }, { t: 9, e: 0 }, { t: 10, e: 1 }, { t: 11, e: 0 },
    ];
    let showNaive = true;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const btnLayer = ctx.shape(svg, "g", {});

    function computeKm() {
      let atRisk = patients.length;
      let s = 1.0;
      const steps = [[0, 1]];
      const markers = [];
      for (const p of patients) {
        if (p.e === 1) {
          s *= (atRisk - 1) / atRisk;
          steps.push([p.t, s]);
          markers.push({ p, s });
        } else {
          markers.push({ p, s });
        }
        atRisk--;
      }
      steps.push([12, s]);
      return { steps, markers, finalS: s };
    }

    function computeNaive() {
      const uncens = patients.filter((p) => p.e === 1);
      if (!uncens.length) return { steps: [[0, 1], [12, 1]], finalS: 1 };
      let s = 1.0;
      const steps = [[0, 1]];
      uncens.forEach((p, idx) => {
        s = 1 - (idx + 1) / uncens.length;
        steps.push([p.t, s]);
      });
      steps.push([12, s]);
      return { steps, finalS: s };
    }

    function stepPath(pts, toPx) {
      let d = "";
      for (let i = 0; i < pts.length; i++) {
        const [px, py] = toPx(pts[i][0], pts[i][1]);
        if (i === 0) {
          d += `M ${px.toFixed(1)} ${py.toFixed(1)}`;
        } else {
          const [, prevPy] = toPx(pts[i - 1][0], pts[i - 1][1]);
          d += ` L ${px.toFixed(1)} ${prevPy.toFixed(1)} L ${px.toFixed(1)} ${py.toFixed(1)}`;
        }
      }
      return d;
    }

    function render() {
      layer.replaceChildren();
      btnLayer.replaceChildren();
      const minX = 76;
      const maxX = 564;
      const baseY = 296;
      const topY = 58;
      const toPx = (t, s) => [minX + (t / 12) * (maxX - minX), baseY - s * (baseY - topY)];

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      ctx.shape(layer, "line", { x1: minX, y1: topY, x2: minX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });

      for (let t = 0; t <= 12; t += 2) {
        ctx.shape(layer, "text", { x: toPx(t, 0)[0], y: baseY + 20, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, `${t}m`);
      }
      for (const s of [0, 0.5, 1]) {
        ctx.shape(layer, "text", { x: minX - 12, y: toPx(0, s)[1] + 4, "text-anchor": "end", "font-size": 12, fill: "var(--stat-svg-ink)" }, `${Math.round(s * 100)}%`);
      }

      const km = computeKm();
      const naive = computeNaive();

      if (showNaive) {
        ctx.shape(layer, "path", { d: stepPath(naive.steps, toPx), fill: "none", stroke: "var(--stat-svg-coral)", "stroke-width": 2.8, "stroke-dasharray": "6 4" });
      }
      ctx.shape(layer, "path", { d: stepPath(km.steps, toPx), fill: "none", stroke: "var(--stat-svg-mint)", "stroke-width": 3.6 });

      // Interactive patient event/censoring markers along timeline strip & curve
      km.markers.forEach(({ p, s }, idx) => {
        const [px, py] = toPx(p.t, s);
        const stripY = 350;

        // Clickable hit target covering curve point & timeline badge
        const g = svgBtn(ctx, btnLayer, `Toggle patient at ${p.t}m between Event and Censored`, () => {
          p.e = p.e === 1 ? 0 : 1;
          ctx.sfx.tone(p.e ? 260 : 380, 0.06);
          render();
        });
        ctx.shape(g, "rect", { x: px - 18, y: stripY - 22, width: 36, height: 44, rx: 10, fill: "var(--stat-svg-panel)", stroke: p.e ? "var(--stat-svg-mint)" : "var(--stat-svg-blue)", "stroke-width": 1.6 });

        if (p.e === 1) {
          ctx.shape(layer, "circle", { cx: px, cy: py, r: 5.5, fill: "#0f6e56", stroke: "#ffffff", "stroke-width": 1.6 });
          ctx.shape(layer, "circle", { cx: px, cy: stripY, r: 5.5, fill: "#0f6e56" });
        } else {
          ctx.shape(layer, "line", { x1: px - 6, y1: py, x2: px + 6, y2: py, stroke: "var(--stat-svg-blue)", "stroke-width": 2.8 });
          ctx.shape(layer, "line", { x1: px, y1: py - 6, x2: px, y2: py + 6, stroke: "var(--stat-svg-blue)", "stroke-width": 2.8 });
          ctx.shape(layer, "line", { x1: px - 5, y1: stripY, x2: px + 5, y2: stripY, stroke: "var(--stat-svg-blue)", "stroke-width": 2.6 });
          ctx.shape(layer, "line", { x1: px, y1: stripY - 5, x2: px, y2: stripY + 5, stroke: "var(--stat-svg-blue)", "stroke-width": 2.6 });
        }
        if (idx === 0) {
          ctx.shape(layer, "text", { x: 26, y: stripY + 4, "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-muted)" }, "Tap ●/+:");
        }
      });

      const censCount = patients.filter((p) => p.e === 0).length;
      ctx.shape(layer, "text", { x: 320, y: 36, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-mint)" }, `Kaplan-Meier (${Math.round(km.finalS * 100)}% at 12m) · Tap ●/+ below to toggle censoring`);

      ctx.status(
        showNaive
          ? `KM = ${Math.round(km.finalS * 100)}% vs Naive ${Math.round(naive.finalS * 100)}% — tap any ● or + patient tile to toggle censoring!`
          : `Kaplan-Meier multiplies survival ratios only at observed event times, shrinking risk set nᵢ cleanly!`,
      );
      addReadout(ctx, [
        ["KM 12-Month Survival", `${Math.round(km.finalS * 100)}%`, "var(--stat-svg-mint)"],
        ["Naive (Drop Censored)", `${Math.round(naive.finalS * 100)}%`, "var(--stat-svg-coral)"],
        ["Censored (+)", `${censCount} of 10 patients`, "var(--stat-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("📉 Toggle Naive Bias Curve", () => { showNaive = !showNaive; ctx.sfx.pop(); render(); }, { primary: true, pressed: showNaive }),
      ctx.btn("↺ Reset Patients", () => {
        [1, 0, 1, 0, 1, 0, 1, 0, 1, 0].forEach((val, idx) => (patients[idx].e = val));
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "hypothesis-power",
      tier: "ms",
      icon: "⚡",
      title: "Hypothesis Testing, p-Value & Power",
      prompt: "Drag H₁ right or adjust α to balance Type I error (α), Type II error (β), and Power!",
      speech: {
        en: "Drag the alternative curve to trade off false alarms, missed discoveries, and statistical power!",
        fr: "Fais glisser la courbe alternative pour équilibrer faux positifs, faux négatifs et puissance statistique !",
        zh: "拖动备择假设曲线，平衡第一类错误、第二类错误和检验功效！",
        yue: "拖動備擇假設曲線，平衡第一類錯誤、第二類錯誤同檢驗功效！",
      },
      biggerIdea: {
        summary: "Neyman-Pearson testing weighs two risks: α (false alarm when H₀ is true) and β (missing a real effect when H₁ is true). Statistical power 1 − β rises with larger effect size δ or bigger sample size n.",
        formula: "Power = 1 − β = P(Reject H₀ | H₁ true) = 1 − Φ(z_α − δ)",
        note: "Lowering α without increasing n shrinks false positives at the cost of higher β (lower power).",
      },
      mount: (ctx) => mountHypothesisPower(L().wrapCtx(ctx)),
    },
    {
      id: "bayesian-beta-binomial",
      tier: "ms",
      icon: "🎯",
      title: "Conjugate Beta-Binomial & Gamma-Poisson",
      prompt: "Flip events or switch Beta-Binomial vs Gamma-Poisson to watch conjugate priors update analytically!",
      speech: {
        en: "Toss coin events or Poisson arrivals to watch conjugate priors update cleanly into sharp posteriors!",
        fr: "Ajoute des lancers ou des événements de Poisson pour voir la mise à jour bayésienne conjuguée !",
        zh: "抛硬币或添加泊松事件，看看共轭先验如何优雅地更新成紫色后验分布！",
        yue: "加硬幣結果或泊松事件，睇下共軛先驗點樣優雅更新成紫色後驗分佈！",
      },
      biggerIdea: {
        summary: "Conjugate families keep the posterior in the exact same distribution family as the prior: Beta(α, β) updates by adding heads & tails, while Gamma(α, β) updates by adding event counts & exposure time.",
        formula: "Beta(α+H, β+T) · Gamma(α+∑kᵢ, β+n)",
        note: "Conjugacy turns intractable Bayesian integrals into two-number addition!",
      },
      mount: (ctx) => mountBayesianBeta(L().wrapCtx(ctx)),
    },
    {
      id: "mcmc-walker",
      tier: "phd",
      icon: "🥾",
      title: "MCMC Metropolis-Hastings Walker",
      prompt: "Tune proposal step σ and step the random walker across a bimodal landscape!",
      speech: {
        en: "Step the Metropolis-Hastings walker! Too tiny gets stuck in one peak, while balanced steps explore both peaks!",
        fr: "Fais marcher l’algorithme de Metropolis-Hastings ! Un pas trop petit reste bloqué dans un seul pic !",
        zh: "让马尔可夫链蒙特卡洛游走器出发！步长太小会困在一个峰里，合适步长才能跨过两个峰！",
        yue: "開動 MCMC 隨機行者！步幅太細會困死喺一個山峰，啱啱好先至可以穿梭兩個山峰！",
      },
      biggerIdea: {
        summary: "When normalizing constants are intractable in Bayesian posteriors, Metropolis-Hastings proposes random steps and accepts with probability min(1, p(x')/p(x)), guaranteeing the stationary distribution equals target p(x).",
        formula: "α(x → x') = min(1, [p(x') q(x|x')] / [p(x) q(x'|x)])",
        note: "Goldilocks tuning: ~23–44% acceptance balances mode mixing and rejection waste.",
      },
      mount: (ctx) => mountMcmcWalker(L().wrapCtx(ctx)),
    },
    {
      id: "em-gaussian-mixtures",
      tier: "ms",
      icon: "🧬",
      title: "EM Algorithm: Gaussian Mixtures",
      prompt: "Drag centers μ₁, μ₂ or click Step EM to watch soft responsibilities and centers converge!",
      speech: {
        en: "Click Step EM to alternate soft E-step weights and M-step center updates until both clusters lock in!",
        fr: "Clique sur Step EM pour alterner l’étape E des responsabilités et l’étape M des centres !",
        zh: "点击 Step EM 交替执行 E 步软归属权重和 M 步中心更新，看着两个高斯簇稳定收敛！",
        yue: "撳 Step EM 交替做 E 步軟權重同 M 步中心更新，睇住兩個高斯簇穩定收斂！",
      },
      biggerIdea: {
        summary: "When cluster labels are hidden, Expectation-Maximization alternates two simple steps: E-step assigns each point fractional responsibility between μ₁ and μ₂; M-step moves each center to the weighted average of its points.",
        formula: "γᵢₖ = πₖ N(xᵢ|μₖ,Σₖ) / ∑ⱼ πⱼ N(xᵢ|μⱼ,Σⱼ) · μₖ ← ∑γᵢₖxᵢ / ∑γᵢₖ",
        note: "Every EM step is guaranteed never to decrease the observed data log-likelihood!",
      },
      mount: (ctx) => mountEmMixtures(L().wrapCtx(ctx)),
    },
    {
      id: "glm-logistic-link",
      tier: "ms",
      icon: "📈",
      title: "GLM Logistic Link & Odds",
      prompt: "Drag the 50% cutoff handle x₀ left/right and up/down to fit the logistic S-curve to binary 0/1 data!",
      speech: {
        en: "Drag the sigmoid midpoint and steepness to fit binary zero-one data and lower cross-entropy loss!",
        fr: "Fais glisser le point médian et la pente de la sigmoïde pour ajuster les données binaires !",
        zh: "拖动逻辑回归 S 型曲线的中点与斜率，拟合 0/1 二分类数据并降低交叉熵损失！",
        yue: "拉動邏輯回歸 S 形曲線中點同斜率，擬合 0/1 二元數據兼降低交叉熵損失！",
      },
      biggerIdea: {
        summary: "A Generalized Linear Model (GLM) links a linear predictor β₀ + β₁x to a probability in (0, 1) via the logit link log(p/(1−p)). A 1-unit rise in x multiplies the odds p/(1−p) by e^{β₁}.",
        formula: "p(x) = 1 / (1 + e^{−(β₀ + β₁x)}) · log-odds = β₀ + β₁x",
        note: "Minimizing binary cross-entropy is identical to maximizing the Bernoulli log-likelihood!",
      },
      mount: (ctx) => mountGlmLogistic(L().wrapCtx(ctx)),
    },
    {
      id: "pca-covariance-ellipse",
      tier: "ms",
      icon: "🧭",
      title: "PCA & Covariance Ellipse",
      prompt: "Rotate projection axis u around the cloud to capture maximum variance along eigenvector PC₁!",
      speech: {
        en: "Rotate the green projection axis around the point cloud until projected variance reaches the major eigenvalue!",
        fr: "Fais tourner l’axe vert autour du nuage pour maximiser la variance projetée sur la première composante principale !",
        zh: "围绕点云旋转绿色投影轴，找到令投影方差达到最大特征值 λ₁ 的第一主成分！",
        yue: "圍住點雲轉動綠色投影軸，搵出令投影方差達到最大特徵值 λ₁ 嘅第一主成分！",
      },
      biggerIdea: {
        summary: "Principal Component Analysis (PCA) rotates coordinates onto orthogonal eigenvectors of the covariance matrix Σ. Maximizing projected variance uᵀΣu along PC₁ simultaneously minimizes the red orthogonal reconstruction errors!",
        formula: "Σ v₁ = λ₁ v₁ · max_{||u||=1} Var(uᵀX) = λ₁",
        note: "Try rotating to PC₂ (90° away) to see variance drop to the minor axis λ₂.",
      },
      mount: (ctx) => mountPcaEllipse(L().wrapCtx(ctx)),
    },
    {
      id: "kde-bandwidth-explorer",
      tier: "ms",
      icon: "〰️",
      title: "KDE Bandwidth Bias–Variance",
      prompt: "Drag bandwidth h from tiny spikes to broad hills — feel the classic bias-variance trade-off!",
      speech: {
        en: "Slide bandwidth h to trade spiky overfitting against oversmoothed bias in kernel density estimation!",
        fr: "Fais glisser la largeur de bande h pour équilibrer variance et biais dans l’estimateur à noyau !",
        zh: "拖动核密度估计的带宽 h，亲手体会过拟合尖刺与过度平滑偏差之间的经典权衡！",
        yue: "拉動核密度估計嘅頻寬 h，親手感受過擬合尖峰同過度平滑偏差之間嘅權衡！",
      },
      biggerIdea: {
        summary: "Kernel Density Estimation (KDE) places a smooth Gaussian bump of width h at each observation and averages them. Too small h overfits random gaps; too large h smears distinct peaks into one blur.",
        formula: "f̂_h(x) = (1 / nh) ∑ K((x − xᵢ) / h)",
        note: "Silverman's rule of thumb picks h ≈ 1.06 σ n^{−1/5} to balance squared bias and variance.",
      },
      mount: (ctx) => mountKdeBandwidth(L().wrapCtx(ctx)),
    },
    {
      id: "multiple-testing-fdr",
      tier: "ms",
      icon: "🚦",
      title: "Multiple Testing & FDR (BH)",
      prompt: "Drag target false-discovery rate q along the Benjamini-Hochberg slope vs strict Bonferroni!",
      speech: {
        en: "Drag false discovery rate q to move the Benjamini-Hochberg line and compare discoveries against Bonferroni!",
        fr: "Fais glisser le taux q de faux positifs pour déplacer la droite de Benjamini-Hochberg !",
        zh: "拖动错误发现率阈值 q，对比 Benjamini-Hochberg 阶梯线与严格的 Bonferroni 校正！",
        yue: "拉動錯誤發現率目標 q，對比 Benjamini-Hochberg 斜線同嚴格嘅 Bonferroni 校正！",
      },
      biggerIdea: {
        summary: "When testing m = 12 or 10,000 hypotheses at once, p ≤ 0.05 produces many false alarms. Benjamini-Hochberg controls the False Discovery Rate (expected share of false positives among rejections) while keeping far higher power than Bonferroni.",
        formula: "Reject 1..k* where k* = max {k : p_(k) ≤ (k / m) q}",
        note: "FDR powers modern genomics, neuroimaging, and high-velocity A/B experimentation!",
      },
      mount: (ctx) => mountMultipleTestingFdr(L().wrapCtx(ctx)),
    },
    {
      id: "kaplan-meier-censoring",
      tier: "ms",
      icon: "⏱️",
      title: "Survival Analysis: Kaplan-Meier",
      prompt: "Toggle the naive biased curve against Kaplan-Meier — see how censored '+' patients protect survival!",
      speech: {
        en: "Compare the green Kaplan-Meier step curve against the naive curve that wrongly throws away censored patients!",
        fr: "Compare la courbe de Kaplan-Meier à l’estimation naïve qui ignore les patients censurés !",
        zh: "对比绿色 Kaplan-Meier 生存曲线和忽略删失样本的偏差曲线，看看风险集调整为何至关重要！",
        yue: "對比綠色 Kaplan-Meier 生存曲線同忽略刪失病人嘅偏差曲線！",
      },
      biggerIdea: {
        summary: "In medical trials, patients leave or finish follow-up alive—called right censoring (+). Throwing them out biases survival downward; Kaplan-Meier keeps them in the risk set nᵢ until their last seen month.",
        formula: "Ŝ(t) = ∏_{tᵢ ≤ t} (1 − dᵢ / nᵢ)",
        note: "Notice the curve only steps down at actual event times dᵢ, never at censoring ticks +!",
      },
      mount: (ctx) => mountKaplanMeier(L().wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("statistics", "u5-ms-modeling", chapters);
  }
})();
