/* Unit 8 (Extra Material): Case Studies, Frontiers & Challenge Labs across 3-6 to PhD (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyVecKit;
  const EC = window.StemEngines?.common;
  const { clamp, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, drawGrid, drawArrow, placeLabel, callout } = K;

  // 8.1 (3-6 Extra): Sailboat Tacking & Apparent Wind
  function mountSailboatApparentWind(ctx) {
    const svg = ctx.svg("Sailboat heading vector combining with true wind to form apparent wind", "0 0 640 400");
    ctx.stage.append(svg);

    let boatDeg = 45;
    let boatSpeed = 1.6;
    const trueWind = [0, -2.6]; // North wind blowing South

    const ox = 320, oy = 215, sc = 46;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const tip = () => {
      const r = (boatDeg * Math.PI) / 180;
      return [boatSpeed * Math.cos(r), boatSpeed * Math.sin(r)];
    };

    const hBoat = ctx.handle(handleLayer, toPx(tip()[0]), toPy(tip()[1]), {
      color: "var(--vec-svg-green)",
      r: 13,
      hitR: 26,
      label: "⛵",
      pulse: true,
      attrs: { "aria-label": "Steer sailboat heading and speed" },
      onDrag: {
        onMove: (px, py) => {
          const dx = (px - ox) / sc, dy = (oy - py) / sc;
          boatSpeed = clamp(Math.hypot(dx, dy), 0.8, 2.8);
          boatDeg = Math.round(((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 3, showLabels: false });

      const vBoat = tip();
      const wApp = [trueWind[0] - vBoat[0], trueWind[1] - vBoat[1]];

      drawArrow(ctx, drawLayer, ox, oy, toPx(trueWind[0]), toPy(trueWind[1]), "var(--vec-svg-blue)", { width: 5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(vBoat[0]), toPy(vBoat[1]), "var(--vec-svg-green)", { width: 5.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(-vBoat[0]), toPy(-vBoat[1]), "var(--vec-svg-muted)", { width: 3, dash: "4 4" });
      drawArrow(ctx, drawLayer, ox, oy, toPx(wApp[0]), toPy(wApp[1]), "var(--vec-svg-amber-stroke)", { width: 5.5 });

      placeLabel(ctx, drawLayer, toPx(trueWind[0]) + 18, toPy(trueWind[1]), "True Wind", "var(--vec-svg-blue)", "start", 12);
      placeLabel(ctx, drawLayer, toPx(wApp[0]) - 14, toPy(wApp[1]) + 18, "Apparent", "var(--vec-svg-amber)", "end", 12);

      const tackingUp = vBoat[1] > 0.35;
      moveHandle(hBoat, toPx(vBoat[0]), toPy(vBoat[1]));
      ctx.status(tackingUp ? `Tacking upwind at ${boatDeg}°! Apparent wind = ${fmt(Math.hypot(...wApp), 1)}` : `Sailing ${boatDeg}° · Apparent wind = (${fmt(wApp[0], 1)}, ${fmt(wApp[1], 1)})`, tackingUp ? "good" : "");
      addReadout(ctx, [
        ["Boat Velocity", `(${fmt(vBoat[0], 1)}, ${fmt(vBoat[1], 1)})`, "var(--vec-svg-green)"],
        ["True Wind", `(0.0, ${fmt(trueWind[1], 1)})`, "var(--vec-svg-blue)"],
        ["Apparent Wind", `(${fmt(wApp[0], 1)}, ${fmt(wApp[1], 1)})`, "var(--vec-svg-amber)"],
      ]);
    }

    const tackChips = ctx.chipGroup([["45", "Tack NE 45°"], ["135", "Tack NW 135°"], ["270", "Run Downwind"]], "45", (v) => { boatDeg = Number(v); ctx.sfx.whoosh(); render(); });
    ctx.controls.append(tackChips);
    render();
  }

  // 8.2 (7-12 Extra): Truss Force Cremona Polygon
  function mountTrussCremona(ctx) {
    const svg = ctx.svg("Triangular bridge truss and Cremona force balance polygon", "0 0 640 400");
    ctx.stage.append(svg);

    let load = 2.4;
    let span = 2.6;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hLoad = ctx.handle(handleLayer, 200, 120 + load * 28, {
      color: "var(--vec-svg-coral)",
      r: 12,
      hitR: 25,
      label: "F",
      pulse: true,
      attrs: { "aria-label": "Drag vertical roof load F" },
      onDrag: {
        onMove: (_px, py) => {
          load = clamp(Math.round(((py - 120) / 28) * 10) / 10, 0.8, 3.6);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      const apex = [200, 120];
      const left = [200 - span * 46, 295];
      const right = [200 + span * 46, 295];

      const dx = (right[0] - left[0]) * 0.5;
      const dy = right[1] - apex[1];
      const theta = Math.atan2(dy, dx);
      const comp = load / (2 * Math.sin(theta)); // compression in legs
      const tens = comp * Math.cos(theta); // tension in bottom tie

      // Left Truss Diagram
      ctx.shape(drawLayer, "line", { x1: left[0], y1: left[1], x2: right[0], y2: right[1], stroke: "var(--vec-svg-blue)", "stroke-width": 7, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: left[0], y1: left[1], x2: apex[0], y2: apex[1], stroke: "var(--vec-svg-coral)", "stroke-width": 7, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: right[0], y1: right[1], x2: apex[0], y2: apex[1], stroke: "var(--vec-svg-coral)", "stroke-width": 7, "stroke-linecap": "round" });
      drawArrow(ctx, drawLayer, apex[0], apex[1], apex[0], apex[1] + load * 28, "var(--vec-svg-coral)", { width: 5.5 });

      placeLabel(ctx, drawLayer, 200, 326, `Tension T = ${fmt(tens, 2)}`, "var(--vec-svg-blue)", "middle", 12);
      placeLabel(ctx, drawLayer, 200, 62, "Bridge Truss", "var(--vec-svg-ink)", "middle", 13);

      // Right Cremona Force Triangle
      ctx.shape(drawLayer, "rect", { x: 400, y: 54, width: 218, height: 288, rx: 14, class: "vec-svg-panel", "stroke-width": 1.6 });
      placeLabel(ctx, drawLayer, 509, 82, "Cremona Force Polygon", "var(--vec-svg-ink)", "middle", 12.5);
      const pTop = [455, 130];
      const pBot = [455, 130 + load * 42];
      const pMid = [455 + tens * 42, (pTop[1] + pBot[1]) * 0.5];
      drawArrow(ctx, drawLayer, pTop[0], pTop[1], pBot[0], pBot[1], "var(--vec-svg-coral)", { width: 4.5 });
      drawArrow(ctx, drawLayer, pBot[0], pBot[1], pMid[0], pMid[1], "var(--vec-svg-green)", { width: 4.5 });
      drawArrow(ctx, drawLayer, pMid[0], pMid[1], pTop[0], pTop[1], "var(--vec-svg-blue)", { width: 4.5 });

      moveHandle(hLoad, apex[0], apex[1] + load * 28);
      ctx.status(`Truss balanced! Compression C = ${fmt(comp, 2)}, Bottom Tie T = ${fmt(tens, 2)}`, "good");
      addReadout(ctx, [
        ["Roof Load F", fmt(load, 2), "var(--vec-svg-coral)"],
        ["Leg Compression", fmt(comp, 2), "var(--vec-svg-amber)"],
        ["Tie Tension T", fmt(tens, 2), "var(--vec-svg-blue)"],
      ]);
    }

    const spanChips = ctx.chipGroup([["2.0", "Tall Steep"], ["2.6", "Balanced"], ["3.2", "Wide Shallow"]], "2.6", (v) => { span = Number(v); ctx.sfx.pop(); render(); });
    ctx.controls.append(spanChips);
    render();
  }

  // 8.3 (HS Extra): Word2Vec Semantic Arithmetic
  function mountWord2VecArithmetic(ctx) {
    const svg = ctx.svg("Word2Vec 2D embedding parallelogram King minus Man plus Woman equals Queen", "0 0 640 400");
    ctx.stage.append(svg);

    let pairSet = "royalty";
    let customOffset = [0, 0];

    const sets = {
      royalty: { A: "Man", B: "Woman", C: "King", D: "Queen", pA: [-2.2, -1.2], pB: [1.8, -0.8], pC: [-1.8, 1.5], pD: [2.2, 1.9] },
      capitals: { A: "France", B: "Paris", C: "Japan", D: "Tokyo", pA: [-2.4, -1.0], pB: [-1.0, 1.6], pC: [1.4, -1.4], pD: [2.8, 1.2] },
      tense: { A: "Walk", B: "Walked", C: "Swim", D: "Swam", pA: [-2.2, 1.2], pB: [1.6, 1.4], pC: [-2.0, -1.3], pD: [1.8, -1.1] },
    };

    const ox = 320, oy = 205, sc = 54;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hTip = ctx.handle(handleLayer, ox, oy, {
      color: "var(--vec-svg-green)",
      r: 13,
      hitR: 26,
      label: "?",
      pulse: true,
      attrs: { "aria-label": "Drag predicted embedding tip" },
      onDrag: {
        onMove: (px, py) => {
          const s = sets[pairSet];
          const baseX = s.pC[0] + (s.pB[0] - s.pA[0]);
          const baseY = s.pC[1] + (s.pB[1] - s.pA[1]);
          customOffset = [clamp((px - ox) / sc - baseX, -2.5, 2.5), clamp((oy - py) / sc - baseY, -2.5, 2.5)];
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -4, xMax: 4, yMin: -3, yMax: 3, showLabels: false });

      const s = sets[pairSet];
      const pred = [s.pC[0] + (s.pB[0] - s.pA[0]) + customOffset[0], s.pC[1] + (s.pB[1] - s.pA[1]) + customOffset[1]];
      const dist = Math.hypot(pred[0] - s.pD[0], pred[1] - s.pD[1]);
      const match = dist < 0.35;

      drawArrow(ctx, drawLayer, toPx(s.pA[0]), toPy(s.pA[1]), toPx(s.pB[0]), toPy(s.pB[1]), "var(--vec-svg-blue)", { width: 4.5 });
      drawArrow(ctx, drawLayer, toPx(s.pC[0]), toPy(s.pC[1]), toPx(pred[0]), toPy(pred[1]), match ? "var(--vec-svg-green)" : "var(--vec-svg-amber-stroke)", { width: 5 });

      for (const [pt, lbl, col] of [[s.pA, s.A, "var(--vec-svg-blue)"], [s.pB, s.B, "var(--vec-svg-blue)"], [s.pC, s.C, "var(--vec-svg-violet)"], [s.pD, s.D, "var(--vec-svg-green)"]]) {
        ctx.shape(drawLayer, "circle", { cx: toPx(pt[0]), cy: toPy(pt[1]), r: 7, fill: col });
        callout(ctx, drawLayer, toPx(pt[0]), toPy(pt[1]) - 22, lbl, { stroke: col, fontSize: 12 });
      }

      moveHandle(hTip, toPx(pred[0]), toPy(pred[1]), match ? "var(--vec-svg-green)" : "var(--vec-svg-amber-stroke)");
      ctx.status(match ? `Analogy match! v(${s.C}) − v(${s.A}) + v(${s.B}) ≈ v(${s.D})!` : `Gap to "${s.D}" = ${fmt(dist, 2)} · Drag ? or Snap!`, match ? "good" : "");
      addReadout(ctx, [
        ["Formula", `${s.C} − ${s.A} + ${s.B}`, "var(--vec-svg-violet)"],
        ["Target Word", s.D, "var(--vec-svg-green)"],
        ["Cosine Gap", fmt(dist, 3)],
      ]);
    }

    const setChips = ctx.chipGroup([["royalty", "King→Queen"], ["capitals", "France→Japan"], ["tense", "Walk→Swim"]], "royalty", (v) => {
      pairSet = v;
      customOffset = [0, 0];
      ctx.sfx.chime();
      render();
    });
    ctx.controls.append(setChips);
    ctrlRow(ctx, [ctx.btn("🎯 Snap Parallelogram", () => { customOffset = [0, 0]; ctx.sfx.win(); render(); }, { primary: true, className: "vec-btn-mint" })]);
    render();
  }

  // 8.4 (HS Extra): Computer Graphics Phong Normal Shading (<canvas> + SVG handle)
  function mountPhongShading(ctx) {
    const W = 640, H = 400;
    const wrap = ctx.E("div", { class: "vec-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: W, height: H });
    const svg = ctx.svg("3D lit sphere demonstrating Phong diffuse and specular vector dot products", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    let L = [0.6, 0.55, 0.58];
    let shininess = 24;
    const V = [0, 0, 1];
    const cx = 320, cy = 200, R = 132;
    const g2 = canvas.getContext("2d");

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hLight = ctx.handle(handleLayer, cx + L[0] * 175, cy - L[1] * 175, {
      color: "var(--vec-svg-amber-stroke)",
      r: 14,
      hitR: 26,
      label: "💡",
      pulse: true,
      attrs: { "aria-label": "Drag 3D light direction vector L" },
      onDrag: {
        onMove: (px, py) => {
          let lx = clamp((px - cx) / 175, -0.95, 0.95);
          let ly = clamp((cy - py) / 175, -0.95, 0.95);
          const r2 = lx * lx + ly * ly;
          if (r2 > 0.92) {
            const s = Math.sqrt(0.92 / r2);
            lx *= s; ly *= s;
          }
          const lz = Math.sqrt(Math.max(0.08, 1 - lx * lx - ly * ly));
          L = [lx, ly, lz];
          render();
        },
      },
    });

    function render() {
      if (g2) {
        const img = g2.createImageData(W, H);
        const data = img.data;
        const x0 = Math.max(0, cx - R - 2), x1 = Math.min(W - 1, cx + R + 2);
        const y0 = Math.max(0, cy - R - 2), y1 = Math.min(H - 1, cy + R + 2);
        for (let py = y0; py <= y1; py++) {
          const ny = (cy - py) / R;
          for (let px = x0; px <= x1; px++) {
            const nx = (px - cx) / R;
            const d2 = nx * nx + ny * ny;
            if (d2 > 1) continue;
            const nz = Math.sqrt(1 - d2);
            const nDotL = Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
            // Half-vector H = normalize(L + V)
            const hx = L[0] + V[0], hy = L[1] + V[1], hz = L[2] + V[2];
            const hLen = Math.hypot(hx, hy, hz) || 1;
            const nDotH = Math.max(0, (nx * hx + ny * hy + nz * hz) / hLen);
            const spec = Math.pow(nDotH, shininess);
            const amb = 0.12;
            const idx = (py * W + px) * 4;
            data[idx] = clamp(Math.round((amb + 0.2 * nDotL + 0.9 * spec) * 255), 0, 255);
            data[idx + 1] = clamp(Math.round((amb + 0.58 * nDotL + 0.9 * spec) * 255), 0, 255);
            data[idx + 2] = clamp(Math.round((amb + 0.88 * nDotL + 0.95 * spec) * 255), 0, 255);
            data[idx + 3] = 255;
          }
        }
        g2.clearRect(0, 0, W, H);
        g2.putImageData(img, 0, 0);
      }

      drawLayer.replaceChildren();
      const lxPx = cx + L[0] * 175, lyPx = cy - L[1] * 175;
      drawArrow(ctx, drawLayer, cx, cy, lxPx, lyPx, "var(--vec-svg-amber-stroke)", { width: 4, dash: "5 4" });
      moveHandle(hLight, lxPx, lyPx);

      const centerDiff = L[2];
      ctx.status(`Diffuse N·L = ${fmt(centerDiff, 2)} · Shininess p = ${shininess}`);
      addReadout(ctx, [
        ["Light L", `(${fmt(L[0], 2)}, ${fmt(L[1], 2)}, ${fmt(L[2], 2)})`, "var(--vec-svg-amber)"],
        ["Center N·L", fmt(centerDiff, 2), "var(--vec-svg-blue)"],
        ["Exponent p", String(shininess)],
      ]);
    }

    const matChips = ctx.chipGroup([["4", "Matte p=4"], ["24", "Satin p=24"], ["80", "Gloss p=80"]], "24", (v) => { shininess = Number(v); ctx.sfx.pop(); render(); });
    ctx.controls.append(matChips);
    render();
  }

  // 8.5 (UG Extra): Robotic Planar Arm Jacobian Manipulability Ellipsoid
  function mountRobotJacobian(ctx) {
    const svg = ctx.svg("Planar 2-link robot arm showing Jacobian velocity ellipsoid flattening near singularity", "0 0 640 400");
    ctx.stage.append(svg);

    const L1 = 1.6, L2 = 1.3;
    let q1 = 0.5, q2 = 1.1;

    const ox = 250, oy = 230, sc = 78;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    function fk(a1, a2) {
      const e = [L1 * Math.cos(a1), L1 * Math.sin(a1)];
      const w = [e[0] + L2 * Math.cos(a1 + a2), e[1] + L2 * Math.sin(a1 + a2)];
      return { e, w };
    }

    function ik(tx, ty) {
      let r = Math.hypot(tx, ty);
      const maxR = L1 + L2 - 0.04, minR = Math.abs(L1 - L2) + 0.1;
      if (r > maxR) { tx *= maxR / r; ty *= maxR / r; r = maxR; }
      if (r < minR) { tx *= minR / Math.max(0.01, r); ty *= minR / Math.max(0.01, r); r = minR; }
      const cos2 = clamp((r * r - L1 * L1 - L2 * L2) / (2 * L1 * L2), -1, 1);
      q2 = Math.acos(cos2);
      q1 = Math.atan2(ty, tx) - Math.atan2(L2 * Math.sin(q2), L1 + L2 * Math.cos(q2));
    }

    const hWrist = ctx.handle(handleLayer, ...(() => { const p = fk(q1, q2).w; return [toPx(p[0]), toPy(p[1])]; })(), {
      color: "var(--vec-svg-green)",
      r: 13,
      hitR: 26,
      label: "🦾",
      pulse: true,
      attrs: { "aria-label": "Drag robot wrist end-effector" },
      onDrag: {
        onMove: (px, py) => {
          ik((px - ox) / sc, (oy - py) / sc);
          render();
        },
      },
    });

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: (L1 + L2) * sc, fill: "none", stroke: "var(--vec-svg-grid)", "stroke-width": 1.6, "stroke-dasharray": "5 4" });

      const { e, w } = fk(q1, q2);
      // 2x2 Jacobian J = [[-L1 sin1 - L2 sin12, -L2 sin12], [L1 cos1 + L2 cos12, L2 cos12]]
      const s12 = Math.sin(q1 + q2), c12 = Math.cos(q1 + q2);
      const j11 = -L1 * Math.sin(q1) - L2 * s12, j12 = -L2 * s12;
      const j21 = L1 * Math.cos(q1) + L2 * c12, j22 = L2 * c12;
      const detJ = j11 * j22 - j12 * j21;

      // Velocity ellipsoid J * unit circle around wrist
      const ePts = [];
      for (let i = 0; i <= 48; i++) {
        const th = (i / 48) * Math.PI * 2;
        const dq1 = 0.25 * Math.cos(th), dq2 = 0.25 * Math.sin(th);
        const vx = j11 * dq1 + j12 * dq2;
        const vy = j21 * dq1 + j22 * dq2;
        ePts.push(`${fmt(toPx(w[0] + vx), 1)},${fmt(toPy(w[1] + vy), 1)}`);
      }
      const nearSing = Math.abs(detJ) < 0.45;
      ctx.shape(drawLayer, "polygon", { points: ePts.join(" "), fill: nearSing ? "var(--vec-svg-coral-fill)" : "var(--vec-svg-green-fill)", stroke: nearSing ? "var(--vec-svg-coral)" : "var(--vec-svg-green)", "stroke-width": 2 });

      ctx.shape(drawLayer, "line", { x1: ox, y1: oy, x2: toPx(e[0]), y2: toPy(e[1]), stroke: "var(--vec-svg-blue)", "stroke-width": 8, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "line", { x1: toPx(e[0]), y1: toPy(e[1]), x2: toPx(w[0]), y2: toPy(w[1]), stroke: "var(--vec-svg-amber-stroke)", "stroke-width": 7, "stroke-linecap": "round" });
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: 7, fill: "var(--vec-svg-ink)" });
      ctx.shape(drawLayer, "circle", { cx: toPx(e[0]), cy: toPy(e[1]), r: 6, fill: "var(--vec-svg-panel)", stroke: "var(--vec-svg-blue)", "stroke-width": 2.5 });

      moveHandle(hWrist, toPx(w[0]), toPy(w[1]), nearSing ? "var(--vec-svg-coral)" : "var(--vec-svg-green)");
      ctx.status(nearSing ? `Near singularity! det(J) = ${fmt(detJ, 2)} — arm loses radial speed!` : `Manipulability |det(J)| = ${fmt(Math.abs(detJ), 2)}`, nearSing ? "warn" : "good");
      addReadout(ctx, [
        ["Joint (q₁, q₂)", `(${Math.round((q1 * 180) / Math.PI)}°, ${Math.round((q2 * 180) / Math.PI)}°)`],
        ["|det(J)|", fmt(Math.abs(detJ), 2), nearSing ? "var(--vec-svg-coral)" : "var(--vec-svg-green)"],
        ["Reach r", fmt(Math.hypot(...w), 2)],
      ]);
    }

    const rChips = ctx.chipGroup([["sweet", "Sweet Spot 90°"], ["edge", "Full Reach (Sing!)"], ["fold", "Folded In"]], "sweet", (v) => {
      if (v === "sweet") { q1 = 0.4; q2 = 1.57; }
      else if (v === "edge") { q1 = 0.5; q2 = 0.1; }
      else { q1 = 0.2; q2 = 2.9; }
      ctx.sfx.pop();
      render();
    });
    ctx.controls.append(rChips);
    render();
  }

  // 8.6 (MS Extra): Quantum Bloch Sphere Spin Vectors
  function mountQuantumBlochSpin(ctx) {
    const svg = ctx.svg("Quantum Bloch sphere state vector psi with Pauli X Y Z and Hadamard gates", "0 0 640 400");
    ctx.stage.append(svg);

    let theta = Math.PI * 0.35;
    let phi = 0.4;

    const ox = 285, oy = 205, R = 144;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const blochXYZ = () => [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)];
    const proj = ([x, y, z]) => [ox + (y - x * 0.38) * R * 0.9, oy - (z - x * 0.22) * R * 0.9];

    const hPsi = ctx.handle(handleLayer, ...proj(blochXYZ()), {
      color: "var(--vec-svg-violet)",
      r: 13,
      hitR: 26,
      label: "ψ",
      pulse: true,
      attrs: { "aria-label": "Drag quantum Bloch spin vector" },
      onDrag: {
        onMove: (px, py) => {
          let y = (px - ox) / (R * 0.9);
          let z = (oy - py) / (R * 0.9);
          const r2 = y * y + z * z;
          if (r2 > 0.98) {
            const s = Math.sqrt(0.98 / r2);
            y *= s;
            z *= s;
          }
          const xSign = Math.cos(phi) >= 0 ? 1 : -1;
          const x = xSign * Math.sqrt(Math.max(0.002, 1 - y * y - z * z));
          theta = Math.acos(clamp(z, -1, 1));
          phi = Math.atan2(y, x);
          render();
        },
      },
    });

    function applyGate(gate) {
      let [x, y, z] = blochXYZ();
      if (gate === "X") [y, z] = [-y, -z];
      else if (gate === "Y") [x, z] = [-x, -z];
      else if (gate === "Z") [x, y] = [-x, -y];
      else if (gate === "H") [x, y, z] = [z, -y, x];
      theta = Math.acos(clamp(z, -1, 1));
      phi = Math.atan2(y, x);
      ctx.sfx.chime();
      render();
    }

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: R, fill: "var(--vec-svg-violet-fill)", "fill-opacity": 0.2, stroke: "var(--vec-svg-axis)", "stroke-width": 2 });
      ctx.shape(drawLayer, "ellipse", { cx: ox, cy: oy, rx: R, ry: 38, fill: "none", stroke: "var(--vec-svg-grid)", "stroke-width": 1.4, "stroke-dasharray": "4 4" });

      placeLabel(ctx, drawLayer, ox, oy - R - 14, "|0⟩ (+z)", "var(--vec-svg-blue)", "middle", 12);
      placeLabel(ctx, drawLayer, ox, oy + R + 22, "|1⟩ (−z)", "var(--vec-svg-coral)", "middle", 12);

      const xyz = blochXYZ();
      const tip = proj(xyz);
      drawArrow(ctx, drawLayer, ox, oy, tip[0], tip[1], "var(--vec-svg-violet)", { width: 5.5 });

      const p0 = Math.pow(Math.cos(theta * 0.5), 2);
      const p1 = Math.pow(Math.sin(theta * 0.5), 2);

      // Right-hand probability bars
      ctx.shape(drawLayer, "rect", { x: 462, y: 84, width: 152, height: 222, rx: 14, class: "vec-svg-panel", "stroke-width": 1.5 });
      placeLabel(ctx, drawLayer, 538, 112, "Spin Probabilities", "var(--vec-svg-ink)", "middle", 12);
      ctx.shape(drawLayer, "rect", { x: 482, y: 142, width: Math.max(4, p0 * 112), height: 22, rx: 6, fill: "var(--vec-svg-blue)" });
      placeLabel(ctx, drawLayer, 482, 136, `P(|0⟩) = ${Math.round(p0 * 100)}%`, "var(--vec-svg-blue)", "start", 11.5);
      ctx.shape(drawLayer, "rect", { x: 482, y: 212, width: Math.max(4, p1 * 112), height: 22, rx: 6, fill: "var(--vec-svg-coral)" });
      placeLabel(ctx, drawLayer, 482, 206, `P(|1⟩) = ${Math.round(p1 * 100)}%`, "var(--vec-svg-coral)", "start", 11.5);

      moveHandle(hPsi, tip[0], tip[1]);
      ctx.status(`Bloch (θ=${Math.round((theta * 180) / Math.PI)}°, φ=${Math.round((phi * 180) / Math.PI)}°) · P(|0⟩)=${Math.round(p0 * 100)}%`);
      addReadout(ctx, [
        ["P(|0⟩)", `${Math.round(p0 * 100)}%`, "var(--vec-svg-blue)"],
        ["P(|1⟩)", `${Math.round(p1 * 100)}%`, "var(--vec-svg-coral)"],
        ["Bloch ⟨Z⟩", fmt(xyz[2], 2)],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("X Gate", () => applyGate("X"), { className: "vec-btn-sky" }),
      ctx.btn("Y Gate", () => applyGate("Y"), { className: "vec-btn-amber" }),
      ctx.btn("Z Gate", () => applyGate("Z"), { className: "vec-btn-violet" }),
      ctx.btn("H (|+⟩)", () => applyGate("H"), { primary: true, className: "vec-btn-mint" }),
    ]);
    render();
  }

  // 8.7 (MS Extra): Challenge Lab: Build a Basis That Beats Ill-Conditioning
  function mountIllConditionedBasis(ctx) {
    const svg = ctx.svg("Ill-conditioned skewed basis with high condition number kappa versus well-conditioned orthogonal basis", "0 0 640 400");
    ctx.stage.append(svg);

    let b1 = [2.2, 0.2];
    let b2 = [2.1, 0.45]; // nearly parallel -> huge kappa!
    const target = [1.5, 2.0];
    let won = false;

    const ox = 320, oy = 215, sc = 46;
    const toPx = (x) => ox + x * sc;
    const toPy = (y) => oy - y * sc;

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const hb2 = ctx.handle(handleLayer, toPx(b2[0]), toPy(b2[1]), {
      color: "var(--vec-svg-amber-stroke)",
      r: 13,
      hitR: 26,
      label: "b₂",
      pulse: true,
      attrs: { "aria-label": "Rotate basis vector b2 to lower condition number" },
      onDrag: {
        onMove: (px, py) => {
          const nx = clamp((px - ox) / sc, -3.5, 3.5);
          const ny = clamp((oy - py) / sc, -2.8, 3.2);
          if (Math.hypot(nx, ny) < 0.4) return;
          b2 = [nx, ny];
          render();
        },
      },
    });

    function cond2x2() {
      const a = b1[0], b = b2[0], c = b1[1], d = b2[1];
      const tr = a * a + b * b + c * c + d * d;
      const dt = a * d - b * c;
      const disc = Math.sqrt(Math.max(0, tr * tr - 4 * dt * dt));
      const s1 = Math.sqrt(Math.max(1e-8, 0.5 * (tr + disc)));
      const s2 = Math.sqrt(Math.max(1e-8, 0.5 * (tr - disc)));
      return s1 / s2;
    }

    function render() {
      drawLayer.replaceChildren();
      drawGrid(ctx, drawLayer, { ox, oy, sx: sc, sy: sc, xMin: -5, xMax: 5, yMin: -3, yMax: 3 });

      const kappa = cond2x2();
      const beat = kappa <= 1.5;

      // Sensitivity cloud around target if jittered by 0.1
      const det = b1[0] * b2[1] - b1[1] * b2[0];
      const c1 = Math.abs(det) > 0.02 ? (target[0] * b2[1] - target[1] * b2[0]) / det : 99;
      const c2 = Math.abs(det) > 0.02 ? (b1[0] * target[1] - b1[1] * target[0]) / det : 99;

      drawArrow(ctx, drawLayer, ox, oy, toPx(b1[0]), toPy(b1[1]), "var(--vec-svg-blue)", { width: 5.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(b2[0]), toPy(b2[1]), beat ? "var(--vec-svg-green)" : "var(--vec-svg-coral)", { width: 5.5 });
      drawArrow(ctx, drawLayer, ox, oy, toPx(target[0]), toPy(target[1]), "var(--vec-svg-violet)", { width: 4, dash: "5 4" });

      callout(ctx, drawLayer, 512, 54, `κ(A) = ${kappa > 99 ? ">99" : fmt(kappa, 2)}`, { stroke: beat ? "var(--vec-svg-green)" : "var(--vec-svg-coral)", color: beat ? "var(--vec-svg-green)" : "var(--vec-svg-coral)", fontSize: 13 });

      moveHandle(hb2, toPx(b2[0]), toPy(b2[1]), beat ? "var(--vec-svg-green)" : "var(--vec-svg-amber-stroke)");
      if (beat && !won) ctx.sfx.win();
      won = beat;

      ctx.status(beat ? `Victory! Well-conditioned κ(A) = ${fmt(kappa, 2)} ≤ 1.5!` : `Ill-conditioned! κ = ${fmt(kappa, 1)} blows up coordinates (${fmt(c1, 1)}, ${fmt(c2, 1)})!`, beat ? "good" : "warn");
      addReadout(ctx, [
        ["Condition κ(A)", kappa > 99 ? ">99" : fmt(kappa, 2), beat ? "var(--vec-svg-green)" : "var(--vec-svg-coral)"],
        ["Goal", "κ(A) ≤ 1.50"],
        ["Coords (c₁,c₂)", `(${fmt(c1, 1)}, ${fmt(c2, 1)})`],
      ]);
    }

    ctrlRow(ctx, [
      ctx.btn("✨ Orthogonalize b₂", () => {
        const len = Math.hypot(b1[0], b1[1]);
        b2 = [-b1[1], b1[0]];
        void len;
        ctx.sfx.win();
        render();
      }, { primary: true, className: "vec-btn-mint" }),
      ctx.btn("💥 Break Basis (κ>25)", () => { b2 = [2.1, 0.4]; won = false; ctx.sfx.boing(); render(); }, { className: "vec-btn-coral" }),
    ]);
    render();
  }

  // 8.8 (PhD Extra): Fluid Vortex Biot-Savart Plumes (<canvas> + SVG handles)
  function mountBiotSavartVortices(ctx) {
    const W = 640, H = 400;
    const wrap = ctx.E("div", { class: "vec-canvas-wrap" });
    const canvas = ctx.E("canvas", { width: W, height: H });
    const svg = ctx.svg("Two point vortices interacting via Biot-Savart velocity fields", "0 0 640 400");
    wrap.append(canvas, svg);
    ctx.stage.append(wrap);

    let v1 = [240, 200], g1 = 1;
    let v2 = [400, 200], g2 = 1;
    const tracers = Array.from({ length: 140 }, (_, i) => [
      60 + ((i * 73) % 520),
      40 + ((i * 41) % 320),
    ]);
    const g2d = canvas.getContext("2d");

    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const h1 = ctx.handle(handleLayer, v1[0], v1[1], {
      color: "var(--vec-svg-blue)",
      r: 13,
      hitR: 26,
      label: "Γ₁",
      attrs: { "aria-label": "Drag vortex core 1" },
      onDrag: { onMove: (px, py) => { v1 = [clamp(px, 60, 580), clamp(py, 50, 350)]; renderStatic(); } },
    });
    const h2 = ctx.handle(handleLayer, v2[0], v2[1], {
      color: "var(--vec-svg-coral)",
      r: 13,
      hitR: 26,
      label: "Γ₂",
      pulse: true,
      attrs: { "aria-label": "Drag vortex core 2" },
      onDrag: { onMove: (px, py) => { v2 = [clamp(px, 60, 580), clamp(py, 50, 350)]; renderStatic(); } },
    });

    function velAt(x, y) {
      let ux = 0, uy = 0;
      for (const [vx, vy, gam] of [[v1[0], v1[1], g1], [v2[0], v2[1], g2]]) {
        const dx = x - vx, dy = y - vy;
        const r2 = Math.max(480, dx * dx + dy * dy);
        const f = (gam * 16000) / r2;
        ux += -dy * f;
        uy += dx * f;
      }
      return [ux, uy];
    }

    function renderStatic() {
      drawLayer.replaceChildren();
      moveHandle(h1, v1[0], v1[1], g1 > 0 ? "var(--vec-svg-blue)" : "var(--vec-svg-coral)");
      moveHandle(h2, v2[0], v2[1], g2 > 0 ? "var(--vec-svg-blue)" : "var(--vec-svg-coral)");
      const sep = Math.hypot(v2[0] - v1[0], v2[1] - v1[1]);
      ctx.status(g1 === g2 ? `Co-rotating pair (Γ₁=${g1}, Γ₂=${g2}) · Separation ${Math.round(sep)}px` : `Dipole pair (Γ₁=+1, Γ₂=−1) jets forward!`);
      addReadout(ctx, [
        ["Vortex 1 (Γ₁)", g1 > 0 ? "+1 CCW" : "−1 CW", "var(--vec-svg-blue)"],
        ["Vortex 2 (Γ₂)", g2 > 0 ? "+1 CCW" : "−1 CW", g2 > 0 ? "var(--vec-svg-blue)" : "var(--vec-svg-coral)"],
        ["Mode", g1 === g2 ? "Orbiting Merge" : "Translating Dipole"],
      ]);
    }

    if (EC?.rafLoop) {
      EC.rafLoop(ctx, (dt) => {
        if (!g2d) return;
        const cs = getComputedStyle(canvas);
        const dotCol = cs.getPropertyValue("--vec-svg-blue").trim() || "#0369a1";
        g2d.clearRect(0, 0, W, H);
        g2d.fillStyle = dotCol;
        for (const t of tracers) {
          const [ux, uy] = velAt(t[0], t[1]);
          t[0] += ux * dt;
          t[1] += uy * dt;
          if (t[0] < 20 || t[0] > W - 20 || t[1] < 20 || t[1] > H - 20) {
            t[0] = 60 + Math.random() * 520;
            t[1] = 40 + Math.random() * 320;
          }
          g2d.beginPath();
          g2d.arc(t[0], t[1], 2.5, 0, Math.PI * 2);
          g2d.fill();
        }
      });
    }

    const modeChips = ctx.chipGroup([["co", "Co-Rotating (+,+)"], ["dipole", "Dipole (+,−)"]], "co", (v) => {
      g1 = 1; g2 = v === "co" ? 1 : -1;
      ctx.sfx.chime();
      renderStatic();
    });
    ctx.controls.append(modeChips);
    renderStatic();
  }

  // 8.9 (PhD Extra): Satellite Attitude Quaternion SLERP
  function mountSatelliteSlerp(ctx) {
    const svg = ctx.svg("Satellite attitude quaternion interpolation comparing smooth SLERP vs warped NLERP", "0 0 640 400");
    ctx.stage.append(svg);

    let t = 0.5;
    let ang0 = -1.2;
    let ang1 = 1.4;
    let playing = false;

    const ox = 320, oy = 188, R = 112;
    const drawLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const handleLayer = ctx.shape(svg, "g", {});

    const bx0 = 130, bx1 = 510, by = 352;
    const hT = ctx.handle(handleLayer, bx0 + t * (bx1 - bx0), by, {
      color: "var(--vec-svg-green)",
      r: 13,
      hitR: 26,
      label: "t",
      pulse: true,
      attrs: { "aria-label": "Scrub quaternion SLERP parameter t" },
      onDrag: {
        onStart: () => { playing = false; },
        onMove: (px) => { t = clamp((px - bx0) / (bx1 - bx0), 0, 1); render(); },
      },
    });

    function slerpAngle(a0, a1, u) {
      return a0 + (a1 - a0) * u; // constant angular velocity on S¹/S³ geodesic
    }
    function nlerpAngle(a0, a1, u) {
      const x = (1 - u) * Math.cos(a0) + u * Math.cos(a1);
      const y = (1 - u) * Math.sin(a0) + u * Math.sin(a1);
      return Math.atan2(y, x);
    }

    function render() {
      drawLayer.replaceChildren();
      ctx.shape(drawLayer, "circle", { cx: ox, cy: oy, r: R, fill: "none", stroke: "var(--vec-svg-grid)", "stroke-width": 2 });

      // Start & target reference axes
      drawArrow(ctx, drawLayer, ox, oy, ox + Math.cos(ang0) * R, oy - Math.sin(ang0) * R, "var(--vec-svg-blue)", { width: 3.5, dash: "5 4" });
      drawArrow(ctx, drawLayer, ox, oy, ox + Math.cos(ang1) * R, oy - Math.sin(ang1) * R, "var(--vec-svg-violet)", { width: 3.5, dash: "5 4" });

      const sAng = slerpAngle(ang0, ang1, t);
      const nAng = nlerpAngle(ang0, ang1, t);
      drawArrow(ctx, drawLayer, ox, oy, ox + Math.cos(nAng) * (R * 0.85), oy - Math.sin(nAng) * (R * 0.85), "var(--vec-svg-coral)", { width: 4, dash: "4 3" });
      drawArrow(ctx, drawLayer, ox, oy, ox + Math.cos(sAng) * R, oy - Math.sin(sAng) * R, "var(--vec-svg-green)", { width: 6 });

      // Satellite icon at SLERP tip
      ctx.shape(drawLayer, "text", { x: ox + Math.cos(sAng) * (R + 20), y: oy - Math.sin(sAng) * (R + 20) + 7, "text-anchor": "middle", "font-size": 22 }, "🛰️");

      // Scrub rail
      ctx.shape(drawLayer, "rect", { x: 80, y: 322, width: 480, height: 56, rx: 14, class: "vec-svg-panel", "stroke-width": 1.5 });
      ctx.shape(drawLayer, "line", { x1: bx0, y1: by, x2: bx1, y2: by, stroke: "var(--vec-svg-axis)", "stroke-width": 4, "stroke-linecap": "round" });
      placeLabel(ctx, drawLayer, 102, by + 5, "q₀", "var(--vec-svg-blue)", "middle", 12);
      placeLabel(ctx, drawLayer, 538, by + 5, "q₁", "var(--vec-svg-violet)", "middle", 12);

      moveHandle(hT, bx0 + t * (bx1 - bx0), by);
      const lagDeg = Math.abs(((sAng - nAng) * 180) / Math.PI);
      ctx.status(`t = ${fmt(t, 2)} · SLERP constant rate vs NLERP lag ${fmt(lagDeg, 1)}°`);
      addReadout(ctx, [
        ["SLERP Angle", `${Math.round((sAng * 180) / Math.PI)}°`, "var(--vec-svg-green)"],
        ["NLERP Angle", `${Math.round((nAng * 180) / Math.PI)}°`, "var(--vec-svg-coral)"],
        ["NLERP Drift", `${fmt(lagDeg, 2)}°`],
      ]);
    }

    if (EC?.rafLoop) {
      EC.rafLoop(ctx, (dt) => {
        if (!playing) return;
        t = (t + dt * 0.45) % 1;
        render();
      });
    }

    ctrlRow(ctx, [
      ctx.btn("⏯ Play SLERP", () => { playing = !playing; ctx.sfx.pop(); }, { primary: true, className: "vec-btn-mint" }),
      ctx.btn("Wide 150° Slewing", () => { ang0 = -1.3; ang1 = 1.3; ctx.sfx.whoosh(); render(); }, { className: "vec-btn-sky" }),
    ]);
    render();
  }

  S.registerUnit("vectors", "u8-vector-frontiers", [
    {
      id: "sailboat-tacking-apparent-wind",
      tier: "3-6",
      isExtra: true,
      icon: "⛵",
      title: "Case Study: Sailboat Apparent Wind",
      prompt: "Steer the sailboat heading against the true wind to feel the combined apparent wind arrow!",
      speech: {
        en: "Steer the sailboat arrow to feel how boat motion combines with true wind into apparent wind!",
        fr: "Dirige le voilier pour sentir comment vitesse du bateau et vent réel créent le vent apparent !",
        zh: "转动小帆船的航向箭头，感受船速和真风怎样组合成迎面吹来的视风！",
        yue: "轉動帆船航向箭嘴，感受船速同真風點樣組合成迎面吹嚟嘅視風！",
      },
      biggerIdea: {
        summary: "When you bike or sail forward into calm air, you feel a breeze in your face! Subtract your own forward arrow from the true wind arrow to find the apparent wind on the sail.",
        formula: "W_app = W_true − V_boat",
        note: "Relative velocity subtraction explains why iceboats and fast catamarans can sail faster than the true wind.",
      },
      mount: (ctx) => mountSailboatApparentWind(wrapCtx(ctx)),
    },
    {
      id: "truss-force-cremona",
      tier: "7-12",
      isExtra: true,
      icon: "🌉",
      title: "Case Study: Truss Cremona Forces",
      prompt: "Pull the bridge roof load F and watch tension and compression arrows balance in the Cremona polygon!",
      speech: {
        en: "Adjust the bridge roof load and watch tension and compression forces close the Cremona triangle!",
        fr: "Ajuste la charge du toit et observe compression et tension fermer le polygone de Cremona !",
        zh: "调整桥梁屋顶载荷，观察拉力和压力在克雷莫纳力多边形中完美闭合！",
        yue: "調校橋樑屋頂荷載，睇下拉力同壓力點樣喺克雷莫納力多邊形入面完美閉合！",
      },
      biggerIdea: {
        summary: "Every corner of a bridge truss stays motionless because the pushes and pulls meeting there add up to zero, drawing a closed force triangle!",
        formula: "F_load + F_left + F_right = (0, 0)",
        note: "Graphical Cremona force diagrams balance ΣF = 0 joint-by-joint across roof trusses and steel bridges.",
      },
      mount: (ctx) => mountTrussCremona(wrapCtx(ctx)),
    },
    {
      id: "word2vec-semantic-arithmetic",
      tier: "hs",
      isExtra: true,
      icon: "💬",
      title: "Frontier: Word2Vec Arithmetic",
      prompt: "Subtract Man and add Woman to King—watch the vector parallelogram land right on Queen!",
      speech: {
        en: "Add and subtract semantic word arrows to see King minus Man plus Woman land near Queen!",
        fr: "Additionne et soustrais des vecteurs de mots pour voir Roi moins Homme plus Femme donner Reine !",
        zh: "对词向量做加减法，看看国王减去男人加上女人怎样落在王后旁边！",
        yue: "對詞向量做加減法，睇下國王減去男人加上女人點樣落喺王后隔離！",
      },
      biggerIdea: {
        summary: "Language models turn words into arrows where relationships like gender or capitals point in consistent parallel directions!",
        formula: "v(King) − v(Man) + v(Woman) ≈ v(Queen)",
        note: "Distributional word embeddings encode analogical offsets as approximate vector translations in ℝ^d.",
      },
      mount: (ctx) => mountWord2VecArithmetic(wrapCtx(ctx)),
    },
    {
      id: "graphics-phong-shading",
      tier: "hs",
      isExtra: true,
      icon: "💡",
      title: "Case Study: Phong 3D Shading",
      prompt: "Drag the 3D light arrow L around the sphere to sweep diffuse shadows and glossy specular shine!",
      speech: {
        en: "Drag the light vector around the 3D sphere and watch dot products shade every pixel live!",
        fr: "Déplace le vecteur lumière autour de la sphère 3D pour voir les produits scalaires éclairer chaque pixel !",
        zh: "在三维球体周围拖动光线向量 L，实时观察点积怎样渲染漫反射与高光！",
        yue: "喺三維球體周圍拉動光線向量 L，實時睇下點積點樣渲染漫反射同高光！",
      },
      biggerIdea: {
        summary: "Every bright pixel in a 3D game checks two dot products: N·L tells how directly light hits the surface, while N·H adds the glossy hotspot!",
        formula: "I = k_a + k_d max(0, N·L) + k_s max(0, N·H)^p",
        note: "Blinn-Phong shading uses the halfway unit vector H = normalize(L + V) to compute glossy reflections fast.",
      },
      mount: (ctx) => mountPhongShading(wrapCtx(ctx)),
    },
    {
      id: "robotic-6dof-jacobian-wrench",
      tier: "ug",
      isExtra: true,
      icon: "🦾",
      title: "Case Study: Robot Arm Jacobian",
      prompt: "Drag the robot wrist toward full extension to watch its manipulability ellipsoid flatten!",
      speech: {
        en: "Drag the robot wrist toward full reach and watch the Jacobian velocity ellipse flatten at singularity!",
        fr: "Tire le poignet du robot vers l'extension complète pour voir l'ellipsoïde jacobien s'aplatir !",
        zh: "把机械臂末端拖向伸直边界，观察雅可比速度椭球怎样压扁进入奇异位形！",
        yue: "將機械臂末端拖去伸直邊界，睇下雅可比速度橢球點樣壓扁進入奇異位形！",
      },
      biggerIdea: {
        summary: "At a comfortable elbow bend, a robot wrist glides smoothly in all directions. Straighten the arm out and its velocity ellipse squashes flat—it loses radial speed!",
        formula: "v = J(q) q̇,   τ = J(q)ᵀ F",
        note: "Kinematic singularities occur where det(J(q)) = 0, collapsing velocity manipulability along the arm axis.",
      },
      mount: (ctx) => mountRobotJacobian(wrapCtx(ctx)),
    },
    {
      id: "quantum-bloch-spin-vectors",
      tier: "ms",
      isExtra: true,
      icon: "⚛️",
      title: "Frontier: Quantum Bloch Spin",
      prompt: "Drag the Bloch arrow (θ, φ) and apply X, Y, Z, H gates to steer qubit probabilities!",
      speech: {
        en: "Rotate the quantum spin vector on the Bloch sphere and apply Pauli and Hadamard gates!",
        fr: "Fais pivoter le vecteur de spin sur la sphère de Bloch et applique les portes X, Y, Z et Hadamard !",
        zh: "在布洛赫球面上拖动量子自旋向量，并用 X、Y、Z 和阿达玛门改变测量概率！",
        yue: "喺布洛赫球面上面拉動量子自旋向量，並用 X、Y、Z 同 Hadamard 門改變測量概率！",
      },
      biggerIdea: {
        summary: "A single qubit state lives as a 3D unit arrow on the Bloch sphere: North Pole is |0⟩, South Pole is |1⟩, and the equator holds equal 50-50 superpositions!",
        formula: "|ψ⟩ = cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩",
        note: "Single-qubit unitary gates in SU(2) correspond to rigid 3D rotations of the Bloch vector.",
      },
      mount: (ctx) => mountQuantumBlochSpin(wrapCtx(ctx)),
    },
    {
      id: "challenge-ill-conditioned-basis",
      tier: "ms",
      isExtra: true,
      icon: "🏆",
      title: "Challenge: Beat Ill-Conditioning",
      prompt: "Rotate b₂ away from b₁ until the matrix condition number κ(A) drops to ≤ 1.50!",
      speech: {
        en: "Rotate the second basis arrow away from the first until condition number kappa drops below 1.5!",
        fr: "Écarte le deuxième vecteur de base jusqu'à faire baisser le nombre de conditionnement sous 1.5 !",
        zh: "把第二个基向量转离第一个基向量，直到条件数 κ 降到 1.5 以下击败病态矩阵！",
        yue: "將第二個基向量轉離第一個基向量，直到條件數 κ 跌到 1.5 以下擊敗病態矩陣！",
      },
      biggerIdea: {
        summary: "Two nearly parallel basis arrows force huge cancelling coordinates just to reach nearby targets—making tiny noise explode! Make them orthogonal to drop κ(A) to 1.",
        formula: "κ(A) = σ_max(A) / σ_min(A) ≥ 1",
        note: "Well-conditioned orthogonal bases minimize numerical amplification of floating-point and measurement errors.",
      },
      mount: (ctx) => mountIllConditionedBasis(wrapCtx(ctx)),
    },
    {
      id: "fluid-vortex-biot-savart",
      tier: "phd",
      isExtra: true,
      icon: "🌪️",
      title: "Frontier: Biot-Savart Vortex Plumes",
      prompt: "Drag two vortex cores and flip circulation Γ₂ to watch fluid tracers orbit or jet as a dipole!",
      speech: {
        en: "Drag two point vortices and flip circulation signs to watch Biot-Savart fluid plumes swirl!",
        fr: "Déplace deux tourbillons et inverse leur circulation pour observer l'écoulement de Biot-Savart !",
        zh: "拖动两个点涡旋并切换环量符号，观察毕奥-萨伐尔定律诱导的流体示踪粒子羽流！",
        yue: "拉動兩個點渦旋同切換環量符號，睇下畢奧-薩伐爾定律誘導出嚟嘅流體粒子羽流！",
      },
      biggerIdea: {
        summary: "Each spinning vortex induces a perpendicular 1/r velocity swirl everywhere around it—same-sign pairs dance in circles, while opposite-sign dipoles race forward!",
        formula: "u(x) = Σ (Γᵢ / 2π rᵢ²) (−Δyᵢ, Δxᵢ)",
        note: "Point-vortex Biot-Savart dynamics preserve Hamiltonian impulse and angular momentum in inviscid 2D Euler flow.",
      },
      mount: (ctx) => mountBiotSavartVortices(wrapCtx(ctx)),
    },
    {
      id: "satellite-quaternion-slerp",
      tier: "phd",
      isExtra: true,
      icon: "🛰️",
      title: "Case Study: Satellite SLERP",
      prompt: "Scrub t from q₀ to q₁ to compare constant-speed SLERP against drifting NLERP!",
      speech: {
        en: "Scrub interpolation t from q0 to q1 and compare steady spherical SLERP against warped NLERP!",
        fr: "Fais glisser t entre q0 et q1 pour comparer la vitesse constante de SLERP face à NLERP !",
        zh: "拖动插值参数 t 从 q0 到 q1，比较匀速的球面线性插值 SLERP 与存在速度漂移的 NLERP！",
        yue: "拉動插值參數 t 由 q0 去 q1，比較勻速球面線性插值 SLERP 同有速度漂移嘅 NLERP！",
      },
      biggerIdea: {
        summary: "Straight-line interpolation cuts a chord inside the unit sphere, speeding up in the middle! SLERP walks the curved great-circle arc at rock-steady angular speed.",
        formula: "SLERP(q₀, q₁, t) = [sin((1−t)Ω) q₀ + sin(tΩ) q₁] / sin Ω",
        note: "Spherical linear interpolation traces minimal geodesics on SU(2) / SO(3) with constant angular velocity.",
      },
      mount: (ctx) => mountSatelliteSlerp(wrapCtx(ctx)),
    },
  ]);
})();
