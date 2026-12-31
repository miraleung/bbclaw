/* Unit 5 (Master's): Pythagorean Triples, Induction, Gaussian Integers, RSA, ECC, Ramsey & Partitions (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMathKit;
  const ECommon = window.StemEngines?.common;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, gcd, isPrime, modPow, extGcd } = K;

  // 5.1 (Preserved): Pythagorean Triples & Euclid's Formula
  function mountPythagoreanTriples(ctx) {
    let m = 2;
    let n = 1;

    const svg = ctx.svg("Pythagorean triples generator", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const lx0 = 46, ly0 = 60, step = 36;
    const ptOf = (mm, nn) => ({ x: lx0 + (mm - 2) * step + 18, y: ly0 + (6 - nn) * step + 18 });

    const mnHandle = ctx.handle(handleLayer, ptOf(m, n).x, ptOf(m, n).y, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "★",
      pulse: true,
      attrs: { "aria-label": "Drag (m, n) generator lattice point" },
      onDrag: {
        onMove: (px, py) => {
          const nm = clamp(Math.round((px - lx0 - 18) / step + 2), 2, 7);
          const nn = clamp(Math.round(6 - (py - ly0 - 18) / step), 1, nm - 1);
          if (nm !== m || nn !== n) { m = nm; n = nn; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      n = clamp(n, 1, m - 1);
      const a = m * m - n * n;
      const b = 2 * m * n;
      const c = m * m + n * n;
      const primitive = gcd(m, n) === 1 && (m - n) % 2 === 1;

      ctx.shape(layer, "rect", { x: 24, y: 20, width: 258, height: 356, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 153, y: 46, "text-anchor": "middle", "font-size": 14.5, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Euclid Lattice (m > n ≥ 1)");

      for (let mm = 2; mm <= 7; mm++) {
        ctx.shape(layer, "text", { x: ptOf(mm, 1).x, y: 314, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--m-svg-muted)" }, `m=${mm}`);
        for (let nn = 1; nn < mm; nn++) {
          const p = ptOf(mm, nn);
          const prim = gcd(mm, nn) === 1 && (mm - nn) % 2 === 1;
          const dot = ctx.shape(layer, "circle", { cx: p.x, cy: p.y, r: 8, fill: prim ? "var(--m-green)" : "var(--m-amber-ink)", opacity: mm === m && nn === n ? 1 : 0.65, class: "m-clickable" });
          dot.onclick = () => { m = mm; n = nn; ctx.sfx.pop(); render(); };
        }
      }
      ctx.shape(layer, "text", { x: 153, y: 350, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--m-green-ink)" }, "Green = Primitive triple");

      ctx.shape(layer, "rect", { x: 300, y: 20, width: 316, height: 356, rx: 16, fill: "var(--m-svg-card)", stroke: "var(--m-svg-line)" });
      const scale = Math.min(185 / Math.max(a, b), 180 / Math.max(a, b));
      const tx0 = 374, ty0 = 266, wPx = b * scale, hPx = a * scale;

      ctx.shape(layer, "polygon", { points: `${tx0},${ty0} ${tx0 + wPx},${ty0} ${tx0},${ty0 - hPx}`, fill: "var(--m-blue-soft)", stroke: "var(--m-blue)", "stroke-width": 3 });
      ctx.shape(layer, "rect", { x: tx0, y: ty0 - 14, width: 14, height: 14, fill: "none", stroke: "var(--m-blue)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: tx0 + wPx / 2, y: ty0 + 22, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--m-blue-ink)" }, `b = ${b}`);
      ctx.shape(layer, "text", { x: tx0 - 8, y: ty0 - hPx / 2 + 4, "text-anchor": "end", "font-size": 13.5, "font-weight": 900, fill: "var(--m-orange-ink)" }, `a = ${a}`);
      ctx.shape(layer, "text", { x: Math.min(562, tx0 + wPx / 2 + 10), y: ty0 - hPx / 2 - 6, "font-size": 13.5, "font-weight": 900, fill: "var(--m-green-ink)" }, `c = ${c}`);
      ctx.shape(layer, "text", { x: 458, y: 318, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, `${a}² + ${b}² = ${c}²`);
      ctx.shape(layer, "text", { x: 458, y: 344, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--m-purple-ink)" }, `${a * a} + ${b * b} = ${c * c}`);

      const hp = ptOf(m, n);
      moveHandle(mnHandle, hp.x, hp.y);
      ctx.shape(layer, "text", { x: m >= 7 ? hp.x - 18 : hp.x + 18, y: hp.y + 22, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--m-blue-ink)" }, "m,n");

      ctx.status(`(m=${m}, n=${n}) → (${a}, ${b}, ${c}) — ${primitive ? "Primitive!" : "Scaled multiple."}`, primitive ? "good" : "");
      addReadout(ctx, [["(m, n)", `(${m}, ${n})`], ["Triple (a, b, c)", `(${a}, ${b}, ${c})`, "var(--m-blue-ink)"], ["Status", primitive ? "Primitive" : `×${gcd(a, b)} Multiple`, primitive ? "var(--m-green-ink)" : "var(--m-orange-ink)"], ["Check", `${a * a + b * b} = ${c * c}`]]);
    }

    ctrlRow(ctx, [
      ctx.btn("(3, 4, 5)", () => { m = 2; n = 1; ctx.sfx.pop(); render(); }),
      ctx.btn("(5, 12, 13)", () => { m = 3; n = 2; ctx.sfx.pop(); render(); }),
      ctx.btn("(8, 15, 17)", () => { m = 4; n = 1; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 5.2 (Preserved): Odd-Sum L-Gnomon Induction
  function mountInductionDomino(ctx) {
    let n = 4;
    let knocked = 4;
    let animTimers = [];

    function clearAnim() { while (animTimers.length) clearTimeout(animTimers.pop()); }
    ctx.onCleanup(clearAnim);

    const svg = ctx.svg("Odd-sum L-gnomon induction and domino chain", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const gx0 = 36, gy0 = 32, cell = 24;
    const cornerHandle = ctx.handle(handleLayer, gx0 + n * cell, gy0 + n * cell, {
      color: "#6d28d9",
      r: 12,
      hitR: 24,
      label: "n",
      pulse: true,
      attrs: { "aria-label": "Drag corner to grow n by n induction grid" },
      onDrag: {
        onMove: (px, py) => {
          const next = clamp(Math.round(Math.max(px - gx0, py - gy0) / cell), 1, 10);
          if (next !== n) { clearAnim(); n = next; knocked = n; ctx.sfx.pop(); render(); }
        },
      },
    });

    const layerColors = ["var(--m-blue)", "var(--m-orange)", "var(--m-green)", "var(--m-purple)", "var(--m-gold)", "var(--m-red)"];

    function render() {
      layer.replaceChildren();
      n = clamp(n, 1, 10);

      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          const k = Math.max(r, c);
          ctx.shape(layer, "rect", { x: gx0 + c * cell + 1.5, y: gy0 + r * cell + 1.5, width: cell - 3, height: cell - 3, rx: 4, fill: layerColors[k % layerColors.length], opacity: 0.88 });
        }
      }

      ctx.shape(layer, "rect", { x: 312, y: 26, width: 304, height: 262, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 464, y: 54, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Domino Proof Chain");

      const dStep = 26;
      for (let k = 1; k <= 10; k++) {
        const dx = 332 + (k - 1) * dStep, dy = 136;
        const active = k <= n, fallen = k <= knocked && active;
        const g = ctx.shape(layer, "g", { transform: `rotate(${fallen ? 24 : 0} ${dx} ${dy + 42})`, class: "m-clickable" });
        ctx.shape(g, "rect", { x: dx - 7, y: dy, width: 14, height: 44, rx: 3, fill: active ? layerColors[(k - 1) % layerColors.length] : "var(--m-svg-card)", stroke: "var(--m-svg-axis)", "stroke-width": 1.3, opacity: active ? 1 : 0.35 });
        ctx.shape(layer, "text", { x: dx, y: 204, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: active ? "var(--m-svg-ink)" : "var(--m-svg-muted)" }, String(k));
        g.onclick = () => { clearAnim(); n = k; knocked = k; ctx.sfx.pop(); render(); };
      }

      const odds = Array.from({ length: n }, (_, i) => 2 * i + 1).join(" + ");
      ctx.shape(layer, "text", { x: 464, y: 244, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--m-blue-ink)" }, "Base P(1): 1 = 1²");
      ctx.shape(layer, "text", { x: 464, y: 268, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--m-purple-ink)" }, `Step: ${n - 1}² + ${2 * n - 1} = ${n}²`);
      ctx.shape(layer, "rect", { x: 36, y: 318, width: 580, height: 54, rx: 14, fill: "var(--m-svg-card)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 326, y: 351, "text-anchor": "middle", "font-size": n <= 7 ? 16 : 13.5, "font-weight": 900, fill: "var(--m-svg-ink)" }, `${odds} = ${n}² = ${n * n}`);

      moveHandle(cornerHandle, gx0 + n * cell, gy0 + n * cell);
      ctx.status(`Adding the ${n}th odd gnomon (${2 * n - 1}) completes ${n}×${n} = ${n * n}.`, "good");
      addReadout(ctx, [["Step n", n], ["Latest Odd", 2 * n - 1, "var(--m-orange-ink)"], ["Total Tiles", `${n}² = ${n * n}`, "var(--m-green-ink)"]]);
    }

    ctrlRow(ctx, [
      ctx.btn("−1", () => { clearAnim(); n = Math.max(1, n - 1); knocked = n; ctx.sfx.pop(); render(); }),
      ctx.btn("+1 Gnomon", () => { clearAnim(); n = Math.min(10, n + 1); knocked = n; ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Topple Chain", () => {
        clearAnim(); knocked = 0; ctx.sfx.whoosh(); render();
        for (let k = 1; k <= n; k++) animTimers.push(setTimeout(() => { knocked = k; ctx.sfx.pop(); render(); }, k * 90));
      }),
    ]);

    render();
  }

  // 5.3: Gaussian Integers Z[i] Norm Rings
  function mountGaussianIntegers(ctx) {
    let a = 2, b = 1;

    const svg = ctx.svg("Gaussian integers Z[i] lattice and norm rings", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const cx = 216, cy = 200, step = 34;
    const hZ = ctx.handle(handleLayer, cx + a * step, cy - b * step, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag Gaussian integer z = a + bi" },
      onDrag: {
        onMove: (px, py) => {
          const na = clamp(Math.round((px - cx) / step), -4, 4);
          const nb = clamp(Math.round((cy - py) / step), -4, 4);
          if (na !== a || nb !== b) { a = na; b = nb; ctx.sfx.pop(); render(); }
        },
      },
    });

    function isGaussianPrime(x, y) {
      const nrm = x * x + y * y;
      if (nrm <= 1) return false;
      if (x === 0) return Math.abs(y) % 4 === 3 && isPrime(Math.abs(y));
      if (y === 0) return Math.abs(x) % 4 === 3 && isPrime(Math.abs(x));
      return isPrime(nrm);
    }

    function render() {
      layer.replaceChildren();
      const norm = a * a + b * b;
      const gPrime = isGaussianPrime(a, b);

      // Lattice grid -4..4
      for (let gx = -4; gx <= 4; gx++) {
        ctx.shape(layer, "line", { x1: cx + gx * step, y1: cy - 4 * step, x2: cx + gx * step, y2: cy + 4 * step, stroke: "var(--m-svg-line)", "stroke-width": gx === 0 ? 2 : 1 });
        ctx.shape(layer, "line", { x1: cx - 4 * step, y1: cy - gx * step, x2: cx + 4 * step, y2: cy - gx * step, stroke: "var(--m-svg-line)", "stroke-width": gx === 0 ? 2 : 1 });
      }

      // Norm circle
      if (norm > 0) {
        ctx.shape(layer, "circle", { cx, cy, r: Math.sqrt(norm) * step, fill: "none", stroke: gPrime ? "var(--m-green)" : "var(--m-purple)", "stroke-width": 2.2, "stroke-dasharray": "5 4" });
      }

      // Ideal multiples z * (u + vi)
      for (let gx = -4; gx <= 4; gx++) {
        for (let gy = -4; gy <= 4; gy++) {
          const gp = isGaussianPrime(gx, gy);
          // Highlight associates & simple multiples of z: i*z, -z, -i*z, 2z
          const isAssoc = (gx === a && gy === b) || (gx === -b && gy === a) || (gx === -a && gy === -b) || (gx === b && gy === -a);
          const dot = ctx.shape(layer, "circle", {
            cx: cx + gx * step,
            cy: cy - gy * step,
            r: isAssoc ? 8 : gp ? 5.5 : 3.5,
            fill: isAssoc ? "var(--m-orange)" : gp ? "var(--m-green)" : "var(--m-svg-muted)",
            opacity: gp || isAssoc ? 0.92 : 0.4,
            class: "m-clickable",
          });
          dot.onclick = () => { a = gx; b = gy; ctx.sfx.pop(); render(); };
        }
      }

      ctx.shape(layer, "line", { x1: cx, y1: cy, x2: cx + a * step, y2: cy - b * step, stroke: "var(--m-blue)", "stroke-width": 3 });
      moveHandle(hZ, cx + a * step, cy - b * step);

      ctx.shape(layer, "rect", { x: 400, y: 36, width: 216, height: 326, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 508, y: 74, "text-anchor": "middle", "font-size": 19, "font-weight": 900, fill: "var(--m-svg-ink)" }, `z = ${a} ${b >= 0 ? "+" : "−"} ${Math.abs(b)}i`);
      ctx.shape(layer, "text", { x: 508, y: 112, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-purple-ink)" }, `N(z) = ${a}² + ${b}² = ${norm}`);
      ctx.shape(layer, "text", { x: 508, y: 158, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: gPrime ? "var(--m-green-ink)" : "var(--m-orange-ink)" }, norm <= 1 ? (norm === 1 ? "Unit (±1, ±i)" : "Zero") : gPrime ? "Gaussian Prime!" : "Composite in ℤ[i]");
      ctx.shape(layer, "text", { x: 508, y: 210, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "Notice 2 = (1+i)(1−i)");
      ctx.shape(layer, "text", { x: 508, y: 232, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "and 5 = (2+i)(2−i),");
      ctx.shape(layer, "text", { x: 508, y: 254, "text-anchor": "middle", "font-size": 12.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, "while 3 stays prime!");

      ctx.status(`z = ${a} + ${b}i has norm ${norm} (${gPrime ? "Gaussian prime" : norm === 1 ? "unit" : "reducible"}).`, gPrime ? "good" : "");
      addReadout(ctx, [["z", `${a} + ${b}i`], ["Norm N(z)", norm, "var(--m-purple-ink)"], ["Status", norm === 1 ? "Unit" : gPrime ? "Gaussian Prime" : "Composite"]]);
    }

    ctrlRow(ctx, [
      ctx.btn("2 + i (N=5)", () => { a = 2; b = 1; ctx.sfx.win(); render(); }),
      ctx.btn("1 + i (N=2)", () => { a = 1; b = 1; ctx.sfx.pop(); render(); }),
      ctx.btn("3 + 0i (Inert)", () => { a = 3; b = 0; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 5.4: Fermat's p = a² + b² Two-Squares Windmill
  function mountFermatTwoSquares(ctx) {
    let p = 13;
    let a = 2;

    const svg = ctx.svg("Fermat two-squares theorem decomposition", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 80, bx1 = 560;
    const hA = ctx.handle(handleLayer, bx0, 356, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag square side a" },
      onDrag: {
        onMove: (px) => {
          const maxA = Math.floor(Math.sqrt(p));
          const na = clamp(Math.round(1 + ((px - bx0) / (bx1 - bx0)) * Math.max(1, maxA - 1)), 1, maxA);
          if (na !== a) { a = na; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const maxA = Math.floor(Math.sqrt(p));
      a = clamp(a, 1, maxA);
      const rem = p - a * a;
      const bRoot = Math.round(Math.sqrt(rem));
      const isExact = bRoot * bRoot === rem && rem > 0;
      const mod4 = p % 4;

      const cell = 26;
      // Draw a x a blue square
      for (let r = 0; r < a; r++) {
        for (let c = 0; c < a; c++) {
          ctx.shape(layer, "rect", { x: 64 + c * cell, y: 74 + r * cell, width: cell - 3, height: cell - 3, rx: 4, fill: "var(--m-blue)" });
        }
      }
      // Draw remaining dots as b x b if square, else strip
      const colsB = isExact ? bRoot : Math.ceil(Math.sqrt(Math.max(1, rem)));
      for (let i = 0; i < rem; i++) {
        const r = Math.floor(i / colsB);
        const c = i % colsB;
        ctx.shape(layer, "rect", { x: 264 + c * cell, y: 74 + r * cell, width: cell - 3, height: cell - 3, rx: 4, fill: isExact ? "var(--m-green)" : "var(--m-orange)" });
      }

      ctx.shape(layer, "rect", { x: 426, y: 42, width: 190, height: 264, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 521, y: 80, "text-anchor": "middle", "font-size": 19, "font-weight": 900, fill: "var(--m-svg-ink)" }, `p = ${p}  (${mod4} mod 4)`);
      ctx.shape(layer, "text", { x: 521, y: 124, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: isExact ? "var(--m-green-ink)" : "var(--m-orange-ink)" }, isExact ? `${p} = ${a}² + ${bRoot}²` : `${p} = ${a}² + ${rem}`);
      ctx.shape(layer, "text", { x: 521, y: 170, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: mod4 === 1 ? "var(--m-green-ink)" : "var(--m-red-ink)" }, mod4 === 1 ? "p ≡ 1 (mod 4) ⇒ Splits!" : "p ≡ 3 (mod 4) ⇒ Never!");

      ctx.shape(layer, "line", { x1: bx0, y1: 356, x2: bx1, y2: 356, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      const frac = maxA > 1 ? (a - 1) / (maxA - 1) : 0;
      moveHandle(hA, bx0 + frac * (bx1 - bx0), 356);

      ctx.status(isExact ? `Exact Fermat split! ${p} = ${a}² + ${bRoot}².` : mod4 === 3 ? `${p} ≡ 3 (mod 4) can NEVER be a² + b²!` : `Drag a to find ${p} = a² + b²!`, isExact ? "good" : "");
      addReadout(ctx, [["Prime p", `${p} (≡ ${mod4} mod 4)`], ["Square a²", `${a}² = ${a * a}`], ["Remainder", rem, isExact ? "var(--m-green-ink)" : "var(--m-orange-ink)"]]);
    }

    ctx.controls.append(ctx.chipGroup([["5", "5"], ["13", "13"], ["17", "17"], ["29", "29"], ["11", "11 (mod 3)"], ["19", "19 (mod 3)"]], "13", (v) => { p = Number(v); a = 1; render(); }));
    render();
  }

  // 5.5: RSA Lockbox (m^e mod N)
  function mountRSALockbox(ctx) {
    let p = 3, q = 11; // N=33, phi=20, e=3, d=7
    let msg = 7;

    const svg = ctx.svg("RSA public-key modular lockbox", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 70, bx1 = 570;
    const hM = ctx.handle(handleLayer, bx0, 356, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "m",
      pulse: true,
      attrs: { "aria-label": "Drag secret message m" },
      onDrag: {
        onMove: (px) => {
          const N = p * q;
          const nm = clamp(Math.round(1 + ((px - bx0) / (bx1 - bx0)) * (N - 2)), 1, N - 1);
          if (nm !== msg) { msg = nm; ctx.sfx.pop(); render(); }
        },
      },
    });

    function chooseED(phi) {
      for (const e of [3, 5, 7, 11]) {
        if (gcd(e, phi) === 1) {
          const eg = extGcd(e, phi);
          const d = ((eg.x % phi) + phi) % phi;
          return { e, d };
        }
      }
      return { e: 3, d: 3 };
    }

    function render() {
      layer.replaceChildren();
      const N = p * q;
      const phi = (p - 1) * (q - 1);
      const { e, d } = chooseED(phi);
      msg = clamp(msg, 1, N - 1);
      const cipher = modPow(msg, e, N);
      const decrypted = modPow(cipher, d, N);

      // Three-box pipeline: Plaintext m -> Lock (e, N) -> Cipher c -> Unlock (d) -> m
      const boxes = [
        { x: 32, title: "Plaintext m", val: String(msg), sub: `0 < m < ${N}`, fill: "var(--m-blue-soft)", stroke: "var(--m-blue)", ink: "var(--m-blue-ink)" },
        { x: 232, title: `Lock c = m^${e} mod ${N}`, val: String(cipher), sub: `Public (N=${N}, e=${e})`, fill: "var(--m-orange-soft)", stroke: "var(--m-orange)", ink: "var(--m-orange-ink)" },
        { x: 432, title: `Unlock c^${d} mod ${N}`, val: String(decrypted), sub: `Secret d=${d}`, fill: "var(--m-green-soft)", stroke: "var(--m-green)", ink: "var(--m-green-ink)" },
      ];

      boxes.forEach((b, idx) => {
        ctx.shape(layer, "rect", { x: b.x, y: 74, width: 176, height: 192, rx: 18, fill: b.fill, stroke: b.stroke, "stroke-width": 2.4 });
        ctx.shape(layer, "text", { x: b.x + 88, y: 112, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: b.ink }, b.title);
        ctx.shape(layer, "text", { x: b.x + 88, y: 184, "text-anchor": "middle", "font-size": 44, "font-weight": 900, fill: b.ink }, b.val);
        ctx.shape(layer, "text", { x: b.x + 88, y: 238, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--m-svg-ink)" }, b.sub);
        if (idx < 2) {
          ctx.shape(layer, "text", { x: b.x + 190, y: 176, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: "var(--m-svg-axis)" }, "→");
        }
      });

      ctx.shape(layer, "text", { x: 320, y: 310, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-purple-ink)" }, `φ(${N}) = (${p}−1)(${q}−1) = ${phi}   |   ${e}·${d} = ${e * d} ≡ 1 (mod ${phi})`);
      ctx.shape(layer, "line", { x1: bx0, y1: 356, x2: bx1, y2: 356, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hM, bx0 + ((msg - 1) / Math.max(1, N - 2)) * (bx1 - bx0), 356);

      ctx.status(`Encrypted ${msg} → ${cipher}, then unlocked ${cipher}^${d} ≡ ${decrypted} (mod ${N})!`, "good");
      addReadout(ctx, [["Primes (p, q)", `(${p}, ${q}) ⇒ N=${N}`], ["Public Key (e, N)", `(${e}, ${N})`], ["Private Key d", d], ["Roundtrip", `${msg} → ${cipher} → ${decrypted}`, "var(--m-green-ink)"]]);
    }

    ctx.controls.append(ctx.chipGroup([["3,11", "N=33"], ["5,7", "N=35"], ["5,11", "N=55"]], "3,11", (v) => { [p, q] = v.split(",").map(Number); render(); }));
    ctrlRow(ctx, [
      ctx.btn("−1 m", () => { msg = Math.max(1, msg - 1); ctx.sfx.pop(); render(); }),
      ctx.btn("+1 m", () => { msg = Math.min(p * q - 1, msg + 1); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 5.6: Elliptic Curve Group mod p (y² ≡ x³ + x + 1 mod p)
  function mountEllipticCurveModP(ctx) {
    let p = 11;
    const aCoeff = 1, bCoeff = 1;
    let idxP = 1, idxQ = 3;

    const svg = ctx.svg("Elliptic curve finite field point addition", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function curvePoints(prime) {
      const pts = [];
      for (let x = 0; x < prime; x++) {
        const rhs = (x * x * x + aCoeff * x + bCoeff) % prime;
        for (let y = 0; y < prime; y++) {
          if ((y * y) % prime === rhs) pts.push({ x, y });
        }
      }
      return pts;
    }

    function modInv(v, prime) {
      const val = ((v % prime) + prime) % prime;
      for (let k = 1; k < prime; k++) if ((val * k) % prime === 1) return k;
      return null;
    }

    function addEC(P, Q, prime) {
      if (!P) return Q;
      if (!Q) return P;
      if (P.x === Q.x && (P.y + Q.y) % prime === 0) return { inf: true };
      let lam;
      if (P.x === Q.x && P.y === Q.y) {
        const inv = modInv(2 * P.y, prime);
        if (inv === null) return { inf: true };
        lam = ((3 * P.x * P.x + aCoeff) * inv) % prime;
      } else {
        const inv = modInv(Q.x - P.x, prime);
        if (inv === null) return { inf: true };
        lam = (((Q.y - P.y + prime) % prime) * inv) % prime;
      }
      const x3 = ((lam * lam - P.x - Q.x) % prime + prime * 10) % prime;
      const y3 = ((lam * (P.x - x3) - P.y) % prime + prime * 10) % prime;
      return { x: x3, y: y3 };
    }

    function render() {
      layer.replaceChildren();
      const pts = curvePoints(p);
      idxP = idxP % pts.length;
      idxQ = idxQ % pts.length;
      const P = pts[idxP];
      const Q = pts[idxQ];
      const R = addEC(P, Q, p);

      const gx0 = 56, gy0 = 336, span = 296;
      const px = (x) => gx0 + (x / (p - 1)) * span;
      const py = (y) => gy0 - (y / (p - 1)) * span;

      ctx.shape(layer, "rect", { x: gx0 - 14, y: gy0 - span - 14, width: span + 28, height: span + 28, rx: 12, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });

      pts.forEach((pt, idx) => {
        const isP = idx === idxP;
        const isQ = idx === idxQ;
        const isR = !R.inf && pt.x === R.x && pt.y === R.y;
        const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Point (${pt.x}, ${pt.y})` });
        ctx.shape(g, "circle", {
          cx: px(pt.x),
          cy: py(pt.y),
          r: isR ? 10 : isP || isQ ? 9 : 6,
          fill: isR ? "var(--m-green)" : isP ? "var(--m-blue)" : isQ ? "var(--m-orange)" : "var(--m-purple)",
          stroke: "var(--m-svg-card)",
          "stroke-width": 1.6,
        });
        g.onclick = () => { idxQ = idx; ctx.sfx.pop(); render(); };
      });

      if (!R.inf) {
        ctx.shape(layer, "line", { x1: px(P.x), y1: py(P.y), x2: px(Q.x), y2: py(Q.y), stroke: "var(--m-blue)", "stroke-width": 1.8, "stroke-dasharray": "4 3" });
      }

      ctx.shape(layer, "rect", { x: 396, y: 36, width: 220, height: 318, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 506, y: 74, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, `y² ≡ x³ + x + 1 (mod ${p})`);
      ctx.shape(layer, "text", { x: 506, y: 118, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-blue-ink)" }, `P = (${P.x}, ${P.y})`);
      ctx.shape(layer, "text", { x: 506, y: 150, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-orange-ink)" }, `Q = (${Q.x}, ${Q.y})`);
      ctx.shape(layer, "text", { x: 506, y: 196, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--m-green-ink)" }, R.inf ? "P + Q = 𝒪 (∞)" : `P + Q = (${R.x}, ${R.y})`);
      ctx.shape(layer, "text", { x: 506, y: 248, "text-anchor": "middle", "font-size": 13, "font-weight": 700, fill: "var(--m-svg-muted)" }, `Group order #E(𝔽_${p}) = ${pts.length + 1}`);

      ctx.status(R.inf ? "P and Q are inverses: P + Q = 𝒪 (point at infinity)!" : `Tap any point to set Q! Group sum P + Q = (${R.x}, ${R.y}).`, "good");
      addReadout(ctx, [["Curve Field", `𝔽_${p} (${pts.length + 1} pts)`], ["P", `(${P.x}, ${P.y})`, "var(--m-blue-ink)"], ["Q", `(${Q.x}, ${Q.y})`, "var(--m-orange-ink)"], ["P + Q", R.inf ? "𝒪" : `(${R.x}, ${R.y})`, "var(--m-green-ink)"]]);
    }

    ctx.controls.append(ctx.chipGroup([["7", "mod 7"], ["11", "mod 11"], ["13", "mod 13"]], "11", (v) => { p = Number(v); idxP = 0; idxQ = 2; render(); }));
    ctrlRow(ctx, [
      ctx.btn("Cycle P", () => { idxP++; ctx.sfx.pop(); render(); }),
      ctx.btn("Double P+P", () => { idxQ = idxP; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 5.7: Ramsey K6 Party (uses StemEngines.prob)
  function mountRamseyParty(ctx) {
    const prob = window.StemEngines?.prob;
    if (prob?.createCombinatoricsWorkbench) {
      prob.createCombinatoricsWorkbench(ctx, { mode: "ramsey" });
      return;
    }
    ctx.status("Combinatorics engine ready.");
  }

  // 5.8: Integer Partitions & Ferrers Diagrams
  function mountFerrersPartitions(ctx) {
    const presets = [
      { name: "4+3+1", parts: [4, 3, 1] },
      { name: "5+2+2+1", parts: [5, 2, 2, 1] },
      { name: "4+4+2", parts: [4, 4, 2] },
      { name: "3+3+2+1+1", parts: [3, 3, 2, 1, 1] },
    ];
    let parts = [4, 3, 1];
    let conjugated = false;

    const svg = ctx.svg("Ferrers partition conjugate diagram", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function conjugateOf(arr) {
      if (!arr.length) return [];
      const maxVal = Math.max(...arr);
      const res = [];
      for (let c = 0; c < maxVal; c++) {
        res.push(arr.filter((v) => v > c).length);
      }
      return res;
    }

    function render() {
      layer.replaceChildren();
      const disp = conjugated ? conjugateOf(parts) : parts;
      const n = disp.reduce((s, v) => s + v, 0);
      const cell = 38;
      const gx0 = 78, gy0 = 76;

      ctx.shape(layer, "rect", { x: 40, y: 26, width: 320, height: 348, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      disp.forEach((len, r) => {
        for (let c = 0; c < len; c++) {
          ctx.shape(layer, "circle", { cx: gx0 + c * cell + 16, cy: gy0 + r * cell + 16, r: 14, fill: conjugated ? "var(--m-purple)" : "var(--m-blue)", stroke: "var(--m-svg-card)", "stroke-width": 2 });
        }
      });

      const conj = conjugateOf(parts);
      ctx.shape(layer, "rect", { x: 384, y: 26, width: 232, height: 348, rx: 16, fill: "var(--m-svg-card)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 500, y: 66, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--m-svg-ink)" }, `Partition of n = ${n}`);
      ctx.shape(layer, "text", { x: 500, y: 112, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-blue-ink)" }, `λ = (${parts.join(", ")})`);
      ctx.shape(layer, "text", { x: 500, y: 152, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-purple-ink)" }, `λ' = (${conj.join(", ")})`);
      ctx.shape(layer, "text", { x: 500, y: 204, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--m-green-ink)" }, `Parts in λ: ${parts.length} = Max(λ')`);
      ctx.shape(layer, "text", { x: 500, y: 232, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--m-green-ink)" }, `Max(λ): ${parts[0]} = Parts in λ'`);

      ctx.status(`Flipping rows ↔ columns swaps (${parts.join("+")}) with its conjugate (${conj.join("+")})!`, "good");
      addReadout(ctx, [["Sum n", n], ["Partition λ", parts.join(" + "), "var(--m-blue-ink)"], ["Conjugate λ'", conj.join(" + "), "var(--m-purple-ink)"]]);
    }

    ctx.controls.append(ctx.chipGroup(presets.map((p, i) => [String(i), p.name]), "0", (v) => { parts = [...presets[Number(v)].parts]; render(); }));
    ctrlRow(ctx, [
      ctx.btn("Transpose λ ↔ λ'", () => { conjugated = !conjugated; ctx.sfx.whoosh(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 5.9: Catalan Dyck Mountain Paths
  function mountCatalanDyck(ctx) {
    let n = 3;
    let pathIdx = 0;

    function genDyck(k) {
      const out = [];
      function dfs(up, down, cur) {
        if (up === k && down === k) { out.push(cur); return; }
        if (up < k) dfs(up + 1, down, cur + "U");
        if (down < up) dfs(up, down + 1, cur + "D");
      }
      dfs(0, 0, "");
      return out;
    }

    const svg = ctx.svg("Catalan Dyck mountain paths", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const all = genDyck(n);
      pathIdx = ((pathIdx % all.length) + all.length) % all.length;
      const cur = all[pathIdx];

      const gx0 = 64, baseY = 290, stepX = 512 / (2 * n), stepY = 58;
      ctx.shape(layer, "rect", { x: 32, y: 26, width: 576, height: 300, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "line", { x1: gx0 - 16, y1: baseY, x2: gx0 + 2 * n * stepX + 16, y2: baseY, stroke: "var(--m-blue)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });

      let h = 0;
      let pts = `${gx0},${baseY}`;
      const coords = [{ x: gx0, y: baseY }];
      for (let i = 0; i < cur.length; i++) {
        h += cur[i] === "U" ? 1 : -1;
        const x = gx0 + (i + 1) * stepX;
        const y = baseY - h * stepY;
        pts += ` ${x},${y}`;
        coords.push({ x, y });
      }
      ctx.shape(layer, "polygon", { points: `${pts} ${gx0 + 2 * n * stepX},${baseY}`, fill: "var(--m-green-soft)", opacity: 0.65 });
      ctx.shape(layer, "polyline", { points: pts, fill: "none", stroke: "var(--m-green)", "stroke-width": 4, "stroke-linejoin": "round" });
      coords.forEach((pt) => ctx.shape(layer, "circle", { cx: pt.x, cy: pt.y, r: 5.5, fill: "var(--m-orange)" }));

      ctx.shape(layer, "text", { x: 320, y: 64, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: "var(--m-svg-ink)" }, `Path ${pathIdx + 1} of C_${n} = ${all.length}:  ${cur}`);
      ctx.shape(layer, "text", { x: 320, y: 360, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-purple-ink)" }, `C_${n} = C(${2 * n}, ${n}) / (${n} + 1) = ${all.length} valid mountain paths`);

      ctx.status(`Catalan C_${n} = ${all.length} paths never dip below sea level!`, "good");
      addReadout(ctx, [["Size n", n], ["Catalan C_n", all.length, "var(--m-green-ink)"], ["Current Path", cur]]);
    }

    ctx.controls.append(ctx.chipGroup([["2", "n = 2 (C₂=2)"], ["3", "n = 3 (C₃=5)"], ["4", "n = 4 (C₄=14)"]], "3", (v) => { n = Number(v); pathIdx = 0; render(); }));
    ctrlRow(ctx, [
      ctx.btn("◀ Prev Path", () => { pathIdx--; ctx.sfx.pop(); render(); }),
      ctx.btn("Next Path ▶", () => { pathIdx++; ctx.sfx.pop(); render(); }, { primary: true }),
    ]);

    render();
  }

  S.registerUnit("math", "u5-algebraic-induction-structures", [
    {
      id: "pythagorean-triples-lattice",
      tier: "ms",
      icon: "📐",
      title: "Pythagorean Triples & Euclid's Formula",
      prompt: "Drag (m, n) on Euclid's integer lattice to generate exact right-triangle triples a² + b² = c²!",
      speech: {
        en: "Drag m and n on Euclid's lattice to generate whole-number right triangles!",
        fr: "Fais glisser m et n pour générer des triplets pythagoriciens exacts!",
        zh: "在欧几里得格点上拖动(m, n)，生成整数勾股数直角三角形！",
        yue: "喺歐幾里得格點上拖動(m, n)，生成整數畢氏三元數直角三角形！",
      },
      biggerIdea: {
        summary: "Every primitive whole-number right triangle comes from picking two integers m > n and squaring the complex number (m + ni)²!",
        formula: "a = m² − n²,  b = 2mn,  c = m² + n²   ⇒   a² + b² = c²",
        note: "Primitive triples appear when gcd(m, n) = 1 and m − n is odd.",
      },
      mount: (ctx) => mountPythagoreanTriples(wrapCtx(ctx)),
    },
    {
      id: "induction-domino-sum",
      tier: "ms",
      icon: "🔷",
      title: "Odd-Sum L-Gnomon Induction",
      prompt: "Drag the corner handle to wrap another odd L-layer and knock down the domino proof chain!",
      speech: {
        en: "Wrap odd L-layers into squares to see mathematical induction in action!",
        fr: "Ajoute des couches impaires en L pour voir la récurrence faire tomber les dominos!",
        zh: "加上一层层L形奇数块，看数学归纳法像多米诺骨牌一样成立！",
        yue: "加多一層層L形奇數塊，睇下數學歸納法點樣好似骨牌咁推落去！",
      },
      biggerIdea: {
        summary: "Mathematical induction proves infinitely many cases in two steps: knock over the first domino P(1), and show every domino k pushes k + 1!",
        formula: "P(1): 1 = 1²   |   P(k) ⇒ P(k+1): k² + (2k + 1) = (k + 1)²",
        note: "Each new L-shaped gnomon adds k on top, k on the side, plus 1 corner tile = 2k + 1.",
      },
      mount: (ctx) => mountInductionDomino(wrapCtx(ctx)),
    },
    {
      id: "gaussian-integers-plane",
      tier: "ms",
      icon: "🧭",
      title: "Gaussian Integers ℤ[i] Norm Rings",
      prompt: "Drag z = a + bi on the complex grid to see its norm circle a² + b² and spot Gaussian primes!",
      speech: {
        en: "Explore Gaussian integers and see which ordinary primes split in the complex plane!",
        fr: "Explore les entiers de Gauss et vois quels nombres premiers se décomposent!",
        zh: "在复平面上探索高斯整数，看看哪些素数会分解成两个共轭因子！",
        yue: "喺複平面上探索高斯整數，睇下邊啲質數會分解成兩個共軛因子！",
      },
      biggerIdea: {
        summary: "In the Gaussian integers ℤ[i], primes congruent to 1 mod 4 split into two complex factors (like 5 = (2+i)(2−i)), while 3 mod 4 primes stay prime!",
        formula: "N(a + bi) = a² + b²   |   N(zw) = N(z)N(w)",
        note: "Because norm is multiplicative, any Gaussian integer whose norm is an ordinary prime must be a Gaussian prime!",
      },
      mount: (ctx) => mountGaussianIntegers(wrapCtx(ctx)),
    },
    {
      id: "fermat-two-squares",
      tier: "ms",
      icon: "🌬️",
      title: "Fermat's p = a² + b² Windmill",
      prompt: "Switch primes p ≡ 1 vs 3 (mod 4) and drag square side a to test when p splits into two squares!",
      speech: {
        en: "Test Fermat's two-squares theorem for primes 1 mod 4 versus 3 mod 4!",
        fr: "Teste le théorème des deux carrés de Fermat selon le reste modulo 4!",
        zh: "验证费马平方和定理：为什么只有4k+1型素数才能写成两个平方之和！",
        yue: "驗證費馬平方和定理：點解只有4k+1型質數先可以寫成兩個平方之和！",
      },
      biggerIdea: {
        summary: "Every odd prime of the form 4k + 1 splits neatly into two squares a² + b², while 4k + 3 primes never can because squares mod 4 are only 0 or 1!",
        formula: "p = a² + b² ⟺ p = 2 or p ≡ 1 (mod 4)",
        note: "Don Zagier gave a celebrated one-sentence proof using involutions on square-plus-rectangle windmills.",
      },
      mount: (ctx) => mountFermatTwoSquares(wrapCtx(ctx)),
    },
    {
      id: "rsa-modular-exponentiation",
      tier: "ms",
      icon: "🔐",
      title: "RSA Lockbox (m^e mod N)",
      prompt: "Drag message m and watch public key e scramble it—then private key d unlocks the exact message!",
      speech: {
        en: "Lock a secret message with public exponent e and unlock it with private exponent d!",
        fr: "Chiffre un message avec la clé publique e et déchiffre-le avec la clé privée d!",
        zh: "用公钥e把秘密数字锁起来，再用私钥d完美解开！",
        yue: "用公鑰e鎖起秘密數字，再用私鑰d完美解鎖！",
      },
      biggerIdea: {
        summary: "Because multiplying primes p × q is fast while factoring N back into p and q is hard, anyone can lock messages with e, while only the keeper of φ(N) finds d!",
        formula: "c ≡ m^e (mod N),   m ≡ c^d (mod N)   where ed ≡ 1 (mod (p−1)(q−1))",
        note: "Euler's theorem guarantees m^{ed} ≡ m^{1 + kφ(N)} ≡ m (mod N).",
      },
      mount: (ctx) => mountRSALockbox(wrapCtx(ctx)),
    },
    {
      id: "elliptic-curve-mod-p",
      tier: "ms",
      icon: "🪩",
      title: "Elliptic Curve Group mod p",
      prompt: "Tap two curve points P and Q on the finite field grid to compute their group sum P + Q!",
      speech: {
        en: "Tap two points on a finite-field elliptic curve to compute their geometric group sum!",
        fr: "Touche deux points d'une courbe elliptique modulo p pour calculer P + Q!",
        zh: "在有限域椭圆曲线上点击两点P和Q，用弦切法则算出群加法P + Q！",
        yue: "喺有限域橢圓曲線上撳兩點P同Q，計出佢哋嘅群加法P + Q！",
      },
      biggerIdea: {
        summary: "Points on y² ≡ x³ + ax + b (mod p), together with a point at infinity 𝒪, form an abelian group where P + Q is the reflection of the third chord intersection!",
        formula: "λ = (y₂ − y₁)/(x₂ − x₁) mod p,   x₃ = λ² − x₁ − x₂",
        note: "Elliptic curve groups power modern TLS, Signal, and digital signatures with much shorter keys than RSA.",
      },
      mount: (ctx) => mountEllipticCurveModP(wrapCtx(ctx)),
    },
    {
      id: "pigeonhole-ramsey-party",
      tier: "ms",
      icon: "🤝",
      title: "Ramsey K₆ Friend-Stranger Party",
      prompt: "Tap edges between 6 party guests to try avoiding a same-color triangle—can you beat R(3,3)=6?",
      speech: {
        en: "Try coloring every friendship edge among six guests without making a monochromatic triangle!",
        fr: "Essaie de colorier les liens entre six invités sans créer de triangle unicolore!",
        zh: "试着给6位客人的连线染红蓝两色，看看能不能避开同色三角形！",
        yue: "試下幫6位客人嘅連線塗紅藍兩色，睇下可唔可以避開同色三角形！",
      },
      biggerIdea: {
        summary: "With 6 guests, each guest has 5 edges, so by Pigeonhole Principle at least 3 edges share one color—forcing an all-red or all-blue triangle somewhere!",
        formula: "R(3, 3) = 6   (K₅ can avoid triangles, K₆ cannot)",
        note: "Ramsey theory proves complete disorder is impossible once a structure grows large enough.",
      },
      mount: (ctx) => mountRamseyParty(wrapCtx(ctx)),
    },
    {
      id: "generating-function-partitions",
      tier: "ms",
      icon: "📊",
      title: "Partitions & Ferrers Conjugate",
      prompt: "Add or flip Ferrers rows ↔ columns to prove why partition counts stay symmetric!",
      speech: {
        en: "Flip Ferrers dot diagrams across the diagonal to discover conjugate partition symmetries!",
        fr: "Transpose les diagrammes de Ferrers pour révéler les partitions conjuguées!",
        zh: "把费勒斯点阵图沿着对角线翻转，瞬间证明整数分拆的对偶定理！",
        yue: "將費勒斯點陣圖沿對角線翻轉，即時證明整數分拆嘅對偶定理！",
      },
      biggerIdea: {
        summary: "Reflecting a Ferrers dot diagram swaps rows and columns without changing the total dots—immediately proving that partitions into k parts match partitions with largest part k!",
        formula: "Σ_{n≥0} p(n) q^n = Π_{k≥1} (1 − q^k)⁻¹",
        note: "Euler used generating functions and Ferrers symmetries to prove his Pentagonal Number Theorem.",
      },
      mount: (ctx) => mountFerrersPartitions(wrapCtx(ctx)),
    },
    {
      id: "catalan-dyck-paths",
      tier: "ms",
      icon: "⛰️",
      title: "Catalan Dyck Mountain Paths",
      prompt: "Tap steps to cycle valid mountain paths that never dip below sea level and count C_n!",
      speech: {
        en: "Step through valid mountain paths that stay above sea level to count Catalan numbers!",
        fr: "Parcours les chemins de montagne qui ne passent jamais sous la mer pour compter C_n!",
        zh: "沿着海平面上方走山峰路径，数出卡塔兰数C_n的所有合法路线！",
        yue: "沿住海平面上方行山峰路徑，數出卡塔蘭數C_n嘅所有合法路線！",
      },
      biggerIdea: {
        summary: "Catalan numbers C_n count Dyck mountain paths, balanced parentheses, and triangulations of an (n+2)-gon—all via André's reflection principle!",
        formula: "C_n = (1/(n+1)) C(2n, n) = 1, 2, 5, 14, 42, …",
        note: "Subtracting bad paths (which touch y = −1) reflected across y = −1 gives C(2n, n) − C(2n, n−1).",
      },
      mount: (ctx) => mountCatalanDyck(wrapCtx(ctx)),
    },
  ]);
})();
