/* Unit 3 (High School): 3D Surfaces, Partials, Gradients, Double Integrals & Polar Wedges (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMvKit;
  const { clamp, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, drawGrid, drawArrow, placeLabel, drawSidePanel, isoProj, marchingContours } = K;

  // 3.1: 3D Surfaces & Cross-Sections
  function mountSurfaces3DCrossSections(ctx) {
    const svg = ctx.svg("Isometric 3D surface wireframe with live cross-section slice curve", "0 0 640 400");
    ctx.stage.append(svg);

    let surfId = "parab"; // "parab", "saddle", "wave"
    let sliceVal = 0.6;
    let sliceAxis = "y";

    const f3 = (x, y) => {
      if (surfId === "parab") return 3.4 - 0.35 * (x * x + y * y);
      if (surfId === "saddle") return 1.8 + 0.38 * (x * x - y * y);
      return 1.8 + 1.1 * Math.sin(x * 1.1) * Math.cos(y * 1.1);
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const sliceX = 500;
    const trackY = 290;
    const sliceHandle = ctx.handle(handleLayer, sliceX + sliceVal * 40, trackY, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "c", pulse: true,
      attrs: { "aria-label": "Drag cross-section slice parameter c" },
      onDrag: {
        onMove: (mx) => {
          sliceVal = Math.round(clamp((mx - sliceX) / 40, -2, 2) * 10) / 10;
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 18, 22, 344, 356, "3D Surface z = f(x, y)");

      const ox = 190, oy = 252;
      const iso = (x, y, z) => isoProj(x, y, z, ox, oy, 46, 30);

      // Wireframe mesh u, v in [-2, 2]
      const N = 8;
      for (let i = 0; i <= N; i++) {
        const u = -2 + (4 * i) / N;
        const ptsX = [], ptsY = [];
        for (let j = 0; j <= 16; j++) {
          const v = -2 + (4 * j) / 16;
          ptsX.push(iso(u, v, f3(u, v)));
          ptsY.push(iso(v, u, f3(v, u)));
        }
        ctx.shape(drawLayer, "polyline", {
          points: ptsX.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
          fill: "none", stroke: "var(--mv-svg-green)", "stroke-opacity": "0.52", "stroke-width": 1.4,
        });
        ctx.shape(drawLayer, "polyline", {
          points: ptsY.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
          fill: "none", stroke: "var(--mv-svg-blue)", "stroke-opacity": "0.45", "stroke-width": 1.4,
        });
      }

      // Highlighted 3D slice curve
      const slice3D = [];
      const slice2D = [];
      for (let k = 0; k <= 32; k++) {
        const t = -2 + (4 * k) / 32;
        const z = sliceAxis === "y" ? f3(t, sliceVal) : f3(sliceVal, t);
        slice3D.push(sliceAxis === "y" ? iso(t, sliceVal, z) : iso(sliceVal, t, z));
        slice2D.push([t, z]);
      }
      ctx.shape(drawLayer, "polyline", {
        points: slice3D.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
        fill: "none", stroke: "var(--mv-svg-coral)", "stroke-width": 4, "stroke-linecap": "round",
      });

      // Right panel: 2D cross-section & parameter rail
      drawSidePanel(ctx, drawLayer, 376, 22, 246, 356, `2D Slice (${sliceAxis} = ${fmt(sliceVal, 1)})`);
      const px2 = (t) => 500 + t * 44;
      const py2 = (z) => 222 - z * 24;
      ctx.shape(drawLayer, "line", { x1: px2(-2), y1: py2(0), x2: px2(2), y2: py2(0), stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "polyline", {
        points: slice2D.map(([t, z]) => `${px2(t).toFixed(1)},${py2(z).toFixed(1)}`).join(" "),
        fill: "none", stroke: "var(--mv-svg-coral)", "stroke-width": 3.5, "stroke-linecap": "round",
      });

      // Parameter slider rail (SVG handle only)
      ctx.shape(drawLayer, "line", { x1: sliceX - 80, y1: trackY, x2: sliceX + 80, y2: trackY, stroke: "var(--mv-svg-grid)", "stroke-width": 6, "stroke-linecap": "round" });
      placeLabel(ctx, drawLayer, sliceX, 336, `Drag c = ${fmt(sliceVal, 1)} along rail`, "var(--mv-svg-muted)", "middle", 11.5);

      const zMid = sliceAxis === "y" ? f3(0, sliceVal) : f3(sliceVal, 0);
      moveHandle(sliceHandle, sliceX + sliceVal * 40, trackY);

      ctx.status(`3D ${surfId} surface · Slice ${sliceAxis} = ${fmt(sliceVal, 1)} · Mid z = ${fmt(zMid, 2)}`);
      addReadout(ctx, [
        ["Surface", surfId === "parab" ? "Paraboloid" : surfId === "saddle" ? "Saddle" : "Wave"],
        ["Slice Plane", `${sliceAxis} = ${fmt(sliceVal, 1)}`, "var(--mv-svg-coral)"],
        ["Center z", fmt(zMid, 2), "var(--mv-svg-green)"],
      ]);
    }

    const sChips = ctx.chipGroup([["parab", "⛰️ Bowl/Dome"], ["saddle", "🐴 Saddle"], ["wave", "🌊 Wave"]], surfId, (v) => { surfId = v; render(); });
    const aChips = ctx.chipGroup([["y", "Slice y = c"], ["x", "Slice x = c"]], sliceAxis, (v) => { sliceAxis = v; render(); });
    ctx.controls.append(sChips, aChips);

    render();
  }

  // 3.2 (Preserved): Partial Slopes ∂f/∂x & ∂f/∂y
  function mountPartialSlopesXY(ctx) {
    const svg = ctx.svg("Contour map with East ∂f/∂x and North ∂f/∂y tangent sticks", "0 0 640 400");
    ctx.stage.append(svg);

    let surface = "dome", x = 1.0, y = -0.8;
    const ox = 176, cy = 200, sc = 48;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    function evalF(xv, yv) {
      if (surface === "dome") return 4 - 0.35 * (xv * xv + yv * yv);
      if (surface === "wave") return 2 + 1.4 * Math.sin(xv) * Math.cos(yv);
      return 1.2 + 0.35 * xv * xv + 0.25 * yv * yv + 0.4 * xv - 0.3 * yv;
    }

    function partials(xv, yv) {
      if (surface === "dome") return [-0.7 * xv, -0.7 * yv];
      if (surface === "wave") return [1.4 * Math.cos(xv) * Math.cos(yv), -1.4 * Math.sin(xv) * Math.sin(yv)];
      return [0.7 * xv + 0.4, 0.5 * yv - 0.3];
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const probe = ctx.handle(handleLayer, px(x), py(y), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "🧭", pulse: true,
      attrs: { "aria-label": "Drag point to measure partial derivatives" },
      onDrag: {
        onMove: (mx, my) => {
          x = clamp((mx - ox) / sc, -2.4, 2.4);
          y = clamp((cy - my) / sc, -2.4, 2.4);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      if (surface === "dome" || surface === "bowl") {
        const cx0 = surface === "dome" ? 0 : -0.4 / 0.7;
        const cy0 = surface === "dome" ? 0 : 0.3 / 0.5;
        [0.6, 1.2, 1.8, 2.4].forEach((r, idx) => {
          ctx.shape(drawLayer, "ellipse", {
            cx: px(cx0), cy: py(cy0), rx: r * sc, ry: r * sc * (surface === "dome" ? 1 : 1.15),
            fill: "var(--mv-svg-green-fill)", "fill-opacity": String(0.16 - idx * 0.03),
            stroke: "var(--mv-svg-green)", "stroke-opacity": "0.55", "stroke-width": 1.4,
          });
        });
      } else {
        for (const [cx0, cy0, col] of [[Math.PI / 2, 0, "var(--mv-svg-green)"], [-Math.PI / 2, 0, "var(--mv-svg-blue)"]]) {
          [0.5, 1.0].forEach((r) => {
            ctx.shape(drawLayer, "circle", { cx: px(cx0), cy: py(cy0), r: r * sc, fill: "none", stroke: col, "stroke-opacity": "0.55", "stroke-width": 1.5 });
          });
        }
      }

      ctx.shape(drawLayer, "line", { x1: px(-2.4), y1: py(y), x2: px(2.4), y2: py(y), stroke: "var(--mv-svg-amber-stroke)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "line", { x1: px(x), y1: py(-2.4), x2: px(x), y2: py(2.4), stroke: "var(--mv-svg-blue)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      const f0 = evalF(x, y);
      const [fx, fy] = partials(x, y);

      const pX = 344, pW = 272;
      drawSidePanel(ctx, drawLayer, pX, 26, pW, 166, `East Slice (y fixed) · ∂f/∂x = ${fmt(fx, 2)}`);
      const sx1 = (v) => pX + pW / 2 + v * 46;
      const sy1 = (zv) => 154 - clamp(zv, -1, 5) * 20;
      const xPts = [];
      for (let i = -24; i <= 24; i++) { const xv = (i / 24) * 2.4; xPts.push([sx1(xv), sy1(evalF(xv, y))]); }
      ctx.shape(drawLayer, "polyline", { points: xPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "line", { x1: sx1(x - 0.8), y1: sy1(f0 - 0.8 * fx), x2: sx1(x + 0.8), y2: sy1(f0 + 0.8 * fx), stroke: "var(--mv-svg-amber-stroke)", "stroke-width": 3.5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "circle", { cx: sx1(x), cy: sy1(f0), r: 5.5, fill: "var(--mv-svg-coral)" });

      drawSidePanel(ctx, drawLayer, pX, 206, pW, 166, `North Slice (x fixed) · ∂f/∂y = ${fmt(fy, 2)}`);
      const sy2 = (zv) => 334 - clamp(zv, -1, 5) * 20;
      const yPts = [];
      for (let i = -24; i <= 24; i++) { const yv = (i / 24) * 2.4; yPts.push([sx1(yv), sy2(evalF(x, yv))]); }
      ctx.shape(drawLayer, "polyline", { points: yPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 2.5 });
      ctx.shape(drawLayer, "line", { x1: sx1(y - 0.8), y1: sy2(f0 - 0.8 * fy), x2: sx1(y + 0.8), y2: sy2(f0 + 0.8 * fy), stroke: "var(--mv-svg-blue)", "stroke-width": 3.5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "circle", { cx: sx1(y), cy: sy2(f0), r: 5.5, fill: "var(--mv-svg-coral)" });

      moveHandle(probe, px(x), py(y));

      ctx.status(`∂f/∂x = ${fmt(fx, 2)} (East) · ∂f/∂y = ${fmt(fy, 2)} (North)`);
      addReadout(ctx, [
        ["Point (x, y)", `(${fmt(x, 2)}, ${fmt(y, 2)})`],
        ["East ∂f/∂x", fmt(fx, 2), "var(--mv-svg-amber)"],
        ["North ∂f/∂y", fmt(fy, 2), "var(--mv-svg-blue)"],
        ["Height f", fmt(f0, 2)],
      ]);
    }

    const surfChips = ctx.chipGroup([["dome", "⛰️ Dome"], ["wave", "🌊 Wave"], ["bowl", "🥣 Tilted Bowl"]], surface, (v) => { surface = v; render(); });
    ctx.controls.append(surfChips);
    ctrlRow(ctx, [
      ctx.btn("⚖️ Zero East Slope", () => { x = surface === "wave" ? 0 : surface === "dome" ? 0 : -0.4 / 0.7; ctx.sfx.chime(); render(); }, { className: "mv-btn-amber" }),
      ctx.btn("↺ Reset", () => { x = 1.0; y = -0.8; surface = "dome"; surfChips.setValue("dome"); ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 3.3: Gradient ∇f Perpendicular to Contours
  function mountGradientPerpContours(ctx) {
    const svg = ctx.svg("Gradient vector perpendicular to contour tangent with right-angle marker", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 1.2, y = 0.8;
    let fieldId = "ellipse"; // "ellipse", "hyper", "cubic"

    const ox = 186, cy = 200, sc = 50;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const evalF = (xv, yv) => {
      if (fieldId === "ellipse") return 0.5 * xv * xv + 1.2 * yv * yv;
      if (fieldId === "hyper") return xv * xv - yv * yv + 2.5;
      return 2.5 + 0.4 * xv * xv * xv - 1.1 * xv + 0.8 * yv * yv;
    };
    const gradF = (xv, yv) => {
      if (fieldId === "ellipse") return [xv, 2.4 * yv];
      if (fieldId === "hyper") return [2 * xv, -2 * yv];
      return [1.2 * xv * xv - 1.1, 1.6 * yv];
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const probe = ctx.handle(handleLayer, px(x), py(y), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "P", pulse: true,
      attrs: { "aria-label": "Drag probe across contour lines" },
      onDrag: {
        onMove: (mx, my) => {
          x = clamp((mx - ox) / sc, -2.3, 2.3);
          y = clamp((cy - my) / sc, -2.3, 2.3);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      marchingContours(ctx, drawLayer, evalF, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.4, xMax: 2.4, yMin: -2.4, yMax: 2.4,
        levels: [0.5, 1.2, 2.0, 2.9, 3.8, 4.8], N: 32,
      });
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      const fVal = evalF(x, y);
      // Draw highlighted active level curve passing through (x, y)
      marchingContours(ctx, drawLayer, evalF, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.4, xMax: 2.4, yMin: -2.4, yMax: 2.4,
        levels: [fVal], colors: ["var(--mv-svg-coral)"], N: 36, strokeWidth: 2.6,
      });

      const [gx, gy] = gradF(x, y);
      const mag = Math.hypot(gx, gy);
      let dot = 0;
      if (mag > 0.06) {
        const nx = gx / mag, ny = gy / mag;
        const tx = -ny, ty = nx;
        dot = gx * tx + gy * ty;

        // Tangent line along contour
        ctx.shape(drawLayer, "line", {
          x1: px(x - 1.2 * tx), y1: py(y - 1.2 * ty),
          x2: px(x + 1.2 * tx), y2: py(y + 1.2 * ty),
          stroke: "var(--mv-svg-violet)", "stroke-width": 3, "stroke-dasharray": "6 4",
        });
        // Right-angle box
        const s = 0.24;
        const b1 = [px(x + s * nx), py(y + s * ny)];
        const b2 = [px(x + s * (nx + tx)), py(y + s * (ny + ty))];
        const b3 = [px(x + s * tx), py(y + s * ty)];
        ctx.shape(drawLayer, "polyline", {
          points: `${b1[0].toFixed(1)},${b1[1].toFixed(1)} ${b2[0].toFixed(1)},${b2[1].toFixed(1)} ${b3[0].toFixed(1)},${b3[1].toFixed(1)}`,
          fill: "none", stroke: "var(--mv-svg-ink)", "stroke-width": 2,
        });
        // Gradient arrow
        drawArrow(ctx, drawLayer, px(x), py(y), px(x + nx * 1.1), py(y + ny * 1.1), "var(--mv-svg-amber-stroke)", { width: 4.5 });
      }

      drawSidePanel(ctx, drawLayer, 368, 42, 248, 316, "Orthogonality Proof");
      placeLabel(ctx, drawLayer, 492, 118, `f(x, y) = ${fmt(fVal, 2)}`, "var(--mv-svg-coral)", "middle", 13);
      placeLabel(ctx, drawLayer, 492, 162, `∇f = (${fmt(gx, 2)}, ${fmt(gy, 2)})`, "var(--mv-svg-amber)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 492, 204, "Tangent T ∥ contour", "var(--mv-svg-violet)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 492, 252, `∇f · T = ${fmt(dot, 3)}`, "var(--mv-svg-green)", "middle", 14);
      placeLabel(ctx, drawLayer, 492, 302, "Angle = 90.0° always!", "var(--mv-svg-ink)", "middle", 12.5);

      moveHandle(probe, px(x), py(y));
      ctx.status(`∇f · T = ${fmt(dot, 3)} · Gradient meets contour at 90°!`, "good");
      addReadout(ctx, [
        ["Level f", fmt(fVal, 2), "var(--mv-svg-coral)"],
        ["Gradient ∇f", `(${fmt(gx, 2)}, ${fmt(gy, 2)})`, "var(--mv-svg-amber)"],
        ["Dot ∇f · T", "0.000 (90°)", "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["ellipse", "⭕ Ellipses"], ["hyper", "✖️ Saddle"], ["cubic", "〰️ Cubic"]], fieldId, (v) => { fieldId = v; render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("↺ Reset Probe", () => { x = 1.2; y = 0.8; ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 3.4 (Preserved): Tangent Plane Linearization
  function mountTangentPlaneZoom(ctx) {
    const svg = ctx.svg("Curved surface compared with its flat tangent plane under magnification", "0 0 640 400");
    ctx.stage.append(svg);

    const x0 = 1.0, y0 = 0.7;
    let dx = 0.65, dy = 0.5, zoom = 1;

    const evalF = (x, y) => 1.8 + 0.38 * x * x + 0.28 * y * y - 0.14 * x * y;
    const f0 = evalF(x0, y0);
    const fx0 = 0.76 * x0 - 0.14 * y0;
    const fy0 = 0.56 * y0 - 0.14 * x0;
    const evalL = (x, y) => f0 + fx0 * (x - x0) + fy0 * (y - y0);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const boxOx = 478, boxOy = 165, boxSc = 82;
    const sampleHandle = ctx.handle(handleLayer, boxOx + dx * boxSc, boxOy - dy * boxSc, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "P", pulse: true,
      attrs: { "aria-label": "Drag sample offset from tangent point" },
      onDrag: {
        onMove: (mx, my) => {
          dx = clamp((mx - boxOx) / boxSc, -1.1, 1.1);
          dy = clamp((boxOy - my) / boxSc, -1.1, 1.1);
          render();
        },
      },
    });

    function projIso(u, v, w, scaleIso = 72) {
      return [186 + (u - v) * scaleIso * 0.92, 236 + (u + v) * scaleIso * 0.44 - w * scaleIso * 0.78];
    }

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 20, 24, 330, 352, `3D Local Patch · Zoom ${zoom}×`);

      const span = 1.2 / zoom, N = 6;
      for (let i = 0; i <= N; i++) {
        const uNorm = -1 + (2 * i) / N;
        const ptsSurf = [], ptsTan = [];
        for (let j = 0; j <= N; j++) {
          const vNorm = -1 + (2 * j) / N;
          const x = x0 + uNorm * span, y = y0 + vNorm * span;
          ptsSurf.push(projIso(uNorm, vNorm, clamp((evalF(x, y) - f0) * zoom, -1.6, 1.6)));
          ptsTan.push(projIso(uNorm, vNorm, clamp((evalL(x, y) - f0) * zoom, -1.6, 1.6)));
        }
        ctx.shape(drawLayer, "polyline", { points: ptsTan.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-amber-stroke)", "stroke-opacity": "0.55", "stroke-width": 1.4 });
        ctx.shape(drawLayer, "polyline", { points: ptsSurf.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 2 });
      }
      for (let j = 0; j <= N; j++) {
        const vNorm = -1 + (2 * j) / N;
        const ptsSurf = [], ptsTan = [];
        for (let i = 0; i <= N; i++) {
          const uNorm = -1 + (2 * i) / N;
          const x = x0 + uNorm * span, y = y0 + vNorm * span;
          ptsSurf.push(projIso(uNorm, vNorm, clamp((evalF(x, y) - f0) * zoom, -1.6, 1.6)));
          ptsTan.push(projIso(uNorm, vNorm, clamp((evalL(x, y) - f0) * zoom, -1.6, 1.6)));
        }
        ctx.shape(drawLayer, "polyline", { points: ptsTan.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-amber-stroke)", "stroke-opacity": "0.55", "stroke-width": 1.4 });
        ctx.shape(drawLayer, "polyline", { points: ptsSurf.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 2 });
      }

      const [bx, by] = projIso(0, 0, 0);
      ctx.shape(drawLayer, "circle", { cx: bx, cy: by, r: 5.5, fill: "var(--mv-svg-blue)" });

      const uSample = clamp(dx / span, -1.1, 1.1), vSample = clamp(dy / span, -1.1, 1.1);
      const fVal = evalF(x0 + dx, y0 + dy), lVal = evalL(x0 + dx, y0 + dy), err = Math.abs(fVal - lVal);
      const [sxPt, syPt] = projIso(uSample, vSample, clamp((fVal - f0) * zoom, -1.6, 1.6));
      const [lxPt, lyPt] = projIso(uSample, vSample, clamp((lVal - f0) * zoom, -1.6, 1.6));

      ctx.shape(drawLayer, "line", { x1: sxPt, y1: syPt, x2: lxPt, y2: lyPt, stroke: "var(--mv-svg-coral)", "stroke-width": 3 });
      ctx.shape(drawLayer, "circle", { cx: sxPt, cy: syPt, r: 5, fill: "var(--mv-svg-green)" });
      ctx.shape(drawLayer, "circle", { cx: lxPt, cy: lyPt, r: 5, fill: "var(--mv-svg-amber-stroke)" });
      placeLabel(ctx, drawLayer, 185, 358, "Green = Curved f · Gold = Tangent Plane L", "var(--mv-svg-muted)", "middle", 11);

      drawSidePanel(ctx, drawLayer, 366, 24, 254, 352, "Sample Offset (Δx, Δy)");
      drawGrid(ctx, drawLayer, { ox: boxOx, oy: boxOy, sx: boxSc, sy: boxSc, xMin: -1, xMax: 1, yMin: -1, yMax: 1, showLabels: false });
      const r = Math.hypot(dx, dy);
      ctx.shape(drawLayer, "circle", { cx: boxOx, cy: boxOy, r: Math.min(92, r * boxSc), fill: "var(--mv-svg-blue-fill)", stroke: "var(--mv-svg-blue)", "stroke-dasharray": "4 4", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "circle", { cx: boxOx, cy: boxOy, r: 5, fill: "var(--mv-svg-blue)" });
      ctx.shape(drawLayer, "line", { x1: boxOx, y1: boxOy, x2: boxOx + dx * boxSc, y2: boxOy - dy * boxSc, stroke: "var(--mv-svg-coral)", "stroke-width": 2.5 });

      const errBarW = clamp((err / 0.6) * 190, 2, 190);
      ctx.shape(drawLayer, "rect", { x: 398, y: 314, width: 190, height: 14, rx: 7, fill: "var(--mv-svg-grid)" });
      ctx.shape(drawLayer, "rect", { x: 398, y: 314, width: errBarW, height: 14, rx: 7, fill: err < 0.03 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)" });
      placeLabel(ctx, drawLayer, 493, 350, `|f − L| = ${fmt(err, 4)} (shrinks as r²)`, "var(--mv-svg-ink)", "middle", 11.5);

      moveHandle(sampleHandle, boxOx + dx * boxSc, boxOy - dy * boxSc);

      ctx.status(`Zoom ${zoom}× · Error |f − L| = ${fmt(err, 4)} (r = ${fmt(r, 2)})`, err < 0.02 ? "good" : "");
      addReadout(ctx, [
        ["Curved f(x,y)", fmt(fVal, 3), "var(--mv-svg-green)"],
        ["Plane L(x,y)", fmt(lVal, 3), "var(--mv-svg-amber)"],
        ["Error |f−L|", fmt(err, 4), "var(--mv-svg-coral)"],
        ["Distance r", fmt(r, 2)],
      ]);
    }

    const zoomChips = ctx.chipGroup([["1", "1×"], ["2", "2×"], ["4", "4×"], ["8", "8×"]], "1", (v) => {
      zoom = Number(v);
      const span = 1.2 / zoom;
      dx = clamp(dx, -span, span);
      dy = clamp(dy, -span, span);
      render();
    });
    ctx.controls.append(zoomChips);
    ctrlRow(ctx, [
      ctx.btn("🔎 Halve Step (r/2)", () => { dx *= 0.5; dy *= 0.5; ctx.sfx.chime(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Reset", () => { dx = 0.65; dy = 0.5; zoom = 1; zoomChips.setValue("1"); ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 3.5 (Preserved): Directional Derivative Compass
  function mountDirectionalDerivativeCompass(ctx) {
    const svg = ctx.svg("Unit direction compass u rotating around point on contour map", "0 0 640 400");
    ctx.stage.append(svg);

    const x0 = -1.2, y0 = -0.9;
    let theta = 0.55;
    const ox = 176, cy = 200, sc = 48;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const evalF = (x, y) => 4.5 - 0.35 * x * x - 0.25 * y * y;
    const gradF = (x, y) => [-0.7 * x, -0.5 * y];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const compassR = 1.35;
    const uHandle = ctx.handle(handleLayer, px(x0 + compassR * Math.cos(theta)), py(y0 + compassR * Math.sin(theta)), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "🏹", pulse: true,
      attrs: { "aria-label": "Drag unit direction compass u" },
      onDrag: {
        onMove: (mx, my) => {
          const dx = (mx - px(x0)) / sc, dy = (py(y0) - my) / sc;
          if (Math.hypot(dx, dy) > 0.08) { theta = Math.atan2(dy, dx); render(); }
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      [0.6, 1.2, 1.8, 2.4].forEach((r, idx) => {
        ctx.shape(drawLayer, "ellipse", {
          cx: ox, cy, rx: r * sc, ry: r * sc * Math.sqrt(0.35 / 0.25),
          fill: "var(--mv-svg-green-fill)", "fill-opacity": String(0.18 - idx * 0.03),
          stroke: "var(--mv-svg-green)", "stroke-opacity": "0.5", "stroke-width": 1.4,
        });
      });

      const [gx, gy] = gradF(x0, y0);
      const gMag = Math.hypot(gx, gy);
      const ux = Math.cos(theta), uy = Math.sin(theta);
      const du = gx * ux + gy * uy;
      const deg = ((theta * 180) / Math.PI + 360) % 360;

      ctx.shape(drawLayer, "circle", { cx: px(x0), cy: py(y0), r: compassR * sc, fill: "none", stroke: "var(--mv-svg-muted)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });

      if (gMag > 0.05) {
        const tx = -gy / gMag, ty = gx / gMag;
        ctx.shape(drawLayer, "line", { x1: px(x0 - 1.5 * tx), y1: py(y0 - 1.5 * ty), x2: px(x0 + 1.5 * tx), y2: py(y0 + 1.5 * ty), stroke: "var(--mv-svg-violet)", "stroke-width": 2, "stroke-dasharray": "6 4" });
      }

      drawArrow(ctx, drawLayer, px(x0), py(y0), px(x0 + gx), py(y0 + gy), "var(--mv-svg-amber-stroke)", { width: 4.5 });
      if (gMag > 0.08) {
        const gAng = Math.atan2(gy, gx);
        let dAng = theta - gAng;
        while (dAng > Math.PI) dAng -= 2 * Math.PI;
        while (dAng < -Math.PI) dAng += 2 * Math.PI;
        const side = dAng >= 0 ? -1 : 1;
        placeLabel(ctx, drawLayer, px(x0 + 0.56 * gx) + (-gy / gMag) * side * 15, py(y0 + 0.56 * gy) - (gx / gMag) * side * 15 + 4, "∇f", "var(--mv-svg-amber)", "middle", 12);
      }

      drawArrow(ctx, drawLayer, px(x0), py(y0), px(x0 + compassR * ux), py(y0 + compassR * uy), "var(--mv-svg-coral)", { width: 4 });
      ctx.shape(drawLayer, "circle", { cx: px(x0), cy: py(y0), r: 5, fill: "var(--mv-svg-ink)" });

      const pX = 344, pY = 38, pW = 272, pH = 324;
      drawSidePanel(ctx, drawLayer, pX, pY, pW, pH, `Directional Slice · D_u f = ${fmt(du, 2)}`);

      const sx = (s) => pX + pW / 2 + s * 46;
      const sy = (zv) => 225 - zv * 28;
      const f0 = evalF(x0, y0);
      const pts = [];
      for (let i = -24; i <= 24; i++) { const s = (i / 24) * 2.1; pts.push([sx(s), sy(clamp(evalF(x0 + s * ux, y0 + s * uy), 0, 5))]); }
      ctx.shape(drawLayer, "line", { x1: sx(-2.2), y1: sy(0), x2: sx(2.2), y2: sy(0), stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "polyline", { points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 3 });
      ctx.shape(drawLayer, "line", { x1: sx(-0.9), y1: sy(f0 - 0.9 * du), x2: sx(0.9), y2: sy(f0 + 0.9 * du), stroke: "var(--mv-svg-coral)", "stroke-width": 3.5, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "circle", { cx: sx(0), cy: sy(f0), r: 6, fill: "var(--mv-svg-coral)" });

      const barCenter = pX + pW / 2, barY = 304, barMax = 96;
      ctx.shape(drawLayer, "rect", { x: barCenter - barMax, y: barY, width: barMax * 2, height: 14, rx: 7, fill: "var(--mv-svg-grid)" });
      const ratio = gMag > 1e-6 ? clamp(du / gMag, -1, 1) : 0;
      const barW = Math.abs(ratio) * barMax;
      ctx.shape(drawLayer, "rect", { x: ratio >= 0 ? barCenter : barCenter - barW, y: barY, width: barW, height: 14, rx: 5, fill: ratio >= 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)" });
      placeLabel(ctx, drawLayer, barCenter, barY + 34, `Max +|∇f| = +${fmt(gMag, 2)} · Zero along contour`, "var(--mv-svg-muted)", "middle", 11);

      moveHandle(uHandle, px(x0 + compassR * ux), py(y0 + compassR * uy));

      const isPeak = gMag > 0.05 && du > gMag * 0.97;
      const isZero = Math.abs(du) < 0.06;
      ctx.status(isPeak ? `Peak climb! D_u f = +${fmt(du, 2)} along +∇f` : isZero ? "Level walk! D_u f ≈ 0 along contour" : `Slope D_u f = ${fmt(du, 2)} at θ = ${Math.round(deg)}°`, isPeak ? "good" : "");
      addReadout(ctx, [
        ["Direction u", `(${fmt(ux, 2)}, ${fmt(uy, 2)})`, "var(--mv-svg-coral)"],
        ["Slope D_u f", fmt(du, 2), du >= 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)"],
        ["Gradient |∇f|", fmt(gMag, 2), "var(--mv-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⬆️ +∇f Peak", () => { const [gx, gy] = gradF(x0, y0); theta = Math.atan2(gy, gx); ctx.sfx.win(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("➖ Contour (0)", () => { const [gx, gy] = gradF(x0, y0); theta = Math.atan2(gx, -gy); ctx.sfx.chime(); render(); }, { className: "mv-btn-violet" }),
      ctx.btn("⬇️ −∇f Steep", () => { const [gx, gy] = gradF(x0, y0); theta = Math.atan2(-gy, -gx); ctx.sfx.pop(); render(); }, { className: "mv-btn-coral" }),
    ]);

    render();
  }

  // 3.6 (Preserved): Double Integral Riemann Towers
  function mountDoubleIntegralTowers(ctx) {
    const svg = ctx.svg("Isometric 3D Riemann tower columns approximating volume under a dome", "0 0 640 400");
    ctx.stage.append(svg);

    let nGrid = 4, domeH = 3.2;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ox = 250, oy = 290, baseScale = 44, zScale = 36;
    const iso = (x, y, z) => [ox + (x - y) * baseScale * 0.88, oy - (x + y) * baseScale * 0.44 - z * zScale];

    const hHandle = ctx.handle(handleLayer, iso(0, 0, domeH)[0], iso(0, 0, domeH)[1], {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "H", pulse: true,
      attrs: { "aria-label": "Drag dome peak height H" },
      onDrag: { onMove: (_mx, my) => { domeH = Math.round(clamp((oy - my) / zScale, 1.8, 4.4) * 10) / 10; render(); } },
    });

    const evalDome = (x, y) => Math.max(0.25, domeH - 0.32 * (x * x + y * y));

    function exactIntegral() {
      const M = 40, d = 4 / M;
      let sum = 0;
      for (let i = 0; i < M; i++) {
        const xv = -2 + (i + 0.5) * d;
        for (let j = 0; j < M; j++) sum += evalDome(xv, -2 + (j + 0.5) * d) * d * d;
      }
      return sum;
    }

    const polyStr = (pts) => pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "polygon", { points: polyStr([iso(-2, -2, 0), iso(2, -2, 0), iso(2, 2, 0), iso(-2, 2, 0)]), fill: "var(--mv-svg-grid)", "fill-opacity": "0.35", stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });

      const step = 4 / nGrid, dA = step * step;
      let riemannSum = 0;
      const cells = [];
      for (let i = 0; i < nGrid; i++) {
        for (let j = 0; j < nGrid; j++) {
          const x0 = -2 + i * step, y0 = -2 + j * step;
          const xm = x0 + step * 0.5, ym = y0 + step * 0.5;
          const h = evalDome(xm, ym);
          riemannSum += h * dA;
          cells.push({ x0, y0, x1: x0 + step, y1: y0 + step, h, depth: xm + ym });
        }
      }
      cells.sort((a, b) => b.depth - a.depth);

      for (const c of cells) {
        ctx.shape(drawLayer, "polygon", { points: polyStr([iso(c.x0, c.y0, 0), iso(c.x1, c.y0, 0), iso(c.x1, c.y0, c.h), iso(c.x0, c.y0, c.h)]), fill: "var(--mv-svg-blue)", "fill-opacity": "0.52", stroke: "var(--mv-svg-panel)", "stroke-width": 0.9 });
        ctx.shape(drawLayer, "polygon", { points: polyStr([iso(c.x0, c.y0, 0), iso(c.x0, c.y1, 0), iso(c.x0, c.y1, c.h), iso(c.x0, c.y0, c.h)]), fill: "var(--mv-svg-green)", "fill-opacity": "0.58", stroke: "var(--mv-svg-panel)", "stroke-width": 0.9 });
        ctx.shape(drawLayer, "polygon", { points: polyStr([iso(c.x0, c.y0, c.h), iso(c.x1, c.y0, c.h), iso(c.x1, c.y1, c.h), iso(c.x0, c.y1, c.h)]), fill: "var(--mv-svg-amber-fill)", stroke: "var(--mv-svg-amber-stroke)", "stroke-width": 1 });
      }

      const exactV = exactIntegral();
      const errPct = (Math.abs(riemannSum - exactV) / exactV) * 100;
      drawSidePanel(ctx, drawLayer, 434, 42, 186, 316, "Volume Convergence");
      const barBaseY = 290, barHScale = 2.6;
      const rH = clamp(riemannSum * barHScale, 12, 190);
      const eH = clamp(exactV * barHScale, 12, 190);

      ctx.shape(drawLayer, "rect", { x: 468, y: barBaseY - rH, width: 46, height: rH, rx: 8, fill: "var(--mv-svg-blue)" });
      ctx.shape(drawLayer, "rect", { x: 538, y: barBaseY - eH, width: 46, height: eH, rx: 8, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 491, barBaseY + 18, "Towers", "var(--mv-svg-blue)", "middle", 11);
      placeLabel(ctx, drawLayer, 561, barBaseY + 18, "Exact ∬", "var(--mv-svg-green)", "middle", 11);
      placeLabel(ctx, drawLayer, 491, barBaseY - rH - 8, fmt(riemannSum, 1), "var(--mv-svg-blue)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 561, barBaseY - eH - 8, fmt(exactV, 1), "var(--mv-svg-green)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 527, 338, `Grid ${nGrid}×${nGrid} · ${nGrid * nGrid} towers`, "var(--mv-svg-muted)", "middle", 11.5);

      const apex = iso(0, 0, domeH);
      moveHandle(hHandle, apex[0], apex[1]);

      ctx.status(`${nGrid}×${nGrid} towers: V ≈ ${fmt(riemannSum, 2)} (Exact ${fmt(exactV, 2)})`, errPct < 2 ? "good" : "");
      addReadout(ctx, [
        ["Grid", `${nGrid} × ${nGrid} (${nGrid * nGrid} cols)`],
        ["Tower Sum Σ", fmt(riemannSum, 2), "var(--mv-svg-blue)"],
        ["Exact ∬ f dA", fmt(exactV, 2), "var(--mv-svg-green)"],
        ["Gap", `${fmt(errPct, 1)}%`],
      ]);
    }

    const resChips = ctx.chipGroup([["2", "2×2"], ["4", "4×4"], ["6", "6×6"], ["8", "8×8"]], "4", (v) => { nGrid = Number(v); render(); });
    ctx.controls.append(resChips);
    ctrlRow(ctx, [
      ctx.btn("⬆️ Higher Dome", () => { domeH = clamp(domeH + 0.4, 1.8, 4.4); ctx.sfx.chime(); render(); }, { className: "mv-btn-amber" }),
      ctx.btn("↺ Reset", () => { nGrid = 4; domeH = 3.2; resChips.setValue("4"); ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 3.7: Polar Area Wedge r dr dθ
  function mountPolarAreaWedge(ctx) {
    const svg = ctx.svg("Polar coordinate rings and curved wedge r dr d-theta", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 1.6;
    let theta = 0.65;
    let dr = 0.45;
    let dth = 0.5;

    const ox = 186, cy = 200, sc = 50;
    const px = (x) => ox + x * sc;
    const py = (y) => cy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pHandle = ctx.handle(handleLayer, px(r * Math.cos(theta)), py(r * Math.sin(theta)), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "P", pulse: true,
      attrs: { "aria-label": "Drag polar point r and theta" },
      onDrag: {
        onMove: (mx, my) => {
          const dx = (mx - ox) / sc, dy = (cy - my) / sc;
          r = clamp(Math.hypot(dx, dy), 0.35, 2.35);
          theta = Math.atan2(dy, dx);
          render();
        },
      },
    });

    function wedgePath(r0, r1, t0, t1) {
      const p1 = [px(r0 * Math.cos(t0)), py(r0 * Math.sin(t0))];
      const p2 = [px(r1 * Math.cos(t0)), py(r1 * Math.sin(t0))];
      const p3 = [px(r1 * Math.cos(t1)), py(r1 * Math.sin(t1))];
      const p4 = [px(r0 * Math.cos(t1)), py(r0 * Math.sin(t1))];
      return `M${p1[0].toFixed(1)},${p1[1].toFixed(1)} L${p2[0].toFixed(1)},${p2[1].toFixed(1)} A${(r1 * sc).toFixed(1)},${(r1 * sc).toFixed(1)} 0 0 0 ${p3[0].toFixed(1)},${p3[1].toFixed(1)} L${p4[0].toFixed(1)},${p4[1].toFixed(1)} A${(r0 * sc).toFixed(1)},${(r0 * sc).toFixed(1)} 0 0 1 ${p1[0].toFixed(1)},${p1[1].toFixed(1)} Z`;
    }

    function render() {
      drawLayer.replaceChildren();
      for (const rad of [0.5, 1.0, 1.5, 2.0, 2.5]) {
        ctx.shape(drawLayer, "circle", { cx: ox, cy, r: rad * sc, fill: "none", stroke: "var(--mv-svg-grid)", "stroke-width": 1.3 });
      }
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4;
        ctx.shape(drawLayer, "line", { x1: ox, y1: cy, x2: px(2.6 * Math.cos(a)), y2: py(2.6 * Math.sin(a)), stroke: "var(--mv-svg-grid)", "stroke-width": 1.2 });
      }
      ctx.shape(drawLayer, "line", { x1: ox - 135, y1: cy, x2: ox + 135, y2: cy, stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: cy - 135, x2: ox, y2: cy + 135, stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });

      const r1 = r + dr;
      const t1 = theta + dth;
      ctx.shape(drawLayer, "path", {
        d: wedgePath(r, r1, theta, t1),
        fill: "var(--mv-svg-amber-fill)", stroke: "var(--mv-svg-amber-stroke)", "stroke-width": 2.6,
      });

      const rMid = r + 0.5 * dr;
      const arcLen = rMid * dth;
      const exactArea = 0.5 * (r1 * r1 - r * r) * dth;

      drawSidePanel(ctx, drawLayer, 368, 42, 248, 316, "Polar Wedge dA = r dr dθ");
      const barBase = 282;
      const hArc = clamp(arcLen * 110, 12, 165);
      const hArea = clamp(exactArea * 180, 12, 165);
      ctx.shape(drawLayer, "rect", { x: 424, y: barBase - hArc, width: 48, height: hArc, rx: 8, fill: "var(--mv-svg-blue)" });
      ctx.shape(drawLayer, "rect", { x: 512, y: barBase - hArea, width: 48, height: hArea, rx: 8, fill: "var(--mv-svg-amber-stroke)" });
      placeLabel(ctx, drawLayer, 448, barBase + 18, "Arc r·dθ", "var(--mv-svg-blue)", "middle", 11);
      placeLabel(ctx, drawLayer, 536, barBase + 18, "Area dA", "var(--mv-svg-amber)", "middle", 11);
      placeLabel(ctx, drawLayer, 448, barBase - hArc - 8, fmt(arcLen, 2), "var(--mv-svg-blue)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 536, barBase - hArea - 8, fmt(exactArea, 2), "var(--mv-svg-amber)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 492, 336, `Outer wedges grow wider as r grows!`, "var(--mv-svg-ink)", "middle", 11.5);

      moveHandle(pHandle, px(r * Math.cos(theta)), py(r * Math.sin(theta)));

      ctx.status(`r = ${fmt(r, 2)} → Arc width = r·dθ = ${fmt(arcLen, 2)} → dA = ${fmt(exactArea, 3)}`);
      addReadout(ctx, [
        ["Radius r", fmt(r, 2), "var(--mv-svg-coral)"],
        ["Arc r·dθ", fmt(arcLen, 2), "var(--mv-svg-blue)"],
        ["Wedge Area", fmt(exactArea, 3), "var(--mv-svg-amber)"],
      ]);
    }

    const chips = ctx.chipGroup([["0.35", "Thin dr"], ["0.55", "Wide dr"]], "0.45", (v) => { dr = Number(v); render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("🔵 Inner r = 0.5", () => { r = 0.5; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
      ctx.btn("🟠 Outer r = 2.0", () => { r = 2.0; ctx.sfx.chime(); render(); }, { className: "mv-btn-amber" }),
    ]);

    render();
  }

  // 3.8: Constrained Ridge Optimization
  function mountConstrainedRidgeOpt(ctx) {
    const svg = ctx.svg("Mountain road cutting across contour hill with constrained peak test", "0 0 640 400");
    ctx.stage.append(svg);

    let t = -1.2; // line r(t) = (-0.6 + t*0.8, 0.9 - t*0.6) -> dx=0.8, dy=-0.6 (unit speed!)
    let celebrated = false;
    const ox = 180, cy = 200, sc = 50;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const ptOnRoad = (tv) => [-0.3 + tv * 0.8, 0.7 - tv * 0.6];
    const evalF = (x, y) => 6.0 - 0.65 * (x * x + y * y);
    const gradF = (x, y) => [-1.3 * x, -1.3 * y];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const p0 = ptOnRoad(t);
    const hiker = ctx.handle(handleLayer, px(p0[0]), py(p0[1]), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "🚐", pulse: true,
      attrs: { "aria-label": "Drive van along mountain road" },
      onDrag: {
        onMove: (mx, my) => {
          const wx = (mx - ox) / sc, wy = (cy - my) / sc;
          t = clamp((wx + 0.3) * 0.8 + (0.7 - wy) * 0.6, -2.1, 2.1);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      marchingContours(ctx, drawLayer, evalF, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.4, xMax: 2.4, yMin: -2.4, yMax: 2.4,
        levels: [1.5, 2.5, 3.5, 4.5, 5.5], N: 30,
      });
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      const rA = ptOnRoad(-2.2), rB = ptOnRoad(2.2);
      ctx.shape(drawLayer, "line", { x1: px(rA[0]), y1: py(rA[1]), x2: px(rB[0]), y2: py(rB[1]), stroke: "var(--mv-svg-violet)", "stroke-width": 4, "stroke-linecap": "round" });

      const [x, y] = ptOnRoad(t);
      const fVal = evalF(x, y);
      const [gx, gy] = gradF(x, y);
      const dirDeriv = gx * 0.8 + gy * (-0.6);
      const atPeak = Math.abs(dirDeriv) < 0.08;

      drawArrow(ctx, drawLayer, px(x), py(y), px(x + gx * 0.65), py(y + gy * 0.65), "var(--mv-svg-amber-stroke)", { width: 4 });
      drawArrow(ctx, drawLayer, px(x), py(y), px(x + 0.8), py(y - 0.6), "var(--mv-svg-violet)", { width: 3.5 });

      drawSidePanel(ctx, drawLayer, 366, 36, 252, 328, "Road Elevation g(t) = f(r(t))");
      const sx = (tv) => 492 + tv * 46;
      const sy = (zv) => 270 - zv * 30;
      const pts = [];
      for (let i = -22; i <= 22; i++) {
        const tv = i * 0.1;
        const [rx, ry] = ptOnRoad(tv);
        pts.push([sx(tv), sy(clamp(evalF(rx, ry), 0, 6))]);
      }
      ctx.shape(drawLayer, "line", { x1: sx(-2.2), y1: sy(0), x2: sx(2.2), y2: sy(0), stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "polyline", { points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 3 });
      ctx.shape(drawLayer, "circle", { cx: sx(t), cy: sy(clamp(fVal, 0, 6)), r: 6.5, fill: atPeak ? "var(--mv-svg-green)" : "var(--mv-svg-coral)" });
      placeLabel(ctx, drawLayer, 492, 316, atPeak ? "🌟 Road Peak: ∇f ⊥ Road!" : `Road slope df/dt = ${fmt(dirDeriv, 2)}`, atPeak ? "var(--mv-svg-green)" : "var(--mv-svg-ink)", "middle", 12);
      placeLabel(ctx, drawLayer, 492, 344, `Elevation f = ${fmt(fVal, 2)}`, "var(--mv-svg-muted)", "middle", 12);

      moveHandle(hiker, px(x), py(y));
      if (atPeak && !celebrated) { celebrated = true; ctx.sfx.win(); }
      else if (!atPeak) celebrated = false;

      ctx.status(atPeak ? "🌟 Highest point on the road! ∇f meets the road at 90°." : `Slope along road df/dt = ${fmt(dirDeriv, 2)} · Keep climbing!`, atPeak ? "good" : "");
      addReadout(ctx, [
        ["Road Step t", fmt(t, 2)],
        ["Elevation f", fmt(fVal, 2), "var(--mv-svg-green)"],
        ["∇f · r'(t)", fmt(dirDeriv, 2), atPeak ? "var(--mv-svg-green)" : "var(--mv-svg-amber)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎯 Snap Road Peak", () => {
        // r(t) · (0.8, -0.6) = (-0.3+0.8t)*0.8 + (0.7-0.6t)*(-0.6) = -0.24 - 0.42 + t = t - 0.66 = 0 -> t = 0.66
        t = 0.66; ctx.sfx.win(); render();
      }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Reset", () => { t = -1.2; celebrated = false; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "surfaces-3d-cross-sections",
      tier: "hs",
      icon: "🏔️",
      title: "3D Surfaces & Cross-Sections",
      prompt: "Switch between bowl, saddle, and wave surfaces, and drag c along the rail to slice live 2D curves!",
      speech: {
        en: "Switch 3D surfaces and slide the slice plane to trace cross-section curves!",
        fr: "Change de surface 3D et déplace le plan de coupe pour tracer ses courbes !",
        zh: "切换不同三维曲面，拖动参数滑轨观察动态截面曲线！",
        yue: "切換唔同三維曲面，拖動參數滑軌睇下動態截面曲線！",
      },
      biggerIdea: {
        summary: "A 3D graph floats a curved blanket above the xy-floor. Slicing that blanket with a flat glass pane x = c or y = c reveals a single-variable 2D curve!",
        formula: "z = f(x, y) · Slice y = c gives z = f(x, c)",
        note: "Cross-sections reduce multivariable geometry into familiar 1D curves, making curvature and extrema easy to inspect.",
      },
      mount: (ctx) => mountSurfaces3DCrossSections(wrapCtx(ctx)),
    },
    {
      id: "partial-slopes-x-y",
      tier: "hs",
      icon: "🧭",
      title: "Partial Slopes ∂f/∂x & ∂f/∂y",
      prompt: "Hold North still to measure the East slope, then hold East still to measure the North slope!",
      speech: {
        en: "Compare the East slope and North slope by freezing one direction at a time!",
        fr: "Compare la pente Est et la pente Nord en bloquant une direction à la fois !",
        zh: "每次只固定一个方向，分别量一量向东和向北的偏导数斜率！",
        yue: "每次固定一個方向，分別度一度向東同向北嘅偏導數斜率！",
      },
      biggerIdea: {
        summary: "Partial derivatives are like walking with blinders on: first you only look East–West to measure how steep the path is, then you turn 90° and only look North–South.",
        formula: "∂f/∂x = lim_{h→0} [f(x+h, y) − f(x, y)] / h\n∂f/∂y = lim_{h→0} [f(x, y+h) − f(x, y)] / h",
        note: "For differentiable surfaces, the two coordinate slopes ∂f/∂x and ∂f/∂y combine into the gradient vector ∇f = (∂f/∂x, ∂f/∂y).",
      },
      mount: (ctx) => mountPartialSlopesXY(wrapCtx(ctx)),
    },
    {
      id: "gradient-perp-contours",
      tier: "hs",
      icon: "📐",
      title: "Gradient ∇f ⊥ Contours",
      prompt: "Drag point P across the contour lines and watch the gold ∇f arrow always lock at 90° to the violet contour tangent!",
      speech: {
        en: "Drag P around any contour ring to see the gradient stand at ninety degrees to the tangent!",
        fr: "Déplace P sur les contours pour vérifier que le gradient est toujours à angle droit !",
        zh: "在等高线上拖动P点，验证梯度向量永远垂直于等高线切线！",
        yue: "喺等高線上面拖動P點，驗證梯度向量永遠垂直於等高線切線！",
      },
      biggerIdea: {
        summary: "Along any level curve f(x, y) = c, your height never changes—so the directional slope along the tangent T is zero. That forces ∇f · T = 0, meaning ∇f stands perpendicular to every contour!",
        formula: "f(r(t)) = c ⇒ d/dt f(r(t)) = ∇f · r'(t) = 0 ⇒ ∇f ⊥ T",
        note: "This orthogonality holds at every regular point where ∇f ≠ 0 and is the foundation for tangent normals and Lagrange multipliers.",
      },
      mount: (ctx) => mountGradientPerpContours(wrapCtx(ctx)),
    },
    {
      id: "tangent-plane-zoom",
      tier: "hs",
      icon: "🔎",
      title: "Tangent Plane Linearization",
      prompt: "Zoom the magnifying glass closer and closer until the curved hill looks just like a flat wooden ramp!",
      speech: {
        en: "Zoom in closer to watch the curved surface flatten right onto its tangent plane!",
        fr: "Zoome de plus en plus près pour voir la surface courbe épouser son plan tangent !",
        zh: "不断放大局部曲面，看看弯曲的山坡怎样紧贴着平坦的切平面！",
        yue: "不斷放大局部曲面，睇下彎曲嘅山坡點樣緊貼平坦嘅切平面！",
      },
      biggerIdea: {
        summary: "Even a round planet feels flat beneath your sneakers! When you zoom in on any smooth surface—or shrink your step size r in half—the gap between the curved surface and its flat tangent plane shrinks four times smaller.",
        formula: "L(x, y) = f(x₀, y₀) + f_x(x₀, y₀)(x − x₀) + f_y(x₀, y₀)(y − y₀)\n|f(x, y) − L(x, y)| = O(r²)",
        note: "Differentiability means the linear approximation L matches f up to an error that vanishes faster than distance r = √((Δx)² + (Δy)²).",
      },
      mount: (ctx) => mountTangentPlaneZoom(wrapCtx(ctx)),
    },
    {
      id: "directional-derivative-compass",
      tier: "hs",
      icon: "🏹",
      title: "Directional Derivative Compass",
      prompt: "Spin the arrow compass around the hiker to hunt for the steepest climb, the flat walk, and the steepest drop!",
      speech: {
        en: "Spin the direction arrow! Watch the slope peak along the gradient and drop to zero along the contour.",
        fr: "Fais tourner la boussole ! La pente est maximale le long du gradient et nulle le long du contour.",
        zh: "转动方向罗盘！沿着梯度方向斜率最大，沿着等高线切线方向斜率为零。",
        yue: "轉動方向羅盤！沿住梯度方向斜率最大，沿住等高線切線方向斜率係零。",
      },
      biggerIdea: {
        summary: "You don't have to walk strictly East or North! Point your boots in any direction u: straight uphill gives the biggest climb, walking sideways along a contour keeps your height steady, and turning around sends you straight down.",
        formula: "D_u f = ∇f · u = |∇f| cos α,  ‖u‖ = 1",
        note: "Maximal ascent occurs when α = 0 (u ∥ +∇f), zero rate occurs when α = ±90° (u tangent to level curve), and maximal descent occurs when α = 180°.",
      },
      mount: (ctx) => mountDirectionalDerivativeCompass(wrapCtx(ctx)),
    },
    {
      id: "double-integral-towers",
      tier: "hs",
      icon: "🏙️",
      title: "Double Integral Riemann Towers",
      prompt: "Pack more and more tiny city skyscrapers under the dome to trap the exact 3D volume!",
      speech: {
        en: "Step up the tower grid from 2 by 2 to 8 by 8 to see the block volume match the exact dome integral!",
        fr: "Passe de 2×2 à 8×8 tours pour voir le volume des blocs rejoindre l'intégrale exacte !",
        zh: "把网格从2乘2加密到8乘8，看看小柱子总体积怎样逼近精确二重积分！",
        yue: "將網格由2乘2加密到8乘8，睇下小柱體總體積點樣逼近精確二重積分！",
      },
      biggerIdea: {
        summary: "How do you measure the volume of a smooth rounded dome? Fill it with skinny square Lego towers! Using thinner and thinner towers smooths out the stair-steps until their sum equals the exact double integral.",
        formula: "∬_D f(x, y) dA = lim_{N→∞} Σ_{i,j} f(x_i*, y_j*) Δx Δy",
        note: "Midpoint Riemann sampling reduces error to O(h²) for smooth surfaces on a square domain D = [−2, 2]².",
      },
      mount: (ctx) => mountDoubleIntegralTowers(wrapCtx(ctx)),
    },
    {
      id: "polar-area-wedge",
      tier: "hs",
      icon: "🍕",
      title: "Polar Area Wedge r dr dθ",
      prompt: "Drag point P inward and outward on the polar target—watch why outer wedges cover more area than inner ones!",
      speech: {
        en: "Move the polar wedge outward and watch its area grow proportionally to radius r!",
        fr: "Déplace le secteur polaire vers l'extérieur pour voir son aire grandir proportionnellement à r !",
        zh: "把极坐标扇形小块往外拖动，看看为什么半径r越大面积元r dr dθ越大！",
        yue: "將極坐標扇形小塊向外拖動，睇下點解半徑r越大面積元r dr dθ越大！",
      },
      biggerIdea: {
        summary: "When you slice a pizza into concentric rings and angle rays, a tiny step dθ sweeps a short arc near the center, but a huge wide arc near the crust! Multiplying by r accounts for that stretch.",
        formula: "dA = r dr dθ · Exact wedge: ½((r+dr)² − r²) dθ",
        note: "The polar Jacobian ∂(x, y)/∂(r, θ) has determinant r(cos²θ + sin²θ) = r.",
      },
      mount: (ctx) => mountPolarAreaWedge(wrapCtx(ctx)),
    },
    {
      id: "constrained-ridge-opt",
      tier: "hs",
      icon: "⛰️",
      title: "Constrained Ridge Optimization",
      prompt: "Drive the van along the purple mountain road until you park on the highest point along the route!",
      speech: {
        en: "Slide along the mountain road and spot where the uphill arrow stands perpendicular to the road!",
        fr: "Glisse le long de la route pour trouver le sommet où le gradient est perpendiculaire !",
        zh: "沿着紫色山路移动，找到切线方向导数为零的最高点！",
        yue: "沿住紫色山路移動，搵出切線方向導數等於零嘅最高點！",
      },
      biggerIdea: {
        summary: "Even if the mountain summit lies off the road, the highest spot on your road happens where the uphill gradient stops pushing forward or backward—meaning ∇f points straight sideways off the pavement!",
        formula: "d/dt f(r(t)) = ∇f(r(t)) · r'(t) = 0",
        note: "This 1D chain-rule condition is the direct geometric precursor to Lagrange multipliers on curved constraints.",
      },
      mount: (ctx) => mountConstrainedRidgeOpt(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("multivariable", "u3-partials-integrals", chapters);
  }
})();
