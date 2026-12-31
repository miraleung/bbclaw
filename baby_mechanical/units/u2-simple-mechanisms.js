/* Unit 2 (Ages 7–12): Mechanisms & Mechanical Advantage (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMechKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout, gearPath, makeClickable } = K;

  // 2.1 (Preserved): Pulleys & Mechanical Advantage
  function mountPulleysAdvantage(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, btn, sfx } = ctx;
    const root = svg("Pulley mechanical advantage simulator", "0 0 640 400");
    ctx.stage.append(root);

    const LOAD_N = 400;
    let rig = 2;
    let pullDist = 20;

    shape(root, "rect", { x: 24, y: 14, width: 592, height: 372, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(root, "rect", { x: 90, y: 26, width: 310, height: 18, rx: 6, fill: "#475569" });
    shape(root, "line", { x1: 44, y1: 368, x2: 596, y2: 368, stroke: "var(--mech-svg-axis)", "stroke-width": 4 });

    const ropeLayer = shape(root, "g", {});
    const pulleyLayer = shape(root, "g", {});
    const crateGroup = shape(root, "g", {});

    shape(root, "rect", { x: 430, y: 50, width: 174, height: 295, rx: 14, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(root, "text", { x: 517, y: 74, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Force vs Distance");
    const forceBar = shape(root, "rect", { x: 456, y: 110, width: 42, height: 140, rx: 8, fill: "#0369a1" });
    const distBar = shape(root, "rect", { x: 536, y: 110, width: 42, height: 140, rx: 8, fill: "#b45309" });
    const forceBarLbl = shape(root, "text", { x: 477, y: 274, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--mech-svg-blue)" }, "Force");
    const distBarLbl = shape(root, "text", { x: 557, y: 274, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--mech-svg-amber)" }, "Travel");
    const workEqLbl = shape(root, "text", { x: 517, y: 320, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--mech-svg-green)" }, "Work = F × d");

    const pullHandle = handle(root, 340, 140, {
      color: "#be123c",
      r: 14,
      hitR: 28,
      label: "↓",
      pulse: true,
      attrs: { "aria-label": "Pull rope handle down" },
      onDrag: {
        onMove(_x, y) {
          pullDist = clamp(y - 95, 0, 220);
          render();
        },
      },
    });

    function drawSheave(cx, cy, r = 20) {
      shape(pulleyLayer, "circle", { cx, cy, r, fill: "#cbd5e1", stroke: "#334155", "stroke-width": 3 });
      shape(pulleyLayer, "circle", { cx, cy, r: 5, fill: "#0f172a" });
    }

    function render() {
      ropeLayer.replaceChildren();
      pulleyLayer.replaceChildren();
      crateGroup.replaceChildren();

      const minBlockY = rig === 1 ? 115 : 118;
      const blockY = Math.max(minBlockY, 250 - pullDist / rig);
      const hy = 95 + pullDist;
      const ropeAttrs = { stroke: "#d97706", "stroke-width": 4, fill: "none", "stroke-linecap": "round" };

      if (rig === 1) {
        shape(ropeLayer, "line", { x1: 220, y1: 68, x2: 220, y2: blockY, ...ropeAttrs });
        shape(ropeLayer, "line", { x1: 260, y1: 68, x2: 340, y2: hy, ...ropeAttrs });
        drawSheave(240, 68, 20);
        shape(pulleyLayer, "line", { x1: 240, y1: 44, x2: 240, y2: 68, stroke: "#334155", "stroke-width": 4 });
      } else if (rig === 2) {
        shape(ropeLayer, "line", { x1: 205, y1: 44, x2: 205, y2: blockY, ...ropeAttrs });
        shape(ropeLayer, "line", { x1: 245, y1: blockY, x2: 245, y2: 70, ...ropeAttrs });
        shape(ropeLayer, "line", { x1: 285, y1: 70, x2: 340, y2: hy, ...ropeAttrs });
        drawSheave(225, blockY, 20);
        drawSheave(265, 70, 20);
        shape(pulleyLayer, "line", { x1: 265, y1: 44, x2: 265, y2: 70, stroke: "#334155", "stroke-width": 4 });
      } else {
        const xs = [185, 212, 238, 265];
        shape(ropeLayer, "line", { x1: xs[0], y1: 44, x2: xs[0], y2: blockY, ...ropeAttrs });
        shape(ropeLayer, "line", { x1: xs[1], y1: blockY, x2: xs[1], y2: 74, ...ropeAttrs });
        shape(ropeLayer, "line", { x1: xs[2], y1: 74, x2: xs[2], y2: blockY, ...ropeAttrs });
        shape(ropeLayer, "line", { x1: xs[3], y1: blockY, x2: xs[3], y2: 74, ...ropeAttrs });
        shape(ropeLayer, "line", { x1: 295, y1: 74, x2: 340, y2: hy, ...ropeAttrs });
        drawSheave(200, blockY, 17);
        drawSheave(252, blockY, 17);
        drawSheave(225, 74, 17);
        drawSheave(278, 74, 17);
        shape(pulleyLayer, "line", { x1: 252, y1: 44, x2: 252, y2: 74, stroke: "#334155", "stroke-width": 4 });
      }

      const crateTop = blockY + (rig === 1 ? 6 : 22);
      shape(crateGroup, "line", { x1: 225, y1: blockY, x2: 225, y2: crateTop + 6, stroke: "#334155", "stroke-width": 3.5 });
      shape(crateGroup, "rect", { x: 185, y: crateTop + 6, width: 80, height: 64, rx: 10, fill: "#0369a1", stroke: "#0f172a", "stroke-width": 2.5 });
      shape(crateGroup, "text", { x: 225, y: crateTop + 44, "text-anchor": "middle", "font-size": 16, "font-weight": 800, fill: "#ffffff" }, `${LOAD_N} N`);

      moveHandle(pullHandle, 340, hy);

      const pullForce = LOAD_N / rig;
      const ropeM = pullDist / 100;
      const liftM = (250 - blockY) / 100;
      const workJ = pullForce * ropeM;

      const fH = (pullForce / LOAD_N) * 145;
      const dH = clamp((ropeM / 2.2) * 145, 6, 145);
      forceBar.setAttribute("y", (255 - fH).toFixed(1));
      forceBar.setAttribute("height", fH.toFixed(1));
      distBar.setAttribute("y", (255 - dH).toFixed(1));
      distBar.setAttribute("height", dH.toFixed(1));
      forceBarLbl.textContent = `${pullForce.toFixed(0)} N`;
      distBarLbl.textContent = `${ropeM.toFixed(2)} m`;
      workEqLbl.textContent = `Work = ${workJ.toFixed(0)} J`;

      addReadout(ctx, [
        ["Mechanical Adv.", `${rig}×`],
        ["Pull Force F", `${pullForce.toFixed(0)} N`, "var(--mech-svg-blue)"],
        ["Rope Pulled d", `${ropeM.toFixed(2)} m`, "var(--mech-svg-amber)"],
        ["Crate Lift h", `${liftM.toFixed(2)} m`, "var(--mech-svg-green)"],
      ]);
      ctx.status(`⛓️ ${rig}× Rigging: Pull ${pullForce.toFixed(0)} N to lift ${LOAD_N} N (${liftM.toFixed(2)} m up)`, "good");
    }

    const rigChips = chipGroup(
      [
        { value: "1", label: "1× Fixed" },
        { value: "2", label: "2× Pulley" },
        { value: "4", label: "4× Tackle" },
      ],
      "2",
      (val) => {
        rig = Number(val);
        sfx.pop();
        render();
      },
    );
    const resetBtn = btn("Lower Load", () => {
      pullDist = 20;
      sfx.whoosh();
      render();
    });
    ctrlRow(ctx, [rigChips, resetBtn]);
    render();
  }

  // 2.2: Compound Gear Trains
  function mountCompoundGearTrains(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, btn, sfx, onCleanup } = ctx;
    const root = svg("Two-stage compound gear train", "0 0 640 400");
    ctx.stage.append(root);

    const MOD = 2.8;
    // Stage 1: G1 (driver on shaft A) meshes G2 (driven on shaft B)
    // Stage 2: G3 (fixed to shaft B!) meshes G4 (output on shaft C)
    let n1 = 10, n2 = 30, n3 = 10, n4 = 30;
    let theta = 0;
    let running = true;

    shape(root, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    const stageLayer = shape(root, "g", {});
    const hLayer = shape(root, "g", {});

    const cA = { x: 145, y: 185 };
    const cB = { x: 320, y: 185 };
    const cC = { x: 495, y: 185 };

    let g1Rot, g2Rot, g3Rot, g4Rot;

    function buildScene() {
      stageLayer.replaceChildren();
      // Shafts bar
      shape(stageLayer, "line", { x1: cA.x, y1: 185, x2: cC.x, y2: 185, stroke: "var(--mech-svg-panel-stroke)", "stroke-width": 10 });

      const addGear = (cx, cy, teeth, fill, onTap, label) => {
        const g = shape(stageLayer, "g", { transform: `translate(${cx}, ${cy})` });
        const rot = shape(g, "g", {});
        shape(rot, "path", { d: gearPath(teeth, teeth * MOD, MOD), fill, stroke: "#0f172a", "stroke-width": 2, "fill-opacity": 0.9 });
        shape(rot, "circle", { cx: 0, cy: 0, r: 10, fill: "var(--mech-svg-panel)", stroke: "#0f172a", "stroke-width": 2 });
        shape(rot, "line", { x1: 0, y1: 0, x2: teeth * MOD * 0.72, y2: 0, stroke: "#ffffff", "stroke-width": 3, "stroke-linecap": "round" });
        makeClickable(g, label, onTap);
        return rot;
      };

      const cycleN = (cur, opts) => opts[(opts.indexOf(cur) + 1) % opts.length];

      g1Rot = addGear(cA.x, cA.y, n1, "#0369a1", () => {
        n1 = cycleN(n1, [10, 15, 20]);
        sfx.pop();
        buildScene();
      }, "Swap G1 input gear teeth");

      // Stacked shaft B: G2 (back, larger) + G3 (front, smaller, locked on same shaft!)
      g2Rot = addGear(cB.x, cB.y, n2, "#b45309", () => {
        n2 = cycleN(n2, [20, 25, 30]);
        sfx.pop();
        buildScene();
      }, "Swap G2 intermediate gear teeth");

      g3Rot = addGear(cB.x, cB.y, n3, "#6d28d9", () => {
        n3 = cycleN(n3, [10, 15, 20]);
        sfx.pop();
        buildScene();
      }, "Swap G3 shaft-B pinion teeth");

      g4Rot = addGear(cC.x, cC.y, n4, "#047857", () => {
        n4 = cycleN(n4, [20, 25, 30]);
        sfx.pop();
        buildScene();
      }, "Swap G4 output gear teeth");

      // Labels below shafts
      callout(ctx, stageLayer, cA.x, 316, `In G₁: ${n1}T`, { fontSize: 12, stroke: "var(--mech-svg-blue)" });
      callout(ctx, stageLayer, cB.x, 316, `Mid G₂=${n2}T / G₃=${n3}T`, { fontSize: 12, stroke: "var(--mech-svg-violet)" });
      callout(ctx, stageLayer, cC.x, 316, `Out G₄: ${n4}T`, { fontSize: 12, stroke: "var(--mech-svg-green)" });

      const r1 = n2 / n1;
      const r2 = n4 / n3;
      const totalR = r1 * r2;
      const inRpm = 90;
      const outRpm = inRpm / totalR;

      addReadout(ctx, [
        ["Stage 1 (G₂/G₁)", `${r1.toFixed(2)}×`],
        ["Stage 2 (G₄/G₃)", `${r2.toFixed(2)}×`],
        ["Total Ratio", `${totalR.toFixed(2)}× Torque`, "var(--mech-svg-green)"],
        ["Output Speed", `${outRpm.toFixed(1)} RPM (from 90)`, "var(--mech-svg-blue)"],
      ]);
      ctx.status(`⚙️ Compound Train: ${r1.toFixed(1)}× × ${r2.toFixed(1)}× = ${totalR.toFixed(2)}× torque boost!`, "good");
    }

    let lastA = 0;
    const crankH = handle(hLayer, cA.x + 30, cA.y, {
      color: "#be123c",
      r: 12,
      hitR: 25,
      label: "↻",
      pulse: true,
      attrs: { "aria-label": "Spin compound input shaft" },
      onDrag: {
        onStart(px, py) {
          running = false;
          runBtn.textContent = "▶ Auto Spin";
          lastA = Math.atan2(py - cA.y, px - cA.x);
        },
        onMove(px, py) {
          const a = Math.atan2(py - cA.y, px - cA.x);
          let da = a - lastA;
          if (da > Math.PI) da -= Math.PI * 2;
          if (da < -Math.PI) da += Math.PI * 2;
          theta += da;
          lastA = a;
          renderAngles();
        },
      },
    });

    function renderAngles() {
      const a1 = theta;
      const a2 = -theta * (n1 / n2);
      const a3 = a2; // locked on shaft B!
      const a4 = -a3 * (n3 / n4); // reverses back to same direction as input!
      const deg = (r) => ((r * 180) / Math.PI).toFixed(2);
      if (g1Rot) g1Rot.setAttribute("transform", `rotate(${deg(a1)})`);
      if (g2Rot) g2Rot.setAttribute("transform", `rotate(${deg(a2)})`);
      if (g3Rot) g3Rot.setAttribute("transform", `rotate(${deg(a3)})`);
      if (g4Rot) g4Rot.setAttribute("transform", `rotate(${deg(a4)})`);
      const rCrank = Math.max(24, n1 * MOD);
      moveHandle(crankH, cA.x + Math.cos(theta) * rCrank, cA.y + Math.sin(theta) * rCrank);
    }

    let raf = 0;
    const tick = () => {
      if (running) {
        theta += 0.05;
        renderAngles();
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    onCleanup(() => cancelAnimationFrame(raf));

    const runBtn = btn("⏸ Pause", () => {
      running = !running;
      runBtn.textContent = running ? "⏸ Pause" : "▶ Auto Spin";
      sfx.pop();
    }, { primary: true });
    const maxBtn = btn("Max 9× Torque", () => {
      n1 = 10; n2 = 30; n3 = 10; n4 = 30;
      sfx.chime();
      buildScene();
    });
    const speedBtn = btn("Overdrive", () => {
      n1 = 20; n2 = 20; n3 = 20; n4 = 20;
      sfx.pop();
      buildScene();
    });
    ctrlRow(ctx, [runBtn, maxBtn, speedBtn]);
    buildScene();
    renderAngles();
  }

  // 2.3 (Preserved): 4-Bar Linkage & Grashof Crank
  function mountFourBarLinkage(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, chipGroup, sfx, onCleanup } = ctx;
    const root = svg("Interactive 4-bar linkage simulator", "0 0 640 400");
    ctx.stage.append(root);

    const O2 = { x: 210, y: 245 };
    let O4 = { x: 430, y: 245 };
    let L2 = 66;
    let L3 = 195;
    let L4 = 128;
    let theta2 = 0.6;
    let autoRun = true;
    let dir = 1;

    shape(root, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    const curvePath = shape(root, "path", { fill: "none", stroke: "var(--mech-svg-violet)", "stroke-width": 3, "stroke-dasharray": "4 3" });
    const groundLine = shape(root, "line", { stroke: "var(--mech-svg-muted)", "stroke-width": 4, "stroke-dasharray": "8 6" });
    const couplerTri = shape(root, "polygon", { fill: "#d97706", "fill-opacity": 0.25, stroke: "#b45309", "stroke-width": 2.5 });
    const link2Line = shape(root, "line", { stroke: "#0369a1", "stroke-width": 8, "stroke-linecap": "round" });
    const link3Line = shape(root, "line", { stroke: "#d97706", "stroke-width": 8, "stroke-linecap": "round" });
    const link4Line = shape(root, "line", { stroke: "#047857", "stroke-width": 8, "stroke-linecap": "round" });

    shape(root, "polygon", { points: `${O2.x},${O2.y} ${O2.x - 14},${O2.y + 22} ${O2.x + 14},${O2.y + 22}`, fill: "#334155" });
    shape(root, "circle", { cx: O2.x, cy: O2.y, r: 7, fill: "#ffffff", stroke: "#0f172a", "stroke-width": 2.5 });
    const pDot = shape(root, "circle", { r: 7, fill: "#6d28d9", stroke: "#ffffff", "stroke-width": 2 });

    function solvePose(t2) {
      const L1 = Math.hypot(O4.x - O2.x, O4.y - O2.y);
      const ax = O2.x + L2 * Math.cos(t2);
      const ay = O2.y + L2 * Math.sin(t2);
      const dx = O4.x - ax;
      const dy = O4.y - ay;
      const d = Math.hypot(dx, dy);
      if (d < 1e-3 || d > L3 + L4 - 0.5 || d < Math.abs(L3 - L4) + 0.5) return null;
      const a = (L3 * L3 - L4 * L4 + d * d) / (2 * d);
      const h = Math.sqrt(Math.max(0, L3 * L3 - a * a));
      const mx = ax + (a * dx) / d;
      const my = ay + (a * dy) / d;
      const bx = mx + (h * dy) / d;
      const by = my - (h * dx) / d;
      const cAngle = Math.atan2(by - ay, bx - ax) - 0.55;
      const px = ax + L3 * 0.62 * Math.cos(cAngle);
      const py = ay + L3 * 0.62 * Math.sin(cAngle);
      return { L1, ax, ay, bx, by, px, py };
    }

    function updateCurveAndStatus() {
      const L1 = Math.hypot(O4.x - O2.x, O4.y - O2.y);
      const arr = [L1, L2, L3, L4].sort((a, b) => a - b);
      const grashof = arr[0] + arr[3] <= arr[1] + arr[2];
      let kind = "Non-Grashof (Rocker)";
      if (grashof) {
        if (Math.abs(arr[0] - L2) < 1) kind = "Crank-Rocker (360°)";
        else if (Math.abs(arr[0] - L1) < 1) kind = "Double-Crank";
        else kind = "Double-Rocker (Grashof)";
      }

      let dStr = "";
      let penUp = true;
      for (let i = 0; i <= 180; i++) {
        const t = (i / 180) * Math.PI * 2;
        const pose = solvePose(t);
        if (!pose) {
          penUp = true;
          continue;
        }
        dStr += `${penUp ? "M" : "L"} ${pose.px.toFixed(1)} ${pose.py.toFixed(1)} `;
        penUp = false;
      }
      curvePath.setAttribute("d", dStr);

      addReadout(ctx, [
        ["Ground L₁", `${L1.toFixed(0)} px`],
        ["Crank L₂", `${L2.toFixed(0)} px`, "var(--mech-svg-blue)"],
        ["s + l vs p + q", `${(arr[0] + arr[3]).toFixed(0)} vs ${(arr[1] + arr[2]).toFixed(0)}`, grashof ? "var(--mech-svg-green)" : "var(--mech-svg-amber)"],
        ["Linkage Type", kind],
      ]);
      ctx.status(grashof ? `✅ Grashof True · ${kind}` : `⚠️ Non-Grashof · ${kind}`, grashof ? "good" : "warn");
    }

    const crankHandle = handle(root, O2.x + L2, O2.y, {
      color: "#0369a1",
      r: 11,
      hitR: 25,
      label: "A",
      pulse: true,
      attrs: { "aria-label": "Drag crank pin" },
      onDrag: {
        onStart() {
          autoRun = false;
          runBtn.textContent = "▶ Spin Crank";
        },
        onMove(x, y) {
          const nextR = clamp(Math.hypot(x - O2.x, y - O2.y), 35, 115);
          const nextT = Math.atan2(y - O2.y, x - O2.x);
          const prevL2 = L2;
          L2 = nextR;
          if (solvePose(nextT)) theta2 = nextT;
          else L2 = prevL2;
          updateCurveAndStatus();
          renderPose();
        },
      },
    });

    const o4Handle = handle(root, O4.x, O4.y, {
      color: "#047857",
      r: 12,
      hitR: 25,
      label: "O4",
      attrs: { "aria-label": "Drag ground pivot O4" },
      onDrag: {
        onMove(x, y) {
          O4.x = clamp(x, 300, 560);
          O4.y = clamp(y, 170, 320);
          if (!solvePose(theta2)) {
            for (let a = 0; a < Math.PI * 2; a += 0.1) {
              if (solvePose(a)) {
                theta2 = a;
                break;
              }
            }
          }
          moveHandle(o4Handle, O4.x, O4.y);
          updateCurveAndStatus();
          renderPose();
        },
      },
    });

    function renderPose() {
      const pose = solvePose(theta2);
      if (!pose) return;
      groundLine.setAttribute("x1", O2.x); groundLine.setAttribute("y1", O2.y);
      groundLine.setAttribute("x2", O4.x); groundLine.setAttribute("y2", O4.y);
      link2Line.setAttribute("x1", O2.x); link2Line.setAttribute("y1", O2.y);
      link2Line.setAttribute("x2", pose.ax); link2Line.setAttribute("y2", pose.ay);
      link3Line.setAttribute("x1", pose.ax); link3Line.setAttribute("y1", pose.ay);
      link3Line.setAttribute("x2", pose.bx); link3Line.setAttribute("y2", pose.by);
      link4Line.setAttribute("x1", O4.x); link4Line.setAttribute("y1", O4.y);
      link4Line.setAttribute("x2", pose.bx); link4Line.setAttribute("y2", pose.by);
      couplerTri.setAttribute("points", `${pose.ax},${pose.ay} ${pose.bx},${pose.by} ${pose.px},${pose.py}`);
      pDot.setAttribute("cx", pose.px); pDot.setAttribute("cy", pose.py);
      moveHandle(crankHandle, pose.ax, pose.ay);
    }

    let raf = 0;
    const loop = () => {
      if (autoRun) {
        const candidate = theta2 + dir * 0.032;
        if (solvePose(candidate)) theta2 = candidate;
        else {
          dir *= -1;
          theta2 += dir * 0.032;
        }
        renderPose();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    const runBtn = btn("⏸ Pause Crank", () => {
      autoRun = !autoRun;
      runBtn.textContent = autoRun ? "⏸ Pause Crank" : "▶ Spin Crank";
      sfx.pop();
    }, { primary: true });
    const presets = chipGroup(
      [
        { value: "crank", label: "Crank-Rocker" },
        { value: "non", label: "Non-Grashof" },
        { value: "drag", label: "Double-Crank" },
      ],
      "crank",
      (val) => {
        if (val === "crank") { O4 = { x: 430, y: 245 }; L2 = 66; L3 = 195; L4 = 128; }
        else if (val === "non") { O4 = { x: 485, y: 245 }; L2 = 95; L3 = 145; L4 = 105; }
        else { O4 = { x: 315, y: 245 }; L2 = 98; L3 = 185; L4 = 148; }
        if (!solvePose(theta2)) theta2 = 0.2;
        moveHandle(o4Handle, O4.x, O4.y);
        updateCurveAndStatus();
        renderPose();
      },
    );
    ctrlRow(ctx, [runBtn, presets]);
    updateCurveAndStatus();
    renderPose();
  }

  // 2.4: Screw Thread Pitch Jack
  function mountScrewThreadPitch(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Screw jack thread pitch and wrench handle", "0 0 640 400");
    ctx.stage.append(root);

    let pitchMm = 4; // 2..12 mm/rev
    let wrenchCm = 25; // 10..45 cm
    let turns = 2.0; // 0..6 turns
    const LOAD_N = 8000;

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const wrenchH = handle(hLayer, 390, 175, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "R",
      pulse: true,
      attrs: { "aria-label": "Drag wrench arm length" },
      onDrag: {
        onMove(px) {
          wrenchCm = clamp(Math.round((px - 220) / 5.2), 10, 45);
          render();
        },
      },
    });

    const pitchH = handle(hLayer, 510, 260, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "p",
      attrs: { "aria-label": "Drag screw thread pitch" },
      onDrag: {
        onMove(_px, py) {
          pitchMm = clamp(Math.round((330 - py) / 14), 2, 12);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "rect", { x: 64, y: 332, width: 340, height: 24, rx: 8, fill: "#475569" });

      // Jack base collar
      shape(scene, "polygon", { points: "160,332 186,230 254,230 280,332", fill: "#64748b", stroke: "#0f172a", "stroke-width": 2.5 });
      const liftMm = turns * pitchMm;
      const liftPx = clamp(liftMm * 1.1, 0, 76);
      const shaftTop = 185 - liftPx;

      // Threaded shaft
      shape(scene, "rect", { x: 202, y: shaftTop, width: 36, height: 230 - shaftTop, fill: "#cbd5e1", stroke: "#0f172a", "stroke-width": 2 });
      const threadStep = clamp(pitchMm * 2.1, 5, 22);
      for (let ty = shaftTop + 6; ty < 226; ty += threadStep) {
        shape(scene, "line", { x1: 200, y1: ty, x2: 240, y2: ty + 4, stroke: "#475569", "stroke-width": 2.5 });
      }

      // Heavy Load block on top
      shape(scene, "rect", { x: 140, y: shaftTop - 52, width: 160, height: 52, rx: 10, fill: "#0369a1", stroke: "#0f172a", "stroke-width": 2.5 });
      shape(scene, "text", { x: 220, y: shaftTop - 21, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#ffffff" }, `🚗 Load ${LOAD_N} N`);

      // Wrench arm
      const armEndX = 220 + wrenchCm * 5.2;
      const wy = shaftTop + 14;
      shape(scene, "line", { x1: 220, y1: wy, x2: armEndX, y2: wy, stroke: "#0369a1", "stroke-width": 9, "stroke-linecap": "round" });
      shape(scene, "circle", { cx: 220, cy: wy, r: 12, fill: "#0f172a" });
      moveHandle(wrenchH, armEndX, wy);

      // Right gauge box for pitch p
      shape(scene, "rect", { x: 472, y: 120, width: 112, height: 210, rx: 14, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "text", { x: 528, y: 144, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Thread Pitch");
      shape(scene, "line", { x1: 528, y1: 160, x2: 528, y2: 306, stroke: "var(--mech-svg-axis)", "stroke-width": 4 });
      const py = 330 - pitchMm * 14;
      moveHandle(pitchH, 528, py);
      shape(scene, "text", { x: 528, y: 320, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--mech-svg-amber)" }, `p = ${pitchMm} mm`);

      const rM = wrenchCm / 100;
      const pM = pitchMm / 1000;
      const ma = (2 * Math.PI * rM) / pM;
      const handForce = LOAD_N / ma;

      callout(ctx, scene, 330, 56, `MA = 2πR/p = ${ma.toFixed(0)}× · Hand Force = ${handForce.toFixed(1)} N`, {
        stroke: "var(--mech-svg-green)",
        fontSize: 12.5,
      });

      addReadout(ctx, [
        ["Wrench Arm R", `${wrenchCm} cm`],
        ["Thread Pitch p", `${pitchMm} mm/rev`],
        ["Mech. Adv.", `${ma.toFixed(0)}×`, "var(--mech-svg-green)"],
        ["Hand Force", `${handForce.toFixed(1)} N (lifts 8000 N)`, "var(--mech-svg-blue)"],
      ]);
      ctx.status(`🔩 ${ma.toFixed(0)}× Screw Advantage: ${handForce.toFixed(1)} N pushes up ${LOAD_N} N!`, "good");
    }

    const turnBtn = btn("↻ +1 Turn", () => {
      turns = (turns + 1) % 7;
      sfx.pop();
      render();
    }, { primary: true });
    const fineBtn = btn("Fine Thread (2 mm)", () => {
      pitchMm = 2;
      wrenchCm = 40;
      sfx.chime();
      render();
    });
    ctrlRow(ctx, [turnBtn, fineBtn]);
    render();
  }

  // 2.5: Cam & Follower Profiles
  function mountCamFollowerProfiles(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, btn, sfx, onCleanup } = ctx;
    const root = svg("Cam and follower profile tracer", "0 0 640 400");
    ctx.stage.append(root);

    let camType = "egg"; // "egg" | "heart" | "snail"
    let ecc = 26; // 10..38 px
    let theta = 0.4;
    let autoSpin = true;

    shape(root, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    // Right lift chart frame
    shape(root, "rect", { x: 332, y: 42, width: 266, height: 316, rx: 14, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(root, "text", { x: 465, y: 66, "text-anchor": "middle", "font-size": 13, "font-weight": 800 }, "Follower Lift y(θ)");
    shape(root, "line", { x1: 354, y1: 310, x2: 580, y2: 310, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
    shape(root, "line", { x1: 354, y1: 96, x2: 354, y2: 310, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });

    const camCenter = { x: 175, y: 248 };
    const camPath = shape(root, "path", { fill: "#d97706", "fill-opacity": 0.85, stroke: "#0f172a", "stroke-width": 2.5 });
    shape(root, "circle", { cx: camCenter.x, cy: camCenter.y, r: 8, fill: "#0f172a" });
    const followerRod = shape(root, "line", { x1: camCenter.x, y1: 60, x2: camCenter.x, y2: 180, stroke: "#0369a1", "stroke-width": 7, "stroke-linecap": "round" });
    const followerGuide = shape(root, "rect", { x: camCenter.x - 16, y: 88, width: 32, height: 38, rx: 5, fill: "#475569" });
    const roller = shape(root, "circle", { cx: camCenter.x, cy: 180, r: 10, fill: "#0369a1", stroke: "#ffffff", "stroke-width": 2 });

    const liftCurve = shape(root, "path", { fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3 });
    const liftDot = shape(root, "circle", { r: 6, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });

    function camRadius(ang) {
      const base = 44;
      const a = ((ang % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
      if (camType === "egg") {
        return base + ecc * (0.5 + 0.5 * Math.cos(a));
      }
      if (camType === "heart") {
        return base + ecc * (0.5 + 0.5 * Math.cos(2 * a));
      }
      // snail drop cam: linear rise 0..2pi then sharp drop
      return base + ecc * (a / (Math.PI * 2));
    }

    const phaseH = handle(root, 354, 310, {
      color: "#be123c",
      r: 11,
      hitR: 25,
      label: "θ",
      pulse: true,
      attrs: { "aria-label": "Drag cam shaft angle" },
      onDrag: {
        onStart() {
          autoSpin = false;
          runBtn.textContent = "▶ Spin Cam";
        },
        onMove(px) {
          theta = clamp(((px - 354) / 220) * Math.PI * 2, 0, Math.PI * 2);
          render();
        },
      },
    });

    function render() {
      // Build cam body rotated by theta: at shaft angle theta, top contact corresponds to local cam angle (theta)
      const pts = [];
      for (let i = 0; i <= 72; i++) {
        const localA = (i / 72) * Math.PI * 2;
        const r = camRadius(localA);
        // Rotate so localA = theta aligns with -pi/2 (straight up toward follower!)
        const worldA = -Math.PI / 2 + (localA - theta);
        pts.push([camCenter.x + r * Math.cos(worldA), camCenter.y + r * Math.sin(worldA)]);
      }
      camPath.setAttribute("d", pathFromPoints(pts) + " Z");

      const rTop = camRadius(theta);
      const liftPx = rTop - 44;
      const rollerY = camCenter.y - rTop - 10;
      roller.setAttribute("cy", rollerY.toFixed(1));
      followerRod.setAttribute("y1", (rollerY - 96).toFixed(1));
      followerRod.setAttribute("y2", rollerY.toFixed(1));

      // Plot lift curve y(a) over 0..2pi
      const cPts = [];
      for (let i = 0; i <= 90; i++) {
        const a = (i / 90) * Math.PI * 2;
        const lVal = camRadius(a) - 44;
        cPts.push([354 + (a / (Math.PI * 2)) * 220, 310 - lVal * 4.5]);
      }
      liftCurve.setAttribute("d", pathFromPoints(cPts));

      const dotX = 354 + (((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) / (Math.PI * 2) * 220;
      const dotY = 310 - liftPx * 4.5;
      liftDot.setAttribute("cx", dotX.toFixed(1));
      liftDot.setAttribute("cy", dotY.toFixed(1));
      moveHandle(phaseH, dotX, 310);

      const deg = Math.round((((theta % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2)) * (180 / Math.PI));
      addReadout(ctx, [
        ["Cam Profile", camType === "egg" ? "Egg (1-Lobe)" : camType === "heart" ? "2-Lobe Sym." : "Snail Drop Cam"],
        ["Shaft Angle θ", `${deg}°`],
        ["Follower Lift", `${(liftPx * 0.6).toFixed(1)} mm`, "var(--mech-svg-blue)"],
        ["Max Stroke", `${(ecc * 0.6).toFixed(1)} mm`, "var(--mech-svg-green)"],
      ]);
      ctx.status(`🥚 ${camType.toUpperCase()} Cam · θ = ${deg}° · Lift = ${(liftPx * 0.6).toFixed(1)} mm`, "good");
    }

    let raf = 0;
    const loop = () => {
      if (autoSpin) {
        theta = (theta + 0.032) % (Math.PI * 2);
        render();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    const camChips = chipGroup(
      [
        { value: "egg", label: "Egg" },
        { value: "heart", label: "2-Lobe" },
        { value: "snail", label: "Snail" },
      ],
      "egg",
      (v) => {
        camType = v;
        sfx.pop();
        render();
      },
    );
    const runBtn = btn("⏸ Pause", () => {
      autoSpin = !autoSpin;
      runBtn.textContent = autoSpin ? "⏸ Pause" : "▶ Spin Cam";
      sfx.pop();
    }, { primary: true });
    ctrlRow(ctx, [camChips, runBtn]);
    render();
  }

  // 2.6: Friction Clutch Grip
  function mountFrictionClutchGrip(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx, onCleanup } = ctx;
    const root = svg("Friction clutch plates coupling engine to wheel", "0 0 640 400");
    ctx.stage.append(root);

    let mu = 0.45; // 0.45 dry, 0.12 oiled
    let normalForce = 320; // 40..600 N
    const loadTorque = 24; // N·m
    const rEff = 0.14; // m
    let thetaIn = 0;
    let thetaOut = 0;

    shape(root, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    // Left engine plate, right output plate
    shape(root, "rect", { x: 60, y: 155, width: 120, height: 40, rx: 6, fill: "#475569" });
    shape(root, "text", { x: 120, y: 180, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ffffff" }, "Engine Shaft");
    const flyDisk = shape(root, "rect", { x: 180, y: 92, width: 32, height: 166, rx: 8, fill: "#0369a1", stroke: "#0f172a", "stroke-width": 2.5 });

    const outDiskGroup = shape(root, "g", {});
    const outShaft = shape(root, "rect", { x: 350, y: 155, width: 160, height: 40, rx: 6, fill: "#047857" });
    shape(root, "text", { x: 430, y: 180, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#ffffff" }, "Wheel Drive");

    // Spin indicator dials at bottom
    shape(root, "circle", { cx: 140, cy: 314, r: 34, fill: "var(--mech-svg-panel-alt)", stroke: "#0369a1", "stroke-width": 3 });
    const dialIn = shape(root, "line", { x1: 140, y1: 314, x2: 140, y2: 284, stroke: "#0369a1", "stroke-width": 4, "stroke-linecap": "round" });
    shape(root, "circle", { cx: 480, cy: 314, r: 34, fill: "var(--mech-svg-panel-alt)", stroke: "#047857", "stroke-width": 3 });
    const dialOut = shape(root, "line", { x1: 480, y1: 314, x2: 480, y2: 284, stroke: "#047857", "stroke-width": 4, "stroke-linecap": "round" });
    const slipPill = shape(root, "rect", { x: 185, y: 40, width: 170, height: 30, rx: 10, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)", "stroke-width": 1.5 });
    const slipSpark = shape(root, "text", { x: 270, y: 60, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800, fill: "var(--mech-svg-coral)" }, "");

    const clampH = handle(root, 260, 175, {
      color: "#b45309",
      r: 14,
      hitR: 28,
      label: "←",
      pulse: true,
      attrs: { "aria-label": "Push clutch plate leftward to clamp" },
      onDrag: {
        onMove(px) {
          normalForce = clamp(Math.round((340 - px) * 5.2), 40, 620);
          renderStatic();
        },
      },
    });

    function renderStatic() {
      const gap = clamp(44 - (normalForce / 620) * 44, 0, 44);
      const px = 214 + gap;
      outDiskGroup.replaceChildren();
      shape(outDiskGroup, "rect", { x: px, y: 98, width: 26, height: 154, rx: 6, fill: mu > 0.3 ? "#d97706" : "#64748b", stroke: "#0f172a", "stroke-width": 2 });
      shape(outDiskGroup, "rect", { x: px + 26, y: 140, width: 30, height: 70, rx: 6, fill: "#047857", stroke: "#0f172a", "stroke-width": 2 });
      moveHandle(clampH, px + 41, 175);

      const tauMax = mu * normalForce * rEff;
      const locked = tauMax >= loadTorque;
      const slipPct = locked ? 0 : Math.round((1 - tauMax / loadTorque) * 100);
      slipSpark.textContent = locked ? "🔒 LOCKED" : `🔥 SLIPPING ${slipPct}%`;
      slipSpark.setAttribute("fill", locked ? "var(--mech-svg-green)" : "var(--mech-svg-coral)");
      slipPill.setAttribute("stroke", locked ? "var(--mech-svg-green)" : "var(--mech-svg-coral)");

      addReadout(ctx, [
        ["Clamp Force F_N", `${normalForce} N`],
        ["Friction μ", mu.toFixed(2)],
        ["Max Torque τ_max", `${tauMax.toFixed(1)} N·m`, locked ? "var(--mech-svg-green)" : "var(--mech-svg-coral)"],
        ["Required Load", `${loadTorque} N·m (${locked ? "No Slip" : "Slipping"})`],
      ]);
      ctx.status(
        locked ? `🔒 Clutch Locked! τ_max = ${tauMax.toFixed(1)} ≥ ${loadTorque} N·m` : `🔥 Clutch Slipping! Squeeze harder (${tauMax.toFixed(1)} < ${loadTorque} N·m)`,
        locked ? "good" : "warn",
      );
    }

    let raf = 0;
    const tick = () => {
      const tauMax = mu * normalForce * rEff;
      const ratio = clamp(tauMax / loadTorque, 0, 1);
      thetaIn += 0.08;
      thetaOut += 0.08 * ratio;
      dialIn.setAttribute("x2", (140 + Math.cos(thetaIn) * 28).toFixed(1));
      dialIn.setAttribute("y2", (314 + Math.sin(thetaIn) * 28).toFixed(1));
      dialOut.setAttribute("x2", (480 + Math.cos(thetaOut) * 28).toFixed(1));
      dialOut.setAttribute("y2", (314 + Math.sin(thetaOut) * 28).toFixed(1));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    onCleanup(() => cancelAnimationFrame(raf));

    const padChips = chipGroup(
      [
        { value: "0.45", label: "Dry Pad (μ=0.45)" },
        { value: "0.14", label: "Oiled Pad (μ=0.14)" },
      ],
      "0.45",
      (v) => {
        mu = Number(v);
        sfx.pop();
        renderStatic();
      },
    );
    ctrlRow(ctx, [padChips]);
    renderStatic();
  }

  // 2.7: Center-of-Mass Tipper
  function mountCenterOfMassTipper(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Center of mass stability and tipping angle", "0 0 640 400");
    ctx.stage.append(root);

    let slopeDeg = 14; // 0..46 deg
    let cargoH = 55; // 20..125 px above bed

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const slopeH = handle(hLayer, 510, 260, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "∠",
      pulse: true,
      attrs: { "aria-label": "Drag ramp tilt angle" },
      onDrag: {
        onMove(_x, py) {
          slopeDeg = clamp(Math.round((336 - py) / 4.2), 0, 46);
          render();
        },
      },
    });

    const cargoHandle = handle(hLayer, 300, 180, {
      color: "#0369a1",
      r: 15,
      hitR: 28,
      label: "CM",
      attrs: { "aria-label": "Raise or lower cargo center of mass" },
      onDrag: {
        onMove(_x, py) {
          cargoH = clamp(Math.round(280 - py), 24, 130);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });

      const rad = (slopeDeg * Math.PI) / 180;
      const pivX = 120, pivY = 336;
      const rampLen = 430;
      const endX = pivX + rampLen * Math.cos(rad);
      const endY = pivY - rampLen * Math.sin(rad);

      shape(scene, "line", { x1: 60, y1: pivY, x2: 580, y2: pivY, stroke: "var(--mech-svg-axis)", "stroke-width": 3 });
      shape(scene, "line", { x1: pivX, y1: pivY, x2: endX, y2: endY, stroke: "#64748b", "stroke-width": 8, "stroke-linecap": "round" });

      // Truck wheelbase centered at s = 215 along ramp
      const halfBase = 56;
      const sMid = 215;
      const bx = pivX + sMid * Math.cos(rad);
      const by = pivY - sMid * Math.sin(rad);
      const nx = -Math.sin(rad); // upward normal x (screen y is down, so normal pointing up-left is (-sin, -cos))
      const ny = -Math.cos(rad);

      // Center of mass in world coords
      const cmX = bx + nx * (cargoH + 20);
      const cmY = by + ny * (cargoH + 20);

      // Tipping threshold: tan(theta_tip) = halfBase / (cargoH + 20)
      const tipDeg = (Math.atan2(halfBase, cargoH + 20) * 180) / Math.PI;
      const tipped = slopeDeg > tipDeg;
      const extraTip = tipped ? clamp((slopeDeg - tipDeg) * 1.4, 0, 28) : 0;

      const truckG = shape(scene, "g", {
        transform: `translate(${bx.toFixed(1)}, ${by.toFixed(1)}) rotate(${(-slopeDeg - extraTip).toFixed(1)})`,
      });
      // Wheels
      shape(truckG, "circle", { cx: -halfBase, cy: -14, r: 14, fill: "#0f172a" });
      shape(truckG, "circle", { cx: halfBase, cy: -14, r: 14, fill: "#0f172a" });
      // Chassis & tall cargo
      shape(truckG, "rect", { x: -72, y: -42, width: 144, height: 22, rx: 6, fill: "#047857", stroke: "#0f172a", "stroke-width": 2 });
      shape(truckG, "rect", { x: -42, y: -(cargoH + 34), width: 84, height: cargoH, rx: 8, fill: "#0369a1", stroke: "#0f172a", "stroke-width": 2 });

      // Plumb line straight down from CM
      const plumbEndY = Math.min(358, pivY + 12);
      shape(scene, "line", { x1: cmX, y1: cmY, x2: cmX, y2: plumbEndY, stroke: tipped ? "var(--mech-svg-coral)" : "var(--mech-svg-green)", "stroke-width": 3, "stroke-dasharray": "6 4" });
      shape(scene, "circle", { cx: cmX, cy: cmY, r: 7, fill: tipped ? "#be123c" : "#047857", stroke: "#ffffff", "stroke-width": 2 });

      // Support base projection on ground
      const leftWheelX = bx - halfBase * Math.cos(rad);
      const rightWheelX = bx + halfBase * Math.cos(rad);
      shape(scene, "circle", { cx: leftWheelX, cy: pivY, r: 5, fill: "#b45309" });

      moveHandle(slopeH, endX, endY);
      moveHandle(cargoHandle, cmX, cmY);

      addReadout(ctx, [
        ["Ramp Slope θ", `${slopeDeg}°`],
        ["CM Height h", `${cargoH + 20} px`],
        ["Critical Tip θ_tip", `${tipDeg.toFixed(1)}°`, "var(--mech-svg-amber)"],
        ["Stability", tipped ? "TIPPING OVER!" : "Stable (Inside Base)", tipped ? "var(--mech-svg-coral)" : "var(--mech-svg-green)"],
      ]);
      ctx.status(
        tipped ? `💥 Plumb line passed the downhill wheel! (θ > ${tipDeg.toFixed(1)}°)` : `✅ Stable! Tip threshold is ${tipDeg.toFixed(1)}°`,
        tipped ? "danger" : "good",
      );
    }

    const lowBtn = btn("Low & Stable", () => {
      cargoH = 32;
      slopeDeg = 18;
      sfx.chime();
      render();
    }, { primary: true });
    const tallBtn = btn("Tall Load Test", () => {
      cargoH = 120;
      slopeDeg = 28;
      sfx.pop();
      render();
    });
    ctrlRow(ctx, [lowBtn, tallBtn]);
    render();
  }

  // 2.8: Bicycle Chain Ratios
  function mountBicycleChainRatios(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx, onCleanup } = ctx;
    const root = svg("Bicycle chainring and cassette drivetrain", "0 0 640 400");
    ctx.stage.append(root);

    let frontT = 44; // 30, 44, 52
    let rearT = 18; // 12, 18, 28
    let gradePct = 4; // 0..16%
    let pedalAngle = 0;

    shape(root, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    const rearC = { x: 185, y: 215 };
    const frontC = { x: 430, y: 215 };

    const chainLayer = shape(root, "g", { "pointer-events": "none" });
    const gearLayer = shape(root, "g", {});
    const hLayer = shape(root, "g", {});

    let frontRot, rearRot;

    function rebuild() {
      chainLayer.replaceChildren();
      gearLayer.replaceChildren();

      const rFront = frontT * 1.45;
      const rRear = rearT * 1.45;

      // Chain tangents
      shape(chainLayer, "line", { x1: rearC.x, y1: rearC.y - rRear, x2: frontC.x, y2: frontC.y - rFront, stroke: "#475569", "stroke-width": 5 });
      shape(chainLayer, "line", { x1: rearC.x, y1: rearC.y + rRear, x2: frontC.x, y2: frontC.y + rFront, stroke: "#475569", "stroke-width": 5 });

      const rg = shape(gearLayer, "g", { transform: `translate(${rearC.x}, ${rearC.y})` });
      shape(rg, "circle", { cx: 0, cy: 0, r: 95, fill: "none", stroke: "#334155", "stroke-width": 8 });
      rearRot = shape(rg, "g", {});
      shape(rearRot, "path", { d: gearPath(rearT, rRear, 2.0), fill: "#047857", stroke: "#0f172a", "stroke-width": 2 });
      shape(rearRot, "circle", { cx: 0, cy: 0, r: 10, fill: "#0f172a" });
      makeClickable(rg, "Change rear cog teeth", () => {
        const opts = [12, 18, 28];
        rearT = opts[(opts.indexOf(rearT) + 1) % opts.length];
        sfx.pop();
        rebuild();
      });

      const fg = shape(gearLayer, "g", { transform: `translate(${frontC.x}, ${frontC.y})` });
      frontRot = shape(fg, "g", {});
      shape(frontRot, "path", { d: gearPath(frontT, rFront, 2.0), fill: "#0369a1", stroke: "#0f172a", "stroke-width": 2 });
      shape(frontRot, "line", { x1: 0, y1: 0, x2: 52, y2: 0, stroke: "#be123c", "stroke-width": 6, "stroke-linecap": "round" });
      shape(frontRot, "circle", { cx: 0, cy: 0, r: 10, fill: "#0f172a" });
      makeClickable(fg, "Change front chainring teeth", () => {
        const opts = [30, 44, 52];
        frontT = opts[(opts.indexOf(frontT) + 1) % opts.length];
        sfx.pop();
        rebuild();
      });

      const ratio = frontT / rearT;
      const wheelCirc = 2.1; // m
      const cadenceRpm = 75;
      const speedKmh = (cadenceRpm * ratio * wheelCirc * 60) / 1000;
      const pedalForceN = 140 * (1 + gradePct * 0.14) * ratio;

      callout(ctx, chainLayer, 320, 56, `Hill Grade ${gradePct}% · Speed ${speedKmh.toFixed(1)} km/h · Pedal Push ${pedalForceN.toFixed(0)} N`, {
        stroke: pedalForceN > 450 ? "var(--mech-svg-coral)" : "var(--mech-svg-green)",
        fontSize: 12,
      });

      addReadout(ctx, [
        ["Drivetrain", `${frontT}T Front → ${rearT}T Rear`],
        ["Gear Ratio", `${ratio.toFixed(2)}× wheel turns/pedal`],
        ["Bike Speed", `${speedKmh.toFixed(1)} km/h @ 75 RPM`, "var(--mech-svg-blue)"],
        ["Pedal Push", `${pedalForceN.toFixed(0)} N`, pedalForceN > 450 ? "var(--mech-svg-coral)" : "var(--mech-svg-green)"],
      ]);
      ctx.status(
        pedalForceN > 450 ? "🥵 Too hard for this hill! Pick small Front + big Rear!" : `🚲 Smooth gear (${ratio.toFixed(2)}×) for ${gradePct}% grade!`,
        pedalForceN > 450 ? "warn" : "good",
      );
    }

    const gradeH = handle(hLayer, 560, 290, {
      color: "#b45309",
      r: 13,
      hitR: 26,
      label: "⛰",
      pulse: true,
      attrs: { "aria-label": "Drag hill steepness" },
      onDrag: {
        onMove(_px, py) {
          gradePct = clamp(Math.round((330 - py) / 14), 0, 16);
          moveHandle(gradeH, 560, 330 - gradePct * 14);
          rebuild();
        },
      },
    });

    let raf = 0;
    const tick = () => {
      pedalAngle = (pedalAngle + 0.045) % (Math.PI * 2);
      const ratio = frontT / rearT;
      if (frontRot) frontRot.setAttribute("transform", `rotate(${((pedalAngle * 180) / Math.PI).toFixed(1)})`);
      if (rearRot) rearRot.setAttribute("transform", `rotate(${((pedalAngle * ratio * 180) / Math.PI).toFixed(1)})`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    onCleanup(() => cancelAnimationFrame(raf));

    const gearChips = chipGroup(
      [
        { value: "climb", label: "Climb (30/28)" },
        { value: "cruise", label: "Cruise (44/18)" },
        { value: "sprint", label: "Sprint (52/12)" },
      ],
      "cruise",
      (v) => {
        if (v === "climb") { frontT = 30; rearT = 28; }
        else if (v === "cruise") { frontT = 44; rearT = 18; }
        else { frontT = 52; rearT = 12; }
        sfx.pop();
        rebuild();
      },
    );
    ctrlRow(ctx, [gearChips]);
    moveHandle(gradeH, 560, 330 - gradePct * 14);
    rebuild();
  }

  S.registerUnit("mechanical", "u2-simple-mechanisms", [
    {
      id: "pulleys-advantage",
      tier: "7-12",
      icon: "⛓️",
      title: "Pulleys & Advantage",
      prompt: "Switch pulley rigging (1×, 2×, 4×) and pull the rope handle downward!",
      speech: {
        en: "More rope strands cut your pull force, but you pull farther!",
        fr: "Plus il y a de brins de corde, moins il faut tirer fort, mais plus on tire long !",
        zh: "滑轮组绳股越多越省力，但拉绳子的距离也更长！",
        yue: "滑輪組繩數越多越省力，但拉繩嘅距離亦會變長！",
      },
      biggerIdea: {
        summary: "Energy is conserved: ideal pulleys multiply force by the number of load-supporting rope segments n, while requiring n times the rope travel distance.",
        formula: "F_pull = W / n     and     d_rope = n · h_load",
        note: "Assumes ideal frictionless sheaves and massless rope; real sheaves lose ~3–5% per sheave to bearing friction.",
      },
      mount: mountPulleysAdvantage,
    },
    {
      id: "compound-gear-trains",
      tier: "7-12",
      icon: "⚙️",
      title: "Compound Gear Trains",
      prompt: "Tap gears on the stage to swap teeth and multiply ratio across two stacked shafts!",
      speech: {
        en: "Stack two gear stages on a shared shaft to multiply turning force!",
        fr: "Empile deux étages d’engrenages sur un même arbre pour multiplier le couple !",
        zh: "在同一中间轴上串联两级齿轮，把传动比成倍放大！",
        yue: "喺同一條軸串聯兩組齒輪，將扭力倍數乘大！",
      },
      biggerIdea: {
        summary: "When two gears share the same rigid middle shaft, they spin at the same RPM—so the total gear ratio is the product of Stage 1 and Stage 2!",
        formula: "R_total = (N₂ / N₁) × (N₄ / N₃)",
        note: "Two meshing stages cancel direction reversals, so output spins in the same sense as input.",
      },
      mount: mountCompoundGearTrains,
    },
    {
      id: "four-bar-linkage",
      tier: "7-12",
      icon: "🔗",
      title: "4-Bar Linkage & Couplers",
      prompt: "Drag the crank pin and rocker pivot to test Grashof rotation & trace the coupler!",
      speech: {
        en: "Drag the linkage pins to see when a crank can spin a full circle and watch the coupler curve!",
        fr: "Déplace les pivots pour tester la loi de Grashof et tracer la courbe du coupleur !",
        zh: "拖动四杆机构的铰链，检验格拉肖夫条件并观察连杆曲线！",
        yue: "拖動四桿機構嘅鉸鏈，測試格拉肖夫條件同觀察連桿軌跡！",
      },
      biggerIdea: {
        summary: "Grashof's law predicts whether a four-bar linkage can make a full 360° revolution: the sum of the shortest (s) and longest (l) links must not exceed the other two (p + q).",
        formula: "s + l ≤ p + q   (Grashof Condition)",
        note: "Used in windshield wipers, walking robots, and suspension links. Non-Grashof links reverse at toggle angles.",
      },
      mount: mountFourBarLinkage,
    },
    {
      id: "screw-thread-pitch",
      tier: "7-12",
      icon: "🔩",
      title: "Screw Thread Pitch Jack",
      prompt: "Drag wrench length & thread pitch to lift a heavy car frame with tiny hand force!",
      speech: {
        en: "Use a long wrench and fine screw threads to lift a heavy car with one hand!",
        fr: "Utilise une longue clé et un pas fin pour soulever une voiture d’une seule main !",
        zh: "加长扳手力臂并减小螺纹螺距，就能用很小的手力顶起汽车！",
        yue: "加長扳手力臂同收細螺距，就可以用好細力頂起架車！",
      },
      biggerIdea: {
        summary: "A screw is an inclined plane wrapped into a helix! One full circle of your wrench lifts the car by just one thread pitch p, giving huge mechanical advantage.",
        formula: "MA = 2π R / p",
        note: "Idealized frictionless screw; real power screws lose ~50–70% to thread friction (which also prevents back-driving).",
      },
      mount: mountScrewThreadPitch,
    },
    {
      id: "cam-follower-profiles",
      tier: "7-12",
      icon: "🥚",
      title: "Cam & Follower Profiles",
      prompt: "Switch egg, 2-lobe, or snail cam and scrub the phase handle to trace follower lift!",
      speech: {
        en: "Shape a spinning cam to turn smooth rotation into up-and-down follower motion!",
        fr: "Choisis la forme de came pour transformer la rotation en mouvement alternatif !",
        zh: "切换不同形状的凸轮，观察旋转运动如何转换成从动件的往复升降曲线！",
        yue: "切換唔同形狀嘅凸輪，睇旋轉點樣變成頂桿嘅上下升降曲線！",
      },
      biggerIdea: {
        summary: "A cam translates continuous rotary shaft motion into any programmed back-and-forth lift curve y(θ) by varying its radius around the circle.",
        formula: "y(θ) = r(θ) − r_base",
        note: "Used to open engine intake/exhaust valves in exact timing with crankshaft angle.",
      },
      mount: mountCamFollowerProfiles,
    },
    {
      id: "friction-clutch-grip",
      tier: "7-12",
      icon: "💿",
      title: "Friction Clutch Grip",
      prompt: "Push the clutch plates together and test dry vs oiled pads to stop drive slip!",
      speech: {
        en: "Squeeze the clutch plates together so friction locks the engine to the wheels!",
        fr: "Presse les disques d’embrayage pour transmettre le couple sans patiner !",
        zh: "压紧离合器摩擦片，对比干摩擦与油润摩擦何时打滑、何时锁止传递扭矩！",
        yue: "夾緊離合器摩擦片，對比乾片同油潤片幾時會打滑！",
      },
      biggerIdea: {
        summary: "A clutch transmits torque purely through friction! Increasing clamping force F_N or pad friction μ raises the torque limit before plates slip.",
        formula: "τ_max = μ F_N R_eff",
        note: "Uniform-wear single-face dry clutch model; wet multi-plate clutches stack N friction faces for N× torque.",
      },
      mount: mountFrictionClutchGrip,
    },
    {
      id: "center-of-mass-tipper",
      tier: "7-12",
      icon: "🚚",
      title: "Center-of-Mass Tipper",
      prompt: "Raise the cargo center of mass or tilt the ramp until the plumb line crosses the wheel!",
      speech: {
        en: "Raise the cargo or tilt the ramp to see when the plumb line tips the truck over!",
        fr: "Monte la cargaison ou incline la rampe pour voir quand le centre de gravité fait basculer le camion !",
        zh: "升高货物重心或抬高斜坡，观察铅垂线越过车轮支撑点时卡车何时会倾覆！",
        yue: "升高貨物重心或者抬斜路面，睇下鉛垂線越過車轆幾時會翻車！",
      },
      biggerIdea: {
        summary: "An object stays upright as long as the gravity plumb line from its center of mass falls inside its wheelbase! Tall loads tip at much shallower slopes.",
        formula: "tan(θ_tip) = (w / 2) / h_CM",
        note: "Rigid-body static rollover threshold assuming tires do not slide downhill before tipping.",
      },
      mount: mountCenterOfMassTipper,
    },
    {
      id: "bicycle-chain-ratios",
      tier: "7-12",
      icon: "🚲",
      title: "Bicycle Chain Ratios",
      prompt: "Tap gears on stage or shift presets and drag the hill grade to balance climb effort!",
      speech: {
        en: "Shift front and rear bicycle gears to climb steep hills smoothly or sprint fast!",
        fr: "Change les plateaux et pignons du vélo pour grimper les côtes ou sprinter sur le plat !",
        zh: "切换自行车前盘和后飞轮齿数，体验爬坡省力档与平路高速档的区别！",
        yue: "切換單車前大餅同後飛輪齒數，感受上斜省力波同平路快波！",
      },
      biggerIdea: {
        summary: "Chain-drive ratio N_front / N_rear trades pedal effort for wheel speed: small front + big rear climbs steep hills easily; big front + small rear sprints fast.",
        formula: "v = ω_crank (N_front / N_rear) R_wheel",
        note: "Evaluated at steady 75 RPM rider cadence on a 700c wheel (circumference 2.1 m).",
      },
      mount: mountBicycleChainRatios,
    },
  ]);
})();
