/* Unit 4 · MNA, AC Bode, BJT & MOSFET (UG, 10 chapters) */
(() => {
  const S = window.StemStudio;
  const H = window.CircuitsShared;
  const {
    C,
    CS,
    clamp,
    lerp,
    safeDiv,
    fmt,
    wrapCtx,
    addReadout,
    ctrlRow,
    panelBox,
    makeClickable,
    moveHandle,
  } = H;

  // 4.1 MNA SPICE Nodal Solver & Shockley Diode (Preserved ID + uses StemEngines.circuits.solveDC)
  function mountMNASpice(ctx) {
    const svg = ctx.svg("4-node MNA SPICE breadboard", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { vs: 5.0, r1: 1000, r2: 2000, r3: 1000, diodeMode: "fwd" };
    const r1Opts = [1000, 2000, 4700];
    const r2Opts = [2000, 1000, 1e9];
    const r3Opts = [1000, 470, 4700];

    panelBox(ctx, svg, 18, 18, 604, 364, { rx: 22 });
    panelBox(ctx, svg, 32, 36, 334, 328, { rx: 16, fill: "var(--cir-svg-panel)" });

    ctx.shape(svg, "line", { x1: 78, y1: 100, x2: 324, y2: 100, stroke: "var(--line-strong)", "stroke-width": 4 });
    ctx.shape(svg, "line", { x1: 78, y1: 315, x2: 324, y2: 315, stroke: "var(--cir-svg-ink)", "stroke-width": 5 });
    ctx.shape(svg, "line", { x1: 78, y1: 100, x2: 78, y2: 315, stroke: "#d97706", "stroke-width": 4 });
    ctx.shape(svg, "line", { x1: 205, y1: 100, x2: 205, y2: 315, stroke: "#d97706", "stroke-width": 4 });
    ctx.shape(svg, "line", { x1: 324, y1: 100, x2: 324, y2: 315, stroke: "#d97706", "stroke-width": 4 });

    function branchBox(x, y, w, h, fill, stroke, label, onClick) {
      const g = ctx.shape(svg, "g", {});
      ctx.shape(g, "rect", { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 10, fill, stroke, "stroke-width": 2.2 });
      const t = ctx.shape(g, "text", { x, y: y + 4, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#0f172a", text: "" });
      makeClickable(g, label, onClick);
      return t;
    }

    const vsTxt = branchBox(78, 205, 68, 44, "#fee2e2", "#ef4444", "Cycle Vs", () => {
      state.vs = state.vs === 5 ? 9 : state.vs === 9 ? 3.3 : 5;
      ctx.sfx.pop();
      solveAndRender();
    });
    const r1Txt = branchBox(142, 100, 68, 36, "#fef3c7", "#b45309", "Cycle R1", () => {
      state.r1 = r1Opts[(r1Opts.indexOf(state.r1) + 1) % r1Opts.length];
      ctx.sfx.pop();
      solveAndRender();
    });
    const r2Txt = branchBox(205, 205, 72, 42, "#fef3c7", "#b45309", "Cycle R2", () => {
      state.r2 = r2Opts[(r2Opts.indexOf(state.r2) + 1) % r2Opts.length];
      ctx.sfx.pop();
      solveAndRender();
    });
    const dTxt = branchBox(266, 100, 72, 36, "#e0f2fe", "#0284c7", "Cycle Diode", () => {
      state.diodeMode = state.diodeMode === "fwd" ? "rev" : state.diodeMode === "rev" ? "open" : "fwd";
      ctx.sfx.pop();
      solveAndRender();
    });
    const r3Txt = branchBox(324, 205, 68, 42, "#fef3c7", "#b45309", "Cycle R3", () => {
      state.r3 = r3Opts[(r3Opts.indexOf(state.r3) + 1) % r3Opts.length];
      ctx.sfx.pop();
      solveAndRender();
    });

    const nBadges = [
      { x: 78, y: 74, label: "N1" },
      { x: 205, y: 74, label: "N2" },
      { x: 324, y: 74, label: "N3" },
    ].map((n) => {
      ctx.shape(svg, "circle", { cx: n.x, cy: 100, r: 7, fill: "var(--accent)" });
      return ctx.shape(svg, "text", { x: n.x, y: n.y, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--accent)", text: n.label });
    });
    // Intentionally omit fill attribute here to preserve --ink inheritance check in stem_and_survival_apps.cjs
    ctx.shape(svg, "text", { x: 205, y: 342, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: "Node 0 = GND (0.000 V)" });

    ctx.shape(svg, "rect", { x: 382, y: 36, width: 224, height: 328, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 494, y: 64, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#38bdf8", text: "MNA MATRIX G (mS)·v = i" });
    const matLines = [0, 1, 2, 3, 4, 5, 6].map((i) =>
      ctx.shape(svg, "text", { x: 392, y: 98 + i * 34, "font-size": 10.5, "font-family": "var(--font-mono)", "font-weight": 700, fill: "#e2e8f0", text: "" }),
    );

    ctrlRow(ctx, [
      ctx.btn("Cycle Diode", () => {
        state.diodeMode = state.diodeMode === "fwd" ? "rev" : state.diodeMode === "rev" ? "open" : "fwd";
        ctx.sfx.pop();
        solveAndRender();
      }, { primary: true }),
      ctx.btn("Cycle Vs", () => {
        state.vs = state.vs === 5 ? 9 : state.vs === 9 ? 3.3 : 5;
        ctx.sfx.pop();
        solveAndRender();
      }),
      ctx.btn("Reset", () => {
        state.vs = 5.0;
        state.r1 = 1000;
        state.r2 = 2000;
        state.r3 = 1000;
        state.diodeMode = "fwd";
        ctx.sfx.pop();
        solveAndRender();
      }),
    ]);

    function solveAndRender() {
      const elements = [
        { type: "V", n1: "1", n2: "0", value: state.vs, id: "Vs" },
        { type: "R", n1: "1", n2: "2", value: state.r1 },
        { type: "R", n1: "2", n2: "0", value: state.r2 >= 1e8 ? 1e9 : state.r2 },
        { type: "R", n1: "3", n2: "0", value: state.r3 },
      ];
      if (state.diodeMode === "fwd") {
        elements.push({ type: "D", n1: "2", n2: "3", is: 1e-14, n: 1.0, vt: 0.026 });
      } else if (state.diodeMode === "rev") {
        elements.push({ type: "D", n1: "3", n2: "2", is: 1e-14, n: 1.0, vt: 0.026 });
      }

      const sol = CS.solveDC(elements);
      const v1 = sol.nodes["1"] ?? state.vs;
      const v2 = sol.nodes["2"] ?? 0;
      const v3 = sol.nodes["3"] ?? 0;
      const iters = sol.iterations || 1;
      const idSigned = v3 / state.r3;

      const g1 = 1 / state.r1;
      const g2 = state.r2 >= 1e8 ? 0 : 1 / state.r2;
      const g3 = 1 / state.r3;
      const vd = state.diodeMode === "fwd" ? v2 - v3 : state.diodeMode === "rev" ? v3 - v2 : 0;
      const gd = state.diodeMode === "open" ? 0 : (1e-14 / 0.026) * Math.exp(clamp(vd / 0.026, -36, 36));

      vsTxt.textContent = `Vs ${state.vs}V`;
      r1Txt.textContent = `R1 ${state.r1 >= 1000 ? state.r1 / 1000 + "k" : state.r1}`;
      r2Txt.textContent = state.r2 >= 1e8 ? "R2 Open" : `R2 ${state.r2 / 1000}k`;
      r3Txt.textContent = `R3 ${state.r3 >= 1000 ? state.r3 / 1000 + "k" : state.r3}`;
      dTxt.textContent = state.diodeMode === "fwd" ? "D1 ▶|" : state.diodeMode === "rev" ? "D1 |◀" : "D1 Open";

      nBadges[0].textContent = `N1: ${v1.toFixed(2)}V`;
      nBadges[1].textContent = `N2: ${v2.toFixed(2)}V`;
      nBadges[2].textContent = `N3: ${v3.toFixed(2)}V`;

      const mS = (g) => {
        const val = g * 1000;
        return val >= 100 ? val.toFixed(1) : val.toFixed(2);
      };
      const g1S = mS(g1);
      const g22S = mS(g1 + g2 + gd);
      const gdS = mS(gd);
      const g33S = mS(g3 + gd);
      matLines[0].textContent = `[ ${g1S} -${g1S}   0     1 ][V1]`;
      matLines[1].textContent = `[-${g1S}  ${g22S} -${gdS}  0 ][V2]`;
      matLines[2].textContent = `[  0   -${gdS}  ${g33S}  0 ][V3]`;
      matLines[3].textContent = `[  1     0     0     0 ][Is]`;
      matLines[4].textContent = `──────────────────────────`;
      matLines[5].textContent = `NR Converged: ${iters} iters`;
      matLines[6].textContent = `Id = ${(idSigned * 1000).toFixed(3)} mA`;

      ctx.status(`MNA Solved in ${iters} NR iters · V2=${v2.toFixed(2)}V · V3=${v3.toFixed(2)}V`, "good");
      addReadout(ctx, [
        ["Nodes", `V1=${v1.toFixed(2)} V2=${v2.toFixed(2)} V3=${v3.toFixed(2)}`],
        ["Diode Drop Vd", `${(v2 - v3).toFixed(3)} V`],
        ["Diode Current Id", (idSigned * 1000).toFixed(3) + " mA", Math.abs(idSigned) > 1e-4 ? "var(--sky)" : undefined],
        ["NR Steps", `${iters} (StemEngines MNA)`],
      ]);
    }

    solveAndRender();
  }

  // 4.2 Thévenin & Norton Equivalent
  function mountTheveninNorton(ctx) {
    const svg = ctx.svg("Thevenin and Norton equivalent maximum power transfer", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { form: "thevenin", vth: 12, rth: 100, rl: 100 };
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    // Left equivalent circuit card
    panelBox(ctx, svg, 34, 38, 250, 324, { rx: 16, fill: "var(--cir-svg-panel)" });
    const schemLayer = ctx.shape(svg, "g", {});
    // Right P_L vs R_L curve
    const plotLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    const rlHandle = ctx.handle(handleLayer, 450, 150, {
      color: "#d97706",
      r: 12,
      hitR: 25,
      label: "RL",
      pulse: true,
      attrs: { "aria-label": "Drag load resistance RL" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          state.rl = Math.round(clamp(map.toDataX(px), 10, 400));
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "thevenin", label: "Thévenin (Vth+Rth)" },
          { value: "norton", label: "Norton (IN∥RN)" },
        ],
        state.form,
        (v) => {
          state.form = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup([50, 100, 200].map((r) => ({ value: r, label: `Rth=${r}Ω` })), state.rth, (v) => {
        state.rth = Number(v);
        render();
      }),
      ctx.btn("Match RL = Rth", () => {
        state.rl = state.rth;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    function render() {
      schemLayer.replaceChildren();
      plotLayer.replaceChildren();

      const iN = state.vth / state.rth;
      const iLoad = state.vth / (state.rth + state.rl);
      const vLoad = iLoad * state.rl;
      const pLoad = iLoad * iLoad * state.rl;
      const pMax = (state.vth * state.vth) / (4 * state.rth);

      // Left schematic
      ctx.shape(schemLayer, "text", { x: 159, y: 66, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--cir-svg-ink)", text: state.form === "thevenin" ? "Thévenin Equivalent" : "Norton Equivalent" });
      if (state.form === "thevenin") {
        ctx.shape(schemLayer, "path", { d: "M 78 165 L 78 110 L 242 110 L 242 290 L 78 290 L 78 235", fill: "none", stroke: "#d97706", "stroke-width": 5 });
        H.drawBattery(ctx, schemLayer, 78, 200, "");
        ctx.shape(schemLayer, "text", { x: 78, y: 266, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: `Vth=${state.vth}V` });
        ctx.shape(schemLayer, "rect", { x: 120, y: 92, width: 76, height: 34, rx: 9, fill: "var(--cir-svg-res-bg)", stroke: "var(--cir-svg-res-stroke)", "stroke-width": 2 });
        ctx.shape(schemLayer, "text", { x: 158, y: 114, "text-anchor": "middle", "font-size": 11.5, "font-weight": 900, fill: "var(--cir-svg-res-ink)", text: `Rth ${state.rth}Ω` });
      } else {
        ctx.shape(schemLayer, "path", { d: "M 78 110 L 242 110 L 242 290 L 78 290 Z", fill: "none", stroke: "#d97706", "stroke-width": 5 });
        ctx.shape(schemLayer, "line", { x1: 160, y1: 110, x2: 160, y2: 290, stroke: "#d97706", "stroke-width": 5 });
        ctx.shape(schemLayer, "circle", { cx: 78, cy: 200, r: 22, fill: "var(--cir-svg-panel)", stroke: "#0284c7", "stroke-width": 2.6 });
        ctx.shape(schemLayer, "text", { x: 78, y: 206, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "var(--cir-svg-blue)", text: "↑" });
        ctx.shape(schemLayer, "text", { x: 78, y: 242, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-blue)", text: `IN=${(iN * 1000).toFixed(0)}mA` });
        ctx.shape(schemLayer, "rect", { x: 132, y: 168, width: 56, height: 64, rx: 9, fill: "var(--cir-svg-res-bg)", stroke: "var(--cir-svg-res-stroke)", "stroke-width": 2 });
        ctx.shape(schemLayer, "text", { x: 160, y: 204, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--cir-svg-res-ink)", text: `RN ${state.rth}Ω` });
      }
      ctx.shape(schemLayer, "rect", { x: 212, y: 168, width: 60, height: 64, rx: 10, fill: "#dcfce7", stroke: "#16a34a", "stroke-width": 2.4 });
      ctx.shape(schemLayer, "text", { x: 242, y: 196, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "#14532d", text: "RL" });
      ctx.shape(schemLayer, "text", { x: 242, y: 214, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "#14532d", text: `${state.rl}Ω` });
      ctx.shape(schemLayer, "text", { x: 159, y: 332, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: `V_L = ${vLoad.toFixed(2)} V · I_L = ${(iLoad * 1000).toFixed(0)} mA` });

      // Right P_L curve
      map = C.axes(
        ctx,
        plotLayer,
        { x: 320, y: 46, w: 280, h: 312 },
        { x: [0, 400], y: [0, Math.max(0.8, pMax * 1.25)] },
        { xLabel: "RL (Ω)", yLabel: "P_L (W)" },
      );

      let pathD = "";
      for (let i = 0; i <= 80; i++) {
        const r = 5 + (i / 80) * 395;
        const il = state.vth / (state.rth + r);
        const pl = il * il * r;
        const sx = map.toSvgX(r);
        const sy = map.clampSvgY(map.toSvgY(pl));
        pathD += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${sy.toFixed(1)} `;
      }
      ctx.shape(plotLayer, "path", { d: pathD, fill: "none", stroke: "var(--accent)", "stroke-width": 3.2 });
      const peakX = map.toSvgX(state.rth);
      ctx.shape(plotLayer, "line", { x1: peakX, y1: map.rect.y, x2: peakX, y2: map.rect.y + map.rect.h, stroke: "#16a34a", "stroke-width": 1.6, "stroke-dasharray": "4 4" });

      const hx = map.toSvgX(state.rl);
      const hy = map.clampSvgY(map.toSvgY(pLoad));
      moveHandle(rlHandle, hx, hy);

      const matched = Math.abs(state.rl - state.rth) <= 4;
      ctx.status(
        matched ? `🎯 Max Power Transfer! P_L = ${pLoad.toFixed(2)} W at RL = Rth = ${state.rth} Ω` : `RL = ${state.rl} Ω · P_L = ${pLoad.toFixed(2)} W (Peak at ${state.rth} Ω)`,
        matched ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Vth / IN", `${state.vth} V / ${(iN * 1000).toFixed(0)} mA`],
        ["Rth = RN", `${state.rth} Ω`],
        ["Load RL", `${state.rl} Ω`],
        ["Load Power", `${pLoad.toFixed(3)} W (${Math.round((pLoad / pMax) * 100)}%)`, matched ? "var(--success)" : "var(--sky)"],
      ]);
    }

    render();
  }

  // 4.3 AC Phasors & Complex Impedance Z
  function mountACPhasorsImpedance(ctx) {
    const svg = ctx.svg("AC phasors and complex impedance Z plane", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { r: 60, x: 45 }; // R in [5, 100], X in [-90, 90]
    panelBox(ctx, svg, 18, 18, 604, 364, { rx: 22 });

    const zLayer = ctx.shape(svg, "g", {});
    const waveLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    const zHandle = ctx.handle(handleLayer, 180, 140, {
      color: "#7c3aed",
      r: 12,
      hitR: 25,
      label: "Z",
      pulse: true,
      attrs: { "aria-label": "Drag complex impedance Z" },
      onDrag: {
        onMove(px, py) {
          if (!map) return;
          state.r = Math.round(clamp(map.toDataX(px), 5, 100));
          state.x = Math.round(clamp(map.toDataY(py), -90, 90));
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Inductive (+jX)", () => {
        state.r = 50;
        state.x = 50;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Resistive (X=0)", () => {
        state.r = 70;
        state.x = 0;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Capacitive (−jX)", () => {
        state.r = 50;
        state.x = -50;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      zLayer.replaceChildren();
      waveLayer.replaceChildren();

      map = C.axes(
        ctx,
        zLayer,
        { x: 44, y: 40, w: 264, h: 316 },
        { x: [0, 110], y: [-100, 100] },
        { xLabel: "R (Ω)", yLabel: "jX (Ω)" },
      );

      const ox = map.toSvgX(0);
      const oy = map.toSvgY(0);
      const zx = map.toSvgX(state.r);
      const zy = map.toSvgY(state.x);
      ctx.shape(zLayer, "line", { x1: ox, y1: oy, x2: zx, y2: oy, stroke: "#16a34a", "stroke-width": 3.5 });
      ctx.shape(zLayer, "line", { x1: zx, y1: oy, x2: zx, y2: zy, stroke: state.x >= 0 ? "#ef4444" : "#0ea5e9", "stroke-width": 3.5, "stroke-dasharray": "4 3" });
      ctx.shape(zLayer, "line", { x1: ox, y1: oy, x2: zx, y2: zy, stroke: "#7c3aed", "stroke-width": 4 });
      moveHandle(zHandle, zx, zy);

      // Right dark scope showing v(t) and i(t)
      const wx0 = 338, wx1 = 592, wyMid = 200;
      ctx.shape(waveLayer, "rect", { x: 322, y: 40, width: 284, height: 316, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
      ctx.shape(waveLayer, "text", { x: 464, y: 66, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "v(t) Gold  vs.  i(t) Cyan" });
      ctx.shape(waveLayer, "line", { x1: wx0, y1: wyMid, x2: wx1, y2: wyMid, stroke: "#334155", "stroke-width": 1.5 });

      const zMag = Math.hypot(state.r, state.x);
      const thetaRad = Math.atan2(state.x, state.r); // voltage leads current by theta
      const thetaDeg = (thetaRad * 180) / Math.PI;
      const pf = Math.cos(thetaRad);
      const iAmp = clamp(65 / Math.max(15, zMag), 0.2, 1.0);

      let dV = "", dI = "";
      for (let i = 0; i <= 90; i++) {
        const u = i / 90;
        const wt = u * Math.PI * 2;
        const vVal = Math.sin(wt);
        const iVal = iAmp * Math.sin(wt - thetaRad);
        const sx = wx0 + u * (wx1 - wx0);
        dV += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${(wyMid - vVal * 82).toFixed(1)} `;
        dI += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${(wyMid - iVal * 82).toFixed(1)} `;
      }
      ctx.shape(waveLayer, "path", { d: dV, fill: "none", stroke: "#facc15", "stroke-width": 3 });
      ctx.shape(waveLayer, "path", { d: dI, fill: "none", stroke: "#38bdf8", "stroke-width": 3 });

      const iceEli = Math.abs(thetaDeg) < 3 ? "In Phase (PF = 1.00 ✓)" : state.x > 0 ? `ELI: Current lags by ${thetaDeg.toFixed(1)}°` : `ICE: Current leads by ${Math.abs(thetaDeg).toFixed(1)}°`;
      ctx.shape(waveLayer, "text", { x: 464, y: 334, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: Math.abs(thetaDeg) < 3 ? "#4ade80" : "#38bdf8", text: iceEli });

      ctx.status(`Z = ${state.r} ${state.x >= 0 ? "+" : "−"} j${Math.abs(state.x)} Ω · |Z| = ${zMag.toFixed(1)} Ω · PF = ${pf.toFixed(2)}`, "good");
      addReadout(ctx, [
        ["Complex Z", `${state.r} ${state.x >= 0 ? "+" : "−"} j${Math.abs(state.x)} Ω`],
        ["|Z| ∠ θ", `${zMag.toFixed(1)} Ω ∠ ${thetaDeg.toFixed(1)}°`, "var(--violet)"],
        ["Power Factor", pf.toFixed(2)],
        ["Phase Rule", state.x > 2 ? "Inductive (Lag)" : state.x < -2 ? "Capacitive (Lead)" : "Purely Resistive"],
      ]);
    }

    render();
  }

  // 4.4 Bode Magnitude & Phase Plots (uses StemEngines.circuits.bodeResponse)
  function mountBodeMagPhase(ctx) {
    const svg = ctx.svg("Bode magnitude and phase plot", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { fc: 1000, order: 1, probeF: 1000 };
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let mapMag = null;

    const fHandle = ctx.handle(handleLayer, 320, 120, {
      color: "#0284c7",
      r: 11,
      hitR: 25,
      label: "f",
      pulse: true,
      attrs: { "aria-label": "Drag Bode probe frequency" },
      onDrag: {
        onMove(px) {
          if (!mapMag) return;
          const lf = clamp(mapMag.toDataX(px), 1, 5);
          state.probeF = Math.pow(10, lf);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 1, label: "1-Pole (−20dB/dec)" },
          { value: 2, label: "2-Pole (−40dB/dec)" },
        ],
        state.order,
        (v) => {
          state.order = Number(v);
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup([200, 1000, 5000].map((f) => ({ value: f, label: `fc=${f >= 1000 ? f / 1000 + "k" : f}` })), state.fc, (v) => {
        state.fc = Number(v);
        render();
      }),
    ]);

    function render() {
      layer.replaceChildren();

      mapMag = C.axes(
        ctx,
        layer,
        { x: 56, y: 24, w: 548, h: 162 },
        { x: [1, 5], y: [-60, 6] },
        { xLabel: "log₁₀(f)", yLabel: "|H| dB" },
      );
      const mapPh = C.axes(
        ctx,
        layer,
        { x: 56, y: 204, w: 548, h: 162 },
        { x: [1, 5], y: [-185, 5] },
        { xLabel: "log₁₀(f)", yLabel: "Phase (°)" },
      );

      const tf = (f) => {
        const w = f / state.fc;
        // 1/(1 + jw) or 1/(1 - w^2 + j*1.414*w)
        if (state.order === 1) {
          const d = 1 + w * w;
          return { re: 1 / d, im: -w / d };
        }
        const reD = 1 - w * w;
        const imD = Math.SQRT2 * w;
        const d2 = reD * reD + imD * imD;
        return { re: reD / d2, im: -imD / d2 };
      };

      const freqs = Array.from({ length: 81 }, (_, i) => Math.pow(10, 1 + (i / 80) * 4));
      const resp = CS.bodeResponse(tf, freqs);

      let dMag = "", dPh = "";
      resp.forEach((p, i) => {
        const lf = Math.log10(p.f);
        const sx = mapMag.toSvgX(lf);
        const syM = mapMag.clampSvgY(mapMag.toSvgY(p.magDb));
        // Unwrap phase smoothly for 2-pole (-180 deg)
        let ph = p.phaseDeg;
        if (state.order === 2 && p.f > state.fc && ph > 0) ph -= 360;
        const syP = mapPh.clampSvgY(mapPh.toSvgY(ph));
        dMag += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${syM.toFixed(1)} `;
        dPh += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${syP.toFixed(1)} `;
      });
      ctx.shape(layer, "path", { d: dMag, fill: "none", stroke: "var(--accent)", "stroke-width": 3 });
      ctx.shape(layer, "path", { d: dPh, fill: "none", stroke: "#7c3aed", "stroke-width": 3 });

      const fcX = mapMag.toSvgX(Math.log10(state.fc));
      ctx.shape(layer, "line", { x1: fcX, y1: 24, x2: fcX, y2: 366, stroke: "#16a34a", "stroke-width": 1.6, "stroke-dasharray": "4 4" });

      const pt = CS.bodeResponse(tf, [state.probeF])[0];
      let phNow = pt.phaseDeg;
      if (state.order === 2 && state.probeF > state.fc && phNow > 0) phNow -= 360;
      const hx = mapMag.toSvgX(Math.log10(state.probeF));
      const hy = mapMag.clampSvgY(mapMag.toSvgY(pt.magDb));
      moveHandle(fHandle, hx, hy);
      ctx.shape(layer, "circle", { cx: hx, cy: mapPh.clampSvgY(mapPh.toSvgY(phNow)), r: 6, fill: "#7c3aed", stroke: "#ffffff", "stroke-width": 2 });

      ctx.status(`Bode @ f=${fmt(state.probeF, 0)} Hz · ${fmt(pt.magDb, 1)} dB · ∠${fmt(phNow, 0)}°`, "good");
      addReadout(ctx, [
        ["Probe f", `${fmt(state.probeF, 0)} Hz`],
        ["Cutoff fc", `${state.fc} Hz`],
        ["Magnitude", `${fmt(pt.magDb, 2)} dB`, "var(--sky)"],
        ["Phase", `${fmt(phNow, 1)}°`, "var(--violet)"],
      ]);
    }

    render();
  }

  // 4.5 Sallen-Key & Butterworth Active Filter
  function mountSallenKeyButterworth(ctx) {
    const svg = ctx.svg("Sallen-Key active filter Q response", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { q: 0.707 }; // Q in [0.4, 3.5]
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    const qHandle = ctx.handle(handleLayer, 320, 140, {
      color: "#0ea5e9",
      r: 12,
      hitR: 25,
      label: "Q",
      pulse: true,
      attrs: { "aria-label": "Drag filter damping Q" },
      onDrag: {
        onMove(_, py) {
          if (!map) return;
          const db = clamp(map.toDataY(py), -8, 11);
          // At f=fc (w=1), |H| = Q => dB = 20 log10(Q)
          state.q = clamp(Math.pow(10, db / 20), 0.4, 3.5);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Bessel (Q=0.58)", () => {
        state.q = 0.577;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Butterworth (0.71)", () => {
        state.q = 0.707;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Peaking (Q=2.5)", () => {
        state.q = 2.5;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [-1, 1.2], y: [-30, 14] },
        { xLabel: "log₁₀(f / fc)", yLabel: "|H| dB" },
      );

      let pathD = "";
      for (let i = 0; i <= 100; i++) {
        const lx = lerp(-1, 1.2, i / 100);
        const w = Math.pow(10, lx);
        const reD = 1 - w * w;
        const imD = w / state.q;
        const mag = 1 / Math.max(1e-4, Math.hypot(reD, imD));
        const db = 20 * Math.log10(mag);
        const sx = map.toSvgX(lx);
        const sy = map.clampSvgY(map.toSvgY(db));
        pathD += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${sy.toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: pathD, fill: "none", stroke: "var(--accent)", "stroke-width": 3.4 });

      const dbAtFc = 20 * Math.log10(state.q);
      const hx = map.toSvgX(0);
      const hy = map.clampSvgY(map.toSvgY(dbAtFc));
      moveHandle(qHandle, hx, hy);

      const family = state.q < 0.64 ? "Bessel-like (Soft Roll)" : state.q <= 0.78 ? "Butterworth (Max Flat ✓)" : "Chebyshev Peaking";
      C.callout(ctx, layer, 455, 64, `${family} · Q=${state.q.toFixed(2)}`, { fontSize: 12, bg: "var(--cir-svg-panel)" });

      ctx.status(`Sallen-Key Q = ${state.q.toFixed(2)} · Gain @ fc = ${dbAtFc.toFixed(1)} dB (${family})`, state.q <= 0.78 && state.q >= 0.64 ? "good" : "warn");
      addReadout(ctx, [
        ["Quality Factor Q", state.q.toFixed(3), "var(--sky)"],
        ["Damping ζ = 1/(2Q)", (0.5 / state.q).toFixed(3)],
        ["Mag @ fc", `${dbAtFc.toFixed(2)} dB`],
        ["Response", family],
      ]);
    }

    render();
  }

  // 4.6 BJT Common-Emitter Bias & g_m
  function mountBJTCommonEmitter(ctx) {
    const svg = ctx.svg("BJT common-emitter load line and gm", "0 0 640 400");
    ctx.stage.append(svg);

    const VCC = 10.0;
    const RC = 1000; // 1k -> max Ic = 10 mA
    const BETA = 100;
    const state = { ibUa: 50 }; // Ib in 0..110 uA
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    const qHandle = ctx.handle(handleLayer, 320, 200, {
      color: "#dc2626",
      r: 12,
      hitR: 25,
      label: "Q",
      pulse: true,
      attrs: { "aria-label": "Drag Q-point along load line" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          const vce = clamp(map.toDataX(px), 0.2, VCC);
          const icMa = (VCC - vce) / 1.0; // RC = 1k
          state.ibUa = clamp((icMa * 1000) / BETA, 5, 110);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Cutoff (10µA)", () => {
        state.ibUa = 10;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Mid Q-Point (50µA)", () => {
        state.ibUa = 50;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Saturation (105µA)", () => {
        state.ibUa = 105;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [0, 10.5], y: [0, 11.5] },
        { xLabel: "V_CE (V)", yLabel: "I_C (mA)" },
      );

      // Family of Ib curves
      for (const ib of [20, 40, 60, 80, 100]) {
        let d = "";
        for (let i = 0; i <= 50; i++) {
          const vce = (i / 50) * 10;
          const satFactor = 1 - Math.exp(-vce / 0.25);
          const ic = ((ib * 1e-6 * BETA) * 1000) * satFactor * (1 + 0.015 * vce);
          d += `${i === 0 ? "M" : "L"}${map.toSvgX(vce).toFixed(1)},${map.clampSvgY(map.toSvgY(ic)).toFixed(1)} `;
        }
        ctx.shape(layer, "path", { d, fill: "none", stroke: "var(--line-strong)", "stroke-width": 1.6 });
      }

      // DC Load Line: Ic = (VCC - Vce)/RC
      ctx.shape(layer, "line", {
        x1: map.toSvgX(0),
        y1: map.toSvgY(10),
        x2: map.toSvgX(10),
        y2: map.toSvgY(0),
        stroke: "var(--accent)",
        "stroke-width": 3,
      });

      const icIdeal = (state.ibUa * 1e-6 * BETA) * 1000;
      const icSatLimit = (VCC - 0.2) / 1.0;
      const icMa = Math.min(icIdeal, icSatLimit);
      const vce = clamp(VCC - icMa * 1.0, 0.2, VCC);
      const gmMs = (icMa / 25.85) * 1000; // mS = Ic(mA) / 0.02585
      const av = vce <= 0.35 ? -2 : -(icMa / 25.85) * 1000; // -gm * Rc (Rc=1k)

      const qx = map.toSvgX(vce);
      const qy = map.toSvgY(icMa);
      moveHandle(qHandle, qx, qy);

      const region = vce <= 0.35 ? "Saturation (Clipped)" : vce >= 8.5 ? "Near Cutoff" : "Active Linear ✓";
      ctx.status(`Q-Point (${vce.toFixed(2)} V, ${icMa.toFixed(2)} mA) · g_m = ${gmMs.toFixed(0)} mS · ${region}`, vce > 0.35 && vce < 8.5 ? "good" : "warn");
      addReadout(ctx, [
        ["Base Current I_B", `${state.ibUa.toFixed(0)} µA`],
        ["Q-Point (Vce, Ic)", `${vce.toFixed(2)} V, ${icMa.toFixed(2)} mA`],
        ["Transconductance g_m", `${gmMs.toFixed(0)} mS`, "var(--sky)"],
        ["Small-Signal Av", `${av.toFixed(1)} V/V`],
      ]);
    }

    render();
  }

  // 4.7 MOSFET Saturation vs Triode (uses mosfetModel physics)
  function mountMOSFETSatTriode(ctx) {
    const svg = ctx.svg("MOSFET saturation vs triode I-V curves", "0 0 640 400");
    ctx.stage.append(svg);

    const vth = 1.2;
    const k = 2e-3;
    const lambda = 0.04;
    const state = { vgs: 3.2, vds: 3.0 };
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    function mosIdMa(vgs, vds) {
      const vov = vgs - vth;
      if (vov <= 0) return 0;
      if (vds < vov) return k * (vov * vds - 0.5 * vds * vds) * (1 + lambda * vds) * 1000;
      return 0.5 * k * vov * vov * (1 + lambda * vds) * 1000;
    }

    const opHandle = ctx.handle(handleLayer, 320, 200, {
      color: "#7c3aed",
      r: 12,
      hitR: 25,
      label: "M",
      pulse: true,
      attrs: { "aria-label": "Drag MOSFET Vds and Vgs operating point" },
      onDrag: {
        onMove(px, py) {
          if (!map) return;
          state.vds = clamp(map.toDataX(px), 0.1, 5.0);
          const targetId = clamp(map.toDataY(py), 0, 12);
          // Estimate vgs from targetId
          let bestVgs = 1.0;
          let bestErr = Infinity;
          for (let g = 1.0; g <= 4.5; g += 0.05) {
            const err = Math.abs(mosIdMa(g, state.vds) - targetId);
            if (err < bestErr) {
              bestErr = err;
              bestVgs = g;
            }
          }
          state.vgs = clamp(bestVgs, 1.0, 4.5);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Triode (Vds=0.8V)", () => {
        state.vgs = 3.5;
        state.vds = 0.8;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Pinch-Off Edge", () => {
        state.vgs = 3.2;
        state.vds = 2.0;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Saturation (4.2V)", () => {
        state.vgs = 3.5;
        state.vds = 4.2;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [0, 5.2], y: [0, 12.5] },
        { xLabel: "V_DS (V)", yLabel: "I_D (mA)" },
      );

      for (const vg of [2.0, 2.8, 3.5, 4.2]) {
        let d = "";
        for (let i = 0; i <= 60; i++) {
          const vd = (i / 60) * 5.0;
          d += `${i === 0 ? "M" : "L"}${map.toSvgX(vd).toFixed(1)},${map.clampSvgY(map.toSvgY(mosIdMa(vg, vd))).toFixed(1)} `;
        }
        ctx.shape(layer, "path", { d, fill: "none", stroke: "var(--line-strong)", "stroke-width": 1.6 });
      }

      // Pinch-off locus Vds = Vov
      let pD = "";
      for (let i = 0; i <= 40; i++) {
        const vov = (i / 40) * 3.5;
        const id = 0.5 * k * vov * vov * (1 + lambda * vov) * 1000;
        pD += `${i === 0 ? "M" : "L"}${map.toSvgX(vov).toFixed(1)},${map.clampSvgY(map.toSvgY(id)).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: pD, fill: "none", stroke: "#dc2626", "stroke-width": 2.4, "stroke-dasharray": "6 5" });

      // Active Vgs curve
      let aD = "";
      for (let i = 0; i <= 60; i++) {
        const vd = (i / 60) * 5.0;
        aD += `${i === 0 ? "M" : "L"}${map.toSvgX(vd).toFixed(1)},${map.clampSvgY(map.toSvgY(mosIdMa(state.vgs, vd))).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: aD, fill: "none", stroke: "var(--accent)", "stroke-width": 3.4 });

      const idNow = mosIdMa(state.vgs, state.vds);
      const vov = state.vgs - vth;
      const region = vov <= 0 ? "Cutoff" : state.vds < vov ? "Triode (Linear Switch)" : "Saturation (Amp ✓)";

      moveHandle(opHandle, map.toSvgX(state.vds), map.clampSvgY(map.toSvgY(idNow)));

      ctx.status(`MOSFET ${region} · V_GS=${state.vgs.toFixed(2)}V · V_DS=${state.vds.toFixed(2)}V · I_D=${idNow.toFixed(2)} mA`, vov > 0 && state.vds >= vov ? "good" : "warn");
      addReadout(ctx, [
        ["Region", region, vov > 0 && state.vds >= vov ? "var(--success)" : "var(--sky)"],
        ["V_GS / V_ov", `${state.vgs.toFixed(2)} V / ${Math.max(0, vov).toFixed(2)} V`],
        ["V_DS", `${state.vds.toFixed(2)} V`],
        ["Drain I_D", `${idNow.toFixed(2)} mA`],
      ]);
    }

    render();
  }

  // 4.8 Transistor Logic Gates (Preserved ID)
  function mountTransistorGates(ctx) {
    const svg = ctx.svg("Transistor logic gate schematic", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { gate: "NAND", a: 1, b: 0 };
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });
    const schemLayer = ctx.shape(svg, "g", {});
    const tableLayer = ctx.shape(svg, "g", {});

    const gateChips = ctx.chipGroup(["NOT", "NAND", "NOR"], state.gate, (v) => {
      state.gate = v;
      render();
    });
    const btnA = ctx.btn("Input A = 1", () => {
      state.a = state.a ? 0 : 1;
      ctx.sfx.pop();
      render();
    });
    const btnB = ctx.btn("Input B = 0", () => {
      state.b = state.b ? 0 : 1;
      ctx.sfx.pop();
      render();
    });
    ctrlRow(ctx, [gateChips]);
    ctrlRow(ctx, [btnA, btnB]);

    function evalGate(g, a, b) {
      if (g === "NOT") return a ? 0 : 1;
      if (g === "NAND") return a && b ? 0 : 1;
      return a || b ? 0 : 1;
    }

    function drawSwitchPad(x, y, label, val, onToggle) {
      const g = ctx.shape(schemLayer, "g", {});
      ctx.shape(g, "rect", {
        x: x - 44,
        y: y - 22,
        width: 88,
        height: 44,
        rx: 12,
        fill: val ? "#dcfce7" : "var(--cir-svg-panel)",
        stroke: val ? "#16a34a" : "var(--line-strong)",
        "stroke-width": 2.5,
      });
      ctx.shape(g, "text", {
        x,
        y: y + 5,
        "text-anchor": "middle",
        "font-size": 14,
        "font-weight": 900,
        fill: val ? "#14532d" : "var(--cir-svg-ink)",
        text: `${label} = ${val}`,
      });
      makeClickable(g, `Toggle Input ${label}`, onToggle);
    }

    function drawNPN(cx, cy, name, active) {
      ctx.shape(schemLayer, "circle", {
        cx,
        cy,
        r: 22,
        fill: active ? "rgba(56, 189, 248, 0.25)" : "var(--cir-svg-panel)",
        stroke: active ? "#0ea5e9" : "var(--cir-svg-ink)",
        "stroke-width": 2.5,
      });
      ctx.shape(schemLayer, "line", { x1: cx - 8, y1: cy - 11, x2: cx - 8, y2: cy + 11, stroke: "var(--cir-svg-ink)", "stroke-width": 3 });
      ctx.shape(schemLayer, "line", { x1: cx - 8, y1: cy - 5, x2: cx + 10, y2: cy - 16, stroke: active ? "#0ea5e9" : "var(--cir-svg-ink)", "stroke-width": 2.5 });
      ctx.shape(schemLayer, "line", { x1: cx - 8, y1: cy + 5, x2: cx + 10, y2: cy + 16, stroke: active ? "#0ea5e9" : "var(--cir-svg-ink)", "stroke-width": 2.5 });
      ctx.shape(schemLayer, "text", { x: cx + 28, y: cy + 4, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: name + (active ? " ON" : " OFF") });
    }

    function render() {
      schemLayer.replaceChildren();
      tableLayer.replaceChildren();
      const yOut = evalGate(state.gate, state.a, state.b);
      btnA.textContent = `Input A = ${state.a}`;
      btnB.textContent = `Input B = ${state.b}`;
      btnB.disabled = state.gate === "NOT";

      ctx.shape(schemLayer, "text", { x: 245, y: 54, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--cir-svg-coral)", text: "+5 V (Vcc)" });
      ctx.shape(schemLayer, "line", { x1: 245, y1: 62, x2: 245, y2: 140, stroke: yOut ? "#15803d" : "#b91c1c", "stroke-width": 5 });
      ctx.shape(schemLayer, "rect", { x: 233, y: 76, width: 24, height: 38, rx: 6, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 2 });
      ctx.shape(schemLayer, "text", { x: 215, y: 100, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Rc 1k" });

      ctx.shape(schemLayer, "line", { x1: 245, y1: 132, x2: 355, y2: 132, stroke: yOut ? "#15803d" : "var(--cir-svg-muted)", "stroke-width": 5 });
      ctx.shape(schemLayer, "circle", { cx: 365, cy: 132, r: 18, fill: yOut ? "#15803d" : "#334155", stroke: "var(--cir-svg-ink)", "stroke-width": 2.5 });
      ctx.shape(schemLayer, "text", { x: 365, y: 137, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#ffffff", text: `Y=${yOut}` });

      ctx.shape(schemLayer, "line", { x1: 225, y1: 332, x2: 265, y2: 332, stroke: "var(--cir-svg-ink)", "stroke-width": 4 });
      ctx.shape(schemLayer, "text", { x: 245, y: 352, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "GND (0 V)" });

      drawSwitchPad(85, 200, "A", state.a, () => {
        state.a = state.a ? 0 : 1;
        ctx.sfx.pop();
        render();
      });
      if (state.gate !== "NOT") {
        drawSwitchPad(85, 280, "B", state.b, () => {
          state.b = state.b ? 0 : 1;
          ctx.sfx.pop();
          render();
        });
      }

      if (state.gate === "NOT") {
        ctx.shape(schemLayer, "line", { x1: 245, y1: 140, x2: 245, y2: 332, stroke: state.a ? "#0ea5e9" : "var(--line-strong)", "stroke-width": 5 });
        ctx.shape(schemLayer, "line", { x1: 129, y1: 200, x2: 223, y2: 200, stroke: state.a ? "#16a34a" : "var(--line-strong)", "stroke-width": 4 });
        drawNPN(245, 200, "Q1", Boolean(state.a));
      } else if (state.gate === "NAND") {
        const pathOn = state.a && state.b;
        ctx.shape(schemLayer, "line", { x1: 245, y1: 140, x2: 245, y2: 332, stroke: pathOn ? "#0ea5e9" : "var(--line-strong)", "stroke-width": 5 });
        ctx.shape(schemLayer, "line", { x1: 129, y1: 200, x2: 223, y2: 200, stroke: state.a ? "#16a34a" : "var(--line-strong)", "stroke-width": 4 });
        ctx.shape(schemLayer, "line", { x1: 129, y1: 280, x2: 223, y2: 280, stroke: state.b ? "#16a34a" : "var(--line-strong)", "stroke-width": 4 });
        drawNPN(245, 200, "Q1", Boolean(state.a));
        drawNPN(245, 280, "Q2", Boolean(state.b));
      } else {
        ctx.shape(schemLayer, "path", { d: "M 215 140 L 305 140 L 305 316 L 215 316 Z", fill: "none", stroke: "var(--line-strong)", "stroke-width": 4 });
        ctx.shape(schemLayer, "line", { x1: 245, y1: 316, x2: 245, y2: 332, stroke: "var(--cir-svg-ink)", "stroke-width": 5 });
        ctx.shape(schemLayer, "line", { x1: 129, y1: 200, x2: 193, y2: 200, stroke: state.a ? "#16a34a" : "var(--line-strong)", "stroke-width": 4 });
        ctx.shape(schemLayer, "line", { x1: 129, y1: 280, x2: 283, y2: 280, stroke: state.b ? "#16a34a" : "var(--line-strong)", "stroke-width": 4 });
        drawNPN(215, 200, "Q1", Boolean(state.a));
        drawNPN(305, 280, "Q2", Boolean(state.b));
      }

      ctx.shape(tableLayer, "rect", { x: 425, y: 60, width: 175, height: 245, rx: 14, fill: "var(--cir-svg-panel)", stroke: "var(--cir-svg-panel-stroke)", "stroke-width": 2 });
      ctx.shape(tableLayer, "text", { x: 512, y: 88, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--cir-svg-ink)", text: state.gate + " Truth Table" });
      const rows = state.gate === "NOT" ? [[0], [1]] : [[0, 0], [0, 1], [1, 0], [1, 1]];
      rows.forEach((r, idx) => {
        const ry = 122 + idx * 42;
        const activeRow = state.gate === "NOT" ? r[0] === state.a : r[0] === state.a && r[1] === state.b;
        if (activeRow) {
          ctx.shape(tableLayer, "rect", { x: 435, y: ry - 20, width: 155, height: 32, rx: 8, fill: "var(--soft)", stroke: "var(--accent)", "stroke-width": 2 });
        }
        const out = state.gate === "NOT" ? evalGate("NOT", r[0], 0) : evalGate(state.gate, r[0], r[1]);
        const txt = state.gate === "NOT" ? `A=${r[0]}   →   Y=${out}` : `A=${r[0]}  B=${r[1]}  →  Y=${out}`;
        ctx.shape(tableLayer, "text", { x: 512, y: ry, "text-anchor": "middle", "font-size": 13, "font-weight": activeRow ? 900 : 700, fill: "var(--cir-svg-ink)", text: txt });
      });

      ctx.status(`${state.gate} Gate Output: Y = ${yOut} (${yOut ? "+5 V HIGH" : "0 V Pulled Down"})`, yOut ? "good" : "warn");
      addReadout(ctx, [
        ["Gate Type", state.gate],
        ["Inputs", state.gate === "NOT" ? `A = ${state.a}` : `A=${state.a}, B=${state.b}`],
        ["Output Y", yOut ? "1 (+5.0 V)" : "0 (0.1 V)", yOut ? "var(--success)" : "var(--sky)"],
        ["Pull-Down", yOut ? "Blocked" : "Conducting to GND"],
      ]);
    }

    render();
  }

  // 4.9 Differential Pair & Current Mirror
  function mountDiffPairMirror(ctx) {
    const svg = ctx.svg("Differential pair tanh current steering", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { dVinMv: 25, issMa: 2.0 };
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    const dvHandle = ctx.handle(handleLayer, 320, 200, {
      color: "#0ea5e9",
      r: 12,
      hitR: 25,
      label: "ΔV",
      pulse: true,
      attrs: { "aria-label": "Drag differential input voltage" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          state.dVinMv = Math.round(clamp(map.toDataX(px), -150, 150));
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Full Left (−120 mV)", () => {
        state.dVinMv = -120;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Balanced (0 mV)", () => {
        state.dVinMv = 0;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Full Right (+120 mV)", () => {
        state.dVinMv = 120;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [-160, 160], y: [-0.22, 2.25] },
        { xLabel: "ΔV_in (mV)", yLabel: "I_C1, I_C2 (mA)" },
      );

      const vtMv = 25.85;
      let d1 = "", d2 = "";
      for (let i = 0; i <= 100; i++) {
        const dv = lerp(-150, 150, i / 100);
        const s = Math.tanh(dv / (2 * vtMv));
        const ic1 = 0.5 * state.issMa * (1 + s);
        const ic2 = 0.5 * state.issMa * (1 - s);
        const sx = map.toSvgX(dv);
        d1 += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${map.toSvgY(ic1).toFixed(1)} `;
        d2 += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${map.toSvgY(ic2).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: d1, fill: "none", stroke: "var(--accent)", "stroke-width": 3.4 });
      ctx.shape(layer, "path", { d: d2, fill: "none", stroke: "#0ea5e9", "stroke-width": 3.4 });

      const sNow = Math.tanh(state.dVinMv / (2 * vtMv));
      const i1 = 0.5 * state.issMa * (1 + sNow);
      const i2 = 0.5 * state.issMa * (1 - sNow);
      moveHandle(dvHandle, map.toSvgX(state.dVinMv), map.toSvgY(i1));
      ctx.shape(layer, "circle", { cx: map.toSvgX(state.dVinMv), cy: map.toSvgY(i2), r: 6, fill: "#0ea5e9", stroke: "#ffffff", "stroke-width": 2 });

      C.callout(ctx, layer, 160, 60, `Tail I_SS = ${state.issMa.toFixed(1)} mA = I₁ + I₂`, { fontSize: 12, bg: "var(--cir-svg-panel)" });

      ctx.status(`ΔV_in = ${state.dVinMv} mV · I₁ = ${i1.toFixed(2)} mA · I₂ = ${i2.toFixed(2)} mA`, Math.abs(state.dVinMv) < 5 ? "good" : "warn");
      addReadout(ctx, [
        ["Diff Input ΔV_in", `${state.dVinMv} mV`],
        ["Left Branch I₁", `${i1.toFixed(3)} mA`, "var(--success)"],
        ["Right Branch I₂", `${i2.toFixed(3)} mA`, "var(--sky)"],
        ["Mirror Tail I_SS", `${(i1 + i2).toFixed(2)} mA`],
      ]);
    }

    render();
  }

  // 4.10 Miller Compensation & Stability Poles
  function mountMillerCompensation(ctx) {
    const svg = ctx.svg("Miller pole splitting and phase margin", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { ccPf: 4.0 }; // Cc in 0..30 pF
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    const ccHandle = ctx.handle(handleLayer, 320, 120, {
      color: "#7c3aed",
      r: 12,
      hitR: 25,
      label: "Cc",
      pulse: true,
      attrs: { "aria-label": "Drag Miller compensation capacitor" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          const lf = clamp(map.toDataX(px), 2.5, 6.5);
          // fp1 ~ 1e6 / (1 + 2.5*cc)
          const targetFp1 = Math.pow(10, lf);
          state.ccPf = clamp((1e6 / Math.max(1e3, targetFp1) - 1) / 2.5, 0, 30);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Uncompensated (0 pF)", () => {
        state.ccPf = 0;
        ctx.sfx.boing();
        render();
      }),
      ctx.btn("Split Poles (15 pF)", () => {
        state.ccPf = 15;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Heavy Cc (30 pF)", () => {
        state.ccPf = 30;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [2, 8.5], y: [-20, 85] },
        { xLabel: "log₁₀(f Hz)", yLabel: "Gain (dB)" },
      );

      // Uncompensated poles near 1 MHz and 4 MHz; Miller splits fp1 down and pushes fp2 up!
      const fp1 = 1e6 / (1 + 2.5 * state.ccPf);
      const fp2 = 4e6 * (1 + 0.12 * state.ccPf);
      const dcGain = 10000; // 80 dB

      let pathD = "";
      let ugf = 1e7;
      for (let i = 0; i <= 120; i++) {
        const lf = lerp(2, 8.5, i / 120);
        const f = Math.pow(10, lf);
        const mag = dcGain / (Math.hypot(1, f / fp1) * Math.hypot(1, f / fp2));
        const db = 20 * Math.log10(Math.max(1e-3, mag));
        if (db >= 0) ugf = f;
        pathD += `${i === 0 ? "M" : "L"}${map.toSvgX(lf).toFixed(1)},${map.clampSvgY(map.toSvgY(db)).toFixed(1)} `;
      }
      ctx.shape(layer, "line", { x1: map.rect.x, y1: map.toSvgY(0), x2: map.rect.x + map.rect.w, y2: map.toSvgY(0), stroke: "#ef4444", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "path", { d: pathD, fill: "none", stroke: "var(--accent)", "stroke-width": 3.2 });

      const pmDeg = 180 - (Math.atan(ugf / fp1) + Math.atan(ugf / fp2)) * (180 / Math.PI);
      const hx = map.clampSvgX(map.toSvgX(Math.log10(fp1)));
      const hy = map.clampSvgY(map.toSvgY(77));
      moveHandle(ccHandle, hx, hy);

      ctx.shape(layer, "circle", { cx: map.clampSvgX(map.toSvgX(Math.log10(fp2))), cy: map.clampSvgY(map.toSvgY(20 * Math.log10(dcGain / Math.hypot(1, fp2 / fp1)))), r: 6, fill: "#ef4444" });
      C.callout(ctx, layer, 594, 52, `Phase Margin: ${pmDeg.toFixed(1)}°`, {
        anchor: "end",
        fontSize: 12.5,
        color: pmDeg >= 60 ? "var(--cir-svg-green)" : "var(--cir-svg-coral)",
        bg: "var(--cir-svg-panel)",
      });

      ctx.status(
        pmDeg >= 60 ? `🎯 Stable! Miller C_c = ${state.ccPf.toFixed(1)} pF gives ${pmDeg.toFixed(1)}° phase margin!` : `⚠️ Oscillates! PM = ${pmDeg.toFixed(1)}° < 60° — increase Miller C_c!`,
        pmDeg >= 60 ? "good" : "danger",
      );
      addReadout(ctx, [
        ["Miller Cap C_c", `${state.ccPf.toFixed(1)} pF`],
        ["Dominant Pole f_p1", `${fp1 >= 1e3 ? (fp1 / 1e3).toFixed(1) + " kHz" : fp1.toFixed(0) + " Hz"}`],
        ["2nd Pole f_p2", `${(fp2 / 1e6).toFixed(2)} MHz`],
        ["Phase Margin", `${pmDeg.toFixed(1)}°`, pmDeg >= 60 ? "var(--success)" : "var(--coral)"],
      ]);
    }

    render();
  }

  const U4_CHAPTERS = [
    {
      id: "mna-spice",
      tier: "ug",
      icon: "🔬",
      title: "MNA SPICE & Diode NR",
      prompt: "Click circuit branches on the 4-node breadboard to run Newton-Raphson MNA!",
      speech: {
        en: "Toggle resistors or the Shockley diode to solve Modified Nodal Analysis with Newton-Raphson iterations.",
        fr: "Active ou coupe les branches pour résoudre l'analyse nodale modifiée avec la méthode de Newton-Raphson.",
        zh: "点击切换四节点电路中的电阻与肖克利二极管，实时求解改进节点分析矩阵与牛顿迭代收敛。",
        yue: "撳四節點電路入面嘅電阻同蕭克利二極管，即時求解改良節點分析矩陣同牛頓迭代收斂。",
      },
      biggerIdea: {
        summary: "SPICE simulators stamp linear conductances into G·v = i and linearize nonlinear Shockley diodes Id = Is(exp(Vd/nVt) − 1) at each Newton-Raphson step until ||Δv|| < 1e−5.",
        formula: "[G + J_D(v^k)] · v^(k+1) = i + I_eq(v^k)",
        note: "Powered live by StemEngines.circuits.solveDC with conductance regularization and thermal voltage clamping.",
      },
      mount: (ctx) => mountMNASpice(wrapCtx(ctx)),
    },
    {
      id: "thevenin-norton",
      tier: "ug",
      icon: "🔄",
      title: "Thévenin & Norton Eq.",
      prompt: "Drag load RL to maximize power transfer while matching Thévenin & Norton sources!",
      speech: {
        en: "Switch between Thévenin voltage and Norton current forms, and drag the load resistor to hit maximum power transfer.",
        fr: "Passe de Thévenin à Norton et règle la résistance de charge pour atteindre la puissance maximale.",
        zh: "切换戴维南与诺顿等效电路，拖动负载电阻直到等于内阻以获得最大输出功率。",
        yue: "切換戴維南同諾頓等效電路，拖動負載電阻去到等於內阻嚟攞到最大輸出功率。",
      },
      biggerIdea: {
        summary: "Any linear two-terminal network looks identical from the outside as either a voltage source V_th in series with R_th, or a current source I_N = V_th/R_th in parallel with R_N = R_th.",
        formula: "V_th = I_N · R_th   ·   P_max = V_th² / (4 R_th) at R_L = R_th",
        note: "Matching R_L = R_th transfers 50% of total power to the load—the exact maximum possible!",
      },
      mount: (ctx) => mountTheveninNorton(wrapCtx(ctx)),
    },
    {
      id: "ac-phasors-impedance",
      tier: "ug",
      icon: "🧭",
      title: "AC Phasors & Impedance Z",
      prompt: "Drag the complex Z vector to watch voltage and current sine waves lead or lag!",
      speech: {
        en: "Drag the impedance vector above or below the real axis to make AC current lag behind or lead ahead of voltage.",
        fr: "Déplace le vecteur d'impédance au-dessus ou en dessous de l'axe réel pour observer l'avance ou le retard du courant.",
        zh: "在复平面拖动阻抗矢量，观察感性滞后与容性超前在交流正弦波上的相位变化。",
        yue: "喺複數平面拖動阻抗向量，睇下電感滯後同電容超前喺交流正弦波上面嘅相位差。",
      },
      biggerIdea: {
        summary: "Complex impedance Z = R + jX packs resistance and reactance into one spinning-arrow rule: positive +jX (inductive) makes voltage lead current ('ELI'), while negative −jX (capacitive) makes current lead ('ICE').",
        formula: "Z = R + j(ωL − 1/(ωC))   ·   PF = cos(θ) = R / |Z|",
        note: "When X = 0, power factor hits 1.00 and zero reactive power sloshes back and forth.",
      },
      mount: (ctx) => mountACPhasorsImpedance(wrapCtx(ctx)),
    },
    {
      id: "bode-mag-phase",
      tier: "ug",
      icon: "📊",
      title: "Bode Mag & Phase Plots",
      prompt: "Drag frequency along the Bode magnitude & phase curves and switch filter order!",
      speech: {
        en: "Slide along the log-frequency Bode plot to inspect minus-twenty decibel slopes and ninety-degree phase shifts.",
        fr: "Parcours le diagramme de Bode logarithmique pour observer la pente en décibels et le déphasage.",
        zh: "沿着对数频率波特图滑动探针，观察一阶与二阶极点带来的滚降斜率和相位滞后。",
        yue: "沿住對數頻率波特圖滑動探針，睇下一階同二階極點帶嚟嘅衰減斜率同相位滯後。",
      },
      biggerIdea: {
        summary: "Hendrik Bode turned multiplication across cascaded stages into simple addition by plotting 20 log₁₀|H| against log₁₀(f). Each pole adds −20 dB/decade and −90° of phase lag!",
        formula: "20 log₁₀|H(jω)|   ·   1-Pole: −20 dB/dec, −90°   ·   2-Pole: −40 dB/dec, −180°",
        note: "Right at the cutoff frequency f_c, magnitude drops by −3.01 dB (half power).",
      },
      mount: (ctx) => mountBodeMagPhase(wrapCtx(ctx)),
    },
    {
      id: "sallen-key-butterworth",
      tier: "ug",
      icon: "🎛️",
      title: "Sallen-Key Butterworth",
      prompt: "Drag Q damping to shift between Bessel, flat Butterworth, and peaking Chebyshev!",
      speech: {
        en: "Adjust filter quality factor Q to balance flat passband response against sharp resonant peaking.",
        fr: "Ajuste le facteur de qualité Q pour passer d'un filtre de Butterworth plat à un pic résonant.",
        zh: "调节二阶有源滤波器的品质因数 Q，对比平缓的巴特沃斯响应与谐振尖峰。",
        yue: "調節二階有源濾波器嘅品質因數 Q，對比平坦嘅巴特沃斯響應同諧振尖峰。",
      },
      biggerIdea: {
        summary: "A Sallen-Key op-amp biquad synthesizes complex conjugate poles using only resistors and capacitors—no bulky inductors! Setting Q = 1/√2 ≈ 0.707 gives the maximally flat Butterworth curve.",
        formula: "H(s) = ω₀² / (s² + (ω₀/Q)s + ω₀²)   ·   Butterworth: Q = 1/√2",
        note: "For Q > 0.707, a resonant bump pops up right before the −40 dB/dec roll-off.",
      },
      mount: (ctx) => mountSallenKeyButterworth(wrapCtx(ctx)),
    },
    {
      id: "bjt-common-emitter",
      tier: "ug",
      icon: "🔺",
      title: "BJT Common-Emitter Bias",
      prompt: "Drag V_BB along the Q-point load line and watch small-signal g_m amplify!",
      speech: {
        en: "Slide the operating Q-point along the DC load line to maximize clean swing without hitting cutoff or saturation.",
        fr: "Déplace le point de repos Q le long de la droite de charge pour amplifier sans écrêter.",
        zh: "沿着直流负载线移动静态工作点 Q，计算跨导 gm 并避免进入截止区或饱和削波区。",
        yue: "沿住直流負載線移動靜態工作點 Q，計出跨導 gm 同時避開截止區同飽和削波區。",
      },
      biggerIdea: {
        summary: "Setting the DC bias point (Q-point) right near the middle of the load line gives maximum symmetrical headroom. Transconductance g_m = I_C / V_T sets the voltage gain A_v ≈ −g_m R_C!",
        formula: "g_m = I_C / V_T   ·   A_v ≈ −g_m R_C",
        note: "At I_C = 5 mA, g_m ≈ 193 mS, yielding huge gain of nearly −193 V/V across 1 kΩ!",
      },
      mount: (ctx) => mountBJTCommonEmitter(wrapCtx(ctx)),
    },
    {
      id: "mosfet-sat-triode",
      tier: "ug",
      icon: "💠",
      title: "MOSFET Sat vs. Triode",
      prompt: "Drag (V_DS, V_GS) across the pinch-off parabola V_DS = V_GS − V_th!",
      speech: {
        en: "Move the transistor across the dashed pinch-off parabola to switch between a variable resistor in triode and a current source in saturation.",
        fr: "Franchis la parabole de pincement en pointillés pour passer du régime ohmique à la saturation du MOSFET.",
        zh: "拖动工作点跨越夹断抛物线，体验 MOSFET 从可变电阻的线性区进入恒流饱和区的转变。",
        yue: "拖動工作點跨越夾斷拋物線，體驗 MOSFET 由線性電阻區進入恆流飽和區嘅轉變。",
      },
      biggerIdea: {
        summary: "When V_DS < V_GS − V_th, the MOSFET channel reaches all the way to the drain (Triode). Once V_DS ≥ V_GS − V_th, the drain pinches off and current flattens into a voltage-controlled current source!",
        formula: "Triode: I_D = k[(V_ov)V_DS − ½V_DS²]   |   Sat: I_D = ½k V_ov²(1 + λV_DS)",
        note: "Digital logic uses Triode/Cutoff as switches; analog amplifiers live in Saturation.",
      },
      mount: (ctx) => mountMOSFETSatTriode(wrapCtx(ctx)),
    },
    {
      id: "transistor-gates",
      tier: "ug",
      icon: "🖥️",
      title: "Transistor Logic Gates",
      prompt: "Toggle inputs A and B to steer current through the NPN/MOSFET gate!",
      speech: {
        en: "Transistors act as tiny voltage-controlled switches that build NOT, NAND, and NOR logic gates.",
        fr: "Les transistors sont de minuscules interrupteurs qui forment les portes logiques NON, NON-ET et NON-OU.",
        zh: "晶体管就像受电压控制的微型开关，可以搭出非门、与非门和或非门逻辑电路。",
        yue: "晶體管就好似受電壓控制嘅微型開關，可以砌出非門、與非門同或非門邏輯電路。",
      },
      biggerIdea: {
        summary: "Pull-up resistors hold Y HIGH (+5 V) until active transistor switches pull Y down to GND (0 V). Series transistors form NAND; parallel transistors form NOR.",
        formula: "NOT: Y = ¬A  |  NAND: Y = ¬(A·B)  |  NOR: Y = ¬(A+B)",
        note: "Every modern CPU combines billions of CMOS transistor gates.",
      },
      mount: (ctx) => mountTransistorGates(wrapCtx(ctx)),
    },
    {
      id: "diff-pair-mirror",
      tier: "ug",
      icon: "♊",
      title: "Diff Pair & Current Mirror",
      prompt: "Drag ΔV_in to steer tail current I_SS smoothly between left and right branches!",
      speech: {
        en: "Nudge the differential input voltage to smoothly steer tail mirror current from one transistor branch to the other.",
        fr: "Fais varier la tension différentielle pour orienter le courant de queue d'une branche à l'autre.",
        zh: "拖动差分输入电压，将电流镜提供的尾电流按双曲正切规律平滑分配到左右两条支路。",
        yue: "拖動差分輸入電壓，將電流鏡提供嘅尾電流按雙曲正切曲線平滑分配到左右兩邊。",
      },
      biggerIdea: {
        summary: "A differential pair shares a constant tail current I_SS fed by a current mirror. Common-mode noise cancels out because I₁ + I₂ = I_SS stays locked!",
        formula: "I₁ − I₂ = I_SS · tanh(ΔV_in / (2 V_T))",
        note: "Just ±100 mV of differential input steers over 96% of the entire tail current!",
      },
      mount: (ctx) => mountDiffPairMirror(wrapCtx(ctx)),
    },
    {
      id: "miller-compensation",
      tier: "ug",
      icon: "🎯",
      title: "Miller Compensation Poles",
      prompt: "Grow Miller capacitor C_c to split poles apart and rescue 60° phase margin!",
      speech: {
        en: "Add Miller capacitance between stages to split the poles apart and stabilize the amplifier with sixty degrees of phase margin.",
        fr: "Ajoute une capacité de Miller pour séparer les pôles et stabiliser l'amplificateur avec soixante degrés de marge de phase.",
        zh: "增大密勒补偿电容实现主次极点分离，把相位裕度提升到六十度以上消除自激振荡。",
        yue: "加大密勒補償電容令主次極點分離，將相位裕度拉高到六十度以上防止自激震盪。",
      },
      biggerIdea: {
        summary: "Uncompensated two-stage op-amps have two close poles, causing −180° phase shift before gain drops to 0 dB (oscillation!). Miller capacitor C_c pulls f_p1 way down while pushing f_p2 way up (pole splitting).",
        formula: "f_p1 ≈ 1 / (2π g_m R₁ R₂ C_c)   ·   PM ≥ 60° for clean step response",
        note: "Watch the red dot (f_p2) march rightward past the 0 dB unity-gain crossing!",
      },
      mount: (ctx) => mountMillerCompensation(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("circuits", "u4-mna-analog-devices", U4_CHAPTERS);
})();
