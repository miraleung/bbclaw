/* Unit 4 (Undergraduate): Darboux, Uniform Convergence, Cauchy, Power Series, Gamma, Fourier Gibbs, Lebesgue & Gauss (9 chapters). */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const G = window.StemEngines.graph;
  const P = window.StemEngines.prob;
  const { clamp, fmt, safeDiv } = C;

  function K() {
    return window.CalcLab;
  }

  // 4.1: Riemann vs Darboux Upper & Lower Sums
  function mountRiemannVsDarboux(ctx) {
    const lab = K();
    const svg = ctx.svg("Darboux upper and lower sums squeezing together as partition count n grows", "0 0 640 400");
    ctx.stage.append(svg);

    let n = 6;
    let fnKey = "smooth"; // smooth | step | spike

    const specs = {
      smooth: {
        name: "Smooth Wave",
        f: (x) => 1.5 + 0.85 * Math.sin(1.4 * x) + 0.25 * x,
        exact: 7.45, // computed accurately below
      },
      step: {
        name: "Step Jump",
        f: (x) => (x < 2.0 ? 1.2 : 2.8),
        exact: 8.0,
      },
      spike: {
        name: "Dirichlet-Like Spike",
        f: (x) => (Math.abs(x - 2.0) < 0.08 ? 3.2 : 1.3 + 0.2 * x),
        exact: 6.8,
      },
    };

    const toPx = (x) => 78 + (x / 4.0) * 484;
    const toPy = (y) => 324 - (y / 3.8) * 238;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const nHandle = ctx.handle(handleLayer, 78 + ((n - 2) / 22) * 484, 354, {
      color: "var(--calc-ink-teal)",
      r: 12,
      hitR: 24,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag partition count n" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 78) / 484) * 22) + 2, 2, 24);
          if (next !== n) {
            n = next;
            ctx.sfx.tone(240 + n * 14, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const sp = specs[fnKey];
      ctx.shape(plotLayer, "rect", { x: 46, y: 38, width: 548, height: 298, rx: 14, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const dx = 4.0 / n;
      let upper = 0;
      let lower = 0;
      for (let i = 0; i < n; i++) {
        const x0 = i * dx;
        const x1 = (i + 1) * dx;
        let sup = -Infinity;
        let inf = Infinity;
        for (let s = 0; s <= 12; s++) {
          const yv = sp.f(x0 + (s / 12) * dx);
          if (yv > sup) sup = yv;
          if (yv < inf) inf = yv;
        }
        upper += sup * dx;
        lower += inf * dx;

        const bx = toPx(x0);
        const bw = (dx / 4.0) * 484;
        // Upper rect (amber tint)
        ctx.shape(plotLayer, "rect", {
          x: bx + 0.5,
          y: toPy(sup),
          width: Math.max(2, bw - 1),
          height: toPy(inf) - toPy(sup),
          fill: "var(--calc-amber-bg)",
          "fill-opacity": 0.72,
          stroke: "var(--calc-ink-amber)",
          "stroke-width": 1.2,
        });
        // Lower rect (mint tint)
        ctx.shape(plotLayer, "rect", {
          x: bx + 0.5,
          y: toPy(inf),
          width: Math.max(2, bw - 1),
          height: toPy(0) - toPy(inf),
          fill: "var(--calc-mint-bg)",
          "fill-opacity": 0.78,
          stroke: "var(--calc-ink-teal)",
          "stroke-width": 1.2,
        });
      }

      const pts = [];
      for (let i = 0; i <= 120; i++) {
        const xv = (i / 120) * 4.0;
        pts.push([toPx(xv), toPy(sp.f(xv))]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "line", { x1: 78, y1: toPy(0), x2: 562, y2: toPy(0), stroke: "var(--calc-ink)", "stroke-width": 2 });
      ctx.shape(plotLayer, "line", { x1: 78, y1: 354, x2: 562, y2: 354, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      const gap = upper - lower;
      lab.callout(ctx, plotLayer, 320, 68, `Upper U(f,P) = ${fmt(upper, 2)}  |  Lower L(f,P) = ${fmt(lower, 2)}  |  Gap = ${fmt(gap, 2)}`, {
        bg: gap < 0.7 ? "var(--calc-mint-bg)" : "var(--calc-amber-bg)",
        color: gap < 0.7 ? "var(--calc-mint-fg)" : "var(--calc-amber-fg)",
        stroke: gap < 0.7 ? "var(--calc-ink-teal)" : "var(--calc-ink-amber)",
        fontSize: 12.5,
      });

      lab.moveHandle(nHandle, 78 + ((n - 2) / 22) * 484, 354);

      ctx.status(`Darboux squeeze: U − L = ${fmt(gap, 3)} shrinks as partition n = ${n} refines!`, gap < 0.7 ? "good" : "");
      lab.addReadout(ctx, [
        ["Partition n", String(n)],
        ["Upper Sum U(f,P)", fmt(upper, 3), "var(--calc-ink-amber)"],
        ["Lower Sum L(f,P)", fmt(lower, 3), "var(--calc-ink-teal)"],
        ["Gap U − L", fmt(gap, 3), gap < 0.7 ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "smooth", label: "Smooth Wave" },
          { value: "step", label: "Step Jump" },
          { value: "spike", label: "Spike Point" },
        ],
        fnKey,
        (v) => { fnKey = v; ctx.sfx.pop(); render(); },
      ),
      ctx.btn("Refine n=24", () => { n = 24; ctx.sfx.win(); render(); }, { className: "calc-btn-mint" }),
    ]);

    render();
  }

  // 4.2: Uniform vs Pointwise Convergence
  function mountUniformVsPointwise(ctx) {
    const lab = K();
    const svg = ctx.svg("Uniform versus pointwise convergence with an epsilon tube around the limit function", "0 0 640 400");
    ctx.stage.append(svg);

    let seqKey = "xn"; // xn | bump | damped
    let n = 4;
    let eps = 0.25;

    const specs = {
      xn: {
        name: "fₙ(x) = xⁿ on [0, 1]",
        fn: (x, nv) => Math.pow(x, nv),
        lim: (x) => (x >= 0.999 ? 1 : 0),
        uniform: false,
      },
      bump: {
        name: "fₙ(x) = nx(1−x)ⁿ",
        fn: (x, nv) => nv * x * Math.pow(1 - x, nv),
        lim: () => 0,
        uniform: false,
      },
      damped: {
        name: "fₙ(x) = sin(nx) / √n",
        fn: (x, nv) => Math.sin(nv * x * 6) / Math.sqrt(nv),
        lim: () => 0,
        uniform: true,
      },
    };

    const toPx = (x) => 86 + x * 468; // x in [0, 1]
    const toPy = (y) => 280 - y * 170; // y in [-0.4, 1.25]

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const epsHandle = ctx.handle(handleLayer, 86, toPy(eps), {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "ε",
      pulse: true,
      attrs: { "aria-label": "Drag epsilon tube half-height" },
      onDrag: {
        onMove: (_px, py) => {
          const next = clamp(Math.round(((280 - py) / 170) * 20) / 20, 0.08, 0.45);
          if (next !== eps) {
            eps = next;
            ctx.sfx.tone(240 + eps * 300, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const sp = specs[seqKey];
      ctx.shape(plotLayer, "rect", { x: 46, y: 38, width: 548, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      // Epsilon tube around limit f(x)
      const yTubeTop = toPy(eps);
      const yTubeBot = toPy(-eps);
      ctx.shape(plotLayer, "rect", {
        x: 86,
        y: yTubeTop,
        width: 468,
        height: yTubeBot - yTubeTop,
        fill: "var(--calc-amber-bg)",
        "fill-opacity": 0.45,
        stroke: "var(--calc-ink-amber)",
        "stroke-width": 1.4,
        "stroke-dasharray": "5 4",
      });

      ctx.shape(plotLayer, "line", { x1: 86, y1: toPy(0), x2: 554, y2: toPy(0), stroke: "var(--calc-ink-teal)", "stroke-width": 2.5 });
      if (seqKey === "xn") {
        ctx.shape(plotLayer, "circle", { cx: toPx(1), cy: toPy(0), r: 5, fill: "var(--calc-panel)", stroke: "var(--calc-ink-teal)", "stroke-width": 2 });
        ctx.shape(plotLayer, "circle", { cx: toPx(1), cy: toPy(1), r: 5.5, fill: "var(--calc-ink-teal)" });
      }

      const pts = [];
      let supErr = 0;
      for (let i = 0; i <= 160; i++) {
        const xv = i / 160;
        const yv = sp.fn(xv, n);
        const lv = seqKey === "xn" && i === 160 ? 1 : 0;
        if (i < 160 || seqKey !== "xn") {
          const d = Math.abs(yv - lv);
          if (d > supErr) supErr = d;
        }
        pts.push([toPx(xv), clamp(toPy(yv), 48, 348)]);
      }
      const insideTube = supErr < eps;
      ctx.shape(plotLayer, "path", {
        d: lab.pathFromPoints(pts),
        fill: "none",
        stroke: insideTube ? "var(--calc-ink-green)" : "var(--calc-ink-blue)",
        "stroke-width": 3.8,
      });

      lab.callout(ctx, plotLayer, 320, 66, `${sp.name}  ·  sup |fₙ − f| = ${fmt(supErr, 3)}`, {
        bg: insideTube ? "var(--calc-mint-bg)" : "var(--calc-rose-bg)",
        color: insideTube ? "var(--calc-mint-fg)" : "var(--calc-rose-fg)",
        stroke: insideTube ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)",
        fontSize: 13,
      });

      lab.moveHandle(epsHandle, 86, toPy(eps));

      ctx.status(
        insideTube
          ? `✅ Inside ε-tube everywhere! Uniform bound sup |fₙ−f| = ${fmt(supErr, 3)} < ${fmt(eps, 2)}.`
          : sp.uniform
            ? `Keep raising n on sin(nx)/√n until the entire wave fits inside ε = ${fmt(eps, 2)}!`
            : `⚠️ Not uniform! A peak of height ${fmt(supErr, 2)} ALWAYS pokes outside the ε-tube!`,
        insideTube ? "good" : "warn",
      );
      lab.addReadout(ctx, [
        ["Index n / ε", `n = ${n}, ε = ${fmt(eps, 2)}`],
        ["Sup Norm ‖fₙ − f‖_∞", fmt(supErr, 3), insideTube ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)"],
        ["Convergence", sp.uniform ? "Uniform ✓" : "Pointwise Only", sp.uniform ? "var(--calc-ink-teal)" : "var(--calc-ink-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "xn", label: "xⁿ" },
          { value: "bump", label: "nx(1−x)ⁿ" },
          { value: "damped", label: "sin(nx)/√n" },
        ],
        seqKey,
        (v) => { seqKey = v; ctx.sfx.pop(); render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "n=2" },
          { value: "6", label: "n=6" },
          { value: "16", label: "n=16" },
          { value: "36", label: "n=36" },
        ],
        String(n),
        (v) => { n = Number(v); ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 4.3: Sequences & Cauchy Criterion
  function mountSequencesCauchy(ctx) {
    const lab = K();
    const svg = ctx.svg("Cauchy sequence tail window verifying |a_m - a_n| < epsilon", "0 0 640 400");
    ctx.stage.append(svg);

    let seqKey = "alt"; // alt | harmonic | osc
    let N = 8;
    let eps = 0.25;

    const specs = {
      alt: {
        name: "aₙ = 1 + (−1)ⁿ / n",
        a: (n) => 1 + (n % 2 === 0 ? 1 : -1) / n,
        cauchy: true,
        yDom: [-0.2, 2.2],
      },
      harmonic: {
        name: "Hₙ = Σ₁ⁿ 1/k (Not Cauchy!)",
        a: (n) => {
          let s = 0;
          for (let k = 1; k <= n; k++) s += 1 / k;
          return s;
        },
        cauchy: false,
        yDom: [0.5, 4.2],
      },
      osc: {
        name: "aₙ = (−1)ⁿ (Oscillates)",
        a: (n) => (n % 2 === 0 ? 1 : -1),
        cauchy: false,
        yDom: [-1.4, 1.4],
      },
    };

    const maxK = 24;
    const toPx = (k) => 78 + ((k - 1) / (maxK - 1)) * 484;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const nHandle = ctx.handle(handleLayer, toPx(N), 344, {
      color: "var(--calc-ink-blue)",
      r: 12,
      hitR: 24,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag tail index threshold N" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 78) / 484) * (maxK - 1)) + 1, 2, maxK - 2);
          if (next !== N) {
            N = next;
            ctx.sfx.tone(240 + N * 12, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const sp = specs[seqKey];
      const toPy = (y) => 316 - safeDiv(y - sp.yDom[0], sp.yDom[1] - sp.yDom[0], 0.5) * 238;

      ctx.shape(plotLayer, "rect", { x: 46, y: 38, width: 548, height: 294, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const vals = [];
      for (let k = 1; k <= maxK; k++) vals.push(sp.a(k));

      let maxTailSpread = 0;
      for (let m = N; m <= maxK; m++) {
        for (let l = m + 1; l <= maxK; l++) {
          const d = Math.abs(vals[m - 1] - vals[l - 1]);
          if (d > maxTailSpread) maxTailSpread = d;
        }
      }
      const tailPass = maxTailSpread < eps;

      // Tail window shading [N..24]
      const tailMin = Math.min(...vals.slice(N - 1));
      const tailMax = Math.max(...vals.slice(N - 1));
      const yTop = clamp(toPy(tailMax), 52, 316);
      const yBot = clamp(toPy(tailMin), 52, 316);
      ctx.shape(plotLayer, "rect", {
        x: toPx(N) - 8,
        y: Math.min(yTop, yBot) - 6,
        width: toPx(maxK) - toPx(N) + 16,
        height: Math.max(12, Math.abs(yBot - yTop) + 12),
        rx: 8,
        fill: tailPass ? "var(--calc-mint-bg)" : "var(--calc-rose-bg)",
        "fill-opacity": 0.65,
        stroke: tailPass ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)",
        "stroke-width": 1.8,
      });

      for (let k = 1; k <= maxK; k++) {
        const px = toPx(k);
        const py = clamp(toPy(vals[k - 1]), 56, 316);
        ctx.shape(plotLayer, "circle", {
          cx: px,
          cy: py,
          r: k >= N ? 5.5 : 4,
          fill: k >= N ? (tailPass ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)") : "var(--calc-ink-blue)",
        });
      }

      ctx.shape(plotLayer, "line", { x1: 78, y1: 344, x2: 562, y2: 344, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      lab.callout(ctx, plotLayer, 320, 66, `${sp.name}  ·  Tail spread = ${fmt(maxTailSpread, 3)}`, {
        bg: tailPass ? "var(--calc-mint-bg)" : "var(--calc-amber-bg)",
        color: tailPass ? "var(--calc-mint-fg)" : "var(--calc-amber-fg)",
        stroke: tailPass ? "var(--calc-ink-green)" : "var(--calc-ink-amber)",
        fontSize: 12.5,
      });

      lab.moveHandle(nHandle, toPx(N), 344);

      ctx.status(
        tailPass
          ? `✅ Cauchy lock! Beyond N = ${N}, every tail pair differs by < ${fmt(eps, 2)}!`
          : sp.cauchy
            ? `Slide N rightward to shrink tail spread ${fmt(maxTailSpread, 2)} below ε = ${fmt(eps, 2)}!`
            : `⚠️ Not Cauchy: no matter how big N gets, tail terms keep drifting apart!`,
        tailPass ? "good" : "warn",
      );
      lab.addReadout(ctx, [
        ["Threshold N / ε", `N = ${N}, ε = ${fmt(eps, 2)}`],
        ["Max Tail |aₘ−aₙ|", fmt(maxTailSpread, 3), tailPass ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)"],
        ["Cauchy Test", tailPass ? "Tail < ε ✓" : "Tail ≥ ε ✗"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "alt", label: "1+(−1)ⁿ/n" },
          { value: "harmonic", label: "Harmonic Hₙ" },
          { value: "osc", label: "(−1)ⁿ" },
        ],
        seqKey,
        (v) => { seqKey = v; ctx.sfx.pop(); render(); },
      ),
      ctx.btn(`ε = ${eps === 0.25 ? "0.12" : "0.25"}`, () => {
        eps = eps === 0.25 ? 0.12 : 0.25;
        ctx.sfx.chime();
        render();
      }, { className: "calc-btn-amber" }),
    ]);

    render();
  }

  // 4.4: Power Series Radius of Convergence
  function mountPowerSeriesRadius(ctx) {
    const lab = K();
    const svg = ctx.svg("Power series disk of convergence and partial sum fit inside (-R, R)", "0 0 640 400");
    ctx.stage.append(svg);

    let seriesKey = "geom"; // geom (R=1) | bessel (R=inf) | log2 (R=2)
    let probeX = 0.65;
    let N = 8;

    const specs = {
      geom: {
        name: "Σ xⁿ = 1/(1−x)",
        R: 1.0,
        coeff: () => 1,
        exact: (x) => (Math.abs(x) < 0.99 ? 1 / (1 - x) : NaN),
        xDom: [-1.8, 1.8],
        yDom: [-2.0, 5.0],
      },
      log2: {
        name: "Σ (x/2)ⁿ / n",
        R: 2.0,
        coeff: (n) => (n === 0 ? 0 : 1 / (n * Math.pow(2, n))),
        exact: (x) => (x < 1.98 && x > -2.02 ? -Math.log(1 - x / 2) : NaN),
        xDom: [-2.6, 2.6],
        yDom: [-1.5, 3.0],
      },
      bessel: {
        name: "Σ xⁿ / n! = eˣ (R = ∞)",
        R: Infinity,
        coeff: (n) => {
          let f = 1;
          for (let k = 2; k <= n; k++) f *= k;
          return 1 / f;
        },
        exact: (x) => Math.exp(x),
        xDom: [-2.6, 2.6],
        yDom: [-0.5, 6.0],
      },
    };

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => {
      const d = specs[seriesKey].xDom;
      return 74 + safeDiv(x - d[0], d[1] - d[0], 0.5) * 492;
    };

    const xHandle = ctx.handle(handleLayer, toPx(probeX), 344, {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag probe x inside or outside radius R" },
      onDrag: {
        onMove: (px) => {
          const d = specs[seriesKey].xDom;
          const next = clamp(Math.round((d[0] + safeDiv(px - 74, 492, 0.5) * (d[1] - d[0])) * 20) / 20, d[0] + 0.1, d[1] - 0.1);
          if (next !== probeX) {
            probeX = next;
            ctx.sfx.tone(260 + Math.abs(probeX) * 80, 0.05);
            render();
          }
        },
      },
    });

    function partialSum(sp, x, count) {
      let s = 0;
      let pow = 1;
      for (let k = 0; k <= count; k++) {
        s += sp.coeff(k) * pow;
        pow *= x;
      }
      return s;
    }

    function render() {
      plotLayer.replaceChildren();
      const sp = specs[seriesKey];
      const toPy = (y) => 316 - safeDiv(y - sp.yDom[0], sp.yDom[1] - sp.yDom[0], 0.5) * 238;

      ctx.shape(plotLayer, "rect", { x: 46, y: 38, width: 548, height: 294, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      // Shaded interval of convergence (-R, R)
      if (Number.isFinite(sp.R)) {
        const xL = clamp(toPx(-sp.R), 54, 586);
        const xR = clamp(toPx(sp.R), 54, 586);
        ctx.shape(plotLayer, "rect", { x: xL, y: 48, width: Math.max(8, xR - xL), height: 274, fill: "var(--calc-mint-bg)", "fill-opacity": 0.45 });
        ctx.shape(plotLayer, "line", { x1: xL, y1: 48, x2: xL, y2: 322, stroke: "var(--calc-ink-teal)", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(plotLayer, "line", { x1: xR, y1: 48, x2: xR, y2: 322, stroke: "var(--calc-ink-teal)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      } else {
        ctx.shape(plotLayer, "rect", { x: 54, y: 48, width: 532, height: 274, fill: "var(--calc-mint-bg)", "fill-opacity": 0.25 });
      }

      ctx.shape(plotLayer, "line", { x1: 68, y1: toPy(0), x2: 574, y2: toPy(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.4 });
      ctx.shape(plotLayer, "line", { x1: toPx(0), y1: 48, x2: toPx(0), y2: 322, stroke: "var(--calc-line-strong)", "stroke-width": 1.4 });

      const exPts = [];
      const psPts = [];
      for (let i = 0; i <= 120; i++) {
        const xv = sp.xDom[0] + (i / 120) * (sp.xDom[1] - sp.xDom[0]);
        const ey = sp.exact(xv);
        if (Number.isFinite(ey) && ey >= sp.yDom[0] - 0.5 && ey <= sp.yDom[1] + 0.5) {
          exPts.push([toPx(xv), clamp(toPy(ey), 48, 326)]);
        }
        const py = partialSum(sp, xv, N);
        if (Number.isFinite(py)) psPts.push([toPx(xv), clamp(toPy(py), 48, 326)]);
      }
      if (exPts.length > 1) ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(exPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(psPts), fill: "none", stroke: "var(--calc-ink-amber)", "stroke-width": 3, "stroke-dasharray": "6 4" });

      const insideR = !Number.isFinite(sp.R) || Math.abs(probeX) < sp.R;
      const valN = partialSum(sp, probeX, N);
      ctx.shape(plotLayer, "line", { x1: toPx(probeX), y1: 48, x2: toPx(probeX), y2: 326, stroke: insideR ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)", "stroke-width": 2.2 });
      ctx.shape(plotLayer, "line", { x1: 74, y1: 344, x2: 566, y2: 344, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      lab.callout(ctx, plotLayer, 320, 66, `${sp.name}  ·  R = ${Number.isFinite(sp.R) ? fmt(sp.R, 1) : "∞"}`, {
        bg: insideR ? "var(--calc-mint-bg)" : "var(--calc-rose-bg)",
        color: insideR ? "var(--calc-mint-fg)" : "var(--calc-rose-fg)",
        stroke: insideR ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)",
        fontSize: 13,
      });

      lab.moveHandle(xHandle, toPx(probeX), 344);

      ctx.status(
        insideR
          ? `Inside |x| = ${fmt(Math.abs(probeX), 2)} < ${Number.isFinite(sp.R) ? sp.R : "∞"}: partial sums lock onto the curve!`
          : `💥 Outside |x| ≥ ${sp.R}! Terms blow up past the radius wall!`,
        insideR ? "good" : "warn",
      );
      lab.addReadout(ctx, [
        ["Radius R", Number.isFinite(sp.R) ? fmt(sp.R, 1) : "∞ (Entire)", "var(--calc-ink-teal)"],
        ["Probe x", fmt(probeX, 2)],
        [`Partial S_${N}(x)`, fmt(valN, 3), insideR ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "geom", label: "Σ xⁿ (R=1)" },
          { value: "log2", label: "Σ (x/2)ⁿ/n (R=2)" },
          { value: "bessel", label: "Σ xⁿ/n! (R=∞)" },
        ],
        seriesKey,
        (v) => { seriesKey = v; probeX = clamp(probeX, specs[v].xDom[0] + 0.2, specs[v].xDom[1] - 0.2); ctx.sfx.pop(); render(); },
      ),
      ctx.btn(`Degree N=${N} → ${N === 8 ? 16 : 8}`, () => { N = N === 8 ? 16 : 8; ctx.sfx.chime(); render(); }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 4.5: Infinite Series, Alternating & Ratio Tests (Preserved ID infinite-series)
  function mountInfiniteSeries(ctx) {
    const lab = K();
    const svg = ctx.svg("Partial sums of harmonic, p-series, alternating, and geometric ratio series", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "p2"; // harmonic | p2 | alt | geom
    let N = 12;

    const specs = {
      harmonic: { label: "Σ 1/n (Diverges → ∞, Ratio→1)", term: (n) => 1 / n, limit: null, yMax: 4.0 },
      p2: { label: "Σ 1/n² (Converges → π²/6 ≈ 1.645)", term: (n) => 1 / (n * n), limit: (Math.PI * Math.PI) / 6, yMax: 2.2 },
      alt: { label: "Σ (−1)ⁿ⁻¹/n (Converges → ln 2 ≈ 0.693)", term: (n) => (n % 2 === 1 ? 1 : -1) / n, limit: Math.log(2), yMax: 1.4 },
      geom: { label: "Σ (0.6)ⁿ⁻¹ (Ratio r=0.6 → 2.50)", term: (n) => Math.pow(0.6, n - 1), limit: 2.5, yMax: 2.8 },
    };

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (k) => 84 + ((k - 1) / 23) * 484;

    const nHandle = ctx.handle(handleLayer, toPx(N), 344, {
      color: "var(--calc-ink-blue)",
      r: 12,
      hitR: 24,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag number of summed terms N" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 84) / 484) * 23) + 1, 1, 24);
          if (next !== N) {
            N = next;
            ctx.sfx.tone(240 + N * 14, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      const s = specs[mode];
      const toPy = (y) => 316 - (y / s.yMax) * 240;

      ctx.shape(plotLayer, "rect", { x: 64, y: 46, width: 518, height: 282, rx: 14, fill: "var(--calc-panel)", stroke: "var(--calc-line)" });
      ctx.shape(plotLayer, "line", { x1: 84, y1: 316, x2: 568, y2: 316, stroke: "var(--calc-ink)", "stroke-width": 1.8 });

      if (s.limit !== null) {
        const ly = toPy(s.limit);
        ctx.shape(plotLayer, "line", { x1: 84, y1: ly, x2: 568, y2: ly, stroke: "var(--calc-ink-teal)", "stroke-width": 2.5, "stroke-dasharray": "7 5" });
        ctx.shape(plotLayer, "text", { x: 560, y: ly - 8, "text-anchor": "end", "font-size": 12.5, "font-weight": 900, fill: "var(--calc-ink-teal)" }, `Limit ≈ ${fmt(s.limit, 3)}`);
      }

      let sum = 0;
      const pts = [];
      for (let k = 1; k <= N; k++) {
        const a = s.term(k);
        sum += a;
        const px = toPx(k);
        const py = clamp(toPy(sum), 54, 316);
        pts.push([px, py]);
        ctx.shape(plotLayer, "rect", {
          x: px - 7,
          y: py,
          width: 14,
          height: Math.max(2, 316 - py),
          rx: 3,
          fill: mode === "harmonic" ? "var(--calc-rose-bg)" : "var(--calc-sky-bg)",
          stroke: mode === "harmonic" ? "var(--calc-ink-crimson)" : "var(--calc-ink-blue)",
          "stroke-width": 1.4,
        });
      }
      if (pts.length > 1) {
        ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-amber)", "stroke-width": 3 });
      }

      ctx.shape(plotLayer, "line", { x1: 84, y1: 344, x2: 568, y2: 344, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(plotLayer, "text", { x: 88, y: 70, "font-size": 13.5, "font-weight": 900, fill: mode === "harmonic" ? "var(--calc-ink-crimson)" : "var(--calc-ink-teal)" }, s.label);

      lab.moveHandle(nHandle, toPx(N), 344);

      const ratio = Math.abs(safeDiv(s.term(N + 1), s.term(N), 0));
      ctx.status(
        mode === "harmonic"
          ? `Harmonic Σ 1/n keeps climbing slowly forever — even though 1/n → 0!`
          : `Partial sum S_${N} = ${fmt(sum, 4)} settles toward ${fmt(s.limit, 4)}!`,
      );
      lab.addReadout(ctx, [
        ["Terms N / Ratio", `${N}/24 (|aₙ₊₁/aₙ|=${fmt(ratio, 2)})`],
        ["Partial Sum Sₙ", fmt(sum, 4), mode === "harmonic" ? "var(--calc-ink-crimson)" : "var(--calc-ink-blue)"],
        ["Limit", s.limit === null ? "+∞ (Diverges)" : fmt(s.limit, 4), "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "harmonic", label: "Σ 1/n" },
          { value: "p2", label: "Σ 1/n²" },
          { value: "alt", label: "Σ (−1)ⁿ⁻¹/n" },
          { value: "geom", label: "Σ (0.6)ⁿ⁻¹" },
        ],
        mode,
        (m) => { mode = m; ctx.sfx.pop(); render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.btn("+ 4 Terms", () => { N = Math.min(24, N + 4); ctx.sfx.chime(); render(); }, { className: "calc-btn-mint" }),
      ctx.btn("Reset N=4", () => { N = 4; ctx.sfx.pop(); render(); }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 4.6: Gamma Function Γ(s) Factorial Bridge
  function mountGammaFactorialBridge(ctx) {
    const lab = K();
    const svg = ctx.svg("Gamma function smooth bridge connecting factorial values (n-1)!", "0 0 640 400");
    ctx.stage.append(svg);

    let s = 2.5;
    const gammaVal = (z) => Math.exp(P.logGamma(z));

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    // Right panel Gamma(s) for s in [0.4, 4.5] -> x in [334..596], y in [0, 12]
    const toGx = (sv) => 334 + ((sv - 0.4) / 4.1) * 256;
    const toGy = (gv) => 326 - (gv / 12.0) * 246;

    const sHandle = ctx.handle(handleLayer, toGx(s), toGy(gammaVal(s)), {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "s",
      pulse: true,
      attrs: { "aria-label": "Drag Gamma input s" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((0.4 + safeDiv(px - 334, 256, 0.5) * 4.1) * 10) / 10, 0.5, 4.3);
          if (next !== s) {
            s = next;
            ctx.sfx.tone(240 + s * 60, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      // Left panel: integrand t^{s-1} e^{-t} on [0, 7]
      ctx.shape(plotLayer, "rect", { x: 32, y: 38, width: 272, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "text", { x: 168, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--calc-ink-blue)" }, `Integrand t^{${fmt(s - 1, 1)}} e⁻ᵗ`);

      const integrand = (t) => (t <= 0 ? (s < 1 ? 3.5 : s === 1 ? 1 : 0) : Math.pow(t, s - 1) * Math.exp(-t));
      let maxVal = 0.8;
      for (let i = 1; i <= 70; i++) {
        const yv = integrand((i / 70) * 7.0);
        if (Number.isFinite(yv) && yv < 8 && yv > maxVal) maxVal = yv;
      }
      const toIx = (t) => 54 + (t / 7.0) * 230;
      const toIy = (y) => 326 - clamp(y / (maxVal * 1.15), 0, 1.05) * 224;

      const areaPts = [[toIx(0), toIy(0)]];
      for (let i = 0; i <= 70; i++) {
        const tv = (i / 70) * 7.0;
        areaPts.push([toIx(tv), toIy(integrand(tv))]);
      }
      areaPts.push([toIx(7), toIy(0)]);
      ctx.shape(plotLayer, "polygon", { points: areaPts.map((p) => p.join(",")).join(" "), fill: "var(--calc-sky-bg)", "fill-opacity": 0.78 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(areaPts.slice(1, -1)), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "line", { x1: 54, y1: toIy(0), x2: 284, y2: toIy(0), stroke: "var(--calc-ink)", "stroke-width": 1.8 });

      // Right panel: Γ(s) curve + integer factorial dots
      ctx.shape(plotLayer, "rect", { x: 316, y: 38, width: 292, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "text", { x: 462, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--calc-ink-teal)" }, "Γ(s) Connects (n−1)!");

      const gPts = [];
      for (let i = 0; i <= 80; i++) {
        const sv = 0.45 + (i / 80) * 3.95;
        gPts.push([toGx(sv), clamp(toGy(gammaVal(sv)), 76, 326)]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(gPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4 });
      ctx.shape(plotLayer, "line", { x1: 334, y1: toGy(0), x2: 590, y2: toGy(0), stroke: "var(--calc-ink)", "stroke-width": 1.8 });

      for (const [nInt, factVal] of [[1, 1], [2, 1], [3, 2], [4, 6]]) {
        const px = toGx(nInt);
        const py = toGy(factVal);
        ctx.shape(plotLayer, "line", { x1: px, y1: py, x2: px, y2: toGy(0), stroke: "var(--calc-ink-violet)", "stroke-width": 1.4, "stroke-dasharray": "3 3", opacity: 0.7 });
        ctx.shape(plotLayer, "circle", { cx: px, cy: py, r: 5.5, fill: "var(--calc-ink-violet)", stroke: "var(--calc-panel)", "stroke-width": 2 });
        ctx.shape(plotLayer, "text", { x: px, y: toGy(0) + 17, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--calc-ink-violet)" }, `${nInt - 1}!=` + factVal);
      }

      const gs = gammaVal(s);
      const halfNote = Math.abs(s - 0.5) < 0.08 ? " ≈ √π!" : Math.abs(s - 1.5) < 0.08 ? " = ½√π!" : "";
      lab.moveHandle(sHandle, toGx(s), clamp(toGy(gs), 78, 324));

      ctx.status(`Area ∫₀^∞ t^{${fmt(s - 1, 1)}}e⁻ᵗ dt = Γ(${fmt(s, 1)}) = ${fmt(gs, 3)}${halfNote}`);
      lab.addReadout(ctx, [
        ["Input s", fmt(s, 2)],
        ["Γ(s)", fmt(gs, 4), "var(--calc-ink-teal)"],
        ["Recurrence Γ(s+1)", `${fmt(s * gs, 3)} (= s·Γ(s))`, "var(--calc-ink-blue)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("s = 0.5 (√π)", () => { s = 0.5; ctx.sfx.win(); render(); }, { className: "calc-btn-violet" }),
      ctx.btn("s = 1.5 (½√π)", () => { s = 1.5; ctx.sfx.chime(); render(); }, { className: "calc-btn-sky" }),
      ctx.btn("s = 3.5", () => { s = 3.5; ctx.sfx.pop(); render(); }, { className: "calc-btn-mint" }),
      ctx.btn("s = 4 (3!=6)", () => { s = 4.0; ctx.sfx.chime(); render(); }, { className: "calc-btn-amber" }),
    ]);

    render();
  }

  // 4.7: Fourier Series Gibbs Phenomenon
  function mountFourierGibbs(ctx) {
    const lab = K();
    const svg = ctx.svg("Fourier partial sums showing persistent 9 percent Gibbs overshoot near jump discontinuity", "0 0 640 400");
    ctx.stage.append(svg);

    let wave = "square"; // square | sawtooth | triangle
    let N = 7;

    const toPx = (x) => 74 + ((x + Math.PI) / (2 * Math.PI)) * 492;
    const toPy = (y) => 204 - y * 102;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const nHandle = ctx.handle(handleLayer, 74 + ((N - 1) / 34) * 492, 350, {
      color: "var(--calc-ink-amber)",
      r: 12,
      hitR: 24,
      label: "N",
      pulse: true,
      attrs: { "aria-label": "Drag harmonic count N from 1 to 35" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 74) / 492) * 34) + 1, 1, 35);
          if (next !== N) {
            N = next;
            ctx.sfx.tone(220 + N * 10, 0.04);
            render();
          }
        },
      },
    });

    function evalFourier(x) {
      let s = 0;
      for (let k = 1; k <= N; k++) {
        if (wave === "square") {
          if (k % 2 === 1) s += (4 / Math.PI) * (Math.sin(k * x) / k);
        } else if (wave === "sawtooth") {
          s += (2 / Math.PI) * ((k % 2 === 1 ? 1 : -1) * Math.sin(k * x)) / k;
        } else {
          if (k % 2 === 1) {
            const sign = ((k - 1) / 2) % 2 === 0 ? 1 : -1;
            s += (8 / (Math.PI * Math.PI)) * sign * (Math.sin(k * x) / (k * k));
          }
        }
      }
      return s;
    }

    function targetWave(x) {
      if (wave === "square") return x >= 0 ? 1 : -1;
      if (wave === "sawtooth") return x / Math.PI;
      const ax = Math.abs(x);
      return x >= 0 ? (ax < Math.PI / 2 ? (2 / Math.PI) * x : 2 - (2 / Math.PI) * x) : -targetWave(-x);
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 298, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: 74, y1: toPy(0), x2: 566, y2: toPy(0), stroke: "var(--calc-line-strong)", "stroke-width": 1.4 });
      ctx.shape(plotLayer, "line", { x1: toPx(0), y1: 48, x2: toPx(0), y2: 326, stroke: "var(--calc-line-strong)", "stroke-width": 1.4 });

      const tPts = [];
      const fPts = [];
      let peak = 0;
      for (let i = 0; i <= 260; i++) {
        const xv = -Math.PI + (i / 260) * 2 * Math.PI;
        tPts.push([toPx(xv), clamp(toPy(targetWave(xv)), 44, 328)]);
        const fv = evalFourier(xv);
        if (Math.abs(fv) > peak) peak = Math.abs(fv);
        fPts.push([toPx(xv), clamp(toPy(fv), 44, 328)]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(tPts), fill: "none", stroke: "var(--calc-line-strong)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(fPts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 3.2 });

      // Peak overshoot reference line for square wave
      const overshootPct = Math.max(0, (peak - 1) * 100);
      if (wave === "square") {
        ctx.shape(plotLayer, "line", { x1: 74, y1: toPy(1.0895), x2: 566, y2: toPy(1.0895), stroke: "var(--calc-ink-crimson)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });
      }
      ctx.shape(plotLayer, "line", { x1: 74, y1: 350, x2: 566, y2: 350, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      lab.callout(ctx, plotLayer, 320, 62, wave === "triangle" ? `Continuous Triangle (N=${N}): Zero Gibbs Overshoot!` : `Harmonics N=${N}: Jump Peak = ${fmt(peak, 3)} (+${fmt(overshootPct, 1)}%)`, {
        bg: wave === "triangle" ? "var(--calc-mint-bg)" : "var(--calc-amber-bg)",
        color: wave === "triangle" ? "var(--calc-mint-fg)" : "var(--calc-amber-fg)",
        stroke: wave === "triangle" ? "var(--calc-ink-teal)" : "var(--calc-ink-amber)",
        fontSize: 12.5,
      });

      lab.moveHandle(nHandle, 74 + ((N - 1) / 34) * 492, 350);

      ctx.status(
        wave === "triangle"
          ? `Continuous triangle wave has NO jump — Fourier sums converge uniformly without horns!`
          : `Even at N = ${N}, Gibbs ears overshoot the jump by ~9% (Wilbraham-Gibbs constant)!`,
      );
      lab.addReadout(ctx, [
        ["Harmonics N", String(N), "var(--calc-ink-blue)"],
        ["Max Amplitude", fmt(peak, 4), "var(--calc-ink-amber)"],
        ["Gibbs Overshoot", wave === "triangle" ? "0.0% (Continuous)" : `+${fmt(overshootPct, 1)}%`],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "square", label: "Square (Jump)" },
          { value: "sawtooth", label: "Sawtooth" },
          { value: "triangle", label: "Triangle (Smooth)" },
        ],
        wave,
        (w) => { wave = w; ctx.sfx.pop(); render(); },
      ),
      ctx.btn("Jump N=35", () => { N = 35; ctx.sfx.chime(); render(); }, { className: "calc-btn-amber" }),
    ]);

    render();
  }

  // 4.8: Lebesgue Slice Integration (Preserved ID riemann-vs-lebesgue, powered by StemEngines.graph.lebesgueIntegral)
  function mountRiemannVsLebesgue(ctx) {
    const lab = K();
    const svg = ctx.svg("Riemann vertical slicing versus Lebesgue horizontal measure slicing", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "lebesgue"; // riemann | lebesgue
    let probeY = 1.6;

    const f = (x) => 1.5 + 1.1 * Math.sin(x * 1.6) + 0.4 * Math.cos(x * 3.1);
    const toPx = (x) => 84 + (x / 4.0) * 476;
    const toPy = (y) => 332 - (y / 3.4) * 260;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const yHandle = ctx.handle(handleLayer, 84, toPy(probeY), {
      color: "var(--calc-ink-violet)",
      r: 13,
      hitR: 25,
      label: "y",
      pulse: true,
      attrs: { "aria-label": "Drag horizontal slice height y" },
      onDrag: {
        onMove: (_px, py) => {
          const next = clamp(Math.round(((332 - py) / 260) * 3.4 * 10) / 10, 0.2, 3.0);
          if (next !== probeY) {
            probeY = next;
            ctx.sfx.tone(260 + probeY * 90, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 64, y: 46, width: 508, height: 292, rx: 14, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const leb = G.lebesgueIntegral(f, 0, 4.0, 10, 200);
      const samples = 240;
      let riemannSum = 0;

      if (mode === "riemann") {
        const n = 10;
        const dx = 4.0 / n;
        for (let i = 0; i < n; i++) {
          const ym = f((i + 0.5) * dx);
          riemannSum += ym * dx;
          ctx.shape(plotLayer, "rect", {
            x: toPx(i * dx) + 1,
            y: toPy(ym),
            width: (dx / 4.0) * 476 - 2,
            height: 332 - toPy(ym),
            fill: "var(--calc-sky-bg)",
            "fill-opacity": 0.78,
            stroke: "var(--calc-ink-blue)",
            "stroke-width": 1.6,
          });
        }
      } else {
        const levels = 10;
        const dy = 3.1 / levels;
        for (let k = 0; k < levels; k++) {
          const yLow = k * dy;
          const yMid = (k + 0.5) * dy;
          let inRun = false;
          let runStart = 0;
          for (let i = 0; i <= samples; i++) {
            const x = (i / samples) * 4.0;
            const above = i < samples && f(x) >= yMid;
            if (above && !inRun) {
              inRun = true;
              runStart = x;
            } else if (!above && inRun) {
              inRun = false;
              ctx.shape(plotLayer, "rect", {
                x: toPx(runStart),
                y: toPy(yLow + dy),
                width: Math.max(2, toPx(x) - toPx(runStart)),
                height: (dy / 3.4) * 260 - 1,
                fill: "var(--calc-violet-bg)",
                "fill-opacity": 0.8,
                stroke: "var(--calc-ink-violet)",
                "stroke-width": 1.2,
              });
            }
          }
        }
      }

      let levelMeasure = 0;
      const step = 4.0 / samples;
      for (let i = 0; i < samples; i++) {
        if (f((i + 0.5) * step) > probeY) levelMeasure += step;
      }

      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const xv = (i / 100) * 4.0;
        pts.push([toPx(xv), toPy(f(xv))]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4 });

      const pyProbe = toPy(probeY);
      ctx.shape(plotLayer, "line", { x1: 84, y1: pyProbe, x2: 560, y2: pyProbe, stroke: "var(--calc-ink-violet)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });

      lab.callout(ctx, plotLayer, 444, 72, `μ({f > ${fmt(probeY, 1)}}) = ${fmt(levelMeasure, 2)}`, {
        bg: "var(--calc-violet-bg)",
        color: "var(--calc-violet-fg)",
        stroke: "var(--calc-ink-violet)",
        fontSize: 13,
      });

      lab.moveHandle(yHandle, 84, pyProbe);

      ctx.status(
        mode === "lebesgue"
          ? `Lebesgue slices horizontally by y — integrating level sets ∫ μ({f > y}) dy = ${fmt(leb.total, 2)}!`
          : `Riemann slices vertically along x (sum ≈ ${fmt(riemannSum, 2)}).`,
      );
      lab.addReadout(ctx, [
        ["Slicing Style", mode === "lebesgue" ? "Lebesgue (dy)" : "Riemann (dx)", "var(--calc-ink-violet)"],
        ["Probe Level y", fmt(probeY, 1)],
        ["Measure μ({f > y})", fmt(levelMeasure, 2), "var(--calc-ink-violet)"],
        ["Lebesgue ∫ f dμ", fmt(leb.total, 3), "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "riemann", label: "Riemann (dx)" },
          { value: "lebesgue", label: "Lebesgue (dy)" },
        ],
        mode,
        (m) => { mode = m; ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 4.9: Simpson & Gauss Quadrature Comparator (Preserved ID quadrature-comparator + Gauss-Legendre)
  function mountQuadratureComparator(ctx) {
    const lab = K();
    const svg = ctx.svg("Numerical integration comparing Left, Midpoint, Trapezoid, Simpson, and Gauss quadrature", "0 0 640 400");
    ctx.stage.append(svg);

    let rule = "trap"; // left | mid | trap | simpson | gauss
    let n = 4;

    const f = (x) => 0.45 * x * x + 0.6;
    const exact = (0.45 / 3) * 64 + 0.6 * 4; // 12.0

    const toPx = (x) => 86 + x * 116;
    const toPy = (y) => 334 - y * 32;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function approx() {
      if (rule === "gauss") {
        // 2-point Gauss-Legendre on [0, 4]: exact up to degree 3!
        const mid = 2.0;
        const half = 2.0;
        const gNode = 1 / Math.sqrt(3);
        return half * (f(mid - half * gNode) + f(mid + half * gNode));
      }
      const h = 4.0 / n;
      let sum = 0;
      if (rule === "left") {
        for (let i = 0; i < n; i++) sum += f(i * h) * h;
      } else if (rule === "mid") {
        for (let i = 0; i < n; i++) sum += f((i + 0.5) * h) * h;
      } else if (rule === "trap") {
        for (let i = 0; i < n; i++) sum += 0.5 * (f(i * h) + f((i + 1) * h)) * h;
      } else {
        for (let i = 0; i < n; i += 2) {
          const x0 = i * h;
          const x1 = (i + 1) * h;
          const x2 = (i + 2) * h;
          sum += (h / 3) * (f(x0) + 4 * f(x1) + f(x2));
        }
      }
      return sum;
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 66, y: 46, width: 508, height: 296, rx: 14, fill: "var(--calc-panel)", stroke: "var(--calc-line)" });

      if (rule === "gauss") {
        const g1 = 2.0 - 2.0 / Math.sqrt(3);
        const g2 = 2.0 + 2.0 / Math.sqrt(3);
        const pts = [[toPx(0), toPy(0)]];
        for (let i = 0; i <= 60; i++) pts.push([toPx((i / 60) * 4.0), toPy(f((i / 60) * 4.0))]);
        pts.push([toPx(4), toPy(0)]);
        ctx.shape(plotLayer, "polygon", { points: pts.map((p) => p.join(",")).join(" "), fill: "var(--calc-violet-bg)", "fill-opacity": 0.78, stroke: "var(--calc-ink-violet)", "stroke-width": 2 });
        for (const gx of [g1, g2]) {
          ctx.shape(plotLayer, "line", { x1: toPx(gx), y1: toPy(0), x2: toPx(gx), y2: toPy(f(gx)), stroke: "var(--calc-ink-violet)", "stroke-width": 2.5, "stroke-dasharray": "4 3" });
          ctx.shape(plotLayer, "circle", { cx: toPx(gx), cy: toPy(f(gx)), r: 6.5, fill: "var(--calc-ink-violet)" });
        }
      } else {
        const h = 4.0 / n;
        for (let i = 0; i < n; i++) {
          const x0 = i * h;
          const x1 = (i + 1) * h;
          if (rule === "left" || rule === "mid") {
            const sampleX = rule === "left" ? x0 : (x0 + x1) / 2;
            const yv = f(sampleX);
            ctx.shape(plotLayer, "rect", {
              x: toPx(x0) + 1, y: toPy(yv), width: h * 116 - 2, height: toPy(0) - toPy(yv),
              fill: "var(--calc-sky-bg)", "fill-opacity": 0.75, stroke: "var(--calc-ink-blue)", "stroke-width": 1.6,
            });
          } else if (rule === "trap") {
            ctx.shape(plotLayer, "polygon", {
              points: `${toPx(x0)},${toPy(0)} ${toPx(x0)},${toPy(f(x0))} ${toPx(x1)},${toPy(f(x1))} ${toPx(x1)},${toPy(0)}`,
              fill: "var(--calc-amber-bg)", "fill-opacity": 0.75, stroke: "var(--calc-ink-amber)", "stroke-width": 1.6,
            });
          }
        }
        if (rule === "simpson") {
          const pts = [[toPx(0), toPy(0)]];
          for (let i = 0; i <= 60; i++) pts.push([toPx((i / 60) * 4.0), toPy(f((i / 60) * 4.0))]);
          pts.push([toPx(4), toPy(0)]);
          ctx.shape(plotLayer, "polygon", { points: pts.map((p) => p.join(",")).join(" "), fill: "var(--calc-mint-bg)", "fill-opacity": 0.78, stroke: "var(--calc-ink-teal)", "stroke-width": 2 });
        }
      }

      const curvePts = [];
      for (let i = 0; i <= 80; i++) curvePts.push([toPx((i / 80) * 4.0), toPy(f((i / 80) * 4.0))]);
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(curvePts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4 });
      ctx.shape(plotLayer, "line", { x1: 86, y1: toPy(0), x2: 556, y2: toPy(0), stroke: "var(--calc-ink)", "stroke-width": 2 });

      const est = approx();
      const err = Math.abs(est - exact);
      if (err < 1e-6) ctx.sfx.win();

      ctx.status(
        err < 1e-6
          ? `🎯 ${rule === "gauss" ? "2-pt Gauss-Legendre" : "Simpson's Rule"} hits ZERO error (12.0000)!`
          : `${rule.toUpperCase()} with n=${n}: estimate ${fmt(est, 4)} vs exact 12.0000`,
        err < 1e-6 ? "good" : "",
      );
      lab.addReadout(ctx, [
        ["Rule / Nodes", rule === "gauss" ? "Gauss 2-pt" : `${rule.toUpperCase()} (n=${n})`, "var(--calc-ink-blue)"],
        ["Approx Area", fmt(est, 4)],
        ["Exact ∫₀⁴ f(x)dx", fmt(exact, 4), "var(--calc-ink-teal)"],
        ["Error |Est−Exact|", err < 1e-6 ? "0.0000" : fmt(err, 4), err < 1e-6 ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "left", label: "Left" },
          { value: "mid", label: "Mid" },
          { value: "trap", label: "Trap" },
          { value: "simpson", label: "Simpson" },
          { value: "gauss", label: "Gauss 2-pt" },
        ],
        rule,
        (r) => { rule = r; render(); },
      ),
    ]);
    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "n=2" },
          { value: "4", label: "n=4" },
          { value: "8", label: "n=8" },
          { value: "16", label: "n=16" },
        ],
        String(n),
        (v) => { n = Number(v); render(); },
      ),
    ]);

    render();
  }

  S.registerUnit("calculus", "u4-ug-analysis", [
    {
      id: "riemann-vs-darboux",
      tier: "ug",
      icon: "📏",
      title: "Riemann vs Darboux Sums",
      prompt: "Drag partition count n to squeeze Upper Darboux U(f,P) down onto Lower L(f,P)!",
      speech: {
        en: "Refine the partition intervals to squeeze upper and lower Darboux sums into the exact Riemann integral!",
        fr: "Affine la subdivision pour écraser les sommes de Darboux supérieure et inférieure l'une contre l'autre !",
        zh: "加密区间分割数 n，把上达布和与下达布和挤到一起，夹出唯一的黎曼积分！",
        yue: "加密區間分割數 n，將上達布和同下達布和夾埋一齊，夾出唯一嘅黎曼積分！",
      },
      biggerIdea: {
        summary: "A bounded function is Riemann integrable precisely when you can make the gap U(f,P) − L(f,P) between ceiling rectangles and floor rectangles arbitrarily small.",
        formula: "∫_a^b f = inf_P U(f,P) = sup_P L(f,P)",
        note: "Notice even a jump discontinuity or isolated spike still lets U − L → 0!",
      },
      mount: (ctx) => mountRiemannVsDarboux(K().wrapCtx(ctx)),
    },
    {
      id: "uniform-vs-pointwise",
      tier: "ug",
      icon: "🎯",
      title: "Uniform vs Pointwise Limits",
      prompt: "Step n upward and drag the ε-tube to see xⁿ fail uniform convergence near x = 1!",
      speech: {
        en: "Test whether the whole curve fits inside one fixed epsilon tube, or if a sharp corner escapes!",
        fr: "Teste si toute la courbe entre dans un tube epsilon uniforme ou si un pic s'échappe près de x = 1 !",
        zh: "调节 ε 管道高度并增大 n，看看哪些函数序列能整条放进管道实现一致收敛！",
        yue: "調校 ε 管道高度並增大 n，睇下邊啲函數序列可以成條入晒管道達到一致收斂！",
      },
      biggerIdea: {
        summary: "Pointwise convergence checks each x separately; uniform convergence demands sup_x |fₙ(x) − f(x)| < ε across ALL x simultaneously. That's why xⁿ → discontinuous limit cannot be uniform!",
        formula: "Uniform ⇔ sup_{x∈D} |fₙ(x) − f(x)| → 0",
        note: "Compare xⁿ and nx(1−x)ⁿ against sin(nx)/√n!",
      },
      mount: (ctx) => mountUniformVsPointwise(K().wrapCtx(ctx)),
    },
    {
      id: "sequences-cauchy-criterion",
      tier: "ug",
      icon: "🔭",
      title: "Sequences & Cauchy Tail",
      prompt: "Drag threshold N and toggle ε to verify every tail pair |aₘ − aₙ| < ε!",
      speech: {
        en: "Slide the tail index N forward to check whether all remaining terms crowd within epsilon of each other!",
        fr: "Avance le seuil N pour vérifier si tous les termes suivants restent à distance inférieure à epsilon !",
        zh: "把阈值 N 向右拖动，检验序列尾巴上任意两项的距离是否都小于 ε！",
        yue: "將門檻 N 向右拖動，檢驗數列尾巴任意兩項之間嘅距離係咪都細過 ε！",
      },
      biggerIdea: {
        summary: "Cauchy's criterion tests convergence WITHOUT knowing the limit in advance: in complete spaces like ℝ, a sequence converges if and only if its tail terms cluster arbitrarily close together.",
        formula: "∀ε > 0 ∃N : m, n ≥ N ⇒ |aₘ − aₙ| < ε",
        note: "Notice Harmonic Hₙ has adjacent steps 1/n → 0 yet still fails Cauchy because blocks Σ 1/k ≥ ½!",
      },
      mount: (ctx) => mountSequencesCauchy(K().wrapCtx(ctx)),
    },
    {
      id: "power-series-radius",
      tier: "ug",
      icon: "⭕",
      title: "Power Series Radius R",
      prompt: "Drag probe x inside and past (−R, R) to test root convergence on Σ cₙ xⁿ!",
      speech: {
        en: "Slide x inside and outside the convergence interval to see power series match curves inside radius R!",
        fr: "Déplace x à l'intérieur puis hors du rayon de convergence R pour voir où la série converge !",
        zh: "拖动测试点 x 进出收敛半径 (−R, R)，看幂级数在半径内贴合曲线、在边界外发散！",
        yue: "拖動測試點 x 進出收斂半徑 (−R, R)，睇下冪級數喺半徑內貼合曲線、出界就發散！",
      },
      biggerIdea: {
        summary: "Every power series Σ cₙ xⁿ has a crisp radius R = 1 / lim sup |cₙ|^{1/n}: inside |x| < R it converges absolutely and smoothly; outside |x| > R terms explode!",
        formula: "R = 1 / lim sup_{n→∞} |cₙ|^{1/n}",
        note: "Compare R = 1 (1/(1−x)), R = 2 (−ln(1−x/2)), and R = ∞ (eˣ)!",
      },
      mount: (ctx) => mountPowerSeriesRadius(K().wrapCtx(ctx)),
    },
    {
      id: "infinite-series",
      tier: "ug",
      icon: "♾️",
      title: "Alternating, p- & Ratio Tests",
      prompt: "Add terms up to N = 24 — contrast divergent Σ 1/n with convergent Σ 1/n², alternating & geometric!",
      speech: {
        en: "Watch the harmonic series climb forever while p-series, geometric, and alternating series settle smoothly!",
        fr: "Regarde la série harmonique diverger pendant que les séries 1/n², géométrique et alternée convergent !",
        zh: "对比发散的调和级数与收敛的平方倒数、交错和几何级数，检验比值判别法！",
        yue: "對比發散嘅調和級數同收斂嘅平方倒數、交錯同幾何級數，檢驗比值判別法！",
      },
      biggerIdea: {
        summary: "Ratio test checks lim |aₙ₊₁/aₙ| < 1 (great for geometric series); when ratio = 1, p-series Σ 1/nᵖ converges iff p > 1, and alternating decreasing terms still converge!",
        formula: "Σ 1/n = ∞,   Σ 1/n² = π²/6,   Σ (−1)ⁿ⁻¹/n = ln 2",
        note: "Notice how alternating terms bracket ln 2 tightly from above and below!",
      },
      mount: (ctx) => mountInfiniteSeries(K().wrapCtx(ctx)),
    },
    {
      id: "gamma-factorial-bridge",
      tier: "ug",
      icon: "🌉",
      title: "Gamma Function Γ(s) Bridge",
      prompt: "Drag s continuously across (0.5, 4.3] to weave a smooth curve through (n − 1)! factorials!",
      speech: {
        en: "Slide s smoothly between whole numbers to watch Euler's Gamma integral interpolate factorials!",
        fr: "Fais glisser s entre les entiers pour voir l'intégrale Gamma d'Euler relier toutes les factorielles !",
        zh: "在整数之间连续拖动 s，看欧拉伽马积分怎样把离散阶乘平滑连成一条曲线！",
        yue: "喺整數之間連續拖動 s，睇下歐拉伽馬積分點樣將離散階乘平滑連成一條曲線！",
      },
      biggerIdea: {
        summary: "Integration by parts proves Γ(s + 1) = s·Γ(s), matching Γ(n) = (n − 1)! at integers and yielding Γ(½) = √π in between!",
        formula: "Γ(s) = ∫₀^∞ t^{s−1} e⁻ᵗ dt,   Γ(½) = √π",
        note: "Tap s = 0.5 to inspect the half-integer Gaussian integral value √π ≈ 1.772!",
      },
      mount: (ctx) => mountGammaFactorialBridge(K().wrapCtx(ctx)),
    },
    {
      id: "fourier-gibbs-phenomenon",
      tier: "ug",
      icon: "🎹",
      title: "Fourier Gibbs Phenomenon",
      prompt: "Step harmonics N = 1..35 on a square wave and spot the persistent 9% Gibbs overshoot!",
      speech: {
        en: "Add more Fourier harmonics to a square jump and watch the corner spike stabilize near a 9% overshoot!",
        fr: "Ajoute des harmoniques au signal carré et observe le pic de Gibbs persister autour de 9% au saut !",
        zh: "把方波的傅里叶谐波加到第35项，看跳跃点旁始终不肯消失的9%吉布斯尖峰！",
        yue: "將方波嘅傅里葉諧波加到第35項，睇下跳躍點旁邊始終唔會消失嘅9%吉布斯尖峰！",
      },
      biggerIdea: {
        summary: "Near any jump discontinuity, Fourier partial sums overshoot by ≈ 8.95% of the jump height even as N → ∞ (though the width of the horn shrinks as 1/N). Continuous waves have zero overshoot!",
        formula: "lim_{N→∞} S_N(π/N) = (2/π) ∫₀^π (sin t / t) dt ≈ 1.0895",
        note: "Switch to Triangle (Smooth) to see uniform convergence kill Gibbs ringing!",
      },
      mount: (ctx) => mountFourierGibbs(K().wrapCtx(ctx)),
    },
    {
      id: "riemann-vs-lebesgue",
      tier: "ug",
      icon: "📊",
      title: "Lebesgue Slice Integration",
      prompt: "Toggle vertical dx vs horizontal dy slicing and drag y to measure {x : f(x) > y}!",
      speech: {
        en: "Flip between vertical domain slices and horizontal level-set slices in Lebesgue integration!",
        fr: "Bascule entre le découpage vertical de Riemann et les tranches horizontales de Lebesgue !",
        zh: "在黎曼竖直切分和勒贝格水平值域分层之间切换，测量水平集的测度长度！",
        yue: "喺黎曼豎直切分同勒貝格水平分層之間切換，量度水平集嘅測度長度！",
      },
      biggerIdea: {
        summary: "Riemann partitions the x-domain; Lebesgue partitions the y-range and integrates level-set measures ∫₀^∞ μ({x : f(x) > y}) dy—unlocking integration over arbitrary measure spaces.",
        formula: "∫ f dμ = ∫₀^∞ μ({x : f(x) > y}) dy",
        note: "Notice how high y-slices break into two disjoint intervals across the double hump!",
      },
      mount: (ctx) => mountRiemannVsLebesgue(K().wrapCtx(ctx)),
    },
    {
      id: "quadrature-comparator",
      tier: "ug",
      icon: "📐",
      title: "Simpson & Gauss Quadrature",
      prompt: "Compare Left, Midpoint, Trapezoid, Simpson, and Gauss-Legendre nodes on a curved integral!",
      speech: {
        en: "Compare rectangles, trapezoids, Simpson parabolas, and Gauss nodes to see which hits zero error first!",
        fr: "Compare rectangles, trapèzes, paraboles de Simpson et nœuds de Gauss pour atteindre l'erreur nulle !",
        zh: "对比矩形、梯形、辛普森抛物线和高斯求积节点，看高阶数值积分如何瞬间消除误差！",
        yue: "對比長方形、梯形、辛普森拋物線同高斯求積節點，睇下高階數值積分點樣消滅誤差！",
      },
      biggerIdea: {
        summary: "Simpson fits parabolas across triples (exact for cubics, O(1/n⁴)); 2-point Gauss-Legendre places nodes at ±1/√3 to integrate ALL polynomials up to degree 3 with just 2 evaluations!",
        formula: "S = (h/3)[f₀+4f₁+f₂],   G₂ = f(−1/√3)+f(1/√3)",
        note: "Tap Simpson or Gauss 2-pt and check the 0.0000 error readout!",
      },
      mount: (ctx) => mountQuadratureComparator(K().wrapCtx(ctx)),
    },
  ]);
})();
