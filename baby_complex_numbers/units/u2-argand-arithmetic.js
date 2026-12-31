/* Unit 2 (Ages 7–12): Argand Plane & Complex Arithmetic — 8 interactive chapters. */
(() => {
  const S = window.StemStudio;
  const C = window.StemEngines.common;
  const L = window.ComplexLab;
  const { clamp, fmt, fmtComplex, wrapCtx, setStatus, makeClickable, moveHandle, addReadout, ctrlRow, drawArrow, drawArcPath, drawPlane } = L;

  // 2.1: Argand Coordinates a + bi
  function mountArgandCoordinates(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Argand coordinate plane with draggable z and quadrant readout", "0 0 640 400");
    ctx.stage.append(svg);

    let re = 3.0;
    let im = 2.0;
    const ox = 320;
    const oy = 200;
    const sc = 38;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zHandle = ctx.handle(handleLayer, ox + re * sc, oy - im * sc, {
      color: "var(--cx-mint)",
      r: 12,
      hitR: 25,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag point z across the four Argand quadrants" },
      onDrag: {
        onMove: (px, py) => {
          re = clamp(Math.round(((px - ox) / sc) * 2) / 2, -6.5, 6.5);
          im = clamp(Math.round(((oy - py) / sc) * 2) / 2, -4.0, 4.0);
          ctx.sfx.tone(240 + Math.hypot(re, im) * 35, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 7, 4.3);

      const zx = ox + re * sc;
      const zy = oy - im * sc;
      ctx.shape(drawLayer, "rect", {
        x: Math.min(ox, zx),
        y: Math.min(oy, zy),
        width: Math.abs(zx - ox),
        height: Math.abs(zy - oy),
        fill: "var(--cx-mint-fill)",
        stroke: "none",
      });
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: zx, y2: oy, stroke: "var(--cx-blue)", "stroke-width": 3.5 });
      ctx.shape(drawLayer, "line", { x1: zx, y1: oy, x2: zx, y2: zy, stroke: "var(--cx-coral)", "stroke-width": 3.5 });
      drawArrow(ctx, drawLayer, ox, oy, zx, zy, "var(--cx-mint)", 4.5);
      moveHandle(zHandle, zx, zy, "var(--cx-mint)");

      if (C) {
        C.callout(ctx, drawLayer, clamp(zx + (re >= 0 ? 52 : -52), 86, 554), clamp(zy - 24, 30, 366), `(${fmt(re, 1)}, ${fmt(im, 1)}) = ${fmtComplex(re, im, 1)}`, {
          bg: "var(--cx-panel)",
          stroke: "var(--cx-mint)",
          color: "var(--cx-ink)",
          fontSize: 12,
        });
      }

      const quad = re > 0 && im > 0 ? "Quadrant I (+, +)"
        : re < 0 && im > 0 ? "Quadrant II (−, +)"
        : re < 0 && im < 0 ? "Quadrant III (−, −)"
        : re > 0 && im < 0 ? "Quadrant IV (+, −)"
        : im === 0 ? "Real Axis" : "Imaginary Axis";

      setStatus(ctx, `${quad}: Re(z) = ${fmt(re, 1)}, Im(z) = ${fmt(im, 1)}`, "");
      addReadout(ctx, [
        ["Complex z", fmtComplex(re, im, 1), "var(--cx-mint)"],
        ["Re(z) / Im(z)", `${fmt(re, 1)} / ${fmt(im, 1)}`],
        ["Location", quad, "var(--cx-blue)"],
        ["Modulus |z|", fmt(Math.hypot(re, im), 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Q1: 3+2i", () => { re = 3; im = 2; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Q2: −3+2i", () => { re = -3; im = 2; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Q3: −3−2i", () => { re = -3; im = -2; ctx.sfx.pop(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn("Q4: 3−2i", () => { re = 3; im = -2; ctx.sfx.pop(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 2.2: Complex Addition Parallelograms
  function mountAdditionParallelograms(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Parallelogram diagonals z + w and z - w on the Argand plane", "0 0 640 400");
    ctx.stage.append(svg);

    let zRe = 2.5;
    let zIm = 1.0;
    let wRe = 1.0;
    let wIm = 2.0;
    let showDiff = true;

    const ox = 320;
    const oy = 200;
    const sc = 36;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zH = ctx.handle(handleLayer, ox + zRe * sc, oy - zIm * sc, {
      color: "var(--cx-mint)",
      r: 12,
      hitR: 25,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag first vector z" },
      onDrag: {
        onMove: (px, py) => {
          zRe = clamp(Math.round(((px - ox) / sc) * 2) / 2, -4.0, 4.0);
          zIm = clamp(Math.round(((oy - py) / sc) * 2) / 2, -2.5, 2.5);
          ctx.sfx.tone(240 + Math.hypot(zRe, zIm) * 45, 0.04);
          render();
        },
      },
    });

    const wH = ctx.handle(handleLayer, ox + wRe * sc, oy - wIm * sc, {
      color: "var(--cx-blue)",
      r: 12,
      hitR: 25,
      label: "w",
      attrs: { "aria-label": "Drag second vector w" },
      onDrag: {
        onMove: (px, py) => {
          wRe = clamp(Math.round(((px - ox) / sc) * 2) / 2, -4.0, 4.0);
          wIm = clamp(Math.round(((oy - py) / sc) * 2) / 2, -2.5, 2.5);
          ctx.sfx.tone(300 + Math.hypot(wRe, wIm) * 45, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 7, 4.5);

      const sRe = zRe + wRe;
      const sIm = zIm + wIm;
      const dRe = zRe - wRe;
      const dIm = zIm - wIm;

      const zx = ox + zRe * sc, zy = oy - zIm * sc;
      const wx = ox + wRe * sc, wy = oy - wIm * sc;
      const sx = ox + clamp(sRe, -8, 8) * sc, sy = oy - clamp(sIm, -4.8, 4.8) * sc;

      ctx.shape(drawLayer, "polygon", {
        points: `${ox},${oy} ${zx.toFixed(1)},${zy.toFixed(1)} ${sx.toFixed(1)},${sy.toFixed(1)} ${wx.toFixed(1)},${wy.toFixed(1)}`,
        fill: "var(--cx-blue-fill)",
        stroke: "var(--cx-grid)",
        "stroke-width": 1.6,
        "stroke-dasharray": "5 4",
      });

      drawArrow(ctx, drawLayer, ox, oy, zx, zy, "var(--cx-mint)", 4);
      drawArrow(ctx, drawLayer, ox, oy, wx, wy, "var(--cx-blue)", 4);
      drawArrow(ctx, drawLayer, ox, oy, sx, sy, "var(--cx-amber)", 4.8);
      if (showDiff) {
        drawArrow(ctx, drawLayer, wx, wy, zx, zy, "var(--cx-coral)", 3.5, "6 4");
      }

      moveHandle(zH, zx, zy, "var(--cx-mint)");
      moveHandle(wH, wx, wy, "var(--cx-blue)");

      const lhs = (sRe * sRe + sIm * sIm) + (dRe * dRe + dIm * dIm);
      setStatus(ctx, `Sum z+w = ${fmtComplex(sRe, sIm, 1)} | Diff z−w = ${fmtComplex(dRe, dIm, 1)}`, "");
      addReadout(ctx, [
        ["Sum z + w", fmtComplex(sRe, sIm, 1), "var(--cx-amber)"],
        ["Diff z − w", fmtComplex(dRe, dIm, 1), "var(--cx-coral)"],
        ["|z+w|²+|z−w|²", fmt(lhs, 1)],
        ["2(|z|²+|w|²)", fmt(2 * (zRe * zRe + zIm * zIm + wRe * wRe + wIm * wIm), 1)],
      ]);
    }

    const diffChips = ctx.chipGroup(
      [
        ["both", "Show z−w Diagonal"],
        ["sum", "Sum Only"],
      ],
      "both",
      (v) => { showDiff = v === "both"; render(); },
    );
    ctrlRow(ctx, [diffChips]);
    ctrlRow(ctx, [
      ctx.btn("Orthogonal 2+i, −1+2i", () => { zRe = 2; zIm = 1; wRe = -1; wIm = 2; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Reset", () => { zRe = 2.5; zIm = 1; wRe = 1; wIm = 2; ctx.sfx.pop(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 2.3 (preserved existing): Conjugate Mirror z̄
  function mountConjugateMirror(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Conjugate reflection across the real axis", "0 0 640 400");
    ctx.stage.append(svg);

    let re = 2.0;
    let im = 1.5;
    let mode = "mirror";

    const ox = 320;
    const oy = 200;
    const sc = 38;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zHandle = ctx.handle(handleLayer, ox + re * sc, oy - im * sc, {
      color: "var(--cx-mint)",
      r: 12,
      hitR: 25,
      label: "z",
      pulse: true,
      attrs: { "aria-label": "Drag z above or below the real-axis mirror" },
      onDrag: {
        onMove: (px, py) => {
          const snap = (v, lo, hi) => clamp(Math.round(v * 4) / 4, lo, hi);
          re = snap((px - ox) / sc, -3.25, 3.25);
          im = snap((oy - py) / sc, -3.25, 3.25);
          ctx.sfx.tone(280 + Math.abs(im) * 70, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 7, 4, { unitCircle: true });

      ctx.shape(drawLayer, "line", {
        x1: ox - 7 * sc, y1: oy, x2: ox + 7 * sc, y2: oy,
        stroke: "var(--cx-violet)", "stroke-width": 3.5, opacity: 0.75,
      });

      const zx = ox + re * sc;
      const zy = oy - im * sc;
      const zbx = ox + re * sc;
      const zby = oy + im * sc;

      ctx.shape(drawLayer, "line", {
        x1: zx, y1: zy, x2: zbx, y2: zby,
        stroke: "var(--cx-violet)", "stroke-width": 2, "stroke-dasharray": "5 4",
      });

      drawArrow(ctx, drawLayer, ox, oy, zx, zy, "var(--cx-mint)", 4.5);
      drawArrow(ctx, drawLayer, ox, oy, zbx, zby, "var(--cx-coral)", 4.5);
      ctx.shape(drawLayer, "circle", { cx: zbx, cy: zby, r: 7, fill: "var(--cx-coral)" });
      ctx.shape(drawLayer, "text", {
        x: zbx + 14, y: zby + (im >= 0 ? 15 : -8),
        "font-size": 14, "font-weight": 800, fill: "var(--cx-coral)",
      }, "z̄");

      const sumRe = 2 * re;
      const normSq = re * re + im * im;

      if (mode === "sum") {
        const sx = ox + sumRe * sc;
        ctx.shape(drawLayer, "line", {
          x1: zx, y1: zy, x2: sx, y2: oy,
          stroke: "var(--cx-coral)", "stroke-width": 2.5, "stroke-dasharray": "6 4",
        });
        drawArrow(ctx, drawLayer, ox, oy, sx, oy, "var(--cx-amber)", 5);
        ctx.shape(drawLayer, "circle", { cx: sx, cy: oy, r: 7, fill: "var(--cx-amber)" });
        ctx.shape(drawLayer, "text", {
          x: sx, y: oy - 14, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cx-amber)",
        }, `2a = ${fmt(sumRe)}`);
      } else if (mode === "product") {
        const prodClamped = clamp(normSq, 0, 6.8);
        const px = ox + prodClamped * sc;
        drawArrow(ctx, drawLayer, ox, oy, px, oy, "var(--cx-amber)", 5);
        ctx.shape(drawLayer, "circle", { cx: px, cy: oy, r: 7, fill: "var(--cx-amber)" });
        ctx.shape(drawLayer, "text", {
          x: px, y: oy - 14, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cx-amber)",
        }, `|z|² = ${fmt(normSq)}`);
      }

      moveHandle(zHandle, zx, zy, "var(--cx-mint)");

      if (mode === "sum") setStatus(ctx, `z + z̄ = ${fmt(sumRe)} (imaginary parts cancel!)`, "good");
      else if (mode === "product") setStatus(ctx, `z·z̄ = ${fmt(normSq)} + 0i (always real & ≥ 0!)`, "good");
      else setStatus(ctx, `Mirror flips +bi to −bi across the real axis!`, "");

      addReadout(ctx, [
        ["z = a + bi", fmtComplex(re, im), "var(--cx-mint)"],
        ["Conjugate z̄", fmtComplex(re, -im), "var(--cx-coral)"],
        ["Sum z + z̄ = 2a", `${fmt(sumRe)} + 0.00i`, "var(--cx-amber)"],
        ["Product z·z̄", `${fmt(normSq)} = |z|²`, "var(--cx-violet)"],
      ]);
    }

    const modeChips = ctx.chipGroup(
      [
        ["mirror", "Mirror"],
        ["sum", "z + z̄ = 2a"],
        ["product", "z·z̄ = |z|²"],
      ],
      mode,
      (val) => { mode = val; render(); },
    );
    ctrlRow(ctx, [modeChips]);
    ctrlRow(ctx, [
      ctx.btn("2 + 1.5i", () => { re = 2; im = 1.5; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("−1.5 + 2i", () => { re = -1.5; im = 2; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Pure 2i", () => { re = 0; im = 2; ctx.sfx.chime(); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  // 2.4 (preserved existing): Multiply: Stretch & Spin
  function mountStretchAndSpin(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Multiplying two complex numbers stretches lengths and adds angles", "0 0 640 400");
    ctx.stage.append(svg);

    let r1 = 1.4;
    let deg1 = 30;
    let r2 = 1.3;
    let deg2 = 45;

    const ox = 320;
    const oy = 200;
    const sc = 36;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function dragPolar(px, py) {
      const dx = (px - ox) / sc;
      const dy = (oy - py) / sc;
      const r = clamp(Math.round(Math.hypot(dx, dy) * 10) / 10, 0.5, 2.0);
      const deg = (Math.round((((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360) / 5) * 5) % 360;
      return [r, deg];
    }

    const h1 = ctx.handle(handleLayer, ox, oy, {
      color: "var(--cx-mint)",
      r: 12,
      hitR: 25,
      label: "1",
      pulse: true,
      attrs: { "aria-label": "Drag first complex arrow z1" },
      onDrag: {
        onMove: (px, py) => {
          [r1, deg1] = dragPolar(px, py);
          ctx.sfx.tone(240 + deg1 * 0.8, 0.04);
          render();
        },
      },
    });

    const h2 = ctx.handle(handleLayer, ox, oy, {
      color: "var(--cx-blue)",
      r: 12,
      hitR: 25,
      label: "2",
      attrs: { "aria-label": "Drag second complex arrow z2" },
      onDrag: {
        onMove: (px, py) => {
          [r2, deg2] = dragPolar(px, py);
          ctx.sfx.tone(300 + deg2 * 0.8, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 5, 4.2, { unitCircle: true });
      for (const rad of [2, 3, 4]) {
        ctx.shape(drawLayer, "circle", {
          cx: ox, cy: oy, r: rad * sc, fill: "none", stroke: "var(--cx-grid)", "stroke-width": 1,
        });
      }

      const t1 = (deg1 * Math.PI) / 180;
      const t2 = (deg2 * Math.PI) / 180;
      const z1x = ox + r1 * Math.cos(t1) * sc;
      const z1y = oy - r1 * Math.sin(t1) * sc;
      const z2x = ox + r2 * Math.cos(t2) * sc;
      const z2y = oy - r2 * Math.sin(t2) * sc;

      const rProd = r1 * r2;
      const degProd = (deg1 + deg2) % 360;
      const tp = ((deg1 + deg2) * Math.PI) / 180;
      const px = ox + rProd * Math.cos(tp) * sc;
      const py = oy - rProd * Math.sin(tp) * sc;

      if (deg1 > 0) {
        ctx.shape(drawLayer, "path", { d: drawArcPath(ox, oy, 24, 0, deg1), fill: "none", stroke: "var(--cx-mint)", "stroke-width": 3 });
      }
      if (deg2 > 0) {
        ctx.shape(drawLayer, "path", { d: drawArcPath(ox, oy, 32, deg1, deg1 + deg2), fill: "none", stroke: "var(--cx-blue)", "stroke-width": 3, "stroke-dasharray": "4 3" });
      }

      drawArrow(ctx, drawLayer, ox, oy, z1x, z1y, "var(--cx-mint)", 4);
      drawArrow(ctx, drawLayer, ox, oy, z2x, z2y, "var(--cx-blue)", 4);
      drawArrow(ctx, drawLayer, ox, oy, px, py, "var(--cx-amber)", 5);
      ctx.shape(drawLayer, "circle", { cx: px, cy: py, r: 7, fill: "var(--cx-amber)" });
      ctx.shape(drawLayer, "text", {
        x: px + (Math.cos(tp) >= 0 ? 12 : -12),
        y: py + (Math.sin(tp) >= 0 ? -10 : 16),
        "text-anchor": Math.cos(tp) >= 0 ? "start" : "end",
        "font-size": 13, "font-weight": 800, fill: "var(--cx-amber)",
      }, "z₁·z₂");

      moveHandle(h1, z1x, z1y, "var(--cx-mint)");
      moveHandle(h2, z2x, z2y, "var(--cx-blue)");

      setStatus(ctx, `Lengths ${fmt(r1, 2)}×${fmt(r2, 2)}=${fmt(rProd)}, Angles ${deg1}°+${deg2}°=${degProd}°`, "");

      addReadout(ctx, [
        ["z₁ (r₁∠θ₁)", `${fmt(r1, 2)} ∠ ${deg1}°`, "var(--cx-mint)"],
        ["z₂ (r₂∠θ₂)", `${fmt(r2, 2)} ∠ ${deg2}°`, "var(--cx-blue)"],
        ["Product r₁·r₂", `${fmt(rProd)} ∠ ${degProd}°`, "var(--cx-amber)"],
        ["Cartesian z₁·z₂", fmtComplex(rProd * Math.cos(tp), rProd * Math.sin(tp))],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Spin z₂ +30°", () => { deg2 = (deg2 + 30) % 360; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("× i (1∠90°)", () => { r2 = 1.0; deg2 = 90; ctx.sfx.pop(); render(); }, { className: "cx-btn-sky" }),
    ]);

    ctrlRow(ctx, [
      ctx.btn("Unit Circle", () => { r1 = 1.0; r2 = 1.0; deg1 = 45; deg2 = 60; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Cancel Angle", () => { r2 = clamp(1 / Math.max(0.5, r1), 0.5, 2.0); deg2 = (360 - deg1) % 360; ctx.sfx.win(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 2.5: Modulus |z| Circles & Triangle Inequality
  function mountModulusCircles(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Modulus circle |z - z0| = R and triangle inequality |z1 + z2| <= |z1| + |z2|", "0 0 640 400");
    ctx.stage.append(svg);

    let z0Re = -1.0, z0Im = 0.5;
    let zRe = 1.5, zIm = 2.0;
    const ox = 320, oy = 200, sc = 40;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const cH = ctx.handle(handleLayer, ox + z0Re * sc, oy - z0Im * sc, {
      color: "var(--cx-blue)", r: 12, hitR: 25, label: "z₀",
      attrs: { "aria-label": "Drag circle center z0" },
      onDrag: {
        onMove: (px, py) => {
          z0Re = clamp(Math.round(((px - ox) / sc) * 4) / 4, -4.5, 4.5);
          z0Im = clamp(Math.round(((oy - py) / sc) * 4) / 4, -3.0, 3.0);
          ctx.sfx.tone(240 + Math.hypot(z0Re, z0Im) * 40, 0.04);
          render();
        },
      },
    });

    const zH = ctx.handle(handleLayer, ox + zRe * sc, oy - zIm * sc, {
      color: "var(--cx-amber)", r: 12, hitR: 25, label: "z", pulse: true,
      attrs: { "aria-label": "Drag point z on the modulus circle" },
      onDrag: {
        onMove: (px, py) => {
          zRe = clamp(Math.round(((px - ox) / sc) * 4) / 4, -4.5, 4.5);
          zIm = clamp(Math.round(((oy - py) / sc) * 4) / 4, -3.0, 3.0);
          ctx.sfx.tone(300 + Math.hypot(zRe, zIm) * 40, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 6.5, 4.2);

      const cx = ox + z0Re * sc, cy = oy - z0Im * sc;
      const zx = ox + zRe * sc, zy = oy - zIm * sc;
      const diffRe = zRe - z0Re, diffIm = zIm - z0Im;
      const R = Math.hypot(diffRe, diffIm);
      const rPx = R * sc;

      ctx.shape(drawLayer, "circle", {
        cx, cy, r: Math.max(2, rPx),
        fill: "var(--cx-blue-fill)", stroke: "var(--cx-blue)", "stroke-width": 2.4, "stroke-dasharray": "5 4",
      });
      // Triangle 0 -> z0 -> z -> 0
      drawArrow(ctx, drawLayer, ox, oy, cx, cy, "var(--cx-blue)", 3.5);
      drawArrow(ctx, drawLayer, cx, cy, zx, zy, "var(--cx-coral)", 3.5);
      drawArrow(ctx, drawLayer, ox, oy, zx, zy, "var(--cx-amber)", 4.2);

      moveHandle(cH, cx, cy, "var(--cx-blue)");
      moveHandle(zH, zx, zy, "var(--cx-amber)");

      const magZ0 = Math.hypot(z0Re, z0Im);
      const magZ = Math.hypot(zRe, zIm);
      const aligned = Math.abs((magZ0 + R) - magZ) < 0.06;
      setStatus(ctx, aligned ? "Collinear rays! |z| = |z₀| + |z−z₀| equality holds!" : `|z − z₀| = ${fmt(R)} · |z| ≤ |z₀| + |z−z₀|`, aligned ? "good" : "");

      addReadout(ctx, [
        ["Center z₀", fmtComplex(z0Re, z0Im), "var(--cx-blue)"],
        ["Radius |z − z₀|", fmt(R), "var(--cx-coral)"],
        ["Modulus |z|", fmt(magZ), "var(--cx-amber)"],
        ["|z₀| + |z − z₀|", fmt(magZ0 + R)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Origin Circle (z₀=0)", () => { z0Re = 0; z0Im = 0; zRe = 2; zIm = 1.5; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("3-4-5 Right", () => { z0Re = 0; z0Im = 0; zRe = 3; zIm = 4; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("Align Triangle", () => { z0Re = 1; z0Im = 1; zRe = 2.5; zIm = 2.5; ctx.sfx.pop(); render(); }, { className: "cx-btn-amber" }),
    ]);

    render();
  }

  // 2.6: Square Roots of Negatives
  function mountSquareRootsNegatives(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Square roots of real number a hopping onto the imaginary axis when a < 0", "0 0 640 400");
    ctx.stage.append(svg);

    let a = -4.0;
    const ox = 320, oy = 200, sc = 28;
    const trkY = 342;
    const trkX1 = 100, trkX2 = 540;
    const toTrkX = (val) => trkX1 + ((val + 9) / 18) * (trkX2 - trkX1);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const aHandle = ctx.handle(handleLayer, toTrkX(a), trkY, {
      color: "var(--cx-amber)", r: 12, hitR: 26, label: "a", pulse: true,
      attrs: { "aria-label": "Drag real number a from -9 to +9" },
      onDrag: {
        onMove: (px) => {
          a = clamp(Math.round((((px - trkX1) / (trkX2 - trkX1)) * 18 - 9) * 4) / 4, -9, 9);
          ctx.sfx.tone(240 + (a + 9) * 20, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy - 22, sc, 9.5, 4.2);
      const pOy = oy - 22;

      // Target marker a on real axis
      const ax = ox + a * sc;
      ctx.shape(drawLayer, "circle", { cx: ax, cy: pOy, r: 8, fill: "var(--cx-amber)" });
      ctx.shape(drawLayer, "text", { x: ax, y: pOy - 14, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cx-amber)" }, `a=${fmt(a, 1)}`);

      const s = Math.sqrt(Math.abs(a));
      let rootLabel;
      if (a >= 0) {
        const r1x = ox + s * sc, r2x = ox - s * sc;
        ctx.shape(drawLayer, "circle", { cx: r1x, cy: pOy, r: 9, fill: "var(--cx-mint)" });
        ctx.shape(drawLayer, "circle", { cx: r2x, cy: pOy, r: 9, fill: "var(--cx-mint)" });
        rootLabel = a === 0 ? "0" : `±${fmt(s, 2)}`;
        setStatus(ctx, `a ≥ 0: Roots sit horizontally on the real road (${rootLabel})`, "");
      } else {
        const r1y = pOy - s * sc, r2y = pOy + s * sc;
        drawArrow(ctx, drawLayer, ox, pOy, ox, r1y, "var(--cx-violet)", 4);
        drawArrow(ctx, drawLayer, ox, pOy, ox, r2y, "var(--cx-coral)", 4);
        ctx.shape(drawLayer, "circle", { cx: ox, cy: r1y, r: 9, fill: "var(--cx-violet)" });
        ctx.shape(drawLayer, "circle", { cx: ox, cy: r2y, r: 9, fill: "var(--cx-coral)" });
        rootLabel = `±${fmt(s, 2)}i`;
        setStatus(ctx, `a < 0: Roots rotate 90° onto ±i axis (${rootLabel})!`, "good");
      }

      // Slider track for a
      ctx.shape(drawLayer, "line", { x1: trkX1, y1: trkY, x2: trkX2, y2: trkY, stroke: "var(--cx-grid)", "stroke-width": 7, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "text", { x: trkX1 - 14, y: trkY + 4, "text-anchor": "end", "font-size": 12, "font-weight": 800, fill: "var(--cx-muted)" }, "−9");
      ctx.shape(drawLayer, "text", { x: trkX2 + 14, y: trkY + 4, "text-anchor": "start", "font-size": 12, "font-weight": 800, fill: "var(--cx-muted)" }, "+9");
      moveHandle(aHandle, toTrkX(a), trkY, "var(--cx-amber)");

      addReadout(ctx, [
        ["Equation", `z² = ${fmt(a, 2)}`, "var(--cx-amber)"],
        ["Square Roots z", rootLabel, a < 0 ? "var(--cx-violet)" : "var(--cx-mint)"],
        ["Check z²", `${fmt(a, 2)} + 0.00i`],
        ["Axis", a < 0 ? "Imaginary Axis (±bi)" : "Real Axis (±a)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("z² = −1 (±i)", () => { a = -1; ctx.sfx.win(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn("z² = −4 (±2i)", () => { a = -4; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("z² = −9 (±3i)", () => { a = -9; ctx.sfx.chime(); render(); }, { className: "cx-btn-amber" }),
      ctx.btn("z² = +4 (±2)", () => { a = 4; ctx.sfx.pop(); render(); }, { className: "cx-btn-mint" }),
    ]);

    render();
  }

  // 2.7: Gaussian Integer Lattice Z[i]
  function mountGaussianLattice(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Gaussian integer lattice Z[i] showing z, w, and z times w", "0 0 640 400");
    ctx.stage.append(svg);

    let z = [2, 1];
    let w = [2, -1];
    let picking = "z";
    const ox = 320, oy = 200, sc = 28;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const clickLayer = ctx.shape(svg, "g", {});

    function render() {
      drawLayer.replaceChildren();
      clickLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 9, 6);

      const prod = L.cMul(z, w);
      for (let a = -8; a <= 8; a++) {
        for (let b = -5; b <= 5; b++) {
          const gx = ox + a * sc;
          const gy = oy - b * sc;
          const isZ = a === z[0] && b === z[1];
          const isW = a === w[0] && b === w[1];
          const isP = a === prod[0] && b === prod[1];
          const dot = makeClickable(
            ctx.shape(clickLayer, "g", {}),
            `Pick ${a}${b >= 0 ? "+" : ""}${b}i`,
            () => {
              if (picking === "z") z = [a, b];
              else w = [a, b];
              ctx.sfx.tone(240 + (a * a + b * b) * 14, 0.05);
              render();
            },
          );
          ctx.shape(dot, "circle", { cx: gx, cy: gy, r: 12, fill: "transparent" });
          ctx.shape(dot, "circle", {
            cx: gx, cy: gy,
            r: isP ? 7 : (isZ || isW) ? 6.5 : 3,
            fill: isP ? "var(--cx-amber)" : isZ ? "var(--cx-mint)" : isW ? "var(--cx-blue)" : "var(--cx-muted)",
            opacity: (isP || isZ || isW) ? 1 : 0.45,
          });
        }
      }

      drawArrow(ctx, drawLayer, ox, oy, ox + z[0] * sc, oy - z[1] * sc, "var(--cx-mint)", 3.5);
      drawArrow(ctx, drawLayer, ox, oy, ox + w[0] * sc, oy - w[1] * sc, "var(--cx-blue)", 3.5);
      if (Math.abs(prod[0]) <= 9 && Math.abs(prod[1]) <= 6) {
        drawArrow(ctx, drawLayer, ox, oy, ox + prod[0] * sc, oy - prod[1] * sc, "var(--cx-amber)", 4.5);
      }

      const nz = L.cAbs2(z);
      const nw = L.cAbs2(w);
      const np = L.cAbs2(prod);
      setStatus(ctx, `(${fmtComplex(z[0], z[1], 0)})·(${fmtComplex(w[0], w[1], 0)}) = ${fmtComplex(prod[0], prod[1], 0)}`, np === 5 ? "good" : "");

      addReadout(ctx, [
        ["Gaussian z", `${fmtComplex(z[0], z[1], 0)} (N=${nz})`, "var(--cx-mint)"],
        ["Gaussian w", `${fmtComplex(w[0], w[1], 0)} (N=${nw})`, "var(--cx-blue)"],
        ["Product z·w", fmtComplex(prod[0], prod[1], 0), "var(--cx-amber)"],
        ["Norm N(z·w)", `${np} = ${nz}×${nw}`],
      ]);
    }

    const pickChips = ctx.chipGroup(
      [
        ["z", "Tap sets z"],
        ["w", "Tap sets w"],
      ],
      picking,
      (v) => { picking = v; render(); },
    );
    ctrlRow(ctx, [pickChips]);
    ctrlRow(ctx, [
      ctx.btn("Split 5=(2+i)(2−i)", () => { z = [2, 1]; w = [2, -1]; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("Split 13=(3+2i)(3−2i)", () => { z = [3, 2]; w = [3, -2]; ctx.sfx.chime(); render(); }, { className: "cx-btn-sky" }),
    ]);

    render();
  }

  // 2.8: Spiral Staircases z^n
  function mountSpiralStaircases(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Powers z, z^2, ..., z^n spiraling inward, on unit circle, or outward", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 1.15;
    let deg = 38;
    let maxPow = 7;

    const ox = 320, oy = 200, sc = 56;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const zH = ctx.handle(handleLayer, ox, oy, {
      color: "var(--cx-mint)", r: 12, hitR: 25, label: "z", pulse: true,
      attrs: { "aria-label": "Drag base complex number z" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / sc;
          const dy = (oy - py) / sc;
          r = clamp(Math.round(Math.hypot(dx, dy) * 20) / 20, 0.55, 1.35);
          deg = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360);
          ctx.sfx.tone(240 + r * 140, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawPlane(ctx, drawLayer, ox, oy, sc, 5, 3.3, { unitCircle: true });

      const th = (deg * Math.PI) / 180;
      const pts = [[ox + sc, oy]];
      let zPow = [1, 0];
      const base = [r * Math.cos(th), r * Math.sin(th)];
      for (let k = 1; k <= maxPow; k++) {
        zPow = L.cMul(zPow, base);
        const px = clamp(ox + zPow[0] * sc, 24, 616);
        const py = clamp(oy - zPow[1] * sc, 24, 376);
        pts.push([px, py, k, zPow]);
      }

      ctx.shape(drawLayer, "polyline", {
        points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
        fill: "none",
        stroke: r > 1.02 ? "var(--cx-coral)" : r < 0.98 ? "var(--cx-blue)" : "var(--cx-mint)",
        "stroke-width": 2.6,
      });

      for (let i = 1; i < pts.length; i++) {
        const [px, py, k] = pts[i];
        ctx.shape(drawLayer, "circle", { cx: px, cy: py, r: 5.5, fill: "var(--cx-amber)", stroke: "var(--cx-panel)", "stroke-width": 1.4 });
        if (i <= 5) {
          ctx.shape(drawLayer, "text", { x: px + 9, y: py - 7, "font-size": 11, "font-weight": 800, fill: "var(--cx-ink)" }, `z^${k}`);
        }
      }

      const zx = ox + base[0] * sc;
      const zy = oy - base[1] * sc;
      drawArrow(ctx, drawLayer, ox, oy, zx, zy, "var(--cx-mint)", 4);
      moveHandle(zH, zx, zy, "var(--cx-mint)");

      setStatus(
        ctx,
        Math.abs(r - 1) <= 0.02 ? "|z| = 1: Powers stay on the unit circle!" : r > 1 ? `|z| = ${fmt(r)} > 1: Spiral climbs outward!` : `|z| = ${fmt(r)} < 1: Spiral shrinks to 0!`,
        Math.abs(r - 1) <= 0.02 ? "good" : "",
      );
      addReadout(ctx, [
        ["Base z", `${fmt(r)} ∠ ${deg}°`, "var(--cx-mint)"],
        ["Highest zⁿ", `n=${maxPow} → |zⁿ|=${fmt(Math.pow(r, maxPow))}`, "var(--cx-amber)"],
        ["Angle n·θ", `${(maxPow * deg) % 360}°`],
        ["Orbit Fate", Math.abs(r - 1) <= 0.02 ? "On Circle" : r > 1 ? "Escapes ∞" : "Decays → 0"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("|z|<1 Shrink", () => { r = 0.85; deg = 45; ctx.sfx.whoosh(); render(); }, { className: "cx-btn-sky" }),
      ctx.btn("|z|=1 Circle", () => { r = 1.0; deg = 45; ctx.sfx.win(); render(); }, { className: "cx-btn-mint" }),
      ctx.btn("|z|>1 Climb", () => { r = 1.18; deg = 38; ctx.sfx.chime(); render(); }, { className: "cx-btn-amber" }),
    ]);

    ctrlRow(ctx, [
      ctx.btn("− Power", () => { maxPow = clamp(maxPow - 1, 2, 10); ctx.sfx.pop(); render(); }, { className: "cx-btn-violet" }),
      ctx.btn("+ Power", () => { maxPow = clamp(maxPow + 1, 2, 10); ctx.sfx.pop(); render(); }, { className: "cx-btn-violet" }),
    ]);

    render();
  }

  S.registerUnit("complex_numbers", "u2-argand-arithmetic", [
    {
      id: "argand-coordinates",
      tier: "7-12",
      icon: "📍",
      title: "Argand Coordinates a + bi",
      prompt: "Drag point z across all four quadrants to read its real and imaginary coordinates!",
      speech: {
        en: "Drag z into all four quadrants! Watch the real part measure sideways and the imaginary part measure height!",
        fr: "Fais glisser z dans les quatre quadrants ! La partie réelle mesure l’horizontale et la partie imaginaire la hauteur !",
        zh: "把 z 拖到四个象限里！实部表示横向位置，虚部表示纵向高度！",
        yue: "將 z 拖入四個象限！實部代表橫向位置，虛部代表縱向高度！",
      },
      biggerIdea: {
        summary: "Jean-Robert Argand realized we can draw every complex number a + bi as a single point (a, b) on a flat coordinate map: real numbers run left-right and imaginary numbers run up-down.",
        formula: "z = a + bi  ↔  (Re(z), Im(z)) = (a, b)",
        note: "Two complex numbers are equal if and only if both their real and imaginary parts match.",
      },
      mount: mountArgandCoordinates,
    },
    {
      id: "complex-addition-parallelograms",
      tier: "7-12",
      icon: "🔷",
      title: "Addition Parallelograms",
      prompt: "Drag z and w to reshape the parallelogram and compare z + w with z − w!",
      speech: {
        en: "Drag z and w to stretch the parallelogram! One diagonal shows z plus w and the other shows z minus w!",
        fr: "Déplace z et w pour déformer le parallélogramme : une diagonale donne z + w et l’autre z − w !",
        zh: "拖动 z 和 w 改变平行四边形！两条对角线分别对应 z+w 和 z−w！",
        yue: "拖動 z 同 w 改變平行四邊形！兩條對角線分別係 z+w 同 z−w！",
      },
      biggerIdea: {
        summary: "Adding two complex arrows forms a parallelogram whose main diagonal from zero is z + w. The cross-diagonal connecting their tips is the difference z − w!",
        formula: "|z + w|² + |z − w|² = 2(|z|² + |w|²)",
        note: "This parallelogram identity links complex distance straight to Euclidean geometry.",
      },
      mount: mountAdditionParallelograms,
    },
    {
      id: "conjugate-mirror",
      tier: "7-12",
      icon: "✨",
      title: "Conjugate Mirror z̄",
      prompt: "Peek into the real-axis mirror! Watch imaginary twins cancel.",
      speech: {
        en: "Look into the real-axis mirror! Adding z and its mirror z-bar cancels the imaginary height.",
        fr: "Regarde dans le miroir de l’axe réel ! Additionner z et son conjugué annule la partie imaginaire.",
        zh: "照照实轴镜子！把 z 和它的共轭复数相加，虚部就会抵消成实数！",
        yue: "照下實軸鏡！將 z 同佢嘅共軛複數相加，虛部就會抵銷變返實數！",
      },
      biggerIdea: {
        summary: "Flipping a complex number across the horizontal real road gives its twin, called the conjugate z̄. When the twin and original meet by adding, their up-and-down parts cancel completely; when they multiply, their opposite spins cancel!",
        formula: "z̄ = a − bi\nz + z̄ = 2a ∈ ℝ\nz · z̄ = a² + b² = |z|²",
        note: "Multiplying a denominator by its conjugate turns complex division into simple real division.",
      },
      mount: mountConjugateMirror,
    },
    {
      id: "stretch-and-spin",
      tier: "7-12",
      icon: "🌀",
      title: "Multiply: Stretch & Spin",
      prompt: "Drag both arrows and watch multiplication stretch lengths and add angles!",
      speech: {
        en: "Multiply two complex arrows: their lengths multiply and their turning angles add together!",
        fr: "Multiplie deux flèches complexes : leurs longueurs se multiplient et leurs angles s’additionnent !",
        zh: "两个复数相乘，长度要相乘，旋转的角度则相加！",
        yue: "兩個複數相乘，長度會相乘，轉動嘅角度就會相加！",
      },
      biggerIdea: {
        summary: "Addition slides arrows tip-to-tail, while multiplication is a stretch-and-spin machine. If one arrow stretches by r₁ and turns by θ₁, and the second stretches by r₂ and turns by θ₂, doing both multiplies the stretches and adds the turns!",
        formula: "(r₁∠θ₁) · (r₂∠θ₂) = (r₁r₂)∠(θ₁ + θ₂)",
        note: "Since i = 1∠90°, multiplying any complex number by i adds 90° without changing its length.",
      },
      mount: mountStretchAndSpin,
    },
    {
      id: "modulus-circles",
      tier: "7-12",
      icon: "⭕",
      title: "Modulus |z| Circles",
      prompt: "Drag center z₀ and point z to trace |z − z₀| = R and test the triangle inequality!",
      speech: {
        en: "Drag the circle center and point z! The straight path to z is never longer than taking two triangle steps!",
        fr: "Déplace le centre et le point z ! Le chemin direct n’est jamais plus long que la somme des deux côtés !",
        zh: "拖动圆心和点 z！三角形的第三边 |z| 永远不会超过另外两条边之和！",
        yue: "拖動圓心同點 z！三角形第三條邊 |z| 永遠唔會長過另外兩條邊相加！",
      },
      biggerIdea: {
        summary: "The equation |z − z₀| = R draws a perfect circle of radius R centered at z₀. Connecting 0, z₀, and z forms a triangle whose direct shortcut can never beat the two-step detour.",
        formula: "|z₁ + z₂| ≤ |z₁| + |z₂|\n|z − z₀| = √((x − x₀)² + (y − y₀)²)",
        note: "Equality holds if and only if z₀ and z − z₀ point along the exact same ray.",
      },
      mount: mountModulusCircles,
    },
    {
      id: "square-roots-of-negatives",
      tier: "7-12",
      icon: "🌱",
      title: "Square Roots of Negatives",
      prompt: "Slide a below zero and watch √a step sideways onto the ±i axis!",
      speech: {
        en: "Slide a below zero! Square roots do not vanish—they rotate ninety degrees onto the imaginary axis!",
        fr: "Glisse a sous zéro ! Les racines carrées ne disparaissent pas : elles pivotent de quatre-vingt-dix degrés sur l’axe imaginaire !",
        zh: "把 a 拖到零的左边！负数也有平方根，只是转了九十度落在虚轴上！",
        yue: "將 a 拖到零左邊！負數都有平方根，只係轉咗九十度落喺虛軸上面！",
      },
      biggerIdea: {
        summary: "On the real line, squaring any non-zero number is positive, so negative numbers seem rootless. In the complex plane, a 90° turn squared gives a 180° flip—meaning (±i√|a|)² = −|a|!",
        formula: "√(−a) = ±i√a   (a > 0)",
        note: "Every non-zero complex number has exactly two opposite square roots.",
      },
      mount: mountSquareRootsNegatives,
    },
    {
      id: "gaussian-integer-lattice",
      tier: "7-12",
      icon: "🧱",
      title: "Gaussian Integer Lattice",
      prompt: "Multiply Gaussian integers on ℤ[i] and see norms N(z·w) = N(z)N(w)!",
      speech: {
        en: "Tap grid dots in the Gaussian integers! Multiplying two lattice dots always lands cleanly on another lattice dot!",
        fr: "Touche des points du réseau des entiers de Gauss ! Leur produit reste toujours sur le réseau !",
        zh: "点击高斯整数网格上的点！两个格点相乘一定会落在新的整格点上！",
        yue: "撳高斯整數網格上面嘅點！兩個格點相乘一定會落喺另一個格點上！",
      },
      biggerIdea: {
        summary: "Gaussian integers a + bi with whole numbers a and b form a chessboard lattice where you can add, subtract, and multiply without ever leaving the grid. Ordinary prime 5 splits into (2+i)(2−i) here!",
        formula: "ℤ[i] = {a + bi : a, b ∈ ℤ}\nN(z·w) = N(z)·N(w),  N(a + bi) = a² + b²",
        note: "Fermat's sum-of-two-squares theorem comes directly from factoring in ℤ[i].",
      },
      mount: mountGaussianLattice,
    },
    {
      id: "spiral-staircases-zn",
      tier: "7-12",
      icon: "🗼",
      title: "Spiral Staircases zⁿ",
      prompt: "Drag base z inside, on, or outside the unit circle and step powers z, z², z³, …!",
      speech: {
        en: "Drag base z inside or outside the circle! Powers spiral inward when length is under one and climb outward above one!",
        fr: "Déplace la base z à l’intérieur ou à l’extérieur du cercle unité et observe l’escalier en spirale des puissances !",
        zh: "把底数 z 拖到单位圆里面或外面！看看幂次 z 的 n 次方怎样旋转爬升或向内收敛！",
        yue: "將底數 z 拖到單位圓入面或者出面！睇下次方點樣螺旋向外升或者向內縮！",
      },
      biggerIdea: {
        summary: "Each multiply by z adds the same turning angle and multiplies the distance by |z|. That turns simple powers z, z², z³, … into a geometric spiral staircase!",
        formula: "zⁿ = rⁿ ∠ (nθ)   (where z = r ∠ θ)",
        note: "Only the unit circle |z| = 1 balances neither growing nor shrinking.",
      },
      mount: mountSpiralStaircases,
    },
  ]);
})();
