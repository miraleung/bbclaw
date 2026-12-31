/* Unit 7 (PhD): Teichmüller, Riemann Surfaces, Sheaves, Hodge, Bergman & Kleinian — 8 chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const L = window.ComplexLab;
  const { clamp, fmt, fmtComplex, wrapCtx, setStatus, makeClickable, moveHandle, addReadout, ctrlRow, drawArrow, drawPlane } = L;

  // 7.1: Teichmüller Quasiconformal Ellipses
  function mountTeichmullerQC(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Beltrami coefficient mu inside unit disk stretching circles into quasiconformal ellipses", "0 0 640 400");
    ctx.stage.append(svg);

    let mu = [0.42, 0.24];
    const lx = 164, ly = 200, lsc = 104;
    const rx = 476, ry = 200, rsc = 62;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const muH = ctx.handle(handleLayer, lx + mu[0] * lsc, ly - mu[1] * lsc, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "μ", pulse: true,
      attrs: { "aria-label": "Drag Beltrami coefficient mu inside unit disk" },
      onDrag: {
        onMove: (px, py) => {
          let x = (px - lx) / lsc, y = (ly - py) / lsc;
          const r = Math.hypot(x, y);
          if (r > 0.85) { x = (x / r) * 0.85; y = (y / r) * 0.85; }
          mu = [Number(x.toFixed(2)), Number(y.toFixed(2))];
          ctx.sfx.tone(240 + Math.hypot(x, y) * 180, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Beltrami Disk |μ| < 1");
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Mapped K-QC Ellipse: dz + μ dz̄");

      drawPlane(ctx, drawLayer, lx, ly, lsc, 1.2, 1.3, { unitCircle: true });
      drawPlane(ctx, drawLayer, rx, ry, rsc, 2.0, 2.3, { unitCircle: true, xLabel: "u", yLabel: "v" });

      // Map unit circle z -> z + mu * conj(z)
      const ellPts = [];
      for (let i = 0; i <= 72; i++) {
        const th = (2 * Math.PI * i) / 72;
        const z = [Math.cos(th), Math.sin(th)];
        const w = L.cAdd(z, L.cMul(mu, L.cConj(z)));
        ellPts.push(`${(rx + w[0] * rsc).toFixed(1)},${(ry - w[1] * rsc).toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polygon", { points: ellPts.join(" "), fill: "var(--cx-violet-fill)", stroke: "var(--cx-violet)", "stroke-width": 2.8 });
      drawArrow(ctx, drawLayer, lx, ly, lx + mu[0] * lsc, ly - mu[1] * lsc, "var(--cx-amber)", 4);
      moveHandle(muH, lx + mu[0] * lsc, ly - mu[1] * lsc, "var(--cx-amber)");

      const m = L.cAbs(mu);
      const K = (1 + m) / Math.max(0.05, 1 - m);
      const tiltDeg = Math.round(((L.cArg(mu) * 0.5 * 180) / Math.PI + 360) % 180);

      setStatus(ctx, m < 0.04 ? "μ = 0: Conformal! Circles stay exact circles (K = 1)!" : `Dilatation K = ${fmt(K, 2)} · Major axis tilt ${tiltDeg}°`, m < 0.04 ? "good" : "");
      addReadout(ctx, [
        ["Beltrami μ", fmtComplex(mu[0], mu[1]), "var(--cx-amber)"],
        ["Modulus |μ|", fmt(m, 3)],
        ["Dilatation K", `${fmt(K, 2)} = (1+|μ|)/(1−|μ|)`, "var(--cx-violet)"],
        ["Teichmüller Dist", fmt(0.5 * Math.log(K), 3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Conformal μ = 0", () => { mu = [0, 0]; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Stretch X (μ=0.5)", () => { mu = [0.5, 0]; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Tilt 45° (μ=0.5i)", () => { mu = [0, 0.5]; ctx.sfx.chime(); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  // 7.2: Riemann Surfaces & Branch-Point Gluing
  function mountRiemannBranchSurface(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Two-sheeted Riemann surface for sqrt(z^2 - 1) with branch cut [-1, 1]", "0 0 640 400");
    ctx.stage.append(svg);

    let z = [0.2, 0.85];
    let sheetSign = 1; // +1 Sheet I, -1 Sheet II
    const ox = 320, oy = 200, sc = 96;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zH = ctx.handle(handleLayer, ox + z[0] * sc, oy - z[1] * sc, {
      color: "var(--cx-mint)", r: 12, hitR: 25, label: "z", pulse: true,
      attrs: { "aria-label": "Drag z around branch points -1 and +1" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round(((px - ox) / sc) * 20) / 20, -2.5, 2.5);
          const ny = clamp(Math.round(((oy - py) / sc) * 20) / 20, -1.6, 1.6);
          // Detect crossing branch cut [-1, 1] on real axis
          if (Math.abs(nx) < 1.0 && ((z[1] >= 0 && ny < 0) || (z[1] < 0 && ny >= 0))) {
            sheetSign = -sheetSign;
            ctx.sfx.whoosh();
          } else {
            ctx.sfx.tone(240 + (sheetSign > 0 ? 60 : 0), 0.03);
          }
          z = [nx, ny];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 2.8, 1.8);

      // Branch cut [-1, 1]
      ctx.shape(drawLayer, "line", { x1: ox - sc, y1: oy, x2: ox + sc, y2: oy, stroke: "var(--cx-coral)", "stroke-width": 5, "stroke-linecap": "round" });
      for (const bx of [-1, 1]) {
        ctx.shape(drawLayer, "circle", { cx: ox + bx * sc, cy: oy, r: 8, fill: "var(--cx-amber)", stroke: "var(--cx-panel)", "stroke-width": 2 });
        ctx.shape(drawLayer, "text", { x: ox + bx * sc, y: oy + 24, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cx-coral)" }, bx < 0 ? "−1" : "+1");
      }

      // Compute w = sheetSign * sqrt(z^2 - 1)
      const z2m1 = L.cSub(L.cMul(z, z), [1, 0]);
      const sq = L.cSqrt(z2m1);
      const w = [sheetSign * sq[0], sheetSign * sq[1]];

      const sheetCol = sheetSign > 0 ? "var(--cx-mint)" : "var(--cx-violet)";
      drawArrow(ctx, drawLayer, ox, oy, ox + z[0] * sc, oy - z[1] * sc, sheetCol, 4);
      moveHandle(zH, ox + z[0] * sc, oy - z[1] * sc, sheetCol);

      setStatus(ctx, `Sheet ${sheetSign > 0 ? "I (+)" : "II (−)"}: cross red cut [−1, 1] to swap sheets!`, sheetSign < 0 ? "good" : "");
      addReadout(ctx, [
        ["Base Point z", fmtComplex(z[0], z[1]), sheetCol],
        ["Active Sheet", sheetSign > 0 ? "Sheet I (+√)" : "Sheet II (−√)", sheetCol],
        ["Branch Value w", fmtComplex(w[0], w[1]), "var(--cx-amber)"],
        ["Surface Genus", "g = 0 (2-sheet sphere)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Cross Cut (Swap Sheet)", () => { z = [z[0], -z[1] || -0.5]; sheetSign = -sheetSign; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("Loop Around +1", () => { z = [1.4, 0.3]; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Reset Sheet I", () => { z = [0.2, 0.85]; sheetSign = 1; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
    ]);

    render();
  }

  // 7.3: Sheaf Cohomology & Čech Cocycles on Covers
  function mountCechCocycles(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Three open cover patches U1, U2, U3 around an annulus testing Cech 1-cocycle condition", "0 0 640 400");
    ctx.stage.append(svg);

    let g12 = 1;
    let g23 = 0;
    let g31 = -1;
    const ox = 320, oy = 200, R = 104;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function render() {
      drawLayer.replaceChildren();
      clickLayer.replaceChildren();

      const patches = [
        { name: "U₁", ang: Math.PI / 2, col: "var(--cx-mint)", fill: "var(--cx-mint-fill)" },
        { name: "U₂", ang: (7 * Math.PI) / 6, col: "var(--cx-blue)", fill: "var(--cx-blue-fill)" },
        { name: "U₃", ang: (11 * Math.PI) / 6, col: "var(--cx-violet)", fill: "var(--cx-violet-fill)" },
      ];

      for (const p of patches) {
        const px = ox + R * 0.72 * Math.cos(p.ang), py = oy - R * 0.72 * Math.sin(p.ang);
        ctx.shape(drawLayer, "circle", { cx: px, cy: py, r: 86, fill: p.fill, stroke: p.col, "stroke-width": 2.5 });
        ctx.shape(drawLayer, "text", { x: px + 44 * Math.cos(p.ang), y: py - 44 * Math.sin(p.ang), "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: p.col }, p.name);
      }

      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: 42, fill: "var(--cx-panel)", stroke: "var(--cx-coral)", "stroke-width": 2.4, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "text", { x: ox, y: oy + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cx-coral)" }, "Hole");

      // Clickable overlap transition badges
      const overlaps = [
        { lbl: `g₁₂ = ${g12}`, x: ox - 86, y: oy - 36, inc: () => { g12 = ((g12 + 2) % 5) - 2; } },
        { lbl: `g₂₃ = ${g23}`, x: ox, y: oy + 108, inc: () => { g23 = ((g23 + 2) % 5) - 2; } },
        { lbl: `g₃₁ = ${g31}`, x: ox + 86, y: oy - 36, inc: () => { g31 = ((g31 + 2) % 5) - 2; } },
      ];
      for (const ov of overlaps) {
        const g = makeClickable(
          ctx.shape(clickLayer, "g", {}),
          `Cycle overlap cocycle ${ov.lbl}`,
          () => { ov.inc(); ctx.sfx.pop(); render(); },
        );
        ctx.shape(g, "rect", { x: ov.x - 44, y: ov.y - 18, width: 88, height: 36, rx: 10, fill: "var(--cx-panel)", stroke: "var(--cx-amber)", "stroke-width": 2 });
        ctx.shape(g, "text", { x: ov.x, y: ov.y + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cx-ink)", "pointer-events": "none" }, ov.lbl);
      }

      const coboundary = g12 + g23 + g31;
      const isCocycle = coboundary === 0;
      setStatus(ctx, isCocycle ? "Cocycle δg = 0: valid bundle transition around the hole!" : `δg = ${coboundary} ≠ 0: fails cocycle consistency!`, isCocycle ? "good" : "warn");
      addReadout(ctx, [
        ["Transitions", `g₁₂=${g12}, g₂₃=${g23}, g₃₁=${g31}`, "var(--cx-amber)"],
        ["Cocycle δg", `${coboundary} ${isCocycle ? "(= 0 ✓)" : "(≠ 0 ✗)"}`, isCocycle ? "var(--cx-mint)" : "var(--cx-coral)"],
        ["Bundle Class", isCocycle && (g12 || g23 || g31) ? "Non-trivial H¹" : isCocycle ? "Trivial" : "Invalid"],
        ["Tap Badges", "Cycle g_ij ∈ {−2..2}"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Trivial (0,0,0)", () => { g12 = 0; g23 = 0; g31 = 0; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Twisted Cocycle (1,0,−1)", () => { g12 = 1; g23 = 0; g31 = -1; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Broken (1,1,1)", () => { g12 = 1; g23 = 1; g31 = 1; ctx.sfx.boing(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 7.4: Hodge Decomposition on Tori
  function mountHodgeTorus(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Hodge decomposition of a 1-form on the flat torus into harmonic, exact, and coexact parts", "0 0 640 400");
    ctx.stage.append(svg);

    let aHarm = 1.0;
    let bHarm = 0.5;
    let exactAmp = 0.4;
    let coexactAmp = 0.0;

    const ox = 320, oy = 200, sc = 120;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hH = ctx.handle(handleLayer, ox + aHarm * sc * 0.6, oy - bHarm * sc * 0.6, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "h", pulse: true,
      attrs: { "aria-label": "Drag harmonic cohomology vector (a, b) on the torus" },
      onDrag: {
        onMove: (px, py) => {
          aHarm = clamp(Math.round(((px - ox) / (sc * 0.6)) * 10) / 10, -1.2, 1.2);
          bHarm = clamp(Math.round(((oy - py) / (sc * 0.6)) * 10) / 10, -1.2, 1.2);
          ctx.sfx.tone(240 + Math.hypot(aHarm, bHarm) * 80, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", {
        x: ox - sc, y: oy - sc, width: sc * 2, height: sc * 2, rx: 8,
        fill: "var(--cx-panel)", stroke: "var(--cx-mint)", "stroke-width": 2.4,
      });

      // Vector field on [0, 2pi]^2: omega = (a + exact*cos x) dx + (b - coexact*cos x) dy (Wait: exact d(sin x sin y), coexact *d(sin x sin y))
      for (let ix = 0; ix < 7; ix++) {
        for (let iy = 0; iy < 7; iy++) {
          const u = -0.8 + (1.6 * ix) / 6;
          const v = -0.8 + (1.6 * iy) / 6;
          const x = u * Math.PI, y = v * Math.PI;
          const fx = aHarm + exactAmp * Math.cos(x) * Math.sin(y) - coexactAmp * Math.sin(x) * Math.cos(y);
          const fy = bHarm + exactAmp * Math.sin(x) * Math.cos(y) + coexactAmp * Math.cos(x) * Math.sin(y);
          const mag = Math.hypot(fx, fy);
          if (mag < 1e-4) continue;
          const sx = ox + u * sc, sy = oy - v * sc;
          const len = clamp(mag * 16, 4, 22);
          drawArrow(ctx, drawLayer, sx, sy, sx + (fx / mag) * len, sy - (fy / mag) * len, "var(--cx-blue)", 2);
        }
      }

      moveHandle(hH, ox + aHarm * sc * 0.6, oy - bHarm * sc * 0.6, "var(--cx-amber)");

      const l2Harm = aHarm * aHarm + bHarm * bHarm;
      const l2Exact = 0.25 * exactAmp * exactAmp;
      const l2Coex = 0.25 * coexactAmp * coexactAmp;

      setStatus(ctx, `Harmonic (${fmt(aHarm, 1)}, ${fmt(bHarm, 1)}) ⊥ Exact ⊥ Coexact!`, exactAmp === 0 && coexactAmp === 0 ? "good" : "");
      addReadout(ctx, [
        ["Harmonic h", `${fmt(aHarm, 1)} dx + ${fmt(bHarm, 1)} dy`, "var(--cx-amber)"],
        ["Exact df", exactAmp > 0 ? `Amp ${fmt(exactAmp, 1)}` : "0", "var(--cx-mint)"],
        ["Coexact δβ", coexactAmp > 0 ? `Amp ${fmt(coexactAmp, 1)}` : "0", "var(--cx-violet)"],
        ["L² Energy Split", `${fmt(l2Harm, 2)} + ${fmt(l2Exact, 2)} + ${fmt(l2Coex, 2)}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Pure Harmonic", () => { exactAmp = 0; coexactAmp = 0; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Toggle Exact df", () => { exactAmp = exactAmp > 0 ? 0 : 0.7; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Toggle Coexact δβ", () => { coexactAmp = coexactAmp > 0 ? 0 : 0.7; ctx.sfx.pop(); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  // 7.5: Bergman Kernel & Reproducing Domains
  function mountBergmanKernel(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Bergman reproducing kernel K(z, w) = 1 / (pi (1 - z conj(w))^2) on the unit disk", "0 0 640 400");
    ctx.stage.append(svg);

    let w = [0.65, 0.0];
    let z = [0.25, 0.25];
    const ox = 320, oy = 200, sc = 132;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function clampDisk(px, py) {
      let x = (px - ox) / sc, y = (oy - py) / sc;
      const r = Math.hypot(x, y);
      if (r > 0.88) { x = (x / r) * 0.88; y = (y / r) * 0.88; }
      return [Number(x.toFixed(2)), Number(y.toFixed(2))];
    }

    const wH = ctx.handle(handleLayer, ox + w[0] * sc, oy - w[1] * sc, {
      color: "var(--cx-coral)", r: 11, hitR: 24, label: "w", pulse: true,
      attrs: { "aria-label": "Drag reproducing base point w inside disk" },
      onDrag: { onMove: (px, py) => { w = clampDisk(px, py); ctx.sfx.tone(240 + L.cAbs(w) * 180, 0.03); render(); } },
    });
    const zH = ctx.handle(handleLayer, ox + z[0] * sc, oy - z[1] * sc, {
      color: "var(--cx-amber)", r: 11, hitR: 24, label: "z",
      attrs: { "aria-label": "Drag evaluation point z inside disk" },
      onDrag: { onMove: (px, py) => { z = clampDisk(px, py); ctx.sfx.tone(300 + L.cAbs(z) * 120, 0.03); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 1.3, 1.3, { unitCircle: true });
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "var(--cx-blue-fill)", stroke: "var(--cx-mint)", "stroke-width": 2.4 });

      const zwb = L.cMul(z, L.cConj(w));
      const oneMinus = L.cSub([1, 0], zwb);
      const denom = L.cMul([Math.PI, 0], L.cMul(oneMinus, oneMinus));
      const Kzw = L.cDiv([1, 0], denom, [0, 0]);
      const Kww = 1 / (Math.PI * Math.pow(Math.max(0.05, 1 - L.cAbs2(w)), 2));

      // Concentration halo around w
      ctx.shape(drawLayer, "circle", {
        cx: ox + w[0] * sc, cy: oy - w[1] * sc, r: clamp(46 * (1 - L.cAbs(w)) + 10, 10, 56),
        fill: "var(--cx-coral-fill)", stroke: "var(--cx-coral)", "stroke-width": 1.6, "stroke-dasharray": "4 3",
      });

      moveHandle(wH, ox + w[0] * sc, oy - w[1] * sc, "var(--cx-coral)");
      moveHandle(zH, ox + z[0] * sc, oy - z[1] * sc, "var(--cx-amber)");

      setStatus(ctx, `K(w,w) = ${fmt(Kww, 2)} spikes as |w|=${fmt(L.cAbs(w))} → 1!`, L.cAbs(w) > 0.7 ? "good" : "");
      addReadout(ctx, [
        ["Base Point w", fmtComplex(w[0], w[1]), "var(--cx-coral)"],
        ["Probe Point z", fmtComplex(z[0], z[1]), "var(--cx-amber)"],
        ["Kernel K(z, w)", fmtComplex(Kzw[0], Kzw[1]), "var(--cx-blue)"],
        ["Diagonal K(w, w)", fmt(Kww, 3), "var(--cx-mint)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Origin w=0 (1/π)", () => { w = [0, 0]; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Rim Spike |w|=0.85", () => { w = [0.85, 0]; z = [0.82, 0.05]; ctx.sfx.win(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 7.6: p-Adic Complex Plane C_p Contrast
  function mountPadicComplex(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Ultrametric non-Archimedean disks in C_p where disks are nested or disjoint", "0 0 640 400");
    ctx.stage.append(svg);

    let p = 3;
    let a = 1;
    let b = 4;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function padicNorm(n, prime) {
      if (n === 0) return 0;
      let x = Math.abs(n), v = 0;
      while (x % prime === 0) { x /= prime; v++; }
      return Math.pow(prime, -v);
    }

    function render() {
      drawLayer.replaceChildren();
      clickLayer.replaceChildren();

      // Draw tree levels 0..p^2-1
      ctx.shape(drawLayer, "text", { x: 320, y: 30, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cx-muted)" }, `Ultrametric Tree in ℤ_${p} (No partial disk overlap!)`);

      const total = p * p;
      const startX = 76, spanW = 488;
      // Group balls by residue mod p
      for (let g = 0; g < p; g++) {
        const bx = startX + ((g + 0.5) * spanW) / p;
        const bw = spanW / p - 14;
        const hasA = ((a % p) + p) % p === g;
        const hasB = ((b % p) + p) % p === g;
        ctx.shape(drawLayer, "rect", {
          x: bx - bw / 2, y: 66, width: bw, height: 244, rx: 16,
          fill: hasA && hasB ? "var(--cx-mint-fill)" : hasA || hasB ? "var(--cx-blue-fill)" : "var(--cx-panel)",
          stroke: hasA && hasB ? "var(--cx-mint)" : "var(--cx-panel-stroke)", "stroke-width": 2,
        });
        ctx.shape(drawLayer, "text", { x: bx, y: 90, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-ink)" }, `≡ ${g} (mod ${p})`);
      }

      for (let n = 0; n < total; n++) {
        const gIdx = n % p;
        const subIdx = Math.floor(n / p);
        const bx = startX + ((gIdx + 0.5) * spanW) / p;
        const cx = bx + (subIdx - (p - 1) / 2) * (p === 5 ? 18 : p === 3 ? 38 : 66);
        const cy = 195 + (subIdx % 2 === 0 ? -36 : 36);
        const isA = n === a, isB = n === b;
        const node = makeClickable(
          ctx.shape(clickLayer, "g", {}),
          `Select p-adic integer ${n}`,
          () => { b = a; a = n; ctx.sfx.tone(240 + padicNorm(a - b, p) * 260, 0.08); render(); },
        );
        ctx.shape(node, "circle", { cx, cy, r: 17, fill: isA ? "var(--cx-amber)" : isB ? "var(--cx-blue)" : "var(--cx-panel)", stroke: isA || isB ? "var(--cx-ink)" : "var(--cx-grid)", "stroke-width": 2 });
        ctx.shape(node, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: isA || isB ? "var(--cx-on-accent)" : "var(--cx-ink)", "pointer-events": "none" }, String(n));
      }

      const na = padicNorm(a, p), nb = padicNorm(b, p), nd = padicNorm(a - b, p);
      setStatus(ctx, `|${a}−${b}|_${p} = ${fmt(nd, 3)} ≤ max(${fmt(na, 3)}, ${fmt(nb, 3)})!`, nd < 1 ? "good" : "");
      addReadout(ctx, [
        ["Prime p & Points", `p=${p}, a=${a}, b=${b}`, "var(--cx-amber)"],
        ["|a − b|_p", fmt(nd, 4), "var(--cx-mint)"],
        ["max(|a|_p, |b|_p)", fmt(Math.max(na, nb), 4)],
        ["Strong Triangle", "|a−b|_p ≤ max(|a|_p, |b|_p) ✓"],
      ]);
    }

    ctrlRow(ctx, [ctx.chipGroup([[2, "p = 2"], [3, "p = 3"], [5, "p = 5"]], p, (v) => { p = Number(v); a = 0; b = p; render(); })]);
    render();
  }

  // 7.7: Seiberg-Witten / Holomorphic Gauge Monodromy
  function mountSeibergWitten(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Coulomb branch u-plane with monopole and dyon singularities at -1 and +1", "0 0 640 400");
    ctx.stage.append(svg);

    let u = [0.0, 1.0];
    let windingMono = 0;
    let windingDyon = 0;
    let prevAngM = Math.atan2(u[1], u[0] - 1);
    let prevAngD = Math.atan2(u[1], u[0] + 1);

    const ox = 320, oy = 200, sc = 96;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function unwrapDelta(prev, cur) {
      let d = cur - prev;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      return d;
    }

    let accM = 0, accD = 0;

    const uH = ctx.handle(handleLayer, ox + u[0] * sc, oy - u[1] * sc, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "u", pulse: true,
      attrs: { "aria-label": "Drag vacuum modulus u around monopole +1 and dyon -1" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp((px - ox) / sc, -2.2, 2.2);
          const ny = clamp((oy - py) / sc, -1.6, 1.6);
          const curAngM = Math.atan2(ny, nx - 1);
          const curAngD = Math.atan2(ny, nx + 1);
          accM += unwrapDelta(prevAngM, curAngM);
          accD += unwrapDelta(prevAngD, curAngD);
          prevAngM = curAngM;
          prevAngD = curAngD;
          windingMono = Math.round(accM / (2 * Math.PI));
          windingDyon = Math.round(accD / (2 * Math.PI));
          u = [Number(nx.toFixed(2)), Number(ny.toFixed(2))];
          ctx.sfx.tone(240 + Math.hypot(u[0], u[1]) * 75, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 2.8, 1.8, { xLabel: "Re(u)", yLabel: "Im(u)" });

      for (const [sx, lbl, col] of [[-1, "Dyon (−Λ²)", "var(--cx-violet)"], [1, "Monopole (+Λ²)", "var(--cx-coral)"]]) {
        ctx.shape(drawLayer, "circle", { cx: ox + sx * sc, cy: oy, r: 9, fill: col });
        ctx.shape(drawLayer, "text", { x: ox + sx * sc, y: oy + 25, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: col }, lbl);
      }

      // Compute monodromy effect on BPS charges (n_m, n_e) starting from (1, 0)
      // M_mono = [1 0; -2 1], M_dyon = [-1 2; -2 3] (or simple integer shear M_mono^wM)
      const shiftE = -2 * windingMono + 2 * windingDyon;
      moveHandle(uH, ox + u[0] * sc, oy - u[1] * sc, "var(--cx-amber)");

      setStatus(ctx, `Loops: Monopole(${windingMono}), Dyon(${windingDyon}) · Δa_D shift = ${shiftE}a`, (windingMono !== 0 || windingDyon !== 0) ? "good" : "");
      addReadout(ctx, [
        ["Modulus u", fmtComplex(u[0], u[1]), "var(--cx-amber)"],
        ["Monopole Windings", String(windingMono), "var(--cx-coral)"],
        ["Dyon Windings", String(windingDyon), "var(--cx-violet)"],
        ["Period Shift", `a_D → a_D + (${shiftE})·a`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Loop Monopole (+1)", () => { windingMono++; accM += 2 * Math.PI; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Loop Dyon (−1)", () => { windingDyon++; accD += 2 * Math.PI; ctx.sfx.chime(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn("Reset Monodromy", () => { windingMono = 0; windingDyon = 0; accM = 0; accD = 0; u = [0, 1]; ctx.sfx.pop(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 7.8: Kleinian Limit Sets (Schottky Circles)
  function mountKleinianLimitSets(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Schottky Kleinian group pairing four circles to generate a fractal limit set", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 0.72;
    let depth = 3;
    const ox = 320, oy = 200, sc = 98;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const rH = ctx.handle(handleLayer, ox + (1.05 - r) * sc, oy, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "r", pulse: true,
      attrs: { "aria-label": "Drag Schottky circle radius to bring paired disks near tangency" },
      onDrag: {
        onMove: (px) => {
          const innerX = clamp((px - ox) / sc, 0.05, 0.65);
          r = Number((1.05 - innerX).toFixed(2));
          ctx.sfx.tone(240 + r * 200, 0.03);
          render();
        },
      },
    });

    function invertAcross(pt, c, rad) {
      const dx = pt[0] - c[0], dy = pt[1] - c[1];
      const d2 = Math.max(1e-5, dx * dx + dy * dy);
      const s = (rad * rad) / d2;
      return [c[0] + dx * s, c[1] + dy * s];
    }

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 2.8, 1.8);

      // 4 symmetric Schottky circles centered at (±d, 0), (0, ±d) with d = 1.05
      const d = 1.05;
      const gens = [
        { c: [d, 0], r, col: "var(--cx-mint)" },
        { c: [-d, 0], r, col: "var(--cx-blue)" },
        { c: [0, d], r, col: "var(--cx-violet)" },
        { c: [0, -d], r, col: "var(--cx-coral)" },
      ];

      for (const g of gens) {
        ctx.shape(drawLayer, "circle", {
          cx: ox + g.c[0] * sc, cy: oy - g.c[1] * sc, r: g.r * sc,
          fill: "none", stroke: g.col, "stroke-width": 2.4,
        });
      }

      // BFS nested Schottky image disks up to `depth`
      let frontier = gens.map((g, idx) => ({ c: g.c, r: g.r, last: idx }));
      for (let step = 1; step <= depth; step++) {
        const next = [];
        for (const disk of frontier) {
          for (let j = 0; j < 4; j++) {
            if (j === disk.last) continue;
            const G = gens[j];
            // Invert circle center & radius roughly via two boundary points
            const p1 = invertAcross([disk.c[0] + disk.r, disk.c[1]], G.c, G.r);
            const p2 = invertAcross([disk.c[0] - disk.r, disk.c[1]], G.c, G.r);
            const nc = [(p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5];
            const nr = Math.hypot(p1[0] - p2[0], p1[1] - p2[1]) * 0.5;
            if (nr * sc >= 1.5 && next.length < 180) {
              ctx.shape(drawLayer, "circle", {
                cx: ox + nc[0] * sc, cy: oy - nc[1] * sc, r: nr * sc,
                fill: G.col, opacity: 0.28, stroke: G.col, "stroke-width": 1,
              });
              next.push({ c: nc, r: nr, last: j });
            }
          }
        }
        frontier = next;
      }

      moveHandle(rH, ox + (d - r) * sc, oy, "var(--cx-amber)");
      const touch = Math.abs(r * Math.SQRT2 - d) < 0.06;
      setStatus(ctx, touch ? "Tangent Schottky circles! Limit set becomes a connected necklace!" : `Nested Schottky disks (depth ${depth}): shrinking toward Λ(Γ)!`, touch ? "good" : "");

      addReadout(ctx, [
        ["Circle Radius r", fmt(r, 2), "var(--cx-amber)"],
        ["Recursion Depth", `d = ${depth}`],
        ["Geometry", r * Math.SQRT2 >= d - 0.04 ? "Tangent / Connected" : "Cantor Dust"],
        ["Limit Set Λ(Γ)", "Fractal curve in ℂ̂"],
      ]);
    }

    ctrlRow(ctx, [ctx.chipGroup([1, 2, 3, 4].map((d) => [String(d), `Depth ${d}`]), String(depth), (v) => { depth = Number(v); render(); })]);
    ctrlRow(ctx, [
      ctx.btn("Cantor Dust (r=0.55)", () => { r = 0.55; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Indra Necklace (r=0.74)", () => { r = 0.74; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
    ]);

    render();
  }

  S.registerUnit("complex_numbers", "u7-phd-riemann-teichmuller", [
    {
      id: "teichmuller-quasiconformal",
      tier: "phd",
      icon: "🥚",
      title: "Teichmüller Quasiconformal Ellipses",
      prompt: "Drag Beltrami μ inside the unit disk to stretch circles into tilted K-quasiconformal ellipses!",
      speech: {
        en: "Drag mu inside the Beltrami disk! A non-zero mu tilts and stretches tiny circles into ellipses of dilatation K!",
        fr: "Déplace mu dans le disque de Beltrami ! Un mu non nul étire les cercles infinitésimaux en ellipses de dilatation K !",
        zh: "在单位圆盘里拖动贝尔特拉米系数 μ！非零的 μ 会把无穷小圆拉伸旋转成伸缩比为 K 的椭圆！",
        yue: "喺單位圓盤入面拖動貝爾特拉米係數 μ！非零嘅 μ 會將細圓拉成傾斜嘅橢圓！",
      },
      biggerIdea: {
        summary: "Conformal maps preserve circles. Quasiconformal maps relax that rule slightly—controlled by a complex Beltrami coefficient μ with |μ| < 1—mapping infinitesimal circles to ellipses of eccentricity K = (1+|μ|)/(1−|μ|).",
        formula: "∂_z̄ f = μ(z) ∂_z f,   K = (1 + |μ|) / (1 − |μ|)",
        note: "Teichmüller space measures how far apart two complex structures are via ½ ln K.",
      },
      mount: mountTeichmullerQC,
    },
    {
      id: "riemann-surfaces-branch-gluing",
      tier: "phd",
      icon: "🌀",
      title: "Riemann Surfaces & Branch Cuts",
      prompt: "Loop z around branch point ±1 of √(z² − 1) to watch your point swap sheets across the cut!",
      speech: {
        en: "Cross the red branch cut between minus one and one! Your point switches cleanly between the positive and negative square-root sheets!",
        fr: "Traverse la coupure rouge entre moins un et plus un pour passer d’un feuillet de la surface de Riemann à l’autre !",
        zh: "穿过正负一之间的红色支割线！你的点会平滑切换进平方根的另一层黎曼曲面叶上！",
        yue: "穿過正負一之間嘅紅色支割線！你嘅點會切換去平方根嘅另一層黎曼曲面上面！",
      },
      biggerIdea: {
        summary: "To make w = √(z² − 1) single-valued, Riemann glued two copies of ℂ together crosswise along the segment [−1, 1]. Crossing that red seam takes you smoothly onto the twin sheet!",
        formula: "w² = z² − 1   (branch points at z = ±1)",
        note: "Compactifying at ∞ gives a 2-sheeted cover of ℂℙ¹ of genus 0.",
      },
      mount: mountRiemannBranchSurface,
    },
    {
      id: "sheaf-cech-cocycles",
      tier: "phd",
      icon: "🧩",
      title: "Sheaf Cohomology & Čech Cocycles",
      prompt: "Adjust transition integers g₁₂, g₂₃, g₃₁ on overlapping cover disks to test H¹ obstruction!",
      speech: {
        en: "Tap the overlap badges around the annulus! When transitions sum to zero around the triple loop, they define a valid Čech cocycle!",
        fr: "Touche les transitions sur les recouvrements ! Quand la somme vaut zéro, le cocycle de Čech recolle un fibré cohérent !",
        zh: "点击重叠区域的转移数标签！当三段转移数绕洞一周之和为零时，就构成一个合法的切赫上闭链！",
        yue: "撳重疊區嘅轉移數標籤！當三個轉移數繞住個窿加埋等於零，就形成合法嘅切赫上閉鏈！",
      },
      biggerIdea: {
        summary: "On a ring with a central hole, local sections on patches U₁, U₂, U₃ glue globally only if transition data g_ij satisfies the cocycle law g₁₂ + g₂₃ + g₃₁ = 0. Non-zero total twist measures cohomology H¹!",
        formula: "(δg)₁₂₃ = g₁₂ + g₂₃ + g₃₁ = 0",
        note: "Sheaf cohomology turns local analytic obstructions (like log branch jumps) into exact algebra.",
      },
      mount: mountCechCocycles,
    },
    {
      id: "hodge-decomposition-torus",
      tier: "phd",
      icon: "🎼",
      title: "Hodge Decomposition on Tori",
      prompt: "Split a periodic 1-form on the torus into exact df, coexact δβ, and harmonic h = a dx + b dy!",
      speech: {
        en: "Drag the harmonic vector and toggle exact and coexact waves! On a torus, every smooth one-form splits orthogonally into three unique pieces!",
        fr: "Déplace la composante harmonique et active exacte ou coexacte : sur un tore, toute 1-forme se décompose orthogonalement en trois termes !",
        zh: "拖动调和分量并开关恰当与余恰当波！在环面上，任何光滑 1-形式都能正交分解成这三部分！",
        yue: "拖動調和向量同開關恰當、餘恰當波！喺環面上面，任何光滑 1-形式都可以正交拆成呢三部分！",
      },
      biggerIdea: {
        summary: "Hodge's theorem states that every differential form on a compact Riemann surface splits orthogonally into an exact gradient df, a coexact curl δβ, and a unique harmonic representative h representing its cohomology class!",
        formula: "ω = df + δβ + h,   Δh = (dδ + δd)h = 0",
        note: "On the flat torus T², harmonic 1-forms are precisely constant covectors a dx + b dy.",
      },
      mount: mountHodgeTorus,
    },
    {
      id: "bergman-kernel-reproducing",
      tier: "phd",
      icon: "💎",
      title: "Bergman Kernel & Reproducing Disk",
      prompt: "Drag base point w toward ∂𝔻 to watch the reproducing kernel K(z,w) spike near the rim!",
      speech: {
        en: "Drag point w toward the unit circle boundary! The Bergman kernel blows up near the rim while reproducing every square-integrable holomorphic function!",
        fr: "Approche w du bord du disque unité ! Le noyau de Bergman explose près de ∂𝔻 tout en reproduisant chaque fonction holomorphe L² !",
        zh: "把点 w 拖向单位圆边界！伯格曼再生核在边界附近急剧升高，并在圆盘内精确再生所有 L² 全纯函数！",
        yue: "將點 w 拖近單位圓邊界！伯格曼核喺邊界附近急升，仲可以再生圓盤內所有 L² 全純函數！",
      },
      biggerIdea: {
        summary: "In the Hilbert space A²(𝔻) of square-integrable holomorphic functions, point evaluation f(w) is continuous and represented by inner product against the Bergman kernel K(z, w) = 1/(π(1 − z w̄)²).",
        formula: "f(w) = ∬_𝔻 f(z) conj(K(z, w)) dA(z),   K_𝔻(z, w) = 1/(π(1 − z w̄)²)",
        note: "The Bergman metric ds² = ∂²/∂z∂z̄ ln K(z,z) |dz|² turns any bounded domain into a Kähler manifold.",
      },
      mount: mountBergmanKernel,
    },
    {
      id: "padic-complex-cp-contrast",
      tier: "phd",
      icon: "🌳",
      title: "p-Adic Complex Plane ℂ_p",
      prompt: "Explore ultrametric balls in ℂ_p where every interior point is the center of its own disk!",
      speech: {
        en: "Switch primes p and tap integers! In the p-adic world, two disks never partially overlap: one sits inside the other or they stay completely separate!",
        fr: "Choisis un nombre premier p ! Dans le monde p-adique ultramétrique, deux disques sont soit disjoints soit emboîtés !",
        zh: "切换素数 p 并点击整数！在 p 进超度量世界里，两个圆盘绝不会部分相交，要么包含要么完全分离！",
        yue: "切換質數 p 撳下整數！喺 p 進超度量世界入面，兩個圓盤永遠唔會局部重疊，要嘛包住要嘛完全分開！",
      },
      biggerIdea: {
        summary: "Replacing Euclidean distance on ℚ with p-adic divisibility |x|_p = p^{−v_p(x)} and completing algebraically yields ℂ_p. Because |x+y|_p ≤ max(|x|_p, |y|_p), every triangle is isosceles and disks form a clean hierarchy tree!",
        formula: "|x + y|_p ≤ max(|x|_p, |y|_p)",
        note: "Rigid analytic geometry (Tate, Berkovich) develops complex analysis over ℂ_p.",
      },
      mount: mountPadicComplex,
    },
    {
      id: "seiberg-witten-holomorphicity",
      tier: "phd",
      icon: "⚡",
      title: "Holomorphic Gauge & Monodromy",
      prompt: "Loop modulus u around the monopole and dyon points ±Λ² to trigger SL₂(ℤ) monodromy!",
      speech: {
        en: "Wind the vacuum parameter u around the monopole or dyon singularities! Crossing a loop shears the electric and magnetic period coordinates by an integer matrix!",
        fr: "Fais tourner u autour du monopôle ou du dyon : la monodromie transforme les périodes (a, a_D) par une matrice de SL₂(ℤ) !",
        zh: "绕着磁单极子或双子奇点拖动参数 u！绕行一圈会通过 SL₂(ℤ) 单值矩阵对电、磁周期坐标作整数切变！",
        yue: "圍住磁單極子或者雙子奇點拖動參數 u！繞行一圈會觸發 SL₂(ℤ) 單值矩陣變換！",
      },
      biggerIdea: {
        summary: "In N=2 supersymmetric gauge theory, the low-energy coupling is governed by a holomorphic prepotential ℱ(a) over the u-plane. Looping around massless monopole/dyon points ±Λ² applies SL₂(ℤ) monodromy to (a_D, a)!",
        formula: "a_D = ∂ℱ/∂a,   M_{+1} = [[1, 0], [−2, 1]] ∈ SL₂(ℤ)",
        note: "This physical holomorphicity launched Seiberg-Witten invariants of 4-manifolds.",
      },
      mount: mountSeibergWitten,
    },
    {
      id: "kleinian-limit-sets",
      tier: "phd",
      icon: "❄️",
      title: "Kleinian Groups & Limit Sets",
      prompt: "Drag paired Schottky circles closer to touch and watch a fractal Kleinian limit set bloom!",
      speech: {
        en: "Drag the Schottky circle radius until the four disks kiss! Reflected circle nests shrink into a delicate fractal Kleinian necklace!",
        fr: "Approche les cercles de Schottky jusqu’au contact ! Les images emboîtées dessinent le collier fractal d’un groupe kleinien !",
        zh: "拖动肖特基圆半径让四个圆互相相切！不断反演嵌套的圆盘会收敛出精致的分形克莱因极限集！",
        yue: "拖動肖特基圓半徑令四個圓相切！不斷反演嵌套嘅圓盤會收斂出精美嘅分形克萊因極限集！",
      },
      biggerIdea: {
        summary: "Inverting across four paired Schottky circles generates a discrete Kleinian subgroup Γ ⊂ PSL₂(ℂ) of Möbius maps. When the disks separate, the limit set Λ(Γ) is Cantor dust; when they kiss, Λ(Γ) becomes a fractal closed curve!",
        formula: "Γ = ⟨g₁, g₂⟩ ⊂ PSL₂(ℂ),   Λ(Γ) = ∂(Γ · z₀)",
        note: "Famous as 'Indra's Pearls' in hyperbolic 3-manifold geometry.",
      },
      mount: mountKleinianLimitSets,
    },
  ]);
})();
