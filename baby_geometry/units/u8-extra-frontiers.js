/* Unit 8 · Extra Material, Frontier Geometry & Case Studies (isExtra: true across all tiers) */
(() => {
  const S = window.StemStudio;
  const G = window.GeoLab;
  const GE = window.StemEngines?.geometry;
  const C = window.StemEngines?.common;
  if (!S || !G) return;
  const { clamp, wrapCtx, moveHandle, addReadout, ctrlRow, polyStr, fmt, safeDiv } = G;

  // 8.1 Origami Kawasaki & Miura-ori (MS Extra)
  function mountOrigamiKawasakiMiura(ctx) {
    const svg = ctx.svg("Flat-foldable 4-crease origami vertex testing Kawasaki and Maekawa theorems", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200, R = 135;

    let angs = [0, 75, 180, 285]; // degrees around vertex
    const labels = ["c₁", "c₂", "c₃", "c₄"];

    const handles = angs.map((deg, i) =>
      ctx.handle(handlesLayer, cx + R * Math.cos((deg * Math.PI) / 180), cy + R * Math.sin((deg * Math.PI) / 180), {
        color: i % 2 === 0 ? "#0f6e56" : "#dc5434",
        r: 11,
        label: labels[i],
        pulse: i === 1,
        onDrag: (px, py) => {
          let d = (Math.atan2(py - cy, px - cx) * 180) / Math.PI;
          if (d < 0) d += 360;
          angs[i] = Math.round(d);
          render();
        },
      }),
    );

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--geo-svg-cream-fill)", stroke: "var(--ink)", "stroke-width": 2.4 });

      const sorted = angs.map((a, i) => ({ a, i })).sort((u, v) => u.a - v.a);
      const sectors = [];
      for (let k = 0; k < 4; k++) {
        const cur = sorted[k].a;
        const nxt = sorted[(k + 1) % 4].a;
        sectors.push(((nxt - cur + 360) % 360));
      }

      const altSum = sectors[0] - sectors[1] + sectors[2] - sectors[3];
      const flatFoldable = Math.abs(altSum) <= 4;

      sorted.forEach((item, k) => {
        const rad = (item.a * Math.PI) / 180;
        const isMountain = k !== 3; // 3 Mountains, 1 Valley -> |M - V| = 2!
        ctx.shape(drawLayer, "line", {
          x1: cx,
          y1: cy,
          x2: cx + R * Math.cos(rad),
          y2: cy + R * Math.sin(rad),
          stroke: isMountain ? "#dc5434" : "#0284c7",
          "stroke-width": 3.5,
          "stroke-dasharray": isMountain ? "none" : "6 4",
        });
      });

      angs.forEach((deg, i) => {
        const rad = (deg * Math.PI) / 180;
        moveHandle(handles[i], cx + R * Math.cos(rad), cy + R * Math.sin(rad));
      });

      ctx.status(
        flatFoldable
          ? "🌟 Flat-foldable! α₁ − α₂ + α₃ − α₄ ≈ 0° (Kawasaki) & 3M − 1V = 2 (Maekawa)!"
          : `Alternating sum = ${altSum}° ≠ 0° — paper jams and cannot fold flat!`,
        flatFoldable ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Sector Angles", sectors.map((s) => `${s}°`).join(" · ")],
        ["α₁ − α₂ + α₃ − α₄", `${altSum}°`, flatFoldable ? "var(--success)" : "var(--geo-svg-red)"],
        ["Miura-ori Flat?", flatFoldable ? "Yes! (0°)" : "No (Jams)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Miura-ori Snap (82°)", () => { angs = [0, 82, 180, 278]; ctx.sfx.win(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("Orthogonal 90°", () => { angs = [0, 90, 180, 270]; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
    ]);

    render();
  }

  // 8.2 GPS Trilateration & GDOP (UG Extra)
  function mountGpsTrilaterationHyperboloids(ctx) {
    const svg = ctx.svg("GPS trilateration circles and Geometric Dilution of Precision (GDOP)", "0 0 640 400");
    ctx.stage.append(svg);

    const clipUrl = G.makeClip(ctx, svg, "gps-clip", "rect", { x: 8, y: 8, width: 624, height: 384, rx: 12 });
    const drawLayer = ctx.shape(svg, "g", { "clip-path": clipUrl });
    const handlesLayer = ctx.shape(svg, "g", {});

    let sats = [[130, 84], [510, 92], [320, 326]];
    let rx = [320, 195];

    const hSats = sats.map((s, i) =>
      ctx.handle(handlesLayer, s[0], s[1], {
        color: "#0284c7",
        r: 12,
        label: `S${i + 1}`,
        onDrag: (px, py) => { sats[i] = [clamp(px, 44, 596), clamp(py, 40, 360)]; render(); },
      }),
    );
    const hRx = ctx.handle(handlesLayer, rx[0], rx[1], {
      color: "#dc5434",
      r: 11,
      label: "📍",
      pulse: true,
      onDrag: (px, py) => { rx = [clamp(px, 60, 580), clamp(py, 60, 340)]; render(); },
    });

    function render() {
      drawLayer.replaceChildren();
      const unitVectors = [];
      for (const s of sats) {
        const dx = s[0] - rx[0], dy = s[1] - rx[1];
        const r = Math.hypot(dx, dy) || 1;
        unitVectors.push([dx / r, dy / r]);
        ctx.shape(drawLayer, "circle", { cx: s[0], cy: s[1], r, fill: "none", stroke: "#0284c7", "stroke-width": 2, "stroke-dasharray": "5 4", opacity: 0.72 });
        ctx.shape(drawLayer, "line", { x1: s[0], y1: s[1], x2: rx[0], y2: rx[1], stroke: "var(--muted)", "stroke-width": 1.3 });
      }

      // Compute 2D GDOP from H = [cos_i, sin_i] -> trace((H^T H)^-1)
      let a = 0, b = 0, d = 0;
      for (const [ux, uy] of unitVectors) { a += ux * ux; b += ux * uy; d += uy * uy; }
      const det = a * d - b * b;
      const gdop = det > 0.02 ? Math.sqrt((a + d) / det) : 99.9;

      sats.forEach((s, i) => moveHandle(hSats[i], s[0], s[1]));
      moveHandle(hRx, rx[0], rx[1]);

      const good = gdop < 2.5;
      ctx.status(
        good ? `🌟 Wide satellite spread gives sharp GPS lock (GDOP = ${gdop.toFixed(2)})!` : `⚠️ Narrow satellite cluster hurts accuracy (GDOP = ${gdop.toFixed(1)})! Spread S₁, S₂, S₃!`,
        good ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Satellites", "3 active range rings"],
        ["2D GDOP", gdop >= 99 ? "> 99 (Collinear!)" : gdop.toFixed(2), good ? "var(--success)" : "var(--geo-svg-red)"],
        ["Fix Quality", good ? "Sharp Triangle Lock" : "Stretched Error Zone"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Wide Sky Spread", () => { sats = [[130, 84], [510, 92], [320, 326]]; ctx.sfx.win(); render(); }, { className: "geo-btn-mint" }),
      ctx.btn("Clustered (High GDOP)", () => { sats = [[120, 90], [175, 86], [230, 95]]; ctx.sfx.boing(); render(); }, { className: "geo-btn-amber" }),
    ]);

    render();
  }

  // 8.3 Penrose Aperiodic Kites & Darts (PhD Extra)
  function mountPenroseQuasicrystals(ctx) {
    const svg = ctx.svg("Penrose aperiodic P2 kites and darts inflation with 5-fold symmetry", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const phi = (1 + Math.sqrt(5)) / 2;
    let level = 2;
    let rotDeg = 0;

    const hRot = ctx.handle(handlesLayer, 490, 200, {
      color: "#6d28d9",
      r: 12,
      label: "↻",
      pulse: true,
      onDrag: (px, py) => { rotDeg = Math.round((Math.atan2(py - 200, px - 320) * 180) / Math.PI); render(); },
    });

    // Robinson triangle deflation (0 = Acute 36-72-72 half-kite, 1 = Obtuse 108-36-36 half-dart)
    function subdivide(tris) {
      const next = [];
      for (const { type, A, B, C } of tris) {
        if (type === 0) {
          const P = [A[0] + (B[0] - A[0]) / phi, A[1] + (B[1] - A[1]) / phi];
          next.push({ type: 0, A: C, B: P, C: B });
          next.push({ type: 1, A: P, B: C, C: A });
        } else {
          const Q = [B[0] + (A[0] - B[0]) / phi, B[1] + (A[1] - B[1]) / phi];
          const R = [B[0] + (C[0] - B[0]) / phi, B[1] + (C[1] - B[1]) / phi];
          next.push({ type: 1, A: R, B: C, C: A });
          next.push({ type: 1, A: Q, B: R, C: B });
          next.push({ type: 0, A: R, B: Q, C: A });
        }
      }
      return next;
    }

    function render() {
      drawLayer.replaceChildren();
      const cx = 320, cy = 200, rad = 166;
      let tris = [];
      const rot = (rotDeg * Math.PI) / 180;
      for (let i = 0; i < 10; i++) {
        const a1 = rot + ((2 * i - 1) * Math.PI) / 10;
        const a2 = rot + ((2 * i + 1) * Math.PI) / 10;
        const B = [cx + rad * Math.cos(a1), cy + rad * Math.sin(a1)];
        const C = [cx + rad * Math.cos(a2), cy + rad * Math.sin(a2)];
        tris.push(i % 2 === 0 ? { type: 0, A: [cx, cy], B, C } : { type: 0, A: [cx, cy], B: C, C: B });
      }
      for (let s = 0; s < level; s++) tris = subdivide(tris);

      let n0 = 0, n1 = 0;
      for (const t of tris) {
        if (t.type === 0) n0++;
        else n1++;
        ctx.shape(drawLayer, "polygon", {
          points: polyStr([t.A, t.B, t.C]),
          fill: t.type === 0 ? "var(--geo-svg-green-fill)" : "var(--geo-svg-amber-fill)",
          stroke: t.type === 0 ? "#0f6e56" : "#b45309",
          "stroke-width": level >= 3 ? 0.9 : 1.5,
        });
      }

      moveHandle(hRot, cx + 162 * Math.cos(rot), cy + 162 * Math.sin(rot));

      const ratio = n1 > 0 ? n0 / n1 : phi;
      ctx.status(`Level ${level} Penrose sun: ${n0 / 2} Kites & ${n1 / 2} Darts — ratio ${ratio.toFixed(4)} → φ = 1.6180!`, "good");
      addReadout(ctx, [
        ["Deflation Level", String(level)],
        ["Half-Kites / Half-Darts", `${n0} / ${n1}`],
        ["Ratio → Golden φ", ratio.toFixed(4), "var(--success)"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([0, 1, 2, 3].map((l) => ({ value: l, label: `Step ${l}` })), level, (v) => { level = Number(v); render(); }),
    ]);

    render();
  }

  // 8.4 Robotic Arm IK Workspace (UG Extra)
  function mountRoboticIkWorkspace(ctx) {
    const svg = ctx.svg("Two-link robotic arm inverse kinematics and annular reachable workspace", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const bx = 320, by = 220;
    const L1 = 112, L2 = 76;

    let target = [420, 145];
    let elbowSign = 1;

    const hT = ctx.handle(handlesLayer, target[0], target[1], {
      color: "#dc5434",
      r: 12,
      label: "🎯",
      pulse: true,
      onDrag: (px, py) => { target = [clamp(px, 80, 560), clamp(py, 44, 360)]; render(); },
    });

    function render() {
      drawLayer.replaceChildren();
      // Annular workspace |L1-L2| <= r <= L1+L2
      ctx.shape(drawLayer, "circle", { cx: bx, cy: by, r: L1 + L2, fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.25, stroke: "#0f6e56", "stroke-width": 2, "stroke-dasharray": "6 4" });
      ctx.shape(drawLayer, "circle", { cx: bx, cy: by, r: Math.abs(L1 - L2), fill: "var(--surface)", stroke: "#dc5434", "stroke-width": 1.8, "stroke-dasharray": "4 4" });

      const dx = target[0] - bx, dy = target[1] - by;
      const dRaw = Math.hypot(dx, dy);
      const reachable = dRaw <= L1 + L2 && dRaw >= Math.abs(L1 - L2);
      const d = clamp(dRaw, Math.abs(L1 - L2) + 0.5, L1 + L2 - 0.5);

      const cosT2 = clamp((d * d - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
      const t2 = elbowSign * Math.acos(cosT2);
      const aim = Math.atan2(dy, dx);
      const t1 = aim - Math.atan2(L2 * Math.sin(t2), L1 + L2 * Math.cos(t2));

      const elbow = [bx + L1 * Math.cos(t1), by + L1 * Math.sin(t1)];
      const hand = [elbow[0] + L2 * Math.cos(t1 + t2), elbow[1] + L2 * Math.sin(t1 + t2)];

      ctx.shape(drawLayer, "line", { x1: bx, y1: by, x2: elbow[0], y2: elbow[1], stroke: "#0284c7", "stroke-width": 9, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: elbow[0], y1: elbow[1], x2: hand[0], y2: hand[1], stroke: "#0f6e56", "stroke-width": 7, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "circle", { cx: bx, cy: by, r: 9, fill: "var(--ink)" });
      ctx.shape(drawLayer, "circle", { cx: elbow[0], cy: elbow[1], r: 7, fill: "#fbbf24", stroke: "#0f172a", "stroke-width": 2 });

      moveHandle(hT, target[0], target[1]);
      const detJ = L1 * L2 * Math.sin(t2);

      ctx.status(
        reachable
          ? `🌟 Inside annular workspace! det(J) = ${Math.round(detJ)} (${Math.abs(detJ) < 600 ? "near singularity!" : "smooth IK"})`
          : "⚠️ Target outside annular workspace [|L₁−L₂|, L₁+L₂] — arm reaches as close as it can!",
        reachable ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Target Dist r", `${Math.round(dRaw)} px (range ${Math.abs(L1 - L2)}–${L1 + L2})`],
        ["Elbow Mode", elbowSign > 0 ? "Elbow-Down" : "Elbow-Up"],
        ["Jacobian det(J)", `${Math.round(detJ)}`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("⇄ Flip Elbow", () => { elbowSign *= -1; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
      ctx.btn("Singular Edge", () => { target = [bx + L1 + L2, by]; ctx.sfx.boing(); render(); }, { className: "geo-btn-amber" }),
    ]);

    render();
  }

  // 8.5 Challenge Lab: Napoleon & Morley Trisector Theorem (HS Extra)
  function mountNapoleonMorleyLab(ctx) {
    const svg = ctx.svg("Napoleon equilateral outer triangles and Morley angle trisector equilateral triangle", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    let mode = "morley";
    let A = [165, 295], B = [485, 295], Cpt = [265, 92];

    const hVerts = [A, B, Cpt].map((p, i) =>
      ctx.handle(handlesLayer, p[0], p[1], {
        color: "#0f6e56",
        r: 12,
        label: ["A", "B", "C"][i],
        pulse: i === 2,
        onDrag: (px, py) => {
          const v = [clamp(px, 60, 580), clamp(py, 52, 348)];
          if (i === 0) A = v; else if (i === 1) B = v; else Cpt = v;
          render();
        },
      }),
    );

    function lineHit(p1, a1, p2, a2) {
      const dx1 = Math.cos(a1), dy1 = Math.sin(a1), dx2 = Math.cos(a2), dy2 = Math.sin(a2);
      const den = dx1 * dy2 - dy1 * dx2;
      if (Math.abs(den) < 1e-5) return p1;
      const t = ((p2[0] - p1[0]) * dy2 - (p2[1] - p1[1]) * dx2) / den;
      return [p1[0] + t * dx1, p1[1] + t * dy1];
    }

    function ccwAngle(V, P1, P2) {
      let a1 = Math.atan2(P1[1] - V[1], P1[0] - V[0]);
      let a2 = Math.atan2(P2[1] - V[1], P2[0] - V[0]);
      let d = a2 - a1;
      while (d <= -Math.PI) d += 2 * Math.PI;
      while (d > Math.PI) d -= 2 * Math.PI;
      return { base: a1, sweep: d };
    }

    function render() {
      drawLayer.replaceChildren();
      const area = Math.abs((B[0] - A[0]) * (Cpt[1] - A[1]) - (B[1] - A[1]) * (Cpt[0] - A[0])) / 2;
      ctx.shape(drawLayer, "polygon", { points: polyStr([A, B, Cpt]), fill: "var(--geo-svg-cream-fill)", stroke: "var(--ink)", "stroke-width": 2.6 });

      if (area < 140) {
        moveHandle(hVerts[0], A[0], A[1]);
        moveHandle(hVerts[1], B[0], B[1]);
        moveHandle(hVerts[2], Cpt[0], Cpt[1]);
        ctx.status("⚠️ Collinear triangle — drag a vertex off the line!", "warn");
        addReadout(ctx, [["Area", "0 (Collinear)"], ["Theorem", mode === "morley" ? "Morley" : "Napoleon"]]);
        return;
      }

      if (mode === "morley") {
        const angA = ccwAngle(A, B, Cpt);
        const angB = ccwAngle(B, Cpt, A);
        const angC = ccwAngle(Cpt, A, B);

        const aAB1 = angA.base + angA.sweep / 3, aAC1 = angA.base + (2 * angA.sweep) / 3;
        const bBC1 = angB.base + angB.sweep / 3, bBA1 = angB.base + (2 * angB.sweep) / 3;
        const cCA1 = angC.base + angC.sweep / 3, cCB1 = angC.base + (2 * angC.sweep) / 3;

        const P = lineHit(B, bBA1, Cpt, cCA1); // opposite A (between B and C)
        const Q = lineHit(Cpt, cCB1, A, aAB1); // opposite B
        const R = lineHit(A, aAC1, B, bBC1); // opposite C

        for (const [v, pt] of [[A, Q], [A, R], [B, P], [B, R], [Cpt, P], [Cpt, Q]]) {
          ctx.shape(drawLayer, "line", { x1: v[0], y1: v[1], x2: pt[0], y2: pt[1], stroke: "#0284c7", "stroke-width": 1.6, "stroke-dasharray": "4 3", opacity: 0.75 });
        }
        ctx.shape(drawLayer, "polygon", { points: polyStr([P, Q, R]), fill: "#fbbf24", "fill-opacity": 0.75, stroke: "#b45309", "stroke-width": 3 });
        const s1 = Math.hypot(P[0] - Q[0], P[1] - Q[1]);
        const s2 = Math.hypot(Q[0] - R[0], Q[1] - R[1]);
        const s3 = Math.hypot(R[0] - P[0], R[1] - P[1]);
        ctx.status(`🌟 Morley's Miracle: all 3 inner sides match (${s1.toFixed(1)}, ${s2.toFixed(1)}, ${s3.toFixed(1)}) — ALWAYS equilateral!`, "good");
        addReadout(ctx, [["Inner Sides", `${s1.toFixed(1)}, ${s2.toFixed(1)}, ${s3.toFixed(1)}`], ["Equilateral?", "Exact 60°-60°-60°!"]]);
      } else {
        const sign = Math.sign((B[0] - A[0]) * (Cpt[1] - A[1]) - (B[1] - A[1]) * (Cpt[0] - A[0])) || 1;
        const outerApex = (p1, p2) => {
          const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2;
          const dx = p2[0] - p1[0], dy = p2[1] - p1[1];
          const k = (Math.sqrt(3) / 2) * sign;
          return [mx + dy * k, my - dx * k];
        };
        const cents = [];
        for (const [p1, p2] of [[A, B], [B, Cpt], [Cpt, A]]) {
          const ap = outerApex(p1, p2);
          ctx.shape(drawLayer, "polygon", { points: polyStr([p1, p2, ap]), fill: "var(--geo-svg-blue-fill)", "fill-opacity": 0.45, stroke: "#0284c7", "stroke-width": 2 });
          cents.push([(p1[0] + p2[0] + ap[0]) / 3, (p1[1] + p2[1] + ap[1]) / 3]);
        }
        ctx.shape(drawLayer, "polygon", { points: polyStr(cents), fill: "#d4f3e5", "fill-opacity": 0.72, stroke: "#0f6e56", "stroke-width": 3 });
        const s1 = Math.hypot(cents[0][0] - cents[1][0], cents[0][1] - cents[1][1]);
        const s2 = Math.hypot(cents[1][0] - cents[2][0], cents[1][1] - cents[2][1]);
        ctx.status(`🌟 Napoleon's Theorem: outer equilateral centroids form an exact equilateral triangle (${s1.toFixed(1)} = ${s2.toFixed(1)})!`, "good");
        addReadout(ctx, [["Centroid Triangle", `${s1.toFixed(1)} × ${s2.toFixed(1)}`], ["Equilateral?", "Always 60°-60°-60°!"]]);
      }

      moveHandle(hVerts[0], A[0], A[1]);
      moveHandle(hVerts[1], B[0], B[1]);
      moveHandle(hVerts[2], Cpt[0], Cpt[1]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "morley", label: "Morley Trisectors" }, { value: "napoleon", label: "Napoleon Centers" }], mode, (v) => { mode = v; render(); }),
    ]);

    render();
  }

  // 8.6 Steiner Chain Porism (UG Extra)
  function mountSteinerChainsPorism(ctx) {
    const svg = ctx.svg("Steiner chain of n tangent circles rotating cleanly inside an annulus", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const cx = 320, cy = 200, R = 154;
    let nBeads = 6;
    let shiftX = 36;
    let spinDeg = 0;

    const hInner = ctx.handle(handlesLayer, cx + shiftX, cy, {
      color: "#d97706",
      r: 12,
      label: "O₂",
      onDrag: (px) => { shiftX = clamp(px - cx, -55, 55); render(); },
    });
    const hSpin = ctx.handle(handlesLayer, cx + R, cy, {
      color: "#6d28d9",
      r: 12,
      label: "↻",
      pulse: true,
      onDrag: (px, py) => { spinDeg = Math.round((Math.atan2(py - cy, px - cx) * 180) / Math.PI); render(); },
    });

    function invertPt(pt, ox, oy, rad) {
      const dx = pt[0] - ox, dy = pt[1] - oy;
      const d2 = Math.max(1e-4, dx * dx + dy * dy);
      return [ox + (rad * rad * dx) / d2, oy + (rad * rad * dy) / d2];
    }

    function render() {
      drawLayer.replaceChildren();
      // Compute concentric radius ratio (R - r)/(R + r) = sin(pi / n) in inverted concentric frame!
      const s = Math.sin(Math.PI / nBeads);
      const rRing = (1 - s) / (1 + s); // in unit disk
      const rMid = (1 + rRing) * 0.5;
      const rBead = (1 - rRing) * 0.5;

      // Apply Möbius translation z -> (z + a)/(1 + a*z) where a = shiftX / (R * 1.4)
      const a = shiftX / (R * 1.45);
      const mob = (x, y) => {
        const nr = x + a, ni = y;
        const dr = 1 + a * x, di = a * y;
        const den = dr * dr + di * di || 1;
        return [cx + ((nr * dr + ni * di) / den) * R, cy + ((ni * dr - nr * di) / den) * R];
      };

      const mapCircle = (u, v, rad) => {
        // Sample 3 points on circle in unit disk, find Euclidean circumcircle in screen coords
        const p1 = mob(u + rad, v), p2 = mob(u - rad, v), p3 = mob(u, v + rad);
        return GE.triangleCenters({ x: p1[0], y: p1[1] }, { x: p2[0], y: p2[1] }, { x: p3[0], y: p3[1] });
      };

      ctx.shape(drawLayer, "circle", { cx, cy, r: R, fill: "var(--surface-low)", stroke: "var(--ink)", "stroke-width": 2.8 });
      const inner = mapCircle(0, 0, rRing);
      if (!inner.collinear) {
        ctx.shape(drawLayer, "circle", { cx: inner.circumcenter.x, cy: inner.circumcenter.y, r: inner.circumradius, fill: "var(--surface)", stroke: "#d97706", "stroke-width": 2.8 });
        moveHandle(hInner, inner.circumcenter.x, inner.circumcenter.y);
      }

      const spin = (spinDeg * Math.PI) / 180;
      for (let i = 0; i < nBeads; i++) {
        const ang = spin + (i * 2 * Math.PI) / nBeads;
        const bead = mapCircle(rMid * Math.cos(ang), rMid * Math.sin(ang), rBead);
        if (!bead.collinear && bead.circumradius < 200) {
          ctx.shape(drawLayer, "circle", {
            cx: bead.circumcenter.x,
            cy: bead.circumcenter.y,
            r: bead.circumradius,
            fill: i % 2 === 0 ? "var(--geo-svg-green-fill)" : "var(--geo-svg-blue-fill)",
            "fill-opacity": 0.72,
            stroke: i % 2 === 0 ? "#0f6e56" : "#0284c7",
            "stroke-width": 2.2,
          });
        }
      }

      moveHandle(hSpin, cx + R * Math.cos(spin), cy + R * Math.sin(spin));

      ctx.status(`🌟 Steiner's Porism: spin ↻ anywhere — all ${nBeads} beads stay mutually tangent forever!`, "good");
      addReadout(ctx, [
        ["Chain Beads (n)", String(nBeads)],
        ["Rotation Angle", `${spinDeg}°`],
        ["Eccentric Offset", `${Math.round(shiftX)} px`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([4, 5, 6, 8, 10].map((k) => ({ value: k, label: `${k} Beads` })), nBeads, (v) => { nBeads = Number(v); render(); }),
    ]);

    render();
  }

  // 8.7 Billiards: Caustics vs Chaos (MS Extra)
  function mountBilliardsCausticsErgodic(ctx) {
    const svg = ctx.svg("Billiard ball trajectories inside an elliptical table vs a chaotic Bunimovich stadium", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200;

    let table = "ellipse";
    let aimDeg = 32;
    let bounces = 24;

    const hAim = ctx.handle(handlesLayer, 440, 120, {
      color: "#dc5434",
      r: 12,
      label: "🎱",
      pulse: true,
      onDrag: (px, py) => { aimDeg = Math.round((Math.atan2(py - cy, px - 220) * 180) / Math.PI); render(); },
    });

    function traceEllipse() {
      const a = 210, b = 135;
      let x = -100, y = 0;
      const rad = (aimDeg * Math.PI) / 180;
      let vx = Math.cos(rad), vy = Math.sin(rad);
      const pts = [[cx + x, cy + y]];
      for (let step = 0; step < bounces; step++) {
        // Intersect x + t*vx, y + t*vy with (x/a)^2 + (y/b)^2 = 1
        const A = (vx * vx) / (a * a) + (vy * vy) / (b * b);
        const B = 2 * ((x * vx) / (a * a) + (y * vy) / (b * b));
        const C0 = (x * x) / (a * a) + (y * y) / (b * b) - 1;
        const t = (-B + Math.sqrt(Math.max(0, B * B - 4 * A * C0))) / (2 * A);
        x += t * vx; y += t * vy;
        pts.push([cx + x, cy + y]);
        // Normal (x/a^2, y/b^2)
        let nx = x / (a * a), ny = y / (b * b);
        const nm = Math.hypot(nx, ny) || 1;
        nx /= nm; ny /= nm;
        const dot = vx * nx + vy * ny;
        vx -= 2 * dot * nx; vy -= 2 * dot * ny;
      }
      return pts;
    }

    function traceStadium() {
      // Stadium: straight top/bottom |x|<=85, y=±125, semicircles of R=125 at x=±85
      const halfW = 85, R = 125;
      let x = -100, y = 0;
      const rad = (aimDeg * Math.PI) / 180;
      let vx = Math.cos(rad), vy = Math.sin(rad);
      const pts = [[cx + x, cy + y]];
      for (let step = 0; step < bounces; step++) {
        let bestT = 1e9, nx = 0, ny = 1;
        // Top/bottom walls
        for (const sgn of [-1, 1]) {
          const ty = (sgn * R - y) / (vy || 1e-9);
          if (ty > 1e-3 && ty < bestT) {
            const xh = x + ty * vx;
            if (Math.abs(xh) <= halfW) { bestT = ty; nx = 0; ny = sgn; }
          }
        }
        // Left/right semicircles
        for (const sx of [-halfW, halfW]) {
          const dx = x - sx, dy = y;
          const B = 2 * (dx * vx + dy * vy), C0 = dx * dx + dy * dy - R * R;
          const disc = B * B - 4 * C0;
          if (disc >= 0) {
            const t = (-B + Math.sqrt(disc)) / 2;
            const xh = x + t * vx;
            if (t > 1e-3 && t < bestT && (sx < 0 ? xh <= -halfW : xh >= halfW)) {
              bestT = t;
              const yh = y + t * vy;
              const m = Math.hypot(xh - sx, yh) || 1;
              nx = (xh - sx) / m; ny = yh / m;
            }
          }
        }
        if (bestT > 1e5) break;
        x += bestT * vx; y += bestT * vy;
        pts.push([cx + x, cy + y]);
        const dot = vx * nx + vy * ny;
        vx -= 2 * dot * nx; vy -= 2 * dot * ny;
      }
      return pts;
    }

    function render() {
      drawLayer.replaceChildren();
      if (table === "ellipse") {
        ctx.shape(drawLayer, "ellipse", { cx, cy, rx: 210, ry: 135, fill: "var(--geo-svg-green-fill)", "fill-opacity": 0.35, stroke: "#0f6e56", "stroke-width": 3.2 });
        const fDist = Math.sqrt(210 * 210 - 135 * 135);
        ctx.shape(drawLayer, "circle", { cx: cx - fDist, cy, r: 5, fill: "#d97706" });
        ctx.shape(drawLayer, "circle", { cx: cx + fDist, cy, r: 5, fill: "#d97706" });
      } else {
        ctx.shape(drawLayer, "rect", { x: cx - 210, y: cy - 125, width: 420, height: 250, rx: 125, fill: "var(--geo-svg-amber-fill)", "fill-opacity": 0.35, stroke: "#b45309", "stroke-width": 3.2 });
      }

      const pts = table === "ellipse" ? traceEllipse() : traceStadium();
      ctx.shape(drawLayer, "polyline", { points: polyStr(pts), fill: "none", stroke: table === "ellipse" ? "#0284c7" : "#dc5434", "stroke-width": 1.8, opacity: 0.85 });

      const rad = (aimDeg * Math.PI) / 180;
      moveHandle(hAim, clamp(220 + 75 * Math.cos(rad), 80, 560), clamp(cy + 75 * Math.sin(rad), 60, 340));

      ctx.status(
        table === "ellipse"
          ? "Integrable Ellipse: rays carve a clean confocal ellipse/hyperbola caustic forever!"
          : "Bunimovich Stadium: defocusing curved ends mix every ray chaotically across the table!",
        table === "ellipse" ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Billiard Table", table === "ellipse" ? "Integrable Ellipse" : "Chaotic Stadium"],
        ["Cue Angle", `${aimDeg}°`],
        ["Reflections", String(bounces)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([{ value: "ellipse", label: "Ellipse (Caustic)" }, { value: "stadium", label: "Stadium (Chaos)" }], table, (v) => { table = v; render(); }),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup([12, 24, 48].map((b) => ({ value: b, label: `${b} Bounces` })), bounces, (v) => { bounces = Number(v); render(); }),
    ]);

    render();
  }

  // 8.8 Reuleaux Constant-Width Rollers (7-12 Extra)
  function mountReuleauxConstantWidth(ctx) {
    const svg = ctx.svg("Reuleaux triangle rolling smoothly between flat parallel plates", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});

    const yBot = 282;
    const w = 136; // width = R of arcs
    const yTop = yBot - w;
    let rollX = 210;

    const hRoll = ctx.handle(handlesLayer, rollX, cyMid(), {
      color: "#0f6e56",
      r: 13,
      label: "⇄",
      pulse: true,
      onDrag: (px) => { rollX = clamp(px, 140, 500); render(); },
    });
    function cyMid() { return (yBot + yTop) / 2; }

    function reuleauxPts(cx, cy, width, rot) {
      // Three vertices at radius rV = width / sqrt(3)
      const rV = width / Math.sqrt(3);
      const verts = [0, 1, 2].map((i) => {
        const a = rot + (i * 2 * Math.PI) / 3;
        return [cx + rV * Math.cos(a), cy + rV * Math.sin(a)];
      });
      // Build arc perimeter across opposite vertex
      const pts = [];
      for (let i = 0; i < 3; i++) {
        const center = verts[i];
        const v1 = verts[(i + 1) % 3], v2 = verts[(i + 2) % 3];
        let a1 = Math.atan2(v1[1] - center[1], v1[0] - center[0]);
        let a2 = Math.atan2(v2[1] - center[1], v2[0] - center[0]);
        while (a2 - a1 <= 0) a2 += 2 * Math.PI;
        if (a2 - a1 > Math.PI) a2 -= 2 * Math.PI;
        for (let k = 0; k < 14; k++) {
          const a = a1 + (a2 - a1) * (k / 14);
          pts.push([center[0] + width * Math.cos(a), center[1] + width * Math.sin(a)]);
        }
      }
      return pts;
    }

    function render() {
      drawLayer.replaceChildren();
      const rot = (rollX - 210) / (w / 2);
      // Compute raw Reuleaux polygon, then shift vertically so minY sits right on yTop and maxY sits right on yBot!
      const raw = reuleauxPts(rollX, cyMid(), w, rot);
      const minY = Math.min(...raw.map((p) => p[1]));
      const maxY = Math.max(...raw.map((p) => p[1]));
      const shiftY = yBot - maxY;
      const pts = raw.map(([x, y]) => [x, y + shiftY]);

      // Top & bottom parallel plank bars
      ctx.shape(drawLayer, "rect", { x: 75, y: yTop - 16, width: 490, height: 16, rx: 4, fill: "var(--geo-svg-amber-fill)", stroke: "#b45309", "stroke-width": 2.4 });
      ctx.shape(drawLayer, "rect", { x: 75, y: yBot, width: 490, height: 16, rx: 4, fill: "var(--geo-svg-amber-fill)", stroke: "#b45309", "stroke-width": 2.4 });

      ctx.shape(drawLayer, "polygon", { points: polyStr(pts), fill: "var(--geo-svg-green-fill)", stroke: "#0f6e56", "stroke-width": 3 });
      const actualH = maxY - minY;
      moveHandle(hRoll, rollX, cyMid() + shiftY * 0.5);

      ctx.status("Roll anywhere — the top wooden plank glides perfectly flat without bumping up or down!", "good");
      addReadout(ctx, [
        ["Constant Width w", `${w} px`],
        ["Plank Gap Measured", `${actualH.toFixed(1)} px`],
        ["Perimeter (Barbier)", `π·w ≈ ${(Math.PI * w).toFixed(0)} px`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Roll Left", () => { rollX = 160; ctx.sfx.pop(); render(); }, { className: "geo-btn-sky" }),
      ctx.btn("Roll Right", () => { rollX = 480; ctx.sfx.pop(); render(); }, { className: "geo-btn-mint" }),
    ]);

    render();
  }

  // 8.9 Penny Packing & 2D Kissing Number (3-6 Extra)
  function mountPackingKissingNumbers(ctx) {
    const svg = ctx.svg("Pack outer coins around a center coin to discover kissing number 6 in 2D", "0 0 640 400");
    ctx.stage.append(svg);

    const drawLayer = ctx.shape(svg, "g", {});
    const handlesLayer = ctx.shape(svg, "g", {});
    const cx = 320, cy = 200, rCoin = 44;

    let count = 6;
    let ringOffsetDeg = 0;

    const hTurn = ctx.handle(handlesLayer, cx + 2 * rCoin, cy, {
      color: "#d97706",
      r: 12,
      label: "↻",
      pulse: true,
      onDrag: (px, py) => { ringOffsetDeg = Math.round((Math.atan2(py - cy, px - cx) * 180) / Math.PI); render(); },
    });

    function render() {
      drawLayer.replaceChildren();
      // Central coin
      ctx.shape(drawLayer, "circle", { cx, cy, r: rCoin, fill: "var(--geo-svg-amber-fill)", stroke: "var(--geo-svg-amber)", "stroke-width": 3 });
      ctx.shape(drawLayer, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "var(--geo-amber-ink)" }, "Center");

      const orbit = count <= 6 ? 2 * rCoin : rCoin / Math.sin(Math.PI / count);
      const base = (ringOffsetDeg * Math.PI) / 180;
      const touching = count <= 6;
      const handleR = Math.min(172, orbit + rCoin + 20);

      ctx.shape(drawLayer, "circle", {
        cx,
        cy,
        r: handleR,
        fill: "none",
        stroke: "var(--geo-svg-amber)",
        "stroke-width": 1.6,
        "stroke-dasharray": "5 5",
        opacity: 0.45,
      });

      for (let i = 0; i < count; i++) {
        const a = base + (i * 2 * Math.PI) / count;
        const px = cx + orbit * Math.cos(a), py = cy + orbit * Math.sin(a);
        ctx.shape(drawLayer, "circle", {
          cx: px,
          cy: py,
          r: rCoin,
          fill: touching ? "var(--geo-svg-green-fill)" : "var(--geo-svg-collinear-fill)",
          stroke: touching ? "#0f6e56" : "#dc5434",
          "stroke-width": 2.6,
        });
        ctx.shape(drawLayer, "text", { x: px, y: py + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, String(i + 1));
      }

      moveHandle(hTurn, cx + handleR * Math.cos(base), cy + handleR * Math.sin(base));

      ctx.status(
        count === 6
          ? "🌟 Exact fit! 6 coins kiss the center coin with zero wiggle room (2D Kissing Number = 6)!"
          : count < 6
            ? `${count} outer coins kiss the center with extra space left over!`
            : `⚠️ ${count} coins won't fit snugly — they get pushed off the center coin!`,
        count === 6 ? "good" : count > 6 ? "warn" : "",
      );
      addReadout(ctx, [
        ["Outer Coins", String(count)],
        ["Touching Center?", touching ? "Yes! All kiss center" : "No — pushed outward!"],
        ["Hex Packing Density", "π / √12 ≈ 90.69%"],
      ]);
    }

    ctrlRow(ctx, [
      ctx.chipGroup([4, 5, 6, 7, 8].map((k) => ({ value: k, label: `${k} Coins` })), count, (v) => { count = Number(v); render(); }),
    ]);

    render();
  }

  S.registerUnit("geometry", "u8-extra-frontiers", [
    {
      id: "origami-kawasaki-miura",
      tier: "ms",
      isExtra: true,
      icon: "🦢",
      title: "Origami Kawasaki & Miura-ori",
      prompt: "Drag crease angles around a folded origami vertex — when does it fold flat?",
      speech: {
        en: "Drag the origami fold lines around the center vertex to discover Kawasaki's flat-foldability rule!",
        fr: "Déplace les plis d'origami autour du sommet pour vérifier le théorème de Kawasaki !",
        zh: "拖动折纸中心周围的折痕角度，验证川崎平折定理何时成立！",
        yue: "拉動摺紙中心周圍嘅摺痕角度，驗證川崎平摺定理幾時成立！",
      },
      biggerIdea: {
        summary: "To fold a single 4-crease vertex completely flat without tearing paper, alternating sector angles must balance to zero (α₁ − α₂ + α₃ − α₄ = 0°), and mountain/valley creases must differ by 2 — the secret behind Miura-ori solar-array folding!",
        formula: "α₁ − α₂ + α₃ − α₄ = 0   &   |M − V| = 2",
        note: "Click Miura-ori Snap (82°) to see NASA's favorite space-folding angle!",
      },
      mount: (ctx) => mountOrigamiKawasakiMiura(wrapCtx(ctx)),
    },
    {
      id: "gps-trilateration-hyperboloids",
      tier: "ug",
      isExtra: true,
      icon: "🛰️",
      title: "GPS TDOA Hyperboloids",
      prompt: "Move the receiver and satellites — see how geometry dilution (GDOP) sharpens or blurs position!",
      speech: {
        en: "Spread three GPS satellites wide across the sky to sharpen your receiver lock and minimize GDOP!",
        fr: "Écarte les trois satellites dans le ciel pour affiner la localisation GPS et réduire le GDOP !",
        zh: "把三颗 GPS 卫星在天空中拉开角度，看看几何精度因子 GDOP 如何决定定位清晰度！",
        yue: "將三粒 GPS 衛星喺天空拉開角度，睇下幾何精度因子點樣影響定位！",
      },
      biggerIdea: {
        summary: "GPS measures light-travel time from satellites to intersect spheres (or hyperboloids for time differences). When satellites huddle together in one patch of sky, range rings cross at shallow angles — blowing up Geometric Dilution of Precision (GDOP)!",
        formula: "||x − s_i|| − ||x − s₀|| = c · Δt_i   ·   GDOP = √tr((HᵀH)⁻¹)",
        note: "Compare Wide Sky Spread against Clustered Satellites.",
      },
      mount: (ctx) => mountGpsTrilaterationHyperboloids(wrapCtx(ctx)),
    },
    {
      id: "penrose-quasicrystals",
      tier: "phd",
      isExtra: true,
      icon: "❄️",
      title: "Penrose Aperiodic Kites & Darts",
      prompt: "Subdivide kites and darts step by step — 5-fold symmetry emerges with zero periodic repeat!",
      speech: {
        en: "Subdivide Penrose kites and darts to build an aperiodic quasicrystal with five-fold symmetry!",
        fr: "Subdivise les cerfs-volants et fléchettes de Penrose pour bâtir un quasi-cristal apériodique d'ordre 5 !",
        zh: "不断细分彭罗斯风筝与飞镖拼块，生成具有五重对称性却永不周期重复的准晶体！",
        yue: "不斷細分彭羅斯風箏同飛鏢，生成五重對稱但永不重複嘅準晶體！",
      },
      biggerIdea: {
        summary: "Roger Penrose proved two simple shapes can tile the plane with 5-fold rotational symmetry — forbidden in periodic crystals! Every deflation step multiplies kite and dart counts by the golden matrix, driving their ratio toward irrational φ = (1+√5)/2!",
        formula: "N_kite / N_dart → φ = (1 + √5)/2 ≈ 1.61803…",
        note: "Step from Level 0 to Level 3 and watch the ratio lock onto φ.",
      },
      mount: (ctx) => mountPenroseQuasicrystals(wrapCtx(ctx)),
    },
    {
      id: "robotic-ik-workspace",
      tier: "ug",
      isExtra: true,
      icon: "🦾",
      title: "Robotic Arm IK Workspace",
      prompt: "Drag the target hand anywhere inside the donut workspace — flip Elbow-Up vs Elbow-Down!",
      speech: {
        en: "Drag the target inside the robotic arm's ring workspace and flip between elbow-up and elbow-down poses!",
        fr: "Déplace la cible dans l'anneau d'atteinte du robot et bascule entre coude haut et coude bas !",
        zh: "在机械臂环形工作空间内拖动目标点，切换肘部向上或向下的逆运动学解！",
        yue: "喺機械臂環形工作空間內拉動目標，切換手肘向上或者向下嘅解！",
      },
      biggerIdea: {
        summary: "A 2-link arm with lengths L₁ and L₂ can only reach points inside the annulus |L₁ − L₂| ≤ r ≤ L₁ + L₂. Inside that ring, two valid postures exist (Elbow-Up / Elbow-Down) — merging at kinematic singularities where det(J) = L₁L₂ sin θ₂ = 0!",
        formula: "|L₁ − L₂| ≤ r ≤ L₁ + L₂   ·   det(J) = L₁ L₂ sin θ₂",
        note: "Drag the target onto the outer dashed rim to hit a Jacobian singularity.",
      },
      mount: (ctx) => mountRoboticIkWorkspace(wrapCtx(ctx)),
    },
    {
      id: "napoleon-morley-lab",
      tier: "hs",
      isExtra: true,
      icon: "👑",
      title: "Challenge: Napoleon & Morley",
      prompt: "Drag any corner of △ABC — both Napoleon's centroids and Morley's trisectors form equilateral triangles!",
      speech: {
        en: "Reshape any triangle — trisecting all three corners magically produces an exact equilateral triangle inside!",
        fr: "Déforme n'importe quel triangle : les trissectrices forment toujours un triangle équilatéral parfait au centre !",
        zh: "任意改变三角形形状，三等分三个内角竟然总能交出一个完美的正三角形！",
        yue: "任意改變三角形形狀，三等分三個內角竟然總係交出一個完美嘅正三角形！",
      },
      biggerIdea: {
        summary: "Frank Morley's 1899 miracle theorem states that in ANY triangle, adjacent angle trisectors meet at the vertices of an exact equilateral triangle! Switch to Napoleon's theorem to see outer equilateral triangle centroids do the same.",
        formula: "Morley side = 8R sin(A/3) sin(B/3) sin(C/3)",
        note: "Pull C to make △ABC wildly skewed — the gold inner triangle stays 60°-60°-60°!",
      },
      mount: (ctx) => mountNapoleonMorleyLab(wrapCtx(ctx)),
    },
    {
      id: "steiner-chains-porism",
      tier: "ug",
      isExtra: true,
      icon: "📿",
      title: "Steiner Chain Porism",
      prompt: "Slide the inner circle — if one n-bead necklace closes, infinitely many rotate cleanly around!",
      speech: {
        en: "Spin the circle necklace inside an off-center ring — Möbius symmetry keeps every bead kissing cleanly!",
        fr: "Fais tourner le collier de cercles tangents : le porisme de Steiner garantit que la chaîne reste toujours fermée !",
        zh: "转动偏心圆环里的相切圆珠项链，无论转到哪个角度都完美闭合相切！",
        yue: "轉動偏心圓環入面嘅相切圓珠鏈，無論轉到邊個角度都完美閉合！",
      },
      biggerIdea: {
        summary: "Jakob Steiner discovered an astonishing porism: if you can fit a closed ring of n tangent circles between two non-concentric circles, then you can rotate the starting circle to ANY angle and the chain STILL closes cleanly!",
        formula: "Closed chain invariant under Möbius rotation of concentric preimage",
        note: "Slide O₂ off-center and spin ↻ to test any number of beads.",
      },
      mount: (ctx) => mountSteinerChainsPorism(wrapCtx(ctx)),
    },
    {
      id: "billiards-caustics-ergodic",
      tier: "ms",
      isExtra: true,
      icon: "🎱",
      title: "Billiards: Caustics vs Chaos",
      prompt: "Aim the cue ball inside an Ellipse (confocal order!) vs a Stadium (chaotic mixing)!",
      speech: {
        en: "Aim the billiard shot inside a smooth ellipse vs a stadium table to compare clean caustics with chaos!",
        fr: "Compare les rebonds ordonnés d'un billard elliptique avec le chaos d'un billard en stade !",
        zh: "在椭圆球台和体育场球台里击球，对比整齐的焦散包络与混沌遍历轨迹！",
        yue: "喺橢圓球檯同體育場球檯入面打波，對比整齊嘅焦散線同混沌軌跡！",
      },
      biggerIdea: {
        summary: "An elliptical billiard table is integrable: every trajectory stays tangent to a smaller confocal conic (a caustic). Flatten the sides into a Bunimovich stadium and that conservation law shatters — producing ergodic chaos!",
        formula: "Ellipse preserves confocal parameter λ; Stadium has positive Lyapunov exponent",
        note: "Drag 🎱 to aim and compare 48 bounces on both tables.",
      },
      mount: (ctx) => mountBilliardsCausticsErgodic(wrapCtx(ctx)),
    },
    {
      id: "reuleaux-constant-width",
      tier: "7-12",
      isExtra: true,
      icon: "⚙️",
      title: "Reuleaux Constant-Width Rollers",
      prompt: "Roll the curved triangle between parallel bars — the top bar never wobbles up or down!",
      speech: {
        en: "Roll the curved Reuleaux triangle between two flat planks — it rolls just as smoothly as a circle!",
        fr: "Fais rouler le triangle de Reuleaux entre deux planches : sa largeur constante empêche tout cahot !",
        zh: "把勒洛三角形放在两块平行木板间滚动，它的宽度处处相等，木板完全不会上下颠簸！",
        yue: "將勒洛三角形放喺兩塊平行木板之間轆，佢嘅闊度處處相等，木板完全唔會震！",
      },
      biggerIdea: {
        summary: "Circles aren't the only shapes of constant width! Drawing circular arcs of radius w centered at each corner of an equilateral triangle builds a Reuleaux triangle — which keeps exact width w in every orientation and satisfies Barbier's perimeter theorem P = πw!",
        formula: "Width(θ) = w (constant)   ·   Perimeter = π · w",
        note: "Drag ⇄ slowly from left to right and watch the plank height stay locked.",
      },
      mount: (ctx) => mountReuleauxConstantWidth(wrapCtx(ctx)),
    },
    {
      id: "packing-kissing-numbers",
      tier: "3-6",
      isExtra: true,
      icon: "⭕",
      title: "Penny Packing & Kissing Number",
      prompt: "Drag outer coins around the center coin — how many touch the center coin at once?",
      speech: {
        en: "Spin outer coins around the middle coin to discover why six coins kiss perfectly in a ring!",
        fr: "Fais tourner les pièces autour du centre : exactement six pièces se touchent parfaitement en couronne !",
        zh: "数一数一枚硬币周围最多能紧挨着围几枚硬币——正好六枚，像蜂巢一样！",
        yue: "數下一個銀仔周圍最多可以緊貼住圍幾多個銀仔——啱啱好六個！",
      },
      biggerIdea: {
        summary: "Place one penny flat on a table and wrap identical pennies tightly around it: six pennies kiss the center penny and each other with zero wasted space! That hexagonal lattice achieves the densest circle packing in 2D: π / √12 ≈ 90.69%.",
        formula: "τ₂ = 6   ·   Packing Density = π / √12 ≈ 90.69%",
        note: "Try 7 or 8 coins to see why extra coins get pushed away from the center.",
      },
      mount: (ctx) => mountPackingKissingNumbers(wrapCtx(ctx)),
    },
  ]);
})();
