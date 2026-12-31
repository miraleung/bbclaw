/* Unit 3 (High School): Statics, Dynamics, Fluids & Thermal Physics (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyMechKit;
  const { clamp, lerp, safeDiv, fmt, wrapCtx, moveHandle, addReadout, ctrlRow, pathFromPoints, drawArrow, callout, springPath } = K;

  // 3.1: Statics Free-Body Equilibrium
  function mountStaticsEquilibrium(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx } = ctx;
    const root = svg("Hanging sign two-cable static equilibrium solver", "0 0 640 400");
    ctx.stage.append(root);

    const anchorL = { x: 110, y: 62 };
    const anchorR = { x: 530, y: 62 };
    let knot = { x: 320, y: 205 };
    const weightN = 100;

    const scene = shape(root, "g", { "pointer-events": "none" });
    const hLayer = shape(root, "g", {});

    const knotH = handle(hLayer, knot.x, knot.y, {
      color: "#6d28d9",
      r: 13,
      hitR: 26,
      label: "●",
      pulse: true,
      attrs: { "aria-label": "Drag hanging knot position" },
      onDrag: {
        onMove(px, py) {
          knot.x = clamp(px, 160, 480);
          knot.y = clamp(py, 120, 260);
          render();
        },
      },
    });

    function render() {
      scene.replaceChildren();
      shape(scene, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
      shape(scene, "rect", { x: 70, y: 44, width: 500, height: 18, rx: 6, fill: "#475569" });

      const dx1 = knot.x - anchorL.x, dy1 = knot.y - anchorL.y;
      const dx2 = anchorR.x - knot.x, dy2 = knot.y - anchorR.y;
      const th1 = Math.atan2(dy1, dx1); // angle below horizontal left
      const th2 = Math.atan2(dy2, dx2); // angle below horizontal right

      // Equilibrium: T1 cos(th1) = T2 cos(th2), T1 sin(th1) + T2 sin(th2) = W
      const denom = Math.sin(th1 + th2);
      const T1 = denom > 0.05 ? (weightN * Math.cos(th2)) / denom : 999;
      const T2 = denom > 0.05 ? (weightN * Math.cos(th1)) / denom : 999;

      // Cables
      shape(scene, "line", { x1: anchorL.x, y1: anchorL.y, x2: knot.x, y2: knot.y, stroke: "#0369a1", "stroke-width": clamp(2 + T1 / 45, 2.5, 9) });
      shape(scene, "line", { x1: anchorR.x, y1: anchorR.y, x2: knot.x, y2: knot.y, stroke: "#047857", "stroke-width": clamp(2 + T2 / 45, 2.5, 9) });
      shape(scene, "line", { x1: knot.x, y1: knot.y, x2: knot.x, y2: knot.y + 42, stroke: "#475569", "stroke-width": 4 });
      shape(scene, "rect", { x: knot.x - 44, y: knot.y + 42, width: 88, height: 44, rx: 10, fill: "#b45309", stroke: "#0f172a", "stroke-width": 2 });
      shape(scene, "text", { x: knot.x, y: knot.y + 69, "text-anchor": "middle", "font-size": 14, "font-weight": 800, fill: "#ffffff" }, `${weightN} N`);

      // Force vector arrows from knot
      const s1 = clamp(T1 * 0.45, 18, 95);
      const s2 = clamp(T2 * 0.45, 18, 95);
      drawArrow(ctx, scene, knot.x, knot.y, knot.x - Math.cos(th1) * s1, knot.y - Math.sin(th1) * s1, "#0369a1", { width: 4 });
      drawArrow(ctx, scene, knot.x, knot.y, knot.x + Math.cos(th2) * s2, knot.y - Math.sin(th2) * s2, "#047857", { width: 4 });

      callout(ctx, scene, (anchorL.x + knot.x) / 2 - 28, (anchorL.y + knot.y) / 2, `T₁=${T1.toFixed(0)}N`, { stroke: "var(--mech-svg-blue)", fontSize: 12 });
      callout(ctx, scene, (anchorR.x + knot.x) / 2 + 28, (anchorR.y + knot.y) / 2, `T₂=${T2.toFixed(0)}N`, { stroke: "var(--mech-svg-green)", fontSize: 12 });

      moveHandle(knotH, knot.x, knot.y);

      const d1 = (th1 * 180) / Math.PI;
      const d2 = (th2 * 180) / Math.PI;
      addReadout(ctx, [
        ["Angles (θ₁, θ₂)", `${d1.toFixed(0)}°, ${d2.toFixed(0)}°`],
        ["Left Tension T₁", `${T1.toFixed(1)} N`, "var(--mech-svg-blue)"],
        ["Right Tension T₂", `${T2.toFixed(1)} N`, "var(--mech-svg-green)"],
        ["ΣFₓ, ΣFᵧ", "0.0 N, 0.0 N (Balanced)"],
      ]);
      ctx.status(
        Math.max(T1, T2) > 160 ? "⚠️ Shallow cable angle spikes tension!" : `✅ Balanced! T₁=${T1.toFixed(0)} N, T₂=${T2.toFixed(0)} N`,
        Math.max(T1, T2) > 160 ? "warn" : "good",
      );
    }

    const symBtn = btn("Symmetric 45°", () => {
      knot = { x: 320, y: 245 };
      sfx.pop();
      render();
    }, { primary: true });
    const shallowBtn = btn("Tight Shallow Wire", () => {
      knot = { x: 320, y: 124 };
      sfx.pop();
      render();
    });
    ctrlRow(ctx, [symBtn, shallowBtn]);
    render();
  }

  // 3.2: Torque & Rotational Inertia I = Σ m r²
  function mountTorqueRotationalInertia(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx, onCleanup } = ctx;
    const root = svg("Rotational inertia bar with sliding masses", "0 0 640 400");
    ctx.stage.append(root);

    let radius = 0.85; // 0.15..1.0 m (mapped to 25..150 px)
    let L = 6.0; // conserved angular momentum kg·m²/s
    let theta = 0;
    const m = 2.5; // kg per mass (2 masses -> I = 2*m*r^2 + I_rod)
    const iRod = 0.4;

    shape(root, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    const spinLayer = shape(root, "g", { transform: "translate(250, 200)" });
    const barLine = shape(spinLayer, "line", { x1: -165, y1: 0, x2: 165, y2: 0, stroke: "#475569", "stroke-width": 9, "stroke-linecap": "round" });
    const massL = shape(spinLayer, "circle", { cx: -120, cy: 0, r: 18, fill: "#0369a1", stroke: "#0f172a", "stroke-width": 2.5 });
    const massR = shape(spinLayer, "circle", { cx: 120, cy: 0, r: 18, fill: "#0369a1", stroke: "#0f172a", "stroke-width": 2.5 });
    shape(spinLayer, "circle", { cx: 0, cy: 0, r: 9, fill: "#b45309", stroke: "#0f172a", "stroke-width": 2 });

    // Right meter card for radius & energy
    shape(root, "rect", { x: 444, y: 52, width: 150, height: 296, rx: 14, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(root, "text", { x: 519, y: 76, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Radius r & Energy");
    shape(root, "line", { x1: 486, y1: 112, x2: 486, y2: 312, stroke: "var(--mech-svg-axis)", "stroke-width": 4 });
    const keBar = shape(root, "rect", { x: 530, y: 210, width: 36, height: 102, rx: 6, fill: "#047857" });
    shape(root, "text", { x: 548, y: 328, "text-anchor": "middle", "font-size": 11, "font-weight": 800 }, "KE_rot");

    const rHandle = handle(root, 486, 140, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "r",
      pulse: true,
      attrs: { "aria-label": "Slide mass radius inward or outward" },
      onDrag: {
        onMove(_px, py) {
          radius = clamp(lerp(1.0, 0.15, (py - 112) / 200), 0.15, 1.0);
          updateUI();
        },
      },
    });

    function compute() {
      const I = iRod + 2 * m * radius * radius;
      const omega = L / I;
      const ke = 0.5 * I * omega * omega;
      return { I, omega, ke };
    }

    function updateUI() {
      const { I, omega, ke } = compute();
      const px = radius * 145;
      massL.setAttribute("cx", (-px).toFixed(1));
      massR.setAttribute("cx", px.toFixed(1));
      const hy = lerp(112, 312, (1.0 - radius) / 0.85);
      moveHandle(rHandle, 486, hy);

      const keH = clamp(ke * 3.8, 10, 188);
      keBar.setAttribute("y", (312 - keH).toFixed(1));
      keBar.setAttribute("height", keH.toFixed(1));

      addReadout(ctx, [
        ["Mass Radius r", `${radius.toFixed(2)} m`],
        ["Inertia I", `${I.toFixed(2)} kg·m²`, "var(--mech-svg-amber)"],
        ["Spin ω = L/I", `${omega.toFixed(2)} rad/s`, "var(--mech-svg-blue)"],
        ["Rot. Energy", `${ke.toFixed(1)} J (L=${L.toFixed(1)})`, "var(--mech-svg-green)"],
      ]);
      ctx.status(`🏋️ Pull weights in → I drops to ${I.toFixed(2)} → ω jumps to ${omega.toFixed(1)} rad/s!`, "good");
    }

    let lastT = performance.now();
    let raf = 0;
    const tick = (now) => {
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      const { omega } = compute();
      theta = (theta + omega * dt * 57.3) % 360;
      spinLayer.setAttribute("transform", `translate(250, 200) rotate(${theta.toFixed(1)})`);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    onCleanup(() => cancelAnimationFrame(raf));

    const pullInBtn = btn("Tuck In (r=0.2 m)", () => {
      radius = 0.2;
      sfx.whoosh();
      updateUI();
    }, { primary: true });
    const spreadBtn = btn("Arms Wide (r=1.0 m)", () => {
      radius = 1.0;
      sfx.pop();
      updateUI();
    });
    const kickBtn = btn("+Torque Pulse", () => {
      L = clamp(L + 2.0, 2, 12);
      sfx.chime();
      updateUI();
    });
    ctrlRow(ctx, [pullInBtn, spreadBtn, kickBtn]);
    updateUI();
  }

  // 3.3 (Preserved): Stress, Strain & Young's Modulus
  function mountStressStrain(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, btn, sfx } = ctx;
    const root = svg("Tensile stress strain tester", "0 0 640 400");
    ctx.stage.append(root);

    const MATERIALS = {
      steel: { name: "Steel", E: 200, yieldS: 400, uts: 560, epsY: 0.025, epsU: 0.14, epsF: 0.22, color: "#475569", ductile: true },
      alum: { name: "Aluminum", E: 70, yieldS: 270, uts: 340, epsY: 270 / (70 * 80), epsU: 0.13, epsF: 0.19, color: "#0369a1", ductile: true },
      glass: { name: "Glass", E: 72, yieldS: 180, uts: 180, epsY: 180 / (72 * 80), epsU: 180 / (72 * 80), epsF: 180 / (72 * 80), color: "#0284c7", ductile: false },
      rubber: { name: "Rubber", E: 0.8, yieldS: 35, uts: 45, epsY: 0.10, epsU: 0.30, epsF: 0.36, color: "#b45309", ductile: true },
    };

    let matKey = "steel";
    let pullNorm = 0.08;
    let snapped = false;

    shape(root, "rect", { x: 24, y: 20, width: 592, height: 126, rx: 16, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(root, "rect", { x: 46, y: 48, width: 32, height: 70, rx: 6, fill: "#334155" });
    const specG = shape(root, "g", {});
    const specLeft = shape(specG, "path", { stroke: "#0f172a", "stroke-width": 2 });
    const specRight = shape(specG, "path", { stroke: "#0f172a", "stroke-width": 2 });
    const gripJaw = shape(root, "rect", { x: 280, y: 48, width: 30, height: 70, rx: 6, fill: "#0369a1" });

    shape(root, "rect", { x: 24, y: 158, width: 592, height: 222, rx: 16, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    const ox = 86, oy = 342, pw = 490, ph = 152;
    shape(root, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
    shape(root, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
    shape(root, "text", { x: ox + pw / 2, y: 368, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Strain ε (stretch)");
    shape(root, "text", { x: 46, y: oy - ph / 2, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, transform: `rotate(-90 46 ${oy - ph / 2})` }, "Stress σ (MPa)");

    const fullCurve = shape(root, "path", { fill: "none", stroke: "var(--mech-svg-panel-stroke)", "stroke-width": 2.5, "stroke-dasharray": "5 5" });
    const activeCurve = shape(root, "path", { fill: "none", stroke: "var(--mech-svg-coral)", "stroke-width": 4, "stroke-linecap": "round" });
    const yieldMarker = shape(root, "circle", { r: 5, fill: "#d97706", stroke: "#0f172a", "stroke-width": 1.5 });
    const curDot = shape(root, "circle", { r: 6.5, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });

    function stressAt(eps, m) {
      if (eps > m.epsF) return 0;
      if (!m.ductile) return m.yieldS * clamp(eps / m.epsF, 0, 1);
      const eVisual = m.epsY;
      if (eps <= eVisual) return m.yieldS * (eps / eVisual);
      if (eps <= m.epsU) {
        const t = (eps - eVisual) / (m.epsU - eVisual);
        return m.yieldS + (m.uts - m.yieldS) * Math.sin((t * Math.PI) / 2);
      }
      const t = (eps - m.epsU) / (m.epsF - m.epsU);
      return m.uts * (1 - 0.18 * t * t);
    }

    const gripHandle = handle(root, 310, 83, {
      color: "#be123c",
      r: 13,
      hitR: 26,
      label: "→",
      pulse: true,
      attrs: { "aria-label": "Pull hydraulic tensile grip" },
      onDrag: {
        onMove(x) {
          const prevSnap = snapped;
          pullNorm = clamp((x - 240) / 310, 0, 1);
          const m = MATERIALS[matKey];
          snapped = pullNorm * 0.36 >= m.epsF;
          if (snapped && !prevSnap) sfx.boing();
          render();
        },
      },
    });

    function render() {
      const m = MATERIALS[matKey];
      const maxEpsPlot = 0.36;
      const curEps = pullNorm * maxEpsPlot;
      snapped = curEps >= m.epsF;
      const curSig = stressAt(curEps, m);

      const gripX = 240 + pullNorm * 310;
      gripJaw.setAttribute("x", gripX);
      moveHandle(gripHandle, gripX + 15, 83);

      const len = gripX - 78;
      const midX = 78 + len / 2;
      const neck = snapped ? 0 : curEps > m.epsU && m.ductile ? 11 * ((curEps - m.epsU) / (m.epsF - m.epsU)) : 0;
      if (!snapped) {
        specLeft.setAttribute("fill", m.color);
        specLeft.setAttribute("d", `M 78 60 L ${midX - 24} 65 Q ${midX} ${65 + neck} ${midX + 24} 65 L ${gripX} 60 L ${gripX} 106 L ${midX + 24} 101 Q ${midX} ${101 - neck} ${midX - 24} 101 L 78 106 Z`);
        specRight.setAttribute("d", "");
      } else {
        specLeft.setAttribute("fill", m.color);
        specLeft.setAttribute("d", `M 78 62 L ${midX - 10} 72 L ${midX - 16} 94 L 78 104 Z`);
        specRight.setAttribute("fill", m.color);
        specRight.setAttribute("d", `M ${midX + 14} 72 L ${gripX} 62 L ${gripX} 104 L ${midX + 10} 94 Z`);
      }

      const maxS = 620;
      const toX = (e) => ox + (e / maxEpsPlot) * pw;
      const toY = (s) => oy - (s / maxS) * ph;

      let dFull = "", dAct = "";
      for (let i = 0; i <= 80; i++) {
        const e = (i / 80) * m.epsF;
        const s = stressAt(e, m);
        const px = toX(e).toFixed(1), py = toY(s).toFixed(1);
        dFull += `${i === 0 ? "M" : "L"} ${px} ${py} `;
        if (e <= curEps) dAct += `${i === 0 ? "M" : "L"} ${px} ${py} `;
      }
      fullCurve.setAttribute("d", dFull);
      activeCurve.setAttribute("d", dAct || `M ${ox} ${oy}`);
      activeCurve.setAttribute("stroke", snapped ? "#94a3b8" : "var(--mech-svg-coral)");
      yieldMarker.setAttribute("cx", toX(m.epsY)); yieldMarker.setAttribute("cy", toY(m.yieldS));
      curDot.setAttribute("cx", toX(Math.min(curEps, m.epsF))); curDot.setAttribute("cy", toY(curSig));

      const zone = snapped ? "FRACTURED" : curEps <= m.epsY ? "Elastic (Reversible)" : "Plastic Yielding";
      addReadout(ctx, [
        ["Material", m.name],
        ["Modulus E", `${m.E} GPa`],
        ["Stress σ", `${curSig.toFixed(0)} MPa`, "var(--mech-svg-coral)"],
        ["Strain ε", `${(curEps * 100).toFixed(1)}%`, "var(--mech-svg-blue)"],
      ]);
      ctx.status(
        snapped ? `💥 ${m.name} fractured at ε = ${(m.epsF * 100).toFixed(1)}%!` : `📈 ${m.name}: ${zone} · σ = ${curSig.toFixed(0)} MPa`,
        snapped ? "danger" : curEps > m.epsY ? "warn" : "good",
      );
    }

    const matChips = chipGroup(
      [
        { value: "steel", label: "Steel" },
        { value: "alum", label: "Aluminum" },
        { value: "glass", label: "Glass" },
        { value: "rubber", label: "Rubber" },
      ],
      "steel",
      (val) => {
        matKey = val;
        pullNorm = 0.06;
        snapped = false;
        sfx.pop();
        render();
      },
    );
    const resetBtn = btn("New Specimen", () => {
      pullNorm = 0.06;
      snapped = false;
      sfx.pop();
      render();
    });
    ctrlRow(ctx, [matChips, resetBtn]);
    render();
  }

  // 3.4 (Preserved): Hooke's Energy & Damped Spring
  function mountSpringDamper(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, drag, chipGroup, btn, sfx, onCleanup } = ctx;
    const root = svg("Mass spring damper oscillator", "0 0 640 400");
    ctx.stage.append(root);

    const MASS = 2.0;
    let k = 40;
    let zetaMode = "under";
    let x = 0.65;
    let v = 0;
    let dragging = false;
    const eqY = 205;
    const trace = [];

    shape(root, "rect", { x: 42, y: 24, width: 204, height: 18, rx: 6, fill: "#475569" });
    shape(root, "line", { x1: 42, y1: eqY, x2: 246, y2: eqY, stroke: "var(--mech-svg-muted)", "stroke-dasharray": "5 5" });
    shape(root, "rect", { x: 170, y: 110, width: 32, height: 95, rx: 6, fill: "var(--mech-sky)", stroke: "#0369a1", "stroke-width": 2.5 });
    const springEl = shape(root, "path", { fill: "none", stroke: "#d97706", "stroke-width": 4, "stroke-linejoin": "round" });
    const pistonRod = shape(root, "line", { x1: 186, y1: 42, x2: 186, y2: 165, stroke: "#334155", "stroke-width": 4 });
    const pistonHead = shape(root, "rect", { x: 175, y: 162, width: 22, height: 8, rx: 3, fill: "#0369a1" });

    const massG = shape(root, "g", { class: "stem-draggable", cursor: "grab" });
    shape(massG, "rect", { x: 64, y: -24, width: 150, height: 48, rx: 12, fill: "#047857", stroke: "#064e3b", "stroke-width": 2.5 });
    shape(massG, "text", { x: 126, y: 6, "text-anchor": "middle", "font-size": 15, "font-weight": 800, fill: "#ffffff" }, "2.0 kg");

    const massHandle = handle(root, 194, eqY + x * 90, {
      color: "#b45309", r: 12, hitR: 25, label: "↕", pulse: true,
      attrs: { "aria-label": "Drag hanging mass up or down" },
      onDrag: {
        onStart() { dragging = true; v = 0; },
        onMove(_mx, my) { x = clamp((my - eqY) / 90, -0.95, 1.0); renderGeom(); },
        onEnd() { dragging = false; sfx.boing(); },
      },
    });

    shape(root, "rect", { x: 266, y: 28, width: 350, height: 344, rx: 16, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(root, "text", { x: 441, y: 52, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Displacement x(t) & Energy");
    shape(root, "line", { x1: 284, y1: eqY, x2: 598, y2: eqY, stroke: "var(--mech-svg-muted)", "stroke-dasharray": "4 4" });
    const tracePath = shape(root, "path", { fill: "none", stroke: "var(--mech-svg-coral)", "stroke-width": 3, "stroke-linecap": "round" });
    const liveDot = shape(root, "circle", { cx: 590, cy: eqY, r: 5.5, fill: "#be123c" });

    // Energy bars inside bottom of graph panel
    const peBar = shape(root, "rect", { x: 296, y: 334, width: 120, height: 14, rx: 6, fill: "#d97706" });
    const keBar = shape(root, "rect", { x: 454, y: 334, width: 120, height: 14, rx: 6, fill: "#0369a1" });
    shape(root, "text", { x: 296, y: 326, "font-size": 11, "font-weight": 800, fill: "var(--mech-svg-amber)" }, "PE = ½kx²");
    shape(root, "text", { x: 454, y: 326, "font-size": 11, "font-weight": 800, fill: "var(--mech-svg-blue)" }, "KE = ½mv²");

    drag(massG, {
      onStart() { dragging = true; v = 0; },
      onMove(_mx, my) {
        x = clamp((my - eqY) / 90, -0.95, 1.0);
        renderGeom();
      },
      onEnd() { dragging = false; sfx.boing(); },
    });

    function zetaVal() {
      return zetaMode === "under" ? 0.14 : zetaMode === "crit" ? 1.0 : 1.9;
    }

    function updateReadout() {
      const z = zetaVal();
      const c = z * 2 * Math.sqrt(MASS * k);
      const wn = Math.sqrt(k / MASS);
      const pe = 0.5 * k * x * x;
      const ke = 0.5 * MASS * v * v;
      addReadout(ctx, [
        ["Stiffness k", `${k} N/m`],
        ["Damping c / ζ", `${c.toFixed(1)} / ζ=${z.toFixed(2)}`, z < 1 ? "var(--mech-svg-blue)" : z === 1 ? "var(--mech-svg-green)" : "var(--mech-svg-amber)"],
        ["PE / KE", `${pe.toFixed(1)} J / ${ke.toFixed(1)} J`],
        ["Freq ωₙ", `${wn.toFixed(2)} rad/s`],
      ]);
      const label = z < 1 ? "Underdamped (Bounces)" : z === 1 ? "Critically Damped (Fastest)" : "Overdamped (Slow)";
      ctx.status(`🌀 ζ = ${z.toFixed(2)} · ${label}`, z === 1 ? "good" : "warn");
    }

    function renderGeom() {
      const massY = eqY + x * 90;
      massG.setAttribute("transform", `translate(0, ${massY.toFixed(1)})`);
      moveHandle(massHandle, 194, massY);
      springEl.setAttribute("d", springPath(112, 42, 112, massY - 24, 9, 18));
      const pHeadY = clamp(massY - 52, 120, 198);
      pistonRod.setAttribute("y1", pHeadY);
      pistonRod.setAttribute("y2", massY - 24);
      pistonHead.setAttribute("y", pHeadY - 4);

      const pe = 0.5 * k * x * x;
      const ke = 0.5 * MASS * v * v;
      peBar.setAttribute("width", clamp(pe * 4.5, 4, 140).toFixed(1));
      keBar.setAttribute("width", clamp(ke * 4.5, 4, 140).toFixed(1));

      if (trace.length > 1) {
        const pts = trace.map((val, i) => [286 + (i / 140) * 308, eqY + val * 85]);
        tracePath.setAttribute("d", pathFromPoints(pts));
        const last = trace[trace.length - 1];
        liveDot.setAttribute("cx", (286 + ((trace.length - 1) / 140) * 308).toFixed(1));
        liveDot.setAttribute("cy", (eqY + last * 85).toFixed(1));
      }
    }

    let lastT = performance.now();
    let raf = 0;
    const loop = (now) => {
      const dt = Math.min(0.03, (now - lastT) / 1000);
      lastT = now;
      if (!dragging) {
        const c = zetaVal() * 2 * Math.sqrt(MASS * k);
        const h = dt / 4;
        for (let s = 0; s < 4; s++) {
          const a1 = (-k * x - c * v) / MASS;
          const xMid = x + 0.5 * h * v;
          const vMid = v + 0.5 * h * a1;
          const a2 = (-k * xMid - c * vMid) / MASS;
          x += h * vMid;
          v += h * a2;
        }
      }
      trace.push(x);
      if (trace.length > 140) trace.shift();
      renderGeom();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    const kChips = chipGroup(
      [
        { value: "20", label: "Soft k" },
        { value: "40", label: "Med k" },
        { value: "80", label: "Stiff k" },
      ],
      "40",
      (val) => { k = Number(val); updateReadout(); },
    );
    const cChips = chipGroup(
      [
        { value: "under", label: "Under" },
        { value: "crit", label: "Critical" },
        { value: "over", label: "Over" },
      ],
      "under",
      (val) => { zetaMode = val; updateReadout(); },
    );
    const pluckBtn = btn("Pluck Mass", () => {
      x = 0.85;
      v = 0;
      trace.length = 0;
      sfx.boing();
      updateReadout();
    }, { primary: true });

    ctrlRow(ctx, [kChips, cChips]);
    ctrlRow(ctx, [pluckBtn]);
    updateReadout();
  }

  // 3.5: Projectile & Flywheel Conservation
  function mountProjectileFlywheelConservation(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx, onCleanup } = ctx;
    const root = svg("Flywheel catapult energy transfer and projectile arc", "0 0 640 400");
    ctx.stage.append(root);

    let flywheelOmega = 16; // 6..28 rad/s
    let launchDeg = 42; // 15..75 deg
    const I_fly = 0.45; // kg·m^2
    const m_ball = 0.5; // kg
    const g = 9.81;
    let simActive = false;
    let tFlight = 0;
    let trail = [];

    shape(root, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(root, "rect", { x: 40, y: 326, width: 560, height: 34, rx: 8, fill: "#15803d" });

    // Castle target at x=490
    shape(root, "rect", { x: 472, y: 246, width: 48, height: 80, rx: 6, fill: "#64748b", stroke: "#0f172a", "stroke-width": 2 });
    shape(root, "text", { x: 496, y: 238, "text-anchor": "middle", "font-size": 22 }, "🎯");

    // Flywheel & arm
    shape(root, "circle", { cx: 102, cy: 294, r: 28, fill: "none", stroke: "#b45309", "stroke-width": 9 });
    const aimLine = shape(root, "line", { x1: 102, y1: 294, x2: 170, y2: 235, stroke: "#0369a1", "stroke-width": 5, "stroke-linecap": "round" });
    const arcPreview = shape(root, "path", { fill: "none", stroke: "var(--mech-svg-muted)", "stroke-width": 2, "stroke-dasharray": "5 5" });
    const trailPath = shape(root, "path", { fill: "none", stroke: "#be123c", "stroke-width": 3 });
    const ballDot = shape(root, "circle", { cx: 102, cy: 294, r: 9, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });
    const hLayer = shape(root, "g", {});

    const aimH = handle(hLayer, 180, 224, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "↗",
      pulse: true,
      attrs: { "aria-label": "Aim launch angle and flywheel speed" },
      onDrag: {
        onMove(px, py) {
          const dx = Math.max(20, px - 102);
          const dy = Math.max(20, 294 - py);
          launchDeg = clamp(Math.round((Math.atan2(dy, dx) * 180) / Math.PI), 15, 75);
          flywheelOmega = clamp(Math.round(Math.hypot(dx, dy) / 5.2), 8, 28);
          simActive = false;
          renderStatic();
        },
      },
    });

    function kinematics() {
      const eFly = 0.5 * I_fly * flywheelOmega * flywheelOmega;
      const v0 = Math.sqrt((2 * eFly) / m_ball); // 100% transfer: ½ I ω² = ½ m v₀²
      const rad = (launchDeg * Math.PI) / 180;
      const vx = v0 * Math.cos(rad);
      const vy = v0 * Math.sin(rad);
      const rangeM = (v0 * v0 * Math.sin(2 * rad)) / g;
      return { eFly, v0, vx, vy, rangeM };
    }

    function renderStatic() {
      const { eFly, v0, vx, vy, rangeM } = kinematics();
      const rad = (launchDeg * Math.PI) / 180;
      const len = flywheelOmega * 5.2;
      const hx = 102 + Math.cos(rad) * len;
      const hy = 294 - Math.sin(rad) * len;
      aimLine.setAttribute("x2", hx.toFixed(1));
      aimLine.setAttribute("y2", hy.toFixed(1));
      moveHandle(aimH, hx, hy);

      const scale = 11; // px per meter
      const pts = [];
      const tEnd = (2 * vy) / g;
      for (let i = 0; i <= 50; i++) {
        const t = (i / 50) * tEnd;
        const px = 102 + vx * t * scale;
        const py = 322 - (vy * t - 0.5 * g * t * t) * scale;
        if (px <= 604 && py >= 28 && py <= 328) pts.push([px, py]);
      }
      arcPreview.setAttribute("d", pathFromPoints(pts));
      if (!simActive) {
        ballDot.setAttribute("cx", "102");
        ballDot.setAttribute("cy", "318");
      }

      const targetDistM = (496 - 102) / scale;
      const hit = Math.abs(rangeM - targetDistM) < 3.0;
      addReadout(ctx, [
        ["Flywheel ω", `${flywheelOmega} rad/s`],
        ["Rot. Energy", `${eFly.toFixed(1)} J → v₀=${v0.toFixed(1)} m/s`, "var(--mech-svg-amber)"],
        ["Launch Angle", `${launchDeg}°`],
        ["Range", `${rangeM.toFixed(1)} m (Target ${targetDistM.toFixed(1)} m)`, hit ? "var(--mech-svg-green)" : "var(--mech-svg-blue)"],
      ]);
      ctx.status(
        hit ? "🎯 Bullseye trajectory! ½Iω² converts into projectile flight!" : `Aim handle ↗ to land near ${targetDistM.toFixed(1)} m!`,
        hit ? "good" : "",
      );
    }

    let raf = 0;
    const loop = () => {
      if (simActive) {
        tFlight += 0.04;
        const { vx, vy } = kinematics();
        const scale = 11;
        const px = 102 + vx * tFlight * scale;
        const py = 322 - (vy * tFlight - 0.5 * g * tFlight * tFlight) * scale;
        if (py > 326 || px > 604) {
          simActive = false;
          sfx.pop();
        } else {
          ballDot.setAttribute("cx", px.toFixed(1));
          ballDot.setAttribute("cy", py.toFixed(1));
          trail.push([px, py]);
          trailPath.setAttribute("d", pathFromPoints(trail));
        }
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    const fireBtn = btn("🚀 Launch!", () => {
      tFlight = 0;
      trail = [[102, 322]];
      trailPath.setAttribute("d", "");
      simActive = true;
      sfx.whoosh();
    }, { primary: true });
    const sweetBtn = btn("Optimal 45°", () => {
      launchDeg = 45;
      flywheelOmega = 20;
      simActive = false;
      sfx.chime();
      renderStatic();
    });
    ctrlRow(ctx, [fireBtn, sweetBtn]);
    renderStatic();
  }

  // 3.6 (Preserved): Bernoulli & Airfoil Lift/Stall
  function mountBernoulliAirfoil(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, sfx, onCleanup } = ctx;
    const root = svg("Bernoulli airfoil and Venturi simulator", "0 0 640 400");
    ctx.stage.append(root);

    let mode = "airfoil";
    let aoaDeg = 6;
    let throatFrac = 0.45;
    let tPhase = 0;

    shape(root, "rect", { x: 24, y: 24, width: 592, height: 352, rx: 18, fill: "#0f172a" });
    const fieldLayer = shape(root, "g", {});
    const streamLayer = shape(root, "g", {});
    const bodyLayer = shape(root, "g", {});
    const vecLayer = shape(root, "g", {});

    const pitchHandle = handle(root, 440, 180, {
      color: "#fbbf24",
      r: 13,
      hitR: 28,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag airfoil angle or Venturi throat" },
      onDrag: {
        onMove(_x, y) {
          if (mode === "airfoil") aoaDeg = clamp(Math.round((200 - y) / 4.2), -10, 24);
          else throatFrac = clamp((y - 70) / 110, 0.24, 0.85);
          updateTelemetry();
        },
      },
    });

    function computeLift() {
      const stalled = aoaDeg > 15;
      const rad = (aoaDeg * Math.PI) / 180;
      const cl = stalled
        ? 1.15 - (aoaDeg - 15) * 0.08
        : clamp(2 * Math.PI * Math.sin(rad + 0.05), -0.8, 1.65);
      const cd = 0.04 + 0.002 * aoaDeg * aoaDeg + (stalled ? (aoaDeg - 15) * 0.045 : 0);
      return { cl, cd, stalled };
    }

    function updateTelemetry() {
      if (mode === "airfoil") {
        const { cl, cd, stalled } = computeLift();
        const dp = cl * 420;
        moveHandle(pitchHandle, 440, 200 - aoaDeg * 4.2);
        addReadout(ctx, [
          ["Angle α", `${aoaDeg}°`],
          ["Lift Coeff C_L", cl.toFixed(2), stalled ? "var(--mech-svg-coral)" : "var(--mech-svg-green)"],
          ["Drag Coeff C_D", cd.toFixed(2)],
          ["ΔP (Bot−Top)", `${dp.toFixed(0)} Pa`, "var(--mech-svg-blue)"],
        ]);
        ctx.status(stalled ? `⚠️ STALL at α = ${aoaDeg}°! Boundary layer separated.` : `✈️ Lift Active · α = ${aoaDeg}°, C_L = ${cl.toFixed(2)}`, stalled ? "danger" : "good");
      } else {
        const v1 = 2.0;
        const v2 = v1 / throatFrac;
        const dp = (0.5 * 1000 * (v2 * v2 - v1 * v1)) / 1000;
        moveHandle(pitchHandle, 320, 70 + throatFrac * 110);
        addReadout(ctx, [
          ["Throat Ratio", `${(throatFrac * 100).toFixed(0)}%`],
          ["Inlet Speed v₁", `${v1.toFixed(1)} m/s`],
          ["Throat Speed v₂", `${v2.toFixed(1)} m/s`, "var(--mech-svg-blue)"],
          ["Pressure Drop ΔP", `${dp.toFixed(1)} kPa`, "var(--mech-svg-amber)"],
        ]);
        ctx.status(`🌊 Venturi Throat: v₂ = ${v2.toFixed(1)} m/s → Pressure drops ${dp.toFixed(1)} kPa`, "good");
      }
    }

    function renderFrame() {
      fieldLayer.replaceChildren();
      streamLayer.replaceChildren();
      bodyLayer.replaceChildren();
      vecLayer.replaceChildren();

      if (mode === "airfoil") {
        const { cl, cd, stalled } = computeLift();
        shape(fieldLayer, "ellipse", { cx: 295, cy: 162, rx: 115, ry: 44, fill: cl > 0 ? "#0ea5e9" : "#f97316", "fill-opacity": clamp(Math.abs(cl) * 0.25, 0.08, 0.35) });
        shape(fieldLayer, "ellipse", { cx: 295, cy: 238, rx: 115, ry: 44, fill: cl > 0 ? "#f97316" : "#0ea5e9", "fill-opacity": clamp(Math.abs(cl) * 0.22, 0.08, 0.32) });

        for (let row = -3; row <= 3; row++) {
          const baseY = 200 + row * 38;
          let d = "";
          for (let x = 40; x <= 600; x += 18) {
            const dist = (x - 295) / 135;
            const bell = Math.exp(-dist * dist * 1.4);
            const push = (row <= 0 ? -1 : 1) * 24 * bell + (row <= 0 ? -aoaDeg * 0.9 * bell : 0);
            let stallWobble = 0;
            if (stalled && x > 315 && row <= 0 && row >= -2) {
              stallWobble = Math.sin((x - tPhase * 180) * 0.08 + row) * 16;
            }
            const yy = baseY + push + stallWobble;
            d += `${x === 40 ? "M" : "L"} ${x} ${yy.toFixed(1)} `;
          }
          shape(streamLayer, "path", { d, fill: "none", stroke: "#38bdf8", "stroke-width": 2, "stroke-opacity": 0.55 });
          const mx = 40 + ((tPhase * 220 + (row + 4) * 73) % 560);
          const dist = (mx - 295) / 135;
          const bell = Math.exp(-dist * dist * 1.4);
          const speedMul = row <= 0 ? 1 + Math.max(0, cl) * 0.3 * bell : 1;
          const my = baseY + (row <= 0 ? -1 : 1) * 24 * bell;
          shape(streamLayer, "circle", { cx: mx, cy: my, r: 3.5 * speedMul, fill: "#e0f2fe" });
        }

        shape(bodyLayer, "path", {
          d: "M -110 0 C -95 -28, -25 -30, 115 0 C 30 14, -75 16, -110 0 Z",
          fill: "#e2e8f0",
          stroke: "#ffffff",
          "stroke-width": 2,
          transform: `translate(300, 200) rotate(${-aoaDeg})`,
        });
        if (stalled) {
          for (let k = 0; k < 3; k++) {
            const vx = 370 + k * 42 + ((tPhase * 45) % 25);
            const vy = 165 + Math.sin(tPhase * 8 + k) * 14;
            shape(streamLayer, "circle", { cx: vx, cy: vy, r: 14, fill: "none", stroke: "#f87171", "stroke-width": 2.5, "stroke-dasharray": "8 6" });
          }
        }

        const liftPx = clamp(cl * 65, -75, 110);
        shape(vecLayer, "line", { x1: 300, y1: 200, x2: 300, y2: 200 - liftPx, stroke: "#34d399", "stroke-width": 4.5, "stroke-linecap": "round" });
        shape(vecLayer, "text", { x: 312, y: 200 - liftPx, "font-size": 12.5, "font-weight": 800, fill: "#34d399" }, "Lift");
        const dragPx = clamp(cd * 110, 14, 95);
        shape(vecLayer, "line", { x1: 416, y1: 200, x2: 416 + dragPx, y2: 200, stroke: "#fb923c", "stroke-width": 3.5, "stroke-linecap": "round" });
        shape(vecLayer, "text", { x: 424 + dragPx, y: 204, "font-size": 12, "font-weight": 800, fill: "#fb923c" }, "Drag");
      } else {
        const halfH = 90;
        const tHalf = halfH * throatFrac;
        const pipePath = `M 50 ${220 - halfH} L 200 ${220 - halfH} C 260 ${220 - halfH}, 280 ${220 - tHalf}, 320 ${220 - tHalf} C 360 ${220 - tHalf}, 380 ${220 - halfH}, 440 ${220 - halfH} L 590 ${220 - halfH} L 590 ${220 + halfH} L 440 ${220 + halfH} C 380 ${220 + halfH}, 360 ${220 + tHalf}, 320 ${220 + tHalf} C 280 ${220 + tHalf}, 260 ${220 + halfH}, 200 ${220 + halfH} L 50 ${220 + halfH} Z`;
        shape(bodyLayer, "path", { d: pipePath, fill: "#0369a1", "fill-opacity": 0.45, stroke: "#bae6fd", "stroke-width": 3 });

        const h1 = 92;
        const pDrop = clamp((1 / (throatFrac * throatFrac) - 1) * 18, 4, 82);
        const h2 = Math.max(8, h1 - pDrop);
        shape(vecLayer, "rect", { x: 128, y: 40, width: 24, height: 92, fill: "#1e293b", stroke: "#cbd5e1", "stroke-width": 2 });
        shape(vecLayer, "rect", { x: 130, y: 132 - h1, width: 20, height: h1, fill: "#38bdf8" });
        shape(vecLayer, "rect", { x: 308, y: 40, width: 24, height: 220 - tHalf - 40, fill: "#1e293b", stroke: "#cbd5e1", "stroke-width": 2 });
        shape(vecLayer, "rect", { x: 310, y: 220 - tHalf - h2, width: 20, height: h2, fill: "#fbbf24" });

        for (let row = -2; row <= 2; row++) {
          const px = 60 + ((tPhase * 260 + (row + 3) * 95) % 520);
          const inThroat = Math.exp(-Math.pow((px - 320) / 70, 2));
          const localHalf = lerp(halfH, tHalf, inThroat);
          const py = 220 + (row / 3) * localHalf * 0.85;
          shape(streamLayer, "circle", { cx: px, cy: py, r: 4, fill: inThroat > 0.5 ? "#fde047" : "#e0f2fe" });
        }
      }
    }

    let raf = 0;
    const loop = () => {
      tPhase += 0.016;
      renderFrame();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    const modeChips = chipGroup(
      [
        { value: "airfoil", label: "Airfoil Lift" },
        { value: "venturi", label: "Venturi Pipe" },
      ],
      "airfoil",
      (v) => {
        mode = v;
        sfx.pop();
        updateTelemetry();
      },
    );
    ctrlRow(ctx, [modeChips]);
    updateTelemetry();
  }

  // 3.7: Ideal Gas PV = nRT Piston
  function mountIdealGasPiston(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, btn, sfx, onCleanup } = ctx;
    const root = svg("Ideal gas PV = nRT molecular piston chamber", "0 0 640 400");
    ctx.stage.append(root);

    let volumeL = 4.0; // 1.5 .. 6.5 L
    let tempK = 340; // 200 .. 700 K
    const nR = 8.314; // 1 mole -> P(kPa) = nRT / V(L)

    shape(root, "rect", { x: 24, y: 20, width: 592, height: 360, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    // Cylinder on left
    shape(root, "rect", { x: 56, y: 58, width: 170, height: 266, rx: 8, fill: "none", stroke: "#334155", "stroke-width": 4 });
    const gasBox = shape(root, "rect", { x: 60, y: 120, width: 162, height: 200, fill: "#bae6fd" });
    const molLayer = shape(root, "g", { "pointer-events": "none" });
    const pistonBar = shape(root, "rect", { x: 60, y: 96, width: 162, height: 24, rx: 4, fill: "#475569", stroke: "#0f172a", "stroke-width": 2 });
    const flameBar = shape(root, "rect", { x: 76, y: 330, width: 130, height: 14, rx: 6, fill: "#f97316" });

    // P-V Isotherm curve on right
    shape(root, "rect", { x: 268, y: 42, width: 326, height: 314, rx: 14, fill: "var(--mech-svg-panel-alt)", stroke: "var(--mech-svg-panel-stroke)" });
    const ox = 310, oy = 316, pw = 256, ph = 220;
    shape(root, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
    shape(root, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
    shape(root, "text", { x: ox + pw / 2, y: 342, "text-anchor": "middle", "font-size": 12, "font-weight": 800 }, "Volume V (L)");
    shape(root, "text", { x: 288, y: oy - ph / 2, "text-anchor": "middle", "font-size": 12, "font-weight": 800, transform: `rotate(-90 288 ${oy - ph / 2})` }, "Pressure P (kPa)");
    const isoPath = shape(root, "path", { fill: "none", stroke: "var(--mech-svg-blue)", "stroke-width": 3 });
    const pvDot = shape(root, "circle", { r: 6.5, fill: "#be123c", stroke: "#ffffff", "stroke-width": 2 });

    const mols = Array.from({ length: 18 }, (_, i) => ({
      x: 74 + (i % 5) * 30,
      y: 220 + Math.floor(i / 5) * 20,
      vx: ((i % 2 ? 1 : -1) * (1.2 + (i % 3) * 0.4)),
      vy: ((i % 3 ? -1 : 1) * (1.1 + (i % 4) * 0.35)),
    }));

    const pisH = handle(root, 141, 108, {
      color: "#0369a1",
      r: 13,
      hitR: 26,
      label: "↕",
      pulse: true,
      attrs: { "aria-label": "Drag piston up or down to change volume" },
      onDrag: {
        onMove(_px, py) {
          volumeL = clamp(lerp(6.5, 1.5, (py - 84) / 180), 1.5, 6.5);
          updateUI();
        },
      },
    });

    const heatH = handle(root, 200, 338, {
      color: "#be123c",
      r: 12,
      hitR: 25,
      label: "T",
      attrs: { "aria-label": "Drag burner slider for temperature" },
      onDrag: {
        onMove(px) {
          tempK = clamp(Math.round(lerp(200, 700, (px - 76) / 140)), 200, 700);
          updateUI();
        },
      },
    });

    function updateUI() {
      const pisTop = lerp(84, 240, (6.5 - volumeL) / 5.0);
      pistonBar.setAttribute("y", (pisTop - 24).toFixed(1));
      gasBox.setAttribute("y", pisTop.toFixed(1));
      gasBox.setAttribute("height", (324 - pisTop).toFixed(1));
      const hot = clamp((tempK - 200) / 500, 0, 1);
      gasBox.setAttribute("fill", hot > 0.6 ? "#fed7aa" : hot > 0.3 ? "#fef08a" : "#bae6fd");
      moveHandle(pisH, 141, pisTop - 12);

      const hx = 76 + hot * 140;
      flameBar.setAttribute("width", (18 + hot * 112).toFixed(1));
      moveHandle(heatH, hx, 338);

      const P = (nR * tempK) / volumeL; // kPa
      const maxP = 4000;
      const toX = (v) => ox + ((v - 1.2) / 5.8) * pw;
      const toY = (p) => oy - clamp((p / maxP) * ph, 0, ph);

      const pts = [];
      for (let i = 0; i <= 50; i++) {
        const vv = lerp(1.5, 6.5, i / 50);
        pts.push([toX(vv), toY((nR * tempK) / vv)]);
      }
      isoPath.setAttribute("d", pathFromPoints(pts));
      pvDot.setAttribute("cx", toX(volumeL).toFixed(1));
      pvDot.setAttribute("cy", toY(P).toFixed(1));

      addReadout(ctx, [
        ["Volume V", `${volumeL.toFixed(2)} L`],
        ["Temp T", `${tempK} K`, "var(--mech-svg-amber)"],
        ["Pressure P", `${P.toFixed(0)} kPa`, "var(--mech-svg-coral)"],
        ["PV / T", `${(P * volumeL / tempK).toFixed(2)} J/K (Const!)`],
      ]);
      ctx.status(`🧪 PV = nRT → P = ${P.toFixed(0)} kPa at V = ${volumeL.toFixed(2)} L, T = ${tempK} K`, P > 2200 ? "warn" : "good");
    }

    let raf = 0;
    const loop = () => {
      const pisTop = lerp(84, 240, (6.5 - volumeL) / 5.0);
      const speedScale = Math.sqrt(tempK / 300);
      molLayer.replaceChildren();
      for (const m of mols) {
        m.x += m.vx * speedScale;
        m.y += m.vy * speedScale;
        if (m.x < 68) { m.x = 68; m.vx = Math.abs(m.vx); }
        if (m.x > 214) { m.x = 214; m.vx = -Math.abs(m.vx); }
        if (m.y < pisTop + 8) { m.y = pisTop + 8; m.vy = Math.abs(m.vy); }
        if (m.y > 316) { m.y = 316; m.vy = -Math.abs(m.vy); }
        shape(molLayer, "circle", { cx: m.x.toFixed(1), cy: m.y.toFixed(1), r: 4, fill: tempK > 480 ? "#be123c" : "#0369a1" });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    const sqBtn = btn("Compress (2 L)", () => {
      volumeL = 2.0;
      sfx.pop();
      updateUI();
    }, { primary: true });
    const hotBtn = btn("Heat (620 K)", () => {
      tempK = 620;
      sfx.chime();
      updateUI();
    });
    ctrlRow(ctx, [sqBtn, hotBtn]);
    updateUI();
  }

  // 3.8 (Preserved): Carnot & Otto Heat Engines
  function mountThermoCycles(ctx) {
    wrapCtx(ctx);
    const { shape, svg, handle, chipGroup, btn, sfx, onCleanup } = ctx;
    const root = svg("Carnot and Otto thermodynamic cycle simulator", "0 0 640 400");
    ctx.stage.append(root);

    let cycleType = "otto";
    let rComp = 8;
    let phase = 0.25;
    let autoRun = true;

    shape(root, "rect", { x: 24, y: 24, width: 210, height: 352, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    shape(root, "text", { x: 129, y: 48, "text-anchor": "middle", "font-size": 13.5, "font-weight": 800 }, "Cylinder");
    shape(root, "rect", { x: 64, y: 74, width: 130, height: 210, rx: 8, fill: "none", stroke: "#334155", "stroke-width": 4 });
    const gasChamber = shape(root, "rect", { x: 68, y: 78, width: 122, height: 100, fill: "#fef3c7" });
    const pistonHead = shape(root, "rect", { x: 68, y: 178, width: 122, height: 26, rx: 4, fill: "#64748b", stroke: "#0f172a", "stroke-width": 2 });
    const conRod = shape(root, "line", { x1: 129, y1: 204, x2: 129, y2: 315, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const strokeTag = shape(root, "text", { x: 129, y: 344, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Compression");

    shape(root, "rect", { x: 248, y: 24, width: 368, height: 352, rx: 18, fill: "var(--mech-svg-panel)", stroke: "var(--mech-svg-panel-stroke)" });
    const ox = 292, oy = 330, pw = 298, ph = 250;
    shape(root, "line", { x1: ox, y1: oy, x2: ox + pw, y2: oy, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
    shape(root, "line", { x1: ox, y1: oy, x2: ox, y2: oy - ph, stroke: "var(--mech-svg-axis)", "stroke-width": 2 });
    shape(root, "text", { x: ox + pw / 2, y: 358, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800 }, "Volume V");
    shape(root, "text", { x: 268, y: oy - ph / 2, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, transform: `rotate(-90 268 ${oy - ph / 2})` }, "Pressure P");

    const loopFill = shape(root, "path", { fill: "#d97706", "fill-opacity": 0.22, stroke: "var(--mech-svg-coral)", "stroke-width": 3.5 });
    const phaseDot = handle(root, ox + 120, oy - 120, {
      color: "#0369a1",
      r: 10,
      hitR: 25,
      label: "●",
      pulse: true,
      attrs: { "aria-label": "Drag thermodynamic cycle phase" },
      onDrag: {
        onStart() {
          autoRun = false;
          runBtn.textContent = "▶ Run Cycle";
        },
        onMove(x, y) {
          const pts = sampleCycle();
          const maxP = Math.max(45, ...pts.map((p) => p.P)) * 1.08;
          const minV = Math.min(...pts.map((p) => p.V));
          const maxV = Math.max(...pts.map((p) => p.V));
          let bestI = 0, bestD = Infinity;
          pts.forEach((pt, idx) => {
            const px = ox + 14 + ((pt.V - minV) / Math.max(0.1, maxV - minV)) * (pw - 28);
            const py = oy - (pt.P / maxP) * (ph - 16);
            const d = Math.hypot(x - px, y - py);
            if (d < bestD) { bestD = d; bestI = idx; }
          });
          phase = bestI / pts.length;
          renderState();
        },
      },
    });

    function sampleCycle() {
      const gamma = 1.4;
      const pts = [];
      const N = 30;
      if (cycleType === "otto") {
        const P1 = 1.0;
        const P2 = P1 * Math.pow(rComp, gamma);
        const P3 = P2 * 2.3;
        const P4 = P3 / Math.pow(rComp, gamma);
        for (let i = 0; i < N; i++) {
          const V = lerp(rComp, 1, i / N);
          pts.push({ V, P: P1 * Math.pow(rComp / V, gamma), name: "1→2 Compression", temp: 300 * Math.pow(rComp / V, gamma - 1) });
        }
        for (let i = 0; i < N; i++) {
          const P = lerp(P2, P3, i / N);
          pts.push({ V: 1, P, name: "2→3 Spark Ignition", temp: 300 * (P / P2) * Math.pow(rComp, gamma - 1) });
        }
        for (let i = 0; i < N; i++) {
          const V = lerp(1, rComp, i / N);
          pts.push({ V, P: P3 * Math.pow(1 / V, gamma), name: "3→4 Power Stroke", temp: 900 * Math.pow(1 / V, gamma - 1) });
        }
        for (let i = 0; i < N; i++) {
          const P = lerp(P4, P1, i / N);
          pts.push({ V: rComp, P, name: "4→1 Exhaust", temp: 300 + (P - P1) * 40 });
        }
      } else {
        const V1 = rComp;
        const V2 = Math.max(2.2, rComp * 0.45);
        const V3 = V2 * Math.pow(300 / 900, 1 / (gamma - 1));
        const V4 = V1 * Math.pow(300 / 900, 1 / (gamma - 1));
        const P1 = 1.6;
        const P2 = (P1 * V1) / V2;
        const P3 = P2 * Math.pow(V2 / V3, gamma);
        const P4 = (P3 * V3) / V4;
        for (let i = 0; i < N; i++) {
          const V = lerp(V1, V2, i / N);
          pts.push({ V, P: (P1 * V1) / V, name: "1→2 Isothermal (T_C)", temp: 300 });
        }
        for (let i = 0; i < N; i++) {
          const V = lerp(V2, V3, i / N);
          pts.push({ V, P: P2 * Math.pow(V2 / V, gamma), name: "2→3 Adiabatic Comp.", temp: lerp(300, 900, i / N) });
        }
        for (let i = 0; i < N; i++) {
          const V = lerp(V3, V4, i / N);
          pts.push({ V, P: (P3 * V3) / V, name: "3→4 Isothermal (T_H)", temp: 900 });
        }
        for (let i = 0; i < N; i++) {
          const V = lerp(V4, V1, i / N);
          pts.push({ V, P: P4 * Math.pow(V4 / V, gamma), name: "4→1 Adiabatic Exp.", temp: lerp(900, 300, i / N) });
        }
      }
      return pts;
    }

    function computeWork(pts) {
      let w = 0;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i];
        const b = pts[(i + 1) % pts.length];
        w += 0.5 * (a.P + b.P) * (b.V - a.V);
      }
      return Math.abs(w);
    }

    function renderState() {
      const pts = sampleCycle();
      const maxP = Math.max(45, ...pts.map((p) => p.P)) * 1.08;
      const minV = Math.min(...pts.map((p) => p.V));
      const maxV = Math.max(...pts.map((p) => p.V));

      const toX = (V) => ox + 14 + ((V - minV) / Math.max(0.1, maxV - minV)) * (pw - 28);
      const toY = (P) => oy - (P / maxP) * (ph - 16);

      const d = pts.map((p, i) => `${i === 0 ? "M" : "L"} ${toX(p.V).toFixed(1)} ${toY(p.P).toFixed(1)}`).join(" ") + " Z";
      loopFill.setAttribute("d", d);

      const idx = Math.floor(phase * pts.length) % pts.length;
      const cur = pts[idx];
      const px = toX(cur.V);
      const py = toY(cur.P);
      moveHandle(phaseDot, px, py);

      const vNorm = (cur.V - minV) / Math.max(0.1, maxV - minV);
      const hGas = 34 + vNorm * 145;
      gasChamber.setAttribute("height", hGas.toFixed(1));
      const hotness = clamp((cur.temp - 300) / 700, 0, 1);
      gasChamber.setAttribute("fill", hotness > 0.55 ? "#fb923c" : hotness > 0.25 ? "#fde047" : "#bae6fd");
      const pY = 78 + hGas;
      pistonHead.setAttribute("y", pY.toFixed(1));
      conRod.setAttribute("y1", (pY + 26).toFixed(1));
      strokeTag.textContent = cur.name;

      const work = computeWork(pts);
      const etaCarnot = 1 - 300 / 900;
      const etaOtto = 1 - 1 / Math.pow(rComp, 0.4);
      const eta = cycleType === "carnot" ? etaCarnot : etaOtto;

      addReadout(ctx, [
        ["Cycle", cycleType === "carnot" ? "Carnot (Ideal)" : `Otto (r=${rComp}:1)`],
        ["Net Work ∮PdV", `${work.toFixed(1)} kJ/kg`, "var(--mech-svg-coral)"],
        ["Efficiency η", `${(eta * 100).toFixed(1)}%`, "var(--mech-svg-green)"],
        ["Carnot Bound", `${(etaCarnot * 100).toFixed(1)}%`, "var(--mech-svg-blue)"],
      ]);
      ctx.status(`🔥 ${cur.name} · η = ${(eta * 100).toFixed(1)}% (Carnot max 66.7%)`, "good");
    }

    let raf = 0;
    const loop = () => {
      if (autoRun) {
        phase = (phase + 0.0045) % 1;
        renderState();
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    onCleanup(() => cancelAnimationFrame(raf));

    const cycleChips = chipGroup(
      [
        { value: "otto", label: "Otto Cycle" },
        { value: "carnot", label: "Carnot Cycle" },
      ],
      "otto",
      (v) => { cycleType = v; renderState(); },
    );
    const rChips = chipGroup(
      [
        { value: "5", label: "r=5:1" },
        { value: "8", label: "r=8:1" },
        { value: "11", label: "r=11:1" },
      ],
      "8",
      (v) => { rComp = Number(v); renderState(); },
    );
    const runBtn = btn("⏸ Pause", () => {
      autoRun = !autoRun;
      runBtn.textContent = autoRun ? "⏸ Pause" : "▶ Run Cycle";
      sfx.pop();
    }, { primary: true });

    ctrlRow(ctx, [cycleChips, rChips]);
    ctrlRow(ctx, [runBtn]);
    renderState();
  }

  S.registerUnit("mechanical", "u3-hs-mechanics-thermo", [
    {
      id: "statics-equilibrium",
      tier: "hs",
      icon: "🪧",
      title: "Statics Free-Body Equilibrium",
      prompt: "Drag the cable knot to balance horizontal and vertical cable tensions ΣF = 0!",
      speech: {
        en: "Move the hanging sign knot to feel how cable angles change tension forces!",
        fr: "Déplace le nœud de suspension pour voir comment les angles changent la tension des câbles !",
        zh: "拖动悬挂节点，观察左右缆绳倾角如何改变拉力大小以维持静力平衡！",
        yue: "拖動吊繩節點，睇下角度點樣改變左右鋼索拉力維持靜力平衡！",
      },
      biggerIdea: {
        summary: "For a hanging sign to stay still, sideways pulls must cancel and upward pulls must equal gravity's weight. Tight, nearly horizontal cables carry huge tension!",
        formula: "T₁ cos θ₁ = T₂ cos θ₂,   T₁ sin θ₁ + T₂ sin θ₂ = W",
        note: "Static point-mass equilibrium neglecting cable self-weight.",
      },
      mount: mountStaticsEquilibrium,
    },
    {
      id: "torque-rotational-inertia",
      tier: "hs",
      icon: "🏋️",
      title: "Torque & Inertia I = Σmr²",
      prompt: "Slide the brass weights inward like a figure skater and watch rotational speed jump!",
      speech: {
        en: "Pull the spinning weights toward the center to shrink inertia and speed up!",
        fr: "Rapproche les masses du centre pour réduire l’inertie et accélérer la rotation !",
        zh: "把旋转的重物往转轴拉近，减小转动惯量让转速瞬间飙升！",
        yue: "將旋轉重物拉近軸心，減細轉動慣量令轉速即刻飆升！",
      },
      biggerIdea: {
        summary: "Rotational inertia depends on the square of distance from the axle. Pulling weights inward halves r and cuts inertia by 4×, forcing spin speed ω to soar to conserve angular momentum!",
        formula: "I = I_rod + Σ mᵢ rᵢ²,   L = I ω = const",
        note: "Because KE_rot = L²/(2I), pulling weights inward does positive work and raises kinetic energy.",
      },
      mount: mountTorqueRotationalInertia,
    },
    {
      id: "stress-strain",
      tier: "hs",
      icon: "📈",
      title: "Stress, Strain & Young's E",
      prompt: "Pick a material and drag the hydraulic grip rightward to stretch it to fracture!",
      speech: {
        en: "Pull the test specimen to compare stiffness, yield point, and fracture!",
        fr: "Tire sur l’éprouvette pour comparer la rigidité, la limite élastique et la rupture !",
        zh: "拉伸不同材料的试件，观察弹性斜率、屈服点和断裂！",
        yue: "拉長唔同材料試件，睇下彈性斜率、屈服點同斷裂過程！",
      },
      biggerIdea: {
        summary: "Stress σ = F/A measures internal force intensity, while strain ε = ΔL/L₀ measures relative stretch. Young's modulus E = σ/ε is the slope of the linear elastic region.",
        formula: "σ = E · ε   (Hooke's Law)     E_steel ≈ 200 GPa",
        note: "Ductile metals yield and neck before breaking; brittle glass snaps cleanly from the elastic zone.",
      },
      mount: mountStressStrain,
    },
    {
      id: "spring-damper",
      tier: "hs",
      icon: "🌀",
      title: "Hooke's Energy & Damper",
      prompt: "Drag the hanging mass down and release to watch spring energy & oil damping!",
      speech: {
        en: "Pull the mass and let go! Watch potential and kinetic energy trade off as oil damping slows it.",
        fr: "Tire la masse et lâche ! Observe l’échange d’énergie élastique et cinétique avec l’amortisseur.",
        zh: "把重物往下拉再松开，观察弹性势能与动能转化以及阻尼耗散！",
        yue: "拉低重物再放手，睇下彈性勢能同動能互換同埋阻尼點樣消耗能量！",
      },
      biggerIdea: {
        summary: "A mass-spring-damper swaps kinetic and elastic energy every quarter cycle while the oil dashpot turns mechanical energy into heat.",
        formula: "m·x'' + c·x' + k·x = 0,   ζ = c / (2√(mk))",
        note: "ζ < 1 underdamped, ζ = 1 critically damped (fastest return without overshoot), ζ > 1 overdamped.",
      },
      mount: mountSpringDamper,
    },
    {
      id: "projectile-flywheel-conservation",
      tier: "hs",
      icon: "🎯",
      title: "Flywheel & Catapult Energy",
      prompt: "Aim the catapult speed & launch angle to convert flywheel energy into a bullseye arc!",
      speech: {
        en: "Convert spinning flywheel energy into launch speed to hit the castle target!",
        fr: "Convertis l’énergie du volant d’inertie en vitesse de lancement pour atteindre la cible !",
        zh: "把飞轮储存的转动动能转化为抛射速度，瞄准发射击中靶心！",
        yue: "將飛輪儲存嘅轉動能量變做發射速度，瞄準射中目標！",
      },
      biggerIdea: {
        summary: "Energy changes costume without vanishing: rotational kinetic energy ½Iω² transfers to translational ½mv₀², then climbs to gravitational mgh at the peak!",
        formula: "½ I ω² = ½ m v₀²,   R = v₀² sin(2θ) / g",
        note: "Neglects air drag and mechanism clutch losses during energy transfer.",
      },
      mount: mountProjectileFlywheelConservation,
    },
    {
      id: "bernoulli-airfoil",
      tier: "hs",
      icon: "✈️",
      title: "Bernoulli Venturi & Airfoil",
      prompt: "Drag the airfoil pitch handle to change angle of attack — watch lift & stall!",
      speech: {
        en: "Tilt the wing to speed air over the top for lift, or tilt too far and watch it stall!",
        fr: "Incline l’aile pour créer de la portance grâce à Bernoulli, ou décroche au-delà de l’angle critique !",
        zh: "调整机翼迎角，观察伯努利效应如何产生升力，以及超过临界迎角时的失速涡旋！",
        yue: "調較機翼迎角，睇下伯努利效應點樣產生升力同超過臨界角點解會失速！",
      },
      biggerIdea: {
        summary: "Faster airflow over a pitched wing lowers static pressure via Bernoulli's principle, generating upward lift. Beyond α_crit ≈ 15°, boundary layer separation causes stall.",
        formula: "P + ½ρv² = const,   C_L ≈ 2π sin(α)",
        note: "Switch to Venturi Pipe mode to see fluid speed up inside a narrow throat while manometer pressure columns drop.",
      },
      mount: mountBernoulliAirfoil,
    },
    {
      id: "ideal-gas-piston",
      tier: "hs",
      icon: "🧪",
      title: "Ideal Gas PV = nRT Piston",
      prompt: "Drag the piston to squeeze bouncing gas molecules or slide the burner temperature!",
      speech: {
        en: "Squeeze the cylinder or warm the gas to watch molecules bounce faster and raise pressure!",
        fr: "Comprime le cylindre ou chauffe le gaz pour voir les molécules s’agiter et monter la pression !",
        zh: "上下推拉活塞压缩体积或加热气体，观察分子撞击加快与压力升高！",
        yue: "推拉活塞壓縮氣體或者加熱，睇下分子撞得更快同壓力上升！",
      },
      biggerIdea: {
        summary: "Gas pressure comes from billions of molecules bouncing off the piston wall. Squeezing volume V or raising temperature T makes collisions more frequent and harder!",
        formula: "P V = n R T",
        note: "1-mole ideal gas model (R = 8.314 J/mol·K); PV/T stays invariant.",
      },
      mount: mountIdealGasPiston,
    },
    {
      id: "thermo-cycles",
      tier: "hs",
      icon: "🔥",
      title: "Carnot & Otto Heat Engines",
      prompt: "Drag the cycle phase handle or switch Carnot vs Otto to integrate work on the P-V loop!",
      speech: {
        en: "Drag through the four engine strokes and see how heat turns into work on the pressure volume loop!",
        fr: "Parcours les quatre temps du moteur et vois comment la chaleur devient du travail !",
        zh: "拖动循环相位滑点，在压力-体积图上观察热机如何把热量变成机械功！",
        yue: "拖動循環相位，喺壓力體積圖上面睇熱機點樣將熱量變做功！",
      },
      biggerIdea: {
        summary: "The area enclosed inside a clockwise P–V loop equals net work output W = ∮ P dV. No heat engine operating between T_H and T_C can beat the Carnot efficiency limit.",
        formula: "η = W_net / Q_in ≤ η_Carnot = 1 − T_C / T_H     Otto: η = 1 − 1 / r^(γ−1)",
        note: "Model uses ideal diatomic gas (γ = 1.4), T_C = 300 K, T_H = 900 K.",
      },
      mount: mountThermoCycles,
    },
  ]);
})();
