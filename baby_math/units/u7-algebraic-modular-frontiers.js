/* Unit 7 (PhD): Modular Forms, Algebraic Number Rings, Reciprocity & Additive Combinatorics (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMathKit;
  const ECommon = window.StemEngines?.common;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, gcd, modPow } = K;

  // 7.1: SL2(Z) Fundamental Domain
  function mountModularDomain(ctx) {
    let re = 0.85;
    let im = 0.65;

    const svg = ctx.svg("SL2(Z) modular fundamental domain", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const mapRect = { x: 56, y: 20, w: 380, h: 350 };
    const xDom = [-1.8, 1.8];
    const yDom = [0, 2.5];
    const toX = (x) => mapRect.x + ((x - xDom[0]) / (xDom[1] - xDom[0])) * mapRect.w;
    const toY = (y) => mapRect.y + mapRect.h - ((y - yDom[0]) / (yDom[1] - yDom[0])) * mapRect.h;
    const toDataX = (sx) => xDom[0] + ((sx - mapRect.x) / mapRect.w) * (xDom[1] - xDom[0]);
    const toDataY = (sy) => yDom[0] + ((mapRect.y + mapRect.h - sy) / mapRect.h) * (yDom[1] - yDom[0]);

    const hTau = ctx.handle(handleLayer, toX(re), toY(im), {
      color: "#6d28d9",
      r: 12,
      hitR: 24,
      label: "τ",
      pulse: true,
      attrs: { "aria-label": "Drag complex point tau in upper half-plane" },
      onDrag: {
        onMove: (px, py) => {
          re = Number(clamp(toDataX(px), -1.7, 1.7).toFixed(2));
          im = Number(clamp(toDataY(py), 0.15, 2.35).toFixed(2));
          render();
        },
      },
    });

    function inFundamental(x, y) {
      return Math.abs(x) <= 0.501 && x * x + y * y >= 0.998;
    }

    function render() {
      layer.replaceChildren();
      const map = ECommon.axes(ctx, layer, mapRect, { x: xDom, y: yDom }, { xLabel: "Re τ", yLabel: "Im τ" });

      // Shade Fundamental Domain |Re tau| <= 1/2, |tau| >= 1
      const pts = [];
      for (let i = 0; i <= 32; i++) {
        const x = -0.5 + (i / 32) * 1.0;
        const y = Math.sqrt(Math.max(0, 1 - x * x));
        pts.push(`${map.toSvgX(x).toFixed(1)},${map.toSvgY(y).toFixed(1)}`);
      }
      pts.push(`${map.toSvgX(0.5).toFixed(1)},${map.toSvgY(2.5).toFixed(1)}`);
      pts.push(`${map.toSvgX(-0.5).toFixed(1)},${map.toSvgY(2.5).toFixed(1)}`);
      ctx.shape(layer, "polygon", { points: pts.join(" "), fill: "var(--m-green)", opacity: 0.2, stroke: "var(--m-green)", "stroke-width": 2.2 });

      // Unit circle |tau|=1
      const rUnitX = map.toSvgX(1) - map.toSvgX(0);
      const rUnitY = map.toSvgY(0) - map.toSvgY(1);
      ctx.shape(layer, "ellipse", { cx: map.toSvgX(0), cy: map.toSvgY(0), rx: rUnitX, ry: rUnitY, fill: "none", stroke: "var(--m-svg-muted)", "stroke-dasharray": "4 4" });

      const inDom = inFundamental(re, im);
      const norm2 = re * re + im * im;
      moveHandle(hTau, map.toSvgX(re), map.toSvgY(im));

      ctx.shape(layer, "rect", { x: 450, y: 30, width: 170, height: 320, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 535, y: 66, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, "SL₂(ℤ) Orbit");
      ctx.shape(layer, "text", { x: 535, y: 104, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-purple-ink)" }, `τ = ${re.toFixed(2)} + ${im.toFixed(2)}i`);
      ctx.shape(layer, "text", { x: 535, y: 140, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--m-blue-ink)" }, `|τ|² = ${norm2.toFixed(3)}`);
      ctx.shape(layer, "text", { x: 535, y: 184, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: inDom ? "var(--m-green-ink)" : "var(--m-orange-ink)" }, inDom ? "Inside ℱ!" : "Outside ℱ");
      ctx.shape(layer, "text", { x: 535, y: 230, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Tap T, S, or Fold");
      ctx.shape(layer, "text", { x: 535, y: 250, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--m-svg-muted)" }, "to enter keyhole ℱ!");

      ctx.status(inDom ? `τ = ${re.toFixed(2)} + ${im.toFixed(2)}i is inside the fundamental domain ℱ!` : `Apply T (τ±1) and S (−1/τ) to fold τ into ℱ.`, inDom ? "good" : "");
      addReadout(ctx, [["Point τ", `${re.toFixed(2)} + ${im.toFixed(2)}i`], ["|τ|²", norm2.toFixed(3)], ["Region", inDom ? "Fundamental ℱ" : "Outside ℱ", inDom ? "var(--m-green-ink)" : "var(--m-orange-ink)"]]);
    }

    ctrlRow(ctx, [
      ctx.btn("T: τ + 1", () => { re = Number(clamp(re + 1, -1.7, 1.7).toFixed(2)); ctx.sfx.pop(); render(); }),
      ctx.btn("T⁻¹: τ − 1", () => { re = Number(clamp(re - 1, -1.7, 1.7).toFixed(2)); ctx.sfx.pop(); render(); }),
      ctx.btn("S: −1 / τ", () => {
        const d = Math.max(0.04, re * re + im * im);
        re = Number(clamp(-re / d, -1.7, 1.7).toFixed(3));
        im = Number(clamp(im / d, 0.15, 2.35).toFixed(3));
        ctx.sfx.whoosh();
        render();
      }),
      ctx.btn("Fold to ℱ", () => {
        for (let k = 0; k < 20; k++) {
          re = re - Math.round(re);
          if (re * re + im * im >= 0.999) break;
          const d = Math.max(0.04, re * re + im * im);
          re = -re / d; im = im / d;
        }
        re = Number(re.toFixed(3)); im = Number(clamp(im, 0.15, 2.35).toFixed(3));
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 7.2: q-Series & Ramanujan τ(n)
  function mountRamanujanTau(ctx) {
    const tau = [0, 1, -24, 252, -1472, 4830, -6048, -16744, 84480, -113643, -115920, 534612, -370944];
    let m = 2, n = 3;

    const svg = ctx.svg("Ramanujan tau function multiplicativity", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const mn = m * n;
      const maxAbs = 540000;
      const baseY = 178;

      ctx.shape(layer, "rect", { x: 26, y: 24, width: 588, height: 248, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "line", { x1: 42, y1: baseY, x2: 598, y2: baseY, stroke: "var(--m-svg-axis)", "stroke-width": 1.6 });

      for (let k = 1; k <= 12; k++) {
        const val = tau[k];
        const x = 52 + (k - 1) * 45;
        const h = Math.max(6, (Math.abs(val) / maxAbs) * 98);
        const y = val >= 0 ? baseY - h : baseY;
        const isSel = k === m || k === n || k === mn;
        const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Select n=${k}` });
        ctx.shape(g, "rect", {
          x,
          y,
          width: 34,
          height: h,
          rx: 5,
          fill: k === mn ? "var(--m-green)" : k === m || k === n ? "var(--m-orange)" : "var(--m-blue)",
          opacity: isSel ? 1 : 0.65,
        });
        ctx.shape(g, "text", { x: x + 17, y: 256, "text-anchor": "middle", "font-size": 12, "font-weight": isSel ? 900 : 700, fill: "var(--m-svg-ink)" }, String(k));
        g.onclick = () => {
          if (k <= 4 && k >= 2) { m = k; ctx.sfx.pop(); render(); }
        };
      }

      const cop = gcd(m, n) === 1;
      const prod = tau[m] * tau[n];
      const actual = tau[mn];

      ctx.shape(layer, "rect", { x: 42, y: 292, width: 556, height: 82, rx: 14, fill: cop ? "var(--m-green-soft)" : "var(--m-orange-soft)", stroke: cop ? "var(--m-green)" : "var(--m-orange)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 322, "text-anchor": "middle", "font-size": 15.5, "font-weight": 900, fill: "var(--m-svg-ink)" }, `τ(${m})·τ(${n}) = (${tau[m]})·(${tau[n]}) = ${prod}`);
      ctx.shape(layer, "text", { x: 320, y: 354, "text-anchor": "middle", "font-size": 15.5, "font-weight": 900, fill: cop ? "var(--m-green-ink)" : "var(--m-orange-ink)" }, cop ? `Equals τ(${mn}) = ${actual}!  (gcd(${m},${n})=1)` : `Differs from τ(${mn}) = ${actual} because gcd(${m},${n})=${gcd(m, n)} ≠ 1`);

      ctx.status(cop ? `Ramanujan's multiplicativity: τ(${m})·τ(${n}) = τ(${mn}) = ${actual}!` : `When gcd(m,n) > 1, τ(mn) ≠ τ(m)τ(n) — Hecke's extra term appears!`, cop ? "good" : "warn");
      addReadout(ctx, [["m, n", `${m}, ${n}`], [`τ(${m})·τ(${n})`, prod], [`τ(${mn})`, actual, cop ? "var(--m-green-ink)" : "var(--m-orange-ink)"]]);
    }

    ctx.controls.append(ctx.chipGroup([["2,3", "(2, 3) Coprime"], ["2,5", "(2, 5) Coprime"], ["3,4", "(3, 4) Coprime"], ["2,4", "(2, 4) Not Coprime"]], "2,3", (v) => { [m, n] = v.split(",").map(Number); render(); }));
    render();
  }

  // 7.3: Quadratic Number Rings Z[sqrt(d)]
  function mountQuadraticRings(ctx) {
    let ring = "-5"; // "-1" | "-5" | "2"
    let factIdx = 0;

    const svg = ctx.svg("Quadratic number rings Z[sqrt(d)]", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const specs = {
        "-1": { name: "ℤ[i] (d = −1)", norm: "a² + b²", ufd: true, exA: "5 = (2 + i)(2 − i)", exB: "Unique factorization holds! (PID)", eq: "N(2 + i) = 4 + 1 = 5" },
        "-5": { name: "ℤ[√−5] (d = −5)", norm: "a² + 5b²", ufd: false, exA: "6 = 2 × 3", exB: "6 = (1 + √−5)(1 − √−5)", eq: "N(2)=4, N(3)=9, N(1±√−5)=6 — No element of norm 2 or 3!" },
        "2": { name: "ℤ[√2] (d = 2)", norm: "|a² − 2b²|", ufd: true, exA: "7 = (3 + √2)(3 − √2)", exB: "Infinite units: (1 + √2)^k!", eq: "N(1 + √2) = 1 − 2 = −1" },
      }[ring];

      ctx.shape(layer, "rect", { x: 40, y: 26, width: 560, height: 84, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 320, y: 60, "text-anchor": "middle", "font-size": 21, "font-weight": 900, fill: "var(--m-svg-ink)" }, specs.name);
      ctx.shape(layer, "text", { x: 320, y: 90, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-purple-ink)" }, `Norm N(a + b√d) = ${specs.norm}`);

      // Two comparison cards
      ctx.shape(layer, "rect", { x: 40, y: 134, width: 266, height: 148, rx: 16, fill: "var(--m-blue-soft)", stroke: "var(--m-blue)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 173, y: 174, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-blue-ink)" }, "Factorization A");
      ctx.shape(layer, "text", { x: 173, y: 222, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--m-svg-ink)" }, specs.exA);

      ctx.shape(layer, "rect", { x: 334, y: 134, width: 266, height: 148, rx: 16, fill: specs.ufd ? "var(--m-green-soft)" : "var(--m-orange-soft)", stroke: specs.ufd ? "var(--m-green)" : "var(--m-orange)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 467, y: 174, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: specs.ufd ? "var(--m-green-ink)" : "var(--m-orange-ink)" }, specs.ufd ? "Ring Property" : "Factorization B (Different!)");
      ctx.shape(layer, "text", { x: 467, y: 222, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, specs.exB);

      ctx.shape(layer, "rect", { x: 40, y: 306, width: 560, height: 58, rx: 14, fill: "var(--m-svg-card)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 320, y: 341, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--m-svg-ink)" }, specs.eq);

      ctx.status(specs.ufd ? `${specs.name} is a Unique Factorization Domain!` : `6 splits two distinct ways in ℤ[√−5]—prompting Kummer & Dedekind ideals!`, specs.ufd ? "good" : "warn");
      addReadout(ctx, [["Ring", specs.name], ["Norm", specs.norm], ["Unique Factors?", specs.ufd ? "YES (UFD)" : "NO (Class # 2)", specs.ufd ? "var(--m-green-ink)" : "var(--m-orange-ink)"]]);
    }

    ctx.controls.append(ctx.chipGroup([["-5", "ℤ[√−5] (Fails UFD)"], ["-1", "ℤ[i] (UFD)"], ["2", "ℤ[√2] (Units)"]], "-5", (v) => { ring = v; render(); }));
    render();
  }

  // 7.4: Eisenstein Integers Z[ω]
  function mountEisensteinHex(ctx) {
    let a = 2, b = 1;
    const svg = ctx.svg("Eisenstein integers hexagonal lattice", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 200, cy = 200, step = 36;
    const toXY = (aa, bb) => ({
      x: cx + (aa - 0.5 * bb) * step,
      y: cy - bb * (Math.sqrt(3) / 2) * step,
    });

    const hZ = ctx.handle(handleLayer, toXY(a, b).x, toXY(a, b).y, {
      color: "#b45309",
      r: 12,
      hitR: 24,
      label: "ω",
      pulse: true,
      attrs: { "aria-label": "Drag Eisenstein integer a + b omega" },
      onDrag: {
        onMove: (px, py) => {
          const nb = clamp(Math.round((cy - py) / ((Math.sqrt(3) / 2) * step)), -3, 3);
          const na = clamp(Math.round((px - cx) / step + 0.5 * nb), -3, 3);
          if (na !== a || nb !== b) { a = na; b = nb; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const norm = a * a - a * b + b * b;

      for (let ga = -3; ga <= 3; ga++) {
        for (let gb = -3; gb <= 3; gb++) {
          const p = toXY(ga, gb);
          if (p.x < 42 || p.x > 368 || p.y < 32 || p.y > 368) continue;
          const nrm = ga * ga - ga * gb + gb * gb;
          const isUnit = nrm === 1;
          const dot = ctx.shape(layer, "circle", { cx: p.x, cy: p.y, r: isUnit ? 7.5 : 5, fill: isUnit ? "var(--m-gold)" : ga === 0 && gb === 0 ? "var(--m-svg-axis)" : "var(--m-blue)", opacity: isUnit ? 1 : 0.6, class: "m-clickable" });
          dot.onclick = () => { a = ga; b = gb; ctx.sfx.pop(); render(); };
        }
      }

      const pt = toXY(a, b);
      ctx.shape(layer, "line", { x1: cx, y1: cy, x2: pt.x, y2: pt.y, stroke: "var(--m-orange)", "stroke-width": 3 });
      moveHandle(hZ, pt.x, pt.y);

      ctx.shape(layer, "rect", { x: 396, y: 36, width: 220, height: 326, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 506, y: 78, "text-anchor": "middle", "font-size": 19, "font-weight": 900, fill: "var(--m-svg-ink)" }, `z = ${a} + ${b}ω`);
      ctx.shape(layer, "text", { x: 506, y: 120, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-gold-ink)" }, `N(z) = ${a}² − ${a}·${b} + ${b}²`);
      ctx.shape(layer, "text", { x: 506, y: 152, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--m-blue-ink)" }, `= ${norm}`);
      ctx.shape(layer, "text", { x: 506, y: 206, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--m-green-ink)" }, "6 Units (±1, ±ω, ±ω²)");
      ctx.shape(layer, "text", { x: 506, y: 236, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Primes p ≡ 1 (mod 3)");
      ctx.shape(layer, "text", { x: 506, y: 258, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "split in ℤ[ω]!");

      ctx.status(`Eisenstein integer ${a} + ${b}ω has hexagonal norm ${norm}.`, norm === 1 ? "good" : "");
      addReadout(ctx, [["Element z", `${a} + ${b}ω`], ["Norm N(z)", norm, "var(--m-blue-ink)"], ["Kissing Units", "6 (hexagonal)"]]);
    }

    ctrlRow(ctx, [
      ctx.btn("2 + ω (N=3)", () => { a = 2; b = 1; ctx.sfx.win(); render(); }),
      ctx.btn("3 + ω (N=7)", () => { a = 3; b = 1; ctx.sfx.pop(); render(); }),
      ctx.btn("1 + ω (Unit)", () => { a = 1; b = 1; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 7.5: Dirichlet Characters χ(n)
  function mountDirichletCharacters(ctx) {
    let m = 5;
    let charIdx = 1; // generator g=2 mod 5 has order 4

    const svg = ctx.svg("Dirichlet characters on unit circle", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function getUnitsAndVals() {
      // mod 5: gen 2 (order 4); mod 7: gen 3 (order 6)
      const gen = m === 5 ? 2 : 3;
      const ord = m - 1;
      const units = [];
      let cur = 1;
      for (let k = 0; k < ord; k++) {
        const ang = (2 * Math.PI * charIdx * k) / ord;
        units.push({ a: cur, re: Math.cos(ang), im: Math.sin(ang), k });
        cur = (cur * gen) % m;
      }
      return { units, ord };
    }

    function render() {
      layer.replaceChildren();
      const { units, ord } = getUnitsAndVals();
      const cx = 200, cy = 200, R = 136;

      ctx.shape(layer, "circle", { cx, cy, r: R, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)", "stroke-width": 2 });
      ctx.shape(layer, "line", { x1: cx - R - 16, y1: cy, x2: cx + R + 16, y2: cy, stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "line", { x1: cx, y1: cy - R - 16, x2: cx, y2: cy + R + 16, stroke: "var(--m-svg-line)" });

      let sumRe = 0, sumIm = 0;
      units.forEach((u) => {
        sumRe += u.re;
        sumIm += u.im;
        const px = cx + R * u.re, py = cy - R * u.im;
        ctx.shape(layer, "line", { x1: cx, y1: cy, x2: px, y2: py, stroke: "var(--m-purple)", "stroke-width": 2.8 });
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 17, fill: "var(--m-blue-fill)", stroke: "var(--m-svg-card)", "stroke-width": 2 });
        ctx.shape(layer, "text", { x: px, y: py + 4.5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--m-tile-ink)" }, String(u.a));
      });

      const isPrincipal = charIdx % ord === 0;
      ctx.shape(layer, "rect", { x: 396, y: 42, width: 220, height: 316, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 506, y: 80, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-svg-ink)" }, `Character χ_${charIdx} (mod ${m})`);
      ctx.shape(layer, "text", { x: 506, y: 120, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: isPrincipal ? "var(--m-green-ink)" : "var(--m-purple-ink)" }, isPrincipal ? "Principal χ₀ (all = 1)" : "Non-principal character");
      ctx.shape(layer, "text", { x: 506, y: 168, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-blue-ink)" }, `Σ χ(a) = ${Math.round(sumRe)} + ${Math.round(sumIm)}i`);
      ctx.shape(layer, "text", { x: 506, y: 214, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, isPrincipal ? "Sums to φ(m)!" : "Vectors cancel to 0!");

      ctx.status(`Character χ_${charIdx} mod ${m}: Σ χ(a) = ${Math.round(sumRe)}.`, isPrincipal ? "" : "good");
      addReadout(ctx, [["Modulus m", m], ["Character", `χ_${charIdx}`], ["Sum Σ χ(a)", `${Math.round(sumRe)}`, isPrincipal ? "var(--m-blue-ink)" : "var(--m-green-ink)"]]);
    }

    ctx.controls.append(ctx.chipGroup([["5", "mod 5"], ["7", "mod 7"]], "5", (v) => { m = Number(v); charIdx = 1; render(); }));
    ctrlRow(ctx, [
      ctx.btn("χ₀ (Principal)", () => { charIdx = 0; ctx.sfx.pop(); render(); }),
      ctx.btn("χ₁ (Spin)", () => { charIdx = 1; ctx.sfx.pop(); render(); }),
      ctx.btn("χ₂ (Quadratic)", () => { charIdx = (m - 1) / 2; ctx.sfx.win(); render(); }),
    ]);

    render();
  }

  // 7.6: Szemerédi / Roth 3-AP Free Set Builder
  function mountSzemeredi3AP(ctx) {
    const selected = new Set([1, 2, 4, 5, 10, 11, 13, 14]); // classic Cantor-like 8-element 3-AP free subset of 1..14!

    const svg = ctx.svg("3-AP free subset builder", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function find3APs() {
      const arr = [...selected].sort((a, b) => a - b);
      const aps = [];
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          const c = 2 * arr[j] - arr[i];
          if (selected.has(c)) aps.push([arr[i], arr[j], c]);
        }
      }
      return aps;
    }

    function render() {
      layer.replaceChildren();
      const aps = find3APs();
      const badNums = new Set(aps.flat());

      const gx0 = 36, y = 186, step = 36;
      // Draw 3-AP arcs above
      aps.slice(0, 6).forEach(([a, b, c], idx) => {
        const ax = gx0 + (a - 1) * step + 16, bx = gx0 + (b - 1) * step + 16, cx = gx0 + (c - 1) * step + 16;
        const h = 42 + idx * 14;
        ctx.shape(layer, "path", { d: `M${ax} ${y - 6} Q${(ax + bx) / 2} ${y - h} ${bx} ${y - 6}`, fill: "none", stroke: "var(--m-red)", "stroke-width": 2.4 });
        ctx.shape(layer, "path", { d: `M${bx} ${y - 6} Q${(bx + cx) / 2} ${y - h} ${cx} ${y - 6}`, fill: "none", stroke: "var(--m-red)", "stroke-width": 2.4 });
      });

      for (let n = 1; n <= 16; n++) {
        const x = gx0 + (n - 1) * step;
        const on = selected.has(n);
        const bad = badNums.has(n);
        const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Toggle ${n}` });
        ctx.shape(g, "rect", { x: x + 1, y, width: step - 3, height: 48, rx: 8, fill: bad ? "var(--m-red-soft)" : on ? "var(--m-green-fill)" : "var(--m-svg-panel)", stroke: bad ? "var(--m-red)" : on ? "var(--m-green)" : "var(--m-svg-line)", "stroke-width": on ? 2.2 : 1.2 });
        ctx.shape(g, "text", { x: x + step / 2, y: y + 30, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: bad ? "var(--m-red-ink)" : on ? "var(--m-tile-ink)" : "var(--m-svg-ink)" }, String(n));
        g.onclick = () => { if (selected.has(n)) selected.delete(n); else selected.add(n); ctx.sfx.pop(); render(); };
      }

      ctx.shape(layer, "rect", { x: 64, y: 274, width: 512, height: 84, rx: 16, fill: aps.length === 0 ? "var(--m-green-soft)" : "var(--m-red-soft)", stroke: aps.length === 0 ? "var(--m-green)" : "var(--m-red)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: 320, y: 310, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: aps.length === 0 ? "var(--m-green-ink)" : "var(--m-red-ink)" }, aps.length === 0 ? `Clean 3-AP-Free Set! Size = ${selected.size}` : `Forbidden 3-AP found: (${aps[0].join(", ")})`);
      ctx.shape(layer, "text", { x: 320, y: 338, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--m-svg-ink)" }, "Max 3-AP-free size in {1..16} is 8!");

      ctx.status(aps.length === 0 ? `Zero 3-term arithmetic progressions in your ${selected.size}-element set!` : `Found ${aps.length} forbidden progression(s) a, a+d, a+2d!`, aps.length === 0 ? "good" : "warn");
      addReadout(ctx, [["Selected Size", selected.size], ["3-APs Found", aps.length, aps.length ? "var(--m-red-ink)" : "var(--m-green-ink)"], ["Max in 1..16", "8 (r₃(16) = 8)"]]);
    }

    ctrlRow(ctx, [
      ctx.btn("Optimal 8-Set", () => { selected.clear(); [1, 2, 4, 5, 10, 11, 13, 14].forEach((v) => selected.add(v)); ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Add 3 (Break!)", () => { selected.add(3); ctx.sfx.pop(); render(); }),
      ctx.btn("Clear", () => { selected.clear(); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 7.7: Quadratic Reciprocity Matrix
  function mountQuadraticReciprocity(ctx) {
    const primes = [3, 5, 7, 11, 13, 17];
    let pSel = 3, qSel = 7;

    const svg = ctx.svg("Legendre quadratic reciprocity matrix", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function legendre(a, p) {
      const r = ((a % p) + p) % p;
      if (r === 0) return 0;
      const v = modPow(r, (p - 1) / 2, p);
      return v === 1 ? 1 : -1;
    }

    function render() {
      layer.replaceChildren();
      const cell = 44, gx0 = 84, gy0 = 76;

      ctx.shape(layer, "text", { x: gx0 + 132, y: 40, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Legendre Symbol (p / q)");

      primes.forEach((q, c) => ctx.shape(layer, "text", { x: gx0 + c * cell + 22, y: gy0 - 10, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--m-blue-ink)" }, String(q)));
      primes.forEach((p, r) => ctx.shape(layer, "text", { x: gx0 - 12, y: gy0 + r * cell + 27, "text-anchor": "end", "font-size": 13, "font-weight": 900, fill: "var(--m-orange-ink)" }, String(p)));

      primes.forEach((p, r) => {
        primes.forEach((q, c) => {
          const x = gx0 + c * cell, y = gy0 + r * cell;
          if (p === q) {
            ctx.shape(layer, "rect", { x: x + 2, y: y + 2, width: cell - 4, height: cell - 4, rx: 8, fill: "var(--m-svg-panel)" });
            ctx.shape(layer, "text", { x: x + 22, y: y + 27, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--m-svg-muted)" }, "—");
            return;
          }
          const lpq = legendre(p, q);
          const lqp = legendre(q, p);
          const flip = lpq !== lqp;
          const isSel = (p === pSel && q === qSel) || (p === qSel && q === pSel);
          const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Compare primes ${p} and ${q}` });
          ctx.shape(g, "rect", { x: x + 2, y: y + 2, width: cell - 4, height: cell - 4, rx: 8, fill: flip ? "var(--m-orange-soft)" : "var(--m-green-soft)", stroke: isSel ? "var(--ink)" : flip ? "var(--m-orange)" : "var(--m-green)", "stroke-width": isSel ? 2.6 : 1.2 });
          ctx.shape(g, "text", { x: x + 22, y: y + 27, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: flip ? "var(--m-orange-ink)" : "var(--m-green-ink)" }, lpq === 1 ? "+1" : "−1");
          g.onclick = () => { pSel = p; qSel = q; ctx.sfx.pop(); render(); };
        });
      });

      const a = legendre(pSel, qSel), b = legendre(qSel, pSel);
      const both3 = pSel % 4 === 3 && qSel % 4 === 3;
      ctx.shape(layer, "rect", { x: 374, y: 56, width: 242, height: 288, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 495, y: 94, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--m-svg-ink)" }, `(p, q) = (${pSel}, ${qSel})`);
      ctx.shape(layer, "text", { x: 495, y: 136, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-blue-ink)" }, `(${pSel}/${qSel}) = ${a > 0 ? "+1" : "−1"}`);
      ctx.shape(layer, "text", { x: 495, y: 168, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-orange-ink)" }, `(${qSel}/${pSel}) = ${b > 0 ? "+1" : "−1"}`);
      ctx.shape(layer, "text", { x: 495, y: 222, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: both3 ? "var(--m-orange-ink)" : "var(--m-green-ink)" }, both3 ? "Both ≡ 3 (mod 4) ⇒ FLIP!" : "At least one ≡ 1 (mod 4) ⇒ SAME!");

      ctx.status(`(${pSel}/${qSel})·(${qSel}/${pSel}) = ${a * b} because ${both3 ? "both are ≡ 3 (mod 4)" : "at least one is ≡ 1 (mod 4)"}!`, "good");
      addReadout(ctx, [["Primes (p, q)", `(${pSel}, ${qSel})`], [`(${pSel}/${qSel})`, a > 0 ? "+1" : "−1"], [`(${qSel}/${pSel})`, b > 0 ? "+1" : "−1"], ["Product", a * b]]);
    }

    ctrlRow(ctx, [
      ctx.btn("(3, 7) Flips", () => { pSel = 3; qSel = 7; ctx.sfx.pop(); render(); }),
      ctx.btn("(5, 11) Matches", () => { pSel = 5; qSel = 11; ctx.sfx.win(); render(); }),
      ctx.btn("(7, 11) Flips", () => { pSel = 7; qSel = 11; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 7.8: Mahler Binomial Basis C(x, k) on Z_p
  function mountMahlerBasis(ctx) {
    let kDeg = 2;
    let xVal = 4;

    const svg = ctx.svg("Mahler binomial basis continuity", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 80, bx1 = 560;
    const hX = ctx.handle(handleLayer, bx0, 358, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag integer x from 0 to 15" },
      onDrag: {
        onMove: (px) => {
          const nx = clamp(Math.round(((px - bx0) / (bx1 - bx0)) * 15), 0, 15);
          if (nx !== xVal) { xVal = nx; ctx.sfx.pop(); render(); }
        },
      },
    });

    function binom(n, k) {
      if (k < 0 || k > n) return 0;
      let res = 1;
      for (let i = 1; i <= k; i++) res = (res * (n - k + i)) / i;
      return Math.round(res);
    }

    function render() {
      layer.replaceChildren();
      const bx = 48, by = 32, bw = 544, bh = 278;
      ctx.shape(layer, "rect", { x: bx, y: by, width: bw, height: bh, rx: 14, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });

      const maxVal = Math.max(1, binom(15, kDeg));
      for (let i = 0; i <= 15; i++) {
        const val = binom(i, kDeg);
        const cx = bx + 24 + i * 33;
        const h = (val / maxVal) * 200;
        const isX = i === xVal;
        const sameMod2 = i % 2 === xVal % 2;
        ctx.shape(layer, "rect", { x: cx - 10, y: by + 240 - h, width: 20, height: Math.max(4, h), rx: 4, fill: isX ? "var(--m-orange)" : sameMod2 ? "var(--m-green)" : "var(--m-blue)", opacity: isX ? 1 : 0.72 });
        ctx.shape(layer, "text", { x: cx, y: by + 262, "text-anchor": "middle", "font-size": 11, "font-weight": isX ? 900 : 700, fill: "var(--m-svg-ink)" }, String(i));
      }

      const fx = binom(xVal, kDeg);
      const fxPlus4 = binom(xVal + 4, kDeg);
      ctx.shape(layer, "text", { x: 320, y: 66, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-svg-ink)" }, `C(${xVal}, ${kDeg}) = ${fx}   |   C(${xVal + 4}, ${kDeg}) = ${fxPlus4}`);

      ctx.shape(layer, "line", { x1: bx0, y1: 358, x2: bx1, y2: 358, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hX, bx0 + (xVal / 15) * (bx1 - bx0), 358);

      ctx.status(`Mahler basis C(x, ${kDeg}) maps ℤ_p continuously into ℤ_p!`, "good");
      addReadout(ctx, [["Degree k", kDeg], ["x", xVal], [`C(x, ${kDeg})`, fx, "var(--m-orange-ink)"]]);
    }

    ctx.controls.append(ctx.chipGroup([["1", "k = 1"], ["2", "k = 2"], ["3", "k = 3"], ["4", "k = 4"]], "2", (v) => { kDeg = Number(v); render(); }));
    render();
  }

  S.registerUnit("math", "u7-algebraic-modular-frontiers", [
    {
      id: "modular-fundamental-domain",
      tier: "phd",
      icon: "🛸",
      title: "SL₂(ℤ) Fundamental Domain",
      prompt: "Drag τ in the upper half-plane and apply T (τ+1) or S (−1/τ) to fold τ into the keyhole!",
      speech: {
        en: "Apply modular shifts T and inversions S to fold any point into the fundamental domain!",
        fr: "Applique les transformations T et S pour ramener τ dans le domaine fondamental!",
        zh: "施加平移T和反演S，把上半平面里的点折叠进模群基本域！",
        yue: "施加平移T同反演S，將上半平面入面嘅點摺入模群基本域！",
      },
      biggerIdea: {
        summary: "Every point in the complex upper half-plane has an equivalent partner under SL₂(ℤ) sitting inside the shaded hyperbolic keyhole ℱ!",
        formula: "ℱ = {τ ∈ ℍ : |Re τ| ≤ 1/2, |τ| ≥ 1}",
        note: "Modular forms are holomorphic functions on ℍ that transform symmetrically under T and S.",
      },
      mount: (ctx) => mountModularDomain(wrapCtx(ctx)),
    },
    {
      id: "q-series-ramanujan-tau",
      tier: "phd",
      icon: "🎼",
      title: "q-Series & Ramanujan τ(n)",
      prompt: "Step n to expand Δ(q) = q Π(1−q^k)²⁴ and verify τ(mn) = τ(m)τ(n) for coprime indices!",
      speech: {
        en: "Inspect Ramanujan's tau function and test its remarkable multiplicativity!",
        fr: "Explore la fonction tau de Ramanujan et sa multiplicativité!",
        zh: "观察拉马努金tau函数的系数值，验证互质指标的乘性定理！",
        yue: "觀察拉馬努金tau函數嘅係數值，驗證互質指標嘅乘性定理！",
      },
      biggerIdea: {
        summary: "Ramanujan discovered in 1916 that the coefficients τ(n) of the weight-12 cusp form Δ(q) satisfy τ(mn) = τ(m)τ(n) whenever gcd(m, n) = 1!",
        formula: "Δ(q) = q Π_{k≥1} (1 − q^k)^{24} = Σ τ(n) q^n",
        note: "Mordell proved this via Hecke operators, and Deligne proved |τ(p)| ≤ 2 p^{11/2} in 1974.",
      },
      mount: (ctx) => mountRamanujanTau(wrapCtx(ctx)),
    },
    {
      id: "quadratic-number-rings",
      tier: "phd",
      icon: "💎",
      title: "Rings ℤ[√d] & Non-Unique Factoring",
      prompt: "Switch between ℤ[i], ℤ[√−5], and ℤ[√2] to see 6 split into irreducible norms without unique factoring!",
      speech: {
        en: "Compare algebraic number rings where unique factorization holds versus where it breaks!",
        fr: "Compare les anneaux quadratiques où la factorisation unique échoue!",
        zh: "对比不同二次整数环，看看为什么6在Z[√−5]里有两种不同的分解！",
        yue: "對比唔同二次整數環，睇下點解6喺Z[√−5]入面有兩種分解！",
      },
      biggerIdea: {
        summary: "In ℤ[√−5], 2, 3, 1+√−5, and 1−√−5 are all irreducible, yet 2·3 = 6 = (1+√−5)(1−√−5)—breaking unique factorization of elements!",
        formula: "6 = 2·3 = (1 + √−5)(1 − √−5)  in  ℤ[√−5]",
        note: "Dedekind rescued unique factorization by moving from numbers to prime ideals.",
      },
      mount: (ctx) => mountQuadraticRings(wrapCtx(ctx)),
    },
    {
      id: "eisenstein-integers-hex",
      tier: "phd",
      icon: "🐝",
      title: "Eisenstein Lattice ℤ[ω]",
      prompt: "Drag (a, b) on the 60° triangular lattice to compute Eisenstein norms N(a+bω) = a² − ab + b²!",
      speech: {
        en: "Explore the hexagonal Eisenstein lattice with six-fold symmetry!",
        fr: "Explore le réseau hexagonal des entiers d'Eisenstein!",
        zh: "在60度六边形艾森斯坦格点上拖动复数，计算六重对称范数！",
        yue: "喺60度六邊形艾森斯坦格點上拖動複數，計出六重對稱範數！",
      },
      biggerIdea: {
        summary: "Adding ω = e^{2πi/3} creates a honeycomb lattice with 6 units (±1, ±ω, ±ω²) where primes p ≡ 1 (mod 3) split cleanly!",
        formula: "N(a + bω) = a² − ab + b²,   ω² + ω + 1 = 0",
        note: "Eisenstein used this ring to prove Cubic Reciprocity and Fermat's Last Theorem for n = 3.",
      },
      mount: (ctx) => mountEisensteinHex(wrapCtx(ctx)),
    },
    {
      id: "fourier-on-zn-characters",
      tier: "phd",
      icon: "🎡",
      title: "Dirichlet Characters χ(n)",
      prompt: "Pick character index k mod m to spin roots of unity and check character orthogonality Σ χ = 0!",
      speech: {
        en: "Watch Dirichlet characters spin around the unit circle and cancel via orthogonality!",
        fr: "Observe les caractères de Dirichlet s'annuler par orthogonalité sur le cercle unité!",
        zh: "旋转单位圆上的狄利克雷特征根，验证特征正交和为零！",
        yue: "旋轉單位圓上嘅狄利克雷特徵根，驗證特徵正交和為零！",
      },
      biggerIdea: {
        summary: "Dirichlet characters are group homomorphisms from (ℤ/mℤ)^× to the unit circle—their orthogonality isolates primes in any single arithmetic progression!",
        formula: "Σ_{a ∈ (ℤ/mℤ)^×} χ(a) = φ(m) if χ = χ₀,  else 0",
        note: "Characters are the Fourier transform of multiplicative number theory.",
      },
      mount: (ctx) => mountDirichletCharacters(wrapCtx(ctx)),
    },
    {
      id: "szemeredi-3ap-checker",
      tier: "phd",
      icon: "🎨",
      title: "Roth / 3-AP Free Set Builder",
      prompt: "Tap numbers 1..16 to pack the largest set with ZERO 3-term arithmetic progressions!",
      speech: {
        en: "Build the largest subset without any three evenly spaced numbers!",
        fr: "Construis le plus grand sous-ensemble sans progression arithmétique à 3 termes!",
        zh: "点击1到16的数字，挑出不含任何三项等差数列的最大子集！",
        yue: "撳1到16嘅數字，揀出唔含任何三項等差數列嘅最大子集！",
      },
      biggerIdea: {
        summary: "Roth's Theorem (1953) and Szemerédi's Theorem prove that any dense set of integers MUST eventually contain arbitrarily long arithmetic progressions!",
        formula: "a + c = 2b  ⇔  (a, b, c) is a 3-term arithmetic progression",
        note: "Green and Tao famously extended this idea to prove the primes contain arbitrarily long arithmetic progressions.",
      },
      mount: (ctx) => mountSzemeredi3AP(wrapCtx(ctx)),
    },
    {
      id: "legendre-quadratic-reciprocity",
      tier: "phd",
      icon: "♟️",
      title: "Quadratic Reciprocity Matrix",
      prompt: "Tap any odd prime pair (p, q) to compare (p/q) vs (q/p) and spot Gauss's symmetry flip!",
      speech: {
        en: "Explore Gauss's Golden Theorem of Quadratic Reciprocity on a prime checkerboard!",
        fr: "Explore la loi de réciprocité quadratique de Gauss sur une matrice de nombres premiers!",
        zh: "在素数棋盘上探索高斯二次互反律，找出何时符号会翻转！",
        yue: "喺質數棋盤上探索高斯二次互反律，搵出幾時符號會反轉！",
      },
      biggerIdea: {
        summary: "Knowing whether p is a square mod q tells you immediately whether q is a square mod p—identical unless both primes leave remainder 3 mod 4!",
        formula: "(p/q)(q/p) = (−1)^{(p−1)(q−1)/4}",
        note: "Gauss called this the 'Golden Theorem' and published six separate proofs of it.",
      },
      mount: (ctx) => mountQuadraticReciprocity(wrapCtx(ctx)),
    },
    {
      id: "p-adic-mahler-interpolation",
      tier: "phd",
      icon: "📡",
      title: "Mahler Basis C(x, k) on ℤ_p",
      prompt: "Drag x and toggle degree k to watch binomial polynomials stay 1-Lipschitz on p-adic integers!",
      speech: {
        en: "See why binomial polynomials form an orthonormal basis for continuous p-adic functions!",
        fr: "Découvre pourquoi les polynômes binomiaux forment la base de Mahler sur ℤ_p!",
        zh: "看看为什么组合数多项式能在p进整数上保持连续插值！",
        yue: "睇下點解組合數多項式可以喺p進整數上保持連續插值！",
      },
      biggerIdea: {
        summary: "Mahler's theorem proves every continuous function f : ℤ_p → ℤ_p expands uniformly in the binomial basis C(x, k) with coefficients Δ^k f(0) → 0 p-adically!",
        formula: "f(x) = Σ_{k≥0} a_k C(x, k),   |a_k|_p → 0",
        note: "Dividing by k! keeps ordinary Taylor series from converging p-adically everywhere—C(x, k) cures that!",
      },
      mount: (ctx) => mountMahlerBasis(wrapCtx(ctx)),
    },
  ]);
})();
