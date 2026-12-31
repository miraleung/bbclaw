/* Unit 6 · p-adic Fields, Heights & Transcendence (PhD): 8 chapters including 2 existing anchors. */
(() => {
  const S = window.StemStudio;
  const G = window.StemEngines.graph;
  const F = window.FractionsShared;
  const { C, clamp, wrapCtx, moveHandle, addReadout, ctrlRow, gcd, reduceFrac, panel, makeClickable } = F;

  // 1. PhD: p-adic Valuation & Ultrametric Balls (Existing)
  function mountPAdicUltrametric(ctx) {
    let p = 2;
    let a = 5;
    let b = 13;

    const svg = ctx.svg("p-adic ultrametric nested disks", "0 0 640 400");
    ctx.stage.append(svg);
    const diskLayer = ctx.shape(svg, "g", {});

    function vp(n, prime) {
      if (n === 0) return 99;
      let x = Math.abs(n);
      let v = 0;
      while (x % prime === 0) { x /= prime; v++; }
      return v;
    }

    function render() {
      diskLayer.replaceChildren();
      ctx.shape(diskLayer, "rect", { x: 34, y: 34, width: 572, height: 332, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });

      const v = vp(a - b, p);
      const normP = a === b ? 0 : Math.pow(p, -v);
      const cx = 232, cy = 200;

      const radii = [142, 98, 56];
      const colors = ["#e0f2fe", "#fde68a", "#a7f3d0"];
      radii.forEach((rad, idx) => {
        const k = idx + 1;
        ctx.shape(diskLayer, "circle", { cx, cy, r: rad, fill: colors[idx], stroke: "#0f172a", "stroke-width": 1.8 });
        ctx.shape(diskLayer, "text", { x: cx, y: cy - rad + 18, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a" }, `≡ ${((a % Math.pow(p, k)) + Math.pow(p, k)) % Math.pow(p, k)} (mod ${p}^${k})`);
      });

      ctx.shape(diskLayer, "circle", { cx, cy, r: 15, fill: "#0f6e56" });
      ctx.shape(diskLayer, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ffffff" }, `a=${a}`);

      const bDist = v === 0 ? 152 : v === 1 ? 114 : v === 2 ? 74 : 36;
      const bx = cx + bDist * Math.cos(0.45);
      const by = cy + bDist * Math.sin(0.45);
      ctx.shape(diskLayer, "circle", { cx: bx, cy: by, r: 14, fill: "#c2410c", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(diskLayer, "text", { x: bx, y: by + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ffffff" }, "b");
      ctx.shape(diskLayer, "rect", { x: bx - 24, y: by + 18, width: 48, height: 20, rx: 10, fill: "#fff7ed", stroke: "#c2410c", "stroke-width": 1.5 });
      ctx.shape(diskLayer, "text", { x: bx, y: by + 32, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#9a3412" }, `b=${b}`);

      ctx.shape(diskLayer, "rect", { x: 404, y: 54, width: 184, height: 292, rx: 18, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(diskLayer, "text", { x: 496, y: 88, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `${p}-adic Distance`);
      ctx.shape(diskLayer, "text", { x: 496, y: 128, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--muted)" }, `a − b = ${a - b}`);
      ctx.shape(diskLayer, "text", { x: 496, y: 164, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "var(--accent)" }, `v_${p}(a−b) = ${v === 99 ? "∞" : v}`);
      ctx.shape(diskLayer, "text", { x: 496, y: 208, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--warn-ink)" }, `|a−b|_${p} = ${a === b ? "0" : `1/${Math.pow(p, v)}`}`);
      ctx.shape(diskLayer, "text", { x: 496, y: 266, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, "More powers of p");
      ctx.shape(diskLayer, "text", { x: 496, y: 286, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, "dividing (a − b)");
      ctx.shape(diskLayer, "text", { x: 496, y: 306, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--cat-numbers)" }, "= closer in ℚ_p!");

      ctx.status(`In ℚ_${p}, |${a} − ${b}|_${p} = ${normP === 0 ? "0" : `1/${Math.pow(p, v)}`} (v_${p} = ${v === 99 ? "∞" : v}).`, v >= 2 ? "good" : "");
      addReadout(ctx, [
        ["Prime p", `p = ${p}`],
        ["v_p(a − b)", v === 99 ? "∞" : String(v), "var(--fr-c-green)"],
        ["|a − b|_p", a === b ? "0" : `1/${Math.pow(p, v)}`, "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("p = 2", () => { p = 2; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("p = 3", () => { p = 3; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("p = 5", () => { p = 5; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("− b", () => { b -= 1; ctx.sfx.pop(); render(); }),
      ctx.btn("+ b", () => { b += 1; ctx.sfx.pop(); render(); }),
      ctx.btn("b += p²", () => { b += p * p; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("b = a + p³", () => { b = a + p * p * p; ctx.sfx.win(); render(); }, { className: "fr-btn-mint" }),
    ]);

    render();
  }

  // 2. PhD: Hensel's Lemma & p-adic Roots (Existing)
  function mountHenselLifting(ctx) {
    const cases = [
      { label: "x² ≡ −1 in ℚ₅ (i!)", p: 5, a: -1, x0: 2 },
      { label: "x² ≡ 2 in ℚ₇ (√2!)", p: 7, a: 2, x0: 3 },
      { label: "x² ≡ 1 in ℚ₃", p: 3, a: 1, x0: 1 },
    ];
    let cIdx = 0;
    let digits = [2];
    let feedback = "";

    const svg = ctx.svg("Hensel lifting p-adic digits", "0 0 640 400");
    ctx.stage.append(svg);
    const liftLayer = ctx.shape(svg, "g", {});

    function currentVal() {
      const { p } = cases[cIdx];
      return digits.reduce((sum, d, k) => sum + d * Math.pow(p, k), 0);
    }

    function nextCorrectDigit() {
      const { p, a } = cases[cIdx];
      const k = digits.length;
      const modNext = Math.pow(p, k + 1);
      const xk = currentVal();
      for (let t = 0; t < p; t++) {
        const cand = xk + t * Math.pow(p, k);
        if (((cand * cand - a) % modNext + modNext) % modNext === 0) return t;
      }
      return 0;
    }

    function tryDigit(t) {
      if (digits.length >= 4) return;
      const want = nextCorrectDigit();
      if (t === want) {
        digits.push(t);
        feedback = `✓ Digit ${t} lifts cleanly!`;
        if (digits.length === 4) ctx.sfx.win();
        else ctx.sfx.chime();
      } else {
        feedback = `Try another digit mod ${cases[cIdx].p} (not ${t})!`;
        ctx.sfx.boing();
      }
      render();
    }

    function render() {
      liftLayer.replaceChildren();
      const item = cases[cIdx];
      const k = digits.length;
      const modK = Math.pow(item.p, k);
      const xVal = currentVal();
      const resMod = ((xVal * xVal - item.a) % modK + modK) % modK;

      ctx.shape(liftLayer, "rect", { x: 34, y: 34, width: 572, height: 332, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(liftLayer, "text", { x: 320, y: 66, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `${item.label}  ·  Base-${item.p} Expansion`);

      for (let slot = 0; slot < 4; slot++) {
        const sx = 86 + slot * 124;
        const known = slot < digits.length;
        const isNext = slot === digits.length;
        ctx.shape(liftLayer, "rect", {
          x: sx,
          y: 94,
          width: 102,
          height: 112,
          rx: 18,
          fill: known ? "var(--success-soft)" : isNext ? "var(--yellow-soft)" : "var(--surface)",
          stroke: known ? "var(--accent)" : isNext ? "#d97706" : "var(--line)",
          "stroke-width": isNext ? 2.8 : 1.8,
        });
        ctx.shape(liftLayer, "text", { x: sx + 51, y: 122, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--muted)" }, `× ${item.p}^${slot}`);
        ctx.shape(liftLayer, "text", { x: sx + 51, y: 174, "text-anchor": "middle", "font-size": 34, "font-weight": 800, fill: known ? "var(--success-ink)" : "var(--cat-words-ink)" }, known ? String(digits[slot]) : isNext ? "?" : "·");
      }

      if (digits.length < 4) {
        ctx.shape(liftLayer, "text", { x: 320, y: 242, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, `Tap the unique lift digit t ∈ {0..${item.p - 1}} for mod ${Math.pow(item.p, k + 1)}:`);
        const startX = 320 - (item.p * 52) / 2 + 4;
        for (let t = 0; t < item.p; t++) {
          const g = ctx.shape(liftLayer, "g", {});
          ctx.shape(g, "rect", { x: startX + t * 52, y: 256, width: 44, height: 44, rx: 12, fill: "#bae6fd", stroke: "#0284c7", "stroke-width": 2 });
          ctx.shape(g, "text", { x: startX + t * 52 + 22, y: 284, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#0b4166" }, String(t));
          makeClickable(g, () => tryDigit(t), `Try digit ${t}`);
        }
      } else {
        ctx.shape(liftLayer, "text", { x: 320, y: 278, "text-anchor": "middle", "font-size": 18, "font-weight": 800, fill: "var(--accent)" }, `🌟 Lifted to mod ${modK}:  x = ${xVal},  x² ≡ ${item.a} (mod ${modK})!`);
      }

      ctx.shape(liftLayer, "text", { x: 320, y: 338, "text-anchor": "middle", "font-size": 14, "font-weight": 700, fill: "var(--violet)" }, `Check: ${xVal}² − (${item.a}) = ${xVal * xVal - item.a} ≡ ${resMod} (mod ${item.p}^${k})`);

      ctx.status(
        digits.length >= 4 ? `🌟 Lifted 4 ${item.p}-adic digits: …${digits.slice().reverse().join("")}_${item.p}!` : feedback || `Tap a digit tile on the SVG or Lift Next Digit → to climb mod ${item.p}^${k + 1}!`,
        digits.length >= 4 ? "good" : feedback.startsWith("Try") ? "warn" : "",
      );
      addReadout(ctx, [
        ["Equation", item.label],
        ["x mod " + item.p + "^" + k, String(xVal), "var(--fr-c-green)"],
        ["Base-" + item.p + " digits", `…${digits.slice().reverse().join("")}`],
      ]);
    }

    ctrlRow(ctx, cases.map((c, idx) => ctx.btn(`Case ${idx + 1}`, () => { cIdx = idx; digits = [c.x0]; feedback = ""; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("Lift Next Digit →", () => { if (digits.length < 4) tryDigit(nextCorrectDigit()); }, { primary: true }),
      ctx.btn("↺ Reset", () => { digits = [cases[cIdx].x0]; feedback = ""; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 3. PhD: Adelic Product Formula |x|_inf * prod_p |x|_p = 1
  function mountOstrowskiValuations(ctx) {
    let num = 12;
    let den = 25;

    const svg = ctx.svg("Adelic product formula over all places of Q", "0 0 640 400");
    ctx.stage.append(svg);
    const adLayer = ctx.shape(svg, "g", {});

    function vp(n, prime) {
      let x = Math.abs(n), v = 0;
      while (x > 0 && x % prime === 0) { x /= prime; v++; }
      return v;
    }

    function render() {
      adLayer.replaceChildren();
      panel(ctx, adLayer);

      const red = reduceFrac(num, den);
      const primes = [2, 3, 5, 7];
      const places = [
        { name: "∞", valStr: `${red.p}/${red.q}`, val: red.p / red.q, logV: Math.log10(red.p / red.q) },
      ];
      let prod = red.p / red.q;
      for (const pr of primes) {
        const v = vp(red.p, pr) - vp(red.q, pr);
        const norm = Math.pow(pr, -v);
        prod *= norm;
        places.push({
          name: `p=${pr}`,
          valStr: v === 0 ? "1" : v > 0 ? `1/${Math.pow(pr, v)}` : String(Math.pow(pr, -v)),
          val: norm,
          logV: Math.log10(norm),
        });
      }

      ctx.shape(adLayer, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `Product Formula for x = ${red.p}/${red.q}:  |x|_∞ · ∏_p |x|_p = ${prod.toFixed(4)}`);

      const zeroY = 216;
      ctx.shape(adLayer, "line", { x1: 66, y1: zeroY, x2: 574, y2: zeroY, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(adLayer, "text", { x: 56, y: zeroY + 4, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--muted)" }, "1");

      const colW = 84;
      places.forEach((pl, idx) => {
        const cx = 112 + idx * 104;
        const barH = clamp(pl.logV * 68, -110, 110);
        const fill = pl.val > 1 ? "#38bdf8" : pl.val < 1 ? "#fbbf24" : "#cbd5e1";
        if (Math.abs(barH) > 2) {
          ctx.shape(adLayer, "rect", {
            x: cx - colW / 2,
            y: barH >= 0 ? zeroY - barH : zeroY,
            width: colW,
            height: Math.abs(barH),
            rx: 8,
            fill,
            stroke: "var(--ink)",
            "stroke-width": 1.6,
          });
        }
        ctx.shape(adLayer, "text", { x: cx, y: 344, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--ink)" }, pl.name);
        ctx.shape(adLayer, "text", { x: cx, y: barH >= 0 ? zeroY - Math.max(barH, 12) - 8 : zeroY + Math.abs(barH) + 18, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--fr-c-green)" }, pl.valStr);
      });

      const ok = Math.abs(prod - 1) < 1e-6;
      ctx.status(ok ? `🌟 Balanced across all places of ℚ! Product = 1.0000!` : `Try smooth numbers with prime factors in {2,3,5,7} to see the product close to 1!`, ok ? "good" : "");
      addReadout(ctx, [
        ["Reduced x", `${red.p}/${red.q}`],
        ["|x|_∞", (red.p / red.q).toFixed(3), "var(--fr-c-blue)"],
        ["∏_v |x|_v", prod.toFixed(4), "var(--fr-c-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("12 / 25", () => { num = 12; den = 25; ctx.sfx.win(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("18 / 35", () => { num = 18; den = 35; ctx.sfx.win(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("27 / 20", () => { num = 27; den = 20; ctx.sfx.win(); render(); }, { className: "fr-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("×2 Num", () => { num = clamp(num * 2, 1, 144); ctx.sfx.pop(); render(); }),
      ctx.btn("×3 Num", () => { num = clamp(num * 3, 1, 144); ctx.sfx.pop(); render(); }),
      ctx.btn("×5 Den", () => { den = clamp(den * 5, 1, 175); ctx.sfx.pop(); render(); }),
      ctx.btn("↺ Reset", () => { num = 12; den = 25; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 4. PhD: Minkowski Question-Mark Function ?(x)
  function mountMinkowskiQuestionMark(ctx) {
    let probeX = (Math.sqrt(5) - 1) / 2;

    function minkowski(x) {
      if (x <= 0) return 0;
      if (x >= 1) return 1;
      // Stern-Brocot / Farey dyadic bisection (30 iterations exact to ~1e-9)
      let pL = 0, qL = 1, pR = 1, qR = 1;
      let lo = 0, hi = 1;
      for (let i = 0; i < 30; i++) {
        const mid = 0.5 * (lo + hi);
        const pm = pL + pR, qm = qL + qR;
        const fm = pm / qm;
        if (Math.abs(x - fm) < 1e-10) return mid;
        if (x < fm) { pR = pm; qR = qm; hi = mid; }
        else { pL = pm; qL = qm; lo = mid; }
      }
      return 0.5 * (lo + hi);
    }

    const wb = G.create(ctx, {
      domain: [0, 1],
      range: [0, 1],
      handles: [
        { id: "x", x: probeX, y: minkowski(probeX), color: "#c2410c", label: "?", pulse: true, snapY: (x) => minkowski(x) },
      ],
      fns: [
        { label: "?(x)", color: "#0f6e56", fn: (x) => minkowski(x) },
        { label: "y=x", color: "#94a3b8", dash: "5 4", fn: (x) => x },
      ],
      onEval: (state) => {
        probeX = state.handles.x.x;
        const qVal = minkowski(probeX);
        return {
          status: `At x = ${C.fmt(probeX, 4)}, Minkowski ?(x) = ${C.fmt(qVal, 4)} (derivative ?' = 0 a.e.!)`,
          tone: "good",
          readout: [
            ["Input x", C.fmt(probeX, 4), "var(--fr-c-amber)"],
            ["?(x)", C.fmt(qVal, 4), "var(--fr-c-green)"],
            ["Fixed Pts", "0, ½, 1"],
          ],
        };
      },
      controls: [
        { type: "button", label: "x = φ−1 (→ 1/3!)", onClick: (st) => { const v = (Math.sqrt(5) - 1) / 2; st.handles.x.x = v; st.handles.x.y = minkowski(v); } },
        { type: "button", label: "x = 1/3 (→ 1/4!)", onClick: (st) => { st.handles.x.x = 1 / 3; st.handles.x.y = 0.25; } },
        { type: "button", label: "x = √2−1 (→ 2/3!)", onClick: (st) => { const v = Math.SQRT2 - 1; st.handles.x.x = v; st.handles.x.y = minkowski(v); } },
      ],
    });
    return () => wb.destroy();
  }

  // 5. PhD: Weil Height & abc Conjecture Radical
  function mountWeilHeightABC(ctx) {
    const triples = [
      { a: 1, b: 8, c: 9, note: "1 + 2³ = 3²" },
      { a: 5, b: 27, c: 32, note: "5 + 3³ = 2⁵" },
      { a: 1, b: 48, c: 49, note: "1 + 2⁴·3 = 7²" },
      { a: 2, b: 6561, c: 6563, note: "2 + 3⁸ = 6563" },
      { a: 3, b: 125, c: 128, note: "3 + 5³ = 2⁷" },
    ];
    let tIdx = 0;

    const svg = ctx.svg("Weil height and abc conjecture radical gauge", "0 0 640 400");
    ctx.stage.append(svg);
    const abcLayer = ctx.shape(svg, "g", {});

    function rad(n) {
      let x = Math.abs(n), r = 1;
      for (let p = 2; p * p <= x; p++) {
        if (x % p === 0) {
          r *= p;
          while (x % p === 0) x /= p;
        }
      }
      if (x > 1) r *= x;
      return r;
    }

    function render() {
      abcLayer.replaceChildren();
      panel(ctx, abcLayer);

      const t = triples[tIdx];
      const radABC = rad(t.a) * rad(t.b) * rad(t.c);
      const q = Math.log(t.c) / Math.log(Math.max(2, radABC));
      const height = Math.log(t.c);
      const hit = q > 1;

      ctx.shape(abcLayer, "text", { x: 320, y: 60, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `${t.a} + ${t.b} = ${t.c}   (${t.note})`);

      // Comparison bars: ln(c) vs ln(rad(abc))
      const x0 = 96, maxW = 448;
      const scale = maxW / Math.max(Math.log(t.c), Math.log(radABC), 1);

      ctx.shape(abcLayer, "text", { x: x0, y: 112, "font-size": 13.5, "font-weight": 800, fill: "var(--fr-c-blue)" }, `Weil Height h(c/a) = ln(${t.c}) = ${height.toFixed(3)}`);
      ctx.shape(abcLayer, "rect", { x: x0, y: 122, width: Math.log(t.c) * scale, height: 42, rx: 10, fill: "#38bdf8", stroke: "#0369a1", "stroke-width": 1.8 });

      ctx.shape(abcLayer, "text", { x: x0, y: 196, "font-size": 13.5, "font-weight": 800, fill: "var(--fr-c-amber)" }, `Prime Radical ln(rad(abc)) = ln(${radABC}) = ${Math.log(radABC).toFixed(3)}`);
      ctx.shape(abcLayer, "rect", { x: x0, y: 206, width: Math.log(radABC) * scale, height: 42, rx: 10, fill: "#fde68a", stroke: "#b45309", "stroke-width": 1.8 });

      // Quality badge (widened to 488px so formula never clips)
      ctx.shape(abcLayer, "rect", { x: 76, y: 274, width: 488, height: 74, rx: 16, fill: hit ? "var(--fr-card-mint)" : "var(--fr-svg-card)", stroke: hit ? "var(--fr-card-mint-stroke)" : "var(--line)", "stroke-width": 2 });
      ctx.shape(abcLayer, "text", { x: 320, y: 308, "text-anchor": "middle", "font-size": 17.5, "font-weight": 800, fill: hit ? "var(--fr-card-mint-ink)" : "var(--ink)" }, `abc Quality  q = ln(c) / ln(rad) = ${q.toFixed(3)}`);
      ctx.shape(abcLayer, "text", { x: 320, y: 334, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: hit ? "var(--fr-card-mint-ink)" : "var(--muted)" }, hit ? "🌟 Rare abc-hit (q > 1): c > rad(abc)!" : "Normal triple (q ≤ 1): c ≤ rad(abc)");

      ctx.status(hit ? `🌟 abc-hit! ${t.c} > rad(${t.a}·${t.b}·${t.c}) = ${radABC} (q = ${q.toFixed(3)})!` : `Quality q = ${q.toFixed(3)} ≤ 1.`, hit ? "good" : "");
      addReadout(ctx, [
        ["Triple", `${t.a} + ${t.b} = ${t.c}`],
        ["rad(abc)", String(radABC), "var(--fr-c-amber)"],
        ["Quality q", q.toFixed(3), hit ? "var(--fr-c-green)" : undefined],
      ]);
    }

    ctrlRow(ctx, triples.map((tr, i) => ctx.btn(`${tr.a}+${tr.b}`, () => { tIdx = i; ctx.sfx.chime(); render(); }, { className: i === 1 || i === 4 ? "fr-btn-mint" : "fr-btn-sky" })));

    render();
  }

  // 6. PhD: Mahler Measure on Unit Circle S^1
  function mountMahlerMeasure(ctx) {
    // Polynomial P(z) = (z - r1)(z - r2), roots in [-2, 2]
    let r1 = 0.6;
    let r2 = 1.5;

    const svg = ctx.svg("Mahler measure on unit circle", "0 0 640 400");
    ctx.stage.append(svg);
    const mLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 240, cy = 200, unitR = 88;
    const toX = (v) => cx + v * unitR;

    const h1 = ctx.handle(handleLayer, toX(r1), cy, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "α₁",
      pulse: true,
      attrs: { "aria-label": "Drag root alpha 1" },
      onDrag: { onMove: (px) => { r1 = clamp((px - cx) / unitR, -2.0, 2.0); render(); } },
    });
    const h2 = ctx.handle(handleLayer, toX(r2), cy, {
      color: "#d97706",
      r: 12,
      hitR: 24,
      label: "α₂",
      attrs: { "aria-label": "Drag root alpha 2" },
      onDrag: { onMove: (px) => { r2 = clamp((px - cx) / unitR, -2.0, 2.0); render(); } },
    });

    function render() {
      mLayer.replaceChildren();
      panel(ctx, mLayer);

      const m1 = Math.max(1, Math.abs(r1));
      const m2 = Math.max(1, Math.abs(r2));
      const M = m1 * m2;
      const logM = Math.log(M);

      // Unit circle |z| = 1
      ctx.shape(mLayer, "circle", { cx, cy, r: unitR, fill: "#e0f2fe", "fill-opacity": 0.45, stroke: "#0284c7", "stroke-width": 2.4 });
      ctx.shape(mLayer, "line", { x1: 56, y1: cy, x2: 424, y2: cy, stroke: "var(--muted)", "stroke-width": 1.4 });
      ctx.shape(mLayer, "line", { x1: cx, y1: 60, x2: cx, y2: 340, stroke: "var(--muted)", "stroke-width": 1.4 });
      ctx.shape(mLayer, "text", { x: cx, y: 54, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "Unit Circle |z| = 1 (Jensen's Formula)");

      moveHandle(h1, toX(r1), cy - 12);
      moveHandle(h2, toX(r2), cy + 12);

      // Right info card (widened to 176px)
      ctx.shape(mLayer, "rect", { x: 424, y: 58, width: 176, height: 284, rx: 18, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(mLayer, "text", { x: 512, y: 92, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--ink)" }, "Mahler Measure");
      ctx.shape(mLayer, "text", { x: 512, y: 136, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--fr-c-blue)" }, `max(1,|α₁|) = ${m1.toFixed(2)}`);
      ctx.shape(mLayer, "text", { x: 512, y: 168, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--fr-c-amber)" }, `max(1,|α₂|) = ${m2.toFixed(2)}`);
      ctx.shape(mLayer, "text", { x: 512, y: 222, "text-anchor": "middle", "font-size": 19, "font-weight": 800, fill: "var(--fr-c-green)" }, `M(P) = ${M.toFixed(3)}`);
      ctx.shape(mLayer, "text", { x: 512, y: 260, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `m(P) = ln M = ${logM.toFixed(3)}`);
      ctx.shape(mLayer, "text", { x: 512, y: 312, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--accent)" }, Math.abs(M - 1) < 1e-3 ? "Kronecker: M = 1!" : "Outside |z|=1 grows M!");

      ctx.status(Math.abs(M - 1) < 1e-3 ? "🌟 Both roots inside/on |z| ≤ 1 → M(P) = 1!" : `Only roots outside the unit disk inflate Mahler measure M(P) = ${M.toFixed(3)}.`, Math.abs(M - 1) < 1e-3 ? "good" : "");
      addReadout(ctx, [
        ["Roots α₁, α₂", `${r1.toFixed(2)}, ${r2.toFixed(2)}`],
        ["M(P)", M.toFixed(3), "var(--fr-c-green)"],
        ["Log Height m(P)", logM.toFixed(3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Both Inside (M=1)", () => { r1 = 0.5; r2 = -0.7; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Golden x²−x−1", () => { r1 = (1 + Math.sqrt(5)) / 2; r2 = (1 - Math.sqrt(5)) / 2; ctx.sfx.chime(); render(); }, { className: "fr-btn-amber" }),
    ]);

    render();
  }

  // 7. PhD: Liouville Transcendence Lab
  function mountLiouvilleTranscendence(ctx) {
    let nTerms = 3; // 10^-1! + 10^-2! + 10^-3! + 10^-4!

    const svg = ctx.svg("Liouville transcendental approximation", "0 0 640 400");
    ctx.stage.append(svg);
    const lLayer = ctx.shape(svg, "g", {});

    function fact(k) {
      let r = 1;
      for (let i = 2; i <= k; i++) r *= i;
      return r;
    }

    function render() {
      lLayer.replaceChildren();
      panel(ctx, lLayer);

      // Compute truncation error vs 1/q^(n+1)
      const qExp = fact(nTerms);
      const nextExp = fact(nTerms + 1);
      const ratioBeat = nextExp / qExp; // nTerms + 1

      ctx.shape(lLayer, "text", { x: 320, y: 60, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Liouville Constant L = ∑ 10^{-k!}  (Truncated at n = ${nTerms})`);

      for (let k = 1; k <= 4; k++) {
        const fk = fact(k);
        const active = k <= nTerms;
        const bx = 66 + (k - 1) * 130;
        ctx.shape(lLayer, "rect", {
          x: bx,
          y: 96,
          width: 116,
          height: 116,
          rx: 16,
          fill: active ? "var(--fr-card-mint)" : "var(--fr-svg-card)",
          stroke: active ? "var(--fr-card-mint-stroke)" : "var(--line)",
          "stroke-width": active ? 2.4 : 1.4,
        });
        ctx.shape(lLayer, "text", { x: bx + 58, y: 132, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: active ? "var(--fr-card-mint-ink)" : "var(--ink)" }, `k = ${k}`);
        ctx.shape(lLayer, "text", { x: bx + 58, y: 164, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--fr-c-blue)" }, `10^−${fk}`);
        ctx.shape(lLayer, "text", { x: bx + 58, y: 194, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: active ? "var(--fr-card-mint-ink)" : "var(--muted)" }, `k! = ${fk}`);
      }

      ctx.shape(lLayer, "rect", { x: 66, y: 238, width: 508, height: 108, rx: 16, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(lLayer, "text", { x: 320, y: 274, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--fr-c-green)" }, `q_${nTerms} = 10^${qExp}   ⇒   |L − p/q| < 2 / q^(${ratioBeat})`);
      ctx.shape(lLayer, "text", { x: 320, y: 312, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Exponent ${ratioBeat} grows unboundedly — beats every degree-d algebraic bound!`);

      ctx.status(`At n=${nTerms}, truncation beats 1/q^${ratioBeat}! By Liouville's Theorem, L is transcendental!`, "good");
      addReadout(ctx, [
        ["Terms n", String(nTerms)],
        ["q_n", `10^${qExp}`],
        ["Exponent Beat", `1 / q^${ratioBeat}`, "var(--fr-c-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("− Term", () => { nTerms = clamp(nTerms - 1, 1, 4); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Add 10^{-k!}", () => { nTerms = clamp(nTerms + 1, 1, 4); ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 8. PhD: Padé [m/n] Rational Approximants vs Taylor (using StemEngines.graph)
  function mountPadeApproximants(ctx) {
    // Compare approximations to f(x) = 1/(1 - x) or e^x on [-0.8, 1.8]
    // For f(x) = ln(1+x)/x or 1/(1+x^2) or (1+0.5x)/(1-0.5x) ~ e^x:
    // Actually f(x) = (1 + x/2)/(1 - x/2) is Padé [1/1] of e^x, whereas 1/(1 - 0.8x) has pole at x=1.25!
    // Let's compare e^x vs Taylor degree 2 vs Padé [1/1] = (1 + x/2)/(1 - x/2) vs f(x) = sqrt(1+x) Padé [1/1] = (1 + 3x/4)/(1 + x/4)!
    let targetFn = "sqrt"; // "sqrt" | "exp"

    const wb = G.create(ctx, {
      domain: [-0.9, 2.6],
      range: [0.2, 2.8],
      handles: [
        { id: "x", x: 1.5, y: Math.sqrt(2.5), color: "#0f6e56", label: "x", pulse: true, snapY: (x) => (targetFn === "sqrt" ? Math.sqrt(Math.max(0.05, 1 + x)) : Math.exp(x)) },
      ],
      fns: [
        { label: "Exact", color: "#0f172a", fn: (x) => (targetFn === "sqrt" ? (1 + x > 0 ? Math.sqrt(1 + x) : NaN) : Math.exp(x)) },
        { label: "Padé [1/1]", color: "#0f6e56", fn: (x) => (targetFn === "sqrt" ? (1 + 0.75 * x) / (1 + 0.25 * x) : Math.abs(1 - 0.5 * x) < 0.06 ? NaN : (1 + 0.5 * x) / (1 - 0.5 * x)) },
        { label: "Taylor deg 2", color: "#d97706", dash: "6 4", fn: (x) => (targetFn === "sqrt" ? 1 + 0.5 * x - 0.125 * x * x : 1 + x + 0.5 * x * x) },
      ],
      onEval: (state) => {
        const x = state.handles.x.x;
        const exact = targetFn === "sqrt" ? Math.sqrt(Math.max(0.01, 1 + x)) : Math.exp(x);
        const pade = targetFn === "sqrt" ? (1 + 0.75 * x) / (1 + 0.25 * x) : C.safeDiv(1 + 0.5 * x, 1 - 0.5 * x, 99);
        const taylor = targetFn === "sqrt" ? 1 + 0.5 * x - 0.125 * x * x : 1 + x + 0.5 * x * x;
        const errP = Math.abs(exact - pade);
        const errT = Math.abs(exact - taylor);
        return {
          status: `At x = ${C.fmt(x, 2)}, Padé [1/1] error = ${C.fmt(errP, 3)} vs Taylor-2 error = ${C.fmt(errT, 3)}!`,
          tone: errP < errT ? "good" : "",
          readout: [
            ["Exact f(x)", C.fmt(exact, 3)],
            ["Padé [1/1] Err", C.fmt(errP, 4), "var(--fr-c-green)"],
            ["Taylor-2 Err", C.fmt(errT, 4), "var(--fr-c-amber)"],
          ],
        };
      },
      controls: [
        { type: "button", label: "√(1+x)", onClick: () => { targetFn = "sqrt"; } },
        { type: "button", label: "exp(x)", onClick: () => { targetFn = "exp"; } },
      ],
    });
    return () => wb.destroy();
  }

  S.registerUnit("fractions", "u6-padic-heights-phd", [
    {
      id: "p-adic-ultrametric",
      tier: "phd",
      icon: "🎯",
      title: "p-adic Ultrametric Balls",
      prompt: "Test primes p = 2, 3, 5 to see how divisibility by p^k defines distance in ℚ_p!",
      speech: {
        en: "Two numbers are p-adically close when their difference is divisible by a high power of p!",
        fr: "Deux nombres sont p-adiquement proches quand leur différence est divisible par p à une grande puissance !",
        zh: "两个数之差能被越高的 p 次幂整除，它们在 p 进距离下就越靠近！",
        yue: "兩個數嘅差可以畀越高嘅 p 次方整除，佢哋喺 p 進距離下面就會越近！",
      },
      biggerIdea: {
        summary: "Ostrowski's Theorem says every nontrivial norm on ℚ is either the usual absolute value or a p-adic norm |x|_p = p^(−v_p(x)). In this ultrametric world, every point inside a ball is its center and all triangles are isosceles!",
        formula: "|a − b|_p = p^(−v_p(a − b))   ·   |x + y|_p ≤ max(|x|_p, |y|_p)",
        note: "Tap b = a + p³ to drop b straight into the innermost green disk!",
      },
      mount: (ctx) => mountPAdicUltrametric(wrapCtx(ctx)),
    },
    {
      id: "hensel-lifting-qp",
      tier: "phd",
      icon: "🏗️",
      title: "Hensel's Lemma in ℚ_p",
      prompt: "Tap the unique base-p digit at each level to lift a root modulo p, p², p³, and p⁴!",
      speech: {
        en: "Lift a modular root one p-adic digit at a time using Hensel's Lemma, just like Newton's method!",
        fr: "Relève une racine chiffre par chiffre modulo p, p², p³ grâce au lemme de Hensel !",
        zh: "利用亨泽尔引理逐位抬升模 p 幂的根，就像在 p 进数里做牛顿迭代一样！",
        yue: "利用亨澤爾引理逐位抬升模 p 次方嘅根，就好似喺 p 進數入面做牛頓迭代一樣！",
      },
      biggerIdea: {
        summary: "Hensel's Lemma is Newton's method inside the complete field ℚ_p: if f(x₀) ≡ 0 (mod p) and f'(x₀) ≢ 0 (mod p), there is a UNIQUE p-adic root lifting x₀ to arbitrary precision mod p^k!",
        formula: "x_{k+1} = x_k − f(x_k)/f'(x_k)  in  ℤ_p",
        note: "In ℚ₅, −1 has a genuine square root i = …43212₅!",
      },
      mount: (ctx) => mountHenselLifting(wrapCtx(ctx)),
    },
    {
      id: "ostrowski-valuations",
      tier: "phd",
      icon: "🌐",
      title: "Adelic Product Formula",
      prompt: "Test rational x = p/q and watch |x|_∞ · ∏_p |x|_p balance to 1 across every place of ℚ!",
      speech: {
        en: "Watch the real size and all p-adic sizes of a fraction multiply together to equal exactly one!",
        fr: "Observe la norme usuelle et toutes les normes p-adiques d'un rationnel se compenser pour donner un !",
        zh: "看一个分数的实绝对值和所有素数的 p 进绝对值乘在一起，奇迹般地永远等于一！",
        yue: "睇一個分數嘅實絕對值同所有質數嘅 p 進絕對值乘埋一齊，竟然永遠等於一！",
      },
      biggerIdea: {
        summary: "By Ostrowski's Theorem, the completions of ℚ are ℝ (place ∞) and ℚ_p (primes p). For every nonzero x ∈ ℚ, multiplying all valuations gives the global Product Formula ∏_v |x|_v = 1.",
        formula: "|x|_∞ · ∏_{p prime} |x|_p = 1   ∀ x ∈ ℚ^×",
        note: "Factors in the numerator shrink |x|_p while growing |x|_∞ in perfect log-balance!",
      },
      mount: (ctx) => mountOstrowskiValuations(wrapCtx(ctx)),
    },
    {
      id: "minkowski-question-mark",
      tier: "phd",
      icon: "❓",
      title: "Minkowski ?(x) Singular Map",
      prompt: "Drag ? across [0, 1] — Minkowski's map sends quadratic irrationals cleanly to rationals!",
      speech: {
        en: "Slide along Minkowski's question mark curve to see a continuous strictly increasing map with zero slope almost everywhere!",
        fr: "Glisse sur la fonction point d'interrogation de Minkowski qui envoie les irrationnels quadratiques vers ℚ !",
        zh: "沿着闵可夫斯基问号函数曲线拖动，体验一条处处连续严格递增却几乎处处导数为零的奇异曲线！",
        yue: "沿住閔可夫斯基問號函數曲線拖動，睇一條處處連續嚴格遞增但幾乎處處斜率為零嘅奇異曲線！",
      },
      biggerIdea: {
        summary: "Minkowski's ?(x) maps the Stern-Brocot tree to the dyadic binary tree. It is continuous and strictly increasing, has derivative 0 almost everywhere, and sends every quadratic irrational to a rational!",
        formula: "?([0; a₁, a₂, …]) = ∑_{k≥1} (−1)^{k−1} / 2^{a₁+…+a_k−1}",
        note: "Try x = φ − 1: ?(φ − 1) = 1 − 1/2 + 1/4 − … = 1/3!",
      },
      mount: (ctx) => mountMinkowskiQuestionMark(wrapCtx(ctx)),
    },
    {
      id: "weil-height-abc",
      tier: "phd",
      icon: "🧬",
      title: "Weil Height & abc Radical",
      prompt: "Compare c against rad(abc) across coprime triples a + b = c to hunt rare high-quality abc-hits!",
      speech: {
        en: "Test coprime triples a plus b equals c and compare c's size with the radical of its distinct prime factors!",
        fr: "Compare c au radical de abc sur des triplets premiers entre eux pour chasser les records abc !",
        zh: "测试互素三元组，比较和数 c 与乘积的素因子根基大小，寻找稀有的 abc 高质量例子！",
        yue: "測試互質三元組，比較和數 c 同質因數根基嘅大細，搵出稀有嘅 abc 高品質例子！",
      },
      biggerIdea: {
        summary: "The logarithmic Weil height of a reduced fraction c/a is ln max(|a|,|c|). The abc conjecture predicts that c can exceed rad(abc)^{1+ε} only finitely many times — high prime powers in a and b force big primes in c!",
        formula: "q(a, b, c) = ln(c) / ln(rad(abc))",
        note: "5 + 27 = 32 has rad(5·27·32) = 30 < 32, giving q ≈ 1.019!",
      },
      mount: (ctx) => mountWeilHeightABC(wrapCtx(ctx)),
    },
    {
      id: "mahler-measure-heights",
      tier: "phd",
      icon: "⭕",
      title: "Mahler Measure on S¹",
      prompt: "Drag roots α₁ and α₂ across the unit circle |z| = 1 — only roots outside inflate M(P)!",
      speech: {
        en: "Drag polynomial roots inside and outside the unit circle to see Jensen's formula compute Mahler measure!",
        fr: "Déplace les racines de part et d'autre du cercle unité pour observer la mesure de Mahler !",
        zh: "把多项式的根拖进拖出单位圆，只有圆外的根才会让马勒测度大于一！",
        yue: "將多項式嘅根拖入拖出單位圓，只有圓外面嘅根先會令馬勒測度大過一！",
      },
      biggerIdea: {
        summary: "By Jensen's Formula, the Mahler measure M(P) = exp(∫₀¹ ln|P(e^{2πit})| dt) equals |a_d| ∏ max(1, |αᵢ|). Lehmer's 1933 problem asks if there is a positive gap above 1 for non-cyclotomic polynomials.",
        formula: "M(P) = |a_d| ∏_i max(1, |α_i|)   ·   d · h(α) = ln M(P_α)",
        note: "If all roots lie inside/on |z| ≤ 1 for a monic integer polynomial, Kronecker's theorem forces M(P) = 1.",
      },
      mount: (ctx) => mountMahlerMeasure(wrapCtx(ctx)),
    },
    {
      id: "liouville-transcendence",
      tier: "phd",
      icon: "🚀",
      title: "Liouville Transcendence Lab",
      prompt: "Add factorial terms ∑ 10^{-k!} and watch rational truncations smash past every 1/q^d bound!",
      speech: {
        en: "Add factorial terms to Liouville's constant and prove it is transcendental using rational approximations!",
        fr: "Ajoute des termes factoriels à la constante de Liouville pour démontrer sa transcendance !",
        zh: "不断加入阶乘幂次小数位，看它的有理截断怎样突破任何代数次数限制，成为第一个被证明的超越数！",
        yue: "不斷加入階乘次方小數位，睇佢嘅有理截斷點樣突破任何代數次數限制，成為第一個被證明嘅超越數！",
      },
      biggerIdea: {
        summary: "Liouville proved that algebraic numbers of degree d ≥ 2 satisfy |α − p/q| > c/q^d. By spacing 1s at decimal positions 1!, 2!, 3!, …, Liouville's constant L gets approximated closer than any 1/q^d!",
        formula: "L = ∑_{k=1}^∞ 10^{-k!} = 0.110001000000000000000001…",
        note: "Constructed in 1844 — the very first explicitly proven transcendental number!",
      },
      mount: (ctx) => mountLiouvilleTranscendence(wrapCtx(ctx)),
    },
    {
      id: "pade-rational-approximants",
      tier: "phd",
      icon: "📉",
      title: "Padé [m/n] vs Taylor",
      prompt: "Drag x past 1 and watch a [1/1] rational Padé fraction crush a degree-2 Taylor polynomial!",
      speech: {
        en: "Compare a degree-two Taylor polynomial with a Padé rational approximant beyond the radius of convergence!",
        fr: "Compare un polynôme de Taylor à un approximant rationnel de Padé bien au-delà de zéro !",
        zh: "拖动 x 向右移动，对比同阶的泰勒多项式与帕德有理逼近，看有理分式为什么精度高得多！",
        yue: "拖動 x 向右移動，對比同階嘅泰勒多項式同帕德有理逼近，睇下有理分式點解準咁多！",
      },
      biggerIdea: {
        summary: "A [m/n] Padé approximant P_m(x)/Q_n(x) matches the Taylor series of f(x) up to order x^{m+n}, but uses a rational denominator Q_n(x) that naturally captures poles and slows polynomial blow-up!",
        formula: "√(1+x) ≈ (1 + ¾x) / (1 + ¼x)   ·   e^x ≈ (1 + ½x) / (1 − ½x)",
        note: "Even at x = 2, (1 + 3/2)/(1 + 1/2) = 5/3 ≈ 1.667 vs √3 ≈ 1.732!",
      },
      mount: (ctx) => mountPadeApproximants(wrapCtx(ctx)),
    },
  ]);
})();
