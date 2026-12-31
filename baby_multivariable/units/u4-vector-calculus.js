/* Unit 4 (Undergraduate): Hessians, Chain Rule, Lagrange, Line/Surface Integrals, Gauss & Stokes (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMvKit;
  const { clamp, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, drawGrid, drawArrow, placeLabel, drawSidePanel, isoProj, gl4 } = K;

  // 4.1 (Preserved): Hessian Eigen-Classifier
  function mountHessianEigenClassifier(ctx) {
    const svg = ctx.svg("Hessian eigenvalue classifier with live contour geometry", "0 0 640 400");
    ctx.stage.append(svg);

    let l1 = 1.6, l2 = 1.0;
    const ox = 166, cy = 200, sc = 46;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;
    const eOx = 486, eOy = 200, eSc = 36;

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "mv-hessian-clip" });
    ctx.shape(clip, "rect", { x: px(-2.4), y: py(2.4), width: 4.8 * sc, height: 4.8 * sc, rx: 6 });

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const eigHandle = ctx.handle(handleLayer, eOx + l1 * eSc, eOy - l2 * eSc, {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "λ", pulse: true,
      attrs: { "aria-label": "Drag eigenvalues lambda 1 and lambda 2" },
      onDrag: {
        onMove: (mx, my) => {
          l1 = Math.round(clamp((mx - eOx) / eSc, -2.8, 2.8) * 10) / 10;
          l2 = Math.round(clamp((eOy - my) / eSc, -2.8, 2.8) * 10) / 10;
          render();
        },
      },
    });

    function classify() {
      const det = l1 * l2;
      if (Math.abs(l1) < 0.05 || Math.abs(l2) < 0.05) return { kind: "Degenerate Trough / Flat", col: "var(--mv-svg-violet)", tone: "warn" };
      if (det > 0 && l1 > 0) return { kind: "Local Minimum (Bowl)", col: "var(--mv-svg-green)", tone: "good" };
      if (det > 0 && l1 < 0) return { kind: "Local Maximum (Peak)", col: "var(--mv-sky-ink)", tone: "good" };
      return { kind: "Saddle Point", col: "var(--mv-svg-coral)", tone: "" };
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      const cls = classify(), det = l1 * l2, tr = l1 + l2;
      const contourGroup = ctx.shape(drawLayer, "g", { "clip-path": "url(#mv-hessian-clip)" });

      if (Math.abs(l1) >= 0.05 && Math.abs(l2) >= 0.05) {
        if (det > 0) {
          const cMax = 0.5 * 2.2 * 2.2 * Math.min(Math.abs(l1), Math.abs(l2));
          const cBase = Math.max(0.08, Math.min(0.6, cMax * 0.45));
          for (const c of [cBase * 0.35, cBase, cBase * 2.0, cBase * 3.4]) {
            ctx.shape(contourGroup, "ellipse", {
              cx: ox, cy, rx: Math.sqrt((2 * c) / Math.abs(l1)) * sc, ry: Math.sqrt((2 * c) / Math.abs(l2)) * sc,
              fill: "none", stroke: cls.col, "stroke-width": 2,
            });
          }
        } else {
          const a1 = Math.abs(l1), a2 = Math.abs(l2), slope = Math.sqrt(a1 / a2), m = Math.min(2.4, 2.4 / Math.max(1, slope));
          ctx.shape(contourGroup, "line", { x1: px(-m), y1: py(-m * slope), x2: px(m), y2: py(m * slope), stroke: "var(--mv-svg-muted)", "stroke-dasharray": "4 4", "stroke-width": 1.4 });
          ctx.shape(contourGroup, "line", { x1: px(-m), y1: py(m * slope), x2: px(m), y2: py(-m * slope), stroke: "var(--mv-svg-muted)", "stroke-dasharray": "4 4", "stroke-width": 1.4 });
          for (const c of [0.4, 1.2, 2.2]) {
            for (const branch of [-1, 1]) {
              const ptsA = [], ptsB = [];
              for (let i = -20; i <= 20; i++) {
                const t = (i / 20) * 2.3;
                const xv = branch * Math.sqrt((2 * c + a2 * t * t) / a1);
                if (Math.abs(xv) <= 2.4 && Math.abs(t) <= 2.4) ptsA.push([px(xv), py(t)]);
                const yv = branch * Math.sqrt((2 * c + a1 * t * t) / a2);
                if (Math.abs(t) <= 2.4 && Math.abs(yv) <= 2.4) ptsB.push([px(t), py(yv)]);
              }
              if (ptsA.length > 1) ctx.shape(contourGroup, "polyline", { points: ptsA.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 2 });
              if (ptsB.length > 1) ctx.shape(contourGroup, "polyline", { points: ptsB.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill: "none", stroke: "var(--mv-sky-ink)", "stroke-width": 2 });
            }
          }
        }
      } else {
        for (const offset of [-1.6, -1.0, -0.5, 0.5, 1.0, 1.6]) {
          if (Math.abs(l1) >= 0.05) ctx.shape(contourGroup, "line", { x1: px(offset), y1: py(-2.3), x2: px(offset), y2: py(2.3), stroke: "var(--mv-svg-violet)", "stroke-width": 2 });
          else ctx.shape(contourGroup, "line", { x1: px(-2.3), y1: py(offset), x2: px(2.3), y2: py(offset), stroke: "var(--mv-svg-violet)", "stroke-width": 2 });
        }
      }

      placeLabel(ctx, drawLayer, ox, 34, cls.kind, cls.col, "middle", 13);

      drawSidePanel(ctx, drawLayer, 356, 36, 260, 328, "Eigenvalue Plane (λ₁, λ₂)");
      ctx.shape(drawLayer, "rect", { x: eOx, y: eOy - 3 * eSc, width: 3 * eSc, height: 3 * eSc, fill: "var(--mv-svg-green-fill)" });
      ctx.shape(drawLayer, "rect", { x: eOx - 3 * eSc, y: eOy, width: 3 * eSc, height: 3 * eSc, fill: "var(--mv-svg-blue-fill)" });
      ctx.shape(drawLayer, "rect", { x: eOx - 3 * eSc, y: eOy - 3 * eSc, width: 3 * eSc, height: 3 * eSc, fill: "var(--mv-svg-coral-fill)" });
      ctx.shape(drawLayer, "rect", { x: eOx, y: eOy, width: 3 * eSc, height: 3 * eSc, fill: "var(--mv-svg-coral-fill)" });
      ctx.shape(drawLayer, "line", { x1: eOx - 3 * eSc, y1: eOy, x2: eOx + 3 * eSc, y2: eOy, stroke: "var(--mv-svg-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "line", { x1: eOx, y1: eOy - 3 * eSc, x2: eOx, y2: eOy + 3 * eSc, stroke: "var(--mv-svg-axis)", "stroke-width": 2 });
      placeLabel(ctx, drawLayer, eOx + 54, eOy - 74, "Min", "var(--mv-mint-ink)", "middle", 11.5);
      placeLabel(ctx, drawLayer, eOx - 54, eOy + 82, "Max", "var(--mv-sky-ink)", "middle", 11.5);
      placeLabel(ctx, drawLayer, eOx - 54, eOy - 74, "Saddle", "var(--mv-coral-ink)", "middle", 11.5);
      placeLabel(ctx, drawLayer, eOx + 54, eOy + 82, "Saddle", "var(--mv-coral-ink)", "middle", 11.5);
      placeLabel(ctx, drawLayer, eOx, 344, `D = λ₁λ₂ = ${fmt(det, 2)} · tr = ${fmt(tr, 2)}`, "var(--mv-svg-ink)", "middle", 12);

      moveHandle(eigHandle, eOx + l1 * eSc, eOy - l2 * eSc);

      ctx.status(`${cls.kind} · det(H) = ${fmt(det, 2)}`, cls.tone);
      addReadout(ctx, [
        ["Eigenvalues", `(${fmt(l1, 1)}, ${fmt(l2, 1)})`],
        ["det(H) = λ₁λ₂", fmt(det, 2), cls.col],
        ["tr(H) = λ₁+λ₂", fmt(tr, 2)],
        ["Type", cls.kind.split(" ")[0]],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("🥣 Bowl (Min)", () => { l1 = 1.6; l2 = 1.0; ctx.sfx.chime(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("⛰️ Peak (Max)", () => { l1 = -1.6; l2 = -1.0; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
      ctx.btn("🐴 Saddle", () => { l1 = 1.8; l2 = -1.4; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-coral" }),
      ctx.btn("〰️ Trough", () => { l1 = 1.8; l2 = 0; ctx.sfx.pop(); render(); }, { className: "mv-btn-violet" }),
    ]);

    render();
  }

  // 4.2: Multivariable Chain Rule & Jacobian Determinant
  function mountMultivarChainRuleJacobian(ctx) {
    const svg = ctx.svg("Two-panel polar coordinate map pushing velocity vectors through Jacobian J", "0 0 640 400");
    ctx.stage.append(svg);

    let r0 = 1.5;
    let th0 = 0.65;
    let dr = 0.7;
    let dth = 0.6;

    const lOx = 110, lOy = 220, lSc = 48;
    const rOx = 472, rOy = 210, rSc = 46;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ptHandle = ctx.handle(handleLayer, lOx + r0 * lSc, lOy - th0 * lSc, {
      color: "var(--mv-svg-blue)", r: 12, hitR: 25, label: "p", pulse: true,
      attrs: { "aria-label": "Drag base point (r, theta)" },
      onDrag: {
        onMove: (mx, my) => {
          r0 = clamp((mx - lOx) / lSc, 0.35, 2.3);
          th0 = clamp((lOy - my) / lSc, -1.6, 2.4);
          render();
        },
      },
    });

    const velHandle = ctx.handle(handleLayer, lOx + (r0 + dr) * lSc, lOy - (th0 + dth) * lSc, {
      color: "var(--mv-svg-coral)", r: 12, hitR: 25, label: "v",
      attrs: { "aria-label": "Drag velocity (dr/dt, dtheta/dt)" },
      onDrag: {
        onMove: (mx, my) => {
          dr = clamp((mx - lOx) / lSc - r0, -1.1, 1.1);
          dth = clamp((lOy - my) / lSc - th0, -1.1, 1.1);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 18, 28, 284, 344, "Parameter Plane (r, θ)");
      drawSidePanel(ctx, drawLayer, 318, 28, 304, 344, "Output Plane (x, y) = (r cos θ, r sin θ)");

      drawGrid(ctx, drawLayer, { ox: lOx, oy: lOy, sx: lSc, sy: lSc, xMin: 0, xMax: 3, yMin: -2, yMax: 3, showLabels: false });
      drawGrid(ctx, drawLayer, { ox: rOx, oy: rOy, sx: rSc, sy: rSc, xMin: -2, xMax: 2, yMin: -2, yMax: 2, showLabels: false });

      // Curved polar patch around (r0, th0)
      for (const rad of [0.6, 1.2, 1.8, 2.4]) {
        ctx.shape(drawLayer, "circle", { cx: rOx, cy: rOy, r: rad * rSc, fill: "none", stroke: "var(--mv-svg-grid)", "stroke-width": 1.2 });
      }

      const x0 = r0 * Math.cos(th0), y0 = r0 * Math.sin(th0);
      // Jacobian columns: dx/dr = cos, dy/dr = sin ; dx/dth = -r sin, dy/dth = r cos
      const c = Math.cos(th0), s = Math.sin(th0);
      const dx = c * dr - r0 * s * dth;
      const dy = s * dr + r0 * c * dth;
      const detJ = r0;

      // Velocity in (r, theta)
      drawArrow(ctx, drawLayer, lOx + r0 * lSc, lOy - th0 * lSc, lOx + (r0 + dr) * lSc, lOy - (th0 + dth) * lSc, "var(--mv-svg-coral)", { width: 3.8 });
      // Pushed-forward velocity J * v in (x, y)
      drawArrow(ctx, drawLayer, rOx + x0 * rSc, rOy - y0 * rSc, rOx + (x0 + dx) * rSc, rOy - (y0 + dy) * rSc, "var(--mv-svg-green)", { width: 4 });
      ctx.shape(drawLayer, "circle", { cx: rOx + x0 * rSc, cy: rOy - y0 * rSc, r: 5, fill: "var(--mv-svg-blue)" });

      // Rate of f(x, y) = 0.5*(x^2 + y^2) => df/dt = x*dx + y*dy = r0 * dr
      const dfdt = x0 * dx + y0 * dy;
      placeLabel(ctx, drawLayer, 470, 344, `det(J) = r = ${fmt(detJ, 2)} · df/dt = ${fmt(dfdt, 2)}`, "var(--mv-svg-ink)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 160, 344, `(r, θ) = (${fmt(r0, 2)}, ${fmt(th0, 2)})`, "var(--mv-svg-muted)", "middle", 11.5);

      moveHandle(ptHandle, lOx + r0 * lSc, lOy - th0 * lSc);
      moveHandle(velHandle, lOx + (r0 + dr) * lSc, lOy - (th0 + dth) * lSc);

      ctx.status(`Pushforward J·v = (${fmt(dx, 2)}, ${fmt(dy, 2)}) · det(J) = ${fmt(detJ, 2)}`);
      addReadout(ctx, [
        ["Input (r', θ')", `(${fmt(dr, 2)}, ${fmt(dth, 2)})`, "var(--mv-svg-coral)"],
        ["J·v = (x', y')", `(${fmt(dx, 2)}, ${fmt(dy, 2)})`, "var(--mv-svg-green)"],
        ["Jacobian det(J)", fmt(detJ, 2), "var(--mv-svg-blue)"],
        ["Chain df/dt", fmt(dfdt, 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("↗️ Radial Only", () => { dr = 0.9; dth = 0; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
      ctx.btn("🔄 Spin Only", () => { dr = 0; dth = 0.9; ctx.sfx.chime(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Reset", () => { r0 = 1.5; th0 = 0.65; dr = 0.7; dth = 0.6; ctx.sfx.pop(); render(); }, { className: "mv-btn-amber" }),
    ]);

    render();
  }

  // 4.3: Cylindrical & Spherical Volume Elements
  function mountCylindricalSphericalElements(ctx) {
    const svg = ctx.svg("3D cylindrical and spherical volume element visualization", "0 0 640 400");
    ctx.stage.append(svg);

    let coordMode = "spherical"; // "spherical" or "cylindrical"
    let rho = 2.2; // or r
    let phi = 0.95; // polar angle from +z (spherical) or height z (cylindrical)
    const theta = 0.65;
    const dRho = 0.45, dPhi = 0.35, dTheta = 0.45;

    const ox = 195, oy = 250;
    const proj = (x, y, z) => isoProj(x, y, z, ox, oy, 52, 52);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const pOx = 492, pOy = 232, pSc = 42;
    const ctrlHandle = ctx.handle(handleLayer, pOx + rho * Math.sin(phi) * pSc, pOy - rho * Math.cos(phi) * pSc, {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "V", pulse: true,
      attrs: { "aria-label": "Drag volume element position" },
      onDrag: {
        onMove: (mx, my) => {
          const rHor = clamp((mx - pOx) / pSc, 0.05, 2.5);
          const zVal = clamp((pOy - my) / pSc, 0.05, 2.5);
          if (coordMode === "spherical") {
            rho = clamp(Math.hypot(rHor, zVal), 0.6, 2.6);
            phi = clamp(Math.atan2(rHor, zVal), 0.08, Math.PI * 0.48);
          } else {
            rho = rHor;
            phi = zVal; // z coordinate in cylindrical
          }
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 18, 22, 344, 356, coordMode === "spherical" ? "3D Spherical Block dV = ρ²sin φ dρ dφ dθ" : "3D Cylindrical Block dV = r dr dθ dz");

      // Axes
      const pO = proj(0, 0, 0), pX = proj(2.5, 0, 0), pY = proj(0, 2.5, 0), pZ = proj(0, 0, 2.5);
      ctx.shape(drawLayer, "line", { x1: pO[0], y1: pO[1], x2: pX[0], y2: pX[1], stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: pO[0], y1: pO[1], x2: pY[0], y2: pY[1], stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: pO[0], y1: pO[1], x2: pZ[0], y2: pZ[1], stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });

      const mapPt = (rA, pA, tA) => {
        if (coordMode === "spherical") {
          return proj(rA * Math.sin(pA) * Math.cos(tA), rA * Math.sin(pA) * Math.sin(tA), rA * Math.cos(pA));
        }
        return proj(rA * Math.cos(tA), rA * Math.sin(tA), pA);
      };

      const r1 = rho + dRho, p1 = coordMode === "spherical" ? phi + dPhi : phi + 0.5, t1 = theta + dTheta;
      const c000 = mapPt(rho, phi, theta), c100 = mapPt(r1, phi, theta);
      const c010 = mapPt(rho, p1, theta), c110 = mapPt(r1, p1, theta);
      const c001 = mapPt(rho, phi, t1), c101 = mapPt(r1, phi, t1);
      const c011 = mapPt(rho, p1, t1), c111 = mapPt(r1, p1, t1);

      const poly = (pts, fill, stroke) => ctx.shape(drawLayer, "polygon", { points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "), fill, stroke, "stroke-width": 1.6 });
      poly([c000, c100, c110, c010], "var(--mv-svg-blue-fill)", "var(--mv-svg-blue)");
      poly([c001, c101, c111, c011], "var(--mv-svg-green-fill)", "var(--mv-svg-green)");
      poly([c100, c101, c111, c110], "var(--mv-svg-amber-fill)", "var(--mv-svg-amber-stroke)");
      poly([c010, c110, c111, c011], "var(--mv-svg-coral-fill)", "var(--mv-svg-coral)");

      const jac = coordMode === "spherical" ? rho * rho * Math.sin(phi) : rho;
      const dV = coordMode === "spherical" ? jac * dRho * dPhi * dTheta : jac * dRho * 0.5 * dTheta;

      // Right cross-section control pad (rHor, z)
      drawSidePanel(ctx, drawLayer, 376, 22, 246, 356, "Cross-Section (r, z) Drag");
      ctx.shape(drawLayer, "line", { x1: pOx, y1: pOy, x2: pOx + 108, y2: pOy, stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });
      ctx.shape(drawLayer, "line", { x1: pOx, y1: pOy, x2: pOx, y2: pOy - 115, stroke: "var(--mv-svg-axis)", "stroke-width": 1.6 });

      const hx = coordMode === "spherical" ? pOx + rho * Math.sin(phi) * pSc : pOx + rho * pSc;
      const hy = coordMode === "spherical" ? pOy - rho * Math.cos(phi) * pSc : pOy - phi * pSc;
      ctx.shape(drawLayer, "line", { x1: pOx, y1: pOy, x2: hx, y2: hy, stroke: "var(--mv-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "4 4" });
      placeLabel(ctx, drawLayer, 499, 290, `Jacobian = ${fmt(jac, 2)}`, "var(--mv-svg-amber)", "middle", 13);
      placeLabel(ctx, drawLayer, 499, 322, `Block dV ≈ ${fmt(dV, 3)}`, "var(--mv-svg-green)", "middle", 13);
      placeLabel(ctx, drawLayer, 499, 352, coordMode === "spherical" ? "Shrinks near pole φ=0!" : "Shrinks near axis r=0!", "var(--mv-svg-muted)", "middle", 11);

      moveHandle(ctrlHandle, hx, hy);

      ctx.status(`${coordMode === "spherical" ? "Spherical ρ²sinφ" : "Cylindrical r"} = ${fmt(jac, 2)} · dV ≈ ${fmt(dV, 3)}`);
      addReadout(ctx, [
        ["Coordinates", coordMode === "spherical" ? `ρ=${fmt(rho, 1)}, φ=${fmt(phi, 2)}` : `r=${fmt(rho, 1)}, z=${fmt(phi, 1)}`],
        ["Scale Factor", fmt(jac, 2), "var(--mv-svg-amber)"],
        ["Volume dV", fmt(dV, 3), "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["spherical", "🌐 Spherical"], ["cylindrical", "🛢️ Cylindrical"]], coordMode, (v) => {
      coordMode = v;
      if (v === "spherical") { rho = 2.0; phi = 0.95; } else { rho = 1.5; phi = 1.3; }
      render();
    });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("⬆️ Near Axis/Pole", () => { if (coordMode === "spherical") phi = 0.12; else rho = 0.15; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
      ctx.btn("➡️ Equator / Outer", () => { if (coordMode === "spherical") { rho = 2.2; phi = 1.45; } else { rho = 2.2; phi = 1.2; } ctx.sfx.chime(); render(); }, { className: "mv-btn-mint" }),
    ]);

    render();
  }

  // 4.4 (Preserved): Lagrange Multiplier Fence
  function mountLagrangeMultiplierFence(ctx) {
    const svg = ctx.svg("Constraint trail intersecting level curves with ∇f and ∇g arrows", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "circle", theta = 0.25, tLine = 0.2, celebrated = false;
    const ox = 186, cy = 200, sc = 56;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function currentState() {
      if (mode === "circle") {
        const x = 2 * Math.cos(theta), y = 2 * Math.sin(theta);
        return { x, y, f: x + 2 * y, gf: [1, 2], gg: [2 * x, 2 * y] };
      }
      const x = 1 + tLine, y = 1 - tLine;
      return { x, y, f: 4 - 0.3 * x * x - 0.6 * y * y, gf: [-0.6 * x, -1.2 * y], gg: [1, 1] };
    }

    const hiker = ctx.handle(handleLayer, px(2), py(0), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "🚧", pulse: true,
      attrs: { "aria-label": "Drag hiker along constraint fence" },
      onDrag: {
        onMove: (mx, my) => {
          const wx = (mx - ox) / sc, wy = (cy - my) / sc;
          if (mode === "circle") theta = Math.atan2(wy, wx);
          else tLine = clamp((wx - wy) / 2, -1.6, 1.6);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });
      const { x, y, f, gf, gg } = currentState();

      if (mode === "circle") {
        for (const c of [-4, -2, 0, 2, 4]) {
          ctx.shape(drawLayer, "line", { x1: px(-2.6), y1: py((c + 2.6) / 2), x2: px(2.6), y2: py((c - 2.6) / 2), stroke: "var(--mv-svg-green)", "stroke-opacity": "0.35", "stroke-width": 1.5 });
        }
        ctx.shape(drawLayer, "line", { x1: px(-2.6), y1: py((f + 2.6) / 2), x2: px(2.6), y2: py((f - 2.6) / 2), stroke: "var(--mv-svg-green)", "stroke-width": 3 });
        ctx.shape(drawLayer, "circle", { cx: ox, cy, r: 2.0 * sc, fill: "none", stroke: "var(--mv-svg-violet)", "stroke-width": 3.5 });
      } else {
        for (const k of [0.8, 1.6, 2.5, 3.3]) {
          ctx.shape(drawLayer, "ellipse", { cx: ox, cy, rx: Math.sqrt(k / 0.3) * sc, ry: Math.sqrt(k / 0.6) * sc, fill: "none", stroke: "var(--mv-svg-green)", "stroke-opacity": "0.4", "stroke-width": 1.5 });
        }
        const kAct = Math.max(0.05, 4 - f);
        ctx.shape(drawLayer, "ellipse", { cx: ox, cy, rx: Math.sqrt(kAct / 0.3) * sc, ry: Math.sqrt(kAct / 0.6) * sc, fill: "none", stroke: "var(--mv-svg-green)", "stroke-width": 3 });
        ctx.shape(drawLayer, "line", { x1: px(-0.6), y1: py(2.6), x2: px(2.6), y2: py(-0.6), stroke: "var(--mv-svg-violet)", "stroke-width": 3.5 });
      }

      const mF = Math.hypot(gf[0], gf[1]) || 1, mG = Math.hypot(gg[0], gg[1]) || 1;
      const cross = Math.abs((gf[0] * gg[1] - gf[1] * gg[0]) / (mF * mG));
      const aligned = cross < 0.08;
      const lambda = (gf[0] * gg[0] + gf[1] * gg[1]) / (gg[0] * gg[0] + gg[1] * gg[1]);

      drawArrow(ctx, drawLayer, px(x), py(y), px(x + (gf[0] / mF) * 0.9), py(y + (gf[1] / mF) * 0.9), "var(--mv-svg-amber-stroke)", { width: 4.5 });
      drawArrow(ctx, drawLayer, px(x), py(y), px(x + (gg[0] / mG) * 0.75), py(y + (gg[1] / mG) * 0.75), "var(--mv-svg-violet)", { width: 4 });

      drawSidePanel(ctx, drawLayer, 368, 42, 248, 316, "Tangency Test: ∇f = λ ∇g");
      const meterPct = Math.round((1 - cross) * 100);
      ctx.shape(drawLayer, "rect", { x: 398, y: 120, width: 188, height: 18, rx: 9, fill: "var(--mv-svg-grid)" });
      ctx.shape(drawLayer, "rect", { x: 398, y: 120, width: (meterPct / 100) * 188, height: 18, rx: 9, fill: aligned ? "var(--mv-svg-green)" : "var(--mv-svg-amber-stroke)" });
      placeLabel(ctx, drawLayer, 492, 106, `Parallel Alignment: ${meterPct}%`, aligned ? "var(--mv-svg-green)" : "var(--mv-svg-ink)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 492, 178, aligned ? "✨ Tangency Extremum!" : "Slide fence until arrows align", aligned ? "var(--mv-svg-green)" : "var(--mv-svg-muted)", "middle", 12);
      placeLabel(ctx, drawLayer, 492, 224, `Gold = ∇f · Violet = ∇g`, "var(--mv-svg-muted)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 492, 260, `f(x, y) = ${fmt(f, 2)}`, "var(--mv-svg-ink)", "middle", 14);
      placeLabel(ctx, drawLayer, 492, 294, `Best λ ≈ ${fmt(lambda, 2)}`, "var(--mv-svg-violet)", "middle", 12.5);

      moveHandle(hiker, px(x), py(y));
      if (aligned && !celebrated) { celebrated = true; ctx.sfx.win(); }
      else if (!aligned) celebrated = false;

      ctx.status(aligned ? `Tangency! ∇f ∥ ∇g · f = ${fmt(f, 2)} (λ=${fmt(lambda, 2)})` : `Along fence: f = ${fmt(f, 2)} · Align ∇f & ∇g`, aligned ? "good" : "");
      addReadout(ctx, [
        ["Trail (x, y)", `(${fmt(x, 2)}, ${fmt(y, 2)})`],
        ["Objective f", fmt(f, 2), "var(--mv-svg-green)"],
        ["Alignment", `${meterPct}%`, aligned ? "var(--mv-svg-green)" : "var(--mv-svg-amber)"],
        ["Multiplier λ", fmt(lambda, 2), "var(--mv-svg-violet)"],
      ]);
    }

    const trailChips = ctx.chipGroup([["circle", "⭕ Circle x²+y²=4"], ["line", "📏 Line x+y=2"]], mode, (v) => { mode = v; celebrated = false; render(); });
    ctx.controls.append(trailChips);
    ctrlRow(ctx, [
      ctx.btn("🎯 Snap to Max", () => { if (mode === "circle") theta = Math.atan2(2, 1); else tLine = 1 / 3; render(); }, { className: "mv-btn-mint" }),
      ctx.btn("↺ Reset", () => { mode = "circle"; theta = 0.25; tLine = 0.2; trailChips.setValue("circle"); celebrated = false; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  // 4.5: Line Integrals & Conservative Potentials
  function mountLineIntegralsPotentials(ctx) {
    const svg = ctx.svg("Line integral path A to M to B comparing conservative and swirling fields", "0 0 640 400");
    ctx.stage.append(svg);

    let fieldKind = "cons"; // "cons" (nabla (0.4x^2 + 0.3y^2 + 0.5x)) or "curl" (-0.7y, 0.7x)
    const A = [-1.6, -1.1];
    const B = [1.5, 1.2];
    let M = [-0.2, 1.3];

    const ox = 186, cy = 200, sc = 52;
    const px = (v) => ox + v * sc;
    const py = (v) => cy - v * sc;

    const phi = (x, y) => 0.4 * x * x + 0.3 * y * y + 0.5 * x;
    const evalF = (x, y) => (fieldKind === "cons" ? [0.8 * x + 0.5, 0.6 * y] : [-0.7 * y, 0.7 * x]);

    function segIntegral(p0, p1) {
      const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
      return gl4((t) => {
        const [fx, fy] = evalF(p0[0] + t * dx, p0[1] + t * dy);
        return fx * dx + fy * dy;
      }, 0, 1);
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const midHandle = ctx.handle(handleLayer, px(M[0]), py(M[1]), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "M", pulse: true,
      attrs: { "aria-label": "Bend path midpoint M" },
      onDrag: {
        onMove: (mx, my) => {
          M = [clamp((mx - ox) / sc, -2.2, 2.2), clamp((cy - my) / sc, -2.2, 2.2)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      for (let ix = -2; ix <= 2; ix += 0.8) {
        for (let iy = -2; iy <= 2; iy += 0.8) {
          const [vx, vy] = evalF(ix, iy);
          const mag = Math.hypot(vx, vy);
          if (mag < 0.04) continue;
          const len = Math.min(0.55, mag * 0.3);
          drawArrow(ctx, drawLayer, px(ix), py(iy), px(ix + (vx / mag) * len), py(iy + (vy / mag) * len), "var(--mv-svg-blue)", { width: 1.9, headSize: 6.5, opacity: 0.62 });
        }
      }

      // Direct line A->B (dashed) and bent path A->M->B (coral)
      drawArrow(ctx, drawLayer, px(A[0]), py(A[1]), px(B[0]), py(B[1]), "var(--mv-svg-green)", { width: 3, dash: "6 4" });
      drawArrow(ctx, drawLayer, px(A[0]), py(A[1]), px(M[0]), py(M[1]), "var(--mv-svg-coral)", { width: 4 });
      drawArrow(ctx, drawLayer, px(M[0]), py(M[1]), px(B[0]), py(B[1]), "var(--mv-svg-coral)", { width: 4 });
      ctx.shape(drawLayer, "circle", { cx: px(A[0]), cy: py(A[1]), r: 6, fill: "var(--mv-svg-blue)" });
      ctx.shape(drawLayer, "circle", { cx: px(B[0]), cy: py(B[1]), r: 6, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, px(A[0]) - 14, py(A[1]) + 16, "A", "var(--mv-svg-blue)", "middle", 12);
      placeLabel(ctx, drawLayer, px(B[0]) + 14, py(B[1]) - 12, "B", "var(--mv-svg-green)", "middle", 12);

      const workDirect = segIntegral(A, B);
      const workBent = segIntegral(A, M) + segIntegral(M, B);
      const diffPot = phi(B[0], B[1]) - phi(A[0], A[1]);

      drawSidePanel(ctx, drawLayer, 368, 42, 248, 316, "Work ∫ F · dr Comparison");
      const maxW = Math.max(4, Math.abs(workDirect), Math.abs(workBent));
      const h1 = clamp((Math.abs(workDirect) / maxW) * 140, 10, 140);
      const h2 = clamp((Math.abs(workBent) / maxW) * 140, 10, 140);
      const baseB = 272;
      ctx.shape(drawLayer, "rect", { x: 422, y: baseB - h1, width: 48, height: h1, rx: 8, fill: "var(--mv-svg-green)" });
      ctx.shape(drawLayer, "rect", { x: 512, y: baseB - h2, width: 48, height: h2, rx: 8, fill: "var(--mv-svg-coral)" });
      placeLabel(ctx, drawLayer, 446, baseB + 18, "Direct", "var(--mv-svg-green)", "middle", 11);
      placeLabel(ctx, drawLayer, 536, baseB + 18, "Via M", "var(--mv-svg-coral)", "middle", 11);
      placeLabel(ctx, drawLayer, 446, baseB - h1 - 8, fmt(workDirect, 2), "var(--mv-svg-green)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 536, baseB - h2 - 8, fmt(workBent, 2), "var(--mv-svg-coral)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 492, 326, fieldKind === "cons" ? `Path-Independent! φ(B)−φ(A) = ${fmt(diffPot, 2)}` : `Path-Dependent! Curl = +1.4`, fieldKind === "cons" ? "var(--mv-svg-green)" : "var(--mv-svg-amber)", "middle", 11.5);

      moveHandle(midHandle, px(M[0]), py(M[1]));
      ctx.status(fieldKind === "cons" ? `Conservative F = ∇φ: both paths give ${fmt(workBent, 2)}!` : `Swirling F: Direct = ${fmt(workDirect, 2)} vs Bent = ${fmt(workBent, 2)}`, fieldKind === "cons" ? "good" : "");
      addReadout(ctx, [
        ["Direct ∫ F·dr", fmt(workDirect, 3), "var(--mv-svg-green)"],
        ["Bent A→M→B", fmt(workBent, 3), "var(--mv-svg-coral)"],
        ["Difference", fmt(Math.abs(workBent - workDirect), 3)],
      ]);
    }

    const chips = ctx.chipGroup([["cons", "⛰️ Conservative ∇φ"], ["curl", "🌀 Swirling (curl ≠ 0)"]], fieldKind, (v) => { fieldKind = v; render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("↗️ Bend Upper", () => { M = [-0.5, 1.7]; ctx.sfx.pop(); render(); }, { className: "mv-btn-sky" }),
      ctx.btn("↘️ Bend Lower", () => { M = [0.6, -1.6]; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-amber" }),
    ]);

    render();
  }

  // 4.6 (Preserved): Green's Theorem Circulation
  function mountGreensStokesLoop(ctx) {
    const svg = ctx.svg("Boundary loop C across curl field comparing line circulation and area curl integral", "0 0 640 400");
    ctx.stage.append(svg);

    let fieldMode = "uniform", cxLoop = 0.3, cyLoop = 0.2, hw = 1.1, hh = 0.9;
    const ox = 186, cy = 200, sc = 56;
    const toPx = (v) => ox + v * sc;
    const toPy = (v) => cy - v * sc;

    const evalPQ = (x, y) => (fieldMode === "uniform" ? [-y, x] : [-0.3 * y * y * y, 0.8 * x + 0.25 * x * x]);
    const evalCurl = (x, y) => (fieldMode === "uniform" ? 2.0 : 0.8 + 0.5 * x + 0.9 * y * y);

    const GL_NODES = [-0.8611363116, -0.3399810436, 0.3399810436, 0.8611363116];
    const GL_WTS = [0.3478548451, 0.6521451549, 0.6521451549, 0.3478548451];

    function integrateBoundary(x1, x2, y1, y2) {
      let circ = 0;
      const hx = (x2 - x1) / 2, mx = (x1 + x2) / 2, hy = (y2 - y1) / 2, my = (y1 + y2) / 2;
      for (let i = 0; i < 4; i++) {
        const xv = mx + hx * GL_NODES[i], yv = my + hy * GL_NODES[i];
        circ += evalPQ(xv, y1)[0] * hx * GL_WTS[i] - evalPQ(xv, y2)[0] * hx * GL_WTS[i];
        circ += evalPQ(x2, yv)[1] * hy * GL_WTS[i] - evalPQ(x1, yv)[1] * hy * GL_WTS[i];
      }
      return circ;
    }

    function integrateArea(x1, x2, y1, y2) {
      let sum = 0;
      const hx = (x2 - x1) / 2, mx = (x1 + x2) / 2, hy = (y2 - y1) / 2, my = (y1 + y2) / 2;
      for (let i = 0; i < 4; i++) {
        const xv = mx + hx * GL_NODES[i];
        for (let j = 0; j < 4; j++) sum += evalCurl(xv, my + hy * GL_NODES[j]) * GL_WTS[i] * GL_WTS[j] * hx * hy;
      }
      return sum;
    }

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const centerHandle = ctx.handle(handleLayer, toPx(cxLoop), toPy(cyLoop), {
      color: "var(--mv-svg-blue)", r: 13, hitR: 26, label: "C", pulse: true,
      attrs: { "aria-label": "Move boundary loop center" },
      onDrag: {
        onMove: (mx, my) => {
          cxLoop = clamp((mx - ox) / sc, -2.0 + hw, 2.0 - hw);
          cyLoop = clamp((cy - my) / sc, -2.0 + hh, 2.0 - hh);
          render();
        },
      },
    });
    const cornerHandle = ctx.handle(handleLayer, toPx(cxLoop + hw), toPy(cyLoop + hh), {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "⤢",
      attrs: { "aria-label": "Resize boundary loop corner" },
      onDrag: {
        onMove: (mx, my) => {
          hw = clamp((mx - ox) / sc - cxLoop, 0.35, 1.8);
          hh = clamp((cy - my) / sc - cyLoop, 0.35, 1.8);
          cxLoop = clamp(cxLoop, -2.2 + hw, 2.2 - hw);
          cyLoop = clamp(cyLoop, -2.2 + hh, 2.2 - hh);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });

      for (let ix = -2; ix <= 2; ix += 0.8) {
        for (let iy = -2; iy <= 2; iy += 0.8) {
          const [vx, vy] = evalPQ(ix, iy);
          const mag = Math.hypot(vx, vy);
          if (mag < 0.04) continue;
          const len = Math.min(0.55, mag * 0.3);
          drawArrow(ctx, drawLayer, toPx(ix), toPy(iy), toPx(ix + (vx / mag) * len), toPy(iy + (vy / mag) * len), "var(--mv-svg-blue)", { width: 1.8, headSize: 6.5, opacity: 0.55 });
        }
      }

      const x1 = cxLoop - hw, x2 = cxLoop + hw, y1 = cyLoop - hh, y2 = cyLoop + hh;
      ctx.shape(drawLayer, "rect", { x: toPx(x1), y: toPy(y2), width: (x2 - x1) * sc, height: (y2 - y1) * sc, rx: 4, fill: "var(--mv-svg-green-fill)", stroke: "var(--mv-svg-green)", "stroke-width": 2.8 });

      drawArrow(ctx, drawLayer, toPx(x1 + 0.1), toPy(y1), toPx(x2 - 0.1), toPy(y1), "var(--mv-svg-coral)", { width: 3, headSize: 9 });
      drawArrow(ctx, drawLayer, toPx(x2), toPy(y1 + 0.1), toPx(x2), toPy(y2 - 0.1), "var(--mv-svg-coral)", { width: 3, headSize: 9 });
      drawArrow(ctx, drawLayer, toPx(x2 - 0.1), toPy(y2), toPx(x1 + 0.1), toPy(y2), "var(--mv-svg-coral)", { width: 3, headSize: 9 });
      drawArrow(ctx, drawLayer, toPx(x1), toPy(y2 - 0.1), toPx(x1), toPy(y1 + 0.1), "var(--mv-svg-coral)", { width: 3, headSize: 9 });

      const circ = integrateBoundary(x1, x2, y1, y2), areaInt = integrateArea(x1, x2, y1, y2), area = (x2 - x1) * (y2 - y1);
      drawSidePanel(ctx, drawLayer, 376, 42, 240, 316, "Green's Theorem Balance");
      const maxBar = Math.max(12, Math.abs(circ), Math.abs(areaInt));
      const h1 = clamp((Math.abs(circ) / maxBar) * 160, 12, 160), h2 = clamp((Math.abs(areaInt) / maxBar) * 160, 12, 160);
      const baseBarY = 280;
      ctx.shape(drawLayer, "rect", { x: 422, y: baseBarY - h1, width: 54, height: h1, rx: 8, fill: "var(--mv-svg-coral)" });
      ctx.shape(drawLayer, "rect", { x: 514, y: baseBarY - h2, width: 54, height: h2, rx: 8, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 449, baseBarY + 20, "∮ F·dr", "var(--mv-svg-coral)", "middle", 12);
      placeLabel(ctx, drawLayer, 541, baseBarY + 20, "∬ curl dA", "var(--mv-svg-green)", "middle", 12);
      placeLabel(ctx, drawLayer, 449, baseBarY - h1 - 8, fmt(circ, 2), "var(--mv-svg-coral)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 541, baseBarY - h2 - 8, fmt(areaInt, 2), "var(--mv-svg-green)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 496, 332, `Exact match! Area = ${fmt(area, 2)}`, "var(--mv-svg-ink)", "middle", 12);

      moveHandle(centerHandle, toPx(cxLoop), toPy(cyLoop));
      moveHandle(cornerHandle, toPx(x2), toPy(y2));

      ctx.status(`∮ F·dr = ${fmt(circ, 2)} = ∬ curl dA (${fmt(areaInt, 2)})`, "good");
      addReadout(ctx, [
        ["Center (x, y)", `(${fmt(cxLoop, 2)}, ${fmt(cyLoop, 2)})`],
        ["Loop Area", fmt(area, 2)],
        ["Boundary ∮ F·dr", fmt(circ, 3), "var(--mv-svg-coral)"],
        ["Interior ∬ curl", fmt(areaInt, 3), "var(--mv-svg-green)"],
      ]);
    }

    const fieldChips = ctx.chipGroup([["uniform", "🌀 (−y, x)"], ["nonuniform", "🌊 (−0.3y³, 0.8x+0.25x²)"]], fieldMode, (v) => { fieldMode = v; render(); });
    ctx.controls.append(fieldChips);
    ctrlRow(ctx, [ctx.btn("↺ Reset Loop", () => { cxLoop = 0.3; cyLoop = 0.2; hw = 1.1; hh = 0.9; ctx.sfx.pop(); render(); }, { className: "mv-btn-mint" })]);

    render();
  }

  // 4.7: Surface Flux ∬ F·dS
  function mountSurfaceFluxIntegrals(ctx) {
    const svg = ctx.svg("Tilted surface patch inside wind stream measuring normal flux F dot n", "0 0 640 400");
    ctx.stage.append(svg);

    let tiltDeg = 25;
    let windSpeed = 2.4;
    const areaS = 2.5;

    const ox = 200, cy = 200;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const nHandle = ctx.handle(handleLayer, ox + 95 * Math.cos((tiltDeg * Math.PI) / 180), cy - 95 * Math.sin((tiltDeg * Math.PI) / 180), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "n̂", pulse: true,
      attrs: { "aria-label": "Rotate surface patch normal n" },
      onDrag: {
        onMove: (mx, my) => {
          const ang = Math.atan2(cy - my, mx - ox);
          tiltDeg = Math.round(clamp((ang * 180) / Math.PI, -88, 88));
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 18, 22, 356, 356, "Wind Stream F = (v, 0) & Tilted Net");

      const rad = (tiltDeg * Math.PI) / 180;
      const nx = Math.cos(rad), ny = Math.sin(rad);
      const tx = -ny, ty = nx;

      // Parallel wind arrows
      for (const wy of [-110, -55, 0, 55, 110]) {
        drawArrow(ctx, drawLayer, 44, cy + wy, 344, cy + wy, "var(--mv-svg-blue)", { width: 2.2, headSize: 8, opacity: 0.45 });
      }

      // Tilted surface segment (and 3D depth ribbon)
      const halfL = 88;
      const x1 = ox - tx * halfL, y1 = cy + ty * halfL;
      const x2 = ox + tx * halfL, y2 = cy - ty * halfL;
      const dx3 = 26, dy3 = -18;
      ctx.shape(drawLayer, "polygon", {
        points: `${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)} ${(x2 + dx3).toFixed(1)},${(y2 + dy3).toFixed(1)} ${(x1 + dx3).toFixed(1)},${(y1 + dy3).toFixed(1)}`,
        fill: "var(--mv-svg-green-fill)", stroke: "var(--mv-svg-green)", "stroke-width": 2.6,
      });

      // Normal vector n̂
      drawArrow(ctx, drawLayer, ox, cy, ox + nx * 95, cy - ny * 95, "var(--mv-svg-coral)", { width: 4.5 });

      const flux = windSpeed * nx * areaS;
      const maxFlux = windSpeed * areaS;

      drawSidePanel(ctx, drawLayer, 390, 22, 232, 356, "Surface Flux Φ = ∬ F·n̂ dS");
      const barH = clamp((Math.abs(flux) / maxFlux) * 180, 4, 180);
      ctx.shape(drawLayer, "rect", { x: 472, y: 278 - 180, width: 68, height: 180, rx: 12, fill: "var(--mv-svg-grid)" });
      ctx.shape(drawLayer, "rect", { x: 472, y: 278 - barH, width: 68, height: barH, rx: 12, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 506, 278 - barH - 10, `Φ = ${fmt(flux, 2)}`, "var(--mv-svg-green)", "middle", 13);
      placeLabel(ctx, drawLayer, 506, 316, `cos θ = ${fmt(nx, 2)} (θ = ${tiltDeg}°)`, "var(--mv-svg-ink)", "middle", 12);
      placeLabel(ctx, drawLayer, 506, 344, Math.abs(nx) < 0.08 ? "Edge-on! Zero flux" : "Catching wind through net", "var(--mv-svg-muted)", "middle", 11.5);

      moveHandle(nHandle, ox + nx * 95, cy - ny * 95);

      ctx.status(`Tilt θ = ${tiltDeg}° · Flux Φ = ${fmt(flux, 2)} (max ${fmt(maxFlux, 2)})`, Math.abs(nx) > 0.96 ? "good" : "");
      addReadout(ctx, [
        ["Normal Angle θ", `${tiltDeg}°`],
        ["F · n̂", fmt(windSpeed * nx, 2), "var(--mv-svg-blue)"],
        ["Flux Φ", fmt(flux, 2), "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["1.6", "🍃 Light Wind"], ["2.4", "💨 Brisk"], ["3.2", "🌪️ Gale"]], "2.4", (v) => { windSpeed = Number(v); render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("🎯 Max Catch (0°)", () => { tiltDeg = 0; ctx.sfx.win(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("➖ Edge-On (88°)", () => { tiltDeg = 88; ctx.sfx.pop(); render(); }, { className: "mv-btn-amber" }),
    ]);

    render();
  }

  // 4.8 (Preserved): Divergence & Curl Paddlewheel (Gauss Divergence Theorem)
  function mountDivergenceCurlFields(ctx) {
    const svg = ctx.svg("2D vector field with draggable paddlewheel and flux ring probe", "0 0 640 400");
    ctx.stage.append(svg);

    let fieldId = "vortex", pxW = 0.8, pyW = 0.6, spinAngle = 0, animId = null;
    const ox = 196, cy = 200, sc = 56;
    const toPx = (v) => ox + v * sc;
    const toPy = (v) => cy - v * sc;

    function evalField(x, y) {
      if (fieldId === "source") return [0.7 * x, 0.7 * y];
      if (fieldId === "vortex") return [-0.7 * y, 0.7 * x];
      if (fieldId === "shear") return [0.8 * y, 0];
      if (fieldId === "saddle") return [0.7 * x, -0.7 * y];
      return [0.45 * x - 0.65 * y, 0.65 * x + 0.45 * y];
    }

    function divCurl() {
      if (fieldId === "source") return [1.4, 0];
      if (fieldId === "vortex") return [0, 1.4];
      if (fieldId === "shear") return [0, -0.8];
      if (fieldId === "saddle") return [0, 0];
      return [0.9, 1.3];
    }

    const fieldLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const probeLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    let paddleEl = null;

    const probeHandle = ctx.handle(handleLayer, toPx(pxW), toPy(pyW), {
      color: "var(--mv-svg-coral)", r: 14, hitR: 26, label: "🌀", pulse: true,
      attrs: { "aria-label": "Drag divergence and curl probe" },
      onDrag: {
        onMove: (mx, my) => {
          pxW = clamp((mx - ox) / sc, -2.2, 2.2);
          pyW = clamp((cy - my) / sc, -2.2, 2.2);
          renderProbe();
        },
      },
    });

    function drawField() {
      fieldLayer.replaceChildren();
      drawGrid(ctx, fieldLayer, { ox, oy: cy, sx: sc, sy: sc, xMin: -2, xMax: 2, yMin: -2, yMax: 2 });
      for (let ix = -2; ix <= 2; ix += 0.8) {
        for (let iy = -2; iy <= 2; iy += 0.8) {
          const [vx, vy] = evalField(ix, iy);
          const mag = Math.hypot(vx, vy);
          if (mag < 0.03) continue;
          const len = Math.min(0.62, mag * 0.45);
          drawArrow(ctx, fieldLayer, toPx(ix), toPy(iy), toPx(ix + (vx / mag) * len), toPy(iy + (vy / mag) * len), "var(--mv-svg-blue)", { width: 2.1, headSize: 7, opacity: 0.72 });
        }
      }
      drawSidePanel(ctx, fieldLayer, 392, 42, 224, 316, "Local Probe Meters");
    }

    function updatePaddleTransform() {
      if (!paddleEl) return;
      const deg = (-spinAngle * 180) / Math.PI;
      paddleEl.setAttribute("transform", `translate(${toPx(pxW).toFixed(1)},${toPy(pyW).toFixed(1)}) rotate(${deg.toFixed(1)})`);
    }

    function renderProbe() {
      probeLayer.replaceChildren();
      const [div, curl] = divCurl();
      const [fx, fy] = evalField(pxW, pyW);
      const cxP = toPx(pxW), cyP = toPy(pyW);

      ctx.shape(probeLayer, "circle", {
        cx: cxP, cy: cyP, r: 32,
        fill: div > 0.1 ? "var(--mv-svg-green-fill)" : "var(--mv-svg-blue-fill)",
        stroke: div !== 0 ? "var(--mv-svg-green)" : "var(--mv-svg-muted)",
        "stroke-width": 2, "stroke-dasharray": "4 3",
      });

      if (Math.abs(div) > 0.05) {
        const dir = div > 0 ? 1 : -1;
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2 + Math.PI / 4;
          const r1 = dir > 0 ? 22 : 42, r2 = dir > 0 ? 44 : 20;
          drawArrow(ctx, probeLayer, cxP + r1 * Math.cos(a), cyP - r1 * Math.sin(a), cxP + r2 * Math.cos(a), cyP - r2 * Math.sin(a), "var(--mv-svg-green)", { width: 2.5, headSize: 7 });
        }
      }

      paddleEl = ctx.shape(probeLayer, "g", { class: "mv-paddlewheel" });
      for (let b = 0; b < 4; b++) {
        const a = (b * Math.PI) / 2;
        ctx.shape(paddleEl, "line", { x1: 0, y1: 0, x2: 21 * Math.cos(a), y2: -21 * Math.sin(a), stroke: "var(--mv-svg-amber-stroke)", "stroke-width": 3, "stroke-linecap": "round" });
      }
      updatePaddleTransform();

      const midX = 504;
      const divW = clamp((div / 2) * 86, -86, 86);
      ctx.shape(probeLayer, "rect", { x: midX - 86, y: 124, width: 172, height: 14, rx: 7, fill: "var(--mv-svg-grid)" });
      ctx.shape(probeLayer, "rect", { x: divW >= 0 ? midX : midX + divW, y: 124, width: Math.abs(divW), height: 14, rx: 7, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, probeLayer, midX, 112, `Divergence ∇·F = ${fmt(div, 2)}`, "var(--mv-svg-green)", "middle", 12.5);

      const curlW = clamp((curl / 2) * 86, -86, 86);
      ctx.shape(probeLayer, "rect", { x: midX - 86, y: 214, width: 172, height: 14, rx: 7, fill: "var(--mv-svg-grid)" });
      ctx.shape(probeLayer, "rect", { x: curlW >= 0 ? midX : midX + curlW, y: 214, width: Math.abs(curlW), height: 14, rx: 7, fill: "var(--mv-svg-amber-stroke)" });
      placeLabel(ctx, probeLayer, midX, 202, `Curl (∇×F)_z = ${fmt(curl, 2)}`, "var(--mv-svg-amber)", "middle", 12.5);
      placeLabel(ctx, probeLayer, midX, 286, curl === 0 ? "Paddlewheel: Still" : curl > 0 ? "Spin: Counter-Clockwise" : "Spin: Clockwise", "var(--mv-svg-ink)", "middle", 12);
      placeLabel(ctx, probeLayer, midX, 326, `F = (${fmt(fx, 2)}, ${fmt(fy, 2)})`, "var(--mv-svg-muted)", "middle", 11.5);

      moveHandle(probeHandle, cxP, cyP);

      ctx.status(`∇·F = ${fmt(div, 2)} · Curl = ${fmt(curl, 2)}`);
      addReadout(ctx, [
        ["Probe (x, y)", `(${fmt(pxW, 2)}, ${fmt(pyW, 2)})`],
        ["Vector F", `(${fmt(fx, 2)}, ${fmt(fy, 2)})`, "var(--mv-svg-blue)"],
        ["Div ∇·F", fmt(div, 2), "var(--mv-svg-green)"],
        ["Curl (∇×F)z", fmt(curl, 2), "var(--mv-svg-amber)"],
      ]);
    }

    function loop() {
      const [, curl] = divCurl();
      if (Math.abs(curl) < 1e-4) { animId = null; return; }
      spinAngle += curl * 0.045;
      updatePaddleTransform();
      animId = requestAnimationFrame(loop);
    }

    function ensureLoop() {
      const [, curl] = divCurl();
      if (Math.abs(curl) < 1e-4) { if (animId) { cancelAnimationFrame(animId); animId = null; } return; }
      if (!animId) animId = requestAnimationFrame(loop);
    }

    ctx.onCleanup(() => { if (animId) cancelAnimationFrame(animId); animId = null; });

    const fieldChips = ctx.chipGroup([["vortex", "🌀 Vortex"], ["source", "💥 Source"], ["shear", "🌬️ Shear"], ["saddle", "🐴 Saddle"], ["spiral", "🐚 Spiral"]], fieldId, (v) => {
      fieldId = v; drawField(); renderProbe(); ensureLoop();
    });
    ctx.controls.append(fieldChips);

    drawField();
    renderProbe();
    ensureLoop();
  }

  // 4.9: 3D Stokes' Curl-Boundary Theorem
  function mountStokesCurlBoundary(ctx) {
    const svg = ctx.svg("3D dome surface cap sharing a circular rim boundary for Stokes theorem", "0 0 640 400");
    ctx.stage.append(svg);

    let rimR = 1.6;
    let bulgeH = 1.4; // height of dome center above rim
    const swirl = 1.2;

    const ox = 195, oy = 258;
    const proj = (x, y, z) => isoProj(x, y, z, ox, oy, 50, 48);

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const apexHandle = ctx.handle(handleLayer, proj(0, 0, bulgeH)[0], proj(0, 0, bulgeH)[1], {
      color: "var(--mv-svg-coral)", r: 13, hitR: 26, label: "H", pulse: true,
      attrs: { "aria-label": "Drag 3D dome cap height H" },
      onDrag: {
        onMove: (_mx, my) => {
          bulgeH = Math.round(clamp((oy - my) / 48, 0.0, 2.4) * 10) / 10;
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawSidePanel(ctx, drawLayer, 18, 22, 354, 356, "3D Cap S Sharing Rim ∂S");

      // Draw latitude/longitude dome mesh
      for (const frac of [0.35, 0.7, 1.0]) {
        const pts = [];
        for (let k = 0; k <= 36; k++) {
          const a = (k / 36) * Math.PI * 2;
          const r = frac * rimR;
          const z = bulgeH * (1 - frac * frac);
          pts.push(proj(r * Math.cos(a), r * Math.sin(a), z));
        }
        ctx.shape(drawLayer, "polyline", {
          points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
          fill: frac === 1.0 ? "var(--mv-svg-green-fill)" : "none",
          stroke: frac === 1.0 ? "var(--mv-svg-coral)" : "var(--mv-svg-green)",
          "stroke-width": frac === 1.0 ? 3.5 : 1.6,
        });
      }

      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const pts = [];
        for (let j = 0; j <= 12; j++) {
          const f = j / 12;
          pts.push(proj(f * rimR * Math.cos(a), f * rimR * Math.sin(a), bulgeH * (1 - f * f)));
        }
        ctx.shape(drawLayer, "polyline", {
          points: pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" "),
          fill: "none", stroke: "var(--mv-svg-blue)", "stroke-opacity": "0.65", "stroke-width": 1.6,
        });
      }

      // Rim orientation arrow
      const pR0 = proj(rimR, 0, 0), pR1 = proj(rimR * Math.cos(0.45), rimR * Math.sin(0.45), 0);
      drawArrow(ctx, drawLayer, pR0[0], pR0[1], pR1[0], pR1[1], "var(--mv-svg-coral)", { width: 4, headSize: 10 });

      // F = (-swirl*y, swirl*x, 0) -> curl F = (0, 0, 2*swirl)
      // By Stokes: ∬_S (∇×F)·dS = (2*swirl) * π * rimR² = ∮_{∂S} F·dr regardless of bulgeH!
      const stokesVal = 2 * swirl * Math.PI * rimR * rimR;

      drawSidePanel(ctx, drawLayer, 388, 22, 234, 356, "Stokes Match: ∬ curl·dS = ∮ F·dr");
      const maxBar = 2 * swirl * Math.PI * 2.0 * 2.0;
      const barH = clamp((stokesVal / maxBar) * 170, 14, 170);
      const baseY = 278;
      ctx.shape(drawLayer, "rect", { x: 428, y: baseY - barH, width: 52, height: barH, rx: 8, fill: "var(--mv-svg-coral)" });
      ctx.shape(drawLayer, "rect", { x: 518, y: baseY - barH, width: 52, height: barH, rx: 8, fill: "var(--mv-svg-green)" });
      placeLabel(ctx, drawLayer, 454, baseY + 18, "∮ Rim", "var(--mv-svg-coral)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 544, baseY + 18, "∬ Cap", "var(--mv-svg-green)", "middle", 11.5);
      placeLabel(ctx, drawLayer, 454, baseY - barH - 8, fmt(stokesVal, 2), "var(--mv-svg-coral)", "middle", 12);
      placeLabel(ctx, drawLayer, 544, baseY - barH - 8, fmt(stokesVal, 2), "var(--mv-svg-green)", "middle", 12);
      placeLabel(ctx, drawLayer, 505, 326, `Cap bulge H = ${fmt(bulgeH, 1)} (invariant!)`, "var(--mv-svg-ink)", "middle", 12);
      placeLabel(ctx, drawLayer, 505, 352, `Only rim radius R = ${fmt(rimR, 1)} matters!`, "var(--mv-svg-muted)", "middle", 11);

      const apex = proj(0, 0, bulgeH);
      moveHandle(apexHandle, apex[0], apex[1]);

      ctx.status(`Stokes Invariant! Cap H = ${fmt(bulgeH, 1)} keeps ∬(∇×F)·dS = ${fmt(stokesVal, 2)}`, "good");
      addReadout(ctx, [
        ["Rim Radius R", fmt(rimR, 1)],
        ["Dome Bulge H", fmt(bulgeH, 1), "var(--mv-svg-coral)"],
        ["Rim ∮ F·dr", fmt(stokesVal, 2), "var(--mv-svg-coral)"],
        ["Cap ∬ (∇×F)·dS", fmt(stokesVal, 2), "var(--mv-svg-green)"],
      ]);
    }

    const chips = ctx.chipGroup([["1.1", "R = 1.1"], ["1.6", "R = 1.6"], ["2.0", "R = 2.0"]], "1.6", (v) => { rimR = Number(v); render(); });
    ctx.controls.append(chips);
    ctrlRow(ctx, [
      ctx.btn("🎩 Tall Cap (H=2.2)", () => { bulgeH = 2.2; ctx.sfx.whoosh(); render(); }, { className: "mv-btn-mint" }),
      ctx.btn("🥞 Flat Disk (H=0)", () => { bulgeH = 0; ctx.sfx.chime(); render(); }, { className: "mv-btn-sky" }),
    ]);

    render();
  }

  const chapters = [
    {
      id: "hessian-eigen-classifier",
      tier: "ug",
      icon: "🧬",
      title: "Hessian Eigen-Classifier",
      prompt: "Drag the eigenvalue dot across the four quadrants to morph the surface between bowls, peaks, and saddles!",
      speech: {
        en: "Drag the eigenvalues across the plane to flip contours between ellipses and hyperbolas!",
        fr: "Déplace les valeurs propres pour basculer entre ellipses et hyperboles !",
        zh: "拖动特征值点，看看等高线怎样在椭圆（极值）与双曲线（鞍点）之间切换！",
        yue: "拖動特徵值點，睇下等高線點樣喺橢圓（極值）同雙曲線（鞍點）之間切換！",
      },
      biggerIdea: {
        summary: "Two magic numbers—the eigenvalues λ₁ and λ₂—tell you how a surface curves along its two principal axes. Both positive makes a soup bowl, both negative makes a hilltop, and opposite signs twist into a saddle!",
        formula: "z = ½(λ₁ x² + λ₂ y²),   H = diag(λ₁, λ₂)\nD = det(H) = λ₁λ₂,   tr(H) = λ₁ + λ₂",
        note: "Second Derivative Test: D > 0 and tr(H) > 0 ⇒ local minimum; D > 0 and tr(H) < 0 ⇒ local maximum; D < 0 ⇒ saddle point; D = 0 ⇒ degenerate test inconclusive.",
      },
      mount: (ctx) => mountHessianEigenClassifier(wrapCtx(ctx)),
    },
    {
      id: "multivar-chain-rule-jacobian",
      tier: "ug",
      icon: "⛓️",
      title: "Chain Rule & Jacobian Matrix",
      prompt: "Drag the velocity arrow v in (r, θ)-space and watch the Jacobian matrix J push it forward into (x, y)-space!",
      speech: {
        en: "Drag the parameter velocity arrow and watch the Jacobian transform it to xy space!",
        fr: "Déplace la vitesse dans le plan des paramètres pour voir le jacobien la transformer !",
        zh: "拖动参数平面里的速度向量，看看雅可比矩阵怎样把它推进到xy平面！",
        yue: "拖動參數平面入面嘅速度向量，睇下雅可比矩陣點樣將佢推進到xy平面！",
      },
      biggerIdea: {
        summary: "When coordinates warp through polar or curved maps, tiny input speeds (r', θ') stretch and rotate via the Jacobian matrix J—and the chain rule multiplies gradients by those exact rates!",
        formula: "v_{xy} = J v_{rθ},   df/dt = ∇f · (J v_{rθ}),   det(J) = r",
        note: "The multivariable chain rule composes linear differentials: D(f ∘ g)(p) = Df(g(p)) · Dg(p).",
      },
      mount: (ctx) => mountMultivarChainRuleJacobian(wrapCtx(ctx)),
    },
    {
      id: "cylindrical-spherical-elements",
      tier: "ug",
      icon: "🌐",
      title: "Cylindrical & Spherical dV",
      prompt: "Drag the 3D block toward the pole or outer equator to see why spherical dV shrinks by ρ² sin φ!",
      speech: {
        en: "Move the 3D block near the north pole and equator to watch the spherical volume factor change!",
        fr: "Déplace le bloc 3D vers le pôle et l'équateur pour voir le facteur de volume changer !",
        zh: "把三维体积块移到北极附近和赤道附近，看看球坐标体积元ρ² sin φ为什么会变化！",
        yue: "將三維體積塊移到北極附近同赤道附近，睇下球坐標體積元ρ² sin φ點解會變！",
      },
      biggerIdea: {
        summary: "Latitude lines pinch together at the North Pole and flare wide at the Equator! So a spherical grid block scales by ρ² sin φ, shrinking smoothly to zero along the polar axis.",
        formula: "Cylindrical: dV = r dz dr dθ · Spherical: dV = ρ² sin φ dρ dφ dθ",
        note: "The Jacobian determinant of spherical coordinates vanishes at ρ = 0 and sin φ = 0 (z-axis poles).",
      },
      mount: (ctx) => mountCylindricalSphericalElements(wrapCtx(ctx)),
    },
    {
      id: "lagrange-multiplier-fence",
      tier: "ug",
      icon: "🚧",
      title: "Lagrange Multiplier Fence",
      prompt: "Walk along the purple fence trail until the gold and purple arrows line up in parallel!",
      speech: {
        en: "Slide along the constraint fence until the objective gradient and fence gradient point in parallel!",
        fr: "Glisse le long de la clôture jusqu'à ce que les gradients deviennent parallèles !",
        zh: "沿着紫色约束围栏移动，直到目标梯度和约束梯度平行共线！",
        yue: "沿住紫色約束圍欄移動，直到目標梯度同約束梯度平行共線！",
      },
      biggerIdea: {
        summary: "Suppose you must stay on a painted hiking fence, and you want the highest view possible. If the uphill arrow still pushes sideways along the fence, you can climb higher—so the peak happens only where the contour line kisses the fence tangentially!",
        formula: "∇f(x*, y*) = λ ∇g(x*, y*)  subject to  g(x*, y*) = c",
        note: "At a constrained extremum (assuming ∇g ≠ 0), the directional derivative of f tangent to the constraint curve vanishes, forcing ∇f ⊥ tangent, hence ∇f ∥ ∇g.",
      },
      mount: (ctx) => mountLagrangeMultiplierFence(wrapCtx(ctx)),
    },
    {
      id: "line-integrals-potentials",
      tier: "ug",
      icon: "🗺️",
      title: "Line Integrals & Potentials",
      prompt: "Bend waypoint M between A and B! See work stay locked to φ(B) − φ(A) in conservative fields, but shift when curl ≠ 0!",
      speech: {
        en: "Bend the path midpoint M to test path independence in conservative versus swirling fields!",
        fr: "Courbe le chemin par M pour tester l'indépendance du chemin !",
        zh: "拖动路径中间点M，检验保守场中的路径无关性与旋涡场中的路径依赖性！",
        yue: "拖動路徑中間點M，檢驗保守場入面嘅路徑無關性同旋渦場嘅路徑依賴性！",
      },
      biggerIdea: {
        summary: "Climbing a hill from camp A to peak B always adds the same elevation gain φ(B) − φ(A) no matter how winding your trail is. Only a swirling wind field makes detours cost extra work!",
        formula: "F = ∇φ ⇒ ∫_C F · dr = φ(B) − φ(A) (path-independent)",
        note: "Fundamental Theorem for Line Integrals holds on simply connected domains whenever ∂Q/∂x − ∂P/∂y = 0.",
      },
      mount: (ctx) => mountLineIntegralsPotentials(wrapCtx(ctx)),
    },
    {
      id: "greens-stokes-loop",
      tier: "ug",
      icon: "➰",
      title: "Green's Theorem Circulation",
      prompt: "Stretch and move the green fence loop! Notice how the boundary walk always equals all the tiny interior spins added up!",
      speech: {
        en: "Move and resize the loop to verify that boundary circulation equals the interior curl integral!",
        fr: "Déplace et redimensionne la boucle pour vérifier le théorème de Green !",
        zh: "拖动和缩放边界回路，验证边界环量永远等于内部旋度的二重积分！",
        yue: "拖動同縮放邊界迴路，驗證邊界環量永遠等於內部旋度嘅二重積分！",
      },
      biggerIdea: {
        summary: "If neighboring squares inside a town block spin tiny paddlewheels in the same direction, their inner edges cancel out! Only the outer sidewalk around the edge survives—so adding every interior spin equals walking once around the boundary.",
        formula: "∮_C (P dx + Q dy) = ∬_D (∂Q/∂x − ∂P/∂y) dA",
        note: "4-point Gauss-Legendre quadrature integrates polynomials up to degree 7 exactly, matching boundary line circulation and interior curl integral to full floating-point precision.",
      },
      mount: (ctx) => mountGreensStokesLoop(wrapCtx(ctx)),
    },
    {
      id: "surface-flux-integrals",
      tier: "ug",
      icon: "⛵",
      title: "Surface Flux ∬ F·dS",
      prompt: "Tilt the butterfly-net surface normal n̂ inside the wind stream to catch maximum flux or let wind slip edge-on!",
      speech: {
        en: "Rotate the surface normal to see how wind flux changes with the cosine of the tilt angle!",
        fr: "Incline la normale de la surface pour voir le flux varier avec le cosinus de l'angle !",
        zh: "旋转曲面法向量n̂，观察穿过曲面的风通量怎样随夹角余弦变化！",
        yue: "旋轉曲面法向量n̂，觀察穿過曲面嘅風通量點樣隨夾角餘弦變化！",
      },
      biggerIdea: {
        summary: "To catch wind in a butterfly net, hold the hoop face-on toward the breeze! Turn the net edge-on parallel to the wind and zero air passes through.",
        formula: "Φ = ∬_S F · n̂ dS = |F| Area cos θ",
        note: "Oriented surface flux measures the signed volume of fluid crossing surface S per unit time.",
      },
      mount: (ctx) => mountSurfaceFluxIntegrals(wrapCtx(ctx)),
    },
    {
      id: "divergence-curl-fields",
      tier: "ug",
      icon: "🌀",
      title: "Gauss Divergence & Paddlewheel",
      prompt: "Drop the tiny paddlewheel into different wind fields to measure outward burst (divergence) and spin (curl)!",
      speech: {
        en: "Move the paddlewheel across each vector field to measure divergence and curl!",
        fr: "Déplace la roue à aubes dans chaque champ pour mesurer divergence et rotationnel !",
        zh: "把小水车放进不同向量场里，测量散度（向外涌出）和旋度（旋转快慢）！",
        yue: "將小水車放進唔同向量場，測量散度（向外湧出）同旋度（旋轉快慢）！",
      },
      biggerIdea: {
        summary: "Imagine a tiny pinwheel floating in a stream. Divergence checks whether water is bubbling up out of a spring or draining down a sink; curl checks whether the current twists the pinwheel into a spin!",
        formula: "∇ · F = ∂P/∂x + ∂Q/∂y  (net outward flux density)\n(∇ × F)_z = ∂Q/∂x − ∂P/∂y  (2D vorticity / spin)",
        note: "By Gauss's Divergence Theorem, integrating ∇ · F over a volume equals total outward boundary flux ∯ F · dS.",
      },
      mount: (ctx) => mountDivergenceCurlFields(wrapCtx(ctx)),
    },
    {
      id: "stokes-curl-boundary",
      tier: "ug",
      icon: "🎩",
      title: "3D Stokes' Curl-Boundary",
      prompt: "Pull the 3D dome cap tall or squash it flat over the coral rim! Watch surface curl flux stay locked to rim circulation!",
      speech: {
        en: "Stretch the 3D dome cap up and down and see why total curl flux depends only on its rim boundary!",
        fr: "Étire le dôme 3D pour voir que le flux du rotationnel ne dépend que du bord !",
        zh: "上下拉伸三维穹顶曲面，看看为什么斯托克斯旋度通量只由边界圆环决定！",
        yue: "上下拉伸三維穹頂曲面，睇下點解斯托克斯旋度通量只由邊界圓環決定！",
      },
      biggerIdea: {
        summary: "Whether you stretch a soap bubble high like a wizard's hat or flatten it like a pancake on the same wire ring, Stokes' theorem guarantees the total spin passing through the film equals the circulation around the wire!",
        formula: "∬_S (∇ × F) · dS = ∮_{∂S} F · dr",
        note: "Any two oriented surfaces S₁, S₂ sharing the same oriented boundary curve ∂S yield identical curl flux.",
      },
      mount: (ctx) => mountStokesCurlBoundary(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("multivariable", "u4-vector-calculus", chapters);
  }
})();
