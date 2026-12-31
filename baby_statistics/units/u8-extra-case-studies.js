/* Unit 8 (Extra Material): Real-World Case Studies & Challenge Labs across tiers — 9 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const L = () => window.StatisticsLab;

  // 8.1: Clinical Trial A/B Peeking Trap & Sequential Alpha-Spending (UG, Extra)
  function mountAbPeekingTrap(ctx) {
    const { fmt, addReadout, ctrlRow, createCanvasStage, cssVar } = L();
    const { canvas, g2d, svg, w, h } = createCanvasStage(ctx, "Canvas p-value trajectory comparing naive A/B peeking against O'Brien-Fleming sequential boundary");

    let method = "naive"; // naive | obf
    let trajectories = [];
    let falsePos = 0;
    const looks = 10;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    // O'Brien-Fleming sequential p-value thresholds across 10 interim looks (alpha=0.05)
    function cutoffAt(k) {
      if (method === "naive") return 0.05;
      const zObf = 2.02 * Math.sqrt(looks / k);
      return 2 * (1 - L().normCdf(zObf, 0, 1));
    }

    function simTrials(count) {
      for (let t = 0; t < count; t++) {
        let sumDiff = 0;
        let hit = false;
        const pSeq = [];
        for (let k = 1; k <= looks; k++) {
          // batch of 20 null observations per look
          for (let j = 0; j < 20; j++) sumDiff += L().randNorm();
          const nTotal = k * 20;
          const z = Math.abs(sumDiff / Math.sqrt(nTotal));
          const p = Math.max(1e-5, 2 * (1 - L().normCdf(z, 0, 1)));
          if (p <= cutoffAt(k)) hit = true;
          pSeq.push(p);
        }
        if (hit) falsePos++;
        trajectories.push({ pSeq, hit });
      }
      if (trajectories.length > 80) trajectories = trajectories.slice(-80);
      ctx.sfx.chime();
      render();
    }

    function render() {
      layer.replaceChildren();
      const minX = 68;
      const maxX = 576;
      const baseY = 330;
      const topY = 58;
      // Plot -log10(p) so crossing UPWARD past threshold means rejection!
      const maxLogP = 3.5;
      const toPx = (k, p) => [minX + ((k - 1) / (looks - 1)) * (maxX - minX), baseY - (Math.min(maxLogP, -Math.log10(Math.max(1e-4, p))) / maxLogP) * (baseY - topY)];

      if (g2d) {
        g2d.clearRect(0, 0, w, h);
        const safeCol = cssVar(canvas, "--stat-svg-blue", "#0369a1");
        const hitCol = cssVar(canvas, "--stat-svg-coral", "#b91c1c");
        trajectories.forEach((tr) => {
          g2d.beginPath();
          tr.pSeq.forEach((p, idx) => {
            const [px, py] = toPx(idx + 1, p);
            if (idx === 0) g2d.moveTo(px, py);
            else g2d.lineTo(px, py);
          });
          g2d.strokeStyle = tr.hit ? hitCol : safeCol;
          g2d.globalAlpha = tr.hit ? 0.85 : 0.35;
          g2d.lineWidth = tr.hit ? 2.2 : 1.3;
          g2d.stroke();
        });
        g2d.globalAlpha = 1;
      }

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.2 });
      for (let k = 1; k <= looks; k++) {
        ctx.shape(layer, "text", { x: toPx(k, 1)[0], y: baseY + 20, "text-anchor": "middle", "font-size": 11.5, fill: "var(--stat-svg-ink)" }, `L${k}`);
      }

      // Boundary curve
      const bPts = [];
      for (let k = 1; k <= looks; k++) bPts.push(toPx(k, cutoffAt(k)));
      ctx.shape(layer, "path", { d: L().pathFromPoints(bPts), fill: "none", stroke: "var(--stat-svg-mint)", "stroke-width": 3.5, "stroke-dasharray": "6 4" });

      const rate = trajectories.length ? (falsePos / trajectories.length) * 100 : 0;
      ctx.shape(layer, "text", { x: 320, y: 36, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: rate > 7 ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)" }, `Null A/A Peeking (10 Looks): False Positive Rate = ${fmt(rate, 1)}%`);

      ctx.status(
        method === "naive"
          ? `Naive peeking at p < 0.05 inflates false alarms to ~${fmt(rate, 1)}% (not 5%!) — switch to Alpha-Spending!`
          : `O'Brien-Fleming spends tiny α early and saves budget for the end, keeping overall error ≈ 5%!`,
        rate > 7 ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Stopping Rule", method === "naive" ? "Naive p ≤ 0.05" : "O'Brien-Fleming Spend"],
        ["Null Trials Run", String(trajectories.length)],
        ["False Alarm Rate", `${fmt(rate, 1)}% (Target 5%)`, rate > 7 ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "naive", label: "Naive Peeking" },
          { value: "obf", label: "Alpha-Spending (OBF)" },
        ],
        method,
        (v) => {
          method = v;
          trajectories = [];
          falsePos = 0;
          simTrials(30);
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🧪 +30 Null Trials", () => simTrials(30), { primary: true }),
    ]);

    simTrials(30);
  }

  // 8.2: Baseball Batting James-Stein Shrinkage (HS, Extra)
  function mountBaseballShrinkage(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow } = L();
    const svg = ctx.svg("Early-season baseball batting averages shrunk toward league mean via James-Stein Empirical Bayes", "0 0 640 400");
    ctx.stage.append(svg);

    const players = [
      { name: "Clemente", early: 0.400, trueFinal: 0.346 },
      { name: "Alou", early: 0.378, trueFinal: 0.320 },
      { name: "Killebrew", early: 0.311, trueFinal: 0.271 },
      { name: "Santo", early: 0.244, trueFinal: 0.267 },
      { name: "Munson", early: 0.178, trueFinal: 0.302 },
    ];
    const leagueMu = 0.265;
    let ab = 45; // April at-bats (shrinks strongly); raising AB trusts player raw average more!

    const minX = 134;
    const maxX = 568;
    const toPx = (avg) => minX + ((clamp(avg, 0.15, 0.42) - 0.15) / 0.27) * (maxX - minX);

    const aX0 = 120;
    const aX1 = 520;
    const aY = 354;
    const abToPx = (n) => aX0 + ((n - 20) / 480) * (aX1 - aX0);
    const pxToAb = (px) => clamp(Math.round(20 + ((px - aX0) / (aX1 - aX0)) * 480), 20, 500);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const abHandle = ctx.handle(handleLayer, abToPx(ab), aY, {
      color: "#0f6e56",
      r: 12,
      hitR: 26,
      label: "AB",
      pulse: true,
      attrs: { "aria-label": "Drag number of at-bats AB" },
      onDrag: {
        onMove: (px) => {
          ab = pxToAb(px);
          ctx.sfx.tone(240 + ab * 0.4, 0.03);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      // Prior variance of true talent ~ 0.0012; sampling variance = mu(1-mu)/AB
      const tau2 = 0.0012;
      const sampVar = (leagueMu * (1 - leagueMu)) / ab;
      const shrinkW = sampVar / (sampVar + tau2);

      const muX = toPx(leagueMu);
      ctx.shape(layer, "line", { x1: muX, y1: 52, x2: muX, y2: 300, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "text", { x: muX, y: 38, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `League Mean .265`);

      let rawErr = 0;
      let jsErr = 0;

      players.forEach((pl, idx) => {
        const y = 84 + idx * 44;
        const js = shrinkW * leagueMu + (1 - shrinkW) * pl.early;
        rawErr += (pl.early - pl.trueFinal) ** 2;
        jsErr += (js - pl.trueFinal) ** 2;

        const rx = toPx(pl.early);
        const jx = toPx(js);
        const tx = toPx(pl.trueFinal);

        ctx.shape(layer, "text", { x: 24, y: y + 4, "font-size": 12.5, "font-weight": 800, fill: "var(--stat-svg-ink)" }, pl.name);
        ctx.shape(layer, "line", { x1: rx, y1: y, x2: jx, y2: y, stroke: "var(--stat-svg-mint)", "stroke-width": 3 });
        ctx.shape(layer, "circle", { cx: rx, cy: y, r: 6.5, fill: "#b91c1c" });
        ctx.shape(layer, "circle", { cx: jx, cy: y, r: 7.5, fill: "#0f6e56", stroke: "#ffffff", "stroke-width": 1.6 });
        ctx.shape(layer, "rect", { x: tx - 2, y: y - 10, width: 4, height: 20, fill: "#0369a1" });
      });

      ctx.shape(layer, "text", { x: 320, y: 306, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--stat-svg-muted)" }, "Red: Raw April Avg · Green: Shrunk Estimate · Blue Tick: Season End");

      ctx.shape(layer, "rect", { x: aX0, y: aY - 5, width: aX1 - aX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(layer, "rect", { x: aX0, y: aY - 5, width: Math.max(8, abToPx(ab) - aX0), height: 10, rx: 5, fill: "var(--stat-svg-mint)" });
      ctx.shape(layer, "text", { x: 320, y: aY - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-mint)" }, `Drag Sample At-Bats AB = ${ab} (Shrinkage = ${Math.round(shrinkW * 100)}%)`);
      moveHandle(abHandle, abToPx(ab), aY);

      ctx.status(`Shrinking noisy 45-AB streaks toward .265 cuts season prediction MSE from ${fmt(rawErr * 1000, 2)} to ${fmt(jsErr * 1000, 2)}!`);
      addReadout(ctx, [
        ["At-Bats (AB)", String(ab)],
        ["Shrinkage Weight", `${Math.round(shrinkW * 100)}%`, "var(--stat-svg-mint)"],
        ["Raw Prediction MSE", fmt(rawErr * 1000, 2) + "e−3", "var(--stat-svg-coral)"],
        ["Shrunk Prediction MSE", fmt(jsErr * 1000, 2) + "e−3", "var(--stat-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("April (45 AB)", () => { ab = 45; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Late Season (450 AB)", () => { ab = 450; ctx.sfx.pop(); render(); }, { className: "stat-btn-sky" }),
    ]);

    render();
  }

  // 8.3: Election Polling & House-Effect Hierarchical Priors (MS, Extra)
  function mountElectionHouseEffects(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, normPdf, pathFromPoints } = L();
    const svg = ctx.svg("Election pollster aggregation with draggable poll readings and house-effect adjustment", "0 0 640 400");
    ctx.stage.append(svg);

    const polls = [
      { name: "Pollster A", raw: 54.0, se: 1.8, house: +2.5 },
      { name: "Pollster B", raw: 52.8, se: 1.5, house: +1.6 },
      { name: "Pollster C", raw: 50.6, se: 1.2, house: 0.0 },
      { name: "Pollster D", raw: 48.9, se: 1.6, house: -1.8 },
      { name: "Pollster E", raw: 49.4, se: 2.0, house: -1.4 },
    ];
    let adjustHouse = true;
    const minX = 128;
    const maxX = 572;
    const toPx = (v) => minX + ((clamp(v, 44, 58) - 44) / 14) * (maxX - minX);
    const pxToVal = (px) => clamp(Math.round((44 + ((px - minX) / (maxX - minX)) * 14) * 10) / 10, 44.5, 57.5);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pollHandles = polls.map((p, idx) =>
      ctx.handle(handleLayer, toPx(p.raw - p.house), 64 + idx * 32, {
        color: "#0f6e56",
        r: 9,
        hitR: 24,
        label: String.fromCharCode(65 + idx),
        attrs: { "aria-label": `Drag ${p.name} estimate left or right` },
        onDrag: {
          onMove: (px) => {
            const val = pxToVal(px);
            p.raw = adjustHouse ? val + p.house : val;
            ctx.sfx.tone(240 + (val - 44) * 18, 0.03);
            render();
          },
        },
      }),
    );

    function render() {
      layer.replaceChildren();
      const adj = polls.map((p) => ({
        ...p,
        est: adjustHouse ? p.raw - p.house : p.raw,
        w: 1 / (p.se * p.se),
      }));
      const sumW = adj.reduce((s, p) => s + p.w, 0);
      const postMean = adj.reduce((s, p) => s + p.w * p.est, 0) / sumW;
      const postSe = Math.sqrt(1 / sumW);

      ctx.shape(layer, "line", { x1: minX, y1: 230, x2: maxX, y2: 230, stroke: "var(--stat-svg-ink)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: toPx(50), y1: 36, x2: toPx(50), y2: 356, stroke: "var(--stat-svg-grid)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "text", { x: toPx(50), y: 26, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-muted)" }, "50% Tie (Drag Pollster Handles A–E)");

      adj.forEach((p, idx) => {
        const y = 64 + idx * 32;
        const px = toPx(p.est);
        const lo = toPx(p.est - 1.96 * p.se);
        const hi = toPx(p.est + 1.96 * p.se);
        ctx.shape(layer, "text", { x: 24, y: y + 4, "font-size": 12, "font-weight": 800, fill: "var(--stat-svg-ink)" }, p.name);
        ctx.shape(layer, "line", { x1: lo, y1: y, x2: hi, y2: y, stroke: adjustHouse ? "var(--stat-svg-mint)" : "var(--stat-svg-amber)", "stroke-width": 2.6 });
        moveHandle(pollHandles[idx], px, y, adjustHouse ? "#0f6e56" : "#92400e");
      });

      const baseY = 356;
      const peak = normPdf(postMean, postMean, postSe);
      const pts = [];
      for (let i = 0; i <= 90; i++) {
        const v = 44 + (i / 90) * 14;
        pts.push([toPx(v), baseY - (normPdf(v, postMean, postSe) / peak) * 96]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints([[minX, baseY], ...pts, [maxX, baseY]]) + " Z", fill: "var(--stat-svg-blue-fill)" });
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3.2 });
      for (const v of [46, 50, 54, 58]) {
        ctx.shape(layer, "text", { x: toPx(v), y: baseY + 18, "text-anchor": "middle", "font-size": 11.5, fill: "var(--stat-svg-ink)" }, `${v}%`);
      }

      const winProb = 1 - L().normCdf(50, postMean, postSe);
      ctx.status(
        adjustHouse
          ? `House-effect priors align pollsters around ${fmt(postMean, 2)}% (Win prob ${Math.round(winProb * 100)}%) — drag A–E!`
          : `Unadjusted house leanings scatter pollsters widely across 48%–54%!`,
      );
      addReadout(ctx, [
        ["Model", adjustHouse ? "House-Adjusted Bayes" : "Raw Unadjusted"],
        ["Consensus Mean", `${fmt(postMean, 2)}% ± ${fmt(postSe, 2)}%`, "var(--stat-svg-blue)"],
        ["P(Candidate > 50%)", `${Math.round(winProb * 100)}%`, "var(--stat-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎛️ Toggle House Adjustment", () => { adjustHouse = !adjustHouse; ctx.sfx.chime(); render(); }, { primary: true, pressed: adjustHouse }),
      ctx.btn("↺ Reset Polls", () => {
        [54.0, 52.8, 50.6, 48.9, 49.4].forEach((r, idx) => (polls[idx].raw = r));
        ctx.sfx.pop();
        render();
      }),
    ]);

    render();
  }

  // 8.4: Challenger O-Ring Logistic Failure Analysis (UG, Extra)
  function mountChallengerOring(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints } = L();
    const svg = ctx.svg("Space shuttle O-ring distress flights vs launch temperature with 31°F extrapolation", "0 0 640 400");
    ctx.stage.append(svg);

    // Simplified historical shuttle pre-Challenger flights (Temp °F, distress=1/0)
    const flights = [
      [53, 1], [57, 1], [58, 1], [63, 1], [66, 0], [67, 0], [67, 0], [67, 0],
      [68, 0], [69, 0], [70, 1], [70, 0], [70, 1], [70, 0], [72, 0], [73, 0],
      [75, 1], [75, 0], [76, 0], [76, 0], [78, 0], [79, 0], [81, 0],
    ];
    let includeZeros = true;
    let queryTemp = 31; // Jan 28, 1986 Challenger launch temperature!

    const minX = 68;
    const maxX = 572;
    const baseY = 324;
    const topY = 58;
    const toPx = (temp, prob) => [minX + ((clamp(temp, 28, 84) - 28) / 56) * (maxX - minX), baseY - clamp(prob, 0, 1) * (baseY - topY)];
    const pxToTemp = (px) => clamp(Math.round(28 + ((px - minX) / (maxX - minX)) * 56), 28, 82);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tHandle = ctx.handle(handleLayer, toPx(queryTemp, 0)[0], baseY, {
      color: "#b91c1c",
      r: 13,
      hitR: 26,
      label: "°F",
      pulse: true,
      attrs: { "aria-label": "Drag launch temperature forecast in Fahrenheit" },
      onDrag: {
        onMove: (px) => {
          queryTemp = pxToTemp(px);
          ctx.sfx.tone(220 + (84 - queryTemp) * 6, 0.04);
          render();
        },
      },
    });

    const sigmoid = (z) => 1 / (1 + Math.exp(-clamp(z, -20, 20)));

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      ctx.shape(layer, "line", { x1: minX, y1: topY, x2: minX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });

      for (const temp of [30, 40, 50, 60, 70, 80]) {
        ctx.shape(layer, "text", { x: toPx(temp, 0)[0], y: baseY + 29, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, `${temp}°F`);
      }

      if (includeZeros) {
        // Fitted logistic regression on full 23 launches: logit(p) ≈ 15.04 - 0.232 * T
        const pts = [];
        for (let t = 28; t <= 84; t += 1) {
          pts.push(toPx(t, sigmoid(15.04 - 0.232 * t)));
        }
        ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--stat-svg-coral)", "stroke-width": 3.5 });
      } else {
        // Fatal mistake: omitting 0-distress flights makes risk look flat across 53°F..75°F!
        ctx.shape(layer, "line", { x1: toPx(28, 0.5)[0], y1: toPx(28, 0.5)[1], x2: toPx(84, 0.5)[0], y2: toPx(84, 0.5)[1], stroke: "var(--stat-svg-muted)", "stroke-width": 3, "stroke-dasharray": "6 4" });
      }

      flights.forEach(([t, y]) => {
        if (!includeZeros && y === 0) return;
        const [px, py] = toPx(t, y);
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 6.5, fill: y === 1 ? "#b91c1c" : "#0369a1", stroke: "#ffffff", "stroke-width": 1.6 });
      });

      const pFail = includeZeros ? sigmoid(15.04 - 0.232 * queryTemp) : 0.5;
      const [qx, qy] = toPx(queryTemp, pFail);
      ctx.shape(layer, "line", { x1: qx, y1: topY, x2: qx, y2: baseY, stroke: "var(--stat-svg-amber)", "stroke-width": 2.2, "stroke-dasharray": "5 3" });
      ctx.shape(layer, "circle", { cx: qx, cy: qy, r: 7.5, fill: "#b45309", stroke: "#ffffff", "stroke-width": 2 });

      ctx.shape(layer, "text", { x: 320, y: 36, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: includeZeros && pFail > 0.7 ? "var(--stat-svg-coral)" : "var(--stat-svg-ink)" }, includeZeros ? `Full Logistic Model at ${queryTemp}°F: P(O-Ring Distress) = ${Math.round(pFail * 100)}%` : "Zeros Omitted! Trend looks flat — fatal engineering blind spot!");

      moveHandle(tHandle, qx, baseY);

      ctx.status(
        includeZeros
          ? `Including zero-failure warm flights reveals steep cold-weather risk: ${Math.round(pFail * 100)}% at ${queryTemp}°F!`
          : `Leaving out the 16 safe warm flights hides the temperature curve completely!`,
        includeZeros && queryTemp <= 40 ? "warn" : "",
      );
      addReadout(ctx, [
        ["Dataset", includeZeros ? "All 23 Flights" : "Only 7 Failed (Biased!)"],
        ["Launch Temp", `${queryTemp}°F`],
        ["Predicted Risk", includeZeros ? `${Math.round(pFail * 100)}%` : "Hidden!", "var(--stat-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("✅ Full 23-Flight Logistic", () => { includeZeros = true; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("⚠️ Omit Zeros (Trap)", () => { includeZeros = false; ctx.sfx.boing(); render(); }, { className: "stat-btn-coral" }),
      ctx.btn("❄️ 31°F Launch", () => { queryTemp = 31; ctx.sfx.whoosh(); render(); }, { className: "stat-btn-amber" }),
    ]);

    render();
  }

  // 8.5: Fraud Detection: Benford's Law (7-12, Extra)
  function mountBenfordsLaw(ctx) {
    const { fmt, addReadout, ctrlRow, svgBtn } = L();
    const svg = ctx.svg("Leading digit bars 1 to 9 clickable to tamper with counts against Benford's Law", "0 0 640 400");
    ctx.stage.append(svg);

    const benford = Array.from({ length: 9 }, (_, i) => Math.log10(1 + 1 / (i + 1)));
    const presets = {
      real: [31, 17, 13, 10, 8, 7, 5, 5, 4],
      forged: [11, 10, 12, 11, 13, 11, 10, 11, 11],
    };
    let mode = "real";
    let counts = presets.real.slice();
    const btnLayer = ctx.shape(svg, "g", {});
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      btnLayer.replaceChildren();
      layer.replaceChildren();
      const tot = Math.max(1, counts.reduce((a, b) => a + b, 0));
      const minX = 68;
      const maxX = 572;
      const baseY = 316;
      const chartH = 220;
      const maxP = Math.max(0.36, ...counts.map((c) => c / tot));
      const bw = (maxX - minX) / 9;

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });

      let chi2 = 0;
      counts.forEach((cnt, i) => {
        const obsP = cnt / tot;
        const expCnt = tot * benford[i];
        chi2 += ((cnt - expCnt) ** 2) / Math.max(1e-6, expCnt);

        const cx = minX + (i + 0.5) * bw;
        const bh = (obsP / maxP) * chartH;
        const by = baseY - (benford[i] / maxP) * chartH;

        const g = svgBtn(ctx, btnLayer, `Increase leading digit ${i + 1} count`, () => {
          counts[i] = counts[i] >= 38 ? 4 : counts[i] + 5;
          mode = "custom";
          ctx.sfx.tone(240 + (i + 1) * 32, 0.05);
          render();
        });
        ctx.shape(g, "rect", { x: cx - bw * 0.44, y: 60, width: bw * 0.88, height: 280, rx: 8, fill: "transparent" });

        const flagged = chi2 > 15.5;
        ctx.shape(layer, "rect", {
          x: cx - bw * 0.34,
          y: baseY - bh,
          width: bw * 0.68,
          height: bh,
          rx: 6,
          fill: mode === "forged" || (mode === "custom" && flagged) ? "#b91c1c" : "#0f6e56",
        });
        ctx.shape(layer, "circle", { cx, cy: by, r: 5.5, fill: "#b45309", stroke: "#ffffff", "stroke-width": 1.6 });
        ctx.shape(layer, "text", { x: cx, y: Math.max(76, baseY - bh - 8), "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-ink)" }, `${Math.round(obsP * 100)}%`);
        ctx.shape(layer, "text", { x: cx, y: baseY + 22, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--stat-svg-ink)" }, i + 1);
      });

      const labelTxt = mode === "real" ? "Real Invoices" : mode === "forged" ? "Forged Receipts" : "Custom Tampered";
      ctx.shape(layer, "text", { x: 320, y: 38, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `${labelTxt} vs Benford Dots · Tap any digit bar 1–9!`);

      const flagged = chi2 > 15.5;
      ctx.status(
        flagged
          ? `Fraud alert! χ² = ${fmt(chi2, 1)} (> 15.5): digit distribution violates Benford's Law!`
          : `Natural Benford curve (χ² = ${fmt(chi2, 1)})! Tap bars 5–9 to tamper and trigger fraud alert!`,
        flagged ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Dataset", labelTxt],
        ["Digit 1 Share", `${Math.round((counts[0] / tot) * 100)}% (Benford 30.1%)`, flagged ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)"],
        ["χ² vs Benford (df=8)", fmt(chi2, 1), flagged ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "real", label: "Real Invoices" },
          { value: "forged", label: "Forged (Flat)" },
        ],
        mode,
        (v) => {
          mode = v;
          counts = presets[v].slice();
          render();
        },
      ),
    ]);

    render();
  }

  // 8.6: Challenge Lab: Break p-Hacking on Noisy Trials (HS, Extra)
  function mountPHackingChallenge(ctx) {
    const { fmt, addReadout, ctrlRow } = L();
    const svg = ctx.svg("20 noisy jellybean tests showing fake p < 0.05 false hits under pure randomness", "0 0 640 400");
    ctx.stage.append(svg);

    let bonferroni = false;
    let pVals = Array.from({ length: 20 }, () => Math.random());
    const colors = ["#b91c1c", "#ea580c", "#ca8a04", "#65a30d", "#059669", "#0284c7", "#6d28d9", "#be185d", "#0f766e", "#4338ca"];

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function rerun() {
      pVals = Array.from({ length: 20 }, () => Math.random());
      ctx.sfx.chime();
      render();
    }

    function render() {
      layer.replaceChildren();
      const cutoff = bonferroni ? 0.05 / 20 : 0.05;
      const hits = pVals.filter((p) => p <= cutoff).length;

      ctx.shape(layer, "text", { x: 320, y: 36, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: hits > 0 ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)" }, `20 Pure-Noise Flavors · Cutoff p ≤ ${bonferroni ? "0.0025 (Bonferroni)" : "0.05"} · Hits = ${hits}`);

      // 4x5 grid of jellybean experiment tiles
      pVals.forEach((p, idx) => {
        const col = idx % 5;
        const row = Math.floor(idx / 5);
        const x = 44 + col * 114;
        const y = 62 + row * 74;
        const sig = p <= cutoff;
        ctx.shape(layer, "rect", {
          x,
          y,
          width: 102,
          height: 60,
          rx: 12,
          fill: sig ? "var(--stat-svg-coral-fill)" : "var(--stat-svg-panel)",
          stroke: sig ? "var(--stat-svg-coral)" : "var(--stat-svg-panel-stroke)",
          "stroke-width": sig ? 2.8 : 1.5,
        });
        ctx.shape(layer, "circle", { cx: x + 20, cy: y + 30, r: 9, fill: colors[idx % colors.length] });
        ctx.shape(layer, "text", { x: x + 64, y: y + 26, "text-anchor": "middle", "font-size": 11.5, "font-weight": 900, fill: sig ? "var(--stat-svg-coral)" : "var(--stat-svg-ink)" }, `p=${fmt(p, 3)}`);
        ctx.shape(layer, "text", { x: x + 64, y: y + 46, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: sig ? "var(--stat-svg-coral)" : "var(--stat-svg-muted)" }, sig ? "FAKE HIT!" : "Null");
      });

      ctx.status(
        bonferroni
          ? `Bonferroni Shield (α/20 = 0.0025) blocks fake noise discoveries cleanly (${hits} hits)!`
          : hits > 0
            ? `Gotcha! Pure random noise still triggered ${hits} "significant" p < 0.05 hit(s) out of 20!`
            : `0 hits this batch — tap Run 20 Noisy Flavors again; 64% of batches get ≥ 1 fake hit!`,
        hits > 0 ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Tests Run (All Null!)", "20 flavors"],
        ["Threshold (α)", bonferroni ? "0.0025 (α/20)" : "0.0500"],
        ["Fake Hits", String(hits), hits > 0 ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🍬 Run 20 Noisy Flavors", () => rerun(), { primary: true }),
      ctx.btn("🛡️ Toggle Bonferroni Shield", () => { bonferroni = !bonferroni; ctx.sfx.win(); render(); }, { className: "stat-btn-mint", pressed: bonferroni }),
    ]);

    render();
  }

  // 8.7: Fairness Impossibility Theorem (MS, Extra)
  function mountFairnessImpossibility(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow } = L();
    const svg = ctx.svg("Fairness impossibility diagram showing Calibration vs Equalized Odds clash when base rates differ", "0 0 640 400");
    ctx.stage.append(svg);

    let baseB = 0.45; // Group A base rate = 0.20; Group B varies [0.20..0.60]
    let criterion = "calib"; // calib | eqodds

    const bX0 = 120;
    const bX1 = 520;
    const bY = 354;
    const bToPx = (b) => bX0 + ((b - 0.20) / 0.40) * (bX1 - bX0);
    const pxToB = (px) => clamp(Math.round((0.20 + ((px - bX0) / (bX1 - bX0)) * 0.40) * 20) / 20, 0.20, 0.60);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bHandle = ctx.handle(handleLayer, bToPx(baseB), bY, {
      color: "#6d28d9",
      r: 12,
      hitR: 26,
      label: "p_B",
      pulse: true,
      attrs: { "aria-label": "Drag Group B base rate p_B" },
      onDrag: {
        onMove: (px) => {
          baseB = pxToB(px);
          ctx.sfx.tone(240 + baseB * 300, 0.04);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const baseA = 0.20;
      const ppvA = 0.70;
      const tprA = 0.75;
      const fprA = (baseA * tprA * (1 - ppvA)) / (ppvA * (1 - baseA));

      let ppvB, tprB, fprB;
      if (criterion === "calib") {
        // Match PPV = 0.70 and TPR = 0.75 -> FPR_B must shift with baseB!
        ppvB = ppvA;
        tprB = tprA;
        fprB = clamp((baseB * tprB * (1 - ppvB)) / (ppvB * (1 - baseB)), 0.01, 0.99);
      } else {
        // Match Equalized Odds (TPR_B = TPR_A, FPR_B = FPR_A) -> PPV_B must shift!
        tprB = tprA;
        fprB = fprA;
        ppvB = (baseB * tprB) / (baseB * tprB + (1 - baseB) * fprB);
      }

      const groups = [
        ["Calibration (PPV)", ppvA, ppvB, 110],
        ["True Pos (TPR)", tprA, tprB, 270],
        ["False Pos (FPR)", fprA, fprB, 430],
      ];
      const baseY = 278;
      const barH = 180;

      ctx.shape(layer, "text", { x: 320, y: 36, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Group A (Base 20%) vs Group B (Base ${Math.round(baseB * 100)}%)`);

      groups.forEach(([lbl, vA, vB, gx]) => {
        const hA = vA * barH;
        const hB = vB * barH;
        const clash = Math.abs(vA - vB) > 0.03;
        ctx.shape(layer, "rect", { x: gx, y: baseY - hA, width: 42, height: hA, rx: 7, fill: "#0369a1" });
        ctx.shape(layer, "rect", { x: gx + 50, y: baseY - hB, width: 42, height: hB, rx: 7, fill: clash ? "#b91c1c" : "#0f6e56" });
        ctx.shape(layer, "text", { x: gx + 21, y: baseY - hA - 8, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--stat-svg-blue)" }, `${Math.round(vA * 100)}%`);
        ctx.shape(layer, "text", { x: gx + 71, y: baseY - hB - 8, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: clash ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)" }, `${Math.round(vB * 100)}%`);
        ctx.shape(layer, "text", { x: gx + 46, y: baseY + 22, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-ink)" }, lbl);
      });

      ctx.shape(layer, "rect", { x: bX0, y: bY - 5, width: bX1 - bX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(layer, "rect", { x: bX0, y: bY - 5, width: Math.max(8, bToPx(baseB) - bX0), height: 10, rx: 5, fill: "var(--stat-svg-violet)" });
      ctx.shape(layer, "text", { x: 320, y: bY - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-violet)" }, `Drag Group B Base Rate = ${Math.round(baseB * 100)}%`);
      moveHandle(bHandle, bToPx(baseB), bY);

      const equalRates = Math.abs(baseB - baseA) < 0.02;
      ctx.status(
        equalRates
          ? "Base rates match (20% = 20%) — ONLY now can Calibration and Equalized Odds hold together!"
          : criterion === "calib"
            ? `Matching PPV (${Math.round(ppvA * 100)}%) forces Group B FPR (${Math.round(fprB * 100)}%) above Group A (${Math.round(fprA * 100)}%)!`
            : `Matching FPR & TPR forces Group B Calibration (${Math.round(ppvB * 100)}%) away from Group A (${Math.round(ppvA * 100)}%)!`,
        equalRates ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Enforced Criterion", criterion === "calib" ? "Equal Calibration (PPV)" : "Equalized Odds (TPR & FPR)"],
        ["PPV (A vs B)", `${Math.round(ppvA * 100)}% vs ${Math.round(ppvB * 100)}%`, Math.abs(ppvA - ppvB) > 0.03 ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)"],
        ["FPR (A vs B)", `${Math.round(fprA * 100)}% vs ${Math.round(fprB * 100)}%`, Math.abs(fprA - fprB) > 0.03 ? "var(--stat-svg-coral)" : "var(--stat-svg-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "calib", label: "Force Calibration" },
          { value: "eqodds", label: "Force Equalized Odds" },
        ],
        criterion,
        (v) => {
          criterion = v;
          render();
        },
      ),
    ]);

    render();
  }

  // 8.8: Sports Elo vs Bradley-Terry Ratings (UG, Extra)
  function mountEloBradleyTerry(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints } = L();
    const svg = ctx.svg("Bradley-Terry logistic win curve vs Elo rating difference and live match update", "0 0 640 400");
    ctx.stage.append(svg);

    let rA = 1650;
    let rB = 1500;
    const K = 32;

    const minX = 72;
    const maxX = 568;
    const baseY = 316;
    const topY = 60;
    const toPx = (d, p) => [320 + clamp(d, -600, 600) * 0.41, baseY - p * (baseY - topY)];
    const pxToDiff = (px) => clamp(Math.round(((px - 320) / 0.41) / 10) * 10, -550, 550);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const winProb = (d) => 1 / (1 + Math.pow(10, -d / 400));

    const diffHandle = ctx.handle(handleLayer, ...toPx(rA - rB, winProb(rA - rB)), {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "ΔR",
      pulse: true,
      attrs: { "aria-label": "Drag rating gap delta R along Bradley-Terry curve" },
      onDrag: {
        onMove: (px) => {
          const d = pxToDiff(px);
          rA = 1500 + Math.round(d / 2);
          rB = 1500 - Math.round(d / 2);
          ctx.sfx.tone(240 + winProb(d) * 240, 0.04);
          render();
        },
      },
    });

    function playMatch(aWins) {
      const expA = winProb(rA - rB);
      const scoreA = aWins ? 1 : 0;
      const shift = Math.round(K * (scoreA - expA));
      rA += shift;
      rB -= shift;
      ctx.sfx[aWins === (expA < 0.5) ? "win" : "chime"]();
      render();
    }

    function render() {
      layer.replaceChildren();
      const diff = rA - rB;
      const pA = winProb(diff);

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });
      ctx.shape(layer, "line", { x1: 320, y1: topY, x2: 320, y2: baseY, stroke: "var(--stat-svg-grid)", "stroke-width": 1.8, "stroke-dasharray": "5 4" });

      for (const d of [-400, -200, 0, 200, 400]) {
        ctx.shape(layer, "text", { x: toPx(d, 0)[0], y: baseY + 22, "text-anchor": "middle", "font-size": 12, fill: "var(--stat-svg-ink)" }, d > 0 ? `+${d}` : d);
      }

      const pts = [];
      for (let i = 0; i <= 90; i++) {
        const d = -600 + (i / 90) * 1200;
        pts.push(toPx(d, winProb(d)));
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3.5 });

      const [hx, hy] = toPx(diff, pA);
      moveHandle(diffHandle, hx, hy);

      ctx.shape(layer, "text", { x: 320, y: 38, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Team A (${rA}) vs Team B (${rB}) · P(A Wins) = ${Math.round(pA * 100)}%`);

      ctx.status(`Upsets swing Elo ratings far more (K·(1−p) = +${Math.round(K * (1 - pA))}) than expected wins!`);
      addReadout(ctx, [
        ["Ratings (A vs B)", `${rA} vs ${rB} (Δ=${diff >= 0 ? "+" : ""}${diff})`],
        ["P(A Wins)", `${fmt(pA * 100, 1)}%`, "var(--stat-svg-blue)"],
        ["If A Wins / Loses", `+${Math.round(K * (1 - pA))} / −${Math.round(K * pA)} Elo`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🏆 Team A Wins", () => playMatch(true), { primary: true }),
      ctx.btn("🔥 Team B Upset!", () => playMatch(false), { className: "stat-btn-coral" }),
      ctx.btn("↺ Reset 1650/1500", () => { rA = 1650; rB = 1500; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 8.9: Climate Extreme-Value Gumbel Tails (PhD, Extra)
  function mountGumbelExtremeTails(ctx) {
    const { clamp, fmt, moveHandle, addReadout, ctrlRow, pathFromPoints } = L();
    const svg = ctx.svg("Gumbel extreme value distribution showing return period of 100-year flood under warming shift", "0 0 640 400");
    ctx.stage.append(svg);

    let shift = 0.0; // warming mean shift
    const beta = 1.0;
    const thresh = -Math.log(-Math.log(0.99)); // ~4.60, the baseline 100-year flood level!

    const minX = 64;
    const maxX = 576;
    const baseY = 304;
    const chartH = 210;
    const toPx = (x) => minX + ((clamp(x, -2.5, 8.5) + 2.5) / 11.0) * (maxX - minX);

    const sX0 = 120;
    const sX1 = 520;
    const sY = 354;
    const shiftToPx = (s) => sX0 + (s / 2.2) * (sX1 - sX0);
    const pxToShift = (px) => clamp(Math.round(((px - sX0) / (sX1 - sX0)) * 2.2 * 20) / 20, 0, 2.2);

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const sHandle = ctx.handle(handleLayer, shiftToPx(shift), sY, {
      color: "#b91c1c",
      r: 12,
      hitR: 26,
      label: "Δμ",
      pulse: true,
      attrs: { "aria-label": "Drag climate shift delta mu" },
      onDrag: {
        onMove: (px) => {
          shift = pxToShift(px);
          ctx.sfx.tone(240 + shift * 110, 0.04);
          render();
        },
      },
    });

    function gumbelPdf(x, mu, b) {
      const z = (x - mu) / b;
      return (1 / b) * Math.exp(-(z + Math.exp(-z)));
    }
    function gumbelCdf(x, mu, b) {
      return Math.exp(-Math.exp(-(x - mu) / b));
    }

    function render() {
      layer.replaceChildren();
      const peak = 1 / Math.E;
      const tailProb = 1 - gumbelCdf(thresh, shift, beta);
      const returnYrs = 1 / Math.max(1e-6, tailProb);

      ctx.shape(layer, "line", { x1: minX, y1: baseY, x2: maxX, y2: baseY, stroke: "var(--stat-svg-ink)", "stroke-width": 2.4 });

      // Shaded tail beyond 100-year flood threshold
      const tailPts = [[toPx(thresh), baseY]];
      for (let i = 0; i <= 40; i++) {
        const x = thresh + (i / 40) * (8.5 - thresh);
        tailPts.push([toPx(x), baseY - (gumbelPdf(x, shift, beta) / peak) * chartH]);
      }
      tailPts.push([toPx(8.5), baseY]);
      ctx.shape(layer, "path", { d: pathFromPoints(tailPts) + " Z", fill: "var(--stat-svg-coral-fill)" });

      // Baseline dashed & Shifted solid curves
      const basePts = [];
      const curPts = [];
      for (let i = 0; i <= 110; i++) {
        const x = -2.5 + (i / 110) * 11.0;
        basePts.push([toPx(x), baseY - (gumbelPdf(x, 0, beta) / peak) * chartH]);
        curPts.push([toPx(x), baseY - (gumbelPdf(x, shift, beta) / peak) * chartH]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(basePts), fill: "none", stroke: "var(--stat-svg-muted)", "stroke-width": 2.2, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "path", { d: pathFromPoints(curPts), fill: "none", stroke: "var(--stat-svg-blue)", "stroke-width": 3.5 });

      const tx = toPx(thresh);
      ctx.shape(layer, "line", { x1: tx, y1: 68, x2: tx, y2: baseY, stroke: "var(--stat-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "5 3" });
      ctx.shape(layer, "text", { x: tx, y: 56, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--stat-svg-coral)" }, "Baseline 100-Yr Flood");

      ctx.shape(layer, "text", { x: 240, y: 36, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--stat-svg-ink)" }, `Annual Exceedance = ${fmt(tailProb * 100, 1)}% · Every ${fmt(returnYrs, 1)} Years`);

      ctx.shape(layer, "rect", { x: sX0, y: sY - 5, width: sX1 - sX0, height: 10, rx: 5, fill: "var(--stat-svg-track)" });
      ctx.shape(layer, "rect", { x: sX0, y: sY - 5, width: Math.max(8, shiftToPx(shift) - sX0), height: 10, rx: 5, fill: "var(--stat-svg-coral)" });
      ctx.shape(layer, "text", { x: 320, y: sY - 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--stat-svg-coral)" }, `Drag Mean Shift Δμ = +${fmt(shift, 2)}σ`);
      moveHandle(sHandle, shiftToPx(shift), sY);

      ctx.status(
        shift >= 1.0
          ? `A +${fmt(shift, 1)}σ shift turned a 100-year flood into a ${fmt(returnYrs, 1)}-year event (${fmt(100 / returnYrs, 1)}× more frequent)!`
          : `Drag Δμ right to see why small shifts in average climate multiply extreme tail probabilities!`,
        shift >= 1.0 ? "warn" : "",
      );
      addReadout(ctx, [
        ["Mean Shift (Δμ)", `+${fmt(shift, 2)} β`, "var(--stat-svg-coral)"],
        ["Annual Flood Prob", `${fmt(tailProb * 100, 2)}%`],
        ["New Return Period", `${fmt(returnYrs, 1)} years (was 100)`, "var(--stat-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Baseline Δμ=0", () => { shift = 0; ctx.sfx.pop(); render(); }, { className: "stat-btn-sky" }),
      ctx.btn("+1.0β Shift", () => { shift = 1.0; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("+2.0β Shift", () => { shift = 2.0; ctx.sfx.boing(); render(); }, { className: "stat-btn-coral" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "extra-ab-peeking-alpha",
      tier: "ug",
      isExtra: true,
      icon: "🏥",
      title: "Clinical Trial A/B Peeking Trap",
      prompt: "Simulate 30 null A/A trials on the canvas — compare Naive Peeking against O'Brien-Fleming Alpha-Spending!",
      speech: {
        en: "Run thirty null trials to see how peeking ten times inflates false alarms, and how O'Brien-Fleming alpha spending restores five percent!",
        fr: "Lance trente essais nuls pour voir l’inflation des faux positifs par coups d’œil répétés et la correction d’O’Brien-Fleming !",
        zh: "运行三十次空假设试验，看看反复偷看结果如何让假阳性暴增，以及序贯 α 消耗边界如何控制误差！",
        yue: "試下三十次空試驗，睇下成日偷睇點樣令假陽性暴升，同埋序貫邊界點樣修復！",
      },
      biggerIdea: {
        summary: "Checking p ≤ 0.05 repeatedly as clinical or product data arrive turns a 5% false-positive rate into 20–30%. Group sequential designs spend tiny α early so overall Type I error stays strictly 5%.",
        formula: "α_total = P(⋃_{k=1}^K {Z_k ≥ c_k}) = 0.05 · OBF: c_k ∝ √(K / k)",
        note: "Always pre-register interim looks or use always-valid martingale p-values!",
      },
      mount: (ctx) => mountAbPeekingTrap(L().wrapCtx(ctx)),
    },
    {
      id: "extra-baseball-james-stein",
      tier: "hs",
      isExtra: true,
      icon: "⚾",
      title: "Baseball Batting & Shrinkage",
      prompt: "Drag at-bats AB from April (45) to September (450) — watch early .400 batting streaks shrink toward .265!",
      speech: {
        en: "Drag at-bats from April to late season to see how Empirical Bayes shrinkage predicts end-of-season batting averages far better than raw early streaks!",
        fr: "Fais glisser le nombre de passages au bâton d’avril à septembre pour voir le rétrécissement bayésien améliorer les prévisions !",
        zh: "把打数从四月拖动到赛季末，看看经验贝叶斯收缩如何比早期的极端连胜更准确地预测最终打击率！",
        yue: "將打數由四月拉到季尾，睇下經驗貝葉斯收縮點樣更準確預測全季打擊率！",
      },
      biggerIdea: {
        summary: "In Efron & Morris's famous 1975 study of 18 MLB players after 45 at-bats, Roberto Clemente's .400 April streak had huge binomial sampling noise. Shrinking toward the league mean .265 cut total season-end prediction error by > 3×!",
        formula: "θ̂ᵢ = B·(0.265) + (1 − B)·yᵢ,   B = σ_AB² / (σ_AB² + τ²)",
        note: "Small-sample extremes almost always regress toward the mean!",
      },
      mount: (ctx) => mountBaseballShrinkage(L().wrapCtx(ctx)),
    },
    {
      id: "extra-election-house-effects",
      tier: "ms",
      isExtra: true,
      icon: "🗳️",
      title: "Election Polling & House Effects",
      prompt: "Toggle House-Effect Adjustment across 5 pollsters to tighten the election forecast posterior!",
      speech: {
        en: "Toggle house-effect adjustment across five pollsters to remove systematic survey leanings and sharpen the forecast!",
        fr: "Active l’ajustement des effets d’institut sur cinq sondeurs pour resserrer la prévision électorale !",
        zh: "切换五家民调机构的机构效应校正，去除各自的系统性偏向并收窄最终预测分布！",
        yue: "切換五間民調機構嘅偏差校正，消除各自偏向並收窄預測分佈！",
      },
      biggerIdea: {
        summary: "Different polling firms differ slightly in turnout screens and sampling frames—called house effects δⱼ. Modeling yᵢⱼ ~ N(θ + δⱼ, σᵢⱼ²) prevents biased houses from pulling the aggregate off true support θ.",
        formula: "yᵢⱼ ~ N(θ + δⱼ, σᵢⱼ²) · ∑ wᵢ(yᵢ − δ̂ᵢ) / ∑ wᵢ",
        note: "Inverse-variance weights wᵢ = 1/σᵢ² also give larger, cleaner polls more say.",
      },
      mount: (ctx) => mountElectionHouseEffects(L().wrapCtx(ctx)),
    },
    {
      id: "extra-challenger-oring",
      tier: "ug",
      isExtra: true,
      icon: "🚀",
      title: "Challenger O-Ring Failure Analysis",
      prompt: "Drag launch temperature to 31°F and toggle Zero-Omission — see why dropping safe launches hid disaster!",
      speech: {
        en: "Drag launch temperature down to thirty-one degrees and compare omitting zero-incident flights against full logistic regression!",
        fr: "Descends la température à trente et un degrés et compare l’omission des vols sans incident à la régression logistique complète !",
        zh: "把发射温度拖到华氏 31 度，对比遗漏零故障飞行与完整逻辑回归的惊人差别！",
        yue: "將發射溫度拉去 31 度，對比忽略零故障飛行同完整邏輯回歸嘅巨大分別！",
      },
      biggerIdea: {
        summary: "Before the 1986 Challenger disaster, engineers plotted only the 7 flights with O-ring damage—where temperature looked flat! Plotting ALL 23 flights (including 16 undamaged warm launches) exposes catastrophic cold-weather failure odds at 31°F.",
        formula: "logit P(distress) ≈ 15.04 − 0.232 · Temp(°F)",
        note: "Never discard zero-event observations when estimating failure probabilities!",
      },
      mount: (ctx) => mountChallengerOring(L().wrapCtx(ctx)),
    },
    {
      id: "extra-benfords-law-fraud",
      tier: "7-12",
      isExtra: true,
      icon: "🔍",
      title: "Fraud Detection: Benford's Law",
      prompt: "Compare Real Invoices against Forged Uniform numbers — spot fake data using Benford's logarithmic digits!",
      speech: {
        en: "Switch between real invoices and forged receipts to see how Benford's law catches flat human-made digits!",
        fr: "Compare de vraies factures à des reçus falsifiés grâce à la loi logarithmique de Benford !",
        zh: "在真实发票和伪造均匀数字之间切换，看看本福特定律如何一眼识破造假数据！",
        yue: "喺真實發票同偽造數字之間切換，睇下本福特定律點樣一眼捉出造假！",
      },
      biggerIdea: {
        summary: "Across scale-invariant numbers (river lengths, invoices, city populations), values cross 1→2 before 8→9 on a log scale, so ~30.1% start with 1 and only ~4.6% start with 9. Humans faking numbers guess flat 11% bars and fail χ² immediately!",
        formula: "P(first digit = d) = log₁₀(1 + 1/d),   d ∈ {1, …, 9}",
        note: "Forensic accountants use Benford's Law to screen expense reports and elections!",
      },
      mount: (ctx) => mountBenfordsLaw(L().wrapCtx(ctx)),
    },
    {
      id: "extra-p-hacking-challenge",
      tier: "hs",
      isExtra: true,
      icon: "🧪",
      title: "Challenge: Break p-Hacking",
      prompt: "Test 20 pure-noise jellybean colors to trigger fake p < 0.05 hits — then deploy the Bonferroni Shield!",
      speech: {
        en: "Test twenty noisy jellybean colors under pure chance to see fake significant hits pop up, then turn on the Bonferroni shield!",
        fr: "Teste vingt bonbons purement aléatoires pour voir surgir de faux succès à p inférieur à cinq pour cent !",
        zh: "在纯随机噪声下测试二十种糖豆颜色，看看假阳性如何频繁出现，再开启 Bonferroni 护盾！",
        yue: "喺純雜訊下面測試二十隻糖豆，睇下假陽性點樣出現，再開 Bonferroni 護盾！",
      },
      biggerIdea: {
        summary: "Inspired by XKCD's famous jellybean comic: if 20 tests are run when NOTHING is real, the chance of at least one spurious p ≤ 0.05 is 1 − 0.95²⁰ ≈ 64%! Dividing α by m = 20 prevents p-hacking.",
        formula: "P(≥ 1 false hit in m tests) = 1 − (1 − α)^m · Bonferroni: α' = α / m",
        note: "Always report how many hypotheses were tested, not just the lowest p-value!",
      },
      mount: (ctx) => mountPHackingChallenge(L().wrapCtx(ctx)),
    },
    {
      id: "extra-fairness-impossibility",
      tier: "ms",
      isExtra: true,
      icon: "⚖️",
      title: "Fairness Impossibility Theorem",
      prompt: "Drag Group B's base rate away from 20% and flip Calibration vs Equalized Odds to witness the mathematical clash!",
      speech: {
        en: "Drag Group B's base rate and switch fairness criteria to see why calibration and equalized odds cannot both hold when base rates differ!",
        fr: "Déplace le taux de base du groupe B pour voir l’incompatibilité mathématique entre calibration et égalité des chances !",
        zh: "拖动 B 组基准率并切换公平性准则，看看当两组基准率不同时，校准性与等化赔率为何在数学上不可兼得！",
        yue: "拉動 B 組基準率同切換公平準則，睇下點解基準率唔同時校準同均等賠率唔可以同時成立！",
      },
      biggerIdea: {
        summary: "Chouldechova (2017) and Kleinberg-Mullainathan-Raghavan proved a stark theorem: whenever two groups have different base rates p_A ≠ p_B (unless prediction is perfect), an algorithm CANNOT satisfy both Calibration (equal PPV) and Equalized Odds (equal FPR & TPR) simultaneously.",
        formula: "FPR = [p / (1 − p)] · [(1 − PPV) / PPV] · TPR",
        note: "Aligning Group B's base rate to 20% immediately resolves the mathematical tension!",
      },
      mount: (ctx) => mountFairnessImpossibility(L().wrapCtx(ctx)),
    },
    {
      id: "extra-elo-bradley-terry",
      tier: "ug",
      isExtra: true,
      icon: "🏆",
      title: "Sports Elo vs Bradley-Terry Ratings",
      prompt: "Drag rating gap ΔR or trigger Team B upsets to watch Bradley-Terry odds and Elo points update!",
      speech: {
        en: "Drag the rating difference along the Bradley-Terry curve and simulate upsets to see how Elo updates team strength!",
        fr: "Fais glisser l’écart de classement sur la courbe de Bradley-Terry et simule des surprises pour voir évoluer les scores Elo !",
        zh: "沿着 Bradley-Terry 曲线拖动积分差，并模拟爆冷胜负，观察 Elo 评分如何实时更新！",
        yue: "沿住 Bradley-Terry 曲線拉動評分差，模擬爆冷賽果睇下 Elo 點樣更新！",
      },
      biggerIdea: {
        summary: "Arpad Elo's chess rating system is a stochastic gradient update on the Bradley-Terry logistic pairwise comparison model! Winning an upset yields up to +32 points, while beating a much weaker opponent adds barely +2.",
        formula: "P(A > B) = 1 / (1 + 10^{−(R_A − R_B)/400}) · ΔR_A = K (S_A − P(A > B))",
        note: "Notice a +400 Elo advantage corresponds to 10:1 odds (≈ 90.9% win probability).",
      },
      mount: (ctx) => mountEloBradleyTerry(L().wrapCtx(ctx)),
    },
    {
      id: "extra-gumbel-extreme-tails",
      tier: "phd",
      isExtra: true,
      icon: "🌊",
      title: "Climate Extreme-Value Gumbel Tails",
      prompt: "Drag warming shift Δμ right — watch a rare 100-year flood collapse into an every-decade event!",
      speech: {
        en: "Drag the climate mean shift right to see how a modest average shift multiplies extreme Gumbel flood frequency!",
        fr: "Déplace la moyenne vers la droite pour voir un léger réchauffement multiplier la fréquence des crues centennales !",
        zh: "向右拖动气候均值偏移 Δμ，看看看似温和的平均升温如何让百年一遇洪水变成十年一遇！",
        yue: "向右拉動均值偏移 Δμ，睇下溫和嘅平均變化點樣令百年一遇洪水變成十年一遇！",
      },
      biggerIdea: {
        summary: "By the Fisher-Tippett-Gnedenko theorem, annual block maxima (record floods, heatwaves) converge to Extreme Value distributions like Gumbel. Because tails decay exponentially, shifting the mean by just +1β multiplies exceedances by ~e¹ ≈ 2.7×!",
        formula: "F(x) = exp(−exp(−(x − μ)/β)) · Return Period T = 1 / (1 − F(x*))",
        note: "Extreme Value Theory (EVT) guides seawall engineering, insurance pricing, and climate risk!",
      },
      mount: (ctx) => mountGumbelExtremeTails(L().wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("statistics", "u8-extra-case-studies", chapters);
  }
})();
