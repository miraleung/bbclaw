/* Unit 8 (Extra Material): Rockets, Brachistochrone, MRI, MP3, Epidemics, Weierstrass, Gini, Bridges & Orbits (9 chapters). */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp, fmt, safeDiv } = C;

  function K() {
    return window.CalcLab;
  }

  // 8.1 (3-6 Extra): Rocket Tsiolkovsky Variable-Mass Integration
  function mountRocketTsiolkovsky(ctx) {
    const lab = K();
    const svg = ctx.svg("Rocket variable-mass Tsiolkovsky integration comparing logarithmic vs constant-mass speed", "0 0 640 400");
    ctx.stage.append(svg);

    let massRatio = 4.0; // m0 / mf in [1.5, 8.0]
    let ve = 3.0; // km/s exhaust speed

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toRx = (r) => 332 + ((r - 1.0) / 7.0) * 246;
    const rHandle = ctx.handle(handleLayer, toRx(massRatio), 322, {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "m₀",
      pulse: true,
      attrs: { "aria-label": "Drag rocket fuel mass ratio m0/mf" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((1.0 + safeDiv(px - 332, 246, 0.5) * 7.0) * 10) / 10, 1.4, 8.0);
          if (next !== massRatio) {
            massRatio = next;
            ctx.sfx.tone(240 + massRatio * 35, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      // Left: Rocket fuel tank visual [32..276]
      ctx.shape(drawLayer, "rect", { x: 32, y: 38, width: 244, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "text", { x: 154, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--calc-ink)" }, "Rocket Fuel Tank");

      const bodyH = 190;
      const bodyTop = 104;
      const payloadFrac = 1 / massRatio;
      const payloadH = bodyH * payloadFrac;
      const fuelH = bodyH - payloadH;

      // Rocket nosecone
      ctx.shape(drawLayer, "polygon", { points: `154,74 120,${bodyTop} 188,${bodyTop}`, fill: "var(--calc-sky-bg)", stroke: "var(--calc-ink-blue)", "stroke-width": 2 });
      // Payload
      ctx.shape(drawLayer, "rect", { x: 120, y: bodyTop, width: 68, height: payloadH, fill: "var(--calc-mint-bg)", stroke: "var(--calc-ink-teal)", "stroke-width": 2 });
      // Fuel
      ctx.shape(drawLayer, "rect", { x: 120, y: bodyTop + payloadH, width: 68, height: fuelH, fill: "var(--calc-amber-bg)", stroke: "var(--calc-ink-amber)", "stroke-width": 2 });
      // Exhaust flame
      const flameLen = 18 + ve * 10;
      ctx.shape(drawLayer, "polygon", {
        points: `134,${bodyTop + bodyH} 174,${bodyTop + bodyH} 154,${bodyTop + bodyH + flameLen}`,
        fill: "var(--calc-ink-amber)",
      });
      ctx.shape(drawLayer, "text", { x: 154, y: bodyTop + payloadH * 0.5 + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--calc-mint-fg)" }, "Ship");

      // Right: Δv = v_e ln(m0/mf) integral curve [296..608]
      ctx.shape(drawLayer, "rect", { x: 296, y: 38, width: 312, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "text", { x: 452, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--calc-ink-teal)" }, "Δv = v_e ∫ (dm / m) = v_e ln(m₀/m_f)");

      const toRy = (v) => 316 - clamp(v / 10.0, 0, 1) * 214;
      const logPts = [];
      const linPts = [];
      for (let i = 0; i <= 70; i++) {
        const r = 1.0 + (i / 70) * 7.0;
        logPts.push([toRx(r), toRy(ve * Math.log(r))]);
        // Constant-mass naive approx: ve * (r - 1) / r (burns fuel without lightening rocket!)
        linPts.push([toRx(r), toRy(ve * (1 - 1 / r))]);
      }
      ctx.shape(drawLayer, "path", { d: lab.pathFromPoints(linPts), fill: "none", stroke: "var(--calc-line-strong)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "path", { d: lab.pathFromPoints(logPts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 4 });
      ctx.shape(drawLayer, "line", { x1: 332, y1: 322, x2: 578, y2: 322, stroke: "var(--calc-ink)", "stroke-width": 2 });

      const dv = ve * Math.log(massRatio);
      const dvNaive = ve * (1 - 1 / massRatio);
      ctx.shape(drawLayer, "circle", { cx: toRx(massRatio), cy: toRy(dv), r: 6.5, fill: "var(--calc-ink-amber)" });

      lab.moveHandle(rHandle, toRx(massRatio), 322);

      ctx.status(`As fuel burns away, the lighter rocket accelerates faster — Δv climbs to ${fmt(dv, 2)} km/s!`);
      lab.addReadout(ctx, [
        ["Mass Ratio m₀/m_f", `${fmt(massRatio, 1)}×`, "var(--calc-ink-amber)"],
        ["Rocket Δv = v_e ln(r)", `${fmt(dv, 2)} km/s`, "var(--calc-ink-teal)"],
        ["Heavy-Tank Bound", `${fmt(dvNaive, 2)} km/s`],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2.2", label: "Solid v_e=2.2" },
          { value: "3.0", label: "Kerosene 3.0" },
          { value: "4.4", label: "Hydrolox 4.4" },
        ],
        String(ve),
        (v) => { ve = Number(v); ctx.sfx.whoosh(); render(); },
      ),
    ]);

    render();
  }

  // 8.2 (7-12 Extra): Brachistochrone Cycloid Race
  function mountBrachistochroneRace(ctx) {
    const lab = K();
    const svg = ctx.svg("Animated bead race comparing Straight Line, Circle Arc, Parabola, and Cycloid slides", "0 0 640 400");
    ctx.stage.append(svg);

    let dropH = 2.6; // end drop height y in [1.4, 3.0]
    let raceT = 0;
    let racing = false;
    let rafId = 0;
    let lastTs = 0;

    const toPx = (x) => 84 + (x / 4.2) * 472;
    const toPy = (y) => 332 - ((3.2 - y) / 3.2) * 252; // y is downward drop from 0 at top!

    const g = 9.8;

    function solveCycloid(X, Y) {
      // Solve (theta1 - sin(theta1)) / (1 - cos(theta1)) = X / Y on (0, 2*PI)
      const target = X / Math.max(1e-4, Y);
      let lo = 1e-4;
      let hi = 2 * Math.PI - 1e-4;
      for (let it = 0; it < 44; it++) {
        const mid = 0.5 * (lo + hi);
        const ratio = (mid - Math.sin(mid)) / Math.max(1e-9, 1 - Math.cos(mid));
        if (ratio < target) lo = mid;
        else hi = mid;
      }
      const theta1 = 0.5 * (lo + hi);
      const R = Y / Math.max(1e-9, 1 - Math.cos(theta1));
      const totalT = Math.sqrt(R / g) * theta1;
      return { R, theta1, totalT };
    }

    function buildTracks() {
      const N = 80;
      const X = 4.0;
      const Y = dropH;

      // 1. Straight Line: analytical time sqrt(2*(X^2+Y^2)/(g*Y))
      const lineLen = Math.hypot(X, Y);
      const lineAccel = (g * Y) / lineLen;
      const lineTime = Math.sqrt((2 * lineLen) / lineAccel);
      const linePts = [];
      for (let i = 0; i <= N; i++) {
        const s = i / N;
        linePts.push([X * s, Y * s]);
      }
      const linePos = (t) => {
        const frac = clamp((0.5 * lineAccel * t * t) / lineLen, 0, 1);
        return [X * frac, Y * frac];
      };

      // 2. Root Curve y = Y * (x/X)^0.58: integrate via u^2 = x/X substitution (smooth at origin)
      const p = 0.58;
      const M = 400;
      const du = 1 / M;
      const rootU = [0];
      const rootTimes = [0];
      const rootPts = [];
      let tAcc = 0;
      for (let i = 0; i < M; i++) {
        const u0 = i * du;
        const u1 = (i + 1) * du;
        const um = 0.5 * (u0 + u1);
        const s0 = u0 * u0;
        const s1 = u1 * u1;
        const ds = Math.hypot(X * (s1 - s0), Y * (Math.pow(s1, p) - Math.pow(s0, p)));
        const vMid = Math.sqrt(2 * g * Y * Math.pow(um, 2 * p));
        tAcc += ds / Math.max(1e-9, vMid);
        rootU.push(s1);
        rootTimes.push(tAcc);
      }
      for (let i = 0; i <= N; i++) {
        const s = i / N;
        rootPts.push([X * s, Y * Math.pow(s, p)]);
      }
      const rootPos = (t) => {
        if (t >= tAcc) return [X, Y];
        for (let i = 0; i < rootTimes.length - 1; i++) {
          if (t <= rootTimes[i + 1]) {
            const frac = safeDiv(t - rootTimes[i], rootTimes[i + 1] - rootTimes[i], 0);
            const s = rootU[i] + frac * (rootU[i + 1] - rootU[i]);
            return [X * s, Y * Math.pow(s, p)];
          }
        }
        return [X, Y];
      };

      // 3. True Parametric Brachistochrone Cycloid
      const { R, theta1, totalT: cycTime } = solveCycloid(X, Y);
      const cycPts = [];
      for (let i = 0; i <= N; i++) {
        const th = (i / N) * theta1;
        cycPts.push([R * (th - Math.sin(th)), R * (1 - Math.cos(th))]);
      }
      const cycPos = (t) => {
        const th = clamp(t * Math.sqrt(g / R), 0, theta1);
        return [R * (th - Math.sin(th)), R * (1 - Math.cos(th))];
      };

      return [
        { key: "line", label: "Line", color: "var(--calc-line-strong)", pts: linePts, time: lineTime, posAt: linePos },
        { key: "para", label: "Root Curve", color: "var(--calc-ink-blue)", pts: rootPts, time: tAcc, posAt: rootPos },
        { key: "cyc", label: "Cycloid", color: "var(--calc-ink-teal)", pts: cycPts, time: cycTime, posAt: cycPos },
      ];
    }

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const dropHandle = ctx.handle(handleLayer, toPx(4.0), toPy(dropH), {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "B",
      pulse: true,
      attrs: { "aria-label": "Drag finish drop height" },
      onDrag: {
        onMove: (_px, py) => {
          racing = false;
          raceT = 0;
          const next = clamp(Math.round((3.2 - safeDiv(332 - py, 252, 0.5) * 3.2) * 10) / 10, 1.2, 2.9);
          if (next !== dropH) {
            dropH = next;
            ctx.sfx.tone(240 + dropH * 65, 0.05);
            render();
          }
        },
      },
    });

    function tick(ts) {
      if (!racing) { rafId = 0; return; }
      if (!lastTs) lastTs = ts;
      const dt = Math.min(0.04, (ts - lastTs) / 1000);
      lastTs = ts;
      raceT += dt;
      const tracks = buildTracks();
      const maxT = Math.max(...tracks.map((tr) => tr.time));
      if (raceT >= maxT) {
        raceT = maxT;
        racing = false;
        ctx.sfx.win();
      }
      render();
      if (racing) rafId = requestAnimationFrame(tick);
      else rafId = 0;
    }

    ctx.onCleanup(() => {
      racing = false;
      if (rafId) cancelAnimationFrame(rafId);
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 46, y: 36, width: 548, height: 324, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const tracks = buildTracks();
      const summaryTimes = {};
      tracks.forEach((tr) => {
        summaryTimes[tr.key] = tr.time;
        ctx.shape(layer, "path", {
          d: lab.pathFromPoints(tr.pts.map(([x, y]) => [toPx(x), toPy(y)])),
          fill: "none",
          stroke: tr.color,
          "stroke-width": tr.key === "cyc" ? 4.2 : 3,
        });
        const [bx, by] = tr.posAt(raceT);
        ctx.shape(layer, "circle", { cx: toPx(bx), cy: toPy(by), r: 8, fill: tr.color, stroke: "var(--calc-panel)", "stroke-width": 2 });
      });

      lab.callout(ctx, layer, 320, 66, `Cycloid ${fmt(summaryTimes.cyc, 2)}s beats Root ${fmt(summaryTimes.para, 2)}s & Line ${fmt(summaryTimes.line, 2)}s!`, {
        bg: "var(--calc-mint-bg)",
        color: "var(--calc-mint-fg)",
        stroke: "var(--calc-ink-teal)",
        fontSize: 12.5,
      });

      lab.moveHandle(dropHandle, toPx(4.0), toPy(dropH));

      ctx.status(`Steepest start wins! The cycloid dips early for speed and wins in ${fmt(summaryTimes.cyc, 2)}s!`, "good");
      lab.addReadout(ctx, [
        ["Cycloid Time", `${fmt(summaryTimes.cyc, 3)} s`, "var(--calc-ink-teal)"],
        ["Root Curve Time", `${fmt(summaryTimes.para, 3)} s`, "var(--calc-ink-blue)"],
        ["Straight Ramp", `${fmt(summaryTimes.line, 3)} s`],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("▶ Drop All Beads!", () => {
        raceT = 0;
        racing = true;
        lastTs = 0;
        ctx.sfx.whoosh();
        rafId = requestAnimationFrame(tick);
      }, { primary: true }),
      ctx.btn("↺ Reset Start", () => {
        racing = false;
        raceT = 0;
        ctx.sfx.pop();
        render();
      }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 8.3 (HS Extra): MRI k-Space Sinc-Pulse Gibbs Ringing
  function mountMriGibbsRinging(ctx) {
    const lab = K();
    const svg = ctx.svg("MRI k-space truncation producing Gibbs edge ringing and Hanning filter cure", "0 0 640 400");
    ctx.stage.append(svg);

    let kMax = 10;
    let hanning = false;

    // 1D phantom tissue profile: box on [-1.1, 1.1]
    const toPx = (x) => 320 + x * 88;
    const toPy = (y) => 316 - y * 176;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const kHandle = ctx.handle(handleLayer, 88 + ((kMax - 4) / 28) * 464, 348, {
      color: "var(--calc-ink-blue)",
      r: 12,
      hitR: 24,
      label: "K",
      pulse: true,
      attrs: { "aria-label": "Drag k-space frequency cutoff K" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 88) / 464) * 28) + 4, 4, 32);
          if (next !== kMax) {
            kMax = next;
            ctx.sfx.tone(240 + kMax * 10, 0.04);
            render();
          }
        },
      },
    });

    function reconPhantom(x) {
      // Fourier cosine series of top-hat height 1 on [-a, a] over [-pi, pi], a = 1.2
      const a = 1.2;
      let sum = a / Math.PI;
      for (let k = 1; k <= kMax; k++) {
        const w = hanning ? 0.5 * (1 + Math.cos((Math.PI * k) / (kMax + 1))) : 1.0;
        sum += w * (2 / (k * Math.PI)) * Math.sin(k * a) * Math.cos(k * x);
      }
      return sum;
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 296, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      // True phantom box
      ctx.shape(plotLayer, "polyline", {
        points: `${toPx(-2.6)},${toPy(0)} ${toPx(-1.2)},${toPy(0)} ${toPx(-1.2)},${toPy(1)} ${toPx(1.2)},${toPy(1)} ${toPx(1.2)},${toPy(0)} ${toPx(2.6)},${toPy(0)}`,
        fill: "none",
        stroke: "var(--calc-line-strong)",
        "stroke-width": 2.2,
        "stroke-dasharray": "5 4",
      });

      const pts = [];
      let maxVal = 0;
      for (let i = 0; i <= 200; i++) {
        const xv = -2.6 + (i / 200) * 5.2;
        const yv = reconPhantom(xv);
        if (yv > maxVal) maxVal = yv;
        pts.push([toPx(xv), clamp(toPy(yv), 54, 326)]);
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: hanning ? "var(--calc-ink-teal)" : "var(--calc-ink-blue)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "line", { x1: 88, y1: 348, x2: 552, y2: 348, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      const ringPct = Math.max(0, (maxVal - 1) * 100);
      lab.callout(ctx, plotLayer, 320, 66, hanning ? `Hanning Window ON (K=${kMax}): Ringing Calmed (+${fmt(ringPct, 1)}%)` : `Hard Cutoff K=${kMax}: Sinc Gibbs Ringing +${fmt(ringPct, 1)}%`, {
        bg: hanning ? "var(--calc-mint-bg)" : "var(--calc-amber-bg)",
        color: hanning ? "var(--calc-mint-fg)" : "var(--calc-amber-fg)",
        stroke: hanning ? "var(--calc-ink-teal)" : "var(--calc-ink-amber)",
        fontSize: 12.5,
      });

      lab.moveHandle(kHandle, 88 + ((kMax - 4) / 28) * 464, 348);

      ctx.status(
        hanning
          ? `Tapering k-space edges removes MRI Gibbs ghost lines at a small blur cost!`
          : `Hard MRI frequency truncation convolves tissue edges with oscillating sinc ripples!`,
      );
      lab.addReadout(ctx, [
        ["k-Space Cutoff K", String(kMax), "var(--calc-ink-blue)"],
        ["Apodization", hanning ? "Hanning Taper" : "Hard Boxcar"],
        ["Edge Overshoot", `+${fmt(ringPct, 1)}%`, ringPct < 2 ? "var(--calc-ink-green)" : "var(--calc-ink-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "box", label: "Hard k-Cutoff" },
          { value: "hann", label: "Hanning Filter" },
        ],
        hanning ? "hann" : "box",
        (v) => { hanning = v === "hann"; ctx.sfx.chime(); render(); },
      ),
      ctx.btn("High Res K=32", () => { kMax = 32; ctx.sfx.pop(); render(); }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  // 8.4 (HS Extra): Audio MP3 MDCT Fourier Windows
  function mountMp3MdctWindows(ctx) {
    const lab = K();
    const svg = ctx.svg("MP3 MDCT overlapping sine windows satisfying Princen-Bradley power sum equals 1", "0 0 640 400");
    ctx.stage.append(svg);

    let shift = 0.5; // overlap fraction [0.2, 0.8] (0.5 = 50% overlap!)
    let winMode = "sine"; // sine (MDCT w^2 sum = 1!) | rect (clicks!)

    const toPx = (x) => 76 + (x / 2.0) * 488;
    const toPy = (y) => 316 - y * 190;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const sHandle = ctx.handle(handleLayer, toPx(0.5 + shift), 348, {
      color: "var(--calc-ink-amber)",
      r: 12,
      hitR: 24,
      label: "Δ",
      pulse: true,
      attrs: { "aria-label": "Drag second MDCT frame offset" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((((px - 76) / 488) * 2.0 - 0.5) * 20) / 20, 0.25, 0.85);
          if (next !== shift) {
            shift = next;
            if (Math.abs(shift - 0.5) < 0.03) ctx.sfx.win();
            else ctx.sfx.tone(240 + shift * 200, 0.05);
            render();
          }
        },
      },
    });

    function winFn(u) {
      if (u < 0 || u > 1) return 0;
      return winMode === "sine" ? Math.sin(Math.PI * u) : 1.0;
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 296, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const w1Pts = [];
      const w2Pts = [];
      const sumPts = [];
      let maxFlatErr = 0;
      for (let i = 0; i <= 140; i++) {
        const xv = (i / 140) * 2.0;
        const v1 = winFn(xv);
        const v2 = winFn(xv - shift);
        const pSum = v1 * v1 + v2 * v2;
        if (xv >= shift && xv <= 1.0) {
          maxFlatErr = Math.max(maxFlatErr, Math.abs(pSum - 1.0));
        }
        w1Pts.push([toPx(xv), toPy(v1)]);
        w2Pts.push([toPx(xv), toPy(v2)]);
        sumPts.push([toPx(xv), clamp(toPy(pSum), 52, 316)]);
      }

      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(w1Pts), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 3.4 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(w2Pts), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3.4 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(sumPts), fill: "none", stroke: maxFlatErr < 0.03 ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)", "stroke-width": 3.2, "stroke-dasharray": "6 4" });
      ctx.shape(plotLayer, "line", { x1: 76, y1: 348, x2: 564, y2: 348, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      const locked = winMode === "sine" && Math.abs(shift - 0.5) < 0.03;
      lab.callout(ctx, plotLayer, 320, 66, locked ? "🎧 Princen-Bradley Lock! w₁² + w₂² = 1.000 (Zero Clicks!)" : `Power Sum Error in Overlap = ${fmt(maxFlatErr, 3)}`, {
        bg: locked ? "var(--calc-mint-bg)" : "var(--calc-rose-bg)",
        color: locked ? "var(--calc-mint-fg)" : "var(--calc-rose-fg)",
        stroke: locked ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)",
        fontSize: 12.5,
      });

      lab.moveHandle(sHandle, toPx(0.5 + shift), 348);

      ctx.status(
        locked
          ? `✨ At 50% shift, sin²(πx) + cos²(πx) = 1 stitches MP3 frames seamlessly!`
          : `Slide frame offset Δ to 0.50 with Sine MDCT window to eliminate boundary distortion!`,
        locked ? "good" : "warn",
      );
      lab.addReadout(ctx, [
        ["Window Shape", winMode === "sine" ? "MDCT Sine" : "Rectangular"],
        ["Frame Shift Δ", `${fmt(shift, 2)} (goal 0.50)`],
        ["Overlap Power Err", fmt(maxFlatErr, 4), locked ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "sine", label: "MDCT Sine Window" },
          { value: "rect", label: "Hard Rectangle" },
        ],
        winMode,
        (v) => { winMode = v; ctx.sfx.pop(); render(); },
      ),
      ctx.btn("Snap Δ = 0.50", () => { winMode = "sine"; shift = 0.5; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 8.5 (UG Extra): Epidemiology Area-Under-Curve Final Size
  function mountEpidemicSirAuc(ctx) {
    const lab = K();
    const svg = ctx.svg("SIR epidemic ODE curves linking infection rate beta and recovery gamma to area under I(t)", "0 0 640 400");
    ctx.stage.append(svg);

    let beta = 0.55;
    let gamma = 0.25;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bHandle = ctx.handle(handleLayer, 88 + ((beta - 0.1) / 0.9) * 464, 348, {
      color: "var(--calc-ink-crimson)",
      r: 12,
      hitR: 24,
      label: "β",
      pulse: true,
      attrs: { "aria-label": "Drag infection contact rate beta" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((0.1 + safeDiv(px - 88, 464, 0.5) * 0.9) * 20) / 20, 0.1, 1.0);
          if (next !== beta) {
            beta = next;
            ctx.sfx.tone(240 + beta * 200, 0.05);
            render();
          }
        },
      },
    });

    function integrateSir() {
      let s = 0.98;
      let i = 0.02;
      let r = 0.0;
      const dt = 0.25;
      const Tmax = 60;
      const steps = Math.round(Tmax / dt);
      const ptsS = [[0, s]];
      const ptsI = [[0, i]];
      const ptsR = [[0, r]];
      let aucI = 0;

      for (let k = 0; k < steps; k++) {
        const ds = -beta * s * i;
        const di = beta * s * i - gamma * i;
        const dr = gamma * i;
        s = clamp(s + ds * dt, 0, 1);
        i = clamp(i + di * dt, 0, 1);
        r = clamp(r + dr * dt, 0, 1);
        aucI += i * dt;
        const t = (k + 1) * dt;
        ptsS.push([t, s]);
        ptsI.push([t, i]);
        ptsR.push([t, r]);
      }
      return { ptsS, ptsI, ptsR, aucI, finalR: r };
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 296, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const sim = integrateSir();
      const toPx = (t) => 76 + (t / 60) * 488;
      const toPy = (y) => 318 - y * 234;

      const iPoly = [[toPx(0), toPy(0)], ...sim.ptsI.map(([t, y]) => [toPx(t), toPy(y)]), [toPx(60), toPy(0)]];
      ctx.shape(plotLayer, "polygon", { points: iPoly.map((p) => p.join(",")).join(" "), fill: "var(--calc-rose-bg)", "fill-opacity": 0.68 });

      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(sim.ptsS.map(([t, y]) => [toPx(t), toPy(y)])), fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 3 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(sim.ptsI.map(([t, y]) => [toPx(t), toPy(y)])), fill: "none", stroke: "var(--calc-ink-crimson)", "stroke-width": 3.5 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(sim.ptsR.map(([t, y]) => [toPx(t), toPy(y)])), fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 3 });
      ctx.shape(plotLayer, "line", { x1: 88, y1: 348, x2: 552, y2: 348, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      const r0 = safeDiv(beta, gamma, 1);
      lab.callout(ctx, plotLayer, 320, 66, `R₀ = ${fmt(r0, 2)}: γ ∫ I(t)dt = ${fmt(gamma * sim.aucI, 3)} ≈ Final R(∞) = ${fmt(sim.finalR, 3)}`, {
        bg: r0 <= 1 ? "var(--calc-mint-bg)" : "var(--calc-amber-bg)",
        color: r0 <= 1 ? "var(--calc-mint-fg)" : "var(--calc-amber-fg)",
        stroke: r0 <= 1 ? "var(--calc-ink-teal)" : "var(--calc-ink-amber)",
        fontSize: 12.5,
      });

      lab.moveHandle(bHandle, 88 + ((beta - 0.1) / 0.9) * 464, 348);

      ctx.status(
        r0 <= 1
          ? `Herd threshold R₀ = ${fmt(r0, 2)} ≤ 1: infection fizzles out without an outbreak!`
          : `Outbreak R₀ = ${fmt(r0, 2)} > 1: area ∫ I(t)dt times γ gives exact total infected ${fmt(sim.finalR * 100, 1)}% !`,
        r0 <= 1 ? "good" : "",
      );
      lab.addReadout(ctx, [
        ["R₀ = β / γ", fmt(r0, 2), r0 <= 1 ? "var(--calc-ink-green)" : "var(--calc-ink-crimson)"],
        ["Area ∫ I(t) dt", fmt(sim.aucI, 2), "var(--calc-ink-crimson)"],
        ["Final Infected R(∞)", `${fmt(sim.finalR * 100, 1)}%`, "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.2", label: "Slow Recov γ=0.2" },
          { value: "0.25", label: "γ=0.25" },
          { value: "0.4", label: "Fast Recov γ=0.4" },
        ],
        String(gamma),
        (v) => { gamma = Number(v); ctx.sfx.pop(); render(); },
      ),
      ctx.btn("Push R₀ < 1", () => { beta = 0.2; gamma = 0.3; ctx.sfx.win(); render(); }, { className: "calc-btn-mint" }),
    ]);

    render();
  }

  // 8.6 (MS Extra Challenge): Continuous Nowhere-Differentiable Weierstrass Wave
  function mountWeierstrassMonster(ctx) {
    const lab = K();
    const svg = ctx.svg("Weierstrass continuous nowhere differentiable fractal wave across magnification levels", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 0.55;
    let b = 5;
    let zoom = 1; // 1, 4, 16

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const aHandle = ctx.handle(handleLayer, 88 + ((a - 0.15) / 0.65) * 464, 348, {
      color: "var(--calc-ink-violet)",
      r: 12,
      hitR: 24,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag amplitude factor a" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((0.15 + safeDiv(px - 88, 464, 0.5) * 0.65) * 20) / 20, 0.15, 0.8);
          if (next !== a) {
            a = next;
            ctx.sfx.tone(240 + a * 260, 0.05);
            render();
          }
        },
      },
    });

    function evalW(x) {
      let sum = 0;
      for (let n = 0; n < 10; n++) {
        sum += Math.pow(a, n) * Math.cos(Math.pow(b, n) * Math.PI * x);
      }
      return sum;
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 296, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const span = 2.0 / zoom;
      const toPx = (x) => 320 + (x / span) * 244;
      const yMax = 1 / (1 - a) + 0.2;
      const toPy = (y) => 200 - (y / yMax) * 116;

      const pts = [];
      const N = 260;
      for (let i = 0; i <= N; i++) {
        const xv = -span + (i / N) * 2 * span;
        pts.push([toPx(xv), clamp(toPy(evalW(xv)), 56, 326)]);
      }
      const ab = a * b;
      const fractal = ab > 1.0;

      ctx.shape(plotLayer, "path", {
        d: lab.pathFromPoints(pts),
        fill: "none",
        stroke: fractal ? "var(--calc-ink-violet)" : "var(--calc-ink-teal)",
        "stroke-width": 2.4,
      });
      ctx.shape(plotLayer, "line", { x1: 88, y1: 348, x2: 552, y2: 348, stroke: "var(--calc-line-strong)", "stroke-width": 4, "stroke-linecap": "round" });

      lab.callout(ctx, plotLayer, 320, 66, `a=${fmt(a, 2)}, b=${b} ⇒ a·b = ${fmt(ab, 2)} ${fractal ? "> 1 (Nowhere Smooth!)" : "≤ 1 (Tame)"}`, {
        bg: fractal ? "var(--calc-violet-bg)" : "var(--calc-mint-bg)",
        color: fractal ? "var(--calc-violet-fg)" : "var(--calc-mint-fg)",
        stroke: fractal ? "var(--calc-ink-violet)" : "var(--calc-ink-teal)",
        fontSize: 12.5,
      });

      lab.moveHandle(aHandle, 88 + ((a - 0.15) / 0.65) * 464, 348);

      ctx.status(
        fractal
          ? `Even zoomed ${zoom}×, finer teeth appear endlessly — continuous everywhere, differentiable NOWHERE!`
          : `With a·b ≤ 1, the series stays tame enough to calm down under zoom!`,
      );
      lab.addReadout(ctx, [
        ["Params (a, b)", `a=${fmt(a, 2)}, b=${b} (ab=${fmt(ab, 2)})`, "var(--calc-ink-violet)"],
        ["Zoom Level", `${zoom}×`],
        ["Smoothness", fractal ? "C⁰ Nowhere C¹!" : "Convergent Slopes"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1", label: "Zoom 1×" },
          { value: "4", label: "4×" },
          { value: "16", label: "16×" },
        ],
        String(zoom),
        (v) => { zoom = Number(v); ctx.sfx.chime(); render(); },
      ),
      ctx.chipGroup(
        [
          { value: "3", label: "b=3" },
          { value: "5", label: "b=5" },
          { value: "7", label: "b=7" },
        ],
        String(b),
        (v) => { b = Number(v); ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 8.7 (UG Extra): Economics Gini & Lorenz Integral
  function mountGiniLorenz(ctx) {
    const lab = K();
    const svg = ctx.svg("Lorenz wealth curve inside unit square measuring Gini inequality integral", "0 0 640 400");
    ctx.stage.append(svg);

    let p = 2.2; // Lorenz curve L(x) = x^p, Gini = (p-1)/(p+1)

    const ox = 164;
    const oy = 334;
    const sz = 276;
    const toPx = (x) => ox + x * sz;
    const toPy = (y) => oy - y * sz;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const midHandle = ctx.handle(handleLayer, toPx(0.5), toPy(Math.pow(0.5, p)), {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "L",
      pulse: true,
      attrs: { "aria-label": "Drag Lorenz curve bow downward or upward" },
      onDrag: {
        onMove: (_px, py) => {
          const yVal = clamp((oy - py) / sz, 0.04, 0.49);
          // 0.5^p = yVal => p = log(yVal) / log(0.5)
          const nextP = clamp(Math.round((Math.log(yVal) / Math.log(0.5)) * 10) / 10, 1.0, 5.0);
          if (nextP !== p) {
            p = nextP;
            ctx.sfx.tone(240 + p * 55, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 324, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "rect", { x: ox, y: oy - sz, width: sz, height: sz, fill: "var(--calc-panel-alt)", stroke: "var(--calc-line-strong)", "stroke-width": 1.8 });

      // Line of equality y = x
      ctx.shape(plotLayer, "line", { x1: ox, y1: oy, x2: ox + sz, y2: oy - sz, stroke: "var(--calc-ink-teal)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });

      // Area A between y=x and L(x)=x^p
      const polyPts = [[ox, oy]];
      const lPts = [];
      for (let i = 0; i <= 60; i++) {
        const xv = i / 60;
        const yv = Math.pow(xv, p);
        polyPts.push([toPx(xv), toPy(yv)]);
        lPts.push([toPx(xv), toPy(yv)]);
      }
      polyPts.push([ox + sz, oy - sz]);

      ctx.shape(plotLayer, "polygon", { points: polyPts.map((pt) => pt.join(",")).join(" "), fill: "var(--calc-amber-bg)", "fill-opacity": 0.78 });
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(lPts), fill: "none", stroke: "var(--calc-ink-amber)", "stroke-width": 4 });

      const gini = (p - 1) / (p + 1);
      const bottomHalfShare = Math.pow(0.5, p) * 100;
      lab.callout(ctx, plotLayer, 320, 62, `Gini G = 2∫₀¹ (x − L(x)) dx = ${fmt(gini, 3)}`, {
        bg: gini < 0.2 ? "var(--calc-mint-bg)" : "var(--calc-amber-bg)",
        color: gini < 0.2 ? "var(--calc-mint-fg)" : "var(--calc-amber-fg)",
        stroke: gini < 0.2 ? "var(--calc-ink-teal)" : "var(--calc-ink-amber)",
        fontSize: 13,
      });

      lab.moveHandle(midHandle, toPx(0.5), toPy(Math.pow(0.5, p)));

      ctx.status(`Poorest 50% hold ${fmt(bottomHalfShare, 1)}% of total income → Gini index G = ${fmt(gini, 3)}!`);
      lab.addReadout(ctx, [
        ["Lorenz Exponent p", fmt(p, 1)],
        ["Bottom 50% Share", `${fmt(bottomHalfShare, 1)}%`, "var(--calc-ink-blue)"],
        ["Gini Index G ∈ [0,1]", fmt(gini, 3), "var(--calc-ink-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.btn("Equal (G=0)", () => { p = 1.0; ctx.sfx.win(); render(); }, { className: "calc-btn-mint" }),
      ctx.btn("Moderate (G≈0.33)", () => { p = 2.0; ctx.sfx.pop(); render(); }, { className: "calc-btn-sky" }),
      ctx.btn("Skewed (G≈0.60)", () => { p = 4.0; ctx.sfx.chime(); render(); }, { className: "calc-btn-amber" }),
    ]);

    render();
  }

  // 8.8 (MS Extra): Bridge Arch Arc-Length & Cable Tension
  function mountBridgeCatenaryArc(ctx) {
    const lab = K();
    const svg = ctx.svg("Bridge suspension parabola versus hanging catenary measuring arc length and cable tension", "0 0 640 400");
    ctx.stage.append(svg);

    let shape = "catenary"; // catenary | parabola
    let sag = 1.2; // sag depth in m-scaled units [0.4, 2.2]
    const halfSpan = 2.0;

    const toPx = (x) => 320 + x * 116; // [-2, 2] -> [88, 552]
    const toPy = (y) => 126 + y * 86;  // sag downward from tower tops y=0

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const sagHandle = ctx.handle(handleLayer, toPx(0), toPy(sag), {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "sag",
      pulse: true,
      attrs: { "aria-label": "Drag bridge cable midpoint sag" },
      onDrag: {
        onMove: (_px, py) => {
          const next = clamp(Math.round(((py - 126) / 86) * 20) / 20, 0.4, 2.2);
          if (next !== sag) {
            sag = next;
            ctx.sfx.tone(240 + sag * 110, 0.05);
            render();
          }
        },
      },
    });

    function solveCatenaryA() {
      // sag = a * (cosh(halfSpan / a) - 1) -> binary search a
      let lo = 0.4;
      let hi = 20.0;
      for (let it = 0; it < 28; it++) {
        const mid = 0.5 * (lo + hi);
        const s = mid * (Math.cosh(halfSpan / mid) - 1);
        if (s > sag) lo = mid;
        else hi = mid;
      }
      return 0.5 * (lo + hi);
    }

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 46, y: 36, width: 548, height: 320, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      // Bridge towers
      ctx.shape(plotLayer, "line", { x1: toPx(-halfSpan), y1: 112, x2: toPx(-halfSpan), y2: 332, stroke: "var(--calc-line-strong)", "stroke-width": 8 });
      ctx.shape(plotLayer, "line", { x1: toPx(halfSpan), y1: 112, x2: toPx(halfSpan), y2: 332, stroke: "var(--calc-line-strong)", "stroke-width": 8 });
      // Road deck
      ctx.shape(plotLayer, "line", { x1: 68, y1: 322, x2: 572, y2: 322, stroke: "var(--calc-ink)", "stroke-width": 3 });

      const aCat = solveCatenaryA();
      const yCurve = (x) => {
        if (shape === "catenary") return sag - aCat * (Math.cosh(x / aCat) - 1);
        return sag * (1 - (x * x) / (halfSpan * halfSpan));
      };
      const dyCurve = (x) => {
        if (shape === "catenary") return -Math.sinh(x / aCat);
        return -(2 * sag * x) / (halfSpan * halfSpan);
      };

      const pts = [];
      let arcLen = 0;
      const N = 100;
      const dx = (2 * halfSpan) / N;
      for (let i = 0; i <= N; i++) {
        const xv = -halfSpan + i * dx;
        const yv = yCurve(xv);
        pts.push([toPx(xv), toPy(yv)]);
        if (i < N) {
          const xm = xv + 0.5 * dx;
          arcLen += Math.sqrt(1 + Math.pow(dyCurve(xm), 2)) * dx;
        }
      }
      ctx.shape(plotLayer, "path", { d: lab.pathFromPoints(pts), fill: "none", stroke: shape === "catenary" ? "var(--calc-ink-teal)" : "var(--calc-ink-blue)", "stroke-width": 4.5 });

      const endSlope = Math.abs(dyCurve(halfSpan));
      const horizTension = shape === "catenary" ? aCat : (halfSpan * halfSpan) / (2 * sag);
      const anchorTension = horizTension * Math.sqrt(1 + endSlope * endSlope);

      lab.callout(ctx, plotLayer, 320, 68, `Cable Length = ${fmt(arcLen, 3)}  |  Anchor Tension = ${fmt(anchorTension, 2)}×w`, {
        bg: "var(--calc-sky-bg)",
        color: "var(--calc-sky-fg)",
        stroke: "var(--calc-ink-blue)",
        fontSize: 12.5,
      });

      lab.moveHandle(sagHandle, toPx(0), toPy(sag));

      ctx.status(`Tighter cables (small sag ${fmt(sag, 2)}) skyrocket anchor tension ${fmt(anchorTension, 2)}×w!`);
      lab.addReadout(ctx, [
        ["Cable Shape", shape === "catenary" ? "Catenary (cosh)" : "Loaded Parabola"],
        ["Arc Length ∫√(1+y'²)", fmt(arcLen, 3), "var(--calc-ink-teal)"],
        ["Anchor Tension T", `${fmt(anchorTension, 2)}×w`, "var(--calc-ink-amber)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "catenary", label: "Hanging Catenary" },
          { value: "parabola", label: "Deck Parabola" },
        ],
        shape,
        (v) => { shape = v; ctx.sfx.pop(); render(); },
      ),
      ctx.btn("Deep Sag (1.8)", () => { sag = 1.8; ctx.sfx.chime(); render(); }, { className: "calc-btn-mint" }),
    ]);

    render();
  }

  // 8.9 (PhD Extra): Orbital Hohmann Transfer Δv
  function mountOrbitalHohmann(ctx) {
    const lab = K();
    const svg = ctx.svg("Hohmann elliptical transfer orbit connecting inner circular orbit r1 to outer orbit r2", "0 0 640 400");
    ctx.stage.append(svg);

    let ratio = 2.4; // r2 / r1 in [1.4, 3.6]
    let nu = Math.PI * 0.45; // spacecraft phase along transfer ellipse [0, pi]

    const cx = 290;
    const cy = 200;
    const r1Px = 44;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rHandle = ctx.handle(handleLayer, cx + r1Px * ratio, cy, {
      color: "var(--calc-ink-amber)",
      r: 13,
      hitR: 25,
      label: "r₂",
      pulse: true,
      attrs: { "aria-label": "Drag target outer orbit radius r2" },
      onDrag: {
        onMove: (px, py) => {
          const dist = Math.hypot(px - cx, py - cy);
          const next = clamp(Math.round((dist / r1Px) * 10) / 10, 1.4, 3.5);
          if (next !== ratio) {
            ratio = next;
            ctx.sfx.tone(240 + ratio * 75, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 42, y: 34, width: 556, height: 332, rx: 16, fill: "var(--calc-panel)", stroke: "var(--calc-line)", "stroke-width": 1.6 });

      const r2Px = r1Px * ratio;
      // Inner orbit r1, outer orbit r2
      ctx.shape(layer, "circle", { cx, cy, r: r1Px, fill: "none", stroke: "var(--calc-ink-blue)", "stroke-width": 2.4 });
      ctx.shape(layer, "circle", { cx, cy, r: r2Px, fill: "none", stroke: "var(--calc-ink-teal)", "stroke-width": 2.4 });

      // Transfer ellipse: periapsis on right (+r1Px) -> apoapsis on left (-r2Px)
      const aPx = 0.5 * (r1Px + r2Px);
      const e = (r2Px - r1Px) / (r1Px + r2Px);
      const bPx = aPx * Math.sqrt(1 - e * e);
      const ellCx = cx - aPx + r1Px; // focus at cx!
      ctx.shape(layer, "ellipse", {
        cx: ellCx,
        cy,
        rx: aPx,
        ry: bPx,
        fill: "none",
        stroke: "var(--calc-ink-amber)",
        "stroke-width": 2.8,
        "stroke-dasharray": "6 4",
      });

      // Central planet
      ctx.shape(layer, "circle", { cx, cy, r: 12, fill: "var(--calc-ink-blue)" });
      ctx.shape(layer, "circle", { cx: cx + r1Px, cy, r: 5.5, fill: "var(--calc-ink-amber)" });
      ctx.shape(layer, "circle", { cx: cx - r2Px, cy, r: 5.5, fill: "var(--calc-ink-teal)" });

      // Craft along top half of transfer ellipse
      const p = aPx * (1 - e * e);
      const radNu = p / (1 + e * Math.cos(nu));
      const sx = cx + radNu * Math.cos(nu);
      const sy = cy - radNu * Math.sin(nu);
      ctx.shape(layer, "text", { x: sx, y: sy + 6, "text-anchor": "middle", "font-size": 20 }, "🛰️");

      // Normalized vis-viva burns (mu = r1 = 1, v1 = 1)
      const dv1 = Math.sqrt((2 * ratio) / (1 + ratio)) - 1;
      const dv2 = Math.sqrt(1 / ratio) * (1 - Math.sqrt(2 / (1 + ratio)));
      const dvTot = dv1 + dv2;

      lab.callout(ctx, layer, 320, 62, `r₂/r₁ = ${fmt(ratio, 1)}: Δv₁ = ${fmt(dv1, 3)}, Δv₂ = ${fmt(dv2, 3)}, Total = ${fmt(dvTot, 3)} v₁`, {
        bg: "var(--calc-mint-bg)",
        color: "var(--calc-mint-fg)",
        stroke: "var(--calc-ink-teal)",
        fontSize: 12.5,
      });

      lab.moveHandle(rHandle, cx + r2Px, cy);

      ctx.status(`Two tangential vis-viva burns (Δv₁=${fmt(dv1, 3)}, Δv₂=${fmt(dv2, 3)}) climb cleanly to r₂ = ${fmt(ratio, 1)}r₁!`);
      lab.addReadout(ctx, [
        ["Orbit Ratio r₂/r₁", `${fmt(ratio, 1)}×`, "var(--calc-ink-amber)"],
        ["Burn 1 + Burn 2", `${fmt(dv1, 3)} + ${fmt(dv2, 3)}`, "var(--calc-ink-blue)"],
        ["Total Δv / v₁", fmt(dvTot, 4), "var(--calc-ink-teal)"],
      ]);
    }

    lab.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.1", label: "Burn 1 (ν≈0)" },
          { value: "1.4", label: "Coast (ν=1.4)" },
          { value: "3.05", label: "Burn 2 (ν≈π)" },
        ],
        String(nu),
        (v) => { nu = Number(v); ctx.sfx.whoosh(); render(); },
      ),
      ctx.btn("Moon Hop (3.4×)", () => { ratio = 3.4; ctx.sfx.chime(); render(); }, { className: "calc-btn-sky" }),
    ]);

    render();
  }

  S.registerUnit("calculus", "u8-extra-calculus", [
    {
      id: "extra-rocket-tsiolkovsky",
      tier: "3-6",
      isExtra: true,
      icon: "🚀",
      title: "Rocket Variable-Mass Flight",
      prompt: "Drag fuel ratio m₀/m_f and change exhaust speed — see why lighter tanks boost Δv!",
      speech: {
        en: "Drag the rocket fuel tank ratio higher and see why shedding fuel weight makes the rocket speed up faster!",
        fr: "Augmente le ratio de carburant et découvre pourquoi s'alléger en vol fait accélérer la fusée plus vite !",
        zh: "增大火箭燃料质量比，看随着燃料不断喷出、火箭变轻，加速越来越快！",
        yue: "加大火箭燃料質量比，睇下隨住燃料噴出、火箭變輕，加速點樣越嚟越快！",
      },
      biggerIdea: {
        summary: "Because a rocket loses fuel mass m(t) every second, integrating dv = −v_e dm/m produces Tsiolkovsky's logarithmic rocket equation Δv = v_e ln(m₀/m_f)!",
        formula: "Δv = ∫_{m_f}^{m₀} v_e (dm/m) = v_e ln(m₀ / m_f)",
        note: "Notice the solid teal logarithm climbs far past the dashed constant-mass curve!",
      },
      mount: (ctx) => mountRocketTsiolkovsky(K().wrapCtx(ctx)),
    },
    {
      id: "extra-brachistochrone-race",
      tier: "7-12",
      isExtra: true,
      icon: "🛷",
      title: "Brachistochrone Cycloid Race",
      prompt: "Drop all beads down Line, Root Curve, and Cycloid — drag finish B to test gravity's fastest slide!",
      speech: {
        en: "Start the bead race and see why dipping down steeply early beats the straight ramp every time!",
        fr: "Lance la course de billes et découvre pourquoi plonger tôt bat toujours la pente droite !",
        zh: "按下比赛按钮放出小球，看先陡后缓的摆线滑道为什么每次都比直线更快到达终点！",
        yue: "撳掣放出波仔比賽，睇下先斜後緩嘅擺線滑梯點解次次都贏過直線斜坡！",
      },
      biggerIdea: {
        summary: "Speed grows with drop depth as √(2gy). Dipping steep early maximizes speed across the rest of the trip—making the cycloid the unique fastest descent curve!",
        formula: "T[y] = ∫ √((1 + y'²) / (2gy)) dx",
        note: "Tap Drop All Beads! and watch the teal cycloid bead cross first!",
      },
      mount: (ctx) => mountBrachistochroneRace(K().wrapCtx(ctx)),
    },
    {
      id: "extra-mri-gibbs-ringing",
      tier: "hs",
      isExtra: true,
      icon: "🧠",
      title: "MRI k-Space Gibbs Ringing",
      prompt: "Drag k-space cutoff K and toggle Hanning filter to calm edge ringing on a scan slice!",
      speech: {
        en: "Adjust MRI frequency cutoff K and flip on the Hanning taper to calm Gibbs ghost rings at sharp edges!",
        fr: "Ajuste la coupure fréquentielle K de l'IRM et active le filtre de Hanning pour calmer les anneaux de Gibbs !",
        zh: "拖动核磁共振 k 空间截断频率 K，并开启汉宁窗滤波器抚平图像边缘的吉布斯振铃伪影！",
        yue: "拖動 MRI k-空間截斷頻率 K，並開啟 Hanning 濾波器撫平邊緣嘅吉布斯振鈴偽影！",
      },
      biggerIdea: {
        summary: "MRI scanners sample finite frequency bands [−K, K] in k-space. Multiplying by a boxcar in frequency convolves the image with oscillating sinc(2Kx) ripples—which smooth window tapers cure!",
        formula: "f_K(x) = (f * 2K sinc(2Kx))(x)",
        note: "Toggle Hanning Filter to watch edge overshoot drop from ~9% down near 1%!",
      },
      mount: (ctx) => mountMriGibbsRinging(K().wrapCtx(ctx)),
    },
    {
      id: "extra-mp3-mdct-windows",
      tier: "hs",
      isExtra: true,
      icon: "🎧",
      title: "Audio MP3 MDCT Windows",
      prompt: "Slide overlapping sine windows across a tone to satisfy w₁² + w₂² = 1 with zero clicks!",
      speech: {
        en: "Line up overlapping sine windows at 50% shift so neighboring audio frames stitch together seamlessly!",
        fr: "Aligne les fenêtres sinus à recouvrement de 50% pour raccorder les trames audio MP3 sans clic !",
        zh: "把相邻正弦窗滑动到50%重叠位置，让平方和恒等于1从而消除MP3帧边界杂音！",
        yue: "將相鄰正弦窗拉到50%重疊位置，令平方和恆等於1嚟消除MP3幀邊界雜音！",
      },
      biggerIdea: {
        summary: "MP3 audio chops sound into overlapping blocks using a sine window w(x) = sin(πx). Because sin²(πx) + cos²(πx) = 1 at 50% overlap (Princen-Bradley), blocks reconstruct perfectly!",
        formula: "w²(n) + w²(n + N/2) = 1   (Princen-Bradley)",
        note: "Compare MDCT Sine Window against Hard Rectangle to see why flat cuts distort!",
      },
      mount: (ctx) => mountMp3MdctWindows(K().wrapCtx(ctx)),
    },
    {
      id: "extra-epidemic-sir-auc",
      tier: "ug",
      isExtra: true,
      icon: "🦠",
      title: "Epidemic Area-Under-Curve",
      prompt: "Drag contact rate β and recovery γ to connect peak curves to total ∫ I(t) dt epidemic size!",
      speech: {
        en: "Adjust transmission and recovery rates to see how the area under the active infection curve predicts total cases!",
        fr: "Ajuste les taux de transmission et de guérison pour relier l'aire sous I(t) à la taille finale de l'épidémie !",
        zh: "拖动传染率 β 和康复率 γ，观察感染人数曲线下的面积如何精确给出最终感染总比例！",
        yue: "拖動傳染率 β 同康復率 γ，觀察感染曲線下面嘅面積點樣精確給出最終感染總比例！",
      },
      biggerIdea: {
        summary: "Integrating dR/dt = γI(t) from 0 to ∞ shows total recovered cases equal γ∫₀^∞ I(t)dt, and integrating dS/dt = −βSI yields the exact transcendental final-size formula!",
        formula: "R(∞) = γ ∫₀^∞ I(t) dt,   1 − s_∞ = 1 − exp(−R₀(1 − s_∞))",
        note: "Push R₀ = β/γ below 1 to extinguish the wave cleanly!",
      },
      mount: (ctx) => mountEpidemicSirAuc(K().wrapCtx(ctx)),
    },
    {
      id: "extra-weierstrass-monster",
      tier: "ms",
      isExtra: true,
      icon: "⚡",
      title: "Challenge: Weierstrass Wave",
      prompt: "Zoom into a continuous curve with zero smooth tangents anywhere — tune a and b past ab > 1!",
      speech: {
        en: "Zoom 16 times into Weierstrass's fractal wave and watch fresh jagged teeth sprout at every scale!",
        fr: "Zoome 16 fois dans l'onde fractale de Weierstrass et vois de nouvelles pointes surgir à chaque échelle !",
        zh: "放大16倍观察魏尔斯特拉斯分形曲线，即使处处连续却在任何放大倍数下都长满锯齿、处处不可微！",
        yue: "放大16倍觀察 Weierstrass 分形曲線，處處連續但喺任何放大倍數下都長滿鋸齒、處處不可微！",
      },
      biggerIdea: {
        summary: "For 0 < a < 1, Σ aⁿ cos(bⁿπx) converges uniformly by the Weierstrass M-test, so W(x) is continuous everywhere. Yet whenever ab > 1 + 3π/2 (or ab > 1), derivatives blow up at EVERY point!",
        formula: "W(x) = Σ_{n=0}^∞ aⁿ cos(bⁿ π x),   0 < a < 1,  ab > 1",
        note: "Slide a down so ab ≤ 1 and compare how quickly the curve calms under 16× zoom!",
      },
      mount: (ctx) => mountWeierstrassMonster(K().wrapCtx(ctx)),
    },
    {
      id: "extra-gini-lorenz-integral",
      tier: "ug",
      isExtra: true,
      icon: "📊",
      title: "Economics Gini & Lorenz",
      prompt: "Drag Lorenz bow handle L on [0,1]² to measure wealth inequality area G = 2∫(x − L(x)) dx!",
      speech: {
        en: "Pull the Lorenz curve bow downward to measure how unequal income gaps turn into the Gini integral!",
        fr: "Tire la courbe de Lorenz vers le bas pour mesurer l'indice d'inégalité de Gini par l'aire entre les courbes !",
        zh: "向下拖动洛伦兹曲线的弯曲手柄，用两条曲线之间的积分面积直观度量基尼不平等系数！",
        yue: "向下拖動洛倫茲曲線手柄，用兩條曲線之間嘅積分面積直觀量度基尼係數！",
      },
      biggerIdea: {
        summary: "The Lorenz curve L(x) plots the cumulative share of income held by the bottom x fraction of households. Twice the shaded gap between perfect equality y = x and L(x) equals the Gini coefficient G ∈ [0, 1]!",
        formula: "G = 2 ∫₀¹ (x − L(x)) dx",
        note: "Notice G = 0 when everyone earns identically (L(x) = x) and G → 1 as wealth concentrates!",
      },
      mount: (ctx) => mountGiniLorenz(K().wrapCtx(ctx)),
    },
    {
      id: "extra-bridge-catenary-arc",
      tier: "ms",
      isExtra: true,
      icon: "🌉",
      title: "Bridge Arch & Cable Tension",
      prompt: "Switch hanging Catenary cosh vs loaded Parabola and drag sag to measure arc length & tension!",
      speech: {
        en: "Compare a self-weight hanging chain against a road-loaded suspension cable as you adjust bridge sag!",
        fr: "Compare une chaînette libre en cosh à un câble parabolique de pont suspendu en ajustant la flèche !",
        zh: "调整桥梁垂度，对比自重悬链线双曲余弦与承载桥面抛物线主缆的弧长和锚固拉力！",
        yue: "調校橋樑垂度，對比自重懸鏈線雙曲餘弦同承載橋面拋物線主纜嘅弧長同錨固拉力！",
      },
      biggerIdea: {
        summary: "Uniform weight per arc length gives a hyperbolic catenary y = a cosh(x/a), while uniform weight per horizontal bridge deck span gives a parabola y = kx². Tightening sag spikes anchor tension!",
        formula: "s = ∫ √(1 + y'²) dx,   T_anchor = H √(1 + y'²)",
        note: "Drag the sag handle upward near 0.4 and watch anchor tension surge!",
      },
      mount: (ctx) => mountBridgeCatenaryArc(K().wrapCtx(ctx)),
    },
    {
      id: "extra-orbital-hohmann-dv",
      tier: "phd",
      isExtra: true,
      icon: "🛰️",
      title: "Orbital Hohmann Transfer Δv",
      prompt: "Drag target orbit ratio r₂/r₁ and step phase ν to integrate both engine burns Δv₁ + Δv₂!",
      speech: {
        en: "Stretch the outer orbit radius to reshape the transfer ellipse and calculate both rocket burns needed to arrive!",
        fr: "Étire le rayon de l'orbite cible pour remodeler l'ellipse de transfert et calculer les deux poussées Δv !",
        zh: "拖动目标轨道半径，重塑霍曼转移椭圆并计算入轨与圆化两次变轨脉冲的总速度增量 Δv！",
        yue: "拖動目標軌道半徑，重塑霍曼轉移橢圓並計算兩次點火變軌所需嘅總速度增量 Δv！",
      },
      biggerIdea: {
        summary: "Integrating orbital energy along an ellipse gives the vis-viva equation v² = μ(2/r − 1/a). Firing Δv₁ at periapsis raises apoapsis to r₂, where a second burn Δv₂ circularizes the orbit!",
        formula: "Δv₁ = √(μ/r₁)(√(2r₂/(r₁+r₂)) − 1),  Δv₂ = √(μ/r₂)(1 − √(2r₁/(r₁+r₂)))",
        note: "Tap Burn 1, Coast, and Burn 2 to follow the spacecraft along the half-ellipse!",
      },
      mount: (ctx) => mountOrbitalHohmann(K().wrapCtx(ctx)),
    },
  ]);
})();
