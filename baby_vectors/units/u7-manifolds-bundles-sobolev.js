/* Unit 7 (PhD): Tangent Bundles, Lie Brackets, Parallel Transport, Levi-Civita, Stokes, Clifford, Hairy-Ball & Sobolev (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyVecKit;
  const { clamp, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, makeClip, drawGrid, drawArrow, placeLabel, callout } = K;

  // 7.1: Tangent Bundles & Pushforward df
  function mountTangentPushforward(ctx) {
    const svg = ctx.svg("Domain chart M and curved image N showing Jacobian pushforward dPhi of tangent vector v", "0 0 640 400");
    ctx.stage.append(svg);

    let p = [1.4, 0.8];
    let v = [0.8, 0.6];
    let mapKind = "polar";

    const oxL = 160, oxR = 475, oy = 225, sc = 42;
    const toL = (x, y) => [oxL + x * sc, oy - y * sc];
    const toR = (x, y) => [oxR + x * 30, oy - y * 30];

    const phi = (u, w) => {
      if (mapKind === "polar") {
        const r = clamp(u, 0.5, 2.6);
        return [r * Math.cos(w), r * Math.sin(w)];
      }
      return [u * u - w * w, 2 * u * w];
    };
    const dPhi = (u, w, vu, vw) => {
      if (mapKind === "polar") {
        const r = clamp(u, 0.5, 2.6);
        const dx = Math.cos(w) * vu - r * Math.sin(w) * vw;
        const dy = Math.sin(w) * vu + r * Math.cos(w) * vw;
        return [dx, dy];
      }
      return [2 * u * vu - 2 * w * vw, 2 * w * vu + 2 * u * vw];
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hp = ctx.handle(handleLayer, ...toL(...p), {
      color: "var(--vec-svg-violet)",
      r: 11,
      hitR: 24,
      label: "p",
      attrs: { "aria-label": "Drag base point p on manifold chart" },
      onDrag: {
        onMove: (px, py) => {
          p = [clamp((px - oxL) / sc, 0.6, 2.4), clamp((oy - py) / sc, -1.6, 1.8)];
          render();
        },
      },
    });
    const hv = ctx.handle(handleLayer, ...toL(p[0] + v[0], p[1] + v[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag tangent arrow v in TpM" },
      onDrag: {
        onMove: (px, py) => {
          v = [clamp((px - oxL) / sc - p[0], -1.4, 1.4), clamp((oy - py) / sc - p[1], -1.4, 1.4)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "rect", { x: 24, y: 40, width: 274, height: 324, rx: 14, class: "vec-svg-panel", "stroke-width": 1.4 });
      ctx.shape(drawLayer, "rect", { x: 332, y: 40, width: 284, height: 324, rx: 14, class: "vec-svg-panel", "stroke-width": 1.4 });
      placeLabel(ctx, drawLayer, 161, 62, "Chart (u, w) ∈ M", "var(--vec-svg-ink)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 474, 62, "Target Φ(M) ∈ ℝ²", "var(--vec-svg-ink)", "middle", 12.5);

      // Grid lines on chart & pushed-forward grid on target
      for (let u = 0.6; u <= 2.41; u += 0.45) {
        const ptsL = [], ptsR = [];
        for (let i = 0; i <= 24; i++) {
          const w = -1.6 + (i / 24) * 3.2;
          ptsL.push(toL(u, w).map((n) => fmt(n, 1)).join(","));
          ptsR.push(toR(...phi(u, w)).map((n) => fmt(n, 1)).join(","));
        }
        ctx.shape(drawLayer, "polyline", { points: ptsL.join(" "), fill: "none", stroke: "var(--vec-svg-grid)", "stroke-width": 1.2 });
        ctx.shape(drawLayer, "polyline", { points: ptsR.join(" "), fill: "none", stroke: "var(--vec-svg-grid)", "stroke-width": 1.2 });
      }
      for (let w = -1.6; w <= 1.61; w += 0.64) {
        const ptsL = [], ptsR = [];
        for (let i = 0; i <= 20; i++) {
          const u = 0.6 + (i / 20) * 1.8;
          ptsL.push(toL(u, w).map((n) => fmt(n, 1)).join(","));
          ptsR.push(toR(...phi(u, w)).map((n) => fmt(n, 1)).join(","));
        }
        ctx.shape(drawLayer, "polyline", { points: ptsL.join(" "), fill: "none", stroke: "var(--vec-svg-grid)", "stroke-width": 1.2 });
        ctx.shape(drawLayer, "polyline", { points: ptsR.join(" "), fill: "none", stroke: "var(--vec-svg-grid)", "stroke-width": 1.2 });
      }

      const [fpX, fpY] = phi(p[0], p[1]);
      const [dfX, dfY] = dPhi(p[0], p[1], v[0], v[1]);
      const sL0 = toL(p[0], p[1]), sL1 = toL(p[0] + v[0], p[1] + v[1]);
      const sR0 = toR(fpX, fpY), sR1 = toR(fpX + dfX, fpY + dfY);

      drawArrow(ctx, drawLayer, ...sL0, ...sL1, "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, ...sR0, ...sR1, "var(--vec-svg-green)", { width: 5.5 });
      ctx.shape(drawLayer, "circle", { cx: sR0[0], cy: sR0[1], r: 5, fill: "var(--vec-svg-violet)" });

      moveHandle(hp, ...sL0);
      moveHandle(hv, ...sL1);

      const stretch = Math.hypot(dfX, dfY) / Math.max(0.05, Math.hypot(v[0], v[1]));
      ctx.status(`dΦ_p(v) = (${fmt(dfX, 2)}, ${fmt(dfY, 2)}) · Local stretch = ${fmt(stretch, 2)}×`);
      addReadout(ctx, [
        ["Base p", `(${fmt(p[0], 2)}, ${fmt(p[1], 2)})`, "var(--vec-svg-violet)"],
        ["Tangent v", `(${fmt(v[0], 2)}, ${fmt(v[1], 2)})`, "var(--vec-svg-blue)"],
        ["Pushforward dΦ(v)", `(${fmt(dfX, 2)}, ${fmt(dfY, 2)})`, "var(--vec-svg-green)"],
      ]);
    }

    const mChips = ctx.chipGroup([["polar", "Polar (r, θ)"], ["conf", "Conformal z²"]], "polar", (val) => { mapKind = val; ctx.sfx.chime(); render(); });
    ctx.controls.append(mChips);
    render();
  }

  // 7.2: Lie Bracket [X, Y] of Vector Fields
  function mountLieBracket(ctx) {
    const svg = ctx.svg("Lie bracket commutator gap after flowing along X, Y, minus X, minus Y", "0 0 640 400");
    ctx.stage.append(svg);

    let p = [1.4, 1.0];
    let eps = 0.6;
    let pair = "rotScale";

    const ox = 310, oy = 215, sc = 54;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const pairs = {
      rotScale: { X: (x, y) => [x, 0.2 * y], Y: (x, y) => [-y, x], note: "Non-commuting [X, Y] ≠ 0" },
      shearSpin: { X: (x, y) => [y, 0], Y: (x, y) => [0, x], note: "[y∂x, x∂y] = y∂y − x∂x" },
      commute: { X: () => [1.0, 0.2], Y: () => [0.2, 1.0], note: "Constant fields: [X, Y] = 0" },
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hp = ctx.handle(handleLayer, toPx(p[0]), toPy(p[1]), {
      color: "var(--vec-svg-violet)",
      r: 12,
      hitR: 25,
      label: "p",
      pulse: true,
      attrs: { "aria-label": "Drag starting point p" },
      onDrag: { onMove: (px, py) => { p = [clamp((px - ox) / sc, -3.2, 3.2), clamp((oy - py) / sc, -2.5, 2.5)]; render(); } },
    });

    function rkStep(fn, pt, dt) {
      const k1 = fn(pt[0], pt[1]);
      const k2 = fn(pt[0] + 0.5 * dt * k1[0], pt[1] + 0.5 * dt * k1[1]);
      return [pt[0] + dt * k2[0], pt[1] + dt * k2[1]];
    }

    function flow(fn, pt, totalT) {
      const steps = 16;
      const dt = totalT / steps;
      const out = [pt];
      let cur = pt;
      for (let i = 0; i < steps; i++) {
        cur = rkStep(fn, cur, dt);
        out.push(cur);
      }
      return out;
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -3, yMax: 3 });

      const { X, Y, note } = pairs[pair];
      const s1 = flow(X, p, eps);
      const s2 = flow(Y, s1[s1.length - 1], eps);
      const s3 = flow(X, s2[s2.length - 1], -eps);
      const s4 = flow(Y, s3[s3.length - 1], -eps);
      const end = s4[s4.length - 1];

      const drawSeg = (pts, col) => ctx.shape(drawLayer, "polyline", { points: pts.map((q) => `${fmt(toPx(q[0]), 1)},${fmt(toPy(q[1]), 1)}`).join(" "), fill: "none", stroke: col, "stroke-width": 4 });
      drawSeg(s1, "var(--vec-svg-blue)");
      drawSeg(s2, "var(--vec-svg-amber-stroke)");
      drawSeg(s3, "var(--vec-svg-blue)");
      drawSeg(s4, "var(--vec-svg-amber-stroke)");

      const gap = [end[0] - p[0], end[1] - p[1]];
      const gapNorm = Math.hypot(gap[0], gap[1]);
      drawArrow(ctx, drawLayer, toPx(p[0]), toPy(p[1]), toPx(end[0]), toPy(end[1]), "var(--vec-svg-coral)", { width: 5.5 });

      moveHandle(hp, toPx(p[0]), toPy(p[1]));
      ctx.status(gapNorm < 0.03 ? "Closed loop! Commuting flows give [X, Y] = 0!" : `Flow gap ≈ ε²[X, Y] = (${fmt(gap[0], 2)}, ${fmt(gap[1], 2)})`, gapNorm < 0.03 ? "good" : "");
      addReadout(ctx, [
        ["Loop Gap", `(${fmt(gap[0], 2)}, ${fmt(gap[1], 2)})`, gapNorm < 0.03 ? "var(--vec-svg-green)" : "var(--vec-svg-coral)"],
        ["‖Gap‖ / ε²", fmt(gapNorm / (eps * eps), 2)],
        ["Bracket Note", note],
      ]);
    }

    const pChips = ctx.chipGroup([["rotScale", "Stretch + Spin"], ["shearSpin", "Cross Shear"], ["commute", "Commuting"]], "rotScale", (v) => { pair = v; ctx.sfx.pop(); render(); });
    ctx.controls.append(pChips);
    const epsChips = ctx.chipGroup([["0.4", "ε = 0.4"], ["0.6", "ε = 0.6"], ["0.8", "ε = 0.8"]], "0.6", (v) => { eps = Number(v); render(); });
    ctx.controls.append(epsChips);
    render();
  }

  // 7.3: Parallel Transport Holonomy on Sphere/Cone
  function mountParallelTransport(ctx) {
    const svg = ctx.svg("Parallel transport around curved spherical triangle revealing holonomy rotation angle", "0 0 640 400");
    ctx.stage.append(svg);

    let lonSpan = Math.PI * 0.5; // 90 deg triangle -> 90 deg holonomy!
    let sProg = 0.99;

    const ox = 255, oy = 205, R = 148;
    const projSphere = (lat, lon) => [
      ox + R * Math.cos(lat) * Math.sin(lon),
      oy - R * Math.sin(lat) * 0.9 - R * 0.22 * Math.cos(lat) * Math.cos(lon),
    ];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hProg = ctx.handle(handleLayer, ox, oy, {
      color: "var(--vec-svg-green)",
      r: 13,
      hitR: 26,
      label: "s",
      pulse: true,
      attrs: { "aria-label": "Drag arrow along spherical holonomy loop" },
      onDrag: {
        onMove: (px) => {
          sProg = clamp((px - 80) / 360, 0.01, 0.99);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: R, fill: "var(--vec-svg-blue-fill)", "fill-opacity": 0.25, stroke: "var(--vec-svg-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "ellipse", { cx: ox, cy: oy + 10, rx: R, ry: 34, fill: "none", stroke: "var(--vec-svg-grid)", "stroke-width": 1.4, "stroke-dasharray": "4 4" });

      // Loop: North Pole -> Eq (lon=0) -> Eq (lon=lonSpan) -> North Pole
      const nPole = projSphere(Math.PI * 0.5, 0);
      const eq0 = projSphere(0, -0.35);
      const eq1 = projSphere(0, -0.35 + lonSpan);

      const drawArc = (fn, steps, col) => {
        const pts = [];
        for (let i = 0; i <= steps; i++) pts.push(fn(i / steps).map((n) => fmt(n, 1)).join(","));
        ctx.shape(drawLayer, "polyline", { points: pts.join(" "), fill: "none", stroke: col, "stroke-width": 3 });
      };
      drawArc((t) => projSphere(Math.PI * 0.5 * (1 - t), -0.35), 20, "var(--vec-svg-blue)");
      drawArc((t) => projSphere(0, -0.35 + lonSpan * t), 20, "var(--vec-svg-amber-stroke)");
      drawArc((t) => projSphere(Math.PI * 0.5 * t, -0.35 + lonSpan), 20, "var(--vec-svg-violet)");

      // Arrow orientation along 3-leg loop
      let pt, angVec;
      if (sProg < 0.33) {
        const t = sProg / 0.33;
        pt = projSphere(Math.PI * 0.5 * (1 - t), -0.35);
        angVec = Math.PI * 0.5; // pointing straight South along meridian
      } else if (sProg < 0.66) {
        const t = (sProg - 0.33) / 0.33;
        pt = projSphere(0, -0.35 + lonSpan * t);
        angVec = Math.PI * 0.5; // stays pointing South relative to equator!
      } else {
        const t = (sProg - 0.66) / 0.34;
        pt = projSphere(Math.PI * 0.5 * t, -0.35 + lonSpan);
        angVec = Math.PI * 0.5 - lonSpan * t; // rotates relative to starting frame!
      }

      const startPt = nPole;
      drawArrow(ctx, drawLayer, startPt[0], startPt[1], startPt[0] + 38, startPt[1] + 20, "var(--vec-svg-muted)", { width: 3.5, dash: "4 3" });
      const vx = Math.cos(angVec) * 42, vy = Math.sin(angVec) * 42;
      drawArrow(ctx, drawLayer, pt[0], pt[1], pt[0] + vx, pt[1] + vy, "var(--vec-svg-green)", { width: 5.5 });

      // Holonomy readout card on right
      const deg = (lonSpan * 180) / Math.PI;
      ctx.shape(drawLayer, "rect", { x: 434, y: 78, width: 184, height: 226, rx: 14, class: "vec-svg-panel", "stroke-width": 1.6 });
      placeLabel(ctx, drawLayer, 526, 108, "Gauss-Bonnet Holonomy", "var(--vec-svg-ink)", "middle", 12);
      callout(ctx, drawLayer, 526, 165, `Δθ = ${fmt(deg, 1)}°`, { stroke: "var(--vec-svg-green)", fontSize: 15 });
      placeLabel(ctx, drawLayer, 526, 224, `Area = ${fmt(lonSpan, 2)} sr`, "var(--vec-svg-blue)", "middle", 12);
      placeLabel(ctx, drawLayer, 526, 250, "K = +1 on S²", "var(--vec-svg-muted)", "middle", 11.5);

      moveHandle(hProg, pt[0], pt[1]);
      ctx.status(`Enclosed curvature rotates the arrow by Δθ = ${fmt(deg, 1)}° around the loop!`);
      addReadout(ctx, [
        ["Loop Progress", `${Math.round(sProg * 100)}%`],
        ["Holonomy Δθ", `${fmt(deg, 1)}°`, "var(--vec-svg-green)"],
        ["Curvature ∫K dA", `${fmt(lonSpan, 2)} rad`],
      ]);
    }

    const spanChips = ctx.chipGroup([["0.52", "30° Wedge"], ["1.57", "90° Octant"], ["2.09", "120° Wide"]], "1.57", (v) => { lonSpan = Number(v); sProg = 0.99; ctx.sfx.chime(); render(); });
    ctx.controls.append(spanChips);
    render();
  }

  // 7.4: Levi-Civita Connection & Christoffel Drift
  function mountLeviCivitaChristoffel(ctx) {
    const svg = ctx.svg("Polar coordinate Christoffel symbols correcting naive coordinate-constant drift", "0 0 640 400");
    ctx.stage.append(svg);

    let theta = 0.8;
    let r = 2.4;
    let mode = "levicivita";

    const ox = 310, oy = 210, sc = 56;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hPt = ctx.handle(handleLayer, toPx(r * Math.cos(theta)), toPy(r * Math.sin(theta)), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "p",
      pulse: true,
      attrs: { "aria-label": "Drag point around polar circle" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / sc, dy = (oy - py) / sc;
          r = clamp(Math.hypot(dx, dy), 1.0, 2.8);
          theta = Math.atan2(dy, dx);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      for (const ring of [1, 2, 3]) {
        ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: ring * sc, fill: "none", stroke: "var(--vec-svg-grid)", "stroke-width": 1.4 });
      }
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: r * sc, fill: "none", stroke: "var(--vec-svg-blue)", "stroke-width": 2, "stroke-dasharray": "5 4" });

      const px = r * Math.cos(theta), py = r * Math.sin(theta);
      // True Levi-Civita parallel arrow stays constant (1, 0) in flat Euclidean space!
      const lc = [1.4, 0.0];
      // Naive coordinate-constant vector keeps (w^r, w^theta) fixed, so it rotates with theta!
      const naive = [1.4 * Math.cos(theta), 1.4 * Math.sin(theta)];

      if (mode === "both" || mode === "naive") {
        drawArrow(ctx, drawLayer, toPx(px), toPy(py), toPx(px + naive[0]), toPy(py + naive[1]), "var(--vec-svg-coral)", { width: 4.5, dash: "5 4" });
      }
      if (mode === "both" || mode === "levicivita") {
        drawArrow(ctx, drawLayer, toPx(px), toPy(py), toPx(px + lc[0]), toPy(py + lc[1]), "var(--vec-svg-green)", { width: 5.5 });
      }

      moveHandle(hPt, toPx(px), toPy(py));
      const gammaR = -r; // Γ^r_{θθ} = -r
      const gammaT = 1 / Math.max(0.2, r); // Γ^θ_{rθ} = 1/r
      ctx.status(`Levi-Civita cancels Christoffel drift Γ^r_{θθ} = ${fmt(gammaR, 2)}, Γ^θ_{rθ} = ${fmt(gammaT, 2)}`);
      addReadout(ctx, [
        ["Γ^r_{θθ} = −r", fmt(gammaR, 2), "var(--vec-svg-violet)"],
        ["Γ^θ_{rθ} = 1/r", fmt(gammaT, 2), "var(--vec-svg-blue)"],
        ["True Transport", "(1.40, 0.00) Steady", "var(--vec-svg-green)"],
      ]);
    }

    const mChips = ctx.chipGroup([["levicivita", "Levi-Civita ∇=0"], ["naive", "Naive (Drifts!)"], ["both", "Compare Both"]], "levicivita", (v) => { mode = v; ctx.sfx.pop(); render(); });
    ctx.controls.append(mChips);
    render();
  }

  // 7.5: Differential Forms & Stokes' Theorem
  function mountStokesForms(ctx) {
    const svg = ctx.svg("Grid subdivision showing interior boundary edges cancel in Stokes theorem", "0 0 640 400");
    ctx.stage.append(svg);

    let gridN = 2; // 1, 2, 3, 4
    let center = [0, 0];

    const ox = 320, oy = 205, sc = 56;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hC = ctx.handle(handleLayer, toPx(center[0]), toPy(center[1]), {
      color: "var(--vec-svg-violet)",
      r: 12,
      hitR: 25,
      label: "Ω",
      pulse: true,
      attrs: { "aria-label": "Drag Stokes domain Omega" },
      onDrag: { onMove: (px, py) => { center = [clamp((px - ox) / sc, -2.2, 2.2), clamp((oy - py) / sc, -1.3, 1.3)]; render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -3, yMax: 3 });

      const half = 1.6;
      const cell = (2 * half) / gridN;
      let sumCurl = 0;

      for (let i = 0; i < gridN; i++) {
        for (let j = 0; j < gridN; j++) {
          const x0 = center[0] - half + i * cell;
          const y0 = center[1] - half + j * cell;
          const x1 = x0 + cell, y1 = y0 + cell;
          const cx = (x0 + x1) * 0.5, cy = (y0 + y1) * 0.5;
          // Field F = (-y, 1.5x) -> curl = 2.5 constant!
          const curlCell = 2.5 * cell * cell;
          sumCurl += curlCell;

          ctx.shape(drawLayer, "rect", {
            x: toPx(x0) + 3,
            y: toPy(y1) + 3,
            width: cell * sc - 6,
            height: cell * sc - 6,
            rx: 6,
            fill: "var(--vec-svg-green-fill)",
            stroke: gridN > 1 ? "var(--vec-svg-coral)" : "var(--vec-svg-green)",
            "stroke-width": 2,
          });
          ctx.shape(drawLayer, "text", { x: toPx(cx), y: toPy(cy) + 5, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--vec-svg-green)" }, "↺");
        }
      }

      // Outer bold boundary ∂Ω
      ctx.shape(drawLayer, "rect", {
        x: toPx(center[0] - half),
        y: toPy(center[1] + half),
        width: 2 * half * sc,
        height: 2 * half * sc,
        fill: "none",
        stroke: "var(--vec-svg-blue)",
        "stroke-width": 4,
      });

      moveHandle(hC, toPx(center[0]), toPy(center[1]));
      const interiorEdges = 2 * gridN * (gridN - 1);
      ctx.status(`∫_Ω dω = ${fmt(sumCurl, 2)} = ∮_{∂Ω} ω! (${interiorEdges} interior edge pairs cancel)`);
      addReadout(ctx, [
        ["Cells n×n", `${gridN}×${gridN} = ${gridN * gridN}`],
        ["Canceled Edges", `${interiorEdges} pairs`, "var(--vec-svg-coral)"],
        ["Stokes ∫_Ω dω", fmt(sumCurl, 2), "var(--vec-svg-green)"],
      ]);
    }

    const nChips = ctx.chipGroup([["1", "1×1 Cell"], ["2", "2×2 Cells"], ["3", "3×3 Cells"], ["4", "4×4 Cells"]], "2", (v) => { gridN = Number(v); ctx.sfx.chime(); render(); });
    ctx.controls.append(nChips);
    render();
  }

  // 7.6: Clifford Geometric Algebra Cl(2, 0)
  function mountCliffordAlgebra(ctx) {
    const svg = ctx.svg("Clifford geometric algebra rotor sandwich rotation R w R-tilde", "0 0 640 400");
    ctx.stage.append(svg);

    let theta = 1.1; // rotor half-angle is theta/2!
    let w = [2.6, 0.8];

    const ox = 310, oy = 210, sc = 52;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hw = ctx.handle(handleLayer, toPx(w[0]), toPy(w[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "w",
      pulse: true,
      attrs: { "aria-label": "Drag vector w to sandwich-rotate" },
      onDrag: { onMove: (px, py) => { w = [clamp((px - ox) / sc, -3.5, 3.5), clamp((oy - py) / sc, -2.8, 2.8)]; render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -3, yMax: 3 });

      const c = Math.cos(theta * 0.5), s = Math.sin(theta * 0.5); // R = c - s e12
      // Rotor R = u v gives rotation by 2 * halfAngle = theta!
      const rw = [
        w[0] * Math.cos(theta) - w[1] * Math.sin(theta),
        w[0] * Math.sin(theta) + w[1] * Math.cos(theta),
      ];

      drawArrow(ctx, drawLayer, ox, oy, toPx(w[0]), toPy(w[1]), "var(--vec-svg-blue)", { width: 5, opacity: 0.7 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(rw[0]), toPy(rw[1]), "var(--vec-svg-green)", { width: 5.5 });
      placeLabel(ctx, drawLayer, toPx(rw[0]) + 16, toPy(rw[1]) - 8, "RwR̃", "var(--vec-svg-green)");

      moveHandle(hw, toPx(w[0]), toPy(w[1]));
      const deg = Math.round((theta * 180) / Math.PI);
      ctx.status(`Rotor R = ${fmt(c, 2)} − ${fmt(s, 2)} e₁₂ rotates w by ${deg}°!`);
      addReadout(ctx, [
        ["Rotor R = uv", `${fmt(c, 2)} − ${fmt(s, 2)} e₁₂`, "var(--vec-svg-violet)"],
        ["Input w", `(${fmt(w[0], 1)}, ${fmt(w[1], 1)})`, "var(--vec-svg-blue)"],
        ["Rotated RwR̃", `(${fmt(rw[0], 2)}, ${fmt(rw[1], 2)})`, "var(--vec-svg-green)"],
      ]);
    }

    const rChips = ctx.chipGroup([["0.785", "45°"], ["1.57", "90°"], ["2.356", "135°"], ["3.14", "180°"]], "1.1", (v) => { theta = Number(v); ctx.sfx.whoosh(); render(); });
    ctx.controls.append(rChips);
    render();
  }

  // 7.7: Vector Bundles & Hairy-Ball Index
  function mountHairyBallIndex(ctx) {
    const svg = ctx.svg("Poincare-Hopf vector field index on sphere S2 versus combed torus T2", "0 0 640 400");
    ctx.stage.append(svg);

    let surface = "sphere"; // sphere | torus
    let core = [0.4, 0.2];

    const ox = 320, oy = 200, R = 148;
    const toPx = (x) => ox + x * R;
    const toPy = (y) => oy - y * R;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hCore = ctx.handle(handleLayer, toPx(core[0]), toPy(core[1]), {
      color: "var(--vec-svg-coral)",
      r: 12,
      hitR: 25,
      label: "⚡",
      pulse: true,
      attrs: { "aria-label": "Drag singularity cowlick on surface" },
      onDrag: {
        onMove: (px, py) => {
          let x = (px - ox) / R, y = (oy - py) / R;
          const r = Math.hypot(x, y);
          if (r > 0.78) { x = (x / r) * 0.78; y = (y / r) * 0.78; }
          core = [x, y];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      if (surface === "sphere") {
        ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: R, fill: "var(--vec-svg-blue-fill)", "fill-opacity": 0.25, stroke: "var(--vec-svg-axis)", "stroke-width": 2.4 });
        for (let gx = -0.8; gx <= 0.81; gx += 0.24) {
          for (let gy = -0.8; gy <= 0.81; gy += 0.24) {
            if (gx * gx + gy * gy > 0.82) continue;
            // Dipole/source flow radiating out of core (+1) toward antipode (+1)
            const dx = gx - core[0], dy = gy - core[1];
            const d = Math.max(0.08, Math.hypot(dx, dy));
            drawArrow(ctx, drawLayer, toPx(gx), toPy(gy), toPx(gx) + (dx / d) * 14, toPy(gy) - (dy / d) * 14, "var(--vec-svg-green)", { width: 2, headSize: 6.5 });
          }
        }
        moveHandle(hCore, toPx(core[0]), toPy(core[1]));
        hCore.style.display = "";
        ctx.status("Sphere S² (χ = 2): Every combing leaves cowlicks summing to +2!", "warn");
        addReadout(ctx, [["Surface", "Sphere S² (χ = 2)", "var(--vec-svg-blue)"], ["Visible Index", "+1 (+1 back = +2)", "var(--vec-svg-coral)"], ["Smooth Comb?", "Impossible!"]]);
      } else {
        ctx.shape(drawLayer, "ellipse", { cx: ox, cy: oy, rx: 190, ry: 118, fill: "var(--vec-svg-green-fill)", "fill-opacity": 0.25, stroke: "var(--vec-svg-axis)", "stroke-width": 2.4 });
        ctx.shape(drawLayer, "ellipse", { cx: ox, cy: oy, rx: 66, ry: 34, fill: "var(--vec-svg-panel)", stroke: "var(--vec-svg-axis)", "stroke-width": 2.4 });
        for (let i = 0; i < 16; i++) {
          const th = (i / 16) * Math.PI * 2;
          const x = ox + 132 * Math.cos(th), y = oy - 78 * Math.sin(th);
          const tx = -132 * Math.sin(th), ty = -78 * Math.cos(th);
          const n = Math.hypot(tx, ty);
          drawArrow(ctx, drawLayer, x, y, x + (tx / n) * 24, y + (ty / n) * 24, "var(--vec-svg-green)", { width: 3.5, headSize: 8 });
        }
        hCore.style.display = "none";
        ctx.status("Torus T² (χ = 0): Smoothly combed everywhere with ZERO cowlicks!", "good");
        addReadout(ctx, [["Surface", "Torus T² (χ = 0)", "var(--vec-svg-green)"], ["Total Index Σ", "0 (Zero singularities)", "var(--vec-svg-green)"], ["Smooth Comb?", "Yes!"]]);
      }
    }

    const sChips = ctx.chipGroup([["sphere", "Sphere S² (χ=2)"], ["torus", "Torus T² (χ=0)"]], "sphere", (v) => { surface = v; ctx.sfx.chime(); render(); });
    ctx.controls.append(sChips);
    render();
  }

  // 7.8: Sobolev H¹ Energy Norms
  function mountSobolevNorms(ctx) {
    const svg = ctx.svg("High-frequency perturbation comparing small L2 amplitude with large H1 gradient energy", "0 0 640 400");
    ctx.stage.append(svg);

    let amp = 0.25;
    let freq = 6;
    const ox = 66, oy = 205, w = 516, scY = 120;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hAmp = ctx.handle(handleLayer, ox + w * 0.25, oy - amp * scY, {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "A",
      pulse: true,
      attrs: { "aria-label": "Drag wave amplitude A" },
      onDrag: { onMove: (_px, py) => { amp = clamp((oy - py) / scY, 0.05, 0.85); render(); } },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: ox + w, y2: oy, stroke: "var(--vec-svg-axis)", "stroke-width": 1.8 });
      ctx.shape(drawLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 358, stroke: "var(--vec-svg-axis)", "stroke-width": 1.8 });

      const pts = [];
      for (let i = 0; i <= 180; i++) {
        const x = (i / 180) * Math.PI * 2;
        const y = amp * Math.sin(freq * x);
        pts.push(`${fmt(ox + (i / 180) * w, 1)},${fmt(oy - y * scY, 1)}`);
      }
      ctx.shape(drawLayer, "polyline", { points: pts.join(" "), fill: "none", stroke: "var(--vec-svg-blue)", "stroke-width": 3 });

      const l2Sq = Math.PI * amp * amp;
      const gradSq = Math.PI * amp * amp * freq * freq;
      const h1 = Math.sqrt(l2Sq + gradSq);

      callout(ctx, drawLayer, 510, 62, `‖f‖_L² = ${fmt(Math.sqrt(l2Sq), 2)}`, { stroke: "var(--vec-svg-blue)", fontSize: 12 });
      callout(ctx, drawLayer, 510, 96, `‖f‖_H¹ = ${fmt(h1, 2)}`, { stroke: "var(--vec-svg-coral)", color: "var(--vec-svg-coral)", fontSize: 12 });

      moveHandle(hAmp, ox + w * 0.25, oy - amp * scY);
      ctx.status(`At k=${freq}: ‖f‖_L² = ${fmt(Math.sqrt(l2Sq), 2)}, while ‖f'‖_L² = ${fmt(Math.sqrt(gradSq), 2)}!`);
      addReadout(ctx, [
        ["L² Norm ‖f‖", fmt(Math.sqrt(l2Sq), 3), "var(--vec-svg-blue)"],
        ["Slope Norm ‖f'‖", fmt(Math.sqrt(gradSq), 2), "var(--vec-svg-amber)"],
        ["Sobolev ‖f‖_H¹", fmt(h1, 2), "var(--vec-svg-coral)"],
      ]);
    }

    const kChips = ctx.chipGroup([["1", "k = 1"], ["3", "k = 3"], ["6", "k = 6"], ["12", "k = 12"]], "6", (v) => { freq = Number(v); ctx.sfx.pop(); render(); });
    ctx.controls.append(kChips);
    render();
  }

  S.registerUnit("vectors", "u7-manifolds-bundles-sobolev", [
    {
      id: "tangent-bundles-pushforward",
      tier: "phd",
      icon: "🗺️",
      title: "Tangent Bundles & Pushforward df",
      prompt: "Drag base point p and tangent arrow v on M to watch Jacobian dΦ_p warp it on Φ(M)!",
      speech: {
        en: "Drag point p and tangent vector v on the chart to see the Jacobian pushforward on the curved image!",
        fr: "Déplace le point p et le vecteur tangent v pour voir le différentiel jacobien dPhi sur l'image !",
        zh: "在坐标图上拖动底点 p 和切向量 v，观察雅可比前推映射怎样把切箭头推到目标流形上！",
        yue: "喺坐標圖上面拉動底點 p 同切向量 v，睇下雅可比前推映射點樣將切箭嘴推去目標流形！",
      },
      biggerIdea: {
        summary: "Smooth maps Φ bend flat coordinate squares into curved patches, while their Jacobian derivative dΦ_p acts linearly on tangent arrows at every single point!",
        formula: "dΦ_p : T_p M → T_{Φ(p)} N,   (dΦ_p v)ⁱ = Σⱼ (∂Φⁱ/∂uʲ) vʲ",
        note: "The pushforward extends the chain rule cleanly to coordinate-free manifolds and tangent bundles TM.",
      },
      mount: (ctx) => mountTangentPushforward(wrapCtx(ctx)),
    },
    {
      id: "lie-bracket-vector-fields",
      tier: "phd",
      icon: "🔄",
      title: "Lie Bracket [X, Y] Flow Gap",
      prompt: "Flow X → Y → −X → −Y from p and watch the non-closing commutator gap reveal [X, Y]!",
      speech: {
        en: "Follow X, Y, minus X, and minus Y around a tiny square and watch the gap expose the Lie bracket!",
        fr: "Suis les flots X, Y, moins X et moins Y et observe l'écart révéler le crochet de Lie !",
        zh: "依次沿 X、Y、−X、−Y 流动一小步，闭合不了的缺口正是李括号 [X, Y]！",
        yue: "跟住 X、Y、−X、−Y 順序流動一小步，合唔埋嘅缺口正正就係李括號 [X, Y]！",
      },
      biggerIdea: {
        summary: "Walking East then North closes a flat square—but flowing along two curved vector fields and back often misses home by an order-ε² gap called the Lie bracket!",
        formula: "Φ^Y_{-ε} ∘ Φ^X_{-ε} ∘ Φ^Y_ε ∘ Φ^X_ε(p) = p + ε² [X, Y](p) + O(ε³)",
        note: "By Frobenius's Theorem, distributions are integrable into submanifolds iff they are closed under the Lie bracket.",
      },
      mount: (ctx) => mountLieBracket(wrapCtx(ctx)),
    },
    {
      id: "parallel-transport-holonomy",
      tier: "phd",
      icon: "🌐",
      title: "Parallel Transport Holonomy",
      prompt: "Carry an arrow around a spherical triangle loop and measure its holonomy rotation Δθ!",
      speech: {
        en: "Carry a tangent arrow around a closed spherical loop and watch curvature rotate it upon return!",
        fr: "Transporte parallèlement une flèche autour d'un triangle sphérique pour mesurer l'holonomie !",
        zh: "把切向量沿着球面闭合三角形平行移动一圈，观察曲率带来的和乐旋转角！",
        yue: "將切向量沿住球面閉合三角形平行移動一圈，睇下曲率帶嚟嘅和樂旋轉角！",
      },
      biggerIdea: {
        summary: "Keep your arrow pointing straight ahead without twisting along every step of a curved spherical loop—yet when you return to the North Pole, it rotated by the enclosed area!",
        formula: "Δθ = ∬_D K dA",
        note: "Holonomy around contractible loops directly detects Gaussian curvature K via the Gauss-Bonnet theorem.",
      },
      mount: (ctx) => mountParallelTransport(wrapCtx(ctx)),
    },
    {
      id: "levi-civita-christoffel",
      tier: "phd",
      icon: "🧭",
      title: "Levi-Civita & Christoffel Drift",
      prompt: "Slide a tangent vector along curved polar rings to see Γ^k_{ij} cancel coordinate drift!",
      speech: {
        en: "Move along curved polar coordinates and watch Christoffel symbols cancel fake coordinate twist!",
        fr: "Déplace le vecteur en coordonnées polaires pour voir les symboles de Christoffel corriger la dérive !",
        zh: "沿弯曲的极坐标圆环移动切向量，观察克里斯托费尔符号怎样抵消坐标系本身的扭曲！",
        yue: "沿住彎曲嘅極坐標圓環移動切向量，睇下克里斯托費爾符號點樣抵銷坐標系本身嘅扭曲！",
      },
      biggerIdea: {
        summary: "Curved grid lines twist even on a flat table! Christoffel symbols Γ^k_{ij} measure how fast your coordinate basis turns so the covariant derivative stays geometrically true.",
        formula: "∇_{v} w^k = v^i (∂_i w^k + Γ^k_{ij} w^j) = 0",
        note: "The Levi-Civita connection is the unique torsion-free connection compatible with the Riemannian metric (∇g = 0).",
      },
      mount: (ctx) => mountLeviCivitaChristoffel(wrapCtx(ctx)),
    },
    {
      id: "differential-forms-stokes",
      tier: "phd",
      icon: "🧩",
      title: "Differential Forms & Stokes",
      prompt: "Subdivide domain Ω into n×n cells to watch interior boundary edges cancel in opposite pairs!",
      speech: {
        en: "Subdivide the region into tiny cells and watch every interior boundary arrow cancel out!",
        fr: "Subdivise la région en cellules pour voir toutes les arêtes intérieures s'annuler deux à deux !",
        zh: "把区域剖分成 n×n 个小网格，观察内部相邻边怎样正负抵消，只留下外边界环流！",
        yue: "將區域拆成 n×n 個細網格，睇下內部相鄰邊點樣正負抵銷，淨低最外層邊界環流！",
      },
      biggerIdea: {
        summary: "Chop any region into tiny spinning tiles: shared inner walls push opposite ways and vanish, leaving only the outer rim loop!",
        formula: "∫_Ω dω = ∫_{∂Ω} ω",
        note: "Generalized Stokes' Theorem unifies Fundamental Theorem of Calculus, Green's, Kelvin-Stokes, and Gauss Divergence theorems.",
      },
      mount: (ctx) => mountStokesForms(wrapCtx(ctx)),
    },
    {
      id: "clifford-geometric-algebra",
      tier: "phd",
      icon: "⚔️",
      title: "Clifford Algebra Cl(2, 0)",
      prompt: "Rotate vector w with geometric algebra sandwich R w R̃ using bivector rotor R = c − s e₁₂!",
      speech: {
        en: "Apply a Clifford geometric algebra rotor sandwich R w R-tilde to rotate any vector!",
        fr: "Applique un rotor de l'algèbre géométrique de Clifford pour faire pivoter le vecteur w !",
        zh: "用克利福德几何代数中的旋量三明治积 R w R̃ 对向量施加旋转！",
        yue: "用克利福德幾何代數入面嘅旋量三文治積 R w R̃ 對向量做旋轉！",
      },
      biggerIdea: {
        summary: "In Clifford's geometric algebra, multiplying two arrows combines dot AND wedge into one invertible multivector—and sandwiching w between rotors rotates cleanly in any dimension!",
        formula: "uv = u · v + u ∧ v,   w' = R w R̃",
        note: "Even subalgebras Cl⁺(2,0) ≅ ℂ and Cl⁺(3,0) ≅ ℍ unify complex numbers, quaternions, and Spin(n) groups.",
      },
      mount: (ctx) => mountCliffordAlgebra(wrapCtx(ctx)),
    },
    {
      id: "vector-bundles-hairy-ball",
      tier: "phd",
      icon: "🧶",
      title: "Hairy-Ball & Poincaré-Hopf Index",
      prompt: "Switch between Sphere S² (χ = 2 cowlicks!) and Torus T² (χ = 0 combed flat) to test topology!",
      speech: {
        en: "Compare combing a hairy sphere against a smooth torus and count topological singularities!",
        fr: "Compare le peignage d'une sphère chevelue et d'un tore lisse pour vérifier l'indice de Poincaré-Hopf !",
        zh: "对比球面和环面上的切向量场梳理，体验毛球定理与庞加莱-霍普夫拓扑指标！",
        yue: "對比球面同環面上面嘅切向量場梳理，體驗毛球定理同龐加萊-霍普夫拓撲指標！",
      },
      biggerIdea: {
        summary: "Try brushing every hair flat on a coconut and you're trapped with cowlicks whose indices add up to 2—reshape it into a donut (χ = 0) and every hair lies smooth!",
        formula: "Σ_p ind_p(V) = χ(M)",
        note: "The Poincaré-Hopf theorem ties zeros of any smooth tangent vector field directly to the manifold's Euler characteristic χ(M).",
      },
      mount: (ctx) => mountHairyBallIndex(wrapCtx(ctx)),
    },
    {
      id: "sobolev-h1-energy-norms",
      tier: "phd",
      icon: "🌊",
      title: "Sobolev H¹ Energy Norms",
      prompt: "Increase ripple frequency k and watch L² amplitude stay tiny while H¹ gradient energy explodes!",
      speech: {
        en: "Raise ripple frequency k to see why L2 stays small while Sobolev H1 slope energy shoots upward!",
        fr: "Augmente la fréquence k pour voir la norme L2 rester petite alors que l'énergie H1 explose !",
        zh: "提高高频振荡波数 k，观察 L2 振幅仍然很小而索伯列夫 H1 导数能量却急剧飙升！",
        yue: "提高高頻振盪波數 k，睇下 L2 振幅仍然好細但索伯列夫 H1 導數能量卻急劇飆升！",
      },
      biggerIdea: {
        summary: "A fast tiny wiggle looks harmless in L² height—but its steep slopes pack huge H¹ bending energy! PDE analysts need Sobolev norms to tame jagged derivatives.",
        formula: "‖f‖²_{H¹} = ∫ (|f(x)|² + |f'(x)|²) dx",
        note: "Completeness of H¹(Ω) enables Lax-Milgram weak solutions for elliptic PDEs where L² cannot control traces or slopes.",
      },
      mount: (ctx) => mountSobolevNorms(wrapCtx(ctx)),
    },
  ]);
})();
