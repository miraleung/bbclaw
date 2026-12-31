/* Unit 5 (Master's): Exterior Calculus, Lie Derivatives & Autodiff (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyDiffKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, callout } = K;

  // 5.1 (Preserved): Differential Forms dx ∧ dy
  function mountDifferentialForms(ctx) {
    const svg = ctx.svg("Exterior 2-form dx wedge dy oriented parallelogram", "0 0 640 400");
    ctx.stage.append(svg);

    let u = [2.2, 0.7];
    let v = [0.6, 2.0];
    const ox = 280;
    const oy = 270;
    const sc = 56;

    const formLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hU = ctx.handle(handleLayer, ox + u[0] * sc, oy - u[1] * sc, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "u",
      pulse: true,
      attrs: { "aria-label": "Drag first vector u" },
      onDrag: {
        onMove: (px, py) => {
          u = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 4.2), clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.3, 3.6)];
          ctx.sfx.tone(240 + (u[0] * v[1] - u[1] * v[0]) * 20, 0.05);
          render();
        },
      },
    });

    const hV = ctx.handle(handleLayer, ox + v[0] * sc, oy - v[1] * sc, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag second vector v" },
      onDrag: {
        onMove: (px, py) => {
          v = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.5, 4.2), clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.3, 3.6)];
          ctx.sfx.tone(240 + (u[0] * v[1] - u[1] * v[0]) * 20, 0.05);
          render();
        },
      },
    });

    function render() {
      formLayer.replaceChildren();
      ctx.shape(formLayer, "line", { x1: 68, y1: oy, x2: 572, y2: oy, stroke: "var(--d-line)", "stroke-width": 1.6 });
      ctx.shape(formLayer, "line", { x1: ox, y1: 42, x2: ox, y2: 356, stroke: "var(--d-line)", "stroke-width": 1.6 });

      const omega = u[0] * v[1] - u[1] * v[0];
      const pos = omega > 0.05;
      const neg = omega < -0.05;
      const fillCol = pos ? "var(--d-mint-soft)" : neg ? "var(--d-red-soft)" : "var(--d-amber-soft)";
      const strokeCol = pos ? "var(--d-mint)" : neg ? "var(--d-red)" : "var(--d-amber)";
      const inkCol = pos ? "var(--d-mint-ink)" : neg ? "var(--d-red-ink)" : "var(--d-amber-ink)";

      const p0 = [ox, oy];
      const pU = [ox + u[0] * sc, oy - u[1] * sc];
      const pV = [ox + v[0] * sc, oy - v[1] * sc];
      const pSum = [ox + (u[0] + v[0]) * sc, oy - (u[1] + v[1]) * sc];

      ctx.shape(formLayer, "polygon", { points: [p0, pU, pSum, pV].map((p) => p.join(",")).join(" "), fill: fillCol, "fill-opacity": 0.78, stroke: strokeCol, "stroke-width": 2.5 });
      ctx.shape(formLayer, "text", { x: (p0[0] + pSum[0]) / 2, y: (p0[1] + pSum[1]) / 2 + 6, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: inkCol }, pos ? "↺ +" : neg ? "↻ −" : "0");

      ctx.shape(formLayer, "line", { x1: ox, y1: oy, x2: pU[0], y2: pU[1], stroke: "var(--d-sky)", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(formLayer, "line", { x1: ox, y1: oy, x2: pV[0], y2: pV[1], stroke: "var(--d-amber)", "stroke-width": 4.5, "stroke-linecap": "round" });
      ctx.shape(formLayer, "line", { x1: pU[0], y1: pU[1], x2: pU[0], y2: oy, stroke: "var(--d-sky)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
      ctx.shape(formLayer, "line", { x1: pV[0], y1: pV[1], x2: ox, y2: pV[1], stroke: "var(--d-amber)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });

      moveHandle(hU, pU[0], pU[1]);
      moveHandle(hV, pV[0], pV[1]);

      ctx.status(
        pos ? `↺ Positive orientation (+${fmt(omega, 2)}): u sweeps counter-clockwise to v!` : neg ? `↻ Flipped orientation (${fmt(omega, 2)}): u × v reversed sign!` : `Collinear! dx ∧ dy (u, u) = 0 — alternating 2-forms vanish on parallel vectors.`,
        pos ? "good" : neg ? "warn" : "",
      );

      addReadout(ctx, [
        ["Vector u", `(${fmt(u[0], 1)}, ${fmt(u[1], 1)})`, "var(--d-sky-ink)"],
        ["Vector v", `(${fmt(v[0], 1)}, ${fmt(v[1], 1)})`, "var(--d-amber-ink)"],
        ["(dx ∧ dy)(u, v)", fmt(omega, 2), inkCol],
        ["Orientation", pos ? "CCW (+)" : neg ? "CW (−)" : "Degenerate (0)", inkCol],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⇄ Swap u ↔ v (Flip Sign!)", () => { const tmp = u; u = v; v = tmp; ctx.sfx.whoosh(); render(); }, { primary: true }),
      ctx.btn("Collapse u ∥ v", () => { v = [u[0] * 1.2, u[1] * 1.2]; ctx.sfx.pop(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 5.2: Exterior Derivative dω & d² = 0
  function mountExteriorDerivativeD2(ctx) {
    const svg = ctx.svg("Exterior derivative curl density and d squared equals zero", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "exact"; // exact: df where f=0.4 x^2 y | swirl: -0.5 y dx + (0.6 x + 0.2 x^2) dy
    let px0 = 0.6;
    let py0 = 0.4;

    const ox = 320;
    const oy = 200;
    const sc = 62;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hP = ctx.handle(handleLayer, ox + px0 * sc, oy - py0 * sc, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "Ω",
      pulse: true,
      attrs: { "aria-label": "Drag probe cell across the vector field" },
      onDrag: {
        onMove: (px, py) => {
          px0 = clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.1, 2.1);
          py0 = clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.6, 1.6);
          ctx.sfx.tone(250 + Math.abs(px0) * 50, 0.05);
          render();
        },
      },
    });

    function pq(x, y) {
      if (mode === "exact") return [0.8 * x * y, 0.4 * x * x]; // f = 0.4 x^2 y => f_xy = 0.8x = f_yx
      return [-0.6 * y, 0.6 * x + 0.25 * x * x]; // dQ/dx - dP/dy = 1.2 + 0.5x
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 48, y: 36, width: 544, height: 328, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      for (let gx = -2.2; gx <= 2.21; gx += 0.7) {
        for (let gy = -1.6; gy <= 1.61; gy += 0.7) {
          const [P, Q] = pq(gx, gy);
          const mag = Math.hypot(P, Q) || 1;
          const sx = ox + gx * sc;
          const sy = oy - gy * sc;
          const len = clamp(mag * 12, 4, 22);
          ctx.shape(layer, "line", { x1: sx, y1: sy, x2: sx + (P / mag) * len, y2: sy - (Q / mag) * len, stroke: "var(--d-line)", "stroke-width": 2, "stroke-linecap": "round" });
        }
      }

      // Draw tiny cell centered at (px0, py0)
      const h = 0.55;
      const sx = ox + px0 * sc;
      const sy = oy - py0 * sc;
      const s = h * sc;
      const dQdx = mode === "exact" ? 0.8 * px0 : 0.6 + 0.5 * px0;
      const dPdy = mode === "exact" ? 0.8 * px0 : -0.6;
      const curl = dQdx - dPdy;

      ctx.shape(layer, "rect", {
        x: sx - s / 2,
        y: sy - s / 2,
        width: s,
        height: s,
        rx: 6,
        fill: Math.abs(curl) < 0.01 ? "var(--d-mint-soft)" : "var(--d-amber-soft)",
        "fill-opacity": 0.75,
        stroke: Math.abs(curl) < 0.01 ? "var(--d-mint)" : "var(--d-amber)",
        "stroke-width": 3,
      });

      callout(ctx, layer, 174, 62, mode === "exact" ? "ω = df  (f = 0.4x²y)" : "ω = −0.6y dx + (0.6x + ¼x²) dy", { fontSize: 12.5, color: "var(--d-mint-ink)" });
      callout(ctx, layer, 488, 62, `dω = ${fmt(curl, 2)} dx∧dy`, { fontSize: 12.5, color: Math.abs(curl) < 0.01 ? "var(--d-mint-ink)" : "var(--d-amber-ink)" });

      moveHandle(hP, sx, sy);

      ctx.status(
        mode === "exact"
          ? `✨ d(df) = (${fmt(dQdx, 2)} − ${fmt(dPdy, 2)}) dx∧dy = 0 everywhere — Clairaut symmetry makes d² = 0!`
          : `Local 2-form curl density dω = ${fmt(curl, 2)} dx∧dy varies smoothly with x!`,
        mode === "exact" ? "good" : "",
      );
      addReadout(ctx, [
        ["∂Q/∂x", fmt(dQdx, 3), "var(--d-sky-ink)"],
        ["∂P/∂y", fmt(dPdy, 3), "var(--d-amber-ink)"],
        ["Exterior dω coeff", fmt(curl, 3), Math.abs(curl) < 0.01 ? "var(--d-mint-ink)" : "var(--d-red-ink)"],
        ["d²f Identity", mode === "exact" ? "0 (Exact!)" : "Non-exact"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "exact", label: "Exact ω = df (d²=0)" },
          { value: "swirl", label: "Swirl 1-Form (dω≠0)" },
        ],
        mode,
        (v) => { mode = v; ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 5.3: Poincaré Lemma & Punctured Holes
  function mountPoincareLemmaLoops(ctx) {
    const svg = ctx.svg("Poincare lemma loop integral around a punctured origin", "0 0 640 400");
    ctx.stage.append(svg);

    let cx = 1.3;
    let cy = 0.0;
    const R = 0.9;

    const ox = 320;
    const oy = 200;
    const sc = 76;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hC = ctx.handle(handleLayer, ox + cx * sc, oy - cy * sc, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "γ",
      pulse: true,
      attrs: { "aria-label": "Drag loop center over or away from the puncture" },
      onDrag: {
        onMove: (px, py) => {
          cx = clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.1, 2.1);
          cy = clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.3, 1.3);
          ctx.sfx.tone(240 + Math.hypot(cx, cy) * 80, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 46, y: 36, width: 548, height: 328, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      // Draw dθ = (-y dx + x dy)/(x^2+y^2) field
      for (let gx = -2.4; gx <= 2.41; gx += 0.6) {
        for (let gy = -1.6; gy <= 1.61; gy += 0.6) {
          const r2 = gx * gx + gy * gy;
          if (r2 < 0.12) continue;
          const vx = -gy / r2;
          const vy = gx / r2;
          const mag = Math.hypot(vx, vy) || 1;
          const len = clamp(mag * 12, 5, 22);
          const sx = ox + gx * sc;
          const sy = oy - gy * sc;
          ctx.shape(layer, "line", { x1: sx, y1: sy, x2: sx + (vx / mag) * len, y2: sy - (vy / mag) * len, stroke: "var(--d-line)", "stroke-width": 2, "stroke-linecap": "round" });
        }
      }

      // Origin puncture hole
      ctx.shape(layer, "circle", { cx: ox, cy: oy, r: 10, fill: "var(--d-red-soft)", stroke: "var(--d-red)", "stroke-width": 3 });
      ctx.shape(layer, "text", { x: ox + 16, y: oy + 5, "font-size": 12, "font-weight": 900, fill: "var(--d-red-ink)" }, "0 (Hole)");

      // Loop circle + numerical line integral of dθ
      const dist = Math.hypot(cx, cy);
      const enclosesOrigin = dist < R - 0.02;
      let integral = 0;
      const N = 120;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const x = cx + R * Math.cos(a);
        const y = cy + R * Math.sin(a);
        const r2 = Math.max(0.002, x * x + y * y);
        const dx = -R * Math.sin(a) * ((2 * Math.PI) / N);
        const dy = R * Math.cos(a) * ((2 * Math.PI) / N);
        integral += (-y * dx + x * dy) / r2;
      }

      ctx.shape(layer, "circle", {
        cx: ox + cx * sc,
        cy: oy - cy * sc,
        r: R * sc,
        fill: enclosesOrigin ? "var(--d-amber-soft)" : "var(--d-mint-soft)",
        "fill-opacity": 0.35,
        stroke: enclosesOrigin ? "var(--d-amber)" : "var(--d-mint)",
        "stroke-width": 3.5,
      });

      callout(ctx, layer, 174, 62, "dθ = (−y dx + x dy)/(x²+y²)", { fontSize: 12.5, color: "var(--d-ink)" });
      callout(ctx, layer, 492, 62, `∮_γ dθ = ${fmt(integral, 2)}`, { fontSize: 13, color: enclosesOrigin ? "var(--d-amber-ink)" : "var(--d-mint-ink)" });

      moveHandle(hC, ox + cx * sc, oy - cy * sc);

      ctx.status(
        enclosesOrigin
          ? `🕳️ Loop wraps the puncture! Closed form dθ has d(dθ)=0, yet ∮ dθ = 2π ≈ 6.28!`
          : `✨ Star-shaped patch misses the hole! Poincaré Lemma guarantees ∮ dθ = 0.`,
        enclosesOrigin ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Loop Center", `(${fmt(cx, 1)}, ${fmt(cy, 1)})`],
        ["Exterior d(dθ)", "0 everywhere off (0,0)", "var(--d-mint-ink)"],
        ["Hole Enclosed?", enclosesOrigin ? "Yes (Winding 1)" : "No (Contractible)", enclosesOrigin ? "var(--d-amber-ink)" : "var(--d-mint-ink)"],
        ["Integral ∮_γ dθ", fmt(integral, 3), enclosesOrigin ? "var(--d-amber-ink)" : "var(--d-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Wrap Origin (0, 0)", () => { cx = 0; cy = 0; ctx.sfx.whoosh(); render(); }, { className: "diff-btn-amber" }),
      ctx.btn("Slide Off Hole (1.4, 0)", () => { cx = 1.4; cy = 0; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 5.4: Fréchet vs Gateaux Derivatives
  function mountFrechetVsGateaux(ctx) {
    const svg = ctx.svg("Gateaux directional slices versus parabolic path failure", "0 0 640 400");
    ctx.stage.append(svg);

    // Classic counterexample: f(x,y) = (x^2 y) / (x^4 + y^2) away from (0,0), f(0,0)=0
    let pathMode = "ray"; // ray (y = m x) | parabola (y = x^2)
    let slopeM = 0.8;
    let tProbe = 0.8;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hT = ctx.handle(handleLayer, 320 + tProbe * 150, 328, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag step parameter t toward zero" },
      onDrag: {
        onMove: (px) => {
          tProbe = clamp(Math.round(((px - 320) / 150) * 20) / 20, -1.2, 1.2);
          if (Math.abs(tProbe) < 0.05) tProbe = 0.05;
          ctx.sfx.tone(240 + Math.abs(tProbe) * 100, 0.05);
          render();
        },
      },
    });

    function evalPath(t) {
      const x = t;
      const y = pathMode === "ray" ? slopeM * t : t * t;
      const denom = x * x * x * x + y * y;
      const val = denom > 1e-10 ? (x * x * y) / denom : 0;
      return { x, y, val };
    }

    function render() {
      layer.replaceChildren();
      // Left: domain (x, y) showing probe path
      ctx.shape(layer, "rect", { x: 40, y: 40, width: 258, height: 258, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      const lOx = 169;
      const lOy = 169;
      const lSc = 82;
      ctx.shape(layer, "line", { x1: 52, y1: lOy, x2: 286, y2: lOy, stroke: "var(--d-line)", "stroke-width": 1.4 });
      ctx.shape(layer, "line", { x1: lOx, y1: 52, x2: lOx, y2: 286, stroke: "var(--d-line)", "stroke-width": 1.4 });

      const domPts = [];
      for (let i = 0; i <= 60; i++) {
        const tv = -1.2 + (i / 60) * 2.4;
        const { x, y } = evalPath(tv);
        domPts.push([clamp(lOx + x * lSc, 48, 290), clamp(lOy - y * lSc, 48, 290)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(domPts), fill: "none", stroke: "var(--d-sky)", "stroke-width": 3.5 });
      const cur = evalPath(tProbe);
      ctx.shape(layer, "circle", { cx: clamp(lOx + cur.x * lSc, 48, 290), cy: clamp(lOy - cur.y * lSc, 48, 290), r: 6.5, fill: "var(--d-amber)" });
      callout(ctx, layer, 169, 64, pathMode === "ray" ? `Ray y = ${fmt(slopeM, 1)}x` : "Parabola y = x²", { fontSize: 12.5, color: "var(--d-sky-ink)" });

      // Right: graph of f along the path
      ctx.shape(layer, "rect", { x: 320, y: 40, width: 280, height: 258, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      const rOx = 460;
      const rOy = 236;
      ctx.shape(layer, "line", { x1: 336, y1: rOy, x2: 584, y2: rOy, stroke: "var(--d-axis)", "stroke-width": 1.6 });

      const valPts = [];
      for (let i = 0; i <= 80; i++) {
        const tv = -1.2 + (i / 80) * 2.4;
        if (Math.abs(tv) < 0.02) continue;
        const { val } = evalPath(tv);
        valPts.push([rOx + tv * 96, clamp(rOy - val * 150, 56, 286)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(valPts), fill: "none", stroke: pathMode === "ray" ? "var(--d-mint)" : "var(--d-red)", "stroke-width": 3.5 });
      ctx.shape(layer, "circle", { cx: rOx + tProbe * 96, cy: clamp(rOy - cur.val * 150, 56, 286), r: 6.5, fill: "var(--d-amber)" });
      callout(ctx, layer, 460, 64, `f(path(t)) = ${fmt(cur.val, 2)}`, { fontSize: 12.5, color: pathMode === "ray" ? "var(--d-mint-ink)" : "var(--d-red-ink)" });

      ctx.shape(layer, "line", { x1: 140, y1: 328, x2: 500, y2: 328, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hT, 320 + tProbe * 150, 328);

      ctx.status(
        pathMode === "ray"
          ? `Along every straight ray y=${fmt(slopeM, 1)}x, f(t) → 0 smoothly (Gateaux = 0)!`
          : `⚠️ Along parabola y=x², f(x, x²) = 0.5 for ALL t ≠ 0 — Fréchet derivative fails!`,
        pathMode === "ray" ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Path Type", pathMode === "ray" ? "Straight Line Ray" : "Curved Parabola y=x²"],
        ["Value at t", fmt(cur.val, 3), pathMode === "ray" ? "var(--d-mint-ink)" : "var(--d-red-ink)"],
        ["Gateaux Deriv at 0", "0 along every line", "var(--d-mint-ink)"],
        ["Fréchet Diff?", "NO (Jump along y=x²)", "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "ray", label: "Straight Ray y=mx" },
          { value: "parabola", label: "Parabola y=x²" },
        ],
        pathMode,
        (v) => { pathMode = v; ctx.sfx.whoosh(); render(); },
      ),
      ctx.btn("Change Ray Slope", () => { pathMode = "ray"; slopeM = slopeM > 1.2 ? 0.4 : slopeM + 0.4; ctx.sfx.pop(); render(); }, { className: "diff-btn-sky" }),
    ]);

    render();
  }

  // 5.5: Lie Derivative ℒ_X Y Flow Drag
  function mountLieDerivativeFlow(ctx) {
    const svg = ctx.svg("Lie derivative dragging vector Y along flow X", "0 0 640 400");
    ctx.stage.append(svg);

    let flowType = "shear"; // shear: X=(y, 0), Y=(0, 1) -> [X,Y]=(-1,0) | scale: X=(x,y), Y=(1,0) -> [X,Y]=(-1,0)
    let flowT = 0.55;

    const ox = 250;
    const oy = 216;
    const sc = 76;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hFlow = ctx.handle(handleLayer, 140 + flowT * 260, 344, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag flow time t" },
      onDrag: {
        onMove: (px) => {
          flowT = clamp(Math.round(((px - 140) / 260) * 20) / 20, 0, 1.2);
          ctx.sfx.tone(240 + flowT * 120, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 46, y: 36, width: 548, height: 280, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      const p0 = [0.4, 0.6];
      let pT, Ylocal, Ypushed, bracket;
      if (flowType === "shear") {
        // X(x,y) = (y, 0) => Φ_t(x,y) = (x + t*y, y)
        pT = [p0[0] + flowT * p0[1], p0[1]];
        Ylocal = [0, 1];
        // DΦ_t(0,1) = (t, 1) -> pushed forward at pT; pull back to p0 gives (-t, 1)
        Ypushed = [flowT, 1];
        bracket = [-1, 0];
      } else {
        // X(x,y) = (x, y) => Φ_t(x,y) = e^t (x, y), Y = (1, 0) constant
        const et = Math.exp(flowT);
        pT = [p0[0] * et, p0[1] * et];
        Ylocal = [1, 0];
        Ypushed = [et, 0];
        bracket = [-1, 0];
      }

      // Flow curve
      const flowPts = [];
      for (let i = 0; i <= 25; i++) {
        const tv = (i / 25) * 1.2;
        const pt = flowType === "shear" ? [p0[0] + tv * p0[1], p0[1]] : [p0[0] * Math.exp(tv), p0[1] * Math.exp(tv)];
        flowPts.push([ox + pt[0] * sc, oy - pt[1] * sc]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(flowPts), fill: "none", stroke: "var(--d-sky)", "stroke-width": 3, "stroke-dasharray": "6 4" });

      const sx = ox + pT[0] * sc;
      const sy = oy - pT[1] * sc;
      // Local Y at pT (mint)
      ctx.shape(layer, "line", { x1: sx, y1: sy, x2: sx + Ylocal[0] * sc, y2: sy - Ylocal[1] * sc, stroke: "var(--d-mint)", "stroke-width": 4.5, "stroke-linecap": "round" });
      // Pushed-forward Y from p0 (amber)
      ctx.shape(layer, "line", { x1: sx, y1: sy, x2: sx + Ypushed[0] * sc, y2: sy - Ypushed[1] * sc, stroke: "var(--d-amber)", "stroke-width": 4.5, "stroke-linecap": "round" });
      // Difference vector showing Lie drift
      ctx.shape(layer, "line", {
        x1: sx + Ypushed[0] * sc,
        y1: sy - Ypushed[1] * sc,
        x2: sx + Ylocal[0] * sc,
        y2: sy - Ylocal[1] * sc,
        stroke: "var(--d-red)",
        "stroke-width": 3.5,
      });
      ctx.shape(layer, "circle", { cx: sx, cy: sy, r: 6, fill: "var(--d-sky)" });

      callout(ctx, layer, 174, 62, flowType === "shear" ? "Shear X=(y,0), Y=(0,1)" : "Dilation X=(x,y), Y=(1,0)", { fontSize: 12.5, color: "var(--d-sky-ink)" });
      callout(ctx, layer, 488, 62, `Lie Bracket [X, Y] = (${bracket[0]}, ${bracket[1]})`, { fontSize: 12.5, color: "var(--d-red-ink)" });

      ctx.shape(layer, "line", { x1: 140, y1: 344, x2: 452, y2: 344, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hFlow, 140 + flowT * 260, 344);

      ctx.status(`At flow time t=${fmt(flowT, 2)}, pushed Y (gold) tilts away from local Y (green) — that red drift rate IS ℒ_X Y!`);
      addReadout(ctx, [
        ["Flow Time t", fmt(flowT, 2), "var(--d-sky-ink)"],
        ["Local Y(p_t)", `(${fmt(Ylocal[0], 2)}, ${fmt(Ylocal[1], 2)})`, "var(--d-mint-ink)"],
        ["Dragged (Φ_t)*Y", `(${fmt(Ypushed[0], 2)}, ${fmt(Ypushed[1], 2)})`, "var(--d-amber-ink)"],
        ["Lie Deriv [X, Y]", `(${bracket[0]}, ${bracket[1]})`, "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "shear", label: "Shear Flow" },
          { value: "scale", label: "Radial Dilation" },
        ],
        flowType,
        (v) => { flowType = v; ctx.sfx.pop(); render(); },
      ),
    ]);

    render();
  }

  // 5.6: Forward-Mode Dual Numbers (a + bε, ε² = 0)
  function mountForwardDualNumbers(ctx) {
    const svg = ctx.svg("Forward-mode automatic differentiation with dual numbers", "0 0 640 400");
    ctx.stage.append(svg);

    let x = 2.0;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hX = ctx.handle(handleLayer, 140 + x * 80, 344, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag input x for dual number evaluation" },
      onDrag: {
        onMove: (px) => {
          x = clamp(Math.round(((px - 140) / 80) * 10) / 10, 0.2, 4.0);
          ctx.sfx.tone(240 + x * 60, 0.05);
          render();
        },
      },
    });

    const dAdd = (a, b) => [a[0] + b[0], a[1] + b[1]];
    const dMul = (a, b) => [a[0] * b[0], a[0] * b[1] + a[1] * b[0]];
    const dSin = (a) => [Math.sin(a[0]), Math.cos(a[0]) * a[1]];

    function drawNode(cx, cy, title, dual, stroke, inkCol) {
      ctx.shape(layer, "rect", { x: cx - 72, y: cy - 30, width: 144, height: 60, rx: 12, fill: "var(--d-card)", stroke, "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: cx, y: cy - 8, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--d-muted)" }, title);
      ctx.shape(layer, "text", { x: cx, y: cy + 16, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: inkCol }, `${fmt(dual[0], 2)} + ${fmt(dual[1], 2)}ε`);
    }

    function render() {
      layer.replaceChildren();
      // Compute f(x) = x^2 + sin(x) using dual numbers (x, 1)
      const X = [x, 1];
      const X2 = dMul(X, X);
      const S = dSin(X);
      const Y = dAdd(X2, S);

      // Edges
      const edges = [
        [114, 176, 286, 108],
        [114, 176, 286, 244],
        [286, 108, 496, 176],
        [286, 244, 496, 176],
      ];
      for (const [x1, y1, x2, y2] of edges) {
        ctx.shape(layer, "line", { x1, y1, x2, y2, stroke: "var(--d-line)", "stroke-width": 3 });
      }

      drawNode(114, 176, "Input x + 1ε", X, "var(--d-mint)", "var(--d-mint-ink)");
      drawNode(286, 108, "v₁ = x · x", X2, "var(--d-sky)", "var(--d-sky-ink)");
      drawNode(286, 244, "v₂ = sin(x)", S, "var(--d-amber)", "var(--d-amber-ink)");
      drawNode(496, 176, "f = v₁ + v₂", Y, "var(--d-violet)", "var(--d-violet-ink)");

      callout(ctx, layer, 320, 46, "Rule: ε² = 0 carries f(x) and f'(x) together!", { fontSize: 13.5, color: "var(--d-mint-ink)" });
      ctx.shape(layer, "line", { x1: 156, y1: 344, x2: 460, y2: 344, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hX, 140 + x * 80, 344);

      ctx.status(`One forward pass at x=${fmt(x, 1)}: f(x)=${fmt(Y[0], 3)} AND exact derivative f'(x)=${fmt(Y[1], 3)}!`);
      addReadout(ctx, [
        ["Input Dual", `${fmt(x, 1)} + 1.00ε`, "var(--d-mint-ink)"],
        ["x² Dual", `${fmt(X2[0], 2)} + ${fmt(X2[1], 2)}ε`, "var(--d-sky-ink)"],
        ["sin(x) Dual", `${fmt(S[0], 2)} + ${fmt(S[1], 2)}ε`, "var(--d-amber-ink)"],
        ["Output (f, f')", `(${fmt(Y[0], 3)}, ${fmt(Y[1], 3)})`, "var(--d-violet-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("x = 0 (f'=1)", () => { x = 0.0; ctx.sfx.pop(); render(); }, { className: "diff-btn-mint" }),
      ctx.btn("x = π/2 (≈1.6)", () => { x = 1.6; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("x = 3.1 (≈π)", () => { x = 3.1; ctx.sfx.pop(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 5.7: Reverse-Mode Autodiff Adjoints
  function mountReverseAutodiffAdjoint(ctx) {
    const svg = ctx.svg("Reverse-mode automatic differentiation adjoint computation graph", "0 0 640 400");
    ctx.stage.append(svg);

    let x1 = 2.0;
    let x2 = 1.5;
    let sweep = "reverse"; // forward | reverse

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, 140 + x1 * 70, 344, {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "x₁",
      attrs: { "aria-label": "Drag input x1" },
      onDrag: { onMove: (px) => { x1 = clamp(Math.round(((px - 140) / 70) * 10) / 10, 0.5, 3.0); ctx.sfx.tone(240 + x1 * 60, 0.05); render(); } },
    });

    const h2 = ctx.handle(handleLayer, 400 + x2 * 60, 344, {
      color: "#0284c7",
      r: 12,
      hitR: 24,
      label: "x₂",
      attrs: { "aria-label": "Drag input x2" },
      onDrag: { onMove: (px) => { x2 = clamp(Math.round(((px - 400) / 60) * 10) / 10, 0.5, 3.0); ctx.sfx.tone(300 + x2 * 60, 0.05); render(); } },
    });

    function drawBox(cx, cy, title, fwd, bwd, col, inkCol) {
      ctx.shape(layer, "rect", { x: cx - 68, y: cy - 34, width: 136, height: 68, rx: 12, fill: "var(--d-card)", stroke: col, "stroke-width": 2.5 });
      ctx.shape(layer, "text", { x: cx, y: cy - 13, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--d-muted)" }, title);
      ctx.shape(layer, "text", { x: cx, y: cy + 6, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: inkCol }, `val = ${fmt(fwd, 2)}`);
      ctx.shape(layer, "text", { x: cx, y: cy + 24, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--d-red-ink)" }, sweep === "reverse" ? `adj = ${fmt(bwd, 2)}` : "adj: waiting");
    }

    function render() {
      layer.replaceChildren();
      // L(x1, x2) = (x1 * x2) + sin(x1)
      const p = x1 * x2;
      const s = Math.sin(x1);
      const L = p + s;

      // Adjoints: dL/dL = 1 -> dp = 1, ds = 1 -> dx2 = x1, dx1 = x2 + cos(x1)
      const adjL = 1;
      const adjP = 1;
      const adjS = 1;
      const adjX2 = adjP * x1;
      const adjX1 = adjP * x2 + adjS * Math.cos(x1);

      const edges = [
        [108, 114, 304, 114],
        [108, 114, 304, 240],
        [108, 240, 304, 114],
        [304, 114, 514, 178],
        [304, 240, 514, 178],
      ];
      for (const [ax, ay, bx, by] of edges) {
        ctx.shape(layer, "line", { x1: ax, y1: ay, x2: bx, y2: by, stroke: sweep === "reverse" ? "var(--d-red)" : "var(--d-line)", "stroke-width": 2.8, "stroke-dasharray": sweep === "reverse" ? "5 3" : null });
      }

      drawBox(108, 114, "Input x₁", x1, adjX1, "var(--d-mint)", "var(--d-mint-ink)");
      drawBox(108, 240, "Input x₂", x2, adjX2, "var(--d-sky)", "var(--d-sky-ink)");
      drawBox(304, 114, "p = x₁·x₂", p, adjP, "var(--d-amber)", "var(--d-amber-ink)");
      drawBox(304, 240, "s = sin(x₁)", s, adjS, "var(--d-amber)", "var(--d-amber-ink)");
      drawBox(514, 178, "L = p + s", L, adjL, "var(--d-violet)", "var(--d-violet-ink)");

      callout(ctx, layer, 320, 44, sweep === "reverse" ? "← Backward Adjoint Sweep gives ALL ∂L/∂xᵢ at once!" : "→ Forward Pass computes values first", { fontSize: 13, color: sweep === "reverse" ? "var(--d-red-ink)" : "var(--d-mint-ink)" });

      ctx.shape(layer, "line", { x1: 175, y1: 344, x2: 350, y2: 344, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      ctx.shape(layer, "line", { x1: 430, y1: 344, x2: 580, y2: 344, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(h1, 140 + x1 * 70, 344);
      moveHandle(h2, 400 + x2 * 60, 344);

      ctx.status(sweep === "reverse" ? `One backward pass found ∂L/∂x₁ = ${fmt(adjX1, 2)} AND ∂L/∂x₂ = ${fmt(adjX2, 2)}!` : "Tap Reverse Adjoints to send dL/dL = 1 flowing backward!");
      addReadout(ctx, [
        ["Forward Loss L", fmt(L, 3), "var(--d-violet-ink)"],
        ["Adjoint ∂L/∂x₁", fmt(adjX1, 3), "var(--d-mint-ink)"],
        ["Adjoint ∂L/∂x₂", fmt(adjX2, 3), "var(--d-sky-ink)"],
        ["x₁ Branches", "p + s sum adjoints!", "var(--d-red-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "forward", label: "→ Forward Only" },
          { value: "reverse", label: "← Reverse Adjoints" },
        ],
        sweep,
        (v) => { sweep = v; ctx.sfx.whoosh(); render(); },
      ),
    ]);

    render();
  }

  // 5.8: Subdifferential Corners |x| & Clarke Gradients
  function mountSubdifferentialClarke(ctx) {
    const svg = ctx.svg("Subdifferential tangent fan at a sharp corner", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "abs"; // abs | relu
    let x0 = 0.0;
    let subG = 0.25; // chosen slope inside subdifferential [left, right]

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => 320 + x * 90;
    const toPy = (y) => 286 - y * 86;

    const hX = ctx.handle(handleLayer, toPx(x0), toPy(Math.abs(x0)), {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "x₀",
      pulse: true,
      attrs: { "aria-label": "Drag point x0 onto or away from the kink" },
      onDrag: {
        onMove: (px) => {
          const raw = Math.round(((px - 320) / 90) * 10) / 10;
          x0 = Math.abs(raw) < 0.12 ? 0 : clamp(raw, -2.0, 2.0);
          ctx.sfx.tone(240 + Math.abs(x0) * 80, 0.05);
          render();
        },
      },
    });

    function evalFn(x) {
      return mode === "abs" ? Math.abs(x) : Math.max(0, x);
    }

    function subInterval(x) {
      if (mode === "abs") {
        if (x < 0) return [-1, -1];
        if (x > 0) return [1, 1];
        return [-1, 1];
      }
      if (x < 0) return [0, 0];
      if (x > 0) return [1, 1];
      return [0, 1];
    }

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 64, y: 40, width: 512, height: 312, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(layer, "line", { x1: 64, y1: toPy(0), x2: 576, y2: toPy(0), stroke: "var(--d-line)", "stroke-width": 1.6 });

      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const xv = -2.4 + (i / 80) * 4.8;
        pts.push([toPx(xv), toPy(evalFn(xv))]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4.5 });

      const [lo, hi] = subInterval(x0);
      const y0 = evalFn(x0);
      const px = toPx(x0);
      const py = toPy(y0);

      // Fan of valid supporting subgradient lines at corner
      if (hi > lo) {
        const span = 1.3;
        const pL1 = [toPx(x0 - span), toPy(y0 - lo * span)];
        const pL2 = [toPx(x0 + span), toPy(y0 + lo * span)];
        const pH1 = [toPx(x0 - span), toPy(y0 - hi * span)];
        const pH2 = [toPx(x0 + span), toPy(y0 + hi * span)];
        ctx.shape(layer, "polygon", {
          points: [pL1, pH1, [px, py], pL2, pH2].map((p) => p.join(",")).join(" "),
          fill: "var(--d-amber-soft)",
          "fill-opacity": 0.45,
        });
      }

      const activeSlope = clamp(subG, lo, hi);
      ctx.shape(layer, "line", {
        x1: toPx(x0 - 1.4),
        y1: toPy(y0 - activeSlope * 1.4),
        x2: toPx(x0 + 1.4),
        y2: toPy(y0 + activeSlope * 1.4),
        stroke: "var(--d-amber)",
        "stroke-width": 4,
        "stroke-linecap": "round",
      });

      callout(ctx, layer, 174, 66, mode === "abs" ? "f(x) = |x|" : "f(x) = ReLU(x)", { fontSize: 13.5, color: "var(--d-mint-ink)" });
      callout(ctx, layer, 458, 66, lo === hi ? `∂f = {${lo}}` : `∂f(0) = [${lo}, ${hi}]`, { fontSize: 13.5, color: "var(--d-amber-ink)" });

      moveHandle(hX, px, py);

      ctx.status(lo < hi ? `🔺 At the corner x=0, an entire fan of slopes [${lo}, ${hi}] stays below the graph!` : `Smooth side: single slope g = ${fmt(activeSlope, 1)}`);
      addReadout(ctx, [
        ["Point x₀", fmt(x0, 1), "var(--d-mint-ink)"],
        ["Subdifferential ∂f", lo === hi ? `{${lo}}` : `[${lo}, ${hi}]`, "var(--d-amber-ink)"],
        ["Chosen Subgrad g", fmt(activeSlope, 2), "var(--d-sky-ink)"],
        ["0 ∈ ∂f (Min)?", lo <= 0 && hi >= 0 ? "Yes — Optimum!" : "No"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "abs", label: "|x| Corner" },
          { value: "relu", label: "ReLU max(0,x)" },
        ],
        mode,
        (v) => { mode = v; x0 = 0; ctx.sfx.pop(); render(); },
      ),
      ctx.btn("Snap to Corner x=0", () => { x0 = 0; subG = subG > 0.6 ? -0.5 : subG + 0.4; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  S.registerUnit("differentials", "u5-exterior-autodiff-analysis", [
    {
      id: "differential-forms",
      tier: "ms",
      icon: "💎",
      title: "Differential Forms dx ∧ dy",
      prompt: "Drag vectors u and v — watch oriented area (dx ∧ dy)(u,v) flip sign when u crosses v!",
      speech: {
        en: "Sweep vector u past vector v and watch the two-form flip sign from emerald plus to coral minus!",
        fr: "Fais passer le vecteur u de l'autre côté de v et observe la 2-forme changer de signe !",
        zh: "拖动两个向量交换先后顺序，感受外微分二形式 dx∧dy 的反对称正负号翻转！",
        yue: "拖動兩個向量調換次序，感受外微分二形式 dx∧dy 嘅反對稱正負號翻轉！",
      },
      biggerIdea: {
        summary: "A 2-form dx ∧ dy is a signed area meter: swapping its two vector inputs reverses orientation, and feeding two parallel vectors always outputs zero.",
        formula: "(dx ∧ dy)(u, v) = u₁v₂ − u₂v₁ = −(dx ∧ dy)(v, u)",
        note: "Tap Swap u ↔ v to test antisymmetry immediately!",
      },
      mount: (ctx) => mountDifferentialForms(wrapCtx(ctx)),
    },
    {
      id: "exterior-derivative-d2",
      tier: "ms",
      icon: "🌀",
      title: "Exterior Derivative dω & d² = 0",
      prompt: "Drag the tiny cell across exact df versus swirling 1-forms — see why d(df) = 0 everywhere!",
      speech: {
        en: "Move the square probe across a gradient field and a swirl field to measure the exterior derivative d omega!",
        fr: "Déplace le carré sonde dans un champ exact puis tourbillonnant pour mesurer d oméga !",
        zh: "拖动小方格探测外微分 dω，对比梯度场的零旋度与旋涡场的密度变化！",
        yue: "拖動小方格探測外微分 dω，睇下梯度場点解永遠滿足 d²=0！",
      },
      biggerIdea: {
        summary: "The exterior derivative d turns a 1-form P dx + Q dy into the 2-form (∂Q/∂x − ∂P/∂y) dx∧dy. When ω = df, mixed partials cancel (f_xy = f_yx), giving d² = 0.",
        formula: "dω = (∂Q/∂x − ∂P/∂y) dx ∧ dy,   d²f = 0",
        note: "This single identity d² = 0 unifies curl(grad f) = 0 and div(curl F) = 0!",
      },
      mount: (ctx) => mountExteriorDerivativeD2(wrapCtx(ctx)),
    },
    {
      id: "poincare-lemma-loops",
      tier: "ms",
      icon: "🕳️",
      title: "Poincaré Lemma & Punctured Holes",
      prompt: "Drag the loop onto or away from the origin puncture — see when d(dθ) = 0 still fails exactness!",
      speech: {
        en: "Drag the loop off the punctured origin and watch the closed-loop integral drop from two pi straight to zero!",
        fr: "Éloigne la boucle du trou à l'origine et vois l'intégrale fermée passer de deux pi à zéro !",
        zh: "把圆环拖离原点漏洞，环路积分立刻从 2π 变成 0，亲眼见证庞加莱引理！",
        yue: "將圓環拖離原點個窿，封閉積分即刻由 2π 變做 0！",
      },
      biggerIdea: {
        summary: "On any contractible (star-shaped) domain, every closed form (dω = 0) is exact (ω = df). Punching even one hole lets dθ wrap around it with ∮ dθ = 2π!",
        formula: "d(dθ) = 0 on ℝ²\\{0},  yet ∮_{|z|=1} dθ = 2π",
        note: "Measuring closed forms that fail to be exact is the birth of de Rham cohomology!",
      },
      mount: (ctx) => mountPoincareLemmaLoops(wrapCtx(ctx)),
    },
    {
      id: "frechet-vs-gateaux",
      tier: "ms",
      icon: "🦋",
      title: "Fréchet vs Gateaux Derivatives",
      prompt: "Compare Straight Ray slices with Parabola y = x² — catch a function smooth on lines yet discontinuous!",
      speech: {
        en: "Test straight rays toward the origin, then switch to the parabola path to catch a hidden jump!",
        fr: "Teste toutes les droites vers l'origine, puis suis la parabole pour révéler le saut caché !",
        zh: "沿所有直线方向趋近原点都光滑，但换到抛物线路径却突然跳变——这就是加托导数与弗雷歇导数的区别！",
        yue: "沿住每條直線去原點都平滑，但轉行拋物線即刻跳變——呢個就係 Gâteaux 同 Fréchet 嘅分別！",
      },
      biggerIdea: {
        summary: "Gateaux differentiability only checks flat straight-line slices through a point, whereas Fréchet differentiability demands a single linear map approximate the function uniformly in every small neighborhood.",
        formula: "‖f(x+h) − f(x) − Df(x)h‖ / ‖h‖ → 0  (Fréchet)",
        note: "On infinite-dimensional Banach spaces, this distinction governs calculus of variations and optimization!",
      },
      mount: (ctx) => mountFrechetVsGateaux(wrapCtx(ctx)),
    },
    {
      id: "lie-derivative-flow",
      tier: "ms",
      icon: "🌊",
      title: "Lie Derivative ℒ_X Y Flow Drag",
      prompt: "Drag flow time t — watch vector Y twist as X's flow carries it forward against local Y!",
      speech: {
        en: "Drag a vector field along another field's flow and measure how fast the transported arrow twists away!",
        fr: "Transporte un champ de vecteurs le long d'un flot et mesure son écart instantané : la dérivée de Lie !",
        zh: "让矢量 Y 顺着矢量场 X 的流线漂流，比较被推走的箭头与当地箭头的差异，这就是李导数！",
        yue: "俾向量 Y 順住 X 嘅流線漂流，比較漂移後嘅箭咀同當地箭咀嘅差異，呢個就係李導數！",
      },
      biggerIdea: {
        summary: "Without needing a metric or connection, a vector field X defines a flow Φₜ that drags any tensor or vector Y along. The instantaneous discrepancy at t = 0 is the Lie bracket [X, Y].",
        formula: "ℒ_X Y = lim_{t→0} [(Φ₋ₜ)_* Y − Y] / t = [X, Y]",
        note: "When [X, Y] = 0, the two flows commute — marching along X then Y lands on the exact same spot as Y then X!",
      },
      mount: (ctx) => mountLieDerivativeFlow(wrapCtx(ctx)),
    },
    {
      id: "forward-dual-numbers",
      tier: "ms",
      icon: "⚡",
      title: "Forward-Mode Dual Numbers (ε²=0)",
      prompt: "Drag input x — watch dual arithmetic a + bε compute both f(x) and exact f'(x) in one pass!",
      speech: {
        en: "Send a dual number carrying tiny epsilon through the arithmetic graph and get both value and exact derivative together!",
        fr: "Envoie un nombre dual avec epsilon au carré nul dans le graphe pour obtenir valeur et dérivée d'un seul coup !",
        zh: "把带有 ε²=0 的对偶数送入计算树，一次前向计算就同时吐出函数值和精确导数！",
        yue: "將帶有 ε²=0 嘅對偶數放入計算圖，行一次就同時計出數值同精確導數！",
      },
      biggerIdea: {
        summary: "Adjoining an algebraic infinitesimal ε with ε² = 0 implements the chain rule automatically: every smooth operation maps (a + bε) ↦ f(a) + f'(a)bε with zero finite-difference truncation error!",
        formula: "f(x + ε) = f(x) + f'(x) ε   (ε² = 0)",
        note: "Forward-mode AD shines when a function has few inputs and many outputs.",
      },
      mount: (ctx) => mountForwardDualNumbers(wrapCtx(ctx)),
    },
    {
      id: "reverse-autodiff-adjoint",
      tier: "ms",
      icon: "🔙",
      title: "Reverse-Mode Autodiff Adjoints",
      prompt: "Drag x₁ and x₂ — watch one backward adjoint sweep compute every partial derivative simultaneously!",
      speech: {
        en: "Flip to reverse adjoint mode and watch gradients flow backward from the loss to every input at once!",
        fr: "Passe en mode adjoint inverse et vois les gradients remonter vers toutes les entrées en une seule passe !",
        zh: "切换到反向伴随模式，一次反向传播就能同时算出输出对所有输入的偏导数！",
        yue: "切換到反向伴隨模式，行一次反向傳播就同時計晒所有輸入嘅偏導數！",
      },
      biggerIdea: {
        summary: "Reverse-mode autodiff (backpropagation) seeds v̄_L = 1 at the scalar loss and accumulates adjoints x̄ᵢ = ∂L/∂xᵢ backward across every branching node.",
        formula: "x̄ᵢ = Σ_{j ∈ children(i)} (∂vⱼ / ∂xᵢ) v̄ⱼ",
        note: "Notice how x₁ branches to both p = x₁x₂ and s = sin(x₁), so its adjoint adds both incoming paths!",
      },
      mount: (ctx) => mountReverseAutodiffAdjoint(wrapCtx(ctx)),
    },
    {
      id: "subdifferential-clarke",
      tier: "ms",
      icon: "📐",
      title: "Subdifferential Corners & Clarke",
      prompt: "Snap x₀ to the sharp corner of |x| or ReLU — see the whole fan of valid subgradient slopes!",
      speech: {
        en: "Slide onto the sharp corner of absolute value or ReLU and see how a whole fan of slopes supports the kink!",
        fr: "Glisse sur le coin pointu de la valeur absolue ou de ReLU et découvre tout l'éventail des sous-gradients !",
        zh: "滑到绝对值或 ReLU 的尖角处，看看一整扇满足支撑条件的可行斜率集合！",
        yue: "滑到絕對值或者 ReLU 嘅尖角位，睇下一整把扇形嘅可行次梯度斜率！",
      },
      biggerIdea: {
        summary: "Even where a convex function has a sharp kink and no classical derivative, its subdifferential ∂f(x₀) collects every slope g whose tangent line stays underneath f(x).",
        formula: "g ∈ ∂f(x₀)  ⟺  f(x) ≥ f(x₀) + g·(x − x₀)  ∀x",
        note: "Fermat's rule generalizes cleanly: x₀ minimizes convex f if and only if 0 ∈ ∂f(x₀)!",
      },
      mount: (ctx) => mountSubdifferentialClarke(wrapCtx(ctx)),
    },
  ]);
})();
