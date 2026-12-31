/* Unit 5 (Master's): Geometric Function Theory, Dynamics & FFT — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const Cir = window.StemEngines.circuits;
  const L = window.ComplexLab;
  const { clamp, fmt, fmtComplex, wrapCtx, setStatus, makeClickable, moveHandle, addReadout, ctrlRow, drawArrow, buildClippedPath, drawPlane } = L;

  // 5.1 (preserved existing): Riemann Sphere Projection
  function mountRiemannSphere(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Stereographic projection from North Pole N to unit sphere and complex plane", "0 0 640 400");
    ctx.stage.append(svg);

    let zx = 1.1, zy = 0.5, azim = 0.55, tilt = 0.42;
    const cx = 310, cy = 204, R = 98;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function project(X, Y, Z) {
      const ca = Math.cos(azim), sa = Math.sin(azim), ct = Math.cos(tilt), st = Math.sin(tilt);
      const x1 = X * ca - Y * sa, y1 = X * sa + Y * ca;
      return [cx + x1 * R, cy - (Z * ct - y1 * st) * R, y1 * ct + Z * st];
    }

    function unprojectPlane(px, py) {
      const x1 = (px - cx) / R;
      const st = Math.max(0.28, Math.sin(tilt));
      const y1 = (py - cy) / (R * st);
      const ca = Math.cos(azim), sa = Math.sin(azim);
      let X = x1 * ca + y1 * sa, Y = -x1 * sa + y1 * ca;
      const mag = Math.hypot(X, Y);
      if (mag > 2.4) { X = (X / mag) * 2.4; Y = (Y / mag) * 2.4; }
      return [Number(X.toFixed(2)), Number(Y.toFixed(2))];
    }

    const zHandle = ctx.handle(handleLayer, cx, cy, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "z", pulse: true,
      attrs: { "aria-label": "Drag complex point z on the equatorial plane" },
      onDrag: { onMove: (px, py) => { [zx, zy] = unprojectPlane(px, py); ctx.sfx.tone(240 + Math.hypot(zx, zy) * 70, 0.04); render(); } },
    });

    const camOriginX = 556, camOriginY = 66;
    const camHandle = ctx.handle(handleLayer, camOriginX, camOriginY, {
      color: "var(--cx-violet)", r: 11, hitR: 24, label: "👁",
      attrs: { "aria-label": "Drag to orbit Riemann sphere camera azimuth and tilt" },
      onDrag: {
        onMove: (px, py) => {
          azim = clamp(((px - camOriginX) / 40) * 1.4 + 0.55, -1.6, 2.6);
          tilt = clamp(0.42 + ((camOriginY - py) / 36) * 0.45, 0.30, 1.05);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const corners = [[-2.2, -2.2], [2.2, -2.2], [2.2, 2.2], [-2.2, 2.2]].map(([x, y]) => project(x, y, 0));
      ctx.shape(drawLayer, "polygon", {
        points: corners.map(([px, py]) => `${clamp(px, 24, 616).toFixed(1)},${clamp(py, 24, 376).toFixed(1)}`).join(" "),
        fill: "var(--cx-plane-fill)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5,
      });

      const axX1 = project(-2.1, 0, 0), axX2 = project(2.1, 0, 0), axY1 = project(0, -2.1, 0), axY2 = project(0, 2.1, 0);
      ctx.shape(drawLayer, "line", { x1: axX1[0], y1: axX1[1], x2: axX2[0], y2: axX2[1], stroke: "var(--cx-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: axY1[0], y1: axY1[1], x2: axY2[0], y2: axY2[1], stroke: "var(--cx-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--cx-sphere-fill)", stroke: "var(--cx-blue)", "stroke-width": 2.2 });

      const eqPts = [];
      for (let i = 0; i <= 48; i++) {
        const ang = (2 * Math.PI * i) / 48;
        const [px, py] = project(Math.cos(ang), Math.sin(ang), 0);
        eqPts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polyline", { points: eqPts.join(" "), fill: "none", stroke: "var(--cx-mint)", "stroke-width": 2.2, "stroke-dasharray": "5 3" });

      const zMag = Math.hypot(zx, zy), mAng = zMag > 1e-4 ? Math.atan2(zy, zx) : 0, merPts = [];
      for (let i = 0; i <= 40; i++) {
        const phi = (2 * Math.PI * i) / 40;
        const [px, py] = project(Math.cos(phi) * Math.cos(mAng), Math.cos(phi) * Math.sin(mAng), Math.sin(phi));
        merPts.push(`${px.toFixed(1)},${py.toFixed(1)}`);
      }
      ctx.shape(drawLayer, "polyline", { points: merPts.join(" "), fill: "none", stroke: "var(--cx-grid)", "stroke-width": 1.2 });

      const r2 = zx * zx + zy * zy;
      const X = (2 * zx) / (r2 + 1), Y = (2 * zy) / (r2 + 1), Z = (r2 - 1) / (r2 + 1);
      const nPt = project(0, 0, 1), sPt = project(0, 0, -1), pPt = project(X, Y, Z), zPt = project(zx, zy, 0);

      ctx.shape(drawLayer, "line", { x1: nPt[0], y1: nPt[1], x2: r2 >= 1 ? zPt[0] : pPt[0], y2: r2 >= 1 ? zPt[1] : pPt[1], stroke: "var(--cx-coral)", "stroke-width": 2.6, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "circle", { cx: nPt[0], cy: nPt[1], r: 6, fill: "var(--cx-violet)" });
      ctx.shape(drawLayer, "circle", { cx: sPt[0], cy: sPt[1], r: 5, fill: "var(--cx-muted)" });
      ctx.shape(drawLayer, "circle", { cx: pPt[0], cy: pPt[1], r: 7.5, fill: "var(--cx-coral)", stroke: "var(--cx-panel)", "stroke-width": 2 });
      if (C) {
        C.callout(ctx, drawLayer, nPt[0] + 44, Math.min(nPt[1] - 18, cy - R - 18), "N = ∞", {
          bg: "var(--cx-panel)", stroke: "var(--cx-violet)", color: "var(--cx-violet)", fontSize: 11.5, padX: 7, padY: 3,
        });
        C.callout(ctx, drawLayer, sPt[0] + 42, Math.max(sPt[1] + 18, cy + R + 18), "S = 0", {
          bg: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", color: "var(--cx-muted)", fontSize: 11, padX: 7, padY: 3,
        });
        C.callout(ctx, drawLayer, pPt[0] + (pPt[0] >= cx ? 38 : -38), pPt[1] - 18, "P(S²)", {
          bg: "var(--cx-panel)", stroke: "var(--cx-coral)", color: "var(--cx-coral)", fontSize: 11.5, padX: 7, padY: 3,
        });
      }

      ctx.shape(drawLayer, "circle", { cx: camOriginX, cy: camOriginY, r: 34, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "text", { x: camOriginX, y: camOriginY + 46, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cx-muted)" }, "Orbit View");

      moveHandle(zHandle, clamp(zPt[0], 30, 610), clamp(zPt[1], 30, 370), "var(--cx-amber)");
      moveHandle(camHandle, clamp(camOriginX + ((azim - 0.55) / 1.4) * 26, camOriginX - 24, camOriginX + 24), clamp(camOriginY - ((tilt - 0.42) / 0.45) * 24, camOriginY - 24, camOriginY + 24), "var(--cx-violet)");

      if (Math.abs(r2 - 1) < 0.08) setStatus(ctx, "|z| = 1 sits right on the unit sphere's Equator!", "good");
      else if (r2 < 1) setStatus(ctx, "|z| < 1 maps to the Southern Hemisphere (Z < 0)!", "");
      else setStatus(ctx, "|z| > 1 climbs north toward N = ∞!", "");

      addReadout(ctx, [
        ["Plane z", fmtComplex(zx, zy), "var(--cx-amber)"],
        ["Radius |z|", fmt(zMag), "var(--cx-mint)"],
        ["Sphere P(X,Y,Z)", `(${fmt(X)}, ${fmt(Y)}, ${fmt(Z)})`, "var(--cx-coral)"],
        ["Hemisphere", Math.abs(r2 - 1) < 0.08 ? "Equator (Z≈0)" : Z > 0 ? "North (→ ∞)" : "South (→ 0)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("z = 0 (South)", () => { zx = 0; zy = 0; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("z = 1 (Equator)", () => { zx = 1; zy = 0; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("|z| = 2.2 (North)", () => { zx = 1.6; zy = 1.5; ctx.sfx.chime(); render(); }, { className: "cx-btn-amber" }),
      ctx.btn("Reset View", () => { azim = 0.55; tilt = 0.42; ctx.sfx.whoosh(); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  // 5.2: Schwarz Reflection & Harmonic Conjugates
  function mountSchwarzReflection(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Schwarz reflection principle f(conj(z)) = conj(f(z)) and orthogonal harmonic contours", "0 0 640 400");
    ctx.stage.append(svg);

    let z = [0.9, 0.8];
    let fnMode = "sq"; // sq: z^2 | exp: e^z
    const lx = 164, ly = 200, rx = 476, ry = 200, sc = 50;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function evalF(pt) {
      return fnMode === "sq" ? L.cMul(pt, pt) : L.cExp(pt);
    }

    const zH = ctx.handle(handleLayer, lx + z[0] * sc, ly - z[1] * sc, {
      color: "var(--cx-mint)", r: 12, hitR: 25, label: "z", pulse: true,
      attrs: { "aria-label": "Drag z in the upper half-plane" },
      onDrag: {
        onMove: (px, py) => {
          z = [clamp(Math.round(((px - lx) / sc) * 20) / 20, -2.0, 2.0), clamp(Math.round(((ly - py) / sc) * 20) / 20, 0.1, 2.4)];
          ctx.sfx.tone(240 + z[1] * 100, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "z vs z̄ across Real Axis");
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, `f(z̄) = conj(f(z)) (${fnMode === "sq" ? "z²" : "eᶻ"})`);

      drawPlane(ctx, drawLayer, lx, ly, sc, 2.4, 2.8);
      drawPlane(ctx, drawLayer, rx, ry, sc * 0.7, 3.4, 3.8, { xLabel: "u", yLabel: "v" });

      const zb = [z[0], -z[1]];
      const fz = evalF(z);
      const fzb = evalF(zb);

      // Harmonic orthogonal contours u = const and v = const in z-plane (for z^2: hyperbolas x^2-y^2=c, 2xy=d)
      if (fnMode === "sq") {
        for (const c of [-1, 1]) {
          const pts = [];
          for (let i = -20; i <= 20; i++) {
            const t = i * 0.1;
            const x = c > 0 ? Math.sqrt(c + t * t) : t;
            const y = c > 0 ? t : Math.sqrt(-c + t * t);
            if (Math.abs(x) <= 2.3 && Math.abs(y) <= 2.6) pts.push(`${(lx + x * sc).toFixed(1)},${(ly - y * sc).toFixed(1)}`);
          }
          if (pts.length > 2) ctx.shape(drawLayer, "polyline", { points: pts.join(" "), fill: "none", stroke: "var(--cx-grid)", "stroke-width": 1.3 });
        }
      }

      drawArrow(ctx, drawLayer, lx, ly, lx + z[0] * sc, ly - z[1] * sc, "var(--cx-mint)", 4);
      drawArrow(ctx, drawLayer, lx, ly, lx + zb[0] * sc, ly - zb[1] * sc, "var(--cx-coral)", 4);
      drawArrow(ctx, drawLayer, rx, ry, clamp(rx + fz[0] * sc * 0.7, 344, 608), clamp(ry - fz[1] * sc * 0.7, 44, 356), "var(--cx-mint)", 4.5);
      drawArrow(ctx, drawLayer, rx, ry, clamp(rx + fzb[0] * sc * 0.7, 344, 608), clamp(ry - fzb[1] * sc * 0.7, 44, 356), "var(--cx-coral)", 4.5);

      moveHandle(zH, lx + z[0] * sc, ly - z[1] * sc, "var(--cx-mint)");

      setStatus(ctx, `Real on ℝ ⇒ f(z̄) = ${fmtComplex(fzb[0], fzb[1])} mirrors f(z)!`, "good");
      addReadout(ctx, [
        ["Upper z", fmtComplex(z[0], z[1]), "var(--cx-mint)"],
        ["f(z) = u + iv", fmtComplex(fz[0], fz[1]), "var(--cx-mint)"],
        ["f(z̄)", fmtComplex(fzb[0], fzb[1]), "var(--cx-coral)"],
        ["Conjugacy", "f(z̄) = conj(f(z)) ✓"],
      ]);
    }

    ctrlRow(ctx, [ctx.chipGroup([["sq", "f(z) = z²"], ["exp", "f(z) = eᶻ"]], fnMode, (v) => { fnMode = v; render(); })]);
    ctrlRow(ctx, [
      ctx.btn("z = 1 + i", () => { z = [1.0, 1.0]; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("z = 0.5 + 1.5i", () => { z = [0.5, 1.5]; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
    ]);

    render();
  }

  // 5.3: Analytic Continuation Chain
  function mountAnalyticContinuation(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Analytic continuation disks stepping around singularity z = -1", "0 0 640 400");
    ctx.stage.append(svg);

    let z1 = [0.4, 0.75];
    let z2 = [-0.5, 1.1];
    const z0 = [0, 0];
    const pole = [-1, 0];
    const ox = 320, oy = 200, sc = 68;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function guardCenter(pt) {
      let x = clamp(pt[0], -2.6, 2.2), y = clamp(pt[1], -1.8, 1.8);
      if (Math.hypot(x - pole[0], y - pole[1]) < 0.45) {
        const ang = Math.atan2(y - pole[1], x - pole[0]);
        x = pole[0] + 0.45 * Math.cos(ang);
        y = pole[1] + 0.45 * Math.sin(ang);
      }
      return [Number(x.toFixed(2)), Number(y.toFixed(2))];
    }

    const h1 = ctx.handle(handleLayer, ox + z1[0] * sc, oy - z1[1] * sc, {
      color: "var(--cx-blue)", r: 11, hitR: 24, label: "z₁",
      attrs: { "aria-label": "Drag disk 1 center z1" },
      onDrag: { onMove: (px, py) => { z1 = guardCenter([(px - ox) / sc, (oy - py) / sc]); ctx.sfx.tone(260, 0.03); render(); } },
    });
    const h2 = ctx.handle(handleLayer, ox + z2[0] * sc, oy - z2[1] * sc, {
      color: "var(--cx-amber)", r: 11, hitR: 24, label: "z₂", pulse: true,
      attrs: { "aria-label": "Drag disk 2 center z2" },
      onDrag: { onMove: (px, py) => { z2 = guardCenter([(px - ox) / sc, (oy - py) / sc]); ctx.sfx.tone(320, 0.03); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 4.2, 2.6);

      const r0 = L.cAbs(L.cSub(z0, pole));
      const r1 = L.cAbs(L.cSub(z1, pole));
      const r2 = L.cAbs(L.cSub(z2, pole));

      const disks = [
        { c: z0, r: r0, fill: "var(--cx-mint-fill)", stroke: "var(--cx-mint)", name: "D₀" },
        { c: z1, r: r1, fill: "var(--cx-blue-fill)", stroke: "var(--cx-blue)", name: "D₁" },
        { c: z2, r: r2, fill: "var(--cx-amber-fill)", stroke: "var(--cx-amber)", name: "D₂" },
      ];
      for (const dk of disks) {
        ctx.shape(drawLayer, "circle", {
          cx: ox + dk.c[0] * sc, cy: oy - dk.c[1] * sc, r: dk.r * sc,
          fill: dk.fill, stroke: dk.stroke, "stroke-width": 2.2, "stroke-dasharray": "5 4",
        });
      }

      // Pole at z = -1
      const px = ox + pole[0] * sc, py = oy;
      ctx.shape(drawLayer, "circle", { cx: px, cy: py, r: 9, fill: "var(--cx-coral)" });
      if (C) {
        C.callout(ctx, drawLayer, px, py + 26, "Pole z = −1", {
          bg: "var(--cx-panel)", stroke: "var(--cx-coral)", color: "var(--cx-coral)", fontSize: 11.5, padX: 8, padY: 3,
        });
      }

      const d01 = L.cAbs(L.cSub(z1, z0)) < r0 + r1;
      const d12 = L.cAbs(L.cSub(z2, z1)) < r1 + r2;
      const chainValid = d01 && d12;

      moveHandle(h1, ox + z1[0] * sc, oy - z1[1] * sc, "var(--cx-blue)");
      moveHandle(h2, ox + z2[0] * sc, oy - z2[1] * sc, "var(--cx-amber)");

      setStatus(ctx, chainValid ? "Chain D₀ ∩ D₁ ∩ D₂ extends 1/(1+z) past |z|=1!" : "Overlap D₀→D₁→D₂ to continue the germ!", chainValid ? "good" : "warn");
      addReadout(ctx, [
        ["D₀ Radius", fmt(r0, 2), "var(--cx-mint)"],
        ["D₁ Center & R₁", `${fmtComplex(z1[0], z1[1], 1)} (${fmt(r1)})`, "var(--cx-blue)"],
        ["D₂ Center & R₂", `${fmtComplex(z2[0], z2[1], 1)} (${fmt(r2)})`, "var(--cx-amber)"],
        ["Chain Overlap", chainValid ? "Connected ✓" : "Gap in chain ✗"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Walk Over Top", () => { z1 = [0.2, 0.9]; z2 = [-0.8, 1.3]; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Reach Left (−2, 0.6i)", () => { z1 = [-0.3, 1.1]; z2 = [-1.6, 0.9]; ctx.sfx.chime(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 5.4 (preserved existing): Mandelbrot Orbit Tracer
  function mountMandelbrotOrbit(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const stack = ctx.E("div", { class: "cx-mandel-stack" });
    const canvas = ctx.E("canvas", { width: "640", height: "400", "aria-label": "Mandelbrot set fractal backdrop" });
    const svg = ctx.svg("Live Mandelbrot orbit tracer z_{k+1} = z_k^2 + c", "0 0 640 400");
    stack.append(canvas, svg);
    ctx.stage.append(stack);

    let cRe = -0.75, cIm = 0.15;
    const ox = 434, oy = 200, sc = 152;
    const toPx = (re) => ox + re * sc, toPy = (im) => oy - im * sc;

    function paintMandelbrot() {
      const g2d = canvas.getContext("2d");
      if (!g2d) return;
      const w = canvas.width, h = canvas.height, img = g2d.createImageData(w, h), data = img.data;
      const dark = document.documentElement.dataset.theme === "dark", maxIter = 44;
      for (let py = 0; py < h; py++) {
        const ci = (oy - py) / sc;
        for (let px = 0; px < w; px++) {
          const cr = (px - ox) / sc;
          let zr = 0, zi = 0, iter = 0;
          while (zr * zr + zi * zi <= 4 && iter < maxIter) {
            const nr = zr * zr - zi * zi + cr;
            zi = 2 * zr * zi + ci;
            zr = nr;
            iter++;
          }
          const idx = (py * w + px) * 4;
          if (iter === maxIter) {
            data[idx] = dark ? 16 : 21; data[idx + 1] = dark ? 28 : 36; data[idx + 2] = dark ? 44 : 54;
          } else {
            const t = iter / maxIter;
            data[idx] = Math.round(dark ? 24 + 90 * t : 244 - 165 * t);
            data[idx + 1] = Math.round(dark ? 45 + 170 * Math.sqrt(t) : 240 - 95 * t);
            data[idx + 2] = Math.round(dark ? 80 + 165 * t : 230 - 30 * t);
          }
          data[idx + 3] = 255;
        }
      }
      g2d.putImageData(img, 0, 0);
    }

    paintMandelbrot();
    const themeObs = new MutationObserver(() => paintMandelbrot());
    themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    ctx.onCleanup(() => themeObs.disconnect());

    const defs = ctx.shape(svg, "defs", {});
    const oClip = ctx.shape(defs, "clipPath", { id: "cx-mandel-clip" });
    ctx.shape(oClip, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 10 });

    const drawLayer = ctx.shape(svg, "g", { "clip-path": "url(#cx-mandel-clip)", "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cHandle = ctx.handle(handleLayer, toPx(cRe), toPy(cIm), {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "c", pulse: true,
      attrs: { "aria-label": "Drag seed c over the Mandelbrot set" },
      onDrag: {
        onMove: (px, py) => {
          cRe = clamp(Math.round(((px - ox) / sc) * 100) / 100, -2.15, 0.95);
          cIm = clamp(Math.round(((oy - py) / sc) * 100) / 100, -1.15, 1.15);
          ctx.sfx.tone(240 + Math.hypot(cRe, cIm) * 90, 0.03);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "line", { x1: 24, y1: oy, x2: 616, y2: oy, stroke: "var(--cx-axis)", "stroke-width": 1.2, opacity: 0.45 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: 24, x2: ox, y2: 376, stroke: "var(--cx-axis)", "stroke-width": 1.2, opacity: 0.45 });

      const orbit = [[0, 0]];
      let zr = 0, zi = 0, escapedAt = -1;
      for (let k = 1; k <= 24; k++) {
        const nr = zr * zr - zi * zi + cRe, ni = 2 * zr * zi + cIm;
        zr = nr; zi = ni;
        if (!Number.isFinite(zr) || !Number.isFinite(zi) || Math.hypot(zr, zi) > 6) {
          if (escapedAt < 0) escapedAt = k;
          break;
        }
        orbit.push([zr, zi]);
        if (Math.hypot(zr, zi) > 2 && escapedAt < 0) escapedAt = k;
      }

      const pts = orbit.map(([x, y]) => `${clamp(toPx(x), 22, 618).toFixed(1)},${clamp(toPy(y), 22, 378).toFixed(1)}`);
      const orbitStroke = escapedAt < 0 ? "#34d399" : "#fb7185";
      const dotFill = escapedAt < 0 ? "#6ee7b7" : "#fda4af";
      ctx.shape(drawLayer, "polyline", { points: pts.join(" "), fill: "none", stroke: "rgba(15, 23, 42, 0.72)", "stroke-width": 4.8, "stroke-linecap": "round", "stroke-linejoin": "round" });
      ctx.shape(drawLayer, "polyline", { points: pts.join(" "), fill: "none", stroke: orbitStroke, "stroke-width": 2.6, "stroke-linecap": "round", "stroke-linejoin": "round" });
      orbit.forEach(([x, y], idx) => {
        const px = toPx(x), py = toPy(y);
        if (px >= 22 && px <= 618 && py >= 22 && py <= 378) {
          ctx.shape(drawLayer, "circle", { cx: px, cy: py, r: idx === 0 ? 5 : 3.6, fill: dotFill, stroke: "rgba(15, 23, 42, 0.72)", "stroke-width": 1.2 });
        }
      });

      moveHandle(cHandle, toPx(cRe), toPy(cIm), "var(--cx-amber)");
      const last = orbit[orbit.length - 1], lastMag = Math.hypot(last[0], last[1]);
      setStatus(ctx, escapedAt < 0 ? "Bounded! Orbit dances inside the Mandelbrot set!" : `Escaped past |z|=2 at step k=${escapedAt}!`, escapedAt < 0 ? "good" : "warn");
      addReadout(ctx, [
        ["Seed c", fmtComplex(cRe, cIm), "var(--cx-amber)"],
        ["Orbit Fate", escapedAt < 0 ? "Bounded (in M)" : `Escaped at k=${escapedAt}`, escapedAt < 0 ? "var(--cx-mint)" : "var(--cx-coral)"],
        ["Steps Plotted", `${orbit.length - 1} / 24`],
        ["Last |z_k|", fmt(lastMag, 3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Cardioid", () => { cRe = -0.2; cIm = 0.1; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Period-2", () => { cRe = -1.0; cIm = 0.0; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Seahorse", () => { cRe = -0.75; cIm = 0.15; ctx.sfx.chime(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn("Escape!", () => { cRe = -0.2; cIm = 0.9; ctx.sfx.whoosh(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 5.5: Dirichlet & Gamma Analytic Strips
  function mountGammaStrips(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Complex Gamma function strip showing poles at 0, -1, -2 and Euler reflection identity", "0 0 640 400");
    ctx.stage.append(svg);

    let s = [1.5, 0.8];
    const ox = 360, oy = 200, sc = 56;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    // Lanczos approximation for complex Gamma(z)
    function cGamma(z) {
      if (z[0] < 0.5) {
        // Gamma(z) = pi / (sin(pi*z) * Gamma(1-z))
        const sinPiZ = L.cSin([Math.PI * z[0], Math.PI * z[1]]);
        const g1z = cGamma([1 - z[0], -z[1]]);
        const denom = L.cMul(sinPiZ, g1z);
        return L.cDiv([Math.PI, 0], denom, [99, 0]);
      }
      const p = [676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
      let x = [0.99999999999980993, 0];
      const zm1 = [z[0] - 1, z[1]];
      for (let i = 0; i < p.length; i++) {
        x = L.cAdd(x, L.cDiv([p[i], 0], [zm1[0] + i + 1, zm1[1]], [0, 0]));
      }
      const t = [zm1[0] + 7.5, zm1[1]];
      // t^(zm1 + 0.5) * exp(-t) * sqrt(2*pi) * x
      const logT = L.cLog(t);
      const powExp = L.cMul([zm1[0] + 0.5, zm1[1]], logT);
      const tPow = L.cExp(powExp);
      const eMinusT = L.cExp([-t[0], -t[1]]);
      return L.cMul([Math.sqrt(2 * Math.PI), 0], L.cMul(tPow, L.cMul(eMinusT, x)));
    }

    const sH = ctx.handle(handleLayer, ox + s[0] * sc, oy - s[1] * sc, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "s", pulse: true,
      attrs: { "aria-label": "Drag complex parameter s in the Gamma strip" },
      onDrag: {
        onMove: (px, py) => {
          let x = clamp(Math.round(((px - ox) / sc) * 10) / 10, -3.4, 3.5);
          const y = clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.2, 2.2);
          if (Math.abs(y) < 0.12 && x <= 0.15 && Math.abs(x - Math.round(x)) < 0.15) {
            x += 0.2;
          }
          s = [Number(x.toFixed(1)), Number(y.toFixed(1))];
          ctx.sfx.tone(240 + Math.hypot(s[0], s[1]) * 45, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 4.2, 2.8, { xLabel: "σ", yLabel: "it" });

      // Critical strip 0 <= sigma <= 1 highlight
      ctx.shape(drawLayer, "rect", {
        x: ox, y: 42, width: sc, height: 316,
        fill: "var(--cx-mint-fill)", stroke: "var(--cx-mint)", "stroke-width": 1.5, "stroke-dasharray": "5 4",
      });

      // Poles of Gamma at 0, -1, -2, -3
      for (const k of [0, -1, -2, -3]) {
        const px = ox + k * sc;
        ctx.shape(drawLayer, "circle", { cx: px, cy: oy, r: 8, fill: "var(--cx-coral-fill)", stroke: "var(--cx-coral)", "stroke-width": 2 });
        if (k === 0) {
          ctx.shape(drawLayer, "text", { x: px - 10, y: oy + 23, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--cx-coral)" }, "s=0");
        } else {
          ctx.shape(drawLayer, "text", { x: px, y: oy + 23, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cx-coral)" }, `s=${k}`);
        }
      }

      const gs = cGamma(s);
      const g1s = cGamma([1 - s[0], -s[1]]);
      const prod = L.cMul(gs, g1s);
      const rhs = L.cDiv([Math.PI, 0], L.cSin([Math.PI * s[0], Math.PI * s[1]]), [0, 0]);

      moveHandle(sH, ox + s[0] * sc, oy - s[1] * sc, "var(--cx-amber)");

      setStatus(ctx, `Γ(s)Γ(1−s) = π/sin(πs) = ${fmtComplex(rhs[0], rhs[1])}`, "good");
      addReadout(ctx, [
        ["Parameter s", fmtComplex(s[0], s[1], 1), "var(--cx-amber)"],
        ["Γ(s)", fmtComplex(gs[0], gs[1]), "var(--cx-mint)"],
        ["Γ(s)·Γ(1−s)", fmtComplex(prod[0], prod[1]), "var(--cx-blue)"],
        ["π / sin(πs)", fmtComplex(rhs[0], rhs[1])],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("s = 0.5 (√π)", () => { s = [0.5, 0]; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Critical Strip 0.5+i", () => { s = [0.5, 1.0]; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Near Pole −1.2+0.2i", () => { s = [-1.2, 0.2]; ctx.sfx.pop(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 5.6: Blaschke Disk Automorphisms
  function mountBlaschkeDisk(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Blaschke product B(z) mapping the unit disk onto itself with two zeros a1, a2", "0 0 640 400");
    ctx.stage.append(svg);

    let a1 = [0.45, 0.25];
    let a2 = [-0.35, -0.2];
    const lx = 164, ly = 200, rx = 476, ry = 200, sc = 104;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function clampDisk(pt) {
      let x = (pt[0] - lx) / sc, y = (ly - pt[1]) / sc;
      const r = Math.hypot(x, y);
      if (r > 0.85) { x = (x / r) * 0.85; y = (y / r) * 0.85; }
      return [Number(x.toFixed(2)), Number(y.toFixed(2))];
    }

    const h1 = ctx.handle(handleLayer, lx + a1[0] * sc, ly - a1[1] * sc, {
      color: "var(--cx-mint)", r: 11, hitR: 24, label: "a₁", pulse: true,
      attrs: { "aria-label": "Drag first Blaschke zero a1 inside unit disk" },
      onDrag: { onMove: (px, py) => { a1 = clampDisk([px, py]); ctx.sfx.tone(260, 0.03); render(); } },
    });
    const h2 = ctx.handle(handleLayer, lx + a2[0] * sc, ly - a2[1] * sc, {
      color: "var(--cx-blue)", r: 11, hitR: 24, label: "a₂",
      attrs: { "aria-label": "Drag second Blaschke zero a2 inside unit disk" },
      onDrag: { onMove: (px, py) => { a2 = clampDisk([px, py]); ctx.sfx.tone(320, 0.03); render(); } },
    });

    function blaschkeFactor(z, a) {
      const num = L.cSub(z, a);
      const den = L.cSub([1, 0], L.cMul(L.cConj(a), z));
      return L.cDiv(num, den, [1, 0]);
    }

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Unit Disk 𝔻 (Zeros a₁, a₂)");
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Image B(𝔻) = 𝔻 (2-fold wrap)");

      drawPlane(ctx, drawLayer, lx, ly, sc, 1.2, 1.3, { unitCircle: true });
      drawPlane(ctx, drawLayer, rx, ry, sc, 1.2, 1.3, { unitCircle: true, xLabel: "u", yLabel: "v" });

      // Map concentric interior circles r = 0.4, 0.7, 0.95
      for (const [rad, col] of [[0.45, "var(--cx-violet)"], [0.75, "var(--cx-blue)"], [0.98, "var(--cx-amber)"]]) {
        const zPts = [], wPts = [];
        for (let i = 0; i <= 72; i++) {
          const th = (2 * Math.PI * i) / 72;
          const z = [rad * Math.cos(th), rad * Math.sin(th)];
          const w = L.cMul(blaschkeFactor(z, a1), blaschkeFactor(z, a2));
          zPts.push(`${(lx + z[0] * sc).toFixed(1)},${(ly - z[1] * sc).toFixed(1)}`);
          wPts.push(`${(rx + w[0] * sc).toFixed(1)},${(ry - w[1] * sc).toFixed(1)}`);
        }
        ctx.shape(drawLayer, "polyline", { points: zPts.join(" "), fill: "none", stroke: col, "stroke-width": 2 });
        ctx.shape(drawLayer, "polyline", { points: wPts.join(" "), fill: "none", stroke: col, "stroke-width": 2.4 });
      }

      moveHandle(h1, lx + a1[0] * sc, ly - a1[1] * sc, "var(--cx-mint)");
      moveHandle(h2, lx + a2[0] * sc, ly - a2[1] * sc, "var(--cx-blue)");

      setStatus(ctx, "|B(e^(iθ))| = 1 on the boundary, wrapping 𝔻 onto 𝔻 twice!", "good");
      addReadout(ctx, [
        ["Zero a₁", fmtComplex(a1[0], a1[1]), "var(--cx-mint)"],
        ["Zero a₂", fmtComplex(a2[0], a2[1]), "var(--cx-blue)"],
        ["Boundary |B(e^{iθ})|", "1.000 (exact!)"],
        ["Degree on 𝔻", "2 (two zeros inside)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Origin z²", () => { a1 = [0, 0]; a2 = [0, 0]; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Symmetric ±0.5", () => { a1 = [0.5, 0]; a2 = [-0.5, 0]; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Asymmetric", () => { a1 = [0.55, 0.4]; a2 = [-0.25, -0.35]; ctx.sfx.pop(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 5.7: Conformal Schwarz-Christoffel Polygons
  function mountSchwarzChristoffel(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Schwarz-Christoffel mapping from upper half-plane to an interior polygonal wedge", "0 0 640 400");
    ctx.stage.append(svg);

    let alpha = 0.5; // turning angle alpha * pi (0.5 -> 90 deg corner)
    let x1 = 0.0;
    const lx = 164, ly = 260, lsc = 62;
    const rx = 476, ry = 260, rsc = 62;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const xH = ctx.handle(handleLayer, lx + x1 * lsc, ly, {
      color: "var(--cx-coral)", r: 11, hitR: 25, label: "x₁", pulse: true,
      attrs: { "aria-label": "Drag pre-vertex x1 along the real boundary" },
      onDrag: {
        onMove: (px) => {
          x1 = clamp(Math.round(((px - lx) / lsc) * 20) / 20, -1.2, 1.2);
          ctx.sfx.tone(240 + (x1 + 1.2) * 80, 0.03);
          render();
        },
      },
    });

    function mapSC(z) {
      // w = (z - x1)^alpha / alpha
      const dz = [z[0] - x1, z[1]];
      const r = Math.max(0.02, Math.hypot(dz[0], dz[1]));
      let th = Math.atan2(dz[1], dz[0]);
      if (th < -0.05) th += 2 * Math.PI;
      const rr = Math.pow(r, alpha);
      const nth = alpha * th;
      return [rr * Math.cos(nth), rr * Math.sin(nth)];
    }

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 336, y: 36, width: 280, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 164, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "Upper Half-Plane Im(z) ≥ 0");
      ctx.shape(drawLayer, "text", { x: 476, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, `Polygon Corner απ = ${Math.round(alpha * 180)}°`);

      drawPlane(ctx, drawLayer, lx, ly, lsc, 2.0, 3.2);
      drawPlane(ctx, drawLayer, rx, ry, rsc, 2.0, 3.2, { xLabel: "u", yLabel: "v" });

      // Map horizontal streamlines y = 0.05, 0.4, 0.8, 1.2
      for (const [yVal, col] of [[0.04, "var(--cx-amber)"], [0.45, "var(--cx-mint)"], [0.9, "var(--cx-blue)"]]) {
        const zPts = [], wPts = [];
        for (let i = 0; i <= 50; i++) {
          const xv = -1.8 + (3.6 * i) / 50;
          const w = mapSC([xv, yVal]);
          zPts.push(`${(lx + xv * lsc).toFixed(1)},${(ly - yVal * lsc).toFixed(1)}`);
          wPts.push(`${clamp(rx + w[0] * rsc, 344, 608).toFixed(1)},${clamp(ry - w[1] * rsc, 44, 356).toFixed(1)}`);
        }
        ctx.shape(drawLayer, "polyline", { points: zPts.join(" "), fill: "none", stroke: col, "stroke-width": 2.4 });
        ctx.shape(drawLayer, "polyline", { points: wPts.join(" "), fill: "none", stroke: col, "stroke-width": 2.6 });
      }

      moveHandle(xH, lx + x1 * lsc, ly, "var(--cx-coral)");
      setStatus(ctx, `Pre-vertex x₁=${fmt(x1)} bends 180° flat axis into ${Math.round(alpha * 180)}° corner!`, "good");
      addReadout(ctx, [
        ["Pre-vertex x₁", fmt(x1, 2), "var(--cx-coral)"],
        ["Corner Angle απ", `${Math.round(alpha * 180)}° (α=${fmt(alpha, 2)})`, "var(--cx-amber)"],
        ["SC Exponent", `α − 1 = ${fmt(alpha - 1, 2)}`],
        ["Half-Plane", "Im(z) ≥ 0 → Wedge"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("60° (α=1/3)", () => { alpha = 1 / 3; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("90° (α=1/2)", () => { alpha = 0.5; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("120° (α=2/3)", () => { alpha = 2 / 3; ctx.sfx.chime(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 5.8: FFT Twiddle Roots of Unity (uses StemEngines.circuits.fftRadix2)
  function mountFftTwiddle(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("FFT twiddle factor wheel omega_N^k and live spectrum bars", "0 0 640 400");
    ctx.stage.append(svg);

    let binK = 3;
    let N = 16;
    const ox = 160, oy = 200, R = 102;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function render() {
      drawLayer.replaceChildren();
      clickLayer.replaceChildren();

      ctx.shape(drawLayer, "rect", { x: 24, y: 36, width: 274, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "rect", { x: 324, y: 36, width: 292, height: 328, rx: 12, fill: "var(--cx-panel)", stroke: "var(--cx-panel-stroke)", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "text", { x: 161, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, `Twiddle Factors ω_${N}^j`);
      ctx.shape(drawLayer, "text", { x: 470, y: 26, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-muted)" }, "16-pt FFT Spectrum |X[k]|");

      // Left: Twiddle wheel (N = 16 aligned with 16-pt FFT)
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: R, fill: "none", stroke: "var(--cx-blue)", "stroke-width": 2 });
      for (let j = 0; j < N; j++) {
        const ang = (-2 * Math.PI * j) / N;
        const px = ox + R * Math.cos(ang), py = oy - R * Math.sin(ang);
        const isPick = j === (binK % N);
        if (isPick) drawArrow(ctx, drawLayer, ox, oy, px, py, "var(--cx-amber)", 4.5);
        const node = makeClickable(
          ctx.shape(clickLayer, "g", {}),
          `Select twiddle frequency k=${j}`,
          () => { binK = j === 0 ? 1 : Math.min(8, j); ctx.sfx.chime(); render(); },
        );
        ctx.shape(node, "circle", { cx: px, cy: py, r: 14, fill: "transparent" });
        ctx.shape(node, "circle", { cx: px, cy: py, r: isPick ? 8.5 : 5, fill: isPick ? "var(--cx-amber)" : "var(--cx-mint)", stroke: "var(--cx-panel)", "stroke-width": 1.4 });
      }

      // Right: Live FFT of cos(2*pi*binK*n/16) using StemEngines.circuits.fftRadix2
      const samples = Array.from({ length: 16 }, (_, n) => Math.cos((2 * Math.PI * binK * n) / 16));
      const spec = Cir ? Cir.fftRadix2(samples) : { mag: samples.map(() => 0.1), N: 16 };
      const half = 8;
      const barBaseY = 324, maxBarH = 220;
      for (let k = 0; k <= half; k++) {
        const m = clamp((spec.mag[k] || 0) * 1.8, 0, 1);
        const bx = 346 + k * 28;
        const bh = Math.max(4, m * maxBarH);
        const isTone = k === binK;
        const bar = makeClickable(
          ctx.shape(clickLayer, "g", {}),
          `Tune signal to FFT bin ${k}`,
          () => { binK = Math.max(1, k); ctx.sfx.tone(240 + k * 55, 0.08); render(); },
        );
        ctx.shape(bar, "rect", { x: bx, y: barBaseY - bh, width: 20, height: bh, rx: 4, fill: isTone ? "var(--cx-amber)" : "var(--cx-blue)", opacity: isTone ? 1 : 0.65 });
        ctx.shape(drawLayer, "text", { x: bx + 10, y: barBaseY + 18, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cx-ink)" }, String(k));
      }

      const ang = (-2 * Math.PI * binK) / N;
      setStatus(ctx, `Tone at bin k=${binK} lights up twiddle ω_${N}^${binK} and FFT peak ${binK}!`, "good");
      addReadout(ctx, [
        ["Signal Bin k", `k = ${binK}`, "var(--cx-amber)"],
        ["Twiddle ω_N^k", fmtComplex(Math.cos(ang), Math.sin(ang)), "var(--cx-mint)"],
        ["FFT Peak |X[k]|", fmt(spec.mag[binK] || 0, 3), "var(--cx-blue)"],
        ["Complexity", "O(N log N) butterfly"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Bin k=1", () => { binK = 1; ctx.sfx.tone(295, 0.08); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Bin k=3", () => { binK = 3; ctx.sfx.tone(405, 0.08); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Bin k=5", () => { binK = 5; ctx.sfx.tone(515, 0.08); render(); }, { className: "cx-btn-amber" }),
      ctx.btn("Bin k=7", () => { binK = 7; ctx.sfx.tone(625, 0.08); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  S.registerUnit("complex_numbers", "u5-dynamics-geometric-analysis", [
    {
      id: "riemann-sphere-proj",
      tier: "ms",
      icon: "🌐",
      title: "Riemann Sphere Projection",
      prompt: "Aim light rays from the North Pole N = ∞ onto the unit sphere and plane!",
      speech: {
        en: "Shine stereographic rays from the North Pole infinity through the unit sphere down onto the complex plane!",
        fr: "Projette des rayons depuis le pôle Nord infini à travers la sphère unité jusqu’au plan complexe !",
        zh: "从代表无穷远的北极发出球极投影光线，穿过单位球面落到复平面上！",
        yue: "由代表無窮遠嘅北極發出球極投影光線，穿過單位球面落到複平面上面！",
      },
      biggerIdea: {
        summary: "Where does infinity live? Wrap the entire infinite complex plane snugly around a round globe! A laser beam from the North Pole hits every point on the plane—except the North Pole itself, which becomes the single point ∞.",
        formula: "P(X,Y,Z) = (2x/(r²+1), 2y/(r²+1), (r²−1)/(r²+1))\nr² = x² + y² = |z|²",
        note: "Stereographic projection is conformal and compactifies ℂ into the Riemann sphere ℂ̂ = ℂ ∪ {∞}.",
      },
      mount: mountRiemannSphere,
    },
    {
      id: "schwarz-reflection-harmonic",
      tier: "ms",
      icon: "🦋",
      title: "Schwarz Reflection & Harmonics",
      prompt: "Drag the upper-plane probe to mirror holomorphic arcs across ℝ and inspect u ⊥ v contours!",
      speech: {
        en: "Drag z in the upper half-plane! Whenever a function is real on the real axis, reflecting z mirrors f(z) across the horizontal axis!",
        fr: "Déplace z dans le demi-plan supérieur ! Si f est réelle sur l’axe réel, la symétrie de Schwarz prolonge f par conjugaison !",
        zh: "在上半平面拖动 z！当函数在实轴上取实值时，施瓦茨反射原理通过共轭将其镜像延拓到下半平面！",
        yue: "喺上半平面拖動 z！當函數喺實軸取實數值，施瓦茨反射原理就用共軛鏡像延拓落下半平面！",
      },
      biggerIdea: {
        summary: "If a holomorphic map sends the real line straight onto the real line, it mirrors seamlessly across the axis via f(z̄) = conj(f(z)). Its real and imaginary level curves u = const and v = const always cross at crisp 90° angles!",
        formula: "f(z̄) = conj(f(z)),   ∇²u = ∇²v = 0,   ∇u · ∇v = 0",
        note: "Harmonic conjugates u and v satisfy Laplace's equation in 2D electrostatics and fluid flow.",
      },
      mount: mountSchwarzReflection,
    },
    {
      id: "analytic-continuation-disks",
      tier: "ms",
      icon: "🔗",
      title: "Analytic Continuation Chain",
      prompt: "Drag overlapping convergence disks around the pole z = −1 to continue the Taylor germ!",
      speech: {
        en: "Drag overlapping Taylor disks around the pole at minus one! Each overlap passes the analytic baton forward!",
        fr: "Déplace les disques de convergence autour du pôle en moins un pour prolonger la série de Taylor !",
        zh: "绕着奇点负一拖动重叠的收敛圆盘！只要圆盘相交，解析延拓就能一棒接一棒地走出去！",
        yue: "圍住奇點負一拖動重疊嘅收斂圓盤！只要圓盤有重疊，解析延拓就可以一棒接一棒行出去！",
      },
      biggerIdea: {
        summary: "A power series centered at 0 stops dead at the nearest pole z = −1, so its disk has radius 1. Yet by re-expanding inside an overlapping disk D₁, we step right past radius 1 and uniquely continue the function around the pole!",
        formula: "f₁(z) = f₂(z) on D₁ ∩ D₂ ≠ ∅  ⇒  unique analytic extension",
        note: "Because holomorphic functions are rigid (Identity Theorem), continuation along a path is unique.",
      },
      mount: mountAnalyticContinuation,
    },
    {
      id: "mandelbrot-orbit-tracer",
      tier: "ms",
      icon: "🌌",
      title: "Mandelbrot Orbit Tracer",
      prompt: "Drag seed c into bulbs and filaments to see orbits dance or shoot off to ∞!",
      speech: {
        en: "Drag seed c over the Mandelbrot set and watch the orbit spiral inside a bulb or escape past two!",
        fr: "Fais glisser la graine c sur l’ensemble de Mandelbrot et observe l’orbite rester piégée ou s’échapper !",
        zh: "在曼德勃罗集合上拖动种子 c，观察迭代轨道是留在螺旋芽里还是逃逸到无穷远！",
        yue: "喺曼德勃羅集合上面拖動種子 c，睇下迭代軌道係留喺入面定係逃逸到無窮遠！",
      },
      biggerIdea: {
        summary: "Start at zero, square it, add your secret seed c, and repeat forever! For dark seeds inside the Mandelbrot sea, the bouncing dots stay safely bounded; just outside the shoreline, the dots fling outward past radius 2 toward infinity.",
        formula: "z₀ = 0,   z_{k+1} = z_k² + c\nc ∈ M  ⟺  sup_k |z_k| ≤ 2",
        note: "Each circular bulb attached to the main cardioid corresponds to a stable periodic orbit of period p.",
      },
      mount: mountMandelbrotOrbit,
    },
    {
      id: "dirichlet-gamma-strips",
      tier: "ms",
      icon: "📊",
      title: "Gamma & Reflection Strips",
      prompt: "Drag s = σ + it in the strip to spot Γ(s) poles and test Euler's reflection identity!",
      speech: {
        en: "Drag s across the complex strip! Gamma interpolates factorials and obeys Euler's reflection law across one half!",
        fr: "Déplace s dans la bande critique ! La fonction Gamma prolonge la factorielle et obéit à la formule de réflexion d’Euler !",
        zh: "在复带域中拖动 s！伽马函数把阶乘延拓到复平面，并满足优美的欧拉反射公式！",
        yue: "喺複帶域拖動 s！伽馬函數將階乘延拓去複平面，仲滿足歐拉反射公式！",
      },
      biggerIdea: {
        summary: "The Gamma function Γ(s) turns integer factorials (n−1)! into a smooth meromorphic function across ℂ with simple poles at 0, −1, −2, … and satisfies Euler's mirror symmetry Γ(s)Γ(1−s) = π/sin(πs)!",
        formula: "Γ(n) = (n − 1)!,   Γ(s)Γ(1 − s) = π / sin(πs)",
        note: "Notice that at s = 1/2, reflection instantly gives Γ(1/2)² = π ⇒ Γ(1/2) = √π.",
      },
      mount: mountGammaStrips,
    },
    {
      id: "blaschke-disk-automorphisms",
      tier: "ms",
      icon: "💿",
      title: "Blaschke Disk Automorphisms",
      prompt: "Drag zeros a₁, a₂ inside the unit disk and watch B(z) map ∂𝔻 onto ∂𝔻 twice!",
      speech: {
        en: "Drag both zeros inside the unit disk! Every Blaschke product keeps the boundary circle exact while winding around it!",
        fr: "Déplace les deux zéros dans le disque unité ! Le produit de Blaschke envoie le cercle unité exactement sur lui-même !",
        zh: "在单位圆盘里拖动两个零点！布拉施克乘积既把单位圆盘映回自身，又让边界绕圆周转两圈！",
        yue: "喺單位圓盤入面拖動兩個零點！布拉施克乘積將單位圓盤映返去自己，邊界仲繞轉兩圈！",
      },
      biggerIdea: {
        summary: "A single Möbius factor (z − a)/(1 − āz) rotates and slides points inside the unit disk while keeping the unit circle |z| = 1 fixed. Multiplying two factors creates a 2-to-1 inner map with zeros at a₁ and a₂!",
        formula: "B(z) = ∏_{k=1}^m (z − a_k)/(1 − ā_k z),   |a_k| < 1",
        note: "Blaschke products are the fundamental building blocks of bounded analytic functions in Hardy space H^∞.",
      },
      mount: mountBlaschkeDisk,
    },
    {
      id: "schwarz-christoffel-polygons",
      tier: "ms",
      icon: "🔷",
      title: "Schwarz-Christoffel Polygons",
      prompt: "Drag real-axis pre-vertices to bend the upper half-plane into a sharp polygonal corner!",
      speech: {
        en: "Pick a corner angle and slide pre-vertex x one! The Schwarz-Christoffel integral folds the flat real line into a sharp polygon corner!",
        fr: "Choisis l’angle et glisse le pré-sommet x₁ ! L’application de Schwarz-Christoffel plie l’axe réel en un coin polygonal !",
        zh: "选择转角并拖动原像点 x₁！施瓦茨-克里斯托费尔映射把平直的实轴折叠成多边形尖角！",
        yue: "揀好轉角同拖動點 x₁！施瓦茨-克里斯托費爾映射將平直實軸摺成多邊形尖角！",
      },
      biggerIdea: {
        summary: "How do you map the smooth upper half-plane onto a polygon with sharp corners? Raise (z − x_k) to power α_k − 1 in the derivative f′(z): passing x_k on the real axis bends the boundary direction cleanly by (1 − α_k)π!",
        formula: "f′(z) = C · ∏ (z − x_k)^{α_k − 1}",
        note: "This conformal corner map solves electrostatics and potential flow in polygonal channels.",
      },
      mount: mountSchwarzChristoffel,
    },
    {
      id: "fft-twiddle-factors",
      tier: "ms",
      icon: "🎛️",
      title: "FFT Twiddle Roots of Unity",
      prompt: "Tap frequency bins and inspect ω_N^k twiddle rotations powering the Cooley-Tukey FFT!",
      speech: {
        en: "Tap a frequency bin or twiddle root! Fast Fourier transforms spin samples around roots of unity in N log N steps!",
        fr: "Touche un pic de fréquence ou une racine de l’unité ! La transformée de Fourier rapide tourne autour des facteurs de phase !",
        zh: "点击频谱柱或旋转因子！快速傅里叶变换正是用单位根的旋转对称性把复杂度降到 N log N！",
        yue: "撳頻譜柱或者旋轉因子！快速傅里葉變換就係用單位根嘅旋轉對稱性加速到 N log N！",
      },
      biggerIdea: {
        summary: "Why is the Fast Fourier Transform fast? The twiddle factors ω_N^k = e^{−2πik/N} are regular N-th roots of unity whose mirror symmetries let an N-point transform split recursively into two half-size transforms!",
        formula: "X[k] = Σ_{n=0}^{N−1} x[n] ω_N^{nk},   ω_N = e^{−2πi/N}",
        note: "Every Wi-Fi radio, MP3 decoder, and MRI scanner relies on complex roots of unity.",
      },
      mount: mountFftTwiddle,
    },
  ]);
})();
