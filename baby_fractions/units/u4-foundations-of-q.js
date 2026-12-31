/* Unit 4 · Number Theory & Foundations (UG): 9 chapters including 2 existing anchors. */
(() => {
  const S = window.StemStudio;
  const G = window.StemEngines.graph;
  const Geom = window.StemEngines.geometry;
  const F = window.FractionsShared;
  const { C, clamp, wrapCtx, moveHandle, addReadout, ctrlRow, gcd, reduceFrac, panel, makeClickable } = F;

  // 1. UG: Farey Sequence & Mediant Explorer (Existing)
  function mountFareyMediant(ctx) {
    let seq = [
      { p: 0, q: 1 },
      { p: 1, q: 2 },
      { p: 1, q: 1 },
    ];
    let lastSpawned = "1/2";

    const svg = ctx.svg("Farey sequence mediant explorer", "0 0 640 400");
    ctx.stage.append(svg);
    const lineLayer = ctx.shape(svg, "g", {});

    function buildFarey(n) {
      const list = [{ p: 0, q: 1 }];
      let a = 0, b = 1, c = 1, d = n;
      while (c <= n) {
        const k = Math.floor((n + b) / d);
        const na = c, nb = d;
        const nc = k * c - a, nd = k * d - b;
        list.push({ p: na, q: nb });
        a = na; b = nb; c = nc; d = nd;
      }
      return list;
    }

    function render() {
      lineLayer.replaceChildren();
      ctx.shape(lineLayer, "rect", { x: 34, y: 34, width: 572, height: 332, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });

      const x0 = 64, x1 = 576, ry = 178;
      ctx.shape(lineLayer, "line", { x1: x0, y1: ry, x2: x1, y2: ry, stroke: "var(--ink)", "stroke-width": 2.6 });

      seq.forEach((f, idx) => {
        const fx = x0 + (f.p / f.q) * (x1 - x0);
        const isLast = `${f.p}/${f.q}` === lastSpawned;
        ctx.shape(lineLayer, "circle", { cx: fx, cy: ry, r: isLast ? 10 : 7, fill: isLast ? "#10b981" : "#0284c7", stroke: "#ffffff", "stroke-width": 2 });
        const labelY = idx % 2 === 0 ? ry - 26 : ry + 34;
        ctx.shape(lineLayer, "line", { x1: fx, y1: ry, x2: fx, y2: idx % 2 === 0 ? ry - 16 : ry + 16, stroke: "var(--muted)", "stroke-width": 1.4 });
        if (seq.length <= 15 || idx % 2 === 0 || isLast) {
          ctx.shape(lineLayer, "text", { x: fx, y: labelY, "text-anchor": "middle", "font-size": seq.length > 12 ? 11 : 13, "font-weight": 800, fill: "var(--ink)" }, `${f.p}/${f.q}`);
        }

        if (idx < seq.length - 1 && seq.length < 15) {
          const g = seq[idx + 1];
          const gx = x0 + (g.p / g.q) * (x1 - x0);
          const mx = (fx + gx) / 2;
          const my = 276;
          const med = { p: f.p + g.p, q: f.q + g.q };
          const btn = ctx.shape(lineLayer, "g", {});
          ctx.shape(btn, "rect", { x: mx - 22, y: my - 15, width: 44, height: 30, rx: 12, fill: "#fef3c7", stroke: "#d97706", "stroke-width": 1.6 });
          ctx.shape(btn, "text", { x: mx, y: my + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#92400e" }, `${med.p}/${med.q}`);
          makeClickable(btn, () => {
            seq.splice(idx + 1, 0, med);
            lastSpawned = `${med.p}/${med.q}`;
            ctx.sfx.chime();
            render();
          }, `Insert mediant ${med.p}/${med.q}`);
        }
      });

      ctx.shape(lineLayer, "text", { x: 320, y: 74, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--accent)" }, "Tap any amber mediant pill (a+c)/(b+d) between neighbors!");

      const p0 = seq[0], p1 = seq[1];
      const det = p1.p * p0.q - p0.p * p1.q;
      ctx.status(`Last spawned: ${lastSpawned} · Count = ${seq.length} · Neighbor det = ${det}`, "good");
      addReadout(ctx, [
        ["Fractions", String(seq.length)],
        ["Last Mediant", lastSpawned, "var(--fr-c-green)"],
        ["bc − ad", `${det} (unimodular!)`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("F₂", () => { seq = buildFarey(2); lastSpawned = "1/2"; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("F₃", () => { seq = buildFarey(3); lastSpawned = "1/3"; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("F₄", () => { seq = buildFarey(4); lastSpawned = "1/4"; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
      ctx.btn("F₅", () => { seq = buildFarey(5); lastSpawned = "2/5"; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("↺ Reset", () => { seq = [{ p: 0, q: 1 }, { p: 1, q: 2 }, { p: 1, q: 1 }]; lastSpawned = "1/2"; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 2. UG: Ford Circles Tangency (Existing)
  function mountFordCircles(ctx) {
    let center = 0.5;
    let zoom = 1;
    let picked = { p: 1, q: 2 };

    const svg = ctx.svg("Ford circles tangency explorer", "0 0 640 400");
    ctx.stage.append(svg);
    const circleLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 46, x1 = 594, baseY = 336;
    const hCenter = ctx.handle(handleLayer, 320, baseY, {
      color: "#c2410c",
      r: 13,
      hitR: 24,
      label: "⌖",
      pulse: true,
      attrs: { "aria-label": "Pan along [0, 1]" },
      onDrag: { onMove: (px) => { center = clamp((px - x0) / (x1 - x0), 0.05, 0.95); render(); } },
    });

    function render() {
      circleLayer.replaceChildren();
      ctx.shape(circleLayer, "rect", { x: 34, y: 34, width: 572, height: 332, rx: 22, fill: "var(--surface-low)", stroke: "var(--line)", "stroke-width": 1.6 });

      const span = 1 / zoom;
      const lo = clamp(center - span / 2, 0, 1 - span);
      const hi = lo + span;
      const toX = (val) => x0 + ((val - lo) / span) * (x1 - x0);
      const pxScale = (x1 - x0) / span;

      ctx.shape(circleLayer, "line", { x1: x0, y1: baseY, x2: x1, y2: baseY, stroke: "var(--ink)", "stroke-width": 2.4 });

      const maxQ = zoom >= 4 ? 14 : zoom >= 2 ? 10 : 8;
      for (let q = 1; q <= maxQ; q++) {
        for (let p = 0; p <= q; p++) {
          if (p > 0 && gcd(p, q) !== 1) continue;
          const val = p / q;
          if (val < lo - 0.1 || val > hi + 0.1) continue;
          const r = (1 / (2 * q * q)) * pxScale;
          if (r < 2.5) continue;
          const cx = toX(val);
          const cy = baseY - r;
          if (cx - r < 34 || cx + r > 606 || cy - r < 34) continue;
          const isPicked = picked.p === p && picked.q === q;
          const isTangent = Math.abs(picked.p * q - p * picked.q) === 1;

          const cNode = ctx.shape(circleLayer, "circle", {
            cx,
            cy,
            r,
            fill: isPicked ? "#fbbf24" : isTangent ? "#a7f3d0" : "#bae6fd",
            "fill-opacity": 0.72,
            stroke: isPicked ? "#92400e" : isTangent ? "#0f6e56" : "#0284c7",
            "stroke-width": isPicked ? 2.8 : 1.6,
          });
          makeClickable(cNode, () => {
            picked = { p, q };
            center = p / q;
            ctx.sfx.chime();
            render();
          }, `Select Ford circle ${p}/${q}`);
          if (r >= 15) {
            ctx.shape(circleLayer, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": Math.min(15, r * 0.52), "font-weight": 800, fill: "#0f172a", "pointer-events": "none" }, `${p}/${q}`);
          }
        }
      }

      moveHandle(hCenter, x0 + center * (x1 - x0), baseY);

      ctx.status(`Selected ${picked.p}/${picked.q} (r = 1/${2 * picked.q * picked.q}). Mint circles kiss it!`, "good");
      addReadout(ctx, [
        ["Selected", `${picked.p}/${picked.q}`, "var(--fr-c-amber)"],
        ["Circle Radius", `1 / ${2 * picked.q * picked.q}`],
        ["Zoom", `${zoom}×`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("1×", () => { zoom = 1; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("2×", () => { zoom = 2; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("4×", () => { zoom = 4; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("8×", () => { zoom = 8; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
    ]);

    render();
  }

  // 3. UG: Field of Fractions Equivalence Rays in Z x Z+
  function mountFieldOfFractions(ctx) {
    let sel = { p: 1, q: 2 };

    const svg = ctx.svg("Equivalence class rays in integer lattice", "0 0 640 400");
    ctx.stage.append(svg);
    const latLayer = ctx.shape(svg, "g", {});

    const ox = 86, oy = 328, step = 48;

    function render() {
      latLayer.replaceChildren();
      panel(ctx, latLayer);

      const red = reduceFrac(sel.p, sel.q);
      ctx.shape(latLayer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Equivalence Class [${sel.p}/${sel.q}] = { (${red.p}k, ${red.q}k) } along one ray!`);

      // Axes
      ctx.shape(latLayer, "line", { x1: ox, y1: oy, x2: ox + 9 * step, y2: oy, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(latLayer, "line", { x1: ox, y1: oy, x2: ox, y2: oy - 5.5 * step, stroke: "var(--ink)", "stroke-width": 2 });

      // Ray from (0,0) through (sel.p, sel.q)
      const rayScale = Math.min(8.4 / Math.max(0.1, sel.p), 5.1 / sel.q);
      ctx.shape(latLayer, "line", {
        x1: ox,
        y1: oy,
        x2: ox + sel.p * rayScale * step,
        y2: oy - sel.q * rayScale * step,
        stroke: "#0f6e56",
        "stroke-width": 3,
        "stroke-dasharray": "6 4",
      });

      for (let q = 1; q <= 5; q++) {
        for (let p = 0; p <= 8; p++) {
          const px = ox + p * step;
          const py = oy - q * step;
          const equiv = p * sel.q === q * sel.p;
          const isPicked = p === sel.p && q === sel.q;
          const isPrim = p === red.p && q === red.q;
          const g = ctx.shape(latLayer, "g", {});
          ctx.shape(g, "circle", {
            cx: px,
            cy: py,
            r: isPicked ? 13 : equiv ? 10 : 6,
            fill: isPicked ? "#f59e0b" : equiv ? "#10b981" : "var(--surface)",
            stroke: isPrim ? "var(--ink)" : "var(--line-strong)",
            "stroke-width": isPrim ? 2.4 : 1.4,
          });
          if (equiv) {
            ctx.shape(g, "text", { x: px, y: py - 14, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: "var(--fr-c-green)" }, `${p}/${q}`);
          }
          makeClickable(g, () => {
            sel = { p, q };
            ctx.sfx.chime();
            render();
          }, `Select lattice pair (${p}, ${q})`);
        }
      }

      ctx.shape(latLayer, "text", { x: ox - 16, y: oy - 130, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--muted)", transform: `rotate(-90 ${ox - 16} ${oy - 130})` }, "Denominator q");
      ctx.shape(latLayer, "text", { x: ox + 210, y: oy + 28, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--muted)" }, "Numerator p");

      ctx.status(`Tap any dot (p, q)! Every green dot on the ray satisfies p·${sel.q} = q·${sel.p}.`, "good");
      addReadout(ctx, [
        ["Picked Pair", `(${sel.p}, ${sel.q})`],
        ["Representative", `${red.p}/${red.q}`, "var(--fr-c-green)"],
        ["Relation", `${sel.p}·${red.q} = ${sel.q}·${red.p}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("(1, 2)", () => { sel = { p: 1, q: 2 }; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("(2, 3)", () => { sel = { p: 2, q: 3 }; ctx.sfx.pop(); render(); }, { className: "fr-btn-mint" }),
      ctx.btn("(3, 2)", () => { sel = { p: 3, q: 2 }; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
    ]);

    render();
  }

  // 4. UG: Dedekind Cuts on Q
  function mountDedekindCuts(ctx) {
    const targets = [
      { label: "√2 ≈ 1.4142", sq: 2, val: Math.SQRT2 },
      { label: "√3 ≈ 1.7321", sq: 3, val: Math.sqrt(3) },
      { label: "3/2 = 1.5000", sq: 2.25, val: 1.5 },
    ];
    let tIdx = 0;
    let knife = 1.35;

    const svg = ctx.svg("Dedekind cuts on rational line", "0 0 640 400");
    ctx.stage.append(svg);
    const cutLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const x0 = 64, x1 = 576, ly = 198;
    const toX = (v) => x0 + ((v - 1.0) / 1.0) * (x1 - x0);
    const hKnife = ctx.handle(handleLayer, toX(knife), ly, {
      color: "#7c3aed",
      r: 14,
      hitR: 24,
      label: "✂",
      pulse: true,
      attrs: { "aria-label": "Drag Dedekind cut knife on [1, 2]" },
      onDrag: {
        onMove: (px) => {
          knife = clamp(1.0 + ((px - x0) / (x1 - x0)) * 1.0, 1.02, 1.98);
          render();
        },
      },
    });

    function render() {
      cutLayer.replaceChildren();
      panel(ctx, cutLayer);

      const tgt = targets[tIdx];
      const kx = toX(knife);
      const exact = Math.abs(knife - tgt.val) < 0.02;

      ctx.shape(cutLayer, "text", { x: 320, y: 60, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `Dedekind Cut for ${tgt.label} inside ℚ ∩ [1, 2]`);

      // Shaded lower set L and upper set U
      ctx.shape(cutLayer, "rect", { x: x0, y: ly - 32, width: kx - x0, height: 64, rx: 10, fill: "#fde68a", "fill-opacity": 0.7 });
      ctx.shape(cutLayer, "rect", { x: kx, y: ly - 32, width: x1 - kx, height: 64, rx: 10, fill: "#bae6fd", "fill-opacity": 0.7 });
      ctx.shape(cutLayer, "line", { x1: x0, y1: ly, x2: x1, y2: ly, stroke: "var(--ink)", "stroke-width": 2.4 });

      // Sample unique reduced rationals r in [1, 2] with q <= 7
      const seenR = new Set();
      let labelIdx = 0;
      for (let q = 1; q <= 7; q++) {
        for (let p = q; p <= 2 * q; p++) {
          if (gcd(p, q) !== 1 && p !== q && p !== 2 * q) continue;
          const r = p / q;
          const key = r.toFixed(6);
          if (seenR.has(key)) continue;
          seenR.add(key);
          const rx = toX(r);
          const inLower = r * r < tgt.sq;
          ctx.shape(cutLayer, "circle", { cx: rx, cy: ly, r: 5.5, fill: inLower ? "#d97706" : "#0284c7", stroke: "#ffffff", "stroke-width": 1.2 });
          if (q <= 3) {
            const labelY = labelIdx % 2 === 0 ? ly - 42 : ly + 50;
            labelIdx++;
            ctx.shape(cutLayer, "text", { x: rx, y: labelY, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--ink)" }, `${p}/${q}`);
          }
        }
      }

      ctx.shape(cutLayer, "line", { x1: kx, y1: 112, x2: kx, y2: 280, stroke: exact ? "#0f6e56" : "#7c3aed", "stroke-width": 3, "stroke-dasharray": "5 4" });
      moveHandle(hKnife, kx, ly);

      ctx.shape(cutLayer, "text", { x: 170, y: 294, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--fr-c-amber)" }, `Lower Set L: r² < ${tgt.sq}`);
      ctx.shape(cutLayer, "text", { x: 470, y: 294, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--fr-c-blue)" }, `Upper Set U: r² ≥ ${tgt.sq}`);
      ctx.shape(cutLayer, "text", { x: 320, y: 342, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: exact ? "var(--accent)" : "var(--muted)" }, exact ? `🌟 Clean cut! No rational number sits in the gap for √2 or √3!` : `Knife at ${knife.toFixed(3)} (knife² = ${(knife * knife).toFixed(3)} vs ${tgt.sq})`);

      ctx.status(exact ? `🌟 Dedekind cut pins ${tgt.label} uniquely using only rational sets L and U!` : `Slide ✂ until knife² ≈ ${tgt.sq}!`, exact ? "good" : "");
      addReadout(ctx, [
        ["Target Cut", tgt.label],
        ["Knife x", knife.toFixed(4), "var(--fr-c-violet)"],
        ["x² vs c", `${(knife * knife).toFixed(4)} vs ${tgt.sq}`],
      ]);
    }

    ctrlRow(ctx, targets.map((t, idx) => ctx.btn(t.label.split(" ")[0], () => { tIdx = idx; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" })));
    ctrlRow(ctx, [ctx.btn("Snap Exact Cut", () => { knife = targets[tIdx].val; ctx.sfx.win(); render(); }, { primary: true })]);

    render();
  }

  // 5. UG: Cantor's Diagonal Snake of Q+
  function mountCantorDiagonal(ctx) {
    let stepN = 8;

    const svg = ctx.svg("Cantor diagonal enumeration of rationals", "0 0 640 400");
    ctx.stage.append(svg);
    const gridLayer = ctx.shape(svg, "g", {});

    // Generate diagonal snake order (skipping reducible duplicates)
    const order = [];
    for (let s = 2; s <= 12; s++) {
      const forward = s % 2 === 0;
      for (let i = 1; i < s; i++) {
        const p = forward ? i : s - i;
        const q = forward ? s - i : i;
        if (p <= 6 && q <= 6) order.push({ p, q, reduced: gcd(p, q) === 1 });
      }
    }

    function render() {
      gridLayer.replaceChildren();
      panel(ctx, gridLayer);

      const x0 = 90, y0 = 76, cell = 46;
      const visited = order.slice(0, stepN);
      const uniqueList = visited.filter((v) => v.reduced);

      ctx.shape(gridLayer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Cantor Snake: ${uniqueList.length} Unique Rationals Listed in ${stepN} Steps!`);

      // Snake path polyline
      if (visited.length > 1) {
        const pts = visited.map((v) => `${x0 + (v.p - 0.5) * cell},${y0 + (v.q - 0.5) * cell}`).join(" ");
        ctx.shape(gridLayer, "polyline", { points: pts, fill: "none", stroke: "#d97706", "stroke-width": 2.6 });
      }

      for (let q = 1; q <= 6; q++) {
        for (let p = 1; p <= 6; p++) {
          const cx = x0 + (p - 0.5) * cell;
          const cy = y0 + (q - 0.5) * cell;
          const idx = visited.findIndex((v) => v.p === p && v.q === q);
          const inPath = idx >= 0;
          const red = gcd(p, q) === 1;
          ctx.shape(gridLayer, "rect", {
            x: cx - 19,
            y: cy - 16,
            width: 38,
            height: 32,
            rx: 8,
            fill: inPath ? (red ? "#a7f3d0" : "#e2e8f0") : "var(--surface)",
            stroke: inPath ? (red ? "#0f6e56" : "#94a3b8") : "var(--line)",
            "stroke-width": inPath ? 2 : 1.2,
          });
          ctx.shape(gridLayer, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: inPath ? (red ? "#0f172a" : "#334155") : "var(--ink)" }, `${p}/${q}`);
        }
      }

      // Right count list
      ctx.shape(gridLayer, "rect", { x: 392, y: 76, width: 196, height: 266, rx: 16, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(gridLayer, "text", { x: 490, y: 102, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--ink)" }, "Bijection ℕ → ℚ⁺");
      const showU = uniqueList.slice(-8);
      showU.forEach((u, idx) => {
        const rank = uniqueList.length - showU.length + idx + 1;
        ctx.shape(gridLayer, "text", { x: 416, y: 132 + idx * 25, "font-size": 13.5, "font-weight": 800, fill: "var(--fr-c-green)" }, `#${rank}  ↦  ${u.p}/${u.q}`);
      });

      ctx.status(`Step ${stepN}/${order.length}: skipping duplicates leaves ${uniqueList.length} reduced rationals!`, "good");
      addReadout(ctx, [
        ["Grid Steps", `${stepN} / ${order.length}`],
        ["Unique ℚ⁺", String(uniqueList.length), "var(--fr-c-green)"],
        ["Cardinality", "|ℚ| = |ℕ| = ℵ₀"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("− Step", () => { stepN = clamp(stepN - 1, 1, order.length); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Next Diagonal", () => { stepN = clamp(stepN + 1, 1, order.length); ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Full 6×6", () => { stepN = order.length; ctx.sfx.win(); render(); }, { className: "fr-btn-mint" }),
    ]);

    render();
  }

  // 6. UG: Egyptian Greedy Fractions (Fibonacci-Sylvester)
  function mountEgyptianGreedy(ctx) {
    const presets = [
      { p: 5, q: 7 },
      { p: 4, q: 5 },
      { p: 7, q: 12 },
      { p: 3, q: 11 },
    ];
    let p = 5, q = 7;
    let steps = 3;

    const svg = ctx.svg("Egyptian greedy unit fraction splitter", "0 0 640 400");
    ctx.stage.append(svg);
    const barLayer = ctx.shape(svg, "g", {});

    function greedyEgyptian(num, den, maxTerms = 6) {
      const terms = [];
      let a = num, b = den;
      while (a > 0 && terms.length < maxTerms) {
        const u = Math.ceil(b / a);
        terms.push(u);
        const na = a * u - b;
        const nb = b * u;
        const r = reduceFrac(na, nb);
        a = r.p;
        b = r.q;
      }
      return { terms, rem: { p: a, q: b } };
    }

    function render() {
      barLayer.replaceChildren();
      panel(ctx, barLayer);

      const { terms, rem } = greedyEgyptian(p, q, steps);
      const bx0 = 64, bw = 512, by = 112, bh = 58;
      const targetW = (p / q) * bw;

      ctx.shape(barLayer, "text", { x: 320, y: 62, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "var(--ink)" }, `Egyptian Greedy Split of ${p}/${q} (Distinct 1/uᵢ Bricks)`);

      // Full target bar outline
      ctx.shape(barLayer, "rect", { x: bx0, y: by, width: targetW, height: bh, rx: 10, fill: "var(--surface)", stroke: "var(--ink)", "stroke-width": 2.2 });

      const colors = ["#fbbf24", "#38bdf8", "#34d399", "#a78bfa", "#fb7185", "#f97316"];
      let curX = bx0;
      terms.forEach((u, idx) => {
        const w = (1 / u) * bw;
        ctx.shape(barLayer, "rect", { x: curX, y: by, width: w, height: bh, fill: colors[idx % colors.length], stroke: "var(--ink)", "stroke-width": 1.6 });
        if (w >= 30) {
          ctx.shape(barLayer, "text", { x: curX + w / 2, y: by + 35, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#0f172a" }, `1/${u}`);
        }
        curX += w;
      });

      const eqStr = terms.map((u) => `1/${u}`).join(" + ") + (rem.p > 0 ? ` + (${rem.p}/${rem.q})` : "");
      ctx.shape(barLayer, "rect", { x: 64, y: 206, width: 512, height: 112, rx: 16, fill: "var(--fr-svg-card)", stroke: "var(--line)", "stroke-width": 1.6 });
      ctx.shape(barLayer, "text", { x: 320, y: 248, "text-anchor": "middle", "font-size": 17, "font-weight": 800, fill: "var(--accent)" }, `${p}/${q}  =  ${eqStr}`);
      ctx.shape(
        barLayer,
        "text",
        { x: 320, y: 290, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: rem.p === 0 ? "var(--fr-c-green)" : "var(--muted)" },
        rem.p === 0 ? "🌟 Remainder = 0! Numerators strictly shrink, so it always ends!" : `Next unit fraction: 1/⌈${rem.q}/${rem.p}⌉ = 1/${Math.ceil(rem.q / rem.p)}`,
      );

      ctx.status(rem.p === 0 ? `🌟 Complete Egyptian sum: ${p}/${q} = ${eqStr}` : `Tap + Peel Unit to take 1/${Math.ceil(rem.q / rem.p)}!`, rem.p === 0 ? "good" : "");
      addReadout(ctx, [
        ["Target", `${p}/${q}`],
        ["Unit Terms", terms.map((u) => `1/${u}`).join(" + "), "var(--fr-c-green)"],
        ["Remainder", rem.p === 0 ? "0 (Done!)" : `${rem.p}/${rem.q}`, "var(--fr-c-amber)"],
      ]);
    }

    ctrlRow(ctx, presets.map((pr) => ctx.btn(`${pr.p}/${pr.q}`, () => { p = pr.p; q = pr.q; steps = 1; ctx.sfx.pop(); render(); }, { className: "fr-btn-sky" })));
    ctrlRow(ctx, [
      ctx.btn("− Term", () => { steps = clamp(steps - 1, 1, 6); ctx.sfx.pop(); render(); }),
      ctx.btn("+ Peel Unit", () => { steps = clamp(steps + 1, 1, 6); ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 7. UG: Lattice Area & Unimodular Determinant (Integer Lattice Workbench)
  function mountPickLatticeMediants(ctx) {
    let A = { p: 2, q: 1 };
    let B = { p: 3, q: 2 };

    const svg = ctx.svg("Integer lattice triangle area and determinant", "0 0 640 400");
    ctx.stage.append(svg);
    const latLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 104, oy = 328, step = 54;
    const toSvg = (p, q) => ({ x: ox + p * step, y: oy - q * step });

    const hA = ctx.handle(handleLayer, toSvg(A.p, A.q).x, toSvg(A.p, A.q).y, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "A",
      pulse: true,
      attrs: { "aria-label": "Drag lattice point A" },
      onDrag: {
        onMove: (px, py) => {
          const p = clamp(Math.round((px - ox) / step), 0, 8);
          const q = clamp(Math.round((oy - py) / step), 0, 5);
          if ((p !== 0 || q !== 0) && (p !== A.p || q !== A.q)) {
            A = { p, q };
            ctx.sfx.pop();
            render();
          }
        },
      },
    });
    const hB = ctx.handle(handleLayer, toSvg(B.p, B.q).x, toSvg(B.p, B.q).y, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "B",
      attrs: { "aria-label": "Drag lattice point B" },
      onDrag: {
        onMove: (px, py) => {
          const p = clamp(Math.round((px - ox) / step), 0, 8);
          const q = clamp(Math.round((oy - py) / step), 0, 5);
          if ((p !== 0 || q !== 0) && (p !== B.p || q !== B.q)) {
            B = { p, q };
            ctx.sfx.pop();
            render();
          }
        },
      },
    });

    function render() {
      latLayer.replaceChildren();
      panel(ctx, latLayer);

      const det = Math.abs(A.p * B.q - A.q * B.p);
      const area = det / 2;
      const pA = toSvg(A.p, A.q);
      const pB = toSvg(B.p, B.q);

      ctx.shape(latLayer, "text", { x: 320, y: 50, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--ink)" }, `Lattice det |${A.p}·${B.q} − ${A.q}·${B.p}| = ${det}  ⇒  Area(△OAB) = ${area.toFixed(1)}`);

      for (let p = 0; p <= 8; p++) {
        const gx = ox + p * step;
        ctx.shape(latLayer, "line", { x1: gx, y1: oy, x2: gx, y2: oy - 5 * step, stroke: "var(--line)", "stroke-width": 1 });
        ctx.shape(latLayer, "text", { x: gx, y: oy + 20, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--muted)" }, String(p));
      }
      for (let q = 0; q <= 5; q++) {
        const gy = oy - q * step;
        ctx.shape(latLayer, "line", { x1: ox, y1: gy, x2: ox + 8 * step, y2: gy, stroke: "var(--line)", "stroke-width": 1 });
        ctx.shape(latLayer, "text", { x: ox - 16, y: gy + 4, "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "var(--muted)" }, String(q));
      }
      ctx.shape(latLayer, "line", { x1: ox, y1: oy, x2: ox + 8 * step, y2: oy, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(latLayer, "line", { x1: ox, y1: oy, x2: ox, y2: oy - 5 * step, stroke: "var(--ink)", "stroke-width": 2 });

      ctx.shape(latLayer, "polygon", {
        points: `${ox},${oy} ${pA.x},${pA.y} ${pB.x},${pB.y}`,
        fill: det === 1 ? "#34d399" : "#38bdf8",
        "fill-opacity": 0.35,
        stroke: det === 1 ? "#0f6e56" : "#0284c7",
        "stroke-width": 2.8,
      });

      for (let p = 0; p <= 8; p++) {
        for (let q = 0; q <= 5; q++) {
          const pt = toSvg(p, q);
          ctx.shape(latLayer, "circle", { cx: pt.x, cy: pt.y, r: p === 0 && q === 0 ? 7 : 3.5, fill: p === 0 && q === 0 ? "#0f6e56" : "var(--muted)" });
        }
      }
      ctx.shape(latLayer, "text", { x: ox - 12, y: oy + 20, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: "var(--fr-c-green)" }, "O(0,0)");

      moveHandle(hA, pA.x, pA.y);
      moveHandle(hB, pB.x, pB.y);

      ctx.status(det === 1 ? `🌟 Unimodular Farey pair! Area = ½ means NO interior lattice points!` : det === 0 ? `Collinear vectors (det = 0)! Drag A or B off the ray.` : `Drag A or B so |p₁q₂ − p₂q₁| = 1 (Area = 0.5)!`, det === 1 ? "good" : "");
      addReadout(ctx, [
        ["Vector A", `(${A.p}, ${A.q})`, "var(--fr-c-amber)"],
        ["Vector B", `(${B.p}, ${B.q})`, "var(--fr-c-blue)"],
        ["|det| / Area", `${det} / ${area.toFixed(1)}`, det === 1 ? "var(--fr-c-green)" : "var(--fr-c-red)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Farey (2,1) & (3,2)", () => { A = { p: 2, q: 1 }; B = { p: 3, q: 2 }; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Mediant (5,3)", () => { B = { p: 5, q: 3 }; ctx.sfx.chime(); render(); }, { className: "fr-btn-sky" }),
      ctx.btn("(4,1) & (3,2)", () => { A = { p: 4, q: 1 }; B = { p: 3, q: 2 }; ctx.sfx.pop(); render(); }, { className: "fr-btn-amber" }),
    ]);

    render();
  }

  // 8. UG: Rational Root Theorem Sieve (using StemEngines.graph)
  function mountRationalRoots(ctx) {
    // f(x) = 2x^2 - 5x + 2 = (2x - 1)(x - 2), roots at 1/2 and 2
    const wb = G.create(ctx, {
      domain: [-1.5, 3.5],
      range: [-2.5, 4.5],
      handles: [
        { id: "probe", x: 0.5, y: 0, lockY: true, step: 0.25, color: "#0f6e56", label: "p/q", pulse: true },
      ],
      fns: [
        { label: "2x²−5x+2", color: "#0284c7", fn: (x) => 2 * x * x - 5 * x + 2 },
      ],
      onEval: (state) => {
        const x = state.handles.probe.x;
        const y = 2 * x * x - 5 * x + 2;
        const isRoot = Math.abs(y) < 0.05;
        return {
          status: isRoot ? `🌟 Hit rational root x = ${C.fmt(x, 2)}! (p | 2, q | 2)` : `Drag p/q across candidates ±{1/2, 1, 2} to test 2x² − 5x + 2 = 0!`,
          tone: isRoot ? "good" : "",
          readout: [
            ["Candidate x", C.fmt(x, 2), "var(--fr-c-green)"],
            ["P(x)", C.fmt(y, 2), isRoot ? "var(--fr-c-green)" : "var(--fr-c-amber)"],
            ["Divisors", "p ∈ {±1,±2}, q ∈ {1,2}"],
          ],
        };
      },
      controls: [
        { type: "button", label: "Test x = 1/2", onClick: (st) => { st.handles.probe.x = 0.5; } },
        { type: "button", label: "Test x = 2", onClick: (st) => { st.handles.probe.x = 2.0; } },
        { type: "button", label: "Test x = 3/2", onClick: (st) => { st.handles.probe.x = 1.5; } },
      ],
    });
    return () => wb.destroy();
  }

  // 9. UG: Archimedean Density of Q Zoom Probe
  function mountArchimedeanDensity(ctx) {
    let zoomExp = 1; // 10^zoomExp zoom around pi - 3 ≈ 0.14159265
    const alpha = Math.PI - 3;

    const svg = ctx.svg("Density of rationals zoom probe", "0 0 640 400");
    ctx.stage.append(svg);
    const zoomLayer = ctx.shape(svg, "g", {});

    function render() {
      zoomLayer.replaceChildren();
      panel(ctx, zoomLayer);

      const halfSpan = 0.5 / Math.pow(3, zoomExp - 1);
      const lo = alpha - halfSpan;
      const hi = alpha + halfSpan;
      const x0 = 64, x1 = 576, ly = 196;
      const toX = (v) => x0 + ((v - lo) / (hi - lo)) * (x1 - x0);

      // Guaranteed Archimedean denominator q > 1 / halfSpan
      const q = Math.ceil(1.2 / halfSpan);
      const p = Math.round(alpha * q);
      const rat = p / q;

      ctx.shape(zoomLayer, "text", { x: 320, y: 60, "text-anchor": "middle", "font-size": 15.5, "font-weight": 800, fill: "var(--ink)" }, `Zoom ×${Math.pow(3, zoomExp - 1)}: Inside (α − ε, α + ε) for ε = ${halfSpan.toFixed(4)}`);

      // Interval band
      ctx.shape(zoomLayer, "rect", { x: x0, y: ly - 30, width: x1 - x0, height: 60, rx: 12, fill: "#e0f2fe", stroke: "#0284c7", "stroke-width": 1.6 });
      ctx.shape(zoomLayer, "line", { x1: x0, y1: ly, x2: x1, y2: ly, stroke: "var(--ink)", "stroke-width": 2.4 });

      // Alpha center pin
      const ax = toX(alpha);
      ctx.shape(zoomLayer, "circle", { cx: ax, cy: ly, r: 9, fill: "#d97706", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(zoomLayer, "text", { x: ax, y: ly - 42, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--fr-c-amber)" }, `α = π − 3 ≈ ${alpha.toFixed(5)}`);

      // Caught rational p/q
      const rx = clamp(toX(rat), x0 + 18, x1 - 18);
      ctx.shape(zoomLayer, "circle", { cx: rx, cy: ly, r: 9, fill: "#10b981", stroke: "#ffffff", "stroke-width": 2 });
      ctx.shape(zoomLayer, "text", { x: rx, y: ly + 52, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--fr-c-green)" }, `Caught ${p}/${q} = ${rat.toFixed(5)}!`);

      ctx.shape(zoomLayer, "text", { x: 320, y: 332, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--muted)" }, `Gap |α − ${p}/${q}| = ${Math.abs(alpha - rat).toExponential(2)} < ε`);

      ctx.status(`Zoomed ×${Math.pow(3, zoomExp - 1)}: Archimedean property finds q=${q} catching ${p}/${q} inside the window!`, "good");
      addReadout(ctx, [
        ["Window ±ε", `±${halfSpan.toFixed(4)}`],
        ["Caught p/q", `${p}/${q}`, "var(--fr-c-green)"],
        ["Distance", Math.abs(alpha - rat).toExponential(2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Zoom Out", () => { zoomExp = clamp(zoomExp - 1, 1, 6); ctx.sfx.pop(); render(); }),
      ctx.btn("🔍 Zoom In ×3", () => { zoomExp = clamp(zoomExp + 1, 1, 6); ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  S.registerUnit("fractions", "u4-foundations-of-q", [
    {
      id: "farey-mediant-explorer",
      tier: "ug",
      icon: "🌿",
      title: "Farey Sequence & Mediants",
      prompt: "Tap any amber mediant pill (a+c)/(b+d) to grow the Farey sequence between neighbors!",
      speech: {
        en: "Click between any two neighboring fractions to sprout their mediant in between!",
        fr: "Clique entre deux fractions voisines pour faire pousser leur médiante au milieu !",
        zh: "点击任意两个相邻分数之间的按钮，把分子加分子、分母加分母的中间分数插进来！",
        yue: "撳任意兩個相鄰分數之間嘅掣，將分子加分子、分母加分母嘅中間分數插落去！",
      },
      biggerIdea: {
        summary: "Kids often wish 1/2 + 1/3 were (1+1)/(2+3) = 2/5. That's not the sum — it's the MEDIANT, which always lands strictly between a/b and c/d and generates every Farey neighbor pair with bc − ad = 1!",
        formula: "a/b < (a + c)/(b + d) < c/d   and   bc − ad = 1",
        note: "Try F₂, F₃, F₄, F₅ to see every reduced fraction up to denominator n.",
      },
      mount: (ctx) => mountFareyMediant(wrapCtx(ctx)),
    },
    {
      id: "ford-circles-tangency",
      tier: "ug",
      icon: "⭕",
      title: "Ford Circles Tangency",
      prompt: "Tap any Ford circle or zoom along [0, 1] to watch Farey neighbors kiss orthogonally!",
      speech: {
        en: "Every reduced fraction carries a tangent Ford circle whose neighbors kiss whenever they are Farey pairs!",
        fr: "Chaque fraction irréductible porte un cercle de Ford tangent à ses voisins de Farey !",
        zh: "每个最简分数上方都有一个福特圆，只有法里相邻分数的两个圆才会正好外切！",
        yue: "每個最簡分數上面都有一個福特圓，只有法里相鄰分數嘅兩個圓先會啱啱好外切！",
      },
      biggerIdea: {
        summary: "Place a circle of radius 1/(2q²) tangent to the x-axis at x = p/q. Two Ford circles NEVER overlap: they are tangent if and only if |p₁q₂ − p₂q₁| = 1!",
        formula: "r(p/q) = 1/(2q²)   ·   Tangent ⇔ |p₁q₂ − p₂q₁| = 1",
        note: "Tap any circle to zoom onto it and light up its mint kissing neighbors!",
      },
      mount: (ctx) => mountFordCircles(wrapCtx(ctx)),
    },
    {
      id: "field-of-fractions-ring",
      tier: "ug",
      icon: "✨",
      title: "Equivalence Rays in ℤ×ℤ⁺",
      prompt: "Tap lattice pairs (p, q) — every point on the same ray from (0,0) represents one rational!",
      speech: {
        en: "Tap integer pairs on the grid and watch collinear rays define equivalence classes of fractions!",
        fr: "Touche des paires entières sur la grille et vois chaque rayon définir un nombre rationnel !",
        zh: "点击网格上的整数对，所有落在同一条射线上的点都代表同一个有理数！",
        yue: "撳網格上面嘅整數對，所有喺同一條射線上面嘅點都代表同一個有理數！",
      },
      biggerIdea: {
        summary: "Algebraists construct the field of fractions ℚ from integers ℤ by declaring pairs (a, b) and (c, d) equivalent whenever ad = bc — geometrically, lying on the same ray through the origin!",
        formula: "(a, b) ~ (c, d)   ⇔   a·d = b·c",
        note: "The dot closest to (0,0) along each ray is the reduced representative with gcd(p, q) = 1.",
      },
      mount: (ctx) => mountFieldOfFractions(wrapCtx(ctx)),
    },
    {
      id: "dedekind-cuts-line",
      tier: "ug",
      icon: "🌗",
      title: "Dedekind Cuts on ℚ",
      prompt: "Slide ✂ to partition rationals into Lower L and Upper U — pinning irrationals like √2!",
      speech: {
        en: "Slide the Dedekind cut along the rationals to split them into lower and upper sets around square root of two!",
        fr: "Fais glisser la coupure de Dedekind pour définir √2 à l'aide des seuls rationnels !",
        zh: "沿着有理数轴滑动戴德金分割，把所有有理数分成左右两半从而严格构造出根号二！",
        yue: "沿住有理數軸滑動戴德金分割，將所有有理數分成左右兩半從而構造出根號二！",
      },
      biggerIdea: {
        summary: "The rationals ℚ have holes (no p/q has (p/q)² = 2). Richard Dedekind built the real numbers ℝ by defining each real number as a partition (L, U) of ℚ with every element of L below U!",
        formula: "√2  :=  ( {r ∈ ℚ : r ≤ 0 or r² < 2},  {r ∈ ℚ : r > 0 and r² > 2} )",
        note: "For 3/2, U has a smallest element (3/2); for √2, L has no greatest and U has no least!",
      },
      mount: (ctx) => mountDedekindCuts(wrapCtx(ctx)),
    },
    {
      id: "cantor-diagonal-q",
      tier: "ug",
      icon: "🐍",
      title: "Cantor's Snake Count of ℚ⁺",
      prompt: "Step along Cantor's diagonal snake through ℕ×ℕ to count every positive rational one by one!",
      speech: {
        en: "Walk Cantor's diagonal snake through the fraction grid to prove the rationals are countable!",
        fr: "Suis le serpent diagonal de Cantor pour numéroter tous les rationnels positifs !",
        zh: "沿着康托尔的蛇形对角线走遍整张分数表，证明所有正有理数都可以排成一列！",
        yue: "沿住康托爾嘅蛇形對角線行勻成張分數表，證明所有正有理數都可以數得出！",
      },
      biggerIdea: {
        summary: "Even though rationals are dense (infinitely many between 0 and 1), Georg Cantor proved ℚ is countable (|ℚ| = |ℕ| = ℵ₀) by winding diagonally across numerator-denominator diagonals and skipping duplicates.",
        formula: "|ℚ⁺| = |ℕ| = ℵ₀   (countably infinite)",
        note: "Gray tiles mark equivalent fractions like 2/4 = 1/2 skipped along the path.",
      },
      mount: (ctx) => mountCantorDiagonal(wrapCtx(ctx)),
    },
    {
      id: "egyptian-greedy-sylvester",
      tier: "ug",
      icon: "🐪",
      title: "Egyptian Greedy Fractions",
      prompt: "Peel off the largest unit fraction 1/⌈q/p⌉ at each step using Fibonacci's greedy rule!",
      speech: {
        en: "Peel off the biggest unit fraction step by step until your fraction is an ancient Egyptian sum!",
        fr: "Retire la plus grande fraction unitaire à chaque étape avec l'algorithme glouton !",
        zh: "每一步都尽量拿走最大的单位分数，体验古埃及人用纯单位分数相加的贪心算法！",
        yue: "每一步都攞走最大嗰個單位分數，體驗古埃及人用純單位分數相加嘅貪心演算法！",
      },
      biggerIdea: {
        summary: "Ancient Egyptians wrote fractions as sums of DISTINCT unit fractions 1/uᵢ. Fibonacci proved in 1202 that greedily picking u = ⌈b/a⌉ strictly shrinks the remaining numerator a' < a until it hits 0!",
        formula: "a/b = 1/⌈b/a⌉ + (a⌈b/a⌉ − b)/(b⌈b/a⌉)",
        note: "Try 5/7 = 1/2 + 1/5 + 1/70!",
      },
      mount: (ctx) => mountEgyptianGreedy(wrapCtx(ctx)),
    },
    {
      id: "pick-lattice-mediants",
      tier: "ug",
      icon: "🔺",
      title: "Lattice Area & Unimodular Det",
      prompt: "Drag vertices A and B on the integer lattice — when |p₁q₂ − p₂q₁| = 1, area is exactly 1/2!",
      speech: {
        en: "Drag lattice triangle vertices and see why Farey neighbors always span an area of one half!",
        fr: "Déplace les sommets entiers pour voir deux voisins de Farey former un triangle d'aire un demi !",
        zh: "在整数格点上拖动三角形顶点，体验法里相邻分数的行列式恰好等于一、面积等于二分之一！",
        yue: "喺整數格點上面拖動三角形頂點，睇下法里相鄰分數嘅行列式啱啱好等於一、面積係二分之一！",
      },
      biggerIdea: {
        summary: "By Pick's Theorem, an empty lattice triangle with vertices (0,0), (p₁,q₁), (p₂,q₂) has area 1/2 if and only if the determinant |p₁q₂ − p₂q₁| = 1 — the exact condition for Farey neighbors!",
        formula: "Area(△OAB) = ½ |p₁q₂ − p₂q₁| = ½",
        note: "This unimodular matrix belongs to SL₂(ℤ)!",
      },
      mount: (ctx) => mountPickLatticeMediants(wrapCtx(ctx)),
    },
    {
      id: "rational-roots-theorem",
      tier: "ug",
      icon: "🔎",
      title: "Rational Root Sieve",
      prompt: "Drag p/q across candidate dividers of a₀/aₙ to catch every rational root of 2x² − 5x + 2!",
      speech: {
        en: "Slide candidate fractions along the x-axis to test the Rational Root Theorem on a quadratic!",
        fr: "Teste les candidats p/q pour repérer toutes les racines rationnelles du polynôme !",
        zh: "在横轴上滑动有理根候选值，用有理根定理找出多项式的全部有理根！",
        yue: "喺橫軸上面滑動有理根候選值，用有理根定理搵出多項式嘅全部有理根！",
      },
      biggerIdea: {
        summary: "If a reduced fraction p/q is a root of aₙxⁿ + … + a₀ = 0 with integer coefficients, then p must divide the constant term a₀ and q must divide the leading coefficient aₙ.",
        formula: "P(p/q) = 0,  gcd(p,q) = 1   ⇒   p | a₀  and  q | aₙ",
        note: "For 2x² − 5x + 2, only ±1/2, ±1, ±2 need testing — and 1/2 and 2 hit zero!",
      },
      mount: (ctx) => mountRationalRoots(wrapCtx(ctx)),
    },
    {
      id: "archimedean-density",
      tier: "ug",
      icon: "🔬",
      title: "Density of ℚ Zoom Probe",
      prompt: "Zoom in ×3 around α = π − 3 and watch the Archimedean property catch a rational p/q inside!",
      speech: {
        en: "Zoom deeper and deeper around pi minus three and watch a fraction always land inside your window!",
        fr: "Zoome autour de pi moins trois : une fraction tombe toujours dans l'intervalle !",
        zh: "不断放大派减三附近的极小区间，总能找到一个分数落进窗口里，这就是有理数的稠密性！",
        yue: "不斷放大派減三附近嘅極細區間，次次都可以搵到一個分數跌入去，呢個就係有理數嘅稠密性！",
      },
      biggerIdea: {
        summary: "Because ℕ is unbounded (the Archimedean Property), for any ε > 0 there exists an integer q > 1/ε, ensuring at least one multiple p/q lands inside every open interval (α − ε, α + ε).",
        formula: "∀ α ∈ ℝ, ∀ ε > 0,  ∃ p/q ∈ ℚ : |α − p/q| < ε",
        note: "ℚ is dense in ℝ even though it has zero total length!",
      },
      mount: (ctx) => mountArchimedeanDensity(wrapCtx(ctx)),
    },
  ]);
})();
