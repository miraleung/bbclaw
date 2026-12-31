/* Unit 6 (MS/PhD): Elliptic Functions, Modular j, Picard, Zeta & Nevanlinna — 8 chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const L = window.ComplexLab;
  const { clamp, fmt, fmtComplex, wrapCtx, setStatus, moveHandle, addReadout, ctrlRow, drawArrow, buildClippedPath, drawPlane } = L;

  // 6.1: Elliptic Functions & Doubly Periodic Tori (Weierstrass ℘)
  function mountEllipticTorus(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Doubly periodic lattice Lambda = Z + tau Z wrapping onto a complex torus", "0 0 640 400");
    ctx.stage.append(svg);

    let tau = [0.25, 1.05];
    let z = [0.45, 0.4];
    const ox = 250, oy = 270, sc = 92;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tauH = ctx.handle(handleLayer, ox + tau[0] * sc, oy - tau[1] * sc, {
      color: "var(--cx-blue)", r: 11, hitR: 24, label: "τ",
      attrs: { "aria-label": "Drag lattice period tau in upper half-plane" },
      onDrag: {
        onMove: (px, py) => {
          tau = [clamp(Math.round(((px - ox) / sc) * 20) / 20, -0.7, 0.9), clamp(Math.round(((oy - py) / sc) * 20) / 20, 0.55, 1.6)];
          ctx.sfx.tone(240 + tau[1] * 80, 0.03);
          render();
        },
      },
    });
    const zH = ctx.handle(handleLayer, ox + z[0] * sc, oy - z[1] * sc, {
      color: "var(--cx-amber)", r: 11, hitR: 25, label: "z", pulse: true,
      attrs: { "aria-label": "Drag point z across fundamental parallelogram copies" },
      onDrag: {
        onMove: (px, py) => {
          z = [clamp(Math.round(((px - ox) / sc) * 20) / 20, -0.8, 2.2), clamp(Math.round(((oy - py) / sc) * 20) / 20, -0.5, 2.0)];
          ctx.sfx.tone(310 + L.cAbs(z) * 40, 0.03);
          render();
        },
      },
    });

    function weierstrassP(pt, t) {
      // Truncated lattice sum 1/z^2 + sum_{(m,n)!=(0,0)} [1/(z - w)^2 - 1/w^2], |m|,|n|<=3
      const safeInv2 = (w) => {
        const d2 = w[0] * w[0] + w[1] * w[1];
        if (d2 < 0.012) return [12, 0];
        return L.cDiv([1, 0], L.cMul(w, w), [0, 0]);
      };
      let sum = safeInv2(pt);
      for (let m = -3; m <= 3; m++) {
        for (let n = -3; n <= 3; n++) {
          if (m === 0 && n === 0) continue;
          const om = [m + n * t[0], n * t[1]];
          sum = L.cAdd(sum, L.cSub(safeInv2(L.cSub(pt, om)), safeInv2(om)));
        }
      }
      return sum;
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 2.5, 2.5);

      const p0 = [ox, oy];
      const p1 = [ox + sc, oy];
      const p2 = [ox + (1 + tau[0]) * sc, oy - tau[1] * sc];
      const p3 = [ox + tau[0] * sc, oy - tau[1] * sc];

      // Adjacent period copies
      for (const m of [-1, 0, 1]) {
        for (const n of [0, 1]) {
          const dx = (m + n * tau[0]) * sc, dy = -n * tau[1] * sc;
          ctx.shape(drawLayer, "polygon", {
            points: [p0, p1, p2, p3].map(([x, y]) => `${clamp(x + dx, 24, 616).toFixed(1)},${clamp(y + dy, 24, 376).toFixed(1)}`).join(" "),
            fill: m === 0 && n === 0 ? "var(--cx-mint-fill)" : "none",
            stroke: m === 0 && n === 0 ? "var(--cx-mint)" : "var(--cx-grid)",
            "stroke-width": m === 0 && n === 0 ? 2.4 : 1.2,
          });
        }
      }

      // Reduce z into fundamental domain [0,1)^2 via basis (1, tau)
      const vFrac = z[1] / Math.max(0.2, tau[1]);
      const uFrac = z[0] - vFrac * tau[0];
      const mod1 = (t) => t - Math.floor(t);
      const u0 = mod1(uFrac), v0 = mod1(vFrac);
      const zMod = [u0 + v0 * tau[0], v0 * tau[1]];

      // Mark equivalent lattice copies
      for (const m of [-1, 0, 1]) {
        for (const n of [0, 1]) {
          const cx = ox + (zMod[0] + m + n * tau[0]) * sc;
          const cy = oy - (zMod[1] + n * tau[1]) * sc;
          if (cx >= 30 && cx <= 610 && cy >= 30 && cy <= 370) {
            ctx.shape(drawLayer, "circle", { cx, cy, r: 5.5, fill: "var(--cx-amber)", opacity: 0.6 });
          }
        }
      }

      const wp = weierstrassP(zMod, tau);
      moveHandle(tauH, p3[0], p3[1], "var(--cx-blue)");
      moveHandle(zH, ox + z[0] * sc, oy - z[1] * sc, "var(--cx-amber)");

      setStatus(ctx, `Torus coords (${fmt(u0, 2)}, ${fmt(v0, 2)}): ℘(z) repeats identically!`, "good");
      addReadout(ctx, [
        ["Period τ", fmtComplex(tau[0], tau[1]), "var(--cx-blue)"],
        ["Torus (u, v) mod Λ", `(${fmt(u0, 2)}, ${fmt(v0, 2)})`, "var(--cx-mint)"],
        ["Weierstrass ℘(z)", fmtComplex(wp[0], wp[1]), "var(--cx-amber)"],
        ["Lattice Periodicity", "℘(z + 1) = ℘(z + τ) = ℘(z)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Square τ = i", () => { tau = [0, 1]; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Hexagonal e^{iπ/3}", () => { tau = [0.5, 0.87]; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Jump z + τ", () => { z = [z[0] + tau[0], z[1] + tau[1]]; ctx.sfx.pop(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 6.2: Modular j-Invariant & SL2(Z) Fundamental Domain
  function mountModularDomain(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Modular group SL2(Z) fundamental domain keyhole in the upper half-plane", "0 0 640 400");
    ctx.stage.append(svg);

    let tau = [0.75, 0.72];
    const ox = 320, oy = 324, sc = 112;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tH = ctx.handle(handleLayer, ox + tau[0] * sc, oy - tau[1] * sc, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "τ", pulse: true,
      attrs: { "aria-label": "Drag modular parameter tau in upper half-plane" },
      onDrag: {
        onMove: (px, py) => {
          tau = [clamp(Math.round(((px - ox) / sc) * 50) / 50, -2.2, 2.2), clamp(Math.round(((oy - py) / sc) * 50) / 50, 0.25, 2.4)];
          ctx.sfx.tone(240 + tau[1] * 100, 0.03);
          render();
        },
      },
    });

    function inFundamental(t) {
      return Math.abs(t[0]) <= 0.505 && (t[0] * t[0] + t[1] * t[1]) >= 0.99;
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 2.6, 2.6, { xLabel: "Re(τ)", yLabel: "Im(τ)" });

      // Keyhole fundamental domain |Re tau| <= 0.5, |tau| >= 1
      const xL = ox - 0.5 * sc, xR = ox + 0.5 * sc, yTop = 34;
      const yArc = oy - Math.sin(Math.PI / 3) * sc;
      ctx.shape(drawLayer, "path", {
        d: `M ${xL} ${yTop} L ${xL} ${yArc.toFixed(1)} A ${sc} ${sc} 0 0 1 ${xR} ${yArc.toFixed(1)} L ${xR} ${yTop} Z`,
        fill: "var(--cx-mint-fill)", stroke: "var(--cx-mint)", "stroke-width": 2.4,
      });

      // Neighboring unit circles
      for (const shift of [-1, 0, 1]) {
        ctx.shape(drawLayer, "path", {
          d: `M ${ox + (shift - 1) * sc} ${oy} A ${sc} ${sc} 0 0 1 ${ox + (shift + 1) * sc} ${oy}`,
          fill: "none", stroke: "var(--cx-grid)", "stroke-width": 1.4, "stroke-dasharray": "4 4",
        });
      }

      // Compute reduced copy inside F
      let red = [...tau];
      for (let step = 0; step < 12; step++) {
        red[0] = red[0] - Math.round(red[0]);
        if (red[0] * red[0] + red[1] * red[1] < 0.999) {
          red = L.cDiv([-1, 0], red, [0, 1]);
        } else break;
      }

      const tx = ox + tau[0] * sc, ty = oy - tau[1] * sc;
      const rx = ox + red[0] * sc, ry = oy - red[1] * sc;
      ctx.shape(drawLayer, "circle", { cx: rx, cy: ry, r: 7, fill: "var(--cx-mint)" });
      drawArrow(ctx, drawLayer, tx, ty, rx, ry, "var(--cx-violet)", 2.2, "5 4");
      moveHandle(tH, tx, ty, "var(--cx-amber)");

      const inside = inFundamental(tau);
      setStatus(ctx, inside ? "Inside SL₂(ℤ) keyhole fundamental domain!" : "Apply T: τ±1 & S: −1/τ to fold into the green keyhole!", inside ? "good" : "");

      // Approx j-invariant magnitude indicator via q = exp(2pi i tau)
      const qMag = Math.exp(-2 * Math.PI * red[1]);
      const jLead = qMag > 1e-6 ? 1 / qMag + 744 : 1e6;
      addReadout(ctx, [
        ["Current τ", fmtComplex(tau[0], tau[1]), "var(--cx-amber)"],
        ["Folded τ* ∈ ℱ", fmtComplex(red[0], red[1]), "var(--cx-mint)"],
        ["|τ*| & |Re τ*|", `${fmt(L.cAbs(red))} & ${fmt(Math.abs(red[0]))}`],
        ["|j(τ)| Scale", jLead > 9999 ? "> 10⁴" : fmt(jLead, 0)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("T: τ + 1", () => { tau = [clamp(tau[0] + 1, -2.2, 2.2), tau[1]]; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("T⁻¹: τ − 1", () => { tau = [clamp(tau[0] - 1, -2.2, 2.2), tau[1]]; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("S: −1 / τ", () => {
        const s = L.cDiv([-1, 0], tau, [0, 1]);
        tau = [clamp(s[0], -2.2, 2.2), clamp(s[1], 0.25, 2.4)];
        ctx.sfx.chime();
        render();
      }, { className: "cx-btn-violet" }),
      ctx.btn("Auto-Fold ℱ", () => {
        for (let step = 0; step < 12; step++) {
          tau[0] = tau[0] - Math.round(tau[0]);
          if (tau[0] * tau[0] + tau[1] * tau[1] < 0.999) tau = L.cDiv([-1, 0], tau, [0, 1]);
          else break;
        }
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    render();
  }

  // 6.3: Picard's Great Theorem near Essential Singularities
  function mountPicardEssential(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Picard's Great Theorem showing infinitely many preimages of w0 inside |z| < eps for exp(1/z)", "0 0 640 400");
    ctx.stage.append(svg);

    let w0 = [1.5, 0.8];
    let eps = 0.65;
    const lx = 164, ly = 200, lsc = 110;
    const rx = 476, ry = 200, rsc = 56;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const wH = ctx.handle(handleLayer, rx + w0[0] * rsc, ry - w0[1] * rsc, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "w₀", pulse: true,
      attrs: { "aria-label": "Drag target value w0 in the w-plane" },
      onDrag: {
        onMove: (px, py) => {
          let x = clamp((px - rx) / rsc, -2.0, 2.0), y = clamp((ry - py) / rsc, -2.4, 2.4);
          if (Math.hypot(x, y) < 0.25) x = 0.25;
          w0 = [Number(x.toFixed(2)), Number(y.toFixed(2))];
          ctx.sfx.tone(250 + Math.hypot(w0[0], w0[1]) * 75, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, `Neighborhood 0 < |z| < ${fmt(eps, 2)}`);
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Target w₀ for e^(1/z) = w₀");

      drawPlane(ctx, drawLayer, lx, ly, lsc, 1.1, 1.3);
      drawPlane(ctx, drawLayer, rx, ry, rsc, 2.2, 2.6, { xLabel: "u", yLabel: "v" });

      ctx.shape(drawLayer, "circle", { cx: lx, cy: ly, r: eps * lsc, fill: "var(--cx-blue-fill)", stroke: "var(--cx-blue)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "circle", { cx: lx, cy: ly, r: 5, fill: "var(--cx-coral)" });

      const lnR = Math.log(Math.max(0.05, L.cAbs(w0)));
      const th = L.cArg(w0);
      let insideCount = 0;
      for (let k = -18; k <= 18; k++) {
        const denom = [lnR, th + 2 * Math.PI * k];
        const zk = L.cDiv([1, 0], denom, [0, 0]);
        const mag = L.cAbs(zk);
        if (mag < eps) insideCount++;
        const zx = lx + zk[0] * lsc, zy = ly - zk[1] * lsc;
        if (zx >= 32 && zx <= 296 && zy >= 44 && zy <= 356) {
          ctx.shape(drawLayer, "circle", { cx: zx, cy: zy, r: mag < eps ? 4.5 : 3, fill: mag < eps ? "var(--cx-mint)" : "var(--cx-muted)" });
        }
      }

      // Omitted value 0 in w-plane
      ctx.shape(drawLayer, "circle", { cx: rx, cy: ry, r: 6, fill: "var(--cx-panel)", stroke: "var(--cx-coral)", "stroke-width": 2.4 });
      moveHandle(wH, rx + w0[0] * rsc, ry - w0[1] * rsc, "var(--cx-amber)");

      setStatus(ctx, `∞ solutions crowd inside |z|<${fmt(eps, 2)} (${insideCount} shown for |k|≤18)!`, "good");
      addReadout(ctx, [
        ["Target w₀ ≠ 0", fmtComplex(w0[0], w0[1]), "var(--cx-amber)"],
        ["Disk Radius ε", fmt(eps, 2), "var(--cx-blue)"],
        ["Hits in Disk", `${insideCount} (|k|≤18) → ∞`, "var(--cx-mint)"],
        ["Omitted Value", "Only w = 0 (at most 1!)"],
      ]);
    }

    ctrlRow(ctx, [ctx.chipGroup([["0.9", "ε = 0.9"], ["0.5", "ε = 0.5"], ["0.2", "ε = 0.2"], ["0.1", "ε = 0.1"]], String(eps), (v) => { eps = Number(v); render(); })]);
    ctrlRow(ctx, [
      ctx.btn("Target w₀ = −1", () => { w0 = [-1, 0]; ctx.sfx.chime(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn("Target w₀ = 2i", () => { w0 = [0, 2]; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
    ]);

    render();
  }

  // 6.4: Riemann Zeta Critical Strip (Borwein accelerated eta)
  function mountRiemannZeta(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Riemann zeta function spiral along critical line Re(s) = 1/2", "0 0 640 400");
    ctx.stage.append(svg);

    let sigma = 0.5;
    let t = 14.13;
    const ox = 320, oy = 200, sc = 56;
    const trkX1 = 80, trkX2 = 560, trkY = 358, tMin = 2, tMax = 28;

    // Precompute Borwein n=16 weights
    const N = 16;
    const fact = [1];
    for (let i = 1; i <= 2 * N; i++) fact[i] = fact[i - 1] * i;
    const d = [];
    let running = 0;
    for (let k = 0; k <= N; k++) {
      const term = (N * fact[N + k - 1] * Math.pow(4, k)) / (fact[N - k] * fact[2 * k] * (k === 0 ? 1 : 1));
      // Use direct exact binomial identity for d_k
      void term;
    }
    // Exact Borwein d_k recurrence:
    const cArr = [];
    for (let i = 0; i <= N; i++) {
      const num = N * (i === 0 ? 1 : fact[N + i - 1]) * Math.pow(4, i);
      const den = fact[N - i] * fact[2 * i];
      cArr.push(i === 0 ? 0.5 : num / den);
    }
    // Wait: standard Borwein sum: d_k = n * sum_{i=0}^k (n+i-1)! 4^i / ((n-i)! (2i)!)
    // For i=0, (n-1)! / (n! * 1) = 1/n, so i=0 term is 1!
    for (let k = 0; k <= N; k++) {
      let sAcc = 0;
      for (let i = 0; i <= k; i++) {
        const term = i === 0 ? 1 : (N * fact[N + i - 1] * Math.pow(4, i)) / (fact[N - i] * fact[2 * i]);
        sAcc += term;
      }
      d[k] = sAcc;
    }

    function cPowRealBase(base, sig, tt) {
      const lb = Math.log(base);
      const mag = Math.exp(-sig * lb);
      return [mag * Math.cos(-tt * lb), mag * Math.sin(-tt * lb)];
    }

    function zeta(sig, tt) {
      let eta = [0, 0];
      for (let k = 0; k < N; k++) {
        const w = ((k % 2 === 0 ? 1 : -1) * (d[k] - d[N])) / d[N];
        const term = cPowRealBase(k + 1, sig, tt);
        eta[0] += w * term[0];
        eta[1] += w * term[1];
      }
      eta[0] = -eta[0];
      eta[1] = -eta[1];
      const twoPow = cPowRealBase(2, sig - 1, tt);
      const denom = [1 - twoPow[0], -twoPow[1]];
      return L.cDiv(eta, denom, [0, 0]);
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tH = ctx.handle(handleLayer, trkX1, trkY, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "t", pulse: true,
      attrs: { "aria-label": "Scrub imaginary height t along the critical strip" },
      onDrag: {
        onMove: (px) => {
          const frac = clamp((px - trkX1) / (trkX2 - trkX1), 0, 1);
          t = Number((tMin + frac * (tMax - tMin)).toFixed(2));
          ctx.sfx.tone(240 + frac * 180, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy - 18, sc, 4.8, 2.5, { xLabel: "Re(ζ)", yLabel: "Im(ζ)" });
      const pOy = oy - 18;

      const pts = [];
      for (let i = 0; i <= 180; i++) {
        const tt = tMin + ((t - tMin) * i) / 180;
        const z = zeta(sigma, tt);
        pts.push([ox + z[0] * sc, pOy - z[1] * sc]);
      }
      const dPath = buildClippedPath(pts, 28, 28, 612, 326);
      if (dPath) ctx.shape(drawLayer, "path", { d: dPath, fill: "none", stroke: "var(--cx-blue)", "stroke-width": 2.4 });

      const curZ = zeta(sigma, t);
      const zx = clamp(ox + curZ[0] * sc, 28, 612), zy = clamp(pOy - curZ[1] * sc, 28, 326);
      ctx.shape(drawLayer, "circle", { cx: ox, cy: pOy, r: 7, fill: "none", stroke: "var(--cx-coral)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "circle", { cx: zx, cy: zy, r: 6.5, fill: "var(--cx-amber)" });

      // Scrub track
      ctx.shape(drawLayer, "line", { x1: trkX1, y1: trkY, x2: trkX2, y2: trkY, stroke: "var(--cx-grid)", "stroke-width": 7, "stroke-linecap": "round" });
      const tx = trkX1 + ((t - tMin) / (tMax - tMin)) * (trkX2 - trkX1);
      moveHandle(tH, tx, trkY, "var(--cx-amber)");

      const mag = L.cAbs(curZ);
      const nearZero = mag < 0.08;
      setStatus(ctx, nearZero ? `Zero hit! ζ(${fmt(sigma, 2)}+${fmt(t, 2)}i) ≈ 0!` : `ζ(${fmt(sigma, 2)} + ${fmt(t, 2)}i) = ${fmtComplex(curZ[0], curZ[1])}`, nearZero ? "good" : "");

      addReadout(ctx, [
        ["Input s = σ + it", fmtComplex(sigma, t, 2), "var(--cx-amber)"],
        ["ζ(s)", fmtComplex(curZ[0], curZ[1], 3), nearZero ? "var(--cx-mint)" : "var(--cx-blue)"],
        ["|ζ(s)|", fmt(mag, 4), nearZero ? "var(--cx-mint)" : "var(--cx-ink)"],
        ["Critical Line", sigma === 0.5 ? "σ = 0.50 (RH)" : `σ = ${fmt(sigma, 2)} (Off-line)`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Zero γ₁ = 14.13", () => { sigma = 0.5; t = 14.13; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Zero γ₂ = 21.02", () => { sigma = 0.5; t = 21.02; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Zero γ₃ = 25.01", () => { sigma = 0.5; t = 25.01; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn(sigma === 0.5 ? "Shift σ = 0.75" : "Back σ = 0.50", (ev) => {
        sigma = sigma === 0.5 ? 0.75 : 0.5;
        ev.currentTarget.textContent = sigma === 0.5 ? "Shift σ = 0.75" : "Back σ = 0.50";
        ctx.sfx.whoosh();
        render();
      }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  // 6.5: Hardy Spaces & Poisson Kernel
  function mountPoissonKernel(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Poisson kernel P_r(theta - phi) concentrating as interior z approaches unit circle", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 0.55;
    let deg = 45;
    const lx = 164, ly = 200, sc = 104;
    const rx = 340, ry = 54, rw = 272, rh = 286;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zH = ctx.handle(handleLayer, lx, ly, {
      color: "var(--cx-amber)", r: 11, hitR: 25, label: "z", pulse: true,
      attrs: { "aria-label": "Drag z = r exp(i theta) inside the unit disk" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - lx) / sc, dy = (ly - py) / sc;
          r = clamp(Math.round(Math.hypot(dx, dy) * 20) / 20, 0.0, 0.88);
          deg = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360);
          ctx.sfx.tone(240 + r * 200, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 324, y: 36, width: 296, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Unit Disk z = r∠θ");
      ctx.shape(drawLayer, "text", { x: 472, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Poisson Kernel P_r(θ − φ)");

      drawPlane(ctx, drawLayer, lx, ly, sc, 1.2, 1.3, { unitCircle: true });
      const th = (deg * Math.PI) / 180;
      const zx = lx + r * Math.cos(th) * sc, zy = ly - r * Math.sin(th) * sc;
      drawArrow(ctx, drawLayer, lx, ly, zx, zy, "var(--cx-amber)", 4);
      moveHandle(zH, zx, zy, "var(--cx-amber)");

      // Plot P_r(phi) on [0, 360]
      const peakVal = (1 + r) / Math.max(0.05, 1 - r);
      const scaleY = rh / Math.max(4, peakVal * 1.12);
      const baseY = ry + rh;
      const pts = [];
      for (let i = 0; i <= 120; i++) {
        const phi = (2 * Math.PI * i) / 120;
        const p = (1 - r * r) / Math.max(0.02, 1 - 2 * r * Math.cos(th - phi) + r * r);
        const px = rx + (rw * i) / 120;
        const py = clamp(baseY - p * scaleY, ry + 8, baseY);
        pts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polyline", { points: pts.join(" "), fill: "none", stroke: "var(--cx-blue)", "stroke-width": 2.8 });
      ctx.shape(drawLayer, "line", { x1: rx, y1: baseY, x2: rx + rw, y2: baseY, stroke: "var(--cx-axis)", "stroke-width": 1.6 });

      setStatus(ctx, `As r=${fmt(r)} → 1, Poisson kernel concentrates at φ = ${deg}°!`, r > 0.75 ? "good" : "");
      addReadout(ctx, [
        ["Interior z", `${fmt(r, 2)} ∠ ${deg}°`, "var(--cx-amber)"],
        ["Peak P_r(0)", fmt(peakVal, 2), "var(--cx-blue)"],
        ["Trough P_r(π)", fmt((1 - r) / (1 + r), 2)],
        ["Mean ∫P_r dφ/2π", "1.000 (exact)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Center r=0 (Flat)", () => { r = 0; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Mid r=0.55", () => { r = 0.55; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Spike r=0.85", () => { r = 0.85; ctx.sfx.win(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 6.6: Mittag-Leffler Pole Expansions
  function mountMittagLeffler(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Mittag-Leffler partial fraction series converging to pi cot(pi x)", "0 0 640 400");
    ctx.stage.append(svg);

    let N = 4;
    let xProbe = 0.35;
    const ox = 320, oy = 200, scX = 110, scY = 26;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const xH = ctx.handle(handleLayer, ox + xProbe * scX, oy, {
      color: "var(--cx-amber)", r: 11, hitR: 25, label: "x", pulse: true,
      attrs: { "aria-label": "Drag probe x along real line to compare pi cot(pi x) with pole sum" },
      onDrag: {
        onMove: (px) => {
          let nx = clamp(Math.round(((px - ox) / scX) * 20) / 20, -2.3, 2.3);
          if (Math.abs(nx - Math.round(nx)) < 0.08) nx += 0.12;
          xProbe = Number(nx.toFixed(2));
          ctx.sfx.tone(240 + Math.abs(xProbe) * 80, 0.03);
          render();
        },
      },
    });

    function evalML(x, terms) {
      if (Math.abs(x) < 1e-4) return NaN;
      let sum = 1 / x;
      for (let n = 1; n <= terms; n++) {
        const d = x * x - n * n;
        if (Math.abs(d) < 1e-4) return NaN;
        sum += (2 * x) / d;
      }
      return sum;
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, scX, 2.5, 1.5, { xLabel: "x", yLabel: "y" });

      const exactPts = [], mlPts = [];
      for (let i = 0; i <= 240; i++) {
        const xv = -2.4 + (4.8 * i) / 240;
        const sx = ox + xv * scX;
        const sn = Math.sin(Math.PI * xv);
        const ex = Math.abs(sn) < 0.06 ? NaN : (Math.PI * Math.cos(Math.PI * xv)) / sn;
        const ml = evalML(xv, N);
        exactPts.push(Number.isFinite(ex) && Math.abs(ex) < 6.5 ? [sx, oy - ex * scY] : null);
        mlPts.push(Number.isFinite(ml) && Math.abs(ml) < 6.5 ? [sx, oy - ml * scY] : null);
      }

      const dEx = buildClippedPath(exactPts, 28, 28, 612, 372, 90);
      const dMl = buildClippedPath(mlPts, 28, 28, 612, 372, 90);
      if (dEx) ctx.shape(drawLayer, "path", { d: dEx, fill: "none", stroke: "var(--cx-blue)", "stroke-width": 3, opacity: 0.7 });
      if (dMl) ctx.shape(drawLayer, "path", { d: dMl, fill: "none", stroke: "var(--cx-amber)", "stroke-width": 2.4, "stroke-dasharray": "5 4" });

      const exVal = (Math.PI * Math.cos(Math.PI * xProbe)) / Math.sin(Math.PI * xProbe);
      const mlVal = evalML(xProbe, N);
      const err = Math.abs(exVal - mlVal);
      moveHandle(xH, ox + xProbe * scX, clamp(oy - clamp(exVal, -5.5, 5.5) * scY, 34, 366), "var(--cx-amber)");

      setStatus(ctx, `N=${N} pole pairs match π cot(πx) within ${fmt(err, 3)} at x=${fmt(xProbe, 2)}!`, err < 0.15 ? "good" : "");
      addReadout(ctx, [
        ["Probe x", fmt(xProbe, 2), "var(--cx-amber)"],
        ["Exact π cot(πx)", fmt(exVal, 3), "var(--cx-blue)"],
        [`Series Sum (N=${N})`, fmt(mlVal, 3), "var(--cx-amber)"],
        ["Error |Δ|", fmt(err, 4)],
      ]);
    }

    ctrlRow(ctx, [ctx.chipGroup([1, 2, 4, 8, 12].map((k) => [String(k), `N=${k}`]), String(N), (v) => { N = Number(v); render(); })]);

    render();
  }

  // 6.7: Complex Projective Line CP^1
  function mountProjectiveCP1(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Complex projective line CP^1 charts U0 and U1 glued by w = 1/z", "0 0 640 400");
    ctx.stage.append(svg);

    let z = [1.5, 0.8];
    const lx = 164, ly = 200, rx = 476, ry = 200, sc = 52;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zH = ctx.handle(handleLayer, lx + z[0] * sc, ly - z[1] * sc, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "z", pulse: true,
      attrs: { "aria-label": "Drag point [1 : z] in chart U0" },
      onDrag: {
        onMove: (px, py) => {
          z = [clamp(Math.round(((px - lx) / sc) * 20) / 20, -2.2, 2.2), clamp(Math.round(((ly - py) / sc) * 20) / 20, -2.2, 2.2)];
          ctx.sfx.tone(240 + L.cAbs(z) * 70, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Chart U₀: [1 : z] (z = 0 at center)");
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Chart U₁: [w : 1], w = 1/z (∞ at center)");

      drawPlane(ctx, drawLayer, lx, ly, sc, 2.3, 2.6, { unitCircle: true });
      drawPlane(ctx, drawLayer, rx, ry, sc, 2.3, 2.6, { unitCircle: true, xLabel: "Re(w)", yLabel: "Im(w)" });

      const isZero = L.cAbs(z) < 0.08;
      const w = isZero ? null : L.cDiv([1, 0], z, [0, 0]);
      drawArrow(ctx, drawLayer, lx, ly, lx + z[0] * sc, ly - z[1] * sc, "var(--cx-amber)", 4);
      if (w) {
        const wx = clamp(rx + w[0] * sc, 344, 608), wy = clamp(ry - w[1] * sc, 44, 356);
        drawArrow(ctx, drawLayer, rx, ry, wx, wy, "var(--cx-mint)", 4);
        ctx.shape(drawLayer, "circle", { cx: wx, cy: wy, r: 7, fill: "var(--cx-mint)" });
      }
      moveHandle(zH, lx + z[0] * sc, ly - z[1] * sc, "var(--cx-amber)");

      setStatus(ctx, isZero ? "z = 0 in U₀ lies outside U₁ (w = ∞)!" : `Glued! [1 : z] = [w : 1] with w = 1/z = ${fmtComplex(w[0], w[1])}!`, "good");
      addReadout(ctx, [
        ["Chart U₀ (z)", fmtComplex(z[0], z[1]), "var(--cx-amber)"],
        ["Chart U₁ (w=1/z)", w ? fmtComplex(w[0], w[1]) : "∞ (Pole in U₁)", "var(--cx-mint)"],
        ["Homogeneous", isZero ? "[1 : 0]" : `[1 : ${fmtComplex(z[0], z[1], 1)}]`],
        ["Overlap U₀ ∩ U₁", isZero ? "Only in U₀" : "Valid in both charts ✓"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("[1 : 0] (0 in U₀)", () => { z = [0, 0]; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("[1 : 1] (Equator)", () => { z = [1, 0]; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("[1 : 2+i] (Near ∞)", () => { z = [2, 1]; ctx.sfx.chime(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 6.8: Nevanlinna Value Distribution
  function mountNevanlinnaDistribution(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Nevanlinna first main theorem balancing counting N(r,a) and proximity m(r,a) for polynomial z^3 - a", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 1.4;
    let deg = 3;
    let a = 0.8;
    const ox = 200, oy = 200, sc = 56;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rH = ctx.handle(handleLayer, ox + r * sc, oy, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "r", pulse: true,
      attrs: { "aria-label": "Drag disk radius r to count a-points of f(z) = z^d" },
      onDrag: {
        onMove: (px) => {
          r = clamp(Math.round(((px - ox) / sc) * 20) / 20, 0.35, 2.3);
          ctx.sfx.tone(240 + r * 95, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 2.7, 2.8);

      // Circle |z| = r
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: r * sc, fill: "var(--cx-blue-fill)", stroke: "var(--cx-amber)", "stroke-width": 2.6 });

      // Roots of z^deg = a sit on radius a^(1/deg)
      const radA = Math.pow(a, 1 / deg);
      let hits = 0;
      for (let k = 0; k < deg; k++) {
        const ang = (2 * Math.PI * k) / deg;
        const rx = ox + radA * Math.cos(ang) * sc, ry = oy - radA * Math.sin(ang) * sc;
        const inside = radA < r;
        if (inside) hits++;
        ctx.shape(drawLayer, "circle", { cx: rx, cy: ry, r: 7, fill: inside ? "var(--cx-mint)" : "var(--cx-coral)" });
      }

      // Nevanlinna quantities for f(z) = z^deg: T(r) = deg * max(0, ln r), N(r,a) = deg * max(0, ln(r / radA)), m(r,a) = T - N >= 0
      const Tr = deg * Math.max(0, Math.log(r));
      const Nr = deg * Math.max(0, Math.log(r / radA));
      const mr = Math.max(0, Tr - Nr);

      // Right bar chart for N(r,a) + m(r,a) ≈ T(r,f)
      ctx.shape(drawLayer, "rect", { x: 386, y: 48, width: 220, height: 304, rx: 14, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 496, y: 74, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-ink)" }, "Nevanlinna Balance");

      const barMax = Math.max(3, deg * Math.log(2.3) + 0.5);
      const bars = [
        ["N(r,a)", Nr, "var(--cx-mint)", 420],
        ["m(r,a)", mr, "var(--cx-coral)", 486],
        ["T(r,f)", Tr, "var(--cx-blue)", 552],
      ];
      for (const [lbl, val, col, bx] of bars) {
        const bh = clamp((val / barMax) * 200, 4, 200);
        ctx.shape(drawLayer, "rect", { x: bx - 18, y: 310 - bh, width: 36, height: bh, rx: 6, fill: col });
        ctx.shape(drawLayer, "text", { x: bx, y: 332, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cx-ink)" }, lbl);
        ctx.shape(drawLayer, "text", { x: bx, y: 302 - bh, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: col }, fmt(val, 2));
      }

      moveHandle(rH, ox + r * sc, oy, "var(--cx-amber)");

      setStatus(ctx, `m(r,a)+N(r,a) = ${fmt(mr + Nr, 2)} balances T(r,f) = ${fmt(Tr, 2)}!`, "good");
      addReadout(ctx, [
        ["f(z) = z^d", `d = ${deg}, target a = ${fmt(a, 1)}`],
        ["Roots Inside |z|<r", `${hits} / ${deg}`, "var(--cx-mint)"],
        ["Counting N(r,a)", fmt(Nr, 3), "var(--cx-mint)"],
        ["Proximity m(r,a)", fmt(mr, 3), "var(--cx-coral)"],
      ]);
    }

    ctrlRow(ctx, [ctx.chipGroup([2, 3, 4, 5].map((d) => [String(d), `z^${d}`]), String(deg), (v) => { deg = Number(v); render(); })]);
    ctrlRow(ctx, [
      ctx.btn("Target a = 0.3", () => { a = 0.3; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Target a = 1.6", () => { a = 1.6; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Expand r = 2.0", () => { r = 2.0; ctx.sfx.win(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  S.registerUnit("complex_numbers", "u6-advanced-analytic-theory", [
    {
      id: "elliptic-weierstrass-torus",
      tier: "ms",
      icon: "🍩",
      title: "Elliptic Functions on a Torus",
      prompt: "Drag lattice period τ and probe z to see doubly periodic ℘(z; τ) wrap onto a torus!",
      speech: {
        en: "Drag lattice vector tau and point z! Doubly periodic elliptic functions repeat identically across every parallelogram tile, wrapping onto a donut!",
        fr: "Déplace tau et z ! Les fonctions elliptiques doublement périodiques se répètent sur chaque pavé du réseau, s’enroulant sur un tore !",
        zh: "拖动晶格周期 τ 和点 z！双周期椭圆函数在每个平行四边形格子上完全重复，相当于包裹在一个甜甜圈环面上！",
        yue: "拖動晶格週期 τ 同點 z！雙週期橢圓函數喺每個平行四邊形格仔完全重複，就好似包喺冬甩環面上面！",
      },
      biggerIdea: {
        summary: "Sin(z) repeats in one direction along a cylinder. Weierstrass's ℘-function repeats in two independent directions 1 and τ, gluing opposite sides of the parallelogram into a flat complex torus ℂ / Λ!",
        formula: "℘(z + m + nτ) = ℘(z),   (℘′)² = 4℘³ − g₂℘ − g₃",
        note: "This bridges complex analysis directly to elliptic curves and modular forms.",
      },
      mount: mountEllipticTorus,
    },
    {
      id: "modular-j-invariant-sl2z",
      tier: "ms",
      icon: "🏛️",
      title: "Modular j & SL₂(ℤ) Domain",
      prompt: "Drag τ in the upper half-plane and apply T: τ+1 and S: −1/τ to fold into the keyhole!",
      speech: {
        en: "Drag tau anywhere in the upper half-plane, then fold it with shift T and inversion S back inside the famous modular keyhole!",
        fr: "Déplace tau dans le demi-plan supérieur et replie-le par T et S dans le domaine fondamental du groupe modulaire !",
        zh: "在上半平面拖动 τ，用平移 T 和反演 S 把它折叠回模群的经典钥匙孔基本域中！",
        yue: "喺上半平面拖動 τ，用平移 T 同反演 S 將佢摺返入模群嘅鑰匙孔基本域入面！",
      },
      biggerIdea: {
        summary: "Two different lattice shapes τ and (aτ+b)/(cτ+d) define the exact same torus whenever the integer matrix has determinant 1. Shifting by T(τ)=τ+1 and inverting with S(τ)=−1/τ folds the entire upper half-plane into one keyhole!",
        formula: "SL₂(ℤ) = ⟨S, T⟩,   T(τ) = τ + 1,   S(τ) = −1/τ",
        note: "Klein's j-invariant j(τ) takes every complex value once on this fundamental domain.",
      },
      mount: mountModularDomain,
    },
    {
      id: "picard-essential-singularity",
      tier: "phd",
      icon: "🎇",
      title: "Picard's Great Theorem",
      prompt: "Zoom around z = 0 for e^(1/z) and drag target w₀—solutions crowd every neighborhood!",
      speech: {
        en: "Shrink the neighborhood radius around zero! Near an essential singularity, e to the one over z hits every target except zero infinitely many times!",
        fr: "Réduis le rayon autour de zéro ! Près d’une singularité essentielle, exp(1/z) atteint chaque valeur sauf zéro une infinité de fois !",
        zh: "不断缩小原点周围的圆盘！在本性奇点附近，e 的 z 分之一次方会无限次取遍除零以外的所有复数值！",
        yue: "縮細原點周圍嘅圓盤！喺本性奇點附近，e 嘅 z 分之一次方會無限次攞晒除零以外嘅所有值！",
      },
      biggerIdea: {
        summary: "Near a pole, a function explodes cleanly to ∞. Near an essential singularity like z = 0 for e^{1/z}, Picard's Great Theorem shows wild chaos: inside ANY tiny punctured disk, the function takes every complex value (with at most one exception) infinitely often!",
        formula: "e^{1/z} = w₀  ⟹  z_k = 1 / (ln|w₀| + i(Arg(w₀) + 2πk))",
        note: "As |k| → ∞, z_k → 0 so solutions pile into every radius ε > 0.",
      },
      mount: mountPicardEssential,
    },
    {
      id: "riemann-zeta-critical-strip",
      tier: "phd",
      icon: "📉",
      title: "Riemann Zeta Critical Strip",
      prompt: "Scrub t along s = 1/2 + it and watch ζ(s) pass straight through 0 at non-trivial zeros!",
      speech: {
        en: "Scrub t along the critical line one half plus i t! Watch the zeta spiral loop cleanly through zero at the first Riemann zeros!",
        fr: "Fais varier t sur la droite critique 1/2 + it ! Observe la spirale zêta traverser exactement zéro aux premiers zéros non triviaux !",
        zh: "沿着临界线二分之一加 it 滑动 t！观察黎曼 zeta 曲线精确穿过原点处的非平凡零点！",
        yue: "沿住臨界線二分一加 it 滑動 t！睇住黎曼 zeta 曲線準確穿過原點嘅非平凡零點！",
      },
      biggerIdea: {
        summary: "Analytic continuation extends Euler's prime product ζ(s) = Σ n^{−s} across the complex plane. On the critical line Re(s) = 1/2, the spiraling curve passes dead-center through the origin at t ≈ 14.13, 21.02, 25.01, …!",
        formula: "ζ(s) = η(s)/(1 − 2^{1−s}),   ξ(s) = ξ(1 − s)",
        note: "The Riemann Hypothesis conjectures that every non-trivial zero has Re(s) = 1/2.",
      },
      mount: mountRiemannZeta,
    },
    {
      id: "hardy-spaces-poisson-kernel",
      tier: "ms",
      icon: "🌊",
      title: "Hardy Spaces & Poisson Kernel",
      prompt: "Drag interior point z = re^{iθ} toward the rim to watch the Poisson kernel peak sharply!",
      speech: {
        en: "Drag z closer to the unit circle boundary! The Poisson kernel narrows into a sharp spike centered right at angle theta!",
        fr: "Approche z du bord du cercle unité ! Le noyau de Poisson se concentre en un pic aigu à l’angle thêta !",
        zh: "把 z 拖近单位圆边界！泊松核函数会在角度西塔处迅速聚集成一个尖锐的脉冲峰！",
        yue: "將 z 拖近單位圓邊界！泊松核會喺角度 theta 嗰度急速收窄成一個尖峰！",
      },
      biggerIdea: {
        summary: "In Hardy space H^p(𝔻), every boundary function on the circle reconstructs the interior harmonic/analytic values by averaging against the Poisson kernel P_r(θ − φ). Near the rim r → 1⁻, P_r becomes an approximate identity!",
        formula: "u(re^{iθ}) = (1/2π) ∫_0^{2π} P_r(θ − φ) f(e^{iφ}) dφ",
        note: "Notice P_r(φ) > 0 everywhere and integrates to 1 for every r < 1.",
      },
      mount: mountPoissonKernel,
    },
    {
      id: "mittag-leffler-pole-series",
      tier: "phd",
      icon: "🎹",
      title: "Mittag-Leffler Pole Expansions",
      prompt: "Add integer poles ±1, ±2, … to watch the partial-fraction series converge to π cot(πz)!",
      speech: {
        en: "Add more integer pole pairs! Adding one over z minus n terms builds the entire meromorphic tangent and cotangent curves!",
        fr: "Ajoute des paires de pôles entiers ! Les fractions partielles reconstruisent exactement pi cot(pi x) !",
        zh: "增加整数极点对数！米塔-莱夫勒部分分式展开直接用简单极点拼出了整个余切函数！",
        yue: "加多幾對整數極點！米塔-萊夫勒部分分式展開直接用極點砌出成條餘切曲線！",
      },
      biggerIdea: {
        summary: "Just as polynomials factor by their zeros, meromorphic functions can be assembled from their poles! Pairing +n and −n guarantees convergence and yields Euler's famous cotangent identity—and even ζ(2) = π²/6!",
        formula: "π cot(πz) = 1/z + Σ_{n=1}^∞ 2z / (z² − n²)",
        note: "Expanding around z = 0 compares Taylor coefficients directly to Basel's sum Σ 1/n² = π²/6.",
      },
      mount: mountMittagLeffler,
    },
    {
      id: "complex-projective-cp1",
      tier: "phd",
      icon: "🌐",
      title: "Complex Projective Line ℂℙ¹",
      prompt: "Drag point z between Chart U₀ and Chart U₁ (w = 1/z) to glue infinity seamlessly!",
      speech: {
        en: "Drag z across chart U zero and watch w equals one over z glide smoothly in chart U one, where infinity sits right at the center!",
        fr: "Déplace z dans la carte U₀ et observe w = 1/z dans la carte U₁ où l’infini se trouve gentiment au centre !",
        zh: "在坐标卡 U₀ 中拖动 z，看看另一个坐标卡 U₁ 中的倒数点 w = 1/z 如何把无穷远点平滑粘合成原点！",
        yue: "喺坐標卡 U₀ 拖動 z，睇下 U₁ 嘅倒數點 w = 1/z 點樣將無窮遠平滑咁黐返入中心！",
      },
      biggerIdea: {
        summary: "The complex projective line ℂℙ¹ consists of complex lines through the origin in ℂ². Cover it with two overlapping copies of ℂ glued by the holomorphic transition map w = 1/z—turning ∞ into an ordinary smooth point!",
        formula: "[z₀ : z₁] = [1 : z] (z₀≠0)  =  [w : 1] (z₁≠0),   w = 1/z",
        note: "ℂℙ¹ is biholomorphic to the Riemann sphere S² and is the simplest compact Riemann surface.",
      },
      mount: mountProjectiveCP1,
    },
    {
      id: "nevanlinna-value-distribution",
      tier: "phd",
      icon: "🎯",
      title: "Nevanlinna Value Distribution",
      prompt: "Drag radius r and target a to balance proximity m(r,a) and zero-counting N(r,a)!",
      speech: {
        en: "Drag radius r! Whenever roots sit outside the circle, proximity m stays high; once r swallows the roots, counting N takes over!",
        fr: "Fais varier le rayon r ! La somme de la proximité m(r, a) et du comptage N(r, a) reste égale à la caractéristique T(r, f) !",
        zh: "拖动半径 r！奈望林纳第一基本定理表明，接近函数 m 与计数函数 N 之和始终与特征函数 T 保持平衡！",
        yue: "拖動半徑 r！奈望林納第一基本定理話我哋知，接近函數 m 同計數函數 N 加埋同特徵函數 T 保持平衡！",
      },
      biggerIdea: {
        summary: "Nevanlinna's First Main Theorem generalizes the Fundamental Theorem of Algebra to entire and meromorphic functions: if f rarely hits target a inside disk |z| ≤ r (small N), it must hover close to a on the boundary (large m)!",
        formula: "m(r, a) + N(r, a) = T(r, f) + O(1)",
        note: "Nevanlinna's Second Main Theorem implies Picard's theorem as an immediate corollary.",
      },
      mount: mountNevanlinnaDistribution,
    },
  ]);
})();
