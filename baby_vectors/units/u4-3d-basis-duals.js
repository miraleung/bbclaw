/* Unit 4 (UG): 3D Cross Product, Triple Product, Planes, Bases, QR, Duals & Frenet TNB (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyVecKit;
  const Geom = window.StemEngines?.geometry;
  const { clamp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, makeClip, drawGrid, drawArrow, placeLabel, callout } = K;

  // 4.1 (Preserved): Cross Product Area & Torque
  function mountCrossProductTorque(ctx) {
    const svg = ctx.svg("3D oblique parallelogram spanned by a and b with signed cross product z arrow", "0 0 640 400");
    ctx.stage.append(svg);

    let a = [2.2, 0.4];
    let b = [0.6, 2.0];

    const ox = 310;
    const oy = 225;
    const axX = 46, axY = 16;
    const ayX = 36, ayY = -22;
    const azY = -26;
    const detP = axX * ayY - ayX * axY;

    const proj = (x, y, z = 0) => [ox + x * axX + y * ayX, oy + x * axY + y * ayY + z * azY];
    const unproj = (px, py) => {
      const dx = px - ox;
      const dy = py - oy;
      const x = (dx * ayY - ayX * dy) / detP;
      const y = (axX * dy - dx * axY) / detP;
      return [clamp(Math.round(x * 5) / 5, -2.6, 2.6), clamp(Math.round(y * 5) / 5, -2.6, 2.6)];
    };

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ha = ctx.handle(handleLayer, ...proj(a[0], a[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "a",
      pulse: true,
      attrs: { "aria-label": "Drag wrench vector a on tilted plane" },
      onDrag: {
        onMove: (px, py) => {
          a = unproj(px, py);
          ctx.sfx.tone(260 + Math.abs(a[0] * b[1] - a[1] * b[0]) * 25, 0.04);
          render();
        },
      },
    });

    const hb = ctx.handle(handleLayer, ...proj(b[0], b[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 13,
      hitR: 26,
      label: "b",
      attrs: { "aria-label": "Drag force vector b on tilted plane" },
      onDrag: {
        onMove: (px, py) => {
          b = unproj(px, py);
          ctx.sfx.tone(260 + Math.abs(a[0] * b[1] - a[1] * b[0]) * 25, 0.04);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      for (let i = -3; i <= 3; i++) {
        const [x1, y1] = proj(i, -3), [x2, y2] = proj(i, 3);
        ctx.shape(drawLayer, "line", { x1, y1, x2, y2, stroke: "var(--vec-svg-grid)", "stroke-width": i === 0 ? 1.8 : 1 });
        const [u1, v1] = proj(-3, i), [u2, v2] = proj(3, i);
        ctx.shape(drawLayer, "line", { x1: u1, y1: v1, x2: u2, y2: v2, stroke: "var(--vec-svg-grid)", "stroke-width": i === 0 ? 1.8 : 1 });
      }

      ctx.shape(drawLayer, "line", { x1: ox, y1: 36, x2: ox, y2: 368, stroke: "var(--vec-svg-axis)", "stroke-width": 1.6, "stroke-dasharray": "5 5" });
      placeLabel(ctx, drawLayer, ox + 16, 46, "+z (CCW)", "var(--vec-svg-muted)", "start", 11.5);
      placeLabel(ctx, drawLayer, ox + 16, 366, "−z (CW)", "var(--vec-svg-muted)", "start", 11.5);

      const crossZ = a[0] * b[1] - a[1] * b[0];
      const pos = crossZ >= 0;
      const zeroArea = Math.abs(crossZ) < 0.12;
      const areaColor = zeroArea ? "var(--vec-svg-violet)" : pos ? "var(--vec-svg-green)" : "var(--vec-svg-coral)";
      const areaFill = zeroArea ? "var(--vec-svg-violet-fill)" : pos ? "var(--vec-svg-green-fill)" : "var(--vec-svg-coral-fill)";

      const p0 = proj(0, 0), pa = proj(a[0], a[1]), pb = proj(b[0], b[1]), pab = proj(a[0] + b[0], a[1] + b[1]);
      ctx.shape(drawLayer, "polygon", { points: [p0, pa, pab, pb].map((p) => p.map((n) => n.toFixed(1)).join(",")).join(" "), fill: areaFill, stroke: areaColor, "stroke-width": 2 });

      const zClamped = clamp(crossZ, -6.4, 5.4);
      const zTip = proj(0, 0, zClamped);
      drawArrow(ctx, drawLayer, ox, oy, zTip[0], clamp(zTip[1], 44, 366), areaColor, { width: 6.5 });
      if (!zeroArea) placeLabel(ctx, drawLayer, ox - 16, clamp(zTip[1], 56, 356), `a×b = ${fmt(crossZ, 1)}k̂`, areaColor, "end", 12.5);

      drawArrow(ctx, drawLayer, ox, oy, pa[0], pa[1], "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, ox, oy, pb[0], pb[1], "var(--vec-svg-amber-stroke)", { width: 5 });

      moveHandle(ha, pa[0], pa[1]);
      moveHandle(hb, pb[0], pb[1]);

      if (zeroArea) ctx.status("Parallel vectors: area = 0, zero torque!", "warn");
      else if (pos) ctx.status(`CCW curl → +z up! Signed area = +${fmt(crossZ, 2)}`, "good");
      else ctx.status(`CW curl → −z down! Signed area = ${fmt(crossZ, 2)}`, "danger");

      addReadout(ctx, [
        ["a × b (z)", fmt(crossZ, 2), areaColor],
        ["Area |a×b|", fmt(Math.abs(crossZ), 2)],
        ["Spin", zeroArea ? "Zero (Collinear)" : pos ? "CCW (+z Up)" : "CW (−z Down)", areaColor],
      ]);
    }

    const presets = ctx.chipGroup([["ccw", "CCW +Area"], ["cw", "CW −Area"], ["zero", "Parallel 0"], ["perp", "90° Max"]], "ccw", (val) => {
      if (val === "ccw") { a = [2.2, 0.4]; b = [0.6, 2.0]; }
      else if (val === "cw") { a = [0.6, 2.0]; b = [2.2, 0.4]; }
      else if (val === "zero") { a = [2.0, 1.0]; b = [1.0, 0.5]; }
      else { a = [2.2, 0]; b = [0, 2.2]; }
      render();
    });
    ctx.controls.append(presets);
    ctrlRow(ctx, [ctx.btn("⇄ Swap a ↔ b (Flip Sign)", () => { [a, b] = [b, a]; ctx.sfx.whoosh(); render(); }, { className: "vec-btn-violet" })]);
    render();
  }

  // 4.2: Scalar Triple Product Volume |a · (b × c)|
  function mountScalarTripleProduct(ctx) {
    const svg = ctx.svg("3D parallelepiped volume from scalar triple product a dot b cross c", "0 0 640 400");
    ctx.stage.append(svg);

    let a = [2.2, 0.2, 0];
    let b = [0.5, 2.0, 0];
    let c = [0.7, 0.5, 2.2];

    const ox = 270;
    const oy = 255;
    const proj = (x, y, z) => [ox + x * 46 + y * 34, oy + x * 14 - y * 20 - z * 42];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const ha = ctx.handle(handleLayer, ...proj(...a), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "a",
      attrs: { "aria-label": "Drag base vector a" },
      onDrag: {
        onMove: (px, py) => {
          const dx = px - ox, dy = py - oy;
          const det = 46 * -20 - 34 * 14;
          const nx = clamp((dx * -20 - 34 * dy) / det, -2.5, 3.0);
          const ny = clamp((46 * dy - dx * 14) / det, -2.2, 2.5);
          a = [Math.round(nx * 5) / 5, Math.round(ny * 5) / 5, 0];
          render();
        },
      },
    });

    const hc = ctx.handle(handleLayer, ...proj(...c), {
      color: "var(--vec-svg-green)",
      r: 13,
      hitR: 26,
      label: "c",
      pulse: true,
      attrs: { "aria-label": "Drag 3D height vector c" },
      onDrag: {
        onMove: (px, py) => {
          const cxBase = clamp((px - ox - 34 * 0.5) / 46, -2.2, 2.8);
          const zVal = clamp((oy + cxBase * 14 - 20 * 0.5 - py) / 42, -2.0, 3.2);
          c = [Math.round(cxBase * 5) / 5, 0.5, Math.round(zVal * 5) / 5];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const crossAB = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
      const triple = c[0] * crossAB[0] + c[1] * crossAB[1] + c[2] * crossAB[2];
      const vol = Math.abs(triple);
      const flat = vol < 0.18;

      const p000 = proj(0, 0, 0);
      const p100 = proj(a[0], a[1], a[2]);
      const p010 = proj(b[0], b[1], b[2]);
      const p110 = proj(a[0] + b[0], a[1] + b[1], a[2] + b[2]);
      const p001 = proj(c[0], c[1], c[2]);
      const p101 = proj(a[0] + c[0], a[1] + c[1], a[2] + c[2]);
      const p011 = proj(b[0] + c[0], b[1] + c[1], b[2] + c[2]);
      const p111 = proj(a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]);

      const faceCol = flat ? "var(--vec-svg-coral-fill)" : "var(--vec-svg-green-fill)";
      const edgeCol = flat ? "var(--vec-svg-coral)" : "var(--vec-svg-green)";
      const poly = (pts, op = 0.45) => ctx.shape(drawLayer, "polygon", { points: pts.map((p) => `${fmt(p[0], 1)},${fmt(p[1], 1)}`).join(" "), fill: faceCol, "fill-opacity": op, stroke: edgeCol, "stroke-width": 1.6 });

      poly([p000, p100, p110, p010], 0.5);
      poly([p000, p100, p101, p001], 0.35);
      poly([p100, p110, p111, p101], 0.35);
      poly([p001, p101, p111, p011], 0.65);

      drawArrow(ctx, drawLayer, ...p000, ...proj(0, 0, clamp(crossAB[2] * 0.6, -2.5, 2.5)), "var(--vec-svg-violet)", { width: 3.5, dash: "5 4" });
      drawArrow(ctx, drawLayer, ...p000, ...p100, "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, ...p000, ...p010, "var(--vec-svg-amber-stroke)", { width: 5 });
      drawArrow(ctx, drawLayer, ...p000, ...p001, "var(--vec-svg-green)", { width: 5.5 });

      moveHandle(ha, ...p100);
      moveHandle(hc, ...p001);

      ctx.status(flat ? "Coplanar! z = 0 flattens parallelepiped volume to 0!" : `Signed det = ${fmt(triple, 2)} · Volume = ${fmt(vol, 2)}`, flat ? "warn" : "good");
      addReadout(ctx, [
        ["Volume |(a×b)·c|", fmt(vol, 2), edgeCol],
        ["Base Area ‖a×b‖", fmt(Math.hypot(...crossAB), 2)],
        ["Height c_z", fmt(c[2], 2)],
      ]);
    }

    const presets = ctx.chipGroup([["cube", "Cube"], ["shear", "Slanted"], ["flat", "Coplanar (0)"]], "shear", (v) => {
      if (v === "cube") { a = [2, 0, 0]; b = [0, 2, 0]; c = [0, 0, 2]; }
      else if (v === "shear") { a = [2.2, 0.2, 0]; b = [0.5, 2.0, 0]; c = [0.7, 0.5, 2.2]; }
      else { a = [2.2, 0.2, 0]; b = [0.5, 2.0, 0]; c = [1.2, 0.8, 0]; }
      ctx.sfx.pop();
      render();
    });
    ctx.controls.append(presets);
    render();
  }

  // 4.3: Planes & Normal Equations n · (x - p0) = 0
  function mountPlanesNormalEquations(ctx) {
    const svg = ctx.svg("3D plane defined by normal vector n and distance from test point P", "0 0 640 400");
    ctx.stage.append(svg);

    let nx = 0.25;
    let nz = 0.95;
    let P = [2.1, 1.7]; // (x, z) in cross-section view of 3D plane, well clear of n̂ handle

    const ox = 320;
    const oy = 215;
    const sc = 48;
    const toPx = (x) => ox + x * sc;
    const toPy = (z) => oy - z * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hN = ctx.handle(handleLayer, toPx(nx * 2), toPy(nz * 2), {
      color: "var(--vec-svg-violet)",
      r: 12,
      hitR: 25,
      label: "n̂",
      attrs: { "aria-label": "Tilt plane normal vector n" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / sc;
          const dz = (oy - py) / sc;
          const len = Math.max(0.2, Math.hypot(dx, dz));
          nx = dx / len;
          nz = dz / len;
          render();
        },
      },
    });

    const hP = ctx.handle(handleLayer, toPx(P[0]), toPy(P[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag test point P relative to plane" },
      onDrag: {
        onMove: (px, py) => {
          P = [clamp((px - ox) / sc, -4.5, 4.5), clamp((oy - py) / sc, -3.2, 3.2)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 3 });

      const tx = nz, tz = -nx; // tangent along plane
      // Draw tilted plane slab in oblique slice
      ctx.shape(drawLayer, "polygon", {
        points: `${toPx(-tx * 4.5 - 0.3)},${toPy(-tz * 4.5 - 0.2)} ${toPx(tx * 4.5 - 0.3)},${toPy(tz * 4.5 - 0.2)} ${toPx(tx * 4.5 + 0.3)},${toPy(tz * 4.5 + 0.2)} ${toPx(-tx * 4.5 + 0.3)},${toPy(-tz * 4.5 + 0.2)}`,
        fill: "var(--vec-svg-green-fill)",
        stroke: "var(--vec-svg-green)",
        "stroke-width": 2,
      });

      const signedD = P[0] * nx + P[1] * nz;
      const foot = [P[0] - signedD * nx, P[1] - signedD * nz];
      const onPlane = Math.abs(signedD) < 0.12;
      const dCol = onPlane ? "var(--vec-svg-green)" : signedD > 0 ? "var(--vec-svg-blue)" : "var(--vec-svg-coral)";

      ctx.shape(drawLayer, "line", { x1: toPx(P[0]), y1: toPy(P[1]), x2: toPx(foot[0]), y2: toPy(foot[1]), stroke: dCol, "stroke-width": 2.6, "stroke-dasharray": "5 4" });
      ctx.shape(drawLayer, "circle", { cx: toPx(foot[0]), cy: toPy(foot[1]), r: 4.5, fill: dCol });
      drawArrow(ctx, drawLayer, ox, oy, toPx(nx * 2), toPy(nz * 2), "var(--vec-svg-violet)", { width: 5 });

      moveHandle(hN, toPx(nx * 2), toPy(nz * 2));
      moveHandle(hP, toPx(P[0]), toPy(P[1]), dCol);

      ctx.status(onPlane ? "n̂ · P = 0! Point P sits right inside the plane!" : `Signed distance n̂ · P = ${fmt(signedD, 2)}`, onPlane ? "good" : "");
      addReadout(ctx, [
        ["Normal n̂", `(${fmt(nx, 2)}, ${fmt(nz, 2)})`, "var(--vec-svg-violet)"],
        ["Point P", `(${fmt(P[0], 2)}, ${fmt(P[1], 2)})`],
        ["Plane Dist n̂·P", fmt(signedD, 2), dCol],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Snap P onto Plane", () => {
        const d = P[0] * nx + P[1] * nz;
        P = [P[0] - d * nx, P[1] - d * nz];
        ctx.sfx.win();
        render();
      }, { primary: true, className: "vec-btn-mint" }),
      ctx.btn("Tilt 45° Plane", () => { nx = Math.SQRT1_2; nz = Math.SQRT1_2; ctx.sfx.pop(); render(); }, { className: "vec-btn-sky" }),
    ]);

    render();
  }

  // 4.4: Change of Basis P⁻¹v
  function mountChangeOfBasis(ctx) {
    const svg = ctx.svg("Change of basis comparing standard grid coordinates with tilted B-coordinates", "0 0 640 400");
    ctx.stage.append(svg);

    let b1 = [2.0, 0.5];
    let b2 = [0.5, 2.0];
    let v = [3.0, 2.5];

    const ox = 320;
    const oy = 215;
    const sc = 42;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const clipAttr = makeClip(ctx, svg, "vec-u4-cob-clip");
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hb1 = ctx.handle(handleLayer, toPx(b1[0]), toPy(b1[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 11,
      hitR: 24,
      label: "b₁",
      attrs: { "aria-label": "Drag basis vector b1" },
      onDrag: {
        onMove: (px, py) => {
          b1 = [clamp(Math.round(((px - ox) / sc) * 4) / 4, -3.5, 3.5), clamp(Math.round(((oy - py) / sc) * 4) / 4, -2.5, 2.5)];
          render();
        },
      },
    });
    const hb2 = ctx.handle(handleLayer, toPx(b2[0]), toPy(b2[1]), {
      color: "var(--vec-svg-violet)",
      r: 11,
      hitR: 24,
      label: "b₂",
      attrs: { "aria-label": "Drag basis vector b2" },
      onDrag: {
        onMove: (px, py) => {
          b2 = [clamp(Math.round(((px - ox) / sc) * 4) / 4, -3.5, 3.5), clamp(Math.round(((oy - py) / sc) * 4) / 4, -2.5, 2.5)];
          render();
        },
      },
    });
    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag vector v" },
      onDrag: {
        onMove: (px, py) => {
          v = [clamp(Math.round(((px - ox) / sc) * 4) / 4, -4.5, 4.5), clamp(Math.round(((oy - py) / sc) * 4) / 4, -3.0, 3.0)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 3 });

      const det = b1[0] * b2[1] - b1[1] * b2[0];
      const singular = Math.abs(det) < 0.15;

      const skewG = ctx.shape(drawLayer, "g", { "clip-path": clipAttr });
      if (!singular) {
        for (let i = -4; i <= 4; i++) {
          ctx.shape(skewG, "line", { x1: toPx(i * b2[0] - 4 * b1[0]), y1: toPy(i * b2[1] - 4 * b1[1]), x2: toPx(i * b2[0] + 4 * b1[0]), y2: toPy(i * b2[1] + 4 * b1[1]), stroke: "var(--vec-svg-amber-stroke)", "stroke-width": 1, opacity: 0.28 });
          ctx.shape(skewG, "line", { x1: toPx(i * b1[0] - 4 * b2[0]), y1: toPy(i * b1[1] - 4 * b2[1]), x2: toPx(i * b1[0] + 4 * b2[0]), y2: toPy(i * b1[1] + 4 * b2[1]), stroke: "var(--vec-svg-violet)", "stroke-width": 1, opacity: 0.28 });
        }
      }

      drawArrow(ctx, drawLayer, ox, oy, toPx(b1[0]), toPy(b1[1]), "var(--vec-svg-amber-stroke)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(b2[0]), toPy(b2[1]), "var(--vec-svg-violet)", { width: 4.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--vec-svg-blue)", { width: 6 });

      moveHandle(hb1, toPx(b1[0]), toPy(b1[1]));
      moveHandle(hb2, toPx(b2[0]), toPy(b2[1]));
      moveHandle(hv, toPx(v[0]), toPy(v[1]));

      if (singular) {
        ctx.status("Dependent basis (det ≈ 0) — separate b₁ and b₂!", "warn");
        addReadout(ctx, [["Standard v", `(${fmt(v[0], 2)}, ${fmt(v[1], 2)})`], ["B-Coords [v]_B", "Undefined (det=0)", "var(--vec-svg-coral)"]]);
        return;
      }

      const c1 = (v[0] * b2[1] - v[1] * b2[0]) / det;
      const c2 = (b1[0] * v[1] - b1[1] * v[0]) / det;
      ctx.status(`Same arrow! Standard (${fmt(v[0], 1)}, ${fmt(v[1], 1)}) = [${fmt(c1, 2)}, ${fmt(c2, 2)}]_B`, "good");
      addReadout(ctx, [
        ["Standard [v]_E", `(${fmt(v[0], 2)}, ${fmt(v[1], 2)})`, "var(--vec-svg-blue)"],
        ["B-Coords P⁻¹v", `(${fmt(c1, 2)}, ${fmt(c2, 2)})`, "var(--vec-svg-green)"],
        ["det(P)", fmt(det, 2)],
      ]);
    }

    const bChips = ctx.chipGroup([["std", "Standard I"], ["rot", "45° Rotated"], ["skew", "Skewed"]], "skew", (val) => {
      if (val === "std") { b1 = [1.5, 0]; b2 = [0, 1.5]; }
      else if (val === "rot") { b1 = [1.5, 1.5]; b2 = [-1.5, 1.5]; }
      else { b1 = [2.0, 0.5]; b2 = [0.5, 2.0]; }
      ctx.sfx.pop();
      render();
    });
    ctx.controls.append(bChips);
    render();
  }

  // 4.5: Orthonormal Frames & QR Factorization A = Q R
  function mountOrthonormalQR(ctx) {
    const svg = ctx.svg("QR decomposition factoring matrix columns a1, a2 into orthonormal Q and triangular R", "0 0 640 400");
    ctx.stage.append(svg);

    let a1 = [2.0, 1.0];
    let a2 = [0.5, 2.2];

    const ox = 235;
    const oy = 230;
    const sc = 44;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, toPx(a1[0]), toPy(a1[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "a₁",
      attrs: { "aria-label": "Drag column a1" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp((px - ox) / sc, -3.2, 3.2);
          const ny = clamp((oy - py) / sc, -2.5, 3.0);
          if (Math.hypot(nx, ny) < 0.5) return;
          a1 = [Math.round(nx * 10) / 10, Math.round(ny * 10) / 10];
          render();
        },
      },
    });
    const h2 = ctx.handle(handleLayer, toPx(a2[0]), toPy(a2[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 12,
      hitR: 25,
      label: "a₂",
      pulse: true,
      attrs: { "aria-label": "Drag column a2" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp((px - ox) / sc, -3.2, 3.2);
          const ny = clamp((oy - py) / sc, -2.5, 3.0);
          if (Math.hypot(nx, ny) < 0.5) return;
          a2 = [Math.round(nx * 10) / 10, Math.round(ny * 10) / 10];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -3, yMax: 3 });

      const r11 = Math.max(0.2, Math.hypot(a1[0], a1[1]));
      const q1 = [a1[0] / r11, a1[1] / r11];
      const r12 = q1[0] * a2[0] + q1[1] * a2[1];
      const w2 = [a2[0] - r12 * q1[0], a2[1] - r12 * q1[1]];
      const r22 = Math.hypot(w2[0], w2[1]);
      const q2 = r22 > 0.08 ? [w2[0] / r22, w2[1] / r22] : [-q1[1], q1[0]];

      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: sc, fill: "none", stroke: "var(--vec-svg-green)", "stroke-width": 1.6, "stroke-dasharray": "4 4" });

      drawArrow(ctx, drawLayer, ox, oy, toPx(a1[0]), toPy(a1[1]), "var(--vec-svg-blue)", { width: 4.5, opacity: 0.7 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(a2[0]), toPy(a2[1]), "var(--vec-svg-amber-stroke)", { width: 4.5, opacity: 0.7 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(q1[0]), toPy(q1[1]), "var(--vec-svg-green)", { width: 5.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(q2[0]), toPy(q2[1]), "var(--vec-svg-violet)", { width: 5.5 });

      // Right-hand R matrix box
      ctx.shape(drawLayer, "rect", { x: 432, y: 68, width: 184, height: 158, rx: 14, class: "vec-svg-panel", "stroke-width": 1.6 });
      placeLabel(ctx, drawLayer, 524, 96, "Upper-Triangular R", "var(--vec-svg-ink)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 484, 140, `r₁₁ = ${fmt(r11, 2)}`, "var(--vec-svg-blue)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 566, 140, `r₁₂ = ${fmt(r12, 2)}`, "var(--vec-svg-amber)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 484, 186, "0.00", "var(--vec-svg-muted)", "middle", 12.5);
      placeLabel(ctx, drawLayer, 566, 186, `r₂₂ = ${fmt(r22, 2)}`, "var(--vec-svg-green)", "middle", 12.5);

      moveHandle(h1, toPx(a1[0]), toPy(a1[1]));
      moveHandle(h2, toPx(a2[0]), toPy(a2[1]));

      ctx.status(`A = Q R · det(R) = r₁₁r₂₂ = ${fmt(r11 * r22, 2)}`);
      addReadout(ctx, [
        ["q₁ · q₂", fmt(q1[0] * q2[0] + q1[1] * q2[1], 3), "var(--vec-svg-green)"],
        ["r₁₁, r₁₂", `${fmt(r11, 2)}, ${fmt(r12, 2)}`],
        ["R₂₂ entry", fmt(r22, 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("Orthogonal Matrix", () => { a1 = [1.8, 1.0]; a2 = [-1.0, 1.8]; ctx.sfx.chime(); render(); }, { className: "vec-btn-mint" }),
      ctx.btn("Shear Matrix", () => { a1 = [2.0, 0]; a2 = [1.5, 2.0]; ctx.sfx.pop(); render(); }, { className: "vec-btn-sky" }),
    ]);

    render();
  }

  // 4.6 (Preserved): Cauchy-Schwarz & Triangle Bound
  function mountCauchySchwarzTriangle(ctx) {
    const svg = ctx.svg("Cauchy-Schwarz and triangle inequality live gauges", "0 0 640 400");
    ctx.stage.append(svg);

    let u = [2.2, 1.0];
    let v = [1.0, 2.0];
    let hitEqBefore = false;

    const ox = 235;
    const oy = 215;
    const sc = 36;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hu = ctx.handle(handleLayer, toPx(u[0]), toPy(u[1]), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "u",
      attrs: { "aria-label": "Drag vector u tip" },
      onDrag: {
        onMove: (px, py) => {
          u = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -4.5, 4.5), clamp(Math.round(((oy - py) / sc) * 10) / 10, -3.5, 3.5)];
          ctx.sfx.tone(240 + Math.hypot(u[0], u[1]) * 30, 0.04);
          render();
        },
      },
    });

    const hv = ctx.handle(handleLayer, toPx(u[0] + v[0]), toPy(u[1] + v[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 12,
      hitR: 25,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag vector v tip from u" },
      onDrag: {
        onMove: (px, py) => {
          const sx = clamp((px - ox) / sc, -5.0, 5.0);
          const sy = clamp((oy - py) / sc, -4.0, 4.0);
          v = [clamp(Math.round((sx - u[0]) * 10) / 10, -4.5, 4.5), clamp(Math.round((sy - u[1]) * 10) / 10, -3.5, 3.5)];
          ctx.sfx.tone(280 + Math.hypot(v[0], v[1]) * 30, 0.04);
          render();
        },
      },
    });

    function drawGauge(x, y, w, title, lhs, rhs, color) {
      ctx.shape(drawLayer, "rect", { x, y, width: w, height: 128, rx: 14, class: "vec-svg-panel", "stroke-width": 1.5 });
      placeLabel(ctx, drawLayer, x + 10, y + 24, title, "var(--vec-svg-ink)", "start", 11.5);
      const maxVal = Math.max(rhs, lhs, 1e-6);
      const barW = w - 24;
      const lhsW = clamp((lhs / maxVal) * barW, 0, barW);

      ctx.shape(drawLayer, "rect", { x: x + 12, y: y + 40, width: barW, height: 20, rx: 6, fill: "var(--vec-svg-grid)" });
      ctx.shape(drawLayer, "text", { x: x + 16, y: y + 54, "font-size": 11, "font-weight": 800, fill: "var(--vec-svg-ink)" }, `Bound = ${fmt(rhs, 2)}`);
      ctx.shape(drawLayer, "rect", { x: x + 12, y: y + 72, width: Math.max(6, lhsW), height: 20, rx: 6, fill: color });
      placeLabel(ctx, drawLayer, x + 12, y + 112, `Actual = ${fmt(lhs, 2)}`, color, "start", 12);
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -4, yMax: 4 });

      const nu = Math.hypot(u[0], u[1]);
      const nv = Math.hypot(v[0], v[1]);
      const sx = u[0] + v[0], sy = u[1] + v[1];
      const nSum = Math.hypot(sx, sy);
      const absDot = Math.abs(u[0] * v[0] + u[1] * v[1]);
      const prodNorm = nu * nv;
      const sumNorm = nu + nv;

      const sinApprox = prodNorm > 1e-6 ? Math.abs(u[0] * v[1] - u[1] * v[0]) / prodNorm : 0;
      const isCollinear = prodNorm > 0.08 && sinApprox < 0.05;
      const sameDir = isCollinear && u[0] * v[0] + u[1] * v[1] >= 0;

      ctx.shape(drawLayer, "polygon", { points: `${ox},${oy} ${toPx(u[0])},${toPy(u[1])} ${toPx(sx)},${toPy(sy)}`, fill: isCollinear ? "var(--vec-svg-green-fill)" : "var(--vec-svg-violet-fill)", stroke: "none" });
      drawArrow(ctx, drawLayer, ox, oy, toPx(sx), toPy(sy), "var(--vec-svg-green)", { width: 5, dash: "6 4" });
      drawArrow(ctx, drawLayer, ox, oy, toPx(u[0]), toPy(u[1]), "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, toPx(u[0]), toPy(u[1]), toPx(sx), toPy(sy), "var(--vec-svg-amber-stroke)", { width: 5 });

      moveHandle(hu, toPx(u[0]), toPy(u[1]));
      moveHandle(hv, toPx(sx), toPy(sy));

      drawGauge(428, 46, 188, "Cauchy: |u·v| ≤ ‖u‖‖v‖", absDot, prodNorm, isCollinear ? "var(--vec-svg-green)" : "var(--vec-svg-blue)");
      drawGauge(428, 198, 188, "Triangle: ‖u+v‖ ≤ ‖u‖+‖v‖", nSum, sumNorm, sameDir ? "var(--vec-svg-green)" : "var(--vec-svg-amber)");

      if (sameDir && !hitEqBefore) ctx.sfx.win();
      hitEqBefore = sameDir;

      if (sameDir) ctx.status("Collinear same way! Both equalities hit 100%!", "good");
      else if (isCollinear) ctx.status("Collinear opposite! |u·v| = ‖u‖‖v‖ hits equality!", "good");
      else ctx.status(`|u·v|=${fmt(absDot, 2)} ≤ ${fmt(prodNorm, 2)} · ‖u+v‖=${fmt(nSum, 2)} ≤ ${fmt(sumNorm, 2)}`);

      const cosAng = prodNorm > 1e-6 ? clamp((u[0] * v[0] + u[1] * v[1]) / prodNorm, -1, 1) : 1;
      const ang = Math.round((Math.acos(cosAng) * 180) / Math.PI);

      addReadout(ctx, [
        ["|u·v| ≤ ‖u‖‖v‖", `${fmt(absDot, 2)} ≤ ${fmt(prodNorm, 2)}`, isCollinear ? "var(--vec-svg-green)" : null],
        ["‖u+v‖ ≤ ‖u‖+‖v‖", `${fmt(nSum, 2)} ≤ ${fmt(sumNorm, 2)}`, sameDir ? "var(--vec-svg-green)" : null],
        ["Angle θ", prodNorm < 1e-6 ? "0°" : `${ang}°`],
      ]);
    }

    const presets = ctx.chipGroup([["same", "Collinear (=)"], ["perp", "90° Perp"], ["opp", "Opposite (−)"], ["skew", "Skew"]], "skew", (val) => {
      if (val === "same") { u = [2, 1]; v = [2, 1]; }
      else if (val === "perp") { u = [2.5, 0]; v = [0, 2.5]; }
      else if (val === "opp") { u = [2.4, 1.2]; v = [-1.2, -0.6]; }
      else { u = [2.2, 1.0]; v = [1.0, 2.0]; }
      hitEqBefore = false;
      render();
    });
    ctx.controls.append(presets);
    render();
  }

  // 4.7 (Preserved): Dual Covector Stripes
  function mountCovectorLevelLines(ctx) {
    const svg = ctx.svg("Dual covector parallel level stripes pierced by vector v", "0 0 640 400");
    ctx.stage.append(svg);

    let alpha = [1.0, 0.5];
    let v = [2.5, 1.5];

    const ox = 320;
    const oy = 200;
    const sc = 42;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const clipAttr = makeClip(ctx, svg, "vec-u4-cov-clip", 46, 20, 548, 360, 14);
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const stripeLayer = ctx.shape(drawLayer, "g", { "clip-path": clipAttr });
    const fgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hAlpha = ctx.handle(handleLayer, toPx(alpha[0]), toPy(alpha[1]), {
      color: "var(--vec-svg-violet)",
      r: 12,
      hitR: 25,
      label: "α",
      attrs: { "aria-label": "Drag covector alpha to rotate and tighten stripes" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp(Math.round(((px - ox) / sc) * 4) / 4, -2.5, 2.5);
          const ny = clamp(Math.round(((oy - py) / sc) * 4) / 4, -2.5, 2.5);
          if (Math.hypot(nx, ny) < 0.35) return;
          alpha = [nx, ny];
          ctx.sfx.tone(220 + Math.hypot(nx, ny) * 60, 0.04);
          render();
        },
      },
    });

    const hv = ctx.handle(handleLayer, toPx(v[0]), toPy(v[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 13,
      hitR: 26,
      label: "v",
      pulse: true,
      attrs: { "aria-label": "Drag vector v across covector stripes" },
      onDrag: {
        onMove: (px, py) => {
          v = [clamp(Math.round(((px - ox) / sc) * 10) / 10, -5.5, 5.5), clamp(Math.round(((oy - py) / sc) * 10) / 10, -3.8, 3.8)];
          ctx.sfx.tone(280 + Math.abs(alpha[0] * v[0] + alpha[1] * v[1]) * 25, 0.04);
          render();
        },
      },
    });

    function render() {
      stripeLayer.replaceChildren();
      fgLayer.replaceChildren();
      ctx.shape(stripeLayer, "rect", { x: 46, y: 20, width: 548, height: 360, rx: 14, fill: "var(--vec-svg-panel)", "fill-opacity": 0.45 });

      const norm2 = Math.max(0.12, alpha[0] * alpha[0] + alpha[1] * alpha[1]);
      const norm = Math.sqrt(norm2);
      const tx = -alpha[1] / norm, ty = alpha[0] / norm;
      const maxK = Math.min(18, Math.ceil(norm * 6.5));

      for (let k = -maxK; k <= maxK; k++) {
        const px0 = (k / norm2) * alpha[0], py0 = (k / norm2) * alpha[1];
        const L = 12;
        const isZero = k === 0;
        const col = isZero ? "var(--vec-svg-ink)" : k > 0 ? "var(--vec-svg-blue)" : "var(--vec-svg-coral)";
        ctx.shape(stripeLayer, "line", { x1: toPx(px0 - tx * L), y1: toPy(py0 - ty * L), x2: toPx(px0 + tx * L), y2: toPy(py0 + ty * L), stroke: col, "stroke-width": isZero ? 2.6 : 1.5, "stroke-dasharray": isZero ? "6 4" : "", opacity: isZero ? 0.85 : 0.48 });
      }

      ctx.shape(fgLayer, "rect", { x: 46, y: 20, width: 548, height: 360, rx: 14, fill: "none", stroke: "var(--vec-svg-panel-stroke)", "stroke-width": 1.6 });
      ctx.shape(fgLayer, "circle", { cx: ox, cy: oy, r: 4.5, fill: "var(--vec-svg-ink)" });
      drawArrow(ctx, fgLayer, ox, oy, toPx(alpha[0]), toPy(alpha[1]), "var(--vec-svg-violet)", { width: 3.8, dash: "4 3" });
      drawArrow(ctx, fgLayer, ox, oy, toPx(v[0]), toPy(v[1]), "var(--vec-svg-amber-stroke)", { width: 5.5 });

      const pairing = alpha[0] * v[0] + alpha[1] * v[1];
      const spacing = 1 / norm;
      const toneColor = Math.abs(pairing) < 0.08 ? "var(--vec-svg-ink)" : pairing > 0 ? "var(--vec-svg-blue)" : "var(--vec-svg-coral)";

      moveHandle(hAlpha, toPx(alpha[0]), toPy(alpha[1]));
      moveHandle(hv, toPx(v[0]), toPy(v[1]));

      if (Math.abs(pairing) < 0.08) ctx.status("α(v) ≈ 0 — vector v slides right along the 0-stripe!", "warn");
      else ctx.status(`α(v) = ${fmt(pairing, 2)} stripes crossed!`, pairing > 0 ? "good" : "danger");

      addReadout(ctx, [
        ["Covector α", `[${fmt(alpha[0], 2)}, ${fmt(alpha[1], 2)}]`, "var(--vec-svg-violet)"],
        ["Vector v", `(${fmt(v[0], 1)}, ${fmt(v[1], 1)})`, "var(--vec-svg-amber)"],
        ["α(v) Crossed", fmt(pairing, 2), toneColor],
        ["Stripe Gap 1/‖α‖", fmt(spacing, 2)],
      ]);
    }

    const presets = ctx.chipGroup([["base", "α = [1, 0.5]"], ["double", "2× Dense"], ["diag", "α = [1, 1]"], ["perp", "Kernel α(v)=0"]], "base", (val) => {
      if (val === "base") alpha = [1.0, 0.5];
      else if (val === "double") alpha = [alpha[0] * 2 <= 2.5 ? alpha[0] * 2 : 2, alpha[1] * 2 <= 2.5 ? alpha[1] * 2 : 1];
      else if (val === "diag") alpha = [1.0, 1.0];
      else {
        const s = Math.min(2, 5 / Math.max(0.01, Math.abs(alpha[1])), 3.5 / Math.max(0.01, Math.abs(alpha[0])));
        v = [-alpha[1] * s, alpha[0] * s];
      }
      render();
    });
    ctx.controls.append(presets);
    ctrlRow(ctx, [
      ctx.btn("🔄 Flip −α", () => { alpha = [-alpha[0], -alpha[1]]; ctx.sfx.whoosh(); render(); }, { className: "vec-btn-violet" }),
      ctx.btn("↺ Reset", () => { alpha = [1.0, 0.5]; v = [2.5, 1.5]; presets.setValue("base"); ctx.sfx.pop(); render(); }, { className: "vec-btn-mint" }),
    ]);

    render();
  }

  // 4.8: Vector-Valued Curves & Frenet TNB Frame
  function mountFrenetTNB(ctx) {
    const svg = ctx.svg("3D helix curve with moving Frenet T N B orthonormal frame", "0 0 640 400");
    ctx.stage.append(svg);

    let tParam = 1.6;
    let pitch = 0.35;
    let playing = false;

    const ox = 310;
    const oy = 250;
    const proj = (x, y, z) => [ox + x * 62 + y * 36, oy + x * 16 - y * 24 - z * 58];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const curve = (t) => [1.8 * Math.cos(t), 1.8 * Math.sin(t), pitch * t];
    const hBead = ctx.handle(handleLayer, ...proj(...curve(tParam)), {
      color: "var(--vec-svg-blue)",
      r: 12,
      hitR: 25,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Drag bead along helix curve" },
      onDrag: {
        onStart: () => { playing = false; },
        onMove: (px, py) => {
          let bestT = tParam, bestD = Infinity;
          for (let i = 0; i <= 100; i++) {
            const ti = (i / 100) * Math.PI * 2.5;
            const [sx, sy] = proj(...curve(ti));
            const d = Math.hypot(sx - px, sy - py);
            if (d < bestD) { bestD = d; bestT = ti; }
          }
          tParam = bestT;
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const pts = [];
      for (let i = 0; i <= 90; i++) {
        const ti = (i / 90) * Math.PI * 2.5;
        const [sx, sy] = proj(...curve(ti));
        pts.push(`${fmt(sx, 1)},${fmt(sy, 1)}`);
      }
      ctx.shape(drawLayer, "polyline", { points: pts.join(" "), fill: "none", stroke: "var(--vec-svg-grid)", "stroke-width": 4 });

      const r = 1.8;
      const spd = Math.hypot(r, pitch);
      const T = [(-r * Math.sin(tParam)) / spd, (r * Math.cos(tParam)) / spd, pitch / spd];
      const N = [-Math.cos(tParam), -Math.sin(tParam), 0];
      const B = [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]];

      const p0 = curve(tParam);
      const s0 = proj(...p0);
      const sT = proj(p0[0] + T[0] * 1.1, p0[1] + T[1] * 1.1, p0[2] + T[2] * 1.1);
      const sN = proj(p0[0] + N[0] * 1.1, p0[1] + N[1] * 1.1, p0[2] + N[2] * 1.1);
      const sB = proj(p0[0] + B[0] * 1.1, p0[1] + B[1] * 1.1, p0[2] + B[2] * 1.1);

      drawArrow(ctx, drawLayer, ...s0, ...sT, "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, ...s0, ...sN, "var(--vec-svg-green)", { width: 5 });
      drawArrow(ctx, drawLayer, ...s0, ...sB, "var(--vec-svg-violet)", { width: 5 });

      const lblOut = (tip, txt, col) => {
        const dx = tip[0] - s0[0], dy = tip[1] - s0[1];
        const d = Math.max(1, Math.hypot(dx, dy));
        placeLabel(ctx, drawLayer, tip[0] + (dx / d) * 15, tip[1] + (dy / d) * 15 + 4, txt, col);
      };
      lblOut(sT, "T", "var(--vec-svg-blue)");
      lblOut(sN, "N", "var(--vec-svg-green)");
      lblOut(sB, "B", "var(--vec-svg-violet)");

      moveHandle(hBead, s0[0], s0[1]);

      const kappa = r / (r * r + pitch * pitch);
      const tau = pitch / (r * r + pitch * pitch);
      ctx.status(`TNB Triad at t = ${fmt(tParam, 2)} · κ = ${fmt(kappa, 2)}, τ = ${fmt(tau, 2)}`);
      addReadout(ctx, [
        ["Curvature κ", fmt(kappa, 3), "var(--vec-svg-green)"],
        ["Torsion τ", fmt(tau, 3), "var(--vec-svg-violet)"],
        ["T · N / B = T×N", "0.00 (Orthonormal)"],
      ]);
    }

    if (window.StemEngines?.common?.rafLoop) {
      window.StemEngines.common.rafLoop(ctx, (dt) => {
        if (!playing) return;
        tParam = (tParam + dt * 1.1) % (Math.PI * 2.5);
        render();
      });
    }

    const pitchChips = ctx.chipGroup([["0.15", "Tight Coil"], ["0.35", "Helix"], ["0.65", "Steep Spiral"]], "0.35", (val) => { pitch = Number(val); render(); });
    ctx.controls.append(pitchChips);
    ctrlRow(ctx, [ctx.btn("⏯ Play / Pause", () => { playing = !playing; ctx.sfx.pop(); }, { primary: true, className: "vec-btn-mint" })]);
    render();
  }

  // 4.9 (Preserved): Barycentric Weights
  function mountBarycentricTriangle(ctx) {
    const svg = ctx.svg("Barycentric sub-triangle area weights for point P in triangle ABC", "0 0 640 400");
    ctx.stage.append(svg);

    let A = [160, 315];
    let B = [490, 315];
    let C = [325, 78];
    let P = [325, 235];

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});
    const clampPt = (px, py) => [clamp(Math.round(px), 74, 566), clamp(Math.round(py), 52, 348)];

    const hA = ctx.handle(handleLayer, A[0], A[1], { color: "var(--vec-svg-blue)", r: 12, hitR: 25, label: "A", attrs: { "aria-label": "Drag vertex A" }, onDrag: { onMove: (px, py) => { A = clampPt(px, py); ctx.sfx.tone(240, 0.03); render(); } } });
    const hB = ctx.handle(handleLayer, B[0], B[1], { color: "var(--vec-svg-amber-stroke)", r: 12, hitR: 25, label: "B", attrs: { "aria-label": "Drag vertex B" }, onDrag: { onMove: (px, py) => { B = clampPt(px, py); ctx.sfx.tone(270, 0.03); render(); } } });
    const hC = ctx.handle(handleLayer, C[0], C[1], { color: "var(--vec-svg-green)", r: 12, hitR: 25, label: "C", attrs: { "aria-label": "Drag vertex C" }, onDrag: { onMove: (px, py) => { C = clampPt(px, py); ctx.sfx.tone(300, 0.03); render(); } } });
    const hP = ctx.handle(handleLayer, P[0], P[1], { color: "var(--vec-svg-violet)", r: 13, hitR: 26, label: "P", pulse: true, attrs: { "aria-label": "Drag point P inside or outside triangle" }, onDrag: { onMove: (px, py) => { P = clampPt(px, py); ctx.sfx.tone(340, 0.03); render(); } } });

    const signed2Area = (p1, p2, p3) => (p2[0] - p1[0]) * (p3[1] - p1[1]) - (p2[1] - p1[1]) * (p3[0] - p1[0]);

    function render() {
      drawLayer.replaceChildren();
      const total2 = signed2Area(A, B, C);
      const collinear = Math.abs(total2) < 400;

      if (collinear) {
        ctx.shape(drawLayer, "polygon", { points: [A, B, C].map((p) => p.join(",")).join(" "), fill: "var(--vec-svg-coral-fill)", stroke: "var(--vec-svg-coral)", "stroke-width": 3 });
        moveHandle(hA, A[0], A[1]); moveHandle(hB, B[0], B[1]); moveHandle(hC, C[0], C[1]); moveHandle(hP, P[0], P[1]);
        ctx.status("Collinear A, B, C — drag a corner to open area!", "warn");
        addReadout(ctx, [["Weights", "Degenerate (Area ≈ 0)", "var(--vec-svg-coral)"], ["Sum", "N/A (collinear)"]]);
        return;
      }

      const wA = signed2Area(P, B, C) / total2;
      const wB = signed2Area(A, P, C) / total2;
      const wC = signed2Area(A, B, P) / total2;
      const inside = wA >= -0.001 && wB >= -0.001 && wC >= -0.001;

      const subs = [
        { pts: [P, B, C], w: wA, fill: "var(--vec-svg-blue-fill)", stroke: "var(--vec-svg-blue)" },
        { pts: [A, P, C], w: wB, fill: "var(--vec-svg-amber-fill)", stroke: "var(--vec-svg-amber-stroke)" },
        { pts: [A, B, P], w: wC, fill: "var(--vec-svg-green-fill)", stroke: "var(--vec-svg-green)" },
      ];
      for (const s of subs) {
        const neg = s.w < -0.005;
        ctx.shape(drawLayer, "polygon", { points: s.pts.map((p) => p.join(",")).join(" "), fill: neg ? "var(--vec-svg-coral-fill)" : s.fill, "fill-opacity": neg ? 0.55 : 0.85, stroke: neg ? "var(--vec-svg-coral)" : s.stroke, "stroke-width": neg ? 2.2 : 1.5, "stroke-dasharray": neg ? "5 4" : "" });
      }
      ctx.shape(drawLayer, "polygon", { points: [A, B, C].map((p) => p.join(",")).join(" "), fill: "none", stroke: "var(--vec-svg-ink)", "stroke-width": 2.5 });

      const cx = (A[0] + B[0] + C[0]) / 3, cy = (A[1] + B[1] + C[1]) / 3;
      for (const [pt, lbl, w, col] of [[A, "w_A", wA, "var(--vec-svg-blue)"], [B, "w_B", wB, "var(--vec-svg-amber)"], [C, "w_C", wC, "var(--vec-svg-green)"]]) {
        const dx = pt[0] - cx, dy = pt[1] - cy, d = Math.max(1, Math.hypot(dx, dy));
        const anchor = dx < -22 ? "end" : dx > 22 ? "start" : "middle";
        let lx = pt[0] + (dx / d) * 32, ly = pt[1] + (dy / d) * 30 + (dy > 0 ? 10 : -4);
        if (Math.hypot(lx - P[0], ly - P[1]) < 34) ly += ly >= P[1] ? 24 : -24;
        placeLabel(ctx, drawLayer, clamp(lx, anchor === "end" ? 90 : 48, anchor === "start" ? 550 : 592), clamp(ly, 22, 384), `${lbl}=${fmt(w, 2)}`, w < -0.005 ? "var(--vec-svg-coral)" : col, anchor, 12);
      }

      moveHandle(hA, A[0], A[1]); moveHandle(hB, B[0], B[1]); moveHandle(hC, C[0], C[1]);
      moveHandle(hP, P[0], P[1], inside ? "var(--vec-svg-violet)" : "var(--vec-svg-coral)");

      ctx.status(inside ? `Inside! w = (${fmt(wA, 2)}, ${fmt(wB, 2)}, ${fmt(wC, 2)})` : `Outside edge! Negative weight · sum = ${fmt(wA + wB + wC, 2)}`, inside ? "good" : "warn");
      addReadout(ctx, [
        ["(w_A, w_B, w_C)", `(${fmt(wA, 2)}, ${fmt(wB, 2)}, ${fmt(wC, 2)})`, inside ? "var(--vec-svg-green)" : "var(--vec-svg-coral)"],
        ["Sum w_A+w_B+w_C", fmt(wA + wB + wC, 2)],
        ["Region", inside ? "Inside Convex Hull" : "Outside Triangle", inside ? "var(--vec-svg-green)" : "var(--vec-svg-coral)"],
      ]);
    }

    const presets = ctx.chipGroup([["centroid", "Centroid (⅓,⅓,⅓)"], ["edge", "Edge (½,½,0)"], ["outside", "Outside (−)"]], "centroid", (val) => {
      if (val === "centroid") P = [Math.round((A[0] + B[0] + C[0]) / 3), Math.round((A[1] + B[1] + C[1]) / 3)];
      else if (val === "edge") P = [Math.round((A[0] + B[0]) / 2), Math.round((A[1] + B[1]) / 2)];
      else P = clampPt(Math.round(C[0] + 125), Math.round(C[1] + 25));
      render();
    });
    ctx.controls.append(presets);
    ctrlRow(ctx, [ctx.btn("↺ Reset ABC", () => { A = [160, 315]; B = [490, 315]; C = [325, 78]; P = [325, 236]; presets.setValue("centroid"); ctx.sfx.pop(); render(); }, { className: "vec-btn-mint" })]);
    render();
  }

  S.registerUnit("vectors", "u4-3d-basis-duals", [
    {
      id: "cross-product-torque",
      tier: "ug",
      icon: "⚙️",
      title: "3D Cross Product & Torque",
      prompt: "Pull wrench a and push b to spin the out-of-plane torque arrow up or down!",
      speech: {
        en: "Pull wrench a and push b to spin the out-of-plane torque arrow up or down!",
        fr: "Tire la clé a et pousse b pour faire tourner la flèche de couple vers le haut ou le bas !",
        zh: "拉动扳手向量 a 和推力 b，看看垂直于平面的扭矩箭头指向上方还是下方！",
        yue: "拉動扳手向量 a 同推力 b，睇下垂直平面嘅力矩箭嘴指向上定向下！",
      },
      biggerIdea: {
        summary: "Twist a wrench with two arrows on a table: the area of the diamond between them measures how hard the bolt turns, and your right-hand thumb points up or down!",
        formula: "a × b = (0, 0, a_x b_y − a_y b_x),   ‖a × b‖ = ‖a‖‖b‖ |sin θ|",
        note: "The 2D determinant a_x b_y − a_y b_x equals the signed parallelogram area and the z-component of the 3D cross product.",
      },
      mount: (ctx) => mountCrossProductTorque(wrapCtx(ctx)),
    },
    {
      id: "scalar-triple-product",
      tier: "ug",
      icon: "📦",
      title: "Scalar Triple Product Volume",
      prompt: "Lift vector c above the base a × b to inflate or flatten the 3D parallelepiped box!",
      speech: {
        en: "Lift vector c out of the plane to inflate the 3D parallelepiped and measure its volume!",
        fr: "Soulève le vecteur c hors du plan pour gonfler le parallélépipède et mesurer son volume !",
        zh: "把向量 c 抬离平面，观察三维平行六面体的体积怎样随着高度变化！",
        yue: "將向量 c 抬高離開平面，睇下三維平行六面體嘅體積點樣跟住高度變化！",
      },
      biggerIdea: {
        summary: "Base area (a × b) times perpendicular height gives the volume of a tilted 3D box! Flatten c into the floor and the box squashes down to zero volume.",
        formula: "V = |a · (b × c)| = |det([a  b  c])|",
        note: "The scalar triple product vanishes iff a, b, c are coplanar (linearly dependent in ℝ³).",
      },
      mount: (ctx) => mountScalarTripleProduct(wrapCtx(ctx)),
    },
    {
      id: "planes-normal-equations",
      tier: "ug",
      icon: "🛫",
      title: "Planes & Normal Equations",
      prompt: "Tilt the unit normal n̂ and drag point P to measure signed distance from the plane!",
      speech: {
        en: "Tilt the normal arrow and move point P to test when n dot P equals zero!",
        fr: "Incline le vecteur normal et déplace P pour vérifier quand n scalaire P vaut zéro !",
        zh: "倾斜法向量 n 并移动点 P，看看点什么时候刚好落在平面内！",
        yue: "傾斜法向量 n 同移動點 P，睇下點幾時啱啱好跌落平面入面！",
      },
      biggerIdea: {
        summary: "A flat plane through the origin holds every arrow perpendicular to its normal arrow n̂—positive dot products float above it, negative ones sit underneath!",
        formula: "n̂ · (x − p₀) = 0,   dist(P) = n̂ · (P − p₀)",
        note: "The normal vector uniquely determines a hyperplane's orientation in ℝⁿ, giving instant signed distance tests.",
      },
      mount: (ctx) => mountPlanesNormalEquations(wrapCtx(ctx)),
    },
    {
      id: "change-of-basis-frames",
      tier: "ug",
      icon: "🔀",
      title: "Change of Basis P⁻¹v",
      prompt: "Drag arrow v and basis arrows b₁, b₂ to watch coordinates transform into the B-grid!",
      speech: {
        en: "Drag the basis arrows and see the same physical vector wear brand-new coordinates!",
        fr: "Déplace les vecteurs de base pour voir le même vecteur changer de coordonnées !",
        zh: "拖动基底箭头，看看同一个几何向量在新坐标系下怎样换上新坐标！",
        yue: "拉動基底箭嘴，睇下同一個幾何向量喺新坐標系下點樣換新坐標！",
      },
      biggerIdea: {
        summary: "The arrow itself never moves when you tilt your ruler! Only the coordinate recipe [v]_B = P⁻¹v changes so b₁ and b₂ still add up to the same spot.",
        formula: "v = P [v]_B   ⇔   [v]_B = P⁻¹ v",
        note: "Changing basis multiplies coordinate columns by the inverse transition matrix P⁻¹ while keeping the geometric vector invariant.",
      },
      mount: (ctx) => mountChangeOfBasis(wrapCtx(ctx)),
    },
    {
      id: "orthonormal-qr-frames",
      tier: "ug",
      icon: "🧊",
      title: "Orthonormal Frames & QR",
      prompt: "Drag columns a₁, a₂ of matrix A to factor it into orthonormal frame Q and triangle R!",
      speech: {
        en: "Drag matrix columns a1 and a2 to factor A into perpendicular Q and triangular R!",
        fr: "Déplace les colonnes a1 et a2 pour factoriser A en Q orthonormale et R triangulaire !",
        zh: "拖动矩阵列向量 a1 和 a2，把 A 分解成正交旋转矩阵 Q 和上三角矩阵 R！",
        yue: "拉動矩陣列向量 a1 同 a2，將 A 分解成正交矩陣 Q 同上三角矩陣 R！",
      },
      biggerIdea: {
        summary: "QR decomposition splits any skewed transform into two clean acts: first stretch and shear with upper-triangular R, then spin rigidly with orthonormal frame Q!",
        formula: "A = Q R,   Qᵀ Q = I",
        note: "Columns of Q come from Gram-Schmidt orthogonalization; R stores the projection coefficients and positive norms along the diagonal.",
      },
      mount: (ctx) => mountOrthonormalQR(wrapCtx(ctx)),
    },
    {
      id: "cauchy-schwarz-triangle",
      tier: "ug",
      icon: "📏",
      title: "Cauchy-Schwarz & Triangle",
      prompt: "Drag u and v freely and try to make either live inequality gauge break!",
      speech: {
        en: "Drag u and v freely and try to make either live inequality gauge break!",
        fr: "Déplace u et v librement et essaie de dépasser l'une des deux bornes en direct !",
        zh: "自由拖动 u 和 v，试着看看能不能打破右边两条实时不等式！",
        yue: "隨意拉動 u 同 v，試下睇下能唔能夠打破右邊兩條實時不等式！",
      },
      biggerIdea: {
        summary: "Two famous speed limits rule all arrow worlds: shadows can never outgrow the arrows' lengths, and the shortcut across a triangle can never beat walking both sides!",
        formula: "|u · v| ≤ ‖u‖‖v‖   and   ‖u + v‖ ≤ ‖u‖ + ‖v‖",
        note: "Equality holds in Cauchy-Schwarz iff u and v are linearly dependent; the triangle inequality hits equality iff one is a nonnegative multiple of the other.",
      },
      mount: (ctx) => mountCauchySchwarzTriangle(wrapCtx(ctx)),
    },
    {
      id: "covector-level-lines",
      tier: "ug",
      icon: "🦓",
      title: "Dual Covector Stripes",
      prompt: "Sweep vector v across the zebra stripes and count how many levels α(v) pierces!",
      speech: {
        en: "Sweep vector v across the zebra stripes and count how many levels alpha of v pierces!",
        fr: "Balaie les rayures avec le vecteur v et compte combien de niveaux alpha de v traverse !",
        zh: "拖动向量 v 穿过平行条纹，数一数余向量 α 对 v 的配对值穿过了几道线！",
        yue: "拉動向量 v 穿過平行條紋，數下餘向量 α 對 v 嘅配對值穿過咗幾多條線！",
      },
      biggerIdea: {
        summary: "A covector isn't an arrow—it's a stack of evenly spaced contour stripes! Point an arrow v through the stack and α(v) simply counts how many stripes the arrow crosses.",
        formula: "α(v) = α₁ v₁ + α₂ v₂ ∈ ℝ,   stripe spacing = 1 / ‖α‖",
        note: "Linear functionals α ∈ (ℝ²)∗ represent families of parallel hyperplanes; doubling α halves stripe spacing and doubles every pairing α(v).",
      },
      mount: (ctx) => mountCovectorLevelLines(wrapCtx(ctx)),
    },
    {
      id: "frenet-tnb-curves",
      tier: "ug",
      icon: "🎢",
      title: "Vector Curves & TNB Frame",
      prompt: "Scrub t along the 3D helix to watch Tangent T, Normal N, and Binormal B spin together!",
      speech: {
        en: "Slide along the 3D helix and watch the moving Tangent, Normal, and Binormal frame spin!",
        fr: "Glisse le long de l'hélice 3D et observe le repère mobile Tangente, Normale et Binormale !",
        zh: "沿着三维螺旋线滑动，观察切向量 T、主法向量 N 和副法向量 B 怎样一起旋转！",
        yue: "沿住三維螺旋線滑動，睇下切向量 T、主法向量 N 同副法向量 B 點樣一齊旋轉！",
      },
      biggerIdea: {
        summary: "A roller-coaster rider carries a personal three-arrow compass: T points ahead, N leans into the bend, and B = T × N twists sideways with torsion!",
        formula: "T' = κ N,   N' = −κ T + τ B,   B' = −τ N",
        note: "The Frenet-Serret equations govern how curvature κ and torsion τ twist the orthonormal frame along any space curve.",
      },
      mount: (ctx) => mountFrenetTNB(wrapCtx(ctx)),
    },
    {
      id: "barycentric-triangle",
      tier: "ug",
      icon: "🔺",
      title: "Barycentric Weights",
      prompt: "Carry point P inside and outside triangle ABC to balance the three corner weights!",
      speech: {
        en: "Carry point P inside and outside triangle ABC to balance the three corner weights!",
        fr: "Déplace le point P dedans et dehors du triangle ABC pour équilibrer les trois poids !",
        zh: "在三角形 ABC 内外移动点 P，观察三个顶点对应的面积权重怎样平衡！",
        yue: "喺三角形 ABC 入面同出面移動點 P，觀察三個頂點對應嘅面積權重點樣平衡！",
      },
      biggerIdea: {
        summary: "Each corner pulls on point P like three friends holding a blanket. Inside the triangle every pull is positive and sums to 1; cross an edge and the opposite corner turns negative!",
        formula: "P = w_A A + w_B B + w_C C,   w_A + w_B + w_C = 1",
        note: "Barycentric coordinates equal signed sub-triangle area ratios Area(PBC)/Area(ABC); non-negativity characterizes the convex hull.",
      },
      mount: (ctx) => mountBarycentricTriangle(wrapCtx(ctx)),
    },
  ]);
})();
