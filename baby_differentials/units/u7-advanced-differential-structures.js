/* Unit 7 (PhD): Jet Bundles, Kähler, Hodge, Cohomology & Gauge (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyDiffKit;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, callout } = K;

  // 7.1: Jet Bundles J² & Contact Planes
  function mountJetBundlesContact(ctx) {
    const svg = ctx.svg("Second-order jet bundle prolongation and contact form", "0 0 640 400");
    ctx.stage.append(svg);

    let x0 = 0.8;
    let pTilt = 1.0; // chosen contact slope p (true slope is cos(x0))

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => 320 + x * 90;
    const toPy = (y) => 200 - y * 86;

    const hX = ctx.handle(handleLayer, toPx(x0), toPy(Math.sin(x0)), {
      color: "#0f6e56",
      r: 12,
      hitR: 24,
      label: "x₀",
      attrs: { "aria-label": "Drag base point x0 along curve" },
      onDrag: {
        onMove: (px) => {
          x0 = clamp(Math.round(((px - 320) / 90) * 20) / 20, -2.2, 2.2);
          ctx.sfx.tone(240 + Math.abs(x0) * 50, 0.05);
          render();
        },
      },
    });

    const hP = ctx.handle(handleLayer, 320 + pTilt * 110, 344, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "p",
      pulse: true,
      attrs: { "aria-label": "Drag jet slope coordinate p" },
      onDrag: {
        onMove: (px) => {
          pTilt = clamp(Math.round(((px - 320) / 110) * 20) / 20, -1.5, 1.5);
          ctx.sfx.tone(300 + pTilt * 60, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 56, y: 38, width: 528, height: 280, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const xv = -2.4 + (i / 80) * 4.8;
        pts.push([toPx(xv), toPy(Math.sin(xv))]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });

      const y0 = Math.sin(x0);
      const trueP = Math.cos(x0);
      const trueQ = -Math.sin(x0);
      const contactErr = Math.abs(trueP - pTilt);

      // Draw candidate contact plane line with slope pTilt vs true 2-jet parabola
      const jetPts = [];
      for (let i = -20; i <= 20; i++) {
        const dx = i * 0.05;
        jetPts.push([toPx(x0 + dx), toPy(y0 + pTilt * dx + 0.5 * trueQ * dx * dx)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(jetPts), fill: "none", stroke: contactErr < 0.06 ? "var(--d-mint)" : "var(--d-amber)", "stroke-width": 3.5, "stroke-dasharray": "6 4" });
      ctx.shape(layer, "line", { x1: toPx(x0 - 0.9), y1: toPy(y0 - pTilt * 0.9), x2: toPx(x0 + 0.9), y2: toPy(y0 + pTilt * 0.9), stroke: "var(--d-amber)", "stroke-width": 3.5 });

      callout(ctx, layer, 182, 64, `2-Jet (x, y, p, q)`, { fontSize: 13, color: "var(--d-mint-ink)" });
      callout(ctx, layer, 474, 64, `Contact θ = dy − p dx = ${fmt(trueP - pTilt, 2)} dx`, { fontSize: 12, color: contactErr < 0.06 ? "var(--d-mint-ink)" : "var(--d-red-ink)" });

      ctx.shape(layer, "line", { x1: 140, y1: 344, x2: 500, y2: 344, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hX, toPx(x0), toPy(y0));
      moveHandle(hP, 320 + pTilt * 110, 344);

      ctx.status(contactErr < 0.06 ? "✨ Holonomic lift! θ = dy − p dx = 0 locks the jet tangent onto j²f!" : "Drag slope p to match f'(x₀) and annihilate contact form θ = dy − p dx!", contactErr < 0.06 ? "good" : "");
      addReadout(ctx, [
        ["Base (x₀, y₀)", `(${fmt(x0, 2)}, ${fmt(y0, 2)})`, "var(--d-mint-ink)"],
        ["Jet Slope p", fmt(pTilt, 2), "var(--d-amber-ink)"],
        ["True f'(x₀)", fmt(trueP, 2), "var(--d-sky-ink)"],
        ["Curvature q = f''", fmt(trueQ, 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Snap Contact θ = 0", () => { pTilt = Math.round(Math.cos(x0) * 20) / 20; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Tilt Off-Contact", () => { pTilt = -0.9; ctx.sfx.pop(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 7.2: Kähler Differentials Ω¹_{A/k}
  function mountKahlerDifferentials(ctx) {
    const svg = ctx.svg("Kahler algebraic differentials on smooth and singular curves", "0 0 640 400");
    ctx.stage.append(svg);

    let curve = "smooth"; // smooth: y^2 = x^3 + 1 | cusp: y^2 = x^3
    let t = 0.7;

    const ox = 300;
    const oy = 200;
    const sc = 86;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hT = ctx.handle(handleLayer, 320 + t * 130, 344, {
      color: "#d97706",
      r: 13,
      hitR: 24,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Slide point P along algebraic curve" },
      onDrag: {
        onMove: (px) => {
          t = clamp(Math.round(((px - 320) / 130) * 20) / 20, -1.15, 1.15);
          ctx.sfx.tone(240 + Math.abs(t) * 90, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 56, y: 38, width: 528, height: 280, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(layer, "line", { x1: 68, y1: oy, x2: 572, y2: oy, stroke: "var(--d-line)", "stroke-width": 1.4 });
      ctx.shape(layer, "line", { x1: ox, y1: 48, x2: ox, y2: 310, stroke: "var(--d-line)", "stroke-width": 1.4 });

      const topPts = [];
      const botPts = [];
      const xStart = curve === "smooth" ? -1.0 : 0.0;
      for (let i = 0; i <= 70; i++) {
        const xv = xStart + (i / 70) * (1.35 - xStart);
        const rhs = curve === "smooth" ? xv * xv * xv + 1 : xv * xv * xv;
        const yv = Math.sqrt(Math.max(0, rhs));
        topPts.push([ox + xv * sc, clamp(oy - yv * sc, 44, 312)]);
        botPts.push([ox + xv * sc, clamp(oy + yv * sc, 44, 312)]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(topPts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });
      ctx.shape(layer, "path", { d: pathFromPoints(botPts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });

      let x, y, dFdx, dFdy;
      if (curve === "smooth") {
        x = t * 1.0 + 0.1;
        y = Math.sqrt(Math.max(0.001, x * x * x + 1)) * (t >= 0 ? 1 : 1);
        if (t < -0.5) { x = -0.9 + (t + 1.15) * 1.2; y = Math.sqrt(Math.max(0, x * x * x + 1)); }
        dFdx = -3 * x * x;
        dFdy = 2 * y;
      } else {
        x = t * t;
        y = t * t * t;
        dFdx = -3 * x * x;
        dFdy = 2 * y;
      }

      const px = ox + x * sc;
      const py = oy - y * sc;
      const singular = Math.hypot(dFdx, dFdy) < 0.08;

      if (!singular) {
        const len = Math.hypot(dFdy, -dFdx) || 1;
        const tx = dFdy / len;
        const ty = -dFdx / len;
        ctx.shape(layer, "line", { x1: px - tx * 70, y1: py + ty * 70, x2: px + tx * 70, y2: py - ty * 70, stroke: "var(--d-amber)", "stroke-width": 4 });
      } else {
        ctx.shape(layer, "circle", { cx: px, cy: py, r: 14, fill: "var(--d-red-soft)", stroke: "var(--d-red)", "stroke-width": 3 });
      }
      ctx.shape(layer, "circle", { cx: px, cy: py, r: 6.5, fill: singular ? "var(--d-red)" : "var(--d-amber)" });

      callout(ctx, layer, 174, 64, curve === "smooth" ? "Smooth: y² = x³ + 1" : "Cusp: y² = x³", { fontSize: 13, color: "var(--d-mint-ink)" });
      callout(ctx, layer, 474, 64, singular ? "dim Ω¹|₀ = 2 (Singular Cusp!)" : "dim Ω¹|_P = 1 (Free)", { fontSize: 12.5, color: singular ? "var(--d-red-ink)" : "var(--d-sky-ink)" });

      ctx.shape(layer, "line", { x1: 140, y1: 344, x2: 500, y2: 344, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hT, 320 + t * 130, 344);

      ctx.status(
        singular
          ? "⚡ At cusp (0,0), 2y dy − 3x² dx = 0 vanishes identically — Kähler cotangent space jumps to dimension 2!"
          : `Algebraic relation ${fmt(dFdy, 2)} dy + ${fmt(dFdx, 2)} dx = 0 leaves a 1D tangent line!`,
        singular ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Point (x, y)", `(${fmt(x, 2)}, ${fmt(y, 2)})`, "var(--d-mint-ink)"],
        ["Relation dF", `${fmt(dFdx, 2)} dx + ${fmt(dFdy, 2)} dy = 0`],
        ["Cotangent Fiber Ω¹", singular ? "2D (dx, dy free!)" : "1D (Smooth)", singular ? "var(--d-red-ink)" : "var(--d-sky-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "smooth", label: "Smooth y²=x³+1" },
          { value: "cusp", label: "Cusp y²=x³" },
        ],
        curve,
        (v) => { curve = v; t = v === "cusp" ? 0.0 : 0.7; ctx.sfx.pop(); render(); },
      ),
      ctx.btn("Inspect Origin Cusp", () => { curve = "cusp"; t = 0.0; ctx.sfx.whoosh(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 7.3: Hodge Star ⋆ & Codifferential δ
  function mountHodgeStarCodifferential(ctx) {
    const svg = ctx.svg("Hodge star 90-degree rotation and codifferential divergence", "0 0 640 400");
    ctx.stage.append(svg);

    let useStar = false;
    let vx = 1.6;
    let vy = 0.8;

    const ox = 250;
    const oy = 200;
    const sc = 64;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hV = ctx.handle(handleLayer, ox + vx * sc, oy - vy * sc, {
      color: "#0284c7",
      r: 13,
      hitR: 24,
      label: "ω",
      pulse: true,
      attrs: { "aria-label": "Drag 1-form vector components" },
      onDrag: {
        onMove: (px, py) => {
          vx = clamp(Math.round(((px - ox) / sc) * 10) / 10, -2.0, 2.2);
          vy = clamp(Math.round(((oy - py) / sc) * 10) / 10, -1.8, 1.8);
          ctx.sfx.tone(240 + Math.hypot(vx, vy) * 60, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 44, y: 36, width: 412, height: 328, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(layer, "line", { x1: 56, y1: oy, x2: 444, y2: oy, stroke: "var(--d-line)", "stroke-width": 1.4 });
      ctx.shape(layer, "line", { x1: ox, y1: 48, x2: ox, y2: 352, stroke: "var(--d-line)", "stroke-width": 1.4 });

      // ⋆(a dx + b dy) = -b dx + a dy (90° CCW dual)
      const sx = -vy;
      const sy = vx;

      ctx.shape(layer, "line", { x1: ox, y1: oy, x2: ox + vx * sc, y2: oy - vy * sc, stroke: "var(--d-sky)", "stroke-width": 4.5, "stroke-linecap": "round" });
      if (useStar) {
        ctx.shape(layer, "line", { x1: ox, y1: oy, x2: ox + sx * sc, y2: oy - sy * sc, stroke: "var(--d-amber)", "stroke-width": 4.5, "stroke-linecap": "round" });
        callout(ctx, layer, ox + sx * sc, oy - sy * sc - 18, "⋆ω", { fontSize: 13, color: "var(--d-amber-ink)" });
      }

      // Right operator card showing Hodge Laplacian Δ = dδ + δd
      ctx.shape(layer, "rect", { x: 472, y: 36, width: 128, height: 328, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });
      ctx.shape(layer, "text", { x: 536, y: 74, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--d-mint-ink)" }, "Hodge Rules");
      ctx.shape(layer, "text", { x: 536, y: 122, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--d-sky-ink)" }, "⋆dx = dy");
      ctx.shape(layer, "text", { x: 536, y: 154, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--d-amber-ink)" }, "⋆dy = −dx");
      ctx.shape(layer, "text", { x: 536, y: 196, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--d-muted)" }, "⋆⋆ω = −ω");
      ctx.shape(layer, "text", { x: 536, y: 244, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--d-violet-ink)" }, "δ = −⋆d⋆");
      ctx.shape(layer, "text", { x: 536, y: 280, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "var(--d-muted)" }, "δ(Pdx+Qdy)");
      ctx.shape(layer, "text", { x: 536, y: 302, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--d-ink)" }, "= −(Pₓ + Qᵧ)");

      moveHandle(hV, ox + vx * sc, oy - vy * sc);

      ctx.status(useStar ? "✴️ Hodge star ⋆ rotates 1-forms 90° so δ = −⋆d⋆ computes divergence!" : "Tap Apply Hodge ⋆ to rotate ω into its orthogonal dual ⋆ω!");
      addReadout(ctx, [
        ["1-Form ω", `${fmt(vx, 1)}dx + ${fmt(vy, 1)}dy`, "var(--d-sky-ink)"],
        ["Hodge Dual ⋆ω", `${fmt(sx, 1)}dx + ${fmt(sy, 1)}dy`, "var(--d-amber-ink)"],
        ["Inner Prod ω∧⋆ω", `${fmt(vx * vx + vy * vy, 2)} dx∧dy`, "var(--d-mint-ink)"],
        ["Codifferential δ", "Adjoint of d (−div)", "var(--d-violet-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn(useStar ? "Hide ⋆ω" : "✴️ Apply Hodge ⋆", () => { useStar = !useStar; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("90° Rotate ω → ⋆ω", () => { const nvx = -vy; vy = vx; vx = nvx; useStar = true; ctx.sfx.whoosh(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  // 7.4: de Rham Cohomology H¹_{dR} Holes
  function mountDeRhamCohomologyHoles(ctx) {
    const svg = ctx.svg("de Rham cohomology Betti number counting independent holes", "0 0 640 400");
    ctx.stage.append(svg);

    let holes = [true, false]; // hole A at (-1.1, 0), hole B at (1.1, 0)
    let loopMode = "A"; // A | B | both

    const ox = 320;
    const oy = 200;
    const sc = 82;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 52, y: 38, width: 536, height: 320, rx: 16, fill: "var(--d-card)", stroke: "var(--d-line)" });

      const holePos = [[-1.1, 0], [1.1, 0]];
      const betti = (holes[0] ? 1 : 0) + (holes[1] ? 1 : 0);

      holePos.forEach(([hx, hy], idx) => {
        const px = ox + hx * sc;
        const py = oy - hy * sc;
        const active = holes[idx];
        ctx.shape(layer, "circle", {
          cx: px,
          cy: py,
          r: 22,
          fill: active ? "var(--d-red-soft)" : "var(--d-panel)",
          stroke: active ? "var(--d-red)" : "var(--d-line)",
          "stroke-width": 3,
          "stroke-dasharray": active ? null : "4 4",
        });
        ctx.shape(layer, "text", { x: px, y: py + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: active ? "var(--d-red-ink)" : "var(--d-muted)" }, active ? `Hole ${idx + 1}` : "Filled");
      });

      // Draw loop gamma
      let lx = ox, ly = oy, rx = 180, ry = 94;
      let p1 = 0, p2 = 0;
      if (loopMode === "A") { lx = ox - 1.1 * sc; rx = 68; ry = 68; p1 = holes[0] ? 1 : 0; }
      else if (loopMode === "B") { lx = ox + 1.1 * sc; rx = 68; ry = 68; p2 = holes[1] ? 1 : 0; }
      else { lx = ox; rx = 186; ry = 88; p1 = holes[0] ? 1 : 0; p2 = holes[1] ? 1 : 0; }

      ctx.shape(layer, "ellipse", { cx: lx, cy: ly, rx, ry, fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });
      callout(ctx, layer, 178, 64, `Betti b₁ = dim H¹ = ${betti}`, { fontSize: 13.5, color: "var(--d-mint-ink)" });
      callout(ctx, layer, 474, 64, `Periods: (${(p1 * 6.28).toFixed(2)}, ${(p2 * 6.28).toFixed(2)})`, { fontSize: 12.5, color: "var(--d-sky-ink)" });

      ctx.status(
        betti === 0
          ? "No holes! H¹ = 0 — every closed loop is contractible and every closed 1-form is exact!"
          : `With ${betti} hole${betti > 1 ? "s" : ""}, H¹ ≅ ℝ^${betti}: independent winding periods classify closed 1-forms!`,
        betti === 0 ? "good" : "",
      );
      addReadout(ctx, [
        ["Active Holes", String(betti), "var(--d-red-ink)"],
        ["dim H¹_{dR}", String(betti), "var(--d-mint-ink)"],
        ["∮_γ ω₁ (Hole 1)", `${fmt(p1 * 2 * Math.PI, 2)}`, "var(--d-sky-ink)"],
        ["∮_γ ω₂ (Hole 2)", `${fmt(p2 * 2 * Math.PI, 2)}`, "var(--d-amber-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn(holes[0] ? "Fill Hole 1" : "Punch Hole 1", () => { holes[0] = !holes[0]; ctx.sfx.pop(); render(); }, { className: "diff-btn-amber" }),
      ctx.btn(holes[1] ? "Fill Hole 2" : "Punch Hole 2", () => { holes[1] = !holes[1]; ctx.sfx.pop(); render(); }, { className: "diff-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "A", label: "Loop Hole 1" },
          { value: "B", label: "Loop Hole 2" },
          { value: "both", label: "Wrap Both" },
        ],
        loopMode,
        (v) => { loopMode = v; ctx.sfx.chime(); render(); },
      ),
    ]);

    render();
  }

  // 7.5: Weak & Distribution Derivatives (Dirac δ)
  function mountWeakDiracDerivatives(ctx) {
    const svg = ctx.svg("Mollified step converging weakly to Dirac delta distribution", "0 0 640 400");
    ctx.stage.append(svg);

    let eps = 0.5;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hEps = ctx.handle(handleLayer, 140 + eps * 320, 344, {
      color: "#dc2626",
      r: 13,
      hitR: 24,
      label: "ε",
      pulse: true,
      attrs: { "aria-label": "Drag smoothing width epsilon toward zero" },
      onDrag: {
        onMove: (px) => {
          eps = clamp(Math.round(((px - 140) / 320) * 20) / 20, 0.08, 0.9);
          ctx.sfx.tone(440 - eps * 180, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 56, y: 38, width: 528, height: 280, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      const toPx = (x) => 320 + x * 105;
      const toPy = (y) => 286 - y * 48;

      const stepPts = [];
      const derivPts = [];
      let area = 0;
      const N = 120;
      const dx = 4.6 / N;
      for (let i = 0; i <= N; i++) {
        const xv = -2.3 + i * dx;
        const u = xv / eps;
        const H = 0.5 * (1 + Math.tanh(u));
        const dH = (0.5 / eps) * (1 / Math.cosh(clamp(u, -12, 12)) ** 2);
        if (i < N) area += dH * dx;
        stepPts.push([toPx(xv), toPy(H)]);
        derivPts.push([toPx(xv), clamp(toPy(dH), 46, 286)]);
      }

      ctx.shape(layer, "path", { d: pathFromPoints(stepPts), fill: "none", stroke: "var(--d-sky)", "stroke-width": 3.5 });
      ctx.shape(layer, "path", { d: pathFromPoints(derivPts), fill: "none", stroke: "var(--d-red)", "stroke-width": 4 });

      const peak = 0.5 / eps;
      callout(ctx, layer, 174, 64, "Blue: Smooth Step H_ε(x)", { fontSize: 12.5, color: "var(--d-sky-ink)" });
      callout(ctx, layer, 474, 64, `Red: Peak = ${fmt(peak, 2)} · Area = ${fmt(area, 2)}`, { fontSize: 12.5, color: "var(--d-red-ink)" });

      ctx.shape(layer, "line", { x1: 140, y1: 344, x2: 430, y2: 344, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hEps, 140 + eps * 320, 344);

      ctx.status(`As ε → 0, peak soars to ${fmt(peak, 2)} while total area stays ${fmt(area, 2)} = 1: weak derivative H' = δ₀!`);
      addReadout(ctx, [
        ["Width ε", fmt(eps, 2), "var(--d-amber-ink)"],
        ["Spike Height ½/ε", fmt(peak, 2), "var(--d-red-ink)"],
        ["Integral ∫ H'_ε dx", fmt(area, 3), "var(--d-mint-ink)"],
        ["Weak Limit ⟨H', φ⟩", "φ(0) = ⟨δ₀, φ⟩"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Sharpen ε = 0.10", () => { eps = 0.1; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Smooth ε = 0.75", () => { eps = 0.75; ctx.sfx.pop(); render(); }, { className: "diff-btn-sky" }),
    ]);

    render();
  }

  // 7.6: Wasserstein Otto Calculus
  function mountWassersteinOttoCalculus(ctx) {
    const svg = ctx.svg("Wasserstein optimal transport geodesic and velocity potential", "0 0 640 400");
    ctx.stage.append(svg);

    let t = 0.4;
    let sigma1 = 0.8;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hT = ctx.handle(handleLayer, 140 + t * 360, 344, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag transport time t between source and target" },
      onDrag: {
        onMove: (px) => {
          t = clamp(Math.round(((px - 140) / 360) * 20) / 20, 0, 1);
          ctx.sfx.tone(240 + t * 120, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 56, y: 38, width: 528, height: 280, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      // McCann displacement interpolation between N(-1.2, 0.45^2) and N(+1.2, sigma1^2)
      const mu0 = -1.2;
      const s0 = 0.45;
      const mu1 = 1.2;
      const muT = (1 - t) * mu0 + t * mu1;
      const sT = (1 - t) * s0 + t * sigma1;
      const w2Sq = Math.pow(mu1 - mu0, 2) + Math.pow(sigma1 - s0, 2);

      const toPx = (x) => 320 + x * 96;
      const toPy = (y) => 286 - y * 190;

      const drawGauss = (mu, s, col, dash = null) => {
        const pts = [];
        for (let i = 0; i <= 90; i++) {
          const xv = -2.6 + (i / 90) * 5.2;
          const pdf = Math.exp(-0.5 * Math.pow((xv - mu) / s, 2)) / (s * Math.sqrt(2 * Math.PI));
          pts.push([toPx(xv), clamp(toPy(pdf), 46, 286)]);
        }
        ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: col, "stroke-width": dash ? 2.2 : 4, "stroke-dasharray": dash });
      };

      drawGauss(mu0, s0, "var(--d-line)", "5 4");
      drawGauss(mu1, sigma1, "var(--d-line)", "5 4");
      drawGauss(muT, sT, "var(--d-mint)");

      callout(ctx, layer, 174, 64, `W₂² = ${fmt(w2Sq, 2)}`, { fontSize: 13, color: "var(--d-sky-ink)" });
      callout(ctx, layer, 474, 64, `ρ_t: μ=${fmt(muT, 2)}, σ=${fmt(sT, 2)}`, { fontSize: 12.5, color: "var(--d-mint-ink)" });

      ctx.shape(layer, "line", { x1: 140, y1: 344, x2: 500, y2: 344, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hT, 140 + t * 360, 344);

      ctx.status(`Otto tangent vector ∂ₜρ = −∇·(ρ∇Φ) slides mass smoothly along Wasserstein-2 geodesics!`);
      addReadout(ctx, [
        ["Transport Time t", fmt(t, 2), "var(--d-mint-ink)"],
        ["Mean μ(t)", fmt(muT, 2), "var(--d-sky-ink)"],
        ["Spread σ(t)", fmt(sT, 2), "var(--d-amber-ink)"],
        ["W₂² Action Cost", fmt(w2Sq, 3)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.45", label: "Equal Width" },
          { value: "0.8", label: "Spread Out" },
        ],
        String(sigma1),
        (v) => { sigma1 = Number(v); ctx.sfx.pop(); render(); },
      ),
      ctx.btn("Midpoint t=0.5", () => { t = 0.5; ctx.sfx.chime(); render(); }, { primary: true }),
    ]);

    render();
  }

  // 7.7: Gauge Covariant Derivative d_A = d + A
  function mountGaugeCovariantDa(ctx) {
    const svg = ctx.svg("U(1) local gauge transformation preserving covariant derivative", "0 0 640 400");
    ctx.stage.append(svg);

    let gaugeRot = 0.6;
    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hG = ctx.handle(handleLayer, 320 + gaugeRot * 110, 344, {
      color: "#6d28d9",
      r: 13,
      hitR: 24,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag local gauge twist theta" },
      onDrag: {
        onMove: (px) => {
          gaugeRot = clamp(Math.round(((px - 320) / 110) * 20) / 20, -1.5, 1.5);
          ctx.sfx.tone(260 + Math.abs(gaugeRot) * 70, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 52, y: 38, width: 536, height: 280, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      // 5 fiber phase dials along x = -2..2
      const A0 = 0.5; // base connection
      const Aprime = A0 - gaugeRot; // transformed connection A' = A - dθ/dx
      for (let i = 0; i < 5; i++) {
        const xv = -1.6 + i * 0.8;
        const cx = 128 + i * 96;
        const cy = 188;
        const phase = 0.4 * xv + gaugeRot * xv;
        ctx.shape(layer, "circle", { cx, cy, r: 34, fill: "var(--d-panel)", stroke: "var(--d-violet)", "stroke-width": 2.5 });
        ctx.shape(layer, "line", { x1: cx, y1: cy, x2: cx + Math.cos(phase) * 28, y2: cy - Math.sin(phase) * 28, stroke: "var(--d-amber)", "stroke-width": 4, "stroke-linecap": "round" });
        ctx.shape(layer, "text", { x: cx, y: cy + 54, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--d-muted)" }, `x=${fmt(xv, 1)}`);
      }

      // Covariant derivative norm |d_A s| stays invariant!
      const covDerivMag = 0.9; // |(0.4 + A0)|
      callout(ctx, layer, 174, 66, `Gauge Twist dθ = ${fmt(gaugeRot, 2)}`, { fontSize: 12.5, color: "var(--d-violet-ink)" });
      callout(ctx, layer, 474, 66, `A' = A − dθ = ${fmt(Aprime, 2)}`, { fontSize: 12.5, color: "var(--d-amber-ink)" });

      ctx.shape(layer, "line", { x1: 140, y1: 344, x2: 500, y2: 344, stroke: "var(--d-line)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hG, 320 + gaugeRot * 110, 344);

      ctx.status(`Spinning local phases by θ(x) shifts ∂_x s, yet A' = A − dθ cancels it so |d_A s| = ${fmt(covDerivMag, 2)} stays invariant!`);
      addReadout(ctx, [
        ["Phase Twist dθ/dx", fmt(gaugeRot, 2), "var(--d-violet-ink)"],
        ["Connection A'", fmt(Aprime, 2), "var(--d-amber-ink)"],
        ["Covariant |d_A s|", fmt(covDerivMag, 2), "var(--d-mint-ink)"],
        ["Gauge Invariant?", "Yes (Exact!)", "var(--d-mint-ink)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Zero Gauge (θ=0)", () => { gaugeRot = 0; ctx.sfx.chime(); render(); }, { primary: true }),
      ctx.btn("Twist θ = +1.2", () => { gaugeRot = 1.2; ctx.sfx.pop(); render(); }, { className: "diff-btn-violet" }),
    ]);

    render();
  }

  // 7.8: Radon-Nikodym Measure Derivative
  function mountRadonNikodymDerivative(ctx) {
    const svg = ctx.svg("Radon-Nikodym measure density ratio over shrinking interval", "0 0 640 400");
    ctx.stage.append(svg);

    let x0 = 0.2;
    let halfW = 0.45;
    let hasAtom = true;

    const layer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const toPx = (x) => 320 + x * 105;
    const toPy = (y) => 286 - y * 70;

    const hX = ctx.handle(handleLayer, toPx(x0), 286, {
      color: "#0f6e56",
      r: 13,
      hitR: 24,
      label: "x",
      pulse: true,
      attrs: { "aria-label": "Drag probe interval center x" },
      onDrag: {
        onMove: (px) => {
          x0 = clamp(Math.round(((px - 320) / 105) * 20) / 20, -1.8, 1.8);
          ctx.sfx.tone(240 + Math.abs(x0) * 60, 0.05);
          render();
        },
      },
    });

    function render() {
      layer.replaceChildren();
      ctx.shape(layer, "rect", { x: 56, y: 38, width: 528, height: 280, rx: 14, fill: "var(--d-card)", stroke: "var(--d-line)" });

      // Smooth Lebesgue density f(x) = 1.2 * exp(-0.4 x^2) + optional Dirac atom 0.8 at x = 0.8
      const f = (x) => 1.2 * Math.exp(-0.4 * x * x);
      const atomX = 0.8;
      const atomMass = hasAtom ? 0.8 : 0;

      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const xv = -2.2 + (i / 80) * 4.4;
        pts.push([toPx(xv), toPy(f(xv))]);
      }
      ctx.shape(layer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--d-mint)", "stroke-width": 4 });

      if (hasAtom) {
        const ax = toPx(atomX);
        ctx.shape(layer, "line", { x1: ax, y1: 286, x2: ax, y2: 112, stroke: "var(--d-red)", "stroke-width": 4 });
        ctx.shape(layer, "circle", { cx: ax, cy: 112, r: 6, fill: "var(--d-red)" });
      }

      // Interval B = [x0 - halfW, x0 + halfW]
      const xL = x0 - halfW;
      const xR = x0 + halfW;
      ctx.shape(layer, "rect", {
        x: toPx(xL),
        y: 52,
        width: toPx(xR) - toPx(xL),
        height: 234,
        fill: "var(--d-sky-soft)",
        "fill-opacity": 0.35,
        stroke: "var(--d-sky)",
        "stroke-width": 2,
      });

      // Integrate f over [xL, xR]
      let nuB = 0;
      const M = 40;
      const dx = (2 * halfW) / M;
      for (let i = 0; i < M; i++) nuB += f(xL + (i + 0.5) * dx) * dx;
      const hitsAtom = hasAtom && atomX >= xL && atomX <= xR;
      if (hitsAtom) nuB += atomMass;
      const muB = 2 * halfW;
      const ratio = safeDiv(nuB, muB, 0);

      callout(ctx, layer, 174, 64, `μ(B) = ${fmt(muB, 2)} · ν(B) = ${fmt(nuB, 2)}`, { fontSize: 12.5, color: "var(--d-sky-ink)" });
      callout(ctx, layer, 474, 64, `Ratio ν(B)/μ(B) = ${fmt(ratio, 2)}`, { fontSize: 12.5, color: hitsAtom ? "var(--d-red-ink)" : "var(--d-mint-ink)" });

      moveHandle(hX, toPx(x0), 286);

      ctx.status(
        hitsAtom
          ? `⚡ Interval covers the Dirac atom at x=0.8! Shrinking B blows ν(B)/μ(B) → ∞ (singular part ν_s ⊥ μ)!`
          : `Smooth region (ν ≪ μ): shrinking B converges ν(B)/μ(B) → dν/dμ = ${fmt(f(x0), 2)}!`,
        hitsAtom ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Center x, Width 2r", `${fmt(x0, 2)}, ${fmt(muB, 2)}`, "var(--d-sky-ink)"],
        ["Ratio ν(B)/μ(B)", fmt(ratio, 3), hitsAtom ? "var(--d-red-ink)" : "var(--d-mint-ink)"],
        ["Density dν/dμ(x)", fmt(f(x0), 3), "var(--d-mint-ink)"],
        ["Singular Atom?", hitsAtom ? "Yes (Blows up!)" : "Abs. Continuous"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "0.45", label: "Wide B" },
          { value: "0.15", label: "Tiny B" },
        ],
        String(halfW),
        (v) => { halfW = Number(v); ctx.sfx.pop(); render(); },
      ),
      ctx.btn(hasAtom ? "Remove Dirac Atom" : "Add Dirac Atom", () => { hasAtom = !hasAtom; ctx.sfx.whoosh(); render(); }, { className: "diff-btn-amber" }),
    ]);

    render();
  }

  S.registerUnit("differentials", "u7-advanced-differential-structures", [
    {
      id: "jet-bundles-contact",
      tier: "phd",
      icon: "✈️",
      title: "Jet Bundles J² & Contact Planes",
      prompt: "Slide x₀ and tilt jet slope p — satisfy contact condition θ = dy − p dx = 0 to lift the curve!",
      speech: {
        en: "Adjust the tangent slope coordinate p in jet space until the contact form vanishes along the lifted curve!",
        fr: "Ajuste la pente p dans l'espace des jets jusqu'à annuler la forme de contact le long du relèvement !",
        zh: "在射流丛坐标 (x, y, p, q) 中调节斜率 p，使接触形式 dy − p dx 归零！",
        yue: "喺射流叢入面調較斜率 p，令接觸形式 dy − p dx 等於零！",
      },
      biggerIdea: {
        summary: "The k-jet bundle Jᵏ(M, N) packages a point together with all its derivatives up to order k. Holonomic sections satisfy the Cartan contact forms θ = dy − p dx = 0.",
        formula: "θ = dy − p dx = 0,   θ₁ = dp − q dx = 0",
        note: "Contact geometry treats differential equations as submanifolds of Jᵏ intersected with the contact distribution!",
      },
      mount: (ctx) => mountJetBundlesContact(wrapCtx(ctx)),
    },
    {
      id: "kahler-differentials",
      tier: "phd",
      icon: "💎",
      title: "Kähler Differentials Ω¹_{A/k}",
      prompt: "Switch Smooth vs Cusp y² = x³ — drag P to (0,0) and watch algebraic cotangent dimension jump!",
      speech: {
        en: "Slide along an algebraic curve into a sharp cusp and watch Kähler's algebraic differential space jump in dimension!",
        fr: "Glisse vers le point de rebroussement et observe le module des différentielles de Kähler sauter en dimension !",
        zh: "沿着代数曲线滑向尖点，观察纯代数定义的凯勒微分模 Ω¹ 维度如何从 1 跳到 2！",
        yue: "沿住代數曲線滑去尖點，睇下 Kähler 微分模 Ω¹ 嘅維度點樣由 1 跳去 2！",
      },
      biggerIdea: {
        summary: "Without limits or topology, Kähler differentials Ω¹_{A/k} define differentials purely algebraically via Leibniz rules modulo dF = 0. At a singular cusp (0, 0), d(y² − x³) = 0 imposes no constraint!",
        formula: "Ω¹_{A/k} = (A dx ⊕ A dy) / ⟨Fₓ dx + Fᵧ dy⟩",
        note: "Detecting singularities via rank jumps of Ω¹ is a cornerstone of algebraic geometry!",
      },
      mount: (ctx) => mountKahlerDifferentials(wrapCtx(ctx)),
    },
    {
      id: "hodge-star-codifferential",
      tier: "phd",
      icon: "✴️",
      title: "Hodge Star ⋆ & Codifferential δ",
      prompt: "Drag 1-form ω and apply Hodge star ⋆ — see how ⋆ rotates forms 90° to turn d into divergence δ!",
      speech: {
        en: "Apply the Hodge star to rotate a one-form ninety degrees and build the adjoint codifferential operator!",
        fr: "Applique l'étoile de Hodge pour faire tourner une 1-forme de 90 degrés et former la codifférentielle !",
        zh: "利用霍奇星号算子 ⋆ 将 1-形式旋转 90 度，从而由外微分 d 构造出散度伴随算子 δ！",
        yue: "用霍奇星號 ⋆ 將 1-形式旋轉 90 度，從外微分 d 構造出伴隨餘微分算子 δ！",
      },
      biggerIdea: {
        summary: "On an oriented Riemannian n-manifold, the Hodge star ⋆ maps k-forms to (n−k)-forms. Conjugating d by ⋆ yields the codifferential δ = ±⋆d⋆ and the Hodge Laplacian Δ = dδ + δd.",
        formula: "⋆(P dx + Q dy) = −Q dx + P dy,   δ = −⋆d⋆",
        note: "Harmonic forms satisfy Δω = 0 (both dω = 0 and δω = 0), representing each cohomology class uniquely!",
      },
      mount: (ctx) => mountHodgeStarCodifferential(wrapCtx(ctx)),
    },
    {
      id: "de-rham-cohomology-holes",
      tier: "phd",
      icon: "🍩",
      title: "de Rham Cohomology H¹_{dR} Holes",
      prompt: "Punch or fill holes in the plane and wrap loops — watch Betti number dim H¹ count topological holes!",
      speech: {
        en: "Punch holes in the plane and measure how many independent closed-form loops exist in de Rham cohomology!",
        fr: "Perce des trous dans le plan et compte les classes indépendantes dans la cohomologie de de Rham !",
        zh: "在平面上打孔或补洞，用一阶德拉姆上同调群的维数来数清平面究竟有几个洞！",
        yue: "喺平面上面開窿或者補返個窿，睇下 de Rham 上同調維度點樣數出有幾多個窿！",
      },
      biggerIdea: {
        summary: "De Rham's theorem bridges calculus and topology: closed 1-forms modulo exact 1-forms form a vector space H¹_{dR}(M) whose dimension equals the number of independent 1D holes!",
        formula: "H¹_{dR}(M) = ker(d¹) / im(d⁰) ≅ ℝ^{b₁}",
        note: "Punching 2 holes creates 2 independent angle-winding classes with b₁ = 2.",
      },
      mount: (ctx) => mountDeRhamCohomologyHoles(wrapCtx(ctx)),
    },
    {
      id: "weak-dirac-derivatives",
      tier: "phd",
      icon: "🔔",
      title: "Weak & Distribution Derivatives",
      prompt: "Shrink smoothing width ε toward 0 — watch the classical derivative spike into a Dirac δ impulse!",
      speech: {
        en: "Shrink the smoothing width toward zero and watch a step's derivative sharpen into a Dirac delta spike!",
        fr: "Rétrécis la largeur de lissage vers zéro et vois la dérivée se concentrer en un pic de Dirac !",
        zh: "把光滑阶跃函数的过渡宽度 ε 缩向零，看导数如何凝聚成面积为 1 的狄拉克 δ 脉冲！",
        yue: "將平滑階躍函數嘅寬度 ε 縮細，睇下導數點樣變成面積保持 1 嘅狄拉克 δ 脈衝！",
      },
      biggerIdea: {
        summary: "By integrating by parts against smooth compactly supported test functions φ, distributions inherit derivatives of all orders: ⟨T', φ⟩ = −⟨T, φ'⟩.",
        formula: "⟨H', φ⟩ = −∫₀^∞ φ'(x) dx = φ(0) = ⟨δ₀, φ⟩",
        note: "Even functions with jump discontinuities become infinitely differentiable in the weak sense!",
      },
      mount: (ctx) => mountWeakDiracDerivatives(wrapCtx(ctx)),
    },
    {
      id: "wasserstein-otto-calculus",
      tier: "phd",
      icon: "🏜️",
      title: "Wasserstein Otto Calculus",
      prompt: "Slide transport time t — watch probability mass glide along Otto's infinite-dimensional geodesic!",
      speech: {
        en: "Glide a probability bell curve from start to finish along the optimal Wasserstein-2 transport geodesic!",
        fr: "Fais glisser une courbe de probabilité le long de la géodésique de transport optimal de Wasserstein !",
        zh: "沿着瓦瑟斯坦最优传输测地线推动概率分布，体验奥托微积分中的连续性切空间！",
        yue: "沿住 Wasserstein 最優傳輸測地線推動概率分佈，體驗 Otto 微積分嘅切空間！",
      },
      biggerIdea: {
        summary: "Felix Otto showed the Wasserstein-2 space of probability densities acts like a Riemannian manifold whose tangent vectors are velocity potentials ∂ₜρ = −∇·(ρ∇Φ).",
        formula: "W₂²(ρ₀, ρ₁) = inf ∫₀¹ ∫ ρ_t |∇Φ_t|² dx dt",
        note: "In Otto calculus, the heat equation ∂ₜρ = Δρ is literally the gradient flow of Boltzmann entropy!",
      },
      mount: (ctx) => mountWassersteinOttoCalculus(wrapCtx(ctx)),
    },
    {
      id: "gauge-covariant-da",
      tier: "phd",
      icon: "🧲",
      title: "Gauge Covariant d_A = d + A",
      prompt: "Twist the local U(1) phase θ(x) — watch connection A' = A − dθ cancel it to protect |d_A s|!",
      speech: {
        en: "Spin the local phase angles along the line and watch the gauge connection shift to keep covariant derivatives invariant!",
        fr: "Fais tourner les phases locales et observe la connexion de jauge compenser exactement la variation !",
        zh: "逐点旋转局部规范相位 θ(x)，联络势 A 自动平移 −dθ 来守护协变导数的绝对不变性！",
        yue: "逐點扭轉局部規範相位 θ(x)，聯絡場 A 自動補償 −dθ 去保持協變導數不變！",
      },
      biggerIdea: {
        summary: "When fields carry a position-dependent phase rotation s ↦ e^{iθ(x)} s, ordinary derivatives pick up an extra i(dθ)s term. Adding connection A with A' = A − dθ restores covariance!",
        formula: "d_A s = ds + A s,   A' = A − dθ",
        note: "Electromagnetism and Yang–Mills physics live on principal bundles where d_A replaces d.",
      },
      mount: (ctx) => mountGaugeCovariantDa(wrapCtx(ctx)),
    },
    {
      id: "radon-nikodym-derivative",
      tier: "phd",
      icon: "⚖️",
      title: "Radon-Nikodym Measure Derivative",
      prompt: "Slide interval B across a smooth density and a Dirac atom — watch ν(B)/μ(B) blow up at the atom!",
      speech: {
        en: "Slide the measuring window across a smooth curve and an atomic spike to test Radon-Nikodym absolute continuity!",
        fr: "Déplace la fenêtre de mesure sur une densité lisse puis sur un atome de Dirac pour tester Radon-Nikodym !",
        zh: "拖动测量区间滑过光滑密度与狄拉克点质量，体验拉东-尼科迪姆导数在奇异点处的发散！",
        yue: "拖動測量區間經過平滑密度同狄拉克點質量，睇下 Radon-Nikodym 導數幾時會發散！",
      },
      biggerIdea: {
        summary: "By Lebesgue's decomposition, ν = f dμ + ν_s splits into an absolutely continuous density f = dν/dμ plus a singular part ν_s. Where ν_s concentrates on zero-length points, ν(B)/μ(B) → ∞!",
        formula: "ν(E) = ∫_E (dν / dμ) dμ + ν_s(E)",
        note: "Toggle Remove Dirac Atom to restore absolute continuity (ν ≪ μ) everywhere!",
      },
      mount: (ctx) => mountRadonNikodymDerivative(wrapCtx(ctx)),
    },
  ]);
})();
