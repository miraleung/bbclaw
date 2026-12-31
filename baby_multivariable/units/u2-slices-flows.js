/* Unit 2 (Ages 7–12): Topographic Slices, Saddles, Flows & Jacobian Tiles (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMvKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, drawGrid, drawArrow, placeLabel, drawSidePanel, isoProj, marchingContours, gl4_2d } = K;

  // 2.1: Topographic Elevation Slices
  function mountTopoElevationSlices(ctx) {
    const svg = ctx.svg("Island contour map with draggable slice beam AB and elevation profile", "0 0 640 400");
    ctx.stage.append(svg);

    let ax = -1.3, ay = -0.35;
    let bx = 1.6, by = 0.9;
    let mapId = "twin";

    const ox = 180, cy = 200, sc = 46;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const zFn = (x, y) => {
      if (mapId === "crater") {
        const r = Math.hypot(x, y);
        return 3.8 * Math.exp(-((r - 1.25) ** 2) / 0.55) + 0.6 * Math.exp(-(r * r) / 2.2);
      }
      return 4.1 * Math.exp(-((x + 0.9) ** 2 + (y - 0.5) ** 2) / 1.4) + 3.2 * Math.exp(-((x - 1.1) ** 2 + (y + 0.6) ** 2) / 1.1);
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hA = ctx.handle(handleLayer, px(ax), py(ay), {
      color: "var(--mv-svg-blue)", r: 13, hitR: 26, label: "A", pulse: true,
      attrs: { "aria-label": "Drag slice start A" },
      onDrag: {
        onMove: (mx, my) => {
          ax = clamp((mx - ox) / sc, -2.5, 2.5);
          ay = clamp((cy - my) / sc, -2.5, 2.5);
          render();
        },
      },
    });
    const hB = ctx.handle(handleLayer, px(bx), py(by), {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "B",
      attrs: { "aria-label": "Drag slice end B" },
      onDrag: {
        onMove: (mx, my) => {
          bx = clamp((mx - ox) / sc, -2.5, 2.5);
          by = clamp((cy - my) / sc, -2.5, 2.5);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      marchingContours(ctx, drawLayer, zFn, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.6, xMax: 2.6, yMin: -2.6, yMax: 2.6,
        levels: [0.7, 1.4, 2.1, 2.8, 3.5], N: 32,
      });
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      ctx.shape(drawLayer, "line", {
        x1: px(ax), y1: py(ay), x2: px(bx), y2: py(by),
        stroke: "var(--mv-svg-coral)", "stroke-width": 3.5, "stroke-linecap": "round",
      });

      const pX = 356, pY = 38, pW = 262, pH = 324;
      drawSidePanel(ctx, drawLayer, pX, pY, pW, pH, "Elevation Slice A → B");

      const segLen = Math.hypot(bx - ax, by - ay);
      const sx = (t) => pX + 26 + t * (pW - 52);
      const sy = (z) => pY + pH - 54 - clamp(z, 0, 4.6) * 44;

      let zMax = 0, zMin = 99;
      const pts = [];
      for (let i = 0; i <= 50; i++) {
        const t = i / 50;
        const xv = ax + t * (bx - ax);
        const yv = ay + t * (by - ay);
        const zv = zFn(xv, yv);
        zMax = Math.max(zMax, zv);
        zMin = Math.min(zMin, zv);
        pts.push([sx(t), sy(zv)]);
      }

      ctx.shape(drawLayer, "polygon", {
        points: `${sx(0).toFixed(1)},${sy(0).toFixed(1)} ${pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")} ${sx(1).toFixed(1)},${sy(0).toFixed(1)}`,
        fill: "var(--mv-svg-green-fill)",
      });
      ctx.shape(drawLayer, "line", { x1: sx(0), y1: sy(0), x2: sx(1), y2: sy(0), stroke: "var(--mv-svg-axis)", "stroke-width": 1.8 });
      ctx.shape(drawLayer, "polyline", {
        points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
        fill: "none", stroke: "var(--mv-svg-coral)", "stroke-width": 3.5, "stroke-linecap": "round",
      });
      placeLabel(ctx, drawLayer, sx(0), sy(0) + 18, "A", "var(--mv-svg-blue)", "middle", 12);
      placeLabel(ctx, drawLayer, sx(1), sy(0) + 18, "B", "var(--mv-svg-coral)", "middle", 12);
      placeLabel(ctx, drawLayer, pX + pW / 2, pY + pH - 16, `Peak ${fmt(zMax, 2)} · Low ${fmt(zMin, 2)}`, "var(--mv-svg-ink)", "middle", 12);

      moveHandle(hA, px(ax), py(ay));
      moveHandle(hB, px(bx), py(by));

      ctx.status(`Trail length ${fmt(segLen, 2)} · Peak ${fmt(zMax, 2)} · Valley ${fmt(zMin, 2)}`);
      addReadout(ctx, [
        ["Trail Length", fmt(segLen, 2)],
        ["Max Height", fmt(zMax, 2), "var(--mv-svg-green)"],
        ["Min Height", fmt(zMin, 2), "var(--mv-svg-blue)"],
      ]);
    }

    const chips = ctx.chipGroup([["twin", "⛰️ Twin Peaks"], ["crater", "🌋 Ring Crater"]], mapId, (v) => { mapId = v; render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("↔️ East–West", () => { ax = -2.2; ay = 0; bx = 2.2; by = 0; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
      ctx.btn("↕️ North–South", () => { ax = 0; ay = -2.2; bx = 0; by = 2.2; ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("↗️ Ridge Path", () => { ax = -2.1; ay = -1.2; bx = 2.1; by = 1.2; ctx.sfx.chime(); render(); }, { className: "mv-btn-amber" }),
    ]);

    render();
  }

  // 2.2: North vs East Partial Slopes
  function mountNorthEastPartialSlopes(ctx) {
    const svg = ctx.svg("Hiker measuring separate East and North partial slopes on a hill", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 0.8, y = -0.6;
    let surf = "hill";

    const ox = 180, cy = 200, sc = 48;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const evalZ = (xv, yv) => {
      if (surf === "hill") return 4.2 - 0.3 * xv * xv - 0.45 * yv * yv + 0.35 * xv - 0.25 * yv;
      return 2.2 + 0.7 * xv - 0.55 * yv + 0.25 * xv * yv;
    };
    const slopes = (xv, yv) => {
      if (surf === "hill") return [-0.6 * xv + 0.35, -0.9 * yv - 0.25];
      return [0.7 + 0.25 * yv, -0.55 + 0.25 * xv];
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hiker = ctx.handle(handleLayer, px(x), py(y), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "🥾", pulse: true,
      attrs: { "aria-label": "Drag hiker to measure East and North slopes" },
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
      marchingContours(ctx, drawLayer, evalZ, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.5, xMax: 2.5, yMin: -2.5, yMax: 2.5,
        levels: [0.8, 1.6, 2.4, 3.2, 4.0], N: 30,
      });
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      ctx.shape(drawLayer, "line", { x1: px(-2.3), y1: py(y), x2: px(2.3), y2: py(y), stroke: "var(--mv-svg-amber-stroke)", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "line", { x1: px(x), y1: py(-2.3), x2: px(x), y2: py(2.3), stroke: "var(--mv-svg-blue)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      const [sxVal, syVal] = slopes(x, y);
      const z0 = evalZ(x, y);

      drawSidePanel(ctx, drawLayer, 356, 36, 262, 328, "East Slope vs North Slope");

      // East slope ramp
      const eCx = 487, eCy = 128;
      ctx.shape(drawLayer, "line", { x1: eCx - 72, y1: eCy, x2: eCx + 72, y2: eCy, stroke: "var(--mv-svg-grid)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: eCx - 66, y1: eCy + clamp(sxVal, -2, 2) * 24, x2: eCx + 66, y2: eCy - clamp(sxVal, -2, 2) * 24, stroke: "var(--mv-svg-amber-stroke)", "stroke-width": 4, "stroke-linecap": "round" });
      placeLabel(ctx, drawLayer, eCx, 82, `East (+x) Slope = ${fmt(sxVal, 2)}`, "var(--mv-svg-amber)", "middle", 12);

      // North slope ramp
      const nCy = 258;
      ctx.shape(drawLayer, "line", { x1: eCx - 72, y1: nCy, x2: eCx + 72, y2: nCy, stroke: "var(--mv-svg-grid)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: eCx - 66, y1: nCy + clamp(syVal, -2, 2) * 24, x2: eCx + 66, y2: nCy - clamp(syVal, -2, 2) * 24, stroke: "var(--mv-svg-blue)", "stroke-width": 4, "stroke-linecap": "round" });
      placeLabel(ctx, drawLayer, eCx, 212, `North (+y) Slope = ${fmt(syVal, 2)}`, "var(--mv-svg-blue)", "middle", 12);

      placeLabel(ctx, drawLayer, eCx, 336, `Height z = ${fmt(z0, 2)}`, "var(--mv-svg-green)", "middle", 13);
      moveHandle(hiker, px(x), py(y));

      ctx.status(`East slope = ${fmt(sxVal, 2)} · North slope = ${fmt(syVal, 2)}`);
      addReadout(ctx, [
        ["East Δz/Δx", fmt(sxVal, 2), "var(--mv-svg-amber)"],
        ["North Δz/Δy", fmt(syVal, 2), "var(--mv-svg-blue)"],
        ["Height z", fmt(z0, 2), "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["hill", "⛰️ Smooth Hill"], ["twist", "🌪️ Twisted Ramp"]], surf, (v) => { surf = v; render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("⚖️ Zero East", () => { x = surf === "hill" ? 0.35 / 0.6 : x; y = surf === "twist" ? -0.7 / 0.25 : y; ctx.sfx.chime(); render(); }, { className: "mv-btn-amber" }),
      ctx.btn("↺ Reset", () => { x = 0.8; y = -0.6; surf = "hill"; chips.setValue("hill"); ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 2.3 (Preserved): Saddle Mountain Pass
  function mountSaddlePassExplorer(ctx) {
    const svg = ctx.svg("Saddle surface contour map with simultaneous x and y slices", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 0.0, y = 0.0, wasSaddle = true;
    const ox = 176, cy = 200, sc = 56;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hiker = ctx.handle(handleLayer, px(x), py(y), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "🐴", pulse: true,
      attrs: { "aria-label": "Drag hiker across saddle pass" },
      onDrag: {
        onMove: (mx, my) => {
          x = clamp((mx - ox) / sc, -2.2, 2.2);
          y = clamp((cy - my) / sc, -2.2, 2.2);
          render();
        },
      },
    });

    function hyperbolaPath(cVal) {
      const segs = [];
      if (Math.abs(cVal) < 1e-6) return [];
      const a = Math.sqrt(Math.abs(cVal));
      for (const sgn of [-1, 1]) {
        const pts = [];
        for (let i = -24; i <= 24; i++) {
          const t = (i / 24) * 2.1;
          if (cVal > 0) {
            const xv = sgn * Math.sqrt(a * a + t * t), yv = t;
            if (Math.abs(xv) <= 2.4 && Math.abs(yv) <= 2.4) pts.push([px(xv), py(yv)]);
          } else {
            const xv = t, yv = sgn * Math.sqrt(a * a + t * t);
            if (Math.abs(xv) <= 2.4 && Math.abs(yv) <= 2.4) pts.push([px(xv), py(yv)]);
          }
        }
        if (pts.length > 1) segs.push(pts);
      }
      return segs;
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      ctx.shape(drawLayer, "line", { x1: px(-2.3), y1: py(-2.3), x2: px(2.3), y2: py(2.3), stroke: "var(--mv-svg-muted)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "line", { x1: px(-2.3), y1: py(2.3), x2: px(2.3), y2: py(-2.3), stroke: "var(--mv-svg-muted)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });

      for (const c of [-3, -1.5, -0.5, 0.5, 1.5, 3]) {
        const segs = hyperbolaPath(c);
        const col = c > 0 ? "var(--mv-svg-green)" : "var(--mv-svg-blue)";
        for (const pts of segs) {
          ctx.shape(drawLayer, "polyline", { points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: col, "stroke-width": 1.8, "stroke-opacity": "0.65" });
        }
      }

      ctx.shape(drawLayer, "line", { x1: px(-2.3), y1: py(y), x2: px(2.3), y2: py(y), stroke: "var(--mv-svg-green)", "stroke-width": 2, "stroke-opacity": "0.6" });
      ctx.shape(drawLayer, "line", { x1: px(x), y1: py(-2.3), x2: px(x), y2: py(2.3), stroke: "var(--mv-svg-blue)", "stroke-width": 2, "stroke-opacity": "0.6" });

      const z = x * x - y * y;
      const atSaddle = Math.hypot(x, y) < 0.14;
      if (atSaddle && !wasSaddle) ctx.sfx.chime();
      wasSaddle = atSaddle;

      const pX = 344, pW = 272;
      drawSidePanel(ctx, drawLayer, pX, 26, pW, 166, `East–West x-slice · y = ${fmt(y, 1)} (U-valley)`);
      const sx1 = (v) => pX + pW / 2 + v * 46;
      const sy1 = (zv) => 118 - zv * 11;
      const xPts = [];
      for (let i = -24; i <= 24; i++) {
        const xv = (i / 24) * 2.2;
        xPts.push([sx1(xv), sy1(clamp(xv * xv - y * y, -5, 5))]);
      }
      ctx.shape(drawLayer, "line", { x1: sx1(-2.2), y1: sy1(0), x2: sx1(2.2), y2: sy1(0), stroke: "var(--mv-svg-axis)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "polyline", { points: xPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 3 });
      ctx.shape(drawLayer, "circle", { cx: sx1(x), cy: sy1(clamp(z, -5, 5)), r: 5.5, fill: "var(--mv-svg-coral)" });

      drawSidePanel(ctx, drawLayer, pX, 206, pW, 166, `North–South y-slice · x = ${fmt(x, 1)} (Arch)`);
      const sy2 = (zv) => 298 - zv * 11;
      const yPts = [];
      for (let i = -24; i <= 24; i++) {
        const yv = (i / 24) * 2.2;
        yPts.push([sx1(yv), sy2(clamp(x * x - yv * yv, -5, 5))]);
      }
      ctx.shape(drawLayer, "line", { x1: sx1(-2.2), y1: sy2(0), x2: sx1(2.2), y2: sy2(0), stroke: "var(--mv-svg-axis)", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "polyline", { points: yPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-blue)", "stroke-width": 3 });
      ctx.shape(drawLayer, "circle", { cx: sx1(y), cy: sy2(clamp(z, -5, 5)), r: 5.5, fill: "var(--mv-svg-coral)" });

      moveHandle(hiker, px(x), py(y));

      ctx.status(atSaddle ? "At Saddle (0,0): bottom in x, top in y!" : `z = ${fmt(z, 2)} · ∂z/∂x=${fmt(2 * x, 1)}, ∂z/∂y=${fmt(-2 * y, 1)}`, atSaddle ? "good" : "");
      addReadout(ctx, [
        ["Height z = x²−y²", fmt(z, 2)],
        ["x-slope (2x)", fmt(2 * x, 2), "var(--mv-svg-green)"],
        ["y-slope (−2y)", fmt(-2 * y, 2), "var(--mv-svg-blue)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🐴 Saddle (0,0)", () => { x = 0; y = 0; ctx.sfx.chime(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("⛰️ Ridge (1.5,0)", () => { x = 1.5; y = 0; ctx.sfx.pop(); render(); }, { className: "mv-btn-amber" }),
      ctx.btn("🌊 Dip (0,1.5)", () => { x = 0; y = 1.5; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 2.4: Two-Variable Volume Grids
  function mountTwoVarVolumeGrids(ctx) {
    const svg = ctx.svg("Isometric grid columns measuring volume under a wavy 2-variable surface", "0 0 640 400");
    ctx.stage.append(svg);

    let nGrid = 4;
    let peakH = 2.8;
    let shapeId = "wave";

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const evalSurf = (x, y) => {
      if (shapeId === "roof") return clamp(peakH * 0.55 + 0.32 * x + 0.25 * y, 0.2, 4.5);
      if (shapeId === "dome") return Math.max(0.25, peakH - 0.28 * (x * x + y * y));
      return Math.max(0.3, peakH * 0.72 + 0.55 * Math.cos(x * 1.1) * Math.cos(y * 1.1));
    };

    const ox = 232, oy = 292;
    const iso = (x, y, z) => isoProj(x, y, z, ox, oy, 42, 34);
    const polyStr = (pts) => pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ");

    const hHandle = ctx.handle(handleLayer, iso(0, 0, peakH)[0], iso(0, 0, peakH)[1], {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "H", pulse: true,
      attrs: { "aria-label": "Drag height scale H" },
      onDrag: {
        onMove: (_mx, my) => {
          peakH = Math.round(clamp((oy - my) / 34, 1.5, 4.2) * 10) / 10;
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const step = 4 / nGrid;
      const dA = step * step;
      let sum = 0;
      const cells = [];

      for (let i = 0; i < nGrid; i++) {
        for (let j = 0; j < nGrid; j++) {
          const x0 = -2 + i * step, y0 = -2 + j * step;
          const xm = x0 + 0.5 * step, ym = y0 + 0.5 * step;
          const h = evalSurf(xm, ym);
          sum += h * dA;
          cells.push({ x0, y0, x1: x0 + step, y1: y0 + step, h, depth: xm + ym });
        }
      }
      cells.sort((a, b) => a.depth - b.depth);

      for (const c of cells) {
        const top = [iso(c.x0, c.y0, c.h), iso(c.x1, c.y0, c.h), iso(c.x1, c.y1, c.h), iso(c.x0, c.y1, c.h)];
        const fA = [iso(c.x0, c.y1, 0), iso(c.x1, c.y1, 0), iso(c.x1, c.y1, c.h), iso(c.x0, c.y1, c.h)];
        const fB = [iso(c.x1, c.y0, 0), iso(c.x1, c.y1, 0), iso(c.x1, c.y1, c.h), iso(c.x1, c.y0, c.h)];
        ctx.shape(drawLayer, "polygon", { points: polyStr(fA), fill: "var(--mv-svg-blue)", "fill-opacity": "0.48", stroke: "var(--mv-svg-panel)", "stroke-width": 0.9 });
        ctx.shape(drawLayer, "polygon", { points: polyStr(fB), fill: "var(--mv-svg-green)", "fill-opacity": "0.55", stroke: "var(--mv-svg-panel)", "stroke-width": 0.9 });
        ctx.shape(drawLayer, "polygon", { points: polyStr(top), fill: "var(--mv-svg-amber-fill)", stroke: "var(--mv-svg-amber-stroke)", "stroke-width": 1 });
      }

      const exactV = gl4_2d(evalSurf, -2, 2, -2, 2);
      drawSidePanel(ctx, drawLayer, 434, 42, 186, 316, "Grid Volume vs Exact");
      const baseBarY = 290;
      const rH = clamp(sum * 3.0, 12, 185);
      const eH = clamp(exactV * 3.0, 12, 185);
      ctx.shape(drawLayer, "rect", { x: 468, y: baseBarY - rH, width: 46, height: rH, rx: 8, fill: "var(--mv-svg-blue)" });
      ctx.shape(drawLayer, "rect", { x: 538, y: baseBarY - eH, width: 46, height: eH, rx: 8, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 491, baseBarY + 18, "Grid", "var(--mv-svg-blue)", "middle", 11);
      placeLabel(ctx, drawLayer, 561, baseBarY + 18, "Exact", "var(--mv-svg-green)", "middle", 11);
      placeLabel(ctx, drawLayer, 491, baseBarY - rH - 8, fmt(sum, 1), "var(--mv-svg-blue)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 561, baseBarY - eH - 8, fmt(exactV, 1), "var(--mv-svg-green)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 527, 336, `${nGrid}×${nGrid} · dA = ${fmt(dA, 2)}`, "var(--mv-svg-muted)", "middle", 11.5);

      const apex = iso(0, 0, peakH);
      moveHandle(hHandle, apex[0], apex[1]);

      ctx.status(`${nGrid}×${nGrid} Grid V ≈ ${fmt(sum, 2)} · Exact V = ${fmt(exactV, 2)}`);
      addReadout(ctx, [
        ["Grid Size", `${nGrid} × ${nGrid}`],
        ["Tile Area dA", fmt(dA, 2)],
        ["Grid Volume", fmt(sum, 2), "var(--mv-svg-blue)"],
        ["Exact Volume", fmt(exactV, 2), "var(--mv-svg-green)"],
      ]);
    }

    const resChips = ctx.chipGroup([["2", "2×2"], ["4", "4×4"], ["6", "6×6"], ["8", "8×8"]], "4", (v) => { nGrid = Number(v); render(); });
    const shapeChips = ctx.chipGroup([["wave", "🌊 Wave"], ["dome", "⛰️ Dome"], ["roof", "🏠 Roof"]], "wave", (v) => { shapeId = v; render(); });
    ctx.controls.append(resChips, shapeChips);

    render();
  }

  // 2.5: Whirlpool vs Fountain Flow Arrows
  function mountWhirlpoolFountainArrows(ctx) {
    const svg = ctx.svg("Vector flow field mixing whirlpool spin and fountain burst with paper boats", "0 0 640 400");
    ctx.stage.append(svg);

    let swirlW = 1.0;
    let sourceW = 0.0;
    let boat = [1.4, 0.4];
    let trail = [[1.4, 0.4]];
    let animId = null;

    const ox = 186, cy = 200, sc = 50;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const flow = (x, y) => [sourceW * x - swirlW * y, sourceW * y + swirlW * x];

    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const boatLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const boatHandle = ctx.handle(handleLayer, px(boat[0]), py(boat[1]), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "⛵", pulse: true,
      attrs: { "aria-label": "Drag paper boat in flow" },
      onDrag: {
        onMove: (mx, my) => {
          boat = [clamp((mx - ox) / sc, -2.3, 2.3), clamp((cy - my) / sc, -2.3, 2.3)];
          trail = [boat.slice()];
          renderBoat();
        },
        onEnd: () => startBoat(),
      },
    });

    function startBoat() {
      if (animId) return;
      let steps = 0;
      const tick = () => {
        const [vx, vy] = flow(boat[0], boat[1]);
        const mag = Math.hypot(vx, vy);
        if (mag < 0.03 || steps > 120) {
          animId = null;
          return;
        }
        boat = [clamp(boat[0] + vx * 0.035, -2.4, 2.4), clamp(boat[1] + vy * 0.035, -2.4, 2.4)];
        trail.push(boat.slice());
        if (trail.length > 70) trail.shift();
        steps++;
        renderBoat();
        if (Math.abs(boat[0]) >= 2.38 || Math.abs(boat[1]) >= 2.38 || Math.hypot(boat[0], boat[1]) < 0.08) {
          animId = null;
          return;
        }
        animId = requestAnimationFrame(tick);
      };
      animId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { if (animId) cancelAnimationFrame(animId); });

    function drawBg() {
      bgLayer.replaceChildren();
      drawGrid(ctx, bgLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });
      for (let ix = -2; ix <= 2; ix += 0.8) {
        for (let iy = -2; iy <= 2; iy += 0.8) {
          const [vx, vy] = flow(ix, iy);
          const mag = Math.hypot(vx, vy);
          if (mag < 0.04) continue;
          const len = Math.min(0.6, mag * 0.32);
          drawArrow(ctx, bgLayer, px(ix), py(iy), px(ix + (vx / mag) * len), py(iy + (vy / mag) * len), "var(--mv-svg-blue)", { width: 2.1, headSize: 7, opacity: 0.65 });
        }
      }
      drawSidePanel(ctx, bgLayer, 368, 42, 248, 316, "Flow Behavior Gauge");
    }

    function renderBoat() {
      boatLayer.replaceChildren();
      if (trail.length > 1) {
        ctx.shape(boatLayer, "polyline", {
          points: trail.map((p) => `${px(p[0]).toFixed(1)},${py(p[1]).toFixed(1)}`).join(" "),
          fill: "none", stroke: "var(--mv-svg-coral)", "stroke-width": 2.8, "stroke-linecap": "round",
        });
      }
      const [vx, vy] = flow(boat[0], boat[1]);
      const div = 2 * sourceW;
      const curl = 2 * swirlW;

      placeLabel(ctx, boatLayer, 492, 118, `Outward Push (div) = ${fmt(div, 1)}`, "var(--mv-svg-green)", "middle", 12.5);
      placeLabel(ctx, boatLayer, 492, 152, `Whirlpool Spin (curl) = ${fmt(curl, 1)}`, "var(--mv-svg-amber)", "middle", 12.5);

      const desc = Math.abs(sourceW) < 0.1 ? "⭕ Closed Whirlpool Circles" : sourceW > 0 && Math.abs(swirlW) < 0.1 ? "💥 Pure Fountain Burst" : sourceW < 0 ? "🌀 Spiral Sink Drain!" : "🐚 Expanding Spiral!";
      placeLabel(ctx, boatLayer, 492, 214, desc, "var(--mv-svg-ink)", "middle", 13);
      placeLabel(ctx, boatLayer, 492, 266, `Boat Velocity = (${fmt(vx, 2)}, ${fmt(vy, 2)})`, "var(--mv-svg-muted)", "middle", 11.5);
      placeLabel(ctx, boatLayer, 492, 312, "Drag ⛵ anywhere to float!", "var(--mv-svg-blue)", "middle", 11.5);

      moveHandle(boatHandle, px(boat[0]), py(boat[1]));
      ctx.status(`${desc} · Boat speed = ${fmt(Math.hypot(vx, vy), 2)}`);
      addReadout(ctx, [
        ["Fountain α", fmt(sourceW, 1), "var(--mv-svg-green)"],
        ["Whirlpool β", fmt(swirlW, 1), "var(--mv-svg-amber)"],
        ["Speed |v|", fmt(Math.hypot(vx, vy), 2), "var(--mv-svg-blue)"],
      ]);
    }

    const chips = ctx.chipGroup(
      [
        ["whirl", "⭕ Whirlpool"],
        ["fount", "💥 Fountain"],
        ["spiralOut", "🐚 Spiral Out"],
        ["drain", "🕳️ Spiral Sink"],
      ],
      "whirl",
      (v) => {
        if (v === "whirl") { swirlW = 1.0; sourceW = 0.0; }
        else if (v === "fount") { swirlW = 0.0; sourceW = 1.0; }
        else if (v === "spiralOut") { swirlW = 1.0; sourceW = 0.55; }
        else { swirlW = 1.0; sourceW = -0.55; }
        boat = [1.3, 0.3];
        trail = [boat.slice()];
        if (animId) { cancelAnimationFrame(animId); animId = null; }
        drawBg();
        renderBoat();
        startBoat();
      },
    );
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("⛵ Launch Boat", () => { boat = [1.3, 0.3]; trail = [boat.slice()]; ctx.sfx.whoosh(); renderBoat(); startBoat(); }, { className: "mv-btn-mint" }),
      ctx.btn("🔄 Reverse Spin", () => { swirlW = -swirlW; trail = [boat.slice()]; ctx.sfx.pop(); drawBg(); renderBoat(); startBoat(); }, { className: "mv-btn-amber" }),
    ]);

    drawBg();
    renderBoat();
    startBoat();
  }

  // 2.6 (Preserved): Gradient Raindrop Flow
  function mountGradientRaindropFlow(ctx) {
    const svg = ctx.svg("Two-peak contour terrain with steepest gradient raindrop paths", "0 0 640 400");
    ctx.stage.append(svg);

    let flowMode = "descent";
    let drops = [];
    let probe = [1.2, 1.5];
    let animId = null;

    const ox = 205, oy = 200, sc = 48;
    const px = (x) => ox + x * sc;
    const py = (y) => oy - y * sc;

    function terrain(x, y) {
      const p1 = 4.2 * Math.exp(-((x + 1.05) ** 2 + (y - 0.5) ** 2) / 1.35);
      const p2 = 3.1 * Math.exp(-((x - 1.15) ** 2 + (y + 0.55) ** 2) / 1.2);
      return p1 + p2;
    }

    function grad(x, y) {
      const e1 = 4.2 * Math.exp(-((x + 1.05) ** 2 + (y - 0.5) ** 2) / 1.35);
      const e2 = 3.1 * Math.exp(-((x - 1.15) ** 2 + (y + 0.55) ** 2) / 1.2);
      return [
        (-2 * (x + 1.05) / 1.35) * e1 + (-2 * (x - 1.15) / 1.2) * e2,
        (-2 * (y - 0.5) / 1.35) * e1 + (-2 * (y + 0.55) / 1.2) * e2,
      ];
    }

    function tracePath(x0, y0, mode) {
      const pts = [[x0, y0]];
      let cx = x0, cy = y0;
      const sign = mode === "ascent" ? 1 : -1;
      for (let step = 0; step < 52; step++) {
        const [gx, gy] = grad(cx, cy);
        const mag = Math.hypot(gx, gy);
        if (mag < 0.04) break;
        const nx = clamp(cx + sign * (gx / mag) * 0.085 * Math.min(1.5, mag), -3.2, 3.2);
        const ny = clamp(cy + sign * (gy / mag) * 0.085 * Math.min(1.5, mag), -3.0, 3.0);
        if (Math.hypot(nx - cx, ny - cy) < 0.005) break;
        cx = nx; cy = ny;
        pts.push([cx, cy]);
        if (Math.abs(cx) >= 3.18 || Math.abs(cy) >= 2.98) break;
      }
      return pts;
    }

    const hitLayer = ctx.shape(svg, "g", {});
    const mapHit = ctx.shape(hitLayer, "rect", { x: 10, y: 10, width: 372, height: 380, fill: "transparent" });
    const bgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const flowLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function drawContours() {
      bgLayer.replaceChildren();
      drawGrid(ctx, bgLayer, { ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: -3, yMax: 3 });
      marchingContours(ctx, bgLayer, terrain, {
        ox, oy, sx: sc, sy: sc, xMin: -3, xMax: 3, yMin: -3, yMax: 3,
        levels: [0.6, 1.2, 1.8, 2.4, 3.0, 3.6, 4.1], N: 36,
      });
      for (const [lx, ly, lbl, col] of [
        [px(-1.05), py(0.5) - 8, "⛰️ Peak A (4.2)", "var(--mv-mint-ink)"],
        [px(1.15), py(-0.55) + 18, "⛰️ Peak B (3.1)", "var(--mv-sky-ink)"],
      ]) {
        ctx.shape(bgLayer, "rect", { x: lx - 48, y: ly - 12, width: 96, height: 17, rx: 8, fill: "var(--mv-svg-panel)", "fill-opacity": "0.88" });
        placeLabel(ctx, bgLayer, lx, ly, lbl, col, "middle", 11);
      }
      drawSidePanel(ctx, bgLayer, 392, 42, 224, 316, "Steepest Path Gauge");
    }

    const probeHandle = ctx.handle(handleLayer, px(probe[0]), py(probe[1]), {
      color: "var(--mv-svg-blue)", r: 14, hitR: 26, label: "💧", pulse: true,
      attrs: { "aria-label": "Drag raindrop probe" },
      onDrag: {
        onMove: (mx, my) => {
          probe = [clamp((mx - ox) / sc, -3, 3), clamp((oy - my) / sc, -2.8, 2.8)];
          render();
        },
        onEnd: () => releaseDrop(probe[0], probe[1]),
      },
    });

    function releaseDrop(x0, y0) {
      const path = tracePath(x0, y0, flowMode);
      drops.push({ path, progress: 1 });
      if (drops.length > 8) drops.shift();
      ctx.sfx.tone(flowMode === "ascent" ? 560 : 340, 0.09);
      startAnim();
    }

    function startAnim() {
      if (animId) return;
      const tick = () => {
        let moving = false;
        for (const d of drops) {
          if (d.progress < d.path.length) {
            d.progress = Math.min(d.path.length, d.progress + 1.4);
            moving = true;
          }
        }
        render();
        if (moving) animId = requestAnimationFrame(tick);
        else animId = null;
      };
      animId = requestAnimationFrame(tick);
    }

    ctx.onCleanup(() => { if (animId) cancelAnimationFrame(animId); });

    ctx.drag(mapHit, {
      onStart: (mx, my) => {
        const x0 = clamp((mx - ox) / sc, -3, 3), y0 = clamp((oy - my) / sc, -2.8, 2.8);
        probe = [x0, y0];
        releaseDrop(x0, y0);
      },
      onMove: (mx, my) => {
        probe = [clamp((mx - ox) / sc, -3, 3), clamp((oy - my) / sc, -2.8, 2.8)];
        render();
      },
      onEnd: () => releaseDrop(probe[0], probe[1]),
    });

    function render() {
      flowLayer.replaceChildren();
      const preview = tracePath(probe[0], probe[1], flowMode);
      if (preview.length > 1) {
        ctx.shape(flowLayer, "polyline", {
          points: preview.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" "),
          fill: "none", stroke: flowMode === "ascent" ? "var(--mv-svg-amber-stroke)" : "var(--mv-svg-blue)",
          "stroke-width": 2.5, "stroke-dasharray": "5 4",
        });
      }
      for (const d of drops) {
        const idx = Math.max(1, Math.min(d.path.length, Math.floor(d.progress)));
        const sub = d.path.slice(0, idx);
        if (sub.length > 1) {
          ctx.shape(flowLayer, "polyline", {
            points: sub.map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" "),
            fill: "none", stroke: flowMode === "ascent" ? "var(--mv-svg-amber-stroke)" : "var(--mv-svg-blue)",
            "stroke-width": 3, "stroke-linecap": "round",
          });
        }
        const tip = sub[sub.length - 1];
        ctx.shape(flowLayer, "circle", {
          cx: px(tip[0]), cy: py(tip[1]), r: 5.5,
          fill: flowMode === "ascent" ? "var(--mv-svg-amber-stroke)" : "var(--mv-svg-blue)",
          stroke: "var(--mv-svg-panel)", "stroke-width": 1.8,
        });
      }
      const [gx, gy] = grad(probe[0], probe[1]);
      const mag = Math.hypot(gx, gy);
      const z = terrain(probe[0], probe[1]);
      const sign = flowMode === "ascent" ? 1 : -1;
      if (mag > 0.05) {
        const scaleArr = Math.min(0.95, mag * 0.45) / mag;
        drawArrow(ctx, flowLayer, px(probe[0]), py(probe[1]), px(probe[0] + sign * gx * scaleArr), py(probe[1] + sign * gy * scaleArr), flowMode === "ascent" ? "var(--mv-svg-amber-stroke)" : "var(--mv-svg-coral)", { width: 4, headSize: 11 });
      }
      const pX = 416, pW = 176, pBaseY = 300;
      const zPts = preview.map(([x, y], i) => [pX + (i / Math.max(1, preview.length - 1)) * pW, pBaseY - terrain(x, y) * 38]);
      ctx.shape(flowLayer, "line", { x1: pX, y1: pBaseY, x2: pX + pW, y2: pBaseY, stroke: "var(--mv-svg-axis)", "stroke-width": 1.8 });
      if (zPts.length > 1) {
        ctx.shape(flowLayer, "polyline", {
          points: zPts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
          fill: "none", stroke: flowMode === "ascent" ? "var(--mv-svg-amber-stroke)" : "var(--mv-svg-blue)",
          "stroke-width": 3, "stroke-linecap": "round",
        });
      }
      placeLabel(ctx, flowLayer, 504, 106, flowMode === "ascent" ? "Climbing +∇f uphill" : "Flowing −∇f downhill", flowMode === "ascent" ? "var(--mv-svg-amber)" : "var(--mv-svg-blue)", "middle", 12);
      placeLabel(ctx, flowLayer, 504, 330, `|∇f| = ${fmt(mag, 2)} · z = ${fmt(z, 2)}`, "var(--mv-svg-ink)", "middle", 12);

      moveHandle(probeHandle, px(probe[0]), py(probe[1]));
      ctx.status(`${flowMode === "ascent" ? "Climbing +∇f" : "Flowing −∇f"} · Slope |∇f| = ${fmt(mag, 2)}`);
      addReadout(ctx, [
        ["Drop (x, y)", `(${fmt(probe[0], 2)}, ${fmt(probe[1], 2)})`],
        ["Height z", fmt(z, 2), "var(--mv-svg-green)"],
        ["Steepness |∇f|", fmt(mag, 2), "var(--mv-svg-amber)"],
      ]);
    }

    drawContours();
    const modeChips = ctx.chipGroup([["descent", "💧 Roll Down (−∇f)"], ["ascent", "🎈 Float Up (+∇f)"]], flowMode, (v) => { flowMode = v; drops = []; releaseDrop(probe[0], probe[1]); });
    ctx.controls.append(modeChips);
    ctrlRow(ctx, [
      ctx.btn("🌧️ Rain Shower", () => {
        drops = [];
        [[-1.5, 1.1], [-0.4, 0.9], [0.1, -0.1], [1.6, -1.2], [0.6, 0.2]].forEach(([sx0, sy0]) => drops.push({ path: tracePath(sx0, sy0, flowMode), progress: 1 }));
        ctx.sfx.chime(); startAnim();
      }, { className: "mv-btn-sky" }),
      ctx.btn("↺ Clear", () => { drops = []; probe = [1.2, 1.5]; ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" }),
    ]);

    releaseDrop(probe[0], probe[1]);
  }

  // 2.7: Shadow Area Jacobian Tiles
  function mountShadowJacobianTiles(ctx) {
    const svg = ctx.svg("Warped 2D tile parallelogram showing Jacobian area stretch det(J)", "0 0 640 400");
    ctx.stage.append(svg);

    let u = [1.8, 0.4];
    let v = [0.5, 1.5];

    const ox = 186, cy = 210, sc = 56;
    const px = (x) => ox + x * sc;
    const py = (y) => cy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hu = ctx.handle(handleLayer, px(u[0]), py(u[1]), {
      color: "var(--mv-svg-blue)", r: 13, hitR: 26, label: "u", pulse: true,
      attrs: { "aria-label": "Drag first tile edge u" },
      onDrag: { onMove: (mx, my) => { u = [clamp((mx - ox) / sc, -2.5, 2.5), clamp((cy - my) / sc, -2.5, 2.5)]; render(); } },
    });
    const hv = ctx.handle(handleLayer, px(v[0]), py(v[1]), {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "v",
      attrs: { "aria-label": "Drag second tile edge v" },
      onDrag: { onMove: (mx, my) => { v = [clamp((mx - ox) / sc, -2.5, 2.5), clamp((cy - my) / sc, -2.5, 2.5)]; render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      // Unit square reference
      ctx.shape(drawLayer, "rect", {
        x: px(0), y: py(1), width: sc, height: sc,
        fill: "var(--mv-svg-grid)", "fill-opacity": "0.38", stroke: "var(--mv-svg-muted)", "stroke-dasharray": "4 4", "stroke-width": 1.5,
      });

      const det = u[0] * v[1] - u[1] * v[0];
      const absDet = Math.abs(det);
      const pts = [[0, 0], u, [u[0] + v[0], u[1] + v[1]], v].map(([x, y]) => `${px(x).toFixed(1)},${py(y).toFixed(1)}`).join(" ");

      ctx.shape(drawLayer, "polygon", {
        points: pts,
        fill: det >= 0 ? "var(--mv-svg-green-fill)" : "var(--mv-svg-coral-fill)",
        stroke: det >= 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)",
        "stroke-width": 2.4,
      });
      drawArrow(ctx, drawLayer, ox, cy, px(u[0]), py(u[1]), "var(--mv-svg-blue)", { width: 4 });
      drawArrow(ctx, drawLayer, ox, cy, px(v[0]), py(v[1]), "var(--mv-svg-coral)", { width: 4 });

      drawSidePanel(ctx, drawLayer, 374, 42, 242, 316, "Tile Stretch Factor |det J|");
      const barBase = 286;
      const hUnit = 40;
      const hWarp = clamp(absDet * 40, 4, 180);
      ctx.shape(drawLayer, "rect", { x: 422, y: barBase - hUnit, width: 52, height: hUnit, rx: 8, fill: "var(--mv-svg-muted)" });
      ctx.shape(drawLayer, "rect", { x: 512, y: barBase - hWarp, width: 52, height: hWarp, rx: 8, fill: det >= 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)" });
      placeLabel(ctx, drawLayer, 448, barBase + 18, "Unit 1", "var(--mv-svg-muted)", "middle", 11);
      placeLabel(ctx, drawLayer, 538, barBase + 18, "Shadow", det >= 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)", "middle", 11);
      placeLabel(ctx, drawLayer, 538, barBase - hWarp - 8, fmt(absDet, 2), "var(--mv-svg-ink)", "middle", 12);
      placeLabel(ctx, drawLayer, 495, 336, det < -0.02 ? "Flipped Orientation (det < 0)" : Math.abs(det) < 0.05 ? "Squished Flat (det ≈ 0)" : `Area = ${fmt(absDet, 2)}× unit`, "var(--mv-svg-ink)", "middle", 11.5);

      moveHandle(hu, px(u[0]), py(u[1]));
      moveHandle(hv, px(v[0]), py(v[1]));

      ctx.status(`Jacobian det(J) = ${fmt(det, 2)} → Shadow Area = ${fmt(absDet, 2)}×`, absDet < 0.05 ? "warn" : "good");
      addReadout(ctx, [
        ["Edge u", `(${fmt(u[0], 1)}, ${fmt(u[1], 1)})`, "var(--mv-svg-blue)"],
        ["Edge v", `(${fmt(v[0], 1)}, ${fmt(v[1], 1)})`, "var(--mv-svg-coral)"],
        ["Signed det(J)", fmt(det, 2), det >= 0 ? "var(--mv-svg-green)" : "var(--mv-svg-coral)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🔍 2× Stretch", () => { u = [2, 0]; v = [0, 2]; ctx.sfx.chime(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("📐 Area-1 Shear", () => { u = [1, 0]; v = [1.4, 1]; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
      ctx.btn("🔄 Flip Tile", () => { const tmp = u; u = v; v = tmp; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-coral" }),
    ]);

    render();
  }

  // 2.8: Tilted Roof Plane
  function mountTiltedRoofPlane(ctx) {
    const svg = ctx.svg("Tilted linear roof plane with parallel contour lines and live slope handles", "0 0 640 400");
    ctx.stage.append(svg);

    let a = 0.8;
    let b = 0.5;
    let pxW = 0.8;
    let pyW = 0.6;
    const z0 = 2.0;

    const ox = 180, cy = 200, sc = 48;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const slopeHandle = ctx.handle(handleLayer, 492 + a * 42, 200 - b * 42, {
      color: "var(--mv-svg-amber-stroke)", r: 13, hitR: 26, label: "S", pulse: true,
      attrs: { "aria-label": "Drag roof tilt slopes a and b" },
      onDrag: {
        onMove: (mx, my) => {
          a = Math.round(clamp((mx - 492) / 42, -1.6, 1.6) * 10) / 10;
          b = Math.round(clamp((200 - my) / 42, -1.6, 1.6) * 10) / 10;
          render();
        },
      },
    });

    const walker = ctx.handle(handleLayer, px(pxW), py(pyW), {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "🐦",
      attrs: { "aria-label": "Drag bird on roof map" },
      onDrag: {
        onMove: (mx, my) => {
          pxW = clamp((mx - ox) / sc, -2.3, 2.3);
          pyW = clamp((cy - my) / sc, -2.3, 2.3);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const roofZ = (x, y) => z0 + a * x + b * y;
      marchingContours(ctx, drawLayer, roofZ, {
        ox, oy: cy, sx: sc, sy: sc, xMin: -2.5, xMax: 2.5, yMin: -2.5, yMax: 2.5,
        levels: [-1, 0, 1, 2, 3, 4, 5], N: 24,
      });
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      if (Math.hypot(a, b) > 0.05) {
        drawArrow(ctx, drawLayer, px(pxW), py(pyW), px(pxW + a * 0.7), py(pyW + b * 0.7), "var(--mv-svg-amber-stroke)", { width: 4 });
      }

      drawSidePanel(ctx, drawLayer, 366, 36, 252, 328, "Roof Tilt Pad (a, b)");
      drawGrid(ctx, drawLayer, { ox: 492, oy: 200, sx: 42, sy: 42, xMin: -2, xMax: 2, yMin: -2, yMax: 2, showLabels: false });
      drawArrow(ctx, drawLayer, 492, 200, 492 + a * 42, 200 - b * 42, "var(--mv-svg-amber-stroke)", { width: 3.5 });

      const zHere = roofZ(pxW, pyW);
      placeLabel(ctx, drawLayer, 492, 338, `z = 2 + ${fmt(a, 1)}x + ${fmt(b, 1)}y = ${fmt(zHere, 2)}`, "var(--mv-svg-ink)", "middle", 11.5);

      moveHandle(slopeHandle, 492 + a * 42, 200 - b * 42);
      moveHandle(walker, px(pxW), py(pyW));

      ctx.status(`Flat roof plane: parallel straight contours · z = ${fmt(zHere, 2)}`);
      addReadout(ctx, [
        ["East Tilt a", fmt(a, 1), "var(--mv-svg-amber)"],
        ["North Tilt b", fmt(b, 1), "var(--mv-svg-blue)"],
        ["Roof Height z", fmt(zHere, 2), "var(--mv-svg-green)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🏠 Gable Tilt", () => { a = 0.8; b = 0.5; ctx.sfx.pop(); render(); }, { className: "mv-btn-amber" }),
      ctx.btn("📏 Flat Deck", () => { a = 0; b = 0; ctx.sfx.chime(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("🧭 East Only", () => { a = 1.0; b = 0; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "topo-elevation-slices",
      tier: "7-12",
      icon: "🗺️",
      title: "Topographic Elevation Slices",
      prompt: "Drag endpoints A and B across the island map to cut any hiking trail and watch its ups and downs!",
      speech: {
        en: "Drag points A and B on the contour map to slice a hiking trail elevation profile!",
        fr: "Déplace les points A et B sur la carte pour tracer le profil d'altitude du sentier !",
        zh: "拖动地图上的A和B两点，看看连线路径上的海拔起伏剖面图！",
        yue: "拖動地圖上面嘅A同B兩點，睇下條路線嘅海拔高低剖面圖！",
      },
      biggerIdea: {
        summary: "A topographic map flattens mountains into rings. Stretching a line from A to B shows every climb, ridge, and valley you cross along that exact trail.",
        formula: "h(t) = f(A + t(B − A)),   t ∈ [0, 1]",
        note: "Parameterizing the segment r(t) = A + t(B − A) turns a 2D height map into a 1D elevation profile h(t).",
      },
      mount: (ctx) => mountTopoElevationSlices(wrapCtx(ctx)),
    },
    {
      id: "north-east-partial-slopes",
      tier: "7-12",
      icon: "🧭",
      title: "North vs East Partial Slopes",
      prompt: "Walk the hiker across the hill to compare East step slope with North step slope!",
      speech: {
        en: "Move the hiker to compare the East slope and North slope at the same spot!",
        fr: "Déplace le randonneur pour comparer la pente Est et la pente Nord au même endroit !",
        zh: "移动小徒步者，比较同一个地点向东和向北两个方向的坡度！",
        yue: "移動行山者，比較同一個位置向東同向北兩個方向嘅斜率！",
      },
      biggerIdea: {
        summary: "On a hillside, walking East might climb gently while turning North plunges steeply! Measuring each direction separately gives the two partial slopes.",
        formula: "East slope ≈ Δz/Δx  (y fixed) · North slope ≈ Δz/Δy  (x fixed)",
        note: "Partial derivatives hold all variables fixed except one, isolating directional rates of change.",
      },
      mount: (ctx) => mountNorthEastPartialSlopes(wrapCtx(ctx)),
    },
    {
      id: "saddle-pass-explorer",
      tier: "7-12",
      icon: "🐴",
      title: "Saddle Mountain Pass",
      prompt: "Ride the pony across a mountain saddle—go up toward the peaks East-West, or down the valleys North-South!",
      speech: {
        en: "Explore the mountain saddle! One slice bends up like a valley, the other bends down like an arch.",
        fr: "Explore le col de montagne ! Une coupe monte en U, l'autre descend en arche.",
        zh: "来探索马鞍山口！东西方向像山谷一样往上弯，南北方向像拱桥一样往下弯。",
        yue: "嚟探索馬鞍山口啦！東西方向似山谷向上彎，南北方向似拱橋向下彎。",
      },
      biggerIdea: {
        summary: "At the center of a horse's saddle, you sit at the bottom between the front horn and back cantle, yet at the top between the left and right stirrups! Neither a pure peak nor a pure pit.",
        formula: "z = x² − y²\n∂²z/∂x² = +2 > 0 (U-shape),  ∂²z/∂y² = −2 < 0 (arch)",
        note: "At (0, 0), ∇z = (0, 0) is a critical point, yet f(x, 0) = x² > 0 while f(0, y) = −y² < 0. Opposite-sign curvatures create a hyperbolic saddle point.",
      },
      mount: (ctx) => mountSaddlePassExplorer(wrapCtx(ctx)),
    },
    {
      id: "two-var-volume-grids",
      tier: "7-12",
      icon: "🧱",
      title: "Two-Variable Volume Grids",
      prompt: "Step the grid from 2×2 to 8×8 and drag the height handle to see square blocks add up to smooth volume!",
      speech: {
        en: "Change the grid size and height to watch column blocks add up to exact volume!",
        fr: "Change la finesse de la grille pour voir les colonnes approcher le volume exact !",
        zh: "加密网格尺寸并拖动高度手柄，看看小方柱体积和怎样逼近真实体积！",
        yue: "加密網格尺寸同拖動高度手柄，睇下小方柱體積點樣逼近真實體積！",
      },
      biggerIdea: {
        summary: "To find the volume under a wavy roof, chop the floor into tiny squares, build a flat-topped block over each square, and add them all together!",
        formula: "V ≈ Σ_{i,j} f(x_i, y_j) Δx Δy",
        note: "Refining grid step Δx, Δy → 0 converges the discrete block sum to the double integral ∬ f(x, y) dA.",
      },
      mount: (ctx) => mountTwoVarVolumeGrids(wrapCtx(ctx)),
    },
    {
      id: "whirlpool-fountain-arrows",
      tier: "7-12",
      icon: "🌊",
      title: "Whirlpool vs Fountain Arrows",
      prompt: "Mix whirlpool spin and fountain burst, then launch the paper boat to see where the current carries it!",
      speech: {
        en: "Switch between whirlpool, fountain, and spiral currents and watch the paper boat float!",
        fr: "Alterne tourbillon, fontaine et spirale pour voir où le bateau en papier dérive !",
        zh: "切换漩涡、喷泉和螺旋水流，看看小纸船会沿着什么轨迹漂流！",
        yue: "切換漩渦、噴泉同螺旋水流，睇下隻紙船會沿住乜嘢軌跡飄流！",
      },
      biggerIdea: {
        summary: "Every point in a stream can have a push arrow! Fountain arrows burst straight outward, whirlpool arrows loop around in circles, and mixing them creates spirals.",
        formula: "v(x, y) = α(x, y) + β(−y, x)",
        note: "Divergence 2α governs radial expansion/drainage while vorticity 2β governs rotation speed.",
      },
      mount: (ctx) => mountWhirlpoolFountainArrows(wrapCtx(ctx)),
    },
    {
      id: "gradient-raindrop-flow",
      tier: "7-12",
      icon: "💧",
      title: "Gradient Raindrop Flow",
      prompt: "Tap anywhere on the twin hills to drop a raindrop and watch it race straight downhill!",
      speech: {
        en: "Drop a raindrop anywhere on the hills and watch it race perpendicular to the rings!",
        fr: "Dépose une goutte sur les collines et regarde-la filer droit vers le bas !",
        zh: "在两座小山上点一点放下雨滴，看看它怎样垂直穿过等高线流下去！",
        yue: "喺兩座小山上面點一下放落雨滴，睇下佢點樣垂直穿過等高線流落去！",
      },
      biggerIdea: {
        summary: "Water never takes the scenic route around a hill—it always tumbles straight down the steepest drop! Notice how every raindrop crosses each contour ring at a crisp right angle.",
        formula: "x'(t) = −∇f(x, y)  (steepest descent)\nx'(t) = +∇f(x, y)  (steepest ascent)",
        note: "Because f is constant along any level curve, the tangent to a level curve is orthogonal to ∇f. Integral curves of ±∇f therefore intersect level curves at 90°.",
      },
      mount: (ctx) => mountGradientRaindropFlow(wrapCtx(ctx)),
    },
    {
      id: "shadow-jacobian-tiles",
      tier: "7-12",
      icon: "🔲",
      title: "Shadow Area Jacobian Tiles",
      prompt: "Drag the two tile corners u and v to stretch, shear, or flip the shadow tile and measure its area!",
      speech: {
        en: "Drag edges u and v to stretch or shear the unit tile and watch its area factor change!",
        fr: "Déplace les côtés u et v pour étirer ou cisailler le carré et voir son aire changer !",
        zh: "拖动两条边向量u和v，看看单位正方形变形后的面积放大倍数！",
        yue: "拖動兩條邊向量u同v，睇下單位正方形變形後面積放大咗幾多倍！",
      },
      biggerIdea: {
        summary: "When a camera or map stretches flat ground into tilted tiles, every little square stretches by the exact same area factor—the determinant of the edge vectors!",
        formula: "Area = |det[u  v]| = |u_x v_y − u_y v_x|",
        note: "In multivariable integration, the Jacobian determinant |det J| accounts for local area distortion when changing coordinates.",
      },
      mount: (ctx) => mountShadowJacobianTiles(wrapCtx(ctx)),
    },
    {
      id: "tilted-roof-plane",
      tier: "7-12",
      icon: "🏠",
      title: "Tilted Roof Plane",
      prompt: "Drag the tilt handle (a, b) to slant the roof and watch every contour line stay straight and parallel!",
      speech: {
        en: "Tilt the roof plane slopes a and b and see why flat planes always have parallel contour lines!",
        fr: "Incline les pentes a et b du toit pour voir ses lignes de niveau rester parallèles !",
        zh: "拖动倾斜手柄改变屋顶坡度a和b，看看为什么平面等高线永远是平行直线！",
        yue: "拖動傾斜手柄改變屋頂斜率a同b，睇下點解平面等高線永遠係平行直線！",
      },
      biggerIdea: {
        summary: "Unlike curvy domes or bowls, a flat slanted roof climbs at the exact same steepness everywhere—so its height rings become straight, evenly spaced stripes!",
        formula: "z = z₀ + a x + b y,   ∇z = (a, b) = const",
        note: "Constant gradient implies planar level sets ax + by = c − z₀ with uniform spacing proportional to 1/√(a² + b²).",
      },
      mount: (ctx) => mountTiltedRoofPlane(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("multivariable", "u2-slices-flows", chapters);
  }
})();
