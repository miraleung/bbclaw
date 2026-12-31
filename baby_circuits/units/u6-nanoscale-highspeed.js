/* Unit 6 · S-Params, Chaos & Nanoscale CMOS (MS/PhD, 8 chapters) */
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
    moveHandle,
    rafLoop,
    createCanvasStage,
  } = H;

  // 6.1 2-Port S-Parameters (S11, S21)
  function mountSParameters2Port(ctx) {
    const svg = ctx.svg("2-port scattering S-parameters S11 and S21", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { freqGhz: 2.4, cPf: 1.5 }; // series L=3nH, shunt C
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    function sParams(fGhz) {
      // Lossless 2-port L-C low-pass section between Z0=50 ports
      const w = 2 * Math.PI * fGhz * 1e9;
      const L = 4.5e-9;
      const Cap = state.cPf * 1e-12;
      const Z0 = 50;
      const xL = w * L;
      const bC = w * Cap;
      // ABCD of series jxL and shunt jbC: [1 - xL*bC, jxL; jbC, 1]
      const A = 1 - xL * bC;
      const B = xL; // j*B
      const Cval = bC; // j*Cval
      const D = 1;
      const denRe = A + D;
      const denIm = B / Z0 + Cval * Z0;
      const numRe = A - D;
      const numIm = B / Z0 - Cval * Z0;
      const denMag = Math.hypot(denRe, denIm);
      const s11 = clamp(Math.hypot(numRe, numIm) / Math.max(1e-6, denMag), 1e-4, 0.9999);
      const s21 = clamp(2 / Math.max(1e-6, denMag), 1e-4, 1.0);
      return {
        s11,
        s21,
        s11Db: 20 * Math.log10(s11),
        s21Db: 20 * Math.log10(s21),
      };
    }

    const fHandle = ctx.handle(handleLayer, 320, 120, {
      color: "#0ea5e9",
      r: 12,
      hitR: 25,
      label: "f",
      pulse: true,
      attrs: { "aria-label": "Drag GHz frequency probe" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          state.freqGhz = clamp(map.toDataX(px), 0.2, 10.0);
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 0.8, label: "C=0.8 pF" },
          { value: 1.5, label: "C=1.5 pF" },
          { value: 3.0, label: "C=3.0 pF" },
        ],
        state.cPf,
        (v) => {
          state.cPf = Number(v);
          render();
        },
      ),
      ctx.btn("2.4 GHz Wi-Fi", () => {
        state.freqGhz = 2.4;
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
        { x: [0, 10], y: [-32, 2] },
        { xLabel: "Frequency (GHz)", yLabel: "|S11|, |S21| (dB)" },
      );

      let d11 = "", d21 = "";
      for (let i = 0; i <= 100; i++) {
        const f = 0.2 + (i / 100) * 9.8;
        const sp = sParams(f);
        const sx = map.toSvgX(f);
        d11 += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${map.clampSvgY(map.toSvgY(sp.s11Db)).toFixed(1)} `;
        d21 += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${map.clampSvgY(map.toSvgY(sp.s21Db)).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: d11, fill: "none", stroke: "#ef4444", "stroke-width": 3 });
      ctx.shape(layer, "path", { d: d21, fill: "none", stroke: "#16a34a", "stroke-width": 3.4 });

      const sp = sParams(state.freqGhz);
      moveHandle(fHandle, map.toSvgX(state.freqGhz), map.clampSvgY(map.toSvgY(sp.s21Db)));
      ctx.shape(layer, "circle", { cx: map.toSvgX(state.freqGhz), cy: map.clampSvgY(map.toSvgY(sp.s11Db)), r: 6, fill: "#ef4444", stroke: "#ffffff", "stroke-width": 2 });

      const unitarity = sp.s11 * sp.s11 + sp.s21 * sp.s21;
      C.callout(ctx, layer, 380, 314, `|S11|²+|S21|² = ${unitarity.toFixed(3)}`, { fontSize: 12, bg: "var(--cir-svg-panel)" });

      ctx.status(`@ ${state.freqGhz.toFixed(1)} GHz · S21=${sp.s21Db.toFixed(1)} dB · S11=${sp.s11Db.toFixed(1)} dB`, sp.s21Db > -3 ? "good" : "warn");
      addReadout(ctx, [
        ["Frequency", `${state.freqGhz.toFixed(2)} GHz`],
        ["Transmission S21", `${sp.s21Db.toFixed(2)} dB`, "var(--success)"],
        ["Reflection S11", `${sp.s11Db.toFixed(2)} dB`, "var(--coral)"],
        ["Lossless Check", `${unitarity.toFixed(4)} = 1`],
      ]);
    }

    render();
  }

  // 6.2 Distributed RC Elmore Delay & Repeaters
  function mountElmoreDelayTrees(ctx) {
    const svg = ctx.svg("Elmore RC wire delay and repeater buffers", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { lenMm: 8, repeaters: 1 }; // len 1..12 mm, repeaters 1,2,4,8
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    // r_w = 80 Ohm/mm, c_w = 200 fF/mm, t_buf = 25 ps
    const RW = 80;
    const CW = 0.2e-12;
    function elmorePs(len, k) {
      const segL = len / k;
      const rcSeg = 0.5 * (RW * segL) * (CW * segL) * 1e12; // ps
      const bufDelay = (k - 1) * 28; // ps per inserted repeater
      return k * rcSeg + bufDelay;
    }

    const lHandle = ctx.handle(handleLayer, 320, 180, {
      color: "#0ea5e9",
      r: 12,
      hitR: 25,
      label: "L",
      pulse: true,
      attrs: { "aria-label": "Drag interconnect wire length" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          state.lenMm = Math.round(clamp(map.toDataX(px), 1, 12) * 2) / 2;
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 1, label: "No Repeater (1)" },
          { value: 2, label: "2 Segs" },
          { value: 4, label: "4 Segs" },
          { value: 8, label: "8 Segs" },
        ],
        state.repeaters,
        (v) => {
          state.repeaters = Number(v);
          render();
        },
      ),
    ]);

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [0, 12.5], y: [0, 1250] },
        { xLabel: "Wire Length L (mm)", yLabel: "Elmore Delay (ps)" },
      );

      // Unbuffered O(L^2) dashed reference
      let dUnbuf = "", dActive = "";
      for (let i = 0; i <= 60; i++) {
        const L = (i / 60) * 12;
        const t1 = elmorePs(L, 1);
        const tk = elmorePs(L, state.repeaters);
        const sx = map.toSvgX(L);
        dUnbuf += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${map.clampSvgY(map.toSvgY(t1)).toFixed(1)} `;
        dActive += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${map.clampSvgY(map.toSvgY(tk)).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: dUnbuf, fill: "none", stroke: "#ef4444", "stroke-width": 2, "stroke-dasharray": "5 5" });
      ctx.shape(layer, "path", { d: dActive, fill: "none", stroke: "#16a34a", "stroke-width": 3.5 });

      const dNow = elmorePs(state.lenMm, state.repeaters);
      const dRaw = elmorePs(state.lenMm, 1);
      moveHandle(lHandle, map.toSvgX(state.lenMm), map.clampSvgY(map.toSvgY(dNow)));

      const speedup = safeDiv(dRaw, dNow, 1);
      C.callout(ctx, layer, 230, 62, `${state.repeaters} segs: ${dNow.toFixed(0)} ps (${speedup.toFixed(1)}× faster vs unbuffered)`, { fontSize: 11.5, bg: "var(--cir-svg-panel)" });

      ctx.status(`L = ${state.lenMm} mm · Delay = ${dNow.toFixed(0)} ps (vs ${dRaw.toFixed(0)} ps unbuffered)`, speedup >= 1.5 ? "good" : "warn");
      addReadout(ctx, [
        ["Wire Length L", `${state.lenMm} mm`],
        ["Segments / Buffers", `${state.repeaters} (${state.repeaters - 1} bufs)`],
        ["Elmore Delay", `${dNow.toFixed(0)} ps`, "var(--success)"],
        ["Speedup vs O(L²)", `${speedup.toFixed(2)}×`],
      ]);
    }

    render();
  }

  // 6.3 Harmonic Distortion & IP3 Intermodulation
  function mountHarmonicIP3(ctx) {
    const svg = ctx.svg("RF amplifier fundamental vs IMD3 and IIP3 intercept", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { pInDbm: -15, gainDb: 14, iip3Dbm: 5 };
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    const pHandle = ctx.handle(handleLayer, 280, 180, {
      color: "#d97706",
      r: 12,
      hitR: 25,
      label: "P",
      pulse: true,
      attrs: { "aria-label": "Drag input RF power dBm" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          state.pInDbm = Math.round(clamp(map.toDataX(px), -40, 10));
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup([0, 5, 12].map((v) => ({ value: v, label: `IIP3=${v}dBm` })), state.iip3Dbm, (v) => {
        state.iip3Dbm = Number(v);
        render();
      }),
      ctx.btn("Low Noise (−30 dBm)", () => {
        state.pInDbm = -30;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [-42, 16], y: [-110, 40] },
        { xLabel: "P_in (dBm)", yLabel: "P_out (dBm)" },
      );

      // Fundamental: P_out1 = P_in + G (slope 1:1)
      // IMD3: P_out3 = 3*P_in - 2*IIP3 + G (slope 3:1)
      const p1Start = -40 + state.gainDb;
      const p1End = 15 + state.gainDb;
      ctx.shape(layer, "line", { x1: map.toSvgX(-40), y1: map.clampSvgY(map.toSvgY(p1Start)), x2: map.toSvgX(15), y2: map.clampSvgY(map.toSvgY(p1End)), stroke: "#0ea5e9", "stroke-width": 3.2 });

      const p3Start = 3 * -40 - 2 * state.iip3Dbm + state.gainDb;
      const p3End = 3 * 15 - 2 * state.iip3Dbm + state.gainDb;
      ctx.shape(layer, "line", { x1: map.toSvgX(-40), y1: map.clampSvgY(map.toSvgY(p3Start)), x2: map.toSvgX(15), y2: map.clampSvgY(map.toSvgY(p3End)), stroke: "#ef4444", "stroke-width": 3.2 });

      const oip3 = state.iip3Dbm + state.gainDb;
      ctx.shape(layer, "circle", { cx: map.toSvgX(state.iip3Dbm), cy: map.toSvgY(oip3), r: 7, fill: "#7c3aed", stroke: "#ffffff", "stroke-width": 2 });

      const pFund = state.pInDbm + state.gainDb;
      const pImd3 = 3 * state.pInDbm - 2 * state.iip3Dbm + state.gainDb;
      const sfdr = pFund - pImd3;

      moveHandle(pHandle, map.toSvgX(state.pInDbm), map.clampSvgY(map.toSvgY(pFund)));
      ctx.shape(layer, "circle", { cx: map.toSvgX(state.pInDbm), cy: map.clampSvgY(map.toSvgY(pImd3)), r: 6, fill: "#ef4444", stroke: "#ffffff", "stroke-width": 2 });

      C.callout(ctx, layer, 225, 60, `OIP3 = ${oip3} dBm · IMD3 margin = ${sfdr.toFixed(1)} dBc`, { fontSize: 12, bg: "var(--cir-svg-panel)" });

      ctx.status(`P_in=${state.pInDbm} dBm · Fund=${pFund} dBm · IMD3=${pImd3} dBm (${sfdr.toFixed(0)} dBc)`, sfdr >= 40 ? "good" : "warn");
      addReadout(ctx, [
        ["Input P_in", `${state.pInDbm} dBm`],
        ["Fundamental (1:1)", `${pFund} dBm`, "var(--sky)"],
        ["IMD3 Spur (3:1)", `${pImd3} dBm`, "var(--coral)"],
        ["IIP3 / OIP3", `${state.iip3Dbm} / ${oip3} dBm`],
      ]);
    }

    render();
  }

  // 6.4 Chaotic Chua Circuit Attractor (<canvas> + SVG overlay)
  function mountChuaChaosAttractor(ctx) {
    const { g2d, svg } = createCanvasStage(ctx, "Chua double-scroll chaotic attractor");

    // Chua dimensionless ODE: dx/dt = alpha*(y - x - f(x)), dy/dt = x - y + z, dz/dt = -beta*y
    // f(x) = m1*x + 0.5*(m0 - m1)*(|x+1| - |x-1|)
    const state = { alpha: 9.2, beta: 14.286, m0: -1.143, m1: -0.714, x: 0.7, y: 0.0, z: 0.0, pts: [] };
    const ax0 = 56, ax1 = 276, ay = 362;

    panelBox(ctx, svg, 24, 326, 286, 56, { rx: 14, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "text", { x: ax0, y: 344, "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Bifurcation α (6.0 – 10.5)" });
    ctx.shape(svg, "line", { x1: ax0, y1: ay, x2: ax1, y2: ay, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });

    const aHandle = ctx.handle(svg, lerp(ax0, ax1, (state.alpha - 6.0) / 4.5), ay, {
      color: "#7c3aed",
      r: 12,
      hitR: 25,
      label: "α",
      pulse: true,
      attrs: { "aria-label": "Drag Chua alpha parameter" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - ax0) / (ax1 - ax0), 0, 1);
          state.alpha = Math.round((6.0 + t * 4.5) * 10) / 10;
          resetTraj(false);
        },
      },
    });

    function chuaF(x) {
      return state.m1 * x + 0.5 * (state.m0 - state.m1) * (Math.abs(x + 1) - Math.abs(x - 1));
    }

    function rk4Chua(dt) {
      const deriv = (x, y, z) => [
        state.alpha * (y - x - chuaF(x)),
        x - y + z,
        -state.beta * y,
      ];
      const [k1x, k1y, k1z] = deriv(state.x, state.y, state.z);
      const [k2x, k2y, k2z] = deriv(state.x + 0.5 * dt * k1x, state.y + 0.5 * dt * k1y, state.z + 0.5 * dt * k1z);
      const [k3x, k3y, k3z] = deriv(state.x + 0.5 * dt * k2x, state.y + 0.5 * dt * k2y, state.z + 0.5 * dt * k2z);
      const [k4x, k4y, k4z] = deriv(state.x + dt * k3x, state.y + dt * k3y, state.z + dt * k3z);
      state.x = clamp(state.x + (dt / 6) * (k1x + 2 * k2x + 2 * k3x + k4x), -8, 8);
      state.y = clamp(state.y + (dt / 6) * (k1y + 2 * k2y + 2 * k3y + k4y), -8, 8);
      state.z = clamp(state.z + (dt / 6) * (k1z + 2 * k2z + 2 * k3z + k4z), -8, 8);
    }

    function resetTraj(kick = true) {
      moveHandle(aHandle, lerp(ax0, ax1, (state.alpha - 6.0) / 4.5), ay);
      if (kick) {
        state.x = 0.7;
        state.y = 0.0;
        state.z = 0.0;
      }
      state.pts = [];
      for (let i = 0; i < 450; i++) {
        rk4Chua(0.025);
        state.pts.push([state.x, state.y, state.z]);
      }
    }

    ctrlRow(ctx, [
      ctx.btn("Limit Cycle (α=7.5)", () => {
        state.alpha = 7.5;
        ctx.sfx.pop();
        resetTraj(true);
      }),
      ctx.btn("Double Scroll (9.2)", () => {
        state.alpha = 9.2;
        ctx.sfx.win();
        resetTraj(true);
      }, { primary: true }),
      ctx.btn("Kick State", () => {
        state.x += 0.35;
        ctx.sfx.pop();
      }),
    ]);

    resetTraj(true);

    rafLoop(ctx, () => {
      for (let s = 0; s < 5; s++) {
        rk4Chua(0.022);
        state.pts.push([state.x, state.y, state.z]);
        if (state.pts.length > 900) state.pts.shift();
      }

      g2d.fillStyle = "#090e1a";
      g2d.fillRect(0, 0, 640, 400);

      g2d.strokeStyle = "rgba(148, 163, 184, 0.16)";
      g2d.lineWidth = 1;
      g2d.beginPath();
      g2d.moveTo(40, 200);
      g2d.lineTo(600, 200);
      g2d.moveTo(320, 24);
      g2d.lineTo(320, 340);
      g2d.stroke();

      g2d.fillStyle = "#cbd5e1";
      g2d.font = "700 13px system-ui, sans-serif";
      g2d.fillText("Chua Circuit Phase Portrait (v₁ vs v₂)", 28, 30);

      for (let i = 1; i < state.pts.length; i++) {
        const [x0, y0] = state.pts[i - 1];
        const [x1, y1] = state.pts[i];
        const u = i / state.pts.length;
        g2d.strokeStyle = `hsla(${195 + u * 130}, 90%, 62%, ${0.18 + u * 0.82})`;
        g2d.lineWidth = 1.8;
        g2d.beginPath();
        g2d.moveTo(320 + x0 * 95, 190 - y0 * 170);
        g2d.lineTo(320 + x1 * 95, 190 - y1 * 170);
        g2d.stroke();
      }

      const [hx, hy] = state.pts[state.pts.length - 1] || [0, 0];
      g2d.fillStyle = "#facc15";
      g2d.beginPath();
      g2d.arc(320 + hx * 95, 190 - hy * 170, 5, 0, Math.PI * 2);
      g2d.fill();

      const regime = state.alpha < 8.3 ? "Periodic Limit Cycle" : "Double-Scroll Chaos!";
      ctx.status(`Chua α = ${state.alpha.toFixed(1)} · ${regime} · v₁=${state.x.toFixed(2)}`, state.alpha >= 8.3 ? "good" : "warn");
      addReadout(ctx, [
        ["Conductance α", state.alpha.toFixed(2)],
        ["Attractor Regime", regime, state.alpha >= 8.3 ? "var(--violet)" : "var(--sky)"],
        ["Node v₁ / v₂", `${state.x.toFixed(2)} / ${state.y.toFixed(2)}`],
        ["Inductor i_L", state.z.toFixed(2)],
      ]);
    });
  }

  // 6.5 Subthreshold Exponential CMOS & Neuromorphic Synapse
  function mountSubthresholdNeuromorphic(ctx) {
    const svg = ctx.svg("Subthreshold CMOS neuromorphic integrate and fire", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { vg: 0.42, vMem: 0.1, spikes: 0, t: 0, hist: new Array(90).fill(0.1) };
    const vx0 = 60, vx1 = 275, vy = 336;
    panelBox(ctx, svg, 20, 20, 600, 360, { rx: 22 });

    // Dark spike oscilloscope
    const sx0 = 56, sx1 = 588, syBot = 270, syTop = 64;
    ctx.shape(svg, "rect", { x: 36, y: 36, width: 568, height: 256, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 320, y: 58, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "Silicon Neuron Membrane V_mem(t) — Subthreshold I_syn ∝ exp(κ·V_G / V_T)" });
    const threshY = lerp(syBot, syTop, 0.72);
    ctx.shape(svg, "line", { x1: sx0, y1: threshY, x2: sx1, y2: threshY, stroke: "#ef4444", "stroke-width": 1.6, "stroke-dasharray": "5 4" });
    ctx.shape(svg, "text", { x: sx1 - 4, y: threshY - 6, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "#f87171", text: "Spike Threshold" });

    const wavePath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3 });

    ctx.shape(svg, "text", { x: vx0, y: 316, "font-size": 12, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag Subthreshold V_G (0.25 – 0.65 V)" });
    ctx.shape(svg, "line", { x1: vx0, y1: vy, x2: vx1, y2: vy, stroke: "var(--line-strong)", "stroke-width": 7, "stroke-linecap": "round" });

    const vgHandle = ctx.handle(svg, lerp(vx0, vx1, (state.vg - 0.25) / 0.4), vy, {
      color: "#0284c7",
      r: 12,
      hitR: 25,
      label: "Vg",
      pulse: true,
      attrs: { "aria-label": "Drag subthreshold gate voltage" },
      onDrag: {
        onMove(px) {
          const t = clamp((px - vx0) / (vx1 - vx0), 0, 1);
          state.vg = Math.round((0.25 + t * 0.4) * 100) / 100;
          moveHandle(vgHandle, lerp(vx0, vx1, t), vy);
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("Inject Spike Pulse", () => {
        state.vMem = Math.min(0.95, state.vMem + 0.45);
        ctx.sfx.chime();
      }, { primary: true }),
      ctx.btn("Quiet (0.30 V)", () => {
        state.vg = 0.30;
        moveHandle(vgHandle, lerp(vx0, vx1, (0.30 - 0.25) / 0.4), vy);
        ctx.sfx.pop();
      }),
      ctx.btn("Fast Spike (0.58 V)", () => {
        state.vg = 0.58;
        moveHandle(vgHandle, lerp(vx0, vx1, (0.58 - 0.25) / 0.4), vy);
        ctx.sfx.pop();
      }),
    ]);

    rafLoop(ctx, (dt) => {
      // Subthreshold current exp(kappa*(Vg - 0.45)/Vt_eff)
      const iSyn = 0.35 * Math.exp((state.vg - 0.42) / 0.065);
      const leak = 0.35 * state.vMem;
      state.vMem += (iSyn - leak) * dt * 1.4;
      if (state.vMem >= 0.72) {
        state.spikes++;
        state.vMem = 0.08;
        state.hist.push(1.0); // draw tall spike peak
      } else {
        state.hist.push(state.vMem);
      }
      if (state.hist.length > 90) state.hist.shift();

      const d = state.hist
        .map((v, i) => {
          const x = sx0 + (i / 89) * (sx1 - sx0);
          const y = lerp(syBot, syTop, clamp(v, 0, 1));
          return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ");
      wavePath.setAttribute("d", d);

      const iPa = Math.exp((state.vg - 0.35) / 0.036) * 10; // picoamps
      ctx.status(`Subthreshold V_G = ${state.vg.toFixed(2)} V · I_syn ≈ ${iPa.toFixed(0)} pA · Spikes: ${state.spikes}`, "good");
      addReadout(ctx, [
        ["Gate V_G (<V_th)", `${state.vg.toFixed(2)} V`],
        ["Synapse Current", `${iPa >= 1000 ? (iPa / 1000).toFixed(2) + " nA" : iPa.toFixed(0) + " pA"}`, "var(--sky)"],
        ["Membrane V_mem", `${state.vMem.toFixed(2)} V`],
        ["Total Spikes", String(state.spikes)],
      ]);
    });
  }

  // 6.6 Cryogenic 4K CMOS Threshold Shift
  function mountCryo4KCMOS(ctx) {
    const svg = ctx.svg("Cryogenic 4K CMOS subthreshold slope", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { tempK: 270 }; // 4..300 K
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    function vthAtT(T) {
      return 0.45 + 0.25 * ((300 - T) / 296);
    }
    function ssMvDec(T) {
      // Physical SS = ln(10)*n*kT/q, floored at ~5 mV/dec due to band tails at 4K
      return Math.max(4.5, 60 * 1.15 * (T / 300));
    }

    const tHandle = ctx.handle(handleLayer, 320, 180, {
      color: "#0284c7",
      r: 12,
      hitR: 25,
      label: "T",
      pulse: true,
      attrs: { "aria-label": "Drag temperature from 300K to 4K" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          // Dragging left/right shifts along Vth -> maps cleanly to T in [4, 300]
          const v = clamp(map.toDataX(px), 0.45, 0.7);
          state.tempK = Math.round(clamp(300 - ((v - 0.45) / 0.25) * 296, 4, 300));
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.btn("300 K (Room)", () => {
        state.tempK = 300;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("77 K (LN₂)", () => {
        state.tempK = 77;
        ctx.sfx.pop();
        render();
      }),
      ctx.btn("4 K (Cryo-CMOS)", () => {
        state.tempK = 4;
        ctx.sfx.win();
        render();
      }, { primary: true }),
    ]);

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [0, 1.0], y: [-12, -2] },
        { xLabel: "V_GS (V)", yLabel: "log₁₀(I_D A)" },
      );

      // Room 300 K reference curve
      function logId(vgs, T) {
        const vth = vthAtT(T);
        const ssV = ssMvDec(T) / 1000;
        if (vgs < vth) return clamp(-3 - (vth - vgs) / ssV, -12, -2.2);
        return clamp(-3 + Math.log10(1 + Math.pow((vgs - vth) * 8, 1.6)), -12, -2.1);
      }

      let d300 = "", dCur = "";
      for (let i = 0; i <= 90; i++) {
        const v = i / 90;
        d300 += `${i === 0 ? "M" : "L"}${map.toSvgX(v).toFixed(1)},${map.toSvgY(logId(v, 300)).toFixed(1)} `;
        dCur += `${i === 0 ? "M" : "L"}${map.toSvgX(v).toFixed(1)},${map.toSvgY(logId(v, state.tempK)).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: d300, fill: "none", stroke: "#94a3b8", "stroke-width": 2, "stroke-dasharray": "5 5" });
      ctx.shape(layer, "path", { d: dCur, fill: "none", stroke: "#0ea5e9", "stroke-width": 3.4 });

      const vth = vthAtT(state.tempK);
      const ss = ssMvDec(state.tempK);
      moveHandle(tHandle, map.toSvgX(vth), map.toSvgY(-3.0));

      C.callout(ctx, layer, 594, 314, `T=${state.tempK} K · SS=${ss.toFixed(1)} mV/dec · Vth=${vth.toFixed(2)} V`, { anchor: "end", fontSize: 12, bg: "var(--cir-svg-panel)" });

      ctx.status(`Cryo T=${state.tempK} K · Subthreshold Swing = ${ss.toFixed(1)} mV/dec · Vth = ${vth.toFixed(2)} V`, state.tempK <= 10 ? "good" : "warn");
      addReadout(ctx, [
        ["Temperature", `${state.tempK} K`],
        ["Threshold V_th", `${vth.toFixed(3)} V`],
        ["Subthreshold SS", `${ss.toFixed(1)} mV/dec`, "var(--sky)"],
        ["Off-Leakage Drop", state.tempK <= 10 ? "> 10⁸× Lower!" : "Moderate"],
      ]);
    }

    render();
  }

  // 6.7 FinFET / GAA Nanosheet Short-Channel DIBL
  function mountFinFETGAADIBL(ctx) {
    const svg = ctx.svg("FinFET and GAA nanosheet DIBL", "0 0 640 400");
    ctx.stage.append(svg);

    const archs = {
      planar: { label: "Planar 2D", lambda: 16, diblScale: 120 },
      finfet: { label: "3D FinFET", lambda: 7.5, diblScale: 45 },
      gaa: { label: "GAA Nanosheet", lambda: 4.5, diblScale: 18 },
    };
    const state = { arch: "finfet", lgNm: 14 }; // Lg 5..45 nm
    const layer = ctx.shape(svg, "g", {});
    const handleLayer = ctx.shape(svg, "g", {});
    let map = null;

    function vthCurve(lg, archKey, vds) {
      const a = archs[archKey];
      const rolloff = 0.42 * Math.exp(-lg / a.lambda);
      const dibl = (a.diblScale / 1000) * Math.exp(-lg / (a.lambda * 1.4)) * vds;
      return clamp(0.45 - rolloff - dibl, 0.02, 0.5);
    }

    const lgHandle = ctx.handle(handleLayer, 320, 180, {
      color: "#0f6e56",
      r: 12,
      hitR: 25,
      label: "Lg",
      pulse: true,
      attrs: { "aria-label": "Drag gate length Lg" },
      onDrag: {
        onMove(px) {
          if (!map) return;
          state.lgNm = Math.round(clamp(map.toDataX(px), 5, 45));
          render();
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "planar", label: "Planar" },
          { value: "finfet", label: "FinFET" },
          { value: "gaa", label: "GAA Sheet" },
        ],
        state.arch,
        (v) => {
          state.arch = v;
          render();
        },
      ),
    ]);

    function render() {
      layer.replaceChildren();
      map = C.axes(
        ctx,
        layer,
        { x: 56, y: 26, w: 548, h: 334 },
        { x: [4, 46], y: [0, 0.52] },
        { xLabel: "Gate Length Lg (nm)", yLabel: "V_th (V)" },
      );

      let dLow = "", dHigh = "";
      for (let i = 0; i <= 60; i++) {
        const lg = lerp(5, 45, i / 60);
        const sx = map.toSvgX(lg);
        dLow += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${map.toSvgY(vthCurve(lg, state.arch, 0.05)).toFixed(1)} `;
        dHigh += `${i === 0 ? "M" : "L"}${sx.toFixed(1)},${map.toSvgY(vthCurve(lg, state.arch, 1.0)).toFixed(1)} `;
      }
      ctx.shape(layer, "path", { d: dLow, fill: "none", stroke: "#0ea5e9", "stroke-width": 3 });
      ctx.shape(layer, "path", { d: dHigh, fill: "none", stroke: "#ef4444", "stroke-width": 3 });

      const vLow = vthCurve(state.lgNm, state.arch, 0.05);
      const vHigh = vthCurve(state.lgNm, state.arch, 1.0);
      const diblMvV = ((vLow - vHigh) / 0.95) * 1000;
      moveHandle(lgHandle, map.toSvgX(state.lgNm), map.toSvgY(vLow));

      C.callout(ctx, layer, 455, 62, `${archs[state.arch].label} @ ${state.lgNm}nm: DIBL=${diblMvV.toFixed(0)} mV/V`, { fontSize: 12, bg: "var(--cir-svg-panel)" });

      ctx.status(`${archs[state.arch].label} (Lg=${state.lgNm} nm) · DIBL = ${diblMvV.toFixed(0)} mV/V`, diblMvV < 45 ? "good" : "warn");
      addReadout(ctx, [
        ["Architecture", archs[state.arch].label],
        ["Gate Length Lg", `${state.lgNm} nm`],
        ["Vth (0.05V / 1.0V)", `${vLow.toFixed(3)} / ${vHigh.toFixed(3)} V`],
        ["DIBL", `${diblMvV.toFixed(1)} mV/V`, diblMvV < 45 ? "var(--success)" : "var(--coral)"],
      ]);
    }

    render();
  }

  // 6.8 High-Speed SerDes Eye Diagram & Equalization (<canvas> + SVG handle)
  function mountSerDesEyeEqualization(ctx) {
    const { g2d, svg } = createCanvasStage(ctx, "28 Gbps SerDes eye diagram and CTLE DFE equalization");

    const state = { ctle: 0.2, dfe: 0.0, lossDb: 18 };
    const cx0 = 56, cx1 = 276, cy = 362;
    panelBox(ctx, svg, 24, 326, 286, 56, { rx: 14, fill: "var(--cir-svg-panel)" });
    ctx.shape(svg, "text", { x: cx0, y: 344, "font-size": 11.5, "font-weight": 800, fill: "var(--cir-svg-ink)", text: "Drag CTLE Peaking (0 – 100%)" });
    ctx.shape(svg, "line", { x1: cx0, y1: cy, x2: cx1, y2: cy, stroke: "var(--line-strong)", "stroke-width": 6, "stroke-linecap": "round" });

    const eqHandle = ctx.handle(svg, lerp(cx0, cx1, state.ctle), cy, {
      color: "#0ea5e9",
      r: 12,
      hitR: 25,
      label: "EQ",
      pulse: true,
      attrs: { "aria-label": "Drag CTLE equalization strength" },
      onDrag: {
        onMove(px) {
          state.ctle = clamp((px - cx0) / (cx1 - cx0), 0, 1);
          drawEye();
        },
      },
    });

    const btnDfe = ctx.btn("1-Tap DFE: OFF", () => {
      state.dfe = state.dfe > 0 ? 0 : 0.75;
      ctx.sfx.pop();
      drawEye();
    }, { primary: true });
    ctrlRow(ctx, [
      btnDfe,
      ctx.btn("Optimal EQ", () => {
        state.ctle = 0.85;
        state.dfe = 0.75;
        ctx.sfx.win();
        drawEye();
      }),
      ctx.btn("No EQ (Closed)", () => {
        state.ctle = 0;
        state.dfe = 0;
        ctx.sfx.boing();
        drawEye();
      }),
    ]);

    // Deterministic PRBS-like bit sequence for reproducible eye traces
    const bits = Array.from({ length: 64 }, (_, i) => (((i * 17 + 7) % 11) > 5 ? 1 : -1));

    function drawEye() {
      moveHandle(eqHandle, lerp(cx0, cx1, state.ctle), cy);
      btnDfe.textContent = "1-Tap DFE: " + (state.dfe > 0 ? "ON ✓" : "OFF");

      g2d.fillStyle = "#090e1a";
      g2d.fillRect(0, 0, 640, 400);

      g2d.strokeStyle = "rgba(148, 163, 184, 0.18)";
      g2d.lineWidth = 1;
      for (let gx = 80; gx <= 560; gx += 120) {
        g2d.beginPath();
        g2d.moveTo(gx, 40);
        g2d.lineTo(gx, 310);
        g2d.stroke();
      }
      g2d.beginPath();
      g2d.moveTo(40, 175);
      g2d.lineTo(600, 175);
      g2d.stroke();

      g2d.fillStyle = "#cbd5e1";
      g2d.font = "700 13px system-ui, sans-serif";
      g2d.fillText("28 Gbps NRZ Eye Diagram (2 UI Window)", 28, 30);

      // Simulate ISI low-pass + CTLE recovery + DFE post-cursor subtraction
      const alphaIsi = clamp(0.55 - state.ctle * 0.34, 0.08, 0.55);
      const dfeCancel = state.dfe * alphaIsi;
      const residIsi = Math.max(0.02, alphaIsi - dfeCancel);

      let minHigh = 1.0, maxLow = -1.0;
      g2d.lineWidth = 1.6;
      for (let k = 2; k < bits.length - 1; k++) {
        const bPrev = bits[k - 1];
        const bCur = bits[k];
        const bNext = bits[k + 1];
        g2d.strokeStyle = "rgba(56, 189, 248, 0.42)";
        g2d.beginPath();
        for (let s = 0; s <= 40; s++) {
          const u = (s / 40) * 2; // 2 UI
          const edge = 0.5 + 0.5 * Math.tanh((u - 0.5) * (3.2 + state.ctle * 4.0));
          const base = lerp(bPrev, bCur, edge);
          const isiPerturb = residIsi * (bPrev * (1 - u * 0.45) + bNext * 0.35 * Math.max(0, u - 1));
          const val = clamp(base * (1 - residIsi * 0.7) + isiPerturb, -1.2, 1.2);
          if (Math.abs(u - 1.0) < 0.06) {
            if (bCur > 0 && val < minHigh) minHigh = val;
            if (bCur < 0 && val > maxLow) maxLow = val;
          }
          const px = 40 + (u / 2) * 560;
          const py = 175 - val * 105;
          if (s === 0) g2d.moveTo(px, py);
          else g2d.lineTo(px, py);
        }
        g2d.stroke();
      }

      const eyeH = Math.max(0, (minHigh - maxLow) * 400); // mV (800 mVpp nominal)
      ctx.status(
        eyeH > 380 ? `👁️ Wide Open Eye! ${eyeH.toFixed(0)} mV height · BER < 10⁻¹²` : `Eye pinched (${eyeH.toFixed(0)} mV) — boost CTLE & enable DFE!`,
        eyeH > 380 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["CTLE Peaking", `${Math.round(state.ctle * 100)}%`],
        ["1-Tap DFE", state.dfe > 0 ? "Active ✓" : "OFF"],
        ["Eye Height", `${eyeH.toFixed(0)} mV`, eyeH > 380 ? "var(--success)" : "var(--coral)"],
        ["Channel Loss", "−18 dB @ 14 GHz"],
      ]);
    }

    drawEye();
  }

  const U6_CHAPTERS = [
    {
      id: "s-parameters-2port",
      tier: "ms",
      icon: "🔀",
      title: "2-Port S-Parameters",
      prompt: "Sweep GHz frequency and tune shunt capacitance to inspect S11 and S21!",
      speech: {
        en: "Sweep frequency across gigahertz bands to read reflection S11 and transmission S21 scattering parameters.",
        fr: "Balaie la fréquence en gigahertz pour lire les paramètres de dispersion S11 et S21.",
        zh: "在吉赫兹频段扫描频率，观察二端口网络的反射系数 S11 与传输系数 S21。",
        yue: "喺吉赫茲頻段掃描頻率，睇下雙端口網絡嘅反射係數 S11 同傳輸係數 S21。",
      },
      biggerIdea: {
        summary: "At microwave frequencies, open- and short-circuit probes radiate and fail! Engineers measure traveling power waves instead: S11 is input reflection and S21 is forward transmission.",
        formula: "|S₁₁|² + |S₂₁|² = 1  (energy conservation in lossless 2-port)",
        note: "When |S11| dips deep below −15 dB, almost 97% of RF power passes cleanly through!",
      },
      mount: (ctx) => mountSParameters2Port(wrapCtx(ctx)),
    },
    {
      id: "elmore-delay-trees",
      tier: "ms",
      icon: "🌳",
      title: "Elmore Delay & Repeaters",
      prompt: "Drag wire length L and insert CMOS repeaters to beat quadratic RC delay!",
      speech: {
        en: "Slice a long copper wire with repeater buffers to turn quadratic RC delay into crisp linear scaling.",
        fr: "Découpe une longue piste avec des répéteurs pour transformer le retard quadratique RC en croissance linéaire.",
        zh: "在长互连线上插入中继缓冲器，把平方级增长的 RC 延时变成线性增长。",
        yue: "喺長導線中間插入中繼緩衝器，將平方級增長嘅 RC 延時變返線性增長。",
      },
      biggerIdea: {
        summary: "Because both wire resistance R and capacitance C grow with length L, an unbuffered chip wire suffers Elmore delay proportional to L². Cutting it into k equal segments with repeaters slashes wire delay by k!",
        formula: "τ_unbuf ≈ ½ R_w C_w L²   |   τ_rep ≈ k·(½ R_w C_w (L/k)²) + (k−1)τ_buf",
        note: "Modern CPUs place thousands of repeater buffers across global clock and bus trees.",
      },
      mount: (ctx) => mountElmoreDelayTrees(wrapCtx(ctx)),
    },
    {
      id: "harmonic-ip3-distortion",
      tier: "ms",
      icon: "📶",
      title: "IP3 Intermodulation",
      prompt: "Drag two-tone RF power up and watch IMD3 climb at 3:1 slope toward IIP3!",
      speech: {
        en: "Increase RF input power and watch third-order distortion grow three times faster in decibels until meeting the IP3 intercept.",
        fr: "Augmente la puissance d'entrée et observe la distorsion d'ordre trois grimper trois fois plus vite vers IP3.",
        zh: "提高射频输入功率，观察三阶互调失真以三倍斜率追赶主信号并在三阶交调点 IP3 相交。",
        yue: "推高射頻輸入功率，睇住三階互調失真以三倍斜率追上主訊號並喺 IP3 相交。",
      },
      biggerIdea: {
        summary: "Weak cubic nonlinearity y = a₁x + a₃x³ mixes two nearby radio tones f₁, f₂ into unwanted spurs at 2f₁−f₂ and 2f₂−f₁ right inside your receiver band! Every +1 dB of input adds +3 dB of IMD3.",
        formula: "P_IMD3 = 3·P_in − 2·IIP3 + G   ·   SFDR ∝ (IIP3 − NoiseFloor)^(2/3)",
        note: "Because IMD3 climbs 3:1 while signal climbs 1:1, backing off input by 10 dB gives 20 dB cleaner SFDR.",
      },
      mount: (ctx) => mountHarmonicIP3(wrapCtx(ctx)),
    },
    {
      id: "chua-chaos-attractor",
      tier: "phd",
      icon: "🦋",
      title: "Chua Chaos Attractor",
      prompt: "Drag Chua conductance α across the bifurcation to birth a double-scroll attractor!",
      speech: {
        en: "Drag alpha past eight-point-three to watch Chua's simple four-part circuit erupt into a double-scroll chaotic attractor.",
        fr: "Fais glisser alpha au-delà de huit virgule trois pour voir le circuit de Chua basculer vers le chaos à double spirale.",
        zh: "把参数 α 拖过分岔阈值，见证仅由四个元件组成的蔡氏电路演变为双涡卷混沌吸引子。",
        yue: "將參數 α 拖過分岔點，睇住只靠四個零件嘅蔡氏電路誕生雙渦卷混沌吸引子。",
      },
      biggerIdea: {
        summary: "Leon Chua proved in 1983 that just two capacitors, one inductor, a resistor, and a piecewise-linear negative-resistance Chua diode produce true deterministic chaos!",
        formula: "dx/dt = α(y − x − g(x)),   dy/dt = x − y + z,   dz/dt = −βy",
        note: "Even though the ODE is 100% deterministic, tiny nudges diverge exponentially across the two scrolls.",
      },
      mount: (ctx) => mountChuaChaosAttractor(wrapCtx(ctx)),
    },
    {
      id: "subthreshold-neuromorphic",
      tier: "phd",
      icon: "🧠",
      title: "Subthreshold Neuromorphic",
      prompt: "Nudge gate voltage below V_th to spike a silicon integrate-and-fire neuron!",
      speech: {
        en: "Operate MOSFETs below threshold in weak inversion where current scales exponentially just like biological ion channels.",
        fr: "Fais fonctionner les transistors sous le seuil pour obtenir une réponse exponentielle comme un neurone biologique.",
        zh: "让晶体管工作在亚阈值弱反型区，利用类似生物离子通道的指数电流驱动硅神经元发放脉冲。",
        yue: "令晶體管工作喺亞閾值區，利用似足生物離子通道嘅指數電流驅動矽神經元發放脈衝。",
      },
      biggerIdea: {
        summary: "Carver Mead realized that MOSFET diffusion current below V_th obeys the exact same Boltzmann exponential physics as sodium/potassium channels in brain synapses—running on picoamps of power!",
        formula: "I_D = I₀ exp(κ V_G / V_T)   ·   C_mem dV/dt = I_syn − I_leak",
        note: "Tap 'Inject Spike Pulse' to mimic an incoming excitatory synaptic burst.",
      },
      mount: (ctx) => mountSubthresholdNeuromorphic(wrapCtx(ctx)),
    },
    {
      id: "cryo-4k-cmos",
      tier: "phd",
      icon: "❄️",
      title: "Cryogenic 4 K CMOS",
      prompt: "Cool the chip from 300 K down to 4 K and watch subthreshold swing sharpen 75×!",
      speech: {
        en: "Cool silicon to four kelvin inside a dilution fridge to sharpen switching slope and slash leakage current by orders of magnitude.",
        fr: "Refroidis le silicium à quatre kelvins pour raidir la pente sous le seuil et réduire les fuites.",
        zh: "把 CMOS 芯片冷却到四开尔文液氦温区，亚阈值摆幅急剧变陡，静态漏电下降数个数量级。",
        yue: "將 CMOS 晶片冷卻到四開爾文，亞閾值擺幅急劇變陡，漏電流大跌幾個數量級。",
      },
      biggerIdea: {
        summary: "Because subthreshold swing SS = ln(10)·(nkT/q) is proportional to temperature T, cooling from 300 K to 4 K shrinks kT/q from 25.8 mV down to 0.34 mV—making cryo-CMOS ideal for quantum-computer controllers!",
        formula: "SS(T) = ln(10) · (n k_B T / q)   ·   ΔV_th(4 K) ≈ +0.25 V",
        note: "At 4 K, carrier freeze-out and band-tail states cap real SS near ~5–10 mV/dec rather than 0.8 mV/dec.",
      },
      mount: (ctx) => mountCryo4KCMOS(wrapCtx(ctx)),
    },
    {
      id: "finfet-gaa-dibl",
      tier: "phd",
      icon: "🧱",
      title: "FinFET & GAA Nanosheet",
      prompt: "Shrink gate length L_g and switch Planar, FinFET & GAA to suppress DIBL leakage!",
      speech: {
        en: "Wrap the silicon gate around three or all four sides with FinFET and gate-all-around nanosheets to stop drain-induced barrier lowering.",
        fr: "Enveloppe le canal avec un FinFET ou des nanofeuilles GAA pour bloquer l'effet DIBL aux courtes longueurs.",
        zh: "从平面晶体管升级到 FinFET 和全环绕纳米片 GAA，在极短沟道下强力抑制漏致势垒降低效应。",
        yue: "由平面晶體管升級到 FinFET 同全包圍納米片 GAA，喺極短溝道強效抑制 DIBL 漏電。",
      },
      biggerIdea: {
        summary: "Below 20 nm, a planar top gate loses electrostatic grip to the drain (DIBL), dropping V_th when V_DS rises. Raising a 3D fin (FinFET) or wrapping Gate-All-Around nanosheets restores full gate control down to 3 nm!",
        formula: "V_th(V_DS) = V_th0 − ΔV_rolloff(Lg) − η_DIBL · V_DS",
        note: "Compare Planar vs GAA at Lg = 7 nm to see DIBL plunge by more than 6×!",
      },
      mount: (ctx) => mountFinFETGAADIBL(wrapCtx(ctx)),
    },
    {
      id: "serdes-eye-equalization",
      tier: "phd",
      icon: "👁️",
      title: "SerDes Eye & CTLE/DFE",
      prompt: "Open a collapsed 28 Gbps channel eye using CTLE peaking and 1-tap DFE!",
      speech: {
        en: "Dial up continuous-time linear equalization and decision feedback to pop open a collapsed high-speed SerDes eye diagram.",
        fr: "Active l'égalisation CTLE et DFE pour rouvrir un diagramme de l'œil fermé à vingt-huit gigabits par seconde.",
        zh: "调节连续时间线性均衡器 CTLE 与判决反馈均衡器 DFE，重新张开被信道衰减闭合的高速眼图。",
        yue: "調節 CTLE 線性均衡同 DFE 判決反饋均衡，重新打開畀高速信道閉合咗嘅眼圖。",
      },
      biggerIdea: {
        summary: "Copper PCB traces act like −18 dB low-pass filters at 14 GHz, smearing bits into inter-symbol interference (ISI) that shuts the eye. A CTLE boosts highs while a 1-tap DFE subtracts the previous bit's tail cleanly without amplifying noise!",
        formula: "y_k = x_k − α_1 · sign(y_{k−1})  (1-tap DFE ISI cancellation)",
        note: "Try toggling 1-Tap DFE on and watching the inner eye opening jump above 450 mV!",
      },
      mount: (ctx) => mountSerDesEyeEqualization(wrapCtx(ctx)),
    },
  ];

  S.registerUnit("circuits", "u6-nanoscale-highspeed", U6_CHAPTERS);
})();
