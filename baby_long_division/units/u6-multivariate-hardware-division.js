/* Unit 6 · Multivariate Gröbner Bases & Hardware Division (MS, 8 chapters) */
(() => {
  const S = window.StemStudio;
  const H = window.LongDivShared;
  const G = window.StemEngines?.graph;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, panelBox, modInv } = H;

  // 6.1 Monomial Orders (Lex, GrLex, GRevLex)
  function mountMonomialOrders(ctx) {
    const terms = [
      { a: 3, b: 0, label: "x³" },
      { a: 2, b: 1, label: "x²y" },
      { a: 1, b: 2, label: "xy²" },
      { a: 0, b: 3, label: "y³" },
      { a: 2, b: 0, label: "x²" },
      { a: 0, b: 4, label: "y⁴" },
    ];
    let order = "lex"; // "lex" | "grlex" | "grevlex"
    let probe = { a: 2, b: 1 };

    const svg = ctx.svg("Multivariate monomial order lattice", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 92;
    const oy = 326;
    const unit = 56;

    const pHandle = ctx.handle(handleLayer, ox + probe.a * unit, oy - probe.b * unit, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag monomial exponent probe (a,b)" },
      onDrag: {
        onMove: (px, py) => {
          const na = clamp(Math.round((px - ox) / unit), 0, 4);
          const nb = clamp(Math.round((oy - py) / unit), 0, 4);
          if (na !== probe.a || nb !== probe.b) { probe = { a: na, b: nb }; ctx.sfx.pop(); render(); }
        },
      },
    });

    function cmpMonomial(u, v, ord) {
      if (ord === "lex") {
        if (u.a !== v.a) return u.a - v.a;
        return u.b - v.b;
      }
      const du = u.a + u.b;
      const dv = v.a + v.b;
      if (du !== dv) return du - dv;
      if (ord === "grlex") {
        if (u.a !== v.a) return u.a - v.a;
        return u.b - v.b;
      }
      // grevlex: total deg, then LAST non-zero diff negative -> smaller b wins
      return v.b - u.b;
    }

    function fmtMono(a, b) {
      if (a === 0 && b === 0) return "1";
      const xp = a === 0 ? "" : a === 1 ? "x" : `x^${a}`;
      const yp = b === 0 ? "" : b === 1 ? "y" : `y^${b}`;
      return xp + yp;
    }

    function render() {
      layer.replaceChildren();
      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });

      // Lattice grid 0..4 x 0..4
      for (let a = 0; a <= 4; a++) {
        for (let b = 0; b <= 4; b++) {
          if (a === probe.a && b === probe.b) continue;
          const x = ox + a * unit;
          const y = oy - b * unit;
          const cmp = cmpMonomial({ a, b }, probe, order);
          ctx.shape(layer, "circle", {
            cx: x,
            cy: y,
            r: cmp > 0 ? 7 : 5,
            fill: cmp > 0 ? "#38bdf8" : "#10b981",
            stroke: "var(--ink)",
            "stroke-width": 1.4,
          });
        }
      }
      ctx.shape(layer, "text", { x: 204, y: 360, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, "x-exponent a (0..4)");
      ctx.shape(layer, "text", { x: 46, y: 196, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, "y^b");

      // Right ranking panel
      ctx.shape(layer, "rect", { x: 358, y: 46, width: 236, height: 306, rx: 16, fill: "var(--surface)", stroke: "var(--line)", "stroke-width": 1.6 });
      const orderNames = { lex: "Lex", grlex: "GrLex", grevlex: "GRevLex" };
      ctx.shape(layer, "text", { x: 476, y: 74, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, `${orderNames[order] || order} Order (Top First)`);

      const all = [...terms, { a: probe.a, b: probe.b, label: `${fmtMono(probe.a, probe.b)} (Probe)`, isProbe: true }];
      all.sort((u, v) => cmpMonomial(v, u, order));
      all.forEach((t, idx) => {
        const ry = 104 + idx * 34;
        ctx.shape(layer, "rect", {
          x: 374,
          y: ry - 18,
          width: 204,
          height: 26,
          rx: 8,
          fill: t.isProbe ? "var(--ld-amber)" : idx === 0 ? "var(--ld-mint)" : "var(--surface-low)",
          stroke: t.isProbe ? "#d97706" : "var(--line)",
          "stroke-width": t.isProbe ? 1.8 : 1,
        });
        ctx.shape(layer, "text", { x: 476, y: ry, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: t.isProbe ? "var(--ld-amber-ink)" : "var(--ink)" }, `${idx + 1}. ${t.label}  (deg ${t.a + t.b})`);
      });

      moveHandle(pHandle, ox + probe.a * unit, oy - probe.b * unit);

      const lead = all[0];
      ctx.status(`${order.toUpperCase()}: Leading term is ${lead.label}; green dots ≺ probe ≺ blue dots.`, "good");
      addReadout(ctx, [
        ["Order", order.toUpperCase()],
        ["Probe", `${fmtMono(probe.a, probe.b)} (${probe.a},${probe.b})`, "var(--ld-amber-ink)"],
        ["Leader", lead.label, "var(--ld-mint-ink)"],
      ]);
    }

    const chips = ctx.chipGroup(
      [
        { value: "lex", label: "Lex" },
        { value: "grlex", label: "GrLex" },
        { value: "grevlex", label: "GRevLex" },
      ],
      order,
      (v) => { order = v; render(); },
    );
    ctx.controls.append(chips);

    render();
  }

  // 6.2 Multivariate Division Algorithm (Order Dependence!)
  function mountMultivariateDivision(ctx) {
    let swapOrder = false; // false: (xy-1, y^2-1), true: (y^2-1, xy-1)
    let step = 0;

    const svg = ctx.svg("Multivariate polynomial division order sensitivity", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const traces = !swapOrder
        ? {
            divTitle: "Divisors: g₁ = xy − 1,  g₂ = y² − 1",
            steps: [
              "LT(f) = x²y divisible by LT(g₁)=xy → q₁ += x; f₁ = xy² + x + y²",
              "LT(f₁) = xy² divisible by LT(g₁)=xy → q₁ += y; f₂ = x + y² + y",
              "LT(f₂) = y² divisible by LT(g₂)=y² → q₂ += 1; r = x + y + 1",
            ],
            q1: "x + y",
            q2: "1",
            rem: "x + y + 1",
          }
        : {
            divTitle: "Divisors SWAPPED: g₁ = y² − 1,  g₂ = xy − 1",
            steps: [
              "LT(f) = x²y (skip g₁=y²), divisible by g₂=xy → q₂ += x; f₁ = xy² + x + y²",
              "LT(f₁) = xy² divisible by LT(g₁)=y² → q₁ += x; f₂ = x² + x + y²",
              "x² not divisible → move x² to r! Then y² ÷ g₁ → r = x² + x + 1",
            ],
            q1: "x + 1",
            q2: "x",
            rem: "x² + x + 1",
          };

      step = clamp(step, 0, traces.steps.length);
      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `f(x, y) = x²y + xy² + y²  (GrLex)`);
      ctx.shape(layer, "text", { x: 320, y: 76, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: swapOrder ? "var(--ld-amber-ink)" : "var(--ld-blue-ink)" }, traces.divTitle);

      traces.steps.forEach((line, i) => {
        const active = i < step;
        const ry = 96 + i * 62;
        ctx.shape(layer, "rect", { x: 46, y: ry, width: 548, height: 48, rx: 12, fill: active ? "var(--ld-sky)" : "var(--surface)", stroke: active ? "#0284c7" : "var(--line)", "stroke-width": active ? 2 : 1.4 });
        ctx.shape(layer, "text", { x: 320, y: ry + 29, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: active ? "var(--ld-sky-ink)" : "var(--muted)" }, active ? line : `Step ${i + 1}: Click "Next Step →"`);
      });

      const done = step >= traces.steps.length;
      ctx.shape(layer, "rect", { x: 64, y: 292, width: 512, height: 64, rx: 14, fill: done ? (swapOrder ? "var(--ld-amber)" : "var(--ld-mint)") : "var(--surface)", stroke: done ? "#0f6e56" : "var(--line)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 322, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: done ? (swapOrder ? "var(--ld-amber-ink)" : "var(--ld-mint-ink)") : "var(--muted)" },
        done ? `Remainder r = ${traces.rem}  (q₁=${traces.q1}, q₂=${traces.q2})` : "Watch whether remainder changes when g₁ and g₂ swap!");
      ctx.shape(layer, "text", { x: 320, y: 344, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--muted)" },
        done ? "Notice x + y + 1 ≠ x² + x + 1 — non-Gröbner divisors give order-dependent remainders!" : "");

      ctx.status(done ? `Remainder = ${traces.rem} — swap (g₁,g₂) to see it change!` : `Step ${step}/3 of multivariate reduction`, done ? "good" : "");
      addReadout(ctx, [
        ["Order", swapOrder ? "(g₂, g₁)" : "(g₁, g₂)"],
        ["Quotients", done ? `(${traces.q1}, ${traces.q2})` : "Stepping…"],
        ["Remainder r", done ? traces.rem : "…", swapOrder ? "var(--ld-amber-ink)" : "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Next Step →", () => { step = Math.min(3, step + 1); if (step === 3) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("Swap (g₁ ↔ g₂)", () => { swapOrder = !swapOrder; step = 3; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("↺", () => { step = 0; ctx.sfx.whoosh(); render(); }, { ariaLabel: "Reset steps" }),
    ]);

    render();
  }

  // 6.3 S-Polynomials & Buchberger's Criterion
  function mountBuchbergerSpoly(ctx) {
    let stage = 0; // 0: start {g1=x^2-y, g2=xy-1}, 1: compute S(g1,g2), 2: add g3=x-y^2, 3: all S reduce to 0!

    const svg = ctx.svg("Buchberger S-polynomial completion", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, "Buchberger's Algorithm (Lex x ≻ y):  G₀ = { x² − y,  xy − 1 }");

      const cards = [
        {
          y: 74,
          title: "1. Compute S(g₁, g₂) = y·(x² − y) − x·(xy − 1)",
          body: "Cancels x²y! Leaves  S(g₁, g₂) = x − y²",
          on: stage >= 1,
          tone: "var(--ld-sky)",
        },
        {
          y: 146,
          title: "2. Reduce S(g₁, g₂) modulo {g₁, g₂}",
          body: "LT(x − y²) = x is divisible by NEITHER x² nor xy! Remainder ≠ 0 → Add g₃ = x − y²!",
          on: stage >= 2,
          tone: "var(--ld-amber)",
        },
        {
          y: 218,
          title: "3. Add g₄ = y³−1, replace {g₁,g₂} by {g₃,g₄} & verify S(g₃,g₄) → 0",
          body: "g₁=(x+y²)g₃+yg₄ & g₂=yg₃+g₄; LT(g₃)=x, LT(g₄)=y³ are coprime ⇒ S(g₃,g₄) → 0!",
          on: stage >= 3,
          tone: "var(--ld-mint)",
        },
      ];

      cards.forEach((c) => {
        ctx.shape(layer, "rect", { x: 46, y: c.y, width: 548, height: 58, rx: 14, fill: c.on ? c.tone : "var(--surface)", stroke: c.on ? "#0f6e56" : "var(--line)", "stroke-width": c.on ? 2 : 1.4 });
        ctx.shape(layer, "text", { x: 64, y: c.y + 22, "font-size": 12, "font-weight": 800, fill: "var(--muted)" }, c.title);
        ctx.shape(layer, "text", { x: 64, y: c.y + 44, "font-size": 11.5, "font-weight": 800, fill: "var(--ink)" }, c.on ? c.body : "Tap Next Buchberger Step →");
      });

      ctx.shape(layer, "rect", { x: 64, y: 292, width: 512, height: 64, rx: 14, fill: stage >= 3 ? "var(--ld-mint)" : "var(--surface)", stroke: stage >= 3 ? "#0f6e56" : "var(--line)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 320, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: stage >= 3 ? "var(--ld-mint-ink)" : "var(--ink)" },
        stage >= 3 ? "🌟 Reduced Gröbner Basis (Lex): { x − y²,  y³ − 1 }" : `Current Basis Size: ${stage >= 2 ? 3 : 2} generators`);
      ctx.shape(layer, "text", { x: 320, y: 342, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--muted)" }, "Buchberger's Criterion: G is Gröbner ⇔ ∀ gᵢ,gⱼ ∈ G, S(gᵢ,gⱼ) →_G 0.");

      ctx.status(stage >= 3 ? "🌟 All S-polynomials reduce to 0 — Gröbner basis complete!" : `Stage ${stage}/3: Cancel leading terms to uncover hidden generators`, stage >= 3 ? "good" : "");
      addReadout(ctx, [
        ["Basis |G|", stage >= 3 ? "Reduced {x−y², y³−1}" : stage >= 2 ? "3 polys" : "2 polys"],
        ["All S→0?", stage >= 3 ? "YES ✓" : "Not yet", stage >= 3 ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Next Buchberger Step →", () => { stage = Math.min(3, stage + 1); if (stage === 3) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("↺ Reset", () => { stage = 0; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 6.4 Barrett Modular Reduction
  function mountBarrettReduction(ctx) {
    const moduli = [7, 11, 13, 19];
    let n = 13;
    let x = 187;
    const k = 5; // 2^k = 32 > n; 2^(2k) = 1024

    const svg = ctx.svg("Barrett division-free modular reduction", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 156;
    const trackX1 = 576;
    const trackY = 52;

    const xHandle = ctx.handle(handleLayer, trackX0, trackY, {
      color: "#0284c7",
      r: 14,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag input integer x" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - trackX0) / (trackX1 - trackX0)) * 300), 10, 300);
          if (next !== x) { x = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const base2k = 1 << (2 * k); // 1024
      const mu = Math.floor(base2k / n);
      const qApprox = Math.floor((x * mu) / base2k);
      let r = x - qApprox * n;
      let subs = 0;
      while (r >= n) {
        r -= n;
        subs++;
      }

      panelBox(ctx, layer, 32, 32, 576, 40, { rx: 14 });
      ctx.shape(layer, "text", { x: 48, y: 57, "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, `x = ${x}`);
      ctx.shape(layer, "line", { x1: trackX0, y1: trackY, x2: trackX1, y2: trackY, stroke: "var(--line)", "stroke-width": 6, "stroke-linecap": "round" });
      moveHandle(xHandle, trackX0 + ((x - 10) / 290) * (trackX1 - trackX0), trackY);

      panelBox(ctx, layer, 32, 86, 576, 282, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 116, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Precomputed Constant: μ = ⌊2^{${2 * k}} / ${n}⌋ = ⌊1024 / ${n}⌋ = ${mu}`);

      const steps = [
        { title: "1. Multiply by μ (NO division!)", val: `x · μ = ${x} × ${mu} = ${x * mu}`, col: "var(--ld-sky)" },
        { title: `2. Bit-shift right by ${2 * k} (÷ 1024)`, val: `q̂ = (${x * mu}) >> ${2 * k} = ${qApprox}  (true q = ${Math.floor(x / n)})`, col: "var(--ld-amber)" },
        { title: "3. Subtract q̂·n & ≤2 corrections", val: `r = ${x} − ${qApprox}·${n} → ${subs} correction(s) → r = ${r}`, col: "var(--ld-mint)" },
      ];
      steps.forEach((st, i) => {
        const sy = 138 + i * 74;
        ctx.shape(layer, "rect", { x: 56, y: sy, width: 528, height: 58, rx: 14, fill: st.col, stroke: "#0f6e56", "stroke-width": 1.6 });
        ctx.shape(layer, "text", { x: 74, y: sy + 22, "font-size": 12.5, "font-weight": 800, fill: "var(--muted)" }, st.title);
        ctx.shape(layer, "text", { x: 74, y: sy + 44, "font-size": 14, "font-weight": 900, fill: "var(--ink)" }, st.val);
      });

      ctx.status(`🌟 ${x} mod ${n} = ${r} with 0 division instructions!`, "good");
      addReadout(ctx, [
        ["Modulus n", `${n} (μ = ${mu})`],
        ["True x ÷ n", `${Math.floor(x / n)} R ${x % n}`],
        ["Barrett q̂,r", `${qApprox}, ${r} (${subs} adj)`, "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, moduli.map((m) => ctx.btn(`mod ${m}`, () => { n = m; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" })));

    render();
  }

  // 6.5 Montgomery REDC Multiplication
  function mountMontgomeryRedc(ctx) {
    const mods = [11, 13, 17];
    let N = 13;
    const R = 16; // 2^4
    let a = 7;
    let b = 9;
    let step = 0;

    const svg = ctx.svg("Montgomery REDC hardware modular multiplication", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const Ninv = modInv(N, R);
      const Nprime = (R - Ninv) % R; // -N^-1 mod R
      const aBar = (a * R) % N;
      const bBar = (b * R) % N;
      const T = aBar * bBar;
      const m = ((T % R) * Nprime) % R;
      const tPlus = T + m * N;
      let u = tPlus >> 4;
      const reduced = u >= N;
      if (reduced) u -= N;
      const expected = ((a * b) * R) % N;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Montgomery REDC (R = 16, N = ${N}, N' = −N⁻¹ mod 16 = ${Nprime})`);
      ctx.shape(layer, "text", { x: 320, y: 76, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Encode: ā = ${a}·16 mod ${N} = ${aBar},  b̄ = ${b}·16 mod ${N} = ${bBar}  →  T = ${T}`);

      const rows = [
        { k: 1, title: "1. Cancel low 4 bits: m = (T mod 16)·N' mod 16", txt: `m = (${T % R} × ${Nprime}) mod 16 = ${m}`, col: "var(--ld-sky)" },
        { k: 2, title: "2. Add m·N so bottom 4 bits become 0000!", txt: `T + m·N = ${T} + ${m}·${N} = ${tPlus}  (divisible by 16!)`, col: "var(--ld-amber)" },
        { k: 3, title: "3. Free bit-shift >> 4 (÷ 16) + final check", txt: `u = ${tPlus} >> 4 = ${tPlus >> 4}${reduced ? ` − ${N} = ${u}` : ""}  ✓ (= (${a}·${b})·16 mod ${N})`, col: "var(--ld-mint)" },
      ];
      rows.forEach((r, idx) => {
        const active = step >= r.k;
        const ry = 98 + idx * 78;
        ctx.shape(layer, "rect", { x: 48, y: ry, width: 544, height: 62, rx: 14, fill: active ? r.col : "var(--surface)", stroke: active ? "#0f6e56" : "var(--line)", "stroke-width": active ? 2 : 1.4 });
        ctx.shape(layer, "text", { x: 66, y: ry + 24, "font-size": 12.5, "font-weight": 800, fill: "var(--muted)" }, r.title);
        ctx.shape(layer, "text", { x: 66, y: ry + 48, "font-size": 13.5, "font-weight": 900, fill: "var(--ink)" }, active ? r.txt : "Tap Step REDC →");
      });

      const done = step >= 3;
      ctx.status(done ? `🌟 REDC(ā·b̄) = ${u} = (${a}×${b})R mod ${N} with 0 divisions!` : `Step through Montgomery low-bit cancellation mod ${N}`, done ? "good" : "");
      addReadout(ctx, [
        ["a, b (mod N)", `${a}, ${b} (N=${N})`],
        ["ā·b̄ = T", `${aBar}×${bBar} = ${T}`],
        ["Result u", done ? `${u} (exact ${expected})` : "Stepping…", "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, mods.map((m) => ctx.btn(`N = ${m}`, () => { N = m; a = clamp(a, 1, N - 1); b = clamp(b, 1, N - 1); step = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("a + 1", () => { a = (a % (N - 1)) + 1; step = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("b + 1", () => { b = (b % (N - 1)) + 1; step = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("Step REDC →", () => { step = Math.min(3, step + 1); if (step === 3) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("↺", () => { step = 0; ctx.sfx.whoosh(); render(); }, { ariaLabel: "Reset REDC" }),
    ]);

    render();
  }

  // 6.6 Newton-Raphson Reciprocal Division (GraphWorkbench!)
  function mountNewtonReciprocal(ctx) {
    let d = 3;
    let iters = 3;

    if (!G) {
      ctx.status("Graph engine unavailable", "warn");
      return;
    }

    const wb = G.create(ctx, {
      ariaLabel: "Newton-Raphson reciprocal convergence workbench",
      domain: [0, 0.85],
      range: [-1.5, 3.5],
      axesOpts: { xLabel: "x", yLabel: "1/x − d" },
      handles: [
        { id: "x0", x: 0.2, y: 0, lockY: true, color: "#d97706", label: "x₀", pulse: true },
      ],
      fns: [
        {
          color: "#0284c7",
          detectAsymptotes: true,
          fn: (x) => (x <= 0.03 ? NaN : 1 / x - d),
        },
        {
          color: "#0f6e56",
          dash: "5 4",
          fn: () => 0,
        },
      ],
      onDraw: ({ ctx: c2, overlayLayer, map, state }) => {
        let cur = state.handles.x0.x;
        for (let i = 0; i < iters; i++) {
          const next = cur * (2 - d * cur);
          if (!Number.isFinite(next) || Math.abs(next) > 2) break;
          const sx1 = map.clampSvgX(map.toSvgX(cur));
          const sy1 = map.clampSvgY(map.toSvgY(clamp(1 / Math.max(0.03, cur) - d, -1.4, 3.4)));
          const sx2 = map.clampSvgX(map.toSvgX(clamp(next, 0, 0.85)));
          const sy0 = map.toSvgY(0);
          c2.shape(overlayLayer, "line", { x1: sx1, y1: sy1, x2: sx2, y2: sy0, stroke: "#d97706", "stroke-width": 2.2 });
          c2.shape(overlayLayer, "circle", { cx: sx2, cy: sy0, r: 4.5, fill: "#0f6e56" });
          cur = next;
        }
      },
      onEval: (state) => {
        let cur = state.handles.x0.x;
        const seq = [cur];
        for (let i = 0; i < iters; i++) {
          cur = cur * (2 - d * cur);
          seq.push(cur);
        }
        const finalX = seq[seq.length - 1];
        const target = 1 / d;
        const err = Math.abs(finalX - target);
        const conv = state.handles.x0.x > 0 && state.handles.x0.x < 2 / d;
        return {
          status: conv ? `Converged to ${finalX.toFixed(5)} (1/${d}=${target.toFixed(5)}, err=${err.toExponential(1)})` : `Outside (0, ${(2 / d).toFixed(2)}) — Newton diverges!`,
          tone: conv && err < 1e-3 ? "good" : conv ? "" : "warn",
          readout: [
            ["Divisor d", `${d} (1/d = ${target.toFixed(4)})`],
            ["Guess x₀", state.handles.x0.x.toFixed(3)],
            [`x_${iters}`, Number.isFinite(finalX) ? finalX.toFixed(5) : "Diverged", conv ? "var(--ld-mint-ink)" : "var(--ld-red-ink)"],
          ],
        };
      },
    });

    ctrlRow(ctx, [2, 3, 4, 5].map((dv) => ctx.btn(`d = ${dv}`, () => { d = dv; wb.render(); }, { className: "ld-btn-sky" })));
    ctrlRow(ctx, [1, 2, 3, 4].map((k) => ctx.btn(`${k} iter`, () => { iters = k; wb.render(); }, { className: "ld-btn-mint" })));
  }

  // 6.7 Goldschmidt Parallel Division
  function mountGoldschmidtDivision(ctx) {
    let N = 0.72;
    let D = 0.8;
    let stage = 0; // 0..4

    const svg = ctx.svg("Goldschmidt parallel pipeline division", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const rows = [{ k: 0, n: N, d: D, f: 2 - D }];
      let nCur = N, dCur = D;
      for (let k = 1; k <= 4; k++) {
        const f = 2 - dCur;
        nCur = nCur * f;
        dCur = dCur * f;
        rows.push({ k, n: nCur, d: dCur, f: 2 - dCur });
      }
      const cur = rows[stage];
      const exact = N / D;

      panelBox(ctx, layer, 26, 26, 588, 348, { fill: "var(--ld-svg-panel)" });
      ctx.shape(layer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Goldschmidt Pipeline: N₀=${N.toFixed(2)}, D₀=${D.toFixed(2)}  (Exact N/D = ${exact.toFixed(6)})`);

      rows.slice(0, stage + 1).forEach((r, idx) => {
        const ry = 76 + idx * 54;
        const doneRow = Math.abs(r.d - 1) < 1e-6;
        ctx.shape(layer, "rect", { x: 46, y: ry, width: 548, height: 44, rx: 12, fill: doneRow ? "var(--ld-mint)" : "var(--surface)", stroke: doneRow ? "#0f6e56" : "var(--line)", "stroke-width": doneRow ? 2.2 : 1.4 });
        ctx.shape(layer, "text", { x: 320, y: ry + 27, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: doneRow ? "var(--ld-mint-ink)" : "var(--ink)" },
          `Stage ${r.k}:  N_${r.k} = ${r.n.toFixed(6)}   |   D_${r.k} = ${r.d.toFixed(6)}   |   F_${r.k} = 2−D = ${r.f.toFixed(4)}`);
      });

      ctx.status(stage >= 4 ? `🌟 D₄ ≈ 1.000000 → N₄ = ${cur.n.toFixed(6)}!` : `Stage ${stage}/4: Multiply BOTH N & D by (2 − Dₖ) in parallel!`, stage >= 4 ? "good" : "");
      addReadout(ctx, [
        ["Input", `${N.toFixed(2)} / ${D.toFixed(2)} = ${exact.toFixed(5)}`],
        [`D_${stage}`, cur.d.toFixed(6), Math.abs(cur.d - 1) < 1e-4 ? "var(--ld-mint-ink)" : "var(--ld-amber-ink)"],
        [`N_${stage}`, cur.n.toFixed(6), "var(--ld-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("0.72/0.80", () => { N = 0.72; D = 0.8; stage = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-sky" }),
      ctx.btn("0.63/0.70", () => { N = 0.63; D = 0.7; stage = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-amber" }),
      ctx.btn("0.55/0.65", () => { N = 0.55; D = 0.65; stage = 0; ctx.sfx.pop(); render(); }, { className: "ld-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Next Cycle →", () => { stage = Math.min(4, stage + 1); if (stage === 4) ctx.sfx.win(); else ctx.sfx.pop(); render(); }, { primary: true }),
      ctx.btn("↺", () => { stage = 0; ctx.sfx.whoosh(); render(); }, { ariaLabel: "Reset pipeline" }),
    ]);

    render();
  }

  // 6.8 Fast Big-Int Division Scaling (GraphWorkbench!)
  function mountKaratsubaNewtonBigdiv(ctx) {
    if (!G) {
      ctx.status("Graph engine unavailable", "warn");
      return;
    }

    const wb = G.create(ctx, {
      ariaLabel: "Big integer division scaling curves",
      domain: [1, 100],
      range: [0, 11800],
      axesOpts: { xLabel: "limbs n", yLabel: "ops", yStep: 2500 },
      handles: [
        { id: "n", x: 50, y: 0, lockY: true, color: "#0f6e56", label: "n", pulse: true },
      ],
      fns: [
        { color: "#dc2626", fn: (n) => n * n },
        { color: "#d97706", fn: (n) => 2.5 * Math.pow(Math.max(1, n), 1.585) },
        { color: "#0f6e56", fn: (n) => 12 * n * Math.log2(Math.max(2, n)) },
      ],
      onDraw: ({ ctx: c2, overlayLayer, map, state }) => {
        const n = clamp(state.handles.n.x, 1, 100);
        const sx = map.toSvgX(n);
        c2.shape(overlayLayer, "line", { x1: sx, y1: map.rect.y, x2: sx, y2: map.rect.y + map.rect.h, stroke: "#0f6e56", "stroke-width": 2, "stroke-dasharray": "4 3" });
      },
      onEval: (state) => {
        const n = Math.max(1, Math.round(state.handles.n.x));
        const tSchool = n * n;
        const tKara = Math.round(2.5 * Math.pow(n, 1.585));
        const tFft = Math.round(12 * n * Math.log2(Math.max(2, n)));
        return {
          status: `At n=${n} limbs: Schoolbook=${tSchool}, Karatsuba=${tKara}, FFT=${tFft}`,
          tone: tFft < tSchool ? "good" : "",
          readout: [
            ["Limbs n", `${n}`],
            ["School O(n²)", `${tSchool}`, "var(--ld-red-ink)"],
            ["Kara O(n^1.58)", `${tKara}`, "var(--ld-amber-ink)"],
            ["FFT O(n log n)", `${tFft}`, "var(--ld-mint-ink)"],
          ],
        };
      },
    });

    ctrlRow(ctx, [16, 32, 64, 96].map((nv) => ctx.btn(`n=${nv}`, () => { wb.getState().handles.n.x = nv; wb.render(); }, { className: "ld-btn-sky" })));
  }

  S.registerUnit("long_division", "u6-multivariate-hardware-division", [
    {
      id: "multivariate-monomial-orders",
      tier: "ms",
      icon: "📊",
      title: "Monomial Orders (Lex/GrLex)",
      prompt: "Switch Lex, GrLex, and GRevLex and drag the exponent probe (a, b) to re-order terms!",
      speech: {
        en: "In multiple variables, you must pick a monomial order like Lex or Graded Reverse Lex before dividing!",
        fr: "À plusieurs variables, il faut choisir un ordre monomial comme Lex ou GRevLex avant de diviser !",
        zh: "在多元多项式里，做除法前必须先规定单项式序，比如字典序、分次字典序或分次逆字典序！",
        yue: "喺多元多項式入面，做除法之前一定要先揀好單項式序，例如字典序或者分次逆字典序！",
      },
      biggerIdea: {
        summary: "Unlike univariate polynomials, x²y vs xy² have no single built-in order! A valid monomial order ≻ must be a well-ordering compatible with multiplication: if m₁ ≻ m₂ then m₁·t ≻ m₂·t.",
        formula: "Lex: compare (a₁,b₁) lexicographically · GrLex: degree first, then Lex",
        note: "Drag P(a,b) around the lattice and flip between Lex, GrLex, and GRevLex!",
      },
      mount: (ctx) => mountMonomialOrders(wrapCtx(ctx)),
    },
    {
      id: "multivariate-poly-division",
      tier: "ms",
      icon: "🧩",
      title: "Multivariate Division (g₁,g₂)",
      prompt: "Divide f(x, y) by (g₁, g₂) and swap divisor order to watch the remainder CHANGE!",
      speech: {
        en: "Swapping the order of two non-Gröbner divisors can produce two completely different remainders!",
        fr: "Échanger l'ordre de deux diviseurs qui ne forment pas une base de Gröbner change le reste !",
        zh: "如果除式组不是格罗布纳基，调换两个除式的先后顺序，竟会算出完全不同的余式！",
        yue: "如果除式組唔係 Gröbner 基，調轉兩個除式嘅次序竟然會計出唔同餘式！",
      },
      biggerIdea: {
        summary: "In 1 variable, remainder is unique. In 2+ variables, dividing by a plain list (g₁, g₂) depends on which divisor you check first! That failure of uniqueness motivated Buchberger's Gröbner bases.",
        formula: "f = q₁g₁ + q₂g₂ + r   (r not unique unless {g₁,g₂} is Gröbner!)",
        note: "Click Swap (g₁ ↔ g₂) and watch x + y + 1 jump to x² + x + 1!",
      },
      mount: (ctx) => mountMultivariateDivision(wrapCtx(ctx)),
    },
    {
      id: "buchberger-s-polynomials",
      tier: "ms",
      icon: "⚡",
      title: "S-Polys & Buchberger",
      prompt: "Cancel leading terms with S(g₁, g₂) and complete a Gröbner basis!",
      speech: {
        en: "Cancel leading monomials between two generators to form their S-polynomial and uncover missing basis members!",
        fr: "Annule les termes dominants de deux générateurs avec le S-polynôme pour compléter la base de Gröbner !",
        zh: "用两个生成元的首项互相消元构造 S-多项式，把漏掉的余项补进生成元，就得到格罗布纳基！",
        yue: "將兩個生成元嘅首項互相消元砌出 S-多項式，補返漏低嘅餘項就完成 Gröbner 基！",
      },
      biggerIdea: {
        summary: "S(f, g) cancels the least common multiple of LT(f) and LT(g). Whenever S(f, g) reduces to a nonzero remainder r modulo G, adding r to G kills that ambiguity until all S-polys reduce to 0!",
        formula: "S(f, g) = (L / LT(f))·f − (L / LT(g))·g,   L = lcm(LM(f), LM(g))",
        note: "Step through how {x²−y, xy−1} reveals {x−y², y³−1}!",
      },
      mount: (ctx) => mountBuchbergerSpoly(wrapCtx(ctx)),
    },
    {
      id: "barrett-reduction-lab",
      tier: "ms",
      icon: "💻",
      title: "Barrett Modular Reduction",
      prompt: "Drag x to replace slow hardware division with precomputed μ multiplication + bit shift!",
      speech: {
        en: "Precompute an inverse constant once, then reduce modulo n using only multiplications, shifts, and subtractions!",
        fr: "Précalcule une constante inverse, puis réduis modulo n sans aucune instruction de division !",
        zh: "提前算好倒数常数 μ，就能只靠乘法、位移和最多两次减法完成高速取模！",
        yue: "預先計好倒數常數 μ，就可以淨係用乘法、移位同埋最多兩次減法完成高速取模！",
      },
      biggerIdea: {
        summary: "Integer division takes dozens of CPU cycles, while multiplication and bit-shifts take 1–3 cycles. Barrett's algorithm precomputes μ = ⌊2^{2k}/n⌋ so x mod n needs zero divisions!",
        formula: "q̂ = ⌊(x · μ) / 2^{2k}⌋   ⇒   0 ≤ x − q̂·n < 3n",
        note: "Drag x across [10, 300] and see that at most 2 subtractions finish the mod!",
      },
      mount: (ctx) => mountBarrettReduction(wrapCtx(ctx)),
    },
    {
      id: "montgomery-multiplication",
      tier: "ms",
      icon: "🔐",
      title: "Montgomery REDC Domain",
      prompt: "Step through low-bit cancellation + bit shift to divide by R = 2^k modulo N!",
      speech: {
        en: "Montgomery reduction adds a multiple of N to zero out low bits so division by two to the k becomes a free shift!",
        fr: "La réduction de Montgomery annule les bits faibles pour remplacer la division par un simple décalage binaire !",
        zh: "蒙哥马利约减巧用加上 N 的倍数把低位清零，让除以 2 的 k 次方变成免费的右移操作！",
        yue: "蒙哥馬利約減巧妙咁加 N 嘅倍數將低位清零，令除以 2^k 變成零成本右移！",
      },
      biggerIdea: {
        summary: "Used inside TLS, RSA, and elliptic-curve cryptography! Adding m·N to T makes the lower k bits all zero without changing the residue mod N, turning division by R = 2^k into an instant bit-shift!",
        formula: "REDC(T) = (T + ((T·N') mod R)·N) / R  ≡  T·R⁻¹ (mod N)",
        note: "Watch how m·N turns the bottom 4 bits of T + m·N into a multiple of 16!",
      },
      mount: (ctx) => mountMontgomeryRedc(wrapCtx(ctx)),
    },
    {
      id: "newton-raphson-reciprocal",
      tier: "ms",
      icon: "🎯",
      title: "Newton-Raphson Reciprocal",
      prompt: "Drag initial guess x₀ and watch xₙ₊₁ = xₙ(2 − d·xₙ) double its digits each step!",
      speech: {
        en: "Newton's method finds one over d using only multiplications, doubling accurate digits on every iteration!",
        fr: "La méthode de Newton calcule l'inverse de d sans division, en doublant la précision à chaque étape !",
        zh: "牛顿迭代法只用乘法就能逼近 1 除以 d，而且每步迭代有效数字翻倍！",
        yue: "牛頓迭代法淨係用乘法就可以逼近 1 除以 d，每步有效數字仲會翻倍！",
      },
      biggerIdea: {
        summary: "Applying Newton's root-finder to f(x) = 1/x − d gives xₙ₊₁ = xₙ(2 − d·xₙ) — no division anywhere! Error satisfies eₙ₊₁ = d·eₙ², converging quadratically whenever 0 < x₀ < 2/d.",
        formula: "1 − d·xₙ₊₁ = (1 − d·xₙ)²",
        note: "Drag x₀ past 2/d to see the iteration blow up instead of converging!",
      },
      mount: (ctx) => mountNewtonReciprocal(wrapCtx(ctx)),
    },
    {
      id: "goldschmidt-parallel-div",
      tier: "ms",
      icon: "🚀",
      title: "Goldschmidt Pipeline Div",
      prompt: "Drive denominator Dₖ → 1 and numerator Nₖ → N/D in parallel FPU multipliers!",
      speech: {
        en: "Multiply both numerator and denominator by the same factor F so the denominator rushes to one!",
        fr: "Multiplie numérateur et dénominateur en parallèle par le même facteur pour faire tendre le dénominateur vers un !",
        zh: "把分子和分母同时乘以相同的因子 2 减 D_k，分母迅速趋近于 1，分子就是商！",
        yue: "將分子同分母一齊乘相同嘅因子 (2 − D_k)，分母好快變成 1，分子就係商！",
      },
      biggerIdea: {
        summary: "Unlike Newton-Raphson (which computes 1/D first and then multiplies by N), Goldschmidt updates Nₖ₊₁ = Nₖ·Fₖ and Dₖ₊₁ = Dₖ·Fₖ simultaneously in two parallel hardware multipliers!",
        formula: "Dₖ = 1 − ε^{2^k} → 1   ⇒   Nₖ → N / D",
        note: "Notice D₄ hits 1.000000 in just 4 pipeline cycles!",
      },
      mount: (ctx) => mountGoldschmidtDivision(wrapCtx(ctx)),
    },
    {
      id: "karatsuba-newton-bigdiv",
      tier: "ms",
      icon: "🧮",
      title: "Fast Big-Int Division Scaling",
      prompt: "Drag bit-length n to compare O(n²) schoolbook vs O(M(n)) Newton big-int division!",
      speech: {
        en: "Slide the limb count right to see why huge-number division drops from quadratic time to nearly linear time!",
        fr: "Déplace le nombre de chiffres pour voir la division de grands entiers passer du quadratique au quasi-linéaire !",
        zh: "拖动大整数长度滑块，对比传统竖式 O(n²) 与牛顿—FFT 除法接近线性的惊人差距！",
        yue: "拖動大整數長度滑塊，對比傳統直式 O(n²) 同牛頓—FFT 除法接近線性嘅巨大差距！",
      },
      biggerIdea: {
        summary: "Using Newton-Raphson reciprocal in power-of-2 precision, dividing two n-limb numbers costs only O(M(n)) — the exact same asymptotic time as multiplying two n-limb numbers!",
        formula: "T_div(n) = O(M(n))  (Schoolbook O(n²) → Karatsuba O(n^{1.585}) → FFT O(n log n))",
        note: "Drag n from 16 to 96 limbs and compare the 3 scaling curves!",
      },
      mount: (ctx) => mountKaratsubaNewtonBigdiv(wrapCtx(ctx)),
    },
  ]);
})();
