/* Unit 6 (PhD): Covariant, Symplectic, Variational & Stochastic Differentials (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyDiffKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, callout, createCanvasOverlay, isDark } = K;

  // 6.1 (Preserved): Stokes' Boundary Cancellation
  function mountStokesCancellation(ctx) {
    const svg = ctx.svg("Stokes theorem interior curl cancellation leaving outer boundary", "0 0 640 400");
    ctx.stage.append(svg);

    const N = 3;
    let active = Array(N * N).fill(true);

    const gridLayer = ctx.shape(svg, "g", {});
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const x0 = 176;
    const y0 = 64;
    const cell = 92;

    function render() {
      gridLayer.replaceChildren();
      labelLayer.replaceChildren();

      const edgeNet = new Map();
      const addEdge = (ax, ay, bx, by) => {
        const fwd = `${ax},${ay}->${bx},${by}`;
        const rev = `${bx},${by}->${ax},${ay}`;
        if (edgeNet.has(rev)) {
          edgeNet.set(rev, edgeNet.get(rev) - 1);
          if (edgeNet.get(rev) === 0) edgeNet.delete(rev);
        } else {
          edgeNet.set(fwd, (edgeNet.get(fwd) || 0) + 1);
        }
      };

      let activeCount = 0;
      for (let r = 0; r < N; r++) {
        for (let c = 0; c < N; c++) {
          const idx = r * N + c;
          const on = active[idx];
          const rx = x0 + c * cell;
          const ry = y0 + r * cell;
          const tile = ctx.shape(gridLayer, "g", {
            class: "diff-clickable",
            role: "button",
            tabindex: 0,
            "aria-label": `Toggle curl tile row ${r + 1} col ${c + 1}`,
          });
          ctx.shape(tile, "rect", {
            x: rx + 3,
            y: ry + 3,
            width: cell - 6,
            height: cell - 6,
            rx: 12,
            fill: on ? "var(--d-mint-soft)" : "var(--d-card)",
            stroke: on ? "var(--d-mint)" : "var(--d-line)",
            "stroke-width": 2,
          });
          ctx.shape(
            tile,
            "text",
            { x: rx + cell / 2, y: ry + cell / 2 + 8, "text-anchor": "middle", "font-size": 24, "font-weight": 900, fill: on ? "var(--d-mint-ink)" : "var(--d-muted)", "pointer-events": "none" },
            on ? "↺" : "○",
          );
          tile.addEventListener("click", () => {
            active[idx] = !active[idx];
            ctx.sfx.pop();
            render();
          });

          if (on) {
            activeCount++;
            addEdge(c, r + 1, c + 1, r + 1);
            addEdge(c + 1, r + 1, c + 1, r);
            addEdge(c + 1, r, c, r);
            addEdge(c, r, c, r + 1);
          }
        }
      }

      let boundaryEdges = 0;
      for (const [k, count] of edgeNet.entries()) {
        if (count <= 0) continue;
        boundaryEdges++;
        const [aStr, bStr] = k.split("->");
        const [ax, ay] = aStr.split(",").map(Number);
        const [bx, by] = bStr.split(",").map(Number);
        const px1 = x0 + ax * cell;
        const py1 = y0 + ay * cell;
        const px2 = x0 + bx * cell;
        const py2 = y0 + by * cell;
        ctx.shape(labelLayer, "line", { x1: px1, y1: py1, x2: px2, y2: py2, stroke: "var(--d-amber)", "stroke-width": 6, "stroke-linecap": "round" });
        const mx = (px1 + px2) / 2;
        const my = (py1 + py2) / 2;
        const ang = (Math.atan2(by - ay, bx - ax) * 180) / Math.PI;
        ctx.shape(labelLayer, "polygon", { points: "8,0 -5,-5 -5,5", fill: "var(--d-amber-ink)", transform: `translate(${mx.toFixed(1)}, ${my.toFixed(1)}) rotate(${ang.toFixed(1)})` });
      }

      const interiorCancelled = activeCount * 4 - boundaryEdges;
      ctx.status(
        activeCount === 9 ? "✨ All 24 interior arrows cancelled pairwise — only the 12 gold outer edges survive!" : `Tap tiles to carve holes! ${boundaryEdges} gold boundary edges remain.`,
        activeCount === 9 ? "good" : "",
      );

      addReadout(ctx, [
        ["Active Curl Cells", `${activeCount} / 9`, "var(--d-mint-ink)"],
        ["Total Local Arrows", String(activeCount * 4)],
        ["Interior Cancelled", String(interiorCancelled), "var(--d-sky-ink)"],
        ["Boundary Edges ∂Ω", String(boundaryEdges), "var(--d-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Fill All 9 Tiles", () => { active = Array(9).fill(true); ctx.sfx.chime(); render(); }, { className: "diff-btn-mint" }),
      ctx.btn("Carve Center Hole", () => { active = Array(9).fill(true); active[4] = false; ctx.sfx.whoosh(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 6.2: Covariant Derivative ∇_X Y on Sphere (Holonomy Triangle)
  function mountCovariantDerivativeSphere(ctx) {
    const svg = ctx.svg("Parallel transport around a spherical triangle showing holonomy", "0 0 640 400");
    ctx.stage.append(svg);

    let dPhi = Math.PI / 2; // longitude wedge angle
    let progress = 1.0; // 0..1 around triangle loop

    const cx = 280;
    const cy = 200;
    const R = 142;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hPhi = ctx.handle(handleLayer, cx + R * 0.7, cy + 40, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "Δφ",
      pulse: true,
      attrs: { "aria-label": "Drag equatorial corner longitude width" },
      onDrag: {
        onMove: (px) => {
          dPhi = clamp(Math.round(((px - (cx - 40)) / 180) * Math.PI * 10) / 10, 0.25, Math.PI * 0.92);
          ctx.sfx.tone(240 + dPhi * 80, 0.05);
          render();
        },
      },
    });

    function proj(theta, phi) {
      // theta: colatitude [0..pi/2], phi: [-0.8..2.2] centered at 0.35
      const phiView = phi - 0.35;
      const x3 = Math.sin(theta) * Math.sin(phiView);
      const y3 = Math.cos(theta);
      const z3 = Math.sin(theta) * Math.cos(phiView);
      // slight tilt
      const tilt = 0.28;
      const yr = y3 * Math.cos(tilt) - z3 * Math.sin(tilt);
      return [cx + x3 * R, cy - yr * R];
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "circle", { cx, cy, r: R, fill: "var(--d-card)", stroke: "var(--d-line)", "stroke-width": 2.5 });
      // Equator arc
      const eqPts = [];
      for (let i = 0; i <= 50; i++) eqPts.push(proj(Math.PI / 2, -1.2 + (i / 50) * 3.1));
      ctx.shape(layer, "path", { d: pathFromPoints(eqPts), fill: "none", stroke: "var(--d-line)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });

      const phi0 = -0.35;
      const phi1 = phi0 + dPhi;
      // Spherical triangle: North pole -> (pi/2, phi0) -> (pi/2, phi1) -> North pole
      const triPts = [];
      for (let i = 0; i <= 20; i++) triPts.push(proj((i / 20) * (Math.PI / 2), phi0));
      for (let i = 0; i <= 20; i++) triPts.push(proj(Math.PI / 2, phi0 + (i / 20) * dPhi));
      for (let i = 0; i <= 20; i++) triPts.push(proj((1 - i / 20) * (Math.PI / 2), phi1));

      ctx.shape(layer, "polygon", { points: triPts.map((p) => p.join(",")).join(" "), fill: "var(--d-mint-soft)", "fill-opacity": 0.45, stroke: "var(--d-mint)", "stroke-width": 3 });

      // Vector angle relative to meridian/equator along loop
      const pPole = proj(0.05, phi0);
      const pEq1 = proj(Math.PI / 2, phi0);
      const pEq2 = proj(Math.PI / 2, phi1);

      // Start arrow at North pole (pointing down meridian phi0) vs rotated return arrow (rotated by dPhi)
      const drawArrow = (pt, ang, col, inkCol, lbl) => {
        const ax = pt[0] + Math.cos(ang) * 44;
        const ay = pt[1] + Math.sin(ang) * 44;
        ctx.shape(layer, "line", { x1: pt[0], y1: pt[1], x2: ax, y2: ay, stroke: col, "stroke-width": 4.5, "stroke-linecap": "round" });
        ctx.shape(layer, "circle", { cx: ax, cy: ay, r: 4.5, fill: col });
        callout(ctx, layer, ax + 18, ay - 14, lbl, { fontSize: 11.5, color: inkCol });
      };

      drawArrow(pPole, Math.PI * 0.45, "var(--d-sky)", "var(--d-sky-ink)", "Start V₀");
      if (progress > 0.5) {
        drawArrow(pPole, Math.PI * 0.45 - dPhi, "var(--d-amber)", "var(--d-amber-ink)", "Return V₁");
      }

      const holDeg = (dPhi * 180) / Math.PI;
      callout(ctx, layer, 518, 92, `Holonomy = ${fmt(holDeg, 1)}°`, { fontSize: 13.5, color: "var(--d-amber-ink)" });
      callout(ctx, layer, 518, 134, `Solid Angle Ω = ${fmt(dPhi, 2)} sr`, { fontSize: 12.5, color: "var(--d-mint-ink)" });

      moveHandle(hPhi, pEq2[0], pEq2[1]);

      ctx.status(`Parallel-transporting V around a curved sphere rotates it by holonomy angle Δα = ${fmt(holDeg, 1)}° = ∬ K dA!`);
      addReadout(ctx, [
        ["Wedge Angle Δφ", `${fmt(holDeg, 1)}°`, "var(--d-sky-ink)"],
        ["Triangle Area (R=1)", fmt(dPhi, 3), "var(--d-mint-ink)"],
        ["Gauss Curvature K", "1 / R² = 1"],
        ["Holonomy Rotation", `${fmt(holDeg, 1)}°`, "var(--d-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("90° Octant (Δφ=π/2)", () => { dPhi = Math.PI / 2; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Narrow Slice (30°)", () => { dPhi = Math.PI / 6; ctx.sfx.pop(); render(); }, { className: "diff-btn-sky" }),
    ]);

    render();
  }

  // 6.3: Cartan Moving Frames & Connection 1-Forms
  function mountCartanMovingFrames(ctx) {
    const svg = ctx.svg("Cartan moving orthonormal frame along a curved ridge", "0 0 640 400");
    ctx.stage.append(svg);

    let s = 0.0;
    let amp = 0.9;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => 320 + x * 105;
    const toPy = (y) => 240 - y * 92;
    const f = (x) => amp * Math.sin(x * 1.4);
    const df = (x) => amp * 1.4 * Math.cos(x * 1.4);
    const d2f = (x) => -amp * 1.96 * Math.sin(x * 1.4);

    const hS = ctx.handle(handleLayer, toPx(s), toPy(f(s)), {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "e",
      pulse: true,
      attrs: { "aria-label": "Slide moving frame along the curve" },
      onDrag: {
        onMove: (px) => {
          s = clamp(Math.round(((px - 320) / 105) * 20) / 20, -2.1, 2.1);
          ctx.sfx.tone(240 + Math.abs(df(s)) * 90, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 52, y: 38, width: 536, height: 324, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      const pts = [];
      for (let i = 0; i <= 90; i++) {
        const xv = -2.3 + (i / 90) * 4.6;
        pts.push([toPx(xv), clamp(toPy(f(xv)), 44, 356)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });

      const y0 = f(s);
      const yp = df(s);
      const ypp = d2f(s);
      const norm = Math.hypot(1, yp);
      // Orthonormal frame: e1 = tangent, e2 = normal
      const e1 = [1 / norm, yp / norm];
      const e2 = [-yp / norm, 1 / norm];
      // Connection 1-form coefficient: omega^2_1 = kappa * ds = y'' / (1 + y'^2) dx
      const omegaCoeff = ypp / (1 + yp * yp);

      const px = toPx(s);
      const py = toPy(y0);
      const len = 74;

      ctx.shape(layer, "line", { x1: px, y1: py, x2: px + e1[0] * len, y2: py - e1[1] * len, stroke: "var(--d-sky)", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: px, y1: py, x2: px + e2[0] * len, y2: py - e2[1] * len, stroke: "var(--d-red)", "stroke-width": 4.5, "stroke-linecap": "round" });

      callout(ctx, layer, px + e1[0] * len + 18, py - e1[1] * len, "e₁", { fontSize: 12.5, color: "var(--d-sky-ink)" });
      callout(ctx, layer, px + e2[0] * len, py - e2[1] * len - 18, "e₂", { fontSize: 12.5, color: "var(--d-red-ink)" });
      callout(ctx, layer, 174, 64, "de₁ = ω¹₂ e₂  |  e₁·e₂ = 0", { fontSize: 12.5, color: "var(--d-mint-ink)" });
      callout(ctx, layer, 488, 64, `Spin Rate ω¹₂ = ${fmt(omegaCoeff, 2)}`, { fontSize: 12.5, color: "var(--d-amber-ink)" });

      moveHandle(hS, px, py);

      ctx.status(`Frame (e₁, e₂) spins at connection rate ω¹₂ = ${fmt(omegaCoeff, 2)} rad/dx so de₁ stays along e₂!`);
      addReadout(ctx, [
        ["Position x", fmt(s, 2), "var(--d-amber-ink)"],
        ["Tangent e₁", `(${fmt(e1[0], 2)}, ${fmt(e1[1], 2)})`, "var(--d-sky-ink)"],
        ["Normal e₂", `(${fmt(e2[0], 2)}, ${fmt(e2[1], 2)})`, "var(--d-red-ink)"],
        ["Connection ω¹₂", fmt(omegaCoeff, 3), "var(--d-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.4", label: "Gentle Wave" },
          { value: "0.9", label: "Steep Ridge" },
        ],
        String(amp),
        (v) => { amp = Number(v); ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 6.4: Symplectic Hamiltonian Differential dH (Liouville Phase Area)
  function mountSymplecticHamiltonianDh(ctx) {
    const svg = ctx.svg("Hamiltonian phase flow preserving symplectic area", "0 0 640 400");
    ctx.stage.append(svg);

    let flowT = 0.8;
    let sys = "harmonic"; // harmonic | anharmonic

    const ox = 320;
    const oy = 200;
    const sc = 68;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hT = ctx.handle(handleLayer, 140 + flowT * 110, 344, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag Hamiltonian flow time t" },
      onDrag: {
        onMove: (px) => {
          flowT = clamp(Math.round(((px - 140) / 110) * 20) / 20, 0, 3.2);
          ctx.sfx.tone(240 + flowT * 50, 0.05);
          render();
        },
      },
    });

    function stepFlow(q0, p0, T) {
      let q = q0;
      let p = p0;
      const steps = 40;
      const dt = T / steps;
      for (let i = 0; i < steps; i++) {
        // Symplectic leapfrog: H = p^2/2 + q^2/2 (+ 0.18 q^4)
        const dHdq = sys === "harmonic" ? q : q + 0.72 * q * q * q;
        p -= 0.5 * dt * dHdq;
        q += dt * p;
        const dHdq2 = sys === "harmonic" ? q : q + 0.72 * q * q * q;
        p -= 0.5 * dt * dHdq2;
      }
      return [q, p];
    }

    function polyArea(pts) {
      let a = 0;
      for (let i = 0; i < pts.length; i++) {
        const j = (i + 1) % pts.length;
        a += pts[i][0] * pts[j][1] - pts[j][0] * pts[i][1];
      }
      return 0.5 * Math.abs(a);
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 52, y: 36, width: 536, height: 284, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(layer, "line", { x1: 68, y1: oy, x2: 572, y2: oy, stroke: "var(--d-line)", "stroke-width": 1.4 });
      ctx.shape(layer, "line", { x1: ox, y1: 48, x2: ox, y2: 310, stroke: "var(--d-line)", "stroke-width": 1.4 });

      // Initial square patch in (q, p)
      const base = [[0.7, 0.2], [1.4, 0.2], [1.4, 0.9], [0.7, 0.9]];
      const evolved = [];
      for (let i = 0; i < base.length; i++) {
        const a = base[i];
        const b = base[(i + 1) % base.length];
        for (let k = 0; k < 6; k++) {
          const u = k / 6;
          evolved.push(stepFlow(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, flowT));
        }
      }

      ctx.shape(layer, "polygon", {
        points: base.map(([q, p]) => `${ox + q * sc},${oy - p * sc}`).join(" "),
        fill: "var(--d-sky-soft)",
        "fill-opacity": 0.45,
        stroke: "var(--d-sky)",
        "stroke-width": 2.5,
      });
      ctx.shape(layer, "polygon", {
        points: evolved.map(([q, p]) => `${ox + q * sc},${oy - p * sc}`).join(" "),
        fill: "var(--d-mint-soft)",
        "fill-opacity": 0.72,
        stroke: "var(--d-mint)",
        "stroke-width": 3,
      });

      const a0 = polyArea(base);
      const aT = polyArea(evolved);

      callout(ctx, layer, 174, 62, sys === "harmonic" ? "H = ½(p² + q²)" : "H = ½p² + ½q² + 0.18q⁴", { fontSize: 12.5, color: "var(--d-mint-ink)" });
      callout(ctx, layer, 488, 62, `Phase Area: ${fmt(a0, 3)} → ${fmt(aT, 3)}`, { fontSize: 12.5, color: "var(--d-sky-ink)" });

      ctx.shape(layer, "line", { x1: 140, y1: 344, x2: 492, y2: 344, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hT, 140 + flowT * 110, 344);

      ctx.status(`Even as the nonlinear patch twists wildly, Hamiltonian flow ι_{X_H} ω = dH preserves area ${fmt(aT, 3)}!`);
      addReadout(ctx, [
        ["Flow Time t", fmt(flowT, 2), "var(--d-amber-ink)"],
        ["Initial Area dq∧dp", fmt(a0, 3), "var(--d-sky-ink)"],
        ["Evolved Area", fmt(aT, 3), "var(--d-mint-ink)"],
        ["Liouville Drift", fmt(Math.abs(aT - a0), 4)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "harmonic", label: "Harmonic Spin" },
          { value: "anharmonic", label: "Nonlinear Twist" },
        ],
        sys,
        (v) => { sys = v; ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 6.5: Variational First Variation δJ
  function mountVariationalFirstVariation(ctx) {
    const svg = ctx.svg("Variational path perturbation measuring first variation delta J", "0 0 640 400");
    ctx.stage.append(svg);

    let eps = 0.7; // bump amplitude on straight geodesic y=0 between (0,0) and (pi,0)
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => 96 + (x / Math.PI) * 448;
    const toPy = (y) => 224 - y * 92;

    const hEps = ctx.handle(handleLayer, 320, toPy(eps), {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "ε",
      pulse: true,
      attrs: { "aria-label": "Pull path variation amplitude epsilon" },
      onDrag: {
        onMove: (_px, py) => {
          eps = clamp(Math.round(((224 - py) / 92) * 20) / 20, -1.2, 1.2);
          ctx.sfx.tone(240 + Math.abs(eps) * 90, 0.05);
          render();
        },
      },
    });

    function arcLength(e) {
      let sum = 0;
      const N = 80;
      const dx = Math.PI / N;
      for (let i = 0; i < N; i++) {
        const x = (i + 0.5) * dx;
        const yp = e * Math.cos(x);
        sum += Math.sqrt(1 + yp * yp) * dx;
      }
      return sum;
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 56, y: 38, width: 528, height: 320, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      // True geodesic y = 0
      ctx.shape(layer, "line", { x1: toPx(0), y1: toPy(0), x2: toPx(Math.PI), y2: toPy(0), stroke: "var(--d-mint)", "stroke-width": 3, "stroke-dasharray": "6 4" });

      // Perturbed path y = eps * sin(x)
      const pts = [];
      for (let i = 0; i <= 70; i++) {
        const xv = (i / 70) * Math.PI;
        pts.push([toPx(xv), toPy(eps * Math.sin(xv))]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-amber)", "stroke-width": 4.5 });
      ctx.shape(layer, "circle", { cx: toPx(0), cy: toPy(0), r: 6, fill: "var(--d-ink)" });
      ctx.shape(layer, "circle", { cx: toPx(Math.PI), cy: toPy(0), r: 6, fill: "var(--d-ink)" });

      const J0 = Math.PI;
      const J = arcLength(eps);
      const dJ = (arcLength(eps + 0.01) - arcLength(eps - 0.01)) / 0.02;

      callout(ctx, layer, 180, 66, "y(x) = ε sin(x),  δJ = dJ/dε", { fontSize: 12.5, color: "var(--d-ink)" });
      callout(ctx, layer, 474, 66, `Length J = ${fmt(J, 3)} (min ${fmt(J0, 3)})`, { fontSize: 12.5, color: Math.abs(eps) < 0.05 ? "var(--d-mint-ink)" : "var(--d-amber-ink)" });

      moveHandle(hEps, 320, toPy(eps));

      ctx.status(Math.abs(eps) < 0.05 ? "✨ Stationarity δJ = 0! Straight line solves Euler–Lagrange!" : `Pulled path ε=${fmt(eps, 2)}: first variation δJ = ${fmt(dJ, 3)} pulls back toward ε=0!`);
      addReadout(ctx, [
        ["Perturbation ε", fmt(eps, 2), "var(--d-amber-ink)"],
        ["Arc Length J[y]", fmt(J, 4), "var(--d-mint-ink)"],
        ["First Variation δJ", fmt(dJ, 3), Math.abs(dJ) < 0.05 ? "var(--d-mint-ink)" : "var(--d-red-ink)"],
        ["Excess J − π", fmt(J - J0, 4)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Snap to Geodesic (ε=0)", () => { eps = 0; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Pull Bump (ε=0.9)", () => { eps = 0.9; ctx.sfx.pop(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 6.6: Itô Stochastic Differential df = f'(W) dW + 1/2 f''(W) dt (<canvas> + SVG)
  function mountItoStochasticDifferential(ctx) {
    const { canvas, ctx2d, svg } = createCanvasOverlay(ctx, "Ito stochastic differential path simulator on canvas");

    let seed = 1;
    let N = 80;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function simulate() {
      // Deterministic LCG PRNG so slider/seed is reproducible & crisp
      let st = seed * 9301 + 49297;
      const rand = () => {
        st = (st * 1664525 + 1013904223) >>> 0;
        return st / 4294967296;
      };
      const dt = 1.0 / N;
      const sqDt = Math.sqrt(dt);
      let W = 0;
      let naive = 0;
      let ito = 0;
      let qv = 0;
      const wPts = [[0, 0]];
      const exactPts = [[0, 0]];
      const naivePts = [[0, 0]];
      const itoPts = [[0, 0]];

      for (let i = 1; i <= N; i++) {
        const u1 = Math.max(1e-6, rand());
        const u2 = rand();
        const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
        const dW = sqDt * z;
        naive += 2 * W * dW;
        ito += 2 * W * dW + dt; // f(w)=w^2 => f'=2w, 1/2 f''=1
        qv += dW * dW;
        W += dW;
        const t = i * dt;
        wPts.push([t, W]);
        exactPts.push([t, W * W]);
        naivePts.push([t, naive]);
        itoPts.push([t, ito]);
      }
      return { W, qv, exact: W * W, naive, ito, wPts, exactPts, naivePts, itoPts };
    }

    function render() {
      layer.replaceChildren();
      const sim = simulate();
      const dark = isDark();

      ctx2d.clearRect(0, 0, 640, 400);
      ctx2d.fillStyle = dark ? "#17222d" : "#ffffff";
      ctx2d.fillRect(46, 36, 548, 320);

      const toX = (t) => 66 + t * 508;
      const toY = (y) => 228 - clamp(y, -2.5, 4.2) * 42;

      // Grid zero line
      ctx2d.strokeStyle = dark ? "#344a5e" : "#c8beaa";
      ctx2d.lineWidth = 1.5;
      ctx2d.beginPath();
      ctx2d.moveTo(66, toY(0));
      ctx2d.lineTo(574, toY(0));
      ctx2d.stroke();

      const drawPath = (pts, color, width, dash = []) => {
        ctx2d.save();
        ctx2d.strokeStyle = color;
        ctx2d.lineWidth = width;
        ctx2d.setLineDash(dash);
        ctx2d.beginPath();
        pts.forEach(([t, y], i) => {
          if (i === 0) ctx2d.moveTo(toX(t), toY(y));
          else ctx2d.lineTo(toX(t), toY(y));
        });
        ctx2d.stroke();
        ctx2d.restore();
      };

      drawPath(sim.wPts, dark ? "#38bdf8" : "#0284c7", 1.8);
      drawPath(sim.naivePts, dark ? "#f87171" : "#b91c1c", 2.5, [6, 4]);
      drawPath(sim.exactPts, dark ? "#34d399" : "#0f6e56", 3.5);

      ctx.shape(layer, "rect", { x: 46, y: 36, width: 548, height: 320, rx: 14, fill: "none", stroke: "var(--d-line)", "stroke-width": 2 });
      callout(ctx, layer, 174, 62, "Green: W² = ∫2W dW + t (Itô)", { fontSize: 12.5, color: "var(--d-mint-ink)" });
      callout(ctx, layer, 474, 62, `Red: Naive ∫2W dW (off by ${fmt(sim.exact - sim.naive, 2)})`, { fontSize: 12, color: "var(--d-red-ink)" });

      ctx.status(`Quadratic variation ∑(dW)² = ${fmt(sim.qv, 3)} ≈ 1.00! That extra ½f''dt = +1.00 term separates Itô from ordinary calculus!`);
      addReadout(ctx, [
        ["Steps N", String(N), "var(--d-sky-ink)"],
        ["∑ (dW)² ≈ T=1", fmt(sim.qv, 3), "var(--d-amber-ink)"],
        ["Itô Exact W_1²", fmt(sim.exact, 3), "var(--d-mint-ink)"],
        ["Naive ∫2W dW", fmt(sim.naive, 3), "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🎲 New Brownian Path", () => { seed = (seed % 20) + 1; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.chipGroup(
        [
          { value: "40", label: "N = 40" },
          { value: "80", label: "N = 80" },
          { value: "240", label: "N = 240" },
        ],
        String(N),
        (v) => { N = Number(v); ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 6.7: Malliavin & Pathwise Sensitivities
  function mountMalliavinPathwiseSensitivity(ctx) {
    const svg = ctx.svg("Pathwise versus score-function Monte Carlo sensitivity", "0 0 640 400");
    ctx.stage.append(svg);

    let theta = 1.2;
    let payoff = "ramp"; // ramp: max(0, X-1) | digital: 1_{X>1}

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => 96 + (x / 3.2) * 448;
    const toPy = (y) => 316 - clamp(y, 0, 2.2) * 112;

    const hTheta = ctx.handle(handleLayer, toPx(theta), 336, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag mean parameter theta" },
      onDrag: {
        onMove: (px) => {
          theta = clamp(Math.round(((px - 96) / 448) * 3.2 * 20) / 20, 0.2, 2.4);
          ctx.sfx.tone(240 + theta * 80, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 56, y: 38, width: 528, height: 294, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      // Gaussian density centered at theta (sigma=0.45) and payoff curve
      const sigma = 0.45;
      const pdfPts = [];
      const payPts = [];
      for (let i = 0; i <= 90; i++) {
        const xv = (i / 90) * 3.2;
        const pdf = Math.exp(-0.5 * Math.pow((xv - theta) / sigma, 2)) * 1.4;
        pdfPts.push([toPx(xv), toPy(pdf)]);
        const pay = payoff === "ramp" ? Math.max(0, xv - 1.0) : xv > 1.0 ? 1.0 : 0.0;
        payPts.push([toPx(xv), toPy(pay)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pdfPts), fill: "none", stroke: "var(--d-sky)", "stroke-width": 3.5 });
      ctx.shape(layer, "path", { d: pathFromPoints(payPts), fill: "none", stroke: "var(--d-amber)", "stroke-width": 3.5 });

      // Exact sensitivity d/dtheta E[g(theta + sigma Z)]
      const z = (1.0 - theta) / sigma;
      const normalCdf = (u) => {
        const t = 1 / (1 + 0.2316419 * Math.abs(u));
        const d = 0.3989423 * Math.exp((-u * u) / 2);
        const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
        return u > 0 ? 1 - p : p;
      };
      const trueSens = payoff === "ramp" ? 1 - normalCdf(z) : Math.exp(-0.5 * z * z) / (sigma * Math.sqrt(2 * Math.PI));

      callout(ctx, layer, 182, 64, "Blue: Density X ~ N(θ, σ²)", { fontSize: 12, color: "var(--d-sky-ink)" });
      callout(ctx, layer, 470, 64, payoff === "ramp" ? "Gold: Smooth Ramp (X−1)₊" : "Gold: Step Jump 1_{X>1}", { fontSize: 12, color: "var(--d-amber-ink)" });

      ctx.shape(layer, "line", { x1: 96, y1: 336, x2: 544, y2: 336, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hTheta, toPx(theta), 336);

      ctx.status(
        payoff === "ramp"
          ? `Pathwise g'(X)=1_{X>1} works cleanly: ∂_θ E[g] = ${fmt(trueSens, 3)}!`
          : `Step jump has g'=0 almost everywhere — Malliavin / score weights rescue ∂_θ E[g] = ${fmt(trueSens, 3)}!`,
        payoff === "ramp" ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Mean θ", fmt(theta, 2), "var(--d-mint-ink)"],
        ["True ∂_θ E[g(X)]", fmt(trueSens, 3), "var(--d-sky-ink)"],
        ["Pathwise Valid?", payoff === "ramp" ? "Yes (Lipschitz)" : "No (Fails at jump!)", payoff === "ramp" ? "var(--d-mint-ink)" : "var(--d-red-ink)"],
        ["Malliavin / Score", "Valid for both!", "var(--d-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "ramp", label: "Smooth Ramp (X−1)₊" },
          { value: "digital", label: "Digital Jump 1_{X>1}" },
        ],
        payoff,
        (v) => { payoff = v; ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 6.8: Fréchet Derivative of Matrix Exponential
  function mountFrechetMatrixExponential(ctx) {
    const svg = ctx.svg("Matrix exponential Frechet derivative Duhamel integral", "0 0 640 400");
    ctx.stage.append(svg);

    let rot = 0.8;
    let eps = 0.35;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hEps = ctx.handle(handleLayer, 140 + eps * 320, 344, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "E",
      pulse: true,
      attrs: { "aria-label": "Drag perturbation strength E" },
      onDrag: {
        onMove: (px) => {
          eps = clamp(Math.round(((px - 140) / 320) * 20) / 20, 0.05, 0.9);
          ctx.sfx.tone(240 + eps * 120, 0.05);
          render();
        },
      },
    });

    const matMul = (A, B) => [
      [A[0][0] * B[0][0] + A[0][1] * B[1][0], A[0][0] * B[0][1] + A[0][1] * B[1][1]],
      [A[1][0] * B[0][0] + A[1][1] * B[1][0], A[1][0] * B[0][1] + A[1][1] * B[1][1]],
    ];
    const matAdd = (A, B, s = 1) => [
      [A[0][0] + s * B[0][0], A[0][1] + s * B[0][1]],
      [A[1][0] + s * B[1][0], A[1][1] + s * B[1][1]],
    ];
    function matExp(M) {
      let sum = [[1, 0], [0, 1]];
      let term = [[1, 0], [0, 1]];
      for (let k = 1; k <= 14; k++) {
        term = matMul(term, [[M[0][0] / k, M[0][1] / k], [M[1][0] / k, M[1][1] / k]]);
        sum = matAdd(sum, term, 1);
      }
      return sum;
    }

    function render() {
      layer.replaceChildren();
      const A = [[0, -rot], [rot, 0]]; // skew rotation
      const E = [[eps, 0], [0, -eps]]; // diagonal shear -> [A, E] != 0!

      const expA = matExp(A);
      const expAE = matExp(matAdd(A, E));
      const trueDiff = matAdd(expAE, expA, -1);

      // Naive E * exp(A)
      const naiveDiff = matMul(E, expA);

      // Duhamel integral L = int_0^1 exp((1-s)A) E exp(sA) ds
      let duhamel = [[0, 0], [0, 0]];
      const M = 24;
      for (let i = 0; i < M; i++) {
        const s = (i + 0.5) / M;
        const left = matExp([[A[0][0] * (1 - s), A[0][1] * (1 - s)], [A[1][0] * (1 - s), A[1][1] * (1 - s)]]);
        const right = matExp([[A[0][0] * s, A[0][1] * s], [A[1][0] * s, A[1][1] * s]]);
        const integrand = matMul(matMul(left, E), right);
        duhamel = matAdd(duhamel, integrand, 1 / M);
      }

      // Draw unit square mapped by exp(A+E) vs naive exp(A)+E*exp(A) vs exp(A)+Duhamel
      const ox = 320;
      const oy = 188;
      const sc = 88;
      const drawSquareMap = (mat, col, dash = null) => {
        const corners = [[0, 0], [1, 0], [1, 1], [0, 1]].map(([x, y]) => [
          ox + (mat[0][0] * x + mat[0][1] * y) * sc,
          oy - (mat[1][0] * x + mat[1][1] * y) * sc,
        ]);
        ctx.shape(layer, "polygon", { points: corners.map((p) => p.join(",")).join(" "), fill: "none", stroke: col, "stroke-width": 3.5, "stroke-dasharray": dash });
      };

      ctx.shape(layer, "rect", { x: 56, y: 36, width: 528, height: 280, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      drawSquareMap(expA, "var(--d-line)", "4 4");
      drawSquareMap(matAdd(expA, naiveDiff), "var(--d-red)", "6 4");
      drawSquareMap(matAdd(expA, duhamel), "var(--d-amber)");
      drawSquareMap(expAE, "var(--d-mint)");

      const errDuh = Math.hypot(trueDiff[0][0] - duhamel[0][0], trueDiff[0][1] - duhamel[0][1], trueDiff[1][0] - duhamel[1][0], trueDiff[1][1] - duhamel[1][1]);
      const errNaive = Math.hypot(trueDiff[0][0] - naiveDiff[0][0], trueDiff[0][1] - naiveDiff[0][1], trueDiff[1][0] - naiveDiff[1][0], trueDiff[1][1] - naiveDiff[1][1]);

      callout(ctx, layer, 174, 62, "Green: exp(A+E) · Gold: Duhamel", { fontSize: 12.5, color: "var(--d-mint-ink)" });
      callout(ctx, layer, 488, 62, "Red: Naive E·exp(A) misses!", { fontSize: 12.5, color: "var(--d-red-ink)" });

      ctx.shape(layer, "line", { x1: 140, y1: 344, x2: 430, y2: 344, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hEps, 140 + eps * 320, 344);

      ctx.status(`Because A and E don't commute ([A,E]≠0), Duhamel error = ${fmt(errDuh, 3)} beats naive E·exp(A) error = ${fmt(errNaive, 3)}!`);
      addReadout(ctx, [
        ["Rotation θ in A", fmt(rot, 2), "var(--d-sky-ink)"],
        ["Perturb ||E||", fmt(eps, 2), "var(--d-amber-ink)"],
        ["Duhamel Error", fmt(errDuh, 4), "var(--d-mint-ink)"],
        ["Naive E·exp(A) Err", fmt(errNaive, 4), "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0", label: "θ=0 (Commutes)" },
          { value: "0.8", label: "θ=0.8 (Non-Commuting)" },
        ],
        String(rot),
        (v) => { rot = Number(v); ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  S.registerUnit("differentials", "u6-geometry-stochastic-differentials", [
    {
      id: "stokes-cancellation",
      tier: "phd",
      icon: "🌊",
      title: "Stokes' Boundary Cancellation",
      prompt: "Tap tiles to carve holes — watch interior curl edges cancel leaving only the outer loop!",
      speech: {
        en: "Add tiny swirling tiles side by side: every shared inner wall cancels out, leaving only the outer boundary!",
        fr: "Assemble des tuiles tourbillonnantes : chaque bord intérieur s'annule deux à deux, ne laissant que le contour !",
        zh: "把一个个旋转小方块拼在一起，内部相邻的反向箭头两两抵消，只留下外边界环流！",
        yue: "將一個個旋轉小方格砌埋一齊，入面相鄰嘅反向箭咀會互相抵消，只係淨低外邊界環流！",
      },
      biggerIdea: {
        summary: "Generalized Stokes' Theorem unifies Green, Stokes, and Fundamental Theorems: summing local curl dω over every tiny cell cancels opposite interior edges, leaving ∮_∂Ω ω.",
        formula: "∬_Ω dω = ∮_∂Ω ω",
        note: "Tap the center tile to carve an inner hole and watch a new opposite-oriented inner boundary appear!",
      },
      mount: (ctx) => mountStokesCancellation(wrapCtx(ctx)),
    },
    {
      id: "covariant-derivative-sphere",
      tier: "phd",
      icon: "🌐",
      title: "Covariant Derivative ∇_X Y on Sphere",
      prompt: "Drag the triangle corner around the equator — watch parallel transport rotate by the sphere's curvature!",
      speech: {
        en: "Carry a tangent arrow without twisting around a spherical triangle and see it return rotated by the enclosed curvature!",
        fr: "Transporte un vecteur sans le faire tourner sur un triangle sphérique et observe l'angle d'holonomie !",
        zh: "沿着球面三角形做平行移动，箭头明明没自转，回到起点却偏转了一个曲率和角！",
        yue: "沿住球面三角形做平行移動，返到起點竟然偏轉咗一個同曲率成正比嘅角度！",
      },
      biggerIdea: {
        summary: "On a curved manifold, the covariant derivative ∇_X Y subtracts Christoffel bending terms to keep vectors parallel to the surface. Walking a closed loop reveals curvature via holonomy!",
        formula: "∇_V W = dW/dt + Γ(V, W) = 0  ⇒  Δα = ∬ K dA",
        note: "On a unit sphere (K = 1), the holonomy rotation angle in radians equals the exact area of the triangle!",
      },
      mount: (ctx) => mountCovariantDerivativeSphere(wrapCtx(ctx)),
    },
    {
      id: "cartan-moving-frames",
      tier: "phd",
      icon: "🛸",
      title: "Cartan Moving Frames & Connection ω",
      prompt: "Slide the orthonormal frame (e₁, e₂) along the ridge — track connection 1-form ω¹₂ spinning the axes!",
      speech: {
        en: "Slide an orthonormal pair of rulers along a wavy curve and watch Cartan's connection form measure their spin!",
        fr: "Fais glisser un repère orthonormé le long d'une crête et observe la 1-forme de connexion mesurer sa rotation !",
        zh: "沿着山脊滑动正交活动标架 (e₁, e₂)，用嘉当联络 1-形式实时读出标架的旋转速率！",
        yue: "沿住山脊滑動正交活動標架，睇下嘉當聯絡 1-形式點樣量度佢嘅旋轉速度！",
      },
      biggerIdea: {
        summary: "Cartan's method attaches an orthonormal frame (e₁, e₂) at every point and encodes how it turns via the skew-symmetric connection 1-form matrix ωʲᵢ.",
        formula: "de₁ = ω¹₂ e₂,   de₂ = −ω¹₂ e₁",
        note: "At inflection points where curvature vanishes, ω¹₂ = 0 and the frame stops rotating!",
      },
      mount: (ctx) => mountCartanMovingFrames(wrapCtx(ctx)),
    },
    {
      id: "symplectic-hamiltonian-dh",
      tier: "phd",
      icon: "⚖️",
      title: "Symplectic Hamiltonian dH",
      prompt: "Drag flow time t — watch the phase patch twist wildly while symplectic area dq ∧ dp stays locked!",
      speech: {
        en: "Watch a phase-space square stretch and curl under Hamiltonian dynamics while keeping its exact area forever!",
        fr: "Observe un carré dans l'espace des phases s'étirer sous le flot hamiltonien tout en conservant son aire !",
        zh: "拖动哈密顿流时间 t，相空间方块被扭曲拉长，但辛面积 dq ∧ dp 始终分毫不差！",
        yue: "拖動哈密頓流時間 t，相空間方格點變形都好，辛面積 dq ∧ dp 永遠保持不變！",
      },
      biggerIdea: {
        summary: "Hamiltonian vector fields satisfy ι_{X_H} ω = dH for the symplectic 2-form ω = dq ∧ dp. By Cartan's magic formula, ℒ_{X_H} ω = d(dH) = 0 — guaranteeing Liouville area conservation!",
        formula: "ι_{X_H} ω = dH  ⇒  ℒ_{X_H} ω = d(ι_{X_H} ω) = d²H = 0",
        note: "Switch to Nonlinear Twist to see a curved patch deform while holding constant area!",
      },
      mount: (ctx) => mountSymplecticHamiltonianDh(wrapCtx(ctx)),
    },
    {
      id: "variational-first-variation",
      tier: "phd",
      icon: "🧶",
      title: "Variational First Variation δJ",
      prompt: "Pull bump ε on the pinned path — find the stationary geodesic where first variation δJ = 0!",
      speech: {
        en: "Tug the middle of a pinned string and watch the first variation push it back toward the shortest geodesic!",
        fr: "Tire le milieu d'une corde tendue et observe la première variation s'annuler sur la géodésique droite !",
        zh: "拉动两端固定的琴弦中点，寻找让泛函一阶变分 δJ 归零的测地线极值曲线！",
        yue: "拉動兩端固定嘅曲線中點，搵出令泛函一階變分 δJ 等於零嘅測地線！",
      },
      biggerIdea: {
        summary: "Differentiating an action or length functional J[y + εη] with respect to bump amplitude ε at ε = 0 yields the Gateaux first variation δJ, whose vanishing gives the Euler–Lagrange equation.",
        formula: "δJ = (d/dε)|_{ε=0} J[y + εη] = 0",
        note: "Only at ε = 0 (the straight geodesic) does pulling up or down leave length unchanged to first order!",
      },
      mount: (ctx) => mountVariationalFirstVariation(wrapCtx(ctx)),
    },
    {
      id: "ito-stochastic-differential",
      tier: "phd",
      icon: "🎲",
      title: "Itô Stochastic Differential df",
      prompt: "Generate Brownian paths on canvas — spot why (dW)² = dt adds a steady ½f''dt drift to W²!",
      speech: {
        en: "Roll a random Brownian path on canvas and watch quadratic variation create Itô's extra half f double-prime dt term!",
        fr: "Trace une marche brownienne et découvre comment la variation quadratique ajoute le terme d'Itô !",
        zh: "在画布上模拟布朗运动路径，看看 (dW)² = dt 如何多出伊藤引理中的二阶导修正项！",
        yue: "喺畫布上模擬布朗運動路徑，睇下 (dW)² = dt 點樣產生伊藤公式多出嚟嘅二階導數項！",
      },
      biggerIdea: {
        summary: "Brownian paths wiggle so jaggedly that ∑(dW)² converges to t instead of zero! Expanding f(W + dW) to second order keeps ½f''(W)(dW)² = ½f''(W) dt.",
        formula: "df(W_t) = f'(W_t) dW_t + ½ f''(W_t) dt",
        note: "Increase N from 40 to 240 and watch ∑(dW)² lock tightly near 1.00!",
      },
      mount: (ctx) => mountItoStochasticDifferential(wrapCtx(ctx)),
    },
    {
      id: "malliavin-pathwise-sensitivity",
      tier: "phd",
      icon: "📡",
      title: "Malliavin & Pathwise Sensitivities",
      prompt: "Drag mean θ across Smooth Ramp vs Digital Jump — see where pathwise differentiation breaks down!",
      speech: {
        en: "Compare smooth ramp payoffs with discontinuous jumps to see why Malliavin integration by parts rescues derivatives!",
        fr: "Compare une rampe lisse à un saut discontinu pour voir la méthode de Malliavin sauver la sensibilité !",
        zh: "对比光滑折线与跳跃阶跃函数，理解为什么不连续收益需要马利亚万分部积分来求灵敏度！",
        yue: "比較平滑斜坡同突變階躍函數，睇下點解跳躍函數要用 Malliavin 權重先求到靈敏度！",
      },
      biggerIdea: {
        summary: "When g has a jump discontinuity, differentiating g(X_θ) inside the expectation misses the boundary impulse. Malliavin calculus shifts the derivative onto the smooth Gaussian density instead!",
        formula: "∂_θ E[g(X_θ)] = E[g(X_θ) · (X_θ − θ)/σ²]",
        note: "Smooth Ramp allows both pathwise and score-weight estimators; Digital Jump requires score/Malliavin weights.",
      },
      mount: (ctx) => mountMalliavinPathwiseSensitivity(wrapCtx(ctx)),
    },
    {
      id: "frechet-matrix-exponential",
      tier: "phd",
      icon: "🔢",
      title: "Fréchet Derivative of exp(A)",
      prompt: "Toggle rotation θ and drag perturbation E — see Duhamel's integral beat naive E·exp(A)!",
      speech: {
        en: "Perturb a non-commuting rotation matrix inside exp(A) and watch Duhamel's integral hit the exact tangent!",
        fr: "Perturbe une matrice de rotation dans exp(A) et regarde l'intégrale de Duhamel corriger la non-commutativité !",
        zh: "扰动不可交换矩阵指数 exp(A)，亲眼对比天真公式 E·exp(A) 与精确的杜哈梅尔积分导数！",
        yue: "微調唔可交換矩陣嘅指數 exp(A)，睇下杜哈梅爾積分點樣比簡單乘法準確得多！",
      },
      biggerIdea: {
        summary: "Because matrices A and E generally do not commute, exp(A + E) ≠ exp(A)exp(E). Differentiating via the product rule along s ∈ [0, 1] integrates left and right exponentials around E.",
        formula: "D exp_A(E) = ∫₀¹ e^{(1−s)A} E e^{sA} ds",
        note: "Set θ = 0 so A = 0 commutes with E, and both formulas instantly agree!",
      },
      mount: (ctx) => mountFrechetMatrixExponential(wrapCtx(ctx)),
    },
  ]);
})();
