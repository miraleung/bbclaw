/* Unit 7 (PhD): Galois Theory, Elliptic Curves, Lie Brackets, Homological & Categorical Algebra — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const { clamp, fmt } = C;

  function helpers() {
    return window.AlgebraLab;
  }

  // 1. PhD: Galois Automorphism Permutations (existing)
  function mountGaloisPermutations(ctx) {
    const H = helpers();
    const svg = ctx.svg("Galois automorphism permutations of sqrt(2) and sqrt(3)", "0 0 640 400");
    ctx.stage.append(svg);

    let s2 = 1;
    let s3 = 1;

    const diagLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const btnLayer = ctx.shape(svg, "g", {});

    function render() {
      diagLayer.replaceChildren();
      btnLayer.replaceChildren();

      const r2 = Math.SQRT2;
      const r3 = Math.sqrt(3);
      const roots = [
        { label: "+√2 + √3", val: s2 * r2 + s3 * r3, x: 164, y: 112, c: "#0b5d48" },
        { label: "−√2 + √3", val: -s2 * r2 + s3 * r3, x: 476, y: 112, c: "#035c8d" },
        { label: "+√2 − √3", val: s2 * r2 - s3 * r3, x: 164, y: 284, c: "#9a3e06" },
        { label: "−√2 − √3", val: -s2 * r2 - s3 * r3, x: 476, y: 284, c: "#5b21b6" },
      ];

      ctx.shape(diagLayer, "rect", { x: 86, y: 58, width: 468, height: 284, rx: 22, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(diagLayer, "line", { x1: 164, y1: 112, x2: 476, y2: 112, stroke: "#0284c7", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
      ctx.shape(diagLayer, "line", { x1: 164, y1: 284, x2: 476, y2: 284, stroke: "#0284c7", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
      ctx.shape(diagLayer, "line", { x1: 164, y1: 112, x2: 164, y2: 284, stroke: "#d97706", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
      ctx.shape(diagLayer, "line", { x1: 476, y1: 112, x2: 476, y2: 284, stroke: "#d97706", "stroke-width": 2.5, "stroke-dasharray": "6 4" });

      ctx.shape(diagLayer, "text", { x: 320, y: 98, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-ink-blue)" }, "σ₁: √2 ↦ −√2");
      ctx.shape(diagLayer, "text", { x: 320, y: 204, "text-anchor": "middle", "font-size": 16, "font-weight": 900 }, "Gal(ℚ(√2, √3)/ℚ) ≅ ℤ₂ × ℤ₂");
      ctx.shape(diagLayer, "text", { x: 320, y: 226, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--muted)" }, "Minimal Poly: x⁴ − 10x² + 1 = 0");

      roots.forEach((rt, idx) => {
        const g = ctx.shape(btnLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Root ${rt.label}` });
        ctx.shape(g, "rect", { x: rt.x - 66, y: rt.y - 26, width: 132, height: 52, rx: 14, fill: rt.c });
        ctx.shape(g, "text", { x: rt.x, y: rt.y - 2, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#ffffff", "pointer-events": "none" }, fmt(rt.val, 3));
        ctx.shape(g, "text", { x: rt.x, y: rt.y + 16, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "#ffffff", "pointer-events": "none" }, `r${idx + 1}`);
        g.addEventListener("click", () => { s2 = -s2; ctx.sfx.whoosh(); render(); });
      });

      const e1 = roots.reduce((s, r) => s + r.val, 0);
      const e2 = roots[0].val * roots[1].val + roots[0].val * roots[2].val + roots[0].val * roots[3].val + roots[1].val * roots[2].val + roots[1].val * roots[3].val + roots[2].val * roots[3].val;
      const e4 = roots.reduce((p, r) => p * r.val, 1);

      ctx.status(`Permuted signs (s₂=${s2 > 0 ? "+" : "−"}, s₃=${s3 > 0 ? "+" : "−"}): symmetric sums e₁, e₂, e₄ stay fixed in ℚ!`);
      H.addReadout(ctx, [
        ["Active Signs", `(${s2 > 0 ? "+" : "−"}√2, ${s3 > 0 ? "+" : "−"}√3)`],
        ["Sum e₁ = Σ rᵢ", fmt(e1, 2), "var(--alg-ink-teal)"],
        ["Pair Sum e₂", fmt(e2, 2), "var(--alg-ink-blue)"],
        ["Product e₄ = Π rᵢ", fmt(e4, 2), "var(--alg-ink-violet)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Swap √2 ↔ −√2 (σ₁)", () => { s2 = -s2; ctx.sfx.whoosh(); render(); }, { className: "alg-btn-sky" }),
      ctx.btn("Swap √3 ↔ −√3 (σ₂)", () => { s3 = -s3; ctx.sfx.whoosh(); render(); }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 2. PhD: Commutative Ring Ideals & Quotient Grid (existing)
  function mountRingIdeals(ctx) {
    const H = helpers();
    const svg = ctx.svg("Gaussian integer ring Z[i] ideal lattice and quotient cosets", "0 0 640 400");
    ctx.stage.append(svg);

    let gen = [2, 1];
    let selected = [1, 2];

    const gridLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const ptsLayer = ctx.shape(svg, "g", {});

    const ox = 230, oy = 200, step = 36;
    const toPx = (a, b) => [ox + a * step, oy - b * step];
    const normSq = (a, b) => a * a + b * b;

    function divideGaussian(za, zb, ga, gb) {
      const n = Math.max(1, normSq(ga, gb));
      const qRe = Math.round((za * ga + zb * gb) / n);
      const qIm = Math.round((zb * ga - za * gb) / n);
      return { qRe, qIm, rRe: za - (qRe * ga - qIm * gb), rIm: zb - (qRe * gb + qIm * ga) };
    }

    function render() {
      gridLayer.replaceChildren();
      ptsLayer.replaceChildren();

      ctx.shape(gridLayer, "rect", { x: 84, y: 54, width: 292, height: 292, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(gridLayer, "line", { x1: 96, y1: oy, x2: 364, y2: oy, stroke: "var(--line-strong)" });
      ctx.shape(gridLayer, "line", { x1: ox, y1: 68, x2: ox, y2: 332, stroke: "var(--line-strong)" });

      const [ga, gb] = gen;
      const cosetColors = ["#d4f3e5", "#d9effd", "#fde9c6", "#ede6fe", "#fce0ee"];

      for (let a = -3; a <= 3; a++) {
        for (let b = -3; b <= 3; b++) {
          const [px, py] = toPx(a, b);
          const { rRe, rIm } = divideGaussian(a, b, ga, gb);
          const inIdeal = rRe === 0 && rIm === 0;
          const isGen = a === ga && b === gb;
          const isSel = a === selected[0] && b === selected[1];
          const cosetHash = Math.abs(rRe * 3 + rIm * 5) % cosetColors.length;

          const g = ctx.shape(ptsLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Select lattice point ${a} plus ${b}i` });
          ctx.shape(g, "circle", { cx: px, cy: py, r: isSel ? 13 : inIdeal ? 10 : 7, fill: inIdeal ? "#d97706" : cosetColors[cosetHash], stroke: isSel ? "#0f6e56" : isGen ? "#662d04" : "var(--line-strong)", "stroke-width": isSel ? 3.2 : 1.5 });
          g.addEventListener("click", () => { selected = [a, b]; ctx.sfx.pop(); render(); });
        }
      }

      const { qRe, qIm, rRe, rIm } = divideGaussian(selected[0], selected[1], ga, gb);
      const qSize = normSq(ga, gb);

      ctx.shape(gridLayer, "rect", { x: 396, y: 66, width: 210, height: 268, rx: 18, fill: "var(--surface-lowest)", stroke: "var(--line)" });
      ctx.shape(gridLayer, "text", { x: 501, y: 98, "text-anchor": "middle", "font-size": 14, "font-weight": 800 }, "ℤ[x]/(x²+1) ≅ ℤ[i]");
      ctx.shape(gridLayer, "text", { x: 501, y: 132, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--alg-ink-amber)" }, `Ideal I = (${ga} + ${gb}i)`);
      ctx.shape(gridLayer, "text", { x: 501, y: 162, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--alg-ink-teal)" }, `|ℤ[i]/I| = N(g) = ${qSize}`);
      ctx.shape(gridLayer, "line", { x1: 418, y1: 184, x2: 584, y2: 184, stroke: "var(--line)" });
      ctx.shape(gridLayer, "text", { x: 501, y: 214, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--muted)" }, `Selected: ${selected[0]} + ${selected[1]}i`);
      ctx.shape(gridLayer, "text", { x: 501, y: 244, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-blue)" }, `Quotient: ${qRe} + ${qIm}i`);
      ctx.shape(gridLayer, "text", { x: 501, y: 274, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-violet)" }, `Coset mod I: ${rRe} + ${rIm}i`);

      ctx.status(`Ideal (${ga} + ${gb}i) splits ℤ[i] into ${qSize} cosets — tap any dot to inspect its coset!`);
      H.addReadout(ctx, [
        ["Generator g", `${ga} + ${gb}i`, "var(--alg-ink-amber)"],
        ["Quotient Size", `N(g) = ${qSize} cosets`, "var(--alg-ink-teal)"],
        ["Remainder mod I", `${rRe} + ${rIm}i`, "var(--alg-ink-violet)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup([{ value: "1,1", label: "(1+i)" }, { value: "2,0", label: "(2)" }, { value: "2,1", label: "(2+i)" }, { value: "1,2", label: "(1+2i)" }], `${gen[0]},${gen[1]}`, (v) => {
        gen = v.split(",").map(Number);
        render();
      }),
    ]);

    render();
  }

  // 3. PhD: Elliptic Curve Group Law y^2 = x^3 + ax + b
  function mountEllipticCurveGroupLaw(ctx) {
    const H = helpers();
    const svg = ctx.svg("Elliptic curve chord and tangent group addition P + Q", "0 0 640 400");
    ctx.stage.append(svg);

    let a = -2;
    let b = 2;
    let pxCoord = -1.2;
    let qxCoord = 0.5;
    let pSign = 1;
    let qSign = 1;
    let doubling = false;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 310, oy = 200, sc = 48;
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];

    function rhs(x) {
      return x * x * x + a * x + b;
    }

    function snapXOnCurve(rawX) {
      let x = clamp(rawX, -2.5, 2.8);
      if (rhs(x) >= 0) return x;
      // Find nearest x where x^3 + ax + b >= 0
      for (let d = 0.05; d < 4; d += 0.05) {
        if (rhs(clamp(x + d, -2.5, 2.8)) >= 0) return clamp(x + d, -2.5, 2.8);
        if (rhs(clamp(x - d, -2.5, 2.8)) >= 0) return clamp(x - d, -2.5, 2.8);
      }
      return 1.5;
    }

    const pHandle = ctx.handle(handleLayer, ...toPx(pxCoord, 1), {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag point P along elliptic curve" },
      onDrag: {
        onMove: (mx, my) => {
          pxCoord = snapXOnCurve((mx - ox) / sc);
          pSign = my <= oy ? 1 : -1;
          ctx.sfx.tone(240 + (pxCoord + 2) * 50, 0.05);
          render();
        },
      },
    });

    const qHandle = ctx.handle(handleLayer, ...toPx(qxCoord, 1), {
      color: "#0284c7",
      r: 12,
      hitR: 25,
      label: "Q",
      attrs: { "aria-label": "Drag point Q along elliptic curve" },
      onDrag: {
        onMove: (mx, my) => {
          if (doubling) return;
          qxCoord = snapXOnCurve((mx - ox) / sc);
          qSign = my <= oy ? 1 : -1;
          ctx.sfx.tone(280 + (qxCoord + 2) * 50, 0.05);
          render();
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 26, y: 24, width: 588, height: 352, rx: 20, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(plotLayer, "line", { x1: 42, y1: oy, x2: 598, y2: oy, stroke: "var(--alg-line-strong)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: ox, y1: 36, x2: ox, y2: 364, stroke: "var(--alg-line-strong)", "stroke-width": 1.6 });

      // Plot upper and lower branches of y^2 = x^3 + ax + b
      for (const sgn of [1, -1]) {
        let seg = [];
        for (let x = -3.2; x <= 3.6; x += 0.03) {
          const val = rhs(x);
          if (val >= 0) {
            const y = sgn * Math.sqrt(val);
            if (Math.abs(y) <= 3.4) seg.push(toPx(x, y));
          } else if (seg.length >= 2) {
            ctx.shape(plotLayer, "path", { d: H.pathFromPoints(seg), fill: "none", stroke: "#0f6e56", "stroke-width": 3.4 });
            seg = [];
          }
        }
        if (seg.length >= 2) ctx.shape(plotLayer, "path", { d: H.pathFromPoints(seg), fill: "none", stroke: "#0f6e56", "stroke-width": 3.4 });
      }

      pxCoord = snapXOnCurve(pxCoord);
      const py = pSign * Math.sqrt(Math.max(0, rhs(pxCoord)));
      if (doubling) { qxCoord = pxCoord; qSign = pSign; }
      else qxCoord = snapXOnCurve(qxCoord);
      const qy = qSign * Math.sqrt(Math.max(0, rhs(qxCoord)));

      const disc = -16 * (4 * a * a * a + 27 * b * b);
      let sumDesc = "∞ (Identity)";

      const dx = qxCoord - pxCoord;
      const isTangent = doubling || Math.abs(dx) < 0.06 && Math.abs(qy - py) < 0.1;
      const isInverse = !isTangent && Math.abs(dx) < 0.06 && Math.abs(qy + py) < 0.25;

      if (isInverse || (isTangent && Math.abs(py) < 0.06)) {
        const [sx] = toPx(pxCoord, 0);
        ctx.shape(plotLayer, "line", { x1: sx, y1: 42, x2: sx, y2: 358, stroke: "#dc5434", "stroke-width": 2.4, "stroke-dasharray": "5 4" });
        sumDesc = "𝒪 (Point at ∞)";
      } else {
        const m = isTangent
          ? (3 * pxCoord * pxCoord + a) / (2 * py)
          : (qy - py) / dx;
        const xr = m * m - pxCoord - qxCoord;
        const yr = -(py + m * (xr - pxCoord)); // reflected point P + Q = (xr, yr)
        const rNegY = -yr; // third intersection R = (xr, -yr)

        // Secant / tangent line across viewport
        const xL = -3.0, xR = 3.5;
        const yL = py + m * (xL - pxCoord);
        const yR = py + m * (xR - pxCoord);
        ctx.shape(plotLayer, "line", {
          x1: toPx(xL, clamp(yL, -3.5, 3.5))[0],
          y1: toPx(xL, clamp(yL, -3.5, 3.5))[1],
          x2: toPx(xR, clamp(yR, -3.5, 3.5))[0],
          y2: toPx(xR, clamp(yR, -3.5, 3.5))[1],
          stroke: "#d97706",
          "stroke-width": 2.2,
        });

        if (Math.abs(xr) <= 4.2 && Math.abs(yr) <= 3.6) {
          const [rx, ryNeg] = toPx(xr, rNegY);
          const [, ryPos] = toPx(xr, yr);
          ctx.shape(plotLayer, "line", { x1: rx, y1: ryNeg, x2: rx, y2: ryPos, stroke: "#6d28d9", "stroke-width": 2, "stroke-dasharray": "4 4" });
          ctx.shape(plotLayer, "circle", { cx: rx, cy: ryNeg, r: 5.5, fill: "#d97706", stroke: "#fff", "stroke-width": 1.6 });
          ctx.shape(plotLayer, "circle", { cx: rx, cy: ryPos, r: 7.5, fill: "#6d28d9", stroke: "#fff", "stroke-width": 2 });
          C.callout(ctx, plotLayer, rx + 36, ryPos - 16, "P+Q", { fontSize: 11, stroke: "#6d28d9" });
        }
        sumDesc = `(${fmt(xr, 2)}, ${fmt(yr, 2)})`;
      }

      H.moveHandle(pHandle, ...toPx(pxCoord, py));
      qHandle.style.display = doubling ? "none" : "";
      H.moveHandle(qHandle, ...toPx(qxCoord, qy));

      ctx.status(Math.abs(disc) < 1e-3 ? "⚠️ Singular curve Δ = 0 (cusp/node)!" : `${doubling ? "Tangent doubling 2P" : "Chord addition P + Q"} = ${sumDesc}`);
      H.addReadout(ctx, [
        ["Curve", `y² = x³ ${a >= 0 ? "+" : "−"} ${Math.abs(a)}x ${b >= 0 ? "+" : "−"} ${Math.abs(b)}`],
        ["Discriminant Δ", fmt(disc, 0), Math.abs(disc) < 1e-3 ? "var(--alg-ink-crimson)" : "var(--alg-ink-teal)"],
        [doubling ? "2P" : "P + Q", sumDesc, "var(--alg-ink-violet)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "-2,2", label: "a=−2, b=2" },
          { value: "-1,1", label: "a=−1, b=1" },
          { value: "0,1", label: "a=0, b=1" },
          { value: "0,0", label: "Cusp (Δ=0)" },
        ],
        `${a},${b}`,
        (v) => {
          const [na, nb] = v.split(",").map(Number);
          a = na;
          b = nb;
          render();
        },
      ),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("Toggle Chord ↔ Tangent (2P)", () => { doubling = !doubling; ctx.sfx.chime(); render(); }, { className: "alg-btn-violet" }),
    ]);

    render();
  }

  // 4. PhD: Lie Brackets & Commutator Flow [X, Y] in sl(2) / Heisenberg
  function mountLieBracketsCommutator(ctx) {
    const H = helpers();
    const svg = ctx.svg("Lie bracket commutator loop non-closure", "0 0 640 400");
    ctx.stage.append(svg);

    // Vector fields in R^2 representing Heisenberg algebra:
    // X = d/dx,  Y = d/dy + x * d/dz (projected or planar affine: X=(1, 0), Y=(0, 1 + 0.6*x))
    // Flow loop: +t X -> +t Y -> -t X -> -t Y leaves gap ~ t^2 [X, Y]!
    let eps = 1.0;
    let shear = 0.7; // controls [X, Y] strength

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 204, oy = 250, sc = 92;
    const toPx = (x, y) => [ox + x * sc, oy - y * sc];

    const epsHandle = ctx.handle(handleLayer, ...toPx(eps, 0), {
      color: "#0f6e56",
      r: 13,
      hitR: 25,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag flow step size t" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - ox) / sc) * 10) / 10, 0.3, 1.5);
          if (next !== eps) { eps = next; ctx.sfx.tone(240 + eps * 120, 0.05); render(); }
        },
      },
    });

    const shearHandle = ctx.handle(handleLayer, 510, 120 + (1.2 - shear) * 100, {
      color: "#6d28d9",
      r: 12,
      hitR: 25,
      label: "κ",
      attrs: { "aria-label": "Drag curvature coupling kappa" },
      onDrag: {
        onMove: (_px, py) => {
          const next = clamp(Math.round((1.2 - (py - 120) / 100) * 10) / 10, 0.0, 1.2);
          if (next !== shear) { shear = next; ctx.sfx.pop(); render(); }
        },
      },
    });

    function integrate(p, vecFn, t) {
      const steps = 16;
      const dt = t / steps;
      let cur = { ...p };
      const pts = [toPx(cur.x, cur.y)];
      for (let i = 0; i < steps; i++) {
        const v1 = vecFn(cur);
        const mid = { x: cur.x + 0.5 * dt * v1.x, y: cur.y + 0.5 * dt * v1.y };
        const v2 = vecFn(mid);
        cur = { x: cur.x + dt * v2.x, y: cur.y + dt * v2.y };
        pts.push(toPx(cur.x, cur.y));
      }
      return { end: cur, pts };
    }

    function render() {
      sceneLayer.replaceChildren();
      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      // Vector field X(x,y) = (1, 0), Y(x,y) = (0, 1 + shear*x) => [X, Y] = (0, shear)
      const X = () => ({ x: 1, y: 0 });
      const Y = (p) => ({ x: 0, y: 1 + shear * p.x });

      const p0 = { x: 0, y: 0 };
      const s1 = integrate(p0, X, eps);
      const s2 = integrate(s1.end, Y, eps);
      const s3 = integrate(s2.end, X, -eps);
      const s4 = integrate(s3.end, Y, -eps);

      // Subtle background grid
      for (let g = -1; g <= 2; g += 0.5) {
        const [gx] = toPx(g, 0);
        const [, gy] = toPx(0, g);
        if (gx >= 64 && gx <= 430) ctx.shape(sceneLayer, "line", { x1: gx, y1: 48, x2: gx, y2: 332, stroke: "var(--alg-line)", opacity: 0.55 });
        if (gy >= 48 && gy <= 332) ctx.shape(sceneLayer, "line", { x1: 64, y1: gy, x2: 430, y2: gy, stroke: "var(--alg-line)", opacity: 0.55 });
      }

      ctx.shape(sceneLayer, "path", { d: H.pathFromPoints(s1.pts), fill: "none", stroke: "#0f6e56", "stroke-width": 3.5 });
      ctx.shape(sceneLayer, "path", { d: H.pathFromPoints(s2.pts), fill: "none", stroke: "#0284c7", "stroke-width": 3.5 });
      ctx.shape(sceneLayer, "path", { d: H.pathFromPoints(s3.pts), fill: "none", stroke: "#d97706", "stroke-width": 3.5 });
      ctx.shape(sceneLayer, "path", { d: H.pathFromPoints(s4.pts), fill: "none", stroke: "#6d28d9", "stroke-width": 3.5 });

      const [x0, y0] = toPx(0, 0);
      const [xe, ye] = toPx(s4.end.x, s4.end.y);
      ctx.shape(sceneLayer, "circle", { cx: x0, cy: y0, r: 6, fill: "var(--alg-ink)" });
      ctx.shape(sceneLayer, "line", { x1: x0, y1: y0, x2: xe, y2: ye, stroke: "#dc5434", "stroke-width": 3.2, "stroke-dasharray": "4 3" });
      ctx.shape(sceneLayer, "circle", { cx: xe, cy: ye, r: 7, fill: "#dc5434", stroke: "#fff", "stroke-width": 2 });

      // Right gauge for kappa
      ctx.shape(sceneLayer, "rect", { x: 454, y: 64, width: 136, height: 268, rx: 16, fill: "var(--alg-panel-alt)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 522, y: 94, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--alg-ink)" }, "Bracket [X, Y]");
      ctx.shape(sceneLayer, "line", { x1: 510, y1: 120, x2: 510, y2: 240, stroke: "var(--alg-line-strong)", "stroke-width": 4 });
      ctx.shape(sceneLayer, "text", { x: 522, y: 282, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-ink-crimson)" }, `Gap = ${fmt(s4.end.y, 3)}`);
      ctx.shape(sceneLayer, "text", { x: 522, y: 306, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--alg-ink-violet)" }, `t²·κ = ${fmt(eps * eps * shear, 3)}`);

      H.moveHandle(epsHandle, ...toPx(eps, 0));
      H.moveHandle(shearHandle, 510, 120 + (1.2 - shear) * 100);

      ctx.status(shear < 0.05 ? "Commuting fields ([X, Y] = 0): loop closes back to origin!" : `Non-commuting flows leave a Lie bracket gap ≈ t²[X, Y] = ${fmt(s4.end.y, 3)}!`);
      H.addReadout(ctx, [
        ["Loop Order", "+tX → +tY → −tX → −tY"],
        ["Measured Gap", fmt(s4.end.y, 3), "var(--alg-ink-crimson)"],
        ["BCH Prediction", `t²κ = ${fmt(eps * eps * shear, 3)}`, "var(--alg-ink-violet)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Abelian Loop (κ = 0)", () => { shear = 0; ctx.sfx.win(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("Curved Lie Bracket (κ = 0.8)", () => { shear = 0.8; ctx.sfx.chime(); render(); }, { className: "alg-btn-violet" }),
    ]);

    render();
  }

  // 5. PhD: Homological Exact Sequences (0 -> A -> B -> C -> 0)
  function mountHomologicalExactSequences(ctx) {
    const H = helpers();
    const svg = ctx.svg("Short exact sequence rank-nullity and exactness explorer", "0 0 640 400");
    ctx.stage.append(svg);

    let dimA = 2;
    let dimC = 3;
    let dimB = 5;
    let imF = 2;
    let kerG = 2;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      const exactAtA = imF === dimA;
      const exactAtB = imF === kerG;
      const exactAtC = (dimB - kerG) === dimC;
      const allExact = exactAtA && exactAtB && exactAtC;

      const nodes = [
        { x: 64, label: "0", dim: 0, bg: "var(--alg-panel-alt)", stroke: "var(--alg-line-strong)", fg: "var(--alg-ink)", fixed: true },
        { x: 186, label: `A (dim ${dimA})`, dim: dimA, bg: exactAtA ? "var(--alg-mint-bg)" : "var(--alg-rose-bg)", stroke: exactAtA ? "#0f6e56" : "#dc5434", fg: exactAtA ? "var(--alg-mint-fg)" : "var(--alg-rose-fg)", onClick: () => { dimA = (dimA % 4) + 1; imF = dimA; kerG = imF; dimB = dimA + dimC; } },
        { x: 320, label: `B (dim ${dimB})`, dim: dimB, bg: exactAtB ? "var(--alg-sky-bg)" : "var(--alg-rose-bg)", stroke: exactAtB ? "#0284c7" : "#dc5434", fg: exactAtB ? "var(--alg-sky-fg)" : "var(--alg-rose-fg)", onClick: () => { dimB = clamp((dimB % 7) + 2, 2, 7); } },
        { x: 454, label: `C (dim ${dimC})`, dim: dimC, bg: exactAtC ? "var(--alg-violet-bg)" : "var(--alg-rose-bg)", stroke: exactAtC ? "#6d28d9" : "#dc5434", fg: exactAtC ? "var(--alg-violet-fg)" : "var(--alg-rose-fg)", onClick: () => { dimC = (dimC % 4) + 1; dimB = dimA + dimC; imF = dimA; kerG = dimA; } },
        { x: 576, label: "0", dim: 0, bg: "var(--alg-panel-alt)", stroke: "var(--alg-line-strong)", fg: "var(--alg-ink)", fixed: true },
      ];

      for (let i = 0; i < nodes.length - 1; i++) {
        ctx.shape(sceneLayer, "line", { x1: nodes[i].x + 28, y1: 146, x2: nodes[i + 1].x - 28, y2: 146, stroke: "var(--alg-ink)", "stroke-width": 2.4 });
        const midX = (nodes[i].x + nodes[i + 1].x) / 2;
        if (i === 1) ctx.shape(sceneLayer, "text", { x: midX, y: 134, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--alg-ink-teal)" }, "f →");
        if (i === 2) ctx.shape(sceneLayer, "text", { x: midX, y: 134, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--alg-ink-violet)" }, "g →");
      }

      for (const nd of nodes) {
        const g = ctx.shape(clickLayer, "g", { class: nd.fixed ? "" : "alg-svg-btn", role: nd.fixed ? null : "button", tabindex: nd.fixed ? null : 0, "aria-label": nd.fixed ? null : `Cycle ${nd.label}` });
        ctx.shape(g, "rect", { x: nd.x - 46, y: 118, width: 92, height: 56, rx: 14, fill: nd.bg, stroke: nd.stroke, "stroke-width": 2.4 });
        ctx.shape(g, "text", { x: nd.x, y: 151, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: nd.fg, "pointer-events": "none" }, nd.label);
        if (!nd.fixed) g.addEventListener("click", () => { nd.onClick(); ctx.sfx.pop(); render(); });
      }

      const eulerSum = dimA - dimB + dimC;
      const imG = Math.max(0, dimB - kerG);
      C.callout(ctx, sceneLayer, 320, 232, `im(f) = ${imF}   vs   ker(g) = ${kerG}   ·   im(g) = dim(B)−ker(g) = ${imG} vs dim(C) = ${dimC}`, {
        bg: allExact ? "var(--alg-mint-bg)" : "var(--alg-amber-bg)",
        color: allExact ? "var(--alg-mint-fg)" : "var(--alg-amber-fg)",
        stroke: allExact ? "#15803d" : "#d97706",
        fontSize: 12.5,
      });

      C.callout(ctx, sceneLayer, 320, 294, `Alternating Rank Sum: dim(A) − dim(B) + dim(C) = ${dimA} − ${dimB} + ${dimC} = ${eulerSum}`, {
        bg: "var(--alg-panel-alt)",
        stroke: eulerSum === 0 ? "#0f6e56" : "#dc5434",
        fontSize: 13,
      });

      ctx.status(allExact ? `🌟 Short Exact Sequence! im(f) = ker(g) = ${imF} forces dim(B) = dim(A) + dim(C) = ${dimB}!` : `Exactness broken (im(f)≠ker(g) or dim mismatches) — tap A, B, C or Snap Exact!`);
      H.addReadout(ctx, [
        ["Dimensions", `(${dimA}, ${dimB}, ${dimC})`],
        ["Exact at B?", exactAtB ? "Yes (im f = ker g)" : `No (${imF} ≠ ${kerG})`, exactAtB ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"],
        ["Euler Sum χ", `${eulerSum} ${eulerSum === 0 ? "(Exact!)" : ""}`, eulerSum === 0 ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Snap Short Exact", () => { dimB = dimA + dimC; imF = dimA; kerG = dimA; ctx.sfx.win(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("Break Exactness (ker g + 1)", () => { kerG = Math.min(dimB, kerG + 1); ctx.sfx.boing(); render(); }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  // 6. PhD: Category Theory Commutative Pullback Square
  function mountCategoryCommutativeSquares(ctx) {
    const H = helpers();
    const svg = ctx.svg("Category theory commutative pullback square", "0 0 640 400");
    ctx.stage.append(svg);

    // Pullback in Set/Grp: P = {(a,b) in Z4 x Z4 : f(a) = g(b)} where C = Z2, f(a)=a mod 2, g(b)=b mod 2
    let testA = 3;
    let testB = 1;
    let pathMode = "both"; // topRight | botLeft | both

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      const fA = testA % 2;
      const gB = testB % 2;
      const commutes = fA === gB;

      // Square corners: P=(220, 118), A=(460, 118), B=(220, 290), C=(460, 290), T=(94, 58)
      const nodes = [
        { id: "T", x: 94, y: 74, sub: `t=(${testA}, ${testB})`, bg: "var(--alg-amber-bg)", fg: "var(--alg-amber-fg)", stroke: "#d97706" },
        { id: "P", x: 244, y: 128, sub: "Pullback A×_C B", bg: commutes ? "var(--alg-mint-bg)" : "var(--alg-rose-bg)", fg: commutes ? "var(--alg-mint-fg)" : "var(--alg-rose-fg)", stroke: commutes ? "#0f6e56" : "#dc5434" },
        { id: "A", x: 484, y: 128, sub: `a = ${testA} ∈ ℤ₄`, bg: "var(--alg-sky-bg)", fg: "var(--alg-sky-fg)", stroke: "#0284c7" },
        { id: "B", x: 244, y: 294, sub: `b = ${testB} ∈ ℤ₄`, bg: "var(--alg-violet-bg)", fg: "var(--alg-violet-fg)", stroke: "#6d28d9" },
        { id: "C", x: 484, y: 294, sub: `f(a)=${fA}, g(b)=${gB}`, bg: "var(--alg-panel-alt)", fg: "var(--alg-ink)", stroke: "var(--alg-line-strong)" },
      ];

      // Morphisms
      ctx.shape(sceneLayer, "line", { x1: 300, y1: 128, x2: 424, y2: 128, stroke: pathMode === "botLeft" ? "var(--alg-line)" : "#0284c7", "stroke-width": 3 });
      ctx.shape(sceneLayer, "line", { x1: 484, y1: 158, x2: 484, y2: 262, stroke: pathMode === "botLeft" ? "var(--alg-line)" : "#0284c7", "stroke-width": 3 });
      ctx.shape(sceneLayer, "line", { x1: 244, y1: 158, x2: 244, y2: 262, stroke: pathMode === "topRight" ? "var(--alg-line)" : "#6d28d9", "stroke-width": 3 });
      ctx.shape(sceneLayer, "line", { x1: 300, y1: 294, x2: 424, y2: 294, stroke: pathMode === "topRight" ? "var(--alg-line)" : "#6d28d9", "stroke-width": 3 });

      // Universal arrow T -> P
      ctx.shape(sceneLayer, "line", { x1: 136, y1: 90, x2: 196, y2: 112, stroke: commutes ? "#15803d" : "#dc5434", "stroke-width": 2.6, "stroke-dasharray": "5 4" });
      ctx.shape(sceneLayer, "text", { x: 162, y: 92, "font-size": 12, "font-weight": 900, fill: commutes ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)" }, commutes ? "∃! u" : "✗");

      ctx.shape(sceneLayer, "text", { x: 362, y: 116, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-ink-blue)" }, "π₁ →");
      ctx.shape(sceneLayer, "text", { x: 516, y: 214, "text-anchor": "start", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-ink-blue)" }, "f(a)=a mod 2");
      ctx.shape(sceneLayer, "text", { x: 226, y: 214, "text-anchor": "end", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-ink-violet)" }, "π₂ ↓");
      ctx.shape(sceneLayer, "text", { x: 362, y: 318, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--alg-ink-violet)" }, "g(b)=b mod 2 →");

      for (const nd of nodes) {
        const g = ctx.shape(clickLayer, "g", { class: nd.id === "A" || nd.id === "B" ? "alg-svg-btn" : "", role: nd.id === "A" || nd.id === "B" ? "button" : null, tabindex: nd.id === "A" || nd.id === "B" ? 0 : null, "aria-label": `Node ${nd.id}` });
        ctx.shape(g, "rect", { x: nd.x - 58, y: nd.y - 26, width: 116, height: 52, rx: 14, fill: nd.bg, stroke: nd.stroke, "stroke-width": 2.2 });
        ctx.shape(g, "text", { x: nd.x, y: nd.y - 2, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: nd.fg, "pointer-events": "none" }, nd.id);
        ctx.shape(g, "text", { x: nd.x, y: nd.y + 16, "text-anchor": "middle", "font-size": 10.5, "font-weight": 700, fill: nd.fg, "pointer-events": "none" }, nd.sub);
        if (nd.id === "A") g.addEventListener("click", () => { testA = (testA + 1) % 4; ctx.sfx.pop(); render(); });
        if (nd.id === "B") g.addEventListener("click", () => { testB = (testB + 1) % 4; ctx.sfx.pop(); render(); });
      }

      ctx.status(commutes ? `🌟 Diagram commutes! f(${testA}) = g(${testB}) = ${fA} ⇒ unique arrow u: T → P exists!` : `Square fails to commute: f(${testA})=${fA} ≠ g(${testB})=${gB}! Tap A or B to match mod 2.`);
      H.addReadout(ctx, [
        ["Top-Right f∘π₁", `${testA} mod 2 = ${fA}`, "var(--alg-ink-blue)"],
        ["Bottom-Left g∘π₂", `${testB} mod 2 = ${gB}`, "var(--alg-ink-violet)"],
        ["Commutes?", commutes ? "Yes (∃! u: T → P)" : "No (Mismatch!)", commutes ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Cycle a ∈ ℤ₄", () => { testA = (testA + 1) % 4; ctx.sfx.pop(); render(); }, { className: "alg-btn-sky" }),
      ctx.btn("Cycle b ∈ ℤ₄", () => { testB = (testB + 1) % 4; ctx.sfx.pop(); render(); }, { className: "alg-btn-violet" }),
    ]);

    render();
  }

  // 7. PhD: Tensor Product V ⊗ W & Pure Rank-1 Decomposition
  function mountTensorProductUniversal(ctx) {
    const H = helpers();
    const svg = ctx.svg("Tensor product outer product rank-1 approximation", "0 0 640 400");
    ctx.stage.append(svg);

    let target = [[2, 0], [0, 2]]; // default rank 2 identity vs rank 1 [[2,4],[1,2]]
    let u = [1, 1];
    let v = [1, 1];

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const uOx = 114, uOy = 200, sc = 38;
    const vOx = 304, vOy = 200;

    const uHandle = ctx.handle(handleLayer, uOx + u[0] * sc, uOy - u[1] * sc, {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "u",
      pulse: true,
      attrs: { "aria-label": "Drag vector u" },
      onDrag: {
        onMove: (px, py) => {
          u = [clamp(Math.round((px - uOx) / sc * 2) / 2, -2, 2), clamp(Math.round((uOy - py) / sc * 2) / 2, -2, 2)];
          ctx.sfx.pop();
          render();
        },
      },
    });

    const vHandle = ctx.handle(handleLayer, vOx + v[0] * sc, vOy - v[1] * sc, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "v",
      attrs: { "aria-label": "Drag vector v" },
      onDrag: {
        onMove: (px, py) => {
          v = [clamp(Math.round((px - vOx) / sc * 2) / 2, -2, 2), clamp(Math.round((vOy - py) / sc * 2) / 2, -2, 2)];
          ctx.sfx.pop();
          render();
        },
      },
    });

    function render() {
      sceneLayer.replaceChildren();
      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });

      // Vector plots for u and v
      for (const [ox, oy, vec, col, title] of [[uOx, uOy, u, "var(--alg-ink-teal)", "Vector u ∈ ℝ²"], [vOx, vOy, v, "var(--alg-ink-blue)", "Vector v ∈ ℝ²"]]) {
        ctx.shape(sceneLayer, "rect", { x: ox - 82, y: oy - 110, width: 164, height: 220, rx: 16, fill: "var(--surface-lowest)", stroke: "var(--alg-line)" });
        ctx.shape(sceneLayer, "line", { x1: ox - 74, y1: oy, x2: ox + 74, y2: oy, stroke: "var(--alg-line-strong)" });
        ctx.shape(sceneLayer, "line", { x1: ox, y1: oy - 82, x2: ox, y2: oy + 82, stroke: "var(--alg-line-strong)" });
        ctx.shape(sceneLayer, "line", { x1: ox, y1: oy, x2: ox + vec[0] * sc, y2: oy - vec[1] * sc, stroke: col, "stroke-width": 3.5 });
        ctx.shape(sceneLayer, "text", { x: ox, y: oy - 90, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: col }, title);
        ctx.shape(sceneLayer, "text", { x: ox, y: oy + 98, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--alg-ink)" }, `(${fmt(vec[0], 1)}, ${fmt(vec[1], 1)})`);
      }

      const outer = [
        [u[0] * v[0], u[0] * v[1]],
        [u[1] * v[0], u[1] * v[1]],
      ];
      const errSq =
        Math.pow(outer[0][0] - target[0][0], 2) +
        Math.pow(outer[0][1] - target[0][1], 2) +
        Math.pow(outer[1][0] - target[1][0], 2) +
        Math.pow(outer[1][1] - target[1][1], 2);
      const targetDet = target[0][0] * target[1][1] - target[0][1] * target[1][0];
      const targetRank = Math.abs(targetDet) < 1e-4 ? 1 : 2;
      const matched = errSq < 0.05;

      // Right matrix comparison
      ctx.shape(sceneLayer, "rect", { x: 404, y: 66, width: 192, height: 268, rx: 16, fill: "var(--alg-panel-alt)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 500, y: 96, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--alg-ink)" }, "Pure Tensor u ⊗ v");
      ctx.shape(sceneLayer, "text", { x: 500, y: 128, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink-teal)" }, `[ ${fmt(outer[0][0], 2)}   ${fmt(outer[0][1], 2)} ]`);
      ctx.shape(sceneLayer, "text", { x: 500, y: 156, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink-teal)" }, `[ ${fmt(outer[1][0], 2)}   ${fmt(outer[1][1], 2)} ]`);

      ctx.shape(sceneLayer, "line", { x1: 422, y1: 180, x2: 578, y2: 180, stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 500, y: 208, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--alg-ink)" }, `Target (Rank ${targetRank})`);
      ctx.shape(sceneLayer, "text", { x: 500, y: 238, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink-violet)" }, `[ ${fmt(target[0][0], 1)}   ${fmt(target[0][1], 1)} ]`);
      ctx.shape(sceneLayer, "text", { x: 500, y: 266, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--alg-ink-violet)" }, `[ ${fmt(target[1][0], 1)}   ${fmt(target[1][1], 1)} ]`);
      ctx.shape(sceneLayer, "text", { x: 500, y: 310, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: matched ? "var(--alg-ink-green)" : "var(--alg-ink-crimson)" }, matched ? "🌟 Exact Pure Tensor!" : `‖u⊗v − T‖ = ${fmt(Math.sqrt(errSq), 2)}`);

      H.moveHandle(uHandle, uOx + u[0] * sc, uOy - u[1] * sc);
      H.moveHandle(vHandle, vOx + v[0] * sc, vOy - v[1] * sc);

      ctx.status(targetRank === 2 ? "Rank-2 tensor e₁⊗e₁ + e₂⊗e₂ CANNOT equal any single u⊗v (det(u⊗v) is always 0)!" : matched ? "🌟 Matched! Every rank-1 matrix splits cleanly as a pure tensor u ⊗ v!" : "Drag u and v until u ⊗ v equals the rank-1 target!");
      H.addReadout(ctx, [
        ["det(u ⊗ v)", "Always 0 (Rank ≤ 1)"],
        ["Target Rank", `Rank ${targetRank} (${targetRank === 2 ? "Entangled!" : "Separable"})`, targetRank === 2 ? "var(--alg-ink-violet)" : "var(--alg-ink-teal)"],
        ["Error ‖Δ‖", fmt(Math.sqrt(errSq), 2)],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.btn("Rank-1 Target [2, 4; 1, 2]", () => { target = [[2, 4], [1, 2]]; ctx.sfx.pop(); render(); }, { className: "alg-btn-mint" }),
      ctx.btn("Entangled Rank-2 [2, 0; 0, 2]", () => { target = [[2, 0], [0, 2]]; ctx.sfx.boing(); render(); }, { className: "alg-btn-violet" }),
    ]);

    render();
  }

  // 8. PhD: p-adic Valuation & Ultrametric Triangles
  function mountAdicValuationUltrametric(ctx) {
    const H = helpers();
    const svg = ctx.svg("p-adic valuation and ultrametric isosceles triangles", "0 0 640 400");
    ctx.stage.append(svg);

    let p = 2;
    let xVal = 12;
    let yVal = 4;

    const sceneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function vp(n, prime) {
      if (n === 0) return Infinity;
      let k = 0;
      let m = Math.abs(n);
      while (m % prime === 0) {
        m = Math.floor(m / prime);
        k++;
      }
      return k;
    }

    function padicAbs(n, prime) {
      if (n === 0) return 0;
      return Math.pow(prime, -vp(n, prime));
    }

    function render() {
      sceneLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(sceneLayer, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 22, fill: "var(--alg-panel)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 320, y: 54, "text-anchor": "middle", "font-size": 14.5, "font-weight": 900, fill: "var(--alg-ink)" }, `${p}-adic Norm |n|_${p} = ${p}^(−v_${p}(n))  (Tap numbers 1..16 to set x)`);

      // Grid of integers 1..16 clickable to set xVal
      for (let i = 1; i <= 16; i++) {
        const col = (i - 1) % 8;
        const row = Math.floor((i - 1) / 8);
        const bx = 56 + col * 68;
        const by = 76 + row * 56;
        const v = vp(i, p);
        const isX = i === xVal;
        const isY = i === yVal;

        const g = ctx.shape(clickLayer, "g", { class: "alg-svg-btn", role: "button", tabindex: 0, "aria-label": `Select integer ${i}` });
        ctx.shape(g, "rect", {
          x: bx,
          y: by,
          width: 58,
          height: 46,
          rx: 10,
          fill: isX ? "#0b5d48" : isY ? "#035c8d" : "var(--surface-lowest)",
          stroke: v > 0 ? "#d97706" : "var(--alg-line-strong)",
          "stroke-width": isX || isY ? 3 : 1.6,
        });
        ctx.shape(g, "text", { x: bx + 29, y: by + 20, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: isX || isY ? "#fff" : "var(--alg-ink)", "pointer-events": "none" }, String(i));
        ctx.shape(g, "text", { x: bx + 29, y: by + 37, "text-anchor": "middle", "font-size": 10, "font-weight": 800, fill: isX || isY ? "#fff" : "var(--alg-ink-amber)", "pointer-events": "none" }, `v=${v}`);
        g.addEventListener("click", () => { xVal = i; ctx.sfx.tone(240 + v * 70, 0.06); render(); });
      }

      const ax = padicAbs(xVal, p);
      const ay = padicAbs(yVal, p);
      const az = padicAbs(xVal + yVal, p);

      // Ultrametric inequality box [34..606, y: 204..348]
      ctx.shape(sceneLayer, "rect", { x: 34, y: 204, width: 572, height: 144, rx: 16, fill: "var(--alg-panel-alt)", stroke: "var(--alg-line)" });
      ctx.shape(sceneLayer, "text", { x: 320, y: 234, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink)" }, `Ultrametric Triangle Check: x = ${xVal},  y = ${yVal},  x + y = ${xVal + yVal}`);
      ctx.shape(sceneLayer, "text", { x: 150, y: 274, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-teal)" }, `|x|_${p} = ${fmt(ax, 3)}`);
      ctx.shape(sceneLayer, "text", { x: 320, y: 274, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-blue)" }, `|y|_${p} = ${fmt(ay, 3)}`);
      ctx.shape(sceneLayer, "text", { x: 490, y: 274, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--alg-ink-violet)" }, `|x+y|_${p} = ${fmt(az, 3)}`);

      const maxSide = Math.max(ax, ay);
      const isIsosceles = Math.abs(ax - ay) > 1e-6 ? Math.abs(az - maxSide) < 1e-6 : az <= maxSide + 1e-6;
      ctx.shape(sceneLayer, "text", { x: 320, y: 318, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--alg-ink-green)" }, `Ultrametric: |x+y|_${p} (${fmt(az, 3)}) ≤ max(|x|,|y|) (${fmt(maxSide, 3)})${isIsosceles ? " · Isosceles!" : ""}`);

      ctx.status(`In ℚ_${p}, high divisibility by ${p} makes numbers SMALL! |x+y|_${p} ≤ max(|x|_${p}, |y|_${p}).`);
      H.addReadout(ctx, [
        [`v_${p}(x), v_${p}(y)`, `${vp(xVal, p)}, ${vp(yVal, p)}`],
        [`|x+y|_${p}`, fmt(az, 3), "var(--alg-ink-violet)"],
        [`max(|x|,|y|)`, fmt(maxSide, 3), "var(--alg-ink-teal)"],
      ]);
    }

    H.ctrlRow(ctx, [
      ctx.chipGroup([{ value: "2", label: "p = 2" }, { value: "3", label: "p = 3" }, { value: "5", label: "p = 5" }], String(p), (v) => {
        p = Number(v);
        render();
      }),
    ]);
    H.ctrlRow(ctx, [
      ctx.btn("Swap x ↔ y", () => { [xVal, yVal] = [yVal, xVal]; ctx.sfx.pop(); render(); }, { className: "alg-btn-sky" }),
      ctx.btn("Cycle y (1..16)", () => { yVal = (yVal % 16) + 1; ctx.sfx.pop(); render(); }, { className: "alg-btn-amber" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "galois-permutations",
      tier: "phd",
      icon: "🧬",
      title: "Galois Automorphisms",
      prompt: "Permute conjugate roots ±√2 ± √3 and verify every symmetric polynomial stays fixed!",
      speech: {
        en: "Galois symmetries shuffle irrational roots while leaving every rational sum and product untouched!",
        fr: "Les automorphismes de Galois permutent les racines tout en laissant les polynômes symétriques invariants !",
        zh: "伽罗瓦自同构群置换无理根，却让所有基本对称多项式保持有理不变！",
        yue: "伽羅瓦自同構群會交換無理根，但所有對稱多項式都會保持不變！",
      },
      biggerIdea: {
        summary: "Field automorphisms in Gal(ℚ(√2, √3)/ℚ) must fix ℚ pointwise, so they can only flip √2 ↦ −√2 and √3 ↦ −√3. Anything unchanged by all 4 symmetries lives back in ℚ!",
        formula: "Gal(ℚ(√2, √3)/ℚ) ≅ ℤ₂ × ℤ₂",
        note: "Watch e₁, e₂, and e₄ stay constant no matter which permutation you trigger.",
      },
      mount: (ctx) => mountGaloisPermutations(helpers().wrapCtx(ctx)),
    },
    {
      id: "ring-ideals",
      tier: "phd",
      icon: "🔷",
      title: "Ring Ideals & Quotient Grid",
      prompt: "Pick an ideal generator in ℤ[i] ≅ ℤ[x]/(x²+1) and tap lattice points to see cosets!",
      speech: {
        en: "An ideal tiles the Gaussian integer grid into repeating quotient cosets!",
        fr: "Un idéal découpe le réseau des entiers de Gauss en classes du quotient !",
        zh: "高斯整数环中的主理想把二维格点划分成有限个整齐的商环陪集！",
        yue: "高斯整數環入面嘅理想將二維格點整齊咁分成有限個商環陪集！",
      },
      biggerIdea: {
        summary: "Modding ℤ[x] by (x² + 1) creates the Gaussian integers ℤ[i]. A principal ideal I = (g) forms a rotated sub-lattice whose quotient ring ℤ[i]/I has exactly N(g) = a² + b² cosets.",
        formula: "|ℤ[i] / (a + bi)| = a² + b²",
        note: "Gold dots belong to the ideal (0 mod I); colored dots show each remainder coset.",
      },
      mount: (ctx) => mountRingIdeals(helpers().wrapCtx(ctx)),
    },
    {
      id: "elliptic-curve-group-law",
      tier: "phd",
      icon: "♾️",
      title: "Elliptic Curve Group Law",
      prompt: "Drag points P and Q along y² = x³ + ax + b to trace the chord, third root R, and reflected sum P + Q!",
      speech: {
        en: "Draw a chord through two points on an elliptic curve, hit the third point, and flip across the x-axis to add them!",
        fr: "Trace la corde entre P et Q sur la courbe elliptique et reflète le troisième point pour obtenir P + Q !",
        zh: "拖动椭圆曲线上的两点 P 与 Q，连线交曲线于第三点后再沿 x 轴对称翻转，定义阿贝尔群加法！",
        yue: "拉動橢圓曲線上嘅兩點 P 同 Q，連成直線交於第三點再對稱翻轉，就得出群加法 P + Q！",
      },
      biggerIdea: {
        summary: "On a smooth elliptic curve (Δ = −16(4a³ + 27b²) ≠ 0), collinear points satisfy P + Q + R = 𝒪, making reflection across the x-axis a genuine associative abelian group law!",
        formula: "y² = x³ + ax + b,   x_{P+Q} = λ² − x_P − x_Q",
        note: "Toggle Tangent (2P) to watch the secant collapse into a tangent line.",
      },
      mount: (ctx) => mountEllipticCurveGroupLaw(helpers().wrapCtx(ctx)),
    },
    {
      id: "lie-brackets-commutator",
      tier: "phd",
      icon: "🔄",
      title: "Lie Brackets & Commutator Flow",
      prompt: "Drag flow step t and coupling κ to watch non-commuting flows leave a Lie bracket gap [X, Y]!",
      speech: {
        en: "Walk forward, sideways, back, and back again along curved vector fields — the tiny missing gap is the Lie bracket!",
        fr: "Parcours un rectangle de flots de champs de vecteurs : le défaut de fermeture mesure le crochet de Lie !",
        zh: "沿着两个向量场走一圈正反流线，闭合不了的微小缺口正是由李括号 [X, Y] 给出的！",
        yue: "沿住兩個向量場行一圈正反流線，合唔埋嘅細細缺口正正就係李括號 [X, Y]！",
      },
      biggerIdea: {
        summary: "By Baker-Campbell-Hausdorff, exp(tX)exp(tY)exp(−tX)exp(−tY) misses the start by t²[X, Y] + O(t³). When [X, Y] = 0, flows commute and every rectangle closes.",
        formula: "exp(tX)·exp(tY)·exp(−tX)·exp(−tY) = exp(t²[X, Y] + O(t³))",
        note: "Tap Abelian Loop (κ = 0) to see the loop snap cleanly shut.",
      },
      mount: (ctx) => mountLieBracketsCommutator(helpers().wrapCtx(ctx)),
    },
    {
      id: "homological-exact-sequences",
      tier: "phd",
      icon: "🔗",
      title: "Exact Sequences & Rank Sum",
      prompt: "Tap A, B, and C or break exactness to test im(f) = ker(g) and the alternating Euler sum!",
      speech: {
        en: "In a short exact sequence, the image entering B equals the kernel leaving B, locking dimensions into an alternating sum of zero!",
        fr: "Dans une suite exacte courte, l'image de f égale le noyau de g et la somme alternée des rangs s'annule !",
        zh: "在短正合列中，前一个映射的像恰好等于后一个映射的核，使交错维数和严格为零！",
        yue: "喺短正合列入面，前一個映射嘅像啱啱等於後一個映射嘅核，令交錯維數和嚴格為零！",
      },
      biggerIdea: {
        summary: "Exactness means every incoming arrow fills the exact nullspace of the outgoing arrow: im(f) = ker(g). By Rank-Nullity, dim(A) − dim(B) + dim(C) = 0.",
        formula: "0 → A →f B →g C → 0   ⇒   im(f) = ker(g)  &  χ = 0",
        note: "Break exactness to watch the middle object turn rose-red and Euler sum go nonzero.",
      },
      mount: (ctx) => mountHomologicalExactSequences(helpers().wrapCtx(ctx)),
    },
    {
      id: "category-commutative-squares",
      tier: "phd",
      icon: "🔲",
      title: "Category Commutative Squares",
      prompt: "Tap objects A and B to test when f(a) = g(b) makes the square commute and unlocks the universal arrow!",
      speech: {
        en: "When both paths from P to C agree, the square commutes and every test cone factors uniquely through the pullback!",
        fr: "Quand les deux chemins vers C coïncident, le carré commute et le cône test se factorise de manière unique !",
        zh: "当经过上方与下方两条路径抵达 C 的结果相等时，交换图表成立并存在唯一泛箭头 u！",
        yue: "當經上方同下方兩條路徑去到 C 嘅結果一樣時，交換圖成立，而且存在唯一泛箭咀 u！",
      },
      biggerIdea: {
        summary: "In category theory, universal properties define objects by how all other cones map uniquely into them. The pullback P = A ×_C B captures all pairs (a, b) with f(a) = g(b).",
        formula: "f ∘ π₁ = g ∘ π₂   ⇒   ∃! u : T → P",
        note: "Make a and b share the same parity mod 2 to activate ∃! u.",
      },
      mount: (ctx) => mountCategoryCommutativeSquares(helpers().wrapCtx(ctx)),
    },
    {
      id: "tensor-product-universal",
      tier: "phd",
      icon: "⊗",
      title: "Tensor Product & Rank-1 Maps",
      prompt: "Drag vectors u and v to match a rank-1 matrix u ⊗ v, then test why rank-2 tensors cannot split!",
      speech: {
        en: "A pure tensor u tensor v always has determinant zero, so entangled rank-two tensors require a sum of simple pieces!",
        fr: "Un tenseur pur u ⊗ v est toujours de rang au plus un : les tenseurs intriqués exigent une somme !",
        zh: "纯张量积 u ⊗ v 的矩阵秩永远不超过 1，所以单位阵等秩为 2 的纠缠张量无法拆成单一外积！",
        yue: "純張量積 u ⊗ v 嘅秩永遠唔超過 1，所以秩為 2 嘅糾纏張量一定拆唔成單一外積！",
      },
      biggerIdea: {
        summary: "V ⊗ W is spanned by pure tensors u ⊗ v, not exhausted by them! Just like quantum entanglement, rank ≥ 2 elements are genuine sums of pure tensors.",
        formula: "rank(u ⊗ v) ≤ 1   vs   I₂ = e₁⊗e₁ + e₂⊗e₂ (rank 2)",
        note: "Switch between Rank-1 Target and Entangled Rank-2.",
      },
      mount: (ctx) => mountTensorProductUniversal(helpers().wrapCtx(ctx)),
    },
    {
      id: "adic-valuation-ultrametric",
      tier: "phd",
      icon: "🌳",
      title: "p-adic Valuation & Ultrametric",
      prompt: "Pick prime p and tap integers to measure |x|_p = p^{−v_p(x)} and test why every triangle is isosceles!",
      speech: {
        en: "In p-adic numbers, being divisible by higher powers of p makes a number tiny, and every triangle has two equal longest sides!",
        fr: "Dans les nombres p-adiques, plus un entier est divisible par p, plus sa norme est petite !",
        zh: "在 p 进数度量下，能被 p 的高次幂整除的数反而更接近零，且任意三角形满足超度量等腰不等式！",
        yue: "喺 p 進數度量之下，被 p 嘅高次方整除嘅數反而更細，而且所有三角形都係等腰！",
      },
      biggerIdea: {
        summary: "The p-adic norm |x|_p = p^{−v_p(x)} satisfies the ultrametric inequality |x + y|_p ≤ max(|x|_p, |y|_p), forcing every triangle with |x|_p ≠ |y|_p to be isosceles!",
        formula: "|x|_p = p^{−v_p(x)},   |x + y|_p ≤ max(|x|_p, |y|_p)",
        note: "Toggle between p = 2, 3, and 5 and watch the valuations update.",
      },
      mount: (ctx) => mountAdicValuationUltrametric(helpers().wrapCtx(ctx)),
    },
  ];

  S.registerUnit("algebra", "u7-phd-elliptic-lie-homological", chapters);
})();
