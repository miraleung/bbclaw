/* Unit 5 (Master's): Cantor Staircase, DCT/Fatou, Hölder, Laplace, Plancherel, Mollifiers, Sobolev & Variations (8 chapters). */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp, fmt, safeDiv } = C;

  function K() {
    return window.CalcLab;
  }

  // 5.1: Cantor Devil's Staircase & Measure Zero Sets
  function mountCantorStaircase(ctx) {
    const lab = K();
    const svg = ctx.svg("Cantor set middle-third removals and devil's staircase continuous singular function", "0 0 640 400");
    ctx.stage.append(svg);

    let level = 3; // 0..6
    let probeX = 0.38;

    const toPx = (x) => 78 + x * 484;
    const toPy = (y) => 274 - y * 196;

    function cantorSteps(k) {
      let intervals = [[0, 1, 0, 1]];
      for (let step = 0; step < k; step++) {
        const next = [];
        for (const [a, b, ya, yb] of intervals) {
          const m1 = a + (b - a) / 3;
          const m2 = a + (2 * (b - a)) / 3;
          const ym = 0.5 * (ya + yb);
          next.push([a, m1, ya, ym]);
          next.push([m2, b, ym, yb]);
        }
        intervals = next;
      }
      return intervals;
    }

    function evalCantor(x, k) {
      let lo = 0;
      let hi = 1;
      let yLo = 0;
      let yHi = 1;
      for (let step = 0; step < k; step++) {
        const m1 = lo + (hi - lo) / 3;
        const m2 = lo + (2 * (hi - lo)) / 3;
        const ym = 0.5 * (yLo + yHi);
        if (x < m1) {
          hi = m1;
          yHi = ym;
        } else if (x > m2) {
          lo = m2;
          yLo = ym;
        } else {
          return ym;
        }
      }
      const t = safeDiv(x - lo, hi - lo, 0.5);
      return yLo + t * (yHi - yLo);
    }

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const xHandle = ctx.handle(handleLayer, toPx(probeX), 336, {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag x across the Cantor staircase" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 78) / 484) * 50) / 50, 0, 1);
          if (next !== probeX) {
            probeX = next;
            ctx.sfx.tone(240 + evalCantor(probeX, level) * 260, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const activeIntervals = cantorSteps(level);
      const pts = [];
      for (let i = 0; i <= 240; i++) {
        const xv = i / 240;
        pts.push([toPx(xv), toPy(evalCantor(xv, level))]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3.2 });

      // Draw remaining Cantor intervals at bottom [y=302]
      ctx.shape(plotLayer, "rect", { x: 78, y: 298, width: 484, height: 14, rx: 4, fill: "var(--calc-panel-alt)", stroke: "var(--calc-line)" });
      for (const [a, b] of activeIntervals) {
        ctx.shape(plotLayer, "rect", {
          x: toPx(a),
          y: 298,
          width: Math.max(1.5, toPx(b) - toPx(a)),
          height: 14,
          fill: "var(--calc-ink-violet)",
        });
      }

      const cxVal = evalCantor(probeX, level);
      ctx.shape(plotLayer, "line", { x1: toPx(probeX), y1: 68, x2: toPx(probeX), y2: 312, stroke: "var(--calc-ink-amber)", "stroke-width": 1.8, "stroke-dasharray": "4 4" });
      ctx.shape(plotLayer, "circle", { cx: toPx(probeX), cy: toPy(cxVal), r: 6, fill: "var(--calc-ink-amber)" });
      ctx.shape(plotLayer, "line", { x1: 78, y1: 336, x2: 562, y2: 336, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      const remMeasure = Math.pow(2 / 3, level);
      const flatMeasure = 1 - remMeasure;
      lab.callout(ctx, plotLayer, 232, 68, `Step k=${level}: Flat Removed = ${fmt(flatMeasure * 100, 1)}%`, {
        bg: "var(--calc-violet-bg)",
        color: "var(--calc-violet-fg)",
        stroke: "var(--calc-ink-violet)",
        fontSize: 12.5,
      });

      lab.moveHandle(xHandle, toPx(probeX), 336);

      ctx.status(`Removed middle thirds eat ${fmt(flatMeasure * 100, 1)}% of [0,1], yet c(x) still climbs from 0 to 1!`);
      lab.addReadout(ctx, [
        ["Iteration k", `${level} (${Math.pow(2, level)} pieces)`],
        ["Cantor Set μ(Cₖ)", fmt(remMeasure, 4), "var(--calc-ink-violet)"],
        ["Staircase c(x)", fmt(cxVal, 3), "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "k=1" },
          { value: "2", label: "k=2" },
          { value: "3", label: "k=3" },
          { value: "5", label: "k=5" },
          { value: "6", label: "k=6" },
        ],
        String(level),
        (v) => { level = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 5.2: Dominated Convergence Theorem vs Fatou Counterexamples
  function mountDctVsFatou(ctx) {
    const lab = K();
    const svg = ctx.svg("Comparing Fatou escaping spike counterexample against Dominated Convergence bell", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "fatou"; // fatou | sliding | dct
    let n = 3;

    const toPx = (x) => 76 + (x / 6.0) * 488;
    const toPy = (y) => 318 - (y / 2.4) * 232;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const nHandle = ctx.handle(handleLayer, 76 + ((n - 1) / 11) * 488, 348, {
      color: "var(--calc-ink-amber)",
      r: 12,
      hitR: 24,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag sequence index n from 1 to 12" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 76) / 488) * 11) + 1, 1, 12);
          if (next !== n) {
            n = next;
            ctx.sfx.tone(240 + n * 20, 0.05);
            render();
          }
        },
      },
    });

    function fnEval(x, k) {
      if (mode === "fatou") {
        // f_k(x) = k * 1_{[0, 1/k]} -> area always 1, pointwise limit 0 for x>0!
        return x >= 0 && x <= 1.2 / k ? 0.85 * k : 0;
      }
      if (mode === "sliding") {
        // Escaping unit triangle sliding right: center at 0.45 * k, width 1.0, height 2.0
        const c = 0.42 * k;
        const d = Math.abs(x - c);
        return d < 0.6 ? 1.8 * (1 - d / 0.6) : 0;
      }
      // DCT: g(x) = 2 * exp(-0.4 * x), f_n(x) = g(x) * (1 - exp(-0.5*n*x^2)) -> 0 at 0 or g(x)*exp(-x/n)
      // Better: f_n(x) = (2 * exp(-0.55 * x)) * (1 / (1 + 0.5 * n * x)) -> dominated by 2 exp(-0.55 x), converges to 0!
      return 2.0 * Math.exp(-0.55 * x) * (1 / (1 + 0.45 * k * x));
    }

    function dominator(x) {
      return 2.0 * Math.exp(-0.55 * x);
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 296, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      if (mode === "dct") {
        const domPts = [[toPx(0), toPy(0)]];
        for (let i = 0; i <= 100; i++) {
          const xv = (i / 100) * 6.0;
          domPts.push([toPx(xv), toPy(dominator(xv))]);
        }
        domPts.push([toPx(6), toPy(0)]);
        ctx.shape(plotLayer, "polygon", { points: domPts.map((p) => p.join(",")).join(" "), fill: "var(--calc-amber-bg)", "fill-opacity": 0.35 });
        ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(domPts.slice(1, -1)), fill: "none", stroke: "var(--calc-ink-amber)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      }

      const areaPts = [[toPx(0), toPy(0)]];
      let intVal = 0;
      const samples = 200;
      const dx = 6.0 / samples;
      for (let i = 0; i <= samples; i++) {
        const xv = i * dx;
        const yv = fnEval(xv, n);
        if (i < samples) intVal += fnEval(xv + 0.5 * dx, n) * dx;
        areaPts.push([toPx(xv), clamp(toPy(yv), 50, 318)]);
      }
      areaPts.push([toPx(6), toPy(0)]);
      ctx.shape(plotLayer, "polygon", {
        points: areaPts.map((p) => p.join(",")).join(" "),
        fill: mode === "dct" ? "var(--calc-mint-bg)" : "var(--calc-sky-bg)",
        "fill-opacity": 0.8,
      });
      ctx.shape(plotLayer, "path", {
        d: lab.pathFromPoints(areaPts.slice(1, -1)),
        fill: "none",
        stroke: mode === "dct" ? "var(--calc-ink-teal)" : "var(--calc-ink-blue)",
        "stroke-width": 3.5,
      });
      ctx.shape(plotLayer, "line", { x1: 76, y1: toPy(0), x2: 564, y2: toPy(0), stroke: "var(--calc-ink)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "line", { x1: 76, y1: 348, x2: 564, y2: 348, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      const intLim = 0;
      lab.callout(ctx, plotLayer, 354, 68, mode === "dct" ? `Dominated! ∫ f_${n} = ${fmt(intVal, 2)} → ∫ lim = 0` : `Mass Escapes! ∫ f_${n} = ${fmt(intVal, 2)} > ∫ lim = 0`, {
        bg: mode === "dct" ? "var(--calc-mint-bg)" : "var(--calc-rose-bg)",
        color: mode === "dct" ? "var(--calc-mint-fg)" : "var(--calc-rose-fg)",
        stroke: mode === "dct" ? "var(--calc-ink-teal)" : "var(--calc-ink-crimson)",
        fontSize: 12.5,
      });

      lab.moveHandle(nHandle, 76 + ((n - 1) / 11) * 488, 348);

      ctx.status(
        mode === "dct"
          ? `Dominated by integrable g(x): ∫ fₙ = ${fmt(intVal, 3)} safely tracks limit 0!`
          : `Fatou gap! Pointwise fₙ → 0 everywhere, yet area ${fmt(intVal, 2)} escapes without a ceiling!`,
        mode === "dct" ? "good" : "warn",
      );
      lab.addReadout(ctx, [
        ["Index n", `${n} / 12`],
        ["∫ fₙ(x) dx", fmt(intVal, 3), "var(--calc-ink-blue)"],
        ["∫ (lim fₙ) dx", fmt(intLim, 3), "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "fatou", label: "Tall Spike (Fatou)" },
          { value: "sliding", label: "Runaway Bump" },
          { value: "dct", label: "Dominated Bell (DCT)" },
        ],
        mode,
        (v) => { mode = v; ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 5.3: L^p Duality & Hölder's Inequality
  function mountLpDualityHolder(ctx) {
    const lab = K();
    const svg = ctx.svg("Holder's inequality comparing L1 product integral against Lp and Lq norms", "0 0 640 400");
    ctx.stage.append(svg);

    let p = 2.0;
    let peak = 1.6;

    const toPx = (x) => 76 + (x / 4.0) * 488;
    const toPy = (y) => 318 - (y / 3.2) * 230;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pHandle = ctx.handle(handleLayer, 76 + ((p - 1.2) / 6.8) * 488, 348, {
      color: "var(--calc-ink-violet)",
      r: 12,
      hitR: 24,
      label: "p",
      pulse: true,
      attrs: { "aria-label": "Drag Lebesgue exponent p" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((1.2 + safeDiv(px - 76, 488, 0.5) * 6.8) * 10) / 10, 1.2, 8.0);
          if (next !== p) {
            p = next;
            ctx.sfx.tone(240 + p * 35, 0.05);
            render();
          }
        },
      },
    });

    const fFn = (x) => 0.45 + peak * Math.exp(-1.2 * Math.pow(x - 1.3, 2));
    const gFn = (x) => 0.4 + 1.4 * Math.exp(-1.1 * Math.pow(x - 2.6, 2));

    function render() {
      plotLayer.replaceChildren();
      const q = safeDiv(p, p - 1, 10);

      const N = 160;
      const dx = 4.0 / N;
      let intFG = 0;
      let intFp = 0;
      let intGq = 0;
      for (let i = 0; i < N; i++) {
        const xm = (i + 0.5) * dx;
        const fv = fFn(xm);
        const gv = gFn(xm);
        intFG += fv * gv * dx;
        intFp += Math.pow(fv, p) * dx;
        intGq += Math.pow(gv, q) * dx;
      }
      const normFp = Math.pow(intFp, 1 / p);
      const normGq = Math.pow(intGq, 1 / q);
      const rhs = normFp * normGq;

      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 296, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const fPts = [];
      const gPts = [];
      const prodPoly = [[toPx(0), toPy(0)]];
      for (let i = 0; i <= 100; i++) {
        const xv = (i / 100) * 4.0;
        const fv = fFn(xv);
        const gv = gFn(xv);
        fPts.push([toPx(xv), clamp(toPy(fv), 50, 318)]);
        gPts.push([toPx(xv), clamp(toPy(gv), 50, 318)]);
        prodPoly.push([toPx(xv), clamp(toPy(fv * gv), 50, 318)]);
      }
      prodPoly.push([toPx(4), toPy(0)]);

      ctx.shape(plotLayer, "polygon", { points: prodPoly.map((pt) => pt.join(",")).join(" "), fill: "var(--calc-violet-bg)", "fill-opacity": 0.72 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(fPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(gPts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "line", { x1: 76, y1: toPy(0), x2: 564, y2: toPy(0), stroke: "var(--calc-ink)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "line", { x1: 76, y1: 348, x2: 564, y2: 348, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      lab.callout(ctx, plotLayer, 320, 66, `‖fg‖₁ = ${fmt(intFG, 3)} ≤ ‖f‖_${fmt(p, 1)}·‖g‖_${fmt(q, 2)} = ${fmt(rhs, 3)}`, {
        bg: "var(--calc-mint-bg)",
        color: "var(--calc-mint-fg)",
        stroke: "var(--calc-ink-teal)",
        fontSize: 12.5,
      });

      lab.moveHandle(pHandle, 76 + ((p - 1.2) / 6.8) * 488, 348);

      ctx.status(`Conjugate exponents (p=${fmt(p, 1)}, q=${fmt(q, 2)}) satisfy 1/p + 1/q = 1 & Hölder's bound!`, "good");
      lab.addReadout(ctx, [
        ["Conjugate (p, q)", `(${fmt(p, 1)}, ${fmt(q, 2)})`, "var(--calc-ink-violet)"],
        ["Product ‖fg‖₁", fmt(intFG, 3), "var(--calc-ink-blue)"],
        ["Bound ‖f‖ₚ ‖g‖_q", fmt(rhs, 3), "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("Cauchy-Schwarz (p=2)", () => { p = 2.0; ctx.sfx.win(); render(); }, { className: "calc-btn-violet" }),
      ctx.btn("Match Peaks", () => { peak = peak === 1.6 ? 0.9 : 1.6; ctx.sfx.chime(); render(); }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 5.4: Laplace & Steepest-Descent Asymptotics
  function mountLaplaceAsymptotics(ctx) {
    const lab = K();
    const svg = ctx.svg("Laplace method Gaussian approximation around minimum of phi(x) as lambda grows", "0 0 640 400");
    ctx.stage.append(svg);

    let lambda = 4.0;
    let x0 = 0.0;

    // phi(x) = 0.5*(x-x0)^2 + 0.08*(x-x0)^4 -> phi(x0)=0, phi''(x0)=1
    const phi = (x) => 0.5 * Math.pow(x - x0, 2) + 0.08 * Math.pow(x - x0, 4);
    const integrand = (x) => Math.exp(-lambda * phi(x));
    const gaussApprox = (x) => Math.exp(-0.5 * lambda * Math.pow(x - x0, 2));

    const toPx = (x) => 320 + x * 88; // [-2.6, 2.6]
    const toPy = (y) => 320 - y * 224;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const lamHandle = ctx.handle(handleLayer, 88 + ((lambda - 1) / 19) * 464, 348, {
      color: "var(--calc-ink-amber)",
      r: 12,
      hitR: 24,
      label: "λ",
      pulse: true,
      attrs: { "aria-label": "Drag asymptotic parameter lambda" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((1 + safeDiv(px - 88, 464, 0.5) * 19) * 2) / 2, 1.0, 20.0);
          if (next !== lambda) {
            lambda = next;
            ctx.sfx.tone(240 + lambda * 14, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 296, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const exactPts = [];
      const lapPts = [];
      let exactInt = 0;
      const N = 180;
      const dx = 5.2 / N;
      for (let i = 0; i <= N; i++) {
        const xv = -2.6 + i * dx;
        const ev = integrand(xv);
        if (i < N) exactInt += integrand(xv + 0.5 * dx) * dx;
        exactPts.push([toPx(xv), toPy(ev)]);
        lapPts.push([toPx(xv), toPy(gaussApprox(xv))]);
      }

      const asympInt = Math.sqrt((2 * Math.PI) / lambda);
      const relErr = safeDiv(Math.abs(exactInt - asympInt), exactInt, 0) * 100;

      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(exactPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(lapPts), fill: "none", stroke: "var(--calc-ink-amber)", "stroke-width": 2.8, "stroke-dasharray": "6 4" });
      ctx.shape(plotLayer, "line", { x1: 76, y1: toPy(0), x2: 564, y2: toPy(0), stroke: "var(--calc-ink)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "line", { x1: 88, y1: 348, x2: 552, y2: 348, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      lab.callout(ctx, plotLayer, 320, 66, `λ = ${fmt(lambda, 1)}: Exact = ${fmt(exactInt, 3)} vs Laplace = ${fmt(asympInt, 3)}`, {
        bg: relErr < 5 ? "var(--calc-mint-bg)" : "var(--calc-sky-bg)",
        color: relErr < 5 ? "var(--calc-mint-fg)" : "var(--calc-sky-fg)",
        stroke: relErr < 5 ? "var(--calc-ink-teal)" : "var(--calc-ink-blue)",
        fontSize: 12.5,
      });

      lab.moveHandle(lamHandle, 88 + ((lambda - 1) / 19) * 464, 348);

      ctx.status(`As λ grows to ${fmt(lambda, 1)}, only the Gaussian tip near x₀ dominates (error ${fmt(relErr, 1)}%)!`);
      lab.addReadout(ctx, [
        ["Parameter λ", fmt(lambda, 1), "var(--calc-ink-amber)"],
        ["Exact ∫ e^{−λφ(x)}dx", fmt(exactInt, 4), "var(--calc-ink-teal)"],
        ["Laplace √(2π/λφ'')", fmt(asympInt, 4), "var(--calc-ink-blue)"],
        ["Rel. Error", `${fmt(relErr, 2)}%`, relErr < 5 ? "var(--calc-ink-green)" : "var(--calc-ink-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "λ = 2" },
          { value: "6", label: "λ = 6" },
          { value: "12", label: "λ = 12" },
          { value: "20", label: "λ = 20" },
        ],
        String(lambda),
        (v) => { lambda = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 5.5: Fourier Transform & Plancherel Energy Conservation
  function mountFourierPlancherel(ctx) {
    const lab = K();
    const svg = ctx.svg("Fourier transform duality preserving L2 energy between space and frequency", "0 0 640 400");
    ctx.stage.append(svg);

    let sigma = 0.85;
    let pulse = "gauss"; // gauss | box

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    // Drag sigma on left panel [32..306]
    const toLx = (x) => 169 + x * 42;
    const toRx = (xi) => 471 + xi * 34;
    const toY = (v) => 310 - clamp(v, 0, 2.2) * 86;

    const sigHandle = ctx.handle(handleLayer, toLx(sigma), 336, {
      color: "var(--calc-ink-teal)",
      r: 12,
      hitR: 24,
      label: "σ",
      pulse: true,
      attrs: { "aria-label": "Drag pulse width sigma" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 169) / 42) * 10) / 10, 0.35, 2.2);
          if (next !== sigma) {
            sigma = next;
            ctx.sfx.tone(260 + (2.4 - sigma) * 90, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 32, y: 38, width: 274, height: 318, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "rect", { x: 334, y: 38, width: 274, height: 318, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      ctx.shape(plotLayer, "text", { x: 169, y: 60, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--calc-ink-teal)" }, "Space Signal f(x)");
      ctx.shape(plotLayer, "text", { x: 471, y: 60, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--calc-ink-blue)" }, "Spectrum |f̂(ξ)|");

      const fPts = [];
      const hPts = [];
      for (let i = 0; i <= 120; i++) {
        const xv = -2.8 + (i / 120) * 5.6;
        const fv = pulse === "gauss"
          ? Math.pow(Math.PI * sigma * sigma, -0.25) * Math.exp(-(xv * xv) / (2 * sigma * sigma))
          : Math.abs(xv) <= sigma ? 1 / Math.sqrt(2 * sigma) : 0;
        fPts.push([toLx(xv), toY(fv)]);

        const xiv = -3.4 + (i / 120) * 6.8;
        const hv = pulse === "gauss"
          ? Math.pow(4 * Math.PI * sigma * sigma, 0.25) * Math.exp(-2 * Math.PI * Math.PI * sigma * sigma * xiv * xiv)
          : Math.abs(xiv) < 1e-4 ? Math.sqrt(2 * sigma) : Math.sqrt(2 * sigma) * Math.abs(Math.sin(2 * Math.PI * sigma * xiv) / (2 * Math.PI * sigma * xiv));
        hPts.push([toRx(xiv), toY(hv)]);
      }

      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(fPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(hPts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "line", { x1: 50, y1: toY(0), x2: 288, y2: toY(0), stroke: "var(--calc-ink)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: 352, y1: toY(0), x2: 590, y2: toY(0), stroke: "var(--calc-ink)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: toLx(0.35), y1: 336, x2: toLx(2.2), y2: 336, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      lab.callout(ctx, plotLayer, 169, 86, `‖f‖₂² = 1.000`, { bg: "var(--calc-mint-bg)", color: "var(--calc-mint-fg)", stroke: "var(--calc-ink-teal)", fontSize: 12 });
      lab.callout(ctx, plotLayer, 471, 86, `‖f̂‖₂² = 1.000`, { bg: "var(--calc-sky-bg)", color: "var(--calc-sky-fg)", stroke: "var(--calc-ink-blue)", fontSize: 12 });

      lab.moveHandle(sigHandle, toLx(sigma), 336);

      ctx.status(`Squeeze x-width σ = ${fmt(sigma, 2)} narrower → spectrum spreads wider, yet L² energy stays 1.000!`, "good");
      lab.addReadout(ctx, [
        ["Pulse Width σ", fmt(sigma, 2), "var(--calc-ink-teal)"],
        ["Freq Spread Δξ", fmt(1 / (2 * Math.PI * sigma), 3), "var(--calc-ink-blue)"],
        ["Plancherel Energy", "‖f‖₂² = ‖f̂‖₂² = 1.000", "var(--calc-ink-green)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "gauss", label: "Gaussian Pulse" },
          { value: "box", label: "Box ↔ Sinc" },
        ],
        pulse,
        (v) => { pulse = v; ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 5.6: Convolution Smoothing Mollifiers
  function mountConvolutionMollifiers(ctx) {
    const lab = K();
    const svg = ctx.svg("Convolution with smooth Gaussian mollifier turning jumps and kinks into C-infinity curves", "0 0 640 400");
    ctx.stage.append(svg);

    let shapeKey = "step"; // step | saw
    let eps = 0.35;

    const fRaw = (x) => {
      if (shapeKey === "step") return Math.abs(x) < 1.1 ? 2.2 : 0.4;
      return Math.max(0.4, 2.4 - 1.3 * Math.abs(x));
    };

    function mollified(x, e) {
      if (e <= 0.03) return fRaw(x);
      // Convolve with normalized Gaussian bump of std e over [-3e, 3e]
      const M = 40;
      const span = 3.0 * e;
      const dy = (2 * span) / M;
      let num = 0;
      let den = 0;
      for (let i = 0; i <= M; i++) {
        const y = -span + i * dy;
        const w = Math.exp(-(y * y) / (2 * e * e));
        num += fRaw(x - y) * w;
        den += w;
      }
      return safeDiv(num, den, fRaw(x));
    }

    const toPx = (x) => 320 + x * 88;
    const toPy = (y) => 322 - y * 94;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const epsHandle = ctx.handle(handleLayer, 88 + ((eps - 0.02) / 0.88) * 464, 348, {
      color: "var(--calc-ink-amber)",
      r: 12,
      hitR: 24,
      label: "ε",
      pulse: true,
      attrs: { "aria-label": "Drag mollifier smoothing radius epsilon" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((0.02 + safeDiv(px - 88, 464, 0.5) * 0.88) * 50) / 50, 0.02, 0.9);
          if (next !== eps) {
            eps = next;
            ctx.sfx.tone(260 + eps * 240, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 296, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const rawPts = [];
      const smPts = [];
      let l1Diff = 0;
      const N = 140;
      const dx = 5.2 / N;
      for (let i = 0; i <= N; i++) {
        const xv = -2.6 + i * dx;
        const rv = fRaw(xv);
        const sv = mollified(xv, eps);
        if (i < N) l1Diff += Math.abs(rv - sv) * dx;
        rawPts.push([toPx(xv), toPy(rv)]);
        smPts.push([toPx(xv), toPy(sv)]);
      }

      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(rawPts), fill: "none", stroke: "var(--calc-line-strong)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(smPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4 });
      ctx.shape(plotLayer, "line", { x1: 88, y1: 348, x2: 552, y2: 348, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      lab.callout(ctx, plotLayer, 320, 68, `Mollifier Radius ε = ${fmt(eps, 2)}  ·  ‖f * η_ε − f‖₁ = ${fmt(l1Diff, 3)}`, {
        bg: "var(--calc-mint-bg)",
        color: "var(--calc-mint-fg)",
        stroke: "var(--calc-ink-teal)",
        fontSize: 12.5,
      });

      lab.moveHandle(epsHandle, 88 + ((eps - 0.02) / 0.88) * 464, 348);

      ctx.status(`Blurring with smooth bump η_ε melts corners into C^∞ while converging back as ε → 0!`);
      lab.addReadout(ctx, [
        ["Mollifier Radius ε", fmt(eps, 2), "var(--calc-ink-amber)"],
        ["Regularity", eps > 0.03 ? "C^∞ Smooth!" : "Raw Corners", "var(--calc-ink-teal)"],
        ["L¹ Distance ‖f*η_ε−f‖₁", fmt(l1Diff, 4)],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "step", label: "Box Jump" },
          { value: "saw", label: "Tent Kink" },
        ],
        shapeKey,
        (v) => { shapeKey = v; ctx.sfx.pop(); render(); },
      ),
      ctx.btn("Sharp ε = 0.04", () => { eps = 0.04; ctx.sfx.win(); render(); }, { className: "calc-btn-mint" }),
    ]);

    render();
  }

  // 5.7: Sobolev Weak Derivatives
  function mountSobolevWeak(ctx) {
    const lab = K();
    const svg = ctx.svg("Sobolev weak derivative testing integration by parts against smooth bump function phi", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "tent"; // tent (H^1!) | jump (not H^1!)
    let phiCenter = 0.0;

    const u = (x) => (mode === "tent" ? Math.max(0, 1.5 - Math.abs(x)) : (x >= 0 ? 1.4 : 0.2));
    const vWeak = (x) => (mode === "tent" ? (Math.abs(x) > 1.5 ? 0 : x < 0 ? 1 : -1) : 0);
    const phi = (x) => {
      const z = (x - phiCenter) / 0.9;
      return Math.abs(z) < 1 ? Math.exp(-1 / Math.max(0.02, 1 - z * z)) * 2.5 : 0;
    };
    const dPhi = (x) => {
      const h = 1e-3;
      return (phi(x + h) - phi(x - h)) / (2 * h);
    };

    const toPx = (x) => 320 + x * 88;
    const toPy = (y) => 226 - y * 68;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cHandle = ctx.handle(handleLayer, toPx(phiCenter), 338, {
      color: "var(--calc-ink-violet)",
      r: 13,
      hitR: 25,
      label: "φ",
      pulse: true,
      attrs: { "aria-label": "Drag test bump function phi center" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 320) / 88) * 10) / 10, -1.6, 1.6);
          if (next !== phiCenter) {
            phiCenter = next;
            ctx.sfx.tone(260 + (phiCenter + 1.6) * 60, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: 72, y1: toPy(0), x2: 568, y2: toPy(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.6 });

      const uPts = [];
      const phiPts = [];
      let lhs = 0;
      let rhs = 0;
      const N = 220;
      const dx = 5.2 / N;
      for (let i = 0; i <= N; i++) {
        const xv = -2.6 + i * dx;
        uPts.push([toPx(xv), clamp(toPy(u(xv)), 52, 332)]);
        phiPts.push([toPx(xv), clamp(toPy(phi(xv)), 52, 332)]);
        if (i < N) {
          const xm = xv + 0.5 * dx;
          lhs += -u(xm) * dPhi(xm) * dx;
          rhs += vWeak(xm) * phi(xm) * dx;
        }
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(uPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(phiPts), fill: "none", stroke: "var(--calc-ink-violet)", "stroke-width": 3, "stroke-dasharray": "6 4" });

      const match = Math.abs(lhs - rhs) < 0.08;
      lab.callout(ctx, plotLayer, 320, 68, mode === "tent" ? `−∫ u φ' = ${fmt(lhs, 3)} = ∫ v φ = ${fmt(rhs, 3)} (H¹ ✓)` : `Jump fails H¹! −∫ u φ' = ${fmt(lhs, 3)} ≠ 0 (Dirac δ!)`, {
        bg: match ? "var(--calc-mint-bg)" : "var(--calc-rose-bg)",
        color: match ? "var(--calc-mint-fg)" : "var(--calc-rose-fg)",
        stroke: match ? "var(--calc-ink-teal)" : "var(--calc-ink-crimson)",
        fontSize: 12.5,
      });

      lab.moveHandle(cHandle, toPx(phiCenter), 338);

      ctx.status(
        mode === "tent"
          ? `Tent kink still belongs to Sobolev space H¹ because −∫ uφ' = ∫ vφ for every smooth φ!`
          : `Jump cliff needs a Dirac δ spike, so it is NOT in H¹(ℝ)!`,
        mode === "tent" ? "good" : "warn",
      );
      lab.addReadout(ctx, [
        ["−∫ u(x) φ'(x) dx", fmt(lhs, 3), "var(--calc-ink-violet)"],
        ["∫ v_weak(x) φ(x) dx", mode === "tent" ? fmt(rhs, 3) : "No L² weak deriv", "var(--calc-ink-teal)"],
        ["Sobolev Space", mode === "tent" ? "u ∈ H¹(ℝ) ✓" : "u ∉ H¹(ℝ) ✗"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "tent", label: "Tent Kink (∈ H¹)" },
          { value: "jump", label: "Step Jump (∉ H¹)" },
        ],
        mode,
        (v) => { mode = v; ctx.sfx.pop(); render(); },
      ),
      ctx.btn("Center φ at 0", () => { phiCenter = 0; ctx.sfx.chime(); render(); }, { className: "calc-btn-violet" }),
    ]);

    render();
  }

  // 5.8: Euler-Lagrange Variational Path (Preserved ID euler-lagrange-path)
  function mountEulerLagrange(ctx) {
    const lab = K();
    const svg = ctx.svg("Variational calculus brachistochrone curve minimizing gravity descent time", "0 0 640 400");
    ctx.stage.append(svg);

    let xm = 1.6;
    let ym = 1.2;

    const toPx = (x) => 92 + x * 116;
    const toPy = (y) => 332 - y * 86;

    const g = 9.8;
    function pathPoints(mx, my) {
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const s = i / 40;
        const x = (1 - s) ** 2 * 0 + 2 * (1 - s) * s * mx + s ** 2 * 4.0;
        const y = (1 - s) ** 2 * 3.0 + 2 * (1 - s) * s * my + s ** 2 * 0.0;
        pts.push([x, clamp(y, 0.0, 3.0)]);
      }
      return pts;
    }

    function descentTime(pts) {
      let totalT = 0;
      for (let i = 0; i < pts.length - 1; i++) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[i + 1];
        const ds = Math.hypot(x2 - x1, y2 - y1);
        const drop1 = Math.max(0.01, 3.0 - y1);
        const drop2 = Math.max(0.01, 3.0 - y2);
        const vAvg = 0.5 * (Math.sqrt(2 * g * drop1) + Math.sqrt(2 * g * drop2));
        totalT += ds / Math.max(0.25, vAvg);
      }
      return totalT;
    }

    const straightPts = pathPoints(2.0, 1.5);
    const straightTime = descentTime(straightPts);
    const cycloPts = pathPoints(1.15, 0.45);
    const cycloTime = descentTime(cycloPts);

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const midHandle = ctx.handle(handleLayer, toPx(xm), toPy(ym), {
      color: "var(--calc-ink-amber)",
      r: 14,
      hitR: 25,
      label: "✦",
      pulse: true,
      attrs: { "aria-label": "Drag path bend handle to minimize descent time" },
      onDrag: {
        onMove: (px, py) => {
          xm = clamp(Math.round(((px - 92) / 116) * 20) / 20, 0.6, 3.2);
          ym = clamp(Math.round(((332 - py) / 86) * 20) / 20, 0.25, 2.6);
          const T = descentTime(pathPoints(xm, ym));
          ctx.sfx.tone(520 - T * 180, 0.05);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 66, y: 46, width: 508, height: 296, rx: 14, fill: "var(--calc-panel)", stroke: "var(--calc-line)" });

      ctx.shape(plotLayer, "line", { x1: toPx(0), y1: toPy(3), x2: toPx(4), y2: toPy(0), stroke: "var(--calc-line-strong)", "stroke-width": 2.5, "stroke-dasharray": "6 5" });
      ctx.shape(plotLayer, "path", {
        d: lab.pathFromPoints(cycloPts.map(([x, y]) => [toPx(x), toPy(y)])),
        fill: "none",
        stroke: "var(--calc-ink-teal)",
        "stroke-width": 2.5,
        "stroke-dasharray": "4 4",
        opacity: 0.72,
      });

      const curPts = pathPoints(xm, ym);
      const curT = descentTime(curPts);
      const beatStraight = curT < straightTime - 0.02;

      ctx.shape(plotLayer, "path", {
        d: lab.pathFromPoints(curPts.map(([x, y]) => [toPx(x), toPy(y)])),
        fill: "none",
        stroke: beatStraight ? "var(--calc-ink-teal)" : "var(--calc-ink-crimson)",
        "stroke-width": 5,
        "stroke-linecap": "round",
      });

      ctx.shape(plotLayer, "circle", { cx: toPx(0), cy: toPy(3), r: 7, fill: "var(--calc-ink-blue)" });
      ctx.shape(plotLayer, "circle", { cx: toPx(4), cy: toPy(0), r: 7, fill: "var(--calc-ink-green)" });

      lab.moveHandle(midHandle, toPx(xm), toPy(ym));

      ctx.status(
        beatStraight
          ? `⚡ Steep early dip wins! Curve beats line (${fmt(curT, 2)}s < ${fmt(straightTime, 2)}s)!`
          : `Drag gold bend down-left — steep drop beats straight!`,
        beatStraight ? "good" : "",
      );
      lab.addReadout(ctx, [
        ["Your Path Time", `${fmt(curT, 3)} s`, beatStraight ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)"],
        ["Straight Line", `${fmt(straightTime, 3)} s`],
        ["Cycloid Target", `${fmt(cycloTime, 3)} s`, "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("Straight Line", () => { xm = 2.0; ym = 1.5; ctx.sfx.pop(); render(); }, { className: "calc-btn-sky" }),
      ctx.btn("⚡ Cycloid Curve", () => { xm = 1.15; ym = 0.45; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  S.registerUnit("calculus", "u5-ms-real-functional", [
    {
      id: "cantor-staircase-measure",
      tier: "ms",
      icon: "📶",
      title: "Cantor Staircase & Measure 0",
      prompt: "Step middle-third removals k = 1..6 and drag x — watch flat plateaus eat measure 1!",
      speech: {
        en: "Remove middle thirds over and over to build a continuous staircase whose slope is zero almost everywhere!",
        fr: "Retire les tiers centraux pour bâtir l'escalier du diable, continu mais de dérivée nulle presque partout !",
        zh: "不断挖去三分之一中段，构造出几乎处处导数为零却依然连续爬升的康托尔魔鬼阶梯！",
        yue: "不斷挖走三分之一中段，砌出幾乎處處導數為零但依然連續攀升嘅康托爾魔鬼樓梯！",
      },
      biggerIdea: {
        summary: "Removing lengths 1/3 + 2/9 + 4/27 + … = 1 leaves an uncountable Cantor dust of Lebesgue measure zero, yet the Cantor function climbs continuously from 0 to 1 entirely on that dust!",
        formula: "μ(Cantor) = 0,   c'(x) = 0 a.e.,   c(1) − c(0) = 1",
        note: "This famous counterexample shows why absolute continuity is needed for ∫ c'(x)dx = c(1)−c(0)!",
      },
      mount: (ctx) => mountCantorStaircase(K().wrapCtx(ctx)),
    },
    {
      id: "dct-vs-fatou",
      tier: "ms",
      icon: "⚖️",
      title: "DCT vs Fatou Counterexamples",
      prompt: "Step n on an escaping unit-area spike vs a dominated bell to test ∫ lim fₙ vs lim ∫ fₙ!",
      speech: {
        en: "Watch mass escape through tall spikes or runaway bumps unless an integrable ceiling holds it down!",
        fr: "Observe la masse s'échapper par un pic ou une bosse glissante tant qu'aucun chapeau intégrable ne la domine !",
        zh: "拖动序列步数 n，对比失去控制的尖峰逃逸和被可积包络线压住的控制收敛定理！",
        yue: "拖動序列步數 n，對比失控尖峰逃逸同被可積包絡線壓住嘅控制收斂定理！",
      },
      biggerIdea: {
        summary: "Without a single integrable ceiling |fₙ(x)| ≤ g(x), mass can concentrate into a needle or run away to infinity so lim ∫ fₙ > ∫ lim fₙ. Fatou's Lemma still guarantees ≤ holds!",
        formula: "∫ lim inf fₙ dμ ≤ lim inf ∫ fₙ dμ   (DCT needs |fₙ| ≤ g ∈ L¹)",
        note: "Switch to Dominated Bell (DCT) to watch the dashed amber ceiling force equality!",
      },
      mount: (ctx) => mountDctVsFatou(K().wrapCtx(ctx)),
    },
    {
      id: "lp-duality-holder",
      tier: "ms",
      icon: "🔗",
      title: "Lᵖ Duality & Hölder",
      prompt: "Drag conjugate exponent p ∈ [1.2, 8] so 1/p + 1/q = 1 and test ‖fg‖₁ ≤ ‖f‖ₚ‖g‖_q!",
      speech: {
        en: "Slide conjugate exponents p and q together to see Hölder's inequality bound the area of a product!",
        fr: "Fais glisser les exposants conjugués p et q pour vérifier l'inégalité de Hölder sur le produit fg !",
        zh: "拖动共轭指数 p，保持 1/p + 1/q = 1，直观检验赫尔德不等式上界！",
        yue: "拖動共軛指數 p，保持 1/p + 1/q = 1，直觀檢驗赫爾德不等式上界！",
      },
      biggerIdea: {
        summary: "Just as dot products satisfy |u·v| ≤ ‖u‖₂‖v‖₂, conjugate exponents 1/p + 1/q = 1 pair Lᵖ and L^q into dual Banach spaces satisfying ‖fg‖₁ ≤ ‖f‖ₚ‖g‖_q.",
        formula: "∫ |fg| ≤ (∫ |f|ᵖ)^{1/p} (∫ |g|^q)^{1/q},   1/p + 1/q = 1",
        note: "At p = q = 2 this becomes the familiar Cauchy-Schwarz inequality!",
      },
      mount: (ctx) => mountLpDualityHolder(K().wrapCtx(ctx)),
    },
    {
      id: "laplace-steepest-descent",
      tier: "ms",
      icon: "⛰️",
      title: "Laplace Steepest Descent",
      prompt: "Crank parameter λ upward to watch ∫ e^{−λφ(x)} collapse onto a sharp Gaussian peak!",
      speech: {
        en: "Make lambda larger and watch the exponential integrand concentrate onto a Gaussian bell around the minimum!",
        fr: "Augmente lambda et regarde l'intégrale se concentrer en gaussienne autour du minimum de phase !",
        zh: "不断增大参数 λ，看指数被积函数怎样迅速坍缩成极小点附近的高斯尖峰！",
        yue: "不斷增大參數 λ，睇下指數被積函數點樣迅速坍縮成極小點附近嘅高斯尖峰！",
      },
      biggerIdea: {
        summary: "For large λ, e^{−λφ(x)} decays exponentially away from the minimum x₀ of φ(x). Expanding φ(x) ≈ φ(x₀) + ½φ''(x₀)(x−x₀)² turns the integral into a closed-form Gaussian!",
        formula: "∫ e^{−λφ(x)} dx ~ e^{−λφ(x₀)} √(2π / (λ φ''(x₀)))",
        note: "Setting λ = n and φ(t) = t − ln t gives Stirling's famous factorial formula n! ~ √(2πn)(n/e)ⁿ!",
      },
      mount: (ctx) => mountLaplaceAsymptotics(K().wrapCtx(ctx)),
    },
    {
      id: "fourier-plancherel-energy",
      tier: "ms",
      icon: "🌊",
      title: "Fourier Plancherel Energy",
      prompt: "Drag pulse width σ in x-space — watch dual f̂(ξ) stretch while total L² energy stays locked!",
      speech: {
        en: "Narrow the pulse in space and watch its frequency spectrum spread out while total L2 energy stays conserved!",
        fr: "Rétrécis l'impulsion spatiale et regarde le spectre s'élargir tout en conservant exactement l'énergie L2 !",
        zh: "把空间脉冲宽度 σ 调窄，频域包络随之变宽，但两边的 L² 总能量始终精确相等！",
        yue: "將空間脈衝寬度 σ 收窄，頻域波包隨之變寬，但兩邊嘅 L² 總能量始終精確相等！",
      },
      biggerIdea: {
        summary: "The Fourier transform is a unitary rotation on L²(ℝ): squeezing a signal in time/space spreads its frequency spectrum (uncertainty principle), yet total energy ‖f‖₂² = ‖f̂‖₂² never changes.",
        formula: "∫ |f(x)|² dx = ∫ |f̂(ξ)|² dξ   (Plancherel Theorem)",
        note: "Toggle Box ↔ Sinc to watch a sharp box transform into oscillatory sinc frequencies!",
      },
      mount: (ctx) => mountFourierPlancherel(K().wrapCtx(ctx)),
    },
    {
      id: "convolution-mollifiers",
      tier: "ms",
      icon: "🧈",
      title: "Convolution Mollifiers",
      prompt: "Drag mollifier radius ε across a jump to watch (f * η_ε)(x) smooth sharp corners into C^∞!",
      speech: {
        en: "Slide the smoothing radius epsilon to melt sharp jumps and corners into infinitely smooth curves!",
        fr: "Fais glisser le rayon de lissage epsilon pour transformer sauts et angles en courbes infiniment régulières !",
        zh: "拖动磨光核半径 ε，看卷积如何把尖锐的跳跃和折角融化成无穷次可微的光滑曲线！",
        yue: "拖動磨光核半徑 ε，睇下卷積點樣將尖銳跳躍同折角融化成無窮次可微嘅平滑曲線！",
      },
      biggerIdea: {
        summary: "Convolving a rough L¹ function f with a smooth bump kernel η_ε shifts derivatives onto η_ε—making f * η_ε infinitely differentiable while converging back to f as ε → 0!",
        formula: "d/dx (f * η_ε) = f * (η_ε'),   ‖f * η_ε − f‖_{L¹} → 0",
        note: "This density trick lets PDE analysts prove theorems on smooth approximations first!",
      },
      mount: (ctx) => mountConvolutionMollifiers(K().wrapCtx(ctx)),
    },
    {
      id: "sobolev-weak-derivatives",
      tier: "ms",
      icon: "🧪",
      title: "Sobolev Weak Derivatives",
      prompt: "Drag test bump φ across a tent kink vs a step cliff to verify −∫ u φ' = ∫ v φ!",
      speech: {
        en: "Slide a smooth test bump across corners and jumps to see which functions earn a weak Sobolev derivative!",
        fr: "Déplace la fonction test lisse sur un coin puis un saut pour voir qui possède une dérivée faible H1 !",
        zh: "把光滑测试函数 φ 滑过折角和跳跃台阶，检验谁拥有真正的索伯列夫弱导数！",
        yue: "將平滑測試函數 φ 滑過折角同跳躍台階，檢驗邊個擁有真正嘅索伯列夫弱導數！",
      },
      biggerIdea: {
        summary: "Integration by parts defines a weak derivative v without evaluating u' directly: −∫ u φ' = ∫ v φ for all smooth compact bumps φ. A cornered tent works (H¹); a jump cliff fails!",
        formula: "−∫ u φ' dx = ∫ v φ dx,   ‖u‖_{H¹}² = ‖u‖_{L²}² + ‖u'‖_{L²}²",
        note: "Drag φ right onto x = 0 in Step Jump mode to watch the boundary discrepancy peak!",
      },
      mount: (ctx) => mountSobolevWeak(K().wrapCtx(ctx)),
    },
    {
      id: "euler-lagrange-path",
      tier: "ms",
      icon: "🎢",
      title: "Euler-Lagrange Variations",
      prompt: "Drag the path bend to beat the straight ramp — discover the fastest gravity descent curve!",
      speech: {
        en: "Bend the slide downward early to build speed fast and beat the straight line in the brachistochrone race!",
        fr: "Courbe la glissière vers le bas au départ pour gagner de la vitesse et battre la ligne droite !",
        zh: "把滑道起点弯得更陡峭，让小球提前加速，在最速降线竞赛中击败直线坡道！",
        yue: "將滑梯起點彎得更斜，等波仔提早加速，喺最速降線比賽入面贏過直線！",
      },
      biggerIdea: {
        summary: "Minimizing descent time T[y] = ∫ √(1 + y'²) / √(2g(y₀ − y)) dx via the Euler-Lagrange equation yields an inverted cycloid — NOT a straight line!",
        formula: "d/dx (∂L/∂y') − ∂L/∂y = 0  ⇒  Cycloid",
        note: "This variational principle launched classical mechanics and optimal control!",
      },
      mount: (ctx) => mountEulerLagrange(K().wrapCtx(ctx)),
    },
  ]);
})();
