/* Unit 2 (Ages 7–12): AC/DC, Transformers, Wire Gauge, 3-Phase Motors, Breakers, Packs & Microgrid (8 chapters). */
(() => {
  const S = window.StemStudio;
  const K = window.BabyElectricalKit;
  const { clamp, fmt, safeDiv, addReadout, ctrlRow, rafLoop, moveHandle, svgBtn, wrapCtx, C } = K;

  // 2.1 AC vs DC Waves & Rectifier
  function mountAcDcWaves(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("AC vs DC waveform and rectifier oscilloscope", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { mode: "AC", amp: 12, freq: 2, cap: false, phase: 0 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

    const x0 = 68, x1 = 588, yMid = 195, yScale = 120 / 20;
    ctx.shape(svg, "line", { x1: x0, y1: yMid, x2: x1, y2: yMid, stroke: "#475569", "stroke-width": 2 });
    ctx.shape(svg, "line", { x1: x0, y1: 60, x2: x0, y2: 330, stroke: "#475569", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 60, y: 74, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "#cbd5e1", text: "+20V" });
    ctx.shape(svg, "text", { x: 60, y: 326, "text-anchor": "end", "font-size": 11, "font-weight": 800, fill: "#cbd5e1", text: "-20V" });

    const rawPath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#64748b", "stroke-width": 2, "stroke-dasharray": "5 4" });
    const wavePath = ctx.shape(svg, "path", { d: "", fill: "none", stroke: "#38bdf8", "stroke-width": 3.8 });
    const rmsLine = ctx.shape(svg, "line", { x1: x0, y1: yMid, x2: x1, y2: yMid, stroke: "#4ade80", "stroke-width": 2, "stroke-dasharray": "6 5" });
    const badgeLayer = ctx.shape(svg, "g", {});
    function setBadge(txt) {
      badgeLayer.replaceChildren();
      if (C.callout) {
        C.callout(ctx, badgeLayer, 478, 52, txt, { bg: "#1e293b", color: "#f8fafc", stroke: "#38bdf8", bounds: { minX: 300, maxX: 604, minY: 24, maxY: 88 } });
      }
    }
    setBadge("AC Sine Wave");

    const ampHandle = ctx.handle(svg, 200, yMid - state.amp * yScale, {
      color: "#38bdf8",
      r: 12,
      hitR: 26,
      label: "V",
      pulse: true,
      onDrag: {
        onMove(_, py) {
          state.amp = clamp((yMid - py) / yScale, 2, 18);
          moveHandle(ampHandle, 200, yMid - state.amp * yScale);
        },
      },
    });

    const modeChips = ctx.chipGroup(
      [
        { value: "DC", label: "DC Battery" },
        { value: "AC", label: "AC Wave" },
        { value: "HALF", label: "Half-Rect" },
        { value: "FULL", label: "Full-Bridge" },
      ],
      state.mode,
      (v) => {
        state.mode = v;
        setBadge(v === "DC" ? "Steady DC" : v === "AC" ? "Alternating AC" : v === "HALF" ? "Half-Wave Rectified" : "Full-Bridge Rectified");
      },
    );
    const btnCap = ctx.btn("Filter Cap: OFF", () => {
      state.cap = !state.cap;
      btnCap.textContent = "Filter Cap: " + (state.cap ? "ON ✓" : "OFF");
      ctx.sfx.pop();
    });
    ctrlRow(ctx, [modeChips, btnCap]);

    rafLoop(ctx, (dt) => {
      state.phase += dt * 3.2;
      let dWave = "";
      let dRaw = "";
      let sumSq = 0;
      const samples = 140;
      let capHold = 0;
      for (let i = 0; i <= samples; i++) {
        const u = i / samples;
        const x = x0 + u * (x1 - x0);
        const s = state.amp * Math.sin(u * Math.PI * 2 * state.freq - state.phase);
        dRaw += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(yMid - s * yScale, 1)}`;
        let v = s;
        if (state.mode === "DC") v = state.amp;
        else if (state.mode === "HALF") v = Math.max(0, s);
        else if (state.mode === "FULL") v = Math.abs(s);

        if (state.cap && (state.mode === "HALF" || state.mode === "FULL")) {
          if (v >= capHold) capHold = v;
          else capHold = Math.max(0, capHold - state.amp * 0.012);
          v = capHold;
        }
        sumSq += v * v;
        dWave += (i === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(yMid - v * yScale, 1)}`;
      }
      rawPath.setAttribute("d", state.mode === "DC" ? "" : dRaw);
      rawPath.setAttribute("opacity", state.mode === "AC" ? "0" : "0.55");
      wavePath.setAttribute("d", dWave);
      const vRms = Math.sqrt(sumSq / (samples + 1));
      const ry = yMid - vRms * yScale;
      rmsLine.setAttribute("y1", fmt(ry, 1));
      rmsLine.setAttribute("y2", fmt(ry, 1));

      ctx.status(`${state.mode} · Peak = ${fmt(state.amp, 1)} V · RMS = ${fmt(vRms, 1)} V`, "good");
      addReadout(ctx, [
        ["Peak Voltage", fmt(state.amp, 1) + " V"],
        ["RMS Voltage", fmt(vRms, 2) + " V", "var(--el-svg-green)"],
        ["Rectifier", state.mode + (state.cap ? " + Cap" : "")],
      ]);
    });
  }

  // 2.2 (Preserved) Transformers & Grid
  function mountTransformersGrid(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Transformer step-up transmission grid", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { ratio: "1:10", loadKw: 24 };
    const Vgen = 1200;
    const Rline = 40;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });

    ctx.shape(svg, "rect", { x: 34, y: 145, width: 94, height: 110, rx: 14, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-ink)", "stroke-width": 2.2 });
    ctx.shape(svg, "text", { x: 81, y: 192, "text-anchor": "middle", "font-size": 24, text: "🏭" });
    ctx.shape(svg, "text", { x: 81, y: 218, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: "Generator" });
    ctx.shape(svg, "text", { x: 81, y: 236, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "var(--el-svg-muted)", text: "1.2 kV AC" });

    const txGroup = svgBtn(ctx, svg, "Cycle transformer ratio", () => {
      const order = ["10:1", "1:1", "1:10"];
      state.ratio = order[(order.indexOf(state.ratio) + 1) % order.length];
      ratioChips.setValue(state.ratio);
      ctx.sfx.pop();
      update();
    }, (g) => {
      ctx.shape(g, "rect", { x: 168, y: 138, width: 78, height: 124, rx: 10, fill: "#94a3b8", stroke: "var(--el-svg-ink)", "stroke-width": 2 });
      ctx.shape(g, "rect", { x: 186, y: 160, width: 42, height: 80, rx: 6, fill: "var(--el-svg-panel-alt)" });
      ctx.shape(g, "rect", { x: 158, y: 128, width: 98, height: 144, fill: "transparent" });
    });
    void txGroup;
    const txRatioLbl = ctx.shape(svg, "text", { x: 207, y: 124, "text-anchor": "middle", "font-size": 12.5, "font-weight": 900, text: "1 : 10 Step-Up" });

    const lineGlow = ctx.shape(svg, "path", { d: "M 246 168 Q 360 205 475 168", fill: "none", stroke: "#ef4444", "stroke-width": 12, opacity: 0.2 });
    const lineTop = ctx.shape(svg, "path", { d: "M 246 168 Q 360 205 475 168", fill: "none", stroke: "#d97706", "stroke-width": 5 });
    ctx.shape(svg, "path", { d: "M 246 232 Q 360 268 475 232", fill: "none", stroke: "#64748b", "stroke-width": 4 });
    ctx.shape(svg, "text", { x: 360, y: 145, "text-anchor": "middle", "font-size": 26, text: "🗼" });
    const heatBadge = ctx.shape(svg, "text", { x: 360, y: 296, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "var(--el-svg-coral)", text: "Line Loss" });

    ctx.shape(svg, "rect", { x: 482, y: 145, width: 122, height: 110, rx: 14, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-ink)", "stroke-width": 2.2 });
    const cityBulb = ctx.shape(svg, "circle", { cx: 543, cy: 185, r: 22, fill: "#fde047", stroke: "#ca8a04", "stroke-width": 2 });
    const cityTxt = ctx.shape(svg, "text", { x: 543, y: 232, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: "City: 100%" });

    const ratioChips = ctx.chipGroup(
      [
        { value: "10:1", label: "10:1 (120 V)" },
        { value: "1:1", label: "1:1 (1.2 kV)" },
        { value: "1:10", label: "1:10 (12 kV)" },
      ],
      state.ratio,
      (v) => {
        state.ratio = v;
        update();
      },
    );
    const loadChips = ctx.chipGroup(
      [
        { value: 12, label: "12 kW Town" },
        { value: 36, label: "36 kW City" },
      ],
      state.loadKw,
      (v) => {
        state.loadKw = Number(v);
        update();
      },
    );
    ctrlRow(ctx, [ratioChips, loadChips]);

    function update() {
      const mult = state.ratio === "1:10" ? 10 : state.ratio === "10:1" ? 0.1 : 1;
      const vLine = Vgen * mult;
      const pTarget = state.loadKw * 1000;
      const iLine = pTarget / vLine;
      const pLoss = iLine * iLine * Rline;
      const eff = (pTarget / (pTarget + pLoss)) * 100;
      const heatFrac = clamp(pLoss / pTarget, 0, 1);

      txRatioLbl.textContent = `${state.ratio} (${vLine >= 1000 ? vLine / 1000 + " kV" : vLine + " V"})`;
      lineGlow.setAttribute("opacity", fmt(clamp(heatFrac * 1.4, 0.04, 0.85), 2));
      lineTop.setAttribute("stroke", heatFrac > 0.25 ? "#ef4444" : "#22c55e");
      heatBadge.textContent = `I²R Heat Loss: ${fmt(pLoss / 1000, 2)} kW (${fmt(100 - eff, 1)}%)`;
      heatBadge.setAttribute("fill", heatFrac > 0.25 ? "var(--el-svg-coral)" : "var(--el-svg-green)");

      cityBulb.setAttribute("opacity", fmt(clamp(eff / 100, 0.2, 1), 2));
      cityTxt.textContent = `Delivered: ${fmt(eff, 1)}%`;

      ctx.status(
        eff > 95
          ? `✅ High-Voltage ${vLine / 1000} kV: only ${fmt(iLine, 1)} A! Efficiency ${fmt(eff, 1)}%`
          : `🔥 Low-Voltage ${vLine} V wastes ${fmt(pLoss / 1000, 1)} kW as red-hot wire heat!`,
        eff > 95 ? "good" : "danger",
      );
      addReadout(ctx, [
        ["Line Voltage", vLine >= 1000 ? fmt(vLine / 1000, 1) + " kV" : vLine + " V"],
        ["Line Current I", fmt(iLine, 1) + " A"],
        ["Heat Loss (I²R)", fmt(pLoss / 1000, 2) + " kW", heatFrac > 0.25 ? "var(--el-svg-coral)" : "var(--el-svg-green)"],
        ["Grid Efficiency", fmt(eff, 1) + "%"],
      ]);
    }
    update();
  }

  // 2.3 Copper Wire Gauge & I²R Loss
  function mountWireGauge(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Wire gauge resistance and I^2R heating", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { lenM: 40, awg: 12, mat: "Cu", phase: 0 };
    const matSpecs = {
      Cu: { name: "Copper", rho: 1.68e-8, color: "#d97706" },
      Al: { name: "Aluminum", rho: 2.82e-8, color: "#94a3b8" },
      Ni: { name: "Nichrome", rho: 1.1e-6, color: "#64748b" },
    };
    const awgArea = { 18: 0.823e-6, 12: 3.31e-6, 6: 13.3e-6 };

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 40, y: 132, width: 84, height: 112, rx: 14, fill: "#1e293b", stroke: "#38bdf8", "stroke-width": 2.5 });
    ctx.shape(svg, "text", { x: 82, y: 185, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#38bdf8", text: "24 V" });
    ctx.shape(svg, "text", { x: 82, y: 208, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "#cbd5e1", text: "10 A Load" });

    const wireGlow = ctx.shape(svg, "line", { x1: 124, y1: 162, x2: 500, y2: 162, stroke: "#ef4444", "stroke-width": 28, "stroke-linecap": "round", opacity: 0.15 });
    const wireCore = ctx.shape(svg, "line", { x1: 124, y1: 162, x2: 500, y2: 162, stroke: "#d97706", "stroke-width": 12, "stroke-linecap": "round" });
    const retWire = ctx.shape(svg, "line", { x1: 124, y1: 214, x2: 500, y2: 214, stroke: "#64748b", "stroke-width": 8, "stroke-linecap": "round" });
    const electrons = Array.from({ length: 8 }, () =>
      ctx.shape(svg, "circle", { cx: 140, cy: 162, r: 3.5, fill: "#fde047" }),
    );

    ctx.shape(svg, "rect", { x: 500, y: 132, width: 96, height: 112, rx: 14, fill: "#1e293b", stroke: "#4ade80", "stroke-width": 2.5 });
    const loadVtxt = ctx.shape(svg, "text", { x: 548, y: 185, "text-anchor": "middle", "font-size": 16, "font-weight": 900, fill: "#4ade80", text: "23.6 V" });
    ctx.shape(svg, "text", { x: 548, y: 208, "text-anchor": "middle", "font-size": 11, "font-weight": 700, fill: "#cbd5e1", text: "At Load" });

    const lenToX = (L) => 170 + ((L - 5) / 95) * 300;
    const xToLen = (px) => clamp(5 + ((px - 170) / 300) * 95, 5, 100);
    ctx.shape(svg, "line", { x1: 170, y1: 310, x2: 470, y2: 310, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const lenHandle = ctx.handle(svg, lenToX(state.lenM), 310, {
      color: "#f59e0b",
      r: 13,
      hitR: 26,
      label: "L",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.lenM = xToLen(px);
          render();
        },
      },
    });
    const lenTxt = ctx.shape(svg, "text", { x: 320, y: 346, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#f8fafc", text: "Wire Length: 40 m" });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: 18, label: "18 AWG (Thin)" },
          { value: 12, label: "12 AWG" },
          { value: 6, label: "6 AWG (Thick)" },
        ],
        state.awg,
        (v) => {
          state.awg = Number(v);
          render();
        },
      ),
      ctx.chipGroup(
        [
          { value: "Cu", label: "Copper" },
          { value: "Al", label: "Aluminum" },
          { value: "Ni", label: "Nichrome" },
        ],
        state.mat,
        (v) => {
          state.mat = v;
          render();
        },
      ),
    ]);

    function metrics() {
      const m = matSpecs[state.mat];
      const A = awgArea[state.awg];
      const R = (m.rho * state.lenM * 2) / A; // round-trip
      const I = 24 / (2.4 + R); // 2.4 ohm load + wire
      const vDrop = I * R;
      const pLoss = I * I * R;
      return { m, R, I, vLoad: 24 - vDrop, vDrop, pLoss };
    }

    function render() {
      const { m, R, I, vLoad, vDrop, pLoss } = metrics();
      const thick = state.awg === 6 ? 18 : state.awg === 12 ? 11 : 5;
      wireCore.setAttribute("stroke", m.color);
      wireCore.setAttribute("stroke-width", String(thick));
      retWire.setAttribute("stroke-width", String(Math.max(4, thick * 0.7)));
      wireGlow.setAttribute("opacity", fmt(clamp(pLoss / 80, 0.04, 0.88), 2));
      loadVtxt.textContent = `${fmt(vLoad, 1)} V`;
      loadVtxt.setAttribute("fill", vDrop > 4 ? "#f87171" : "#4ade80");
      lenTxt.textContent = `Round-Trip Cable: ${fmt(state.lenM, 0)} m · R = ${fmt(R, 2)} Ω`;
      moveHandle(lenHandle, lenToX(state.lenM), 310);

      ctx.status(
        vDrop > 4 ? `🔥 High resistance! ${fmt(pLoss, 1)} W wasted heating the ${m.name} wire!` : `✅ Thick low-loss ${m.name}: only ${fmt(vDrop, 2)} V dropped!`,
        vDrop > 4 ? "warn" : "good",
      );
      addReadout(ctx, [
        ["Wire R (2×L)", `${fmt(R, 3)} Ω`],
        ["Voltage Drop", `${fmt(vDrop, 2)} V`],
        ["Wire Heat (I²R)", `${fmt(pLoss, 1)} W`, vDrop > 4 ? "var(--el-svg-coral)" : "var(--el-svg-green)"],
        ["Current I", `${fmt(I, 2)} A`],
      ]);
    }

    rafLoop(ctx, (dt) => {
      const { I } = metrics();
      state.phase = (state.phase + dt * I * 18) % 360;
      electrons.forEach((dot, i) => {
        const x = 132 + ((state.phase + i * 45) % 360);
        dot.setAttribute("cx", fmt(x, 1));
      });
    });
    render();
  }

  // 2.4 (Preserved) 3-Phase AC Motor
  function mountThreePhaseMotor(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("3-phase stator magnetic field and rotor", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { running: true, swapped: false, speed: 1, theta: 0, rotorAngle: 0 };
    const cx = 200, cy = 200;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });
    ctx.shape(svg, "circle", { cx, cy, r: 126, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-ink)", "stroke-width": 4 });
    ctx.shape(svg, "circle", { cx, cy, r: 88, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

    const coilSpecs = [
      { name: "Phase A", angle: Math.PI / 2, color: "#b91c1c", textColor: "#ffffff", waveColor: "#f87171" },
      { name: "Phase B", angle: Math.PI / 2 + (2 * Math.PI) / 3, color: "#f8b74a", textColor: "#0f172a", waveColor: "#fbbf24" },
      { name: "Phase C", angle: Math.PI / 2 + (4 * Math.PI) / 3, color: "#6ec9f2", textColor: "#0f172a", waveColor: "#38bdf8" },
    ];
    const coilCircles = coilSpecs.map((c, idx) => {
      const x = cx + Math.cos(c.angle) * 106;
      const y = cy - Math.sin(c.angle) * 106;
      let circle = null, halo = null;
      svgBtn(ctx, svg, `Toggle ${c.name}`, () => {
        if (idx === 0) {
          state.running = !state.running;
          btnRun.textContent = state.running ? "Pause" : "Run Motor";
          ctx.sfx.pop();
        } else {
          state.swapped = !state.swapped;
          ctx.sfx.chime();
        }
      }, (g) => {
        halo = ctx.shape(g, "circle", { cx: x, cy: y, r: 24, fill: c.waveColor, opacity: 0.35 });
        circle = ctx.shape(g, "circle", { cx: x, cy: y, r: 17, fill: c.color, stroke: "#ffffff", "stroke-width": 2 });
        ctx.shape(g, "text", { x, y: y + 4, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: c.textColor, text: c.name.slice(-1) });
      });
      return { circle, halo, color: c.color, angle: c.angle };
    });

    const rotor = ctx.shape(svg, "g", { transform: `translate(${cx}, ${cy})` });
    ctx.shape(rotor, "circle", { cx: 0, cy: 0, r: 44, fill: "#334155", stroke: "#94a3b8", "stroke-width": 3 });
    for (let k = 0; k < 6; k++) {
      const a = (k * Math.PI) / 3;
      ctx.shape(rotor, "line", { x1: 0, y1: 0, x2: Math.cos(a) * 40, y2: Math.sin(a) * 40, stroke: "#cbd5e1", "stroke-width": 4 });
    }
    ctx.shape(rotor, "circle", { cx: 0, cy: 0, r: 10, fill: "#38bdf8" });
    const bVec = ctx.shape(svg, "line", { x1: cx, y1: cy, x2: cx, y2: cy - 75, stroke: "#fde047", "stroke-width": 5, "stroke-linecap": "round" });

    const gx0 = 370, gx1 = 595, gyMid = 200, gyAmp = 82;
    ctx.shape(svg, "rect", { x: 350, y: 42, width: 256, height: 316, rx: 16, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 478, y: 66, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#cbd5e1", text: "3-Phase Currents (120° apart)" });
    ctx.shape(svg, "line", { x1: gx0, y1: gyMid, x2: gx1, y2: gyMid, stroke: "#334155", "stroke-width": 1.5 });
    const wavePaths = coilSpecs.map((c) => ctx.shape(svg, "path", { d: "", fill: "none", stroke: c.waveColor, "stroke-width": 2.8 }));
    const dirBadge = ctx.shape(svg, "text", { x: 478, y: 336, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "#4ade80", text: "Rotation: CCW ⟲ (A-B-C)" });

    const btnRun = ctx.btn("Pause", () => {
      state.running = !state.running;
      btnRun.textContent = state.running ? "Pause" : "Run Motor";
      ctx.sfx.pop();
    });
    const btnSwap = ctx.btn("Swap B ↔ C", () => {
      state.swapped = !state.swapped;
      ctx.sfx.chime();
    }, { primary: true });
    const spdChips = ctx.chipGroup(
      [
        { value: 0.5, label: "Slow" },
        { value: 1, label: "Normal" },
        { value: 2, label: "Fast" },
      ],
      state.speed,
      (v) => {
        state.speed = Number(v);
      },
    );
    ctrlRow(ctx, [btnRun, btnSwap, spdChips]);

    rafLoop(ctx, (dt) => {
      if (state.running) {
        state.theta += dt * 2.4 * state.speed;
        state.rotorAngle += (state.swapped ? 1 : -1) * dt * 135 * state.speed;
      }
      const phases = state.swapped
        ? [0, (4 * Math.PI) / 3, (2 * Math.PI) / 3]
        : [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];

      let bx = 0, by = 0;
      coilCircles.forEach((c, i) => {
        const val = Math.sin(state.theta - phases[i]);
        c.halo.setAttribute("opacity", fmt(clamp(0.18 + Math.abs(val) * 0.72, 0.18, 0.9), 2));
        c.halo.setAttribute("r", fmt(19 + Math.abs(val) * 9, 1));
        bx += val * Math.cos(c.angle);
        by += val * Math.sin(c.angle);
      });

      const bLen = Math.hypot(bx, by) || 1;
      bVec.setAttribute("x2", fmt(cx + (bx / bLen) * 74, 1));
      bVec.setAttribute("y2", fmt(cy - (by / bLen) * 74, 1));
      rotor.setAttribute("transform", `translate(${cx}, ${cy}) rotate(${fmt(state.rotorAngle, 1)})`);

      for (let k = 0; k < 3; k++) {
        let d = "";
        for (let s = 0; s <= 48; s++) {
          const u = s / 48;
          const x = gx0 + u * (gx1 - gx0);
          const y = gyMid - Math.sin(state.theta + u * Math.PI * 2 - phases[k]) * gyAmp;
          d += (s === 0 ? "M " : " L ") + `${fmt(x, 1)} ${fmt(y, 1)}`;
        }
        wavePaths[k].setAttribute("d", d);
      }

      dirBadge.textContent = state.swapped ? "Rotation: CW ⟳ (A-C-B Swapped)" : "Rotation: CCW ⟲ (A-B-C)";
      ctx.status(
        `${state.running ? "Spinning" : "Paused"} · Sequence ${state.swapped ? "A-C-B (CW)" : "A-B-C (CCW)"} · Speed ${state.speed}×`,
        "good",
      );
      addReadout(ctx, [
        ["Phase Sequence", state.swapped ? "A → C → B (Reversed)" : "A → B → C (Forward)"],
        ["Stator B_net", "1.50 B_max (Constant)"],
        ["Rotor Direction", state.swapped ? "Clockwise ⟳" : "Counter-CW ⟲"],
        ["Mechanical Speed", state.running ? `${Math.round(1800 * state.speed)} RPM` : "0 RPM"],
      ]);
    });
  }

  // 2.5 Fuses vs Circuit Breakers
  function mountFusesBreakers(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Fuses vs Circuit Breakers overload protection", "0 0 640 400");
    ctx.stage.append(svg);

    const loads = [
      { name: "Lamp (1 A)", amps: 1, on: true, x: 350, y: 80, icon: "💡" },
      { name: "Toaster (8 A)", amps: 8, on: true, x: 500, y: 80, icon: "🍞" },
      { name: "Space Heater (9 A)", amps: 9, on: false, x: 350, y: 225, icon: "🔥" },
      { name: "Hairdryer (7 A)", amps: 7, on: false, x: 500, y: 225, icon: "💨" },
    ];
    const state = { kind: "breaker", tripped: false, blown: false };

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });
    // Left Protection Device Box
    ctx.shape(svg, "rect", { x: 38, y: 54, width: 220, height: 292, rx: 18, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });
    ctx.shape(svg, "text", { x: 148, y: 82, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "#f8fafc", text: "15 A Safety Guard" });
    const devWire = ctx.shape(svg, "path", { d: "M 92 175 Q 148 175 204 175", fill: "none", stroke: "#4ade80", "stroke-width": 6, "stroke-linecap": "round" });
    const devStateTxt = ctx.shape(svg, "text", { x: 148, y: 225, "text-anchor": "middle", "font-size": 15, "font-weight": 900, fill: "#4ade80", text: "CLOSED · SAFE" });
    const barBg = ctx.shape(svg, "rect", { x: 66, y: 262, width: 164, height: 20, rx: 10, fill: "#1e293b", stroke: "#475569", "stroke-width": 1.5 });
    void barBg;
    const barFill = ctx.shape(svg, "rect", { x: 68, y: 264, width: 80, height: 16, rx: 8, fill: "#4ade80" });
    const ampTxt = ctx.shape(svg, "text", { x: 148, y: 310, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#cbd5e1", text: "9 A / 15 A Limit" });

    // Clickable appliance cards on right
    const loadNodes = loads.map((l) => {
      let card = null, badge = null;
      svgBtn(ctx, svg, `Toggle ${l.name}`, () => {
        l.on = !l.on;
        ctx.sfx.pop();
        evaluate();
      }, (g) => {
        card = ctx.shape(g, "rect", { x: l.x - 54, y: l.y - 26, width: 130, height: 112, rx: 14, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-blue)", "stroke-width": 2.5 });
        ctx.shape(g, "text", { x: l.x + 11, y: l.y + 14, "text-anchor": "middle", "font-size": 26, text: l.icon });
        ctx.shape(g, "text", { x: l.x + 11, y: l.y + 42, "text-anchor": "middle", "font-size": 12, "font-weight": 800, text: l.name });
        badge = ctx.shape(g, "text", { x: l.x + 11, y: l.y + 66, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "var(--el-svg-green)", text: "ON" });
      });
      return { card, badge };
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "breaker", label: "Circuit Breaker" },
          { value: "fuse", label: "Glass Fuse" },
        ],
        state.kind,
        (v) => {
          state.kind = v;
          state.tripped = false;
          state.blown = false;
          evaluate();
        },
      ),
      ctx.btn("Reset Breaker / New Fuse", () => {
        loads[2].on = false;
        loads[3].on = false;
        state.tripped = false;
        state.blown = false;
        ctx.sfx.chime();
        evaluate();
      }, { primary: true }),
    ]);

    function evaluate() {
      const demand = loads.reduce((s, l) => s + (l.on ? l.amps : 0), 0);
      if (demand > 15) {
        if (state.kind === "breaker") state.tripped = true;
        else state.blown = true;
        ctx.sfx.boing();
      }
      const open = state.kind === "breaker" ? state.tripped : state.blown;
      const actualI = open ? 0 : demand;

      loadNodes.forEach((n, i) => {
        const l = loads[i];
        n.card.setAttribute("stroke", !l.on ? "var(--el-svg-stroke)" : open ? "var(--el-svg-coral)" : "var(--el-svg-blue)");
        n.badge.textContent = !l.on ? "OFF" : open ? "NO POWER" : "ON ✓";
        n.badge.setAttribute("fill", !l.on ? "var(--el-svg-muted)" : open ? "var(--el-svg-coral)" : "var(--el-svg-green)");
      });

      devWire.setAttribute("d", open ? "M 92 175 L 122 175 M 174 175 L 204 175" : "M 92 175 Q 148 175 204 175");
      devWire.setAttribute("stroke", open ? "#f87171" : demand > 12 ? "#facc15" : "#4ade80");
      devStateTxt.textContent = state.blown ? "MELTED! (Replace Fuse)" : state.tripped ? "TRIPPED! (Flip to Reset)" : "CLOSED · CONDUCTING";
      devStateTxt.setAttribute("fill", open ? "#f87171" : "#4ade80");
      barFill.setAttribute("width", fmt(clamp((demand / 25) * 160, 4, 160), 1));
      barFill.setAttribute("fill", demand > 15 ? "#ef4444" : demand > 12 ? "#facc15" : "#4ade80");
      ampTxt.textContent = `Demand: ${demand} A / 15 A Limit`;

      ctx.status(
        open
          ? `🛑 Overload (${demand} A > 15 A)! ${state.kind === "fuse" ? "Fuse melted forever—replace it!" : "Breaker tripped—turn off a load & reset!"}`
          : `✅ Safe load: ${actualI} A on 15 A branch (${15 - actualI} A headroom)`,
        open ? "danger" : "good",
      );
      addReadout(ctx, [
        ["Appliance Demand", `${demand} A`],
        ["Breaker Limit", "15 A (1800 W)"],
        ["Status", open ? "OPEN (Protected ✓)" : "CLOSED (Power ON)", open ? "var(--el-svg-coral)" : "var(--el-svg-green)"],
      ]);
    }
    evaluate();
  }

  // 2.6 Motor-Generator Reciprocity
  function mountMotorGenReciprocity(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Motor and generator reciprocity", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { mode: "motor", input: 12, angle: 0 };
    const cx = 320, cy = 195;

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });
    ctx.shape(svg, "rect", { x: 38, y: 128, width: 132, height: 134, rx: 16, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-blue)", "stroke-width": 2.5 });
    const leftTitle = ctx.shape(svg, "text", { x: 104, y: 168, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: "Battery In" });
    const leftVal = ctx.shape(svg, "text", { x: 104, y: 204, "text-anchor": "middle", "font-size": 22, "font-weight": 900, fill: "var(--el-svg-blue)", text: "12.0 V" });

    ctx.shape(svg, "line", { x1: 170, y1: 170, x2: 245, y2: 170, stroke: "#d97706", "stroke-width": 4.5 });
    ctx.shape(svg, "line", { x1: 170, y1: 220, x2: 245, y2: 220, stroke: "#64748b", "stroke-width": 4.5 });

    // DC Machine in center
    ctx.shape(svg, "circle", { cx, cy, r: 78, fill: "#0f172a", stroke: "#475569", "stroke-width": 4 });
    const rotor = ctx.shape(svg, "g", { transform: `translate(${cx}, ${cy})` });
    ctx.shape(rotor, "rect", { x: -46, y: -14, width: 92, height: 28, rx: 8, fill: "#d97706", stroke: "#fde047", "stroke-width": 2 });
    ctx.shape(rotor, "circle", { cx: 0, cy: 0, r: 10, fill: "#38bdf8" });
    const arrowDir = ctx.shape(svg, "text", { x: cx, y: 96, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: "Electrical → Motion" });

    // Right: Shaft & Crank/Propeller
    ctx.shape(svg, "rect", { x: 470, y: 128, width: 132, height: 134, rx: 16, fill: "var(--el-svg-panel)", stroke: "var(--el-svg-green)", "stroke-width": 2.5 });
    const rightTitle = ctx.shape(svg, "text", { x: 536, y: 168, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: "Shaft Spin" });
    const rightVal = ctx.shape(svg, "text", { x: 536, y: 204, "text-anchor": "middle", "font-size": 20, "font-weight": 900, fill: "var(--el-svg-green)", text: "1200 RPM" });

    // Handle on bottom bar
    ctx.shape(svg, "line", { x1: 170, y1: 325, x2: 470, y2: 325, stroke: "var(--el-svg-stroke)", "stroke-width": 7, "stroke-linecap": "round" });
    const valToX = (v) => 170 + ((v - 0) / 24) * 300;
    const xToVal = (px) => clamp(((px - 170) / 300) * 24, 0, 24);
    const inHandle = ctx.handle(svg, valToX(state.input), 325, {
      color: "#0284c7",
      r: 13,
      hitR: 26,
      pulse: true,
      onDrag: {
        onMove(px) {
          state.input = xToVal(px);
          moveHandle(inHandle, valToX(state.input), 325);
        },
      },
    });

    ctrlRow(ctx, [
      ctx.chipGroup(
        [
          { value: "motor", label: "⚡ Motor Mode (V → ω)" },
          { value: "gen", label: "🌀 Generator Mode (ω → V)" },
        ],
        state.mode,
        (v) => {
          state.mode = v;
        },
      ),
    ]);

    rafLoop(ctx, (dt) => {
      const ke = 0.01; // V per RPM/100 -> 12V <-> 1200 RPM
      const rpm = state.mode === "motor" ? state.input * 100 : state.input * 100;
      const volts = state.mode === "motor" ? state.input : rpm * ke;
      state.angle = (state.angle + (rpm / 120) * dt * 36) % 360;
      rotor.setAttribute("transform", `translate(${cx}, ${cy}) rotate(${fmt(state.angle, 1)})`);

      arrowDir.textContent = state.mode === "motor" ? "Electricity ➔ Motion (Motor)" : "Motion ➔ Electricity (Generator)";
      leftTitle.textContent = state.mode === "motor" ? "Battery Input" : "Bulb Output";
      leftVal.textContent = `${fmt(volts, 1)} V`;
      rightTitle.textContent = state.mode === "motor" ? "Spinning Output" : "Hand Crank In";
      rightVal.textContent = `${Math.round(rpm)} RPM`;

      ctx.status(`One copper-magnet machine works both ways! E = k·ω (${fmt(volts, 1)} V ↔ ${Math.round(rpm)} RPM)`, "good");
      addReadout(ctx, [
        ["Mode", state.mode === "motor" ? "Motor (Electrical → Mech)" : "Generator (Mech → Electrical)"],
        ["Terminal EMF", `${fmt(volts, 1)} V`],
        ["Shaft Speed", `${Math.round(rpm)} RPM`],
      ]);
    });
  }

  // 2.7 Battery Series & Parallel Packs
  function mountBatteryPacks(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Battery series and parallel pack builder", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { topology: "2S2P" };
    const configs = {
      "4S1P": { s: 4, p: 1, title: "4 in Series (High Voltage)" },
      "1S4P": { s: 1, p: 4, title: "4 in Parallel (Long Runtime)" },
      "2S2P": { s: 2, p: 2, title: "2S2P Pack (Balanced!)" },
    };

    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "var(--el-svg-panel-alt)", stroke: "var(--el-svg-stroke)", "stroke-width": 2 });
    const packLayer = ctx.shape(svg, "g", {});

    ctx.shape(svg, "rect", { x: 416, y: 92, width: 186, height: 216, rx: 18, fill: "#0f172a", stroke: "#38bdf8", "stroke-width": 2.5 });
    const outV = ctx.shape(svg, "text", { x: 509, y: 160, "text-anchor": "middle", "font-size": 26, "font-weight": 900, fill: "#4ade80", text: "7.4 V" });
    const outAh = ctx.shape(svg, "text", { x: 509, y: 200, "text-anchor": "middle", "font-size": 20, "font-weight": 800, fill: "#38bdf8", text: "6.0 Ah" });
    const outWh = ctx.shape(svg, "text", { x: 509, y: 242, "text-anchor": "middle", "font-size": 13.5, "font-weight": 700, fill: "#cbd5e1", text: "44.4 Wh (4 cells)" });
    const outTag = ctx.shape(svg, "text", { x: 509, y: 278, "text-anchor": "middle", "font-size": 12.5, "font-weight": 800, fill: "#fde047", text: "E-Bike Ready" });

    svgBtn(ctx, svg, "Cycle battery topology", () => {
      const keys = ["4S1P", "2S2P", "1S4P"];
      state.topology = keys[(keys.indexOf(state.topology) + 1) % keys.length];
      topChips.setValue(state.topology);
      ctx.sfx.pop();
      render();
    }, (g) => {
      ctx.shape(g, "rect", { x: 34, y: 44, width: 372, height: 296, rx: 16, fill: "transparent" });
    });

    const topChips = ctx.chipGroup(
      [
        { value: "4S1P", label: "4S1P (14.8 V)" },
        { value: "2S2P", label: "2S2P (7.4 V)" },
        { value: "1S4P", label: "1S4P (3.7 V)" },
      ],
      state.topology,
      (v) => {
        state.topology = v;
        render();
      },
    );
    ctrlRow(ctx, [topChips]);

    function render() {
      const cfg = configs[state.topology];
      packLayer.replaceChildren();
      const vPack = cfg.s * 3.7;
      const ahPack = cfg.p * 3.0;
      const whPack = vPack * ahPack;

      const cellW = 72, cellH = 38;
      const startX = 215 - (cfg.s * (cellW + 14) - 14) / 2;
      const startY = 200 - (cfg.p * (cellH + 18) - 18) / 2;
      for (let r = 0; r < cfg.p; r++) {
        for (let c = 0; c < cfg.s; c++) {
          const x = startX + c * (cellW + 14);
          const y = startY + r * (cellH + 18);
          ctx.shape(packLayer, "rect", { x, y, width: cellW, height: cellH, rx: 8, fill: "#047857", stroke: "#ffffff", "stroke-width": 2 });
          ctx.shape(packLayer, "rect", { x: x + cellW, y: y + 11, width: 6, height: 16, rx: 2, fill: "#cbd5e1" });
          ctx.shape(packLayer, "text", { x: x + cellW / 2, y: y + 24, "text-anchor": "middle", "font-size": 12, "font-weight": 900, fill: "#ffffff", text: "3.7V" });
        }
      }
      ctx.shape(packLayer, "text", { x: 215, y: 66, "text-anchor": "middle", "font-size": 14, "font-weight": 900, text: `${cfg.title} (Tap Pack)` });

      outV.textContent = `${fmt(vPack, 1)} V`;
      outAh.textContent = `${fmt(ahPack, 1)} Ah`;
      outWh.textContent = `${fmt(whPack, 1)} Wh (4 cells)`;
      outTag.textContent = cfg.s === 4 ? "Fast Motor Drive" : cfg.p === 4 ? "Long USB Power Bank" : "Balanced Drone Pack";

      ctx.status(`${state.topology}: ${fmt(vPack, 1)} V × ${fmt(ahPack, 1)} Ah = ${fmt(whPack, 1)} Wh conserved!`, "good");
      addReadout(ctx, [
        ["Pack Voltage", `${fmt(vPack, 1)} V (${cfg.s} in Series)`],
        ["Capacity", `${fmt(ahPack, 1)} Ah (${cfg.p} in Parallel)`],
        ["Total Energy", `${fmt(whPack, 1)} Wh`],
      ]);
    }
    render();
  }

  // 2.8 Solar + Battery Home Microgrid
  function mountSolarMicrogrid(rawCtx) {
    const ctx = wrapCtx(rawCtx);
    const svg = ctx.svg("Solar and battery home microgrid", "0 0 640 400");
    ctx.stage.append(svg);

    const state = { hour: 12, cloudy: false, soc: 55 };
    ctx.shape(svg, "rect", { x: 18, y: 18, width: 604, height: 364, rx: 22, fill: "#0f172a", stroke: "#334155", "stroke-width": 2 });

    // Solar, Battery, Home, Grid nodes
    const nodes = [
      { x: 150, y: 110, title: "☀️ Solar PV", color: "#facc15" },
      { x: 490, y: 110, title: "🔋 Battery", color: "#4ade80" },
      { x: 150, y: 265, title: "🏡 Home Load", color: "#38bdf8" },
      { x: 490, y: 265, title: "🗼 Utility Grid", color: "#f97316" },
    ];
    ctx.shape(svg, "line", { x1: 220, y1: 110, x2: 420, y2: 110, stroke: "#475569", "stroke-width": 5 });
    ctx.shape(svg, "line", { x1: 150, y1: 155, x2: 150, y2: 220, stroke: "#475569", "stroke-width": 5 });
    ctx.shape(svg, "line", { x1: 490, y1: 155, x2: 490, y2: 220, stroke: "#475569", "stroke-width": 5 });
    ctx.shape(svg, "line", { x1: 220, y1: 265, x2: 420, y2: 265, stroke: "#475569", "stroke-width": 5 });

    const valTexts = nodes.map((n) => {
      ctx.shape(svg, "rect", { x: n.x - 84, y: n.y - 42, width: 168, height: 84, rx: 14, fill: "#1e293b", stroke: n.color, "stroke-width": 2.5 });
      ctx.shape(svg, "text", { x: n.x, y: n.y - 12, "text-anchor": "middle", "font-size": 13, "font-weight": 800, fill: "#f8fafc", text: n.title });
      return ctx.shape(svg, "text", { x: n.x, y: n.y + 18, "text-anchor": "middle", "font-size": 17, "font-weight": 900, fill: n.color, text: "0 kW" });
    });

    // Hour slider handle along bottom
    ctx.shape(svg, "line", { x1: 90, y1: 345, x2: 550, y2: 345, stroke: "#475569", "stroke-width": 6, "stroke-linecap": "round" });
    const hToX = (h) => 90 + (h / 24) * 460;
    const xToH = (px) => clamp(((px - 90) / 460) * 24, 0, 24);
    const hourHandle = ctx.handle(svg, hToX(state.hour), 345, {
      color: "#facc15",
      r: 13,
      hitR: 26,
      label: "🕒",
      pulse: true,
      onDrag: {
        onMove(px) {
          state.hour = xToH(px);
          moveHandle(hourHandle, hToX(state.hour), 345);
          render();
        },
      },
    });

    const btnCloud = ctx.btn("Weather: Sunny ☀️", () => {
      state.cloudy = !state.cloudy;
      btnCloud.textContent = state.cloudy ? "Weather: Cloudy ☁️" : "Weather: Sunny ☀️";
      ctx.sfx.pop();
      render();
    });
    ctrlRow(ctx, [
      ctx.btn("Solar Noon (12:00)", () => {
        state.hour = 12;
        moveHandle(hourHandle, hToX(12), 345);
        ctx.sfx.chime();
        render();
      }, { primary: true }),
      ctx.btn("Evening Peak (19:00)", () => {
        state.hour = 19;
        moveHandle(hourHandle, hToX(19), 345);
        ctx.sfx.pop();
        render();
      }),
      btnCloud,
    ]);

    function render() {
      const sunElev = Math.max(0, Math.sin(((state.hour - 6) / 12) * Math.PI));
      const pSolar = (state.hour >= 6 && state.hour <= 18 ? sunElev * 6.5 : 0) * (state.cloudy ? 0.25 : 1);
      const pLoad = state.hour >= 17 && state.hour <= 22 ? 4.2 : state.hour >= 7 && state.hour <= 16 ? 2.4 : 1.1;
      const net = pSolar - pLoad;
      const battFlow = net >= 0 ? Math.min(net, 3.5) : -Math.min(-net, 3.5);
      const gridExport = net - battFlow; // >0 export, <0 import

      valTexts[0].textContent = `${fmt(pSolar, 1)} kW`;
      valTexts[1].textContent = `${battFlow >= 0 ? "+" : ""}${fmt(battFlow, 1)} kW`;
      valTexts[2].textContent = `${fmt(pLoad, 1)} kW`;
      valTexts[3].textContent = gridExport >= 0 ? `Export ${fmt(gridExport, 1)} kW` : `Import ${fmt(-gridExport, 1)} kW`;

      const hh = Math.floor(state.hour);
      const mm = Math.round((state.hour - hh) * 60) % 60;
      const timeStr = `${String(hh).padStart(2, "0")}:${String(mm).padStart(2, "0")}`;

      ctx.status(
        gridExport >= 0
          ? `☀️ ${timeStr} · Self-powered! Exporting ${fmt(gridExport, 1)} kW clean surplus!`
          : `🌙 ${timeStr} · Battery helps cover ${fmt(-battFlow, 1)} kW, Grid supplies ${fmt(-gridExport, 1)} kW`,
        gridExport >= 0 ? "good" : "warn",
      );
      addReadout(ctx, [
        ["Time of Day", timeStr],
        ["Solar / Load", `${fmt(pSolar, 1)} / ${fmt(pLoad, 1)} kW`],
        ["Battery Flow", `${battFlow >= 0 ? "Charging +" : "Discharging "}${fmt(battFlow, 1)} kW`],
        ["Grid Exchange", gridExport >= 0 ? `+${fmt(gridExport, 1)} kW Export` : `${fmt(gridExport, 1)} kW Import`],
      ]);
    }
    render();
  }

  S.registerUnit("electrical", "u2-circuits-grid", [
    {
      id: "ac-dc-waves",
      tier: "7-12",
      icon: "〰️",
      title: "AC vs DC Waves & Rectifier",
      prompt: "Compare steady DC with wiggling AC—tap Rectifier & Capacitor to smooth AC into DC!",
      speech: {
        en: "Drag the voltage handle and switch between DC, AC, and bridge rectifiers with a smoothing capacitor.",
        fr: "Compare le courant continu et le courant alternatif, puis utilise le pont redresseur et le condensateur.",
        zh: "对比直流电与交流电波形，切换整流桥和滤波电容把正弦交流电变成平稳直流电。",
        yue: "對比直流同交流波形，再撳整流橋同濾波電容將交流電拉平做直流電。",
      },
      biggerIdea: {
        summary: "Direct Current (DC) flows steadily in one direction like a river, while Alternating Current (AC) sloshes back and forth 60 times each second. Diodes flip negative waves up, and a capacitor fills the valleys!",
        formula: "V_rms = V_peak / √2   |   f_ripple(full-bridge) = 2 f_line",
        note: "Every laptop and phone brick hides a bridge rectifier + capacitor inside.",
      },
      mount: mountAcDcWaves,
    },
    {
      id: "transformers-grid",
      tier: "7-12",
      icon: "🗼",
      title: "Transformers & Grid",
      prompt: "Compare 120 V vs 12 kV step-up transmission to slash I²R heat losses!",
      speech: {
        en: "Stepping voltage up with a transformer lowers current on power lines, slashing wasted heat losses.",
        fr: "Élever la tension avec un transformateur réduit le courant et limite les pertes thermiques en ligne.",
        zh: "用升压变压器提高输电电压可以大幅减小电流，从而显著降低输电线的焦耳热损耗。",
        yue: "用升壓變壓器升高輸電電壓可以大減電流，令電纜發熱損耗跌到最低。",
      },
      biggerIdea: {
        summary: "Since power P = V · I, raising voltage 10× cuts current by 10×. Because wire heat loss scales as P_loss = I² · R_line, cutting current 10× cuts wasted heat by 100×!",
        formula: "V2 / V1 = N2 / N1   |   I_line = P / V_line   |   P_loss = I_line² · R_line",
        note: "Real power grids step up to 110–500 kV for cross-country lines, then step down near homes.",
      },
      mount: mountTransformersGrid,
    },
    {
      id: "wire-gauge-i2r-loss",
      tier: "7-12",
      icon: "🧵",
      title: "Wire Gauge & I²R Heating",
      prompt: "Drag wire length and switch AWG gauge or Copper/Nichrome to watch voltage drop & heat!",
      speech: {
        en: "Drag cable length and compare thin versus thick wire gauges to see resistance and I squared R heat.",
        fr: "Fais varier la longueur et le calibre du fil pour observer la chute de tension et l'échauffement.",
        zh: "拖动电缆长度并切换线规和材质，观察导线的电阻压降与焦耳发热。",
        yue: "拖動電線長度再切換線規同物料，睇下電阻壓降同發熱有咩變化。",
      },
      biggerIdea: {
        summary: "Long, skinny wires squeeze moving electrons like a narrow straw, turning electrical energy into heat! Thicker copper wires (lower AWG numbers) carry heavy current coolly.",
        formula: "R = ρ L / A   |   V_drop = I R   |   P_heat = I² R",
        note: "Toaster coils use high-resistivity Nichrome on purpose so they glow red-hot!",
      },
      mount: mountWireGauge,
    },
    {
      id: "three-phase-motor",
      tier: "7-12",
      icon: "⚙️",
      title: "3-Phase AC Motor",
      prompt: "Watch 3-phase coils create a spinning magnetic field—swap B↔C to reverse!",
      speech: {
        en: "Three alternating currents spaced 120 degrees apart create a smooth rotating magnetic field that spins the motor.",
        fr: "Trois courants alternatifs déphasés de 120 degrés créent un champ magnétique tournant qui entraîne le rotor.",
        zh: "相差 120 度的三相交流电合成一个平稳旋转的磁场，交换 B、C 两相就能让电机反转。",
        yue: "相差 120 度嘅三相交流電會合成一個旋轉磁場帶動轉子，對調 B 同 C 兩相就會立即反轉。",
      },
      biggerIdea: {
        summary: "Summing three fixed coils at 0°, 120°, and 240° driven by sin(ωt), sin(ωt − 120°), sin(ωt − 240°) produces a constant-magnitude rotating magnetic vector B_net.",
        formula: "B_net(t) = 1.5 · B_max · [cos(ωt − φ) x̂ + sin(ωt − φ) ŷ]",
        note: "Swapping any two phases (B ↔ C) reverses the rotation direction—used in every EV drive & industrial motor.",
      },
      mount: mountThreePhaseMotor,
    },
    {
      id: "fuses-circuit-breakers",
      tier: "7-12",
      icon: "🧯",
      title: "Fuses vs Circuit Breakers",
      prompt: "Switch appliances ON on a 15 A line until the fuse melts or the breaker trips safely!",
      speech: {
        en: "Tap home appliances on until total current crosses 15 amps and see how a fuse melts while a breaker trips and resets.",
        fr: "Allume les appareils jusqu'à dépasser 15 ampères et compare un fusible qui fond à un disjoncteur réarmable.",
        zh: "逐个打开家用电器，当总电流超过 15 安培时对比保险丝熔断与断路器跳闸复位。",
        yue: "逐部開著電器，睇下超過 15 安培時保險絲燒斷同斷路器跳掣有咩唔同。",
      },
      biggerIdea: {
        summary: "Too much current overheats wall wires and can start fires. A glass fuse sacrifices a thin metal strip once; a circuit breaker flips open with an electromagnet and can be reset!",
        formula: "I_total = Σ I_i = Σ (P_i / V) ≤ I_rated",
        note: "Plugging a space heater and toaster into the same outlet is the classic 15 A breaker trip.",
      },
      mount: mountFusesBreakers,
    },
    {
      id: "motor-generator-reciprocity",
      tier: "7-12",
      icon: "🔄",
      title: "Motor ↔ Generator Reciprocity",
      prompt: "Flip one DC machine between Motor Drive and Hand-Crank Generator to feel E = kω!",
      speech: {
        en: "Flip one machine between motor mode and generator mode to see how electrical power and mechanical spin are mirror twins.",
        fr: "Bascule la même machine entre moteur et générateur pour découvrir leur réciprocité.",
        zh: "把同一台直流电机在电动机模式和手摇发电机模式间切换，体会机电能量互逆。",
        yue: "將同一部直流電機喺摩打模式同發電機模式之間切換，感受電同機械轉動點樣互逆。",
      },
      biggerIdea: {
        summary: "Every electric motor is secretly a generator waiting to be spun backward! Push current in, and magnetic forces spin the shaft; spin the shaft, and the same magnets push voltage out.",
        formula: "ℰ = k_e ω   |   τ = k_t I   (k_e = k_t in SI)",
        note: "Electric cars use this exact reciprocity for regenerative braking.",
      },
      mount: mountMotorGenReciprocity,
    },
    {
      id: "battery-series-parallel",
      tier: "7-12",
      icon: "🔋",
      title: "Battery Series & Parallel Packs",
      prompt: "Wire 3.7 V cells in Series (+V) or Parallel (+Ah) to power an LED vs an E-Bike!",
      speech: {
        en: "Arrange four battery cells in series to boost voltage or in parallel to boost amp-hour capacity.",
        fr: "Assemble quatre cellules en série pour additionner les tensions ou en parallèle pour doubler la capacité.",
        zh: "把四节电池串联提高电压，或并联增加安时容量，注意总瓦时能量始终守恒。",
        yue: "將四粒電池串聯升高電壓或者並聯加大容量，睇吓總瓦時點樣保持不變。",
      },
      biggerIdea: {
        summary: "Wiring batteries end-to-end (Series) stacks their voltage push; wiring them side-by-side (Parallel) widens the energy tank for longer runtime. Either way, total energy Wh stays the same!",
        formula: "V_pack = n_s · V_cell   |   Ah_pack = n_p · Ah_cell   |   Wh = V_pack · Ah_pack",
        note: "An EV battery pack combines thousands of cells in huge S×P grids like 108S74P!",
      },
      mount: mountBatteryPacks,
    },
    {
      id: "solar-battery-microgrid",
      tier: "7-12",
      icon: "🏡",
      title: "Solar + Battery Microgrid",
      prompt: "Drag the 24-hour sun clock and cloud cover to balance PV, battery SoC, and grid power!",
      speech: {
        en: "Slide the clock around twenty-four hours to balance rooftop solar panels, home battery storage, and the utility grid.",
        fr: "Fais tourner l'horloge sur vingt-quatre heures pour équilibrer panneaux solaires, batterie et réseau.",
        zh: "拖动二十四小时时钟滑块并切换晴天阴天，协调屋顶光伏、储能电池与电网供电。",
        yue: "拖動二十四小時時鐘再切換晴天同陰天，平衡屋頂太陽能、電池同埋電網供電。",
      },
      biggerIdea: {
        summary: "The sun shines brightest at noon while families cook and turn lights on in the evening! A home battery bridges that gap by soaking up midday surplus and discharging after sunset.",
        formula: "P_solar(t) = P_load(t) + P_batt(t) + P_grid(t)",
        note: "Watch how clouds at noon force the battery or utility grid to step in immediately.",
      },
      mount: mountSolarMicrogrid,
    },
  ]);
})();
