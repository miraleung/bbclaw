/* Unit 4 · Polynomial & Synthetic Division (HS, 9 chapters) */
(() => {
  const S = window.StemStudio;
  const H = window.LongDivShared;
  const G = window.StemEngines?.graph;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, panelBox, makeClickable, gcd } = H;

  // 4.1 Original Ch.5: Polynomial Long Division — preserved
  function mountPolynomialLongDivision(ctx) {
    const cases = [
      { label: "(x³−2x²−5x+6)÷(x−3)", a: [1, -2, -5, 6], c: 3 },
      { label: "(2x³+3x²−8x+3)÷(x−1)", a: [2, 3, -8, 3], c: 1 },
      { label: "(x³−1)÷(x−1)", a: [1, 0, 0, -1], c: 1 },
      { label: "(x³+2x²−x+5)÷(x+2)", a: [1, 2, -1, 5], c: -2 },
    ];
    let caseIdx = 0;
    let step = 0;

    const svg = ctx.svg("Polynomial long division tableau and curve check", "0 0 640 400");
    ctx.stage.append(svg);
    const leftLayer = ctx.shape(svg, "g", {});
    const plotLayer = ctx.shape(svg, "g", {});

    function fmtTerm(coef, pow, first = false) {
      if (coef === 0) return "";
      const abs = Math.abs(coef);
      const sign = coef < 0 ? (first ? "−" : " − ") : first ? "" : " + ";
      const mag = pow === 0 ? String(abs) : abs === 1 ? "" : String(abs);
      const xPart = pow === 0 ? "" : pow === 1 ? "x" : `x^${pow}`;
      return `${sign}${mag}${xPart}`;
    }

    function fmtPoly(coefs) {
      let s = "";
      for (let i = 0; i < coefs.length; i++) {
        const pow = coefs.length - 1 - i;
        s += fmtTerm(coefs[i], pow, s === "");
      }
      return s || "0";
    }

    function solveCase(item) {
      const [a3, a2, a1, a0] = item.a;
      const c = item.c;
      const q2 = a3;
      const r2 = a2 + q2 * c;
      const q1 = r2;
      const r1 = a1 + q1 * c;
      const q0 = r1;
      const rem = a0 + q0 * c;
      return {
        q: [q2, q1, q0],
        rem,
        steps: [
          { prod: [q2, -q2 * c, 0, 0], rem: [0, r2, a1, a0] },
          { prod: [0, q1, -q1 * c, 0], rem: [0, 0, r1, a0] },
          { prod: [0, 0, q0, -q0 * c], rem: [0, 0, 0, rem] },
        ],
      };
    }

    function render() {
      leftLayer.replaceChildren();
      plotLayer.replaceChildren();

      const item = cases[caseIdx];
      const sol = solveCase(item);
      const divStr = item.c >= 0 ? `x − ${item.c}` : `x + ${-item.c}`;

      ctx.shape(leftLayer, "rect", { x: 34, y: 34, width: 356, height: 328, rx: 20, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });

      const cols = [152, 212, 272, 332];
      for (let i = 0; i < Math.min(step, 3); i++) {
        const pow = 2 - i;
        ctx.shape(leftLayer, "text", { x: cols[i + 1], y: 66, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "var(--accent)" }, fmtTerm(sol.q[i], pow, i === 0));
      }

      ctx.shape(leftLayer, "text", { x: 108, y: 104, "text-anchor": "end", "font-size": 16, "font-weight": 800, fill: "var(--cat-numbers)" }, divStr);
      ctx.shape(leftLayer, "path", { d: "M116 112 Q122 94 118 76 H372", fill: "none", stroke: "var(--ink)", "stroke-width": 2.4 });

      item.a.forEach((coef, idx) => {
        const pow = 3 - idx;
        ctx.shape(leftLayer, "text", { x: cols[idx], y: 104, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, fmtTerm(coef, pow, idx === 0) || "+ 0");
      });

      let ry = 136;
      for (let k = 0; k < Math.min(step, 3); k++) {
        const st = sol.steps[k];
        for (let c = k; c <= k + 1; c++) {
          const pow = 3 - c;
          ctx.shape(leftLayer, "text", { x: cols[c], y: ry, "text-anchor": "middle", "font-size": 14.5, "font-weight": 700, fill: "var(--violet)" },
            (c === k ? "−(" : "") + (fmtTerm(st.prod[c], pow, c === k) || "0") + (c === k + 1 ? ")" : ""));
        }
        ctx.shape(leftLayer, "line", { x1: cols[k] - 26, y1: ry + 8, x2: cols[Math.min(3, k + 2)] + 24, y2: ry + 8, stroke: "var(--ink)", "stroke-width": 1.6 });
        ry += 30;
        const startC = k + 1;
        const endC = Math.min(3, k + 2);
        for (let c = startC; c <= endC; c++) {
          const pow = 3 - c;
          ctx.shape(leftLayer, "text", { x: cols[c], y: ry, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--cat-words-ink)" }, fmtTerm(st.rem[c], pow, c === startC) || "0");
        }
        ry += 34;
      }

      const px0 = 404, py0 = 34, pw = 200, ph = 328;
      ctx.shape(plotLayer, "rect", { x: px0, y: py0, width: pw, height: ph, rx: 20, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });
      const gx = px0 + pw / 2;
      const gy = py0 + ph / 2 + 12;
      ctx.shape(plotLayer, "line", { x1: px0 + 18, y1: gy, x2: px0 + pw - 18, y2: gy, stroke: "var(--line)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "line", { x1: gx, y1: py0 + 46, x2: gx, y2: py0 + ph - 24, stroke: "var(--line)", "stroke-width": 1.5 });
      ctx.shape(plotLayer, "text", { x: gx, y: py0 + 28, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, `P(${item.c}) = ${sol.rem}`);

      const evalP = (x) => ((item.a[0] * x + item.a[1]) * x + item.a[2]) * x + item.a[3];
      let dPath = "";
      for (let i = 0; i <= 40; i++) {
        const x = -3.6 + (i / 40) * 7.2;
        const y = evalP(x);
        const sx = gx + x * 22;
        const sy = clamp(gy - y * 6, py0 + 48, py0 + ph - 26);
        dPath += (i === 0 ? "M" : "L") + `${sx.toFixed(1)} ${sy.toFixed(1)} `;
      }
      ctx.shape(plotLayer, "path", { d: dPath, fill: "none", stroke: "#0284c7", "stroke-width": 2.6 });

      const rxDot = gx + item.c * 22;
      const ryDot = clamp(gy - sol.rem * 6, py0 + 48, py0 + ph - 26);
      ctx.shape(plotLayer, "circle", { cx: rxDot, cy: ryDot, r: 7, fill: sol.rem === 0 ? "#10b981" : "#d97706", stroke: "#ffffff", "stroke-width": 2 });

      const done = step >= 3;
      ctx.status(done ? `🌟 Q(x) = ${fmtPoly(sol.q)} · R = ${sol.rem}` : `Step ${step + 1}/3: Match top power, × (${divStr}), subtract!`, done ? "good" : "");
      addReadout(ctx, [
        ["Divisor", divStr],
        ["Quotient Q(x)", step >= 3 ? fmtPoly(sol.q) : "Stepping…", "var(--ld-mint-ink)"],
        ["Remainder R", step >= 3 ? String(sol.rem) : `P(${item.c}) = ${sol.rem}`, sol.rem === 0 ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, cases.map((c, idx) => ctx.btn(`Case ${idx + 1}`, () => { caseIdx = idx; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("Next Power Step →", () => { step = Math.min(3, step + 1); if (step === 3) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Solve All", () => { step = 3; ctx.sfx.win(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("↺ Reset", () => { step = 0; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 4.2 Original Ch.6: Synthetic Division & Roots (`dragChapter`) — preserved
  function mountSyntheticFactorTheorem(ctx) {
    const polys = [
      { label: "(x+2)(x−1)(x−3)", a: [1, -2, -5, 6], roots: [-2, 1, 3] },
      { label: "x³ − 4x", a: [1, 0, -4, 0], roots: [-2, 0, 2] },
      { label: "(x−1)(x−2)(x−3)", a: [1, -6, 11, -6], roots: [1, 2, 3] },
      { label: "x³ + x² − 6x", a: [1, 1, -6, 0], roots: [-3, 0, 2] },
    ];
    let pIdx = 0;
    let r = 1.6;
    let celebratedRoot = null;

    const svg = ctx.svg("Synthetic division root probe", "0 0 640 400");
    ctx.stage.append(svg);

    const graphLayer = ctx.shape(svg, "g", {});
    const synthLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 56, gx1 = 376, gy0 = 42, gy1 = 358;
    const ox = (gx0 + gx1) / 2;
    const oy = 216;
    const sxScale = 36;

    const rHandle = ctx.handle(handleLayer, ox + r * sxScale, oy, {
      color: "#d97706",
      r: 14,
      hitR: 24,
      label: "r",
      pulse: true,
      attrs: { "aria-label": "Drag root probe r along x axis" },
      onDrag: {
        onMove: (px) => {
          let nextR = clamp((px - ox) / sxScale, -4, 4);
          const roots = polys[pIdx].roots;
          for (const rt of roots) {
            if (Math.abs(nextR - rt) < 0.14) {
              nextR = rt;
              break;
            }
          }
          r = Math.round(nextR * 20) / 20;
          render();
        },
      },
    });

    function evalPoly(a, x) {
      return ((a[0] * x + a[1]) * x + a[2]) * x + a[3];
    }

    function synthetic(a, rv) {
      const b0 = a[0];
      const m1 = b0 * rv;
      const b1 = a[1] + m1;
      const m2 = b1 * rv;
      const b2 = a[2] + m2;
      const m3 = b2 * rv;
      const rem = a[3] + m3;
      return { b: [b0, b1, b2], m: [0, m1, m2, m3], rem };
    }

    function render() {
      graphLayer.replaceChildren();
      synthLayer.replaceChildren();

      const poly = polys[pIdx];
      const syn = synthetic(poly.a, r);
      const isRoot = Math.abs(syn.rem) < 0.08;

      if (isRoot) {
        const near = poly.roots.find((rt) => Math.abs(rt - r) < 0.1);
        if (celebratedRoot !== near) {
          celebratedRoot = near ?? r;
          ctx.sfx.win();
        }
      } else {
        celebratedRoot = null;
      }

      ctx.shape(graphLayer, "rect", { x: 34, y: 34, width: 358, height: 332, rx: 20, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(graphLayer, "line", { x1: gx0, y1: oy, x2: gx1, y2: oy, stroke: "var(--muted)", "stroke-width": 1.8 });
      ctx.shape(graphLayer, "line", { x1: ox, y1: gy0 + 16, x2: ox, y2: gy1 - 12, stroke: "var(--muted)", "stroke-width": 1.4 });

      for (let t = -4; t <= 4; t++) {
        const tx = ox + t * sxScale;
        ctx.shape(graphLayer, "line", { x1: tx, y1: oy - 4, x2: tx, y2: oy + 4, stroke: "var(--muted)", "stroke-width": 1.4 });
        if (t !== 0) ctx.shape(graphLayer, "text", { x: tx, y: oy + 18, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--muted)" }, String(t));
      }

      let pathD = "";
      for (let i = 0; i <= 80; i++) {
        const x = -4 + (i / 80) * 8;
        const y = evalPoly(poly.a, x);
        const px = ox + x * sxScale;
        const py = clamp(oy - y * 10, gy0 + 14, gy1 - 14);
        pathD += (i === 0 ? "M" : "L") + `${px.toFixed(1)} ${py.toFixed(1)} `;
      }
      ctx.shape(graphLayer, "path", { d: pathD, fill: "none", stroke: "#0284c7", "stroke-width": 3 });

      poly.roots.forEach((rt) => {
        ctx.shape(graphLayer, "circle", { cx: ox + rt * sxScale, cy: oy, r: 5, fill: "#10b981", opacity: 0.75 });
      });

      const hx = ox + r * sxScale;
      const pyVal = clamp(oy - syn.rem * 10, gy0 + 14, gy1 - 14);
      ctx.shape(graphLayer, "line", { x1: hx, y1: oy, x2: hx, y2: pyVal, stroke: isRoot ? "#10b981" : "#d97706", "stroke-width": 3, "stroke-dasharray": "4 3" });
      ctx.shape(graphLayer, "circle", { cx: hx, cy: pyVal, r: 7, fill: isRoot ? "#10b981" : "#ef4444", stroke: "#ffffff", "stroke-width": 2 });
      moveHandle(rHandle, hx, oy, isRoot ? "#10b981" : "#d97706");

      ctx.shape(synthLayer, "rect", { x: 404, y: 34, width: 202, height: 332, rx: 20, fill: "var(--surface-low)", stroke: isRoot ? "#10b981" : "var(--line)", "stroke-width": isRoot ? 2.4 : 1.6 });
      ctx.shape(synthLayer, "text", { x: 505, y: 58, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, "Synthetic Division");

      ctx.shape(synthLayer, "text", { x: 432, y: 92, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--cat-words-ink)" }, r.toFixed(2));
      ctx.shape(synthLayer, "path", { d: "M452 72 V136 H592", fill: "none", stroke: "var(--ink)", "stroke-width": 2 });
      const sxCols = [472, 510, 548, 586];
      poly.a.forEach((coef, i) => {
        ctx.shape(synthLayer, "text", { x: sxCols[i], y: 92, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--ink)" }, String(coef));
        if (i > 0) ctx.shape(synthLayer, "text", { x: sxCols[i], y: 124, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--violet)" }, syn.m[i].toFixed(1));
        const botVal = i < 3 ? syn.b[i] : syn.rem;
        ctx.shape(synthLayer, "text", { x: sxCols[i], y: 158, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: i === 3 ? (isRoot ? "var(--ld-mint-ink)" : "var(--ld-red-ink)") : "var(--ld-blue-ink)" }, botVal.toFixed(1));
      });

      const barMaxH = 128;
      const barH = clamp((Math.abs(syn.rem) / 18) * barMaxH, 2, barMaxH);
      ctx.shape(synthLayer, "text", { x: 505, y: 194, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, `|P(r)| = ${Math.abs(syn.rem).toFixed(2)}`);
      ctx.shape(synthLayer, "rect", { x: 472, y: 206, width: 66, height: barMaxH, rx: 12, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 1.5 });
      ctx.shape(synthLayer, "rect", { x: 478, y: 206 + (barMaxH - barH), width: 54, height: barH, rx: 9, fill: isRoot ? "#10b981" : "#f59e0b" });
      ctx.shape(synthLayer, "text", { x: 505, y: 354, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: isRoot ? "var(--ld-mint-ink)" : "var(--muted)" }, isRoot ? `✓ (x − ${r.toFixed(1)}) divides!` : "Drag r until |P(r)| = 0");

      ctx.status(isRoot ? `🌟 Factor found! P(${r.toFixed(1)}) = 0` : `At r = ${r.toFixed(2)}, P(r) = ${syn.rem.toFixed(2)}. Slide r onto a green dot!`, isRoot ? "good" : "");
      addReadout(ctx, [
        ["Polynomial", poly.label],
        ["Probe r", r.toFixed(2), "var(--ld-amber-ink)"],
        ["Remainder P(r)", syn.rem.toFixed(2), isRoot ? "var(--ld-mint-ink)" : "var(--ld-red-ink)"],
      ]);
    }

    ctrlRow(ctx, polys.map((p, idx) => ctx.btn(`P${idx + 1}`, () => { pIdx = idx; r = 0.6; celebratedRoot = null; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("r − 0.5", () => { r = clamp(Math.round((r - 0.5) * 20) / 20, -4, 4); ctx.sfx.pop(); render(); }),
      ctx.btn("r + 0.5", () => { r = clamp(Math.round((r + 0.5) * 20) / 20, -4, 4); ctx.sfx.pop(); render(); }),
      ctx.btn("Snap Root", () => {
        const roots = polys[pIdx].roots;
        let best = roots[0];
        for (const rt of roots) if (Math.abs(rt - r) < Math.abs(best - r)) best = rt;
        r = best;
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 4.3 Missing-Term Placeholders (x⁴ − a⁴) ÷ (x − a)
  function mountMissingTermPlaceholders(ctx) {
    let a = 2;
    let useZeroCols = true;
    let step = 0; // 0..4

    const svg = ctx.svg("Missing degree zero placeholder polynomial division", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const c = a;
      const constTerm = -Math.pow(a, 4);
      const dividend = [1, 0, 0, 0, constTerm];
      const q = [1, a, a * a, a * a * a];

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 56, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `(x⁴ − ${Math.pow(a, 4)}) ÷ (x − ${a})`);

      const cols = [150, 232, 314, 396, 478];
      const labels = ["x⁴", "x³", "x²", "x", "1"];
      cols.forEach((cx, i) => {
        const isZero = i > 0 && i < 4;
        ctx.shape(layer, "rect", {
          x: cx - 34,
          y: 74,
          width: 68,
          height: 214,
          rx: 12,
          fill: isZero ? (useZeroCols ? "var(--ld-amber)" : "var(--ld-coral)") : "var(--surface)",
          stroke: isZero ? (useZeroCols ? "#d97706" : "#dc2626") : "var(--line)",
          "stroke-width": 1.6,
        });
        ctx.shape(layer, "text", { x: cx, y: 96, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--muted)" }, labels[i]);
        ctx.shape(layer, "text", { x: cx, y: 126, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: isZero && !useZeroCols ? "var(--ld-red-ink)" : "var(--ink)" },
          isZero ? (useZeroCols ? "0" : "skip!") : String(dividend[i]));
        if (i < step && i < 4) {
          ctx.shape(layer, "text", { x: cx, y: 174, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--ld-mint-ink)" }, `+${q[i]}`);
          ctx.shape(layer, "text", { x: cx + 40, y: 218, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ld-blue-ink)" }, `×${c}=${q[i] * c}`);
        }
      });

      const qText = `x³ + ${a}x² + ${a * a}x + ${a * a * a}`;
      ctx.shape(layer, "text", { x: 320, y: 328, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: useZeroCols ? "var(--ld-mint-ink)" : "var(--ld-red-ink)" },
        useZeroCols ? (step >= 4 ? `🌟 Q(x) = ${qText}, Remainder = 0` : `0x³, 0x², 0x placeholders keep powers aligned!`) : `⚠ Skipping 0x³ collides x⁴ directly with −${Math.pow(a, 4)}!`);

      ctx.status(useZeroCols ? `Step ${step}/4 · Zero columns catch every hidden term!` : `⚠ Missing 0-columns break degree alignment!`, useZeroCols ? (step >= 4 ? "good" : "") : "warn");
      addReadout(ctx, [
        ["Dividend", `x⁴ − ${Math.pow(a, 4)}`],
        ["Divisor", `x − ${a}`],
        ["Quotient", step >= 4 && useZeroCols ? qText : "Stepping…", "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("a = 1", () => { a = 1; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("a = 2", () => { a = 2; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("a = 3", () => { a = 3; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
      ctx.btn("Toggle 0-Cols", () => { useZeroCols = !useZeroCols; if (!useZeroCols) ctx.sfx.boing(); else ctx.sfx.pop(); render(); }, { className: "ld-btn-violet" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Step Term →", () => { step = Math.min(4, step + 1); if (step === 4) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Solve All", () => { useZeroCols = true; step = 4; ctx.sfx.win(); render(); }, { className: "ld-btn-mint" }),
    ]);

    render();
  }

  // 4.4 Dividing by Quadratics (Linear Remainder Rx + S)
  function mountQuadraticDivisorPoly(ctx) {
    const cases = [
      { P: [1, 2, -1, 5], D: [1, 0, 1], label: "(x³+2x²−x+5) ÷ (x²+1)" },
      { P: [2, -3, 4, -7], D: [1, -1, 2], label: "(2x³−3x²+4x−7) ÷ (x²−x+2)" },
      { P: [1, 0, -5, 2], D: [1, 1, -2], label: "(x³−5x+2) ÷ (x²+x−2)" },
    ];
    let cIdx = 0;
    let step = 0;

    const svg = ctx.svg("Polynomial division by quadratic divisor", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function divideByQuad(P, D) {
      // P = [a3, a2, a1, a0], D = [1, p, q]
      const [, p, q] = D;
      const q1 = P[0];
      const r2 = P[1] - q1 * p;
      const r1 = P[2] - q1 * q;
      const r0 = P[3];
      const q0 = r2;
      const rem1 = r1 - q0 * p;
      const rem0 = r0 - q0 * q;
      return { q1, q0, mid: [r2, r1, r0], rem: [rem1, rem0] };
    }

    function render() {
      layer.replaceChildren();
      const cs = cases[cIdx];
      const sol = divideByQuad(cs.P, cs.D);

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 56, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, cs.label);

      const box = (x, y, w, h, title, body, active, tone = "var(--ld-sky)") => {
        ctx.shape(layer, "rect", { x, y, width: w, height: h, rx: 14, fill: active ? tone : "var(--surface)", stroke: active ? "#0f6e56" : "var(--line)", "stroke-width": active ? 2.2 : 1.4 });
        ctx.shape(layer, "text", { x: x + 16, y: y + 24, "font-size": 12.5, "font-weight": 800, fill: "var(--muted)" }, title);
        ctx.shape(layer, "text", { x: x + 16, y: y + 48, "font-size": 16, "font-weight": 900, fill: "var(--ink)" }, body);
      };

      const q1Str = `${sol.q1}x`;
      const q0Str = sol.q0 >= 0 ? `+ ${sol.q0}` : `− ${-sol.q0}`;
      const rStr = `${sol.rem[0]}x ${sol.rem[1] >= 0 ? "+" : "−"} ${Math.abs(sol.rem[1])}`;

      box(52, 80, 536, 66, "Step 1: Match leading x³ ÷ x²", step >= 1 ? `Quotient term: ${q1Str}   →   Remainder: ${sol.mid[0]}x² + ${sol.mid[1]}x + ${sol.mid[2]}` : "Tap Step → to peel off x³", step >= 1, "var(--ld-sky)");
      box(52, 162, 536, 66, "Step 2: Match remaining x² ÷ x²", step >= 2 ? `Quotient term: ${q0Str}   →   Remainder R(x) = ${rStr}` : "Waiting for Step 2…", step >= 2, "var(--ld-mint)");
      box(52, 244, 536, 98, "Degree Stop Rule: deg R < deg D = 2", step >= 2 ? `Stop! Linear R(x) = ${rStr} has degree ≤ 1 < 2.` : "Continue until degree drops below 2.", step >= 2, "var(--ld-amber)");

      ctx.status(step >= 2 ? `🌟 Q(x) = ${q1Str} ${q0Str} · R(x) = ${rStr}` : `Quadratic divisor leaves a degree-1 remainder Rx + S`, step >= 2 ? "good" : "");
      addReadout(ctx, [
        ["Quotient Q(x)", step >= 2 ? `${q1Str} ${q0Str}` : "Stepping…", "var(--ld-mint-ink)"],
        ["Remainder R(x)", step >= 2 ? rStr : "…", "var(--ld-amber-ink)"],
        ["deg R < deg D", "≤ 1 < 2"],
      ]);
    }

    ctrlRow(ctx, cases.map((c, i) => ctx.btn(`Ex ${i + 1}`, () => { cIdx = i; step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("Step →", () => { step = Math.min(2, step + 1); if (step === 2) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("↺ Reset", () => { step = 0; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 4.5 Slant & Oblique Asymptotes (GraphWorkbench!)
  function mountSlantAsymptoteFinder(ctx) {
    const presets = [
      { id: "p1", label: "(x²+1)/(x−1)", qSlope: 1, qInt: 1, rem: 2, pole: 1 },
      { id: "p2", label: "(x²−2x+4)/(x+1)", qSlope: 1, qInt: -3, rem: 7, pole: -1 },
      { id: "p3", label: "(0.5x²+2)/x", qSlope: 0.5, qInt: 0, rem: 2, pole: 0 },
    ];
    let pIdx = 0;

    if (!G) {
      ctx.status("Graph engine unavailable", "warn");
      return;
    }

    const wb = G.create(ctx, {
      ariaLabel: "Slant asymptote explorer",
      domain: [-6, 6],
      range: [-8, 8],
      axesOpts: { xLabel: "x", yLabel: "y" },
      handles: [
        {
          id: "probe",
          x: 3.5,
          y: 5,
          lockY: true,
          color: "#d97706",
          label: "x",
          pulse: true,
          snapY: (x) => {
            const p = presets[pIdx];
            const denom = x - p.pole;
            return Math.abs(denom) < 0.15 ? 0 : p.qSlope * x + p.qInt + p.rem / denom;
          },
        },
      ],
      fns: [
        {
          color: "#0284c7",
          detectAsymptotes: true,
          fn: (x) => {
            const p = presets[pIdx];
            const d = x - p.pole;
            return Math.abs(d) < 0.08 ? NaN : p.qSlope * x + p.qInt + p.rem / d;
          },
        },
        {
          color: "#0f6e56",
          dash: "6 4",
          fn: (x) => presets[pIdx].qSlope * x + presets[pIdx].qInt,
        },
      ],
      onDraw: ({ ctx: c2, overlayLayer, map, state }) => {
        const p = presets[pIdx];
        const x = state.handles.probe.x;
        const d = x - p.pole;
        if (Math.abs(d) >= 0.18) {
          const yCurve = p.qSlope * x + p.qInt + p.rem / d;
          const yLine = p.qSlope * x + p.qInt;
          c2.shape(overlayLayer, "line", {
            x1: map.toSvgX(x),
            y1: map.toSvgY(yCurve),
            x2: map.toSvgX(x),
            y2: map.toSvgY(yLine),
            stroke: "#d97706",
            "stroke-width": 3,
          });
        }
      },
      onEval: (state) => {
        const p = presets[pIdx];
        const x = state.handles.probe.x;
        const d = x - p.pole;
        const gap = Math.abs(d) < 0.1 ? Infinity : Math.abs(p.rem / d);
        const qStr = `${p.qSlope === 1 ? "" : p.qSlope}x ${p.qInt >= 0 ? "+" : "−"} ${Math.abs(p.qInt)}`;
        return {
          status: gap < 0.45 ? `🌟 Gap |R/(x−a)| = ${gap.toFixed(2)} → hugs Q(x)!` : `Drag x outward to shrink gap |R/(x−a)| = ${Number.isFinite(gap) ? gap.toFixed(2) : "pole"}`,
          tone: gap < 0.45 ? "good" : "",
          readout: [
            ["Function", p.label],
            ["Slant Q(x)", qStr, "var(--ld-mint-ink)"],
            ["Gap |R/D|", Number.isFinite(gap) ? gap.toFixed(3) : "Asymptote", "var(--ld-amber-ink)"],
          ],
        };
      },
    });

    ctrlRow(ctx, presets.map((p, i) => ctx.btn(p.label, () => { pIdx = i; wb.render(); }, { className: "ld-btn-sky" })));
  }

  // 4.6 Rational Root Theorem p/q Sieve
  function mountRationalRootTester(ctx) {
    // 2x³ - 3x² - 8x - 3 -> roots: -1/2, -1, 3 (a_n=2, a_0=-3 -> candidates ±1, ±3, ±1/2, ±3/2)
    const poly = [2, -3, -8, -3];
    const candidates = [-3, -1.5, -1, -0.5, 0.5, 1, 1.5, 3];
    let tested = new Map();

    const svg = ctx.svg("Rational root theorem candidate sieve", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function evalP(x) {
      return ((poly[0] * x + poly[1]) * x + poly[2]) * x + poly[3];
    }

    function render() {
      layer.replaceChildren();
      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 56, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `P(x) = 2x³ − 3x² − 8x − 3   (p | 3, q | 2)`);
      ctx.shape(layer, "text", { x: 320, y: 78, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, "Tap any ±p/q candidate tile to test P(p/q) via synthetic division:");

      candidates.forEach((c, idx) => {
        const col = idx % 4;
        const row = Math.floor(idx / 4);
        const bx = 56 + col * 136;
        const by = 104 + row * 94;
        const hasVal = tested.has(c);
        const val = tested.get(c);
        const isRoot = hasVal && Math.abs(val) < 1e-6;
        const label = Number.isInteger(c) ? String(c) : `${c * 2}/2`;

        const g = ctx.shape(layer, "g", { class: "ld-clickable" });
        ctx.shape(g, "rect", {
          x: bx,
          y: by,
          width: 120,
          height: 76,
          rx: 14,
          fill: isRoot ? "var(--ld-mint)" : hasVal ? "var(--surface-low)" : "var(--surface)",
          stroke: isRoot ? "#0f6e56" : hasVal ? "var(--line)" : "#0284c7",
          "stroke-width": isRoot ? 2.6 : 1.8,
        });
        ctx.shape(g, "text", { x: bx + 60, y: by + 32, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: isRoot ? "var(--ld-mint-ink)" : "var(--ink)" }, label);
        ctx.shape(g, "text", { x: bx + 60, y: by + 56, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: isRoot ? "var(--ld-mint-ink)" : hasVal ? "var(--muted)" : "var(--ld-blue-ink)" },
          hasVal ? (isRoot ? "P = 0 ✓ ROOT" : `P = ${val}`) : "Tap to test");
        makeClickable(g, `Test rational root candidate ${label}`, () => {
          const v = evalP(c);
          tested.set(c, v);
          if (Math.abs(v) < 1e-6) ctx.sfx.win();
          else ctx.sfx.pop();
          render();
        });
      });

      const foundRoots = candidates.filter((c) => tested.has(c) && Math.abs(tested.get(c)) < 1e-6);
      ctx.shape(layer, "text", { x: 320, y: 334, "text-anchor": "middle", "font-size": 14.5, "font-weight": 800, fill: foundRoots.length === 3 ? "var(--ld-mint-ink)" : "var(--ink)" },
        foundRoots.length === 3 ? `🌟 All 3 roots found! 2x³−3x²−8x−3 = (2x+1)(x+1)(x−3)` : `Roots found: ${foundRoots.length} / 3`);

      ctx.status(foundRoots.length === 3 ? `🌟 Factored completely via p/q candidates!` : `Tap candidate tiles to test P(p/q) = 0`, foundRoots.length === 3 ? "good" : "");
      addReadout(ctx, [
        ["Factors a₀,aₙ", "±1,±3 over ±1,±2"],
        ["Found Roots", foundRoots.map((x) => (Number.isInteger(x) ? String(x) : `${x * 2}/2`)).join(", ") || "None yet", "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Test All ±p/q", () => { candidates.forEach((c) => tested.set(c, evalP(c))); ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("↺ Clear", () => { tested = new Map(); ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 4.7 Repeating-Decimal Cycle Order ord_d(10)
  function mountRepeatingPeriodOrder(ctx) {
    const moduli = [7, 11, 13, 17, 19];
    let d = 7;
    let k = 1;

    const svg = ctx.svg("Multiplicative order ord_d(10) repeating decimal period", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function ord10(mod) {
      let val = 10 % mod;
      for (let i = 1; i <= mod; i++) {
        if (val === 1) return i;
        val = (val * 10) % mod;
      }
      return mod - 1;
    }

    function render() {
      layer.replaceChildren();
      const period = ord10(d);
      k = clamp(k, 1, period);

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 56, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Powers of 10 modulo ${d}:  10^k ≡ ? (mod ${d})`);

      const cx = 206;
      const cy = 206;
      const R = 112;
      const pts = Array.from({ length: d }, (_, r) => {
        const ang = (r / d) * Math.PI * 2 - Math.PI / 2;
        return [cx + R * Math.cos(ang), cy + R * Math.sin(ang)];
      });

      const vals = [];
      let cur = 1;
      for (let i = 1; i <= k; i++) {
        cur = (cur * 10) % d;
        vals.push(cur);
      }

      let prev = pts[1];
      vals.forEach((v, idx) => {
        const nxt = pts[v];
        ctx.shape(layer, "line", { x1: prev[0], y1: prev[1], x2: nxt[0], y2: nxt[1], stroke: v === 1 ? "#10b981" : "#0284c7", "stroke-width": idx === vals.length - 1 ? 3.2 : 2 });
        prev = nxt;
      });

      pts.forEach(([px, py], r) => {
        const hit = vals.includes(r);
        const curV = vals[vals.length - 1] === r;
        ctx.shape(layer, "circle", { cx: px, cy: py, r: curV ? 13 : 10, fill: r === 1 && curV ? "#10b981" : hit ? "#38bdf8" : "var(--surface)", stroke: "var(--ink)", "stroke-width": curV ? 2.4 : 1.2 });
        ctx.shape(layer, "text", { x: px, y: py + 4, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: hit ? "#0f172a" : "var(--ink)" }, String(r));
      });

      // Right info panel
      ctx.shape(layer, "rect", { x: 356, y: 78, width: 236, height: 274, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(layer, "text", { x: 474, y: 106, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, `Cycle Trace (k = ${k})`);
      const show = Math.min(k, 8);
      for (let i = 0; i < show; i++) {
        ctx.shape(layer, "text", { x: 474, y: 136 + i * 24, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: vals[i] === 1 ? "var(--ld-mint-ink)" : "var(--ink)" }, `10^${i + 1} ≡ ${vals[i]} (mod ${d})`);
      }
      ctx.shape(layer, "text", { x: 474, y: 336, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--accent)" }, `ord_${d}(10) = ${period}`);

      const hit1 = vals[vals.length - 1] === 1;
      ctx.status(hit1 ? `🌟 10^${k} ≡ 1 (mod ${d})! Period of 1/${d} is ${period}.` : `Step k until 10^k wraps back to 1 (mod ${d})!`, hit1 ? "good" : "");
      addReadout(ctx, [
        ["Fraction", `1 / ${d}`],
        ["10^k mod d", `${vals[vals.length - 1]}`],
        ["Period", `${period} (divides ${d - 1})`, "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, moduli.map((m) => ctx.btn(`1/${m}`, () => { d = m; k = 1; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("Step k →", () => {
        const p = ord10(d);
        k = k < p ? k + 1 : 1;
        if (k === p) ctx.sfx.win();
        else ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.btn("Jump to Period", () => { k = ord10(d); ctx.sfx.win(); render(); }, { className: "ld-btn-mint" }),
    ]);

    render();
  }

  // 4.8 Horner's Nested Evaluation vs Naive Powers
  function mountHornerEvaluation(ctx) {
    const coeffs = [2, -3, 5, -4, 7]; // 2x^4 - 3x^3 + 5x^2 - 4x + 7
    let xVal = 2;

    const svg = ctx.svg("Horner synthetic nested evaluation", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 96;
    const trackX1 = 544;
    const trackY = 330;

    const xHandle = ctx.handle(handleLayer, trackX0, trackY, {
      color: "#0f6e56",
      r: 14,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag evaluation input x" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(-3 + ((px - trackX0) / (trackX1 - trackX0)) * 6), -3, 3);
          if (next !== xVal) { xVal = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Horner / Synthetic Nesting at x = ${xVal}:  (((2x−3)x+5)x−4)x+7`);

      let acc = coeffs[0];
      const chain = [acc];
      for (let i = 1; i < coeffs.length; i++) {
        acc = acc * xVal + coeffs[i];
        chain.push(acc);
      }

      const cols = [120, 220, 320, 420, 520];
      coeffs.forEach((c, i) => {
        const cx = cols[i];
        ctx.shape(layer, "rect", { x: cx - 38, y: 78, width: 76, height: 170, rx: 14, fill: "var(--surface)", stroke: i === 4 ? "#0f6e56" : "var(--line)", "stroke-width": i === 4 ? 2.4 : 1.4 });
        ctx.shape(layer, "text", { x: cx, y: 106, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, String(c));
        if (i > 0) {
          ctx.shape(layer, "text", { x: cx, y: 144, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ld-violet-ink)" }, `+ ${chain[i - 1] * xVal}`);
        }
        ctx.shape(layer, "line", { x1: cx - 26, y1: 162, x2: cx + 26, y2: 162, stroke: "var(--ink)", "stroke-width": 1.6 });
        ctx.shape(layer, "text", { x: cx, y: 204, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: i === 4 ? "var(--ld-mint-ink)" : "var(--ld-blue-ink)" }, String(chain[i]));
      });

      ctx.shape(layer, "text", { x: 320, y: 282, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--accent)" }, `Horner uses ONLY 4 multiplies (Naive powers use 10)!  P(${xVal}) = ${acc}`);
      ctx.shape(layer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(xHandle, trackX0 + ((xVal + 3) / 6) * (trackX1 - trackX0), trackY);

      ctx.status(`P(${xVal}) = ${acc} in just 4 multiplies & 4 adds!`, "good");
      addReadout(ctx, [
        ["Input x", `${xVal}`],
        ["P(x)", `${acc}`, "var(--ld-mint-ink)"],
        ["Mults", "4 (Horner) vs 10 (Naive)"],
      ]);
    }

    ctrlRow(ctx, [-2, -1, 0, 1, 2, 3].map((v) => ctx.btn(`x=${v}`, () => { xVal = v; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" })));

    render();
  }

  // 4.9 Partial Fractions Cover-Up (GraphWorkbench!)
  function mountPartialFractionsSplit(ctx) {
    // f(x) = (5x + 1) / ((x - r1)(x - r2))
    let numA = 5;
    let numB = 1;

    if (!G) {
      ctx.status("Graph engine unavailable", "warn");
      return;
    }

    const wb = G.create(ctx, {
      ariaLabel: "Partial fractions pole and residue workbench",
      domain: [-5, 5],
      range: [-6, 6],
      axesOpts: { xLabel: "x", yLabel: "y" },
      handles: [
        { id: "r1", x: -2, y: 0, lockY: true, color: "#0284c7", label: "r₁", pulse: true },
        { id: "r2", x: 1, y: 0, lockY: true, color: "#d97706", label: "r₂", pulse: true },
      ],
      fns: [
        {
          color: "#0f6e56",
          detectAsymptotes: true,
          fn: (x, state) => {
            const r1 = state.handles.r1.x;
            const r2 = state.handles.r2.x;
            const den = (x - r1) * (x - r2);
            return Math.abs(den) < 0.08 ? NaN : (numA * x + numB) / den;
          },
        },
        {
          color: "#0284c7",
          dash: "5 4",
          detectAsymptotes: true,
          fn: (x, state) => {
            const r1 = state.handles.r1.x;
            const r2 = state.handles.r2.x;
            if (Math.abs(r1 - r2) < 0.25 || Math.abs(x - r1) < 0.08) return NaN;
            const c1 = (numA * r1 + numB) / (r1 - r2);
            return c1 / (x - r1);
          },
        },
        {
          color: "#d97706",
          dash: "5 4",
          detectAsymptotes: true,
          fn: (x, state) => {
            const r1 = state.handles.r1.x;
            const r2 = state.handles.r2.x;
            if (Math.abs(r1 - r2) < 0.25 || Math.abs(x - r2) < 0.08) return NaN;
            const c2 = (numA * r2 + numB) / (r2 - r1);
            return c2 / (x - r2);
          },
        },
      ],
      onEval: (state) => {
        const r1 = state.handles.r1.x;
        const r2 = state.handles.r2.x;
        const sep = Math.abs(r1 - r2);
        if (sep < 0.25) {
          return {
            status: "Double pole! Separate r₁ and r₂ for distinct linear cover-up.",
            tone: "warn",
            readout: [
              ["r₁, r₂", `${r1.toFixed(1)}, ${r2.toFixed(1)}`],
              ["Residues", "Repeated pole"],
            ],
          };
        }
        const c1 = (numA * r1 + numB) / (r1 - r2);
        const c2 = (numA * r2 + numB) / (r2 - r1);
        return {
          status: `C₁=${c1.toFixed(2)}, C₂=${c2.toFixed(2)} — dashed pieces sum to green curve!`,
          tone: "good",
          readout: [
            ["Poles", `r₁=${r1.toFixed(1)}, r₂=${r2.toFixed(1)}`],
            ["C₁ (at r₁)", c1.toFixed(2), "var(--ld-sky-ink)"],
            ["C₂ (at r₂)", c2.toFixed(2), "var(--ld-amber-ink)"],
          ],
        };
      },
    });

    ctrlRow(ctx, [
      ctx.btn("(5x+1)/D", () => { numA = 5; numB = 1; wb.render(); }, { className: "ld-btn-sky" }),
      ctx.btn("(x+4)/D", () => { numA = 1; numB = 4; wb.render(); }, { className: "ld-btn-amber" }),
      ctx.btn("(3x−2)/D", () => { numA = 3; numB = -2; wb.render(); }, { className: "ld-btn-mint" }),
    ]);
  }

  S.registerUnit("long_division", "u4-polynomial-division", [
    {
      id: "polynomial-long-division",
      tier: "hs",
      icon: "📈",
      title: "Polynomial Long Division",
      prompt: "Line up powers of x and peel off one term at a time just like base-10 division!",
      speech: {
        en: "Match the highest power of x, multiply the divisor, and subtract down!",
        fr: "Aligne la plus grande puissance de x, multiplie le diviseur et soustrais !",
        zh: "对齐 x 的各次幂，逐项消去最高次项完成多项式长除法！",
        yue: "對齊 x 嘅唔同次方，逐項消去最高次項完成多項式長除法！",
      },
      biggerIdea: {
        summary: "Polynomials behave just like integers written in base x! Matching the leading term strips away the highest power until the remainder has smaller degree than the divisor.",
        formula: "P(x) = (x − c)·Q(x) + R,   where R = P(c)",
        note: "Notice how the Remainder Theorem matches the red/green dot at x = c on the curve.",
      },
      mount: (ctx) => mountPolynomialLongDivision(wrapCtx(ctx)),
    },
    {
      id: "synthetic-factor-theorem",
      tier: "hs",
      icon: "🎯",
      title: "Synthetic Division & Roots",
      prompt: "Drag the orange r handle along the x-axis and watch the remainder drop to zero at a root!",
      speech: {
        en: "Slide r along the axis — whenever the curve hits zero, x minus r is an exact factor!",
        fr: "Fais glisser r sur l'axe : dès que le reste vaut zéro, x moins r divise exactement !",
        zh: "沿坐标轴拖动 r，当余数归零时，x 减 r 就是多项式的因式！",
        yue: "沿住坐標軸拖動 r，當餘數變成零嗰陣，x 減 r 就係多項式嘅因式！",
      },
      biggerIdea: {
        summary: "Synthetic division strips away all the x's and keeps only the coefficients. By the Factor Theorem, P(r) = 0 if and only if (x − r) divides P(x) with zero remainder.",
        formula: "P(r) = 0  ⇔  (x − r) | P(x)",
        note: "Drag r onto each green root dot on the x-axis!",
      },
      mount: (ctx) => mountSyntheticFactorTheorem(wrapCtx(ctx)),
    },
    {
      id: "missing-term-placeholders",
      tier: "hs",
      icon: "🧩",
      title: "Missing-Term Placeholders",
      prompt: "Insert 0x³ + 0x² + 0x columns so (x⁴ − 16) ÷ (x − 2) lines up cleanly!",
      speech: {
        en: "Just like zero holds the tens place in arithmetic, zero coefficients hold missing powers of x!",
        fr: "Comme le zéro garde la colonne des dizaines, les coefficients nuls gardent les puissances manquantes de x !",
        zh: "就像整数除法要写 0 占位一样，多项式缺少某次幂时也要补上 0x^k 占位！",
        yue: "就好似整數除法要補 0 佔位一樣，多項式缺咗邊次方都要補返 0x^k 佔位！",
      },
      biggerIdea: {
        summary: "Skipping 0x³ in x⁴ − 16 slides the constant term into the wrong column. Keeping 0 placeholders reveals the classic geometric factorization x⁴ − a⁴ = (x − a)(x³ + ax² + a²x + a³).",
        formula: "xⁿ − aⁿ = (x − a)(xⁿ⁻¹ + axⁿ⁻² + … + aⁿ⁻¹)",
        note: "Toggle 0-Cols to see how misalignment ruins the division!",
      },
      mount: (ctx) => mountMissingTermPlaceholders(wrapCtx(ctx)),
    },
    {
      id: "quadratic-divisor-poly",
      tier: "hs",
      icon: "📐",
      title: "Dividing by Quadratics",
      prompt: "Divide by (x² + px + q) and watch a linear remainder Rx + S emerge!",
      speech: {
        en: "When dividing by a quadratic, stop as soon as the remainder drops to degree one or zero!",
        fr: "En divisant par un polynôme du second degré, on s'arrête dès que le reste est de degré un !",
        zh: "用二次多项式作除式时，一直消元到余式的次数严格小于 2 为止！",
        yue: "用二次多項式做除數嗰陣，一路消元直到餘數嘅次數細過 2 就停！",
      },
      biggerIdea: {
        summary: "Synthetic division only handles linear divisors (x − c). Long division handles any divisor D(x) and stops the moment deg R(x) < deg D(x).",
        formula: "P(x) = D(x)Q(x) + R(x),   deg R < deg D",
        note: "A degree-2 divisor leaves a degree ≤ 1 remainder Rx + S!",
      },
      mount: (ctx) => mountQuadraticDivisorPoly(wrapCtx(ctx)),
    },
    {
      id: "slant-asymptote-finder",
      tier: "hs",
      icon: "🎢",
      title: "Slant & Oblique Asymptotes",
      prompt: "Drag x outward to watch P(x)/D(x) hug its quotient line Q(x)!",
      speech: {
        en: "Polynomial division splits a rational curve into its slant asymptote line plus a shrinking remainder tail!",
        fr: "La division polynomiale sépare une fraction rationnelle en son asymptote oblique plus un reste qui s'annule !",
        zh: "多项式长除法把有理函数拆成斜渐近线加上随 x 变大而趋近于零的余项！",
        yue: "多項式長除法將有理函數拆成斜漸近線加埋隨住 x 變大而趨向零嘅餘項！",
      },
      biggerIdea: {
        summary: "When deg P = deg D + 1, dividing gives P(x)/D(x) = (mx + b) + R(x)/D(x). As |x| → ∞, R(x)/D(x) → 0, so the curve hugs the line y = mx + b!",
        formula: "lim_{|x|→∞} [P(x)/D(x) − Q(x)] = 0",
        note: "Drag the orange x handle far left or right and watch the amber gap shrink!",
      },
      mount: (ctx) => mountSlantAsymptoteFinder(wrapCtx(ctx)),
    },
    {
      id: "rational-root-tester",
      tier: "hs",
      icon: "🔎",
      title: "Rational Root Sieve p/q",
      prompt: "Test candidate roots p/q dividing the constant & leading terms via synthetic division!",
      speech: {
        en: "Any rational root p over q must have p dividing the constant term and q dividing the leading coefficient!",
        fr: "Toute racine rationnelle p sur q vérifie que p divise le terme constant et q le coefficient dominant !",
        zh: "有理根定理告诉我们，分子 p 必整除常数项，分母 q 必整除首项系数！",
        yue: "有理根定理話畀我哋知，分子 p 一定要整除常數項，分母 q 一定要整除首項係數！",
      },
      biggerIdea: {
        summary: "By clearing denominators in P(p/q) = 0, every factor pairs p with a₀ and q with aₙ — cutting infinitely many fractions down to a tiny finite checklist!",
        formula: "P(p/q) = 0, gcd(p,q)=1  ⇒  p | a₀ and q | aₙ",
        note: "Tap all 8 candidate tiles to discover all 3 roots!",
      },
      mount: (ctx) => mountRationalRootTester(wrapCtx(ctx)),
    },
    {
      id: "repeating-period-order",
      tier: "hs",
      icon: "🔄",
      title: "Decimal Cycle Order ord_d(10)",
      prompt: "Jump powers of 10 mod d around the circle to measure exact repeating decimal periods!",
      speech: {
        en: "The repeating length of one over d equals the smallest power of ten congruent to one modulo d!",
        fr: "La période de un sur d est le plus petit exposant tel que dix puissance k égale un modulo d !",
        zh: "1 除以 d 的循环节长度，正好等于满足 10 的 k 次方模 d 余 1 的最小正整数 k！",
        yue: "1 除以 d 嘅循環節長度，啱啱就係 10 嘅 k 次方模 d 餘 1 嘅最小正整數 k！",
      },
      biggerIdea: {
        summary: "Multiplying 1/d by 10^k shifts the decimal k places right. It matches the original fractional part again iff 10^k ≡ 1 (mod d), so period = ord_d(10)!",
        formula: "period(1/d) = min{k ≥ 1 : 10^k ≡ 1 (mod d)}",
        note: "Compare 1/7 (period 6) with 1/11 (period 2) and 1/13 (period 6)!",
      },
      mount: (ctx) => mountRepeatingPeriodOrder(wrapCtx(ctx)),
    },
    {
      id: "horner-evaluation-race",
      tier: "hs",
      icon: "⚡",
      title: "Horner's Nested Evaluation",
      prompt: "Drag x to compare nested synthetic steps against naive power evaluation!",
      speech: {
        en: "Horner's nested scheme uses the exact same steps as synthetic division to evaluate polynomials in linear time!",
        fr: "La méthode de Horner suit les mêmes étapes que la division synthétique pour évaluer un polynôme vite !",
        zh: "秦九韶—霍纳算法和综合除法步骤完全一样，能把乘法次数降到最低！",
        yue: "秦九韶—霍納算法同綜合除法步驟完全一樣，將乘法次數降到最少！",
      },
      biggerIdea: {
        summary: "Evaluating aₙxⁿ + … + a₀ by computing x², x³, …, xⁿ separately wastes O(n²) multiplications. Synthetic nesting computes P(x) in just n multiplications — and outputs Q(x) for free!",
        formula: "P(x) = (((a₃x + a₂)x + a₁)x + a₀)",
        note: "Drag x along the track and watch the bottom row compute P(x)!",
      },
      mount: (ctx) => mountHornerEvaluation(wrapCtx(ctx)),
    },
    {
      id: "partial-fractions-split",
      tier: "hs",
      icon: "🧪",
      title: "Partial Fractions Cover-Up",
      prompt: "Drag poles r₁ and r₂ to watch residue weights split a rational curve into simple pieces!",
      speech: {
        en: "Cover up one linear factor at a time to peel a rational fraction into simple one-pole pieces!",
        fr: "Masque un facteur à la fois pour décomposer une fraction rationnelle en éléments simples !",
        zh: "用遮盖法逐个代入极点，把复杂的有理分式拆成简单分式之和！",
        yue: "用遮蓋法逐個代入極點，將複雜嘅有理分式拆開做簡單分式之和！",
      },
      biggerIdea: {
        summary: "By the Remainder Theorem, plugging x = r₁ into (Ax + B)/(x − r₂) directly gives the residue C₁! Bringing r₁ and r₂ together reveals why double poles behave differently.",
        formula: "C₁ = (Ar₁ + B)/(r₁ − r₂),   C₂ = (Ar₂ + B)/(r₂ − r₁)",
        note: "Drag r₁ and r₂ along the x-axis — watch the two dashed curves add to the green curve!",
      },
      mount: (ctx) => mountPartialFractionsSplit(wrapCtx(ctx)),
    },
  ]);
})();
