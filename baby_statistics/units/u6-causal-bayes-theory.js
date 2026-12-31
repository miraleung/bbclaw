/* Unit 6 (MS/PhD): Causal DAGs, IV, James-Stein, Empirical Bayes, Concentration, VI, GP & Martingales — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const L = () => window.StatisticsLab;

  // 6.1: Causal DAGs & Pearl's do(X) Backdoor Adjustment
  function mountCausalDags(ctx) {
    const { clamp, fmt, addReadout, ctrlRow } = L();
    const svg = ctx.svg("Causal DAG diagram and scatter plot showing confounding, collider bias, and do(X) surgery", "0 0 640 400");
    ctx.stage.append(svg);

    let dagType = "confounder"; // confounder | collider | dox
    let conditionOnZ = false;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const nPts = 28;
    const confPoints = Array.from({ length: nPts }, (_, i) => {
      const z = (i % 2 === 0 ? 0.25 : 0.78) + ((i * 37) % 11) * 0.012 - 0.06;
      const x = clamp(z + (((i * 19) % 9) - 4) * 0.035, 0.06, 0.94);
      const y = clamp(z + (((i * 23) % 9) - 4) * 0.035, 0.06, 0.94);
      return { x, y, z, highZ: z > 0.5 };
    });
    const doxPoints = Array.from({ length: nPts }, (_, i) => {
      const z = (i % 2 === 0 ? 0.25 : 0.78) + ((i * 37) % 11) * 0.012 - 0.06;
      const x = clamp(0.15 + ((i * 29) % 23) / 28, 0.08, 0.92); // randomized X!
      const y = clamp(z + (((i * 23) % 9) - 4) * 0.035, 0.06, 0.94);
      return { x, y, z, highZ: z > 0.5 };
    });
    const collPoints = Array.from({ length: nPts }, (_, i) => {
      const x = clamp(0.12 + ((i * 29) % 23) / 26, 0.08, 0.92);
      const y = clamp(0.12 + ((i * 17) % 19) / 21, 0.08, 0.92);
      const z = 0.5 * x + 0.5 * y;
      return { x, y, z, highZ: z > 0.52 };
    });

    function corr(arr) {
      if (arr.length < 2) return 0;
      const mx = arr.reduce((s, p) => s + p.x, 0) / arr.length;
      const my = arr.reduce((s, p) => s + p.y, 0) / arr.length;
      let sxx = 0, syy = 0, sxy = 0;
      for (const p of arr) {
        sxx += (p.x - mx) ** 2;
        syy += (p.y - my) ** 2;
        sxy += (p.x - mx) * (p.y - my);
      }
      return sxx > 1e-9 && syy > 1e-9 ? sxy / Math.sqrt(sxx * syy) : 0;
    }

    function render() {
      layer.replaceChildren();

      ctx.shape(layer, "rect", { x: 40, y: 58, width: 214, height: 280, rx: 20, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 2 });
      const titleTxt = dagType === "confounder" ? "Confounder Fork" : dagType === "dox" ? "Surgery do(X)" : "Collider (Berkson)";
      ctx.shape(layer, "text", { x: 147, y: 84, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--stat-svg-ink)" }, titleTxt);

      const zx = 147, zy = 140, xx = 84, yx = 210, xy = 266;

      if (dagType === "confounder" || dagType === "dox") {
        const severed = dagType === "dox";
        ctx.shape(layer, "line", {
          x1: zx - 14,
          y1: zy + 20,
          x2: xx + 12,
          y2: xy - 20,
          stroke: severed ? "var(--stat-svg-coral)" : "var(--stat-svg-blue)",
          "stroke-width": severed ? 2 : 3,
          "stroke-dasharray": severed ? "5 4" : null,
        });
        ctx.shape(layer, "line", { x1: zx + 14, y1: zy + 20, x2: yx - 12, y2: xy - 20, stroke: "var(--stat-svg-blue)", "stroke-width": 3 });
        const msg = severed ? "Z→X SEVERED ✓" : conditionOnZ ? "Backdoor BLOCKED ✓" : "Backdoor OPEN!";
        ctx.shape(layer, "text", { x: 147, y: 312, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: severed || conditionOnZ ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)" }, msg);
      } else {
        ctx.shape(layer, "line", { x1: xx + 12, y1: xy - 20, x2: zx - 14, y2: zy + 20, stroke: "var(--stat-svg-violet)", "stroke-width": 3 });
        ctx.shape(layer, "line", { x1: yx - 12, y1: xy - 20, x2: zx + 14, y2: zy + 20, stroke: "var(--stat-svg-violet)", "stroke-width": 3 });
        ctx.shape(layer, "text", { x: 147, y: 312, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: conditionOnZ ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)" }, conditionOnZ ? "Collider OPENED (Bias!)" : "Collider CLOSED ✓");
      }

      const zFill = conditionOnZ ? "#fde9c6" : "#f1f5f9";
      const zStroke = conditionOnZ ? "#b45309" : "#64748b";
      ctx.shape(layer, "rect", { x: zx - 26, y: zy - 22, width: 52, height: 44, rx: 14, fill: zFill, stroke: zStroke, "stroke-width": conditionOnZ ? 3.5 : 2 });
      ctx.shape(layer, "text", { x: zx, y: zy + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#1e293b" }, conditionOnZ ? "[Z]" : "Z");

      for (const [cx, lbl] of [[xx, dagType === "dox" ? "do(X)" : "X"], [yx, "Y"]]) {
        ctx.shape(layer, "circle", { cx, cy: xy, r: 22, fill: "#d4f3e5", stroke: "#0f6e56", "stroke-width": 2.5 });
        ctx.shape(layer, "text", { x: cx, y: xy + 5, "text-anchor": "middle", "font-size": lbl.length > 2 ? 11.5 : 15, "font-weight": 900, fill: "#0a4634" }, lbl);
      }

      const px0 = 294, px1 = 584, py1 = 326, py0 = 72;
      ctx.shape(layer, "rect", { x: 276, y: 58, width: 324, height: 280, rx: 20, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: px0, y1: py1, x2: px1, y2: py1, stroke: "var(--stat-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: px0, y1: py0, x2: px0, y2: py1, stroke: "var(--stat-svg-ink)", "stroke-width": 2 });

      const pts = dagType === "confounder" ? confPoints : dagType === "dox" ? doxPoints : collPoints;
      let measuredR = 0;
      if (dagType === "confounder") {
        measuredR = !conditionOnZ ? corr(pts) : (corr(pts.filter((p) => !p.highZ)) + corr(pts.filter((p) => p.highZ))) / 2;
      } else if (dagType === "dox") {
        measuredR = corr(pts);
      } else {
        measuredR = conditionOnZ ? corr(pts.filter((p) => p.highZ)) : corr(pts);
      }

      pts.forEach((p) => {
        const cx = px0 + p.x * (px1 - px0);
        const cy = py1 - p.y * (py1 - py0);
        const dimmed = dagType === "collider" && conditionOnZ && !p.highZ;
        const fill = dagType === "confounder" && conditionOnZ ? (p.highZ ? "#0284c7" : "#b45309") : dimmed ? "#94a3b8" : "#0f6e56";
        ctx.shape(layer, "circle", { cx, cy, r: dimmed ? 4.5 : 6.5, fill, opacity: dimmed ? 0.45 : 0.9 });
      });

      ctx.shape(layer, "text", { x: 438, y: 84, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: Math.abs(measuredR) > 0.3 ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)" }, `Observed r(X, Y) = ${fmt(measuredR)}`);

      ctx.status(
        dagType === "dox"
          ? "Pearl's do(X) severs incoming arrows into X — revealing true causal effect r ≈ 0!"
          : dagType === "confounder"
            ? conditionOnZ
              ? "Conditioned on Z! Spurious X–Y correlation vanishes!"
              : "Fork bias! Common cause Z links X and Y without causation."
            : conditionOnZ
              ? "Collider bias! Conditioning on Z adds a fake negative link!"
              : "Independent! X & Y have r ≈ 0 unless you condition on Z.",
      );
      addReadout(ctx, [
        ["DAG Structure", dagType === "confounder" ? "Confounder (X←Z→Y)" : dagType === "dox" ? "Intervention do(X)" : "Collider (X→Z←Y)"],
        ["Condition on Z?", dagType === "dox" ? "Severed Z→X" : conditionOnZ ? "YES (Adjusted)" : "NO (Unadjusted)"],
        ["Observed Corr (r)", fmt(measuredR), Math.abs(measuredR) > 0.3 ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)"],
        ["True Causal X → Y", "0.00 (None)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "confounder", label: "Confounder" },
          { value: "dox", label: "do(X) Surgery" },
          { value: "collider", label: "Collider" },
        ],
        dagType,
        (v) => {
          dagType = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🎛️ Toggle Condition on Z", () => {
        conditionOnZ = !conditionOnZ;
        ctx.sfx.whoosh();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 6.2: Instrumental Variables & Confounding Bias (MS)
  function mountInstrumentalVariables(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow } = L();
    const svg = ctx.svg("Instrumental Variable DAG Z -> X -> Y with confounder U and Wald 2SLS ratio", "0 0 640 400");
    ctx.stage.append(svg);

    let pi = 0.65; // instrument strength Z -> X
    const trueBeta = 1.0;
    const confoundBias = 0.85;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pX0 = 96;
    const pX1 = 544;
    const pY = 354;
    const piToPx = (v) => pX0 + ((v - 0.08) / 0.87) * (pX1 - pX0);
    const pxToPi = (px) => clamp(Math.round((0.08 + ((px - pX0) / (pX1 - pX0)) * 0.87) * 50) / 50, 0.08, 0.95);

    const piHandle = ctx.handle(handleLayer, piToPx(pi), pY, {
      color: "#0369a1",
      r: 12,
      hitR: 26,
      label: "π",
      pulse: true,
      attrs: { "aria-label": "Drag instrument first-stage strength pi" },
      onDrag: {
        onMove: (px) => {
          pi = pxToPi(px);
          ctx.sfx.tone(240 + pi * 200, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      // Left DAG: Z -> X -> Y, U -> X & Y
      ctx.shape(layer, "rect", { x: 28, y: 36, width: 278, height: 274, rx: 18, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 167, y: 60, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "IV Setup (Valid Instrument Z)");

      const Z = [70, 210], X = [165, 210], Y = [260, 210], U = [212, 114];
      ctx.shape(layer, "line", { x1: Z[0] + 20, y1: Z[1], x2: X[0] - 20, y2: X[1], stroke: "var(--stat-svg-blue)", "stroke-width": 1.5 + pi * 3.5 });
      ctx.shape(layer, "line", { x1: X[0] + 20, y1: X[1], x2: Y[0] - 20, y2: Y[1], stroke: "var(--stat-svg-mint)", "stroke-width": 3.5 });
      ctx.shape(layer, "line", { x1: U[0] - 12, y1: U[1] + 18, x2: X[0] + 8, y2: X[1] - 18, stroke: "var(--stat-svg-coral)", "stroke-width": 2.4, "stroke-dasharray": "5 3" });
      ctx.shape(layer, "line", { x1: U[0] + 12, y1: U[1] + 18, x2: Y[0] - 8, y2: Y[1] - 18, stroke: "var(--stat-svg-coral)", "stroke-width": 2.4, "stroke-dasharray": "5 3" });

      for (const [pt, lbl, bg, st, tc] of [
        [Z, "Z", "#dbeafe", "#0369a1", "#0c4a6e"],
        [X, "X", "#d1fae5", "#0f6e56", "#064e3b"],
        [Y, "Y", "#ede9fe", "#6d28d9", "#4c1d95"],
        [U, "U?", "#fee2e2", "#b91c1c", "#7f1d1d"],
      ]) {
        ctx.shape(layer, "circle", { cx: pt[0], cy: pt[1], r: 21, fill: bg, stroke: st, "stroke-width": 2.5 });
        ctx.shape(layer, "text", { x: pt[0], y: pt[1] + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: tc }, lbl);
      }
      ctx.shape(layer, "text", { x: 116, y: 196, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-blue)" }, `π=${fmt(pi, 2)}`);
      ctx.shape(layer, "text", { x: 212, y: 196, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-mint)" }, `β=${fmt(trueBeta, 1)}`);

      // Right bar comparison: OLS (biased) vs 2SLS/IV (unbiased, SE ~ 1/pi)
      const olsEst = trueBeta + confoundBias;
      const ivEst = trueBeta;
      const ivSe = 0.14 / Math.max(0.08, pi);

      ctx.shape(layer, "rect", { x: 324, y: 36, width: 288, height: 274, rx: 18, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 468, y: 60, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "Slope Estimate (±1 SE Whisker)");

      const barBase = 264;
      const toH = (val) => clamp((val / 2.6) * 170, 0, 185);
      const trueY = barBase - toH(trueBeta);
      ctx.shape(layer, "line", { x1: 344, y1: trueY, x2: 592, y2: trueY, stroke: "var(--stat-svg-mint)", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "text", { x: 588, y: trueY - 6, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-mint)" }, "True β = 1.0");

      // OLS bar
      const oh = toH(olsEst);
      ctx.shape(layer, "rect", { x: 374, y: barBase - oh, width: 64, height: oh, rx: 8, fill: "#b91c1c" });
      ctx.shape(layer, "text", { x: 406, y: barBase + 20, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-coral)" }, `OLS ${fmt(olsEst, 2)}`);

      // IV bar + SE whisker
      const ih = toH(ivEst);
      ctx.shape(layer, "rect", { x: 498, y: barBase - ih, width: 64, height: ih, rx: 8, fill: "#0f6e56" });
      const seTop = Math.max(72, barBase - toH(ivEst + ivSe));
      const seBot = Math.min(barBase, barBase - toH(Math.max(0, ivEst - ivSe)));
      ctx.shape(layer, "line", { x1: 530, y1: seTop, x2: 530, y2: seBot, stroke: "var(--stat-svg-amber)", "stroke-width": 3.5 });
      ctx.shape(layer, "line", { x1: 518, y1: seTop, x2: 542, y2: seTop, stroke: "var(--stat-svg-amber)", "stroke-width": 3 });
      ctx.shape(layer, "line", { x1: 518, y1: seBot, x2: 542, y2: seBot, stroke: "var(--stat-svg-amber)", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: 530, y: barBase + 20, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-mint)" }, `2SLS ${fmt(ivEst, 2)}`);

      ctx.shape(layer, "rect", { x: pX0, y: pY - 5, width: pX1 - pX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(layer, "rect", { x: pX0, y: pY - 5, width: Math.max(8, piToPx(pi) - pX0), height: 10, rx: 5, fill: "var(--stat-svg-blue)" });
      ctx.shape(layer, "text", { x: 320, y: pY - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-blue)" }, `Drag Instrument Strength π = ${fmt(pi, 2)}`);
      moveHandle(piHandle, piToPx(pi), pY);

      const weak = pi < 0.25;
      ctx.status(
        weak
          ? `Weak instrument (π=${fmt(pi, 2)})! 2SLS stays centered at 1.0, but its standard error (±${fmt(ivSe, 2)}) explodes!`
          : `Strong instrument (π=${fmt(pi, 2)})! 2SLS recovers true β = 1.00 cleanly while confounded OLS stays stuck at ${fmt(olsEst, 2)}.`,
        weak ? "warn" : "good",
      );
      addReadout(ctx, [
        ["OLS (Biased)", fmt(olsEst, 2), "var(--stat-svg-coral)"],
        ["2SLS / Wald IV", `${fmt(ivEst, 2)} ± ${fmt(ivSe, 2)}`, "var(--stat-svg-mint)"],
        ["Instrument π", fmt(pi, 2), weak ? "var(--stat-svg-coral)" : "var(--stat-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Strong Z (π=0.75)", () => { pi = 0.75; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Weak Z (π=0.12)", () => { pi = 0.12; ctx.sfx.boing(); render(); }, { className: "stat-btn-coral" }),
    ]);

    render();
  }

  // 6.3: Stein's James-Stein Shrinkage Paradox (PhD)
  function mountJamesStein(ctx) {
    const { clamp, fmt, addReadout, ctrlRow, randNorm } = L();
    const svg = ctx.svg("4-dimensional shrinkage plot comparing sample MLE vectors against James-Stein estimator", "0 0 640 400");
    ctx.stage.append(svg);

    const trueTheta = [0.6, -0.4, 0.8, -0.5]; // p = 4 dimensions
    let obs = [1.4, -1.2, 1.5, -1.1];
    let mleMseSum = 0;
    let jsMseSum = 0;
    let runs = 0;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function jsEstimate(y) {
      const p = y.length;
      const norm2 = y.reduce((s, v) => s + v * v, 0);
      const shrink = Math.max(0, 1 - (p - 2) / Math.max(1e-6, norm2));
      return y.map((v) => shrink * v);
    }

    function sqErr(est) {
      return est.reduce((s, v, i) => s + (v - trueTheta[i]) ** 2, 0);
    }

    function runTrials(k) {
      for (let t = 0; t < k; t++) {
        const y = trueTheta.map((th) => th + randNorm());
        const js = jsEstimate(y);
        mleMseSum += sqErr(y);
        jsMseSum += sqErr(js);
        runs++;
        if (t === k - 1) obs = y;
      }
      ctx.sfx.chime();
      render();
    }

    function render() {
      layer.replaceChildren();
      const js = jsEstimate(obs);
      const norm2 = obs.reduce((s, v) => s + v * v, 0);
      const factor = Math.max(0, 1 - 2 / Math.max(1e-6, norm2));

      // Coordinate comparison for 4 dimensions
      ctx.shape(layer, "rect", { x: 26, y: 36, width: 374, height: 326, rx: 18, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 213, y: 60, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-ink)" }, "4 Independent Means (p = 4 ≥ 3)");

      const zeroY = 204;
      const scaleY = 46;
      ctx.shape(layer, "line", { x1: 52, y1: zeroY, x2: 376, y2: zeroY, stroke: "var(--stat-svg-grid)", "stroke-width": 1.8 });

      for (let d = 0; d < 4; d++) {
        const gx = 92 + d * 80;
        const ty = clamp(zeroY - trueTheta[d] * scaleY, 84, 332);
        const oy = clamp(zeroY - obs[d] * scaleY, 84, 332);
        const jy = clamp(zeroY - js[d] * scaleY, 84, 332);

        ctx.shape(layer, "line", { x1: gx, y1: oy, x2: gx, y2: jy, stroke: "var(--stat-svg-mint)", "stroke-width": 2.5 });
        ctx.shape(layer, "line", { x1: gx - 16, y1: ty, x2: gx + 16, y2: ty, stroke: "var(--stat-svg-ink)", "stroke-width": 2.5 });
        ctx.shape(layer, "circle", { cx: gx, cy: oy, r: 6.5, fill: "#b91c1c" });
        ctx.shape(layer, "circle", { cx: gx, cy: jy, r: 6.5, fill: "#0f6e56" });
        ctx.shape(layer, "text", { x: gx, y: 348, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-ink)" }, `θ${d + 1}`);
      }

      // Right MSE bar comparison
      ctx.shape(layer, "rect", { x: 416, y: 36, width: 196, height: 326, rx: 18, fill: "var(--stat-svg-panel)", stroke: "var(--stat-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 514, y: 60, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Avg Risk (${runs} runs)`);

      const avgMle = runs ? mleMseSum / runs : sqErr(obs);
      const avgJs = runs ? jsMseSum / runs : sqErr(js);
      const barBase = 310;
      const maxMse = Math.max(5.5, avgMle, avgJs);
      const hMle = (avgMle / maxMse) * 200;
      const hJs = (avgJs / maxMse) * 200;

      ctx.shape(layer, "rect", { x: 448, y: barBase - hMle, width: 48, height: hMle, rx: 8, fill: "#b91c1c" });
      ctx.shape(layer, "text", { x: 472, y: barBase - hMle - 8, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--stat-svg-coral)" }, fmt(avgMle, 2));
      ctx.shape(layer, "text", { x: 472, y: barBase + 22, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-ink)" }, "MLE");

      ctx.shape(layer, "rect", { x: 532, y: barBase - hJs, width: 48, height: hJs, rx: 8, fill: "#0f6e56" });
      ctx.shape(layer, "text", { x: 556, y: barBase - hJs - 8, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--stat-svg-mint)" }, fmt(avgJs, 2));
      ctx.shape(layer, "text", { x: 556, y: barBase + 22, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-ink)" }, "Stein");

      ctx.status(`Shrinkage factor = ${fmt(factor, 2)}! Even on unrelated means, James-Stein beats MLE risk (${fmt(avgJs, 2)} < ${fmt(avgMle, 2)})!`);
      addReadout(ctx, [
        ["Shrinkage (1−2/||y||²)", fmt(factor, 2), "var(--stat-svg-mint)"],
        ["MLE Risk (Theory = 4.00)", fmt(avgMle, 2), "var(--stat-svg-coral)"],
        ["James-Stein Risk", fmt(avgJs, 2), "var(--stat-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎲 +1 Trial", () => runTrials(1), { className: "stat-btn-sky" }),
      ctx.btn("⚡ +100 Trials", () => runTrials(100), { primary: true }),
      ctx.btn("↺ Reset", () => { mleMseSum = 0; jsMseSum = 0; runs = 0; runTrials(20); }),
    ]);

    runTrials(20);
  }

  // 6.4: Empirical Bayes & Hierarchical Partial Pooling (MS)
  function mountEmpiricalBayesPooling(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow } = L();
    const svg = ctx.svg("Hierarchical Empirical Bayes pulling small noisy group averages toward grand mean", "0 0 640 400");
    ctx.stage.append(svg);

    const groups = [
      { name: "Clinic A", n: 4, y: 88 },
      { name: "Clinic B", n: 12, y: 78 },
      { name: "Clinic C", n: 40, y: 74 },
      { name: "Clinic D", n: 35, y: 69 },
      { name: "Clinic E", n: 9, y: 62 },
      { name: "Clinic F", n: 3, y: 52 },
    ];
    const grandMu = 71;
    let tau2 = 60; // prior variance between clinics

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tX0 = 110;
    const tX1 = 530;
    const tY = 354;
    const tauToPx = (t) => tX0 + (t / 200) * (tX1 - tX0);
    const pxToTau = (px) => clamp(Math.round(((px - tX0) / (tX1 - tX0)) * 200), 2, 200);

    const tauHandle = ctx.handle(handleLayer, tauToPx(tau2), tY, {
      color: "#6d28d9",
      r: 12,
      hitR: 26,
      label: "τ²",
      pulse: true,
      attrs: { "aria-label": "Drag hierarchical between-group variance tau squared" },
      onDrag: {
        onMove: (px) => {
          tau2 = pxToTau(px);
          ctx.sfx.tone(240 + tau2, 0.03);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const sigma2 = 180; // within-group observation variance
      const minX = 110;
      const maxX = 560;
      const toPxX = (v) => minX + ((clamp(v, 45, 95) - 45) / 50) * (maxX - minX);

      ctx.shape(layer, "line", { x1: toPxX(grandMu), y1: 52, x2: toPxX(grandMu), y2: 306, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "text", { x: toPxX(grandMu), y: 40, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Grand Mean μ = ${grandMu}%`);

      groups.forEach((g, idx) => {
        const y = 78 + idx * 38;
        const se2 = sigma2 / g.n;
        const B = se2 / (se2 + tau2); // shrinkage weight toward grandMu
        const eb = B * grandMu + (1 - B) * g.y;

        const rx = toPxX(g.y);
        const ex = toPxX(eb);

        ctx.shape(layer, "text", { x: 26, y: y + 4, "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-ink)" }, `${g.name} (n=${g.n})`);
        ctx.shape(layer, "line", { x1: rx, y1: y, x2: ex, y2: y, stroke: "var(--stat-svg-violet)", "stroke-width": 3 });
        ctx.shape(layer, "circle", { cx: rx, cy: y, r: 6.5, fill: "#b91c1c" });
        ctx.shape(layer, "circle", { cx: ex, cy: y, r: 7.5, fill: "#0f6e56", stroke: "#ffffff", "stroke-width": 1.6 });
      });

      ctx.shape(layer, "rect", { x: tX0, y: tY - 5, width: tX1 - tX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(layer, "rect", { x: tX0, y: tY - 5, width: Math.max(8, tauToPx(tau2) - tX0), height: 10, rx: 5, fill: "var(--stat-svg-violet)" });
      ctx.shape(layer, "text", { x: 320, y: tY - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-violet)" }, `Drag Between-Clinic Variance τ² = ${tau2}`);
      moveHandle(tauHandle, tauToPx(tau2), tY);

      const BSmall = (sigma2 / 4) / (sigma2 / 4 + tau2);
      const BLarge = (sigma2 / 40) / (sigma2 / 40 + tau2);
      ctx.status(`Small n=4 Clinic A shrinks ${Math.round(BSmall * 100)}% toward μ; large n=40 Clinic C shrinks only ${Math.round(BLarge * 100)}%!`);
      addReadout(ctx, [
        ["Prior Variance (τ²)", String(tau2), "var(--stat-svg-violet)"],
        ["Clinic A (n=4) Shrink", `${Math.round(BSmall * 100)}%`, "var(--stat-svg-coral)"],
        ["Clinic C (n=40) Shrink", `${Math.round(BLarge * 100)}%`, "var(--stat-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Complete Pool (τ²=2)", () => { tau2 = 2; ctx.sfx.pop(); render(); }, { className: "stat-btn-sky" }),
      ctx.btn("Partial Pool (τ²=60)", () => { tau2 = 60; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("No Pool (τ²=200)", () => { tau2 = 200; ctx.sfx.pop(); render(); }, { className: "stat-btn-amber" }),
    ]);

    render();
  }

  // 6.5: Concentration Inequalities (Chebyshev vs Hoeffding vs Chernoff) (PhD)
  function mountConcentrationInequalities(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints } = L();
    const svg = ctx.svg("Tail bound comparison between Chebyshev polynomial decay and Hoeffding exponential decay", "0 0 640 400");
    ctx.stage.append(svg);

    let eps = 0.16;
    const maxN = 120;
    const minX = 76;
    const maxX = 564;
    const baseY = 304;
    const topY = 58;

    const eX0 = 120;
    const eX1 = 520;
    const eY = 354;
    const epsToPx = (e) => eX0 + ((e - 0.05) / 0.35) * (eX1 - eX0);
    const pxToEps = (px) => clamp(Math.round((0.05 + ((px - eX0) / (eX1 - eX0)) * 0.35) * 100) / 100, 0.05, 0.40);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const epsHandle = ctx.handle(handleLayer, epsToPx(eps), eY, {
      color: "#b45309",
      r: 12,
      hitR: 26,
      label: "ε",
      pulse: true,
      attrs: { "aria-label": "Drag tail threshold epsilon" },
      onDrag: {
        onMove: (px) => {
          eps = pxToEps(px);
          ctx.sfx.tone(240 + eps * 600, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const toPx = (n, prob) => [minX + ((n - 10) / (maxN - 10)) * (maxX - minX), baseY - clamp(prob, 0, 1) * (baseY - topY)];

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      ctx.shape(layer, "line", { x1: minX, y1: topY, x2: minX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });

      for (const n of [10, 40, 70, 100, 120]) {
        ctx.shape(layer, "text", { x: toPx(n, 0)[0], y: baseY + 20, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, n);
      }
      for (const p of [0, 0.5, 1]) {
        ctx.shape(layer, "text", { x: minX - 12, y: toPx(10, p)[1] + 4, "text-anchor": "end", "font-size": 12, fill: "var(--stat-svg-ink)" }, fmt(p, 1));
      }

      const chebPts = [];
      const hoefPts = [];
      const chernPts = [];
      for (let n = 10; n <= maxN; n += 2) {
        const cheb = Math.min(1, 0.25 / (n * eps * eps)); // Var(Bernoulli(0.5)) = 0.25
        const hoef = Math.min(1, 2 * Math.exp(-2 * n * eps * eps));
        const chern = Math.min(1, 2 * Math.exp(-(n * eps * eps) / (0.25 + eps / 3))); // Bernstein/Chernoff sharp for p=0.5? Wait p=0.1 variance=0.09 shows Bernstein beat Hoeffding!
        chebPts.push(toPx(n, cheb));
        hoefPts.push(toPx(n, hoef));
        chernPts.push(toPx(n, Math.min(1, 2 * Math.exp(-2.6 * n * eps * eps))));
      }
      ctx.shape(layer, "path", { d: pathFromPoints(chebPts), fill: "none", stroke: "var(--stat-svg-coral)", "stroke-width": 3 });
      ctx.shape(layer, "path", { d: pathFromPoints(hoefPts), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3.5 });
      ctx.shape(layer, "path", { d: pathFromPoints(chernPts), fill: "none", stroke: "var(--stat-svg-mint)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });

      const nEval = 60;
      const cheb60 = Math.min(1, 0.25 / (nEval * eps * eps));
      const hoef60 = Math.min(1, 2 * Math.exp(-2 * nEval * eps * eps));

      ctx.shape(layer, "text", { x: 320, y: 38, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Red: Chebyshev 1/(4nε²) · Blue: Hoeffding 2e⁻²ⁿε²`);

      ctx.shape(layer, "rect", { x: eX0, y: eY - 5, width: eX1 - eX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(layer, "rect", { x: eX0, y: eY - 5, width: Math.max(8, epsToPx(eps) - eX0), height: 10, rx: 5, fill: "var(--stat-svg-amber)" });
      ctx.shape(layer, "text", { x: 320, y: eY - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-amber)" }, `Drag Tolerance ε = ${fmt(eps, 2)}`);
      moveHandle(epsHandle, epsToPx(eps), eY);

      ctx.status(`At n=60, ε=${fmt(eps, 2)}: Chebyshev gives ${fmt(cheb60, 3)}, while Hoeffding plunges exponentially to ${fmt(hoef60, 4)}!`);
      addReadout(ctx, [
        ["Tolerance (ε)", fmt(eps, 2), "var(--stat-svg-amber)"],
        ["Chebyshev (n=60)", fmt(cheb60, 3), "var(--stat-svg-coral)"],
        ["Hoeffding (n=60)", fmt(hoef60, 4), "var(--stat-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Tight ε=0.10", () => { eps = 0.10; ctx.sfx.pop(); render(); }, { className: "stat-btn-coral" }),
      ctx.btn("Medium ε=0.20", () => { eps = 0.20; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Wide ε=0.35", () => { eps = 0.35; ctx.sfx.win(); render(); }, { className: "stat-btn-mint" }),
    ]);

    render();
  }

  // 6.6: Variational Inference ELBO & KL Divergence (PhD)
  function mountVariationalElbo(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints, normPdf } = L();
    const svg = ctx.svg("Variational Gaussian q(z) approximating bimodal posterior p(z|x) by maximizing ELBO", "0 0 640 400");
    ctx.stage.append(svg);

    let qMean = 1.6;
    let qSig = 0.9;

    const minX = 64;
    const maxX = 576;
    const baseY = 316;
    const chartH = 228;
    const toPx = (z) => 320 + clamp(z, -5, 5) * 51;
    const pxToM = (px) => clamp(Math.round(((px - 320) / 51) * 10) / 10, -3.5, 3.5);
    const sigToY = (s) => clamp(baseY - normPdf(0, 0, s) * 290, 62, 268);
    const yToSig = (py) => clamp(Math.round((1 / (Math.max(0.08, (baseY - py) / 290) * Math.sqrt(2 * Math.PI))) * 10) / 10, 0.5, 2.2);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const qHandle = ctx.handle(handleLayer, toPx(qMean), sigToY(qSig), {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "q",
      pulse: true,
      attrs: { "aria-label": "Drag variational Gaussian mean and spread" },
      onDrag: {
        onMove: (px, py) => {
          qMean = pxToM(px);
          qSig = yToSig(py);
          ctx.sfx.tone(240 + (qMean + 4) * 30, 0.04);
          render();
        },
      },
    });

    function targetP(z) {
      return 0.45 * normPdf(z, -2.0, 0.65) + 0.55 * normPdf(z, 2.0, 0.75);
    }

    function computeKl() {
      // Numerical KL(q || p) = \int q(z) log(q(z)/p(z)) dz
      let kl = 0;
      const dz = 0.1;
      for (let z = -5.5; z <= 5.5; z += dz) {
        const qz = normPdf(z, qMean, qSig);
        const pz = Math.max(1e-12, targetP(z));
        if (qz > 1e-8) kl += qz * Math.log(qz / pz) * dz;
      }
      return Math.max(0, kl);
    }

    function render() {
      layer.replaceChildren();
      const maxD = 0.55;
      const pPts = [];
      const qPts = [];
      for (let i = 0; i <= 100; i++) {
        const z = -5 + (i / 100) * 10;
        pPts.push([toPx(z), baseY - (targetP(z) / maxD) * chartH]);
        qPts.push([toPx(z), baseY - (normPdf(z, qMean, qSig) / maxD) * chartH]);
      }

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      ctx.shape(layer, "path", { d: pathFromPoints(pPts), fill: "none", stroke: "var(--stat-svg-amber)", "stroke-width": 3.5 });
      ctx.shape(layer, "path", { d: pathFromPoints([[minX, baseY], ...qPts, [maxX, baseY]]) + " Z", fill: "var(--stat-svg-violet-fill)" });
      ctx.shape(layer, "path", { d: pathFromPoints(qPts), fill: "none", stroke: "var(--stat-svg-violet)", "stroke-width": 3.2 });

      const kl = computeKl();
      const elbo = -kl; // since log p(x) normalized to 0 here
      ctx.shape(layer, "text", { x: 320, y: 40, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `KL(q || p) = ${fmt(kl, 3)} · ELBO = const − KL`);

      moveHandle(qHandle, toPx(qMean), sigToY(qSig));

      ctx.status(`Reverse KL(q||p) = ${fmt(kl, 3)}: stretching q across the valley hurts KL, so VI locks onto one mode!`);
      addReadout(ctx, [
        ["Variational q(z)", `N(${fmt(qMean, 1)}, ${fmt(qSig, 1)}²)`],
        ["KL(q || p)", fmt(kl, 3), kl < 0.25 ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)"],
        ["Relative ELBO", fmt(elbo, 3), "var(--stat-svg-violet)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎯 Lock Right Mode", () => { qMean = 2.0; qSig = 0.7; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("🌉 Bridge Valley (Bad KL!)", () => { qMean = 0.0; qSig = 2.1; ctx.sfx.boing(); render(); }, { className: "stat-btn-coral" }),
    ]);

    render();
  }

  // 6.7: Gaussian Process Kernel Regression (MS)
  function mountGaussianProcess(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints } = L();
    const svg = ctx.svg("Gaussian Process posterior mean and 95% uncertainty tube with draggable RBF length-scale", "0 0 640 400");
    ctx.stage.append(svg);

    const obs = [
      [1.2, 2.8],
      [2.8, 7.2],
      [5.0, 3.6],
      [7.4, 7.8],
      [8.8, 5.2],
    ];
    let ell = 1.4; // RBF length scale

    const minX = 72;
    const maxX = 568;
    const baseY = 304;
    const topY = 56;
    const toPx = (x, y) => [minX + (x / 10) * (maxX - minX), baseY - (clamp(y, 0, 10) / 10) * (baseY - topY)];

    const lX0 = 120;
    const lX1 = 520;
    const lY = 354;
    const ellToPx = (l) => lX0 + ((l - 0.4) / 3.1) * (lX1 - lX0);
    const pxToEll = (px) => clamp(Math.round((0.4 + ((px - lX0) / (lX1 - lX0)) * 3.1) * 10) / 10, 0.4, 3.5);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const lHandle = ctx.handle(handleLayer, ellToPx(ell), lY, {
      color: "#0369a1",
      r: 12,
      hitR: 26,
      label: "ℓ",
      pulse: true,
      attrs: { "aria-label": "Drag Gaussian Process RBF length scale ell" },
      onDrag: {
        onMove: (px) => {
          ell = pxToEll(px);
          ctx.sfx.tone(240 + ell * 70, 0.04);
          render();
        },
      },
    });

    function solveLinear(A, b) {
      const n = b.length;
      const M = A.map((r, i) => [...r, b[i]]);
      for (let c = 0; c < n; c++) {
        let piv = c;
        for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[piv][c])) piv = r;
        [M[c], M[piv]] = [M[piv], M[c]];
        const div = Math.abs(M[c][c]) < 1e-9 ? 1e-9 : M[c][c];
        for (let j = c; j <= n; j++) M[c][j] /= div;
        for (let r = 0; r < n; r++) {
          if (r === c) continue;
          const f = M[r][c];
          for (let j = c; j <= n; j++) M[r][j] -= f * M[c][j];
        }
      }
      return M.map((r) => r[n]);
    }

    function render() {
      layer.replaceChildren();
      const n = obs.length;
      const noise = 0.08;
      const priorMean = 5.0;
      const priorVar = 4.0;
      const kFn = (a, b) => priorVar * Math.exp(-((a - b) ** 2) / (2 * ell * ell));

      const K = Array.from({ length: n }, (_, i) =>
        Array.from({ length: n }, (_, j) => kFn(obs[i][0], obs[j][0]) + (i === j ? noise : 0)),
      );
      const yCentered = obs.map((p) => p[1] - priorMean);
      const alpha = solveLinear(K, yCentered);

      const upperPts = [];
      const lowerPts = [];
      const meanPts = [];
      for (let i = 0; i <= 80; i++) {
        const x = (i / 80) * 10;
        const ks = obs.map((p) => kFn(x, p[0]));
        let mu = priorMean;
        for (let j = 0; j < n; j++) mu += ks[j] * alpha[j];
        const vVec = solveLinear(K, ks);
        let predVar = priorVar;
        for (let j = 0; j < n; j++) predVar -= ks[j] * vVec[j];
        const sd = Math.sqrt(Math.max(0.01, predVar));
        meanPts.push(toPx(x, mu));
        upperPts.push(toPx(x, mu + 1.96 * sd));
        lowerPts.push(toPx(x, mu - 1.96 * sd));
      }

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.2 });
      ctx.shape(layer, "line", { x1: minX, y1: topY, x2: minX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.2 });

      const bandPts = [...upperPts, ...lowerPts.reverse()];
      ctx.shape(layer, "path", { d: pathFromPoints(bandPts) + " Z", fill: "var(--stat-svg-blue-fill)" });
      ctx.shape(layer, "path", { d: pathFromPoints(meanPts), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3.5 });

      obs.forEach(([x, y]) => {
        const [px, py] = toPx(x, y);
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 7, fill: "#0f6e56", stroke: "#ffffff", "stroke-width": 2 });
      });

      ctx.shape(layer, "text", { x: 320, y: 36, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `GP Posterior Mean ± 95% Band (RBF Length-Scale ℓ = ${fmt(ell, 1)})`);

      ctx.shape(layer, "rect", { x: lX0, y: lY - 5, width: lX1 - lX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(layer, "rect", { x: lX0, y: lY - 5, width: Math.max(8, ellToPx(ell) - lX0), height: 10, rx: 5, fill: "var(--stat-svg-blue)" });
      ctx.shape(layer, "text", { x: 320, y: lY - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-blue)" }, `Drag Kernel Length-Scale ℓ = ${fmt(ell, 1)}`);
      moveHandle(lHandle, ellToPx(ell), lY);

      ctx.status(`Notice the 95% uncertainty tube pinches tight at green dots and balloons in wide gaps!`);
      addReadout(ctx, [
        ["RBF Length-Scale (ℓ)", fmt(ell, 1), "var(--stat-svg-blue)"],
        ["Observations", String(n)],
        ["Behavior", ell < 0.8 ? "Wiggly Local Fit" : ell > 2.4 ? "Broad Smooth Fit" : "Balanced Smoothness"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Short ℓ=0.5", () => { ell = 0.5; ctx.sfx.pop(); render(); }, { className: "stat-btn-amber" }),
      ctx.btn("Medium ℓ=1.4", () => { ell = 1.4; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Long ℓ=3.0", () => { ell = 3.0; ctx.sfx.pop(); render(); }, { className: "stat-btn-sky" }),
    ]);

    render();
  }

  // 6.8: Martingale Stopping & Anytime Sequential Tests (<canvas>) (PhD)
  function mountMartingaleStopping(ctx) {
    const { fmt, addReadout, ctrlRow, createCanvasStage, cssVar } = L();
    const { canvas, g2d, svg, w, h } = createCanvasStage(ctx, "Canvas paths of sequential likelihood-ratio martingales against Ville's 1/alpha boundary");

    let truth = "null"; // null (p=0.50) | alt (p=0.65)
    let paths = [];
    let crossings = 0;
    const alpha = 0.05;
    const barrier = 1 / alpha; // 20
    const T = 60;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function simPaths(k) {
      const pTrue = truth === "null" ? 0.5 : 0.65;
      const pAlt = 0.65;
      for (let r = 0; r < k; r++) {
        let M = 1.0;
        let hit = false;
        const pts = [1.0];
        for (let t = 1; t <= T; t++) {
          const head = Math.random() < pTrue;
          M *= head ? pAlt / 0.5 : (1 - pAlt) / 0.5;
          if (M >= barrier) hit = true;
          pts.push(M);
        }
        if (hit) crossings++;
        paths.push({ pts, hit });
      }
      if (paths.length > 80) paths = paths.slice(-80);
      ctx.sfx.chime();
      render();
    }

    function render() {
      layer.replaceChildren();
      const minX = 68;
      const maxX = 576;
      const baseY = 332;
      const topY = 58;
      const maxM = 28;
      const toPx = (t, m) => [minX + (t / T) * (maxX - minX), baseY - (Math.min(maxM, m) / maxM) * (baseY - topY)];

      if (g2d) {
        g2d.clearRect(0, 0, w, h);
        const calmCol = cssVar(canvas, "--stat-svg-blue", "#0369a1");
        const hitCol = cssVar(canvas, "--stat-svg-coral", "#b91c1c");
        paths.forEach((pObj) => {
          g2d.beginPath();
          pObj.pts.forEach((m, t) => {
            const [px, py] = toPx(t, m);
            if (t === 0) g2d.moveTo(px, py);
            else g2d.lineTo(px, py);
          });
          g2d.strokeStyle = pObj.hit ? hitCol : calmCol;
          g2d.globalAlpha = pObj.hit ? 0.85 : 0.35;
          g2d.lineWidth = pObj.hit ? 2.2 : 1.3;
          g2d.stroke();
        });
        g2d.globalAlpha = 1;
      }

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.2 });
      const [, barY] = toPx(0, barrier);
      ctx.shape(layer, "line", { x1: minX, y1: barY, x2: maxX, y2: barY, stroke: "var(--stat-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "text", { x: maxX - 4, y: barY - 8, "text-anchor": "end", "font-size": 12, "font-weight": 900, fill: "var(--stat-svg-coral)" }, `Ville Barrier 1/α = ${barrier}`);

      const total = paths.length;
      const crossRate = total ? (crossings / total) * 100 : 0;
      ctx.shape(layer, "text", { x: 320, y: 36, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Martingale E[M_t]=1 · Anytime Crossings: ${crossings}/${total} (${fmt(crossRate, 1)}%)`);

      ctx.status(
        truth === "null"
          ? `Under H₀ (p=0.50), Ville's inequality guarantees P(ever cross 20) ≤ 5% even with infinite peeking!`
          : `Under H₁ (p=0.65), nonnegative martingale M_t climbs exponentially and crosses 20 fast!`,
      );
      addReadout(ctx, [
        ["Regime", truth === "null" ? "Null H₀ (p=0.50)" : "Signal H₁ (p=0.65)"],
        ["Paths Simulated", String(total)],
        ["Barrier Crossings", `${crossings} (${fmt(crossRate, 1)}%)`, truth === "null" ? "var(--stat-svg-mint)" : "var(--stat-svg-coral)"],
        ["Ville Bound (α)", "≤ 5.0%"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "null", label: "Null (p=0.50)" },
          { value: "alt", label: "Signal (p=0.65)" },
        ],
        truth,
        (v) => {
          truth = v;
          paths = [];
          crossings = 0;
          simPaths(25);
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("⚡ +25 Paths", () => simPaths(25), { primary: true }),
      ctx.btn("↺ Clear", () => { paths = []; crossings = 0; ctx.sfx.pop(); render(); }),
    ]);

    simPaths(25);
  }

  const chapters = [
    {
      id: "causal-dags",
      tier: "phd",
      icon: "🕸️",
      title: "Causal DAGs & Pearl's do(X)",
      prompt: "Toggle conditioning on Z or do(X) interventions to block forks and keep colliders shut!",
      speech: {
        en: "Toggle conditioning on Z or apply Pearl's do-operator to separate causation from confounding and collider bias!",
        fr: "Active le conditionnement sur Z ou applique l’opérateur do(X) de Pearl pour isoler l’effet causal !",
        zh: "切换对 Z 的条件控制或施加 Pearl 的 do(X) 干预，区分混杂因子、对撞因子和真实因果！",
        yue: "切換對 Z 嘅條件控制或者用 Pearl 嘅 do(X) 干預，分清楚混雜同對撞偏差！",
      },
      biggerIdea: {
        summary: "Judea Pearl's d-separation and do-calculus show why observational adjustment must block backdoor forks (X ← Z → Y) via conditioning or surgery do(X), while NEVER conditioning on colliders (X → Z ← Y).",
        formula: "Backdoor Formula: P(Y | do(x)) = ∑_z P(Y | x, z) P(z)",
        note: "Classic Berkson example: among hospitalized patients (Z=1), two independent diseases look negatively correlated!",
      },
      mount: (ctx) => mountCausalDags(L().wrapCtx(ctx)),
    },
    {
      id: "instrumental-variables",
      tier: "ms",
      icon: "🎻",
      title: "Instrumental Variables & 2SLS",
      prompt: "Drag instrument strength π = Cov(Z,X) — watch unbiased 2SLS fight weak-instrument variance blow-up!",
      speech: {
        en: "Drag instrument strength pi to see how a valid instrument bypasses unmeasured confounding, unless the instrument is too weak!",
        fr: "Fais glisser la force de l’instrument pi pour corriger la confusion cachée via les doubles moindres carrés !",
        zh: "拖动工具变量强度 π，看看两阶段最小二乘如何绕过隐藏混杂因子，以及弱工具变量为何导致方差爆炸！",
        yue: "拉動工具變數強度 π，睇下點樣繞過隱藏混雜因子，同埋弱工具點解會令誤差暴升！",
      },
      biggerIdea: {
        summary: "When an unmeasured confounder U corrupts X → Y, an exogenous instrument Z that shifts X without touching Y directly identifies the true causal slope via the Wald ratio Cov(Z,Y)/Cov(Z,X)—provided Z is not weak.",
        formula: "β̂_IV = Cov(Z, Y) / Cov(Z, X) · SE(β̂_IV) ∝ 1 / π",
        note: "Notice the gold error whisker explodes as π drops toward 0!",
      },
      mount: (ctx) => mountInstrumentalVariables(L().wrapCtx(ctx)),
    },
    {
      id: "james-stein-shrinkage",
      tier: "phd",
      icon: "🌀",
      title: "Stein's James-Stein Shrinkage Paradox",
      prompt: "Run 100 trials in p = 4 dimensions — watch shrunk estimates beat the sample mean even on unrelated quantities!",
      speech: {
        en: "Run Monte Carlo trials in four dimensions to see Charles Stein's paradox: shrinking every mean toward zero strictly beats the sample mean!",
        fr: "Lance cent essais en dimension quatre pour observer le paradoxe de Stein : rétrécir vers zéro bat la moyenne empirique !",
        zh: "在四维空间运行蒙特卡洛试验，亲眼见证斯坦因悖论：向零收缩竟然在均方误差上严格击败样本均值！",
        yue: "喺四維空間做試驗，睇下斯坦因悖論點解向零收縮會打敗樣本平均值！",
      },
      biggerIdea: {
        summary: "In 1956 Charles Stein stunned statisticians by proving that for p ≥ 3 independent Normal means, the usual sample mean y is inadmissible under squared error loss: shrinking toward 0 yields strictly lower expected MSE everywhere!",
        formula: "θ̂_JS = (1 − (p − 2) / ||y||²) y,   E||θ̂_JS − θ||² < p = E||y − θ||²",
        note: "Because random errors add outward radial variance in ≥ 3 dimensions, pulling inward cuts total error!",
      },
      mount: (ctx) => mountJamesStein(L().wrapCtx(ctx)),
    },
    {
      id: "empirical-bayes-pooling",
      tier: "ms",
      icon: "🏀",
      title: "Empirical Bayes Partial Pooling",
      prompt: "Drag prior variance τ² to watch small-n clinics shrink strongly toward μ while large-n clinics stand firm!",
      speech: {
        en: "Drag between-group variance tau squared to watch small samples borrow strength from the grand average!",
        fr: "Fais glisser la variance entre groupes pour voir les petits échantillons emprunter de la force à la moyenne générale !",
        zh: "拖动组间方差 τ²，看看小样本诊所怎么向总体均值借力收缩，而大样本诊所几乎不动！",
        yue: "拉動組間方差 τ²，睇下細樣本診所點樣向總體平均借力收縮！",
      },
      biggerIdea: {
        summary: "Hierarchical Empirical Bayes pools noisy small-sample groups toward the population mean μ while trusting large-sample groups. Shrinkage factor Bᵢ = SEᵢ² / (SEᵢ² + τ²) automatically scales with sample size!",
        formula: "θ̂ᵢ = Bᵢ μ + (1 − Bᵢ) yᵢ,   Bᵢ = (σ²/nᵢ) / (σ²/nᵢ + τ²)",
        note: "This partial pooling powers sports analytics, hospital quality rankings, and multilevel modeling.",
      },
      mount: (ctx) => mountEmpiricalBayesPooling(L().wrapCtx(ctx)),
    },
    {
      id: "concentration-inequalities",
      tier: "phd",
      icon: "🛡️",
      title: "Concentration: Chebyshev to Chernoff",
      prompt: "Drag tolerance ε to see exponential Hoeffding and Chernoff tails crush polynomial Chebyshev bounds!",
      speech: {
        en: "Drag tolerance epsilon to compare Chebyshev's slow polynomial bound against Hoeffding's exponential concentration!",
        fr: "Fais glisser la tolérance epsilon pour comparer la borne lente de Tchebychev à la décroissance exponentielle de Hoeffding !",
        zh: "拖动偏差阈值 ε，对比切比雪夫的多项式衰减与霍夫丁不等式的指数级集中速度！",
        yue: "拉動容差 ε，比較切比雪夫同霍夫丁不等式嘅指數級收斂速度！",
      },
      biggerIdea: {
        summary: "Chebyshev's inequality uses only variance and decays slowly like 1/(nε²). Bounded or sub-Gaussian sums unlock moment-generating functions (Chernoff/Hoeffding), yielding exponential 2e^{−2nε²} tail guarantees!",
        formula: "Chebyshev: σ²/(nε²) · Hoeffding: 2 exp(−2nε² / (b−a)²)",
        note: "Exponential concentration drives generalization bounds in statistical learning theory.",
      },
      mount: (ctx) => mountConcentrationInequalities(L().wrapCtx(ctx)),
    },
    {
      id: "variational-inference-elbo",
      tier: "phd",
      icon: "🏔️",
      title: "Variational Inference: ELBO & KL",
      prompt: "Drag Gaussian q(z) across the bimodal posterior to maximize the ELBO and minimize reverse KL(q || p)!",
      speech: {
        en: "Drag the purple variational Gaussian across the two-peaked posterior to see why reverse KL locks onto a single mode!",
        fr: "Déplace la gaussienne variationnelle sur la loi bimodale pour voir pourquoi la divergence KL inverse se concentre sur un seul mode !",
        zh: "把紫色变分高斯分布拖到双峰后验上，看看为什么最小化逆向 KL 散度会导致单峰坍缩！",
        yue: "將紫色變分高斯拖到雙峰後驗上面，睇下點解逆向 KL 散度會鎖定單一山峰！",
      },
      biggerIdea: {
        summary: "Variational Inference replaces slow MCMC with optimization: pick a tractable family q(z) and maximize the Evidence Lower Bound (ELBO), which equals log p(x) − KL(q || p). Because KL(q || p) heavily penalizes placing q where p ≈ 0, it favors mode-seeking!",
        formula: "log p(x) = ELBO(q) + KL(q(z) || p(z | x))",
        note: "Compare bridging the valley (huge KL) against hugging the taller right peak.",
      },
      mount: (ctx) => mountVariationalElbo(L().wrapCtx(ctx)),
    },
    {
      id: "gaussian-process-kernels",
      tier: "ms",
      icon: "🌊",
      title: "Gaussian Process Kernel Regression",
      prompt: "Drag kernel length-scale ℓ to watch the posterior mean curve and 95% uncertainty tube breathe!",
      speech: {
        en: "Drag the RBF kernel length-scale to see the Gaussian process mean curve bend and uncertainty bands pinch at observations!",
        fr: "Fais glisser la longueur d’échelle du noyau RBF pour voir le processus gaussien s’adapter et resserrer l’incertitude aux points observés !",
        zh: "拖动径向基核函数长度尺度 ℓ，观察高斯过程均值曲线以及在观测点收窄的 95% 不确定性带！",
        yue: "拉動核函數長度尺度 ℓ，睇下高斯過程均值曲線同觀測點收窄嘅不確定性帶！",
      },
      biggerIdea: {
        summary: "A Gaussian Process places a multivariate Normal prior over entire functions using covariance kernel k(x, x'). Conditioning on noisy observations produces exact closed-form posterior means and calibrated uncertainty bars everywhere.",
        formula: "k(x, x') = σ_f² exp(−(x − x')² / (2ℓ²))",
        note: "GPs underpin Bayesian optimization for hyperparameter tuning and spatial kriging.",
      },
      mount: (ctx) => mountGaussianProcess(L().wrapCtx(ctx)),
    },
    {
      id: "martingale-sequential-tests",
      tier: "phd",
      icon: "📈",
      title: "Martingale Stopping & Anytime Tests",
      prompt: "Simulate sequential likelihood-ratio martingales on the canvas — peek anytime without breaking α ≤ 5%!",
      speech: {
        en: "Simulate sequential martingale paths on the canvas! Ville's inequality keeps false alarm rates below five percent at every stopping time!",
        fr: "Simule des martingales séquentielles : l’inégalité de Ville garantit un contrôle du risque alpha à tout instant d’arrêt !",
        zh: "在画布上模拟序贯似然比鞅路径！Ville 不等式保证无论何时停下来偷看，假阳性率依然严格不超过 5%！",
        yue: "喺畫布模擬序貫鞅路徑！Ville 不等式保證隨時停低偷睇，假陽性依然唔會超過百分之五！",
      },
      biggerIdea: {
        summary: "Classic p-values fail when you peek every hour, because Type I error inflates toward 1. Nonnegative martingales M_t with E₀[M_t] = 1 obey Ville's inequality P₀(∃ t : M_t ≥ 1/α) ≤ α, allowing valid optional stopping anytime!",
        formula: "M_t = ∏_{i=1}^t [p₁(Xᵢ) / p₀(Xᵢ)] · P₀(sup_t M_t ≥ 1/α) ≤ α",
        note: "Always-valid p-values (p_t = 1 / max_{s≤t} M_s) power modern continuous A/B testing!",
      },
      mount: (ctx) => mountMartingaleStopping(L().wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("statistics", "u6-causal-bayes-theory", chapters);
  }
})();
