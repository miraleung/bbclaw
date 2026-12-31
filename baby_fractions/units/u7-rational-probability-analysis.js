/* Unit 7 · Probability & Analysis on Q (UG–PhD): 8 chapters. */
(() => {
  const S = window.StemStudio;
  const P = window.StemEngines.prob;
  const F = window.FractionsShared;
  const { C, clamp, wrapCtx, moveHandle, addReadout, ctrlRow, gcd, reduceFrac, panel, makeClickable } = F;

  // 1. UG: Exact Rational Bayes Odds Tree & Area Diagram
  function mountBayesRationalOdds(ctx) {
    let priorNum = 1;
    let priorDen = 4; // P(H) = 1/4 -> Odds(H) = 1:3
    let lrNum = 4;    // Likelihood ratio P(E|H)/P(E|~H) = 4/1
    let lrDen = 1;

    const svg = ctx.svg("Exact rational Bayes odds area updater", "0 0 640 400");
    ctx.stage.append(svg);
    const bLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 72, bw = 496;
    const hPrior = ctx.handle(handleLayer, bx0 + (priorNum / priorDen) * bw, 148, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag prior probability P(H)" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - bx0) / bw) * 8), 1, 7);
          priorNum = next;
          priorDen = 8;
          const red = reduceFrac(priorNum, priorDen);
          priorNum = red.p;
          priorDen = red.q;
          ctx.sfx.pop();
          render();
        },
      },
    });

    function render() {
      bLayer.replaceChildren();
      panel(ctx, bLayer);

      const pH = priorNum / priorDen;
      const oNum = priorNum;
      const oDen = Math.max(1, priorDen - priorNum);
      const oddsRed = reduceFrac(oNum, oDen);
      const postOdds = reduceFrac(oddsRed.p * lrNum, oddsRed.q * lrDen);
      const postProb = reduceFrac(postOdds.p, postOdds.p + postOdds.q);

      ctx.shape(bLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Odds(H|E) = (${oddsRed.p}/${oddsRed.q}) × (${lrNum}/${lrDen}) = ${postOdds.p}/${postOdds.q}  ⇒  P(H|E) = ${postProb.p}/${postProb.q}`);

      // Top bar: Prior P(H) vs P(~H)
      const wH = pH * bw;
      ctx.shape(bLayer, "text", { x: bx0, y: 92, "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `1) Prior P(H) = ${priorNum}/${priorDen}  (Odds ${oddsRed.p} : ${oddsRed.q})`);
      ctx.shape(bLayer, "rect", { x: bx0, y: 100, width: wH, height: 30, rx: 6, fill: "#fde68a", stroke: "#b45309", "stroke-width": 1.8 });
      ctx.shape(bLayer, "rect", { x: bx0 + wH, y: 100, width: bw - wH, height: 30, rx: 6, fill: "#e2e8f0", stroke: "#64748b", "stroke-width": 1.5 });
      ctx.shape(bLayer, "line", { x1: bx0, y1: 148, x2: bx0 + bw, y2: 148, stroke: "var(--line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      moveHandle(hPrior, bx0 + wH, 148);

      // Middle: Likelihood ratio boxes (H scaled by lrNum, ~H scaled by lrDen)
      const scaleH = Math.min(1, lrNum / Math.max(lrNum, lrDen));
      const scaleNot = Math.min(1, lrDen / Math.max(lrNum, lrDen));
      ctx.shape(bLayer, "text", { x: bx0, y: 184, "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, `2) Evidence Likelihood Ratio = ${lrNum} : ${lrDen}`);
      ctx.shape(bLayer, "rect", { x: bx0, y: 194, width: wH, height: 50 * scaleH, rx: 6, fill: "#34d399", stroke: "#047857", "stroke-width": 1.8 });
      ctx.shape(bLayer, "rect", { x: bx0 + wH, y: 194, width: bw - wH, height: 50 * scaleNot, rx: 6, fill: "#bae6fd", stroke: "#0284c7", "stroke-width": 1.6 });

      // Bottom: Posterior P(H|E) bar
      const postFrac = postProb.p / postProb.q;
      const wPost = postFrac * bw;
      ctx.shape(bLayer, "text", { x: bx0, y: 274, "font-size": 13, "font-weight": 800, fill: "var(--fr-c-green)" }, `3) Posterior P(H|E) = ${postProb.p}/${postProb.q} (${(postFrac * 100).toFixed(1)}%)`);
      ctx.shape(bLayer, "rect", { x: bx0, y: 284, width: wPost, height: 42, rx: 8, fill: "#10b981", stroke: "#047857", "stroke-width": 2 });
      ctx.shape(bLayer, "rect", { x: bx0 + wPost, y: 284, width: bw - wPost, height: 42, rx: 8, fill: "#cbd5e1", stroke: "#64748b", "stroke-width": 1.4 });
      if (wPost >= 74) {
        ctx.shape(bLayer, "text", { x: bx0 + wPost / 2, y: 310, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#05261d" }, `${postProb.p}/${postProb.q}`);
      }

      ctx.status(`Prior odds ${oddsRed.p}:${oddsRed.q} × LR ${lrNum}:${lrDen} = Posterior odds ${postOdds.p}:${postOdds.q} (P = ${postProb.p}/${postProb.q})!`, "good");
      addReadout(ctx, [
        ["Prior P(H)", `${priorNum}/${priorDen} (${oddsRed.p}:${oddsRed.q})`, "var(--fr-c-amber)"],
        ["Likelihood LR", `${lrNum} : ${lrDen}`, "var(--fr-c-blue)"],
        ["Posterior P(H|E)", `${postProb.p}/${postProb.q} (${(postFrac * 100).toFixed(1)}%)`, "var(--fr-c-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Prior 1/4", () => { priorNum = 1; priorDen = 4; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("Prior 1/2", () => { priorNum = 1; priorDen = 2; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("+ Evidence (LR ×2)", () => { lrNum = clamp(lrNum * 2, 1, 16); ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("↺ Reset LR", () => { lrNum = 4; lrDen = 1; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 2. UG: Thomae's Popcorn Function f(p/q) = 1/q
  function mountThomaePopcorn(ctx) {
    let maxQ = 10;
    let eps = 0.12;

    const svg = ctx.svg("Thomae popcorn function peaks", "0 0 640 400");
    ctx.stage.append(svg);
    const popLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 64, gx1 = 576, gy0 = 64, gy1 = 316;
    const hQ = ctx.handle(handleLayer, gx0 + ((maxQ - 4) / 16) * (gx1 - gx0), 344, {
      color: "#d97706",
      r: 12,
      hitR: 24,
      label: "Q",
      pulse: true,
      attrs: { "aria-label": "Drag denominator cap Q" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(4 + ((px - gx0) / (gx1 - gx0)) * 16), 4, 20);
          if (next !== maxQ) { maxQ = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      popLayer.replaceChildren();
      panel(ctx, popLayer);

      ctx.shape(popLayer, "text", { x: 320, y: 52, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Thomae's Popcorn Function: f(p/q) = 1/q for q ≤ ${maxQ}`);

      ctx.shape(popLayer, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(popLayer, "line", { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: "var(--ink)", "stroke-width": 2 });

      // Epsilon horizontal band
      const epsY = gy1 - eps * (gy1 - gy0);
      ctx.shape(popLayer, "rect", { x: gx0, y: epsY, width: gx1 - gx0, height: gy1 - epsY, fill: "#a7f3d0", "fill-opacity": 0.38 });
      ctx.shape(popLayer, "line", { x1: gx0, y1: epsY, x2: gx1, y2: epsY, stroke: "#0f6e56", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
      ctx.shape(popLayer, "text", { x: gx1 - 4, y: epsY - 5, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--fr-c-green)" }, `y = ε (${eps.toFixed(2)})`);

      let aboveCount = 0;
      for (let q = 1; q <= maxQ; q++) {
        for (let p = 0; p <= q; p++) {
          if (p > 0 && gcd(p, q) !== 1) continue;
          const x = gx0 + (p / q) * (gx1 - gx0);
          const y = gy1 - (1 / q) * (gy1 - gy0);
          const above = 1 / q >= eps;
          if (above) aboveCount++;
          ctx.shape(popLayer, "line", { x1: x, y1: gy1, x2: x, y2: y, stroke: above ? "#d97706" : "#94a3b8", "stroke-width": above ? 2 : 1 });
          ctx.shape(popLayer, "circle", { cx: x, cy: y, r: above ? 5 : 3, fill: above ? "#f59e0b" : "#0284c7" });
        }
      }

      // Bottom slider bar for Q
      ctx.shape(popLayer, "line", { x1: gx0, y1: 344, x2: gx1, y2: 344, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hQ, gx0 + ((maxQ - 4) / 16) * (gx1 - gx0), 344);

      ctx.status(`Only ${aboveCount} fractions sit above ε = ${eps.toFixed(2)}! Continuous at every irrational, discontinuous at every rational!`, "good");
      addReadout(ctx, [
        ["Max Denom Q", String(maxQ)],
        ["Band ε", eps.toFixed(2), "var(--fr-c-green)"],
        ["Peaks ≥ ε", `${aboveCount} finite!`, "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("ε = 0.25", () => { eps = 0.25; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("ε = 0.12", () => { eps = 0.12; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("ε = 0.08", () => { eps = 0.08; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
    ]);

    render();
  }

  // 3. MS: Gambler's Ruin Rational Odds
  function mountBernoulliRuin(ctx) {
    const N = 6;
    let k = 2;
    let winNum = 1, winDen = 2; // p = winNum / winDen

    const svg = ctx.svg("Gambler ruin rational hitting probability", "0 0 640 400");
    ctx.stage.append(svg);
    const walkLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 76, gx1 = 564, gy0 = 94, gy1 = 292;
    const hK = ctx.handle(handleLayer, gx0 + (k / N) * (gx1 - gx0), gy1, {
      color: "#c2410c",
      r: 13,
      hitR: 24,
      label: "k",
      pulse: true,
      attrs: { "aria-label": "Drag starting bankroll k" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - gx0) / (gx1 - gx0)) * N), 0, N);
          if (next !== k) { k = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function ruinWinProb(start, p) {
      if (start <= 0) return 0;
      if (start >= N) return 1;
      if (Math.abs(p - 0.5) < 1e-6) return start / N;
      const ratio = (1 - p) / p;
      return (1 - Math.pow(ratio, start)) / (1 - Math.pow(ratio, N));
    }

    function render() {
      walkLayer.replaceChildren();
      panel(ctx, walkLayer);

      const p = winNum / winDen;
      const probK = ruinWinProb(k, p);

      ctx.shape(walkLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--ink)" }, `Gambler's Ruin [0, ${N}]: k=${k}, p=${winNum}/${winDen} → P(hit ${N}) = ${(probK * 100).toFixed(1)}%`);

      ctx.shape(walkLayer, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(walkLayer, "line", { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: "var(--ink)", "stroke-width": 2 });

      for (let i = 0; i <= N; i++) {
        const px = gx0 + (i / N) * (gx1 - gx0);
        const pk = ruinWinProb(i, p);
        const barH = pk * (gy1 - gy0);
        const active = i === k;
        ctx.shape(walkLayer, "rect", {
          x: px - 22,
          y: gy1 - barH,
          width: 44,
          height: Math.max(2, barH),
          rx: 6,
          fill: active ? "#fbbf24" : "#38bdf8",
          stroke: active ? "#92400e" : "#0284c7",
          "stroke-width": active ? 2.4 : 1.4,
        });
        ctx.shape(walkLayer, "text", { x: px, y: gy1 + 20, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, String(i));
        ctx.shape(walkLayer, "text", { x: px, y: gy1 - barH - 8, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--fr-c-green)" }, `${(pk * 100).toFixed(0)}%`);
      }

      moveHandle(hK, gx0 + (k / N) * (gx1 - gx0), gy1);
      ctx.shape(walkLayer, "text", { x: 320, y: 348, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--muted)" }, Math.abs(p - 0.5) < 1e-6 ? `Fair coin (p = ½): Harmonic function P_k = k / ${N} = ${k}/${N}!` : `Biased walk (q/p = ${winDen - winNum}/${winNum}): Geometric ratio recurrence!`);

      ctx.status(`From bankroll $${k}, chance of reaching $${N} before $0 is ${(probK * 100).toFixed(1)}%!`, "good");
      addReadout(ctx, [
        ["Start k", `$${k} of $${N}`, "var(--fr-c-amber)"],
        ["Win Prob p", `${winNum}/${winDen}`],
        ["P(Reach $6)", `${(probK * 100).toFixed(2)}%`, "var(--fr-c-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Fair p = 1/2", () => { winNum = 1; winDen = 2; ctx.sfx.win(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("Underdog p = 1/3", () => { winNum = 1; winDen = 3; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("Edge p = 3/5", () => { winNum = 3; winDen = 5; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
    ]);

    render();
  }

  // 4. UG: Stern's Diatomic Sequence & Calkin-Wilf Tree
  function mountSternDiatomic(ctx) {
    let idx = 5; // 1..15

    const svg = ctx.svg("Stern diatomic sequence and Calkin-Wilf tree", "0 0 640 400");
    ctx.stage.append(svg);
    const stLayer = ctx.shape(svg, "g", {});

    function stern(n) {
      const s = [0, 1];
      for (let i = 2; i <= n; i++) {
        if (i % 2 === 0) s[i] = s[i / 2];
        else s[i] = s[(i - 1) / 2] + s[(i + 1) / 2];
      }
      return s;
    }

    function render() {
      stLayer.replaceChildren();
      panel(ctx, stLayer);

      const s = stern(16);
      ctx.shape(stLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Calkin-Wilf Enumeration:  n=${idx}  ↦  s(${idx})/s(${idx + 1}) = ${s[idx]}/${s[idx + 1]}`);

      // Row of Stern numbers s(1)..s(12)
      for (let i = 1; i <= 12; i++) {
        const bx = 54 + (i - 1) * 44;
        const isPair = i === idx || i === idx + 1;
        const g = ctx.shape(stLayer, "g", {});
        ctx.shape(g, "rect", {
          x: bx,
          y: 88,
          width: 38,
          height: 52,
          rx: 10,
          fill: i === idx ? "#fde68a" : i === idx + 1 ? "#bae6fd" : "var(--fr-svg-card)",
          stroke: isPair ? "#0f6e56" : "var(--line)",
          "stroke-width": isPair ? 2.4 : 1.3,
        });
        ctx.shape(g, "text", { x: bx + 19, y: 106, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: isPair ? "#334155" : "var(--muted)" }, `s(${i})`);
        ctx.shape(g, "text", { x: bx + 19, y: 129, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: isPair ? "#0f172a" : "var(--ink)" }, String(s[i]));
        makeClickable(g, () => {
          idx = clamp(i, 1, 11);
          ctx.sfx.pop();
          render();
        }, `Select Stern index ${i}`);
      }

      // Show resulting Calkin-Wilf list r(1)..r(11)
      ctx.shape(stLayer, "text", { x: 320, y: 184, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--muted)" }, "Every Positive Rational Appears Once in Lowest Terms:");
      for (let i = 1; i <= 11; i++) {
        const bx = 58 + (i - 1) * 48;
        const active = i === idx;
        ctx.shape(stLayer, "rect", {
          x: bx,
          y: 204,
          width: 42,
          height: 44,
          rx: 10,
          fill: active ? "var(--fr-card-mint)" : "var(--fr-svg-card)",
          stroke: active ? "var(--fr-card-mint-stroke)" : "var(--line)",
          "stroke-width": active ? 2.4 : 1.2,
        });
        ctx.shape(stLayer, "text", { x: bx + 21, y: 231, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: active ? "var(--fr-card-mint-ink)" : "var(--ink)" }, `${s[i]}/${s[i + 1]}`);
      }

      // Next-term rule box: r_{n+1} = 1 / (2 floor(r_n) + 1 - r_n)
      const cur = s[idx] / s[idx + 1];
      ctx.shape(stLayer, "rect", { x: 96, y: 278, width: 448, height: 68, rx: 14, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.5 });
      ctx.shape(stLayer, "text", { x: 320, y: 308, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--accent)" }, `gcd(s(${idx}), s(${idx + 1})) = gcd(${s[idx]}, ${s[idx + 1]}) = ${gcd(s[idx], s[idx + 1])}  (always coprime!)`);
      ctx.shape(stLayer, "text", { x: 320, y: 332, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, `Next fraction after ${s[idx]}/${s[idx + 1]} (${cur.toFixed(3)}) is ${s[idx + 1]}/${s[idx + 2]}!`);

      ctx.status(`Stern index n=${idx}: consecutive terms ${s[idx]} and ${s[idx + 1]} give ${s[idx]}/${s[idx + 1]}!`, "good");
      addReadout(ctx, [
        ["Index n", String(idx)],
        ["s(n) / s(n+1)", `${s[idx]}/${s[idx + 1]}`, "var(--fr-c-green)"],
        ["Next Term", `${s[idx + 1]}/${s[idx + 2]}`, "var(--fr-c-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("← Prev n", () => { idx = clamp(idx - 1, 1, 11); ctx.sfx.pop(); render(); }),
      ctx.btn("Next n →", () => { idx = clamp(idx + 1, 1, 11); ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 5. MS: Rational Bézier & Exact Circular Arcs (NURBS)
  function mountRationalBezier(ctx) {
    let w1 = 0.707; // cos(45 deg) gives exact quarter-circle!

    const svg = ctx.svg("Rational bezier curve exact circle arc", "0 0 640 400");
    ctx.stage.append(svg);
    const bezLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    // Quarter circle arc centered at (140, 310), radius R = 210: P0=(140,100), P1=(350,100), P2=(350,310)
    const ox = 140, oy = 310, R = 210;
    const P0 = { x: ox, y: oy - R };
    const P1 = { x: ox + R, y: oy - R };
    const P2 = { x: ox + R, y: oy };

    const wx0 = 420, wx1 = 576, wy = 246;
    const hW = ctx.handle(handleLayer, wx0 + (w1 / 2) * (wx1 - wx0), wy, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "w₁",
      pulse: true,
      attrs: { "aria-label": "Drag middle rational weight w1" },
      onDrag: {
        onMove: (px) => {
          const val = clamp(((px - wx0) / (wx1 - wx0)) * 2.0, 0.1, 2.0);
          w1 = Math.abs(val - Math.SQRT1_2) < 0.04 ? Math.SQRT1_2 : val;
          render();
        },
      },
    });

    function render() {
      bezLayer.replaceChildren();
      panel(ctx, bezLayer);

      const isCircle = Math.abs(w1 - Math.SQRT1_2) < 0.01;
      ctx.shape(bezLayer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Rational Bézier Weight w₁ = ${w1.toFixed(3)} ${isCircle ? "(Exact Quarter Circle √2/2!)" : "(Conic Section)"}`);

      // Reference exact quarter circle dashed
      ctx.shape(bezLayer, "path", {
        d: `M${P0.x} ${P0.y} A${R} ${R} 0 0 1 ${P2.x} ${P2.y}`,
        fill: "none",
        stroke: "#94a3b8",
        "stroke-width": 2.4,
        "stroke-dasharray": "6 4",
      });

      // Control polygon
      ctx.shape(bezLayer, "polyline", { points: `${P0.x},${P0.y} ${P1.x},${P1.y} ${P2.x},${P2.y}`, fill: "none", stroke: "#cbd5e1", "stroke-width": 1.6 });
      for (const [pt, lbl] of [[P0, "P₀"], [P1, "P₁"], [P2, "P₂"]]) {
        ctx.shape(bezLayer, "circle", { cx: pt.x, cy: pt.y, r: 6, fill: "#0284c7" });
        ctx.shape(bezLayer, "text", { x: pt.x + 12, y: pt.y - 6, "font-size": 12, "font-weight": 800, fill: "var(--muted)" }, lbl);
      }

      // Rational Bézier curve: B(t) = ((1-t)^2 P0 + 2 t(1-t) w1 P1 + t^2 P2) / ((1-t)^2 + 2 t(1-t) w1 + t^2)
      let dStr = "";
      let maxRadErr = 0;
      for (let i = 0; i <= 60; i++) {
        const t = i / 60;
        const b0 = (1 - t) * (1 - t);
        const b1 = 2 * t * (1 - t) * w1;
        const b2 = t * t;
        const den = b0 + b1 + b2;
        const x = (b0 * P0.x + b1 * P1.x + b2 * P2.x) / den;
        const y = (b0 * P0.y + b1 * P1.y + b2 * P2.y) / den;
        maxRadErr = Math.max(maxRadErr, Math.abs(Math.hypot(x - ox, y - oy) - R));
        dStr += (i === 0 ? "M" : "L") + `${x.toFixed(1)} ${y.toFixed(1)} `;
      }
      ctx.shape(bezLayer, "path", { d: dStr, fill: "none", stroke: isCircle ? "#0f6e56" : "#d97706", "stroke-width": 3.4 });

      // Right weight card
      ctx.shape(bezLayer, "rect", { x: 400, y: 92, width: 196, height: 224, rx: 16, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(bezLayer, "text", { x: 498, y: 126, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "Middle Weight w₁");
      ctx.shape(bezLayer, "text", { x: 498, y: 168, "text-anchor": "middle", "font-size": 24, "font-weight": 800, fill: isCircle ? "var(--fr-c-green)" : "var(--fr-c-amber)" }, w1.toFixed(3));
      ctx.shape(bezLayer, "text", { x: 498, y: 204, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, isCircle ? "Circle (w₁ = √2/2)" : w1 < 1 ? "Ellipse (0 < w₁ < 1)" : w1 === 1 ? "Parabola (w₁ = 1)" : "Hyperbola (w₁ > 1)");
      ctx.shape(bezLayer, "line", { x1: wx0, y1: wy, x2: wx1, y2: wy, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hW, wx0 + (w1 / 2) * (wx1 - wx0), wy);

      ctx.status(isCircle ? "🌟 Exact circular arc! Polynomial Béziers can't do this — rational NURBS can!" : `Max circle error = ${maxRadErr.toFixed(1)} px. Snap to √2/2 for an exact arc!`, isCircle ? "good" : "");
      addReadout(ctx, [
        ["Weight w₁", w1.toFixed(3), "var(--fr-c-amber)"],
        ["Conic Type", isCircle ? "Exact Circle" : w1 < 1 ? "Ellipse" : "Hyperbola", "var(--fr-c-green)"],
        ["Circle Error", `${maxRadErr.toFixed(2)} px`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Snap Circle (√2/2)", () => { w1 = Math.SQRT1_2; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Parabola (w₁=1)", () => { w1 = 1.0; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("Hyperbola (w₁=1.8)", () => { w1 = 1.8; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
    ]);

    render();
  }

  // 6. MS: Newman's Rational |x| Miracle
  function mountNewmanRational(ctx) {
    let degree = 4;

    const svg = ctx.svg("Newman rational approximation of abs(x)", "0 0 640 400");
    ctx.stage.append(svg);
    const plotLayer = ctx.shape(svg, "g", {});

    // Newman rational approximant R_n(x) = x * (p(x) - p(-x)) / (p(x) + p(-x)) with nodes exp(-k / sqrt(n))
    function newmanVal(x, n) {
      const ax = Math.abs(x);
      if (ax < 1e-6) return 0;
      const r = Math.exp(-1 / Math.sqrt(n));
      let prodP = 1;
      let prodM = 1;
      for (let k = 0; k < n; k++) {
        const node = Math.pow(r, k);
        prodP *= (x + node);
        prodM *= (-x + node);
      }
      return C.safeDiv(x * (prodP - prodM), prodP + prodM, 0);
    }

    function polyAbs(x, deg) {
      // Smooth truncated Fourier/Chebyshev approximation to |x| on [-1,1]: 2/pi - (4/pi) sum cos(2k acos x)/(4k^2-1)
      const th = Math.acos(clamp(x, -1, 1));
      let s = 2 / Math.PI;
      const terms = Math.max(1, Math.floor(deg / 2));
      for (let k = 1; k <= terms; k++) {
        s -= (4 / Math.PI) * (Math.cos(2 * k * th) / (4 * k * k - 1));
      }
      return s;
    }

    function render() {
      plotLayer.replaceChildren();
      panel(ctx, plotLayer);

      const gx0 = 72, gx1 = 568, gy0 = 74, gy1 = 318;
      const toX = (x) => gx0 + ((x + 1) / 2) * (gx1 - gx0);
      const toY = (y) => gy1 - (clamp(y, -0.05, 1.1) / 1.15) * (gy1 - gy0);

      ctx.shape(plotLayer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Approximating |x| at Degree n = ${degree}: Rational R_n(x) vs Polynomial`);
      ctx.shape(plotLayer, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "var(--ink)", "stroke-width": 1.6 });

      // True |x|
      ctx.shape(plotLayer, "polyline", {
        points: `${toX(-1)},${toY(1)} ${toX(0)},${toY(0)} ${toX(1)},${toY(1)}`,
        fill: "none",
        stroke: "var(--ink)",
        "stroke-width": 2.4,
        "stroke-dasharray": "5 4",
      });

      let pD = "", rD = "", maxErrP = 0, maxErrR = 0;
      for (let i = 0; i <= 160; i++) {
        const x = -1 + (i / 160) * 2;
        const yp = polyAbs(x, degree);
        const yr = newmanVal(x, degree);
        maxErrP = Math.max(maxErrP, Math.abs(Math.abs(x) - yp));
        maxErrR = Math.max(maxErrR, Math.abs(Math.abs(x) - yr));
        pD += (i === 0 ? "M" : "L") + `${toX(x).toFixed(1)} ${toY(yp).toFixed(1)} `;
        rD += (i === 0 ? "M" : "L") + `${toX(x).toFixed(1)} ${toY(yr).toFixed(1)} `;
      }
      ctx.shape(plotLayer, "path", { d: pD, fill: "none", stroke: "#d97706", "stroke-width": 2.4 });
      ctx.shape(plotLayer, "path", { d: rD, fill: "none", stroke: "#0f6e56", "stroke-width": 3 });

      ctx.shape(plotLayer, "text", { x: 180, y: 348, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--fr-c-amber)" }, `Poly Err: ${maxErrP.toFixed(3)} (~1/n)`);
      ctx.shape(plotLayer, "text", { x: 460, y: 348, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--fr-c-green)" }, `Rational Err: ${maxErrR.toFixed(4)} (~e^{-π√n})`);

      ctx.status(`At degree ${degree}, Newman's rational curve hugs the sharp |x| corner far tighter (${maxErrR.toFixed(4)} vs ${maxErrP.toFixed(3)})!`, "good");
      addReadout(ctx, [
        ["Degree n", String(degree)],
        ["Rational Err", maxErrR.toFixed(4), "var(--fr-c-green)"],
        ["Polynomial Err", maxErrP.toFixed(4), "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("n = 2", () => { degree = 2; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("n = 4", () => { degree = 4; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("n = 6", () => { degree = 6; ctx.sfx.win(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("n = 9", () => { degree = 9; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 7. PhD: Khintchine Metric Diophantine Theorem
  function mountKhintchineMetric(ctx) {
    let alpha = 1.1; // psi(q) = 1 / q^alpha -> converges if alpha > 2 (for 1/(q^a)) wait: sum phi(q) * psi(q) ~ sum q * q^-a = sum q^(1-a), converges iff a > 2! Let's use psi(q) = 1 / (q^2 * ln(q+1)^p) or q^(-s) where threshold is s = 2!

    const svg = ctx.svg("Khintchine metric diophantine convergence test", "0 0 640 400");
    ctx.stage.append(svg);
    const khLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 76, gx1 = 564, ty = 324;
    let sExp = 2.05; // psi(q) = 1 / q^sExp; sum q * q^(-s) = sum q^(1-s) converges iff s > 2!
    const hS = ctx.handle(handleLayer, 320, ty, {
      color: "#7c3aed",
      r: 13,
      hitR: 24,
      label: "s",
      pulse: true,
      attrs: { "aria-label": "Drag exponent s in psi(q) = q^-s" },
      onDrag: {
        onMove: (px) => {
          sExp = clamp(1.2 + ((px - gx0) / (gx1 - gx0)) * 1.6, 1.2, 2.8);
          render();
        },
      },
    });

    function phi(n) {
      let res = n, x = n;
      for (let p = 2; p * p <= x; p++) {
        if (x % p === 0) {
          while (x % p === 0) x /= p;
          res -= res / p;
        }
      }
      if (x > 1) res -= res / x;
      return res;
    }

    function render() {
      khLayer.replaceChildren();
      panel(ctx, khLayer);

      const conv = sExp > 2.0;
      ctx.shape(khLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Khintchine Test: ψ(q) = q^{−${sExp.toFixed(2)}}  ⇒  ${conv ? "Measure 0 (Converges)" : "Measure 1 (Diverges!)"}`);

      const bx0 = 84, by0 = 96, bw = 472, bh = 166;
      ctx.shape(khLayer, "rect", { x: bx0, y: by0, width: bw, height: bh, rx: 14, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.5 });

      let sum = 0;
      for (let q = 1; q <= 16; q++) {
        const term = phi(q) * Math.pow(q, -sExp);
        sum += term;
        const barH = clamp(term * 190, 2, bh - 28);
        const x = bx0 + 18 + (q - 1) * 28;
        ctx.shape(khLayer, "rect", { x, y: by0 + bh - 22 - barH, width: 18, height: barH, rx: 4, fill: conv ? "#10b981" : "#f59e0b" });
        ctx.shape(khLayer, "text", { x: x + 9, y: by0 + bh - 6, "text-anchor": "middle", "font-size": 10, "font-weight": 700, fill: "var(--muted)" }, String(q));
      }

      ctx.shape(khLayer, "line", { x1: gx0, y1: ty, x2: gx1, y2: ty, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      const hx = gx0 + ((sExp - 1.2) / 1.6) * (gx1 - gx0);
      moveHandle(hS, hx, ty);
      ctx.shape(khLayer, "text", { x: 320, y: 356, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: conv ? "var(--fr-c-green)" : "var(--fr-c-amber)" }, `Critical Threshold s = 2: ∑ φ(q)/q^{${sExp.toFixed(2)}} ${conv ? "< ∞ (almost NO x)" : "= ∞ (almost ALL x!)"}`);

      ctx.status(`At s=${sExp.toFixed(2)}, Khintchine's theorem predicts Lebesgue measure ${conv ? "0" : "1"}!`, "good");
      addReadout(ctx, [
        ["Exponent s", sExp.toFixed(2), "var(--fr-c-violet)"],
        ["Partial Sum", sum.toFixed(3)],
        ["Measure", conv ? "0 (Rare)" : "1 (Almost All)", conv ? "var(--fr-c-green)" : "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("s = 1.8 (Measure 1)", () => { sExp = 1.8; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("s = 2.0 (Boundary)", () => { sExp = 2.0; ctx.sfx.chime(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("s = 2.3 (Measure 0)", () => { sExp = 2.3; ctx.sfx.win(); render(); }, { className: "fr-btn-mint" }),
    ]);

    render();
  }

  // 8. PhD: p-adic Mahler Binomial Interpolation
  function mountPAdicMahler(ctx) {
    let p = 3;
    let xVal = 9;

    const svg = ctx.svg("p-adic Mahler binomial basis", "0 0 640 400");
    ctx.stage.append(svg);
    const mhLayer = ctx.shape(svg, "g", {});

    function vp(n, prime) {
      if (n === 0) return 9;
      let x = Math.abs(n), v = 0;
      while (x % prime === 0) { x /= prime; v++; }
      return v;
    }

    function binom(x, n) {
      if (n === 0) return 1;
      let num = 1, den = 1;
      for (let k = 0; k < n; k++) {
        num *= (x - k);
        den *= (k + 1);
      }
      return Math.round(num / den);
    }

    function render() {
      mhLayer.replaceChildren();
      panel(ctx, mhLayer);

      ctx.shape(mhLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Mahler Basis C(x, n) at x = ${xVal} in ℤ_${p}`);

      for (let n = 0; n < 5; n++) {
        const val = binom(xVal, n);
        const v = vp(val, p);
        const norm = val === 0 ? 0 : Math.pow(p, -v);
        const bx = 56 + n * 108;
        ctx.shape(mhLayer, "rect", {
          x: bx,
          y: 96,
          width: 96,
          height: 164,
          rx: 14,
          fill: v >= 2 ? "var(--fr-card-mint)" : "var(--fr-svg-card)",
          stroke: v >= 2 ? "var(--fr-card-mint-stroke)" : "var(--line)",
          "stroke-width": v >= 2 ? 2.2 : 1.5,
        });
        ctx.shape(mhLayer, "text", { x: bx + 48, y: 126, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: v >= 2 ? "var(--fr-card-mint-ink)" : "var(--ink)" }, `C(x, ${n})`);
        ctx.shape(mhLayer, "text", { x: bx + 48, y: 168, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--fr-c-blue)" }, String(val));
        ctx.shape(mhLayer, "text", { x: bx + 48, y: 204, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--fr-c-green)" }, `v_${p} = ${val === 0 ? "∞" : v}`);
        ctx.shape(mhLayer, "text", { x: bx + 48, y: 234, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: v >= 2 ? "var(--fr-card-mint-ink)" : "var(--muted)" }, `|·|_${p} = ${val === 0 ? "0" : `1/${Math.pow(p, v)}`}`);
      }

      ctx.shape(mhLayer, "text", { x: 320, y: 318, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--accent)" }, `C(x, n) ∈ ℤ and |a_n|_${p} → 0  ⇒  ∑ a_n C(x, n) converges on ℤ_${p}!`);

      ctx.status(`Evaluating Mahler basis C(${xVal}, n) mod powers of ${p}!`, "good");
      addReadout(ctx, [
        ["Prime p", String(p)],
        ["Input x", String(xVal), "var(--fr-c-blue)"],
        ["C(x, 3)", String(binom(xVal, 3)), "var(--fr-c-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("p = 2", () => { p = 2; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("p = 3", () => { p = 3; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("− x", () => { xVal = clamp(xVal - 1, 1, 15); ctx.sfx.pop(); render(); }),
      ctx.btn("+ x", () => { xVal = clamp(xVal + 1, 1, 15); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  S.registerUnit("fractions", "u7-rational-probability-analysis", [
    {
      id: "bayes-rational-odds",
      tier: "ug",
      icon: "🎲",
      title: "Exact Rational Bayes Odds",
      prompt: "Drag prior P and tap +1 Head / +1 Tail to watch Beta-Binomial fractions update beliefs!",
      speech: {
        en: "Drag the prior probability and add coin flips to watch exact Bayesian rational odds update!",
        fr: "Fais glisser la priorité et ajoute des lancers pour voir les cotes bayésiennes se mettre à jour !",
        zh: "拖动先验概率并增加观测次数，看贝叶斯后验分数怎样精确更新！",
        yue: "拖動先驗概率並加多啲測試結果，睇貝葉斯後驗分數點樣精準更新！",
      },
      biggerIdea: {
        summary: "With Beta(α₀, β₀) prior and h heads in h+t flips, the posterior mean is the exact rational number (α₀ + h) / (α₀ + β₀ + h + t) — adding fractional pseudo-counts to real counts!",
        formula: "E[θ | h, t] = (α₀ + h) / (α₀ + β₀ + h + t)",
        note: "Laplace's Rule of Succession is simply the uniform prior α₀ = β₀ = 1!",
      },
      mount: (ctx) => mountBayesRationalOdds(wrapCtx(ctx)),
    },
    {
      id: "dirichlet-thomae-popcorn",
      tier: "ug",
      icon: "🍿",
      title: "Thomae's Popcorn Function",
      prompt: "Drag Q to pop more fractions — count how only finitely many peaks stay above y = ε!",
      speech: {
        en: "Raise denominator limit Q and see why Thomae's popcorn function is continuous at every irrational!",
        fr: "Augmente Q pour voir la fonction pop-corn de Thomae devenir continue en chaque irrationnel !",
        zh: "拉大最大分母 Q，看托马爆米花函数如何在所有无理数处连续、而在有理数处跳跃！",
        yue: "拉大最大分母 Q，睇托馬爆谷函數點樣喺所有無理數處連續、而喺有理數處跳躍！",
      },
      biggerIdea: {
        summary: "Thomae's function f(p/q) = 1/q and f(irrational) = 0 has only finitely many points above any ε > 0 (those with q ≤ 1/ε). Thus lim_{x→α} f(x) = 0 at every irrational α!",
        formula: "f(p/q) = 1/q   (gcd = 1),   f(x ∉ ℚ) = 0",
        note: "Unlike Dirichlet's function, Thomae's popcorn function IS Riemann integrable with ∫₀¹ f = 0!",
      },
      mount: (ctx) => mountThomaePopcorn(wrapCtx(ctx)),
    },
    {
      id: "bernoulli-rational-walk",
      tier: "ms",
      icon: "🎰",
      title: "Gambler's Ruin Rational Odds",
      prompt: "Drag bankroll k across [0, 6] and switch step odds p/q to see harmonic hitting probabilities!",
      speech: {
        en: "Slide starting bankroll k and compare fair coin-flip odds with biased random-walk probabilities!",
        fr: "Déplace le capital initial k et compare la marche aléatoire équitable aux marches biaisées !",
        zh: "拖动初始筹码位置，比较公平硬币与有偏随机游走到达目标的概率！",
        yue: "拖動起始籌碼位置，比較公平銀仔同有偏隨機漫步去到目標嘅機率！",
      },
      biggerIdea: {
        summary: "In a random walk absorbing at 0 and N, P_k = p P_{k+1} + q P_{k−1}. For p = 1/2, P_k is linear (k/N); for p ≠ 1/2, the characteristic roots 1 and q/p produce an exact rational ratio of powers!",
        formula: "P_k = (1 − (q/p)^k) / (1 − (q/p)^N)",
        note: "Even a tiny house edge p < 1/2 bends the probability curve sharply downward!",
      },
      mount: (ctx) => mountBernoulliRuin(wrapCtx(ctx)),
    },
    {
      id: "stern-diatomic-fuscs",
      tier: "ug",
      icon: "🌿",
      title: "Calkin-Wilf & Stern's fusc(n)",
      prompt: "Step index n along Stern's sequence — consecutive ratios s(n)/s(n+1) list all of ℚ⁺ once!",
      speech: {
        en: "Step through Stern's diatomic sequence and watch adjacent pairs list every positive fraction without repeats!",
        fr: "Parcours la suite diatomique de Stern pour énumérer tous les rationnels sans répétition !",
        zh: "沿着施特恩双原子数列一步步前进，相邻两项之比正好不重不漏地列出全部正有理数！",
        yue: "沿住施特恩雙原子數列一步步前進，相鄰兩項嘅比值啱啱好唔重複列出全部正有理數！",
      },
      biggerIdea: {
        summary: "Stern's sequence s(1)=1, s(2n)=s(n), s(2n+1)=s(n)+s(n+1) counts hyperbinary representations of n−1. Every pair (s(n), s(n+1)) is coprime and generates the Calkin-Wilf bijection ℕ → ℚ⁺!",
        formula: "s(2n) = s(n),   s(2n+1) = s(n) + s(n+1),   gcd(s(n), s(n+1)) = 1",
        note: "Notice s(n+1) is always the denominator of the n-th rational AND numerator of the (n+1)-th!",
      },
      mount: (ctx) => mountSternDiatomic(wrapCtx(ctx)),
    },
    {
      id: "bezier-rational-nurbs",
      tier: "ms",
      icon: "🛸",
      title: "Rational Bézier & Exact Circles",
      prompt: "Drag weight w₁ on the middle control point — snap w₁ = √2/2 to turn a curve into a true circle!",
      speech: {
        en: "Drag rational weight w one and watch a Bézier curve morph from an ellipse into an exact circular arc!",
        fr: "Ajuste le poids rationnel w₁ pour transformer une courbe de Bézier en véritable arc de cercle !",
        zh: "拖动有理贝塞尔曲线的中间权重，看普通抛物线在权重等于二分之根号二时变成精确圆弧！",
        yue: "拖動有理貝塞爾曲線嘅中間權重，睇條拋物線喺權重等於二分之根號二嗰陣變成精準圓弧！",
      },
      biggerIdea: {
        summary: "Ordinary polynomial Bézier curves cannot represent circular arcs exactly. Dividing by a rational weight polynomial (NURBS) lets CAD systems draw exact circles, ellipses, and hyperbolas!",
        formula: "B(t) = ∑ wᵢ Bᵢ(t) Pᵢ / ∑ wᵢ Bᵢ(t),   w₁ = cos(θ) for arc 2θ",
        note: "For a 90° quarter circle (2θ = 90°), w₁ = cos(45°) = √2/2 ≈ 0.7071!",
      },
      mount: (ctx) => mountRationalBezier(wrapCtx(ctx)),
    },
    {
      id: "chebyshev-rational-minimax",
      tier: "ms",
      icon: "⚡",
      title: "Newman's Rational |x| Miracle",
      prompt: "Step degree n = 2..9 and watch rational functions hug the sharp |x| corner faster than polynomials!",
      speech: {
        en: "Compare polynomial and rational approximations of absolute value x and see rationals crush the corner!",
        fr: "Compare polynômes et fractions rationnelles sur la valeur absolue |x| près du coin !",
        zh: "提高阶数对比多项式和有理函数逼近绝对值函数，看有理函数怎样以指数级速度贴合尖角！",
        yue: "提高階數對比多項式同有理函數逼近絕對值函數，睇有理函數點樣以指數級速度貼合尖角！",
      },
      biggerIdea: {
        summary: "In 1964 Donald Newman stunned analysts by proving |x| on [−1, 1] can be approximated to O(exp(−c√n)) by degree-n rational functions, whereas polynomials stall at O(1/n)!",
        formula: "E_n(|x|) ~ e^{−π√n}   vs   Polynomial E_n(|x|) ~ c / n",
        note: "Newman clustered roots exponentially near 0 — impossible with polynomials alone!",
      },
      mount: (ctx) => mountNewmanRational(wrapCtx(ctx)),
    },
    {
      id: "borel-cantelli-metric-diophantine",
      tier: "phd",
      icon: "📏",
      title: "Khintchine Metric Theorem",
      prompt: "Drag exponent s across the critical boundary s = 2 to flip between measure 0 and measure 1!",
      speech: {
        en: "Slide exponent s across two to watch Khintchine's series switch between converging to zero and filling almost all reals!",
        fr: "Fais glisser l'exposant s autour de 2 pour observer le basculement 0–1 du théorème de Khintchine !",
        zh: "把指数拖过临界值二，看辛钦度量丢番图定理从测度为零骤变为测度为一！",
        yue: "將指數拖過臨界值二，睇辛欽度量丟番圖定理從測度為零跳去測度為一！",
      },
      biggerIdea: {
        summary: "Khintchine's Theorem gives a zero-one law: for monotonic ψ(q), almost every real satisfies |x − p/q| < ψ(q) infinitely often if ∑ q·ψ(q) diverges, and almost none if ∑ q·ψ(q) converges!",
        formula: "∑_{q≥1} q·ψ(q) = ∞  ⇔  measure 1",
        note: "For ψ(q) = q^{-s}, ∑ q^{1−s} switches right at s = 2 (Dirichlet/Hurwitz exponent)!",
      },
      mount: (ctx) => mountKhintchineMetric(wrapCtx(ctx)),
    },
    {
      id: "p-adic-mahler-interpolation",
      tier: "phd",
      icon: "🔢",
      title: "p-adic Mahler Binomial Basis",
      prompt: "Test primes p = 2, 3 across C(x, n) to see why binomial coefficients form a p-adic basis!",
      speech: {
        en: "Inspect binomial coefficients C(x, n) under p-adic norms to see Mahler's p-adic interpolation theorem!",
        fr: "Explore les coefficients binomiaux C(x, n) en norme p-adique pour comprendre le théorème de Mahler !",
        zh: "用 p 进范数检验组合数基函数，理解马勒如何把整数上的函数连续延拓到整个 p 进整数环！",
        yue: "用 p 進範數檢驗組合數基函數，明白馬勒點樣將整數上嘅函數連續延拓去成個 p 進整數環！",
      },
      biggerIdea: {
        summary: "Unlike ℝ (where polynomials xⁿ oscillate wildly), every continuous function f: ℤ_p → ℚ_p has a unique uniformly convergent Mahler expansion ∑ aₙ C(x, n) with |aₙ|_p → 0!",
        formula: "f(x) = ∑_{n=0}^∞ (Δⁿ f)(0) · C(x, n)   on  ℤ_p",
        note: "Because |C(x, n)|_p ≤ 1 for all x ∈ ℤ_p, small p-adic coefficients guarantee uniform convergence!",
      },
      mount: (ctx) => mountPAdicMahler(wrapCtx(ctx)),
    },
  ]);
})();
