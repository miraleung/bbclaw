/* Unit 5 (Master's): Finite Elements, Continuum & Compressible Flow (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMechKit;
  const { clamp, lerp, safeDiv, fmt, solveLinear, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout, makeClickable, makeCanvasStage } = K;

  // 5.1 (Preserved + Enhanced FEM Deflections): Finite Element 2D Truss [K]{u}={F}
  function mountTrussJoints(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx } = ctx;
    const root = svg("FEM 2D truss stiffness [K]{u}={F} solver", "0 0 640 400");
    ctx.stage.append(root);

    const joints = [
      { id: 0, name: "J0 (Pin)", x: 90, y: 290 },
      { id: 1, name: "J1 (Top L)", x: 205, y: 130 },
      { id: 2, name: "J2 (Mid)", x: 320, y: 290 },
      { id: 3, name: "J3 (Top R)", x: 435, y: 130 },
      { id: 4, name: "J4 (Roll)", x: 550, y: 290 },
    ];
    const members = [[0, 1], [0, 2], [1, 2], [1, 3], [2, 3], [2, 4], [3, 4]];
    const loadTargets = [1, 2, 3];
    let activeJoint = 2;
    let loadKN = 40;

    shape(root, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(root, "polygon", { points: "90,296 72,324 108,324", fill: "#475569" });
    shape(root, "polygon", { points: "550,296 534,316 566,316", fill: "#475569" });
    shape(root, "circle", { cx: 540, cy: 322, r: 5, fill: "#475569" });
    shape(root, "circle", { cx: 560, cy: 322, r: 5, fill: "#475569" });

    const memberLayer = shape(root, "g", {});
    const jointLayer = shape(root, "g", {});
    const loadArrow = shape(root, "line", { stroke: "#6d28d9", "stroke-width": 5, "stroke-linecap": "round" });
    const loadHead = shape(root, "polygon", { fill: "#6d28d9" });
    const rxnLText = shape(root, "text", { x: 90, y: 348, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--mech-svg-green)" });
    const rxnRText = shape(root, "text", { x: 550, y: 348, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--mech-svg-green)" });

    function solveFEMTruss() {
      // Assemble global 10x10 stiffness matrix [K]{u}={F} with EA = 12000 kN
      const EA = 12000;
      const nDof = 10;
      const Kmat = Array.from({ length: nDof }, () => new Array(nDof).fill(0));
      const Fvec = new Array(nDof).fill(0);
      members.forEach(([u, v]) => {
        const dx = joints[v].x - joints[u].x;
        const dy = joints[v].y - joints[u].y;
        const L = Math.hypot(dx, dy);
        const c = dx / L, s = dy / L;
        const k = EA / (L / 100); // scaled per meter
        const ke = [
          [c * c, c * s, -c * c, -c * s],
          [c * s, s * s, -c * s, -s * s],
          [-c * c, -c * s, c * c, c * s],
          [-c * s, -s * s, c * s, s * s],
        ];
        const dofs = [2 * u, 2 * u + 1, 2 * v, 2 * v + 1];
        for (let r = 0; r < 4; r++) {
          for (let col = 0; col < 4; col++) {
            Kmat[dofs[r]][dofs[col]] += k * ke[r][col];
          }
        }
      });
      // Boundary conditions: u0x=0, u0y=0, u4y=0 via penalty
      [0, 1, 9].forEach((d) => { Kmat[d][d] += 1e9; });
      Fvec[2 * activeJoint + 1] = loadKN;
      const u = solveLinear(Kmat, Fvec);

      const forces = members.map(([i, j]) => {
        const dx = joints[j].x - joints[i].x;
        const dy = joints[j].y - joints[i].y;
        const L = Math.hypot(dx, dy);
        const c = dx / L, s = dy / L;
        const k = EA / (L / 100);
        const du = (u[2 * j] - u[2 * i]) * c + (u[2 * j + 1] - u[2 * i + 1]) * s;
        return k * du;
      });
      const Ry0 = -Kmat[1][1] * u[1] + 0; // or statics Ry0+Ry4=loadKN
      const d2 = u[2 * activeJoint + 1];
      // Exact vertical reactions from moment equilibrium
      const span = 550 - 90;
      const xLoad = joints[activeJoint].x - 90;
      const rRight = (loadKN * xLoad) / span;
      const rLeft = loadKN - rRight;
      return { forces, u, Ry0: rLeft, Ry4: rRight, maxDispMm: Math.abs(d2) * 1000 };
    }

    const loadHandle = handle(root, 320, 220, {
      color: "#6d28d9", r: 13, hitR: 28, label: "F", pulse: true,
      attrs: { "aria-label": "Drag applied load across truss" },
      onDrag: {
        onMove(x, y) {
          let best = activeJoint, bestD = Infinity;
          for (const jId of loadTargets) {
            const d = Math.abs(x - joints[jId].x);
            if (d < bestD) { bestD = d; best = jId; }
          }
          if (best !== activeJoint) { activeJoint = best; sfx.pop(); }
          loadKN = Math.round(clamp((joints[activeJoint].y - y) * 0.7, 10, 80));
          render();
        },
      },
    });

    function render() {
      const { forces, u, Ry0, Ry4, maxDispMm } = solveFEMTruss();
      memberLayer.replaceChildren();
      jointLayer.replaceChildren();

      const scaleDef = 380;
      const defPt = (j) => ({
        x: j.x + clamp(u[2 * j.id] * scaleDef, -14, 14),
        y: j.y + clamp(u[2 * j.id + 1] * scaleDef, -14, 14),
      });

      let maxAbs = 0, maxDesc = "";
      members.forEach(([i, j], idx) => {
        const f = forces[idx];
        const af = Math.abs(f);
        if (af > maxAbs) {
          maxAbs = af;
          maxDesc = `J${i}-J${j}: ${f >= 0 ? "+" : ""}${f.toFixed(1)} kN (${f >= 0 ? "T" : "C"})`;
        }
        const col = af < 0.5 ? "#64748b" : f > 0 ? "var(--mech-svg-blue)" : "var(--mech-svg-coral)";
        const w = 4 + clamp((af / 60) * 8, 0, 9);
        const p1 = defPt(joints[i]), p2 = defPt(joints[j]);
        shape(memberLayer, "line", { x1: joints[i].x, y1: joints[i].y, x2: joints[j].x, y2: joints[j].y, stroke: "var(--mech-svg-panel-stroke)", "stroke-width": 2, "stroke-dasharray": "4 3" });
        shape(memberLayer, "line", { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, stroke: col, "stroke-width": w, "stroke-linecap": "round" });
        const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
        shape(memberLayer, "rect", { x: mx - 24, y: my - 10, width: 48, height: 18, rx: 6, fill: "var(--mech-svg-panel)", stroke: col, "stroke-width": 1.2 });
        shape(memberLayer, "text", { x: mx, y: my + 3, "text-anchor": "middle", "font-size": 10.5, "font-weight": 800, fill: col }, `${f >= 0 ? "+" : ""}${f.toFixed(0)}`);
      });

      joints.forEach((j) => {
        const dp = defPt(j);
        shape(jointLayer, "circle", { cx: dp.x, cy: dp.y, r: 9, fill: j.id === activeJoint ? "#6d28d9" : "var(--mech-svg-panel)", stroke: "#0f172a", "stroke-width": 2.5 });
        const lx = j.id === 1 || j.id === 3 ? dp.x - 20 : j.id === 0 ? dp.x - 16 : j.id === 4 ? dp.x + 16 : dp.x;
        const ly = j.id === 2 ? dp.y + 23 : dp.y - 14;
        shape(jointLayer, "text", { x: lx, y: ly, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, `J${j.id}`);
      });

      const tj = defPt(joints[activeJoint]);
      const arrowLen = 28 + loadKN * 0.85;
      const hy = tj.y - arrowLen;
      loadArrow.setAttribute("x1", tj.x); loadArrow.setAttribute("y1", hy);
      loadArrow.setAttribute("x2", tj.x); loadArrow.setAttribute("y2", tj.y - 11);
      loadHead.setAttribute("points", `${tj.x},${tj.y - 7} ${tj.x - 8},${tj.y - 21} ${tj.x + 8},${tj.y - 21}`);
      moveHandle(loadHandle, tj.x, hy);

      rxnLText.textContent = `R₀ = ${Ry0.toFixed(1)} kN ↑`;
      rxnRText.textContent = `R₄ = ${Ry4.toFixed(1)} kN ↑`;

      addReadout(ctx, [
        ["Load Location", `Joint J${activeJoint} (${loadKN} kN)`],
        ["Node Disp δ_y", `${maxDispMm.toFixed(2)} mm`, "var(--mech-svg-blue)"],
        ["Peak Member", maxDesc, "var(--mech-svg-coral)"],
        ["Solver", "10-DOF [K]{u}={F}"],
      ]);
      ctx.status(`📐 FEM [K]{u}={F} · δ = ${maxDispMm.toFixed(2)} mm · Peak: ${maxDesc}`, "good");
    }

    ctrlRow(ctx, [
      chipGroup(
        [
          { value: "1", label: "Load J1" },
          { value: "2", label: "Load J2" },
          { value: "3", label: "Load J3" },
        ],
        "2",
        (val) => { activeJoint = Number(val); sfx.pop(); render(); },
      ),
    ]);
    render();
  }

  // 5.2: Timoshenko Shear-Deformable Beams
  function mountTimoshenkoShearBeam(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx } = ctx;
    const root = svg("Timoshenko shear beam vs Euler-Bernoulli deflection", "0 0 640 400");
    ctx.stage.append(root);

    let ratioLH = 4.0; // L/h = 2 .. 15
    let kappa = 5 / 6; // rectangular shear factor 5/6 vs I-beam 0.35

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const lenH = handle(hLayer, 360, 120, {
      color: "#0369a1", r: 13, hitR: 26, label: "L/h", pulse: true,
      attrs: { "aria-label": "Drag beam aspect ratio L/h" },
      onDrag: {
        onMove(px) {
          ratioLH = clamp(lerp(2.0, 14.0, (px - 180) / 360), 2.0, 14.0);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // For E/G = 2*(1+nu) = 2.6:
      // w_EB = PL^3 / (3EI), w_shear = PL / (kappa G A)
      // Ratio w_shear / w_EB = (E/G) * (1 / (4 * kappa)) * (h/L)^2 = (2.6 / (4*kappa)) / (L/h)^2
      const shearFrac = 2.6 / (4 * kappa * ratioLH * ratioLH);
      const totalRatio = 1 + shearFrac;

      // Top beam cross-sections tilting vs staying perpendicular
      const x0 = 96, lenPx = 100 + ((ratioLH - 2) / 12) * 340, y0 = 112;
      const beamThick = clamp(76 - ratioLH * 3.5, 22, 68);
      shape(scene, "rect", { x: x0 - 20, y: y0 - 46, width: 20, height: 92, rx: 4, fill: "#475569" });

      const ebPts = [], timPts = [];
      for (let i = 0; i <= 32; i++) {
        const s = i / 32;
        const bx = x0 + s * lenPx;
        const wEB = 26 * 0.5 * s * s * (3 - s);
        const wTim = wEB + 26 * shearFrac * s;
        ebPts.push([bx, y0 + wEB]);
        timPts.push([bx, y0 + wTim]);
      }
      shape(scene, "path", { d: pathFromPoints(ebPts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": beamThick * 0.35, "stroke-opacity": 0.35 });
      shape(scene, "path", { d: pathFromPoints(timPts), fill: "none", stroke: "var(--mech-svg-coral)", "stroke-width": 4 });

      const tip = timPts[timPts.length - 1];
      drawArrow(ctx, scene, tip[0], tip[1] - 40, tip[0], tip[1] - 4, "#be123c", { width: 4 });
      moveHandle(lenH, x0 + lenPx, y0);

      // Bottom chart: % Shear vs Bending vs L/h
      const ox = 96, oy = 334, pw = 450, ph = 135;
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 360, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Aspect Ratio L / h (Stubby ← → Slender)");

      const cPts = [];
      for (let i = 0; i <= 50; i++) {
        const lh = lerp(2.0, 14.0, i / 50);
        const sf = 2.6 / (4 * kappa * lh * lh);
        cPts.push([ox + ((lh - 2) / 12) * pw, oy - clamp((sf / 0.6) * ph, 0, ph)]);
      }
      shape(scene, "path", { d: pathFromPoints(cPts), fill: "none", stroke: "var(--mech-svg-violet)", "stroke-width": 3 });
      const curX = ox + ((ratioLH - 2) / 12) * pw;
      const curY = oy - clamp((shearFrac / 0.6) * ph, 0, ph);
      shape(scene, "circle", { cx: curX, cy: curY, r: 6.5, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });

      addReadout(ctx, [
        ["Slenderness L/h", ratioLH.toFixed(1)],
        ["Shear Factor κ", kappa.toFixed(2)],
        ["Shear / Bending", `${(shearFrac * 100).toFixed(1)}%`, shearFrac > 0.08 ? "var(--mech-svg-coral)" : "var(--mech-svg-green)"],
        ["Total w_Tim / w_EB", `${totalRatio.toFixed(3)}×`],
      ]);
      ctx.status(
        shearFrac > 0.1 ? `⚠️ Stubby beam (L/h=${ratioLH.toFixed(1)}): Shear adds +${(shearFrac * 100).toFixed(0)}% deflection!` : `✅ Slender beam: Euler-Bernoulli accurate within ${(shearFrac * 100).toFixed(1)}%`,
        shearFrac > 0.1 ? "warn" : "good",
      );
    }

    ctrlRow(ctx, [
      chipGroup(
        [
          { value: "0.833", label: "Rect κ=5/6" },
          { value: "0.35", label: "I-Beam κ=0.35" },
        ],
        "0.833",
        (v) => { kappa = Number(v); sfx.pop(); render(); },
      ),
    ]);
    render();
  }

  // 5.3 (Preserved): Lagrangian 2-DOF Modal Vibrations & TMD
  function mountModalVibrations(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx, onCleanup } = ctx;
    const root = svg("2-DOF modal vibration & FRF lab", "0 0 640 400");
    ctx.stage.append(root);

    let omega = 1.95;
    let tmdOn = false;
    let simT = 0;

    shape(root, "rect", { x: 24, y: 18, width: 592, height: 158, rx: 16, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(root, "rect", { x: 40, y: 46, width: 18, height: 100, rx: 4, fill: "#475569" });
    shape(root, "line", { x1: 58, y1: 144, x2: 590, y2: 144, stroke: "var(--mech-svg-axis)", "stroke-width": 3 });

    const sp1 = shape(root, "path", { fill: "none", stroke: "#d97706", "stroke-width": 3.5 });
    const sp2 = shape(root, "path", { fill: "none", stroke: "#d97706", "stroke-width": 3.5 });
    const cart1 = shape(root, "g", { transform: "translate(225, 112)" });
    shape(cart1, "rect", { x: -34, y: -26, width: 68, height: 52, rx: 10, fill: "#0369a1", stroke: "#0f172a", "stroke-width": 2 });
    shape(cart1, "text", { x: 0, y: 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#ffffff" }, "m₁");

    const cart2 = shape(root, "g", { transform: "translate(450, 112)" });
    shape(cart2, "rect", { x: -34, y: -26, width: 68, height: 52, rx: 10, fill: "#047857", stroke: "#0f172a", "stroke-width": 2 });
    shape(cart2, "text", { x: 0, y: 5, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#ffffff" }, "m₂");

    const tmdNode = shape(root, "g", { transform: "translate(450, 112)" });
    function syncTmdNode() {
      tmdNode.replaceChildren();
      if (tmdOn) {
        shape(tmdNode, "line", { x1: 0, y1: -26, x2: 0, y2: -46, stroke: "#6d28d9", "stroke-width": 3 });
        shape(tmdNode, "circle", { cx: 0, cy: -54, r: 11, fill: "#6d28d9", stroke: "#ffffff", "stroke-width": 2 });
      }
    }

    shape(root, "rect", { x: 24, y: 186, width: 592, height: 194, rx: 16, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    const ox = 72, oy = 352, pw = 514, ph = 132;
    shape(root, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
    shape(root, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
    shape(root, "text", { x: ox + pw / 2, y: 372, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Shaker Frequency ω (rad/s)");
    shape(root, "text", { x: 44, y: oy - ph / 2, "text-anchor": "middle", "font-size": 12, "font-weight": 800, transform: `rotate(-90 44 ${oy - ph / 2})` }, "|X(ω)|");

    const frfPath1 = shape(root, "path", { fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3 });
    const frfPath2 = shape(root, "path", { fill: "none", stroke: "var(--mech-svg-green)", "stroke-width": 2.5, "stroke-dasharray": "5 3" });
    const freqLine = shape(root, "line", { y1: oy - ph, y2: oy, stroke: "var(--mech-svg-coral)", "stroke-width": 2.5, "stroke-dasharray": "4 3" });

    function evalFRF(w) {
      const m1 = 1, m2 = 1, k1 = 10, k2 = 10, c = 0.55;
      if (!tmdOn) {
        const d11 = k1 + k2 - w * w * m1, d22 = k2 - w * w * m2, cw = c * w;
        const sol = solveLinear([[d11, -cw, -k2, 0], [cw, d11, 0, -k2], [-k2, 0, d22, -cw], [0, -k2, cw, d22]], [3, 0, 0, 0]);
        return { mag1: Math.hypot(sol[0], sol[1]), mag2: Math.hypot(sol[2], sol[3]), re1: sol[0], im1: sol[1], re2: sol[2], im2: sol[3], reT: 0, imT: 0 };
      }
      const mt = 0.25, kt = mt * 1.95 * 1.95, ct = 0.16;
      const d11 = k1 + k2 - w * w * m1, d22 = k2 + kt - w * w * m2, d33 = kt - w * w * mt;
      const cw = c * w, ctw = ct * w;
      const sol = solveLinear([
        [d11, -cw, -k2, 0, 0, 0],
        [cw, d11, 0, -k2, 0, 0],
        [-k2, 0, d22, -(cw + ctw), -kt, ctw],
        [0, -k2, cw + ctw, d22, -ctw, -kt],
        [0, 0, -kt, ctw, d33, -ctw],
        [0, 0, -ctw, -kt, ctw, d33],
      ], [3, 0, 0, 0, 0, 0]);
      return { mag1: Math.hypot(sol[0], sol[1]), mag2: Math.hypot(sol[2], sol[3]), re1: sol[0], im1: sol[1], re2: sol[2], im2: sol[3], reT: sol[4], imT: sol[5] };
    }

    const wMin = 0.5, wMax = 7.5;
    const wToX = (w) => ox + ((w - wMin) / (wMax - wMin)) * pw;

    const freqHandle = handle(root, wToX(omega), oy - 12, {
      color: "#be123c", r: 12, hitR: 26, label: "ω", pulse: true,
      attrs: { "aria-label": "Drag shaker frequency" },
      onDrag: { onMove(x) { omega = clamp(wMin + ((x - ox) / pw) * (wMax - wMin), wMin, wMax); updateFRFAndReadout(); } },
    });

    function updateFRFAndReadout() {
      let d1 = "", d2 = "";
      for (let i = 0; i <= 110; i++) {
        const w = lerp(wMin, wMax, i / 110);
        const r = evalFRF(w);
        const px = wToX(w).toFixed(1);
        d1 += `${i === 0 ? "M" : "L"} ${px} ${(oy - clamp(r.mag1 * 38, 0, ph - 6)).toFixed(1)} `;
        d2 += `${i === 0 ? "M" : "L"} ${px} ${(oy - clamp(r.mag2 * 38, 0, ph - 6)).toFixed(1)} `;
      }
      frfPath1.setAttribute("d", d1);
      frfPath2.setAttribute("d", d2);
      const fx = wToX(omega);
      freqLine.setAttribute("x1", fx); freqLine.setAttribute("x2", fx);
      moveHandle(freqHandle, fx, oy - 12);

      const cur = evalFRF(omega);
      const modeLabel = omega < 3.4 ? "Mode 1 (In-Phase ⇉)" : "Mode 2 (Out-of-Phase ⇄)";
      addReadout(ctx, [
        ["Frequency ω", `${omega.toFixed(2)} rad/s`],
        ["Amplitude |X₁|", `${cur.mag1.toFixed(2)} m`, "var(--mech-svg-blue)"],
        ["Amplitude |X₂|", `${cur.mag2.toFixed(2)} m`, "var(--mech-svg-green)"],
        ["TMD Status", tmdOn ? "ON (Mode 1 damped)" : "OFF"],
      ]);
      ctx.status(`〰️ ω = ${omega.toFixed(2)} rad/s · ${modeLabel}${tmdOn ? " · TMD Active" : ""}`, tmdOn ? "good" : "warn");
    }

    function springStr(x1, x2, y) {
      let d = `M ${x1.toFixed(1)} ${y}`;
      for (let i = 1; i < 8; i++) d += ` L ${lerp(x1 + 6, x2 - 6, i / 8).toFixed(1)} ${y + (i % 2 ? -9 : 9)}`;
      return d + ` L ${x2.toFixed(1)} ${y}`;
    }

    let raf = 0;
    const loop = () => {
      simT += 0.024;
      const r = evalFRF(omega);
      const scale = 15;
      const x1 = clamp((r.re1 * Math.cos(omega * simT) - r.im1 * Math.sin(omega * simT)) * scale, -44, 44);
      const x2 = clamp((r.re2 * Math.cos(omega * simT) - r.im2 * Math.sin(omega * simT)) * scale, -44, 44);
      const xt = clamp((r.reT * Math.cos(omega * simT) - r.imT * Math.sin(omega * simT)) * scale, -44, 44);

      const c1x = 225 + x1, c2x = 450 + x2;
      cart1.setAttribute("transform", `translate(${c1x.toFixed(1)}, 112)`);
      cart2.setAttribute("transform", `translate(${c2x.toFixed(1)}, 112)`);
      sp1.setAttribute("d", springStr(58, c1x - 34, 112));
      sp2.setAttribute("d", springStr(c1x + 34, c2x - 34, 112));
      if (tmdOn) tmdNode.setAttribute("transform", `translate(${(c2x + xt * 0.6).toFixed(1)}, 112)`);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    const m1Btn = btn("Jump Mode 1", () => { omega = 1.95; sfx.pop(); updateFRFAndReadout(); });
    const m2Btn = btn("Jump Mode 2", () => { omega = 5.12; sfx.pop(); updateFRFAndReadout(); });
    const tmdBtn = btn("Toggle TMD", () => {
      tmdOn = !tmdOn;
      syncTmdNode();
      tmdBtn.classList.toggle("is-active", tmdOn);
      tmdBtn.setAttribute("aria-pressed", String(tmdOn));
      sfx.chime();
      updateFRFAndReadout();
    }, { pressed: false });
    ctrlRow(ctx, [m1Btn, m2Btn, tmdBtn]);
    updateFRFAndReadout();
  }

  // 5.4: Navier-Stokes Blasius Boundary Layer
  function mountBlasiusBoundaryLayer(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx } = ctx;
    const root = svg("Blasius laminar boundary layer profile u/U_inf", "0 0 640 400");
    ctx.stage.append(root);

    let xStation = 0.55; // 0.1..1.0 m
    let uInf = 2.5; // 1.0..6.0 m/s
    const nu = 1.5e-5; // air kinematic viscosity

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const xH = handle(hLayer, 320, 326, {
      color: "#0369a1", r: 13, hitR: 26, label: "x", pulse: true,
      attrs: { "aria-label": "Drag plate station x" },
      onDrag: {
        onMove(px) {
          xStation = clamp(lerp(0.08, 1.0, (px - 80) / 480), 0.08, 1.0);
          render();
        },
      },
    });

    function blasiusVel(eta) {
      // Accurate analytical fit to Blasius f'(eta) reaching 0.99 at eta=5.0
      return Math.tanh(0.49 * eta + 0.028 * eta * eta);
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      const x0 = 80, xEnd = 560, yPlate = 326;
      shape(scene, "rect", { x: x0, y: yPlate, width: xEnd - x0, height: 14, rx: 4, fill: "#475569" });

      // Boundary layer thickness delta_99 = 5.0 * sqrt(nu * x / U)
      const deltaAt = (x) => 5.0 * Math.sqrt((nu * x) / uInf);
      const scaleY = 14000; // px per meter thickness

      const blPts = [[x0, yPlate]];
      for (let i = 1; i <= 50; i++) {
        const xm = lerp(0.01, 1.0, i / 50);
        const px = lerp(x0, xEnd, xm);
        const dPx = clamp(deltaAt(xm) * scaleY, 0, 230);
        blPts.push([px, yPlate - dPx]);
      }
      shape(scene, "path", { d: pathFromPoints(blPts) + ` L ${xEnd} ${yPlate} Z`, fill: "#0369a1", "fill-opacity": 0.14 });
      shape(scene, "path", { d: pathFromPoints(blPts), fill: "none", stroke: "var(--mech-svg-amber)", "stroke-width": 3, "stroke-dasharray": "6 4" });

      // Station x profile arrows
      const px = lerp(x0, xEnd, xStation);
      const dCur = deltaAt(xStation);
      const dPx = clamp(dCur * scaleY, 16, 230);
      shape(scene, "line", { x1: px, y1: yPlate, x2: px, y2: 76, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });

      const profPts = [];
      for (let j = 0; j <= 20; j++) {
        const yy = lerp(yPlate, 76, j / 20);
        const yPhys = ((yPlate - yy) / scaleY);
        const eta = yPhys * Math.sqrt(uInf / (nu * xStation));
        const uRatio = blasiusVel(eta);
        const arrowLen = uRatio * (35 + uInf * 12);
        profPts.push([px + arrowLen, yy]);
        if (j % 3 === 0 && j > 0) {
          drawArrow(ctx, scene, px, yy, px + arrowLen, yy, "var(--mech-svg-blue)", { width: 2.5, headSize: 8 });
        }
      }
      shape(scene, "path", { d: pathFromPoints(profPts), fill: "none", stroke: "var(--mech-svg-coral)", "stroke-width": 3 });
      moveHandle(xH, px, yPlate);

      const reX = (uInf * xStation) / nu;
      addReadout(ctx, [
        ["Station x", `${(xStation * 100).toFixed(0)} cm`],
        ["Freestream U∞", `${uInf.toFixed(1)} m/s`],
        ["Thickness δ₉₉", `${(dCur * 1000).toFixed(2)} mm`, "var(--mech-svg-amber)"],
        ["Local Re_x", `${Math.round(reX).toLocaleString()}`],
      ]);
      ctx.status(`🌊 Blasius δ₉₉ = ${(dCur * 1000).toFixed(2)} mm at x = ${(xStation * 100).toFixed(0)} cm (δ ∝ √x)`, "good");
    }

    ctrlRow(ctx, [
      chipGroup(
        [
          { value: "1.2", label: "Slow 1.2 m/s" },
          { value: "2.5", label: "Med 2.5 m/s" },
          { value: "5.0", label: "Fast 5.0 m/s" },
        ],
        "2.5",
        (v) => { uInf = Number(v); sfx.pop(); render(); },
      ),
    ]);
    render();
  }

  // 5.5: Compressible Supersonic Mach Shock / de Laval Nozzle
  function mountSupersonicLavalNozzle(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Converging-diverging de Laval supersonic nozzle", "0 0 640 400");
    ctx.stage.append(root);

    let pbRatio = 0.36; // back pressure P_b / P_0 (0.10 .. 0.92)
    const gamma = 1.4;

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const pbH = handle(hLayer, 565, 290, {
      color: "#be123c", r: 13, hitR: 26, label: "Pb", pulse: true,
      attrs: { "aria-label": "Drag nozzle back pressure Pb/P0" },
      onDrag: {
        onMove(_x, py) {
          pbRatio = clamp(lerp(0.92, 0.12, (py - 210) / 140), 0.12, 0.92);
          render();
        },
      },
    });

    function areaRatioFromM(M) {
      const term = (2 / (gamma + 1)) * (1 + ((gamma - 1) / 2) * M * M);
      return (1 / M) * Math.pow(term, (gamma + 1) / (2 * (gamma - 1)));
    }

    function solveMFromArea(Ar, supersonic) {
      let lo = supersonic ? 1.001 : 0.04;
      let hi = supersonic ? 3.8 : 0.999;
      for (let it = 0; it < 24; it++) {
        const mid = 0.5 * (lo + hi);
        const f = areaRatioFromM(mid) - Ar;
        if ((supersonic && f > 0) || (!supersonic && f < 0)) hi = mid;
        else lo = mid;
      }
      return 0.5 * (lo + hi);
    }

    function isentropicP(M) {
      return Math.pow(1 + ((gamma - 1) / 2) * M * M, -gamma / (gamma - 1));
    }

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Nozzle geometry: throat at x=0.35 (Ar=1.0), inlet Ar=2.2, exit Ar=2.2
      const ox = 72, pw = 450;
      const areaAt = (xn) => (xn < 0.35 ? 1 + 1.2 * Math.pow((0.35 - xn) / 0.35, 2) : 1 + 1.2 * Math.pow((xn - 0.35) / 0.65, 2));

      // Design exit Mach & shock exit pressure threshold
      const mExitSuper = solveMFromArea(2.2, true); // ~2.30
      const pExitSuper = isentropicP(mExitSuper); // ~0.08
      const pExitSubChoked = isentropicP(solveMFromArea(2.2, false)); // ~0.95
      const m2AfterExitShock = Math.sqrt(((gamma - 1) * mExitSuper * mExitSuper + 2) / (2 * gamma * mExitSuper * mExitSuper - (gamma - 1)));
      const pAfterExitShock = pExitSuper * ((2 * gamma * mExitSuper * mExitSuper - (gamma - 1)) / (gamma + 1));

      // Determine shock position in diverging section if pAfterExitShock < pbRatio < pExitSubChoked
      let shockX = 1.2; // >1 means no shock inside nozzle
      if (pbRatio > pAfterExitShock && pbRatio < 0.88) {
        shockX = lerp(0.98, 0.38, (pbRatio - pAfterExitShock) / (0.88 - pAfterExitShock));
      } else if (pbRatio >= 0.88) {
        shockX = 0.0; // subsonic everywhere
      }

      // Draw nozzle top & bottom walls
      const topPts = [], botPts = [], machPts = [];
      let mExit = 0.4;
      for (let i = 0; i <= 60; i++) {
        const xn = i / 60;
        const px = ox + xn * pw;
        const ar = areaAt(xn);
        const halfH = 18 * ar;
        topPts.push([px, 96 - halfH]);
        botPts.push([px, 96 + halfH]);

        let M = 0.5;
        if (pbRatio >= 0.88) {
          M = solveMFromArea(ar, false) * (1 - (pbRatio - 0.88) * 3.5);
        } else if (xn < 0.35) {
          M = solveMFromArea(ar, false);
        } else if (xn <= shockX) {
          M = solveMFromArea(ar, true);
        } else {
          // Post-shock subsonic deceleration
          const mShockPre = solveMFromArea(areaAt(shockX), true);
          const mPost = Math.sqrt(((gamma - 1) * mShockPre * mShockPre + 2) / (2 * gamma * mShockPre * mShockPre - (gamma - 1)));
          M = lerp(mPost, 0.45, (xn - shockX) / Math.max(0.05, 1 - shockX));
        }
        mExit = M;
        machPts.push([px, 344 - clamp((M / 2.6) * 145, 0, 145)]);
      }

      shape(scene, "path", { d: pathFromPoints(topPts) + " L " + botPts.slice().reverse().map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(" L ") + " Z", fill: "var(--mech-sky)", "fill-opacity": 0.32, stroke: "var(--mech-svg-axis)", "stroke-width": 2.5 });

      if (shockX > 0.35 && shockX <= 1.0) {
        const sx = ox + shockX * pw;
        const sh = 18 * areaAt(shockX);
        shape(scene, "line", { x1: sx, y1: 96 - sh, x2: sx, y2: 96 + sh, stroke: "#be123c", "stroke-width": 5 });
        callout(ctx, scene, sx, 46, "Normal Shock!", { stroke: "var(--mech-svg-coral)", fontSize: 11.5 });
      }

      // Mach plot M(x)
      const oy = 344, ph = 145;
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      const yM1 = oy - (1.0 / 2.6) * ph;
      shape(scene, "line", { x1: ox, y1: yM1, x2: ox + pw, y2: yM1, stroke: "var(--mech-svg-amber)", "stroke-dasharray": "4 4", "stroke-width": 1.8 });
      shape(scene, "text", { x: ox + 6, y: yM1 - 6, "font-size": 11, "font-weight": 800, fill: "var(--mech-svg-amber)" }, "M = 1.0 Sonic");
      shape(scene, "path", { d: pathFromPoints(machPts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3.5 });

      const hy = lerp(210, 350, (0.92 - pbRatio) / 0.8);
      moveHandle(pbH, 565, hy);

      const regime = pbRatio >= 0.88 ? "Unchoked Subsonic" : shockX <= 1.0 ? "Normal Shock Inside" : "Supersonic Design!";
      addReadout(ctx, [
        ["Back Pressure P_b/P₀", pbRatio.toFixed(2)],
        ["Throat Mach", pbRatio < 0.88 ? "1.00 (Choked)" : "< 1.00"],
        ["Exit Mach M_e", mExit.toFixed(2), mExit > 1 ? "var(--mech-svg-green)" : "var(--mech-svg-blue)"],
        ["Nozzle State", regime],
      ]);
      ctx.status(`🚀 P_b/P₀ = ${pbRatio.toFixed(2)} · ${regime} (M_exit = ${mExit.toFixed(2)})`, mExit > 1 ? "good" : "warn");
    }

    ctrlRow(ctx, [
      btn("Subsonic (0.90)", () => { pbRatio = 0.90; sfx.pop(); render(); }),
      btn("Shock Inside (0.42)", () => { pbRatio = 0.42; sfx.pop(); render(); }),
      btn("Supersonic (0.14)", () => { pbRatio = 0.14; sfx.chime(); render(); }, { primary: true }),
    ]);
    render();
  }

  // 5.6: Viscoelastic Maxwell vs Kelvin-Voigt Creep & Relaxation
  function mountViscoelasticMaxwellKV(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx } = ctx;
    const root = svg("Viscoelastic Maxwell vs Kelvin-Voigt creep and relaxation", "0 0 640 400");
    ctx.stage.append(root);

    let model = "kv"; // "maxwell" | "kv" | "sls"
    let tauRatio = 1.0; // viscosity/stiffness time constant tau = eta/E (0.4 .. 2.5 s)
    let mode = "creep"; // "creep" | "relax"

    const ox = 86, oy = 326, pw = 484, ph = 185;
    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const tauH = handle(hLayer, 320, 74, {
      color: "#6d28d9", r: 13, hitR: 26, label: "τ", pulse: true,
      attrs: { "aria-label": "Drag viscoelastic relaxation time constant tau" },
      onDrag: {
        onMove(px) {
          tauRatio = clamp(lerp(0.3, 2.8, (px - 140) / 360), 0.3, 2.8);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Top schematic
      shape(scene, "rect", { x: 64, y: 40, width: 512, height: 68, rx: 12, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)" });
      const hx = 140 + ((tauRatio - 0.3) / 2.5) * 360;
      shape(scene, "line", { x1: 140, y1: 74, x2: 500, y2: 74, stroke: "var(--mech-svg-muted)", "stroke-width": 4 });
      moveHandle(tauH, hx, 74);
      callout(ctx, scene, 320, 50, `${model === "maxwell" ? "Maxwell (Series Spring + Dashpot)" : model === "kv" ? "Kelvin-Voigt (Parallel)" : "Standard Linear Solid"} · τ = ${tauRatio.toFixed(2)} s`, {
        stroke: "var(--mech-svg-violet)", fontSize: 11.5,
      });

      // Bottom response plot
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 356, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Time t (s)  [Step Load ON t=0..5s, OFF t>5s]");
      shape(scene, "text", { x: 46, y: oy - ph / 2, "text-anchor": "middle", "font-size": 12, "font-weight": 800, transform: `rotate(-90 46 ${oy - ph / 2})` }, mode === "creep" ? "Strain ε(t)" : "Stress σ(t)");

      const pts = [];
      for (let i = 0; i <= 100; i++) {
        const t = (i / 100) * 10;
        let val = 0;
        if (mode === "creep") {
          if (model === "maxwell") {
            val = t < 5 ? 0.32 + 0.14 * (t / tauRatio) : 0.14 * (5 / tauRatio); // permanent flow!
          } else if (model === "kv") {
            const val5 = 0.75 * (1 - Math.exp(-5 / tauRatio));
            val = t < 5 ? 0.75 * (1 - Math.exp(-t / tauRatio)) : val5 * Math.exp(-(t - 5) / tauRatio);
          } else {
            const val5 = 0.3 + 0.5 * (1 - Math.exp(-5 / tauRatio));
            val = t < 5 ? 0.3 + 0.5 * (1 - Math.exp(-t / tauRatio)) : (val5 - 0.3) * Math.exp(-(t - 5) / tauRatio);
          }
        } else {
          if (model === "maxwell") val = 0.9 * Math.exp(-t / tauRatio);
          else if (model === "kv") val = 0.75; // infinite initial spike idealization -> constant
          else val = 0.35 + 0.55 * Math.exp(-t / tauRatio);
        }
        pts.push([ox + (t / 10) * pw, oy - clamp(val * ph, 0, ph)]);
      }
      shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3.5 });

      addReadout(ctx, [
        ["Model", model === "maxwell" ? "Maxwell (Fluid)" : model === "kv" ? "Kelvin-Voigt (Solid)" : "SLS (Zener)"],
        ["Experiment", mode === "creep" ? "Creep (Step σ₀)" : "Relaxation (Step ε₀)"],
        ["Time Constant τ", `${tauRatio.toFixed(2)} s`, "var(--mech-svg-violet)"],
        ["Permanent Set", model === "maxwell" && mode === "creep" ? "Yes (Viscous Flow)" : "Recoverable"],
      ]);
      ctx.status(`🍯 ${model.toUpperCase()} ${mode} · τ = η/E = ${tauRatio.toFixed(2)} s`, "good");
    }

    ctrlRow(ctx, [
      chipGroup([{ value: "kv", label: "Kelvin-Voigt" }, { value: "maxwell", label: "Maxwell" }, { value: "sls", label: "SLS" }], "kv", (v) => { model = v; sfx.pop(); render(); }),
      chipGroup([{ value: "creep", label: "Creep ε(t)" }, { value: "relax", label: "Relax σ(t)" }], "creep", (v) => { mode = v; sfx.pop(); render(); }),
    ]);
    render();
  }

  // 5.7: Fracture Mechanics K_I Crack-Tip Intensity
  function mountFractureMechanicsKI(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx } = ctx;
    const root = svg("Mode I crack tip stress intensity factor K_I", "0 0 640 400");
    ctx.stage.append(root);

    let crackMm = 14; // 4 .. 45 mm
    let sigmaMPa = 180; // 60 .. 380 MPa
    let kIc = 48; // MPa sqrt(m): 28 Aluminum, 48 Ti, 80 Steel

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const crackH = handle(hLayer, 180, 200, {
      color: "#be123c", r: 13, hitR: 26, label: "a", pulse: true,
      attrs: { "aria-label": "Drag crack tip length a" },
      onDrag: {
        onMove(px) {
          crackMm = clamp(Math.round(lerp(4, 48, (px - 104) / 140)), 4, 48);
          render();
        },
      },
    });

    const sigH = handle(hLayer, 200, 62, {
      color: "#0369a1", r: 13, hitR: 26, label: "σ",
      attrs: { "aria-label": "Drag remote tensile stress" },
      onDrag: {
        onMove(_x, py) {
          sigmaMPa = clamp(Math.round(lerp(380, 60, (py - 42) / 60)), 60, 380);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 18, width: 592, height: 364, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      // Plate with edge crack on left
      shape(scene, "rect", { x: 88, y: 106, width: 204, height: 188, rx: 8, fill: "#cbd5e1", stroke: "#0f172a", "stroke-width": 2.5 });
      const tipX = 88 + lerp(16, 156, (crackMm - 4) / 44);
      const aM = crackMm / 1000;
      const Y = 1.12; // edge crack geometry factor
      const KI = Y * sigmaMPa * Math.sqrt(Math.PI * aM);
      const fractured = KI >= kIc;

      // Stress concentration halo around crack tip
      shape(scene, "circle", { cx: tipX, cy: 200, r: clamp(KI * 0.75, 10, 52), fill: fractured ? "#be123c" : "#f97316", "fill-opacity": 0.35 });
      shape(scene, "polygon", { points: `88,195 ${tipX},200 88,205`, fill: "#0f172a" });
      moveHandle(crackH, tipX, 200);

      // Remote tensile arrows
      const sy = lerp(42, 100, (380 - sigmaMPa) / 320);
      drawArrow(ctx, scene, 190, 106, 190, sy, "#0369a1", { width: 4.5 });
      drawArrow(ctx, scene, 190, 294, 190, 344, "#0369a1", { width: 4.5 });
      moveHandle(sigH, 190, sy);

      // Right: K_I(r) = K_I / sqrt(2*pi*r) singularity curve
      const ox = 342, oy = 326, pw = 244, ph = 220;
      shape(scene, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
      shape(scene, "text", { x: ox + pw / 2, y: 356, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Distance r ahead of tip");

      const pts = [];
      for (let i = 1; i <= 40; i++) {
        const rMm = lerp(0.4, 12, i / 40);
        const sTip = KI / Math.sqrt(2 * Math.PI * (rMm / 1000));
        pts.push([ox + (rMm / 12) * pw, oy - clamp((sTip / 1400) * ph, 0, ph)]);
      }
      shape(scene, "path", { d: pathFromPoints(pts), fill: "none", stroke: fractured ? "var(--mech-svg-coral)" : "var(--mech-svg-amber)", "stroke-width": 3.5 });

      callout(ctx, scene, 464, 62, `K_I = ${KI.toFixed(1)} vs K_Ic = ${kIc} MPa√m`, {
        stroke: fractured ? "var(--mech-svg-coral)" : "var(--mech-svg-green)",
        fontSize: 12.5,
      });

      addReadout(ctx, [
        ["Crack Length a", `${crackMm} mm`],
        ["Remote Stress σ", `${sigmaMPa} MPa`],
        ["Intensity K_I", `${KI.toFixed(1)} MPa√m`, fractured ? "var(--mech-svg-coral)" : "var(--mech-svg-blue)"],
        ["Fracture Toughness", `${kIc} MPa√m (${fractured ? "UNSTABLE!" : "Safe"})`],
      ]);
      ctx.status(fractured ? `💥 K_I ≥ K_Ic! Brittle crack propagation!` : `⚡ Safe · Safety margin K_Ic/K_I = ${(kIc / KI).toFixed(2)}×`, fractured ? "danger" : "good");
    }

    ctrlRow(ctx, [
      chipGroup(
        [
          { value: "28", label: "Al (K_Ic=28)" },
          { value: "48", label: "Ti (K_Ic=48)" },
          { value: "80", label: "Steel (K_Ic=80)" },
        ],
        "48",
        (v) => { kIc = Number(v); sfx.pop(); render(); },
      ),
    ]);
    render();
  }

  // 5.8 (Preserved + <canvas> SIMP density heatmap): Topology Optimization SIMP & Chaos Lab
  function mountTopologyFEM(ctx) {
    wrapCtx(ctx);
    const { shape, chipGroup, btn, sfx, onCleanup } = ctx;
    const { g2d, svg } = makeCanvasStage(ctx, "Dual-mode SIMP FEM topology optimization and double pendulum");

    let labMode = "fem";
    const femLayer = shape(svg, "g", {});
    const chaosLayer = shape(svg, "g", {});

    // ---------- MODE A: 6x4 2D FEM Topology Optimization + Canvas SIMP Density ----------
    const NX = 6, NY = 4;
    const INIT_SOLID = new Set([0, 1, 2, 3, 6, 9, 10, 15, 16, 17, 22, 23]);
    const rho = Array.from({ length: NX * NY }, (_, i) => (INIT_SOLID.has(i) ? 1.0 : 0.08));

    const Ke = (() => {
      const nu = 0.3;
      const k = [
        1 / 2 - nu / 6, 1 / 8 + nu / 8, -1 / 4 - nu / 12, -1 / 8 + 3 * nu / 8,
        -1 / 4 + nu / 12, -1 / 8 - nu / 8, nu / 6, 1 / 8 - 3 * nu / 8,
      ];
      const M = [
        [k[0], k[1], k[2], k[3], k[4], k[5], k[6], k[7]],
        [k[1], k[0], k[7], k[6], k[5], k[4], k[3], k[2]],
        [k[2], k[7], k[0], k[5], k[6], k[3], k[4], k[1]],
        [k[3], k[6], k[5], k[0], k[7], k[2], k[1], k[4]],
        [k[4], k[5], k[6], k[7], k[0], k[1], k[2], k[3]],
        [k[5], k[4], k[3], k[2], k[1], k[0], k[7], k[6]],
        [k[6], k[3], k[4], k[1], k[2], k[7], k[0], k[5]],
        [k[7], k[2], k[1], k[4], k[3], k[6], k[5], k[0]],
      ];
      const c = 1 / (1 - nu * nu);
      return M.map((r) => r.map((v) => v * c));
    })();

    function solveFEM() {
      const nNodesX = NX + 1, nNodesY = NY + 1;
      const nDof = nNodesX * nNodesY * 2;
      const Kmat = Array.from({ length: nDof }, () => new Array(nDof).fill(0));
      const f = new Array(nDof).fill(0);
      const nid = (ix, iy) => iy * nNodesX + ix;
      for (let ey = 0; ey < NY; ey++) {
        for (let ex = 0; ex < NX; ex++) {
          const eStiff = 0.002 + Math.pow(rho[ey * NX + ex], 3); // SIMP p=3 penalization
          const nodes = [nid(ex, ey), nid(ex + 1, ey), nid(ex + 1, ey + 1), nid(ex, ey + 1)];
          const edofs = nodes.flatMap((n) => [2 * n, 2 * n + 1]);
          for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) Kmat[edofs[r]][edofs[c]] += eStiff * Ke[r][c];
        }
      }
      for (let iy = 0; iy < nNodesY; iy++) {
        const n = nid(0, iy);
        Kmat[2 * n][2 * n] += 1e7;
        Kmat[2 * n + 1][2 * n + 1] += 1e7;
      }
      const loadNode = nid(NX, NY);
      f[2 * loadNode + 1] = 1.0;
      const u = solveLinear(Kmat, f);
      const strainE = [];
      let totalC = 0;
      for (let ey = 0; ey < NY; ey++) {
        for (let ex = 0; ex < NX; ex++) {
          const idx = ey * NX + ex;
          const eStiff = 0.002 + Math.pow(rho[idx], 3);
          const nodes = [nid(ex, ey), nid(ex + 1, ey), nid(ex + 1, ey + 1), nid(ex, ey + 1)];
          const edofs = nodes.flatMap((n) => [2 * n, 2 * n + 1]);
          let ce = 0;
          for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) ce += u[edofs[r]] * Ke[r][c] * u[edofs[c]];
          const eEnergy = eStiff * ce;
          strainE.push(eEnergy);
          totalC += eEnergy;
        }
      }
      return { u, strainE, totalC };
    }

    function simpStep() {
      const { strainE } = solveFEM();
      let minSolid = -1, minE = Infinity, maxVoid = -1, maxE = -1;
      for (let i = 0; i < rho.length; i++) {
        if (rho[i] > 0.5 && i !== NX * NY - 1 && strainE[i] < minE) { minE = strainE[i]; minSolid = i; }
        if (rho[i] <= 0.5 && strainE[i] > maxE) { maxE = strainE[i]; maxVoid = i; }
      }
      const volSum = rho.reduce((a, b) => a + (b > 0.5 ? 1 : 0), 0);
      if (volSum > 12 && minSolid >= 0) rho[minSolid] = 0.08;
      else if (minSolid >= 0 && maxVoid >= 0) { rho[minSolid] = 0.08; rho[maxVoid] = 1.0; }
      sfx.chime();
      renderFEM();
    }

    function renderFEM() {
      femLayer.replaceChildren();
      const { u, strainE, totalC } = solveFEM();
      const maxSE = Math.max(0.01, ...strainE);
      const ox = 112, oy = 56, cw = 72, ch = 72;
      const nNodesX = NX + 1;
      let maxNodeDisp = 1e-6;
      for (let i = 0; i < nNodesX * (NY + 1); i++) maxNodeDisp = Math.max(maxNodeDisp, Math.hypot(u[2 * i], u[2 * i + 1]));
      const dispScale = Math.min(22 / maxNodeDisp, 3.0);

      // Render smooth SIMP density field on <canvas>
      if (g2d) {
        g2d.clearRect(0, 0, 640, 400);
        for (let py = 0; py < NY * ch; py += 6) {
          for (let px = 0; px < NX * cw; px += 6) {
            const ex = clamp(Math.floor(px / cw), 0, NX - 1);
            const ey = clamp(Math.floor(py / ch), 0, NY - 1);
            const d = rho[ey * NX + ex];
            const se = clamp(strainE[ey * NX + ex] / (maxSE * 0.7), 0, 1);
            g2d.fillStyle = d > 0.5
              ? `hsla(${Math.round(210 - se * 195)}, 82%, 44%, 0.45)`
              : "rgba(148, 163, 184, 0.12)";
            g2d.fillRect(ox + px, oy + py, 6, 6);
          }
        }
      }

      shape(femLayer, "rect", { x: ox - 20, y: oy - 6, width: 20, height: NY * ch + 12, rx: 4, fill: "#475569" });
      const nodePt = (ix, iy) => {
        const n = iy * nNodesX + ix;
        return { x: ox + ix * cw + u[2 * n] * dispScale, y: oy + iy * ch + u[2 * n + 1] * dispScale };
      };

      for (let ey = 0; ey < NY; ey++) {
        for (let ex = 0; ex < NX; ex++) {
          const idx = ey * NX + ex;
          const solid = rho[idx] > 0.5;
          const seRatio = clamp(strainE[idx] / (maxSE * 0.7), 0, 1);
          const pts = [nodePt(ex, ey), nodePt(ex + 1, ey), nodePt(ex + 1, ey + 1), nodePt(ex, ey + 1)];
          const polyPts = pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");
          const fill = !solid
            ? "rgba(148,163,184,0.14)"
            : `hsla(${Math.round(210 - seRatio * 195)}, 84%, ${Math.round(48 - seRatio * 8)}%, 0.84)`;
          const cell = shape(femLayer, "polygon", {
            points: polyPts,
            fill,
            stroke: solid ? "#0f172a" : "var(--mech-svg-muted)",
            "stroke-width": solid ? 2 : 1.2,
            "stroke-dasharray": solid ? null : "4 3",
          });
          makeClickable(cell, `Toggle FEM block ${idx + 1}`, () => {
            rho[idx] = solid ? 0.08 : 1.0;
            sfx.pop();
            renderFEM();
          });
        }
      }

      const tip = nodePt(NX, NY);
      drawArrow(ctx, femLayer, tip.x, clamp(tip.y - 44, 16, 360), tip.x, clamp(tip.y, 24, 376), "#be123c", { width: 4.5 });
      shape(femLayer, "text", { x: clamp(tip.x + 12, 20, 610), y: clamp(tip.y - 16, 20, 370), "font-size": 12.5, "font-weight": 800, fill: "var(--mech-svg-coral)" }, "F");

      const solidCount = rho.reduce((a, b) => a + (b > 0.5 ? 1 : 0), 0);
      const volPct = (solidCount / rho.length) * 100;
      const overVol = volPct > 50.1;

      addReadout(ctx, [
        ["Compliance C", totalC.toFixed(2), "var(--mech-svg-blue)"],
        ["Volume Used", `${solidCount}/${rho.length} (${volPct.toFixed(0)}%)`, overVol ? "var(--mech-svg-amber)" : "var(--mech-svg-green)"],
        ["Target Limit", "≤ 50% (12 blocks)"],
      ]);
      ctx.status(overVol ? `⚠️ Volume ${volPct.toFixed(0)}% > 50% — tap blocks to carve!` : `✅ Valid SIMP Design · Compliance C = ${totalC.toFixed(2)}`, overVol ? "warn" : "good");
    }

    // ---------- MODE B: Chaotic Double Pendulum (RK4) ----------
    const gAcc = 9.81, L1p = 1.0, L2p = 1.0, m1p = 1.0, m2p = 1.0;
    let stA = [2.2, 2.4, 0, 0], stB = [2.21, 2.4, 0, 0];
    let chaosRunning = true;
    let trailA = [], trailB = [], phasePts = [];

    function deriv([t1, t2, w1, w2]) {
      const d = t1 - t2;
      const den1 = 2 * m1p + m2p - m2p * Math.cos(2 * d);
      const dw1 = (-gAcc * (2 * m1p + m2p) * Math.sin(t1) - m2p * gAcc * Math.sin(t1 - 2 * t2) - 2 * Math.sin(d) * m2p * (w2 * w2 * L2p + w1 * w1 * L1p * Math.cos(d))) / (L1p * den1);
      const dw2 = (2 * Math.sin(d) * (w1 * w1 * L1p * (m1p + m2p) + gAcc * (m1p + m2p) * Math.cos(t1) + w2 * w2 * L2p * m2p * Math.cos(d))) / (L2p * den1);
      return [w1, w2, dw1, dw2];
    }

    function rk4Step(s, h) {
      const k1 = deriv(s);
      const k2 = deriv(s.map((v, i) => v + 0.5 * h * k1[i]));
      const k3 = deriv(s.map((v, i) => v + 0.5 * h * k2[i]));
      const k4 = deriv(s.map((v, i) => v + h * k3[i]));
      return s.map((v, i) => v + (h / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    }

    const pivX = 210, pivY = 178, pxLen = 76;
    const trailPathB = shape(chaosLayer, "path", { fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 2, "stroke-opacity": 0.65 });
    const trailPathA = shape(chaosLayer, "path", { fill: "none", stroke: "var(--mech-svg-amber)", "stroke-width": 2.5 });
    const rodB1 = shape(chaosLayer, "line", { stroke: "var(--mech-svg-blue)", "stroke-width": 3, "stroke-opacity": 0.45 });
    const rodB2 = shape(chaosLayer, "line", { stroke: "var(--mech-svg-blue)", "stroke-width": 3, "stroke-opacity": 0.45 });
    const rodA1 = shape(chaosLayer, "line", { stroke: "var(--mech-svg-ink)", "stroke-width": 5, "stroke-linecap": "round" });
    const rodA2 = shape(chaosLayer, "line", { stroke: "var(--mech-svg-ink)", "stroke-width": 5, "stroke-linecap": "round" });
    shape(chaosLayer, "circle", { cx: pivX, cy: pivY, r: 6, fill: "var(--mech-svg-ink)" });

    shape(chaosLayer, "rect", { x: 405, y: 42, width: 192, height: 284, rx: 12, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(chaosLayer, "text", { x: 501, y: 64, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Phase Space (θ₁, ω₁)");
    shape(chaosLayer, "line", { x1: 418, y1: 192, x2: 584, y2: 192, stroke: "var(--mech-svg-panel-stroke)" });
    shape(chaosLayer, "line", { x1: 501, y1: 78, x2: 501, y2: 312, stroke: "var(--mech-svg-panel-stroke)" });
    const phasePath = shape(chaosLayer, "path", { fill: "none", stroke: "var(--mech-svg-violet)", "stroke-width": 2 });

    const bob1H = ctx.handle(chaosLayer, pivX, pivY + pxLen, {
      color: "#0369a1", r: 10, hitR: 24, label: "1",
      attrs: { "aria-label": "Drag pendulum bob 1 angle" },
      onDrag: {
        onStart() { chaosRunning = false; },
        onMove(x, y) {
          stA[0] = Math.atan2(x - pivX, y - pivY); stA[2] = 0; stA[3] = 0;
          stB = [stA[0] + 0.01, stA[1], 0, 0];
          trailA = []; trailB = []; phasePts = []; renderChaos();
        },
        onEnd() { chaosRunning = true; sfx.whoosh(); },
      },
    });
    const bob2H = ctx.handle(chaosLayer, pivX, pivY + pxLen * 2, {
      color: "#b45309", r: 11, hitR: 25, label: "2",
      attrs: { "aria-label": "Drag pendulum bob 2 angle" },
      onDrag: {
        onStart() { chaosRunning = false; },
        onMove(x, y) {
          const x1 = pivX + pxLen * Math.sin(stA[0]), y1 = pivY + pxLen * Math.cos(stA[0]);
          stA[1] = Math.atan2(x - x1, y - y1); stA[2] = 0; stA[3] = 0;
          stB = [stA[0] + 0.01, stA[1], 0, 0];
          trailA = []; trailB = []; phasePts = []; renderChaos();
        },
        onEnd() { chaosRunning = true; sfx.whoosh(); },
      },
    });

    function renderChaos() {
      if (g2d) g2d.clearRect(0, 0, 640, 400);
      const ax1 = pivX + pxLen * Math.sin(stA[0]), ay1 = pivY + pxLen * Math.cos(stA[0]);
      const ax2 = ax1 + pxLen * Math.sin(stA[1]), ay2 = ay1 + pxLen * Math.cos(stA[1]);
      const bx1 = pivX + pxLen * Math.sin(stB[0]), by1 = pivY + pxLen * Math.cos(stB[0]);
      const bx2 = bx1 + pxLen * Math.sin(stB[1]), by2 = by1 + pxLen * Math.cos(stB[1]);

      rodA1.setAttribute("x1", pivX); rodA1.setAttribute("y1", pivY); rodA1.setAttribute("x2", ax1); rodA1.setAttribute("y2", ay1);
      rodA2.setAttribute("x1", ax1); rodA2.setAttribute("y1", ay1); rodA2.setAttribute("x2", ax2); rodA2.setAttribute("y2", ay2);
      rodB1.setAttribute("x1", pivX); rodB1.setAttribute("y1", pivY); rodB1.setAttribute("x2", bx1); rodB1.setAttribute("y2", by1);
      rodB2.setAttribute("x1", bx1); rodB2.setAttribute("y1", by1); rodB2.setAttribute("x2", bx2); rodB2.setAttribute("y2", by2);
      moveHandle(bob1H, ax1, ay1); moveHandle(bob2H, ax2, ay2);

      trailPathA.setAttribute("d", pathFromPoints(trailA));
      trailPathB.setAttribute("d", pathFromPoints(trailB));
      phasePath.setAttribute("d", pathFromPoints(phasePts));

      const div = Math.hypot(stA[0] - stB[0], stA[1] - stB[1]);
      addReadout(ctx, [
        ["Angles (θ₁, θ₂)", `${((stA[0] * 180) / Math.PI).toFixed(0)}°, ${((stA[1] * 180) / Math.PI).toFixed(0)}°`],
        ["Twin Offset Δθ", `${div.toFixed(2)} rad`, "var(--mech-svg-blue)"],
        ["Solver", "RK4 Δt = 0.008 s"],
      ]);
      ctx.status(`🌀 Chaotic Double Pendulum · Twin Divergence Δθ = ${div.toFixed(2)} rad`, "good");
    }

    let raf = 0;
    const loop = () => {
      if (labMode === "chaos" && chaosRunning) {
        for (let s = 0; s < 3; s++) { stA = rk4Step(stA, 0.008); stB = rk4Step(stB, 0.008); }
        const ax2 = pivX + pxLen * (Math.sin(stA[0]) + Math.sin(stA[1]));
        const ay2 = pivY + pxLen * (Math.cos(stA[0]) + Math.cos(stA[1]));
        const bx2 = pivX + pxLen * (Math.sin(stB[0]) + Math.sin(stB[1]));
        const by2 = pivY + pxLen * (Math.cos(stB[0]) + Math.cos(stB[1]));
        trailA.push([clamp(ax2, 20, 400), clamp(ay2, 20, 380)]); if (trailA.length > 100) trailA.shift();
        trailB.push([clamp(bx2, 20, 400), clamp(by2, 20, 380)]); if (trailB.length > 100) trailB.shift();
        const wrapT1 = ((((stA[0] + Math.PI) % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI)) - Math.PI;
        phasePts.push([501 + (wrapT1 / Math.PI) * 78, 192 - clamp(stA[2] * 14, -105, 105)]);
        if (phasePts.length > 150) phasePts.shift();
        renderChaos();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    const modeChips = chipGroup(
      [
        { value: "fem", label: "Mode A: Topology FEM" },
        { value: "chaos", label: "Mode B: Double Pendulum" },
      ],
      "fem",
      (val) => { labMode = val; rebuildControls(); },
    );

    function rebuildControls() {
      ctx.controls.replaceChildren();
      ctrlRow(ctx, [modeChips]);
      if (labMode === "fem") {
        ctrlRow(ctx, [
          btn("Auto-SIMP Step", simpStep, { primary: true }),
          btn("Reset 6×4 Mesh", () => { rho.fill(1.0); sfx.pop(); renderFEM(); }),
        ]);
        femLayer.setAttribute("display", "inline");
        chaosLayer.setAttribute("display", "none");
        renderFEM();
      } else {
        ctrlRow(ctx, [
          btn("Reset Twin (Δ=0.01)", () => {
            stA = [2.2, 2.4, 0, 0]; stB = [2.21, 2.4, 0, 0];
            trailA = []; trailB = []; phasePts = [];
            chaosRunning = true; sfx.pop(); renderChaos();
          }, { primary: true }),
        ]);
        femLayer.setAttribute("display", "none");
        chaosLayer.setAttribute("display", "inline");
        renderChaos();
      }
    }
    rebuildControls();
  }

  S.registerUnit("mechanical", "u5-ms-computational-continuum", [
    {
      id: "truss-joints",
      tier: "ms",
      icon: "📐",
      title: "FEM Truss [K]{u}={F}",
      prompt: "Drag the load arrow across the truss joints to inspect axial forces & elastic deflections!",
      speech: {
        en: "Move the load across the truss joints to solve the finite-element stiffness matrix and nodal deflections!",
        fr: "Déplace la charge sur le treillis pour résoudre la matrice de rigidité [K]{u}={F} !",
        zh: "把荷载拖动到桁架的不同节点，求解有限元刚度矩阵与节点弹性位移！",
        yue: "將荷載拖去桁架唔同節點，求解有限元剛度矩陣同埋節點位移！",
      },
      biggerIdea: {
        summary: "Finite Element Analysis assembles bar stiffness matrices into a global system [K]{u} = {F}. Solving for displacements {u} reveals axial tension (blue) and compression (red) simultaneously!",
        formula: "[K]{u} = {F},   k_e = (EA/L) [c² cs −c² −cs; ...]",
        note: "10-DOF 2D linear elastic Warren truss solver with exaggerated visual displacement scaling.",
      },
      mount: mountTrussJoints,
    },
    {
      id: "timoshenko-shear-beam",
      tier: "ms",
      icon: "📏",
      title: "Timoshenko Shear Beams",
      prompt: "Drag beam aspect ratio L/h from stubby to slender to see transverse shear deformation!",
      speech: {
        en: "Shorten a beam until transverse shear deformation makes Timoshenko theory diverge from Euler-Bernoulli!",
        fr: "Raccourcis la poutre pour voir la déformation de cisaillement de Timoshenko dépasser Euler-Bernoulli !",
        zh: "拖动梁的长细比L/h，对比短粗梁中剪切变形对铁木辛柯梁挠度的额外贡献！",
        yue: "拖動條樑長細比L/h，睇下短粗樑入面剪切變形點樣超越歐拉理論！",
      },
      biggerIdea: {
        summary: "Euler-Bernoulli theory assumes cross-sections stay perpendicular to the bent centerline. Thick beams and I-beams also shear sideways like a deck of cards!",
        formula: "w_tip = PL³/(3EI) + PL/(κ G A)",
        note: "Uses shear correction factor κ = 5/6 for solid rectangles and κ ≈ 0.35 for thin-web I-beams.",
      },
      mount: mountTimoshenkoShearBeam,
    },
    {
      id: "modal-vibrations",
      tier: "ms",
      icon: "〰️",
      title: "Lagrangian 2-DOF Modes & TMD",
      prompt: "Drag the shaker frequency ω along the FRF plot to excite Mode 1, Mode 2, or engage TMD!",
      speech: {
        en: "Sweep the shaker frequency to excite Mode 1 and Mode 2, or add a Tuned Mass Damper!",
        fr: "Balaie la fréquence pour exciter les modes propres ou activer l’amortisseur accordé !",
        zh: "拖动激振频率观察一阶同相与二阶反相模态共振，并体验调谐质量阻尼器！",
        yue: "拖動震動頻率睇一階同相定二階反相共振，試下加調諧質量阻尼器！",
      },
      biggerIdea: {
        summary: "A 2-DOF system has two natural frequencies ω₁ (carts move in-phase) and ω₂ (carts move out-of-phase). Attaching a Tuned Mass Damper (TMD) splits and suppresses the target resonance peak.",
        formula: "([K] − ω²[M] + iω[C]) X(ω) = F",
        note: "Same principle protects Taipei 101, bridges, and automotive engine mounts from destructive resonance.",
      },
      mount: mountModalVibrations,
    },
    {
      id: "blasius-boundary-layer",
      tier: "ms",
      icon: "🌊",
      title: "Blasius Boundary Layer",
      prompt: "Drag downstream station x along the flat plate to watch laminar boundary layer δ(x) grow!",
      speech: {
        en: "Slide along the flat plate to watch the viscous Blasius boundary layer thicken downstream!",
        fr: "Déplace la sonde le long de la plaque pour voir la couche limite de Blasius s’épaissir !",
        zh: "沿着平板向下游拖动测量站x，观察布拉修斯层流边界层厚度随√x增长！",
        yue: "沿住平板向下游拖動測點x，睇下布拉修斯邊界層點樣跟住√x變厚！",
      },
      biggerIdea: {
        summary: "Fluid sticks to a solid wall (u = 0) and speeds up smoothly to U∞ across a thin viscous boundary layer whose thickness grows as √(νx/U∞).",
        formula: "2 f''' + f f'' = 0,   δ₉₉ ≈ 5.0 √(ν x / U∞)",
        note: "Laminar similarity solution for zero-pressure-gradient flat plate airflow.",
      },
      mount: mountBlasiusBoundaryLayer,
    },
    {
      id: "supersonic-laval-nozzle",
      tier: "ms",
      icon: "🚀",
      title: "Supersonic de Laval Nozzle",
      prompt: "Lower back pressure P_b/P₀ to push the normal shock wave out of the diverging rocket nozzle!",
      speech: {
        en: "Lower exhaust pressure to choke the throat at Mach 1 and accelerate past Mach 2!",
        fr: "Abaisse la pression aval pour amorcer le col à Mach 1 et accélérer en supersonique !",
        zh: "降低背压比，观察拉瓦尔喷管如何先在喉部达到音速、并在扩张段移动正激波直至全超声速！",
        yue: "調低背壓比，睇下點樣令喉部達到音速並將正激波推出噴管外！",
      },
      biggerIdea: {
        summary: "Below Mach 1, narrowing a pipe speeds flow up. Above Mach 1, you must WIDEN the pipe to accelerate! High back pressure traps a sharp normal shock inside.",
        formula: "dA/A = (M² − 1) du/u",
        note: "Quasi-1D isentropic + Rankine-Hugoniot normal shock model with γ = 1.4.",
      },
      mount: mountSupersonicLavalNozzle,
    },
    {
      id: "viscoelastic-maxwell-kv",
      tier: "ms",
      icon: "🍯",
      title: "Viscoelastic Maxwell vs KV",
      prompt: "Drag relaxation time τ and switch Maxwell vs Kelvin-Voigt under Creep or Stress Relaxation!",
      speech: {
        en: "Compare spring-dashpot circuits to see how viscoelastic polymers creep and relax!",
        fr: "Compare les modèles de Maxwell et Kelvin-Voigt en fluage et relaxation de contrainte !",
        zh: "调节松弛时间常数τ，对比麦克斯韦液体与开尔文-沃伊特固体的蠕变与应力松弛行为！",
        yue: "調較鬆弛時間τ，對比麥克斯韋模型同開爾文-沃伊特模型嘅蠕變同應力鬆弛！",
      },
      biggerIdea: {
        summary: "Polymers and soft tissues act halfway between springs and honey! Series Maxwell flows permanently under load; parallel Kelvin-Voigt recovers completely over time τ = η/E.",
        formula: "Maxwell: σ + τσ̇ = ηε̇   |   KV: σ = Eε + ηε̇",
        note: "Standard Linear Solid (Zener) combines both instantaneous elasticity and bounded creep.",
      },
      mount: mountViscoelasticMaxwellKV,
    },
    {
      id: "fracture-mechanics-ki",
      tier: "ms",
      icon: "⚡",
      title: "Fracture Mechanics K_I",
      prompt: "Grow crack length a or pull remote stress σ toward critical fracture toughness K_Ic!",
      speech: {
        en: "Lengthen the crack or raise stress to see why big cracks break parts long before yield!",
        fr: "Allonge la fissure ou augmente la contrainte vers la ténacité critique K_Ic !",
        zh: "拉长裂纹长度a或增大远场拉应力σ，观察裂尖应力强度因子K_I何时突破断裂韧性！",
        yue: "拉長裂紋a或者加大拉應力σ，睇下幾時會突破斷裂韌性K_Ic！",
      },
      biggerIdea: {
        summary: "Sharp cracks concentrate stress as 1/√r! Even ductile metals shatter catastrophically if the Stress Intensity Factor K_I reaches material toughness K_Ic.",
        formula: "K_I = Y σ √(π a) ≥ K_{Ic},   σ_{yy}(r) ≈ K_I / √(2π r)",
        note: "Linear Elastic Fracture Mechanics (LEFM) for single-edge-notched plate (Y ≈ 1.12).",
      },
      mount: mountFractureMechanicsKI,
    },
    {
      id: "topology-fem",
      tier: "ms",
      icon: "🧩",
      title: "SIMP Topology & Chaos Lab",
      prompt: "Carve 6×4 SIMP FEM density blocks to stiffen the bracket, or test Double Pendulum chaos!",
      speech: {
        en: "Carve finite elements to minimize structural compliance, or test chaos in a double pendulum!",
        fr: "Sculpte les éléments finis pour minimiser la souplesse, ou explore le chaos du double pendule !",
        zh: "雕刻有限元网格优化悬臂梁刚度，或切换双摆模式观察混沌运动！",
        yue: "雕刻有限元網格減低柔度，或者切換雙擺模式睇混沌軌跡！",
      },
      biggerIdea: {
        summary: "SIMP topology optimization penalizes intermediate densities (E = ρ³ E₀) to push material into optimal tension/compression trusses. Mode B integrates a chaotic double pendulum.",
        formula: "min C = fᵀu  s.t.  [K(ρ³)]u = f,  V ≤ 0.5·V₀",
        note: "Mode A solves a 70-DOF Q4 plane-stress FEM system paired with a live <canvas> density field; Mode B integrates coupled Lagrangian ODEs with RK4.",
      },
      mount: mountTopologyFEM,
    },
  ]);
})();
