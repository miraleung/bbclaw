/* Unit 4 (Undergraduate): Polynomials, Interpolation & Vector Spaces — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const G = window.StemEngines.graph;
  const Geom = window.StemEngines.geometry;
  const { clamp, fmt } = C;

  function helpers() {
    return window.AlgebraLab;
  }

  // 1. UG: Polynomial Roots & Multiplicity Bouncer (existing)
  function mountPolyMultiplicity(ctx) {
    const H = helpers();
    const svg = ctx.svg("Polynomial roots and multiplicity bouncer", "0 0 640 400");
    ctx.stage.append(svg);

    let r1 = -2;
    let r2 = 0.5;
    let r3 = 2.5;

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 320;
    const oy = 200;
    const sx = 64;
    const sy = 18;
    const toPx = (x, y) => [ox + x * sx, oy - y * sy];

    const makeRootHandle = (idx, color, lbl) =>
      ctx.handle(handleLayer, toPx(idx === 1 ? r1 : idx === 2 ? r2 : r3, 0)[0], oy, {
        color,
        r: 13,
        hitR: 24,
        label: lbl,
        pulse: idx === 1,
        attrs: { "aria-label": `Drag polynomial root ${lbl}` },
        onDrag: {
          onMove: (px) => {
            const val = clamp(Math.round(((px - ox) / sx) * 4) / 4, -3.5, 3.5);
            if (idx === 1 && val !== r1) r1 = val;
            else if (idx === 2 && val !== r2) r2 = val;
            else if (idx === 3 && val !== r3) r3 = val;
            else return;
            ctx.sfx.tone(240 + (val + 3.5) * 40, 0.05);
            render();
          },
        },
      });

    const h1 = makeRootHandle(1, "#0f6e56", "r₁");
    const h2 = makeRootHandle(2, "#0284c7", "r₂");
    const h3 = makeRootHandle(3, "#6d28d9", "r₃");

    function render() {
      gridLayer.replaceChildren();
      curveLayer.replaceChildren();

      ctx.shape(gridLayer, "line", { x1: 48, y1: oy, x2: 592, y2: oy, stroke: "var(--ink)", "stroke-width": 2 });
      ctx.shape(gridLayer, "line", { x1: ox, y1: 44, x2: ox, y2: 356, stroke: "var(--line-strong)", "stroke-width": 1.5 });
      for (let gx = -4; gx <= 4; gx++) {
        const [px] = toPx(gx, 0);
        ctx.shape(gridLayer, "line", { x1: px, y1: 44, x2: px, y2: 356, stroke: "var(--line)", opacity: 0.55 });
        ctx.shape(gridLayer, "text", { x: px, y: oy + 22, "text-anchor": "middle", "font-size": 11, fill: "var(--muted)" }, gx);
      }

      const pts = [];
      for (let x = -4; x <= 4; x += 0.05) {
        const y = (x - r1) * (x - r2) * (x - r3);
        if (y >= -9 && y <= 9) pts.push(toPx(x, y));
      }
      ctx.shape(curveLayer, "path", { d: H.pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 4.2 });

      H.moveHandle(h1, toPx(r1, 0)[0], oy);
      H.moveHandle(h2, toPx(r2, 0)[0], oy);
      H.moveHandle(h3, toPx(r3, 0)[0], oy);

      const d12 = Math.abs(r1 - r2) < 0.01;
      const d23 = Math.abs(r2 - r3) < 0.01;
      const d13 = Math.abs(r1 - r3) < 0.01;
      const multDesc =
        d12 && d23
          ? "Triple Root (m=3): Inflection cross!"
          : d12 || d23 || d13
            ? "Double Root (m=2): Bounces off x-axis!"
            : "3 Simple Roots (m=1): All cross cleanly!";

      ctx.status(multDesc, d12 || d23 || d13 ? "good" : "");
      H.addReadout(ctx, [
        ["Roots", `${fmt(r1, 2)}, ${fmt(r2, 2)}, ${fmt(r3, 2)}`],
        ["Behavior", multDesc.split(":")[0]],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Double Bounce (r₁=r₂)", () => { r1 = -1; r2 = -1; r3 = 2; ctx.sfx.chime(); render(); }, { className: "alg-btn-sky" }),
      ctx.btn("Triple Inflect (r₁=r₂=r₃)", () => { r1 = 0; r2 = 0; r3 = 0; ctx.sfx.chime(); render(); }, { className: "alg-btn-violet" }),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("Spread Simple Roots", () => { r1 = -2; r2 = 0.5; r3 = 2.5; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 2. UG: Box Factoring & Vieta's Roots (existing)
  function mountPolynomialFactorGrid(ctx) {
    const H = helpers();
    const svg = ctx.svg("Interactive factoring area box and Vieta's roots parabola", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "box";
    let r = 2.0;
    let s = -1.0;
    let selectedTile = "const";

    const boxLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});
    const graphLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 470;
    const gy0 = 224;
    const gsx = 30;
    const gsy = 14;
    const toGx = (x) => gx0 + x * gsx;
    const toGy = (y) => gy0 - y * gsy;

    const rHandle = ctx.handle(handleLayer, toGx(r), gy0, {
      color: "var(--alg-ink-teal)",
      r: 13,
      hitR: 24,
      label: "r",
      pulse: true,
      attrs: { "aria-label": "Drag first root r" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - gx0) / gsx) * 2) / 2, -3.5, 3.5);
          if (next !== r) { r = next; ctx.sfx.tone(240 + (r + 3.5) * 35, 0.05); render(); }
        },
      },
    });

    const sHandle = ctx.handle(handleLayer, toGx(s), gy0, {
      color: "var(--alg-ink-blue)",
      r: 13,
      hitR: 24,
      label: "s",
      attrs: { "aria-label": "Drag second root s" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - gx0) / gsx) * 2) / 2, -3.5, 3.5);
          if (next !== s) { s = next; ctx.sfx.tone(280 + (s + 3.5) * 35, 0.05); render(); }
        },
      },
    });

    function render() {
      boxLayer.replaceChildren();
      clickLayer.replaceChildren();
      graphLayer.replaceChildren();

      const p = -r;
      const q = -s;
      const b = -(r + s);
      const c = r * s;

      ctx.shape(boxLayer, "rect", { x: 32, y: 40, width: 282, height: 318, rx: 18, fill: "var(--alg-panel)", stroke: "var(--alg-line)", "stroke-width": 1.8 });
      const topExpr =
        mode === "box"
          ? `(x ${p >= 0 ? `+ ${fmt(p, 1)}` : `− ${fmt(-p, 1)}`})(x ${q >= 0 ? `+ ${fmt(q, 1)}` : `− ${fmt(-q, 1)}`})`
          : `(x ${r >= 0 ? `− ${fmt(r, 1)}` : `+ ${fmt(-r, 1)}`})(x ${s >= 0 ? `− ${fmt(s, 1)}` : `+ ${fmt(-s, 1)}`})`;
      ctx.shape(boxLayer, "text", { x: 173, y: 66, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink)" }, topExpr);

      const bx = 86;
      const by = 104;
      const w1 = 104;
      const w2 = clamp(56 + Math.abs(p) * 14, 48, 102);
      const h1 = 104;
      const h2 = clamp(56 + Math.abs(q) * 14, 48, 102);

      ctx.shape(boxLayer, "text", { x: bx + w1 / 2, y: by - 10, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-teal)" }, "x");
      ctx.shape(boxLayer, "text", { x: bx + w1 + 4 + w2 / 2, y: by - 10, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: p >= 0 ? "var(--alg-ink-teal)" : "var(--alg-ink-crimson)" }, p >= 0 ? `+${fmt(p, 1)}` : `−${fmt(-p, 1)}`);
      ctx.shape(boxLayer, "text", { x: bx - 14, y: by + h1 / 2 + 5, "text-anchor": "end", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-blue)" }, "x");
      ctx.shape(boxLayer, "text", { x: bx - 14, y: by + h1 + 4 + h2 / 2 + 5, "text-anchor": "end", "font-size": 13.5, "font-weight": 900, fill: q >= 0 ? "var(--alg-ink-blue)" : "var(--alg-ink-crimson)" }, q >= 0 ? `+${fmt(q, 1)}` : `−${fmt(-q, 1)}`);

      const tiles = [
        { id: "x2", x: bx, y: by, w: w1, h: h1, lbl: "x²", bg: "var(--alg-sky-bg)", fg: "var(--alg-sky-fg)", stroke: "var(--alg-ink-blue)", note: "x · x = x² (top-left square)" },
        { id: "px", x: bx + w1 + 4, y: by, w: w2, h: h1, lbl: `${p >= 0 ? "+" : "−"}${fmt(Math.abs(p), 1)}x`, bg: p >= 0 ? "var(--alg-mint-bg)" : "var(--alg-rose-bg)", fg: p >= 0 ? "var(--alg-mint-fg)" : "var(--alg-rose-fg)", stroke: p >= 0 ? "var(--alg-ink-teal)" : "var(--alg-ink-crimson)", note: `Linear wing: (${fmt(p, 1)})x` },
        { id: "qx", x: bx, y: by + h1 + 4, w: w1, h: h2, lbl: `${q >= 0 ? "+" : "−"}${fmt(Math.abs(q), 1)}x`, bg: q >= 0 ? "var(--alg-mint-bg)" : "var(--alg-rose-bg)", fg: q >= 0 ? "var(--alg-mint-fg)" : "var(--alg-rose-fg)", stroke: q >= 0 ? "var(--alg-ink-teal)" : "var(--alg-ink-crimson)", note: `Linear wing: (${fmt(q, 1)})x` },
        { id: "const", x: bx + w1 + 4, y: by + h1 + 4, w: w2, h: h2, lbl: `${c >= 0 ? "+" : "−"}${fmt(Math.abs(c), 2)}`, bg: c >= 0 ? "var(--alg-amber-bg)" : "var(--alg-rose-bg)", fg: c >= 0 ? "var(--alg-amber-fg)" : "var(--alg-rose-fg)", stroke: c >= 0 ? "var(--alg-ink-amber)" : "var(--alg-ink-crimson)", note: `Corner product: (${fmt(p, 1)})(${fmt(q, 1)}) = r·s = ${fmt(c, 2)}` },
      ];

      for (const t of tiles) {
        const isSel = selectedTile === t.id;
        const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Inspect tile ${t.lbl}` });
        ctx.shape(g, "rect", { x: t.x, y: t.y, width: t.w, height: t.h, rx: 10, fill: t.bg, stroke: isSel ? "var(--alg-ink)" : t.stroke, "stroke-width": isSel ? 3 : 1.8 });
        ctx.shape(g, "text", { x: t.x + t.w / 2, y: t.y + t.h / 2 + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: t.fg, "pointer-events": "none" }, t.lbl);
        g.addEventListener("click", () => { selectedTile = t.id; ctx.sfx.pop(); ctx.status(t.note); render(); });
      }

      const activeInfo = tiles.find((t) => t.id === selectedTile) || tiles[3];
      ctx.shape(boxLayer, "text", { x: 173, y: 340, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--alg-muted)" }, activeInfo.note);

      ctx.shape(graphLayer, "rect", { x: 332, y: 40, width: 276, height: 318, rx: 18, fill: "var(--alg-panel)", stroke: "var(--alg-line)", "stroke-width": 1.8 });
      ctx.shape(graphLayer, "line", { x1: 346, y1: gy0, x2: 594, y2: gy0, stroke: "var(--alg-ink)", "stroke-width": 1.8 });
      ctx.shape(graphLayer, "line", { x1: gx0, y1: 68, x2: gx0, y2: 336, stroke: "var(--alg-line-strong)", "stroke-width": 1.4 });
      ctx.shape(graphLayer, "text", { x: 470, y: 64, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-muted)" }, "Drag roots r & s on the x-axis");

      const pts = [];
      for (let xx = -4.0; xx <= 4.0; xx += 0.1) {
        const yy = (xx - r) * (xx - s);
        if (yy >= -7.2 && yy <= 10.5) pts.push([toGx(xx), toGy(yy)]);
      }
      if (pts.length >= 2) ctx.shape(graphLayer, "path", { d: H.pathFromPoints(pts), fill: "none", stroke: "var(--alg-ink-teal)", "stroke-width": 3.8, "stroke-linecap": "round" });
      if (c >= -7.2 && c <= 10.5) ctx.shape(graphLayer, "circle", { cx: gx0, cy: toGy(c), r: 6, fill: "var(--alg-ink-amber)", stroke: "var(--alg-panel)", "stroke-width": 2 });

      const coincide = Math.abs(r - s) < 0.25;
      const rY = coincide ? gy0 - 17 : gy0;
      const sY = coincide ? gy0 + 17 : gy0;
      if (coincide) ctx.shape(graphLayer, "line", { x1: toGx(r), y1: rY, x2: toGx(r), y2: sY, stroke: "var(--alg-line-strong)", "stroke-width": 2 });
      H.moveHandle(rHandle, toGx(r), rY);
      H.moveHandle(sHandle, toGx(s), sY);

      const polyStr = `x² ${b >= 0 ? "+" : "−"} ${fmt(Math.abs(b), 1)}x ${c >= 0 ? "+" : "−"} ${fmt(Math.abs(c), 2)}`;
      ctx.status(`Vieta's Link: r + s = ${fmt(r + s, 1)} (= −b),  r·s = ${fmt(c, 2)} (= c)!`);
      H.addReadout(ctx, [
        ["Expanded", polyStr],
        ["Sum r + s = −b", `${fmt(r, 1)} + ${fmt(s, 1)} = ${fmt(r + s, 1)}`, "var(--alg-ink-teal)"],
        ["Product r·s = c", `${fmt(r, 1)} × ${fmt(s, 1)} = ${fmt(c, 2)}`, "var(--alg-ink-amber)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup([{ value: "box", label: "(x+p)(x+q)" }, { value: "root", label: "(x−r)(x−s)" }], mode, (v) => { mode = v; ctx.sfx.pop(); render(); }),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("Sum=0 (x²−4)", () => { r = 2; s = -2; ctx.sfx.chime(); render(); }, { className: "alg-btn-sky" }),
      ctx.btn("Double (x−2)²", () => { r = 2; s = 2; ctx.sfx.chime(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("Vieta (2, 3)", () => { r = 2; s = 3; ctx.sfx.pop(); render(); }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 3. UG: Horner's Rule & Remainder Theorem
  function mountHornerRemainder(ctx) {
    const H = helpers();
    const svg = ctx.svg("Horner synthetic division tableau and polynomial remainder theorem", "0 0 640 400");
    ctx.stage.append(svg);

    // P(x) = x^3 - 2x^2 - x + 2 = (x-1)(x+1)(x-2)
    let coeffs = [1, -2, -1, 2];
    let cVal = 1.5;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 468;
    const gy0 = 200;
    const gsx = 38;
    const gsy = 24;
    const toPx = (x, y) => [gx0 + x * gsx, gy0 - y * gsy];

    const cHandle = ctx.handle(handleLayer, ...toPx(cVal, 0), {
      color: "#d97706",
      r: 13,
      hitR: 25,
      label: "c",
      pulse: true,
      attrs: { "aria-label": "Drag divisor root c" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - gx0) / gsx) * 4) / 4, -2.5, 3.0);
          if (next !== cVal) {
            cVal = next;
            const rem = horner(coeffs, cVal).rem;
            if (Math.abs(rem) < 0.05) ctx.sfx.win();
            else ctx.sfx.tone(250 + (cVal + 2.5) * 40, 0.05);
            render();
          }
        },
      },
    });

    function horner(a, c) {
      const b = [a[0]];
      const mults = [0];
      for (let i = 1; i < a.length; i++) {
        const m = b[i - 1] * c;
        mults.push(m);
        b.push(a[i] + m);
      }
      return { q: b.slice(0, -1), mults, rem: b[b.length - 1] };
    }

    function render() {
      sceneLayer.replaceChildren();
      const { q, mults, rem } = horner(coeffs, cVal);
      const isFactor = Math.abs(rem) < 0.05;

      // Left: Synthetic division tableau [28..314]
      ctx.shape(sceneLayer, "rect", { x: 26, y: 36, width: 292, height: 328, rx: 20, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 172, y: 66, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink)" }, "Horner Synthetic Division");

      const cols = [104, 158, 212, 266];
      ctx.shape(sceneLayer, "rect", { x: 38, y: 92, width: 46, height: 42, rx: 10, fill: "var(--alg-amber-bg)", stroke: "#d97706", "stroke-width": 2 });
      ctx.shape(sceneLayer, "text", { x: 61, y: 119, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-amber-fg)" }, fmt(cVal, 2));

      for (let i = 0; i < 4; i++) {
        ctx.shape(sceneLayer, "text", { x: cols[i], y: 119, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink)" }, fmt(coeffs[i], 1));
        if (i > 0) ctx.shape(sceneLayer, "text", { x: cols[i], y: 162, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--alg-ink-blue)" }, fmt(mults[i], 2));
      }

      ctx.shape(sceneLayer, "line", { x1: 86, y1: 182, x2: 298, y2: 182, stroke: "var(--alg-ink)", "stroke-width": 2.4 });
      for (let i = 0; i < 3; i++) {
        ctx.shape(sceneLayer, "text", { x: cols[i], y: 212, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink-teal)" }, fmt(q[i], 2));
      }
      ctx.shape(sceneLayer, "rect", { x: 242, y: 190, width: 52, height: 34, rx: 8, fill: isFactor ? "var(--alg-mint-bg)" : "var(--alg-violet-bg)", stroke: isFactor ? "var(--alg-ink-green)" : "var(--alg-ink-violet)", "stroke-width": 2 });
      ctx.shape(sceneLayer, "text", { x: 268, y: 212, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: isFactor ? "var(--alg-mint-fg)" : "var(--alg-violet-fg)" }, fmt(rem, 2));

      ctx.shape(sceneLayer, "text", { x: 172, y: 262, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-ink-teal)" }, `Q(x) = ${fmt(q[0], 1)}x² + (${fmt(q[1], 2)})x + (${fmt(q[2], 2)})`);
      ctx.shape(sceneLayer, "text", { x: 172, y: 292, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: isFactor ? "var(--alg-ink-green)" : "var(--alg-ink-violet)" }, isFactor ? `(x − ${fmt(cVal, 2)}) IS A FACTOR! (R = 0)` : `Remainder R = P(${fmt(cVal, 2)}) = ${fmt(rem, 2)}`);

      // Right: Graph P(x)
      ctx.shape(sceneLayer, "rect", { x: 334, y: 36, width: 278, height: 328, rx: 20, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "line", { x1: 348, y1: gy0, x2: 598, y2: gy0, stroke: "var(--alg-ink)", "stroke-width": 1.6 });
      ctx.shape(sceneLayer, "line", { x1: gx0, y1: 54, x2: gx0, y2: 348, stroke: "var(--alg-line-strong)", "stroke-width": 1.4 });

      const pts = [];
      for (let x = -2.8; x <= 3.2; x += 0.06) {
        const y = ((coeffs[0] * x + coeffs[1]) * x + coeffs[2]) * x + coeffs[3];
        if (y >= -5.5 && y <= 5.5) pts.push(toPx(x, y));
      }
      if (pts.length >= 2) ctx.shape(sceneLayer, "path", { d: H.pathFromPoints(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 3.5 });

      const [cx, cy] = toPx(cVal, clamp(rem, -5.5, 5.5));
      ctx.shape(sceneLayer, "line", { x1: cx, y1: gy0, x2: cx, y2: cy, stroke: "#d97706", "stroke-width": 2, "stroke-dasharray": "4 4" });
      ctx.shape(sceneLayer, "circle", { cx, cy, r: 6.5, fill: isFactor ? "#15803d" : "#6d28d9", stroke: "#fff", "stroke-width": 2 });

      H.moveHandle(cHandle, cx, gy0);

      ctx.status(isFactor ? `🌟 Zero remainder! P(${fmt(cVal, 2)}) = 0 proves (x − ${fmt(cVal, 2)}) divides P(x)!` : `Horner remainder R = ${fmt(rem, 2)} equals height P(${fmt(cVal, 2)}) on the graph!`);
      H.addReadout(ctx, [
        ["Divisor", `x − (${fmt(cVal, 2)})`],
        ["Remainder P(c)", fmt(rem, 2), isFactor ? "var(--alg-ink-green)" : "var(--alg-ink-violet)"],
        ["Factor?", isFactor ? "Yes! (R = 0)" : "No (R ≠ 0)", isFactor ? "var(--alg-ink-green)" : "var(--alg-ink-amber)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Snap Root c=1", () => { cVal = 1; ctx.sfx.win(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("Snap Root c=2", () => { cVal = 2; ctx.sfx.win(); render(); }, { className: "alg-btn-sky" }),
      ctx.btn("Snap Root c=−1", () => { cVal = -1; ctx.sfx.win(); render(); }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 4. UG: Partial Fraction Decomposition A/(x - p1) + B/(x - p2)
  function mountPartialFractionDecomposition(ctx) {
    G.create(ctx, {
      ariaLabel: "Partial fraction decomposition sum of simple poles",
      domain: [-5, 5],
      range: [-5, 5],
      params: { A: 1.5, B: -1.0 },
      axesOpts: { xLabel: "x", yLabel: "y" },
      handles: [
        { id: "p1", x: -1.5, y: 0, label: "p₁", color: "#0284c7", pulse: true, lockY: true, step: 0.5 },
        { id: "p2", x: 1.5, y: 0, label: "p₂", color: "#6d28d9", lockY: true, step: 0.5 },
      ],
      fns: [
        {
          color: "#0284c7",
          strokeWidth: 2,
          dash: "5 4",
          fn: (x, st) => {
            const d = x - st.handles.p1.x;
            return Math.abs(d) < 0.05 ? NaN : st.params.A / d;
          },
        },
        {
          color: "#6d28d9",
          strokeWidth: 2,
          dash: "5 4",
          fn: (x, st) => {
            const d = x - st.handles.p2.x;
            return Math.abs(d) < 0.05 ? NaN : st.params.B / d;
          },
        },
        {
          color: "#0f6e56",
          strokeWidth: 3.4,
          detectAsymptotes: true,
          fn: (x, st) => {
            const d1 = x - st.handles.p1.x;
            const d2 = x - st.handles.p2.x;
            if (Math.abs(d1) < 0.05 || Math.abs(d2) < 0.05) return NaN;
            return st.params.A / d1 + st.params.B / d2;
          },
        },
      ],
      onEval: (st) => {
        const p1 = st.handles.p1.x;
        const p2 = st.handles.p2.x;
        const { A, B } = st.params;
        const numX = A + B;
        const numC = -(A * p2 + B * p1);
        const collide = Math.abs(p1 - p2) < 0.1;
        return {
          status: collide
            ? `Poles merged at x = ${fmt(p1, 1)}! Simple poles collapse to (${fmt(numX, 1)}) / (x − ${fmt(p1, 1)})!`
            : `Green sum equals (${fmt(numX, 1)}x ${numC >= 0 ? "+" : "−"} ${fmt(Math.abs(numC), 2)}) / ((x−${fmt(p1, 1)})(x−${fmt(p2, 1)}))`,
          tone: collide ? "warn" : "good",
          readout: [
            ["Split Sum", `${fmt(A, 1)}/(x−${fmt(p1, 1)}) + ${fmt(B, 1)}/(x−${fmt(p2, 1)})`],
            ["Combined Top", `${fmt(numX, 1)}x ${numC >= 0 ? "+" : "−"} ${fmt(Math.abs(numC), 2)}`, "var(--alg-ink-teal)"],
          ],
        };
      },
      controls: [
        {
          type: "chips",
          options: [
            { value: "1.5,-1", label: "Opposite (1.5, −1)" },
            { value: "1,1", label: "Equal (1, 1)" },
            { value: "2,-2", label: "Dipole (2, −2)" },
          ],
          get: (st) => `${st.params.A},${st.params.B}`,
          onChange: (v, st) => {
            const [A, B] = v.split(",").map(Number);
            st.params.A = A;
            st.params.B = B;
          },
        },
      ],
    });
  }

  // 5. UG: Chebyshev Equioscillation Polynomials T_n(x)
  function mountChebyshevPolynomialWaves(ctx) {
    G.create(ctx, {
      ariaLabel: "Chebyshev polynomials T_n(x) on [-1, 1]",
      domain: [-1.35, 1.35],
      range: [-1.5, 1.5],
      params: { deg: 4 },
      axesOpts: { xLabel: "x", yLabel: "T_n(x)" },
      handles: [
        {
          id: "probe",
          x: 0.4,
          y: Math.cos(4 * Math.acos(0.4)),
          label: "x",
          color: "#d97706",
          pulse: true,
          snapY: (x, st) => {
            const xc = clamp(x, -1, 1);
            return Math.cos(st.params.deg * Math.acos(xc));
          },
        },
      ],
      fns: [
        {
          color: "#0f6e56",
          strokeWidth: 3.4,
          fn: (x, st) => {
            if (Math.abs(x) <= 1) return Math.cos(st.params.deg * Math.acos(clamp(x, -1, 1)));
            const ax = Math.abs(x);
            const sign = x < 0 && st.params.deg % 2 === 1 ? -1 : 1;
            return sign * Math.cosh(st.params.deg * Math.acosh(ax));
          },
        },
      ],
      onDraw: ({ overlayLayer, map, state }) => {
        const n = state.params.deg;
        // Draw Chebyshev equioscillation extrema x_k = cos(k pi / n)
        for (let k = 0; k <= n; k++) {
          const xk = Math.cos((k * Math.PI) / n);
          const yk = k % 2 === 0 ? 1 : -1;
          C.svgEl(ctx, overlayLayer, "circle", { cx: map.toSvgX(xk), cy: map.toSvgY(yk), r: 4.5, fill: "#6d28d9", stroke: "#fff", "stroke-width": 1.4 });
        }
        // [-1, 1] bounding rails
        C.svgEl(ctx, overlayLayer, "line", { x1: map.toSvgX(-1), y1: map.toSvgY(1), x2: map.toSvgX(1), y2: map.toSvgY(1), stroke: "#d97706", "stroke-dasharray": "4 4", opacity: 0.7 });
        C.svgEl(ctx, overlayLayer, "line", { x1: map.toSvgX(-1), y1: map.toSvgY(-1), x2: map.toSvgX(1), y2: map.toSvgY(-1), stroke: "#d97706", "stroke-dasharray": "4 4", opacity: 0.7 });
      },
      onEval: (st) => {
        const n = st.params.deg;
        const x = clamp(st.handles.probe.x, -1, 1);
        const theta = Math.acos(x);
        const val = Math.cos(n * theta);
        return {
          status: `T_${n}(${fmt(x, 2)}) = cos(${n}·θ) = ${fmt(val, 3)} — bounces across ${n + 1} equal extrema!`,
          tone: "good",
          readout: [
            ["Degree n", `T_${n}(x)`],
            ["Value", fmt(val, 3), "var(--alg-ink-teal)"],
            ["Extrema Count", `${n + 1} peaks at ±1`, "var(--alg-ink-violet)"],
          ],
        };
      },
      controls: [
        {
          type: "chips",
          options: [
            { value: "2", label: "T₂" },
            { value: "3", label: "T₃" },
            { value: "4", label: "T₄" },
            { value: "5", label: "T₅" },
            { value: "6", label: "T₆" },
          ],
          get: (st) => String(st.params.deg),
          onChange: (v, st) => { st.params.deg = Number(v); },
        },
      ],
    });
  }

  // 6. UG: Vandermonde & Lagrange Polynomial Interpolation
  function mountVandermondeInterpolation(ctx) {
    function lagrangeEval(x, pts) {
      let total = 0;
      for (let i = 0; i < pts.length; i++) {
        let term = pts[i].y;
        for (let j = 0; j < pts.length; j++) {
          if (i === j) continue;
          const denom = pts[i].x - pts[j].x;
          if (Math.abs(denom) < 0.15) return NaN;
          term *= (x - pts[j].x) / denom;
        }
        total += term;
      }
      return total;
    }

    G.create(ctx, {
      ariaLabel: "Vandermonde and Lagrange cubic interpolation through 4 points",
      domain: [-4, 4],
      range: [-4, 4],
      axesOpts: { xLabel: "x", yLabel: "P(x)" },
      handles: [
        { id: "p0", x: -2.5, y: -1, label: "P₀", color: "#0f6e56", pulse: true, step: 0.25, stepY: 0.25 },
        { id: "p1", x: -0.75, y: 1.5, label: "P₁", color: "#0284c7", step: 0.25, stepY: 0.25 },
        { id: "p2", x: 1.0, y: -0.5, label: "P₂", color: "#d97706", step: 0.25, stepY: 0.25 },
        { id: "p3", x: 2.5, y: 2.0, label: "P₃", color: "#6d28d9", step: 0.25, stepY: 0.25 },
      ],
      fns: [
        {
          color: "#0f6e56",
          strokeWidth: 3.4,
          fn: (x, st) => {
            const pts = [st.handles.p0, st.handles.p1, st.handles.p2, st.handles.p3];
            return lagrangeEval(x, pts);
          },
        },
      ],
      onEval: (st) => {
        const pts = [st.handles.p0, st.handles.p1, st.handles.p2, st.handles.p3];
        let minDx = Infinity;
        for (let i = 0; i < 4; i++) {
          for (let j = i + 1; j < 4; j++) minDx = Math.min(minDx, Math.abs(pts[i].x - pts[j].x));
        }
        const singular = minDx < 0.15;
        return {
          status: singular
            ? "⚠️ Two points share the same x! Vandermonde determinant Δ = ∏(xⱼ−xᵢ) = 0!"
            : `Unique degree ≤ 3 polynomial threads all 4 points (min |Δx| = ${fmt(minDx, 2)})!`,
          tone: singular ? "warn" : "good",
          readout: [
            ["Degree Bound", "≤ 3 (4 points)"],
            ["Vandermonde", singular ? "Singular (Δ=0)" : "Invertible!", singular ? "var(--alg-ink-crimson)" : "var(--alg-ink-green)"],
            ["P(0)", singular ? "—" : fmt(lagrangeEval(0, pts), 2)],
          ],
        };
      },
      controls: [
        {
          type: "button",
          label: "Reset Points",
          opts: { className: "alg-btn-sky" },
          onClick: (st) => {
            st.handles.p0 = { x: -2.5, y: -1 };
            st.handles.p1 = { x: -0.75, y: 1.5 };
            st.handles.p2 = { x: 1.0, y: -0.5 };
            st.handles.p3 = { x: 2.5, y: 2.0 };
          },
        },
      ],
    });
  }

  // 7. UG: Vector Space Basis & Span (StemEngines.geometry transform mode)
  function mountVectorSpaceBasisSpan(ctx) {
    const wb = Geom.create(ctx, {
      ariaLabel: "Vector space basis and linear span transform workbench",
      mode: "transform",
      matrix: [1.5, 0.5, 0.25, 1.25],
      controls: [
        {
          type: "button",
          label: "Orthonormal Basis",
          onClick: (st) => { st.matrix = [1, 0, 0, 1]; },
        },
        {
          type: "button",
          label: "Collapse Span (det=0)",
          onClick: (st) => { st.matrix = [1.5, 0.75, 1.0, 0.5]; },
        },
        {
          type: "button",
          label: "Shear Matrix",
          onClick: (st) => { st.matrix = [1, 1.2, 0, 1]; },
        },
      ],
    });
    return () => wb.destroy();
  }

  // 8. UG: Binomial Theorem & Pascal Identities
  function mountBinomialPascalAlgebra(ctx) {
    const H = helpers();
    const svg = ctx.svg("Binomial expansion Pascal weights and alternating sum", "0 0 640 400");
    ctx.stage.append(svg);

    let n = 4;
    let a = 1.0;
    let b = 1.0;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const trackX0 = 96;
    const trackW = 448;
    const toBx = (val) => trackX0 + ((val + 1.5) / 3.0) * trackW;

    const bHandle = ctx.handle(handleLayer, toBx(b), 336, {
      color: "#6d28d9",
      r: 13,
      hitR: 25,
      label: "b",
      pulse: true,
      attrs: { "aria-label": "Drag binomial parameter b" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round((((px - trackX0) / trackW) * 3.0 - 1.5) * 4) / 4, -1.5, 1.5);
          if (next !== b) { b = next; ctx.sfx.tone(240 + (b + 1.5) * 70, 0.05); render(); }
        },
      },
    });

    function comb(nn, kk) {
      let res = 1;
      for (let i = 1; i <= kk; i++) res = (res * (nn - i + 1)) / i;
      return Math.round(res);
    }

    function render() {
      sceneLayer.replaceChildren();
      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      const terms = [];
      let maxAbs = 0.5;
      let sum = 0;
      for (let k = 0; k <= n; k++) {
        const c = comb(n, k);
        const val = c * Math.pow(a, n - k) * Math.pow(b, k);
        terms.push({ k, c, val });
        sum += val;
        maxAbs = Math.max(maxAbs, Math.abs(val));
      }

      const zeroY = 186;
      const maxH = 74;
      const gap = 10;
      const barW = Math.min(68, Math.floor((544 - n * gap) / (n + 1)));
      const totalW = (n + 1) * (barW + gap) - gap;
      const startX = 320 - totalW / 2;
      const sup = (v) => String(v).replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[d]);

      ctx.shape(sceneLayer, "line", { x1: 42, y1: zeroY, x2: 598, y2: zeroY, stroke: "var(--alg-ink)", "stroke-width": 2 });

      for (let k = 0; k <= n; k++) {
        const t = terms[k];
        const h = clamp((Math.abs(t.val) / maxAbs) * maxH, 3, maxH);
        const bx = startX + k * (barW + gap);
        const by = t.val >= 0 ? zeroY - h : zeroY;
        ctx.shape(sceneLayer, "rect", {
          x: bx,
          y: by,
          width: barW,
          height: h,
          rx: 6,
          fill: t.val >= 0 ? "#0f6e56" : "#dc5434",
          opacity: 0.85,
        });
        ctx.shape(sceneLayer, "text", { x: bx + barW / 2, y: t.val >= 0 ? by - 7 : by + h + 15, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--alg-ink)" }, fmt(t.val, 2));
        ctx.shape(sceneLayer, "text", { x: bx + barW / 2, y: 298, "text-anchor": "middle", "font-size": n >= 6 ? 10 : 11, "font-weight": 800, fill: "var(--alg-ink-blue)" }, `${t.c}a${sup(n - k)}b${sup(k)}`);
      }

      const expected = Math.pow(a + b, n);
      C.callout(ctx, sceneLayer, 320, 54, `(1 + ${fmt(b, 2)})^${n} = Σ C(${n},k)·1·(${fmt(b, 2)})^k = ${fmt(expected, 3)}`, {
        bg: Math.abs(expected) < 1e-3 ? "var(--alg-amber-bg)" : "var(--alg-mint-bg)",
        color: Math.abs(expected) < 1e-3 ? "var(--alg-amber-fg)" : "var(--alg-mint-fg)",
        stroke: "var(--alg-ink-teal)",
        fontSize: 13,
      });

      ctx.shape(sceneLayer, "line", { x1: trackX0, y1: 336, x2: trackX0 + trackW, y2: 336, stroke: "var(--alg-line-strong)", "stroke-width": 4 });
      for (const tick of [-1, 0, 1]) {
        ctx.shape(sceneLayer, "text", { x: toBx(tick), y: 364, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-muted)" }, `b=${tick}`);
      }
      H.moveHandle(bHandle, toBx(b), 336);

      ctx.status(Math.abs(a + b) < 1e-3 ? `✨ Alternating sum! (1 − 1)^${n} = 0 cancels positive and negative Pascal bars!` : `Binomial sum equals (${fmt(a + b, 2)})^${n} = ${fmt(sum, 3)}`);
      H.addReadout(ctx, [
        ["Degree n", `Row ${n} of Pascal`],
        ["b Value", fmt(b, 2), "var(--alg-ink-violet)"],
        ["Sum (1+b)ⁿ", fmt(sum, 3), "var(--alg-ink-teal)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "2", label: "n=2" },
          { value: "3", label: "n=3" },
          { value: "4", label: "n=4" },
          { value: "5", label: "n=5" },
          { value: "6", label: "n=6" },
        ],
        String(n),
        (v) => { n = Number(v); render(); },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("b = 1 (Sum 2ⁿ)", () => { b = 1; ctx.sfx.chime(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("b = −1 (Alt Sum = 0)", () => { b = -1; ctx.sfx.win(); render(); }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "polynomial-multiplicity",
      tier: "ug",
      icon: "🏀",
      title: "Roots & Multiplicity Bouncer",
      prompt: "Drag roots r₁, r₂, r₃ together — watch double roots bounce and triple roots flatten!",
      speech: {
        en: "Merge two roots together and watch the curve bounce cleanly off the x-axis!",
        fr: "Rapproche deux racines et regarde la courbe rebondir sur l'axe des x !",
        zh: "把两个根拖到一起，看曲线在二重根处反弹，在三重根处平缓穿过！",
        yue: "將兩個根拉埋一齊，睇下曲線點樣喺二重根反彈、喺三重根平緩穿過！",
      },
      biggerIdea: {
        summary: "Odd-multiplicity factors like (x − r)¹ or (x − r)³ change sign and cross the axis; even-multiplicity factors like (x − r)² never change sign, so they kiss and bounce.",
        formula: "P(x) = (x − r₁)(x − r₂)(x − r₃)",
        note: "Compare simple roots, double bounce, and triple inflection presets.",
      },
      mount: (ctx) => mountPolyMultiplicity(helpers().wrapCtx(ctx)),
    },
    {
      id: "polynomial-factor-grid",
      tier: "ug",
      icon: "🧩",
      title: "Box Factoring & Vieta's Roots",
      prompt: "Drag roots r and s on the graph and tap the 4 area tiles to link box area to Vieta's sum & product!",
      speech: {
        en: "Slide the two roots and see how the four area box tiles always add up to the middle coefficient and multiply to the corner!",
        fr: "Déplace les deux racines et observe comment les quatre carreaux de la boîte donnent la somme et le produit de Viète !",
        zh: "拖动抛物线的两个根，在四格面积方块里一眼看穿韦达定理的和与积！",
        yue: "拉動拋物線嘅兩個根，喺四格面積方塊入面一眼睇穿韋達定理嘅和同積！",
      },
      biggerIdea: {
        summary: "Multiplying (x − r)(x − s) fills a cozy four-room rectangle: x², two side wings −rx and −sx, and a corner tile rs. That is why the roots always sum to −b and multiply to c!",
        formula: "(x − r)(x − s) = x² − (r + s)x + r·s   ⇒   r + s = −b,  r·s = c",
        note: "Toggle between (x + p)(x + q) box form and (x − r)(x − s) root form to compare signs.",
      },
      mount: (ctx) => mountPolynomialFactorGrid(helpers().wrapCtx(ctx)),
    },
    {
      id: "polynomial-long-division-horner",
      tier: "ug",
      icon: "🧮",
      title: "Horner's Rule & Remainder",
      prompt: "Drag divisor c along the x-axis to see synthetic division's remainder match P(c)!",
      speech: {
        en: "Slide c along the axis and watch Horner's remainder equal the curve's height P(c)!",
        fr: "Glisse c sur l'axe et vérifie que le reste de Horner égale toujours P(c) !",
        zh: "拖动除数根 c，看综合除法算出的余数正好等于曲线在 c 处的高度 P(c)！",
        yue: "拉動除數 c，睇住綜合除法計出嘅餘數啱啱等於曲線高度 P(c)！",
      },
      biggerIdea: {
        summary: "By the Remainder Theorem, dividing P(x) by (x − c) always leaves remainder P(c). Thus (x − c) is a factor if and only if P(c) = 0.",
        formula: "P(x) = (x − c)·Q(x) + P(c)",
        note: "Snap c to 1, 2, or −1 to watch the remainder drop to 0.",
      },
      mount: (ctx) => mountHornerRemainder(helpers().wrapCtx(ctx)),
    },
    {
      id: "partial-fraction-decomposition",
      tier: "ug",
      icon: "⚗️",
      title: "Partial Fraction Splitting",
      prompt: "Drag poles p₁ and p₂ to see how simple fractions A/(x−p₁) + B/(x−p₂) combine into one rational curve!",
      speech: {
        en: "Add two simple pole fractions together and watch them merge into one combined rational function!",
        fr: "Additionne deux fractions simples à pôles uniques pour former une fraction rationnelle !",
        zh: "把两个简单极点分式相加，直观理解有理函数的部分分式分解！",
        yue: "將兩個簡單極點分式加埋，一眼睇明有理函數點樣拆成部分分式！",
      },
      biggerIdea: {
        summary: "Partial fractions undo common denominators, breaking a degree-2 denominator into simple 1/(x − p) pieces that are effortless to integrate or invert.",
        formula: "A/(x − p₁) + B/(x − p₂) = ((A+B)x − (Ap₂+Bp₁)) / ((x−p₁)(x−p₂))",
        note: "Compare opposite residues (1.5, −1) with equal residues (1, 1).",
      },
      mount: (ctx) => mountPartialFractionDecomposition(helpers().wrapCtx(ctx)),
    },
    {
      id: "chebyshev-polynomial-waves",
      tier: "ug",
      icon: "〰️",
      title: "Chebyshev Waves Tₙ(x)",
      prompt: "Drag probe x and step degree n to watch Tₙ(x) bounce equally between −1 and +1!",
      speech: {
        en: "Watch Chebyshev polynomials ripple evenly between minus one and plus one with n plus one peaks!",
        fr: "Observe les polynômes de Tchebychev osciller régulièrement entre −1 et +1 !",
        zh: "拖动探测点并切换阶数 n，看切比雪夫多项式在 [-1, 1] 内等幅振荡于 ±1 之间！",
        yue: "拉動探測點同切換次數 n，睇住切比雪夫多項式喺 [-1, 1] 入面等幅振盪！",
      },
      biggerIdea: {
        summary: "Tₙ(cos θ) = cos(nθ) turns trigonometric multiple angles into polynomials with the smallest possible max wiggle on [−1, 1] for a given leading term.",
        formula: "Tₙ₊₁(x) = 2x·Tₙ(x) − Tₙ₋₁(x),   |Tₙ(x)| ≤ 1 on [−1, 1]",
        note: "Notice the purple dots mark all n + 1 equioscillation extrema.",
      },
      mount: (ctx) => mountChebyshevPolynomialWaves(helpers().wrapCtx(ctx)),
    },
    {
      id: "vandermonde-interpolation",
      tier: "ug",
      icon: "📍",
      title: "Vandermonde Interpolation",
      prompt: "Drag the 4 points P₀..P₃ anywhere — one unique cubic always threads every dot unless two share x!",
      speech: {
        en: "Drag four points around and watch a unique cubic bend smoothly through all four!",
        fr: "Déplace quatre points et regarde l'unique polynôme de degré 3 passer par tous !",
        zh: "任意拖动四个控制点，只要横坐标互不相同，总有唯一一条三次多项式穿过它们！",
        yue: "任意拉動四個控制點，只要 x 坐標唔重疊，就一定有唯一一條三次多項式穿過全部！",
      },
      biggerIdea: {
        summary: "Solving for P(x) = c₀ + c₁x + c₂x² + c₃x³ through 4 points yields a Vandermonde matrix whose determinant equals ∏_{i<j}(xⱼ − xᵢ).",
        formula: "det(V) = ∏_{0 ≤ i < j ≤ n} (xⱼ − xᵢ) ≠ 0",
        note: "Try dragging two points to the same vertical line xᵢ = xⱼ to trigger det(V) = 0.",
      },
      mount: (ctx) => mountVandermondeInterpolation(helpers().wrapCtx(ctx)),
    },
    {
      id: "vector-space-basis-span",
      tier: "ug",
      icon: "🧭",
      title: "Vector Space Basis & Span",
      prompt: "Drag basis vectors e₁ and e₂ to warp the unit circle and watch span collapse when det(A) = 0!",
      speech: {
        en: "Drag the two basis arrows and watch what happens to the plane when they line up!",
        fr: "Déplace les deux vecteurs de base et regarde le plan s'écraser dès qu'ils sont colinéaires !",
        zh: "拖动基底向量 e₁ 和 e₂，看线性变换拉伸圆变成椭圆，或共线塌缩成一维直线！",
        yue: "拉動基底向量 e₁ 同 e₂，睇住線性變換將圓變橢圓，或者共線塌縮成一條直線！",
      },
      biggerIdea: {
        summary: "Two vectors in ℝ² form a basis spanning the whole plane exactly when they are linearly independent (det(A) ≠ 0). Real eigenvectors stay on their purple dashed lines!",
        formula: "Span(v₁, v₂) = ℝ²  ⇔  det([v₁ v₂]) ≠ 0",
        note: "Tap Collapse Span (det=0) to make e₁ and e₂ linearly dependent.",
      },
      mount: (ctx) => mountVectorSpaceBasisSpan(helpers().wrapCtx(ctx)),
    },
    {
      id: "binomial-pascal-algebra",
      tier: "ug",
      icon: "🔺",
      title: "Binomial Theorem & Pascal",
      prompt: "Drag b and step degree n to inspect every Pascal term C(n,k)·bᵏ and test b = −1 cancellation!",
      speech: {
        en: "Slide b to minus one and watch positive and negative Pascal bars cancel completely to zero!",
        fr: "Glisse b vers −1 et regarde les termes positifs et négatifs de Pascal s'annuler à zéro !",
        zh: "把参数 b 拖到负一，看杨辉三角正负交错项刚好抵消归零！",
        yue: "將參數 b 拉去負一，睇住楊輝三角正負相間項啱啱好抵消變零！",
      },
      biggerIdea: {
        summary: "Expanding (a + b)ⁿ counts every way to choose b k times out of n factors, weighting each power by Pascal's binomial coefficient C(n, k).",
        formula: "(a + b)ⁿ = Σ_{k=0}^n C(n, k) aⁿ⁻ᵏ bᵏ",
        note: "Setting a = 1, b = 1 proves Σ C(n,k) = 2ⁿ; setting b = −1 proves alternating sums vanish.",
      },
      mount: (ctx) => mountBinomialPascalAlgebra(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("algebra", "u4-polynomial-algebra", chapters);
})();
