/* Unit 2 (Ages 7–12): Forces, Trusses, Beams, Arches & Spillways (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyCivilKit;
  const { clamp, lerp, safeDiv, fmt, solveLinear, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout, svgBtn } = K;

  // 2.1: Tension vs Compression Members
  function mountTensionCompression(ctx) {
    const svg = ctx.svg("Two-bar pin-jointed bracket showing tension and compression", "0 0 640 400");
    ctx.stage.append(svg);

    const ax = 136, ay = 104;
    const bx = 136, by = 304;
    let cx = 420, cy = 204;
    let loadDir = "down"; // "down" | "up" | "pull"
    let loadMag = 60; // kN

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 96, y: 66, width: 40, height: 276, rx: 6, fill: "var(--civ-svg-slate)" });

    const barLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const nodeHandle = ctx.handle(svg, cx, cy, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "C",
      pulse: true,
      attrs: { "aria-label": "Drag pin joint C to change member angles" },
      onDrag: {
        onMove(x, y) {
          cx = clamp(x, 220, 540);
          cy = clamp(y, 88, 322);
          render();
        },
      },
    });

    function render() {
      barLayer.replaceChildren();
      labelLayer.replaceChildren();

      // Unit vectors from C to A and C to B (positive axial N pulls C toward wall => Tension!)
      const lAC = Math.hypot(ax - cx, ay - cy);
      const lBC = Math.hypot(bx - cx, by - cy);
      const uAC = [(ax - cx) / lAC, (ay - cy) / lAC];
      const uBC = [(bx - cx) / lBC, (by - cy) / lBC];

      // External force vector at C (SVG coords: +x right, +y down)
      const Fx = loadDir === "pull" ? loadMag : 0;
      const Fy = loadDir === "down" ? loadMag : loadDir === "up" ? -loadMag : 0;

      // Equilibrium: N_AC * uAC + N_BC * uBC + F = 0  =>  [uAC, uBC] * [N_AC, N_BC] = -F
      const [nAC, nBC] = solveLinear(
        [
          [uAC[0], uBC[0]],
          [uAC[1], uBC[1]],
        ],
        [-Fx, -Fy],
      );

      const drawBar = (x1, y1, x2, y2, force, name) => {
        const isTen = force > 0.5;
        const isComp = force < -0.5;
        const col = isTen ? "var(--civ-svg-amber)" : isComp ? "var(--civ-svg-blue)" : "var(--civ-svg-muted)";
        const w = clamp(5 + Math.abs(force) * 0.08, 5, 16);
        ctx.shape(barLayer, "line", { x1, y1, x2, y2, stroke: col, "stroke-width": w, "stroke-linecap": "round" });
        const mx = (x1 + x2) * 0.5;
        const my = (y1 + y2) * 0.5;
        const tag = isTen ? `${name}: +${force.toFixed(0)} kN (T)` : isComp ? `${name}: ${force.toFixed(0)} kN (C)` : `${name}: 0 kN`;
        callout(ctx, labelLayer, mx, my - 18, tag, { fontSize: 11.5, color: col });
      };

      drawBar(ax, ay, cx, cy, nAC, "AC");
      drawBar(bx, by, cx, cy, nBC, "BC");

      // Wall pins
      ctx.shape(barLayer, "circle", { cx: ax, cy: ay, r: 8, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-ink)", "stroke-width": 2.5 });
      ctx.shape(barLayer, "circle", { cx: bx, cy: by, r: 8, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-ink)", "stroke-width": 2.5 });

      // Load vector arrow
      const arrowLen = 58;
      const ex = cx + (Fx !== 0 ? arrowLen : 0);
      const ey = cy + (Fy > 0 ? arrowLen : Fy < 0 ? -arrowLen : 0);
      drawArrow(ctx, labelLayer, cx, cy, ex, ey, "var(--civ-svg-coral)", { width: 5 });
      callout(ctx, labelLayer, ex, ey + (Fy >= 0 ? 18 : -18), `Load ${loadMag} kN`, { fontSize: 11.5, color: "var(--civ-svg-coral)" });

      moveHandle(nodeHandle, cx, cy);

      addReadout(ctx, [
        ["Top Bar AC", `${nAC >= 0 ? "+" : ""}${nAC.toFixed(1)} kN (${nAC > 0.5 ? "Tension" : nAC < -0.5 ? "Compression" : "Zero"})`, nAC > 0.5 ? "var(--civ-svg-amber)" : "var(--civ-svg-blue)"],
        ["Bottom Bar BC", `${nBC >= 0 ? "+" : ""}${nBC.toFixed(1)} kN (${nBC > 0.5 ? "Tension" : nBC < -0.5 ? "Compression" : "Zero"})`, nBC > 0.5 ? "var(--civ-svg-amber)" : "var(--civ-svg-blue)"],
        ["Load Direction", loadDir === "down" ? "Down ↓" : loadDir === "up" ? "Up ↑" : "Pull Right →"],
      ]);
      ctx.status("↔️ Orange = Tension (pulled taut) · Blue = Compression (squeezed)!", "good");
    }

    const dirChips = ctx.chipGroup(
      [
        { value: "down", label: "Load ↓" },
        { value: "up", label: "Load ↑" },
        { value: "pull", label: "Pull →" },
      ],
      "down",
      (v) => {
        loadDir = v;
        render();
      },
    );
    ctrlRow(ctx, [dirChips]);
    render();
  }

  // 2.2 (Preserved): Warren / Pratt Truss Bridge Builder
  function mountTrussBridge(ctx) {
    const svg = ctx.svg("Warren and Pratt truss bridge triangulation simulator", "0 0 640 400");
    ctx.stage.append(svg);

    const BAYS = 4;
    let braced = [true, false, false, true];
    let trussStyle = "warren"; // "warren" | "pratt"
    let driving = false;
    let truckX = 68;
    let collapsedBay = -1;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 20, y: 268, width: 95, height: 112, fill: "var(--civ-svg-slate)" });
    ctx.shape(svg, "rect", { x: 525, y: 268, width: 95, height: 112, fill: "var(--civ-svg-slate)" });
    ctx.shape(svg, "rect", { x: 115, y: 332, width: 410, height: 48, fill: "var(--civ-svg-water)", opacity: 0.45 });

    const bridgeLayer = ctx.shape(svg, "g", {});
    const truckG = ctx.shape(svg, "g", { "pointer-events": "none" });
    ctx.shape(truckG, "rect", { x: -34, y: -32, width: 52, height: 24, rx: 4, fill: "#d97706", stroke: "#0f172a", "stroke-width": 2 });
    ctx.shape(truckG, "rect", { x: 18, y: -24, width: 18, height: 16, rx: 3, fill: "#be123c", stroke: "#0f172a", "stroke-width": 2 });
    ctx.shape(truckG, "circle", { cx: -20, cy: -6, r: 7, fill: "#0f172a" });
    ctx.shape(truckG, "circle", { cx: 22, cy: -6, r: 7, fill: "#0f172a" });

    const x0 = 115, bayW = 102.5, deckY = 268, topY = 178;

    function diagEndPoints(i, bx, shearX, sag) {
      if (trussStyle === "warren") {
        return i % 2 === 0
          ? [bx, deckY + sag, bx + bayW + shearX, topY + sag]
          : [bx + bayW, deckY + sag, bx + shearX, topY + sag];
      }
      // Pratt: diagonals slope down toward center
      return i < 2
        ? [bx + shearX, topY + sag, bx + bayW, deckY + sag]
        : [bx, deckY + sag, bx + bayW + shearX, topY + sag];
    }

    function render() {
      bridgeLayer.replaceChildren();
      const curBay = clamp(Math.floor((truckX - x0) / bayW), 0, BAYS - 1);
      const truckOnBridge = truckX >= x0 && truckX <= x0 + BAYS * bayW;

      for (let i = 0; i < BAYS; i++) {
        const bx = x0 + i * bayW;
        const sag = collapsedBay === i ? 48 : truckOnBridge && curBay === i && !braced[i] ? 32 : 0;
        const shearX = sag * 0.55;
        const g = svgBtn(ctx, bridgeLayer, `Toggle diagonal brace in bay ${i + 1}`, () => {
          if (driving) return;
          braced[i] = !braced[i];
          collapsedBay = -1;
          truckX = 68;
          ctx.sfx.pop();
          render();
        });

        ctx.shape(g, "rect", {
          x: bx,
          y: topY,
          width: bayW,
          height: deckY - topY,
          fill: braced[i] ? "var(--civ-svg-green-soft)" : "var(--civ-svg-coral-soft)",
        });
        ctx.shape(g, "line", { x1: bx + shearX, y1: topY + sag, x2: bx + bayW + shearX, y2: topY + sag, stroke: "var(--civ-svg-slate)", "stroke-width": 6 });
        ctx.shape(g, "line", { x1: bx, y1: deckY + sag, x2: bx + bayW, y2: deckY + sag, stroke: "var(--civ-svg-ink)", "stroke-width": 8 });
        ctx.shape(g, "line", { x1: bx, y1: deckY + sag, x2: bx + shearX, y2: topY + sag, stroke: "var(--civ-svg-slate)", "stroke-width": 5 });
        ctx.shape(g, "line", { x1: bx + bayW, y1: deckY + sag, x2: bx + bayW + shearX, y2: topY + sag, stroke: "var(--civ-svg-slate)", "stroke-width": 5 });

        const [dx1, dy1, dx2, dy2] = diagEndPoints(i, bx, shearX, sag);
        if (braced[i]) {
          const activeLoad = truckOnBridge && curBay === i;
          const diagCol = activeLoad ? "var(--civ-svg-blue)" : "var(--civ-svg-green)";
          ctx.shape(g, "line", { x1: dx1, y1: dy1, x2: dx2, y2: dy2, stroke: diagCol, "stroke-width": 5.5, "stroke-linecap": "round" });
        } else {
          ctx.shape(g, "line", { x1: dx1, y1: dy1, x2: dx2, y2: dy2, stroke: "var(--civ-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "6 5" });
          callout(ctx, g, bx + bayW / 2, (topY + deckY) / 2, "+ Brace", { fontSize: 11.5, color: "var(--civ-svg-coral)" });
        }
      }

      const truckSag = collapsedBay >= 0 ? 46 : 0;
      truckG.setAttribute("transform", `translate(${truckX.toFixed(1)}, ${(deckY + truckSag).toFixed(1)}) rotate(${collapsedBay >= 0 ? 18 : 0})`);

      const count = braced.filter(Boolean).length;
      addReadout(ctx, [
        ["Truss Type", trussStyle === "warren" ? "Warren (△▽△)" : "Pratt (Tension Diag)"],
        ["Braced Bays", `${count} / ${BAYS}`, count === BAYS ? "var(--civ-svg-green)" : "var(--civ-svg-amber)"],
        ["Rigid Triangles", `${count * 2}`],
        ["Status", collapsedBay >= 0 ? "SHEAR COLLAPSE" : count === BAYS ? "Bridge Rigid" : "Needs Bracing"],
      ]);

      if (collapsedBay >= 0) ctx.status(`💥 Bay ${collapsedBay + 1} sheared! Tap the dashed bay to add a diagonal brace.`, "danger");
      else if (truckX >= 555) ctx.status("🚚 Safe crossing! Every bay had rigid triangles!", "good");
      else if (count === BAYS) ctx.status("✅ All 4 bays triangulated — tap Drive Truck!", "good");
      else ctx.status(`⚠️ ${BAYS - count} unbraced bay(s) will shear — tap bays to brace!`, "warn");
    }

    let raf = 0;
    const loop = () => {
      if (driving) {
        truckX += 3.2;
        const bay = Math.floor((truckX - x0) / bayW);
        if (bay >= 0 && bay < BAYS && !braced[bay]) {
          collapsedBay = bay;
          driving = false;
          ctx.sfx.boing();
        } else if (truckX >= 565) {
          driving = false;
          ctx.sfx.win();
        }
        render();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    ctx.onCleanup(() => cancelAnimationFrame(raf));

    const styleChips = ctx.chipGroup(
      [
        { value: "warren", label: "Warren" },
        { value: "pratt", label: "Pratt" },
      ],
      "warren",
      (v) => {
        trussStyle = v;
        render();
      },
    );
    const driveBtn = ctx.btn("🚚 Drive Truck", () => {
      collapsedBay = -1;
      truckX = 68;
      driving = true;
      ctx.sfx.whoosh();
      render();
    }, { primary: true });
    const resetBtn = ctx.btn("Reset Span", () => {
      driving = false;
      collapsedBay = -1;
      truckX = 68;
      braced = [true, false, false, true];
      ctx.sfx.pop();
      render();
    });
    ctrlRow(ctx, [styleChips]);
    ctrlRow(ctx, [driveBtn, resetBtn]);
    render();
  }

  // 2.3 (Preserved): Beam Bending & I-Beam
  function mountBeamBending(ctx) {
    const svg = ctx.svg("Beam bending and cross section stiffness simulator", "0 0 640 400");
    ctx.stage.append(svg);

    const SHAPES = {
      plank: { name: "Flat Plank", I: 1.0, hPx: 18 },
      tall: { name: "Tall Box", I: 4.5, hPx: 42 },
      ibeam: { name: "Steel I-Beam", I: 8.2, hPx: 46 },
    };
    let shapeKey = "plank";
    let loadX = 320;
    let loadP = 50;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "polygon", { points: "90,224 72,256 108,256", fill: "var(--civ-svg-slate)" });
    ctx.shape(svg, "polygon", { points: "550,224 532,256 568,256", fill: "var(--civ-svg-slate)" });

    const topZone = ctx.shape(svg, "path", { fill: "#0369a1", "fill-opacity": 0.88 });
    const botZone = ctx.shape(svg, "path", { fill: "#c2410c", "fill-opacity": 0.88 });
    const neutralLine = ctx.shape(svg, "path", { fill: "none", stroke: "#ffffff", "stroke-width": 2, "stroke-dasharray": "6 4" });
    const loadLine = ctx.shape(svg, "line", { stroke: "var(--civ-svg-coral)", "stroke-width": 5, "stroke-linecap": "round" });
    const loadTri = ctx.shape(svg, "polygon", { fill: "var(--civ-svg-coral)" });

    // Cross-section preview box
    ctx.shape(svg, "rect", { x: 472, y: 34, width: 132, height: 108, rx: 12, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "text", { x: 538, y: 52, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800 }, "Cross Section");
    const secPreview = ctx.shape(svg, "g", { "pointer-events": "none" });

    const loadHandle = ctx.handle(svg, loadX, 120, {
      color: "#be123c",
      r: 13,
      hitR: 28,
      label: "↓",
      pulse: true,
      attrs: { "aria-label": "Drag beam load position and magnitude" },
      onDrag: {
        onMove(x, y) {
          loadX = clamp(x, 140, 500);
          loadP = Math.round(clamp((200 - y) * 0.7, 20, 90));
          render();
        },
      },
    });

    function render() {
      const sh = SHAPES[shapeKey];
      const L = 460;
      const a = loadX - 90;
      const b = 550 - loadX;
      const maxDefl = clamp(((loadP * a * a * b * b) / (sh.I * 1.1e11)) * 32, 0, 70);
      const deflAt = (x) => {
        const u = x - 90;
        if (u <= 0 || u >= L) return 0;
        const raw =
          u <= a
            ? (b * u * (L * L - b * b - u * u)) / (6 * L)
            : (a * (L - u) * (L * L - a * a - (L - u) * (L - u))) / (6 * L);
        const rawAtA = (a * a * b * b) / (3 * L);
        return maxDefl * (raw / Math.max(1, rawAtA));
      };

      const hh = sh.hPx / 2;
      const ptsTop = [], ptsMid = [], ptsBot = [];
      for (let x = 90; x <= 550; x += 15) {
        const y0 = 200 + deflAt(x);
        ptsTop.push([x, y0 - hh]);
        ptsMid.push([x, y0]);
        ptsBot.push([x, y0 + hh]);
      }
      const toStr = (arr) => arr.map((p, i) => `${i === 0 ? "M" : "L"} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");
      const revStr = (arr) => [...arr].reverse().map((p) => `L ${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" ");

      topZone.setAttribute("d", `${toStr(ptsTop)} ${revStr(ptsMid)} Z`);
      botZone.setAttribute("d", `${toStr(ptsMid)} ${revStr(ptsBot)} Z`);
      neutralLine.setAttribute("d", toStr(ptsMid));

      const yBeam = 200 + deflAt(loadX) - hh;
      const hy = clamp(200 - loadP / 0.7, 52, 175);
      loadLine.setAttribute("x1", loadX);
      loadLine.setAttribute("y1", hy);
      loadLine.setAttribute("x2", loadX);
      loadLine.setAttribute("y2", Math.max(hy + 8, yBeam - 6));
      loadTri.setAttribute("points", `${loadX},${yBeam - 2} ${loadX - 8},${yBeam - 16} ${loadX + 8},${yBeam - 16}`);
      moveHandle(loadHandle, loadX, hy);

      secPreview.replaceChildren();
      if (shapeKey === "plank") {
        ctx.shape(secPreview, "rect", { x: 503, y: 88, width: 70, height: 18, rx: 3, fill: "#b45309", stroke: "#0f172a", "stroke-width": 2 });
      } else if (shapeKey === "tall") {
        ctx.shape(secPreview, "rect", { x: 525, y: 64, width: 26, height: 64, rx: 3, fill: "#b45309", stroke: "#0f172a", "stroke-width": 2 });
      } else {
        ctx.shape(secPreview, "path", {
          d: "M 510 64 H 566 V 75 H 545 V 117 H 566 V 128 H 510 V 117 H 531 V 75 H 510 Z",
          fill: "#0369a1",
          stroke: "#0f172a",
          "stroke-width": 2,
        });
      }

      const deflMm = (maxDefl * 0.85).toFixed(1);
      addReadout(ctx, [
        ["Section", sh.name],
        ["Stiffness (I)", `${sh.I.toFixed(1)}×`, "var(--civ-svg-blue)"],
        ["Load P", `${loadP} kN`],
        ["Deflection δ", `${deflMm} mm`, Number(deflMm) > 22 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(`📏 ${sh.name} (${sh.I.toFixed(1)}× stiffer) · Blue = Compression, Orange = Tension`, Number(deflMm) > 22 ? "warn" : "good");
    }

    const shapeChips = ctx.chipGroup(
      [
        { value: "plank", label: "Flat Plank (1×)" },
        { value: "tall", label: "Tall Box (4.5×)" },
        { value: "ibeam", label: "I-Beam (8.2×)" },
      ],
      "plank",
      (v) => {
        shapeKey = v;
        render();
      },
    );
    ctrlRow(ctx, [shapeChips]);
    render();
  }

  // 2.4: Suspension Cable Parabola vs Arch
  function mountSuspensionParabolaArch(ctx) {
    const svg = ctx.svg("Parabolic suspension cable vs compression arch thrust simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let mode = "cable"; // "cable" | "arch"
    let sagM = 14; // 4..26 m
    const L_m = 100;
    const w_kNm = 40;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const curveLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const deckY = 250;
    const xL = 96, xR = 544;
    const pxPerM = 4.6;

    const sagHandle = ctx.handle(svg, 320, 180, {
      color: "#9a4708",
      r: 13,
      hitR: 26,
      label: "h",
      pulse: true,
      attrs: { "aria-label": "Drag mid-span cable sag or arch crown height" },
      onDrag: {
        onMove(_x, y) {
          if (mode === "cable") {
            sagM = clamp((y - 95) / pxPerM, 4, 26);
          } else {
            sagM = clamp((deckY - y) / pxPerM, 4, 26);
          }
          render();
        },
      },
    });

    function render() {
      curveLayer.replaceChildren();
      labelLayer.replaceChildren();

      const hPx = sagM * pxPerM;
      const isCable = mode === "cable";
      const anchorY = isCable ? 95 : deckY;
      const midY = isCable ? anchorY + hPx : deckY - hPx;

      // Towers or Abutments
      if (isCable) {
        ctx.shape(curveLayer, "rect", { x: xL - 10, y: anchorY, width: 20, height: deckY - anchorY + 28, rx: 4, fill: "var(--civ-svg-slate)" });
        ctx.shape(curveLayer, "rect", { x: xR - 10, y: anchorY, width: 20, height: deckY - anchorY + 28, rx: 4, fill: "var(--civ-svg-slate)" });
      } else {
        ctx.shape(curveLayer, "rect", { x: xL - 28, y: deckY - 8, width: 38, height: 64, rx: 4, fill: "var(--civ-svg-slate)" });
        ctx.shape(curveLayer, "rect", { x: xR - 10, y: deckY - 8, width: 38, height: 64, rx: 4, fill: "var(--civ-svg-slate)" });
      }

      // Deck
      ctx.shape(curveLayer, "line", { x1: xL - 32, y1: deckY, x2: xR + 32, y2: deckY, stroke: "var(--civ-svg-ink)", "stroke-width": 8, "stroke-linecap": "round" });

      // Parabolic curve + vertical hangers/spandrels
      const pts = [];
      for (let i = 0; i <= 28; i++) {
        const u = i / 28;
        const x = lerp(xL, xR, u);
        const s = 4 * u * (1 - u);
        const y = isCable ? anchorY + hPx * s : deckY - hPx * s;
        pts.push([x, y]);
        if (i % 2 === 1 && i > 0 && i < 28) {
          ctx.shape(curveLayer, "line", {
            x1: x,
            y1: y,
            x2: x,
            y2: deckY,
            stroke: isCable ? "var(--civ-svg-amber)" : "var(--civ-svg-blue)",
            "stroke-width": 2.4,
          });
        }
      }

      ctx.shape(curveLayer, "path", {
        d: pathFromPoints(pts),
        fill: "none",
        stroke: isCable ? "var(--civ-svg-amber)" : "var(--civ-svg-blue)",
        "stroke-width": 6,
        "stroke-linecap": "round",
      });

      // Physics: H = w L^2 / (8 h)
      const H = (w_kNm * L_m * L_m) / (8 * sagM);
      const V = (w_kNm * L_m) / 2;
      const Tmax = Math.hypot(H, V);

      // Horizontal thrust arrows
      const arrowLen = clamp(H / 120, 18, 72);
      if (isCable) {
        drawArrow(ctx, labelLayer, xL, anchorY, xL - arrowLen, anchorY, "var(--civ-svg-amber)", { width: 4 });
        drawArrow(ctx, labelLayer, xR, anchorY, xR + arrowLen, anchorY, "var(--civ-svg-amber)", { width: 4 });
      } else {
        drawArrow(ctx, labelLayer, xL, deckY + 26, xL - arrowLen, deckY + 26, "var(--civ-svg-blue)", { width: 4 });
        drawArrow(ctx, labelLayer, xR, deckY + 26, xR + arrowLen, deckY + 26, "var(--civ-svg-blue)", { width: 4 });
      }

      callout(ctx, labelLayer, 320, 56, `${isCable ? "Cable Tension" : "Arch Compression"} · H = ${H.toFixed(0)} kN`, { fontSize: 12.5 });
      moveHandle(sagHandle, 320, midY);

      addReadout(ctx, [
        ["Form", isCable ? "Parabolic Cable (Tension)" : "Parabolic Arch (Compression)"],
        ["Sag / Rise h", `${sagM.toFixed(1)} m (L=${L_m} m)`],
        ["Horiz. Thrust H", `${H.toFixed(0)} kN`, H > 4500 ? "var(--civ-svg-coral)" : "var(--civ-svg-blue)"],
        ["Peak Axial Force", `${Tmax.toFixed(0)} kN`],
      ]);
      ctx.status(sagM < 8 ? "⚠️ Shallow curve! Horizontal thrust H skyrockets when h is tiny!" : `🌉 Smooth parabola · H = wL²/(8h) = ${H.toFixed(0)} kN`, sagM < 8 ? "warn" : "good");
    }

    const modeChips = ctx.chipGroup(
      [
        { value: "cable", label: "Suspension Cable" },
        { value: "arch", label: "Parabolic Arch" },
      ],
      "cable",
      (v) => {
        mode = v;
        render();
      },
    );
    ctrlRow(ctx, [modeChips]);
    render();
  }

  // 2.5: Soil Bearing Pressure Pads (2:1 Stress Bulbs)
  function mountSoilBearingPads(ctx) {
    const svg = ctx.svg("Two footing pads showing 2:1 soil stress bulb overlap", "0 0 640 400");
    ctx.stage.append(svg);

    let padW_m = 2.0; // 1.0 .. 4.0 m
    let spacingM = 5.0; // 2.5 .. 8.0 m
    const loadP = 480; // kN per column
    const groundY = 148;
    const pxPerM = 46;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 20, y: groundY, width: 600, height: 232, rx: 10, fill: "var(--civ-svg-soil)", opacity: 0.35 });
    ctx.shape(svg, "line", { x1: 20, y1: groundY, x2: 620, y2: groundY, stroke: "var(--civ-svg-ink)", "stroke-width": 2.5 });

    const bulbLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const spaceHandle = ctx.handle(svg, 320 + (spacingM / 2) * pxPerM, 100, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "S",
      pulse: true,
      attrs: { "aria-label": "Drag column spacing S" },
      onDrag: {
        onMove(x) {
          spacingM = clamp(((x - 320) * 2) / pxPerM, 2.4, 8.6);
          render();
        },
      },
    });
    const widthHandle = ctx.handle(svg, 320 - (spacingM / 2) * pxPerM - (padW_m / 2) * pxPerM, groundY, {
      color: "#9a4708",
      r: 11,
      hitR: 25,
      label: "B",
      attrs: { "aria-label": "Drag footing width B" },
      onDrag: {
        onMove(x) {
          const leftCenter = 320 - (spacingM / 2) * pxPerM;
          padW_m = clamp(((leftCenter - x) * 2) / pxPerM, 1.0, 4.0);
          render();
        },
      },
    });

    function render() {
      bulbLayer.replaceChildren();
      labelLayer.replaceChildren();

      const c1 = 320 - (spacingM / 2) * pxPerM;
      const c2 = 320 + (spacingM / 2) * pxPerM;
      const bPx = padW_m * pxPerM;
      const zEval = 2.0; // m depth
      const zPx = zEval * pxPerM;

      // 2:1 distribution zones (1 horizontal for every 2 vertical)
      for (const cx of [c1, c2]) {
        const halfTop = bPx / 2;
        const halfBot = (padW_m + zEval) * pxPerM * 0.5;
        ctx.shape(bulbLayer, "polygon", {
          points: `${cx - halfTop},${groundY} ${cx + halfTop},${groundY} ${cx + halfBot},${groundY + zPx * 1.4} ${cx - halfBot},${groundY + zPx * 1.4}`,
          fill: "var(--civ-svg-amber)",
          opacity: 0.3,
          stroke: "var(--civ-svg-amber)",
          "stroke-width": 1.8,
          "stroke-dasharray": "5 4",
        });
        ctx.shape(bulbLayer, "rect", { x: cx - 10, y: 66, width: 20, height: groundY - 78, rx: 3, fill: "var(--civ-svg-slate)" });
        ctx.shape(bulbLayer, "rect", { x: cx - halfTop, y: groundY - 14, width: bPx, height: 18, rx: 4, fill: "var(--civ-svg-concrete)", stroke: "var(--civ-svg-concrete-stroke)", "stroke-width": 2.2 });
      }

      const qContact = loadP / (padW_m * padW_m);
      const qAtZ = loadP / Math.pow(padW_m + zEval, 2);
      const overlap = spacingM < padW_m + zEval;
      const qMidPeak = overlap ? 2 * qAtZ : qAtZ;
      const safe = qContact <= 180 && qMidPeak <= 120;

      if (overlap) {
        ctx.shape(bulbLayer, "circle", { cx: 320, cy: groundY + zPx, r: 22, fill: "var(--civ-svg-coral)", opacity: 0.5 });
        callout(ctx, labelLayer, 320, groundY + zPx + 38, "Stress Bulbs Overlap!", { fontSize: 12, color: "var(--civ-svg-coral)" });
      }
      ctx.shape(bulbLayer, "line", { x1: 30, y1: groundY + zPx, x2: 610, y2: groundY + zPx, stroke: "var(--civ-svg-blue)", "stroke-width": 1.8, "stroke-dasharray": "4 4" });
      callout(ctx, labelLayer, 88, groundY + zPx - 14, `z = ${zEval} m`, { fontSize: 11 });

      moveHandle(spaceHandle, c2, 100);
      moveHandle(widthHandle, c1 - bPx / 2, groundY);

      addReadout(ctx, [
        ["Pad Width B", `${padW_m.toFixed(1)} m (${(padW_m * padW_m).toFixed(1)} m²)`],
        ["Spacing S", `${spacingM.toFixed(1)} m`],
        ["Contact q₀", `${qContact.toFixed(0)} kPa`, qContact > 180 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
        ["Depth 2m Peak", `${qMidPeak.toFixed(0)} kPa`, qMidPeak > 120 ? "var(--civ-svg-coral)" : "var(--civ-svg-green)"],
      ]);
      ctx.status(safe ? "🧱 Pads wide & spaced cleanly — soil stress stays below 120 kPa!" : "⚠️ Overloaded or overlapping stress bulbs! Widen B or increase spacing S!", safe ? "good" : "warn");
    }

    const optBtn = ctx.btn("Auto-Space Safe Pads", () => {
      padW_m = 2.4;
      spacingM = 5.4;
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [optBtn]);
    render();
  }

  // 2.6: Open-Channel Spillway Flow & Hydraulic Jump
  function mountSpillwayFlow(ctx) {
    const svg = ctx.svg("Open-channel sluice spillway and hydraulic jump simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let gateY1 = 0.55; // m (0.25 .. 1.6 m)
    let tailY = 1.8; // m (0.9 .. 2.7 m)
    const qUnit = 4.2; // m^2/s unit discharge

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const bedY = 326;
    ctx.shape(svg, "rect", { x: 20, y: bedY, width: 600, height: 54, rx: 8, fill: "var(--civ-svg-slate)" });

    const waterLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const gateX = 210;
    const pxPerM = 56;

    const gateHandle = ctx.handle(svg, gateX, bedY - gateY1 * pxPerM, {
      color: "#9a4708",
      r: 12,
      hitR: 25,
      label: "y₁",
      pulse: true,
      attrs: { "aria-label": "Drag sluice gate opening y1" },
      onDrag: {
        onMove(_x, y) {
          gateY1 = clamp((bedY - y) / pxPerM, 0.28, 1.5);
          render();
        },
      },
    });
    const tailHandle = ctx.handle(svg, 540, bedY - tailY * pxPerM, {
      color: "#0369a1",
      r: 12,
      hitR: 25,
      label: "y₂",
      attrs: { "aria-label": "Drag downstream tailwater depth" },
      onDrag: {
        onMove(_x, y) {
          tailY = clamp((bedY - y) / pxPerM, 0.8, 2.7);
          render();
        },
      },
    });

    function render() {
      waterLayer.replaceChildren();
      labelLayer.replaceChildren();

      const g = 9.81;
      const v1 = qUnit / gateY1;
      const Fr1 = v1 / Math.sqrt(g * gateY1);
      const yConj = 0.5 * gateY1 * (Math.sqrt(1 + 8 * Fr1 * Fr1) - 1);
      const headUp = clamp(gateY1 + (v1 * v1) / (2 * g) + 0.4, 1.4, 3.6);
      const hasJump = Fr1 > 1.05 && tailY >= yConj * 0.78;
      const jumpX = hasJump ? clamp(310 + (yConj - tailY) * 35, 255, 460) : 580;

      const yUpPx = bedY - headUp * pxPerM;
      const y1Px = bedY - gateY1 * pxPerM;
      const y2Px = bedY - (hasJump ? tailY : gateY1) * pxPerM;

      // Upstream pool
      ctx.shape(waterLayer, "rect", { x: 24, y: yUpPx, width: gateX - 24, height: bedY - yUpPx, fill: "var(--civ-svg-water)", opacity: 0.52 });
      // Supercritical jet
      ctx.shape(waterLayer, "rect", { x: gateX, y: y1Px, width: jumpX - gateX, height: bedY - y1Px, fill: "#0284c7", opacity: 0.7 });
      // Hydraulic jump & tailwater
      if (hasJump) {
        ctx.shape(waterLayer, "path", {
          d: `M ${jumpX} ${y1Px} C ${jumpX + 22} ${y1Px}, ${jumpX + 24} ${y2Px}, ${jumpX + 54} ${y2Px} L 616 ${y2Px} L 616 ${bedY} L ${jumpX} ${bedY} Z`,
          fill: "var(--civ-svg-water)",
          opacity: 0.52,
        });
        // Foam roller dots
        for (let i = 0; i < 6; i++) {
          ctx.shape(waterLayer, "circle", { cx: jumpX + 14 + i * 7, cy: lerp(y1Px, y2Px, i / 6), r: 4, fill: "#ffffff", opacity: 0.85 });
        }
        callout(ctx, labelLayer, jumpX + 26, Math.min(y1Px, y2Px) - 24, "Hydraulic Jump!", { fontSize: 12, color: "var(--civ-svg-amber)" });
      } else {
        ctx.shape(waterLayer, "rect", { x: jumpX, y: y1Px, width: 616 - jumpX, height: bedY - y1Px, fill: "#0284c7", opacity: 0.7 });
      }

      // Sluice gate
      ctx.shape(waterLayer, "rect", { x: gateX - 8, y: 54, width: 16, height: y1Px - 54, rx: 3, fill: "var(--civ-svg-concrete)", stroke: "var(--civ-svg-concrete-stroke)", "stroke-width": 2.2 });

      const E1 = gateY1 + (v1 * v1) / (2 * g);
      const v2 = qUnit / Math.max(0.2, tailY);
      const E2 = tailY + (v2 * v2) / (2 * g);
      const dE = Math.max(0, E1 - E2);

      moveHandle(gateHandle, gateX, y1Px);
      moveHandle(tailHandle, 540, bedY - tailY * pxPerM);

      addReadout(ctx, [
        ["Froude Fr₁", `${Fr1.toFixed(2)} (${Fr1 > 1 ? "Supercritical" : "Subcritical"})`, Fr1 > 1 ? "var(--civ-svg-amber)" : "var(--civ-svg-blue)"],
        ["Sequent Depth y₂*", `${yConj.toFixed(2)} m`],
        ["Tailwater y₂", `${tailY.toFixed(2)} m`],
        ["Energy Loss ΔE", hasJump ? `${dE.toFixed(2)} m` : "0.00 m (No Jump)"],
      ]);
      ctx.status(hasJump ? `🌊 Hydraulic jump! Rapid Fr₁=${Fr1.toFixed(1)} flow dissipates ${dE.toFixed(2)} m of energy!` : "Raise tailwater y₂ or narrow gate y₁ to trigger a hydraulic jump!", hasJump ? "good" : "warn");
    }

    const jumpBtn = ctx.btn("Trigger Crisp Jump", () => {
      gateY1 = 0.48;
      tailY = 2.05;
      ctx.sfx.whoosh();
      render();
    }, { primary: true });
    ctrlRow(ctx, [jumpBtn]);
    render();
  }

  // 2.7: Cantilever Overhang Counterweights
  function mountCantileverCounterweight(ctx) {
    const svg = ctx.svg("Tower crane cantilever balance with draggable load and counterweight", "0 0 640 400");
    ctx.stage.append(svg);

    let dLoad = 10; // m right of mast (3 .. 14)
    let dCounter = 5; // m left of mast (2 .. 8)
    let loadW = 40; // kN
    let counterW = 80; // kN

    const mastX = 270;
    const jibY = 148;
    const pxPerM = 20;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 40, y: 342, width: 560, height: 24, rx: 6, fill: "var(--civ-svg-slate)" });

    const craneLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const labelLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const loadHandle = ctx.handle(svg, mastX + dLoad * pxPerM, jibY, {
      color: "#be123c",
      r: 12,
      hitR: 26,
      label: "W",
      pulse: true,
      attrs: { "aria-label": "Drag crane trolley load distance" },
      onDrag: {
        onMove(x) {
          dLoad = clamp((x - mastX) / pxPerM, 2.5, 14);
          render();
        },
      },
    });
    const cwHandle = ctx.handle(svg, mastX - dCounter * pxPerM, jibY, {
      color: "#0f6e56",
      r: 12,
      hitR: 26,
      label: "C",
      attrs: { "aria-label": "Drag concrete counterweight distance" },
      onDrag: {
        onMove(x) {
          dCounter = clamp((mastX - x) / pxPerM, 2.0, 8.5);
          render();
        },
      },
    });

    function render() {
      craneLayer.replaceChildren();
      labelLayer.replaceChildren();

      const mLoad = loadW * dLoad;
      const mCounter = counterW * dCounter;
      const netM = mLoad - mCounter; // positive => tips right
      const tiltDeg = clamp(netM / 45, -10, 10);
      const balanced = Math.abs(netM) <= 60;

      // Mast
      ctx.shape(craneLayer, "rect", { x: mastX - 16, y: jibY, width: 32, height: 342 - jibY, rx: 4, fill: "#d97706", stroke: "#0f172a", "stroke-width": 2 });
      const jibG = ctx.shape(craneLayer, "g", { transform: `rotate(${tiltDeg.toFixed(1)} ${mastX} ${jibY})` });
      ctx.shape(jibG, "rect", { x: mastX - 190, y: jibY - 12, width: 490, height: 18, rx: 4, fill: "#f59e0b", stroke: "#0f172a", "stroke-width": 2 });
      ctx.shape(jibG, "polygon", { points: `${mastX},${jibY - 58} ${mastX - 150},${jibY - 12} ${mastX + 240},${jibY - 12}`, fill: "none", stroke: "var(--civ-svg-slate)", "stroke-width": 2.5 });

      const lx = mastX + dLoad * pxPerM;
      const cx = mastX - dCounter * pxPerM;
      // Counterweight block
      ctx.shape(jibG, "rect", { x: cx - 22, y: jibY + 6, width: 44, height: 34, rx: 4, fill: "var(--civ-svg-concrete)", stroke: "var(--civ-svg-concrete-stroke)", "stroke-width": 2.2 });
      // Hanging hook load
      ctx.shape(jibG, "line", { x1: lx, y1: jibY + 6, x2: lx, y2: jibY + 78, stroke: "var(--civ-svg-ink)", "stroke-width": 3 });
      ctx.shape(jibG, "rect", { x: lx - 18, y: jibY + 78, width: 36, height: 32, rx: 4, fill: "#be123c", stroke: "#0f172a", "stroke-width": 2 });

      callout(ctx, labelLayer, cx, jibY - 40, `Counter: ${mCounter.toFixed(0)} kN·m`, { fontSize: 11.5, color: "var(--civ-svg-green)" });
      callout(ctx, labelLayer, lx, jibY - 40, `Load: ${mLoad.toFixed(0)} kN·m`, { fontSize: 11.5, color: "var(--civ-svg-coral)" });

      moveHandle(loadHandle, lx, jibY);
      moveHandle(cwHandle, cx, jibY);

      addReadout(ctx, [
        ["Load Moment", `${loadW} kN × ${dLoad.toFixed(1)} m = ${mLoad.toFixed(0)} kN·m`],
        ["Counter Moment", `${counterW} kN × ${dCounter.toFixed(1)} m = ${mCounter.toFixed(0)} kN·m`],
        ["Net Mast Moment", `${netM >= 0 ? "+" : ""}${netM.toFixed(0)} kN·m`, balanced ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
      ]);
      ctx.status(balanced ? "🏗️ Balanced crane! Counterweight cancels overhang torque!" : netM > 0 ? "⚠️ Tipping right! Slide counterweight left or pull load inward!" : "⚠️ Tipping left! Move load outward or counterweight inward!", balanced ? "good" : "warn");
    }

    const heavyBtn = ctx.btn("Load: 40 kN", () => {
      loadW = loadW === 40 ? 65 : 40;
      heavyBtn.textContent = `Load: ${loadW} kN`;
      ctx.sfx.pop();
      render();
    });
    const balBtn = ctx.btn("Auto-Balance", () => {
      dCounter = clamp((loadW * dLoad) / counterW, 2.0, 8.5);
      ctx.sfx.chime();
      render();
    }, { primary: true });
    ctrlRow(ctx, [balBtn, heavyBtn]);
    render();
  }

  // 2.8 (Preserved): Reinforced Concrete & Rebar
  function mountRebarConcrete(ctx) {
    const svg = ctx.svg("Reinforced concrete rebar placement simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let beamType = "simple";
    let rebarZone = "bottom";
    let loaded = false;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    const supportLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    ctx.shape(svg, "rect", { x: 100, y: 155, width: 440, height: 84, rx: 8, fill: "var(--civ-svg-concrete)", stroke: "var(--civ-svg-concrete-stroke)", "stroke-width": 2.5 });
    const tensionHint = ctx.shape(svg, "rect", { rx: 6, fill: "#c2410c", "fill-opacity": 0.22 });
    const rebarLine = ctx.shape(svg, "line", { x1: 114, x2: 526, stroke: "#9a4708", "stroke-width": 8, "stroke-linecap": "round", "stroke-dasharray": "12 4" });
    const crackLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const loadLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const zoneY = { top: 170, mid: 197, bottom: 224 };

    const rebarHandle = ctx.handle(svg, 320, zoneY[rebarZone], {
      color: "#9a4708",
      r: 12,
      hitR: 26,
      label: "↕",
      pulse: true,
      attrs: { "aria-label": "Drag steel rebar vertically" },
      onDrag: {
        onMove(_x, y) {
          loaded = false;
          loadBtn.textContent = "Apply 120 kN Load";
          rebarZone = y < 184 ? "top" : y > 210 ? "bottom" : "mid";
          render();
        },
      },
    });

    function render() {
      const correctZone = beamType === "simple" ? "bottom" : "top";
      const isSafe = rebarZone === correctZone;
      const cracked = loaded && !isSafe;

      supportLayer.replaceChildren();
      if (beamType === "simple") {
        ctx.shape(supportLayer, "polygon", { points: "110,239 92,272 128,272", fill: "var(--civ-svg-slate)" });
        ctx.shape(supportLayer, "polygon", { points: "530,239 512,272 548,272", fill: "var(--civ-svg-slate)" });
      } else {
        ctx.shape(supportLayer, "rect", { x: 64, y: 120, width: 38, height: 154, rx: 4, fill: "var(--civ-svg-slate)" });
      }

      tensionHint.setAttribute("x", 104);
      tensionHint.setAttribute("width", 432);
      tensionHint.setAttribute("height", 30);
      tensionHint.setAttribute("y", correctZone === "bottom" ? 206 : 158);

      const ry = zoneY[rebarZone];
      rebarLine.setAttribute("y1", ry);
      rebarLine.setAttribute("y2", ry);
      moveHandle(rebarHandle, 320, ry);

      loadLayer.replaceChildren();
      const lx = beamType === "simple" ? 320 : 510;
      ctx.shape(loadLayer, "line", { x1: lx, y1: 72, x2: lx, y2: 148, stroke: loaded ? "var(--civ-svg-coral)" : "var(--civ-svg-muted)", "stroke-width": 6, "stroke-linecap": "round" });
      ctx.shape(loadLayer, "polygon", { points: `${lx},154 ${lx - 10},136 ${lx + 10},136`, fill: loaded ? "var(--civ-svg-coral)" : "var(--civ-svg-muted)" });
      callout(ctx, loadLayer, lx, 54, loaded ? "120 kN ACTIVE" : "Ready (0 kN)", { fontSize: 12, color: loaded ? "var(--civ-svg-coral)" : "var(--civ-svg-muted)" });

      crackLayer.replaceChildren();
      if (cracked) {
        const cx = beamType === "simple" ? 320 : 128;
        const d =
          beamType === "simple"
            ? `M ${cx} 239 L ${cx - 8} 214 L ${cx + 7} 192 L ${cx - 4} 166`
            : `M ${cx} 155 L ${cx + 9} 182 L ${cx - 6} 204 L ${cx + 5} 228`;
        ctx.shape(crackLayer, "path", { d, fill: "none", stroke: "#be123c", "stroke-width": 4.5, "stroke-linejoin": "round" });
      }

      addReadout(ctx, [
        ["Beam Support", beamType === "simple" ? "Simply-Supported" : "Cantilever"],
        ["Tension Zone", correctZone.toUpperCase(), "var(--civ-svg-amber)"],
        ["Rebar Placed", rebarZone.toUpperCase(), isSafe ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
        ["Load Test", cracked ? "TENSION CRACK!" : loaded ? "PASSED (Safe)" : "Not Loaded"],
      ]);

      if (cracked) ctx.status(`💥 Concrete cracked in ${correctZone} tension zone! Drag rebar to ${correctZone.toUpperCase()}!`, "danger");
      else if (loaded) ctx.status(`✅ Rebar in ${correctZone} tension zone carried 120 kN cleanly!`, "good");
      else ctx.status(`🧱 Drag rebar to ${correctZone.toUpperCase()} zone, then tap Apply Load!`, "warn");
    }

    const typeChips = ctx.chipGroup(
      [
        { value: "simple", label: "Simply Supported" },
        { value: "cantilever", label: "Cantilever" },
      ],
      "simple",
      (v) => {
        beamType = v;
        loaded = false;
        loadBtn.textContent = "Apply 120 kN Load";
        render();
      },
    );
    const loadBtn = ctx.btn("Apply 120 kN Load", () => {
      loaded = !loaded;
      const correctZone = beamType === "simple" ? "bottom" : "top";
      if (loaded) ctx.sfx[rebarZone === correctZone ? "win" : "boing"]();
      else ctx.sfx.pop();
      loadBtn.textContent = loaded ? "Unload Beam" : "Apply 120 kN Load";
      render();
    }, { primary: true });
    ctrlRow(ctx, [typeChips]);
    ctrlRow(ctx, [loadBtn]);
    render();
  }

  // 2.9: Earthquake Tuned Pendulum Damper
  function mountPendulumBuildingDamper(ctx) {
    const svg = ctx.svg("Skyscraper tuned pendulum damper period matching simulator", "0 0 640 400");
    ctx.stage.append(svg);

    let lenM = 4.5; // 0.6 .. 9.0 m -> T = 2*pi*sqrt(L/g)
    const targetT = 2.4; // building natural period s -> L_opt ≈ 1.43 m
    let damperOn = true;
    let time = 0;

    ctx.shape(svg, "rect", { x: 20, y: 20, width: 600, height: 360, rx: 16, fill: "var(--civ-svg-panel-alt)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "rect", { x: 48, y: 334, width: 260, height: 28, rx: 6, fill: "var(--civ-svg-slate)" });
    // Right: Period Tuning Gauge (panel appended BEFORE chartLayer so curve & dot are never occluded!)
    ctx.shape(svg, "rect", { x: 344, y: 42, width: 256, height: 316, rx: 14, fill: "var(--civ-svg-panel)", stroke: "var(--civ-svg-panel-stroke)" });
    ctx.shape(svg, "text", { x: 472, y: 68, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Sway Amplitude vs Length L");
    const bldgLayer = ctx.shape(svg, "g", { "pointer-events": "none" });
    const chartLayer = ctx.shape(svg, "g", { "pointer-events": "none" });

    const lenHandle = ctx.handle(svg, 178, 170, {
      color: "#6d28d9",
      r: 12,
      hitR: 25,
      label: "L",
      pulse: true,
      attrs: { "aria-label": "Drag pendulum cable length L" },
      onDrag: {
        onMove(_x, y) {
          lenM = clamp((y - 96) / 14, 0.6, 8.5);
          renderFrame();
        },
      },
    });

    function computeResponse() {
      const T_damper = 2 * Math.PI * Math.sqrt(lenM / 9.81);
      const ratio = T_damper / targetT;
      const detune = Math.abs(ratio - 1);
      // Resonant reduction factor when tuned near ratio=1
      const ampRatio = damperOn ? clamp(0.24 + detune * 0.95, 0.24, 1.15) : 1.0;
      return { T_damper, ratio, ampRatio };
    }

    function renderFrame() {
      const { T_damper, ampRatio } = computeResponse();
      const sway = Math.sin((2 * Math.PI * time) / targetT) * 26 * ampRatio;
      const bobPhase = Math.sin((2 * Math.PI * time) / T_damper - 1.4) * 20;

      bldgLayer.replaceChildren();
      const bx0 = 178;
      const baseY = 334;
      const topY = 88;
      const topX = bx0 + sway;

      // Tower outline
      ctx.shape(bldgLayer, "polygon", {
        points: `${bx0 - 52},${baseY} ${bx0 + 52},${baseY} ${topX + 46},${topY} ${topX - 46},${topY}`,
        fill: "var(--civ-svg-blue-soft)",
        stroke: "var(--civ-svg-blue)",
        "stroke-width": 3,
      });
      for (let f = 1; f <= 4; f++) {
        const t = f / 5;
        const fy = lerp(baseY, topY, t);
        const fx = lerp(bx0, topX, t);
        ctx.shape(bldgLayer, "line", { x1: fx - 46, y1: fy, x2: fx + 46, y2: fy, stroke: "var(--civ-svg-blue)", "stroke-width": 2 });
      }

      // Pendulum inside upper frame
      const pendLenPx = lenM * 14;
      const bobX = topX + (damperOn ? bobPhase : sway * 0.2);
      const bobY = topY + 12 + pendLenPx;
      ctx.shape(bldgLayer, "line", { x1: topX, y1: topY + 12, x2: bobX, y2: bobY, stroke: "var(--civ-svg-violet)", "stroke-width": 3.5 });
      ctx.shape(bldgLayer, "circle", { cx: bobX, cy: bobY, r: 14, fill: damperOn ? "#6d28d9" : "#64748b", stroke: "#ffffff", "stroke-width": 2 });

      // Right plot: resonance reduction curve vs L (0.6..8.5)
      chartLayer.replaceChildren();
      const pts = [];
      for (let i = 0; i <= 40; i++) {
        const lTest = lerp(0.6, 8.5, i / 40);
        const Tt = 2 * Math.PI * Math.sqrt(lTest / 9.81);
        const amp = clamp(0.24 + Math.abs(Tt / targetT - 1) * 0.95, 0.24, 1.15);
        const px = 368 + (i / 40) * 208;
        const py = 310 - amp * 165;
        pts.push([px, py]);
      }
      ctx.shape(chartLayer, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--civ-svg-blue)", "stroke-width": 3 });
      const curX = 368 + ((lenM - 0.6) / 7.9) * 208;
      const curY = 310 - ampRatio * 165;
      ctx.shape(chartLayer, "circle", { cx: curX, cy: curY, r: 7, fill: ampRatio < 0.4 ? "var(--civ-svg-green)" : "var(--civ-svg-coral)", stroke: "#ffffff", "stroke-width": 2 });
      callout(ctx, chartLayer, 472, 336, `Target T_bldg = ${targetT.toFixed(1)} s (L* ≈ 1.4 m)`, { fontSize: 11.5 });

      moveHandle(lenHandle, bx0, 96 + pendLenPx);

      const tuned = damperOn && ampRatio < 0.38;
      addReadout(ctx, [
        ["Pendulum L", `${lenM.toFixed(2)} m`],
        ["Damper Period T", `${T_damper.toFixed(2)} s (Tower ${targetT.toFixed(1)} s)`],
        ["Roof Sway", `${Math.round(ampRatio * 100)}%`, tuned ? "var(--civ-svg-green)" : "var(--civ-svg-coral)"],
      ]);
      ctx.status(tuned ? "🕰️ Tuned! Pendulum swings out of phase and cuts sway by >60%!" : "Drag L up near 1.4 m to match the tower's 2.4 s sway period!", tuned ? "good" : "warn");
    }

    let raf = 0;
    let last = performance.now();
    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      renderFrame();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    ctx.onCleanup(() => cancelAnimationFrame(raf));

    const tuneBtn = ctx.btn("Snap L* = 1.43 m", () => {
      lenM = 1.43;
      damperOn = true;
      ctx.sfx.win();
      renderFrame();
    }, { primary: true });
    const toggleBtn = ctx.btn("Damper: ON", () => {
      damperOn = !damperOn;
      toggleBtn.textContent = damperOn ? "Damper: ON" : "Damper: OFF";
      ctx.sfx.pop();
      renderFrame();
    });
    ctrlRow(ctx, [tuneBtn, toggleBtn]);
    renderFrame();
  }

  const chapters = [
    {
      id: "tension-compression-members",
      tier: "7-12",
      icon: "↔️",
      title: "Tension vs Compression Members",
      prompt: "Drag joint C and flip Load direction to watch Tension ties & Compression struts swap!",
      speech: {
        en: "Drag the bracket joint and switch push or pull to see which bar stretches in tension and which squeezes in compression!",
        fr: "Déplace le nœud de la console pour voir quelle barre travaille en traction ou en compression !",
        zh: "拖动桁架节点并切换荷载方向，观察拉杆和压杆的受力变化！",
        yue: "拖動桁架節點同切換荷載方向，睇下邊條受拉邊條受壓！",
      },
      biggerIdea: {
        summary: "Pin-jointed truss bars only carry pure axial force along their axis: orange Tension pulls the bar taut like a rope, while blue Compression squeezes it like a column.",
        formula: "ΣF_x = 0,  ΣF_y = 0",
        note: "Flattening the angle between AC and BC increases internal bar forces dramatically.",
      },
      mount: (ctx) => mountTensionCompression(wrapCtx(ctx)),
    },
    {
      id: "truss-bridge",
      tier: "7-12",
      icon: "🏗️",
      title: "Truss Bridge Bracing",
      prompt: "Tap bridge bays to switch Warren or Pratt diagonals, then drive the heavy truck across!",
      speech: {
        en: "Add diagonal braces in Warren or Pratt layout to turn rectangles into rigid triangles before driving across!",
        fr: "Ajoute des diagonales Warren ou Pratt pour rigidifier les travées avant le passage du camion !",
        zh: "安装沃伦或普拉特斜撑，把桥跨变成稳固三角形再让卡车通行！",
        yue: "裝好華倫式或者普拉特式斜撐，變做穩陣三角形先俾貨車過橋！",
      },
      biggerIdea: {
        summary: "A pin-jointed rectangle can shear flat into a parallelogram without changing any side length. Diagonal struts lock triangles in Warren (alternating) or Pratt (tension-diagonal) layouts.",
        formula: "Triangulation: m ≥ 2j − 3",
        note: "Every bay needs a diagonal strut to transfer vertical truck shear across the span.",
      },
      mount: (ctx) => mountTrussBridge(wrapCtx(ctx)),
    },
    {
      id: "beam-bending",
      tier: "7-12",
      icon: "📏",
      title: "Beam Bending & I-Beam",
      prompt: "Drag the downward load along the beam and switch cross-section shape!",
      speech: {
        en: "Press down on the beam and switch to an I-beam to see why tall shapes resist bending!",
        fr: "Appuie sur la poutre et passe à une poutre en I pour voir pourquoi la hauteur augmente la rigidité !",
        zh: "沿着梁拖动荷载并切换截面形状，看看工字梁为什么抗弯刚度这么高！",
        yue: "沿住條樑拖動荷載再轉工字樑，睇下點解高身形狀咁抗彎！",
      },
      biggerIdea: {
        summary: "Bending pushes the top of a beam into compression (blue) and pulls the bottom into tension (orange). Putting material far from the neutral axis skyrockets moment of inertia I.",
        formula: "δ = P a² b² / (3 E I L)     I_rect = b h³ / 12",
        note: "Turning a flat plank upright multiplies h³, jumping stiffness more than 4× with the same material.",
      },
      mount: (ctx) => mountBeamBending(wrapCtx(ctx)),
    },
    {
      id: "suspension-parabola-arch",
      tier: "7-12",
      icon: "🌉",
      title: "Suspension Parabola vs Arch",
      prompt: "Drag mid-span sag/rise h and flip Cable Tension vs Arch Compression!",
      speech: {
        en: "Drag the mid-span curve height and flip between a hanging suspension cable and a standing stone arch!",
        fr: "Ajuste la flèche au milieu et compare un câble suspendu tendu à un arc comprimé !",
        zh: "拖动跨中矢高并切换悬索拉力和拱肋压力，体会抛物线推力公式！",
        yue: "拖動跨中垂度同切換懸索拉力與拱橋壓力，睇下水平推力變化！",
      },
      biggerIdea: {
        summary: "Under uniform deck weight w, both an ideal hanging cable and an ideal standing arch trace a parabola! Making the curve deeper cuts horizontal thrust H = wL²/(8h).",
        formula: "H = w L² / (8 h)",
        note: "Suspension cables carry pure tension; flipped upside-down, arches carry the exact mirror compression!",
      },
      mount: (ctx) => mountSuspensionParabolaArch(wrapCtx(ctx)),
    },
    {
      id: "soil-bearing-pads",
      tier: "7-12",
      icon: "🧱",
      title: "Soil Bearing Pressure Pads",
      prompt: "Drag pad width B and column spacing S to prevent overlapping 2:1 stress bulbs!",
      speech: {
        en: "Widen the concrete pads and space columns apart so underground soil stress bulbs do not overlap!",
        fr: "Élargis les semelles et écarte les poteaux pour éviter le chevauchement des bulbes de contrainte !",
        zh: "加宽基础垫板并拉开柱距，避免地下2比1应力扩散泡重叠超载！",
        yue: "拉闊基礎墊板同拉開柱距，避免地底壓力泡重疊超載！",
      },
      biggerIdea: {
        summary: "Weight under a footing spreads downward roughly 2 vertical to 1 horizontal! When two columns sit too close, their underground stress cones add together and overload deep soil layers.",
        formula: "Δσ(z) ≈ P / ((B + z)(L + z))",
        note: "When two pads must sit close, engineers join them into a single combined mat foundation.",
      },
      mount: (ctx) => mountSoilBearingPads(wrapCtx(ctx)),
    },
    {
      id: "spillway-channel-flow",
      tier: "7-12",
      icon: "🌊",
      title: "Open-Channel Spillway Flow",
      prompt: "Drag the spillway gate opening y₁ and tailwater y₂ to trigger a hydraulic jump!",
      speech: {
        en: "Adjust the sluice gate and downstream water depth to trigger an energy-dissipating hydraulic jump!",
        fr: "Règle la vanne et le niveau aval pour déclencher un ressaut hydraulique dissipateur d’énergie !",
        zh: "调节闸门开度与下游水深，触发消能水跃并观察弗劳德数变化！",
        yue: "調較水閘開度同下游水深，觸發消能水躍睇下弗勞德數變化！",
      },
      biggerIdea: {
        summary: "Fast shallow flow beneath a dam gate (Fr₁ > 1) cannot smoothly slow down—it leaps abruptly into deep, foamy slow flow (hydraulic jump) that burns off destructive energy!",
        formula: "Fr₁ = v₁ / √(g y₁),   y₂/y₁ = ½(√(1 + 8 Fr₁²) − 1)",
        note: "Spillway stilling basins intentionally force a hydraulic jump before water hits soft riverbeds.",
      },
      mount: (ctx) => mountSpillwayFlow(wrapCtx(ctx)),
    },
    {
      id: "cantilever-counterweight",
      tier: "7-12",
      icon: "🏗️",
      title: "Cantilever Overhang Counterweights",
      prompt: "Drag the crane hook load outward and slide the concrete counterweight to balance!",
      speech: {
        en: "Slide the concrete counterweight block to balance the crane's hanging hook torque!",
        fr: "Déplace le contrepoids en béton pour équilibrer le couple de la flèche de grue !",
        zh: "移动塔吊吊钩荷载与配重块力臂，保持力矩平衡不倾翻！",
        yue: "移動塔吊吊鉤同配重塊力臂，保持力矩平衡唔會傾側！",
      },
      biggerIdea: {
        summary: "A crane jib acts like a giant seesaw around its mast! A heavy counterweight on the short rear arm produces equal opposite torque W_c·d_c to cancel the front load W_L·d_L.",
        formula: "ΣM = W_L · d_L − W_c · d_c = 0",
        note: "Same principle balances bascule drawbridges and cantilevered stadium roofs!",
      },
      mount: (ctx) => mountCantileverCounterweight(wrapCtx(ctx)),
    },
    {
      id: "rebar-concrete",
      tier: "7-12",
      icon: "🧱",
      title: "Reinforced Concrete",
      prompt: "Drag the steel rebar into the true tension zone before applying the heavy load!",
      speech: {
        en: "Put steel rebar where the concrete stretches in tension, or the beam will crack!",
        fr: "Place les barres d’acier dans la zone tendue du béton, sinon la poutre va fissurer !",
        zh: "把钢筋放到受拉区再加载，放错位置混凝土就会开裂！",
        yue: "將鋼筋放喺受拉區先好加載，放錯位混凝土就會裂開！",
      },
      biggerIdea: {
        summary: "Concrete is strong in compression but weak in tension (~10% of compressive strength). Simply-supported beams stretch on the Bottom; cantilevers stretch on the Top!",
        formula: "Simply-Supported: M > 0 → Tension Bottom  |  Cantilever: M < 0 → Tension Top",
        note: "Steel rebar carries tensile stress across micro-cracks so reinforced concrete stays ductile.",
      },
      mount: (ctx) => mountRebarConcrete(wrapCtx(ctx)),
    },
    {
      id: "pendulum-building-damper",
      tier: "7-12",
      icon: "🕰️",
      title: "Tuned Pendulum Damper",
      prompt: "Drag the rooftop pendulum length L to tune its swing period to the shaking tower!",
      speech: {
        en: "Tune the skyscraper pendulum's cable length so its beat matches the swaying tower and calms the motion!",
        fr: "Règle la longueur du pendule pour accorder sa période sur celle de la tour et calmer les oscillations !",
        zh: "拖动阻尼摆长度匹配大楼自振周期，利用反相摆动大幅减小摇晃！",
        yue: "拖動阻尼擺繩長匹配大廈週期，用反相擺動大幅減少搖晃！",
      },
      biggerIdea: {
        summary: "When a pendulum's natural swing period T = 2π√(L/g) matches the skyscraper's sway period, wind pushes the pendulum out of phase so it pulls back against the tower!",
        formula: "T = 2π √(L / g)",
        note: "Giant pendulums inside real supertall towers like Taipei 101 cut typhoon sway by 30–50%.",
      },
      mount: (ctx) => mountPendulumBuildingDamper(wrapCtx(ctx)),
    },
  ];

  if (S && typeof S.registerUnit === "function") {
    S.registerUnit("civil", "u2-forces-bridges-flow", chapters);
  }
})();
