/* Unit 3 · Euclidean Proofs & Constructions (High School) */
(() => {
  const S = window.StemStudio;
  const G = window.GeoLab;
  const GE = window.StemEngines?.geometry;
  const C = window.StemEngines?.common;
  if (!S || !G) return;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, polyStr, fmt, safeDiv } = G;

  // 3.1 Archimedes Polygon Squeeze (preserved)
  function mountArchimedesPiSqueeze(ctx) {
    const svg = ctx.svg("Archimedes inscribed and circumscribed polygons pinching π", "0 0 640 400");
    ctx.stage.append(svg);

    const defs = ctx.shape(svg, "defs", {});
    const lensClip = ctx.shape(defs, "clipPath", { id: "arch-lens-clip" });
    ctx.shape(lensClip, "circle", { cx: 496, cy: 142, r: 88 });

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const sideCounts = [6, 12, 24, 48, 96];
    let n = 6;
    let showLens = true;
    let lensAngle = -Math.PI / 4;

    const cxCircle = () => (showLens ? 202 : 320);
    const cyCircle = () => (showLens ? 198 : 178);
    const R = 136;

    const hLens = ctx.handle(handlesLayer, 298, 102, {
      color: "#6d28d9",
      r: 12,
      label: "🔍",
      pulse: true,
      attrs: { "aria-label": "Move rim zoom lens around circle" },
      onDrag: (px, py) => {
        lensAngle = Math.atan2(py - cyCircle(), px - cxCircle());
        render();
      },
    });

    function polyPoints(sides, rad, cx, cy, offset = 0) {
      return Array.from({ length: sides }, (_, i) => {
        const a = offset + (i * 2 * Math.PI) / sides;
        return `${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)}`;
      }).join(" ");
    }

    function render() {
      drawLayer.replaceChildren();
      const cx = cxCircle();
      const cy = cyCircle();
      const rOut = R / Math.cos(Math.PI / n);
      const pIn = n * Math.sin(Math.PI / n);
      const pOut = n * Math.tan(Math.PI / n);

      ctx.shape(drawLayer, "polygon", { points: polyPoints(n, rOut, cx, cy, Math.PI / n), fill: "var(--geo-svg-amber-fill)", "fill-opacity": 0.52, stroke: "var(--geo-svg-amber)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--geo-svg-blue-fill)", "fill-opacity": 0.45, stroke: "var(--geo-svg-blue)", "stroke-width": 3 });
      ctx.shape(drawLayer, "polygon", { points: polyPoints(n, R, cx, cy, 0), fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.68, stroke: "var(--geo-svg-green)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "line", { x1: cx - R, y1: cy, x2: cx + R, y2: cy, stroke: "var(--ink)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "text", { x: cx, y: cy - 8, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--ink)" }, "d = 1");

      const hx = cx + R * Math.cos(lensAngle);
      const hy = cy + R * Math.sin(lensAngle);
      moveHandle(hLens, hx, hy);
      hLens.style.display = showLens ? "" : "none";

      if (showLens) {
        const lx = 496;
        const ly = 142;
        const lr = 88;
        ctx.shape(drawLayer, "line", { x1: hx, y1: hy, x2: lx - lr + 14, y2: ly - 24, stroke: "var(--geo-svg-violet)", "stroke-width": 1.5, "stroke-dasharray": "4 4", opacity: 0.65 });
        ctx.shape(drawLayer, "line", { x1: hx, y1: hy, x2: lx - lr + 14, y2: ly + 24, stroke: "var(--geo-svg-violet)", "stroke-width": 1.5, "stroke-dasharray": "4 4", opacity: 0.65 });
        ctx.shape(drawLayer, "circle", { cx: lx, cy: ly, r: lr, fill: "var(--surface-lowest)", stroke: "var(--geo-svg-violet)", "stroke-width": 3 });
        const lensG = ctx.shape(drawLayer, "g", { "clip-path": "url(#arch-lens-clip)" });
        const zoom = n <= 6 ? 2.8 : n <= 12 ? 5.2 : n <= 24 ? 11 : n <= 48 ? 24 : 52;
        const zoomed = ctx.shape(lensG, "g", { transform: `translate(${(lx - hx * zoom).toFixed(1)} ${(ly - hy * zoom).toFixed(1)}) scale(${zoom})` });
        ctx.shape(zoomed, "polygon", { points: polyPoints(n, rOut, cx, cy, Math.PI / n), fill: "var(--geo-svg-amber-fill)", "fill-opacity": 0.52, stroke: "var(--geo-svg-amber)", "stroke-width": 3 / zoom });
        ctx.shape(zoomed, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--geo-svg-blue)", "stroke-width": 3.2 / zoom });
        ctx.shape(zoomed, "polygon", { points: polyPoints(n, R, cx, cy, 0), fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.6, stroke: "var(--geo-svg-green)", "stroke-width": 3 / zoom });
        ctx.shape(drawLayer, "text", { x: lx, y: ly + lr + 20, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-violet)" }, `Rim Zoom (${zoom.toFixed(0)}×)`);
      }

      const px0 = showLens ? 388 : 130;
      const pw = showLens ? 216 : 380;
      const py = showLens ? 318 : 356;
      const mapVal = (v) => px0 + clamp((v - 2.98) / 0.52, 0, 1) * pw;

      ctx.shape(drawLayer, "line", { x1: px0, y1: py, x2: px0 + pw, y2: py, stroke: "var(--line-strong)", "stroke-width": 4, "stroke-linecap": "round" });
      const xPi = mapVal(Math.PI);
      const xIn = mapVal(pIn);
      const xOut = mapVal(pOut);
      ctx.shape(drawLayer, "line", { x1: xIn, y1: py, x2: xOut, y2: py, stroke: "var(--geo-svg-violet)", "stroke-width": 7, "stroke-linecap": "round", opacity: 0.4 });
      ctx.shape(drawLayer, "line", { x1: xPi, y1: py - 16, x2: xPi, y2: py + 16, stroke: "var(--geo-svg-blue)", "stroke-width": 2.4, "stroke-dasharray": "3 2" });
      ctx.shape(drawLayer, "circle", { cx: xIn, cy: py, r: 6.5, fill: "var(--geo-svg-green)" });
      ctx.shape(drawLayer, "circle", { cx: xOut, cy: py, r: 6.5, fill: "var(--geo-svg-amber)" });
      ctx.shape(drawLayer, "text", { x: xPi, y: py - 21, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-blue)" }, "π");
      ctx.shape(drawLayer, "text", { x: px0, y: py + 24, "font-size": 11.5, "font-weight": 800, fill: "var(--geo-svg-green)" }, pIn.toFixed(4));
      ctx.shape(drawLayer, "text", { x: px0 + pw, y: py + 24, "text-anchor": "end", "font-size": 11.5, "font-weight": 800, fill: "var(--geo-svg-amber)" }, pOut.toFixed(4));

      ctx.status(
        n === 96 ? `🌟 Archimedes' 96-gon pinch: ${pIn.toFixed(4)} < π < ${pOut.toFixed(4)}!` : `At n = ${n}, polygons trap π between ${pIn.toFixed(4)} and ${pOut.toFixed(4)}.`,
        n === 96 ? "good" : "",
      );
      addReadout(ctx, [
        ["Polygon Sides (n)", `${n}-gon`],
        ["Inscribed (n·sin π/n)", pIn.toFixed(5), "var(--success)"],
        ["Circumscribed (n·tan π/n)", pOut.toFixed(5)],
        ["Pinch Width", (pOut - pIn).toFixed(5)],
      ]);
    }

    const sideChips = ctx.chipGroup(sideCounts.map((s) => ({ value: s, label: `${s}` })), n, (v) => {
      n = Number(v);
      render();
    });
    ctrlRow(ctx, [sideChips]);
    ctrlRow(ctx, [
      ctx.btn("÷2 Halve", () => {
        const i = sideCounts.indexOf(n);
        if (i > 0) {
          n = sideCounts[i - 1];
          sideChips.setValue(n);
          ctx.sfx.pop();
          render();
        }
      }, { className: "geo-btn-sky" }),
      ctx.btn("×2 Double", () => {
        const i = sideCounts.indexOf(n);
        if (i < sideCounts.length - 1) {
          n = sideCounts[i + 1];
          sideChips.setValue(n);
          ctx.sfx[n === 96 ? "win" : "pop"]();
          render();
        }
      }, { className: "geo-btn-mint" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("🔍 Rim Zoom Lens", (e) => {
        showLens = !showLens;
        e.currentTarget.setAttribute("aria-pressed", String(showLens));
        ctx.sfx.pop();
        render();
      }, { pressed: showLens, className: "geo-btn-violet" }),
    ]);

    render();
  }

  // 3.2 Compass & Straightedge (preserved)
  function mountCompassStraightedge(ctx) {
    const svg = ctx.svg("Euclid compass and straightedge construction", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let A = [230, 210];
    let B = [410, 210];
    let radius = 175;
    let arcA = false;
    let arcB = false;
    let bisector = false;
    let mode = "bisector";

    function intersections() {
      const hits = GE.circleCircleIntersections({ x: A[0], y: A[1] }, radius, { x: B[0], y: B[1] }, radius);
      return hits.map((p) => [clamp(p.x, 32, 608), clamp(p.y, 32, 368)]);
    }

    const hA = ctx.handle(handlesLayer, A[0], A[1], { color: "#0284c7", r: 12, label: "A", onDrag: (px, py) => { A = [clamp(px, 60, 580), clamp(py, 60, 340)]; render(); } });
    const hB = ctx.handle(handlesLayer, B[0], B[1], { color: "#d97706", r: 12, label: "B", onDrag: (px, py) => { B = [clamp(px, 60, 580), clamp(py, 60, 340)]; render(); } });
    const hR = ctx.handle(handlesLayer, 120, 120, { color: "#6d28d9", r: 11, label: "r", pulse: true, onDrag: (px, py) => { radius = clamp(Math.hypot(px - A[0], py - A[1]), 60, 230); render(); } });

    function render() {
      drawLayer.replaceChildren();
      const d = Math.hypot(B[0] - A[0], B[1] - A[1]);
      if (mode === "equilateral") radius = clamp(d, 70, 230);

      ctx.shape(drawLayer, "line", { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: "var(--ink)", "stroke-width": 3.5 });
      ctx.shape(drawLayer, "circle", { cx: A[0], cy: A[1], r: radius, fill: "none", stroke: "#0284c7", "stroke-width": arcA ? 2.5 : 1.3, "stroke-dasharray": arcA ? "none" : "5 5", opacity: arcA ? 0.85 : 0.38 });
      if (arcB) ctx.shape(drawLayer, "circle", { cx: B[0], cy: B[1], r: radius, fill: "none", stroke: "#d97706", "stroke-width": 2.5, opacity: 0.85 });

      const hits = arcA && arcB ? intersections() : [];
      if (bisector && hits.length === 2) {
        if (mode === "bisector") {
          ctx.shape(drawLayer, "line", { x1: hits[0][0], y1: hits[0][1], x2: hits[1][0], y2: hits[1][1], stroke: "#0f6e56", "stroke-width": 3.5 });
          ctx.shape(drawLayer, "circle", { cx: (A[0] + B[0]) / 2, cy: (A[1] + B[1]) / 2, r: 6, fill: "#0f6e56" });
        } else {
          ctx.shape(drawLayer, "polygon", { points: `${A[0]},${A[1]} ${B[0]},${B[1]} ${hits[0][0]},${hits[0][1]}`, fill: "#d4f3e5", "fill-opacity": 0.55, stroke: "#0f6e56", "stroke-width": 3.5 });
        }
      }

      hits.forEach(([hx, hy], idx) => {
        const dot = ctx.shape(drawLayer, "circle", { cx: hx, cy: hy, r: 8, fill: "#fbbf24", stroke: "#0f172a", "stroke-width": 2, style: "cursor:pointer" });
        dot.addEventListener("click", () => {
          bisector = true;
          ctx.sfx.win();
          render();
        });
        if (idx === 0) ctx.shape(drawLayer, "text", { x: hx + 12, y: hy - 6, "font-size": 12.5, "font-weight": 800 }, "C");
      });

      moveHandle(hA, A[0], A[1]);
      moveHandle(hB, B[0], B[1]);
      if (mode === "bisector") {
        hR.style.display = "";
        moveHandle(hR, clamp(A[0] - radius * 0.707, 34, 606), clamp(A[1] - radius * 0.707, 34, 366));
      } else hR.style.display = "none";

      const validHits = d <= 2 * radius && d > 1;
      ctx.status(
        bisector && hits.length === 2
          ? "🌟 Exact Euclidean construction complete — zero ruler numbers needed!"
          : !validHits
            ? "Stretch compass radius r wider than half of AB so the arcs cross!"
            : !arcA
              ? "Step 1: Swing a compass arc centered at A."
              : !arcB
                ? "Step 2: Swing the SAME radius from B."
                : "Step 3: Draw the straightedge line through the intersection(s)!",
        bisector && hits.length === 2 ? "good" : "",
      );
      addReadout(ctx, [
        ["Segment |AB|", `${d.toFixed(0)} px`],
        ["Compass Radius r", `${radius.toFixed(0)} px`],
        ["Arc Crossings", arcA && arcB ? String(hits.length) : "Draw both arcs"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "bisector", label: "Perp. Bisector" }, { value: "equilateral", label: "Equilateral △" }], mode, (v) => {
        mode = v;
        bisector = false;
        render();
      }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("1. Arc at A", () => { arcA = true; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
      ctx.btn("2. Arc at B", () => { arcB = true; ctx.sfx.pop(); render(); }, { className: "geo-btn-amber" }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("3. Straightedge", () => {
        if (arcA && arcB && intersections().length === 2) { bisector = true; ctx.sfx.win(); }
        else ctx.sfx.boing();
        render();
      }, { className: "geo-btn-mint" }),
      ctx.btn("↺ Reset", () => { arcA = arcB = bisector = false; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 3.3 Thales Semicircle & SSA (preserved)
  function mountThalesSsa(ctx) {
    const svg = ctx.svg("Thales semicircle theorem and SSA ambiguous triangle", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let mode = "thales";
    let thalesPt = [395, 110];
    let ssaLen = 115;

    const cxT = 320, cyT = 278, RT = 160;
    const A_ssa = [120, 292], cLen = 195, angleA = (32 * Math.PI) / 180;
    const B_ssa = [A_ssa[0] + cLen * Math.cos(angleA), A_ssa[1] - cLen * Math.sin(angleA)];

    const hThales = ctx.handle(handlesLayer, thalesPt[0], thalesPt[1], {
      color: "#0f6e56",
      r: 13,
      label: "C",
      pulse: true,
      onDrag: (px, py) => {
        const dx = px - cxT;
        const dy = Math.min(-18, py - cyT);
        const dist = Math.hypot(dx, dy) || 1;
        if (Math.abs(dist - RT) < 12) thalesPt = [cxT + (dx / dist) * RT, cyT + (dy / dist) * RT];
        else thalesPt = [clamp(px, 60, 580), clamp(py, 44, cyT - 18)];
        render();
      },
    });
    const hSsa = ctx.handle(handlesLayer, B_ssa[0] + ssaLen, B_ssa[1], {
      color: "#6d28d9",
      r: 13,
      label: "a",
      pulse: true,
      onDrag: (px, py) => {
        ssaLen = clamp(Math.hypot(px - B_ssa[0], py - B_ssa[1]), 55, 220);
        render();
      },
    });

    function render() {
      drawLayer.replaceChildren();
      if (mode === "thales") {
        hThales.style.display = "";
        hSsa.style.display = "none";
        const A = [cxT - RT, cyT];
        const B = [cxT + RT, cyT];
        ctx.shape(drawLayer, "path", { d: `M ${A[0]} ${A[1]} A ${RT} ${RT} 0 0 1 ${B[0]} ${B[1]} Z`, fill: "#d9effd", "fill-opacity": 0.45, stroke: "#0284c7", "stroke-width": 2.5 });
        ctx.shape(drawLayer, "line", { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: "var(--ink)", "stroke-width": 3.5 });

        const Cpt = thalesPt;
        const vCA = [A[0] - Cpt[0], A[1] - Cpt[1]];
        const vCB = [B[0] - Cpt[0], B[1] - Cpt[1]];
        const dot = vCA[0] * vCB[0] + vCA[1] * vCB[1];
        const mag = Math.hypot(...vCA) * Math.hypot(...vCB) || 1;
        const angDeg = (Math.acos(clamp(dot / mag, -1, 1)) * 180) / Math.PI;
        const isRight = Math.abs(angDeg - 90) < 1.2;

        ctx.shape(drawLayer, "polygon", { points: `${A[0]},${A[1]} ${B[0]},${B[1]} ${Cpt[0]},${Cpt[1]}`, fill: isRight ? "#d4f3e5" : "#fde9c6", "fill-opacity": 0.65, stroke: isRight ? "#0f6e56" : "#d97706", "stroke-width": 3 });
        moveHandle(hThales, Cpt[0], Cpt[1], isRight ? "#0f6e56" : "#d97706");

        ctx.status(
          isRight ? "🌟 On the semicircle: ∠ACB = 90.0° (Thales' Theorem)!" : angDeg > 90 ? `Inside the circle: ∠ACB = ${angDeg.toFixed(1)}° (obtuse!)` : `Outside the circle: ∠ACB = ${angDeg.toFixed(1)}° (acute!)`,
          isRight ? "good" : "",
        );
        addReadout(ctx, [
          ["Angle ∠ACB", `${angDeg.toFixed(1)}°`, isRight ? "var(--success)" : undefined],
          ["Radius R", `${RT} px`],
          ["Distance OC", `${Math.hypot(Cpt[0] - cxT, Cpt[1] - cyT).toFixed(0)} px`],
        ]);
      } else {
        hThales.style.display = "none";
        hSsa.style.display = "";
        const heightH = cLen * Math.sin(angleA);
        ctx.shape(drawLayer, "line", { x1: A_ssa[0], y1: A_ssa[1], x2: 580, y2: A_ssa[1], stroke: "var(--muted)", "stroke-width": 2.5, "stroke-dasharray": "6 4" });
        ctx.shape(drawLayer, "line", { x1: A_ssa[0], y1: A_ssa[1], x2: B_ssa[0], y2: B_ssa[1], stroke: "var(--ink)", "stroke-width": 3.5 });
        ctx.shape(drawLayer, "circle", { cx: B_ssa[0], cy: B_ssa[1], r: ssaLen, fill: "none", stroke: "#6d28d9", "stroke-width": 2.2, "stroke-dasharray": "5 4" });

        const dy = A_ssa[1] - B_ssa[1];
        const sols = [];
        if (ssaLen >= dy - 0.5) {
          const dx = Math.sqrt(Math.max(0, ssaLen * ssaLen - dy * dy));
          if (dx < 2) sols.push([B_ssa[0], A_ssa[1]]);
          else {
            if (B_ssa[0] + dx <= 580) sols.push([B_ssa[0] + dx, A_ssa[1]]);
            if (B_ssa[0] - dx > A_ssa[0] + 6) sols.push([B_ssa[0] - dx, A_ssa[1]]);
          }
        }
        sols.forEach(([sx, sy], idx) => {
          ctx.shape(drawLayer, "polygon", { points: `${A_ssa[0]},${A_ssa[1]} ${B_ssa[0]},${B_ssa[1]} ${sx},${sy}`, fill: idx === 0 ? "#d4f3e5" : "#fde9c6", "fill-opacity": 0.48, stroke: idx === 0 ? "#0f6e56" : "#d97706", "stroke-width": 2.8 });
          ctx.shape(drawLayer, "circle", { cx: sx, cy: sy, r: 7, fill: idx === 0 ? "#0f6e56" : "#d97706" });
        });

        moveHandle(hSsa, clamp(B_ssa[0] + ssaLen, 140, 580), B_ssa[1]);
        ctx.status(
          sols.length === 2 ? "⚠️ Ambiguous SSA! Swinging leg a hits the ray TWICE — 2 triangles!" : sols.length === 1 ? "Exactly 1 triangle (tangent or a ≥ c)." : "0 triangles! Leg a is too short.",
          sols.length === 2 ? "warn" : sols.length === 1 ? "good" : "danger",
        );
        addReadout(ctx, [
          ["Fixed ∠A, side c", `32°, ${cLen} px`],
          ["Swinging side a", `${ssaLen.toFixed(0)} px`],
          ["Minimum height h", `${heightH.toFixed(0)} px`],
          ["Valid Triangles", String(sols.length)],
        ]);
      }
    }

    ctrlRow(ctx, [ctx.chipGroup([{ value: "thales", label: "Thales 90°" }, { value: "ssa", label: "SSA Swinger" }], mode, (v) => { mode = v; render(); })]);
    render();
  }

  // 3.4 Angle Bisector & Incircle Theorem (NEW HS)
  function mountAngleBisectorIncircle(ctx) {
    let showBisectors = true;
    let showFeet = true;
    const wb = GE.create(ctx, {
      mode: "euclidean",
      ariaLabel: "Angle bisector theorem and triangle incircle",
      points: [
        { id: "A", x: 165, y: 310, label: "A", color: "#0f6e56" },
        { id: "B", x: 485, y: 310, label: "B", color: "#0284c7" },
        { id: "C", x: 290, y: 88, label: "C", color: "#d97706" },
      ],
      showCenters: { centroid: false, circumcenter: false, orthocenter: false, incenter: true, euler: false },
      onDraw: ({ geomLayer, overlayLayer, state }) => {
        const [A, B, Cpt] = state.points;
        const c = GE.triangleCenters(A, B, Cpt);
        if (c.collinear) return;
        const I = c.incenter;
        const a = GE.dist(B, Cpt);
        const b = GE.dist(A, Cpt);
        // Angle bisector from C meets AB at D in ratio CA : CB = b : a
        const D = { x: (a * A.x + b * B.x) / (a + b), y: (a * A.y + b * B.y) / (a + b) };
        if (showBisectors) {
          C.svgEl(ctx, geomLayer, "line", { x1: A.x, y1: A.y, x2: I.x, y2: I.y, stroke: "var(--geo-svg-green)", "stroke-width": 1.8, "stroke-dasharray": "4 3" });
          C.svgEl(ctx, geomLayer, "line", { x1: B.x, y1: B.y, x2: I.x, y2: I.y, stroke: "var(--geo-svg-blue)", "stroke-width": 1.8, "stroke-dasharray": "4 3" });
          C.svgEl(ctx, geomLayer, "line", { x1: Cpt.x, y1: Cpt.y, x2: D.x, y2: D.y, stroke: "var(--geo-svg-amber)", "stroke-width": 2.4 });
          C.svgEl(ctx, overlayLayer, "circle", { cx: D.x, cy: D.y, r: 5.5, fill: "var(--geo-svg-amber)" });
          C.callout(ctx, overlayLayer, D.x, D.y + 18, "D", { fontSize: 10.5, padX: 5, padY: 2 });
        }
        if (showFeet) {
          const foot = (P, p1, p2) => {
            const dx = p2.x - p1.x, dy = p2.y - p1.y;
            const u = safeDiv((P.x - p1.x) * dx + (P.y - p1.y) * dy, dx * dx + dy * dy, 0.5);
            return { x: p1.x + u * dx, y: p1.y + u * dy };
          };
          for (const [p1, p2] of [[A, B], [B, Cpt], [Cpt, A]]) {
            const f = foot(I, p1, p2);
            C.svgEl(ctx, geomLayer, "line", { x1: I.x, y1: I.y, x2: f.x, y2: f.y, stroke: "var(--geo-svg-red)", "stroke-width": 1.8 });
            C.svgEl(ctx, overlayLayer, "circle", { cx: f.x, cy: f.y, r: 4, fill: "var(--geo-svg-red)" });
          }
        }
      },
      onEval: ({ state, centers }) => {
        if (centers.collinear) return { status: "⚠️ Collinear points — drag a vertex off the line!", tone: "warn", readout: [["Area", "0"]] };
        const [A, B, Cpt] = state.points;
        const a = GE.dist(B, Cpt), b = GE.dist(A, Cpt);
        const D = { x: (a * A.x + b * B.x) / (a + b), y: (a * A.y + b * B.y) / (a + b) };
        const ad = GE.dist(A, D), db = GE.dist(D, B);
        return {
          status: `🌟 Angle Bisector Ratio AD/DB = ${fmt(safeDiv(ad, db, 1), 2)} matches AC/BC = ${fmt(safeDiv(b, a, 1), 2)}!`,
          tone: "good",
          readout: [
            ["AD / DB", fmt(safeDiv(ad, db, 1), 3)],
            ["AC / BC", fmt(safeDiv(b, a, 1), 3)],
            ["Inradius r", `${fmt(centers.inradius, 1)} px`],
            ["Area = r·s", `${fmt(centers.area, 0)} px²`],
          ],
        };
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Bisectors", (e) => {
        showBisectors = !showBisectors;
        e.currentTarget.setAttribute("aria-pressed", String(showBisectors));
        wb.render();
      }, { pressed: showBisectors, className: "geo-btn-amber" }),
      ctx.btn("Equal Radii r", (e) => {
        showFeet = !showFeet;
        e.currentTarget.setAttribute("aria-pressed", String(showFeet));
        wb.render();
      }, { pressed: showFeet, className: "geo-btn-mint" }),
    ]);
  }

  // 3.5 Inscribed Angle & Cyclic Quadrilateral (NEW HS)
  function mountInscribedAnglePower(ctx) {
    const svg = ctx.svg("Inscribed angle theorem and cyclic quadrilateral opposite angles", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200, R = 148;

    let angA = 2.4;
    let angB = 0.7;
    let angP = -1.2;
    let angQ = -2.2;
    let showQuad = true;

    const ptOn = (a) => [cx + R * Math.cos(a), cy + R * Math.sin(a)];
    const dragOnRim = (setter) => (px, py) => { setter(Math.atan2(py - cy, px - cx)); render(); };

    const hA = ctx.handle(handlesLayer, 0, 0, { color: "#0f6e56", r: 11, label: "A", onDrag: dragOnRim((v) => { angA = v; }) });
    const hB = ctx.handle(handlesLayer, 0, 0, { color: "#0284c7", r: 11, label: "B", onDrag: dragOnRim((v) => { angB = v; }) });
    const hP = ctx.handle(handlesLayer, 0, 0, { color: "#d97706", r: 12, label: "P", pulse: true, onDrag: dragOnRim((v) => { angP = v; }) });
    const hQ = ctx.handle(handlesLayer, 0, 0, { color: "#6d28d9", r: 11, label: "Q", onDrag: dragOnRim((v) => { angQ = v; }) });

    function angleAt(V, P1, P2) {
      const u = [P1[0] - V[0], P1[1] - V[1]];
      const w = [P2[0] - V[0], P2[1] - V[1]];
      const den = Math.hypot(...u) * Math.hypot(...w) || 1;
      return (Math.acos(clamp((u[0] * w[0] + u[1] * w[1]) / den, -1, 1)) * 180) / Math.PI;
    }

    function render() {
      drawLayer.replaceChildren();
      const A = ptOn(angA), B = ptOn(angB), P = ptOn(angP), Q = ptOn(angQ);

      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--surface-low)", stroke: "var(--line-strong)", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "circle", { cx, cy, r: 5, fill: "var(--ink)" });
      ctx.shape(drawLayer, "text", { x: cx + 10, y: cy + 4, "font-size": 12, "font-weight": 800 }, "O");

      // Central angle AOB
      ctx.shape(drawLayer, "polyline", { points: `${A[0]},${A[1]} ${cx},${cy} ${B[0]},${B[1]}`, fill: "none", stroke: "var(--geo-svg-blue)", "stroke-width": 2.4, "stroke-dasharray": "5 4" });
      // Inscribed angle APB
      ctx.shape(drawLayer, "polyline", { points: `${A[0]},${A[1]} ${P[0]},${P[1]} ${B[0]},${B[1]}`, fill: "none", stroke: "#d97706", "stroke-width": 3 });

      if (showQuad) {
        hQ.style.display = "";
        ctx.shape(drawLayer, "polygon", { points: polyStr([A, P, B, Q]), fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.45, stroke: "#6d28d9", "stroke-width": 2.4 });
      } else {
        hQ.style.display = "none";
      }

      moveHandle(hA, ...A);
      moveHandle(hB, ...B);
      moveHandle(hP, ...P);
      moveHandle(hQ, ...Q);

      const angAPB = angleAt(P, A, B);
      const angAQB = angleAt(Q, A, B);
      const sameSide = ((B[0] - A[0]) * (P[1] - A[1]) - (B[1] - A[1]) * (P[0] - A[0])) * ((B[0] - A[0]) * (Q[1] - A[1]) - (B[1] - A[1]) * (Q[0] - A[0])) > 0;
      const oppSum = sameSide ? Math.abs(angAPB - angAQB) : angAPB + angAQB;

      ctx.status(
        showQuad
          ? sameSide
            ? `P and Q on the SAME arc share ∠APB ≈ ∠AQB ≈ ${angAPB.toFixed(1)}°!`
            : `🌟 Opposite cyclic corners sum to ∠P + ∠Q = ${oppSum.toFixed(1)}° = 180°!`
          : `🌟 Central angle = ${(angAPB * 2).toFixed(1)}° or ${(360 - angAPB * 2).toFixed(1)}° · Inscribed ∠APB = ${angAPB.toFixed(1)}°!`,
        "good",
      );
      addReadout(ctx, [
        ["Inscribed ∠APB", `${angAPB.toFixed(1)}°`],
        ["2 × ∠APB", `${(2 * angAPB).toFixed(1)}°`],
        ["Cyclic ∠AQB", showQuad ? `${angAQB.toFixed(1)}°` : "Hidden"],
        [sameSide ? "Same-Arc Diff" : "Opposite Sum", showQuad ? `${oppSum.toFixed(1)}°` : "—"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Cyclic Quad Q", (e) => {
        showQuad = !showQuad;
        e.currentTarget.setAttribute("aria-pressed", String(showQuad));
        ctx.sfx.pop();
        render();
      }, { pressed: showQuad, className: "geo-btn-violet" }),
      ctx.btn("Opposite Arcs", () => {
        angA = 0.2; angB = 2.9; angP = -1.4; angQ = 1.6;
        showQuad = true;
        ctx.sfx.win();
        render();
      }, { className: "geo-btn-mint" }),
    ]);

    render();
  }

  // 3.6 Power of a Point (NEW HS)
  function mountPowerOfAPoint(ctx) {
    const svg = ctx.svg("Power of a point theorem for intersecting chords and secants", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200, R = 126;

    let P = [492, 165];
    let ang1 = 0.15;
    let ang2 = -0.35;

    const hP = ctx.handle(handlesLayer, P[0], P[1], {
      color: "#dc5434",
      r: 13,
      label: "P",
      pulse: true,
      onDrag: (px, py) => { P = [clamp(px, 60, 580), clamp(py, 48, 352)]; render(); },
    });

    function lineCircleHits(px, py, theta) {
      const dx = Math.cos(theta), dy = Math.sin(theta);
      const fx = px - cx, fy = py - cy;
      const b = 2 * (fx * dx + fy * dy);
      const c = fx * fx + fy * fy - R * R;
      const disc = b * b - 4 * c;
      if (disc < 0) return null;
      const s = Math.sqrt(disc);
      const t1 = (-b - s) / 2;
      const t2 = (-b + s) / 2;
      return [[px + t1 * dx, py + t1 * dy], [px + t2 * dx, py + t2 * dy]];
    }

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--surface-low)", stroke: "var(--ink)", "stroke-width": 2.6 });
      ctx.shape(drawLayer, "circle", { cx, cy, r: 4, fill: "var(--muted)" });

      const dCenter = Math.hypot(P[0] - cx, P[1] - cy);
      const power = (dCenter * dCenter - R * R) / (R * R); // normalized in units of R=1

      const aim = Math.atan2(cy - P[1], cx - P[0]);
      const maxSpread = dCenter > R + 6 ? Math.asin(clamp((R - 4) / dCenter, 0.1, 0.98)) : 1.1;
      const h1 = lineCircleHits(P[0], P[1], aim + clamp(ang1, -maxSpread, maxSpread));
      const h2 = lineCircleHits(P[0], P[1], aim + clamp(ang2, -maxSpread, maxSpread));

      let prod1 = 0, prod2 = 0;
      if (h1) {
        const [A, B] = h1;
        prod1 = (Math.hypot(P[0] - A[0], P[1] - A[1]) * Math.hypot(P[0] - B[0], P[1] - B[1])) / (R * R);
        ctx.shape(drawLayer, "line", { x1: P[0], y1: P[1], x2: B[0], y2: B[1], stroke: "#0284c7", "stroke-width": 2.8 });
        ctx.shape(drawLayer, "line", { x1: A[0], y1: A[1], x2: B[0], y2: B[1], stroke: "#0284c7", "stroke-width": 2.8 });
        for (const [pt, lbl] of [[A, "A"], [B, "B"]]) {
          ctx.shape(drawLayer, "circle", { cx: pt[0], cy: pt[1], r: 5.5, fill: "var(--geo-svg-blue)" });
          ctx.shape(drawLayer, "text", { x: pt[0] + 8, y: pt[1] - 8, "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-blue)" }, lbl);
        }
      }
      if (h2) {
        const [Cpt, D] = h2;
        prod2 = (Math.hypot(P[0] - Cpt[0], P[1] - Cpt[1]) * Math.hypot(P[0] - D[0], P[1] - D[1])) / (R * R);
        ctx.shape(drawLayer, "line", { x1: P[0], y1: P[1], x2: D[0], y2: D[1], stroke: "var(--geo-svg-green)", "stroke-width": 2.8 });
        ctx.shape(drawLayer, "line", { x1: Cpt[0], y1: Cpt[1], x2: D[0], y2: D[1], stroke: "var(--geo-svg-green)", "stroke-width": 2.8 });
        for (const [pt, lbl] of [[Cpt, "C"], [D, "D"]]) {
          ctx.shape(drawLayer, "circle", { cx: pt[0], cy: pt[1], r: 5.5, fill: "var(--geo-svg-green)" });
          ctx.shape(drawLayer, "text", { x: pt[0] + 8, y: pt[1] + 14, "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-green)" }, lbl);
        }
      }

      moveHandle(hP, P[0], P[1]);
      ctx.status(`Power |OP² − R²| = ${Math.abs(power).toFixed(3)} R² locks PA·PB = PC·PD!`, "good");
      addReadout(ctx, [
        ["PA · PB (in R²)", prod1.toFixed(3)],
        ["PC · PD (in R²)", prod2.toFixed(3)],
        ["|OP² − R²| / R²", Math.abs(power).toFixed(3), "var(--success)"],
        ["Point P", dCenter > R ? "Outside (Secants)" : "Inside (Chords)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Outside Secants", () => { P = [505, 165]; ctx.sfx.pop(); render(); }, { className: "geo-btn-amber" }),
      ctx.btn("Inside Chords", () => { P = [275, 185]; ctx.sfx.pop(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("Rotate Rays", () => { ang1 = (ang1 + 0.25) % 0.7; ang2 = -ang1 - 0.15; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
    ]);

    render();
  }

  // 3.7 Laws of Sines & Cosines (NEW HS)
  function mountLawOfSinesCosines(ctx) {
    const wb = GE.create(ctx, {
      mode: "euclidean",
      ariaLabel: "Laws of Sines and Cosines with circumcircle",
      points: [
        { id: "A", x: 185, y: 292, label: "A", color: "#0f6e56" },
        { id: "B", x: 465, y: 292, label: "B", color: "#0284c7" },
        { id: "C", x: 295, y: 108, label: "C", color: "#d97706" },
      ],
      showCenters: { centroid: false, circumcenter: true, orthocenter: false, incenter: false, euler: false },
      onEval: ({ state, centers, angles }) => {
        if (centers.collinear) return { status: "⚠️ Collinear triangle — drag a vertex off the line!", tone: "warn", readout: [["2R", "∞"]] };
        const [A, B, Cpt] = state.points;
        const a = GE.dist(B, Cpt) / 40;
        const b = GE.dist(A, Cpt) / 40;
        const c = GE.dist(A, B) / 40;
        const R2 = (2 * centers.circumradius) / 40;
        const lawCos = Math.sqrt(Math.max(0, a * a + b * b - 2 * a * b * Math.cos((angles.C * Math.PI) / 180)));
        return {
          status: `🌟 a/sin A = b/sin B = c/sin C = ${fmt(R2, 2)} = Circumdiameter 2R!`,
          tone: "good",
          readout: [
            ["a / sin A", fmt(safeDiv(a, Math.sin((angles.A * Math.PI) / 180), 0), 2)],
            ["Circumdiameter 2R", fmt(R2, 2), "var(--success)"],
            ["c vs √(a²+b²−2ab cos C)", `${fmt(c, 2)} vs ${fmt(lawCos, 2)}`],
          ],
        };
      },
    });
    ctrlRow(ctx, [
      ctx.btn("Right △ (cos 90°=0)", () => {
        wb.setState({ points: [{ id: "A", x: 190, y: 300, label: "A", color: "#0f6e56" }, { id: "B", x: 450, y: 300, label: "B", color: "#0284c7" }, { id: "C", x: 190, y: 120, label: "C", color: "#d97706" }] });
      }, { className: "geo-btn-mint" }),
      ctx.btn("Equilateral △", () => {
        wb.setState({ points: [{ id: "A", x: 200, y: 300, label: "A", color: "#0f6e56" }, { id: "B", x: 440, y: 300, label: "B", color: "#0284c7" }, { id: "C", x: 320, y: 92, label: "C", color: "#d97706" }] });
      }, { className: "geo-btn-sky" }),
    ]);
  }

  // 3.8 Ceva & Menelaus Ratios (NEW HS)
  function mountCevaMenelaus(ctx) {
    const svg = ctx.svg("Ceva concurrent cevians and Menelaus collinear transversal", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const A = [150, 324], B = [490, 324], Cpt = [310, 74];
    let P = [316, 212];

    const hP = ctx.handle(handlesLayer, P[0], P[1], {
      color: "#6d28d9",
      r: 13,
      label: "P",
      pulse: true,
      onDrag: (px, py) => { P = [clamp(px, 175, 465), clamp(py, 105, 306)]; render(); },
    });

    function lineHit(p1, p2, p3, p4) {
      const den = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
      if (Math.abs(den) < 1e-4) return null;
      const t = ((p1[0] - p3[0]) * (p3[1] - p4[1]) - (p1[1] - p3[1]) * (p3[0] - p4[0])) / den;
      return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
    }

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "polygon", { points: polyStr([A, B, Cpt]), fill: "var(--geo-svg-cream-fill)", stroke: "var(--ink)", "stroke-width": 3 });

      const D = lineHit(A, P, B, Cpt) || B;
      const E = lineHit(B, P, A, Cpt) || Cpt;
      const F = lineHit(Cpt, P, A, B) || A;

      for (const [v, foot, col, lbl] of [[A, D, "var(--geo-svg-green)", "D"], [B, E, "var(--geo-svg-blue)", "E"], [Cpt, F, "var(--geo-svg-amber)", "F"]]) {
        ctx.shape(drawLayer, "line", { x1: v[0], y1: v[1], x2: foot[0], y2: foot[1], stroke: col, "stroke-width": 2.4 });
        ctx.shape(drawLayer, "circle", { cx: foot[0], cy: foot[1], r: 5.5, fill: col });
        ctx.shape(drawLayer, "text", { x: foot[0] + 10, y: foot[1] + 4, "font-size": 12, "font-weight": 800, fill: col }, lbl);
      }

      const r1 = safeDiv(Math.hypot(A[0] - F[0], A[1] - F[1]), Math.hypot(F[0] - B[0], F[1] - B[1]), 1);
      const r2 = safeDiv(Math.hypot(B[0] - D[0], B[1] - D[1]), Math.hypot(D[0] - Cpt[0], D[1] - Cpt[1]), 1);
      const r3 = safeDiv(Math.hypot(Cpt[0] - E[0], Cpt[1] - E[1]), Math.hypot(E[0] - A[0], E[1] - A[1]), 1);
      const prod = r1 * r2 * r3;

      moveHandle(hP, P[0], P[1]);
      ctx.status(`🌟 Ceva's product (AF/FB)·(BD/DC)·(CE/EA) = ${prod.toFixed(4)} = 1!`, "good");
      addReadout(ctx, [
        ["AF / FB", r1.toFixed(3)],
        ["BD / DC", r2.toFixed(3)],
        ["CE / EA", r3.toFixed(3)],
        ["Ceva Product", prod.toFixed(4), "var(--success)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Centroid G", () => { P = [(A[0] + B[0] + Cpt[0]) / 3, (A[1] + B[1] + Cpt[1]) / 3]; ctx.sfx.win(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("Near Corner", () => { P = [270, 260]; ctx.sfx.pop(); render(); }, { className: "geo-btn-amber" }),
    ]);

    render();
  }

  // 3.9 Heron & Brahmagupta Area (NEW HS)
  function mountHeronBrahmagupta(ctx) {
    const svg = ctx.svg("Cyclic quadrilateral Brahmagupta and Heron area formula", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200, R = 142;

    let angs = [-2.4, -0.7, 0.75, 2.3];
    const labels = ["A", "B", "C", "D"];
    const colors = ["#0f6e56", "#0284c7", "#d97706", "#6d28d9"];

    const handles = angs.map((a, i) =>
      ctx.handle(handlesLayer, cx + R * Math.cos(a), cy + R * Math.sin(a), {
        color: colors[i],
        r: 12,
        label: labels[i],
        pulse: i === 0,
        onDrag: (px, py) => {
          angs[i] = Math.atan2(py - cy, px - cx);
          render();
        },
      }),
    );

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "none", stroke: "var(--line-strong)", "stroke-width": 1.8, "stroke-dasharray": "6 4" });

      const sorted = angs.map((a, i) => ({ a, i })).sort((u, v) => u.a - v.a);
      const pts = sorted.map(({ a }) => [cx + R * Math.cos(a), cy + R * Math.sin(a)]);
      ctx.shape(drawLayer, "polygon", { points: polyStr(pts), fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.58, stroke: "#0f6e56", "stroke-width": 3 });

      const scale = 36;
      const sides = pts.map((p, k) => {
        const q = pts[(k + 1) % 4];
        return Math.hypot(q[0] - p[0], q[1] - p[1]) / scale;
      });
      const [a, b, c, d] = sides;
      const s = 0.5 * (a + b + c + d);
      const brahma = Math.sqrt(Math.max(0, (s - a) * (s - b) * (s - c) * (s - d)));
      const shoe = Math.abs(pts.reduce((acc, p, k) => {
        const q = pts[(k + 1) % 4];
        return acc + (p[0] * q[1] - p[1] * q[0]);
      }, 0)) / (2 * scale * scale);

      angs.forEach((aVal, i) => moveHandle(handles[i], cx + R * Math.cos(aVal), cy + R * Math.sin(aVal)));

      ctx.status(`Brahmagupta √((s−a)(s−b)(s−c)(s−d)) = ${brahma.toFixed(2)} matches true area ${shoe.toFixed(2)}!`, "good");
      addReadout(ctx, [
        ["Sides a, b, c, d", sides.map((v) => v.toFixed(1)).join(", ")],
        ["Semiperimeter s", s.toFixed(2)],
        ["Brahmagupta Area", brahma.toFixed(2), "var(--success)"],
        ["Shoelace Check", shoe.toFixed(2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Square", () => { angs = [-2.356, -0.785, 0.785, 2.356]; ctx.sfx.win(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("Heron △ (d → 0)", () => { angs = [-2.4, -0.6, 1.1, 1.18]; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
    ]);

    render();
  }

  S.registerUnit("geometry", "u3-euclidean-hs", [
    {
      id: "archimedes-pi-squeeze",
      tier: "hs",
      icon: "📐",
      title: "Archimedes Polygon Squeeze",
      prompt: "Double the polygon sides up to 96 and zoom the rim to pinch π from both sides!",
      speech: {
        en: "Double the inner and outer polygon sides to squeeze pi into a tiny gap!",
        fr: "Double les côtés des polygones inscrit et circonscrit pour coincer pi dans un minuscule intervalle !",
        zh: "把圆内接和外切多边形的边数不断翻倍到九十六边形，从两侧夹逼出圆周率！",
        yue: "將圓內接同外切多邊形嘅邊數翻倍到九十六邊形，由兩邊夾逼出圓周率！",
      },
      biggerIdea: {
        summary: "Archimedes trapped the circle between an inner polygon that falls just short and an outer polygon that reaches just past. Doubling from 6 to 96 sides squeezed π into 3 10/71 < π < 3 1/7 using pure geometry!",
        formula: "n · sin(π/n) < π < n · tan(π/n)   (n = 96 ⇒ 3.1410 < π < 3.1427)",
        note: "Drag the 🔍 handle around the rim to inspect the microscopic sliver at 96 sides.",
      },
      mount: (ctx) => mountArchimedesPiSqueeze(wrapCtx(ctx)),
    },
    {
      id: "compass-straightedge",
      tier: "hs",
      icon: "🧭",
      title: "Compass & Straightedge",
      prompt: "Construct an exact bisector or equilateral triangle using only circles and lines.",
      speech: {
        en: "Swing two equal compass arcs and connect their crossing points!",
        fr: "Trace deux arcs de même rayon et relie leurs intersections !",
        zh: "用圆规画出两段等长圆弧，再用直尺连接交点！",
        yue: "用圓規畫兩段一樣半徑嘅圓弧，再用直尺連起交點！",
      },
      biggerIdea: {
        summary: "For over two thousand years, geometers built exact shapes with just a collapsible compass and an unmarked straightedge. Equal radii guarantee every crossing point is the exact same distance from A and B.",
        formula: "|PA| = |PB| = r  ⇒  P lies on the perpendicular bisector",
        note: "Drag A, B, or radius r, then tap the glowing intersection dots.",
      },
      mount: (ctx) => mountCompassStraightedge(wrapCtx(ctx)),
    },
    {
      id: "thales-ssa",
      tier: "hs",
      icon: "🌓",
      title: "Thales Semicircle & SSA",
      prompt: "Slide C onto the semicircle for 90°, then test why SSA isn't enough!",
      speech: {
        en: "Every point on a semicircle makes a crisp right angle!",
        fr: "Chaque point sur un demi-cercle forme un angle droit parfait !",
        zh: "半圆上的每一个点与直径连起来，都会变成九十度直角！",
        yue: "半圓上面每一點連埋直徑，都會變成九十度直角！",
      },
      biggerIdea: {
        summary: "Thales noticed that any triangle inscribed over a circle's diameter forms a 90° corner. Flip to SSA Swinger to see why Side-Side-Angle can swing across the ray twice and create two different triangles!",
        formula: "OA = OB = OC = R  ⇒  ∠ACB = 90°",
        note: "In SSA mode, look for lengths a where h < a < c.",
      },
      mount: (ctx) => mountThalesSsa(wrapCtx(ctx)),
    },
    {
      id: "angle-bisector-incircle",
      tier: "hs",
      icon: "🎯",
      title: "Angle Bisector & Incircle",
      prompt: "Drag corners A, B, C to see all three angle bisectors meet at the balanced incenter I!",
      speech: {
        en: "Drag any corner to see the three angle bisectors meet at the exact center of the incircle!",
        fr: "Déplace les sommets pour voir les trois bissectrices se couper au centre du cercle inscrit !",
        zh: "拖动三角形的顶点，看三条角平分线如何交于内切圆心！",
        yue: "拉動三角形頂點，睇下三條角平分線點樣相交於內切圓心！",
      },
      biggerIdea: {
        summary: "Every point on an angle bisector is equally far from the two neighboring sides. So where two bisectors cross, that point I sits at equal distance r from all three sides — allowing a snug incircle inside!",
        formula: "BD / DC = AB / AC   ·   Area = r · s",
        note: "Compare AD/DB and AC/BC as you drag C left and right.",
      },
      mount: (ctx) => mountAngleBisectorIncircle(wrapCtx(ctx)),
    },
    {
      id: "inscribed-angle-power",
      tier: "hs",
      icon: "🎡",
      title: "Inscribed Angles & Cyclic Quads",
      prompt: "Slide P around the circle — ∠APB stays half of central angle ∠AOB!",
      speech: {
        en: "Slide point P around the rim and watch its inscribed angle stay locked at half the central angle!",
        fr: "Fais glisser P sur le cercle : l'angle inscrit reste égal à la moitié de l'angle au centre !",
        zh: "沿着圆周拖动点 P，圆周角永远等于圆心角的一半！",
        yue: "沿住圓周拉動點 P，圓周角永遠等於圓心角嘅一半！",
      },
      biggerIdea: {
        summary: "Because two sides of a central triangle are equal radii, base angles match and force ∠APB = ½∠AOB everywhere on the major arc. When four points lie on one circle, opposite corners split the full 360° arc into 180°!",
        formula: "∠APB = ½ ∠AOB   ·   ∠P + ∠Q = 180° (opposite cyclic angles)",
        note: "Drag P onto the opposite side of chord AB from Q to verify 180°.",
      },
      mount: (ctx) => mountInscribedAnglePower(wrapCtx(ctx)),
    },
    {
      id: "power-of-a-point",
      tier: "hs",
      icon: "⚡",
      title: "Power of a Point",
      prompt: "Drag point P inside or outside the circle — watch PA·PB stay equal to PC·PD!",
      speech: {
        en: "Move point P inside or outside the circle and watch both chord products stay perfectly equal!",
        fr: "Déplace P dedans ou dehors : les produits PA·PB et PC·PD restent toujours égaux !",
        zh: "把点 P 拖到圆内或圆外，两条割线或弦的乘积永远完全相等！",
        yue: "將點 P 拉到圓內或者圓外，兩條割線或者弦嘅乘積永遠相等！",
      },
      biggerIdea: {
        summary: "By inscribed angles, triangles PAC and PDB are always similar! Their side ratios force PA·PB = PC·PD = |OP² − R²| — a quantity called the Power of Point P with respect to the circle.",
        formula: "PA · PB = PC · PD = |OP² − R²| = PT²",
        note: "Compare Inside Chords and Outside Secants with one click.",
      },
      mount: (ctx) => mountPowerOfAPoint(wrapCtx(ctx)),
    },
    {
      id: "law-of-sines-cosines",
      tier: "hs",
      icon: "📡",
      title: "Laws of Sines & Cosines",
      prompt: "Reshape the triangle and watch a/sin A match the full circumdiameter 2R!",
      speech: {
        en: "Reshape the triangle and see why every side divided by the sine of its opposite angle equals the circumcircle diameter!",
        fr: "Déforme le triangle : chaque côté divisé par le sinus opposé vaut toujours le diamètre circonscrit 2R !",
        zh: "改变三角形形状，看看为什么边长除以对角正弦永远等于外接圆直径 2R！",
        yue: "改變三角形形狀，睇下點解邊長除對角正弦永遠等於外接圓直徑 2R！",
      },
      biggerIdea: {
        summary: "The Law of Sines connects every triangle directly to its circumcircle: a / sin A = 2R. Meanwhile, the Law of Cosines extends Pythagoras to tilted angles by subtracting 2ab cos C.",
        formula: "a/sin A = b/sin B = c/sin C = 2R   ·   c² = a² + b² − 2ab cos C",
        note: "Click Right △ to watch 2ab cos 90° vanish back into a² + b² = c²!",
      },
      mount: (ctx) => mountLawOfSinesCosines(wrapCtx(ctx)),
    },
    {
      id: "ceva-menelaus",
      tier: "hs",
      icon: "✂️",
      title: "Ceva & Menelaus Ratios",
      prompt: "Drag P inside the triangle to check Ceva's product = 1, or test a collinear line!",
      speech: {
        en: "Move point P inside the triangle — all three corner lines meet at P only when the edge ratios multiply to one!",
        fr: "Déplace P dans le triangle : les trois céviennes se croisent quand le produit des rapports vaut 1 !",
        zh: "在三角形内移动点 P，三条塞瓦线交于一点时，各边比例之积恰好等于 1！",
        yue: "喺三角形入面移動點 P，三條塞瓦線交於一點時，各邊比例乘積啱啱好等於 1！",
      },
      biggerIdea: {
        summary: "Giovanni Ceva discovered that three corner-to-side segments (cevians) meet at one point if and only if the alternating ratios around the triangle multiply to 1 — a quick ratio test for concurrency!",
        formula: "(AF / FB) · (BD / DC) · (CE / EA) = 1",
        note: "Hit Centroid G to see each ratio lock at 1 × 1 × 1 = 1.",
      },
      mount: (ctx) => mountCevaMenelaus(wrapCtx(ctx)),
    },
    {
      id: "heron-brahmagupta",
      tier: "hs",
      icon: "🌿",
      title: "Heron & Brahmagupta Area",
      prompt: "Drag vertices without measuring height — semiperimeter s unlocks exact area!",
      speech: {
        en: "Drag the four corners around the circle to compute exact area using only side lengths!",
        fr: "Déplace les quatre sommets sur le cercle pour calculer l'aire à partir des seuls côtés !",
        zh: "拖动圆周上的四个顶点，只用四条边长就能直接算出四边形面积！",
        yue: "拉動圓周上面嘅四個頂點，淨係用四條邊長就可以直接計出面積！",
      },
      biggerIdea: {
        summary: "Brahmagupta generalized Heron's triangle formula to any cyclic quadrilateral inscribed in a circle: Area = √((s−a)(s−b)(s−c)(s−d)). Shrinking side d to 0 reduces it right back to Heron's formula!",
        formula: "A = √((s − a)(s − b)(s − c)(s − d)),   s = ½(a + b + c + d)",
        note: "Try Heron △ (d → 0) to collapse one side and test Heron's triangle formula.",
      },
      mount: (ctx) => mountHeronBrahmagupta(wrapCtx(ctx)),
    },
  ]);
})();
