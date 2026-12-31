/* Unit 5 · Diophantine & Ergodic Theory (MS): 8 chapters including 3 existing anchors. */
(() => {
  const S = window.StemStudio;
  const Geom = window.StemEngines.geometry;
  const F = window.FractionsShared;
  const { C, clamp, wrapCtx, moveHandle, addReadout, ctrlRow, panel, makeClickable } = F;

  // 1. MS: Stern-Brocot Binary Tree Navigator (Existing)
  function mountSternBrocotTree(ctx) {
    let L = { p: 0, q: 1 };
    let R = { p: 1, q: 0 };
    let path = [];
    let target = { p: 5, q: 8 };

    const svg = ctx.svg("Stern-Brocot binary tree navigator", "0 0 640 400");
    ctx.stage.append(svg);
    const treeLayer = ctx.shape(svg, "g", {});

    const curNode = () => ({ p: L.p + R.p, q: L.q + R.q });

    function goLeft() {
      const m = curNode();
      R = m;
      path.push("L");
      const nxt = curNode();
      if (nxt.p === target.p && nxt.q === target.q) ctx.sfx.win();
      else ctx.sfx.pop();
      render();
    }

    function goRight() {
      const m = curNode();
      L = m;
      path.push("R");
      const nxt = curNode();
      if (nxt.p === target.p && nxt.q === target.q) ctx.sfx.win();
      else ctx.sfx.pop();
      render();
    }

    function resetTree() {
      L = { p: 0, q: 1 };
      R = { p: 1, q: 0 };
      path = [];
      render();
    }

    function render() {
      treeLayer.replaceChildren();
      ctx.shape(treeLayer, "rect", { x: 34, y: 34, width: 572, height: 332, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });

      const cur = curNode();
      const leftChild = { p: L.p + cur.p, q: L.q + cur.q };
      const rightChild = { p: cur.p + R.p, q: cur.q + R.q };
      const hitTarget = cur.p === target.p && cur.q === target.q;

      ctx.shape(treeLayer, "text", { x: 110, y: 86, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--muted)" }, `Left Bound: ${L.p}/${L.q}`);
      ctx.shape(treeLayer, "text", { x: 530, y: 86, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--muted)" }, `Right Bound: ${R.p}/${R.q}`);

      ctx.shape(treeLayer, "line", { x1: 320, y1: 120, x2: 185, y2: 248, stroke: "#0284c7", "stroke-width": 3 });
      ctx.shape(treeLayer, "line", { x1: 320, y1: 120, x2: 455, y2: 248, stroke: "#d97706", "stroke-width": 3 });

      ctx.shape(treeLayer, "circle", { cx: 320, cy: 120, r: 42, fill: hitTarget ? "#10b981" : "#fef3c7", stroke: hitTarget ? "#0f6e56" : "#d97706", "stroke-width": 3.5 });
      ctx.shape(treeLayer, "text", { x: 320, y: 127, "text-anchor": "middle", "font-size": 22, "font-weight": 800, fill: hitTarget ? "#ffffff" : "#0f172a" }, `${cur.p}/${cur.q}`);

      const lGroup = ctx.shape(treeLayer, "g", {});
      ctx.shape(lGroup, "circle", { cx: 185, cy: 248, r: 36, fill: "#bae6fd", stroke: "#0284c7", "stroke-width": 2.6 });
      ctx.shape(lGroup, "text", { x: 185, y: 244, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#0b4166" }, "↙ L");
      ctx.shape(lGroup, "text", { x: 185, y: 263, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "#0f172a" }, `${leftChild.p}/${leftChild.q}`);
      makeClickable(lGroup, goLeft, `Go left to ${leftChild.p}/${leftChild.q}`);

      const rGroup = ctx.shape(treeLayer, "g", {});
      ctx.shape(rGroup, "circle", { cx: 455, cy: 248, r: 36, fill: "#fde68a", stroke: "#d97706", "stroke-width": 2.6 });
      ctx.shape(rGroup, "text", { x: 455, y: 244, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#662d04" }, "↘ R");
      ctx.shape(rGroup, "text", { x: 455, y: 263, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "#0f172a" }, `${rightChild.p}/${rightChild.q}`);
      makeClickable(rGroup, goRight, `Go right to ${rightChild.p}/${rightChild.q}`);

      ctx.shape(treeLayer, "text", { x: 320, y: 336, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--accent)" }, `Target: ${target.p}/${target.q}   ·   Path: ${path.length ? path.join("") : "(root 1/1)"}`);

      const cmp = cur.p * target.q - target.p * cur.q;
      ctx.status(
        hitTarget
          ? `🌟 Reached ${target.p}/${target.q} via path ${path.join("")}!`
          : cmp > 0
            ? `${cur.p}/${cur.q} > ${target.p}/${target.q} — go ↙ Left!`
            : `${cur.p}/${cur.q} < ${target.p}/${target.q} — go ↘ Right!`,
        hitTarget ? "good" : "",
      );
      addReadout(ctx, [
        ["Current", `${cur.p}/${cur.q}`, "var(--fr-c-green)"],
        ["Target", `${target.p}/${target.q}`, "var(--fr-c-amber)"],
        ["L/R Path", path.join("") || "Root"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Goal 5/8", () => { target = { p: 5, q: 8 }; resetTree(); ctx.sfx.pop(); }, { className: "fr-btn-sky" }),
      ctx.btn("Goal 7/4", () => { target = { p: 7, q: 4 }; resetTree(); ctx.sfx.pop(); }, { className: "fr-btn-amber" }),
      ctx.btn("Goal 11/7", () => { target = { p: 11, q: 7 }; resetTree(); ctx.sfx.pop(); }, { className: "fr-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("↙ Left (L)", goLeft, { className: "fr-btn-sky" }),
      ctx.btn("↘ Right (R)", goRight, { className: "fr-btn-amber" }),
      ctx.btn("↺ Root", () => { ctx.sfx.whoosh(); resetTree(); }),
    ]);

    render();
  }

  // 2. MS: Diophantine & Hurwitz Approximation (Existing)
  function mountDiophantineHurwitz(ctx) {
    const alphas = [
      { name: "φ − 1", val: (Math.sqrt(5) - 1) / 2 },
      { name: "√2 − 1", val: Math.SQRT2 - 1 },
      { name: "π − 3", val: Math.PI - 3 },
    ];
    let aIdx = 0;
    let maxQ = 13;

    const svg = ctx.svg("Diophantine and Hurwitz approximation bounds", "0 0 640 400");
    ctx.stage.append(svg);
    const chartLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 72, gx1 = 576, gy0 = 60, gy1 = 316;
    const hQ = ctx.handle(handleLayer, gx0 + ((maxQ - 1) / 24) * (gx1 - gx0), gy1, {
      color: "#7c3aed",
      r: 13,
      hitR: 24,
      label: "Q",
      pulse: true,
      attrs: { "aria-label": "Drag denominator ceiling Q" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(1 + ((px - gx0) / (gx1 - gx0)) * 24), 1, 25);
          if (next !== maxQ) {
            maxQ = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function bestApprox(val, qMax) {
      let best = { p: 0, q: 1, err: val };
      const pts = [];
      for (let q = 1; q <= qMax; q++) {
        const p = Math.round(val * q);
        const err = Math.abs(val - p / q);
        if (err < best.err) best = { p, q, err };
        pts.push({ p, q, err, hurwitz: 1 / (Math.sqrt(5) * q * q) });
      }
      return { best, pts };
    }

    function render() {
      chartLayer.replaceChildren();
      ctx.shape(chartLayer, "rect", { x: 34, y: 34, width: 572, height: 332, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });

      const al = alphas[aIdx];
      const { best, pts } = bestApprox(al.val, maxQ);

      ctx.shape(chartLayer, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(chartLayer, "line", { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: "var(--ink)", "stroke-width": 2 });

      const yFromErr = (e) => clamp(gy1 - (Math.log10(1 / Math.max(e, 1e-5)) / 4.2) * (gy1 - gy0), gy0, gy1);
      let hurD = "";
      for (let q = 1; q <= 25; q++) {
        const px = gx0 + ((q - 1) / 24) * (gx1 - gx0);
        const py = yFromErr(1 / (Math.sqrt(5) * q * q));
        hurD += (q === 1 ? "M" : "L") + `${px.toFixed(1)} ${py.toFixed(1)} `;
      }
      ctx.shape(chartLayer, "path", { d: hurD, fill: "none", stroke: "#d97706", "stroke-width": 2.4, "stroke-dasharray": "6 4" });

      pts.forEach((pt) => {
        const px = gx0 + ((pt.q - 1) / 24) * (gx1 - gx0);
        const py = yFromErr(pt.err);
        const beats = pt.err < pt.hurwitz;
        ctx.shape(chartLayer, "circle", { cx: px, cy: py, r: beats ? 6.5 : 4.5, fill: beats ? "#10b981" : "#94a3b8", stroke: "#ffffff", "stroke-width": 1.4 });
      });

      moveHandle(hQ, gx0 + ((maxQ - 1) / 24) * (gx1 - gx0), gy1);
      ctx.shape(chartLayer, "text", { x: 320, y: 56, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `Higher dot = smaller error |α − p/q|  (dashed = Hurwitz bound 1/(√5 q²))`);

      ctx.status(`Best up to q ≤ ${maxQ}: ${best.p}/${best.q} (err ${best.err.toExponential(2)})`, "good");
      addReadout(ctx, [
        ["Target α", `${al.name} (${al.val.toFixed(5)})`],
        ["Best p / q", `${best.p}/${best.q}`, "var(--fr-c-green)"],
        ["Error", best.err.toExponential(2)],
      ]);
    }

    ctrlRow(ctx, alphas.map((a, idx) => ctx.btn(a.name, () => { aIdx = idx; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" })));
    ctrlRow(ctx, [
      ctx.btn("− Q", () => { maxQ = clamp(maxQ - 2, 1, 25); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Q", () => { maxQ = clamp(maxQ + 2, 1, 25); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 3. MS: Continued Fractions & Golden Ratio φ (Existing)
  function mountGoldenRatioStaircase(ctx) {
    let depth = 5;
    let mode = "phi";
    let showSpiral = true;

    const PHI = (1 + Math.sqrt(5)) / 2;
    const SQRT2 = Math.SQRT2;

    const svg = ctx.svg("Continued fractions golden ratio rectangle and convergent plot", "0 0 640 400");
    ctx.stage.append(svg);
    const leftLayer = ctx.shape(svg, "g", {});
    const plotLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 66, trackX1 = 574, trackY = 342;

    const depthHandle = ctx.handle(handleLayer, trackX0 + ((depth - 1) / 7) * (trackX1 - trackX0), trackY, {
      color: "#d97706",
      r: 14,
      hitR: 24,
      label: "🐚",
      pulse: true,
      attrs: { "aria-label": "Drag continued fraction step depth k" },
      onDrag: {
        onMove: (px) => {
          const frac = clamp((px - trackX0) / (trackX1 - trackX0), 0, 1);
          const next = clamp(Math.round(1 + frac * 7), 1, 8);
          if (next !== depth) {
            depth = next;
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function getConvergents(terms, maxK) {
      let pPrev = 1, pCur = terms[0];
      let qPrev = 0, qCur = 1;
      const out = [{ p: pCur, q: qCur, val: pCur / qCur }];
      for (let i = 1; i < maxK; i++) {
        const a = terms[i];
        const pNext = a * pCur + pPrev;
        const qNext = a * qCur + qPrev;
        out.push({ p: pNext, q: qNext, val: pNext / qNext });
        pPrev = pCur; pCur = pNext;
        qPrev = qCur; qCur = qNext;
      }
      return out;
    }

    function render() {
      leftLayer.replaceChildren();
      plotLayer.replaceChildren();

      const phiTerms = Array(8).fill(1);
      const sq2Terms = [1, 2, 2, 2, 2, 2, 2, 2];
      const phiConvs = getConvergents(phiTerms, depth);
      const sq2Convs = getConvergents(sq2Terms, depth);

      ctx.shape(leftLayer, "rect", { x: 28, y: 26, width: 288, height: 290, rx: 20, fill: "var(--fr-svg-panel)", stroke: "var(--line)", "stroke-width": 1.6 });

      const activeTerms = mode === "sqrt2" ? sq2Terms : phiTerms;
      const activeConvs = mode === "sqrt2" ? sq2Convs : phiConvs;
      const curConv = activeConvs[activeConvs.length - 1];
      const targetName = mode === "sqrt2" ? "√2" : "φ";
      const targetVal = mode === "sqrt2" ? SQRT2 : PHI;

      ctx.shape(leftLayer, "text", { x: 172, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `${targetName} Rectangle · ${curConv.p}/${curConv.q} (${curConv.val.toFixed(4)})`);

      const boxW = 248;
      const aspect = Math.max(1, curConv.val);
      const rectW = boxW;
      const rectH = Math.min(220, rectW / aspect);
      const ox = 48;
      const oy = 68 + (226 - rectH) / 2;

      ctx.shape(leftLayer, "rect", { x: ox, y: oy, width: rectW, height: rectH, fill: "var(--fr-svg-card)", stroke: "var(--ink)", "stroke-width": 2 });

      let rx = ox, ry = oy, rw = rectW, rh = rectH;
      let spiralD = "";
      let dir = 0;
      for (let i = 0; i < depth; i++) {
        const count = activeTerms[i];
        const fillVar = `var(--fr-fib-${i % 6})`;
        for (let c = 0; c < count; c++) {
          const s = Math.min(rw, rh);
          if (s < 1.5) break;
          let sx = rx, sy = ry, x1, y1, x2, y2;
          if (dir === 0) { sx = rx; sy = ry; x1 = sx; y1 = sy + s; x2 = sx + s; y2 = sy; rx += s; rw -= s; }
          else if (dir === 1) { sx = rx; sy = ry; x1 = sx; y1 = sy; x2 = sx + s; y2 = sy + s; ry += s; rh -= s; }
          else if (dir === 2) { sx = rx + rw - s; sy = ry; x1 = sx + s; y1 = sy; x2 = sx; y2 = sy + s; rw -= s; }
          else { sx = rx; sy = ry + rh - s; x1 = sx + s; y1 = sy + s; x2 = sx; y2 = sy; rh -= s; }
          ctx.shape(leftLayer, "rect", { x: sx, y: sy, width: s, height: s, fill: fillVar, stroke: "var(--ink)", "stroke-width": 1.2 });
          if (s >= 22) {
            const labelNum = activeConvs[depth - 1 - i] ? activeConvs[depth - 1 - i].q : 1;
            ctx.shape(leftLayer, "text", { x: sx + s / 2, y: sy + s / 2 + 4, "text-anchor": "middle", "font-size": s > 44 ? 12 : 10, "font-weight": 800, fill: "var(--fr-fib-ink)" }, `${labelNum}×${labelNum}`);
          }
          if (showSpiral && s >= 4) {
            spiralD += (spiralD ? ` L${x1.toFixed(1)} ${y1.toFixed(1)}` : `M${x1.toFixed(1)} ${y1.toFixed(1)}`) + ` A${s.toFixed(1)} ${s.toFixed(1)} 0 0 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
          }
        }
        dir = (dir + 1) % 4;
      }
      if (showSpiral && spiralD) {
        ctx.shape(leftLayer, "path", { d: spiralD, fill: "none", stroke: "var(--fr-svg-phi)", "stroke-width": 2.6, "stroke-linecap": "round" });
      }

      ctx.shape(plotLayer, "rect", { x: 326, y: 26, width: 286, height: 290, rx: 20, fill: "var(--fr-svg-panel)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "text", { x: 469, y: 50, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, mode === "compare" ? "Convergents: φ vs √2" : `Convergent Zigzag → ${targetName}`);

      const gx0 = 368, gx1 = 592, gy0 = 72, gy1 = 290;
      const yMin = 0.84, yMax = 2.12;
      const toX = (stepIdx) => gx0 + (stepIdx / 7) * (gx1 - gx0);
      const toY = (val) => gy1 - ((clamp(val, yMin, yMax) - yMin) / (yMax - yMin)) * (gy1 - gy0);

      ctx.shape(plotLayer, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "var(--ink)", "stroke-width": 1.8 });
      ctx.shape(plotLayer, "line", { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: "var(--ink)", "stroke-width": 1.8 });

      for (const yTick of [1.0, 1.5, 2.0]) {
        const yy = toY(yTick);
        ctx.shape(plotLayer, "line", { x1: gx0 - 4, y1: yy, x2: gx1, y2: yy, stroke: "var(--line)", "stroke-width": 1 });
        ctx.shape(plotLayer, "text", { x: gx0 - 7, y: yy + 4, "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "var(--muted)" }, yTick.toFixed(1));
      }

      if (mode !== "sqrt2") {
        const yPhi = toY(PHI);
        ctx.shape(plotLayer, "line", { x1: gx0, y1: yPhi, x2: gx1, y2: yPhi, stroke: "var(--fr-svg-phi)", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(plotLayer, "text", { x: gx1 - 2, y: yPhi - 5, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--fr-svg-phi)" }, "φ ≈ 1.618");
      }
      if (mode !== "phi") {
        const ySq2 = toY(SQRT2);
        ctx.shape(plotLayer, "line", { x1: gx0, y1: ySq2, x2: gx1, y2: ySq2, stroke: "var(--fr-svg-sqrt2)", "stroke-width": 2, "stroke-dasharray": "5 4" });
        ctx.shape(plotLayer, "text", { x: gx1 - 2, y: ySq2 + 13, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--fr-svg-sqrt2)" }, "√2 ≈ 1.414");
      }

      function drawSeries(convs, color, showLabels) {
        let dStr = "";
        convs.forEach((pt, idx) => { dStr += (idx === 0 ? "M" : "L") + `${toX(idx).toFixed(1)} ${toY(pt.val).toFixed(1)} `; });
        ctx.shape(plotLayer, "path", { d: dStr, fill: "none", stroke: color, "stroke-width": 2.6 });
        convs.forEach((pt, idx) => {
          const px = toX(idx), py = toY(pt.val);
          const isCur = idx === convs.length - 1;
          const node = ctx.shape(plotLayer, "g", {});
          ctx.shape(node, "circle", { cx: px, cy: py, r: isCur ? 6.5 : 4.5, fill: color, stroke: "var(--fr-svg-card)", "stroke-width": 1.6 });
          if (showLabels && (idx < 5 || isCur)) {
            const above = idx === 0 || pt.val >= (mode === "sqrt2" ? SQRT2 : PHI);
            ctx.shape(node, "text", { x: px, y: above ? py - 10 : py + 16, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: color }, pt.q === 1 ? String(pt.p) : `${pt.p}/${pt.q}`);
          }
          makeClickable(node, () => { depth = idx + 1; ctx.sfx.pop(); render(); }, `Step k=${idx + 1}`);
        });
      }

      if (mode === "phi") drawSeries(phiConvs, "var(--fr-svg-phi)", true);
      else if (mode === "sqrt2") drawSeries(sq2Convs, "var(--fr-svg-sqrt2)", true);
      else { drawSeries(phiConvs, "var(--fr-svg-phi)", true); drawSeries(sq2Convs, "var(--fr-svg-sqrt2)", false); }

      ctx.shape(plotLayer, "rect", { x: 28, y: 322, width: 584, height: 64, rx: 16, fill: "var(--fr-svg-panel)", stroke: "var(--line)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      const hx = trackX0 + ((depth - 1) / 7) * (trackX1 - trackX0);
      ctx.shape(plotLayer, "line", { x1: trackX0, y1: trackY, x2: hx, y2: trackY, stroke: "var(--fr-svg-phi)", "stroke-width": 5, "stroke-linecap": "round" });

      for (let stepK = 1; stepK <= 8; stepK++) {
        const tx = trackX0 + ((stepK - 1) / 7) * (trackX1 - trackX0);
        const tick = ctx.shape(plotLayer, "g", {});
        ctx.shape(tick, "circle", { cx: tx, cy: trackY, r: 15, fill: "transparent" });
        ctx.shape(tick, "circle", { cx: tx, cy: trackY, r: 5, fill: stepK <= depth ? "var(--fr-svg-phi)" : "var(--muted)" });
        ctx.shape(tick, "text", { x: tx, y: trackY + 34, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--ink)" }, `k=${stepK}`);
        makeClickable(tick, () => { depth = stepK; ctx.sfx.pop(); render(); }, `Set depth k=${stepK}`);
      }
      moveHandle(depthHandle, hx, trackY);

      const err = Math.abs(curConv.val - targetVal);
      const cfStr = `[${activeTerms[0]}${depth > 1 ? "; " + activeTerms.slice(1, depth).join(", ") : ""}]`;
      ctx.status(`Depth k=${depth}: ${cfStr} = ${curConv.p}/${curConv.q} (${curConv.val.toFixed(6)}) · Gap ${err.toExponential(2)}`, depth >= 6 ? "good" : "");

      if (mode === "compare") {
        const lastPhi = phiConvs[phiConvs.length - 1];
        const lastSq2 = sq2Convs[sq2Convs.length - 1];
        addReadout(ctx, [
          [`φ (k=${depth})`, `${lastPhi.p}/${lastPhi.q} = ${lastPhi.val.toFixed(5)}`, "var(--fr-c-amber)"],
          [`√2 (k=${depth})`, `${lastSq2.p}/${lastSq2.q} = ${lastSq2.val.toFixed(5)}`, "var(--fr-c-blue)"],
          ["|φ − Fₙ₊₁/Fₙ|", Math.abs(lastPhi.val - PHI).toExponential(2)],
          ["|√2 − p/q|", Math.abs(lastSq2.val - SQRT2).toExponential(2)],
        ]);
      } else {
        addReadout(ctx, [
          ["CF Terms", cfStr],
          ["Convergent", `${curConv.p}/${curConv.q} = ${curConv.val.toFixed(6)}`, "var(--fr-c-green)"],
          [`Exact ${targetName}`, targetVal.toFixed(6)],
          [`Gap |${targetName} − p/q|`, err.toExponential(2)],
        ]);
      }
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "phi", label: "φ = [1;1,1…]" },
          { value: "sqrt2", label: "√2 = [1;2,2…]" },
          { value: "compare", label: "Compare φ vs √2" },
        ],
        mode,
        (val) => { mode = val; render(); },
      ),
    );
    ctrlRow(ctx, [
      ctx.btn("− Step", () => { depth = clamp(depth - 1, 1, 8); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Peel Square", () => { depth = clamp(depth + 1, 1, 8); if (depth === 8) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🌀 Toggle Spiral", () => { showSpiral = !showSpiral; ctx.sfx.chime(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("↺ k = 1", () => { depth = 1; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 4. MS: Lebesgue Measure Zero of Q
  function mountLebesgueMeasureQ(ctx) {
    let eps = 0.4;
    let shownN = 8;

    const svg = ctx.svg("Lebesgue measure zero cover of rationals", "0 0 640 400");
    ctx.stage.append(svg);
    const covLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const rats = [
      { label: "1/2", val: 0.5 },
      { label: "1/3", val: 1 / 3 },
      { label: "2/3", val: 2 / 3 },
      { label: "1/4", val: 0.25 },
      { label: "3/4", val: 0.75 },
      { label: "1/5", val: 0.2 },
      { label: "2/5", val: 0.4 },
      { label: "3/5", val: 0.6 },
      { label: "4/5", val: 0.8 },
      { label: "1/6", val: 1 / 6 },
    ];

    const gx0 = 72, gx1 = 568;
    const hEps = ctx.handle(handleLayer, 320, 320, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "ε",
      pulse: true,
      attrs: { "aria-label": "Drag epsilon cover budget" },
      onDrag: {
        onMove: (px) => {
          eps = clamp(0.05 + ((px - gx0) / (gx1 - gx0)) * 0.75, 0.05, 0.8);
          render();
        },
      },
    });

    function render() {
      covLayer.replaceChildren();
      panel(ctx, covLayer);

      ctx.shape(covLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Covering Countable ℚ ∩ [0,1] with Budget ε = ${eps.toFixed(2)}`);

      const ly = 152;
      ctx.shape(covLayer, "line", { x1: gx0, y1: ly, x2: gx1, y2: ly, stroke: "var(--ink)", "stroke-width": 2.4 });

      let sumLen = 0;
      for (let n = 1; n <= shownN; n++) {
        const r = rats[n - 1];
        const w = eps / Math.pow(2, n);
        sumLen += w;
        const cx = gx0 + r.val * (gx1 - gx0);
        const pxW = w * (gx1 - gx0);
        ctx.shape(covLayer, "rect", {
          x: cx - pxW / 2,
          y: ly - 24,
          width: Math.max(2, pxW),
          height: 48,
          rx: 6,
          fill: "#38bdf8",
          "fill-opacity": 0.45,
          stroke: "#0284c7",
          "stroke-width": 1.4,
        });
        ctx.shape(covLayer, "circle", { cx, cy: ly, r: 4.5, fill: "#d97706" });
        if (n <= 6) {
          ctx.shape(covLayer, "text", { x: cx, y: ly + (n % 2 ? 40 : -34), "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--ink)" }, `${r.label} (ε/${Math.pow(2, n)})`);
        }
      }

      // Geometric sum bar comparing total covered width vs [0, 1]
      ctx.shape(covLayer, "text", { x: gx0, y: 230, "font-size": 13, "font-weight": 800, fill: "var(--muted)" }, `Total Cover Length ∑_{n=1}^{${shownN}} ε/2ⁿ = ${sumLen.toFixed(4)}  <  ε = ${eps.toFixed(2)}`);
      ctx.shape(covLayer, "rect", { x: gx0, y: 244, width: gx1 - gx0, height: 28, rx: 8, fill: "var(--surface)", stroke: "var(--line-strong)", "stroke-width": 1.5 });
      ctx.shape(covLayer, "rect", { x: gx0, y: 244, width: sumLen * (gx1 - gx0), height: 28, rx: 8, fill: "#10b981" });

      // Slider track for epsilon
      ctx.shape(covLayer, "line", { x1: gx0, y1: 320, x2: gx1, y2: 320, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      const hx = gx0 + ((eps - 0.05) / 0.75) * (gx1 - gx0);
      moveHandle(hEps, hx, 320);

      ctx.status(`Even infinitely many intervals sum to at most ε = ${eps.toFixed(2)} → m(ℚ) = 0!`, eps < 0.15 ? "good" : "");
      addReadout(ctx, [
        ["Budget ε", eps.toFixed(3), "var(--fr-c-green)"],
        [`Covered (${shownN} pts)`, sumLen.toFixed(4), "var(--fr-c-blue)"],
        ["Measure m(ℚ)", "0 (Null Set!)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Shrink ε = 0.10", () => { eps = 0.10; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("− Point", () => { shownN = clamp(shownN - 1, 2, 10); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Point", () => { shownN = clamp(shownN + 1, 2, 10); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 5. MS: Gauss Continued-Fraction Map T(x) = {1/x}
  function mountGaussMap(ctx) {
    let x0 = 0.382;
    let steps = 5;

    const svg = ctx.svg("Gauss continued fraction ergodic map", "0 0 640 400");
    ctx.stage.append(svg);
    const mapLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 76, gy0 = 56, size = 248;
    const hX = ctx.handle(handleLayer, gx0 + x0 * size, gy0 + size, {
      color: "#c2410c",
      r: 12,
      hitR: 24,
      label: "x₀",
      pulse: true,
      attrs: { "aria-label": "Drag initial point x0 in (0, 1)" },
      onDrag: {
        onMove: (px) => {
          x0 = clamp((px - gx0) / size, 0.08, 0.94);
          render();
        },
      },
    });

    function iterateGauss(start, n) {
      const orbit = [start];
      const digits = [];
      let x = start;
      for (let i = 0; i < n; i++) {
        if (x < 1e-6) break;
        const inv = 1 / x;
        const a = Math.floor(inv);
        const next = inv - a;
        digits.push(a);
        orbit.push(next);
        x = next;
      }
      return { orbit, digits };
    }

    function render() {
      mapLayer.replaceChildren();
      panel(ctx, mapLayer);

      const { orbit, digits } = iterateGauss(x0, steps);
      const toX = (v) => gx0 + v * size;
      const toY = (v) => gy0 + (1 - v) * size;

      // Unit square [0,1]^2 for cobweb plot of T(x) = {1/x}
      ctx.shape(mapLayer, "rect", { x: gx0, y: gy0, width: size, height: size, fill: "var(--fr-svg-card)", stroke: "var(--ink)", "stroke-width": 1.8 });
      ctx.shape(mapLayer, "line", { x1: gx0, y1: gy0 + size, x2: gx0 + size, y2: gy0, stroke: "#94a3b8", "stroke-width": 1.5, "stroke-dasharray": "4 3" });

      // Branches 1/x - k for k = 1..6
      for (let k = 1; k <= 6; k++) {
        const xA = 1 / (k + 1), xB = 1 / k;
        let dStr = "";
        for (let i = 0; i <= 18; i++) {
          const xx = xA + (i / 18) * (xB - xA);
          const yy = clamp(1 / xx - k, 0, 1);
          dStr += (i === 0 ? "M" : "L") + `${toX(xx).toFixed(1)} ${toY(yy).toFixed(1)} `;
        }
        ctx.shape(mapLayer, "path", { d: dStr, fill: "none", stroke: "#0284c7", "stroke-width": 2.2 });
      }

      // Cobweb orbit
      let cobD = `M${toX(orbit[0]).toFixed(1)} ${toY(0).toFixed(1)} `;
      for (let i = 0; i < orbit.length - 1; i++) {
        const xi = orbit[i], yi = orbit[i + 1];
        cobD += `L${toX(xi).toFixed(1)} ${toY(yi).toFixed(1)} L${toX(yi).toFixed(1)} ${toY(yi).toFixed(1)} `;
      }
      ctx.shape(mapLayer, "path", { d: cobD, fill: "none", stroke: "#c2410c", "stroke-width": 2.2 });

      // Right Gauss-Kuzmin invariant density bar chart P(a_n = k) = log2(1 + 1/(k(k+2)))
      ctx.shape(mapLayer, "rect", { x: 342, y: 56, width: 252, height: 248, rx: 16, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(mapLayer, "text", { x: 468, y: 82, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, "Gauss-Kuzmin Frequencies");
      for (let k = 1; k <= 5; k++) {
        const prob = Math.log2(1 + 1 / (k * (k + 2)));
        const by = 104 + (k - 1) * 38;
        ctx.shape(mapLayer, "text", { x: 356, y: by + 17, "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, `a=${k}`);
        ctx.shape(mapLayer, "rect", { x: 392, y: by, width: prob * 300, height: 24, rx: 6, fill: "#34d399", stroke: "#0f6e56", "stroke-width": 1.2 });
        ctx.shape(mapLayer, "text", { x: 400 + prob * 300, y: by + 17, "font-size": 11.5, "font-weight": 800, fill: "var(--muted)" }, `${(prob * 100).toFixed(1)}%`);
      }

      moveHandle(hX, toX(x0), gy0 + size);
      ctx.shape(mapLayer, "text", { x: 320, y: 344, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--accent)" }, `x₀ = ${x0.toFixed(4)}  ⇒  [0; ${digits.join(", ")}${orbit[orbit.length - 1] > 1e-4 ? ", …" : ""}]`);

      ctx.status(`Gauss map T(x) = {1/x} peels continued-fraction digits [${digits.join(", ")}]!`, "good");
      addReadout(ctx, [
        ["Start x₀", x0.toFixed(4), "var(--fr-c-amber)"],
        ["CF Digits", `[0; ${digits.join(", ")}]`, "var(--fr-c-green)"],
        ["1st Digit P(1)", "41.5% (ln2⁻¹)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("φ − 1 (All 1s!)", () => { x0 = (Math.sqrt(5) - 1) / 2; ctx.sfx.win(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("π − 3", () => { x0 = Math.PI - 3; ctx.sfx.chime(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("√2 − 1 (All 2s!)", () => { x0 = Math.SQRT2 - 1; ctx.sfx.chime(); render(); }, { className: "fr-btn-mint" }),
    ]);

    render();
  }

  // 6. MS: Roth's Theorem Irrationality Exponent μ(α)
  function mountRothExponent(ctx) {
    let mode = "alg"; // "rat" (mu=1) | "alg" (mu=2, Roth) | "liou" (mu=inf)

    const svg = ctx.svg("Roth irrationality measure log error slopes", "0 0 640 400");
    ctx.stage.append(svg);
    const plotLayer = ctx.shape(svg, "g", {});

    function render() {
      plotLayer.replaceChildren();
      panel(ctx, plotLayer);

      const gx0 = 84, gx1 = 564, gy0 = 78, gy1 = 308;
      ctx.shape(plotLayer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, "Irrationality Measure μ(α): Slope of −ln|α − p/q| vs ln(q)");

      ctx.shape(plotLayer, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(plotLayer, "line", { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(plotLayer, "text", { x: 320, y: gy1 + 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--muted)" }, "ln(q) — Denominator Growth");

      // Reference slope lines: mu=1 (blue), mu=2 Roth wall (green dashed), super-quadratic (red)
      const slopeLine = (slope, color, dash, label, lyOffset) => {
        const yEnd = clamp(gy1 - slope * 92, gy0, gy1);
        ctx.shape(plotLayer, "line", { x1: gx0, y1: gy1, x2: gx1, y2: yEnd, stroke: color, "stroke-width": 2.6, "stroke-dasharray": dash || undefined });
        ctx.shape(plotLayer, "text", { x: gx1 - 6, y: yEnd + lyOffset, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: color }, label);
      };

      slopeLine(1.0, "var(--fr-c-blue)", "4 4", "μ = 1 (Rationals)", -6);
      slopeLine(2.0, "var(--fr-c-green)", "7 4", "μ = 2 (Roth Algebraic Wall)", -6);

      // Scatter active class
      const pts = [];
      for (let i = 1; i <= 8; i++) {
        const lq = i * 0.65;
        const yLog = mode === "rat" ? lq + 0.1 : mode === "alg" ? 2 * lq + 0.15 : 0.45 * lq * lq + lq;
        pts.push({ lq, yLog });
      }
      let pathD = "";
      pts.forEach((pt, idx) => {
        const px = gx0 + (pt.lq / 5.4) * (gx1 - gx0);
        const py = clamp(gy1 - (pt.yLog / 12) * (gy1 - gy0), gy0, gy1);
        pathD += (idx === 0 ? "M" : "L") + `${px.toFixed(1)} ${py.toFixed(1)} `;
        ctx.shape(plotLayer, "circle", { cx: px, cy: py, r: 6, fill: mode === "liou" ? "#dc2626" : mode === "alg" ? "#10b981" : "#0284c7", stroke: "#ffffff", "stroke-width": 1.5 });
      });
      ctx.shape(plotLayer, "path", { d: pathD, fill: "none", stroke: mode === "liou" ? "#dc2626" : mode === "alg" ? "#10b981" : "#0284c7", "stroke-width": 2.4 });

      const desc =
        mode === "rat"
          ? "Rational α = 3/7: |α − p/q| ≥ 1/(7q) ⇒ slope μ = 1."
          : mode === "alg"
            ? "Algebraic Irrational (√2, ∛2, φ): Roth's Theorem proves μ(α) = 2!"
            : "Liouville Transcendental ∑ 10^{-n!}: smashes past every q^μ wall ⇒ μ(α) = ∞!";
      ctx.shape(plotLayer, "text", { x: 320, y: 356, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, desc);

      ctx.status(desc, mode === "alg" ? "good" : "");
      addReadout(ctx, [
        ["Number Class", mode === "rat" ? "Rational ℚ" : mode === "alg" ? "Algebraic (deg ≥ 2)" : "Liouville"],
        ["Measure μ(α)", mode === "rat" ? "1" : mode === "alg" ? "2 (Roth)" : "∞", "var(--fr-c-green)"],
        ["Bound", mode === "liou" ? "Beats all 1/q^d" : "|α−p/q| > c/q^(μ+ε)"],
      ]);
    }

    ctx.controls.append(
      ctx.chipGroup(
        [
          { value: "rat", label: "Rational (μ=1)" },
          { value: "alg", label: "Algebraic √2 (μ=2)" },
          { value: "liou", label: "Liouville (μ=∞)" },
        ],
        mode,
        (v) => { mode = v; ctx.sfx.pop(); render(); },
      ),
    );

    render();
  }

  // 7. MS: Modular SL2(Z) Farey Tessellation in Poincaré Disk (using StemEngines.geometry)
  function mountModularTessellation(ctx) {
    const wb = Geom.create(ctx, {
      mode: "poincare",
      points: [
        { id: "A", x: 0.72, y: 0.28, label: "1/1", color: "#0f6e56" },
        { id: "B", x: -0.68, y: 0.35, label: "0/1", color: "#0284c7" },
        { id: "C", x: 0.05, y: -0.78, label: "1/2", color: "#d97706" },
      ],
      onDraw: ({ overlayLayer, state }) => {
        const pts = state.points;
        const d1 = Geom.poincareDist(pts[0], pts[1]);
        const d2 = Geom.poincareDist(pts[1], pts[2]);
        C.callout(ctx, overlayLayer, 320, 368, `Hyperbolic Farey Triangle · d_H(A,B)=${C.fmt(d1, 2)}, d_H(B,C)=${C.fmt(d2, 2)}`, { fontSize: 12 });
        addReadout(ctx, [
          ["Model", "Poincaré Disk 𝔻"],
          ["d_H(A, B)", C.fmt(d1, 2), "var(--fr-c-green)"],
          ["d_H(B, C)", C.fmt(d2, 2), "var(--fr-c-blue)"],
        ]);
      },
      controls: [
        {
          type: "button",
          label: "Ideal Farey △",
          onClick: (st) => {
            st.points[0].x = 0.92; st.points[0].y = 0.0;
            st.points[1].x = -0.92; st.points[1].y = 0.0;
            st.points[2].x = 0.0; st.points[2].y = 0.92;
          },
        },
      ],
    });
    return () => wb.destroy();
  }

  // 8. MS: Geometric Series in R vs Q_p
  function mountPAdicSeries(ctx) {
    let p = 3;
    let terms = 5;

    const svg = ctx.svg("Geometric series in real and p-adic norms", "0 0 640 400");
    ctx.stage.append(svg);
    const serLayer = ctx.shape(svg, "g", {});

    function render() {
      serLayer.replaceChildren();
      panel(ctx, serLayer);

      // Partial sum S_n = 1 + p + p^2 + ... + p^(n-1) = (p^n - 1)/(p - 1)
      const sReal = (Math.pow(p, terms) - 1) / (p - 1);
      const targetRat = { num: 1, den: 1 - p }; // -1/(p-1)
      const diffMod = Math.pow(p, terms);

      ctx.shape(serLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `1 + ${p} + ${p}² + … + ${p}^${terms - 1} = ${sReal}   vs   1/(1−${p}) = −1/${p - 1}`);

      // Left Card: Real Line explosion
      ctx.shape(serLayer, "rect", { x: 48, y: 84, width: 256, height: 248, rx: 18, fill: "var(--fr-svg-card)", stroke: "#dc2626", "stroke-width": 1.8 });
      ctx.shape(serLayer, "text", { x: 176, y: 114, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--fr-c-red)" }, "In ℝ (Usual Distance)");
      const maxBar = Math.min(200, Math.log10(sReal + 1) * 52);
      ctx.shape(serLayer, "rect", { x: 76, y: 146, width: maxBar, height: 42, rx: 8, fill: "#fca5a5", stroke: "#b91c1c", "stroke-width": 1.6 });
      ctx.shape(serLayer, "text", { x: 176, y: 222, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--fr-c-red)" }, `S_${terms} = ${sReal.toLocaleString()}`);
      ctx.shape(serLayer, "text", { x: 176, y: 264, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `|${p}^n|_∞ → +∞ (Diverges!)`);

      // Right Card: p-adic convergence
      ctx.shape(serLayer, "rect", { x: 336, y: 84, width: 256, height: 248, rx: 18, fill: "var(--fr-svg-card)", stroke: "#0f6e56", "stroke-width": 1.8 });
      ctx.shape(serLayer, "text", { x: 464, y: 114, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: "var(--fr-c-green)" }, `In ℚ_${p} (p-adic Distance)`);
      const errBar = clamp(180 / Math.pow(p, terms - 1), 6, 180);
      ctx.shape(serLayer, "rect", { x: 364, y: 146, width: errBar, height: 42, rx: 8, fill: "#a7f3d0", stroke: "#047857", "stroke-width": 1.6 });
      ctx.shape(serLayer, "text", { x: 464, y: 222, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "var(--fr-c-green)" }, `|S_${terms} − (−1/${p - 1})|_${p} = 1/${diffMod}`);
      ctx.shape(serLayer, "text", { x: 464, y: 264, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `|${p}^n|_${p} = ${p}^(−n) → 0 (Converges!)`);

      ctx.shape(serLayer, "text", { x: 320, y: 356, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--accent)" }, `Check: ${sReal} × (${p} − 1) + 1 = ${sReal * (p - 1) + 1} = ${p}^${terms} ≡ 0 (mod ${p}^${terms})!`);

      ctx.status(`In ℚ_${p}, 1 + ${p} + ${p}² + … converges cleanly to −1/${p - 1}!`, "good");
      addReadout(ctx, [
        ["Prime p", String(p)],
        ["Real Sum S_n", String(sReal), "var(--fr-c-red)"],
        [`ℚ_${p} Error`, `1 / ${diffMod}`, "var(--fr-c-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("p = 2 (…111₂ = −1)", () => { p = 2; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("p = 3 (…111₃ = −½)", () => { p = 3; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("p = 5", () => { p = 5; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− Term", () => { terms = clamp(terms - 1, 2, 7); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Add p^n Term", () => { terms = clamp(terms + 1, 2, 7); ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  S.registerUnit("fractions", "u5-approximation-ergodic", [
    {
      id: "stern-brocot-tree",
      tier: "ms",
      icon: "🌳",
      title: "Stern-Brocot Binary Tree",
      prompt: "Tap Left (L) and Right (R) turns to navigate to any positive rational number in the tree!",
      speech: {
        en: "Take Left and Right mediant turns from 1/1 to locate every positive fraction exactly once!",
        fr: "Prends à gauche ou à droite depuis 1/1 pour atteindre chaque rationnel positif !",
        zh: "从一分之一出发选择左转或右转，在施特恩-布罗科二叉树里精确定位任何正有理数！",
        yue: "由一分之一出發揀左轉或者右轉，喺施特恩-布羅科二叉樹入面精準搵到任何正有理數！",
      },
      biggerIdea: {
        summary: "Starting with 0/1 and 1/0, repeatedly taking mediants builds an infinite binary tree containing every positive rational number in lowest terms, with L/R run lengths giving its continued fraction!",
        formula: "Node = (L_p + R_p) / (L_q + R_q)",
        note: "Compare the L/R path string with the continued fraction of the target.",
      },
      mount: (ctx) => mountSternBrocotTree(wrapCtx(ctx)),
    },
    {
      id: "diophantine-hurwitz",
      tier: "ms",
      icon: "📐",
      title: "Diophantine & Hurwitz Bound",
      prompt: "Drag denominator limit Q to watch how tightly rationals hug φ, √2, and π!",
      speech: {
        en: "Slide Q to see why the golden ratio is the hardest irrational number to approximate with fractions!",
        fr: "Fais glisser Q pour découvrir pourquoi le nombre d'or résiste aux fractions !",
        zh: "拖动分母上限 Q，看看为什么黄金分割数是最难用分数逼近的无理数！",
        yue: "拖動分母上限 Q，睇下點解黃金分割數係最難用分數逼近嘅無理數！",
      },
      biggerIdea: {
        summary: "Hurwitz's Theorem proves that every irrational α has infinitely many rational approximations satisfying |α − p/q| < 1/(√5 q²). The constant √5 is sharp because of the Golden Ratio φ = [1; 1, 1, …]!",
        formula: "|α − p/q| < 1 / (√5 · q²)",
        note: "Switch between φ − 1, √2 − 1, and π − 3 to compare green dots above the dashed bound.",
      },
      mount: (ctx) => mountDiophantineHurwitz(wrapCtx(ctx)),
    },
    {
      id: "golden-ratio-staircase",
      tier: "ms",
      icon: "🐚",
      title: "Continued Fractions & Golden Ratio φ",
      prompt: "Peel square after square! Watch 1, 2, 3/2, 5/3, 8/5… zigzag closer to the golden ratio φ!",
      speech: {
        en: "Peel off squares step by step and watch Fibonacci ratios zigzag toward the golden ratio!",
        fr: "Détache carré après carré et observe les rapports de Fibonacci converger en zigzag vers φ !",
        zh: "一步步切出正方形，看看斐波那契比值怎样在黄金比例 φ 上下摆动并越来越逼近！",
        yue: "一步步切出正方形，睇下費波那契比值點樣喺黃金比例 φ 上下擺動越嚟越逼近！",
      },
      biggerIdea: {
        summary: "Every time you peel a square from a golden rectangle, the leftover strip has the exact same proportions! Its continued fraction [1; 1, 1, …] produces Fibonacci ratios Fₙ₊₁/Fₙ that alternate above and below φ ≈ 1.618034.",
        formula: "φ = [1; 1, 1, …] = (1 + √5)/2 ≈ 1.618034   ·   √2 = [1; 2, 2, …]",
        note: "Switch to Compare φ vs √2 to see why √2 = [1; 2, 2, …] converges faster than φ!",
      },
      mount: (ctx) => mountGoldenRatioStaircase(wrapCtx(ctx)),
    },
    {
      id: "lebesgue-measure-q",
      tier: "ms",
      icon: "🧵",
      title: "Lebesgue Measure Zero of ℚ",
      prompt: "Drag ε to cover every rational rₙ with an interval of width ε/2ⁿ — total length stays ≤ ε!",
      speech: {
        en: "Shrink epsilon and watch infinitely many rational numbers hide inside intervals of arbitrarily tiny total length!",
        fr: "Réduis epsilon pour enfermer tous les rationnels dans des intervalles de longueur totale minuscule !",
        zh: "把总预算缩短，看无限多个有理数怎样被放进总长度趋近于零的区间里！",
        yue: "將總預算縮細，睇下無限多個有理數點樣被放進總長度趨近於零嘅區間入面！",
      },
      biggerIdea: {
        summary: "Because ℚ ∩ [0,1] is countable, we can list it r₁, r₂, … and wrap rₙ in an interval of width ε/2ⁿ. The total length is at most ∑ ε/2ⁿ = ε for EVERY ε > 0, proving Lebesgue measure m(ℚ) = 0!",
        formula: "m(ℚ ∩ [0, 1]) ≤ ∑_{n=1}^∞ ε / 2ⁿ = ε  ⇒  m(ℚ) = 0",
        note: "Dense does NOT mean large: ℚ has 0% of the length of [0, 1]!",
      },
      mount: (ctx) => mountLebesgueMeasureQ(wrapCtx(ctx)),
    },
    {
      id: "gauss-kuzmin-map",
      tier: "ms",
      icon: "🔄",
      title: "Gauss Continued-Fraction Map",
      prompt: "Drag x₀ ∈ (0, 1) and iterate T(x) = {1/x} to peel continued-fraction digits in real time!",
      speech: {
        en: "Drag x naught along the unit interval and watch the Gauss map peel continued fraction digits!",
        fr: "Fais glisser x₀ et observe l'application de Gauss extraire les quotients de la fraction continue !",
        zh: "拖动初始点，用高斯映射的蛛网图一步步迭代出连分数的全部系数！",
        yue: "拖動起點，用高斯映射嘅蛛網圖一步步迭代出連分數嘅全部係數！",
      },
      biggerIdea: {
        summary: "The Gauss map T(x) = 1/x − ⌊1/x⌋ shifts the continued fraction [0; a₁, a₂, a₃, …] → [0; a₂, a₃, …]. Its invariant density 1/(ln 2 · (1 + x)) predicts digit 1 appears 41.5% of the time!",
        formula: "T(x) = {1/x},   ρ(x) = 1 / (ln 2 · (1 + x))",
        note: "Unlike decimal digits (10% each), continued-fraction digits strongly favor small integers!",
      },
      mount: (ctx) => mountGaussMap(wrapCtx(ctx)),
    },
    {
      id: "roth-diophantine-exponent",
      tier: "ms",
      icon: "📊",
      title: "Roth Exponent μ(α) Gauge",
      prompt: "Compare log-error slopes for ℚ (μ=1), algebraic √2 (μ=2, Roth), and Liouville numbers (μ=∞)!",
      speech: {
        en: "Compare how fast rational approximations converge for rationals, algebraic numbers, and Liouville numbers!",
        fr: "Compare les exposants d'irrationalité des rationnels, des algébriques et des nombres de Liouville !",
        zh: "对比有理数、代数无理数和刘维尔数的逼近斜率，直观认识罗斯定理的二阶极限！",
        yue: "對比有理數、代數無理數同劉維爾數嘅逼近斜率，直觀認識羅斯定理嘅二階極限！",
      },
      biggerIdea: {
        summary: "Klaus Roth won the 1958 Fields Medal for proving that every irrational algebraic number α has irrationality measure μ(α) = 2: |α − p/q| < q^{-(2+ε)} has only finitely many solutions!",
        formula: "μ(ℚ) = 1,   μ(Algebraic Irrational) = 2,   μ(Liouville) = ∞",
        note: "Breaking μ = 2 immediately certifies a number as transcendental!",
      },
      mount: (ctx) => mountRothExponent(wrapCtx(ctx)),
    },
    {
      id: "modular-sl2z-tessellation",
      tier: "ms",
      icon: "🕸️",
      title: "Modular SL₂(ℤ) Tessellation",
      prompt: "Drag hyperbolic triangle vertices inside the Poincaré disk to explore Farey modular geodesics!",
      speech: {
        en: "Drag ideal Farey vertices in the Poincaré disk to trace hyperbolic triangles of the modular group!",
        fr: "Déplace les sommets dans le disque de Poincaré pour explorer la tessellation modulaire de Farey !",
        zh: "在庞加莱圆盘里拖动双曲三角形顶点，探索法里分数与模群的对称镶嵌！",
        yue: "喺龐加萊圓盤入面拖動雙曲三角形頂點，探索法里分數同模群嘅對稱鑲嵌！",
      },
      biggerIdea: {
        summary: "Connecting every Farey neighbor pair a/b and c/d (|ad − bc| = 1) by a hyperbolic geodesic tiles the hyperbolic plane into congruent ideal triangles acted on by SL₂(ℤ)!",
        formula: "γ(z) = (az + b) / (cz + d),   ad − bc = 1",
        note: "Each ideal triangle in the Farey tessellation has constant hyperbolic area π!",
      },
      mount: (ctx) => mountModularTessellation(wrapCtx(ctx)),
    },
    {
      id: "padic-rational-series",
      tier: "ms",
      icon: "💠",
      title: "Geometric Series in ℝ vs ℚ_p",
      prompt: "Add powers of p! Watch 1 + p + p² + … blow up to ∞ in ℝ yet converge to 1/(1−p) in ℚ_p!",
      speech: {
        en: "Add powers of prime p and watch the sum diverge in real numbers while converging cleanly in p-adic numbers!",
        fr: "Additionne les puissances de p : la série explose dans ℝ mais converge vers 1/(1−p) dans ℚ_p !",
        zh: "把素数幂相加，看同一个几何级数在实数里发散到无穷大，却在 p 进数里精准收敛！",
        yue: "將質數次方加埋，睇同一個幾何級數喺實數發散到無窮大，但喺 p 進數竟然精準收斂！",
      },
      biggerIdea: {
        summary: "In ℚ_p, |pⁿ|_p = p^{-n} → 0! So geometric series ∑ pⁿ converges to 1/(1−p) = −1/(p−1). For p=2, 1 + 2 + 4 + 8 + … = −1 in ℤ₂ (two's complement arithmetic in computer hardware!).",
        formula: "∑_{n=0}^∞ pⁿ = 1 / (1 − p)   in  ℤ_p",
        note: "Notice that S_n − (−1/(p−1)) is divisible by pⁿ!",
      },
      mount: (ctx) => mountPAdicSeries(wrapCtx(ctx)),
    },
  ]);
})();
