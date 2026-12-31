/* Unit 5 · T-Lines, SMPS, PLL & Mixed-Signal (MS, 8 chapters) */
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
    moveHandle,
    rafLoop,
  } = H;

  // 5.1 CMOS Inverter & T-Line TDR (Preserved ID)
  function mountCMOSTLine(ctx) {
    const svg = ctx.svg("CMOS VTC and transmission line TDR reflections", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { betaRatio: 1.0, zL: 50, pulseT: 0 };
    const VDD = 5.0;
    const Z0 = 50;

    panelBox(ctx, svg, 18, 18, 604, 364, { rx: 22 });

    const vx0 = 62, vx1 = 278, vy0 = 72, vy1 = 312;
    panelBox(ctx, svg, 34, 38, 270, 322, { rx: 16, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "text", { x: 169, y: 58, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "CMOS Inverter VTC (Drag V_M)" });
    ctx.shape(svg, "line", { x1: vx0, y1: vy1, x2: vx1, y2: vy1, stroke: "var(--cir-svg-ink)", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: vx0, y1: vy0, x2: vx0, y2: vy1, stroke: "var(--cir-svg-ink)", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: vx0, y1: vy1, x2: vx1, y2: vy0, stroke: "var(--line)", "stroke-width": 1.5, "stroke-dasharray": "4 4" });
    const vtcPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#7c3aed", "stroke-width": 3.5 });
    const vmLine = ctx.shape(svg, "line", { x1: 170, y1: vy0, x2: 170, y2: vy1, stroke: "#16a34a", "stroke-width": 1.8, "stroke-dasharray": "4 4" });
    ctx.shape(svg, "text", { x: 170, y: 340, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--cir-svg-muted)", text: "Vin (0 to 5 V)" });

    const tx0 = 338, tx1 = 588, tyMid = 205;
    ctx.shape(svg, "rect", { x: 318, y: 38, width: 288, height: 322, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 462, y: 60, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "Coax Line (Z0 = 50 Ω) TDR Wave" });
    ctx.shape(svg, "rect", { x: tx0, y: 120, width: tx1 - tx0, height: 22, rx: 11, fill: "#1e293b", stroke: "#475569", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: tx0 + 18, y: 108, "font-size": 11, "font-weight": 800, fill: "#38bdf8", text: "CMOS Driver" });
    const loadTxt = ctx.shape(svg, "text", { x: tx1 - 4, y: 108, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "#facc15", text: "Load: 50 Ω" });

    ctx.shape(svg, "line", { x1: tx0, y1: tyMid + 40, x2: tx1, y2: tyMid + 40, stroke: "#334155", "stroke-width": 1.5 });
    const tdrWave = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.5 });
    const gammaLabel = ctx.shape(svg, "text", { x: 462, y: 334, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#4ade80", text: "Γ = 0.00 (Matched!)" });

    function computeVM(betaRatio) {
      const vtn = 0.9;
      const vtp = 0.9;
      const s = Math.sqrt(betaRatio);
      return (VDD - vtp + vtn * (1 / s)) / (1 + 1 / s);
    }

    const vmHandle = ctx.handle(svg, (vx0 + vx1) / 2, (vy0 + vy1) / 2, {
      color: "#7c3aed",
      r: 12,
      hitR: 26,
      pulse: true,
      attrs: { "aria-label": "Drag CMOS V_M threshold" },
      onDrag: {
        onMove(px) {
          const targetVm = clamp(((px - vx0) / (vx1 - vx0)) * VDD, 1.4, 3.6);
          const ratio = clamp(Math.pow((targetVm - 0.9) / (VDD - 0.9 - targetVm), 2), 0.25, 4.0);
          state.betaRatio = ratio;
          renderStatic();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 25, label: "25 Ω" },
          { value: 50, label: "50 Ω" },
          { value: 1e6, label: "Open" },
          { value: 0, label: "Short" },
        ],
        state.zL,
        (v) => {
          state.zL = Number(v);
          state.pulseT = 0;
          renderStatic();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("Send TDR Step", () => {
        state.pulseT = 0;
        ctx.sfx.pop();
      }, { primary: true }),
    ]);

    function gammaVal() {
      if (state.zL >= 1e5) return 1.0;
      return (state.zL - Z0) / (state.zL + Z0);
    }

    function renderStatic() {
      const vm = computeVM(state.betaRatio);
      let d = "";
      for (let i = 0; i <= 60; i++) {
        const vin = (i / 60) * VDD;
        const vout = VDD / (1 + Math.exp((vin - vm) * 7.5));
        const x = vx0 + (vin / VDD) * (vx1 - vx0);
        const y = vy1 - (vout / VDD) * (vy1 - vy0);
        d += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      vtcPath.setAttribute("d", d);
      const hx = vx0 + (vm / VDD) * (vx1 - vx0);
      const hy = (vy0 + vy1) / 2;
      vmLine.setAttribute("x1", hx.toFixed(1));
      vmLine.setAttribute("x2", hx.toFixed(1));
      moveHandle(vmHandle, hx, hy);

      const g = gammaVal();
      loadTxt.textContent = "Load: " + (state.zL >= 1e5 ? "Open (∞)" : state.zL === 0 ? "Short (0 Ω)" : `${state.zL} Ω`);
      gammaLabel.textContent = `Γ = ${g >= 0 ? "+" : ""}${g.toFixed(2)} ${Math.abs(g) < 0.05 ? "(Matched ✓)" : "(Echo!)"}`;
      gammaLabel.setAttribute("fill", Math.abs(g) < 0.05 ? "#4ade80" : "#fb923c");

      ctx.status(`CMOS V_M = ${vm.toFixed(2)} V · Reflection Γ = ${g >= 0 ? "+" : ""}${g.toFixed(2)}`, Math.abs(g) < 0.05 ? "good" : "warn");
      addReadout(ctx, [
        ["βp / βn Ratio", state.betaRatio.toFixed(2)],
        ["Trip Point V_M", vm.toFixed(2) + " V"],
        ["Load ZL", state.zL >= 1e5 ? "Open (∞)" : state.zL + " Ω"],
        ["Reflection Γ", `${g >= 0 ? "+" : ""}${g.toFixed(2)}`, Math.abs(g) < 0.05 ? "var(--success)" : "var(--coral)"],
      ]);
    }

    rafLoop(ctx, (dt) => {
      state.pulseT = (state.pulseT + dt * 0.45) % 1.4;
      const g = gammaVal();
      const frontFwd = clamp(state.pulseT * 1.4, 0, 1);
      const frontRef = state.pulseT > 0.714 ? clamp((state.pulseT - 0.714) * 1.4, 0, 1) : 0;

      let d = "";
      for (let i = 0; i <= 70; i++) {
        const u = i / 70;
        let amp = u <= frontFwd ? 1.0 : 0.0;
        if (frontRef > 0 && u >= 1 - frontRef) amp += g;
        amp = clamp(amp, -0.1, 2.1);
        const x = tx0 + u * (tx1 - tx0);
        const y = tyMid + 40 - amp * 46;
        d += (i === 0 ? "M " : " L ") + `${x.toFixed(1)} ${y.toFixed(1)}`;
      }
      tdrWave.setAttribute("d", d);
    });

    renderStatic();
  }

  // 5.2 Smith Chart Impedance Matching (uses StemEngines.circuits.createSignalView)
  function mountSmithChartMatching(ctx) {
    const view = CS.createSignalView(ctx, {
      mode: "smith",
      z0: 50,
      rLoad: 100,
      xLoad: 45,
      ariaLabel: "Smith Chart impedance matching explorer",
    });

    const st = view.getState();
    ctrlRow(ctx, [
      ctx.btn("Match 50 Ω", () => {
        st.zLoad.re = 50;
        st.zLoad.im = 0;
        ctx.sfx.win();
        view.render();
      }, { primary: true }),
      ctx.btn("Inductive 75+j50", () => {
        st.zLoad.re = 75;
        st.zLoad.im = 50;
        ctx.sfx.pop();
        view.render();
      }),
      ctx.btn("Capacitive 25−j40", () => {
        st.zLoad.re = 25;
        st.zLoad.im = -40;
        ctx.sfx.pop();
        view.render();
      }),
    ]);
  }

  // 5.3 Switched-Mode Buck / Boost Converters
  function mountBuckBoostConverter(ctx) {
    const svg = ctx.svg("Buck and Boost SMPS converter", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { topo: "buck", duty: 0.4, vin: 12 }; // D in 0.1..0.85
    const dx0 = 70, dx1 = 275, dy = 338;
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    // Left topology box
    panelBox(ctx, svg, 34, 38, 256, 260, { rx: 16, fill: "var(--cir-svg-panel)" });
    const topoLayer = ctx.shape(svg, "g", {});

    // Right inductor current & PWM plot
    const gx0 = 332, gx1 = 588, gyTop = 76, gyBot = 336;
    ctx.shape(svg, "rect", { x: 306, y: 38, width: 298, height: 322, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 455, y: 60, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: "#cbd5e1", text: "Inductor I_L(t) Triangle & Gate PWM" });
    ctx.shape(svg, "line", { x1: gx0, y1: 215, x2: gx1, y2: 215, stroke: "#334155", "stroke-width": 1.4 });
    const pwmPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#facc15", "stroke-width": 2.5 });
    const ilPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.4 });
    const voutScope = ctx.shape(svg, "text", { x: 455, y: 336, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#4ade80", text: "" });

    ctx.shape(svg, "text", { x: dx0, y: 318, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Duty Cycle D (10%–85%)" });
    ctx.shape(svg, "line", { x1: dx0, y1: dy, x2: dx1, y2: dy, stroke: "var(--line-strong)", "stroke-width": 7, "stroke-linecap": "round" });
    const dHandle = ctx.handle(svg, lerp(dx0, dx1, (state.duty - 0.1) / 0.75), dy, {
      color: "#0284c7",
      r: 12,
      hitR: 25,
      label: "D",
      pulse: true,
      attrs: { "aria-label": "Drag PWM duty cycle" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - dx0) / (dx1 - dx0), 0, 1);
          state.duty = Math.round((0.1 + t * 0.75) * 100) / 100;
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
        state.topo,
        (v) => {
          state.topo = v;
          render();
        },
      ),
    ]);
    ctrlRow(ctx, [
      ctx.btn("D = 25%", () => {
        state.duty = 0.25;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("D = 50%", () => {
        state.duty = 0.5;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("D = 75%", () => {
        state.duty = 0.75;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function render() {
      topoLayer.replaceChildren();
      moveHandle(dHandle, lerp(dx0, dx1, (state.duty - 0.1) / 0.75), dy);

      const vout = state.topo === "buck" ? state.vin * state.duty : state.vin / Math.max(0.15, 1 - state.duty);
      const eff = clamp(96 - (state.topo === "boost" && state.duty > 0.7 ? (state.duty - 0.7) * 40 : 2), 82, 97);

      ctx.shape(topoLayer, "text", { x: 162, y: 66, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--cir-svg-ink)", text: state.topo === "buck" ? "Buck: Vout = D·Vin" : "Boost: Vout = Vin/(1−D)" });
      ctx.shape(topoLayer, "path", { d: "M 64 165 L 258 165 L 258 242 L 64 242 Z", fill: "none", stroke: "#d97706", "stroke-width": 4.5 });
      ctx.shape(topoLayer, "rect", { x: 46, y: 178, width: 38, height: 50, rx: 8, fill: "#fee2e2", stroke: "#dc2626", "stroke-width": 2 });
      ctx.shape(topoLayer, "text", { x: 65, y: 207, "text-anchor": "middle", "font-size": 11.5, "font-weight": 900, fill: "#7f1d1d", text: "12V" });

      // MOSFET switch + Inductor block
      ctx.shape(topoLayer, "rect", { x: 100, y: 146, width: 52, height: 36, rx: 8, fill: "#e0f2fe", stroke: "#0284c7", "stroke-width": 2 });
      ctx.shape(topoLayer, "text", { x: 126, y: 168, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "#075985", text: state.topo === "buck" ? "SW" : "L" });
      ctx.shape(topoLayer, "rect", { x: 170, y: 146, width: 52, height: 36, rx: 8, fill: "#fef3c7", stroke: "#b45309", "stroke-width": 2 });
      ctx.shape(topoLayer, "text", { x: 196, y: 168, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "#78350f", text: state.topo === "buck" ? "L" : "Diode" });
      ctx.shape(topoLayer, "rect", { x: 236, y: 184, width: 44, height: 42, rx: 8, fill: "#dcfce7", stroke: "#16a34a", "stroke-width": 2 });
      ctx.shape(topoLayer, "text", { x: 258, y: 209, "text-anchor": "middle", "font-size": 11, "font-weight": 900, fill: "#14532d", text: `${vout.toFixed(1)}V` });

      ctx.shape(topoLayer, "text", { x: 162, y: 278, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "var(--cir-svg-blue)", text: `D = ${Math.round(state.duty * 100)}% · η ≈ ${eff.toFixed(0)}%` });

      // 2 switching cycles of PWM & Inductor current
      let dPwm = "", dIl = "";
      const ripple = state.topo === "buck" ? state.duty * (1 - state.duty) * 4 : state.duty * 0.7;
      for (let i = 0; i <= 100; i++) {
        const u = i / 100;
        const cyc = (u * 2) % 1;
        const on = cyc < state.duty;
        const ilNorm = on ? cyc / state.duty : 1 - (cyc - state.duty) / (1 - state.duty);
        const x = gx0 + u * (gx1 - gx0);
        const yP = on ? 258 : 302;
        const yI = 155 - (ilNorm - 0.5) * (40 + ripple * 55);
        dPwm += `${i === 0 ? "M" : "L"}${x.toFixed(1)},${yP.toFixed(1)} `;
        dIl += `${i === 0 ? "M" : "L"}${x.toFixed(1)},${yI.toFixed(1)} `;
      }
      pwmPath.setAttribute("d", dPwm);
      ilPath.setAttribute("d", dIl);
      voutScope.textContent = `V_out = ${vout.toFixed(2)} V (from 12 V in)`;

      ctx.status(`${state.topo === "buck" ? "Buck" : "Boost"} Converter · D = ${(state.duty * 100).toFixed(0)}% · Vout = ${vout.toFixed(2)} V`, "good");
      addReadout(ctx, [
        ["Topology", state.topo === "buck" ? "Buck (Step-Down)" : "Boost (Step-Up)"],
        ["Duty Cycle D", `${(state.duty * 100).toFixed(0)}%`],
        ["Output V_out", `${vout.toFixed(2)} V`, "var(--sky)"],
        ["Est. Efficiency", `${eff.toFixed(1)}%`],
      ]);
    }

    render();
  }

  // 5.4 Phase-Locked Loop (PLL) Lock Transient
  function mountPLLLockTransient(ctx) {
    const svg = ctx.svg("PLL second-order lock transient", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { zeta: 0.7, stepMhz: 20 }; // zeta in 0.15..1.8
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    const zHandle = ctx.handle(handleLayer, 320, 140, {
      color: "#7c3aed",
      r: 12,
      hitR: 25,
      label: "ζ",
      pulse: true,
      attrs: { "aria-label": "Drag PLL damping factor zeta" },
      onDrag: {
        onMove(_, py) {
          if (!map) return;
          // Higher peak -> lower zeta
          const peakNorm = clamp(map.toDataY(py), 0.98, 1.65);
          const ov = Math.max(0.001, peakNorm - 1);
          const lnOv = Math.log(clamp(ov, 0.002, 0.65));
          state.zeta = clamp(-lnOv / Math.sqrt(Math.PI * Math.PI + lnOv * lnOv), 0.15, 1.6);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Underdamped (ζ=0.2)", () => {
        state.zeta = 0.2;
        ctx.sfx.boing();
        render();
      }),
      ctx.btn("Optimal (ζ=0.71)", () => {
        state.zeta = 0.707;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Overdamped (ζ=1.4)", () => {
        state.zeta = 1.4;
        ctx.sfx.pop();
        render();
      }),
    ]);

    function stepResp(t, zeta) {
      const wn = 1.0;
      if (zeta < 0.995) {
        const wd = wn * Math.sqrt(1 - zeta * zeta);
        return 1 - Math.exp(-zeta * wn * t) * (Math.cos(wd * t) + (zeta / Math.sqrt(1 - zeta * zeta)) * Math.sin(wd * t));
      }
      if (Math.abs(zeta - 1) <= 0.02) {
        return 1 - Math.exp(-wn * t) * (1 + wn * t);
      }
      const s = Math.sqrt(zeta * zeta - 1);
      const r1 = wn * (-zeta + s);
      const r2 = wn * (-zeta - s);
      return 1 + (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r1 - r2);
    }

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [0, 14], y: [0, 1.75] },
        { xLabel: "ωₙ·t (rad)", yLabel: "f_VCO / f_target" },
      );

      ctx.shape(layer, "line", { x1: map.rect.x, y1: map.toSvgY(1.0), x2: map.rect.x + map.rect.w, y2: map.toSvgY(1.0), stroke: "#16a34a", "stroke-width": 1.6, "stroke-dasharray": "5 4" });

      let pathD = "", peakVal = 1.0, peakT = 3.2;
      for (let i = 0; i <= 120; i++) {
        const t = (i / 120) * 14;
        const y = stepResp(t, state.zeta);
        if (y > peakVal) {
          peakVal = y;
          peakT = t;
        }
        pathD += `${i === 0 ? "M" : "L"}${map.toSvgX(t).toFixed(1)},${map.clampSvgY(map.toSvgY(y)).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: pathD, fill: "none", stroke: "var(--accent)", "stroke-width": 3.4 });

      const hyVal = state.zeta < 1 ? peakVal : stepResp(3.2, state.zeta);
      const hxVal = state.zeta < 1 ? peakT : 3.2;
      moveHandle(zHandle, map.toSvgX(hxVal), map.clampSvgY(map.toSvgY(hyVal)));

      const ovPct = state.zeta < 1 ? (peakVal - 1) * 100 : 0;
      const settleT = 4 / Math.max(0.15, Math.min(state.zeta, 1));
      C.callout(ctx, layer, 455, 62, `ζ = ${state.zeta.toFixed(2)} · Overshoot ${ovPct.toFixed(1)}%`, { fontSize: 12, bg: "var(--cir-svg-panel)" });

      ctx.status(
        state.zeta < 0.4 ? `Ringing PLL! ζ = ${state.zeta.toFixed(2)} rings ${ovPct.toFixed(0)}% overshoot.` : `PLL Locked cleanly · ζ = ${state.zeta.toFixed(2)} · Settle ≈ ${settleT.toFixed(1)} rad`,
        state.zeta >= 0.5 && state.zeta <= 1.0 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Damping ζ", state.zeta.toFixed(2), "var(--violet)"],
        ["Overshoot", `${ovPct.toFixed(1)}%`],
        ["2% Lock Time", `${settleT.toFixed(1)} / ωₙ`],
        ["Regime", state.zeta < 0.98 ? "Underdamped" : state.zeta <= 1.03 ? "Critical" : "Overdamped"],
      ]);
    }

    render();
  }

  // 5.5 Bandgap Voltage Reference 1.2V
  function mountBandgapReference(ctx) {
    const svg = ctx.svg("Bandgap temperature compensation 1.22 V", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { kGain: 23.0 }; // K around 23 balances CTAT (-2 mV/K) with PTAT (+0.086*K mV/K)
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    // Vbe(T) = 0.72 - 0.002*(T - 27), dVbe = (kT/q)*ln(10) = 0.08617e-3 * T_K * 2.3026 ≈ 0.0001984 * T_K
    //Wait: (k/q)*ln(10) = 8.617e-5 * 2.3026 = 0.1984 mV/K -> K_opt = 2.0 / 0.1984 ≈ 10.08!
    state.kGain = 10.1;

    function vbe(tC) {
      return 0.72 - 0.002 * (tC - 25);
    }
    function dvbe(tC) {
      const tK = tC + 273.15;
      return 8.617e-5 * tK * Math.log(10);
    }
    function vref(tC, k) {
      return vbe(tC) + k * dvbe(tC);
    }

    const kHandle = ctx.handle(handleLayer, 320, 120, {
      color: "#d97706",
      r: 12,
      hitR: 25,
      label: "K",
      pulse: true,
      attrs: { "aria-label": "Drag PTAT gain K" },
      onDrag: {
        onMove(_, py) {
          if (!map) return;
          const targetV = clamp(map.toDataY(py), 0.75, 1.65);
          state.kGain = clamp((targetV - vbe(125)) / dvbe(125), 2, 18);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Under-comp (K=5)", () => {
        state.kGain = 5.0;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("Zero-TC Bandgap", () => {
        state.kGain = 10.08;
        ctx.sfx.win();
        render();
      }, { primary: true }),
      ctx.btn("Over-comp (K=15)", () => {
        state.kGain = 15.0;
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
        { x: [-40, 125], y: [0, 1.8] },
        { xLabel: "Temp (°C)", yLabel: "Voltage (V)" },
      );

      let dVbe = "", dPtat = "", dRef = "";
      let minR = Infinity, maxR = -Infinity;
      for (let i = 0; i <= 60; i++) {
        const t = lerp(-40, 125, i / 60);
        const vb = vbe(t);
        const vp = state.kGain * dvbe(t);
        const vr = vb + vp;
        if (vr < minR) minR = vr;
        if (vr > maxR) maxR = vr;
        const sx = map.toSvgX(t);
        dVbe += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${map.clampSvgY(map.toSvgY(vb)).toFixed(1)} `;
        dPtat += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${map.clampSvgY(map.toSvgY(vp)).toFixed(1)} `;
        dRef += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${map.clampSvgY(map.toSvgY(vr)).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: dVbe, fill: "none", stroke: "#0ea5e9", "stroke-width": 2.4, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "path", { d: dPtat, fill: "none", stroke: "#f59e0b", "stroke-width": 2.4, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "path", { d: dRef, fill: "none", stroke: "#16a34a", "stroke-width": 3.6 });

      const v25 = vref(25, state.kGain);
      const driftMv = (maxR - minR) * 1000;
      moveHandle(kHandle, map.toSvgX(125), map.clampSvgY(map.toSvgY(vref(125, state.kGain))));

      C.callout(ctx, layer, 220, 62, `V_ref(25°C) = ${v25.toFixed(3)} V · Drift ${driftMv.toFixed(1)} mV`, { fontSize: 12, bg: "var(--cir-svg-panel)" });

      ctx.status(
        driftMv < 6 ? `🌡️ Rock-steady Bandgap! ${v25.toFixed(3)} V with only ${driftMv.toFixed(1)} mV drift!` : `Drift = ${driftMv.toFixed(1)} mV across −40..125 °C (Tune K ≈ 10.1)`,
        driftMv < 6 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["PTAT Gain K", state.kGain.toFixed(2)],
        ["V_ref @ 25 °C", `${v25.toFixed(3)} V`, "var(--success)"],
        ["Total Drift", `${driftMv.toFixed(1)} mV`],
        ["CTAT + PTAT", "−2.00 + " + (state.kGain * 0.1984).toFixed(2) + " mV/K"],
      ]);
    }

    render();
  }

  // 5.6 Sigma-Delta ADC Noise Shaping (uses StemEngines.circuits.fftRadix2)
  function mountSigmaDeltaADC(ctx) {
    const svg = ctx.svg("Sigma-delta modulator noise shaping FFT", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { order: 2, dcIn: 0.35 }; // order 1 or 2, dcIn in [-0.75, 0.75]
    panelBox(ctx, svg, 18, 18, 604, 364, { rx: 22 });

    const topLayer = ctx.shape(svg, "g", {});
    const fftLayer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    const dx0 = 70, dx1 = 280, dy = 112;

    const inHandle = ctx.handle(handleLayer, lerp(dx0, dx1, (state.dcIn + 0.75) / 1.5), dy, {
      color: "#0ea5e9",
      r: 12,
      hitR: 25,
      label: "IN",
      pulse: true,
      attrs: { "aria-label": "Drag analog DC input voltage" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - dx0) / (dx1 - dx0), 0, 1);
          state.dcIn = Math.round((-0.75 + t * 1.5) * 20) / 20;
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 1, label: "1st-Order ΔΣ" },
          { value: 2, label: "2nd-Order ΔΣ" },
        ],
        state.order,
        (v) => {
          state.order = Number(v);
          render();
        },
      ),
      ctx.btn("Zero Input (0 V)", () => {
        state.dcIn = 0;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
    ]);

    function render() {
      topLayer.replaceChildren();
      fftLayer.replaceChildren();
      moveHandle(inHandle, lerp(dx0, dx1, (state.dcIn + 0.75) / 1.5), dy);

      // Run 128-sample 1-bit sigma-delta modulator
      const N = 128;
      const bits = new Array(N);
      let int1 = 0, int2 = 0, yPrev = 0;
      const amp = 0.08 * Math.sin(0); // pure DC + tiny dither
      let ones = 0;
      for (let n = 0; n < N; n++) {
        const x = state.dcIn + 0.02 * Math.sin(2 * Math.PI * 2 * n / N);
        if (state.order === 1) {
          int1 += x - yPrev;
          yPrev = int1 >= 0 ? 1 : -1;
        } else {
          int1 += x - yPrev;
          int2 += int1 - yPrev;
          yPrev = int2 >= 0 ? 1 : -1;
        }
        bits[n] = yPrev;
        if (yPrev > 0) ones++;
      }

      // Top panel: input track & 1-bit PDM stream preview
      panelBox(ctx, topLayer, 34, 34, 572, 110, { rx: 14, fill: "var(--cir-svg-panel)" });
      ctx.shape(topLayer, "text", { x: 52, y: 60, "font-size": 12.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: `Analog Input: ${state.dcIn.toFixed(2)} V (Drag)` });
      ctx.shape(topLayer, "line", { x1: dx0, y1: dy, x2: dx1, y2: dy, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });

      ctx.shape(topLayer, "text", { x: 330, y: 58, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "1-Bit PDM Pulse Stream (first 32 clks)" });
      for (let i = 0; i < 32; i++) {
        const high = bits[i] > 0;
        ctx.shape(topLayer, "rect", {
          x: 330 + i * 8,
          y: high ? 72 : 98,
          width: 6,
          height: high ? 36 : 10,
          rx: 2,
          fill: high ? "#0ea5e9" : "#94a3b8",
        });
      }

      // Bottom: FFT Noise-Shaping Spectrum
      const spec = CS.fftRadix2(bits);
      const halfN = spec.N >> 1;
      const map = C.axes(
        ctx,
        fftLayer,
        { x: 56, y: 162, w: 548, h: 200 },
        { x: [0, halfN], y: [-60, 16] },
        { xLabel: "FFT Bin (Low f = Signal Band)", yLabel: "Mag (dB)" },
      );

      // Signal band highlight (bins 0..6)
      ctx.shape(fftLayer, "rect", {
        x: map.toSvgX(0),
        y: map.rect.y,
        width: map.toSvgX(6) - map.toSvgX(0),
        height: map.rect.h,
        fill: "rgba(34, 197, 94, 0.14)",
      });

      const barW = Math.max(3, (map.rect.w / halfN) * 0.72);
      const by0 = map.rect.y + map.rect.h;
      let inBandNoise = 0;
      for (let k = 0; k < halfN; k++) {
        const db = clamp(20 * Math.log10(Math.max(1e-4, spec.mag[k])), -60, 4);
        if (k >= 1 && k <= 6 && k !== 2) inBandNoise += spec.mag[k] * spec.mag[k];
        const bx = map.toSvgX(k + 0.5) - barW * 0.5;
        const by = map.toSvgY(db);
        ctx.shape(fftLayer, "rect", {
          x: bx.toFixed(1),
          y: by.toFixed(1),
          width: barW.toFixed(1),
          height: Math.max(1, by0 - by).toFixed(1),
          rx: 2,
          fill: k <= 6 ? "#16a34a" : "#7c3aed",
          opacity: 0.85,
        });
      }

      const avg = ones / N * 2 - 1;
      const inBandDb = 10 * Math.log10(Math.max(1e-7, inBandNoise));
      ctx.status(`ΔΣ Order ${state.order}: In-band noise pushed to ${inBandDb.toFixed(1)} dB · Avg=${avg.toFixed(2)} V`, "good");
      addReadout(ctx, [
        ["Loop Order L", `${state.order} (NTF (1−z⁻¹)^${state.order})`],
        ["Input / PDM Avg", `${state.dcIn.toFixed(2)} V / ${avg.toFixed(2)} V`],
        ["In-Band Noise", `${inBandDb.toFixed(1)} dB`, "var(--success)"],
        ["1s Density", `${Math.round((ones / N) * 100)}%`],
      ]);
    }

    render();
  }

  // 5.7 Switched-Capacitor Filter Charge Transfer
  function mountSwitchedCapFilter(ctx) {
    const svg = ctx.svg("Switched-capacitor equivalent resistor", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { fClkKhz: 100, csPf: 10, phase1: true, vIn: 5.0, vOut: 2.5, t: 0 };
    const fx0 = 70, fx1 = 275, fy = 338;
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    const schemLayer = ctx.shape(svg, "g", {});
    const chargeDot = ctx.shape(svg, "circle", { cx: 245, cy: 170, r: 10, fill: "#38bdf8", stroke: "#0369a1", "stroke-width": 2 });

    ctx.shape(svg, "text", { x: fx0, y: 318, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Clock f_clk (20–500 kHz)" });
    ctx.shape(svg, "line", { x1: fx0, y1: fy, x2: fx1, y2: fy, stroke: "var(--line-strong)", "stroke-width": 7, "stroke-linecap": "round" });
    const fHandle = ctx.handle(svg, lerp(fx0, fx1, (state.fClkKhz - 20) / 480), fy, {
      color: "#0284c7",
      r: 12,
      hitR: 25,
      label: "f",
      pulse: true,
      attrs: { "aria-label": "Drag switched-capacitor clock frequency" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - fx0) / (fx1 - fx0), 0, 1);
          state.fClkKhz = Math.round(20 + t * 480);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Toggle Clock Φ₁/Φ₂", () => {
        state.phase1 = !state.phase1;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
      ctx.chipGroup([5, 10, 25].map((c) => ({ value: c, label: `Cs=${c}pF` })), state.csPf, (v) => {
        state.csPf = Number(v);
        render();
      }),
    ]);

    function render() {
      schemLayer.replaceChildren();
      moveHandle(fHandle, lerp(fx0, fx1, (state.fClkKhz - 20) / 480), fy);

      const fHz = state.fClkKhz * 1000;
      const csF = state.csPf * 1e-12;
      const rEq = 1 / (fHz * csF); // Ohms
      const iAvgUa = ((state.vIn - state.vOut) / rEq) * 1e6;

      panelBox(ctx, schemLayer, 44, 46, 552, 246, { rx: 16, fill: "var(--cir-svg-panel)" });
      ctx.shape(schemLayer, "text", { x: 320, y: 74, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--cir-svg-ink)", text: `Clock Phase: ${state.phase1 ? "Φ₁ (Sample Vin onto Cs)" : "Φ₂ (Transfer Charge to Vout)"}` });

      // Vin node (left), Cs bucket (center), Vout node (right)
      ctx.shape(schemLayer, "rect", { x: 74, y: 140, width: 88, height: 60, rx: 12, fill: "#fee2e2", stroke: "#dc2626", "stroke-width": 2.4 });
      ctx.shape(schemLayer, "text", { x: 118, y: 175, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#7f1d1d", text: "Vin = 5.0V" });

      ctx.shape(schemLayer, "rect", { x: 274, y: 140, width: 92, height: 60, rx: 12, fill: "#e0f2fe", stroke: "#0284c7", "stroke-width": 2.6 });
      ctx.shape(schemLayer, "text", { x: 320, y: 175, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#075985", text: `Cs ${state.csPf}pF` });

      ctx.shape(schemLayer, "rect", { x: 478, y: 140, width: 88, height: 60, rx: 12, fill: "#dcfce7", stroke: "#16a34a", "stroke-width": 2.4 });
      ctx.shape(schemLayer, "text", { x: 522, y: 175, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#14532d", text: "Vout = 2.5V" });

      // Switches S1 (162..274) and S2 (366..478)
      ctx.shape(schemLayer, "line", {
        x1: 162,
        y1: 170,
        x2: 274,
        y2: state.phase1 ? 170 : 140,
        stroke: state.phase1 ? "#16a34a" : "#94a3b8",
        "stroke-width": 5,
        "stroke-linecap": "round",
      });
      ctx.shape(schemLayer, "text", { x: 218, y: 128, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: state.phase1 ? "var(--cir-svg-green)" : "var(--cir-svg-muted)", text: "Φ₁ Switch" });

      ctx.shape(schemLayer, "line", {
        x1: 366,
        y1: 170,
        x2: 478,
        y2: !state.phase1 ? 170 : 140,
        stroke: !state.phase1 ? "#16a34a" : "#94a3b8",
        "stroke-width": 5,
        "stroke-linecap": "round",
      });
      ctx.shape(schemLayer, "text", { x: 422, y: 128, "text-anchor": "middle", "font-size": 12, "font-weight": 800, fill: !state.phase1 ? "var(--cir-svg-green)" : "var(--cir-svg-muted)", text: "Φ₂ Switch" });

      ctx.shape(schemLayer, "text", {
        x: 320,
        y: 256,
        "text-anchor": "middle",
        "font-size": 14,
        "font-weight": 900,
        fill: "var(--cir-svg-blue)",
        text: `Equivalent Resistance R_eq = 1/(f·Cs) = ${(rEq / 1000).toFixed(1)} kΩ`,
      });

      ctx.status(`f_clk = ${state.fClkKhz} kHz · R_eq = ${(rEq / 1000).toFixed(1)} kΩ · I_avg = ${iAvgUa.toFixed(2)} µA`, "good");
      addReadout(ctx, [
        ["Clock Rate f_clk", `${state.fClkKhz} kHz`],
        ["Switched Cap Cs", `${state.csPf} pF`],
        ["R_eq = 1/(f·Cs)", `${(rEq / 1000).toFixed(1)} kΩ`, "var(--sky)"],
        ["Avg Current", `${iAvgUa.toFixed(2)} µA`],
      ]);
    }

    rafLoop(ctx, (dt) => {
      state.t = (state.t + dt * 1.4) % 2;
      const p1 = state.t < 1;
      if (p1 !== state.phase1) {
        state.phase1 = p1;
        render();
      }
      const u = state.t % 1;
      chargeDot.setAttribute("cx", (p1 ? lerp(155, 305, u) : lerp(335, 485, u)).toFixed(1));
    });

    render();
  }

  // 5.8 Thermal Noise 4kTR & Flicker 1/f
  function mountThermalFlickerNoise(ctx) {
    const svg = ctx.svg("Thermal Johnson and 1/f noise PSD", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { rOhm: 10000, tempK: 300, bwKhz: 100 };
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;
    const kB = 1.380649e-23;

    const rHandle = ctx.handle(handleLayer, 420, 220, {
      color: "#f59e0b",
      r: 12,
      hitR: 25,
      label: "R",
      pulse: true,
      attrs: { "aria-label": "Drag resistor value for thermal noise" },
      onDrag: {
        onMove(_, py) {
          if (!map) return;
          const nv = Math.pow(10, clamp(map.toDataY(py), -0.5, 2.2)); // nV/rtHz -> R = (nv*1e-9)^2 / (4kT)
          state.rOhm = clamp(Math.pow(nv * 1e-9, 2) / (4 * kB * state.tempK), 100, 1e6);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 300, label: "Room (300 K)" },
          { value: 77, label: "LN₂ (77 K)" },
          { value: 4, label: "Cryo (4 K)" },
        ],
        state.tempK,
        (v) => {
          state.tempK = Number(v);
          render();
        },
      ),
      ctx.btn("R = 10 kΩ", () => {
        state.rOhm = 10000;
        ctx.sfx.pop();
        render();
      }, { primary: true }),
    ]);

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [0, 6], y: [-1.0, 2.5] },
        { xLabel: "log₁₀(f Hz)", yLabel: "log₁₀(nV/√Hz)" },
      );

      const svTherm = 4 * kB * state.tempK * state.rOhm; // V^2/Hz
      const enThermNv = Math.sqrt(svTherm) * 1e9;
      const kf = 4e-13; // 1/f corner parameter
      let dTot = "", dFlat = "";
      for (let i = 0; i <= 80; i++) {
        const lf = lerp(0, 6, i / 80);
        const f = Math.pow(10, lf);
        const sv = svTherm + kf / f;
        const logNv = Math.log10(Math.sqrt(sv) * 1e9);
        const logFlat = Math.log10(enThermNv);
        dTot += `${i === 0 ? "M" : "L"}${map.toSvgX(lf).toFixed(1)},${map.clampSvgY(map.toSvgY(logNv)).toFixed(1)} `;
        dFlat += `${i === 0 ? "M" : "L"}${map.toSvgX(lf).toFixed(1)},${map.clampSvgY(map.toSvgY(logFlat)).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: dFlat, fill: "none", stroke: "#0ea5e9", "stroke-width": 2, "stroke-dasharray": "5 4" });
      ctx.shape(layer, "path", { d: dTot, fill: "none", stroke: "#f59e0b", "stroke-width": 3.4 });

      const fCorner = kf / Math.max(1e-24, svTherm);
      const vRmsUv = Math.sqrt(svTherm * state.bwKhz * 1000) * 1e6;
      moveHandle(rHandle, map.toSvgX(4.8), map.clampSvgY(map.toSvgY(Math.log10(enThermNv))));

      const rLabel = state.rOhm >= 1e3 ? `${(state.rOhm / 1e3).toFixed(1)} kΩ` : `${state.rOhm.toFixed(0)} Ω`;
      C.callout(ctx, layer, 594, 52, `Floor: ${enThermNv.toFixed(2)} nV/√Hz · 1/f corner ${fCorner >= 1e3 ? (fCorner / 1e3).toFixed(1) + "kHz" : fCorner.toFixed(0) + "Hz"}`, { anchor: "end", fontSize: 11.5, bg: "var(--cir-svg-panel)" });

      ctx.status(`4kTR @ ${state.tempK} K, ${rLabel}: ${enThermNv.toFixed(2)} nV/√Hz · RMS=${vRmsUv.toFixed(2)} µV`, "good");
      addReadout(ctx, [
        ["Resistor R", rLabel],
        ["Temp T", `${state.tempK} K`],
        ["Noise Density", `${enThermNv.toFixed(2)} nV/√Hz`, "var(--sky)"],
        ["1/f Corner f_c", fCorner >= 1000 ? `${(fCorner / 1000).toFixed(1)} kHz` : `${fCorner.toFixed(0)} Hz`],
      ]);
    }

    render();
  }

  const U5_CHAPTERS = [
    {
      id: "cmos-tline",
      tier: "ms",
      icon: "📡",
      title: "CMOS & T-Line TDR",
      prompt: "Drag the W/L ratio handle on the VTC and test coax termination ZL!",
      speech: {
        en: "Size PMOS versus NMOS transistors to shift the CMOS trip point, and match load impedance to stop transmission line reflections.",
        fr: "Ajuste le rapport PMOS/NMOS pour déplacer le seuil CMOS et adapte l'impédance pour éviter les réflexions sur la ligne.",
        zh: "调节 PMOS 与 NMOS 宽长比改变反相器翻转阈值，并匹配传输线终端阻抗以消除反射波。",
        yue: "調節 PMOS 同 NMOS 寬長比去移動 CMOS 翻轉閾值，再匹配終端阻抗嚟消除反射波。",
      },
      biggerIdea: {
        summary: "Matched CMOS switches at VDD/2 when μp(W/L)p = μn(W/L)n. Down a Z0 = 50 Ω coax, any mismatch ZL ≠ Z0 reflects a fraction Γ = (ZL − Z0)/(ZL + Z0) back to the driver.",
        formula: "Γ = (ZL − Z0) / (ZL + Z0)   |   β_ratio = (μp·Wp/Lp) / (μn·Wn/Ln)",
        note: "Open circuit (ZL = ∞) reflects +100% (+1); short circuit (ZL = 0) reflects −100% (−1); 50 Ω absorbs cleanly (Γ = 0).",
      },
      mount: (ctx) => mountCMOSTLine(wrapCtx(ctx)),
    },
    {
      id: "smith-chart-matching",
      tier: "ms",
      icon: "🎯",
      title: "Smith Chart Impedance",
      prompt: "Drag the normalized load Z on the Smith Chart to minimize |Γ| and VSWR!",
      speech: {
        en: "Drag the impedance dot toward the center of the Smith Chart to eliminate reflected power and lower VSWR to one.",
        fr: "Fais glisser le point d'impédance vers le centre de l'abaque de Smith pour annuler les réflexions.",
        zh: "把负载阻抗点拖向史密斯圆图中心，消除射频反射并使驻波比降到一比一。",
        yue: "將負載阻抗點拖去史密斯圓圖中心，消除射頻反射令駐波比降到一比一。",
      },
      biggerIdea: {
        summary: "Phillip Smith mapped the entire right-half complex impedance plane into a unit reflection circle |Γ| ≤ 1. The bullseye center is Z = Z₀ (50 Ω), where |Γ| = 0 and VSWR = 1.00!",
        formula: "Γ = (Z − Z₀) / (Z + Z₀)   ·   VSWR = (1 + |Γ|) / (1 − |Γ|)",
        note: "Powered live by StemEngines.circuits.createSignalView in Smith mode.",
      },
      mount: (ctx) => mountSmithChartMatching(wrapCtx(ctx)),
    },
    {
      id: "buck-boost-converter",
      tier: "ms",
      icon: "🔋",
      title: "Buck & Boost SMPS",
      prompt: "Drag duty cycle D to step voltage down or boost it up via inductor flux balance!",
      speech: {
        en: "Slide PWM duty cycle D to step battery voltage down in a Buck converter or boost it higher in a Boost converter.",
        fr: "Ajuste le rapport cyclique D pour abaisser ou élever la tension via l'inductance.",
        zh: "拖动占空比 D，利用电感伏秒平衡在降压与升压开关电源之间高效变换电压。",
        yue: "拖動佔空比 D，利用電感伏秒平衡喺降壓同升壓開關電源之間高效率變換電壓。",
      },
      biggerIdea: {
        summary: "By volt-second balance across an inductor in steady state, average inductor voltage over one switching period must be zero. That gives Buck Vout = D·Vin and Boost Vout = Vin/(1−D) with > 90% efficiency!",
        formula: "Buck: V_out = D · V_in   |   Boost: V_out = V_in / (1 − D)",
        note: "Unlike resistive regulators, switching converters shuttle energy in magnetic fields instead of burning it as heat.",
      },
      mount: (ctx) => mountBuckBoostConverter(wrapCtx(ctx)),
    },
    {
      id: "pll-lock-transient",
      tier: "ms",
      icon: "🔒",
      title: "PLL Lock Transient",
      prompt: "Tune loop damping ζ to watch the VCO lock cleanly onto the reference clock!",
      speech: {
        en: "Adjust loop filter damping zeta so the voltage-controlled oscillator locks quickly without wild ringing.",
        fr: "Règle l'amortissement zêta de la boucle à verrouillage de phase pour stabiliser le VCO rapidement.",
        zh: "调节锁相环阻尼比 ζ，让压控振荡器既快速锁定又不产生剧烈振铃。",
        yue: "調節鎖相環阻尼比 ζ，令壓控振盪器又快鎖定又唔會過度震盪。",
      },
      biggerIdea: {
        summary: "A Phase-Locked Loop compares reference and VCO phase, pushing a charge pump through a loop filter. Too little damping (ζ < 0.4) causes frequency ringing; ζ ≈ 0.71 locks fastest with tiny overshoot.",
        formula: "H(s) = (2ζωₙs + ωₙ²) / (s² + 2ζωₙs + ωₙ²)",
        note: "Every GHz CPU and Wi-Fi radio multiplies a quiet MHz quartz crystal using a PLL.",
      },
      mount: (ctx) => mountPLLLockTransient(wrapCtx(ctx)),
    },
    {
      id: "bandgap-reference",
      tier: "ms",
      icon: "🌡️",
      title: "Bandgap Reference 1.2V",
      prompt: "Balance CTAT V_BE with PTAT ΔV_BE to hold 1.22 V steady across −40..125 °C!",
      speech: {
        en: "Mix a falling transistor diode voltage with a rising thermal voltage difference to build a flat temperature-proof reference.",
        fr: "Combine une tension V_BE décroissante avec un écart thermique croissant pour obtenir une référence stable.",
        zh: "把负温度系数的 VBE 与正温度系数的 ΔVBE 按比例相加，抵消温漂得到稳定的 1.2 伏带隙基准。",
        yue: "將負溫度係數嘅 VBE 同正溫度係數嘅 ΔVBE 按比例相加，抵消溫漂得到穩定嘅 1.2 伏基準電壓。",
      },
      biggerIdea: {
        summary: "A silicon diode drop V_BE falls by −2.0 mV/K as chips heat up (CTAT). Adding K times ΔV_BE = (kT/q)ln(N) (which rises with temperature, PTAT) cancels the slope right near silicon's 1.22 V bandgap!",
        formula: "V_ref = V_BE(T) + K · (kT / q) ln(N) ≈ 1.22 V",
        note: "Try setting K = 10.1 to flatten the green V_ref line across the entire 165 °C range!",
      },
      mount: (ctx) => mountBandgapReference(wrapCtx(ctx)),
    },
    {
      id: "sigma-delta-adc",
      tier: "ms",
      icon: "🎚️",
      title: "Sigma-Delta ΔΣ ADC",
      prompt: "Drag DC input and switch 1st/2nd-order ΔΣ to push noise out of band!",
      speech: {
        en: "Oversample a one-bit modulator and watch feedback shape quantization noise away from low frequencies.",
        fr: "Suréchantillonne un modulateur un bit pour repousser le bruit de quantification hors de la bande utile.",
        zh: "用高速过采样与积分反馈把一比特量化噪声推向高频段，从而在低频带内获得极高分辨率。",
        yue: "用高速過取樣同積分反饋將一位元量化雜訊推去高頻，喺低頻段攞到超高解像度。",
      },
      biggerIdea: {
        summary: "Instead of building 24-bit precision resistors, a ΔΣ ADC toggles a simple 1-bit DAC at megahertz speed! Feedback differentiates quantization error by (1 − z⁻¹)^L, shoving noise above the signal band.",
        formula: "NTF(z) = (1 − z⁻¹)^L   ·   +9 dB/octave (L=1) or +15 dB/octave (L=2)",
        note: "Powered live by StemEngines.circuits.fftRadix2.",
      },
      mount: (ctx) => mountSigmaDeltaADC(wrapCtx(ctx)),
    },
    {
      id: "switched-cap-filter",
      tier: "ms",
      icon: "⏱️",
      title: "Switched-Cap Resistor",
      prompt: "Drag clock rate f_clk to emulate a precision resistor R_eq = 1/(f_clk·C_s)!",
      speech: {
        en: "Shuttle tiny packets of charge back and forth with non-overlapping clocks to replace huge resistors on a silicon chip.",
        fr: "Transfère des paquets de charge à la fréquence d'horloge pour émuler une grande résistance sur puce.",
        zh: "用两相不交叠时钟控制小电容反复搬运电荷包，在芯片上精准等效出兆欧级大电阻。",
        yue: "用兩相唔重疊時鐘控制細電容搬運電荷包，喺晶片上面精準模擬出大電阻。",
      },
      biggerIdea: {
        summary: "Big accurate resistors waste massive silicon area, but capacitor ratios and quartz clock frequencies are ultra-accurate! Transferring Q = C_s·ΔV at rate f_clk gives exact equivalent resistance R_eq = 1/(f_clk·C_s).",
        formula: "R_eq = 1 / (f_clk · C_s)   ·   f_cutoff ∝ f_clk · (C_s / C_int)",
        note: "Changing clock frequency tunes a switched-capacitor filter smoothly with zero physical trimming!",
      },
      mount: (ctx) => mountSwitchedCapFilter(wrapCtx(ctx)),
    },
    {
      id: "thermal-flicker-noise",
      tier: "ms",
      icon: "🌫️",
      title: "Thermal & 1/f Noise PSD",
      prompt: "Drag resistor R and cool temperature T to shift Johnson 4kTR and 1/f noise!",
      speech: {
        en: "Lower resistance or cool the resistor down to shrink thermal electron jiggling above the one-over-f corner.",
        fr: "Réduis la résistance ou refroidis le composant pour abaisser le bruit thermique de Johnson.",
        zh: "减小电阻或降低温度可以压低热噪声基底，观察低频 1/f 闪烁噪声拐角频率的变化。",
        yue: "減細電阻或者降溫可以壓低熱雜訊基底，同時睇到低頻 1/f 閃爍雜訊拐點點樣郁。",
      },
      biggerIdea: {
        summary: "Thermal agitation of electrons creates flat white Johnson-Nyquist noise S_v = 4kTR, while crystal-interface traps create low-frequency 1/f flicker noise. Cooling from 300 K to 4 K cuts thermal noise power 75×!",
        formula: "S_v(f) = 4 k_B T R + K_f / f   ·   v_rms = √(4 k_B T R Δf)",
        note: "At 300 K, a 10 kΩ resistor produces ~12.9 nV/√Hz of unavoidable thermal hiss.",
      },
      mount: (ctx) => mountThermalFlickerNoise(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("circuits", "u5-rf-power-mixed-signal", U5_CHAPTERS);
})();
