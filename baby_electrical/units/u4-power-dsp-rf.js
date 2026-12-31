/* Unit 4 (Undergraduate): Per-Unit, Symmetrical Components, dq0 Park, Buck-Boost State-Space, SVPWM, Sampling+FFT, SIL, Phased Array & Bode (9 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyElectricalKit;
  const { clamp, fmt, safeDiv, addReadout, ctrlRow, rafLoop, moveHandle, svgBtn, wrapCtx, C, CS } = K;

  // 4.1 Per-Unit Grid Power Flow
  function mountPerUnitPowerFlow(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Per-unit two-bus power flow across transformer", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { deltaDeg: 22, sBaseMva: 100, tapRatio: 1.0 };
    const xOhms = 24.2; // line reactance in 138 kV zone
    const vBaseHv = 138; // kV

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    // Two-zone diagram (13.8 kV Gen -> Step-up TX -> 138 kV Line -> Load Bus)
    ctx.shape(svg, "rect", { x: 34, y: 54, width: 170, height: 118, rx: 14, fill: "#1e293b", stroke: "#38bdf8", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 119, y: 82, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#38bdf8", text: "Zone 1: 13.8 kV" });
    ctx.shape(svg, "text", { x: 119, y: 112, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#f8fafc", text: "Gen Bus 1 (1.02 pu)" });
    const genAngTxt = ctx.shape(svg, "text", { x: 119, y: 144, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#facc15", text: "δ = 22.0°" });

    ctx.shape(svg, "rect", { x: 245, y: 74, width: 150, height: 78, rx: 14, fill: "#1e293b", stroke: "#facc15", "stroke-width": 2 });
    const puZTxt = ctx.shape(svg, "text", { x: 320, y: 108, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#fde047", text: "X_pu = 0.127 pu" });
    const baseTxt = ctx.shape(svg, "text", { x: 320, y: 132, "text-anchor": "middle", "font-size": 11.5, "font-weight": 700, fill: "#cbd5e1", text: "S_base = 100 MVA" });

    ctx.shape(svg, "rect", { x: 436, y: 54, width: 170, height: 118, rx: 14, fill: "#1e293b", stroke: "#4ade80", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 521, y: 82, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#4ade80", text: "Zone 2: 138 kV" });
    ctx.shape(svg, "text", { x: 521, y: 112, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#f8fafc", text: "Grid Bus 2 (1.00 pu)" });
    const flowMwTxt = ctx.shape(svg, "text", { x: 521, y: 144, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#4ade80", text: "P = 300 MW" });

    // Bottom P(delta) sine curve
    const gx0 = 70, gx1 = 570, gy0 = 205, gy1 = 345;
    ctx.shape(svg, "line", { x1: gx0, y1: gy1, x2: gx1, y2: gy1, stroke: "#475569", "stroke-width": 2 });
    const pPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.2 });

    const dToX = (d) => gx0 + (d / 90) * (gx1 - gx0);
    const xToD = (px) => clamp(((px - gx0) / (gx1 - gx0)) * 90, 2, 88);
    const dHandle = ctx.handle(svg, dToX(state.deltaDeg), 260, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "δ",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.deltaDeg = xToD(px);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 50, label: "S_base = 50 MVA" },
          { value: 100, label: "100 MVA" },
          { value: 200, label: "200 MVA" },
        ],
        state.sBaseMva,
        (v) => {
          state.sBaseMva = Number(v);
          render();
        },
      ),
    ]);

    function render() {
      const zBaseHv = (vBaseHv * vBaseHv) / state.sBaseMva; // ohms
      const xPu = xOhms / zBaseHv;
      const pMaxPu = (1.02 * 1.0) / Math.max(0.01, xPu);
      const pPu = pMaxPu * Math.sin((state.deltaDeg * Math.PI) / 180);
      const pMw = pPu * state.sBaseMva; // physical MW stays invariant!

      let d = "";
      for (let i = 0; i <= 60; i++) {
        const ang = (i / 60) * 90;
        const valMw = (1.02 * state.sBaseMva * (1 / xPu)) * Math.sin((ang * Math.PI) / 180);
        const px = dToX(ang);
        const py = gy1 - clamp(valMw / 900, 0, 1) * (gy1 - gy0);
        d += (i === 0 ? "M " : " L ") + `${fmt(px, 1)} ${fmt(py, 1)}`;
      }
      pPath.setAttribute("d", d);

      const hx = dToX(state.deltaDeg);
      const hy = gy1 - clamp(pMw / 900, 0, 1) * (gy1 - gy0);
      moveHandle(dHandle, hx, hy);

      genAngTxt.textContent = `δ = ${fmt(state.deltaDeg, 1)}°`;
      puZTxt.textContent = `X_pu = ${fmt(xPu, 3)} pu`;
      baseTxt.textContent = `Z_base = ${fmt(zBaseHv, 1)} Ω`;
      flowMwTxt.textContent = `P = ${fmt(pMw, 1)} MW (${fmt(pPu, 2)} pu)`;

      ctx.status(`Changing S_base scales X_pu & P_pu, yet physical power P = ${fmt(pMw, 1)} MW stays invariant!`, "good");
      addReadout(ctx, [
        ["Base Impedance", `${fmt(zBaseHv, 1)} Ω (@ 138 kV)`],
        ["Reactance X_pu", `${fmt(xPu, 3)} pu`],
        ["Per-Unit Power", `${fmt(pPu, 2)} pu`],
        ["Physical Power", `${fmt(pMw, 1)} MW (Invariant ✓)`, "var(--el-svg-green)"],
      ]);
    }
    render();
  }

  // 4.2 Symmetrical Components (0/+/− Fault Analysis)
  function mountSymmetricalComponents(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Fortescue symmetrical components 0/+/-", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { fault: "SLG", zf: 0.15 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

    const panels = [
      { cx: 145, cy: 205, title: "Phase Currents (Ia, Ib, Ic)" },
      { cx: 345, cy: 205, title: "Positive (+1) & Negative (−2)" },
      { cx: 525, cy: 205, title: "Zero Sequence (I₀)" },
    ];
    panels.forEach((p) => {
      ctx.shape(svg, "circle", { cx: p.cx, cy: p.cy, r: 72, fill: "#1e293b", stroke: "#334155", "stroke-width": 1.6 });
      ctx.shape(svg, "text", { x: p.cx, y: 102, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: p.title });
    });

    const abcVecs = ["#ef4444", "#f59e0b", "#38bdf8"].map((c) =>
      ctx.shape(svg, "line", { x1: 145, y1: 205, x2: 145, y2: 205, stroke: c, "stroke-width": 4.2, "stroke-linecap": "round" }),
    );
    const seq1Vec = ctx.shape(svg, "line", { x1: 345, y1: 205, x2: 345, y2: 205, stroke: "#4ade80", "stroke-width": 4.5, "stroke-linecap": "round" });
    const seq2Vec = ctx.shape(svg, "line", { x1: 345, y1: 205, x2: 345, y2: 205, stroke: "#c084fc", "stroke-width": 4.5, "stroke-linecap": "round" });
    const seq0Vec = ctx.shape(svg, "line", { x1: 525, y1: 205, x2: 525, y2: 205, stroke: "#facc15", "stroke-width": 4.5, "stroke-linecap": "round" });

    // Zf fault impedance handle along bottom bar
    ctx.shape(svg, "line", { x1: 130, y1: 332, x2: 510, y2: 332, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const zToX = (z) => 130 + (z / 0.6) * 380;
    const xToZ = (px) => clamp(((px - 130) / 380) * 0.6, 0, 0.6);
    const zHandle = ctx.handle(svg, zToX(state.zf), 332, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "Zf",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.zf = xToZ(px);
          render();
        },
      },
    });
    const zTxt = ctx.shape(svg, "text", { x: 320, y: 364, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#fde047", text: "Fault Zf = 0.15 pu" });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "BAL", label: "Balanced 3Φ" },
          { value: "SLG", label: "SLG (A-Gnd)" },
          { value: "LL", label: "LL (B-C)" },
          { value: "DLG", label: "DLG (B-C-G)" },
        ],
        state.fault,
        (v) => {
          state.fault = v;
          render();
        },
      ),
    ]);

    function render() {
      moveHandle(zHandle, zToX(state.zf), 332);
      zTxt.textContent = `Fault Impedance Z_f = ${fmt(state.zf, 2)} pu`;

      // Sequence network currents (Z1=0.2, Z2=0.2, Z0=0.15)
      const Z1 = 0.2, Z2 = 0.2, Z0 = 0.15;
      let i0 = 0, i1 = 0, i2 = 0;
      if (state.fault === "BAL") {
        i1 = 1 / (Z1 + state.zf + 0.25);
        i2 = 0;
        i0 = 0;
      } else if (state.fault === "SLG") {
        const iSeq = 1 / (Z1 + Z2 + Z0 + 3 * state.zf);
        i0 = iSeq;
        i1 = iSeq;
        i2 = iSeq;
      } else if (state.fault === "LL") {
        i1 = 1 / (Z1 + Z2 + state.zf);
        i2 = -i1;
        i0 = 0;
      } else {
        const zPar = ((Z2 + state.zf) * (Z0 + 3 * state.zf)) / Math.max(1e-4, Z2 + Z0 + 4 * state.zf);
        i1 = 1 / (Z1 + zPar);
        i2 = -i1 * ((Z0 + 3 * state.zf) / (Z2 + Z0 + 4 * state.zf));
        i0 = -i1 * ((Z2 + state.zf) / (Z2 + Z0 + 4 * state.zf));
      }

      // Compute Ia, Ib, Ic complex coordinates (a = 1∠120°)
      const aRe = -0.5, aIm = Math.sqrt(3) / 2;
      const a2Re = -0.5, a2Im = -Math.sqrt(3) / 2;
      const Ia = { re: i0 + i1 + i2, im: 0 };
      const Ib = { re: i0 + a2Re * i1 + aRe * i2, im: a2Im * i1 + aIm * i2 };
      const Ic = { re: i0 + aRe * i1 + a2Re * i2, im: aIm * i1 + a2Im * i2 };
      const sc = 18;
      [Ia, Ib, Ic].forEach((ph, idx) => {
        abcVecs[idx].setAttribute("x2", fmt(145 + clamp(ph.re * sc, -66, 66), 1));
        abcVecs[idx].setAttribute("y2", fmt(205 - clamp(ph.im * sc, -66, 66), 1));
      });
      seq1Vec.setAttribute("x2", fmt(345 + clamp(i1 * 24, -66, 66), 1));
      seq1Vec.setAttribute("y2", "205");
      seq2Vec.setAttribute("x2", fmt(345 + clamp(i2 * 24, -66, 66), 1));
      seq2Vec.setAttribute("y2", "195");
      seq0Vec.setAttribute("x2", fmt(525 + clamp(i0 * 24, -66, 66), 1));
      seq0Vec.setAttribute("y2", "205");

      const iFaultMax = Math.max(Math.hypot(Ia.re, Ia.im), Math.hypot(Ib.re, Ib.im), Math.hypot(Ic.re, Ic.im));
      ctx.status(`${state.fault} Fault · Max Phase |I| = ${fmt(iFaultMax, 2)} pu · I₀ = ${fmt(Math.abs(i0), 2)} pu`, state.fault === "BAL" ? "good" : "warn");
      addReadout(ctx, [
        ["Fault Type", state.fault],
        ["|I₁| (+ Seq)", fmt(Math.abs(i1), 2) + " pu"],
        ["|I₂| (− Seq)", fmt(Math.abs(i2), 2) + " pu"],
        ["|I₀| (0 Seq)", fmt(Math.abs(i0), 2) + " pu", Math.abs(i0) > 0.1 ? "var(--el-svg-amber)" : "var(--el-svg-green)"],
      ]);
    }
    render();
  }

  // 4.3 Synchronous Machine dq0 Park Transform
  function mountDq0Park(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Park dq0 transform from spinning abc to DC dq", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { deltaDeg: 35, amp: 1.0, theta: 0, running: true };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

    // Left: Rotor dq rotating frame + stator space vector
    const cx = 180, cy = 205, R = 110;
    ctx.shape(svg, "circle", { cx, cy, r: R, fill: "#1e293b", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: cx, y: 54, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#f8fafc", text: "Spinning Rotor (d, q) & Stator I_s" });
    const dAxis = ctx.shape(svg, "line", { x1: cx, y1: cy, x2: cx + 90, y2: cy, stroke: "#38bdf8", "stroke-width": 3 });
    const qAxis = ctx.shape(svg, "line", { x1: cx, y1: cy, x2: cx, y2: cy - 90, stroke: "#4ade80", "stroke-width": 3 });
    const iVec = ctx.shape(svg, "line", { x1: cx, y1: cy, x2: cx + 70, y2: cy - 50, stroke: "#facc15", "stroke-width": 5, "stroke-linecap": "round" });

    // Right top: 3-phase AC waveforms; Right bottom: Constant DC id, iq!
    ctx.shape(svg, "rect", { x: 325, y: 42, width: 280, height: 150, rx: 14, fill: "#1e293b", stroke: "#334155", "stroke-width": 1.8 });
    ctx.shape(svg, "text", { x: 465, y: 62, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "Stator AC Currents (ia, ib, ic)" });
    const abcPaths = ["#ef4444", "#f59e0b", "#38bdf8"].map((c) =>
      ctx.shape(svg, "path", { d: "", fill: "none", stroke: c, "stroke-width": 2.4 }),
    );

    ctx.shape(svg, "rect", { x: 325, y: 208, width: 280, height: 150, rx: 14, fill: "#1e293b", stroke: "#334155", "stroke-width": 1.8 });
    ctx.shape(svg, "text", { x: 465, y: 228, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "Park Transform: Steady DC (id, iq)" });
    const idBar = ctx.shape(svg, "line", { x1: 345, y1: 285, x2: 585, y2: 285, stroke: "#38bdf8", "stroke-width": 4 });
    const iqBar = ctx.shape(svg, "line", { x1: 345, y1: 255, x2: 585, y2: 255, stroke: "#4ade80", "stroke-width": 4 });

    // Load torque angle handle on left circle
    const angHandle = ctx.handle(svg, cx + 80, cy - 40, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "δ",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          const worldAng = Math.atan2(cy - py, px - cx);
          state.deltaDeg = clamp((((worldAng - state.theta) * 180) / Math.PI + 360) % 360, 0, 120);
          state.amp = clamp(Math.hypot(px - cx, py - cy) / 90, 0.3, 1.1);
        },
      },
    });

    const btnRun = ctx.btn("Pause Spin", () => {
      state.running = !state.running;
      btnRun.textContent = state.running ? "Pause Spin" : "Spin Rotor";
      ctx.sfx.pop();
    });
    ctrlRow(ctx, [
      btnRun,
      ctx.btn("Max Torque (δ = 90°)", () => {
        state.deltaDeg = 90;
        state.amp = 1.0;
        ctx.sfx.chime();
      }, { primary: true }),
    ]);

    rafLoop(ctx, (dt) => {
      if (state.running) state.theta = (state.theta + dt * 1.8) % (Math.PI * 2);
      const dRad = (state.deltaDeg * Math.PI) / 180;
      const vecAng = state.theta + dRad;

      dAxis.setAttribute("x2", fmt(cx + Math.cos(state.theta) * 95, 1));
      dAxis.setAttribute("y2", fmt(cy - Math.sin(state.theta) * 95, 1));
      qAxis.setAttribute("x2", fmt(cx + Math.cos(state.theta + Math.PI / 2) * 95, 1));
      qAxis.setAttribute("y2", fmt(cy - Math.sin(state.theta + Math.PI / 2) * 95, 1));

      const vx = cx + Math.cos(vecAng) * state.amp * 90;
      const vy = cy - Math.sin(vecAng) * state.amp * 90;
      iVec.setAttribute("x2", fmt(vx, 1));
      iVec.setAttribute("y2", fmt(vy, 1));
      moveHandle(angHandle, vx, vy);

      // Stator AC waves
      for (let k = 0; k < 3; k++) {
        let d = "";
        for (let s = 0; s <= 50; s++) {
          const u = s / 50;
          const x = 340 + u * 250;
          const y = 122 - state.amp * Math.cos(vecAng + u * Math.PI * 2 - (k * 2 * Math.PI) / 3) * 44;
          d += (s === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(y, 1)}`;
        }
        abcPaths[k].setAttribute("d", d);
      }

      const id = state.amp * Math.cos(dRad);
      const iq = state.amp * Math.sin(dRad);
      const yId = 295 - id * 45;
      const yIq = 295 - iq * 45;
      idBar.setAttribute("y1", fmt(yId, 1));
      idBar.setAttribute("y2", fmt(yId, 1));
      iqBar.setAttribute("y1", fmt(yIq, 1));
      iqBar.setAttribute("y2", fmt(yIq, 1));

      ctx.status(`Park dq0 freezes spinning 3-phase AC into steady DC: id = ${fmt(id, 2)}, iq = ${fmt(iq, 2)} pu`, "good");
      addReadout(ctx, [
        ["Flux Axis id", fmt(id, 2) + " pu"],
        ["Torque Axis iq", fmt(iq, 2) + " pu", "var(--el-svg-green)"],
        ["Angle δ", fmt(state.deltaDeg, 0) + "°"],
      ]);
    });
  }

  // 4.4 (Preserved) Buck / Boost PWM & Average State-Space
  function mountBuckBoostPwm(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Buck and Boost PWM converter", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { mode: "buck", duty: 0.5 };
    const Vin = 12.0;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 32, y: 34, width: 576, height: 112, rx: 16, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 54, y: 66, width: 72, height: 48, rx: 10, fill: "#fef3c7", stroke: "#d97706", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 90, y: 95, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#0f172a", text: "12 V In" });
    ctx.shape(svg, "line", { x1: 126, y1: 90, x2: 472, y2: 90, stroke: "#d97706", "stroke-width": 4 });
    const swBox = ctx.shape(svg, "rect", { x: 188, y: 68, width: 88, height: 44, rx: 10, fill: "#e0f2fe", stroke: "#0284c7", "stroke-width": 2.2 });
    const swLbl = ctx.shape(svg, "text", { x: 232, y: 94, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a", text: "MOSFET" });
    ctx.shape(svg, "rect", { x: 318, y: 72, width: 92, height: 36, rx: 10, fill: "#ede9fe", stroke: "#7c3aed", "stroke-width": 2.2 });
    ctx.shape(svg, "text", { x: 364, y: 94, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#0f172a", text: "Inductor L" });
    ctx.shape(svg, "rect", { x: 472, y: 60, width: 112, height: 60, rx: 12, fill: "#dcfce7", stroke: "#16a34a", "stroke-width": 2.5 });
    const voutTxt = ctx.shape(svg, "text", { x: 528, y: 96, "text-anchor": "middle", "font-size": 18, "font-weight": 900, fill: "#0f172a", text: "6.0 V" });

    const gx0 = 64, gx1 = 584;
    ctx.shape(svg, "rect", { x: 32, y: 160, width: 576, height: 206, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 52, y: 184, "font-size": 12, "font-weight": 800, fill: "#38bdf8", text: "PWM Gate Pulse (Drag Duty Handle D)" });
    ctx.shape(svg, "text", { x: 52, y: 274, "font-size": 12, "font-weight": 800, fill: "#facc15", text: "Inductor Current Ripple I_L(t)" });
    const pwmPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.5 });
    const ilPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#facc15", "stroke-width": 3.2 });
    const ssNote = ctx.shape(svg, "text", { x: 574, y: 184, "text-anchor": "end", "font-size": 11, "font-weight": 700, fill: "#cbd5e1", text: "State-Space Avg" });

    const periodW = (gx1 - gx0) / 2;
    const dutyHandle = ctx.handle(svg, gx0 + state.duty * periodW, 218, {
      color: "#38bdf8",
      r: 12,
      hitR: 26,
      pulse: true,
      onDrag: {
        onMove(px) {
          state.duty = clamp((px - gx0) / periodW, 0.15, 0.85);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "buck", label: "Buck (Step-Down)" },
          { value: "boost", label: "Boost (Step-Up)" },
        ],
        state.mode,
        (v) => {
          state.mode = v;
          render();
        },
      ),
      ctx.btn("Duty D = 50%", () => {
        state.duty = 0.5;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      const D = state.duty;
      const vout = state.mode === "buck" ? D * Vin : Vin / (1 - D);
      const iLoad = vout / 12;
      const ripple = state.mode === "buck" ? (Vin - vout) * D * 0.45 : Vin * D * 0.45;
      const iAvg = state.mode === "buck" ? iLoad : iLoad / (1 - D);
      const poleGain = state.mode === "buck" ? "ω_n = 1/√(LC)" : `ω_n = (1−D)/√(LC) (${fmt(1 - D, 2)})`;

      voutTxt.textContent = fmt(vout, 1) + " V";
      swLbl.textContent = state.mode === "buck" ? "Buck SW" : "Boost SW";
      swBox.setAttribute("fill", state.mode === "buck" ? "#e0f2fe" : "#ffedd5");
      ssNote.textContent = `A_avg: ${poleGain}`;

      const hiY = 196, loY = 242;
      let dPwm = `M ${gx0} ${loY} L ${gx0} ${hiY}`;
      for (let c = 0; c < 2; c++) {
        const sx = gx0 + c * periodW;
        const ex = sx + D * periodW;
        const nx = sx + periodW;
        dPwm += ` L ${fmt(ex, 1)} ${hiY} L ${fmt(ex, 1)} ${loY} L ${fmt(nx, 1)} ${loY}`;
        if (c === 0) dPwm += ` L ${fmt(nx, 1)} ${hiY}`;
      }
      pwmPath.setAttribute("d", dPwm);

      const iMidY = 318;
      const ampPx = clamp(ripple * 18, 6, 36);
      let dIl = `M ${gx0} ${fmt(iMidY + ampPx, 1)}`;
      for (let c = 0; c < 2; c++) {
        const sx = gx0 + c * periodW;
        const ex = sx + D * periodW;
        const nx = sx + periodW;
        dIl += ` L ${fmt(ex, 1)} ${fmt(iMidY - ampPx, 1)} L ${fmt(nx, 1)} ${fmt(iMidY + ampPx, 1)}`;
      }
      ilPath.setAttribute("d", dIl);
      moveHandle(dutyHandle, gx0 + D * periodW, 219);

      ctx.status(`${state.mode.toUpperCase()} · Duty D = ${fmt(D * 100, 0)}% · Vout = ${fmt(vout, 2)} V`, "good");
      addReadout(ctx, [
        ["Topology", state.mode === "buck" ? "Buck (D·Vin)" : "Boost (Vin/(1−D))"],
        ["Duty Cycle D", fmt(D * 100, 0) + "%"],
        ["Output Vout", fmt(vout, 2) + " V", "var(--el-svg-green)"],
        ["Avg / Ripple I_L", `${fmt(iAvg, 2)} A / ±${fmt(ripple, 2)} A`],
      ]);
    }
    render();
  }

  // 4.5 Space-Vector PWM (SVPWM) Inverter Hexagon
  function mountSvpwmHexagon(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Space-Vector PWM 6-sector inverter hexagon", "0 0 640 400");
    ctx.stage.append(svg);

    const cx = 215, cy = 200, R = 148;
    const state = { vx: 80, vy: 50 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

    // Hexagon & Inscribed Circle (linear limit = R * sqrt(3)/2)
    const hexPts = [];
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      const hx = cx + Math.cos(a) * R;
      const hy = cy - Math.sin(a) * R;
      hexPts.push(`${fmt(hx, 1)},${fmt(hy, 1)}`);
      ctx.shape(svg, "line", { x1: cx, y1: cy, x2: fmt(hx, 1), y2: fmt(hy, 1), stroke: "#334155", "stroke-width": 1.6 });
      ctx.shape(svg, "text", { x: fmt(cx + Math.cos(a) * (R + 18), 1), y: fmt(cy - Math.sin(a) * (R + 18) + 4, 1), "text-anchor": "middle", "font-size": 11, "font-weight": 800, fill: "#cbd5e1", text: `V${k + 1}` });
    }
    ctx.shape(svg, "polygon", { points: hexPts.join(" "), fill: "rgba(56, 189, 248, 0.08)", stroke: "#38bdf8", "stroke-width": 2.8 });
    ctx.shape(svg, "circle", { cx, cy, r: fmt(R * Math.sqrt(3) * 0.5, 1), fill: "none", stroke: "#4ade80", "stroke-width": 2, "stroke-dasharray": "5 4" });

    const vVec = ctx.shape(svg, "line", { x1: cx, y1: cy, x2: cx + 80, y2: cy - 50, stroke: "#facc15", "stroke-width": 4.5, "stroke-linecap": "round" });

    // Right panel: Dwell times T1, T2, T0 bars
    ctx.shape(svg, "rect", { x: 405, y: 48, width: 198, height: 304, rx: 16, fill: "#1e293b", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 504, y: 78, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#f8fafc", text: "SVPWM Dwell Times" });
    const barSpecs = [
      { y: 120, color: "#38bdf8", name: "T₁" },
      { y: 195, color: "#4ade80", name: "T₂" },
      { y: 270, color: "#94a3b8", name: "T₀" },
    ].map((b) => {
      ctx.shape(svg, "rect", { x: 428, y: b.y, width: 152, height: 22, rx: 6, fill: "#0f172a" });
      const fill = ctx.shape(svg, "rect", { x: 428, y: b.y, width: 60, height: 22, rx: 6, fill: b.color });
      const lbl = ctx.shape(svg, "text", { x: 428, y: b.y - 8, "font-size": 12, "font-weight": 800, fill: "#f8fafc", text: b.name });
      return { fill, lbl, name: b.name };
    });

    const vHandle = ctx.handle(svg, cx + state.vx, cy - state.vy, {
      color: "#facc15",
      r: 12,
      hitR: 26,
      label: "V*",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          let dx = px - cx;
          let dy = cy - py;
          const r = Math.hypot(dx, dy);
          if (r > R) {
            dx = (dx / r) * R;
            dy = (dy / r) * R;
          }
          state.vx = dx;
          state.vy = dy;
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Max Linear Circle (m = 0.866)", () => {
        const rLin = R * Math.sqrt(3) * 0.5;
        state.vx = rLin * Math.cos(Math.PI / 6);
        state.vy = rLin * Math.sin(Math.PI / 6);
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Step +60° Sector", () => {
        const ang = Math.atan2(state.vy, state.vx) + Math.PI / 3;
        const mag = Math.hypot(state.vx, state.vy);
        state.vx = Math.cos(ang) * mag;
        state.vy = Math.sin(ang) * mag;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      const mag = Math.hypot(state.vx, state.vy);
      let ang = (Math.atan2(state.vy, state.vx) * 180) / Math.PI;
      if (ang < 0) ang += 360;
      const sector = clamp(Math.floor(ang / 60) + 1, 1, 6);
      const alpha = ((ang % 60) * Math.PI) / 180;
      const m = mag / R; // 0..1 (linear inscribed limit sqrt(3)/2 = 0.866)
      const t1 = clamp((2 / Math.sqrt(3)) * m * Math.sin(Math.PI / 3 - alpha), 0, 1);
      const t2 = clamp((2 / Math.sqrt(3)) * m * Math.sin(alpha), 0, 1);
      const sumT = t1 + t2;
      const t1n = sumT > 1 ? t1 / sumT : t1;
      const t2n = sumT > 1 ? t2 / sumT : t2;
      const t0 = Math.max(0, 1 - t1n - t2n);

      vVec.setAttribute("x2", fmt(cx + state.vx, 1));
      vVec.setAttribute("y2", fmt(cy - state.vy, 1));
      moveHandle(vHandle, cx + state.vx, cy - state.vy);

      [t1n, t2n, t0].forEach((val, idx) => {
        barSpecs[idx].fill.setAttribute("width", fmt(Math.max(4, val * 152), 1));
        barSpecs[idx].lbl.textContent = `${barSpecs[idx].name} = ${fmt(val * 100, 1)}%`;
      });

      const overmod = mag > R * Math.sqrt(3) * 0.5 + 1;
      ctx.status(
        overmod ? `⚠️ Sector ${sector} Overmodulation! T₀ clipped to 0%` : `✅ Sector ${sector} · Linear SVPWM · T₁=${fmt(t1n * 100, 0)}%, T₂=${fmt(t2n * 100, 0)}%, T₀=${fmt(t0 * 100, 0)}%`,
        overmod ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Active Sector", `Sector ${sector} (V${sector}, V${(sector % 6) + 1})`],
        ["Modulation Index", fmt(m, 3) + (overmod ? " (Overmod)" : " (Linear ✓)")],
        ["Dwell T₁ / T₂ / T₀", `${fmt(t1n * 100, 0)}% / ${fmt(t2n * 100, 0)}% / ${fmt(t0 * 100, 0)}%`],
      ]);
    }
    render();
  }

  // 4.6 Sampling Theorem, Aliasing & Windowed FFT (uses StemEngines.circuits.fftRadix2)
  function mountSamplingFft(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Nyquist sampling aliasing and fftRadix2 windowing", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { fSig: 5.5, fs: 16, win: "hann" };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

    // Top: Time-domain continuous vs sampled + alias reconstruction
    ctx.shape(svg, "rect", { x: 34, y: 32, width: 572, height: 158, rx: 14, fill: "#1e293b", stroke: "#334155", "stroke-width": 1.6 });
    ctx.shape(svg, "text", { x: 48, y: 52, "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "True Signal (Blue) vs Sampled & Alias (Gold)" });
    const truePath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 2.4 });
    const aliasPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#facc15", "stroke-width": 2.6, "stroke-dasharray": "5 4" });
    const dotsLayer = ctx.shape(svg, "g", {});

    // Bottom: fftRadix2 Spectrum
    ctx.shape(svg, "rect", { x: 34, y: 204, width: 572, height: 162, rx: 14, fill: "#1e293b", stroke: "#334155", "stroke-width": 1.6 });
    ctx.shape(svg, "text", { x: 48, y: 224, "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "64-pt Radix-2 FFT Magnitude Spectrum (dB / Linear)" });
    const fftLayer = ctx.shape(svg, "g", {});

    const fToX = (f) => 60 + ((f - 1) / 19) * 520;
    const xToF = (px) => clamp(1 + ((px - 60) / 520) * 19, 1, 20);
    const fHandle = ctx.handle(svg, fToX(state.fSig), 174, {
      color: "#38bdf8",
      r: 11,
      hitR: 25,
      label: "f",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.fSig = xToF(px);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "rect", label: "Rect Window" },
          { value: "hann", label: "Hann Window" },
          { value: "hamm", label: "Hamming" },
        ],
        state.win,
        (v) => {
          state.win = v;
          render();
        },
      ),
      ctx.chipGroup(
        [
          { value: 10, label: "fs = 10 Hz" },
          { value: 16, label: "fs = 16 Hz" },
          { value: 32, label: "fs = 32 Hz" },
        ],
        state.fs,
        (v) => {
          state.fs = Number(v);
          render();
        },
      ),
    ]);

    function render() {
      moveHandle(fHandle, fToX(state.fSig), 174);
      const tx0 = 56, tx1 = 584, tyMid = 114, tDur = 1.0;

      // True wave
      let dTrue = "";
      for (let i = 0; i <= 140; i++) {
        const t = (i / 140) * tDur;
        const x = tx0 + (t / tDur) * (tx1 - tx0);
        const y = tyMid - Math.sin(2 * Math.PI * state.fSig * t) * 44;
        dTrue += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(y, 1)}`;
      }
      truePath.setAttribute("d", dTrue);

      // Apparent alias frequency in [0, fs/2]
      const mod = ((state.fSig % state.fs) + state.fs) % state.fs;
      const fAlias = mod <= state.fs / 2 ? mod : state.fs - mod;
      const signFlip = mod > state.fs / 2 ? -1 : 1;
      let dAlias = "";
      for (let i = 0; i <= 140; i++) {
        const t = (i / 140) * tDur;
        const x = tx0 + (t / tDur) * (tx1 - tx0);
        const y = tyMid - signFlip * Math.sin(2 * Math.PI * fAlias * t) * 44;
        dAlias += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(y, 1)}`;
      }
      aliasPath.setAttribute("d", dAlias);

      // Sample points
      dotsLayer.replaceChildren();
      const nSamp = Math.max(4, Math.floor(state.fs * tDur));
      for (let n = 0; n <= nSamp; n++) {
        const t = n / state.fs;
        const x = tx0 + (t / tDur) * (tx1 - tx0);
        const y = tyMid - Math.sin(2 * Math.PI * state.fSig * t) * 44;
        ctx.shape(dotsLayer, "circle", { cx: fmt(x, 1), cy: fmt(y, 1), r: 4.5, fill: "#facc15", stroke: "#0f172a", "stroke-width": 1.2 });
      }

      // 64-pt windowed fftRadix2 at current fs
      const N = 64;
      const samples = new Array(N);
      for (let n = 0; n < N; n++) {
        const w =
          state.win === "hann"
            ? 0.5 * (1 - Math.cos((2 * Math.PI * n) / (N - 1)))
            : state.win === "hamm"
              ? 0.54 - 0.46 * Math.cos((2 * Math.PI * n) / (N - 1))
              : 1.0;
        samples[n] = w * Math.sin((2 * Math.PI * state.fSig * n) / state.fs);
      }
      const spec = CS.fftRadix2 ? CS.fftRadix2(samples) : { mag: new Array(N).fill(0) };
      fftLayer.replaceChildren();
      const half = N / 2;
      const bx0 = 56, bw = (528 / half) * 0.78;
      let maxMag = 1e-6;
      for (let k = 0; k < half; k++) maxMag = Math.max(maxMag, spec.mag[k]);
      for (let k = 0; k < half; k++) {
        const norm = clamp(spec.mag[k] / maxMag, 0, 1);
        const bh = Math.max(2, norm * 105);
        const x = bx0 + (k / half) * 528;
        ctx.shape(fftLayer, "rect", {
          x: fmt(x, 1),
          y: fmt(346 - bh, 1),
          width: fmt(bw, 1),
          height: fmt(bh, 1),
          rx: 2,
          fill: norm > 0.6 ? "#4ade80" : "#38bdf8",
        });
      }

      const aliased = state.fSig > state.fs / 2;
      ctx.status(
        aliased
          ? `⚠️ ALIASING! f_sig=${fmt(state.fSig, 1)} Hz > Nyquist (${state.fs / 2} Hz) folds to ${fmt(fAlias, 1)} Hz!`
          : `✅ Nyquist OK (f_sig=${fmt(state.fSig, 1)} Hz ≤ ${state.fs / 2} Hz) · Window: ${state.win}`,
        aliased ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Signal f_sig", fmt(state.fSig, 1) + " Hz"],
        ["Nyquist f_s/2", fmt(state.fs / 2, 1) + " Hz"],
        ["Apparent Alias", fmt(fAlias, 1) + " Hz", aliased ? "var(--el-svg-coral)" : "var(--el-svg-green)"],
        ["FFT Window", state.win.toUpperCase()],
      ]);
    }
    render();
  }

  // 4.7 Transmission Line Surge Impedance Loading (SIL)
  function mountTransmissionSil(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Transmission line surge impedance loading profile", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { loadMw: 320, lenKm: 250 }; // 345 kV line, Zc=300 Ω => SIL = 345^2/300 = 397 MW
    const silMw = (345 * 345) / 300;
    const gx0 = 72, gx1 = 576, gy0 = 72, gy1 = 315;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 46, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#f8fafc", text: "345 kV Line Voltage Profile |V(x)| (SIL = 397 MW)" });
    ctx.shape(svg, "line", { x1: gx0, y1: 193, x2: gx1, y2: 193, stroke: "#475569", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
    ctx.shape(svg, "text", { x: 64, y: 197, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "#cbd5e1", text: "1.00" });

    const profPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 4 });

    const pToY = (mw) => clamp(315 - (mw / 750) * 230, 75, 315);
    const yToP = (py) => clamp(((315 - py) / 230) * 750, 20, 720);
    const pHandle = ctx.handle(svg, gx1 - 12, pToY(state.loadMw), {
      color: "#facc15",
      r: 13,
      hitR: 26,
      label: "P",
      pulse: true,
      onDrag: {
        onMove(_, py) {
          state.loadMw = yToP(py);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Match SIL (397 MW Flat)", () => {
        state.loadMw = silMw;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.chipGroup(
        [
          { value: 120, label: "120 km" },
          { value: 250, label: "250 km" },
          { value: 400, label: "400 km" },
        ],
        state.lenKm,
        (v) => {
          state.lenKm = Number(v);
          render();
        },
      ),
    ]);

    function render() {
      const ratio = state.loadMw / silMw;
      const betaPerKm = 0.00126; // rad/km at 60 Hz
      let d = "";
      let vEnd = 1.0;
      for (let i = 0; i <= 50; i++) {
        const u = i / 50;
        const th = betaPerKm * state.lenKm * u;
        // Lossless line approx: V(x)/V_s ≈ cos(th) - j*(P/SIL)*sin(th) => mag = sqrt(cos^2 + (1/ratio?))
        // Receiving end drop when P>SIL, Ferranti rise when P<SIL:
        const vMag = clamp(1.0 + (1 - ratio) * 0.16 * (1 - Math.cos(th)) * 4.5, 0.72, 1.24);
        if (i === 50) vEnd = vMag;
        const px = gx0 + u * (gx1 - gx0);
        const py = 193 - (vMag - 1.0) * 420;
        d += (i === 0 ? "M " : " L ") + `${fmt(px, 1)} ${fmt(clamp(py, gy0, gy1), 1)}`;
      }
      profPath.setAttribute("d", d);
      profPath.setAttribute("stroke", Math.abs(vEnd - 1) < 0.02 ? "#4ade80" : vEnd > 1.05 ? "#facc15" : "#f87171");
      moveHandle(pHandle, gx1 - 12, pToY(state.loadMw));

      const regime = Math.abs(state.loadMw - silMw) < 20 ? "Flat SIL Profile ✓" : state.loadMw < silMw ? "Ferranti Voltage Rise" : "Heavy Load Voltage Sag";
      ctx.status(`${regime} · Load = ${fmt(state.loadMw, 0)} MW · Receiving |V| = ${fmt(vEnd, 3)} pu`, Math.abs(vEnd - 1) < 0.02 ? "good" : "warn");
      addReadout(ctx, [
        ["Load Power P", `${fmt(state.loadMw, 0)} MW`],
        ["SIL Rating", `${fmt(silMw, 0)} MW (Zc = 300 Ω)`],
        ["Receiving |V|", `${fmt(vEnd, 3)} pu`, Math.abs(vEnd - 1) < 0.03 ? "var(--el-svg-green)" : "var(--el-svg-amber)"],
      ]);
    }
    render();
  }

  // 4.8 Antenna Array Beam-Steering Phased Lobes
  function mountPhasedArray(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Phased-array antenna beam steering", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { theta0Deg: 25, nElem: 8 };
    const ox = 320, oy = 315;
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    [80, 160, 230].forEach((r) => ctx.shape(svg, "path", { d: `M ${ox - r} ${oy} A ${r} ${r} 0 0 1 ${ox + r} ${oy}`, fill: "none", stroke: "#334155", "stroke-width": 1.3 }));

    const lobePath = ctx.shape(svg, "path", { d: "", fill: "rgba(56, 189, 248, 0.28)", stroke: "#38bdf8", "stroke-width": 3 });
    const steerLine = ctx.shape(svg, "line", { x1: ox, y1: oy, x2: ox, y2: oy - 220, stroke: "#facc15", "stroke-width": 2, "stroke-dasharray": "5 4" });
    const elemLayer = ctx.shape(svg, "g", {});

    const sHandle = ctx.handle(svg, ox + 90, oy - 200, {
      color: "#facc15",
      r: 13,
      hitR: 26,
      label: "θ₀",
      pulse: true,
      onDrag: {
        onMove(px, py) {
          const deg = clamp((Math.atan2(px - ox, Math.max(20, oy - py)) * 180) / Math.PI, -65, 65);
          state.theta0Deg = deg;
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 2, label: "2 Elem" },
          { value: 4, label: "4 Elem" },
          { value: 8, label: "8 Elem" },
          { value: 12, label: "12 Elem" },
        ],
        state.nElem,
        (v) => {
          state.nElem = Number(v);
          render();
        },
      ),
      ctx.btn("Broadside (0°)", () => {
        state.theta0Deg = 0;
        ctx.sfx.chime();
        render();
      }, { primary: true }),
    ]);

    function render() {
      const th0 = (state.theta0Deg * Math.PI) / 180;
      const dPhi = Math.PI * Math.sin(th0); // d = lambda/2 => kd = pi

      elemLayer.replaceChildren();
      const spacing = 18;
      for (let n = 0; n < state.nElem; n++) {
        const x = ox + (n - (state.nElem - 1) / 2) * spacing;
        ctx.shape(elemLayer, "rect", { x: fmt(x - 4, 1), y: oy - 6, width: 8, height: 14, rx: 3, fill: "#facc15" });
      }

      let dLobe = `M ${ox} ${oy}`;
      for (let i = 0; i <= 180; i++) {
        const th = -Math.PI / 2 + (i / 180) * Math.PI;
        const psi = Math.PI * (Math.sin(th) - Math.sin(th0));
        const af = Math.abs(psi) < 1e-4 ? 1 : Math.abs(Math.sin((state.nElem * psi) / 2) / (state.nElem * Math.sin(psi / 2)));
        const r = Math.pow(af, 0.85) * 235;
        const px = ox + Math.sin(th) * r;
        const py = oy - Math.cos(th) * r;
        dLobe += ` L ${fmt(px, 1)} ${fmt(py, 1)}`;
      }
      lobePath.setAttribute("d", dLobe + " Z");

      const sx = ox + Math.sin(th0) * 225;
      const sy = oy - Math.cos(th0) * 225;
      steerLine.setAttribute("x2", fmt(sx, 1));
      steerLine.setAttribute("y2", fmt(sy, 1));
      moveHandle(sHandle, sx, sy);

      const beamwidthDeg = (51 / state.nElem) * (1 / Math.max(0.4, Math.cos(th0))) * 2;
      ctx.status(`Beam steered electronically to ${fmt(state.theta0Deg, 1)}° · Δφ = ${fmt((dPhi * 180) / Math.PI, 0)}°/elem`, "good");
      addReadout(ctx, [
        ["Steer Angle θ₀", fmt(state.theta0Deg, 1) + "°"],
        ["Phase Shift Δφ", fmt((dPhi * 180) / Math.PI, 1) + "° / element"],
        ["3dB Beamwidth", fmt(beamwidthDeg, 1) + "°", "var(--el-svg-green)"],
      ]);
    }
    render();
  }

  // 4.9 (Preserved) Active Filters & Bode Plot
  function mountBodeFilter(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Bode magnitude plot and filtered waveform", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { fc: 120, order: 2, type: "LP", phase: 0 };
    const fMin = 10, fMax = 1000;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });

    const bx0 = 64, bx1 = 588, by0 = 52, by1 = 176;
    ctx.shape(svg, "rect", { x: 32, y: 34, width: 576, height: 162, rx: 16, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: bx0, y1: by1, x2: bx1, y2: by1, stroke: "var(--el-svg-ink)", "stroke-width": 1.8 });
    ctx.shape(svg, "line", { x1: bx0, y1: by0, x2: bx0, y2: by1, stroke: "var(--el-svg-ink)", "stroke-width": 1.8 });
    ctx.shape(svg, "text", { x: 58, y: 60, "text-anchor": "end", "font-size": 10.5, "font-weight": 700, text: "0dB" });
    ctx.shape(svg, "text", { x: 58, y: 174, "text-anchor": "end", "font-size": 10.5, "font-weight": 700, text: "-40" });
    ctx.shape(svg, "text", { x: 320, y: 50, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, text: "Bode Magnitude |H(f)| (10 Hz – 1 kHz)" });

    const fToX = (f) => bx0 + (Math.log10(f / fMin) / Math.log10(fMax / fMin)) * (bx1 - bx0);
    const xToF = (x) => fMin * Math.pow(fMax / fMin, clamp((x - bx0) / (bx1 - bx0), 0, 1));
    const bodePath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#7c3aed", "stroke-width": 3.5 });
    const fcLine = ctx.shape(svg, "line", { x1: fToX(state.fc), y1: by0, x2: fToX(state.fc), y2: by1, stroke: "#0ea5e9", "stroke-width": 2, "stroke-dasharray": "4 4" });

    const wx0 = 58, wx1 = 588, wyMid = 286;
    ctx.shape(svg, "rect", { x: 32, y: 208, width: 576, height: 158, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 48, y: 228, "font-size": 11.5, "font-weight": 800, fill: "#cbd5e1", text: "Raw Noisy Signal (Slate) vs Filtered Output (Green)" });
    const rawPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#64748b", "stroke-width": 2 });
    const outPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#4ade80", "stroke-width": 3.2 });

    function magAt(f) {
      const r = state.type === "LP" ? f / state.fc : state.fc / f;
      const mag1 = 1 / Math.sqrt(1 + r * r);
      return state.order === 2 ? mag1 * mag1 : mag1;
    }

    const fcHandle = ctx.handle(svg, fToX(state.fc), by0 + 25, {
      color: "#0ea5e9",
      r: 12,
      hitR: 26,
      pulse: true,
      onDrag: {
        onMove(px) {
          state.fc = xToF(px);
          renderBode();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "LP", label: "Low-Pass" },
          { value: "HP", label: "High-Pass" },
        ],
        state.type,
        (v) => {
          state.type = v;
          renderBode();
        },
      ),
      ctx.chipGroup(
        [
          { value: 1, label: "1st Order (−20dB/dec)" },
          { value: 2, label: "2nd Order (−40dB/dec)" },
        ],
        state.order,
        (v) => {
          state.order = Number(v);
          renderBode();
        },
      ),
    ]);

    function renderBode() {
      let d = "";
      for (let i = 0; i <= 80; i++) {
        const f = fMin * Math.pow(fMax / fMin, i / 80);
        const db = clamp(20 * Math.log10(Math.max(1e-3, magAt(f))), -40, 0);
        const x = fToX(f);
        const y = by0 + (-db / 40) * (by1 - by0);
        d += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(y, 1)}`;
      }
      bodePath.setAttribute("d", d);
      const fx = fToX(state.fc);
      const fy = by0 + (-clamp(20 * Math.log10(magAt(state.fc)), -40, 0) / 40) * (by1 - by0);
      fcLine.setAttribute("x1", fmt(fx, 1));
      fcLine.setAttribute("x2", fmt(fx, 1));
      moveHandle(fcHandle, fx, fy);
    }

    rafLoop(ctx, (dt) => {
      state.phase += dt * 2.5;
      const gSig = magAt(25);
      const gNoise = magAt(450);

      let dRaw = "", dOut = "";
      for (let i = 0; i <= 150; i++) {
        const u = i / 150;
        const x = wx0 + u * (wx1 - wx0);
        const sLow = Math.sin(u * Math.PI * 4 - state.phase);
        const sHigh = 0.45 * Math.sin(u * Math.PI * 48 - state.phase * 4);
        const yRaw = wyMid - (sLow + sHigh) * 34;
        const yOut = wyMid - (gSig * sLow + gNoise * sHigh) * 34;
        dRaw += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(yRaw, 1)}`;
        dOut += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(yOut, 1)}`;
      }
      rawPath.setAttribute("d", dRaw);
      outPath.setAttribute("d", dOut);

      const clean = gSig > 0.7 && gNoise < 0.25;
      ctx.status(
        clean ? `✅ Clean 25 Hz signal preserved (${fmt(gSig * 100, 0)}%), 450 Hz noise rejected!` : `fc = ${fmt(state.fc, 0)} Hz · Signal ${fmt(gSig * 100, 0)}% · Noise ${fmt(gNoise * 100, 0)}%`,
        clean ? "good" : "",
      );
      addReadout(ctx, [
        ["Cutoff fc", fmt(state.fc, 0) + " Hz"],
        ["Slope", state.order === 2 ? "−40 dB/decade" : "−20 dB/decade"],
        ["25 Hz Gain", fmt(20 * Math.log10(gSig), 1) + " dB"],
        ["450 Hz Noise", fmt(20 * Math.log10(gNoise), 1) + " dB"],
      ]);
    });
    renderBode();
  }

  S.registerUnit("electrical", "u4-power-dsp-rf", [
    {
      id: "per-unit-power-flow",
      tier: "ug",
      icon: "📏",
      title: "Per-Unit Grid Power Flow",
      prompt: "Drag bus angle δ across a 138 kV / 13.8 kV transformer line and see P_pu stay unified!",
      speech: {
        en: "Drag the bus voltage angle delta and switch the MVA base to see how per-unit normalization unifies multi-voltage grids.",
        fr: "Déplace l'angle de tension delta et change la base MVA pour voir comment le système en valeurs réduites unifie le réseau.",
        zh: "拖动母线功角并切换基准容量，看标幺值如何把不同电压等级的变压器和线路统一在同一套方程里。",
        yue: "拖動母線功角同切換基準容量，睇下標幺值點樣統一唔同電壓等級嘅電網計算。",
      },
      biggerIdea: {
        summary: "Instead of wrestling with 13.8 kV, 138 kV, and 500 kV conversions everywhere, engineers divide every voltage and power by local base values. Ideal transformers disappear, while physical megawatts stay unchanged!",
        formula: "Z_base = V_base² / S_base   |   P_pu = (|V₁||V₂| / X_pu) sin δ",
        note: "Notice X_pu and P_pu rescale when S_base changes, yet physical P in MW stays locked.",
      },
      mount: mountPerUnitPowerFlow,
    },
    {
      id: "symmetrical-components",
      tier: "ug",
      icon: "🔺",
      title: "Symmetrical Components (0/+/−)",
      prompt: "Switch Balanced, SLG, LL, and DLG faults to decompose Ia, Ib, Ic into I₀ + I₁ + I₂!",
      speech: {
        en: "Switch fault types and drag fault impedance to decompose unbalanced three-phase fault currents into positive, negative, and zero sequences.",
        fr: "Change le type de défaut pour décomposer les courants triphasés déséquilibrés en composantes symétriques.",
        zh: "切换单相接地、相间短路等故障，观察三相不平衡电流如何分解为正序、负序与零序分量。",
        yue: "切換唔同短路故障，睇吓三相唔平衡電流點樣拆解做正序、負序同零序分量。",
      },
      biggerIdea: {
        summary: "Charles Fortescue showed any unbalanced 3-phase vector set is the sum of three clean symmetrical sets: Positive (ABC), Negative (ACB), and Zero (in-phase ground return)!",
        formula: "[I₀, I₁, I₂]ᵀ = (1/3) [1 1 1; 1 a a²; 1 a² a] [Ia, Ib, Ic]ᵀ",
        note: "Line-to-line (LL) faults never touch ground, so zero-sequence current I₀ is strictly zero.",
      },
      mount: mountSymmetricalComponents,
    },
    {
      id: "dq0-park-transform",
      tier: "ug",
      icon: "🧭",
      title: "Synchronous Machine dq0 Park",
      prompt: "Drag load angle δ and spin the rotor frame to watch 3-phase AC freeze into DC (id, iq)!",
      speech: {
        en: "Ride along with the spinning rotor frame to see how the Park dq0 transform freezes oscillating AC currents into steady DC components.",
        fr: "Place-toi dans le repère tournant du rotor pour voir la transformation de Park figer le courant alternatif en composantes continues.",
        zh: "跟随旋转转子坐标系观察派克变换，把交变的三相正弦电流冻结成平稳的直轴和交轴直流量。",
        yue: "跟住旋轉轉子坐標系睇派克變換，點樣將交變三相正弦電流變成平穩嘅直流分量。",
      },
      biggerIdea: {
        summary: "Tracking fast 60 Hz sine waves is hard for controllers. By rotating our camera at the exact rotor speed ω, the spinning magnetic vector appears completely still—turning AC waves into constant DC (id, iq)!",
        formula: "id = I cos δ,   iq = I sin δ   (in synchronous rotor frame)",
        note: "Robert Park published this transform in 1929, and every EV inverter uses it today.",
      },
      mount: mountDq0Park,
    },
    {
      id: "buck-boost-pwm",
      tier: "ug",
      icon: "🔋",
      title: "Buck / Boost PWM & State-Space",
      prompt: "Drag duty cycle D to regulate Vout and inspect average state-space A_avg, B_avg!",
      speech: {
        en: "Drag the PWM duty cycle to step voltage down in Buck mode or step voltage up in Boost mode.",
        fr: "Fais glisser le rapport cyclique PWM pour abaisser la tension en Buck ou l'élever en Boost.",
        zh: "拖动 PWM 占空比手柄，在降压或升压拓扑下调节输出电压与状态空间平均特性。",
        yue: "拖動 PWM 佔空比手柄，喺降壓或者升壓模式調節輸出電壓同狀態空間平均特性。",
      },
      biggerIdea: {
        summary: "By inductor volt-second balance over one switching period T, a Buck converter outputs Vout = D·Vin, while a Boost converter steps up to Vout = Vin / (1 − D).",
        formula: "Buck: Vout = D · Vin   |   Boost: Vout = Vin / (1 − D)   |   A_avg = D A₁ + (1−D) A₂",
        note: "Boost converters exhibit a non-minimum-phase right-half-plane zero whose bandwidth shrinks with (1 − D).",
      },
      mount: mountBuckBoostPwm,
    },
    {
      id: "svpwm-inverter-hexagon",
      tier: "ug",
      icon: "⬡",
      title: "Space-Vector PWM Hexagon",
      prompt: "Drag V_ref inside the 6-sector SVPWM hexagon to compute dwell times T1, T2, T0!",
      speech: {
        en: "Drag the reference voltage vector around the six-sector hexagon to synthesize clean three-phase AC with maximum DC bus utilization.",
        fr: "Déplace le vecteur de tension de référence dans l'hexagone SVPWM pour calculer les temps T1, T2 et T0.",
        zh: "在六边形空间矢量平面内拖动参考电压矢量，计算相邻基本矢量与零矢量的作用时间。",
        yue: "喺六邊形空間矢量圖入面拖動參考電壓矢量，計出相鄰矢量同零矢量嘅分配時間。",
      },
      biggerIdea: {
        summary: "A 3-phase bridge has 8 switch states: 6 active vectors forming a hexagon plus 2 zero vectors at the center! Averaging the two nearest hexagon edges synthesizes any smooth circular voltage inside.",
        formula: "V_ref · T_s = T₁ V_k + T₂ V_{k+1} + T₀ V₀   |   Max linear |V| = V_dc / √3",
        note: "SVPWM squeezes 15.5% higher AC voltage out of the same DC battery than basic sine-triangle PWM!",
      },
      mount: mountSvpwmHexagon,
    },
    {
      id: "sampling-fft-windowing",
      tier: "ug",
      icon: "📊",
      title: "Sampling, Aliasing & Windowed FFT",
      prompt: "Drag f_sig past Nyquist f_s/2 to spot aliasing, then apply Hann/Hamming FFT windows!",
      speech: {
        en: "Drag the signal frequency past the Nyquist rate to witness aliasing, and switch FFT windows to tame spectral leakage.",
        fr: "Dépasse la fréquence de Nyquist pour observer le repliement spectral et applique des fenêtres de Hann ou Hamming.",
        zh: "把信号频率拖过奈奎斯特极限观察混叠现象，并切换汉宁窗抑制频谱泄漏旁瓣。",
        yue: "將信號頻率拖過奈奎斯特極限睇混疊效應，再切換漢寧窗減低頻譜洩漏。",
      },
      biggerIdea: {
        summary: "Sample slower than twice the highest frequency (f_s < 2 f_max) and high tones disguise themselves as lower phantom aliases! Windowing tapers the ends of finite frames to quiet FFT sidelobes.",
        formula: "f_s ≥ 2 f_max (Nyquist)   |   X[k] = Σ w[n] x[n] e^{−j2πkn/N}",
        note: "Try f_sig = 5.5 Hz with Rect vs Hann window to watch spectral leakage drop dramatically!",
      },
      mount: mountSamplingFft,
    },
    {
      id: "transmission-line-sil",
      tier: "ug",
      icon: "⚡",
      title: "Transmission Line SIL Profile",
      prompt: "Drag load P above/below Surge Impedance Loading to see voltage sag vs Ferranti rise!",
      speech: {
        en: "Vary transmission line load around Surge Impedance Loading to observe flat voltage profiles, Ferranti rise, or heavy sag.",
        fr: "Fais varier la charge autour de la puissance caractéristique pour observer l'effet Ferranti ou la chute de tension.",
        zh: "在自然功率上下调节长距离输电负荷，观察空载费兰蒂电压升高与重载电压跌落。",
        yue: "喺自然功率上下調節長距離輸電負荷，睇吓輕載費蘭蒂升壓同重載電壓跌落。",
      },
      biggerIdea: {
        summary: "Every transmission line has series inductance L (consuming reactive power I²ωL) and shunt capacitance C (generating V²ωC). At Surge Impedance Loading (SIL = V²/Zc), they cancel perfectly for a flat 1.00 pu profile!",
        formula: "Z_c = √(L / C)   |   P_SIL = V² / Z_c",
        note: "Lightly loaded long lines act like giant capacitors and boost receiving voltage (Ferranti effect).",
      },
      mount: mountTransmissionSil,
    },
    {
      id: "phased-array-steering",
      tier: "ug",
      icon: "📡",
      title: "Phased-Array Beam Steering",
      prompt: "Drag progressive phase shift Δφ to steer the multi-element antenna beam across θ₀!",
      speech: {
        en: "Drag the beam pointer and change array element count to steer radio waves electronically without any moving motors.",
        fr: "Oriente le faisceau électronique et modifie le nombre d'éléments sans aucun moteur mécanique.",
        zh: "拖动波束方向并改变天线阵元数，看相控阵如何纯电子扫描指向目标而不必转动天线。",
        yue: "拖動波束方向同改變天線陣元數目，睇吓相控陣點樣用純電子掃描對準目標。",
      },
      biggerIdea: {
        summary: "Delaying each antenna element's phase by Δφ = kd sin θ₀ tilts the constructive interference wavefront cleanly toward θ₀ in microseconds! More elements sharpen the beam.",
        formula: "AF(θ) = sin(N ψ/2) / (N sin(ψ/2)),   ψ = kd(sin θ − sin θ₀)",
        note: "Modern 5G base stations, fighter radars, and Starlink dishes steer beams this exact way.",
      },
      mount: mountPhasedArray,
    },
    {
      id: "bode-filter",
      tier: "ug",
      icon: "🎚️",
      title: "Active Filters & Bode",
      prompt: "Drag the cutoff handle fc on the Bode plot to clean noise off the signal!",
      speech: {
        en: "Drag the cutoff frequency on the Bode plot to pass clean low frequencies and block high-frequency noise.",
        fr: "Fais glisser la fréquence de coupure sur le diagramme de Bode pour éliminer le bruit haute fréquence.",
        zh: "在波特图上拖动截止频率手柄，滤除叠加在有用信号上的高频噪声。",
        yue: "喺波特圖上面拖動截止頻率手柄，隔走混入去嘅高頻雜訊。",
      },
      biggerIdea: {
        summary: "A 1st-order filter rolls off at −20 dB/decade past fc; a 2nd-order Sallen-Key filter rolls off twice as steeply at −40 dB/decade.",
        formula: "1st-Order LPF: |H(f)| = 1 / √(1 + (f/fc)²)   |   fc = 1/(2πRC)",
        note: "Try switching between Low-Pass (keeps 25 Hz signal) and High-Pass (keeps 400 Hz hiss).",
      },
      mount: mountBodeFilter,
    },
  ]);
})();
