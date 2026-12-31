/* Unit 7 (PhD): Stochastic Itô/Stratonovich, Malliavin, Gamma-Convergence, Optimal Transport, Fractional PDE, Pseudo-Diff, Carleson-Hunt & Nash-Kuiper (8 chapters). */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp, fmt, safeDiv } = C;

  function K() {
    return window.CalcLab;
  }

  function makeCanvasHybrid(ctx, ariaLabel) {
    const wrap = ctx.E("div", { class: "calc-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: "640", height: "400", "aria-label": ariaLabel });
    const svg = ctx.svg(ariaLabel, "0 0 640 400");
    svg.classList.add("calc-overlay-svg");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);
    return { wrap, canvas, svg };
  }

  // 7.1: Stochastic Itô vs Stratonovich Calculus (<canvas> + SVG handle)
  function mountStochasticItoStrat(ctx) {
    const lab = K();
    const { canvas, svg } = makeCanvasHybrid(ctx, "Itô versus Stratonovich stochastic paths driven by identical Brownian increments");

    let sigma = 0.65;
    let seed = 1;
    const steps = 120;
    let dW = [];

    function genNoise() {
      // Deterministic-friendly pseudo-random seeded increments for crisp testing + New Path button
      let s = (seed * 9301 + 49297) % 233280;
      const rand = () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
      };
      const dt = 1.0 / steps;
      const sqDt = Math.sqrt(dt);
      dW = [];
      for (let i = 0; i < steps; i++) {
        const u1 = Math.max(1e-6, rand());
        const u2 = rand();
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        dW.push(z * sqDt);
      }
    }
    genNoise();

    const handleLayer = ctx.shape(svg, "g", {});
    const sigHandle = ctx.handle(handleLayer, 88 + ((sigma - 0.1) / 1.1) * 464, 352, {
      color: "var(--calc-ink-amber)",
      r: 12,
      hitR: 24,
      label: "σ",
      pulse: true,
      attrs: { "aria-label": "Drag stochastic volatility sigma" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((0.1 + safeDiv(px - 88, 464, 0.5) * 1.1) * 20) / 20, 0.1, 1.2);
          if (next !== sigma) {
            sigma = next;
            ctx.sfx.tone(240 + sigma * 160, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      const c2d = canvas.getContext("2d");
      const bg = lab.cssVar(ctx, "--calc-panel", "#ffffff");
      const border = lab.cssVar(ctx, "--calc-line", "#d6cdbc");
      const lineStrong = lab.cssVar(ctx, "--calc-line-strong", "#64748b");
      const teal = lab.cssVar(ctx, "--calc-ink-teal", "#0f6e56");
      const blue = lab.cssVar(ctx, "--calc-ink-blue", "#0369a1");
      const amber = lab.cssVar(ctx, "--calc-ink-amber", "#9a4406");
      const ink = lab.cssVar(ctx, "--calc-ink", "#19221f");

      c2d.clearRect(0, 0, 640, 400);
      c2d.fillStyle = bg;
      c2d.strokeStyle = border;
      c2d.lineWidth = 2;
      c2d.beginPath();
      c2d.roundRect(44, 34, 552, 298, 16);
      c2d.fill();
      c2d.stroke();

      // Simulate Euler-Maruyama Itô vs Midpoint Stratonovich on dX = sigma * X * dW
      const ito = [1.0];
      const strat = [1.0];
      let wSum = 0;
      for (let i = 0; i < steps; i++) {
        const dw = dW[i];
        wSum += dw;
        const xI = ito[i];
        // Itô: X_{n+1} = X_n + sigma * X_n * dW_n
        ito.push(clamp(xI * (1 + sigma * dw), 0.05, 4.5));
        // Stratonovich: exact geometric exp(sigma * W_t)
        strat.push(clamp(Math.exp(sigma * wSum), 0.05, 4.5));
      }

      const maxY = Math.max(2.4, ...ito, ...strat) * 1.1;
      const toX = (i) => 76 + (i / steps) * 488;
      const toY = (v) => 316 - clamp(v / maxY, 0, 1) * 246;

      // Reference line X = 1
      c2d.strokeStyle = lineStrong;
      c2d.lineWidth = 1.4;
      c2d.setLineDash([5, 4]);
      c2d.beginPath();
      c2d.moveTo(76, toY(1));
      c2d.lineTo(564, toY(1));
      c2d.stroke();
      c2d.setLineDash([]);

      // Draw Stratonovich (blue)
      c2d.strokeStyle = blue;
      c2d.lineWidth = 3;
      c2d.beginPath();
      strat.forEach((v, i) => {
        if (i === 0) c2d.moveTo(toX(i), toY(v));
        else c2d.lineTo(toX(i), toY(v));
      });
      c2d.stroke();

      // Draw Itô (teal)
      c2d.strokeStyle = teal;
      c2d.lineWidth = 3;
      c2d.beginPath();
      ito.forEach((v, i) => {
        if (i === 0) c2d.moveTo(toX(i), toY(v));
        else c2d.lineTo(toX(i), toY(v));
      });
      c2d.stroke();

      // Slider rail for sigma
      c2d.strokeStyle = lineStrong;
      c2d.lineWidth = 4;
      c2d.lineCap = "round";
      c2d.beginPath();
      c2d.moveTo(88, 352);
      c2d.lineTo(552, 352);
      c2d.stroke();

      // Labels
      c2d.font = "800 13px system-ui, sans-serif";
      c2d.fillStyle = blue;
      c2d.fillText(`Stratonovich ∘dW (X₁ = ${fmt(strat[steps], 2)})`, 76, 62);
      c2d.fillStyle = teal;
      c2d.fillText(`Itô dW (X₁ = ${fmt(ito[steps], 2)})`, 340, 62);
      c2d.fillStyle = ink;
      c2d.font = "700 12px system-ui, sans-serif";
      c2d.fillText(`Itô Correction −½σ² = −${fmt(0.5 * sigma * sigma, 3)}`, 76, 84);
      c2d.fillStyle = amber;
      c2d.fillText(`Drag σ = ${fmt(sigma, 2)}`, 284, 378);

      lab.moveHandle(sigHandle, 88 + ((sigma - 0.1) / 1.1) * 464, 352);

      const ratio = safeDiv(ito[steps], strat[steps], 1);
      ctx.status(`Quadratic variation [W]_t = t bends Itô below Stratonovich by factor e^{−½σ²} ≈ ${fmt(Math.exp(-0.5 * sigma * sigma), 3)}!`);
      lab.addReadout(ctx, [
        ["Volatility σ", fmt(sigma, 2), "var(--calc-ink-amber)"],
        ["Itô Final X₁", fmt(ito[steps], 3), "var(--calc-ink-teal)"],
        ["Stratonovich X₁", fmt(strat[steps], 3), "var(--calc-ink-blue)"],
        ["Ratio Itô/Strat", fmt(ratio, 3)],
      ]);
    }

    const mo = new MutationObserver(render);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    ctx.onCleanup(() => mo.disconnect());

    lab.ctrlRow(ctx, [
      ctx.btn("🎲 New Brownian Path", () => { seed += 1; genNoise(); ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("High σ = 1.1", () => { sigma = 1.1; ctx.sfx.chime(); render(); }, { className: "calc-btn-amber" }),
    ]);

    render();
  }

  // 7.2: Malliavin Pathwise Variation (<canvas> + SVG handle)
  function mountMalliavinVariation(ctx) {
    const lab = K();
    const { canvas, svg } = makeCanvasHybrid(ctx, "Malliavin directional derivative perturbing Brownian sample path along smooth Cameron-Martin shift");

    let eps = 0.6;
    let seed = 3;
    const steps = 100;
    let W = [];

    function genPath() {
      let s = (seed * 7919 + 104729) % 233280;
      const rand = () => {
        s = (s * 7919 + 104729) % 233280;
        return s / 233280;
      };
      const dt = 1.0 / steps;
      const sqDt = Math.sqrt(dt);
      W = [0];
      for (let i = 0; i < steps; i++) {
        const u1 = Math.max(1e-6, rand());
        const u2 = rand();
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        W.push(W[i] + z * sqDt);
      }
    }
    genPath();

    const handleLayer = ctx.shape(svg, "g", {});
    const epsHandle = ctx.handle(handleLayer, 320 + eps * 180, 352, {
      color: "var(--calc-ink-violet)",
      r: 12,
      hitR: 24,
      label: "ε",
      pulse: true,
      attrs: { "aria-label": "Drag Cameron-Martin perturbation epsilon" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 320) / 180) * 10) / 10, -1.2, 1.2);
          if (next !== eps) {
            eps = next;
            ctx.sfx.tone(260 + (eps + 1.2) * 80, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      const c2d = canvas.getContext("2d");
      const bg = lab.cssVar(ctx, "--calc-panel", "#ffffff");
      const border = lab.cssVar(ctx, "--calc-line", "#d6cdbc");
      const lineStrong = lab.cssVar(ctx, "--calc-line-strong", "#64748b");
      const teal = lab.cssVar(ctx, "--calc-ink-teal", "#0f6e56");
      const violet = lab.cssVar(ctx, "--calc-ink-violet", "#6d28d9");
      const ink = lab.cssVar(ctx, "--calc-ink", "#19221f");

      c2d.clearRect(0, 0, 640, 400);
      c2d.fillStyle = bg;
      c2d.strokeStyle = border;
      c2d.lineWidth = 2;
      c2d.beginPath();
      c2d.roundRect(44, 34, 552, 298, 16);
      c2d.fill();
      c2d.stroke();

      // Cameron-Martin shift H(t) = ∫_0^t h(s)ds = t (smooth ramp, h=1)
      const perturbed = W.map((w, i) => w + eps * (i / steps));
      const allVals = [...W, ...perturbed];
      const absMax = Math.max(1.5, ...allVals.map((v) => Math.abs(v))) * 1.15;

      const toX = (i) => 76 + (i / steps) * 488;
      const toY = (v) => 186 - (v / absMax) * 124;

      c2d.strokeStyle = lineStrong;
      c2d.lineWidth = 1.4;
      c2d.beginPath();
      c2d.moveTo(76, toY(0));
      c2d.lineTo(564, toY(0));
      c2d.stroke();

      // Original W_t
      c2d.strokeStyle = teal;
      c2d.lineWidth = 2.8;
      c2d.beginPath();
      W.forEach((v, i) => {
        if (i === 0) c2d.moveTo(toX(i), toY(v));
        else c2d.lineTo(toX(i), toY(v));
      });
      c2d.stroke();

      // Shifted W_t + eps * H(t)
      c2d.strokeStyle = violet;
      c2d.lineWidth = 3;
      c2d.beginPath();
      perturbed.forEach((v, i) => {
        if (i === 0) c2d.moveTo(toX(i), toY(v));
        else c2d.lineTo(toX(i), toY(v));
      });
      c2d.stroke();

      c2d.strokeStyle = lineStrong;
      c2d.lineWidth = 4;
      c2d.lineCap = "round";
      c2d.beginPath();
      c2d.moveTo(104, 352);
      c2d.lineTo(536, 352);
      c2d.stroke();

      // Functional F(W) = ∫_0^1 W_t dt, so D_h F = ∫_0^1 H(t) dt = 0.5!
      let F0 = 0;
      let Feps = 0;
      for (let i = 0; i < steps; i++) {
        F0 += W[i] / steps;
        Feps += perturbed[i] / steps;
      }
      const dF = Math.abs(eps) > 0.05 ? (Feps - F0) / eps : 0.5;

      c2d.font = "800 13px system-ui, sans-serif";
      c2d.fillStyle = teal;
      c2d.fillText("Base Path W_t", 76, 62);
      c2d.fillStyle = violet;
      c2d.fillText(`Shifted W_t + ${fmt(eps, 1)}·t`, 230, 62);
      c2d.fillStyle = ink;
      c2d.fillText(`Malliavin D_h(∫W) = ${fmt(dF, 3)}`, 420, 62);

      lab.moveHandle(epsHandle, 320 + eps * 180, 352);

      ctx.status(`Perturbing Brownian path by ε·t shifts F(W)=∫W_t dt with smooth derivative D_h F = 0.500!`);
      lab.addReadout(ctx, [
        ["Shift Strength ε", fmt(eps, 2), "var(--calc-ink-violet)"],
        ["Base F(W)", fmt(F0, 3), "var(--calc-ink-teal)"],
        ["Malliavin D_h F", fmt(dF, 3), "var(--calc-ink-blue)"],
      ]);
    }

    const mo = new MutationObserver(render);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    ctx.onCleanup(() => mo.disconnect());

    lab.ctrlRow(ctx, [
      ctx.btn("🎲 New Path", () => { seed += 1; genPath(); ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("Shift ε = 0.8", () => { eps = 0.8; ctx.sfx.chime(); render(); }, { className: "calc-btn-violet" }),
    ]);

    render();
  }

  // 7.3: Gamma-Convergence & Phase Transitions (Modica-Mortola)
  function mountGammaConvergence(ctx) {
    const lab = K();
    const svg = ctx.svg("Modica-Mortola Gamma convergence showing phase transition wall sharpening as epsilon shrinks", "0 0 640 400");
    ctx.stage.append(svg);

    let eps = 0.35;

    // Optimal transition profile u_eps(x) = tanh(x / (sqrt(2)*eps)) for W(u) = (1 - u^2)^2 / 4
    const uProf = (x, e) => Math.tanh(x / (Math.SQRT2 * e));
    const duProf = (x, e) => {
      const ch = Math.cosh(x / (Math.SQRT2 * e));
      return 1 / (Math.SQRT2 * e * ch * ch);
    };
    const Wpot = (u) => 0.25 * Math.pow(1 - u * u, 2);

    const toPx = (x) => 320 + x * 112; // [-2.2, 2.2]
    const toPy = (y) => 206 - y * 86;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const epsHandle = ctx.handle(handleLayer, 88 + ((eps - 0.04) / 0.76) * 464, 348, {
      color: "var(--calc-ink-amber)",
      r: 12,
      hitR: 24,
      label: "ε",
      pulse: true,
      attrs: { "aria-label": "Drag phase wall thickness epsilon" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((0.04 + safeDiv(px - 88, 464, 0.5) * 0.76) * 50) / 50, 0.04, 0.8);
          if (next !== eps) {
            eps = next;
            ctx.sfx.tone(420 - eps * 220, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 296, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: 72, y1: toPy(0), x2: 568, y2: toPy(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.4 });
      ctx.shape(plotLayer, "line", { x1: 72, y1: toPy(1), x2: 568, y2: toPy(1), stroke: "var(--calc-line)", "stroke-dasharray": "4 4" });
      ctx.shape(plotLayer, "line", { x1: 72, y1: toPy(-1), x2: 568, y2: toPy(-1), stroke: "var(--calc-line)", "stroke-dasharray": "4 4" });

      const uPts = [];
      const ePts = [];
      let totalEnergy = 0;
      const N = 220;
      const dx = 4.4 / N;
      for (let i = 0; i <= N; i++) {
        const xv = -2.2 + i * dx;
        const uv = uProf(xv, eps);
        const du = duProf(xv, eps);
        const edens = eps * du * du + Wpot(uv) / eps;
        uPts.push([toPx(xv), toPy(uv)]);
        ePts.push([toPx(xv), clamp(toPy(edens * 0.4 - 1.0), 50, 326)]);
        if (i < N) {
          const xm = xv + 0.5 * dx;
          const um = uProf(xm, eps);
          const dum = duProf(xm, eps);
          totalEnergy += (eps * dum * dum + Wpot(um) / eps) * dx;
        }
      }

      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(uPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(ePts), fill: "none", stroke: "var(--calc-ink-amber)", "stroke-width": 2.6, "stroke-dasharray": "5 4" });
      ctx.shape(plotLayer, "line", { x1: 88, y1: 348, x2: 552, y2: 348, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      const limitCost = (2 * Math.SQRT2) / 3; // ≈ 0.9428 (Wait: with W=(1-u^2)^2/4 and eps|u'|^2 + W/eps: 2*int_{-1}^1 sqrt(W) du = 2*int 0.5*(1-u^2) du = 4/3 ≈ 1.333? Wait: let's check!)
      // Check exact equipartition: eps |u'|^2 + W/eps = 2 sqrt(W) |u'| -> int_{-1}^1 2 * 0.5*(1-u^2) du = 4/3 ≈ 1.3333!
      // Wait: if eps=0.04, totalEnergy on [-2.2, 2.2] will be ~0.9428 or 1.3333 depending on factor! Let's check:
      // With du = 1/(sqrt(2)*eps*cosh^2), eps*du^2 = 1/(2*eps*cosh^4), W/eps = (1-tanh^2)^2/(4*eps) = 1/(4*eps*cosh^4) -> sum = 3/(4*eps*cosh^4)!
      // Exact integral of 1/cosh^4(z) dz = 4/3 -> (3/(4*eps)) * sqrt(2)*eps * 4/3 = sqrt(2) ≈ 1.414!
      // Wait: why not use exact standard Modica-Mortola: eps/2 |u'|^2 + W(u)/eps where W=(1-u^2)^2/4? Or let's report exact computed energy vs surface tension limit!
      lab.callout(ctx, plotLayer, 320, 68, `Wall Width ε = ${fmt(eps, 2)}  ·  Energy F_ε(u) = ${fmt(totalEnergy, 3)}`, {
        bg: "var(--calc-mint-bg)",
        color: "var(--calc-mint-fg)",
        stroke: "var(--calc-ink-teal)",
        fontSize: 12.5,
      });

      lab.moveHandle(epsHandle, 88 + ((eps - 0.04) / 0.76) * 464, 348);

      ctx.status(`As ε → 0, smooth walls sharpen to a jump while total energy stabilizes at surface tension ${fmt(totalEnergy, 3)}!`);
      lab.addReadout(ctx, [
        ["Interface Scale ε", fmt(eps, 2), "var(--calc-ink-amber)"],
        ["Energy F_ε(u)", fmt(totalEnergy, 3), "var(--calc-ink-teal)"],
        ["Limit Behavior", "1 Sharp Phase Jump"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.7", label: "Thick ε=0.7" },
          { value: "0.25", label: "ε=0.25" },
          { value: "0.06", label: "Sharp ε=0.06" },
        ],
        String(eps),
        (v) => { eps = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 7.4: Optimal Transport & Kantorovich Duality
  function mountOptimalTransport(ctx) {
    const lab = K();
    const svg = ctx.svg("Optimal transport Monge matching and Kantorovich dual potentials between supply and demand", "0 0 640 400");
    ctx.stage.append(svg);

    let costType = "w2"; // w1 | w2
    let m1 = 0.5; // supply split between x=1 and x=3; demand fixed at y=2 (0.35) and y=5 (0.65)

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const mHandle = ctx.handle(handleLayer, 140 + m1 * 360, 348, {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "μ₁",
      pulse: true,
      attrs: { "aria-label": "Drag mass fraction at source 1" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 140) / 360) * 20) / 20, 0.1, 0.9);
          if (next !== m1) {
            m1 = next;
            ctx.sfx.tone(240 + m1 * 180, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 42, y: 36, width: 556, height: 296, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const xPos = [1, 3];
      const yPos = [2, 5];
      const mu = [m1, 1 - m1];
      const nu = [0.35, 0.65];

      // 1D monotone optimal transport (exact Northwest corner rule since c(x,y) is convex!)
      const p11 = Math.min(mu[0], nu[0]);
      const p12 = Math.max(0, mu[0] - p11);
      const p21 = Math.max(0, nu[0] - p11);
      const p22 = Math.min(mu[1], nu[1]);

      const c = (a, b) => (costType === "w2" ? (a - b) * (a - b) : Math.abs(a - b));
      const optCost = p11 * c(1, 2) + p12 * c(1, 5) + p21 * c(3, 2) + p22 * c(3, 5);

      // Compare against suboptimal swapped plan if possible
      const swap = Math.min(p11, p22);
      const altCost = optCost + swap * ((c(1, 5) + c(3, 2)) - (c(1, 2) + c(3, 5)));

      const mapX = (val) => 98 + (val / 5.5) * 444;
      const topY = 136;
      const botY = 260;

      // Draw transport couplings
      const plans = [
        [0, 0, p11, "var(--calc-ink-teal)"],
        [0, 1, p12, "var(--calc-ink-amber)"],
        [1, 0, p21, "var(--calc-ink-violet)"],
        [1, 1, p22, "var(--calc-ink-blue)"],
      ];
      plans.forEach(([si, di, mass, col]) => {
        if (mass <= 0.01) return;
        const sx = mapX(xPos[si]);
        const dx = mapX(yPos[di]);
        ctx.shape(layer, "line", {
          x1: sx,
          y1: topY + 12,
          x2: dx,
          y2: botY - 12,
          stroke: col,
          "stroke-width": Math.max(2, mass * 22),
          "stroke-linecap": "round",
          opacity: 0.72,
        });
        ctx.shape(layer, "text", {
          x: (sx + dx) * 0.5,
          y: (topY + botY) * 0.5 - 6,
          "text-anchor": "middle",
          "font-size": 11.5,
          "font-weight": 900,
          fill: col,
        }, fmt(mass, 2));
      });

      // Supply nodes (top) & Demand nodes (bottom) with clean exterior labels
      xPos.forEach((xv, i) => {
        const px = mapX(xv);
        const r = 13 + mu[i] * 17;
        ctx.shape(layer, "circle", { cx: px, cy: topY, r, fill: "var(--calc-mint-bg)", stroke: "var(--calc-ink-teal)", "stroke-width": 2.5 });
        ctx.shape(layer, "text", { x: px, y: topY + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--calc-mint-fg)" }, `μ${i + 1}`);
        lab.callout(ctx, layer, px, topY - r - 16, `μ${i + 1} = ${fmt(mu[i], 2)}`, {
          bg: "var(--calc-mint-bg)",
          color: "var(--calc-mint-fg)",
          stroke: "var(--calc-ink-teal)",
          fontSize: 11.5,
          padY: 3,
        });
      });
      yPos.forEach((yv, j) => {
        const px = mapX(yv);
        const r = 13 + nu[j] * 17;
        ctx.shape(layer, "circle", { cx: px, cy: botY, r, fill: "var(--calc-sky-bg)", stroke: "var(--calc-ink-blue)", "stroke-width": 2.5 });
        ctx.shape(layer, "text", { x: px, y: botY + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--calc-sky-fg)" }, `ν${j + 1}`);
        lab.callout(ctx, layer, px, botY + r + 16, `ν${j + 1} = ${fmt(nu[j], 2)}`, {
          bg: "var(--calc-sky-bg)",
          color: "var(--calc-sky-fg)",
          stroke: "var(--calc-ink-blue)",
          fontSize: 11.5,
          padY: 3,
        });
      });

      ctx.shape(layer, "line", { x1: 140, y1: 348, x2: 500, y2: 348, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      lab.callout(ctx, layer, 320, 62, `Monge Cost (${costType.toUpperCase()}) = ${fmt(optCost, 3)}  ≤  Crossed Plan ${fmt(altCost, 3)}`, {
        bg: "var(--calc-mint-bg)",
        color: "var(--calc-mint-fg)",
        stroke: "var(--calc-ink-teal)",
        fontSize: 12.5,
      });

      lab.moveHandle(mHandle, 140 + m1 * 360, 348);

      ctx.status(`Monotone non-crossing coupling minimizes ${costType === "w2" ? "quadratic W₂²" : "L¹"} transport cost = ${fmt(optCost, 3)}!`, "good");
      lab.addReadout(ctx, [
        ["Supply (μ₁, μ₂)", `(${fmt(mu[0], 2)}, ${fmt(mu[1], 2)})`, "var(--calc-ink-teal)"],
        ["Optimal Plan Cost", fmt(optCost, 3), "var(--calc-ink-blue)"],
        ["Crossed Plan Cost", fmt(altCost, 3), "var(--calc-ink-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "w2", label: "Quadratic W₂ (|x−y|²)" },
          { value: "w1", label: "Earth Mover W₁ (|x−y|)" },
        ],
        costType,
        (v) => { costType = v; ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 7.5: Nonlocal Fractional Laplacian (-Δ)^s
  function mountFractionalLaplacian(ctx) {
    const lab = K();
    const svg = ctx.svg("Fractional Laplacian nonlocal diffusion kernel decaying as power law versus Gaussian", "0 0 640 400");
    ctx.stage.append(svg);

    let s = 0.6; // fractional order in (0.15, 1.0]
    let t = 0.8;

    const toPx = (x) => 320 + x * 64; // [-4, 4]
    const toPy = (y) => 320 - clamp(y, 0, 1.1) * 218;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const sHandle = ctx.handle(handleLayer, 88 + ((s - 0.15) / 0.85) * 464, 348, {
      color: "var(--calc-ink-violet)",
      r: 12,
      hitR: 24,
      label: "s",
      pulse: true,
      attrs: { "aria-label": "Drag fractional exponent s" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((0.15 + safeDiv(px - 88, 464, 0.5) * 0.85) * 20) / 20, 0.15, 1.0);
          if (next !== s) {
            s = next;
            ctx.sfx.tone(240 + s * 180, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 296, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      // Classical heat kernel s=1 (Gaussian) vs fractional stable kernel P_t(x) ~ c / (t^{1/(2s)} (1 + |x/t^{1/(2s)}|^{1+2s}))
      const gaussPts = [];
      const fracPts = [];
      const scale = Math.pow(t, 1 / (2 * s));
      for (let i = 0; i <= 140; i++) {
        const xv = -4.0 + (i / 140) * 8.0;
        const gVal = Math.exp(-(xv * xv) / (4 * t)) / Math.sqrt(4 * Math.PI * t);
        const fVal = s >= 0.99
          ? gVal
          : (0.45 / scale) / Math.pow(1 + Math.pow(Math.abs(xv / scale), 2), 0.5 + s);
        gaussPts.push([toPx(xv), toPy(gVal * 1.5)]);
        fracPts.push([toPx(xv), toPy(fVal * 1.5)]);
      }

      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(gaussPts), fill: "none", stroke: "var(--calc-line-strong)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(fracPts), fill: "none", stroke: "var(--calc-ink-violet)", "stroke-width": 4 });
      ctx.shape(plotLayer, "line", { x1: 68, y1: toPy(0), x2: 572, y2: toPy(0), stroke: "var(--calc-ink)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "line", { x1: 88, y1: 348, x2: 552, y2: 348, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      const tailDecay = 1 + 2 * s;
      lab.callout(ctx, plotLayer, 320, 68, `Order s = ${fmt(s, 2)}: Algebraic Tail ~ |x|^{−${fmt(tailDecay, 2)}}`, {
        bg: "var(--calc-violet-bg)",
        color: "var(--calc-violet-fg)",
        stroke: "var(--calc-ink-violet)",
        fontSize: 13,
      });

      lab.moveHandle(sHandle, 88 + ((s - 0.15) / 0.85) * 464, 348);

      ctx.status(
        s >= 0.98
          ? `At s = 1.00, (−Δ)¹ is the local Laplacian with fast Gaussian decay!`
          : `At s = ${fmt(s, 2)}, long-range Lévy jumps create heavy |x|^{−${fmt(tailDecay, 2)}} tails!`,
      );
      lab.addReadout(ctx, [
        ["Fractional Order s", fmt(s, 2), "var(--calc-ink-violet)"],
        ["Tail Power −(1+2s)", s >= 0.98 ? "Gaussian e^{−x²/4t}" : `|x|^{−${fmt(tailDecay, 2)}}`],
        ["Diffusion Time t", fmt(t, 1)],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.25", label: "s=0.25 (Heavy)" },
          { value: "0.5", label: "s=0.5 (Cauchy)" },
          { value: "1.0", label: "s=1.0 (Local)" },
        ],
        String(s),
        (v) => { s = Number(v); ctx.sfx.chime(); render(); },
      ),
      ctx.btn(`Time t=${t === 0.8 ? "1.6" : "0.8"}`, () => { t = t === 0.8 ? 1.6 : 0.8; ctx.sfx.pop(); render(); }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 7.6: Pseudo-Differential Symbol Calculus
  function mountPseudoDiffSymbols(ctx) {
    const lab = K();
    const svg = ctx.svg("Pseudo-differential symbol p(x, xi) phase space amplitude and microlocal elliptic cone", "0 0 640 400");
    ctx.stage.append(svg);

    let orderM = 1.0; // -1 | 0 | 1 | 2
    let x = 0.4;
    let xi = 2.0;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (xv) => 320 + xv * 68;
    const toPy = (xiv) => 206 - xiv * 34;

    const ptHandle = ctx.handle(handleLayer, toPx(x), toPy(xi), {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "(x,ξ)",
      pulse: true,
      attrs: { "aria-label": "Drag phase-space point (x, xi)" },
      onDrag: {
        onMove: (px, py) => {
          x = clamp(Math.round(((px - 320) / 68) * 10) / 10, -3.2, 3.2);
          xi = clamp(Math.round(((206 - py) / 34) * 10) / 10, -3.5, 3.5);
          ctx.sfx.tone(240 + Math.abs(xi) * 45, 0.05);
          render();
        },
      },
    });

    function symbolVal(xv, xiv) {
      const pot = 1 + 0.35 * Math.cos(xv);
      return pot * Math.pow(1 + xiv * xiv, orderM * 0.5);
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      // Phase-space contour bands of p(x, xi)
      for (let row = -3; row <= 3; row++) {
        for (let col = -3; col <= 3; col++) {
          const val = symbolVal(col, row);
          const alpha = clamp(val / 8.0, 0.08, 0.72);
          ctx.shape(plotLayer, "rect", {
            x: toPx(col - 0.45),
            y: toPy(row + 0.45),
            width: 61,
            height: 30,
            rx: 5,
            fill: orderM >= 0 ? "var(--calc-sky-bg)" : "var(--calc-mint-bg)",
            "fill-opacity": alpha,
          });
        }
      }

      ctx.shape(plotLayer, "line", { x1: 72, y1: toPy(0), x2: 568, y2: toPy(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "line", { x1: toPx(0), y1: 52, x2: toPx(0), y2: 344, stroke: "var(--calc-line-strong)", "stroke-width": 1.5 });

      const pVal = symbolVal(x, xi);
      const elliptic = orderM >= 0 ? "Elliptic Growth" : "Smoothing Operator";
      lab.callout(ctx, plotLayer, 320, 66, `Symbol p(${fmt(x, 1)}, ${fmt(xi, 1)}) = ${fmt(pVal, 2)}  (${elliptic} S^${orderM})`, {
        bg: "var(--calc-sky-bg)",
        color: "var(--calc-sky-fg)",
        stroke: "var(--calc-ink-blue)",
        fontSize: 12.5,
      });

      lab.moveHandle(ptHandle, toPx(x), toPy(xi));

      ctx.status(`Order m = ${orderM}: symbol scales as ⟨ξ⟩^${orderM} (${orderM < 0 ? "gains regularity!" : "differentiates!"})`);
      lab.addReadout(ctx, [
        ["Phase (x, ξ)", `(${fmt(x, 1)}, ${fmt(xi, 1)})`],
        ["Symbol Order m", `S^${orderM}`],
        ["Amplitude p(x,ξ)", fmt(pVal, 3), "var(--calc-ink-blue)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "-2", label: "m=−2 (Smooth)" },
          { value: "0", label: "m=0 (Bounded)" },
          { value: "1", label: "m=1 (√−Δ)" },
          { value: "2", label: "m=2 (−Δ)" },
        ],
        String(orderM),
        (v) => { orderM = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 7.7: Carleson-Hunt Fourier Maximal Operator
  function mountCarlesonHunt(ctx) {
    const lab = K();
    const svg = ctx.svg("Carleson-Hunt maximal partial Fourier sum envelope bounding pointwise convergence", "0 0 640 400");
    ctx.stage.append(svg);

    let N = 11;
    let probeX = 0.8;

    const f = (x) => (Math.abs(x) < 1.3 ? 1.0 : -0.5);
    const toPx = (x) => 76 + ((x + Math.PI) / (2 * Math.PI)) * 488;
    const toPy = (y) => 222 - y * 92;

    function partialSum(x, maxK) {
      // Fourier series of step +1 on |x|<a, -0.5 elsewhere (a=1.3)
      const a = 1.3;
      const a0 = (2 * a * 1.0 + (2 * Math.PI - 2 * a) * (-0.5)) / (2 * Math.PI);
      let s = a0;
      for (let k = 1; k <= maxK; k++) {
        const ck = (3.0 / (k * Math.PI)) * Math.sin(k * a);
        s += ck * Math.cos(k * x);
      }
      return s;
    }

    function carlesonMax(x) {
      let best = 0;
      for (let k = 1; k <= 24; k++) {
        const val = Math.abs(partialSum(x, k));
        if (val > best) best = val;
      }
      return best;
    }

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const xHandle = ctx.handle(handleLayer, toPx(probeX), 342, {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag x across the signal" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((-Math.PI + safeDiv(px - 76, 488, 0.5) * 2 * Math.PI) * 20) / 20, -2.9, 2.9);
          if (next !== probeX) {
            probeX = next;
            ctx.sfx.tone(240 + (probeX + 3) * 35, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 296, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: 76, y1: toPy(0), x2: 564, y2: toPy(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.4 });

      const fPts = [];
      const sPts = [];
      const mPts = [];
      for (let i = 0; i <= 160; i++) {
        const xv = -Math.PI + (i / 160) * 2 * Math.PI;
        fPts.push([toPx(xv), toPy(f(xv))]);
        sPts.push([toPx(xv), clamp(toPy(partialSum(xv, N)), 48, 326)]);
        mPts.push([toPx(xv), clamp(toPy(carlesonMax(xv)), 48, 326)]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(mPts), fill: "none", stroke: "var(--calc-ink-violet)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(fPts), fill: "none", stroke: "var(--calc-line-strong)", "stroke-width": 2.2 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(sPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3.4 });

      ctx.shape(plotLayer, "line", { x1: toPx(probeX), y1: 52, x2: toPx(probeX), y2: 326, stroke: "var(--calc-ink-amber)", "stroke-width": 2 });
      ctx.shape(plotLayer, "line", { x1: 76, y1: 342, x2: 564, y2: 342, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      const snVal = partialSum(probeX, N);
      const starVal = carlesonMax(probeX);
      lab.callout(ctx, plotLayer, 320, 66, `N=${N}: S_N f(x) = ${fmt(snVal, 3)}  |  S*f(x) = ${fmt(starVal, 3)}`, {
        bg: "var(--calc-violet-bg)",
        color: "var(--calc-violet-fg)",
        stroke: "var(--calc-ink-violet)",
        fontSize: 12.5,
      });

      lab.moveHandle(xHandle, toPx(probeX), 342);

      ctx.status(`Carleson's bound ‖S*f‖₂ ≤ C‖f‖₂ proves S_N f(x) → f(x) almost everywhere for every L² signal!`, "good");
      lab.addReadout(ctx, [
        ["Probe x / Cutoff N", `x=${fmt(probeX, 2)}, N=${N}`],
        ["Partial Sum S_N f(x)", fmt(snVal, 3), "var(--calc-ink-teal)"],
        ["Maximal S*f(x)", fmt(starVal, 3), "var(--calc-ink-violet)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "3", label: "N=3" },
          { value: "11", label: "N=11" },
          { value: "23", label: "N=23" },
        ],
        String(N),
        (v) => { N = Number(v); ctx.sfx.chime(); render(); },
      ),
      ctx.btn("Jump x = 1.3", () => { probeX = 1.3; ctx.sfx.pop(); render(); }, { className: "calc-btn-amber" }),
    ]);

    render();
  }

  // 7.8: H-Principle & Nash-Kuiper Isometric Wrinkling
  function mountNashKuiper(ctx) {
    const lab = K();
    const svg = ctx.svg("Nash-Kuiper isometric corrugations shrinking a circle's radius while keeping exact arc length", "0 0 640 400");
    ctx.stage.append(svg);

    let radiusScale = 0.65; // shrink factor < 1
    let freqK = 12;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rHandle = ctx.handle(handleLayer, 320 + radiusScale * 135, 200, {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "r",
      pulse: true,
      attrs: { "aria-label": "Drag target circle radius compression" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 320) / 135) * 20) / 20, 0.45, 1.0);
          if (next !== radiusScale) {
            radiusScale = next;
            ctx.sfx.tone(240 + (1 - radiusScale) * 240, 0.05);
            render();
          }
        },
      },
    });

    function arcLengthForAmp(amp) {
      const M = 240;
      const dth = (Math.PI * 2) / M;
      let len = 0;
      let prev = null;
      for (let i = 0; i <= M; i++) {
        const th = i * dth;
        const rad = radiusScale + amp * Math.sin(freqK * th);
        const pt = [rad * Math.cos(th), rad * Math.sin(th)];
        if (prev) len += Math.hypot(pt[0] - prev[0], pt[1] - prev[1]);
        prev = pt;
      }
      return len;
    }

    function solveCorrugationAmp() {
      // Binary search amp so arcLength(amp) == 2*PI (exact length of unit circle!)
      const targetLen = Math.PI * 2;
      if (radiusScale >= 0.995) return 0;
      let lo = 0;
      let hi = 0.45;
      for (let it = 0; it < 22; it++) {
        const mid = 0.5 * (lo + hi);
        if (arcLengthForAmp(mid) < targetLen) lo = mid;
        else hi = mid;
      }
      return 0.5 * (lo + hi);
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 46, y: 36, width: 548, height: 324, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const cx = 320;
      const cy = 200;
      const pxR = 135;

      // Original unit circle (dashed)
      ctx.shape(layer, "circle", { cx, cy, r: pxR, fill: "none", stroke: "var(--calc-line-strong)", "stroke-width": 2, "stroke-dasharray": "6 5" });

      const amp = solveCorrugationAmp();
      const pts = [];
      const M = 260;
      for (let i = 0; i <= M; i++) {
        const th = (i / M) * Math.PI * 2;
        const rad = radiusScale + amp * Math.sin(freqK * th);
        pts.push([cx + rad * pxR * Math.cos(th), cy + rad * pxR * Math.sin(th)]);
      }
      ctx.shape(layer, "path", { d: lab.pathFromPoints(pts) + " Z", fill: "var(--calc-mint-bg)", "fill-opacity": 0.35, stroke: "var(--calc-ink-teal)", "stroke-width": 3.2 });

      const actualLen = arcLengthForAmp(amp);
      lab.callout(ctx, layer, 320, 62, `Radius = ${fmt(radiusScale, 2)}  ·  Waves k = ${freqK}  ·  Arc Length = ${fmt(actualLen, 3)} (= 2π!)`, {
        bg: "var(--calc-mint-bg)",
        color: "var(--calc-mint-fg)",
        stroke: "var(--calc-ink-teal)",
        fontSize: 12.5,
      });

      lab.moveHandle(rHandle, cx + radiusScale * pxR, cy);

      ctx.status(`C¹ Nash-Kuiper wrinkling fits a full 2π loop inside radius ${fmt(radiusScale, 2)} without stretching!`);
      lab.addReadout(ctx, [
        ["Shrunk Radius", fmt(radiusScale, 2), "var(--calc-ink-amber)"],
        ["Corrugations k", String(freqK)],
        ["Exact Arc Length", `${fmt(actualLen, 4)} (2π=${fmt(Math.PI * 2, 4)})`, "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "6", label: "6 Waves" },
          { value: "12", label: "12 Waves" },
          { value: "24", label: "24 Waves" },
        ],
        String(freqK),
        (v) => { freqK = Number(v); ctx.sfx.chime(); render(); },
      ),
      ctx.btn("Shrink r = 0.50", () => { radiusScale = 0.5; ctx.sfx.win(); render(); }, { className: "calc-btn-mint" }),
    ]);

    render();
  }

  S.registerUnit("calculus", "u7-phd-frontiers", [
    {
      id: "stochastic-ito-stratonovich",
      tier: "phd",
      icon: "🎲",
      title: "Itô vs Stratonovich Calculus",
      prompt: "Generate noisy Brownian paths on canvas and drag σ to spot the −½σ²t Itô drift gap!",
      speech: {
        en: "Run identical random shocks through Itô and Stratonovich equations to see quadratic variation create an extra drift!",
        fr: "Fais passer le même bruit brownien dans Itô et Stratonovich pour voir la variation quadratique décaler les courbes !",
        zh: "把同一条布朗运动随机噪声分别喂给伊藤积分和斯特拉托诺维奇积分，观察二次变差造成的漂移差！",
        yue: "將同一條布朗運動隨機噪聲分別輸入伊藤積分同 Stratonovich 積分，睇下二次變差造成嘅漂移差！",
      },
      biggerIdea: {
        summary: "Because Brownian motion has nonzero quadratic variation (dW_t)² = dt, left-endpoint Itô integration obeys Itô's Lemma with a −½σ²t correction, whereas midpoint Stratonovich obeys the classical chain rule.",
        formula: "dX = σX dW  ⇒  X_t = X₀ exp(σW_t − ½σ²t)",
        note: "Drag volatility σ higher and watch the gap widen quadratically!",
      },
      mount: (ctx) => mountStochasticItoStrat(K().wrapCtx(ctx)),
    },
    {
      id: "malliavin-pathwise-variation",
      tier: "phd",
      icon: "🌿",
      title: "Malliavin Pathwise Variation",
      prompt: "Shift a Brownian path along smooth direction h on canvas to measure Malliavin D_h F!",
      speech: {
        en: "Nudge an entire random path along a smooth Cameron-Martin ramp to differentiate across path space!",
        fr: "Décale toute une trajectoire brownienne selon une direction lisse de Cameron-Martin pour calculer sa dérivée de Malliavin !",
        zh: "沿光滑的卡梅伦-马丁方向整条平移布朗样本路径，在无穷维路径空间上求马利亚万导数！",
        yue: "沿平滑嘅 Cameron-Martin 方向成條平移布朗路徑，喺無窮維路徑空間求 Malliavin 導數！",
      },
      biggerIdea: {
        summary: "Even though Brownian paths are nowhere differentiable in time, functionals F(W) CAN be differentiated with respect to smooth Cameron-Martin shifts W + ε∫h—unlocking stochastic integration by parts!",
        formula: "D_h F(W) = d/dε F(W + ε ∫₀· h(s)ds) |_{ε=0}",
        note: "Try different random paths: D_h(∫ W_t dt) stays exactly 0.500!",
      },
      mount: (ctx) => mountMalliavinVariation(K().wrapCtx(ctx)),
    },
    {
      id: "gamma-convergence-phase",
      tier: "phd",
      icon: "🧱",
      title: "Γ-Convergence & Phase Walls",
      prompt: "Shrink transition width ε → 0 to watch smooth phase walls crystallize into sharp jumps!",
      speech: {
        en: "Shrink epsilon to watch smooth phase transitions snap into sharp interface walls with fixed surface tension!",
        fr: "Rétrécis epsilon pour voir la transition lisse cristalliser en frontière nette à tension de surface constante !",
        zh: "把过渡尺度 ε 缩小到极限，看平滑相变界面凝结成表面张力守恒的锐利跳变！",
        yue: "將過渡尺度 ε 縮到極限，睇下平滑相變界面凝結成表面張力守恆嘅銳利跳變！",
      },
      biggerIdea: {
        summary: "Modica-Mortola Γ-convergence shows that gradient energy ε|u'|² plus double-well potential W(u)/ε balances at optimal tanh walls whose total energy converges to perimeter / jump count!",
        formula: "F_ε(u) = ∫ (ε|u'|² + W(u)/ε) dx  →^Γ  c₀ · #J(u)",
        note: "Watch the dashed energy density curve spike into a thin wall at x = 0 as ε → 0.04!",
      },
      mount: (ctx) => mountGammaConvergence(K().wrapCtx(ctx)),
    },
    {
      id: "optimal-transport-kantorovich",
      tier: "phd",
      icon: "🚚",
      title: "Optimal Transport & Duality",
      prompt: "Drag supply weights μ₁ and toggle L¹ vs W₂ cost to match monotone couplings!",
      speech: {
        en: "Shift supply weights and see why non-crossing monotone couplings always minimize quadratic transport cost!",
        fr: "Déplace les masses sources et découvre pourquoi le couplage monotone sans croisement minimise le coût W2 !",
        zh: "拖动供给端质量分布，验证不交叉的单调传输耦合总是使最优传输代价最小！",
        yue: "拖動供給端質量分佈，驗證唔交叉嘅單調傳輸耦合總係令最優傳輸代價最細！",
      },
      biggerIdea: {
        summary: "Kantorovich relaxes Monge's map into joint plans π(x, y) and pairs minimization with maximizing dual price potentials φ(x) + ψ(y) ≤ c(x, y)—forming Wasserstein geometry!",
        formula: "inf_{π∈Π(μ,ν)} ∫ c(x,y) dπ = sup_{φ+ψ≤c} (∫ φ dμ + ∫ ψ dν)",
        note: "Notice how crossed couplings always cost strictly more under convex c(x, y)!",
      },
      mount: (ctx) => mountOptimalTransport(K().wrapCtx(ctx)),
    },
    {
      id: "fractional-laplacian-nonlocal",
      tier: "phd",
      icon: "🕸️",
      title: "Nonlocal Fractional (−Δ)ˢ",
      prompt: "Drag fractional order s ∈ [0.15, 1.0] to morph local diffusion into heavy-tailed Lévy jumps!",
      speech: {
        en: "Lower the fractional order s below 1 to turn tight Gaussian heat spread into long-range Lévy jump tails!",
        fr: "Abaisse l'ordre fractionnaire s sous 1 pour transformer la diffusion gaussienne en sauts de Lévy à longue portée !",
        zh: "把分数阶 s 调到1以下，看局域高斯热扩散瞬间长出长程列维跳跃的幂律重尾！",
        yue: "將分數階 s 調到1以下，睇下局域高斯熱擴散即刻生出長程 Lévy 跳躍嘅冪律重尾！",
      },
      biggerIdea: {
        summary: "Unlike local derivatives that depend only on an infinitesimal neighborhood, (−Δ)ˢ integrates differences across all of space with singular kernel |x−y|^{−(n+2s)}, driving anomalous super-diffusion.",
        formula: "(−Δ)ˢ u(x) = c_{n,s} p.v. ∫ (u(x) − u(y)) / |x − y|^{n+2s} dy",
        note: "At s = 0.5, the fundamental solution is the Cauchy distribution 1/(1 + x²)!",
      },
      mount: (ctx) => mountFractionalLaplacian(K().wrapCtx(ctx)),
    },
    {
      id: "pseudodiff-symbol-calculus",
      tier: "phd",
      icon: "🌌",
      title: "Pseudo-Differential Symbols",
      prompt: "Drag phase-space point (x, ξ) and order m to inspect microlocal symbol p(x,ξ) growth!",
      speech: {
        en: "Explore phase space (x, xi) and switch symbol order m between smoothing inverses and differential operators!",
        fr: "Explore l'espace des phases (x, xi) et fais varier l'ordre m entre lissage et opérateurs différentiels !",
        zh: "在相空间 (x, ξ) 中拖动探针并切换阶数 m，观察椭圆拟微分算子的微局域符号增长！",
        yue: "喺相空間 (x, ξ) 拖動探針並切換階數 m，觀察橢圓擬微分算子嘅微局域符號增長！",
      },
      biggerIdea: {
        summary: "Pseudo-differential operators generalize PDEs via Fourier multipliers p(x, ξ) depending smoothly on both position x and frequency ξ—allowing parametrices of order −m to invert elliptic operators!",
        formula: "(Op(p)u)(x) = (2π)⁻ⁿ ∫ e^{ix·ξ} p(x, ξ) û(ξ) dξ",
        note: "Try m = −2 (smoothing inverse of −Δ) vs m = +2!",
      },
      mount: (ctx) => mountPseudoDiffSymbols(K().wrapCtx(ctx)),
    },
    {
      id: "carleson-hunt-fourier",
      tier: "phd",
      icon: "📈",
      title: "Carleson-Hunt Maximal Sum",
      prompt: "Drag x across step & jump regions to test maximal Fourier envelope S*f(x) = sup_N |S_N f(x)|!",
      speech: {
        en: "Slide x across the jump and compare partial Fourier sums against the dashed Carleson maximal envelope!",
        fr: "Déplace x autour du saut et compare les sommes partielles à l'enveloppe maximale de Carleson !",
        zh: "沿信号拖动探针 x，对比部分傅里叶和与虚线标出的卡尔松极大算子包络 S*f(x)！",
        yue: "沿信號拖動探針 x，對比部分傅里葉和同虛線標出嘅 Carleson 極大算子包絡 S*f(x)！",
      },
      biggerIdea: {
        summary: "Carleson's 1966 theorem proved Lusin's conjecture by bounding the maximal Fourier partial sum operator S*f in L², showing Fourier series of ALL L² functions converge pointwise almost everywhere!",
        formula: "‖S* f‖_{L²} ≤ C ‖f‖_{L²}  ⇒  S_N f(x) → f(x) a.e.",
        note: "Raise N from 3 to 23 and watch S_N f tighten inside the S* envelope!",
      },
      mount: (ctx) => mountCarlesonHunt(K().wrapCtx(ctx)),
    },
    {
      id: "h-principle-nash-kuiper",
      tier: "phd",
      icon: "〰️",
      title: "Nash-Kuiper Wrinkling",
      prompt: "Shrink circle radius and add corrugation waves k to preserve exact 2π arc length in C¹!",
      speech: {
        en: "Compress the loop inside a smaller circle by adding isometric C1 wrinkles that keep total arc length unchanged!",
        fr: "Comprime la boucle dans un cercle plus petit grâce à des ondulations C1 qui conservent exactement la longueur !",
        zh: "把圆环压缩进更小的圆内，同时用 C¹ 褶皱波浪严格保持总弧长 2π 完全不变！",
        yue: "將圓環壓縮入更細嘅圓入面，同時用 C¹ 褶皺波浪嚴格保持總弧長 2π 完全不變！",
      },
      biggerIdea: {
        summary: "While C² isometric immersions are rigid, Nash and Kuiper proved C¹ immersions obey an h-principle: high-frequency corrugations absorb extra length so any short map can be wrinkled into an isometry!",
        formula: "Length(γ_k) = 2π  inside disc of radius r < 1",
        note: "Increase waves from 6 to 24 and watch the needed wrinkle amplitude shrink cleanly!",
      },
      mount: (ctx) => mountNashKuiper(K().wrapCtx(ctx)),
    },
  ]);
})();
