/* Unit 3 · Kirchhoff, RLC, Diodes & Op-Amps (HS, 9 chapters) */
(() => {
  const S = window.StemStudio;
  const H = window.CircuitsShared;
  const {
    C,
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
    rafLoop,
    solveLinear,
    drawBattery,
  } = H;

  // 3.1 Kirchhoff KCL & KVL Puzzles
  function mountKirchhoffLoops(ctx) {
    const svg = ctx.svg("Kirchhoff KCL and KVL two-mesh explorer", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { v1: 12, v2: 6, r1: 4, r2: 6, r3: 3 };
    const vx0 = 70, vx1 = 270, vy = 342;
    panelBox(ctx, svg, 22, 22, 596, 356, { rx: 22 });

    // 2-mesh schematic: Left source V1=12V, R1 top-left, R3 middle vertical, R2 top-right, V2 right
    ctx.shape(svg, "path", {
      d: "M 95 160 L 95 82 L 545 82 L 545 160 M 545 220 L 545 278 L 95 278 L 95 220",
      fill: "none",
      stroke: "#d97706",
      "stroke-width": 6,
      "stroke-linejoin": "round",
    });
    ctx.shape(svg, "line", { x1: 320, y1: 82, x2: 320, y2: 278, stroke: "#d97706", "stroke-width": 6 });
    ctx.shape(svg, "circle", { cx: 320, cy: 82, r: 8, fill: "#0284c7", stroke: "#ffffff", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 62, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--cir-svg-blue)", text: "Node A (KCL: I1 = I2 + I3)" });

    drawBattery(ctx, svg, 95, 190, "");
    const v1Txt = ctx.shape(svg, "text", { x: 125, y: 194, "font-size": 12.5, "font-weight": 900, fill: "var(--cir-svg-ink)", text: "V1=12V" });
    drawBattery(ctx, svg, 545, 190, "");
    const v2Txt = ctx.shape(svg, "text", { x: 515, y: 194, "text-anchor": "end", "font-size": 12.5, "font-weight": 900, fill: "var(--cir-svg-ink)", text: "V2=6V" });

    function makeRes(cx, cy, key, opts) {
      const g = ctx.shape(svg, "g", {});
      ctx.shape(g, "rect", { x: cx - 38, y: cy - 18, width: 76, height: 36, rx: 10, fill: "var(--cir-svg-res-bg)", stroke: "var(--cir-svg-res-stroke)", "stroke-width": 2.2 });
      const t = ctx.shape(g, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--cir-svg-res-ink)", text: "" });
      makeClickable(g, `Cycle ${key}`, () => {
        state[key] = opts[(opts.indexOf(state[key]) + 1) % opts.length];
        ctx.sfx.pop();
        render();
      });
      return t;
    }
    const r1T = makeRes(208, 82, "r1", [2, 4, 6, 8]);
    const r2T = makeRes(432, 82, "r2", [2, 4, 6, 8]);
    const r3T = makeRes(320, 180, "r3", [2, 3, 6, 12]);

    const curLbl1 = ctx.shape(svg, "text", { x: 208, y: 120, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-green)", text: "" });
    const curLbl2 = ctx.shape(svg, "text", { x: 432, y: 120, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-violet)", text: "" });
    const curLbl3 = ctx.shape(svg, "text", { x: 372, y: 184, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-blue)", text: "" });
    const kvlBanner = ctx.shape(svg, "text", { x: 455, y: 344, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "var(--cir-svg-green)", text: "KCL & KVL = 0 ✓" });

    ctx.shape(svg, "text", { x: vx0, y: 318, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag V1 Source (3–18 V)" });
    ctx.shape(svg, "line", { x1: vx0, y1: vy, x2: vx1, y2: vy, stroke: "var(--line-strong)", "stroke-width": 7, "stroke-linecap": "round" });
    const v1Handle = ctx.handle(svg, lerp(vx0, vx1, (state.v1 - 3) / 15), vy, {
      color: "#dc2626",
      r: 12,
      hitR: 25,
      label: "V₁",
      pulse: true,
      attrs: { "aria-label": "Drag V1 voltage" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - vx0) / (vx1 - vx0), 0, 1);
          state.v1 = Math.round(3 + t * 15);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Cycle R3", () => {
        const opts = [2, 3, 6, 12];
        state.r3 = opts[(opts.indexOf(state.r3) + 1) % opts.length];
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Equal V1 = V2", () => {
        state.v1 = state.v2;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("Reset", () => {
        state.v1 = 12;
        state.v2 = 6;
        state.r1 = 4;
        state.r2 = 6;
        state.r3 = 3;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      moveHandle(v1Handle, lerp(vx0, vx1, (state.v1 - 3) / 15), vy);
      v1Txt.textContent = `V1=${state.v1}V`;
      v2Txt.textContent = `V2=${state.v2}V`;
      r1T.textContent = `R1=${state.r1}Ω`;
      r2T.textContent = `R2=${state.r2}Ω`;
      r3T.textContent = `R3=${state.r3}Ω`;

      // Solve Node A voltage: (Va - V1)/R1 + Va/R3 + (Va - V2)/R2 = 0
      const g1 = 1 / state.r1, g2 = 1 / state.r2, g3 = 1 / state.r3;
      const va = safeDiv(state.v1 * g1 + state.v2 * g2, g1 + g2 + g3, 0);
      const i1 = (state.v1 - va) * g1; // entering A from left
      const i2 = (va - state.v2) * g2; // leaving A to right
      const i3 = va * g3;              // leaving A down R3
      const kclErr = i1 - i2 - i3;
      const kvlLeft = state.v1 - i1 * state.r1 - i3 * state.r3;

      curLbl1.textContent = `I1 → ${i1.toFixed(2)} A`;
      curLbl2.textContent = `I2 → ${i2.toFixed(2)} A`;
      curLbl3.textContent = `I3 ↓ ${i3.toFixed(2)} A`;
      kvlBanner.textContent = `ΣI = ${kclErr.toFixed(3)} A · ΣV_L = ${kvlLeft.toFixed(3)} V`;

      ctx.status(`Va = ${va.toFixed(2)} V · KCL: ${i1.toFixed(2)} = ${i2.toFixed(2)} + ${i3.toFixed(2)} A`, "good");
      addReadout(ctx, [
        ["Node Voltage V_A", `${va.toFixed(2)} V`, "var(--sky)"],
        ["KCL @ A (I1=I2+I3)", `${i1.toFixed(2)} = ${(i2 + i3).toFixed(2)} A`],
        ["Center I3", `${i3.toFixed(2)} A`],
        ["KVL Loop 1 Sum", `${kvlLeft.toFixed(3)} V`, "var(--success)"],
      ]);
    }

    render();
  }

  // 3.2 Wheatstone Bridge (Preserved ID + R1·R4 speech!)
  function mountWheatstoneBridge(ctx) {
    const svg = ctx.svg("Wheatstone bridge circuit", "0 0 640 400");
    ctx.stage.append(svg);

    const rChoices = [100, 150, 200, 300, 400, 600];
    const state = { r1: 100, r2: 200, r3: 150, r4: 200 };
    const Vs = 10.0;
    const Rg = 50;

    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    ctx.shape(svg, "polygon", { points: "320,56 490,200 320,344 150,200", fill: "none", stroke: "#d97706", "stroke-width": 6, "stroke-linejoin": "round" });
    ctx.shape(svg, "line", { x1: 150, y1: 200, x2: 490, y2: 200, stroke: "#0284c7", "stroke-width": 4.5 });
    ctx.shape(svg, "text", { x: 320, y: 44, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--cir-svg-coral)", text: "+10.0 V Top" });
    ctx.shape(svg, "text", { x: 320, y: 366, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--cir-svg-muted)", text: "0.0 V (GND)" });

    const meterCircle = ctx.shape(svg, "circle", { cx: 320, cy: 200, r: 44, fill: "var(--cir-svg-panel)", stroke: "var(--cir-svg-ink)", "stroke-width": 3 });
    ctx.shape(svg, "path", { d: "M 290 198 A 30 30 0 0 1 350 198", fill: "none", stroke: "var(--line-strong)", "stroke-width": 4 });
    ctx.shape(svg, "line", { x1: 320, y1: 164, x2: 320, y2: 174, stroke: "#16a34a", "stroke-width": 3 });
    const needle = ctx.shape(svg, "line", { x1: 320, y1: 215, x2: 320, y2: 172, stroke: "#ef4444", "stroke-width": 3.5, "stroke-linecap": "round" });
    ctx.shape(svg, "circle", { cx: 320, cy: 215, r: 5, fill: "var(--cir-svg-ink)" });
    const meterTxt = ctx.shape(svg, "text", { x: 320, y: 234, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "0.00 mA" });

    function makeArm(cx, cy, key, label) {
      const g = ctx.shape(svg, "g", {});
      ctx.shape(g, "rect", { x: cx - 46, y: cy - 22, width: 92, height: 44, rx: 12, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 2.5 });
      const txt = ctx.shape(g, "text", { x: cx, y: cy + 5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#78350f", text: "" });
      makeClickable(g, `Step ${label} resistor`, () => {
        const idx = rChoices.indexOf(state[key]);
        state[key] = rChoices[(idx + 1) % rChoices.length];
        ctx.sfx.pop();
        update();
      });
      return txt;
    }
    const tR1 = makeArm(225, 122, "r1", "R1");
    const tR2 = makeArm(415, 122, "r2", "R2");
    const tR3 = makeArm(225, 278, "r3", "R3");
    const tR4 = makeArm(415, 278, "r4", "R4");

    ctrlRow(ctx, [
      ctx.btn("Step R4 (+)", () => {
        const idx = rChoices.indexOf(state.r4);
        state.r4 = rChoices[(idx + 1) % rChoices.length];
        ctx.sfx.pop();
        update();
      }),
      ctx.btn("Balance", () => {
        state.r4 = (state.r2 * state.r3) / state.r1;
        ctx.sfx.win();
        update();
      }, { primary: true }),
      ctx.btn("Unbalance", () => {
        state.r1 = 100;
        state.r2 = 200;
        state.r3 = 150;
        state.r4 = 200;
        ctx.sfx.pop();
        update();
      }),
    ]);

    let wasBalanced = false;
    function update() {
      tR1.textContent = `R1: ${state.r1}Ω`;
      tR2.textContent = `R2: ${state.r2}Ω`;
      tR3.textContent = `R3: ${state.r3}Ω`;
      tR4.textContent = `R4: ${Math.round(state.r4)}Ω`;

      const G1 = 1 / state.r1, G2 = 1 / state.r2, G3 = 1 / state.r3, G4 = 1 / state.r4, Gg = 1 / Rg;
      const sol = solveLinear(
        [
          [G1 + G3 + Gg, -Gg],
          [-Gg, G2 + G4 + Gg],
        ],
        [Vs * G1, Vs * G2],
      );
      const va = sol ? sol[0] : 0;
      const vb = sol ? sol[1] : 0;
      const igMa = ((va - vb) / Rg) * 1000;
      const balanced = Math.abs(igMa) < 0.05;

      const angle = clamp(igMa * 3.5, -48, 48);
      const rad = ((angle - 90) * Math.PI) / 180;
      needle.setAttribute("x2", (320 + Math.cos(rad) * 42).toFixed(1));
      needle.setAttribute("y2", (215 + Math.sin(rad) * 42).toFixed(1));
      needle.setAttribute("stroke", balanced ? "#16a34a" : "#ef4444");
      meterCircle.setAttribute("stroke", balanced ? "#16a34a" : "var(--cir-svg-ink)");
      meterTxt.textContent = igMa.toFixed(2) + " mA";

      if (balanced && !wasBalanced) ctx.sfx.win();
      wasBalanced = balanced;

      ctx.status(
        balanced
          ? "⚖️ Bridge Balanced! Va = Vb and Ig = 0.00 mA!"
          : `Bridge off-balance (Ig = ${igMa.toFixed(2)} mA) — match R1·R4 = R2·R3.`,
        balanced ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Va / Vb", `${va.toFixed(2)} V / ${vb.toFixed(2)} V`],
        ["Galvo Ig", igMa.toFixed(2) + " mA", balanced ? "var(--success)" : "var(--coral)"],
        ["R1·R4 vs R2·R3", `${Math.round(state.r1 * state.r4)} vs ${Math.round(state.r2 * state.r3)}`],
        ["State", balanced ? "BALANCED ✓" : "Off-Balance"],
      ]);
    }

    update();
  }

  // 3.3 RC Charging & Tau (Preserved ID)
  function mountRCTransient(ctx) {
    const svg = ctx.svg("RC transient charging curve", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { charging: true, rK: 4.7, cUf: 470, t: 0, vc: 0 };
    const V0 = 5.0;
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    ctx.shape(svg, "path", {
      d: "M 70 155 L 70 85 L 250 85 L 250 315 L 70 315 L 70 215",
      fill: "none",
      stroke: "#d97706",
      "stroke-width": 5,
    });
    drawBattery(ctx, svg, 70, 185, "5 V");

    const rGroup = ctx.shape(svg, "g", {});
    ctx.shape(rGroup, "rect", { x: 132, y: 70, width: 64, height: 30, rx: 8, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 2 });
    const rTxt = ctx.shape(rGroup, "text", { x: 164, y: 90, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a", text: "4.7k" });
    ctx.shape(rGroup, "rect", { x: 124, y: 58, width: 80, height: 52, fill: "transparent" });

    const cGroup = ctx.shape(svg, "g", {});
    ctx.shape(cGroup, "rect", { x: 215, y: 170, width: 70, height: 60, fill: "var(--cir-svg-panel-alt)" });
    const plateTop = ctx.shape(cGroup, "rect", { x: 216, y: 184, width: 68, height: 7, rx: 3, fill: "#0284c7" });
    const plateBot = ctx.shape(cGroup, "rect", { x: 216, y: 209, width: 68, height: 7, rx: 3, fill: "#0284c7" });
    const capGlow = ctx.shape(cGroup, "rect", { x: 220, y: 192, width: 60, height: 16, fill: "#38bdf8", opacity: 0 });
    const cTxt = ctx.shape(cGroup, "text", { x: 250, y: 244, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "470 µF" });
    ctx.shape(cGroup, "rect", { x: 200, y: 164, width: 100, height: 92, fill: "transparent" });

    const gx0 = 330, gx1 = 595, gy0 = 75, gy1 = 310;
    panelBox(ctx, svg, 305, 48, 300, 304, { rx: 16, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "var(--cir-svg-ink)", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: "var(--cir-svg-ink)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 462, y: 336, "text-anchor": "middle", "font-size": 12, "font-weight": 700, fill: "var(--cir-svg-muted)", text: "Time t (0 to 12 s)" });
    ctx.shape(svg, "text", { x: 324, y: 80, "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "var(--cir-svg-ink)", text: "5V" });
    ctx.shape(svg, "text", { x: 324, y: 312, "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "var(--cir-svg-ink)", text: "0V" });

    const tauLine = ctx.shape(svg, "line", { x1: gx0, y1: gy0, x2: gx0, y2: gy1, stroke: "#7c3aed", "stroke-width": 2, "stroke-dasharray": "5 5" });
    const tauLbl = ctx.shape(svg, "text", { x: gx0, y: 66, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cir-svg-violet)", text: "τ" });
    const curvePath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#0ea5e9", "stroke-width": 3.5, "stroke-linecap": "round" });
    const dot = ctx.shape(svg, "circle", { cx: gx0, cy: gy1, r: 7, fill: "#f59e0b", stroke: "#ffffff", "stroke-width": 2 });

    const btnMode = ctx.btn("Switch: Discharge", () => {
      state.charging = !state.charging;
      state.t = 0;
      ctx.sfx.pop();
      drawCurve();
    }, { primary: true });

    const rChips = ctx.chipGroup(
      [
        { value: 1, label: "1k" },
        { value: 4.7, label: "4.7k" },
        { value: 10, label: "10k" },
      ],
      state.rK,
      (v) => {
        state.rK = Number(v);
        state.t = 0;
        state.vc = state.charging ? 0 : V0;
        drawCurve();
      },
    );
    const cChips = ctx.chipGroup(
      [
        { value: 100, label: "100µF" },
        { value: 470, label: "470µF" },
        { value: 1000, label: "1000µF" },
      ],
      state.cUf,
      (v) => {
        state.cUf = Number(v);
        state.t = 0;
        state.vc = state.charging ? 0 : V0;
        drawCurve();
      },
    );
    ctrlRow(ctx, [btnMode, rChips]);
    ctrlRow(ctx, [cChips]);

    const rValues = [1, 4.7, 10];
    const cValues = [100, 470, 1000];
    makeClickable(rGroup, "Cycle R", () => {
      state.rK = rValues[(rValues.indexOf(state.rK) + 1) % rValues.length];
      rChips.setValue(state.rK);
      state.t = 0;
      state.vc = state.charging ? 0 : V0;
      ctx.sfx.pop();
      drawCurve();
    });
    makeClickable(cGroup, "Cycle C", () => {
      state.cUf = cValues[(cValues.indexOf(state.cUf) + 1) % cValues.length];
      cChips.setValue(state.cUf);
      state.t = 0;
      state.vc = state.charging ? 0 : V0;
      ctx.sfx.pop();
      drawCurve();
    });

    function drawCurve() {
      const tau = (state.rK * 1000) * (state.cUf * 1e-6);
      const tMax = 12;
      const plateW = state.cUf === 100 ? 44 : state.cUf === 470 ? 64 : 84;
      plateTop.setAttribute("x", String(250 - plateW / 2));
      plateTop.setAttribute("width", String(plateW));
      plateBot.setAttribute("x", String(250 - plateW / 2));
      plateBot.setAttribute("width", String(plateW));
      rTxt.textContent = state.rK + "kΩ";
      cTxt.textContent = state.cUf + " µF";
      btnMode.textContent = state.charging ? "Discharge" : "Charge";

      const tauX = gx0 + clamp(tau / tMax, 0, 1) * (gx1 - gx0);
      tauLine.setAttribute("x1", tauX.toFixed(1));
      tauLine.setAttribute("x2", tauX.toFixed(1));
      tauLbl.setAttribute("x", tauX.toFixed(1));
      tauLbl.textContent = `τ=${tau.toFixed(2)}s`;

      let d = "";
      for (let i = 0; i <= 60; i++) {
        const t = (i / 60) * tMax;
        const v = state.charging ? V0 * (1 - Math.exp(-t / tau)) : V0 * Math.exp(-t / tau);
        const x = gx0 + (t / tMax) * (gx1 - gx0);
        const y = gy1 - (v / V0) * (gy1 - gy0);
        d += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      curvePath.setAttribute("d", d);
    }

    rafLoop(ctx, (dt) => {
      const tau = (state.rK * 1000) * (state.cUf * 1e-6);
      state.t = Math.min(12, state.t + dt);
      const target = state.charging ? V0 : 0;
      state.vc += (target - state.vc) * (1 - Math.exp(-dt / tau));

      const x = gx0 + (state.t / 12) * (gx1 - gx0);
      const y = gy1 - (state.vc / V0) * (gy1 - gy0);
      dot.setAttribute("cx", x.toFixed(1));
      dot.setAttribute("cy", y.toFixed(1));
      capGlow.setAttribute("opacity", (state.vc / V0 * 0.65).toFixed(2));

      const iMa = Math.abs((target - state.vc) / (state.rK * 1000)) * 1000;
      ctx.status(`${state.charging ? "Charging" : "Discharging"} · Vc = ${state.vc.toFixed(2)} V · τ = ${tau.toFixed(2)} s`, "good");
      addReadout(ctx, [
        ["Time Constant τ", tau.toFixed(2) + " s"],
        ["Cap Voltage", state.vc.toFixed(2) + " V", "var(--sky)"],
        ["Instant Current", iMa.toFixed(2) + " mA"],
        ["Energy ½CV²", (0.5 * (state.cUf * 1e-6) * state.vc * state.vc * 1000).toFixed(2) + " mJ"],
      ]);
    });

    drawCurve();
  }

  // 3.4 RL Inductive Kickback
  function mountRLKickback(ctx) {
    const svg = ctx.svg("RL inductive kickback and flyback diode", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { swClosed: true, flyback: false, iCoil: 1.0, vSpike: 0, sparkT: 0, hist: new Array(70).fill(12) };
    panelBox(ctx, svg, 22, 22, 596, 356, { rx: 22 });

    // Left schematic
    panelBox(ctx, svg, 38, 42, 260, 316, { rx: 16, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "path", { d: "M 82 165 L 82 88 L 252 88 L 252 296 L 82 296 L 82 230", fill: "none", stroke: "#d97706", "stroke-width": 5, "stroke-linejoin": "round" });
    drawBattery(ctx, svg, 82, 198, "12V");

    // Inductor coils at x=252, y=140..220
    for (let k = 0; k < 4; k++) {
      ctx.shape(svg, "path", {
        d: `M 252 ${140 + k * 20} C 272 ${140 + k * 20}, 272 ${160 + k * 20}, 252 ${160 + k * 20}`,
        fill: "none",
        stroke: "#0284c7",
        "stroke-width": 4,
      });
    }
    ctx.shape(svg, "text", { x: 274, y: 184, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-blue)", text: "L" });

    // Flyback diode branch (x=175, y=110..260)
    const fbGroup = ctx.shape(svg, "g", {});
    const fbWire = ctx.shape(fbGroup, "path", { d: "M 176 88 L 176 296", fill: "none", stroke: "#16a34a", "stroke-width": 3.5, "stroke-dasharray": "5 5" });
    const fbBadge = ctx.shape(fbGroup, "rect", { x: 146, y: 170, width: 60, height: 42, rx: 10, fill: "var(--cir-svg-panel)", stroke: "#16a34a", "stroke-width": 2.2 });
    const fbTxt = ctx.shape(fbGroup, "text", { x: 176, y: 196, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "var(--cir-svg-green)", text: "Flyback" });
    makeClickable(fbGroup, "Toggle flyback diode", () => {
      state.flyback = !state.flyback;
      ctx.sfx.pop();
      updateUI();
    });

    // Switch at bottom (x=120..170, y=296)
    const swG = ctx.shape(svg, "g", {});
    ctx.shape(swG, "rect", { x: 104, y: 266, width: 76, height: 50, fill: "var(--cir-svg-panel)" });
    ctx.shape(swG, "circle", { cx: 118, cy: 296, r: 5, fill: "var(--cir-svg-ink)" });
    ctx.shape(swG, "circle", { cx: 164, cy: 296, r: 5, fill: "var(--cir-svg-ink)" });
    const swArm = ctx.shape(swG, "line", { x1: 118, y1: 296, x2: 164, y2: 296, stroke: "#dc2626", "stroke-width": 5, "stroke-linecap": "round" });
    makeClickable(swG, "Toggle inductor switch", toggleSwitch);
    const arcSpark = ctx.shape(svg, "text", { x: 142, y: 258, "text-anchor": "middle", "font-size": 20, opacity: 0, text: "⚡" });

    // Right: Scope plot of coil voltage V_L(t)
    const gx0 = 336, gx1 = 588, gyMid = 200;
    ctx.shape(svg, "rect", { x: 316, y: 42, width: 286, height: 316, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 459, y: 66, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "Coil Voltage V_L(t) & Kickback" });
    ctx.shape(svg, "line", { x1: gx0, y1: gyMid, x2: gx1, y2: gyMid, stroke: "#334155", "stroke-width": 1.5 });
    const scopePath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3 });
    const spikeBanner = ctx.shape(svg, "text", { x: 459, y: 340, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, fill: "#4ade80", text: "Steady 12 V" });

    const btnSw = ctx.btn("Open Switch!", toggleSwitch, { primary: true });
    const btnFb = ctx.btn("Flyback: OFF", () => {
      state.flyback = !state.flyback;
      ctx.sfx.pop();
      updateUI();
    });
    ctrlRow(ctx, [btnSw, btnFb]);

    function toggleSwitch() {
      state.swClosed = !state.swClosed;
      if (!state.swClosed && state.iCoil > 0.25) {
        if (state.flyback) {
          state.vSpike = -0.7;
          ctx.sfx.chime();
        } else {
          state.vSpike = -180;
          state.sparkT = 0.65;
          ctx.sfx.boing();
        }
      } else {
        ctx.sfx.pop();
      }
      updateUI();
    }

    function updateUI() {
      swArm.setAttribute("x2", state.swClosed ? "164" : "154");
      swArm.setAttribute("y2", state.swClosed ? "296" : "270");
      fbWire.setAttribute("opacity", state.flyback ? "1" : "0.25");
      fbBadge.setAttribute("opacity", state.flyback ? "1" : "0.45");
      fbTxt.textContent = state.flyback ? "Diode ON" : "No Diode";
      btnSw.textContent = state.swClosed ? "Open Switch!" : "Close Switch";
      btnFb.textContent = "Flyback: " + (state.flyback ? "ON ✓" : "OFF");
    }

    rafLoop(ctx, (dt) => {
      if (state.swClosed) {
        state.iCoil += (1.0 - state.iCoil) * (1 - Math.exp(-dt * 4));
        state.vSpike += (12 - state.vSpike) * (1 - Math.exp(-dt * 8));
      } else {
        const decay = state.flyback ? 1.8 : 14.0;
        state.iCoil *= Math.exp(-dt * decay);
        const targetV = state.flyback ? (state.iCoil > 0.05 ? -0.7 : 0) : 0;
        state.vSpike += (targetV - state.vSpike) * (1 - Math.exp(-dt * 6));
      }
      if (state.sparkT > 0) state.sparkT = Math.max(0, state.sparkT - dt);
      arcSpark.setAttribute("opacity", state.sparkT > 0 ? "1" : "0");

      state.hist.push(state.vSpike);
      if (state.hist.length > 70) state.hist.shift();
      const d = state.hist
        .map((v, i) => {
          const x = gx0 + (i / 69) * (gx1 - gx0);
          const y = clamp(gyMid - (v / 190) * 110, 82, 316);
          return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ");
      scopePath.setAttribute("d", d);
      scopePath.setAttribute("stroke", state.vSpike < -30 ? "#f87171" : "#38bdf8");

      const peakAbs = Math.abs(state.vSpike);
      spikeBanner.textContent = state.vSpike < -30
        ? `⚡ −${peakAbs.toFixed(0)} V ARC SPIKE!`
        : state.flyback && !state.swClosed && state.iCoil > 0.05
          ? "Clamped at −0.7 V via Flyback ✓"
          : `V_L = ${state.vSpike.toFixed(1)} V`;
      spikeBanner.setAttribute("fill", state.vSpike < -30 ? "#f87171" : "#4ade80");

      ctx.status(
        state.vSpike < -30
          ? `⚡ −180 V Inductive Kickback! Add Flyback Diode to protect the switch!`
          : `I_L = ${state.iCoil.toFixed(2)} A · V_L = ${state.vSpike.toFixed(1)} V`,
        state.vSpike < -30 ? "danger" : "good",
      );
      addReadout(ctx, [
        ["Switch", state.swClosed ? "Closed" : "Open"],
        ["Flyback Diode", state.flyback ? "Installed ✓" : "Missing", state.flyback ? "var(--success)" : "var(--coral)"],
        ["Coil Current I_L", `${state.iCoil.toFixed(2)} A`],
        ["Coil Voltage V_L", `${state.vSpike.toFixed(1)} V`],
      ]);
    });

    updateUI();
  }

  // 3.5 RLC Resonance & Phasors (Preserved ID)
  function mountRLCResonance(ctx) {
    const svg = ctx.svg("RLC Bode impedance and AC phasor diagram", "0 0 640 400");
    ctx.stage.append(svg);

    const L = 0.01;
    const Ccap = 10e-6;
    const f0 = 1 / (2 * Math.PI * Math.sqrt(L * Ccap));
    const state = { f: 280, R: 20, angle: 0 };

    panelBox(ctx, svg, 18, 18, 604, 364, { rx: 22 });

    const px0 = 58, px1 = 365, py0 = 60, py1 = 325;
    panelBox(ctx, svg, 34, 40, 350, 316, { rx: 16, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "text", { x: 208, y: 60, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Series RLC Impedance |Z(f)|" });
    ctx.shape(svg, "line", { x1: px0, y1: py1, x2: px1, y2: py1, stroke: "var(--cir-svg-ink)", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: px0, y1: py0, x2: px0, y2: py1, stroke: "var(--cir-svg-ink)", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 210, y: 345, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--cir-svg-muted)", text: "Frequency (100 Hz – 2.5 kHz, log)" });

    const fMin = 100, fMax = 2500;
    const fToX = (f) => px0 + (Math.log10(f / fMin) / Math.log10(fMax / fMin)) * (px1 - px0);
    const xToF = (x) => fMin * Math.pow(fMax / fMin, clamp((x - px0) / (px1 - px0), 0, 1));

    const x0 = fToX(f0);
    ctx.shape(svg, "line", { x1: x0, y1: 72, x2: x0, y2: py1, stroke: "#16a34a", "stroke-width": 2, "stroke-dasharray": "5 5" });
    ctx.shape(svg, "text", { x: x0, y: 84, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cir-svg-green)", text: `f0=${f0.toFixed(0)}Hz` });

    const zPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#0ea5e9", "stroke-width": 3.5 });

    const pcx = 500, pcy = 205;
    panelBox(ctx, svg, 400, 40, 204, 316, { rx: 16, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "text", { x: pcx, y: 60, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "AC Phasors" });
    ctx.shape(svg, "circle", { cx: pcx, cy: pcy, r: 82, fill: "none", stroke: "var(--line)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
    ctx.shape(svg, "line", { x1: pcx - 86, y1: pcy, x2: pcx + 86, y2: pcy, stroke: "var(--line)", "stroke-width": 1.5 });
    ctx.shape(svg, "line", { x1: pcx, y1: pcy - 92, x2: pcx, y2: pcy + 92, stroke: "var(--line)", "stroke-width": 1.5 });

    const vecR = ctx.shape(svg, "line", { x1: pcx, y1: pcy, x2: pcx + 50, y2: pcy, stroke: "#16a34a", "stroke-width": 4, "stroke-linecap": "round" });
    const vecL = ctx.shape(svg, "line", { x1: pcx, y1: pcy, x2: pcx, y2: pcy - 50, stroke: "#ef4444", "stroke-width": 4, "stroke-linecap": "round" });
    const vecC = ctx.shape(svg, "line", { x1: pcx, y1: pcy, x2: pcx, y2: pcy + 50, stroke: "#0ea5e9", "stroke-width": 4, "stroke-linecap": "round" });
    const vecZ = ctx.shape(svg, "line", { x1: pcx, y1: pcy, x2: pcx + 50, y2: pcy, stroke: "#7c3aed", "stroke-width": 4.5, "stroke-linecap": "round" });
    ctx.shape(svg, "text", { x: pcx, y: 330, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "var(--cir-svg-muted)", text: "R(grn) · L(red) · C(blue)" });

    function calcZ(f) {
      const w = 2 * Math.PI * f;
      const xl = w * L;
      const xc = 1 / (w * Ccap);
      const xNet = xl - xc;
      const zMag = Math.hypot(state.R, xNet);
      const phaseDeg = (Math.atan2(xNet, state.R) * 180) / Math.PI;
      return { xl, xc, xNet, zMag, phaseDeg };
    }

    function zToY(z) {
      return py1 - clamp(z / 180, 0, 1) * (py1 - 92);
    }

    const fHandle = ctx.handle(svg, fToX(state.f), zToY(calcZ(state.f).zMag), {
      color: "#7c3aed",
      r: 12,
      hitR: 26,
      pulse: true,
      attrs: { "aria-label": "Drag frequency marker" },
      onDrag: {
        onMove(px) {
          state.f = xToF(px);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 10, label: "10 Ω" },
          { value: 20, label: "20 Ω" },
          { value: 60, label: "60 Ω" },
        ],
        state.R,
        (v) => {
          state.R = Number(v);
          render();
        },
      ),
      ctx.btn("Snap f0", () => {
        state.f = f0;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    function render() {
      let d = "";
      for (let i = 0; i <= 80; i++) {
        const f = fMin * Math.pow(fMax / fMin, i / 80);
        const x = fToX(f);
        const y = zToY(calcZ(f).zMag);
        d += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      zPath.setAttribute("d", d);

      const res = calcZ(state.f);
      moveHandle(fHandle, fToX(state.f), zToY(res.zMag));

      const nearRes = Math.abs(res.phaseDeg) < 3.5;
      ctx.status(
        nearRes
          ? `🌀 Resonance! f ≈ ${f0.toFixed(0)} Hz · X_L cancels X_C!`
          : `f = ${state.f.toFixed(0)} Hz · |Z| = ${res.zMag.toFixed(1)} Ω · ${res.phaseDeg.toFixed(1)}°`,
        nearRes ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Frequency f", `${state.f.toFixed(0)} Hz (f0=${f0.toFixed(0)})`],
        ["XL / XC", `${res.xl.toFixed(1)} / ${res.xc.toFixed(1)} Ω`],
        ["Impedance |Z|", res.zMag.toFixed(1) + " Ω", nearRes ? "var(--success)" : undefined],
        ["Phase Angle", res.phaseDeg.toFixed(1) + "°"],
      ]);
    }

    rafLoop(ctx, (dt) => {
      state.angle = (state.angle + dt * (1.2 + state.f / 600)) % (Math.PI * 2);
      const res = calcZ(state.f);
      const scale = 0.72;
      const rLen = clamp(state.R * scale, 10, 75);
      const lLen = clamp(res.xl * scale, 6, 84);
      const cLen = clamp(res.xc * scale, 6, 84);

      const a = state.angle;
      vecR.setAttribute("x2", (pcx + Math.cos(a) * rLen).toFixed(1));
      vecR.setAttribute("y2", (pcy - Math.sin(a) * rLen).toFixed(1));
      vecL.setAttribute("x2", (pcx + Math.cos(a + Math.PI / 2) * lLen).toFixed(1));
      vecL.setAttribute("y2", (pcy - Math.sin(a + Math.PI / 2) * lLen).toFixed(1));
      vecC.setAttribute("x2", (pcx + Math.cos(a - Math.PI / 2) * cLen).toFixed(1));
      vecC.setAttribute("y2", (pcy - Math.sin(a - Math.PI / 2) * cLen).toFixed(1));

      const zx = Math.cos(a) * rLen + Math.cos(a + Math.PI / 2) * (lLen - cLen);
      const zy = Math.sin(a) * rLen + Math.sin(a + Math.PI / 2) * (lLen - cLen);
      vecZ.setAttribute("x2", (pcx + zx).toFixed(1));
      vecZ.setAttribute("y2", (pcy - zy).toFixed(1));
    });

    render();
  }

  // 3.6 Shockley Diode I-V Knee
  function mountDiodeShockleyKnee(ctx) {
    const svg = ctx.svg("Shockley diode exponential I-V curve", "0 0 640 400");
    ctx.stage.append(svg);

    const devices = {
      schottky: { label: "Schottky", is: 2e-7, n: 1.1, vMax: 0.9 },
      silicon: { label: "Silicon 1N4148", is: 5e-11, n: 1.6, vMax: 1.0 },
      led: { label: "Green LED", is: 1e-22, n: 2.0, vMax: 2.4 },
    };
    const state = { dev: "silicon", vd: 0.65 };
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    function shockley(vd) {
      const d = devices[state.dev];
      const vt = 0.02585;
      const arg = clamp(vd / (d.n * vt), -36, 36);
      const i = d.is * (Math.exp(arg) - 1);
      return clamp(i * 1000, -0.5, 40); // mA
    }

    const vHandle = ctx.handle(handleLayer, 320, 200, {
      color: "#0284c7",
      r: 12,
      hitR: 25,
      label: "V",
      pulse: true,
      attrs: { "aria-label": "Drag diode voltage" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          const d = devices[state.dev];
          state.vd = clamp(map.toDataX(px), -1.0, d.vMax);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "schottky", label: "Schottky (~0.3V)" },
          { value: "silicon", label: "Silicon (~0.7V)" },
          { value: "led", label: "LED (~2.0V)" },
        ],
        state.dev,
        (v) => {
          state.dev = v;
          state.vd = v === "led" ? 1.95 : v === "schottky" ? 0.34 : 0.68;
          render();
        },
      ),
    ]);

    function render() {
      layer.replaceChildren();
      const d = devices[state.dev];
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 28, w: 548, h: 332 },
        { x: [-1.0, d.vMax + 0.15], y: [-3, 40] },
        { xLabel: "V_D (V)", yLabel: "I_D (mA)" },
      );

      let pathD = "";
      for (let i = 0; i <= 100; i++) {
        const v = lerp(-1.0, d.vMax + 0.1, i / 100);
        const cur = shockley(v);
        const sx = map.clampSvgX(map.toSvgX(v));
        const sy = map.clampSvgY(map.toSvgY(cur));
        pathD += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${sy.toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: pathD, fill: "none", stroke: "var(--accent)", "stroke-width": 3.4 });

      const curNow = shockley(state.vd);
      const hx = map.clampSvgX(map.toSvgX(state.vd));
      const hy = map.clampSvgY(map.toSvgY(curNow));
      moveHandle(vHandle, hx, hy);

      C.callout(ctx, layer, clamp(hx, 150, 490), Math.max(58, hy - 34), `${d.label}: ${curNow.toFixed(2)} mA @ ${state.vd.toFixed(2)} V`, {
        fontSize: 12,
        bg: "var(--cir-svg-panel)",
      });

      ctx.status(
        state.vd < 0 ? "Reverse biased: tiny leakage current only!" : `${d.label}: I_D = ${curNow.toFixed(2)} mA at V_D = ${state.vd.toFixed(2)} V`,
        curNow > 1 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Device", d.label],
        ["Diode Voltage", `${state.vd.toFixed(2)} V`],
        ["Forward Current", `${curNow.toFixed(2)} mA`, "var(--sky)"],
        ["Ideality Factor n", String(d.n)],
      ]);
    }

    render();
  }

  // 3.7 Half/Full-Wave Bridge Rectifier
  function mountBridgeRectifier(ctx) {
    const svg = ctx.svg("Half-wave and full-wave bridge rectifier", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { mode: "bridge", cap: true, cUf: 1000 };
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    // Top interactive schematic cards: Clickable Diode Bridge & Clickable Smoothing Capacitor
    panelBox(ctx, svg, 38, 34, 564, 78, { rx: 14, fill: "var(--cir-svg-panel)" });

    const bridgeCard = ctx.shape(svg, "g", {});
    const bridgeBox = ctx.shape(bridgeCard, "rect", {
      x: 52,
      y: 44,
      width: 266,
      height: 58,
      rx: 12,
      fill: "var(--cir-sky)",
      stroke: "var(--cir-svg-blue)",
      "stroke-width": 2.2,
    });
    const bridgeTitle = ctx.shape(bridgeCard, "text", {
      x: 185,
      y: 68,
      "text-anchor": "middle",
      "font-size": 13,
      "font-weight": 900,
      fill: "var(--cir-sky-ink)",
      text: "Full Bridge (4 Diodes) · Tap",
    });
    const bridgeSub = ctx.shape(bridgeCard, "text", {
      x: 185,
      y: 88,
      "text-anchor": "middle",
      "font-size": 11.5,
      "font-weight": 700,
      fill: "var(--cir-sky-ink)",
      text: "−1.4 V drop · 120 Hz pulses",
    });
    makeClickable(bridgeCard, "Switch Half-Wave vs Full-Wave Bridge", () => {
      state.mode = state.mode === "bridge" ? "half" : "bridge";
      ctx.sfx.pop();
      render();
    });

    const capCard = ctx.shape(svg, "g", {});
    const capBox = ctx.shape(capCard, "rect", {
      x: 334,
      y: 44,
      width: 254,
      height: 58,
      rx: 12,
      fill: "var(--cir-mint)",
      stroke: "var(--cir-svg-green)",
      "stroke-width": 2.2,
    });
    const capTitle = ctx.shape(capCard, "text", {
      x: 461,
      y: 68,
      "text-anchor": "middle",
      "font-size": 13,
      "font-weight": 900,
      fill: "var(--cir-mint-ink)",
      text: "Cap Filter: 1000 µF (ON)",
    });
    const capSub = ctx.shape(capCard, "text", {
      x: 461,
      y: 88,
      "text-anchor": "middle",
      "font-size": 11.5,
      "font-weight": 700,
      fill: "var(--cir-mint-ink)",
      text: "Tap to toggle · Drag C on ripple",
    });
    makeClickable(capCard, "Toggle smoothing capacitor", () => {
      state.cap = !state.cap;
      ctx.sfx.pop();
      render();
    });

    // Waveform plot
    const gx0 = 64, gx1 = 588, gyMid = 250, gyAmp = 82;
    ctx.shape(svg, "rect", { x: 38, y: 122, width: 564, height: 238, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: gx0, y1: gyMid, x2: gx1, y2: gyMid, stroke: "#334155", "stroke-width": 1.5 });
    ctx.shape(svg, "text", { x: 320, y: 144, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "AC Input (cyan) vs. Rectified DC Output (gold) — Drag C on ripple" });

    const acPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 2, "stroke-dasharray": "5 5", opacity: 0.72 });
    const dcPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#facc15", "stroke-width": 3.6 });

    // Draggable C handle directly on the waveform ripple trace (x ≈ 68% across scope)
    const capHandleX = lerp(gx0, gx1, 0.72);
    const cHandle = ctx.handle(svg, capHandleX, gyMid - 50, {
      color: "#0284c7",
      r: 12,
      hitR: 25,
      label: "C",
      pulse: true,
      attrs: { "aria-label": "Drag smoothing capacitance 100 to 2200 µF" },
      onDrag: {
        onMove(_, py) {
          state.cap = true;
          const vLevel = clamp(((gyMid - py) / gyAmp) * 10.0, 2.5, 8.5);
          const frac = clamp((vLevel - 2.5) / 6.0, 0, 1);
          state.cUf = Math.round((100 + frac * 2100) / 50) * 50;
          render();
        },
      },
    });

    const modeChips = ctx.chipGroup(
      [
        { value: "half", label: "Half-Wave (1D)" },
        { value: "bridge", label: "Full Bridge (4D)" },
      ],
      state.mode,
      (v) => {
        state.mode = v;
        render();
      },
    );
    const btnCap = ctx.btn("Cap: ON", () => {
      state.cap = !state.cap;
      ctx.sfx.pop();
      render();
    }, { primary: true });
    ctrlRow(ctx, [modeChips, btnCap]);

    function render() {
      const Vpk = 10.0;
      const Vdiode = state.mode === "bridge" ? 1.4 : 0.7;
      const VoutPk = Vpk - Vdiode;
      modeChips.setValue(state.mode);
      btnCap.textContent = state.cap ? `Cap: ${state.cUf}µF` : "Cap: OFF";

      bridgeTitle.textContent = state.mode === "bridge" ? "Full Bridge (4 Diodes) · Tap" : "Half-Wave (1 Diode) · Tap";
      bridgeSub.textContent = state.mode === "bridge" ? "−1.4 V drop · both halves used" : "−0.7 V drop · half cycle blocked";
      capBox.setAttribute("fill", state.cap ? "var(--cir-mint)" : "var(--cir-amber)");
      capBox.setAttribute("stroke", state.cap ? "var(--cir-svg-green)" : "var(--cir-svg-amber)");
      capTitle.setAttribute("fill", state.cap ? "var(--cir-mint-ink)" : "var(--cir-amber-ink)");
      capSub.setAttribute("fill", state.cap ? "var(--cir-mint-ink)" : "var(--cir-amber-ink)");
      capTitle.textContent = state.cap ? `Cap Filter: ${state.cUf} µF (ON)` : "Cap Filter: OFF (Tap)";

      let dAc = "", dDc = "";
      let vCap = 0;
      const N = 160;
      // RC time constant scales linearly with cUf (100..2200 uF -> tau 0.25..5.5)
      const tauDecay = Math.max(0.22, (state.cUf / 1000) * 2.4);
      let vMinAfterSettle = VoutPk;
      let handleY = gyMid - (VoutPk / Vpk) * gyAmp;

      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const vin = Vpk * Math.sin(u * Math.PI * 4);
        const raw = state.mode === "bridge" ? Math.max(0, Math.abs(vin) - Vdiode) : Math.max(0, vin - Vdiode);
        if (state.cap) {
          vCap = vCap * Math.exp(-0.08 / tauDecay);
          if (raw > vCap) vCap = raw;
        } else {
          vCap = raw;
        }
        const vPlot = state.cap ? vCap : raw;
        if (i > 50 && vPlot < vMinAfterSettle) vMinAfterSettle = vPlot;

        const x = gx0 + u * (gx1 - gx0);
        const yAc = gyMid - (vin / Vpk) * gyAmp;
        const yDc = gyMid - (vPlot / Vpk) * gyAmp;
        if (Math.abs(u - 0.72) < 0.01) handleY = yDc;
        dAc += (i === 0 ? "M" : "L") + `${x.toFixed(1)},${yAc.toFixed(1)} `;
        dDc += (i === 0 ? "M" : "L") + `${x.toFixed(1)},${yDc.toFixed(1)} `;
      }
      acPath.setAttribute("d", dAc);
      dcPath.setAttribute("d", dDc);
      moveHandle(cHandle, capHandleX, handleY);

      const ripple = state.cap ? Math.max(0.15, VoutPk - vMinAfterSettle) : VoutPk;
      ctx.status(
        state.cap
          ? `${state.mode === "bridge" ? "Bridge" : "Half-wave"} + ${state.cUf} µF: Ripple = ${ripple.toFixed(2)} V`
          : `${state.mode === "bridge" ? "Full-Wave Bridge" : "Half-Wave"}: Tap or drag C to smooth ripple!`,
        state.cap && ripple < 1.8 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Rectifier", state.mode === "bridge" ? "Full-Wave Bridge" : "Half-Wave"],
        ["Peak DC Out", `${VoutPk.toFixed(1)} V`],
        ["Filter Cap C", state.cap ? `${state.cUf} µF (ON)` : "OFF"],
        ["Ripple ΔV", `${ripple.toFixed(2)} V`, state.cap && ripple < 1.8 ? "var(--success)" : "var(--coral)"],
      ]);
    }

    render();
  }

  // 3.8 Op-Amp Feedback (Preserved ID)
  function mountOpAmpFeedback(ctx) {
    const svg = ctx.svg("Op-amp feedback and saturation waveform", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { mode: "inverting", ratio: 5, vinPeak: 2.0 };
    const VRAIL = 12;

    panelBox(ctx, svg, 18, 18, 604, 364, { rx: 22 });

    panelBox(ctx, svg, 34, 40, 252, 316, { rx: 16, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "polygon", { points: "115,145 115,255 215,200", fill: "var(--soft)", stroke: "var(--accent)", "stroke-width": 3 });
    ctx.shape(svg, "text", { x: 160, y: 72, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-coral)", text: "+12 V Rail" });
    ctx.shape(svg, "text", { x: 160, y: 334, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-blue)", text: "−12 V Rail" });
    ctx.shape(svg, "line", { x1: 160, y1: 80, x2: 160, y2: 170, stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: 160, y1: 230, x2: 160, y2: 316, stroke: "var(--line-strong)", "stroke-width": 2 });
    ctx.shape(svg, "path", { d: "M 92 175 L 92 118 L 238 118 L 238 200", fill: "none", stroke: "#7c3aed", "stroke-width": 3 });
    ctx.shape(svg, "rect", { x: 138, y: 105, width: 52, height: 26, rx: 6, fill: "#ede9fe", stroke: "#7c3aed", "stroke-width": 2 });
    const rfTxt = ctx.shape(svg, "text", { x: 164, y: 122, "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#5b21b6", text: "Rf 5k" });
    ctx.shape(svg, "line", { x1: 52, y1: 175, x2: 115, y2: 175, stroke: "var(--cir-svg-ink)", "stroke-width": 3 });
    ctx.shape(svg, "line", { x1: 52, y1: 225, x2: 115, y2: 225, stroke: "var(--cir-svg-ink)", "stroke-width": 3 });
    ctx.shape(svg, "line", { x1: 215, y1: 200, x2: 266, y2: 200, stroke: "#f59e0b", "stroke-width": 3.5 });
    const signTop = ctx.shape(svg, "text", { x: 125, y: 180, "font-size": 16, "font-weight": 900, fill: "var(--cir-svg-ink)", text: "−" });
    const signBot = ctx.shape(svg, "text", { x: 125, y: 230, "font-size": 16, "font-weight": 900, fill: "var(--cir-svg-ink)", text: "+" });
    const inTopLbl = ctx.shape(svg, "text", { x: 46, y: 164, "font-size": 11, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Vin" });
    const inBotLbl = ctx.shape(svg, "text", { x: 46, y: 244, "font-size": 11, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "GND" });

    const wx0 = 318, wx1 = 590, wyMid = 200, wyAmp = 105;
    ctx.shape(svg, "rect", { x: 300, y: 40, width: 306, height: 316, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 453, y: 62, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "Vin (cyan) vs Vout (gold, ±12V rails)" });
    const railPx = (12 / 15) * wyAmp;
    ctx.shape(svg, "line", { x1: wx0, y1: wyMid - railPx, x2: wx1, y2: wyMid - railPx, stroke: "#ef4444", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
    ctx.shape(svg, "line", { x1: wx0, y1: wyMid + railPx, x2: wx1, y2: wyMid + railPx, stroke: "#ef4444", "stroke-width": 1.8, "stroke-dasharray": "5 4" });
    ctx.shape(svg, "line", { x1: wx0, y1: wyMid, x2: wx1, y2: wyMid, stroke: "#334155", "stroke-width": 1.5 });

    const vinPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 2.8 });
    const voutPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#facc15", "stroke-width": 3.5 });

    const ampToY = (v) => wyMid - (v / 15) * wyAmp;
    const yToAmp = (y) => clamp(((wyMid - y) / wyAmp) * 15, 0.5, 6.0);
    const ampX = wx0 + 0.25 * (wx1 - wx0);

    const ampHandle = ctx.handle(svg, ampX, ampToY(state.vinPeak), {
      color: "#38bdf8",
      r: 11,
      hitR: 25,
      pulse: true,
      attrs: { "aria-label": "Drag input amplitude" },
      onDrag: {
        onMove(_, py) {
          state.vinPeak = yToAmp(py);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "inverting", label: "Inverting" },
          { value: "noninv", label: "Non-Inverting" },
        ],
        state.mode,
        (v) => {
          state.mode = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 1, label: "Rf/Rin=1" },
          { value: 2, label: "2" },
          { value: 5, label: "5" },
          { value: 10, label: "10" },
        ],
        state.ratio,
        (v) => {
          state.ratio = Number(v);
          render();
        },
      ),
    ]);

    function render() {
      const gain = state.mode === "inverting" ? -state.ratio : 1 + state.ratio;
      rfTxt.textContent = `Rf ${state.ratio}k`;
      inTopLbl.textContent = state.mode === "inverting" ? "Vin → Rin" : "GND → Rin";
      inBotLbl.textContent = state.mode === "inverting" ? "GND (0V)" : "Vin";
      signTop.textContent = "−";
      signBot.textContent = "+";

      let dIn = "", dOut = "";
      let clipped = false;
      for (let i = 0; i <= 90; i++) {
        const u = i / 90;
        const s = Math.sin(u * Math.PI * 2);
        const vin = state.vinPeak * s;
        let vout = gain * vin;
        if (Math.abs(vout) > VRAIL) {
          clipped = true;
          vout = clamp(vout, -VRAIL, VRAIL);
        }
        const x = wx0 + u * (wx1 - wx0);
        dIn += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${ampToY(vin).toFixed(1)}`;
        dOut += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${ampToY(vout).toFixed(1)}`;
      }
      vinPath.setAttribute("d", dIn);
      voutPath.setAttribute("d", dOut);

      moveHandle(ampHandle, ampX, ampToY(state.vinPeak));

      const peakIdeal = Math.abs(gain * state.vinPeak);
      const peakActual = Math.min(VRAIL, peakIdeal);

      ctx.status(
        clipped
          ? `⚠️ Rail Clipping at ±12 V! Ideal ${peakIdeal.toFixed(1)} V exceeds supply.`
          : `Gain Av = ${gain > 0 ? "+" : ""}${gain} · Output ±${peakActual.toFixed(1)} V`,
        clipped ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Gain Av", `${gain > 0 ? "+" : ""}${gain} V/V`],
        ["Input Peak", state.vinPeak.toFixed(2) + " V"],
        ["Output Peak", `±${peakActual.toFixed(2)} V`, clipped ? "var(--coral)" : "var(--success)"],
        ["Virtual Short", "V+ ≈ V− (" + (clipped ? "Clipped" : "Active") + ")"],
      ]);
    }

    render();
  }

  // 3.9 555 Astable Oscillator
  function mountTimer555Astable(ctx) {
    const svg = ctx.svg("555 timer astable oscillator", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { raK: 10, rbK: 20, cUf: 10, simT: 0 }; // VCC = 9V
    const VCC = 9.0;
    const rbx0 = 64, rbx1 = 276, rby = 336;
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    // Left: 555 IC block & blinking LED
    panelBox(ctx, svg, 38, 42, 250, 260, { rx: 16, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "rect", { x: 108, y: 104, width: 110, height: 118, rx: 12, fill: "#1e293b", stroke: "#475569", "stroke-width": 2.5 });
    ctx.shape(svg, "text", { x: 163, y: 158, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "#facc15", text: "555" });
    ctx.shape(svg, "text", { x: 163, y: 180, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "#cbd5e1", text: "ASTABLE" });
    const ledDot = ctx.shape(svg, "circle", { cx: 163, cy: 258, r: 18, fill: "#22c55e", stroke: "var(--cir-svg-ink)", "stroke-width": 2.4 });
    ctx.shape(svg, "text", { x: 163, y: 292, "text-anchor": "middle", "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Pin 3 Output LED" });

    // Right: Scope plot of V_C (1/3 to 2/3 VCC) and V_out square wave
    const sx0 = 324, sx1 = 588, syBot = 336, syTop = 78;
    ctx.shape(svg, "rect", { x: 304, y: 42, width: 298, height: 316, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 453, y: 64, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "V_C (cyan, ⅓–⅔ Vcc) & Pin 3 (gold)" });

    const yTwoThird = lerp(syBot, syTop, 2 / 3);
    const yOneThird = lerp(syBot, syTop, 1 / 3);
    ctx.shape(svg, "line", { x1: sx0, y1: yTwoThird, x2: sx1, y2: yTwoThird, stroke: "#ef4444", "stroke-width": 1.4, "stroke-dasharray": "4 4" });
    ctx.shape(svg, "line", { x1: sx0, y1: yOneThird, x2: sx1, y2: yOneThird, stroke: "#22c55e", "stroke-width": 1.4, "stroke-dasharray": "4 4" });

    const vcPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 2.8 });
    const outPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#facc15", "stroke-width": 3 });

    ctx.shape(svg, "text", { x: rbx0, y: 316, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag RB (5 kΩ – 50 kΩ)" });
    ctx.shape(svg, "line", { x1: rbx0, y1: rby, x2: rbx1, y2: rby, stroke: "var(--line-strong)", "stroke-width": 7, "stroke-linecap": "round" });
    const rbHandle = ctx.handle(svg, lerp(rbx0, rbx1, (state.rbK - 5) / 45), rby, {
      color: "#7c3aed",
      r: 12,
      hitR: 25,
      label: "RB",
      pulse: true,
      attrs: { "aria-label": "Drag RB resistance" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - rbx0) / (rbx1 - rbx0), 0, 1);
          state.rbK = Math.round(5 + t * 45);
          renderWaves();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 5, label: "RA 5k" },
          { value: 10, label: "RA 10k" },
          { value: 30, label: "RA 30k" },
        ],
        state.raK,
        (v) => {
          state.raK = Number(v);
          renderWaves();
        },
      ),
      ctx.chipGroup(
        [
          { value: 10, label: "10µF" },
          { value: 22, label: "22µF" },
        ],
        state.cUf,
        (v) => {
          state.cUf = Number(v);
          renderWaves();
        },
      ),
    ]);

    function metrics() {
      const ra = state.raK * 1000;
      const rb = state.rbK * 1000;
      const c = state.cUf * 1e-6;
      const tHigh = Math.LN2 * (ra + rb) * c;
      const tLow = Math.LN2 * rb * c;
      const T = Math.max(1e-4, tHigh + tLow);
      const freq = 1 / T;
      const duty = (tHigh / T) * 100;
      return { tHigh, tLow, T, freq, duty };
    }

    function renderWaves() {
      moveHandle(rbHandle, lerp(rbx0, rbx1, (state.rbK - 5) / 45), rby);
      const m = metrics();
      const winT = Math.max(0.6, m.T * 2.5);
      let dVc = "", dOut = "";
      for (let i = 0; i <= 120; i++) {
        const t = (i / 120) * winT;
        const phaseT = t % m.T;
        let vcNorm, high;
        if (phaseT < m.tHigh) {
          high = 1;
          const u = phaseT / m.tHigh;
          vcNorm = 1 / 3 + (1 / 3) * ((1 - Math.pow(0.5, u)) / 0.5);
        } else {
          high = 0;
          const u = (phaseT - m.tHigh) / m.tLow;
          vcNorm = (2 / 3) * Math.pow(0.5, u);
        }
        const x = sx0 + (i / 120) * (sx1 - sx0);
        const yV = lerp(syBot, syTop, clamp(vcNorm, 0, 1));
        const yO = lerp(syBot, syTop, high ? 0.92 : 0.06);
        dVc += `${i === 0 ? "M" : "L"}${x.toFixed(1)},${yV.toFixed(1)} `;
        dOut += `${i === 0 ? "M" : "L"}${x.toFixed(1)},${yO.toFixed(1)} `;
      }
      vcPath.setAttribute("d", dVc);
      outPath.setAttribute("d", dOut);

      ctx.status(`555 Astable · f = ${m.freq.toFixed(2)} Hz · Duty = ${m.duty.toFixed(1)}%`, "good");
      addReadout(ctx, [
        ["Frequency", `${m.freq.toFixed(2)} Hz`, "var(--sky)"],
        ["Duty Cycle", `${m.duty.toFixed(1)}%`],
        ["RA / RB", `${state.raK} kΩ / ${state.rbK} kΩ`],
        ["Period T", `${(m.T * 1000).toFixed(0)} ms`],
      ]);
    }

    rafLoop(ctx, (dt) => {
      const m = metrics();
      state.simT = (state.simT + dt) % m.T;
      const on = state.simT < m.tHigh;
      ledDot.setAttribute("fill", on ? "#22c55e" : "#334155");
    });

    renderWaves();
  }

  const U3_CHAPTERS = [
    {
      id: "kirchhoff-loops",
      tier: "hs",
      icon: "🔁",
      title: "Kirchhoff KCL & KVL Puzzles",
      prompt: "Drag V1 and tap mesh resistors so ΣI = 0 at Node A and ΣV = 0 around loops!",
      speech: {
        en: "Change resistors and supply voltage to verify that currents balance at every junction and voltages sum to zero around any closed loop.",
        fr: "Modifie les résistances et la tension pour vérifier les lois des nœuds et des mailles de Kirchhoff.",
        zh: "调节电阻与电源电压，验证节点电流代数和为零以及闭合回路电压降之和为零。",
        yue: "改下電阻同電源電壓，驗證節點電流總和係零，同埋閉合迴路電壓總和係零。",
      },
      biggerIdea: {
        summary: "Kirchhoff's Current Law (KCL) says charge never piles up at a wire junction. Kirchhoff's Voltage Law (KVL) says walking completely around any loop returns you to the exact same potential!",
        formula: "KCL: Σ I_in = Σ I_out   |   KVL: Σ V_loop = 0",
        note: "Try setting V1 = V2 = 6 V and watch how symmetric resistors split or cancel current.",
      },
      mount: (ctx) => mountKirchhoffLoops(wrapCtx(ctx)),
    },
    {
      id: "wheatstone-bridge",
      tier: "hs",
      icon: "⚖️",
      title: "Wheatstone Bridge",
      prompt: "Tap the bridge resistor arms until R1·R4 = R2·R3 and the meter reads 0.00 mA!",
      speech: {
        en: "Balance the four resistor arms so both middle nodes sit at the same voltage and zero current crosses the meter.",
        fr: "Équilibre les quatre résistances du pont pour annuler le courant dans le galvanomètre.",
        zh: "调节电桥四条臂的电阻，使 R1·R4 等于 R2·R3，中间检流计指针归零。",
        yue: "調節電橋四條臂嘅電阻，令 R1·R4 等於 R2·R3，中間電流錶就會指返正零。",
      },
      biggerIdea: {
        summary: "A Wheatstone bridge measures unknown resistance with extreme precision by detecting when Va − Vb = 0. Strain gauges use this exact bridge.",
        formula: "Va = V·R3/(R1+R3)   |   Vb = V·R4/(R2+R4)   |   Balanced: R1·R4 = R2·R3",
        note: "When balanced, zero current flows through the center galvanometer (Ig = 0).",
      },
      mount: (ctx) => mountWheatstoneBridge(wrapCtx(ctx)),
    },
    {
      id: "rc-transient",
      tier: "hs",
      icon: "⏱️",
      title: "RC Charging & Tau",
      prompt: "Flip Charge/Discharge and adjust R & C to watch the τ = RC curve!",
      speech: {
        en: "Capacitors store electric energy on metal plates, charging along an exponential curve set by R times C.",
        fr: "Les condensateurs stockent l'énergie entre deux plaques et se chargent selon la constante de temps R fois C.",
        zh: "电容器把电荷储存在金属极板上，充放电快慢由时间常数 R 乘 C 决定。",
        yue: "電容器喺金屬極板儲起電荷，充電快慢由時間常數 R 乘 C 決定。",
      },
      biggerIdea: {
        summary: "During charging, capacitor voltage climbs exponentially toward V0, reaching 63.2% of V0 after one time constant τ = R·C.",
        formula: "τ = R·C   |   Charge: V(t) = V0(1 − e^(−t/τ))   |   Discharge: V(t) = V0·e^(−t/τ)",
        note: "Larger capacitance or larger resistance slows down how fast the voltage settles.",
      },
      mount: (ctx) => mountRCTransient(wrapCtx(ctx)),
    },
    {
      id: "rl-kickback",
      tier: "hs",
      icon: "⚡",
      title: "RL Inductive Kickback",
      prompt: "Snap open the inductor switch with and without a flyback diode to tame the spike!",
      speech: {
        en: "Inductors hate sudden current drops and whip up a huge voltage spike unless a flyback diode gives current a safe loop.",
        fr: "Une bobine crée une forte surtension à l'ouverture si aucune diode de roue libre ne lui offre un chemin.",
        zh: "电感电流突变时会产生巨大的反电动势高压尖峰，加上续流二极管就能安全钳位。",
        yue: "電感電流突然斷開會產生好高嘅反向電壓尖峰，加粒續流二極管就可以安全保護開關。",
      },
      biggerIdea: {
        summary: "Because magnetic energy ½ L I² cannot vanish instantaneously, snapping open a switch makes dI/dt huge and fires a −180 V arc! A parallel flyback diode gives coil current a gentle path to circulate.",
        formula: "V_L = L · dI/dt   ·   E_mag = ½ L I²",
        note: "Every relay driver and motor controller uses a flyback diode for this exact reason.",
      },
      mount: (ctx) => mountRLKickback(wrapCtx(ctx)),
    },
    {
      id: "rlc-resonance",
      tier: "hs",
      icon: "🌀",
      title: "RLC Resonance & Phasors",
      prompt: "Drag the frequency marker on the Bode plot to cancel L and C reactances!",
      speech: {
        en: "Drag the frequency marker to the resonant dip where inductive and capacitive phasors cancel completely.",
        fr: "Fais glisser le marqueur de fréquence vers la résonance où les phaseurs d'inductance et de capacité s'annulent.",
        zh: "拖动频率标记到谐振谷点，电感与电容的相量刚好大小相等、方向相反并相互抵消。",
        yue: "拖動頻率標記去到諧振谷點，電感同電容嘅相量啱啱好互相抵消。",
      },
      biggerIdea: {
        summary: "In a series RLC circuit driven at ω = 2πf, inductive reactance +jωL opposes capacitive reactance −j/(ωC). At resonance f0 = 1/(2π√LC), impedance reaches its pure-resistance minimum R.",
        formula: "Z(ω) = R + j(ωL − 1/(ωC))   |   f0 = 1 / (2π√(LC))",
        note: "Lower series R produces a narrower, higher-Q resonant notch.",
      },
      mount: (ctx) => mountRLCResonance(wrapCtx(ctx)),
    },
    {
      id: "diode-shockley-knee",
      tier: "hs",
      icon: "📈",
      title: "Shockley Diode I–V Knee",
      prompt: "Drag voltage Vd along the exponential knee and test Silicon, Schottky & LED!",
      speech: {
        en: "Drag along the Shockley diode curve to feel how current explodes exponentially past the turn-on knee.",
        fr: "Fais glisser le point sur la courbe de Shockley pour voir le courant décoller exponentiellement au seuil.",
        zh: "沿着肖克利二极管曲线拖动电压，观察电流在导通拐点之后如何呈指数级陡增。",
        yue: "沿住蕭克利二極管曲線拖動電壓，睇下電流過咗導通門檻之後點樣指數級急升。",
      },
      biggerIdea: {
        summary: "Real diodes don't flip on at one magic cliff—they follow Shockley's exponential law! Different semiconductors have different barrier heights (0.3 V Schottky, 0.7 V Silicon, 2.0 V Green LED).",
        formula: "I_D = I_s (e^(V_D / (n V_T)) − 1),   V_T ≈ 25.85 mV",
        note: "At room temperature, every ~60 mV × n of forward voltage multiplies current by 10×!",
      },
      mount: (ctx) => mountDiodeShockleyKnee(wrapCtx(ctx)),
    },
    {
      id: "bridge-rectifier",
      tier: "hs",
      icon: "🌊",
      title: "Full-Wave Bridge Rectifier",
      prompt: "Switch Half vs Bridge diodes and toggle the smoothing capacitor on AC!",
      speech: {
        en: "Flip negative AC waves upside-down with a four-diode bridge, then smooth the bumps into steady DC with a capacitor.",
        fr: "Redresse l'onde négative avec un pont à quatre diodes, puis lisse les ondulations avec un condensateur.",
        zh: "用四只二极管搭成全波整流桥把负半周翻上来，再加上滤波电容把脉动压平。",
        yue: "用四粒二極管砌成全波整流橋將負半週反轉，再加電容器將波紋拉平變直流電。",
      },
      biggerIdea: {
        summary: "A half-wave diode throws away half the AC cycle. A 4-diode bridge steers both positive and negative half-cycles the same way, doubling ripple frequency and cutting capacitor droop in half!",
        formula: "V_ripple ≈ I_load / (2 · f · C)  (full bridge)",
        note: "Notice the 1.4 V loss across two conducting silicon diodes in the bridge.",
      },
      mount: (ctx) => mountBridgeRectifier(wrapCtx(ctx)),
    },
    {
      id: "opamp-feedback",
      tier: "hs",
      icon: "📐",
      title: "Op-Amp Feedback",
      prompt: "Switch Inverting / Non-Inverting and drag input amplitude to test rail clipping!",
      speech: {
        en: "Negative feedback forces the op-amp inputs to match, setting a crisp gain until the output clips at the power rails.",
        fr: "La contre-réaction fixe le gain de l'amplificateur opérationnel jusqu'à la saturation aux rails d'alimentation.",
        zh: "负反馈使运放正负输入端虚短，电路增益由反馈电阻比决定，超过供电轨时输出会削波饱和。",
        yue: "負反饋令運放兩個輸入端幾乎同電壓，增益由電阻比例決定，過咗供電極限就會削波。",
      },
      biggerIdea: {
        summary: "With negative feedback, an ideal op-amp drives V− ≈ V+ (virtual short). Closed-loop gain depends only on external resistors, bounded by ±12 V supply rails.",
        formula: "Inverting: Av = −Rf/Rin   |   Non-Inverting: Av = 1 + Rf/Rin",
        note: "When |Av·Vin| > 12 V, the output saturates flat at ±12 V.",
      },
      mount: (ctx) => mountOpAmpFeedback(wrapCtx(ctx)),
    },
    {
      id: "timer-555-astable",
      tier: "hs",
      icon: "⏲️",
      title: "555 Astable Oscillator",
      prompt: "Drag RA, RB, and C thresholds to sculpt square-wave frequency and duty cycle!",
      speech: {
        en: "Adjust resistors and capacitance around the 555 timer to watch its capacitor bounce between one-third and two-thirds supply.",
        fr: "Règle les résistances et le condensateur du 555 pour faire osciller la tension entre un tiers et deux tiers de l'alimentation.",
        zh: "调节 555 定时器的电阻与电容，观察电容电压在三分之一与三分之二电源之间往复振荡。",
        yue: "調節 555 計時器嘅電阻同電容，睇下電容電壓點樣喺三分一到三分二電壓之間震盪。",
      },
      biggerIdea: {
        summary: "Inside the famous 555 chip, two comparators flip an SR latch whenever the capacitor hits 2/3 VCC (discharge through RB) or drops to 1/3 VCC (charge through RA + RB).",
        formula: "f = 1.44 / ((RA + 2 RB)·C)   ·   Duty = (RA + RB)/(RA + 2 RB)",
        note: "Because charging passes through RA+RB while discharging uses only RB, duty cycle is always > 50% here.",
      },
      mount: (ctx) => mountTimer555Astable(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("circuits", "u3-kirchhoff-rlc-opamp", U3_CHAPTERS);
})();
