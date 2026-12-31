/* Unit 4 (Undergraduate): Tangent Planes, Jacobians & 1-Forms (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyDiffKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, callout } = K;

  // 4.1 (Preserved): Taylor Polynomial Builder
  function mountTaylorPolynomial(ctx) {
    const svg = ctx.svg("Interactive Taylor polynomial approximation builder", "0 0 640 400");
    ctx.stage.append(svg);

    let fnKey = "sin";
    let degree = 3;
    let probeX = 1.8;

    const plotLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => 320 + x * 66;
    const toPy = (y) => 220 - y * 48;

    function fact(k) {
      let res = 1;
      for (let i = 2; i <= k; i++) res *= i;
      return res;
    }
    function taylorCoeff(key, k) {
      if (key === "exp") return 1 / fact(k);
      if (key === "sin") return k % 2 === 0 ? 0 : (((k - 1) / 2) % 2 === 0 ? 1 : -1) / fact(k);
      return k % 2 === 1 ? 0 : ((k / 2) % 2 === 0 ? 1 : -1) / fact(k);
    }
    function evalTrue(key, x) {
      if (key === "exp") return Math.exp(x);
      return key === "sin" ? Math.sin(x) : Math.cos(x);
    }
    function evalTaylor(key, n, x) {
      let sum = 0;
      for (let k = 0; k <= n; k++) sum += taylorCoeff(key, k) * Math.pow(x, k);
      return sum;
    }

    const probeHandle = ctx.handle(handleLayer, toPx(probeX), toPy(evalTrue(fnKey, probeX)), {
      color: "#dc2626",
      r: 12,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag evaluation point x to inspect Taylor remainder" },
      onDrag: {
        onMove: (px) => {
          const next = clamp(Math.round(((px - 320) / 66) * 10) / 10, -3.5, 3.5);
          if (next !== probeX) {
            probeX = next;
            ctx.sfx.tone(280 + Math.abs(probeX) * 50, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      plotLayer.replaceChildren();
      ctx.shape(plotLayer, "rect", { x: 56, y: 44, width: 528, height: 306, rx: 12, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(plotLayer, "line", { x1: 56, y1: toPy(0), x2: 584, y2: toPy(0), stroke: "var(--d-axis)", "stroke-width": 1.6 });
      ctx.shape(plotLayer, "line", { x1: toPx(0), y1: 44, x2: toPx(0), y2: 350, stroke: "var(--d-axis)", "stroke-width": 1.6 });

      const truePts = [];
      const polyPts = [];
      for (let i = 0; i <= 110; i++) {
        const x = -3.8 + (i / 110) * 7.6;
        const yt = evalTrue(fnKey, x);
        const yp = evalTaylor(fnKey, degree, x);
        if (yt >= -2.7 && yt <= 3.6) truePts.push([toPx(x), toPy(yt)]);
        if (yp >= -2.7 && yp <= 3.6) polyPts.push([toPx(x), toPy(yp)]);
      }

      if (truePts.length > 1) ctx.shape(plotLayer, "path", { d: pathFromPoints(truePts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4.5 });
      if (polyPts.length > 1) ctx.shape(plotLayer, "path", { d: pathFromPoints(polyPts), fill: "none", stroke: "var(--d-amber)", "stroke-width": 3.5, "stroke-dasharray": "7 4" });

      const yTrue = evalTrue(fnKey, probeX);
      const yPoly = evalTaylor(fnKey, degree, probeX);
      const rem = Math.abs(yTrue - yPoly);

      const px = toPx(probeX);
      const pyT = clamp(toPy(yTrue), 46, 348);
      const pyP = clamp(toPy(yPoly), 46, 348);
      ctx.shape(plotLayer, "line", { x1: px, y1: pyT, x2: px, y2: pyP, stroke: "var(--d-red)", "stroke-width": 4.5 });
      ctx.shape(plotLayer, "circle", { cx: px, cy: pyP, r: 5.5, fill: "var(--d-amber)" });

      ctx.shape(plotLayer, "text", { x: 74, y: 68, "font-size": 14, "font-weight": 900, fill: "var(--d-mint-ink)" }, `True: ${fnKey === "exp" ? "eˣ" : fnKey + "(x)"}`);
      ctx.shape(plotLayer, "text", { x: 220, y: 68, "font-size": 14, "font-weight": 900, fill: "var(--d-amber-ink)" }, `Taylor P_${degree}(x)`);

      moveHandle(probeHandle, px, pyT);

      ctx.status(
        rem < 0.02
          ? `✨ Degree n=${degree} hugs ${fnKey} closely at x=${fmt(probeX, 1)} (gap ${fmt(rem, 4)})!`
          : `Tap "+ Term" to raise Taylor degree n (currently ${degree}) and shrink the red gap!`,
        rem < 0.02 ? "good" : "",
      );

      addReadout(ctx, [
        ["Degree n", `${degree} / 8`, "var(--d-amber-ink)"],
        ["Probe x", fmt(probeX, 1)],
        ["True f(x)", fmt(yTrue, 4), "var(--d-mint-ink)"],
        ["Taylor Pₙ(x)", fmt(yPoly, 4), "var(--d-amber-ink)"],
        ["Remainder |Rₙ|", fmt(rem, 4), rem < 0.02 ? "var(--d-mint-ink)" : "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("− Term", () => { degree = Math.max(0, degree - 1); ctx.sfx.pop(); render(); }, { className: "diff-btn-sky" }),
      ctx.btn("+ Term", () => { degree = Math.min(8, degree + 1); ctx.sfx.chime(); render(); }, { primary: true }),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "sin", label: "sin x" },
          { value: "cos", label: "cos x" },
          { value: "exp", label: "eˣ" },
        ],
        fnKey,
        (key) => { fnKey = key; render(); },
      ),
    ]);

    render();
  }

  // 4.2 (Preserved): Total Differential & Tangent Plane
  function mountTangentPlane(ctx) {
    const svg = ctx.svg("3D projected surface and tangent plane patch", "0 0 640 400");
    ctx.stage.append(svg);

    let surface = "bowl";
    let x0 = 1.0;
    let y0 = 0.8;

    const surfaceLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function f(x, y) {
      return surface === "bowl" ? 3.4 - 0.28 * (x * x + y * y) : 1.8 + 0.32 * (x * x - y * y);
    }
    function grad(x, y) {
      return surface === "bowl" ? [-0.56 * x, -0.56 * y] : [0.64 * x, -0.64 * y];
    }
    function iso(x, y, z) {
      return [320 + (x - y) * 44, 272 + (x + y) * 18 - z * 42];
    }

    const ptHandle = ctx.handle(handleLayer, 320, 180, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag base point (x0, y0) across the surface" },
      onDrag: {
        onMove: (px, py) => {
          const dxIso = (px - 320) / 44;
          const dyIso = (py - 188) / 18;
          const nx = clamp(Math.round(((dxIso + dyIso) * 0.5) * 10) / 10, -2.0, 2.0);
          const ny = clamp(Math.round(((dyIso - dxIso) * 0.5) * 10) / 10, -2.0, 2.0);
          if (nx !== x0 || ny !== y0) {
            x0 = nx;
            y0 = ny;
            ctx.sfx.tone(260 + Math.abs(x0 + y0) * 45, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      surfaceLayer.replaceChildren();
      const vals = [-2.4, -1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8, 2.4];
      for (const u of vals) {
        const p1 = vals.map((v) => iso(u, v, f(u, v)));
        const p2 = vals.map((v) => iso(v, u, f(v, u)));
        ctx.shape(surfaceLayer, "path", { d: pathFromPoints(p1), fill: "none", stroke: "var(--d-mint)", "stroke-width": 1.6, opacity: 0.5 });
        ctx.shape(surfaceLayer, "path", { d: pathFromPoints(p2), fill: "none", stroke: "var(--d-mint)", "stroke-width": 1.6, opacity: 0.5 });
      }

      const z0 = f(x0, y0);
      const [fx, fy] = grad(x0, y0);
      const r = 0.85;
      const corners = [[x0 - r, y0 - r], [x0 + r, y0 - r], [x0 + r, y0 + r], [x0 - r, y0 + r]].map(([cx, cy]) =>
        iso(cx, cy, z0 + fx * (cx - x0) + fy * (cy - y0)),
      );

      ctx.shape(surfaceLayer, "polygon", {
        points: corners.map((p) => p.join(",")).join(" "),
        fill: "var(--d-amber-soft)",
        "fill-opacity": 0.72,
        stroke: "var(--d-amber)",
        "stroke-width": 3,
      });

      const [px0, py0] = iso(x0, y0, z0);
      const [nxP, nyP] = iso(x0 - fx * 0.6, y0 - fy * 0.6, z0 + 0.9);
      ctx.shape(surfaceLayer, "line", { x1: px0, y1: py0, x2: nxP, y2: nyP, stroke: "var(--d-red)", "stroke-width": 3.5, "stroke-linecap": "round" });
      ctx.shape(surfaceLayer, "text", { x: 46, y: 54, "font-size": 14, "font-weight": 900, fill: "var(--d-mint-ink)" }, surface === "bowl" ? "z = 3.4 − 0.28(x² + y²)" : "z = 1.8 + 0.32(x² − y²)");

      moveHandle(ptHandle, px0, py0);
      const dz = fx * 0.2 + fy * -0.1;

      ctx.status(`Tangent plane hugs (${fmt(x0, 1)}, ${fmt(y0, 1)}): dz = ${fmt(fx, 2)} dx + ${fmt(fy, 2)} dy`);
      addReadout(ctx, [
        ["Point (x₀, y₀)", `(${fmt(x0, 1)}, ${fmt(y0, 1)})`, "var(--d-mint-ink)"],
        ["Partial ∂z/∂x", fmt(fx, 2), "var(--d-amber-ink)"],
        ["Partial ∂z/∂y", fmt(fy, 2), "var(--d-sky-ink)"],
        ["Step (0.2, −0.1) dz", fmt(dz, 3), "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "bowl", label: "Hill Bowl" },
          { value: "saddle", label: "Saddle" },
        ],
        surface,
        (v) => { surface = v; render(); },
      ),
      ctx.btn("Center (0,0)", () => { x0 = 0; y0 = 0; ctx.sfx.chime(); render(); }, { className: "diff-btn-mint" }),
    ]);

    render();
  }

  // 4.3: Directional Derivative Compass
  function mountDirectionalDerivative(ctx) {
    const svg = ctx.svg("Directional derivative Du f along a rotatable unit compass", "0 0 640 400");
    ctx.stage.append(svg);

    let px0 = 1.1;
    let py0 = 0.7;
    let angle = 0.55;

    const ox = 250;
    const oy = 200;
    const sc = 58;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const f = (x, y) => 4.0 - 0.35 * (x * x + 1.6 * y * y);
    const grad = (x, y) => [-0.7 * x, -1.12 * y];

    const hP = ctx.handle(handleLayer, ox + px0 * sc, oy - py0 * sc, {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "P",
      attrs: { "aria-label": "Drag base point P on contour map" },
      onDrag: {
        onMove: (px, py) => {
          px0 = clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.4, 2.4);
          py0 = clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.0, 2.0);
          ctx.sfx.tone(260 + Math.abs(px0) * 40, 0.05);
          render();
        },
      },
    });

    const hU = ctx.handle(handleLayer, ox + (px0 + Math.cos(angle)) * sc, oy - (py0 + Math.sin(angle)) * sc, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "u",
      pulse: true,
      attrs: { "aria-label": "Rotate unit direction vector u" },
      onDrag: {
        onMove: (px, py) => {
          angle = Math.atan2(oy - py0 * sc - py, px - (ox + px0 * sc));
          ctx.sfx.tone(300 + Math.cos(angle) * 60, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 40, y: 36, width: 420, height: 328, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      // Elliptical contours
      for (const c of [0.6, 1.1, 1.6, 2.1, 2.6]) {
        ctx.shape(layer, "ellipse", { cx: ox, cy: oy, rx: c * sc, ry: (c / Math.sqrt(1.6)) * sc, fill: "none", stroke: "var(--d-line)", "stroke-width": 1.4 });
      }

      const [gx, gy] = grad(px0, py0);
      const ux = Math.cos(angle);
      const uy = Math.sin(angle);
      const dirDeriv = gx * ux + gy * uy;
      const gMag = Math.hypot(gx, gy);

      const sx = ox + px0 * sc;
      const sy = oy - py0 * sc;
      // Gradient arrow
      ctx.shape(layer, "line", { x1: sx, y1: sy, x2: sx + gx * 42, y2: sy - gy * 42, stroke: "var(--d-violet)", "stroke-width": 4, "stroke-linecap": "round" });
      // Unit direction arrow u
      ctx.shape(layer, "line", { x1: sx, y1: sy, x2: sx + ux * sc, y2: sy - uy * sc, stroke: "var(--d-amber)", "stroke-width": 4, "stroke-linecap": "round" });

      // Right gauge bar showing Du f in [-|∇f|, +|∇f|]
      ctx.shape(layer, "rect", { x: 482, y: 36, width: 122, height: 328, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      callout(ctx, layer, 543, 62, "D_u f = ∇f·u", { fontSize: 12.5, color: "var(--d-ink)" });
      const midY = 212;
      ctx.shape(layer, "line", { x1: 500, y1: midY, x2: 586, y2: midY, stroke: "var(--d-axis)", "stroke-width": 2 });
      const barH = clamp((dirDeriv / Math.max(0.2, gMag)) * 110, -110, 110);
      ctx.shape(layer, "rect", {
        x: 522,
        y: barH >= 0 ? midY - barH : midY,
        width: 42,
        height: Math.max(4, Math.abs(barH)),
        rx: 6,
        fill: barH >= 0 ? "var(--d-mint-soft)" : "var(--d-red-soft)",
        stroke: barH >= 0 ? "var(--d-mint)" : "var(--d-red)",
        "stroke-width": 2,
      });
      callout(ctx, layer, 543, 344, fmt(dirDeriv, 2), { fontSize: 13, color: barH >= 0 ? "var(--d-mint-ink)" : "var(--d-red-ink)" });

      moveHandle(hP, sx, sy);
      moveHandle(hU, sx + ux * sc, sy - uy * sc);

      ctx.status(
        Math.abs(dirDeriv) < 0.08
          ? "⚖️ Along the contour! u ⟂ ∇f so height doesn't change (D_u f ≈ 0)."
          : `Directional slope D_u f = ${fmt(dirDeriv, 2)} (steepest ascent |∇f| = ${fmt(gMag, 2)}).`,
        Math.abs(dirDeriv) < 0.08 ? "good" : "",
      );
      addReadout(ctx, [
        ["Gradient ∇f", `(${fmt(gx, 2)}, ${fmt(gy, 2)})`, "var(--d-violet-ink)"],
        ["Unit Dir u", `(${fmt(ux, 2)}, ${fmt(uy, 2)})`, "var(--d-amber-ink)"],
        ["Slope D_u f", fmt(dirDeriv, 3), dirDeriv >= 0 ? "var(--d-mint-ink)" : "var(--d-red-ink)"],
        ["Max Slope |∇f|", fmt(gMag, 3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Aim Uphill (+∇f)", () => {
        const [gx, gy] = grad(px0, py0);
        if (Math.hypot(gx, gy) > 1e-4) angle = Math.atan2(gy, gx);
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("Aim Contour (0)", () => {
        const [gx, gy] = grad(px0, py0);
        if (Math.hypot(gx, gy) > 1e-4) angle = Math.atan2(gx, -gy);
        ctx.sfx.pop();
        render();
      }, { className: "diff-btn-sky" }),
    ]);

    render();
  }

  // 4.4 (Preserved): 2x2 Jacobian Grid Warper
  function mountJacobianWarper(ctx) {
    const svg = ctx.svg("2x2 Jacobian local linearization of polar warp", "0 0 640 400");
    ctx.stage.append(svg);

    let r = 1.8;
    let theta = 0.65;

    const leftOx = 112;
    const leftOy = 290;
    const leftSc = 54;
    const rightOx = 380;
    const rightOy = 304;
    const rightSc = 68;

    const mapLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const uvHandle = ctx.handle(handleLayer, leftOx + r * leftSc, leftOy - theta * 120, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "(r,θ)",
      pulse: true,
      attrs: { "aria-label": "Drag (r, theta) point in parameter box" },
      onDrag: {
        onMove: (px, py) => {
          const nr = clamp(Math.round(((px - leftOx) / leftSc) * 10) / 10, 0.5, 2.8);
          const nt = clamp(Math.round(((leftOy - py) / 120) * 20) / 20, 0.15, 1.4);
          if (nr !== r || nt !== theta) {
            r = nr;
            theta = nt;
            ctx.sfx.tone(240 + r * 80, 0.05);
            render();
          }
        },
      },
    });

    function render() {
      mapLayer.replaceChildren();
      ctx.shape(mapLayer, "rect", { x: 64, y: 58, width: 212, height: 276, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(mapLayer, "text", { x: 170, y: 82, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--d-sky-ink)" }, "Parameter Box (r, θ)");

      for (let rr = 0.5; rr <= 2.5; rr += 0.5) ctx.shape(mapLayer, "line", { x1: leftOx + rr * leftSc, y1: 112, x2: leftOx + rr * leftSc, y2: 292, stroke: "var(--d-line)", "stroke-width": 1.2 });
      for (let tt = 0; tt <= 1.5; tt += 0.3) ctx.shape(mapLayer, "line", { x1: 112, y1: leftOy - tt * 120, x2: 256, y2: leftOy - tt * 120, stroke: "var(--d-line)", "stroke-width": 1.2 });

      const dr = 0.4;
      const dt = 0.25;
      const lx = leftOx + r * leftSc;
      const ly = leftOy - theta * 120;
      ctx.shape(mapLayer, "rect", { x: lx, y: ly - dt * 120, width: dr * leftSc, height: dt * 120, fill: "var(--d-amber-soft)", stroke: "var(--d-amber)", "stroke-width": 2.5 });

      ctx.shape(mapLayer, "rect", { x: 320, y: 58, width: 272, height: 276, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(mapLayer, "text", { x: 456, y: 82, "text-anchor": "middle", "font-size": 13.5, "font-weight": 900, fill: "var(--d-mint-ink)" }, "Warped (x, y) = (r cos θ, r sin θ)");

      for (let rr = 0.5; rr <= 2.8; rr += 0.5) {
        const arcPts = [];
        for (let i = 0; i <= 30; i++) {
          const ang = (i / 30) * 1.55;
          arcPts.push([rightOx + rr * Math.cos(ang) * rightSc, rightOy - rr * Math.sin(ang) * rightSc]);
        }
        ctx.shape(mapLayer, "path", { d: pathFromPoints(arcPts), fill: "none", stroke: "var(--d-line)", "stroke-width": 1.2 });
      }
      for (let ang = 0; ang <= 1.55; ang += 0.3) ctx.shape(mapLayer, "line", { x1: rightOx, y1: rightOy, x2: rightOx + 2.8 * Math.cos(ang) * rightSc, y2: rightOy - 2.8 * Math.sin(ang) * rightSc, stroke: "var(--d-line)", "stroke-width": 1.2 });

      const x = r * Math.cos(theta);
      const y = r * Math.sin(theta);
      const j1 = [Math.cos(theta) * dr, Math.sin(theta) * dr];
      const j2 = [-r * Math.sin(theta) * dt, r * Math.cos(theta) * dt];
      const p0 = [rightOx + x * rightSc, rightOy - y * rightSc];
      const pA = [rightOx + (x + j1[0]) * rightSc, rightOy - (y + j1[1]) * rightSc];
      const pAB = [rightOx + (x + j1[0] + j2[0]) * rightSc, rightOy - (y + j1[1] + j2[1]) * rightSc];
      const pB = [rightOx + (x + j2[0]) * rightSc, rightOy - (y + j2[1]) * rightSc];

      ctx.shape(mapLayer, "polygon", { points: [p0, pA, pAB, pB].map((p) => p.join(",")).join(" "), fill: "var(--d-mint-soft)", "fill-opacity": 0.85, stroke: "var(--d-mint)", "stroke-width": 3 });
      moveHandle(uvHandle, lx, ly);

      const detJ = r;
      ctx.status(`det J = r = ${fmt(detJ, 2)}: small r shrinks area; large r stretches arc length!`);
      addReadout(ctx, [
        ["Params (r, θ)", `(${fmt(r, 1)}, ${fmt(theta, 2)} rad)`, "var(--d-amber-ink)"],
        ["Image (x, y)", `(${fmt(x, 2)}, ${fmt(y, 2)})`, "var(--d-mint-ink)"],
        ["Jacobian det J = r", fmt(detJ, 2), "var(--d-sky-ink)"],
        ["Local Area Scale", `${fmt(detJ * dr * dt, 3)} vs ${fmt(dr * dt, 3)}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Inner Core (r=0.7)", () => { r = 0.7; ctx.sfx.pop(); render(); }, { className: "diff-btn-sky" }),
      ctx.btn("Outer Rim (r=2.5)", () => { r = 2.5; ctx.sfx.chime(); render(); }, { className: "diff-btn-mint" }),
    ]);

    render();
  }

  // 4.5 (Preserved): Implicit Function & Level Curve Tangent
  function mountImplicitTangent(ctx) {
    const svg = ctx.svg("Implicit level curve tangent and orthogonal gradient", "0 0 640 400");
    ctx.stage.append(svg);

    let angle = 0.8;
    let levelC = 2.2;
    const ox = 320;
    const oy = 200;
    const sc = 56;

    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function pointAt(ang, c) {
      const denom = Math.sqrt(1 + 0.6 * Math.cos(ang) * Math.sin(ang));
      const rad = c / denom;
      return [rad * Math.cos(ang), rad * Math.sin(ang)];
    }

    const ptHandle = ctx.handle(handleLayer, ox, oy, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag point P around the implicit level curve" },
      onDrag: {
        onMove: (px, py) => {
          angle = Math.atan2(oy - py, px - ox);
          ctx.sfx.tone(280 + Math.sin(angle) * 60, 0.05);
          render();
        },
      },
    });

    function render() {
      curveLayer.replaceChildren();
      ctx.shape(curveLayer, "line", { x1: 80, y1: oy, x2: 560, y2: oy, stroke: "var(--d-line)", "stroke-width": 1.6 });
      ctx.shape(curveLayer, "line", { x1: ox, y1: 44, x2: ox, y2: 356, stroke: "var(--d-line)", "stroke-width": 1.6 });

      for (const c of [1.2, 1.7, 2.2, 2.7]) {
        const pts = [];
        for (let i = 0; i <= 90; i++) {
          const a = (i / 90) * Math.PI * 2;
          const [vx, vy] = pointAt(a, c);
          pts.push([ox + vx * sc, oy - vy * sc]);
        }
        const isActive = Math.abs(c - levelC) < 0.05;
        ctx.shape(curveLayer, "path", { d: pathFromPoints(pts) + " Z", fill: "none", stroke: isActive ? "var(--d-mint)" : "var(--d-line)", "stroke-width": isActive ? 4 : 1.5 });
      }

      const [x, y] = pointAt(angle, levelC);
      const Fx = 2 * x + 0.6 * y;
      const Fy = 0.6 * x + 2 * y;
      const gLen = Math.hypot(Fx, Fy) || 1;
      const tx = -Fy / gLen;
      const ty = Fx / gLen;
      const px = ox + x * sc;
      const py = oy - y * sc;

      ctx.shape(curveLayer, "line", { x1: px - tx * 92, y1: py + ty * 92, x2: px + tx * 92, y2: py - ty * 92, stroke: "var(--d-amber)", "stroke-width": 4, "stroke-linecap": "round" });
      const gx = px + (Fx / gLen) * 68;
      const gy = py - (Fy / gLen) * 68;
      ctx.shape(curveLayer, "line", { x1: px, y1: py, x2: gx, y2: gy, stroke: "var(--d-violet)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(curveLayer, "text", { x: gx + 10, y: gy - 6, "font-size": 13, "font-weight": 900, fill: "var(--d-violet-ink)" }, "∇F");
      moveHandle(ptHandle, px, py);

      const dydx = Math.abs(Fy) > 1e-4 ? -Fx / Fy : Infinity;
      ctx.status(
        Math.abs(Fy) < 0.25
          ? "⚠️ Vertical tangent! ∂F/∂y ≈ 0 so y cannot locally be written as y(x)."
          : `Implicit slope dy/dx = −Fx/Fy = ${fmt(dydx, 2)} (always ⟂ to ∇F!)`,
        Math.abs(Fy) < 0.25 ? "warn" : "",
      );

      addReadout(ctx, [
        ["Level Curve", `x² + 0.6xy + y² = ${fmt(levelC * levelC, 2)}`, "var(--d-mint-ink)"],
        ["Point (x, y)", `(${fmt(x, 2)}, ${fmt(y, 2)})`],
        ["Gradient (Fx, Fy)", `(${fmt(Fx, 2)}, ${fmt(Fy, 2)})`, "var(--d-violet-ink)"],
        ["Implicit dy/dx", Number.isFinite(dydx) ? fmt(dydx, 2) : "∞ (Vertical)", "var(--d-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "1.7", label: "Inner c²=2.9" },
          { value: "2.2", label: "Mid c²=4.8" },
          { value: "2.7", label: "Outer c²=7.3" },
        ],
        String(levelC),
        (v) => { levelC = Number(v); render(); },
      ),
    ]);

    render();
  }

  // 4.6: Differential 1-Forms ω = P dx + Q dy (Covector Stack)
  function mountDifferential1Forms(ctx) {
    const svg = ctx.svg("Differential 1-form covector stack pierced by vector v", "0 0 640 400");
    ctx.stage.append(svg);

    let P = 1.6;
    let Q = 1.0;
    let vx = 1.8;
    let vy = 1.1;

    const ox = 280;
    const oy = 216;
    const sc = 54;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hV = ctx.handle(handleLayer, ox + vx * sc, oy - vy * sc, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag tangent vector v through the covector stack" },
      onDrag: {
        onMove: (px, py) => {
          vx = clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 3.2);
          vy = clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.2, 2.6);
          ctx.sfx.tone(240 + Math.abs(P * vx + Q * vy) * 45, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 46, y: 36, width: 548, height: 328, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      // Draw parallel covector hyperplanes P*x + Q*y = k
      const norm2 = P * P + Q * Q || 1;
      const nx = P / Math.sqrt(norm2);
      const ny = Q / Math.sqrt(norm2);
      const tx = -ny;
      const ty = nx;

      for (let k = -6; k <= 6; k++) {
        // Point on P*x + Q*y = k: (k*P/norm2, k*Q/norm2)
        const bx = (k * P) / norm2;
        const by = (k * Q) / norm2;
        const p1x = ox + (bx - tx * 5) * sc;
        const p1y = oy - (by - ty * 5) * sc;
        const p2x = ox + (bx + tx * 5) * sc;
        const p2y = oy - (by + ty * 5) * sc;
        // Clip line roughly within stage box via SVG clip or short span
        const cx1 = clamp(p1x, 56, 584);
        const cy1 = clamp(p1y, 44, 356);
        const cx2 = clamp(p2x, 56, 584);
        const cy2 = clamp(p2y, 44, 356);
        ctx.shape(layer, "line", { x1: cx1, y1: cy1, x2: cx2, y2: cy2, stroke: k === 0 ? "var(--d-amber)" : "var(--d-line)", "stroke-width": k === 0 ? 2.8 : 1.4, opacity: k === 0 ? 0.9 : 0.7 });
      }

      // Draw tangent vector v
      const tipX = ox + vx * sc;
      const tipY = oy - vy * sc;
      ctx.shape(layer, "line", { x1: ox, y1: oy, x2: tipX, y2: tipY, stroke: "var(--d-sky)", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(layer, "circle", { cx: ox, cy: oy, r: 5, fill: "var(--d-ink)" });

      const pairing = P * vx + Q * vy;
      callout(ctx, layer, 178, 62, `ω = ${fmt(P, 1)} dx + ${fmt(Q, 1)} dy`, { fontSize: 13, color: "var(--d-amber-ink)" });
      callout(ctx, layer, 488, 62, `ω(v) = ${fmt(pairing, 2)} planes`, { fontSize: 13, color: "var(--d-sky-ink)" });

      moveHandle(hV, tipX, tipY);

      ctx.status(Math.abs(pairing) < 0.15 ? "🎯 Vector v slides right along the zero blade: ω(v) = 0 (kernel of ω)!" : `Vector v pierces ${fmt(pairing, 2)} covector blades of ω!`);
      addReadout(ctx, [
        ["1-Form ω", `${fmt(P, 1)} dx + ${fmt(Q, 1)} dy`, "var(--d-amber-ink)"],
        ["Vector v", `(${fmt(vx, 1)}, ${fmt(vy, 1)})`, "var(--d-sky-ink)"],
        ["Evaluation ω(v)", fmt(pairing, 2), "var(--d-mint-ink)"],
        ["Sign", pairing > 0.05 ? "+ (Along Blades)" : pairing < -0.05 ? "− (Against Blades)" : "0 (In Kernel)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "dx", label: "ω = 2 dx" },
          { value: "mix", label: "ω = 1.6dx + dy" },
          { value: "steep", label: "ω = dx − 2 dy" },
        ],
        "mix",
        (v) => {
          if (v === "dx") { P = 2.0; Q = 0.0; }
          else if (v === "mix") { P = 1.6; Q = 1.0; }
          else { P = 1.0; Q = -2.0; }
          ctx.sfx.pop();
          render();
        },
      ),
    ]);

    render();
  }

  // 4.7: Exact vs Inexact Work Forms
  function mountExactVsInexactForms(ctx) {
    const svg = ctx.svg("Closed loop line integral in exact versus vortex 1-form", "0 0 640 400");
    ctx.stage.append(svg);

    let formType = "exact"; // exact: x dx + y dy | vortex: -y dx + x dy
    let wx = 1.6;
    let wy = 1.4;

    const ox = 320;
    const oy = 200;
    const sc = 62;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hW = ctx.handle(handleLayer, ox + wx * sc, oy - wy * sc, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "C",
      pulse: true,
      attrs: { "aria-label": "Drag loop corner C" },
      onDrag: {
        onMove: (px, py) => {
          wx = clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 2.5);
          wy = clamp(Math.round(((oy - py) / sc) * 10) / 10, -2.0, 2.0);
          ctx.sfx.tone(240 + Math.hypot(wx, wy) * 50, 0.05);
          render();
        },
      },
    });

    function field(x, y) {
      return formType === "exact" ? [x, y] : [-y, x];
    }

    function lineIntegral(a, b) {
      let sum = 0;
      const steps = 40;
      for (let i = 0; i < steps; i++) {
        const t = (i + 0.5) / steps;
        const x = a[0] + (b[0] - a[0]) * t;
        const y = a[1] + (b[1] - a[1]) * t;
        const [P, Q] = field(x, y);
        sum += (P * (b[0] - a[0]) + Q * (b[1] - a[1])) / steps;
      }
      return sum;
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 46, y: 36, width: 548, height: 328, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      // Vector field grid
      for (let gx = -2.4; gx <= 2.41; gx += 0.8) {
        for (let gy = -1.6; gy <= 1.61; gy += 0.8) {
          const [fx, fy] = field(gx, gy);
          const mag = Math.hypot(fx, fy) || 1;
          const sx = ox + gx * sc;
          const sy = oy - gy * sc;
          const scale = clamp(mag * 9, 4, 24);
          ctx.shape(layer, "line", { x1: sx, y1: sy, x2: sx + (fx / mag) * scale, y2: sy - (fy / mag) * scale, stroke: "var(--d-line)", "stroke-width": 2, "stroke-linecap": "round" });
        }
      }

      const A = [-1.4, -0.6];
      const B = [1.4, -0.6];
      const C = [wx, wy];
      const pA = [ox + A[0] * sc, oy - A[1] * sc];
      const pB = [ox + B[0] * sc, oy - B[1] * sc];
      const pC = [ox + C[0] * sc, oy - C[1] * sc];

      const wAB = lineIntegral(A, B);
      const wBC = lineIntegral(B, C);
      const wCA = lineIntegral(C, A);
      const loopWork = wAB + wBC + wCA;

      ctx.shape(layer, "polygon", {
        points: [pA, pB, pC].map((p) => p.join(",")).join(" "),
        fill: formType === "exact" ? "var(--d-mint-soft)" : "var(--d-amber-soft)",
        "fill-opacity": 0.35,
        stroke: formType === "exact" ? "var(--d-mint)" : "var(--d-amber)",
        "stroke-width": 3.5,
      });

      callout(ctx, layer, 174, 62, formType === "exact" ? "ω = x dx + y dy = d(½r²)" : "ω = −y dx + x dy (Inexact!)", { fontSize: 12.5, color: formType === "exact" ? "var(--d-mint-ink)" : "var(--d-amber-ink)" });
      callout(ctx, layer, 488, 62, `Loop ∮ ω = ${fmt(loopWork, 2)}`, { fontSize: 13, color: Math.abs(loopWork) < 0.05 ? "var(--d-mint-ink)" : "var(--d-red-ink)" });

      moveHandle(hW, pC[0], pC[1]);

      ctx.status(
        formType === "exact"
          ? "✨ Exact 1-form! No matter where you drag corner C, total loop work ∮ ω = 0!"
          : `🌀 Inexact vortex form! Swirl inside the triangle gives net loop work ∮ ω = ${fmt(loopWork, 2)}!`,
        formType === "exact" ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Form ω", formType === "exact" ? "x dx + y dy (Exact)" : "−y dx + x dy (Inexact)"],
        ["Leg A→B + B→C", fmt(wAB + wBC, 2), "var(--d-sky-ink)"],
        ["Leg C→A", fmt(wCA, 2)],
        ["Closed Loop ∮ ω", fmt(loopWork, 3), Math.abs(loopWork) < 0.05 ? "var(--d-mint-ink)" : "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "exact", label: "Exact d(½r²)" },
          { value: "vortex", label: "Inexact Vortex" },
        ],
        formType,
        (v) => { formType = v; ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 4.8: Pullback f*ω & Cotangent Dual
  function mountPullbackCotangentLines(ctx) {
    const svg = ctx.svg("Pullback of a differential 1-form across a linear map", "0 0 640 400");
    ctx.stage.append(svg);

    let shear = 0.7;
    let vx = 1.4;
    let vy = 0.8;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const lOx = 166;
    const lOy = 224;
    const rOx = 468;
    const rOy = 224;
    const sc = 44;

    const hV = ctx.handle(handleLayer, lOx + vx * sc, lOy - vy * sc, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag input vector v in domain (u, v)" },
      onDrag: {
        onMove: (px, py) => {
          vx = clamp(Math.round(((px - lOx) / sc) * 10) / 10, -2.0, 2.2);
          vy = clamp(Math.round(((lOy - py) / sc) * 10) / 10, -1.8, 2.0);
          ctx.sfx.tone(250 + Math.abs(vx + vy) * 50, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      // Map f(u,v) = (u + shear*v, 0.8*v) => Df = [[1, shear], [0, 0.8]]
      // Target form ω = 1.2 dx + 1.0 dy
      const omegaX = 1.2;
      const omegaY = 1.0;

      // Pushforward Df(v)
      const pxOut = vx + shear * vy;
      const pyOut = 0.8 * vy;
      const targetPairing = omegaX * pxOut + omegaY * pyOut;

      // Pullback f*ω = J^T ω = [1*1.2 + 0*1.0, shear*1.2 + 0.8*1.0]
      const pbU = omegaX;
      const pbV = shear * omegaX + 0.8 * omegaY;
      const pullbackPairing = pbU * vx + pbV * vy;

      ctx.shape(layer, "rect", { x: 42, y: 40, width: 248, height: 316, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(layer, "rect", { x: 344, y: 40, width: 254, height: 316, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      // Draw pulled-back level lines on left and target level lines on right
      const drawBlades = (ox, oy, A, B, col) => {
        const n2 = A * A + B * B || 1;
        const n = Math.sqrt(n2);
        const tx = -B / n;
        const ty = A / n;
        for (let k = -3; k <= 3; k++) {
          const bx = (k * A) / n2;
          const by = (k * B) / n2;
          ctx.shape(layer, "line", {
            x1: ox + (bx - tx * 2.1) * sc,
            y1: oy - (by - ty * 2.1) * sc,
            x2: ox + (bx + tx * 2.1) * sc,
            y2: oy - (by + ty * 2.1) * sc,
            stroke: k === 0 ? col : "var(--d-line)",
            "stroke-width": k === 0 ? 2.5 : 1.3,
          });
        }
      };

      drawBlades(lOx, lOy, pbU, pbV, "var(--d-amber)");
      drawBlades(rOx, rOy, omegaX, omegaY, "var(--d-amber)");

      ctx.shape(layer, "line", { x1: lOx, y1: lOy, x2: lOx + vx * sc, y2: lOy - vy * sc, stroke: "var(--d-sky)", "stroke-width": 4, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: rOx, y1: rOy, x2: rOx + pxOut * sc, y2: rOy - pyOut * sc, stroke: "var(--d-mint)", "stroke-width": 4, "stroke-linecap": "round" });

      callout(ctx, layer, 166, 62, "Pullback (f*ω)(v)", { fontSize: 13, color: "var(--d-sky-ink)" });
      callout(ctx, layer, 471, 62, "Pushforward ω(Df v)", { fontSize: 13, color: "var(--d-mint-ink)" });
      ctx.shape(layer, "text", { x: 317, y: 204, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--d-amber-ink)" }, "⇄");

      moveHandle(hV, lOx + vx * sc, lOy - vy * sc);

      ctx.status(`Duality identity! Pullback (f*ω)(v) = ${fmt(pullbackPairing, 2)} equals Pushforward ω(Df v) = ${fmt(targetPairing, 2)}!`);
      addReadout(ctx, [
        ["Shear s", fmt(shear, 1), "var(--d-amber-ink)"],
        ["Pullback f*ω", `${fmt(pbU, 2)}du + ${fmt(pbV, 2)}dv`, "var(--d-sky-ink)"],
        ["(f*ω)(v)", fmt(pullbackPairing, 3), "var(--d-sky-ink)"],
        ["ω(Df(v))", fmt(targetPairing, 3), "var(--d-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0", label: "No Shear (0)" },
          { value: "0.7", label: "Shear (0.7)" },
          { value: "1.3", label: "Strong (1.3)" },
        ],
        String(shear),
        (v) => { shear = Number(v); ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  S.registerUnit("differentials", "u4-multivariable-differentials", [
    {
      id: "taylor-polynomial",
      tier: "ug",
      icon: "🌀",
      title: "Taylor Polynomial Builder",
      prompt: "Add polynomial terms n = 0..8 and drag x to inspect the live remainder gap!",
      speech: {
        en: "Stack higher-order derivatives one term at a time until the dashed polynomial hugs the wave!",
        fr: "Ajoute des termes de degré supérieur un par un jusqu'à ce que le polynôme épouse la courbe !",
        zh: "逐阶叠加泰勒展开项，让虚线多项式越来越贴合真实曲线！",
        yue: "逐項加上泰勒多項式，睇下條虛線點樣越嚟越貼合真正曲線！",
      },
      biggerIdea: {
        summary: "Matching not just slope f'(0), but curvature f''(0) and higher derivatives builds a polynomial Pₙ(x) whose error shrinks factorially inside its convergence window.",
        formula: "Pₙ(x) = Σₖ₌₀ⁿ [f⁽ᵏ⁾(0) / k!] xᵏ",
        note: "Drag the red x probe outward to see where low-degree approximations peel away.",
      },
      mount: (ctx) => mountTaylorPolynomial(wrapCtx(ctx)),
    },
    {
      id: "tangent-plane",
      tier: "ug",
      icon: "🏔️",
      title: "Total Differential & Tangent Plane",
      prompt: "Glide point P across a 3D surface — tilt the golden tangent patch with ∂z/∂x and ∂z/∂y!",
      speech: {
        en: "Move across a smooth 3D hill or saddle and watch the flat tangent tile tilt along both slopes!",
        fr: "Déplace le point sur une surface 3D et observe le plan tangent s'incliner selon les deux dérivées partielles !",
        zh: "在三维曲面或马鞍面上移动点 P，看金色切平面如何跟着两个偏导数一起倾斜！",
        yue: "喺三維曲面或者馬鞍面移動點 P，睇下金色切平面點樣跟住兩個偏導數一齊傾斜！",
      },
      biggerIdea: {
        summary: "In two variables, zooming in turns a smooth surface into a flat tilted plane governed by the total differential dz = (∂z/∂x)dx + (∂z/∂y)dy.",
        formula: "dz = fₓ(x₀, y₀) dx + fᵧ(x₀, y₀) dy",
        note: "At a peak or saddle center (0, 0), both partial derivatives vanish and the tangent tile sits flat!",
      },
      mount: (ctx) => mountTangentPlane(wrapCtx(ctx)),
    },
    {
      id: "directional-derivative",
      tier: "ug",
      icon: "🧭",
      title: "Directional Derivative Compass",
      prompt: "Spin unit vector u around point P — climb steepest along ∇f or walk flat along level contours!",
      speech: {
        en: "Aim the compass needle around the hilltop to find the steepest climb and the zero-slope contour path!",
        fr: "Oriente la boussole autour du point P pour trouver la montée maximale et le sentier de niveau !",
        zh: "在等高线山坡上旋转单位方向箭，寻找爬升最快的梯度方向与不升不降的等高路径！",
        yue: "喺等高線山坡上轉動方向箭咀，搵出最斜嘅梯度方向同水平等高線！",
      },
      biggerIdea: {
        summary: "Any directional rate of change equals the dot product of the gradient ∇f with the unit direction vector u: D_u f = ∇f · u = |∇f| cos θ.",
        formula: "D_u f = ∇f · u = |∇f| cos θ",
        note: "Aiming perpendicular to ∇f sets cos θ = 0, which traces the tangent to the level curve!",
      },
      mount: (ctx) => mountDirectionalDerivative(wrapCtx(ctx)),
    },
    {
      id: "jacobian-warp",
      tier: "ug",
      icon: "🕸️",
      title: "2×2 Jacobian Grid Warper",
      prompt: "Drag (r, θ) in the box — watch the local parallelogram scale by det J = r!",
      speech: {
        en: "Move a tiny rectangle from parameter space into polar coordinates and watch the Jacobian scale its area!",
        fr: "Déplace un petit rectangle vers les coordonnées polaires et vois le jacobien dilater son aire !",
        zh: "把参数空间的小方格映射到极坐标平面，看雅可比行列式如何放大局部面积！",
        yue: "將參數空間嘅小方格映去極坐標平面，睇下雅可比行列式點樣放大局部面積！",
      },
      biggerIdea: {
        summary: "Every smooth coordinate warp looks locally like a linear 2×2 matrix J (the Jacobian). Its determinant |det J| tells you exact area stretch.",
        formula: "dx dy = |det J| dr dθ = r dr dθ",
        note: "Notice why polar cells near r = 0 shrink into narrow wedges while outer cells stretch wide.",
      },
      mount: (ctx) => mountJacobianWarper(wrapCtx(ctx)),
    },
    {
      id: "implicit-level-tangent",
      tier: "ug",
      icon: "⭕",
      title: "Implicit Function & Tangent",
      prompt: "Drag P along F(x,y) = c — see ∇F stay perpendicular to every implicit tangent!",
      speech: {
        en: "Slide along a tilted contour curve and notice the gradient arrow always stands perpendicular to the tangent!",
        fr: "Glisse le long d'une courbe de niveau et remarque que le gradient reste toujours perpendiculaire à la tangente !",
        zh: "沿着隐函数等值线滑动点 P，梯度向量永远垂直于切线方向！",
        yue: "沿住隱函數等高線滑動點 P，梯度箭咀永遠垂直於切線方向！",
      },
      biggerIdea: {
        summary: "Along a constant level F(x,y) = c, dF = Fₓ dx + Fᵧ dy = 0, so the tangent vector (dx, dy) is orthogonal to ∇F and slope equals −Fₓ / Fᵧ whenever Fᵧ ≠ 0.",
        formula: "dy/dx = −Fₓ / Fᵧ   (Fᵧ ≠ 0)",
        note: "Where Fᵧ = 0, the curve turns straight vertical and the Implicit Function Theorem stops writing y = g(x).",
      },
      mount: (ctx) => mountImplicitTangent(wrapCtx(ctx)),
    },
    {
      id: "differential-1-forms",
      tier: "ug",
      icon: "📏",
      title: "Differential 1-Forms ω = P dx + Q dy",
      prompt: "Drag vector v across the parallel covector blades — count how many level sheets ω(v) pierces!",
      speech: {
        en: "Picture a differential one-form as a stack of parallel blades, and drag vector v to count how many it pierces!",
        fr: "Visualise une 1-forme différentielle comme des feuillets parallèles traversés par le vecteur v !",
        zh: "把微分 1-形式想象成一叠平行薄片，拖动矢量 v 看它一共穿透了几层！",
        yue: "將微分 1-形式想像成一疊平行薄片，拖動向量 v 睇下佢穿過咗幾多層！",
      },
      biggerIdea: {
        summary: "A differential 1-form ω at a point is a linear measuring ruler (covector) that eats a tangent vector v and outputs a number ω(v) = P vₓ + Q vᵧ.",
        formula: "ω(v) = (P dx + Q dy)(v) = P vₓ + Q vᵧ",
        note: "Vectors lying parallel to the blades yield ω(v) = 0 — they trace the kernel of the 1-form!",
      },
      mount: (ctx) => mountDifferential1Forms(wrapCtx(ctx)),
    },
    {
      id: "exact-vs-inexact-forms",
      tier: "ug",
      icon: "🔄",
      title: "Exact vs Inexact Work Forms",
      prompt: "Drag loop corner C inside a conservative vs swirling field — watch closed-loop work ∮ ω!",
      speech: {
        en: "Stretch a triangular loop inside an exact gradient field versus a swirling vortex and watch total work!",
        fr: "Déforme une boucle triangulaire dans un champ exact puis un tourbillon et observe le travail total !",
        zh: "在保守场与旋涡场中拖动三角形回路，看看环路积分何时归零、何时不归零！",
        yue: "喺保守場同漩渦場入面拖動三角形迴路，睇下封閉積分幾時等於零！",
      },
      biggerIdea: {
        summary: "When ω = df is the exact differential of a height potential f, work around any closed loop returns to the same height: ∮ df = 0. Swirling fields have nonzero curl and depend on the path!",
        formula: "Exact: ω = df ⇒ ∮_γ ω = 0",
        note: "Switch to Inexact Vortex and watch ∮ ω equal twice the signed triangle area!",
      },
      mount: (ctx) => mountExactVsInexactForms(wrapCtx(ctx)),
    },
    {
      id: "pullback-cotangent-lines",
      tier: "ug",
      icon: "🔀",
      title: "Pullback f*ω & Cotangent Dual",
      prompt: "Change shear s and drag vector v — verify pullback (f*ω)(v) matches target ω(Df v)!",
      speech: {
        en: "Shear the space forward, pull the covector blades backward, and verify both measurements always agree!",
        fr: "Cisaille l'espace vers l'avant, tire la 1-forme en arrière et vérifie que les deux mesures coïncident !",
        zh: "把切空间向前推进，再把余切薄片向后拉回，验证拉回计算与前推结果完全一致！",
        yue: "將向量向前推，再將余切薄片向後拉返嚟，驗證拉回同前推計出完全一樣嘅數！",
      },
      biggerIdea: {
        summary: "Tangent vectors push forward along f via Df, whereas differential 1-forms pull back from the target space to the domain via the transpose Jacobian (Df)ᵀ!",
        formula: "(f*ω)_p(v) = ω_{f(p)}(Df_p(v))",
        note: "This duality between pushforward Df and pullback f* is why forms pull back cleanly even when f is not invertible!",
      },
      mount: (ctx) => mountPullbackCotangentLines(wrapCtx(ctx)),
    },
  ]);
})();
