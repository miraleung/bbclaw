/* Parameterized Probability, Bayesian Updater, MCMC Canvas Sampler, ROC, Causal DAG & Combinatorics Workbench. */
(() => {
  const root = (window.StemEngines = window.StemEngines || {});
  const C = root.common;

  function logGamma(z) {
    if (!Number.isFinite(z) || z <= 0) return 0;
    // Lanczos approximation
    const g = 7;
    const p = [
      0.99999999999980993,
      676.5203681218851,
      -1259.1392167224028,
      771.32342877765313,
      -176.61502916214059,
      12.507343278686905,
      -0.13857109526572012,
      9.9843695780195716e-6,
      1.5056327351493116e-7,
    ];
    if (z < 0.5) {
      return Math.log(Math.PI) - Math.log(Math.max(1e-12, Math.abs(Math.sin(Math.PI * z)))) - logGamma(1 - z);
    }
    const zz = z - 1;
    let x = p[0];
    for (let i = 1; i < g + 2; i++) x += p[i] / (zz + i);
    const t = zz + g + 0.5;
    return 0.5 * Math.log(2 * Math.PI) + (zz + 0.5) * Math.log(t) - t + Math.log(Math.max(1e-12, x));
  }

  function nCr(n, r) {
    const ni = Math.max(0, Math.trunc(n));
    const ri = Math.trunc(r);
    if (ri < 0 || ri > ni) return 0;
    if (ri === 0 || ri === ni) return 1;
    const k = Math.min(ri, ni - ri);
    let res = 1;
    for (let i = 1; i <= k; i++) {
      res = (res * (ni - k + i)) / i;
    }
    return Number.isFinite(res) ? Math.round(res) : 0;
  }

  function nPr(n, r) {
    const ni = Math.max(0, Math.trunc(n));
    const ri = Math.trunc(r);
    if (ri < 0 || ri > ni) return 0;
    let res = 1;
    for (let i = 0; i < ri; i++) res *= ni - i;
    return Number.isFinite(res) ? res : 0;
  }

  function pascalRows(numRows = 6) {
    const rows = [];
    const n = C.clamp(Math.trunc(numRows), 1, 14);
    for (let r = 0; r < n; r++) {
      const row = [];
      for (let c = 0; c <= r; c++) row.push(nCr(r, c));
      rows.push(row);
    }
    return rows;
  }

  function normalPdf(x, mu = 0, sigma = 1) {
    if (!Number.isFinite(x) || !Number.isFinite(mu)) return 0;
    const s = Math.max(1e-6, Number.isFinite(sigma) ? Math.abs(sigma) : 1);
    const z = (x - mu) / s;
    const out = Math.exp(-0.5 * z * z) / (s * Math.sqrt(2 * Math.PI));
    return Number.isFinite(out) ? out : 0;
  }

  function erfApprox(x) {
    if (!Number.isFinite(x)) return x === Infinity ? 1 : x === -Infinity ? -1 : 0;
    const sign = x >= 0 ? 1 : -1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y =
      1 -
      ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) *
        t *
        Math.exp(-ax * ax);
    return sign * y;
  }

  function normalCdf(x, mu = 0, sigma = 1) {
    if (!Number.isFinite(x) || !Number.isFinite(mu)) return 0;
    const s = Math.max(1e-6, Number.isFinite(sigma) ? Math.abs(sigma) : 1);
    const out = 0.5 * (1 + erfApprox((x - mu) / (s * Math.SQRT2)));
    return Number.isFinite(out) ? out : 0;
  }

  function invNormalCdf(p) {
    const q = C.clamp(p, 1e-6, 1 - 1e-6);
    // Beasley-Springer-Moro rational approximation
    const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
    const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
    const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
    const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
    const pLow = 0.02425;
    const pHigh = 1 - pLow;
    if (q < pLow) {
      const r = Math.sqrt(-2 * Math.log(q));
      return (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) / ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1);
    }
    if (q <= pHigh) {
      const u = q - 0.5;
      const r = u * u;
      return (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * u / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
    }
    const r = Math.sqrt(-2 * Math.log(1 - q));
    return -(((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) / ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1);
  }

  function betaPdf(x, alpha = 2, beta = 2) {
    if (!Number.isFinite(x) || x <= 0 || x >= 1) return 0;
    const a = Math.max(0.05, alpha);
    const b = Math.max(0.05, beta);
    const logB = logGamma(a) + logGamma(b) - logGamma(a + b);
    const val = Math.exp((a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - logB);
    return Number.isFinite(val) ? val : 0;
  }

  function binomialPmf(k, n, p) {
    const ni = Math.max(0, Math.trunc(n));
    const ki = Math.trunc(k);
    if (ki < 0 || ki > ni) return 0;
    const prob = C.clamp(p, 0, 1);
    return nCr(ni, ki) * Math.pow(prob, ki) * Math.pow(1 - prob, ni - ki);
  }

  function poissonPmf(k, lambda) {
    const ki = Math.trunc(k);
    const lam = Math.max(1e-6, lambda);
    if (ki < 0) return 0;
    const logP = ki * Math.log(lam) - lam - logGamma(ki + 1);
    const val = Math.exp(logP);
    return Number.isFinite(val) ? val : 0;
  }

  function rocMetrics(mu0 = 0, mu1 = 1.6, sigma = 1, threshold = 0.8) {
    const s = Math.max(0.1, sigma);
    const tpr = 1 - normalCdf(threshold, mu1, s);
    const fpr = 1 - normalCdf(threshold, mu0, s);
    const auc = normalCdf((mu1 - mu0) / (Math.SQRT2 * s), 0, 1);
    return { tpr, fpr, tnr: 1 - fpr, fnr: 1 - tpr, auc };
  }

  // Bayesian Beta-Binomial Interactive Updater
  function createBayesWorkbench(ctx, config = {}) {
    const svg = ctx.svg(config.ariaLabel || "Bayesian updater", "0 0 640 400");
    ctx.stage.append(svg);

    const state = {
      alpha0: config.alpha0 ?? 2,
      beta0: config.beta0 ?? 2,
      heads: config.heads ?? 4,
      tails: config.tails ?? 1,
    };

    const layer = C.svgEl(ctx, svg, "g");
    const handleLayer = C.svgEl(ctx, svg, "g");
    const bayesHandleCache = new Map();

    function render() {
      layer.replaceChildren();
      const postA = state.alpha0 + state.heads;
      const postB = state.beta0 + state.tails;
      const mapTheta = postA > 1 && postB > 1 ? (postA - 1) / (postA + postB - 2) : postA / (postA + postB);
      const meanTheta = postA / (postA + postB);

      let maxY = 1.2;
      for (let i = 1; i < 60; i++) {
        const th = i / 60;
        maxY = Math.max(maxY, betaPdf(th, state.alpha0, state.beta0), betaPdf(th, postA, postB));
      }
      const yTop = Math.ceil(maxY * 1.15);
      const map = C.axes(
        ctx,
        layer,
        { x: 56, y: 24, w: 556, h: 334 },
        { x: [0, 1], y: [0, yTop] },
        { xLabel: "θ", yLabel: "Density" },
      );

      const drawCurve = (fn, color, dash = null) => {
        const pts = [];
        for (let i = 1; i <= 99; i++) {
          const x = i / 100;
          const y = C.clamp(fn(x), 0, yTop);
          pts.push(`${i === 1 ? "M" : "L"}${C.fmt(map.toSvgX(x), 1)},${C.fmt(map.toSvgY(y), 1)}`);
        }
        C.svgEl(ctx, layer, "path", {
          d: pts.join(" "),
          fill: "none",
          stroke: color,
          "stroke-width": dash ? 2.2 : 3,
          "stroke-dasharray": dash,
        });
      };

      drawCurve((x) => betaPdf(x, state.alpha0, state.beta0), "var(--muted)", "6 4");
      drawCurve((x) => betaPdf(x, postA, postB), "var(--accent)", null);

      const sxMean = map.toSvgX(meanTheta);
      C.svgEl(ctx, layer, "line", {
        x1: C.fmt(sxMean, 1),
        y1: map.rect.y,
        x2: C.fmt(sxMean, 1),
        y2: map.rect.y + map.rect.h,
        stroke: "var(--sky, #0284C7)",
        "stroke-width": 1.6,
        "stroke-dasharray": "4 4",
      });
      C.callout(ctx, layer, sxMean, map.rect.y + 22, `Mean θ=${C.fmt(meanTheta, 2)}`, { fontSize: 11 });

      // Draggable prior bias handle
      const priorMean = state.alpha0 / (state.alpha0 + state.beta0);
      const sxPrior = map.toSvgX(priorMean);
      const syPrior = map.toSvgY(C.clamp(betaPdf(priorMean, state.alpha0, state.beta0), 0, yTop));
      C.syncHandle(ctx, handleLayer, bayesHandleCache, "prior", sxPrior, syPrior, {
        color: "var(--violet, #6D28D9)",
        r: 11,
        hitR: 24,
        label: "P",
        onDrag: (px) => {
          const t = C.clamp(map.toDataX(px), 0.1, 0.9);
          const strength = state.alpha0 + state.beta0;
          state.alpha0 = Math.max(0.5, t * strength);
          state.beta0 = Math.max(0.5, (1 - t) * strength);
          render();
        },
      });

      ctx.status?.(`Beta(${C.fmt(postA, 1)}, ${C.fmt(postB, 1)}) · E[θ]=${C.fmt(meanTheta, 2)} · MAP=${C.fmt(mapTheta, 2)}`);
      C.readout(ctx, [
        ["Prior Beta", `(${C.fmt(state.alpha0, 1)}, ${C.fmt(state.beta0, 1)})`],
        ["Data (H / T)", `${state.heads} / ${state.tails}`],
        ["Posterior Mean", C.fmt(meanTheta, 3)],
        ["Posterior MAP", C.fmt(mapTheta, 3)],
      ]);
    }

    if (ctx.btn) {
      ctx.controls.append(
        ctx.btn("+1 Head (Success)", () => {
          ctx.sfx?.pop?.();
          state.heads++;
          render();
        }, { primary: true }),
        ctx.btn("+1 Tail (Miss)", () => {
          ctx.sfx?.pop?.();
          state.tails++;
          render();
        }),
        ctx.btn("↺ Reset Data", () => {
          ctx.sfx?.pop?.();
          state.heads = 0;
          state.tails = 0;
          render();
        }),
      );
    }

    render();
    return { svg, render, getState: () => state, destroy: () => svg.remove() };
  }

  // Monte Carlo & MCMC Canvas Sampler (particle count capped for smooth 60fps)
  function createSampler(ctx, config = {}) {
    const W = 640;
    const H = 400;
    const MAX_PARTICLES = C.clamp(config.maxParticles ?? 1800, 100, 2500);
    const wrap = C.makeEl(ctx, "div", {
      style: "position:relative;width:100%;height:100%;display:grid;place-items:center;",
    });
    const canvas = C.makeEl(ctx, "canvas", {
      width: W,
      height: H,
      style: "width:100%;height:100%;display:block;border-radius:12px;",
    });
    const svg = ctx.svg(config.ariaLabel || "Monte Carlo sampler", "0 0 640 400");
    svg.style.position = "absolute";
    svg.style.inset = "0";
    svg.style.width = "100%";
    svg.style.height = "100%";
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    const state = {
      mode: config.mode || "pi", // "pi" | "mcmc"
      running: true,
      points: [],
      hits: 0,
      total: 0,
      chain: { x: 0, y: 0 },
      stepSigma: 0.45,
      accepted: 0,
    };

    const g2d = canvas.getContext("2d");
    const overlay = C.svgEl(ctx, svg, "g");
    const handleLayer = C.svgEl(ctx, svg, "g");
    const cx = 320;
    const cy = 200;
    const R = 160;

    function updateHandlePos(handleGroup, hx, hy) {
      if (!handleGroup) return;
      handleGroup.querySelectorAll("circle").forEach((c) => {
        c.setAttribute("cx", C.fmt(hx, 1));
        c.setAttribute("cy", C.fmt(hy, 1));
      });
      handleGroup.querySelectorAll("text").forEach((t) => {
        t.setAttribute("x", C.fmt(hx, 1));
        t.setAttribute("y", C.fmt(hy + 5, 1));
      });
    }

    let lastOverlayMode = null;
    function drawStaticOverlay() {
      lastOverlayMode = state.mode;
      overlay.replaceChildren();
      C.svgEl(ctx, overlay, "rect", {
        x: cx - R,
        y: cy - R,
        width: R * 2,
        height: R * 2,
        fill: "none",
        stroke: "var(--line-strong, var(--ink))",
        "stroke-width": 1.6,
      });
      if (state.mode === "pi") {
        C.svgEl(ctx, overlay, "circle", {
          cx,
          cy,
          r: R,
          fill: "none",
          stroke: "var(--accent)",
          "stroke-width": 2,
        });
      }
    }

    const initSx = cx + C.clamp(state.stepSigma / 1.5, 0.1, 0.95) * R;
    const sigmaHandle = ctx.handle(handleLayer, initSx, cy, {
      color: "var(--sky, #0284C7)",
      r: 10,
      hitR: 24,
      label: "σ",
      onDrag: (nx) => {
        state.stepSigma = C.clamp(((nx - cx) / R) * 1.5, 0.1, 1.5);
        updateHandlePos(sigmaHandle, cx + C.clamp(state.stepSigma / 1.5, 0.1, 0.95) * R, cy);
      },
    });
    sigmaHandle.style.display = state.mode === "pi" ? "none" : "";
    drawStaticOverlay();

    function reset() {
      state.points = [];
      state.hits = 0;
      state.total = 0;
      state.accepted = 0;
      state.chain = { x: 0, y: 0 };
      if (g2d) g2d.clearRect(0, 0, W, H);
    }

    function stepBatch() {
      const batch = 24;
      for (let i = 0; i < batch; i++) {
        if (state.mode === "pi") {
          const x = Math.random() * 2 - 1;
          const y = Math.random() * 2 - 1;
          const inside = x * x + y * y <= 1;
          state.total++;
          if (inside) state.hits++;
          if (state.points.length >= MAX_PARTICLES) state.points.shift();
          state.points.push({ x, y, inside });
        } else {
          // 2D Metropolis-Hastings on correlated Gaussian target
          const propX = state.chain.x + (Math.random() * 2 - 1) * state.stepSigma * 1.6;
          const propY = state.chain.y + (Math.random() * 2 - 1) * state.stepSigma * 1.6;
          const logP = (x, y) => -0.5 * (x * x + y * y - 1.1 * x * y) * 2.2;
          const acc = Math.exp(logP(propX, propY) - logP(state.chain.x, state.chain.y));
          state.total++;
          if (Math.random() < acc) {
            state.chain = { x: C.clamp(propX, -2.5, 2.5), y: C.clamp(propY, -2.5, 2.5) };
            state.accepted++;
          }
          if (state.points.length >= MAX_PARTICLES) state.points.shift();
          state.points.push({ x: state.chain.x / 2.5, y: state.chain.y / 2.5, inside: true });
        }
      }
    }

    function draw() {
      if (state.mode !== lastOverlayMode) drawStaticOverlay();
      if (state.running) stepBatch();
      if (g2d) {
        const cs = getComputedStyle(canvas);
        const insideColor = cs.getPropertyValue("--accent").trim() || "#0F6E56";
        const outsideColor = cs.getPropertyValue("--coral").trim() || "#DC5434";
        g2d.clearRect(0, 0, W, H);
        g2d.save();
        g2d.globalAlpha = 0.78;
        for (const p of state.points) {
          const px = cx + p.x * R;
          const py = cy - p.y * R;
          g2d.fillStyle = p.inside ? insideColor : outsideColor;
          g2d.beginPath();
          g2d.arc(px, py, 2.3, 0, Math.PI * 2);
          g2d.fill();
        }
        g2d.restore();
      }

      if (state.mode === "pi") {
        sigmaHandle.style.display = "none";
        const piEst = state.total > 0 ? (4 * state.hits) / state.total : 0;
        ctx.status?.(`Monte Carlo π ≈ ${C.fmt(piEst, 4)} (N=${state.total})`);
        C.readout(ctx, [
          ["Samples", String(state.total)],
          ["Inside Circle", String(state.hits)],
          ["π Estimate", C.fmt(piEst, 5)],
        ]);
      } else {
        sigmaHandle.style.display = "";
        updateHandlePos(sigmaHandle, cx + C.clamp(state.stepSigma / 1.5, 0.1, 0.95) * R, cy);
        const accRate = C.safeDiv(state.accepted, state.total, 0);
        ctx.status?.(`MCMC Walk · Accept ${C.fmt(accRate * 100, 1)}% (σ=${C.fmt(state.stepSigma, 2)})`);
        C.readout(ctx, [
          ["Steps", String(state.total)],
          ["Accept Rate", C.fmt(accRate * 100, 1) + "%"],
          ["Proposal σ", C.fmt(state.stepSigma, 2)],
        ]);
      }
    }

    C.rafLoop(ctx, draw);

    if (ctx.btn) {
      ctx.controls.append(
        ctx.btn("▶ Play / Pause", () => {
          ctx.sfx?.pop?.();
          state.running = !state.running;
        }, { primary: true }),
        ctx.btn("↺ Reset Samples", () => {
          ctx.sfx?.pop?.();
          reset();
        }),
      );
    }

    return { wrap, canvas, svg, reset, getState: () => state, destroy: () => wrap.remove() };
  }

  // ROC & Hypothesis Threshold Workbench
  function createROCWorkbench(ctx, config = {}) {
    const svg = ctx.svg(config.ariaLabel || "ROC threshold workbench", "0 0 640 400");
    ctx.stage.append(svg);

    const state = {
      mu0: config.mu0 ?? -0.8,
      mu1: config.mu1 ?? 0.9,
      sigma: config.sigma ?? 0.9,
      threshold: config.threshold ?? 0.1,
    };

    const layer = C.svgEl(ctx, svg, "g");
    const handleLayer = C.svgEl(ctx, svg, "g");
    const rocHandleCache = new Map();

    function render() {
      layer.replaceChildren();
      const map = C.axes(
        ctx,
        layer,
        { x: 48, y: 24, w: 360, h: 334 },
        { x: [-3.5, 3.5], y: [0, 0.55] },
        { xLabel: "Score", yLabel: "PDF" },
      );

      const drawDist = (mu, color) => {
        const pts = [];
        for (let i = 0; i <= 80; i++) {
          const x = C.lerp(-3.5, 3.5, i / 80);
          const y = normalPdf(x, mu, state.sigma);
          pts.push(`${i === 0 ? "M" : "L"}${C.fmt(map.toSvgX(x), 1)},${C.fmt(map.toSvgY(y), 1)}`);
        }
        C.svgEl(ctx, layer, "path", { d: pts.join(" "), fill: "none", stroke: color, "stroke-width": 2.8 });
      };
      drawDist(state.mu0, "var(--sky, #0284C7)");
      drawDist(state.mu1, "var(--accent)");

      const tx = map.toSvgX(state.threshold);
      C.svgEl(ctx, layer, "line", {
        x1: C.fmt(tx, 1),
        y1: map.rect.y,
        x2: C.fmt(tx, 1),
        y2: map.rect.y + map.rect.h,
        stroke: "var(--coral, #DC5434)",
        "stroke-width": 2.4,
      });

      // ROC inset on right
      const rocMap = C.axes(
        ctx,
        layer,
        { x: 432, y: 66, w: 184, h: 184 },
        { x: [0, 1], y: [0, 1] },
        { xLabel: "FPR", yLabel: "TPR", xTicks: 3, yTicks: 3 },
      );
      const rocPts = [];
      for (let i = 0; i <= 60; i++) {
        const th = C.lerp(-3.5, 3.5, i / 60);
        const m = rocMetrics(state.mu0, state.mu1, state.sigma, th);
        rocPts.push(`${i === 0 ? "M" : "L"}${C.fmt(rocMap.toSvgX(m.fpr), 1)},${C.fmt(rocMap.toSvgY(m.tpr), 1)}`);
      }
      C.svgEl(ctx, layer, "path", { d: rocPts.join(" "), fill: "none", stroke: "var(--violet, #6D28D9)", "stroke-width": 2.5 });

      const m = rocMetrics(state.mu0, state.mu1, state.sigma, state.threshold);
      C.svgEl(ctx, layer, "circle", {
        cx: C.fmt(rocMap.toSvgX(m.fpr), 1),
        cy: C.fmt(rocMap.toSvgY(m.tpr), 1),
        r: 5.5,
        fill: "var(--coral, #DC5434)",
      });

      C.syncHandle(ctx, handleLayer, rocHandleCache, "threshold", tx, map.rect.y + map.rect.h * 0.5, {
        color: "var(--coral, #DC5434)",
        r: 11,
        hitR: 24,
        label: "τ",
        onDrag: (nx) => {
          state.threshold = map.clampDataX(map.toDataX(nx));
          render();
        },
      });

      ctx.status?.(`Threshold τ=${C.fmt(state.threshold, 2)} · TPR=${C.fmt(m.tpr * 100, 0)}% · FPR=${C.fmt(m.fpr * 100, 0)}%`);
      C.readout(ctx, [
        ["TPR (Recall)", C.fmt(m.tpr * 100, 1) + "%"],
        ["FPR (Type I)", C.fmt(m.fpr * 100, 1) + "%"],
        ["AUC", C.fmt(m.auc, 3)],
      ]);
    }

    render();
    return { svg, render, getState: () => state, destroy: () => svg.remove() };
  }

  // Causal DAG do(X) Intervention Workbench
  function createCausalDAG(ctx, config = {}) {
    const svg = ctx.svg(config.ariaLabel || "Causal DAG workbench", "0 0 640 400");
    ctx.stage.append(svg);

    const state = {
      intervention: null, // null | "0" | "1"
    };
    const layer = C.svgEl(ctx, svg, "g");

    function computeDist() {
      // Classic confounding Z -> X, Z -> Y, X -> Y
      const pz1 = 0.5;
      const pxGivenZ = (z) => (z ? 0.8 : 0.2);
      const pyGivenXZ = (x, z) => C.clamp(0.15 + 0.4 * z + 0.35 * x, 0, 1);

      if (state.intervention === null) {
        let pY1_X1 = 0;
        let pX1 = 0;
        let pY1_X0 = 0;
        let pX0 = 0;
        for (const z of [0, 1]) {
          const pz = z ? pz1 : 1 - pz1;
          const px1 = pxGivenZ(z);
          pX1 += pz * px1;
          pX0 += pz * (1 - px1);
          pY1_X1 += pz * px1 * pyGivenXZ(1, z);
          pY1_X0 += pz * (1 - px1) * pyGivenXZ(0, z);
        }
        return {
          mode: "Observational",
          p1: C.safeDiv(pY1_X1, pX1, 0),
          p0: C.safeDiv(pY1_X0, pX0, 0),
        };
      }
      const xDo = state.intervention === "1" ? 1 : 0;
      const pDo = pz1 * pyGivenXZ(xDo, 1) + (1 - pz1) * pyGivenXZ(xDo, 0);
      return {
        mode: `Intervention do(X=${xDo})`,
        p1: xDo === 1 ? pDo : null,
        p0: xDo === 0 ? pDo : null,
        pDo,
      };
    }

    function render() {
      layer.replaceChildren();
      const Z = { x: 320, y: 78 };
      const X = { x: 170, y: 268 };
      const Y = { x: 470, y: 268 };
      const severed = state.intervention !== null;

      const drawEdge = (a, b, dashed = false, label = "") => {
        C.svgEl(ctx, layer, "line", {
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          stroke: dashed ? "var(--coral, #DC5434)" : "var(--line-strong, var(--ink))",
          "stroke-width": dashed ? 2 : 3,
          "stroke-dasharray": dashed ? "6 5" : null,
          opacity: dashed ? 0.45 : 0.9,
        });
        if (label) {
          C.callout(ctx, layer, 0.5 * (a.x + b.x), 0.5 * (a.y + b.y), label, { fontSize: 10.5 });
        }
      };

      drawEdge(Z, X, severed, severed ? "cut!" : "confound");
      drawEdge(Z, Y, false, "confound");
      drawEdge(X, Y, false, "causal");

      for (const [id, pt, sub, col] of [
        ["Z", Z, "Confounder", "var(--sky, #0284C7)"],
        ["X", X, severed ? `do(X=${state.intervention})` : "Treatment", severed ? "var(--coral, #DC5434)" : "var(--accent)"],
        ["Y", Y, "Outcome", "var(--violet, #6D28D9)"],
      ]) {
        C.svgEl(ctx, layer, "circle", {
          cx: pt.x,
          cy: pt.y,
          r: 34,
          fill: "var(--surface-lowest, var(--surface))",
          stroke: col,
          "stroke-width": 3,
        });
        C.svgEl(ctx, layer, "text", { x: pt.x, y: pt.y + 6, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "var(--ink)" }, id);
        C.callout(ctx, layer, pt.x, pt.y + 52, sub, { fontSize: 11 });
      }

      const d = computeDist();
      ctx.status?.(
        severed
          ? `do(X=${state.intervention}) severs Z→X · P(Y=1 | do(X=${state.intervention})) = ${C.fmt(d.pDo * 100, 1)}%`
          : `Observe: P(Y=1|X=1)=${C.fmt(d.p1 * 100, 1)}% vs P(Y=1|X=0)=${C.fmt(d.p0 * 100, 1)}%`,
      );
      C.readout(ctx, [
        ["Regime", d.mode],
        ["P(Y=1 | X=1)", d.p1 !== null ? C.fmt(d.p1 * 100, 1) + "%" : "—"],
        ["P(Y=1 | X=0)", d.p0 !== null ? C.fmt(d.p0 * 100, 1) + "%" : "—"],
      ]);
    }

    if (ctx.chipGroup) {
      ctx.controls.append(
        ctx.chipGroup(
          [
            { value: "obs", label: "Observe" },
            { value: "1", label: "do(X = 1)" },
            { value: "0", label: "do(X = 0)" },
          ],
          "obs",
          (val) => {
            state.intervention = val === "obs" ? null : val;
            render();
          },
        ),
      );
    }

    render();
    return { svg, render, getState: () => state, destroy: () => svg.remove() };
  }

  // Combinatorics / Venn / Pascal / Ramsey K6 Builder
  function createCombinatoricsWorkbench(ctx, config = {}) {
    const svg = ctx.svg(config.ariaLabel || "Combinatorics builder", "0 0 640 400");
    ctx.stage.append(svg);

    const state = {
      mode: config.mode || "ramsey", // "ramsey" | "pascal" | "venn"
      modK: 2,
      vennA: 12,
      vennB: 10,
      vennAB: 4,
      edges: [],
    };

    // Build K6 edges
    for (let i = 0; i < 6; i++) {
      for (let j = i + 1; j < 6; j++) {
        state.edges.push({ u: i, v: j, color: (i + j) % 2 === 0 ? "red" : "blue" });
      }
    }

    const layer = C.svgEl(ctx, svg, "g");

    function findMonoTriangle() {
      const colOf = new Map();
      for (const e of state.edges) colOf.set(`${e.u}-${e.v}`, e.color);
      for (let i = 0; i < 6; i++) {
        for (let j = i + 1; j < 6; j++) {
          for (let k = j + 1; k < 6; k++) {
            const c1 = colOf.get(`${i}-${j}`);
            const c2 = colOf.get(`${j}-${k}`);
            const c3 = colOf.get(`${i}-${k}`);
            if (c1 === c2 && c2 === c3) return { verts: [i, j, k], color: c1 };
          }
        }
      }
      return null;
    }

    function render() {
      layer.replaceChildren();
      if (state.mode === "pascal") {
        const rows = pascalRows(7);
        rows.forEach((row, r) => {
          const y = 44 + r * 48;
          const totalW = row.length * 56;
          const startX = 320 - totalW * 0.5 + 28;
          row.forEach((val, c) => {
            const x = startX + c * 56;
            const hit = val % state.modK === 0;
            C.svgEl(ctx, layer, "circle", {
              cx: C.fmt(x, 1),
              cy: C.fmt(y, 1),
              r: 20,
              fill: hit ? "var(--soft)" : "var(--surface-lowest, var(--surface))",
              stroke: hit ? "var(--accent)" : "var(--line)",
              "stroke-width": hit ? 2.4 : 1.4,
            });
            C.svgEl(ctx, layer, "text", { x: C.fmt(x, 1), y: C.fmt(y + 5, 1), "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, String(val));
          });
        });
        ctx.status?.(`Pascal Triangle · Divisible by ${state.modK} highlighted`);
        C.readout(ctx, [["Modulus", `mod ${state.modK}`], ["Rows", "0 to 6"]]);
        return;
      }

      if (state.mode === "venn") {
        const union = state.vennA + state.vennB - state.vennAB;
        C.svgEl(ctx, layer, "circle", { cx: 250, cy: 200, r: 120, fill: "var(--sky, #0284C7)", opacity: 0.25, stroke: "var(--sky, #0284C7)", "stroke-width": 2.5 });
        C.svgEl(ctx, layer, "circle", { cx: 390, cy: 200, r: 120, fill: "var(--coral, #DC5434)", opacity: 0.25, stroke: "var(--coral, #DC5434)", "stroke-width": 2.5 });
        C.callout(ctx, layer, 190, 200, `A only: ${state.vennA - state.vennAB}`, { fontSize: 13 });
        C.callout(ctx, layer, 320, 200, `A∩B: ${state.vennAB}`, { fontSize: 13 });
        C.callout(ctx, layer, 450, 200, `B only: ${state.vennB - state.vennAB}`, { fontSize: 13 });
        ctx.status?.(`|A ∪ B| = ${state.vennA} + ${state.vennB} − ${state.vennAB} = ${union}`);
        C.readout(ctx, [["|A|", String(state.vennA)], ["|B|", String(state.vennB)], ["|A∩B|", String(state.vennAB)], ["|A∪B|", String(union)]]);
        return;
      }

      // Ramsey R(3,3)=6 Interactive K6
      const verts = Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 - Math.PI * 0.5;
        return { x: 320 + Math.cos(a) * 145, y: 200 + Math.sin(a) * 145 };
      });
      const mono = findMonoTriangle();

      for (const e of state.edges) {
        const a = verts[e.u];
        const b = verts[e.v];
        const inTri = mono && mono.verts.includes(e.u) && mono.verts.includes(e.v);
        const line = C.svgEl(ctx, layer, "line", {
          x1: C.fmt(a.x, 1),
          y1: C.fmt(a.y, 1),
          x2: C.fmt(b.x, 1),
          y2: C.fmt(b.y, 1),
          stroke: e.color === "red" ? "var(--coral, #DC5434)" : "var(--sky, #0284C7)",
          "stroke-width": inTri ? 6 : 3,
          opacity: inTri ? 1 : 0.72,
          style: "cursor:pointer",
        });
        line.addEventListener("click", () => {
          e.color = e.color === "red" ? "blue" : "red";
          ctx.sfx?.pop?.();
          render();
        });
      }

      verts.forEach((v, i) => {
        C.svgEl(ctx, layer, "circle", { cx: C.fmt(v.x, 1), cy: C.fmt(v.y, 1), r: 16, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 2.4 });
        C.svgEl(ctx, layer, "text", { x: C.fmt(v.x, 1), y: C.fmt(v.y + 5, 1), "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, String(i + 1));
      });

      ctx.status?.(
        mono
          ? `R(3,3)=6! Monochromatic ${mono.color} △(${mono.verts.map((v) => v + 1).join(",")}) guaranteed!`
          : "Tap edges to try avoiding a monochromatic triangle",
      );
      C.readout(ctx, [
        ["Vertices", "6 (K₆)"],
        ["Mono △", mono ? `${mono.color.toUpperCase()} (${mono.verts.map((v) => v + 1).join("-")})` : "None"],
      ]);
    }

    if (ctx.chipGroup) {
      ctx.controls.append(
        ctx.chipGroup(
          [
            { value: "ramsey", label: "Ramsey K₆" },
            { value: "pascal", label: "Pascal mod k" },
            { value: "venn", label: "Venn |A∪B|" },
          ],
          state.mode,
          (m) => {
            state.mode = m;
            render();
          },
        ),
      );
    }

    render();
    return { svg, render, getState: () => state, destroy: () => svg.remove() };
  }

  root.prob = {
    logGamma,
    nCr,
    nPr,
    pascalRows,
    normalPdf,
    normalCdf,
    invNormalCdf,
    betaPdf,
    binomialPmf,
    poissonPmf,
    rocMetrics,
    createBayesWorkbench,
    createSampler,
    createROCWorkbench,
    createCausalDAG,
    createCombinatoricsWorkbench,
  };
})();
