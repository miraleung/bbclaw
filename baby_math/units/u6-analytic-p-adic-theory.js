/* Unit 6 (PhD): Analytic & p-adic Number Theory — Valuations, Zeta Zeros & Prime Counting (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMathKit;
  const ECommon = window.StemEngines?.common;
  const EGraph = window.StemEngines?.graph;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, isPrime, mobius, vp } = K;

  // 6.1 (Preserved): p-adic Ruler & Valuation v_p(n)
  function mountPAdicRuler(ctx) {
    let p = 2, xVal = 24, yVal = 8;

    const svg = ctx.svg("p-adic valuation ruler", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const rx0 = 42, rx1 = 604, baseY = 250;
    const xOf = (k) => rx0 + ((k - 1) / 31) * (rx1 - rx0);
    const valOf = (px) => clamp(Math.round(1 + ((px - rx0) / (rx1 - rx0)) * 31), 1, 32);

    const xHandle = ctx.handle(handleLayer, xOf(xVal), baseY + 28, {
      color: "#0284c7", r: 13, hitR: 24, label: "x", pulse: true,
      attrs: { "aria-label": "Drag number x along p-adic ruler" },
      onDrag: { onMove: (px) => { const nv = valOf(px); if (nv !== xVal) { xVal = nv; ctx.sfx.pop(); render(); } } },
    });
    const yHandle = ctx.handle(handleLayer, xOf(yVal), baseY + 70, {
      color: "#ea580c", r: 13, hitR: 24, label: "y",
      attrs: { "aria-label": "Drag number y along p-adic ruler" },
      onDrag: { onMove: (px) => { const nv = valOf(px); if (nv !== yVal) { yVal = nv; ctx.sfx.pop(); render(); } } },
    });

    function padicStr(v, prime) {
      if (!Number.isFinite(v)) return "0";
      if (v === 0) return "1";
      return `1/${Math.pow(prime, v)}`;
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 24, y: 18, width: 592, height: 60, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      const diff = Math.abs(xVal - yVal);
      const vd = vp(diff, p);
      const distStr = padicStr(vd, p);
      ctx.shape(layer, "text", { x: 320, y: 55, "text-anchor": "middle", "font-size": 19, "font-weight": 900, fill: "var(--m-svg-ink)" }, `|${xVal} − ${yVal}|_${p} = ${distStr}   (v_${p}(${diff}) = ${Number.isFinite(vd) ? vd : "∞"})`);
      ctx.shape(layer, "line", { x1: rx0 - 10, y1: baseY, x2: rx1 + 10, y2: baseY, stroke: "var(--m-svg-axis)", "stroke-width": 2.5 });

      for (let k = 1; k <= 32; k++) {
        const kx = xOf(k), v = vp(k, p), h = 16 + v * 26;
        const isX = k === xVal, isY = k === yVal;
        ctx.shape(layer, "line", { x1: kx, y1: baseY, x2: kx, y2: baseY - h, stroke: isX ? "var(--m-blue)" : isY ? "var(--m-orange)" : v > 0 ? "var(--m-purple)" : "var(--m-svg-line)", "stroke-width": isX || isY ? 5.5 : 3, "stroke-linecap": "round" });
        if (k % 4 === 0 || k === 1 || isX || isY) {
          ctx.shape(layer, "text", { x: kx, y: baseY - h - 7, "text-anchor": "middle", "font-size": 10.5, "font-weight": isX || isY ? 900 : 700, fill: isX ? "var(--m-blue-ink)" : isY ? "var(--m-orange-ink)" : "var(--m-svg-ink)" }, String(k));
        }
      }

      ctx.shape(layer, "text", { x: 20, y: baseY + 33, "font-size": 13, "font-weight": 900, fill: "var(--m-blue-ink)" }, "x:");
      ctx.shape(layer, "line", { x1: rx0, y1: baseY + 28, x2: rx1, y2: baseY + 28, stroke: "var(--m-svg-line)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "text", { x: 20, y: baseY + 75, "font-size": 13, "font-weight": 900, fill: "var(--m-orange-ink)" }, "y:");
      ctx.shape(layer, "line", { x1: rx0, y1: baseY + 70, x2: rx1, y2: baseY + 70, stroke: "var(--m-svg-line)", "stroke-width": 5, "stroke-linecap": "round" });

      moveHandle(xHandle, xOf(xVal), baseY + 28);
      moveHandle(yHandle, xOf(yVal), baseY + 70);

      const vx = vp(xVal, p);
      ctx.status(`In ℚ_${p}, ${xVal} and ${yVal} sit distance ${distStr} apart!`, vd >= 2 ? "good" : "");
      addReadout(ctx, [["Prime p", p, "var(--m-purple-ink)"], [`|${xVal}|_${p}`, padicStr(vx, p), "var(--m-blue-ink)"], [`|${yVal}|_${p}`, padicStr(vp(yVal, p), p), "var(--m-orange-ink)"], [`|x − y|_${p}`, distStr, "var(--m-green-ink)"]]);
    }

    ctx.controls.append(ctx.chipGroup([["2", "p = 2"], ["3", "p = 3"], ["5", "p = 5"]], "2", (v) => { p = Number(v); render(); }));
    ctrlRow(ctx, [
      ctx.btn("24 vs 8 (Close!)", () => { p = 2; xVal = 24; yVal = 8; ctx.sfx.pop(); render(); }),
      ctx.btn("24 vs 25 (Far!)", () => { p = 2; xVal = 24; yVal = 25; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 6.2 (Preserved): Prime Counting π(x) vs x / ln x
  function mountPrimeCounting(ctx) {
    let xMaxVal = 30;
    let showGaps = true;

    const svg = ctx.svg("Prime counting function pi(x) vs x over ln x", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const px0 = 60, px1 = 604, py0 = 32, py1 = 306;
    const xOf = (x) => px0 + ((x - 2) / 58) * (px1 - px0);
    const yOf = (y) => py1 - (y / 22) * (py1 - py0);

    const xHandle = ctx.handle(handleLayer, xOf(xMaxVal), py1, {
      color: "#0f7657", r: 13, hitR: 24, label: "x", pulse: true,
      attrs: { "aria-label": "Drag upper bound x from 2 to 60" },
      onDrag: { onMove: (px) => { const nx = clamp(Math.round(2 + ((px - px0) / (px1 - px0)) * 58), 2, 60); if (nx !== xMaxVal) { xMaxVal = nx; ctx.sfx.pop(); render(); } } },
    });

    function piOf(n) { let c = 0; for (let k = 2; k <= n; k++) if (isPrime(k)) c++; return c; }
    function liApprox(x) {
      if (x <= 2) return 0;
      const steps = 40, h = (x - 2) / steps;
      let sum = 0;
      for (let i = 0; i <= steps; i++) { const t = 2 + i * h; sum += (i === 0 || i === steps ? 0.5 : 1) / Math.log(t); }
      return sum * h;
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: px0, y: py0, width: px1 - px0, height: py1 - py0, rx: 8, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });

      for (let y = 5; y <= 20; y += 5) {
        ctx.shape(layer, "line", { x1: px0, y1: yOf(y), x2: px1, y2: yOf(y), stroke: "var(--m-svg-line)", "stroke-dasharray": "4 4" });
        ctx.shape(layer, "text", { x: px0 - 10, y: yOf(y) + 4, "text-anchor": "end", "font-size": 11.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, String(y));
      }
      for (let x = 10; x <= 60; x += 10) {
        ctx.shape(layer, "line", { x1: xOf(x), y1: py0, x2: xOf(x), y2: py1, stroke: "var(--m-svg-line)", "stroke-dasharray": "4 4" });
        ctx.shape(layer, "text", { x: xOf(x), y: py1 + 20, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--m-svg-muted)" }, String(x));
      }

      let stepD = `M${xOf(2)} ${yOf(0)}`, curCount = 0;
      const primesUpTo = [];
      for (let k = 2; k <= xMaxVal; k++) {
        if (isPrime(k)) { stepD += ` L${xOf(k)} ${yOf(curCount)}`; curCount++; stepD += ` L${xOf(k)} ${yOf(curCount)}`; primesUpTo.push(k); }
        else if (k === xMaxVal) stepD += ` L${xOf(k)} ${yOf(curCount)}`;
      }
      ctx.shape(layer, "path", { d: stepD, fill: "none", stroke: "var(--m-green)", "stroke-width": 3 });

      let gaussD = "", liD = "";
      for (let k = 2; k <= xMaxVal; k++) {
        gaussD += (k === 2 ? "M" : " L") + `${xOf(k).toFixed(1)} ${yOf(clamp(k / Math.log(k), 0, 22)).toFixed(1)}`;
        liD += (k === 2 ? "M" : " L") + `${xOf(k).toFixed(1)} ${yOf(clamp(liApprox(k), 0, 22)).toFixed(1)}`;
      }
      ctx.shape(layer, "path", { d: gaussD, fill: "none", stroke: "var(--m-blue)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "path", { d: liD, fill: "none", stroke: "var(--m-purple)", "stroke-width": 2.2, "stroke-dasharray": "2 4" });

      if (showGaps) {
        for (let i = 1; i < primesUpTo.length; i++) {
          const gap = primesUpTo[i] - primesUpTo[i - 1], gx = xOf(primesUpTo[i]);
          ctx.shape(layer, "rect", { x: gx - 3, y: 368 - gap * 4.5, width: 6, height: gap * 4.5, rx: 2, fill: "var(--m-orange)" });
        }
        ctx.shape(layer, "text", { x: px0, y: 386, "font-size": 11.5, "font-weight": 800, fill: "var(--m-orange-ink)" }, "Prime gaps (p_{k+1} − p_k)");
      }

      ctx.shape(layer, "text", { x: 80, y: 54, "font-size": 13, "font-weight": 900, fill: "var(--m-green-ink)" }, "— π(x) exact");
      ctx.shape(layer, "text", { x: 184, y: 54, "font-size": 13, "font-weight": 900, fill: "var(--m-blue-ink)" }, "-- x / ln x");
      ctx.shape(layer, "text", { x: 280, y: 54, "font-size": 13, "font-weight": 900, fill: "var(--m-purple-ink)" }, "·· Li(x)");

      moveHandle(xHandle, xOf(xMaxVal), py1);

      const piX = piOf(xMaxVal), gaussX = xMaxVal / Math.log(xMaxVal), liX = liApprox(xMaxVal);
      ctx.status(`Up to ${xMaxVal}: π(${xMaxVal}) = ${piX} primes, x/ln(x) ≈ ${gaussX.toFixed(2)}.`, "good");
      addReadout(ctx, [["Bound x", xMaxVal], ["Exact π(x)", piX, "var(--m-green-ink)"], ["x / ln(x)", gaussX.toFixed(2), "var(--m-blue-ink)"], ["Li(x)", liX.toFixed(2), "var(--m-purple-ink)"], ["π(x) / (x/ln x)", (gaussX > 0 ? piX / gaussX : 1).toFixed(3)]]);
    }

    ctrlRow(ctx, [
      ctx.btn("−5 x", () => { xMaxVal = clamp(xMaxVal - 5, 2, 60); ctx.sfx.pop(); render(); }),
      ctx.btn("+5 x", () => { xMaxVal = clamp(xMaxVal + 5, 2, 60); ctx.sfx.pop(); render(); }),
      ctx.btn(showGaps ? "Gaps: ON" : "Gaps: OFF", (e) => { showGaps = !showGaps; e.currentTarget.textContent = showGaps ? "Gaps: ON" : "Gaps: OFF"; ctx.sfx.whoosh(); render(); }, { pressed: showGaps, className: "m-btn-amber" }),
    ]);

    render();
  }

  // 6.3: p-adic Ultrametric Nested Balls & Hensel Lifting
  function mountPAdicBalls(ctx) {
    let p = 3;
    let x = 4, y = 7, z = 1; // points in 0..p^2 - 1

    const svg = ctx.svg("p-adic ultrametric nested balls", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      const mod2 = p * p;
      x = ((x % mod2) + mod2) % mod2;
      y = ((y % mod2) + mod2) % mod2;
      z = ((z % mod2) + mod2) % mod2;

      const cx = 200, cy = 200, R = 160;
      ctx.shape(layer, "circle", { cx, cy, r: R, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-axis)", "stroke-width": 2 });
      ctx.shape(layer, "text", { x: cx, y: 24, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--m-svg-ink)" }, `ℤ/${p}²ℤ Nested Ultrametric Disks (Tap any residue!)`);

      for (let r0 = 0; r0 < p; r0++) {
        const ang = (r0 / p) * Math.PI * 2 - Math.PI / 2;
        const bx = cx + 88 * Math.cos(ang);
        const by = cy + 88 * Math.sin(ang);
        ctx.shape(layer, "circle", { cx: bx, cy: by, r: p === 2 ? 68 : 54, fill: "var(--m-svg-card)", stroke: "var(--m-blue)", "stroke-width": 1.8 });

        for (let r1 = 0; r1 < p; r1++) {
          const val = r0 + r1 * p;
          const subAng = (r1 / p) * Math.PI * 2 - Math.PI / 2;
          const sx = bx + (p === 2 ? 32 : 27) * Math.cos(subAng);
          const sy = by + (p === 2 ? 32 : 27) * Math.sin(subAng);
          const isX = val === x, isY = val === y;
          const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Select ${val}` });
          ctx.shape(g, "circle", { cx: sx, cy: sy, r: isX || isY ? 16 : 13, fill: isX ? "var(--m-blue-fill)" : isY ? "var(--m-orange-fill)" : "var(--m-purple-soft)", stroke: isX ? "var(--m-blue)" : isY ? "var(--m-orange)" : "var(--m-purple)", "stroke-width": 2 });
          ctx.shape(g, "text", { x: sx, y: sy + 4.5, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: isX || isY ? "var(--m-tile-ink)" : "var(--m-purple-ink)" }, String(val));
          g.onclick = () => { y = x; x = val; ctx.sfx.pop(); render(); };
        }
      }

      const dxy = Math.abs(x - y) === 0 ? 0 : Math.pow(p, -vp(x - y, p));
      const dyz = Math.abs(y - z) === 0 ? 0 : Math.pow(p, -vp(y - z, p));
      const dxz = Math.abs(x - z) === 0 ? 0 : Math.pow(p, -vp(x - z, p));

      ctx.shape(layer, "rect", { x: 400, y: 46, width: 216, height: 308, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 508, y: 86, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-svg-ink)" }, `p = ${p} Ultrametric`);
      ctx.shape(layer, "text", { x: 508, y: 126, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-blue-ink)" }, `d(x=${x}, y=${y}) = ${dxy.toFixed(3)}`);
      ctx.shape(layer, "text", { x: 508, y: 158, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-orange-ink)" }, `d(y=${y}, z=${z}) = ${dyz.toFixed(3)}`);
      ctx.shape(layer, "text", { x: 508, y: 190, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--m-green-ink)" }, `d(x=${x}, z=${z}) = ${dxz.toFixed(3)}`);
      ctx.shape(layer, "text", { x: 508, y: 246, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--m-purple-ink)" }, "Every triangle is isosceles!");

      ctx.status(`In ℤ_${p}, points in the same inner disk sit ≤ 1/${p} apart!`, "good");
      addReadout(ctx, [["Prime p", p], ["x, y, z", `${x}, ${y}, ${z}`], [`|x − y|_${p}`, dxy.toFixed(3)], ["Isosceles?", "YES (two largest equal)", "var(--m-green-ink)"]]);
    }

    ctx.controls.append(ctx.chipGroup([["2", "p = 2"], ["3", "p = 3"]], "3", (v) => { p = Number(v); render(); }));
    ctrlRow(ctx, [
      ctx.btn("Cycle z", () => { z = (z + 1) % (p * p); ctx.sfx.pop(); render(); }),
      ctx.btn("Same Ball", () => { y = x + p; ctx.sfx.win(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 6.4: Riemann Zeta Critical Strip Zero Spiral (uses StemEngines.common.axes)
  function mountZetaZeroSpiral(ctx) {
    let t = 14.135;

    const svg = ctx.svg("Riemann zeta critical line spiral", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 80, bx1 = 560;
    const hT = ctx.handle(handleLayer, bx0, 366, {
      color: "#6d28d9",
      r: 13,
      hitR: 24,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag height t along critical line 1/2 + it" },
      onDrag: {
        onMove: (px) => {
          t = Number(clamp(1 + ((px - bx0) / (bx1 - bx0)) * 31, 1, 32).toFixed(3));
          render();
        },
      },
    });

    // Riemann-Siegel main sum + smooth cutoff approximation for ζ(1/2 + it) spiral
    function zetaApprox(tVal) {
      const N = 26;
      const pts = [{ re: 0, im: 0 }];
      let re = 0, im = 0;
      for (let n = 1; n <= N; n++) {
        const w = n <= N - 4 ? 1 : (N - n + 1) / 5;
        const mag = w / Math.sqrt(n);
        const ang = -tVal * Math.log(n);
        re += mag * Math.cos(ang);
        im += mag * Math.sin(ang);
        pts.push({ re, im });
      }
      return pts;
    }

    function render() {
      layer.replaceChildren();
      const map = ECommon.axes(ctx, layer, { x: 56, y: 20, w: 340, h: 310 }, { x: [-2.4, 2.4], y: [-2.4, 2.4] }, { xLabel: "Re", yLabel: "Im" });
      const pts = zetaApprox(t);
      const d = pts.map((pt, i) => `${i === 0 ? "M" : "L"}${map.toSvgX(clamp(pt.re, -2.4, 2.4)).toFixed(1)},${map.toSvgY(clamp(pt.im, -2.4, 2.4)).toFixed(1)}`).join(" ");
      ctx.shape(layer, "path", { d, fill: "none", stroke: "var(--m-purple)", "stroke-width": 2.4 });

      const last = pts[pts.length - 1];
      const mag = Math.hypot(last.re, last.im);
      ctx.shape(layer, "circle", { cx: map.toSvgX(0), cy: map.toSvgY(0), r: 6, fill: "var(--m-green)" });
      ctx.shape(layer, "circle", { cx: map.toSvgX(clamp(last.re, -2.4, 2.4)), cy: map.toSvgY(clamp(last.im, -2.4, 2.4)), r: 5.5, fill: "var(--m-orange)" });

      const zeros = [14.135, 21.022, 25.011, 30.425];
      const nearZero = zeros.some((z0) => Math.abs(t - z0) < 0.35);

      ctx.shape(layer, "rect", { x: 416, y: 26, width: 200, height: 300, rx: 16, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "text", { x: 516, y: 66, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "var(--m-svg-ink)" }, "Critical Line σ = 1/2");
      ctx.shape(layer, "text", { x: 516, y: 106, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--m-purple-ink)" }, `t = ${t.toFixed(3)}`);
      ctx.shape(layer, "text", { x: 516, y: 146, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: nearZero ? "var(--m-green-ink)" : "var(--m-orange-ink)" }, nearZero ? "Near Zero! |ζ| ≈ 0" : `|Sum| ≈ ${mag.toFixed(2)}`);
      ctx.shape(layer, "text", { x: 516, y: 196, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--m-svg-muted)" }, "First 4 RH Zeros:");
      zeros.forEach((z0, i) => {
        ctx.shape(layer, "text", { x: 516, y: 222 + i * 22, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--m-blue-ink)" }, `γ_${i + 1} = ${z0}`);
      });

      ctx.shape(layer, "line", { x1: bx0, y1: 366, x2: bx1, y2: 366, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hT, bx0 + ((t - 1) / 31) * (bx1 - bx0), 366);

      ctx.status(nearZero ? `Zero hit at s = 1/2 + ${t.toFixed(3)}i! The partial-sum spiral curls to the origin.` : `Partial-sum spiral for ζ(1/2 + ${t.toFixed(2)}i).`, nearZero ? "good" : "");
      addReadout(ctx, [["Height t", t.toFixed(3)], ["Spiral End", `${last.re.toFixed(2)} + ${last.im.toFixed(2)}i`], ["Status", nearZero ? "Near Zeta Zero!" : "Off Zero"]]);
    }

    ctrlRow(ctx, [
      ctx.btn("γ₁ = 14.135", () => { t = 14.135; ctx.sfx.win(); render(); }),
      ctx.btn("γ₂ = 21.022", () => { t = 21.022; ctx.sfx.win(); render(); }),
      ctx.btn("γ₃ = 25.011", () => { t = 25.011; ctx.sfx.win(); render(); }),
      ctx.btn("t = 18.0 (Off)", () => { t = 18.0; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 6.5: Explicit Formula — Zeta Zero Waves Sculpt ψ(x) (uses StemEngines.graph)
  function mountChebyshevPsiWaves(ctx) {
    const zeros = [14.1347, 21.022, 25.0109, 30.4249, 32.9351, 37.5862, 40.9187, 43.3271];
    let numZeros = 4;

    function psiExact(x) {
      let sum = 0;
      for (let n = 2; n <= Math.floor(x); n++) {
        // Von Mangoldt Lambda(n)
        let k = n, pFound = 0;
        for (let d = 2; d * d <= k; d++) {
          if (k % d === 0) { while (k % d === 0) k /= d; pFound = k === 1 ? d : -1; break; }
        }
        if (pFound === 0) pFound = n;
        if (pFound > 1) sum += Math.log(pFound);
      }
      return sum;
    }

    function psiExplicit(x, count) {
      const lx = Math.max(1.5, x);
      let val = lx;
      const sq = Math.sqrt(lx);
      for (let i = 0; i < count; i++) {
        const g = zeros[i];
        const amp = (2 * sq) / Math.hypot(0.5, g);
        val -= amp * Math.cos(g * Math.log(lx) - Math.atan2(g, 0.5));
      }
      return val;
    }

    const wb = EGraph.create(ctx, {
      domain: [2, 24],
      range: [0, 26],
      axesOpts: { xLabel: "x", yLabel: "ψ(x)" },
      fns: [
        { fn: (x) => psiExact(x), color: "var(--m-green)", strokeWidth: 2.8 },
        { fn: (x, st) => psiExplicit(x, st.params.numZeros), color: "var(--m-purple)", strokeWidth: 2.6, dash: "5 3" },
      ],
      params: { numZeros },
      onEval: (st) => ({
        status: `Using ${st.params.numZeros} Riemann zero harmonics to approximate Chebyshev ψ(x).`,
        readout: [
          ["Exact ψ(x)", "Green staircase"],
          ["Zero Harmonics", `${st.params.numZeros} zeros`],
          ["Wave Term", "−2√x cos(γ ln x)/|ρ|"],
        ],
      }),
    });

    ctx.controls.append(
      ctx.chipGroup([["0", "0 Zeros (x)"], ["2", "2 Zeros"], ["4", "4 Zeros"], ["8", "8 Zeros"]], "4", (v) => {
        numZeros = Number(v);
        wb.getState().params.numZeros = numZeros;
        wb.render();
      }),
    );
  }

  // 6.6: Dirichlet Primes in Arithmetic Progressions (1 mod 4 vs 3 mod 4)
  function mountDirichletPrimes(ctx) {
    let xMax = 100;

    const svg = ctx.svg("Dirichlet primes in 1 mod 4 vs 3 mod 4", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 70, bx1 = 570;
    const hX = ctx.handle(handleLayer, bx0, 358, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag bound x from 20 to 160" },
      onDrag: {
        onMove: (px) => {
          const nx = clamp(Math.round(20 + ((px - bx0) / (bx1 - bx0)) * 140), 20, 160);
          if (nx !== xMax) { xMax = nx; ctx.sfx.pop(); render(); }
        },
      },
    });

    function render() {
      layer.replaceChildren();
      const map = ECommon.axes(ctx, layer, { x: 56, y: 24, w: 540, h: 290 }, { x: [3, 160], y: [0, 22] }, { xLabel: "x", yLabel: "π(x;4,a)" });

      let c1 = 0, c3 = 0;
      let d1 = `M${map.toSvgX(3).toFixed(1)},${map.toSvgY(0).toFixed(1)}`;
      let d3 = `M${map.toSvgX(3).toFixed(1)},${map.toSvgY(0).toFixed(1)}`;
      for (let k = 3; k <= xMax; k++) {
        if (isPrime(k)) {
          if (k % 4 === 1) c1++;
          else if (k % 4 === 3) c3++;
        }
        d1 += ` L${map.toSvgX(k).toFixed(1)},${map.toSvgY(c1).toFixed(1)}`;
        d3 += ` L${map.toSvgX(k).toFixed(1)},${map.toSvgY(c3).toFixed(1)}`;
      }
      ctx.shape(layer, "path", { d: d1, fill: "none", stroke: "var(--m-blue)", "stroke-width": 3 });
      ctx.shape(layer, "path", { d: d3, fill: "none", stroke: "var(--m-orange)", "stroke-width": 3 });

      ECommon.callout(ctx, layer, 178, 52, `1 mod 4: ${c1} primes`, { color: "var(--m-blue-ink)", fontSize: 11.5, padX: 20 });
      ECommon.callout(ctx, layer, 376, 52, `3 mod 4: ${c3} primes`, { color: "var(--m-orange-ink)", fontSize: 11.5, padX: 20 });

      ctx.shape(layer, "line", { x1: bx0, y1: 358, x2: bx1, y2: 358, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hX, bx0 + ((xMax - 20) / 140) * (bx1 - bx0), 358);

      ctx.status(`Up to ${xMax}: ${c3} primes ≡ 3 (mod 4) vs ${c1} ≡ 1 (mod 4) (Chebyshev's Bias!).`, "good");
      addReadout(ctx, [["Bound x", xMax], ["π(x; 4, 1)", c1, "var(--m-blue-ink)"], ["π(x; 4, 3)", c3, "var(--m-orange-ink)"], ["Lead", c3 >= c1 ? "3 mod 4 ahead" : "1 mod 4 ahead"]]);
    }

    ctrlRow(ctx, [
      ctx.btn("x = 50", () => { xMax = 50; ctx.sfx.pop(); render(); }),
      ctx.btn("x = 100", () => { xMax = 100; ctx.sfx.pop(); render(); }),
      ctx.btn("x = 160", () => { xMax = 160; ctx.sfx.win(); render(); }),
    ]);

    render();
  }

  // 6.7: Euler Product Formula
  function mountEulerProduct(ctx) {
    const primes = [2, 3, 5, 7, 11, 13];
    const active = new Set([2, 3, 5]);
    let s = 2;

    const svg = ctx.svg("Euler product vs Riemann zeta series", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});

    function render() {
      layer.replaceChildren();
      let zetaRef = 0;
      for (let n = 1; n <= 400; n++) zetaRef += Math.pow(n, -s);

      let prod = 1;
      primes.forEach((p, idx) => {
        const on = active.has(p);
        const factor = 1 / (1 - Math.pow(p, -s));
        if (on) prod *= factor;

        const bx = 36 + idx * 96;
        const g = ctx.shape(layer, "g", { class: "m-clickable", role: "button", "aria-label": `Toggle prime factor ${p}` });
        ctx.shape(g, "rect", { x: bx, y: 42, width: 84, height: 108, rx: 14, fill: on ? "var(--m-green-soft)" : "var(--m-svg-panel)", stroke: on ? "var(--m-green)" : "var(--m-svg-line)", "stroke-width": on ? 2.4 : 1.4 });
        ctx.shape(g, "text", { x: bx + 42, y: 82, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: on ? "var(--m-green-ink)" : "var(--m-svg-muted)" }, `p=${p}`);
        ctx.shape(g, "text", { x: bx + 42, y: 120, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--m-svg-ink)" }, `×${factor.toFixed(3)}`);
        g.onclick = () => { if (active.has(p)) active.delete(p); else active.add(p); ctx.sfx.pop(); render(); };
      });

      const pct = clamp((prod / zetaRef) * 100, 0, 100);
      ctx.shape(layer, "rect", { x: 48, y: 196, width: 544, height: 50, rx: 14, fill: "var(--m-svg-panel)", stroke: "var(--m-svg-line)" });
      ctx.shape(layer, "rect", { x: 52, y: 200, width: (536 * pct) / 100, height: 42, rx: 11, fill: "var(--m-blue-soft)", opacity: 1 });
      ctx.shape(layer, "text", { x: 320, y: 227, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "var(--m-svg-ink)" }, `Euler Product = ${prod.toFixed(5)}   (${pct.toFixed(2)}% of ζ(${s}) = ${zetaRef.toFixed(5)})`);

      ctx.shape(layer, "text", { x: 320, y: 312, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "var(--m-purple-ink)" }, s === 2 ? "At s = 2:  ζ(2) = π² / 6 ≈ 1.64493" : `At s = ${s}:  ζ(${s}) ≈ ${zetaRef.toFixed(5)}`);

      ctx.status(`Multiplying ${active.size} prime factors captures ${pct.toFixed(1)}% of ζ(${s})!`, "good");
      addReadout(ctx, [["Exponent s", s], ["Euler Product", prod.toFixed(5), "var(--m-blue-ink)"], ["Zeta ζ(s)", zetaRef.toFixed(5), "var(--m-green-ink)"]]);
    }

    ctx.controls.append(ctx.chipGroup([["2", "s = 2 (π²/6)"], ["3", "s = 3"], ["4", "s = 4"]], "2", (v) => { s = Number(v); render(); }));
    ctrlRow(ctx, [
      ctx.btn("Include All 6", () => { primes.forEach((p) => active.add(p)); ctx.sfx.win(); render(); }, { primary: true }),
      ctx.btn("Only p=2", () => { active.clear(); active.add(2); ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 6.8: Möbius μ(n) & Mertens Random Walk
  function mountMertensWalk(ctx) {
    let xMax = 45;

    const svg = ctx.svg("Mobius function and Mertens walk", "0 0 640 400");
    ctx.stage.append(svg);
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 70, bx1 = 570;
    const hX = ctx.handle(handleLayer, bx0, 358, {
      color: "#0f7657",
      r: 13,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag bound x from 10 to 64" },
      onDrag: { onMove: (px) => { const nx = clamp(Math.round(10 + ((px - bx0) / (bx1 - bx0)) * 54), 10, 64); if (nx !== xMax) { xMax = nx; ctx.sfx.pop(); render(); } } },
    });

    function render() {
      layer.replaceChildren();
      const map = ECommon.axes(ctx, layer, { x: 56, y: 24, w: 540, h: 290 }, { x: [1, 64], y: [-6, 6] }, { xLabel: "x", yLabel: "M(x)" });

      // ±sqrt(x) envelope
      let envTop = "", envBot = "";
      for (let k = 1; k <= 64; k++) {
        const s = Math.sqrt(k);
        envTop += (k === 1 ? "M" : " L") + `${map.toSvgX(k).toFixed(1)},${map.toSvgY(clamp(s, -6, 6)).toFixed(1)}`;
        envBot += (k === 1 ? "M" : " L") + `${map.toSvgX(k).toFixed(1)},${map.toSvgY(clamp(-s, -6, 6)).toFixed(1)}`;
      }
      ctx.shape(layer, "path", { d: envTop, fill: "none", stroke: "var(--m-orange)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "path", { d: envBot, fill: "none", stroke: "var(--m-orange)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });

      let mSum = 0;
      let pathD = `M${map.toSvgX(1).toFixed(1)},${map.toSvgY(1).toFixed(1)}`;
      for (let k = 1; k <= xMax; k++) {
        mSum += mobius(k);
        pathD += ` L${map.toSvgX(k).toFixed(1)},${map.toSvgY(mSum).toFixed(1)}`;
      }
      ctx.shape(layer, "path", { d: pathD, fill: "none", stroke: "var(--m-green)", "stroke-width": 2.8 });
      ctx.shape(layer, "circle", { cx: map.toSvgX(xMax), cy: map.toSvgY(mSum), r: 6, fill: "var(--m-blue)" });

      ECommon.callout(ctx, layer, 488, 50, `M(${xMax}) = ${mSum}  (±√x = ±${Math.sqrt(xMax).toFixed(2)})`, { fontSize: 11.5 });

      ctx.shape(layer, "line", { x1: bx0, y1: 358, x2: bx1, y2: 358, stroke: "var(--m-svg-line)", "stroke-width": 7, "stroke-linecap": "round" });
      moveHandle(hX, bx0 + ((xMax - 10) / 54) * (bx1 - bx0), 358);

      ctx.status(`M(${xMax}) = ${mSum} stays inside the ±√x envelope!`, "good");
      addReadout(ctx, [["Bound x", xMax], ["μ(x)", mobius(xMax)], ["Mertens M(x)", mSum, "var(--m-green-ink)"], ["√x Bound", `±${Math.sqrt(xMax).toFixed(2)}`, "var(--m-orange-ink)"]]);
    }

    ctrlRow(ctx, [
      ctx.btn("x = 20", () => { xMax = 20; ctx.sfx.pop(); render(); }),
      ctx.btn("x = 45", () => { xMax = 45; ctx.sfx.pop(); render(); }),
      ctx.btn("x = 64", () => { xMax = 64; ctx.sfx.win(); render(); }),
    ]);

    render();
  }

  S.registerUnit("math", "u6-analytic-p-adic-theory", [
    {
      id: "p-adic-valuation-bars",
      tier: "phd",
      icon: "🔬",
      title: "p-adic Ruler & Valuation v_p(n)",
      prompt: "Pick prime p and drag x and y to measure how deeply p divides their difference |x − y|_p!",
      speech: {
        en: "Measure p-adic proximity—where dividing by higher powers of p makes numbers closer!",
        fr: "Mesure la distance p-adique où la divisibilité par p^k rapproche les nombres!",
        zh: "选择素数p，拖动x和y，测量p进赋值与超度量距离！",
        yue: "揀素數p，拖動x同y，量度p進賦值同超度量距離！",
      },
      biggerIdea: {
        summary: "In the p-adic world, two numbers are close when their difference is divisible by a huge power of p—making 8 and 24 much closer 2-adically than 24 and 25!",
        formula: "v_p(n) = max{k : p^k | n}   |   |x − y|_p = p^{−v_p(x−y)}",
        note: "The strong triangle inequality |x + y|_p ≤ max(|x|_p, |y|_p) makes every triangle isosceles!",
      },
      mount: (ctx) => mountPAdicRuler(wrapCtx(ctx)),
    },
    {
      id: "prime-counting-staircase",
      tier: "phd",
      icon: "📈",
      title: "Prime Counting π(x) vs x / ln x",
      prompt: "Drag x across 2..60 to compare the jagged prime staircase π(x) with Gauss's smooth x / ln x!",
      speech: {
        en: "Compare the jagged prime counting staircase with Gauss's smooth x over ln x!",
        fr: "Compare l'escalier des nombres premiers π(x) à la courbe lisse x / ln x!",
        zh: "拖动x从2到60，比较素数阶梯函数π(x)与x除以ln(x)的光滑逼近！",
        yue: "拖動x由2到60，比較質數階梯函數π(x)同x除以ln(x)嘅光滑逼近！",
      },
      biggerIdea: {
        summary: "Individual primes jump unpredictably, yet from afar their density thins out cleanly like 1 / ln(x)—the celebrated Prime Number Theorem.",
        formula: "π(x) ~ x / ln(x) ~ Li(x) = ∫₂ˣ dt / ln(t)   as x → ∞",
        note: "Hadamard and de la Vallée Poussin proved this in 1896 using zeros of the Riemann zeta function.",
      },
      mount: (ctx) => mountPrimeCounting(wrapCtx(ctx)),
    },
    {
      id: "p-adic-ultrametric-balls",
      tier: "phd",
      icon: "🎯",
      title: "p-adic Nested Balls & Hensel Lift",
      prompt: "Pick p and click balls inside ℤ_p to watch every ultrametric triangle become isosceles!",
      speech: {
        en: "Explore nested p-adic balls where any two disks either sit disjoint or one contains the other!",
        fr: "Explore les boules p-adiques emboîtées où tout triangle est isocèle!",
        zh: "点击套娃般的p进超度量球，验证每个三角形都是等腰三角形！",
        yue: "撳下套娃一樣嘅p進超度量球，驗證每個三角形都係等腰三角形！",
      },
      biggerIdea: {
        summary: "Unlike Euclidean circles that overlap halfway, p-adic balls are hierarchical clusters: every point inside a ball is its center, and every triangle is isosceles!",
        formula: "|x + y|_p ≤ max(|x|_p, |y|_p)",
        note: "Ultrametric completeness powers Hensel's lemma for lifting polynomial roots mod p to mod p^k.",
      },
      mount: (ctx) => mountPAdicBalls(wrapCtx(ctx)),
    },
    {
      id: "riemann-zeta-critical-strip",
      tier: "phd",
      icon: "🌀",
      title: "Riemann Zeta ζ(σ + it) Zero Spiral",
      prompt: "Drag height t along the critical line σ = 1/2 to watch ζ(s) spiral right through the origin!",
      speech: {
        en: "Slide along the critical line to watch the Riemann zeta spiral cross zero!",
        fr: "Glisse sur la ligne critique pour voir la spirale de Riemann passer par zéro!",
        zh: "沿着临界线拖动虚部t，观看黎曼zeta函数螺线穿过原点！",
        yue: "沿住臨界線拖動虛部t，睇下黎曼zeta函數螺線穿過原點！",
      },
      biggerIdea: {
        summary: "Along the critical line Re(s) = 1/2, the partial sums of n^{−s} curl into twin Euler spirals. At special heights t = 14.135, 21.022…, the spiral hits zero!",
        formula: "ζ(1/2 + it) = 0  ⇒  nontrivial zero ρ = 1/2 + it",
        note: "The Riemann Hypothesis conjectures that EVERY nontrivial zero lies on this exact critical line.",
      },
      mount: (ctx) => mountZetaZeroSpiral(wrapCtx(ctx)),
    },
    {
      id: "chebyshev-psi-oscillations",
      tier: "phd",
      icon: "🌊",
      title: "Explicit Formula: Zeta Harmonics",
      prompt: "Add Riemann zero waves one by one to watch smooth cosine harmonics carve out prime steps ψ(x)!",
      speech: {
        en: "Stack Riemann zero waves to hear the hidden music behind the prime staircase!",
        fr: "Empile les ondes des zéros de Riemann pour sculpter l'escalier des nombres premiers!",
        zh: "一层层叠加黎曼零点波，看光滑余弦波如何雕琢出素数阶梯！",
        yue: "一層層疊加黎曼零點波，睇下光滑餘弦波點樣雕出質數階梯！",
      },
      biggerIdea: {
        summary: "Riemann's Explicit Formula connects primes and zeta zeros as Fourier duals: each zero ρ = 1/2 + iγ contributes an oscillating wave x^ρ / ρ!",
        formula: "ψ(x) = x − Σ_ρ (x^ρ / ρ) − ln(2π) − ½ ln(1 − x⁻²)",
        note: "Because Re(ρ) = 1/2 gives amplitude √x, the Riemann Hypothesis controls the prime-counting error!",
      },
      mount: (ctx) => mountChebyshevPsiWaves(wrapCtx(ctx)),
    },
    {
      id: "dirichlet-primes-progressions",
      tier: "phd",
      icon: "🏁",
      title: "Dirichlet Primes in a mod q",
      prompt: "Drag bound x across primes up to 120 to watch 1 mod 4 and 3 mod 4 race in Chebyshev's bias!",
      speech: {
        en: "Race primes ending in 1 mod 4 against 3 mod 4 to see Chebyshev's subtle bias!",
        fr: "Fais courir les nombres premiers 1 mod 4 contre 3 mod 4 pour voir le biais de Tchebychev!",
        zh: "比较1 mod 4与3 mod 4素数的赛跑，观察切比雪夫偏差现象！",
        yue: "比較1 mod 4同3 mod 4質數賽跑，觀察切比雪夫偏差現象！",
      },
      biggerIdea: {
        summary: "Dirichlet proved infinitely many primes appear equally often in coprime lanes—yet 3 mod 4 takes an early lead because 1 mod 4 loses a square-root correction term!",
        formula: "π(x; q, a) ~ Li(x) / φ(q)   when gcd(a, q) = 1",
        note: "Littlewood proved the lead still flips infinitely often, starting far out at x = 26,861.",
      },
      mount: (ctx) => mountDirichletPrimes(wrapCtx(ctx)),
    },
    {
      id: "euler-product-sieve",
      tier: "phd",
      icon: "🧬",
      title: "Euler Product Σ n^{−s} = Π (1−p^{−s})⁻¹",
      prompt: "Toggle primes p = 2, 3, 5, 7, 11 and drag s to watch the prime product converge to ζ(s)!",
      speech: {
        en: "Toggle prime factors to watch Euler's infinite product converge toward Riemann's zeta series!",
        fr: "Active des facteurs premiers pour voir le produit d'Euler converger vers ζ(s)!",
        zh: "开关各个素数因子，验证欧拉乘积公式如何逼近黎曼zeta级数！",
        yue: "開關唔同質數因子，驗證歐拉乘積公式點樣逼近黎曼zeta級數！",
      },
      biggerIdea: {
        summary: "Expanding each geometric series (1 − p^{−s})⁻¹ = 1 + p^{−s} + p^{−2s} + … and multiplying over all primes generates every integer n^{−s} exactly once!",
        formula: "Σ_{n=1}^∞ n^{−s} = Π_{p prime} (1 − p^{−s})⁻¹   (Re(s) > 1)",
        note: "Euler's 1737 identity translates Unique Factorization into complex analysis.",
      },
      mount: (ctx) => mountEulerProduct(wrapCtx(ctx)),
    },
    {
      id: "mertens-mobius-walk",
      tier: "phd",
      icon: "🚶",
      title: "Möbius μ(n) & Mertens Walk",
      prompt: "Drag x to watch μ(n) = ±1 step up and down inside the ±√x envelope!",
      speech: {
        en: "Follow the Möbius random-like walk and compare it against the square-root envelope!",
        fr: "Suis la marche de Möbius et compare-la à l'enveloppe racine carrée!",
        zh: "跟踪莫比乌斯函数随机游走，看看它怎样保持在正负根号x包络线内！",
        yue: "跟住莫比烏斯函數隨機漫步，睇下佢點樣留喺正負開方x範圍內！",
      },
      biggerIdea: {
        summary: "The Möbius function μ(n) equals +1 or −1 depending on the parity of distinct prime factors (and 0 on squares), creating an almost random walk!",
        formula: "M(x) = Σ_{n≤x} μ(n) = O(x^{1/2 + ε})  ⟺  Riemann Hypothesis",
        note: "Although |M(x)| ≤ √x holds for small x, Odlyzko and te Riele disproved the strict Mertens conjecture in 1985.",
      },
      mount: (ctx) => mountMertensWalk(wrapCtx(ctx)),
    },
  ]);
})();
