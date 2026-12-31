/* Unit 5 · Projective, Inversive & Non-Euclidean (Undergraduate) */
(() => {
  const S = window.StemStudio;
  const G = window.GeoLab;
  const GE = window.StemEngines?.geometry;
  const C = window.StemEngines?.common;
  if (!S || !G) return;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, polyStr, fmt, safeDiv } = G;

  // 5.1 Triangle Centers & Euler Line (preserved)
  function mountTriangleCentersEuler(ctx) {
    const svg = ctx.svg("Triangle centers I, O, G, H and the Euler line", "0 0 640 400");
    ctx.stage.append(svg);

    const defs = ctx.shape(svg, "defs", {});
    const stageClip = ctx.shape(defs, "clipPath", { id: "tri-euler-clip" });
    ctx.shape(stageClip, "rect", { x: 8, y: 8, width: 624, height: 384, rx: 12 });

    const drawLayer = ctx.shape(svg, "g", { "clip-path": "url(#tri-euler-clip)" });
    const overlayLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let A = [164, 304], B = [488, 304], Cpt = [264, 92];
    let showI = true, showO = true, showG = true, showH = true, showEuler = true;

    const hVerts = [A, B, Cpt].map((pt, i) =>
      ctx.handle(handlesLayer, pt[0], pt[1], {
        color: "#0f6e56",
        r: 12,
        label: ["A", "B", "C"][i],
        pulse: i === 2,
        attrs: { "aria-label": `Vertex ${["A", "B", "C"][i]}` },
        onDrag: (px, py) => {
          const clamped = [clamp(px, 44, 596), clamp(py, 40, 360)];
          if (i === 0) A = clamped;
          else if (i === 1) B = clamped;
          else Cpt = clamped;
          render();
        },
      }),
    );

    const inBounds = ([x, y]) => Number.isFinite(x) && Number.isFinite(y) && x >= 18 && x <= 622 && y >= 18 && y <= 382;

    function drawCenterMarkers(parent, items) {
      const candidates = [[14, -12], [-16, -12], [14, 18], [-16, 18], [0, -18], [0, 22], [20, 4], [-20, 4]];
      const placed = [];
      for (const { pt, color } of items) {
        ctx.shape(parent, "circle", { cx: pt[0], cy: pt[1], r: 6.5, fill: color, stroke: "var(--surface-lowest)", "stroke-width": 2 });
      }
      for (const { pt, color, label } of items) {
        let bestPos = [clamp(pt[0] + 14, 22, 616), clamp(pt[1] - 12, 22, 384)];
        let bestScore = -1;
        for (const [dx, dy] of candidates) {
          const lx = clamp(pt[0] + dx, 22, 616);
          const ly = clamp(pt[1] + dy, 22, 384);
          let minDist = Infinity;
          for (const prev of placed) minDist = Math.min(minDist, Math.hypot(lx - prev[0], ly - prev[1]));
          for (const v of [A, B, Cpt]) minDist = Math.min(minDist, Math.hypot(lx - v[0], ly - v[1]) * 0.85);
          if (minDist >= 24) { bestPos = [lx, ly]; break; }
          if (minDist > bestScore) { bestScore = minDist; bestPos = [lx, ly]; }
        }
        placed.push(bestPos);
        ctx.shape(parent, "text", { x: bestPos[0], y: bestPos[1], "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: color }, label);
      }
    }

    function render() {
      drawLayer.replaceChildren();
      overlayLayer.replaceChildren();

      const a = Math.hypot(B[0] - Cpt[0], B[1] - Cpt[1]);
      const b = Math.hypot(A[0] - Cpt[0], A[1] - Cpt[1]);
      const c = Math.hypot(A[0] - B[0], A[1] - B[1]);
      const perim = a + b + c;
      const det2 = (B[0] - A[0]) * (Cpt[1] - A[1]) - (B[1] - A[1]) * (Cpt[0] - A[0]);
      const area = Math.abs(det2) / 2;
      const collinear = area < 140 || perim < 1;

      ctx.shape(drawLayer, "polygon", { points: `${A[0]},${A[1]} ${B[0]},${B[1]} ${Cpt[0]},${Cpt[1]}`, fill: collinear ? "var(--geo-svg-collinear-fill)" : "var(--geo-svg-cream-fill)", "fill-opacity": 0.72, stroke: "var(--geo-svg-green)", "stroke-width": 3, "stroke-linejoin": "round" });

      const Gpt = [(A[0] + B[0] + Cpt[0]) / 3, (A[1] + B[1] + Cpt[1]) / 3];
      let I = null, rIn = 0, O = null, R = Infinity, H = null;
      const visibleCenters = [];

      if (!collinear) {
        I = [(a * A[0] + b * B[0] + c * Cpt[0]) / perim, (a * A[1] + b * B[1] + c * Cpt[1]) / perim];
        rIn = (2 * area) / perim;
        const D = 2 * (A[0] * (B[1] - Cpt[1]) + B[0] * (Cpt[1] - A[1]) + Cpt[0] * (A[1] - B[1]));
        const a2 = A[0] * A[0] + A[1] * A[1], b2 = B[0] * B[0] + B[1] * B[1], c2 = Cpt[0] * Cpt[0] + Cpt[1] * Cpt[1];
        const Ox = (a2 * (B[1] - Cpt[1]) + b2 * (Cpt[1] - A[1]) + c2 * (A[1] - B[1])) / D;
        const Oy = (a2 * (Cpt[0] - B[0]) + b2 * (A[0] - Cpt[0]) + c2 * (B[0] - A[0])) / D;
        O = [Ox, Oy];
        R = Math.hypot(Ox - A[0], Oy - A[1]);
        H = [A[0] + B[0] + Cpt[0] - 2 * Ox, A[1] + B[1] + Cpt[1] - 2 * Oy];

        if (showO && Number.isFinite(R) && R < 3500) ctx.shape(drawLayer, "circle", { cx: Ox, cy: Oy, r: R, fill: "none", stroke: "var(--geo-svg-blue)", "stroke-width": 2, "stroke-dasharray": "6 4", opacity: 0.72 });
        if (showI && Number.isFinite(rIn) && rIn > 1) ctx.shape(drawLayer, "circle", { cx: I[0], cy: I[1], r: rIn, fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.45, stroke: "var(--geo-svg-green)", "stroke-width": 2 });
        if (showG) {
          for (const [v, m] of [[A, [(B[0] + Cpt[0]) / 2, (B[1] + Cpt[1]) / 2]], [B, [(A[0] + Cpt[0]) / 2, (A[1] + Cpt[1]) / 2]], [Cpt, [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]]]) {
            ctx.shape(drawLayer, "line", { x1: v[0], y1: v[1], x2: m[0], y2: m[1], stroke: "var(--geo-svg-amber)", "stroke-width": 1.6, "stroke-dasharray": "4 4", opacity: 0.7 });
          }
        }
        if (showH) {
          const foot = (P, P1, P2) => {
            const dx = P2[0] - P1[0], dy = P2[1] - P1[1];
            const u = ((P[0] - P1[0]) * dx + (P[1] - P1[1]) * dy) / (dx * dx + dy * dy || 1);
            return [P1[0] + u * dx, P1[1] + u * dy];
          };
          for (const [v, p1, p2] of [[A, B, Cpt], [B, A, Cpt], [Cpt, A, B]]) {
            const f = foot(v, p1, p2);
            ctx.shape(drawLayer, "line", { x1: v[0], y1: v[1], x2: f[0], y2: f[1], stroke: "var(--geo-svg-violet)", "stroke-width": 1.6, "stroke-dasharray": "3 3", opacity: 0.68 });
          }
        }
        const distOH = Math.hypot(H[0] - O[0], H[1] - O[1]);
        if (showEuler && distOH > 1.5 && Number.isFinite(distOH)) {
          const ux = (H[0] - O[0]) / distOH, uy = (H[1] - O[1]) / distOH;
          ctx.shape(drawLayer, "line", { x1: O[0] - ux * 900, y1: O[1] - uy * 900, x2: O[0] + ux * 900, y2: O[1] + uy * 900, stroke: "#dc5434", "stroke-width": 3, opacity: 0.85 });
        }
        if (showO && inBounds(O)) visibleCenters.push({ pt: O, color: "var(--geo-svg-blue)", label: "O" });
        if (showI && inBounds(I)) visibleCenters.push({ pt: I, color: "var(--geo-svg-green)", label: "I" });
        if (showH && inBounds(H)) visibleCenters.push({ pt: H, color: "var(--geo-svg-violet)", label: "H" });
      }
      if (showG && inBounds(Gpt)) visibleCenters.push({ pt: Gpt, color: "var(--geo-svg-amber)", label: "G" });
      drawCenterMarkers(overlayLayer, visibleCenters);

      moveHandle(hVerts[0], A[0], A[1]);
      moveHandle(hVerts[1], B[0], B[1]);
      moveHandle(hVerts[2], Cpt[0], Cpt[1]);

      if (collinear) {
        ctx.status("⚠️ Collinear vertices (area ≈ 0) — O and H fly to ∞! Drag a corner off the line.", "warn");
        addReadout(ctx, [["Triangle Area", `${area.toFixed(0)} px² (Flat)`], ["Circumradius R", "∞ (Collinear)"], ["Euler Ratio HG:GO", "Undefined (Collinear)"]]);
      } else {
        const og = Math.hypot(Gpt[0] - O[0], Gpt[1] - O[1]);
        const gh = Math.hypot(H[0] - Gpt[0], H[1] - Gpt[1]);
        const isEqui = og < 1.2;
        ctx.status(isEqui ? "🌟 Equilateral symmetry: O = G = H = I all meet at one point!" : "Notice O, G, and H always line up on the coral Euler line with HG = 2·GO!", "good");
        addReadout(ctx, [
          ["Inradius / Circumradius", `${rIn.toFixed(1)} / ${R.toFixed(1)}`],
          ["Euler Ratio HG : GO", isEqui ? "0 : 0 (Coincident)" : `${(gh / og).toFixed(2)} : 1`],
          ["Off-screen Centers", !inBounds(O) || !inBounds(H) ? "Clipped cleanly" : "All in view"],
        ]);
      }
    }

    ctrlRow(ctx, [
      ctx.btn("I Incircle", (e) => { showI = !showI; e.currentTarget.setAttribute("aria-pressed", String(showI)); ctx.sfx.pop(); render(); }, { pressed: showI, className: "geo-btn-mint" }),
      ctx.btn("O Circum", (e) => { showO = !showO; e.currentTarget.setAttribute("aria-pressed", String(showO)); ctx.sfx.pop(); render(); }, { pressed: showO, className: "geo-btn-sky" }),
      ctx.btn("G Centroid", (e) => { showG = !showG; e.currentTarget.setAttribute("aria-pressed", String(showG)); ctx.sfx.pop(); render(); }, { pressed: showG, className: "geo-btn-amber" }),
      ctx.btn("H Ortho", (e) => { showH = !showH; e.currentTarget.setAttribute("aria-pressed", String(showH)); ctx.sfx.pop(); render(); }, { pressed: showH, className: "geo-btn-violet" }),
      ctx.btn("Euler Line", (e) => { showEuler = !showEuler; e.currentTarget.setAttribute("aria-pressed", String(showEuler)); ctx.sfx.pop(); render(); }, { pressed: showEuler }),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Acute", () => { A = [164, 304]; B = [488, 304]; Cpt = [264, 92]; ctx.sfx.pop(); render(); }),
      ctx.btn("Right", () => { A = [170, 304]; B = [470, 304]; Cpt = [170, 108]; ctx.sfx.pop(); render(); }),
      ctx.btn("Obtuse", () => { A = [210, 304]; B = [490, 304]; Cpt = [125, 134]; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 5.2 Poincaré Disk Geodesics (preserved)
  function mountPoincareDisk(ctx) {
    const svg = ctx.svg("Poincare disk hyperbolic geodesics", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 320, cy = 200, R = 156;
    let A = [-0.55, 0.2], B = [0.48, 0.25], P = [0.0, -0.45];
    let showParallels = true;

    const toPx = ([u, v]) => [cx + u * R, cy + v * R];
    const fromPx = (x, y) => {
      let u = (x - cx) / R, v = (y - cy) / R;
      const n = Math.hypot(u, v);
      if (n > 0.92) { u = (u / n) * 0.92; v = (v / n) * 0.92; }
      return [u, v];
    };

    const defs = ctx.shape(svg, "defs", {});
    const clip = ctx.shape(defs, "clipPath", { id: "poincare-clip" });
    ctx.shape(clip, "circle", { cx, cy, r: R });
    ctx.shape(svg, "circle", { cx, cy, r: R, fill: "var(--geo-svg-cream-fill)", stroke: "var(--ink)", "stroke-width": 3 });
    const innerLayer = ctx.shape(svg, "g", { "clip-path": "url(#poincare-clip)" });
    const handlesLayer = ctx.shape(svg, "g", {});

    function geodesicArcPath(p1, p2) {
      const det = p1[0] * p2[1] - p1[1] * p2[0];
      const [x1, y1] = toPx(p1), [x2, y2] = toPx(p2);
      if (Math.abs(det) < 0.015) return `M ${x1.toFixed(1)} ${y1.toFixed(1)} L ${x2.toFixed(1)} ${y2.toFixed(1)}`;
      const n1 = p1[0] * p1[0] + p1[1] * p1[1], n2 = p2[0] * p2[0] + p2[1] * p2[1];
      const ox = (p2[1] * (n1 + 1) - p1[1] * (n2 + 1)) / (2 * det);
      const oy = (p1[0] * (n2 + 1) - p2[0] * (n1 + 1)) / (2 * det);
      const rPx = Math.sqrt(Math.max(0.0001, ox * ox + oy * oy - 1)) * R;
      const sweep = det > 0 ? 0 : 1;
      return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${rPx.toFixed(1)} ${rPx.toFixed(1)} 0 0 ${sweep} ${x2.toFixed(1)} ${y2.toFixed(1)}`;
    }

    const hA = ctx.handle(handlesLayer, 0, 0, { color: "#0f6e56", r: 12, label: "A", pulse: true, onDrag: (x, y) => { A = fromPx(x, y); render(); } });
    const hB = ctx.handle(handlesLayer, 0, 0, { color: "#0f6e56", r: 12, label: "B", onDrag: (x, y) => { B = fromPx(x, y); render(); } });
    const hP = ctx.handle(handlesLayer, 0, 0, { color: "#6d28d9", r: 11, label: "P", onDrag: (x, y) => { P = fromPx(x, y); render(); } });

    function render() {
      innerLayer.replaceChildren();
      ctx.shape(innerLayer, "path", { d: geodesicArcPath(A, B), fill: "none", stroke: "#0f6e56", "stroke-width": 4 });
      if (showParallels) {
        const p1 = [clamp(P[0] - 0.5, -0.88, 0.88), P[1]];
        const p2 = [clamp(P[0] + 0.5, -0.88, 0.88), clamp(P[1] - 0.14, -0.88, 0.88)];
        ctx.shape(innerLayer, "path", { d: geodesicArcPath(p1, P), fill: "none", stroke: "#6d28d9", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
        ctx.shape(innerLayer, "path", { d: geodesicArcPath(P, p2), fill: "none", stroke: "#0284c7", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      }
      moveHandle(hA, ...toPx(A));
      moveHandle(hB, ...toPx(B));
      moveHandle(hP, ...toPx(P));

      const dH = GE.poincareDist({ x: A[0], y: A[1] }, { x: B[0], y: B[1] });
      ctx.status("Drag A and B toward the rim — hyperbolic distance stretches to ∞!");
      addReadout(ctx, [
        ["Hyperbolic d_H(A,B)", dH.toFixed(2)],
        ["Euclidean |A−B|", Math.hypot(A[0] - B[0], A[1] - B[1]).toFixed(2)],
        ["Parallels through P", showParallels ? "∞ (Non-Euclidean)" : "Hidden"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Hide Parallels at P", (e) => {
        showParallels = !showParallels;
        e.currentTarget.textContent = showParallels ? "Hide Parallels at P" : "Show Parallels at P";
        ctx.sfx.pop();
        render();
      }, { className: "geo-btn-violet" }),
      ctx.btn("↺ Reset Points", () => { A = [-0.55, 0.2]; B = [0.48, 0.25]; P = [0.0, -0.45]; ctx.sfx.whoosh(); render(); }),
    ]);

    render();
  }

  // 5.3 Projective Cross-Ratio (preserved)
  function mountProjectiveCrossRatio(ctx) {
    const svg = ctx.svg("Perspective projection preserving the cross-ratio", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let eye = [120, 68];
    let cFrac = 0.62;
    let tilt = -0.22;
    const yG = 334, A = [110, yG], B = [245, yG], D = [545, yG];

    function intersectLines(p1, p2, p3, p4) {
      const den = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
      if (Math.abs(den) < 1e-4) return null;
      const t = ((p1[0] - p3[0]) * (p3[1] - p4[1]) - (p1[1] - p3[1]) * (p3[0] - p4[0])) / den;
      return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
    }

    const hEye = ctx.handle(handlesLayer, eye[0], eye[1], { color: "#d97706", r: 13, label: "O", pulse: true, onDrag: (px, py) => { eye = [clamp(px, 60, 560), clamp(py, 36, 130)]; render(); } });
    const hC = ctx.handle(handlesLayer, 400, yG, { color: "#0f6e56", r: 11, label: "C", onDrag: (px) => { cFrac = clamp((px - B[0]) / (D[0] - B[0]), 0.12, 0.88); render(); } });
    const hTilt = ctx.handle(handlesLayer, 575, 205, { color: "#0284c7", r: 11, label: "∠", onDrag: (_, py) => { tilt = clamp((py - 205) / 180, -0.35, 0.35); render(); } });

    function render() {
      drawLayer.replaceChildren();
      const Cpt = [B[0] + cFrac * (D[0] - B[0]), yG];
      const L1 = [130, 205 - tilt * 180];
      const L2 = [575, 205 + tilt * 180];

      ctx.shape(drawLayer, "line", { x1: 60, y1: yG, x2: 590, y2: yG, stroke: "var(--ink)", "stroke-width": 3.5 });
      ctx.shape(drawLayer, "line", { x1: L1[0], y1: L1[1], x2: L2[0], y2: L2[1], stroke: "#0284c7", "stroke-width": 3.5 });

      const pts = [A, B, Cpt, D];
      const names = ["A", "B", "C", "D"];
      const proj = [];

      pts.forEach((p, idx) => {
        ctx.shape(drawLayer, "line", { x1: eye[0], y1: eye[1], x2: p[0], y2: p[1], stroke: "#d97706", "stroke-width": 1.6, "stroke-dasharray": "5 4", opacity: 0.72 });
        const hit = intersectLines(eye, p, L1, L2) || p;
        proj.push(hit);
        ctx.shape(drawLayer, "circle", { cx: p[0], cy: p[1], r: 6.5, fill: "var(--ink)" });
        ctx.shape(drawLayer, "text", { x: p[0], y: p[1] + 22, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, names[idx]);
        ctx.shape(drawLayer, "circle", { cx: hit[0], cy: hit[1], r: 6.5, fill: "var(--geo-svg-blue)" });
        ctx.shape(drawLayer, "text", { x: hit[0] + 8, y: hit[1] - 10, "font-size": 12.5, "font-weight": 800, fill: "var(--geo-svg-blue)" }, names[idx] + "′");
      });

      const signedDist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]) * Math.sign(q[0] - p[0] || 1);
      const crGround = safeDiv(signedDist(A, Cpt) * signedDist(B, D), signedDist(A, D) * signedDist(B, Cpt), 1);
      const crImage = safeDiv(signedDist(proj[0], proj[2]) * signedDist(proj[1], proj[3]), signedDist(proj[0], proj[3]) * signedDist(proj[1], proj[2]), 1);
      const simpleGround = safeDiv(Math.abs(A[0] - Cpt[0]), Math.abs(B[0] - Cpt[0]), 1);
      const simpleImage = safeDiv(Math.hypot(proj[0][0] - proj[2][0], proj[0][1] - proj[2][1]), Math.hypot(proj[1][0] - proj[2][0], proj[1][1] - proj[2][1]), 1);

      moveHandle(hEye, eye[0], eye[1]);
      moveHandle(hC, Cpt[0], Cpt[1]);
      moveHandle(hTilt, L2[0], L2[1]);

      ctx.status("Lengths warp under perspective — yet the cross-ratio stays locked!");
      addReadout(ctx, [
        ["Simple Ratio AC/BC", `${simpleGround.toFixed(2)} → ${simpleImage.toFixed(2)}`],
        ["Cross-Ratio (A,B;C,D)", crGround.toFixed(3), "var(--success)"],
        ["Projected (A′,B′;C′,D′)", crImage.toFixed(3), "var(--success)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Tilt Steeply", () => { tilt = tilt > 0 ? -0.32 : 0.32; ctx.sfx.whoosh(); render(); }, { className: "geo-btn-sky" }),
      ctx.btn("↺ Reset View", () => { eye = [120, 68]; cFrac = 0.62; tilt = -0.22; ctx.sfx.pop(); render(); }),
    ]);

    render();
  }

  // 5.4 Desargues Perspective Triangles (NEW UG)
  function mountDesarguesPappus(ctx) {
    const svg = ctx.svg("Desargues' theorem on perspective triangles and collinear side intersections", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let O = [82, 160];
    let k1 = 0.42, k2 = 0.80;
    const dirs = [
      [1, -0.30],
      [1, 0.04],
      [1, 0.34],
    ];

    const hO = ctx.handle(handlesLayer, O[0], O[1], {
      color: "#dc5434",
      r: 12,
      label: "O",
      pulse: true,
      onDrag: (px, py) => { O = [clamp(px, 44, 150), clamp(py, 90, 260)]; render(); },
    });
    const hScale = ctx.handle(handlesLayer, 430, 354, {
      color: "#0f6e56",
      r: 12,
      label: "⇄",
      onDrag: (px) => { k2 = clamp(0.55 + ((px - 260) / 280) * 0.42, 0.55, 0.96); render(); },
    });

    function lineHit(p1, p2, p3, p4) {
      const den = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
      if (Math.abs(den) < 1e-4) return null;
      const t = ((p1[0] - p3[0]) * (p3[1] - p4[1]) - (p1[1] - p3[1]) * (p3[0] - p4[0])) / den;
      return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
    }

    function render() {
      drawLayer.replaceChildren();
      const rayLen = 470;
      const T1 = dirs.map(([dx, dy], i) => [O[0] + dx * rayLen * (k1 + i * 0.03), O[1] + dy * rayLen * (k1 + i * 0.03)]);
      const T2 = dirs.map(([dx, dy], i) => [O[0] + dx * rayLen * (k2 - i * 0.04), O[1] + dy * rayLen * (k2 - i * 0.04)]);

      // Perspective rays from O
      for (let i = 0; i < 3; i++) {
        ctx.shape(drawLayer, "line", { x1: O[0], y1: O[1], x2: clamp(O[0] + dirs[i][0] * 500, 20, 620), y2: clamp(O[1] + dirs[i][1] * 500, 20, 380), stroke: "#d97706", "stroke-width": 1.4, "stroke-dasharray": "5 4", opacity: 0.7 });
      }
      ctx.shape(drawLayer, "polygon", { points: polyStr(T1), fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.65, stroke: "#0f6e56", "stroke-width": 2.6 });
      ctx.shape(drawLayer, "polygon", { points: polyStr(T2), fill: "var(--geo-svg-blue-fill)", "fill-opacity": 0.65, stroke: "#0284c7", "stroke-width": 2.6 });

      const hits = [
        lineHit(T1[0], T1[1], T2[0], T2[1]),
        lineHit(T1[1], T1[2], T2[1], T2[2]),
        lineHit(T1[2], T1[0], T2[2], T2[0]),
      ].filter(Boolean);

      const inView = hits.filter((p) => p[0] >= 18 && p[0] <= 622 && p[1] >= 18 && p[1] <= 382);
      if (hits.length >= 2) {
        const p0 = hits[0], p1 = hits[hits.length - 1];
        const dx = p1[0] - p0[0], dy = p1[1] - p0[1];
        const len = Math.hypot(dx, dy) || 1;
        ctx.shape(drawLayer, "line", {
          x1: clamp(p0[0] - (dx / len) * 240, 20, 620),
          y1: clamp(p0[1] - (dy / len) * 240, 20, 380),
          x2: clamp(p1[0] + (dx / len) * 240, 20, 620),
          y2: clamp(p1[1] + (dy / len) * 240, 20, 380),
          stroke: "#6d28d9",
          "stroke-width": 2.6,
        });
      }
      for (const h of inView) {
        ctx.shape(drawLayer, "circle", { cx: h[0], cy: h[1], r: 6, fill: "#6d28d9", stroke: "#ffffff", "stroke-width": 1.6 });
      }

      ctx.shape(drawLayer, "line", { x1: 260, y1: 354, x2: 540, y2: 354, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hO, O[0], O[1]);
      moveHandle(hScale, 260 + ((k2 - 0.55) / 0.42) * 280, 354);

      ctx.status("🌟 Perspective rays from O force all 3 side crossings to snap onto the purple Desargues line!", "good");
      addReadout(ctx, [
        ["Projection Center O", `(${O[0].toFixed(0)}, ${O[1].toFixed(0)})`],
        ["Side Crossings", `${hits.length} points collinear`],
        ["Duality", "Point O ⇔ Axis ℓ"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Reset Perspective", () => { O = [82, 160]; k2 = 0.80; ctx.sfx.pop(); render(); }, { className: "geo-btn-mint" }),
    ]);

    render();
  }

  // 5.5 Pole-Polar Conic Duality (NEW UG)
  function mountPolePolarDuality(ctx) {
    const svg = ctx.svg("Pole P and dual polar line x0*x + y0*y = R^2 with respect to a circle", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200, R = 110;

    let P = [470, 145];

    const hP = ctx.handle(handlesLayer, P[0], P[1], {
      color: "#d97706",
      r: 13,
      label: "P",
      pulse: true,
      onDrag: (px, py) => { P = [clamp(px, 60, 580), clamp(py, 44, 356)]; render(); },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--surface-low)", stroke: "var(--ink)", "stroke-width": 2.6 });
      ctx.shape(drawLayer, "circle", { cx, cy, r: 4.5, fill: "var(--muted)" });

      const dx = P[0] - cx, dy = P[1] - cy;
      const d = Math.hypot(dx, dy);
      ctx.shape(drawLayer, "line", { x1: cx, y1: cy, x2: P[0], y2: P[1], stroke: "var(--line-strong)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });

      if (d > 6) {
        const dInv = (R * R) / d;
        const ux = dx / d, uy = dy / d;
        const Q = [cx + ux * dInv, cy + uy * dInv];
        const nx = -uy, ny = ux;
        const p1 = [clamp(Q[0] - nx * 240, 20, 620), clamp(Q[1] - ny * 240, 20, 380)];
        const p2 = [clamp(Q[0] + nx * 240, 20, 620), clamp(Q[1] + ny * 240, 20, 380)];

        ctx.shape(drawLayer, "line", { x1: p1[0], y1: p1[1], x2: p2[0], y2: p2[1], stroke: "#0284c7", "stroke-width": 3.2 });
        ctx.shape(drawLayer, "circle", { cx: Q[0], cy: Q[1], r: 5.5, fill: "#0f6e56" });
        C.callout(ctx, drawLayer, clamp(Q[0] + 24, 40, 590), clamp(Q[1] - 18, 30, 370), "Polar p", { fontSize: 11, stroke: "#0284c7" });

        // Tangent lines if P is outside circle
        if (d > R + 2) {
          const h = Math.sqrt(Math.max(0, R * R - dInv * dInv));
          const T1 = [Q[0] + nx * h, Q[1] + ny * h];
          const T2 = [Q[0] - nx * h, Q[1] - ny * h];
          ctx.shape(drawLayer, "line", { x1: P[0], y1: P[1], x2: T1[0], y2: T1[1], stroke: "#d97706", "stroke-width": 2, "stroke-dasharray": "5 4" });
          ctx.shape(drawLayer, "line", { x1: P[0], y1: P[1], x2: T2[0], y2: T2[1], stroke: "#d97706", "stroke-width": 2, "stroke-dasharray": "5 4" });
        }
      }

      moveHandle(hP, P[0], P[1]);
      const ratio = d / R;
      ctx.status(
        d > R + 2 ? "P outside circle ⇒ Polar p connects the two tangent points!" : d < R - 2 ? "P inside circle ⇒ Polar p lies completely outside!" : "P ON the circle ⇒ Polar p is the tangent line!",
        "good",
      );
      addReadout(ctx, [
        ["|OP| / R", ratio.toFixed(2)],
        ["|OQ| / R = R / |OP|", d > 6 ? (R / d).toFixed(2) : "∞"],
        ["|OP| · |OQ|", `${(R / 55) ** 2} R² (Locked!)`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("P Outside", () => { P = [490, 145]; ctx.sfx.pop(); render(); }, { className: "geo-btn-amber" }),
      ctx.btn("P On Rim", () => { P = [cx + R, cy]; ctx.sfx.win(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("P Inside", () => { P = [cx + 55, cy - 25]; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
    ]);

    render();
  }

  // 5.6 Circle Inversion r' = R²/r (NEW UG)
  function mountCircleInversion(ctx) {
    const svg = ctx.svg("Circle inversion mapping circles through origin to straight lines", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const ox = 250, oy = 200, R = 96;

    let Cpt = [375, 200];
    let rTarget = 72;

    const hC = ctx.handle(handlesLayer, Cpt[0], Cpt[1], {
      color: "#0284c7",
      r: 12,
      label: "C",
      pulse: true,
      onDrag: (px, py) => { Cpt = [clamp(px, 120, 510), clamp(py, 70, 330)]; render(); },
    });
    const hRad = ctx.handle(handlesLayer, Cpt[0] + rTarget, Cpt[1], {
      color: "#0f6e56",
      r: 11,
      label: "r",
      onDrag: (px, py) => { rTarget = clamp(Math.hypot(px - Cpt[0], py - Cpt[1]), 28, 125); render(); },
    });

    function invertPt(x, y) {
      const dx = x - ox, dy = y - oy;
      const d2 = Math.max(25, dx * dx + dy * dy);
      const s = (R * R) / d2;
      return [ox + dx * s, oy + dy * s];
    }

    function render() {
      drawLayer.replaceChildren();
      // Inversion reference circle
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: R, fill: "none", stroke: "var(--ink)", "stroke-width": 2.4, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: 5, fill: "var(--geo-svg-red)" });
      ctx.shape(drawLayer, "text", { x: ox - 12, y: oy - 10, "font-size": 12, "font-weight": 800, fill: "var(--geo-svg-red)" }, "O");

      // Original circle
      ctx.shape(drawLayer, "circle", { cx: Cpt[0], cy: Cpt[1], r: rTarget, fill: "var(--geo-svg-blue-fill)", "fill-opacity": 0.4, stroke: "#0284c7", "stroke-width": 2.6 });

      // Sample inverted points cleanly (filtering points blowing off viewBox)
      const invPts = [];
      const steps = 120;
      for (let i = 0; i <= steps; i++) {
        const th = (i / steps) * Math.PI * 2;
        const px = Cpt[0] + rTarget * Math.cos(th);
        const py = Cpt[1] + rTarget * Math.sin(th);
        const [ix, iy] = invertPt(px, py);
        if (ix >= 16 && ix <= 624 && iy >= 16 && iy <= 384) invPts.push([ix, iy]);
      }
      if (invPts.length >= 2) {
        // Connect segments with short jumps
        let d = "";
        for (let i = 0; i < invPts.length; i++) {
          const p = invPts[i];
          const prev = i > 0 ? invPts[i - 1] : null;
          const jump = !prev || Math.hypot(p[0] - prev[0], p[1] - prev[1]) > 70;
          d += `${jump ? "M" : "L"}${p[0].toFixed(1)},${p[1].toFixed(1)} `;
        }
        ctx.shape(drawLayer, "path", { d, fill: "none", stroke: "#6d28d9", "stroke-width": 3.2 });
      }

      const dOrigin = Math.hypot(Cpt[0] - ox, Cpt[1] - oy);
      const passesThroughO = Math.abs(dOrigin - rTarget) < 6;

      moveHandle(hC, Cpt[0], Cpt[1]);
      moveHandle(hRad, clamp(Cpt[0] + rTarget, 40, 600), Cpt[1]);

      ctx.status(
        passesThroughO
          ? "🌟 Circle passes through O — inversion uncurls it into an infinite straight line!"
          : "Drag circle center C until the blue rim touches O!",
        passesThroughO ? "good" : "",
      );
      addReadout(ctx, [
        ["Center Dist |OC|", `${(dOrigin / R).toFixed(2)} R`],
        ["Circle Radius r", `${(rTarget / R).toFixed(2)} R`],
        ["Inverted Image", passesThroughO ? "Straight Line!" : "Circle", passesThroughO ? "var(--success)" : undefined],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Touch Center O (Line!)", () => { Cpt = [ox + rTarget, oy]; ctx.sfx.win(); render(); }, { className: "geo-btn-violet" }),
      ctx.btn("Outside O (Circle)", () => { Cpt = [400, oy]; rTarget = 72; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
    ]);

    render();
  }

  // 5.7 Möbius Maps on C ∪ {∞} (NEW UG)
  function mountMobiusTransformations(ctx) {
    const svg = ctx.svg("Möbius conformal transformations mapping circles and lines in the complex plane", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200, scale = 92;

    let kind = "elliptic";
    let param = 0.65;

    const hParam = ctx.handle(handlesLayer, 320 + param * 140, 356, {
      color: "#6d28d9",
      r: 12,
      label: "z",
      pulse: true,
      onDrag: (px) => { param = clamp((px - 320) / 140, -1.2, 1.2); render(); },
    });

    function mobius(re, im) {
      // f(z) depending on mode
      let aRe = 1, aIm = 0, bRe = 0, bIm = 0, cRe = 0, cIm = 0, dRe = 1, dIm = 0;
      if (kind === "elliptic") {
        const ang = param * 1.4;
        aRe = Math.cos(ang); aIm = Math.sin(ang);
        dRe = Math.cos(ang); dIm = -Math.sin(ang);
      } else if (kind === "hyperbolic") {
        const k = Math.exp(param);
        aRe = k; dRe = 1 / k;
      } else if (kind === "cayley") {
        // Disk-to-upper-half blend: ((1-t)z + it*...) -> (z - i*p) / (1 - i*p*z)
        aRe = 1; bIm = -param * 0.65;
        cIm = -param * 0.65; dRe = 1;
      } else {
        // Parabolic translation + inversion z / (p*z + 1)
        aRe = 1; cRe = param * 0.55; dRe = 1;
      }
      const nr = aRe * re - aIm * im + bRe;
      const ni = aRe * im + aIm * re + bIm;
      const dr = cRe * re - cIm * im + dRe;
      const di = cRe * im + cIm * re + dIm;
      const den = Math.max(0.04, dr * dr + di * di);
      return [(nr * dr + ni * di) / den, (ni * dr - nr * di) / den];
    }

    function render() {
      drawLayer.replaceChildren();
      // Concentric circles & radial spokes mapped by f(z)
      for (const r of [0.35, 0.65, 0.95, 1.25]) {
        const pts = [];
        for (let i = 0; i <= 64; i++) {
          const th = (i / 64) * Math.PI * 2;
          const [u, v] = mobius(r * Math.cos(th), r * Math.sin(th));
          const sx = cx + u * scale, sy = cy - v * scale;
          if (sx >= 30 && sx <= 610 && sy >= 24 && sy <= 332) pts.push([sx, sy]);
        }
        if (pts.length > 2) {
          ctx.shape(drawLayer, "polyline", { points: polyStr(pts), fill: "none", stroke: "#0284c7", "stroke-width": 1.9, opacity: 0.78 });
        }
      }
      for (let k = 0; k < 8; k++) {
        const th = (k / 8) * Math.PI * 2;
        const pts = [];
        for (let j = 0; j <= 30; j++) {
          const r = 0.1 + (j / 30) * 1.3;
          const [u, v] = mobius(r * Math.cos(th), r * Math.sin(th));
          const sx = cx + u * scale, sy = cy - v * scale;
          if (sx >= 30 && sx <= 610 && sy >= 24 && sy <= 332) pts.push([sx, sy]);
        }
        if (pts.length > 2) {
          ctx.shape(drawLayer, "polyline", { points: polyStr(pts), fill: "none", stroke: "#0f6e56", "stroke-width": 1.7, opacity: 0.72 });
        }
      }

      ctx.shape(drawLayer, "line", { x1: 152, y1: 356, x2: 488, y2: 356, stroke: "var(--line-strong)", "stroke-width": 5, "stroke-linecap": "round" });
      moveHandle(hParam, 320 + param * 140, 356);

      ctx.status(`Möbius ${kind} flow keeps every grid crossing at exact 90° (conformal)!`, "good");
      addReadout(ctx, [
        ["Transform Class", kind[0].toUpperCase() + kind.slice(1)],
        ["Parameter", param.toFixed(2)],
        ["Angle Preservation", "90° Conformal everywhere"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "elliptic", label: "Elliptic" },
          { value: "hyperbolic", label: "Hyperbolic" },
          { value: "parabolic", label: "Parabolic" },
          { value: "cayley", label: "Disk Automorph" },
        ],
        kind,
        (v) => { kind = v; render(); },
      ),
    ]);

    render();
  }

  // 5.8 Great Circle vs Rhumb Line Navigation (NEW UG)
  function mountSphericalNavigation(ctx) {
    const svg = ctx.svg("Compare shortest great circle routes vs constant-heading rhumb lines on Earth", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200, R = 148;

    let lat1 = 0.65, lon1 = -0.85;
    let lat2 = 0.65, lon2 = 0.85;

    const toPx = (lat, lon) => {
      const p = GE.latLonTo3D(lat, lon);
      return [cx + p.x * R, cy - p.y * R];
    };
    const fromPx = (px, py) => {
      const rx = clamp((px - cx) / R, -0.9, 0.9);
      const ry = clamp((cy - py) / R, -0.9, 0.9);
      const rr = Math.hypot(rx, ry);
      const ux = rr > 0.9 ? (rx / rr) * 0.9 : rx;
      const uy = rr > 0.9 ? (ry / rr) * 0.9 : ry;
      const lat = Math.asin(clamp(uy, -0.92, 0.92));
      const lon = Math.asin(clamp(ux / Math.max(0.25, Math.cos(lat)), -0.95, 0.95));
      return [lat, lon];
    };

    const h1 = ctx.handle(handlesLayer, 0, 0, { color: "#0f6e56", r: 12, label: "A", pulse: true, onDrag: (px, py) => { [lat1, lon1] = fromPx(px, py); render(); } });
    const h2 = ctx.handle(handlesLayer, 0, 0, { color: "#0284c7", r: 12, label: "B", onDrag: (px, py) => { [lat2, lon2] = fromPx(px, py); render(); } });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--geo-svg-blue-fill)", stroke: "#0284c7", "stroke-width": 2.6 });
      // Latitude parallels
      for (const latVal of [-0.5, 0, 0.5]) {
        const y = cy - Math.sin(latVal) * R;
        const rx = Math.cos(latVal) * R;
        ctx.shape(drawLayer, "ellipse", { cx, cy: y, rx, ry: rx * 0.2, fill: "none", stroke: "var(--line-strong)", "stroke-width": 1.2, "stroke-dasharray": "4 4" });
      }

      const p1 = GE.latLonTo3D(lat1, lon1);
      const p2 = GE.latLonTo3D(lat2, lon2);
      const gcPts = GE.sphericalGreatCircle(p1, p2, 32).map((q) => [cx + q.x * R, cy - q.y * R]);
      ctx.shape(drawLayer, "polyline", { points: polyStr(gcPts), fill: "none", stroke: "#0f6e56", "stroke-width": 3.8, "stroke-linecap": "round" });

      // Rhumb line (linear in lat, lon)
      const rhPts = [];
      let rhLen = 0;
      let prev3 = p1;
      for (let i = 0; i <= 32; i++) {
        const t = i / 32;
        const lt = lat1 + (lat2 - lat1) * t;
        const ln = lon1 + (lon2 - lon1) * t;
        const q = GE.latLonTo3D(lt, ln);
        rhPts.push([cx + q.x * R, cy - q.y * R]);
        if (i > 0) rhLen += Math.acos(clamp(q.x * prev3.x + q.y * prev3.y + q.z * prev3.z, -1, 1));
        prev3 = q;
      }
      ctx.shape(drawLayer, "polyline", { points: polyStr(rhPts), fill: "none", stroke: "#d97706", "stroke-width": 2.6, "stroke-dasharray": "6 4" });

      const gcRad = Math.acos(clamp(p1.x * p2.x + p1.y * p2.y + p1.z * p2.z, -1, 1));
      const earthKm = 6371;
      moveHandle(h1, ...toPx(lat1, lon1));
      moveHandle(h2, ...toPx(lat2, lon2));

      ctx.status("Green Great Circle arcs north to beat the amber constant-compass Rhumb Line!", "good");
      addReadout(ctx, [
        ["Great Circle (Green)", `${Math.round(gcRad * earthKm).toLocaleString()} km`],
        ["Rhumb Line (Amber)", `${Math.round(rhLen * earthKm).toLocaleString()} km`],
        ["Distance Saved", `${Math.max(0, Math.round((rhLen - gcRad) * earthKm)).toLocaleString()} km`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("North Atlantic Arc", () => { lat1 = 0.72; lon1 = -0.88; lat2 = 0.78; lon2 = 0.85; ctx.sfx.win(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("Equator Match", () => { lat1 = 0; lon1 = -0.9; lat2 = 0; lon2 = 0.9; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
    ]);

    render();
  }

  // 5.9 Platonic Solids & Angle Defect (NEW UG)
  function mountPlatonicEulerPolyhedra(ctx) {
    const svg = ctx.svg("3D rotatable Platonic solids with Euler characteristic and vertex angle defect", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let solid = "icosa";
    let yaw = 0.55;
    let pitch = 0.38;

    const phi = (1 + Math.sqrt(5)) / 2;
    const solids = {
      tetra: {
        name: "Tetrahedron", p: 3, q: 3,
        V: [[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]],
        F: [[0, 1, 2], [0, 3, 1], [0, 2, 3], [1, 3, 2]],
      },
      cube: {
        name: "Cube", p: 4, q: 3,
        V: [[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],
        F: [[0,1,2,3],[4,5,6,7],[0,1,5,4],[2,3,7,6],[1,2,6,5],[0,3,7,4]],
      },
      octa: {
        name: "Octahedron", p: 3, q: 4,
        V: [[1.3,0,0],[-1.3,0,0],[0,1.3,0],[0,-1.3,0],[0,0,1.3],[0,0,-1.3]],
        F: [[0,2,4],[2,1,4],[1,3,4],[3,0,4],[2,0,5],[1,2,5],[3,1,5],[0,3,5]],
      },
      icosa: {
        name: "Icosahedron", p: 3, q: 5,
        V: [
          [-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],
          [0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],
          [phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1],
        ],
        F: [
          [0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],
          [1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
          [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],
          [4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1],
        ],
      },
    };

    const hOrbit = ctx.handle(handlesLayer, 420, 140, {
      color: "#6d28d9",
      r: 13,
      label: "↻",
      pulse: true,
      onDrag: (px, py) => { yaw = ((px - 320) / 170) * 2.2; pitch = clamp((200 - py) / 130, -1.2, 1.2); render(); },
    });

    function render() {
      drawLayer.replaceChildren();
      const s = solids[solid];
      const cy = Math.cos(yaw), sy = Math.sin(yaw);
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      const normScale = solid === "icosa" ? 0.68 : solid === "cube" ? 0.92 : 0.98;
      const proj = s.V.map(([x, y, z]) => {
        const x1 = x * cy - z * sy;
        const z1 = x * sy + z * cy;
        const y2 = y * cp - z1 * sp;
        const z2 = y * sp + z1 * cp;
        const sc = (106 * normScale) / (1 - z2 * 0.14);
        return [320 + x1 * sc, 200 - y2 * sc, z2];
      });

      const faces = s.F.map((f) => ({ f, z: f.reduce((acc, idx) => acc + proj[idx][2], 0) / f.length })).sort((a, b) => a.z - b.z);
      for (const { f, z } of faces) {
        const shade = clamp(Math.round(196 + z * 28), 140, 245);
        ctx.shape(drawLayer, "polygon", {
          points: f.map((i) => `${proj[i][0].toFixed(1)},${proj[i][1].toFixed(1)}`).join(" "),
          fill: `rgb(${shade - 25}, ${shade}, ${Math.min(255, shade + 18)})`,
          "fill-opacity": 0.84,
          stroke: "#0f6e56",
          "stroke-width": 2,
          "stroke-linejoin": "round",
        });
      }

      const V = s.V.length;
      const F = s.F.length;
      const E = (F * s.p) / 2;
      const faceAng = ((s.p - 2) * 180) / s.p;
      const defect = 360 - s.q * faceAng;

      moveHandle(hOrbit, clamp(320 + Math.sin(yaw) * 165, 50, 590), clamp(200 - Math.sin(pitch) * 130, 44, 356));

      ctx.status(`🌟 ${s.name}: V − E + F = ${V} − ${E} + ${F} = 2 · Total Defect = ${V}×${defect}° = 720°!`, "good");
      addReadout(ctx, [
        ["Schläfli {p, q}", `{${s.p}, ${s.q}}`],
        ["V − E + F", `${V} − ${E} + ${F} = 2`],
        ["Vertex Defect", `${defect}° (${V}×${defect}° = 720°)`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "tetra", label: "Tetra {3,3}" },
          { value: "cube", label: "Cube {4,3}" },
          { value: "octa", label: "Octa {3,4}" },
          { value: "icosa", label: "Icosa {3,5}" },
        ],
        solid,
        (v) => { solid = v; render(); },
      ),
    ]);

    render();
  }

  S.registerUnit("geometry", "u5-projective-non-euclidean", [
    {
      id: "triangle-centers-euler",
      tier: "ug",
      icon: "🧭",
      title: "Triangle Centers & Euler Line",
      prompt: "Pull corners A, B, C and watch O, G, and H march together along the Euler line!",
      speech: {
        en: "Drag any corner of the triangle and watch the circumcenter, centroid, and orthocenter stay on one straight line!",
        fr: "Déplace les sommets et observe le centre circonscrit, le centroïde et l'orthocentre rester alignés sur la droite d'Euler !",
        zh: "拖动三角形的三个顶点，看看外心、重心和垂心如何永远共线在欧拉线上！",
        yue: "拉動三角形嘅三個頂點，睇下外心、重心同垂心點樣永遠排喺同一條歐拉線上面！",
      },
      biggerIdea: {
        summary: "A triangle hides four distinct centers: the incenter I balances edges, the centroid G balances area, the circumcenter O reaches every corner equally, and the orthocenter H meets the altitudes. Amazingly, O, G, and H always share one straight line!",
        formula: "H − G = 2(G − O)   ⇒   HG : GO = 2 : 1",
        note: "Try dragging vertices onto a straight line — watch O and H race toward infinity safely guarded!",
      },
      mount: (ctx) => mountTriangleCentersEuler(wrapCtx(ctx)),
    },
    {
      id: "poincare-disk",
      tier: "ug",
      icon: "🌀",
      title: "Poincaré Disk Geodesics",
      prompt: "Drag A and B inside the hyperbolic universe where straight lines curve!",
      speech: {
        en: "In hyperbolic space, shortest paths bend away from the edge and parallels multiply!",
        fr: "Dans le disque hyperbolique, les plus courts chemins s'incurvent et les parallèles se multiplient !",
        zh: "在双曲庞加莱圆盘里，两点间的最短路径是一条垂直于边界的圆弧！",
        yue: "喺雙曲龐加萊圓盤入面，最短路徑係垂直於邊界嘅圓弧，平行線仲有無限條！",
      },
      biggerIdea: {
        summary: "In Poincaré's disk model of hyperbolic geometry (curvature K = −1), distances explode near the boundary rim. Geodesics are circular arcs orthogonal to the edge, and infinitely many lines through P never meet AB.",
        formula: "d_H(A,B) = arcosh(1 + 2|A−B|² / ((1−|A|²)(1−|B|²)))",
        note: "Drag A and B close to the boundary circle to watch d_H grow fast.",
      },
      mount: (ctx) => mountPoincareDisk(wrapCtx(ctx)),
    },
    {
      id: "projective-cross-ratio",
      tier: "ug",
      icon: "🛤️",
      title: "Projective Cross-Ratio",
      prompt: "Tilt the camera plane and move the eye — watch the cross-ratio stay untouched.",
      speech: {
        en: "Perspective stretches lengths, yet the cross-ratio of four points never changes!",
        fr: "La perspective déforme les longueurs, mais le birapport reste intact !",
        zh: "透视投影会改变线段长度，但四个点的交比却永远保持不变！",
        yue: "透視投影會拉長或者縮短線段，但四點嘅交比永遠唔會變！",
      },
      biggerIdea: {
        summary: "When railroad tracks vanish toward the horizon, lengths and simple midpoints distort completely. Yet Projective Geometry's cross-ratio (A,B;C,D) balances two opposite ratios so perspective cancels out.",
        formula: "(A, B; C, D) = (AC · BD) / (AD · BC) = (A′, B′; C′, D′)",
        note: "Drag the orange eye O or blue tilt handle ∠ and compare the readout.",
      },
      mount: (ctx) => mountProjectiveCrossRatio(wrapCtx(ctx)),
    },
    {
      id: "desargues-pappus",
      tier: "ug",
      icon: "🔺",
      title: "Desargues Perspective Triangles",
      prompt: "Drag projection center O — whenever rays align, side crossings snap onto one straight axis!",
      speech: {
        en: "Slide projection center O — whenever two triangles are in perspective from a point, their corresponding sides meet along one straight line!",
        fr: "Déplace le centre O : deux triangles homologiques d'un point ont leurs côtés qui se coupent sur une même droite !",
        zh: "拖动透视中心 O，两个透视三角形的对应边交点永远排成一条直线！",
        yue: "拉動透視中心 O，兩個透視三角形嘅對應邊交點永遠排成一條直線！",
      },
      biggerIdea: {
        summary: "Girard Desargues discovered a deep duality at the heart of projective geometry: two triangles are perspective from a point O if and only if the three intersections of their matching sides lie on one straight axis line ℓ!",
        formula: "AA′ ∩ BB′ ∩ CC′ = O  ⇔  (AB∩A′B′), (BC∩B′C′), (CA∩C′A′) collinear",
        note: "Drag the bottom scale handle ⇄ to slide the blue triangle along the rays.",
      },
      mount: (ctx) => mountDesarguesPappus(wrapCtx(ctx)),
    },
    {
      id: "pole-polar-duality",
      tier: "ug",
      icon: "⚖️",
      title: "Pole-Polar Conic Duality",
      prompt: "Drag pole P toward or inside the circle to see its dual polar line sweep past!",
      speech: {
        en: "Move pole P across the circle boundary and watch its dual polar line dance inversely!",
        fr: "Déplace le pôle P dedans ou dehors et observe sa droite polaire duale se déplacer à l'inverse !",
        zh: "内外拖动极点 P，看看它的对偶极线怎样反比例掠过平面！",
        yue: "內外拉動極點 P，睇下佢嘅對偶極線點樣反比例掃過平面！",
      },
      biggerIdea: {
        summary: "Every point P (the pole) pairs with a unique line p (the polar) via x₀x + y₀y = R². Pushing P closer to the center sends its polar line flying out toward infinity — turning points into lines and lines into points!",
        formula: "x₀x + y₀y = R²   ·   |OP| · |OQ| = R²",
        note: "Snap P onto the rim to watch the polar become the tangent line.",
      },
      mount: (ctx) => mountPolePolarDuality(wrapCtx(ctx)),
    },
    {
      id: "circle-inversion",
      tier: "ug",
      icon: "🔮",
      title: "Circle Inversion r′ = R²/r",
      prompt: "Drag a circle through the inversion center O — watch it unfurl into an infinite straight line!",
      speech: {
        en: "Slide a circle over the inversion center O and watch it burst open into a crisp straight line!",
        fr: "Fais passer le cercle par le centre d'inversion O et regarde-le s'ouvrir en ligne droite !",
        zh: "把圆拉过反演中心 O，看看圆圈怎样瞬间展开成一条笔直的直线！",
        yue: "將圓拉過反演中心 O，睇下圓圈點樣瞬間展開成一條直線！",
      },
      biggerIdea: {
        summary: "Inversion flips distances inside-out across a circle of radius R: r′ = R²/r. Because O itself maps to the point at infinity, any circle touching O must shoot through ∞ — making it a straight line!",
        formula: "z ↦ R² / z̄   (angles preserved; circles through O ↔ lines)",
        note: "Tap Touch Center O to lock the boundary right onto O.",
      },
      mount: (ctx) => mountCircleInversion(wrapCtx(ctx)),
    },
    {
      id: "mobius-transformations",
      tier: "ug",
      icon: "🌐",
      title: "Möbius Maps on ℂ ∪ {∞}",
      prompt: "Pull fixed points and twist the Möbius grid — circles always map to circles or lines!",
      speech: {
        en: "Twist elliptic, hyperbolic, and parabolic Möbius flows while every grid corner stays 90 degrees!",
        fr: "Explore les flots de Möbius elliptiques, hyperboliques et paraboliques tout en gardant des angles de 90° !",
        zh: "切换椭圆、双曲和抛物莫比乌斯变换，看看所有网格交叉角始终保持九十度！",
        yue: "切換橢圓、雙曲同拋物莫比烏斯變換，睇下網格交叉角點樣永遠保持九十度！",
      },
      biggerIdea: {
        summary: "Möbius maps f(z) = (az+b)/(cz+d) are the conformal symmetries of the Riemann sphere ℂ ∪ {∞}. They preserve angles everywhere and transform the family of circles and lines into itself!",
        formula: "f(z) = (az + b)/(cz + d),   ad − bc ≠ 0",
        note: "Compare Elliptic rotation, Hyperbolic stretch, and Cayley Disk automorphisms.",
      },
      mount: (ctx) => mountMobiusTransformations(wrapCtx(ctx)),
    },
    {
      id: "spherical-navigation",
      tier: "ug",
      icon: "✈️",
      title: "Great Circle vs Rhumb Line",
      prompt: "Drag departure and arrival cities — see why flights arc north over the globe!",
      speech: {
        en: "Compare a constant-compass rhumb line with the shorter great-circle route that arcs toward the pole!",
        fr: "Compare la loxodromie à cap constant avec le plus court chemin orthodromique qui monte vers le pôle !",
        zh: "对比等方位角的恒向线和向高纬度弯曲的最短大圆航线！",
        yue: "對比等方位角嘅恒向線同向極地彎曲嘅最短大圓航線！",
      },
      biggerIdea: {
        summary: "Flying due East along a high-latitude parallel feels straight on a flat map, yet curving closer to the pole shrinks the circle radius and cuts kilometers off the trip — the great-circle orthodrome!",
        formula: "cos d = sin φ₁ sin φ₂ + cos φ₁ cos φ₂ cos Δλ",
        note: "Try North Atlantic Arc vs Equator Match (where both curves coincide).",
      },
      mount: (ctx) => mountSphericalNavigation(wrapCtx(ctx)),
    },
    {
      id: "platonic-euler-polyhedra",
      tier: "ug",
      icon: "💎",
      title: "Platonic Solids & Angle Defect",
      prompt: "Spin the 5 Platonic solids and verify why only 5 regular convex polyhedra can exist!",
      speech: {
        en: "Rotate the Platonic solids and add up the missing angle around every corner to get 720 degrees!",
        fr: "Fais tourner les solides de Platon et additionne les défauts angulaires pour retrouver 720 degrés !",
        zh: "旋转柏拉图正多面体，算算所有顶点的角亏之和为什么永远等于七百二十度！",
        yue: "轉動柏拉圖正多面體，計下所有頂點角虧總和點解永遠等於七百二十度！",
      },
      biggerIdea: {
        summary: "To fold identical regular p-gons around a convex corner, the faces meeting there must sum to strictly LESS than 360° — leaving a positive angle defect δ = 360° − q·α. Only five {p,q} pairs satisfy that rule, and Descartes proved Σδ = 720°!",
        formula: "V − E + F = 2   ·   Σ_v (2π − Σ θ_i) = 4π = 720°",
        note: "Drag ↻ to inspect the Icosahedron's 12 vertices (12 × 60° = 720°).",
      },
      mount: (ctx) => mountPlatonicEulerPolyhedra(wrapCtx(ctx)),
    },
  ]);
})();
